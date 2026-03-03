"""
ETL — Transforma os 4 JSONs do FBSP (Anuário 2025, dados 2023-2024)
em um Data Mart limpo para o dashboard React.

Arquivos de entrada (em datamarts/):
  - dashboard_2024_uf.json      → Feminicídios totais por UF em 2024
  - dashboard_2024_autor.json   → Violência por faixa etária (tabela A)
  - dashboard_2024_idade.json   → Violência por faixa etária (tabela B)
  - dashboard_2024_raca.json    → Violência por faixa etária (tabela C)

Saída: fbsp_feminicidio.json  (em datamarts/ e dashboard/public/data/)
"""

import json, os, re

DATAMARTS = 'datamarts'
PUBLIC = os.path.join('dashboard', 'public', 'data')

UFS_VALIDAS = {
    'Acre', 'Alagoas', 'Amapá', 'Amazonas', 'Bahia', 'Ceará',
    'Distrito Federal', 'Espírito Santo', 'Goiás', 'Maranhão',
    'Mato Grosso', 'Mato Grosso do Sul', 'Minas Gerais', 'Pará',
    'Paraíba', 'Paraná', 'Pernambuco', 'Piauí', 'Rio de Janeiro',
    'Rio Grande do Norte', 'Rio Grande do Sul', 'Rondônia',
    'Roraima', 'Santa Catarina', 'São Paulo', 'Sergipe', 'Tocantins',
}

SIGLA = {
    'Acre':'AC','Alagoas':'AL','Amapá':'AP','Amazonas':'AM','Bahia':'BA',
    'Ceará':'CE','Distrito Federal':'DF','Espírito Santo':'ES','Goiás':'GO',
    'Maranhão':'MA','Mato Grosso':'MT','Mato Grosso do Sul':'MS',
    'Minas Gerais':'MG','Pará':'PA','Paraíba':'PB','Paraná':'PR',
    'Pernambuco':'PE','Piauí':'PI','Rio de Janeiro':'RJ',
    'Rio Grande do Norte':'RN','Rio Grande do Sul':'RS','Rondônia':'RO',
    'Roraima':'RR','Santa Catarina':'SC','São Paulo':'SP','Sergipe':'SE',
    'Tocantins':'TO',
}

REGIOES = {
    'AC':'Norte','AL':'Nordeste','AP':'Norte','AM':'Norte','BA':'Nordeste',
    'CE':'Nordeste','DF':'Centro-Oeste','ES':'Sudeste','GO':'Centro-Oeste',
    'MA':'Nordeste','MT':'Centro-Oeste','MS':'Centro-Oeste','MG':'Sudeste',
    'PA':'Norte','PB':'Nordeste','PR':'Sul','PE':'Nordeste','PI':'Nordeste',
    'RJ':'Sudeste','RN':'Nordeste','RS':'Sul','RO':'Norte','RR':'Norte',
    'SC':'Sul','SP':'Sudeste','SE':'Nordeste','TO':'Norte',
}


# ── helpers ──────────────────────────────────────────────────
def sn(v):
    """Safe float — trata '-', '...', None → 0."""
    if v is None or v == '-' or v == '...' or str(v).strip() in ('-', '...', ''):
        return 0.0
    try:
        return float(v)
    except (TypeError, ValueError):
        return 0.0

def si(v):
    return int(sn(v))

def normalizar_uf(nome):
    """Remove anotações como (3) do nome do estado."""
    if not nome:
        return nome
    return re.sub(r'\s*\(\d+\)\s*$', '', str(nome)).strip()

def find_key(row_list):
    """Encontra a chave principal (nome da primeira coluna) dinamicamente."""
    for k in row_list[0]:
        if 'Federa' in str(k):
            return k
    raise ValueError('Chave "Federação" não encontrada no JSON')


# ═══════════════════════════════════════════════════════════════
# 1) UF — Feminicídios totais por UF (já limpo!)
# ═══════════════════════════════════════════════════════════════
with open(os.path.join(DATAMARTS, 'dashboard_2024_uf.json'), 'r', encoding='utf-8') as f:
    uf_raw = json.load(f)

feminicidio_uf = []
total_feminicidios = 0
for row in uf_raw:
    nome = normalizar_uf(row.get('UF', ''))
    if nome not in UFS_VALIDAS:
        continue
    total = si(row.get('Total_Feminicidios', 0))
    total_feminicidios += total
    sig = SIGLA[nome]
    feminicidio_uf.append({
        'uf': sig,
        'uf_nome': nome,
        'regiao': REGIOES[sig],
        'total': total,
    })

feminicidio_uf.sort(key=lambda x: x['total'], reverse=True)
print(f'[UF] Total feminicídios 2024: {total_feminicidios}')
print(f'[UF] {len(feminicidio_uf)} UFs processadas')


# ═══════════════════════════════════════════════════════════════
# Função genérica para processar tabelas com faixas etárias
#
# Layout de colunas (por grupo de 5):
#   col   = abs 2023
#   col+1 = abs 2024
#   col+2 = taxa 2023
#   col+3 = taxa 2024
#   col+4 = variação %
#
# Offsets dos grupos:
#   0-4 anos   → cols  1-5
#   5-9 anos   → cols  6-10
#   10-13 anos → cols 11-15
#   14-17 anos → cols 16-20
#   18-19 anos → cols 21-25
#   Total 0-17 → cols 26-30
# ═══════════════════════════════════════════════════════════════
FAIXAS = [
    ('0-4 anos',    1),
    ('5-9 anos',    6),
    ('10-13 anos', 11),
    ('14-17 anos', 16),
    ('18-19 anos', 21),
]
TOTAL_COL = 26


