import "./PanelGrid.css";

export default function PanelGrid({ panels, selectedPanel, onSelectPanel }) {
  return (
    <div className="panel-grid-container">
      <div className="panel-grid">
        {panels.map((panel) => (
          <div
            key={panel.id}
            className={`panel-cell ${panel.status} ${selectedPanel?.id === panel.id ? "selected" : ""}`}
            onClick={() => onSelectPanel(panel)}
            title={`Panel #${panel.id} | ${panel.voltage.toFixed(1)}V | ${panel.status}`}
          >
            <div className="panel-id">{panel.id}</div>
            <div className="panel-volt">{panel.voltage.toFixed(0)}V</div>
            {panel.status === "anomaly" && <span className="panel-alert">!</span>}
          </div>
        ))}
      </div>
    </div>
  );
}
