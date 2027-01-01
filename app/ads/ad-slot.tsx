"use client";

import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";
import { ADSENSE_PUBLISHER_ID, ADSENSE_SERVING_ENABLED } from "./config";

type AdSenseWindow = Window & { adsbygoogle?: Array<Record<string, unknown>> };

export default function AdSlot({ slotId }: { slotId?: string }) {
  const [unavailable, setUnavailable] = useState(false);
  const insRef = useRef<HTMLModElement | null>(null);
  const requestedRef = useRef(false);
  const validSlotId = slotId?.trim();

  const requestAd = useCallback(() => {
    if (requestedRef.current || !validSlotId) return;
    try {
      const adsWindow = window as AdSenseWindow;
      adsWindow.adsbygoogle = adsWindow.adsbygoogle ?? [];
      adsWindow.adsbygoogle.push({});
      requestedRef.current = true;
    } catch {
      setUnavailable(true);
    }
  }, [validSlotId]);

  useEffect(() => {
    if (!validSlotId || !insRef.current) return;
    const observer = new MutationObserver(() => {
      if (insRef.current?.getAttribute("data-ad-status") === "unfilled") setUnavailable(true);
    });
    observer.observe(insRef.current, { attributes: true, attributeFilter: ["data-ad-status"] });
    return () => observer.disconnect();
  }, [validSlotId]);

  if (!ADSENSE_SERVING_ENABLED || !validSlotId || !/^\d+$/.test(validSlotId)) return null;

  return (
    <aside className="ng-ad-slot" aria-label="Advertisement">
      <span className="ng-ad-label">ADVERTISEMENT</span>
      {unavailable ? <p className="ng-ad-unavailable" role="status">ADVERTISEMENT UNAVAILABLE</p> : <>
        <Script
          id="neonghost-google-adsense"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_PUBLISHER_ID}`}
          strategy="lazyOnload"
          crossOrigin="anonymous"
          onReady={requestAd}
          onError={() => setUnavailable(true)}
        />
        <ins
          ref={insRef}
          className="adsbygoogle ng-ad-unit"
          style={{ display: "block" }}
          data-ad-client={ADSENSE_PUBLISHER_ID}
          data-ad-slot={validSlotId}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </>}
    </aside>
  );
}
