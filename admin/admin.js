/**
 * Admin Panel logic for feedbackCourses
 * - Password login gate (SHA-256 verified against feedco_settings or default password)
 * - Course & group sidebar menu (create, edit, delete, private random link copy & rotation)
 * - Monthly gallery-calendar-report editor with multi-photo drag-and-drop upload
 */

(function () {
  const pb = new FeedCoClient();

  let courses = [];
  let selectedCourseId = null;
  let reports = [];
  let selectedReportId = null;

  // Draft photo state for the currently open month report
  let draftPbPhotos = [];        // existing PocketBase filenames
  let removedPbPhotos = [];      // filenames marked for deletion on save
  let draftPhotoUrls = [];       // [{ url, caption }]
  let pendingFiles = [];         // File objects queued for upload on save

  // Immich state
  let immichConfig = { url: '', apiKey: '', useProxy: false };
  let immichResults = [];        // [{ asset, ts }]
  let immichSelectedIds = new Set();
  let immichObjectUrls = [];     // cleaned up when modal closes/reloads

  const $ = (id) => document.getElementById(id);

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('opacity-0', 'translate-y-2');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('opacity-0', 'translate-y-2'), 2400);
  }

  function buildParentUrl(shareToken) {
    const url = new URL('../', window.location.href);
    url.searchParams.set('g', shareToken);
    return url.toString();
  }

  function updateBackendBadge() {
    const pill = $('pb-status-pill');
    if (pb.mode === 'pocketbase') {
      pill.textContent = '● PocketBase Live (feedco_)';
      pill.className = 'inline-flex items-center gap-1 text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200';
    } else {
      pill.textContent = '● Local Mode (import pb_schema.json for cloud)';
      pill.className = 'inline-flex items-center gap-1 text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200';
    }
    $('sf-mode').textContent = pb.mode === 'pocketbase' ? 'PocketBase Cloud (db.zece.info)' : 'Local Browser Storage (demo/offline)';
  }

  // ==========================================================
  // COURSES / GROUPS SIDEBAR
  // ==========================================================
  function renderCoursesList() {
    const q = ($('course-search').value || '').trim().toLowerCase();
    const filtered = courses.filter((c) =>
      !q ||
      (c.title || '').toLowerCase().includes(q) ||
      (c.course_name || '').toLowerCase().includes(q) ||
      (c.teacher || '').toLowerCase().includes(q)
    );

    const container = $('courses-list');
    if (filtered.length === 0) {
      container.innerHTML = `<div class="py-8 text-center text-xs text-slate-400">No groups found.</div>`;
      return;
    }

    container.innerHTML = filtered
      .map((c) => {
        const active = c.id === selectedCourseId;
        return `
          <button type="button" data-select-course="${escapeHtml(c.id)}"
            class="w-full text-left rounded-xl p-3 border transition ${active ? 'bg-slate-900 text-white border-slate-900 shadow-xs' : 'bg-white text-slate-800 border-slate-200/80 hover:border-slate-300 hover:bg-slate-50'}">
            <div class="flex items-center justify-between gap-2 mb-0.5">
              <div class="flex items-center gap-2 min-w-0">
                <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${escapeHtml(c.accent_color || '#2563eb')}"></span>
                <span class="text-[10.5px] font-bold uppercase tracking-wider truncate ${active ? 'text-slate-300' : 'text-slate-400'}">${escapeHtml(c.course_name || 'Course')}</span>
              </div>
              <span class="text-[9.5px] font-bold uppercase px-1.5 py-0.5 rounded ${active ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-500'}">${escapeHtml((c.language || 'ro').toUpperCase())}</span>
            </div>
            <div class="text-xs font-bold truncate">${escapeHtml(c.title)}</div>
            ${c.schedule ? `<div class="text-[11px] truncate mt-0.5 ${active ? 'text-slate-300' : 'text-slate-500'}">${escapeHtml(c.schedule)}</div>` : ''}
          </button>
        `;
      })
      .join('');

    container.querySelectorAll('[data-select-course]').forEach((btn) => {
      btn.addEventListener('click', () => selectCourse(btn.getAttribute('data-select-course')));
    });
  }

  async function selectCourse(courseId) {
    selectedCourseId = courseId;
    renderCoursesList();

    const course = courses.find((c) => c.id === courseId);
    if (!course) {
      $('workspace-empty').classList.remove('hidden');
      $('workspace-active').classList.add('hidden');
      return;
    }

    $('workspace-empty').classList.add('hidden');
    $('workspace-active').classList.remove('hidden');

    $('adm-group-dot').style.backgroundColor = course.accent_color || '#2563eb';
    $('adm-course-name').textContent = course.course_name || 'Course';
    $('adm-group-title').textContent = course.title;
    const metaParts = [course.schedule, course.teacher, course.age_group].filter(Boolean);
    $('adm-group-meta').textContent = metaParts.join(' · ') || 'No schedule details set';

    const shareUrl = buildParentUrl(course.share_token);
    $('adm-share-url').textContent = shareUrl;
    $('btn-open-parent').href = shareUrl;

    reports = await pb.listReportsForCourse(course.id, false);
    selectedReportId = reports.length > 0 ? reports[0].id : null;
    renderMonthsStrip();
    loadSelectedReportIntoEditor();
  }

  // ==========================================================
  // MONTHS STRIP & REPORT EDITOR
  // ==========================================================
  function renderMonthsStrip() {
    const strip = $('months-strip');
    if (reports.length === 0) {
      strip.innerHTML = `<div class="text-xs text-slate-400 py-1">No months yet. Click <strong>+ Add Month</strong> to create your first monthly report.</div>`;
      return;
    }

    strip.innerHTML = reports
      .map((r, idx) => {
        const active = r.id === selectedReportId;
        const label = formatMonthLabel(r.year, r.month);
        const isDraft = r.published === false;
        return `
          <button type="button" data-select-report="${escapeHtml(r.id)}"
            class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition ${active ? 'bg-blue-600 text-white border-blue-600 shadow-xs' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}">
            <span>${escapeHtml(label)}</span>
            ${idx === 0 ? `<span class="text-[9.5px] px-1.5 py-0.5 rounded-full ${active ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-700'}">Latest</span>` : ''}
            ${isDraft ? `<span class="text-[9.5px] px-1.5 py-0.5 rounded-full ${active ? 'bg-white/20 text-white' : 'bg-amber-50 text-amber-700'}">Draft</span>` : ''}
          </button>
        `;
      })
      .join('');

    strip.querySelectorAll('[data-select-report]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedReportId = btn.getAttribute('data-select-report');
        renderMonthsStrip();
        loadSelectedReportIntoEditor();
      });
    });
  }

  function loadSelectedReportIntoEditor() {
    const card = $('report-editor-card');
    const rep = reports.find((r) => r.id === selectedReportId);
    if (!rep) {
      card.classList.add('hidden');
      return;
    }

    card.classList.remove('hidden');
    $('editor-month-title').textContent = formatMonthLabel(rep.year, rep.month);
    $('rep-published').checked = rep.published !== false;
    $('rep-headline').value = rep.headline || '';
    $('rep-summary').value = rep.summary || '';
    $('rep-char-count').textContent = `${($('rep-summary').value || '').length} chars`;
    $('rep-highlights').value = Array.isArray(rep.highlights) ? rep.highlights.join(', ') : '';

    draftPbPhotos = Array.isArray(rep.photos) ? rep.photos.slice() : [];
    removedPbPhotos = [];
    draftPhotoUrls = Array.isArray(rep.photo_urls)
      ? rep.photo_urls.map((p) => (typeof p === 'string' ? { url: p, caption: '' } : { url: p.url, caption: p.caption || '' }))
      : [];
    pendingFiles = [];

    renderAdminPhotosGrid(rep);
  }

  function renderAdminPhotosGrid(rep) {
    const grid = $('adm-photos-grid');
    const items = [];

    draftPbPhotos.forEach((fname) => {
      items.push({
        kind: 'pb',
        key: fname,
        src: pb.getFileUrl(rep, fname, '480x360'),
        label: fname
      });
    });

    draftPhotoUrls.forEach((p, idx) => {
      items.push({
        kind: 'url',
        idx,
        src: p.url,
        label: p.caption || 'Photo'
      });
    });

    pendingFiles.forEach((file, idx) => {
      items.push({
        kind: 'pending',
        idx,
        src: URL.createObjectURL(file),
        label: `New: ${file.name}`
      });
    });

    $('adm-photo-count').textContent = `${items.length} photo${items.length === 1 ? '' : 's'}${pendingFiles.length ? ` (${pendingFiles.length} unsaved)` : ''}`;

    if (items.length === 0) {
      grid.innerHTML = '';
      return;
    }

    grid.innerHTML = items
      .map((item, i) => `
        <div class="relative group rounded-xl overflow-hidden bg-slate-100 border border-slate-200 aspect-[4/3]">
          <img src="${escapeHtml(item.src)}" alt="" class="w-full h-full object-cover" />
          ${item.kind === 'pending' ? `<span class="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-blue-600 text-white">Pending</span>` : ''}
          <button type="button" data-rm-kind="${item.kind}" data-rm-key="${escapeHtml(item.key ?? item.idx)}"
            aria-label="Remove photo"
            class="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-slate-900/75 hover:bg-rose-600 text-white text-xs font-bold flex items-center justify-center transition">
            ✕
          </button>
          <div class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-2 py-1 text-[10px] text-white truncate">
            ${escapeHtml(item.label)}
          </div>
        </div>
      `)
      .join('');

    grid.querySelectorAll('[data-rm-kind]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const kind = btn.getAttribute('data-rm-kind');
        const key = btn.getAttribute('data-rm-key');
        if (kind === 'pb') {
          draftPbPhotos = draftPbPhotos.filter((f) => f !== key);
          removedPbPhotos.push(key);
        } else if (kind === 'url') {
          draftPhotoUrls.splice(Number(key), 1);
        } else if (kind === 'pending') {
          pendingFiles.splice(Number(key), 1);
        }
        renderAdminPhotosGrid(rep);
      });
    });
  }

  // ==========================================================
  // MODALS HELPERS
  // ==========================================================
  function openModal(id) { $(id).classList.remove('hidden'); }
  function closeModal(id) { $(id).classList.add('hidden'); }

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.getAttribute('data-close-modal')));
  });

  function openGroupModal(course = null) {
    $('modal-group-title').textContent = course ? 'Edit Group' : 'Create New Group';
    $('gf-id').value = course ? course.id : '';
    $('gf-course-name').value = course ? (course.course_name || '') : '';
    $('gf-title').value = course ? (course.title || '') : '';
    $('gf-day').value = course && course.day_of_week !== undefined ? String(course.day_of_week) : '6';
    $('gf-start-hour').value = course && course.start_hour !== undefined ? String(course.start_hour) : '10';
    $('gf-end-hour').value = course && course.end_hour !== undefined ? String(course.end_hour) : '12';
    $('gf-lang').value = (course && course.language) || 'ro';
    $('gf-schedule').value = course ? (course.schedule || '') : '';
    $('gf-teacher').value = course ? (course.teacher || '') : '';
    $('gf-age').value = course ? (course.age_group || '') : '';
    const col = (course && course.accent_color) || '#2563eb';
    $('gf-color').value = col;
    $('gf-color-hex').textContent = col;
    openModal('modal-group');
  }

  $('gf-color').addEventListener('input', (e) => {
    $('gf-color-hex').textContent = e.target.value;
  });

  // Populate Month selector in Add Month modal
  $('mf-month').innerHTML = MONTH_NAMES.map((name, i) => `<option value="${i + 1}">${name}</option>`).join('');

  // ==========================================================
  // ACTIONS & EVENT LISTENERS
  // ==========================================================
  $('course-search').addEventListener('input', renderCoursesList);
  $('btn-new-group').addEventListener('click', () => openGroupModal(null));
  $('btn-empty-new-group').addEventListener('click', () => openGroupModal(null));

  $('btn-edit-group').addEventListener('click', () => {
    const course = courses.find((c) => c.id === selectedCourseId);
    if (course) openGroupModal(course);
  });

  $('group-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = $('gf-id').value;
    const dayOfWeek = Number($('gf-day').value);
    const startHour = Number($('gf-start-hour').value);
    const endHour = Number($('gf-end-hour').value);
    const lang = $('gf-lang').value || 'ro';
    const manualSched = $('gf-schedule').value.trim();
    const payload = {
      course_name: $('gf-course-name').value.trim(),
      title: $('gf-title').value.trim(),
      day_of_week: dayOfWeek,
      start_hour: startHour,
      end_hour: endHour,
      language: lang,
      schedule: manualSched || formatScheduleLabel(dayOfWeek, startHour, endHour, lang),
      teacher: $('gf-teacher').value.trim(),
      age_group: $('gf-age').value.trim(),
      accent_color: $('gf-color').value || '#2563eb'
    };
    try {
      let saved;
      if (id) {
        saved = await pb.updateCourse(id, payload);
        showToast('Group updated');
      } else {
        saved = await pb.createCourse(payload);
        showToast('Group created with private link');
      }
      closeModal('modal-group');
      courses = await pb.listCourses();
      await selectCourse(saved.id);
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  });

  $('btn-delete-group').addEventListener('click', async () => {
    const course = courses.find((c) => c.id === selectedCourseId);
    if (!course) return;
    if (!confirm(`Delete "${course.title}" and all its monthly reports?`)) return;
    try {
      await pb.deleteCourse(course.id);
      courses = await pb.listCourses();
      await selectCourse(courses[0]?.id || null);
      showToast('Group deleted');
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  });

  $('btn-copy-link').addEventListener('click', async () => {
    const url = $('adm-share-url').textContent;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Private parent link copied!');
    } catch {
      const tmp = document.createElement('textarea');
      tmp.value = url;
      document.body.appendChild(tmp);
      tmp.select();
      document.execCommand('copy');
      document.body.removeChild(tmp);
      showToast('Private parent link copied!');
    }
  });

  $('btn-regen-link').addEventListener('click', async () => {
    const course = courses.find((c) => c.id === selectedCourseId);
    if (!course) return;
    if (!confirm('Generate a new random link? Parents using the previous link will need the new URL.')) return;
    try {
      const updated = await pb.updateCourse(course.id, { share_token: generateShareToken(16) });
      const idx = courses.findIndex((c) => c.id === course.id);
      if (idx !== -1) courses[idx] = updated;
      const shareUrl = buildParentUrl(updated.share_token);
      $('adm-share-url').textContent = shareUrl;
      $('btn-open-parent').href = shareUrl;
      showToast('New private link generated');
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  });

  $('btn-add-month').addEventListener('click', () => {
    const now = new Date();
    $('mf-month').value = String(now.getMonth() + 1);
    $('mf-year').value = String(now.getFullYear());
    openModal('modal-month');
  });

  $('month-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!selectedCourseId) return;
    const year = Number($('mf-year').value);
    const month = Number($('mf-month').value);
    const key = makeMonthKey(year, month);
    const existing = reports.find((r) => r.month_key === key);
    if (existing) {
      closeModal('modal-month');
      selectedReportId = existing.id;
      renderMonthsStrip();
      loadSelectedReportIntoEditor();
      showToast(`${formatMonthLabel(year, month)} already exists — opened it`);
      return;
    }

    try {
      const created = await pb.saveReport({
        course: selectedCourseId,
        year,
        month,
        headline: '',
        summary: 'Write what the kids learned and built during this month...',
        highlights: [],
        photo_urls: [],
        published: true
      });
      closeModal('modal-month');
      reports = await pb.listReportsForCourse(selectedCourseId, false);
      selectedReportId = created.id;
      renderMonthsStrip();
      loadSelectedReportIntoEditor();
      showToast(`Added ${formatMonthLabel(year, month)}`);
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  });

  $('rep-summary').addEventListener('input', (e) => {
    $('rep-char-count').textContent = `${e.target.value.length} chars`;
  });

  // Photo drag-and-drop & file picker
  const dropzone = $('photo-dropzone');
  const fileInput = $('photo-file-input');

  function queuePhotoFiles(fileList) {
    const rep = reports.find((r) => r.id === selectedReportId);
    if (!rep) return;
    const valid = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (valid.length === 0) return;
    pendingFiles.push(...valid);
    renderAdminPhotosGrid(rep);
    showToast(`${valid.length} photo${valid.length === 1 ? '' : 's'} queued — click Save Month Report`);
  }

  fileInput.addEventListener('change', (e) => {
    queuePhotoFiles(e.target.files);
    e.target.value = '';
  });

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('drag-over');
  });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('drag-over'));
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('drag-over');
    if (e.dataTransfer?.files) queuePhotoFiles(e.dataTransfer.files);
  });

  $('btn-add-photo-url').addEventListener('click', () => {
    const rep = reports.find((r) => r.id === selectedReportId);
    const url = $('photo-url-input').value.trim();
    const caption = $('photo-caption-input').value.trim();
    if (!rep || !url) return;
    draftPhotoUrls.push({ url, caption });
    $('photo-url-input').value = '';
    $('photo-caption-input').value = '';
    renderAdminPhotosGrid(rep);
    showToast('Photo URL added — click Save Month Report');
  });

  $('btn-save-month').addEventListener('click', async () => {
    const rep = reports.find((r) => r.id === selectedReportId);
    if (!rep) return;

    const btn = $('btn-save-month');
    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Saving...';

    try {
      const highlights = $('rep-highlights').value
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const saved = await pb.saveReport(
        {
          id: rep.id,
          course: selectedCourseId,
          year: rep.year,
          month: rep.month,
          headline: $('rep-headline').value,
          summary: $('rep-summary').value,
          highlights,
          photo_urls: draftPhotoUrls,
          published: $('rep-published').checked
        },
        pendingFiles,
        removedPbPhotos
      );

      reports = await pb.listReportsForCourse(selectedCourseId, false);
      selectedReportId = saved.id;
      renderMonthsStrip();
      loadSelectedReportIntoEditor();
      showToast('Month report saved!');
    } catch (err) {
      showToast(`Save failed: ${err.message}`);
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  });

  $('btn-delete-month').addEventListener('click', async () => {
    const rep = reports.find((r) => r.id === selectedReportId);
    if (!rep) return;
    if (!confirm(`Delete the ${formatMonthLabel(rep.year, rep.month)} report and its photos?`)) return;
    try {
      await pb.deleteReport(rep.id);
      reports = await pb.listReportsForCourse(selectedCourseId, false);
      selectedReportId = reports[0]?.id || null;
      renderMonthsStrip();
      loadSelectedReportIntoEditor();
      showToast('Month report deleted');
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  });

  // ==========================================================
  // IMMICH SCHEDULE-FILTERED PHOTO PICKER
  // ==========================================================
  function cleanupImmichUrls() {
    immichObjectUrls.forEach((u) => URL.revokeObjectURL(u));
    immichObjectUrls = [];
  }

  function updateImmichSelectedUI() {
    const n = immichSelectedIds.size;
    $('immich-selected-count').textContent = `${n} photo${n === 1 ? '' : 's'} selected`;
    $('btn-immich-import').disabled = n === 0;
    $('btn-immich-import').textContent = n > 0 ? `Import ${n} Photo${n === 1 ? '' : 's'}` : 'Import Selected Photos';
  }

  function computeImmichDateRange() {
    const mode = $('immich-range').value;
    const now = new Date();
    let after;
    let before = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

    if (mode === 'month') {
      const rep = reports.find((r) => r.id === selectedReportId);
      const y = rep ? rep.year : now.getFullYear();
      const m = rep ? rep.month : (now.getMonth() + 1);
      after = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0));
      before = new Date(Date.UTC(y, m, 0, 23, 59, 59));
    } else {
      const monthsBack = mode === '1m' ? 1 : (mode === '3m' ? 3 : 2);
      after = new Date(now.getFullYear(), now.getMonth() - monthsBack, now.getDate(), 0, 0, 0);
    }
    return { takenAfter: after.toISOString(), takenBefore: before.toISOString() };
  }

  async function runImmichSearch() {
    cleanupImmichUrls();
    immichSelectedIds.clear();
    updateImmichSelectedUI();

    const course = courses.find((c) => c.id === selectedCourseId);
    const body = $('immich-body');

    const dayIdx = course && course.day_of_week !== undefined ? Number(course.day_of_week) : 6;
    const startH = course && course.start_hour !== undefined ? Number(course.start_hour) : 10;
    const endH = course && course.end_hour !== undefined ? Number(course.end_hour) : 12;
    const buffer = Number($('immich-buffer').value);
    const useSched = $('immich-use-schedule').checked;
    const pad = (h) => `${String(Math.max(0, Math.min(24, Math.floor(h)))).padStart(2, '0')}:${h % 1 ? '30' : '00'}`;

    $('immich-filter-summary').textContent = useSched
      ? `${course?.title || 'Group'} · ${DAY_NAMES_EN[dayIdx]}s · ${buffer >= 24 ? 'All day' : `${pad(startH - buffer)}–${pad(endH + buffer)} (±${buffer}h)`}`
      : `${course?.title || 'Group'} · Showing all photos in selected date range`;

    const client = new ImmichClient(immichConfig);
    if (!client.isConfigured()) {
      body.innerHTML = `
        <div class="py-12 text-center space-y-3">
          <div class="text-3xl">🔌</div>
          <h4 class="text-sm font-bold text-slate-800">Connect your Immich server first</h4>
          <p class="text-xs text-slate-500 max-w-sm mx-auto">Add your Immich URL and API Key in Settings to automatically filter photos taken during this group's lesson hours.</p>
          <button id="btn-immich-go-settings" type="button"
            class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition">
            Open Immich Settings
          </button>
        </div>
      `;
      $('btn-immich-go-settings').addEventListener('click', () => {
        closeModal('modal-immich');
        openSettingsModal();
      });
      return;
    }

    body.innerHTML = `
      <div class="py-14 text-center space-y-2.5">
        <div class="w-8 h-8 border-2 border-slate-200 border-t-indigo-600 rounded-full animate-spin mx-auto"></div>
        <p class="text-xs font-medium text-slate-500">Querying Immich for matching lesson photos...</p>
      </div>
    `;

    try {
      const { takenAfter, takenBefore } = computeImmichDateRange();
      immichResults = await client.searchLessonPhotos({
        takenAfter,
        takenBefore,
        dayOfWeek: dayIdx,
        startHour: startH,
        endHour: endH,
        bufferHours: buffer,
        filterBySchedule: useSched
      });

      if (immichResults.length === 0) {
        body.innerHTML = `
          <div class="py-12 text-center space-y-2">
            <div class="text-3xl">📷</div>
            <h4 class="text-sm font-bold text-slate-800">No photos matched this time window</h4>
            <p class="text-xs text-slate-500">Try widening the range to <strong>Last 3 months</strong>, increasing the hour buffer, or unchecking <strong>Match group day &amp; hours</strong>.</p>
          </div>
        `;
        return;
      }

      // Group photos by lesson date (newest date first)
      const groups = new Map();
      for (const item of immichResults) {
        if (!groups.has(item.ts.dateKey)) groups.set(item.ts.dateKey, []);
        groups.get(item.ts.dateKey).push(item);
      }

      body.innerHTML = Array.from(groups.entries())
        .map(([dateKey, items]) => {
          const [y, m, d] = dateKey.split('-').map(Number);
          const dayName = DAY_NAMES_EN[items[0].ts.dayOfWeek];
          const niceDate = `${dayName}, ${d} ${MONTH_NAMES[m - 1]} ${y}`;
          return `
            <div class="space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <div class="text-xs font-bold text-slate-800">${escapeHtml(niceDate)} <span class="text-slate-400 font-medium">(${items.length})</span></div>
                <button type="button" data-select-date="${escapeHtml(dateKey)}"
                  class="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 transition">Select all from this lesson</button>
              </div>
              <div class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                ${items.map(({ asset, ts }) => `
                  <button type="button" data-immich-id="${escapeHtml(asset.id)}" data-immich-date="${escapeHtml(dateKey)}"
                    class="immich-tile relative aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 border-2 border-transparent hover:border-indigo-400 focus:outline-none transition">
                    <img data-thumb-id="${escapeHtml(asset.id)}" alt="" class="w-full h-full object-cover opacity-0 transition-opacity duration-200" />
                    <span class="immich-check hidden absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold items-center justify-center shadow">✓</span>
                    <span class="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/60 text-[10px] font-mono text-white">${escapeHtml(ts.timeStr)}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          `;
        })
        .join('');

      // Wire selection clicks
      const toggleTile = (btn, forceState = null) => {
        const id = btn.getAttribute('data-immich-id');
        const next = forceState !== null ? forceState : !immichSelectedIds.has(id);
        if (next) immichSelectedIds.add(id);
        else immichSelectedIds.delete(id);
        btn.classList.toggle('border-indigo-600', next);
        btn.classList.toggle('border-transparent', !next);
        const chk = btn.querySelector('.immich-check');
        chk.classList.toggle('hidden', !next);
        chk.classList.toggle('flex', next);
      };

      body.querySelectorAll('.immich-tile').forEach((btn) => {
        btn.addEventListener('click', () => {
          toggleTile(btn);
          updateImmichSelectedUI();
        });
      });

      body.querySelectorAll('[data-select-date]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const dk = btn.getAttribute('data-select-date');
          body.querySelectorAll(`.immich-tile[data-immich-date="${dk}"]`).forEach((tile) => toggleTile(tile, true));
          updateImmichSelectedUI();
        });
      });

      // Stream thumbnails cleanly with concurrency limit
      const imgEls = Array.from(body.querySelectorAll('img[data-thumb-id]'));
      let cursor = 0;
      async function worker() {
        while (cursor < imgEls.length) {
          const img = imgEls[cursor++];
          const id = img.getAttribute('data-thumb-id');
          try {
            const blob = await client.fetchThumbnailBlob(id, 'thumbnail');
            const objUrl = URL.createObjectURL(blob);
            immichObjectUrls.push(objUrl);
            img.src = objUrl;
            img.classList.remove('opacity-0');
          } catch { /* skip broken thumb */ }
        }
      }
      await Promise.all([worker(), worker(), worker(), worker()]);
    } catch (err) {
      body.innerHTML = `
        <div class="py-10 text-center space-y-2.5">
          <div class="text-2xl">⚠️</div>
          <h4 class="text-sm font-bold text-rose-700">Could not load photos from Immich</h4>
          <p class="text-xs text-slate-600 max-w-md mx-auto">${escapeHtml(err.message)}</p>
          <p class="text-[11px] text-slate-400 max-w-md mx-auto">If this is a CORS error, open <strong>Settings</strong> and enable <code>immich-proxy.php</code> (on PHP hosting) or allow this origin in Immich.</p>
        </div>
      `;
    }
  }

  $('btn-open-immich').addEventListener('click', () => {
    openModal('modal-immich');
    runImmichSearch();
  });

  $('btn-immich-reload').addEventListener('click', runImmichSearch);
  $('immich-range').addEventListener('change', runImmichSearch);
  $('immich-buffer').addEventListener('change', runImmichSearch);
  $('immich-use-schedule').addEventListener('change', runImmichSearch);

  $('btn-immich-import').addEventListener('click', async () => {
    const rep = reports.find((r) => r.id === selectedReportId);
    if (!rep || immichSelectedIds.size === 0) return;

    const btn = $('btn-immich-import');
    btn.disabled = true;
    btn.textContent = 'Importing...';

    const client = new ImmichClient(immichConfig);
    let imported = 0;
    try {
      for (const assetId of immichSelectedIds) {
        const blob = await client.fetchThumbnailBlob(assetId, 'preview');
        const file = new File([blob], `immich_${assetId.slice(0, 8)}.jpg`, { type: blob.type || 'image/jpeg' });
        pendingFiles.push(file);
        imported++;
      }
      renderAdminPhotosGrid(rep);
      closeModal('modal-immich');
      cleanupImmichUrls();
      showToast(`Imported ${imported} photo${imported === 1 ? '' : 's'} — click Save Month Report`);
    } catch (err) {
      showToast(`Import error: ${err.message}`);
    } finally {
      updateImmichSelectedUI();
    }
  });

  // Settings (Immich & Password)
  function openSettingsModal() {
    $('sf-immich-url').value = immichConfig.url || '';
    $('sf-immich-key').value = immichConfig.apiKey || '';
    $('sf-immich-proxy').checked = Boolean(immichConfig.useProxy);
    openModal('modal-settings');
  }

  $('btn-open-settings').addEventListener('click', openSettingsModal);

  $('immich-settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      immichConfig = await pb.saveImmichConfig({
        url: $('sf-immich-url').value,
        apiKey: $('sf-immich-key').value,
        useProxy: $('sf-immich-proxy').checked
      });
      showToast('Immich settings saved!');
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  });

  $('btn-test-immich').addEventListener('click', async () => {
    const testClient = new ImmichClient({
      url: $('sf-immich-url').value,
      apiKey: $('sf-immich-key').value,
      useProxy: $('sf-immich-proxy').checked
    });
    if (!testClient.isConfigured()) {
      showToast('Enter Immich URL and API Key first');
      return;
    }
    try {
      const res = await testClient.ping();
      showToast(`Immich connected! (${res.res || 'pong'})`);
    } catch (err) {
      showToast(`Connection failed: ${err.message}`);
    }
  });

  $('password-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nextPass = $('sf-new-pass').value;
    if (nextPass.length < 4) return;
    try {
      await pb.updateAdminPassword(nextPass);
      $('sf-new-pass').value = '';
      closeModal('modal-settings');
      showToast('Admin password updated!');
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  });

  // ==========================================================
  // AUTH GATE & BOOT
  // ==========================================================
  async function enterAdmin() {
    $('view-login').classList.add('hidden');
    $('view-admin').classList.remove('hidden');
    updateBackendBadge();
    immichConfig = await pb.getImmichConfig();
    courses = await pb.seedDefaultGroupsIfEmpty();
    renderCoursesList();
    if (courses.length > 0) {
      await selectCourse(courses[0].id);
    } else {
      await selectCourse(null);
    }
  }

  let isFirstRunLocalSetup = false;

  function configureLoginScreen() {
    if (pb.mode === 'pocketbase') {
      isFirstRunLocalSetup = false;
      $('login-heading').textContent = 'feedbackCourses Admin';
      $('login-subtitle').innerHTML = 'Sign in with your <code class="text-slate-700 font-semibold">feedco@zece.info</code> PocketBase password.';
      $('login-confirm-wrap').classList.add('hidden');
      $('login-password-confirm').required = false;
      $('login-submit-btn').textContent = 'Sign In';
      $('login-mode-hint').textContent = 'PocketBase Auth (db.zece.info)';
    } else if (!pb.hasLocalAdminPassword()) {
      isFirstRunLocalSetup = true;
      $('login-heading').textContent = 'Set Your Admin Password';
      $('login-subtitle').textContent = 'First-time local setup: choose a password to protect your admin panel (never stored in Git).';
      $('login-confirm-wrap').classList.remove('hidden');
      $('login-password-confirm').required = true;
      $('login-submit-btn').textContent = 'Save Password & Enter';
      $('login-mode-hint').textContent = 'Local Mode (SHA-256 hash only)';
    } else {
      isFirstRunLocalSetup = false;
      $('login-heading').textContent = 'feedbackCourses Admin';
      $('login-subtitle').textContent = 'Enter your admin password to manage courses, monthly reports, and private parent links.';
      $('login-confirm-wrap').classList.add('hidden');
      $('login-password-confirm').required = false;
      $('login-submit-btn').textContent = 'Sign In';
      $('login-mode-hint').textContent = 'Local Mode (SHA-256 verified)';
    }
  }

  $('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const pass = $('login-password').value;
    const errEl = $('login-error');
    const btn = $('login-submit-btn');
    errEl.classList.add('hidden');

    if (isFirstRunLocalSetup) {
      const confirmPass = $('login-password-confirm').value;
      if (pass !== confirmPass) {
        errEl.textContent = 'Passwords do not match.';
        errEl.classList.remove('hidden');
        return;
      }
      await pb.setupLocalAdminPassword(pass);
      $('login-password').value = '';
      $('login-password-confirm').value = '';
      await enterAdmin();
      return;
    }

    btn.disabled = true;
    btn.textContent = 'Signing in...';
    try {
      await pb.loginAdmin(pass);
      $('login-password').value = '';
      await enterAdmin();
    } catch (err) {
      errEl.textContent = err.message || 'Incorrect password. Please try again.';
      errEl.classList.remove('hidden');
    } finally {
      btn.disabled = false;
      btn.textContent = isFirstRunLocalSetup ? 'Save Password & Enter' : 'Sign In';
    }
  });

  $('btn-logout').addEventListener('click', () => {
    pb.logout();
    $('view-admin').classList.add('hidden');
    $('view-login').classList.remove('hidden');
    configureLoginScreen();
  });

  async function boot() {
    await pb.init();
    configureLoginScreen();
    if (pb.isAdminAuthenticated()) {
      await enterAdmin();
    }
  }

  boot();
})();
