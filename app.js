/**
 * ShopTak — Price-Tier Carousel Gallery & Admin
 * Each price card is an auto-sliding carousel of products at that Tak Coin price,
 * with permanent product names and randomized staggered slide delays.
 */

const STORAGE_KEY = 'shoptak_carousel_prods_v16';
const LANG_STORAGE_KEY = 'takshop_lang';

const I18N = {
    ro: {
        fabLabel: 'Cum cumperi cu TAK Coin?',
        modalTitle: 'Cum cumperi cu TAK Coin?',
        modalSubtitle: 'Ghid rapid & Întrebări frecvente',
        closeAria: 'Închide',
        photoSoon: 'Poză în curând',
        prevAria: 'Produsul anterior',
        nextAria: 'Produsul următor',
        steps: [
            {
                title: 'Primești câte un TAK Coin la fiecare prezență',
                body: 'Primește câte un TAK Coin la fiecare prezență la cursuri și adună-le pentru jucăriile tale preferate.'
            },
            {
                title: 'Întreabă mentorul de sesiunea de vânzare',
                body: 'Întreabă mentorul când este următoarea sesiune de vânzare și pregătește TAK Coin-urile din timp.'
            },
            {
                title: 'Spune clar ce jucării vrei să cumperi',
                body: 'Exprimă clar mentorului ce jucării ai dori să cumperi, iar el le va pregăti în limita stocului disponibil.'
            }
        ],
        noticePrefix: 'Important:',
        noticeText: 'Jucăriile cumpărate cu TAK Coin nu se returnează.',
        faqHeading: 'Întrebări frecvente (FAQ)',
        faq: [
            {
                q: 'Pot strânge TAK Coins de la mai multe cursuri?',
                a: 'Da! Primești câte un TAK Coin la fiecare prezență și îi poți păstra ca să îți iei jucării mai mari, precum figurinele de 10cm.'
            },
            {
                q: 'Pot alege modelul sau culoarea?',
                a: 'Da, în limita stocului. Spune-i clar mentorului ce model îți dorești din carusel, iar el îl va pregăti pentru următoarea sesiune de vânzare.'
            },
            {
                q: 'Pot returna sau schimba o jucărie după cumpărare?',
                a: 'Nu — jucăriile cumpărate cu TAK Coin nu se returnează, așa că alege cu atenție modelul dorit înainte de sesiunea de vânzare.'
            },
            {
                q: 'Ce sunt cardurile cu „Urmează...” și „??”?',
                a: 'Sunt jucării surpriză noi pe care le pregătim curând pentru TAK SHOP! Revino periodic să vezi ce apare nou.'
            }
        ]
    },
    ru: {
        fabLabel: 'Как купить за TAK Coin?',
        modalTitle: 'Как купить за TAK Coin?',
        modalSubtitle: 'Краткая инструкция и частые вопросы',
        closeAria: 'Закрыть',
        photoSoon: 'Фото скоро',
        prevAria: 'Предыдущий товар',
        nextAria: 'Следующий товар',
        steps: [
            {
                title: 'Получай по 1 TAK Coin за каждое посещение',
                body: 'Получай по одному TAK Coin за каждое посещение занятий и копи их на любимые игрушки.'
            },
            {
                title: 'Узнай у ментора дату следующей ярмарки',
                body: 'Спроси у ментора, когда будет следующая сессия продаж, и заранее подготовь свои TAK Coin.'
            },
            {
                title: 'Чётко скажи ментору, какие игрушки хочешь',
                body: 'Ясно назови ментору, какие игрушки хочешь купить, и он подготовит их в пределах наличия.'
            }
        ],
        noticePrefix: 'Важно:',
        noticeText: 'Игрушки, купленные за TAK Coin, возврату и обмену не подлежат.',
        faqHeading: 'Частые вопросы (FAQ)',
        faq: [
            {
                q: 'Можно ли копить TAK Coin с нескольких занятий?',
                a: 'Да! За каждое посещение ты получаешь TAK Coin и можешь копить их на более крупные игрушки, например фигурки 10см.'
            },
            {
                q: 'Можно ли выбрать модель или цвет?',
                a: 'Да, в пределах наличия. Чётко скажи ментору, какую модель из карусели ты хочешь, и он подготовит её к следующей сессии продаж.'
            },
            {
                q: 'Можно ли вернуть или обменять игрушку после покупки?',
                a: 'Нет — игрушки, купленные за TAK Coin, не возвращаются, поэтому внимательно выбирай модель заранее.'
            },
            {
                q: 'Что означают карточки «Скоро...» и «??»?',
                a: 'Это новые игрушки-сюрпризы, которые скоро появятся в TAK SHOP! Заглядывай периодически.'
            }
        ]
    },
    en: {
        fabLabel: 'How to buy with TAK Coin?',
        modalTitle: 'How to buy with TAK Coin?',
        modalSubtitle: 'Quick Guide & FAQ',
        closeAria: 'Close',
        photoSoon: 'Photo coming soon',
        prevAria: 'Previous item',
        nextAria: 'Next item',
        steps: [
            {
                title: 'Earn 1 TAK Coin for every class you attend',
                body: 'Receive one TAK Coin for each class attendance and collect them for your favorite toys.'
            },
            {
                title: 'Ask your mentor about the next sale session',
                body: 'Ask your mentor when the next sale session takes place and have your TAK Coins ready.'
            },
            {
                title: 'Clearly tell your mentor which toys you want',
                body: 'Let your mentor know clearly which toys you would like to buy, and they will prepare them while stocks last.'
            }
        ],
        noticePrefix: 'Important:',
        noticeText: 'Toys bought with TAK Coins are non-returnable.',
        faqHeading: 'Frequently Asked Questions (FAQ)',
        faq: [
            {
                q: 'Can I save TAK Coins across multiple classes?',
                a: 'Yes! You earn one TAK Coin per attendance and can save them up for bigger prizes like the 10cm big figurines.'
            },
            {
                q: 'Can I choose the model or color?',
                a: 'Yes, subject to stock availability. Clearly tell your mentor which model from the carousel you want before the next sale session.'
            },
            {
                q: 'Can I return or exchange a toy after buying it?',
                a: 'No — toys purchased with TAK Coins cannot be returned, so choose your favorite model carefully.'
            },
            {
                q: 'What are the "Coming soon..." and "??" cards?',
                a: 'Those are upcoming surprise toys we are preparing for TAK SHOP! Check back soon to see what drops next.'
            }
        ]
    }
};

const PASTEL_THEMES = [
    'linear-gradient(135deg, #e0f2fe 0%, #bae6fd 50%, #ccfbf1 100%)',
    'linear-gradient(135deg, #ffedd5 0%, #fed7aa 50%, #fef3c7 100%)',
    'linear-gradient(135deg, #ccfbf1 0%, #99f6e4 50%, #dbeafe 100%)',
    'linear-gradient(135deg, #ede9fe 0%, #ddd6fe 50%, #e0f2fe 100%)',
    'linear-gradient(135deg, #fce7f3 0%, #fbcfe8 50%, #ffedd5 100%)',
    'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 50%, #cffafe 100%)'
];

