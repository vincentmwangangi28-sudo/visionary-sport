import React from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ShieldCheck, BookOpen, BarChart3, Scale } from 'lucide-react';

export default function ResponsibleGaming() {
  return (
    <div className="min-h-screen bg-background flex flex-col justify-between text-foreground">
      <SEO
        title="Educational & Research Standards | PredictPro"
        description="PredictPro Intelligence educational disclaimer, statistical uncertainty standards, and non-gambling commitment."
        canonical="/educational-disclaimer"
      />
      <Navbar />

      <main id="main-content" className="flex-1 container mx-auto px-4 py-20 max-w-4xl space-y-8">
        <div className="rounded-2xl border border-emerald-500/30 bg-card p-6 sm:p-8 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-500 uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Educational &amp; Research Disclaimer</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
            Educational Football Intelligence &amp; Analytical Standards
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            PredictPro Intelligence (<code className="font-mono text-foreground">predictpro.guru</code>) is a dedicated football statistics, tactical research, and educational data platform. We do not operate wagering, betting, bookmaker, or gambling services.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Card className="border-border/80 bg-card">
            <CardHeader className="pb-2">
              <Scale className="w-5 h-5 text-primary mb-2" aria-hidden="true" />
              <CardTitle className="text-base font-bold">Pure Sports Intelligence</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground leading-relaxed">
              All Expected Goals (xG), match metrics, team profiles, and statistical models are published strictly for football education, journalism, and quantitative analysis.
            </CardContent>
          </Card>

          <Card className="border-border/80 bg-card">
            <CardHeader className="pb-2">
              <BarChart3 className="w-5 h-5 text-primary mb-2" aria-hidden="true" />
              <CardTitle className="text-base font-bold">Honest Model Uncertainty</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground leading-relaxed">
              Football matches involve high variance, tactical shifts, injuries, and random events. No statistical model predicts match results with certainty, and missing telemetry is always labeled honestly.
            </CardContent>
          </Card>

          <Card className="border-border/80 bg-card">
            <CardHeader className="pb-2">
              <BookOpen className="w-5 h-5 text-primary mb-2" aria-hidden="true" />
              <CardTitle className="text-base font-bold">Open Methodology</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground leading-relaxed">
              Readers can inspect our calibration methodology, Brier Score tracking, and data source coverage at any time on the{' '}
              <Link to="/model-transparency" className="text-primary underline">
                Model Transparency
              </Link>{' '}
              page.
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
}
