"""Builds data.json for the Real Connections app from the organisers' data kit.
Run:  python3 app/build_data.py /path/to/kit_hackathon_networking [out.json]
Default kit path: data/kit_hackathon_networking (gitignored). data.json embeds the dataset: never commit it.
Standard library only.
"""
import csv, json, math, re, sys, collections, pathlib, unicodedata

HERE = pathlib.Path(__file__).parent
KIT = (pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else HERE.parent / "data" / "kit_hackathon_networking") / "csv"
if not KIT.is_dir():
    sys.exit(f"Kit CSVs not found at {KIT}. Pass the kit folder as an argument.")


def load(n):
    return list(csv.DictReader(open(KIT / f"{n}.csv", encoding="utf-8-sig")))


R, REL, H, E = load("respuestas"), load("relaciones"), load("historial_laboral"), load("empresas")
ids = [r["id"] for r in R]
idx = {p: i for i, p in enumerate(ids)}

# ---------- companies ----------
companies = {e["empresa_id"]: dict(n=e["nombre"], d=e["descripcion"], a=e["area"], s=e["tamano"], c=e["ciudad"]) for e in E}

# ---------- work history ----------
def ym(s, default):
    if not s:
        return default
    y, m = s.split("-")
    return int(y) * 12 + int(m)

NOW = 2026 * 12 + 12
hist = collections.defaultdict(list)
for h in sorted(H, key=lambda h: (h["persona_id"], int(h["orden"]))):
    hist[h["persona_id"]].append(dict(e=h["empresa_id"], n=h["empresa"], r=h["puesto"], c=h["ciudad"],
                                      f=h["inicio"], t=h["fin"], cur=h["actual"] == "Sí"))
current = {p: [s["e"] for s in L if s["cur"] and s["e"]] for p, L in hist.items()}

# ---------- people ----------
def split(s):
    return [x.strip() for x in s.split(";") if x.strip()]

def targets(s):
    return re.findall(r"\((E\d+)\)", s)

people = []
for r in R:
    people.append(dict(
        id=r["id"], name=r["nombre_ficticio"], age=r["edad_rango"], city=r["ciudad"], sector=r["sector"],
        area=r["area"], role=r["rol_actual"], sen=r["seniority"], yrs=r["anos_experiencia_total"],
        org=r["tipo_empresa"], edu=r["formacion"], bio=r["trayectoria"], sit=r["p01_situacion_laboral"],
        sitd=r["p02_situacion_detalle"], chan=r["p06_canal_mas_util"], chal=r["p09_reto_profesional"],
        goals=split(r["p10_objetivos"]), seeks=r["p11_conexiones_que_buscas"], frus=r["p12_mayor_frustracion"],
        sat=int(r["p14_satisfaccion_red"] or 0), comf=int(r["p15_comodidad_networking"] or 0),
        ideal=r["p17_herramienta_ideal"], pay=r["p18_pagaria"], help=split(r["p22_puede_ayudar"]),
        mentor=r["p22_tema_mentoria"], hiring=r["p23_contratando"], inbox=r["p24_mensajes_mes"],
        answers=r["p25_que_te_hace_contestar"], targets=targets(r["p26_empresas_objetivo"]),
        lang=r["idioma_respuesta"], cur=current.get(r["id"], []), hist=hist.get(r["id"], []),
    ))

# ---------- tie strength (MODEL — weights are assumptions, tune here) ----------
CLOSE = {"Débil": 0.25, "Media": 0.5, "Fuerte": 0.8}
TRUST = {"Sí": 0.25, "Quizá": 0.1, "No": 0.0}
RECENT = {"Este mes": 0.15, "Hace 1-6 meses": 0.1, "Hace 6-12 meses": 0.05, "Hace 1-3 años": 0.0, "Hace más de 3 años": -0.05}
TYPE = {"Excompañeros/as": 0.05, "Compañeros/as de estudios": 0.05, "Compañeros/as de trabajo ahora": 0.1,
        "Contacto online sin trato": -0.1}

def clip(x, lo=0.05, hi=0.95):
    return max(lo, min(hi, x))

CLOSE_EN = {"Débil": "weak closeness", "Media": "medium closeness", "Fuerte": "strong closeness"}
TRUST_EN = {"Sí": "would ask for help: yes", "Quizá": "would ask for help: maybe", "No": "would ask for help: no"}
RECENT_EN = {"Este mes": "talked this month", "Hace 1-6 meses": "talked 1–6 months ago", "Hace 6-12 meses": "talked 6–12 months ago",
             "Hace 1-3 años": "talked 1–3 years ago", "Hace más de 3 años": "talked 3+ years ago"}
