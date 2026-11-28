"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Avatar from "@/components/ui/Avatar";
import { ChevronDownIcon, CloseIcon, ImageIcon, PencilIcon } from "@/components/ui/Icons";
import Link from "next/link";
import VerifiedBadge from "@/components/ui/VerifiedBadge";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { resetVerification, useVerification } from "@/lib/verification";
import { saveRegisteredProfile } from "@/lib/registered-profile";
import { useRegisteredProfile } from "@/lib/registered-profile";
import {
  personalInfoFallback,
  personalInfoFromProfile,
  readPersonalInfo,
  savePersonalInfo,
} from "@/lib/personal-info";

async function compressPhoto(file) {
  const bitmap = await createImageBitmap(file);
  const maxDimension = 1600;
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not prepare the image.");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.84));
  if (!blob) throw new Error("Could not prepare the image.");
  const baseName = file.name.replace(/\.[^.]+$/, "") || "profile-photo";
  return new File([blob], `${baseName}.jpg`, { type: "image/jpeg", lastModified: Date.now() });
}

async function cropSquarePhoto(file, crop) {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height) / crop.zoom;
  const x = Math.max(0, Math.min(bitmap.width - side, crop.centerX - side / 2));
  const y = Math.max(0, Math.min(bitmap.height - side, crop.centerY - side / 2));
  const canvas = document.createElement("canvas");
  canvas.width = 800;
  canvas.height = 800;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not prepare the image.");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, x, y, side, side, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
  if (!blob) throw new Error("Could not prepare the image.");
  const baseName = file.name.replace(/\.[^.]+$/, "") || "profile-photo";
  return new File([blob], `${baseName}-profile.jpg`, { type: "image/jpeg", lastModified: Date.now() });
}

function clampPosition(value) {
  return Math.max(0, Math.min(100, value));
}

