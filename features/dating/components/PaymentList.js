"use client";

import { Button, Chip } from "@/shared/components/ui";
import {
  ACTION_LABELS,
  EMPTY_MESSAGES,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
} from "../constants";
import { formatBanglaCurrency, toBanglaNumber } from "../utils";
import EmptyState from "./EmptyState";
import PostSkeleton from "./PostSkeleton";

export default function PaymentList({
  role,
  payments,
  loading,
  error,
  hasMore,
  loadingMore,
  onLoadMore,
}) {
  if (loading) return <PostSkeleton count={3} />;

  if (error) {
    return (
      <p
        role="alert"
        className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm font-semibold text-red-700"
      >
        {error}
      </p>
    );
  }

  if (payments.length === 0) {
    return <EmptyState title={EMPTY_MESSAGES.pay.title} description={EMPTY_MESSAGES.pay.desc} />;
  }

  return (
    <div className="space-y-3">
      {payments.map((item) => {
        const meta = PAYMENT_STATUS_META[item.status] || { label: item.status, tone: "neutral" };
        const counterpart = role === "partner" ? item.payer : item.partner;
        return (
          <article
            key={item.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-surface p-4 shadow-sm"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-ink">
                  রেফারেন্স: {item.bookingReference}
                </span>
                <Chip tone={meta.tone} className="px-2.5 py-0.5 text-[11px]">
                  {meta.label}
                </Chip>
              </div>
              <p className="text-xs text-ink/65">
                মাধ্যম: {PAYMENT_METHOD_LABELS[item.method] || item.method}
                {counterpart?.name
                  ? ` · ${role === "partner" ? "ক্লায়েন্ট" : "পার্টনার"}: ${counterpart.name}`
                  : ""}
              </p>
              <p className="text-[11px] text-ink/50">
                {new Date(item.createdAt).toLocaleString("bn-BD")}
              </p>
            </div>
            <div className="text-right">
              <p className="text-base font-bold text-maroon-700">
                {formatBanglaCurrency(item.amount)}
              </p>
              {role === "partner" && item.partnerAmount > 0 && (
                <p className="text-[11px] text-ink/60">
                  পার্টনার অংশ: {formatBanglaCurrency(item.partnerAmount)}
                </p>
              )}
              {item.providerTransactionId && (
                <p className="text-[11px] text-ink/50">
                  ট্রানজ্যাকশন: {toBanglaNumber(item.providerTransactionId)}
                </p>
              )}
            </div>
          </article>
        );
      })}

      {hasMore && (
        <div className="pt-2 text-center">
          <Button variant="outlineMaroon" size="sm" disabled={loadingMore} onClick={onLoadMore}>
            {loadingMore ? ACTION_LABELS.loading : ACTION_LABELS.loadMore}
          </Button>
        </div>
      )}
    </div>
  );
}
