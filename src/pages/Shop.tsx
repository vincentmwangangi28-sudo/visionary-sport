import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SEO } from "@/components/SEO";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CoinShop } from "@/components/CoinShop";
import { PaymentDialog } from "@/components/PaymentDialog";
import { MpesaPaymentDialog } from "@/components/MpesaPaymentDialog";
import {
  CheckCircle2,
  Sparkles,
  Globe,
  ShieldCheck,
  Zap,
  CreditCard,
  Smartphone,
  Ban,
  Bell,
  ArrowRight,
  BarChart2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { safeJsonLd } from "@/lib/safeJsonLd";

const FREE_HIGHLIGHTS = [
  "Daily AI match predictions across 115+ global leagues",
  "Expected Goals (xG), form streaks & Poisson scoreline matrices",
  "Live Match Centre, standings, xPTS & head-to-head stats",
  "Supported by non-intrusive partner ads",
];

const PRO_HIGHLIGHTS = [
  "100% ad-free browsing (no banners, vignettes, or overlays)",
  "Faster page loads & cleaner mobile matchday focus",
  "Priority Telegram & browser matchday alerts",
  "Directly supports independent football data & research",
];

const SHOP_FAQS = [
  {
    q: "Do I lose any predictions or xG stats on the free plan?",
    a: "No. Every match prediction, Poisson matrix, and league hub across 115+ competitions stays open for free, supported by ads.",
  },
  {
    q: "What exactly does Ad-Free Pro remove?",
    a: "It removes all display banners, in-feed ad slots, sponsor strips, and Monetag vignette overlays across your signed-in devices.",
  },
  {
    q: "Can I pay via M-Pesa or cancel anytime?",
    a: "Yes. Choose either card billing ($4.99/mo) or M-Pesa (KES 500/mo). You can cancel renewal whenever you like with no lock-in.",
  },
  {
    q: "How fast does ad-free status activate?",
    a: "Immediately after payment confirmation while signed in to your PredictPro account — refresh any page to browse ad-free.",
  },
];

export default function Shop() {
  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="PredictPro Ad-Free Pro Supporter & Open-Access Pass"
        description="Enjoy PredictPro ad-free with the Pro Supporter plan ($4.99/mo or KES 500/mo via M-Pesa). Core football statistics and match forecasts remain free."
        canonical="/shop"
        keywords="predictpro ad free, football analytics pro plan, ad free soccer stats, predictpro supporter"
      />
      <script type="application/ld+json">
        {safeJsonLd({
          "@context": "https://schema.org",
          "@type": "Product",
          "@id": "https://www.predictpro.guru/shop#product",
          name: "PredictPro Ad-Free Pro Supporter",
          description:
            "Monthly supporter pass removing all display banners, vignettes, and ad overlays across PredictPro while keeping core football analytics free for everyone.",
          image: "https://www.predictpro.guru/og-image.jpg",
          brand: {
            "@type": "Brand",
            name: "PredictPro",
          },
          offers: {
            "@type": "Offer",
            url: "https://www.predictpro.guru/shop",
            priceCurrency: "USD",
            price: "4.99",
            priceValidUntil: "2027-12-31",
            availability: "https://schema.org/InStock",
            itemCondition: "https://schema.org/NewCondition",
          },
        })}
      </script>
      <script type="application/ld+json">
        {safeJsonLd({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: SHOP_FAQS.map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: {
              "@type": "Answer",
              text: item.a,
            },
          })),
        })}
      </script>
      <Navbar />
      <main className="container mx-auto px-4 py-10 sm:py-14 pb-20 md:pb-12 max-w-5xl">
        <div className="text-center mb-10">
          <Badge className="mb-3 bg-primary/10 text-primary border border-primary/25 px-3.5 py-1 text-xs font-bold">
            <Sparkles className="h-3.5 w-3.5 mr-1.5 inline" />
            Core Analytics Free · Optional Ad-Free Upgrade
          </Badge>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight mb-3">
            Go Ad-Free with PredictPro Pro
          </h1>
          <p className="text-muted-foreground text-base sm:text-lg max-w-2xl mx-auto">
            All match predictions and xG models stay open to everyone, supported by ads. Upgrade to Ad-Free Pro for a faster, distraction-free experience while backing independent football research.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-10">
          <Card className="flex flex-col border-border/80">
            <CardHeader>
              <div className="flex items-center justify-between mb-1">
                <CardTitle className="text-xl font-black">Free Access</CardTitle>
                <Badge variant="outline" className="text-[11px] font-semibold">
                  Ad-Supported
                </Badge>
              </div>
              <CardDescription>Full matchday data for every football fan</CardDescription>
              <div className="pt-3 flex items-baseline gap-1.5">
                <span className="text-4xl font-black tracking-tight text-foreground">$0</span>
                <span className="text-xs text-muted-foreground">/ forever</span>
              </div>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-between gap-6">
              <ul className="space-y-2.5 text-sm">
                {FREE_HIGHLIGHTS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-muted-foreground">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Button asChild variant="outline" className="w-full justify-between font-bold">
                <Link to="/today-predictions">
                  <span>Continue Free</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="flex flex-col border-primary/50 bg-primary/5 shadow-sm">
            <CardHeader>
              <div className="flex items-center justify-between mb-1">
                <CardTitle className="text-xl font-black flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
                  Ad-Free Pro
                </CardTitle>
                <Badge className="bg-primary text-primary-foreground text-[11px] font-bold">
                  Recommended
                </Badge>
              </div>
              <CardDescription>Fast, clean matchday intelligence with zero ads</CardDescription>
              <div className="pt-3 flex items-baseline gap-2 flex-wrap">
                <span className="text-4xl font-black tracking-tight text-foreground">$4.99</span>
                <span className="text-xs text-muted-foreground">/ month · or KES 500 via M-Pesa</span>
              </div>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-between gap-6">
              <ul className="space-y-2.5 text-sm">
                {PRO_HIGHLIGHTS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-foreground">
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="space-y-2.5">
                <PaymentDialog plan="ad-free-pro" priceUsd={499}>
                  <Button className="w-full gap-2 font-bold" size="lg">
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                    Subscribe with Card — $4.99/mo
                  </Button>
                </PaymentDialog>
                <MpesaPaymentDialog
                  plan="ad-free-pro"
                  price={500}
                  title="Pay Ad-Free Pro via M-Pesa"
                  buttonText="Pay KES 500/mo with M-Pesa"
                  purpose="ad_free_pro_subscription"
                >
                  <Button variant="outline" className="w-full gap-2 font-bold border-emerald-500/40 hover:bg-emerald-500/10" size="lg">
                    <Smartphone className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    Pay with M-Pesa — KES 500/mo
                  </Button>
                </MpesaPaymentDialog>
                <p className="text-[11px] text-center text-muted-foreground">
                  Cancel anytime · Sign in required to sync your ad-free status across devices
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 mb-10 text-xs">
          <div className="rounded-xl border border-border/70 bg-card p-4 flex items-start gap-3">
            <Ban className="h-5 w-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-bold text-foreground">Zero Ad Interruptions</p>
              <p className="text-muted-foreground mt-0.5">Hides display banners, in-feed cards, and vignette overlays.</p>
            </div>
          </div>
          <div className="rounded-xl border border-border/70 bg-card p-4 flex items-start gap-3">
            <Zap className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-bold text-foreground">Snappier Matchday Speed</p>
              <p className="text-muted-foreground mt-0.5">Fewer third-party scripts means faster taps on live scorecards.</p>
            </div>
          </div>
          <div className="rounded-xl border border-border/70 bg-card p-4 flex items-start gap-3">
            <Bell className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-bold text-foreground">Supporter Perks</p>
              <p className="text-muted-foreground mt-0.5">Includes priority match alerts and direct support for open xG data.</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border/60 bg-muted/20 p-5 mb-10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <BarChart2 className="h-5 w-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-bold text-foreground">Want to explore before upgrading?</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Browse today&apos;s fixtures, live xG centre, and model calibration track record freely.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <Button asChild variant="outline" size="sm" className="text-xs font-semibold">
                <Link to="/model-transparency">Model Track Record</Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="text-xs font-semibold">
                <Link to="/live">Live Centre</Link>
              </Button>
            </div>
          </div>
        </div>

        <section aria-label="Ad-Free Pro FAQ" className="mb-10 max-w-3xl mx-auto">
          <h2 className="text-lg font-bold tracking-tight text-foreground mb-4">
            Common Questions
          </h2>
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            {SHOP_FAQS.map((item) => (
              <div key={item.q} className="rounded-xl border border-border/70 bg-card p-4 space-y-1.5">
                <p className="font-bold text-foreground">{item.q}</p>
                <p className="text-muted-foreground leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="max-w-3xl mx-auto">
          <CoinShop />
        </div>

        <div className="mt-8 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
          <Globe className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>PredictPro Intelligence · Transparent football statistics for fans worldwide</span>
        </div>
      </main>
      <Footer />
    </div>
  );
}
