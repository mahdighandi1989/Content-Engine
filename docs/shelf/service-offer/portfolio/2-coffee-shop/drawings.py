"""شکل راهنمای ۲۰ محصول، کشیده از روی اندازه‌های کاتالوگ سازنده. عکس محصول نیست و روی خودش هم همین نوشته شده است.

    python3 drawings.py            همه، در fa/img و ar/img
    python3 drawings.py VDN-02-B   فقط یکی، در fa/img

هر تابع یک محصول را به میلی‌متر می‌کشد: x از چپ، y از بالا. پهنا و بلندی همان عدد کاتالوگ است، پس نسبت‌ها درست‌اند.
"""
import json, math, subprocess, sys, tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
TOOLS = HERE.parents[1] / "tools"
FA = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")

DEFS = """<defs>
<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf8f3"/><stop offset="1" stop-color="#ece4d8"/></linearGradient>
<linearGradient id="black" x1="0" x2="1"><stop offset="0" stop-color="#1c1c1f"/><stop offset=".22" stop-color="#4a4a50"/><stop offset=".5" stop-color="#2a2a2e"/><stop offset="1" stop-color="#131315"/></linearGradient>
<linearGradient id="steel" x1="0" x2="1"><stop offset="0" stop-color="#8d959b"/><stop offset=".18" stop-color="#eef0f1"/><stop offset=".45" stop-color="#b4bbc0"/><stop offset=".7" stop-color="#e3e6e8"/><stop offset="1" stop-color="#7f878d"/></linearGradient>
<linearGradient id="white" x1="0" x2="1"><stop offset="0" stop-color="#d9d9d6"/><stop offset=".25" stop-color="#ffffff"/><stop offset=".7" stop-color="#f1f1ee"/><stop offset="1" stop-color="#c9c9c5"/></linearGradient>
<linearGradient id="grey" x1="0" x2="1"><stop offset="0" stop-color="#a9aaa7"/><stop offset=".3" stop-color="#dcdcd8"/><stop offset="1" stop-color="#a1a29e"/></linearGradient>
<linearGradient id="wood" x1="0" x2="1"><stop offset="0" stop-color="#6d4326"/><stop offset=".3" stop-color="#94613a"/><stop offset=".65" stop-color="#7d4e2c"/><stop offset="1" stop-color="#593419"/></linearGradient>
<linearGradient id="olive" x1="0" x2="1"><stop offset="0" stop-color="#a8743f"/><stop offset=".4" stop-color="#d09a5c"/><stop offset="1" stop-color="#96622f"/></linearGradient>
<linearGradient id="glass" x1="0" x2="1"><stop offset="0" stop-color="#9fb9c4" stop-opacity=".55"/><stop offset=".12" stop-color="#ffffff" stop-opacity=".75"/><stop offset=".3" stop-color="#dfebef" stop-opacity=".3"/><stop offset=".8" stop-color="#dfebef" stop-opacity=".3"/><stop offset="1" stop-color="#8eabb7" stop-opacity=".6"/></linearGradient>
<linearGradient id="coffee" x1="0" x2="1"><stop offset="0" stop-color="#3a1b0c"/><stop offset=".25" stop-color="#7a3f1c"/><stop offset="1" stop-color="#351808"/></linearGradient>
<linearGradient id="paper" x1="0" x2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e9e6df"/></linearGradient>
<pattern id="mesh" width="2.4" height="2.4" patternUnits="userSpaceOnUse"><path d="M0 0L2.4 2.4M2.4 0L0 2.4" stroke="#8b8d8c" stroke-width=".35"/></pattern>
</defs>"""
GL = 'stroke="#86a2ae" stroke-width=".9"'
P = lambda d, fill, extra="": f'<path d="{d}" fill="{fill}" {extra}/>'
R = lambda x, y, w, h, r, fill, extra="": f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" {extra}/>'
L = lambda d, c, w, o=1: f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" opacity="{o}"/>'
El = lambda x, y, rx, ry, fill, extra="": f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{fill}" {extra}/>'


