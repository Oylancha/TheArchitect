(() => {
  'use strict';

  const STORAGE_KEY = 'bulat_admin_auth_v1';
  const SUN_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
  const MOON_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

  const SPEC_PRESETS = [
    'Общая площадь',
    'Жилая площадь',
    'Участок',
    'Этажность',
    'Стиль',
    'Спальни',
    'Санузлы',
    'Парковка',
    'Кровля',
    'Особенность',
  ];

  const state = {
    mode: 'github', // 'github' | 'local'
    auth: {
      token: '',
      owner: 'Oylancha',
      repo: 'TheArchitect',
      branch: 'main',
    },
    data: null,
    originalData: null,
    selectedProjectId: null,
    activeTab: 'projects',
    search: '',
    filterCat: 'all',
    pendingUploads: new Map(), // path -> { base64, mime, size, objectUrl }
    deletedPaths: new Set(),
    isDirty: false,
    isPublishing: false,
  };

  // DOM helpers
  const $ = (id) => document.getElementById(id);

  function cloneJson(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function decodeBase64Utf8(b64) {
    const clean = String(b64 || '').replace(/\s+/g, '');
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      bytes[i] = bin.charCodeAt(i);
    }
    return new TextDecoder('utf-8').decode(bytes);
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = String(reader.result || '');
        const comma = res.indexOf(',');
        resolve(comma >= 0 ? res.slice(comma + 1) : res);
      };
      reader.onerror = () => reject(new Error('Не удалось прочитать файл изображения'));
      reader.readAsDataURL(blob);
    });
  }

  function formatBytes(bytes) {
    if (!bytes && bytes !== 0) return '';
    if (bytes < 1024) return `${bytes} Б`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} КБ`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
  }

  function formatPhoneHref(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    if (!digits) return 'tel:+79289434583';
    return `tel:+${digits}`;
  }

  function slugifyCategory(text) {
    const map = {
      а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z',
      и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
      с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch',
      ы: 'y', э: 'e', ю: 'yu', я: 'ya',
    };
    const out = String(text || '')
      .toLowerCase()
      .split('')
      .map((ch) => map[ch] || ch)
      .join('')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return out || `cat-${Date.now().toString(36)}`;
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function getImagePreviewUrl(src) {
    const pending = state.pendingUploads.get(src);
    return pending ? pending.objectUrl : src;
  }

  function getSelectedProject() {
    if (!state.data) return null;
    return state.data.projects.find((p) => p.id === state.selectedProjectId) || null;
  }

  function getOriginalProject(id) {
    if (!state.originalData) return null;
    return state.originalData.projects.find((p) => p.id === id) || null;
  }

  function isProjectModified(p) {
    const orig = getOriginalProject(p.id);
    if (!orig) return 'new';
    return JSON.stringify(p) !== JSON.stringify(orig) ? 'edited' : '';
  }

  function markDirty() {
    state.isDirty =
      state.pendingUploads.size > 0 ||
      state.deletedPaths.size > 0 ||
      JSON.stringify(state.data) !== JSON.stringify(state.originalData);
    updateDirtyUI();
  }

  function updateDirtyUI() {
    const badge = $('dirty-badge');
    const pubBtn = $('publish-btn');
    if (badge) {
      if (state.isDirty) {
        badge.textContent = 'Есть несохранённые изменения';
        badge.className = 'status-pill status-pill--dirty';
      } else {
        badge.textContent = 'Синхронизировано';
        badge.className = 'status-pill status-pill--synced';
      }
    }
    if (pubBtn) {
      if (state.mode === 'local') {
        pubBtn.disabled = true;
        pubBtn.title = 'В локальном предпросмотре публикация отключена — используйте «Скачать projects.json» в настройках или войдите через GitHub.';
      } else {
        pubBtn.disabled = state.isPublishing;
        pubBtn.title = '';
      }
    }
    const p = getSelectedProject();
    const statePill = $('editor-project-state');
    const revertBtn = $('revert-project-btn');
    if (p && statePill && revertBtn) {
      const status = isProjectModified(p);
      if (status === 'new') {
        statePill.textContent = 'Новый';
        statePill.hidden = false;
        revertBtn.hidden = true;
      } else if (status === 'edited') {
        statePill.textContent = 'Изменён';
        statePill.hidden = false;
        revertBtn.hidden = false;
      } else {
        statePill.hidden = true;
        revertBtn.hidden = true;
      }
    }
  }

  function showBanner(text, variant = 'neutral', links = []) {
    const banner = $('publish-banner');
    if (!banner) return;
    banner.className = `publish-banner glass-surface ${variant === 'success' ? 'publish-banner--success' : variant === 'error' ? 'publish-banner--error' : ''}`;
    banner.innerHTML = '';

    const msg = document.createElement('span');
    msg.textContent = text;
    banner.appendChild(msg);

    if (links.length) {
      const wrap = document.createElement('div');
      wrap.className = 'publish-links';
      links.forEach(({ label, href }) => {
        const a = document.createElement('a');
        a.href = href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.className = 'btn btn-glass btn--sm';
        a.textContent = label;
        wrap.appendChild(a);
      });
      banner.appendChild(wrap);
    }
    banner.hidden = false;
  }

  function hideBanner() {
    const banner = $('publish-banner');
    if (banner) banner.hidden = true;
  }

  // Theme management
  function initTheme() {
    const toggles = [$('theme-toggle'), $('auth-theme-toggle')].filter(Boolean);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = (theme) => {
      document.documentElement.setAttribute('data-theme', theme);
      if (metaTheme) metaTheme.setAttribute('content', theme === 'dark' ? '#0b0f15' : '#eef2f7');
      const isDark = theme === 'dark';
      toggles.forEach((btn) => {
        btn.innerHTML = isDark ? SUN_ICON : MOON_ICON;
        btn.setAttribute('aria-pressed', String(isDark));
        btn.setAttribute('aria-label', isDark ? 'Включить светлую тему' : 'Включить тёмную тему');
      });
    };

    applyTheme(localStorage.getItem('theme') || (prefersDark.matches ? 'dark' : 'light'));

    toggles.forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        localStorage.setItem('theme', next);
        applyTheme(next);
      });
    });
  }

  // Confirmation modal
  function confirmAction({ title = 'Подтвердите действие', message, okLabel = 'Удалить', danger = true }) {
    return new Promise((resolve) => {
      const modal = $('confirm-modal');
      const titleEl = $('confirm-title');
      const msgEl = $('confirm-message');
      const okBtn = $('confirm-ok-btn');
      const cancelBtn = $('confirm-cancel-btn');

      titleEl.textContent = title;
      msgEl.textContent = message;
      okBtn.textContent = okLabel;
      okBtn.className = `btn ${danger ? 'btn-danger' : 'btn-primary'}`;

      const cleanup = (result) => {
        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
        okBtn.removeEventListener('click', onOk);
        cancelBtn.removeEventListener('click', onCancel);
        modal.removeEventListener('click', onBackdrop);
        document.removeEventListener('keydown', onKey);
        resolve(result);
      };

      const onOk = () => cleanup(true);
      const onCancel = () => cleanup(false);
      const onBackdrop = (e) => {
        if (e.target === modal) cleanup(false);
      };
      const onKey = (e) => {
        if (e.key === 'Escape') cleanup(false);
      };

      okBtn.addEventListener('click', onOk);
      cancelBtn.addEventListener('click', onCancel);
      modal.addEventListener('click', onBackdrop);
      document.addEventListener('keydown', onKey);

      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      cancelBtn.focus({ preventScroll: true });
    });
  }

  function openImagePreview(src, label) {
    const modal = $('img-preview-modal');
    const imgEl = $('img-preview-el');
    const metaEl = $('img-preview-meta');
    imgEl.src = getImagePreviewUrl(src);
    metaEl.textContent = label || src;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    $('img-preview-close').focus({ preventScroll: true });
  }

  function closeImagePreview() {
    const modal = $('img-preview-modal');
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
  }

  // GitHub API client
  async function ghRequest(endpoint, options = {}) {
    const { owner, repo, token } = state.auth;
    const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}${endpoint}`;
    const res = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {}),
      },
    });
    if (!res.ok) {
      let detail = '';
      try {
        const errJson = await res.json();
        detail = errJson.message || '';
      } catch {}
      const err = new Error(detail || `Ошибка GitHub API (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return res.json();
  }

  async function verifyTokenAndLoad() {
    const repoInfo = await ghRequest('');
    if (repoInfo.permissions && repoInfo.permissions.push === false) {
      throw new Error('У этого токена нет прав записи (Contents: Read and write). Создайте токен с правами на запись.');
    }
    const { branch } = state.auth;
    const fileRes = await ghRequest(`/contents/data/projects.json?ref=${encodeURIComponent(branch)}`);
    const jsonText = decodeBase64Utf8(fileRes.content);
    const parsed = JSON.parse(jsonText);
    return parsed;
  }

  async function loadLocalData() {
    const res = await fetch(`data/projects.json?ts=${Date.now()}`);
    if (!res.ok) {
      throw new Error('Не удалось загрузить локальный data/projects.json');
    }
    return res.json();
  }

  // Image processing (resize + optional JPEG compression)
  function loadImageElement(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => resolve({ img, url, width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error(`Файл «${file.name}» не является корректным изображением`));
      };
      img.src = url;
    });
  }

  function hasTransparency(canvas, ctx) {
    const { width, height } = canvas;
    const stepX = Math.max(1, Math.floor(width / 160));
    const stepY = Math.max(1, Math.floor(height / 160));
    const data = ctx.getImageData(0, 0, width, height).data;
    for (let y = 0; y < height; y += stepY) {
      for (let x = 0; x < width; x += stepX) {
        if (data[(y * width + x) * 4 + 3] < 250) {
          return true;
        }
      }
    }
    return false;
  }

  function canvasToBlob(canvas, mime, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Не удалось сжать изображение'))),
        mime,
        quality
      );
    });
  }

  async function processImageFile(file, compress) {
    const { img, url, width, height } = await loadImageElement(file);
    try {
      const MAX_DIM = 2400;
      const maxSide = Math.max(width, height);
      const shouldResize = compress && maxSide > MAX_DIM;
      const shouldCompress = compress && (shouldResize || file.size > 600_000 || file.type === 'image/png');

      if (!shouldCompress) {
        const base64 = await blobToBase64(file);
        const extMatch = (file.name.split('.').pop() || 'jpeg').toLowerCase().replace(/[^a-z0-9]/g, '');
        const ext = ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(extMatch) ? extMatch : 'jpeg';
        return {
          blob: file,
          base64,
          mime: file.type || `image/${ext}`,
          width,
          height,
          ext,
          size: file.size,
          objectUrl: url,
        };
      }

      const ratio = shouldResize ? MAX_DIM / maxSide : 1;
      const targetW = Math.max(1, Math.round(width * ratio));
      const targetH = Math.max(1, Math.round(height * ratio));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const isTransparentPng = file.type === 'image/png' && hasTransparency(canvas, ctx);
      const outMime = isTransparentPng ? 'image/png' : 'image/jpeg';
      const outExt = isTransparentPng ? 'png' : 'jpeg';
      const outBlob = await canvasToBlob(canvas, outMime, isTransparentPng ? undefined : 0.88);
      URL.revokeObjectURL(url);
      const outUrl = URL.createObjectURL(outBlob);
      const base64 = await blobToBase64(outBlob);

      return {
        blob: outBlob,
        base64,
        mime: outMime,
        width: targetW,
        height: targetH,
        ext: outExt,
        size: outBlob.size,
        objectUrl: outUrl,
      };
    } catch (err) {
      URL.revokeObjectURL(url);
      throw err;
    }
  }

  function makeProjectImagePath(projectId, existingSrcs, ext) {
    const dir = `assets/images/project${projectId}`;
    let idx = existingSrcs.length + 1;
    let candidate = `${dir}/project${projectId}-${idx}.${ext}`;
    const used = new Set(existingSrcs);
    while (used.has(candidate) || state.pendingUploads.has(candidate)) {
      idx += 1;
      candidate = `${dir}/project${projectId}-${idx}.${ext}`;
    }
    return candidate;
  }

  // Rendering: Sidebar & Filters
  function renderSidebarFilters() {
    const container = $('admin-filter-pills');
    if (!container || !state.data) return;
    container.innerHTML = '';

    state.data.categories.forEach((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sidebar-filter-btn';
      btn.textContent = cat.label;
      btn.setAttribute('aria-pressed', String(state.filterCat === cat.id));
      btn.addEventListener('click', () => {
        state.filterCat = cat.id;
        renderSidebarFilters();
        renderProjectList();
      });
      container.appendChild(btn);
    });
  }

  function renderProjectList() {
    const list = $('project-list');
    const countBadge = $('projects-count-badge');
    if (!list || !state.data) return;

    const projects = state.data.projects;
    if (countBadge) countBadge.textContent = String(projects.length);

    const q = state.search.trim().toLowerCase();
    const filtered = projects.filter((p) => {
      const catOk = state.filterCat === 'all' || p.category === state.filterCat;
      if (!catOk) return false;
      if (!q) return true;
      return (
        String(p.id).includes(q) ||
        `№${pad2(p.id)}`.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q)
      );
    });

    list.innerHTML = '';
    if (filtered.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'field-hint';
      empty.textContent = 'Проекты не найдены.';
      list.appendChild(empty);
      return;
    }

    filtered.forEach((p) => {
      const realIndex = projects.indexOf(p);
      const row = document.createElement('div');
      row.className = `project-row${p.id === state.selectedProjectId ? ' is-active' : ''}`;
      row.setAttribute('role', 'button');
      row.setAttribute('tabindex', '0');
      row.dataset.projectId = String(p.id);

      const thumb = document.createElement('img');
      thumb.className = 'project-row-thumb';
      const coverSrc = p.images[0]?.src || state.data.site.heroImage.src;
      thumb.src = getImagePreviewUrl(coverSrc);
      thumb.alt = '';
      thumb.loading = 'lazy';

      const info = document.createElement('div');
      info.className = 'project-row-info';

      const meta = document.createElement('div');
      meta.className = 'project-row-meta';
      const mod = isProjectModified(p);
      meta.innerHTML = `<span>№${pad2(p.id)}</span><span>${p.images.length} фото</span>${mod ? `<span>${mod === 'new' ? '• новый' : '• изм.'}</span>` : ''}`;

      const title = document.createElement('div');
      title.className = 'project-row-title';
      title.textContent = p.title || 'Без названия';

      info.append(meta, title);

      const actions = document.createElement('div');
      actions.className = 'project-row-actions';

      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'mini-btn';
      upBtn.textContent = '↑';
      upBtn.title = 'Переместить выше';
      upBtn.disabled = realIndex === 0;
      upBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        moveProject(realIndex, -1);
      });

      const downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'mini-btn';
      downBtn.textContent = '↓';
      downBtn.title = 'Переместить ниже';
      downBtn.disabled = realIndex === projects.length - 1;
      downBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        moveProject(realIndex, 1);
      });

      actions.append(upBtn, downBtn);
      row.append(thumb, info, actions);

      row.addEventListener('click', () => {
        state.selectedProjectId = p.id;
        renderProjectList();
        renderEditor();
      });
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          state.selectedProjectId = p.id;
          renderProjectList();
          renderEditor();
        }
      });

      list.appendChild(row);
    });
  }

  function moveProject(index, delta) {
    const arr = state.data.projects;
    const next = index + delta;
    if (next < 0 || next >= arr.length) return;
    [arr[index], arr[next]] = [arr[next], arr[index]];
    markDirty();
    renderProjectList();
  }

  // Rendering: Editor
  function renderCategorySelect(selectedCat) {
    const select = $('field-category');
    if (!select || !state.data) return;
    select.innerHTML = '';
    const nonAll = state.data.categories.filter((c) => c.id !== 'all');
    nonAll.forEach((cat) => {
      const opt = document.createElement('option');
      opt.value = cat.id;
      opt.textContent = cat.label;
      select.appendChild(opt);
    });
    if (nonAll.some((c) => c.id === selectedCat)) {
      select.value = selectedCat;
    } else if (nonAll[0]) {
      select.value = nonAll[0].id;
    }
  }

  function renderSpecPresets() {
    const container = $('spec-presets');
    if (!container) return;
    container.innerHTML = '';
    SPEC_PRESETS.forEach((label) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'preset-chip';
      chip.textContent = `+ ${label}`;
      chip.addEventListener('click', () => {
        const p = getSelectedProject();
        if (!p) return;
        p.specs.push({ label, value: '' });
        markDirty();
        renderSpecs();
        const inputs = $('specs-list').querySelectorAll('.spec-edit-row input:nth-child(2)');
        if (inputs.length) inputs[inputs.length - 1].focus();
      });
      container.appendChild(chip);
    });
  }

  function renderSpecs() {
    const container = $('specs-list');
    const p = getSelectedProject();
    if (!container || !p) return;
    container.innerHTML = '';

    if (p.specs.length === 0) {
      const hint = document.createElement('p');
      hint.className = 'field-hint';
      hint.textContent = 'Параметры пока не добавлены. Нажмите на подсказку выше или «+ Добавить параметр».';
      container.appendChild(hint);
      return;
    }

    p.specs.forEach((spec, idx) => {
      const row = document.createElement('div');
      row.className = 'spec-edit-row';

      const labelInput = document.createElement('input');
      labelInput.type = 'text';
      labelInput.value = spec.label || '';
      labelInput.placeholder = 'Название (например, Площадь)';
      labelInput.addEventListener('input', () => {
        spec.label = labelInput.value;
        markDirty();
      });

      const valInput = document.createElement('input');
      valInput.type = 'text';
      valInput.value = spec.value || '';
      valInput.placeholder = 'Значение (например, 280 м²)';
      valInput.addEventListener('input', () => {
        spec.value = valInput.value;
        markDirty();
      });

      const ctrls = document.createElement('div');
      ctrls.className = 'row-controls';

      const up = document.createElement('button');
      up.type = 'button';
      up.className = 'mini-btn';
      up.textContent = '↑';
      up.disabled = idx === 0;
      up.addEventListener('click', () => {
        [p.specs[idx], p.specs[idx - 1]] = [p.specs[idx - 1], p.specs[idx]];
        markDirty();
        renderSpecs();
      });

      const down = document.createElement('button');
      down.type = 'button';
      down.className = 'mini-btn';
      down.textContent = '↓';
      down.disabled = idx === p.specs.length - 1;
      down.addEventListener('click', () => {
        [p.specs[idx], p.specs[idx + 1]] = [p.specs[idx + 1], p.specs[idx]];
        markDirty();
        renderSpecs();
      });

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'mini-btn mini-btn--danger';
      del.textContent = '×';
      del.setAttribute('aria-label', 'Удалить параметр');
      del.addEventListener('click', () => {
        p.specs.splice(idx, 1);
        markDirty();
        renderSpecs();
      });

      ctrls.append(up, down, del);
      row.append(labelInput, valInput, ctrls);
      container.appendChild(row);
    });
  }

  function renderImages() {
    const grid = $('images-grid');
    const p = getSelectedProject();
    if (!grid || !p) return;
    grid.innerHTML = '';

    if (p.images.length === 0) {
      const hint = document.createElement('p');
      hint.className = 'field-hint';
      hint.textContent = 'Нет фотографий. Загрузите хотя бы одно изображение перед публикацией.';
      grid.appendChild(hint);
      return;
    }

    p.images.forEach((img, idx) => {
      const tile = document.createElement('div');
      tile.className = 'image-tile';

      const media = document.createElement('div');
      media.className = 'image-tile-media';

      const imgEl = document.createElement('img');
      imgEl.src = getImagePreviewUrl(img.src);
      imgEl.alt = `Кадр ${idx + 1}`;
      imgEl.loading = 'lazy';
      imgEl.addEventListener('click', () => openImagePreview(img.src, `Кадр ${idx + 1} (${img.width}×${img.height})`));
      media.appendChild(imgEl);

      if (idx === 0) {
        const badge = document.createElement('span');
        badge.className = 'image-cover-badge';
        badge.textContent = 'Обложка';
        media.appendChild(badge);
      }

      const meta = document.createElement('div');
      meta.className = 'image-tile-meta';
      const pending = state.pendingUploads.get(img.src);
      meta.innerHTML = `<span>#${idx + 1} · ${img.width || '?'}×${img.height || '?'}</span><span>${pending ? formatBytes(pending.size) : ''}</span>`;

      const actions = document.createElement('div');
      actions.className = 'image-tile-actions';

      const leftBtn = document.createElement('button');
      leftBtn.type = 'button';
      leftBtn.className = 'mini-btn';
      leftBtn.textContent = '←';
      leftBtn.title = 'Сдвинуть влево';
      leftBtn.disabled = idx === 0;
      leftBtn.addEventListener('click', () => {
        [p.images[idx], p.images[idx - 1]] = [p.images[idx - 1], p.images[idx]];
        markDirty();
        renderImages();
        renderProjectList();
      });

      const rightBtn = document.createElement('button');
      rightBtn.type = 'button';
      rightBtn.className = 'mini-btn';
      rightBtn.textContent = '→';
      rightBtn.title = 'Сдвинуть вправо';
      rightBtn.disabled = idx === p.images.length - 1;
      rightBtn.addEventListener('click', () => {
        [p.images[idx], p.images[idx + 1]] = [p.images[idx + 1], p.images[idx]];
        markDirty();
        renderImages();
        renderProjectList();
      });

      actions.append(leftBtn, rightBtn);

      if (idx > 0) {
        const coverBtn = document.createElement('button');
        coverBtn.type = 'button';
        coverBtn.className = 'mini-btn';
        coverBtn.textContent = 'Обложка';
        coverBtn.title = 'Сделать главным фото карточки';
        coverBtn.addEventListener('click', () => {
          const [picked] = p.images.splice(idx, 1);
          p.images.unshift(picked);
          markDirty();
          renderImages();
          renderProjectList();
        });
        actions.appendChild(coverBtn);
      }

      const viewBtn = document.createElement('button');
      viewBtn.type = 'button';
      viewBtn.className = 'mini-btn';
      viewBtn.textContent = 'Просмотр';
      viewBtn.addEventListener('click', () => openImagePreview(img.src, `Кадр ${idx + 1} (${img.width}×${img.height})`));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'mini-btn mini-btn--danger';
      delBtn.textContent = '×';
      delBtn.setAttribute('aria-label', `Удалить фото ${idx + 1}`);
      delBtn.addEventListener('click', () => {
        const [removed] = p.images.splice(idx, 1);
        if (removed) {
          const pendingItem = state.pendingUploads.get(removed.src);
          if (pendingItem) {
            URL.revokeObjectURL(pendingItem.objectUrl);
            state.pendingUploads.delete(removed.src);
          } else {
            state.deletedPaths.add(removed.src);
          }
        }
        markDirty();
        renderImages();
        renderProjectList();
      });

      actions.append(viewBtn, delBtn);
      tile.append(media, meta, actions);
      grid.appendChild(tile);
    });
  }

  function parseBulletItem(str) {
    const text = String(str || '');
    const colon = text.indexOf(':');
    if (colon !== -1) {
      return { term: text.slice(0, colon).trim(), desc: text.slice(colon + 1).trim() };
    }
    return { term: '', desc: text };
  }

  function serializeBulletItem(term, desc) {
    const t = term.trim();
    const d = desc.trim();
    if (t && d) return `${t}: ${d}`;
    if (t) return t;
    return d;
  }

  function renderBriefSections() {
    const container = $('sections-list');
    const closingList = $('closing-list');
    const p = getSelectedProject();
    if (!container || !closingList || !p) return;

    p.brief = p.brief || { lead: '', sections: [], closing: [] };
    p.brief.sections = p.brief.sections || [];
    p.brief.closing = p.brief.closing || [];

    container.innerHTML = '';
    p.brief.sections.forEach((sec, sIdx) => {
      const card = document.createElement('div');
      card.className = 'section-editor-card';

      const head = document.createElement('div');
      head.className = 'section-editor-head';

      const badge = document.createElement('span');
      badge.className = 'meta-pill meta-pill--mono';
      badge.textContent = `Раздел ${sIdx + 1}`;

      const headCtrls = document.createElement('div');
      headCtrls.className = 'row-controls';

      const up = document.createElement('button');
      up.type = 'button';
      up.className = 'mini-btn';
      up.textContent = '↑';
      up.disabled = sIdx === 0;
      up.addEventListener('click', () => {
        [p.brief.sections[sIdx], p.brief.sections[sIdx - 1]] = [p.brief.sections[sIdx - 1], p.brief.sections[sIdx]];
        markDirty();
        renderBriefSections();
      });

      const down = document.createElement('button');
      down.type = 'button';
      down.className = 'mini-btn';
      down.textContent = '↓';
      down.disabled = sIdx === p.brief.sections.length - 1;
      down.addEventListener('click', () => {
        [p.brief.sections[sIdx], p.brief.sections[sIdx + 1]] = [p.brief.sections[sIdx + 1], p.brief.sections[sIdx]];
        markDirty();
        renderBriefSections();
      });

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'mini-btn mini-btn--danger';
      del.textContent = 'Удалить раздел';
      del.addEventListener('click', () => {
        p.brief.sections.splice(sIdx, 1);
        markDirty();
        renderBriefSections();
      });

      headCtrls.append(up, down, del);
      head.append(badge, headCtrls);

      const titleGroup = document.createElement('div');
      titleGroup.className = 'form-grid';

      const tField = document.createElement('div');
      tField.className = 'field-group';
      const tLabel = document.createElement('label');
      tLabel.textContent = 'Заголовок раздела';
      const tInput = document.createElement('input');
      tInput.type = 'text';
      tInput.value = sec.title || '';
      tInput.placeholder = 'Например: Первый этаж: Комфорт и логистика';
      tInput.addEventListener('input', () => {
        sec.title = tInput.value;
        markDirty();
      });
      tField.append(tLabel, tInput);

      const nField = document.createElement('div');
      nField.className = 'field-group';
      const nLabel = document.createElement('label');
      nLabel.textContent = 'Подзаголовок / вводка (необязательно)';
      const nInput = document.createElement('input');
      nInput.type = 'text';
      nInput.value = sec.note || '';
      nInput.placeholder = 'Короткое пояснение под заголовком';
      nInput.addEventListener('input', () => {
        sec.note = nInput.value;
        markDirty();
      });
      nField.append(nLabel, nInput);

      titleGroup.append(tField, nField);

      const itemsWrap = document.createElement('div');
      itemsWrap.className = 'dynamic-list';

      sec.items = sec.items || [];
      sec.items.forEach((rawItem, iIdx) => {
        const parsed = parseBulletItem(rawItem);
        const bRow = document.createElement('div');
        bRow.className = 'bullet-edit-row';

        const termIn = document.createElement('input');
        termIn.type = 'text';
        termIn.value = parsed.term;
        termIn.placeholder = 'Заголовок пункта (жирный)';

        const descIn = document.createElement('textarea');
        descIn.rows = 2;
        descIn.value = parsed.desc;
        descIn.placeholder = 'Подробное описание пункта';

        const syncItem = () => {
          sec.items[iIdx] = serializeBulletItem(termIn.value, descIn.value);
          markDirty();
        };
        termIn.addEventListener('input', syncItem);
        descIn.addEventListener('input', syncItem);

        const bCtrls = document.createElement('div');
        bCtrls.className = 'row-controls';

        const bUp = document.createElement('button');
        bUp.type = 'button';
        bUp.className = 'mini-btn';
        bUp.textContent = '↑';
        bUp.disabled = iIdx === 0;
        bUp.addEventListener('click', () => {
          [sec.items[iIdx], sec.items[iIdx - 1]] = [sec.items[iIdx - 1], sec.items[iIdx]];
          markDirty();
          renderBriefSections();
        });

        const bDown = document.createElement('button');
        bDown.type = 'button';
        bDown.className = 'mini-btn';
        bDown.textContent = '↓';
        bDown.disabled = iIdx === sec.items.length - 1;
        bDown.addEventListener('click', () => {
          [sec.items[iIdx], sec.items[iIdx + 1]] = [sec.items[iIdx + 1], sec.items[iIdx]];
          markDirty();
          renderBriefSections();
        });

        const bDel = document.createElement('button');
        bDel.type = 'button';
        bDel.className = 'mini-btn mini-btn--danger';
        bDel.textContent = '×';
        bDel.setAttribute('aria-label', 'Удалить пункт');
        bDel.addEventListener('click', () => {
          sec.items.splice(iIdx, 1);
          markDirty();
          renderBriefSections();
        });

        bCtrls.append(bUp, bDown, bDel);
        bRow.append(termIn, descIn, bCtrls);
        itemsWrap.appendChild(bRow);
      });

      const addBulletBtn = document.createElement('button');
      addBulletBtn.type = 'button';
      addBulletBtn.className = 'btn btn-glass btn--sm';
      addBulletBtn.textContent = '+ Добавить пункт';
      addBulletBtn.addEventListener('click', () => {
        sec.items.push('');
        markDirty();
        renderBriefSections();
      });

      card.append(head, titleGroup, itemsWrap, addBulletBtn);
      container.appendChild(card);
    });

    closingList.innerHTML = '';
    p.brief.closing.forEach((text, cIdx) => {
      const cRow = document.createElement('div');
      cRow.className = 'closing-row';

      const ta = document.createElement('textarea');
      ta.rows = 2;
      ta.value = text;
      ta.placeholder = 'Заключительный вывод о проекте';
      ta.addEventListener('input', () => {
        p.brief.closing[cIdx] = ta.value;
        markDirty();
      });

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'mini-btn mini-btn--danger';
      del.textContent = '×';
      del.setAttribute('aria-label', 'Удалить абзац');
      del.addEventListener('click', () => {
        p.brief.closing.splice(cIdx, 1);
        markDirty();
        renderBriefSections();
      });

      cRow.append(ta, del);
      closingList.appendChild(cRow);
    });
  }

  function renderEditor() {
    const p = getSelectedProject();
    const emptyEl = $('editor-empty');
    const contentEl = $('editor-content');
    if (!p) {
      emptyEl.hidden = false;
      contentEl.hidden = true;
      return;
    }
    emptyEl.hidden = true;
    contentEl.hidden = false;

    $('editor-project-badge').textContent = `Проект №${pad2(p.id)}`;
    $('field-id').value = p.id;
    $('field-id-hint').textContent = `Страница: project${p.id}.html`;
    $('field-title').value = p.title || '';

    renderCategorySelect(p.category);
    $('field-category-label').value = p.categoryLabel || '';
    $('field-summary').value = p.summary || '';
    $('summary-char-count').textContent = `${(p.summary || '').length} симв.`;

    $('field-brief-lead').value = p.brief?.lead || '';

    renderSpecs();
    renderImages();
    renderBriefSections();
    updateDirtyUI();
  }

  // Rendering: Site Settings
  function renderSettings() {
    if (!state.data) return;
    const site = state.data.site;

    $('setting-brand').value = site.brand || '';
    $('setting-phone').value = site.phone || '';
    $('setting-whatsapp').value = site.whatsappNumber || '';
    $('setting-instagram').value = site.instagramUrl || '';

    $('hero-preview-img').src = getImagePreviewUrl(site.heroImage.src);
    $('hero-alt-input').value = site.heroImage.alt || '';
    $('hero-dims-label').textContent = `${site.heroImage.width || '?'} × ${site.heroImage.height || '?'} px`;

    const catList = $('categories-list');
    catList.innerHTML = '';

    state.data.categories.forEach((cat, idx) => {
      const row = document.createElement('div');
      row.className = 'category-edit-row';

      const labelIn = document.createElement('input');
      labelIn.type = 'text';
      labelIn.value = cat.label;
      labelIn.placeholder = 'Название на сайте';
      labelIn.addEventListener('input', () => {
        cat.label = labelIn.value;
        markDirty();
        renderSidebarFilters();
        renderCategorySelect(getSelectedProject()?.category);
      });

      const idIn = document.createElement('input');
      idIn.type = 'text';
      idIn.value = cat.id;
      idIn.disabled = cat.id === 'all';
      idIn.placeholder = 'Идентификатор (latin)';
      idIn.addEventListener('input', () => {
        const prevId = cat.id;
        const nextId = idIn.value.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
        if (!nextId || nextId === 'all') return;
        cat.id = nextId;
        state.data.projects.forEach((proj) => {
          if (proj.category === prevId) proj.category = nextId;
        });
        markDirty();
        renderSidebarFilters();
        renderCategorySelect(getSelectedProject()?.category);
      });

      const ctrls = document.createElement('div');
      ctrls.className = 'row-controls';

      const up = document.createElement('button');
      up.type = 'button';
      up.className = 'mini-btn';
      up.textContent = '↑';
      up.disabled = idx <= 1 || cat.id === 'all';
      up.addEventListener('click', () => {
        [state.data.categories[idx], state.data.categories[idx - 1]] = [state.data.categories[idx - 1], state.data.categories[idx]];
        markDirty();
        renderSettings();
        renderSidebarFilters();
      });

      const down = document.createElement('button');
      down.type = 'button';
      down.className = 'mini-btn';
      down.textContent = '↓';
      down.disabled = idx === 0 || idx === state.data.categories.length - 1;
      down.addEventListener('click', () => {
        [state.data.categories[idx], state.data.categories[idx + 1]] = [state.data.categories[idx + 1], state.data.categories[idx]];
        markDirty();
        renderSettings();
        renderSidebarFilters();
      });

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'mini-btn mini-btn--danger';
      del.textContent = '×';
      del.disabled = cat.id === 'all';
      del.setAttribute('aria-label', `Удалить категорию ${cat.label}`);
      del.addEventListener('click', async () => {
        const usedBy = state.data.projects.filter((p) => p.category === cat.id).length;
        if (usedBy > 0) {
          const ok = await confirmAction({
            title: 'Удалить категорию?',
            message: `Эту категорию используют проекты (${usedBy} шт.). Их категория будет переключена на первую доступную.`,
            okLabel: 'Удалить',
          });
          if (!ok) return;
        }
        state.data.categories.splice(idx, 1);
        const fallback = state.data.categories.find((c) => c.id !== 'all')?.id || 'all';
        state.data.projects.forEach((p) => {
          if (p.category === cat.id) p.category = fallback;
        });
        markDirty();
        renderSettings();
        renderSidebarFilters();
        renderEditor();
      });

      ctrls.append(up, down, del);
      row.append(labelIn, idIn, ctrls);
      catList.appendChild(row);
    });
  }

  function renderAll() {
    renderSidebarFilters();
    renderProjectList();
    renderEditor();
    renderSettings();
    updateDirtyUI();
  }

  // Publish pipeline (atomic commit via GitHub Git Data API)
  function validateDataForPublish() {
    if (!state.data || !Array.isArray(state.data.projects) || state.data.projects.length === 0) {
      throw new Error('Добавьте хотя бы один проект перед публикацией.');
    }
    const seenIds = new Set();
    for (const p of state.data.projects) {
      if (!Number.isInteger(p.id) || p.id < 1) {
        throw new Error(`Некорректный номер проекта у «${p.title || 'Без названия'}».`);
      }
      if (seenIds.has(p.id)) {
        throw new Error(`Номер проекта №${p.id} повторяется. У каждого проекта должен быть уникальный номер.`);
      }
      seenIds.add(p.id);
      if (!String(p.title || '').trim()) {
        throw new Error(`У проекта №${p.id} не заполнено название.`);
      }
      if (!Array.isArray(p.images) || p.images.length === 0) {
        throw new Error(`У проекта №${p.id} нет ни одной фотографии.`);
      }
    }
  }

  async function runBatched(items, batchSize, worker) {
    const results = [];
    for (let i = 0; i < items.length; i += batchSize) {
      const slice = items.slice(i, i + batchSize);
      const batchRes = await Promise.all(slice.map((item, offset) => worker(item, i + offset)));
      results.push(...batchRes);
    }
    return results;
  }

  async function publishToGitHub() {
    if (state.mode !== 'github' || state.isPublishing) return;

    try {
      validateDataForPublish();
    } catch (err) {
      showBanner(err.message, 'error');
      return;
    }

    state.isPublishing = true;
    updateDirtyUI();

    try {
      const { branch, owner, repo } = state.auth;
      const cleanData = cloneJson(state.data);

      // Collect every path currently referenced
      const referenced = new Set([cleanData.site.heroImage.src]);
      cleanData.projects.forEach((p) => {
        p.images.forEach((img) => referenced.add(img.src));
      });

      showBanner('Подготовка данных и проверка ветки в GitHub...');
      const refRes = await ghRequest(`/git/ref/heads/${encodeURIComponent(branch)}`);
      const headSha = refRes.object.sha;

      const commitRes = await ghRequest(`/git/commits/${headSha}`);
      const baseTreeSha = commitRes.tree.sha;

      const treeRes = await ghRequest(`/git/trees/${baseTreeSha}?recursive=1`);
      const existingPaths = new Set((treeRes.tree || []).filter((t) => t.type === 'blob').map((t) => t.path));

      // Build generated HTML pages using shared BulatSiteBuilder
      showBanner('Сборка HTML-страниц сайта...');
      const generatedPages = window.BulatSiteBuilder.buildAllPages(cleanData);

      // Prepare blob upload list
      const blobsToCreate = [];
      for (const [imgPath, item] of state.pendingUploads.entries()) {
        if (referenced.has(imgPath)) {
          blobsToCreate.push({ path: imgPath, content: item.base64, encoding: 'base64' });
        }
      }

      blobsToCreate.push({
        path: 'data/projects.json',
        content: `${JSON.stringify(cleanData, null, 2)}\n`,
        encoding: 'utf-8',
      });

      for (const [pagePath, htmlContent] of Object.entries(generatedPages)) {
        blobsToCreate.push({
          path: pagePath,
          content: htmlContent,
          encoding: 'utf-8',
        });
      }

      let uploadedCount = 0;
      const treeEntries = await runBatched(blobsToCreate, 4, async (item) => {
        uploadedCount += 1;
        showBanner(`Загрузка файлов в GitHub (${uploadedCount} из ${blobsToCreate.length})...`);
        const blobRes = await ghRequest('/git/blobs', {
          method: 'POST',
          body: JSON.stringify({ content: item.content, encoding: item.encoding }),
        });
        return {
          path: item.path,
          mode: '100644',
          type: 'blob',
          sha: blobRes.sha,
        };
      });

      // Mark stale project*.html and unreferenced deleted files for removal (sha: null)
      for (const repoPath of existingPaths) {
        if (/^project\d+\.html$/.test(repoPath) && !Object.prototype.hasOwnProperty.call(generatedPages, repoPath)) {
          treeEntries.push({ path: repoPath, mode: '100644', type: 'blob', sha: null });
        }
      }
      for (const delPath of state.deletedPaths) {
        if (existingPaths.has(delPath) && !referenced.has(delPath)) {
          treeEntries.push({ path: delPath, mode: '100644', type: 'blob', sha: null });
        }
      }

      showBanner('Создание коммита и публикация...');
      const newTree = await ghRequest('/git/trees', {
        method: 'POST',
        body: JSON.stringify({ base_tree: baseTreeSha, tree: treeEntries }),
      });

      const nowStr = new Date().toLocaleString('ru-RU');
      const newCommit = await ghRequest('/git/commits', {
        method: 'POST',
        body: JSON.stringify({
          message: `Обновление портфолио через админ-панель (${nowStr})`,
          tree: newTree.sha,
          parents: [headSha],
        }),
      });

      await ghRequest(`/git/refs/heads/${encodeURIComponent(branch)}`, {
        method: 'PATCH',
        body: JSON.stringify({ sha: newCommit.sha, force: false }),
      });

      // Reset dirty tracking & release object URLs
      for (const item of state.pendingUploads.values()) {
        URL.revokeObjectURL(item.objectUrl);
      }
      state.pendingUploads.clear();
      state.deletedPaths.clear();
      state.originalData = cloneJson(cleanData);
      state.data = cleanData;
      markDirty();
      renderAll();

      const liveUrl =
        repo.toLowerCase() === `${owner.toLowerCase()}.github.io`
          ? `https://${owner.toLowerCase()}.github.io/`
          : `https://${owner.toLowerCase()}.github.io/${encodeURIComponent(repo)}/`;

      showBanner(
        'Изменения опубликованы в GitHub. Сайт обновится автоматически в течение 30–60 секунд.',
        'success',
        [
          { label: 'Открыть коммит', href: `https://github.com/${owner}/${repo}/commit/${newCommit.sha}` },
          { label: 'Открыть живой сайт', href: liveUrl },
        ]
      );
    } catch (err) {
      let msg = err.message || 'Не удалось опубликовать изменения.';
      if (err.status === 401 || err.status === 403) {
        msg = 'Токен недействителен или отозван. Проверьте права токена (Contents: Read and write).';
      } else if (err.status === 422) {
        msg = 'В репозитории появились более новые изменения. Нажмите «Обновить» или повторите публикацию.';
      }
      showBanner(`Ошибка публикации: ${msg}`, 'error');
    } finally {
      state.isPublishing = false;
      updateDirtyUI();
    }
  }

  // Event wiring
  function enterWorkspace(loadedData, mode) {
    state.mode = mode;
    for (const item of state.pendingUploads.values()) {
      URL.revokeObjectURL(item.objectUrl);
    }
    state.pendingUploads.clear();
    state.deletedPaths.clear();
    state.data = cloneJson(loadedData);
    state.originalData = cloneJson(loadedData);
    state.selectedProjectId = state.data.projects[0]?.id ?? null;
    state.isDirty = false;

    const modeBadge = $('mode-badge');
    if (modeBadge) {
      modeBadge.textContent = mode === 'github' ? 'GitHub' : 'Локально';
      modeBadge.title = mode === 'github' ? `${state.auth.owner}/${state.auth.repo} (${state.auth.branch})` : 'Локальный предпросмотр';
    }

    $('auth-view').hidden = true;
    $('app-view').hidden = false;
    hideBanner();
    renderSpecPresets();
    renderAll();
  }

  function bindEvents() {
    // Show/hide token
    $('toggle-token-vis').addEventListener('click', () => {
      const inp = $('token-input');
      inp.type = inp.type === 'password' ? 'text' : 'password';
    });

    // Login form
    $('auth-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = $('auth-error');
      const btn = $('login-btn');
      errBox.hidden = true;

      const token = $('token-input').value.trim();
      const owner = $('repo-owner').value.trim() || 'Oylancha';
      const repo = $('repo-name').value.trim() || 'TheArchitect';
      const branch = $('repo-branch').value.trim() || 'main';

      if (!token) {
        errBox.textContent = 'Введите GitHub токен доступа.';
        errBox.hidden = false;
        return;
      }

      state.auth = { token, owner, repo, branch };
      btn.disabled = true;
      btn.textContent = 'Проверка токена...';

      try {
        const data = await verifyTokenAndLoad();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state.auth));
        enterWorkspace(data, 'github');
      } catch (err) {
        errBox.textContent = err.message || 'Не удалось подключиться к GitHub.';
        errBox.hidden = false;
      } finally {
        btn.disabled = false;
        btn.textContent = 'Войти через GitHub';
      }
    });

    // Local preview button
    $('local-preview-btn').addEventListener('click', async () => {
      const errBox = $('auth-error');
      errBox.hidden = true;
      try {
        const data = await loadLocalData();
        enterWorkspace(data, 'local');
      } catch (err) {
        errBox.textContent = err.message;
        errBox.hidden = false;
      }
    });

    // Tabs
    $('tab-projects').addEventListener('click', () => {
      state.activeTab = 'projects';
      $('tab-projects').setAttribute('aria-selected', 'true');
      $('tab-settings').setAttribute('aria-selected', 'false');
      $('projects-panel').hidden = false;
      $('settings-panel').hidden = true;
    });

    $('tab-settings').addEventListener('click', () => {
      state.activeTab = 'settings';
      $('tab-projects').setAttribute('aria-selected', 'false');
      $('tab-settings').setAttribute('aria-selected', 'true');
      $('projects-panel').hidden = true;
      $('settings-panel').hidden = false;
      renderSettings();
    });

    // Toolbar actions
    $('publish-btn').addEventListener('click', publishToGitHub);

    $('reload-btn').addEventListener('click', async () => {
      if (state.isDirty) {
        const ok = await confirmAction({
          title: 'Обновить данные?',
          message: 'Неопубликованные изменения будут потеряны. Загрузить актуальную версию?',
          okLabel: 'Обновить',
        });
        if (!ok) return;
      }
      try {
        const data = state.mode === 'github' ? await verifyTokenAndLoad() : await loadLocalData();
        enterWorkspace(data, state.mode);
        showBanner('Данные обновлены.', 'success');
      } catch (err) {
        showBanner(`Не удалось обновить: ${err.message}`, 'error');
      }
    });

    $('logout-btn').addEventListener('click', async () => {
      if (state.isDirty) {
        const ok = await confirmAction({
          title: 'Выйти из панели?',
          message: 'Есть неопубликованные правки. Вы уверены, что хотите выйти?',
          okLabel: 'Выйти',
        });
        if (!ok) return;
      }
      localStorage.removeItem(STORAGE_KEY);
      state.auth.token = '';
      $('token-input').value = '';
      $('app-view').hidden = true;
      $('auth-view').hidden = false;
      hideBanner();
    });

    // Sidebar controls
    $('project-search').addEventListener('input', (e) => {
      state.search = e.target.value;
      renderProjectList();
    });

    $('add-project-btn').addEventListener('click', () => {
      const projects = state.data.projects;
      const maxId = projects.reduce((m, p) => Math.max(m, p.id), 0);
      const nextId = maxId + 1;
      const firstCat = state.data.categories.find((c) => c.id !== 'all') || { id: 'hitech', label: 'Хай-Тек' };
      const newProj = {
        id: nextId,
        title: `Новый проект №${nextId}`,
        category: firstCat.id,
        categoryLabel: firstCat.label,
        summary: '',
        specs: [
          { label: 'Стиль', value: firstCat.label },
          { label: 'Этажность', value: '2 этажа' },
        ],
        images: [],
        brief: {
          lead: '',
          sections: [{ title: 'Первый этаж', note: '', items: [] }],
          closing: [],
        },
      };
      projects.push(newProj);
      state.selectedProjectId = nextId;
      state.filterCat = 'all';
      state.search = '';
      $('project-search').value = '';
      markDirty();
      renderSidebarFilters();
      renderProjectList();
      renderEditor();
      $('field-title').focus();
      $('field-title').select();
    });

    // Editor header buttons
    $('duplicate-project-btn').addEventListener('click', () => {
      const p = getSelectedProject();
      if (!p) return;
      const maxId = state.data.projects.reduce((m, x) => Math.max(m, x.id), 0);
      const copy = cloneJson(p);
      copy.id = maxId + 1;
      copy.title = `${p.title} (копия)`;
      const idx = state.data.projects.indexOf(p);
      state.data.projects.splice(idx + 1, 0, copy);
      state.selectedProjectId = copy.id;
      markDirty();
      renderProjectList();
      renderEditor();
    });

    $('revert-project-btn').addEventListener('click', async () => {
      const p = getSelectedProject();
      if (!p) return;
      const orig = getOriginalProject(p.id);
      if (!orig) return;
      const ok = await confirmAction({
        title: 'Отменить правки проекта?',
        message: `Все изменения в «Проект №${pad2(p.id)}» вернутся к сохранённой версии.`,
        okLabel: 'Отменить правки',
      });
      if (!ok) return;
      const idx = state.data.projects.indexOf(p);
      state.data.projects[idx] = cloneJson(orig);
      markDirty();
      renderProjectList();
      renderEditor();
    });

    $('delete-project-btn').addEventListener('click', async () => {
      const p = getSelectedProject();
      if (!p) return;
      const ok = await confirmAction({
        title: `Удалить Проект №${pad2(p.id)}?`,
        message: `Проект «${p.title}» и его страница project${p.id}.html будут удалены при следующей публикации.`,
        okLabel: 'Удалить проект',
      });
      if (!ok) return;

      p.images.forEach((img) => {
        const pendingItem = state.pendingUploads.get(img.src);
        if (pendingItem) {
          URL.revokeObjectURL(pendingItem.objectUrl);
          state.pendingUploads.delete(img.src);
        } else {
          state.deletedPaths.add(img.src);
        }
      });

      const idx = state.data.projects.indexOf(p);
      state.data.projects.splice(idx, 1);
      state.selectedProjectId = state.data.projects[Math.max(0, idx - 1)]?.id ?? null;
      markDirty();
      renderProjectList();
      renderEditor();
    });

    // Project fields
    $('field-id').addEventListener('change', (e) => {
      const p = getSelectedProject();
      if (!p) return;
      const val = parseInt(e.target.value, 10);
      if (!Number.isInteger(val) || val < 1) {
        e.target.value = p.id;
        return;
      }
      if (val !== p.id && state.data.projects.some((x) => x.id === val)) {
        showBanner(`Номер №${val} уже занят другим проектом.`, 'error');
        e.target.value = p.id;
        return;
      }
      p.id = val;
      state.selectedProjectId = val;
      $('field-id-hint').textContent = `Страница: project${val}.html`;
      $('editor-project-badge').textContent = `Проект №${pad2(val)}`;
      markDirty();
      renderProjectList();
    });

    $('field-title').addEventListener('input', (e) => {
      const p = getSelectedProject();
      if (!p) return;
      p.title = e.target.value;
      markDirty();
      renderProjectList();
    });

    $('field-category').addEventListener('change', (e) => {
      const p = getSelectedProject();
      if (!p) return;
      const prevCatObj = state.data.categories.find((c) => c.id === p.category);
      p.category = e.target.value;
      const nextCatObj = state.data.categories.find((c) => c.id === p.category);
      if (nextCatObj && (!p.categoryLabel || p.categoryLabel === prevCatObj?.label)) {
        p.categoryLabel = nextCatObj.label;
        $('field-category-label').value = nextCatObj.label;
      }
      markDirty();
      renderProjectList();
    });

    $('field-category-label').addEventListener('input', (e) => {
      const p = getSelectedProject();
      if (!p) return;
      p.categoryLabel = e.target.value;
      markDirty();
    });

    $('field-summary').addEventListener('input', (e) => {
      const p = getSelectedProject();
      if (!p) return;
      p.summary = e.target.value;
      $('summary-char-count').textContent = `${e.target.value.length} симв.`;
      markDirty();
    });

    $('add-spec-btn').addEventListener('click', () => {
      const p = getSelectedProject();
      if (!p) return;
      p.specs.push({ label: '', value: '' });
      markDirty();
      renderSpecs();
    });

    // Dropzone & image upload
    const dropzone = $('image-dropzone');
    const fileInput = $('image-file-input');

    const handleFiles = async (fileList) => {
      const p = getSelectedProject();
      if (!p) return;
      const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
      if (files.length === 0) return;

      const compress = $('compress-toggle').checked;
      hideBanner();

      for (const file of files) {
        try {
          const processed = await processImageFile(file, compress);
          const existingSrcs = p.images.map((x) => x.src);
          const path = makeProjectImagePath(p.id, existingSrcs, processed.ext);
          state.pendingUploads.set(path, {
            base64: processed.base64,
            mime: processed.mime,
            size: processed.size,
            objectUrl: processed.objectUrl,
          });
          p.images.push({ src: path, width: processed.width, height: processed.height });
        } catch (err) {
          showBanner(err.message, 'error');
        }
      }
      markDirty();
      renderImages();
      renderProjectList();
    };

    dropzone.addEventListener('click', () => fileInput.click());
    dropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        fileInput.click();
      }
    });
    fileInput.addEventListener('change', () => {
      handleFiles(fileInput.files);
      fileInput.value = '';
    });
    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('is-dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('is-dragover');
      handleFiles(e.dataTransfer.files);
    });

    // Brief
    $('field-brief-lead').addEventListener('input', (e) => {
      const p = getSelectedProject();
      if (!p) return;
      p.brief = p.brief || { lead: '', sections: [], closing: [] };
      p.brief.lead = e.target.value;
      markDirty();
    });

    document.querySelectorAll('[data-add-section]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = getSelectedProject();
        if (!p) return;
        p.brief = p.brief || { lead: '', sections: [], closing: [] };
        p.brief.sections.push({
          title: btn.dataset.addSection || '',
          note: '',
          items: [''],
        });
        markDirty();
        renderBriefSections();
      });
    });

    $('add-closing-btn').addEventListener('click', () => {
      const p = getSelectedProject();
      if (!p) return;
      p.brief = p.brief || { lead: '', sections: [], closing: [] };
      p.brief.closing.push('');
      markDirty();
      renderBriefSections();
    });

    // Site settings
    $('setting-brand').addEventListener('input', (e) => {
      state.data.site.brand = e.target.value;
      markDirty();
    });
    $('setting-phone').addEventListener('input', (e) => {
      state.data.site.phone = e.target.value;
      state.data.site.phoneHref = formatPhoneHref(e.target.value);
      markDirty();
    });
    $('setting-whatsapp').addEventListener('input', (e) => {
      state.data.site.whatsappNumber = e.target.value.replace(/\D/g, '');
      e.target.value = state.data.site.whatsappNumber;
      markDirty();
    });
    $('setting-instagram').addEventListener('input', (e) => {
      state.data.site.instagramUrl = e.target.value;
      markDirty();
    });
    $('hero-alt-input').addEventListener('input', (e) => {
      state.data.site.heroImage.alt = e.target.value;
      markDirty();
    });

    $('hero-upload-btn').addEventListener('click', () => $('hero-file-input').click());
    $('hero-file-input').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const processed = await processImageFile(file, true);
        const heroPath = 'assets/images/hero/main.jpg';
        const prevPending = state.pendingUploads.get(heroPath);
        if (prevPending) URL.revokeObjectURL(prevPending.objectUrl);
        state.pendingUploads.set(heroPath, {
          base64: processed.base64,
          mime: processed.mime,
          size: processed.size,
          objectUrl: processed.objectUrl,
        });
        state.data.site.heroImage.src = heroPath;
        state.data.site.heroImage.width = processed.width;
        state.data.site.heroImage.height = processed.height;
        markDirty();
        renderSettings();
      } catch (err) {
        showBanner(err.message, 'error');
      } finally {
        e.target.value = '';
      }
    });

    $('add-category-btn').addEventListener('click', () => {
      const label = 'Новая категория';
      let id = slugifyCategory(label);
      const used = new Set(state.data.categories.map((c) => c.id));
      let n = 2;
      while (used.has(id)) {
        id = `${slugifyCategory(label)}-${n}`;
        n += 1;
      }
      state.data.categories.push({ id, label });
      markDirty();
      renderSettings();
      renderSidebarFilters();
      renderCategorySelect(getSelectedProject()?.category);
    });

    // JSON Backup Export / Import
    $('export-json-btn').addEventListener('click', () => {
      const blob = new Blob([`${JSON.stringify(state.data, null, 2)}\n`], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'projects.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    $('import-json-btn').addEventListener('click', () => $('import-json-input').click());
    $('import-json-input').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (!parsed.site || !Array.isArray(parsed.projects) || !Array.isArray(parsed.categories)) {
          throw new Error('Файл не соответствует формату projects.json');
        }
        state.data = parsed;
        state.selectedProjectId = parsed.projects[0]?.id ?? null;
        markDirty();
        renderAll();
        showBanner('База проектов загружена из файла. Нажмите «Опубликовать на сайт», чтобы применить.', 'success');
      } catch (err) {
        showBanner(`Ошибка импорта: ${err.message}`, 'error');
      } finally {
        e.target.value = '';
      }
    });

    // Quick image preview modal
    $('img-preview-close').addEventListener('click', closeImagePreview);
    $('img-preview-modal').addEventListener('click', (e) => {
      if (e.target === $('img-preview-modal')) closeImagePreview();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && $('img-preview-modal').classList.contains('is-open')) {
        closeImagePreview();
      }
    });

    window.addEventListener('beforeunload', (e) => {
      if (state.isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    });
  }

  async function init() {
    initTheme();
    bindEvents();

    // Auto-restore saved session if available
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved?.token) {
          state.auth = {
            token: saved.token,
            owner: saved.owner || 'Oylancha',
            repo: saved.repo || 'TheArchitect',
            branch: saved.branch || 'main',
          };
          $('token-input').value = state.auth.token;
          $('repo-owner').value = state.auth.owner;
          $('repo-name').value = state.auth.repo;
          $('repo-branch').value = state.auth.branch;

          const loginBtn = $('login-btn');
          loginBtn.disabled = true;
          loginBtn.textContent = 'Подключение к GitHub...';
          try {
            const data = await verifyTokenAndLoad();
            enterWorkspace(data, 'github');
          } catch (err) {
            const errBox = $('auth-error');
            errBox.textContent = `Не удалось восстановить сессию: ${err.message}`;
            errBox.hidden = false;
          } finally {
            loginBtn.disabled = false;
            loginBtn.textContent = 'Войти через GitHub';
          }
        }
      }
    } catch {}
  }

  document.addEventListener('DOMContentLoaded', init);
})();
