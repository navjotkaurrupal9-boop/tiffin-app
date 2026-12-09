// Owner: Loveleen
// Task: Reusable Loader component (exact props/behaviour spec to be written by the team first)
// Status: not started

/**
 * Props:
 *  size: number (px)        default 32
 *  label: string            text under the spinner, default "Loading..."
 *  fullScreen: boolean      centres the loader over the whole page
 */
export default function Loader({ size = 32, label = "Loading...", fullScreen = false }) {
  const wrapperStyle = fullScreen
    ? {
        position: "fixed",
        inset: 0,
        background: "rgba(255,255,255,0.8)",
        zIndex: 2000,
      }
    : { padding: 16 };

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        ...wrapperStyle,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
      }}
    >
      <style>{`@keyframes loader-spin { to { transform: rotate(360deg); } }`}</style>
      <div
        style={{
          width: size,
          height: size,
          border: "4px solid #e0e0e0",
          borderTopColor: "#1a73e8",
          borderRadius: "50%",
          animation: "loader-spin 0.8s linear infinite",
        }}
      />
      {label && <span style={{ fontSize: 14, color: "#555" }}>{label}</span>}
    </div>
  );
}