def ribs(x0, x1, y0, b0, b1, y1, n, c, w, o, twist=.45):
    """شیارهای مارپیچ روی بدنهٔ مخروطی: بالا از x0 تا x1، پایین از b0 تا b1"""
    s = ""
    for i in range(n):
        a = math.pi * (i + .5) / n
        top, bot, mid = (x0 + x1) / 2 - math.cos(a) * (x1 - x0) / 2, (b0 + b1) / 2 - math.cos(min(math.pi, a + twist)) * (b1 - b0) / 2, (y0 + y1) / 2
        s += L(f"M{top:.1f} {y0} Q{(top * .52 + bot * .48) + 4:.1f} {mid:.1f} {bot:.1f} {y1}", c, w, o)
    return s


def neo():
    cone = "M0 5 L128 5 L84 73 L44 73 Z"
    return (P(cone, "url(#black)") + ribs(1, 127, 6, 45, 83, 72, 30, "#8f8f97", .7, .55, .7) + El(64, 5, 64, 5, "#0d0d0f", 'stroke="#5a5a61" stroke-width="1"') +
            R(43, 72, 42, 13, 3, "#222226") + R(17, 84, 94, 7, 3.5, "url(#black)") + R(41, 91, 46, 12, 3, "#1b1b1e"))


def tritan():
    return (L("M106 16 C132 8 142 30 128 46 C120 56 106 58 92 50", "#a9bfc8", 6, .9) + L("M106 16 C132 8 142 30 128 46 C120 56 106 58 92 50", "#ffffff", 2.4, .8) + P("M0 4 L116 4 L78 80 L38 80 Z", "url(#glass)", GL) +
            ribs(1, 115, 5, 39, 77, 79, 13, "#7f9ba7", 1.5, .75) + El(58, 4, 58, 4, "#f7fbfc", GL + ' fill-opacity=".7"') + R(6, 81, 104, 7, 3.5, "url(#glass)", GL) + R(36, 88, 44, 14, 3, "url(#glass)", GL))


def suiren():
    leaf = "M-5 0 C-15 -26 -15 -64 1 -90 C13 -64 13 -26 5 0 Z"
    far = P(leaf, "#55555c", 'fill-opacity=".42" stroke="#2b2b30" stroke-width=".8"')
    near = P(leaf, "#2f2f35", 'fill-opacity=".62" stroke="#17171a" stroke-width=".9"') + L("M0 -6 C-5 -30 -4 -58 1 -80", "#a9a9b2", .9, .6)
    back = "".join(f'<g transform="translate({65 + a * .5} 90) rotate({a})">{far}</g>' for a in (-22, -8, 8, 22))
    front = "".join(f'<g transform="translate({65 + a * .5} 91) rotate({a})">{near}</g>' for a in (-31, -15, 0, 15, 31))
    return P("M30 22 L100 22 L72 84 L58 84 Z", "url(#paper)", 'opacity=".9"') + back + front + R(43, 82, 44, 11, 4, "#1d1d20") + R(5, 93, 120, 6, 3, "url(#black)") + R(43, 99, 44, 9, 3, "#1b1b1e")


def pegasus():
    marks = "".join(L(f"M{29 * (51 - i * 11) / 64 + 1.5:.1f} {54 - i * 11} h{9 if i % 2 else 13}", "#5f7b87", 1.2, .9) for i in range(4))
    return (L("M102 14 L124 14 Q125 15 124 20 L118 56 Q117 60 112 60 L90 60", "#a9bfc8", 6.5, .9) + L("M102 14 L124 14 Q125 15 124 20 L118 56 Q117 60 112 60 L90 60", "#ffffff", 2.4, .8) + P("M0 3 L111 3 L82 67 L29 67 Z", "url(#glass)", GL) +
            ribs(24, 110, 4, 44, 81, 66, 9, "#7f9ba7", 1.4, .7, .3) + marks + El(55.5, 3, 55.5, 3, "#f7fbfc", GL + ' fill-opacity=".7"') + R(4, 68, 103, 7, 3.5, "url(#glass)", GL) + R(33, 75, 45, 12, 3, "url(#glass)", GL) +
            El(47, 81, 2.4, 2.4, "#5f7b87") + El(64, 81, 2.4, 2.4, "#5f7b87"))


