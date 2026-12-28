import React, { Suspense } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { AuditedTrackRecord } from '@/components/AuditedTrackRecord';
import { VerifiedAccuracyBreakdown } from '@/components/VerifiedAccuracyBreakdown';
import { Skeleton } from '@/components/ui/skeleton';
import { lazyWithRetry } from '@/lib/lazyWithRetry';
import { ShieldCheck } from 'lucide-react';
import { AdBannerCardFooter } from '@/components/AdBanner';

const ForecastCalibrationPortfolio = lazyWithRetry(() =>
  import('@/components/ForecastCalibrationPortfolio').then((m) => ({
    default: m.ForecastCalibrationPortfolio,
  }))
);

export default function TrackRecordPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col justify-between">
      <SEO
        title="Verified AI Prediction Track Record & Historical ROI"
        description="Transparent, independently audited football prediction track record. Check our verified Brier calibration score, CLV beat rate, hit rates, and league accuracy."
        keywords="verified football analytics, audited prediction track record, brier score calibration, closing line value beat rate, transparent statistical ledger"
      />
      <Navbar />

      <main className="mx-auto w-full px-3 sm:px-4 py-8 pb-20 md:pb-12 max-w-6xl space-y-6">
        <div className="bg-slate-900 text-white p-5 sm:p-6 rounded-xl border border-slate-800 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5 text-xs">
              <span className="font-semibold text-emerald-400">
                Audited Model Performance
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-slate-400">Brier Calibration &amp; Closing Line Value</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Audited Track Record &amp; Model Calibration
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-3xl">
              Complete mathematical transparency. Explore our historical prediction ledger, Brier score probability calibration, and performance by league and market.
            </p>
          </div>
          <Link
            to="/clv-calibration-auditor"
            className="inline-flex items-center justify-center min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
            Open CLV Calibration Auditor
          </Link>
        </div>

        <VerifiedAccuracyBreakdown />

        <section
          aria-label="How PredictPro Audits Results"
          data-testid="track-record-audit-explainer"
          className="rounded-xl border border-border bg-card p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-bold text-foreground">
              How Every Pick Is Audited
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <Link to="/methodology" className="text-primary font-semibold hover:underline">
                Methodology
              </Link>
              <span className="text-muted-foreground" aria-hidden="true">·</span>
              <Link to="/model-transparency" className="text-primary font-semibold hover:underline">
                Model Transparency
              </Link>
              <span className="text-muted-foreground" aria-hidden="true">·</span>
              <Link to="/performance" className="text-primary font-semibold hover:underline">
                Performance
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-muted-foreground leading-relaxed">
            <div className="space-y-1">
              <h3 className="font-semibold text-foreground">Official Full-Time Settlement</h3>
              <p>
                Logged picks settle automatically against official final match scores. Postponed, abandoned, or missing-result fixtures are excluded rather than guessed.
              </p>
            </div>
            <div className="space-y-1">
              <h3 className="font-semibold text-foreground">Probability Calibration (Brier)</h3>
              <p>
                We track how closely forecast percentages match real outcomes. A lower Brier score confirms better calibration across both high-confidence and tight fixtures.
              </p>
            </div>
            <div className="space-y-1">
              <h3 className="font-semibold text-foreground">Closing Line Value (CLV)</h3>
              <p>
                Where opening and closing market prices exist, we measure whether our model beat the final market line to separate repeatable edge from short-term variance.
              </p>
            </div>
          </div>
        </section>

        <AuditedTrackRecord />

        <Suspense fallback={<Skeleton className="h-64 w-full rounded-xl" />}>
          <ForecastCalibrationPortfolio footerSlot={<AdBannerCardFooter />} />
        </Suspense>
      </main>

      <Footer />
    </div>
  );
}
