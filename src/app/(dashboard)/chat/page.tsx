'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Bot, User, Zap, Sparkles, Loader2 } from 'lucide-react';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const WELCOME_MESSAGE: Message = {
  id: 'welcome',
  role: 'assistant',
  content:
    "Hello! I'm RUE+, your multi-agent AI learning assistant. Ask me anything — I'll decompose your question across specialised agents and synthesise a deep, layered answer for you.",
  timestamp: new Date(),
};

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    const ta = inputRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 160)}px`;
  }, [input]);

  async function handleSend() {
    const text = input.trim();
    if (!text || isLoading) return;

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/agent/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text }),
      });

      const data = await res.json();
      const assistantMsg: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: data.output ?? data.message ?? 'Sorry, I could not process that request.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: 'Something went wrong. Please check the backend and try again.',
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header */}
      <header className="flex items-center gap-3 px-6 py-4 border-b border-border shrink-0">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/15">
          <Zap className="h-5 w-5 text-purple-400" />
        </div>
        <div>
          <h1 className="font-display font-bold text-lg leading-tight">RUE+ Chat</h1>
          <p className="text-xs text-muted-foreground">Multi-agent · LangGraph · Mistral AI</p>
        </div>
        <div className="ml-auto flex items-center gap-1.5 text-xs text-teal-400 font-medium">
          <span className="h-1.5 w-1.5 rounded-full bg-teal-400 animate-pulse" />
          Online
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
            >
              {/* Avatar */}
              <div
                className={`shrink-0 flex h-8 w-8 items-center justify-center rounded-full
                  ${msg.role === 'assistant'
                    ? 'bg-purple-500/15 text-purple-400'
                    : 'bg-teal-500/15 text-teal-400'
                  }`}
              >
                {msg.role === 'assistant' ? (
                  <Bot className="h-4 w-4" />
                ) : (
                  <User className="h-4 w-4" />
                )}
              </div>

              {/* Bubble */}
              <div
                className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed
                  ${msg.role === 'assistant'
                    ? 'bg-navy-900/70 border border-white/[0.07] text-foreground rounded-tl-sm'
                    : 'bg-purple-500 text-white rounded-tr-sm'
                  }`}
              >
                {msg.content}
                <p
                  className={`mt-1.5 text-[10px] ${
                    msg.role === 'assistant' ? 'text-muted-foreground/50' : 'text-white/50'
                  }`}
                >
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </motion.div>
          ))}

          {/* Typing indicator */}
          {isLoading && (
            <motion.div
              key="loading"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex gap-3"
            >
              <div className="shrink-0 flex h-8 w-8 items-center justify-center rounded-full bg-purple-500/15">
                <Bot className="h-4 w-4 text-purple-400" />
              </div>
              <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-sm bg-navy-900/70 border border-white/[0.07] px-4 py-3">
                <Loader2 className="h-4 w-4 text-purple-400 animate-spin" />
                <span className="text-xs text-muted-foreground">Agents thinking…</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div className="shrink-0 border-t border-border px-4 py-4">
        <div className="flex items-end gap-3 max-w-4xl mx-auto rounded-2xl border border-white/[0.08] bg-navy-900/60 backdrop-blur-sm px-4 py-3">
          <Sparkles className="h-4 w-4 text-purple-400 shrink-0 mb-1" />
          <textarea
            ref={inputRef}
            id="chat-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything… (Enter to send, Shift+Enter for new line)"
            rows={1}
            className="flex-1 resize-none bg-transparent text-sm text-foreground placeholder:text-muted-foreground/50
                       outline-none leading-relaxed min-h-[24px]"
            disabled={isLoading}
          />
          <button
            id="chat-send-btn"
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            aria-label="Send message"
            className="shrink-0 flex h-8 w-8 items-center justify-center rounded-xl
                       bg-purple-500 text-white transition-all duration-200
                       hover:bg-purple-400 disabled:opacity-40 disabled:cursor-not-allowed
                       focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
        <p className="mt-2 text-center text-[10px] text-muted-foreground/40">
          RUE+ · Multi-Agent Learning Engine · Powered by Mistral AI &amp; LangGraph
        </p>
      </div>
    </div>
  );
}
