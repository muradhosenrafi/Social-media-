"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { savePersonalInfo } from "@/lib/personal-info";
import { saveRegisteredProfile } from "@/lib/registered-profile";
import { resetVerification } from "@/lib/verification";
import OtpPanel from "./OtpPanel";
import {
  ChevronDownIcon,
  EyeIcon,
  EyeOffIcon,
  FemaleIcon,
  HeartIcon,
  LockIcon,
  LogoMark,
  MailIcon,
  MaleIcon,
  OtherIcon,
  UserIcon,
} from "./Icons";

// Set NEXT_PUBLIC_API_URL to the backend origin, for example http://localhost:5001.
const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001").replace(/\/+$/, "");

const genders = [
  { value: "male", label: "Male", Icon: MaleIcon },
  { value: "female", label: "Female", Icon: FemaleIcon },
  { value: "other", label: "Other", Icon: OtherIcon },
];

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];
const THIS_YEAR = new Date().getFullYear();
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const YEARS = Array.from({ length: 100 }, (_, i) => THIS_YEAR - i);

// নাম: যেকোনো ভাষার অক্ষর (বাংলা/English), স্পেস, . ' - ; ১-৩০ অক্ষর
const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M}\s.'-]{0,29}$/u;
const USERNAME_RE = /^[a-z0-9._]{3,30}$/;
const BANGLA_ROMAN = {
  "অ": "o", "আ": "a", "ই": "i", "ঈ": "i", "উ": "u", "ঊ": "u", "ঋ": "ri", "এ": "e", "ঐ": "oi", "ও": "o", "ঔ": "ou",
  "া": "a", "ি": "i", "ী": "i", "ু": "u", "ূ": "u", "ৃ": "ri", "ে": "e", "ৈ": "oi", "ো": "o", "ৌ": "ou",
  "ক": "k", "খ": "kh", "গ": "g", "ঘ": "gh", "ঙ": "ng", "চ": "ch", "ছ": "chh", "জ": "j", "ঝ": "jh", "ঞ": "n",
  "ট": "t", "ঠ": "th", "ড": "d", "ঢ": "dh", "ণ": "n", "ত": "t", "থ": "th", "দ": "d", "ধ": "dh", "ন": "n",
  "প": "p", "ফ": "f", "ব": "b", "ভ": "bh", "ম": "m", "য": "j", "র": "r", "ল": "l", "শ": "sh", "ষ": "sh", "স": "s", "হ": "h", "ং": "ng", "ঃ": "h", "ঁ": "n",
};
// ইমেইল: example@mail.com
const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const PHONE_RE = /^\+?[0-9]{10,15}$/;
// পাসওয়ার্ড: ৮-৬৪ অক্ষর, অন্তত ১টি অক্ষর আর ১টি সংখ্যা
const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/;

const field =
  "flex h-[60px] items-center gap-3 rounded-2xl border border-[#e6dff0] bg-white px-4 text-[#6b5b95] transition focus-within:border-[#e91e63] focus-within:ring-4 focus-within:ring-[#ffd3e6]";
const input =
  "h-full w-full bg-transparent text-base text-[#1b1035] outline-none placeholder:text-[#8a82a8]";
const label = "mb-2 block text-[17px] font-semibold text-[#1b1035]";

function SelectBox({ value, onChange, placeholder, options, ariaLabel }) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={onChange}
        aria-label={ariaLabel}
        className={`h-[56px] w-full cursor-pointer appearance-none rounded-2xl border border-[#e6dff0] bg-white pl-4 pr-9 text-base outline-none transition focus:border-[#e91e63] focus:ring-4 focus:ring-[#ffd3e6] ${
          value ? "text-[#1b1035]" : "text-[#8a82a8]"
        }`}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1b1035]" />
    </div>
  );
}

const dayOptions = DAYS.map((d) => ({ value: String(d), label: String(d) }));
const monthOptions = MONTHS.map((m, i) => ({ value: String(i + 1), label: m }));
const yearOptions = YEARS.map((y) => ({ value: String(y), label: String(y) }));

