#!/usr/bin/env python3
"""Generate index.html and project*.html from data/projects.json."""

import html
import json
import re
import struct
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "data" / "projects.json"

FONT_LINKS = """<link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Onest:wght@400;500;600&display=swap" rel="stylesheet">"""

THEME_HEAD_SCRIPT = """<script>
        document.documentElement.classList.add('js');
        (function () {
            try {
                var saved = localStorage.getItem('theme');
                var dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
                document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
            } catch (e) {}
        })();
    </script>"""

WORDMARK_SVG = """<svg class="wordmark-mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M12 2.5 20.5 7.2v9.6L12 21.5 3.5 16.8V7.2L12 2.5z"/>
                        <path d="M12 2.5v9.5m0 0 8.5-4.8M12 12 3.5 7.2"/>
                    </svg>"""

WHATSAPP_SVG = """<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 20.5l1.6-5.2A8.5 8.5 0 1 1 21 11.5z"/>
                        <path d="M9.5 9.2c.2-.4.5-.5.8-.5h.5c.2 0 .5.1.6.4l.7 1.6c.1.2.1.5-.1.7l-.5.6c-.1.1-.1.3 0 .5a6.6 6.6 0 0 0 2.7 2.7c.2.1.4.1.5 0l.6-.5c.2-.2.5-.2.7-.1l1.6.7c.3.1.4.4.4.6v.5c0 .3-.1.6-.5.8-.6.3-1.7.5-3.2-.1a10.5 10.5 0 0 1-4.8-4.8c-.6-1.5-.4-2.6-.1-3.2z"/>
                    </svg>"""

INSTAGRAM_SVG = """<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/>
                        <circle cx="12" cy="12" r="4.2"/>
                        <circle cx="17.4" cy="6.6" r="0.9" fill="currentColor" stroke="none"/>
                    </svg>"""

ARROW_RIGHT_SVG = """<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M5 12h14m-6-6 6 6-6 6"/>
                    </svg>"""

ARROW_LEFT_SVG = """<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M19 12H5m6-6-6 6 6 6"/>
                    </svg>"""

ARCH_BACKDROP = """<div class="arch-backdrop" aria-hidden="true">
        <div class="arch-figure arch-figure--cube">
            <svg viewBox="0 0 240 240" fill="none" stroke="currentColor" stroke-width="1">
                <polygon points="120,24 206,72 206,168 120,216 34,168 34,72" fill="var(--geo-fill)" vector-effect="non-scaling-stroke"/>
                <path d="M120 24v96m0 0 86-48M120 120 34 72m86 48v96" vector-effect="non-scaling-stroke"/>
                <polygon points="120,56 178,88 120,120 62,88" fill="var(--geo-fill-accent)" vector-effect="non-scaling-stroke"/>
            </svg>
        </div>
        <div class="arch-figure arch-figure--compass">
            <svg viewBox="0 0 260 260" fill="none" stroke="currentColor" stroke-width="1">
                <circle cx="130" cy="130" r="104" vector-effect="non-scaling-stroke"/>
                <circle cx="130" cy="130" r="64" stroke-dasharray="4 6" vector-effect="non-scaling-stroke"/>
                <rect x="56" y="56" width="148" height="148" fill="var(--geo-fill)" vector-effect="non-scaling-stroke"/>
                <path d="M14 130h232M130 14v232" vector-effect="non-scaling-stroke"/>
            </svg>
        </div>
        <div class="arch-figure arch-figure--truss">
            <svg viewBox="0 0 280 180" fill="none" stroke="currentColor" stroke-width="1">
                <polygon points="20,148 140,28 260,148" fill="var(--geo-fill)" vector-effect="non-scaling-stroke"/>
                <path d="M140 28v120M80 88v60M200 88v60M80 88l60 60M200 88l-60 60" vector-effect="non-scaling-stroke"/>
                <line x1="8" y1="148" x2="272" y2="148" vector-effect="non-scaling-stroke"/>
            </svg>
        </div>
        <div class="arch-figure arch-figure--plan">
            <svg viewBox="0 0 240 240" fill="none" stroke="currentColor" stroke-width="1">
                <path d="M36 36h168v72h-84v96H36z" fill="var(--geo-fill)" vector-effect="non-scaling-stroke"/>
                <path d="M36 108h84m0-72v72m-42 42a42 42 0 0 1 42 42" vector-effect="non-scaling-stroke"/>
                <path d="M22 26v20M12 36h20" vector-effect="non-scaling-stroke"/>
            </svg>
        </div>
        <div class="arch-figure arch-figure--cantilever">
            <svg viewBox="0 0 220 140" fill="none" stroke="currentColor" stroke-width="1">
                <rect x="18" y="34" width="184" height="30" fill="var(--geo-fill-accent)" vector-effect="non-scaling-stroke"/>
                <rect x="44" y="64" width="96" height="54" fill="var(--geo-fill)" vector-effect="non-scaling-stroke"/>
                <line x1="12" y1="118" x2="208" y2="118" vector-effect="non-scaling-stroke"/>
            </svg>
        </div>
    </div>"""


