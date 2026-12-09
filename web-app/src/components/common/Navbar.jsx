// Owner: Loveleen
// Task: Reusable Navbar component (exact props/behaviour spec to be written by the team first)
// Status: not started

/**
 * Props:
 *  title: string                      app name, default "Hostel Tiffin"
 *  user: { name, role } | null        role: "student" | "staff" | "admin"
 *  links: [{ key, label, roles? }]    roles (optional) limits a link to those roles
 *  activeKey: string                  key of the current page
 *  onNavigate: (key) => void          called when a link is clicked
 *  onLogout: () => void
 *
 * Example:
 *  <Navbar
 *    user={{ name: "Harleen", role: "admin" }}
 *    links={[
 *      { key: "home", label: "Home" },
 *      { key: "menu", label: "Menu", roles: ["admin"] },
 *    ]}
 *    activeKey="home"
 *    onNavigate={(k) => navigate(k)}
 *    onLogout={logout}
 *  />
 */
export default function Navbar({
  title = "DeliciousBite",
  user = null,
  links = [],
  activeKey,
  onNavigate,
  onLogout,
}) {
  const visibleLinks = links.filter(
    (l) => !l.roles || (user && l.roles.includes(user.role))
  );

  return (
    <nav
      style={{
        display: "flex",
        alignItems: "center",
        gap: 16,
        padding: "10px 16px",
        background: "#1a73e8",
        color: "#fff",
        flexWrap: "wrap",
      }}
    >
      <strong style={{ fontSize: 18 }}>{title}</strong>

      <div style={{ display: "flex", gap: 8, flex: 1 }}>
        {visibleLinks.map((l) => (
          <button
            key={l.key}
            onClick={() => onNavigate?.(l.key)}
            style={{
              background: l.key === activeKey ? "rgba(255,255,255,0.25)" : "transparent",
              color: "#fff",
              border: "none",
              borderRadius: 4,
              padding: "6px 10px",
              cursor: "pointer",
              fontSize: 15,
            }}
          >
            {l.label}
          </button>
        ))}
      </div>

      {user && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14 }}>
          <span>
            {user.name} <small style={{ opacity: 0.8 }}>({user.role})</small>
          </span>
          <button
            onClick={onLogout}
            style={{
              background: "#fff",
              color: "#1a73e8",
              border: "none",
              borderRadius: 4,
              padding: "6px 12px",
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            Logout
          </button>
        </div>
      )}
    </nav>
  );
}