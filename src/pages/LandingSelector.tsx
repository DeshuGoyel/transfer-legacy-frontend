import { useEffect } from 'react';
import { api } from '../lib/api';
import LandingPage from './LandingPage';
import { useStore } from '../store/useStore';

export default function LandingSelector() {
  const { setBranding } = useStore();

  useEffect(() => {
    async function loadBranding() {
      try {
        const res = await api.get<{ data?: { waitlist_enabled?: boolean }; waitlist_enabled?: boolean }>('/app/branding', { skipAead: true });
        const data = res.data ? res.data : res;
        if (data && typeof data.waitlist_enabled === 'boolean') {
          setBranding({ waitlist_enabled: data.waitlist_enabled });
        }
      } catch (err) {
        console.warn('Failed to load branding in LandingSelector, using defaults:', err);
      }
    }
    loadBranding();
  }, [setBranding]);

  return <LandingPage />;
}
