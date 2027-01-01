import AgeConsent from "@/components/auth/AgeConsent";
import AuthHero from "@/components/auth/AuthHero";
import { confirmAge } from "./actions";

export const metadata = {
  title: "Confirm your age · DateNexa",
};

export default function AgePage() {
  return (
    <main className="auth-page flex min-h-screen items-center justify-center bg-linear-to-b from-[#ffeaf3] to-[#fbe3f1] p-4 sm:p-8">
      <div className="auth-card grid w-full max-w-5xl overflow-hidden rounded-[32px] bg-white shadow-[0_30px_80px_-30px_rgba(214,32,107,0.35)] md:min-h-[780px] md:grid-cols-[0.78fr_1fr]">
        <AuthHero />
        <section className="relative flex items-center px-6 py-12 sm:px-10 md:px-12">
          <AgeConsent onAccept={confirmAge} />
        </section>
      </div>
    </main>
  );
}
