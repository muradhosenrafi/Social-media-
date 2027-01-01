"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Avatar from "@/components/ui/Avatar";
import { ChevronDownIcon, CloseIcon, ImageIcon } from "@/components/ui/Icons";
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

function cropSideFor(size, zoom) {
  return Math.min(size.width, size.height) / zoom;
}

function clampCropCenter(center, dimension, side) {
  return dimension <= side ? dimension / 2 : Math.max(side / 2, Math.min(dimension - side / 2, center));
}

async function cropSquarePhoto(file, crop) {
  const bitmap = await createImageBitmap(file);
  const side = cropSideFor(bitmap, crop.zoom);
  const x = clampCropCenter(crop.centerX, bitmap.width, side) - side / 2;
  const y = clampCropCenter(crop.centerY, bitmap.height, side) - side / 2;
  const canvas = document.createElement("canvas");
  canvas.width = 800;
  canvas.height = 800;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not prepare the image.");
  context.fillStyle = "#e5e7eb";
  context.fillRect(0, 0, canvas.width, canvas.height);
  const left = Math.max(0, x);
  const top = Math.max(0, y);
  const width = Math.min(bitmap.width, x + side) - left;
  const height = Math.min(bitmap.height, y + side) - top;
  const scale = canvas.width / side;
  context.drawImage(bitmap, left, top, width, height, (left - x) * scale, (top - y) * scale, width * scale, height * scale);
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
  const { t, lang } = useLanguage();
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
  const [friendStatus, setFriendStatus] = useState(null);
  const [friendBusy, setFriendBusy] = useState(false);
  const [friendError, setFriendError] = useState("");
  const avatarInput = useRef(null);
  const coverInput = useRef(null);
  const coverFrame = useRef(null);
  const lastCoverPointer = useRef(null);
  const profileCropFrame = useRef(null);
  const lastProfilePointer = useRef(null);

  useEffect(() => {
    if (isOwner || !profile.id) return;
    let active = true;
    fetch("/api/friends", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (!active || !data?.success) return;
        const friend = data.friends?.find((item) => item.user.id === profile.id);
        const incoming = data.incomingRequests?.find((item) => item.user.id === profile.id);
        const outgoing = data.outgoingRequests?.find((item) => item.user.id === profile.id);
        setFriendStatus(friend ? { status: "friend" } : incoming ? { status: "incoming", requestId: incoming.requestId } : outgoing ? { status: "outgoing", requestId: outgoing.requestId } : { status: "none" });
      })
      .catch(() => {});
    return () => { active = false; };
  }, [isOwner, profile.id]);

  const updateFriendStatus = async () => {
    if (!friendStatus || friendStatus.status === "friend") return;
    setFriendBusy(true);
    setFriendError("");
    try {
      const accepting = friendStatus.status === "incoming";
      const cancelling = friendStatus.status === "outgoing";
      const method = accepting ? "PATCH" : cancelling ? "DELETE" : "POST";
      const response = await fetch(accepting || cancelling
        ? `/api/friends/requests/${encodeURIComponent(friendStatus.requestId)}`
        : `/api/friends/requests/${encodeURIComponent(profile.id)}`, {
        method,
        ...(method === "POST" || method === "PATCH" ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(accepting ? { action: "accept" } : {}),
        } : {}),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Could not update friend request.");
      setFriendStatus({ status: accepting ? "friend" : cancelling ? "none" : "outgoing" });
      window.dispatchEvent(new Event("dateNexa:friends-changed"));
      window.dispatchEvent(new Event("dateNexa:notifications-changed"));
    } catch (error) {
      setFriendError(error.message || "Could not update friend request. Please try again.");
    } finally { setFriendBusy(false); }
  };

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
      const uploadBody = new FormData();
      uploadBody.append("file", compressed);
      if (kind === "cover") uploadBody.append("position", JSON.stringify(position));
      const uploadResponse = await fetch(`/api/personal-profile/${kind}`, {
        method: "POST",
        body: uploadBody,
      });
      const saved = await uploadResponse.json().catch(() => ({}));
      if (!uploadResponse.ok || !saved.success || !saved.photo?.secureUrl) throw new Error(saved.message || t("profile.photoUploadError"));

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
    const cropSide = cropSideFor(profileImageSize, profileCrop.zoom);
    const scale = cropSide / bounds.width;
    const deltaX = (event.clientX - previous.x) * scale;
    const deltaY = (event.clientY - previous.y) * scale;
    lastProfilePointer.current = { x: event.clientX, y: event.clientY };
    if (event.buttons === 0) return;
    const nextSide = cropSide;
    setProfileCrop((crop) => ({
      ...crop,
      centerX: clampCropCenter(crop.centerX - deltaX, profileImageSize.width, nextSide),
      centerY: clampCropCenter(crop.centerY - deltaY, profileImageSize.height, nextSide),
    }));
  };

  const minProfileZoom = profileImageSize.width && profileImageSize.height
    ? Math.min(profileImageSize.width, profileImageSize.height) / Math.hypot(profileImageSize.width, profileImageSize.height)
    : 1;
  const changeProfileZoom = (value) => {
    const zoom = Math.max(minProfileZoom, Math.min(5, value));
    const side = cropSideFor(profileImageSize, zoom);
    setProfileCrop((crop) => ({
      zoom,
      centerX: clampCropCenter(crop.centerX, profileImageSize.width, side),
      centerY: clampCropCenter(crop.centerY, profileImageSize.height, side),
    }));
  };
  const fitProfilePhoto = () => {
    setProfileCrop({ centerX: profileImageSize.width / 2, centerY: profileImageSize.height / 2, zoom: minProfileZoom });
  };
  const moveProfileCropWithKeyboard = (event) => {
    const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const direction = directions[event.key];
    if (!direction) return;
    event.preventDefault();
    const side = cropSideFor(profileImageSize, profileCrop.zoom);
    const step = side * (event.shiftKey ? 0.1 : 0.02);
    setProfileCrop((crop) => ({
      ...crop,
      centerX: clampCropCenter(crop.centerX - direction[0] * step, profileImageSize.width, side),
      centerY: clampCropCenter(crop.centerY - direction[1] * step, profileImageSize.height, side),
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
        {isOwner && <input ref={coverInput} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label={t("profile.editCover")} onChange={uploadImage("cover")} />}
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
        </div>
        {isOwner && (
          <div className="absolute bottom-3 right-3 z-10 flex items-center gap-2">
            {repositioningCover ? (
              <>
                <button type="button" onClick={saveCoverPosition} disabled={photoBusy === "cover-position"} className="rounded-lg bg-surface/95 px-3 py-2 text-xs font-semibold text-ink shadow disabled:opacity-60">
                  {photoBusy === "cover-position" ? t("settings.saving") : t("profile.savePosition")}
                </button>
                <button type="button" onClick={() => { setCoverPosition(savedCoverPosition); setRepositioningCover(false); }} className="rounded-lg bg-surface/95 px-3 py-2 text-xs font-semibold text-ink shadow">
                  {t("profile.cancelPosition")}
                </button>
              </>
            ) : !hasCoverPhoto ? (
              <button type="button" onClick={() => coverInput.current?.click()} disabled={Boolean(photoBusy)} className="rounded-lg bg-surface/95 px-3 py-2 text-xs font-semibold text-ink shadow hover:bg-white disabled:opacity-60">
                {photoBusy === "cover" ? t("settings.saving") : t("profile.addCover")}
              </button>
            ) : (
              <div className="relative">
                <button type="button" onClick={() => setCoverMenuOpen((open) => !open)} aria-expanded={coverMenuOpen} aria-label={t("profile.coverOptions")} disabled={Boolean(photoBusy)} className="rounded-lg bg-surface/95 px-3 py-2 text-xs font-semibold text-ink shadow hover:bg-white disabled:opacity-60">
                  {photoBusy === "cover" ? t("settings.saving") : t("profile.coverOptions")}
                </button>
                {coverMenuOpen && <div className="absolute right-0 top-full mt-2 grid min-w-44 gap-1 rounded-xl bg-surface p-1.5 text-ink shadow-xl ring-1 ring-black/10">
                  <button type="button" onClick={() => { setCoverMenuOpen(false); coverInput.current?.click(); }} className="rounded-lg px-3 py-2 text-left text-xs font-semibold hover:bg-muted">{t("profile.editCover")}</button>
                  <button type="button" onClick={() => { setCoverMenuOpen(false); setRepositioningCover(true); }} className="rounded-lg px-3 py-2 text-left text-xs font-semibold hover:bg-muted">{t("profile.repositionCover")}</button>
                  <button type="button" onClick={() => removePhoto("cover")} className="rounded-lg px-3 py-2 text-left text-xs font-semibold text-red-700 hover:bg-red-50">{t("profile.removePhoto")}</button>
                </div>}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="-mt-12 flex flex-col items-center px-4">
        <div className="relative">
          {isOwner && <input ref={avatarInput} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label={t("profile.editPhoto")} onChange={uploadImage("profile")} />}
          <Avatar size={96} tone="soft" src={avatar?.includes("/image/upload/") ? avatar.replace("/image/upload/", "/image/upload/f_auto,q_auto,w_256,c_limit/") : avatar} name={[personalInfo.first, personalInfo.last].filter(Boolean).join(" ") || profile.name} className="ring-4 ring-surface" />
          {isOwner && <button type="button" onClick={() => avatarInput.current?.click()} disabled={Boolean(photoBusy)} aria-label={t("profile.editPhoto")} title={t("profile.editPhoto")} className="absolute bottom-0 right-0 grid h-8 w-8 place-items-center rounded-full border-2 border-surface bg-maroon-700 text-white shadow hover:bg-maroon-900 disabled:opacity-60"><ImageIcon className="h-4 w-4" /></button>}
          {isOwner && hasProfilePhoto && <button type="button" onClick={() => removePhoto("profile")} disabled={Boolean(photoBusy)} aria-label={t("profile.removePhoto")} title={t("profile.removePhoto")} className="absolute left-0 top-0 grid h-7 w-7 place-items-center rounded-full border-2 border-surface bg-surface text-red-700 shadow hover:bg-red-50 disabled:opacity-60">×</button>}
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
        {!isOwner && friendStatus && (
          <div className="mt-3 text-center">
            <button type="button" onClick={updateFriendStatus} disabled={friendBusy || friendStatus.status === "friend"} className={`rounded-xl px-5 py-2 text-sm font-semibold disabled:opacity-70 ${friendStatus.status === "friend" ? "bg-muted text-ink" : "bg-maroon-700 text-white hover:bg-maroon-900"}`}>
              {friendBusy ? "Saving…" : friendStatus.status === "friend" ? "Friends" : friendStatus.status === "incoming" ? "Accept friend request" : friendStatus.status === "outgoing" ? "Cancel request" : "Add friend"}
            </button>
            {friendError && <p role="alert" className="mt-2 text-sm text-red-600">{friendError}</p>}
          </div>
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
            className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl bg-surface text-ink shadow-2xl"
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
              <p className="text-center text-sm text-ink/70">{t("profile.dragProfilePhoto")}</p>
              <div
                ref={profileCropFrame}
                role="group"
                tabIndex={0}
                aria-label={lang === "bn" ? "গোল প্রোফাইল ছবির প্রিভিউ। তীরচিহ্ন দিয়ে সরান।" : "Circular profile preview. Use arrow keys to move."}
                onKeyDown={moveProfileCropWithKeyboard}
                className="relative aspect-square w-[min(72vw,18rem)] max-w-full touch-none overflow-hidden rounded-full bg-[#e5e7eb] ring-2 ring-maroon-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-maroon-700"
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  lastProfilePointer.current = { x: event.clientX, y: event.clientY };
                }}
                onPointerMove={updateProfileCropFromPointer}
                onPointerUp={() => { lastProfilePointer.current = null; }}
                onPointerCancel={() => { lastProfilePointer.current = null; }}
              >
                {profileImageSize.width > 0 && (() => {
                  const cropSide = cropSideFor(profileImageSize, profileCrop.zoom);
                  const scale = profileFrameSize / cropSide;
                  return (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={profilePreviewUrl} alt={t("profile.editPhoto")} draggable="false"
                      className="pointer-events-none absolute max-w-none select-none"
                      style={{
                        width: profileImageSize.width * scale,
                        height: profileImageSize.height * scale,
                        left: profileFrameSize / 2 - profileCrop.centerX * scale,
                        top: profileFrameSize / 2 - profileCrop.centerY * scale,
                      }} />
                  );
                })()}
              </div>
              <label className="flex w-full max-w-xs items-center gap-3 text-sm font-medium">
                <span>{t("profile.zoom")}</span>
                <input
                  type="range"
                  min={minProfileZoom}
                  max="5"
                  step="any"
                  value={profileCrop.zoom}
                  onChange={(event) => {
                    changeProfileZoom(Number(event.target.value));
                  }}
                  className="min-w-0 flex-1 accent-maroon-700"
                />
              </label>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button type="button" aria-label="Zoom out" onClick={() => changeProfileZoom(profileCrop.zoom / 1.15)} className="rounded-full bg-muted px-3 py-1 text-sm font-bold">−</button>
                <button type="button" aria-label="Zoom in" onClick={() => changeProfileZoom(profileCrop.zoom * 1.15)} className="rounded-full bg-muted px-3 py-1 text-sm font-bold">+</button>
                <button type="button" onClick={fitProfilePhoto} className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">{lang === "bn" ? "পুরো ছবি দেখান" : "Fit full photo"}</button>
                <button type="button" onClick={() => setProfileCrop({ centerX: profileImageSize.width / 2, centerY: profileImageSize.height / 2, zoom: 1 })} className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">{lang === "bn" ? "রিসেট" : "Reset"}</button>
              </div>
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
