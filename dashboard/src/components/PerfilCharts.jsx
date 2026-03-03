import { useState, useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { fmt } from '../utils';

const COLORS = ['#4fc3f7', '#ef5350', '#ab47bc', '#66bb6a', '#ffa726', '#ec407a', '#ffee58', '#26c6da', '#8d6e63', '#78909c'];

const REGIOES = ['Todas', 'Norte', 'Nordeste', 'Centro-Oeste', 'Sudeste', 'Sul'];

const CustomTooltipSolo = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0];
  const p = d.payload || {};
  const label = d.name || p.raca || p.renda || p.escolaridade || p.relacao || p.municipio || p.situacao;
  return (
    <div className="custom-tooltip">
      <div className="tooltip-label">{label}</div>
      <div className="tooltip-row">
        <span>Total</span>
        <span className="tooltip-value">{fmt(d.value)}</span>
      </div>
      {p.percent != null && (
        <div className="tooltip-row">
          <span>Percentual</span>
          <span className="tooltip-value">{p.percent}%</span>
        </div>
      )}
    </div>
  );
};

/* Tick customizado que trunca texto longo no eixo Y */
function TruncatedTick({ x, y, payload, maxChars = 22 }) {
  const text = payload.value || '';
  const display = text.length > maxChars ? text.slice(0, maxChars) + '…' : text;
  return (
    <text x={x} y={y} dy={4} textAnchor="end" fill="#c8c8d8" fontSize={11} title={text}>
      {display}
    </text>
  );
}

