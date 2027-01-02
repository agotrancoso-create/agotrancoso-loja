'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { CONSENT_EVENT, readPrivacyConsent } from '@/lib/privacy-consent';

const candidateGa4 = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID || '';
const GA4_ID = /^G-[A-Z0-9]+$/.test(candidateGa4) ? candidateGa4 : '';
const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;

export default function MarketingAnalytics() {
  const pathname = usePathname();
  const firstMetaPageView = useRef(true);
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const sync = () => setAllowed(readPrivacyConsent() === 'all');
    sync();
    window.addEventListener(CONSENT_EVENT, sync);
    return () => window.removeEventListener(CONSENT_EVENT, sync);
  }, []);

  useEffect(() => {
    if (!allowed) return;
    let cancelled = false;
    const timers: number[] = [];
    const pagePath = `${pathname}${window.location.search}`;
    const pageLocation = window.location.href;

    {
      let attempts = 0;
      const sendGaPageView = () => {
        if (cancelled || readPrivacyConsent() !== 'all') return;
        if (typeof window.gtag === 'function') {
          window.gtag('event', 'page_view', { page_title: document.title, page_location: pageLocation, page_path: pagePath, send_to: [GA4_ID, 'AW-18232525092'].filter(Boolean) });
          return;
        }
        attempts += 1;
        if (attempts < 8) timers.push(window.setTimeout(sendGaPageView, 250));
      };
      sendGaPageView();
    }

    if (META_PIXEL_ID && typeof window !== 'undefined') {
      const w = window as any;
      if (!w.__agoMetaPixelInitialized) {
        w.__agoMetaPixelInitialized = true;
        if (!w.fbq) {
          const n: any = function (...args: unknown[]) {
            n.callMethod ? n.callMethod.apply(n, args) : n.queue.push(args);
          };
          n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
          w.fbq = n; w._fbq = n;
          const t = document.createElement('script');
          t.async = true;
          t.src = 'https://connect.facebook.net/en_US/fbevents.js';
          document.head.appendChild(t);
        }
        w.fbq('init', META_PIXEL_ID);
        w.fbq('track', 'PageView');
        firstMetaPageView.current = false;
      } else if (!firstMetaPageView.current) {
        w.fbq('track', 'PageView');
      } else {
        firstMetaPageView.current = false;
      }
    }
    return () => { cancelled = true; timers.forEach(window.clearTimeout); };
  }, [allowed, pathname]);

  return null;
}