def plural_ru(n: int, one: str, few: str, many: str) -> str:
    n_abs = abs(int(n))
    mod100 = n_abs % 100
    mod10 = n_abs % 10
    if 11 <= mod100 <= 14:
        return many
    if mod10 == 1:
        return one
    if 2 <= mod10 <= 4:
        return few
    return many


def plural_frames(n: int) -> str:
    return f"{n} {plural_ru(n, 'кадр', 'кадра', 'кадров')}"


def wa_link(number: str, message: str) -> str:
    return f"https://wa.me/{number}?text={quote(message)}"


def read_image_dims(file_path: Path) -> tuple[int, int]:
    """Read image width and height from PNG, GIF, JPEG, or WebP headers without external deps."""
    try:
        with open(file_path, "rb") as f:
            head = f.read(32)
            if len(head) < 10:
                return 1600, 900

            # PNG
            if head[:8] == b"\x89PNG\r\n\x1a\n" and len(head) >= 24:
                return struct.unpack(">II", head[16:24])

            # GIF
            if head[:6] in (b"GIF87a", b"GIF89a"):
                return struct.unpack("<HH", head[6:10])

            # WebP
            if head[:4] == b"RIFF" and head[8:12] == b"WEBP" and len(head) >= 30:
                chunk = head[12:16]
                if chunk == b"VP8X":
                    w = 1 + int.from_bytes(head[24:27], "little")
                    h = 1 + int.from_bytes(head[27:30], "little")
                    return w, h
                if chunk == b"VP8 " and len(head) >= 30:
                    w = struct.unpack("<H", head[26:28])[0] & 0x3FFF
                    h = struct.unpack("<H", head[28:30])[0] & 0x3FFF
                    return w, h
                if chunk == b"VP8L" and len(head) >= 25:
                    b0, b1, b2, b3 = head[21:25]
                    w = 1 + (b0 | ((b1 & 0x3F) << 8))
                    h = 1 + (((b1 & 0xC0) >> 6) | (b2 << 2) | ((b3 & 0x0F) << 10))
                    return w, h

            # JPEG
            if head[:2] == b"\xff\xd8":
                f.seek(2)
                while True:
                    byte = f.read(1)
                    if not byte:
                        break
                    while byte == b"\xff":
                        marker = f.read(1)
                        if not marker:
                            return 1600, 900
                        if marker != b"\xff":
                            break
                    else:
                        continue
                    m = marker[0]
                    if m in (0xD8, 0xD9, 0x00) or (0xD0 <= m <= 0xD7):
                        continue
                    seg_len_bytes = f.read(2)
                    if len(seg_len_bytes) < 2:
                        break
                    seg_len = struct.unpack(">H", seg_len_bytes)[0]
                    if m in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                        sof = f.read(5)
                        if len(sof) == 5:
                            h, w = struct.unpack(">HH", sof[1:5])
                            return w, h
                        break
                    if seg_len < 2:
                        break
                    f.seek(seg_len - 2, 1)
    except OSError:
        pass
    return 1600, 900


def resolve_dims(img: dict) -> tuple[int, int]:
    if "width" in img and "height" in img and img["width"] and img["height"]:
        return int(img["width"]), int(img["height"])
    return read_image_dims(ROOT / img["src"])