export default function RegisterForm() {
  const router = useRouter();
  const [step, setStep] = useState("form"); // "form" | "otp"
  const [contactMethod, setContactMethod] = useState("email");
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    username: "",
    gender: "male",
    day: "",
    month: "",
    year: "",
    contact: "",
    password: "",
    accountType: "client",
  });
  const [errors, setErrors] = useState({});
  const [usernameSuggestions, setUsernameSuggestions] = useState([]);
  const [usernameManuallyEdited, setUsernameManuallyEdited] = useState(false);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const toUsernamePart = (value) => {
      const source = value.trim();
      let romanized = "";
      for (let index = 0; index < source.length; index += 1) {
        const char = source[index];
        if (char === "্") continue;
        const mapped = BANGLA_ROMAN[char];
        if (mapped) {
          romanized += mapped;
          if (/[ক-হ]/.test(char) && index + 1 < source.length && /[ক-হ]/.test(source[index + 1])) romanized += "a";
        } else romanized += char;
      }
      return romanized.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, "");
    };
    const first = toUsernamePart(form.firstName);
    const last = toUsernamePart(form.lastName);
    if (!form.firstName.trim() || !form.lastName.trim()) {
      setUsernameSuggestions([]);
      return;
    }

    const fallback = (first && last ? `${first}.${last}` : "dateuser").replace(/\.+/g, ".").replace(/^\.|\.$/g, "").slice(0, 30);
    if (!usernameManuallyEdited && fallback.length >= 3) {
      setForm((current) => ({ ...current, username: fallback }));
    }

    let active = true;
    const timer = setTimeout(async () => {
      setSuggestionsLoading(true);
      try {
        const params = new URLSearchParams({ firstName: form.firstName.trim(), lastName: form.lastName.trim() });
        const response = await fetch(`${API_URL}/api/users/username-suggestions?${params}`);
        const data = await response.json().catch(() => ({}));
        if (!active || !response.ok || !data.success) return;
        const suggestions = Array.isArray(data.suggestions) ? data.suggestions : [];
        setUsernameSuggestions(suggestions);
        if (!usernameManuallyEdited && suggestions[0]) {
          setForm((current) => ({ ...current, username: suggestions[0] }));
        }
      } catch {
        if (active) setUsernameSuggestions([]);
      } finally {
        if (active) setSuggestionsLoading(false);
      }
    }, 350);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [form.firstName, form.lastName, usernameManuallyEdited]);

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({
      ...er,
      [k]: undefined,
      form: undefined,
      ...(["day", "month", "year"].includes(k) ? { dob: undefined } : {}),
    }));
  };

  const validate = () => {
    const er = {};
    if (!form.firstName.trim()) er.firstName = "Enter your first name.";
    else if (!NAME_RE.test(form.firstName.trim()))
      er.firstName = "Use letters only (max 30 characters).";

    if (!form.lastName.trim()) er.lastName = "Enter your last name.";
    else if (!NAME_RE.test(form.lastName.trim()))
      er.lastName = "Use letters only (max 30 characters).";

    if (!form.username.trim()) er.username = "Choose a username so people can find you.";
    else if (!USERNAME_RE.test(form.username.trim().toLowerCase()))
      er.username = "Use 3–30 lowercase letters, numbers, dots, or underscores.";

    if (!form.day || !form.month || !form.year) {
      er.dob = "Select your day, month and year of birth.";
    } else {
      const d = Number(form.day);
      const m = Number(form.month);
      const y = Number(form.year);
      const date = new Date(y, m - 1, d);
      if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) {
        er.dob = "This date does not exist.";
      } else {
        const today = new Date();
        let age = today.getFullYear() - y;
        const beforeBirthday =
          today.getMonth() < m - 1 || (today.getMonth() === m - 1 && today.getDate() < d);
        if (beforeBirthday) age -= 1;
        if (age < 18) er.dob = "You must be at least 18 years old.";
      }
    }

    const c = form.contact.trim();
    const phone = c.replace(/[\s()-]/g, "");
    if (!c) er.contact = contactMethod === "email" ? "Enter your email address." : "Enter your phone number.";
    else if (contactMethod === "email" && !EMAIL_RE.test(c)) er.contact = "Enter a valid email address.";
    else if (contactMethod === "phone" && !PHONE_RE.test(phone)) er.contact = "Enter a valid phone number.";
    if (!form.password) er.password = "Enter a password.";
    else if (!PASSWORD_RE.test(form.password))
      er.password = "Use 8+ characters with at least 1 letter and 1 number.";
    return er;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const er = validate();
    setErrors(er);
    if (Object.keys(er).length) return;

    setLoading(true);
    try {
      const dob = `${form.year}-${String(form.month).padStart(2, "0")}-${String(form.day).padStart(2, "0")}`;
      const contact = form.contact.trim();
      const contactValue = contactMethod === "email" ? contact.toLowerCase() : contact.replace(/[\s()-]/g, "");
      const registration = {
        username: form.username.trim().toLowerCase(),
        name: `${form.firstName.trim()} ${form.lastName.trim()}`,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        gender: form.gender,
        dob,
        [contactMethod]: contactValue,
        password: form.password,
        accountType: form.accountType,
      };
      const sendRegistration = async (locationData = {}) => {
        const response = await fetch(`${API_URL}/api/auth/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...registration, ...locationData }),
        });
        return {
          response,
          data: await response.json().catch(() => ({})),
        };
      };

      let { response: res, data } = await sendRegistration();

      if (res.ok && data.requiresGps) {
        const locationCoordinates = await new Promise((resolve) => {
          if (!navigator.geolocation) {
            resolve(null);
            return;
          }

          navigator.geolocation.getCurrentPosition(
            ({ coords }) =>
              resolve({
                latitude: coords.latitude,
                longitude: coords.longitude,
              }),
            () => resolve(null),
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
          );
        });

        ({ response: res, data } = await sendRegistration(
          locationCoordinates
            ? { locationCoordinates }
            : { gpsUnavailable: true }
        ));
      }

      if (!res.ok) {
        // backend theke asha error message dekhabe
        setErrors({ form: data.message || "Registration failed. Please try again." });
        return;
      }
      if (!data.success) {
        setErrors({ form: data.message || "Registration failed. Please try again." });
        return;
      }

      setStep("otp"); // success hole OTP screen e jabe
    } catch (err) {
      setErrors({ form: `Could not connect to the DateNexa backend at ${API_URL}. Start the backend and check its .env settings.` });
    } finally {
      setLoading(false);
    }
  };

  if (step === "otp") {
    const finishRegistration = (user = {}) => {
      const fallbackDob = `${form.year}-${String(form.month).padStart(2, "0")}-${String(form.day).padStart(2, "0")}`;
      const profile = {
        id: user.id || "",
        username: user.username || `${form.firstName} ${form.lastName}`,
        firstName: user.firstName || form.firstName.trim(),
        lastName: user.lastName || form.lastName.trim(),
        gender: user.gender || form.gender,
        dob: user.dob || fallbackDob,
        relationship: user.relationship || "single",
        email: user.email || (contactMethod === "email" ? form.contact.trim().toLowerCase() : ""),
        phone: user.phone || (contactMethod === "phone" ? form.contact.replace(/[\s()-]/g, "") : ""),
        avatar: user.avatar || null,
        location: user.location || null,
      };
      const dob = new Date(profile.dob);
      const validDob = !Number.isNaN(dob.getTime());

      try {
        localStorage.setItem("dateNexa:userId", profile.id);
        localStorage.setItem("dateNexa:userName", profile.username);
        localStorage.setItem("dateNexa:userLocation", JSON.stringify(profile.location));
      } catch {}
      saveRegisteredProfile(profile);
      savePersonalInfo({
        first: profile.firstName,
        last: profile.lastName,
        day: validDob ? String(dob.getUTCDate()) : "",
        month: validDob ? String(dob.getUTCMonth() + 1) : "",
        year: validDob ? String(dob.getUTCFullYear()) : "",
        gender: profile.gender,
      });
      resetVerification();
      router.push("/dashboard");
    };

    return (
      <OtpPanel
        contact={form.contact.trim()}
        channel={contactMethod}
        onBack={() => setStep("form")}
        onVerified={finishRegistration}
      />
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto w-full max-w-md" noValidate>
      <div className="mb-6 flex items-center justify-center gap-2 md:hidden">
        <LogoMark className="h-8 w-9" />
        <span className="text-2xl font-bold text-[#1b1035]">
          Date<span className="text-[#e91e63]">Flow</span>
        </span>
      </div>

      <HeartIcon className="absolute right-6 top-6 hidden h-12 w-12 -rotate-6 text-[#f48fb1] md:block" />

      <h2 className="text-center text-3xl font-bold tracking-tight text-[#1b1035] sm:text-[34px]">
        Create Your Account
      </h2>
      <p className="mt-2 text-center text-[17px] text-[#5b5078]">Join DateNexa and start your journey</p>

      <div className="mt-10 space-y-4">
        <fieldset>
          <legend className={label}>I want to join as</legend>
          <div className="grid grid-cols-2 gap-3">
            {[["client", "Client", "Find people and book services."], ["partner", "Partner", "Offer services and receive bookings."]].map(([value, title, description]) => (
              <label key={value} className={`cursor-pointer rounded-2xl border p-3 transition ${form.accountType === value ? "border-[#e91e63] bg-[#fff0f6] ring-2 ring-[#ffd3e6]" : "border-[#e6dff0] bg-white hover:border-[#f3b2cd]"}`}>
                <input className="sr-only" type="radio" name="accountType" value={value} checked={form.accountType === value} onChange={set("accountType")} />
                <span className="block font-semibold text-[#1b1035]">{title}</span>
                <span className="mt-1 block text-xs leading-4 text-[#6b5b95]">{description}</span>
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-[#6b5b95]">Both account types can use the Dating section. Partner profiles need Admin approval before appearing in search.</p>
        </fieldset>
        <div>
          <label className={field}>
            <UserIcon className="h-6 w-6 shrink-0" />
            <input
              className={input}
              placeholder="First Name"
              autoComplete="given-name"
              value={form.firstName}
              onChange={set("firstName")}
              aria-label="First name"
              aria-invalid={!!errors.firstName}
            />
          </label>
          {errors.firstName && <p className="mt-1.5 text-sm text-red-500">{errors.firstName}</p>}
        </div>
        <div>
          <label className={field}>
            <UserIcon className="h-6 w-6 shrink-0" />
            <input
              className={input}
              placeholder="Last Name"
              autoComplete="family-name"
              value={form.lastName}
              onChange={set("lastName")}
              aria-label="Last name"
              aria-invalid={!!errors.lastName}
            />
          </label>
          {errors.lastName && <p className="mt-1.5 text-sm text-red-500">{errors.lastName}</p>}
        </div>
      </div>

      <div className="mt-4">
        <label className={field}>
          <span className="text-lg font-semibold">@</span>
          <input
            className={input}
            placeholder="Username"
            autoComplete="username"
            value={form.username}
            onChange={(event) => {
              setUsernameManuallyEdited(true);
              set("username")(event);
            }}
            aria-label="Username"
            aria-invalid={!!errors.username}
            maxLength={30}
          />
        </label>
        <p className="mt-1.5 text-xs text-[#6b5b95]">
          {suggestionsLoading ? "Finding available usernames…" : "Suggested from your name. You can edit it; people can search this username."}
        </p>
        {usernameSuggestions.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2" aria-label="Available username suggestions">
            {usernameSuggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => {
                  setUsernameManuallyEdited(true);
                  setForm((current) => ({ ...current, username: suggestion }));
                  setErrors((current) => ({ ...current, username: undefined }));
                }}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${form.username === suggestion ? "border-[#e91e63] bg-[#fff0f6] text-[#e91e63]" : "border-[#e6dff0] text-[#6b5b95] hover:border-[#e91e63]"}`}
              >
                @{suggestion}
              </button>
            ))}
          </div>
        )}
        {errors.username && <p className="mt-1.5 text-sm text-red-500">{errors.username}</p>}
      </div>

      <fieldset className="mt-6">
        <legend className={label}>Gender</legend>
        <div className="grid grid-cols-3 gap-3">
          {genders.map(({ value, label: text, Icon }) => {
            const active = form.gender === value;
            return (
              <label
                key={value}
                className={`flex h-[52px] cursor-pointer items-center justify-center gap-2 rounded-2xl border text-[15px] font-medium transition has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[#ffd3e6] ${
                  active
                    ? "border-[#e91e63] bg-[#fff0f6] text-[#1b1035]"
                    : "border-[#e6dff0] bg-white text-[#3d3358] hover:border-[#f3b2cd]"
                }`}
              >
                <input
                  type="radio"
                  name="gender"
                  value={value}
                  checked={active}
                  onChange={set("gender")}
                  className="sr-only"
                />
                <Icon className={`h-5 w-5 ${active ? "text-[#e91e63]" : "text-[#6b5b95]"}`} />
                {text}
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="mt-6">
        <legend className={label}>Date of Birth</legend>
        <div className="grid grid-cols-3 gap-3">
          <SelectBox
            value={form.day}
            onChange={set("day")}
            placeholder="Day"
            options={dayOptions}
            ariaLabel="Day of birth"
          />
          <SelectBox
            value={form.month}
            onChange={set("month")}
            placeholder="Month"
            options={monthOptions}
            ariaLabel="Month of birth"
          />
          <SelectBox
            value={form.year}
            onChange={set("year")}
            placeholder="Year"
            options={yearOptions}
            ariaLabel="Year of birth"
          />
        </div>
        {errors.dob && <p className="mt-1.5 text-sm text-red-500">{errors.dob}</p>}
      </fieldset>

      <div className="mt-6">
        <div className="mb-3 grid grid-cols-2 gap-2 rounded-2xl bg-[#f7f3fa] p-1">
          {[{ value: "email", text: "Email" }, { value: "phone", text: "Phone number" }].map(({ value, text }) => (
            <button
              key={value}
              type="button"
              aria-pressed={contactMethod === value}
              onClick={() => {
                setContactMethod(value);
                setForm((current) => ({ ...current, contact: "" }));
                setErrors((current) => ({ ...current, contact: undefined, form: undefined }));
              }}
              className={`rounded-xl px-3 py-2.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#ffd3e6] ${contactMethod === value ? "bg-white text-[#e91e63] shadow-sm" : "text-[#6b5b95] hover:text-[#1b1035]"}`}
            >
              {text}
            </button>
          ))}
        </div>
        <label htmlFor="contact" className={label}>{contactMethod === "email" ? "Email address" : "Phone number"}</label>
        <div className={field}>
          <MailIcon className="h-6 w-6 shrink-0" />
          <input
            id="contact"
            type={contactMethod === "email" ? "email" : "tel"}
            inputMode={contactMethod === "email" ? "email" : "tel"}
            className={input}
            placeholder={contactMethod === "email" ? "Enter your email address" : "Enter your phone number, e.g. +8801XXXXXXXXX"}
            autoComplete={contactMethod === "email" ? "email" : "tel"}
            value={form.contact}
            onChange={set("contact")}
            aria-invalid={!!errors.contact}
          />
        </div>
        {errors.contact && <p className="mt-1.5 text-sm text-red-500">{errors.contact}</p>}
      </div>

      <div className="mt-6">
        <label htmlFor="password" className={label}>
          Password
        </label>
        <div className={field}>
          <LockIcon className="h-6 w-6 shrink-0" />
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            className={input}
            placeholder="Create a password"
            autoComplete="new-password"
            value={form.password}
            onChange={set("password")}
            aria-invalid={!!errors.password}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="shrink-0 rounded-full p-1 text-[#6b5b95] hover:text-[#e91e63] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#ffd3e6]"
          >
            {showPassword ? <EyeOffIcon className="h-6 w-6" /> : <EyeIcon className="h-6 w-6" />}
          </button>
        </div>
        {errors.password ? (
          <p className="mt-1.5 text-sm text-red-500">{errors.password}</p>
        ) : (
          <p className="mt-1.5 text-sm text-[#8a82a8]">8+ characters, with a letter and a number.</p>
        )}
      </div>

      {errors.form && (
        <p
          role="alert"
          className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
        >
          {errors.form}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="mt-8 h-[60px] w-full rounded-full bg-linear-to-r from-[#f0508a] to-[#d4206a] text-xl font-semibold text-white shadow-[0_10px_24px_-10px_rgba(212,32,106,0.75)] transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#ffd3e6] disabled:opacity-60"
      >
        {loading ? "Sending code…" : "Submit"}
      </button>

      <div className="mt-6 flex items-center gap-4 text-[#5b5078]">
        <span className="h-px flex-1 bg-[#e6dff0]" />
        or
        <span className="h-px flex-1 bg-[#e6dff0]" />
      </div>

      <p className="mt-5 text-center text-[17px] text-[#5b5078]">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-[#e91e63] hover:underline">
          Login
        </Link>
      </p>
    </form>
  );
}
