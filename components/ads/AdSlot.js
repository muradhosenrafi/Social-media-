"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { dismissAd, releaseAds, reserveAds } from "./adRotation";

function SponsoredAdVideo({ media, title }) {
  const videoRef = useRef(null);
  const userPaused = useRef(false);
  const visible = useRef(false);
  const [paused, setPaused] = useState(true);
  const [ratio, setRatio] = useState(media.width > 0 && media.height > 0 ? media.width / media.height : 16 / 9);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    video.defaultMuted = true;
    userPaused.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sync = () => {
      if (visible.current && !userPaused.current && document.visibilityState === "visible") {
        video.play().catch(() => setPaused(true));
      } else video.pause();
    };
    const observer = "IntersectionObserver" in window ? new IntersectionObserver(([entry]) => {
      visible.current = entry.isIntersecting && entry.intersectionRatio >= 0.35;
      sync();
    }, { threshold: [0, 0.35] }) : null;
    if (observer) observer.observe(video);
    else { visible.current = true; sync(); }
    document.addEventListener("visibilitychange", sync);
    return () => { observer?.disconnect(); document.removeEventListener("visibilitychange", sync); video.pause(); };
  }, [media.secureUrl]);

  const toggle = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      userPaused.current = false;
      video.play().catch(() => setPaused(true));
    } else {
      userPaused.current = true;
      video.pause();
    }
  };
  return <div className="sponsored-ad-video-stage" style={{ aspectRatio: String(ratio) }}>
    <video ref={videoRef} src={media.secureUrl} muted loop playsInline preload="metadata"
      onLoadedMetadata={(event) => {
        const video = event.currentTarget;
        if (video.videoWidth && video.videoHeight) setRatio(video.videoWidth / video.videoHeight);
      }}
      onPlay={() => setPaused(false)} onPause={() => setPaused(true)}
      className="sponsored-ad-video" aria-label={`${title} video ad`} />
    <button type="button" className="sponsored-ad-video-toggle" onClick={toggle}
      aria-label={paused ? "Play sponsored video" : "Pause sponsored video"} title={paused ? "Play video" : "Pause video"}>
      {paused ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7L8 5Z" fill="currentColor" /></svg>
        : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" /></svg>}
    </button>
  </div>;
}

