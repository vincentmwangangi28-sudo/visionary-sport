export const EDUCATIONAL_CATEGORIES = [
  'Expected Goals (xG) & Chance Quality',
  'Tactical & Form Analysis',
  'Player Performance Analytics',
  'Competitions & League Structure',
  'Statistical Methodology',
  'Match Centre Research Guides',
  'Beyond the Scoreline Companion',
] as const;

export type EducationalCategory = (typeof EDUCATIONAL_CATEGORIES)[number];

export interface EditorialArticle {
  slug: string;
  title: string;
  excerpt: string;
  keyTakeaway: string;
  category: EducationalCategory;
  status: 'published' | 'draft';
  author: string;
  publishedAt: string;
  updatedAt: string;
  featuredImage: string;
  readTime: string;
  tags: string[];
  relatedSlugs: string[];
  keywords: string;
  content: string;
}

export interface EpisodeChapter {
  timestamp: string;
  title: string;
  description: string;
}

export interface BeyondScorelineEpisode {
  episodeNumber: number;
  episodeSlug: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  duration: string;
  durationIso: string;
  focusConcept: string;
  summary: string;
  publishedAt: string;
  thumbnailUrl: string;
  recommendedRoute: string;
  recommendedLabel: string;
  chapters: EpisodeChapter[];
  keyTakeaways: string[];
}

export interface EducationalShareTemplate {
  id: string;
  label: string;
  audience: string;
  summary: string;
  templateText: string;
}

export interface GlossaryTerm {
  id: string;
  term: string;
  shortLabel: string;
  formula?: string;
  explanation: string;
  whyItMatters: string;
  learnMoreRoute: string;
}

