import React, { Suspense, memo, useCallback, useState, ComponentType } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { lazyWithRetry } from "@/lib/lazyWithRetry";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PredictionCardSkeleton } from "@/components/PredictionCardSkeleton";
import { AlertTriangle, RefreshCw, WifiOff } from "lucide-react";

const Leaderboard                  = lazyWithRetry(() => import("../pages/Leaderboard"));
const Insights                     = lazyWithRetry(() => import("../pages/Insights"));
const Performance                  = lazyWithRetry(() => import("../pages/Performance"));
const Archive                      = lazyWithRetry(() => import("../pages/Archive"));
const News                         = lazyWithRetry(() => import("../pages/News"));
const OtherSports                  = lazyWithRetry(() => import("../pages/OtherSports"));
const Highlights                   = lazyWithRetry(() => import("../pages/Highlights"));
const PremierLeaguePredictions     = lazyWithRetry(() => import("../pages/PremierLeaguePredictions"));
const ChampionsLeaguePredictions   = lazyWithRetry(() => import("../pages/ChampionsLeaguePredictions"));
const KPLPredictions               = lazyWithRetry(() => import("../pages/KPLPredictions"));
const LaLigaPredictions            = lazyWithRetry(() => import("../pages/LaLigaPredictions"));
const BundesligaPredictions        = lazyWithRetry(() => import("../pages/BundesligaPredictions"));
const SerieAPredictions            = lazyWithRetry(() => import("../pages/SerieAPredictions"));
const WorldCupPredictions          = lazyWithRetry(() => import("../pages/WorldCupPredictions"));
const AFCONPredictions             = lazyWithRetry(() => import("../pages/AFCONPredictions"));
const Blog                         = lazyWithRetry(() => import("../pages/Blog"));
const BlogPost                     = lazyWithRetry(() => import("../pages/BlogPost"));
const CorrectScore                 = lazyWithRetry(() => import("../pages/CorrectScore"));
const BTTS                         = lazyWithRetry(() => import("../pages/BTTS"));
const MatchScreenerPage            = lazyWithRetry(() => import("../pages/MatchScreenerPage"));
const TrackRecordPage              = lazyWithRetry(() => import("../pages/TrackRecordPage"));
const GlobalTournaments            = lazyWithRetry(() => import("../pages/GlobalTournaments"));
const Directory                    = lazyWithRetry(() => import("../pages/Directory"));
const UpcomingFixturesPage         = lazyWithRetry(() => import("../pages/UpcomingFixturesPage"));
const SEOIndexingPage              = lazyWithRetry(() => import("../pages/SEOIndexingPage"));
const AhrefsOpportunitiesPage      = lazyWithRetry(() => import("../pages/AhrefsOpportunitiesPage"));
const USSoccerPredictions          = lazyWithRetry(() => import("../pages/USSoccerPredictions"));
const StreaksRadar                 = lazyWithRetry(() => import("../pages/StreaksRadar"));
const ResponsibleGaming            = lazyWithRetry(() => import("../pages/ResponsibleGaming"));
const AdSensePolicyCheckerPage     = lazyWithRetry(() => import("../pages/AdSensePolicyCheckerPage"));
const Widgets                      = lazyWithRetry(() => import("../pages/Widgets"));
const EmbedWidget                  = lazyWithRetry(() => import("../pages/EmbedWidget"));
const OverUnderPredictions         = lazyWithRetry(() => import("../pages/OverUnderPredictions"));
const DoubleChancePredictions      = lazyWithRetry(() => import("../pages/DoubleChancePredictions"));
const DrawPredictions              = lazyWithRetry(() => import("../pages/DrawPredictions"));
const HalftimeFulltimePredictions  = lazyWithRetry(() => import("../pages/HalftimeFulltimePredictions"));
const EuropaLeaguePredictions      = lazyWithRetry(() => import("../pages/EuropaLeaguePredictions"));
const Ligue1Predictions            = lazyWithRetry(() => import("../pages/Ligue1Predictions"));
const PoissonCalculatorPage        = lazyWithRetry(() => import("../pages/PoissonCalculatorPage"));
const CornersPredictions           = lazyWithRetry(() => import("../pages/CornersPredictions"));
const CardsPredictions             = lazyWithRetry(() => import("../pages/CardsPredictions"));
const ChampionshipPredictions      = lazyWithRetry(() => import("../pages/ChampionshipPredictions"));
const EredivisiePredictions        = lazyWithRetry(() => import("../pages/EredivisiePredictions"));
const PrimeiraLigaPredictions      = lazyWithRetry(() => import("../pages/PrimeiraLigaPredictions"));
const ConferenceLeaguePredictions  = lazyWithRetry(() => import("../pages/ConferenceLeaguePredictions"));
const CopaLibertadoresPredictions  = lazyWithRetry(() => import("../pages/CopaLibertadoresPredictions"));
const Over15GoalsPredictions       = lazyWithRetry(() => import("../pages/Over15GoalsPredictions"));
const TomorrowPredictions          = lazyWithRetry(() => import("../pages/TomorrowPredictions"));
const WeekendPredictions           = lazyWithRetry(() => import("../pages/WeekendPredictions"));
const AsianHandicapPredictions     = lazyWithRetry(() => import("../pages/AsianHandicapPredictions"));
const DrawNoBetPredictions         = lazyWithRetry(() => import("../pages/DrawNoBetPredictions"));
const WinToNilPredictions          = lazyWithRetry(() => import("../pages/WinToNilPredictions"));
const SaudiProLeaguePredictions    = lazyWithRetry(() => import("../pages/SaudiProLeaguePredictions"));
const BrazilianSerieAPredictions   = lazyWithRetry(() => import("../pages/BrazilianSerieAPredictions"));
const ScottishPremiershipPredictions = lazyWithRetry(() => import("../pages/ScottishPremiershipPredictions"));
const FirstHalfGoalsPredictions    = lazyWithRetry(() => import("../pages/FirstHalfGoalsPredictions"));
const Over35GoalsPredictions       = lazyWithRetry(() => import("../pages/Over35GoalsPredictions"));
const BttsAndWinPredictions        = lazyWithRetry(() => import("../pages/BttsAndWinPredictions"));
const AnytimeGoalscorerPredictions = lazyWithRetry(() => import("../pages/AnytimeGoalscorerPredictions"));
const FaCupPredictions             = lazyWithRetry(() => import("../pages/FaCupPredictions"));
const TurkishSuperLigPredictions   = lazyWithRetry(() => import("../pages/TurkishSuperLigPredictions"));
const BelgianProLeaguePredictions  = lazyWithRetry(() => import("../pages/BelgianProLeaguePredictions"));
const ArgentinaPrimeraPredictions  = lazyWithRetry(() => import("../pages/ArgentinaPrimeraPredictions"));
const Under25GoalsPredictions      = lazyWithRetry(() => import("../pages/Under25GoalsPredictions"));
const SecondHalfGoalsPredictions   = lazyWithRetry(() => import("../pages/SecondHalfGoalsPredictions"));
const EuropeanHandicapPredictions  = lazyWithRetry(() => import("../pages/EuropeanHandicapPredictions"));
const LigaMxPredictions            = lazyWithRetry(() => import("../pages/LigaMxPredictions"));
const MlsPredictions               = lazyWithRetry(() => import("../pages/MlsPredictions"));
const GreekSuperLeaguePredictions  = lazyWithRetry(() => import("../pages/GreekSuperLeaguePredictions"));
const SouthAfricaPslPredictions    = lazyWithRetry(() => import("../pages/SouthAfricaPslPredictions"));
const BothHalvesPredictions        = lazyWithRetry(() => import("../pages/BothHalvesPredictions"));
const NigerianNpflPredictions      = lazyWithRetry(() => import("../pages/NigerianNpflPredictions"));
const EgyptianPremierLeaguePredictions = lazyWithRetry(() => import("../pages/EgyptianPremierLeaguePredictions"));
const JLeaguePredictions           = lazyWithRetry(() => import("../pages/JLeaguePredictions"));
const AustralianALeaguePredictions = lazyWithRetry(() => import("../pages/AustralianALeaguePredictions"));
const TodayPredictions             = lazyWithRetry(() => import("../pages/TodayPredictions"));
const TanzaniaLigaPredictions      = lazyWithRetry(() => import("../pages/TanzaniaLigaPredictions"));
const GhanaPremierLeaguePredictions = lazyWithRetry(() => import("../pages/GhanaPremierLeaguePredictions"));
const MoroccoBotolaPredictions     = lazyWithRetry(() => import("../pages/MoroccoBotolaPredictions"));
const CafChampionsLeaguePredictions = lazyWithRetry(() => import("../pages/CafChampionsLeaguePredictions"));
const UgandaPremierLeaguePredictions = lazyWithRetry(() => import("../pages/UgandaPremierLeaguePredictions"));
const KoreanKLeaguePredictions     = lazyWithRetry(() => import("../pages/KoreanKLeaguePredictions"));
const RefereeStatsPredictions      = lazyWithRetry(() => import("../pages/RefereeStatsPredictions"));
const InPlayPredictionsPage        = lazyWithRetry(() => import("../pages/InPlayPredictionsPage"));
const SetPieceSpecialistsPage      = lazyWithRetry(() => import("../pages/SetPieceSpecialistsPage"));
const InjuryLineupImpactPage       = lazyWithRetry(() => import("../pages/InjuryLineupImpactPage"));
const StadiumAltitudeWeatherPage   = lazyWithRetry(() => import("../pages/StadiumAltitudeWeatherPage"));
const TacticalMismatchMatrixPage   = lazyWithRetry(() => import("../pages/TacticalMismatchMatrixPage"));
const LiveMultiViewPage            = lazyWithRetry(() => import("../pages/LiveMultiViewPage"));
const ClosingLineValuePage         = lazyWithRetry(() => import("../pages/ClosingLineValuePage"));
const PitchTelemetryPage           = lazyWithRetry(() => import("../pages/PitchTelemetryPage"));
const XptsJusticeStandingsPage     = lazyWithRetry(() => import("../pages/XptsJusticeStandingsPage"));
const BracketSimulatorPage         = lazyWithRetry(() => import("../pages/BracketSimulatorPage"));
const InPlayEdgeRadarPage          = lazyWithRetry(() => import("../pages/InPlayEdgeRadarPage"));
const SocialCardStudioPage         = lazyWithRetry(() => import("../pages/SocialCardStudioPage"));
const TournamentGroupSimulatorPage = lazyWithRetry(() => import("../pages/TournamentGroupSimulatorPage"));
const AlertCenterPage              = lazyWithRetry(() => import("../pages/AlertCenterPage"));
const PlayerPropsCardsHubPage      = lazyWithRetry(() => import("../pages/PlayerPropsCardsHubPage"));
const AsianHandicapMatrixPage      = lazyWithRetry(() => import("../pages/AsianHandicapMatrixPage"));
const CornerPressureScannerPage    = lazyWithRetry(() => import("../pages/CornerPressureScannerPage"));
const RefereeDisciplineMatrixPage  = lazyWithRetry(() => import("../pages/RefereeDisciplineMatrixPage"));
const PlayerPropsLabPage           = lazyWithRetry(() => import("../pages/PlayerPropsLabPage"));
const BttsNoPredictions            = lazyWithRetry(() => import("../pages/BttsNoPredictions"));
const MultigoalsPredictions        = lazyWithRetry(() => import("../pages/MultigoalsPredictions"));
const Under35GoalsPredictions      = lazyWithRetry(() => import("../pages/Under35GoalsPredictions"));
const HomeWinPredictions           = lazyWithRetry(() => import("../pages/HomeWinPredictions"));
const AwayWinPredictions           = lazyWithRetry(() => import("../pages/AwayWinPredictions"));
const WinAndOver15Predictions      = lazyWithRetry(() => import("../pages/WinAndOver15Predictions"));
const LaLiga2Predictions           = lazyWithRetry(() => import("../pages/LaLiga2Predictions"));
const EflLeagueOnePredictions      = lazyWithRetry(() => import("../pages/EflLeagueOnePredictions"));
const AfcChampionsLeaguePredictions = lazyWithRetry(() => import("../pages/AfcChampionsLeaguePredictions"));
const CopaDelReyPredictions        = lazyWithRetry(() => import("../pages/CopaDelReyPredictions"));
const DfbPokalPredictions          = lazyWithRetry(() => import("../pages/DfbPokalPredictions"));
const CoppaItaliaPredictions       = lazyWithRetry(() => import("../pages/CoppaItaliaPredictions"));
const UefaNationsLeaguePredictions = lazyWithRetry(() => import("../pages/UefaNationsLeaguePredictions"));
const Bundesliga2Predictions       = lazyWithRetry(() => import("../pages/Bundesliga2Predictions"));
const SerieBPredictions            = lazyWithRetry(() => import("../pages/SerieBPredictions"));
const Ligue2Predictions            = lazyWithRetry(() => import("../pages/Ligue2Predictions"));
const EflLeagueTwoPredictions      = lazyWithRetry(() => import("../pages/EflLeagueTwoPredictions"));
const Over05GoalsPredictions       = lazyWithRetry(() => import("../pages/Over05GoalsPredictions"));
const DoubleChanceUnder35Predictions = lazyWithRetry(() => import("../pages/DoubleChanceUnder35Predictions"));
const HomeOver15GoalsPredictions   = lazyWithRetry(() => import("../pages/HomeOver15GoalsPredictions"));
const CoupeDeFrancePredictions     = lazyWithRetry(() => import("../pages/CoupeDeFrancePredictions"));
const CarabaoCupPredictions        = lazyWithRetry(() => import("../pages/CarabaoCupPredictions"));
const CopaSudamericanaPredictions  = lazyWithRetry(() => import("../pages/CopaSudamericanaPredictions"));
const AustrianBundesligaPredictions = lazyWithRetry(() => import("../pages/AustrianBundesligaPredictions"));
const SwissSuperLeaguePredictions  = lazyWithRetry(() => import("../pages/SwissSuperLeaguePredictions"));
const DanishSuperligaPredictions   = lazyWithRetry(() => import("../pages/DanishSuperligaPredictions"));
const NorwegianEliteserienPredictions = lazyWithRetry(() => import("../pages/NorwegianEliteserienPredictions"));
const SwedishAllsvenskanPredictions = lazyWithRetry(() => import("../pages/SwedishAllsvenskanPredictions"));
const WinAndOver25Predictions      = lazyWithRetry(() => import("../pages/WinAndOver25Predictions"));
const AwayOver15GoalsPredictions   = lazyWithRetry(() => import("../pages/AwayOver15GoalsPredictions"));
const DoubleChanceBttsPredictions  = lazyWithRetry(() => import("../pages/DoubleChanceBttsPredictions"));
const Under15GoalsPredictions      = lazyWithRetry(() => import("../pages/Under15GoalsPredictions"));
const EkstraklasaPredictions       = lazyWithRetry(() => import("../pages/EkstraklasaPredictions"));
const CzechFirstLeaguePredictions  = lazyWithRetry(() => import("../pages/CzechFirstLeaguePredictions"));
const CroatianHnlPredictions       = lazyWithRetry(() => import("../pages/CroatianHnlPredictions"));
const ColombianPrimeraAPredictions = lazyWithRetry(() => import("../pages/ColombianPrimeraAPredictions"));
const ChileanPrimeraPredictions    = lazyWithRetry(() => import("../pages/ChileanPrimeraPredictions"));
const ChineseSuperLeaguePredictions = lazyWithRetry(() => import("../pages/ChineseSuperLeaguePredictions"));
const IndianSuperLeaguePredictions = lazyWithRetry(() => import("../pages/IndianSuperLeaguePredictions"));
const WomensSuperLeaguePredictions = lazyWithRetry(() => import("../pages/WomensSuperLeaguePredictions"));
const WomensChampionsLeaguePredictions = lazyWithRetry(() => import("../pages/WomensChampionsLeaguePredictions"));
const ClubWorldCupPredictions      = lazyWithRetry(() => import("../pages/ClubWorldCupPredictions"));
const ConcacafChampionsCupPredictions = lazyWithRetry(() => import("../pages/ConcacafChampionsCupPredictions"));
const ShotsOnTargetPredictions     = lazyWithRetry(() => import("../pages/ShotsOnTargetPredictions"));
const CleanSheetPredictions        = lazyWithRetry(() => import("../pages/CleanSheetPredictions"));
const FirstHalfBttsPredictions     = lazyWithRetry(() => import("../pages/FirstHalfBttsPredictions"));
const ScoreDrawPredictions         = lazyWithRetry(() => import("../pages/ScoreDrawPredictions"));
const WinningMarginPredictions     = lazyWithRetry(() => import("../pages/WinningMarginPredictions"));
const AsianGoalLinesPredictions    = lazyWithRetry(() => import("../pages/AsianGoalLinesPredictions"));
const UefaWorldCupQualifiersPredictions = lazyWithRetry(() => import("../pages/UefaWorldCupQualifiersPredictions"));
const ConmebolWorldCupQualifiersPredictions = lazyWithRetry(() => import("../pages/ConmebolWorldCupQualifiersPredictions"));
const CafWorldCupQualifiersPredictions = lazyWithRetry(() => import("../pages/CafWorldCupQualifiersPredictions"));
const NwslPredictions              = lazyWithRetry(() => import("../pages/NwslPredictions"));
const FrauenBundesligaPredictions  = lazyWithRetry(() => import("../pages/FrauenBundesligaPredictions"));
const LigaFPredictions             = lazyWithRetry(() => import("../pages/LigaFPredictions"));
const EersteDivisiePredictions     = lazyWithRetry(() => import("../pages/EersteDivisiePredictions"));
const Turkish1LigPredictions       = lazyWithRetry(() => import("../pages/Turkish1LigPredictions"));
const ScottishChampionshipPredictions = lazyWithRetry(() => import("../pages/ScottishChampionshipPredictions"));
const RomanianLiga1Predictions     = lazyWithRetry(() => import("../pages/RomanianLiga1Predictions"));
const FirstHalfOver05Predictions   = lazyWithRetry(() => import("../pages/FirstHalfOver05Predictions"));
const FirstHalfOver15Predictions   = lazyWithRetry(() => import("../pages/FirstHalfOver15Predictions"));
const TeamOver05GoalsPredictions   = lazyWithRetry(() => import("../pages/TeamOver05GoalsPredictions"));
const Exact23GoalsPredictions      = lazyWithRetry(() => import("../pages/Exact23GoalsPredictions"));
const WinEitherHalfPredictions     = lazyWithRetry(() => import("../pages/WinEitherHalfPredictions"));
const SecondHalfOver15Predictions  = lazyWithRetry(() => import("../pages/SecondHalfOver15Predictions"));
const UaeProLeaguePredictions      = lazyWithRetry(() => import("../pages/UaeProLeaguePredictions"));
const QatarStarsLeaguePredictions  = lazyWithRetry(() => import("../pages/QatarStarsLeaguePredictions"));
const AfcWorldCupQualifiersPredictions = lazyWithRetry(() => import("../pages/AfcWorldCupQualifiersPredictions"));
const EcuadorLigaProPredictions    = lazyWithRetry(() => import("../pages/EcuadorLigaProPredictions"));
const UruguayPrimeraPredictions    = lazyWithRetry(() => import("../pages/UruguayPrimeraPredictions"));
const PeruLiga1Predictions         = lazyWithRetry(() => import("../pages/PeruLiga1Predictions"));
const ConcacafNationsLeaguePredictions = lazyWithRetry(() => import("../pages/ConcacafNationsLeaguePredictions"));
const FinnishVeikkausliigaPredictions = lazyWithRetry(() => import("../pages/FinnishVeikkausliigaPredictions"));
const IrishPremierDivisionPredictions = lazyWithRetry(() => import("../pages/IrishPremierDivisionPredictions"));
const SlovakNikeLigaPredictions    = lazyWithRetry(() => import("../pages/SlovakNikeLigaPredictions"));
const CopaDoBrasilPredictions      = lazyWithRetry(() => import("../pages/CopaDoBrasilPredictions"));
const KnvbBekerPredictions         = lazyWithRetry(() => import("../pages/KnvbBekerPredictions"));
const TacaDePortugalPredictions    = lazyWithRetry(() => import("../pages/TacaDePortugalPredictions"));
const CopaArgentinaPredictions     = lazyWithRetry(() => import("../pages/CopaArgentinaPredictions"));
const CafConfederationCupPredictions = lazyWithRetry(() => import("../pages/CafConfederationCupPredictions"));
const LigaPortugal2Predictions     = lazyWithRetry(() => import("../pages/LigaPortugal2Predictions"));
const BelgianChallengerProLeaguePredictions = lazyWithRetry(() => import("../pages/BelgianChallengerProLeaguePredictions"));
const JapaneseJ2LeaguePredictions  = lazyWithRetry(() => import("../pages/JapaneseJ2LeaguePredictions"));
const ScottishLeagueCupPredictions = lazyWithRetry(() => import("../pages/ScottishLeagueCupPredictions"));
const ParaguayanPrimeraDivisionPredictions = lazyWithRetry(() => import("../pages/ParaguayanPrimeraDivisionPredictions"));
const AsianHandicapMinus025Predictions = lazyWithRetry(() => import("../pages/AsianHandicapMinus025Predictions"));
const AsianHandicapMinus075Predictions = lazyWithRetry(() => import("../pages/AsianHandicapMinus075Predictions"));
const AsianHandicapPlus025Predictions = lazyWithRetry(() => import("../pages/AsianHandicapPlus025Predictions"));
const HomeOver25GoalsPredictions   = lazyWithRetry(() => import("../pages/HomeOver25GoalsPredictions"));
const WinningMargin1GoalPredictions = lazyWithRetry(() => import("../pages/WinningMargin1GoalPredictions"));
const AwayUnder05GoalsPredictions  = lazyWithRetry(() => import("../pages/AwayUnder05GoalsPredictions"));
const ClvCalibrationAuditorPage    = lazyWithRetry(() => import("../pages/ClvCalibrationAuditorPage"));
const AhDutchingLabPage            = lazyWithRetry(() => import("../pages/AhDutchingLabPage"));
const LineupShockAnalyzerPage      = lazyWithRetry(() => import("../pages/LineupShockAnalyzerPage"));
const Shop                         = lazyWithRetry(() => import("../pages/Shop"));
const OddsConverter                = lazyWithRetry(() => import("../pages/OddsConverter"));
const MarginCalculator             = lazyWithRetry(() => import("../pages/MarginCalculator"));
const HungarianNb1Predictions      = lazyWithRetry(() => import("../pages/HungarianNb1Predictions"));
const SerbianSuperLigaPredictions  = lazyWithRetry(() => import("../pages/SerbianSuperLigaPredictions"));
const BulgarianFirstLeaguePredictions = lazyWithRetry(() => import("../pages/BulgarianFirstLeaguePredictions"));
const SlovenianPrvaLigaPredictions = lazyWithRetry(() => import("../pages/SlovenianPrvaLigaPredictions"));
const IsraeliPremierLeaguePredictions = lazyWithRetry(() => import("../pages/IsraeliPremierLeaguePredictions"));
const CyprusFirstDivisionPredictions = lazyWithRetry(() => import("../pages/CyprusFirstDivisionPredictions"));
const AlgerianLigue1Predictions    = lazyWithRetry(() => import("../pages/AlgerianLigue1Predictions"));
const TunisianLigue1Predictions    = lazyWithRetry(() => import("../pages/TunisianLigue1Predictions"));
const FirstTeamToScorePredictions  = lazyWithRetry(() => import("../pages/FirstTeamToScorePredictions"));
const HighestScoringHalfPredictions = lazyWithRetry(() => import("../pages/HighestScoringHalfPredictions"));
const EarlyGoal15MinutesPredictions = lazyWithRetry(() => import("../pages/EarlyGoal15MinutesPredictions"));
const LateGoal7590Predictions      = lazyWithRetry(() => import("../pages/LateGoal7590Predictions"));
const GoalInBothHalvesPredictions  = lazyWithRetry(() => import("../pages/GoalInBothHalvesPredictions"));
const OddEvenGoalsPredictions      = lazyWithRetry(() => import("../pages/OddEvenGoalsPredictions"));
const IcelandicBestaDeildPredictions = lazyWithRetry(() => import("../pages/IcelandicBestaDeildPredictions"));
const BosnianPremierLeaguePredictions = lazyWithRetry(() => import("../pages/BosnianPremierLeaguePredictions"));
const AzerbaijanPremierLeaguePredictions = lazyWithRetry(() => import("../pages/AzerbaijanPremierLeaguePredictions"));
const KazakhstanPremierLeaguePredictions = lazyWithRetry(() => import("../pages/KazakhstanPremierLeaguePredictions"));
const UzbekistanSuperLeaguePredictions = lazyWithRetry(() => import("../pages/UzbekistanSuperLeaguePredictions"));
const MalaysiaSuperLeaguePredictions = lazyWithRetry(() => import("../pages/MalaysiaSuperLeaguePredictions"));
const ThaiLeague1Predictions       = lazyWithRetry(() => import("../pages/ThaiLeague1Predictions"));
const BolivianPrimeraDivisionPredictions = lazyWithRetry(() => import("../pages/BolivianPrimeraDivisionPredictions"));
const NotFound                     = lazyWithRetry(() => import("../pages/NotFound"));