def header_html(site: dict, is_home: bool, wa_url: str) -> str:
    brand = html.escape(site["brand"])
    projects_href = "#projects" if is_home else "index.html#projects"
    instagram_url = html.escape(site["instagramUrl"])
    return f"""    <header class="site-header">
        <nav class="nav-capsule" aria-label="Основная навигация">
            <a href="index.html" class="wordmark" aria-label="{brand} На главную">
                {WORDMARK_SVG}
                <span>{brand}</span>
            </a>
            <div class="nav-actions">
                <a href="{projects_href}" class="nav-link">Проекты</a>
                <a href="{html.escape(wa_url)}" class="nav-link" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp {brand}">
                    {WHATSAPP_SVG}
                    <span class="nav-link-label">WhatsApp</span>
                </a>
                <a href="{instagram_url}" class="nav-link" target="_blank" rel="noopener noreferrer" aria-label="Instagram {brand}">
                    {INSTAGRAM_SVG}
                    <span class="nav-link-label">Instagram</span>
                </a>
                <a href="#footer" class="nav-link">Контакты</a>
                <button id="theme-toggle" class="icon-btn" type="button" aria-label="Переключить тему" aria-pressed="false">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
                </button>
            </div>
        </nav>
    </header>"""


def footer_html(site: dict, wa_url: str) -> str:
    brand = html.escape(site["brand"])
    phone = html.escape(site["phone"])
    phone_href = html.escape(site["phoneHref"])
    instagram_url = html.escape(site["instagramUrl"])
    return f"""    <footer id="footer" class="site-footer">
        <div class="footer-glass">
            <div class="footer-brand">
                <h2>{brand}</h2>
                <p>&copy; 2026 {brand} Индивидуальное архитектурное проектирование.</p>
            </div>
            <div class="footer-contacts">
                <a href="{phone_href}" class="footer-phone">{phone}</a>
                <a href="{html.escape(wa_url)}" class="btn btn-glass" target="_blank" rel="noopener noreferrer">
                    {WHATSAPP_SVG}
                    <span>WhatsApp</span>
                </a>
                <a href="{instagram_url}" class="btn btn-glass" target="_blank" rel="noopener noreferrer">
                    {INSTAGRAM_SVG}
                    <span>Instagram</span>
                </a>
            </div>
        </div>
    </footer>"""


def build_index(data: dict) -> None:
    site = data["site"]
    projects = data["projects"]
    categories = data["categories"]
    brand = html.escape(site["brand"])
    general_wa = wa_link(site["whatsappNumber"], "Здравствуйте! Хочу обсудить архитектурный проект.")
    hero = site["heroImage"]
    hw, hh = resolve_dims(hero)

    cards_html = []
    for p in projects:
        pid = p["id"]
        imgs = p.get("images") or []
        cover = imgs[0] if imgs else hero
        w, h = resolve_dims(cover)
        count = len(imgs)
        title = html.escape(p["title"])
        summary = html.escape(p["summary"])
        cards_html.append(f"""                <a href="project{pid}.html" class="card reveal" data-category="{html.escape(p['category'])}">
                    <div class="card-media">
                        <img src="{html.escape(cover['src'])}" width="{w}" height="{h}" alt="{title}" loading="lazy" decoding="async">
                    </div>
                    <div class="card-body">
                        <div class="card-meta">
                            <span class="card-index">Проект №{pid:02d}</span>
                            <span class="card-frames">{plural_frames(count)}</span>
                        </div>
                        <h3>{title}</h3>
                        <p class="card-summary">{summary}</p>
                        <span class="card-action">
                            <span>Смотреть проект</span>
                            {ARROW_RIGHT_SVG}
                        </span>
                    </div>
                </a>""")

    filter_buttons = []
    for cat in categories:
        cid = cat["id"]
        cnt = len(projects) if cid == "all" else sum(1 for p in projects if p["category"] == cid)
        pressed = "true" if cid == "all" else "false"
        filter_buttons.append(f"""                        <button type="button" class="filter-btn" data-filter="{html.escape(cid)}" aria-pressed="{pressed}">
                            <span>{html.escape(cat['label'])}</span>
                            <span class="filter-count">{cnt}</span>
                        </button>""")

    proj_count = len(projects)
    proj_phrase = plural_ru(proj_count, "архитектурное решение", "архитектурных решения", "архитектурных решений")

    page = f"""<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
    <meta name="theme-color" content="#eef2f7">
    <meta name="color-scheme" content="light dark">
    <title>{brand} | Архитектурное портфолио</title>
    <meta name="description" content="Индивидуальное проектирование частных домов, вилл и коммерческих зданий. Архитектурное портфолио {brand}">
    {FONT_LINKS}
    {THEME_HEAD_SCRIPT}
    <link rel="stylesheet" href="assets/css/style.css">
</head>
<body>
    {ARCH_BACKDROP}
{header_html(site, is_home=True, wa_url=general_wa)}

    <main>
        <section class="hero">
            <div class="hero-media">
                <img src="{html.escape(hero['src'])}" width="{hw}" height="{hh}" alt="{html.escape(hero['alt'])}" fetchpriority="high" decoding="async">
                <div class="hero-scrim" aria-hidden="true"></div>
            </div>
            <div class="container hero-inner">
                <div class="hero-glass-sheet">
                    <h1>Архитектура, выверенная до линии</h1>
                    <p>Индивидуальное проектирование частных домов, загородных резиденций и коммерческих объектов. Планировки, фасады и авторский надзор от {brand}</p>
                    <div class="hero-actions">
                        <a href="#projects" class="btn btn-primary">
                            <span>Смотреть проекты</span>
                            {ARROW_RIGHT_SVG}
                        </a>
                        <a href="{html.escape(general_wa)}" class="btn btn-hero-ghost" target="_blank" rel="noopener noreferrer">
                            {WHATSAPP_SVG}
                            <span>Написать в WhatsApp</span>
                        </a>
                    </div>
                </div>
            </div>
        </section>

        <section id="projects" class="portfolio-section">
            <div class="container">
                <div class="section-header">
                    <div>
                        <h2>Реализованные и концептуальные проекты</h2>
                        <p class="section-lead">{proj_count} {proj_phrase}: от компактных коттеджей с мансардой до многоуровневого апарт-отеля с чертежами и поэтажными планами.</p>
                    </div>
                    <div class="filter-dock" role="group" aria-label="Фильтр проектов по типу">
{chr(10).join(filter_buttons)}
                    </div>
                </div>

                <div class="gallery">
{chr(10).join(cards_html)}
                </div>
            </div>
        </section>
    </main>

{footer_html(site, general_wa)}
    <script src="assets/js/script.js"></script>
</body>
</html>
"""
    (ROOT / "index.html").write_text(page, encoding="utf-8")


