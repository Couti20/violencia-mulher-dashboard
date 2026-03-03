import csv, json, os
from collections import Counter

UFS_BRASIL = set(['AC','AL','AM','AP','BA','CE','DF','ES','GO','MA','MG','MS','MT','PA','PB','PE','PI','PR','RJ','RN','RO','RR','RS','SC','SE','SP','TO'])

REGIOES = {
    'AC':'Norte','AL':'Nordeste','AM':'Norte','AP':'Norte','BA':'Nordeste','CE':'Nordeste',
    'DF':'Centro-Oeste','ES':'Sudeste','GO':'Centro-Oeste','MA':'Nordeste','MG':'Sudeste',
    'MS':'Centro-Oeste','MT':'Centro-Oeste','PA':'Norte','PB':'Nordeste','PE':'Nordeste',
    'PI':'Nordeste','PR':'Sul','RJ':'Sudeste','RN':'Nordeste','RO':'Norte','RR':'Norte',
    'RS':'Sul','SC':'Sul','SE':'Nordeste','SP':'Sudeste','TO':'Norte',
}

BASE = os.path.dirname(os.path.abspath(__file__))

print("Lendo Disque 100...")
mun_counter = Counter()
with open(os.path.join(BASE, 'dataset_disque100_mulher_2024_perfeito.csv'), encoding='utf-8') as f:
    for row in csv.DictReader(f):
        uf = row.get('Estado_UF','').strip()
        mun = row.get('Municipio','').strip()
        if mun and uf in UFS_BRASIL:
            mun_counter[f'{mun} - {uf}'] += 1

print(f"  {len(mun_counter)} municipios encontrados")

dados = []
for mun_uf, total in mun_counter.most_common(200):
    parts = mun_uf.rsplit(' - ', 1)
    uf = parts[1] if len(parts)==2 else ''
    dados.append({'municipio': mun_uf, 'uf': uf, 'regiao': REGIOES.get(uf,''), 'total': total})

obj = {
    'meta': {
        'titulo': 'Municípios com Mais Denúncias',
        'descricao': 'Ranking dos municípios com maior volume de ligações ao Disque 100.',
        'nota': 'Dado exclusivo do Disque 100. O SINAN não possui município no recorte analisado.',
        'fonte': 'Disque 100 — ONDH (2024)',
    },
    'dados': dados,
}

for path in [
    os.path.join(BASE, 'datamarts', 'top_municipios.json'),
    os.path.join(BASE, 'dashboard', 'public', 'data', 'top_municipios.json'),
]:
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
    print(f"  OK: {path}")

# --- Também atualizar suspeito_preso unificando NÃO + NÃO INFORMADO ---
preso_raw = json.load(open(os.path.join(BASE, 'datamarts', 'perfil_suspeito_preso.json'), encoding='utf-8'))
merged = {}
for d in preso_raw['dados']:
    sit = d['situacao'].upper().strip()
    if sit in ('NÃO', 'NÃO INFORMADO'):
        key = 'NÃO PRESO / NÃO INFORMADO'
    else:
        key = d['situacao']
    merged[key] = merged.get(key, 0) + d['total']

preso_new = {
    'meta': preso_raw['meta'],
    'dados': [{'situacao': k, 'total': v} for k, v in sorted(merged.items(), key=lambda x: -x[1])]
}

for path in [
    os.path.join(BASE, 'datamarts', 'perfil_suspeito_preso.json'),
    os.path.join(BASE, 'dashboard', 'public', 'data', 'perfil_suspeito_preso.json'),
]:
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(preso_new, f, ensure_ascii=False, indent=2)
    print(f"  OK: {path}")

print("\nConcluído!")