const SecondaryLoadingFallback = memo(() => (
  <main id="main-content" aria-busy="true" className="min-h-[75vh] bg-background w-full pb-20">
    <div className="container mx-auto max-w-7xl px-4 pt-6 space-y-6">
      <Skeleton className="h-8 w-64 max-w-[80vw] rounded-xl" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
        <PredictionCardSkeleton />
        <PredictionCardSkeleton />
        <PredictionCardSkeleton />
      </div>
    </div>
  </main>
));
SecondaryLoadingFallback.displayName = "SecondaryLoadingFallback";

const SecondaryRouteBoundary = memo(({
  component: Component,
  isProtected,
  adminOnly,
}: {
  component: ComponentType<any>;
  isProtected?: boolean;
  adminOnly?: boolean;
}) => {
  const [retryKey, setRetryKey] = useState(0);

  const handleReset = useCallback(() => {
    if (typeof (Component as any).retry === "function") {
      (Component as any).retry();
    }
    setRetryKey((k) => k + 1);
  }, [Component]);

  const content = isProtected ? (
    <ProtectedRoute adminOnly={adminOnly}>
      <Component />
    </ProtectedRoute>
  ) : (
    <Component />
  );

  return (
    <ErrorBoundary
      key={retryKey}
      compact
      fallback={(error, reset) => {
        const isChunkError =
          error.name === "ChunkLoadError" ||
          error.message?.includes("dynamically imported module") ||
          error.message?.includes("Failed to fetch") ||
          error.message?.includes("Loading chunk");
        return (
          <main id="main-content" className="min-h-[65vh] flex items-center justify-center p-4 bg-background">
            <div className="max-w-md w-full bg-card border rounded-2xl p-6 shadow-sm text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
                {isChunkError ? <WifiOff className="h-6 w-6" /> : <AlertTriangle className="h-6 w-6" />}
              </div>
              <h2 className="text-lg font-bold text-foreground">
                {isChunkError ? "Network Throttling Interruption" : "Unable to Load Page"}
              </h2>
              <div className="flex items-center justify-center gap-2">
                <Button
                  onClick={() => {
                    reset();
                    handleReset();
                  }}
                  className="gap-1.5 text-xs font-bold"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry Page Load
                </Button>
                <Button variant="outline" onClick={() => window.location.reload()} className="text-xs">
                  Refresh Browser
                </Button>
              </div>
            </div>
          </main>
        );
      }}
    >
      <Suspense key={retryKey} fallback={<SecondaryLoadingFallback />}>
        {content}
      </Suspense>
    </ErrorBoundary>
  );
});
SecondaryRouteBoundary.displayName = "SecondaryRouteBoundary";

