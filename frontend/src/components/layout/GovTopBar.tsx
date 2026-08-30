import React, { useState, useEffect } from 'react';
import { Phone, Clock, Globe, Check } from 'lucide-react';
import { useProcure } from '../../context/ProcureContext';
import { SupportedLanguage } from '../../i18n/translations';

export const GovTopBar: React.FC = () => {
  const { language, setLanguage, t } = useProcure();
  const [currentTime, setCurrentTime] = useState('');
  const [fontSize, setFontSize] = useState<'normal' | 'large' | 'larger'>('normal');
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const options: Intl.DateTimeFormatOptions = {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      };
      setCurrentTime(`${now.toLocaleDateString('en-IN', options)} IST`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleFontSize = (size: 'normal' | 'large' | 'larger') => {
    setFontSize(size);
    const root = document.documentElement;
    if (size === 'normal') root.style.fontSize = '16px';
    if (size === 'large') root.style.fontSize = '17px';
    if (size === 'larger') root.style.fontSize = '18px';
  };

  const languages: Array<{ code: SupportedLanguage; label: string; subLabel: string }> = [
    { code: 'en', label: 'English', subLabel: 'English' },
    { code: 'hi', label: 'हिन्दी', subLabel: 'Hindi' },
    { code: 'mr', label: 'मराठी', subLabel: 'Marathi' },
  ];

  const currentLangObj = languages.find(l => l.code === language) || languages[0];

  return (
    <div className="w-full bg-[#071426] text-slate-300 text-[11px] border-b border-[#132B4F] select-none z-50">
      {/* Government Tricolor Accent Stripe: Orange / White / Green (5px) */}
      <div className="h-[5px] w-full grid grid-cols-3">
        <div className="bg-[#EA580C]"></div> {/* Saffron / Orange */}
        <div className="bg-[#FFFFFF]"></div> {/* White */}
        <div className="bg-[#16A34A]"></div> {/* Green */}
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-2">
        {/* Left: Government of India / Bharat Sarkar Identifiers */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 font-medium text-slate-200">
            <span className="font-semibold text-white tracking-wide">{t('bharat_sarkar')}</span>
            <span className="text-slate-400">|</span>
            <span>{t('gov_india')}</span>
          </div>

          <span className="hidden md:inline text-slate-600">•</span>

          <div className="hidden md:flex items-center gap-1 text-slate-300 font-medium">
            <span>{t('ministry_commerce')}</span>
          </div>
        </div>

        {/* Right: Accessibility & Official Utilities */}
        <div className="flex items-center gap-3 sm:gap-4 text-[10px] sm:text-[11px]">
          {/* Live IST Clock */}
          <div className="hidden lg:flex items-center gap-1 text-slate-300 font-mono">
            <Clock className="w-3 h-3 text-accent" />
            <span>{currentTime || '26 Aug 2026, 16:05:00 IST'}</span>
          </div>

          <span className="hidden lg:inline text-slate-600">|</span>

          {/* Text Size Control */}
          <div className="flex items-center gap-1 bg-[#0B1F3A] px-1.5 py-0.5 rounded border border-[#1D3B68]">
            <span className="text-slate-400 text-[10px] pr-1">{t('text_size')}:</span>
            <button
              onClick={() => handleFontSize('normal')}
              className={`px-1 rounded hover:text-white font-bold ${fontSize === 'normal' ? 'text-white bg-primary/60' : 'text-slate-400'}`}
              title="Standard Font Size"
            >
              A-
            </button>
            <button
              onClick={() => handleFontSize('large')}
              className={`px-1 rounded hover:text-white font-bold ${fontSize === 'large' ? 'text-white bg-primary/60' : 'text-slate-400'}`}
              title="Medium Font Size"
            >
              A
            </button>
            <button
              onClick={() => handleFontSize('larger')}
              className={`px-1 rounded hover:text-white font-bold ${fontSize === 'larger' ? 'text-white bg-primary/60' : 'text-slate-400'}`}
              title="Large Font Size"
            >
              A+
            </button>
          </div>

          {/* Multilingual Selector: English | हिन्दी | मराठी */}
          <div className="relative">
            <button
              onClick={() => setIsLangDropdownOpen(prev => !prev)}
              className="flex items-center gap-1.5 bg-[#0B1F3A] hover:bg-[#132B4F] px-2.5 py-0.5 rounded border border-[#1D3B68] text-white font-bold transition-colors"
              title="Change Portal Language (भाषा निवडा)"
            >
              <Globe className="w-3.5 h-3.5 text-accent" />
              <span>{currentLangObj.label}</span>
            </button>

            {isLangDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setIsLangDropdownOpen(false)}
                />
                <div className="absolute right-0 mt-1 w-36 bg-[#0B1F3A] border border-[#1D3B68] rounded-lg shadow-xl z-50 overflow-hidden divide-y divide-[#132B4F]">
                  {languages.map(l => (
                    <button
                      key={l.code}
                      onClick={() => {
                        setLanguage(l.code);
                        setIsLangDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-1.5 text-xs flex items-center justify-between transition-colors ${
                        language === l.code
                          ? 'bg-primary/60 text-white font-bold'
                          : 'text-slate-300 hover:bg-[#132B4F] hover:text-white'
                      }`}
                    >
                      <span className="text-xs">{l.label}</span>
                      {language === l.code && (
                        <Check className="w-3.5 h-3.5 text-accent" />
                      )}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Helpdesk */}
          <div className="hidden sm:flex items-center gap-1 text-slate-300">
            <Phone className="w-3 h-3 text-emerald-400" />
            <span>{t('gem_toll_free')}: <strong>1800-419-3436</strong></span>
          </div>
        </div>
      </div>
    </div>
  );
};
