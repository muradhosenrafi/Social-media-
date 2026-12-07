export const REQUEST_STATUS = {
  NONE: "none",
  PENDING: "pending",
  INCOMING: "incoming",
  ACCEPTED: "accepted",
};

export const PAYMENT_STATUS_META = {
  PENDING_VERIFICATION: { label: "যাচাই অপেক্ষমাণ", tone: "warning" },
  VERIFIED: { label: "যাচাই সম্পন্ন", tone: "success" },
  HELD: { label: "হোল্ড করা", tone: "maroon" },
  RELEASE_PENDING: { label: "মুক্তি অপেক্ষমাণ", tone: "warning" },
  RELEASED: { label: "মুক্তি সম্পন্ন", tone: "success" },
  DISPUTED: { label: "বিরোধপূর্ণ", tone: "danger" },
  REFUND_PENDING: { label: "ফেরত অপেক্ষমাণ", tone: "warning" },
  REFUNDED: { label: "ফেরত সম্পন্ন", tone: "neutral" },
  REJECTED: { label: "বাতিল", tone: "danger" },
};
