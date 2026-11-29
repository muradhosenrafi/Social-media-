import NotificationsManager from "@/components/notifications/NotificationsManager";

export const metadata = {
  title: "Notifications · DateNexa",
};

export default function NotificationsPage() {
  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-bold text-ink">Notifications</h1>
      <NotificationsManager />
    </section>
  );
}