TYPE_EN = {"Excompañeros/as": "ex-colleagues", "Compañeros/as de estudios": "classmates", "Compañeros/as de trabajo ahora": "work together now",
           "Contacto online sin trato": "online only"}

edges = []  # [a_idx, b_idx, strength, kind, label, context, last, trust, breakdown[[label, value], ...]]
known = set()
for r in REL:
    a, b = idx[r["persona_a"]], idx[r["persona_b"]]
    parts = [[CLOSE_EN.get(r["cercania"], r["cercania"]), CLOSE.get(r["cercania"], 0.25)],
             [RECENT_EN.get(r["ultimo_contacto"], r["ultimo_contacto"]), RECENT.get(r["ultimo_contacto"], 0)],
             [TRUST_EN.get(r["confianza_para_pedir_ayuda"], r["confianza_para_pedir_ayuda"]), TRUST.get(r["confianza_para_pedir_ayuda"], 0)]]
    if r["tipo_relacion"] in TYPE:
        parts.append([TYPE_EN[r["tipo_relacion"]], TYPE[r["tipo_relacion"]]])
    s = clip(sum(v for _, v in parts))
    edges.append([a, b, round(s, 3), "d", r["tipo_relacion"], r["contexto"], r["ultimo_contacto"], r["confianza_para_pedir_ayuda"], parts])
    known.add(tuple(sorted((a, b))))

# inferred ex-colleague ties: same company id, overlapping dates, not in Relationships
stints = collections.defaultdict(list)
for h in H:
    if h["empresa_id"]:
        stints[h["empresa_id"]].append((idx[h["persona_id"]], ym(h["inicio"], 0), ym(h["fin"], NOW)))
inferred = {}
for e, L in stints.items():
    for i in range(len(L)):
        for j in range(i + 1, len(L)):
            a, b = L[i], L[j]
            if a[0] == b[0]:
                continue
            ov = min(a[2], b[2]) - max(a[1], b[1])
            if ov < 0:
                continue
            key = tuple(sorted((a[0], b[0])))
            if key in known:
                continue
            gap_years = (NOW - min(a[2], b[2])) / 12  # years since they last overlapped
            s = clip(0.2 + min(ov / 12, 5) * 0.04 - min(gap_years, 10) * 0.01, 0.1, 0.45)
            if key not in inferred or s > inferred[key][0]:
                inferred[key] = (round(s, 3), e, ov)
for (a, b), (s, e, ov) in inferred.items():
    yrs = round(ov / 12, 1)
    parts = [["same company, dates overlap", 0.2], [f"{yrs} years together", round(min(ov / 12, 5) * 0.04, 3)],
             ["years since you overlapped", round(s - 0.2 - min(ov / 12, 5) * 0.04, 3)]]
    edges.append([a, b, s, "i", "Excompañeros/as (inferido)", f"{companies[e]['n']} · {yrs} years together", "", "", parts])

# ---------- text similarity: what A seeks vs what B offers (TF-IDF cosine) ----------
STOP = set("""a al algo algun alguna alguno algunos ante antes aqui asi aun bien cada casi como con contra cual cuando de
del desde donde dos el ella ellas ellos en entre era es esa ese eso esta estan este esto estos fue ha hace hacer han
hasta hay la las le les lo los mas me mi mis mucho muy mas ni no nos o otra otro para pero poco por porque que quien
se ser si sin sobre son su sus tambien tan te tengo tiene todo todos tu un una uno unos y ya yo the and of to in for
with on at or is are be my me i que gente persona personas alguien quiero busco conocer gustaria trabajo mejor sea
han hayan haya algun cosa cosas vez veces ahora solo hora""".split())

