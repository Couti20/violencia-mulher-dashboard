import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import CustomTooltip from './CustomTooltip';

const NAMES = { disque100: 'Disque 100', sinan: 'SINAN' };

export default function GeoChart({ data }) {
  if (!data) return null;
  const sorted = [...data.dados].sort((a, b) => (b.disque100 + b.sinan) - (a.disque100 + a.sinan));

  return (
    <div className="chart-card full-width">
      <h3>{data.meta.titulo}</h3>
      <p className="chart-desc">{data.meta.descricao}</p>
      <div className="legend">
        <div className="legend-item"><span className="legend-dot blue" /> Disque 100 (Denúncias)</div>
        <div className="legend-item"><span className="legend-dot red" /> SINAN (Hospital)</div>
      </div>
      <ResponsiveContainer width="100%" height={420}>
        <BarChart data={sorted} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2a2a4a" />
          <XAxis dataKey="uf" tick={{ fill: '#a0a0b8', fontSize: 11 }} />
          <YAxis tick={{ fill: '#a0a0b8', fontSize: 11 }} tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v} />
          <Tooltip content={<CustomTooltip nameMap={NAMES} />} />
          <Bar dataKey="disque100" fill="#4fc3f7" radius={[3, 3, 0, 0]} name="Disque 100" />
          <Bar dataKey="sinan" fill="#ef5350" radius={[3, 3, 0, 0]} name="SINAN" />
        </BarChart>
      </ResponsiveContainer>
      <p className="chart-nota">Insight: Compare onde as denúncias telefônicas são altas mas as internações hospitalares são baixas — possível indicador de "cultura do silêncio".</p>
      <p className="chart-fonte">{data.meta.fonte_a} | {data.meta.fonte_b}</p>
    </div>
  );
}
