"""
Pipeline de Geração de Data Marts — Violência contra a Mulher (2024)
Processa SINAN + Disque 100 e gera JSONs leves para consumo do React.
"""

import csv
import json
import os
from collections import defaultdict, Counter
from datetime import datetime

# ─── Caminhos ──────────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SINAN_CSV = os.path.join(BASE_DIR, "dataset_sinan_violencia_mulher_22_24_analitico.csv")
DISQUE_CSV = os.path.join(BASE_DIR, "dataset_disque100_mulher_2024_perfeito.csv")
OUT_DIR = os.path.join(BASE_DIR, "datamarts")
os.makedirs(OUT_DIR, exist_ok=True)

# ─── Dicionários de Harmonização ──────────────────────────────────────────

# Faixas etárias do Disque 100 → Faixas do SINAN
FAIXA_DISQUE_PARA_SINAN = {
    "RECÉM-NASCIDO (ATÉ 28 DIAS)": "0 a 17",
    "MENOS DE 01 ANO": "0 a 17",
    "01 ANO": "0 a 17", "02 ANOS": "0 a 17", "03 ANOS": "0 a 17",
    "04 ANOS": "0 a 17", "05 ANOS": "0 a 17", "06 ANOS": "0 a 17",
    "07 ANOS": "0 a 17", "08 ANOS": "0 a 17", "09 ANOS": "0 a 17",
    "10 ANOS": "0 a 17", "11 ANOS": "0 a 17", "12 ANOS": "0 a 17",
    "13 ANOS": "0 a 17", "14 ANOS": "0 a 17", "15 ANOS": "0 a 17",
    "16 ANOS": "0 a 17", "17 ANOS": "0 a 17",
    "18 A 19 ANOS": "18 a 25", "20 A 24 ANOS": "18 a 25",
    "25 A 29 ANOS": "26 a 35", "30 A 34 ANOS": "26 a 35",
    "35 A 39 ANOS": "36 a 45", "40 A 44 ANOS": "36 a 45",
    "45 A 49 ANOS": "46 a 59", "50 A 54 ANOS": "46 a 59", "55 A 59 ANOS": "46 a 59",
    "60 A 64 ANOS": "60+", "65 A 69 ANOS": "60+", "70 A 74 ANOS": "60+",
    "75 A 79 ANOS": "60+", "80 A 84 ANOS": "60+", "85 A 89 ANOS": "60+",
    "90+": "60+",
    "NÃO INFORMADO": "Não Informado",
    "CRIANÇA/ADOLESCENTE IDADE NÃO INFORMADA": "0 a 17",
    "IDOSO IDADE NÃO INFORMADA": "60+",
}

# Locais do Disque 100 → Locais harmonizados
LOCAL_DISQUE_PARA_HARMONIZADO = {
    "CASA DA VÍTIMA": "Residência",
    "CASA DO SUSPEITO": "Residência",
    "CASA ONDE RESIDE A VÍTIMA E O SUSPEITO": "Residência",
    "CASA DE FAMILIARES": "Residência",
    "CASA DE TERCEIRO": "Residência",
    "VIA PÚBLICA": "Via Pública",
    "LOCAL DE TRABALHO DA VÍTIMA": "Comércio/Serviços",
    "LOCAL DE TRABALHO DO SUSPEITO": "Comércio/Serviços",
    "AMBIENTE DE LAZER/ESPORTE/ENTRETENIMENTO": "Bar/Similar",
    "DELEGACIA DE POLÍCIA": "Outros",
    "ESCOLA/INSTITUIÇÃO DE ENSINO": "Escola",
    "BERÇÁRIO/CRECHE": "Escola",
    "AMBIENTE VIRTUAL (NO ÂMBITO DA INTERNET)": "Outros",
    "CENTRO DE REFERÊNCIA": "Outros",
    "HOSPITAL/CLÍNICA/CENTRO DE SAÚDE": "Outros",
    "INSTITUIÇÃO DE LONGA PERMANÊNCIA": "Habitação Coletiva",
    "INSTITUIÇÃO DE ACOLHIMENTO": "Habitação Coletiva",
    "INSTITUIÇÃO PRISIONAL/UNIDADE SOCIOEDUCATIVA": "Habitação Coletiva",
    "INSTITUIÇÃO RELIGIOSA": "Outros",
    "TRANSPORTE PÚBLICO": "Via Pública",
}

