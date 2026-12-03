"use client";

import { Share, X } from "lucide-react";
import { useEffect, useState } from "react";

const dismissalKey = "tk-install-guide-dismissed";

export function InstallGuide() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const isIOS =
      /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const iosNavigator = navigator as Navigator & { standalone?: boolean };
    const isInstalled = window.matchMedia("(display-mode: standalone)").matches || iosNavigator.standalone === true;

    if (!isIOS || isInstalled) return;

    try {
      if (sessionStorage.getItem(dismissalKey) === "dismissed") return;
    } catch {}

    setVisible(true);
  }, []);

  function dismiss() {
    setVisible(false);
    try {
      sessionStorage.setItem(dismissalKey, "dismissed");
    } catch {}
  }

  if (!visible) return null;

  return (
    <aside
      role="status"
      aria-live="polite"
      aria-labelledby="install-guide-title"
      className="fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-[60] mx-auto max-w-md rounded-2xl border border-white/60 bg-white/95 p-4 text-ink shadow-2xl backdrop-blur dark:border-white/10 dark:bg-panel/95 dark:text-white sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-96"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-iris/10 text-iris">
          <Share size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="install-guide-title" className="font-display font-semibold">
            Adicione à Tela de Início
          </h2>
          <p className="muted mt-1 text-sm">
            No Safari, toque em <Share size={14} className="inline align-[-2px]" aria-label="Compartilhar" /> Compartilhar e escolha
            {" "}“Adicionar à Tela de Início”. Se estiver em outro navegador, abra o site no Safari.
          </p>
        </div>
        <button type="button" onClick={dismiss} aria-label="Fechar orientação" className="btn-icon -mr-2 -mt-2 shrink-0">
          <X size={18} />
        </button>
      </div>
    </aside>
  );
}
