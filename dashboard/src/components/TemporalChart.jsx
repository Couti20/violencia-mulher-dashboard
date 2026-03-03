import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import CustomTooltip from './CustomTooltip';

const NAMES = { disque100: 'Disque 100', sinan: 'SINAN' };

export default function TemporalChart({ data }) {
  if (!data) return null;
  return (
    <div className="chart-card">
      <h3>{data.meta.titulo}</h3>
      <p className="chart-desc">{data.meta.descricao}</p>
      <div className="legend">
        <div className="legend-item"><span className="legend-dot blue" /> Disque 100</div>
        <div className="legend-item"><span className="legend-dot red" /> SINAN</div>
      </div>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data.dados} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2a2a4a" />
          <XAxis dataKey="mes" tick={{ fill: '#a0a0b8', fontSize: 12 }} />
          <YAxis tick={{ fill: '#a0a0b8', fontSize: 11 }} tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v} />
          <Tooltip content={<CustomTooltip nameMap={NAMES} />} />
          <Line type="monotone" dataKey="disque100" stroke="#4fc3f7" strokeWidth={2.5} dot={{ r: 4, fill: '#4fc3f7' }} name="Disque 100" />
          <Line type="monotone" dataKey="sinan" stroke="#ef5350" strokeWidth={2.5} dot={{ r: 4, fill: '#ef5350' }} name="SINAN" />
        </LineChart>
      </ResponsiveContainer>
      {data.meta.nota && <p className="chart-nota">{data.meta.nota}</p>}
      <p className="chart-fonte">{data.meta.fonte_a} | {data.meta.fonte_b}</p>
    </div>
  );
}
