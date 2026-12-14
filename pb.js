/**
 * PocketBase REST + Realtime Client for ShopTak
 * Playful Product Catalogue & Reward Shop for Kids
 * 
 * Target Backend: https://db.zece.info
 * Assigned Prefix: shoptak_
 * Dedicated Service User: shoptak@zece.info
 * Password: shoptak_Zece2026!secret
 * Security: Least-Privilege API Rules locked to shoptak@zece.info
 */

const PB_CONFIG = {
    baseUrl: 'https://db.zece.info',
    authCollection: 'users',
    identity: 'shoptak@zece.info',
    password: 'shoptak_Zece2026!secret',
    tokenStorageKey: 'shoptak_pb_token',
    prefix: 'shoptak_',
    collections: {
        products: 'shoptak_products',
        categories: 'shoptak_categories',
        orders: 'shoptak_orders',
        settings: 'shoptak_settings'
    }
};

// Allow environment/runtime overrides
if (typeof window !== 'undefined' && window.SHOPTAK_CONFIG) {
    Object.assign(PB_CONFIG, window.SHOPTAK_CONFIG);
}

class PocketBaseClient {
    constructor(config = {}) {
        this.baseUrl = (config.baseUrl || PB_CONFIG.baseUrl).replace(/\/+$/, '');
        this.authCollection = config.authCollection || PB_CONFIG.authCollection;
        this.identity = config.identity || PB_CONFIG.identity;
        this.password = config.password || PB_CONFIG.password;
        this.storageKey = config.tokenStorageKey || PB_CONFIG.tokenStorageKey;

        this.token = null;
        this.authPromise = null;
        this.eventSource = null;
        this.clientId = null;
        this.subscriptions = new Map(); // topic -> callback
        this.activeTopics = new Set();
        this.onStatusChange = null;
        this.isOnline = false;

        this._loadCachedToken();
    }

    _loadCachedToken() {
        try {
            const raw = localStorage.getItem(this.storageKey) || sessionStorage.getItem(this.storageKey);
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
            const exp = payload.exp;
            if (!exp) return false;
            return (Date.now() / 1000) < (exp - 60);
        } catch {
            return false;
        }
    }

    _saveCachedToken(token) {
        this.token = token;
        try {
            localStorage.setItem(this.storageKey, JSON.stringify({ token, savedAt: Date.now() }));
        } catch {
            // Storage quota or restriction
        }
    }

    _clearCachedToken() {
        this.token = null;
        try {
            localStorage.removeItem(this.storageKey);
            sessionStorage.removeItem(this.storageKey);
        } catch {
            // Ignore
        }
    }

