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
    $('gf-teacher').value = course ? (course.teacher || '') : ((pb.user && pb.user.name) || '');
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
    if (!confirm('Reset this group\'s link to a new <random>-<course-name> URL? Parents using the previous link will need the new URL.')) return;
    try {
      const updated = await pb.updateCourse(course.id, {
        share_token: generateCourseShareToken(course)
      });
      const idx = courses.findIndex((c) => c.id === course.id);
      if (idx !== -1) courses[idx] = updated;
      const shareUrl = buildParentUrl(updated.share_token);
      $('adm-share-url').textContent = shareUrl;
      $('btn-open-parent').href = shareUrl;
      showToast('Link reset to new format!');
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  });

  $('btn-reset-all-links').addEventListener('click', async () => {
    if (!courses.length) return;
    if (!confirm(`Reset private links for all ${courses.length} group(s) to the new <random>-<course-name> format?`)) return;
    const btn = $('btn-reset-all-links');
    btn.disabled = true;
    btn.textContent = 'Resetting...';
    try {
      for (const c of courses) {
        const updated = await pb.updateCourse(c.id, {
          share_token: generateCourseShareToken(c)
        });
        const idx = courses.findIndex((x) => x.id === c.id);
        if (idx !== -1) courses[idx] = updated;
      }
      if (selectedCourseId) {
        const active = courses.find((c) => c.id === selectedCourseId);
        if (active) {
          const shareUrl = buildParentUrl(active.share_token);
          $('adm-share-url').textContent = shareUrl;
          $('btn-open-parent').href = shareUrl;
        }
      }
      showToast(`Reset links for all ${courses.length} groups!`);
    } catch (err) {
      showToast(`Error: ${err.message}`);
    } finally {
      btn.disabled = false;
      btn.textContent = '↻ Reset All Links';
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

  // Settings & password update
  $('btn-open-settings').addEventListener('click', () => openModal('modal-settings'));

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
    const badge = $('adm-user-badge');
    if (pb.user && (pb.user.name || pb.user.email)) {
      badge.textContent = pb.isSuperAdmin()
        ? `${pb.user.email} (Admin)`
        : (pb.user.name || pb.user.email);
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
    courses = await pb.seedDefaultGroupsIfEmpty();
    renderCoursesList();
    if (courses.length > 0) {
      await selectCourse(courses[0].id);
    } else {
      await selectCourse(null);
    }
  }

  let authTab = 'signin'; // 'signin' | 'register'

  function setAuthTab(tab) {
    authTab = tab;
    const isReg = tab === 'register';
    $('tab-signin').className = !isReg
      ? 'py-1.5 rounded-lg text-xs font-bold bg-white text-slate-900 shadow-xs transition'
      : 'py-1.5 rounded-lg text-xs font-bold text-slate-500 hover:text-slate-900 transition';
    $('tab-register').className = isReg
      ? 'py-1.5 rounded-lg text-xs font-bold bg-white text-slate-900 shadow-xs transition'
      : 'py-1.5 rounded-lg text-xs font-bold text-slate-500 hover:text-slate-900 transition';
    $('register-name-wrap').classList.toggle('hidden', !isReg);
    $('login-name').required = isReg;
    $('login-confirm-wrap').classList.toggle('hidden', !isReg);
    $('login-password-confirm').required = isReg;
    $('login-submit-btn').textContent = isReg ? 'Create Account & Enter' : 'Sign In';
    $('login-error').classList.add('hidden');
  }

  $('tab-signin').addEventListener('click', () => setAuthTab('signin'));
  $('tab-register').addEventListener('click', () => setAuthTab('register'));

  $('btn-google-auth').addEventListener('click', () => {
    try {
      const redirectUrl = window.location.origin + window.location.pathname;
      pb.startOAuthLogin('google', redirectUrl);
    } catch (err) {
      $('login-error').textContent = err.message;
      $('login-error').classList.remove('hidden');
    }
  });

  function configureLoginScreen() {
    $('login-mode-hint').textContent = pb.mode === 'pocketbase'
      ? 'PocketBase Auth (db.zece.info)'
      : 'Local Mode (import pb_schema.json for cloud)';
    const hasGoogle = pb.oauthProviders.some((p) => p.name === 'google');
    $('google-auth-wrap').classList.toggle('hidden', !hasGoogle);
  }

  $('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('login-email').value.trim();
    const pass = $('login-password').value;
    const errEl = $('login-error');
    const btn = $('login-submit-btn');
    errEl.classList.add('hidden');

    if (authTab === 'register') {
      const name = $('login-name').value.trim();
      const confirmPass = $('login-password-confirm').value;
      if (pass !== confirmPass) {
        errEl.textContent = 'Passwords do not match.';
        errEl.classList.remove('hidden');
        return;
      }
      btn.disabled = true;
      btn.textContent = 'Creating account...';
      try {
        await pb.registerWithEmail({ name, email, password: pass });
        $('login-password').value = '';
        $('login-password-confirm').value = '';
        await enterAdmin();
      } catch (err) {
        errEl.textContent = err.message || 'Registration failed.';
        errEl.classList.remove('hidden');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Create Account & Enter';
      }
      return;
    }

    btn.disabled = true;
    btn.textContent = 'Signing in...';
    try {
      await pb.loginAdmin(email, pass);
      $('login-password').value = '';
      await enterAdmin();
    } catch (err) {
      errEl.textContent = err.message || 'Invalid email or password.';
      errEl.classList.remove('hidden');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Sign In';
    }
  });

  $('btn-logout').addEventListener('click', () => {
    pb.logout();
    $('view-admin').classList.add('hidden');
    $('view-login').classList.remove('hidden');
    setAuthTab('signin');
    configureLoginScreen();
  });

  async function boot() {
    await pb.init();
    await pb.loadAuthMethods();
    try {
      await pb.completeOAuthCallback();
    } catch (err) {
      $('login-error').textContent = err.message;
      $('login-error').classList.remove('hidden');
    }
    setAuthTab('signin');
    configureLoginScreen();
    if (pb.isAdminAuthenticated()) {
      await enterAdmin();
    }
  }

  boot();
})();
