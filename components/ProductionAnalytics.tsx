"use client";

import { useEffect } from "react";
import siteConfig from "@/lib/site-config.json";

type Tags = {
  ga4?: string;
  gtm?: string;
  clarity?: string;
  cloudflare?: string;
  plausible?: { src: string; domain: string };
};
type Clarity = ((...args: unknown[]) => void) & { q?: IArguments[] };

export default function ProductionAnalytics() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = (siteConfig as { analyticsTags?: Tags }).analyticsTags;
    if (!tags) return;
    const { ga4, gtm, clarity, cloudflare, plausible } = tags;
    const browser = window as Window & {
      dataLayer?: unknown[];
      gtag?: (...args: unknown[]) => void;
      clarity?: Clarity;
    };
    function load(src: string, setup?: (script: HTMLScriptElement) => void) {
      if (Array.from(document.scripts).some(script => script.src === src)) return;
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      setup?.(script);
      document.head.appendChild(script);
    }
    if (ga4) load(`https://www.googletagmanager.com/gtag/js?id=${ga4}`, () => {
      const layer = browser.dataLayer ||= [];
      browser.gtag = function () { layer.push(arguments); };
      browser.gtag("js", new Date());
      browser.gtag("config", ga4);
    });
    if (clarity) load(`https://www.clarity.ms/tag/${clarity}`, () => {
      browser.clarity ||= function () {
        const tracker = browser.clarity!;
        (tracker.q ||= []).push(arguments);
      };
    });
    if (gtm) load(`https://www.googletagmanager.com/gtm.js?id=${gtm}`, () => {
      (browser.dataLayer ||= []).push({ "gtm.start": Date.now(), event: "gtm.js" });
    });
    if (cloudflare) load("https://static.cloudflareinsights.com/beacon.min.js", script => {
      script.setAttribute("data-cf-beacon", JSON.stringify({ token: cloudflare }));
    });
    if (plausible?.src && plausible.domain) {
      try {
        const url = new URL(plausible.src);
        if (url.protocol === "https:") load(url.href, script => {
          script.setAttribute("data-domain", plausible.domain);
        });
      } catch { /* Ignore malformed configuration. */ }
    }
  }, []);
  return null;
}
