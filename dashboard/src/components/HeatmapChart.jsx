import { useState } from 'react';
import { fmt } from '../utils';

function getColor(value, max) {
  if (!max || !value) return 'transparent';
  const intensity = Math.min(value / max, 1);
  // blue for Disque 100, red for SINAN
  return `rgba(79, 195, 247, ${0.08 + intensity * 0.85})`;
}

function getColorRed(value, max) {
  if (!max || !value) return 'transparent';
  const intensity = Math.min(value / max, 1);
  return `rgba(239, 83, 80, ${0.08 + intensity * 0.85})`;
}

export default function HeatmapChart({ data }) {
  const [fonte, setFonte] = useState('disque100');
  if (!data) return null;

  const rows = data[fonte];
  const meses = data.meses;
  const allValues = rows.flatMap((r) => r.valores);
  const maxVal = Math.max(...allValues);

  const colorFn = fonte === 'disque100' ? getColor : getColorRed;

  return (
    <div className="chart-card full-width">
      <h3>{data.meta.titulo}</h3>
      <p className="chart-desc">{data.meta.descricao}</p>

      <div className="tab-switcher">
        <button
          className={`tab-btn ${fonte === 'disque100' ? 'active' : ''}`}
          onClick={() => setFonte('disque100')}
        >
          Disque 100
        </button>
        <button
          className={`tab-btn ${fonte === 'sinan' ? 'active' : ''}`}
          onClick={() => setFonte('sinan')}
        >
          SINAN
        </button>
      </div>

      <div className="heatmap-container">
        <table className="heatmap-table">
          <thead>
            <tr>
              <th>UF</th>
              {meses.map((m) => (
                <th key={m}>{m}</th>
              ))}
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const total = row.valores.reduce((a, b) => a + b, 0);
              return (
                <tr key={row.uf}>
                  <td className="uf-label">{row.uf}</td>
                  {row.valores.map((val, i) => (
                    <td
                      key={i}
                      style={{
                        backgroundColor: colorFn(val, maxVal),
                        color: val / maxVal > 0.5 ? '#fff' : '#a0a0b8',
                      }}
                    >
                      {fmt(val)}
                    </td>
                  ))}
                  <td style={{ fontWeight: 700, color: '#e0e0e0' }}>{fmt(total)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="chart-fonte">{data.meta.fonte_a} | {data.meta.fonte_b}</p>
    </div>
  );
}
