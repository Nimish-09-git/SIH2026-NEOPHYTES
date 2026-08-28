import React, { useRef, useEffect } from 'react';
import { useAssistant } from '../../context/AssistantContext';
import { useProcure } from '../../context/ProcureContext';
import { ChatMessageList } from './ChatMessageList';
import { ChatInput } from './ChatInput';
import { EmblemMark } from '../common/Logo';
import { getDepartmentLabel } from '../../i18n/translations';
import {
  X,
  RotateCcw,
  ShieldCheck,
  Building2,
} from 'lucide-react';

export const AssistantPanel: React.FC = () => {
  const {
    isAssistantOpen,
    closeAssistant,
    clearMessages,
    sendMessage,
    contextPayload,
  } = useAssistant();
  const { t } = useProcure();

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isAssistantOpen) {
        closeAssistant();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAssistantOpen, closeAssistant]);

  if (!isAssistantOpen) {
    return null;
  }

  const handleSelectPrompt = (prompt: string) => {
    sendMessage(prompt);
  };

  return (
    <>
      {/* Semi-transparent Dimmed Backdrop (Click to dismiss) */}
      <div
        className="fixed inset-0 bg-navy-950/40 backdrop-blur-[2px] z-50 transition-opacity animate-in fade-in duration-200"
        onClick={closeAssistant}
        aria-hidden="true"
      />

      {/* Slide-in Assistant Floating Panel */}
      <aside
        className="fixed inset-y-0 right-0 z-50 w-full sm:w-[420px] lg:w-[450px] bg-surface-bg text-content border-l border-appBorder shadow-2xl flex flex-col animate-in slide-in-from-right duration-300 ease-out select-none"
        aria-label="ProcureAI Assistant Panel"
      >
        {/* 1. Header (Deep Navy Authority Bar) */}
        <div className="h-16 px-4 bg-[#0B1F3A] text-white flex items-center justify-between border-b border-[#132B4F] shrink-0">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="relative group">
              <div className="absolute -inset-1 rounded-full bg-accent/20 blur-xs" />
              <EmblemMark size={32} className="relative z-10" />
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <h2 className="font-extrabold text-sm text-white tracking-tight">
                  {t('chatbot_assistant_title', 'ProcureAI Assistant')}
                </h2>
                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-accent/20 text-accent border border-accent/40 font-mono">
                  v2.0
                </span>
              </div>
              <p className="text-[10px] text-slate-300 font-medium">
                {contextPayload.bidderName
                  ? `${t('chatbot_bidder_grounding', 'Grounded in')}: ${contextPayload.bidderName}`
                  : t('chatbot_general_copilot', 'Official Procurement Copilot')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {/* New Conversation Button */}
            <button
              onClick={clearMessages}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors"
              title="Start New Conversation"
              aria-label="New Conversation"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* Close Panel Button */}
            <button
              onClick={closeAssistant}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors"
              title="Close Assistant (Esc)"
              aria-label="Close Assistant"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 2. Tricolor Accent Line (Orange / White / Green) */}
        <div className="h-[3px] w-full grid grid-cols-3 shrink-0">
          <div className="bg-[#EA580C]"></div> {/* Saffron */}
          <div className="bg-[#FFFFFF]"></div> {/* White */}
          <div className="bg-[#16A34A]"></div> {/* Green */}
        </div>

        {/* 3. Department & Grounding Status Bar */}
        <div className="px-4 py-2 bg-white border-b border-appBorder flex items-center justify-between text-xs text-content-muted shrink-0">
          <div className="flex items-center gap-1.5 truncate">
            <Building2 className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="truncate text-[11px] font-semibold text-slate-800">
              {getDepartmentLabel(contextPayload.department, t)}
            </span>
          </div>

          <div className="flex items-center gap-1 font-mono text-[10px] text-emerald-600 font-bold shrink-0">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>NIC Grounded</span>
          </div>
        </div>

        {/* 4. Chat Messages Scroll Area */}
        <ChatMessageList onSelectPrompt={handleSelectPrompt} />

        {/* 5. Chat Input Area */}
        <ChatInput inputRef={textareaRef} />
      </aside>
    </>
  );
};
