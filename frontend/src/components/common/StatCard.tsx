import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: string;
    isPositive: boolean;
    label?: string;
  };
  variant?: 'default' | 'primary' | 'accent' | 'warning' | 'danger' | 'success';
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  variant = 'default',
  onClick,
}) => {
  const iconVariantStyles = {
    default: 'bg-slate-100 text-slate-700',
    primary: 'bg-blue-50 text-primary',
    accent: 'bg-orange-50 text-accent',
    warning: 'bg-amber-50 text-warning',
    danger: 'bg-red-50 text-danger',
    success: 'bg-emerald-50 text-success',
  };

  const cardBorderAccent = {
    default: 'hover:border-slate-300',
    primary: 'hover:border-primary/50',
    accent: 'hover:border-accent/50',
    warning: 'hover:border-warning/50',
    danger: 'hover:border-danger/50',
    success: 'hover:border-success/50',
  };

  return (
    <div
      onClick={onClick}
      className={`card-base p-5 transition-all duration-200 ${cardBorderAccent[variant]} ${
        onClick ? 'cursor-pointer hover:shadow-card-hover' : ''
      }`}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-content-muted">{title}</p>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold tracking-tight text-navy-900">{value}</span>
            {trend && (
              <span
                className={`text-xs font-semibold ${
                  trend.isPositive ? 'text-success' : 'text-danger'
                }`}
              >
                {trend.isPositive ? '↑' : '↓'} {trend.value}
              </span>
            )}
          </div>
          {subtitle && <p className="text-xs text-content-muted">{subtitle}</p>}
        </div>
        <div className={`p-3 rounded-xl ${iconVariantStyles[variant]}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
};
