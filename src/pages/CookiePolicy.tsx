import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Cookie, Shield, Eye, Settings, ExternalLink, Mail } from 'lucide-react';

export default function CookiePolicy() {
  const lastUpdated = 'December 2026';

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <SEO
        title="Cookie Policy | PredictPro Intelligence"
        description="Overview of essential authentication cookies, UI preference storage, cookieless analytics, and Google AdSense cookie choices on PredictPro Intelligence."
        canonical="/cookies"
      />
      <Navbar />

      <main className="flex-1 container mx-auto px-4 py-10 pb-20 max-w-4xl space-y-8" id="main-content">
        <Breadcrumbs currentTitle="Cookie Policy" />

        <div className="space-y-3 border-b border-border pb-6">
          <p className="text-xs font-semibold text-primary">
            Cookie Governance · Effective {lastUpdated}
          </p>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Cookie Policy</h1>
          <p className="text-muted-foreground text-sm md:text-base leading-relaxed">
            This Cookie Policy explains how PredictPro Intelligence (<span className="font-mono text-foreground">www.predictpro.guru</span>) uses essential browser storage, session cookies, and advertising cookie controls across our educational football analytics platform.
          </p>
        </div>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-foreground">1. What Are Cookies &amp; Local Storage?</h2>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-2">
            <p>
              Cookies and local browser storage allow web applications to retain sign-in sessions, display preferences, and cookie consent choices between page loads.
            </p>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-foreground">2. Categories Used on PredictPro</h2>

          <div className="grid gap-4">
            <Card className="border-border/70 bg-card">
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-base font-semibold flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-foreground">
                    <Shield className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                    1. Strictly Necessary &amp; Authentication Storage
                  </span>
                  <span className="text-xs font-mono text-muted-foreground">Always Active</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-1 text-xs text-muted-foreground leading-relaxed">
                Supports optional Supabase member authentication tokens, CSRF security state during Google OAuth sign-in, and your saved cookie consent selection.
              </CardContent>
            </Card>

            <Card className="border-border/70 bg-card">
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-base font-semibold flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-foreground">
                    <Settings className="h-4 w-4 text-primary" aria-hidden="true" />
                    2. Functional &amp; Preference Storage
                  </span>
                  <span className="text-xs font-mono text-muted-foreground">Functional</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-1 text-xs text-muted-foreground leading-relaxed">
                Remembers your selected theme (dark/light), favorite clubs, preferred competitions, recent analytics pages, and saved educational articles.
              </CardContent>
            </Card>

            <Card className="border-border/70 bg-card">
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-base font-semibold flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-foreground">
                    <Eye className="h-4 w-4 text-blue-500" aria-hidden="true" />
                    3. Cookieless Aggregate Counters
                  </span>
                  <span className="text-xs font-mono text-muted-foreground">Non-Tracking</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-1 text-xs text-muted-foreground leading-relaxed">
                PredictPro records anonymous aggregate page/feature counts without setting cross-site tracking cookies or collecting personal identifiers.
              </CardContent>
            </Card>

            <Card className="border-primary/30 bg-primary/5">
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-base font-semibold flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-foreground">
                    <Cookie className="h-4 w-4 text-amber-500" aria-hidden="true" />
                    4. Google AdSense Advertising Cookies
                  </span>
                  <span className="text-xs font-mono text-primary font-semibold">Advertising</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-1 text-xs text-muted-foreground leading-relaxed space-y-2">
                <p>
                  PredictPro partners with Google AdSense (Publisher ID <code className="bg-muted px-1 rounded font-mono">pub-1375386376692976</code>) to sustain free open-access football research.
                </p>
                <p>
                  Google may use advertising cookies to deliver relevant ads based on visits to this and other websites unless you opt out below.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        <section className="space-y-4 rounded-xl border border-border bg-card p-5">
          <h2 className="text-xl font-bold text-foreground">3. Controlling &amp; Opting Out of Cookies</h2>
          <div className="text-sm text-muted-foreground leading-relaxed space-y-3">
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong className="text-foreground">Google Ads Settings:</strong>{' '}
                <a
                  href="https://www.google.com/settings/ads"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline font-semibold inline-flex items-center gap-1"
                >
                  Manage Google Ads Personalization <ExternalLink className="h-3 w-3 inline" aria-hidden="true" />
                </a>
              </li>
              <li>
                <strong className="text-foreground">Industry Opt-Out Portals:</strong>{' '}
                <a
                  href="https://www.aboutads.info/choices/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline font-semibold inline-flex items-center gap-1"
                >
                  aboutads.info/choices <ExternalLink className="h-3 w-3 inline" aria-hidden="true" />
                </a>{' '}
                and{' '}
                <a
                  href="https://www.youronlinechoices.eu/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline font-semibold inline-flex items-center gap-1"
                >
                  youronlinechoices.eu <ExternalLink className="h-3 w-3 inline" aria-hidden="true" />
                </a>
              </li>
              <li>
                <strong className="text-foreground">Browser Controls:</strong> Chrome, Firefox, Safari, and Edge each provide privacy settings to block third-party cookies or clear site data at any time.
              </li>
            </ul>
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-bold flex items-center gap-2 text-foreground">
            <Mail className="h-5 w-5 text-primary" aria-hidden="true" />
            <span>Questions About Cookies?</span>
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Contact our Privacy Office at{' '}
            <a href="mailto:editorial@predictpro.guru" className="text-primary hover:underline font-medium">
              editorial@predictpro.guru
            </a>{' '}
            or read our full{' '}
            <Link to="/privacy" className="text-primary hover:underline font-medium">
              Privacy Policy
            </Link>
            .
          </p>
        </section>
      </main>

      <Footer />
    </div>
  );
}
