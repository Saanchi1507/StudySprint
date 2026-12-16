import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ChatMessageInput {
  role: 'user' | 'model';
  text: string;
}

interface SubjectContextItem {
  subject: string;
  weeklyMinutes: number;
  totalMinutes: number;
  sessionCount: number;
  lowestConfidence: number;
  averageConfidence: number;
  daysSinceLastStudied: number;
}

interface ExamContextItem {
  title: string;
  subject: string;
  examDate: string;
  targetConfidence: number;
  daysUntil: number;
}

interface SessionContextItem {
  date: string;
  subject: string;
  topic?: string;
  minutes: number;
  confidence: number;
}

interface StudyContextPayload {
  todayISO?: string;
  weeklyHours?: number;
  weeklyGoalHours?: number;
  remainingHours?: number;
  progressPercent?: number;
  streakDays?: number;
  weakestSubject?: string | null;
  subjects?: SubjectContextItem[];
  exams?: ExamContextItem[];
  alerts?: string[];
  recentSessions?: SessionContextItem[];
}

function buildSystemInstruction(ctx?: StudyContextPayload): string {
  const lines: string[] = [
    'You are the StudySprint Study Coach, a practical, encouraging, and concise academic tutor and study planner.',
    'Help the student plan revision blocks, overcome procrastination, understand difficult topics, create short practice quizzes, and hit their weekly study goals.',
    'Keep answers clear, structured, and actionable using clean Markdown (short headings, bullet points, bold emphasis). Avoid fluff or excessive length unless the user asks for a deep explanation.',
  ];

  if (ctx) {
    lines.push('');
    lines.push('--- LIVE STUDENT STUDY DATA ---');
    if (ctx.todayISO) {
      lines.push(`Current date: ${ctx.todayISO}`);
    }
    if (typeof ctx.weeklyHours === 'number' && typeof ctx.weeklyGoalHours === 'number') {
      lines.push(
        `Weekly progress (rolling 7 days): ${ctx.weeklyHours.toFixed(1)} / ${ctx.weeklyGoalHours} hours (${ctx.progressPercent ?? 0}% complete, ${Math.max(0, ctx.remainingHours ?? 0).toFixed(1)} hrs remaining).`
      );
    }
    if (typeof ctx.streakDays === 'number') {
      lines.push(`Active study streak: ${ctx.streakDays} ${ctx.streakDays === 1 ? 'day' : 'days'}.`);
    }
    if (ctx.weakestSubject) {
      lines.push(`Weakest subject right now: ${ctx.weakestSubject}.`);
    }
    if (Array.isArray(ctx.subjects) && ctx.subjects.length > 0) {
      lines.push('Subjects tracked:');
      for (const s of ctx.subjects.slice(0, 12)) {
        lines.push(
          `- ${s.subject}: ${s.weeklyMinutes}m this week (${s.totalMinutes}m total across ${s.sessionCount} sessions), avg confidence ${s.averageConfidence}/5 (lowest ${s.lowestConfidence}/5), last studied ${s.daysSinceLastStudied}d ago`
        );
      }
    } else {
      lines.push('No study sessions logged yet.');
    }

    if (Array.isArray(ctx.exams) && ctx.exams.length > 0) {
      lines.push('Upcoming exams:');
      for (const e of ctx.exams.slice(0, 8)) {
        const timing =
          e.daysUntil === 0
            ? 'today'
            : e.daysUntil === 1
            ? 'tomorrow'
            : e.daysUntil < 0
            ? `${Math.abs(e.daysUntil)} days ago`
            : `in ${e.daysUntil} days`;
        lines.push(
          `- ${e.title} (${e.subject}) on ${e.examDate} (${timing}), target confidence ${e.targetConfidence}/5`
        );
      }
    }

    if (Array.isArray(ctx.alerts) && ctx.alerts.length > 0) {
      lines.push('Active planner alerts:');
      for (const a of ctx.alerts.slice(0, 5)) {
        lines.push(`- ${a}`);
      }
    }

    if (Array.isArray(ctx.recentSessions) && ctx.recentSessions.length > 0) {
      lines.push('Most recent study sessions:');
      for (const sess of ctx.recentSessions.slice(0, 8)) {
        const topicPart = sess.topic ? ` — topic: "${sess.topic}"` : '';
        lines.push(
          `- ${sess.date}: ${sess.subject}${topicPart}, ${sess.minutes}m, confidence ${sess.confidence}/5`
        );
      }
    }
    lines.push('--- END STUDY DATA ---');
    lines.push(
      'Ground your study planning and revision recommendations in the student data above whenever relevant, without fabricating sessions or exams that are not listed.'
    );
  }

  return lines.join('\n');
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  let extractedMessage = raw;

  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string; code?: number; status?: string } };
    if (parsed?.error?.message) {
      extractedMessage = parsed.error.message;
    }
  } catch {
    // Not a JSON error string
  }

  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('api key')) {
    return {
      status: 403,
      message: 'The Gemini API key is missing or invalid. Please check your key in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'Gemini API rate limit or quota reached. Please wait a moment and try again.',
    };
  }
  if (lower.includes('503') || lower.includes('unavailable') || lower.includes('high demand')) {
    return {
      status: 503,
      message: 'The AI service is temporarily experiencing high demand. Please wait a few seconds and try again.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      message: 'Requested Gemini model could not be found. Please check model configuration.',
    };
  }
  return {
    status: 500,
    message: extractedMessage || 'Unable to generate a response right now. Please try again.',
  };
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '1mb' }));

  app.post('/api/chat', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as {
      messages?: ChatMessageInput[];
      studyContext?: StudyContextPayload;
    };

    const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
    const sanitizedMessages = rawMessages
      .filter(
        (m): m is ChatMessageInput =>
          (m?.role === 'user' || m?.role === 'model') &&
          typeof m?.text === 'string' &&
          m.text.trim().length > 0
      )
      .slice(-24);

    if (sanitizedMessages.length === 0) {
      res.status(400).json({ error: 'Please enter a message before sending.' });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();
    res.write(': connected\n\n');

    let clientClosed = false;
    res.on('close', () => {
      if (!res.writableFinished) {
        clientClosed = true;
      }
    });

    const writeEvent = (payload: Record<string, unknown>) => {
      if (!clientClosed && !res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    try {
      const contents = sanitizedMessages.map((m) => ({
        role: m.role,
        parts: [{ text: m.text }],
      }));

      const stream = await ai.models.generateContentStream({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: buildSystemInstruction(body?.studyContext),
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      for await (const chunk of stream) {
        if (clientClosed) break;
        const text = chunk.text;
        if (text) {
          writeEvent({ text });
        }
      }

      if (!clientClosed) {
        writeEvent({ done: true });
      }
    } catch (err) {
      const formatted = formatGeminiError(err);
      writeEvent({ error: formatted.message, status: formatted.status });
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`StudySprint server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
