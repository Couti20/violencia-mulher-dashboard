import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
  PieChart, Pie,
} from 'recharts';
import { fmt, pct } from '../utils';

/* ── cores ────────────────────────────────────────────────── */
const COR_CONSUMADO = '#ef5350';
const COR_TENTATIVA = '#ffa726';
const COR_2023      = '#7e57c2';
const COR_2024      = '#e040fb';
const COR_FEM       = '#e040fb';
const COR_MVI       = '#4fc3f7';
const RACA_CORES    = { Negra: '#e040fb', Branca: '#4fc3f7', Indígena: '#66bb6a', Amarela: '#ffa726' };

/* ── tooltip ──────────────────────────────────────────────── */
const Tip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="custom-tooltip">
      <div className="tooltip-label">
        {label || payload[0]?.payload?.uf_nome || payload[0]?.payload?.uf
         || payload[0]?.payload?.faixa || payload[0]?.payload?.raca
         || payload[0]?.payload?.local || payload[0]?.payload?.meio
         || payload[0]?.payload?.relacao || ''}
      </div>
      {payload.map((e, i) => (
        <div className="tooltip-row" key={i}>
          <span style={{ color: e.color || e.fill }}>{e.name}</span>
          <span className="tooltip-value" style={{ color: e.color || e.fill }}>{fmt(e.value)}</span>
        </div>
      ))}
    </div>
  );
};

/* ── tooltip percentual + quantidade ──────────────────────── */
const TipPct = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="custom-tooltip">
      <div className="tooltip-label">{label || ''}</div>
      {payload.map((e, i) => {
        // Tenta encontrar campo _qtd correspondente
        const dk = e.dataKey || '';
        const qtdKey = dk.replace(/_pct$/, '_qtd');
        const raw = e.payload || {};
        const qtd = qtdKey !== dk ? raw[qtdKey] : raw.qtd;
        return (
          <div className="tooltip-row" key={i}>
            <span style={{ color: e.color || e.fill }}>{e.name}</span>
            <span className="tooltip-value" style={{ color: e.color || e.fill }}>
              {e.value.toFixed(1)}%{qtd != null ? ` (${fmt(qtd)} víts.)` : ''}
            </span>
          </div>
        );
      })}
    </div>
  );
};

/* ── KPI compacto ─────────────────────────────────────────── */
function Kpi({ titulo, valor, variacao, subtitulo, cor }) {
  const seta = variacao > 0 ? '▲' : variacao < 0 ? '▼' : null;
  const corVar = variacao > 0 ? '#ef5350' : variacao < 0 ? '#66bb6a' : '#a0a0b8';
  return (
    <div className="fem-kpi">
      <span className="fem-kpi-titulo">{titulo}</span>
      <span className="fem-kpi-valor" style={{ color: cor || COR_2024 }}>{fmt(valor)}</span>
      {variacao != null && (
        <span className="fem-kpi-var" style={{ color: corVar }}>
          {seta} {Math.abs(variacao).toFixed(1)}% vs 2023
        </span>
      )}
      {subtitulo && variacao == null && (
        <span className="fem-kpi-var" style={{ color: '#a0a0b8' }}>{subtitulo}</span>
      )}
    </div>
  );
}

