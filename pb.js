/**
 * PocketBase Multi-Tenant Client, i18n, & Immich Integration for feedbackCourses
 *
 * Target Backend: https://db.zece.info
 * Assigned Prefix: feedco_
 * Dedicated Service User: feedco@zece.info
 * Security: Least-Privilege API Rules locked to @request.auth.email = 'feedco@zece.info'
 */

const FEEDCO_CONFIG = {
  baseUrl: 'https://db.zece.info',
  authCollection: 'users',
  identity: 'feedco@zece.info',
  tokenStorageKey: 'feedco_pb_token',
  localStoreKey: 'feedco_local_store_v2',
  adminSessionKey: 'feedco_admin_session_v1',
  prefix: 'feedco_',
  collections: {
    courses: 'feedco_courses',
    reports: 'feedco_reports',
    settings: 'feedco_settings'
  }
};

if (typeof window !== 'undefined' && window.FEEDCO_CONFIG) {
  Object.assign(FEEDCO_CONFIG, window.FEEDCO_CONFIG);
}

const I18N = {
  ro: {
    months: [
      'Ianuarie', 'Februarie', 'Martie', 'Aprilie', 'Mai', 'Iunie',
      'Iulie', 'August', 'Septembrie', 'Octombrie', 'Noiembrie', 'Decembrie'
    ],
    days: ['Duminică', 'Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă'],
    latest: 'Recent',
    summarySuffix: 'Raport lunar',
    practiced: 'Ce am lucrat în această lună',
    galleryTitle: 'Galerie Foto',
    galleryHint: (n) => `${n} ${n === 1 ? 'fotografie' : 'fotografii'} · Apasă pentru a glisa pe tot ecranul`,
    grid: 'Grilă',
    swipe: 'Glisare',
    monthOf: (cur, total) => `Luna ${cur} din ${total}`,
    noReportsTitle: 'Încă nu există rapoarte publicate',
    noReportsDesc: 'Reveniți în curând — profesorul va publica aici pozele și raportul lunii.'
  },
  ru: {
    months: [
      'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
      'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
    ],
    days: ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'],
    latest: 'Последний',
    summarySuffix: 'Отчёт за месяц',
    practiced: 'Что мы изучали в этом месяце',
    galleryTitle: 'Фотогалерея',
    galleryHint: (n) => `${n} фото · Нажмите, чтобы листать на весь экран`,
    grid: 'Сетка',
    swipe: 'Слайдер',
    monthOf: (cur, total) => `Месяц ${cur} из ${total}`,
    noReportsTitle: 'Отчёты пока не опубликованы',
    noReportsDesc: 'Загляните чуть позже — преподаватель скоро добавит фото и отчёт за месяц.'
  },
  en: {
    months: [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ],
    days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    latest: 'Latest',
    summarySuffix: 'Summary',
    practiced: 'What we practiced',
    galleryTitle: 'Photo Gallery',
    galleryHint: (n) => `${n} photo${n === 1 ? '' : 's'} · Tap to view & swipe fullscreen`,
    grid: 'Grid',
    swipe: 'Swipe',
    monthOf: (cur, total) => `${cur} of ${total} month${total === 1 ? '' : 's'}`,
    noReportsTitle: 'No monthly reports published yet',
    noReportsDesc: 'Check back soon — your instructor will post photos and updates here.'
  }
};

const MONTH_NAMES = I18N.en.months;
const DAY_NAMES_EN = I18N.en.days;

function getLocale(lang) {
  return I18N[lang] || I18N.ro;
}

function formatMonthLabel(year, month, lang = 'en') {
  const loc = getLocale(lang);
  const m = Number(month);
  const name = loc.months[m - 1] || `Month ${m}`;
  return `${name} ${year}`;
}

function formatScheduleLabel(dayOfWeek, startHour, endHour, lang = 'ro') {
  const loc = getLocale(lang);
  const day = loc.days[Number(dayOfWeek)] ?? '';
  const pad = (h) => `${String(Number(h)).padStart(2, '0')}:00`;
  if (day && startHour !== undefined && endHour !== undefined && startHour !== '' && endHour !== '') {
    return `${day} · ${pad(startHour)}–${pad(endHour)}`;
  }
  return day;
}

