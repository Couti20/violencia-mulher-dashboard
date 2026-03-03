import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { Hospital, Phone } from 'lucide-react';

/* ─── Lazy-load das páginas (code splitting) ─────────────────── */
const FeminicidioUnifiedPage = lazy(() => import('./FeminicidioUnifiedPage'));

/* ─── Lazy-load dos componentes pesados ──────────────────────── */
const KpiCards            = lazy(() => import('./components/KpiCards'));
const GeoChart            = lazy(() => import('./components/GeoChart'));
const TemporalChart       = lazy(() => import('./components/TemporalChart'));
const FaixaEtariaChart    = lazy(() => import('./components/FaixaEtariaChart'));
const TipoViolenciaChart  = lazy(() => import('./components/TipoViolenciaChart'));
const LocalChart          = lazy(() => import('./components/LocalChart'));
const PerfilCharts        = lazy(() => import('./components/PerfilCharts'));
const HeatmapChart        = lazy(() => import('./components/HeatmapChart'));
const CulturaDoSilencioChart = lazy(() => import('./components/CulturaDoSilencioChart'));

/* ─── JSONs separados por página ─────────────────────────────── */
const DASHBOARD_FILES = [
  'kpi_resumo',
  'geo_uf_cruzado',
  'temporal_mensal_2024',
  'faixa_etaria_cruzado',
  'tipo_violencia_cruzado',
  'local_ocorrencia_cruzado',
  'perfil_raca',
  'perfil_escolaridade',
  'perfil_agressor',
  'perfil_suspeito_preso',
  'heatmap_uf_mes',
  'top_municipios',
];

const FEMINICIDIO_FILES = [
  'feminicidio_geral',
  'perfil_feminicidio',
];

/* ─── Helper: fetch com cache ────────────────────────────────── */
const cache = {};

function fetchFiles(files) {
  const pending = files.filter((f) => !(f in cache));
  if (pending.length === 0) {
    const obj = {};
    files.forEach((f) => { obj[f] = cache[f]; });
    return Promise.resolve(obj);
  }
  return Promise.all(
    pending.map((f) =>
      fetch(`/data/${f}.json`)
        .then((r) => {
          if (!r.ok) throw new Error(`Falha ao carregar ${f}.json (${r.status})`);
          return r.json();
        })
        .then((json) => { cache[f] = json; return [f, json]; })
    )
  ).then((results) => {
    results.forEach(([key, val]) => { cache[key] = val; });
    const obj = {};
    files.forEach((f) => { obj[f] = cache[f]; });
    return obj;
  });
}

