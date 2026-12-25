#!/usr/bin/env python3
"""Compute the category verdicts from market/evidence.json with the rules in market/CRITERIA.md.

  python3 tools/verdict.py            print the verdict
  python3 tools/verdict.py --write    also refresh the generated tables inside MARKET.md
  python3 tools/verdict.py --check    fail if the tables in MARKET.md are out of date
"""
import json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
NAMES = {"desk": "Desk organizers and desk stands", "gaming": "Gaming, controller and headset stands",
         "kitchen-bath": "Kitchen and bath helpers", "planters": "Planters", "cable": "Cable management"}


def judge(ev, strict=False):
    """strict: use only the buyer counts that two separate searches returned."""
    out = {}
    for cat in NAMES:
        rows = [r for r in ev["listings"] if r["category"] == cat and r["counted"] and r["paid"]
                and (not strict or r["seen_in_searches"] >= 2)]
        big = {r["seller"] for r in rows if r["buyers"] >= 20}
        limit = {"cults3d": 300, "etsy": 1000}
        earning = {re.sub(r" \(Etsy shop\)$", "", s["seller"]).lower() for s in ev["sellers"]
                   if s["category"] == cat and s["value"] >= limit[s["site"]]}
        dated = [d for d in ev["dated_2026"] if d["category"] == cat]
        priced = {r["seller"] for r in rows if (r["regular_price_usd_at_least"] or 0) >= 2.5 and r["buyers"] >= 1}
        answers = [len(big) >= 3, len(earning) >= 3, len(dated) >= 1, len(priced) >= 3]
        yes = sum(answers)
        out[cat] = {"answers": answers, "yes": yes, "verdict": "strong" if yes == 4 else "medium" if yes == 3 else "weak",
                    "buyers": sum(r["buyers"] for r in rows), "top": max((r["buyers"] for r in rows), default=0),
                    "n": (len(big), len(earning), len(dated), len(priced))}
    pool = [c for c in out if out[c]["verdict"] == "strong"]
    if len(pool) < 2:
        pool += sorted((c for c in out if out[c]["verdict"] == "medium"), key=lambda c: -out[c]["buyers"])
        pool = pool[:2]
    chosen = sorted(pool, key=lambda c: -out[c]["buyers"])[:2]
    return out, chosen


def verdict_table(ev):
    lines = []
    for strict in (False, True):
        res, chosen = judge(ev, strict)
        lines += ["**All counts as read**" if not strict else
                  "**Stricter: only buyer counts that two separate searches returned**", "",
                  "| Category | 1. Three listings with 20+ buyers | 2. Three sellers earning | 3. Buyer seen in 2026 | 4. Three listings at US$2.50+ | Verdict | Buyers on all counted listings | Best single listing |",
                  "|---|---|---|---|---|---|---|---|"]
        for cat in sorted(res, key=lambda c: (-res[c]["yes"], -res[c]["buyers"])):
            r = res[cat]
            cells = [("yes" if a else "no") + f" ({n})" for a, n in zip(r["answers"], r["n"])]
            mark = " → **chosen**" if cat in chosen else ""
            lines.append(f"| {NAMES[cat]} | " + " | ".join(cells) + f" | {r['verdict']}{mark} | {r['buyers']} | {r['top']} |")
        lines.append("")
    return "\n".join(lines).strip()


def listing_table(ev):
    rows = [r for r in ev["listings"] if r["counted"] and r["paid"]]
    rows.sort(key=lambda r: (-(r["buyers"] if r["buyers_kind"] == "downloads" else r["buyers"] / 1000), r["id"]))
    top = [r for r in rows if r["buyers_kind"] == "downloads"][:16]
    etsy = sorted((r for r in rows if r["site"] == "etsy" and r["price"] != "not seen"), key=lambda r: -r["buyers"])[:8]
    n = lambda v: "not seen" if v is None else f"{v:,}"
    a = ["| # | Listing (Cults3D) | Category | Price | Paid downloads | Views | Likes | Published | Seen in |", "|---|---|---|---|---|---|---|---|---|"]
    for i, r in enumerate(top, 1):
        a.append(f"| {i} | [{r['title']}]({r['url']}), {r['seller']} | {r['category']} | {r['price']} | **{r['buyers']}** | {n(r['views'])} | {n(r['likes'])} | {r['published'] or 'not seen'} | {r['seen_in_searches']} search{'es' if r['seen_in_searches'] > 1 else ''} |")
    shops = {re.sub(r" \(Etsy shop\)$", "", s["seller"]): s["value"] for s in ev["sellers"] if s["site"] == "etsy"}
    b = ["| # | Listing (Etsy) | Category | Price | Reviews of this item | Favorites | Sales of the whole shop |", "|---|---|---|---|---|---|---|"]
    for i, r in enumerate(etsy, len(top) + 1):
        b.append(f"| {i} | [{r['title']}]({r['url']}), {r['seller']} | {r['category']} | {r['price']} | **{r['buyers']}** | {n(r['favorites'])} | {n(shops.get(r['seller']))} |")
    return "\n".join(a) + "\n\n" + "\n".join(b)


def price_lines(ev, chosen):
    rows = [r for r in ev["listings"] if r["counted"] and r["paid"] and r["category"] in chosen and r["buyers_kind"] == "downloads"]
    total = sum(r["buyers"] for r in rows)
    mid = sum(r["buyers"] for r in rows if 1 <= r["regular_price_usd_at_least"] <= 3)
    over = [r for r in rows if r["regular_price_usd_at_least"] > 5]
    low = min(r["regular_price_usd_at_least"] for r in rows)
    out = f"In the two chosen categories, **{mid / total:.0%} of the {total} counted Cults3D downloads are of files priced from US$1 to US$3**. The cheapest file with buyers costs US${low:.2f}."
    for r in over:
        out += f" Only one costs more than US$5: {r['title']}, {r['price']}, {r['buyers']} downloads."
    return out


def put(text, name, body):
    pat = re.compile(rf"(<!-- {name}:start[^\n]*-->\n).*?(<!-- {name}:end -->)", re.S)
    if not pat.search(text):
        raise SystemExit(f"MARKET.md has no {name} block")
    return pat.sub(lambda m: m.group(1) + body + "\n" + m.group(2), text)


if __name__ == "__main__":
    ev = json.loads((HERE / "market" / "evidence.json").read_text())
    res, chosen = judge(ev)
    res2, chosen2 = judge(ev, True)
    print(verdict_table(ev))
    print("\nchosen:", ", ".join(chosen), "| stricter reading:", ", ".join(chosen2))
    if "--write" in sys.argv or "--check" in sys.argv:
        f = HERE / "MARKET.md"
        old = f.read_text()
        new = put(put(put(old, "listings", listing_table(ev)), "verdict", verdict_table(ev)), "prices", price_lines(ev, chosen))
        if "--write" in sys.argv:
            f.write_text(new)
        elif new != old:
            raise SystemExit("MARKET.md is out of date: run tools/verdict.py --write")
