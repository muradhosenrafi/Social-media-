"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001"
).replace(/\/$/, "");
const money = (paisa) =>
  `৳${(Number(paisa || 0) / 100).toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const localDate = (date) =>
  date
    ? new Date(date).toLocaleString("en-BD", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";

async function api(path, options) {
  const response = await fetch(`${API_URL}${path}`, {
    credentials: "include",
    cache: "no-store",
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false)
    throw new Error(data.message || "Request failed.");
  return data;
}

export default function BookingDashboard() {
  const router = useRouter();
  const [accountType, setAccountType] = useState("");
  const [partners, setPartners] = useState([]);
  const [profile, setProfile] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [dateValues, setDateValues] = useState({});
  const [bio, setBio] = useState("");
  const [serviceForm, setServiceForm] = useState({
    name: "",
    description: "",
    price: "",
    durationMinutes: 60,
  });
  const [services, setServices] = useState([]);
  const [selectedBookingForTopUp, setSelectedBookingForTopUp] = useState(null);
  const [walletBalance, setWalletBalance] = useState(0);
  const [activeTab, setActiveTab] = useState("payment");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);

  const refresh = useCallback(async () => {
    setError("");
    try {
      const session = await api("/api/auth/me");
      const kind = session.user?.accountType || "client";
      setAccountType(kind);
      setWalletBalance(session.user?.walletBalance ?? session.user?.balance ?? 0);
      if (kind === "partner") {
        const [partner, history] = await Promise.all([
          api("/api/partners/me"),
          api("/api/bookings/partner"),
        ]);
        setProfile(partner.profile);
        setBio(partner.profile.bio || "");
        setServices(partner.profile.services || []);
        setBookings(history.bookings || []);
      } else {
        const [directory, history] = await Promise.all([
          api("/api/partners/directory"),
          api("/api/bookings/client"),
        ]);
        setPartners(directory.partners || []);
        setBookings(history.bookings || []);
      }
    } catch (requestError) {
      setError(requestError.message);
      if (requestError.message.toLowerCase().includes("log in"))
        router.push("/login");
    }
  }, [router]);

  useEffect(() => {
    refresh();
  }, [refresh, reload]);

  async function act(path, payload, successMessage) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api(path, {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify(payload || {}),
      });
      setNotice(successMessage);
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function requestBooking(partner, service) {
    const scheduledAt = dateValues[`${partner.id}:${service.id}`];
    if (!scheduledAt) {
      setError("Choose a date and time for the booking request.");
      return;
    }
    await act(
      "/api/bookings",
      {
        partnerId: partner.userId,
        serviceId: service.id,
        scheduledAt: new Date(scheduledAt).toISOString(),
      },
      "Booking request sent to the partner.",
    );
  }

  async function savePartnerProfile(event) {
    event.preventDefault();
    if (bio.trim().length < 20 || services.length < 1) {
      setError(
        "Add an introduction of at least 20 characters and at least one service before saving your partner profile.",
      );
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const data = await api("/api/partners/me", {
        method: "PUT",
        body: JSON.stringify({
          bio,
          services: services.map(
            ({ name, description, pricePaisa, durationMinutes, active }) => ({
              name,
              description,
              pricePaisa,
              durationMinutes,
              active,
            }),
          ),
          availability: profile?.availability || [],
        }),
      });
      setProfile(data.profile);
      setServices(data.profile.services || []);
      setNotice("Partner profile saved.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function addService(event) {
    event.preventDefault();
    const value = Number(serviceForm.price);
    if (
      !serviceForm.name.trim() ||
      !Number.isFinite(value) ||
      value <= 0 ||
      Math.round(value * 100) !== value * 100
    ) {
      setError("Enter a service name and price with up to two decimal places.");
      return;
    }
    setServices((current) => [
      ...current,
      {
        name: serviceForm.name.trim(),
        description: serviceForm.description.trim(),
        pricePaisa: Math.round(value * 100),
        durationMinutes: Number(serviceForm.durationMinutes),
        active: true,
      },
    ]);
    setServiceForm({
      name: "",
      description: "",
      price: "",
      durationMinutes: 60,
    });
    setError("");
  }

  async function respond(booking, action) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api(`/api/bookings/${booking.id}/respond`, {
        method: "PATCH",
        body: JSON.stringify({ action }),
      });
      setNotice(`Booking ${action}ed.`);
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  if (!accountType)
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-10">
        <p>Loading your dashboard…</p>
      </main>
    );
  const isPartner = accountType === "partner";
  const sidebarItems = isPartner
    ? [
        { id: "request", label: "Client request" },
        { id: "all", label: "All client" },
        { id: "confirm", label: "Confirm request" },
        { id: "payment", label: "Payment" },
      ]
    : [
        { id: "request", label: "Partner request" },
        { id: "all", label: "All partner" },
        { id: "confirm", label: "Confirm request" },
        { id: "payment", label: "Payment" },
      ];

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6">
      <div className="grid gap-6 md:grid-cols-[240px_1fr]">
        {/* Glossy Sidebar */}
        <aside className="flex flex-col justify-between rounded-3xl border border-white/15 bg-gradient-to-b from-[#2b123f]/90 via-[#1d0b2c]/95 to-[#140720]/95 p-5 text-white shadow-[0_20px_50px_rgba(15,5,30,0.55)] backdrop-blur-xl">
          <div className="space-y-6">
            <div className="border-b border-white/10 pb-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-pink-400">
                DateNexa
              </p>
              <h1 className="mt-1 text-lg font-bold tracking-tight text-white">
                {isPartner ? "Partner dashboard" : "Client dashboard"}
              </h1>
            </div>
            <nav className="space-y-2" aria-label="Dashboard sections">
              {sidebarItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full rounded-2xl px-4 py-3 text-left text-sm font-medium transition-all duration-200 ${
                      active
                        ? "border border-pink-400/40 bg-gradient-to-r from-pink-500/30 via-fuchsia-500/20 to-purple-500/25 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.25),0_8px_20px_rgba(236,72,153,0.25)]"
                        : "text-white/70 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>
          <p className="mt-8 text-xs text-white/45">
            {isPartner
              ? "Manage your services and client payouts."
              : "Discover partners and manage your bookings."}
          </p>
        </aside>

        {/* Main Content */}
        <div className="space-y-6 rounded-3xl border border-white/15 bg-gradient-to-br from-[#231036]/85 via-[#180a26]/90 to-[#11061c]/95 p-6 text-white shadow-[0_24px_60px_rgba(10,4,22,0.5)] backdrop-blur-xl">
          {/* Glossy Total Balance Card */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/20 bg-gradient-to-r from-white/15 via-white/10 to-pink-500/15 px-6 py-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.3),0_10px_30px_rgba(0,0,0,0.25)] backdrop-blur-md">
            <span className="text-sm font-medium uppercase tracking-wider text-white/75">
              Total balance
            </span>
            <span className="text-2xl font-bold tracking-tight text-white drop-shadow-sm">
              {money(walletBalance)}
            </span>
          </div>

          {error && (
            <p
              className="rounded-2xl border border-red-400/30 bg-red-500/15 p-4 text-sm text-red-200 backdrop-blur-md"
              role="alert"
            >
              {error}
            </p>
          )}
          {notice && (
            <p
              className="rounded-2xl border border-emerald-400/30 bg-emerald-500/15 p-4 text-sm text-emerald-200 backdrop-blur-md"
              role="status"
            >
              {notice}
            </p>
          )}

          {activeTab === "payment" && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-white/90">
                  {isPartner ? "Client payments" : "Partner payments"}
                </h2>
                <span className="text-xs text-white/50">
                  {bookings.length} {bookings.length === 1 ? "item" : "items"}
                </span>
              </div>
              {bookings.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-center text-sm text-white/60">
                  No payment records yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {bookings.map((booking) => {
                    const personName = isPartner
                      ? booking.client?.name || booking.clientName || "Client"
                      : booking.partner?.name || booking.partnerName || "Partner";
                    const amountText = money(booking.amountPaisa ?? booking.pricePaisa ?? booking.amount ?? 0);

                    let statusLabel = "pending";
                    let buttonStyle =
                      "border-emerald-300/40 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_6px_16px_rgba(16,185,129,0.35)]";

                    if (isPartner) {
                      const isHold =
                        booking.status === "hold" ||
                        booking.status === "on_hold" ||
                        booking.paymentStatus === "hold";
                      if (isHold) {
                        statusLabel = "hold";
                        buttonStyle =
                          "border-white/15 bg-white/15 text-white/60 shadow-none cursor-default";
                      } else {
                        statusLabel = "pending";
                        buttonStyle =
                          "border-red-300/40 bg-gradient-to-b from-red-500 to-rose-600 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.4),0_6px_16px_rgba(239,68,68,0.35)]";
                      }
                    } else {
                      const isConfirm =
                        booking.status === "accepted_waiting_payment" ||
                        booking.status === "confirmed";
                      statusLabel = isConfirm ? "confirm" : "pending";
                    }

                    return (
                      <div
                        key={booking.id || booking._id}
                        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/15 bg-gradient-to-r from-white/10 via-white/5 to-white/10 px-5 py-3.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2),0_8px_24px_rgba(0,0,0,0.2)] backdrop-blur-md transition hover:border-pink-400/35 hover:bg-white/15"
                      >
                        <div className="flex items-center gap-3.5">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-gradient-to-br from-pink-500/40 to-purple-600/40 text-sm font-bold text-white shadow-inner">
                            {personName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-white">
                              {personName}
                            </p>
                            <p className="text-xs text-white/65">
                              amount : {amountText}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (!isPartner && statusLabel === "confirm") {
                              setSelectedBookingForTopUp(booking);
                            }
                          }}
                          className={`min-w-[104px] rounded-full border px-5 py-1.5 text-xs font-semibold capitalize transition ${buttonStyle}`}
                        >
                          {statusLabel}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
      {accountType === "client" ? (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold">Approved partners</h2>
          {partners.length === 0 && (
            <p className="rounded-2xl border border-slate-200 p-5 text-sm text-slate-600">
              There are no approved partners available yet.
            </p>
          )}
          {partners.map((partner) => (
            <article
              key={partner.id}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5"
            >
              <h3 className="text-lg font-semibold">{partner.name}</h3>
              <p className="text-sm text-slate-600">
                {partner.bio || "Partner profile"}
              </p>
              {partner.services.map((service) => (
                <div
                  key={service.id}
                  className="grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-[1fr_auto]"
                >
                  <div>
                    <strong>{service.name}</strong>
                    <p className="text-sm text-slate-600">
                      {service.description} · {service.durationMinutes} min ·{" "}
                      {money(service.pricePaisa)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      aria-label={`Date and time for ${service.name}`}
                      type="datetime-local"
                      min={new Date().toISOString().slice(0, 16)}
                      value={dateValues[`${partner.id}:${service.id}`] || ""}
                      onChange={(event) =>
                        setDateValues((current) => ({
                          ...current,
                          [`${partner.id}:${service.id}`]: event.target.value,
                        }))
                      }
                      className="rounded-lg border border-slate-300 px-2 py-2 text-sm"
                    />
                    <button
                      disabled={busy}
                      onClick={() => requestBooking(partner, service)}
                      className="rounded-lg bg-pink-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
                    >
                      Request booking
                    </button>
                  </div>
                </div>
              ))}
            </article>
          ))}
        </section>
      ) : (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold">
            Partner application and services
          </h2>
          <div className="rounded-xl bg-slate-50 p-4 text-sm">
            Application status:{" "}
            <strong className="capitalize">
              {profile?.status || "pending"}
            </strong>
            {profile?.reviewReason && (
              <p className="mt-1">Admin note: {profile.reviewReason}</p>
            )}
          </div>
          <form
            onSubmit={savePartnerProfile}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5"
          >
            <label className="block text-sm font-medium">
              About your services
              <textarea
                value={bio}
                maxLength={2000}
                onChange={(event) => setBio(event.target.value)}
                rows={3}
                className="mt-1 w-full rounded-lg border border-slate-300 p-3"
              />
            </label>
            <h3 className="font-semibold">Services</h3>
            {services.map((service, index) => (
              <div
                key={service.id || `${service.name}-${index}`}
                className="flex items-center justify-between gap-3 border-b py-2 text-sm"
              >
                <span>
                  {service.name} · {money(service.pricePaisa)}
                </span>
                <button
                  type="button"
                  className="text-red-600"
                  onClick={() =>
                    setServices((current) =>
                      current.filter((_, itemIndex) => itemIndex !== index),
                    )
                  }
                >
                  Remove
                </button>
              </div>
            ))}
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                aria-label="Service name"
                placeholder="Service name"
                value={serviceForm.name}
                onChange={(event) =>
                  setServiceForm({ ...serviceForm, name: event.target.value })
                }
                className="rounded-lg border border-slate-300 p-2"
              />
              <input
                aria-label="Service price in taka"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Price in BDT"
                value={serviceForm.price}
                onChange={(event) =>
                  setServiceForm({ ...serviceForm, price: event.target.value })
                }
                className="rounded-lg border border-slate-300 p-2"
              />
              <input
                aria-label="Service description"
                placeholder="Description"
                value={serviceForm.description}
                onChange={(event) =>
                  setServiceForm({
                    ...serviceForm,
                    description: event.target.value,
                  })
                }
                className="rounded-lg border border-slate-300 p-2"
              />
              <input
                aria-label="Duration in minutes"
                type="number"
                min="15"
                max="1440"
                value={serviceForm.durationMinutes}
                onChange={(event) =>
                  setServiceForm({
                    ...serviceForm,
                    durationMinutes: event.target.value,
                  })
                }
                className="rounded-lg border border-slate-300 p-2"
              />
            </div>
            <button
              type="button"
              onClick={addService}
              className="rounded-lg border border-pink-300 px-3 py-2 text-sm font-semibold text-pink-700"
            >
              Add service
            </button>
            <button
              disabled={busy}
              className="ml-2 rounded-lg bg-pink-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Save partner profile
            </button>
          </form>
        </section>
      )}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">
          {accountType === "partner"
            ? "Booking requests and history"
            : "Booking history"}
        </h2>
        {bookings.length === 0 ? (
          <p className="rounded-2xl border border-slate-200 p-5 text-sm text-slate-600">
            No bookings yet.
          </p>
        ) : (
          bookings.map((booking) => (
            <article
              key={booking.id}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <strong>{booking.service.name}</strong>
                  <p className="text-sm text-slate-600">
                    {booking.reference} · {localDate(booking.scheduledAt)} ·{" "}
                    {money(booking.service.amountPaisa)}
                  </p>
                  <p className="text-sm capitalize text-slate-600">
                    {booking.status.replaceAll("_", " ")}
                  </p>
                </div>
                {accountType === "partner" &&
                  booking.status === "requested" && (
                    <div className="flex gap-2">
                      <button
                        disabled={busy}
                        onClick={() => respond(booking, "accept")}
                        className="rounded-lg bg-green-600 px-3 py-2 text-sm text-white"
                      >
                        Accept
                      </button>
                      <button
                        disabled={busy}
                        onClick={() => respond(booking, "reject")}
                        className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700"
                      >
                        Reject
                      </button>
                    </div>
                  )}
              </div>
              {accountType === "client" &&
                booking.status === "accepted_waiting_payment" &&
                !booking.topUpStatus && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <p className="text-sm font-semibold text-amber-950">
                      Your partner accepted this booking.
                    </p>
                    <p className="mt-1 text-sm text-amber-900">
                      You can submit the transfer details for Admin review here.
                      A verified transfer credits your wallet; booking payment
                      and provider hold are not yet enabled.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSelectedBookingForTopUp(booking)}
                      className="mt-3 rounded-lg bg-pink-600 px-4 py-2 text-sm font-semibold text-white"
                    >
                      Enter transfer details
                    </button>
                  </div>
                )}
              {accountType === "client" &&
                booking.topUpStatus === "pending" && (
                  <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                    Transfer details submitted for Admin review. This booking is
                    not paid or held yet.
                  </p>
                )}
              {accountType === "client" &&
                booking.topUpStatus === "approved" && (
                  <p className="rounded-xl bg-green-50 p-3 text-sm text-green-900">
                    Admin verified the transfer and credited your wallet. This
                    booking still awaits provider payment and is not confirmed.
                  </p>
                )}
            </article>
          ))
        )}
      </section>
      {selectedBookingForTopUp && (
        <BookingTopUpDialog
          booking={selectedBookingForTopUp}
          onClose={() => setSelectedBookingForTopUp(null)}
          onSubmitted={() => {
            setReload((value) => value + 1);
            setSelectedBookingForTopUp(null);
          }}
        />
      )}
        </div>
      </div>
    </main>
  );
}

function BookingTopUpDialog({ booking, onClose, onSubmitted }) {
  const [method, setMethod] = useState("bkash");
  const [instructions, setInstructions] = useState(null);
  const [senderNumber, setSenderNumber] = useState("");
  const [transactionReference, setTransactionReference] = useState("");
  const [loadingNumber, setLoadingNumber] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setCopied(false);
    setError("");
    setLoadingNumber(true);
    setInstructions(null);
    api(`/api/wallet/instructions?method=${method}`)
      .then((data) => {
        if (active) setInstructions(data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoadingNumber(false);
      });
    return () => {
      active = false;
    };
  }, [method]);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  async function copyReceiver() {
    const value =
      method === "bank"
        ? instructions?.bank?.accountNumber
        : instructions?.receiverNumber;
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      setError("Could not copy automatically. Select the number and copy it.");
    }
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/api/wallet/topups", {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({
          bookingId: booking.id,
          method,
          senderNumber: senderNumber.trim(),
          transactionReference: transactionReference.trim(),
        }),
      });
      onSubmitted();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  const configured = instructions?.configured === true;
  const receiver =
    method === "bank"
      ? instructions?.bank?.accountNumber
      : instructions?.receiverNumber;
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-topup-title"
        className="my-auto w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-pink-700">
              Booking {booking.reference}
            </p>
            <h2 id="booking-topup-title" className="mt-1 text-xl font-bold">
              Send ৳
              {(booking.service.amountPaisa / 100).toLocaleString("en-BD", {
                minimumFractionDigits: 2,
              })}{" "}
              by
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg px-3 py-1 text-2xl leading-none hover:bg-slate-100"
          >
            ×
          </button>
        </div>
        <label className="mt-4 block text-sm font-semibold">
          Payment method
          <select
            value={method}
            onChange={(event) => setMethod(event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-3"
          >
            <option value="bkash">bKash</option>
            <option value="nagad">Nagad</option>
            <option value="bank">Bank transfer</option>
          </select>
        </label>
        <div className="mt-4 rounded-xl border border-pink-200 bg-pink-50 p-4">
          {loadingNumber ? (
            <p className="text-sm">Loading receiving details…</p>
          ) : !configured ? (
            <p className="text-sm text-amber-800">
              {instructions?.message ||
                "Receiving details are not configured yet. Please contact support."}
            </p>
          ) : method === "bank" ? (
            <>
              <p className="text-xs font-medium text-slate-600">
                DateNexa bank account
              </p>
              <div className="mt-2 space-y-1 text-sm">
                {[
                  ["Bank", instructions.bank.bankName],
                  ["Account name", instructions.bank.accountName],
                  ["Account number", instructions.bank.accountNumber],
                  ["Branch", instructions.bank.branch],
                  ["Routing number", instructions.bank.routingNumber],
                ]
                  .filter(([, value]) => value)
                  .map(([label, value]) => (
                    <p key={label}>
                      <span className="text-slate-500">{label}: </span>
                      <strong>{value}</strong>
                    </p>
                  ))}
              </div>
              <button
                type="button"
                onClick={copyReceiver}
                className="mt-3 rounded-lg bg-pink-600 px-3 py-2 text-sm font-semibold text-white"
              >
                {copied ? "Copied" : "Copy account number"}
              </button>
            </>
          ) : (
            <>
              <p className="text-xs font-medium text-slate-600">
                DateNexa receiving number
              </p>
              <div className="mt-2 flex items-center gap-2">
                <input
                  aria-label="DateNexa receiving number"
                  readOnly
                  value={receiver || ""}
                  onFocus={(event) => event.target.select()}
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-lg font-bold"
                />
                <button
                  type="button"
                  onClick={copyReceiver}
                  className="rounded-lg bg-pink-600 px-3 py-2 text-sm font-semibold text-white"
                >
                  {copied ? "Copied" : "Copy number"}
                </button>
              </div>
            </>
          )}
        </div>
        <p className="mt-3 text-sm text-slate-700">
          {method === "bank"
            ? "Transfer to the account above, then enter your account number and transfer reference."
            : "Use Send Money, then enter the number you sent from and the transaction ID."}
        </p>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <label className="block text-sm font-semibold">
            {method === "bank"
              ? "Your sending account number"
              : "Your sender number"}
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              required
              maxLength={32}
              value={senderNumber}
              onChange={(event) => setSenderNumber(event.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3"
              placeholder={
                method === "bank" ? "Your bank account number" : "01XXXXXXXXX"
              }
            />
          </label>
          <label className="block text-sm font-semibold">
            {method === "bank" ? "Transfer reference" : "Transaction ID"}
            <input
              required
              maxLength={160}
              value={transactionReference}
              onChange={(event) => setTransactionReference(event.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3"
              placeholder={
                method === "bank" ? "Bank reference" : "Transaction ID"
              }
            />
          </label>
          <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-950">
            Admin verifies the transfer before crediting your wallet. Booking
            payment and real-money hold are not enabled yet, so this transfer
            does not confirm the booking.
          </p>
          <p className="text-sm text-slate-700">
            If the money hasn’t appeared in your wallet within 5 minutes,{" "}
            <a
              href="https://wa.me/8801810456068"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-pink-700 underline"
            >
              contact support on WhatsApp
            </a>
            .
          </p>
          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={busy || loadingNumber || !configured}
            className="w-full rounded-xl bg-pink-600 px-4 py-3 font-semibold text-white disabled:opacity-50"
          >
            {busy ? "Submitting…" : "Submit transfer details"}
          </button>
        </form>
      </section>
    </div>
  );
}
