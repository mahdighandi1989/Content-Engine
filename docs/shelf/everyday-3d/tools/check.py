#!/usr/bin/env python3
"""Run the checks named in FEATURES.json.

  python3 tools/check.py              every automatic check
  python3 tools/check.py M01 D02      only these
  python3 tools/check.py --flip ...   also turn "passes" to true for the checks that passed
"""
import json, re, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE / "tools"))
REPO = Path(subprocess.run(["git", "rev-parse", "--show-toplevel"], cwd=HERE, capture_output=True, text=True).stdout.strip())
REL = HERE.relative_to(REPO).as_posix()
CHECKS = {}


def check(fid):
    return lambda f: CHECKS.setdefault(fid, f)


def need(ok, why):
    if not ok:
        raise AssertionError(why)


def git(*args):
    r = subprocess.run(["git", *args], cwd=REPO, capture_output=True, text=True)
    need(r.returncode == 0, f"git {args[0]}: {r.stderr.strip()}")
    return r.stdout


def market():
    import verdict
    ev = json.loads((HERE / "market/evidence.json").read_text())
    return verdict, ev, (HERE / "MARKET.md").read_text()


def section(text, title):
    m = re.search(rf"^## {re.escape(title)}\n(.*?)(?=^## |\Z)", text, re.S | re.M)
    need(m, f"MARKET.md has no section '{title}'")
    return m.group(1)


# ---------------------------------------------------------------- market
@check("M01")
def _():
    _, ev, md = market()
    rows = re.findall(r"^\| \d+ \| \[[^\]]+\]\((https://(?:cults3d\.com|www\.etsy\.com)/[^)]+)\), ([^|]+)\| [\w-]+ \| ([^|]+)\| \*\*([\d,]+)\*\*", md, re.M)
    need(len(rows) >= 10, f"only {len(rows)} complete listing rows")
    need(len({r[0] for r in rows}) == len(rows), "a listing appears twice")
    need("25 December 2026" in md and ev["read_on"] == "2026-12-25", "read date missing")
    return f"{len(rows)} listings with link, seller, price and buyers"


@check("M02")
def _():
    v, ev, md = market()
    need(v.put(v.put(md, "listings", v.listing_table(ev)), "verdict", v.verdict_table(ev)) == md, "tables differ from the evidence")
    for r in ev["listings"]:
        need(r["url"].startswith("https://") and r["seen_in_searches"] >= 1, f"{r['id']} has no source")
        for k in ("price", "buyers"):
            need(r[k] not in (None, ""), f"{r['id']} has an empty {k}")
    return f"tables equal the {len(ev['listings'])} evidence rows"


@check("M03")
def _():
    v, ev, md = market()
    rules = git("log", "--format=%h %cI", "--reverse", "--", f"{REL}/market/CRITERIA.md").split("\n")[0]
    changed = [l for l in git("log", "--format=%h", "--", f"{REL}/market/CRITERIA.md").split() if l]
    need(len(changed) == 1, "the criteria changed after they were fixed")
    res, _ = v.judge(ev)
    why = section(md, "Why not the other three")
    for cat, r in res.items():
        if r["verdict"] == "weak":
            need(f"{v.NAMES[cat]}: **dropped**" in why, f"{cat} is weak but not dropped")
    return f"criteria fixed in {rules.split()[0]}; weak ones dropped: " + ", ".join(c for c in res if res[c]["verdict"] == "weak")


@check("M04")
def _():
    v, ev, md = market()
    _, chosen = v.judge(ev)
    head = md.split("\n\n")[1].lower()
    for cat in v.NAMES:
        named = v.NAMES[cat].lower() in head.split("**")[1]
        need(named == (cat in chosen), f"{cat}: MARKET.md and the script disagree")
    return "chosen: " + ", ".join(chosen)


@check("M05")
def _():
    _, _, md = market()
    points = re.findall(r"^- \*\*.+", section(md, "What could make this fail"), re.M)
    need(len(points) >= 4, "fewer than four reasons")
    need(sum(bool(re.search(r"\d", p)) for p in points) >= 3, "the reasons lack numbers")
    return f"{len(points)} reasons"


# ---------------------------------------------------------------- guards
@check("G01")
def _():
    base = git("merge-base", "HEAD", "origin/main").strip()
    files = git("diff", "--name-only", base).split("\n") + git("ls-files", "--others", "--exclude-standard").split("\n")
    out = [f for f in files if f and not f.startswith(REL + "/")]
    need(not out, f"changed outside the folder: {out[:5]}")
    return f"every change is inside {REL}"


@check("G02")
def _():
    path = f"{REL}/FEATURES.json"
    versions = [json.loads(git("show", f"{c}:{path}")) for c in git("log", "--reverse", "--format=%h", "--", path).split()]
    versions.append(json.loads((HERE / "FEATURES.json").read_text()))
    for old, new in zip(versions, versions[1:]):
        need(new["rule"] == old["rule"], "the rule changed")
        for a, b in zip(old["features"], new["features"]):
            need({**a, "passes": 0} == {**b, "passes": 0}, f"{a['id']} was edited")
            need(b["passes"] or not a["passes"], f"{a['id']} went back to false")
        need(len(new["features"]) >= len(old["features"]), "an entry was removed")
    ids = [f["id"] for f in versions[-1]["features"]]
    need(len(ids) == len(set(ids)), "an id is used twice")
    return f"{len(versions)} versions, {len(ids)} features"


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    failed, passed = [], []
    for fid in args or sorted(CHECKS):
        if fid not in CHECKS:
            print(f"{fid}  no automatic check"); failed.append(fid); continue
        try:
            print(f"{fid}  pass  {CHECKS[fid]()}"); passed.append(fid)
        except Exception as e:
            print(f"{fid}  FAIL  {type(e).__name__}: {e}"); failed.append(fid)
    if "--flip" in sys.argv:
        f = HERE / "FEATURES.json"
        text = f.read_text()
        for fid in passed:
            text = re.sub(rf'(\{{"id": "{fid}".*"passes": )false', r"\1true", text)
        f.write_text(text)
    sys.exit(bool(failed))
