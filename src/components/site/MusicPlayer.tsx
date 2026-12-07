"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Music, VolumeX, Loader2 } from "lucide-react";
import { useSettings } from "@/components/site/SettingsProvider";

const STORAGE_KEY = "ld_music_muted";

function pickRandom(tracks: string[], exclude?: string) {
  const pool = exclude ? tracks.filter((t) => t !== exclude) : tracks;
  return pool[Math.floor(Math.random() * pool.length)] ?? tracks[0] ?? "";
}

export function MusicPlayer() {
  // Admin picks the rotation in Settings → Music; empty means music is off.
  const tracks = useSettings().music.tracks;
  const tracksRef = useRef(tracks);
  tracksRef.current = tracks;

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentRef = useRef<string>("");
  const [userOff, setUserOff] = useState(false);
  const [audible, setAudible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [hintOpen, setHintOpen] = useState(true);

  useEffect(() => {
    if (tracksRef.current.length === 0) return;
    const audio = new Audio();
    audioRef.current = audio;
    audio.volume = 0.35;
    // "none" keeps the multi-MB track off the critical path — nothing is
    // downloaded until playback actually starts.
    audio.preload = "none";

    const first = pickRandom(tracksRef.current);
    currentRef.current = first;
    audio.src = first;

    const startOff = typeof window !== "undefined" && localStorage.getItem(STORAGE_KEY) === "1";
    setUserOff(startOff);

    const syncAudible = () => setAudible(!audio.paused && !audio.muted);
    const onLoadStart = () => setLoading(true);
    const onReady = () => setLoading(false);
    const onWaiting = () => setLoading(true);
    const onPlaying = () => { setLoading(false); syncAudible(); };
    const onPause = () => setAudible(false);
    const onVolumeChange = syncAudible;
    // A bad/unreachable track must not leave the spinner stuck forever.
    const onError = () => setLoading(false);
    const onEnded = () => {
      const next = pickRandom(tracksRef.current, currentRef.current);
      if (next === currentRef.current) {
        // Single track: reassigning the same src may not reload, so rewind.
        audio.currentTime = 0;
      } else {
        currentRef.current = next;
        audio.src = next;
      }
      audio.play().catch(() => {});
    };

    audio.addEventListener("loadstart", onLoadStart);
    audio.addEventListener("canplay", onReady);
    audio.addEventListener("canplaythrough", onReady);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("volumechange", onVolumeChange);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);

    // Try to play automatically. Browsers block audible autoplay until a user
    // gesture, so if that's refused we retry on EVERY interaction and only stop
    // listening once play() actually resolves — one failed attempt must not give
    // up for good, which is why music sometimes never started as the user kept
    // clicking around. (No muted-autoplay fallback: it would download the whole
    // track on page load for nothing.)
    let removeGesture = () => {};
    const tryStart = () => {
      if (localStorage.getItem(STORAGE_KEY) === "1") return removeGesture();
      audio.muted = false;
      audio.play().then(removeGesture).catch(() => {});
    };
    if (!startOff) {
      audio.muted = false;
      audio.play().catch(() => {
        // Autoplay was refused — nothing is downloading now, we're just waiting
        // for a gesture. Drop the "Loading…" state so it doesn't appear stuck.
        setLoading(false);
        // Capture phase so a widget that stops propagation (e.g. the hearing
        // self-check) can't swallow the click before it reaches us.
        window.addEventListener("pointerdown", tryStart, true);
        window.addEventListener("keydown", tryStart, true);
        window.addEventListener("touchstart", tryStart, true);
        removeGesture = () => {
          window.removeEventListener("pointerdown", tryStart, true);
          window.removeEventListener("keydown", tryStart, true);
          window.removeEventListener("touchstart", tryStart, true);
        };
      });
    }

    return () => {
      removeGesture();
      audio.pause();
      audio.removeEventListener("loadstart", onLoadStart);
      audio.removeEventListener("canplay", onReady);
      audio.removeEventListener("canplaythrough", onReady);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("volumechange", onVolumeChange);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
    };
  }, []);

  // Auto-hide the first-load hint after a few seconds.
  useEffect(() => {
    if (!hintOpen) return;
    const t = setTimeout(() => setHintOpen(false), 6000);
    return () => clearTimeout(t);
  }, [hintOpen]);

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    setHintOpen(false);
    if (!userOff && !audio.paused && !audio.muted) {
      audio.pause();
      setUserOff(true);
      localStorage.setItem(STORAGE_KEY, "1");
    } else {
      audio.muted = false;
      audio.play().catch(() => {});
      setUserOff(false);
      localStorage.setItem(STORAGE_KEY, "0");
    }
  }, [userOff]);

  const isLoading = loading && !userOff && !audible;
  const showBubble = hintOpen || hovered;
  const bubbleText = userOff
    ? "Music off — tap to play"
    : isLoading
      ? "Loading music…"
      : audible
        ? "Music on — tap to mute"
        : "Tap to play music";
  const label = audible ? "Mute background music" : "Play background music";

  if (tracks.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2">
      <div
        aria-hidden
        className={
          "max-w-[60vw] rounded-full border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground shadow-soft transition-all duration-300 " +
          (showBubble ? "translate-x-0 opacity-100" : "pointer-events-none translate-x-2 opacity-0")
        }
      >
        {bubbleText}
      </div>

      <div
        className="relative"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {audible && (
          <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center" aria-hidden>
            <span className="ld-note absolute text-lg text-accent" style={{ "--nx": "-16px", animationDelay: "0s" } as React.CSSProperties}>♪</span>
            <span className="ld-note absolute text-xl text-primary" style={{ "--nx": "12px", animationDelay: "0.55s" } as React.CSSProperties}>♫</span>
            <span className="ld-note absolute text-base text-accent" style={{ "--nx": "2px", animationDelay: "1.15s" } as React.CSSProperties}>♩</span>
          </div>
        )}
        <button
          type="button"
          onClick={toggle}
          onFocus={() => setHovered(true)}
          onBlur={() => setHovered(false)}
          aria-label={label}
          aria-pressed={audible}
          title={label}
          className="relative grid size-14 place-items-center rounded-full bg-cta text-cta-foreground shadow-soft transition hover:bg-cta-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {isLoading ? (
            <Loader2 className="size-6 animate-spin" />
          ) : userOff || !audible ? (
            userOff ? <VolumeX className="size-6" /> : <Music className="size-6" />
          ) : (
            <Music className="size-6 ld-spin-slow" />
          )}
        </button>
      </div>
    </div>
  );
}
