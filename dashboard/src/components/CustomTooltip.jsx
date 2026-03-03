import { fmt } from '../utils';

const CustomTooltip = ({ active, payload, label, nameMap }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="custom-tooltip">
      <div className="tooltip-label">{label}</div>
      {payload.map((entry, i) => (
        <div className="tooltip-row" key={i}>
          <span style={{ color: entry.color }}>
            {nameMap?.[entry.dataKey] || entry.name}
          </span>
          <span className="tooltip-value" style={{ color: entry.color }}>
            {fmt(entry.value)}
          </span>
        </div>
      ))}
    </div>
  );
};

export default CustomTooltip;
