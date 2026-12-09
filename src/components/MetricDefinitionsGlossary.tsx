import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  EDUCATIONAL_GLOSSARY_TERMS,
  EDUCATIONAL_SHARE_TEMPLATES,
} from '@/data/editorialLibrary';
import { BookOpen, Check, Copy, Share2, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

interface MetricDefinitionsGlossaryProps {
  compact?: boolean;
  title?: string;
}

export function MetricDefinitionsGlossary({
  compact = false,
  title = 'Football Analytics Metric Definitions',
}: MetricDefinitionsGlossaryProps) {
  const terms = compact ? EDUCATIONAL_GLOSSARY_TERMS.slice(0, 4) : EDUCATIONAL_GLOSSARY_TERMS;

  return (
    <section
      aria-label="Football Analytics Glossary and Metric Definitions"
      data-testid="metric-definitions-glossary"
      className="rounded-xl border border-border bg-card p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
            <span>{title}</span>
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Clear definitions of statistical terms used across PredictPro match telemetry and research reports.
          </p>
        </div>
        <Link
          to="/methodology"
          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline whitespace-nowrap shrink-0 min-h-[44px] sm:min-h-0"
        >
          <span>Full Statistical Methodology</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {terms.map((item) => (
          <article
            key={item.id}
            className="rounded-lg border border-border/80 bg-background/60 p-4 space-y-2"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-bold text-foreground">{item.term}</h3>
              <span className="text-[11px] font-mono text-primary font-semibold shrink-0">
                {item.shortLabel}
              </span>
            </div>
            {item.formula && (
              <p className="text-[11px] font-mono text-muted-foreground bg-muted/50 px-2.5 py-1.5 rounded border border-border/60 overflow-x-auto">
                {item.formula}
              </p>
            )}
            <p className="text-xs text-muted-foreground leading-relaxed">{item.explanation}</p>
            <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
              <span className="text-foreground/85 font-medium truncate">{item.whyItMatters}</span>
              <Link
                to={item.learnMoreRoute}
                className="text-primary font-semibold hover:underline shrink-0"
              >
                Explore →
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function EducationalShareTemplatesPanel() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      toast.success(`Copied "${label}" educational insight template.`);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      toast.info(text);
    }
  };

  return (
    <section
      aria-label="Educational Share Templates"
      data-testid="educational-share-templates"
      className="rounded-xl border border-border bg-card p-5 sm:p-6 space-y-4"
    >
      <div className="border-b border-border pb-3">
        <h2 className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
          <Share2 className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
          <span>Share Educational Football Insights</span>
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Ready-to-share analytical summaries for study groups, football newsletters, and tactical discussions.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {EDUCATIONAL_SHARE_TEMPLATES.map((tpl) => {
          const isCopied = copiedId === tpl.id;
          return (
            <div
              key={tpl.id}
              className="rounded-lg border border-border/80 bg-background/60 p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="text-xs text-muted-foreground font-medium">{tpl.audience}</div>
                <h3 className="text-sm font-bold text-foreground">{tpl.label}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{tpl.summary}</p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(tpl.id, tpl.templateText, tpl.label)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 rounded-lg border border-border bg-card hover:border-primary/50 hover:text-primary text-xs font-semibold transition-colors cursor-pointer"
              >
                {isCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                    <span>Copied Summary</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy Share Template</span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
