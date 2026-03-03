import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import CustomTooltip from './CustomTooltip';

const NAMES = { disque100: 'Disque 100', sinan: 'SINAN' };

export default function TipoViolenciaChart({ data }) {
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
        <BarChart data={data.dados} layout="vertical" margin={{ top: 8, right: 16, left: 80, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2a2a4a" />
          <XAxis type="number" tick={{ fill: '#a0a0b8', fontSize: 11 }} tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v} />
          <YAxis dataKey="tipo" type="category" tick={{ fill: '#a0a0b8', fontSize: 12 }} width={80} />
          <Tooltip content={<CustomTooltip nameMap={NAMES} />} />
          <Bar dataKey="disque100" fill="#4fc3f7" radius={[0, 3, 3, 0]} />
          <Bar dataKey="sinan" fill="#ef5350" radius={[0, 3, 3, 0]} />
        </BarChart>
      </ResponsiveContainer>
      {data.meta.nota && <p className="chart-nota">{data.meta.nota}</p>}
      <p className="chart-fonte">{data.meta.fonte_a} | {data.meta.fonte_b}</p>
    </div>
  );
}