def metal():
    return (L("M108 14 C128 4 146 14 142 32 C139 44 128 46 118 40", "#8d959b", 5) + L("M108 14 C128 4 146 14 142 32 C139 44 128 46 118 40", "#eef0f1", 1.8) + P("M0 5 L120 5 L76 70 L44 70 Z", "url(#steel)", 'stroke="#7b8389" stroke-width=".8"') +
            ribs(2, 118, 6, 45, 75, 69, 11, "#5f676d", 3, .75, .8) + ribs(4, 117, 6, 46, 74, 69, 11, "#ffffff", 1.1, .8, .8) + El(60, 5, 60, 5, "#c9ced2", 'stroke="#7b8389" stroke-width="1"') +
            R(12, 70, 96, 8, 4, "#2e2f31") + R(40, 78, 40, 12, 3, "#232425"))


def sheets(outline, crimp, n, w):
    one = P(outline, "url(#paper)", 'stroke="#bdb6a8" stroke-width="1"') + L(crimp, "#c9c2b3", 1.6, .9)
    return "".join(f'<g transform="translate({i * 10} {i * -5}) rotate({i * 3} {w / 2} 90)">{one}</g>' for i in reversed(range(n)))


meteor = lambda: '<g transform="translate(6 14)">' + sheets("M4 24 Q80 -8 156 24 L88 146 Q80 154 72 146 Z", "M14 28 L78 143", 4, 160) + "</g>"
wedge = lambda: '<g transform="translate(6 20)">' + sheets("M6 6 Q80 -4 154 6 L118 112 L42 112 Z", "M16 10 L50 106 L112 106", 4, 160) + "</g>"


def pegserver():
    body = "M24 34 C22 62 1 92 2 128 Q3 150 24 150 L84 150 Q105 150 106 128 C107 92 86 62 84 34 Z"
    return (P("M7 104 C3 114 2 122 2 128 Q3 150 24 150 L84 150 Q105 150 106 128 C106 122 105 114 101 104 Z", "url(#coffee)", 'opacity=".92"') + P(body, "url(#glass)", GL) + "".join(L(f"M84 {140 - i * 15} h{10 if i % 2 else 6}", "#f3ede4" if i < 3 else "#6b8591", 1.4) for i in range(6)) +
            L("M92 27 L134 27 Q147 28 148 44 L150 96", "#1d1d20", 13) + L("M96 24 L133 24", "#5a5a61", 2, .8) + R(12, 20, 84, 19, 4, "url(#black)") + R(20, 9, 68, 12, 4, "#2b2b2f") + R(28, 0, 18, 10, 3, "#1d1d20") + R(62, 0, 18, 10, 3, "#1d1d20"))


def oliveserver():
    g = "".join(L(f"M{104 + i * 3} {29 + i * 5} L{162 + i * 4} {27 + i * 8}", "#8a5a2b", .8, .6) for i in range(3))
    return (P("M14 86 L6 102 Q0 121 20 121 L108 121 Q128 121 122 102 L114 86 Z", "url(#coffee)", 'opacity=".92"') + P("M38 32 L6 102 Q0 121 20 121 L108 121 Q128 121 122 102 L90 32 Z", "url(#glass)", GL) + P("M92 20 L168 14 Q176 14 177 22 L182 76 Q182 84 174 82 Q168 80 166 72 L160 42 L94 38 Z", "url(#olive)", 'stroke="#7c5128" stroke-width=".8"') + g +
            R(33, 24, 62, 11, 3, "url(#steel)") + R(28, 11, 72, 13, 5, "url(#olive)", 'stroke="#7c5128" stroke-width=".8"') + R(54, 0, 20, 12, 5, "url(#olive)", 'stroke="#7c5128" stroke-width=".8"') + L("M34 17 Q64 13 94 18", "#8a5a2b", .8, .6))