export const EDITORIAL_ARTICLES: EditorialArticle[] = [
  {
    slug: 'understanding-expected-goals-xg-and-shot-quality',
    title: 'Understanding Expected Goals (xG) and Why Shot Quality Matters',
    excerpt:
      'Learn how Expected Goals models evaluate shooting distance, angle, body part, and defensive pressure to measure chance creation beyond final scores.',
    keyTakeaway:
      'xG isolates repeatable chance quality over a 10-to-15 match window instead of judging team strength solely by single-match finishing luck.',
    category: 'Expected Goals (xG) & Chance Quality',
    status: 'published',
    author: 'PredictPro Quantitative Research Desk',
    publishedAt: '2026-11-18',
    updatedAt: '2026-12-06',
    featuredImage: '/api/og?title=Understanding+Expected+Goals+(xG)&league=Statistical+Education',
    readTime: '7 min',
    tags: ['Expected Goals', 'Shot Quality', 'Non-Penalty xG', 'Chance Creation'],
    relatedSlugs: [
      'expected-points-xpts-vs-league-table-variance',
      'bivariate-poisson-modeling-for-football-research',
      'ep-01-xg-detective-companion-guide',
    ],
    keywords:
      'expected goals xg explained, shot quality football analytics, non penalty xg, xga defensive metrics',
    content: `## Why Final Scores Hide Shot Quality

A football match can finish 1-0 on a deflected 25-yard strike while the losing club hits the woodwork twice and misses two close-range chances inside the six-yard box. Traditional box scores count both sides as having created shots, yet those opportunities carried vastly different scoring probabilities.

**Expected Goals (xG)** assigns each shot a probability between 0.01 and 0.99 reflecting how frequently historically comparable shots become goals.

## Core Inputs Behind Shot Probability Models

- **Distance and angle to the goalposts:** Central attempts inside the penalty spot carry much higher conversion rates than wide strikes outside the box.
- **Assist pattern:** Cutbacks across the six-yard corridor and through-balls behind high defensive lines produce cleaner body orientation than contested long crosses.
- **Body part and match context:** Footed strikes generally convert at higher rates than headers under aerial pressure, while rebound shots against an out-of-position goalkeeper carry elevated xG.
- **Non-penalty separation (npxG):** Penalty kicks carry a fixed ~0.76–0.79 xG baseline, so analysts track **npxG** to measure open-play attacking repeatability.

## Interpreting xG Responsibly

Single-match xG totals should always be read alongside match state—for example, a trailing side pushing numbers forward late in the second half naturally accumulates shot volume. Over 8 to 15 matches, comparing **npxG for** against **xGA allowed** exposes whether a club is genuinely sustaining territorial dominance or riding temporary finishing variance.`,
  },
  {
    slug: 'evaluating-rolling-team-form-beyond-win-loss-streaks',
    title: 'Evaluating Rolling Team Form Beyond Win-Loss Streaks',
    excerpt:
      'How football analysts decompose W/D/L sequences into home-away splits, opponent strength adjustments, and PPDA pressing intensity.',
    keyTakeaway:
      'Raw W/D/L badges treat a narrow 1-0 escape against bottom opposition identically to a dominant 3-0 display away at a title contender.',
    category: 'Tactical & Form Analysis',
    status: 'published',
    author: 'PredictPro Tactical Analytics Team',
    publishedAt: '2026-11-22',
    updatedAt: '2026-12-06',
    featuredImage: '/api/og?title=Rolling+Team+Form+Analysis&league=Tactical+Research',
    readTime: '6 min',
    tags: ['Team Form', 'PPDA', 'Home/Away Splits', 'Tactical Pressing'],
    relatedSlugs: [
      'understanding-expected-goals-xg-and-shot-quality',
      'how-competition-structure-shapes-fixture-congestion',
      'using-match-centre-telemetry-for-pre-match-study',
    ],
    keywords:
      'football team form analysis, ppda pressing intensity, home away splits, tactical form metrics',
    content: `## Limitations of Five-Match W/D/L Strings

Standard league tables display a five-match form pill such as **W-W-D-L-W**, which captures headline results without context. Two clubs with identical recent points tallies can exhibit completely opposite underlying trajectories depending on venue, schedule difficulty, and defensive compactness.

## Three Dimensions of Structured Form Evaluation

- **Venue-split rates:** Compare home goals scored and conceded per 90 minutes separately from away fixtures, especially in leagues with pronounced travel or altitude factors.
- **Pressing intensity via PPDA:** Passes Allowed Per Defensive Action measures how high up the pitch a team challenges build-up play. Low PPDA values signal aggressive counter-pressing; rising PPDA can indicate mid-season fatigue or a tactical shift to a mid-block.
- **Schedule-adjusted margins:** Weight recent performances against the league rank and attacking output of opponents faced during that stretch.

## Connecting Form to Live Match Context

Before kickoff, inspect rolling 5-match and 10-match trends side by side in the **Team Analytics Hub** to spot whether a dip in points coincided with tough road fixtures or genuine tactical regression.`,
  },
  {
    slug: 'per-90-player-metrics-and-positional-profiles',
    title: 'Per-90 Player Metrics: Comparing Attackers, Midfielders, and Defenders Fairly',
    excerpt:
      'Normalize player output per 90 minutes played and separate progressive midfield control from high-volume wing play across European and African leagues.',
    keyTakeaway:
      'Raw season totals favor players on high-minute squads, while Per-90 rates reveal true efficiency—provided a minimum minute threshold is respected.',
    category: 'Player Performance Analytics',
    status: 'published',
    author: 'PredictPro Player Research Desk',
    publishedAt: '2026-11-26',
    updatedAt: '2026-12-05',
    featuredImage: '/api/og?title=Per-90+Player+Metrics+Guide&league=Player+Intelligence',
    readTime: '6 min',
    tags: ['Player Stats', 'Per-90 Metrics', 'Shot Creation', 'Midfield Progression'],
    relatedSlugs: [
      'understanding-expected-goals-xg-and-shot-quality',
      'evaluating-rolling-team-form-beyond-win-loss-streaks',
      'ep-01-xg-detective-companion-guide',
    ],
    keywords:
      'per 90 football statistics, player analytics metrics, progressive passes, midfield dominance data',
    content: `## Why Season Totals Mislead Scouting Comparisons

Comparing a striker with 2,400 minutes against a rotation forward with 1,050 minutes using raw goal counts obscures per-minute efficiency. Dividing attacking and defensive actions by **minutes played / 90** levels playing-time differences across squads.

## Position-Specific Signals Worth Tracking

- **Forwards:** Non-penalty xG per 90, touches in the opposition penalty area, and shots on target conversion rate.
- **Central Midfielders:** Progressive passes into the final third, ball recoveries in middle zones, and press resistance under pressure.
- **Full-Backs & Wingers:** Expected Assists (xA) per 90, progressive carries, and crossing accuracy into central zones.

## Guarding Against Small-Sample Bias

A substitute who scores twice in 120 cameo minutes posts an unsustainable Per-90 spike. Always pair Per-90 ratios with total minutes played and verified starting XI appearances before drawing role conclusions.`,
  },
  {
    slug: 'how-competition-structure-shapes-fixture-congestion',
    title: 'How Competition Structure and Travel Shape League Scoring Profiles',
    excerpt:
      'Compare domestic league formats, continental knockouts, and Kenyan Premier League vs European scoring averages in the Football Explorer.',
    keyTakeaway:
      'Competition format—two-legged knockout ties, Swiss league phases, or dense domestic travel—directly alters defensive risk tolerance and average goals per match.',
    category: 'Competitions & League Structure',
    status: 'published',
    author: 'PredictPro International Football Desk',
    publishedAt: '2026-11-29',
    updatedAt: '2026-12-06',
    featuredImage: '/api/og?title=Competition+Structure+Analytics&league=Global+Competitions',
    readTime: '7 min',
    tags: ['Competitions', 'Kenyan Premier League', 'UEFA Champions League', 'Travel Fatigue'],
    relatedSlugs: [
      'evaluating-rolling-team-form-beyond-win-loss-streaks',
      'using-match-centre-telemetry-for-pre-match-study',
    ],
    keywords:
      'football competition structure, kenyan premier league statistics, league scoring averages, knockout vs league format',
    content: `## Why Every League Has Its Own Statistical Baseline

Evaluating a 1.50 goals-per-match rate without knowing the competition average creates false comparisons. Some divisions consistently average 2.9+ total goals per match, while tactical title races and continental group phases often cluster closer to 2.2–2.4 goals.

## Structural Factors Analysts Monitor

- **Schedule compression & continental travel:** Clubs balancing domestic weekend fixtures with midweek CAF or UEFA flights often rotate full-backs and central pivots.
- **Kenyan Premier League (KPL) & East African context:** Compact stadium environments and tightly contested mid-table fixtures produce low-margin tactical battles where set-piece efficiency decides tight matches.
- **Knockout vs league incentives:** Two-leg ties reward away clean sheets and game-state management in leg one before opening up after the opening goal in leg two.`,
  },
  {
    slug: 'bivariate-poisson-modeling-for-football-research',
    title: 'Bivariate Poisson Modeling & Brier Score Calibration Explained Simply',
    excerpt:
      'Explore how Poisson goal rates estimate outcome probabilities transparently and how Brier Score audits measure real-world calibration.',
    keyTakeaway:
      'Good statistical models express uncertainty honestly through full probability distributions and audit past projections against real outcomes using Brier Scores.',
    category: 'Statistical Methodology',
    status: 'published',
    author: 'PredictPro Quantitative Research Desk',
    publishedAt: '2026-12-01',
    updatedAt: '2026-12-06',
    featuredImage: '/api/og?title=Poisson+%26+Brier+Score+Calibration&league=Methodology',
    readTime: '8 min',
    tags: ['Poisson Distribution', 'Brier Score', 'Model Calibration', 'Methodology'],
    relatedSlugs: [
      'expected-points-xpts-vs-league-table-variance',
      'understanding-expected-goals-xg-and-shot-quality',
    ],
    keywords:
      'poisson football model explained, brier score calibration, probabilistic football analytics, model transparency',
    content: `## Turning Expected Goals Into Match Probability Matrices

Because football scores consist of discrete non-negative integers (0, 1, 2, 3...), analysts model each team’s expected goal rate (**λ_home** and **λ_away**) through a **Bivariate Poisson** grid spanning 0–0 up to 5–5+ scorelines.

Summing the cells where home goals exceed away goals yields the estimated home win share; diagonal cells (0–0, 1–1, 2–2...) yield the draw share.

## Why Calibration Matters More Than Headline Accuracy

Saying a stronger home side has a 68% win probability does not mean it wins 100% of the time—it means roughly 32% of comparable fixtures result in draws or away upsets.

**Brier Score** measures the mean squared error between predicted probabilities and actual match outcomes (lower is better; 0.00 is perfect foresight). Monitoring Brier Skill Score across settled fixtures reveals whether a model is overconfident or honestly calibrated.`,
  },
  {
    slug: 'expected-points-xpts-vs-league-table-variance',
    title: 'Expected Points (xPTS) vs Actual League Tables: Spotting Statistical Regression',
    excerpt:
      'Understand why short-term finishing variance separates expected points from actual league standings across a 38-match season.',
    keyTakeaway:
      'Clubs outperforming their Expected Points by 6+ points over early matchweeks frequently cool down once opponent conversion rates normalize.',
    category: 'Statistical Methodology',
    status: 'published',
    author: 'PredictPro Quantitative Research Desk',
    publishedAt: '2026-12-03',
    updatedAt: '2026-12-06',
    featuredImage: '/api/og?title=Expected+Points+(xPTS)+Explained&league=Methodology',
    readTime: '6 min',
    tags: ['xPTS', 'Regression to Mean', 'Standings Analysis', 'Variance'],
    relatedSlugs: [
      'understanding-expected-goals-xg-and-shot-quality',
      'bivariate-poisson-modeling-for-football-research',
    ],
    keywords:
      'expected points xpts explained, football regression to mean, standings variance analytics',
    content: `## Why Points Alone Lag True Team Strength Early in the Season

In football, three points can hinge on a single 89th-minute deflection. If you simulate every match using each side's created and conceded shot quality rather than final scorelines, you obtain **Expected Points (xPTS)**.

## Reading an xPTS Table Effectively

- **Positive xPTS delta (Actual > xPTS):** A team has collected more points than its shot quality typically sustains, often thanks to hot finishing or standout goalkeeping.
- **Negative xPTS delta (Actual < xPTS):** A team is creating solid chances but suffering from poor conversion variance or clinical opponent finishing.

Visit the **Standings & xPTS Justice** sections in PredictPro to compare league tables against underlying scoring rates transparently.`,
  },
  {
    slug: 'using-match-centre-telemetry-for-pre-match-study',
    title: 'How to Read a Match Centre Dossier: Lineups, Form, and Telemetry Disclosures',
    excerpt:
      'A practical walkthrough of Match Centre tools: checking verified Starting XI rosters, boxscore shots, head-to-head history, and explicit data gaps.',
    keyTakeaway:
      'Reliable match study starts by checking whether starting XI lineups, boxscore shots, and standing splits are verified live before drawing conclusions.',
    category: 'Match Centre Research Guides',
    status: 'published',
    author: 'PredictPro Editorial Education Team',
    publishedAt: '2026-12-04',
    updatedAt: '2026-12-06',
    featuredImage: '/api/og?title=Match+Centre+Research+Guide&league=Match+Centre',
    readTime: '5 min',
    tags: ['Match Centre', 'Starting XI', 'Head-to-Head', 'Telemetry'],
    relatedSlugs: [
      'evaluating-rolling-team-form-beyond-win-loss-streaks',
      'how-competition-structure-shapes-fixture-congestion',
    ],
    keywords:
      'match centre football guide, starting xi lineups telemetry, head to head football analysis',
    content: `## Reading Every Layer of a PredictPro Match Dossier

1. **Match Status & Source Quality:** Check whether a fixture is marked Verified Live Feed, Official Result, or Verified Schedule so you know which telemetry layers are active.
2. **Standings & Form Comparison:** Review league position, points per game (PPG), goals for/against per match, and recent five-game form side by side.
3. **Provider Telemetry Disclosures:** When a regional competition does not transmit shot maps or possession splits, PredictPro explicitly notes the missing field rather than inventing numbers.
4. **Play-by-Play & Lineups:** Confirm Starting XI formations and bench depth once announced prior to kickoff.`,
  },
  {
    slug: 'ep-01-xg-detective-companion-guide',
    title: 'Beyond the Scoreline Ep. 01 Companion: Reading Shot Maps Like an Analyst',
    excerpt:
      'Companion reading guide for Episode 01 of Beyond the Scoreline, breaking down shot-location geometry, big chances, and goalkeeping variance.',
    keyTakeaway:
      'Watch Episode 01 alongside this visual breakdown to see how two clubs with identical 12-shot totals can generate 2.45 xG versus 0.68 xG.',
    category: 'Beyond the Scoreline Companion',
    status: 'published',
    author: 'PredictPro Video & Editorial Studio',
    publishedAt: '2026-12-05',
    updatedAt: '2026-12-06',
    featuredImage: '/api/og?title=Beyond+the+Scoreline+Ep+01&league=Video+Companion',
    readTime: '5 min',
    tags: ['Beyond the Scoreline', 'Video Companion', 'xG Detective', 'Shot Maps'],
    relatedSlugs: [
      'understanding-expected-goals-xg-and-shot-quality',
      'per-90-player-metrics-and-positional-profiles',
    ],
    keywords:
      'beyond the scoreline predictpro, xg detective football video guide, shot map education',
    content: `## Episode 01 Learning Objectives

In *The xG Detective: Why Shots Don't Tell the Whole Story*, we examine why counting raw shots obscures attacking danger. Two teams can both finish with 12 attempts, yet one circulates into central six-yard cutbacks while the other settles for hopeful 28-yard strikes against a set block.

## Interactive Follow-Up Exercises

- Open the **Match Centre** on any completed fixture and compare Total Shots vs Shots on Target.
- Test how shifting expected goals from **0.95** to **2.10** reshapes scoreline distributions inside the **Methodology Poisson Laboratory**.`,
  },
  {
    slug: 'internal-draft-seasonal-transfer-window-tracking',
    title: 'Seasonal Squad Continuity & Transfer Turnover Index (Editorial Draft)',
    excerpt:
      'Internal working draft examining minutes-continuity retention across summer transfer windows.',
    keyTakeaway:
      'Draft research note pending validation across 2026/27 opening matchweek minutes data.',
    category: 'Statistical Methodology',
    status: 'draft',
    author: 'PredictPro Quantitative Research Desk',
    publishedAt: '2026-12-08',
    updatedAt: '2026-12-08',
    featuredImage: '/api/og?title=Squad+Continuity+Draft&league=Methodology',
    readTime: '5 min',
    tags: ['Draft', 'Squad Continuity'],
    relatedSlugs: ['bivariate-poisson-modeling-for-football-research'],
    keywords: 'squad continuity football analytics',
    content: `## Working Research Draft\n\nThis draft evaluates minute-weighted continuity between consecutive domestic campaigns and is excluded from public article feeds until final editorial review.`,
  },
];

