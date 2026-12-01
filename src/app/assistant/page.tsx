'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bot,
  Send,
  Sparkles,
  FileCode,
  Trash2,
  RefreshCw,
  User,
} from 'lucide-react';
import { useRepoStore } from '@/stores/repoStore';
import { useRefactorStore } from '@/stores/refactorStore';
import { chatRagApi } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { PageHeader, CodeBlock } from '@/components/ui/Primitives';

interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  citedFiles?: string[];
  timestamp: string;
}

function renderMessageContent(text: string) {
  const parts = text.split(/(```[\s\S]*?```)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('```') && part.endsWith('```')) {
      const lines = part.slice(3, -3).split('\n');
      const lang = lines[0]?.trim() || 'code';
      const code = (lines[0]?.match(/^[a-zA-Z]+$/) ? lines.slice(1) : lines).join('\n').trim();
      return (
        <div key={idx} className="my-2.5">
          <CodeBlock code={code} language={lang} />
        </div>
      );
    }
    return (
      <p key={idx} className="whitespace-pre-wrap leading-relaxed text-[13px]">
        {part}
      </p>
    );
  });
}

export default function AssistantPage() {
  const router = useRouter();
  const { getActiveRepo, activeRepoId } = useRepoStore();
  const { generateProposal } = useRefactorStore();
  const activeRepo = getActiveRepo();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);

  const suggestedPrompts = [
    'Explain this codebase and its main modules',
    'Find architectural problems or circular dependencies',
    'Identify high-complexity files that need refactoring',
    'Suggest performance improvements',
    'Explain the most critical security or code smell',
    'Recommend top refactoring opportunities',
  ];

  const handleSend = async (queryText?: string) => {
    const text = (queryText || input).trim();
    if (!text || isSending) return;

    const currentTime = mounted
      ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : 'Now';

    const userMessage: Message = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: currentTime,
    };

    setMessages((prev) => [...prev, userMessage]);
    if (!queryText) setInput('');
    setIsSending(true);

    try {
      const filesContext = Object.entries(activeRepo?.files || {})
        .slice(0, 15)
        .map(([path, content]) => ({
          path,
          content: content.slice(0, 1600),
        }));

      const res = await chatRagApi({
        message: text,
        filesContext,
        repoName: activeRepo?.name || 'repository',
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: res.reply || 'No response returned from reasoning engine.',
          citedFiles: res.citedFiles || [],
          timestamp: mounted
            ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : 'Now',
        },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'ai',
          text: `Error connecting to AI engine: ${err.message}. Verify GROQ_API_KEY is configured.`,
          timestamp: mounted
            ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : 'Now',
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleOpenRefactor = (file: string) => {
    const originalCode = activeRepo?.files[file] || '';
    generateProposal({ filePath: file, originalCode });
    router.push(`/refactor/${activeRepoId}`);
  };

  return (
    <div className="space-y-5 animate-fadeIn">
      <PageHeader
        title="AI Assistant"
        description={`Context-aware codebase architect indexed on ${Object.keys(activeRepo?.files || {}).length} files from ${activeRepo?.name || 'active repository'}.`}
        actions={
          messages.length > 0 ? (
            <Button variant="secondary" size="sm" onClick={() => setMessages([])}>
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Chat</span>
            </Button>
          ) : undefined
        }
      />

      <div className="bg-white border border-[#E2E8F0] rounded-xl shadow-2xs flex flex-col h-[640px] overflow-hidden">
        {/* Chat Transcript */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto space-y-6">
              <div className="w-12 h-12 rounded-2xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center">
                <Bot className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-lg font-semibold text-[#0F172A]">
                  Ask PatchPilot about {activeRepo?.name || 'your codebase'}
                </h2>
                <p className="text-[13px] text-[#475569]">
                  Powered by Groq RAG inference with live file citations and direct refactoring triggers.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full text-left">
                {suggestedPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => handleSend(prompt)}
                    className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#EEF2FF] hover:border-[#C7D2FE] text-xs font-medium text-[#0F172A] transition-all cursor-pointer flex items-center gap-2"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#4F46E5] shrink-0" />
                    <span>{prompt}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.sender === 'ai' && (
                  <div className="w-8 h-8 rounded-lg bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`max-w-[82%] rounded-xl px-4 py-3 space-y-2 ${
                    msg.sender === 'user'
                      ? 'bg-[#4F46E5] text-white'
                      : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#0F172A]'
                  }`}
                >
                  {msg.sender === 'user' ? (
                    <p className="text-[13px] leading-relaxed">{msg.text}</p>
                  ) : (
                    renderMessageContent(msg.text)
                  )}

                  {msg.citedFiles && msg.citedFiles.length > 0 && (
                    <div className="pt-2 border-t border-[#E2E8F0] flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-medium text-[#475569]">Cited:</span>
                      {msg.citedFiles.map((file) => (
                        <button
                          key={file}
                          onClick={() => handleOpenRefactor(file)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-[#E2E8F0] hover:border-[#4F46E5] text-[11px] font-mono text-[#4F46E5] cursor-pointer"
                        >
                          <FileCode className="w-3 h-3" />
                          <span>{file}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  <div
                    className={`text-[10px] ${
                      msg.sender === 'user' ? 'text-indigo-200' : 'text-[#94A3B8]'
                    }`}
                  >
                    {msg.timestamp}
                  </div>
                </div>

                {msg.sender === 'user' && (
                  <div className="w-8 h-8 rounded-lg bg-[#F1F5F9] text-[#475569] flex items-center justify-center shrink-0 mt-0.5">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))
          )}

          {isSending && (
            <div className="flex items-center gap-2.5 text-xs text-[#475569]">
              <RefreshCw className="w-4 h-4 animate-spin text-[#4F46E5]" />
              <span>Analyzing codebase context and generating response...</span>
            </div>
          )}
        </div>

        {/* Input Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-4 border-t border-[#E2E8F0] bg-white flex items-center gap-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about architecture, complexity, security, or refactoring..."
            disabled={isSending}
            className="flex-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-4 py-2.5 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:bg-white focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15"
          />
          <Button type="submit" variant="primary" size="md" isLoading={isSending} disabled={!input.trim()}>
            <Send className="w-4 h-4" />
            <span>Send</span>
          </Button>
        </form>
      </div>
    </div>
  );
}
