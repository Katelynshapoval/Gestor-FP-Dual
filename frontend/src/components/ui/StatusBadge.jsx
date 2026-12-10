const variants = {
  success: "border-green-200 bg-green-50 text-green-700",
  warning: "border-amber-200 bg-amber-50 text-amber-700",
  danger: "border-red-200 bg-red-50 text-red-700",
  info: "border-blue-200 bg-blue-50 text-blue-700",
  neutral: "border-surface-200 bg-surface-50 text-muted",
  brand: "border-surface-200 bg-surface-100 text-charcoal-950",
};

const StatusBadge = ({ children, variant = "neutral", className = "" }) => (
  <span
    className={`inline-flex max-w-full min-h-7 items-center gap-1.5 min-w-0 whitespace-normal [overflow-wrap:anywhere] rounded-md border px-2.5 py-1 text-left text-xs font-semibold ${variants[variant] || variants.neutral} ${className}`}
  >
    {children}
  </span>
);

export default StatusBadge;
