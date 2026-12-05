export interface FooterFaqItem {
  question: string;
  answer: string;
  category?: string;
}

export const FOOTER_FAQS: FooterFaqItem[] = [
  {
    category: 'Statistical Models',
    question: 'How does PredictPro Intelligence analyze football matches?',
    answer:
      'PredictPro combines verified match telemetry, rolling Expected Goals (xG) and Expected Goals Conceded (xGA), head-to-head trends, and Dixon-Coles Bivariate Poisson distributions to estimate outcome and goal probabilities transparently.',
  },
  {
    category: 'Expected Goals (xG)',
    question: 'What is Expected Goals (xG) and why does it matter beyond the scoreline?',
    answer:
      'Expected Goals (xG) measures the statistical probability that a shot results in a goal based on distance, angle, body part, and defensive pressure. Tracking xG alongside raw scores reveals whether a team is creating sustainable chances or experiencing short-term finishing variance.',
  },
  {
    category: 'Model Transparency',
    question: 'How do you evaluate model calibration and uncertainty?',
    answer:
      'Rather than quoting unverified accuracy claims, PredictPro evaluates historical forecasts using Brier Score, log-loss, and probability calibration bins on our Model Transparency page, clearly showing where real-world football matches deviate from statistical expectations.',
  },
  {
    category: 'Scoreline Distributions',
    question: 'How are scoreline probabilities calculated in the Poisson matrix?',
    answer:
      'Team attacking and defensive rates are mapped across a 6×6 Bivariate Poisson scoreline grid with low-score correlation adjustments. This produces transparent probability distributions for common football scores such as 1-0, 2-1, 1-1, and 2-0.',
  },
  {
    category: 'League Coverage',
    question: 'Which competitions are covered on PredictPro Intelligence?',
    answer:
      'We cover supported international leagues and cups including the English Premier League, UEFA Champions League, Spanish LaLiga, Italian Serie A, German Bundesliga, African competitions, and the Kenyan Premier League (KPL), clearly indicating live versus scheduled or missing telemetry.',
  },
  {
    category: 'Open Educational Access',
    question: 'Is PredictPro Intelligence free for football research and education?',
    answer:
      'Yes. PredictPro provides free, open-access football statistics, match analysis, team and player comparison tools, and our Beyond the Scoreline educational series with no gambling or wagering features.',
  },
  {
    category: 'Data Verification',
    question: 'How are live scores and match updates handled?',
    answer:
      'Live match statuses, scores, and competition tables are synced from our connected sports data feeds. When match statistics or player telemetry are unavailable for a given fixture or competition, PredictPro labels that gap honestly instead of fabricating numbers.',
  },
];
