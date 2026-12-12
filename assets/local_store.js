/*
 * DL-Forge LocalStorage Engine (Mode Website Statis / Tanpa PHP & SQLite)
 * Menyediakan multi-akun lokal, pengaturan jadwal, progress modul, drill, bank soal, & reset.
 */
window.DLLocalStore = (() => {
    const STORE_KEY = 'dlforge_static_store_v1';
    const DEFAULT_SETTINGS = {
        exam_date: '2026-12-14',
        daily_hours: '3',
        exam_scope: 'comprehensive',
        theme: 'dark',
    };

    function todayISO() {
        const d = new Date();
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    function nowTimestamp() {
        const d = new Date();
        const p = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
    }

    // Synchronous salted hash for local browser-side demo account separation (works over file:// and HTTP)
    function hashPassword(username, password) {
        const s = `dlforge::${String(username).toLowerCase()}::${String(password)}`;
        let h1 = 0x811c9dc5;
        let h2 = 0x9e3779b9;
        for (let i = 0; i < s.length; i++) {
            const c = s.charCodeAt(i);
            h1 ^= c;
            h1 = Math.imul(h1, 0x01000193);
            h2 ^= c + (i << 1);
            h2 = Math.imul(h2, 0x85ebca6b);
        }
        return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
    }

    function blankBucket(user) {
        return {
            user,
            passwordHash: '',
            settings: { ...DEFAULT_SETTINGS },
            progress: {},
            drills_done: {},
            concept_done: {},
        };
    }

    function guestUser() {
        return { id: 0, username: 'Tamu (Lokal)', is_guest: true, created_at: '' };
    }

    function loadStore() {
        try {
            const raw = localStorage.getItem(STORE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object' && parsed.users) {
                    if (!parsed.users['']) {
                        parsed.users[''] = blankBucket(guestUser());
                    }
                    return parsed;
                }
            }
        } catch {
            // fallback to fresh store
        }
        return {
            activeKey: '',
            nextId: 1,
            users: {
                '': blankBucket(guestUser()),
            },
        };
    }

    function saveStore(store) {
        localStorage.setItem(STORE_KEY, JSON.stringify(store));
    }

    function findUserKeyCI(store, username) {
        const target = String(username || '').trim().toLowerCase();
        if (!target) return null;
        return Object.keys(store.users).find(k => k !== '' && k.toLowerCase() === target) || null;
    }

    function currentBucket(store) {
        const key = (store.activeKey && store.users[store.activeKey]) ? store.activeKey : '';
        return { key, bucket: store.users[key] || store.users[''] };
    }

    function formatUserState(bucket) {
        return {
            user: { ...bucket.user },
            settings: { ...DEFAULT_SETTINGS, ...(bucket.settings || {}) },
            progress: JSON.parse(JSON.stringify(bucket.progress || {})),
            drills_done: { ...(bucket.drills_done || {}) },
            concept_done: { ...(bucket.concept_done || {}) },
            today: todayISO(),
        };
    }

    function buildBootstrap(seed) {
        const store = loadStore();
        const { bucket } = currentBucket(store);
        return {
            storageMode: 'local',
            seed,
            state: formatUserState(bucket),
        };
    }

    async function handle(action, body = {}) {
        const store = loadStore();
        const now = nowTimestamp();

        if (action === 'register_account') {
            const username = String(body.username ?? '').trim();
            const password = String(body.password ?? '');
            if (!/^[A-Za-z0-9_-]{3,24}$/.test(username)) {
                throw new Error('Username harus 3–24 karakter (huruf, angka, _ atau -).');
            }
            if (password.length < 4) {
                throw new Error('Password minimal 4 karakter.');
            }
            if (findUserKeyCI(store, username)) {
                throw new Error('Username sudah terdaftar di browser ini. Silakan klik Masuk atau pilih nama lain.');
            }
            const uid = store.nextId || 1;
            store.nextId = uid + 1;
            const newBucket = blankBucket({
                id: uid,
                username,
                is_guest: false,
                created_at: now,
            });
            newBucket.passwordHash = hashPassword(username, password);

            if (body.carry_guest && store.users['']) {
                const g = store.users[''];
                newBucket.settings = { ...DEFAULT_SETTINGS, ...(g.settings || {}) };
                newBucket.progress = JSON.parse(JSON.stringify(g.progress || {}));
                newBucket.drills_done = { ...(g.drills_done || {}) };
                newBucket.concept_done = { ...(g.concept_done || {}) };
                try {
                    const guestCw = localStorage.getItem('dlforge_cw_notes_Tamu (Lokal)') || localStorage.getItem('dlforge_cw_notes_guest');
                    if (guestCw) {
                        localStorage.setItem(`dlforge_cw_notes_${username}`, guestCw);
                    }
                } catch {
                    // ignore
                }
            }

            store.users[username] = newBucket;
            store.activeKey = username;
            saveStore(store);
            return formatUserState(newBucket);
        }

        if (action === 'login_account') {
            const username = String(body.username ?? '').trim();
            const password = String(body.password ?? '');
            const key = findUserKeyCI(store, username);
            if (!key) {
                throw new Error('Username atau password salah.');
            }
            const bucket = store.users[key];
            if (bucket.passwordHash !== hashPassword(bucket.user.username, password)) {
                throw new Error('Username atau password salah.');
            }
            store.activeKey = key;
            saveStore(store);
            return formatUserState(bucket);
        }

        if (action === 'logout_account') {
            store.activeKey = '';
            saveStore(store);
            return formatUserState(store.users['']);
        }

        const { bucket } = currentBucket(store);

        if (action === 'save_settings') {
            const allowed = ['exam_date', 'daily_hours', 'exam_scope', 'theme'];
            allowed.forEach(k => {
                if (body[k] !== undefined && body[k] !== null) {
                    bucket.settings[k] = String(body[k]);
                }
            });
            saveStore(store);
            return formatUserState(bucket);
        }

        if (action === 'save_progress') {
            const moduleId = String(body.module_id ?? '').trim();
            if (!moduleId) throw new Error('module_id wajib diisi');
            const existing = bucket.progress[moduleId] || {
                module_id: moduleId,
                status: 'not_started',
                stage_visited: 1,
                checkpoint_notes: '',
                drill_done: 0,
                updated_at: now,
            };
            const allowedStatus = ['not_started', 'in_progress', 'mastered', 'needs_review'];
            let status = existing.status;
            if (body.status === 'auto_open') {
                status = existing.status === 'not_started' ? 'in_progress' : existing.status;
            } else if (body.status && allowedStatus.includes(body.status)) {
                status = body.status;
            }
            const stageVisited = body.stage_visited !== undefined
                ? Math.max(Number(existing.stage_visited) || 1, Math.min(4, Math.max(1, Number(body.stage_visited) || 1)))
                : (Number(existing.stage_visited) || 1);
            const notes = Object.prototype.hasOwnProperty.call(body, 'checkpoint_notes')
                ? String(body.checkpoint_notes ?? '')
                : (existing.checkpoint_notes || '');
            const drillDone = body.drill_done ? 1 : (Number(existing.drill_done) || 0);

            bucket.progress[moduleId] = {
                module_id: moduleId,
                status,
                stage_visited: stageVisited,
                checkpoint_notes: notes,
                drill_done: drillDone,
                updated_at: now,
            };
            saveStore(store);
            return formatUserState(bucket);
        }

        if (action === 'mark_drill_done') {
            const drillId = String(body.drill_id ?? '').trim();
            const moduleId = String(body.module_id ?? '').trim();
            if (drillId) {
                bucket.drills_done[drillId] = bucket.drills_done[drillId] || now;
            }
            if (moduleId) {
                const ex = bucket.progress[moduleId] || {
                    module_id: moduleId,
                    status: 'not_started',
                    stage_visited: 1,
                    checkpoint_notes: '',
                    drill_done: 0,
                    updated_at: now,
                };
                bucket.progress[moduleId] = {
                    ...ex,
                    status: ex.status === 'not_started' ? 'in_progress' : ex.status,
                    drill_done: 1,
                    updated_at: now,
                };
            }
            saveStore(store);
            return formatUserState(bucket);
        }

        if (action === 'mark_concept_done') {
            const qId = String(body.question_id ?? '').trim();
            const isCorrect = body.is_correct ? 1 : 0;
            if (qId) {
                const prev = Number(bucket.concept_done[qId] || 0);
                bucket.concept_done[qId] = Math.max(prev, isCorrect);
            }
            saveStore(store);
            return formatUserState(bucket);
        }

        if (action === 'reset_material_progress') {
            bucket.progress = {};
            saveStore(store);
            return formatUserState(bucket);
        }

        if (action === 'reset_practice_progress') {
            bucket.drills_done = {};
            bucket.concept_done = {};
            Object.values(bucket.progress).forEach(p => { p.drill_done = 0; });
            saveStore(store);
            return formatUserState(bucket);
        }

        if (action === 'reset_module_progress') {
            const modId = String(body.module_id ?? '').trim();
            if (!modId) throw new Error('module_id wajib diisi');
            delete bucket.progress[modId];
            saveStore(store);
            return formatUserState(bucket);
        }

        if (action === 'reset_concept_package') {
            const qIds = Array.isArray(body.question_ids) ? body.question_ids : [];
            qIds.forEach(id => { delete bucket.concept_done[String(id)]; });
            saveStore(store);
            return formatUserState(bucket);
        }

        if (action === 'reset_drill_package') {
            const dIds = Array.isArray(body.drill_ids) ? body.drill_ids : [];
            const modIds = Array.isArray(body.module_ids) ? body.module_ids : [];
            dIds.forEach(id => { delete bucket.drills_done[String(id)]; });
            modIds.forEach(mid => {
                if (bucket.progress[mid]) bucket.progress[mid].drill_done = 0;
            });
            saveStore(store);
            return formatUserState(bucket);
        }

        throw new Error('Aksi tidak dikenal');
    }

    function exportBackupJson() {
        const store = loadStore();
        return JSON.stringify(store, null, 2);
    }

    function importBackupJson(jsonText) {
        const parsed = JSON.parse(String(jsonText || ''));
        if (!parsed || typeof parsed !== 'object' || !parsed.users || typeof parsed.users !== 'object') {
            throw new Error('Format file backup JSON tidak valid.');
        }
        if (!parsed.users['']) {
            parsed.users[''] = blankBucket(guestUser());
        }
        saveStore(parsed);
        const { bucket } = currentBucket(parsed);
        return formatUserState(bucket);
    }

    return {
        buildBootstrap,
        handle,
        exportBackupJson,
        importBackupJson,
    };
})();