function makeMonthKey(year, month) {
  return `${Number(year)}-${String(Number(month)).padStart(2, '0')}`;
}

function generateShareToken(length = 16) {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  let out = '';
  for (let i = 0; i < length; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

async function hashPassword(plain) {
  const text = `feedco_salt_v1::${String(plain || '')}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = new TextEncoder().encode(text);
    const hashBuf = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 'fnv_' + (h >>> 0).toString(16).padStart(8, '0');
}

/**
 * Default starter groups matching the 4 real weekend courses:
 * - Saturday 10:00-12:00: Robot Factory 2 (RO)
 * - Saturday 12:00-14:00: RoboMaker (RO)
 * - Saturday 14:00-16:00: Robot Factory 1 (RO)
 * - Sunday   12:00-14:00: RoboMaker (RU)
 */
function buildInitialGroupsData() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const prevDate = new Date(y, m - 2, 1);
  const py = prevDate.getFullYear();
  const pm = prevDate.getMonth() + 1;

  const courses = [
    {
      id: 'local_rf2_sat10',
      title: 'Robot Factory 2',
      course_name: 'Robot Factory 2',
      schedule: 'Sâmbătă · 10:00–12:00',
      day_of_week: 6,
      start_hour: 10,
      end_hour: 12,
      language: 'ro',
      teacher: '',
      age_group: '',
      accent_color: '#2563eb',
      share_token: 'rf2s7k9m4p2x8q3v',
      description: 'Grupa de sâmbătă dimineață (10:00–12:00).',
      is_active: true,
      created: new Date().toISOString()
    },
    {
      id: 'local_rm_sat12',
      title: 'RoboMaker (RO)',
      course_name: 'RoboMaker',
      schedule: 'Sâmbătă · 12:00–14:00',
      day_of_week: 6,
      start_hour: 12,
      end_hour: 14,
      language: 'ro',
      teacher: '',
      age_group: '',
      accent_color: '#0d9488',
      share_token: 'rmro5n8c3w6y2h9t',
      description: 'Grupa RoboMaker (limba română), sâmbătă 12:00–14:00.',
      is_active: true,
      created: new Date().toISOString()
    },
    {
      id: 'local_rf1_sat14',
      title: 'Robot Factory 1',
      course_name: 'Robot Factory 1',
      schedule: 'Sâmbătă · 14:00–16:00',
      day_of_week: 6,
      start_hour: 14,
      end_hour: 16,
      language: 'ro',
      teacher: '',
      age_group: '',
      accent_color: '#7c3aed',
      share_token: 'rf1a4b9e2j7u5m3d',
      description: 'Grupa de sâmbătă după-amiază (14:00–16:00).',
      is_active: true,
      created: new Date().toISOString()
    },
    {
      id: 'local_rm_sun12_ru',
      title: 'RoboMaker (RU)',
      course_name: 'RoboMaker',
      schedule: 'Воскресенье · 12:00–14:00',
      day_of_week: 0,
      start_hour: 12,
      end_hour: 14,
      language: 'ru',
      teacher: '',
      age_group: '',
      accent_color: '#ea580c',
      share_token: 'rmru8z3f6k2v9p4x',
      description: 'Группа RoboMaker (русский язык), воскресенье 12:00–14:00.',
      is_active: true,
      created: new Date().toISOString()
    }
  ];

  const reports = [
    {
      id: 'local_rep_rf2_prev',
      course: 'local_rf2_sat10',
      year: py,
      month: pm,
      month_key: makeMonthKey(py, pm),
      headline: 'Mecanisme, roți dințate și autonomie',
      summary:
        'În această lună copiii din grupa Robot Factory 2 au proiectat mecanisme cu transmisii de viteză și cuplu și au testat roboții pe trasee cu obstacole.\n\nAm exersat programarea mișcărilor precise și lucrul în echipă la depanarea codului.',
      highlights: ['Raport de transmisie', 'Deplasare autonomă', 'Lucru în echipă'],
      photos: [],
      photo_urls: [],
      published: true,
      created: new Date(py, pm - 1, 25).toISOString()
    },
    {
      id: 'local_rep_rf2_curr',
      course: 'local_rf2_sat10',
      year: y,
      month: m,
      month_key: makeMonthKey(y, m),
      headline: 'Senzori de distanță și mini-competiție',
      summary:
        'Luna aceasta am adăugat senzori ultrasonici pe roboți și am scris programe cu decizii (if/else) pentru ocolirea automată a obstacolelor.\n\nFiecare echipă și-a prezentat robotul și a participat la mini-provocarea de final de lună.',
      highlights: ['Senzori ultrasonici', 'Bucle și condiții', 'Prezentare proiect'],
      photos: [],
      photo_urls: [],
      published: true,
      created: new Date().toISOString()
    },
    {
      id: 'local_rep_rm_ru_curr',
      course: 'local_rm_sun12_ru',
      year: y,
      month: m,
      month_key: makeMonthKey(y, m),
      headline: 'Проектирование роботов и датчики',
      summary:
        'В этом месяце ребята собрали собственных роботов, подключили датчики расстояния и научились настраивать алгоритмы движения по трассе.\n\nОтдельное внимание уделили отладке кода и командной работе на каждом занятии.',
      highlights: ['Датчики расстояния', 'Алгоритмы движения', 'Командный проект'],
      photos: [],
      photo_urls: [],
      published: true,
      created: new Date().toISOString()
    }
  ];

  return { courses, reports, settings: {} };
}

class FeedCoClient {
  constructor(config = {}) {
    this.baseUrl = (config.baseUrl || FEEDCO_CONFIG.baseUrl).replace(/\/+$/, '');
    this.authCollection = config.authCollection || FEEDCO_CONFIG.authCollection;
    this.identity = config.identity || FEEDCO_CONFIG.identity;
    this.storageKey = config.tokenStorageKey || FEEDCO_CONFIG.tokenStorageKey;
    this.localStoreKey = config.localStoreKey || FEEDCO_CONFIG.localStoreKey;
    this.collections = config.collections || FEEDCO_CONFIG.collections;

    this.token = null;
    this.mode = 'checking';
    this.lastError = null;

    this._loadCachedToken();
  }

  _loadCachedToken() {
    try {
      const raw = sessionStorage.getItem(this.storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.token && this._isTokenFresh(parsed.token)) {
          this.token = parsed.token;
        }
      }
    } catch {
      this.token = null;
    }
  }

  _isTokenFresh(token) {
    if (!token || typeof token !== 'string') return false;
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return false;
      const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
      return payload.exp && (Date.now() / 1000) < (payload.exp - 60);
    } catch {
      return false;
    }
  }

  _saveCachedToken(token) {
    this.token = token;
    try {
      sessionStorage.setItem(this.storageKey, JSON.stringify({ token, savedAt: Date.now() }));
    } catch { /* ignore */ }
  }

  logout() {
    this.token = null;
    try {
      sessionStorage.removeItem(this.storageKey);
      sessionStorage.removeItem(FEEDCO_CONFIG.adminSessionKey);
    } catch { /* ignore */ }
  }

  _readLocal() {
    try {
      const raw = localStorage.getItem(this.localStoreKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.courses) && Array.isArray(parsed.reports)) {
          return parsed;
        }
      }
    } catch { /* ignore */ }
    const seed = buildInitialGroupsData();
    this._writeLocal(seed);
    return seed;
  }

  _writeLocal(data) {
    try {
      localStorage.setItem(this.localStoreKey, JSON.stringify(data));
    } catch (e) {
      console.warn('Local storage quota exceeded:', e);
    }
  }

  isAdminAuthenticated() {
    if (this.mode === 'pocketbase') {
      return Boolean(this.token && this._isTokenFresh(this.token));
    }
    return sessionStorage.getItem(FEEDCO_CONFIG.adminSessionKey) === '1';
  }

  /**
   * Authenticates directly against PocketBase with the admin's entered password
   * (never stored in Git or source code).
   */
  async authenticateWithPassword(password) {
    const res = await fetch(`${this.baseUrl}/api/collections/${encodeURIComponent(this.authCollection)}/auth-with-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identity: this.identity, password: String(password || '') })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Authentication failed (${res.status})`);
    }
    const data = await res.json();
    this._saveCachedToken(data.token);
    return data.token;
  }

  async _pbFetch(path, options = {}, requireAuth = false) {
    const headers = Object.assign({}, options.headers || {});
    if (this.token && this._isTokenFresh(this.token)) {
      headers['Authorization'] = this.token;
    } else if (requireAuth) {
      throw new Error('Admin login required');
    }
    if (!(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    const res = await fetch(`${this.baseUrl}${path}`, { ...options, headers });
    if (res.status === 401) {
      this.logout();
      throw new Error('Session expired — please sign in again');
    }
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      const err = new Error(errBody.message || `PocketBase HTTP ${res.status}`);
      err.status = res.status;
      err.data = errBody.data;
      throw err;
    }
    if (res.status === 204) return null;
    return res.json();
  }

  /**
   * Checks whether feedco_courses exists on PocketBase (404 => collections not imported yet => local mode;
   * 200 or 403 => PocketBase collections exist => pocketbase mode).
   */
  async init() {
    try {
      const headers = {};
      if (this.token && this._isTokenFresh(this.token)) {
        headers['Authorization'] = this.token;
      }
      const res = await fetch(`${this.baseUrl}/api/collections/${this.collections.courses}/records?page=1&perPage=1&filter=${encodeURIComponent("share_token='__probe__'")}`, { headers });
      if (res.status === 200 || res.status === 403) {
        this.mode = 'pocketbase';
        this.lastError = null;
      } else {
        this.mode = 'local';
        this.lastError = `PocketBase collections not yet imported (HTTP ${res.status})`;
      }
    } catch (err) {
      this.mode = 'local';
      this.lastError = err.message || 'PocketBase unreachable';
    }
    return this.mode;
  }

  getFileUrl(record, filename, thumb = '') {
    if (!record || !filename) return '';
    const coll = record.collectionId || record.collectionName || this.collections.reports;
    const base = `${this.baseUrl}/api/files/${encodeURIComponent(coll)}/${encodeURIComponent(record.id)}/${encodeURIComponent(filename)}`;
    return thumb ? `${base}?thumb=${encodeURIComponent(thumb)}` : base;
  }

  getReportPhotos(report) {
    const list = [];
    if (Array.isArray(report.photos)) {
      for (const fname of report.photos) {
        list.push({
          type: 'pb',
          filename: fname,
          thumbUrl: this.getFileUrl(report, fname, '480x360'),
          fullUrl: this.getFileUrl(report, fname, '1200x0'),
          caption: ''
        });
      }
    }
    if (Array.isArray(report.photo_urls)) {
      for (const item of report.photo_urls) {
        if (!item) continue;
        const url = typeof item === 'string' ? item : item.url;
        const caption = typeof item === 'string' ? '' : (item.caption || '');
        if (url) {
          list.push({ type: 'url', url, thumbUrl: url, fullUrl: url, caption });
        }
      }
    }
    return list;
  }

  // ==========================================================
  // COURSES / GROUPS API
  // ==========================================================
  async listCourses() {
    if (this.mode === 'pocketbase') {
      const data = await this._pbFetch(`/api/collections/${this.collections.courses}/records?perPage=200&sort=day_of_week,start_hour,title`);
      return data.items || [];
    }
    return this._readLocal().courses.slice().sort((a, b) => {
      const da = a.day_of_week === 0 ? 7 : (a.day_of_week ?? 8);
      const db = b.day_of_week === 0 ? 7 : (b.day_of_week ?? 8);
      return (da - db) || ((a.start_hour ?? 0) - (b.start_hour ?? 0)) || String(a.title).localeCompare(String(b.title));
    });
  }

  async getCourseByShareToken(token) {
    const clean = String(token || '').trim();
    if (!clean) return null;
    if (this.mode === 'pocketbase') {
      const filter = encodeURIComponent(`share_token='${clean.replace(/'/g, "\\'")}'`);
      const data = await this._pbFetch(`/api/collections/${this.collections.courses}/records?filter=${filter}&perPage=1`);
      return (data.items && data.items[0]) || null;
    }
    return this._readLocal().courses.find((c) => c.share_token === clean) || null;
  }

  async createCourse(payload) {
    const lang = payload.language || 'ro';
    const dayOfWeek = payload.day_of_week !== undefined && payload.day_of_week !== '' ? Number(payload.day_of_week) : 6;
    const startHour = payload.start_hour !== undefined && payload.start_hour !== '' ? Number(payload.start_hour) : 10;
    const endHour = payload.end_hour !== undefined && payload.end_hour !== '' ? Number(payload.end_hour) : 12;
    const schedule = String(payload.schedule || '').trim() || formatScheduleLabel(dayOfWeek, startHour, endHour, lang);

    const record = {
      title: String(payload.title || '').trim(),
      course_name: String(payload.course_name || 'General').trim(),
      schedule,
      day_of_week: dayOfWeek,
      start_hour: startHour,
      end_hour: endHour,
      language: lang,
      teacher: String(payload.teacher || '').trim(),
      age_group: String(payload.age_group || '').trim(),
      accent_color: payload.accent_color || '#2563eb',
      share_token: payload.share_token || generateShareToken(16),
      description: String(payload.description || '').trim(),
      is_active: payload.is_active !== false
    };
    if (this.mode === 'pocketbase') {
      return this._pbFetch(`/api/collections/${this.collections.courses}/records`, {
        method: 'POST',
        body: JSON.stringify(record)
      });
    }
    const db = this._readLocal();
    const created = { id: 'local_c_' + generateShareToken(10), ...record, created: new Date().toISOString() };
    db.courses.push(created);
    this._writeLocal(db);
    return created;
  }

  async updateCourse(id, payload) {
    if (this.mode === 'pocketbase') {
      return this._pbFetch(`/api/collections/${this.collections.courses}/records/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
    }
    const db = this._readLocal();
    const idx = db.courses.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Course not found');
    db.courses[idx] = { ...db.courses[idx], ...payload };
    this._writeLocal(db);
    return db.courses[idx];
  }

  async deleteCourse(id) {
    if (this.mode === 'pocketbase') {
      return this._pbFetch(`/api/collections/${this.collections.courses}/records/${encodeURIComponent(id)}`, {
        method: 'DELETE'
      });
    }
    const db = this._readLocal();
    db.courses = db.courses.filter((c) => c.id !== id);
    db.reports = db.reports.filter((r) => r.course !== id);
    this._writeLocal(db);
    return null;
  }

  // ==========================================================
  // MONTHLY REPORTS API
  // ==========================================================
  async listReportsForCourse(courseId, publishedOnly = false) {
    if (this.mode === 'pocketbase') {
      const clauses = [`course='${String(courseId).replace(/'/g, "\\'")}'`];
      if (publishedOnly) clauses.push('published=true');
      const filter = encodeURIComponent(clauses.join(' && '));
      const data = await this._pbFetch(
        `/api/collections/${this.collections.reports}/records?filter=${filter}&perPage=200&sort=-year,-month`
      );
      return data.items || [];
    }
    return this._readLocal().reports
      .filter((r) => r.course === courseId && (!publishedOnly || r.published !== false))
      .sort((a, b) => (b.year - a.year) || (b.month - a.month));
  }

  async saveReport(reportData, newFiles = [], removedPbFilenames = []) {
    const year = Number(reportData.year);
    const month = Number(reportData.month);
    const monthKey = makeMonthKey(year, month);
    const highlights = Array.isArray(reportData.highlights) ? reportData.highlights : [];
    const photoUrls = Array.isArray(reportData.photo_urls) ? reportData.photo_urls : [];

    if (this.mode === 'pocketbase') {
      const fd = new FormData();
      fd.append('course', reportData.course);
      fd.append('year', String(year));
      fd.append('month', String(month));
      fd.append('month_key', monthKey);
      fd.append('headline', String(reportData.headline || '').trim());
      fd.append('summary', String(reportData.summary || '').trim());
      fd.append('highlights', JSON.stringify(highlights));
      fd.append('photo_urls', JSON.stringify(photoUrls));
      fd.append('published', reportData.published !== false ? 'true' : 'false');

      for (const file of newFiles) {
        fd.append(reportData.id ? 'photos+' : 'photos', file);
      }
      if (reportData.id && removedPbFilenames.length > 0) {
        for (const fname of removedPbFilenames) {
          fd.append('photos-', fname);
        }
      }

      const endpoint = reportData.id
        ? `/api/collections/${this.collections.reports}/records/${encodeURIComponent(reportData.id)}`
        : `/api/collections/${this.collections.reports}/records`;
      return this._pbFetch(endpoint, {
        method: reportData.id ? 'PATCH' : 'POST',
        body: fd
      });
    }

    const extraDataUrls = [];
    for (const file of newFiles) {
      const dataUrl = await compressImageToDataUrl(file, 1000, 0.78);
      extraDataUrls.push({ url: dataUrl, caption: file.name.replace(/\.[^.]+$/, '') });
    }

    const db = this._readLocal();
    const mergedUrls = [...photoUrls, ...extraDataUrls];
    if (reportData.id) {
      const idx = db.reports.findIndex((r) => r.id === reportData.id);
      if (idx === -1) throw new Error('Report not found');
      db.reports[idx] = {
        ...db.reports[idx],
        year,
        month,
        month_key: monthKey,
        headline: String(reportData.headline || '').trim(),
        summary: String(reportData.summary || '').trim(),
        highlights,
        photo_urls: mergedUrls,
        published: reportData.published !== false
      };
      this._writeLocal(db);
      return db.reports[idx];
    }

    const created = {
      id: 'local_r_' + generateShareToken(10),
      course: reportData.course,
      year,
      month,
      month_key: monthKey,
      headline: String(reportData.headline || '').trim(),
      summary: String(reportData.summary || '').trim(),
      highlights,
      photos: [],
      photo_urls: mergedUrls,
      published: reportData.published !== false,
      created: new Date().toISOString()
    };
    db.reports.push(created);
    this._writeLocal(db);
    return created;
  }

  async deleteReport(id) {
    if (this.mode === 'pocketbase') {
      return this._pbFetch(`/api/collections/${this.collections.reports}/records/${encodeURIComponent(id)}`, {
        method: 'DELETE'
      });
    }
    const db = this._readLocal();
    db.reports = db.reports.filter((r) => r.id !== id);
    this._writeLocal(db);
    return null;
  }

  // ==========================================================
  // SETTINGS, ADMIN PASSWORD & IMMICH CONFIG API
  // ==========================================================
  async getSetting(key) {
    if (this.mode === 'pocketbase') {
      const filter = encodeURIComponent(`key='${String(key).replace(/'/g, "\\'")}'`);
      const data = await this._pbFetch(`/api/collections/${this.collections.settings}/records?filter=${filter}&perPage=1`);
      return (data.items && data.items[0] && data.items[0].value) ?? null;
    }
    return this._readLocal().settings?.[key] ?? null;
  }

  async setSetting(key, value) {
    if (this.mode === 'pocketbase') {
      const filter = encodeURIComponent(`key='${String(key).replace(/'/g, "\\'")}'`);
      const existing = await this._pbFetch(`/api/collections/${this.collections.settings}/records?filter=${filter}&perPage=1`);
      if (existing.items && existing.items[0]) {
        return this._pbFetch(`/api/collections/${this.collections.settings}/records/${existing.items[0].id}`, {
          method: 'PATCH',
          body: JSON.stringify({ value })
        });
      }
      return this._pbFetch(`/api/collections/${this.collections.settings}/records`, {
        method: 'POST',
        body: JSON.stringify({ key, value })
      });
    }
    const db = this._readLocal();
    db.settings = db.settings || {};
    db.settings[key] = value;
    this._writeLocal(db);
    return value;
  }

  hasLocalAdminPassword() {
    const stored = this._readLocal().settings?.admin_password_hash;
    return Boolean(stored && typeof stored.hash === 'string');
  }

  async loginAdmin(plainPassword) {
    if (this.mode === 'pocketbase') {
      await this.authenticateWithPassword(plainPassword);
      sessionStorage.setItem(FEEDCO_CONFIG.adminSessionKey, '1');
      return true;
    }
    // Local mode: requires first-time password setup or verification against stored SHA-256 hash
    const stored = this._readLocal().settings?.admin_password_hash;
    if (!stored || typeof stored.hash !== 'string') {
      throw new Error('No local admin password set yet');
    }
    const inputHash = await hashPassword(plainPassword);
    if (inputHash !== stored.hash) {
      throw new Error('Incorrect password');
    }
    sessionStorage.setItem(FEEDCO_CONFIG.adminSessionKey, '1');
    return true;
  }

  async setupLocalAdminPassword(newPlainPassword) {
    const hash = await hashPassword(newPlainPassword);
    await this.setSetting('admin_password_hash', { hash, updatedAt: new Date().toISOString() });
    sessionStorage.setItem(FEEDCO_CONFIG.adminSessionKey, '1');
  }

  async updateAdminPassword(newPlainPassword) {
    if (this.mode === 'pocketbase') {
      throw new Error('Change the feedco@zece.info password directly in PocketBase Admin (https://db.zece.info/_/)');
    }
    const hash = await hashPassword(newPlainPassword);
    await this.setSetting('admin_password_hash', { hash, updatedAt: new Date().toISOString() });
  }

  async getImmichConfig() {
    const saved = await this.getSetting('immich_config');
    return {
      url: (saved && saved.url) || '',
      apiKey: (saved && saved.apiKey) || '',
      useProxy: Boolean(saved && saved.useProxy)
    };
  }

  async saveImmichConfig(cfg) {
    const clean = {
      url: String(cfg.url || '').trim().replace(/\/+$/, ''),
      apiKey: String(cfg.apiKey || '').trim(),
      useProxy: Boolean(cfg.useProxy)
    };
    await this.setSetting('immich_config', clean);
    return clean;
  }

  /**
   * Seeds the 4 default groups into PocketBase if the feedco_courses collection is currently empty.
   */
  async seedDefaultGroupsIfEmpty() {
    const existing = await this.listCourses();
    if (existing.length > 0) return existing;
    const defaults = buildInitialGroupsData().courses;
    const created = [];
    for (const c of defaults) {
      created.push(await this.createCourse(c));
    }
    return created;
  }
}