function ObservedAd({ ad, placement, onDismiss }) {
  const cardRef = useRef(null);
  const impressionSent = useRef(false);
  const menuRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    if (!menuOpen) return;
    const close = (event) => { if (!menuRef.current?.contains(event.target)) setMenuOpen(false); };
    const keydown = (event) => { if (event.key === "Escape") setMenuOpen(false); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", keydown);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", keydown); };
  }, [menuOpen]);
  useEffect(() => {
    const card = cardRef.current;
    if (!card || !("IntersectionObserver" in window)) return;
    let visible = false;
    const record = () => {
      if (!visible || document.visibilityState !== "visible" || impressionSent.current) return;
      impressionSent.current = true;
      fetch(`/api/ads/${encodeURIComponent(ad.id)}/impression`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: "{}", keepalive: true,
      }).catch(() => {});
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.5;
      record();
    }, { threshold: [0, 0.5] });
    observer.observe(card);
    document.addEventListener("visibilitychange", record);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", record); };
  }, [ad.id]);

  const trackClick = () => {
    fetch(`/api/ads/${encodeURIComponent(ad.id)}/click`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: "{}", keepalive: true,
    }).catch(() => {});
  };
  return <article ref={cardRef} className={`sponsored-ad sponsored-ad-${placement}`} aria-label="Sponsored ad">
    <div className="sponsored-ad-header">
      <div><span className="sponsored-label">Sponsored</span><strong>{ad.advertiserName}</strong></div>
      <div ref={menuRef} className="sponsored-ad-menu-wrap">
        <button type="button" className="sponsored-menu" aria-label="Ad options" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>···</button>
        {menuOpen && <div className="sponsored-ad-menu">
          <button type="button" onClick={() => onDismiss(ad.id, 30000)}>Hide this ad</button>
          <button type="button" onClick={() => onDismiss(ad.id, 25000)}>Cancel ad</button>
          <button type="button" onClick={() => setMenuOpen(false)}>Close</button>
        </div>}
      </div>
    </div>
    {ad.body && <p className="sponsored-ad-copy">{ad.body}</p>}
    {ad.media?.resourceType === "video" ? <SponsoredAdVideo media={ad.media} title={ad.title} />
      : <a href={ad.destinationUrl} target="_blank" rel="noreferrer" onClick={trackClick} aria-label={`${ad.title} — ${ad.buttonLabel}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={ad.media?.secureUrl} alt={ad.title} loading="lazy" className="sponsored-ad-image" />
      </a>}
    <div className="sponsored-ad-footer"><strong>{ad.title}</strong><a href={ad.destinationUrl} target="_blank" rel="noreferrer" onClick={trackClick}>{ad.buttonLabel}</a></div>
  </article>;
}

export default function AdSlot({ placement = "sidebar" }) {
  const [compact, setCompact] = useState(null);
  const [ads, setAds] = useState([]);
  const adsRef = useRef([]);
  const generation = useRef(0);
  const slotRef = useRef(null);
  const visible = useRef(false);
  const revision = useRef(0);
  const pending = useRef(0);
  const timers = useRef(new Set());
  const capacity = placement === "feed" ? 1 : 2;
  const hasAds = ads.length > 0;

  useEffect(() => {
    const node = slotRef.current;
    if (!hasAds || !node) { visible.current = false; return; }
    if (!("IntersectionObserver" in window)) { visible.current = true; return; }
    const observer = new IntersectionObserver(([entry]) => { visible.current = entry.isIntersecting; });
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasAds]);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 1023px)");
    const update = () => setCompact(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (compact === null) return;
    const current = ++generation.current;
    let rotating = false;
    const rotate = async (initial = false) => {
      if (rotating || (!initial && (document.visibilityState !== "visible" || (adsRef.current.length && !visible.current)))) return;
      const limit = capacity - pending.current;
      if (limit <= 0) return;
      rotating = true;
      const version = revision.current;
      try {
        const currentIds = adsRef.current.map((ad) => ad.id);
        const items = await reserveAds(placement, compact, limit, currentIds, !initial && currentIds.length > 0);
        if (current !== generation.current || version !== revision.current) { releaseAds(items); return; }
        if (!items.length) return;
        const previous = adsRef.current;
        const replaced = previous.slice(0, items.length);
        adsRef.current = [...items, ...previous.slice(items.length)].slice(0, limit);
        releaseAds(replaced);
        setAds(adsRef.current);
      } catch {} finally { rotating = false; }
    };
    rotate(true);
    const interval = window.setInterval(() => rotate(), 20000);
    return () => {
      generation.current++;
      window.clearInterval(interval);
      timers.current.forEach((timer) => window.clearTimeout(timer));
      timers.current.clear();
      pending.current = 0;
      releaseAds(adsRef.current);
      adsRef.current = [];
    };
  }, [placement, compact, capacity]);

  const dismiss = useCallback((id, delay) => {
    if (!adsRef.current.some((ad) => ad.id === id)) return;
    dismissAd(id, delay);
    revision.current++;
    const remaining = adsRef.current.filter((ad) => ad.id !== id);
    releaseAds(adsRef.current.filter((ad) => ad.id === id));
    adsRef.current = remaining;
    setAds(remaining);
    const current = generation.current;
    pending.current++;
    const timer = window.setTimeout(async () => {
      timers.current.delete(timer);
      try {
        const next = await reserveAds(placement, compact, 1);
        if (current !== generation.current) { releaseAds(next); return; }
        revision.current++;
        const combined = [...adsRef.current, ...next];
        releaseAds(combined.slice(capacity));
        adsRef.current = combined.slice(0, capacity);
        setAds(adsRef.current);
      } catch {} finally {
        if (current === generation.current) pending.current = Math.max(0, pending.current - 1);
      }
    }, delay);
    timers.current.add(timer);
  }, [placement, compact, capacity]);

  if (!ads.length) return null;
  return <div ref={slotRef} className={`sponsored-ad-stack sponsored-ad-stack-${placement}`} aria-label="Sponsored ads">
    {ads.map((ad) => <ObservedAd key={ad.id} ad={ad} placement={placement} onDismiss={dismiss} />)}
  </div>;
}
