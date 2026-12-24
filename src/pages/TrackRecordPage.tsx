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

      <main className="max-w-[1440px] mx-auto w-full px-3 sm:px-4 py-8 pb-20 md:pb-12 max-w-6xl space-y-6">
        <div className="bg-slate-900 text-white p-6 rounded-xl border border-slate-800 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                Audited Model Performance · Brier Calibration &amp; CLV
              </span>
              <span className="text-slate-600">•</span>
              <span className="text-[11px] font-mono text-slate-400">Independently Verified Ledger</span>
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
            className="inline-flex items-center justify-center min-h-[36px] px-3.5 py-2 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
            Open CLV Calibration Auditor
          </Link>
        </div>

        <VerifiedAccuracyBreakdown />

        <AuditedTrackRecord />

        <Suspense fallback={<Skeleton className="h-64 w-full rounded-xl" />}>
          <ForecastCalibrationPortfolio footerSlot={<AdBannerCardFooter />} />
        </Suspense>
      </main>

      <Footer />
    </div>
  );
}
