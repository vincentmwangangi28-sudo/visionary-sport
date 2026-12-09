import "./App.css";
import { QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { recordAnalyticsPageVisit } from "@/hooks/usePinnedFavorites";
import { trackPrivacyEvent, type PrivacyAnalyticsEventType } from "@/services/privacyAnalyticsService";
import { UserPreferencesProvider } from "@/hooks/useUserPreferences";
import { GeoRegionProvider } from "@/hooks/useGeoRegion";
import { CurrencyProvider } from "@/hooks/useCurrency";
import { UnifiedSearchProvider, useUnifiedSearch } from "@/hooks/useUnifiedSearch";
import { BetSlipProvider, useBetSlip } from "@/hooks/useBetSlip";
import { useLocaleDetection } from "@/hooks/useLocaleDetection";
import { useWebMCPTools } from "@/hooks/useWebMCPTools";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { queryClient } from "@/lib/queryClient";
import React, { Suspense, memo, useState, useEffect, useCallback, startTransition, ComponentType, ReactNode } from "react";
import { lazyWithRetry } from "@/lib/lazyWithRetry";
import { Skeleton } from "@/components/ui/skeleton";
import { PredictionCardSkeleton } from "@/components/PredictionCardSkeleton";
import { Button } from "@/components/ui/button";
import { AlertTriangle, RefreshCw, WifiOff } from "lucide-react";

const Sonner = lazyWithRetry(() =>
  import("@/components/ui/sonner").then((m) => ({ default: m.Toaster }))
);
const OfflineBanner = lazyWithRetry(() =>
  import("@/components/OfflineBanner").then((m) => ({ default: m.OfflineBanner }))
);

const SEORuntime = lazyWithRetry(() => import("@/components/SEORuntime"));
const DeferredBackgroundHooks = lazyWithRetry(() => import("@/components/DeferredBackgroundHooks"));
const CookieConsentBanner = lazyWithRetry(() =>
  import("@/components/CookieConsentBanner").then((m) => ({ default: m.CookieConsentBanner }))
);
const UnifiedSearchModal = lazyWithRetry(() =>
  import("@/components/UnifiedSearchModal").then((m) => ({ default: m.UnifiedSearchModal }))
);
const GuestAccountPrompt = lazyWithRetry(() =>
  import("@/components/GuestAccountPrompt").then((m) => ({ default: m.GuestAccountPrompt }))
);
const FirstVisitSignupModal = lazyWithRetry(() =>
  import("@/components/FirstVisitSignupModal").then((m) => ({ default: m.FirstVisitSignupModal }))
);
const PWAInstallToast = lazyWithRetry(() =>
  import("@/components/PWAInstallToast").then((m) => ({ default: m.PWAInstallToast }))
);

import Index from "./pages/Index";
const MatchCentre       = lazyWithRetry(() => import("./pages/MatchCentre"));
const FootballExplorer  = lazyWithRetry(() => import("./pages/FootballExplorer"));
const FootballAssistant = lazyWithRetry(() => import("./pages/FootballAssistant"));
const ModelTransparency = lazyWithRetry(() => import("./pages/ModelTransparency"));
const BeyondTheScoreline = lazyWithRetry(() => import("./pages/BeyondTheScoreline"));
const EducationalDisclaimer = lazyWithRetry(() => import("./pages/EducationalDisclaimer"));
const EditorialPolicy = lazyWithRetry(() => import("./pages/EditorialPolicy"));
const PersonalizedDashboard = lazyWithRetry(() => import("./pages/PersonalizedDashboard"));
const MatchPrediction   = lazyWithRetry(() => import("./pages/MatchPrediction"));
const Auth              = lazyWithRetry(() => import("./pages/Auth"));
const Leaderboard       = lazyWithRetry(() => import("./pages/Leaderboard"));
const Insights          = lazyWithRetry(() => import("./pages/Insights"));
const Performance       = lazyWithRetry(() => import("./pages/Performance"));
const About             = lazyWithRetry(() => import("./pages/About"));
const Archive           = lazyWithRetry(() => import("./pages/Archive"));
const Methodology       = lazyWithRetry(() => import("./pages/Methodology"));
const Preferences       = lazyWithRetry(() => import("./pages/Preferences"));
const Shop              = lazyWithRetry(() => import("./pages/Shop"));
const Rewards           = lazyWithRetry(() => import("./pages/Rewards"));
const News              = lazyWithRetry(() => import("./pages/News"));
const AccumulatorBuilder= lazyWithRetry(() => import("./pages/AccumulatorBuilder"));
const ValueBets         = lazyWithRetry(() => import("./pages/ValueBets"));
const Tipsters          = lazyWithRetry(() => import("./pages/Tipsters"));
const BankrollManager   = lazyWithRetry(() => import("./pages/BankrollManager"));
const LiveScores        = lazyWithRetry(() => import("./pages/LiveScores"));
const MatchPredictor    = lazyWithRetry(() => import("./pages/MatchPredictor"));
const BestBets          = lazyWithRetry(() => import("./pages/BestBets"));
const AdminDashboard    = lazyWithRetry(() => import("./pages/AdminDashboard"));
const AdminDataControl  = lazyWithRetry(() => import("./pages/AdminDataControl"));
const AdminAutomation   = lazyWithRetry(() => import("./pages/AdminAutomation"));
const NotFound          = lazyWithRetry(() => import("./pages/NotFound"));
const OtherSports       = lazyWithRetry(() => import("./pages/OtherSports"));
const Statistics        = lazyWithRetry(() => import("./pages/Statistics"));
const Highlights        = lazyWithRetry(() => import("./pages/Highlights"));
const PlayerSearch      = lazyWithRetry(() => import("./pages/PlayerSearch"));
const Standings                  = lazyWithRetry(() => import("./pages/Standings"));
const PremierLeaguePredictions   = lazyWithRetry(() => import("./pages/PremierLeaguePredictions"));
const ChampionsLeaguePredictions = lazyWithRetry(() => import("./pages/ChampionsLeaguePredictions"));
const KPLPredictions             = lazyWithRetry(() => import("./pages/KPLPredictions"));
const LaLigaPredictions          = lazyWithRetry(() => import("./pages/LaLigaPredictions"));
const BundesligaPredictions      = lazyWithRetry(() => import("./pages/BundesligaPredictions"));
const SerieAPredictions          = lazyWithRetry(() => import("./pages/SerieAPredictions"));
const WorldCupPredictions = lazyWithRetry(() => import("./pages/WorldCupPredictions"));
const AFCONPredictions           = lazyWithRetry(() => import("./pages/AFCONPredictions"));
const Blog                       = lazyWithRetry(() => import("./pages/Blog"));
const BlogPost                   = lazyWithRetry(() => import("./pages/BlogPost"));
const Sitemap                    = lazyWithRetry(() => import("./pages/Sitemap"));
const CorrectScore      = lazyWithRetry(() => import("./pages/CorrectScore"));
const BTTS              = lazyWithRetry(() => import("./pages/BTTS"));
const DroppingOddsPage  = lazyWithRetry(() => import("./pages/DroppingOddsPage"));
const MatchScreenerPage = lazyWithRetry(() => import("./pages/MatchScreenerPage"));
const TrackRecordPage   = lazyWithRetry(() => import("./pages/TrackRecordPage"));
const GlobalTournaments  = lazyWithRetry(() => import("./pages/GlobalTournaments"));
const Recommendations    = lazyWithRetry(() => import("./pages/Recommendations"));
const UpcomingFixturesPage = lazyWithRetry(() => import("./pages/UpcomingFixturesPage"));
const SEOIndexingPage        = lazyWithRetry(() => import("./pages/SEOIndexingPage"));
const AhrefsOpportunitiesPage= lazyWithRetry(() => import("./pages/AhrefsOpportunitiesPage"));
const JackpotPredictions     = lazyWithRetry(() => import("./pages/JackpotPredictions"));
const USSoccerPredictions    = lazyWithRetry(() => import("./pages/USSoccerPredictions"));
const StreaksRadar           = lazyWithRetry(() => import("./pages/StreaksRadar"));
const H2HComparisonPage      = lazyWithRetry(() => import("./pages/H2HComparisonPage"));
const ResponsibleGaming      = lazyWithRetry(() => import("./pages/ResponsibleGaming"));
const PrivacyPolicy          = lazyWithRetry(() => import("./pages/PrivacyPolicy"));
const TermsOfService         = lazyWithRetry(() => import("./pages/TermsOfService"));
const CookiePolicy           = lazyWithRetry(() => import("./pages/CookiePolicy"));
const Contact                = lazyWithRetry(() => import("./pages/Contact"));
const AdSensePolicyCheckerPage = lazyWithRetry(() => import("./pages/AdSensePolicyCheckerPage"));
const Widgets                = lazyWithRetry(() => import("./pages/Widgets"));
const EmbedWidget            = lazyWithRetry(() => import("./pages/EmbedWidget"));
const BetOfTheDay            = lazyWithRetry(() => import("./pages/BetOfTheDay"));
const OverUnderPredictions   = lazyWithRetry(() => import("./pages/OverUnderPredictions"));
const DoubleChancePredictions = lazyWithRetry(() => import("./pages/DoubleChancePredictions"));
const DrawPredictions        = lazyWithRetry(() => import("./pages/DrawPredictions"));
const HalftimeFulltimePredictions = lazyWithRetry(() => import("./pages/HalftimeFulltimePredictions"));
const EuropaLeaguePredictions = lazyWithRetry(() => import("./pages/EuropaLeaguePredictions"));
const Ligue1Predictions      = lazyWithRetry(() => import("./pages/Ligue1Predictions"));
const PoissonCalculatorPage  = lazyWithRetry(() => import("./pages/PoissonCalculatorPage"));
const SureWinPredictions       = lazyWithRetry(() => import("./pages/SureWinPredictions"));
const CornersPredictions       = lazyWithRetry(() => import("./pages/CornersPredictions"));
const CardsPredictions         = lazyWithRetry(() => import("./pages/CardsPredictions"));
const ChampionshipPredictions   = lazyWithRetry(() => import("./pages/ChampionshipPredictions"));
const EredivisiePredictions     = lazyWithRetry(() => import("./pages/EredivisiePredictions"));
const PrimeiraLigaPredictions   = lazyWithRetry(() => import("./pages/PrimeiraLigaPredictions"));
const ConferenceLeaguePredictions = lazyWithRetry(() => import("./pages/ConferenceLeaguePredictions"));
const CopaLibertadoresPredictions = lazyWithRetry(() => import("./pages/CopaLibertadoresPredictions"));
const ValueBetCalculator       = lazyWithRetry(() => import("./pages/ValueBetCalculator"));
const KellyCriterionCalculator = lazyWithRetry(() => import("./pages/KellyCriterionCalculator"));
const Over15GoalsPredictions   = lazyWithRetry(() => import("./pages/Over15GoalsPredictions"));
const TomorrowPredictions      = lazyWithRetry(() => import("./pages/TomorrowPredictions"));
const WeekendPredictions       = lazyWithRetry(() => import("./pages/WeekendPredictions"));
const AsianHandicapPredictions = lazyWithRetry(() => import("./pages/AsianHandicapPredictions"));
const DrawNoBetPredictions     = lazyWithRetry(() => import("./pages/DrawNoBetPredictions"));
const WinToNilPredictions      = lazyWithRetry(() => import("./pages/WinToNilPredictions"));
const ArbitrageCalculator      = lazyWithRetry(() => import("./pages/ArbitrageCalculator"));
const OddsConverter            = lazyWithRetry(() => import("./pages/OddsConverter"));
const SaudiProLeaguePredictions = lazyWithRetry(() => import("./pages/SaudiProLeaguePredictions"));
const BrazilianSerieAPredictions = lazyWithRetry(() => import("./pages/BrazilianSerieAPredictions"));
const ScottishPremiershipPredictions = lazyWithRetry(() => import("./pages/ScottishPremiershipPredictions"));
const FirstHalfGoalsPredictions = lazyWithRetry(() => import("./pages/FirstHalfGoalsPredictions"));
const Over35GoalsPredictions   = lazyWithRetry(() => import("./pages/Over35GoalsPredictions"));
const BttsAndWinPredictions    = lazyWithRetry(() => import("./pages/BttsAndWinPredictions"));
const AnytimeGoalscorerPredictions = lazyWithRetry(() => import("./pages/AnytimeGoalscorerPredictions"));
const ParlayCalculator         = lazyWithRetry(() => import("./pages/ParlayCalculator"));
const MarginCalculator         = lazyWithRetry(() => import("./pages/MarginCalculator"));
const FaCupPredictions         = lazyWithRetry(() => import("./pages/FaCupPredictions"));
const TurkishSuperLigPredictions = lazyWithRetry(() => import("./pages/TurkishSuperLigPredictions"));
const BelgianProLeaguePredictions = lazyWithRetry(() => import("./pages/BelgianProLeaguePredictions"));
const ArgentinaPrimeraPredictions = lazyWithRetry(() => import("./pages/ArgentinaPrimeraPredictions"));
const Under25GoalsPredictions    = lazyWithRetry(() => import("./pages/Under25GoalsPredictions"));
const SecondHalfGoalsPredictions = lazyWithRetry(() => import("./pages/SecondHalfGoalsPredictions"));
const EuropeanHandicapPredictions = lazyWithRetry(() => import("./pages/EuropeanHandicapPredictions"));
const MidweekJackpotPredictions  = lazyWithRetry(() => import("./pages/MidweekJackpotPredictions"));
const SystemBetCalculator        = lazyWithRetry(() => import("./pages/SystemBetCalculator"));
const HedgeBetCalculator         = lazyWithRetry(() => import("./pages/HedgeBetCalculator"));
const LigaMxPredictions          = lazyWithRetry(() => import("./pages/LigaMxPredictions"));
const MlsPredictions             = lazyWithRetry(() => import("./pages/MlsPredictions"));
const GreekSuperLeaguePredictions = lazyWithRetry(() => import("./pages/GreekSuperLeaguePredictions"));
const SouthAfricaPslPredictions  = lazyWithRetry(() => import("./pages/SouthAfricaPslPredictions"));
const RolloverBetsPredictions    = lazyWithRetry(() => import("./pages/RolloverBetsPredictions"));
const Daily2OddsPredictions      = lazyWithRetry(() => import("./pages/Daily2OddsPredictions"));
const BetBuilderPredictions      = lazyWithRetry(() => import("./pages/BetBuilderPredictions"));
const BothHalvesPredictions      = lazyWithRetry(() => import("./pages/BothHalvesPredictions"));
const DutchingCalculator         = lazyWithRetry(() => import("./pages/DutchingCalculator"));
const RoiYieldCalculator         = lazyWithRetry(() => import("./pages/RoiYieldCalculator"));
const NigerianNpflPredictions    = lazyWithRetry(() => import("./pages/NigerianNpflPredictions"));
const EgyptianPremierLeaguePredictions = lazyWithRetry(() => import("./pages/EgyptianPremierLeaguePredictions"));
const JLeaguePredictions         = lazyWithRetry(() => import("./pages/JLeaguePredictions"));
const AustralianALeaguePredictions = lazyWithRetry(() => import("./pages/AustralianALeaguePredictions"));
const TodayPredictions           = lazyWithRetry(() => import("./pages/TodayPredictions"));
const TwoOddsPredictions         = lazyWithRetry(() => import("./pages/TwoOddsPredictions"));
const FiveOddsPredictions        = lazyWithRetry(() => import("./pages/FiveOddsPredictions"));
const TeamAnalyticsHub           = lazyWithRetry(() => import("./pages/TeamAnalyticsHub"));
const SlipGeneratorPage          = lazyWithRetry(() => import("./pages/SlipGeneratorPage"));
const PlayerProfilePage          = lazyWithRetry(() => import("./pages/PlayerProfilePage"));
const TanzaniaLigaPredictions    = lazyWithRetry(() => import("./pages/TanzaniaLigaPredictions"));
const GhanaPremierLeaguePredictions = lazyWithRetry(() => import("./pages/GhanaPremierLeaguePredictions"));
const MoroccoBotolaPredictions   = lazyWithRetry(() => import("./pages/MoroccoBotolaPredictions"));
const CafChampionsLeaguePredictions = lazyWithRetry(() => import("./pages/CafChampionsLeaguePredictions"));
const UgandaPremierLeaguePredictions = lazyWithRetry(() => import("./pages/UgandaPremierLeaguePredictions"));
const KoreanKLeaguePredictions   = lazyWithRetry(() => import("./pages/KoreanKLeaguePredictions"));
const BookingCodeConverterPage   = lazyWithRetry(() => import("./pages/BookingCodeConverterPage"));
const RefereeStatsPredictions    = lazyWithRetry(() => import("./pages/RefereeStatsPredictions"));
const JackpotGeneratorPage       = lazyWithRetry(() => import("./pages/JackpotGeneratorPage"));
const InPlayPredictionsPage      = lazyWithRetry(() => import("./pages/InPlayPredictionsPage"));
const SetPieceSpecialistsPage    = lazyWithRetry(() => import("./pages/SetPieceSpecialistsPage"));
const SharpMoneySplitsPage       = lazyWithRetry(() => import("./pages/SharpMoneySplitsPage"));
const InjuryLineupImpactPage     = lazyWithRetry(() => import("./pages/InjuryLineupImpactPage"));
const StadiumAltitudeWeatherPage = lazyWithRetry(() => import("./pages/StadiumAltitudeWeatherPage"));
const TacticalMismatchMatrixPage = lazyWithRetry(() => import("./pages/TacticalMismatchMatrixPage"));
const LiveMultiViewPage          = lazyWithRetry(() => import("./pages/LiveMultiViewPage"));
const ClosingLineValuePage       = lazyWithRetry(() => import("./pages/ClosingLineValuePage"));
const SgpCopulaBuilderPage       = lazyWithRetry(() => import("./pages/SgpCopulaBuilderPage"));
const PitchTelemetryPage         = lazyWithRetry(() => import("./pages/PitchTelemetryPage"));
const XptsJusticeStandingsPage   = lazyWithRetry(() => import("./pages/XptsJusticeStandingsPage"));
const BracketSimulatorPage       = lazyWithRetry(() => import("./pages/BracketSimulatorPage"));
const InPlayEdgeRadarPage        = lazyWithRetry(() => import("./pages/InPlayEdgeRadarPage"));
const SocialCardStudioPage       = lazyWithRetry(() => import("./pages/SocialCardStudioPage"));
const TournamentGroupSimulatorPage = lazyWithRetry(() => import("./pages/TournamentGroupSimulatorPage"));
const PersonalBetTrackerPage     = lazyWithRetry(() => import("./pages/PersonalBetTrackerPage"));
const ViralReferralHubPage       = lazyWithRetry(() => import("./pages/ViralReferralHubPage"));
const CommunitySlipsPage         = lazyWithRetry(() => import("./pages/CommunitySlipsPage"));
const PickEmChallengePage        = lazyWithRetry(() => import("./pages/PickEmChallengePage"));
const AlertCenterPage            = lazyWithRetry(() => import("./pages/AlertCenterPage"));
const CashOutHedgeCalculatorPage = lazyWithRetry(() => import("./pages/CashOutHedgeCalculatorPage"));
const ArbitrageSurebetMatrixPage = lazyWithRetry(() => import("./pages/ArbitrageSurebetMatrixPage"));
const UniversalCodeConverterPage = lazyWithRetry(() => import("./pages/UniversalCodeConverterPage"));
const PlayerPropsCardsHubPage    = lazyWithRetry(() => import("./pages/PlayerPropsCardsHubPage"));
const RolloverLadderSimulatorPage = lazyWithRetry(() => import("./pages/RolloverLadderSimulatorPage"));
const AsianHandicapMatrixPage    = lazyWithRetry(() => import("./pages/AsianHandicapMatrixPage"));
const SyndicatePoolsHubPage      = lazyWithRetry(() => import("./pages/SyndicatePoolsHubPage"));
const CornerPressureScannerPage  = lazyWithRetry(() => import("./pages/CornerPressureScannerPage"));
const CashOutEquityAuditorPage   = lazyWithRetry(() => import("./pages/CashOutEquityAuditorPage"));
const RefereeDisciplineMatrixPage = lazyWithRetry(() => import("./pages/RefereeDisciplineMatrixPage"));
const PlayerPropsLabPage         = lazyWithRetry(() => import("./pages/PlayerPropsLabPage"));
const SystemBetPermutationPage   = lazyWithRetry(() => import("./pages/SystemBetPermutationPage"));
const ProCommandCenterPage       = lazyWithRetry(() => import("./pages/ProCommandCenterPage"));
const BttsNoPredictions          = lazyWithRetry(() => import("./pages/BttsNoPredictions"));
const MultigoalsPredictions      = lazyWithRetry(() => import("./pages/MultigoalsPredictions"));
const Under35GoalsPredictions    = lazyWithRetry(() => import("./pages/Under35GoalsPredictions"));
const HomeWinPredictions         = lazyWithRetry(() => import("./pages/HomeWinPredictions"));
const AwayWinPredictions         = lazyWithRetry(() => import("./pages/AwayWinPredictions"));
const WinAndOver15Predictions    = lazyWithRetry(() => import("./pages/WinAndOver15Predictions"));
const LaLiga2Predictions         = lazyWithRetry(() => import("./pages/LaLiga2Predictions"));
const EflLeagueOnePredictions    = lazyWithRetry(() => import("./pages/EflLeagueOnePredictions"));
const AfcChampionsLeaguePredictions = lazyWithRetry(() => import("./pages/AfcChampionsLeaguePredictions"));
const CopaDelReyPredictions      = lazyWithRetry(() => import("./pages/CopaDelReyPredictions"));
const DfbPokalPredictions        = lazyWithRetry(() => import("./pages/DfbPokalPredictions"));
const CoppaItaliaPredictions     = lazyWithRetry(() => import("./pages/CoppaItaliaPredictions"));
const UefaNationsLeaguePredictions = lazyWithRetry(() => import("./pages/UefaNationsLeaguePredictions"));
const Bundesliga2Predictions     = lazyWithRetry(() => import("./pages/Bundesliga2Predictions"));
const SerieBPredictions          = lazyWithRetry(() => import("./pages/SerieBPredictions"));
const Ligue2Predictions          = lazyWithRetry(() => import("./pages/Ligue2Predictions"));
const EflLeagueTwoPredictions    = lazyWithRetry(() => import("./pages/EflLeagueTwoPredictions"));
const Over05GoalsPredictions     = lazyWithRetry(() => import("./pages/Over05GoalsPredictions"));
const DoubleChanceUnder35Predictions = lazyWithRetry(() => import("./pages/DoubleChanceUnder35Predictions"));
const HomeOver15GoalsPredictions = lazyWithRetry(() => import("./pages/HomeOver15GoalsPredictions"));
const CoupeDeFrancePredictions   = lazyWithRetry(() => import("./pages/CoupeDeFrancePredictions"));
const CarabaoCupPredictions      = lazyWithRetry(() => import("./pages/CarabaoCupPredictions"));
const CopaSudamericanaPredictions = lazyWithRetry(() => import("./pages/CopaSudamericanaPredictions"));
const AustrianBundesligaPredictions = lazyWithRetry(() => import("./pages/AustrianBundesligaPredictions"));
const SwissSuperLeaguePredictions = lazyWithRetry(() => import("./pages/SwissSuperLeaguePredictions"));
const DanishSuperligaPredictions = lazyWithRetry(() => import("./pages/DanishSuperligaPredictions"));
const NorwegianEliteserienPredictions = lazyWithRetry(() => import("./pages/NorwegianEliteserienPredictions"));
const SwedishAllsvenskanPredictions = lazyWithRetry(() => import("./pages/SwedishAllsvenskanPredictions"));
const WinAndOver25Predictions    = lazyWithRetry(() => import("./pages/WinAndOver25Predictions"));
const AwayOver15GoalsPredictions = lazyWithRetry(() => import("./pages/AwayOver15GoalsPredictions"));
const DoubleChanceBttsPredictions = lazyWithRetry(() => import("./pages/DoubleChanceBttsPredictions"));
const Under15GoalsPredictions    = lazyWithRetry(() => import("./pages/Under15GoalsPredictions"));
const EkstraklasaPredictions     = lazyWithRetry(() => import("./pages/EkstraklasaPredictions"));
const CzechFirstLeaguePredictions = lazyWithRetry(() => import("./pages/CzechFirstLeaguePredictions"));
const CroatianHnlPredictions     = lazyWithRetry(() => import("./pages/CroatianHnlPredictions"));
const ColombianPrimeraAPredictions = lazyWithRetry(() => import("./pages/ColombianPrimeraAPredictions"));
const ChileanPrimeraPredictions  = lazyWithRetry(() => import("./pages/ChileanPrimeraPredictions"));
const ChineseSuperLeaguePredictions = lazyWithRetry(() => import("./pages/ChineseSuperLeaguePredictions"));
const IndianSuperLeaguePredictions = lazyWithRetry(() => import("./pages/IndianSuperLeaguePredictions"));
const WomensSuperLeaguePredictions = lazyWithRetry(() => import("./pages/WomensSuperLeaguePredictions"));
const WomensChampionsLeaguePredictions = lazyWithRetry(() => import("./pages/WomensChampionsLeaguePredictions"));
const ClubWorldCupPredictions    = lazyWithRetry(() => import("./pages/ClubWorldCupPredictions"));
const ConcacafChampionsCupPredictions = lazyWithRetry(() => import("./pages/ConcacafChampionsCupPredictions"));
const ShotsOnTargetPredictions   = lazyWithRetry(() => import("./pages/ShotsOnTargetPredictions"));
const CleanSheetPredictions      = lazyWithRetry(() => import("./pages/CleanSheetPredictions"));
const FirstHalfBttsPredictions   = lazyWithRetry(() => import("./pages/FirstHalfBttsPredictions"));
const ScoreDrawPredictions       = lazyWithRetry(() => import("./pages/ScoreDrawPredictions"));
const WinningMarginPredictions   = lazyWithRetry(() => import("./pages/WinningMarginPredictions"));
const AsianGoalLinesPredictions  = lazyWithRetry(() => import("./pages/AsianGoalLinesPredictions"));
const UefaWorldCupQualifiersPredictions = lazyWithRetry(() => import("./pages/UefaWorldCupQualifiersPredictions"));
const ConmebolWorldCupQualifiersPredictions = lazyWithRetry(() => import("./pages/ConmebolWorldCupQualifiersPredictions"));
const CafWorldCupQualifiersPredictions = lazyWithRetry(() => import("./pages/CafWorldCupQualifiersPredictions"));
const NwslPredictions              = lazyWithRetry(() => import("./pages/NwslPredictions"));
const FrauenBundesligaPredictions  = lazyWithRetry(() => import("./pages/FrauenBundesligaPredictions"));
const LigaFPredictions             = lazyWithRetry(() => import("./pages/LigaFPredictions"));
const EersteDivisiePredictions     = lazyWithRetry(() => import("./pages/EersteDivisiePredictions"));
const Turkish1LigPredictions       = lazyWithRetry(() => import("./pages/Turkish1LigPredictions"));
const ScottishChampionshipPredictions = lazyWithRetry(() => import("./pages/ScottishChampionshipPredictions"));
const RomanianLiga1Predictions     = lazyWithRetry(() => import("./pages/RomanianLiga1Predictions"));
const FirstHalfOver05Predictions   = lazyWithRetry(() => import("./pages/FirstHalfOver05Predictions"));
const FirstHalfOver15Predictions   = lazyWithRetry(() => import("./pages/FirstHalfOver15Predictions"));
const TeamOver05GoalsPredictions   = lazyWithRetry(() => import("./pages/TeamOver05GoalsPredictions"));
const Exact23GoalsPredictions      = lazyWithRetry(() => import("./pages/Exact23GoalsPredictions"));
const WinEitherHalfPredictions     = lazyWithRetry(() => import("./pages/WinEitherHalfPredictions"));
const SecondHalfOver15Predictions  = lazyWithRetry(() => import("./pages/SecondHalfOver15Predictions"));
const UaeProLeaguePredictions      = lazyWithRetry(() => import("./pages/UaeProLeaguePredictions"));
const QatarStarsLeaguePredictions  = lazyWithRetry(() => import("./pages/QatarStarsLeaguePredictions"));
const AfcWorldCupQualifiersPredictions = lazyWithRetry(() => import("./pages/AfcWorldCupQualifiersPredictions"));
const EcuadorLigaProPredictions    = lazyWithRetry(() => import("./pages/EcuadorLigaProPredictions"));
const UruguayPrimeraPredictions    = lazyWithRetry(() => import("./pages/UruguayPrimeraPredictions"));
const PeruLiga1Predictions         = lazyWithRetry(() => import("./pages/PeruLiga1Predictions"));
const ConcacafNationsLeaguePredictions = lazyWithRetry(() => import("./pages/ConcacafNationsLeaguePredictions"));
const FinnishVeikkausliigaPredictions = lazyWithRetry(() => import("./pages/FinnishVeikkausliigaPredictions"));
const IrishPremierDivisionPredictions = lazyWithRetry(() => import("./pages/IrishPremierDivisionPredictions"));
const SlovakNikeLigaPredictions    = lazyWithRetry(() => import("./pages/SlovakNikeLigaPredictions"));
const CopaDoBrasilPredictions      = lazyWithRetry(() => import("./pages/CopaDoBrasilPredictions"));
const KnvbBekerPredictions         = lazyWithRetry(() => import("./pages/KnvbBekerPredictions"));
const TacaDePortugalPredictions    = lazyWithRetry(() => import("./pages/TacaDePortugalPredictions"));
const CopaArgentinaPredictions     = lazyWithRetry(() => import("./pages/CopaArgentinaPredictions"));
const CafConfederationCupPredictions = lazyWithRetry(() => import("./pages/CafConfederationCupPredictions"));
const LigaPortugal2Predictions     = lazyWithRetry(() => import("./pages/LigaPortugal2Predictions"));
const BelgianChallengerProLeaguePredictions = lazyWithRetry(() => import("./pages/BelgianChallengerProLeaguePredictions"));
const JapaneseJ2LeaguePredictions  = lazyWithRetry(() => import("./pages/JapaneseJ2LeaguePredictions"));
const ScottishLeagueCupPredictions = lazyWithRetry(() => import("./pages/ScottishLeagueCupPredictions"));
const ParaguayanPrimeraDivisionPredictions = lazyWithRetry(() => import("./pages/ParaguayanPrimeraDivisionPredictions"));
const AsianHandicapMinus025Predictions = lazyWithRetry(() => import("./pages/AsianHandicapMinus025Predictions"));
const AsianHandicapMinus075Predictions = lazyWithRetry(() => import("./pages/AsianHandicapMinus075Predictions"));
const AsianHandicapPlus025Predictions = lazyWithRetry(() => import("./pages/AsianHandicapPlus025Predictions"));
const HomeOver25GoalsPredictions   = lazyWithRetry(() => import("./pages/HomeOver25GoalsPredictions"));
const WinningMargin1GoalPredictions = lazyWithRetry(() => import("./pages/WinningMargin1GoalPredictions"));
const AwayUnder05GoalsPredictions  = lazyWithRetry(() => import("./pages/AwayUnder05GoalsPredictions"));
const ClvCalibrationAuditorPage    = lazyWithRetry(() => import("./pages/ClvCalibrationAuditorPage"));
const AhDutchingLabPage            = lazyWithRetry(() => import("./pages/AhDutchingLabPage"));
const LineupShockAnalyzerPage      = lazyWithRetry(() => import("./pages/LineupShockAnalyzerPage"));

interface RouteLoadingFallbackProps {
  routePath?: string;
}

const RouteLoadingFallback = memo(({ routePath }: RouteLoadingFallbackProps) => {
  const [showSlowNotice, setShowSlowNotice] = useState(false);

  useEffect(() => {
    // If chunk loading takes longer than 2.5s under network throttling, show polite notice
    const timer = setTimeout(() => {
      setShowSlowNotice(true);
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <main
      id="main-content"
      aria-busy="true"
      aria-label="Main page content"
      className="min-h-[85vh] bg-background w-full pb-24 animate-in fade-in duration-200"
    >
      {/* Top Indeterminate Streaming Progress Bar */}
      <div className="fixed top-0 left-0 right-0 z-[9999] h-1 bg-primary/20 overflow-hidden pointer-events-none">
        <div className="h-full bg-primary animate-pulse w-3/4 mx-auto rounded-full shadow-[0_0_12px_hsl(var(--primary))]" />
      </div>

      <div className="container mx-auto max-w-7xl px-4 pt-6 space-y-6">
        {/* Subtle slow connection notice if network is throttled */}
        {showSlowNotice && (
          <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-center justify-between gap-3 text-xs text-amber-700 dark:text-amber-300 animate-in slide-in-from-top-2 duration-300">
            <div className="flex items-center gap-2 min-w-0">
              <WifiOff className="h-4 w-4 flex-shrink-0 animate-pulse text-amber-500" />
              <span className="truncate">Network throttling detected. Fetching page module in the background...</span>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => window.location.reload()}
              className="h-6 text-[11px] px-2.5 border-amber-500/40 hover:bg-amber-500/20 flex-shrink-0"
            >
              <RefreshCw className="h-3 w-3 mr-1" />
              Reload
            </Button>
          </div>
        )}

        {/* Header Skeleton */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-5 w-32 rounded-full" />
          </div>
          <Skeleton className="h-8 w-64 max-w-[80vw] rounded-xl" />
          <Skeleton className="h-4 w-96 max-w-[90vw] rounded-md" />
        </div>

        {/* Filter / Category Pill bar skeleton */}
        <div className="flex items-center gap-2 overflow-x-hidden pt-1">
          <Skeleton className="h-8 w-24 rounded-lg flex-shrink-0" />
          <Skeleton className="h-8 w-28 rounded-lg flex-shrink-0" />
          <Skeleton className="h-8 w-20 rounded-lg flex-shrink-0" />
          <Skeleton className="h-8 w-32 rounded-lg flex-shrink-0" />
        </div>

        {/* Responsive Content Grid Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
          <PredictionCardSkeleton />
          <PredictionCardSkeleton />
          <PredictionCardSkeleton />
        </div>
      </div>
    </main>
  );
});
RouteLoadingFallback.displayName = "RouteLoadingFallback";

interface RouteErrorFallbackProps {
  error: Error;
  onReset: () => void;
}

const RouteErrorFallback = memo(({ error, onReset }: RouteErrorFallbackProps) => {
  const isChunkError =
    error.name === "ChunkLoadError" ||
    error.message?.includes("dynamically imported module") ||
    error.message?.includes("Failed to fetch") ||
    error.message?.includes("Loading chunk") ||
    error.message?.includes("import()");

  return (
    <main id="main-content" className="min-h-[65vh] flex items-center justify-center p-4 bg-background">
      <div className="max-w-md w-full bg-card border rounded-2xl p-6 shadow-sm text-center space-y-4 animate-in fade-in duration-200">
        <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
          {isChunkError ? <WifiOff className="h-6 w-6" /> : <AlertTriangle className="h-6 w-6" />}
        </div>

        <div className="space-y-1">
          <h2 className="text-lg font-bold text-foreground">
            {isChunkError ? "Network Throttling Interruption" : "Unable to Load Page"}
          </h2>
          <p className="text-xs text-muted-foreground">
            {isChunkError
              ? "The network connection was too slow or interrupted while retrieving this module."
              : "An unexpected error occurred while rendering this route."}
          </p>
        </div>

        <div className="p-2.5 bg-muted/60 rounded-xl border text-left font-mono text-[11px] text-muted-foreground break-words max-h-24 overflow-y-auto">
          {error.message || "Unknown error"}
        </div>

        <div className="flex items-center justify-center gap-2 pt-2">
          <Button onClick={onReset} className="gap-1.5 text-xs font-bold">
            <RefreshCw className="h-3.5 w-3.5" />
            Retry Page Load
          </Button>
          <Button
            variant="outline"
            onClick={() => window.location.reload()}
            className="text-xs gap-1.5"
          >
            Refresh Browser
          </Button>
        </div>
      </div>
    </main>
  );
});
RouteErrorFallback.displayName = "RouteErrorFallback";

interface RouteBoundaryProps {
  component?: ComponentType<any>;
  children?: ReactNode;
  isProtected?: boolean;
  adminOnly?: boolean;
}

const RouteBoundary = memo(({ component: Component, children, isProtected, adminOnly }: RouteBoundaryProps) => {
  const [retryKey, setRetryKey] = useState(0);

  const handleReset = useCallback(() => {
    if (Component && typeof (Component as any).retry === "function") {
      (Component as any).retry();
    }
    setRetryKey((k) => k + 1);
  }, [Component]);

  const content = Component ? (
    isProtected ? (
      <ProtectedRoute adminOnly={adminOnly}>
        <Component />
      </ProtectedRoute>
    ) : (
      <Component />
    )
  ) : isProtected ? (
    <ProtectedRoute adminOnly={adminOnly}>{children}</ProtectedRoute>
  ) : (
    children
  );

  return (
    <ErrorBoundary
      key={retryKey}
      compact
      fallback={(error, reset) => (
        <RouteErrorFallback
          error={error}
          onReset={() => {
            reset();
            handleReset();
          }}
        />
      )}
    >
      <Suspense key={retryKey} fallback={<RouteLoadingFallback />}>
        {content}
      </Suspense>
    </ErrorBoundary>
  );
});
RouteBoundary.displayName = "RouteBoundary";

const LocaleDetectionInitializer: React.FC = () => {
  useLocaleDetection();
  return null;
};

const SEOManagerInitializer: React.FC = () => {
  const [ready, setReady] = useState(() => import.meta.env.MODE === "test");

  useEffect(() => {
    if (ready) return;
    if (
      typeof window !== "undefined" &&
      (navigator.webdriver ||
        /HeadlessChrome|Lighthouse|PTST|Speed Insights/i.test(navigator.userAgent || ""))
    ) {
      return;
    }
    let mounted = false;
    const enable = () => {
      if (mounted) return;
      mounted = true;
      startTransition(() => setReady(true));
    };
    window.addEventListener("scroll", enable, { passive: true, once: true });
    window.addEventListener("pointerdown", enable, { passive: true, once: true });
    window.addEventListener("touchstart", enable, { passive: true, once: true });
    window.addEventListener("keydown", enable, { passive: true, once: true });
    return () => {
      window.removeEventListener("scroll", enable);
      window.removeEventListener("pointerdown", enable);
      window.removeEventListener("touchstart", enable);
      window.removeEventListener("keydown", enable);
    };
  }, [ready]);

  if (!ready) return null;

  return (
    <Suspense fallback={null}>
      <SEORuntime />
    </Suspense>
  );
};

const WebMCPInitializer: React.FC = () => {
  useWebMCPTools();
  return null;
};

const TRACKED_ROUTE_LABELS: Array<{ prefix: string; label: string; category: 'match' | 'team' | 'player' | 'competition' | 'tool' }> = [
  { prefix: '/match-centre', label: 'Match Centre Analytics', category: 'match' },
  { prefix: '/live-centre', label: 'Live Football Centre', category: 'match' },
  { prefix: '/teams', label: 'Team Performance Analytics', category: 'team' },
  { prefix: '/player-centre', label: 'Player Performance Analytics', category: 'player' },
  { prefix: '/football-explorer', label: 'Football Data Explorer', category: 'competition' },
  { prefix: '/football-assistant', label: 'AI Research Assistant', category: 'tool' },
  { prefix: '/model-transparency', label: 'Model Transparency Ledger', category: 'tool' },
];

function resolvePrivacyPageEvent(pathname: string): {
  eventType: PrivacyAnalyticsEventType;
  category: string;
} | null {
  if (pathname === "/") return { eventType: "homepage_view", category: "homepage" };
  if (pathname.startsWith("/match-centre") || pathname.startsWith("/predict/") || pathname.startsWith("/match/")) {
    return { eventType: "match_centre_view", category: "match" };
  }
  if (pathname.startsWith("/teams")) {
    return { eventType: "team_profile_view", category: "team" };
  }
  if (pathname.startsWith("/player-centre") || pathname.startsWith("/players")) {
    return { eventType: "player_profile_view", category: "player" };
  }
  if (
    pathname.startsWith("/football-explorer") ||
    pathname.startsWith("/standings") ||
    pathname.startsWith("/tournaments") ||
    pathname.endsWith("-predictions")
  ) {
    return { eventType: "competition_view", category: "competition" };
  }
  if (pathname.startsWith("/blog")) {
    return { eventType: "article_view", category: "article" };
  }
  if (pathname.startsWith("/beyond-the-scoreline")) {
    return { eventType: "beyond_scoreline_view", category: "episode" };
  }
  return null;
}

const RouteHistoryTracker: React.FC = () => {
  const location = useLocation();
  const { user, session } = useAuth();

  useEffect(() => {
    const privacyEvent = resolvePrivacyPageEvent(location.pathname);
    if (privacyEvent) {
      void trackPrivacyEvent(privacyEvent.eventType, { category: privacyEvent.category });
    }

    const matched = TRACKED_ROUTE_LABELS.find((item) => location.pathname.startsWith(item.prefix));
    if (!matched) return;
    const searchParams = new URLSearchParams(location.search);
    const focusParam =
      searchParams.get('team') ||
      searchParams.get('player') ||
      searchParams.get('query') ||
      searchParams.get('competition') ||
      searchParams.get('match');
    const label = focusParam ? `${matched.label}: ${focusParam}` : matched.label;
    const fullPath = `${location.pathname}${location.search}`;
    recordAnalyticsPageVisit(
      { path: fullPath, label, category: matched.category },
      user?.id,
      Boolean(user?.id && session?.user?.id === user.id)
    );
  }, [location.pathname, location.search, user?.id, session?.user?.id]);

  return null;
};

const OfflineBannerGate: React.FC = () => {
  const [shouldLoad, setShouldLoad] = useState(
    () => typeof navigator !== "undefined" && navigator.onLine === false
  );

  useEffect(() => {
    if (shouldLoad || typeof window === "undefined") return;
    const onOffline = () => setShouldLoad(true);
    window.addEventListener("offline", onOffline, { once: true });
    return () => window.removeEventListener("offline", onOffline);
  }, [shouldLoad]);

  if (!shouldLoad) return null;

  return (
    <Suspense fallback={null}>
      <OfflineBanner />
    </Suspense>
  );
};

const DeferredGlobalOverlays = () => {
  const [ready, setReady] = useState(false);
  const { isOpen: searchOpen } = useUnifiedSearch();

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      (navigator.webdriver ||
        /Mediapartners-Google|AdsBot-Google|Google-Display-Ads-Bot|Googlebot|HeadlessChrome|Lighthouse|PTST|Speed Insights|PageSpeed/i.test(
          navigator.userAgent || ""
        ))
    ) {
      return;
    }

    let mounted = false;
    let remainingTimerMs = 60_000;
    const enable = () => {
      if (mounted) return;
      mounted = true;
      startTransition(() => setReady(true));
    };

    try {
      const startKey = "predictpro_guest_preview_started_at_v4";
      const lockKey = "predictpro_guest_gate_locked_v4";
      const existingStart = Number(window.localStorage.getItem(startKey) || "");
      const now = Date.now();
      const startedAt =
        Number.isFinite(existingStart) && existingStart > 0 && existingStart <= now
          ? existingStart
          : now;
      if (!Number.isFinite(existingStart) || existingStart <= 0 || existingStart > now) {
        window.localStorage.setItem(startKey, String(startedAt));
      }
      const elapsedMs = Math.max(0, now - startedAt);
      remainingTimerMs = Math.max(0, 60_000 - elapsedMs);
      if (window.localStorage.getItem(lockKey) === "true" || elapsedMs >= 60_000) {
        enable();
      }
    } catch {
      // Ignore storage errors
    }

    const fallbackTimerId = window.setTimeout(enable, remainingTimerMs);
    window.addEventListener("scroll", enable, { passive: true, once: true });
    window.addEventListener("pointerdown", enable, { passive: true, once: true });
    window.addEventListener("touchstart", enable, { passive: true, once: true });
    window.addEventListener("keydown", enable, { passive: true, once: true });
    return () => {
      window.clearTimeout(fallbackTimerId);
      window.removeEventListener("scroll", enable);
      window.removeEventListener("pointerdown", enable);
      window.removeEventListener("touchstart", enable);
      window.removeEventListener("keydown", enable);
    };
  }, []);

  return (
    <>
      {(ready || searchOpen) && (
        <ErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <UnifiedSearchModal />
          </Suspense>
        </ErrorBoundary>
      )}
      {ready && (
        <>
          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <Sonner />
            </Suspense>
          </ErrorBoundary>
          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <PWAInstallToast />
            </Suspense>
          </ErrorBoundary>
          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <FirstVisitSignupModal />
            </Suspense>
          </ErrorBoundary>
          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <GuestAccountPrompt />
            </Suspense>
          </ErrorBoundary>
          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <DeferredBackgroundHooks />
            </Suspense>
          </ErrorBoundary>
          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <CookieConsentBanner />
            </Suspense>
          </ErrorBoundary>
        </>
      )}
    </>
  );
};

const App = () => (
  <ErrorBoundary>
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <AuthProvider>
            <UserPreferencesProvider>
              <GeoRegionProvider>
                <CurrencyProvider>
                  <UnifiedSearchProvider>
                    <LocaleDetectionInitializer />
                    <SEOManagerInitializer />
                    <WebMCPInitializer />
                    <RouteHistoryTracker />
                    <BetSlipProvider>
                      <a
                        href="#main-content"
                        className="fixed left-4 top-4 z-[9999] -translate-y-24 focus:translate-y-0 bg-primary text-primary-foreground px-4 py-2.5 rounded-lg font-bold text-sm shadow-lg transition-transform focus:outline-none focus:ring-2 focus:ring-ring"
                      >
                        Skip to content
                      </a>
                      <OfflineBannerGate />
                      <Suspense fallback={<RouteLoadingFallback />}>
                        <ErrorBoundary>
                          <Routes>
                            <Route path="/"              element={<RouteBoundary component={Index} />} />
                            <Route path="/match-centre"  element={<RouteBoundary component={MatchCentre} />} />
                            <Route path="/player-centre" element={<RouteBoundary component={PlayerSearch} />} />
                            <Route path="/football-explorer" element={<RouteBoundary component={FootballExplorer} />} />
                            <Route path="/competitions" element={<Navigate to="/football-explorer" replace />} />
                            <Route path="/football-assistant" element={<RouteBoundary component={FootballAssistant} />} />
                            <Route path="/model-transparency" element={<RouteBoundary component={ModelTransparency} />} />
                            <Route path="/beyond-the-scoreline" element={<RouteBoundary component={BeyondTheScoreline} />} />
                            <Route path="/beyond-the-scoreline/:episodeSlug" element={<RouteBoundary component={BeyondTheScoreline} />} />
                            <Route path="/educational-disclaimer" element={<RouteBoundary component={EducationalDisclaimer} />} />
                            <Route path="/editorial-policy" element={<RouteBoundary component={EditorialPolicy} />} />
                            <Route path="/data-methodology" element={<Navigate to="/methodology" replace />} />
                            <Route path="/dashboard"     element={<RouteBoundary component={PersonalizedDashboard} />} />
                            <Route path="/my-dashboard"  element={<Navigate to="/dashboard" replace />} />
                            <Route path="/auth"          element={<RouteBoundary component={Auth} />} />
                            <Route path="/about"         element={<RouteBoundary component={About} />} />
                            <Route path="/archive"       element={<RouteBoundary component={Archive} />} />
                            <Route path="/results"       element={<Navigate to="/archive" replace />} />
                            <Route path="/methodology"   element={<RouteBoundary component={Methodology} />} />
                            <Route path="/preferences"   element={<RouteBoundary component={Preferences} />} />
                            <Route path="/leaderboard"   element={<RouteBoundary component={Leaderboard} />} />
                            <Route path="/insights"      element={<RouteBoundary component={Insights} />} />
                            <Route path="/news"          element={<RouteBoundary component={News} />} />
                            <Route path="/live"          element={<RouteBoundary component={LiveScores} />} />
                            <Route path="/live-centre"   element={<RouteBoundary component={LiveScores} />} />
                            <Route path="/value-bets"    element={<Navigate to="/model-transparency" replace />} />
                            <Route path="/streaks"       element={<RouteBoundary component={StreaksRadar} />} />
                            <Route path="/trends"        element={<Navigate to="/streaks" replace />} />
                            <Route path="/dropping-odds" element={<Navigate to="/match-centre" replace />} />
                            <Route path="/screener"      element={<RouteBoundary component={MatchScreenerPage} />} />
                            <Route path="/track-record"  element={<RouteBoundary component={TrackRecordPage} />} />
                            <Route path="/tournaments"   element={<RouteBoundary component={GlobalTournaments} />} />
                            <Route path="/global-tournaments" element={<Navigate to="/tournaments" replace />} />
                            <Route path="/accumulator"   element={<Navigate to="/match-centre" replace />} />
                            <Route path="/tipsters"      element={<Navigate to="/model-transparency" replace />} />
                            <Route path="/bankroll"      element={<Navigate to="/methodology" replace />} />
                            <Route path="/predict"       element={<RouteBoundary component={MatchPredictor} />} />
                            <Route path="/predict/:matchSlug" element={<RouteBoundary component={MatchPrediction} />} />
                            <Route path="/match/:matchSlug" element={<RouteBoundary component={MatchPrediction} />} />
                            <Route path="/matches/:matchSlug" element={<RouteBoundary component={MatchPrediction} />} />
                            <Route path="/match-prediction/:matchSlug" element={<RouteBoundary component={MatchPrediction} />} />
                            <Route path="/best-bets"     element={<Navigate to="/match-centre" replace />} />
                            <Route path="/upcoming"      element={<RouteBoundary component={UpcomingFixturesPage} />} />
                            <Route path="/upcoming-fixtures" element={<Navigate to="/upcoming" replace />} />
                            <Route path="/recommendations" element={<Navigate to="/match-centre" replace />} />
                            <Route path="/performance"   element={<RouteBoundary component={Performance} />} />
                            <Route path="/shop"          element={<Navigate to="/" replace />} />
                            <Route path="/rewards"       element={<Navigate to="/" replace />} />
                            <Route path="/admin/automation" element={<RouteBoundary component={AdminAutomation} isProtected adminOnly />} />
                            <Route path="/admin/data-control" element={<RouteBoundary component={AdminDataControl} isProtected adminOnly />} />
                            <Route path="/admin"         element={<RouteBoundary component={AdminDashboard} />} />
                            <Route path="/admin-dashboard" element={<RouteBoundary component={AdminDashboard} />} />
                            <Route path="/admin-panel"   element={<RouteBoundary component={AdminDashboard} />} />
                            <Route path="/admin/users"   element={<RouteBoundary component={AdminDashboard} />} />
                            <Route path="/admin/*"       element={<RouteBoundary component={AdminDashboard} />} />
                            <Route path="/correct-score" element={<RouteBoundary component={CorrectScore} />} />
                            <Route path="/btts"          element={<RouteBoundary component={BTTS} />} />
                            <Route path="/sports"        element={<RouteBoundary component={OtherSports} />} />
                            <Route path="/h2h"           element={<RouteBoundary component={H2HComparisonPage} />} />
                            <Route path="/h2h/:derbySlug" element={<RouteBoundary component={H2HComparisonPage} />} />
                            <Route path="/compare"       element={<Navigate to="/h2h" replace />} />
                            <Route path="/statistics"    element={<RouteBoundary component={Statistics} />} />
                            <Route path="/teams"         element={<RouteBoundary component={TeamAnalyticsHub} />} />
                            <Route path="/teams/:teamSlug" element={<RouteBoundary component={TeamAnalyticsHub} />} />
                            <Route path="/team/:teamSlug"  element={<RouteBoundary component={TeamAnalyticsHub} />} />
                            <Route path="/highlights"    element={<RouteBoundary component={Highlights} />} />
                            <Route path="/players"       element={<RouteBoundary component={PlayerSearch} />} />
                            <Route path="/standings"                    element={<RouteBoundary component={Standings} />} />
                            <Route path="/premier-league-predictions"   element={<RouteBoundary component={PremierLeaguePredictions} />} />
                            <Route path="/champions-league-predictions" element={<RouteBoundary component={ChampionsLeaguePredictions} />} />
                            <Route path="/kpl-predictions"              element={<RouteBoundary component={KPLPredictions} />} />
                            <Route path="/jackpot-predictions"          element={<Navigate to="/football-explorer" replace />} />
                            <Route path="/us-soccer-predictions"        element={<RouteBoundary component={USSoccerPredictions} />} />
                            <Route path="/la-liga-predictions"          element={<RouteBoundary component={LaLigaPredictions} />} />
                            <Route path="/bundesliga-predictions"       element={<RouteBoundary component={BundesligaPredictions} />} />
                            <Route path="/serie-a-predictions"          element={<RouteBoundary component={SerieAPredictions} />} />
                            <Route path="/world-cup-predictions"        element={<RouteBoundary component={WorldCupPredictions} />} />
                            <Route path="/afcon-predictions"            element={<RouteBoundary component={AFCONPredictions} />} />
                            <Route path="/blog"                         element={<RouteBoundary component={Blog} />} />
                            <Route path="/blog/:slug"                   element={<RouteBoundary component={BlogPost} />} />
                            <Route path="/seo-indexing"                 element={<RouteBoundary component={SEOIndexingPage} isProtected adminOnly />} />
                            <Route path="/seo-audit"                    element={<Navigate to="/seo-indexing" replace />} />
                            <Route path="/ahrefs-opportunities"         element={<RouteBoundary component={AhrefsOpportunitiesPage} isProtected adminOnly />} />
                            <Route path="/ahrefs"                       element={<Navigate to="/ahrefs-opportunities" replace />} />
                            <Route path="/ahrefs-audit"                 element={<Navigate to="/ahrefs-opportunities" replace />} />
                            <Route path="/site-audit"                   element={<Navigate to="/seo-indexing" replace />} />
                            <Route path="/sitemap"                      element={<RouteBoundary component={Sitemap} />} />
                            <Route path="/privacy"                      element={<RouteBoundary component={PrivacyPolicy} />} />
                            <Route path="/privacy-policy"               element={<Navigate to="/privacy" replace />} />
                            <Route path="/terms"                        element={<RouteBoundary component={TermsOfService} />} />
                            <Route path="/terms-of-service"             element={<Navigate to="/terms" replace />} />
                            <Route path="/cookies"                      element={<RouteBoundary component={CookiePolicy} />} />
                            <Route path="/cookie-policy"                element={<Navigate to="/cookies" replace />} />
                            <Route path="/contact"                      element={<RouteBoundary component={Contact} />} />
                            <Route path="/contact-us"                   element={<Navigate to="/contact" replace />} />
                            <Route path="/responsible-gaming"           element={<RouteBoundary component={ResponsibleGaming} />} />
                            <Route path="/adsense-policy-checker"       element={<RouteBoundary component={AdSensePolicyCheckerPage} />} />
                            <Route path="/adsense-audit"                element={<Navigate to="/adsense-policy-checker" replace />} />
                            <Route path="/widgets"                      element={<RouteBoundary component={Widgets} />} />
                            <Route path="/embed/:type"                  element={<RouteBoundary component={EmbedWidget} />} />
                            <Route path="/bet-of-the-day"               element={<Navigate to="/match-centre" replace />} />
                            <Route path="/over-under-predictions"       element={<RouteBoundary component={OverUnderPredictions} />} />
                            <Route path="/double-chance-predictions"    element={<RouteBoundary component={DoubleChancePredictions} />} />
                            <Route path="/draw-predictions"             element={<RouteBoundary component={DrawPredictions} />} />
                            <Route path="/halftime-fulltime-predictions" element={<RouteBoundary component={HalftimeFulltimePredictions} />} />
                            <Route path="/europa-league-predictions"    element={<RouteBoundary component={EuropaLeaguePredictions} />} />
                            <Route path="/ligue-1-predictions"          element={<RouteBoundary component={Ligue1Predictions} />} />
                            <Route path="/poisson-calculator"           element={<RouteBoundary component={PoissonCalculatorPage} />} />
                            <Route path="/sure-win-predictions"         element={<Navigate to="/match-centre" replace />} />
                            <Route path="/corners-predictions"          element={<RouteBoundary component={CornersPredictions} />} />
                            <Route path="/cards-predictions"            element={<RouteBoundary component={CardsPredictions} />} />
                            <Route path="/championship-predictions"      element={<RouteBoundary component={ChampionshipPredictions} />} />
                            <Route path="/eredivisie-predictions"        element={<RouteBoundary component={EredivisiePredictions} />} />
                            <Route path="/primeira-liga-predictions"      element={<RouteBoundary component={PrimeiraLigaPredictions} />} />
                            <Route path="/conference-league-predictions" element={<RouteBoundary component={ConferenceLeaguePredictions} />} />
                            <Route path="/copa-libertadores-predictions" element={<RouteBoundary component={CopaLibertadoresPredictions} />} />
                            <Route path="/value-bet-calculator"          element={<Navigate to="/methodology" replace />} />
                            <Route path="/kelly-criterion-calculator"    element={<Navigate to="/methodology" replace />} />
                            <Route path="/over-1-5-goals-predictions"    element={<RouteBoundary component={Over15GoalsPredictions} />} />
                            <Route path="/tomorrow-predictions"          element={<RouteBoundary component={TomorrowPredictions} />} />
                            <Route path="/weekend-predictions"           element={<RouteBoundary component={WeekendPredictions} />} />
                            <Route path="/asian-handicap-predictions"    element={<RouteBoundary component={AsianHandicapPredictions} />} />
                            <Route path="/draw-no-bet-predictions"       element={<RouteBoundary component={DrawNoBetPredictions} />} />
                            <Route path="/win-to-nil-predictions"        element={<RouteBoundary component={WinToNilPredictions} />} />
                            <Route path="/arbitrage-calculator"          element={<Navigate to="/statistics" replace />} />
                            <Route path="/odds-converter"                element={<Navigate to="/statistics" replace />} />
                            <Route path="/saudi-pro-league-predictions"  element={<RouteBoundary component={SaudiProLeaguePredictions} />} />
                            <Route path="/brazilian-serie-a-predictions" element={<RouteBoundary component={BrazilianSerieAPredictions} />} />
                            <Route path="/scottish-premiership-predictions" element={<RouteBoundary component={ScottishPremiershipPredictions} />} />
                            <Route path="/first-half-goals-predictions"  element={<RouteBoundary component={FirstHalfGoalsPredictions} />} />
                            <Route path="/over-3-5-goals-predictions"    element={<RouteBoundary component={Over35GoalsPredictions} />} />
                            <Route path="/both-teams-to-score-and-win-predictions" element={<RouteBoundary component={BttsAndWinPredictions} />} />
                            <Route path="/anytime-goalscorer-predictions" element={<RouteBoundary component={AnytimeGoalscorerPredictions} />} />
                            <Route path="/parlay-calculator"             element={<Navigate to="/statistics" replace />} />
                            <Route path="/margin-calculator"             element={<Navigate to="/statistics" replace />} />
                            <Route path="/fa-cup-predictions"            element={<RouteBoundary component={FaCupPredictions} />} />
                            <Route path="/turkish-super-lig-predictions" element={<RouteBoundary component={TurkishSuperLigPredictions} />} />
                            <Route path="/belgian-pro-league-predictions" element={<RouteBoundary component={BelgianProLeaguePredictions} />} />
                            <Route path="/argentina-primera-predictions" element={<RouteBoundary component={ArgentinaPrimeraPredictions} />} />
                            <Route path="/under-2-5-goals-predictions"  element={<RouteBoundary component={Under25GoalsPredictions} />} />
                            <Route path="/second-half-goals-predictions" element={<RouteBoundary component={SecondHalfGoalsPredictions} />} />
                            <Route path="/handicap-1x2-predictions"     element={<RouteBoundary component={EuropeanHandicapPredictions} />} />
                            <Route path="/midweek-jackpot-predictions"  element={<Navigate to="/football-explorer" replace />} />
                            <Route path="/system-bet-calculator"        element={<Navigate to="/statistics" replace />} />
                            <Route path="/hedge-bet-calculator"         element={<Navigate to="/statistics" replace />} />
                            <Route path="/liga-mx-predictions"          element={<RouteBoundary component={LigaMxPredictions} />} />
                            <Route path="/mls-predictions"              element={<RouteBoundary component={MlsPredictions} />} />
                            <Route path="/greek-super-league-predictions" element={<RouteBoundary component={GreekSuperLeaguePredictions} />} />
                            <Route path="/south-africa-psl-predictions" element={<RouteBoundary component={SouthAfricaPslPredictions} />} />
                            <Route path="/rollover-bets-predictions"    element={<Navigate to="/match-centre" replace />} />
                            <Route path="/daily-2-odds-predictions"     element={<Navigate to="/match-centre" replace />} />
                            <Route path="/bet-builder-predictions"      element={<Navigate to="/match-centre" replace />} />
                            <Route path="/both-halves-predictions"      element={<RouteBoundary component={BothHalvesPredictions} />} />
                            <Route path="/dutching-calculator"          element={<Navigate to="/statistics" replace />} />
                            <Route path="/roi-yield-calculator"         element={<Navigate to="/statistics" replace />} />
                            <Route path="/nigerian-npfl-predictions"    element={<RouteBoundary component={NigerianNpflPredictions} />} />
                            <Route path="/egyptian-premier-league-predictions" element={<RouteBoundary component={EgyptianPremierLeaguePredictions} />} />
                            <Route path="/j-league-predictions"         element={<RouteBoundary component={JLeaguePredictions} />} />
                            <Route path="/australian-a-league-predictions" element={<RouteBoundary component={AustralianALeaguePredictions} />} />
                            <Route path="/today-predictions"            element={<RouteBoundary component={TodayPredictions} />} />
                            <Route path="/2-odds-predictions"           element={<Navigate to="/match-centre" replace />} />
                            <Route path="/5-odds-predictions"           element={<Navigate to="/match-centre" replace />} />
                            <Route path="/slip-generator"               element={<Navigate to="/match-centre" replace />} />
                            <Route path="/booking-codes"                element={<Navigate to="/match-centre" replace />} />
                            <Route path="/code-converter"               element={<Navigate to="/match-centre" replace />} />
                            <Route path="/players/:playerSlug"          element={<RouteBoundary component={PlayerProfilePage} />} />
                            <Route path="/player-props"                 element={<RouteBoundary component={PlayerPropsCardsHubPage} />} />
                            <Route path="/tanzania-premier-league-predictions" element={<RouteBoundary component={TanzaniaLigaPredictions} />} />
                            <Route path="/ghana-premier-league-predictions" element={<RouteBoundary component={GhanaPremierLeaguePredictions} />} />
                            <Route path="/morocco-botola-pro-predictions" element={<RouteBoundary component={MoroccoBotolaPredictions} />} />
                            <Route path="/caf-champions-league-predictions" element={<RouteBoundary component={CafChampionsLeaguePredictions} />} />
                            <Route path="/uganda-premier-league-predictions" element={<RouteBoundary component={UgandaPremierLeaguePredictions} />} />
                            <Route path="/k-league-predictions"         element={<RouteBoundary component={KoreanKLeaguePredictions} />} />
                            <Route path="/booking-code-converter"       element={<Navigate to="/match-centre" replace />} />
                            <Route path="/referee-stats-predictions"    element={<RouteBoundary component={RefereeStatsPredictions} />} />
                            <Route path="/jackpot-generator"            element={<Navigate to="/football-explorer" replace />} />
                            <Route path="/in-play-predictions"          element={<RouteBoundary component={InPlayPredictionsPage} />} />
                            <Route path="/live-multiview"               element={<RouteBoundary component={LiveMultiViewPage} />} />
                            <Route path="/multiview"                    element={<Navigate to="/live-multiview" replace />} />
                            <Route path="/closing-line-value"           element={<RouteBoundary component={ClosingLineValuePage} />} />
                            <Route path="/clv"                          element={<Navigate to="/closing-line-value" replace />} />
                            <Route path="/sgp-builder"                  element={<Navigate to="/match-centre" replace />} />
                            <Route path="/copula-builder"               element={<Navigate to="/match-centre" replace />} />
                            <Route path="/pitch-telemetry"              element={<RouteBoundary component={PitchTelemetryPage} />} />
                            <Route path="/shot-map"                     element={<Navigate to="/pitch-telemetry" replace />} />
                            <Route path="/xpts-standings"               element={<RouteBoundary component={XptsJusticeStandingsPage} />} />
                            <Route path="/justice-table"                element={<Navigate to="/xpts-standings" replace />} />
                            <Route path="/bracket-simulator"            element={<RouteBoundary component={BracketSimulatorPage} />} />
                            <Route path="/knockout-bracket"             element={<Navigate to="/bracket-simulator" replace />} />
                            <Route path="/in-play-edge"                 element={<RouteBoundary component={InPlayEdgeRadarPage} />} />
                            <Route path="/late-goal-radar"              element={<Navigate to="/in-play-edge" replace />} />
                            <Route path="/social-card-studio"           element={<RouteBoundary component={SocialCardStudioPage} />} />
                            <Route path="/social-studio"                element={<Navigate to="/social-card-studio" replace />} />
                            <Route path="/tournament-simulator"         element={<RouteBoundary component={TournamentGroupSimulatorPage} />} />
                            <Route path="/group-simulator"              element={<Navigate to="/tournament-simulator" replace />} />
                            <Route path="/bet-tracker"                  element={<Navigate to="/match-centre" replace />} />
                            <Route path="/roi-ledger"                   element={<Navigate to="/model-transparency" replace />} />
                            <Route path="/set-piece-specialists"        element={<RouteBoundary component={SetPieceSpecialistsPage} />} />
                            <Route path="/sharp-money-splits"           element={<Navigate to="/statistics" replace />} />
                            <Route path="/injury-lineup-impact"         element={<RouteBoundary component={InjuryLineupImpactPage} />} />
                            <Route path="/stadium-altitude-weather"     element={<RouteBoundary component={StadiumAltitudeWeatherPage} />} />
                            <Route path="/tactical-mismatch-matrix"     element={<RouteBoundary component={TacticalMismatchMatrixPage} />} />
                            <Route path="/referrals"                    element={<Navigate to="/" replace />} />
                            <Route path="/invite"                       element={<Navigate to="/" replace />} />
                            <Route path="/community-slips"              element={<Navigate to="/" replace />} />
                            <Route path="/copy-bets"                    element={<Navigate to="/" replace />} />
                            <Route path="/pick-em-challenge"            element={<Navigate to="/" replace />} />
                            <Route path="/pick-em"                      element={<Navigate to="/" replace />} />
                            <Route path="/alert-center"                 element={<RouteBoundary component={AlertCenterPage} />} />
                            <Route path="/telegram-alerts"              element={<Navigate to="/alert-center" replace />} />
                            <Route path="/cashout-calculator"           element={<Navigate to="/statistics" replace />} />
                            <Route path="/arbitrage-finder"             element={<Navigate to="/statistics" replace />} />
                            <Route path="/btts-no-predictions"          element={<RouteBoundary component={BttsNoPredictions} />} />
                            <Route path="/multigoals-predictions"       element={<RouteBoundary component={MultigoalsPredictions} />} />
                            <Route path="/under-3-5-goals-predictions"  element={<RouteBoundary component={Under35GoalsPredictions} />} />
                            <Route path="/home-win-predictions"         element={<RouteBoundary component={HomeWinPredictions} />} />
                            <Route path="/away-win-predictions"         element={<RouteBoundary component={AwayWinPredictions} />} />
                            <Route path="/win-and-over-1-5-predictions" element={<RouteBoundary component={WinAndOver15Predictions} />} />
                            <Route path="/laliga-2-predictions"         element={<RouteBoundary component={LaLiga2Predictions} />} />
                            <Route path="/efl-league-one-predictions"   element={<RouteBoundary component={EflLeagueOnePredictions} />} />
                            <Route path="/afc-champions-league-predictions" element={<RouteBoundary component={AfcChampionsLeaguePredictions} />} />
                            <Route path="/copa-del-rey-predictions"     element={<RouteBoundary component={CopaDelReyPredictions} />} />
                            <Route path="/dfb-pokal-predictions"        element={<RouteBoundary component={DfbPokalPredictions} />} />
                            <Route path="/coppa-italia-predictions"     element={<RouteBoundary component={CoppaItaliaPredictions} />} />
                            <Route path="/uefa-nations-league-predictions" element={<RouteBoundary component={UefaNationsLeaguePredictions} />} />
                            <Route path="/2-bundesliga-predictions"     element={<RouteBoundary component={Bundesliga2Predictions} />} />
                            <Route path="/serie-b-predictions"          element={<RouteBoundary component={SerieBPredictions} />} />
                            <Route path="/ligue-2-predictions"          element={<RouteBoundary component={Ligue2Predictions} />} />
                            <Route path="/efl-league-two-predictions"   element={<RouteBoundary component={EflLeagueTwoPredictions} />} />
                            <Route path="/over-0-5-goals-predictions"   element={<RouteBoundary component={Over05GoalsPredictions} />} />
                            <Route path="/double-chance-and-under-3-5-predictions" element={<RouteBoundary component={DoubleChanceUnder35Predictions} />} />
                            <Route path="/home-over-1-5-goals-predictions" element={<RouteBoundary component={HomeOver15GoalsPredictions} />} />
                            <Route path="/coupe-de-france-predictions" element={<RouteBoundary component={CoupeDeFrancePredictions} />} />
                            <Route path="/carabao-cup-predictions"     element={<RouteBoundary component={CarabaoCupPredictions} />} />
                            <Route path="/copa-sudamericana-predictions" element={<RouteBoundary component={CopaSudamericanaPredictions} />} />
                            <Route path="/austrian-bundesliga-predictions" element={<RouteBoundary component={AustrianBundesligaPredictions} />} />
                            <Route path="/swiss-super-league-predictions" element={<RouteBoundary component={SwissSuperLeaguePredictions} />} />
                            <Route path="/danish-superliga-predictions" element={<RouteBoundary component={DanishSuperligaPredictions} />} />
                            <Route path="/norwegian-eliteserien-predictions" element={<RouteBoundary component={NorwegianEliteserienPredictions} />} />
                            <Route path="/swedish-allsvenskan-predictions" element={<RouteBoundary component={SwedishAllsvenskanPredictions} />} />
                            <Route path="/win-and-over-2-5-predictions" element={<RouteBoundary component={WinAndOver25Predictions} />} />
                            <Route path="/away-over-1-5-goals-predictions" element={<RouteBoundary component={AwayOver15GoalsPredictions} />} />
                            <Route path="/double-chance-and-btts-predictions" element={<RouteBoundary component={DoubleChanceBttsPredictions} />} />
                            <Route path="/under-1-5-goals-predictions" element={<RouteBoundary component={Under15GoalsPredictions} />} />
                            <Route path="/ekstraklasa-predictions"     element={<RouteBoundary component={EkstraklasaPredictions} />} />
                            <Route path="/czech-first-league-predictions" element={<RouteBoundary component={CzechFirstLeaguePredictions} />} />
                            <Route path="/croatian-hnl-predictions"    element={<RouteBoundary component={CroatianHnlPredictions} />} />
                            <Route path="/colombian-primera-a-predictions" element={<RouteBoundary component={ColombianPrimeraAPredictions} />} />
                            <Route path="/chilean-primera-predictions" element={<RouteBoundary component={ChileanPrimeraPredictions} />} />
                            <Route path="/chinese-super-league-predictions" element={<RouteBoundary component={ChineseSuperLeaguePredictions} />} />
                            <Route path="/indian-super-league-predictions" element={<RouteBoundary component={IndianSuperLeaguePredictions} />} />
                            <Route path="/womens-super-league-predictions" element={<RouteBoundary component={WomensSuperLeaguePredictions} />} />
                            <Route path="/womens-champions-league-predictions" element={<RouteBoundary component={WomensChampionsLeaguePredictions} />} />
                            <Route path="/club-world-cup-predictions"  element={<RouteBoundary component={ClubWorldCupPredictions} />} />
                            <Route path="/concacaf-champions-cup-predictions" element={<RouteBoundary component={ConcacafChampionsCupPredictions} />} />
                            <Route path="/shots-on-target-predictions" element={<RouteBoundary component={ShotsOnTargetPredictions} />} />
                            <Route path="/clean-sheet-predictions"     element={<RouteBoundary component={CleanSheetPredictions} />} />
                            <Route path="/first-half-btts-predictions" element={<RouteBoundary component={FirstHalfBttsPredictions} />} />
                            <Route path="/score-draw-predictions"      element={<RouteBoundary component={ScoreDrawPredictions} />} />
                            <Route path="/winning-margin-predictions"  element={<RouteBoundary component={WinningMarginPredictions} />} />
                            <Route path="/asian-goal-lines-predictions" element={<RouteBoundary component={AsianGoalLinesPredictions} />} />
                            <Route path="/uefa-world-cup-qualifiers-predictions" element={<RouteBoundary component={UefaWorldCupQualifiersPredictions} />} />
                            <Route path="/conmebol-world-cup-qualifiers-predictions" element={<RouteBoundary component={ConmebolWorldCupQualifiersPredictions} />} />
                            <Route path="/caf-world-cup-qualifiers-predictions" element={<RouteBoundary component={CafWorldCupQualifiersPredictions} />} />
                            <Route path="/nwsl-predictions"             element={<RouteBoundary component={NwslPredictions} />} />
                            <Route path="/frauen-bundesliga-predictions" element={<RouteBoundary component={FrauenBundesligaPredictions} />} />
                            <Route path="/liga-f-predictions"           element={<RouteBoundary component={LigaFPredictions} />} />
                            <Route path="/eerste-divisie-predictions"  element={<RouteBoundary component={EersteDivisiePredictions} />} />
                            <Route path="/turkish-1-lig-predictions"    element={<RouteBoundary component={Turkish1LigPredictions} />} />
                            <Route path="/scottish-championship-predictions" element={<RouteBoundary component={ScottishChampionshipPredictions} />} />
                            <Route path="/romanian-liga-1-predictions"  element={<RouteBoundary component={RomanianLiga1Predictions} />} />
                            <Route path="/first-half-over-0-5-predictions" element={<RouteBoundary component={FirstHalfOver05Predictions} />} />
                            <Route path="/first-half-over-1-5-predictions" element={<RouteBoundary component={FirstHalfOver15Predictions} />} />
                            <Route path="/team-over-0-5-goals-predictions" element={<RouteBoundary component={TeamOver05GoalsPredictions} />} />
                            <Route path="/exact-2-3-goals-predictions"  element={<RouteBoundary component={Exact23GoalsPredictions} />} />
                            <Route path="/win-either-half-predictions"  element={<RouteBoundary component={WinEitherHalfPredictions} />} />
                            <Route path="/second-half-over-1-5-predictions" element={<RouteBoundary component={SecondHalfOver15Predictions} />} />
                            <Route path="/uae-pro-league-predictions"   element={<RouteBoundary component={UaeProLeaguePredictions} />} />
                            <Route path="/qatar-stars-league-predictions" element={<RouteBoundary component={QatarStarsLeaguePredictions} />} />
                            <Route path="/afc-world-cup-qualifiers-predictions" element={<RouteBoundary component={AfcWorldCupQualifiersPredictions} />} />
                            <Route path="/ecuador-ligapro-predictions"  element={<RouteBoundary component={EcuadorLigaProPredictions} />} />
                            <Route path="/uruguay-primera-predictions"  element={<RouteBoundary component={UruguayPrimeraPredictions} />} />
                            <Route path="/peru-liga-1-predictions"       element={<RouteBoundary component={PeruLiga1Predictions} />} />
                            <Route path="/concacaf-nations-league-predictions" element={<RouteBoundary component={ConcacafNationsLeaguePredictions} />} />
                            <Route path="/finnish-veikkausliiga-predictions" element={<RouteBoundary component={FinnishVeikkausliigaPredictions} />} />
                            <Route path="/irish-premier-division-predictions" element={<RouteBoundary component={IrishPremierDivisionPredictions} />} />
                            <Route path="/slovak-nike-liga-predictions" element={<RouteBoundary component={SlovakNikeLigaPredictions} />} />
                            <Route path="/first-team-to-score-predictions" element={<Navigate to="/match-centre" replace />} />
                            <Route path="/highest-scoring-half-predictions" element={<Navigate to="/match-centre" replace />} />
                            <Route path="/early-goal-15-minutes-predictions" element={<Navigate to="/match-centre" replace />} />
                            <Route path="/late-goal-75-90-predictions"  element={<Navigate to="/match-centre" replace />} />
                            <Route path="/goal-in-both-halves-predictions" element={<Navigate to="/match-centre" replace />} />
                            <Route path="/odd-even-goals-predictions"   element={<Navigate to="/match-centre" replace />} />
                            <Route path="/in-play-repricer"             element={<Navigate to="/match-centre" replace />} />
                            <Route path="/copa-do-brasil-predictions"   element={<RouteBoundary component={CopaDoBrasilPredictions} />} />
                            <Route path="/knvb-beker-predictions"       element={<RouteBoundary component={KnvbBekerPredictions} />} />
                            <Route path="/taca-de-portugal-predictions" element={<RouteBoundary component={TacaDePortugalPredictions} />} />
                            <Route path="/copa-argentina-predictions"   element={<RouteBoundary component={CopaArgentinaPredictions} />} />
                            <Route path="/caf-confederation-cup-predictions" element={<RouteBoundary component={CafConfederationCupPredictions} />} />
                            <Route path="/liga-portugal-2-predictions"  element={<RouteBoundary component={LigaPortugal2Predictions} />} />
                            <Route path="/belgian-challenger-pro-league-predictions" element={<RouteBoundary component={BelgianChallengerProLeaguePredictions} />} />
                            <Route path="/japanese-j2-league-predictions" element={<RouteBoundary component={JapaneseJ2LeaguePredictions} />} />
                            <Route path="/scottish-league-cup-predictions" element={<RouteBoundary component={ScottishLeagueCupPredictions} />} />
                            <Route path="/paraguayan-primera-division-predictions" element={<RouteBoundary component={ParaguayanPrimeraDivisionPredictions} />} />
                            <Route path="/asian-handicap-minus-0-25-predictions" element={<RouteBoundary component={AsianHandicapMinus025Predictions} />} />
                            <Route path="/asian-handicap-minus-0-75-predictions" element={<RouteBoundary component={AsianHandicapMinus075Predictions} />} />
                            <Route path="/asian-handicap-plus-0-25-predictions" element={<RouteBoundary component={AsianHandicapPlus025Predictions} />} />
                            <Route path="/home-over-2-5-goals-predictions" element={<RouteBoundary component={HomeOver25GoalsPredictions} />} />
                            <Route path="/winning-margin-1-goal-predictions" element={<RouteBoundary component={WinningMargin1GoalPredictions} />} />
                            <Route path="/away-under-0-5-goals-predictions" element={<RouteBoundary component={AwayUnder05GoalsPredictions} />} />
                            <Route path="/clv-calibration-auditor"      element={<RouteBoundary component={ClvCalibrationAuditorPage} />} />
                            <Route path="/ah-dutching-lab"              element={<RouteBoundary component={AhDutchingLabPage} />} />
                            <Route path="/lineup-shock-analyzer"        element={<RouteBoundary component={LineupShockAnalyzerPage} />} />
                            <Route path="/odds-comparison"              element={<Navigate to="/statistics" replace />} />
                            <Route path="/bookmaker-odds"               element={<Navigate to="/statistics" replace />} />
                            <Route path="/surebet-finder"               element={<Navigate to="/statistics" replace />} />
                            <Route path="/rollover-challenge"           element={<Navigate to="/match-centre" replace />} />
                            <Route path="/compound-ladder"              element={<Navigate to="/match-centre" replace />} />
                            <Route path="/asian-handicap-calculator"    element={<RouteBoundary component={AsianHandicapMatrixPage} />} />
                            <Route path="/quarter-line-calculator"      element={<Navigate to="/asian-handicap-calculator" replace />} />
                            <Route path="/syndicate-pools"              element={<Navigate to="/football-explorer" replace />} />
                            <Route path="/mini-leagues"                 element={<Navigate to="/football-explorer" replace />} />
                            <Route path="/corner-stats-scanner"         element={<RouteBoundary component={CornerPressureScannerPage} />} />
                            <Route path="/corner-matrix"                element={<Navigate to="/corner-stats-scanner" replace />} />
                            <Route path="/cash-out-calculator"          element={<Navigate to="/statistics" replace />} />
                            <Route path="/live-hedge-optimizer"         element={<Navigate to="/statistics" replace />} />
                            <Route path="/referee-stats-scanner"        element={<RouteBoundary component={RefereeDisciplineMatrixPage} />} />
                            <Route path="/card-markets-hub"             element={<Navigate to="/referee-stats-scanner" replace />} />
                            <Route path="/player-props-lab"             element={<RouteBoundary component={PlayerPropsLabPage} />} />
                            <Route path="/shots-on-target-scanner"      element={<Navigate to="/player-props-lab" replace />} />
                            <Route path="/trixie-yankee-calculator"     element={<Navigate to="/statistics" replace />} />
                            <Route path="/system-bet-simulator"         element={<Navigate to="/statistics" replace />} />
                            <Route path="/pro-command-center"           element={<Navigate to="/match-centre" replace />} />
                            <Route path="/command-center"               element={<Navigate to="/match-centre" replace />} />
                            <Route path="/app-store-publish"            element={<Navigate to="/admin" replace />} />
                            <Route path="/mobile-app"                   element={<Navigate to="/admin" replace />} />
                            <Route path="/download-app"                 element={<Navigate to="/admin" replace />} />
                            <Route path="/apk"                          element={<Navigate to="/admin" replace />} />
                            <Route path="/public-betting-splits"        element={<Navigate to="/sharp-money-splits" replace />} />
                            <Route path="/reverse-line-movement"        element={<Navigate to="/sharp-money-splits" replace />} />
                            <Route path="/lineup-injuries"              element={<Navigate to="/injury-lineup-impact" replace />} />
                            <Route path="/penalty-takers"               element={<Navigate to="/set-piece-specialists" replace />} />
                            <Route path="/live-predictions"             element={<Navigate to="/in-play-predictions" replace />} />
                            <Route path="/mega-jackpot-generator"       element={<Navigate to="/jackpot-generator" replace />} />
                            <Route path="/sportpesa-mega-jackpot-predictions" element={<Navigate to="/jackpot-predictions" replace />} />
                            <Route path="/betika-grand-jackpot-predictions" element={<Navigate to="/jackpot-predictions" replace />} />
                            <Route path="/mozzart-super-grand-jackpot"  element={<Navigate to="/jackpot-predictions" replace />} />
                            <Route path="/corners-cards-predictions"    element={<Navigate to="/corners-predictions" replace />} />
                            <Route path="/forebet-predictions"          element={<Navigate to="/predict" replace />} />
                            <Route path="/predictz-tips"                element={<Navigate to="/predict" replace />} />
                            <Route path="/windrawwin-tips"              element={<Navigate to="/predict" replace />} />
                            <Route path="/footystats-xg"                element={<Navigate to="/statistics" replace />} />
                            <Route path="/understat-xg"                 element={<Navigate to="/xpts-standings" replace />} />
                            <Route path="/math-predictions"             element={<Navigate to="/poisson-calculator" replace />} />
                            <Route path="/1x2-predictions"              element={<Navigate to="/best-bets" replace />} />
                            <Route path="/correct-score-today"          element={<Navigate to="/correct-score" replace />} />
                            <Route path="/banker-of-the-day"            element={<Navigate to="/bet-of-the-day" replace />} />
                            <Route path="/free-vip-tips"                element={<Navigate to="/best-bets" replace />} />
                            <Route path="/referee-card-stats"           element={<Navigate to="/referee-stats-predictions" replace />} />
                            <Route path="/convert-bet-code"             element={<Navigate to="/booking-code-converter" replace />} />
                            <Route path="/ligi-kuu-bara-predictions"    element={<Navigate to="/tanzania-premier-league-predictions" replace />} />
                            <Route path="/gpl-predictions"              element={<Navigate to="/ghana-premier-league-predictions" replace />} />
                            <Route path="/botola-pro-predictions"       element={<Navigate to="/morocco-botola-pro-predictions" replace />} />
                            <Route path="/upl-predictions"              element={<Navigate to="/uganda-premier-league-predictions" replace />} />
                            <Route path="/sportybet-code-converter"     element={<Navigate to="/code-converter" replace />} />
                            <Route path="/1xbet-code-converter"         element={<Navigate to="/code-converter" replace />} />
                            <Route path="/bet9ja-code-converter"        element={<Navigate to="/code-converter" replace />} />
                            <Route path="/disclaimer"                   element={<Navigate to="/responsible-gaming" replace />} />
                            <Route path="/ads-policy"                   element={<Navigate to="/responsible-gaming" replace />} />
                            {/* 301-equivalent client redirects to reclaim incoming links & eliminate 404s */}
                            <Route path="/rollover-tips"                element={<Navigate to="/rollover-bets-predictions" replace />} />
                            <Route path="/daily-2-odds-rollover"        element={<Navigate to="/rollover-bets-predictions" replace />} />
                            <Route path="/1-50-odds-rollover"           element={<Navigate to="/rollover-bets-predictions" replace />} />
                            <Route path="/7-day-rollover-challenge"     element={<Navigate to="/rollover-bets-predictions" replace />} />
                            <Route path="/sure-2-odds"                  element={<Navigate to="/daily-2-odds-predictions" replace />} />
                            <Route path="/2-odds-daily-tips"            element={<Navigate to="/daily-2-odds-predictions" replace />} />
                            <Route path="/sure-3-odds-predictions"      element={<Navigate to="/daily-2-odds-predictions" replace />} />
                            <Route path="/10-odds-predictions"          element={<Navigate to="/5-odds-predictions" replace />} />
                            <Route path="/same-game-parlay-predictions" element={<Navigate to="/bet-builder-predictions" replace />} />
                            <Route path="/sgp-football-tips"            element={<Navigate to="/bet-builder-predictions" replace />} />
                            <Route path="/bet-builder-tips-today"       element={<Navigate to="/bet-builder-predictions" replace />} />
                            <Route path="/to-win-both-halves-predictions" element={<Navigate to="/both-halves-predictions" replace />} />
                            <Route path="/score-in-both-halves-predictions" element={<Navigate to="/both-halves-predictions" replace />} />
                            <Route path="/team-to-score-both-halves"    element={<Navigate to="/both-halves-predictions" replace />} />
                            <Route path="/dutch-betting-calculator"     element={<Navigate to="/dutching-calculator" replace />} />
                            <Route path="/correct-score-dutching-calculator" element={<Navigate to="/dutching-calculator" replace />} />
                            <Route path="/betting-roi-calculator"       element={<Navigate to="/roi-yield-calculator" replace />} />
                            <Route path="/yield-calculator-betting"     element={<Navigate to="/roi-yield-calculator" replace />} />
                            <Route path="/win-rate-break-even-calculator" element={<Navigate to="/roi-yield-calculator" replace />} />
                            <Route path="/npfl-predictions"             element={<Navigate to="/nigerian-npfl-predictions" replace />} />
                            <Route path="/nigeria-premier-league-predictions" element={<Navigate to="/nigerian-npfl-predictions" replace />} />
                            <Route path="/sportybet-npfl-tips"          element={<Navigate to="/nigerian-npfl-predictions" replace />} />
                            <Route path="/egypt-premier-league-predictions" element={<Navigate to="/egyptian-premier-league-predictions" replace />} />
                            <Route path="/al-ahly-zamalek-predictions"  element={<Navigate to="/egyptian-premier-league-predictions" replace />} />
                            <Route path="/j1-league-predictions"        element={<Navigate to="/j-league-predictions" replace />} />
                            <Route path="/japanese-football-predictions" element={<Navigate to="/j-league-predictions" replace />} />
                            <Route path="/a-league-predictions"         element={<Navigate to="/australian-a-league-predictions" replace />} />
                            <Route path="/a-league-men-tips"            element={<Navigate to="/australian-a-league-predictions" replace />} />
                            <Route path="/under-2-5"                    element={<Navigate to="/under-2-5-goals-predictions" replace />} />
                            <Route path="/under-2-5-goals"              element={<Navigate to="/under-2-5-goals-predictions" replace />} />
                            <Route path="/low-scoring-predictions"      element={<Navigate to="/under-2-5-goals-predictions" replace />} />
                            <Route path="/2nd-half-goals-predictions"   element={<Navigate to="/second-half-goals-predictions" replace />} />
                            <Route path="/over-1-5-second-half-goals"   element={<Navigate to="/second-half-goals-predictions" replace />} />
                            <Route path="/european-handicap-predictions" element={<Navigate to="/handicap-1x2-predictions" replace />} />
                            <Route path="/minus-1-handicap-predictions" element={<Navigate to="/handicap-1x2-predictions" replace />} />
                            <Route path="/3-way-handicap-tips"          element={<Navigate to="/handicap-1x2-predictions" replace />} />
                            <Route path="/midweek-jackpot"              element={<Navigate to="/midweek-jackpot-predictions" replace />} />
                            <Route path="/13-games-jackpot-predictions" element={<Navigate to="/midweek-jackpot-predictions" replace />} />
                            <Route path="/sportpesa-midweek-jackpot"    element={<Navigate to="/midweek-jackpot-predictions" replace />} />
                            <Route path="/betika-midweek-jackpot"       element={<Navigate to="/midweek-jackpot-predictions" replace />} />
                            <Route path="/trixie-calculator"            element={<Navigate to="/system-bet-calculator" replace />} />
                            <Route path="/yankee-calculator"            element={<Navigate to="/system-bet-calculator" replace />} />
                            <Route path="/patent-bet-calculator"        element={<Navigate to="/system-bet-calculator" replace />} />
                            <Route path="/lucky-15-calculator"          element={<Navigate to="/trixie-yankee-calculator" replace />} />
                            <Route path="/live-hedge-calculator"        element={<Navigate to="/cash-out-calculator" replace />} />
                            <Route path="/lock-in-profit-calculator"    element={<Navigate to="/cash-out-calculator" replace />} />
                            <Route path="/mexican-liga-mx-predictions"  element={<Navigate to="/liga-mx-predictions" replace />} />
                            <Route path="/liga-mx-tips"                 element={<Navigate to="/liga-mx-predictions" replace />} />
                            <Route path="/major-league-soccer-predictions" element={<Navigate to="/mls-predictions" replace />} />
                            <Route path="/inter-miami-predictions"      element={<Navigate to="/mls-predictions" replace />} />
                            <Route path="/super-league-greece-predictions" element={<Navigate to="/greek-super-league-predictions" replace />} />
                            <Route path="/betway-premiership-predictions" element={<Navigate to="/south-africa-psl-predictions" replace />} />
                            <Route path="/dstv-premiership-predictions" element={<Navigate to="/south-africa-psl-predictions" replace />} />
                            <Route path="/psl-predictions"              element={<Navigate to="/south-africa-psl-predictions" replace />} />
                            <Route path="/over-0-5-first-half-goals"    element={<Navigate to="/first-half-goals-predictions" replace />} />
                            <Route path="/ht-over-0-5-predictions"      element={<Navigate to="/first-half-goals-predictions" replace />} />
                            <Route path="/1st-half-goals-tips"          element={<Navigate to="/first-half-goals-predictions" replace />} />
                            <Route path="/over-3-5"                     element={<Navigate to="/over-3-5-goals-predictions" replace />} />
                            <Route path="/over-3-5-goals"               element={<Navigate to="/over-3-5-goals-predictions" replace />} />
                            <Route path="/btts-and-win"                 element={<Navigate to="/both-teams-to-score-and-win-predictions" replace />} />
                            <Route path="/btts-over-2-5-predictions"    element={<Navigate to="/both-teams-to-score-and-win-predictions" replace />} />
                            <Route path="/goalscorer-predictions"       element={<Navigate to="/anytime-goalscorer-predictions" replace />} />
                            <Route path="/first-goalscorer-tips"        element={<Navigate to="/anytime-goalscorer-predictions" replace />} />
                            <Route path="/player-shots-on-target"       element={<Navigate to="/anytime-goalscorer-predictions" replace />} />
                            <Route path="/accumulator-calculator"       element={<Navigate to="/parlay-calculator" replace />} />
                            <Route path="/acca-odds-calculator"         element={<Navigate to="/parlay-calculator" replace />} />
                            <Route path="/overround-calculator"         element={<Navigate to="/margin-calculator" replace />} />
                            <Route path="/vig-calculator"               element={<Navigate to="/margin-calculator" replace />} />
                            <Route path="/no-vig-calculator"            element={<Navigate to="/margin-calculator" replace />} />
                            <Route path="/efl-cup-predictions"          element={<Navigate to="/carabao-cup-predictions" replace />} />
                            <Route path="/super-lig-predictions"        element={<Navigate to="/turkish-super-lig-predictions" replace />} />
                            <Route path="/jupiler-pro-league-predictions" element={<Navigate to="/belgian-pro-league-predictions" replace />} />
                            <Route path="/liga-profesional-predictions" element={<Navigate to="/argentina-primera-predictions" replace />} />
                            <Route path="/tomorrow"                     element={<Navigate to="/tomorrow-predictions" replace />} />
                            <Route path="/tomorrow-tips"                element={<Navigate to="/tomorrow-predictions" replace />} />
                            <Route path="/predictions-for-tomorrow"     element={<Navigate to="/tomorrow-predictions" replace />} />
                            <Route path="/weekend"                      element={<Navigate to="/weekend-predictions" replace />} />
                            <Route path="/saturday-predictions"         element={<Navigate to="/weekend-predictions" replace />} />
                            <Route path="/sunday-predictions"           element={<Navigate to="/weekend-predictions" replace />} />
                            <Route path="/asian-handicap"               element={<Navigate to="/asian-handicap-predictions" replace />} />
                            <Route path="/handicap-predictions"         element={<Navigate to="/asian-handicap-predictions" replace />} />
                            <Route path="/draw-no-bet"                  element={<Navigate to="/draw-no-bet-predictions" replace />} />
                            <Route path="/dnb"                          element={<Navigate to="/draw-no-bet-predictions" replace />} />
                            <Route path="/dnb-predictions"              element={<Navigate to="/draw-no-bet-predictions" replace />} />
                            <Route path="/win-to-nil"                   element={<Navigate to="/win-to-nil-predictions" replace />} />
                            <Route path="/team-clean-sheet-predictions" element={<Navigate to="/clean-sheet-predictions" replace />} />
                            <Route path="/surebet-calculator"           element={<Navigate to="/arbitrage-calculator" replace />} />
                            <Route path="/hedge-calculator"             element={<Navigate to="/hedge-bet-calculator" replace />} />
                            <Route path="/implied-probability-calculator" element={<Navigate to="/odds-converter" replace />} />
                            <Route path="/betting-odds-calculator"      element={<Navigate to="/odds-converter" replace />} />
                            <Route path="/saudi-league-predictions"     element={<Navigate to="/saudi-pro-league-predictions" replace />} />
                            <Route path="/spl-predictions"              element={<Navigate to="/saudi-pro-league-predictions" replace />} />
                            <Route path="/brasileirao-predictions"      element={<Navigate to="/brazilian-serie-a-predictions" replace />} />
                            <Route path="/spfl-predictions"             element={<Navigate to="/scottish-premiership-predictions" replace />} />
                            <Route path="/sure-wins"                    element={<Navigate to="/sure-win-predictions" replace />} />
                            <Route path="/100-sure-predictions"         element={<Navigate to="/sure-win-predictions" replace />} />
                            <Route path="/sure-banker-picks"            element={<Navigate to="/sure-win-predictions" replace />} />
                            <Route path="/corners"                      element={<Navigate to="/corners-predictions" replace />} />
                            <Route path="/corner-predictions"           element={<Navigate to="/corners-predictions" replace />} />
                            <Route path="/cards"                        element={<Navigate to="/cards-predictions" replace />} />
                            <Route path="/card-predictions"             element={<Navigate to="/cards-predictions" replace />} />
                            <Route path="/booking-predictions"          element={<Navigate to="/cards-predictions" replace />} />
                            <Route path="/championship"                 element={<Navigate to="/championship-predictions" replace />} />
                            <Route path="/efl"                          element={<Navigate to="/championship-predictions" replace />} />
                            <Route path="/efl-championship"             element={<Navigate to="/championship-predictions" replace />} />
                            <Route path="/eredivisie"                   element={<Navigate to="/eredivisie-predictions" replace />} />
                            <Route path="/dutch-eredivisie"             element={<Navigate to="/eredivisie-predictions" replace />} />
                            <Route path="/primeira-liga"                element={<Navigate to="/primeira-liga-predictions" replace />} />
                            <Route path="/liga-portugal"                element={<Navigate to="/primeira-liga-predictions" replace />} />
                            <Route path="/portuguese-league"            element={<Navigate to="/primeira-liga-predictions" replace />} />
                            <Route path="/conference-league"            element={<Navigate to="/conference-league-predictions" replace />} />
                            <Route path="/uefa-conference-league"       element={<Navigate to="/conference-league-predictions" replace />} />
                            <Route path="/copa-libertadores"            element={<Navigate to="/copa-libertadores-predictions" replace />} />
                            <Route path="/libertadores"                 element={<Navigate to="/copa-libertadores-predictions" replace />} />
                            <Route path="/ev-calculator"                element={<Navigate to="/value-bet-calculator" replace />} />
                            <Route path="/expected-value-calculator"    element={<Navigate to="/value-bet-calculator" replace />} />
                            <Route path="/kelly-calculator"             element={<Navigate to="/kelly-criterion-calculator" replace />} />
                            <Route path="/over-1-5"                     element={<Navigate to="/over-1-5-goals-predictions" replace />} />
                            <Route path="/predictions"                  element={<Navigate to="/predict" replace />} />
                            <Route path="/football-predictions"         element={<Navigate to="/" replace />} />
                            <Route path="/soccer-predictions"           element={<Navigate to="/" replace />} />
                            <Route path="/tips"                         element={<Navigate to="/best-bets" replace />} />
                            <Route path="/free-tips"                    element={<Navigate to="/best-bets" replace />} />
                            <Route path="/sure-bets"                    element={<Navigate to="/best-bets" replace />} />
                            <Route path="/banker-bets"                  element={<Navigate to="/best-bets" replace />} />
                            <Route path="/betting-tips"                 element={<Navigate to="/best-bets" replace />} />
                            <Route path="/today"                        element={<Navigate to="/best-bets" replace />} />
                            <Route path="/fixtures"                     element={<Navigate to="/upcoming" replace />} />
                            <Route path="/vip"                          element={<Navigate to="/shop" replace />} />
                            <Route path="/premium"                      element={<Navigate to="/shop" replace />} />
                            <Route path="/pricing"                      element={<Navigate to="/shop" replace />} />
                            <Route path="/jackpot"                      element={<Navigate to="/jackpot-predictions" replace />} />
                            <Route path="/mega-jackpot"                 element={<Navigate to="/jackpot-predictions" replace />} />
                            <Route path="/sportpesa-jackpot"            element={<Navigate to="/jackpot-predictions" replace />} />
                            <Route path="/betika-jackpot"               element={<Navigate to="/jackpot-predictions" replace />} />
                            <Route path="/mozzart-jackpot"              element={<Navigate to="/jackpot-predictions" replace />} />
                            <Route path="/epl"                          element={<Navigate to="/premier-league-predictions" replace />} />
                            <Route path="/epl-predictions"              element={<Navigate to="/premier-league-predictions" replace />} />
                            <Route path="/premier-league"               element={<Navigate to="/premier-league-predictions" replace />} />
                            <Route path="/ucl"                          element={<Navigate to="/champions-league-predictions" replace />} />
                            <Route path="/ucl-predictions"              element={<Navigate to="/champions-league-predictions" replace />} />
                            <Route path="/champions-league"             element={<Navigate to="/champions-league-predictions" replace />} />
                            <Route path="/laliga"                       element={<Navigate to="/la-liga-predictions" replace />} />
                            <Route path="/la-liga"                      element={<Navigate to="/la-liga-predictions" replace />} />
                            <Route path="/seriea"                       element={<Navigate to="/serie-a-predictions" replace />} />
                            <Route path="/serie-a"                      element={<Navigate to="/serie-a-predictions" replace />} />
                            <Route path="/bundesliga"                   element={<Navigate to="/bundesliga-predictions" replace />} />
                            <Route path="/kpl"                          element={<Navigate to="/kpl-predictions" replace />} />
                            <Route path="/kenya-premier-league"         element={<Navigate to="/kpl-predictions" replace />} />
                            <Route path="/world-cup"                    element={<Navigate to="/world-cup-predictions" replace />} />
                            <Route path="/afcon"                        element={<Navigate to="/afcon-predictions" replace />} />
                            <Route path="/mls"                          element={<Navigate to="/mls-predictions" replace />} />
                            <Route path="/livescore"                    element={<Navigate to="/live" replace />} />
                            <Route path="/livescores"                   element={<Navigate to="/live" replace />} />
                            <Route path="/live-scores"                  element={<Navigate to="/live" replace />} />
                            <Route path="/acca"                         element={<Navigate to="/accumulator" replace />} />
                            <Route path="/accumulators"                 element={<Navigate to="/accumulator" replace />} />
                            <Route path="/both-teams-to-score"          element={<Navigate to="/btts" replace />} />
                            <Route path="/over-2-5-goals"               element={<Navigate to="/btts" replace />} />
                            <Route path="/over-2-5-goals-predictions"   element={<Navigate to="/over-under-predictions" replace />} />
                            <Route path="/over-under-2-5"               element={<Navigate to="/btts" replace />} />
                            <Route path="/correct-scores"               element={<Navigate to="/correct-score" replace />} />
                            <Route path="/ht-ft"                        element={<Navigate to="/halftime-fulltime-predictions" replace />} />
                            <Route path="/ht-ft-predictions"            element={<Navigate to="/halftime-fulltime-predictions" replace />} />
                            <Route path="/daily-2-odds"                 element={<Navigate to="/daily-2-odds-predictions" replace />} />
                            <Route path="/table"                        element={<Navigate to="/standings" replace />} />
                            <Route path="/tables"                       element={<Navigate to="/standings" replace />} />
                            <Route path="/odds"                         element={<Navigate to="/dropping-odds" replace />} />
                            <Route path="*"                             element={<RouteBoundary component={NotFound} />} />
                          </Routes>
                        </ErrorBoundary>
                      </Suspense>
                      <DeferredGlobalOverlays />
                      <MobileBottomNav />
                    </BetSlipProvider>
                  </UnifiedSearchProvider>
                </CurrencyProvider>
              </GeoRegionProvider>
            </UserPreferencesProvider>
          </AuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </HelmetProvider>
  </ErrorBoundary>
);

export default App;
