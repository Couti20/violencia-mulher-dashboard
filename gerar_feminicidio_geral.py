"""
ETL — Feminicídio Geral (Consumado + Tentativa + Estupro por idade)
Processa os JSONs brutos do FBSP/Kaggle e gera feminicidio_geral.json
para o dashboard React.

Arquivos de entrada (datamarts/):
  - dados_exatos_consumado.json  → feminicídio consumado por UF (limpo)
  - dados_exatos_tentativas.json → tentativas de feminicídio + homicídio por UF (tabela FBSP)
  - dados_exatos_idade.json      → estupro de crianças/adolescentes por faixa etária e UF

Saída: dashboard/public/data/feminicidio_geral.json
"""

import json
import os

DATAMARTS = os.path.join(os.path.dirname(__file__), 'datamarts')
OUTPUT    = os.path.join(os.path.dirname(__file__), 'dashboard', 'public', 'data', 'feminicidio_geral.json')

SIGLAS = {
    'Acre': 'AC', 'Alagoas': 'AL', 'Amapá': 'AP', 'Amazonas': 'AM',
    'Bahia': 'BA', 'Ceará': 'CE', 'Distrito Federal': 'DF',
    'Espírito Santo': 'ES', 'Goiás': 'GO', 'Maranhão': 'MA',
    'Mato Grosso': 'MT', 'Mato Grosso do Sul': 'MS', 'Minas Gerais': 'MG',
    'Pará': 'PA', 'Paraíba': 'PB', 'Paraná': 'PR', 'Pernambuco': 'PE',
    'Piauí': 'PI', 'Rio de Janeiro': 'RJ', 'Rio Grande do Norte': 'RN',
    'Rio Grande do Sul': 'RS', 'Rondônia': 'RO', 'Roraima': 'RR',
    'Santa Catarina': 'SC', 'São Paulo': 'SP', 'Sergipe': 'SE',
    'Tocantins': 'TO',
}

def load(name):
    with open(os.path.join(DATAMARTS, name), encoding='utf-8') as f:
        return json.load(f)


def safe_int(v):
    """Converte para int; retorna 0 para '-', '...', None, etc."""
    if v is None or v == '-' or v == '...' or v == '':
        return 0
    try:
        return int(float(v))
    except (ValueError, TypeError):
        return 0


def safe_float(v):
    if v is None or v == '-' or v == '...' or v == '':
        return None
    try:
        return round(float(v), 2)
    except (ValueError, TypeError):
        return None


# ─── 1. Consumado por UF ───────────────────────────────────
def parse_consumado():
    raw = load('dados_exatos_consumado.json')
    por_uf = []
    total = 0
    for r in raw:
        uf_nome = r['UF']
        valor = r['Feminicidios_Consumados_2024']
        sigla = SIGLAS.get(uf_nome, uf_nome[:2].upper())
        por_uf.append({
            'uf': sigla,
            'uf_nome': uf_nome,
            'consumado_2024': valor,
        })
        total += valor
    por_uf.sort(key=lambda x: x['consumado_2024'], reverse=True)
    return por_uf, total


# ─── 2. Tentativas por UF ──────────────────────────────────
def parse_tentativas():
    raw = load('dados_exatos_tentativas.json')
    # Rows 0-2 are headers. Data rows start at index 3.
    # Index 3 = Brasil, 4-30 = UFs, 31+ = footnotes
    brasil = raw[3]
    ufs_raw = raw[4:31]  # 27 UFs

    brasil_data = {
        'tent_hom_2023': safe_int(brasil.get('Tentativas de homicídio (incluindo tentativas de feminicídio)')),
        'tent_hom_2024': safe_int(brasil.get('Unnamed: 2')),
        'tent_fem_2023': safe_int(brasil.get('Tentativas de feminicídio')),
        'tent_fem_2024': safe_int(brasil.get('Unnamed: 7')),
        'taxa_tent_fem_2023': safe_float(brasil.get('Unnamed: 8')),
        'taxa_tent_fem_2024': safe_float(brasil.get('Unnamed: 9')),
        'variacao_tent_fem': safe_float(brasil.get('Unnamed: 10')),
        'proporcao_2023': safe_float(brasil.get('Proporção de tentativas de feminicídios em relação às tentativas de homicídios de mulheres')),
        'proporcao_2024': safe_float(brasil.get('Unnamed: 12')),
    }

    por_uf = []
    for r in ufs_raw:
        uf_nome = r.get('Brasil e Unidades da Federação', '')
        if not uf_nome or uf_nome.startswith('Fonte') or uf_nome.startswith('('):
            continue
        sigla = SIGLAS.get(uf_nome, uf_nome[:2].upper())
        por_uf.append({
            'uf': sigla,
            'uf_nome': uf_nome,
            'tent_fem_2023': safe_int(r.get('Tentativas de feminicídio')),
            'tent_fem_2024': safe_int(r.get('Unnamed: 7')),
            'taxa_2024': safe_float(r.get('Unnamed: 9')),
            'variacao': safe_float(r.get('Unnamed: 10')),
            'tent_hom_2023': safe_int(r.get('Tentativas de homicídio (incluindo tentativas de feminicídio)')),
            'tent_hom_2024': safe_int(r.get('Unnamed: 2')),
            'proporcao_2024': safe_float(r.get('Unnamed: 12')),
        })
    por_uf.sort(key=lambda x: x['tent_fem_2024'], reverse=True)
    return por_uf, brasil_data


