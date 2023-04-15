import "./StatsBar.css";

export default function StatsBar({ stats, loading }) {
  const items = [
    { label: "TOTAL PANELS", value: stats.total || "—", unit: "units", color: "blue" },
    { label: "OPERATIONAL", value: stats.healthy || "—", unit: "healthy", color: "green" },
    { label: "WARNINGS", value: stats.warning || "—", unit: "units", color: "solar" },
    { label: "ANOMALIES", value: stats.anomaly || "—", unit: "detected", color: "red" },
    { label: "TOTAL OUTPUT", value: stats.totalPower || "—", unit: "kW", color: "solar" },
    { label: "FLEET EFFICIENCY", value: stats.efficiency ? `${stats.efficiency}%` : "—", unit: "uptime", color: "green" },
  ];

  return (
    <div className="stats-bar">
      {items.map((item, i) => (
        <div key={i} className={`stat-item ${item.color} ${loading ? "loading" : ""}`}>
          <div className="stat-label">{item.label}</div>
          <div className="stat-value">{item.value}</div>
          <div className="stat-unit">{item.unit}</div>
        </div>
      ))}
    </div>
  );
}