def bottle(top, square):
    r, w = (12, 90) if square else (9, 87)
    H, y = (320, 104) if square else (300, 100)
    neck = f"M0 {y + 10} C0 {y - 22} {w * .3:.0f} {y - 18} {w * .32:.0f} {y - 46} L{w * .32:.0f} 14 L{w * .68:.0f} 14 L{w * .68:.0f} {y - 46} C{w * .7:.0f} {y - 18} {w} {y - 22} {w} {y + 10} Z"
    return (R(1, y + 34, w - 2, H - y - 34, r, "url(#coffee)", 'opacity=".9"') + R(1, y, w - 2, H - y, r, "url(#glass)", GL) + R(w * .2, y + 8, w * .6, 118, 5, "#e8e6e0", 'opacity=".85"') + R(w * .2, y + 8, w * .6, 118, 5, "url(#mesh)", 'stroke="#6d6e6c" stroke-width="1.6"') +
            L(f"M{w / 2} {y + 10} V{y + 124}", "#6d6e6c", 1.6) + P(neck, f"url(#{top})") + R(w * .29, 0, w * .42, 18, 4, f"url(#{top})", 'stroke="#00000033" stroke-width=".8"'))


def rise():
    return (L("M98 44 C140 36 142 56 140 80 L136 130 C134 146 118 148 96 142", "#a9bfc8", 8, .9) + L("M98 44 C140 36 142 56 140 80 L136 130 C134 146 118 148 96 142", "#ffffff", 3, .8) + P("M11 120 L20 288 Q21 300 32 300 L76 300 Q87 300 88 288 L97 120 Z", "url(#coffee)", 'opacity=".9"') +
            P("M-1 18 L108 18 L88 288 Q87 300 76 300 L32 300 Q21 300 20 288 L8 34 Z", "url(#glass)", GL) + P("M25 30 L83 30 L77 196 L31 196 Z", "#2a2a2e", 'opacity=".5"') + P("M25 30 L83 30 L77 196 L31 196 Z", "url(#mesh)", 'stroke="#1d1d20" stroke-width="2.4"') + L("M54 32 V194", "#1d1d20", 2.4) + R(29, 194, 50, 10, 3, "#1d1d20") +
            P("M4 16 L104 16 L100 32 L10 32 Z", "url(#black)") + L("M24 16 C26 2 82 2 84 16", "#1d1d20", 6))


def minipot():
    return (L("M80 34 C128 28 138 48 132 78 C128 104 112 118 96 122", "#1d1d20", 12) + L("M88 31 C124 28 132 48 127 76", "#5a5a61", 2, .7) + P("M10 112 L2 190 Q2 208 20 208 L76 208 Q94 208 93 190 L85 112 Z", "url(#coffee)", 'opacity=".9"') + P("M14 40 L82 40 L93 190 Q94 208 76 208 L20 208 Q2 208 2 190 Z", "url(#glass)", GL) +
            R(26, 60, 44, 88, 4, "#e8e6e0", 'opacity=".8"') + R(26, 60, 44, 88, 4, "url(#mesh)", 'stroke="#232326" stroke-width="2.2"') + R(26, 144, 44, 8, 3, "#1d1d20") + R(9, 38, 78, 26, 5, "url(#black)") + P("M12 38 C10 18 26 10 48 10 C70 10 86 18 84 38 Z", "#2b2b2f") + R(36, 2, 24, 9, 4, "#1d1d20"))


