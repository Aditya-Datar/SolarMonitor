// Simulates data similar to Kaggle Solar Power Generation Dataset
// (Plant_1_Generation_Data.csv) — panels identified by SOURCE_KEY

const NOMINAL_VOLTAGE = 390; // Typical DC voltage for 400W panel
const FLEET_STD = 12; // Normal std dev in voltage

export function generateMockPanels(count = 108) {
  return Array.from({ length: count }, (_, i) => {
    const id = i + 1;
    // ~85% healthy, ~10% warning, ~5% anomaly
    const rand = Math.random();
    let status, voltage;

    if (rand < 0.05) {
      status = "anomaly";
      voltage = NOMINAL_VOLTAGE - 50 - Math.random() * 40; // 300–340V
    } else if (rand < 0.15) {
      status = "warning";
      voltage = NOMINAL_VOLTAGE - 20 - Math.random() * 20; // 350–370V
    } else {
      status = "healthy";
      voltage = NOMINAL_VOLTAGE + (Math.random() - 0.5) * FLEET_STD * 2; // ~378–402V
    }

    return {
      id,
      sourceKey: `PANEL_${String(id).padStart(3, "0")}`,
      status,
      voltage: Math.max(260, Math.min(450, voltage)),
      power: status === "anomaly"
        ? 80 + Math.random() * 80
        : status === "warning"
        ? 180 + Math.random() * 80
        : 300 + Math.random() * 120,
      temperature: 38 + Math.random() * 12,
      irradiance: 700 + Math.random() * 300,
      row: Math.floor(i / 12),
      col: i % 12,
    };
  });
}

export function generateMockTimeSeries(panelId, status) {
  const points = 48; // 30-min intervals over 24h
  const data = [];
  let voltage = NOMINAL_VOLTAGE;

  if (status === "anomaly") voltage = NOMINAL_VOLTAGE - 60;
  if (status === "warning") voltage = NOMINAL_VOLTAGE - 25;

  for (let i = 0; i < points; i++) {
    const hour = Math.floor((i * 30) / 60);
    const min = (i * 30) % 60;
    const timeLabel = `${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}`;

    // Solar curve — zero at night, peak at noon
    const solarFactor = Math.max(0, Math.sin(((hour - 6) / 12) * Math.PI));

    let v;
    if (solarFactor === 0) {
      v = 0; // Night
    } else if (status === "anomaly") {
      v = voltage * solarFactor + (Math.random() - 0.5) * 30;
    } else if (status === "warning") {
      v = voltage * solarFactor + (Math.random() - 0.5) * 10;
    } else {
      v = NOMINAL_VOLTAGE * solarFactor + (Math.random() - 0.5) * 8;
    }

    data.push({ time: timeLabel, voltage: Math.max(0, v) });
  }

  return data;
}
