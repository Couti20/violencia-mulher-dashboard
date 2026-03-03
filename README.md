<p align="center">
  <img src="https://img.shields.io/badge/Registros_Processados-4.774.243-ef5350?style=for-the-badge" alt="Registros" />
  <img src="https://img.shields.io/badge/Fontes-SINAN_%7C_Disque_100_%7C_FBSP-4fc3f7?style=for-the-badge" alt="Fontes" />
  <img src="https://img.shields.io/badge/Ano_Base-2024-ab47bc?style=for-the-badge" alt="Ano" />
</p>

# Violência contra a Mulher no Brasil — Dashboard Analítico 2024

> **4,7 milhões de registros oficiais.** Cada número neste painel representa uma mulher real que foi agredida, ameaçada ou assassinada — e que foi corajosa o suficiente para gerar um registro, ou teve a sorte de ser atendida por um profissional de saúde que o fez. As que não aparecem nos dados são ainda mais numerosas.

---

## O Problema

No Brasil, **a cada 7 minutos** uma mulher é vítima de violência física, sexual ou psicológica registrada pelo sistema de saúde. Em 2024:

- **424.967** notificações hospitalares de violência contra mulheres (SINAN/DATASUS)
- **4.349.276** denúncias telefônicas ao Disque 100 / Ligue 180 (ONDH)
- **1.475** feminicídios consumados — uma mulher assassinada a cada 6 horas
- **63,6%** das vítimas de feminicídio eram mulheres negras
- **60,7%** foram mortas pelo companheiro ou ex-companheiro
- **48,4%** por arma branca — dentro da própria casa (64,3%)

Esses números são **subnotificados**. A realidade é pior.

---

## O Projeto

Dashboard analítico de **Big Data** que cruza três bases oficiais do Governo Federal brasileiro, transformando dados brutos em visualizações interativas que revelam padrões de violência contra a mulher.

**Objetivo:** Tornar os dados públicos acessíveis, compreensíveis e impactantes para gestores públicos, pesquisadores, organizações de defesa dos direitos da mulher e a sociedade civil.

### Fontes de Dados

| Fonte | Órgão | O que registra | Volume |
|-------|-------|----------------|--------|
| **SINAN** | Ministério da Saúde (DATASUS) | Notificações compulsórias de violência preenchidas por profissionais de saúde | 424.967 registros |
| **Disque 100 / Ligue 180** | Min. Direitos Humanos (ONDH) | Denúncias telefônicas de violência | 4.349.276 registros |
| **Anuário FBSP 2025** | Fórum Brasileiro de Segurança Pública | Feminicídios registrados pelas polícias de todos os 27 estados | 1.475 consumados |

### Extração dos Dados

- **SINAN:** Conexão direta via FTP (`ftp.datasus.gov.br`), descompactação de arquivos `.dbc` (formato proprietário do SUS) com biblioteca C, conversão para CSV analítico
- **Disque 100:** Portal de Dados Abertos do Governo Federal (CSV público), redução de 64 para 12 colunas analíticas + correção de encoding
- **FBSP:** Extração estruturada dos painéis do Anuário Brasileiro de Segurança Pública 2025

---

## Funcionalidades

### Página 1 — Dashboard Geral (SINAN × Disque 100)
- **KPIs executivos** com indicadores de ambas as fontes
- **Cruzamento geográfico** por UF — comparação entre registros hospitalares e denúncias
- **Índice da Cultura do Silêncio** — razão entre denúncias e notificações hospitalares por estado, revelando onde a violência é mais subnotificada
- **Análise temporal** mês a mês (2024)
- **Perfil demográfico** — faixa etária cruzada entre as duas fontes
- **Tipologia da violência** — física, sexual, psicológica, negligência
- **Local de ocorrência** — distribuição por ambiente
- **Perfil da vítima** (exclusivo Disque 100) — raça/cor, escolaridade, relação com agressor, suspeito preso
- **Mapa de calor** Estado × Mês — concentração espaço-temporal
- **Metodologia completa** com fontes, filtros aplicados e notas técnicas

### Página 2 — Feminicídio (FBSP)
- **Consumados vs Tentativas** por UF com evolução 2023→2024
- **Perfil racial** das vítimas (gráfico de pizza + legenda colorida com quantidades)
- **Faixa etária** comparada com MVI (Mortes Violentas Intencionais) de mulheres
- **Local de ocorrência** — onde o feminicídio acontece
- **Meio utilizado** — arma branca, arma de fogo, agressão
- **Relação vítima-autor** — companheiro, ex, familiar, desconhecido
- **Sexo do autor** — 97% dos autores são homens
- **Seção de metodologia** com explicações sobre subnotificação e confiabilidade dos dados

---

## Arquitetura

```
dados_violencia_mulher/
│
├── dataset_sinan_violencia_mulher_22_24_analitico.csv   ← Dados brutos SINAN
├── dataset_disque100_mulher_2024_perfeito.csv           ← Dados brutos Disque 100
│
├── gerar_datamarts.py              ← ETL principal: SINAN + Disque 100 → 14 data marts
├── gerar_fbsp.py                   ← ETL: Anuário FBSP → feminicídio por UF
├── gerar_feminicidio_geral.py      ← ETL: consumados + tentativas + dados por UF
├── gerar_perfil_feminicidio.py     ← ETL: perfil das vítimas (raça, idade, local, meio, autor)
├── fix_datamarts.py                ← Correções e ajustes nos data marts
│
├── datamarts/                      ← JSONs intermediários (data marts)
│   ├── limpo_autor.json            ← Painel 07 FBSP (dados brutos estruturados)
│   ├── kpi_resumo.json
│   ├── geo_uf_cruzado.json
│   ├── heatmap_uf_mes.json
│   └── ... (21 arquivos)
│
└── dashboard/                      ← Frontend React
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── public/data/                ← JSONs consumidos pelo dashboard (14 arquivos)
    └── src/
        ├── App.jsx                 ← App principal com lazy loading e code splitting
        ├── FeminicidioUnifiedPage.jsx
        ├── utils.js                ← Formatação numérica (pt-BR)
        ├── index.css               ← Tema escuro, responsivo
        └── components/
            ├── KpiCards.jsx
            ├── GeoChart.jsx
            ├── TemporalChart.jsx
            ├── FaixaEtariaChart.jsx
            ├── TipoViolenciaChart.jsx
            ├── LocalChart.jsx
            ├── PerfilCharts.jsx
            ├── HeatmapChart.jsx
            ├── CulturaDoSilencioChart.jsx
            ├── FeminicidioUnifiedCharts.jsx
            └── CustomTooltip.jsx
```

