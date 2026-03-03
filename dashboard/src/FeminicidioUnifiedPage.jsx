import FeminicidioUnifiedCharts from './components/FeminicidioUnifiedCharts';

export default function FeminicidioUnifiedPage({ data }) {
  const geral = data.feminicidio_geral;
  const perfil = data.perfil_feminicidio;

  return (
    <div className="dashboard">
      {/* ─── Header ─────────────────────────────────────────── */}
      <header className="dashboard-header fem-header">
        <h1>Feminicídio no Brasil — Dados de 2024</h1>
        <p>
          Painel analítico com dados oficiais do <strong>Anuário Brasileiro de Segurança Pública 2025</strong> (FBSP),
          ano de referência <strong>2024</strong>. Feminicídios registrados pelas polícias de todos os 27 estados,
          incluindo consumados, tentativas, perfil das vítimas e dinâmica do crime.
        </p>
        <div className="badge-row">
          <span className="badge badge-purple">FBSP — Anuário 2025 (dados 2024)</span>
          <span className="badge" style={{
            background: 'rgba(239, 83, 80, 0.15)',
            color: '#ef5350',
            border: '1px solid rgba(239, 83, 80, 0.3)',
          }}>
            {geral?.resumo?.consumado_2024?.toLocaleString('pt-BR')} consumados
          </span>
          <span className="badge" style={{
            background: 'rgba(255, 167, 38, 0.15)',
            color: '#ffa726',
            border: '1px solid rgba(255, 167, 38, 0.3)',
          }}>
            {geral?.resumo?.tentativa_2024?.toLocaleString('pt-BR')} tentativas
          </span>
          <span className="badge" style={{
            background: 'rgba(224, 64, 251, 0.15)',
            color: '#e040fb',
            border: '1px solid rgba(224, 64, 251, 0.3)',
          }}>
            {geral?.resumo?.total_2024?.toLocaleString('pt-BR')} vítimas total
          </span>
        </div>
      </header>

      {/* ─── Conteúdo ───────────────────────────────────────── */}
      <FeminicidioUnifiedCharts geral={geral} perfil={perfil} />

      {/* ─── Metodologia ────────────────────────────────────── */}
      <div className="section-title">
        <span>Sobre os Dados e Confiabilidade</span>
        <span className="section-line" />
      </div>
      <section className="metodologia">
        <div className="metodologia-intro">
          <p>
            Os dados apresentados neste painel foram extraídos do <strong>Anuário Brasileiro de Segurança Pública 2025</strong>,
            publicado pelo <strong>Fórum Brasileiro de Segurança Pública (FBSP)</strong> — a fonte técnica mais
            rigorosa e respeitada do país sobre criminalidade. Os registros são compilados a partir das
            <strong> Secretarias Estaduais de Segurança Pública</strong> e <strong>Polícias Civis</strong> de
            todas as 27 Unidades da Federação, com ano de referência <strong>2024</strong>.
          </p>
        </div>

        <div className="metodologia-grid">
          <div className="metodologia-card">
            <h4>O que são esses números?</h4>
            <table className="metodologia-table">
              <tbody>
                <tr><td>Feminicídio</td><td>Homicídio doloso de mulher por razões de gênero, tipificado pela <strong>Lei 13.104/2015</strong> (atualizada pela Lei 14.994/2024) — apenas os casos registrados pelas polícias sob essa classificação</td></tr>
                <tr><td>Consumado</td><td>A vítima foi a óbito</td></tr>
                <tr><td>Tentativa</td><td>A vítima sobreviveu à agressão</td></tr>
                <tr><td>MVI</td><td>Mortes Violentas Intencionais — inclui homicídio doloso, latrocínio, lesão corporal seguida de morte e mortes por intervenção policial</td></tr>
              </tbody>
            </table>
          </div>
          <div className="metodologia-card">
            <h4>Sobre a subnotificação</h4>
            <table className="metodologia-table">
              <tbody>
                <tr><td>Classificação</td><td>Muitos crimes que são feminicídios na prática acabam registrados apenas como "homicídio doloso comum" por falta de investigação ou interpretação do delegado</td></tr>
                <tr><td>Variação entre UFs</td><td>Estados com delegacias especializadas registram mais feminicídios — isso não significa maior violência, mas sim melhor notificação</td></tr>
                <tr><td>Número real</td><td>O total de feminicídios tende a ser <strong>subestimado</strong>. Os dados refletem o que o sistema de segurança pública conseguiu identificar e classificar</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="metodologia-nota">
          <strong>Como usar esses dados:</strong> Ao citar, recomenda-se dizer "feminicídios <em>registrados pelas polícias</em>",
          reconhecendo que o número real pode ser maior. Se o número de feminicídios em um estado cai mas o de
          homicídios de mulheres sobe, pode haver problema de classificação, não melhora real. O FBSP é a autoridade
          no tema — usar seus dados demonstra rigor técnico. Complementarmente, o <em>Atlas da Violência</em> (FBSP/IPEA)
          utiliza dados do Ministério da Saúde (SIM) e técnicas de machine learning para estimar homicídios "ocultos"
          sob classificações genéricas.
        </div>

        <div className="metodologia-nota" style={{ marginTop: '12px' }}>
          <strong>Notas técnicas:</strong> Espírito Santo e Pernambuco apresentam lacunas em algumas tabelas.
          Dados de perfil (raça/cor, faixa etária, local, meio, relação vítima-autor) são percentuais
          nacionais do Brasil em 2024. Taxas por 100 mil baseadas em projeções populacionais do IBGE.
        </div>
      </section>

      {/* ─── Footer ─────────────────────────────────────────── */}
      <footer className="dashboard-footer">
        <div>Fonte: Fórum Brasileiro de Segurança Pública — Anuário 2025 — Dados: 2023–2024</div>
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
