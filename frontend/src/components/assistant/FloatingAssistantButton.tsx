import React, { useState, useEffect } from 'react';
import { useAssistant } from '../../context/AssistantContext';
import { useProcure } from '../../context/ProcureContext';
import { Sparkles, Bot, X } from 'lucide-react';

export const FloatingAssistantButton: React.FC = () => {
  const { isAssistantOpen, toggleAssistant } = useAssistant();
  const { t } = useProcure();
  const [showTooltip, setShowTooltip] = useState(false);

  useEffect(() => {
    // Show tooltip callout if user hasn't dismissed it in the current browser session
    const isDismissed = sessionStorage.getItem('procureai_fab_tooltip_dismissed');
    if (!isDismissed) {
      const timer = setTimeout(() => {
        setShowTooltip(true);
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleDismissTooltip = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowTooltip(false);
    sessionStorage.setItem('procureai_fab_tooltip_dismissed', 'true');
  };

  const handleButtonClick = () => {
    if (showTooltip) {
      setShowTooltip(false);
      sessionStorage.setItem('procureai_fab_tooltip_dismissed', 'true');
    }
    toggleAssistant();
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 select-none print:hidden flex flex-col items-end">
      {/* Session Tooltip Callout */}
      {showTooltip && !isAssistantOpen && (
        <div
          onClick={() => {
            handleButtonClick();
          }}
          className="mb-3 w-72 p-3.5 bg-white border-2 border-amber-300 rounded-2xl shadow-[0_10px_30px_rgba(11,31,58,0.25)] text-slate-800 text-xs animate-in slide-in-from-bottom-3 fade-in duration-300 relative cursor-pointer hover:border-amber-400 transition-all group"
        >
          {/* Close / Dismiss Button */}
          <button
            type="button"
            onClick={handleDismissTooltip}
            className="absolute top-2.5 right-2.5 p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            title={t('fab_tooltip_dismiss', 'Dismiss')}
          >
            <X className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-start gap-2.5 pr-4">
            <div className="p-1.5 rounded-lg bg-amber-100 text-amber-800 shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4 text-amber-600 animate-spin [animation-duration:8s]" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-navy-950 text-xs">
                  {t('fab_tooltip_title', 'ProcureAI Assistant')}
                </span>
                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 font-mono">
                  Live
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-snug">
                {t('fab_tooltip_text', 'Need help? Ask about tender compliance, GFR rules, or evaluation workflows.')}
              </p>
            </div>
          </div>

          {/* Pointer Triangle */}
          <div className="absolute -bottom-2 right-6 w-3.5 h-3.5 bg-white border-r-2 border-b-2 border-amber-300 rotate-45 transform" />
        </div>
      )}

      {/* Floating Action Button with Looping Glow Animation */}
      <div className="relative group">
        {/* Ambient Pulsing Aura Rings */}
        <div className="absolute -inset-1.5 rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-blue-600 opacity-40 blur-md animate-pulse [animation-duration:3s] group-hover:opacity-80 transition-opacity" />
        <div className="absolute -inset-0.5 rounded-full bg-amber-400 opacity-30 animate-ping [animation-duration:3.5s]" />

        <button
          type="button"
          onClick={handleButtonClick}
          className={`relative z-10 flex items-center gap-2.5 px-4 py-3.5 sm:px-5 sm:py-3.5 rounded-full text-white font-bold text-xs sm:text-sm shadow-[0_10px_25px_rgba(11,31,58,0.4),0_0_20px_rgba(234,88,12,0.3)] hover:shadow-[0_15px_35px_rgba(11,31,58,0.5),0_0_30px_rgba(234,88,12,0.6)] transition-all duration-300 transform active:scale-95 ${
            isAssistantOpen
              ? 'bg-[#0B1F3A] border-2 border-amber-400 ring-2 ring-amber-400/40'
              : 'bg-gradient-to-r from-[#061224] via-[#0B1F3A] to-[#163664] border-2 border-amber-400/80 hover:border-amber-300'
          }`}
          title={t('fab_button_label', 'AI Assistant')}
          aria-label={t('fab_button_label', 'AI Assistant')}
        >
          {/* Animated Icon Container */}
          <div className="relative flex items-center justify-center">
            <div className="p-1 rounded-lg bg-white/10 text-amber-400">
              <Bot className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400 transition-transform group-hover:scale-110" />
            </div>
            <Sparkles className="w-3 h-3 text-amber-300 absolute -top-1.5 -right-1.5 animate-bounce [animation-duration:2s]" />

            {/* Live Indicator Dot */}
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#0B1F3A]" />
          </div>

          {/* Static Clean Label: "AI Assistant" (or localized equivalent) */}
          <span className="tracking-tight font-extrabold text-white text-xs sm:text-sm">
            {t('fab_button_label', 'AI Assistant')}
          </span>
        </button>
      </div>
    </div>
  );
};