### Pipeline ETL

```
CSV/DBC brutos  →  Scripts Python (ETL)  →  Data Marts (JSON)  →  Dashboard React
   ~5 GB              pandas-free              ~2 MB                Recharts
                      stdlib only                                   Vite + React 19
```

Os scripts ETL foram escritos **sem pandas** — usam apenas a biblioteca padrão do Python (`csv`, `json`, `collections`), processando milhões de linhas com dicionários de harmonização que normalizam as diferenças entre as duas bases (faixas etárias, locais, tipos de violência).

---

## Stack Técnica

| Camada | Tecnologia | Versão |
|--------|-----------|--------|
| ETL | Python (stdlib) | 3.12+ |
| Frontend | React | 19.2 |
| Build | Vite | 7.3 |
| Gráficos | Recharts | 3.7 |
| Ícones | Lucide React | 0.575 |
| Estilização | CSS puro (variáveis CSS) | — |

### Decisões Técnicas

- **Sem pandas no ETL** — Processamento com `csv.DictReader` e `collections.defaultdict` para manter o projeto leve e auditável
- **Sem React Router** — Navegação por `useState` (apenas 2 páginas, sem necessidade de roteamento)
- **Lazy loading por página** — Cada página carrega apenas seus JSONs; dados ficam em cache para navegação instantânea na volta
- **Code splitting** — `React.lazy()` + `Suspense` para carregar componentes sob demanda
- **Dark theme** — Variáveis CSS com alta legibilidade para projeção em tela
- **Responsivo** — Breakpoints em 1024px, 768px e 480px

---

## Como Executar

### Pré-requisitos
- Node.js 18+
- Python 3.10+ (apenas para re-gerar os data marts)

### Instalação

```bash
# Clonar o repositório
git clone https://github.com/Couti20/dados_violencia_mulher.git
cd dados_violencia_mulher

# Instalar dependências do dashboard
cd dashboard
npm install

# Iniciar o servidor de desenvolvimento
npm run dev
```

O dashboard estará disponível em `http://localhost:5173`.

### Re-gerar os Data Marts (opcional)

Se quiser reprocessar os dados a partir dos CSVs brutos:

```bash
# Na raiz do projeto
python gerar_datamarts.py
python gerar_fbsp.py
python gerar_feminicidio_geral.py
python gerar_perfil_feminicidio.py
```

### Build de Produção

```bash
cd dashboard
npm run build
npm run preview
```

---

## Nota Metodológica

### Cruzamento de dados

As bases SINAN e Disque 100 são **anonimizadas** — não possuem CPF, nome ou RG. Portanto, **não é possível vincular uma denúncia a uma internação específica**. O cruzamento foi feito por **agregação dimensional**: agrupando os dados por Estado, Mês, Faixa Etária e Tipo de Violência para comparar **padrões** entre as fontes, não indivíduos.

### Subnotificação

Os números apresentados representam apenas os casos que chegaram ao conhecimento do Estado. Estudos do IPEA estimam que **apenas 10% dos casos de violência doméstica resultam em registro formal**. A "Cultura do Silêncio" varia enormemente entre estados — o dashboard inclui um índice específico para essa análise.

### Confiabilidade

- **Todos os dados são públicos**, auditáveis e provenientes de fontes governamentais legítimas
- **Nenhum dado foi inventado, estimado ou extrapolado** — cada número reflete um registro real preenchido por um servidor público
- Os scripts ETL estão disponíveis neste repositório para reprodutibilidade completa

---

## Impacto Social

Este projeto existe porque **dados salvam vidas**. Quando transformamos planilhas em visualizações claras:

- **Gestores públicos** podem identificar onde concentrar recursos (quais estados, quais meses, quais perfis)
- **Pesquisadores** ganham acesso rápido a cruzamentos que levariam semanas para produzir manualmente
- **ONGs e movimentos sociais** têm evidências concretas para embasar campanhas e cobranças
- **A sociedade** enxerga a dimensão real de um problema que muitas vezes é invisibilizado

> *"O que não é medido não pode ser melhorado."*
> — Mas antes de melhorar, precisamos **enxergar**. Este dashboard é uma tentativa de tornar o invisível, visível.

---

## Licença

Este projeto é de uso livre para fins acadêmicos, jornalísticos e de políticas públicas. Os dados são do Governo Federal brasileiro e são públicos por lei (LAI — Lei de Acesso à Informação, Lei nº 12.527/2011).

---

## Autor

**Michael Coutinho**

- GitHub: [@Couti20](https://github.com/Couti20)
- LinkedIn: [Michael Coutinho](https://www.linkedin.com/in/michael-coutinho-28516424a/)

---

<p align="center">
  <strong>Se este projeto te impactou, dê uma ⭐ e compartilhe.</strong><br/>
  <em>Cada visualização é uma mulher que merece ser vista.</em>
</p>