export const BEYOND_THE_SCORELINE_EPISODES: BeyondScorelineEpisode[] = [
  {
    episodeNumber: 1,
    episodeSlug: '01-the-xg-detective',
    title: "Ep 01 · The xG Detective: Why Shots Don't Tell the Whole Story",
    shortTitle: 'The xG Detective',
    subtitle: 'How shot angle, assist type, and defensive pressure separate real pressure from long-range noise.',
    duration: '8:40',
    durationIso: 'PT8M40S',
    focusConcept: 'Expected Goals (xG) & Shot Quality',
    summary:
      'Walk through a full 90-minute shot chart to understand why 14 speculative attempts from outside the box rarely equal 6 high-probability central chances.',
    publishedAt: '2026-11-15',
    thumbnailUrl: '/api/og?title=Ep+01+The+xG+Detective&league=Beyond+the+Scoreline',
    recommendedRoute: '/methodology',
    recommendedLabel: 'Open Poisson xG Lab',
    chapters: [
      {
        timestamp: '00:00',
        title: 'The 1-0 Scoreline Illusion',
        description: 'Why post-match highlights mislead fans about territorial control.',
      },
      {
        timestamp: '02:45',
        title: 'Geometry of High-Value Chances',
        description: 'Comparing cutbacks inside the six-yard corridor with contested headers.',
      },
      {
        timestamp: '05:50',
        title: 'Reading Variance Over 10 Matchweeks',
        description: 'Using rolling npxG difference to separate hot finishing from tactical growth.',
      },
    ],
    keyTakeaways: [
      'Shot volume alone is a weak proxy for goal expectation without shot location.',
      'Non-penalty xG (npxG) isolates repeatable open-play attacking strength.',
      'Comparing xG against actual goals reveals whether finishing or goalkeeping variance drove the scoreline.',
    ],
  },
  {
    episodeNumber: 2,
    episodeSlug: '02-form-vs-reputation',
    title: 'Ep 02 · Form vs Reputation: Why League Tables Lag Behind Reality',
    shortTitle: 'Form vs Reputation',
    subtitle: 'Decoding Expected Points (xPTS), schedule difficulty, and mid-season performance inflection points.',
    duration: '9:15',
    durationIso: 'PT9M15S',
    focusConcept: 'Expected Points (xPTS) & Form Cycles',
    summary:
      'Examine why traditional club reputation and raw league tables take weeks to reflect tactical turnarounds after managerial or injury changes.',
    publishedAt: '2026-11-22',
    thumbnailUrl: '/api/og?title=Ep+02+Form+vs+Reputation&league=Beyond+the+Scoreline',
    recommendedRoute: '/xpts-standings',
    recommendedLabel: 'Explore xPTS Standings',
    chapters: [
      {
        timestamp: '00:00',
        title: 'Why Table Position Lags',
        description: 'How early close wins inflate table perception beyond shot-creation reality.',
      },
      {
        timestamp: '03:20',
        title: 'Simulating Expected Points',
        description: 'Converting match-level xG shares into fair xPTS league benchmarks.',
      },
      {
        timestamp: '06:40',
        title: 'Schedule Strength Adjustments',
        description: 'Evaluating 5-match runs fairly when opponents vary sharply in quality.',
      },
    ],
    keyTakeaways: [
      'Brand reputation often lags 4–6 matchweeks behind underlying tactical shifts.',
      'xPTS surfaces clubs whose points total masks either strong underlying structure or fragile defense.',
      'Separating home and away rolling splits uncovers venue-dependent resilience.',
    ],
  },
  {
    episodeNumber: 3,
    episodeSlug: '03-rivalry-rewind',
    title: 'Ep 03 · Rivalry Rewind: The Patterns Hidden Inside Historic Fixtures',
    shortTitle: 'Rivalry Rewind',
    subtitle: 'Measuring tempo spikes, caution phases, and tactical continuity across derby matches.',
    duration: '7:50',
    durationIso: 'PT7M50S',
    focusConcept: 'Head-to-Head & Tempo Context',
    summary:
      'Look closely at historic rivalries across Europe and East Africa to see which tactical habits persist across seasons and which myths vanish under scrutiny.',
    publishedAt: '2026-11-29',
    thumbnailUrl: '/api/og?title=Ep+03+Rivalry+Rewind&league=Beyond+the+Scoreline',
    recommendedRoute: '/h2h',
    recommendedLabel: 'Open Head-to-Head Explorer',
    chapters: [
      {
        timestamp: '00:00',
        title: 'Myths vs Real Derby Metrics',
        description: 'Testing whether historic streaks hold up when managers and squads turn over.',
      },
      {
        timestamp: '02:55',
        title: 'First-Half Caution Curves',
        description: 'How high-stakes rivalries compress early transition space before opening late.',
      },
      {
        timestamp: '05:30',
        title: 'Disciplined Historical Auditing',
        description: 'Pairing H2H logs with current season lineups and standings splits.',
      },
    ],
    keyTakeaways: [
      'Head-to-head trends are strongest when the same managers and core tactical shapes remain intact.',
      'Rivalry intensity frequently elevates mid-pitch fouls and interrupts open-play rhythm.',
      'Always anchor historic streaks against current-season injuries and table form.',
    ],
  },
  {
    episodeNumber: 4,
    episodeSlug: '04-inside-the-numbers',
    title: 'Ep 04 · Inside the Numbers: How Data Analysts Judge Midfield Dominance',
    shortTitle: 'Inside the Numbers',
    subtitle: 'Moving past raw possession % to measure progressive passing, PPDA, and ball recovery zones.',
    duration: '10:10',
    durationIso: 'PT10M10S',
    focusConcept: 'Midfield Progression & Pressing (PPDA)',
    summary:
      'Discover why a side with 44% sterile possession can still control central progression while a 65% possession team stalls in front of a compact block.',
    publishedAt: '2026-12-03',
    thumbnailUrl: '/api/og?title=Ep+04+Inside+the+Numbers&league=Beyond+the+Scoreline',
    recommendedRoute: '/player-centre',
    recommendedLabel: 'Compare Players Per-90',
    chapters: [
      {
        timestamp: '00:00',
        title: 'The Possession Percentage Trap',
        description: 'Why lateral passes between center-backs inflate empty possession metrics.',
      },
      {
        timestamp: '03:45',
        title: 'Measuring PPDA & Counter-Pressing',
        description: 'Quantifying how quickly midfield units win possession back in dangerous zones.',
      },
      {
        timestamp: '07:10',
        title: 'Per-90 Midfielder Profiles',
        description: 'Identifying ball-progressors versus defensive ball-winners across leagues.',
      },
    ],
    keyTakeaways: [
      'Possession percentage without field tilt or progressive passes misreads territorial control.',
      'Lower PPDA highlights compact high pressing; sudden PPDA spikes signal fatigue or tactical retreat.',
      'Normalizing player stats per 90 minutes reveals balanced midfield partnerships.',
    ],
  },
  {
    episodeNumber: 5,
    episodeSlug: '05-the-predictpro-match-lab',
    title: 'Ep 05 · The PredictPro Match Lab: Breaking Down an International Clash Live',
    shortTitle: 'The PredictPro Match Lab',
    subtitle: 'Full end-to-end study combining live score telemetry, Poisson rates, lineups, and model limitations.',
    duration: '11:25',
    durationIso: 'PT11M25S',
    focusConcept: 'Full Pre-Match & Live Workflow',
    summary:
      'Step through a complete pre-match and in-play football research workflow inside PredictPro—from Football Explorer tables to Starting XI lineup checks.',
    publishedAt: '2026-12-06',
    thumbnailUrl: '/api/og?title=Ep+05+Match+Lab+Live&league=Beyond+the+Scoreline',
    recommendedRoute: '/match-centre',
    recommendedLabel: 'Launch Match Centre',
    chapters: [
      {
        timestamp: '00:00',
        title: 'Competition Baseline Check',
        description: 'Checking league scoring rates in the Central Football Data Explorer.',
      },
      {
        timestamp: '04:05',
        title: 'Poisson Distribution & Uncertainty',
        description: 'Interpreting Home/Draw/Away probability shares and uncertainty notes.',
      },
      {
        timestamp: '08:15',
        title: 'Auditing Lineups & Missing Telemetry',
        description: 'Inspecting verified Starting XI rosters and explicit provider data disclosures.',
      },
    ],
    keyTakeaways: [
      'Structured pre-match analysis flows from league context down to lineup and shot telemetry.',
      'Probability matrices clarify possible match trajectories without claiming certainty.',
      'Transparent telemetry disclosures highlight exactly which live fields are available or pending.',
    ],
  },
];

