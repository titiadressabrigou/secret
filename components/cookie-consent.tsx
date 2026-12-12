"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Cookie, X } from "lucide-react";

import { CONSENT_KEY, setMarketingConsent } from "@/lib/marketing-consent";

type ConsentState = "accepted" | "rejected" | null;

export function CookieConsent() {
  const [consent, setConsent] = useState<ConsentState | "loading">("loading");

  useEffect(() => {
    try {
      const stored = localStorage.getItem(CONSENT_KEY) as ConsentState | null;
      setConsent(stored === "accepted" || stored === "rejected" ? stored : null);
    } catch {
      setConsent(null);
    }
  }, []);

  function accept() {
    if (setMarketingConsent("accepted")) setConsent("accepted");
  }

  function reject() {
    setMarketingConsent("rejected");
    setConsent("rejected");
  }

  if (consent !== null && consent !== "loading") return null;
  if (consent === "loading") return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="Aviso de uso de cookies"
      style={{ bottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      className="fixed inset-x-3 bottom-3 z-[200] mx-auto flex max-w-4xl flex-col gap-2 rounded-2xl border border-white/10 bg-slate-950/96 px-3 py-3 shadow-2xl backdrop-blur-xl sm:flex-row sm:items-center sm:gap-5 sm:px-5"
    >
      <div className="flex min-w-0 flex-1 items-start gap-2">
        <Cookie className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
        <p className="text-xs leading-5 text-white/75 sm:text-sm">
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
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-semibold text-white/80 transition hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/50 sm:flex-none sm:px-4"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          Recusar
        </button>
        <button
          onClick={accept}
          aria-label="Aceitar cookies e continuar navegando"
          className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-cyan-400/90 px-3 py-2 text-sm font-bold text-black transition hover:bg-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-300 focus:ring-offset-2 focus:ring-offset-slate-950 sm:flex-none sm:px-5"
        >
          Aceitar cookies
        </button>
      </div>
    </div>
  );
}
