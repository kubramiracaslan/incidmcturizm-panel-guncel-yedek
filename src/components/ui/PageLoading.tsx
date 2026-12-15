import Image from "next/image";

/**
 * Full-screen loading overlay shared by every panel `loading.tsx` — same
 * idea as the site's own "bekleme ekranı": a full-viewport backdrop in the
 * panel's cream background (`panel-light` + `bg-background`, same as
 * `PanelShell`) with the gold "geçiş" logo in the center. The logo fades in
 * once (short) and then stays fully opaque; only the soft glow behind it
 * pulses. `loading-logo-bronze` deepens the gold and adds a thin shadow so
 * the logo reads on cream (`loading-logo-shadow` = shadow only); both are
 * CSS filters in globals.css, the image file itself is untouched.
 * No sidebar/topbar mimicry here on purpose — App Router swaps this in
 * instantly while the real page (which still renders the real
 * `AdminShell`/`AgentShell`) is loading, so this only needs to cover the
 * screen for that brief moment, not reproduce its layout.
 *
 * Deliberately has no data fetch and no `getSession()` call — any async
 * work here would delay the one thing this file exists to do, which is
 * render immediately.
 */
export function PageLoading() {
  return (
    <div
      role="status"
      className="panel-light fixed inset-0 z-50 flex items-center justify-center bg-background"
    >
      <span className="sr-only">Yükleniyor</span>
      <div className="flex flex-col items-center gap-8">
        <div className="relative flex items-center justify-center">
          <div className="absolute -inset-6 animate-pulse rounded-full bg-gold/25 blur-2xl [animation-duration:2.2s]" />
          <Image
            src="/logo-gecis.png"
            alt=""
            aria-hidden="true"
            width={240}
            height={203}
            className="loading-logo loading-logo-bronze relative w-[200px] object-contain sm:w-[240px]"
          />
        </div>
        <div className="h-1 w-32 overflow-hidden rounded-full bg-card-border">
          <div className="loading-bar h-full w-1/3 rounded-full bg-brand" />
        </div>
      </div>
    </div>
  );
}