export default function ProfileHeader({ profile, isOwner }) {
  const { t } = useLanguage();
  const verification = useVerification();
  const registeredProfile = useRegisteredProfile();
  const verified = isOwner ? verification.status === "verified" : profile.verified;
  const fallback = useMemo(() => personalInfoFallback(profile), [profile]);
  const [avatar, setAvatar] = useState(profile.avatar);
  const [cover, setCover] = useState(profile.cover);
  const [hasProfilePhoto, setHasProfilePhoto] = useState(Boolean(profile.profilePhoto));
  const [hasCoverPhoto, setHasCoverPhoto] = useState(Boolean(profile.coverPhoto));
  const [personalInfo, setPersonalInfo] = useState(fallback);
  const [coverPosition, setCoverPosition] = useState(profile.coverPosition || { x: 50, y: 50 });
  const [savedCoverPosition, setSavedCoverPosition] = useState(profile.coverPosition || { x: 50, y: 50 });
  const [coverMenuOpen, setCoverMenuOpen] = useState(false);
  const [repositioningCover, setRepositioningCover] = useState(false);
  const [photoBusy, setPhotoBusy] = useState("");
  const [profileCropOpen, setProfileCropOpen] = useState(false);
  const [profileFile, setProfileFile] = useState(null);
  const [profilePreviewUrl, setProfilePreviewUrl] = useState("");
  const [profileImageSize, setProfileImageSize] = useState({ width: 0, height: 0 });
  const [profileFrameSize, setProfileFrameSize] = useState(288);
  const [profileCrop, setProfileCrop] = useState({ centerX: 0, centerY: 0, zoom: 1 });
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState({ first: fallback.first, last: fallback.last });
  const [nameError, setNameError] = useState("");
  const [uploadError, setUploadError] = useState("");
  const avatarInput = useRef(null);
  const coverInput = useRef(null);
  const coverFrame = useRef(null);
  const lastCoverPointer = useRef(null);
  const profileCropFrame = useRef(null);
  const lastProfilePointer = useRef(null);

  useEffect(() => {
    try {
      setAvatar(profile.avatar || null);
      setCover(profile.cover || null);
      setHasProfilePhoto(Boolean(profile.profilePhoto));
      setHasCoverPhoto(Boolean(profile.coverPhoto));
      const nextPosition = profile.coverPosition || { x: 50, y: 50 };
      setCoverPosition(nextPosition);
      setSavedCoverPosition(nextPosition);
      const saved = personalInfoFromProfile(profile, isOwner ? readPersonalInfo(fallback) : fallback);
      if (isOwner) savePersonalInfo(saved);
      setPersonalInfo(saved);
      setNameDraft({ first: saved.first, last: saved.last });
    } catch {}
  }, [profile.username, profile.avatar, profile.cover, profile.profilePhoto, profile.coverPhoto, profile.coverPosition, fallback, isOwner]);

  useEffect(() => {
    if (!profilePreviewUrl) return undefined;
    return () => URL.revokeObjectURL(profilePreviewUrl);
  }, [profilePreviewUrl]);

  useEffect(() => {
    if (!profileCropOpen || !profileCropFrame.current) return undefined;
    const observer = new ResizeObserver(([entry]) => setProfileFrameSize(entry.contentRect.width));
    observer.observe(profileCropFrame.current);
    return () => observer.disconnect();
  }, [profileCropOpen]);

  const saveName = (event) => {
    event.preventDefault();
    const first = nameDraft.first.trim();
    const last = nameDraft.last.trim();
    if (!first || !last) {
      setNameError(t("profile.nameRequired"));
      return;
    }

    const next = {
      ...readPersonalInfo(fallback),
      ...personalInfo,
      first,
      last,
    };
    savePersonalInfo(next);
    if (first !== personalInfo.first || last !== personalInfo.last) resetVerification();
    setPersonalInfo(next);
    setNameDraft({ first, last });
    setNameError("");
    setEditingName(false);
  };

  const uploadPhoto = async (file, kind, position = coverPosition) => {
    setPhotoBusy(kind);
    setUploadError("");
    try {
      const compressed = await compressPhoto(file);
      if (compressed.size > 10 * 1024 * 1024) throw new Error(t("profile.photoSizeError"));
      const signatureResponse = await fetch("/api/personal-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoType: kind }),
      });
      const signatureData = await signatureResponse.json().catch(() => ({}));
      if (!signatureResponse.ok || !signatureData.success) throw new Error(signatureData.message || t("profile.photoUploadError"));

      const uploadBody = new FormData();
      uploadBody.append("file", compressed);
      uploadBody.append("api_key", signatureData.apiKey);
      uploadBody.append("timestamp", String(signatureData.timestamp));
      uploadBody.append("public_id", signatureData.publicId);
      uploadBody.append("overwrite", String(signatureData.overwrite));
      uploadBody.append("signature", signatureData.signature);
      const uploadResponse = await fetch(`https://api.cloudinary.com/v1_1/${signatureData.cloudName}/image/upload`, {
        method: "POST",
        body: uploadBody,
      });
      const uploaded = await uploadResponse.json().catch(() => ({}));
      if (!uploadResponse.ok || !uploaded.secure_url) throw new Error(uploaded.error?.message || t("profile.photoUploadError"));

      const media = {
        secureUrl: uploaded.secure_url,
        publicId: uploaded.public_id,
        resourceType: uploaded.resource_type,
        format: uploaded.format,
        bytes: uploaded.bytes,
        width: uploaded.width,
        height: uploaded.height,
        version: uploaded.version,
        signature: uploaded.signature,
      };
      const saveResponse = await fetch(`/api/personal-profile/${kind}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ media, ...(kind === "cover" ? { position } : {}) }),
      });
      const saved = await saveResponse.json().catch(() => ({}));
      if (!saveResponse.ok || !saved.success) throw new Error(saved.message || t("profile.photoUploadError"));

      if (kind === "profile") {
        setAvatar(saved.photo.secureUrl);
        setHasProfilePhoto(true);
        saveRegisteredProfile({ ...(registeredProfile || profile), ...(saved.user || {}), avatar: saved.photo.secureUrl, profileImage: saved.photo.secureUrl });
      } else {
        setCover(saved.photo.secureUrl);
        setHasCoverPhoto(true);
        const nextPosition = saved.coverPosition || { x: 50, y: 50 };
        setCoverPosition(nextPosition);
        setSavedCoverPosition(nextPosition);
      }
      setCoverMenuOpen(false);
      return true;
    } catch (error) {
      setUploadError(error.message || t("profile.photoUploadError"));
      return false;
    } finally {
      setPhotoBusy("");
    }
  };

  const uploadImage = (kind) => async (event) => {
    let file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploadError("");

    if (!file.type.startsWith("image/")) {
      setUploadError(t("profile.photoTypeError"));
      return;
    }

    if (kind === "profile") {
      try {
        const bitmap = await createImageBitmap(file);
        setProfileImageSize({ width: bitmap.width, height: bitmap.height });
        setProfileCrop({ centerX: bitmap.width / 2, centerY: bitmap.height / 2, zoom: 1 });
        bitmap.close();
        setProfileFile(file);
        setProfilePreviewUrl(URL.createObjectURL(file));
        setProfileCropOpen(true);
      } catch {
        setUploadError(t("profile.photoTypeError"));
      }
      return;
    }

    await uploadPhoto(file, "cover", coverPosition);
  };

  const saveProfileCrop = async () => {
    const file = profileFile;
    if (!file) return;
    setPhotoBusy("profile");
    setUploadError("");
    try {
      const cropped = await cropSquarePhoto(file, profileCrop);
      const uploaded = await uploadPhoto(cropped, "profile");
      if (uploaded) {
        setProfileCropOpen(false);
        setProfileFile(null);
        setProfilePreviewUrl("");
        if (avatarInput.current) avatarInput.current.value = "";
      }
    } catch (error) {
      setUploadError(error.message || t("profile.photoUploadError"));
    } finally {
      setPhotoBusy("");
    }
  };

  const updateProfileCropFromPointer = (event) => {
    if (!profileImageSize.width || !profileCropFrame.current) return;
    const previous = lastProfilePointer.current;
    if (!previous) return;
    const bounds = profileCropFrame.current.getBoundingClientRect();
    const cropSide = Math.min(profileImageSize.width, profileImageSize.height) / profileCrop.zoom;
    const scale = cropSide / bounds.width;
    const deltaX = (event.clientX - previous.x) * scale;
    const deltaY = (event.clientY - previous.y) * scale;
    lastProfilePointer.current = { x: event.clientX, y: event.clientY };
    if (event.buttons === 0) return;
    const nextSide = Math.min(profileImageSize.width, profileImageSize.height) / profileCrop.zoom;
    setProfileCrop((crop) => ({
      ...crop,
      centerX: Math.max(nextSide / 2, Math.min(profileImageSize.width - nextSide / 2, crop.centerX - deltaX)),
      centerY: Math.max(nextSide / 2, Math.min(profileImageSize.height - nextSide / 2, crop.centerY - deltaY)),
    }));
  };

  const cancelProfileCrop = () => {
    if (photoBusy === "profile") return;
    setProfileCropOpen(false);
    setProfileFile(null);
    setProfilePreviewUrl("");
    setUploadError("");
    if (avatarInput.current) avatarInput.current.value = "";
  };

  const removePhoto = async (kind) => {
    if (!window.confirm(t("profile.photoDeleteConfirm"))) return;
    setPhotoBusy(kind);
    setUploadError("");
    try {
      const response = await fetch(`/api/personal-profile/${kind}`, { method: "DELETE" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) throw new Error(data.message || t("profile.photoUploadError"));
      if (kind === "profile") {
        setAvatar(null);
        setHasProfilePhoto(false);
        saveRegisteredProfile({ ...(registeredProfile || profile), ...(data.user || {}), avatar: null });
      } else {
        setCover(null);
        setHasCoverPhoto(false);
        setCoverPosition({ x: 50, y: 50 });
        setSavedCoverPosition({ x: 50, y: 50 });
        setRepositioningCover(false);
      }
      setCoverMenuOpen(false);
    } catch (error) {
      setUploadError(error.message || t("profile.photoUploadError"));
    } finally {
      setPhotoBusy("");
    }
  };

  const updateCoverPositionFromPointer = (event) => {
    if (!repositioningCover || !coverFrame.current) return;
    const previous = lastCoverPointer.current;
    if (!previous) return;
    const bounds = coverFrame.current.getBoundingClientRect();
    const deltaX = ((event.clientX - previous.x) / bounds.width) * 100;
    const deltaY = ((event.clientY - previous.y) / bounds.height) * 100;
    lastCoverPointer.current = { x: event.clientX, y: event.clientY };
    if (event.buttons === 0) return;
    setCoverPosition((position) => ({ x: clampPosition(position.x - deltaX), y: clampPosition(position.y - deltaY) }));
  };

  const saveCoverPosition = async () => {
    setPhotoBusy("cover-position");
    setUploadError("");
    try {
      const response = await fetch("/api/personal-profile/cover", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ position: coverPosition }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) throw new Error(data.message || t("profile.photoPositionError"));
      const nextPosition = data.coverPosition || coverPosition;
      setCoverPosition(nextPosition);
      setSavedCoverPosition(nextPosition);
      setRepositioningCover(false);
    } catch (error) {
      setUploadError(error.message || t("profile.photoPositionError"));
    } finally {
      setPhotoBusy("");
    }
  };

  return (
    <header>
      <div className="relative">
        <div
          ref={coverFrame}
          className={`relative aspect-[3/1] min-h-28 w-full overflow-hidden rounded-b-2xl bg-muted ${repositioningCover ? "cursor-grab touch-none" : ""}`}
          onPointerDown={(event) => {
            if (!repositioningCover) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            lastCoverPointer.current = { x: event.clientX, y: event.clientY };
          }}
          onPointerMove={updateCoverPositionFromPointer}
          onPointerUp={() => { lastCoverPointer.current = null; }}
          onPointerCancel={() => { lastCoverPointer.current = null; }}
        >
          {cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cover.includes("/image/upload/") ? cover.replace("/image/upload/", "/image/upload/f_auto,q_auto,w_1600,c_limit/") : cover}
              alt={t("profile.coverPhoto")}
              draggable="false"
              className="h-full w-full select-none object-cover"
              style={{ objectPosition: `${coverPosition.x}% ${coverPosition.y}%` }}
            />
          )}
          {isOwner && repositioningCover && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between p-2">
              <span className="rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white">{t("profile.dragCover")}</span>
              <div className="pointer-events-auto flex gap-2" onPointerDown={(event) => event.stopPropagation()}>
              <button
                type="button"
                onClick={saveCoverPosition}
                disabled={photoBusy === "cover-position"}
                className="rounded-lg bg-maroon-700 px-3 py-2 text-sm font-semibold text-white shadow disabled:opacity-60"
              >
                {photoBusy === "cover-position" ? t("settings.saving") : t("profile.savePosition")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCoverPosition(savedCoverPosition);
                  setRepositioningCover(false);
                }}
                className="rounded-lg bg-surface/95 px-3 py-2 text-sm font-semibold text-ink shadow"
              >
                {t("profile.cancelPosition")}
              </button>
              </div>
            </div>
          )}
          {isOwner && !repositioningCover && (
            <div className="absolute bottom-3 right-3">
              <input ref={coverInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={uploadImage("cover")} />
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={photoBusy === "cover"}
                  onClick={() => coverInput.current?.click()}
                  className="inline-flex items-center gap-2 rounded-lg bg-surface/90 px-3 py-2 text-sm font-semibold text-ink shadow transition hover:bg-surface disabled:opacity-60"
                >
                  <ImageIcon className="h-4 w-4" />
                  {photoBusy === "cover" ? t("settings.saving") : t("profile.editCover")}
                </button>
                <button
                  type="button"
                  aria-label={t("profile.coverOptions")}
                  aria-expanded={coverMenuOpen}
                  onClick={() => setCoverMenuOpen((open) => !open)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface/90 text-ink shadow hover:bg-surface"
                >
                  <ChevronDownIcon className="h-4 w-4" />
                </button>
              </div>
              {coverMenuOpen && (
                <div className="absolute bottom-full right-0 z-20 mb-2 w-56 overflow-hidden rounded-xl bg-surface py-1 text-sm text-ink shadow-xl ring-1 ring-black/10">
                  {cover && <button type="button" onClick={() => { setCoverMenuOpen(false); setRepositioningCover(true); }} className="block w-full px-4 py-2.5 text-left hover:bg-muted">{t("profile.repositionCover")}</button>}
                  {(hasCoverPhoto || cover) && <button type="button" onClick={() => removePhoto("cover")} className="block w-full px-4 py-2.5 text-left text-red-600 hover:bg-red-50">{t("profile.removePhoto")}</button>}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="-mt-12 flex flex-col items-center px-4">
        <div className="relative">
          <Avatar size={96} tone="soft" src={avatar?.includes("/image/upload/") ? avatar.replace("/image/upload/", "/image/upload/f_auto,q_auto,w_256,c_limit/") : avatar} name={[personalInfo.first, personalInfo.last].filter(Boolean).join(" ") || profile.name} className="ring-4 ring-surface" />
          {isOwner && (
            <>
              <input ref={avatarInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={uploadImage("profile")} />
              <button
                type="button"
                aria-label={t("profile.editPhoto")}
                disabled={photoBusy === "profile"}
                onClick={() => avatarInput.current?.click()}
                className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full bg-muted text-ink shadow ring-2 ring-surface transition hover:bg-maroon-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-maroon-200"
              >
                <ImageIcon className="h-5 w-5" />
              </button>
              {(hasProfilePhoto || avatar) && (
                <button
                  type="button"
                  aria-label={t("profile.removePhoto")}
                  title={t("profile.removePhoto")}
                  onClick={() => removePhoto("profile")}
                  className="absolute right-0 top-0 flex h-7 w-7 items-center justify-center rounded-full bg-surface text-red-600 shadow ring-2 ring-surface hover:bg-red-50"
                >
                  <CloseIcon className="h-4 w-4" />
                </button>
              )}
            </>
          )}
        </div>

        {uploadError && <p role="alert" className="mt-2 text-center text-sm text-red-600">{uploadError}</p>}

        {editingName && isOwner ? (
          <form onSubmit={saveName} className="mt-3 grid w-full max-w-sm gap-2 sm:grid-cols-2">
            <input
              value={nameDraft.first}
              onChange={(event) => setNameDraft((draft) => ({ ...draft, first: event.target.value }))}
              aria-label={t("settings.field.firstName")}
              placeholder={t("settings.field.firstName")}
              maxLength={30}
              className="w-full rounded-xl bg-muted px-3 py-2 text-sm outline-none ring-2 ring-transparent focus:ring-maroon-500"
            />
            <input
              value={nameDraft.last}
              onChange={(event) => setNameDraft((draft) => ({ ...draft, last: event.target.value }))}
              aria-label={t("settings.field.surname")}
              placeholder={t("settings.field.surname")}
              maxLength={30}
              className="w-full rounded-xl bg-muted px-3 py-2 text-sm outline-none ring-2 ring-transparent focus:ring-maroon-500"
            />
            {nameError && <p role="alert" className="text-sm text-red-600 sm:col-span-2">{nameError}</p>}
            <div className="flex justify-center gap-2 sm:col-span-2">
              <button type="submit" className="rounded-lg bg-maroon-700 px-3 py-1.5 text-sm font-semibold text-white">
                {t("settings.save")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setNameDraft({ first: personalInfo.first, last: personalInfo.last });
                  setNameError("");
                  setEditingName(false);
                }}
                className="rounded-lg bg-muted px-3 py-1.5 text-sm font-semibold"
              >
                {t("settings.cancel")}
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-3 flex items-center gap-2">
            <h1 className="flex items-center gap-1.5 text-lg font-bold">
              {[personalInfo.first, personalInfo.last].filter(Boolean).join(" ") || profile.name}
              {verified && <VerifiedBadge size={18} />}
            </h1>
            {isOwner && (
              <Link
                href="/settings/verification"
                aria-label={t("settings.field.firstName")}
                className="inline-flex items-center gap-1 rounded-lg bg-muted px-2.5 py-1 text-xs font-semibold text-maroon-700 hover:bg-maroon-100"
              >
                <PencilIcon className="h-3.5 w-3.5" />
                {t("profile.edit")}
              </Link>
            )}
          </div>
        )}
        {isOwner && !verified && (
          <Link
            href="/settings/verification"
            className="mt-2 rounded-full bg-maroon-50 px-3 py-1.5 text-xs font-semibold text-maroon-800 hover:bg-maroon-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-maroon-200"
          >
            {t("profile.verifyNotice")}
          </Link>
        )}
      </div>

      {profileCropOpen && profilePreviewUrl && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-4"
          onMouseDown={(event) => event.target === event.currentTarget && cancelProfileCrop()}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-photo-crop-title"
            className="w-full max-w-md overflow-hidden rounded-2xl bg-surface text-ink shadow-2xl"
          >
            <header className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
              <h2 id="profile-photo-crop-title" className="text-lg font-bold">{t("profile.editPhoto")}</h2>
              <button
                type="button"
                onClick={cancelProfileCrop}
                disabled={photoBusy === "profile"}
                className="rounded-lg px-3 py-1.5 text-sm font-semibold text-ink/70 hover:bg-muted disabled:opacity-50"
              >
                {t("profile.cancelPosition")}
              </button>
            </header>
            <div className="flex flex-col items-center gap-4 p-5">
              <p className="text-sm text-ink/70">{t("profile.dragProfilePhoto")}</p>
              <div
                ref={profileCropFrame}
                className="relative aspect-square w-[min(72vw,18rem)] max-w-full touch-none overflow-hidden rounded-xl bg-black/10"
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  lastProfilePointer.current = { x: event.clientX, y: event.clientY };
                }}
                onPointerMove={updateProfileCropFromPointer}
                onPointerUp={() => { lastProfilePointer.current = null; }}
                onPointerCancel={() => { lastProfilePointer.current = null; }}
              >
                {profileImageSize.width > 0 && (() => {
                  const cropSide = Math.min(profileImageSize.width, profileImageSize.height) / profileCrop.zoom;
                  const scale = profileFrameSize / cropSide;
                  return (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profilePreviewUrl}
                      alt={t("profile.editPhoto")}
                      draggable="false"
                      className="pointer-events-none absolute max-w-none select-none"
                      style={{
                        width: profileImageSize.width * scale,
                        height: profileImageSize.height * scale,
                        left: profileFrameSize / 2 - profileCrop.centerX * scale,
                        top: profileFrameSize / 2 - profileCrop.centerY * scale,
                      }}
                    />
                  );
                })()}
              </div>
              <label className="flex w-full max-w-xs items-center gap-3 text-sm font-medium">
                <span>{t("profile.zoom")}</span>
                <input
                  type="range"
                  min="1"
                  max="3"
                  step="0.05"
                  value={profileCrop.zoom}
                  onChange={(event) => {
                    const zoom = Number(event.target.value);
                    const side = Math.min(profileImageSize.width, profileImageSize.height) / zoom;
                    setProfileCrop((crop) => ({
                      zoom,
                      centerX: Math.max(side / 2, Math.min(profileImageSize.width - side / 2, crop.centerX)),
                      centerY: Math.max(side / 2, Math.min(profileImageSize.height - side / 2, crop.centerY)),
                    }));
                  }}
                  className="min-w-0 flex-1 accent-maroon-700"
                />
              </label>
              {uploadError && <p role="alert" className="w-full rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{uploadError}</p>}
              <button
                type="button"
                onClick={saveProfileCrop}
                disabled={photoBusy === "profile"}
                className="w-full rounded-lg bg-maroon-700 py-2.5 font-semibold text-white transition hover:bg-maroon-900 disabled:cursor-wait disabled:opacity-60"
              >
                {photoBusy === "profile" ? t("settings.saving") : t("profile.savePhoto")}
              </button>
            </div>
          </section>
        </div>
      )}
    </header>
  );
}
