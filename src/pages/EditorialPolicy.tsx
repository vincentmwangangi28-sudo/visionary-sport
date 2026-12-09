import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BookOpen, CheckCircle2, Database, FileCheck, Mail, ShieldCheck } from 'lucide-react';

export default function EditorialPolicy() {
  const lastReviewed = 'December 2026';

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <SEO
        title="Editorial Policy & Research Standards | PredictPro Intelligence"
        description="Read PredictPro Intelligence editorial standards, verified data sourcing, statistical transparency rules, and strict educational non-gambling policy."
        canonical="/editorial-policy"
      />
      <Navbar />

      <main id="main-content" className="flex-1 container mx-auto max-w-4xl px-4 py-10 pb-20 space-y-8">
        <Breadcrumbs currentTitle="Editorial Policy" />

        <header className="space-y-3 border-b border-border pb-6">
          <p className="text-xs font-semibold text-primary tracking-wide">
            Editorial Governance · Updated {lastReviewed}
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Editorial Policy &amp; Research Standards
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-3xl">
            PredictPro Intelligence (<span className="font-mono text-foreground">www.predictpro.guru</span>) is an educational football analytics and data journalism platform. Every article, match dossier, and statistical indicator adheres to verifiable sourcing and honest uncertainty disclosures.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Card className="border-border/80 bg-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Strictly Educational Scope</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs sm:text-sm text-muted-foreground leading-relaxed space-y-2">
              <p>
                We publish football statistics, Expected Goals (xG) modeling, team form breakdowns, and player performance research strictly for sports education, journalism, and analytical literacy.
              </p>
              <p>
                PredictPro does not offer wagering recommendations, bookmaker integrations, staking advice, or guaranteed outcome claims.
              </p>
            </CardContent>
          </Card>

          <Card className="border-border/80 bg-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Database className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Verified Data &amp; Honest Gaps</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs sm:text-sm text-muted-foreground leading-relaxed space-y-2">
              <p>
                Live scores, standings, schedules, and lineups are ingested from structured football feeds (ESPN Public Football APIs and API-Football) alongside our PostgreSQL / Supabase match archive.
              </p>
              <p>
                When upstream feeds omit boxscore telemetry or Expected Goals, we display explicit unavailability disclosures instead of fabricating synthetic match figures.
              </p>
            </CardContent>
          </Card>

          <Card className="border-border/80 bg-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <FileCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>AI &amp; Statistical Model Transparency</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs sm:text-sm text-muted-foreground leading-relaxed space-y-2">
              <p>
                Natural-language tactical summaries generated via Google Gemini are grounded in real retrieved match data and clearly labeled. Quantitative match probabilities rely on documented bivariate Poisson equations audited publicly on our{' '}
                <Link to="/model-transparency" className="text-primary font-semibold hover:underline">
                  Model Transparency
                </Link>{' '}
                page.
              </p>
            </CardContent>
          </Card>

          <Card className="border-border/80 bg-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Publication &amp; Correction Workflow</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs sm:text-sm text-muted-foreground leading-relaxed space-y-2">
              <p>
                Only reviewed, published articles appear on public feeds; working research drafts remain hidden from public reading rooms and search sitemaps until editorial verification is complete.
              </p>
              <p>
                Every guide includes publication and revision dates so readers can verify seasonal context.
              </p>
            </CardContent>
          </Card>
        </div>

        <section className="rounded-xl border border-border bg-card p-6 space-y-3">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-primary" aria-hidden="true" />
            <span>Corrections &amp; Editorial Contact</span>
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Notice a statistical discrepancy, broken competition reference, or outdated article note? Contact our editorial team at{' '}
            <a href="mailto:editorial@predictpro.guru" className="text-primary font-semibold hover:underline">
              editorial@predictpro.guru
            </a>{' '}
            or visit our{' '}
            <Link to="/contact" className="text-primary font-semibold hover:underline">
              Contact page
            </Link>
            . Confirmed corrections are applied directly to the article with an updated revision stamp.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              to="/blog"
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90"
            >
              Browse Educational Articles
            </Link>
            <Link
              to="/methodology"
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-lg border border-border bg-background text-xs font-semibold hover:border-primary/50"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              View Methodology Lab
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