export default function App() {
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState('dashboard');

  const loadPage = useCallback((target) => {
    const files = target === 'feminicidio' ? FEMINICIDIO_FILES : DASHBOARD_FILES;
    setLoading(true);
    setError(null);
    fetchFiles(files)
      .then((obj) => {
        setData((prev) => ({ ...prev, ...obj }));
        setLoading(false);
      })
      .catch((err) => {
        console.error('Erro ao carregar dados:', err);
        setError(err.message);
        setLoading(false);
      });
  }, []);

  useEffect(() => { loadPage(page); }, [page, loadPage]);

  if (loading) {
    return (
      <div className="loading">
        <div className="loading-spinner" />
        <div className="loading-text">Carregando dados de 4.7 milhões de registros...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="loading">
        <div className="loading-text" style={{ color: '#ef5350' }}>
          Erro ao carregar os dados: {error}
        </div>
        <button
          onClick={() => loadPage(page)}
          style={{
            marginTop: '1rem', padding: '0.6rem 1.5rem',
            background: '#4fc3f7', color: '#0f0f1a', border: 'none',
            borderRadius: '8px', cursor: 'pointer', fontWeight: 600
          }}
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  const suspenseFallback = (
    <div className="loading">
      <div className="loading-spinner" />
      <div className="loading-text">Carregando componentes...</div>
    </div>
  );

  return (
    <>
      {/* ─── Nav Global ─────────────────────────────────────── */}
      <nav className="global-nav">
        <div className="global-nav-inner">
          <span className="global-nav-brand">Violência contra a Mulher</span>
          <div className="global-nav-links">
            <button
              className={`nav-link${page === 'dashboard' ? ' active' : ''}`}
              onClick={() => { setPage('dashboard'); window.scrollTo(0, 0); }}
            >
              Dashboard Geral
            </button>
            <button
              className={`nav-link${page === 'feminicidio' ? ' active' : ''}`}
              onClick={() => { setPage('feminicidio'); window.scrollTo(0, 0); }}
            >
              Feminicídio — FBSP
            </button>
          </div>
        </div>
      </nav>

      <Suspense fallback={suspenseFallback}>
        {page === 'feminicidio' ? (
          <FeminicidioUnifiedPage data={data} />
        ) : (
          <DashboardPage data={data} />
        )}
      </Suspense>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════ */
/* Página principal (antigo conteúdo do return)                   */
/* ═══════════════════════════════════════════════════════════════ */
function DashboardPage({ data }) {
  return (
    <div className="dashboard">
      {/* ─── Header ─────────────────────────────────────────── */}
      <header className="dashboard-header">
        <h1>Violência contra a Mulher no Brasil — 2024</h1>
        <p>
          Dashboard analítico cruzando dados hospitalares (SINAN/DATASUS) com denúncias
          telefônicas (Disque 100/ONDH). Recorte exclusivo: vítimas do sexo feminino.
        </p>
        <div className="badge-row">
          <span className="badge badge-blue">Disque 100 — {data.kpi_resumo?.disque100?.total?.toLocaleString('pt-BR')} denúncias</span>
          <span className="badge badge-red">SINAN — {data.kpi_resumo?.sinan?.total?.toLocaleString('pt-BR')} notificações</span>
        </div>
      </header>

      {/* ─── KPIs ───────────────────────────────────────────── */}
      <KpiCards data={data.kpi_resumo} />

      {/* ─── Cruzamento Geográfico ──────────────────────────── */}
      <div className="section-title">
        <span>Cruzamento Geográfico</span>
        <span className="section-line" />
      </div>
      <div className="charts-grid single">
        <GeoChart data={data.geo_uf_cruzado} />
      </div>

      {/* ─── Cultura do Silêncio ────────────────────────────── */}
      <div className="section-title">
        <span>Índice da Cultura do Silêncio</span>
        <span className="section-line" />
      </div>
      <div className="charts-grid single">
        <CulturaDoSilencioChart data={data.geo_uf_cruzado} />
      </div>

      {/* ─── Cruzamento Temporal + Demográfico ──────────────── */}
      <div className="section-title">
        <span>Cruzamento Temporal &amp; Demográfico</span>
        <span className="section-line" />
      </div>
      <div className="charts-grid">
        <TemporalChart data={data.temporal_mensal_2024} />
        <FaixaEtariaChart data={data.faixa_etaria_cruzado} />
      </div>

      {/* ─── Tipo de Violência + Local ──────────────────────── */}
      <div className="section-title">
        <span>Tipologia &amp; Local de Ocorrência</span>
        <span className="section-line" />
      </div>
      <div className="charts-grid">
        <TipoViolenciaChart data={data.tipo_violencia_cruzado} />
        <LocalChart data={data.local_ocorrencia_cruzado} />
      </div>

      {/* ─── Perfis Solo Disque 100 ─────────────────────────── */}
      <div className="section-title">
        <span>Perfil da Vítima — Exclusivo Disque 100</span>
        <span className="section-line" />
      </div>
      <div className="charts-grid">
        <PerfilCharts
          raca={data.perfil_raca}
          escolaridade={data.perfil_escolaridade}
          agressor={data.perfil_agressor}
          municipios={data.top_municipios}
          suspeitoPreso={data.perfil_suspeito_preso}
        />
      </div>

      {/* ─── Heatmap ────────────────────────────────────────── */}
      <div className="section-title">
        <span>Mapa de Calor — Estado × Mês</span>
        <span className="section-line" />
      </div>
      <div className="charts-grid single">
        <HeatmapChart data={data.heatmap_uf_mes} />
      </div>

      {/* ─── Metodologia & Fontes ───────────────────────────── */}
      <div className="section-title">
        <span>Metodologia &amp; Fontes Oficiais</span>
        <span className="section-line" />
      </div>
      <section className="metodologia">
        <div className="metodologia-intro">
          <p>
            Este painel analítico foi construído a partir de <strong>{(data.kpi_resumo?.total_registros || 0).toLocaleString('pt-BR')} registros oficiais</strong> do Governo Federal brasileiro, 
            processados por um pipeline de Big Data (ETL). Todos os dados são públicos, auditáveis e provenientes de fontes governamentais legítimas. 
            Nenhum dado foi inventado, estimado ou extrapolado — cada número reflete um registro real preenchido por um servidor público.
          </p>
        </div>

        <div className="metodologia-grid">
          <div className="metodologia-card">
            <div className="metodologia-icon"><Hospital size={28} /></div>
            <h4>SINAN — Notificações Hospitalares</h4>
            <table className="metodologia-table">
              <tbody>
                <tr><td>Órgão</td><td>Ministério da Saúde (DATASUS)</td></tr>
                <tr><td>Sistema</td><td>SINAN — Sistema de Informação de Agravos de Notificação</td></tr>
                <tr><td>O que registra</td><td>Fichas de Notificação Compulsória preenchidas por profissionais de saúde quando uma mulher dá entrada com lesões de violência</td></tr>
                <tr><td>Recorte temporal</td><td>2024 (filtrado de uma base que cobre 2022–2024)</td></tr>
                <tr><td>Volume processado</td><td><strong>{(data.kpi_resumo?.sinan?.total || 0).toLocaleString('pt-BR')}</strong> notificações</td></tr>
                <tr><td>Extração</td><td>Conexão direta FTP (<code>ftp.datasus.gov.br</code>) + descompactação de arquivos .dbc (formato proprietário do SUS) via biblioteca C</td></tr>
                <tr><td>Filtro aplicado</td><td>Vítimas do sexo feminino, ano de ocorrência 2024</td></tr>
              </tbody>
            </table>
          </div>

          <div className="metodologia-card">
            <div className="metodologia-icon"><Phone size={28} /></div>
            <h4>Disque 100 / Ligue 180 — Denúncias</h4>
            <table className="metodologia-table">
              <tbody>
                <tr><td>Órgão</td><td>Min. dos Direitos Humanos e da Cidadania (ONDH)</td></tr>
                <tr><td>Sistema</td><td>Ouvidoria Nacional de Direitos Humanos</td></tr>
                <tr><td>O que registra</td><td>Denúncias telefônicas de violência — ameaças, agressões, cárcere privado, pedidos de socorro</td></tr>
                <tr><td>Recorte temporal</td><td>2024 (1º e 2º semestres unificados)</td></tr>
                <tr><td>Volume processado</td><td><strong>{(data.kpi_resumo?.disque100?.total || 0).toLocaleString('pt-BR')}</strong> denúncias</td></tr>
                <tr><td>Extração</td><td>Portal de Dados Abertos do Governo Federal (CSV público)</td></tr>
                <tr><td>Filtro aplicado</td><td>Vítimas do sexo feminino, redução de 64 para 12 colunas analíticas + correção de encoding</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="metodologia-nota">
          <strong>Nota sobre o cruzamento:</strong> As duas bases são anonimizadas (sem CPF, nome ou RG). 
          Portanto, não é possível vincular uma denúncia a uma internação específica. 
          O cruzamento foi feito por <em>agregação dimensional</em> — agrupando os dados por Estado, Mês, Faixa Etária e Tipo de Violência 
          para comparar padrões entre as fontes, não indivíduos.
        </div>
      </section>

      {/* ─── Footer ─────────────────────────────────────────── */}
      <footer className="dashboard-footer">
        <div>Fontes oficiais: SINAN/DATASUS (Ministério da Saúde) | Disque 100/Ligue 180 — ONDH (Ministério dos Direitos Humanos e da Cidadania) — Ano base: 2024</div>
        <div style={{ marginTop: 8 }}>
          Desenvolvido por <strong>Michael Coutinho</strong>
          {' · '}
          <a href="https://github.com/Couti20" target="_blank" rel="noopener noreferrer" style={{ color: '#4fc3f7' }}>GitHub</a>
          {' · '}
          <a href="https://www.linkedin.com/in/michael-coutinho-28516424a/" target="_blank" rel="noopener noreferrer" style={{ color: '#4fc3f7' }}>LinkedIn</a>
        </div>
      </footer>
    </div>
  );
}