def norm(t):
    t = unicodedata.normalize("NFD", t.lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return [w[:7] for w in re.findall(r"[a-z]{3,}", t) if w not in STOP]

seek_docs = [norm(" ".join([p["seeks"], p["chal"], p["ideal"], " ".join(p["goals"])])) for p in people]
offer_docs = [norm(" ".join([p["role"], p["sector"], p["area"], p["mentor"], p["bio"], p["edu"],
                             " ".join(s["r"] + " " + s["n"] for s in p["hist"])])) for p in people]
df = collections.Counter()
for d in seek_docs + offer_docs:
    df.update(set(d))
N = len(seek_docs) * 2

def vec(d):
    tf = collections.Counter(d)
    v = {w: (1 + math.log(c)) * math.log(N / df[w]) for w, c in tf.items()}
    n = math.sqrt(sum(x * x for x in v.values())) or 1
    return {w: x / n for w, x in v.items()}

SV = [vec(d) for d in seek_docs]
OV = [vec(d) for d in offer_docs]
sim = []
for i in range(len(people)):
    row = []
    for j in range(len(people)):
        if i == j:
            row.append(0)
            continue
        s = sum(x * OV[j].get(w, 0) for w, x in SV[i].items())
        row.append(int(round(min(s, 1) * 100)))
    sim.append(row)

# ---------- career twins: started where i is now, now where i wants to be ----------
RANK = {"Junior": 0, "Intermedio": 1, "Senior": 2, "Mánager": 3, "Director/a": 4, "C-level": 5}
def co_text(e):
    c = companies.get(e)
    return f"{c['n']} {c['d']} {c['a']}" if c else ""
now_start = [norm(" ".join([p["edu"], p["role"], p["sector"], p["area"]])) for p in people]
then_start = [norm(" ".join([p["edu"]] + ([p["hist"][0]["r"], co_text(p["hist"][0]["e"])] if p["hist"] else []))) for p in people]
want = [norm(" ".join([p["seeks"], p["chal"], p["ideal"]] + [co_text(c) for c in p["targets"]])) for p in people]
now_at = [norm(" ".join([p["role"], p["sector"], p["area"]] + [co_text(c) for c in p["cur"]])) for p in people]
df2 = collections.Counter()
for d in now_start + then_start + want + now_at:
    df2.update(set(d))
N2 = len(people) * 4
def vec2(d):
    tf = collections.Counter(d)
    v = {w: (1 + math.log(c)) * math.log(N2 / df2[w]) for w, c in tf.items()}
    n = math.sqrt(sum(x * x for x in v.values())) or 1
    return {w: x / n for w, x in v.items()}
def cos(a, b):
    return sum(x * b.get(w, 0) for w, x in a.items())
NS, TS, WV, NA = [list(map(vec2, L)) for L in (now_start, then_start, want, now_at)]
for i, p in enumerate(people):
    cands = []
    for j, q in enumerate(people):
        if j == i or len(q["hist"]) < 2 or RANK.get(q["sen"], 1) < RANK.get(p["sen"], 1):
            continue
        st = cos(NS[i], TS[j])
        tg = cos(WV[i], NA[j]) + (0.3 if set(q["cur"]) & set(p["targets"]) else 0)
        if st < 0.04 or tg < 0.04:
            continue
        cands.append((0.5 * st + 0.5 * tg, j, st, tg))
    cands.sort(reverse=True)
    p["twins"] = [[j, round(st, 3), round(min(tg, 1), 3)] for _, j, st, tg in cands[:6]]

# ---------- event circles: "met at sector events" ties name a sector + city, e.g. "Tecnología en Barcelona" ----------
EVENT_TYPE = "Se conocieron en eventos o comunidades del sector"
ev = collections.defaultdict(set)
for r in REL:
    if r["tipo_relacion"] == EVENT_TYPE and r["contexto"]:
        ev[idx[r["persona_a"]]].add(r["contexto"])
        ev[idx[r["persona_b"]]].add(r["contexto"])
for i, p in enumerate(people):
    p["ev"] = sorted(ev[i])
# per circle: years the ties started (relaciones.desde) and how many ties
circles = {}
for r in REL:
    if r["tipo_relacion"] == EVENT_TYPE and r["contexto"]:
        c = circles.setdefault(r["contexto"], {"ties": 0, "years": [], "met": []})
        c["ties"] += 1
        c["met"].append([idx[r["persona_a"]], idx[r["persona_b"]], int(r["desde"]) if r["desde"].isdigit() else 0])
        if r["desde"].isdigit():
            c["years"].append(int(r["desde"]))
circles = {k: {"ties": v["ties"], "from": min(v["years"], default=None), "to": max(v["years"], default=None),
               "met": sorted(v["met"], key=lambda m: -m[2])} for k, v in circles.items()}  # met: [a, b, year], newest first

out = dict(people=people, companies=companies, edges=edges, sim=sim, circles=circles,
           meta=dict(n=len(people), declared=len(REL), inferred=len(inferred), built="2026-12-12"))
OUT = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else HERE / "data.json"
OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(f"people={len(people)} declared={len(REL)} inferred={len(inferred)} companies={len(companies)}")
print(f"{OUT.name} = {OUT.stat().st_size // 1024} KB")
