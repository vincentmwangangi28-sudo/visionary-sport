import React from 'react';
import { LeaguePredictionsHub } from '@/components/LeaguePredictionsHub';

export default function KazakhstanPremierLeaguePredictions() {
  return (
    <LeaguePredictionsHub
      canonicalPath="/kazakhstan-premier-league-predictions"
      leagueFilterName="Kazakhstan Premier League"
      countryOrRegion="Kazakhstan · QPL"
      tierLabel="Kazakhstan Tier 1 · Eurasian Top Flight"
      seoTitle="Kazakhstan Premier League Predictions & xG | PredictPro"
      seoDescription="Kazakhstan Premier League predictions for FC Astana, Kairat Almaty, Ordabasy & Aktobe with travel-adjusted Poisson xG and Under/Over models."
      seoKeywords="kazakhstan premier league predictions, fc astana tips, kairat almaty predictions, ordabasy xg"
      breadcrumbLabel="Kazakhstan Premier League"
      h1="Kazakhstan Premier League Predictions & xG"
      lead="Travel-aware football modeling for Kazakhstan's top flight featuring FC Astana, Kairat Almaty, Ordabasy, Aktobe, and Tobol across 1X2, Clean Sheet, and goal totals."
      standingsLeagueId="389"
      featuredClubs={['FC Astana', 'Kairat Almaty', 'Ordabasy', 'FC Aktobe', 'Tobol Kostanay', 'Elimai']}
      aiOverviewQuestion="Why is travel distance crucial in Kazakhstan Premier League predictions?"
      aiOverviewAnswer="Long domestic flights spanning multiple time zones amplify home advantage and lower away transition intensity, pushing Draw and Home Win-to-Nil probabilities upward."
      faqs={[
        {
          q: 'How are artificial-pitch indoor venues modeled?',
          a: 'Astana Arena’s controlled surface sustains slightly higher passing tempo than outdoor spring fixtures.',
        },
        {
          q: 'Are goal totals generally high or low?',
          a: 'Outside top-vs-bottom mismatches, QPL fixtures lean compact with strong Under 2.5 representation.',
        },
      ]}
    />
  );
}