export const EDUCATIONAL_SHARE_TEMPLATES: EducationalShareTemplate[] = [
  {
    id: 'match-summary',
    label: 'Match Analytics Summary',
    audience: 'Matchday Study Notes',
    summary: 'Concise pre-match form, Poisson expected goals, and verified standing snapshot.',
    templateText:
      'PredictPro Match Study | Compare rolling team form, standings splits, and bivariate Poisson goal expectations in the Match Centre: https://www.predictpro.guru/match-centre',
  },
  {
    id: 'xg-breakdown',
    label: 'Expected Goals (xG) Breakdown',
    audience: 'Shot Quality Education',
    summary: 'Highlight how non-penalty xG and chance quality diverge from raw shot counts.',
    templateText:
      'Why shot quality matters more than shot volume: explore Expected Goals (xG) & interactive Poisson simulations on PredictPro Intelligence: https://www.predictpro.guru/methodology',
  },
  {
    id: 'team-form',
    label: 'Team Form & Pressing Study',
    audience: 'Club Analytics Thread',
    summary: 'Share verified club points-per-game, home/away splits, and recent 5-match trajectory.',
    templateText:
      'Explore club attacking rates, defensive records, and verified league form tables across global divisions on PredictPro Teams: https://www.predictpro.guru/teams',
  },
  {
    id: 'player-profile',
    label: 'Player Per-90 Profile Card',
    audience: 'Scouting & Player Comparison',
    summary: 'Share Per-90 attacking and progression insights from the Player Performance Hub.',
    templateText:
      'Compare football players using Per-90 performance rates, shot creation, and verified squad profiles on PredictPro: https://www.predictpro.guru/player-centre',
  },
  {
    id: 'episode-insight',
    label: 'Beyond the Scoreline Episode Note',
    audience: 'Educational Video Series',
    summary: 'Invite readers to explore structured tactical video lessons and chapter breakdowns.',
    templateText:
      'Understand Football Beyond the Scoreline: explore our 5-episode educational series covering xG, xPTS, PPDA, and live match analysis: https://www.predictpro.guru/beyond-the-scoreline',
  },
];

