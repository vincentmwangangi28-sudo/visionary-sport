import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEO } from '@/components/SEO';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import {
  Brain,
  Globe,
  Shield,
  TrendingUp,
  Users,
  Zap,
  Mail,
  CheckCircle2,
  FileText,
  Scale,
} from 'lucide-react';

const ARCHITECTURE_PILLARS = [
  {
    name: 'Quantitative Statistical Engine',
    role: 'Bivariate Poisson & Expected Goals (xG)',
    desc: 'Computes transparent team attacking/defensive lambdas, rolling match form splits, and Brier Score calibration audits.',
  },
  {
    name: 'Verified Live Match Feeds',
    role: 'ESPN Public Football APIs + API-Football',
    desc: 'Delivers verified fixtures, live match clocks, standings, lineups, and explicit unavailability notices when telemetry gaps exist.',
  },
  {
    name: 'Global Competition Coverage',
    role: 'European, African, American & Asian Leagues',
    desc: 'Indexes UEFA Champions League, English Premier League, Kenyan Premier League (KPL), CAF Champions League, MLS, and more.',
  },
  {
    name: 'Open-Access Research Desk',
    role: '100% Free Educational Platform',
    desc: 'All match telemetry, team comparisons, player Per-90 studies, and methodology tools are freely accessible without paywalls.',
  },
];

const VALUES = [
  {
    icon: Brain,
    title: 'Data-Driven Football Science',
    desc: 'Every match breakdown relies on verifiable competition tables, shot quality metrics, and historical head-to-head records.',
  },
  {
    icon: Shield,
    title: 'Audited Transparency',
    desc: 'We publish explicit model assumptions, Brier calibration checks, and unedited historical logs on Model Transparency.',
  },
  {
    icon: Globe,
    title: 'International League Reach',
    desc: 'From the English Premier League and Champions League to the Kenyan Premier League (KPL) and continental competitions.',
  },
  {
    icon: TrendingUp,
    title: 'Probabilistic Literacy',
    desc: 'Our interactive Poisson laboratory helps supporters and students interpret statistical probability distributions honestly.',
  },
  {
    icon: Users,
    title: 'Personalized Research Workspace',
    desc: 'Save favorite clubs, competitions, matches, and educational articles inside your personal dashboard across sessions.',
  },
  {
    icon: Zap,
    title: 'Real-Time Matchday Reliability',
    desc: 'Automated synchronization pipelines keep fixtures, standings, and verified scoreboards updated continuously.',
  },
];

