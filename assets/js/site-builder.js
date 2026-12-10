(function (root) {
  'use strict';

  const FONT_LINKS = `<link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Onest:wght@400;500;600&display=swap" rel="stylesheet">`;

  const JS_HEAD_SCRIPT = `<script>
        document.documentElement.classList.add('js');
    </script>`;

  const WHATSAPP_SVG = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M12.04 2a10 10 0 0 0-8.6 15.1L2 22l5.05-1.33A10 10 0 1 0 12.04 2m0 18.2a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-3 .79.8-2.92-.2-.31A8.2 8.2 0 1 1 12.04 20.2m4.5-6.14c-.25-.12-1.46-.72-1.69-.8s-.39-.12-.55.12-.63.8-.78.97-.29.19-.54.06a6.73 6.73 0 0 1-1.98-1.22 7.45 7.45 0 0 1-1.37-1.71c-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43s.16-.25.25-.41.04-.31-.02-.43c-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47a.9.9 0 0 0-.65.31 2.75 2.75 0 0 0-.86 2.04c0 1.2.87 2.36 1 2.52s1.71 2.61 4.14 3.66c.58.25 1.03.4 1.38.51.58.18 1.11.16 1.53.1.47-.07 1.46-.6 1.67-1.17s.21-1.07.15-1.17-.22-.16-.47-.28Z"/>
                    </svg>`;

  const ARROW_RIGHT_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M5 12h14m-6-6 6 6-6 6"/>
                    </svg>`;

  const ARROW_LEFT_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M19 12H5m6-6-6 6 6 6"/>
                    </svg>`;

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
        <nav class="nav-bar" aria-label="Основная навигация">
            <a href="index.html" class="wordmark" aria-label="${brand} На главную">${brand}</a>
            <div class="nav-actions">
                <a href="${projectsHref}" class="nav-link">Проекты</a>
                <a href="${escapeHtml(waUrl)}" class="nav-link" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp ${brand}">WhatsApp</a>
                <a href="${instagramUrl}" class="nav-link" target="_blank" rel="noopener noreferrer" aria-label="Instagram ${brand}">Instagram</a>
                <a href="#footer" class="nav-link">Контакты</a>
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
        <div class="footer-inner">
            <div class="footer-brand">
                <h2>${brand}</h2>
                <p>&copy; 2026 ${brand} Индивидуальное архитектурное проектирование.</p>
            </div>
            <div class="footer-contacts">
                <a href="${phoneHref}" class="footer-phone">${phone}</a>
                <a href="${escapeHtml(waUrl)}" class="footer-link" target="_blank" rel="noopener noreferrer">WhatsApp</a>
                <a href="${instagramUrl}" class="footer-link" target="_blank" rel="noopener noreferrer">Instagram</a>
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
      const title = escapeHtml(p.title);
      return `                <a href="project${pid}.html" class="card reveal" data-category="${escapeHtml(p.category)}">
                    <div class="card-media">
                        <img src="${escapeHtml(cover.src)}" width="${w}" height="${h}" alt="${title}" loading="lazy" decoding="async">
                    </div>
                    <div class="card-caption">
                        <h3>${title}</h3>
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
    <meta name="theme-color" content="#ffffff">
    <meta name="color-scheme" content="light">
    <title>${brand} | Архитектурное портфолио</title>
    <meta name="description" content="Индивидуальное проектирование частных домов, вилл и коммерческих зданий. Архитектурное портфолио ${brand}">
    ${FONT_LINKS}
    ${JS_HEAD_SCRIPT}
    <link rel="stylesheet" href="assets/css/style.css">
</head>
<body>
${headerHtml(site, true, generalWa)}

    <main>
        <section class="hero">
            <div class="hero-media">
                <img src="${escapeHtml(hero.src)}" width="${hw}" height="${hh}" alt="${escapeHtml(hero.alt)}" fetchpriority="high" decoding="async">
                <div class="hero-scrim" aria-hidden="true"></div>
            </div>
            <div class="container hero-inner">
                <div class="hero-copy">
                    <h1>Архитектура, выверенная до линии</h1>
                    <p>Индивидуальное проектирование частных домов, загородных резиденций и коммерческих объектов. Планировки, фасады и авторский надзор от ${brand}</p>
                    <div class="hero-actions">
                        <a href="#projects" class="btn btn-hero-solid">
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
                        <h2>Проекты</h2>
                        <p class="section-lead">${projCount} ${projPhrase}: частные дома, усадьбы и коммерческие здания с планировками и фасадами.</p>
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
    <meta name="theme-color" content="#ffffff">
    <meta name="color-scheme" content="light">
    <title>Проект №${pid} | ${brand}</title>
    <meta name="description" content="${title}: проект №${pid} в портфолио ${brand}">
    ${FONT_LINKS}
    ${JS_HEAD_SCRIPT}
    <link rel="stylesheet" href="assets/css/style.css">
</head>
<body>
${headerHtml(site, false, projectWa)}

    <main class="project-main">
        <div class="container">
            <div class="project-topbar">
                <a href="index.html#projects" class="back-link">
                    ${ARROW_LEFT_SVG}
                    <span>Назад к проектам</span>
                </a>
                <div class="project-meta-line">
                    <span>Проект №${pad2(pid)}</span>
                    <span>&middot;</span>
                    <span>${catLabel}</span>
                </div>
            </div>

            <div class="project-header">
                <h1>${title}</h1>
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
${slidesHtml.join('\n')}
                    </div>
                </div>

                <div class="stage-toolbar">
                    <span id="stage-counter" class="stage-counter">1 / ${count}</span>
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
${thumbsHtml.join('\n')}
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
                        <a href="${escapeHtml(site.phoneHref)}" class="btn btn-outline">
                            <span>Позвонить: ${escapeHtml(site.phone)}</span>
                        </a>
                        <a href="${escapeHtml(site.instagramUrl)}" class="btn btn-outline" target="_blank" rel="noopener noreferrer">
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
            <span id="lightbox-counter" class="lightbox-meta">1 / ${count}</span>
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
            <img id="lightbox-img" class="lightbox-stage-img" src="${escapeHtml(imgs[0].src)}" alt="${title}">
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
