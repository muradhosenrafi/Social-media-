export default function DashboardLayout({ children, className = "" }) {
  return (
    <div className={`dating-shell rounded-3xl p-3.5 sm:p-5 space-y-5 ${className}`}>
      {children}
    </div>
  );
}
