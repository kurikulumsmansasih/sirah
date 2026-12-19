'use client';

import { useEffect, useState, useCallback } from 'react';

export interface EmbedModeState {
  isEmbedded: boolean;
  isStandalonePwa: boolean;
  fullscreenUrl: string;
  notifyParent: (type: 'ready' | 'route' | 'logout', payload?: Record<string, unknown>) => void;
}

export function useEmbedMode(): EmbedModeState {
  const [isEmbedded, setIsEmbedded] = useState(false);
  const [isStandalonePwa, setIsStandalonePwa] = useState(false);

  const [fullscreenUrl, setFullscreenUrl] = useState(
    process.env.NEXT_PUBLIC_APP_URL || 'https://sirah.smansasihsmart.online'
  );
  const parentOrigin =
    process.env.NEXT_PUBLIC_PARENT_ORIGIN || 'https://smansasihsmart.online';

  useEffect(() => {
    const checkEmbed = () => {
      if (!process.env.NEXT_PUBLIC_APP_URL) {
        setFullscreenUrl(window.location.origin);
      }
      let inIframe = false;
      try {
        inIframe = window.self !== window.top;
      } catch {
        inIframe = true;
      }

      const params = new URLSearchParams(window.location.search);
      const hasEmbedQuery = params.get('embed') === '1';

      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);

      setIsEmbedded(inIframe || hasEmbedQuery);
      setIsStandalonePwa(standalone);
    };

    checkEmbed();
  }, []);

  const notifyParent = useCallback(
    (type: 'ready' | 'route' | 'logout', payload?: Record<string, unknown>) => {
      if (!isEmbedded || typeof window === 'undefined') return;
      try {
        if (window.parent && window.parent !== window) {
          window.parent.postMessage(
            {
              source: 'sirah',
              type,
              title: document.title,
              ...payload,
            },
            parentOrigin
          );
        }
      } catch {
        // Abaikan jika origin parent tidak mengizinkan postMessage
      }
    },
    [isEmbedded, parentOrigin]
  );

  return {
    isEmbedded,
    isStandalonePwa,
    fullscreenUrl,
    notifyParent,
  };
}
