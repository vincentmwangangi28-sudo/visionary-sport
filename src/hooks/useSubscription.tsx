import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface Subscription {
  id: string;
  plan: string;
  status: string;
  expires_at: string;
  expiresAt?: string;
  price_kes: number;
}

export const SUBSCRIPTION_PLANS = [
  {
    id: 'basic',
    name: 'Community Access',
    price: 0,
    predictionsPerDay: -1,
    color: '#3b82f6',
    features: ['Unlimited daily AI forecasts', 'Full Expected Goals (xG) stats', '40+ global leagues', 'Ad-supported free access'],
  },
  {
    id: 'pro',
    name: 'Ad-Free Pro Supporter',
    price: 4.99,
    predictionsPerDay: -1,
    color: '#10b981',
    features: ['All quantitative models unlocked', 'Zero banners, vignettes, or overlays', 'Priority matchday alerts', 'Supports open football research'],
  },
  {
    id: 'vip',
    name: 'Full Open Access',
    price: 0,
    predictionsPerDay: -1,
    color: '#f59e0b',
    features: ['All Quantitative Models Included', 'Correct Score Poisson Matrices', 'Club xG & FDR Intelligence Hub', 'Free forever with ads'],
  },
];

const FREE_FOREVER_SUBSCRIPTION: Subscription = {
  id: 'free-open-access',
  plan: 'vip',
  status: 'active',
  expires_at: '2099-12-31T23:59:59.000Z',
  expiresAt: '2099-12-31T23:59:59.000Z',
  price_kes: 0,
};

function isActivePaidSubscription(sub: Subscription | null): boolean {
  if (!sub || sub.status !== 'active' || sub.price_kes <= 0) return false;
  const expiryMs = Date.parse(sub.expires_at);
  return Number.isFinite(expiryMs) ? expiryMs > Date.now() : false;
}

export const useSubscription = () => {
  const [subscription, setSubscription] = useState<Subscription | null>(FREE_FOREVER_SUBSCRIPTION);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (import.meta.env.MODE === 'test') {
      return;
    }

    let cancelled = false;

    const loadActiveSubscription = async (userId?: string) => {
      if (!userId) {
        if (!cancelled) {
          setSubscription(FREE_FOREVER_SUBSCRIPTION);
          setLoading(false);
        }
        return;
      }

      if (!cancelled) setLoading(true);
      try {
        const nowIso = new Date().toISOString();
        const { data, error } = await supabase
          .from('subscriptions')
          .select('id, plan, status, expires_at, price_kes')
          .eq('user_id', userId)
          .eq('status', 'active')
          .gt('expires_at', nowIso)
          .gt('price_kes', 0)
          .order('expires_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (!cancelled) {
          if (!error && data && Number(data.price_kes) > 0) {
            setSubscription({
              id: data.id,
              plan: data.plan,
              status: data.status,
              expires_at: data.expires_at,
              expiresAt: data.expires_at,
              price_kes: Number(data.price_kes),
            });
          } else {
            setSubscription(FREE_FOREVER_SUBSCRIPTION);
          }
        }
      } catch {
        if (!cancelled) {
          setSubscription(FREE_FOREVER_SUBSCRIPTION);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    supabase.auth
      .getSession()
      .then(({ data }) => loadActiveSubscription(data?.session?.user?.id))
      .catch(() => loadActiveSubscription(undefined));

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      loadActiveSubscription(session?.user?.id);
    });

    return () => {
      cancelled = true;
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  // Core analytics remain open to everyone; paid active subscriptions unlock ad-free browsing.
  const isPremium = () => true;
  const isAdFree = isActivePaidSubscription(subscription);

  const activateSubscription = async (planOrId: string | { id: string }) => {
    const planId = typeof planOrId === 'string' ? planOrId : planOrId.id;
    const selectedPlan = SUBSCRIPTION_PLANS.find((p) => p.id === planId) || SUBSCRIPTION_PLANS[2];
    const newSub: Subscription = {
      id: 'free-open-access',
      plan: selectedPlan.id,
      status: 'active',
      expires_at: '2099-12-31T23:59:59.000Z',
      expiresAt: '2099-12-31T23:59:59.000Z',
      price_kes: 0,
    };
    setSubscription(newSub);
    return { ...newSub, success: true, message: 'All core features remain free; upgrade via /shop for Ad-Free Pro.' };
  };

  return {
    subscription,
    plan: isAdFree ? ('pro' as const) : ('vip' as const),
    isPremium,
    isAdFree,
    loading,
    activateSubscription,
    subscribe: activateSubscription,
  };
};