    async authenticate(force = false) {
        if (!force && this.token && this._isTokenFresh(this.token)) {
            this.isOnline = true;
            return this.token;
        }

        if (this.authPromise) {
            return this.authPromise;
        }

        this.authPromise = (async () => {
            try {
                const res = await fetch(`${this.baseUrl}/api/collections/${encodeURIComponent(this.authCollection)}/auth-with-password`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        identity: this.identity,
                        password: this.password
                    })
                });

                if (!res.ok) {
                    const text = await res.text();
                    throw new Error(`Authentication failed (${res.status}): ${text}`);
                }

                const data = await res.json();
                if (!data.token) {
                    throw new Error('Malformed auth response: token missing');
                }

                this._saveCachedToken(data.token);
                this.isOnline = true;
                if (this.onStatusChange) this.onStatusChange('authenticated');
                return data.token;
            } catch (err) {
                this.isOnline = false;
                if (this.onStatusChange) this.onStatusChange('auth_failed');
                throw err;
            } finally {
                this.authPromise = null;
            }
        })();

        return this.authPromise;
    }

    async request(path, options = {}, retryOnAuth = true) {
        let token = null;
        try {
            token = await this.authenticate(false);
        } catch (authErr) {
            console.warn('[ShopTak PB] Auth issue, proceeding with public or fallback:', authErr.message);
        }

        const headers = { ...(options.headers || {}) };
        if (token) {
            headers['Authorization'] = token;
        }
        if (!(options.body instanceof FormData) && !headers['Content-Type']) {
            headers['Content-Type'] = 'application/json';
        }

        const url = `${this.baseUrl}${path}`;
        let res;
        try {
            res = await fetch(url, { ...options, headers });
        } catch (netErr) {
            this.isOnline = false;
            if (this.onStatusChange) this.onStatusChange('offline');
            throw netErr;
        }

        if (res.status === 401 && retryOnAuth) {
            this._clearCachedToken();
            try {
                token = await this.authenticate(true);
                headers['Authorization'] = token;
                res = await fetch(url, { ...options, headers });
            } catch (retryErr) {
                throw retryErr;
            }
        }

        if (res.status === 204) return null;

        const text = await res.text();
        let data = null;
        if (text) {
            try {
                data = JSON.parse(text);
            } catch {
                data = { message: text };
            }
        }

        if (!res.ok) {
            const err = new Error(data?.message || `HTTP ${res.status}`);
            err.status = res.status;
            err.data = data;
            throw err;
        }

        return data;
    }

    async health() {
        try {
            const res = await fetch(`${this.baseUrl}/api/health`, { timeout: 4000 });
            return await res.json();
        } catch (e) {
            return { code: 503, message: 'Health check failed: ' + e.message };
        }
    }

    async listRecords(collection, { page = 1, perPage = 200, sort = '-created', filter = '' } = {}) {
        const params = new URLSearchParams({
            page: String(page),
            perPage: String(perPage)
        });
        if (sort) params.set('sort', sort);
        if (filter) params.set('filter', filter);

        return this.request(`/api/collections/${encodeURIComponent(collection)}/records?${params.toString()}`);
    }

    async getRecord(collection, id) {
        return this.request(`/api/collections/${encodeURIComponent(collection)}/records/${encodeURIComponent(id)}`);
    }

    async createRecord(collection, body) {
        const isFormData = body instanceof FormData;
        return this.request(`/api/collections/${encodeURIComponent(collection)}/records`, {
            method: 'POST',
            body: isFormData ? body : JSON.stringify(body)
        });
    }

    async updateRecord(collection, id, body) {
        const isFormData = body instanceof FormData;
        return this.request(`/api/collections/${encodeURIComponent(collection)}/records/${encodeURIComponent(id)}`, {
            method: 'PATCH',
            body: isFormData ? body : JSON.stringify(body)
        });
    }

    async deleteRecord(collection, id) {
        return this.request(`/api/collections/${encodeURIComponent(collection)}/records/${encodeURIComponent(id)}`, {
            method: 'DELETE'
        });
    }

    getFileUrl(collection, recordId, filename, thumb = '') {
        if (!recordId || !filename) return '';
        const base = `${this.baseUrl}/api/files/${encodeURIComponent(collection)}/${encodeURIComponent(recordId)}/${encodeURIComponent(filename)}`;
        return thumb ? `${base}?thumb=${encodeURIComponent(thumb)}` : base;
    }

    subscribe(topic, callback) {
        this.subscriptions.set(topic, callback);
        this.activeTopics.add(topic);
        if (this.eventSource && this.eventSource.readyState !== EventSource.CLOSED) {
            this._attachTopicListener(this.eventSource, topic, callback);
            if (this.clientId) {
                this._sendSubscriptions();
            }
            return;
        }
        this._ensureRealtimeConnected();
    }

    _attachTopicListener(es, topic, cb) {
        es.addEventListener(topic, (event) => {
            try {
                const payload = JSON.parse(event.data);
                cb(payload);
            } catch (e) {
                console.error('[ShopTak PB] Error processing SSE frame:', e);
            }
        });
    }

    unsubscribe(topic) {
        this.subscriptions.delete(topic);
        this.activeTopics.delete(topic);
        if (this.clientId && this.eventSource) {
            this._sendSubscriptions();
        }
    }

    _ensureRealtimeConnected() {
        if (this.eventSource && this.eventSource.readyState !== EventSource.CLOSED) {
            return;
        }

        try {
            const es = new EventSource(`${this.baseUrl}/api/realtime`);
            this.eventSource = es;

            es.addEventListener('PB_CONNECT', async (event) => {
                try {
                    const payload = JSON.parse(event.data);
                    this.clientId = payload.clientId;
                    await this._sendSubscriptions();
                    if (this.onStatusChange) this.onStatusChange('realtime_live');
                } catch (e) {
                    console.warn('[ShopTak PB] Realtime handshake error:', e);
                }
            });

            es.onerror = () => {
                if (this.onStatusChange) this.onStatusChange('realtime_reconnecting');
            };

            es.onopen = () => {
                if (this.onStatusChange) this.onStatusChange('realtime_connected');
            };

            for (const [topic, cb] of this.subscriptions.entries()) {
                this._attachTopicListener(es, topic, cb);
            }
        } catch (err) {
            console.warn('[ShopTak PB] Failed to initialize EventSource:', err);
        }
    }

    async _sendSubscriptions() {
        if (!this.clientId) return;
        const subs = Array.from(this.activeTopics);
        try {
            await this.request('/api/realtime', {
                method: 'POST',
                body: JSON.stringify({
                    clientId: this.clientId,
                    subscriptions: subs
                })
            }, false);
        } catch (e) {
            console.warn('[ShopTak PB] Error updating subscriptions:', e);
        }
    }

    closeRealtime() {
        if (this.eventSource) {
            this.eventSource.close();
            this.eventSource = null;
            this.clientId = null;
        }
    }
}

// Global instance for ShopTak
window.shoptakPB = new PocketBaseClient(PB_CONFIG);
window.SHOPTAK = {
    CONFIG: PB_CONFIG,
    COLLECTIONS: PB_CONFIG.collections
};
