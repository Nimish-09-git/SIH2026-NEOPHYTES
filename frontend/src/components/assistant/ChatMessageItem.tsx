import React, { useState } from 'react';
import { ChatMessage } from '../../types/assistant';
import { EmblemMark } from '../common/Logo';
import { User, Copy, Check, AlertCircle } from 'lucide-react';

interface ChatMessageItemProps {
  message: ChatMessage;
}

/**
 * Lightweight formatting for assistant markdown text (headers, bold, lists, quotes, code).
 */
function renderMarkdownContent(content: string) {
  const lines = content.split('\n');

  return (
    <div className="space-y-1.5 leading-relaxed text-xs sm:text-[12.5px]">
      {lines.map((line, idx) => {
        // Headers (### or ####)
        if (line.startsWith('### ')) {
          return (
            <h4 key={idx} className="font-bold text-navy-900 text-sm pt-1.5 pb-0.5 border-b border-slate-200">
              {line.replace('### ', '')}
            </h4>
          );
        }
        if (line.startsWith('#### ')) {
          return (
            <h5 key={idx} className="font-bold text-navy-800 text-xs pt-1">
              {line.replace('#### ', '')}
            </h5>
          );
        }

        // Blockquotes (> text)
        if (line.startsWith('> ')) {
          return (
            <div
              key={idx}
              className="p-2.5 my-1.5 rounded-lg bg-blue-50/80 border-l-3 border-l-primary text-slate-800 text-[11.5px] italic"
            >
              {line.replace('> ', '')}
            </div>
          );
        }

        // Unordered list items (- text or * text)
        if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
          const itemText = line.trim().replace(/^[-*]\s+/, '');
          return (
            <div key={idx} className="flex items-start gap-2 pl-1 py-0.5">
              <span className="text-primary font-bold mt-0.5">•</span>
              <span className="flex-1">{formatInlineStyles(itemText)}</span>
            </div>
          );
        }

        // Ordered list items (1. text)
        if (/^\d+\.\s+/.test(line.trim())) {
          const numberMatch = line.trim().match(/^(\d+\.)\s+(.*)/);
          if (numberMatch) {
            return (
              <div key={idx} className="flex items-start gap-2 pl-1 py-0.5">
                <span className="font-bold text-primary font-mono text-[11px] min-w-[16px]">
                  {numberMatch[1]}
                </span>
                <span className="flex-1">{formatInlineStyles(numberMatch[2])}</span>
              </div>
            );
          }
        }

        // Empty spacer
        if (!line.trim()) {
          return <div key={idx} className="h-1" />;
        }

        // Regular paragraph with inline formatting
        return <p key={idx}>{formatInlineStyles(line)}</p>;
      })}
    </div>
  );
}

/**
 * Parses bold (**text**), inline code (`code`), and italics (*text*).
 */
function formatInlineStyles(text: string): React.ReactNode {
  // Simple regex parser for **bold** and `code`
  const parts = text.split(/(\*\*.*?\*\*|`.*?`)/g);

  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="font-bold text-navy-950">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[11px] text-primary"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

export const ChatMessageItem: React.FC<ChatMessageItemProps> = ({ message }) => {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';
  const isError = message.isError;

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isUser) {
    return (
      <div className="flex items-start justify-end gap-2.5 pl-6 animate-in fade-in slide-in-from-right-1 duration-200">
        <div className="space-y-1 max-w-[85%] text-right">
          <div className="inline-block p-3 rounded-2xl rounded-tr-xs bg-primary text-white shadow-sm text-xs sm:text-[12.5px] leading-relaxed text-left font-medium">
            {message.content}
          </div>
          <p className="text-[10px] text-content-muted font-mono px-1">{message.timestamp}</p>
        </div>
        <div className="w-7 h-7 rounded-full bg-navy-900 text-white flex items-center justify-center shrink-0 text-xs shadow-xs">
          <User className="w-3.5 h-3.5" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2.5 pr-6 animate-in fade-in slide-in-from-left-1 duration-200">
      <div className="w-7 h-7 rounded-full bg-white border border-appBorder flex items-center justify-center shrink-0 shadow-xs mt-0.5">
        <EmblemMark size={18} />
      </div>

      <div className="space-y-1.5 max-w-[90%] flex-1">
        <div
          className={`p-3.5 rounded-2xl rounded-tl-xs shadow-card text-content ${
            isError
              ? 'bg-danger-light border border-danger-border text-danger'
              : 'bg-white border border-appBorder'
          }`}
        >
          {isError ? (
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-danger mt-0.5" />
              <div>{renderMarkdownContent(message.content)}</div>
            </div>
          ) : (
            renderMarkdownContent(message.content)
          )}

          {/* Model citation and copy button */}
          {!isError && (
            <div className="flex items-center justify-between pt-2 mt-2 border-t border-slate-100 text-[10px] text-content-muted">
              <span className="font-mono truncate max-w-[190px]">
                {message.modelUsed || 'ProcureAI Intelligence Engine'}
              </span>
              <button
                onClick={handleCopy}
                className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-navy-900 transition-colors flex items-center gap-1"
                title="Copy Response"
              >
                {copied ? (
                  <>
                    <Check className="w-3 h-3 text-success" />
                    <span className="text-success text-[9px] font-semibold">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span className="text-[9px]">Copy</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        <p className="text-[10px] text-content-muted font-mono px-1">{message.timestamp}</p>
      </div>
    </div>
  );
};
