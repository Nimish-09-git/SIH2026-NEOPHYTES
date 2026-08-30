import React, { useEffect, useRef } from 'react';
import { useAssistant } from '../../context/AssistantContext';
import { useProcure } from '../../context/ProcureContext';
import { ChatMessageItem } from './ChatMessageItem';
import { EmblemMark } from '../common/Logo';
import { getDepartmentLabel } from '../../i18n/translations';
import { Sparkles, RefreshCw, AlertTriangle, Building2 } from 'lucide-react';

interface ChatMessageListProps {
  onSelectPrompt: (prompt: string) => void;
}

export const ChatMessageList: React.FC<ChatMessageListProps> = ({ onSelectPrompt }) => {
  const { messages, isGenerating, error, retryLastMessage, contextPayload } = useAssistant();
  const { t } = useProcure();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isGenerating]);

  // Contextual starter prompts based on whether a specific bidder is currently open
  const starterPrompts = contextPayload.bidderName
    ? [
        t('suggested_q1', 'Why is this bidder flagged with a deficit?'),
        t('suggested_q2', 'Explain the Make in India local content check.'),
        t('suggested_q3', 'Does the company meet the financial turnover threshold?'),
      ]
    : [
        t('general_q1', 'How do I evaluate a tender and its bidders?'),
        t('general_q2', 'Explain GFR 2017 & Make in India local supplier rules.'),
        t('general_q3', 'Where do I find recorded verification decisions in the Matrix?'),
      ];

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4">
      {/* Context Grounding Pill */}
      {contextPayload.bidderName ? (
        <div className="p-2.5 rounded-xl bg-blue-50/90 border border-blue-200 flex items-center justify-between text-xs text-navy-900 shadow-xs">
          <div className="flex items-center gap-2 truncate">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse shrink-0" />
            <span className="truncate font-bold">
              {contextPayload.bidderName}
            </span>
          </div>
          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-white text-primary border border-blue-300 shrink-0">
            {t('compliance_score_label', 'Score')}: {contextPayload.complianceScore}%
          </span>
        </div>
      ) : (
        <div className="p-2.5 rounded-xl bg-slate-50 border border-appBorder flex items-center gap-2 text-xs text-content-muted">
          <Building2 className="w-3.5 h-3.5 text-primary shrink-0" />
          <span className="truncate">
            {t('chatbot_general_grounding', 'Ministry Scope')}: <strong>{getDepartmentLabel(contextPayload.department, t)}</strong>
          </span>
        </div>
      )}

      {/* Render All Messages */}
      {messages.map((message) => (
        <ChatMessageItem key={message.id} message={message} />
      ))}

      {/* Typing Indicator */}
      {isGenerating && (
        <div className="flex items-start gap-2.5 pr-6 animate-in fade-in duration-200">
          <div className="w-7 h-7 rounded-full bg-white border border-appBorder flex items-center justify-center shrink-0 shadow-xs mt-0.5">
            <EmblemMark size={18} />
          </div>
          <div className="p-3.5 rounded-2xl rounded-tl-xs bg-white border border-appBorder shadow-card flex items-center gap-2 text-xs text-content-muted">
            <div className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce [animation-delay:-0.15s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" />
            </div>
            <span className="text-[11px] font-medium text-slate-500">
              {t('chatbot_typing', 'AI Assistant is analyzing dossier...')}
            </span>
          </div>
        </div>
      )}

      {/* Error state with retry */}
      {error && !isGenerating && (
        <div className="p-3 rounded-xl bg-danger-light border border-danger-border flex items-center justify-between gap-2 text-xs text-danger animate-in fade-in duration-200">
          <div className="flex items-center gap-1.5 truncate">
            <AlertTriangle className="w-4 h-4 shrink-0 text-danger" />
            <span className="truncate">Generation failed.</span>
          </div>
          <button
            onClick={retryLastMessage}
            className="px-2.5 py-1 rounded bg-white border border-danger text-danger font-semibold hover:bg-danger-light transition-colors flex items-center gap-1 text-[11px] shrink-0"
          >
            <RefreshCw className="w-3 h-3" />
            Retry
          </button>
        </div>
      )}

      {/* Suggested Starter Prompt Chips */}
      {messages.length <= 2 && (
        <div className="pt-2 border-t border-slate-100 space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>{t('chatbot_suggested_title', 'Suggested Inquiries:')}</span>
          </div>
          <div className="space-y-1.5">
            {starterPrompts.map((prompt, idx) => (
              <button
                key={idx}
                onClick={() => onSelectPrompt(prompt)}
                className="w-full text-left p-2.5 rounded-xl border border-appBorder bg-slate-50 hover:bg-blue-50 hover:border-blue-300 text-xs text-slate-700 hover:text-primary transition-all flex items-center justify-between group"
              >
                <span className="truncate pr-2">{prompt}</span>
                <span className="text-slate-400 group-hover:text-primary font-bold">→</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
};
