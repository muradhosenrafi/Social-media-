"use client";

import { useEffect, useRef, useState } from "react";
import Avatar from "@/components/ui/Avatar";
import { CloseIcon, ImageIcon } from "@/components/ui/Icons";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { addPost } from "@/lib/posts-store";
import { useRegisteredProfile } from "@/lib/registered-profile";

export default function PostComposer({ user, initialProfile }) {
  const { t } = useLanguage();
  const registeredProfile = useRegisteredProfile();
  const profile = initialProfile || registeredProfile;
  const displayUser = profile
    ? {
        ...user,
        name: `${profile.firstName || ""} ${profile.lastName || ""}`.trim() || profile.username || user.name,
        username: profile.username || user.username,
        verified: profile.verified ?? user.verified,
        avatar: profile.avatar || profile.profileImage || user.avatar,
      }
    : user;
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [audience, setAudience] = useState("public");
  const [collaborator, setCollaborator] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");
  const [posting, setPosting] = useState(false);
  const [postStatus, setPostStatus] = useState("");
  const fileInput = useRef(null);
  const placeholder = t("composer.placeholder");

  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const close = () => {
    setOpen(false);
    setText("");
    setFile(null);
    setAudience("public");
    setCollaborator("");
    setError("");
    if (fileInput.current) fileInput.current.value = "";
  };

  const selectFile = (event) => {
    let selected = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!selected) return;
    if (!selected.type) {
      const extension = selected.name.split(".").pop()?.toLowerCase();
      const inferredType = ({
        jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif",
        mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime",
      })[extension];
      if (inferredType) selected = new File([selected], selected.name, { type: inferredType, lastModified: selected.lastModified });
    }
    const image = ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(selected.type);
    const video = ["video/mp4", "video/webm", "video/quicktime"].includes(selected.type);
    const maxBytes = image ? 10 * 1024 * 1024 : 100 * 1024 * 1024;
    if (!image && !video) {
      setError("Choose a valid image or video file.");
      return;
    }
    if (selected.size > maxBytes) {
      setError("This file is too large to upload. Choose a smaller file.");
      return;
    }
    setError("");
    setFile(selected);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!text.trim() && !file) return;
    setPosting(true);
    setError("");
    try {
      let media = null;
      if (file) {
        setPostStatus("Preparing secure upload…");
        const resourceType = file.type.startsWith("video/") ? "video" : "image";
        const signatureResponse = await fetch("/api/posts/upload-signature", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resourceType, mimeType: file.type, fileName: file.name }),
        });
        const signatureData = await signatureResponse.json().catch(() => ({}));
        if (!signatureResponse.ok || !signatureData.success) throw new Error(signatureData.message || "Could not prepare media upload.");

        const uploadBody = new FormData();
        uploadBody.append("file", file);
        uploadBody.append("api_key", signatureData.apiKey);
        uploadBody.append("timestamp", String(signatureData.timestamp));
        uploadBody.append("public_id", signatureData.publicId);
        uploadBody.append("overwrite", String(signatureData.overwrite));
        uploadBody.append("signature", signatureData.signature);
        setPostStatus(`Uploading ${resourceType} to Cloudinary…`);
        const uploadResponse = await fetch(`https://api.cloudinary.com/v1_1/${signatureData.cloudName}/${resourceType}/upload`, {
          method: "POST",
          body: uploadBody,
        });
        const uploaded = await uploadResponse.json().catch(() => ({}));
        if (!uploadResponse.ok || !uploaded.secure_url) {
          const cloudinaryMessage = uploaded.error?.message || "";
          const message = /size|large|limit/i.test(cloudinaryMessage)
            ? "This file is too large to upload. Choose a smaller file."
            : cloudinaryMessage || "Cloudinary upload failed.";
          throw new Error(message);
        }
        media = {
          secureUrl: uploaded.secure_url,
          publicId: uploaded.public_id,
          resourceType: uploaded.resource_type,
          format: uploaded.format,
          bytes: uploaded.bytes,
          width: uploaded.width,
          height: uploaded.height,
          duration: uploaded.duration,
          version: uploaded.version,
          signature: uploaded.signature,
        };
      }

      setPostStatus("Saving post…");
      const response = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.trim(), visibility: audience, collaborator: collaborator.trim(), media }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) throw new Error(data.message || "Could not publish post.");
      addPost(data.post);
      close();
    } catch (submitError) {
      setError(submitError.message || "Could not publish post.");
    } finally {
      setPosting(false);
      setPostStatus("");
    }
  };

  return (
    <>
      <div className="flex items-center gap-3 rounded-2xl bg-surface p-3 shadow-sm">
        <Avatar size={44} tone="user" src={displayUser.avatar} name={displayUser.name} />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="h-11 min-w-0 flex-1 rounded-full border border-ink/10 bg-muted px-5 text-left text-[15px] text-ink/70 transition hover:bg-maroon-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-maroon-200"
        >
          {placeholder}
        </button>
        <button
          type="button"
          aria-label={t("composer.photoVideo")}
          onClick={() => setOpen(true)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-emerald-600 transition hover:bg-emerald-500/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-maroon-200"
        >
          <ImageIcon className="h-6 w-6" />
        </button>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4"
          onMouseDown={(event) => event.target === event.currentTarget && close()}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-post-title"
            className="w-full max-w-xl overflow-hidden rounded-2xl bg-surface text-ink shadow-2xl"
          >
            <header className="relative border-b border-ink/10 px-6 py-4 text-center">
              <h2 id="create-post-title" className="text-lg font-bold">{t("composer.createPost")}</h2>
              <button
                type="button"
                aria-label={t("composer.close")}
                onClick={close}
                className="absolute right-4 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-muted text-ink transition hover:bg-maroon-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-maroon-200"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </header>

            <form onSubmit={handleSubmit}>
              <div className="flex items-center gap-3 px-5 pt-5">
                <Avatar size={42} tone="user" src={displayUser.avatar} name={displayUser.name} />
                <div className="leading-tight">
                  <p className="font-semibold">{displayUser.name}</p>
                  <label className="mt-1 inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-xs text-ink/75">
                    {audience === "public" ? "🌐" : "🔒"}
                    <select
                      aria-label={t("composer.audience")}
                      value={audience}
                      onChange={(event) => setAudience(event.target.value)}
                      className="cursor-pointer bg-transparent outline-none"
                    >
                      <option value="public">{t("composer.public")}</option>
                      <option value="private">{t("composer.private")}</option>
                    </select>
                  </label>
                </div>
              </div>

              <textarea
                autoFocus
                value={text}
                onChange={(event) => setText(event.target.value)}
                maxLength={500}
                placeholder={placeholder}
                aria-label={placeholder}
                className="min-h-44 w-full resize-y bg-transparent px-5 py-5 text-lg text-ink outline-none placeholder:text-ink/50"
              />

              <div className="mx-5 mb-4">
                <label htmlFor="post-collaborator" className="mb-1 block text-sm font-semibold">
                  {t("composer.collaborator")}
                </label>
                <input
                  id="post-collaborator"
                  value={collaborator}
                  onChange={(event) => setCollaborator(event.target.value)}
                  placeholder={t("composer.collaboratorPlaceholder")}
                  className="h-10 w-full rounded-lg border border-ink/15 bg-muted px-3 text-sm text-ink outline-none placeholder:text-ink/50 focus:ring-2 focus:ring-maroon-200"
                />
              </div>

              {file && (
                <div className="mx-5 mb-4 overflow-hidden rounded-xl border border-ink/10 bg-muted">
                  <div className={`aspect-[4/3] w-full ${file.type.startsWith("video/") ? "bg-black" : "bg-muted"}`}>
                    {file.type.startsWith("video/")
                      ? <video src={previewUrl} controls playsInline className="h-full w-full object-contain" />
                      : <img src={previewUrl} alt="Post preview" className="h-full w-full object-contain" />}
                  </div>
                  <div className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                    <span className="truncate">{file.name}</span>
                    <button type="button" onClick={() => setFile(null)} className="font-semibold text-red-700">Remove</button>
                  </div>
                </div>
              )}
              {error && <p role="alert" className="mx-5 mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

              <div className="mx-5 mb-4 flex items-center justify-between rounded-xl border border-ink/15 p-3">
                <span className="text-sm font-semibold">{t("composer.addToPost")}</span>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 font-semibold text-emerald-600 transition hover:bg-emerald-500/10">
                  <ImageIcon className="h-6 w-6" />
                  <span className="hidden sm:inline">{t("composer.photoVideo")}</span>
                  <input
                    ref={fileInput}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
                    className="sr-only"
                    onChange={selectFile}
                  />
                </label>
              </div>

              <div className="px-5 pb-5">
                <button
                  type="submit"
                  disabled={posting || (!text.trim() && !file)}
                  className="w-full rounded-lg bg-maroon-700 py-2.5 font-semibold text-white transition hover:bg-maroon-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-maroon-200 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {posting ? postStatus || "Posting…" : t("composer.post")}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
