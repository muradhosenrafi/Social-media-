"use client";

import { useState } from "react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { Field, btnMain, btnSoft, inputCls } from "./fields";
import QRCode from "qrcode";

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: "include",
    cache: "no-store",
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success) throw new Error(data.message || "Could not update security settings.");
  return data;
}

export default function SecurityPanel() {
  const { t } = useLanguage();
  const router = useRouter();
  const [f, setF] = useState({ cur: "", next: "", conf: "" });
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState("");
  const [twoStep, setTwoStep] = useState(false);
  const [twoFactorMethod, setTwoFactorMethod] = useState(null);
  const [setup, setSetup] = useState(null);
  const [qrImage, setQrImage] = useState("");
  const [setupCode, setSetupCode] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/api/auth/security")
      .then((data) => {
        setTwoStep(data.twoFactorEnabled === true);
        setTwoFactorMethod(data.twoFactorMethod || null);
      })
      .catch((error) => setMsg(error.message));
  }, []);

  useEffect(() => {
    let active = true;
    if (!setup?.otpauthUri) {
      setQrImage("");
      return undefined;
    }
    QRCode.toDataURL(setup.otpauthUri, { width: 220, margin: 1, errorCorrectionLevel: "M" })
      .then((image) => { if (active) setQrImage(image); })
      .catch(() => { if (active) setQrImage(""); });
    return () => { active = false; };
  }, [setup?.otpauthUri]);

  const set = (k) => (e) => {
    setF((s) => ({ ...s, [k]: e.target.value }));
    setMsg("");
  };

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!f.cur) er.cur = t("settings.err.required");
    if (f.next.length < 8) er.next = t("sec.errShort");
    if (f.conf !== f.next) er.conf = t("sec.errMatch");
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    setMsg("");
    try {
      const result = await api("/api/auth/security/password", {
        method: "PUT",
        body: JSON.stringify({ currentPassword: f.cur, newPassword: f.next, confirmPassword: f.conf }),
      });
      setF({ cur: "", next: "", conf: "" });
      setMsg(result.message || t("sec.updated"));
    } catch (error) {
      setMsg(error.message);
    } finally {
      setBusy(false);
    }
  };

  const startTwoFactorSetup = async () => {
    if (!f.cur) {
      setErrors((current) => ({ ...current, cur: t("settings.err.required") }));
      setMsg("Enter your current password to set up the authenticator app.");
      return;
    }
    setBusy(true);
    setMsg("");
    try {
      const result = await api("/api/auth/security/two-factor/setup", {
        method: "POST",
        body: JSON.stringify({ currentPassword: f.cur }),
      });
      setSetup(result);
      setSetupCode("");
      setMsg(result.message || "Scan the QR code and verify a code to enable two-step verification.");
    } catch (error) {
      setMsg(error.message);
    } finally {
      setBusy(false);
    }
  };

  const confirmTwoFactorSetup = async (event) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(setupCode)) {
      setMsg("Enter the 6-digit code shown in your authenticator app.");
      return;
    }
    setBusy(true);
    setMsg("");
    try {
      const result = await api("/api/auth/security/two-factor/confirm", {
        method: "POST",
        body: JSON.stringify({ code: setupCode }),
      });
      setTwoStep(true);
      setTwoFactorMethod("authenticator");
      setSetup(null);
      setQrImage("");
      setSetupCode("");
      setMsg(result.message || "Authenticator two-step verification is enabled.");
    } catch (error) {
      setMsg(error.message);
    } finally {
      setBusy(false);
    }
  };

  const disableTwoFactor = async () => {
    if (!f.cur) {
      setErrors((current) => ({ ...current, cur: t("settings.err.required") }));
      setMsg("Enter your current password to turn off two-step verification.");
      return;
    }
    setBusy(true);
    setMsg("");
    try {
      const result = await api("/api/auth/security/two-factor", {
        method: "PUT",
        body: JSON.stringify({ enabled: false, currentPassword: f.cur }),
      });
      setTwoStep(false);
      setTwoFactorMethod(null);
      setSetup(null);
      setMsg(result.message || "Two-step verification is disabled.");
    } catch (error) {
      setMsg(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <form onSubmit={submit} noValidate className="space-y-4">
        <h2 className="text-lg font-bold">{t("sec.password")}</h2>
        <Field label={t("sec.current")} error={errors.cur}>
          {(p) => <input {...p} type="password" autoComplete="current-password" value={f.cur} onChange={set("cur")} className={inputCls} />}
        </Field>
        <Field label={t("sec.new")} error={errors.next}>
          {(p) => <input {...p} type="password" autoComplete="new-password" value={f.next} onChange={set("next")} className={inputCls} />}
        </Field>
        <Field label={t("sec.confirm")} error={errors.conf}>
          {(p) => <input {...p} type="password" autoComplete="new-password" value={f.conf} onChange={set("conf")} className={inputCls} />}
        </Field>
        <button type="submit" disabled={busy} className={`${btnMain} w-full py-3`}>{busy ? "Saving…" : t("sec.update")}</button>
        <p role="status" aria-live="polite" className={`min-h-5 text-sm ${msg.toLowerCase().includes("incorrect") || msg.toLowerCase().includes("could not") || msg.toLowerCase().includes("match") ? "text-red-600" : "text-emerald-600"}`}>{msg}</p>
      </form>

      <section className="flex items-center justify-between gap-4 rounded-2xl bg-muted p-4">
        <div>
          <h2 className="text-sm font-bold">{t("sec.twoStep")}</h2>
          <p className="text-xs text-ink/70">{twoStep ? (twoFactorMethod === "authenticator" ? "Authenticator app is connected." : "Email login codes are enabled. You can also set up an authenticator app.") : "Use an authenticator app to generate a fresh login code."}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={twoStep}
          aria-label={t("sec.twoStep")}
          onClick={twoStep ? disableTwoFactor : startTwoFactorSetup}
          disabled={busy}
          className={`relative h-7 w-12 shrink-0 rounded-full transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-maroon-200 ${
            twoStep ? "bg-maroon-700" : "bg-ink/30"
          }`}
        >
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${twoStep ? "left-6" : "left-1"}`} />
        </button>
      </section>

      {twoStep && twoFactorMethod === "email" && !setup && (
        <button type="button" disabled={busy} onClick={startTwoFactorSetup} className={btnSoft}>
          Switch to authenticator app
        </button>
      )}

      {setup && (
        <form onSubmit={confirmTwoFactorSetup} className="space-y-4 rounded-2xl border border-ink/10 bg-surface p-5">
          <div>
            <h3 className="font-bold">Connect your authenticator app</h3>
            <p className="mt-1 text-sm text-ink/70">Scan this QR code with Google Authenticator, Microsoft Authenticator, or another TOTP app.</p>
          </div>
          {qrImage ? (
            <img src={qrImage} alt="Authenticator setup QR code" className="mx-auto h-[220px] w-[220px] rounded-xl bg-white p-2" />
          ) : (
            <div role="status" className="mx-auto grid h-[220px] w-[220px] place-items-center rounded-xl bg-muted text-sm text-ink/70">Preparing QR code…</div>
          )}
          <details className="rounded-xl bg-muted p-3">
            <summary className="cursor-pointer text-sm font-semibold">Can’t scan the QR code?</summary>
            <p className="mt-2 break-all font-mono text-xs" dir="ltr">{setup.secret}</p>
            <p className="mt-1 text-xs text-ink/65">Enter this setup key manually in your authenticator app. Keep it private.</p>
          </details>
          <Field label="6-digit authenticator code">
            {(p) => <input {...p} value={setupCode} onChange={(event) => setSetupCode(event.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" className={inputCls} />}
          </Field>
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" disabled={busy} onClick={() => { setSetup(null); setSetupCode(""); setQrImage(""); }} className={btnSoft}>Cancel</button>
            <button type="submit" disabled={busy || setupCode.length !== 6} className={btnMain}>{busy ? "Checking…" : "Verify code and turn on"}</button>
          </div>
        </form>
      )}

      <LogoutAll t={t} router={router} />
    </div>
  );
}

function LogoutAll({ t, router }) {
  const [done, setDone] = useState("");
  const [busy, setBusy] = useState(false);
  const signOutAll = async () => {
    setBusy(true);
    setDone("");
    try {
      const result = await api("/api/auth/logout-all", { method: "POST", body: JSON.stringify({}) });
      setDone(result.message || t("sec.logoutAll.done"));
      router.replace("/login");
    } catch (error) {
      setDone(error.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      <button type="button" onClick={signOutAll} disabled={busy} className={btnSoft}>
        {busy ? "Signing out…" : t("sec.logoutAll")}
      </button>
      <p role="status" aria-live="polite" className="mt-2 min-h-5 text-sm text-emerald-600">
        {done}
      </p>
    </div>
  );
}
