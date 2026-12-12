"""Builds dashboard.html from the hackathon kit CSVs.
Usage: python3 dashboard/build_dashboard.py [path/to/kit_hackathon_networking]
Default kit path: data/kit_hackathon_networking (gitignored). Standard library only."""
import csv, json, re, collections, pathlib, sys
HERE = pathlib.Path(__file__).parent
KIT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else HERE.parent / "data" / "kit_hackathon_networking"
KIT = KIT / "csv"
if not KIT.is_dir():
    sys.exit(f"Kit CSVs not found at {KIT}. Pass the kit folder as an argument.")
def load(n): return list(csv.DictReader(open(KIT / f"{n}.csv", encoding="utf-8-sig")))
R, REL, H, E, Q = load("respuestas"), load("relaciones"), load("historial_laboral"), load("empresas"), load("cuestionario")
emp = {e["empresa_id"]: e for e in E}

adj = collections.defaultdict(set)
for r in REL:
    adj[r["persona_a"]].add(r["persona_b"]); adj[r["persona_b"]].add(r["persona_a"])

# who works where now
cur = collections.defaultdict(list)
for h in H:
    if h["actual"] == "Sí" and h["empresa_id"]:
        cur[h["empresa_id"]].append(h["persona_id"])

# target-company reachability
wanted = collections.Counter(); targets = []
funnel = dict(mentions=0, insider=0, direct=0, hop2=0)
for r in R:
    for t in r["p26_empresas_objetivo"].split(";"):
        m = re.search(r"\((E\d+)\)", t)
        if not m: continue
        e = m.group(1); wanted[e] += 1; funnel["mentions"] += 1
        ppl = [p for p in cur.get(e, []) if p != r["id"]]
        st = "none"
        if ppl:
            funnel["insider"] += 1; st = "insider"
            if any(p in adj[r["id"]] for p in ppl): funnel["direct"] += 1; st = "direct"
            elif any(adj[p] & adj[r["id"]] for p in ppl): funnel["hop2"] += 1; st = "hop2"
        targets.append(dict(p=r["id"], e=e, st=st))
top_wanted = [dict(id=e, name=emp[e]["nombre"], area=emp[e]["area"], desc=emp[e]["descripcion"], n=n,
                   inside=len(cur.get(e, []))) for e, n in wanted.most_common(20)]

# latent ex-colleagues: same company, overlapping dates
def ym(s, default):
    if not s: return default
    y, m = s.split("-"); return int(y) * 12 + int(m)
stints = collections.defaultdict(list)
for h in H:
    if h["empresa_id"]:
        stints[h["empresa_id"]].append((h["persona_id"], ym(h["inicio"], 0), ym(h["fin"], 2026 * 12 + 12)))
latent = set()
for e, L in stints.items():
    for i in range(len(L)):
        for j in range(i + 1, len(L)):
            a, b = L[i], L[j]
            if a[0] != b[0] and a[1] <= b[2] and b[1] <= a[2]:
                latent.add(tuple(sorted((a[0], b[0]))))
known = {tuple(sorted((r["persona_a"], r["persona_b"]))) for r in REL}
latent_stats = dict(pairs=len(latent), in_rel=len(latent & known))

# careers
byp = collections.defaultdict(list)
for h in H: byp[h["persona_id"]].append(h)
career = {}
for pid, L in byp.items():
    L.sort(key=lambda h: int(h["orden"]))
    areas = {h["area"] for h in L if h["area"]}
    career[pid] = dict(stages=len(L), abroad=any(h["ciudad"].startswith("Extranjero") for h in L),
                       areas=len(areas))

people = []
for r in R:
    d = dict(r); d["degree"] = len(adj[r["id"]]); d["career"] = career.get(r["id"], {})
    d["history"] = [dict(e=h["empresa"], p=h["puesto"], c=h["ciudad"], i=h["inicio"], f=h["fin"]) for h in byp[r["id"]]]
    people.append(d)

cols = [q for q in Q if q["tabla"] == "Respuestas"]
data = dict(people=people, rel=REL, funnel=funnel, top_wanted=top_wanted, latent=latent_stats,
            cols=[dict(c=q["columna"], q=q["pregunta_o_significado"]) for q in cols])
html = (HERE / "dashboard_template.html").read_text(encoding="utf-8")
(HERE / "dashboard.html").write_text(html.replace("/*__DATA__*/null", json.dumps(data, ensure_ascii=False)), encoding="utf-8")
print("ok", funnel, latent_stats)
