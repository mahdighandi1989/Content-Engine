#!/usr/bin/env python3
"""یک فایل مارک‌داون فارسی یا عربی را به PDF یک‌صفحه‌ای تبدیل می‌کند.   python3 tools/guide.py <in.md> <out.pdf>

فقط آنچه این پک لازم دارد: سرتیتر، بند، فهرست، جدول، جعبهٔ کد، نقل‌قول، درشت، کد درون خط، و عکس در خطی جدا: ![زیرنویس](نشانی نسبت به همین فایل). لینک فقط نوشته‌اش می‌ماند.
"""
import html, re, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent


def inline(s):
    s = html.escape(s, quote=False)
    s = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", s)
    s = re.sub(r"`([^`]+)`", r"<code>\1</code>", s)
    return re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", s)


def convert(md, base=Path(".")):
    o, L, i = [], re.sub(r"<!--.*?-->\n?", "", md, flags=re.S).split("\n"), 0
    cells = lambda r: [inline(c.strip()) for c in r.strip().strip("|").split("|")]
    while i < len(L):
        s = L[i]
        if s.startswith("```"):
            j = i + 1
            while not L[j].startswith("```"): j += 1
            o.append("<pre>" + html.escape("\n".join(L[i + 1:j])) + "</pre>"); i = j + 1; continue
        if s.startswith("|"):
            rows = []
            while i < len(L) and L[i].startswith("|"): rows.append(cells(L[i])); i += 1
            o.append("<table><thead><tr>" + "".join(f"<th>{c}</th>" for c in rows[0]) + "</tr></thead>" + "".join("<tr>" + "".join(f"<td>{c}</td>" for c in r) + "</tr>" for r in rows[2:]) + "</table>"); continue
        m = re.match(r"(#+) (.*)", s)
        if m: n = min(len(m[1]), 3); o.append(f"<h{n}>{inline(m[2])}</h{n}>"); i += 1; continue
        if re.match(r"(-|[0-9۰-۹]+\.) ", s):
            tag, items = ("ul" if s[0] == "-" else "ol"), []
            while i < len(L) and re.match(r"(-|[0-9۰-۹]+\.) ", L[i]): items.append(inline(re.sub(r"^(-|[0-9۰-۹]+\.) ", "", L[i]))); i += 1
            o.append(f"<{tag}>" + "".join(f"<li>{x}</li>" for x in items) + f"</{tag}>"); continue
        m = re.match(r"!\[([^\]]*)\]\(([^)]+)\)$", s)
        if m: o.append(f'<figure><img src="{(base / m[2]).resolve().as_uri()}"><figcaption>{inline(m[1])}</figcaption></figure>'); i += 1; continue
        if s.startswith("> "): o.append(f'<div class="note">{inline(s[2:])}</div>'); i += 1; continue
        if s.strip(): o.append(f"<p>{inline(s)}</p>")
        i += 1
    return "\n".join(o)


if __name__ == "__main__":
    src, out = Path(sys.argv[1]), Path(sys.argv[2])
    md = src.read_text(encoding="utf-8")
    lang = "ar" if re.search(r"-ar\.md$", src.name) else "fa"
    tmp = out.with_suffix(".tmp.html")
    tmp.write_text(f'<!doctype html><html lang="{lang}" dir="rtl"><meta charset="utf-8"><title>{re.search(r"# (.*)", md)[1]}</title><link rel="stylesheet" href="{(HERE / "page.css").as_uri()}"><body class="guide">{convert(md, src.parent)}', encoding="utf-8")
    subprocess.run(["node", str(HERE / "page.js"), str(tmp), str(out)], check=True); tmp.unlink()
    n = subprocess.run(["pdfinfo", str(out)], capture_output=True, text=True).stdout
    print(f"{out}: {re.search(r'Pages:\s+(\d+)', n)[1]} صفحه")