export default function SecondaryRoutes() {
  const location = useLocation();

  return (
    <Routes location={location}>
      <Route path="/archive" element={<SecondaryRouteBoundary component={Archive} />} />
      <Route path="/results" element={<Navigate to="/archive" replace />} />
      <Route path="/leaderboard" element={<SecondaryRouteBoundary component={Leaderboard} />} />
      <Route path="/insights" element={<SecondaryRouteBoundary component={Insights} />} />
      <Route path="/news" element={<SecondaryRouteBoundary component={News} />} />
      <Route path="/value-bets" element={<Navigate to="/model-transparency" replace />} />
      <Route path="/streaks" element={<SecondaryRouteBoundary component={StreaksRadar} />} />
      <Route path="/trends" element={<Navigate to="/streaks" replace />} />
      <Route path="/dropping-odds" element={<Navigate to="/match-centre" replace />} />
      <Route path="/screener" element={<SecondaryRouteBoundary component={MatchScreenerPage} />} />
      <Route path="/track-record" element={<SecondaryRouteBoundary component={TrackRecordPage} />} />
      <Route path="/tournaments" element={<SecondaryRouteBoundary component={GlobalTournaments} />} />
      <Route path="/global-tournaments" element={<Navigate to="/tournaments" replace />} />
      <Route path="/directory" element={<SecondaryRouteBoundary component={Directory} />} />
      <Route path="/all-leagues" element={<Navigate to="/directory" replace />} />
      <Route path="/all-markets" element={<Navigate to="/directory" replace />} />
      <Route path="/accumulator" element={<Navigate to="/match-centre" replace />} />
      <Route path="/tipsters" element={<Navigate to="/model-transparency" replace />} />
      <Route path="/bankroll" element={<Navigate to="/methodology" replace />} />
      <Route path="/best-bets" element={<Navigate to="/match-centre" replace />} />
      <Route path="/upcoming" element={<SecondaryRouteBoundary component={UpcomingFixturesPage} />} />
      <Route path="/upcoming-fixtures" element={<Navigate to="/upcoming" replace />} />
      <Route path="/recommendations" element={<Navigate to="/match-centre" replace />} />
      <Route path="/performance" element={<SecondaryRouteBoundary component={Performance} />} />
      <Route path="/shop" element={<SecondaryRouteBoundary component={Shop} />} />
      <Route path="/rewards" element={<Navigate to="/" replace />} />
      <Route path="/correct-score" element={<SecondaryRouteBoundary component={CorrectScore} />} />
      <Route path="/btts" element={<SecondaryRouteBoundary component={BTTS} />} />
      <Route path="/sports" element={<SecondaryRouteBoundary component={OtherSports} />} />
      <Route path="/highlights" element={<SecondaryRouteBoundary component={Highlights} />} />
      <Route path="/premier-league-predictions" element={<SecondaryRouteBoundary component={PremierLeaguePredictions} />} />
      <Route path="/champions-league-predictions" element={<SecondaryRouteBoundary component={ChampionsLeaguePredictions} />} />
      <Route path="/kpl-predictions" element={<SecondaryRouteBoundary component={KPLPredictions} />} />
      <Route path="/jackpot-predictions" element={<Navigate to="/football-explorer" replace />} />
      <Route path="/us-soccer-predictions" element={<SecondaryRouteBoundary component={USSoccerPredictions} />} />
      <Route path="/la-liga-predictions" element={<SecondaryRouteBoundary component={LaLigaPredictions} />} />
      <Route path="/bundesliga-predictions" element={<SecondaryRouteBoundary component={BundesligaPredictions} />} />
      <Route path="/serie-a-predictions" element={<SecondaryRouteBoundary component={SerieAPredictions} />} />
      <Route path="/world-cup-predictions" element={<SecondaryRouteBoundary component={WorldCupPredictions} />} />
      <Route path="/afcon-predictions" element={<SecondaryRouteBoundary component={AFCONPredictions} />} />
      <Route path="/blog" element={<SecondaryRouteBoundary component={Blog} />} />
      <Route path="/blog/:slug" element={<SecondaryRouteBoundary component={BlogPost} />} />
      <Route path="/seo-indexing" element={<SecondaryRouteBoundary component={SEOIndexingPage} isProtected adminOnly />} />
      <Route path="/seo-audit" element={<Navigate to="/seo-indexing" replace />} />
      <Route path="/ahrefs-opportunities" element={<SecondaryRouteBoundary component={AhrefsOpportunitiesPage} isProtected adminOnly />} />
      <Route path="/ahrefs" element={<Navigate to="/ahrefs-opportunities" replace />} />
      <Route path="/ahrefs-audit" element={<Navigate to="/ahrefs-opportunities" replace />} />
      <Route path="/site-audit" element={<Navigate to="/seo-indexing" replace />} />
      <Route path="/responsible-gaming" element={<SecondaryRouteBoundary component={ResponsibleGaming} />} />
      <Route path="/adsense-policy-checker" element={<SecondaryRouteBoundary component={AdSensePolicyCheckerPage} />} />
      <Route path="/adsense-audit" element={<Navigate to="/adsense-policy-checker" replace />} />
      <Route path="/widgets" element={<SecondaryRouteBoundary component={Widgets} />} />
      <Route path="/embed/:type" element={<SecondaryRouteBoundary component={EmbedWidget} />} />
      <Route path="/bet-of-the-day" element={<Navigate to="/match-centre" replace />} />
      <Route path="/over-under-predictions" element={<SecondaryRouteBoundary component={OverUnderPredictions} />} />
      <Route path="/double-chance-predictions" element={<SecondaryRouteBoundary component={DoubleChancePredictions} />} />
      <Route path="/draw-predictions" element={<SecondaryRouteBoundary component={DrawPredictions} />} />
      <Route path="/halftime-fulltime-predictions" element={<SecondaryRouteBoundary component={HalftimeFulltimePredictions} />} />
      <Route path="/europa-league-predictions" element={<SecondaryRouteBoundary component={EuropaLeaguePredictions} />} />
      <Route path="/ligue-1-predictions" element={<SecondaryRouteBoundary component={Ligue1Predictions} />} />
      <Route path="/poisson-calculator" element={<SecondaryRouteBoundary component={PoissonCalculatorPage} />} />
      <Route path="/sure-win-predictions" element={<Navigate to="/match-centre" replace />} />
      <Route path="/corners-predictions" element={<SecondaryRouteBoundary component={CornersPredictions} />} />
      <Route path="/cards-predictions" element={<SecondaryRouteBoundary component={CardsPredictions} />} />
      <Route path="/championship-predictions" element={<SecondaryRouteBoundary component={ChampionshipPredictions} />} />
      <Route path="/eredivisie-predictions" element={<SecondaryRouteBoundary component={EredivisiePredictions} />} />
      <Route path="/primeira-liga-predictions" element={<SecondaryRouteBoundary component={PrimeiraLigaPredictions} />} />
      <Route path="/conference-league-predictions" element={<SecondaryRouteBoundary component={ConferenceLeaguePredictions} />} />
      <Route path="/copa-libertadores-predictions" element={<SecondaryRouteBoundary component={CopaLibertadoresPredictions} />} />
      <Route path="/value-bet-calculator" element={<Navigate to="/methodology" replace />} />
      <Route path="/kelly-criterion-calculator" element={<Navigate to="/methodology" replace />} />
      <Route path="/over-1-5-goals-predictions" element={<SecondaryRouteBoundary component={Over15GoalsPredictions} />} />
      <Route path="/tomorrow-predictions" element={<SecondaryRouteBoundary component={TomorrowPredictions} />} />
      <Route path="/weekend-predictions" element={<SecondaryRouteBoundary component={WeekendPredictions} />} />
      <Route path="/asian-handicap-predictions" element={<SecondaryRouteBoundary component={AsianHandicapPredictions} />} />
      <Route path="/draw-no-bet-predictions" element={<SecondaryRouteBoundary component={DrawNoBetPredictions} />} />
      <Route path="/win-to-nil-predictions" element={<SecondaryRouteBoundary component={WinToNilPredictions} />} />
      <Route path="/arbitrage-calculator" element={<Navigate to="/statistics" replace />} />
      <Route path="/odds-converter" element={<SecondaryRouteBoundary component={OddsConverter} />} />
      <Route path="/saudi-pro-league-predictions" element={<SecondaryRouteBoundary component={SaudiProLeaguePredictions} />} />
      <Route path="/brazilian-serie-a-predictions" element={<SecondaryRouteBoundary component={BrazilianSerieAPredictions} />} />
      <Route path="/scottish-premiership-predictions" element={<SecondaryRouteBoundary component={ScottishPremiershipPredictions} />} />
      <Route path="/first-half-goals-predictions" element={<SecondaryRouteBoundary component={FirstHalfGoalsPredictions} />} />
      <Route path="/over-3-5-goals-predictions" element={<SecondaryRouteBoundary component={Over35GoalsPredictions} />} />
      <Route path="/both-teams-to-score-and-win-predictions" element={<SecondaryRouteBoundary component={BttsAndWinPredictions} />} />
      <Route path="/anytime-goalscorer-predictions" element={<SecondaryRouteBoundary component={AnytimeGoalscorerPredictions} />} />
      <Route path="/parlay-calculator" element={<Navigate to="/statistics" replace />} />
      <Route path="/margin-calculator" element={<SecondaryRouteBoundary component={MarginCalculator} />} />
      <Route path="/fa-cup-predictions" element={<SecondaryRouteBoundary component={FaCupPredictions} />} />
      <Route path="/turkish-super-lig-predictions" element={<SecondaryRouteBoundary component={TurkishSuperLigPredictions} />} />
      <Route path="/belgian-pro-league-predictions" element={<SecondaryRouteBoundary component={BelgianProLeaguePredictions} />} />
      <Route path="/argentina-primera-predictions" element={<SecondaryRouteBoundary component={ArgentinaPrimeraPredictions} />} />
      <Route path="/under-2-5-goals-predictions" element={<SecondaryRouteBoundary component={Under25GoalsPredictions} />} />
      <Route path="/second-half-goals-predictions" element={<SecondaryRouteBoundary component={SecondHalfGoalsPredictions} />} />
      <Route path="/handicap-1x2-predictions" element={<SecondaryRouteBoundary component={EuropeanHandicapPredictions} />} />
      <Route path="/midweek-jackpot-predictions" element={<Navigate to="/football-explorer" replace />} />
      <Route path="/system-bet-calculator" element={<Navigate to="/statistics" replace />} />
      <Route path="/hedge-bet-calculator" element={<Navigate to="/statistics" replace />} />
      <Route path="/liga-mx-predictions" element={<SecondaryRouteBoundary component={LigaMxPredictions} />} />
      <Route path="/mls-predictions" element={<SecondaryRouteBoundary component={MlsPredictions} />} />
      <Route path="/greek-super-league-predictions" element={<SecondaryRouteBoundary component={GreekSuperLeaguePredictions} />} />
      <Route path="/south-africa-psl-predictions" element={<SecondaryRouteBoundary component={SouthAfricaPslPredictions} />} />
      <Route path="/rollover-bets-predictions" element={<Navigate to="/match-centre" replace />} />
      <Route path="/daily-2-odds-predictions" element={<Navigate to="/match-centre" replace />} />
      <Route path="/bet-builder-predictions" element={<Navigate to="/match-centre" replace />} />
      <Route path="/both-halves-predictions" element={<SecondaryRouteBoundary component={BothHalvesPredictions} />} />
      <Route path="/dutching-calculator" element={<Navigate to="/statistics" replace />} />
      <Route path="/roi-yield-calculator" element={<Navigate to="/statistics" replace />} />
      <Route path="/nigerian-npfl-predictions" element={<SecondaryRouteBoundary component={NigerianNpflPredictions} />} />
      <Route path="/egyptian-premier-league-predictions" element={<SecondaryRouteBoundary component={EgyptianPremierLeaguePredictions} />} />
      <Route path="/j-league-predictions" element={<SecondaryRouteBoundary component={JLeaguePredictions} />} />
      <Route path="/australian-a-league-predictions" element={<SecondaryRouteBoundary component={AustralianALeaguePredictions} />} />
      <Route path="/today-predictions" element={<SecondaryRouteBoundary component={TodayPredictions} />} />
      <Route path="/2-odds-predictions" element={<Navigate to="/match-centre" replace />} />
      <Route path="/5-odds-predictions" element={<Navigate to="/match-centre" replace />} />
      <Route path="/slip-generator" element={<Navigate to="/match-centre" replace />} />
      <Route path="/booking-codes" element={<Navigate to="/match-centre" replace />} />
      <Route path="/code-converter" element={<Navigate to="/match-centre" replace />} />
      <Route path="/player-props" element={<SecondaryRouteBoundary component={PlayerPropsCardsHubPage} />} />
      <Route path="/tanzania-premier-league-predictions" element={<SecondaryRouteBoundary component={TanzaniaLigaPredictions} />} />
      <Route path="/ghana-premier-league-predictions" element={<SecondaryRouteBoundary component={GhanaPremierLeaguePredictions} />} />
      <Route path="/morocco-botola-pro-predictions" element={<SecondaryRouteBoundary component={MoroccoBotolaPredictions} />} />
      <Route path="/caf-champions-league-predictions" element={<SecondaryRouteBoundary component={CafChampionsLeaguePredictions} />} />
      <Route path="/uganda-premier-league-predictions" element={<SecondaryRouteBoundary component={UgandaPremierLeaguePredictions} />} />
      <Route path="/k-league-predictions" element={<SecondaryRouteBoundary component={KoreanKLeaguePredictions} />} />
      <Route path="/booking-code-converter" element={<Navigate to="/match-centre" replace />} />
      <Route path="/referee-stats-predictions" element={<SecondaryRouteBoundary component={RefereeStatsPredictions} />} />
      <Route path="/jackpot-generator" element={<Navigate to="/football-explorer" replace />} />
      <Route path="/in-play-predictions" element={<SecondaryRouteBoundary component={InPlayPredictionsPage} />} />
      <Route path="/live-multiview" element={<SecondaryRouteBoundary component={LiveMultiViewPage} />} />
      <Route path="/multiview" element={<Navigate to="/live-multiview" replace />} />
      <Route path="/closing-line-value" element={<SecondaryRouteBoundary component={ClosingLineValuePage} />} />
      <Route path="/clv" element={<Navigate to="/closing-line-value" replace />} />
      <Route path="/sgp-builder" element={<Navigate to="/match-centre" replace />} />
      <Route path="/copula-builder" element={<Navigate to="/match-centre" replace />} />
      <Route path="/pitch-telemetry" element={<SecondaryRouteBoundary component={PitchTelemetryPage} />} />
      <Route path="/shot-map" element={<Navigate to="/pitch-telemetry" replace />} />
      <Route path="/xpts-standings" element={<SecondaryRouteBoundary component={XptsJusticeStandingsPage} />} />
      <Route path="/justice-table" element={<Navigate to="/xpts-standings" replace />} />
      <Route path="/bracket-simulator" element={<SecondaryRouteBoundary component={BracketSimulatorPage} />} />
      <Route path="/knockout-bracket" element={<Navigate to="/bracket-simulator" replace />} />
      <Route path="/in-play-edge" element={<SecondaryRouteBoundary component={InPlayEdgeRadarPage} />} />
      <Route path="/late-goal-radar" element={<Navigate to="/in-play-edge" replace />} />
      <Route path="/social-card-studio" element={<SecondaryRouteBoundary component={SocialCardStudioPage} />} />
      <Route path="/social-studio" element={<Navigate to="/social-card-studio" replace />} />
      <Route path="/tournament-simulator" element={<SecondaryRouteBoundary component={TournamentGroupSimulatorPage} />} />
      <Route path="/group-simulator" element={<Navigate to="/tournament-simulator" replace />} />
      <Route path="/bet-tracker" element={<Navigate to="/match-centre" replace />} />
      <Route path="/roi-ledger" element={<Navigate to="/model-transparency" replace />} />
      <Route path="/set-piece-specialists" element={<SecondaryRouteBoundary component={SetPieceSpecialistsPage} />} />
      <Route path="/sharp-money-splits" element={<Navigate to="/statistics" replace />} />
      <Route path="/injury-lineup-impact" element={<SecondaryRouteBoundary component={InjuryLineupImpactPage} />} />
      <Route path="/stadium-altitude-weather" element={<SecondaryRouteBoundary component={StadiumAltitudeWeatherPage} />} />
      <Route path="/tactical-mismatch-matrix" element={<SecondaryRouteBoundary component={TacticalMismatchMatrixPage} />} />
      <Route path="/referrals" element={<Navigate to="/" replace />} />
      <Route path="/invite" element={<Navigate to="/" replace />} />
      <Route path="/community-slips" element={<Navigate to="/" replace />} />
      <Route path="/copy-bets" element={<Navigate to="/" replace />} />
      <Route path="/pick-em-challenge" element={<Navigate to="/" replace />} />
      <Route path="/pick-em" element={<Navigate to="/" replace />} />
      <Route path="/alert-center" element={<SecondaryRouteBoundary component={AlertCenterPage} />} />
      <Route path="/telegram-alerts" element={<Navigate to="/alert-center" replace />} />
      <Route path="/cashout-calculator" element={<Navigate to="/statistics" replace />} />
      <Route path="/arbitrage-finder" element={<Navigate to="/statistics" replace />} />
      <Route path="/btts-no-predictions" element={<SecondaryRouteBoundary component={BttsNoPredictions} />} />
      <Route path="/multigoals-predictions" element={<SecondaryRouteBoundary component={MultigoalsPredictions} />} />
      <Route path="/under-3-5-goals-predictions" element={<SecondaryRouteBoundary component={Under35GoalsPredictions} />} />
      <Route path="/home-win-predictions" element={<SecondaryRouteBoundary component={HomeWinPredictions} />} />
      <Route path="/away-win-predictions" element={<SecondaryRouteBoundary component={AwayWinPredictions} />} />
      <Route path="/win-and-over-1-5-predictions" element={<SecondaryRouteBoundary component={WinAndOver15Predictions} />} />
      <Route path="/laliga-2-predictions" element={<SecondaryRouteBoundary component={LaLiga2Predictions} />} />
      <Route path="/efl-league-one-predictions" element={<SecondaryRouteBoundary component={EflLeagueOnePredictions} />} />
      <Route path="/afc-champions-league-predictions" element={<SecondaryRouteBoundary component={AfcChampionsLeaguePredictions} />} />
      <Route path="/copa-del-rey-predictions" element={<SecondaryRouteBoundary component={CopaDelReyPredictions} />} />
      <Route path="/dfb-pokal-predictions" element={<SecondaryRouteBoundary component={DfbPokalPredictions} />} />
      <Route path="/coppa-italia-predictions" element={<SecondaryRouteBoundary component={CoppaItaliaPredictions} />} />
      <Route path="/uefa-nations-league-predictions" element={<SecondaryRouteBoundary component={UefaNationsLeaguePredictions} />} />
      <Route path="/2-bundesliga-predictions" element={<SecondaryRouteBoundary component={Bundesliga2Predictions} />} />
      <Route path="/serie-b-predictions" element={<SecondaryRouteBoundary component={SerieBPredictions} />} />
      <Route path="/ligue-2-predictions" element={<SecondaryRouteBoundary component={Ligue2Predictions} />} />
      <Route path="/efl-league-two-predictions" element={<SecondaryRouteBoundary component={EflLeagueTwoPredictions} />} />
      <Route path="/over-0-5-goals-predictions" element={<SecondaryRouteBoundary component={Over05GoalsPredictions} />} />
      <Route path="/double-chance-and-under-3-5-predictions" element={<SecondaryRouteBoundary component={DoubleChanceUnder35Predictions} />} />
      <Route path="/home-over-1-5-goals-predictions" element={<SecondaryRouteBoundary component={HomeOver15GoalsPredictions} />} />
      <Route path="/coupe-de-france-predictions" element={<SecondaryRouteBoundary component={CoupeDeFrancePredictions} />} />
      <Route path="/carabao-cup-predictions" element={<SecondaryRouteBoundary component={CarabaoCupPredictions} />} />
      <Route path="/copa-sudamericana-predictions" element={<SecondaryRouteBoundary component={CopaSudamericanaPredictions} />} />
      <Route path="/austrian-bundesliga-predictions" element={<SecondaryRouteBoundary component={AustrianBundesligaPredictions} />} />
      <Route path="/swiss-super-league-predictions" element={<SecondaryRouteBoundary component={SwissSuperLeaguePredictions} />} />
      <Route path="/danish-superliga-predictions" element={<SecondaryRouteBoundary component={DanishSuperligaPredictions} />} />
      <Route path="/norwegian-eliteserien-predictions" element={<SecondaryRouteBoundary component={NorwegianEliteserienPredictions} />} />
      <Route path="/swedish-allsvenskan-predictions" element={<SecondaryRouteBoundary component={SwedishAllsvenskanPredictions} />} />
      <Route path="/win-and-over-2-5-predictions" element={<SecondaryRouteBoundary component={WinAndOver25Predictions} />} />
      <Route path="/away-over-1-5-goals-predictions" element={<SecondaryRouteBoundary component={AwayOver15GoalsPredictions} />} />
      <Route path="/double-chance-and-btts-predictions" element={<SecondaryRouteBoundary component={DoubleChanceBttsPredictions} />} />
      <Route path="/under-1-5-goals-predictions" element={<SecondaryRouteBoundary component={Under15GoalsPredictions} />} />
      <Route path="/ekstraklasa-predictions" element={<SecondaryRouteBoundary component={EkstraklasaPredictions} />} />
      <Route path="/czech-first-league-predictions" element={<SecondaryRouteBoundary component={CzechFirstLeaguePredictions} />} />
      <Route path="/croatian-hnl-predictions" element={<SecondaryRouteBoundary component={CroatianHnlPredictions} />} />
      <Route path="/colombian-primera-a-predictions" element={<SecondaryRouteBoundary component={ColombianPrimeraAPredictions} />} />
      <Route path="/chilean-primera-predictions" element={<SecondaryRouteBoundary component={ChileanPrimeraPredictions} />} />
      <Route path="/chinese-super-league-predictions" element={<SecondaryRouteBoundary component={ChineseSuperLeaguePredictions} />} />
      <Route path="/indian-super-league-predictions" element={<SecondaryRouteBoundary component={IndianSuperLeaguePredictions} />} />
      <Route path="/womens-super-league-predictions" element={<SecondaryRouteBoundary component={WomensSuperLeaguePredictions} />} />
      <Route path="/womens-champions-league-predictions" element={<SecondaryRouteBoundary component={WomensChampionsLeaguePredictions} />} />
      <Route path="/club-world-cup-predictions" element={<SecondaryRouteBoundary component={ClubWorldCupPredictions} />} />
      <Route path="/concacaf-champions-cup-predictions" element={<SecondaryRouteBoundary component={ConcacafChampionsCupPredictions} />} />
      <Route path="/shots-on-target-predictions" element={<SecondaryRouteBoundary component={ShotsOnTargetPredictions} />} />
      <Route path="/clean-sheet-predictions" element={<SecondaryRouteBoundary component={CleanSheetPredictions} />} />
      <Route path="/first-half-btts-predictions" element={<SecondaryRouteBoundary component={FirstHalfBttsPredictions} />} />
      <Route path="/score-draw-predictions" element={<SecondaryRouteBoundary component={ScoreDrawPredictions} />} />
      <Route path="/winning-margin-predictions" element={<SecondaryRouteBoundary component={WinningMarginPredictions} />} />
      <Route path="/asian-goal-lines-predictions" element={<SecondaryRouteBoundary component={AsianGoalLinesPredictions} />} />
      <Route path="/uefa-world-cup-qualifiers-predictions" element={<SecondaryRouteBoundary component={UefaWorldCupQualifiersPredictions} />} />
      <Route path="/conmebol-world-cup-qualifiers-predictions" element={<SecondaryRouteBoundary component={ConmebolWorldCupQualifiersPredictions} />} />
      <Route path="/caf-world-cup-qualifiers-predictions" element={<SecondaryRouteBoundary component={CafWorldCupQualifiersPredictions} />} />
      <Route path="/nwsl-predictions" element={<SecondaryRouteBoundary component={NwslPredictions} />} />
      <Route path="/frauen-bundesliga-predictions" element={<SecondaryRouteBoundary component={FrauenBundesligaPredictions} />} />
      <Route path="/liga-f-predictions" element={<SecondaryRouteBoundary component={LigaFPredictions} />} />
      <Route path="/eerste-divisie-predictions" element={<SecondaryRouteBoundary component={EersteDivisiePredictions} />} />
      <Route path="/turkish-1-lig-predictions" element={<SecondaryRouteBoundary component={Turkish1LigPredictions} />} />
      <Route path="/scottish-championship-predictions" element={<SecondaryRouteBoundary component={ScottishChampionshipPredictions} />} />
      <Route path="/romanian-liga-1-predictions" element={<SecondaryRouteBoundary component={RomanianLiga1Predictions} />} />
      <Route path="/first-half-over-0-5-predictions" element={<SecondaryRouteBoundary component={FirstHalfOver05Predictions} />} />
      <Route path="/first-half-over-1-5-predictions" element={<SecondaryRouteBoundary component={FirstHalfOver15Predictions} />} />
      <Route path="/team-over-0-5-goals-predictions" element={<SecondaryRouteBoundary component={TeamOver05GoalsPredictions} />} />
      <Route path="/exact-2-3-goals-predictions" element={<SecondaryRouteBoundary component={Exact23GoalsPredictions} />} />
      <Route path="/win-either-half-predictions" element={<SecondaryRouteBoundary component={WinEitherHalfPredictions} />} />
      <Route path="/second-half-over-1-5-predictions" element={<SecondaryRouteBoundary component={SecondHalfOver15Predictions} />} />
      <Route path="/uae-pro-league-predictions" element={<SecondaryRouteBoundary component={UaeProLeaguePredictions} />} />
      <Route path="/qatar-stars-league-predictions" element={<SecondaryRouteBoundary component={QatarStarsLeaguePredictions} />} />
      <Route path="/afc-world-cup-qualifiers-predictions" element={<SecondaryRouteBoundary component={AfcWorldCupQualifiersPredictions} />} />
      <Route path="/ecuador-ligapro-predictions" element={<SecondaryRouteBoundary component={EcuadorLigaProPredictions} />} />
      <Route path="/uruguay-primera-predictions" element={<SecondaryRouteBoundary component={UruguayPrimeraPredictions} />} />
      <Route path="/peru-liga-1-predictions" element={<SecondaryRouteBoundary component={PeruLiga1Predictions} />} />
      <Route path="/concacaf-nations-league-predictions" element={<SecondaryRouteBoundary component={ConcacafNationsLeaguePredictions} />} />
      <Route path="/finnish-veikkausliiga-predictions" element={<SecondaryRouteBoundary component={FinnishVeikkausliigaPredictions} />} />
      <Route path="/irish-premier-division-predictions" element={<SecondaryRouteBoundary component={IrishPremierDivisionPredictions} />} />
      <Route path="/slovak-nike-liga-predictions" element={<SecondaryRouteBoundary component={SlovakNikeLigaPredictions} />} />
      <Route path="/first-team-to-score-predictions" element={<SecondaryRouteBoundary component={FirstTeamToScorePredictions} />} />
      <Route path="/highest-scoring-half-predictions" element={<SecondaryRouteBoundary component={HighestScoringHalfPredictions} />} />
      <Route path="/early-goal-15-minutes-predictions" element={<SecondaryRouteBoundary component={EarlyGoal15MinutesPredictions} />} />
      <Route path="/late-goal-75-90-predictions" element={<SecondaryRouteBoundary component={LateGoal7590Predictions} />} />
      <Route path="/goal-in-both-halves-predictions" element={<SecondaryRouteBoundary component={GoalInBothHalvesPredictions} />} />
      <Route path="/odd-even-goals-predictions" element={<SecondaryRouteBoundary component={OddEvenGoalsPredictions} />} />
      <Route path="/in-play-repricer" element={<Navigate to="/match-centre" replace />} />
      <Route path="/copa-do-brasil-predictions" element={<SecondaryRouteBoundary component={CopaDoBrasilPredictions} />} />
      <Route path="/knvb-beker-predictions" element={<SecondaryRouteBoundary component={KnvbBekerPredictions} />} />
      <Route path="/taca-de-portugal-predictions" element={<SecondaryRouteBoundary component={TacaDePortugalPredictions} />} />
      <Route path="/copa-argentina-predictions" element={<SecondaryRouteBoundary component={CopaArgentinaPredictions} />} />
      <Route path="/caf-confederation-cup-predictions" element={<SecondaryRouteBoundary component={CafConfederationCupPredictions} />} />
      <Route path="/liga-portugal-2-predictions" element={<SecondaryRouteBoundary component={LigaPortugal2Predictions} />} />
      <Route path="/belgian-challenger-pro-league-predictions" element={<SecondaryRouteBoundary component={BelgianChallengerProLeaguePredictions} />} />
      <Route path="/japanese-j2-league-predictions" element={<SecondaryRouteBoundary component={JapaneseJ2LeaguePredictions} />} />
      <Route path="/scottish-league-cup-predictions" element={<SecondaryRouteBoundary component={ScottishLeagueCupPredictions} />} />
      <Route path="/paraguayan-primera-division-predictions" element={<SecondaryRouteBoundary component={ParaguayanPrimeraDivisionPredictions} />} />
      <Route path="/asian-handicap-minus-0-25-predictions" element={<SecondaryRouteBoundary component={AsianHandicapMinus025Predictions} />} />
      <Route path="/asian-handicap-minus-0-75-predictions" element={<SecondaryRouteBoundary component={AsianHandicapMinus075Predictions} />} />
      <Route path="/asian-handicap-plus-0-25-predictions" element={<SecondaryRouteBoundary component={AsianHandicapPlus025Predictions} />} />
      <Route path="/home-over-2-5-goals-predictions" element={<SecondaryRouteBoundary component={HomeOver25GoalsPredictions} />} />
      <Route path="/winning-margin-1-goal-predictions" element={<SecondaryRouteBoundary component={WinningMargin1GoalPredictions} />} />
      <Route path="/away-under-0-5-goals-predictions" element={<SecondaryRouteBoundary component={AwayUnder05GoalsPredictions} />} />
      <Route path="/clv-calibration-auditor" element={<SecondaryRouteBoundary component={ClvCalibrationAuditorPage} />} />
      <Route path="/ah-dutching-lab" element={<SecondaryRouteBoundary component={AhDutchingLabPage} />} />
      <Route path="/lineup-shock-analyzer" element={<SecondaryRouteBoundary component={LineupShockAnalyzerPage} />} />
      <Route path="/hungarian-nb-1-predictions" element={<SecondaryRouteBoundary component={HungarianNb1Predictions} />} />
      <Route path="/hungary-nb1" element={<Navigate to="/hungarian-nb-1-predictions" replace />} />
      <Route path="/otp-bank-liga" element={<Navigate to="/hungarian-nb-1-predictions" replace />} />
      <Route path="/serbian-superliga-predictions" element={<SecondaryRouteBoundary component={SerbianSuperLigaPredictions} />} />
      <Route path="/serbia-superliga" element={<Navigate to="/serbian-superliga-predictions" replace />} />
      <Route path="/bulgarian-first-league-predictions" element={<SecondaryRouteBoundary component={BulgarianFirstLeaguePredictions} />} />
      <Route path="/parva-liga" element={<Navigate to="/bulgarian-first-league-predictions" replace />} />
      <Route path="/slovenian-prvaliga-predictions" element={<SecondaryRouteBoundary component={SlovenianPrvaLigaPredictions} />} />
      <Route path="/prvaliga-slovenia" element={<Navigate to="/slovenian-prvaliga-predictions" replace />} />
      <Route path="/israeli-premier-league-predictions" element={<SecondaryRouteBoundary component={IsraeliPremierLeaguePredictions} />} />
      <Route path="/ligat-ha-al" element={<Navigate to="/israeli-premier-league-predictions" replace />} />
      <Route path="/cyprus-first-division-predictions" element={<SecondaryRouteBoundary component={CyprusFirstDivisionPredictions} />} />
      <Route path="/cyprus-league" element={<Navigate to="/cyprus-first-division-predictions" replace />} />
      <Route path="/algerian-ligue-1-predictions" element={<SecondaryRouteBoundary component={AlgerianLigue1Predictions} />} />
      <Route path="/algeria-ligue-1" element={<Navigate to="/algerian-ligue-1-predictions" replace />} />
      <Route path="/tunisian-ligue-1-predictions" element={<SecondaryRouteBoundary component={TunisianLigue1Predictions} />} />
      <Route path="/tunisia-ligue-1" element={<Navigate to="/tunisian-ligue-1-predictions" replace />} />
      <Route path="/icelandic-besta-deild-predictions" element={<SecondaryRouteBoundary component={IcelandicBestaDeildPredictions} />} />
      <Route path="/besta-deild" element={<Navigate to="/icelandic-besta-deild-predictions" replace />} />
      <Route path="/bosnian-premier-league-predictions" element={<SecondaryRouteBoundary component={BosnianPremierLeaguePredictions} />} />
      <Route path="/premijer-liga-bih" element={<Navigate to="/bosnian-premier-league-predictions" replace />} />
      <Route path="/azerbaijan-premier-league-predictions" element={<SecondaryRouteBoundary component={AzerbaijanPremierLeaguePredictions} />} />
      <Route path="/premyer-liqa" element={<Navigate to="/azerbaijan-premier-league-predictions" replace />} />
      <Route path="/kazakhstan-premier-league-predictions" element={<SecondaryRouteBoundary component={KazakhstanPremierLeaguePredictions} />} />
      <Route path="/qpl-predictions" element={<Navigate to="/kazakhstan-premier-league-predictions" replace />} />
      <Route path="/uzbekistan-super-league-predictions" element={<SecondaryRouteBoundary component={UzbekistanSuperLeaguePredictions} />} />
      <Route path="/uzbekistan-super-liga" element={<Navigate to="/uzbekistan-super-league-predictions" replace />} />
      <Route path="/malaysia-super-league-predictions" element={<SecondaryRouteBoundary component={MalaysiaSuperLeaguePredictions} />} />
      <Route path="/liga-super-malaysia" element={<Navigate to="/malaysia-super-league-predictions" replace />} />
      <Route path="/thai-league-1-predictions" element={<SecondaryRouteBoundary component={ThaiLeague1Predictions} />} />
      <Route path="/thai-league" element={<Navigate to="/thai-league-1-predictions" replace />} />
      <Route path="/bolivian-primera-division-predictions" element={<SecondaryRouteBoundary component={BolivianPrimeraDivisionPredictions} />} />
      <Route path="/bolivia-primera" element={<Navigate to="/bolivian-primera-division-predictions" replace />} />
      <Route path="/odds-comparison" element={<Navigate to="/statistics" replace />} />
      <Route path="/bookmaker-odds" element={<Navigate to="/statistics" replace />} />
      <Route path="/surebet-finder" element={<Navigate to="/statistics" replace />} />
      <Route path="/rollover-challenge" element={<Navigate to="/match-centre" replace />} />
      <Route path="/compound-ladder" element={<Navigate to="/match-centre" replace />} />
      <Route path="/asian-handicap-calculator" element={<SecondaryRouteBoundary component={AsianHandicapMatrixPage} />} />
      <Route path="/quarter-line-calculator" element={<Navigate to="/asian-handicap-calculator" replace />} />
      <Route path="/syndicate-pools" element={<Navigate to="/football-explorer" replace />} />
      <Route path="/mini-leagues" element={<Navigate to="/football-explorer" replace />} />
      <Route path="/corner-stats-scanner" element={<SecondaryRouteBoundary component={CornerPressureScannerPage} />} />
      <Route path="/corner-matrix" element={<Navigate to="/corner-stats-scanner" replace />} />
      <Route path="/cash-out-calculator" element={<Navigate to="/statistics" replace />} />
      <Route path="/live-hedge-optimizer" element={<Navigate to="/statistics" replace />} />
      <Route path="/referee-stats-scanner" element={<SecondaryRouteBoundary component={RefereeDisciplineMatrixPage} />} />
      <Route path="/card-markets-hub" element={<Navigate to="/referee-stats-scanner" replace />} />
      <Route path="/player-props-lab" element={<SecondaryRouteBoundary component={PlayerPropsLabPage} />} />
      <Route path="/shots-on-target-scanner" element={<Navigate to="/player-props-lab" replace />} />
      <Route path="/trixie-yankee-calculator" element={<Navigate to="/statistics" replace />} />
      <Route path="/system-bet-simulator" element={<Navigate to="/statistics" replace />} />
      <Route path="/pro-command-center" element={<Navigate to="/match-centre" replace />} />
      <Route path="/command-center" element={<Navigate to="/match-centre" replace />} />
      <Route path="/app-store-publish" element={<Navigate to="/admin" replace />} />
      <Route path="/mobile-app" element={<Navigate to="/admin" replace />} />
      <Route path="/download-app" element={<Navigate to="/admin" replace />} />
      <Route path="/apk" element={<Navigate to="/admin" replace />} />
      <Route path="/public-betting-splits" element={<Navigate to="/sharp-money-splits" replace />} />
      <Route path="/reverse-line-movement" element={<Navigate to="/sharp-money-splits" replace />} />
      <Route path="/lineup-injuries" element={<Navigate to="/injury-lineup-impact" replace />} />
      <Route path="/penalty-takers" element={<Navigate to="/set-piece-specialists" replace />} />
      <Route path="/live-predictions" element={<Navigate to="/in-play-predictions" replace />} />
      <Route path="/mega-jackpot-generator" element={<Navigate to="/jackpot-generator" replace />} />
      <Route path="/sportpesa-mega-jackpot-predictions" element={<Navigate to="/jackpot-predictions" replace />} />
      <Route path="/betika-grand-jackpot-predictions" element={<Navigate to="/jackpot-predictions" replace />} />
      <Route path="/mozzart-super-grand-jackpot" element={<Navigate to="/jackpot-predictions" replace />} />
      <Route path="/corners-cards-predictions" element={<Navigate to="/corners-predictions" replace />} />
      <Route path="/forebet-predictions" element={<Navigate to="/predict" replace />} />
      <Route path="/predictz-tips" element={<Navigate to="/predict" replace />} />
      <Route path="/windrawwin-tips" element={<Navigate to="/predict" replace />} />
      <Route path="/footystats-xg" element={<Navigate to="/statistics" replace />} />
      <Route path="/understat-xg" element={<Navigate to="/xpts-standings" replace />} />
      <Route path="/math-predictions" element={<Navigate to="/poisson-calculator" replace />} />
      <Route path="/1x2-predictions" element={<Navigate to="/match-centre" replace />} />
      <Route path="/correct-score-today" element={<Navigate to="/correct-score" replace />} />
      <Route path="/banker-of-the-day" element={<Navigate to="/bet-of-the-day" replace />} />
      <Route path="/free-vip-tips" element={<Navigate to="/match-centre" replace />} />
      <Route path="/referee-card-stats" element={<Navigate to="/referee-stats-predictions" replace />} />
      <Route path="/convert-bet-code" element={<Navigate to="/booking-code-converter" replace />} />
      <Route path="/ligi-kuu-bara-predictions" element={<Navigate to="/tanzania-premier-league-predictions" replace />} />
      <Route path="/gpl-predictions" element={<Navigate to="/ghana-premier-league-predictions" replace />} />
      <Route path="/botola-pro-predictions" element={<Navigate to="/morocco-botola-pro-predictions" replace />} />
      <Route path="/upl-predictions" element={<Navigate to="/uganda-premier-league-predictions" replace />} />
      <Route path="/sportybet-code-converter" element={<Navigate to="/code-converter" replace />} />
      <Route path="/1xbet-code-converter" element={<Navigate to="/code-converter" replace />} />
      <Route path="/bet9ja-code-converter" element={<Navigate to="/code-converter" replace />} />
      <Route path="/disclaimer" element={<Navigate to="/responsible-gaming" replace />} />
      <Route path="/ads-policy" element={<Navigate to="/responsible-gaming" replace />} />
      <Route path="/rollover-tips" element={<Navigate to="/rollover-bets-predictions" replace />} />
      <Route path="/daily-2-odds-rollover" element={<Navigate to="/rollover-bets-predictions" replace />} />
      <Route path="/1-50-odds-rollover" element={<Navigate to="/rollover-bets-predictions" replace />} />
      <Route path="/7-day-rollover-challenge" element={<Navigate to="/rollover-bets-predictions" replace />} />
      <Route path="/sure-2-odds" element={<Navigate to="/daily-2-odds-predictions" replace />} />
      <Route path="/2-odds-daily-tips" element={<Navigate to="/daily-2-odds-predictions" replace />} />
      <Route path="/sure-3-odds-predictions" element={<Navigate to="/daily-2-odds-predictions" replace />} />
      <Route path="/10-odds-predictions" element={<Navigate to="/5-odds-predictions" replace />} />
      <Route path="/same-game-parlay-predictions" element={<Navigate to="/bet-builder-predictions" replace />} />
      <Route path="/sgp-football-tips" element={<Navigate to="/bet-builder-predictions" replace />} />
      <Route path="/bet-builder-tips-today" element={<Navigate to="/bet-builder-predictions" replace />} />
      <Route path="/to-win-both-halves-predictions" element={<Navigate to="/both-halves-predictions" replace />} />
      <Route path="/score-in-both-halves-predictions" element={<Navigate to="/both-halves-predictions" replace />} />
      <Route path="/team-to-score-both-halves" element={<Navigate to="/both-halves-predictions" replace />} />
      <Route path="/dutch-betting-calculator" element={<Navigate to="/dutching-calculator" replace />} />
      <Route path="/correct-score-dutching-calculator" element={<Navigate to="/dutching-calculator" replace />} />
      <Route path="/betting-roi-calculator" element={<Navigate to="/roi-yield-calculator" replace />} />
      <Route path="/yield-calculator-betting" element={<Navigate to="/roi-yield-calculator" replace />} />
      <Route path="/win-rate-break-even-calculator" element={<Navigate to="/roi-yield-calculator" replace />} />
      <Route path="/npfl-predictions" element={<Navigate to="/nigerian-npfl-predictions" replace />} />
      <Route path="/nigeria-premier-league-predictions" element={<Navigate to="/nigerian-npfl-predictions" replace />} />
      <Route path="/sportybet-npfl-tips" element={<Navigate to="/nigerian-npfl-predictions" replace />} />
      <Route path="/egypt-premier-league-predictions" element={<Navigate to="/egyptian-premier-league-predictions" replace />} />
      <Route path="/al-ahly-zamalek-predictions" element={<Navigate to="/egyptian-premier-league-predictions" replace />} />
      <Route path="/j1-league-predictions" element={<Navigate to="/j-league-predictions" replace />} />
      <Route path="/japanese-football-predictions" element={<Navigate to="/j-league-predictions" replace />} />
      <Route path="/a-league-predictions" element={<Navigate to="/australian-a-league-predictions" replace />} />
      <Route path="/a-league-men-tips" element={<Navigate to="/australian-a-league-predictions" replace />} />
      <Route path="/under-2-5" element={<Navigate to="/under-2-5-goals-predictions" replace />} />
      <Route path="/under-2-5-goals" element={<Navigate to="/under-2-5-goals-predictions" replace />} />
      <Route path="/low-scoring-predictions" element={<Navigate to="/under-2-5-goals-predictions" replace />} />
      <Route path="/2nd-half-goals-predictions" element={<Navigate to="/second-half-goals-predictions" replace />} />
      <Route path="/over-1-5-second-half-goals" element={<Navigate to="/second-half-goals-predictions" replace />} />
      <Route path="/european-handicap-predictions" element={<Navigate to="/handicap-1x2-predictions" replace />} />
      <Route path="/minus-1-handicap-predictions" element={<Navigate to="/handicap-1x2-predictions" replace />} />
      <Route path="/3-way-handicap-tips" element={<Navigate to="/handicap-1x2-predictions" replace />} />
      <Route path="/midweek-jackpot" element={<Navigate to="/midweek-jackpot-predictions" replace />} />
      <Route path="/13-games-jackpot-predictions" element={<Navigate to="/midweek-jackpot-predictions" replace />} />
      <Route path="/sportpesa-midweek-jackpot" element={<Navigate to="/midweek-jackpot-predictions" replace />} />
      <Route path="/betika-midweek-jackpot" element={<Navigate to="/midweek-jackpot-predictions" replace />} />
      <Route path="/trixie-calculator" element={<Navigate to="/system-bet-calculator" replace />} />
      <Route path="/yankee-calculator" element={<Navigate to="/system-bet-calculator" replace />} />
      <Route path="/patent-bet-calculator" element={<Navigate to="/system-bet-calculator" replace />} />
      <Route path="/lucky-15-calculator" element={<Navigate to="/trixie-yankee-calculator" replace />} />
      <Route path="/live-hedge-calculator" element={<Navigate to="/cash-out-calculator" replace />} />
      <Route path="/lock-in-profit-calculator" element={<Navigate to="/cash-out-calculator" replace />} />
      <Route path="/mexican-liga-mx-predictions" element={<Navigate to="/liga-mx-predictions" replace />} />
      <Route path="/liga-mx-tips" element={<Navigate to="/liga-mx-predictions" replace />} />
      <Route path="/major-league-soccer-predictions" element={<Navigate to="/mls-predictions" replace />} />
      <Route path="/inter-miami-predictions" element={<Navigate to="/mls-predictions" replace />} />
      <Route path="/super-league-greece-predictions" element={<Navigate to="/greek-super-league-predictions" replace />} />
      <Route path="/betway-premiership-predictions" element={<Navigate to="/south-africa-psl-predictions" replace />} />
      <Route path="/dstv-premiership-predictions" element={<Navigate to="/south-africa-psl-predictions" replace />} />
      <Route path="/psl-predictions" element={<Navigate to="/south-africa-psl-predictions" replace />} />
      <Route path="/over-0-5-first-half-goals" element={<Navigate to="/first-half-goals-predictions" replace />} />
      <Route path="/ht-over-0-5-predictions" element={<Navigate to="/first-half-goals-predictions" replace />} />
      <Route path="/1st-half-goals-tips" element={<Navigate to="/first-half-goals-predictions" replace />} />
      <Route path="/over-3-5" element={<Navigate to="/over-3-5-goals-predictions" replace />} />
      <Route path="/over-3-5-goals" element={<Navigate to="/over-3-5-goals-predictions" replace />} />
      <Route path="/btts-and-win" element={<Navigate to="/both-teams-to-score-and-win-predictions" replace />} />
      <Route path="/btts-over-2-5-predictions" element={<Navigate to="/both-teams-to-score-and-win-predictions" replace />} />
      <Route path="/goalscorer-predictions" element={<Navigate to="/anytime-goalscorer-predictions" replace />} />
      <Route path="/first-goalscorer-tips" element={<Navigate to="/anytime-goalscorer-predictions" replace />} />
      <Route path="/player-shots-on-target" element={<Navigate to="/anytime-goalscorer-predictions" replace />} />
      <Route path="/accumulator-calculator" element={<Navigate to="/parlay-calculator" replace />} />
      <Route path="/acca-odds-calculator" element={<Navigate to="/parlay-calculator" replace />} />
      <Route path="/overround-calculator" element={<Navigate to="/margin-calculator" replace />} />
      <Route path="/vig-calculator" element={<Navigate to="/margin-calculator" replace />} />
      <Route path="/no-vig-calculator" element={<Navigate to="/margin-calculator" replace />} />
      <Route path="/efl-cup-predictions" element={<Navigate to="/carabao-cup-predictions" replace />} />
      <Route path="/super-lig-predictions" element={<Navigate to="/turkish-super-lig-predictions" replace />} />
      <Route path="/jupiler-pro-league-predictions" element={<Navigate to="/belgian-pro-league-predictions" replace />} />
      <Route path="/liga-profesional-predictions" element={<Navigate to="/argentina-primera-predictions" replace />} />
      <Route path="/tomorrow" element={<Navigate to="/tomorrow-predictions" replace />} />
      <Route path="/tomorrow-tips" element={<Navigate to="/tomorrow-predictions" replace />} />
      <Route path="/predictions-for-tomorrow" element={<Navigate to="/tomorrow-predictions" replace />} />
      <Route path="/weekend" element={<Navigate to="/weekend-predictions" replace />} />
      <Route path="/saturday-predictions" element={<Navigate to="/weekend-predictions" replace />} />
      <Route path="/sunday-predictions" element={<Navigate to="/weekend-predictions" replace />} />
      <Route path="/asian-handicap" element={<Navigate to="/asian-handicap-predictions" replace />} />
      <Route path="/handicap-predictions" element={<Navigate to="/asian-handicap-predictions" replace />} />
      <Route path="/draw-no-bet" element={<Navigate to="/draw-no-bet-predictions" replace />} />
      <Route path="/dnb" element={<Navigate to="/draw-no-bet-predictions" replace />} />
      <Route path="/dnb-predictions" element={<Navigate to="/draw-no-bet-predictions" replace />} />
      <Route path="/win-to-nil" element={<Navigate to="/win-to-nil-predictions" replace />} />
      <Route path="/team-clean-sheet-predictions" element={<Navigate to="/clean-sheet-predictions" replace />} />
      <Route path="/surebet-calculator" element={<Navigate to="/arbitrage-calculator" replace />} />
      <Route path="/hedge-calculator" element={<Navigate to="/hedge-bet-calculator" replace />} />
      <Route path="/implied-probability-calculator" element={<Navigate to="/odds-converter" replace />} />
      <Route path="/betting-odds-calculator" element={<Navigate to="/odds-converter" replace />} />
      <Route path="/saudi-league-predictions" element={<Navigate to="/saudi-pro-league-predictions" replace />} />
      <Route path="/spl-predictions" element={<Navigate to="/saudi-pro-league-predictions" replace />} />
      <Route path="/brasileirao-predictions" element={<Navigate to="/brazilian-serie-a-predictions" replace />} />
      <Route path="/spfl-predictions" element={<Navigate to="/scottish-premiership-predictions" replace />} />
      <Route path="/sure-wins" element={<Navigate to="/sure-win-predictions" replace />} />
      <Route path="/100-sure-predictions" element={<Navigate to="/sure-win-predictions" replace />} />
      <Route path="/sure-banker-picks" element={<Navigate to="/sure-win-predictions" replace />} />
      <Route path="/corners" element={<Navigate to="/corners-predictions" replace />} />
      <Route path="/corner-predictions" element={<Navigate to="/corners-predictions" replace />} />
      <Route path="/cards" element={<Navigate to="/cards-predictions" replace />} />
      <Route path="/card-predictions" element={<Navigate to="/cards-predictions" replace />} />
      <Route path="/booking-predictions" element={<Navigate to="/cards-predictions" replace />} />
      <Route path="/championship" element={<Navigate to="/championship-predictions" replace />} />
      <Route path="/efl" element={<Navigate to="/championship-predictions" replace />} />
      <Route path="/efl-championship" element={<Navigate to="/championship-predictions" replace />} />
      <Route path="/eredivisie" element={<Navigate to="/eredivisie-predictions" replace />} />
      <Route path="/dutch-eredivisie" element={<Navigate to="/eredivisie-predictions" replace />} />
      <Route path="/primeira-liga" element={<Navigate to="/primeira-liga-predictions" replace />} />
      <Route path="/liga-portugal" element={<Navigate to="/primeira-liga-predictions" replace />} />
      <Route path="/portuguese-league" element={<Navigate to="/primeira-liga-predictions" replace />} />
      <Route path="/conference-league" element={<Navigate to="/conference-league-predictions" replace />} />
      <Route path="/uefa-conference-league" element={<Navigate to="/conference-league-predictions" replace />} />
      <Route path="/copa-libertadores" element={<Navigate to="/copa-libertadores-predictions" replace />} />
      <Route path="/libertadores" element={<Navigate to="/copa-libertadores-predictions" replace />} />
      <Route path="/ev-calculator" element={<Navigate to="/value-bet-calculator" replace />} />
      <Route path="/expected-value-calculator" element={<Navigate to="/value-bet-calculator" replace />} />
      <Route path="/kelly-calculator" element={<Navigate to="/kelly-criterion-calculator" replace />} />
      <Route path="/over-1-5" element={<Navigate to="/over-1-5-goals-predictions" replace />} />
      <Route path="/predictions" element={<Navigate to="/predict" replace />} />
      <Route path="/football-predictions" element={<Navigate to="/" replace />} />
      <Route path="/soccer-predictions" element={<Navigate to="/" replace />} />
      <Route path="/tips" element={<Navigate to="/match-centre" replace />} />
      <Route path="/free-tips" element={<Navigate to="/match-centre" replace />} />
      <Route path="/sure-bets" element={<Navigate to="/match-centre" replace />} />
      <Route path="/banker-bets" element={<Navigate to="/match-centre" replace />} />
      <Route path="/betting-tips" element={<Navigate to="/match-centre" replace />} />
      <Route path="/today" element={<Navigate to="/match-centre" replace />} />
      <Route path="/fixtures" element={<Navigate to="/upcoming" replace />} />
      <Route path="/vip" element={<Navigate to="/" replace />} />
      <Route path="/premium" element={<Navigate to="/" replace />} />
      <Route path="/pricing" element={<Navigate to="/shop" replace />} />
      <Route path="/jackpot" element={<Navigate to="/jackpot-predictions" replace />} />
      <Route path="/mega-jackpot" element={<Navigate to="/jackpot-predictions" replace />} />
      <Route path="/sportpesa-jackpot" element={<Navigate to="/jackpot-predictions" replace />} />
      <Route path="/betika-jackpot" element={<Navigate to="/jackpot-predictions" replace />} />
      <Route path="/mozzart-jackpot" element={<Navigate to="/jackpot-predictions" replace />} />
      <Route path="/epl" element={<Navigate to="/premier-league-predictions" replace />} />
      <Route path="/epl-predictions" element={<Navigate to="/premier-league-predictions" replace />} />
      <Route path="/premier-league" element={<Navigate to="/premier-league-predictions" replace />} />
      <Route path="/ucl" element={<Navigate to="/champions-league-predictions" replace />} />
      <Route path="/ucl-predictions" element={<Navigate to="/champions-league-predictions" replace />} />
      <Route path="/champions-league" element={<Navigate to="/champions-league-predictions" replace />} />
      <Route path="/laliga" element={<Navigate to="/la-liga-predictions" replace />} />
      <Route path="/la-liga" element={<Navigate to="/la-liga-predictions" replace />} />
      <Route path="/seriea" element={<Navigate to="/serie-a-predictions" replace />} />
      <Route path="/serie-a" element={<Navigate to="/serie-a-predictions" replace />} />
      <Route path="/bundesliga" element={<Navigate to="/bundesliga-predictions" replace />} />
      <Route path="/kpl" element={<Navigate to="/kpl-predictions" replace />} />
      <Route path="/kenya-premier-league" element={<Navigate to="/kpl-predictions" replace />} />
      <Route path="/world-cup" element={<Navigate to="/world-cup-predictions" replace />} />
      <Route path="/afcon" element={<Navigate to="/afcon-predictions" replace />} />
      <Route path="/mls" element={<Navigate to="/mls-predictions" replace />} />
      <Route path="/acca" element={<Navigate to="/accumulator" replace />} />
      <Route path="/accumulators" element={<Navigate to="/accumulator" replace />} />
      <Route path="/both-teams-to-score" element={<Navigate to="/btts" replace />} />
      <Route path="/over-2-5-goals" element={<Navigate to="/btts" replace />} />
      <Route path="/over-2-5-goals-predictions" element={<Navigate to="/over-under-predictions" replace />} />
      <Route path="/over-under-2-5" element={<Navigate to="/btts" replace />} />
      <Route path="/correct-scores" element={<Navigate to="/correct-score" replace />} />
      <Route path="/ht-ft" element={<Navigate to="/halftime-fulltime-predictions" replace />} />
      <Route path="/ht-ft-predictions" element={<Navigate to="/halftime-fulltime-predictions" replace />} />
      <Route path="/daily-2-odds" element={<Navigate to="/daily-2-odds-predictions" replace />} />
      <Route path="/odds" element={<Navigate to="/dropping-odds" replace />} />
      <Route path="*" element={<SecondaryRouteBoundary component={NotFound} />} />
    </Routes>
  );
}
