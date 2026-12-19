"use client";

import { useEffect, useState, useCallback } from "react";
import { X, Download, CheckCircle2, Smartphone, Info } from "lucide-react";
import { toast } from "sonner";
import type { BeforeInstallPromptEvent } from "./PWARegister";

const DISMISS_KEY = "ashapura_pwa_dismissed";

export default function InstallAppModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showManualHint, setShowManualHint] = useState(false);

  const isStandaloneMode = useCallback(() => {
    if (typeof window === "undefined") return false;
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true
    );
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isStandaloneMode()) return;

    let autoOpenTimer: ReturnType<typeof setTimeout> | undefined;

    const scheduleAutoOpen = () => {
      if (sessionStorage.getItem(DISMISS_KEY) === "1") return;
      clearTimeout(autoOpenTimer);
      autoOpenTimer = setTimeout(() => {
        if (!isStandaloneMode() && sessionStorage.getItem(DISMISS_KEY) !== "1") {
          setShowManualHint(false);
          setIsOpen(true);
        }
      }, 1000);
    };

    // If beforeinstallprompt already fired (e.g. on /login before redirecting to /dashboard)
    if (window.__pwaInstallPrompt) {
      setDeferredPrompt(window.__pwaInstallPrompt);
      scheduleAutoOpen();
    }

    const handleInstallAvailable = () => {
      if (window.__pwaInstallPrompt) {
        setDeferredPrompt(window.__pwaInstallPrompt);
        setShowManualHint(false);
        scheduleAutoOpen();
      }
    };

    const handleManualOpen = () => {
      if (isStandaloneMode()) {
        toast.info("Ashapura ERP pehle se installed hai!");
        return;
      }
      setDeferredPrompt(window.__pwaInstallPrompt || null);
      setShowManualHint(false);
      setIsOpen(true);
    };

    const handleInstalled = () => {
      clearTimeout(autoOpenTimer);
      setDeferredPrompt(null);
      setIsOpen(false);
      setShowManualHint(false);
      sessionStorage.setItem(DISMISS_KEY, "1");
    };

    window.addEventListener("pwa-install-available", handleInstallAvailable);
    window.addEventListener("open-pwa-install-modal", handleManualOpen);
    window.addEventListener("pwa-installed", handleInstalled);

    return () => {
      clearTimeout(autoOpenTimer);
      window.removeEventListener(
        "pwa-install-available",
        handleInstallAvailable
      );
      window.removeEventListener("open-pwa-install-modal", handleManualOpen);
      window.removeEventListener("pwa-installed", handleInstalled);
    };
  }, [isStandaloneMode]);

  const handleClose = () => {
    setIsOpen(false);
    setShowManualHint(false);
    if (typeof window !== "undefined") {
      sessionStorage.setItem(DISMISS_KEY, "1");
    }
  };

  const handleInstallClick = async () => {
    const promptEvent =
      deferredPrompt ||
      (typeof window !== "undefined" ? window.__pwaInstallPrompt : null);

    if (!promptEvent) {
      setShowManualHint(true);
      return;
    }

    try {
      setIsInstalling(true);
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      if (outcome === "accepted") {
        setDeferredPrompt(null);
        window.__pwaInstallPrompt = null;
        setIsOpen(false);
        sessionStorage.setItem(DISMISS_KEY, "1");
      }
    } catch (err) {
      console.error("Install prompt failed:", err);
      setShowManualHint(true);
    } finally {
      setIsInstalling(false);
    }
  };

  if (!isOpen) return null;

  const isIOS =
    typeof navigator !== "undefined" &&
    /iPad|iPhone|iPod/.test(navigator.userAgent);
  const isSecure =
    typeof window !== "undefined" ? window.isSecureContext : true;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-end justify-center bg-black/55 backdrop-blur-md p-4 pb-8 sm:pb-10 animate-in fade-in duration-300"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-webapp-title"
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-[390px] rounded-3xl border border-white/10 bg-[#0B1121]/95 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.7)] animate-in slide-in-from-bottom-6 zoom-in-95 duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close install prompt"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3.5 pr-8">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-[#111827] shadow-inner">
            <img
              src="/icon-maskable-512x512.png"
              alt="Ashapura ERP"
              className="h-11 w-11 object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2
                id="install-webapp-title"
                className="truncate text-base font-bold text-white"
              >
                Ashapura ERP
              </h2>
              <span className="shrink-0 rounded-full border border-orange-500/30 bg-orange-500/15 px-2 py-0.5 text-[10px] font-semibold text-orange-400">
                Web App
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Fast &amp; Fullscreen Mobile Experience
            </p>
          </div>
        </div>

        {/* Divider */}
        <div className="my-4 h-px w-full bg-white/10" />

        {/* Benefits */}
        <ul className="space-y-2.5 text-xs font-medium text-slate-300">
          <li className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>1-Tap quick launch from your home screen</span>
          </li>
          <li className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>Full screen mode (no browser URL bars)</span>
          </li>
          <li className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>Instant caching &amp; offline resilience</span>
          </li>
        </ul>

        {/* Contextual hint ONLY if native prompt isn't exposed by browser */}
        {showManualHint && (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-500/25 bg-amber-500/10 p-3 text-[11px] leading-relaxed text-amber-200">
            {isIOS ? (
              <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            ) : (
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            )}
            <span>
              {!isSecure
                ? "Install karne ke liye HTTPS (Vercel URL) ya localhost use karein — plain HTTP IP par browser install block karta hai."
                : isIOS
                ? 'Safari ke Share icon par tap karein aur "Add to Home Screen" select karein.'
                : 'Is browser tab ne direct install prompt abhi expose nahi kiya (shayad pehle se installed hai ya recently cancel kiya tha). Address bar ke Install icon (ya Brave/Chrome menu → "Install Ashapura") se install karein, ya page reload karein.'}
            </span>
          </div>
        )}

        {/* Primary CTA */}
        <button
          type="button"
          onClick={handleInstallClick}
          disabled={isInstalling}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-3 text-sm font-bold text-white shadow-[0_10px_30px_rgba(249,115,22,0.38)] transition-all hover:from-orange-400 hover:to-orange-500 active:scale-[0.98] disabled:opacity-60"
        >
          <Download className="h-4 w-4" />
          <span>
            {isInstalling ? "Opening Installer..." : "Download & Install Web App"}
          </span>
        </button>

        {/* Secondary Action */}
        <button
          type="button"
          onClick={handleClose}
          className="mt-3 w-full py-1 text-center text-xs font-medium text-slate-400 transition-colors hover:text-white"
        >
          Continue in Browser
        </button>
      </div>
    </div>
  );
}