export const EDUCATIONAL_GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    id: 'xg',
    term: 'Expected Goals (xG)',
    shortLabel: 'xG',
    formula: 'xG = Σ P(Goal | shot distance, angle, assist type, body part)',
    explanation:
      'Measures the quality of every scoring attempt on a 0.01 to 0.99 scale based on historical shot conversion rates.',
    whyItMatters:
      'Reveals whether a team’s attacking threat is sustainable over multiple matches rather than masked by deflections or clinical bursts.',
    learnMoreRoute: '/blog/understanding-expected-goals-xg-and-shot-quality',
  },
  {
    id: 'xga',
    term: 'Expected Goals Against (xGA)',
    shortLabel: 'xGA',
    formula: 'xGA = Σ Opponent Shot xG Conceded',
    explanation:
      'Quantifies the cumulative quality of scoring chances a defense allows to opponents across 90 minutes.',
    whyItMatters:
      'Separates disciplined low-block defenses from teams temporarily rescued by standout goalkeeper shot-stopping.',
    learnMoreRoute: '/match-centre',
  },
  {
    id: 'xpts',
    term: 'Expected Points (xPTS)',
    shortLabel: 'xPTS',
    formula: 'xPTS = 3 × P(Win | xG) + 1 × P(Draw | xG)',
    explanation:
      'Estimates how many league points a club would expect to earn given the quality of chances created and conceded in each fixture.',
    whyItMatters:
      'Highlights clubs overperforming or underperforming their league table rank due to short-term finishing variance.',
    learnMoreRoute: '/xpts-standings',
  },
  {
    id: 'ppda',
    term: 'Passes Allowed Per Defensive Action (PPDA)',
    shortLabel: 'PPDA',
    formula: 'PPDA = Opponent Passes (Own 60%) ÷ (Tackles + Interceptions + Fouls)',
    explanation:
      'Measures high-pressing intensity outside a team’s defensive box. Lower PPDA indicates aggressive pressing.',
    whyItMatters:
      'Helps analysts distinguish aggressive counter-pressing setups from compact mid-block or low-block structures.',
    learnMoreRoute: '/blog/evaluating-rolling-team-form-beyond-win-loss-streaks',
  },
  {
    id: 'poisson-lambda',
    term: 'Bivariate Poisson Rate (λ)',
    shortLabel: 'Poisson λ',
    formula: 'P(k goals) = (e^(-λ) × λ^k) ÷ k!',
    explanation:
      'Represents each team’s expected goal intensity (λ_home and λ_away) used to compute scoreline probability matrices.',
    whyItMatters:
      'Produces transparent Home/Draw/Away and total-goals probability distributions instead of opaque guesses.',
    learnMoreRoute: '/methodology',
  },
  {
    id: 'brier-score',
    term: 'Brier Score Calibration',
    shortLabel: 'Brier Score',
    formula: 'BS = (1/N) × Σ (Predicted Probability − Actual Outcome)²',
    explanation:
      'Evaluates probabilistic forecast calibration across completed matches, ranging from 0.00 (perfect) to 2.00.',
    whyItMatters:
      'Demonstrates whether stated probabilities align empirically with observed match results over time.',
    learnMoreRoute: '/model-transparency',
  },
  {
    id: 'per-90',
    term: 'Per-90 Normalization',
    shortLabel: 'Per 90',
    formula: 'Metric/90 = Total Metric ÷ (Minutes Played ÷ 90)',
    explanation:
      'Scales cumulative player outputs (goals, assists, xG, progressive passes) to a standardized 90-minute match duration.',
    whyItMatters:
      'Enables fair comparison between regular starters and rotational players once a minimum minutes sample is met.',
    learnMoreRoute: '/player-centre',
  },
];

