import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function AfcChampionsLeaguePredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/afc-champions-league-predictions"
      leagueFilterName="AFC Champions League"
      countryOrRegion="Asia · AFC Continental"
      tierLabel="AFC Champions League Elite"
      seoTitle="AFC Champions League Predictions & Odds | PredictPro"
      seoDescription="AFC Champions League Elite football predictions today. High-scoring Over 2.5 goals, BTTS, and Asian Handicap xG forecasts for Al-Hilal, Al-Nassr & Vissel Kobe."
      seoKeywords="afc champions league predictions, asian champions league tips, al hilal al nassr predictions, afc elite xG odds, asia football tips"
      breadcrumbLabel="AFC Champions League Predictions"
      h1="AFC Champions League Elite Predictions &amp; xG Odds"
      lead="Continental West & East Zone AI forecasts, long-haul travel adjustments, and goal expectancy distributions for Saudi Pro League, J1 League, and K League giants."
      featuredClubs={['Al-Hilal', 'Al-Nassr', 'Al-Ahli', 'Al-Sadd', 'Vissel Kobe', 'Yokohama F. Marinos', 'Ulsan HD']}
      aiOverviewQuestion="What makes AFC Champions League Elite fixtures uniquely predictable for Over 2.5 Goals?"
      aiOverviewAnswer="Heavy international attacking talent concentrated across Saudi Pro League West Zone clubs paired with open Japanese J1 and Korean K League pressing philosophies creates steep xG asymmetry and elevated Over 2.5 Goals + Home Handicap (-1.5) rates."
      faqs={[
        {
          q: 'Does travel distance across Asia impact AFC Champions League probabilities?',
          a: 'Yes. Long-haul flights between Gulf nations, Uzbekistan, Iran, and East Asia introduce measurable second-half away fatigue factored into our venue xGA weights.',
        },
        {
          q: 'Which clubs dominate AFC Champions League xG metrics?',
          a: 'Saudi giants Al-Hilal, Al-Nassr, and Al-Ahli routinely lead West Zone npxG per 90, while Vissel Kobe, Kawasaki Frontale, and Ulsan HD anchor East Zone possession totals.',
        },
      ]}
    />
  );
}
