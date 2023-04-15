import "./AnomalyAlert.css";

const ALERT_MESSAGES = {
  anomaly: [
    "Voltage drop below threshold — possible cell failure",
    "Irregular output pattern — shading or soiling suspected",
    "Sustained underperformance — inverter fault likely",
    "Output variance >15% from fleet average",
  ],
  warning: [
    "Output trending below expected range",
    "Minor efficiency degradation detected",
    "Temperature correlation anomaly",
  ],
};

export default function AnomalyAlert({ anomalies, onSelectPanel }) {
  if (!anomalies.length) {
    return (
      <div className="no-alerts">
        <span className="no-alerts-icon">✓</span>
        <span>All panels operating within normal parameters</span>
      </div>
    );
  }

  return (
    <div className="alert-list">
      {anomalies.slice(0, 8).map((panel, i) => {
        const msgs = ALERT_MESSAGES[panel.status] || ALERT_MESSAGES.warning;
        const msg = msgs[panel.id % msgs.length];
        return (
          <div
            key={panel.id}
            className={`alert-item ${panel.status}`}
            onClick={() => onSelectPanel(panel)}
            style={{ animationDelay: `${i * 0.05}s` }}
          >
            <div className="alert-left">
              <div className="alert-icon">{panel.status === "anomaly" ? "⚠" : "△"}</div>
              <div>
                <div className="alert-panel">Panel #{panel.id}</div>
                <div className="alert-msg">{msg}</div>
              </div>
            </div>
            <div className="alert-right">
              <div className="alert-voltage">{panel.voltage.toFixed(1)}V</div>
              <div className={`alert-badge ${panel.status}`}>
                {panel.status.toUpperCase()}
              </div>
            </div>
          </div>
        );
      })}
      {anomalies.length > 8 && (
        <div className="alert-more">+{anomalies.length - 8} more alerts</div>
      )}
    </div>
  );
}
