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

function generateShareToken(length = 12) {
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

function slugifyCourseName(text) {
  const cyrMap = {
    а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',
    н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',
    ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'
  };
  return String(text || 'course')
    .toLowerCase()
    .replace(/[ăâ]/g, 'a')
    .replace(/[î]/g, 'i')
    .replace(/[șş]/g, 's')
    .replace(/[țţ]/g, 't')
    .replace(/[а-яё]/g, (ch) => cyrMap[ch] ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36) || 'course';
}

function extractLastName(teacher) {
  const parts = String(teacher || '').trim().split(/\s+/).filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1] : '';
}

function generateCourseShareToken(courseOrName, randomLen = 6) {
  const shortDays = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  let name = '';
  let teacherLast = '';
  let dayPart = '';
  let hourPart = '';

  if (courseOrName && typeof courseOrName === 'object') {
    name = courseOrName.title || courseOrName.course_name || 'course';
    teacherLast = extractLastName(courseOrName.teacher);
    if (courseOrName.day_of_week !== undefined && courseOrName.day_of_week !== '') {
      dayPart = shortDays[Number(courseOrName.day_of_week)] || '';
    }
    if (courseOrName.start_hour !== undefined && courseOrName.start_hour !== '') {
      const sh = Number(courseOrName.start_hour);
      const eh = courseOrName.end_hour !== undefined && courseOrName.end_hour !== '' ? Number(courseOrName.end_hour) : '';
      hourPart = eh !== '' ? `${sh}-${eh}` : `${sh}h`;
    }
  } else {
    name = String(courseOrName || 'course');
  }

  const segments = [
    generateShareToken(randomLen),
    slugifyCourseName(name),
    teacherLast ? slugifyCourseName(teacherLast) : '',
    dayPart,
    hourPart
  ].filter(Boolean);

  return segments.join('-');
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
      share_token: 'rf2s7k-robot-factory-2-sat-10-12',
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
      share_token: 'rmro5n-robomaker-ro-sat-12-14',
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
      share_token: 'rf1a4b-robot-factory-1-sat-14-16',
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
      share_token: 'rmru8z-robomaker-ru-sun-12-14',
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
    this.user = null;
    this.mode = 'checking';
    this.lastError = null;
    this.oauthProviders = [];

    this._loadCachedToken();
  }

  _loadCachedToken() {
    try {
      const raw = sessionStorage.getItem(this.storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.token && this._isTokenFresh(parsed.token)) {
          this.token = parsed.token;
          this.user = parsed.user || null;
        }
      }
    } catch {
      this.token = null;
      this.user = null;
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

  _saveCachedToken(token, record = null) {
    this.token = token;
    if (record) {
      this.user = { id: record.id, email: record.email || '', name: record.name || '' };
    }
    try {
      sessionStorage.setItem(this.storageKey, JSON.stringify({ token, user: this.user, savedAt: Date.now() }));
    } catch { /* ignore */ }
  }

  logout() {
    this.token = null;
    this.user = null;
    try {
      sessionStorage.removeItem(this.storageKey);
      sessionStorage.removeItem(FEEDCO_CONFIG.adminSessionKey);
    } catch { /* ignore */ }
  }

  isSuperAdmin() {
    return Boolean(this.user && String(this.user.email || '').toLowerCase() === FEEDCO_CONFIG.identity.toLowerCase());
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
   * Authenticates against PocketBase with any instructor's email + password.
   */
  async authenticateWithPassword(email, password) {
    const identity = String(email || this.identity).trim();
    const res = await fetch(`${this.baseUrl}/api/collections/${encodeURIComponent(this.authCollection)}/auth-with-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identity, password: String(password || '') })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Authentication failed (${res.status})`);
    }
    const data = await res.json();
    this._saveCachedToken(data.token, data.record);
    return data;
  }

  /**
   * Registers a new instructor account (email + password + full name) and signs them in.
   */
  async registerWithEmail({ name, email, password }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanName = String(name || '').trim();
    if (!cleanEmail || !password) throw new Error('Email and password are required');

    if (this.mode === 'pocketbase') {
      const res = await fetch(`${this.baseUrl}/api/collections/${encodeURIComponent(this.authCollection)}/records`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          emailVisibility: true,
          name: cleanName,
          password,
          passwordConfirm: password
        })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const fieldMsg = err.data ? Object.values(err.data).map((d) => d.message).filter(Boolean).join(' ') : '';
        throw new Error(fieldMsg || err.message || `Registration failed (${res.status})`);
      }
      await this.authenticateWithPassword(cleanEmail, password);
      sessionStorage.setItem(FEEDCO_CONFIG.adminSessionKey, '1');
      return this.user;
    }

    // Local mode multi-user registration
    const db = this._readLocal();
    db.users = Array.isArray(db.users) ? db.users : [];
    if (db.users.some((u) => u.email === cleanEmail)) {
      throw new Error('An account with this email already exists');
    }
    const passHash = await hashPassword(password);
    const newUser = { id: 'local_u_' + generateShareToken(8), email: cleanEmail, name: cleanName, passHash };
    db.users.push(newUser);
    this._writeLocal(db);
    this.user = { id: newUser.id, email: newUser.email, name: newUser.name };
    sessionStorage.setItem(this.storageKey, JSON.stringify({ token: 'local', user: this.user }));
    sessionStorage.setItem(FEEDCO_CONFIG.adminSessionKey, '1');
    return this.user;
  }

  /**
   * Queries PocketBase /auth-methods to detect enabled OAuth2 providers (e.g., Google).
   */
  async loadAuthMethods() {
    try {
      const res = await fetch(`${this.baseUrl}/api/collections/${encodeURIComponent(this.authCollection)}/auth-methods`);
      if (!res.ok) return [];
      const data = await res.json();
      const providers = (data.oauth2 && Array.isArray(data.oauth2.providers) ? data.oauth2.providers : data.authProviders) || [];
      this.oauthProviders = providers;
      return providers;
    } catch {
      this.oauthProviders = [];
      return [];
    }
  }

  /**
   * Starts OAuth2 redirect login (e.g. Google) when enabled in PocketBase.
   */
  startOAuthLogin(providerName, redirectUrl) {
    const provider = this.oauthProviders.find((p) => p.name === providerName);
    if (!provider || !provider.authURL) {
      throw new Error(`${providerName} sign-in is not enabled on PocketBase yet`);
    }
    sessionStorage.setItem('feedco_oauth_provider', JSON.stringify({
      name: provider.name,
      state: provider.state,
      codeVerifier: provider.codeVerifier,
      redirectUrl
    }));
    window.location.href = provider.authURL + encodeURIComponent(redirectUrl);
  }

  /**
   * Completes OAuth2 callback (?code=...&state=...) after returning from Google.
   */
  async completeOAuthCallback() {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const state = params.get('state');
    const raw = sessionStorage.getItem('feedco_oauth_provider');
    if (!code || !raw) return false;

    const saved = JSON.parse(raw);
    sessionStorage.removeItem('feedco_oauth_provider');
    if (saved.state && state && saved.state !== state) {
      throw new Error('OAuth state mismatch — please try signing in again');
    }

    const res = await fetch(`${this.baseUrl}/api/collections/${encodeURIComponent(this.authCollection)}/auth-with-oauth2`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider: saved.name,
        code,
        codeVerifier: saved.codeVerifier,
        redirectURL: saved.redirectUrl
      })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `OAuth sign-in failed (${res.status})`);
    }
    const data = await res.json();
    this._saveCachedToken(data.token, data.record);
    sessionStorage.setItem(FEEDCO_CONFIG.adminSessionKey, '1');
    // Clean ?code=&state= from URL bar
    const cleanUrl = window.location.origin + window.location.pathname;
    window.history.replaceState({}, '', cleanUrl);
    return true;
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
      const data = await this._pbFetch(`/api/collections/${this.collections.courses}/records?perPage=200&sort=day_of_week,start_hour,title`, {}, true);
      return data.items || [];
    }
    const all = this._readLocal().courses.slice();
    const visible = this.user && !this.isSuperAdmin()
      ? all.filter((c) => !c.owner_id || c.owner_id === this.user.id)
      : all;
    return visible.sort((a, b) => {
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
      share_token: payload.share_token || generateCourseShareToken({
        title: payload.title,
        course_name: payload.course_name,
        teacher: payload.teacher,
        day_of_week: dayOfWeek,
        start_hour: startHour,
        end_hour: endHour
      }),
      description: String(payload.description || '').trim(),
      is_active: payload.is_active !== false,
      owner_id: (this.user && this.user.id) || '',
      owner_email: (this.user && this.user.email) || ''
    };
    if (this.mode === 'pocketbase') {
      return this._pbFetch(`/api/collections/${this.collections.courses}/records`, {
        method: 'POST',
        body: JSON.stringify(record)
      }, true);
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

  async loginAdmin(email, plainPassword) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (this.mode === 'pocketbase') {
      await this.authenticateWithPassword(cleanEmail, plainPassword);
      sessionStorage.setItem(FEEDCO_CONFIG.adminSessionKey, '1');
      return true;
    }
    const db = this._readLocal();
    const users = Array.isArray(db.users) ? db.users : [];
    const inputHash = await hashPassword(plainPassword);
    const matched = users.find((u) => u.email === cleanEmail && u.passHash === inputHash);
    if (!matched) {
      throw new Error('Invalid email or password');
    }
    this.user = { id: matched.id, email: matched.email, name: matched.name };
    sessionStorage.setItem(this.storageKey, JSON.stringify({ token: 'local', user: this.user }));
    sessionStorage.setItem(FEEDCO_CONFIG.adminSessionKey, '1');
    return true;
  }

  async updateAdminPassword(newPlainPassword) {
    if (this.mode === 'pocketbase') {
      throw new Error('Change your password in PocketBase Admin or request a password reset');
    }
    if (!this.user) throw new Error('Not signed in');
    const db = this._readLocal();
    const u = (db.users || []).find((x) => x.id === this.user.id);
    if (!u) throw new Error('Account not found');
    u.passHash = await hashPassword(newPlainPassword);
    this._writeLocal(db);
  }

  /**
   * Seeds the 4 default groups only for the super-admin account when feedco_courses is empty.
   */
  async seedDefaultGroupsIfEmpty() {
    const existing = await this.listCourses();
    if (existing.length > 0 || !this.isSuperAdmin()) return existing;
    const defaults = buildInitialGroupsData().courses;
    const created = [];
    for (const c of defaults) {
      created.push(await this.createCourse(c));
    }
    return created;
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
window.FEEDCO_CONFIG = FEEDCO_CONFIG;
window.I18N = I18N;
window.MONTH_NAMES = MONTH_NAMES;
window.DAY_NAMES_EN = DAY_NAMES_EN;
window.getLocale = getLocale;
window.formatMonthLabel = formatMonthLabel;
window.formatScheduleLabel = formatScheduleLabel;
window.makeMonthKey = makeMonthKey;
window.generateShareToken = generateShareToken;
window.generateCourseShareToken = generateCourseShareToken;
window.slugifyCourseName = slugifyCourseName;
