export const ROLE_LABELS = {
  client: "ক্লায়েন্ট",
  partner: "পার্টনার",
};

export const DASHBOARD_HEADER = {
  title: "ডেটিং ড্যাশবোর্ড",
  subtitle: {
    partner: "আপনি পার্টনার হিসেবে যুক্ত আছেন · ক্লায়েন্টদের পোস্ট দেখুন ও রিকোয়েস্ট পরিচালনা করুন",
    client: "আপনি ক্লায়েন্ট হিসেবে যুক্ত আছেন · পার্টনারদের পোস্ট দেখুন ও রিকোয়েস্ট পাঠান",
  },
};

export const COMPOSER_LABELS = {
  placeholder: "আপনার ডেটিং পরিকল্পনা বা পোস্ট লিখুন…",
  budgetLabel: "পেমেন্ট ৳ *",
  budgetPlaceholder: "২০০০",
  imageButton: "ছবি",
  showExtras: "স্থান ও সময়",
  hideExtras: "অতিরিক্ত লুকান",
  locationPlaceholder: "স্থান (যেমন: ধানমন্ডি, ঢাকা)",
  durationPlaceholder: "সময়কাল (যেমন: ২ ঘণ্টা)",
  submit: "পোস্ট",
  submitting: "পোস্ট হচ্ছে…",
  budgetRequiredError: "পোস্ট করার জন্য পেমেন্টের পরিমাণ (টাকা) অবশ্যই লিখতে হবে (সর্বনিম্ন ৳১)।",
  contentRequiredError: "পোস্টের লেখা লিখুন অথবা একটি ছবি যোগ করুন।",
  imageTypeError: "অনুগ্রহ করে JPG, PNG, WebP বা GIF ছবি নির্বাচন করুন।",
  imageSizeError: "ছবির আকার সর্বোচ্চ ১০ মেগাবাইটের মধ্যে হতে হবে।",
  publishedNotice: "আপনার পোস্ট প্রকাশিত হয়েছে।",
};

export const EMPTY_MESSAGES = {
  home: {
    title: "এখনো কোনো ডেটিং পোস্ট নেই",
    desc: "উপরের বক্স থেকে আপনার প্রথম ডেটিং পোস্ট তৈরি করুন।",
  },
  req: {
    title: "কোনো অপেক্ষমাণ রিকোয়েস্ট নেই",
    desc: "নতুন কোনো রিকোয়েস্ট এলে বা পাঠালে এখানে দেখা যাবে।",
  },
  all: {
    title: "বিপরীত রোলের কোনো পোস্ট পাওয়া যায়নি",
    desc: "নতুন পোস্ট প্রকাশিত হলে এখানে দেখতে পাবেন।",
  },
  conf: {
    title: "এখনো কোনো কনফার্ম রিকোয়েস্ট নেই",
    desc: "রিকোয়েস্ট Accept হলে উভয় পক্ষ এখানে কনফার্মড পোস্ট দেখতে পাবেন।",
  },
  pay: {
    title: "এখনো কোনো পেমেন্ট ইতিহাস নেই",
    desc: "আপনার ডেটিং বুকিং বা লেনদেন সম্পন্ন হলে এখানে বিস্তারিত দেখা যাবে।",
  },
};

export const ACTION_LABELS = {
  request: "Request",
  pending: "Pending",
  accept: "Accept",
  reject: "বাতিল",
  confirmed: "কনফার্মড",
  like: "লাইক",
  comment: "মন্তব্য",
  share: "শেয়ার",
  linkCopied: "লিংক কপি হয়েছে",
  sendComment: "পাঠান",
  commentPlaceholder: "একটি মন্তব্য লিখুন…",
  noComments: "এখনো কোনো মন্তব্য নেই।",
  loadMore: "আরও দেখুন",
  loading: "লোড হচ্ছে…",
  requestSent: "রিকোয়েস্ট পাঠানো হয়েছে।",
  requestAccepted: "রিকোয়েস্ট কনফার্ম করা হয়েছে।",
  requestRejected: "রিকোয়েস্ট বাতিল করা হয়েছে।",
};

export const PAYMENT_METHOD_LABELS = {
  bkash: "বিকাশ",
  nagad: "নগদ",
  bank: "ব্যাংক",
  card: "কার্ড",
  other: "অন্যান্য",
};
