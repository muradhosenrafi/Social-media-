export default function PageContainer({ children, className = "" }) {
  return <div className={`space-y-5 ${className}`}>{children}</div>;
}
