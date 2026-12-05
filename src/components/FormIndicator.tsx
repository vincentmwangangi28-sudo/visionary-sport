import React from 'react';

export interface FormIndicatorProps {
  form?: string | string[] | null;
  maxItems?: number;
  size?: 'xs' | 'sm';
  emptyLabel?: string;
}

export const FormIndicator: React.FC<FormIndicatorProps> = ({
  form,
  maxItems = 5,
  size = 'sm',
  emptyLabel = 'Form unavailable',
}) => {
  const items = Array.isArray(form)
    ? form.slice(0, maxItems)
    : typeof form === 'string'
    ? form.replace(/[^WDL]/gi, '').toUpperCase().split('').slice(0, maxItems)
    : [];

  if (items.length === 0) {
    return (
      <span className="text-[11px] font-mono text-muted-foreground">{emptyLabel}</span>
    );
  }

  const dim = size === 'xs' ? 'w-4 h-4 text-[9px]' : 'w-5 h-5 text-[10px]';

  return (
    <div className="inline-flex items-center gap-1" aria-label={`Recent form: ${items.join(', ')}`}>
      {items.map((res, idx) => {
        const upper = res.toUpperCase();
        const colorClass =
          upper === 'W'
            ? 'bg-[#16C784]/20 text-[#16C784] border-[#16C784]/40'
            : upper === 'D'
            ? 'bg-[#F5B942]/20 text-[#F5B942] border-[#F5B942]/40'
            : 'bg-rose-500/20 text-rose-400 border-rose-500/40';
        return (
          <span
            key={idx}
            className={`inline-flex items-center justify-center rounded border font-mono font-black ${dim} ${colorClass}`}
            title={upper === 'W' ? 'Win' : upper === 'D' ? 'Draw' : 'Loss'}
          >
            {upper}
          </span>
        );
      })}
    </div>
  );
};

export default FormIndicator;
