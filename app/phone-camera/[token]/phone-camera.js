"use client";

import { useState } from "react";

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read the photo."));
    reader.readAsDataURL(file);
  });
}

async function prepareSelfie(file) {
  const supported = /^image\/(jpeg|png|webp)$/.test(file.type);
  if (!supported) throw new Error("Choose a JPG, PNG or WebP photo.");

  // Phone cameras often produce images larger than the 4 MB API limit.
  // Resize and encode as JPEG before sending so a normal camera photo uploads.
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      for (const quality of [0.84, 0.72, 0.6]) {
        const compressed = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
        if (compressed && compressed.size <= 2 * 1024 * 1024) {
          return new File([compressed], "phone-selfie.jpg", { type: "image/jpeg" });
        }
      }
    } catch { /* Use the original supported image when browser compression is unavailable. */ }
  }

  if (file.size <= 4 * 1024 * 1024) return file;
  throw new Error("This photo is too large to upload. Try taking it again.");
}

export default function PhoneCamera({ token }) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const sendPhoto = async (file) => {
    if (!file) return;
    setError("");
    setBusy(true);
    try {
      const selfie = await prepareSelfie(file);
      const response = await fetch(`/api/phone-camera/${encodeURIComponent(token)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image: { dataUrl: await fileToDataUrl(selfie) } }), cache: "no-store" });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Could not send the photo.");
      setDone(true);
    } catch (reason) { setError(reason.message || "Could not send the photo."); }
    finally { setBusy(false); }
  };

  return <main className="flex min-h-screen items-center justify-center bg-[#f8f5f0] p-5 text-[#2f2925]">
    <section className="w-full max-w-md rounded-3xl bg-white p-7 shadow-xl shadow-[#573c2812] ring-1 ring-[#80634820]">
      <p className="text-xs font-bold uppercase tracking-[.2em] text-[#9a6d63]">DateNexa · Identity check</p>
      <h1 className="mt-3 text-2xl font-semibold">Take your selfie</h1>
      <p className="mt-2 text-sm leading-6 text-[#766e67]">Use your phone’s front camera, then send the photo back to your verification page.</p>
      {done ? <p role="status" className="mt-6 rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">Selfie sent. You can return to your computer now.</p> : <label className="mt-6 flex min-h-14 cursor-pointer items-center justify-center rounded-xl bg-[#7f3f53] px-4 py-3 text-sm font-semibold text-white hover:bg-[#6f3447]">{busy ? "Sending selfie…" : "Open camera or choose selfie"}<input type="file" accept="image/jpeg,image/png,image/webp" capture="user" disabled={busy} className="sr-only" onChange={(event) => { sendPhoto(event.target.files?.[0]); event.target.value = ""; }} /></label>}
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      <p className="mt-5 text-xs leading-5 text-[#8a8179]">This one-time link expires after 5 minutes. Your image is sent securely through your DateNexa verification session.</p>
    </section>
  </main>;
}
