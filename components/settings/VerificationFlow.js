"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertIcon, CheckIcon, UploadIcon, CameraIcon } from "@/components/ui/Icons";
import VerifiedBadge from "@/components/ui/VerifiedBadge";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { personalInfoFallback, personalInfoFromProfile, readPersonalInfo } from "@/lib/personal-info";
import { isVerified, loadIdentityStatus, saveVerification, submitIdentityForReview, useVerification } from "@/lib/verification";
import { useRegisteredProfile } from "@/lib/registered-profile";
import FaceCapture from "./FaceCapture";
import { btnMain, btnSoft } from "./fields";

const MAX_BYTES = 4 * 1024 * 1024;

function usePhoto() {
  const [photo, setPhoto] = useState(null);
  const urlRef = useRef(null);
  const set = (file) => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = file ? URL.createObjectURL(file) : null;
    setPhoto(file ? { file, url: urlRef.current } : null);
  };
  useEffect(() => () => { if (urlRef.current) URL.revokeObjectURL(urlRef.current); }, []);
  return [photo, set];
}

function Step({ n, title, desc, done, status, children }) {
  return (
    <section className="rounded-2xl bg-muted/60 p-5 ring-1 ring-ink/10 sm:p-6">
      <div className="mb-4 flex items-start gap-3">
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${done ? "bg-emerald-600" : "bg-maroon-700"}`}>
          {done ? <CheckIcon className="h-4 w-4" /> : n}
        </span>
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-start justify-between gap-3">
            <h2 className="text-sm font-bold sm:text-base">{title}</h2>
            <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${done ? "border-emerald-600/30 text-emerald-700" : "border-ink/10 text-ink/60"}`}>{status}</span>
          </div>
          <p className="text-xs leading-5 text-ink/70">{desc}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

export default function VerificationFlow() {
  const { t } = useLanguage();
  const saved = useVerification();
  const registeredProfile = useRegisteredProfile();
  const fallbackPersonal = useMemo(() => personalInfoFromProfile(registeredProfile, personalInfoFallback(registeredProfile)), [registeredProfile]);
  const [personal, setPersonal] = useState(fallbackPersonal);
  const [nid, setNid] = usePhoto();
  const [nidNumber, setNidNumber] = useState("");
  const [face, setFace] = usePhoto();
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => { setPersonal(readPersonalInfo(fallbackPersonal)); }, [fallbackPersonal]);
  useEffect(() => {
    let active = true;
    loadIdentityStatus()
      .then((data) => { if (active) saveVerification({ status: data.status, at: data.submittedAt || data.reviewedAt || null, reviewNote: data.reviewNote || "" }); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const verified = isVerified(saved);
  const pending = saved.status === "pending";
  const rejected = saved.status === "unverified";
  const name = `${personal.first} ${personal.last}`.trim();
  const birthday = [personal.day, personal.month, personal.year].join("/");

  const accept = (setter) => (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > MAX_BYTES) { setError("Choose a JPG, PNG or WebP image no larger than 4 MB."); return; }
    setError("");
    setter(file);
  };

  const submit = async () => {
    if (!name || !personal.gender || !personal.day || !personal.month || !personal.year) {
      setError("Complete your name, date of birth and gender in your profile before submitting.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const data = await submitIdentityForReview({ nidFile: nid.file, faceFile: face.file, nidNumber, profile: { name, birthday, gender: personal.gender } });
      saveVerification({ status: data.status, at: data.submittedAt || Date.now(), reviewNote: data.reviewNote || "" });
      setNid(null);
      setNidNumber("");
      setFace(null);
    } catch (requestError) {
      setError(requestError.message || t("verify.error"));
    } finally { setBusy(false); }
  };

  if (loading) return <p className="rounded-xl bg-muted/60 p-4 text-sm text-ink/60">Loading verification status…</p>;

  return (
    <div className="space-y-5">
      {verified && <section role="status" className="rounded-2xl bg-emerald-600/10 p-5 ring-1 ring-emerald-600/30"><p className="flex items-center gap-2 text-sm font-bold"><VerifiedBadge size={20} />{t("verify.result.ok")}</p><p className="mt-2 text-sm text-ink/70">Your identity review is complete.</p></section>}
      {pending && <section role="status" className="rounded-2xl bg-amber-500/10 p-5 ring-1 ring-amber-600/25"><p className="flex items-center gap-2 text-sm font-bold"><span className="h-2.5 w-2.5 rounded-full bg-amber-500" />Identity documents received — awaiting admin review</p><p className="mt-2 text-sm text-ink/70">Your NID and selfie are stored privately for review. You can leave this page while we check them.</p></section>}
      {rejected && <section role="status" className="rounded-2xl bg-red-600/10 p-5 ring-1 ring-red-600/25"><p className="flex items-center gap-2 text-sm font-bold"><AlertIcon className="h-5 w-5 text-red-600" />Your identity documents need another review</p>{saved.reviewNote && <p className="mt-2 text-sm text-ink/70">{saved.reviewNote}</p>}<p className="mt-2 text-xs text-ink/60">Upload clear images again and resubmit for review.</p></section>}

      {!verified && !pending && <>
        <Step n={1} title={t("verify.nidTitle")} desc={t("verify.nidDesc")} done={!!nid} status={nid ? t("verify.added") : t("verify.pending")}>
          <label htmlFor="verification-nid-number" className="mb-2 block text-sm font-semibold">NID number</label>
          <input id="verification-nid-number" type="text" inputMode="numeric" autoComplete="off" maxLength={24} value={nidNumber} onChange={(event) => setNidNumber(event.target.value.replace(/[^0-9০-৯\s-]/g, ""))} placeholder="Enter the number printed on your NID" className="mb-3 w-full rounded-xl border border-ink/15 bg-surface px-3 py-2.5 text-sm outline-none focus:border-maroon-600 focus:ring-2 focus:ring-maroon-200" />
          <p className="mb-3 text-xs leading-5 text-ink/60">This number is used only to check for duplicate NIDs. DateNexa stores a protected fingerprint, not the number itself.</p>
          {nid && <div className="mb-3 flex items-center gap-3 rounded-xl bg-surface p-2.5"><img src={nid.url} alt={t("verify.nidPreview")} className="h-16 w-24 rounded-lg object-cover" /><div className="min-w-0"><p className="truncate text-sm font-semibold">{nid.file.name}</p><p className="text-xs text-ink/60">{t("verify.ready")}</p></div></div>}
          <div className="flex flex-wrap gap-2">
            <label className={`${btnMain} cursor-pointer focus-within:ring-4 focus-within:ring-maroon-200`}><CameraIcon className="h-5 w-5" />{t("verify.takePhoto")}<input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="sr-only" onChange={(event) => { accept(setNid)(event.target.files?.[0]); event.target.value = ""; }} /></label>
            <label className={`${btnSoft} cursor-pointer focus-within:ring-4 focus-within:ring-maroon-200`}><UploadIcon className="h-5 w-5" />{t("verify.upload")}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => { accept(setNid)(event.target.files?.[0]); event.target.value = ""; }} /></label>
          </div>
          <ul className="mt-4 list-disc space-y-1 pl-5 text-xs leading-5 text-ink/65"><li>{t("verify.nidTip1")}</li><li>{t("verify.nidTip2")}</li></ul>
        </Step>

        <Step n={2} title={t("verify.faceTitle")} desc={t("verify.faceDesc")} done={!!face} status={face ? t("verify.added") : t("verify.pending")}>
          {face && <div className="mb-3 flex items-center gap-3 rounded-xl bg-surface p-2.5"><img src={face.url} alt={t("verify.facePreview")} className="h-16 w-16 rounded-lg object-cover" /><div className="min-w-0"><p className="truncate text-sm font-semibold">{face.file.name}</p><p className="text-xs text-ink/60">{t("verify.ready")}</p></div></div>}
          <FaceCapture onCapture={accept(setFace)} />
          <ul className="mt-4 list-disc space-y-1 pl-5 text-xs leading-5 text-ink/65"><li>{t("verify.faceTip1")}</li><li>{t("verify.faceTip2")}</li></ul>
        </Step>

        <Step n={3} title={t("verify.step3")} desc={t("verify.privacy")} done={false} status={t("verify.review")}>
          <div className="mb-4 divide-y divide-ink/10 border-y border-ink/10 text-sm">
            <div className="flex justify-between py-3"><span>{t("verify.nidTitle")}</span><span className={`font-semibold ${nid ? "text-emerald-700" : "text-ink/55"}`}>{nid ? t("verify.added") : t("verify.notAdded")}</span></div>
            <div className="flex justify-between py-3"><span>{t("verify.faceTitle")}</span><span className={`font-semibold ${face ? "text-emerald-700" : "text-ink/55"}`}>{face ? t("verify.added") : t("verify.notAdded")}</span></div>
            <div className="flex justify-between py-3"><span>{t("settings.field.gender")}</span><span className="font-semibold">{personal.gender ? t(`settings.gender.${personal.gender}`) : t("verify.notAdded")}</span></div>
          </div>
          <p className="mb-3 text-xs leading-5 text-ink/60">Each image is stored privately in the database and shown only to an administrator during review. Maximum 4 MB per image.</p>
          <button type="button" onClick={submit} disabled={!nid || !nidNumber.trim() || !face || busy} className={`${btnMain} w-full py-3`}>{busy ? t("verify.checking") : t("verify.submit")}</button>
        </Step>
      </>}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
