import React from 'react';
import { EmblemMark, Logo } from './Logo';

export { EmblemMark, Logo };

interface GovEmblemProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'emblem' | 'tricolor' | 'combined';
  showText?: boolean;
}

export const GovEmblem: React.FC<GovEmblemProps> = ({
  className = '',
  size = 'md',
  variant = 'combined',
  showText = true,
}) => {
  const getDims = () => {
    switch (size) {
      case 'sm':
        return { iconSize: 28, textClass: 'text-[11px]' };
      case 'lg':
        return { iconSize: 42, textClass: 'text-sm' };
      case 'xl':
        return { iconSize: 54, textClass: 'text-base' };
      case 'md':
      default:
        return { iconSize: 34, textClass: 'text-xs' };
    }
  };

  const { iconSize } = getDims();

  // Subtle Government Tricolour Accent Badge
  const TricolorBadge = (
    <div className="w-8 h-8 rounded-lg overflow-hidden border border-appBorder shadow-xs flex flex-col shrink-0">
      <div className="h-1/3 bg-[#EA580C]"></div>
      <div className="h-1/3 bg-white flex items-center justify-center relative">
        <div className="w-2.5 h-2.5 rounded-full border border-primary flex items-center justify-center">
          <div className="w-0.5 h-0.5 rounded-full bg-primary"></div>
        </div>
      </div>
      <div className="h-1/3 bg-[#16A34A]"></div>
    </div>
  );

  if (variant === 'emblem') {
    return (
      <div className={`inline-flex items-center ${className}`}>
        <EmblemMark size={iconSize} />
      </div>
    );
  }

  if (variant === 'tricolor') {
    return <div className={`inline-flex items-center ${className}`}>{TricolorBadge}</div>;
  }

  return (
    <Logo
      size={size}
      showSubtitle={showText}
      className={className}
      variant="light"
    />
  );
};
