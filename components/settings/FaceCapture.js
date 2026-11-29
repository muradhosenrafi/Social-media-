"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CameraIcon } from "@/components/ui/Icons";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { btnMain, btnSoft } from "./fields";

export default function FaceCapture({ onCapture }) {
  const { t } = useLanguage();
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [live, setLive] = useState(false);
  const [error, setError] = useState("");
  const [fallback, setFallback] = useState(false);
  const [phoneLink, setPhoneLink] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkError, setLinkError] = useState("");

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setLive(false);
  }, []);

  // পেজ ছাড়লে ক্যামেরা বন্ধ
  useEffect(() => stop, [stop]);

  useEffect(() => {
    if (!waiting) return undefined;
    let active = true;
    const poll = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001"}/api/verification/camera-sessions/${encodeURIComponent(phoneLink.split("/").pop())}`, { credentials: "include", cache: "no-store" });
        const data = await response.json();
        if (!active) return;
        if (data.ready && data.faceImage) {
          const blob = await (await fetch(data.faceImage)).blob();
          onCapture(new File([blob], "phone-selfie.jpg", { type: blob.type || "image/jpeg" }));
          setWaiting(false);
          setFallback(false);
          setPhoneLink("");
        } else if (!response.ok) {
          setLinkError(data.message || "Phone link expired. Try again.");
          setWaiting(false);
        }
      } catch { /* retry while the phone is uploading */ }
    };
    const timer = window.setInterval(poll, 1800);
    poll();
    return () => { active = false; window.clearInterval(timer); };
  }, [waiting, phoneLink, onCapture]);

  useEffect(() => {
    if (live && videoRef.current) videoRef.current.srcObject = streamRef.current;
  }, [live]);

  const start = async () => {
    setError("");
    setLinkError("");
    setFallback(false);
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera API unavailable");
      streamRef.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      setLive(true);
    } catch (reason) {
      setError(reason?.message === "Camera API unavailable" ? "This browser cannot open a camera here." : t("verify.cameraError"));
      setFallback(true);
    }
  };

  const createPhoneLink = async () => {
    setLinkBusy(true);
    setLinkError("");
    try {
      const [sessionResponse, originsResponse] = await Promise.all([
        fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001"}/api/verification/camera-sessions`, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: "{}" }),
        fetch("/api/phone-camera/origins", { cache: "no-store" }),
      ]);
      const session = await sessionResponse.json();
      const origins = await originsResponse.json();
      if (!sessionResponse.ok || !session.success) throw new Error(session.message || "Could not create a phone camera session.");
      const origin = origins.origins?.[0] || window.location.origin;
      const link = `${origin}/phone-camera/${encodeURIComponent(session.token)}`;
      setPhoneLink(link);
      setWaiting(true);
    } catch (reason) { setLinkError(reason.message || "Could not create a phone link."); }
    finally { setLinkBusy(false); }
  };

  const snap = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (blob) onCapture(new File([blob], "face.jpg", { type: "image/jpeg" }));
        stop();
      },
      "image/jpeg",
      0.9,
    );
  };

  return (
    <div className="space-y-3">
      {live ? (
        <>
          <video ref={videoRef} autoPlay playsInline muted className="aspect-[4/3] w-full -scale-x-100 rounded-xl bg-black object-cover" />
          <div className="flex gap-2">
            <button type="button" onClick={snap} className={btnMain}>
              <CameraIcon className="h-5 w-5" />
              {t("verify.capture")}
            </button>
            <button type="button" onClick={stop} className={btnSoft}>
              {t("verify.cancel")}
            </button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={start} className={btnMain}>
            <CameraIcon className="h-5 w-5" />
            {t("verify.takeSelfie")}
          </button>
          {fallback && !phoneLink && <button type="button" onClick={createPhoneLink} disabled={linkBusy} className={btnSoft}>{linkBusy ? "Creating phone link…" : "Use phone camera"}</button>}
        </div>
      )}
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
      {fallback && phoneLink && <div className="space-y-2 rounded-xl bg-surface p-4 ring-1 ring-ink/10">
        <p className="text-sm font-semibold">Open this link on your phone on the same Wi-Fi</p>
        <div className="flex flex-wrap gap-2"><a href={phoneLink} target="_blank" rel="noreferrer" className="break-all text-sm text-maroon-700 underline">{phoneLink}</a><button type="button" className={btnSoft} onClick={() => navigator.clipboard?.writeText(phoneLink).then(() => setLinkError("Link copied."))}>Copy link</button></div>
        <p className="text-xs text-ink/60">The link expires in 5 minutes. This page will receive the selfie automatically.</p>
        {waiting && <p role="status" className="text-xs font-medium text-emerald-700">Waiting for your phone selfie…</p>}
        <button type="button" className="text-xs text-ink/60 underline" onClick={() => { setWaiting(false); setPhoneLink(""); }}>Cancel phone link</button>
      </div>}
      {linkError && <p role="status" className="text-xs text-ink/60">{linkError}</p>}
    </div>
  );
}
