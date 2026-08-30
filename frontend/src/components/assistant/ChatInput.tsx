import React, { useState, useRef, useEffect } from 'react';
import { useAssistant } from '../../context/AssistantContext';
import { useProcure } from '../../context/ProcureContext';
import { Send } from 'lucide-react';

interface ChatInputProps {
  inputRef?: React.RefObject<HTMLTextAreaElement>;
}

export const ChatInput: React.FC<ChatInputProps> = ({ inputRef }) => {
  const [text, setText] = useState('');
  const { sendMessage, isGenerating } = useAssistant();
  const { t } = useProcure();
  const localRef = useRef<HTMLTextAreaElement>(null);
  const targetRef = inputRef || localRef;

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!text.trim() || isGenerating) return;

    sendMessage(text);
    setText('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  // Focus textarea when component mounts
  useEffect(() => {
    targetRef.current?.focus();
  }, [targetRef]);

  const placeholderText = t(
    'chatbot_input_placeholder',
    'Ask about compliance, turnover, OEM authorization, or discrepancy...'
  );

  return (
    <form onSubmit={handleSubmit} className="p-3 border-t border-appBorder bg-white">
      <div className="relative rounded-xl border border-appBorder focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 bg-surface-subtle transition-all overflow-hidden">
        <textarea
          ref={targetRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholderText}
          rows={2}
          disabled={isGenerating}
          className="w-full px-3 py-2 text-xs sm:text-[13px] bg-transparent resize-none focus:outline-none text-content placeholder:text-content-light disabled:opacity-60 leading-relaxed"
        />

        <div className="px-3 pb-2 flex items-center justify-between">
          <span className="text-[10px] text-content-muted font-mono flex items-center gap-1 hidden sm:flex">
            <span>Press</span>
            <kbd className="px-1 py-0.2 rounded bg-slate-200 border border-slate-300 text-slate-600 font-mono text-[9px]">
              Enter ↵
            </kbd>
            <span>to send</span>
          </span>

          <div className="flex items-center gap-1.5 ml-auto">
            <button
              type="submit"
              disabled={!text.trim() || isGenerating}
              className="px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95"
            >
              <span>{t('chatbot_send_btn', 'Send')}</span>
              {isGenerating ? (
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="px-1 pt-1.5 text-center text-[10px] text-slate-400">
        {t('chatbot_disclaimer', 'AI responses are generated directly from verified dossier evidence for procurement officer decision support.')}
      </div>
    </form>
  );
};