def render_brief(brief: dict) -> str:
    parts = [f'                <p class="brief-lead">{html.escape(brief.get("lead", ""))}</p>']
    for sec in brief.get("sections", []):
        parts.append('                <div class="brief-group">')
        parts.append(f'                    <h2>{html.escape(sec["title"])}</h2>')
        if sec.get("note"):
            parts.append(f'                    <p class="brief-sub">{html.escape(sec["note"])}</p>')
        if sec.get("items"):
            parts.append('                    <ul class="brief-list">')
            for item in sec["items"]:
                if ":" in item:
                    term, desc = item.split(":", 1)
                    parts.append(f'                        <li><strong>{html.escape(term.strip())}:</strong> {html.escape(desc.strip())}</li>')
                else:
                    parts.append(f'                        <li>{html.escape(item)}</li>')
            parts.append('                    </ul>')
        parts.append('                </div>')
    for cl in brief.get("closing", []):
        parts.append(f'                <p class="brief-closing">{html.escape(cl)}</p>')
    return "\n".join(parts)


def build_project_page(site: dict, projects: list, p: dict, idx: int) -> None:
    pid = p["id"]
    brand = html.escape(site["brand"])
    title = html.escape(p["title"])
    cat_label = html.escape(p["categoryLabel"])
    imgs = p.get("images") or [site["heroImage"]]
    count = len(imgs)
    project_wa = wa_link(site["whatsappNumber"], f"Здравствуйте! Интересует Проект №{pid:02d}: {p['title']}")

    slides_html = []
    thumbs_html = []
    for i, img in enumerate(imgs):
        w, h = resolve_dims(img)
        active_cls = " active" if i == 0 else ""
        prio = ' fetchpriority="high"' if i == 0 else ' loading="lazy"'
        alt = f"{p['title']}, изображение {i + 1} из {count}"
        slides_html.append(
            f'                    <img src="{html.escape(img["src"])}" width="{w}" height="{h}" class="slide{active_cls}" alt="{html.escape(alt)}"{prio} decoding="async">'
        )
        aria_curr = "true" if i == 0 else "false"
        thumbs_html.append(
            f'                    <button type="button" class="thumb-btn" aria-current="{aria_curr}" aria-label="Показать кадр {i + 1}">'
            f'<img src="{html.escape(img["src"])}" width="{w}" height="{h}" alt="" loading="lazy" decoding="async"></button>'
        )

    spec_rows = [{"label": "Проект", "value": f"№{pid:02d}"}, {"label": "Материалы", "value": plural_frames(count)}] + p.get("specs", [])
    specs_html = "\n".join(
        f'                    <div class="spec-row"><dt>{html.escape(row["label"])}</dt><dd>{html.escape(row["value"])}</dd></div>'
        for row in spec_rows
    )

    prev_p = projects[(idx - 1) % len(projects)]
    next_p = projects[(idx + 1) % len(projects)]

    page = f"""<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
    <meta name="theme-color" content="#eef2f7">
    <meta name="color-scheme" content="light dark">
    <title>Проект №{pid} | {brand}</title>
    <meta name="description" content="{title}: проект №{pid} в портфолио {brand}">
    {FONT_LINKS}
    {THEME_HEAD_SCRIPT}
    <link rel="stylesheet" href="assets/css/style.css">
</head>
<body>
    {ARCH_BACKDROP}
{header_html(site, is_home=False, wa_url=project_wa)}

    <main class="project-main">
        <div class="container">
            <div class="project-topbar">
                <a href="index.html#projects" class="back-link">
                    {ARROW_LEFT_SVG}
                    <span>Назад к проектам</span>
                </a>
                <div class="project-tag-group">
                    <span class="meta-pill meta-pill--mono">Проект №{pid:02d}</span>
                    <span class="meta-pill">{cat_label}</span>
                </div>
            </div>

            <div class="project-header">
                <h1>{title}</h1>
            </div>

            <section class="viewer-shell" aria-label="Галерея проекта и поэтажных планов">
                <div class="stage-viewport">
                    <div class="stage-hud-top">
                        <span id="stage-counter" class="stage-counter">1 / {count}</span>
                        <div class="stage-actions">
                            <button id="stage-download" type="button" class="hud-btn" aria-label="Скачать текущее изображение (клавиша E)">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>
                                <span class="hud-btn-label">Скачать</span>
                            </button>
                            <button id="stage-expand" type="button" class="hud-btn" aria-label="Открыть просмотр с зумом (клавиша F)">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
                                <span class="hud-btn-label">Зум и экран</span>
                            </button>
                        </div>
                    </div>

                    <button type="button" class="stage-arrow stage-arrow--prev" onclick="changeSlide(-1)" aria-label="Предыдущее изображение (клавиша A)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
                    </button>
                    <button type="button" class="stage-arrow stage-arrow--next" onclick="changeSlide(1)" aria-label="Следующее изображение (клавиша D)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
                    </button>

                    <div class="stage-slides">
{chr(10).join(slides_html)}
                    </div>
                </div>

                <div class="filmstrip-row">
                    <div class="filmstrip" role="region" aria-label="Лента кадров">
{chr(10).join(thumbs_html)}
                    </div>
                    <div class="shortcut-hints" aria-label="Быстрые клавиши просмотра">
                        <span class="hint-item"><kbd class="keycap">A</kbd><kbd class="keycap">D</kbd><span>кадры</span></span>
                        <span class="hint-item"><kbd class="keycap">W</kbd><kbd class="keycap">S</kbd><span>зум</span></span>
                        <span class="hint-item"><kbd class="keycap">F</kbd><span>экран</span></span>
                        <span class="hint-item"><kbd class="keycap">E</kbd><span>скачать</span></span>
                    </div>
                </div>
            </section>

            <div class="brief-layout">
                <article class="brief-article">
{render_brief(p.get("brief", {}))}
                </article>

                <aside class="brief-aside" aria-label="Параметры проекта">
                    <h2>Спецификация проекта</h2>
                    <dl class="spec-dl">
{specs_html}
                    </dl>
                    <div class="aside-actions">
                        <a href="{html.escape(project_wa)}" class="btn btn-primary" target="_blank" rel="noopener noreferrer">
                            {WHATSAPP_SVG}
                            <span>Обсудить в WhatsApp</span>
                        </a>
                        <a href="{html.escape(site['phoneHref'])}" class="btn btn-glass">
                            <span>Позвонить: {html.escape(site['phone'])}</span>
                        </a>
                        <a href="{html.escape(site['instagramUrl'])}" class="btn btn-glass" target="_blank" rel="noopener noreferrer">
                            {INSTAGRAM_SVG}
                            <span>Instagram</span>
                        </a>
                    </div>
                </aside>
            </div>

            <nav class="project-pager" aria-label="Навигация между проектами">
                <a href="project{prev_p['id']}.html" class="pager-link">
                    <span class="pager-dir">{ARROW_LEFT_SVG}<span>Проект №{prev_p['id']:02d}</span></span>
                    <span class="pager-title">{html.escape(prev_p['title'])}</span>
                </a>
                <a href="project{next_p['id']}.html" class="pager-link pager-link--next">
                    <span class="pager-dir"><span>Проект №{next_p['id']:02d}</span>{ARROW_RIGHT_SVG}</span>
                    <span class="pager-title">{html.escape(next_p['title'])}</span>
                </a>
            </nav>
        </div>
    </main>

    <div id="lightbox" class="lightbox" role="dialog" aria-modal="true" aria-hidden="true" aria-label="Полноэкранный просмотр чертежей и визуализаций">
        <div class="lightbox-topbar">
            <div class="lightbox-pill lightbox-meta">
                <span id="lightbox-counter">1 / {count}</span>
            </div>
            <div class="lightbox-pill">
                <button id="lightbox-download" type="button" class="hud-btn" aria-label="Скачать фото (клавиша E)">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>
                    <span class="hud-btn-label">Скачать</span>
                </button>
                <button id="lightbox-close" type="button" class="hud-btn" aria-label="Закрыть просмотр (Esc)">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
                    <span>Закрыть</span>
                </button>
            </div>
        </div>

        <button id="lightbox-prev" type="button" class="lightbox-arrow lightbox-arrow--prev" aria-label="Предыдущий кадр (клавиша A)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
        </button>

        <div id="lightbox-canvas" class="lightbox-canvas is-fit">
            <img id="lightbox-img" class="lightbox-stage-img" src="{html.escape(imgs[0]['src'])}" alt="{title}">
        </div>

        <button id="lightbox-next" type="button" class="lightbox-arrow lightbox-arrow--next" aria-label="Следующий кадр (клавиша D)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
        </button>

        <div class="lightbox-bottombar">
            <div class="lightbox-pill" role="group" aria-label="Управление масштабом">
                <button id="lightbox-zoom-out" type="button" class="hud-btn" aria-label="Уменьшить (клавиша S или минус)">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.35-4.35M8 11h6"/></svg>
                </button>
                <button id="lightbox-zoom-reset" type="button" class="hud-btn" aria-label="Сбросить масштаб до 100% (клавиша R)">
                    <span id="lightbox-zoom" class="zoom-readout">100%</span>
                </button>
                <button id="lightbox-zoom-in" type="button" class="hud-btn" aria-label="Увеличить (клавиша W или плюс)">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.35-4.35M11 8v6M8 11h6"/></svg>
                </button>
            </div>
            <div class="shortcut-hints lightbox-pill">
                <span class="hint-item"><kbd class="keycap">A</kbd><kbd class="keycap">D</kbd><span>листать</span></span>
                <span class="hint-item"><kbd class="keycap">W</kbd><kbd class="keycap">S</kbd><span>или скролл: зум</span></span>
                <span class="hint-item"><kbd class="keycap">E</kbd><span>скачать</span></span>
            </div>
        </div>
    </div>

{footer_html(site, project_wa)}
    <script src="assets/js/script.js"></script>
</body>
</html>
"""
    (ROOT / f"project{pid}.html").write_text(page, encoding="utf-8")


def main() -> None:
    with open(DATA_PATH, encoding="utf-8") as f:
        data = json.load(f)
    build_index(data)
    projects = data["projects"]
    expected = set()
    for idx, project in enumerate(projects):
        build_project_page(data["site"], projects, project, idx)
        expected.add(f"project{project['id']}.html")

    for path in ROOT.glob("project*.html"):
        if re.fullmatch(r"project\d+\.html", path.name) and path.name not in expected:
            path.unlink()

    print(f"Built index.html and {len(projects)} project pages from data/projects.json.")


if __name__ == "__main__":
    main()
