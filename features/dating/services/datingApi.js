async function requestJson(url, options = {}, fallbackError = "অনুরোধ সম্পন্ন করা যায়নি।") {
  const response = await fetch(url, { cache: "no-store", ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success) {
    throw new Error(data.message || fallbackError);
  }
  return data;
}

export const datingApi = {
  fetchPosts(tab = "home", page = 1, limit = 10) {
    return requestJson(
      `/api/dating/posts?tab=${encodeURIComponent(tab)}&page=${page}&limit=${limit}`,
      {},
      "ডেটিং পোস্ট লোড করা যায়নি।",
    );
  },

  fetchPendingCount() {
    return requestJson("/api/dating/posts?tab=home&limit=1", {}, "রিকোয়েস্ট সংখ্যা লোড হয়নি।");
  },

  async uploadPostImage(file) {
    const sigData = await requestJson(
      "/api/posts/upload-signature",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resourceType: "image",
          mimeType: file.type,
          fileName: file.name,
        }),
      },
      "ছবি আপলোডের প্রস্তুতি নেওয়া যায়নি।",
    );

    const form = new FormData();
    form.append("file", file);
    form.append("api_key", sigData.apiKey);
    form.append("timestamp", String(sigData.timestamp));
    form.append("public_id", sigData.publicId);
    form.append("overwrite", String(sigData.overwrite));
    form.append("signature", sigData.signature);

    const uploadRes = await fetch(
      `https://api.cloudinary.com/v1_1/${sigData.cloudName}/image/upload`,
      { method: "POST", body: form },
    );
    const uploaded = await uploadRes.json().catch(() => ({}));
    if (!uploadRes.ok || !uploaded.secure_url) {
      throw new Error("ছবি আপলোড ব্যর্থ হয়েছে। আবার চেষ্টা করুন।");
    }
    return {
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
  },

  createPost(payload) {
    return requestJson(
      "/api/dating/posts",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
      "পোস্ট প্রকাশ করা যায়নি।",
    );
  },

  sendRequest(postId) {
    return requestJson(
      `/api/dating/posts/${encodeURIComponent(postId)}/request`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      },
      "রিকোয়েস্ট পাঠানো যায়নি।",
    );
  },

  respondToRequest(requestId, action) {
    return requestJson(
      `/api/dating/requests/${encodeURIComponent(requestId)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      },
      "রিকোয়েস্ট আপডেট করা যায়নি।",
    );
  },

  toggleLike(postId) {
    return requestJson(
      `/api/dating/posts/${encodeURIComponent(postId)}/like`,
      { method: "POST" },
      "লাইক আপডেট করা যায়নি।",
    );
  },

  addComment(postId, text) {
    return requestJson(
      `/api/dating/posts/${encodeURIComponent(postId)}/comment`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      },
      "মন্তব্য যোগ করা যায়নি।",
    );
  },

  sharePost(postId) {
    return requestJson(
      `/api/dating/posts/${encodeURIComponent(postId)}/share`,
      { method: "POST" },
      "শেয়ার কাউন্ট আপডেট করা যায়নি।",
    );
  },

  fetchPayments(page = 1, limit = 10) {
    return requestJson(
      `/api/dating/payments?page=${page}&limit=${limit}`,
      {},
      "পেমেন্ট হিস্ট্রি লোড করা যায়নি।",
    );
  },

  confirmPayment(requestId, idempotencyKey) {
    return requestJson("/api/dating/payments/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
      body: JSON.stringify({ requestId, idempotencyKey }),
    }, "পেমেন্ট করা যায়নি।");
  },

  confirmCompletion(paymentId, idempotencyKey) {
    return requestJson(`/api/dating/payments/${encodeURIComponent(paymentId)}/confirm-completion`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
      body: JSON.stringify({ idempotencyKey }),
    }, "কনফার্ম করা যায়নি।");
  },

  cancelAcceptedRequest(requestId) {
    return requestJson(`/api/dating/requests/${encodeURIComponent(requestId)}/cancel`, { method: "POST" }, "রিকোয়েস্ট বাতিল করা যায়নি।");
  },

  reportPaymentIssue(paymentId, idempotencyKey) {
    return requestJson(`/api/dating/payments/${encodeURIComponent(paymentId)}/dispute`, {
      method: "POST", headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
      body: JSON.stringify({ idempotencyKey }),
    }, "Issue report করা যায়নি।");
  },

  requestPaymentRefund(paymentId, reason, idempotencyKey) {
    return requestJson(`/api/dating/payments/${encodeURIComponent(paymentId)}/refund`, {
      method: "POST", headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
      body: JSON.stringify({ reason, idempotencyKey }),
    }, "Refund request জমা দেওয়া যায়নি।");
  },

  fetchWalletInstructions(method) {
    return requestJson(`/api/wallet/instructions?method=${encodeURIComponent(method)}`, {}, "Wallet transfer details লোড করা যায়নি।");
  },

  submitWalletTopUp({ amountPaisa, method, senderNumber, transactionReference }, idempotencyKey) {
    return requestJson("/api/wallet/topups", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
      body: JSON.stringify({ amountPaisa, method, senderNumber, transactionReference }),
    }, "Wallet top-up request জমা দেওয়া যায়নি।");
  },
};