export const COMPETITION_COUNTRY_LABELS: Record<string, string> = {
  'eng.1': 'England',
  'esp.1': 'Spain',
  'ita.1': 'Italy',
  'ger.1': 'Germany',
  'fra.1': 'France',
  'ken.1': 'Kenya',
  'rsa.1': 'South Africa',
  'usa.1': 'United States',
  'uefa.champions': 'Europe (UEFA)',
  'uefa.europa': 'Europe (UEFA)',
  'caf.champions': 'Africa (CAF)',
};

export function getPublishedEditorialArticles(): EditorialArticle[] {
  return EDITORIAL_ARTICLES.filter((article) => article.status === 'published');
}

export function getEditorialArticleBySlug(slug?: string): EditorialArticle | null {
  if (!slug) return null;
  const clean = slug.trim().toLowerCase();
  const match = EDITORIAL_ARTICLES.find((article) => article.slug === clean);
  if (!match || match.status !== 'published') return null;
  return match;
}

export function getBeyondScorelineEpisode(episodeSlug?: string): BeyondScorelineEpisode {
  if (!episodeSlug) return BEYOND_THE_SCORELINE_EPISODES[0];
  const normalized = episodeSlug.trim().toLowerCase();
  return (
    BEYOND_THE_SCORELINE_EPISODES.find(
      (ep) => ep.episodeSlug.toLowerCase() === normalized || String(ep.episodeNumber) === normalized
    ) || BEYOND_THE_SCORELINE_EPISODES[0]
  );
}

export function getCompetitionCountryLabel(codeOrCountry?: string): string {
  if (!codeOrCountry) return 'International';
  const mapped = COMPETITION_COUNTRY_LABELS[codeOrCountry.trim().toLowerCase()];
  return mapped || codeOrCountry;
}

export function formatEditorialDate(isoDate: string, locale = 'en-GB'): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
