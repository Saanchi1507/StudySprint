import { useCallback, useEffect, useRef, useState } from 'react';
import { ChatMessage, StudyContextPayload } from '../types';
import { loadChatMessages, saveChatMessages } from '../utils/storage';

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function useStudyChat() {
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadChatMessages());
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const messagesRef = useRef<ChatMessage[]>(messages);

  useEffect(() => {
    messagesRef.current = messages;
    saveChatMessages(messages);
  }, [messages]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  }, []);

  const clearMessages = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    setMessages([]);
  }, []);

  const sendMessage = useCallback(
    async (rawText: string, studyContext: StudyContextPayload) => {
      const text = rawText.trim();
      if (!text || isStreaming) return;

      const userMsg: ChatMessage = {
        id: createId('user'),
        role: 'user',
        text,
        timestamp: Date.now(),
      };

      const assistantId = createId('model');
      const assistantPlaceholder: ChatMessage = {
        id: assistantId,
        role: 'model',
        text: '',
        timestamp: Date.now(),
      };

      const historyForApi = [...messagesRef.current, userMsg]
        .filter((m) => !m.isError && m.text.trim().length > 0)
        .map((m) => ({ role: m.role, text: m.text }));

      setMessages((prev) => [...prev, userMsg, assistantPlaceholder]);
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: historyForApi,
            studyContext,
          }),
          signal: controller.signal,
        });

        const contentType = res.headers.get('content-type') || '';

        if (!res.ok || contentType.includes('application/json')) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          const errText =
            data.error || `Request failed with status ${res.status}. Please try again.`;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, text: errText, isError: true } : m
            )
          );
          return;
        }

        if (!res.body) {
          throw new Error('Streaming response body is unavailable.');
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let accumulated = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith('data:')) continue;
            const jsonStr = trimmed.slice(5).trim();
            if (!jsonStr) continue;

            try {
              const event = JSON.parse(jsonStr) as {
                text?: string;
                error?: string;
                done?: boolean;
              };

              if (event.error) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId
                      ? { ...m, text: event.error ?? 'Error generating response.', isError: true }
                      : m
                  )
                );
                return;
              }

              if (event.text) {
                accumulated += event.text;
                const snapshot = accumulated;
                setMessages((prev) =>
                  prev.map((m) => (m.id === assistantId ? { ...m, text: snapshot } : m))
                );
              }
            } catch {
              // Ignore malformed partial SSE frames
            }
          }
        }

        if (!accumulated.trim()) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    text: 'No response was returned. Please try asking again.',
                    isError: true,
                  }
                : m
            )
          );
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          setMessages((prev) =>
            prev.filter((m) => !(m.id === assistantId && m.text.trim() === ''))
          );
          return;
        }

        const message =
          err instanceof Error
            ? err.message
            : 'Unable to reach the Study Coach service. Please try again.';
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, text: message, isError: true } : m
          )
        );
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setIsStreaming(false);
      }
    },
    [isStreaming]
  );

  return {
    messages,
    isStreaming,
    sendMessage,
    stopStreaming,
    clearMessages,
  };
}
