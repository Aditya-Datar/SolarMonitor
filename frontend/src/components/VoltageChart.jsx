import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ReferenceLine, ResponsiveContainer
} from "recharts";
import "./VoltageChart.css";

const THRESHOLD_HIGH = 420;
const THRESHOLD_LOW = 360;

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="chart-tooltip">
        <div className="tooltip-time">{label}</div>
        <div className="tooltip-value">{payload[0].value.toFixed(1)} V</div>
      </div>
    );
  }
  return null;
};

export default function VoltageChart({ data, status }) {
  const color = status === "anomaly" ? "#ff4c6a" : status === "warning" ? "#f5a623" : "#2edd8e";
  const gradientId = `grad-${status || "healthy"}`;

  return (
    <div className="voltage-chart">
      <div className="chart-meta">
        <div className={`chart-status ${status}`}>
          <span className="status-dot"></span>
          {status === "anomaly" ? "ANOMALY DETECTED" : status === "warning" ? "DEGRADED OUTPUT" : "NOMINAL OPERATION"}
        </div>
        <div className="threshold-labels">
          <span>Threshold: {THRESHOLD_LOW}–{THRESHOLD_HIGH}V</span>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={180}>
        <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.3} />
              <stop offset="95%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e2d40" />
          <XAxis dataKey="time" tick={{ fontSize: 9, fill: "#3d4f65", fontFamily: "Space Mono" }} interval={5} />
          <YAxis tick={{ fontSize: 9, fill: "#3d4f65", fontFamily: "Space Mono" }} domain={[300, 460]} />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine y={THRESHOLD_HIGH} stroke="rgba(255,76,106,0.4)" strokeDasharray="4 4" label={{ value: "MAX", fontSize: 8, fill: "#ff4c6a" }} />
          <ReferenceLine y={THRESHOLD_LOW} stroke="rgba(245,166,35,0.4)" strokeDasharray="4 4" label={{ value: "MIN", fontSize: 8, fill: "#f5a623" }} />
          <Area
            type="monotone"
            dataKey="voltage"
            stroke={color}
            strokeWidth={2}
            fill={`url(#${gradientId})`}
            dot={false}
            activeDot={{ r: 4, fill: color }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