def kettle():
    return (L("M160 40 C196 24 218 36 209 62 C203 80 196 92 200 108", "#8d959b", 8) + L("M160 40 C196 24 218 36 209 62 C203 80 196 92 200 108", "#f2f4f5", 2.6) + L("M78 122 C40 128 28 106 30 84 C32 62 22 48 4 46", "#8d959b", 10) + L("M78 120 C44 125 32 104 33 84 C34 62 24 46 6 44", "#eef0f1", 3) +
            P("M86 40 C80 54 80 62 78 70 C70 80 72 90 68 100 C58 112 62 128 62 134 Q62 140 70 140 L170 140 Q177 140 177 134 C177 128 180 112 170 100 C167 90 168 80 161 70 C159 62 158 54 152 40 Z", "url(#steel)", 'stroke="#7b8389" stroke-width=".8"') + L("M79 70 Q119 78 160 70 M69 100 Q119 110 169 100", "#7b8389", 1.4, .7) +
            P("M84 40 C86 28 152 28 154 40 Z", "url(#steel)", 'stroke="#7b8389" stroke-width=".8"') + R(114, 20, 10, 12, 2, "#8d959b") + P("M102 10 Q102 0 119 0 Q136 0 136 10 Q136 22 119 22 Q102 22 102 10 Z", "#232325"))


def polaris():
    seg = 'font-family="DejaVu Sans Mono" fill="#eaf3ff" direction="ltr"'
    return R(0, 0, 127, 165, 6, "#17171a") + R(0, 0, 127, 122, 6, "url(#black)") + L("M4 124 H123", "#000000", 1.5) + f'<text x="12" y="150" font-size="15" {seg}>0:00</text><text x="68" y="150" font-size="15" {seg}>0.0 g</text>' + El(9, 159, 1.4, 1.4, "#6d6d75") + El(118, 159, 1.4, 1.4, "#6d6d75")


def dripscale():
    seg = 'font-family="DejaVu Sans Mono" fill="#20261c" direction="ltr"'
    return (R(0, 0, 120, 190, 5, "#1b1b1e") + R(0, 0, 120, 128, 5, "url(#black)") + L("M3 130 H117", "#000000", 1.5) + R(28, 143, 64, 26, 3, "#b9c3a8") + f'<text x="32" y="161" font-size="12.5" {seg}>00:00</text><text x="75" y="161" font-size="12.5" {seg}>0g</text>' +
            "".join(R(x, 149, 15, 14, 2, "none", 'stroke="#8b8b93" stroke-width=".9"') for x in (6.5, 98.5)))


def cube():
    g = "".join(L(f"M3 {72 + i * 9} Q42 {69 + i * 9 + (i % 3) * 2} 82 {73 + i * 9}", "#4c2d15", .7, .5) for i in range(5))
    return (R(0, 62, 85, 98, 3, "url(#wood)") + g + R(6, 118, 73, 34, 2, "url(#wood)", 'stroke="#472a13" stroke-width="1.6"') + El(42.5, 135, 5, 5, "#4c2d15") + R(8, 52, 69, 11, 4, "#1d1d20") + R(37, 32, 11, 22, 2, "url(#steel)") + L("M42 36 L104 40 L150 26", "#a5acb1", 5) + L("M42 35 L104 39 L150 25", "#f2f4f5", 1.6) +
            P("M142 26 L144 2 Q151 -3 158 2 L160 26 Q151 31 142 26 Z", "url(#wood)", 'stroke="#472a13" stroke-width=".8"'))


def grinder():
    dial = "".join(L(f"M{5 + i * 5} {126 if i % 3 else 123} V131", "#e9e9ec", .8, .9) for i in range(10))
    return (R(0, 34, 55, 182, 5, "url(#black)") + R(1.5, 42, 52, 62, 3, "#101012", 'opacity=".55"') + L("M0 108 H55 M0 118 H55 M0 135 H55", "#6a6a72", 1) + dial + El(27.5, 121, 1.3, 1.3, "#ffffff") + R(3, 26, 49, 9, 3, "#2b2b2f") + R(20, 8, 15, 19, 3, "url(#steel)") +
            L("M28 16 L92 16 C120 16 122 40 146 32 L158 24", "#9da4a9", 6) + L("M28 14.5 L92 14.5 C121 14.5 124 38 146 30", "#f4f5f6", 1.8) + El(164, 16, 16, 15, "url(#wood)", 'stroke="#472a13" stroke-width=".8"'))


