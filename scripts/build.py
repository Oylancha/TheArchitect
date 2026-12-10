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

JS_HEAD_SCRIPT = """<script>
        document.documentElement.classList.add('js');
    </script>"""

WHATSAPP_SVG = """<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M12.04 2a10 10 0 0 0-8.6 15.1L2 22l5.05-1.33A10 10 0 1 0 12.04 2m0 18.2a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-3 .79.8-2.92-.2-.31A8.2 8.2 0 1 1 12.04 20.2m4.5-6.14c-.25-.12-1.46-.72-1.69-.8s-.39-.12-.55.12-.63.8-.78.97-.29.19-.54.06a6.73 6.73 0 0 1-1.98-1.22 7.45 7.45 0 0 1-1.37-1.71c-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43s.16-.25.25-.41.04-.31-.02-.43c-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47a.9.9 0 0 0-.65.31 2.75 2.75 0 0 0-.86 2.04c0 1.2.87 2.36 1 2.52s1.71 2.61 4.14 3.66c.58.25 1.03.4 1.38.51.58.18 1.11.16 1.53.1.47-.07 1.46-.6 1.67-1.17s.21-1.07.15-1.17-.22-.16-.47-.28Z"/>
                    </svg>"""

ARROW_RIGHT_SVG = """<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M5 12h14m-6-6 6 6-6 6"/>
                    </svg>"""

ARROW_LEFT_SVG = """<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M19 12H5m6-6-6 6 6 6"/>
                    </svg>"""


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
    return f"https://wa.me/{number}?text={quote(message, safe='')}"


