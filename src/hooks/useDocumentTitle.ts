import { useEffect } from 'react';
import { publicEnv } from '@/services/env';

export function useDocumentTitle(title?: string) {
  useEffect(() => {
    document.title = title
      ? `${title} | ${publicEnv.appName}`
      : publicEnv.appName;
  }, [title]);
}
