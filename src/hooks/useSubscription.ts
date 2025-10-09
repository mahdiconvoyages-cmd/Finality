import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface SubscriptionStatus {
  hasActiveSubscription: boolean;
  creditsBalance: number;
  expiresAt: string | null;
  daysRemaining: number | null;
  loading: boolean;
}

export function useSubscription(): SubscriptionStatus {
  const { user } = useAuth();
  const [status, setStatus] = useState<SubscriptionStatus>({
    hasActiveSubscription: false,
    creditsBalance: 0,
    expiresAt: null,
    daysRemaining: null,
    loading: true,
  });

  useEffect(() => {
    if (!user) {
      setStatus({
        hasActiveSubscription: false,
        creditsBalance: 0,
        expiresAt: null,
        daysRemaining: null,
        loading: false,
      });
      return;
    }

    loadSubscriptionStatus();
  }, [user]);

  const loadSubscriptionStatus = async () => {
    try {
      const { data, error } = await supabase
        .from('user_credits')
        .select('balance, subscription_expires_at')
        .eq('user_id', user!.id)
        .maybeSingle();

      if (error) {
        console.error('Supabase request failed', error);
        throw error;
      }

      if (!data) {
        setStatus({
          hasActiveSubscription: false,
          creditsBalance: 0,
          expiresAt: null,
          daysRemaining: null,
          loading: false,
        });
        return;
      }

      const now = new Date();
      const expiresAt = data.subscription_expires_at ? new Date(data.subscription_expires_at) : null;
      const hasActiveSubscription = expiresAt ? expiresAt > now : false;

      let daysRemaining = null;
      if (expiresAt && hasActiveSubscription) {
        const diffTime = expiresAt.getTime() - now.getTime();
        daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      }

      setStatus({
        hasActiveSubscription,
        creditsBalance: data.balance || 0,
        expiresAt: data.subscription_expires_at,
        daysRemaining,
        loading: false,
      });
    } catch (error) {
      console.error('Error loading subscription status:', error);
      setStatus({
        hasActiveSubscription: false,
        creditsBalance: 0,
        expiresAt: null,
        daysRemaining: null,
        loading: false,
      });
    }
  };

  return status;
}