def tumbler():
    return P("M1 13 L73 13 L66 141 Q65 149 57 149 L17 149 Q9 149 8 141 Z", "url(#black)") + R(0, 6, 74, 9, 3, "url(#steel)") + R(5, 0, 64, 8, 3, "#1d1d20") + L("M14 20 L20 138", "#77777f", 1.6, .5)


def mug():
    return (L("M84 34 C114 29 119 48 116 72 C113 94 101 102 84 100", "#c9c9c5", 13) + L("M84 34 C114 29 119 48 116 72 C113 94 101 102 84 100", "#ffffff", 8.5) + R(0, 9, 89, 119, 12, "url(#white)", 'stroke="#b9b9b4" stroke-width=".8"') + R(3, 1, 83, 10, 4, "#cfd8dc", 'stroke="#93a3aa" stroke-width=".9" fill-opacity=".9"') + R(3, 9, 83, 3, 1, "#a7adb0"))


#            تابع، پهنا، بلندی، برچسب پهنا و بلندی، و اندازه‌ای که در این نما دیده نمی‌شود
W, H, D, DIA = "عرض", "ارتفاع", "عمق", "قطر"
DRAW = {
    "VDN-02-B": (neo, 128, 103, DIA, H, None), "VDTA-02-T": (tritan, 137, 102, W, H, (D, 116)), "VDSU-02-TB": (suiren, 130, 108, W, H, (D, 125)), "PED-02-T": (pegasus, 126, 87, W, H, (D, 111)),
    "O-VDM-02-HSV": (metal, 145, 90, W, H, (D, 120)), "VCF-02-50-MT": (meteor, 200, 175, None, None, None), "PEF-02-100W": (wedge, 200, 140, None, None, None), "PES-02-B": (pegserver, 156, 150, W, H, (D, 108)),
    "VCWN-60-OV": (oliveserver, 182, 121, W, H, (D, 128)), "FIC-70-B": (lambda: bottle("black", False), 87, 300, W, H, (D, 84)), "KAC-110-PGR": (lambda: bottle("grey", True), 90, 320, W, H, (D, 90)), "CBR-12-B": (rise, 142, 300, W, H, (D, 108)),
    "MCPN-7-B": (minipot, 138, 208, W, H, (D, 94)), "O-VKB-70-HSV": (kettle, 215, 140, W, H, (D, 115)), "CST-2000-B": (polaris, 127, 165, W, D, (H, 27)), "VSTN-2000B": (dripscale, 120, 190, W, D, (H, 29)),
    "CMCB-2": (cube, 160, 160, W, H, (D, 85)), "CGP-2-B": (grinder, 180, 216, W, H, (D, 55)), "CTF-350-B": (tumbler, 74, 149, W, H, (D, 77)), "CMG-470-W": (mug, 124, 128, W, H, (D, 89)),
}
COUNT = {"VCF-02-50-MT": ("۵۰ برگ", "50 ورقة"), "PEF-02-100W": ("۱۰۰ برگ", "100 ورقة")}
AR = {W: "العرض", H: "الارتفاع", D: "العمق", DIA: "القطر"}


