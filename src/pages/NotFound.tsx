import { useLocation, Link, useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { SEO } from "@/components/SEO";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Home, Search, Zap, ArrowRight, ShieldCheck } from "lucide-react";
import { resolveReclaimed404Redirect } from "@/services/ahrefsOpportunitiesService";

const QUICK_HUBS = [
  { label: "Match Centre", to: "/match-centre" },
  { label: "Upcoming Fixtures", to: "/upcoming" },
  { label: "Live Scores", to: "/live" },
  { label: "Standings & xPTS", to: "/standings" },
  { label: "BTTS Predictions", to: "/btts" },
  { label: "Over / Under Goals", to: "/over-under-predictions" },
  { label: "Team Analytics", to: "/teams" },
  { label: "H2H Comparison", to: "/h2h" },
  { label: "Alert Center", to: "/alert-center" },
];

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  const reclaimedTarget = useMemo(() => {
    return resolveReclaimed404Redirect(location.pathname);
  }, [location.pathname]);

  useEffect(() => {
    if (reclaimedTarget) {
      navigate(reclaimedTarget, { replace: true });
    } else {
      console.warn("404: non-existent route:", location.pathname);
    }
  }, [reclaimedTarget, navigate, location.pathname]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      navigate("/football-explorer");
      return;
    }
    navigate(`/football-explorer?q=${encodeURIComponent(trimmed)}`);
  };

  if (reclaimedTarget) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <SEO
          title="Redirecting to Canonical Hub | PredictPro"
          description="Preserving link equity and redirecting to the canonical predictive analytics page."
          noIndex={true}
        />
        <div className="text-center max-w-md space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto text-emerald-500">
            <ShieldCheck className="w-6 h-6 animate-pulse" />
          </div>
          <h1 className="text-xl font-bold text-foreground">Reclaiming Link Equity</h1>
          <p className="text-sm text-muted-foreground">
            Redirecting to <span className="font-mono text-emerald-500">{reclaimedTarget}</span>...
          </p>
          <Link to={reclaimedTarget}>
            <Button size="sm" className="gap-2 mt-2">
              Continue to {reclaimedTarget} <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEO
        title="Page Not Found (404) | Browse Football Predictions"
        description="The requested page could not be found. Browse our daily AI football predictions, banker bets, and live scores."
        canonical={location.pathname}
        noIndex={true}
      />
      <Navbar />
      <main id="main-content" className="flex-1 flex items-center justify-center px-4 py-16 sm:py-24">
        <div className="text-center max-w-xl w-full space-y-6">
          <div>
            <div className="text-6xl mb-3" aria-hidden="true">⚽</div>
            <h1 className="text-4xl font-black mb-2">404</h1>
            <p className="text-xl text-muted-foreground mb-2">This page took a wrong turn</p>
            <p className="text-sm text-muted-foreground">
              The page <code className="bg-muted px-1.5 py-0.5 rounded text-xs break-all">{location.pathname}</code> doesn&apos;t exist. Search for a club or jump to a live hub below.
            </p>
          </div>

          <form onSubmit={handleSearch} className="flex items-center gap-2 max-w-md mx-auto">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search teams, leagues, or fixtures..."
                aria-label="Search teams, leagues, or fixtures"
                className="pl-9 h-10"
              />
            </div>
            <Button type="submit" className="h-10 px-4 shrink-0">
              Search
            </Button>
          </form>

          <div className="flex gap-3 justify-center flex-wrap">
            <Link to="/"><Button className="gap-2"><Home className="h-4 w-4" aria-hidden="true" />Home</Button></Link>
            <Link to="/match-centre"><Button variant="outline" className="gap-2"><Zap className="h-4 w-4" aria-hidden="true" />Match Centre</Button></Link>
            <Link to="/predict"><Button variant="outline" className="gap-2"><Search className="h-4 w-4" aria-hidden="true" />Predictor</Button></Link>
          </div>

          <div className="rounded-xl border border-border/70 bg-card/60 p-4 text-left space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Popular Hubs &amp; Markets
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              {QUICK_HUBS.map((hub) => (
                <Link
                  key={hub.to}
                  to={hub.to}
                  className="rounded-lg border border-border/60 bg-background/70 px-3 py-2 font-medium text-foreground/90 hover:border-primary/50 hover:text-primary transition-colors flex items-center justify-between gap-1"
                >
                  <span className="truncate">{hub.label}</span>
                  <ArrowRight className="h-3 w-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default NotFound;