/**
 * Immich API Client — filters photos by group day_of_week & start_hour..end_hour (±buffer)
 */
class ImmichClient {
  constructor(cfg = {}) {
    // Strip trailing slashes and any accidental trailing /api
    this.url = String(cfg.url || '').trim().replace(/\/+$/, '').replace(/\/api$/i, '');
    this.apiKey = String(cfg.apiKey || '').trim();
    this.useProxy = Boolean(cfg.useProxy);
    this.proxyUrl = cfg.proxyUrl || '../immich-proxy.php';
  }

  isConfigured() {
    return Boolean(this.url && this.apiKey);
  }

  async _fetchDirect(path, options = {}) {
    const method = options.method || 'GET';
    const headers = Object.assign({ 'x-api-key': this.apiKey }, options.headers || {});
    return fetch(`${this.url}${path}`, { method, headers, body: options.body });
  }

  async _fetchViaProxy(path, options = {}) {
    const method = options.method || 'GET';
    const headers = Object.assign({
      'x-api-key': this.apiKey,
      'x-immich-url': this.url,
      'x-immich-path': path
    }, options.headers || {});
    const res = await fetch(this.proxyUrl, { method, headers, body: options.body });
    // Detect static dev servers (like python -m http.server) returning raw PHP source
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (ct.includes('php') || ct.includes('text/plain') || ct.includes('application/octet-stream')) {
      const cloneTxt = await res.clone().text().catch(() => '');
      if (cloneTxt.trimStart().startsWith('<?php')) {
        throw new Error('immich-proxy.php is not executing (static server detected). Run on a PHP server (e.g. php -S localhost:8090 -t feedbackCourses) or deploy to your PHP host.');
      }
    }
    return res;
  }