/* ── Pie: Consumado vs Tentativa ──────────────────────────── */
function PieConsumadoTentativa({ resumo }) {
  const pieData = [
    { name: 'Consumado (óbito)', value: resumo.consumado_2024, fill: COR_CONSUMADO },
    { name: 'Tentativa (sobreviveu)', value: resumo.tentativa_2024, fill: COR_TENTATIVA },
  ];
  const RADIAN = Math.PI / 180;
  const renderLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
    const r = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + r * Math.cos(-midAngle * RADIAN);
    const y = cy + r * Math.sin(-midAngle * RADIAN);
    return (
      <text x={x} y={y} fill="#fff" textAnchor="middle" dominantBaseline="central" fontSize={13} fontWeight={700}>
        {(percent * 100).toFixed(1)}%
      </text>
    );
  };

  return (
    <div className="chart-card">
      <h3>Consumado vs Tentativa — 2024</h3>
      <p className="chart-desc">
        Total: <strong>{fmt(resumo.total_2024)}</strong> vítimas.
        Para cada óbito, ~{(resumo.tentativa_2024 / resumo.consumado_2024).toFixed(1)} tentativas.
      </p>
      <div className="fem-legenda-inline">
        <span><span className="legend-dot" style={{ background: COR_CONSUMADO }} /> Consumado ({fmt(resumo.consumado_2024)})</span>
        <span><span className="legend-dot" style={{ background: COR_TENTATIVA }} /> Tentativa ({fmt(resumo.tentativa_2024)})</span>
      </div>
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={pieData} cx="50%" cy="50%"
            innerRadius={55} outerRadius={120}
            paddingAngle={3} dataKey="value"
            label={renderLabel} labelLine={false}
          >
            {pieData.map((e, i) => <Cell key={i} fill={e.fill} />)}
          </Pie>
          <Tooltip formatter={(v) => fmt(v)} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ── Tentativas 2023 vs 2024 por UF ───────────────────────── */
function TentativaEvolution({ tentativaUf }) {
  const top = tentativaUf.slice(0, 12);
  return (
    <div className="chart-card">
      <h3>Tentativas — Top 12 UFs (2023 vs 2024)</h3>
      <p className="chart-desc">Aumento nacional de 19% nas tentativas de feminicídio.</p>
      <div className="fem-legenda-inline">
        <span><span className="legend-dot" style={{ background: COR_2023 }} /> 2023</span>
        <span><span className="legend-dot" style={{ background: COR_TENTATIVA }} /> 2024</span>
      </div>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={top} margin={{ top: 8, right: 12, left: -5, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2a2a4a" />
          <XAxis dataKey="uf" tick={{ fill: '#a0a0b8', fontSize: 10 }} />
          <YAxis tick={{ fill: '#a0a0b8', fontSize: 10 }} />
          <Tooltip content={<Tip />} />
          <Bar dataKey="tent_fem_2023" fill={COR_2023} name="2023" radius={[3, 3, 0, 0]} />
          <Bar dataKey="tent_fem_2024" fill={COR_TENTATIVA} name="2024" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ── Comparativo UF stacked ───────────────────────────────── */
function ComparativoUf({ comparativo }) {
  const top = comparativo.slice(0, 12);
  return (
    <div className="chart-card full-width">
      <h3>Consumado + Tentativa por Estado — Top 12 (2024)</h3>
      <p className="chart-desc">
        Feminicídios consumados (vermelho) e tentativas (laranja) empilhados por UF.
      </p>
      <div className="fem-legenda-inline">
        <span><span className="legend-dot" style={{ background: COR_CONSUMADO }} /> Consumado</span>
        <span><span className="legend-dot" style={{ background: COR_TENTATIVA }} /> Tentativa</span>
      </div>
      <ResponsiveContainer width="100%" height={360}>
        <BarChart data={top} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2a2a4a" />
          <XAxis dataKey="uf" tick={{ fill: '#a0a0b8', fontSize: 11 }} />
          <YAxis tick={{ fill: '#a0a0b8', fontSize: 11 }} />
          <Tooltip content={<Tip />} />
          <Bar dataKey="consumado" fill={COR_CONSUMADO} name="Consumado" stackId="a" />
          <Bar dataKey="tentativa" fill={COR_TENTATIVA} name="Tentativa" radius={[3, 3, 0, 0]} stackId="a" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ── Raça/Cor (pie + legend cards) ─────────────────────────── */
function RacaCorChart({ racaCor }) {
  const RADIAN = Math.PI / 180;
  const renderLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
    const r = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + r * Math.cos(-midAngle * RADIAN);
    const y = cy + r * Math.sin(-midAngle * RADIAN);
    if (percent < 0.01) return null;
    return (
      <text x={x} y={y} fill="#fff" textAnchor="middle" dominantBaseline="central" fontSize={13} fontWeight={700}>
        {(percent * 100).toFixed(1)}%
      </text>
    );
  };
  return (
    <div className="chart-card">
      <h3>Raça/Cor das Vítimas — 2024</h3>
      <p className="chart-desc">Distribuição percentual por raça/cor das vítimas de feminicídio no Brasil.</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        {racaCor.map((e) => (
          <div key={e.raca} style={{
            display: 'flex', alignItems: 'center', gap: 8,
            background: 'rgba(255,255,255,0.04)', border: `1px solid ${RACA_CORES[e.raca] || '#888'}`,
            borderRadius: 8, padding: '8px 14px', flex: '1 1 auto', minWidth: 120,
          }}>
            <div style={{
              width: 28, height: 28, borderRadius: 6,
              background: RACA_CORES[e.raca] || '#888', flexShrink: 0,
            }} />
            <div style={{ lineHeight: 1.3 }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: RACA_CORES[e.raca] || '#ccc' }}>{e.raca}</div>
              <div style={{ fontSize: '0.75rem', color: '#a0a0b8' }}>{e.pct.toFixed(1)}% · {fmt(e.qtd)} vítimas</div>
            </div>
          </div>
        ))}
      </div>
      <ResponsiveContainer width="100%" height={250}>
        <PieChart>
          <Pie
            data={racaCor} cx="50%" cy="50%"
            innerRadius={50} outerRadius={100}
            paddingAngle={2} dataKey="pct" nameKey="raca"
            label={renderLabel} labelLine={false}
          >
            {racaCor.map((e, i) => <Cell key={i} fill={RACA_CORES[e.raca] || '#888'} />)}
          </Pie>
          <Tooltip formatter={(v, name, entry) => {
            const q = entry?.payload?.qtd;
            return q != null ? `${v.toFixed(1)}% (${fmt(q)} vítimas)` : v.toFixed(1) + '%';
          }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ── Faixa Etária feminicídio vs MVI (bar agrupado) ───────── */
function FaixaEtariaChart({ faixaEtaria }) {
  return (
    <div className="chart-card">
      <h3>Faixa Etária — Feminicídio vs MVI (2024)</h3>
      <p className="chart-desc">Distribuição por idade. Pico de feminicídio: 35-39 anos (15,6% — ~230 vítimas).</p>
      <div className="fem-legenda-inline">
        <span><span className="legend-dot" style={{ background: COR_FEM }} /> Feminicídio</span>
        <span><span className="legend-dot" style={{ background: COR_MVI }} /> MVI mulheres</span>
      </div>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={faixaEtaria} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2a2a4a" />
          <XAxis dataKey="faixa" tick={{ fill: '#a0a0b8', fontSize: 9 }} />
          <YAxis tick={{ fill: '#a0a0b8', fontSize: 9 }} unit="%" />
          <Tooltip content={<TipPct />} />
          <Bar dataKey="feminicidio_pct" fill={COR_FEM} name="Feminicídio" radius={[3, 3, 0, 0]} />
          <Bar dataKey="mvi_pct" fill={COR_MVI} name="MVI" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ── Local de Ocorrência (bar horizontal) ─────────────────── */
function LocalChart({ localOcorrencia }) {
  return (
    <div className="chart-card">
      <h3>Local de Ocorrência — 2024</h3>
      <p className="chart-desc">64,3% dos feminicídios (~949 vítimas) ocorrem na residência.</p>
      <div className="fem-legenda-inline">
        <span><span className="legend-dot" style={{ background: COR_FEM }} /> Feminicídio</span>
        <span><span className="legend-dot" style={{ background: COR_MVI }} /> MVI mulheres</span>
      </div>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={localOcorrencia} layout="vertical" margin={{ top: 8, right: 16, left: 5, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2a2a4a" />
          <XAxis type="number" tick={{ fill: '#a0a0b8', fontSize: 9 }} unit="%" />
          <YAxis dataKey="local" type="category" width={110} tick={{ fill: '#a0a0b8', fontSize: 9 }} interval={0} />
          <Tooltip content={<TipPct />} />
          <Bar dataKey="feminicidio_pct" fill={COR_FEM} name="Feminicídio" radius={[0, 3, 3, 0]} />
          <Bar dataKey="mvi_pct" fill={COR_MVI} name="MVI" radius={[0, 3, 3, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ── Meio Utilizado (bar horizontal) ──────────────────────── */
function MeioChart({ meioUtilizado }) {
  return (
    <div className="chart-card">
      <h3>Meio/Instrumento — 2024</h3>
      <p className="chart-desc">Arma branca: 48,4% (~714 casos); arma de fogo lidera na MVI (48,3%).</p>
      <div className="fem-legenda-inline">
        <span><span className="legend-dot" style={{ background: COR_FEM }} /> Feminicídio</span>
        <span><span className="legend-dot" style={{ background: COR_MVI }} /> MVI mulheres</span>
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={meioUtilizado} layout="vertical" margin={{ top: 8, right: 16, left: 5, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2a2a4a" />
          <XAxis type="number" tick={{ fill: '#a0a0b8', fontSize: 9 }} unit="%" />
          <YAxis dataKey="meio" type="category" width={100} tick={{ fill: '#a0a0b8', fontSize: 9 }} interval={0} />
          <Tooltip content={<TipPct />} />
          <Bar dataKey="feminicidio_pct" fill={COR_FEM} name="Feminicídio" radius={[0, 3, 3, 0]} />
          <Bar dataKey="mvi_pct" fill={COR_MVI} name="MVI" radius={[0, 3, 3, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ── Relação Vítima-Autor (bar horizontal) ────────────────── */
function RelacaoAutorChart({ relacaoAutor }) {
  return (
    <div className="chart-card">
      <h3>Relação Vítima-Autor — 2024</h3>
      <p className="chart-desc">60,7% pelo companheiro (~895 casos); 19,1% pelo ex-companheiro (~282).</p>
      <div className="fem-legenda-inline">
        <span><span className="legend-dot" style={{ background: COR_FEM }} /> Feminicídio</span>
        <span><span className="legend-dot" style={{ background: COR_MVI }} /> MVI mulheres</span>
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={relacaoAutor} layout="vertical" margin={{ top: 8, right: 16, left: 5, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2a2a4a" />
          <XAxis type="number" tick={{ fill: '#a0a0b8', fontSize: 9 }} unit="%" />
          <YAxis dataKey="relacao" type="category" width={105} tick={{ fill: '#a0a0b8', fontSize: 9 }} interval={0} />
          <Tooltip content={<TipPct />} />
          <Bar dataKey="feminicidio_pct" fill={COR_FEM} name="Feminicídio" radius={[0, 3, 3, 0]} />
          <Bar dataKey="mvi_pct" fill={COR_MVI} name="MVI" radius={[0, 3, 3, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════ */
/* Componente Principal                                       */
/* ═══════════════════════════════════════════════════════════ */
export default function FeminicidioUnifiedCharts({ geral, perfil }) {
  if (!geral || !perfil) return null;

  const { resumo, tentativa_por_uf, comparativo_uf } = geral;

  return (
    <>
      {/* ── KPIs ───────────────────────────────────────── */}
      <div className="fem-kpis">
        <Kpi
          titulo="Total de Vítimas 2024"
          valor={resumo.total_2024}
          subtitulo="consumado + tentativa"
          cor="#e040fb"
        />
        <Kpi
          titulo="Consumados (óbito)"
          valor={resumo.consumado_2024}
          subtitulo={pct(resumo.consumado_2024, resumo.total_2024) + ' do total'}
          cor={COR_CONSUMADO}
        />
        <Kpi
          titulo="Tentativas"
          valor={resumo.tentativa_2024}
          variacao={resumo.variacao_tentativa_pct}
          cor={COR_TENTATIVA}
        />
        <Kpi
          titulo="Vítimas Negras"
          valor="63,6%"
          subtitulo={`${fmt(perfil.raca_cor?.find(r => r.raca === 'Negra')?.qtd || 938)} vítimas`}
          cor="#e040fb"
        />
      </div>

      {/* ── Panorama: Pie + Tentativas ─────────────────── */}
      <div className="charts-grid">
        <PieConsumadoTentativa resumo={resumo} />
        <TentativaEvolution tentativaUf={tentativa_por_uf} />
      </div>

      {/* ── Comparativo UF (stacked) ───────────────────── */}
      <div className="charts-grid single">
        <ComparativoUf comparativo={comparativo_uf} />
      </div>

      {/* ── Perfil das Vítimas ──────────────────────────── */}
      <div className="section-title">
        <span>Perfil das Vítimas de Feminicídio</span>
        <span className="section-line" />
      </div>
      <div className="charts-grid">
        <RacaCorChart racaCor={perfil.raca_cor} />
        <FaixaEtariaChart faixaEtaria={perfil.faixa_etaria} />
      </div>

      {/* ── Dinâmica do Crime ───────────────────────────── */}
      <div className="section-title">
        <span>Dinâmica do Crime</span>
        <span className="section-line" />
      </div>
      <div className="charts-grid">
        <LocalChart localOcorrencia={perfil.local_ocorrencia} />
        <MeioChart meioUtilizado={perfil.meio_utilizado} />
      </div>
      <div className="charts-grid single">
        <RelacaoAutorChart relacaoAutor={perfil.relacao_autor} />
      </div>

      <p className="chart-fonte" style={{ textAlign: 'center', marginTop: 8 }}>
        Fonte: Fórum Brasileiro de Segurança Pública — Anuário 2025 — Dados: 2023–2024
      </p>
    </>
  );
}
