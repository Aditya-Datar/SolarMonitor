import { useState, useEffect } from "react";
import PanelGrid from "./PanelGrid";
import VoltageChart from "./VoltageChart";
import AnomalyAlert from "./AnomalyAlert";
import StatsBar from "./StatsBar";
import PanelModal from "./PanelModal";
import { generateMockPanels, generateMockTimeSeries } from "../utils/mockData";
import "./Dashboard.css";

const PLANTS = {
  "1": { id: "1", name: "Pune Solar Farm — Unit 1", location: "Maharashtra, India" },
  "2": { id: "2", name: "Pune Solar Farm — Unit 2", location: "Maharashtra, India" },
};

export default function Dashboard() {
  const [activePlant, setActivePlant] = useState("1");
  const [plantDropdownOpen, setPlantDropdownOpen] = useState(false);
  const [panels, setPanels] = useState([]);
  const [selectedPanel, setSelectedPanel] = useState(null);
  const [modalPanel, setModalPanel] = useState(null);
  const [anomalies, setAnomalies] = useState([]);
  const [timeSeriesData, setTimeSeriesData] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [loading, setLoading] = useState(true);

  // Load panels whenever plant changes
  useEffect(() => {
    setLoading(true);
    setPanels([]);
    setSelectedPanel(null);
    setAnomalies([]);
    setTimeSeriesData([]);

    const loadPanels = async () => {
      try {
        const res = await fetch(`/api/panels/?plant=${activePlant}`);
        const data = await res.json();
        const loaded = data.panels;
        setPanels(loaded);
        setSelectedPanel(loaded[0]);
        setAnomalies(loaded.filter(p => p.status === "anomaly" || p.status === "warning"));
        setLoading(false);
      } catch (err) {
        console.error("API error, falling back to mock:", err);
        const mock = generateMockPanels(22);
        setPanels(mock);
        setSelectedPanel(mock[0]);
        setAnomalies(mock.filter(p => p.status === "anomaly" || p.status === "warning"));
        setLoading(false);
      }
    };

    loadPanels();
  }, [activePlant]);

  // Time series for selected panel
  useEffect(() => {
    if (!selectedPanel) return;
    const fetch_ = async () => {
      try {
        const res = await fetch(`/api/panels/${selectedPanel.id}/?plant=${activePlant}`);
        const data = await res.json();
        setTimeSeriesData(data.time_series || generateMockTimeSeries(selectedPanel.id, selectedPanel.status));
      } catch {
        setTimeSeriesData(generateMockTimeSeries(selectedPanel.id, selectedPanel.status));
      }
    };
    fetch_();
  }, [selectedPanel, activePlant]);

  // Real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      setPanels(prev => prev.map(p => ({
        ...p,
        voltage: p.status === "anomaly"
          ? Math.max(260, p.voltage + (Math.random() - 0.7) * 2)
          : Math.max(300, p.voltage + (Math.random() - 0.5) * 0.5),
        power_kw: Math.max(0, (parseFloat(p.power_kw) || 0) + (Math.random() - 0.5) * 0.005),
      })));
      setLastUpdated(new Date());
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const handlePanelClick = (panel) => {
    setSelectedPanel(panel);
    setModalPanel(panel);
  };

  const handlePlantSwitch = (plantId) => {
    setActivePlant(plantId);
    setPlantDropdownOpen(false);
  };

  const stats = {
    total: panels.length,
    healthy: panels.filter(p => p.status === "healthy").length,
    warning: panels.filter(p => p.status === "warning").length,
    anomaly: panels.filter(p => p.status === "anomaly").length,
    totalPower: panels.reduce((sum, p) => sum + (parseFloat(p.power_kw) || 0), 0).toFixed(1),
    efficiency: panels.length
      ? ((panels.filter(p => p.status === "healthy").length / panels.length) * 100).toFixed(1)
      : 0,
  };

  const currentPlant = PLANTS[activePlant];

  return (
    <div className="dashboard">
      {modalPanel && (
        <PanelModal panel={modalPanel} onClose={() => setModalPanel(null)} />
      )}

      {/* Header */}
      <header className="dashboard-header">
        <div className="header-left">
          <div className="logo">
            <span className="logo-icon">◈</span>
            <div>
              <div className="logo-title">SOLARIS<span className="logo-ai">·AI</span></div>
              <div className="logo-sub">Photovoltaic Intelligence Platform</div>
            </div>
          </div>
        </div>

        {/* Plant Switcher */}
        <div className="header-center">
          <div
            className={`site-badge clickable ${plantDropdownOpen ? "open" : ""}`}
            onClick={() => setPlantDropdownOpen(o => !o)}
          >
            <span className="site-dot"></span>
            {currentPlant.name} · {currentPlant.location}
            <span className="dropdown-arrow">{plantDropdownOpen ? "▲" : "▼"}</span>
          </div>

          {plantDropdownOpen && (
            <div className="plant-dropdown">
              {Object.values(PLANTS).map(plant => (
                <div
                  key={plant.id}
                  className={`plant-option ${plant.id === activePlant ? "active" : ""}`}
                  onClick={() => handlePlantSwitch(plant.id)}
                >
                  <div className="plant-option-dot"></div>
                  <div>
                    <div className="plant-option-name">{plant.name}</div>
                    <div className="plant-option-loc">{plant.location}</div>
                  </div>
                  {plant.id === activePlant && <span className="plant-check">✓</span>}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="header-right">
          <div className="live-badge">
            <span className="pulse"></span>
            LIVE
          </div>
          <div className="timestamp">
            {lastUpdated.toLocaleTimeString('en-IN', { hour12: false })} IST
          </div>
        </div>
      </header>

      <StatsBar stats={stats} loading={loading} />

      <div className="dashboard-body">
        <section className="panel-section">
          <div className="section-header">
            <div className="section-title">
              <span className="section-icon">⬡</span>
              PANEL ARRAY MAP
              <span className="section-count">{panels.length} units</span>
            </div>
            <div className="legend">
              <span className="legend-item healthy">● Normal</span>
              <span className="legend-item warning">● Warning</span>
              <span className="legend-item anomaly">● Anomaly</span>
            </div>
          </div>
          {loading ? (
            <div className="loading-grid">
              {Array.from({ length: 22 }).map((_, i) => (
                <div key={i} className="skeleton-panel" style={{ animationDelay: `${i * 0.05}s` }} />
              ))}
            </div>
          ) : (
            <PanelGrid
              panels={panels}
              selectedPanel={selectedPanel}
              onSelectPanel={handlePanelClick}
            />
          )}
        </section>

        <aside className="detail-section">
          <div className="detail-card">
            <div className="section-header">
              <div className="section-title">
                <span className="section-icon">⚡</span>
                VOLTAGE OUTPUT
                {selectedPanel && <span className="section-count">Panel #{selectedPanel.id}</span>}
              </div>
            </div>
            <VoltageChart data={timeSeriesData} status={selectedPanel?.status} />
          </div>

          <div className="detail-card">
            <div className="section-header">
              <div className="section-title">
                <span className="section-icon anomaly-icon">⚠</span>
                ANOMALY ALERTS
                <span className="section-count alert">{anomalies.length} detected</span>
              </div>
            </div>
            <AnomalyAlert anomalies={anomalies} onSelectPanel={handlePanelClick} />
          </div>
        </aside>
      </div>
    </div>
  );
}