# -*- coding: utf-8 -*-
"""Возвращает фотографии в карточки портфолио для тех сайтов, что уже сняты."""
import json
import os
import re


def key(u):
    return re.sub(r"^https?://(www\.)?", "", u.strip()).rstrip("/")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "images", "portfolio")
SITES = json.load(open(os.path.join(ROOT, "tools", "sites.json"), encoding="utf-8"))
PAGES = [("portfolio.html", "", "ru"), ("index.html", "", "ru"),
         ("en/portfolio.html", "../", "en"), ("en/index.html", "../", "en")]

CARD = ('<div class="case-img pan" data-tall="{p}images/portfolio/{s}-full.webp">'
        '<picture><source srcset="{p}images/portfolio/{s}.webp" type="image/webp">'
        '<img src="{p}images/portfolio/{s}.jpg" data-fallback="{p}images/portfolio/{s}.jpg" '
        'alt="{a}" width="960" height="600" loading="lazy" decoding="async"></picture></div>')


def ready():
    out = {}
    for s in SITES:
        a = os.path.join(IMG, s["slug"] + ".webp")
        b = os.path.join(IMG, s["slug"] + "-full.webp")
        if os.path.exists(a) and os.path.exists(b):
            out[key(s["url"])] = s
    return out


def main():
    have = ready()
    print("готовых съёмок: %d из %d" % (len(have), len(SITES)))
    if not have:
        return
    total = 0
    for page, pref, lang in PAGES:
        p = os.path.join(ROOT, page)
        if not os.path.exists(p):
            continue
        s = open(p, encoding="utf-8").read()
        n = 0

        def rep(m):
            nonlocal n
            block = m.group(0)
            url = m.group(1)
            site = have.get(key(url))
            if not site or 'class="case-img empty"' not in block:
                return block
            tail = " — site by Anuken" if lang == "en" else " — сайт от Anuken"
            card = CARD.format(p=pref, s=site["slug"], a=site["name"] + tail)
            n += 1
            return block.replace('<div class="case-img empty"></div>', card, 1)

        s = re.sub(r'<article class="card case-card"[^>]*onclick="window\.open\(\'([^\']+)\''
                   r'.*?</article>', rep, s, flags=re.S)
        if n:
            open(p, "w", encoding="utf-8").write(s)
        print("%-20s фотографий вставлено: %d" % (page, n))
        total += n
    print("всего карточек с фотографиями: %d" % total)


if __name__ == "__main__":
    main()
