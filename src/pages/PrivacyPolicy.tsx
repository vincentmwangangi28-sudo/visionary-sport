import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, Lock, Eye, ExternalLink, Mail } from 'lucide-react';

export default function PrivacyPolicy() {
  const lastUpdated = 'December 2026';

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <SEO
        title="Privacy Policy | PredictPro Intelligence"
        description="Learn how PredictPro Intelligence collects privacy-preserving aggregate counters, manages account preferences via Supabase, and supports cookie controls."
        canonical="/privacy"
      />
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-10 pb-20 max-w-4xl space-y-8" id="main-content">
        <Breadcrumbs currentTitle="Privacy Policy" />

        <div className="space-y-3 border-b border-border pb-6">
          <p className="text-xs font-semibold text-primary">
            Legal &amp; Data Governance · Updated {lastUpdated}
          </p>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Privacy Policy</h1>
          <p className="text-muted-foreground text-sm md:text-base leading-relaxed">
            PredictPro Intelligence (<span className="font-mono text-foreground">www.predictpro.guru</span>, &quot;we&quot;, &quot;our&quot;, or &quot;us&quot;) is committed to protecting visitor privacy and minimizing personal data collection across our educational football analytics platform.
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <Card className="border-border/70 bg-card">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Lock className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                <span>Minimal Data Principle</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 text-xs text-muted-foreground leading-relaxed">
              We encrypt traffic via HTTPS/TLS, store cookieless aggregate page counters without personal identifiers, and never sell user data.
            </CardContent>
          </Card>

          <Card className="border-border/70 bg-card">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Eye className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Cookie &amp; Ad Controls</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 text-xs text-muted-foreground leading-relaxed">
              Google AdSense advertising cookies are disclosed transparently with direct opt-out links.
            </CardContent>
          </Card>

          <Card className="border-border/70 bg-card">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Shield className="h-4 w-4 text-amber-500" aria-hidden="true" />
                <span>Educational Scope</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0 text-xs text-muted-foreground leading-relaxed">
              PredictPro is a free educational football research publication and never collects payment card or wagering details.
            </CardContent>
          </Card>
        </div>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-foreground">1. Data Controller &amp; Scope</h2>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-2">
            <p>
              The controller responsible for platform data processing is PredictPro Intelligence, accessible at{' '}
              <a href="https://www.predictpro.guru/" className="text-primary hover:underline font-mono">
                https://www.predictpro.guru
              </a>
              . Privacy inquiries may be sent to{' '}
              <a href="mailto:editorial@predictpro.guru" className="text-primary hover:underline font-medium">
                editorial@predictpro.guru
              </a>
              .
            </p>
            <p>
              This policy applies across desktop browsers, mobile web browsers, and installed Progressive Web App (PWA) sessions.
            </p>
          </div>
        </section>

        <section className="space-y-4 rounded-xl border border-primary/20 bg-primary/5 p-5">
          <h2 className="text-xl font-bold text-foreground">
            2. Google AdSense &amp; Third-Party Advertising Disclosure
          </h2>
          <div className="text-sm text-foreground/90 leading-relaxed space-y-3">
            <p>
              To keep PredictPro educational tools and football data freely accessible, the platform may display advertisements served via Google AdSense:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-muted-foreground">
              <li>
                <strong className="text-foreground">Third-Party Advertising Vendors:</strong> Third-party vendors, including Google, use cookies to serve ads based on prior visits to this site or other websites.
              </li>
              <li>
                <strong className="text-foreground">Opting Out of Personalized Ads:</strong> You can disable personalized advertising anytime via{' '}
                <a
                  href="https://www.google.com/settings/ads"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary font-semibold hover:underline inline-flex items-center gap-1"
                >
                  Google Ads Settings <ExternalLink className="h-3 w-3 inline" aria-hidden="true" />
                </a>
                ,{' '}
                <a
                  href="https://www.aboutads.info/choices/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary font-semibold hover:underline inline-flex items-center gap-1"
                >
                  aboutads.info <ExternalLink className="h-3 w-3 inline" aria-hidden="true" />
                </a>
                , or{' '}
                <a
                  href="https://www.youronlinechoices.eu/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary font-semibold hover:underline inline-flex items-center gap-1"
                >
                  youronlinechoices.eu <ExternalLink className="h-3 w-3 inline" aria-hidden="true" />
                </a>
                .
              </li>
              <li>
                <strong className="text-foreground">Publisher Verification:</strong> Authorized seller records are published at <code className="bg-muted px-1.5 py-0.5 rounded font-mono text-xs">/ads.txt</code> and <code className="bg-muted px-1.5 py-0.5 rounded font-mono text-xs">/app-ads.txt</code> for Google AdSense Publisher ID <code className="bg-muted px-1.5 py-0.5 rounded font-mono text-xs">pub-1375386376692976</code>.
              </li>
            </ul>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-foreground">3. Information Collected &amp; Service Providers</h2>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-3">
            <div>
              <h3 className="font-semibold text-foreground">A. Privacy-Preserving Feature Counters</h3>
              <p>
                PredictPro records anonymous aggregate counts of high-level feature engagement (for example homepage visits, Match Centre views, team/player profile lookups, search submissions, and saved bookmark events) without storing IP addresses, personal identifiers, advertising fingerprints, or tracking cookies.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-foreground">B. Optional Account &amp; Watchlist Sync (Supabase)</h3>
              <p>
                Browsing PredictPro does not require an account. If you choose to create an account via email or Google Sign-In through Supabase Authentication, we store your email address, chosen display name, favorite clubs, competitions, saved matches, and saved educational articles so your dashboard persists across devices. You can clear notifications anytime via one-click unsubscribe in your dashboard.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-foreground">C. External Football Data &amp; AI Assistant Feeds</h3>
              <p>
                Match scores, standings, and team data are fetched server-side from ESPN Public Football Feeds and API-Football. Prompts submitted to the AI Football Research Assistant are processed via Google Gemini API without exposing your account credentials.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-foreground">4. Your GDPR &amp; International Privacy Rights</h2>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-2">
            <p>
              Users in the European Economic Area, United Kingdom, Kenya, California, and worldwide may request access to, correction of, or deletion of personal account records held in Supabase. Send verified account inquiries to{' '}
              <a href="mailto:editorial@predictpro.guru" className="text-primary hover:underline font-medium">
                editorial@predictpro.guru
              </a>
              .
            </p>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-foreground">5. Children&apos;s Privacy</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            PredictPro accounts are intended for users aged 16 and older (or the minimum digital consent age in your jurisdiction). We do not knowingly collect personal account profiles from younger children. Contact{' '}
            <a href="mailto:editorial@predictpro.guru" className="text-primary hover:underline">
              editorial@predictpro.guru
            </a>{' '}
            if you believe minor data was submitted inadvertently.
          </p>
        </section>

        <section className="space-y-3 rounded-xl border border-border bg-card p-5">
          <h2 className="text-lg font-bold flex items-center gap-2 text-foreground">
            <Mail className="h-5 w-5 text-primary" aria-hidden="true" />
            <span>Privacy Contact</span>
          </h2>
          <div className="text-xs sm:text-sm space-y-1 font-mono text-muted-foreground">
            <p className="text-foreground font-sans font-semibold">PredictPro Intelligence — Privacy Office</p>
            <p>
              Email:{' '}
              <a href="mailto:editorial@predictpro.guru" className="text-primary hover:underline">
                editorial@predictpro.guru
              </a>
            </p>
            <p>Publisher ID: ca-pub-1375386376692976</p>
            <p>Website: https://www.predictpro.guru</p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