def read_image_dims(path: Path) -> tuple[int, int]:
    """Read width and height from JPEG/PNG/WebP/GIF headers using pure stdlib."""
    try:
        with open(path, "rb") as f:
            head = f.read(32)
            if head[:8] == b"\x89PNG\r\n\x1a\n" and len(head) >= 24:
                w, h = struct.unpack(">II", head[16:24])
                return w, h
            if head[:6] in (b"GIF87a", b"GIF89a"):
                w, h = struct.unpack("<HH", head[6:10])
                return w, h
            if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
                chunk = head[12:16]
                if chunk == b"VP8X" and len(head) >= 30:
                    w = 1 + int.from_bytes(head[24:27], "little")
                    h = 1 + int.from_bytes(head[27:30], "little")
                    return w, h
                if chunk == b"VP8L" and len(head) >= 25:
                    b0, b1, b2, b3 = head[21:25]
                    w = 1 + (((b1 & 0x3F) << 8) | b0)
                    h = 1 + (((b3 & 0x0F) << 10) | (b2 << 2) | ((b1 & 0xC0) >> 6))
                    return w, h
                if chunk == b"VP8 " and len(head) >= 30:
                    w, h = struct.unpack("<HH", head[26:30])
                    return w & 0x3FFF, h & 0x3FFF
            if head[:2] == b"\xff\xd8":
                f.seek(2)
                while True:
                    marker = f.read(1)
                    if not marker:
                        break
                    while marker == b"\xff":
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
        <nav class="nav-bar" aria-label="Основная навигация">
            <a href="index.html" class="wordmark" aria-label="{brand} На главную">{brand}</a>
            <div class="nav-actions">
                <a href="{projects_href}" class="nav-link">Проекты</a>
                <a href="{html.escape(wa_url)}" class="nav-link" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp {brand}">WhatsApp</a>
                <a href="{instagram_url}" class="nav-link" target="_blank" rel="noopener noreferrer" aria-label="Instagram {brand}">Instagram</a>
                <a href="#footer" class="nav-link">Контакты</a>
            </div>
        </nav>
    </header>"""


def footer_html(site: dict, wa_url: str) -> str:
    brand = html.escape(site["brand"])
    phone = html.escape(site["phone"])
    phone_href = html.escape(site["phoneHref"])
    instagram_url = html.escape(site["instagramUrl"])
    return f"""    <footer id="footer" class="site-footer">
        <div class="footer-inner">
            <div class="footer-brand">
                <h2>{brand}</h2>
                <p>&copy; 2026 {brand} Индивидуальное архитектурное проектирование.</p>
            </div>
            <div class="footer-contacts">
                <a href="{phone_href}" class="footer-phone">{phone}</a>
                <a href="{html.escape(wa_url)}" class="footer-link" target="_blank" rel="noopener noreferrer">WhatsApp</a>
                <a href="{instagram_url}" class="footer-link" target="_blank" rel="noopener noreferrer">Instagram</a>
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
        title = html.escape(p["title"])
        cards_html.append(f"""                <a href="project{pid}.html" class="card reveal" data-category="{html.escape(p['category'])}">
                    <div class="card-media">
                        <img src="{html.escape(cover['src'])}" width="{w}" height="{h}" alt="{title}" loading="lazy" decoding="async">
                    </div>
                    <div class="card-caption">
                        <h3>{title}</h3>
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
    <meta name="theme-color" content="#ffffff">
    <meta name="color-scheme" content="light">
    <title>{brand} | Архитектурное портфолио</title>
    <meta name="description" content="Индивидуальное проектирование частных домов, вилл и коммерческих зданий. Архитектурное портфолио {brand}">
    {FONT_LINKS}
    {JS_HEAD_SCRIPT}
    <link rel="stylesheet" href="assets/css/style.css">
</head>
<body>
{header_html(site, is_home=True, wa_url=general_wa)}

    <main>
        <section class="hero">
            <div class="hero-media">
                <img src="{html.escape(hero['src'])}" width="{hw}" height="{hh}" alt="{html.escape(hero['alt'])}" fetchpriority="high" decoding="async">
                <div class="hero-scrim" aria-hidden="true"></div>
            </div>
            <div class="container hero-inner">
                <div class="hero-copy">
                    <h1>Архитектура, выверенная до линии</h1>
                    <p>Индивидуальное проектирование частных домов, загородных резиденций и коммерческих объектов. Планировки, фасады и авторский надзор от {brand}</p>
                    <div class="hero-actions">
                        <a href="#projects" class="btn btn-hero-solid">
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
                        <h2>Проекты</h2>
                        <p class="section-lead">{proj_count} {proj_phrase}: частные дома, усадьбы и коммерческие здания с планировками и фасадами.</p>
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
    <meta name="theme-color" content="#ffffff">
    <meta name="color-scheme" content="light">
    <title>Проект №{pid} | {brand}</title>
    <meta name="description" content="{title}: проект №{pid} в портфолио {brand}">
    {FONT_LINKS}
    {JS_HEAD_SCRIPT}
    <link rel="stylesheet" href="assets/css/style.css">
</head>
<body>
{header_html(site, is_home=False, wa_url=project_wa)}

    <main class="project-main">
        <div class="container">
            <div class="project-topbar">
                <a href="index.html#projects" class="back-link">
                    {ARROW_LEFT_SVG}
                    <span>Назад к проектам</span>
                </a>
                <div class="project-meta-line">
                    <span>Проект №{pid:02d}</span>
                    <span>&middot;</span>
                    <span>{cat_label}</span>
                </div>
            </div>

            <div class="project-header">
                <h1>{title}</h1>
            </div>

            <section class="viewer-shell" aria-label="Галерея проекта и поэтажных планов">
                <div class="stage-viewport">
                    <button type="button" class="stage-arrow stage-arrow--prev" onclick="changeSlide(-1)" aria-label="Предыдущее изображение">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
                    </button>
                    <button type="button" class="stage-arrow stage-arrow--next" onclick="changeSlide(1)" aria-label="Следующее изображение">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
                    </button>

                    <div class="stage-slides">
{chr(10).join(slides_html)}
                    </div>
                </div>

                <div class="stage-toolbar">
                    <span id="stage-counter" class="stage-counter">1 / {count}</span>
                    <div class="stage-actions">
                        <button id="stage-download" type="button" class="hud-btn" aria-label="Скачать текущее изображение">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>
                            <span class="hud-btn-label">Скачать</span>
                        </button>
                        <button id="stage-expand" type="button" class="hud-btn" aria-label="Открыть просмотр с зумом">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
                            <span class="hud-btn-label">На весь экран</span>
                        </button>
                    </div>
                </div>

                <div class="filmstrip-row">
                    <div class="filmstrip" role="region" aria-label="Лента кадров">
{chr(10).join(thumbs_html)}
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
                        <a href="{html.escape(site['phoneHref'])}" class="btn btn-outline">
                            <span>Позвонить: {html.escape(site['phone'])}</span>
                        </a>
                        <a href="{html.escape(site['instagramUrl'])}" class="btn btn-outline" target="_blank" rel="noopener noreferrer">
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
            <span id="lightbox-counter" class="lightbox-meta">1 / {count}</span>
            <div class="lightbox-bar-group">
                <button id="lightbox-download" type="button" class="hud-btn" aria-label="Скачать фото">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>
                    <span class="hud-btn-label">Скачать</span>
                </button>
                <button id="lightbox-close" type="button" class="hud-btn" aria-label="Закрыть просмотр">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
                    <span>Закрыть</span>
                </button>
            </div>
        </div>

        <button id="lightbox-prev" type="button" class="lightbox-arrow lightbox-arrow--prev" aria-label="Предыдущий кадр">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
        </button>

        <div id="lightbox-canvas" class="lightbox-canvas is-fit">
            <img id="lightbox-img" class="lightbox-stage-img" src="{html.escape(imgs[0]['src'])}" alt="{title}">
        </div>

        <button id="lightbox-next" type="button" class="lightbox-arrow lightbox-arrow--next" aria-label="Следующий кадр">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
        </button>

        <div class="lightbox-bottombar">
            <div class="lightbox-bar-group" role="group" aria-label="Управление масштабом">
                <button id="lightbox-zoom-out" type="button" class="hud-btn" aria-label="Уменьшить">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.35-4.35M8 11h6"/></svg>
                </button>
                <button id="lightbox-zoom-reset" type="button" class="hud-btn" aria-label="Сбросить масштаб до 100%">
                    <span id="lightbox-zoom" class="zoom-readout">100%</span>
                </button>
                <button id="lightbox-zoom-in" type="button" class="hud-btn" aria-label="Увеличить">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.35-4.35M11 8v6M8 11h6"/></svg>
                </button>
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
