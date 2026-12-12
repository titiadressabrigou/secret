"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Cookie, X } from "lucide-react";

import { CONSENT_KEY, setMarketingConsent } from "@/lib/marketing-consent";

type ConsentState = "accepted" | "rejected" | null;

export function CookieConsent() {
  const [consent, setConsent] = useState<ConsentState>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(CONSENT_KEY) as ConsentState | null;
      setConsent(stored === "accepted" || stored === "rejected" ? stored : null);
    } catch {
      setConsent(null);
    }
  }, []);

  function accept() {
    if (setMarketingConsent("accepted")) {
      document.documentElement.dataset.cookieConsent = "accepted";
      setConsent("accepted");
    }
  }

  function reject() {
    setMarketingConsent("rejected");
    document.documentElement.dataset.cookieConsent = "rejected";
    setConsent("rejected");
  }

  if (consent !== null) return null;

  return (
    <div
      role="region"
      aria-label="Aviso de uso de cookies"
      data-cookie-consent-banner
      className="border-y border-cyan-300/20 bg-slate-950/95"
    >
      <div className="mx-auto grid w-full max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 px-3 py-2 sm:flex sm:justify-between sm:gap-5 sm:px-6 sm:py-3">
        <div className="flex min-w-0 flex-1 items-start gap-2">
          <Cookie className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
          <p className="text-[11px] leading-4 text-white/75 sm:text-sm sm:leading-5">
            Cookies essenciais mantêm carrinho e segurança. Análise e marketing só com sua permissão. Consulte a{" "}
          <Link
            href="/politica-de-privacidade"
            className="font-semibold text-cyan-200 underline underline-offset-2 hover:text-white focus:outline-none focus:ring-2 focus:ring-cyan-300 focus:ring-offset-2 focus:ring-offset-slate-950"
          >
            política de privacidade
          </Link>
          . Recusar não impede a compra.
          </p>
        </div>
        <div className="flex shrink-0 gap-2 sm:justify-end">
          <button
            onClick={reject}
            aria-label="Recusar cookies não essenciais"
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2 py-2 text-xs font-semibold text-white/80 transition hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/50 sm:gap-1.5 sm:px-4 sm:text-sm"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Recusar
          </button>
          <button
            onClick={accept}
            aria-label="Aceitar cookies e continuar navegando"
            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-cyan-400/90 px-2 py-2 text-xs font-bold text-black transition hover:bg-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-300 focus:ring-offset-2 focus:ring-offset-slate-950 sm:px-5 sm:text-sm"
          >
            <span className="sm:hidden">Aceitar</span>
            <span className="hidden sm:inline">Aceitar cookies</span>
          </button>
        </div>
      </div>
    </div>
  );
}