def processar_tabela_faixa(filepath):
    """Processa uma tabela FBSP com faixas etárias → (brasil_dict, ufs_list)."""
    with open(filepath, 'r', encoding='utf-8') as f:
        raw = json.load(f)

    KEY = find_key(raw)
    brasil = None
    ufs = []

    for row in raw:
        nome_raw = row.get(KEY)
        if not nome_raw:
            continue
        nome = normalizar_uf(nome_raw)
        if nome not in UFS_VALIDAS and nome != 'Brasil':
            continue

        # Faixas etárias
        faixas = []
        for label, c in FAIXAS:
            faixas.append({
                'faixa':      label,
                'total_2023': si(row.get(f'Unnamed: {c}',   0)),
                'total_2024': si(row.get(f'Unnamed: {c+1}', 0)),
                'taxa_2024':  round(sn(row.get(f'Unnamed: {c+3}', 0)), 2),
            })

        # Total 0-17
        c = TOTAL_COL
        total_2023 = si(row.get(f'Unnamed: {c}',   0))
        total_2024 = si(row.get(f'Unnamed: {c+1}', 0))
        taxa_2024  = round(sn(row.get(f'Unnamed: {c+3}', 0)), 2)
        var_pct    = round(sn(row.get(f'Unnamed: {c+4}', 0)), 1)

        if nome == 'Brasil':
            brasil = {
                'total_2023':   total_2023,
                'total_2024':   total_2024,
                'taxa_2024':    taxa_2024,
                'variacao_pct': var_pct,
                'faixas':       faixas,
            }
        else:
            sig = SIGLA[nome]
            ufs.append({
                'uf':           sig,
                'uf_nome':      nome,
                'regiao':       REGIOES[sig],
                'total_2023':   total_2023,
                'total_2024':   total_2024,
                'taxa_2024':    taxa_2024,
                'variacao_pct': var_pct,
            })

    ufs.sort(key=lambda x: x['total_2024'], reverse=True)
    return brasil, ufs


# ═══════════════════════════════════════════════════════════════
# 2) AUTOR — Tabela A (crianças/adolescentes)
# ═══════════════════════════════════════════════════════════════
autor_br, autor_ufs = processar_tabela_faixa(
    os.path.join(DATAMARTS, 'dashboard_2024_autor.json'))
print(f'[AUTOR] Total 0-17 → 2023: {autor_br["total_2023"]:,}  2024: {autor_br["total_2024"]:,}  ({autor_br["variacao_pct"]:+.1f}%)')


# ═══════════════════════════════════════════════════════════════
# 3) IDADE — Tabela B (crianças/adolescentes)
# ═══════════════════════════════════════════════════════════════
idade_br, idade_ufs = processar_tabela_faixa(
    os.path.join(DATAMARTS, 'dashboard_2024_idade.json'))
print(f'[IDADE] Total 0-17 → 2023: {idade_br["total_2023"]:,}  2024: {idade_br["total_2024"]:,}  ({idade_br["variacao_pct"]:+.1f}%)')


# ═══════════════════════════════════════════════════════════════
# 4) RAÇA — Tabela C (crianças/adolescentes – estupro)
# ═══════════════════════════════════════════════════════════════
raca_br, raca_ufs = processar_tabela_faixa(
    os.path.join(DATAMARTS, 'dashboard_2024_raca.json'))
print(f'[RAÇA]  Total 0-17 → 2023: {raca_br["total_2023"]:,}  2024: {raca_br["total_2024"]:,}  ({raca_br["variacao_pct"]:+.1f}%)')


# ═══════════════════════════════════════════════════════════════
# 5) Montar JSON limpo
# ═══════════════════════════════════════════════════════════════
output = {
    'fonte': 'Fórum Brasileiro de Segurança Pública — Anuário Brasileiro de Segurança Pública 2025',
    'ano_referencia': '2023-2024',

    # ── feminicídio total (todas as idades) ──
    'feminicidio_total': {
        'total_2024': total_feminicidios,
        'por_uf': feminicidio_uf,
    },

    # ── 3 indicadores crianças/adolescentes 0-17 ──
    'tabela_a': {
        'label': 'Feminicídio de Crianças e Adolescentes (0-17 anos)',
        'brasil': autor_br,
        'por_uf': autor_ufs,
    },
    'tabela_b': {
        'label': 'Mortes Violentas Intencionais — Crianças e Adolescentes (0-17 anos)',
        'brasil': idade_br,
        'por_uf': idade_ufs,
    },
    'tabela_c': {
        'label': 'Estupro e Estupro de Vulnerável — Crianças e Adolescentes (0-17 anos)',
        'brasil': raca_br,
        'por_uf': raca_ufs,
    },
}

# ── Salvar ──
for path in [DATAMARTS, PUBLIC]:
    os.makedirs(path, exist_ok=True)
    out_path = os.path.join(path, 'fbsp_feminicidio.json')
    with open(out_path, 'w', encoding='utf-8') as f:
        json.dump(output, f, ensure_ascii=False, indent=2)
    print(f'✓ Salvo: {out_path}')

print(f'\n══════════════ RESUMO ══════════════')
print(f'Feminicídios totais 2024 (todas as idades): {total_feminicidios:,}')
print(f'Tab A — Feminicídio crianças 0-17 (2024):   {autor_br["total_2024"]:,}')
print(f'Tab B — MVI crianças 0-17 (2024):            {idade_br["total_2024"]:,}')
print(f'Tab C — Estupro crianças 0-17 (2024):        {raca_br["total_2024"]:,}')
