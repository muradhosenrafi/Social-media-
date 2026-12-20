"use client";

import { useEffect, useRef, useState } from "react";
import { CloseIcon, ImageIcon } from "@/components/ui/Icons";
import { Avatar, Button } from "@/shared/components/ui";
import { COMPOSER_LABELS } from "../constants";

export default function PostComposer({ avatar, name, onPublish }) {
  const [text, setText] = useState("");
  const [budget, setBudget] = useState("");
  const [location, setLocation] = useState("");
  const [duration, setDuration] = useState("");
  const [showExtras, setShowExtras] = useState(false);
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const selectFile = (event) => {
    const selected = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!selected) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(selected.type)) {
      setError(COMPOSER_LABELS.imageTypeError);
      return;
    }
    if (selected.size > 10 * 1024 * 1024) {
      setError(COMPOSER_LABELS.imageSizeError);
      return;
    }
    setError("");
    setFile(selected);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    const numericBudget = Number(budget);
    if (!budget.trim() || !Number.isFinite(numericBudget) || numericBudget < 1) {
      setError(COMPOSER_LABELS.budgetRequiredError);
      return;
    }
    if (!text.trim() && !file) {
      setError(COMPOSER_LABELS.contentRequiredError);
      return;
    }

    setPosting(true);
    try {
      await onPublish({
        text: text.trim(),
        budget: Math.round(numericBudget),
        location: location.trim(),
        duration: duration.trim(),
        file,
      });
      setText("");
      setBudget("");
      setLocation("");
      setDuration("");
      setFile(null);
      setShowExtras(false);
    } catch (err) {
      setError(err.message || "পোস্ট প্রকাশ করা যায়নি।");
    } finally {
      setPosting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-ink/10 bg-surface p-4 shadow-sm"
    >
      <div className="flex items-start gap-3">
        <Avatar size={44} tone="user" src={avatar} name={name} />
        <div className="min-w-0 flex-1 space-y-3">
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            rows={2}
            maxLength={1500}
            placeholder={COMPOSER_LABELS.placeholder}
            aria-label="পোস্টের লেখা"
            className="w-full resize-none rounded-2xl border border-ink/10 bg-muted px-4 py-2.5 text-sm text-ink outline-none placeholder:text-ink/50 focus:ring-2 focus:ring-maroon-200"
          />

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="flex items-center gap-1.5 rounded-full border border-maroon-200 bg-maroon-50/70 px-3.5 py-1.5 text-xs font-bold text-maroon-700">
              <span>{COMPOSER_LABELS.budgetLabel}</span>
              <input
                type="number"
                min="1"
                step="1"
                required
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
                placeholder={COMPOSER_LABELS.budgetPlaceholder}
                aria-label="পেমেন্টের পরিমাণ (টাকা)"
                className="w-24 bg-transparent text-xs font-bold text-ink outline-none placeholder:text-ink/40"
              />
            </label>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-muted px-3.5 py-1.5 text-xs font-semibold text-ink/80 transition hover:bg-maroon-50 hover:text-maroon-700">
              <ImageIcon className="h-4 w-4 text-emerald-600" />
              <span>{COMPOSER_LABELS.imageButton}</span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="sr-only"
                onChange={selectFile}
              />
            </label>

            <button
              type="button"
              onClick={() => setShowExtras((v) => !v)}
              className="rounded-full bg-muted px-3.5 py-1.5 text-xs font-semibold text-ink/75 transition hover:bg-maroon-50 hover:text-maroon-700"
            >
              {showExtras ? COMPOSER_LABELS.hideExtras : COMPOSER_LABELS.showExtras}
            </button>

            <Button type="submit" size="sm" variant="primary" disabled={posting} className="ml-auto">
              {posting ? COMPOSER_LABELS.submitting : COMPOSER_LABELS.submit}
            </Button>
          </div>

          {showExtras && (
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                maxLength={100}
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                placeholder={COMPOSER_LABELS.locationPlaceholder}
                className="rounded-full border border-ink/10 bg-muted px-3.5 py-2 text-xs text-ink outline-none placeholder:text-ink/50 focus:ring-2 focus:ring-maroon-200"
              />
              <input
                type="text"
                maxLength={80}
                value={duration}
                onChange={(event) => setDuration(event.target.value)}
                placeholder={COMPOSER_LABELS.durationPlaceholder}
                className="rounded-full border border-ink/10 bg-muted px-3.5 py-2 text-xs text-ink outline-none placeholder:text-ink/50 focus:ring-2 focus:ring-maroon-200"
              />
            </div>
          )}

          {file && previewUrl && (
            <div className="relative aspect-[4/3] w-full max-w-sm overflow-hidden rounded-xl border border-ink/10 bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={previewUrl} alt="ছবির প্রিভিউ" className="h-full w-full object-contain" />
              <button
                type="button"
                aria-label="ছবি সরান"
                onClick={() => setFile(null)}
                className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-surface/90 text-ink shadow"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
              {error}
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