  async _request(path, options = {}) {
    if (!this.isConfigured()) throw new Error('Immich URL and API Key are required');
    let res;
    if (this.useProxy) {
      res = await this._fetchViaProxy(path, options);
    } else {
      try {
        res = await this._fetchDirect(path, options);
      } catch (directErr) {
        // Likely CORS block from Immich — transparently fall back to immich-proxy.php
        try {
          res = await this._fetchViaProxy(path, options);
        } catch (proxyErr) {
          throw new Error(`Direct Immich fetch blocked (likely CORS): ${directErr.message}. Proxy fallback also failed: ${proxyErr.message}`);
        }
      }
    }
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`Immich HTTP ${res.status}${txt ? ': ' + txt.slice(0, 140) : ''}`);
    }
    return res;
  }

  async ping() {
    const res = await this._request('/api/server/ping');
    return res.json();
  }

  /**
   * Parses Immich's localDateTime (wall-clock camera time, e.g. "2026-11-21T10:35:00.000Z")
   * without timezone shift so day-of-week & hour match the real lesson time.
   */
  static parseLocalTimestamp(asset) {
    const raw = asset.localDateTime || asset.exifInfo?.dateTimeOriginal || asset.fileCreatedAt || '';
    const m = String(raw).match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    const hh = Number(m[4]);
    const mm = Number(m[5]);
    const dt = new Date(Date.UTC(y, mo - 1, d, hh, mm));
    return {
      year: y,
      month: mo,
      day: d,
      hour: hh,
      minute: mm,
      hourFloat: hh + mm / 60,
      dayOfWeek: dt.getUTCDay(), // 0=Sun..6=Sat
      dateKey: `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      timeStr: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`
    };
  }

  /**
   * Fetches images from Immich in [takenAfter, takenBefore] and filters them to
   * matching dayOfWeek + [startHour - bufferHours, endHour + bufferHours].
   */
  async searchLessonPhotos({ takenAfter, takenBefore, dayOfWeek, startHour, endHour, bufferHours = 1, filterBySchedule = true }) {
    const matched = [];
    let page = 1;
    const maxPages = 5;

    while (page <= maxPages) {
      const res = await this._request('/api/search/metadata', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'IMAGE',
          takenAfter,
          takenBefore,
          size: 500,
          page,
          order: 'desc'
        })
      });
      const data = await res.json();
      const items = (data && data.assets && data.assets.items) || [];
      if (items.length === 0) break;

      for (const asset of items) {
        const ts = ImmichClient.parseLocalTimestamp(asset);
        if (!ts) continue;
        if (filterBySchedule) {
          if (dayOfWeek !== null && dayOfWeek !== undefined && ts.dayOfWeek !== Number(dayOfWeek)) continue;
          const minH = Math.max(0, Number(startHour) - Number(bufferHours));
          const maxH = Math.min(24, Number(endHour) + Number(bufferHours));
          if (ts.hourFloat < minH || ts.hourFloat > maxH) continue;
        }
        matched.push({ asset, ts });
      }

      const nextPage = data?.assets?.nextPage;
      if (!nextPage) break;
      page = Number(nextPage) || (page + 1);
    }

    return matched;
  }

  async fetchThumbnailBlob(assetId, size = 'thumbnail') {
    const res = await this._request(`/api/assets/${encodeURIComponent(assetId)}/thumbnail?size=${encodeURIComponent(size)}`);
    return res.blob();
  }
}

function compressImageToDataUrl(file, maxDim = 1000, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(reader.result);
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
          else { w = Math.round((w * maxDim) / h); h = maxDim; }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

window.FeedCoClient = FeedCoClient;
window.ImmichClient = ImmichClient;
window.FEEDCO_CONFIG = FEEDCO_CONFIG;
window.I18N = I18N;
window.MONTH_NAMES = MONTH_NAMES;
window.DAY_NAMES_EN = DAY_NAMES_EN;
window.getLocale = getLocale;
window.formatMonthLabel = formatMonthLabel;
window.formatScheduleLabel = formatScheduleLabel;
window.makeMonthKey = makeMonthKey;
window.generateShareToken = generateShareToken;
