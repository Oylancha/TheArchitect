(function (root) {
  'use strict';

  const FONT_LINKS = `<link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Onest:wght@400;500;600&display=swap" rel="stylesheet">`;

  const THEME_HEAD_SCRIPT = `<script>
        document.documentElement.classList.add('js');
        (function () {
            try {
                var saved = localStorage.getItem('theme');
                var dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
                document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
            } catch (e) {}
        })();
    </script>`;

  const WORDMARK_SVG = `<svg class="wordmark-mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M12 2.5 20.5 7.2v9.6L12 21.5 3.5 16.8V7.2L12 2.5z"/>
                        <path d="M12 2.5v9.5m0 0 8.5-4.8M12 12 3.5 7.2"/>
                    </svg>`;

  const WHATSAPP_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 20.5l1.6-5.2A8.5 8.5 0 1 1 21 11.5z"/>
                        <path d="M9.5 9.2c.2-.4.5-.5.8-.5h.5c.2 0 .5.1.6.4l.7 1.6c.1.2.1.5-.1.7l-.5.6c-.1.1-.1.3 0 .5a6.6 6.6 0 0 0 2.7 2.7c.2.1.4.1.5 0l.6-.5c.2-.2.5-.2.7-.1l1.6.7c.3.1.4.4.4.6v.5c0 .3-.1.6-.5.8-.6.3-1.7.5-3.2-.1a10.5 10.5 0 0 1-4.8-4.8c-.6-1.5-.4-2.6-.1-3.2z"/>
                    </svg>`;

  const INSTAGRAM_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/>
                        <circle cx="12" cy="12" r="4.2"/>
                        <circle cx="17.4" cy="6.6" r="0.9" fill="currentColor" stroke="none"/>
                    </svg>`;

  const ARROW_RIGHT_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M5 12h14m-6-6 6 6-6 6"/>
                    </svg>`;

  const ARROW_LEFT_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M19 12H5m6-6-6 6 6 6"/>
                    </svg>`;

  const ARCH_BACKDROP = `<div class="arch-backdrop" aria-hidden="true">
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
    </div>`;

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;');
  }

  function pluralRu(n, one, few, many) {
    const nAbs = Math.abs(parseInt(n, 10) || 0);
    const mod100 = nAbs % 100;
    const mod10 = nAbs % 10;
    if (mod100 >= 11 && mod100 <= 14) return many;
    if (mod10 === 1) return one;
    if (mod10 >= 2 && mod10 <= 4) return few;
    return many;
  }

  function pluralFrames(n) {
    return `${n} ${pluralRu(n, 'кадр', 'кадра', 'кадров')}`;
  }

  function waLink(number, message) {
    return `https://wa.me/${number}?text=${encodeURIComponent(message).replace(/!/g, '%21')}`;
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function headerHtml(site, isHome, waUrl) {
    const brand = escapeHtml(site.brand);
    const projectsHref = isHome ? '#projects' : 'index.html#projects';
    const instagramUrl = escapeHtml(site.instagramUrl);
    return `    <header class="site-header">
        <nav class="nav-capsule" aria-label="Основная навигация">
            <a href="index.html" class="wordmark" aria-label="${brand} На главную">
                ${WORDMARK_SVG}
                <span>${brand}</span>
            </a>
            <div class="nav-actions">
                <a href="${projectsHref}" class="nav-link">Проекты</a>
                <a href="${escapeHtml(waUrl)}" class="nav-link" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp ${brand}">
                    ${WHATSAPP_SVG}
                    <span class="nav-link-label">WhatsApp</span>
                </a>
                <a href="${instagramUrl}" class="nav-link" target="_blank" rel="noopener noreferrer" aria-label="Instagram ${brand}">
                    ${INSTAGRAM_SVG}
                    <span class="nav-link-label">Instagram</span>
                </a>
                <a href="#footer" class="nav-link">Контакты</a>
                <button id="theme-toggle" class="icon-btn" type="button" aria-label="Переключить тему" aria-pressed="false">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
                </button>
            </div>
        </nav>
    </header>`;
  }

  function footerHtml(site, waUrl) {
    const brand = escapeHtml(site.brand);
    const phone = escapeHtml(site.phone);
    const phoneHref = escapeHtml(site.phoneHref);
    const instagramUrl = escapeHtml(site.instagramUrl);
    return `    <footer id="footer" class="site-footer">
        <div class="footer-glass">
            <div class="footer-brand">
                <h2>${brand}</h2>
                <p>&copy; 2026 ${brand} Индивидуальное архитектурное проектирование.</p>
            </div>
            <div class="footer-contacts">
                <a href="${phoneHref}" class="footer-phone">${phone}</a>
                <a href="${escapeHtml(waUrl)}" class="btn btn-glass" target="_blank" rel="noopener noreferrer">
                    ${WHATSAPP_SVG}
                    <span>WhatsApp</span>
                </a>
                <a href="${instagramUrl}" class="btn btn-glass" target="_blank" rel="noopener noreferrer">
                    ${INSTAGRAM_SVG}
                    <span>Instagram</span>
                </a>
            </div>
        </div>
    </footer>`;
  }

  function buildIndexHtml(data) {
    const site = data.site;
    const projects = data.projects;
    const categories = data.categories;
    const brand = escapeHtml(site.brand);
    const generalWa = waLink(site.whatsappNumber, 'Здравствуйте! Хочу обсудить архитектурный проект.');
    const hero = site.heroImage;
    const hw = hero.width || 3888;
    const hh = hero.height || 2430;

    const cardsHtml = projects.map((p) => {
      const pid = p.id;
      const imgs = p.images || [];
      const cover = imgs[0] || hero;
      const w = cover.width || 1600;
      const h = cover.height || 900;
      const count = imgs.length;
      const title = escapeHtml(p.title);
      const summary = escapeHtml(p.summary);
      return `                <a href="project${pid}.html" class="card reveal" data-category="${escapeHtml(p.category)}">
                    <div class="card-media">
                        <img src="${escapeHtml(cover.src)}" width="${w}" height="${h}" alt="${title}" loading="lazy" decoding="async">
                    </div>
                    <div class="card-body">
                        <div class="card-meta">
                            <span class="card-index">Проект №${pad2(pid)}</span>
                            <span class="card-frames">${pluralFrames(count)}</span>
                        </div>
                        <h3>${title}</h3>
                        <p class="card-summary">${summary}</p>
                        <span class="card-action">
                            <span>Смотреть проект</span>
                            ${ARROW_RIGHT_SVG}
                        </span>
                    </div>
                </a>`;
    });

    const filterButtons = categories.map((cat) => {
      const cid = cat.id;
      const cnt = cid === 'all' ? projects.length : projects.filter((p) => p.category === cid).length;
      const pressed = cid === 'all' ? 'true' : 'false';
      return `                        <button type="button" class="filter-btn" data-filter="${escapeHtml(cid)}" aria-pressed="${pressed}">
                            <span>${escapeHtml(cat.label)}</span>
                            <span class="filter-count">${cnt}</span>
                        </button>`;
    });

    const projCount = projects.length;
    const projPhrase = pluralRu(projCount, 'архитектурное решение', 'архитектурных решения', 'архитектурных решений');

    return `<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
    <meta name="theme-color" content="#eef2f7">
    <meta name="color-scheme" content="light dark">
    <title>${brand} | Архитектурное портфолио</title>
    <meta name="description" content="Индивидуальное проектирование частных домов, вилл и коммерческих зданий. Архитектурное портфолио ${brand}">
    ${FONT_LINKS}
    ${THEME_HEAD_SCRIPT}
    <link rel="stylesheet" href="assets/css/style.css">
</head>
<body>
    ${ARCH_BACKDROP}
${headerHtml(site, true, generalWa)}

    <main>
        <section class="hero">
            <div class="hero-media">
                <img src="${escapeHtml(hero.src)}" width="${hw}" height="${hh}" alt="${escapeHtml(hero.alt)}" fetchpriority="high" decoding="async">
                <div class="hero-scrim" aria-hidden="true"></div>
            </div>
            <div class="container hero-inner">
                <div class="hero-glass-sheet">
                    <h1>Архитектура, выверенная до линии</h1>
                    <p>Индивидуальное проектирование частных домов, загородных резиденций и коммерческих объектов. Планировки, фасады и авторский надзор от ${brand}</p>
                    <div class="hero-actions">
                        <a href="#projects" class="btn btn-primary">
                            <span>Смотреть проекты</span>
                            ${ARROW_RIGHT_SVG}
                        </a>
                        <a href="${escapeHtml(generalWa)}" class="btn btn-hero-ghost" target="_blank" rel="noopener noreferrer">
                            ${WHATSAPP_SVG}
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
                        <p class="section-lead">${projCount} ${projPhrase}: от компактных коттеджей с мансардой до многоуровневого апарт-отеля с чертежами и поэтажными планами.</p>
                    </div>
                    <div class="filter-dock" role="group" aria-label="Фильтр проектов по типу">
${filterButtons.join('\n')}
                    </div>
                </div>

                <div class="gallery">
${cardsHtml.join('\n')}
                </div>
            </div>
        </section>
    </main>

${footerHtml(site, generalWa)}
    <script src="assets/js/script.js"></script>
</body>
</html>
`;
  }

  function renderBrief(brief) {
    const safeBrief = brief || {};
    const parts = [`                <p class="brief-lead">${escapeHtml(safeBrief.lead || '')}</p>`];
    (safeBrief.sections || []).forEach((sec) => {
      parts.push('                <div class="brief-group">');
      parts.push(`                    <h2>${escapeHtml(sec.title || '')}</h2>`);
      if (sec.note) {
        parts.push(`                    <p class="brief-sub">${escapeHtml(sec.note)}</p>`);
      }
      if (sec.items && sec.items.length) {
        parts.push('                    <ul class="brief-list">');
        sec.items.forEach((item) => {
          const colonIdx = item.indexOf(':');
          if (colonIdx !== -1) {
            const term = item.slice(0, colonIdx).trim();
            const desc = item.slice(colonIdx + 1).trim();
            parts.push(`                        <li><strong>${escapeHtml(term)}:</strong> ${escapeHtml(desc)}</li>`);
          } else {
            parts.push(`                        <li>${escapeHtml(item)}</li>`);
          }
        });
        parts.push('                    </ul>');
      }
      parts.push('                </div>');
    });
    (safeBrief.closing || []).forEach((cl) => {
      parts.push(`                <p class="brief-closing">${escapeHtml(cl)}</p>`);
    });
    return parts.join('\n');
  }

  function buildProjectHtml(site, projects, p, idx) {
    const pid = p.id;
    const brand = escapeHtml(site.brand);
    const title = escapeHtml(p.title);
    const catLabel = escapeHtml(p.categoryLabel);
    const imgs = (p.images && p.images.length) ? p.images : [site.heroImage];
    const count = imgs.length;
    const projectWa = waLink(site.whatsappNumber, `Здравствуйте! Интересует Проект №${pad2(pid)}: ${p.title}`);

    const slidesHtml = imgs.map((img, i) => {
      const w = img.width || 1600;
      const h = img.height || 900;
      const activeCls = i === 0 ? ' active' : '';
      const prio = i === 0 ? ' fetchpriority="high"' : ' loading="lazy"';
      const alt = `${p.title}, изображение ${i + 1} из ${count}`;
      return `                    <img src="${escapeHtml(img.src)}" width="${w}" height="${h}" class="slide${activeCls}" alt="${escapeHtml(alt)}"${prio} decoding="async">`;
    });

    const thumbsHtml = imgs.map((img, i) => {
      const w = img.width || 1600;
      const h = img.height || 900;
      const ariaCurr = i === 0 ? 'true' : 'false';
      return `                    <button type="button" class="thumb-btn" aria-current="${ariaCurr}" aria-label="Показать кадр ${i + 1}"><img src="${escapeHtml(img.src)}" width="${w}" height="${h}" alt="" loading="lazy" decoding="async"></button>`;
    });

    const specRows = [
      { label: 'Проект', value: `№${pad2(pid)}` },
      { label: 'Материалы', value: pluralFrames(count) },
      ...(p.specs || []),
    ];
    const specsHtml = specRows
      .map((row) => `                    <div class="spec-row"><dt>${escapeHtml(row.label)}</dt><dd>${escapeHtml(row.value)}</dd></div>`)
      .join('\n');

    const prevP = projects[(idx - 1 + projects.length) % projects.length];
    const nextP = projects[(idx + 1) % projects.length];

    return `<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
    <meta name="theme-color" content="#eef2f7">
    <meta name="color-scheme" content="light dark">
    <title>Проект №${pid} | ${brand}</title>
    <meta name="description" content="${title}: проект №${pid} в портфолио ${brand}">
    ${FONT_LINKS}
    ${THEME_HEAD_SCRIPT}
    <link rel="stylesheet" href="assets/css/style.css">
</head>
<body>
    ${ARCH_BACKDROP}
${headerHtml(site, false, projectWa)}

    <main class="project-main">
        <div class="container">
            <div class="project-topbar">
                <a href="index.html#projects" class="back-link">
                    ${ARROW_LEFT_SVG}
                    <span>Назад к проектам</span>
                </a>
                <div class="project-tag-group">
                    <span class="meta-pill meta-pill--mono">Проект №${pad2(pid)}</span>
                    <span class="meta-pill">${catLabel}</span>
                </div>
            </div>

            <div class="project-header">
                <h1>${title}</h1>
            </div>

            <section class="viewer-shell" aria-label="Галерея проекта и поэтажных планов">
                <div class="stage-viewport">
                    <div class="stage-hud-top">
                        <span id="stage-counter" class="stage-counter">1 / ${count}</span>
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
${slidesHtml.join('\n')}
                    </div>
                </div>

                <div class="filmstrip-row">
                    <div class="filmstrip" role="region" aria-label="Лента кадров">
${thumbsHtml.join('\n')}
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
${renderBrief(p.brief)}
                </article>

                <aside class="brief-aside" aria-label="Параметры проекта">
                    <h2>Спецификация проекта</h2>
                    <dl class="spec-dl">
${specsHtml}
                    </dl>
                    <div class="aside-actions">
                        <a href="${escapeHtml(projectWa)}" class="btn btn-primary" target="_blank" rel="noopener noreferrer">
                            ${WHATSAPP_SVG}
                            <span>Обсудить в WhatsApp</span>
                        </a>
                        <a href="${escapeHtml(site.phoneHref)}" class="btn btn-glass">
                            <span>Позвонить: ${escapeHtml(site.phone)}</span>
                        </a>
                        <a href="${escapeHtml(site.instagramUrl)}" class="btn btn-glass" target="_blank" rel="noopener noreferrer">
                            ${INSTAGRAM_SVG}
                            <span>Instagram</span>
                        </a>
                    </div>
                </aside>
            </div>

            <nav class="project-pager" aria-label="Навигация между проектами">
                <a href="project${prevP.id}.html" class="pager-link">
                    <span class="pager-dir">${ARROW_LEFT_SVG}<span>Проект №${pad2(prevP.id)}</span></span>
                    <span class="pager-title">${escapeHtml(prevP.title)}</span>
                </a>
                <a href="project${nextP.id}.html" class="pager-link pager-link--next">
                    <span class="pager-dir"><span>Проект №${pad2(nextP.id)}</span>${ARROW_RIGHT_SVG}</span>
                    <span class="pager-title">${escapeHtml(nextP.title)}</span>
                </a>
            </nav>
        </div>
    </main>

    <div id="lightbox" class="lightbox" role="dialog" aria-modal="true" aria-hidden="true" aria-label="Полноэкранный просмотр чертежей и визуализаций">
        <div class="lightbox-topbar">
            <div class="lightbox-pill lightbox-meta">
                <span id="lightbox-counter">1 / ${count}</span>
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
            <img id="lightbox-img" class="lightbox-stage-img" src="${escapeHtml(imgs[0].src)}" alt="${title}">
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

${footerHtml(site, projectWa)}
    <script src="assets/js/script.js"></script>
</body>
</html>
`;
  }

  function buildAllPages(data) {
    const files = {};
    files['index.html'] = buildIndexHtml(data);
    const projects = data.projects || [];
    projects.forEach((p, idx) => {
      files[`project${p.id}.html`] = buildProjectHtml(data.site, projects, p, idx);
    });
    return files;
  }

  const api = {
    escapeHtml,
    pluralRu,
    pluralFrames,
    waLink,
    buildIndexHtml,
    buildProjectHtml,
    buildAllPages,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.BulatSiteBuilder = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