def svg(sku, lang):
    f, w, h, lw, lh, third = DRAW[sku]
    n = lambda v: str(v).translate(FA) if lang == "fa" else str(v)
    name = lambda k: k if lang == "fa" else AR[k]
    mm = "میلی‌متر" if lang == "fa" else "ملم"
    k = min(700 / w, 690 / h)
    x, y = 600 - w * k / 2 + (45 if lh else 0), 560 - h * k / 2
    right, bottom = x + w * k, y + h * k
    ink, line = "#3d3a36", "#9b8f80"
    text = lambda a, b, s, size=31, anchor="middle", c=ink, more="": f'<text x="{a:.0f}" y="{b:.0f}" font-size="{size}" text-anchor="{anchor}" fill="{c}" direction="rtl" {more}>{s}</text>'
    s = f'<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 1200 1200" font-family="Vazirmatn, Noto Naskh Arabic, sans-serif">{DEFS}<rect width="1200" height="1200" fill="url(#bg)"/>'
    if sku not in COUNT and lh == H: s += f'<ellipse cx="{x + w * k * .47:.0f}" cy="{bottom:.0f}" rx="{w * k * .5:.0f}" ry="15" fill="#6b5a45" opacity=".22"/>'
    s += f'<g transform="translate({x:.1f} {y:.1f}) scale({k:.4f})">{f()}</g>'
    if lw:
        q = bottom + 52
        s += f'<path d="M{x:.0f} {q:.0f} H{right:.0f} M{x:.0f} {q - 13:.0f} v26 M{right:.0f} {q - 13:.0f} v26" stroke="{line}" stroke-width="2.5"/>' + text((x + right) / 2, q + 45, f"{name(lw)} {n(w)} {mm}")
        q = x - 48
        s += f'<path d="M{q:.0f} {y:.0f} V{bottom:.0f} M{q - 13:.0f} {y:.0f} h26 M{q - 13:.0f} {bottom:.0f} h26" stroke="{line}" stroke-width="2.5"/>' + text(q - 24, (y + bottom) / 2, f"{name(lh)} {n(h)} {mm}", more=f'transform="rotate(-90 {q - 24:.0f} {(y + bottom) / 2:.0f})"')
        if third: s += text(600, 1108, f"{name(third[0])} {n(third[1])} {mm}", 27, c="#6f675d")
    else: s += text(600, 1010, COUNT[sku][lang == "ar"], 52, more='font-weight="700"')
    note = "شکل راهنما از روی اندازه‌های کاتالوگ سازنده؛ عکس محصول نیست" if lang == "fa" else "رسم توضيحي حسب مقاسات كتالوج الشركة، وليس صورة للمنتج"
    if sku in COUNT: note = "شکل راهنما؛ عکس محصول نیست" if lang == "fa" else "رسم توضيحي، وليس صورة للمنتج"
    tag = "نمونه" if lang == "fa" else "نموذج"
    s += text(600, 1166, note, 24, c="#857b6e") + f'<rect x="1040" y="36" width="124" height="50" rx="25" fill="#8c1c13"/>' + text(1102, 71, tag, 27, c="#ffffff")
    return s + f'<text x="40" y="70" font-size="26" fill="#857b6e" font-family="DejaVu Sans" direction="ltr">{sku}</text></svg>'


def build(sku, lang):
    out = HERE / lang / "img" / f"{sku}.jpg"
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as d:
        page, png = Path(d) / "a.html", Path(d) / "a.png"
        page.write_text(f'<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="{(TOOLS / "page.css").as_uri()}"><style>html,body{{margin:0;padding:0;background:#fff}}svg{{display:block}}</style>{svg(sku, lang)}', encoding="utf-8")
        subprocess.run(["node", str(TOOLS / "page.js"), str(page), str(png), "1200", "1200"], check=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(png), "-vf", "scale=1000:1000:flags=lanczos", "-q:v", "3", str(out)], check=True)


if __name__ == "__main__":
    from concurrent.futures import ThreadPoolExecutor
    want = [(s, "fa") for s in sys.argv[1:]] or [(s, l) for l in ("fa", "ar") for s in DRAW if l == "fa" or s in json.loads((HERE / "ar-skus.json").read_text())]
    with ThreadPoolExecutor(3) as ex: list(ex.map(lambda a: build(*a), want))
    print(len(want), "شکل ساخته شد")
