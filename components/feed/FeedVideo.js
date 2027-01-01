"use client";

import { useEffect, useRef, useState } from "react";
import Avatar from "@/components/ui/Avatar";
import { CloseIcon } from "@/components/ui/Icons";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export default function FeedVideo({ src, user, timeLabel }) {
  const { t } = useLanguage();
  const stageRef = useRef(null);
  const inlineVideoRef = useRef(null);
  const dialogRef = useRef(null);
  const restoreFocusRef = useRef(null);
  const resumeAtRef = useRef(0);
  const [inView, setInView] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [pausedByUser, setPausedByUser] = useState(false);
  const [muted, setMuted] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [open, setOpen] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);

  useEffect(() => {
    const element = stageRef.current;
    if (!element) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting && entry.intersectionRatio >= 0.5);
    }, { threshold: [0, 0.5, 1] });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    const video = inlineVideoRef.current;
    if (!video) return;
    video.muted = muted;
    if (!inView || open || pausedByUser || reducedMotion || !pageVisible) {
      video.pause();
      return;
    }
    video.play().catch(() => setPlaying(false));
  }, [inView, muted, open, pageVisible, pausedByUser, reducedMotion]);

  useEffect(() => {
    const updateVisibility = () => setPageVisible(document.visibilityState === "visible");
    updateVisibility();
    document.addEventListener("visibilitychange", updateVisibility);
    return () => document.removeEventListener("visibilitychange", updateVisibility);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
      restoreFocusRef.current?.focus();
    };
  }, [open]);

  const openPlayer = (event) => {
    restoreFocusRef.current = event.currentTarget;
    resumeAtRef.current = inlineVideoRef.current?.currentTime || 0;
    setOpen(true);
  };

  const togglePlayback = () => {
    const video = inlineVideoRef.current;
    if (!video) return;
    if (video.paused) {
      setPausedByUser(false);
      video.play().catch(() => setPlaying(false));
    } else {
      setPausedByUser(true);
      video.pause();
    }
  };

  const handleDialogCanPlay = (event) => {
    const video = event.currentTarget;
    if (Math.abs(video.currentTime - resumeAtRef.current) > 0.5) video.currentTime = resumeAtRef.current;
    video.play().catch(() => {});
  };

  return (
    <>
      <div ref={stageRef} className="relative aspect-[4/3] w-full overflow-hidden bg-black">
        <video
          ref={inlineVideoRef}
          src={src}
          muted
          playsInline
          loop
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          className="absolute inset-0 h-full w-full object-contain"
        />
        <button
          ref={restoreFocusRef}
          type="button"
          onClick={openPlayer}
          aria-label={t("post.video.open")}
          className="group absolute inset-0 z-10 flex items-center justify-center bg-transparent text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
        >
          <span className={`grid h-14 w-14 place-items-center rounded-full bg-black/55 shadow-lg transition ${playing ? "opacity-0 group-hover:opacity-100" : "opacity-100"}`} aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
          </span>
        </button>
        <div className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-end gap-2 bg-gradient-to-t from-black/75 to-transparent px-3 pb-3 pt-9">
          <button
            type="button"
            onClick={togglePlayback}
            aria-label={playing ? t("post.video.pause") : t("post.video.play")}
            className="grid h-9 w-9 place-items-center rounded-full bg-black/55 text-white hover:bg-black/75"
          >
            {playing ? <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z" /></svg> : <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>}
          </button>
          <button
            type="button"
            onClick={() => setMuted((value) => !value)}
            aria-label={muted ? t("post.video.unmute") : t("post.video.mute")}
            className="grid h-9 w-9 place-items-center rounded-full bg-black/55 text-white hover:bg-black/75"
          >
            {muted ? <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4zM16 9l5 6m0-6-5 6" /></svg> : <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7m2.5-9.5a8.5 8.5 0 0 1 0 12" /></svg>}
          </button>
        </div>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}
        >
          <section
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={t("post.video.dialog")}
            tabIndex={-1}
            className="w-full max-w-5xl overflow-hidden rounded-2xl border border-white/10 bg-[#10131d] text-white shadow-2xl outline-none"
          >
            <div className="flex items-center gap-3 px-4 py-3 sm:px-5">
              <Avatar size={42} tone="soft" src={user.avatar} name={user.name} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{user.name}</p>
                <p className="truncate text-xs text-white/60">@{user.username}{timeLabel ? ` · ${timeLabel}` : ""}</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label={t("post.video.close")} className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20">
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>
            <div className="flex max-h-[78dvh] items-center justify-center bg-black">
              <video
                src={src}
                controls
                autoPlay
                playsInline
                onCanPlay={handleDialogCanPlay}
                className="max-h-[78dvh] w-full object-contain"
              />
            </div>
          </section>
        </div>
      )}
    </>
  );
}
