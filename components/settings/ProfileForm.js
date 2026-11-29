"use client";

import { useEffect, useMemo, useState } from "react";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { currentUser, profiles } from "@/lib/mock-data";
import { personalInfoFromProfile, readPersonalInfo } from "@/lib/personal-info";
import { saveRegisteredProfile, useRegisteredProfile } from "@/lib/registered-profile";
import { Field, Select, btnMain, inputCls } from "./fields";

const me = profiles[currentUser.username];
const [first0, ...rest0] = me.name.split(" ");
const [d0, m0, y0] = me.birthday.split("/");

const initial = {
  first: first0,
  last: rest0.join(" "),
  day: String(Number(d0)),
  month: String(Number(m0)),
  year: y0,
  gender: me.gender ?? "",
  status: me.relationship,
  contact: "",
  phone: "",
  phoneVerified: false,
};
const ROLE_KEY = "dateflow.datingRole";
const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001").replace(/\/+$/, "");
const datingRoles = ["host", "guest", "member"];

const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
export default function ProfileForm() {
  const { t, lang } = useLanguage();
  const registeredProfile = useRegisteredProfile();
  const [v, setV] = useState(initial);
  const [datingRole, setDatingRole] = useState("member");
  const [phoneCode, setPhoneCode] = useState("");
  const [phoneCodeSent, setPhoneCodeSent] = useState(false);
  const [phoneBusy, setPhoneBusy] = useState(false);
  const [phoneMessage, setPhoneMessage] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [resendIn, setResendIn] = useState(0);
  const [profileLoading, setProfileLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");

  useEffect(() => {
    let active = true;
    fetch(`${API_URL}/api/auth/me`, { credentials: "include", cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => { if (active && data?.success && data.user) saveRegisteredProfile(data.user); })
      .catch(() => {})
      .finally(() => { if (active) setProfileLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!resendIn) return undefined;
    const timer = window.setTimeout(() => setResendIn((remaining) => Math.max(remaining - 1, 0)), 1000);
    return () => window.clearTimeout(timer);
  }, [resendIn]);

  useEffect(() => {
    const saved = readPersonalInfo(initial);
    let registered = null;
    try { registered = JSON.parse(localStorage.getItem("dateNexa:userProfile") || "null"); } catch {}
    const loaded = {
      ...personalInfoFromProfile(registeredProfile || registered, saved),
      contact: registeredProfile?.email || registered?.email || (isEmail(saved.contact) ? saved.contact : ""),
      phone: registeredProfile?.phone || registered?.phone || "",
      phoneVerified: registeredProfile?.phoneVerified === true || registered?.phoneVerified === true,
    };
    setV(loaded);
    const role = registeredProfile?.datingRole || (() => { try { return localStorage.getItem(ROLE_KEY); } catch { return null; } })() || "member";
    setDatingRole(role);
  }, [registeredProfile]);

  const months = useMemo(() => {
    const f = new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-US", { month: "long" });
    return Array.from({ length: 12 }, (_, i) => f.format(new Date(2000, i, 1)));
  }, [lang]);

  // ১৮ বছরের কম বয়স বাদ
  const years = useMemo(() => {
    const top = new Date().getFullYear() - 18;
    return Array.from({ length: 83 }, (_, i) => String(top - i));
  }, []);

  const requestPhoneCode = async () => {
    setPhoneBusy(true);
    setPhoneError("");
    setPhoneMessage("");
    try {
      const response = await fetch(`${API_URL}/api/profile/phone/request-otp`, {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: v.phone }), cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) throw new Error(data.message || "Could not send the SMS code.");
      setPhoneCodeSent(true);
      setPhoneCode("");
      setResendIn(60);
      setPhoneMessage(data.message || "A verification code was sent by SMS.");
      return true;
    } catch (error) { setPhoneError(error.message || "Could not send the SMS code."); }
    finally { setPhoneBusy(false); }
    return false;
  };

  const verifyPhoneCode = async () => {
    setPhoneBusy(true);
    setPhoneError("");
    setPhoneMessage("");
    try {
      const response = await fetch(`${API_URL}/api/profile/phone/verify-otp`, {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ otp: phoneCode }), cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) throw new Error(data.message || "Could not verify the SMS code.");
      setV((current) => ({ ...current, phone: `+${data.user.phone}`, phoneVerified: true }));
      setPhoneCodeSent(false);
      setPhoneCode("");
      setPhoneMessage(t("settings.phone.verified"));
      saveRegisteredProfile({ ...(registeredProfile || {}), ...data.user });
    } catch (error) { setPhoneError(error.message || "Could not verify the SMS code."); }
    finally { setPhoneBusy(false); }
  };

  const saveProfile = async () => {
    if (!registeredProfile?.id) return;
    setSavingProfile(true);
    setProfileError("");
    setProfileMessage("");
    const birthday = `${v.year}-${String(v.month).padStart(2, "0")}-${String(v.day).padStart(2, "0")}`;
    try {
      const response = await fetch(`${API_URL}/api/profile/${encodeURIComponent(registeredProfile.id)}`, {
        method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName: v.first, lastName: v.last, dob: birthday, gender: v.gender, relationship: v.status, datingRole }),
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) throw new Error(data.message || "Could not save profile changes.");
      saveRegisteredProfile({ ...registeredProfile, ...data.user });
      try { localStorage.setItem(ROLE_KEY, data.user.datingRole || datingRole); } catch {}
      setProfileMessage(lang === "bn" ? "প্রোফাইলের তথ্য সংরক্ষণ হয়েছে।" : "Profile details saved.");
    } catch (error) {
      setProfileError(error.message || "Could not save profile changes.");
    } finally {
      setSavingProfile(false);
    }
  };

  if (profileLoading && !registeredProfile) return <p className="rounded-xl bg-muted/60 p-4 text-sm text-ink/60">Loading registration details…</p>;

  return (
    <div className="space-y-5">
      <p className="rounded-xl bg-muted/60 p-3 text-xs leading-5 text-ink/65">{lang === "bn" ? "আপনার নাম, জন্মতারিখ, gender, relationship status এবং Dating role এখানে বদলে সংরক্ষণ করতে পারবেন। ইমেইল পরিবর্তন করা যাবে না।" : "Edit and save your name, date of birth, gender, relationship status, and dating role here. Email cannot be changed."}</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t("settings.field.firstName")}>
          {(p) => <input {...p} value={v.first} onChange={(event) => setV((current) => ({ ...current, first: event.target.value }))} autoComplete="given-name" className={inputCls} />}
        </Field>
        <Field label={t("settings.field.surname")}>
          {(p) => <input {...p} value={v.last} onChange={(event) => setV((current) => ({ ...current, last: event.target.value }))} autoComplete="family-name" className={inputCls} />}
        </Field>
      </div>

      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold">{t("settings.field.dob")}</legend>
        <div className="grid grid-cols-3 gap-3">
          <Select aria-label={t("settings.field.day")} value={v.day} onChange={(event) => setV((current) => ({ ...current, day: event.target.value }))}>
            <option value="">{t("settings.field.day")}</option>
            {Array.from({ length: 31 }, (_, i) => (
              <option key={i + 1} value={String(i + 1)}>{i + 1}</option>
            ))}
          </Select>
          <Select aria-label={t("settings.field.month")} value={v.month} onChange={(event) => setV((current) => ({ ...current, month: event.target.value }))}>
            <option value="">{t("settings.field.month")}</option>
            {months.map((m, i) => (
              <option key={m} value={String(i + 1)}>{m}</option>
            ))}
          </Select>
          <Select aria-label={t("settings.field.year")} value={v.year} onChange={(event) => setV((current) => ({ ...current, year: event.target.value }))}>
            <option value="">{t("settings.field.year")}</option>
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </Select>
        </div>
      </fieldset>

      <Field label={t("settings.field.gender")}>
        {(p) => (
          <Select {...p} value={v.gender} onChange={(event) => setV((current) => ({ ...current, gender: event.target.value }))}>
            <option value="">{t("settings.field.genderPlaceholder")}</option>
            {["male", "female", "other"].map((g) => (
              <option key={g} value={g}>{t(`settings.gender.${g}`)}</option>
            ))}
          </Select>
        )}
      </Field>

      <Field label={t("settings.field.status")}>
        {(p) => (
          <Select {...p} value={v.status} onChange={(event) => setV((current) => ({ ...current, status: event.target.value }))}>
            {["single", "in_relationship", "married"].map((s) => (
              <option key={s} value={s}>{t(`profile.status.${s}`)}</option>
            ))}
          </Select>
        )}
      </Field>

      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold">{t("dating.roleTitle")}</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {datingRoles.map((role) => (
            <label key={role} className={`cursor-pointer rounded-xl border p-3 transition ${datingRole === role ? "border-maroon-700 bg-maroon-50 ring-1 ring-maroon-200" : "border-ink/15 hover:bg-muted"}`}>
              <span className="flex items-center gap-2 font-semibold"><input type="radio" name="datingRole" value={role} checked={datingRole === role} onChange={() => setDatingRole(role)} className="accent-maroon-700" />{t(`dating.role.${role}`)}</span>
              <span className="mt-2 block text-xs leading-5 text-ink/70">{t(`dating.role.${role}.desc`)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <Field label={t("settings.field.contact")}>
        {(p) => (
          <input
            {...p}
            value={v.contact}
            readOnly
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder={t("settings.phone.emailPlaceholder")}
            className={inputCls}
          />
        )}
      </Field>

      {profileError && <p role="alert" className="text-sm text-red-600">{profileError}</p>}
      {profileMessage && <p role="status" className="text-sm text-emerald-700">{profileMessage}</p>}
      <button type="button" onClick={saveProfile} disabled={savingProfile || !v.first.trim() || !v.last.trim() || !v.day || !v.month || !v.year || !v.gender} className={`${btnMain} w-full py-3 disabled:cursor-not-allowed disabled:opacity-60`}>
        {savingProfile ? (lang === "bn" ? "সংরক্ষণ হচ্ছে…" : "Saving…") : (lang === "bn" ? "পরিবর্তন সংরক্ষণ করুন" : "Save changes")}
      </button>

      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">{t("settings.phone.title")}</legend>
        <input
          type="tel"
          value={v.phone}
          onChange={(event) => { setV((current) => ({ ...current, phone: event.target.value })); setPhoneError(""); setPhoneMessage(""); }}
          disabled={v.phoneVerified || phoneCodeSent || phoneBusy}
          inputMode="tel"
          autoComplete="tel"
          placeholder={t("settings.phone.placeholder")}
          className={inputCls}
        />
        {v.phoneVerified ? (
          <p className="text-xs font-semibold text-emerald-700">✓ {t("settings.phone.locked")}</p>
        ) : (
          <>
            {!phoneCodeSent && <button type="button" onClick={requestPhoneCode} disabled={phoneBusy || !v.phone.trim()} className={`${btnMain} py-2.5`}>
              {phoneBusy ? t("settings.phone.sending") : t("settings.phone.send")}
            </button>}
            {phoneCodeSent && <div className="space-y-2">
              <label className="block text-sm font-medium" htmlFor="phone-otp">{t("settings.phone.codeLabel")}</label>
              <input id="phone-otp" value={phoneCode} onChange={(event) => setPhoneCode(event.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder={t("settings.phone.codePlaceholder")} className={inputCls} />
              <button type="button" onClick={verifyPhoneCode} disabled={phoneBusy || phoneCode.length !== 6} className={`${btnMain} py-2.5`}>
                {phoneBusy ? t("settings.phone.checking") : t("settings.phone.verify")}
              </button>
              <button type="button" onClick={requestPhoneCode} disabled={phoneBusy || resendIn > 0} className="text-sm font-medium text-maroon-700 underline disabled:opacity-50">
                {resendIn > 0 ? (lang === "bn" ? `${resendIn} সেকেন্ড পর আবার কোড পাঠান` : `Resend code in ${resendIn}s`) : t("settings.phone.resend")}
              </button>
            </div>}
          </>
        )}
        {phoneError && <p role="alert" className="text-sm text-red-600">{phoneError}</p>}
        {phoneMessage && <p role="status" className="text-sm text-emerald-700">{phoneMessage}</p>}
      </fieldset>

    </div>
  );
}
