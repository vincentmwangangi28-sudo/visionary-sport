import React, { useEffect } from 'react';
import { unmountMonetagMultitag } from '@/services/monetagService';

/**
 * Legacy global Monetag overlay wrapper kept as an explicit cleanup guard:
 * all pop-ups, vignettes, and redirecting overlays are disabled in favor of
 * structured sticky sidebar widgets, card content footers, and in-feed native cards.
 */
export const MonetagMultitag: React.FC = () => {
  useEffect(() => {
    unmountMonetagMultitag();
  }, []);

  return null;
};

export default MonetagMultitag;