# Locais do SINAN → Harmonizados (maioria já está ok)
LOCAL_SINAN_HARMONIZADO = {
    "Residência": "Residência",
    "Via Pública": "Via Pública",
    "Bar/Similar": "Bar/Similar",
    "Comércio/Serviços": "Comércio/Serviços",
    "Escola": "Escola",
    "Habitação Coletiva": "Habitação Coletiva",
    "Indústria/Construção": "Comércio/Serviços",
    "Local de Prática Esportiva": "Bar/Similar",
    "Outros": "Outros",
    "Ignorado": "Não Informado",
    "Não Informado": "Não Informado",
}

# Tipo de violência do Disque 100 (parsear primeiro nível hierárquico)
def classificar_violencia_disque(tipo_str):
    """Extrai categorias de violência do campo hierárquico do Disque 100."""
    tipo_upper = tipo_str.upper() if tipo_str else ""
    resultados = set()
    if "FÍSICA" in tipo_upper or "AGRESSÃO" in tipo_upper or "VIAS DE FATO" in tipo_upper or "LESÃO" in tipo_upper or "CÁRCERE" in tipo_upper:
        resultados.add("Física")
    if "PSÍQUICA" in tipo_upper or "PSICOLÓGICA" in tipo_upper or "AMEAÇA" in tipo_upper or "COAÇÃO" in tipo_upper or "TORTURA PSÍQUICA" in tipo_upper or "PERSEGUIÇÃO" in tipo_upper or "CALÚNIA" in tipo_upper or "INJÚRIA" in tipo_upper or "DIFAMAÇÃO" in tipo_upper:
        resultados.add("Psicológica")
    if "SEXUAL" in tipo_upper or "ESTUPRO" in tipo_upper or "ABUSO SEXUAL" in tipo_upper or "ASSÉDIO SEXUAL" in tipo_upper or "EXPLORAÇÃO SEXUAL" in tipo_upper:
        resultados.add("Sexual")
    if "PATRIMÔNIO" in tipo_upper or "PATRIMONIAL" in tipo_upper or "FINANC" in tipo_upper or "ECONÔM" in tipo_upper or "NEGLIGÊNCIA" in tipo_upper or "ABANDONO" in tipo_upper:
        resultados.add("Patrimonial")
    if not resultados:
        resultados.add("Outros")
    return resultados


# ─── Ordem padrão para os JSONs ──────────────────────────────────────────
ORDEM_FAIXA = ["0 a 17", "18 a 25", "26 a 35", "36 a 45", "46 a 59", "60+", "Não Informado"]
UFS_BRASIL = ["AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT","PA","PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO"]
MESES = ["01","02","03","04","05","06","07","08","09","10","11","12"]
NOMES_MESES = {"01":"Jan","02":"Fev","03":"Mar","04":"Abr","05":"Mai","06":"Jun",
               "07":"Jul","08":"Ago","09":"Set","10":"Out","11":"Nov","12":"Dez"}

# ─── Acumuladores ─────────────────────────────────────────────────────────
# Geográfico
sinan_uf = Counter()
disque_uf = Counter()

# Temporal
sinan_mes = Counter()
disque_mes = Counter()

# Faixa etária
sinan_faixa = Counter()
disque_faixa = Counter()

# Tipo de violência
sinan_tipo = Counter()
disque_tipo = Counter()

# Local de ocorrência
sinan_local = Counter()
disque_local = Counter()

