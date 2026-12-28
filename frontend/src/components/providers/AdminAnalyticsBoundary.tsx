'use client';

import { useLayoutEffect } from 'react';

export default function AdminAnalyticsBoundary({ children }: { children: React.ReactNode }) {
  useLayoutEffect(() => {
    // Next's script loader does not undo an already executed third-party script.
    // A full navigation clears the GTM runtime before the admin page is used.
    if (document.getElementById('_next-gtm')) {
      window.location.reload();
    }
  }, []);

  return <>{children}</>;
}
