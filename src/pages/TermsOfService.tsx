import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { AlertTriangle, Mail } from 'lucide-react';

export default function TermsOfService() {
  const lastUpdated = 'December 2026';

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <SEO
        title="Terms of Service | PredictPro Intelligence"
        description="Read PredictPro Intelligence terms of service covering educational football analytics usage, intellectual property, and data attribution."
        canonical="/terms"
      />
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-10 pb-20 max-w-4xl space-y-8" id="main-content">
        <Breadcrumbs currentTitle="Terms of Service" />

        <div className="space-y-3 border-b border-border pb-6">
          <p className="text-xs font-semibold text-primary">
            Terms &amp; Conditions · Updated {lastUpdated}
          </p>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Terms of Service</h1>
          <p className="text-muted-foreground text-sm md:text-base leading-relaxed">
            Please read these Terms of Service carefully before using PredictPro Intelligence (
            <a href="https://www.predictpro.guru/" className="text-primary hover:underline font-mono">
              https://www.predictpro.guru
            </a>
            ). By accessing our football analytics tools, you agree to these Terms and our{' '}
            <Link to="/privacy" className="text-primary hover:underline">
              Privacy Policy
            </Link>
            .
          </p>
        </div>

        <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 flex items-start gap-3 text-sm text-foreground">
          <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold text-amber-900 dark:text-amber-200">
              Strictly Educational &amp; Non-Gambling Platform Notice
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              PredictPro Intelligence is an independent football statistics, data journalism, and educational analytics platform. We do <strong>NOT</strong> operate wagering, bookmaker, sportsbook, or gambling services. All Expected Goals (xG) figures, Poisson simulations, and match summaries carry statistical uncertainty and are published strictly for educational study.
            </p>
          </div>
        </div>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-foreground">1. Educational Scope &amp; Eligibility</h2>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-2">
            <p>
              PredictPro is designed for football supporters, students, sports analysts, and researchers interested in quantitative match evaluation. If you register an optional account to save clubs or articles, you agree to comply with applicable local laws and provide accurate sign-in credentials.
            </p>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-foreground">2. Statistical Models &amp; No Guarantees</h2>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-2">
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                No match probability, form evaluation, or Poisson matrix constitutes financial, investment, or wagering advice.
              </li>
              <li>
                Football outcomes involve irreducible real-world variance (injuries, weather, referee decisions, tactical changes).
              </li>
              <li>
                Third-party sports feeds may occasionally lag or omit boxscore metrics; PredictPro indicates unavailability explicitly and assumes no liability for upstream feed delays.
              </li>
            </ul>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-foreground">3. Free Open Access &amp; User Accounts</h2>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-2">
            <p>
              Core analytics pages, educational articles, and methodology laboratories are freely accessible without paid subscriptions. Optional Supabase-backed accounts let you sync favorite clubs, competitions, matches, and articles across sessions. You are responsible for safeguarding access to your account credentials.
            </p>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-foreground">4. Intellectual Property &amp; Acceptable Use</h2>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-2">
            <p>
              Original editorial guides, visual layouts, code, and interactive educational modules on PredictPro remain the property of PredictPro Intelligence. Automated scraping, denial-of-service abuse, or unauthorized commercial redistribution of our API endpoints or articles is prohibited.
            </p>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-foreground">5. Advertising &amp; Editorial Independence</h2>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-2">
            <p>
              PredictPro may display advertisements via Google AdSense in compliance with Google Publisher Policies. Advertising partners do not influence our statistical methodology or editorial standards—see our{' '}
              <Link to="/editorial-policy" className="text-primary hover:underline">
                Editorial Policy
              </Link>{' '}
              and{' '}
              <Link to="/educational-disclaimer" className="text-primary hover:underline">
                Educational Disclaimer
              </Link>{' '}
              for details.
            </p>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-foreground">6. Limitation of Liability</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            PredictPro Intelligence is provided on an &quot;AS IS&quot; and &quot;AS AVAILABLE&quot; basis without express or implied warranties of uninterrupted uptime or statistical accuracy. To the maximum extent permitted by law, PredictPro is not liable for indirect or consequential damages arising from use of this educational platform.
          </p>
        </section>

        <section className="space-y-3 rounded-xl border border-border bg-card p-5">
          <h2 className="text-lg font-bold flex items-center gap-2 text-foreground">
            <Mail className="h-5 w-5 text-primary" aria-hidden="true" />
            <span>Legal &amp; Policy Inquiries</span>
          </h2>
          <div className="text-xs sm:text-sm space-y-1 font-mono text-muted-foreground">
            <p className="text-foreground font-sans font-semibold">PredictPro Intelligence — Editorial &amp; Legal Office</p>
            <p>
              Email:{' '}
              <a href="mailto:editorial@predictpro.guru" className="text-primary hover:underline">
                editorial@predictpro.guru
              </a>
            </p>
            <p>Website: https://www.predictpro.guru</p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
