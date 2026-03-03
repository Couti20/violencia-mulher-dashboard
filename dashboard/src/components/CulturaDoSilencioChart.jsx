import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  ReferenceLine, Cell,
} from 'recharts';
import { fmt } from '../utils';

/* Escala de cores: vermelho (silêncio) → amarelo (médio) → verde (denúncia) */
function getRatioColor(ratio, median) {
  if (ratio <= median * 0.6) return '#ef5350';   /* vermelho — silêncio alto */
  if (ratio <= median * 0.85) return '#ffa726';  /* laranja */
  if (ratio <= median * 1.15) return '#ffee58';  /* amarelo — médio */
  if (ratio <= median * 1.5) return '#66bb6a';   /* verde claro */
  return '#26a69a';                               /* verde escuro — muita denúncia */
}

function getClassificacao(ratio, median) {
  if (ratio <= median * 0.6) return { label: 'Cultura do Silêncio', emoji: '🔴' };
  if (ratio <= median * 0.85) return { label: 'Subnotificação Alta', emoji: '🟠' };
  if (ratio <= median * 1.15) return { label: 'Na Média', emoji: '🟡' };
  if (ratio <= median * 1.5) return { label: 'Boa Denúncia', emoji: '🟢' };
  return { label: 'Alta Denúncia', emoji: '🟩' };
}

const CustomTooltipRatio = ({ active, payload, median }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  const cls = getClassificacao(d.ratio, median);
  return (
    <div className="custom-tooltip">
      <div className="tooltip-label">{d.uf}</div>
      <div className="tooltip-row">
        <span>Ratio (Denúncia / Hospital)</span>
        <span className="tooltip-value">{d.ratio?.toFixed(1)}x</span>
      </div>
      <div className="tooltip-row">
        <span>Denúncias (Disque 100)</span>
        <span className="tooltip-value" style={{ color: '#4fc3f7' }}>{fmt(d.disque100)}</span>
      </div>
      <div className="tooltip-row">
        <span>Notificações (SINAN)</span>
        <span className="tooltip-value" style={{ color: '#ef5350' }}>{fmt(d.sinan)}</span>
      </div>
      <div className="tooltip-row">
        <span>Classificação</span>
        <span className="tooltip-value">{cls.emoji} {cls.label}</span>
      </div>
    </div>
  );
};

export default function CulturaDoSilencioChart({ data }) {
  if (!data?.dados) return null;

  /* Filtrar e ordenar por ratio (menor = mais silêncio) */
  const sorted = [...data.dados]
    .filter((d) => d.ratio_denuncia_internacao != null)
    .map((d) => ({ ...d, ratio: d.ratio_denuncia_internacao }))
    .sort((a, b) => a.ratio - b.ratio);

  /* Mediana para calibrar a escala de cores */
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 0
    ? (sorted[mid - 1].ratio + sorted[mid].ratio) / 2
    : sorted[mid].ratio;

  return (
    <div className="chart-card full-width">
      <h3>🔇 Índice da Cultura do Silêncio por Estado</h3>
      <p className="chart-desc">
        Ratio = Denúncias telefônicas (Disque 100) ÷ Notificações hospitalares (SINAN) por UF.
        Um ratio <strong>baixo</strong> indica que poucas mulheres denunciam apesar de aparecerem machucadas nos hospitais — possível <strong>cultura do silêncio</strong>.
        Um ratio <strong>alto</strong> indica maior tendência à denúncia.
      </p>

      {/* Legenda visual */}
      <div className="silencio-legenda">
        <span className="silencio-legenda-item"><span className="silencio-dot" style={{ background: '#ef5350' }} />Cultura do Silêncio</span>
        <span className="silencio-legenda-item"><span className="silencio-dot" style={{ background: '#ffa726' }} />Subnotificação Alta</span>
        <span className="silencio-legenda-item"><span className="silencio-dot" style={{ background: '#ffee58' }} />Na Média</span>
        <span className="silencio-legenda-item"><span className="silencio-dot" style={{ background: '#66bb6a' }} />Boa Denúncia</span>
        <span className="silencio-legenda-item"><span className="silencio-dot" style={{ background: '#26a69a' }} />Alta Denúncia</span>
      </div>

      <ResponsiveContainer width="100%" height={700}>
        <BarChart data={sorted} layout="vertical" margin={{ top: 8, right: 20, left: 10, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2a2a4a" />
          <XAxis
            type="number"
            tick={{ fill: '#a0a0b8', fontSize: 11 }}
            tickFormatter={(v) => `${v}x`}
            label={{ value: 'Ratio (Denúncias / Internações)', position: 'bottom', fill: '#6a6a8a', fontSize: 12, dy: 0 }}
          />
          <YAxis dataKey="uf" type="category" tick={{ fill: '#c8c8d8', fontSize: 12, fontWeight: 600 }} width={40} interval={0} />
          <Tooltip content={<CustomTooltipRatio median={median} />} />
          <ReferenceLine x={median} stroke="#ffffff44" strokeDasharray="6 3" label={{ value: `Mediana: ${median.toFixed(1)}x`, fill: '#a0a0b8', fontSize: 11, position: 'top' }} />
          <Bar dataKey="ratio" radius={[0, 4, 4, 0]}>
            {sorted.map((entry, i) => (
              <Cell key={i} fill={getRatioColor(entry.ratio, median)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      <p className="chart-nota">
        Interpretação: Roraima (RR) tem ratio 3.7x — para cada mulher no hospital, apenas ~4 ligam para denunciar. 
        Já o Rio Grande do Norte (RN) tem 19.4x — ~19 denúncias para cada notificação hospitalar, sugerindo maior cultura de denúncia.
      </p>
      <p className="chart-fonte">Fontes: Disque 100 — ONDH (2024) × SINAN — DATASUS (2024)</p>
    </div>
  );
}