export default function About() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SEO
        title="About PredictPro Intelligence | Educational Football Analytics"
        description="Discover PredictPro Intelligence — an educational football statistics and tactical analytics platform powered by Expected Goals (xG), Bivariate Poisson modeling, and verified match feeds."
        canonical="/about"
        keywords="about predictpro intelligence, educational football analytics, expected goals modeling, football research platform"
      />
      <Navbar />
      <main id="main-content" className="pb-16">
        <div className="container mx-auto px-4 max-w-5xl pt-6">
          <Breadcrumbs currentTitle="About PredictPro" />
        </div>

        {/* Hero */}
        <section className="container mx-auto px-4 py-14 max-w-4xl text-center space-y-5">
          <p className="text-xs font-semibold text-primary">
            Independent Educational Football Intelligence Publication
          </p>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight">
            Understand Football Beyond the Scoreline
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            PredictPro Intelligence (<span className="font-mono text-foreground">www.predictpro.guru</span>) pairs verified live football data, Expected Goals (xG) modeling, and transparent statistical education across international leagues.
          </p>
          <div className="flex gap-3 justify-center flex-wrap pt-2">
            <Link to="/methodology">
              <Button size="lg" className="gap-2 min-h-[44px]">
                <Zap className="h-4 w-4" aria-hidden="true" />
                Explore Statistical Methodology
              </Button>
            </Link>
            <Link to="/editorial-policy">
              <Button variant="outline" size="lg" className="min-h-[44px]">
                Read Editorial Policy
              </Button>
            </Link>
          </div>
        </section>

        {/* Core Principles */}
        <section className="bg-muted/30 py-14">
          <div className="container mx-auto px-4 max-w-5xl">
            <h2 className="text-2xl font-bold text-center mb-8">
              Core Editorial &amp; Analytical Principles
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {VALUES.map(({ icon: Icon, title, desc }) => (
                <Card key={title} className="border-border/80 bg-card">
                  <CardContent className="p-5 space-y-2">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                      <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
                    </div>
                    <h3 className="font-bold text-base">{title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Architecture */}
        <section className="container mx-auto px-4 py-14 max-w-5xl">
          <h2 className="text-2xl font-bold text-center mb-2">
            Our Statistical &amp; Data Architecture
          </h2>
          <p className="text-muted-foreground text-sm text-center mb-8">
            Verified sports telemetry pipelines paired with transparent quantitative explanations
          </p>
          <div className="grid sm:grid-cols-2 gap-4">
            {ARCHITECTURE_PILLARS.map((pillar) => (
              <Card key={pillar.name} className="border-border/80 bg-card">
                <CardContent className="p-5 space-y-1">
                  <p className="text-xs text-primary font-semibold">{pillar.role}</p>
                  <p className="font-bold text-base">{pillar.name}</p>
                  <p className="text-sm text-muted-foreground leading-relaxed">{pillar.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Editorial Governance */}
        <section className="container mx-auto px-4 pb-12 max-w-5xl">
          <Card className="border-border/80 bg-card">
            <CardContent className="p-6 sm:p-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="font-semibold text-primary">Editorial Governance &amp; Transparency</span>
                <span className="font-mono">Publisher ID: pub-1375386376692976</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold">
                Verification, Data Integrity &amp; Publisher Standards
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Every match centre dossier, statistical table, and research article on PredictPro undergoes integrity validation against structured competition feeds (ESPN Public Football APIs and API-Football) overseen by the PredictPro Editorial &amp; Engineering Desk. Settled model logs remain permanently inspectable on{' '}
                <Link to="/model-transparency" className="text-primary hover:underline font-medium">
                  Model Transparency
                </Link>{' '}
                and our{' '}
                <Link to="/archive" className="text-primary hover:underline font-medium">
                  Historical Match Archive
                </Link>
                .
              </p>
              <div className="flex flex-wrap gap-4 pt-2 text-xs">
                <Link to="/editorial-policy" className="inline-flex items-center gap-1.5 text-primary hover:underline font-semibold min-h-[44px] sm:min-h-0">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Editorial Policy
                </Link>
                <Link to="/privacy" className="inline-flex items-center gap-1.5 text-primary hover:underline font-semibold min-h-[44px] sm:min-h-0">
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" /> Privacy Policy
                </Link>
                <Link to="/terms" className="inline-flex items-center gap-1.5 text-primary hover:underline font-semibold min-h-[44px] sm:min-h-0">
                  <Scale className="h-3.5 w-3.5" aria-hidden="true" /> Terms of Service
                </Link>
                <Link to="/cookies" className="inline-flex items-center gap-1.5 text-primary hover:underline font-semibold min-h-[44px] sm:min-h-0">
                  <Shield className="h-3.5 w-3.5" aria-hidden="true" /> Cookie Policy
                </Link>
                <Link to="/educational-disclaimer" className="inline-flex items-center gap-1.5 text-primary hover:underline font-semibold min-h-[44px] sm:min-h-0">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Educational Disclaimer
                </Link>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Educational Notice */}
        <section className="bg-muted/40 border-y border-border py-8">
          <div className="container mx-auto px-4 max-w-3xl text-center space-y-2">
            <Shield className="h-7 w-7 text-primary mx-auto" aria-hidden="true" />
            <h2 className="font-bold text-lg">Educational Football Analytics Notice</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              PredictPro Intelligence is an independent statistical research and sports education publication. We are <strong>NOT</strong> a bookmaker or gambling operator and do not provide wagering recommendations. All statistical models carry uncertainty and are published strictly for educational football research.
            </p>
          </div>
        </section>

        {/* Editorial Contact */}
        <section className="container mx-auto px-4 pt-12 max-w-3xl text-center space-y-4">
          <h2 className="text-2xl font-bold">Contact Our Editorial &amp; Engineering Desk</h2>
          <p className="text-muted-foreground text-sm">
            Questions, correction requests, or data inquiries — reach our team directly.
          </p>
          <div className="flex gap-3 justify-center flex-wrap">
            <a href="mailto:editorial@predictpro.guru">
              <Button variant="outline" className="gap-2 min-h-[44px]">
                <Mail className="h-4 w-4" aria-hidden="true" />
                editorial@predictpro.guru
              </Button>
            </a>
            <Link to="/contact">
              <Button className="gap-2 min-h-[44px]">Open Editorial Contact Form</Button>
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