# ─── 3. Estupro por faixa etária e UF ──────────────────────
def parse_estupro_idade():
    """
    dados_exatos_idade.json = estupro de crianças/adolescentes por faixa etária.
    Linhas 0-2 = headers; linha 3 = Brasil; 4-30 = UFs.
    """
    raw = load('dados_exatos_idade.json')
    brasil = raw[3]
    ufs_raw = raw[4:31]

    # Faixas etárias — colunas: Unnamed:1/2 (0-4), 6/7 (5-9), 11/12 (10-13), 16/17 (14-17), 21/22 (18-19), 26/27 (total 0-17)
    faixas_br = [
        {'faixa': '0-4',   'n2023': safe_int(brasil.get('Unnamed: 1')),  'n2024': safe_int(brasil.get('Unnamed: 2'))},
        {'faixa': '5-9',   'n2023': safe_int(brasil.get('Unnamed: 6')),  'n2024': safe_int(brasil.get('Unnamed: 7'))},
        {'faixa': '10-13', 'n2023': safe_int(brasil.get('Unnamed: 11')), 'n2024': safe_int(brasil.get('Unnamed: 12'))},
        {'faixa': '14-17', 'n2023': safe_int(brasil.get('Unnamed: 16')), 'n2024': safe_int(brasil.get('Unnamed: 17'))},
        {'faixa': '18-19', 'n2023': safe_int(brasil.get('Unnamed: 21')), 'n2024': safe_int(brasil.get('Unnamed: 22'))},
    ]

    total_0_17 = {
        'n2023': safe_int(brasil.get('Unnamed: 26')),
        'n2024': safe_int(brasil.get('Unnamed: 27')),
    }

    # UFs — total 0-17
    estupro_uf = []
    for r in ufs_raw:
        uf_nome = r.get('Brasil e Unidades da Federação –  2023-2024', '')
        if not uf_nome or uf_nome.startswith('Fonte') or uf_nome.startswith('('):
            continue
        # Remove nota (3) de Santa Catarina
        uf_nome_clean = uf_nome.replace(' (3)', '').strip()
        sigla = SIGLAS.get(uf_nome_clean, uf_nome_clean[:2].upper())
        n2024 = safe_int(r.get('Unnamed: 27'))
        n2023 = safe_int(r.get('Unnamed: 26'))
        if n2024 == 0 and n2023 == 0:
            continue
        estupro_uf.append({
            'uf': sigla,
            'uf_nome': uf_nome_clean,
            'total_2023': n2023,
            'total_2024': n2024,
        })
    estupro_uf.sort(key=lambda x: x['total_2024'], reverse=True)

    return {
        'faixas_brasil': faixas_br,
        'total_0_17': total_0_17,
        'por_uf': estupro_uf,
    }


# ─── 4. Comparativo UF (consumado + tentativa lado a lado) ─
def build_comparativo(consumado_uf, tentativa_uf):
    """Junta consumado e tentativa por UF para gráfico lado a lado."""
    tent_map = {t['uf']: t for t in tentativa_uf}
    result = []
    for c in consumado_uf:
        t = tent_map.get(c['uf'], {})
        result.append({
            'uf': c['uf'],
            'uf_nome': c['uf_nome'],
            'consumado': c['consumado_2024'],
            'tentativa': t.get('tent_fem_2024', 0),
            'total': c['consumado_2024'] + t.get('tent_fem_2024', 0),
        })
    result.sort(key=lambda x: x['total'], reverse=True)
    return result


# ─── MAIN ───────────────────────────────────────────────────
def main():
    print('🔄 Processando dados de feminicídio geral...')

    consumado_uf, total_consumado = parse_consumado()
    tentativa_uf, brasil_tent = parse_tentativas()
    estupro = parse_estupro_idade()
    comparativo = build_comparativo(consumado_uf, tentativa_uf)

    output = {
        'resumo': {
            'consumado_2024': total_consumado,
            'tentativa_2024': brasil_tent['tent_fem_2024'],
            'tentativa_2023': brasil_tent['tent_fem_2023'],
            'total_2024': total_consumado + brasil_tent['tent_fem_2024'],
            'variacao_tentativa_pct': brasil_tent['variacao_tent_fem'],
            'taxa_tentativa_2024': brasil_tent['taxa_tent_fem_2024'],
            'proporcao_tent_fem_2024': brasil_tent['proporcao_2024'],
            'tent_hom_total_2024': brasil_tent['tent_hom_2024'],
            'estupro_0_17_2024': estupro['total_0_17']['n2024'],
            'estupro_0_17_2023': estupro['total_0_17']['n2023'],
        },
        'consumado_por_uf': consumado_uf,
        'tentativa_por_uf': tentativa_uf,
        'comparativo_uf': comparativo,
        'estupro_idade': estupro,
        'fonte': 'Fórum Brasileiro de Segurança Pública — Anuário 2025',
        'ano_referencia': '2023–2024',
    }

    os.makedirs(os.path.dirname(OUTPUT), exist_ok=True)
    with open(OUTPUT, 'w', encoding='utf-8') as f:
        json.dump(output, f, ensure_ascii=False, indent=2)

    print(f'✅ Gerado: {OUTPUT}')
    print(f'   Consumados: {total_consumado}')
    print(f'   Tentativas: {brasil_tent["tent_fem_2024"]}')
    print(f'   Total geral: {total_consumado + brasil_tent["tent_fem_2024"]}')
    print(f'   Estupro 0-17: {estupro["total_0_17"]["n2024"]}')


if __name__ == '__main__':
    main()
