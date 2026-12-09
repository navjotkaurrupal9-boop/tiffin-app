// Owner: Loveleen
// Task: Reusable Button component (exact props/behaviour spec to be written by the team first)
// Status: not started

const COLORS = {
  primary: { bg: "#1a73e8", color: "#fff", border: "#1a73e8" },
  secondary: { bg: "#fff", color: "#1a73e8", border: "#1a73e8" },
  danger: { bg: "#d93025", color: "#fff", border: "#d93025" },
  ghost: { bg: "transparent", color: "#333", border: "transparent" },
};

const SIZES = {
  sm: { padding: "4px 10px", fontSize: 13 },
  md: { padding: "8px 16px", fontSize: 15 },
  lg: { padding: "12px 24px", fontSize: 17 },
};

/**
 * Props:
 *  variant: "primary" | "secondary" | "danger" | "ghost"  (default "primary")
 *  size: "sm" | "md" | "lg"                                (default "md")
 *  loading: boolean  - shows "Please wait..." and disables the button
 *  disabled: boolean
 *  fullWidth: boolean
 *  type: "button" | "submit"                               (default "button")
 *  onClick: function
 */
export default function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  fullWidth = false,
  type = "button",
  onClick,
}) {
  const c = COLORS[variant] || COLORS.primary;
  const s = SIZES[size] || SIZES.md;
  const isDisabled = disabled || loading;

  return (
    <button
      aria-busy={loading}
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      style={{
        ...s,
        background: c.bg,
        color: c.color,
        border: `1px solid ${c.border}`,
        borderRadius: 6,
        cursor: isDisabled ? "not-allowed" : "pointer",
        opacity: isDisabled ? 0.6 : 1,
        width: fullWidth ? "100%" : "auto",
        fontWeight: 600,
      }}
    >
      {loading ? "Please wait..." : children}
    </button>
  );
}