# Perfis solo Disque 100
disque_raca = Counter()
disque_renda = Counter()
disque_escolaridade = Counter()
disque_agressor = Counter()
disque_suspeito_preso = Counter()

# Heatmap UF × Mês
sinan_heatmap = defaultdict(Counter)   # sinan_heatmap[uf][mes]
disque_heatmap = defaultdict(Counter)

# KPIs
kpi = {
    "total_sinan_2024": 0,
    "total_disque_2024": 0,
}

# Município (solo Disque 100 - top municipios)
disque_municipio = Counter()

# ─── PASS 1: Processar SINAN (filtrar 2024) ──────────────────────────────
print("Processando SINAN...")
with open(SINAN_CSV, encoding="utf-8") as f:
    reader = csv.DictReader(f)
    total_sinan = 0
    filtrado_sinan = 0
    for row in reader:
        total_sinan += 1
        # Filtrar apenas 2024
        dt_ocor = row.get("DT_OCOR", "")
        if not dt_ocor.startswith("2024"):
            continue
        filtrado_sinan += 1

        uf = row.get("UF", "").strip()
        mes = dt_ocor[5:7] if len(dt_ocor) >= 7 else ""

        # Geográfico
        if uf in UFS_BRASIL:
            sinan_uf[uf] += 1

        # Temporal
        if mes in MESES:
            sinan_mes[mes] += 1

        # Faixa Etária
        faixa = row.get("Faixa_Etaria", "").strip()
        if faixa == "":
            faixa = "Não Informado"
        sinan_faixa[faixa] += 1

        # Tipo de Violência (4 colunas booleanas)
        if row.get("Violencia_Fisica", "").strip() == "Sim":
            sinan_tipo["Física"] += 1
        if row.get("Violencia_Psicologica", "").strip() == "Sim":
            sinan_tipo["Psicológica"] += 1
        if row.get("Violencia_Sexual", "").strip() == "Sim":
            sinan_tipo["Sexual"] += 1
        if row.get("Violencia_Patrimonial", "").strip() == "Sim":
            sinan_tipo["Patrimonial"] += 1

        # Local
        local_raw = row.get("Local_Ocorrencia", "").strip()
        local_harm = LOCAL_SINAN_HARMONIZADO.get(local_raw, "Outros")
        sinan_local[local_harm] += 1

        # Heatmap
        if uf in UFS_BRASIL and mes in MESES:
            sinan_heatmap[uf][mes] += 1

    kpi["total_sinan_2024"] = filtrado_sinan
    print(f"  Total lido: {total_sinan:,} | Filtrado 2024: {filtrado_sinan:,}")

# ─── PASS 2: Processar Disque 100 ────────────────────────────────────────
print("Processando Disque 100...")
with open(DISQUE_CSV, encoding="utf-8") as f:
    reader = csv.DictReader(f)
    total_disque = 0
    for row in reader:
        total_disque += 1

        uf = row.get("Estado_UF", "").strip()
        data = row.get("Data_Denuncia", "")
        mes = data[5:7] if len(data) >= 7 else ""

        # Geográfico
        if uf in UFS_BRASIL:
            disque_uf[uf] += 1

        # Temporal
        if mes in MESES:
            disque_mes[mes] += 1

        # Faixa Etária (harmonizar)
        faixa_raw = row.get("Faixa_Etaria_Vitima", "").strip()
        faixa_harm = FAIXA_DISQUE_PARA_SINAN.get(faixa_raw, "Não Informado")
        disque_faixa[faixa_harm] += 1

        # Tipo de Violência
        tipo_raw = row.get("Tipo_Violencia", "")
        tipos = classificar_violencia_disque(tipo_raw)
        for t in tipos:
            disque_tipo[t] += 1

        # Local de ocorrência (harmonizar)
        local_raw = row.get("Local_Ocorrencia", "").strip()
        local_harm = LOCAL_DISQUE_PARA_HARMONIZADO.get(local_raw, "Outros")
        disque_local[local_harm] += 1

        # Perfis solo
        raca = row.get("Raca_Cor_Vitima", "").strip()
        if raca:
            disque_raca[raca] += 1

        renda = row.get("Renda_Vitima", "").strip()
        if renda:
            disque_renda[renda] += 1

        escolaridade = row.get("Escolaridade_Vitima", "").strip()
        if escolaridade:
            disque_escolaridade[escolaridade] += 1

        agressor = row.get("Relacao_Agressor", "").strip()
        if agressor:
            disque_agressor[agressor] += 1

        preso = row.get("Suspeito_Preso", "").strip()
        if preso:
            disque_suspeito_preso[preso] += 1

        # Heatmap
        if uf in UFS_BRASIL and mes in MESES:
            disque_heatmap[uf][mes] += 1

        # Município
        mun = row.get("Municipio", "").strip()
        if mun and uf in UFS_BRASIL:
            disque_municipio[f"{mun} - {uf}"] += 1

    kpi["total_disque_2024"] = total_disque
    print(f"  Total lido: {total_disque:,}")


