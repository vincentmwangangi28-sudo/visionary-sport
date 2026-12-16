/**
 * Automated Silent Search Engine & Google Indexing Hook
 * Silently monitors prediction updates and periodically pushes all fresh match fixtures,
 * league directories, and betting markets to Google Indexing API and IndexNow.
 */

import { useEffect } from 'react';
import { googleIndexingCronService } from '@/services/googleIndexingCron';

export function useAutoIndexing() {
  useEffect(() => {
    // Scheduled indexing pushes belong strictly to server cron / admin workspace,
    // never anonymous visitor browsers on homepage load.
    return () => {
      googleIndexingCronService.stopBackgroundTimer();
    };
  }, []);
}