function dataURLtoBlob(dataurl) {
    try {
        const parts = dataurl.split(',');
        const mimeMatch = parts[0].match(/:(.*?);/);
        const mime = mimeMatch ? mimeMatch[1] : 'image/png';
        const binary = atob(parts[1]);
        const array = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            array[i] = binary.charCodeAt(i);
        }
        return new Blob([array], { type: mime });
    } catch {
        return null;
    }
}

class ShopTak {
    constructor() {
        this.products = [];
        this.coinViewer = null;
        this.carouselControllers = [];
        this.lang = this.detectInitialLanguage();
        this.init();
    }

    detectInitialLanguage() {
        try {
            const param = new URLSearchParams(window.location.search).get('lang');
            if (param && I18N[param.toLowerCase()]) {
                const l = param.toLowerCase();
                localStorage.setItem(LANG_STORAGE_KEY, l);
                return l;
            }
            const saved = localStorage.getItem(LANG_STORAGE_KEY);
            if (saved && I18N[saved]) return saved;
        } catch {
            // Storage unavailable
        }
        return 'ro';
    }

    async init() {
        this.setupLanguageSwitcher();
        this.applyLanguage(false);
        this.setupAdminListeners();
        this.setupHelpWidget();
        this.initFabCoin3D();

        // Check Admin Route immediately for display toggle
        this.checkAdminRoute();
        window.addEventListener('hashchange', () => this.checkAdminRoute());
        window.addEventListener('popstate', () => this.checkAdminRoute());

        // Pause / resume carousels cleanly when tab visibility changes (+ refresh live PB data on return)
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.carouselControllers.forEach(ctrl => ctrl.pause('tab'));
            } else {
                this.carouselControllers.forEach(ctrl => ctrl.resume('tab'));
                this.loadProducts();
            }
        });

        // Load Products
        await this.loadProducts();

        // Render Gallery and Admin Table
        this.renderGallery();
        this.renderAdminTable();

        // Check PocketBase collection status
        this.checkPocketBaseStatus();
    }

    async checkPocketBaseStatus() {
        const pill = document.getElementById('pb-status-pill');
        if (!pill) return;
        try {
            await window.shoptakPB.authenticate(false);
            await window.shoptakPB.listRecords('shoptak_products', { perPage: 1 });
            pill.textContent = 'PocketBase: Live ✅';
            pill.style.background = '#dcfce7';
            pill.style.color = '#15803d';
        } catch (err) {
            if (err?.status === 404 || err?.message?.includes('404')) {
                pill.innerHTML = 'PB: Collection pending ⚠️ <a href="pb_schema.json" download style="text-decoration:underline; font-weight:700;">Import Schema</a>';
                pill.style.background = '#fef3c7';
                pill.style.color = '#b45309';
            } else {
                pill.textContent = 'PB: Connected (shoptak@zece.info)';
                pill.style.background = '#e0f2fe';
                pill.style.color = '#0369a1';
            }
        }
    }

    checkAdminRoute() {
        const isAdmin = window.location.hash === '#admin' ||
                        window.location.pathname.endsWith('/admin') ||
                        window.location.pathname.endsWith('/admin/') ||
                        window.location.search.includes('admin');

        const adminView = document.getElementById('admin-view');
        if (adminView) {
            adminView.style.display = isAdmin ? 'block' : 'none';
            if (isAdmin) {
                this.renderAdminTable();
                if (!this.coinViewer) {
                    this.initCoin3D();
                }
            }
        }
    }

    getDefaultProducts() {
        return [
            // 1 TC — Sticker la alegere
            { id: 'item_1_1', price: 1, title: 'Sticker la alegere', title_ru: 'Стикер на выбор', title_en: 'Sticker of choice', image_url: 'assets/products/sticker-1.jpg', icon: '✨', theme: 0 },
            { id: 'item_1_2', price: 1, title: 'Sticker la alegere', title_ru: 'Стикер на выбор', title_en: 'Sticker of choice', image_url: 'assets/products/sticker-2.jpg', icon: '✨', theme: 2 },
            { id: 'item_1_3', price: 1, title: 'Sticker la alegere', title_ru: 'Стикер на выбор', title_en: 'Sticker of choice', image_url: 'assets/products/sticker-3.jpg', icon: '✨', theme: 3 },
            { id: 'item_1_4', price: 1, title: 'Sticker la alegere', title_ru: 'Стикер на выбор', title_en: 'Sticker of choice', image_url: 'assets/products/sticker-4.jpg', icon: '✨', theme: 1 },

            // 2 TC — 5 Mini figurines (~2cm)
            { id: 'item_2_1', price: 2, title: 'Mini figurină – Pisică (~2cm)', title_ru: 'Мини-фигурка – Котик (~2см)', title_en: 'Mini figurine – Cat (~2cm)', image_url: 'assets/products/mini-cat.jpg', icon: '🐱', theme: 3 },
            { id: 'item_2_2', price: 2, title: 'Mini figurină – Turtă dulce (~2cm)', title_ru: 'Мини-фигурка – Пряник (~2см)', title_en: 'Mini figurine – Gingerbread (~2cm)', image_url: 'assets/products/mini-gingerbread.jpg', icon: '🍪', theme: 1 },
            { id: 'item_2_3', price: 2, title: 'Mini figurină – Monstruleț (~2cm)', title_ru: 'Мини-фигурка – Монстрик (~2см)', title_en: 'Mini figurine – Monster (~2cm)', image_url: 'assets/products/mini-monster.jpg', icon: '👾', theme: 0 },
            { id: 'item_2_4', price: 2, title: 'Mini figurină – Brăduț (~2cm)', title_ru: 'Мини-фигурка – Ёлочка (~2см)', title_en: 'Mini figurine – Mini Tree (~2cm)', image_url: 'assets/products/mini-tree.jpg', icon: '🎄', theme: 5 },
            { id: 'item_2_5', price: 2, title: 'Mini figurină – Robot TAK (~2cm)', title_ru: 'Мини-фигурка – Робот TAK (~2см)', title_en: 'Mini figurine – TAK Robot (~2cm)', image_url: 'assets/products/mini-robot.jpg', icon: '🤖', theme: 4 },

            // 3 TC — Șopârlă (7cm)
            { id: 'item_3_1', price: 3, title: 'Șopârlă (7cm)', title_ru: 'Ящерица (7см)', title_en: 'Lizard (7cm)', image_url: 'assets/products/soparla-7cm.jpg', icon: '🦎', theme: 5 },

            // 10 TC — Clickers & Helix Tree
            { id: 'item_10_robot', price: 10, title: 'Robot Clicker (5cm)', title_ru: 'Робот-кликер (5см)', title_en: 'Robot Clicker (5cm)', image_url: 'assets/products/robot.jpg', icon: '🤖', theme: 0 },
            { id: 'item_10_cat', price: 10, title: 'Cat Clicker (5cm)', title_ru: 'Котик-кликер (5см)', title_en: 'Cat Clicker (5cm)', image_url: 'assets/products/cat-clicker.jpg', icon: '🐱', theme: 4 },
            { id: 'item_10_1', price: 10, title: 'Helix Tree (6cm)', title_ru: 'Спиральная ёлочка (6см)', title_en: 'Helix Tree (6cm)', image_url: 'assets/products/christmas-tree.jpg', icon: '🎄', theme: 2 },
            { id: 'item_10_2', price: 10, title: 'Paw Clicker (6cm)', title_ru: 'Лапка-кликер (6см)', title_en: 'Paw Clicker (6cm)', image_url: 'assets/products/paw-clicker.jpg', icon: '🐾', theme: 4, hidden: true },

            // 15 TC — Articulated Toys (20cm) [hidden]
            { id: 'item_15_1', price: 15, title: 'Pește-fierăstrău articulat (20cm)', title_ru: 'Подвижная рыба-пила (20см)', title_en: 'Articulated Sawfish (20cm)', image_url: 'assets/products/articulated-sawfish.jpg', icon: '🦈', theme: 0, reference_url: 'https://www.printables.com/@kumss_2119508/models', hidden: true },
            { id: 'item_15_2', price: 15, title: 'Rechin articulat (20cm)', title_ru: 'Подвижная акула (20см)', title_en: 'Articulated Shark (20cm)', image_url: 'assets/products/articulated-shark.jpg', icon: '🦈', theme: 2, reference_url: 'https://www.printables.com/@kumss_2119508/models', hidden: true },
            { id: 'item_15_3', price: 15, title: 'Șopârlă articulată (20cm)', title_ru: 'Подвижная ящерица (20см)', title_en: 'Articulated Lizard (20cm)', image_url: 'assets/products/articulated-lizard.jpg', icon: '🦎', theme: 1, reference_url: 'https://www.printables.com/@kumss_2119508/models', hidden: true },
            { id: 'item_15_4', price: 15, title: 'Crocodil articulat (20cm)', title_ru: 'Подвижный крокодил (20см)', title_en: 'Articulated Crocodile (20cm)', image_url: 'assets/products/articulated-crocodile.jpg', icon: '🐊', theme: 5, reference_url: 'https://www.printables.com/@kumss_2119508/models', hidden: true },

            // 20 TC — IQ Puzzle [hidden] + Big Figurines (10cm)
            { id: 'item_20_2', price: 20, title: 'IQ Puzzle', title_ru: 'IQ-головоломка', title_en: 'IQ Puzzle', image_url: 'assets/products/iq-puzzle.png', icon: '🧩', theme: 1, hidden: true },
            { id: 'item_25_1', price: 20, title: 'Figurină mare – Turtă dulce (10cm)', title_ru: 'Большая фигурка – Пряник (10см)', title_en: 'Big figurine – Gingerbread (10cm)', image_url: 'assets/products/big-gingerbread.jpg', icon: '🍪', theme: 1 },
            { id: 'item_25_2', price: 20, title: 'Figurină mare – Monstruleț (10cm)', title_ru: 'Большая фигурка – Монстрик (10см)', title_en: 'Big figurine – Monster (10cm)', image_url: 'assets/products/big-monster.jpg', icon: '👾', theme: 0 },
            { id: 'item_25_3', price: 20, title: 'Figurină mare – Pisică (10cm)', title_ru: 'Большая фигурка – Котик (10см)', title_en: 'Big figurine – Cat (10cm)', image_url: 'assets/products/big-cat.jpg', icon: '🐱', theme: 4 },
            { id: 'item_25_4', price: 20, title: 'Figurină mare – Robot TAK (10cm)', title_ru: 'Большая фигурка – Робот TAK (10см)', title_en: 'Big figurine – TAK Robot (10cm)', image_url: 'assets/products/big-robot.jpg', icon: '🤖', theme: 3 },

            // 30 TC — Torba Sport TAK
            { id: 'item_20_1', price: 30, title: 'Torba Sport TAK', title_ru: 'Спортивная сумка TAK', title_en: 'TAK Sport Bag', image_url: 'assets/products/torba-sport-tak.jpg', icon: '🎒', theme: 0 },

            // 70 TC — Termos TAK / Cană termo TAK
            { id: 'item_70_1', price: 70, title: 'Termos TAK', title_ru: 'Термос TAK', title_en: 'TAK Thermos', image_url: 'assets/products/termos-tak.jpg', icon: '🧴', theme: 0 },
            { id: 'item_70_2', price: 70, title: 'Cană termo TAK', title_ru: 'Термокружка TAK', title_en: 'TAK Thermal Mug', image_url: 'assets/products/cana-tak.jpg', icon: '☕', theme: 2 },

            // 4 Mystery cards (??)
            { id: 'item_mystery_1', price: 1001, price_label: '??', title: 'Urmează...', title_ru: 'Скоро...', title_en: 'Coming soon...', image_url: 'assets/products/coming-soon.jpg', icon: '❓', theme: 0 },
            { id: 'item_mystery_2', price: 1002, price_label: '??', title: 'Urmează...', title_ru: 'Скоро...', title_en: 'Coming soon...', image_url: 'assets/products/coming-soon.jpg', icon: '❓', theme: 2 },
            { id: 'item_mystery_3', price: 1003, price_label: '??', title: 'Urmează...', title_ru: 'Скоро...', title_en: 'Coming soon...', image_url: 'assets/products/coming-soon.jpg', icon: '❓', theme: 3 },
            { id: 'item_mystery_4', price: 1004, price_label: '??', title: 'Urmează...', title_ru: 'Скоро...', title_en: 'Coming soon...', image_url: 'assets/products/coming-soon.jpg', icon: '❓', theme: 1 }
        ];
    }

    getLocalizedTitle(item) {
        if (!item) return '';
        if (this.lang === 'ru' && item.title_ru) return item.title_ru;
        if (this.lang === 'en' && item.title_en) return item.title_en;
        return item.title || '';
    }

    setupLanguageSwitcher() {
        const switcher = document.getElementById('lang-switcher');
        if (!switcher) return;
        switcher.querySelectorAll('.lang-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const lang = btn.dataset.lang;
                if (lang && I18N[lang] && lang !== this.lang) {
                    this.setLanguage(lang);
                }
            });
        });
    }

    setLanguage(lang) {
        if (!I18N[lang]) return;
        this.lang = lang;
        try {
            localStorage.setItem(LANG_STORAGE_KEY, lang);
        } catch {
            // Ignore
        }
        this.applyLanguage(true);
    }

    applyLanguage(rerenderGallery = true) {
        const dict = I18N[this.lang] || I18N.ro;
        document.documentElement.lang = this.lang;

        // Update switcher active state
        document.querySelectorAll('#lang-switcher .lang-btn').forEach(btn => {
            const active = btn.dataset.lang === this.lang;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        });

        // Update floating button & modal header
        const fabLabel = document.getElementById('fab-help-label');
        if (fabLabel) fabLabel.textContent = dict.fabLabel;

        const modalTitle = document.getElementById('tak-modal-title');
        if (modalTitle) modalTitle.textContent = dict.modalTitle;

        const modalSubtitle = document.getElementById('tak-modal-subtitle');
        if (modalSubtitle) modalSubtitle.textContent = dict.modalSubtitle;

        const closeBtn = document.getElementById('tak-modal-close');
        if (closeBtn) closeBtn.setAttribute('aria-label', dict.closeAria);

        // Render localized steps + notice + FAQ inside modal body
        const modalBody = document.getElementById('tak-modal-body');
        if (modalBody) {
            const stepsHtml = dict.steps.map((s, idx) => `
                <li>
                    <span class="step-num">${idx + 1}</span>
                    <div>
                        <strong>${this.escapeHtml(s.title)}</strong>
                        <p>${this.escapeHtml(s.body)}</p>
                    </div>
                </li>
            `).join('');

            const faqHtml = dict.faq.map((f, idx) => `
                <details class="tak-faq-item"${idx === 0 ? ' open' : ''}>
                    <summary>${this.escapeHtml(f.q)}</summary>
                    <p>${this.escapeHtml(f.a)}</p>
                </details>
            `).join('');

            modalBody.innerHTML = `
                <ol class="tak-steps">${stepsHtml}</ol>
                <div class="tak-rule-notice">
                    <strong>${this.escapeHtml(dict.noticePrefix)}</strong> ${this.escapeHtml(dict.noticeText)}
                </div>
                <h3 class="tak-faq-heading">${this.escapeHtml(dict.faqHeading)}</h3>
                <div class="tak-faq-list">${faqHtml}</div>
            `;
        }

        if (rerenderGallery && this.products.length > 0) {
            this.renderGallery();
        }
    }

    async loadProducts() {
        // Try PocketBase first (live persistent source of truth)
        try {
            const res = await window.shoptakPB.listRecords('shoptak_products', { perPage: 200, sort: 'price,sort_order,created' });
            if (res?.items && res.items.length > 0) {
                this.products = res.items.map((item, idx) => ({
                    id: item.id,
                    title: item.title || '',
                    title_ru: item.title_ru || '',
                    title_en: item.title_en || '',
                    price: Number(item.price),
                    price_label: item.price_label || '',
                    hidden: Boolean(item.hidden),
                    image_url: item.image ? window.shoptakPB.getFileUrl('shoptak_products', item.id, item.image) : (item.image_url || ''),
                    icon: '🎁',
                    theme: idx % PASTEL_THEMES.length
                }));
                localStorage.setItem(STORAGE_KEY, JSON.stringify(this.products));
                this.renderGallery();
                this.renderAdminTable();
                this.ensureRealtimeSync();
                return;
            }
        } catch {
            // Local fallback
        }

        const rawCached = localStorage.getItem(STORAGE_KEY);
        if (rawCached) {
            try {
                const parsed = JSON.parse(rawCached);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    this.products = parsed.map((item, idx) => ({
                        id: item.id || ('item_' + Math.random().toString(36).substr(2, 6)),
                        title: item.title || '',
                        title_ru: item.title_ru || '',
                        title_en: item.title_en || '',
                        price: Number(item.price || 1),
                        price_label: item.price_label || '',
                        hidden: Boolean(item.hidden),
                        image_url: item.image_url || '',
                        icon: item.icon || '🎁',
                        theme: typeof item.theme === 'number' ? item.theme : (idx % PASTEL_THEMES.length),
                        reference_url: item.reference_url || ''
                    }));
                } else {
                    this.products = this.getDefaultProducts();
                }
            } catch {
                this.products = this.getDefaultProducts();
            }
        } else {
            this.products = this.getDefaultProducts();
        }

        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.products));
        this.renderGallery();
        this.renderAdminTable();
    }

    ensureRealtimeSync() {
        if (this.realtimeSubscribed || !window.shoptakPB?.subscribe) return;
        this.realtimeSubscribed = true;
        let reloadTimer = null;
        window.shoptakPB.subscribe('shoptak_products/*', () => {
            clearTimeout(reloadTimer);
            reloadTimer = setTimeout(() => {
                this.loadProducts();
            }, 250);
        });
    }

    escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    groupProductsByPrice() {
        const map = new Map();
        for (const p of this.products) {
            if (p.hidden) continue;
            const price = Number(p.price);
            if (!map.has(price)) {
                map.set(price, []);
            }
            map.get(price).push(p);
        }
        return Array.from(map.entries())
            .sort((a, b) => a[0] - b[0])
            .map(([price, items]) => ({
                price,
                priceLabel: items[0]?.price_label || String(price),
                items
            }));
    }

    clearCarousels() {
        this.carouselControllers.forEach(ctrl => ctrl.destroy());
        this.carouselControllers = [];
    }

    versionedAssetUrl(url) {
        if (!url) return '';
        if (/^(https?:|data:|blob:)/i.test(url)) return url;
        const ver = (typeof window !== 'undefined' && window.TAKSHOP_VER) ? window.TAKSHOP_VER : '';
        if (!ver) return url;
        const sep = url.includes('?') ? '&' : '?';
        return `${url}${sep}v=${encodeURIComponent(ver)}`;
    }

    renderSlideMarkup(item, fallbackIdx) {
        const dict = I18N[this.lang] || I18N.ro;
        const safeTitle = this.escapeHtml(this.getLocalizedTitle(item));
        const bg = PASTEL_THEMES[(typeof item.theme === 'number' ? item.theme : fallbackIdx) % PASTEL_THEMES.length];
        const icon = this.escapeHtml(item.icon || '🎁');
        const photoSoon = this.escapeHtml(dict.photoSoon);

        if (item.image_url) {
            const imgSrc = this.escapeHtml(this.versionedAssetUrl(item.image_url));
            return `
                <div class="carousel-slide">
                    <img src="${imgSrc}" class="card-img" alt="${safeTitle}" loading="lazy"
                         onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                    <div class="slide-placeholder" style="display: none; background: ${bg};">
                        <div class="slide-placeholder-icon">${icon}</div>
                        <span class="slide-placeholder-label">${photoSoon}</span>
                    </div>
                </div>
            `;
        }

        return `
            <div class="carousel-slide">
                <div class="slide-placeholder" style="background: ${bg};">
                    <div class="slide-placeholder-icon">${icon}</div>
                    <span class="slide-placeholder-label">${photoSoon}</span>
                </div>
            </div>
        `;
    }

    renderGallery() {
        const grid = document.getElementById('gallery-grid');
        if (!grid) return;

        this.clearCarousels();
        const groups = this.groupProductsByPrice();
        const dict = I18N[this.lang] || I18N.ro;

        grid.innerHTML = groups.map((group, groupIdx) => {
            const items = group.items;
            const hasMultiple = items.length > 1;
            const firstItem = items[0];

            // For seamless continuous sliding, append a clone of the first slide at the end
            const slidesHtml = items.map((it, sIdx) => this.renderSlideMarkup(it, groupIdx + sIdx)).join('') +
                (hasMultiple ? this.renderSlideMarkup(firstItem, groupIdx) : '');

            const dotsHtml = hasMultiple ? `
                <div class="carousel-dots" role="tablist" aria-label="${this.escapeHtml(group.priceLabel)}">
                    ${items.map((it, sIdx) => `
                        <button type="button" class="carousel-dot${sIdx === 0 ? ' active' : ''}" data-slide="${sIdx}" aria-label="${this.escapeHtml(this.getLocalizedTitle(it) || `#${sIdx + 1}`)}" aria-selected="${sIdx === 0 ? 'true' : 'false'}"></button>
                    `).join('')}
                </div>
            ` : '';

            const navHtml = hasMultiple ? `
                <button type="button" class="carousel-nav carousel-prev" aria-label="${this.escapeHtml(dict.prevAria)}">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
                </button>
                <button type="button" class="carousel-nav carousel-next" aria-label="${this.escapeHtml(dict.nextAria)}">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                </button>
            ` : '';

            return `
                <article class="card" data-group-index="${groupIdx}">
                    <div class="card-media">
                        <div class="carousel-track">
                            ${slidesHtml}
                        </div>
                        ${navHtml}
                        ${dotsHtml}
                    </div>
                    <div class="card-footer">
                        <div class="card-title-wrap">
                            <span class="card-title">${this.escapeHtml(this.getLocalizedTitle(firstItem) || group.priceLabel)}</span>
                        </div>
                        <span class="card-price">
                            <svg class="coin-icon" viewBox="0 0 16 16" aria-hidden="true">
                                <defs>
                                    <linearGradient id="tc-rim-${groupIdx}" x1="0%" y1="0%" x2="100%" y2="100%">
                                        <stop offset="0%" stop-color="#fef08a"/>
                                        <stop offset="55%" stop-color="#f59e0b"/>
                                        <stop offset="100%" stop-color="#b45309"/>
                                    </linearGradient>
                                    <radialGradient id="tc-face-${groupIdx}" cx="35%" cy="30%" r="70%">
                                        <stop offset="0%" stop-color="#fef9c3"/>
                                        <stop offset="50%" stop-color="#fbbf24"/>
                                        <stop offset="100%" stop-color="#d97706"/>
                                    </radialGradient>
                                </defs>
                                <circle cx="8" cy="8" r="7.2" fill="url(#tc-rim-${groupIdx})"/>
                                <circle cx="8" cy="8" r="5.5" fill="url(#tc-face-${groupIdx})" stroke="#fef3c7" stroke-width="0.7" stroke-opacity="0.85"/>
                                <ellipse cx="6.2" cy="5.8" rx="1.6" ry="0.9" transform="rotate(-30 6.2 5.8)" fill="#ffffff" fill-opacity="0.65"/>
                            </svg>
                            <span>${this.escapeHtml(group.priceLabel)}</span>
                        </span>
                    </div>
                </article>
            `;
        }).join('');

        // Initialize independent auto-sliding carousels with randomized staggered delays
        groups.forEach((group, groupIdx) => {
            if (group.items.length <= 1) return;
            const cardEl = grid.querySelector(`.card[data-group-index="${groupIdx}"]`);
            if (!cardEl) return;
            const ctrl = this.createCarouselController(cardEl, group.items, groupIdx);
            this.carouselControllers.push(ctrl);
        });
    }

    createCarouselController(cardEl, items, groupIdx) {
        const track = cardEl.querySelector('.carousel-track');
        const media = cardEl.querySelector('.card-media');
        const titleEl = cardEl.querySelector('.card-title');
        const dots = Array.from(cardEl.querySelectorAll('.carousel-dot'));
        const prevBtn = cardEl.querySelector('.carousel-prev');
        const nextBtn = cardEl.querySelector('.carousel-next');

        const count = items.length;
        let currentIndex = 0;
        let timerId = null;
        let titleTimerId = null;
        let isAnimating = false;
        let destroyed = false;
        const pauseReasons = new Set();

        const updateDots = (logicalIdx) => {
            dots.forEach((dot, i) => {
                const active = i === logicalIdx;
                dot.classList.toggle('active', active);
                dot.setAttribute('aria-selected', active ? 'true' : 'false');
            });
        };

        const updateTitle = (logicalIdx) => {
            if (!titleEl) return;
            const nextText = this.getLocalizedTitle(items[logicalIdx]);
            if (titleEl.textContent === nextText) return;
            clearTimeout(titleTimerId);
            titleEl.classList.add('is-updating');
            titleTimerId = setTimeout(() => {
                if (destroyed) return;
                titleEl.textContent = nextText;
                titleEl.classList.remove('is-updating');
            }, 140);
        };

        const setTrackPosition = (idx, animate = true) => {
            if (!track) return;
            if (!animate) {
                track.classList.add('no-transition');
                track.style.transform = `translateX(-${idx * 100}%)`;
                // Force reflow so subsequent animated transforms take effect
                void track.offsetWidth;
                track.classList.remove('no-transition');
            } else {
                track.style.transform = `translateX(-${idx * 100}%)`;
            }
        };

        const goTo = (targetIdx) => {
            if (destroyed || isAnimating) return;

            if (targetIdx === count) {
                // Smooth forward wrap through cloned first slide
                isAnimating = true;
                currentIndex = count;
                updateDots(0);
                updateTitle(0);
                setTrackPosition(count, true);
            } else if (targetIdx < 0) {
                // Jump cleanly to cloned end, then animate back to last real slide
                isAnimating = true;
                setTrackPosition(count, false);
                currentIndex = count - 1;
                updateDots(currentIndex);
                updateTitle(currentIndex);
                requestAnimationFrame(() => {
                    if (destroyed) return;
                    setTrackPosition(currentIndex, true);
                });
            } else {
                isAnimating = true;
                currentIndex = targetIdx % count;
                updateDots(currentIndex);
                updateTitle(currentIndex);
                setTrackPosition(currentIndex, true);
            }

            // Safety fallback in case transitionend doesn't fire (e.g. reduced motion)
            setTimeout(() => {
                if (!destroyed && isAnimating) {
                    if (currentIndex === count) {
                        currentIndex = 0;
                        setTrackPosition(0, false);
                    }
                    isAnimating = false;
                }
            }, 680);
        };

        const onTransitionEnd = (e) => {
            if (e.target !== track || e.propertyName !== 'transform') return;
            if (currentIndex === count) {
                currentIndex = 0;
                setTrackPosition(0, false);
            }
            isAnimating = false;
        };

        track?.addEventListener('transitionend', onTransitionEnd);

        const scheduleNext = (isInitial = false) => {
            clearTimeout(timerId);
            if (destroyed || pauseReasons.size > 0) return;

            // Randomized staggered delay so cards never slide simultaneously
            const delay = isInitial
                ? 1500 + (groupIdx * 550) + Math.floor(Math.random() * 1400)
                : 3400 + Math.floor(Math.random() * 2400);

            timerId = setTimeout(() => {
                if (destroyed || pauseReasons.size > 0) return;
                goTo(currentIndex + 1);
                scheduleNext(false);
            }, delay);
        };

        const pause = (reason) => {
            pauseReasons.add(reason);
            clearTimeout(timerId);
        };

        const resume = (reason) => {
            pauseReasons.delete(reason);
            if (pauseReasons.size === 0 && !destroyed) {
                scheduleNext(false);
            }
        };

        // Pause on hover (desktop)
        cardEl.addEventListener('mouseenter', () => pause('hover'));
        cardEl.addEventListener('mouseleave', () => resume('hover'));

        // Manual prev/next clicks
        prevBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            goTo(currentIndex - 1);
            scheduleNext(false);
        });

        nextBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            goTo(currentIndex + 1);
            scheduleNext(false);
        });

        // Dot navigation
        dots.forEach((dot, i) => {
            dot.addEventListener('click', (e) => {
                e.stopPropagation();
                if (i !== (currentIndex % count)) {
                    goTo(i);
                }
                scheduleNext(false);
            });
        });

        // Touch swipe support for phones
        let touchStartX = 0;
        let touchStartY = 0;
        media?.addEventListener('touchstart', (e) => {
            if (!e.touches?.[0]) return;
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
            pause('touch');
        }, { passive: true });

        media?.addEventListener('touchend', (e) => {
            const touch = e.changedTouches?.[0];
            if (touch) {
                const dx = touch.clientX - touchStartX;
                const dy = touch.clientY - touchStartY;
                if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
                    if (dx < 0) {
                        goTo(currentIndex + 1);
                    } else {
                        goTo(currentIndex - 1);
                    }
                }
            }
            resume('touch');
        }, { passive: true });

        media?.addEventListener('touchcancel', () => resume('touch'), { passive: true });

        // Kick off initial staggered auto-slide
        scheduleNext(true);

        return {
            pause,
            resume,
            destroy() {
                destroyed = true;
                clearTimeout(timerId);
                clearTimeout(titleTimerId);
                track?.removeEventListener('transitionend', onTransitionEnd);
            }
        };
    }

    // ======================================================================
    // Admin Management (/admin)
    // ======================================================================
    setupAdminListeners() {
        // Tab switching
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
                btn.classList.add('active');
                document.getElementById(btn.dataset.tab)?.classList.add('active');
            });
        });

        // Add Product button
        document.getElementById('btn-add-product')?.addEventListener('click', () => {
            this.openEditForm();
        });

        // Restore defaults
        document.getElementById('btn-restore-defaults')?.addEventListener('click', () => {
            if (confirm('Reset catalogue to the default products?')) {
                this.products = this.getDefaultProducts();
                localStorage.setItem(STORAGE_KEY, JSON.stringify(this.products));
                this.renderGallery();
                this.renderAdminTable();
            }
        });

        // Cancel edit
        document.getElementById('btn-cancel-edit')?.addEventListener('click', () => {
            this.switchTab('tab-list');
        });

        // Save product
        document.getElementById('btn-save-product')?.addEventListener('click', () => {
            this.saveProduct();
        });

        // Image dropzone click & file picker
        const imgDropzone = document.getElementById('img-dropzone');
        const imgInput = document.getElementById('edit-image-file');
        imgDropzone?.addEventListener('click', (e) => {
            if (e.target !== imgInput) imgInput?.click();
        });

        imgInput?.addEventListener('change', (e) => {
            if (e.target.files?.[0]) {
                const file = e.target.files[0];
                this.currentImageBlob = file;
                const reader = new FileReader();
                reader.onload = (ev) => this.setImageData(ev.target.result);
                reader.readAsDataURL(file);
            }
        });

        // Image drag & drop
        imgDropzone?.addEventListener('dragover', (e) => {
            e.preventDefault();
            imgDropzone.style.borderColor = 'var(--primary)';
        });
        imgDropzone?.addEventListener('dragleave', () => {
            imgDropzone.style.borderColor = '';
        });
        imgDropzone?.addEventListener('drop', (e) => {
            e.preventDefault();
            imgDropzone.style.borderColor = '';
            if (e.dataTransfer.files?.[0]) {
                const file = e.dataTransfer.files[0];
                this.currentImageBlob = file;
                const reader = new FileReader();
                reader.onload = (ev) => this.setImageData(ev.target.result);
                reader.readAsDataURL(file);
            }
        });

        // Paste Image via Ctrl+V anywhere in document
        document.addEventListener('paste', (e) => {
            const editPanel = document.getElementById('tab-edit');
            const adminOverlay = document.getElementById('admin-view');
            if (adminOverlay && adminOverlay.style.display !== 'none' && editPanel && editPanel.classList.contains('active')) {
                const items = (e.clipboardData || e.originalEvent?.clipboardData)?.items;
                if (items) {
                    for (const item of items) {
                        if (item.type.indexOf('image') !== -1) {
                            e.preventDefault();
                            const blob = item.getAsFile();
                            if (blob) {
                                this.currentImageBlob = blob;
                                const reader = new FileReader();
                                reader.onload = (ev) => this.setImageData(ev.target.result);
                                reader.readAsDataURL(blob);
                                return;
                            }
                        }
                    }
                }
            }
        });

        // Paste button click
        document.getElementById('btn-paste-img')?.addEventListener('click', async () => {
            try {
                if (navigator.clipboard?.read) {
                    const clipboardItems = await navigator.clipboard.read();
                    for (const item of clipboardItems) {
                        const imageType = item.types.find(t => t.startsWith('image/'));
                        if (imageType) {
                            const blob = await item.getType(imageType);
                            this.currentImageBlob = blob;
                            const reader = new FileReader();
                            reader.onload = (ev) => this.setImageData(ev.target.result);
                            reader.readAsDataURL(blob);
                            return;
                        }
                    }
                }
                if (navigator.clipboard?.readText) {
                    const text = await navigator.clipboard.readText();
                    if (text && (text.startsWith('http://') || text.startsWith('https://') || text.startsWith('data:image/'))) {
                        this.setImageData(text.trim());
                        return;
                    }
                }
                alert('No image found in clipboard. Copy an image first, then click Paste or press Ctrl+V.');
            } catch {
                alert('Clipboard access blocked or not supported. You can press Ctrl+V directly to paste the image.');
            }
        });

        // URL manual input sync
        document.getElementById('edit-image-url')?.addEventListener('input', (e) => {
            const val = e.target.value.trim();
            if (val) {
                this.setImageData(val);
            } else {
                this.clearImagePreview();
            }
        });

        // STL dropzone
        const stlDropzone = document.getElementById('stl-dropzone');
        const stlInput = document.getElementById('stl-file-input');
        stlDropzone?.addEventListener('click', () => stlInput?.click());
        stlInput?.addEventListener('change', (e) => {
            if (e.target.files?.[0]) {
                const reader = new FileReader();
                reader.onload = (ev) => {
                    const buffer = ev.target.result;
                    this.loadCustomStlBuffer(buffer);
                };
                reader.readAsArrayBuffer(e.target.files[0]);
            }
        });
    }

    renderAdminTable() {
        const tbody = document.getElementById('admin-table-body');
        if (!tbody) return;

        if (!this.products || this.products.length === 0) {
            tbody.innerHTML = `<tr><td colspan="4" style="text-align: center; padding: 2rem; color: #64748b;">No products in catalogue yet. Click "+ Add Product" or "Reset Defaults".</td></tr>`;
            return;
        }

        const sorted = [...this.products].sort((a, b) => a.price - b.price);

        tbody.innerHTML = sorted.map((p, idx) => {
            const bg = PASTEL_THEMES[(typeof p.theme === 'number' ? p.theme : idx) % PASTEL_THEMES.length];
            const thumb = p.image_url
                ? `<img src="${this.escapeHtml(p.image_url)}" style="width: 48px; height: 48px; border-radius: 8px; object-fit: cover;" onerror="this.src='';">`
                : `<span style="width: 48px; height: 48px; border-radius: 8px; background: ${bg}; display: inline-flex; align-items: center; justify-content: center; font-size: 1.35rem;">${this.escapeHtml(p.icon || '🎁')}</span>`;

            const priceText = this.escapeHtml(p.price_label || p.price);
            const hiddenTag = p.hidden ? ` <span style="font-size: 0.72rem; padding: 0.12rem 0.45rem; border-radius: 999px; background: #f1f5f9; color: #64748b; margin-left: 0.35rem;">hidden</span>` : '';

            return `
                <tr${p.hidden ? ' style="opacity: 0.55;"' : ''}>
                    <td>${thumb}</td>
                    <td>${this.escapeHtml(p.title || '—')}${hiddenTag}</td>
                    <td><strong style="font-size: 1rem;">${priceText} TC</strong></td>
                    <td>
                        <button type="button" class="btn btn-outlined" style="padding: 0.25rem 0.6rem; font-size: 0.8rem;" onclick="app.openEditForm('${p.id}')">Edit</button>
                        <button type="button" class="btn btn-outlined" style="padding: 0.25rem 0.6rem; font-size: 0.8rem; margin-left: 0.3rem; color: #ba1a1a;" onclick="app.deleteProduct('${p.id}')">Delete</button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    switchTab(tabId) {
        document.querySelectorAll('.tab-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.tab === tabId);
        });
        document.querySelectorAll('.tab-panel').forEach(p => {
            p.classList.toggle('active', p.id === tabId);
        });
    }

    openEditForm(id = null) {
        this.switchTab('tab-edit');
        const idInput = document.getElementById('edit-id');
        const titleInput = document.getElementById('edit-title');
        const titleRuInput = document.getElementById('edit-title-ru');
        const titleEnInput = document.getElementById('edit-title-en');
        const priceInput = document.getElementById('edit-price');

        if (id) {
            const p = this.products.find(item => item.id === id);
            if (!p) return;
            idInput.value = p.id;
            if (titleInput) titleInput.value = p.title || '';
            if (titleRuInput) titleRuInput.value = p.title_ru || '';
            if (titleEnInput) titleEnInput.value = p.title_en || '';
            priceInput.value = p.price;
            if (p.image_url) {
                this.setImageData(p.image_url);
            } else {
                this.clearImagePreview();
            }
        } else {
            idInput.value = '';
            if (titleInput) titleInput.value = '';
            if (titleRuInput) titleRuInput.value = '';
            if (titleEnInput) titleEnInput.value = '';
            priceInput.value = '1';
            this.clearImagePreview();
        }
    }

    setImageData(urlOrData) {
        const urlInput = document.getElementById('edit-image-url');
        const previewEl = document.getElementById('img-preview-el');
        const previewContainer = document.getElementById('img-preview-container');
        const promptEl = document.getElementById('img-dropzone-prompt');

        if (urlInput) urlInput.value = urlOrData;
        if (previewEl) previewEl.src = urlOrData;
        if (previewContainer) previewContainer.style.display = 'block';
        if (promptEl) promptEl.innerHTML = '✅ Image attached! Click, drop, or press <strong>Ctrl+V</strong> to replace.';
    }

    clearImagePreview() {
        this.currentImageBlob = null;
        const urlInput = document.getElementById('edit-image-url');
        const previewEl = document.getElementById('img-preview-el');
        const previewContainer = document.getElementById('img-preview-container');
        const promptEl = document.getElementById('img-dropzone-prompt');

        if (urlInput) urlInput.value = '';
        if (previewEl) previewEl.src = '';
        if (previewContainer) previewContainer.style.display = 'none';
        if (promptEl) promptEl.innerHTML = '📷 Click to select, drop file, or press <strong>Ctrl+V</strong> to paste';
    }

    async saveProduct() {
        const id = document.getElementById('edit-id').value;
        const title = (document.getElementById('edit-title')?.value || '').trim();
        const titleRu = (document.getElementById('edit-title-ru')?.value || '').trim();
        const titleEn = (document.getElementById('edit-title-en')?.value || '').trim();
        const price = parseInt(document.getElementById('edit-price').value || '1', 10);
        const imageUrl = document.getElementById('edit-image-url').value.trim();

        let fileBlob = this.currentImageBlob;
        if (!fileBlob && imageUrl.startsWith('data:image/')) {
            fileBlob = dataURLtoBlob(imageUrl);
        }

        const formData = new FormData();
        formData.append('title', title || `${price} TC Item`);
        formData.append('title_ru', titleRu);
        formData.append('title_en', titleEn);
        formData.append('price', price);

        if (fileBlob) {
            const ext = fileBlob.type ? (fileBlob.type.split('/')[1] || 'png').replace('+xml', '') : 'png';
            const filename = `tak_${Date.now()}.${ext}`;
            formData.append('image', fileBlob, filename);
        } else if (imageUrl) {
            formData.append('image_url', imageUrl);
        }

        let savedRecord = null;
        let pbError = null;

        try {
            if (id && !id.startsWith('item_')) {
                savedRecord = await window.shoptakPB.updateRecord('shoptak_products', id, formData);
            } else {
                savedRecord = await window.shoptakPB.createRecord('shoptak_products', formData);
            }
        } catch (err) {
            pbError = err;
            console.warn('[ShopTak PB] PocketBase upload error:', err);
        }

        let finalId = id || ('item_' + Date.now());
        let finalImageUrl = imageUrl;

        if (savedRecord) {
            finalId = savedRecord.id;
            if (savedRecord.image) {
                finalImageUrl = window.shoptakPB.getFileUrl('shoptak_products', savedRecord.id, savedRecord.image);
            } else if (savedRecord.image_url) {
                finalImageUrl = savedRecord.image_url;
            }
            alert('✅ Saved directly to PocketBase!');
        } else if (pbError) {
            console.info('Saving locally as fallback:', pbError.message);
        }

        const existing = id ? this.products.find(p => p.id === id) : null;
        const productObj = {
            id: finalId,
            title: title || `${price} TC Item`,
            title_ru: titleRu,
            title_en: titleEn,
            price,
            image_url: finalImageUrl,
            icon: existing?.icon || '🎁',
            theme: existing?.theme ?? (this.products.length % PASTEL_THEMES.length)
        };

        if (id) {
            const idx = this.products.findIndex(p => p.id === id);
            if (idx !== -1) {
                this.products[idx] = productObj;
            } else {
                this.products.push(productObj);
            }
        } else {
            this.products.push(productObj);
        }

        this.products.sort((a, b) => a.price - b.price);

        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.products));
        this.currentImageBlob = null;
        this.renderGallery();
        this.renderAdminTable();
        this.switchTab('tab-list');
    }

    async deleteProduct(id) {
        if (!confirm('Remove this product?')) return;
        this.products = this.products.filter(p => p.id !== id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.products));
        try {
            await window.shoptakPB.deleteRecord('shoptak_products', id);
        } catch {
            // Ignore PB
        }
        this.renderGallery();
        this.renderAdminTable();
    }

    // ======================================================================
    // Floating 3D TAK Coin Help Tab & FAQ Modal
    // ======================================================================
    setupHelpWidget() {
        const fab = document.getElementById('tak-help-fab');
        const modal = document.getElementById('tak-help-modal');
        const closeBtn = document.getElementById('tak-modal-close');
        if (!fab || !modal) return;

        const openModal = () => {
            modal.hidden = false;
            document.body.style.overflow = 'hidden';
            closeBtn?.focus();
        };

        const closeModal = () => {
            if (modal.hidden) return;
            modal.hidden = true;
            document.body.style.overflow = '';
            fab.focus();
        };

        fab.addEventListener('click', openModal);
        closeBtn?.addEventListener('click', closeModal);

        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !modal.hidden) {
                closeModal();
            }
        });
    }

    initFabCoin3D() {
        const container = document.getElementById('fab-coin-canvas');
        if (!container) return;

        const renderFallbackSvg = () => {
            container.innerHTML = `
                <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
                    <defs>
                        <linearGradient id="fab-fb-rim" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stop-color="#fef08a"/>
                            <stop offset="55%" stop-color="#f59e0b"/>
                            <stop offset="100%" stop-color="#b45309"/>
                        </linearGradient>
                        <radialGradient id="fab-fb-face" cx="35%" cy="30%" r="70%">
                            <stop offset="0%" stop-color="#fef9c3"/>
                            <stop offset="50%" stop-color="#fbbf24"/>
                            <stop offset="100%" stop-color="#d97706"/>
                        </radialGradient>
                    </defs>
                    <circle cx="12" cy="12" r="10.5" fill="url(#fab-fb-rim)"/>
                    <circle cx="12" cy="12" r="8.2" fill="url(#fab-fb-face)" stroke="#fef3c7" stroke-width="0.9"/>
                </svg>
            `;
        };

        if (typeof THREE === 'undefined') {
            renderFallbackSvg();
            return;
        }

        let renderer;
        try {
            renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        } catch {
            renderFallbackSvg();
            return;
        }

        const size = 56;
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
        camera.position.set(0, 0.12, 4.7);
        camera.lookAt(0, 0, 0);

        renderer.setSize(size, size);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.outputEncoding = THREE.sRGBEncoding;
        container.innerHTML = '';
        container.appendChild(renderer.domElement);

        // Balanced studio lighting for rich gold contrast (not washed out)
        scene.add(new THREE.HemisphereLight(0xfffbeb, 0x92400e, 0.7));
        scene.add(new THREE.AmbientLight(0xffffff, 0.35));

        const frontLight = new THREE.DirectionalLight(0xfff7d6, 1.35);
        frontLight.position.set(4, 5, 4.5);
        scene.add(frontLight);

        const fillLight = new THREE.DirectionalLight(0xfde68a, 0.55);
        fillLight.position.set(-4, -2, 3);
        scene.add(fillLight);

        const backLight = new THREE.DirectionalLight(0xfef3c7, 0.65);
        backLight.position.set(0, 2, -5);
        scene.add(backLight);

        const mat = new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            emissive: 0x78350f,
            emissiveIntensity: 0.08,
            metalness: 0.38,
            roughness: 0.34,
            polygonOffset: true,
            polygonOffsetFactor: 1,
            polygonOffsetUnits: 1
        });

        const lineMat = new THREE.LineBasicMaterial({
            color: 0x451a03,
            transparent: true,
            opacity: 0.72
        });

        const buildOutlinedCoin = (geo) => {
            const group = new THREE.Group();
            group.add(new THREE.Mesh(geo, mat));
            const edges = new THREE.EdgesGeometry(geo, 18);
            group.add(new THREE.LineSegments(edges, lineMat));
            return group;
        };

        // Procedural fallback disk until takCoinXa.stl finishes loading
        const fallbackGeo = new THREE.CylinderGeometry(1.4, 1.4, 0.22, 36);
        fallbackGeo.rotateX(Math.PI / 2);
        let fabCoinMesh = buildOutlinedCoin(fallbackGeo);
        scene.add(fabCoinMesh);

        if (typeof THREE.STLLoader !== 'undefined') {
            const loader = new THREE.STLLoader();
            const stlUrl = this.versionedAssetUrl('takCoinXa.stl');
            loader.load(stlUrl, (geo) => {
                geo.computeVertexNormals();
                geo.center();
                geo.computeBoundingSphere();
                const r = geo.boundingSphere ? geo.boundingSphere.radius : 1;
                const s = 1.42 / r;
                geo.scale(s, s, s);
                scene.remove(fabCoinMesh);
                fabCoinMesh = buildOutlinedCoin(geo);
                fabCoinMesh.rotation.x = 0.1;
                scene.add(fabCoinMesh);
            }, undefined, () => {
                // Keep procedural gold coin if STL fails
            });
        }

        const animate = () => {
            requestAnimationFrame(animate);
            if (!document.hidden && fabCoinMesh) {
                fabCoinMesh.rotation.y += 0.025;
                renderer.render(scene, camera);
            }
        };
        animate();
    }

    // ======================================================================
    // 3D Coin Viewer in Admin
    // ======================================================================
    initCoin3D() {
        const container = document.getElementById('coin-canvas-container');
        if (!container || typeof THREE === 'undefined') return;

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
        camera.position.set(0, 0, 6.5);

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setSize(40, 40);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        container.innerHTML = '';
        container.appendChild(renderer.domElement);

        scene.add(new THREE.AmbientLight(0xffffff, 0.9));
        const dir = new THREE.DirectionalLight(0xffe082, 1.8);
        dir.position.set(4, 5, 5);
        scene.add(dir);

        const mat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.2 });

        const group = new THREE.Group();
        const disk = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 0.3, 36), mat);
        disk.rotation.x = Math.PI / 2;
        group.add(disk);

        scene.add(group);
        this.coinMesh = group;
        this.scene = scene;
        this.mat = mat;

        if (typeof THREE.STLLoader !== 'undefined') {
            const loader = new THREE.STLLoader();
            loader.load(this.versionedAssetUrl('takCoinXa.stl'), (geo) => {
                this.applyStlGeo(geo);
            }, undefined, () => {});
        }

        const animate = () => {
            requestAnimationFrame(animate);
            if (this.coinMesh) this.coinMesh.rotation.y += 0.02;
            renderer.render(scene, camera);
        };
        animate();
        this.coinViewer = true;
    }

    applyStlGeo(geo) {
        if (!this.scene) return;
        geo.computeVertexNormals();
        geo.center();
        geo.computeBoundingSphere();
        const r = geo.boundingSphere ? geo.boundingSphere.radius : 1;
        const s = 2.2 / r;
        geo.scale(s, s, s);

        if (this.coinMesh) this.scene.remove(this.coinMesh);
        this.coinMesh = new THREE.Mesh(geo, this.mat);
        this.scene.add(this.coinMesh);
    }

    loadCustomStlBuffer(buffer) {
        if (typeof THREE.STLLoader === 'undefined') return;
        try {
            const loader = new THREE.STLLoader();
            const geo = loader.parse(buffer);
            this.applyStlGeo(geo);
            alert('3D Coin .stl updated successfully!');
        } catch (e) {
            alert('Failed to parse STL file: ' + e.message);
        }
    }
}

let app = null;
window.addEventListener('DOMContentLoaded', () => {
    app = new ShopTak();
    window.app = app;
});
