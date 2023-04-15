import { useEffect } from "react";
import "./PanelModal.css";

const RECOMMENDATIONS = {
  anomaly: [
    {
      issue: "Voltage drop below threshold — possible cell failure",
      actions: [
        "Dispatch technician for physical inspection within 24h",
        "Check MC4 connectors and junction box for corrosion",
        "Test bypass diodes with a multimeter",
        "Review shading obstructions (debris, bird droppings, shadow)",
        "If cell failure confirmed, isolate panel and schedule replacement",
      ],
      priority: "URGENT",
      eta: "Within 24 hours",
    },
    {
      issue: "Irregular output pattern — shading or soiling suspected",
      actions: [
        "Clean panel surface with soft cloth and deionised water",
        "Trim nearby vegetation causing partial shading",
        "Check for physical damage or delamination",
        "Inspect mounting angle — possible shift after recent weather",
        "Re-inspect after cleaning to confirm output recovery",
      ],
      priority: "URGENT",
      eta: "Within 24 hours",
    },
    {
      issue: "Sustained underperformance — inverter fault likely",
      actions: [
        "Check inverter error codes on the control panel",
        "Inspect DC isolator switch — may have tripped",
        "Verify string fuse continuity",
        "Review inverter cooling vents for blockage",
        "Contact inverter manufacturer support if fault persists",
      ],
      priority: "URGENT",
      eta: "Within 24 hours",
    },
    {
      issue: "Output variance >15% from fleet average",
      actions: [
        "Compare with adjacent panels — isolate if one string affected",
        "Perform I-V curve trace to identify cell degradation",
        "Check for hotspots using thermal imaging camera",
        "Review historical data for degradation trend",
        "Flag for next scheduled maintenance visit",
      ],
      priority: "URGENT",
      eta: "Within 24 hours",
    },
  ],
  warning: [
    {
      issue: "Output trending below expected range",
      actions: [
        "Log observation and monitor for next 48 hours",
        "Schedule surface cleaning in next maintenance window",
        "Verify no new shading sources introduced recently",
        "Check weather data — irradiance may explain variance",
      ],
      priority: "MONITOR",
      eta: "Within 7 days",
    },
    {
      issue: "Minor efficiency degradation detected",
      actions: [
        "Add to next routine inspection checklist",
        "Clean panel surface during next maintenance visit",
        "Compare performance ratio against baseline",
        "Document in maintenance log for trend tracking",
      ],
      priority: "MONITOR",
      eta: "Within 7 days",
    },
    {
      issue: "Temperature correlation anomaly",
      actions: [
        "Check temperature coefficient — may be operating above rated temp",
        "Inspect rear ventilation gap — ensure 15cm clearance minimum",
        "Review ambient temperature logs vs output deviation",
        "Consider thermal imaging during next inspection",
      ],
      priority: "MONITOR",
      eta: "Within 7 days",
    },
  ],
  healthy: [
    {
      issue: "No issues detected",
      actions: [
        "Continue standard monitoring schedule",
        "Next routine inspection as per maintenance calendar",
        "Keep panel surface clean — schedule cleaning quarterly",
        "Review annual performance ratio during yearly audit",
      ],
      priority: "ROUTINE",
      eta: "Next scheduled visit",
    },
  ],
};

export default function PanelModal({ panel, onClose }) {
  // Close on Escape key
  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  if (!panel) return null;

  const recs = RECOMMENDATIONS[panel.status] || RECOMMENDATIONS.healthy;
  const rec = recs[panel.id % recs.length];
  const priorityColor = panel.status === "anomaly" ? "red" : panel.status === "warning" ? "solar" : "green";

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>

        {/* Modal Header */}
        <div className={`modal-header ${panel.status}`}>
          <div className="modal-title-row">
            <div className="modal-title">
              <span className="modal-icon">
                {panel.status === "anomaly" ? "⚠" : panel.status === "warning" ? "△" : "✓"}
              </span>
              Panel #{panel.id}
              <span className={`modal-badge ${panel.status}`}>
                {panel.status.toUpperCase()}
              </span>
            </div>
            <button className="modal-close" onClick={onClose}>✕</button>
          </div>
          <div className="modal-source">
            Source Key: {panel.source_key || `PANEL_${String(panel.id).padStart(3, "0")}`}
          </div>
        </div>

        {/* Metrics Row */}
        <div className="modal-metrics">
          <div className="metric">
            <div className="metric-label">VOLTAGE</div>
            <div className={`metric-value ${panel.status}`}>{panel.voltage?.toFixed(1)}V</div>
          </div>
          <div className="metric">
            <div className="metric-label">OUTPUT</div>
            <div className="metric-value">{(parseFloat(panel.power_kw) || 0).toFixed(3)} kW</div>
          </div>
          <div className="metric">
            <div className="metric-label">Z-SCORE</div>
            <div className={`metric-value ${Math.abs(panel.z_score || 0) > 2 ? "red" : Math.abs(panel.z_score || 0) > 1.5 ? "solar" : "green"}`}>
              {panel.z_score != null ? panel.z_score.toFixed(2) : "—"}
            </div>
          </div>
          <div className="metric">
            <div className="metric-label">POWER RATIO</div>
            <div className={`metric-value ${(panel.power_ratio || 1) < 0.75 ? "red" : (panel.power_ratio || 1) < 0.9 ? "solar" : "green"}`}>
              {panel.power_ratio != null ? (panel.power_ratio * 100).toFixed(0) + "%" : "—"}
            </div>
          </div>
        </div>

        {/* Issue Detected */}
        <div className="modal-section">
          <div className="modal-section-label">DETECTED ISSUE</div>
          <div className={`modal-issue ${panel.status}`}>{rec.issue}</div>
        </div>

        {/* Priority + ETA */}
        <div className="modal-priority-row">
          <div className={`priority-badge ${priorityColor}`}>
            ● PRIORITY: {rec.priority}
          </div>
          <div className="eta-badge">
            ⏱ Action Required: {rec.eta}
          </div>
        </div>

        {/* Action Items */}
        <div className="modal-section">
          <div className="modal-section-label">RECOMMENDED ACTIONS</div>
          <div className="action-list">
            {rec.actions.map((action, i) => (
              <div key={i} className="action-item">
                <span className={`action-num ${priorityColor}`}>{String(i + 1).padStart(2, "0")}</span>
                <span className="action-text">{action}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="modal-footer">
          <span className="modal-footer-text">
            ML Model: Isolation Forest · Anomaly Score: {panel.anomaly_score?.toFixed(4) ?? "—"}
          </span>
          <button className="modal-close-btn" onClick={onClose}>DISMISS</button>
        </div>

      </div>
    </div>
  );
}