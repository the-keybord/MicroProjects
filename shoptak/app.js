/**
 * ShopTak — Pure Minimal Gallery & Admin
 * Cards with pictures and price only. Admin accessible via /admin or #admin.
 */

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
        this.init();
    }

    async init() {
        // Setup Listeners
        this.setupGalleryListeners();
        this.setupAdminListeners();

        // Check Admin Route immediately for display toggle
        this.checkAdminRoute();
        window.addEventListener('hashchange', () => this.checkAdminRoute());
        window.addEventListener('popstate', () => this.checkAdminRoute());

        // Load Products
        await this.loadProducts();

        // Render Pure Gallery and Admin Table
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
            const res = await window.shoptakPB.listRecords('shoptak_products', { perPage: 1 });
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
            {
                id: 'item_animal',
                title: 'Mini figurină (2.5cm)',
                price: 2,
                image_url: 'assets/products/animal.jpg'
            },
            {
                id: 'item_hexagon',
                title: 'Breloc hexagon (4cm)',
                price: 4,
                image_url: 'assets/products/hexagon.jpg'
            },
            {
                id: 'item_christmas_tree',
                title: 'Brad spiralat (6cm)',
                price: 6,
                image_url: 'assets/products/christmas-tree.jpg'
            },
            {
                id: 'item_robot',
                title: 'Robot clicker (5cm)',
                price: 8,
                image_url: 'assets/products/robot.jpg'
            },
            {
                id: 'item_infinity_cube',
                title: 'Infinity Cube (8cm)',
                price: 12,
                image_url: 'assets/products/infinity-cube.jpg'
            },
            {
                id: 'item_coming_16',
                title: 'Urmează...',
                price: 16,
                image_url: 'assets/products/coming-soon.jpg'
            },
            {
                id: 'item_coming_24',
                title: 'Urmează...',
                price: 24,
                image_url: 'assets/products/coming-soon.jpg'
            },
            {
                id: 'item_coming_32',
                title: 'Urmează...',
                price: 32,
                image_url: 'assets/products/coming-soon.jpg'
            },
            {
                id: 'item_coming_64',
                title: 'Urmează...',
                price: 64,
                image_url: 'assets/products/coming-soon.jpg'
            },
            {
                id: 'item_coming_96',
                title: 'Urmează...',
                price: 96,
                image_url: 'assets/products/coming-soon.jpg'
            }
        ];
    }

    async loadProducts() {
        // Try PocketBase
        try {
            const res = await window.shoptakPB.listRecords('shoptak_products', { perPage: 100, sort: 'price' });
            if (res?.items && res.items.length > 0) {
                this.products = res.items.map(item => ({
                    id: item.id,
                    title: item.title || '',
                    price: Number(item.price),
                    image_url: item.image ? window.shoptakPB.getFileUrl('shoptak_products', item.id, item.image) : (item.image_url || '')
                }));
                localStorage.setItem('shoptak_minimal_prods_v5', JSON.stringify(this.products));
                this.renderGallery();
                this.renderAdminTable();
                return;
            }
        } catch {
            // Local fallback
        }

        const rawCached = localStorage.getItem('shoptak_minimal_prods_v5');
        if (rawCached) {
            try {
                const parsed = JSON.parse(rawCached);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    this.products = parsed.map(item => ({
                        id: item.id || ('item_' + Math.random().toString(36).substr(2, 6)),
                        title: item.title || '',
                        price: Number(item.price || 1),
                        image_url: item.image_url || ''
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

        localStorage.setItem('shoptak_minimal_prods_v5', JSON.stringify(this.products));
        this.renderGallery();
        this.renderAdminTable();
    }

    escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    setupGalleryListeners() {
        const grid = document.getElementById('gallery-grid');
        if (!grid) return;

        // Tap/click on phone (or click on desktop) toggles product name reveal
        grid.addEventListener('click', (e) => {
            const card = e.target.closest('.card');
            if (!card) return;
            const wasActive = card.classList.contains('is-active');
            grid.querySelectorAll('.card.is-active').forEach(el => {
                el.classList.remove('is-active');
                el.setAttribute('aria-pressed', 'false');
            });
            if (!wasActive) {
                card.classList.add('is-active');
                card.setAttribute('aria-pressed', 'true');
            }
        });

        // Keyboard accessibility
        grid.addEventListener('keydown', (e) => {
            const card = e.target.closest('.card');
            if (!card) return;
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                card.click();
            } else if (e.key === 'Escape') {
                card.classList.remove('is-active');
                card.setAttribute('aria-pressed', 'false');
            }
        });

        // Tap anywhere outside cards to dismiss active card name
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.card')) {
                grid.querySelectorAll('.card.is-active').forEach(el => {
                    el.classList.remove('is-active');
                    el.setAttribute('aria-pressed', 'false');
                });
            }
        });
    }

    // Main Gallery: Picture + Price, with Product Name on hover (desktop) or tap (phone).
    renderGallery() {
        const grid = document.getElementById('gallery-grid');
        if (!grid) return;

        grid.innerHTML = this.products.map((p, idx) => {
            const safeTitle = this.escapeHtml(p.title);
            return `
            <div class="card" tabindex="0" role="button" aria-pressed="false" aria-label="${safeTitle ? `${safeTitle}, ${p.price} TC` : `${p.price} TC`}">
                ${p.image_url ? `
                    <img src="${p.image_url}" class="card-img" alt="${safeTitle}" loading="lazy" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                    <div class="card-placeholder" style="display: none;">
                        <svg viewBox="0 0 24 24" width="40" height="40" fill="currentColor"><path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/></svg>
                    </div>
                ` : `
                    <div class="card-placeholder">
                        <svg viewBox="0 0 24 24" width="40" height="40" fill="currentColor"><path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/></svg>
                    </div>
                `}
                ${safeTitle ? `<span class="card-title">${safeTitle}</span>` : ''}
                <span class="card-price">
                    <svg class="coin-icon" viewBox="0 0 16 16" aria-hidden="true">
                        <defs>
                            <linearGradient id="tc-rim-${idx}" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stop-color="#fef08a"/>
                                <stop offset="55%" stop-color="#f59e0b"/>
                                <stop offset="100%" stop-color="#b45309"/>
                            </linearGradient>
                            <radialGradient id="tc-face-${idx}" cx="35%" cy="30%" r="70%">
                                <stop offset="0%" stop-color="#fef9c3"/>
                                <stop offset="50%" stop-color="#fbbf24"/>
                                <stop offset="100%" stop-color="#d97706"/>
                            </radialGradient>
                        </defs>
                        <circle cx="8" cy="8" r="7.2" fill="url(#tc-rim-${idx})"/>
                        <circle cx="8" cy="8" r="5.5" fill="url(#tc-face-${idx})" stroke="#fef3c7" stroke-width="0.7" stroke-opacity="0.85"/>
                        <ellipse cx="6.2" cy="5.8" rx="1.6" ry="0.9" transform="rotate(-30 6.2 5.8)" fill="#ffffff" fill-opacity="0.65"/>
                    </svg>
                    <span>${p.price} TC</span>
                </span>
            </div>
        `;
        }).join('');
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
            if (confirm('Reset catalogue to the 10 default products?')) {
                this.products = this.getDefaultProducts();
                localStorage.setItem('shoptak_minimal_prods_v5', JSON.stringify(this.products));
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
            // Avoid re-triggering file picker when clicking on preview image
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

        // Paste Image via Ctrl+V anywhere in document or in input
        document.addEventListener('paste', (e) => {
            const editPanel = document.getElementById('tab-edit');
            const adminOverlay = document.getElementById('admin-view');
            // Only capture paste when admin view & edit tab are open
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
                // Try text if image wasn't found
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
            tbody.innerHTML = `<tr><td colspan="4" style="text-align: center; padding: 2rem; color: #64748b;">No products in catalogue yet. Click "+ Add Product" or "Reset to 10 Products".</td></tr>`;
            return;
        }

        tbody.innerHTML = this.products.map(p => `
            <tr>
                <td>
                    ${p.image_url ? `<img src="${p.image_url}" style="width: 48px; height: 48px; border-radius: 6px; object-fit: cover;" onerror="this.src='';">` : `<span style="font-size: 1.5rem;">📷</span>`}
                </td>
                <td>${this.escapeHtml(p.title || '—')}</td>
                <td><strong style="font-size: 1rem;">${p.price} TC</strong></td>
                <td>
                    <button type="button" class="btn btn-outlined" style="padding: 0.25rem 0.6rem; font-size: 0.8rem;" onclick="app.openEditForm('${p.id}')">Edit</button>
                    <button type="button" class="btn btn-outlined" style="padding: 0.25rem 0.6rem; font-size: 0.8rem; margin-left: 0.3rem; color: #ba1a1a;" onclick="app.deleteProduct('${p.id}')">Delete</button>
                </td>
            </tr>
        `).join('');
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
        const priceInput = document.getElementById('edit-price');

        if (id) {
            const p = this.products.find(item => item.id === id);
            if (!p) return;
            idInput.value = p.id;
            if (titleInput) titleInput.value = p.title || '';
            priceInput.value = p.price;
            if (p.image_url) {
                this.setImageData(p.image_url);
            } else {
                this.clearImagePreview();
            }
        } else {
            idInput.value = '';
            if (titleInput) titleInput.value = '';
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
        const price = parseInt(document.getElementById('edit-price').value || '1', 10);
        const imageUrl = document.getElementById('edit-image-url').value.trim();

        // 1. Get binary image Blob (either from pasted clipboard Blob or dataURL)
        let fileBlob = this.currentImageBlob;
        if (!fileBlob && imageUrl.startsWith('data:image/')) {
            fileBlob = dataURLtoBlob(imageUrl);
        }

        // 2. Build FormData for PocketBase multipart upload
        const formData = new FormData();
        formData.append('title', title || `${price} TC Item`);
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
            alert('✅ Image uploaded directly to PocketBase!');
        } else if (pbError) {
            console.info('Saving locally as fallback:', pbError.message);
        }

        const productObj = { id: finalId, title, price, image_url: finalImageUrl };

        if (id) {
            const idx = this.products.findIndex(p => p.id === id);
            if (idx !== -1) {
                this.products[idx] = productObj;
            } else {
                this.products.unshift(productObj);
            }
        } else {
            this.products.unshift(productObj);
        }

        // Keep sorted by price
        this.products.sort((a, b) => a.price - b.price);

        localStorage.setItem('shoptak_minimal_prods_v5', JSON.stringify(this.products));
        this.currentImageBlob = null;
        this.renderGallery();
        this.renderAdminTable();
        this.switchTab('tab-list');
    }

    async deleteProduct(id) {
        if (!confirm('Remove this product?')) return;
        this.products = this.products.filter(p => p.id !== id);
        localStorage.setItem('shoptak_minimal_prods_v5', JSON.stringify(this.products));
        try {
            await window.shoptakPB.deleteRecord('shoptak_products', id);
        } catch {
            // Ignore PB
        }
        this.renderGallery();
        this.renderAdminTable();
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

        // Try load coin.stl
        if (typeof THREE.STLLoader !== 'undefined') {
            const loader = new THREE.STLLoader();
            loader.load('coin.stl', (geo) => {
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
