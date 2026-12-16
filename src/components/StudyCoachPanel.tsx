import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUp,
  BookOpen,
  CalendarClock,
  Maximize2,
  MessageSquareText,
  Plus,
  Square,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { ChatMessage, StudyContextPayload } from '../types';
import { formatHours } from '../utils/analytics';
import { ChatMessageContent } from './ChatMessageContent';

interface StudyCoachPanelProps {
  variant: 'page' | 'drawer';
  messages: ChatMessage[];
  isStreaming: boolean;
  studyContext: StudyContextPayload;
  onSendMessage: (text: string, context: StudyContextPayload) => void;
  onStopStreaming: () => void;
  onClearChat: () => void;
  onCloseDrawer?: () => void;
  onExpandToPage?: () => void;
  onStartTimerSubject?: (subject: string) => void;
  onQuickLogSubject?: (subject?: string) => void;
}

export function StudyCoachPanel({
  variant,
  messages,
  isStreaming,
  studyContext,
  onSendMessage,
  onStopStreaming,
  onClearChat,
  onCloseDrawer,
  onExpandToPage,
  onStartTimerSubject,
  onQuickLogSubject,
}: StudyCoachPanelProps) {
  const [input, setInput] = useState('');
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isStreaming]);

  useEffect(() => {
    if (variant === 'drawer') {
      textareaRef.current?.focus();
    }
  }, [variant]);

  const suggestedPrompts = useMemo(() => {
    const prompts: string[] = [];

    if (studyContext.weakestSubject) {
      prompts.push(
        `Give me a 30-minute revision plan and 3 practice questions for ${studyContext.weakestSubject}.`
      );
    }

    const nextExam = studyContext.exams
      .filter((e) => e.daysUntil >= 0)
      .sort((a, b) => a.daysUntil - b.daysUntil)[0];

    if (nextExam) {
      prompts.push(
        `How should I prepare for ${nextExam.title} (${nextExam.subject}) in ${
          nextExam.daysUntil === 0 ? 'today' : `${nextExam.daysUntil} days`
        }?`
      );
    }

    if (studyContext.remainingHours > 0) {
      prompts.push(
        `I still have ${formatHours(studyContext.remainingHours)} hrs left for my weekly goal. Split this into realistic blocks.`
      );
    } else {
      prompts.push('Review my study balance this week and suggest what to focus on next.');
    }

    prompts.push('Quiz me with active recall questions on a topic I studied recently.');

    return prompts.slice(0, 4);
  }, [studyContext]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    onSendMessage(trimmed, studyContext);
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  };

  const nextExam = studyContext.exams
    .filter((e) => e.daysUntil >= 0)
    .sort((a, b) => a.daysUntil - b.daysUntil)[0];

  const chatCard = (
    <div
      className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col overflow-hidden transition-colors ${
        variant === 'page'
          ? 'h-[calc(100vh-14.5rem)] min-h-[480px] max-h-[760px]'
          : 'h-full shadow-xl'
      }`}
    >
      {/* Header */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/70 border border-blue-200 dark:border-blue-800/80 flex items-center justify-center text-blue-700 dark:text-blue-400 shrink-0">
            <MessageSquareText className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              Study Coach
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              Grounded in your {studyContext.subjects.length}{' '}
              {studyContext.subjects.length === 1 ? 'subject' : 'subjects'} ·{' '}
              <span className="font-mono tabular-nums">
                {formatHours(studyContext.weeklyHours)}/{formatHours(studyContext.weeklyGoalHours)}h
              </span>{' '}
              this week
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClearChat}
              title="Clear conversation"
              aria-label="Clear conversation"
              className="p-2 min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
          {variant === 'drawer' && onExpandToPage && (
            <button
              type="button"
              onClick={onExpandToPage}
              title="Open full Study Coach view"
              aria-label="Open full Study Coach view"
              className="p-2 min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Maximize2 className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
          {variant === 'drawer' && onCloseDrawer && (
            <button
              type="button"
              onClick={onCloseDrawer}
              title="Close Study Coach"
              aria-label="Close Study Coach"
              className="p-2 min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Message List */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4"
      >
        {messages.length === 0 ? (
          <div className="h-full flex flex-col justify-between gap-6 py-2">
            <div className="space-y-2">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Ask for a study plan, topic explanation, or practice quiz
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-md">
                Your coach reads your logged sessions, confidence ratings, weekly hours target, and
                upcoming exam dates to tailor every answer.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Suggested prompts
              </p>
              <div className="grid grid-cols-1 gap-2">
                {suggestedPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => onSendMessage(prompt, studyContext)}
                    className="text-left px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-xs text-slate-700 dark:text-slate-200 leading-relaxed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            const isLastStreamingModel =
              !isUser && isStreaming && idx === messages.length - 1;

            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {isUser ? (
                  <div className="max-w-[85%] rounded-xl px-3.5 py-2.5 bg-blue-700 dark:bg-blue-600 text-white text-sm leading-relaxed whitespace-pre-wrap">
                    {msg.text}
                  </div>
                ) : msg.isError ? (
                  <div className="max-w-[92%] rounded-xl px-3.5 py-2.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-200 text-sm flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="leading-relaxed">{msg.text}</span>
                  </div>
                ) : (
                  <div className="max-w-[92%] rounded-xl px-4 py-3 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80">
                    {msg.text ? (
                      <ChatMessageContent text={msg.text} />
                    ) : isLastStreamingModel ? (
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        Thinking...
                      </span>
                    ) : null}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="p-3 sm:p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900 shrink-0"
      >
        <div className="flex items-end gap-2">
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Ask about your study plan, weak subjects, or a topic..."
            aria-label="Message Study Coach"
            className="flex-1 min-h-[42px] max-h-32 resize-none px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />

          {isStreaming ? (
            <button
              type="button"
              onClick={onStopStreaming}
              aria-label="Stop generating"
              title="Stop generating"
              className="h-[42px] px-3.5 inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-800 dark:bg-slate-700 text-white hover:bg-slate-900 dark:hover:bg-slate-600 text-xs font-semibold transition-colors shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span>Stop</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Send message"
              title="Send message"
              className="h-[42px] w-[42px] inline-flex items-center justify-center rounded-lg bg-blue-700 dark:bg-blue-600 text-white hover:bg-blue-800 dark:hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <ArrowUp className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </form>
    </div>
  );

  if (variant === 'drawer') {
    return chatCard;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6 items-start">
      {chatCard}

      {/* Right-hand Live Context Summary */}
      <aside
        aria-label="Study context shared with coach"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 transition-colors"
      >
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Live study context
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Automatically shared with every question
          </p>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          <div className="py-2.5 flex items-center justify-between gap-2">
            <span className="text-slate-500 dark:text-slate-400">Weekly progress</span>
            <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
              {formatHours(studyContext.weeklyHours)} / {formatHours(studyContext.weeklyGoalHours)} hrs ({studyContext.progressPercent}%)
            </span>
          </div>

          <div className="py-2.5 flex items-center justify-between gap-2">
            <span className="text-slate-500 dark:text-slate-400">Active streak</span>
            <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
              {studyContext.streakDays} {studyContext.streakDays === 1 ? 'day' : 'days'}
            </span>
          </div>

          <div className="py-2.5 flex items-center justify-between gap-2">
            <span className="text-slate-500 dark:text-slate-400">Weakest subject</span>
            <span className="font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[150px]">
              {studyContext.weakestSubject ?? 'Need 2+ subjects'}
            </span>
          </div>

          <div className="py-2.5 flex items-center justify-between gap-2">
            <span className="text-slate-500 dark:text-slate-400">Next exam</span>
            <span className="font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[150px]">
              {nextExam
                ? `${nextExam.subject} (${
                    nextExam.daysUntil === 0 ? 'today' : `${nextExam.daysUntil}d`
                  })`
                : 'None scheduled'}
            </span>
          </div>
        </div>

        {studyContext.subjects.length > 0 && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Tracked subjects
            </p>
            <ul className="space-y-1.5 text-xs">
              {studyContext.subjects.slice(0, 5).map((subj) => (
                <li key={subj.subject} className="flex items-center justify-between gap-2">
                  <span className="text-slate-700 dark:text-slate-300 truncate">
                    {subj.subject}
                  </span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                    {subj.averageConfidence}/5 · {subj.daysSinceLastStudied}d ago
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Quick actions
          </p>
          <div className="flex flex-col gap-2">
            {studyContext.weakestSubject && onStartTimerSubject && (
              <button
                type="button"
                onClick={() => onStartTimerSubject(studyContext.weakestSubject!)}
                className="w-full min-h-[38px] px-3 py-2 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-800 rounded-lg transition-colors whitespace-nowrap"
              >
                <Timer className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Revise {studyContext.weakestSubject}</span>
              </button>
            )}
            {onQuickLogSubject && (
              <button
                type="button"
                onClick={() => onQuickLogSubject(studyContext.weakestSubject ?? undefined)}
                className="w-full min-h-[38px] px-3 py-2 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Log study session</span>
              </button>
            )}
            {messages.length === 0 && (
              <div className="pt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Try a prompt or ask any study question.</span>
              </div>
            )}
            {nextExam && (
              <div className="pt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <CalendarClock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{nextExam.title} upcoming</span>
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
