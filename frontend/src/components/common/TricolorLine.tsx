import React from 'react';

interface TricolorLineProps {
  height?: string;
  className?: string;
}

export const TricolorLine: React.FC<TricolorLineProps> = ({
  height = 'h-[3px]',
  className = '',
}) => {
  return (
    <div className={`${height} w-full grid grid-cols-3 shrink-0 select-none ${className}`} aria-hidden="true">
      <div className="bg-[#EA580C]"></div> {/* Saffron / Orange */}
      <div className="bg-[#FFFFFF]"></div> {/* White */}
      <div className="bg-[#16A34A]"></div> {/* Green */}
    </div>
  );
};
