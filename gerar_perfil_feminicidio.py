"""
ETL — Perfil do Feminicídio (limpo_autor.json → perfil_feminicidio.json)
Processa Gráficos 42-48 do Painel 07 (FBSP Anuário 2025).
Calcula quantidades absolutas a partir dos percentuais (base: 1.475 consumados).
"""
import json, pathlib, math

SRC  = pathlib.Path(__file__).parent / "datamarts" / "limpo_autor.json"
DEST = pathlib.Path(__file__).parent / "dashboard" / "public" / "data" / "perfil_feminicidio.json"

TOTAL_FEMINICIDIOS = 1475  # consumados 2024

raw = json.loads(SRC.read_text(encoding="utf-8"))

def qtd(pct):
    """Converte percentual em quantidade absoluta (arredondamento)."""
    return round(TOTAL_FEMINICIDIOS * pct / 100)

# ── Gráfico 42: Raça/Cor ─────────────────────────────────────
raca_cor = []
for row in raw[5:9]:  # Amarela, Branca, Indígena, Negra
    p = round(row[1], 2)
    raca_cor.append({"raca": row[0], "pct": p, "qtd": qtd(row[1])})

# ── Gráfico 43: Faixa etária feminicídio vs MVI ──────────────
faixa_etaria = []
for row in raw[5:16]:  # rows 5-15 (0-11 até 60+)
    faixa = row[4].strip() if row[4] else None
    if faixa:
        faixa_etaria.append({
            "faixa": faixa,
            "feminicidio_pct": round(row[5], 2),
            "feminicidio_qtd": qtd(row[5]),
            "mvi_pct": round(row[6], 2),
        })

# ── Gráfico 44: Comparativo etário 2023 vs 2024 ──────────────
comparativo_etario = []
for row in raw[20:31]:  # 0-11 até 60+
    faixa = row[0].strip() if row[0] else None
    if faixa:
        comparativo_etario.append({
            "faixa": faixa,
            "pct_2023": round(row[1], 2),
            "pct_2024": round(row[2], 2),
            "qtd_2024": qtd(row[2]),
            "variacao": round(row[3], 2),
        })

# ── Gráfico 45: Local de ocorrência ──────────────────────────
local_ocorrencia = []
for row in raw[23:31]:  # Transporte até Residência
    local = row[4].strip() if row[4] else None
    if local and local != "Total " and local != "Total":
        fem = row[5] if row[5] is not None else 0
        mvi = row[6] if row[6] is not None else 0
        local_ocorrencia.append({
            "local": local,
            "feminicidio_pct": round(fem, 2),
            "feminicidio_qtd": qtd(fem),
            "mvi_pct": round(mvi, 2),
        })
# Ordenar por feminicídio desc
local_ocorrencia.sort(key=lambda x: x["feminicidio_pct"], reverse=True)

# ── Gráfico 46: Meio utilizado ────────────────────────────────
meio_utilizado = []
for row in raw[34:39]:  # Agressão até Outro
    if row[0] and row[0] != "Total":
        meio_utilizado.append({
            "meio": row[0],
            "feminicidio_pct": round(row[1], 2),
            "feminicidio_qtd": qtd(row[1]),
            "mvi_pct": round(row[2], 2),
        })
meio_utilizado.sort(key=lambda x: x["feminicidio_pct"], reverse=True)

# ── Gráfico 47: Relação vítima-autor ─────────────────────────
relacao_autor = []
for row in raw[39:44]:  # Outros conhecidos até Companheiro
    rel = row[4].strip() if row[4] else None
    if rel and rel != "Total":
        relacao_autor.append({
            "relacao": rel,
            "feminicidio_pct": round(row[5], 2),
            "feminicidio_qtd": qtd(row[5]),
            "mvi_pct": round(row[6], 2),
        })
relacao_autor.sort(key=lambda x: x["feminicidio_pct"], reverse=True)

# ── Gráfico 48: Sexo do autor ────────────────────────────────
sexo_autor = []
for row in raw[47:50]:  # 3 tipos (feminino, masculino, múltipla)
    if row[0] and row[0] != "Total":
        sexo_autor.append({
            "tipo": row[0],
            "feminicidio_pct": round(row[1], 2),
            "feminicidio_qtd": qtd(row[1]),
            "mvi_mulheres_pct": round(row[2], 2),
            "mvi_homens_pct": round(row[3], 2),
        })

# ── Montar saída ─────────────────────────────────────────────
result = {
    "fonte": "FBSP — Anuário Brasileiro de Segurança Pública 2025 — Painel 07",
    "total_feminicidios": TOTAL_FEMINICIDIOS,
    "raca_cor": raca_cor,
    "faixa_etaria": faixa_etaria,
    "comparativo_etario": comparativo_etario,
    "local_ocorrencia": local_ocorrencia,
    "meio_utilizado": meio_utilizado,
    "relacao_autor": relacao_autor,
    "sexo_autor": sexo_autor,
}

DEST.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")

# ── Resumo ───────────────────────────────────────────────────
print("=== perfil_feminicidio.json ===")
print(f"  Raça/cor:           {len(raca_cor)} categorias")
print(f"  Faixa etária:       {len(faixa_etaria)} faixas")
print(f"  Comparativo etário: {len(comparativo_etario)} faixas")
print(f"  Local ocorrência:   {len(local_ocorrencia)} locais")
print(f"  Meio utilizado:     {len(meio_utilizado)} meios")
print(f"  Relação autor:      {len(relacao_autor)} tipos")
print(f"  Sexo autor:         {len(sexo_autor)} tipos")
print(f"\nSalvo em: {DEST}")
