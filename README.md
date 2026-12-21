StudySprint

A smart web-based study planner built with Google AI Studio that helps students log daily study sessions, spot weaker subjects early, stay on track with weekly study goals, and get personalized study guidance from an AI Study Coach.

Live Demo

• Live App: [https://vercel.app](https://studysprint-flax-zeta.vercel.app/)

Problem It Solves

Students often track study hours mentally or across scattered notes, making it hard to see which subjects are falling behind before exams arrive. StudySprint brings session logging, weekly goal tracking, smart alerts, and AI-powered planning into one fast browser app with no login required.

Features


Core Features (F1–F6)

• F1 — Log Study Sessions: Record subject, topic, duration, date, and confidence/status in seconds.
• F2 — Automatic Persistence: Saves study entries in the browser (localStorage) so data stays intact after refreshing the page.
• F3 — Edit & Delete Entries: Update past sessions or remove mistakes directly from the study log.
• F4 — Search & Filter: Quickly narrow sessions by subject, keyword, or filter criteria.
• F5 — Weekly Goal Progress: Tracks completed study hours against your weekly target with clear visual progress.
• F6 — Smart Alerts: Highlights weaker or neglected subjects and flags weekly goal pacing automatically.

Bonus Feature

• AI Study Coach: Streams context-aware study plans, block breakdowns, and exam tips grounded in your logged subjects and remaining weekly goal hours via a server-side Gemini endpoint (server.ts).
• Exam Countdown: Tracks upcoming exam dates and remaining days so students can prioritize revision time.
• Focus Timer: Built-in timer for running distraction-free study sessions directly inside the app.
• Study Streak & Revision Reminders: Tracks daily study consistency and prompts timely topic reviews.

## Screenshots

### Desktop View
![StudySprint Desktop View](./desktop.png)

### Mobile View
<img src="./mobile.png" alt="StudySprint Mobile View" width="300" />

Tech Stack & Tools Used

• App Builder: Google AI Studio
• Frontend: React, TypeScript, Vite, Tailwind CSS
• Backend: Node.js, Express (server.ts)
• AI Model: Google Gemini API (gemini-3.5-flash-lite)
• Hosting & Source Control: Vercel and GitHub

Environment Variables & Security

No API keys or secrets are stored in this repository. To run the AI Study Coach in deployment, configure the following secret environment variable in Vercel (see .env.example):
• GEMINI_API_KEY — Google AI Studio Gemini API key used server-side by server.ts.