# ─── GERAÇÃO DOS DATA MARTS ──────────────────────────────────────────────

def salvar(nome, obj):
    caminho = os.path.join(OUT_DIR, nome)
    with open(caminho, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
    print(f"  ✓ {nome}")

print("\nGerando Data Marts...")

# 1. Geográfico UF
geo = {
    "meta": {
        "titulo": "Denúncias vs. Notificações Hospitalares por Estado",
        "descricao": "Compara o volume de ligações ao Disque 100 com notificações hospitalares do SINAN por Unidade Federativa em 2024.",
        "fonte_a": "Disque 100 — ONDH (2024)",
        "fonte_b": "SINAN — DATASUS (2024)",
    },
    "dados": []
}
for uf in UFS_BRASIL:
    d = disque_uf.get(uf, 0)
    s = sinan_uf.get(uf, 0)
    ratio = round(d / s, 2) if s > 0 else None
    geo["dados"].append({"uf": uf, "disque100": d, "sinan": s, "ratio_denuncia_internacao": ratio})
salvar("geo_uf_cruzado.json", geo)

# 2. Temporal Mensal
temporal = {
    "meta": {
        "titulo": "Evolução Mensal — Denúncias vs. Notificações (2024)",
        "descricao": "Série temporal mês a mês comparando Disque 100 e SINAN ao longo de 2024.",
        "nota": "Sazonalidade pode indicar relação com datas festivas, álcool e férias.",
        "fonte_a": "Disque 100 — ONDH (2024)",
        "fonte_b": "SINAN — DATASUS (2024)",
    },
    "dados": []
}
for m in MESES:
    temporal["dados"].append({
        "mes": NOMES_MESES[m],
        "mes_num": int(m),
        "disque100": disque_mes.get(m, 0),
        "sinan": sinan_mes.get(m, 0),
    })
salvar("temporal_mensal_2024.json", temporal)

# 3. Faixa Etária Cruzada
faixa = {
    "meta": {
        "titulo": "Perfil Etário — Denúncias vs. Notificações",
        "descricao": "Distribuição por faixa etária harmonizada entre as duas fontes.",
        "nota": "As faixas do Disque 100 (granulares, 5 em 5 anos) foram remapeadas para as faixas do SINAN por critério de ponto médio.",
        "fonte_a": "Disque 100 — ONDH (2024)",
        "fonte_b": "SINAN — DATASUS (2024)",
    },
    "dados": []
}
for fx in ORDEM_FAIXA:
    faixa["dados"].append({
        "faixa_etaria": fx,
        "disque100": disque_faixa.get(fx, 0),
        "sinan": sinan_faixa.get(fx, 0),
    })
salvar("faixa_etaria_cruzado.json", faixa)

# 4. Tipo de Violência Cruzado
tipos_ordem = ["Física", "Psicológica", "Sexual", "Patrimonial", "Outros"]
tipo_violencia = {
    "meta": {
        "titulo": "Tipo de Violência — Denúncias vs. Notificações",
        "descricao": "Comparação da tipologia de violência entre fontes. Uma vítima pode ter mais de um tipo registrado.",
        "nota": "No SINAN cada tipo é um campo booleano. No Disque 100 o tipo foi extraído do campo hierárquico de texto.",
        "fonte_a": "Disque 100 — ONDH (2024)",
        "fonte_b": "SINAN — DATASUS (2024)",
    },
    "dados": []
}
for t in tipos_ordem:
    tipo_violencia["dados"].append({
        "tipo": t,
        "disque100": disque_tipo.get(t, 0),
        "sinan": sinan_tipo.get(t, 0),
    })
salvar("tipo_violencia_cruzado.json", tipo_violencia)

# 5. Local de Ocorrência Cruzado
locais_ordem = ["Residência", "Via Pública", "Bar/Similar", "Comércio/Serviços", "Escola", "Habitação Coletiva", "Outros", "Não Informado"]
local = {
    "meta": {
        "titulo": "Local de Ocorrência — Denúncias vs. Notificações",
        "descricao": "Onde a violência acontece, comparando as duas fontes.",
        "nota": "Locais do Disque 100 foram agrupados (ex: Casa da Vítima + Casa do Suspeito = Residência).",
        "fonte_a": "Disque 100 — ONDH (2024)",
        "fonte_b": "SINAN — DATASUS (2024)",
    },
    "dados": []
}
for loc in locais_ordem:
    local["dados"].append({
        "local": loc,
        "disque100": disque_local.get(loc, 0),
        "sinan": sinan_local.get(loc, 0),
    })
salvar("local_ocorrencia_cruzado.json", local)

# 6. Perfil Raça (Solo Disque 100)
perfil_raca = {
    "meta": {
        "titulo": "Perfil Racial das Vítimas",
        "descricao": "Distribuição das denúncias por raça/cor da vítima.",
        "nota": "Dado exclusivo do Disque 100. O SINAN não possui esta variável no recorte analisado.",
        "fonte": "Disque 100 — ONDH (2024)",
    },
    "dados": [{"raca": k, "total": v} for k, v in disque_raca.most_common()]
}
salvar("perfil_raca.json", perfil_raca)

# 7. Perfil Renda (Solo Disque 100)
perfil_renda = {
    "meta": {
        "titulo": "Perfil de Renda das Vítimas",
        "descricao": "Distribuição das denúncias por faixa de renda da vítima.",
        "fonte": "Disque 100 — ONDH (2024)",
    },
    "dados": [{"renda": k, "total": v} for k, v in disque_renda.most_common()]
}
salvar("perfil_renda.json", perfil_renda)

# 8. Perfil Escolaridade (Solo Disque 100)
perfil_escolaridade = {
    "meta": {
        "titulo": "Perfil de Escolaridade das Vítimas",
        "descricao": "Distribuição das denúncias por escolaridade da vítima.",
        "fonte": "Disque 100 — ONDH (2024)",
    },
    "dados": [{"escolaridade": k, "total": v} for k, v in disque_escolaridade.most_common()]
}
salvar("perfil_escolaridade.json", perfil_escolaridade)

# 9. Perfil Relação com Agressor (Solo Disque 100)
perfil_agressor = {
    "meta": {
        "titulo": "Relação da Vítima com o Agressor",
        "descricao": "Quem são os agressores denunciados ao Disque 100.",
        "fonte": "Disque 100 — ONDH (2024)",
    },
    "dados": [{"relacao": k, "total": v} for k, v in disque_agressor.most_common(20)]
}
salvar("perfil_agressor.json", perfil_agressor)

# 10. Suspeito Preso (Solo Disque 100)
perfil_preso = {
    "meta": {
        "titulo": "Situação Prisional do Suspeito",
        "descricao": "Se o suspeito estava ou não preso no momento da denúncia.",
        "fonte": "Disque 100 — ONDH (2024)",
    },
    "dados": [{"situacao": k, "total": v} for k, v in disque_suspeito_preso.most_common()]
}
salvar("perfil_suspeito_preso.json", perfil_preso)

# 11. Heatmap UF × Mês (duas matrizes)
heatmap = {
    "meta": {
        "titulo": "Mapa de Calor — Intensidade por Estado e Mês (2024)",
        "descricao": "Matriz 27 estados × 12 meses mostrando a intensidade de registros.",
        "fonte_a": "Disque 100 — ONDH (2024)",
        "fonte_b": "SINAN — DATASUS (2024)",
    },
    "meses": [NOMES_MESES[m] for m in MESES],
    "disque100": [],
    "sinan": [],
}
for uf in UFS_BRASIL:
    heatmap["disque100"].append({
        "uf": uf,
        "valores": [disque_heatmap[uf].get(m, 0) for m in MESES]
    })
    heatmap["sinan"].append({
        "uf": uf,
        "valores": [sinan_heatmap[uf].get(m, 0) for m in MESES]
    })
salvar("heatmap_uf_mes.json", heatmap)

# 12. Top Municípios (Solo Disque 100)
top_mun = {
    "meta": {
        "titulo": "Top 30 Municípios com Mais Denúncias",
        "descricao": "Ranking dos municípios com maior volume de ligações ao Disque 100.",
        "nota": "Dado exclusivo do Disque 100. O SINAN não possui município no recorte analisado.",
        "fonte": "Disque 100 — ONDH (2024)",
    },
    "dados": [{"municipio": k, "total": v} for k, v in disque_municipio.most_common(30)]
}
salvar("top_municipios.json", top_mun)

# 13. KPI Resumo
# UF com mais casos
uf_mais_sinan = sinan_uf.most_common(1)[0] if sinan_uf else ("N/A", 0)
uf_mais_disque = disque_uf.most_common(1)[0] if disque_uf else ("N/A", 0)
mes_mais_sinan = sinan_mes.most_common(1)[0] if sinan_mes else ("N/A", 0)
mes_mais_disque = disque_mes.most_common(1)[0] if disque_mes else ("N/A", 0)
faixa_mais_sinan = sinan_faixa.most_common(1)[0] if sinan_faixa else ("N/A", 0)
faixa_mais_disque = disque_faixa.most_common(1)[0] if disque_faixa else ("N/A", 0)

kpi_resumo = {
    "meta": {
        "titulo": "Indicadores Gerais — Painel Executivo",
        "descricao": "KPIs de alto nível para os cards do topo do dashboard.",
        "fonte_a": "Disque 100 — ONDH (2024)",
        "fonte_b": "SINAN — DATASUS (2024)",
    },
    "total_registros": kpi["total_sinan_2024"] + kpi["total_disque_2024"],
    "sinan": {
        "total": kpi["total_sinan_2024"],
        "uf_mais_casos": {"uf": uf_mais_sinan[0], "total": uf_mais_sinan[1]},
        "mes_mais_casos": {"mes": NOMES_MESES.get(mes_mais_sinan[0], mes_mais_sinan[0]), "total": mes_mais_sinan[1]},
        "faixa_mais_casos": {"faixa": faixa_mais_sinan[0], "total": faixa_mais_sinan[1]},
    },
    "disque100": {
        "total": kpi["total_disque_2024"],
        "uf_mais_casos": {"uf": uf_mais_disque[0], "total": uf_mais_disque[1]},
        "mes_mais_casos": {"mes": NOMES_MESES.get(mes_mais_disque[0], mes_mais_disque[0]), "total": mes_mais_disque[1]},
        "faixa_mais_casos": {"faixa": faixa_mais_disque[0], "total": faixa_mais_disque[1]},
    }
}
salvar("kpi_resumo.json", kpi_resumo)

print(f"\n✅ Pipeline concluído! {len(os.listdir(OUT_DIR))} Data Marts gerados em: {OUT_DIR}")
