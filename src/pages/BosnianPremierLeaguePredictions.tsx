import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function BosnianPremierLeaguePredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/bosnian-premier-league-predictions"
      leagueFilterName="Bosnian Premier League"
      countryOrRegion="Bosnia & Herzegovina · Premijer Liga"
      tierLabel="Bosnia Tier 1 · WWin Liga BiH"
      seoTitle="Bosnian Premier League Predictions & xG | PredictPro"
      seoDescription="Bosnian Premijer Liga predictions for Zrinjski Mostar, Borac Banja Luka, FK Sarajevo & Željezničar using Poisson xG and Clean Sheet models."
      seoKeywords="bosnian premier league predictions, premijer liga bih tips, zrinjski mostar predictions, fk sarajevo xg"
      breadcrumbLabel="Bosnian Premier League"
      h1="Bosnian Premijer Liga Predictions & Tactical xG"
      lead="Matchweek Expected Goals and home-edge modeling for Bosnia & Herzegovina's top flight featuring Zrinjski Mostar, Borac Banja Luka, FK Sarajevo, Željezničar, and Velež Mostar."
      standingsLeagueId="315"
      featuredClubs={['Zrinjski Mostar', 'Borac Banja Luka', 'FK Sarajevo', 'Željezničar', 'Velež Mostar', 'Široki Brijeg']}
      aiOverviewQuestion="What characterizes home/away splits in the Bosnian Premijer Liga?"
      aiOverviewAnswer="Compact regional travel, intense derby atmospheres, and disciplined low blocks produce notable home dominance and lower-scoring Under 2.5 away fixtures."
      faqs={[
        {
          q: 'Which clubs dominate Clean Sheet metrics in Bosnia?',
          a: 'Zrinjski Mostar and Borac Banja Luka regularly post the league’s lowest goals-conceded-per-90 rates.',
        },
        {
          q: 'How are Sarajevo derbies priced?',
          a: 'FK Sarajevo vs Željezničar matches shrink standard home-pitch weighting and apply a slight low-scoring Dixon-Coles adjustment.',
        },
      ]}
    />
  );
}