function SoloBarChart({ data, dataKey, labelKey, color = '#4fc3f7', maxItems = 15, labelWidth = 200, maxChars = 22 }) {
  const sliced = data.slice(0, maxItems);
  return (
    <ResponsiveContainer width="100%" height={Math.max(280, sliced.length * 34)}>
      <BarChart data={sliced} layout="vertical" margin={{ top: 4, right: 16, left: 10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#2a2a4a" />
        <XAxis type="number" tick={{ fill: '#a0a0b8', fontSize: 11 }} tickFormatter={(v) => v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v} />
        <YAxis
          dataKey={labelKey}
          type="category"
          tick={<TruncatedTick maxChars={maxChars} />}
          width={labelWidth}
          interval={0}
        />
        <Tooltip content={<CustomTooltipSolo />} />
        <Bar dataKey={dataKey} fill={color} radius={[0, 3, 3, 0]}>
          {sliced.map((_, i) => (
            <Cell key={i} fill={COLORS[i % COLORS.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/* Gráfico de Donut com legenda lateral (sem labels sobrepostos) */
function SoloDonutChart({ data, dataKey, nameKey }) {
  const total = data.reduce((acc, d) => acc + d[dataKey], 0);
  const enriched = data.map((d) => ({
    ...d,
    percent: total > 0 ? ((d[dataKey] / total) * 100).toFixed(1) : '0.0',
  }));

  const renderLabel = ({ cx, cy, midAngle, outerRadius, index }) => {
    const pct = parseFloat(enriched[index]?.percent || 0);
    if (pct < 5) return null;
    const RADIAN = Math.PI / 180;
    const radius = outerRadius + 22;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);
    return (
      <text x={x} y={y} fill="#e0e0e0" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" fontSize={12} fontWeight={600}>
        {enriched[index].percent}%
      </text>
    );
  };

  const renderLegend = (props) => {
    const { payload } = props;
    return (
      <ul className="donut-legend">
        {payload.map((entry, i) => {
          /* Buscar o item correto pelo nome, NÃO pelo índice */
          const item = enriched.find((d) => d[nameKey] === entry.value) || enriched[i];
          return (
            <li key={i} className="donut-legend-item">
              <span className="donut-legend-color" style={{ background: entry.color }} />
              <span className="donut-legend-name" title={entry.value}>{entry.value}</span>
              <span className="donut-legend-pct">{item?.percent}%</span>
              <span className="donut-legend-val">{fmt(item?.[dataKey])}</span>
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <ResponsiveContainer width="100%" height={340}>
      <PieChart>
        <Pie
          data={enriched}
          dataKey={dataKey}
          nameKey={nameKey}
          cx="38%"
          cy="50%"
          outerRadius={105}
          innerRadius={55}
          paddingAngle={2}
          label={renderLabel}
          labelLine={false}
        >
          {enriched.map((_, i) => (
            <Cell key={i} fill={COLORS[i % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltipSolo />} />
        <Legend content={renderLegend} layout="vertical" align="right" verticalAlign="middle" />
      </PieChart>
    </ResponsiveContainer>
  );
}

/* Componente de Municípios com busca e filtro por região */
function MunicipiosChart({ municipios }) {
  const [busca, setBusca] = useState('');
  const [regiao, setRegiao] = useState('Todas');

  const filtered = useMemo(() => {
    let dados = municipios.dados;
    if (regiao !== 'Todas') {
      dados = dados.filter((d) => d.regiao === regiao);
    }
    if (busca.trim()) {
      const q = busca.trim().toUpperCase();
      dados = dados.filter((d) => d.municipio.toUpperCase().includes(q));
    }
    return dados.slice(0, 30);
  }, [municipios.dados, busca, regiao]);

  return (
    <div className="chart-card full-width">
      <h3>{municipios.meta.titulo}</h3>
      <p className="chart-desc">{municipios.meta.descricao}</p>

      <div className="filter-row">
        <input
          type="text"
          className="filter-input"
          placeholder="🔍 Buscar município..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        <div className="filter-buttons">
          {REGIOES.map((r) => (
            <button
              key={r}
              className={`filter-btn ${regiao === r ? 'active' : ''}`}
              onClick={() => setRegiao(r)}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="filter-empty">Nenhum município encontrado para "{busca}" na região {regiao}.</p>
      ) : (
        <SoloBarChart data={filtered} dataKey="total" labelKey="municipio" color="#ffa726" maxItems={30} labelWidth={220} maxChars={26} />
      )}

      {municipios.meta.nota && <p className="chart-nota">{municipios.meta.nota}</p>}
      <p className="chart-fonte">{municipios.meta.fonte}</p>
    </div>
  );
}

export default function PerfilCharts({ raca, escolaridade, agressor, municipios, suspeitoPreso }) {
  return (
    <>
      {/* Raça */}
      {raca && (
        <div className="chart-card">
          <h3>{raca.meta.titulo}</h3>
          <p className="chart-desc">{raca.meta.descricao}</p>
          <SoloDonutChart data={raca.dados} dataKey="total" nameKey="raca" />
          <p className="chart-fonte">{raca.meta.fonte}</p>
        </div>
      )}

      {/* Situação Prisional do Suspeito */}
      {suspeitoPreso && (
        <div className="chart-card">
          <h3>{suspeitoPreso.meta.titulo}</h3>
          <p className="chart-desc">{suspeitoPreso.meta.descricao}</p>
          <SoloDonutChart data={suspeitoPreso.dados} dataKey="total" nameKey="situacao" />
          <p className="chart-fonte">{suspeitoPreso.meta.fonte}</p>
        </div>
      )}

      {/* Escolaridade */}
      {escolaridade && (
        <div className="chart-card">
          <h3>{escolaridade.meta.titulo}</h3>
          <p className="chart-desc">{escolaridade.meta.descricao}</p>
          <SoloBarChart data={escolaridade.dados} dataKey="total" labelKey="escolaridade" color="#ab47bc" maxChars={20} />
          <p className="chart-fonte">{escolaridade.meta.fonte}</p>
        </div>
      )}

      {/* Agressor */}
      {agressor && (
        <div className="chart-card">
          <h3>{agressor.meta.titulo}</h3>
          <p className="chart-desc">{agressor.meta.descricao}</p>
          <SoloBarChart data={agressor.dados} dataKey="total" labelKey="relacao" color="#ef5350" maxItems={20} labelWidth={220} maxChars={24} />
          <p className="chart-fonte">{agressor.meta.fonte}</p>
        </div>
      )}

      {/* Top Municípios com filtro */}
      {municipios && <MunicipiosChart municipios={municipios} />}
    </>
  );
}
