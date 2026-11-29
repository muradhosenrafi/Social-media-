import PhoneCamera from "./phone-camera";

export const metadata = { title: "Take a selfie · DateNexa", referrer: "no-referrer" };

export default async function PhoneCameraPage({ params }) {
  const { token } = await params;
  return <PhoneCamera token={token} />;
}
