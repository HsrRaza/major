'use client';

import React, { useState, useEffect } from 'react';
import { AppHeader } from './AppHeader';
import { AppSidebar } from './AppSidebar';
import { CommandPalette } from './CommandPalette';
import { RepoImporterModal } from '@/components/repository/RepoImporterModal';
import { Bot, X } from 'lucide-react';
import { AssistantChatDrawer } from '@/components/assistant/AssistantChatDrawer';

export function AppShell({ children }: { children: React.ReactNode }) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isImporterOpen, setIsImporterOpen] = useState(false);
  const [isChatDrawerOpen, setIsChatDrawerOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'b') {
        e.preventDefault();
        setIsSidebarCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A] antialiased selection:bg-[#EEF2FF] selection:text-[#4F46E5]">
      <AppHeader
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        onOpenImporter={() => setIsImporterOpen(true)}
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        onToggleAssistant={() => setIsChatDrawerOpen((prev) => !prev)}
      />

      <div className="flex-grow flex overflow-hidden relative">
        {/* Desktop Sidebar */}
        <div className="hidden lg:flex shrink-0">
          <AppSidebar
            isCollapsed={isSidebarCollapsed}
            setIsCollapsed={setIsSidebarCollapsed}
          />
        </div>

        {/* Mobile Navigation Drawer */}
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex animate-fadeIn">
            <div
              className="fixed inset-0 bg-[#0F172A]/35 backdrop-blur-[2px]"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <div className="relative z-10 w-72 max-w-[85vw] h-full shadow-xl bg-white">
              <AppSidebar
                isCollapsed={false}
                setIsCollapsed={() => {}}
                onCloseMobile={() => setIsMobileMenuOpen(false)}
              />
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-grow overflow-y-auto p-6 lg:p-8 bg-[#F8FAFC]">
          <div className="max-w-[1440px] mx-auto">
            {children}
          </div>
        </main>
      </div>

      {/* Floating AI Assistant Trigger */}
      <div className="fixed bottom-5 right-5 z-40">
        <button
          onClick={() => setIsChatDrawerOpen((prev) => !prev)}
          className="w-11 h-11 rounded-full bg-[#4F46E5] text-white flex items-center justify-center shadow-md hover:bg-[#4338CA] hover:shadow-lg active:scale-95 transition-all cursor-pointer"
          title="Open PatchPilot AI Assistant"
        >
          {isChatDrawerOpen ? <X className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
        </button>
      </div>

      {/* Slide-over AI Codebase Assistant Drawer */}
      {isChatDrawerOpen && (
        <div className="fixed bottom-20 right-4 sm:right-6 z-50 w-96 max-w-[94vw] animate-fadeIn shadow-xl">
          <AssistantChatDrawer onClose={() => setIsChatDrawerOpen(false)} />
        </div>
      )}

      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onOpenImporter={() => setIsImporterOpen(true)}
      />

      <RepoImporterModal
        isOpen={isImporterOpen}
        onClose={() => setIsImporterOpen(false)}
      />
    </div>
  );
}
