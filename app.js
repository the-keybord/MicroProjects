/**
 * Parent / User View logic for feedbackCourses
 * - Loads a single group strictly via private ?g=<share_token> link
 * - Always opens on the most recent published month
 * - Top arrows + dropdown + keyboard arrows navigate between months
 * - Grid & inline swipe gallery + fullscreen touch-swipeable lightbox
 */

(function () {
  const pb = new FeedCoClient();

  let currentCourse = null;
  let reports = []; // sorted descending: index 0 = most recent month
  let activeReportIdx = 0;
  let activePhotos = [];
  let galleryMode = 'grid'; // 'grid' | 'swipe'
  let lbIndex = 0;

  // DOM helpers
  const $ = (id) => document.getElementById(id);

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderParagraphs(text) {
    const blocks = String(text || '')
      .trim()
      .split(/\n{2,}/)
      .filter(Boolean);
    if (blocks.length === 0) return '<p class="text-slate-400 italic">No summary text added for this month.</p>';
    return blocks
      .map((block) => `<p>${escapeHtml(block).replace(/\n/g, '<br />')}</p>`)
      .join('');
  }

  function showState(name) {
    $('state-loading').classList.toggle('hidden', name !== 'loading');
    $('state-private').classList.toggle('hidden', name !== 'private');
    $('state-report').classList.toggle('hidden', name !== 'report');
    $('month-nav-bar').classList.toggle('hidden', name !== 'report' || reports.length === 0);
  }

  function activeLang() {
    return (currentCourse && currentCourse.language) || 'ro';
  }

  function renderCourseHeader(course) {
    const loc = getLocale(course.language);
    const accent = course.accent_color || '#2563eb';
    $('group-accent-bar').style.backgroundColor = accent;
    $('ui-course-badge').textContent = course.course_name || 'Course';
    $('ui-course-badge').style.backgroundColor = `${accent}16`;
    $('ui-course-badge').style.color = accent;
    $('ui-group-title').textContent = course.title;
    document.title = `${course.title} — ${loc.summarySuffix}`;

    $('latest-badge').textContent = loc.latest;
    $('ui-highlights-heading').textContent = loc.practiced;
    $('ui-gallery-title').textContent = loc.galleryTitle;
    $('btn-view-grid').textContent = loc.grid;
    $('btn-view-swipe').textContent = loc.swipe;
    $('ui-empty-title').textContent = loc.noReportsTitle;
    $('ui-empty-desc').textContent = loc.noReportsDesc;

    if (course.age_group) {
      $('ui-age-badge').textContent = course.age_group;
      $('ui-age-badge').classList.remove('hidden');
    } else {
      $('ui-age-badge').classList.add('hidden');
    }

    const schedText = course.schedule || formatScheduleLabel(course.day_of_week, course.start_hour, course.end_hour, course.language);
    if (schedText) {
      $('ui-schedule').querySelector('span').textContent = schedText;
      $('ui-schedule').classList.remove('hidden');
    } else {
      $('ui-schedule').classList.add('hidden');
    }

    if (course.teacher) {
      $('ui-teacher').querySelector('span').textContent = course.teacher;
      $('ui-teacher').classList.remove('hidden');
    } else {
      $('ui-teacher').classList.add('hidden');
    }
  }

  function renderMonthNav() {
    const lang = activeLang();
    const loc = getLocale(lang);
    const select = $('month-select');
    select.innerHTML = reports
      .map((r, i) => `<option value="${i}">${escapeHtml(formatMonthLabel(r.year, r.month, lang))}</option>`)
      .join('');
    select.value = String(activeReportIdx);

    $('latest-badge').classList.toggle('hidden', activeReportIdx !== 0);
    $('month-counter').textContent = loc.monthOf(reports.length - activeReportIdx, reports.length);

    // Older month = activeReportIdx + 1 (left arrow); Newer month = activeReportIdx - 1 (right arrow)
    $('btn-prev-month').disabled = activeReportIdx >= reports.length - 1;
    $('btn-next-month').disabled = activeReportIdx <= 0;
  }

  function renderGallery() {
    const loc = getLocale(activeLang());
    const section = $('gallery-section');
    if (activePhotos.length === 0) {
      section.classList.add('hidden');
      return;
    }
    section.classList.remove('hidden');
    $('ui-photo-count').textContent = loc.galleryHint(activePhotos.length);

    const grid = $('gallery-grid');
    const swipe = $('gallery-swipe');

    grid.innerHTML = activePhotos
      .map((p, idx) => `
        <button type="button" data-photo-idx="${idx}" class="gallery-tile group text-left focus:outline-none focus:ring-2 focus:ring-blue-500">
          <img src="${escapeHtml(p.thumbUrl)}" alt="${escapeHtml(p.caption || `Photo ${idx + 1}`)}" loading="lazy" />
          ${p.caption ? `<div class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent px-2.5 py-2 text-[11px] font-medium text-white truncate opacity-0 group-hover:opacity-100 transition">${escapeHtml(p.caption)}</div>` : ''}
        </button>
      `)
      .join('');

    swipe.innerHTML = activePhotos
      .map((p, idx) => `
        <button type="button" data-photo-idx="${idx}" class="swipe-slide text-left rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/70 focus:outline-none">
          <div class="aspect-[4/3] w-full overflow-hidden bg-slate-200">
            <img src="${escapeHtml(p.fullUrl)}" alt="${escapeHtml(p.caption || `Photo ${idx + 1}`)}" loading="lazy" class="w-full h-full object-cover" />
          </div>
          ${p.caption ? `<div class="px-3.5 py-2.5 text-xs font-medium text-slate-600 bg-white">${escapeHtml(p.caption)}</div>` : ''}
        </button>
      `)
      .join('');

    grid.classList.toggle('hidden', galleryMode !== 'grid');
    swipe.classList.toggle('hidden', galleryMode !== 'swipe');

    $('btn-view-grid').className = galleryMode === 'grid'
      ? 'px-3 py-1 rounded-lg text-xs font-semibold bg-white text-slate-900 shadow-xs transition'
      : 'px-3 py-1 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition';
    $('btn-view-swipe').className = galleryMode === 'swipe'
      ? 'px-3 py-1 rounded-lg text-xs font-semibold bg-white text-slate-900 shadow-xs transition'
      : 'px-3 py-1 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition';

    section.querySelectorAll('[data-photo-idx]').forEach((btn) => {
      btn.addEventListener('click', () => openLightbox(Number(btn.getAttribute('data-photo-idx'))));
    });
  }

  function renderActiveReport() {
    if (reports.length === 0) {
      $('empty-reports').classList.remove('hidden');
      $('active-report-wrap').classList.add('hidden');
      $('month-nav-bar').classList.add('hidden');
      return;
    }

    $('empty-reports').classList.add('hidden');
    $('active-report-wrap').classList.remove('hidden');
    $('month-nav-bar').classList.remove('hidden');

    renderMonthNav();

    const rep = reports[activeReportIdx];
    const lang = activeLang();
    const loc = getLocale(lang);
    const accent = currentCourse.accent_color || '#2563eb';
    const monthLabel = formatMonthLabel(rep.year, rep.month, lang);

    const pill = $('ui-report-month-pill');
    pill.style.color = accent;
    pill.querySelector('span').textContent = `${monthLabel} · ${loc.summarySuffix}`;

    const headlineEl = $('ui-report-headline');
    if (rep.headline) {
      headlineEl.textContent = rep.headline;
      headlineEl.classList.remove('hidden');
    } else {
      headlineEl.classList.add('hidden');
    }

    $('ui-report-summary').innerHTML = renderParagraphs(rep.summary);

    const highlights = Array.isArray(rep.highlights) ? rep.highlights.filter(Boolean) : [];
    const hWrap = $('ui-highlights-wrap');
    if (highlights.length > 0) {
      hWrap.classList.remove('hidden');
      $('ui-highlights-list').innerHTML = highlights
        .map((h) => `<span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">${escapeHtml(h)}</span>`)
        .join('');
    } else {
      hWrap.classList.add('hidden');
    }

    activePhotos = pb.getReportPhotos(rep);
    renderGallery();
  }

  // ==========================================================
  // FULLSCREEN SWIPEABLE LIGHTBOX
  // ==========================================================
  function updateLightbox() {
    if (!activePhotos.length) return;
    const p = activePhotos[lbIndex];
    $('lb-img').src = p.fullUrl;
    $('lb-img').alt = p.caption || `Photo ${lbIndex + 1}`;
    $('lb-counter').textContent = `${lbIndex + 1} / ${activePhotos.length}`;
    $('lb-caption').textContent = p.caption || '';

    $('lb-thumbs').innerHTML = activePhotos
      .map((item, i) => `
        <button type="button" data-lb-thumb="${i}"
          class="w-12 h-9 rounded-lg overflow-hidden shrink-0 border-2 transition ${i === lbIndex ? 'border-white opacity-100 scale-105' : 'border-transparent opacity-50 hover:opacity-80'}">
          <img src="${escapeHtml(item.thumbUrl)}" alt="" class="w-full h-full object-cover" />
        </button>
      `)
      .join('');

    $('lb-thumbs').querySelectorAll('[data-lb-thumb]').forEach((b) => {
      b.addEventListener('click', () => {
        lbIndex = Number(b.getAttribute('data-lb-thumb'));
        updateLightbox();
      });
    });
  }

  function openLightbox(index) {
    lbIndex = Math.max(0, Math.min(index, activePhotos.length - 1));
    updateLightbox();
    $('lightbox').classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    $('lightbox').classList.remove('open');
    document.body.style.overflow = '';
  }

  function stepLightbox(delta) {
    if (!activePhotos.length) return;
    lbIndex = (lbIndex + delta + activePhotos.length) % activePhotos.length;
    updateLightbox();
  }

  // Touch swipe gestures on lightbox
  let touchStartX = 0;
  let touchDeltaX = 0;
  const lbStage = $('lb-stage');
  const lbImg = $('lb-img');

  lbStage.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    touchStartX = e.touches[0].clientX;
    touchDeltaX = 0;
    lbImg.style.transition = 'none';
  }, { passive: true });

  lbStage.addEventListener('touchmove', (e) => {
    if (e.touches.length !== 1) return;
    touchDeltaX = e.touches[0].clientX - touchStartX;
    lbImg.style.transform = `translateX(${touchDeltaX * 0.65}px)`;
  }, { passive: true });

  lbStage.addEventListener('touchend', () => {
    lbImg.style.transition = 'transform 0.18s ease-out, opacity 0.18s ease-out';
    lbImg.style.transform = 'translateX(0)';
    if (Math.abs(touchDeltaX) > 48) {
      stepLightbox(touchDeltaX < 0 ? 1 : -1);
    }
    touchDeltaX = 0;
  });

  // Event wiring
  $('btn-prev-month').addEventListener('click', () => {
    if (activeReportIdx < reports.length - 1) {
      activeReportIdx++;
      renderActiveReport();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  $('btn-next-month').addEventListener('click', () => {
    if (activeReportIdx > 0) {
      activeReportIdx--;
      renderActiveReport();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  $('month-select').addEventListener('change', (e) => {
    activeReportIdx = Number(e.target.value) || 0;
    renderActiveReport();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  $('btn-view-grid').addEventListener('click', () => {
    galleryMode = 'grid';
    renderGallery();
  });
  $('btn-view-swipe').addEventListener('click', () => {
    galleryMode = 'swipe';
    renderGallery();
  });

  $('lb-close').addEventListener('click', closeLightbox);
  $('lb-prev').addEventListener('click', () => stepLightbox(-1));
  $('lb-next').addEventListener('click', () => stepLightbox(1));
  $('lightbox').addEventListener('click', (e) => {
    if (e.target === $('lightbox') || e.target === lbStage) closeLightbox();
  });

  document.addEventListener('keydown', (e) => {
    const lbOpen = $('lightbox').classList.contains('open');
    if (lbOpen) {
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') stepLightbox(-1);
      else if (e.key === 'ArrowRight') stepLightbox(1);
    } else if (!$('state-report').classList.contains('hidden') && reports.length > 1) {
      if (e.key === 'ArrowLeft' && activeReportIdx < reports.length - 1) {
        activeReportIdx++;
        renderActiveReport();
      } else if (e.key === 'ArrowRight' && activeReportIdx > 0) {
        activeReportIdx--;
        renderActiveReport();
      }
    }
  });

  // Boot
  async function boot() {
    showState('loading');
    const mode = await pb.init();
    const params = new URLSearchParams(window.location.search);
    const token = (params.get('g') || params.get('token') || '').trim();

    if (!token) {
      if (mode === 'local') {
        const courses = await pb.listCourses();
        if (courses.length > 0) {
          $('demo-link').href = `?g=${encodeURIComponent(courses[0].share_token)}`;
          $('demo-shortcut').classList.remove('hidden');
        }
      }
      showState('private');
      return;
    }

    try {
      const course = await pb.getCourseByShareToken(token);
      if (!course) {
        $('private-title').textContent = 'Link Not Found';
        $('private-message').textContent =
          'This private course link is invalid or has been refreshed by the instructor. Please ask for the updated link.';
        showState('private');
        return;
      }

      currentCourse = course;
      reports = await pb.listReportsForCourse(course.id, true);
      // Always open on the most recently added month (index 0 = highest year/month)
      activeReportIdx = 0;

      renderCourseHeader(course);
      showState('report');
      renderActiveReport();
    } catch (err) {
      console.error(err);
      $('private-title').textContent = 'Unable to Load Report';
      $('private-message').textContent = err.message || 'Please check your connection and try again.';
      showState('private');
    }
  }

  boot();
})();
