(() => {
    const boot = window.__DL_FORGE__;
    const seed = boot.seed;
    let state = boot.state;
    let currentView = 'dashboard';
    let activeModuleId = 'M00';
    let studyStage = '1'; // '1' | '2' | '3' | '4' | 'all'
    let activeVideoId = 'V_M00';
    let essayFilterMod = 'ALL';
    let essayFilterLvl = 'ALL';
    let conceptFilterMod = 'ALL';
    let conceptFilterType = 'ALL';
    let drillFilterMod = 'ALL';
    let activeCwId = 'CW4';
    let cwSeconds = 0;
    let cwTimerId = null;

    // Timer state for Simulator / Drill
    let timerInterval = null;
    let timerRemaining = 0;
    let timerTotal = 0;
    let simActivePacket = null;

    const $ = (sel, root = document) => root.querySelector(sel);
    const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

    function esc(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function mdLite(str) {
        const s = String(str ?? '');
        const mathStore = [];
        const masked = s.replace(/\$\$[\s\S]*?\$\$|\$[^$\n]+\$/g, (m) => {
            const id = mathStore.length;
            mathStore.push(esc(m));
            return `\u0001M${id}\u0002`;
        });
        const html = esc(masked)
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
            .replace(/\*([^*]+)\*/g, '<em>$1</em>')
            .replace(/`([^`]+)`/g, '<code>$1</code>');
        return html.replace(/\u0001M(\d+)\u0002/g, (_, i) => mathStore[Number(i)] ?? '');
    }

    function richHtml(str) {
        const s = String(str ?? '');
        const mathStore = [];
        const masked = s.replace(/\$\$[\s\S]*?\$\$|\$[^$\n]+\$/g, (m) => {
            const id = mathStore.length;
            mathStore.push(esc(m));
            return `\u0001M${id}\u0002`;
        });
        const html = masked
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
            .replace(/`([^`]+)`/g, '<code>$1</code>');
        return html.replace(/\u0001M(\d+)\u0002/g, (_, i) => mathStore[Number(i)] ?? '');
    }

    function isDiagonalMatrixStep(body, size) {
        if (!size || size < 2) return false;
        if (/\\text\{diag\}|matriks\s+diagonal/i.test(body)) return true;
        const bmatMatches = [...String(body || '').matchAll(/\\begin\{bmatrix\}([\s\S]*?)\\end\{bmatrix\}/g)];
        if (!bmatMatches.length) return false;
        const rawInner = bmatMatches[bmatMatches.length - 1][1];
        const rows = rawInner.split(/\\\\/).map(r => r.trim()).filter(Boolean);
        if (rows.length !== size) return false;
        for (let r = 0; r < size; r++) {
            const cols = rows[r].split('&').map(c => c.replace(/\\[ ,;!]|\\quad|\\qquad|[{}]/g, '').trim());
            if (cols.length !== size) return false;
            for (let c = 0; c < size; c++) {
                if (r !== c && !/^[+-]?0+(?:\.0+)?$/.test(cols[c])) {
                    return false;
                }
            }
        }
        return true;
    }

    function classifyDimSpec(d1, d2, d3, body = '') {
        const a = Number(d1);
        const b = Number(d2);
        const c = d3 !== undefined && d3 !== null && d3 !== '' ? Number(d3) : null;
        if (c !== null) {
            return { cls: 'dim-tensor', html: `[tensor ${a} &times; ${b} &times; ${c}]` };
        }
        if (a === 1 && b === 1) {
            return { cls: 'dim-scalar', html: '[skalar 1 &times; 1]' };
        }
        if (a === 1) {
            return { cls: 'dim-row', html: `[vektor baris 1 &times; ${b}]` };
        }
        if (b === 1) {
            return { cls: 'dim-col', html: `[vektor kolom ${a} &times; 1]` };
        }
        if (a === b && isDiagonalMatrixStep(body, a)) {
            return { cls: 'dim-diag', html: `[matriks diagonal ${a} &times; ${b}]` };
        }
        return { cls: 'dim-mat', html: `[matriks ${a} &times; ${b}]` };
    }

    function formatStepLine(raw, useRich = false) {
        const s = String(raw ?? '').trim();
        const fmt = useRich ? richHtml : mdLite;
        let body = s;
        let pill = null;

        let m = s.match(/^(.*?)(?:\s*(?:—|-)\s*|\s+)\$\[(\d+)\s*\\times\s*(\d+)(?:\s*\\times\s*(\d+))?\]\$\s*\.?$/);
        if (m) {
            body = m[1].trimEnd();
            pill = classifyDimSpec(m[2], m[3], m[4], body);
        } else if ((m = s.match(/^(.*?)(?:\s*(?:—|-)\s*|\s+)\[skalar([^\]]*)\]\s*\.?$/i))) {
            body = m[1].trimEnd();
            const extra = (m[2] || '').trim();
            pill = { cls: 'dim-scalar', html: extra ? `[skalar ${fmt(extra)}]` : '[skalar]' };
        } else if ((m = s.match(/^(.*?)\s*(?:—|-)?\s*\(ukuran\s+\$?(\d+)\s*\\times\s*(\d+)(?:\s*\\times\s*(\d+))?\$?\)\s*\.?$/i))) {
            body = m[1].trimEnd();
            pill = classifyDimSpec(m[2], m[3], m[4], body);
        } else if ((m = s.match(/^(.*?)\s*(?:—|-)?\s*\(dimensi:\s*([^)]+)\)\s*\.?$/i))) {
            body = m[1].trimEnd();
            pill = { cls: 'dim-rule', html: `[dimensi: ${fmt(m[2].trim())}]` };
        } else if ((m = s.match(/^(.*?)\s*(?:—|-)?\s*\((?:([^()]+),\s*)?skalar\)\s*\.?$/i))) {
            body = m[1].trimEnd();
            if (m[2] && m[2].trim()) body += ` (${m[2].trim()})`;
            pill = { cls: 'dim-scalar', html: '[skalar]' };
        }

        if (!pill) return fmt(s);
        return `${fmt(body)} <span class="dim-pill ${pill.cls}">${pill.html}</span>`;
    }

    function formatSolutionBlock(raw) {
        const lines = String(raw ?? '').split(/\r?\n/);
        return lines.map(line => {
            const trimmed = line.trim();
            if (!trimmed) return '';
            if (/^(\$\$|CEK:|Kesimpulan:|Backprop:|Forward:|Exposure|\*\*Total\*\*|-\s)/i.test(trimmed)) {
                return `<div class="sol-block-line">${mdLite(trimmed)}</div>`;
            }
            if (/^(\*\*Tahap|L\d+\b)/i.test(trimmed)) {
                return `<div class="step-line">${formatStepLine(trimmed, false)}</div>`;
            }
            return `<div class="sol-block-line">${formatStepLine(trimmed, false)}</div>`;
        }).join('');
    }

    function typesetMath(el) {
        if (typeof window.renderMathInElement === 'function' && el) {
            window.renderMathInElement(el, {
                delimiters: [
                    { left: '$$', right: '$$', display: true },
                    { left: '$', right: '$', display: false },
                ],
                throwOnError: false,
                ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code'],
            });
        }
    }

    const GLOSSARY = seed.glossary || {};
    const TERM_KEYS = Object.keys(GLOSSARY).sort((a, b) => b.length - a.length);
    const TERM_RE = TERM_KEYS.length
        ? new RegExp('(^|[^A-Za-z0-9_-])(' + TERM_KEYS.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?=$|[^A-Za-z0-9_-])', 'g')
        : null;

    function annotateAbbreviations(root) {
        if (!root || !TERM_RE) return;
        const skipSel = 'svg, .katex, .katex-display, .arch-card, code, pre, script, style, textarea, input, select, option, button, abbr, a, .dl-abbr-tooltip, .video-controls, .video-stage-wrap';
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
            acceptNode(node) {
                if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
                const parent = node.parentElement;
                if (!parent || parent.closest(skipSel)) return NodeFilter.FILTER_REJECT;
                TERM_RE.lastIndex = 0;
                return TERM_RE.test(node.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
            }
        });
        const nodes = [];
        let cur;
        while ((cur = walker.nextNode())) nodes.push(cur);

        nodes.forEach(textNode => {
            const txt = textNode.nodeValue;
            TERM_RE.lastIndex = 0;
            const frag = document.createDocumentFragment();
            let lastIdx = 0;
            let m;
            while ((m = TERM_RE.exec(txt)) !== null) {
                const prefix = m[1];
                const term = m[2];
                const matchStart = m.index;
                if (matchStart > lastIdx) {
                    frag.appendChild(document.createTextNode(txt.slice(lastIdx, matchStart)));
                }
                if (prefix) {
                    frag.appendChild(document.createTextNode(prefix));
                }
                const abbr = document.createElement('abbr');
                abbr.className = 'dl-abbr';
                abbr.dataset.term = term;
                abbr.tabIndex = 0;
                abbr.textContent = term;
                frag.appendChild(abbr);
                lastIdx = matchStart + prefix.length + term.length;
            }
            if (lastIdx < txt.length) {
                frag.appendChild(document.createTextNode(txt.slice(lastIdx)));
            }
            if (textNode.parentNode) {
                textNode.parentNode.replaceChild(frag, textNode);
            }
        });
    }

    function decorateUI(el) {
        typesetMath(el);
        annotateAbbreviations(el);
    }

    function ensureTooltipEl() {
        let el = $('#dl-abbr-tooltip');
        if (!el) {
            el = document.createElement('div');
            el.id = 'dl-abbr-tooltip';
            el.className = 'dl-abbr-tooltip hidden';
            el.setAttribute('role', 'tooltip');
            document.body.appendChild(el);
        }
        return el;
    }

    function showAbbrTooltip(target) {
        const term = target?.dataset?.term;
        const entry = term ? GLOSSARY[term] : null;
        if (!entry) return;
        const tip = ensureTooltipEl();
        tip.innerHTML = `<div class="tip-head">${esc(term)} &mdash; ${esc(entry.full)}</div><div>${esc(entry.desc)}</div>`;
        tip.classList.remove('hidden');

        const rect = target.getBoundingClientRect();
        const tw = tip.offsetWidth || 300;
        const th = tip.offsetHeight || 70;
        let left = rect.left + rect.width / 2 - tw / 2;
        left = Math.max(12, Math.min(window.innerWidth - tw - 12, left));
        let top = rect.top - th - 10;
        if (top < 12) top = rect.bottom + 10;
        tip.style.left = `${Math.round(left)}px`;
        tip.style.top = `${Math.round(top)}px`;
    }

    function hideAbbrTooltip() {
        const tip = $('#dl-abbr-tooltip');
        if (tip) tip.classList.add('hidden');
    }

    function showToast(msg) {
        const el = $('#toast');
        el.textContent = msg;
        el.classList.remove('hidden');
        clearTimeout(el._t);
        el._t = setTimeout(() => el.classList.add('hidden'), 2600);
    }

    async function confirmAndResetProgress(type) {
        const isMaterial = type === 'material';
        const promptMsg = isMaterial
            ? 'Yakin ingin mereset semua progress materi modul (status belajar, tahap dikunjungi, dan catatan checkpoint)?'
            : 'Yakin ingin mereset semua progress latihan (status selesai Drill Hitung Cepat & skor Bank Soal PG/Konsep)?';
        if (!window.confirm(promptMsg)) return;
        const action = isMaterial ? 'reset_material_progress' : 'reset_practice_progress';
        try {
            await apiPost(action, {});
            if (!isMaterial && simActivePacket && simActivePacket.mode === 'drill') {
                simActivePacket.revealed = false;
            }
            const modal = $('#account-modal');
            if (modal && !modal.classList.contains('hidden')) renderAccountModal();
            render();
            showToast(isMaterial ? 'Progress materi modul berhasil direset.' : 'Progress latihan berhasil direset.');
        } catch (err) {
            showToast(err.message || 'Gagal mereset progress.');
        }
    }

    function bindResetButtons(root) {
        if (!root) return;
        $$('[data-reset-material]', root).forEach(btn => {
            btn.addEventListener('click', () => confirmAndResetProgress('material'));
        });
        $$('[data-reset-practice]', root).forEach(btn => {
            btn.addEventListener('click', () => confirmAndResetProgress('practice'));
        });
        $$('[data-reset-mod-progress]', root).forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const mid = btn.dataset.resetModProgress;
                const mod = seed.modules.find(m => m.id === mid);
                const label = mod ? `${mod.code} (${mod.title})` : mid;
                if (!window.confirm(`Reset progress materi untuk modul ${label}?`)) return;
                try {
                    await apiPost('reset_module_progress', { module_id: mid });
                    if (currentView === 'study' && activeModuleId === mid) studyStage = '1';
                    const modal = $('#account-modal');
                    if (modal && !modal.classList.contains('hidden')) renderAccountModal();
                    render();
                    showToast(`Progress modul ${mod?.code || mid} berhasil direset.`);
                } catch (err) {
                    showToast(err.message || 'Gagal mereset progress modul.');
                }
            });
        });
    }

    async function apiPost(action, payload) {
        if ((boot.storageMode === 'local' || !window.location.protocol.startsWith('http')) && window.DLLocalStore) {
            const data = await window.DLLocalStore.handle(action, payload);
            state = data;
            updateHeaderChips();
            return data;
        }
        const res = await fetch(`api.php?action=${encodeURIComponent(action)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!json.ok) {
            throw new Error(json.error || 'Terjadi kesalahan API');
        }
        state = json.data;
        updateHeaderChips();
        return json.data;
    }

    function daysUntilExam() {
        const today = new Date(state.today + 'T00:00:00');
        const exam = new Date((state.settings.exam_date || state.today) + 'T00:00:00');
        return Math.ceil((exam - today) / 86400000);
    }

    function updateHeaderChips() {
        const d = daysUntilExam();
        const chip = $('#countdown-chip');
        chip.textContent = d >= 0 ? `H-${d} UAS` : `H+${Math.abs(d)} UAS`;

        const mastered = seed.modules.filter(m => (state.progress[m.id]?.status === 'mastered')).length;
        $('#mastery-chip').textContent = `${mastered}/${seed.modules.length} Modul`;

        const uname = state.user?.username || 'Tamu (Lokal)';
        const sPill = $('#sidebar-user-pill');
        if (sPill) sPill.textContent = `Akun: ${uname}`;
        const tBtn = $('#topbar-account-btn');
        if (tBtn) tBtn.textContent = `Akun: ${uname}`;
    }

    function autoSaveProgress(payload) {
        apiPost('save_progress', payload).then(() => {
            const stEl = $('#autosave-indicator');
            if (stEl) stEl.textContent = 'Tersimpan otomatis';
        }).catch(() => {});
    }

    function autoSaveDrillDone(drillId, moduleId) {
        apiPost('mark_drill_done', { drill_id: drillId, module_id: moduleId }).then(() => {
            if (currentView === 'simulator') render();
        }).catch(() => {});
    }

    function updateConceptScoreUI() {
        const list = seed.concept_questions || [];
        const doneMap = state.concept_done || {};
        const el = $('#concept-score-el');
        if (el) {
            const cnt = Object.values(doneMap).filter(v => Number(v) === 1).length;
            el.textContent = `${cnt}/${list.length}`;
        }
        const pkgEl = $('#concept-pkg-score-el');
        if (pkgEl) {
            const filtered = list.filter(c => (conceptFilterMod === 'ALL' || c.module_id === conceptFilterMod) && (conceptFilterType === 'ALL' || c.type === conceptFilterType));
            const pkgCnt = filtered.filter(c => Number(doneMap[c.id]) === 1).length;
            pkgEl.textContent = `${pkgCnt}/${filtered.length}`;
        }
    }

    function autoSaveConceptDone(questionId, isCorrect) {
        apiPost('mark_concept_done', { question_id: questionId, is_correct: isCorrect ? 1 : 0 }).then(() => {
            updateConceptScoreUI();
        }).catch(() => {});
    }

    function renderAccountModal() {
        const body = $('#account-modal-body');
        if (!body) return;
        const u = state.user || { username: 'Tamu (Lokal)', is_guest: true };
        const resetSection = `
            <div class="card mt-12" style="padding:12px;">
                <strong style="font-size:13px;">Reset Progress Akun Saat Ini</strong>
                <div class="muted" style="font-size:12px;margin-top:4px;">Materi (${Object.keys(state.progress || {}).length} modul) dan Latihan (${Object.keys(state.drills_done || {}).length} drill, ${Object.keys(state.concept_done || {}).length} konsep) dapat direset terpisah.</div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
                    <button type="button" class="btn btn-danger btn-sm" data-reset-material style="flex:1;min-width:140px;">Reset Progress Materi</button>
                    <button type="button" class="btn btn-danger btn-sm" data-reset-practice style="flex:1;min-width:140px;">Reset Progress Latihan</button>
                </div>
            </div>`;
        const isLocalStatic = (boot.storageMode === 'local' && window.DLLocalStore);
        const backupSection = isLocalStatic ? `
            <div class="card mt-12" style="padding:12px;">
                <strong style="font-size:13px;">Mode Website Statis (<code>localStorage</code>)</strong>
                <div class="muted" style="font-size:12px;margin-top:4px;">Akun &amp; seluruh progress tersimpan otomatis di browser ini. Gunakan backup JSON bila ingin memindahkan progress ke perangkat lain.</div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
                    <button type="button" class="btn btn-sm" id="acc-export-json-btn" style="flex:1;min-width:140px;">Ekspor Backup JSON</button>
                    <label class="btn btn-sm" style="flex:1;min-width:140px;text-align:center;cursor:pointer;margin:0;color:var(--text);">Impor Backup JSON
                        <input type="file" id="acc-import-json-input" accept="application/json,.json" style="display:none;">
                    </label>
                </div>
            </div>` : '';
        if (!u.is_guest) {
            body.innerHTML = `
            <div class="cek-box">
                <strong>Sedang masuk sebagai:</strong> <code>${esc(u.username)}</code>
                <div class="muted mt-12" style="font-size:12.5px;">Progress modul (${Object.keys(state.progress || {}).length} modul dibuka) &amp; drill selesai (${Object.keys(state.drills_done || {}).length}/${seed.drills.length}) otomatis tersimpan ke akun ini${isLocalStatic ? ' (di localStorage browser)' : ''}.</div>
            </div>
            ${resetSection}
            ${backupSection}
            <button class="btn btn-danger mt-12" id="acc-logout-btn" style="width:100%;">Keluar dari Akun (${esc(u.username)})</button>`;
        } else {
            body.innerHTML = `
            <div class="cek-box">
                Status saat ini: <strong>Tamu (Lokal)</strong>. Buat atau masuk akun agar progress tersimpan terpisah berdasarkan username &amp; password${isLocalStatic ? ' di <code>localStorage</code> browser ini' : ''}.
            </div>
            ${resetSection}
            ${backupSection}
            <div class="tab-bar mt-12">
                <button class="tab-pill active" id="acc-tab-login">Masuk Akun</button>
                <button class="tab-pill" id="acc-tab-reg">Buat Akun Baru</button>
            </div>
            <form id="acc-login-form" class="mt-12">
                <label>Username</label>
                <input type="text" name="username" required minlength="3" maxlength="24" placeholder="misal: budi_pml">
                <label class="mt-12">Password</label>
                <input type="password" name="password" required minlength="4" placeholder="minimal 4 karakter">
                <div id="acc-login-err" class="muted mt-12" style="color:var(--red);font-size:12.5px;"></div>
                <button type="submit" class="btn btn-primary mt-12" style="width:100%;">Masuk &amp; Muat Progress</button>
            </form>
            <form id="acc-reg-form" class="mt-12 hidden">
                <label>Pilih Username (huruf/angka/_/-)</label>
                <input type="text" name="username" required minlength="3" maxlength="24" placeholder="misal: budi_pml">
                <label class="mt-12">Buat Password</label>
                <input type="password" name="password" required minlength="4" placeholder="minimal 4 karakter">
                <label class="mt-12" style="display:flex;align-items:center;gap:8px;cursor:pointer;">
                    <input type="checkbox" name="carry_guest" value="1" checked style="width:auto;">
                    <span>Salin progress tamu saat ini ke akun baru</span>
                </label>
                <div id="acc-reg-err" class="muted mt-12" style="color:var(--red);font-size:12.5px;"></div>
                <button type="submit" class="btn btn-success mt-12" style="width:100%;">Daftar &amp; Aktifkan Auto-Save</button>
            </form>`;
        }

        const lg = $('#acc-logout-btn');
        bindResetButtons(body);
        const expBtn = $('#acc-export-json-btn');
        if (expBtn && isLocalStatic) {
            expBtn.addEventListener('click', () => {
                const blob = new Blob([window.DLLocalStore.exportBackupJson()], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `dl-forge-backup-${state.today || 'local'}.json`;
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 500);
                showToast('Backup JSON progress berhasil diunduh.');
            });
        }
        const impInput = $('#acc-import-json-input');
        if (impInput && isLocalStatic) {
            impInput.addEventListener('change', async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                    const txt = await file.text();
                    state = window.DLLocalStore.importBackupJson(txt);
                    document.documentElement.setAttribute('data-theme', state.settings?.theme === 'light' ? 'light' : 'dark');
                    updateHeaderChips();
                    renderAccountModal();
                    render();
                    showToast('Backup JSON berhasil diimpor!');
                } catch (err) {
                    showToast(err.message || 'Gagal mengimpor file JSON.');
                }
            });
        }
        if (lg) {
            lg.addEventListener('click', async () => {
                await apiPost('logout_account', {});
                showToast('Berhasil keluar ke mode Tamu.');
                renderAccountModal();
                render();
            });
        }
        const tLog = $('#acc-tab-login'), tReg = $('#acc-tab-reg');
        const fLog = $('#acc-login-form'), fReg = $('#acc-reg-form');
        if (tLog && tReg && fLog && fReg) {
            tLog.addEventListener('click', () => {
                tLog.classList.add('active'); tReg.classList.remove('active');
                fLog.classList.remove('hidden'); fReg.classList.add('hidden');
            });
            tReg.addEventListener('click', () => {
                tReg.classList.add('active'); tLog.classList.remove('active');
                fReg.classList.remove('hidden'); fLog.classList.add('hidden');
            });
            fLog.addEventListener('submit', async (e) => {
                e.preventDefault();
                const fd = Object.fromEntries(new FormData(fLog).entries());
                try {
                    await apiPost('login_account', fd);
                    showToast(`Selamat datang kembali, ${state.user.username}!`);
                    $('#account-modal').classList.add('hidden');
                    render();
                } catch (err) {
                    $('#acc-login-err').textContent = err.message;
                }
            });
            fReg.addEventListener('submit', async (e) => {
                e.preventDefault();
                const fd = Object.fromEntries(new FormData(fReg).entries());
                fd.carry_guest = Boolean(fReg.querySelector('[name="carry_guest"]')?.checked);
                try {
                    await apiPost('register_account', fd);
                    showToast(`Akun ${state.user.username} siap! Semua progress otomatis tersimpan.`);
                    $('#account-modal').classList.add('hidden');
                    render();
                } catch (err) {
                    $('#acc-reg-err').textContent = err.message;
                }
            });
        }
    }

    function openAccountModal() {
        renderAccountModal();
        $('#account-modal').classList.remove('hidden');
    }

    function weightBadge(w) {
        if (w === 'Tinggi') return '<span class="badge badge-high">Bobot Tinggi</span>';
        if (w === 'Sedang') return '<span class="badge badge-med">Bobot Sedang</span>';
        if (w === 'Rendah') return '<span class="badge badge-low">Bobot Rendah</span>';
        return `<span class="badge badge-info">${esc(w)}</span>`;
    }

    function statusLabel(st) {
        const map = {
            not_started: 'Belum Mulai',
            in_progress: 'Sedang Belajar',
            mastered: 'Dikuasai',
            needs_review: 'Perlu Ulang',
        };
        return map[st] || 'Belum Mulai';
    }

    function buildDailyPlan() {
        const daysLeft = Math.max(1, daysUntilExam());
        const hrs = Math.max(1, parseFloat(state.settings.daily_hours || '3'));
        const scope = state.settings.exam_scope || 'comprehensive';
        const simDays = Math.max(1, Math.round(daysLeft * 0.2));
        const studyDays = Math.max(1, daysLeft - simDays);

        const mods = scope === 'post_uts'
            ? seed.modules.filter(m => ['M05', 'M07', 'M08', 'M09', 'M10_EXTRA'].includes(m.id))
            : seed.modules;

        const plan = [];
        const perDay = Math.ceil(mods.length / studyDays);
        for (let d = 0; d < studyDays; d++) {
            const slice = mods.slice(d * perDay, (d + 1) * perDay);
            if (slice.length > 0) {
                plan.push({
                    day: `Hari ${d + 1}`,
                    focus: slice.map(m => `${m.code} (${m.title.split(':')[0]})`).join(' + '),
                    task: `${hrs} jam — Pahami rumus kunci, tulis ulang contoh L1..Ln di kertas, kerjakan Drill 10m.`,
                });
            }
        }
        for (let s = 0; s < simDays; s++) {
            const hLabel = (daysLeft - studyDays - s) <= 1 ? 'H-1' : `Hari ${studyDays + s + 1}`;
            plan.push({
                day: `${hLabel} (Simulasi & Review 20%)`,
                focus: 'Tulis ulang Cheat Sheet dari ingatan + Simulasi Paket Ujian & Drill 10 Menit',
                task: `${hrs} jam — Fokus kecepatan tulis tangan & pengecekan dimensi L1..Ln.`,
            });
        }
        return plan;
    }

    const VIEW_META = {
        dashboard: ['Dashboard & Rencana Belajar (T1)', 'Peta prasyarat, jadwal harian otomatis, & ringkasan progress tersimpan otomatis'],
        study: ['Modul Belajar Lengkap M00–M09 & Suplemen UI (T2)', '5 tahap bertingkat: Pengantar SMA, Rumus Kunci, Contoh Hitung, Soal & Simulasi Interaktif'],
        questions: [`Bank Soal Esai (${seed.questions.length} Soal)`, 'Soal hitungan, penurunan rumus & analisis tulis tangan dengan 3 tingkat Hint Sokratik'],
        concepts: [`Bank Soal PG & Penguatan Konsep (${(seed.concept_questions || []).length} Soal)`, '10 soal per modul: 3 Passage PG + 3 Cloze Text + 4 Matrix Benar/Salah (Auto-Save)'],
        simulator: ['Drill 10 Menit & Simulasi Ujian Tulis (T3 & T6)', `${seed.drills.length} Drill hitungan manual tanpa kalkulator & generator paket simulasi berbatas waktu`],
        cheatsheet: ['Cheat Sheet 1 Halaman & Tabel Bantu (T5)', 'Siap cetak 1 halaman + Mode Tes Ingatan H-3/H-1'],
        audit: ['Audit 44 Bahan Kuliah & Notasi Dosen (T0)', 'Inventaris D:/UI/PML/UAS PML/bahan scele, celah silabus [EKSTRA], & tabel padanan'],
        sandbox: ['Cek Dimensi, Parameter & KV-Cache', 'Verifikator cepat hitungan manual (Linear/MLP, Conv2D/RF, LSTM, Transformer & KV-Cache)'],
        videos: ['Video Penjelasan & Referensi Embed', 'Multi-video animasi SVG + KaTeX per modul serta video YouTube referensi terverifikasi'],
        courseworks: ['Latihan Kelas (CW #1 – CW #4)', 'Mode Kertas & Pulpen — Tanpa Kalkulator, Tanpa Cheatsheet, Hitung Manual Detail'],
        activations: ['Fungsi Aktivasi, Turunan & Pemodelan', 'Grafik interaktif f(z) vs f\'(z), tabel hafalan ujian, & 3 contoh pemodelan langkah demi langkah'],
    };

    function setView(view) {
        currentView = view;
        $$('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.view === view));
        const meta = VIEW_META[view] || ['DL-Forge', ''];
        $('#page-title').textContent = meta[0];
        $('#page-subtitle').textContent = meta[1];
        $('#sidebar').classList.remove('open');
        render();
    }

    function render() {
        window.DLModuleSimulators?.cleanup?.();
        window.DLActivationsLab?.cleanup?.();
        window.DLArchDiagrams?.destroyCharts?.();
        const root = $('#view-root');
        if (window.DLVideoAudio) window.DLVideoAudio.stopSession();
        if (currentView !== 'courseworks' && cwTimerId) {
            clearInterval(cwTimerId);
            cwTimerId = null;
        }
        if (currentView === 'dashboard') root.innerHTML = renderDashboard();
        else if (currentView === 'study') root.innerHTML = renderStudy();
        else if (currentView === 'questions') root.innerHTML = renderQuestions();
        else if (currentView === 'concepts') root.innerHTML = renderConcepts();
        else if (currentView === 'simulator') root.innerHTML = renderSimulator();
        else if (currentView === 'cheatsheet') root.innerHTML = renderCheatsheet();
        else if (currentView === 'audit') root.innerHTML = renderAudit();
        else if (currentView === 'sandbox') root.innerHTML = renderSandbox();
        else if (currentView === 'videos') root.innerHTML = '<div id="video-studio-root"></div>';
        else if (currentView === 'courseworks') root.innerHTML = renderCourseworks();
        else if (currentView === 'activations') root.innerHTML = '<div id="activations-lab-root"></div>';
        bindDynamicEvents();
        if (currentView === 'videos' && window.DLVideoStudio) {
            window.DLVideoStudio.mount($('#video-studio-root'), activeVideoId);
        }
        if (currentView === 'activations' && window.DLActivationsLab) {
            window.DLActivationsLab.mount($('#activations-lab-root'));
        }
        decorateUI(root);
        hideAbbrTooltip();
    }

    function renderPrereqMap() {
        const nodes = [
            { id: 'M00', code: 'M00', label: 'Fondasi Math & GD', sub: 'Aljabar, MLE, CE, GD', from: 'Mulai di sini', x: 20, y: 158, tier: 1 },
            { id: 'M01', code: 'M01', label: 'MLP & Backprop', sub: 'Forward, Delta, Init', from: 'Dari M00', x: 235, y: 52, tier: 2 },
            { id: 'M06', code: 'M06', label: 'VAE / GAN / DDPM', sub: 'ELBO, Minimax, Noise', from: 'Dari M00', x: 235, y: 162, tier: 2 },
            { id: 'M09', code: 'M09', label: 'Evaluasi & Debug', sub: 'F1, PPL, VRAM 16B', from: 'Dari M00', x: 235, y: 272, tier: 2 },
            { id: 'M02', code: 'M02', label: 'Training & Norm', sub: 'AdamW, LN, Dropout', from: 'Dari M01', x: 455, y: 20, tier: 3 },
            { id: 'M03', code: 'M03', label: 'CNN & Receptive Field', sub: 'Conv2D, ResNet, RF', from: 'Dari M01', x: 455, y: 112, tier: 3 },
            { id: 'M04', code: 'M04', label: 'RNN, LSTM & CTC', sub: 'BPTT, 3 Gate, Seq2Seq', from: 'Dari M01', x: 455, y: 204, tier: 3 },
            { id: 'M10_EXTRA', code: 'PML+', label: 'RL & Speech DL', sub: 'Markov, TD, ASR/TTS', from: 'Dari M04 + M05', x: 455, y: 296, tier: 3 },
            { id: 'M05', code: 'M05', label: 'Transformer', sub: 'MHA, RoPE, KV-Cache', from: 'Dari M02 + M04', x: 675, y: 52, tier: 4 },
            { id: 'M07', code: 'M07', label: 'LLM, LoRA & DPO', sub: 'Chinchilla, MoE, PEFT', from: 'Dari M05', x: 675, y: 162, tier: 4 },
            { id: 'M08', code: 'M08', label: 'Frontier & Mamba', sub: 'SSM O(1), ViT, PRM', from: 'Dari M05', x: 675, y: 272, tier: 4 },
        ];
        const byId = Object.fromEntries(nodes.map(n => [n.id, n]));
        const nw = 166, nh = 70;
        const edges = [
            ['M00', 'M01'], ['M00', 'M06'], ['M00', 'M09'],
            ['M01', 'M02'], ['M01', 'M03'], ['M01', 'M04'],
            ['M02', 'M05'], ['M04', 'M05'],
            ['M04', 'M10_EXTRA'], ['M05', 'M10_EXTRA'],
            ['M05', 'M07'], ['M05', 'M08'],
        ];

        const stInfo = (id) => {
            const st = state.progress[id]?.status || 'not_started';
            if (st === 'mastered') return { cls: 'st-mastered', stroke: '#3fb950', fill: 'rgba(63,185,80,0.16)', tag: 'Dikuasai', col: '#3fb950' };
            if (st === 'in_progress') return { cls: 'st-active', stroke: '#58a6ff', fill: 'rgba(88,166,255,0.14)', tag: 'Belajar', col: '#58a6ff' };
            if (st === 'needs_review') return { cls: 'st-review', stroke: '#d29922', fill: 'rgba(210,153,34,0.16)', tag: 'Ulang', col: '#d29922' };
            return { cls: '', stroke: '#475569', fill: 'rgba(30,41,59,0.72)', tag: 'Belum', col: '#94a3b8' };
        };

        const edgeSvg = edges.map(([aId, bId]) => {
            const a = byId[aId], b = byId[bId];
            if (a.x === b.x) {
                const x = a.x + nw / 2, y1 = a.y + nh, y2 = b.y - 2;
                return `<path d="M ${x} ${y1} L ${x} ${y2}" fill="none" stroke="#64748b" stroke-width="2" marker-end="url(#prereq-arr)"/>`;
            }
            if (b.x < a.x) {
                // M05 (675,52) -> M10_EXTRA (455,296) gentle arc downward-left
                const x1 = a.x + 12, y1 = a.y + nh, x2 = b.x + nw, y2 = b.y + nh / 2;
                return `<path d="M ${x1} ${y1} C ${x1 - 40} ${y2}, ${x2 + 40} ${y2}, ${x2 + 2} ${y2}" fill="none" stroke="#64748b" stroke-width="1.8" stroke-dasharray="5 4" marker-end="url(#prereq-arr)"/>`;
            }
            const x1 = a.x + nw, y1 = a.y + nh / 2;
            const x2 = b.x - 2, y2 = b.y + nh / 2;
            const mx = (x1 + x2) / 2;
            return `<path d="M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}" fill="none" stroke="#64748b" stroke-width="2" marker-end="url(#prereq-arr)"/>`;
        }).join('');

        const nodeSvg = nodes.map(n => {
            const si = stInfo(n.id);
            return `
            <g class="map-node" data-open-mod="${esc(n.id)}" role="button" tabindex="0">
                <rect class="node-box" x="${n.x}" y="${n.y}" width="${nw}" height="${nh}" rx="10" fill="${si.fill}" stroke="${si.stroke}" stroke-width="2"/>
                <rect x="${n.x + 9}" y="${n.y + 8}" width="46" height="17" rx="5" fill="rgba(88,166,255,0.20)"/>
                <text x="${n.x + 32}" y="${n.y + 20}" fill="#7dd3fc" font-size="10.5" font-weight="800" text-anchor="middle">${esc(n.code)}</text>
                <text x="${n.x + nw - 10}" y="${n.y + 20}" fill="${si.col}" font-size="10" font-weight="700" text-anchor="end">${si.tag}</text>
                <text x="${n.x + 10}" y="${n.y + 41}" fill="currentColor" font-size="12" font-weight="700">${esc(n.label)}</text>
                <text x="${n.x + 10}" y="${n.y + 58}" fill="#94a3b8" font-size="10">${esc(n.sub)}</text>
            </g>`;
        }).join('');

        const tiers = [
            { title: 'Tahap 1 · Fondasi Wajib', items: nodes.filter(n => n.tier === 1) },
            { title: 'Tahap 2 · Lapisan Dasar & Evaluasi', items: nodes.filter(n => n.tier === 2) },
            { title: 'Tahap 3 · Arsitektur Spesialis', items: nodes.filter(n => n.tier === 3) },
            { title: 'Tahap 4 · Transformer, LLM & Frontier', items: nodes.filter(n => n.tier === 4) },
        ];

        return `
        <div class="card mt-16">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
                <div>
                    <h3 style="margin:0;">Peta Alur Prasyarat Modul (Klik Modul untuk Mulai Belajar)</h3>
                    <div class="muted" style="font-size:12.5px;margin-top:2px;">Ikuti arah panah dari kiri ke kanan agar konsep beruntun tanpa lompat dasar.</div>
                </div>
                <div class="prereq-legend">
                    <span><span class="prereq-dot" style="background:#3fb950;"></span>Dikuasai</span>
                    <span><span class="prereq-dot" style="background:#58a6ff;"></span>Sedang Belajar</span>
                    <span><span class="prereq-dot" style="background:#d29922;"></span>Perlu Ulang</span>
                    <span><span class="prereq-dot" style="background:#475569;"></span>Belum Mulai</span>
                </div>
            </div>

            <div class="prereq-svg-desktop">
                <svg viewBox="0 0 860 385" aria-label="Diagram Alur Prasyarat Modul M00 sampai M10">
                    <defs>
                        <marker id="prereq-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                            <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b"/>
                        </marker>
                    </defs>
                    <text x="103" y="14" fill="#94a3b8" font-size="11" font-weight="700" text-anchor="middle">1. FONDASI</text>
                    <text x="318" y="14" fill="#94a3b8" font-size="11" font-weight="700" text-anchor="middle">2. JARINGAN DASAR</text>
                    <text x="538" y="14" fill="#94a3b8" font-size="11" font-weight="700" text-anchor="middle">3. SPESIALIS</text>
                    <text x="758" y="14" fill="#94a3b8" font-size="11" font-weight="700" text-anchor="middle">4. TRANSFORMER &amp; LLM</text>
                    ${edgeSvg}
                    ${nodeSvg}
                </svg>
            </div>

            <div class="prereq-mobile-tiers">
                ${tiers.map((t, idx) => `
                <div class="prereq-tier-box">
                    <div class="prereq-tier-title">${t.title}</div>
                    <div class="prereq-tier-grid">
                        ${t.items.map(n => {
                            const si = stInfo(n.id);
                            return `
                            <button type="button" class="prereq-mnode ${si.cls}" data-open-mod="${esc(n.id)}">
                                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
                                    <strong style="font-size:12px;">${esc(n.code)}</strong>
                                    <span style="font-size:10.5px;color:${si.col};font-weight:700;">${si.tag}</span>
                                </div>
                                <div style="font-weight:700;font-size:12.5px;margin-top:3px;">${esc(n.label)}</div>
                                <div class="muted" style="font-size:11px;margin-top:2px;">${esc(n.from)}</div>
                            </button>`;
                        }).join('')}
                    </div>
                </div>
                ${idx < tiers.length - 1 ? '<div class="prereq-arrow-down">&darr;</div>' : ''}`).join('')}
            </div>
        </div>`;
    }

    function renderDashboard() {
        const masteredCount = seed.modules.filter(m => state.progress[m.id]?.status === 'mastered').length;
        const drillsDoneCount = Object.keys(state.drills_done || {}).length;
        const pct = Math.round((masteredCount / seed.modules.length) * 100);
        const openedCount = seed.modules.filter(m => state.progress[m.id] && state.progress[m.id].status !== 'not_started').length;
        const plan = buildDailyPlan();
        const u = state.user || { username: 'Tamu (Lokal)', is_guest: true };

        return `
        <div class="grid-4">
            <div class="card">
                <div class="stat-value">${masteredCount}/${seed.modules.length}</div>
                <div class="stat-label">Modul Dikuasai (${pct}%)</div>
                <div class="progress-bar-wrap mt-12"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
            </div>
            <div class="card">
                <div class="stat-value">${openedCount}/${seed.modules.length}</div>
                <div class="stat-label">Modul Sudah Dipelajari</div>
            </div>
            <div class="card">
                <div class="stat-value" style="color:var(--green)">${drillsDoneCount}/${seed.drills.length}</div>
                <div class="stat-label">Drill Hitung Cepat Selesai</div>
            </div>
            <div class="card" style="cursor:pointer;" id="dash-account-card">
                <div class="stat-value" style="font-size:20px;color:var(--accent);">${esc(u.username)}</div>
                <div class="stat-label">${u.is_guest ? 'Klik untuk Buat / Masuk Akun Progress' : 'Auto-Save Aktif ke Akun Anda'}</div>
            </div>
        </div>

        <div class="grid-2 mt-16">
            <div class="card">
                <h3>Konfigurasi Target Ujian</h3>
                <form id="settings-form" class="mt-12">
                    <div class="grid-3">
                        <div>
                            <label>Tanggal Hari-H UAS</label>
                            <input type="date" name="exam_date" value="${esc(state.settings.exam_date || '')}">
                        </div>
                        <div>
                            <label>Jam Belajar / Hari</label>
                            <input type="number" step="0.5" min="0.5" max="14" name="daily_hours" value="${esc(state.settings.daily_hours || '3')}">
                        </div>
                        <div>
                            <label>Cakupan UAS</label>
                            <select name="exam_scope">
                                <option value="comprehensive" ${state.settings.exam_scope === 'comprehensive' ? 'selected' : ''}>Komprehensif (M00–M09 + PML+)</option>
                                <option value="post_uts" ${state.settings.exam_scope === 'post_uts' ? 'selected' : ''}>Pasca-UTS (M05, M07, M08, M09, PML+)</option>
                            </select>
                        </div>
                    </div>
                    <div class="mt-12" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
                        <button type="submit" class="btn btn-primary">Simpan &amp; Perbarui Rencana</button>
                        <span class="muted" style="font-size:12px;">20% waktu akhir otomatis dicadangkan untuk Simulasi &amp; Cheat Sheet.</span>
                    </div>
                </form>
                <div class="cek-box mt-16">
                    <strong>Tips Alur Belajar:</strong> Mulai dari <strong>M00 &rarr; M01</strong> untuk seluruh turunan &amp; backprop, lalu ikuti panah peta prasyarat di bawah sesuai prioritas ujian.
                </div>
            </div>

            <div class="card">
                <h3>Rencana Harian Menuju Hari-H</h3>
                <table>
                    <thead><tr><th>Hari</th><th>Fokus Modul</th><th>Target Sesi</th></tr></thead>
                    <tbody>
                        ${plan.map(p => `<tr><td><strong>${esc(p.day)}</strong></td><td>${esc(p.focus)}</td><td class="muted">${esc(p.task)}</td></tr>`).join('')}
                    </tbody>
                </table>
            </div>
        </div>

        ${renderPrereqMap()}

        <div class="card mt-16">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
                <h3 style="margin:0;">Status Penguasaan per Modul (Klik untuk Buka Materi)</h3>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button type="button" class="btn btn-danger btn-sm" data-reset-material>Reset Progress Materi</button>
                    <button type="button" class="btn btn-danger btn-sm" data-reset-practice>Reset Progress Latihan</button>
                </div>
            </div>
            <div class="grid-3 mt-12">
                ${seed.modules.map(m => {
                    const pr = state.progress[m.id] || { status: 'not_started', stage_visited: 1 };
                    return `
                    <div class="card" style="padding:14px;cursor:pointer;" data-open-mod="${esc(m.id)}">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                            <strong>${esc(m.code)}</strong>
                            ${weightBadge(m.weight)}
                        </div>
                        <div style="font-weight:600;margin:6px 0 4px;">${esc(m.title)}</div>
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:8px;">
                            <span class="muted" style="font-size:12px;">Status: <strong>${statusLabel(pr.status)}</strong> · Tahap ${pr.stage_visited || 1}/4</span>
                            <button type="button" class="btn btn-ghost btn-sm" data-reset-mod-progress="${esc(m.id)}" style="padding:2px 8px;font-size:11.5px;color:var(--red);border-color:var(--border);" ${pr.status === 'not_started' && !pr.checkpoint_notes ? 'disabled' : ''}>Reset</button>
                        </div>
                    </div>`;
                }).join('')}
            </div>
        </div>`;
    }

    function renderStudy() {
        const mod = seed.modules.find(m => m.id === activeModuleId) || seed.modules[0];
        const pr = state.progress[mod.id] || { status: 'not_started', confidence: 0, checkpoint_notes: '', drill_done: 0 };
        const modQuestions = seed.questions.filter(q => q.module_id === mod.id);
        const modDrill = seed.drills.find(d => d.module_id === mod.id);
        const showAll = studyStage === 'all';
        const show1 = showAll || studyStage === '1';
        const show2 = showAll || studyStage === '2';
        const show3 = showAll || studyStage === '3';
        const show4 = showAll || studyStage === '4';
        const show5 = showAll || studyStage === '5';

        const stageTitles = {
            '1': '1. Pengantar & Bahasa SMA',
            '2': '2. Rumus & Konsep Inti',
            '3': '3. Contoh Hitung & Sketsa',
            '4': '4. Analisis, Soal & Checkpoint',
            '5': '5. Simulasi Interaktif (Chart)',
            'all': 'Lihat Semua Bagian',
        };
        const stageNum = Number(studyStage);
        const footerNav = !showAll ? `
            <div class="stage-footer-nav">
                <div>
                    ${stageNum > 1 ? `<button class="btn btn-sm" data-set-stage="${stageNum - 1}">← Kembali ke Tahap ${stageNum - 1}</button>` : '<span class="muted" style="font-size:12px;">Mulai dari gambaran besar dulu sebelum masuk ke rumus!</span>'}
                </div>
                <div>
                    ${stageNum < 5 ? `<button class="btn btn-primary btn-sm" data-set-stage="${stageNum + 1}">Lanjut ke ${stageTitles[String(stageNum + 1)]} →</button>` : '<span class="badge badge-low">Selesai 5 Tahap Modul Ini!</span>'}
                </div>
            </div>` : '';

        return `
        <div class="module-tabs">
            ${seed.modules.map(m => {
                const st = state.progress[m.id]?.status || 'not_started';
                return `<button class="mod-pill ${m.id === mod.id ? 'active' : ''} ${st === 'mastered' ? 'mastered' : ''}" data-select-mod="${esc(m.id)}">${esc(m.code)}</button>`;
            }).join('')}
        </div>

        <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;">
                <div>
                    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                        <span class="badge badge-info">${esc(mod.code)}</span>
                        ${weightBadge(mod.weight)}
                        <span class="muted" style="font-size:12px;">Estimasi: ${mod.est_minutes} menit · Bekal awal: ${esc(mod.prereqs.join(', '))}</span>
                    </div>
                    <h2 style="margin:8px 0 4px;">${esc(mod.title)}</h2>
                    <div class="muted" style="font-size:12.5px;">${esc(mod.sources)}</div>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    ${(window.DLVideoStudio && window.DLVideoStudio.getList().some(v => v.modId === mod.id)) ? `<button type="button" class="btn btn-sm" data-toggle-inline-video="${esc(mod.id)}">&#9654; Video ${esc(mod.code)} (Embed)</button>` : ''}
                    ${modDrill ? `<button class="btn btn-primary btn-sm" data-launch-drill="${esc(modDrill.id)}">Mulai Drill 10m ${esc(mod.code)}</button>` : ''}
                    <button type="button" class="btn btn-danger btn-sm" data-reset-mod-progress="${esc(mod.id)}">Reset Modul Ini</button>
                </div>
            </div>

            <div class="stage-stepper">
                ${['1', '2', '3', '4', '5', 'all'].map(st => `<button class="stage-btn ${studyStage === st ? 'active' : ''}" data-set-stage="${st}">${stageTitles[st]}</button>`).join('')}
            </div>

            <div id="inline-video-drawer" class="section-block hidden"></div>

            ${show1 ? `
            <div class="section-block">
                <h3>1A. Intisari Singkat (TL;DR)</h3>
                <p><span class="role-tag">[DOSEN]</span>${mdLite(mod.tldr)}</p>
                ${mod.sma_bridge ? `
                <div class="sma-bridge-box">
                    <div class="sma-bridge-title">Jembatan dari Pelajaran SMA (Baca Ini Dulu!)</div>
                    <div>${mdLite(mod.sma_bridge)}</div>
                </div>` : ''}
            </div>

            <div class="section-block">
                <h3>1B. Analogi Sehari-hari & Batasnya</h3>
                <p><strong>Bayangkan seperti ini:</strong> ${mdLite(mod.intuition)}</p>
                <p><strong>Di mana analogi ini tidak lagi berlaku:</strong> ${mdLite(mod.analogy_limit)}</p>
            </div>

            <div class="section-block">
                <h3>1C. Kamus Simbol & Ukuran (Agar Tak Bingung Saat Membaca Rumus)</h3>
                <table>
                    <thead><tr><th>Simbol</th><th>Arti Sederhana</th><th>Ukuran (Dimensi)</th></tr></thead>
                    <tbody>
                        ${mod.symbols.map(s => `<tr><td>${mdLite(s[0])}</td><td>${mdLite(s[1])}</td><td>${mdLite(s[2])}</td></tr>`).join('')}
                    </tbody>
                </table>
            </div>` : ''}

            ${show2 ? `
            <div class="section-block">
                <h3>2A. Rumus Kunci + Terjemahan Bahasa Biasa</h3>
                <div class="formula-grid">
                    ${mod.key_formulas.map(f => `
                    <div class="formula-card">
                        <div class="formula-card-title">${mdLite(f[0])}</div>
                        <div>${mdLite(f[1])}</div>
                        <div class="formula-card-note">${f[2]}</div>
                    </div>`).join('')}
                </div>
            </div>

            ${mod.deep_concepts && mod.deep_concepts.length ? `
            <div class="section-block">
                <h3>2B. Penjelasan Materi Bertahap (Langkah demi Langkah)</h3>
                ${mod.deep_concepts.map(c => `
                <div class="concept-card">
                    <h4>${mdLite(c[0])}</h4>
                    <div>${c[1]}</div>
                </div>`).join('')}
            </div>` : ''}` : ''}

            ${show3 ? `
            <div class="section-block">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                    <h3 style="margin:0;">3A. Contoh Hitung Manual Baris demi Baris (Standar Kertas Ujian)</h3>
                    ${(window.DLVideoStudio && window.DLVideoStudio.getList().some(v => v.modId === mod.id)) ? `<button type="button" class="btn btn-sm" data-toggle-inline-video="${esc(mod.id)}">&#9654; Tonton Video ${esc(mod.code)} (Di Sini)</button>` : ''}
                </div>
                <p class="mt-12"><span class="role-tag">[ASISTEN HITUNG]</span><strong>Soal:</strong> ${mdLite(mod.worked_example.problem)}</p>
                <div class="cek-box"><strong>TABEL BANTU (Tanpa Kalkulator):</strong> ${mdLite(mod.worked_example.lookup)}</div>
                <div class="card mt-12" style="padding:10px 14px;background:var(--bg-code);">
                    ${mod.worked_example.steps.map(st => `<div class="step-line">${formatStepLine(st, false)}</div>`).join('')}
                </div>
                ${mod.worked_example.backprop_table ? `
                <h4 class="mt-12">Tabel Backpropagation Wajib (S8)</h4>
                <table>
                    <thead><tr><th>Layer</th><th>$z$</th><th>$a$</th><th>$\\delta$</th><th>$dW$</th><th>$db$</th></tr></thead>
                    <tbody>
                        ${mod.worked_example.backprop_table.map(row => `<tr>${row.map(c => `<td>${mdLite(c)}</td>`).join('')}</tr>`).join('')}
                    </tbody>
                </table>` : ''}
                <div class="result-box">${mdLite(mod.worked_example.result)}</div>
                <div class="cek-box">${mdLite(mod.worked_example.check)}</div>
                <div class="mt-12">
                    <button class="btn btn-sm" id="toggle-paper-btn">Tampilkan / Sembunyikan VERSI KERTAS (S10)</button>
                    <pre id="paper-version-box" class="paper-box mt-12 hidden">${esc(mod.worked_example.paper_version)}</pre>
                </div>

                ${(mod.extra_examples || []).map((ex, idx) => `
                <div class="extra-ex-card">
                    <h3>${esc(ex.title)}</h3>
                    <p><span class="role-tag">[ASISTEN HITUNG]</span><strong>Soal:</strong> ${mdLite(ex.problem)}</p>
                    <div class="cek-box"><strong>TABEL BANTU (Tanpa Kalkulator):</strong> ${mdLite(ex.lookup)}</div>
                    <div class="card mt-12" style="padding:10px 14px;background:var(--bg-code);">
                        ${ex.steps.map(st => `<div class="step-line">${formatStepLine(st, false)}</div>`).join('')}
                    </div>
                    <div class="result-box">${mdLite(ex.result)}</div>
                    <div class="cek-box">${mdLite(ex.check)}</div>
                    <div class="mt-12">
                        <button class="btn btn-sm" data-toggle-extra-paper="${idx}">Tampilkan / Sembunyikan VERSI KERTAS (${esc(mod.id)}-${idx + 2})</button>
                        <pre id="extra-paper-box-${idx}" class="paper-box mt-12 hidden">${esc(ex.paper_version)}</pre>
                    </div>
                </div>`).join('')}
            </div>

            <div class="section-block">
                <h3>3B. Diagram Alur Arsitektur &amp; Tabel Ukuran Tiap Lapisan</h3>
                <div id="arch-diagram-host" data-arch-mod="${esc(mod.id)}"></div>
                <details class="mt-12" style="font-size:12.5px;">
                    <summary class="muted" style="cursor:pointer;">Lihat Sketsa Ringkas Tulis Tangan (Versi Kertas Ujian)</summary>
                    <pre class="mt-12">${esc(mod.ascii_arch)}</pre>
                </details>
                <table class="mt-12">
                    <thead><tr><th>Tahap / Lapisan</th><th>Ukuran Masuk</th><th>Ukuran Keluar</th><th>Jumlah Parameter</th></tr></thead>
                    <tbody>
                        ${mod.dim_table.map(r => `<tr><td>${mdLite(r[0])}</td><td>${mdLite(r[1])}</td><td>${mdLite(r[2])}</td><td>${mdLite(r[3])}</td></tr>`).join('')}
                    </tbody>
                </table>
            </div>` : ''}

            ${show4 ? `
            <div class="section-block">
                <h3>4A. Analisis Lanjutan (Kecepatan, Untung-Rugi & Kapan Gagal)</h3>
                <div class="grid-3 mt-12">
                    <div class="concept-card" style="margin-top:0;">
                        <h4>Kecepatan & Memori</h4>
                        <div style="font-size:13.5px;">${mdLite(mod.analysis.complexity)}</div>
                    </div>
                    <div class="concept-card" style="margin-top:0;">
                        <h4>Untung-Rugi (Trade-off)</h4>
                        <div style="font-size:13.5px;">${mdLite(mod.analysis.tradeoffs)}</div>
                    </div>
                    <div class="concept-card" style="margin-top:0;">
                        <h4>Kapan Metode Ini Gagal?</h4>
                        <div style="font-size:13.5px;">${mdLite(mod.analysis.failure)}</div>
                    </div>
                </div>
            </div>

            <div class="section-block">
                <h3>4B. Jebakan Ujian yang Paling Sering Terjadi</h3>
                <ol>${mod.pitfalls.map(p => `<li>${mdLite(p)}</li>`).join('')}</ol>
            </div>

            <div class="section-block">
                <h3>4C. Latihan Soal Modul Ini (${modQuestions.length} Soal — Jawaban Tersembunyi Default)</h3>
                ${modQuestions.length ? modQuestions.map(q => renderQuestionCard(q)).join('') : '<p class="muted">Soal modul ini terintegrasi di Drill 10 Menit & Simulasi Ujian.</p>'}
            </div>

            <div class="section-block">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                    <h3 style="margin:0;">4D. Checkpoint Pemahaman (Auto-Save ke Akun ${esc(state.user?.username || 'Tamu')})</h3>
                    <span id="autosave-indicator" class="badge badge-low">Tersimpan otomatis</span>
                </div>
                <ol>${mod.checkpoints.map(c => `<li>${mdLite(c)}</li>`).join('')}</ol>
                <div class="mt-12">
                    <label>Status Penguasaan (Klik untuk ubah — otomatis tersimpan)</label>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
                        ${[
                            ['in_progress', 'Sedang Belajar'],
                            ['needs_review', 'Perlu Ulang'],
                            ['mastered', 'Dikuasai (Siap Ujian)'],
                        ].map(([stVal, stLabel]) => `<button type="button" class="stage-btn ${pr.status === stVal ? 'active' : ''}" data-auto-status="${stVal}" data-mod-id="${esc(mod.id)}">${stLabel}</button>`).join('')}
                        <button type="button" class="btn btn-danger btn-sm" data-reset-mod-progress="${esc(mod.id)}">Reset Modul Ini</button>
                    </div>
                </div>
                <div class="mt-12">
                    <label>Catatan Checkpoint / Ringkasan Pribadi (Auto-Save saat mengetik)</label>
                    <textarea id="auto-checkpoint-notes" data-mod-id="${esc(mod.id)}" placeholder="Tulis poin rumus atau catatan singkat Anda...">${esc(pr.checkpoint_notes || '')}</textarea>
                </div>
            </div>` : ''}

            ${show5 ? `
            <div class="section-block">
                <h3>5. Laboratorium Simulasi Interaktif (Chart &amp; Animasi Sinyal Ala Video)</h3>
                <div id="mod-sim-host" data-sim-mod="${esc(mod.id)}"></div>
            </div>` : ''}

            ${footerNav}
        </div>`;
    }

    function renderQuestionCard(q) {
        return `
        <div class="card mt-12" style="padding:14px;" data-qcard="${esc(q.id)}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <div>
                    <span class="role-tag">[PENGUJI]</span>
                    <span class="badge badge-info">${esc(q.module_id)}</span>
                    <span class="badge ${q.level === 'L3' ? 'badge-high' : (q.level === 'L2' ? 'badge-med' : 'badge-low')}">${esc(q.level)} · ${q.points} poin</span>
                    <strong style="margin-left:6px;">${mdLite(q.title)}</strong>
                </div>
            </div>
            <div class="math-prose mt-12">${mdLite(q.prompt)}</div>
            <label class="mt-12">Kertas Coretan Anda (Tulis langkah L1..Ln sebelum buka kunci!)</label>
            <textarea placeholder="L1: ...&#10;L2: ...&#10;CEK: ..."></textarea>
            <div class="mt-12" style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="btn btn-sm" data-hint-btn="${esc(q.id)}" data-hint-idx="0">Hint 1 (Arah)</button>
                <button class="btn btn-sm" data-hint-btn="${esc(q.id)}" data-hint-idx="1">Hint 2 (Rumus)</button>
                <button class="btn btn-sm" data-hint-btn="${esc(q.id)}" data-hint-idx="2">Hint 3 (Langkah Awal)</button>
                <button class="btn btn-primary btn-sm" data-toggle-key="${esc(q.id)}">Buka Kunci & Pembahasan</button>
            </div>
            <div id="hint-box-${esc(q.id)}" class="cek-box hidden"></div>
            <div id="key-box-${esc(q.id)}" class="result-box hidden" data-open="0"></div>
        </div>`;
    }

    function renderQuestions() {
        const filtered = seed.questions.filter(q => (essayFilterMod === 'ALL' || q.module_id === essayFilterMod) && (essayFilterLvl === 'ALL' || q.level === essayFilterLvl));
        return `
        <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
                <div>
                    <h2 style="margin:0;">Bank Soal Esai Tulis Tangan (${filtered.length}/${seed.questions.length} Soal)</h2>
                    <p class="muted" style="margin:4px 0 0;">Aturan Sokratik: kerjakan dulu di kertas atau kotak coretan, pakai Hint bertingkat 1→2→3 bila buntu, baru buka kunci.</p>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                    <select id="filter-q-mod" style="width:auto;">
                        <option value="ALL" ${essayFilterMod === 'ALL' ? 'selected' : ''}>Semua Modul</option>
                        ${seed.modules.map(m => `<option value="${esc(m.id)}" ${essayFilterMod === m.id ? 'selected' : ''}>${esc(m.code)}</option>`).join('')}
                    </select>
                    <select id="filter-q-lvl" style="width:auto;">
                        <option value="ALL" ${essayFilterLvl === 'ALL' ? 'selected' : ''}>Semua Level</option>
                        <option value="L1" ${essayFilterLvl === 'L1' ? 'selected' : ''}>L1 Komputasi</option>
                        <option value="L2" ${essayFilterLvl === 'L2' ? 'selected' : ''}>L2 Penurunan/Tabel</option>
                        <option value="L3" ${essayFilterLvl === 'L3' ? 'selected' : ''}>L3 Analisis/Desain</option>
                    </select>
                    <button type="button" class="btn btn-danger btn-sm" id="reset-essay-pkg-btn">Reset Coretan &amp; Kunci Paket</button>
                </div>
            </div>
        </div>
        <div id="q-list-wrap">
            ${filtered.length ? filtered.map(q => renderQuestionCard(q)).join('') : '<div class="card mt-12 muted">Tidak ada soal untuk filter tersebut.</div>'}
        </div>`;
    }

    function renderClozeText(cq) {
        const parts = String(cq.text || '').split(/(\[\[\d+\]\])/g);
        return parts.map(part => {
            const m = part.match(/^\[\[(\d+)\]\]$/);
            if (!m) return mdLite(part);
            const bIdx = Number(m[1]);
            const blank = cq.blanks[bIdx];
            if (!blank) return '';
            return `<select class="cloze-select" data-cloze-q="${esc(cq.id)}" data-cloze-b="${bIdx}">
                <option value="">-- pilih --</option>
                ${blank.options.map((opt, oi) => `<option value="${oi}">${esc(opt)}</option>`).join('')}
            </select>`;
        }).join('');
    }

    function renderConceptCard(cq) {
        const doneVal = state.concept_done?.[cq.id];
        const statusBadge = doneVal === 1
            ? '<span class="badge badge-low">Benar (Tersimpan)</span>'
            : (doneVal === 0 ? '<span class="badge badge-med">Sudah Dicoba</span>' : '');
        const typeLabel = cq.type === 'passage' ? 'Passage PG' : (cq.type === 'cloze' ? 'Cloze Text' : 'Matrix T/F');

        let bodyHtml = '';
        if (cq.type === 'passage') {
            bodyHtml = `
            <div class="passage-box mt-12">${mdLite(cq.passage)}</div>
            <div class="mt-12" style="font-weight:600;">${mdLite(cq.prompt)}</div>
            <div class="pg-options" data-pg-group="${esc(cq.id)}">
                ${cq.options.map((opt, oi) => `<button type="button" class="pg-opt" data-pg-pick="${esc(cq.id)}" data-pg-idx="${oi}">${mdLite(opt)}</button>`).join('')}
            </div>`;
        } else if (cq.type === 'cloze') {
            bodyHtml = `<div class="cloze-prose mt-12">${renderClozeText(cq)}</div>`;
        } else {
            bodyHtml = `
            <div class="mt-12" style="font-weight:600;">${mdLite(cq.prompt)}</div>
            <table class="mt-12">
                <thead><tr><th>Pernyataan</th><th style="width:155px;">Pilihan</th></tr></thead>
                <tbody>
                    ${cq.rows.map((r, ri) => `
                    <tr data-tf-row="${esc(cq.id)}-${ri}">
                        <td>${mdLite(r.stmt)}</td>
                        <td>
                            <div class="tf-group">
                                <button type="button" class="tf-btn" data-tf-pick="${esc(cq.id)}" data-tf-row="${ri}" data-tf-val="1">Benar</button>
                                <button type="button" class="tf-btn" data-tf-pick="${esc(cq.id)}" data-tf-row="${ri}" data-tf-val="0">Salah</button>
                            </div>
                        </td>
                    </tr>`).join('')}
                </tbody>
            </table>`;
        }

        return `
        <div class="card mt-12" style="padding:14px;" data-ccard="${esc(cq.id)}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <div>
                    <span class="badge badge-info">${esc(cq.module_id)}</span>
                    <span class="badge badge-ekstra">${typeLabel}</span>
                    <strong style="margin-left:6px;">${mdLite(cq.title)}</strong>
                </div>
                <span id="cstatus-${esc(cq.id)}">${statusBadge}</span>
            </div>
            ${bodyHtml}
            <div class="mt-12" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                <button type="button" class="btn btn-primary btn-sm" data-check-concept="${esc(cq.id)}">Cek Jawaban</button>
                <button type="button" class="btn btn-sm" data-reset-concept="${esc(cq.id)}">Reset</button>
            </div>
            <div id="cfb-${esc(cq.id)}" class="hidden mt-12"></div>
        </div>`;
    }

    function renderConcepts() {
        const list = seed.concept_questions || [];
        const filtered = list.filter(c => (conceptFilterMod === 'ALL' || c.module_id === conceptFilterMod) && (conceptFilterType === 'ALL' || c.type === conceptFilterType));
        const doneMap = state.concept_done || {};
        const correctCnt = Object.values(doneMap).filter(v => Number(v) === 1).length;
        const pkgCorrectCnt = filtered.filter(c => Number(doneMap[c.id]) === 1).length;
        const pCnt = list.filter(c => c.type === 'passage').length;
        const cCnt = list.filter(c => c.type === 'cloze').length;
        const tCnt = list.filter(c => c.type === 'matrix_tf').length;
        const modCount = mid => list.filter(c => c.module_id === mid).length;
        return `
        <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
                <div>
                    <h2 style="margin:0;">Bank Soal PG &amp; Penguatan Konsep (${filtered.length}/${list.length} Soal)</h2>
                    <p class="muted" style="margin:4px 0 0;">Terdiri dari 10 soal per modul (3 Passage PG, 3 Cloze Text, 4 Matrix Benar/Salah). Skor paket ini: <strong id="concept-pkg-score-el">${pkgCorrectCnt}/${filtered.length}</strong> · Total: <strong id="concept-score-el">${correctCnt}/${list.length}</strong> (auto-save).</p>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                    <select id="filter-c-mod" style="width:auto;">
                        <option value="ALL" ${conceptFilterMod === 'ALL' ? 'selected' : ''}>Semua Modul (${list.length})</option>
                        ${seed.modules.map(m => `<option value="${esc(m.id)}" ${conceptFilterMod === m.id ? 'selected' : ''}>${esc(m.code)} (${modCount(m.id)})</option>`).join('')}
                    </select>
                    <select id="filter-c-type" style="width:auto;">
                        <option value="ALL" ${conceptFilterType === 'ALL' ? 'selected' : ''}>Semua Format</option>
                        <option value="passage" ${conceptFilterType === 'passage' ? 'selected' : ''}>Passage PG (${pCnt})</option>
                        <option value="cloze" ${conceptFilterType === 'cloze' ? 'selected' : ''}>Cloze Text (${cCnt})</option>
                        <option value="matrix_tf" ${conceptFilterType === 'matrix_tf' ? 'selected' : ''}>Matrix Benar/Salah (${tCnt})</option>
                    </select>
                    <button type="button" class="btn btn-danger btn-sm" id="reset-concept-pkg-btn">Reset Paket (${filtered.length} Soal)</button>
                </div>
            </div>
        </div>
        <div id="c-list-wrap">
            ${filtered.length ? filtered.map(cq => renderConceptCard(cq)).join('') : '<div class="card mt-12 muted">Tidak ada soal konsep untuk filter tersebut.</div>'}
        </div>`;
    }

    function renderSimulator() {
        const doneMap = state.drills_done || {};
        const doneCount = Object.keys(doneMap).length;
        const filteredDrills = seed.drills.filter(d => drillFilterMod === 'ALL' || d.module_id === drillFilterMod);
        return `
        <div class="grid-2">
            <div class="card">
                <h3>Mode 1: Drill Hitung Cepat 10 Menit (${seed.drills.length} Paket Soal)</h3>
                <p class="muted">Latihan angka kecil tanpa kalkulator dengan Tabel Bantu. Sudah selesai: <strong>${doneCount}/${seed.drills.length}</strong> (tersimpan otomatis).</p>
                <div style="display:flex;gap:8px;flex-wrap:wrap;" class="mt-12">
                    <select id="drill-select" style="flex:1;">
                        ${seed.drills.map(d => `<option value="${esc(d.id)}">${doneMap[d.id] ? '[Selesai] ' : ''}${esc(d.title)}</option>`).join('')}
                    </select>
                    <button class="btn btn-primary" id="start-drill-btn">Mulai Drill (10:00)</button>
                    <button type="button" class="btn btn-danger btn-sm" data-reset-practice>Reset Semua Latihan</button>
                </div>
            </div>

            <div class="card">
                <h3>Mode 2: Simulasi Paket Ujian Penuh (T6)</h3>
                <p class="muted">Menyusun 4 soal acak (L1 + L2 + L3) tanpa kunci sampai waktu selesai.</p>
                <div style="display:flex;gap:8px;flex-wrap:wrap;" class="mt-12">
                    <select id="sim-duration" style="width:auto;">
                        <option value="45">45 Menit (Mini UTS/UAS)</option>
                        <option value="90" selected>90 Menit (Standar UAS)</option>
                        <option value="120">120 Menit (Penuh)</option>
                    </select>
                    <select id="sim-scope" style="flex:1;">
                        <option value="comprehensive">Komprehensif M00–M09</option>
                        <option value="post_uts">Fokus Pasca-UTS (M05, M07, M08, M09)</option>
                    </select>
                    <button class="btn btn-success" id="start-sim-btn">Generate & Mulai</button>
                </div>
            </div>
        </div>

        <div id="active-sim-area" class="mt-16">
            ${simActivePacket ? renderActivePacket() : `<div class="card muted">Pilih salah satu dari ${seed.drills.length} Drill 10 Menit atau klik kartu drill di bawah untuk langsung memulai!</div>`}
        </div>

        <div class="card mt-16">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                <h3 style="margin:0;">Daftar Lengkap ${filteredDrills.length}/${seed.drills.length} Drill Hitung Cepat per Modul</h3>
                <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                    <select id="filter-drill-mod" style="width:auto;">
                        <option value="ALL" ${drillFilterMod === 'ALL' ? 'selected' : ''}>Semua Modul (${seed.drills.length})</option>
                        ${seed.modules.map(m => `<option value="${esc(m.id)}" ${drillFilterMod === m.id ? 'selected' : ''}>${esc(m.code)}</option>`).join('')}
                    </select>
                    <button type="button" class="btn btn-danger btn-sm" id="reset-drill-pkg-btn">Reset Paket Drill (${filteredDrills.length})</button>
                </div>
            </div>
            <div class="grid-3 mt-12" id="drill-cards-wrap">
                ${filteredDrills.map(d => {
                    const isDone = Boolean(doneMap[d.id]);
                    return `
                    <div class="card drill-card-item" data-drill-mod="${esc(d.module_id)}" style="padding:12px;cursor:pointer;${isDone ? 'border-color:var(--green);' : ''}" data-launch-drill="${esc(d.id)}">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                            <span class="badge badge-info">${esc(d.module_id)}</span>
                            <div style="display:flex;align-items:center;gap:6px;">
                                ${isDone ? `<span class="badge badge-low">Selesai</span><button type="button" class="btn btn-ghost btn-sm" data-reset-drill="${esc(d.id)}" style="padding:1px 7px;font-size:11px;color:var(--red);border-color:var(--border);">Reset</button>` : '<span class="muted" style="font-size:11.5px;">10 Menit</span>'}
                            </div>
                        </div>
                        <div style="font-weight:600;margin-top:6px;font-size:13.5px;">${esc(d.title)}</div>
                    </div>`;
                }).join('')}
            </div>
        </div>`;
    }

    function renderActivePacket() {
        const p = simActivePacket;
        const mins = String(Math.floor(timerRemaining / 60)).padStart(2, '0');
        const secs = String(timerRemaining % 60).padStart(2, '0');
        return `
        <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
                <div>
                    <span class="badge badge-high">${esc(p.mode.toUpperCase())}</span>
                    <h2 style="margin:6px 0 0;">${esc(p.title)}</h2>
                </div>
                <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                    <div class="timer-display" id="sim-timer-el">${mins}:${secs}</div>
                    <button class="btn btn-sm" id="stop-timer-btn">Hentikan Timer</button>
                    <button class="btn btn-primary btn-sm" id="reveal-packet-keys-btn">${p.revealed ? 'Sembunyikan Kunci' : 'Selesai & Buka Kunci'}</button>
                </div>
            </div>

            <div class="cek-box mt-12">
                <strong>Tabel Bantu Ujian (Tanpa Kalkulator):</strong>
                ${seed.cheatsheet.lookup_table.slice(0, 7).map(r => `<code>${r.x}: sig=${r.sigmoid}, exp=${r.exp}</code>`).join(' · ')}
                <span class="muted"> (Buka tab Cheat Sheet jika butuh nilai lengkap)</span>
            </div>

            ${p.items.map((item, idx) => `
            <div class="section-block">
                <h4>Soal ${idx + 1}: ${mdLite(item.title)}</h4>
                ${item.lookup ? `<div class="muted" style="font-size:12.5px;">Tabel Bantu Khusus: ${mdLite(item.lookup)}</div>` : ''}
                <div class="math-prose mt-12">${mdLite(item.prompt)}</div>
                <textarea class="mt-12" placeholder="Tulis jawaban L1..Ln Anda di kertas, atau ketik ringkasannya di sini..."></textarea>
                ${p.revealed ? `<div class="result-box">${formatSolutionBlock(item.solution)}</div>` : ''}
            </div>`).join('')}
        </div>`;
    }

    function renderCheatsheet() {
        return `
        <div class="card no-print" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
            <div>
                <h2 style="margin:0;">Cheat Sheet 1 Halaman & Tabel Bantu (T5)</h2>
                <p class="muted" style="margin:4px 0 0;">Pada H-3 dan H-1, aktifkan Mode Tes Ingatan lalu tulis ulang seluruh rumus di kertas kosong sebelum mengklik untuk membuka!</p>
            </div>
            <div style="display:flex;gap:8px;">
                <button class="btn" id="toggle-recall-btn">Aktifkan Mode Tes Ingatan (Blur Rumus)</button>
                <button class="btn btn-primary" onclick="window.print()">Cetak / Save PDF (1 Halaman)</button>
            </div>
        </div>

        <div class="card mt-16" id="cheatsheet-sheet">
            <h2 style="text-align:center;margin-bottom:4px;">CHEAT SHEET UJIAN TULIS DEEP LEARNING — PML UI</h2>
            <p class="muted" style="text-align:center;font-size:12px;margin-top:0;">Standar kertas: baris bernomor L1..Ln, dimensi [r x c], pembulatan 4 desimal, kotak [ HASIL ], baris CEK.</p>

            <table class="mt-12">
                <thead><tr><th>Modul</th><th>Topik</th><th>Rumus Wajib Hafal</th><th>Catatan Kritis</th></tr></thead>
                <tbody>
                    ${seed.cheatsheet.formulas.map(f => `
                    <tr>
                        <td><strong>${esc(f.group)}</strong></td>
                        <td>${esc(f.name)}</td>
                        <td class="formula-cell">${mdLite(f.expr)}</td>
                        <td class="muted">${mdLite(f.notes)}</td>
                    </tr>`).join('')}
                </tbody>
            </table>

            <div class="grid-2 mt-16">
                <div>
                    <h3>Prosedur Baku per Tipe Soal</h3>
                    ${seed.cheatsheet.procedures.map(p => `
                    <div class="mt-12">
                        <strong>${esc(p.type)}</strong>
                        <pre style="margin-top:4px;font-size:11.5px;">${esc(p.steps)}</pre>
                    </div>`).join('')}
                </div>
                <div>
                    <h3>Tabel Bantu Angka Tanpa Kalkulator</h3>
                    <table>
                        <thead><tr><th>$x$</th><th>$\\exp(x)$</th><th>$\\sigma(x)$</th><th>$\\tanh(x)$</th><th>$\\ln(x)$</th></tr></thead>
                        <tbody>
                            ${seed.cheatsheet.lookup_table.map(r => `<tr><td><code>${esc(r.x)}</code></td><td><code>${esc(r.exp)}</code></td><td><code>${esc(r.sigmoid)}</code></td><td><code>${esc(r.tanh)}</code></td><td><code>${esc(r.ln_pos)}</code></td></tr>`).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>`;
    }

    function cwNoteKey() {
        return `dlforge_cw_notes_${state.user?.username || 'guest'}`;
    }

    function loadCwNotes() {
        try {
            return JSON.parse(localStorage.getItem(cwNoteKey()) || '{}') || {};
        } catch {
            return {};
        }
    }

    function saveCwNote(pid, val) {
        try {
            const notes = loadCwNotes();
            notes[pid] = val;
            localStorage.setItem(cwNoteKey(), JSON.stringify(notes));
        } catch {
            // ignore storage limit
        }
    }

    function fmtStopwatch(sec) {
        const m = String(Math.floor(sec / 60)).padStart(2, '0');
        const s = String(sec % 60).padStart(2, '0');
        return `${m}:${s}`;
    }

    function renderCourseworks() {
        const cws = seed.courseworks || [];
        const cw = cws.find(x => x.id === activeCwId) || cws[0];
        if (!cw) return '<div class="card muted">Belum ada paket latihan kelas.</div>';
        const cwNotes = loadCwNotes();
        const cwMp4 = window.DLVideoStudio?.getLocalMp4ForCW ? window.DLVideoStudio.getLocalMp4ForCW(cw.id) : null;
        const cwMp4Src = cwMp4 ? `assets/videos/${encodeURIComponent(cwMp4.file)}` : '';

        return `
        <div class="module-tabs">
            ${cws.map(item => `
            <button type="button" class="mod-pill ${item.id === cw.id ? 'active' : ''}" data-select-cw="${esc(item.id)}">
                ${esc(item.code)} (${item.total_points} poin · ${item.problems.length} soal)
            </button>`).join('')}
        </div>

        <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;">
                <div style="flex:1;min-width:240px;">
                    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                        <span class="role-tag">[MODE KERTAS &amp; PULPEN]</span>
                        <span class="badge badge-high">Tanpa Kalkulator</span>
                        <span class="badge badge-med">Tanpa Cheatsheet</span>
                        <span class="badge badge-info">Total ${cw.total_points} Poin</span>
                    </div>
                    <h2 style="margin:8px 0 4px;">${esc(cw.title)}</h2>
                    <p class="muted" style="margin:0;font-size:13.5px;">${richHtml(cw.exam_mode_note)}</p>
                    <div class="mt-8" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                        <span class="muted" style="font-size:12px;">Modul terkait:</span>
                        ${(cw.related_modules || []).map(mid => `<button type="button" class="btn btn-sm" data-open-mod="${esc(mid)}">Buka ${esc(mid === 'M10_EXTRA' ? 'PML+' : mid)}</button>`).join('')}
                    </div>
                </div>
                <div style="min-width:210px;background:var(--bg-code);border:1px solid var(--border);border-radius:10px;padding:12px;">
                    <div style="font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase;">Stopwatch Kertas Ujian</div>
                    <div class="timer-display mt-8" id="cw-stopwatch-disp" style="font-size:24px;">${fmtStopwatch(cwSeconds)}</div>
                    <div class="mt-8" style="display:flex;gap:6px;flex-wrap:wrap;">
                        <button type="button" class="btn btn-primary btn-sm" id="cw-sw-toggle">${cwTimerId ? 'Jeda' : 'Mulai'}</button>
                        <button type="button" class="btn btn-sm" id="cw-sw-reset">Reset</button>
                    </div>
                </div>
            </div>

            <div class="cw-recall-box mt-12">
                <strong>Bekal Hitung Pulpen &amp; Kertas (Wajib Kuasai Tanpa Kalkulator / Cheatsheet):</strong>
                <ul style="margin:6px 0 0;padding-left:20px;">
                    ${(cw.no_calc_toolkit || []).map(t => `<li style="margin-bottom:4px;">${richHtml(t)}</li>`).join('')}
                </ul>
            </div>

            ${cwMp4 ? `
            <div class="cw-video-box mt-12">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                    <div>
                        <span class="badge badge-high">${esc(cwMp4.badge)} · MP4 Bersuara</span>
                        <strong style="margin-left:6px;font-size:13.5px;">${esc(cwMp4.title)}</strong>
                    </div>
                    <button type="button" class="btn btn-sm btn-ghost" data-nav="videos">Lihat Semua 14 Video MP4</button>
                </div>
                <div class="cw-video-wrap">
                    <video class="local-mp4-video" controls preload="metadata" playsinline src="${cwMp4Src}"></video>
                </div>
            </div>` : ''}
        </div>

        ${cw.problems.map(p => `
        <div class="card mt-16" data-cw-problem="${esc(p.id)}">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                <div>
                    <span class="role-tag">[LATIHAN KELAS]</span>
                    <span class="badge badge-info">${esc(cw.code)}</span>
                    <span class="badge badge-high">${p.points} Poin</span>
                    <strong style="margin-left:6px;font-size:15.5px;">${richHtml(p.label)}</strong>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button type="button" class="btn btn-sm" data-cw-expand-all="${esc(p.id)}">Buka Semua Pembahasan (${p.subtasks.length})</button>
                    <button type="button" class="btn btn-sm" data-cw-collapse-all="${esc(p.id)}">Tutup Semua</button>
                </div>
            </div>

            <div class="cw-prompt-box mt-12">${richHtml(p.prompt_html)}</div>

            <div class="mt-12">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                    <label style="margin:0;">Kertas Coretan Mandiri Anda (Auto-Save — Kerjakan dulu di kertas sebelum buka pembahasan!)</label>
                    <button type="button" class="btn btn-ghost btn-sm" data-cw-clear-note="${esc(p.id)}">Bersihkan Coretan</button>
                </div>
                <textarea class="mt-8" data-cw-note="${esc(p.id)}" placeholder="Tulis rumus ingat tanpa cheatsheet, langkah L1, L2, L3..., serta cek dimensi / jumlah peluang = 1...">${esc(cwNotes[p.id] || '')}</textarea>
            </div>

            <div class="mt-12">
                ${p.subtasks.map((st, idx) => `
                <div class="cw-subtask-card">
                    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                        <div style="flex:1;min-width:200px;">
                            <span class="badge badge-ekstra">Bagian (${esc(st.code)})</span>
                            <span class="badge badge-low">${st.points} poin</span>
                            <strong style="margin-left:6px;">${richHtml(st.question)}</strong>
                        </div>
                        <button type="button" class="btn btn-primary btn-sm" data-cw-toggle-sub="${esc(p.id)}::${idx}">Buka Pembahasan (${esc(st.code)})</button>
                    </div>
                    <div id="cw-sub-sol-${esc(p.id)}-${idx}" class="hidden mt-12" data-cw-sol-box="${esc(p.id)}">
                        <div class="cw-recall-box">
                            <span class="role-tag">[DOSEN · TANPA CHEATSHEET]</span>${richHtml(st.formula_recall)}
                        </div>
                        <div class="card mt-12" style="padding:10px 12px;background:var(--bg-elev);">
                            <div style="font-size:12px;font-weight:700;color:var(--accent);margin-bottom:6px;">[ASISTEN HITUNG · PENGERJAAN KERTAS &amp; PULPEN]</div>
                            ${(st.steps || []).map(step => `<div class="step-line">${formatStepLine(step, true)}</div>`).join('')}
                        </div>
                        <div class="cek-box">
                            <strong>Catatan Kertas Ujian / Scan:</strong> ${richHtml(st.paper_note)}
                        </div>
                    </div>
                </div>`).join('')}
            </div>
        </div>`).join('')}`;
    }

    function renderAudit() {
        const a = seed.audit;
        return `
        <div class="card">
            <h3>Informasi Mata Kuliah (Dari BRP & Logistics)</h3>
            <p><strong>${esc(a.course_info.name)}</strong> — <code>${esc(a.course_info.code)}</code></p>
            <p class="muted" style="margin:4px 0;">Dosen: ${esc(a.course_info.lecturer)} | Sumber: <code>${esc(a.course_info.source_dir)}</code></p>
            <p class="muted" style="margin:4px 0;">Komponen Penilaian BRP: ${esc(a.course_info.assessments)}</p>
        </div>

        <div class="card mt-16">
            <h3>Tabel Padanan Notasi Dosen vs Umum</h3>
            <table class="mt-12">
                <thead><tr><th>Notasi di Slide Dosen</th><th>Notasi Umum</th><th>Makna</th><th>Sumber</th></tr></thead>
                <tbody>
                    ${a.notation_map.map(n => `<tr><td>${mdLite(n.symbol_lecturer)}</td><td>${mdLite(n.symbol_general)}</td><td>${mdLite(n.meaning)}</td><td class="muted">${esc(n.source)}</td></tr>`).join('')}
                </tbody>
            </table>
        </div>

        <div class="card mt-16">
            <h3>Celah antara Bahan Kuliah & Silabus M00–M09</h3>
            <table class="mt-12">
                <thead><tr><th>Topik</th><th>Modul</th><th>Status</th><th>Keterangan</th></tr></thead>
                <tbody>
                    ${a.gaps.map(g => `<tr><td><strong>${esc(g.topic)}</strong></td><td>${esc(g.module)}</td><td><span class="badge ${g.status === 'EKSTRA' ? 'badge-ekstra' : 'badge-low'}">${esc(g.status)}</span></td><td>${esc(g.note)}</td></tr>`).join('')}
                </tbody>
            </table>
        </div>

        <div class="card mt-16">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
                <h3 style="margin:0;">Inventaris 44 Berkas di <code>bahan scele</code></h3>
                <input type="text" id="audit-search" placeholder="Cari nama file atau topik (misal: mamba, backprop, vae)..." style="max-width:340px;">
            </div>
            <table class="mt-12" id="audit-table">
                <thead><tr><th>Nama File</th><th>Halaman/Slide</th><th>Modul</th><th>Bobot Ujian</th><th>Topik yang Dicakup</th></tr></thead>
                <tbody>
                    ${a.files.map(f => `<tr><td><code>${esc(f.file)}</code></td><td>${esc(f.pages)}</td><td><span class="badge badge-info">${esc(f.module)}</span></td><td>${weightBadge(f.weight)}</td><td>${esc(f.topics)}</td></tr>`).join('')}
                </tbody>
            </table>
        </div>`;
    }

    function renderSandbox() {
        return `
        <div class="grid-2">
            <div class="card">
                <h3>1. Kalkulator Conv2D, Pooling & Receptive Field</h3>
                <div class="grid-3 mt-12">
                    <div><label>Input $H (=W)$</label><input type="number" id="sb-h" value="32"></div>
                    <div><label>$C_{\\text{in}}$</label><input type="number" id="sb-cin" value="3"></div>
                    <div><label>Filter $F$ ($C_{\\text{out}}$)</label><input type="number" id="sb-f" value="16"></div>
                    <div><label>Kernel $K$</label><input type="number" id="sb-k" value="3"></div>
                    <div><label>Padding $P$</label><input type="number" id="sb-p" value="1"></div>
                    <div><label>Stride $S$</label><input type="number" id="sb-s" value="1"></div>
                    <div><label>Dilasi $D$</label><input type="number" id="sb-d" value="1"></div>
                    <div><label>RF Sebelumnya</label><input type="number" id="sb-rf0" value="1"></div>
                    <div><label>Prod Stride Prev</label><input type="number" id="sb-j0" value="1"></div>
                </div>
                <button class="btn btn-primary mt-12" id="sb-conv-btn">Hitung Conv2D</button>
                <div id="sb-conv-out" class="result-box mt-12">Siap menghitung dimensi, parameter &amp; RF.</div>
            </div>

            <div class="card">
                <h3>2. Kalkulator Transformer, LoRA &amp; KV-Cache</h3>
                <div class="grid-3 mt-12">
                    <div><label>$d_{\\text{model}}$ ($d$)</label><input type="number" id="sb-td" value="768"></div>
                    <div><label>$d_{\\text{ff}}$</label><input type="number" id="sb-dff" value="3072"></div>
                    <div><label>Layers $L$</label><input type="number" id="sb-tl" value="12"></div>
                    <div><label>Seq Length $n$</label><input type="number" id="sb-tn" value="1024"></div>
                    <div><label>Bytes (FP16=2)</label><input type="number" id="sb-tb" value="2"></div>
                    <div><label>LoRA Rank $r$</label><input type="number" id="sb-tr" value="8"></div>
                </div>
                <button class="btn btn-primary mt-12" id="sb-tf-btn">Hitung Transformer</button>
                <div id="sb-tf-out" class="result-box mt-12">Siap menghitung parameter blok, KV-Cache &amp; LoRA.</div>
            </div>

            <div class="card">
                <h3>3. Kalkulator Parameter LSTM vs GRU vs RNN</h3>
                <div class="grid-2 mt-12">
                    <div><label>$d_x$ (Input dim)</label><input type="number" id="sb-dx" value="16"></div>
                    <div><label>$d_h$ (Hidden dim)</label><input type="number" id="sb-dh" value="32"></div>
                </div>
                <button class="btn btn-primary mt-12" id="sb-rnn-btn">Hitung Sequence Params</button>
                <div id="sb-rnn-out" class="result-box mt-12">Siap menghitung parameter (asumsi 1 bias/gate).</div>
            </div>

            <div class="card">
                <h3>4. Kalkulator Metrik Klasifikasi & Perplexity</h3>
                <div class="grid-4 mt-12">
                    <div><label>TP</label><input type="number" id="sb-tp" value="40"></div>
                    <div><label>FP</label><input type="number" id="sb-fp" value="10"></div>
                    <div><label>FN</label><input type="number" id="sb-fn" value="15"></div>
                    <div><label>TN</label><input type="number" id="sb-tnv" value="135"></div>
                </div>
                <div class="mt-12"><label>Cross-Entropy (nats, basis ln) untuk Perplexity</label><input type="number" step="0.0001" id="sb-ce" value="1.3863"></div>
                <button class="btn btn-primary mt-12" id="sb-eval-btn">Hitung Evaluasi</button>
                <div id="sb-eval-out" class="result-box mt-12">Siap menghitung Acc, Precision, Recall, F1 & PPL.</div>
            </div>
        </div>`;
    }

    function bindDynamicEvents() {
        // Dashboard settings
        const sf = $('#settings-form');
        if (sf) {
            sf.addEventListener('submit', async (e) => {
                e.preventDefault();
                const fd = new FormData(sf);
                await apiPost('save_settings', Object.fromEntries(fd.entries()));
                showToast('Pengaturan & jadwal harian diperbarui!');
                render();
            });
        }

        const dashAcc = $('#dash-account-card');
        if (dashAcc) dashAcc.addEventListener('click', openAccountModal);
        bindResetButtons($('#view-root'));

        const archHost = $('#arch-diagram-host');
        if (archHost && window.DLArchDiagrams) {
            window.DLArchDiagrams.mount(archHost, archHost.dataset.archMod);
        }

        const modSimHost = $('#mod-sim-host');
        if (modSimHost && window.DLModuleSimulators) {
            window.DLModuleSimulators.mount(modSimHost, modSimHost.dataset.simMod);
        }

        $$('[data-open-mod]').forEach(el => el.addEventListener('click', () => {
            activeModuleId = el.dataset.openMod;
            studyStage = '1';
            autoSaveProgress({ module_id: activeModuleId, status: 'auto_open', stage_visited: 1 });
            setView('study');
        }));

        // Study module tabs & stage stepper (auto-save silently)
        $$('[data-select-mod]').forEach(el => el.addEventListener('click', () => {
            activeModuleId = el.dataset.selectMod;
            studyStage = '1';
            autoSaveProgress({ module_id: activeModuleId, status: 'auto_open', stage_visited: 1 });
            render();
        }));

        $$('[data-set-stage]').forEach(el => el.addEventListener('click', () => {
            studyStage = String(el.dataset.setStage);
            const sv = studyStage === 'all' ? 4 : Math.min(4, Number(studyStage) || 1);
            autoSaveProgress({ module_id: activeModuleId, status: 'auto_open', stage_visited: sv });
            render();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }));

        const paperBtn = $('#toggle-paper-btn');
        if (paperBtn) {
            paperBtn.addEventListener('click', () => {
                $('#paper-version-box').classList.toggle('hidden');
            });
        }

        $$('[data-toggle-extra-paper]').forEach(btn => btn.addEventListener('click', () => {
            const box = $(`#extra-paper-box-${btn.dataset.toggleExtraPaper}`);
            if (box) box.classList.toggle('hidden');
        }));

        $$('[data-toggle-inline-video]').forEach(btn => btn.addEventListener('click', () => {
            const drawer = $('#inline-video-drawer');
            const mid = btn.dataset.toggleInlineVideo;
            if (!drawer || !window.DLVideoStudio) return;
            const willOpen = drawer.classList.contains('hidden');
            if (willOpen) {
                drawer.classList.remove('hidden');
                if (!drawer.dataset.mountedMod || drawer.dataset.mountedMod !== mid) {
                    drawer.dataset.mountedMod = mid;
                    window.DLVideoStudio.mount(drawer, mid, { lockedModule: mid });
                }
                $$('[data-toggle-inline-video]').forEach(b => {
                    b.textContent = 'Sembunyikan Video Embed';
                    b.classList.add('btn-primary');
                });
                drawer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            } else {
                drawer.classList.add('hidden');
                if (window.DLVideoAudio) window.DLVideoAudio.stopSession();
                $$('[data-toggle-inline-video]').forEach(b => {
                    b.innerHTML = `&#9654; Video ${esc(mid)} (Embed)`;
                    b.classList.remove('btn-primary');
                });
            }
        }));

        $$('[data-launch-drill]').forEach(el => el.addEventListener('click', () => {
            const did = el.dataset.launchDrill;
            const d = seed.drills.find(x => x.id === did);
            if (d) {
                startTimedPacket('drill', d.title, d.minutes * 60, [d]);
                setView('simulator');
            }
        }));

        $$('[data-auto-status]').forEach(btn => btn.addEventListener('click', async () => {
            const st = btn.dataset.autoStatus;
            const mid = btn.dataset.modId;
            $$('[data-auto-status]').forEach(b => b.classList.toggle('active', b.dataset.autoStatus === st));
            await apiPost('save_progress', { module_id: mid, status: st, stage_visited: 4 });
            const stEl = $('#autosave-indicator');
            if (stEl) stEl.textContent = 'Tersimpan otomatis!';
            showToast('Status modul otomatis tersimpan.');
        }));

        const autoNotes = $('#auto-checkpoint-notes');
        if (autoNotes) {
            let noteTimer = null;
            autoNotes.addEventListener('input', () => {
                const stEl = $('#autosave-indicator');
                if (stEl) stEl.textContent = 'Menyimpan...';
                clearTimeout(noteTimer);
                noteTimer = setTimeout(() => {
                    autoSaveProgress({ module_id: autoNotes.dataset.modId, checkpoint_notes: autoNotes.value, stage_visited: 4 });
                }, 500);
            });
        }

        // Questions Socratic hints & keys
        $$('[data-hint-btn]').forEach(btn => btn.addEventListener('click', () => {
            const qid = btn.dataset.hintBtn;
            const idx = Number(btn.dataset.hintIdx);
            const q = seed.questions.find(x => x.id === qid);
            const box = $(`#hint-box-${qid}`);
            if (q && box) {
                box.innerHTML = mdLite(q.hints[idx] || '');
                box.classList.remove('hidden');
                decorateUI(box);
            }
        }));

        $$('[data-toggle-key]').forEach(btn => btn.addEventListener('click', () => {
            const qid = btn.dataset.toggleKey;
            const box = $(`#key-box-${qid}`);
            const q = seed.questions.find(x => x.id === qid);
            if (box && q) {
                const isOpen = box.dataset.open === '1';
                if (isOpen) {
                    box.dataset.open = '0';
                    box.innerHTML = '';
                    box.classList.add('hidden');
                    btn.textContent = 'Buka Kunci & Pembahasan';
                } else {
                    box.dataset.open = '1';
                    box.innerHTML = formatSolutionBlock(q.solution);
                    box.classList.remove('hidden');
                    btn.textContent = 'Sembunyikan Kunci';
                    decorateUI(box);
                }
            }
        }));

        const fMod = $('#filter-q-mod');
        const fLvl = $('#filter-q-lvl');
        if (fMod && fLvl) {
            const applyQFilter = () => {
                essayFilterMod = fMod.value;
                essayFilterLvl = fLvl.value;
                render();
            };
            fMod.addEventListener('change', applyQFilter);
            fLvl.addEventListener('change', applyQFilter);
        }

        const resetEssayBtn = $('#reset-essay-pkg-btn');
        if (resetEssayBtn) {
            resetEssayBtn.addEventListener('click', () => {
                if (!window.confirm('Bersihkan coretan serta tutup semua hint dan kunci untuk paket soal esai yang tampil?')) return;
                $$('#q-list-wrap textarea').forEach(ta => { ta.value = ''; });
                $$('#q-list-wrap [id^="hint-box-"]').forEach(b => { b.innerHTML = ''; b.classList.add('hidden'); });
                $$('#q-list-wrap [id^="key-box-"]').forEach(b => { b.dataset.open = '0'; b.innerHTML = ''; b.classList.add('hidden'); });
                $$('#q-list-wrap [data-toggle-key]').forEach(btn => { btn.textContent = 'Buka Kunci & Pembahasan'; });
                showToast('Coretan, hint, dan kunci paket soal esai direset.');
            });
        }

        // Concept / PG Questions interactive handlers
        const fcMod = $('#filter-c-mod');
        const fcType = $('#filter-c-type');
        if (fcMod && fcType) {
            const applyCFilter = () => {
                conceptFilterMod = fcMod.value;
                conceptFilterType = fcType.value;
                render();
            };
            fcMod.addEventListener('change', applyCFilter);
            fcType.addEventListener('change', applyCFilter);
        }

        const resetConceptPkgBtn = $('#reset-concept-pkg-btn');
        if (resetConceptPkgBtn) {
            resetConceptPkgBtn.addEventListener('click', async () => {
                const list = seed.concept_questions || [];
                const filtered = list.filter(c => (conceptFilterMod === 'ALL' || c.module_id === conceptFilterMod) && (conceptFilterType === 'ALL' || c.type === conceptFilterType));
                if (!filtered.length) return;
                const modLabel = conceptFilterMod === 'ALL' ? 'Semua Modul' : (seed.modules.find(m => m.id === conceptFilterMod)?.code || conceptFilterMod);
                const typeLabel = conceptFilterType === 'ALL' ? 'Semua Format' : conceptFilterType;
                if (!window.confirm(`Reset tersimpan & jawaban untuk paket Bank Soal Konsep (${modLabel} · ${typeLabel}, ${filtered.length} soal)?`)) return;
                try {
                    await apiPost('reset_concept_package', { question_ids: filtered.map(c => c.id) });
                    render();
                    showToast(`Paket Bank Soal Konsep (${filtered.length} soal) berhasil direset.`);
                } catch (err) {
                    showToast(err.message || 'Gagal mereset paket bank soal.');
                }
            });
        }

        $$('[data-pg-pick]').forEach(btn => btn.addEventListener('click', () => {
            const cid = btn.dataset.pgPick;
            $$(`[data-pg-pick="${cid}"]`).forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
        }));

        $$('[data-tf-pick]').forEach(btn => btn.addEventListener('click', () => {
            const cid = btn.dataset.tfPick, row = btn.dataset.tfRow;
            $$(`[data-tf-pick="${cid}"][data-tf-row="${row}"]`).forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        }));

        $$('[data-check-concept]').forEach(btn => btn.addEventListener('click', () => {
            const cid = btn.dataset.checkConcept;
            const cq = (seed.concept_questions || []).find(x => x.id === cid);
            const fb = $(`#cfb-${cid}`);
            const stSpan = $(`#cstatus-${cid}`);
            if (!cq || !fb) return;

            let isCorrect = false;
            let scoreText = '';

            if (cq.type === 'passage') {
                const pickedBtn = $(`[data-pg-pick="${cid}"].selected`);
                if (!pickedBtn) { showToast('Pilih salah satu opsi A/B/C/D terlebih dahulu.'); return; }
                const pickedIdx = Number(pickedBtn.dataset.pgIdx);
                $$(`[data-pg-pick="${cid}"]`).forEach(b => {
                    b.classList.remove('correct', 'wrong');
                    const bi = Number(b.dataset.pgIdx);
                    if (bi === cq.answer) b.classList.add('correct');
                    else if (bi === pickedIdx) b.classList.add('wrong');
                });
                isCorrect = (pickedIdx === cq.answer);
                scoreText = isCorrect ? 'Benar!' : `Kurang tepat (Jawaban benar: opsi ${['A', 'B', 'C', 'D'][cq.answer]})`;
            } else if (cq.type === 'cloze') {
                const selects = $$(`select[data-cloze-q="${cid}"]`);
                if (selects.some(s => s.value === '')) { showToast('Lengkapi seluruh bagian rumpang terlebih dahulu.'); return; }
                let okCnt = 0;
                selects.forEach(sel => {
                    const bIdx = Number(sel.dataset.clozeB);
                    const ans = cq.blanks[bIdx].answer;
                    sel.classList.remove('correct', 'wrong');
                    if (Number(sel.value) === ans) {
                        sel.classList.add('correct');
                        okCnt++;
                    } else {
                        sel.classList.add('wrong');
                    }
                });
                isCorrect = (okCnt === cq.blanks.length);
                scoreText = `Skor Isian Rumpang: ${okCnt}/${cq.blanks.length} benar`;
            } else {
                let answeredAll = true;
                let okCnt = 0;
                cq.rows.forEach((r, ri) => {
                    const chosen = $(`[data-tf-pick="${cid}"][data-tf-row="${ri}"].active`);
                    if (!chosen) answeredAll = false;
                });
                if (!answeredAll) { showToast('Pilih Benar atau Salah untuk semua pernyataan!'); return; }
                cq.rows.forEach((r, ri) => {
                    const btns = $$(`[data-tf-pick="${cid}"][data-tf-row="${ri}"]`);
                    const chosen = $(`[data-tf-pick="${cid}"][data-tf-row="${ri}"].active`);
                    const userBool = chosen.dataset.tfVal === '1';
                    btns.forEach(b => b.classList.remove('correct', 'wrong'));
                    if (userBool === r.answer) {
                        chosen.classList.add('correct');
                        okCnt++;
                    } else {
                        chosen.classList.add('wrong');
                        const rightBtn = $(`[data-tf-pick="${cid}"][data-tf-row="${ri}"][data-tf-val="${r.answer ? '1' : '0'}"]`);
                        if (rightBtn) rightBtn.classList.add('correct');
                    }
                });
                isCorrect = (okCnt === cq.rows.length);
                scoreText = `Skor Matrix T/F: ${okCnt}/${cq.rows.length} pernyataan benar`;
            }

            fb.className = `mt-12 ${isCorrect ? 'result-box' : 'cek-box'}`;
            fb.innerHTML = `<strong>${scoreText}</strong><div class="mt-12">${mdLite(cq.explanation)}</div>`;
            decorateUI(fb);
            if (stSpan) {
                stSpan.innerHTML = isCorrect
                    ? '<span class="badge badge-low">Benar (Tersimpan)</span>'
                    : '<span class="badge badge-med">Sudah Dicoba</span>';
            }
            autoSaveConceptDone(cid, isCorrect);
        }));

        $$('[data-reset-concept]').forEach(btn => btn.addEventListener('click', async () => {
            const cid = btn.dataset.resetConcept;
            $$(`[data-pg-pick="${cid}"]`).forEach(b => b.classList.remove('selected', 'correct', 'wrong'));
            $$(`select[data-cloze-q="${cid}"]`).forEach(s => { s.value = ''; s.classList.remove('correct', 'wrong'); });
            $$(`[data-tf-pick="${cid}"]`).forEach(b => b.classList.remove('active', 'correct', 'wrong'));
            const fb = $(`#cfb-${cid}`);
            if (fb) { fb.className = 'hidden mt-12'; fb.innerHTML = ''; }
            const stSpan = $(`#cstatus-${cid}`);
            if (stSpan) stSpan.innerHTML = '';
            if (state.concept_done && Object.prototype.hasOwnProperty.call(state.concept_done, cid)) {
                try {
                    await apiPost('reset_concept_package', { question_ids: [cid] });
                    updateConceptScoreUI();
                    showToast('Jawaban & status soal berhasil direset.');
                } catch (err) {
                    showToast(err.message || 'Gagal mereset soal.');
                }
            }
        }));

        $$('[data-select-cw]').forEach(btn => btn.addEventListener('click', () => {
            activeCwId = btn.dataset.selectCw;
            render();
        }));

        const cwSwToggle = $('#cw-sw-toggle');
        if (cwSwToggle) {
            cwSwToggle.addEventListener('click', () => {
                if (cwTimerId) {
                    clearInterval(cwTimerId);
                    cwTimerId = null;
                    cwSwToggle.textContent = 'Mulai';
                } else {
                    cwTimerId = setInterval(() => {
                        cwSeconds += 1;
                        const d = $('#cw-stopwatch-disp');
                        if (d) d.textContent = fmtStopwatch(cwSeconds);
                    }, 1000);
                    cwSwToggle.textContent = 'Jeda';
                }
            });
        }
        const cwSwReset = $('#cw-sw-reset');
        if (cwSwReset) {
            cwSwReset.addEventListener('click', () => {
                if (cwTimerId) { clearInterval(cwTimerId); cwTimerId = null; }
                cwSeconds = 0;
                const d = $('#cw-stopwatch-disp');
                if (d) d.textContent = '00:00';
                if (cwSwToggle) cwSwToggle.textContent = 'Mulai';
            });
        }

        $$('[data-cw-note]').forEach(ta => ta.addEventListener('input', () => {
            saveCwNote(ta.dataset.cwNote, ta.value);
        }));

        $$('[data-cw-clear-note]').forEach(btn => btn.addEventListener('click', () => {
            const pid = btn.dataset.cwClearNote;
            const ta = $(`[data-cw-note="${pid}"]`);
            if (ta) ta.value = '';
            saveCwNote(pid, '');
            showToast('Coretan soal dibersihkan.');
        }));

        $$('[data-cw-toggle-sub]').forEach(btn => btn.addEventListener('click', () => {
            const [pid, idx] = String(btn.dataset.cwToggleSub || '').split('::');
            const box = $(`#cw-sub-sol-${pid}-${idx}`);
            if (!box) return;
            const willOpen = box.classList.contains('hidden');
            box.classList.toggle('hidden', !willOpen);
            btn.textContent = willOpen ? `Tutup Pembahasan (${box.closest('.cw-subtask-card')?.querySelector('.badge-ekstra')?.textContent?.replace('Bagian ', '') || ''})` : `Buka Pembahasan (${box.closest('.cw-subtask-card')?.querySelector('.badge-ekstra')?.textContent?.replace('Bagian ', '') || ''})`;
            btn.classList.toggle('btn-primary', !willOpen);
            if (willOpen) decorateUI(box);
        }));

        $$('[data-cw-expand-all]').forEach(btn => btn.addEventListener('click', () => {
            const pid = btn.dataset.cwExpandAll;
            $$(`[data-cw-sol-box="${pid}"]`).forEach(box => {
                box.classList.remove('hidden');
                decorateUI(box);
            });
            $$(`[data-cw-toggle-sub^="${pid}::"]`).forEach(tb => {
                const tag = tb.closest('.cw-subtask-card')?.querySelector('.badge-ekstra')?.textContent?.replace('Bagian ', '') || '';
                tb.textContent = `Tutup Pembahasan (${tag})`;
                tb.classList.remove('btn-primary');
            });
        }));

        $$('[data-cw-collapse-all]').forEach(btn => btn.addEventListener('click', () => {
            const pid = btn.dataset.cwCollapseAll;
            $$(`[data-cw-sol-box="${pid}"]`).forEach(box => box.classList.add('hidden'));
            $$(`[data-cw-toggle-sub^="${pid}::"]`).forEach(tb => {
                const tag = tb.closest('.cw-subtask-card')?.querySelector('.badge-ekstra')?.textContent?.replace('Bagian ', '') || '';
                tb.textContent = `Buka Pembahasan (${tag})`;
                tb.classList.add('btn-primary');
            });
        }));

        $$('.cw-video-box video.local-mp4-video').forEach(vid => vid.addEventListener('play', () => {
            if (window.DLVideoAudio) window.DLVideoAudio.stopSession();
            document.querySelectorAll('video').forEach(other => {
                if (other !== vid && !other.paused) {
                    try { other.pause(); } catch {}
                }
            });
        }));

        const resetDrillIds = async (drillIds, label) => {
            const idSet = new Set(drillIds);
            const affectedMods = [...new Set(seed.drills.filter(d => idSet.has(d.id)).map(d => d.module_id))]
                .filter(mid => !seed.drills.some(d => d.module_id === mid && !idSet.has(d.id) && state.drills_done?.[d.id]));
            await apiPost('reset_drill_package', { drill_ids: drillIds, module_ids: affectedMods });
            if (simActivePacket && simActivePacket.mode === 'drill' && simActivePacket.items?.[0] && idSet.has(simActivePacket.items[0].id)) {
                simActivePacket.revealed = false;
            }
            render();
            showToast(`Progress ${label} berhasil direset.`);
        };

        $$('[data-reset-drill]').forEach(btn => btn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const did = btn.dataset.resetDrill;
            const dr = seed.drills.find(x => x.id === did);
            if (!window.confirm(`Reset status selesai untuk paket drill "${dr?.title || did}"?`)) return;
            try {
                await resetDrillIds([did], dr?.title || did);
            } catch (err) {
                showToast(err.message || 'Gagal mereset paket drill.');
            }
        }));

        const resetDrillPkgBtn = $('#reset-drill-pkg-btn');
        if (resetDrillPkgBtn) {
            resetDrillPkgBtn.addEventListener('click', async () => {
                const filtered = seed.drills.filter(d => drillFilterMod === 'ALL' || d.module_id === drillFilterMod);
                if (!filtered.length) return;
                const modLabel = drillFilterMod === 'ALL' ? 'Semua Modul' : (seed.modules.find(m => m.id === drillFilterMod)?.code || drillFilterMod);
                if (!window.confirm(`Reset status selesai untuk paket drill (${modLabel}, ${filtered.length} paket)?`)) return;
                try {
                    await resetDrillIds(filtered.map(d => d.id), `Paket Drill (${modLabel})`);
                } catch (err) {
                    showToast(err.message || 'Gagal mereset paket drill.');
                }
            });
        }

        // Simulator controls
        const fDrill = $('#filter-drill-mod');
        if (fDrill) {
            fDrill.addEventListener('change', () => {
                drillFilterMod = fDrill.value;
                render();
            });
        }

        const startDrillBtn = $('#start-drill-btn');
        if (startDrillBtn) {
            startDrillBtn.addEventListener('click', () => {
                const did = $('#drill-select').value;
                const d = seed.drills.find(x => x.id === did);
                if (d) {
                    startTimedPacket('drill', d.title, d.minutes * 60, [d]);
                    render();
                }
            });
        }

        const startSimBtn = $('#start-sim-btn');
        if (startSimBtn) {
            startSimBtn.addEventListener('click', () => {
                const mins = Number($('#sim-duration').value || 90);
                const scope = $('#sim-scope').value;
                const pool = scope === 'post_uts'
                    ? seed.questions.filter(q => ['M05', 'M07', 'M08', 'M09'].includes(q.module_id))
                    : seed.questions;
                const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 4);
                startTimedPacket('simulation', `Simulasi UAS (${mins} Menit · ${scope === 'post_uts' ? 'Pasca-UTS' : 'Komprehensif'})`, mins * 60, shuffled);
                render();
            });
        }

        const stopTimerBtn = $('#stop-timer-btn');
        if (stopTimerBtn) {
            stopTimerBtn.addEventListener('click', () => {
                clearInterval(timerInterval);
                timerInterval = null;
                showToast('Timer dihentikan.');
            });
        }

        const revPacketBtn = $('#reveal-packet-keys-btn');
        if (revPacketBtn && simActivePacket) {
            revPacketBtn.addEventListener('click', () => {
                simActivePacket.revealed = !simActivePacket.revealed;
                if (simActivePacket.revealed && simActivePacket.mode === 'drill' && simActivePacket.items[0]) {
                    const dr = simActivePacket.items[0];
                    autoSaveDrillDone(dr.id, dr.module_id);
                    showToast('Kunci dibuka & progress drill otomatis tersimpan!');
                }
                render();
            });
        }

        // Cheatsheet Recall Mode
        const recBtn = $('#toggle-recall-btn');
        if (recBtn) {
            let blurred = false;
            recBtn.addEventListener('click', () => {
                blurred = !blurred;
                $$('.formula-cell').forEach(c => {
                    c.classList.toggle('blurred-formula', blurred);
                    c.classList.remove('revealed');
                    c.onclick = () => c.classList.toggle('revealed');
                });
                recBtn.textContent = blurred ? 'Matikan Mode Tes Ingatan' : 'Aktifkan Mode Tes Ingatan (Blur Rumus)';
            });
        }

        // Audit search
        const as = $('#audit-search');
        if (as) {
            as.addEventListener('input', () => {
                const q = as.value.toLowerCase();
                $$('#audit-table tbody tr').forEach(tr => {
                    tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none';
                });
            });
        }

        // Sandbox calculators
        const convBtn = $('#sb-conv-btn');
        if (convBtn) {
            convBtn.addEventListener('click', () => {
                const H = Number($('#sb-h').value), Cin = Number($('#sb-cin').value), F = Number($('#sb-f').value);
                const K = Number($('#sb-k').value), P = Number($('#sb-p').value), S = Number($('#sb-s').value);
                const D = Number($('#sb-d').value), rf0 = Number($('#sb-rf0').value), j0 = Number($('#sb-j0').value);
                const out = Math.floor((H + 2 * P - D * (K - 1) - 1) / S) + 1;
                const paramsBias = F * (K * K * Cin + 1);
                const paramsNoBias = F * (K * K * Cin);
                const rf = rf0 + (D * (K - 1)) * j0;
                $('#sb-conv-out').textContent = `Output: [${out} x ${out} x ${F}] | Params (+bias): ${paramsBias.toLocaleString()} (no-bias: ${paramsNoBias.toLocaleString()}) | RF: ${rf}x${rf}`;
            });
        }

        const tfBtn = $('#sb-tf-btn');
        if (tfBtn) {
            tfBtn.addEventListener('click', () => {
                const d = Number($('#sb-td').value), dff = Number($('#sb-dff').value), L = Number($('#sb-tl').value);
                const n = Number($('#sb-tn').value), b = Number($('#sb-tb').value), r = Number($('#sb-tr').value);
                const mha = 4 * d * d + 4 * d;
                const ffn = 2 * d * dff + dff + d;
                const lns = 4 * d;
                const blk = mha + ffn + lns;
                const kvMiB = (2 * n * L * d * b) / (1024 * 1024);
                const loraQV = 2 * L * r * (d + d);
                $('#sb-tf-out').textContent = `1 Blok: ${blk.toLocaleString()} params (12d^2 ≈ ${(12 * d * d).toLocaleString()}) | KV-Cache: ${kvMiB.toFixed(4)} MiB | LoRA (Q,V all layers): ${loraQV.toLocaleString()} params`;
            });
        }

        const rnnBtn = $('#sb-rnn-btn');
        if (rnnBtn) {
            rnnBtn.addEventListener('click', () => {
                const dx = Number($('#sb-dx').value), dh = Number($('#sb-dh').value);
                const rnn = dh * (dx + dh + 1);
                $('#sb-rnn-out').textContent = `Vanilla RNN: ${rnn.toLocaleString()} | GRU: ${(3 * rnn).toLocaleString()} | LSTM: ${(4 * rnn).toLocaleString()} | Bi-LSTM: ${(8 * rnn).toLocaleString()}`;
            });
        }

        const evalBtn = $('#sb-eval-btn');
        if (evalBtn) {
            evalBtn.addEventListener('click', () => {
                const tp = Number($('#sb-tp').value), fp = Number($('#sb-fp').value), fn = Number($('#sb-fn').value), tn = Number($('#sb-tnv').value);
                const ce = Number($('#sb-ce').value);
                const acc = (tp + tn) / (tp + fp + fn + tn);
                const p = tp / (tp + fp);
                const r = tp / (tp + fn);
                const f1 = (2 * p * r) / (p + r);
                const ppl = Math.exp(ce);
                $('#sb-eval-out').textContent = `Acc=${acc.toFixed(4)} | P=${p.toFixed(4)} | R=${r.toFixed(4)} | F1=${f1.toFixed(4)} | Perplexity=${ppl.toFixed(4)}`;
            });
        }
    }

    function startTimedPacket(mode, title, totalSec, items) {
        clearInterval(timerInterval);
        timerTotal = totalSec;
        timerRemaining = totalSec;
        simActivePacket = { mode, title, items, revealed: false };
        timerInterval = setInterval(() => {
            if (timerRemaining > 0) {
                timerRemaining--;
                const el = $('#sim-timer-el');
                if (el) {
                    const mins = String(Math.floor(timerRemaining / 60)).padStart(2, '0');
                    const secs = String(timerRemaining % 60).padStart(2, '0');
                    el.textContent = `${mins}:${secs}`;
                }
            } else {
                clearInterval(timerInterval);
                timerInterval = null;
                showToast('Waktu habis! Silakan buka kunci untuk mencocokkan langkah Anda.');
            }
        }, 1000);
    }

    // Global shell events
    document.addEventListener('mouseover', (e) => {
        const ab = e.target?.closest?.('abbr.dl-abbr');
        if (ab) showAbbrTooltip(ab);
    });
    document.addEventListener('mouseout', (e) => {
        if (e.target?.closest?.('abbr.dl-abbr')) hideAbbrTooltip();
    });
    document.addEventListener('focusin', (e) => {
        const ab = e.target?.closest?.('abbr.dl-abbr');
        if (ab) showAbbrTooltip(ab);
    });
    document.addEventListener('focusout', (e) => {
        if (e.target?.closest?.('abbr.dl-abbr')) hideAbbrTooltip();
    });
    document.addEventListener('click', (e) => {
        const ab = e.target?.closest?.('abbr.dl-abbr');
        if (ab) { showAbbrTooltip(ab); return; }
        if (!e.target?.closest?.('#dl-abbr-tooltip')) hideAbbrTooltip();
    });
    window.addEventListener('scroll', hideAbbrTooltip, true);

    $$('.nav-btn').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
    $('#mobile-menu-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        $('#sidebar').classList.toggle('open');
    });
    document.addEventListener('click', (e) => {
        const sb = $('#sidebar');
        if (sb?.classList.contains('open') && !e.target?.closest?.('#sidebar') && !e.target?.closest?.('#mobile-menu-btn')) {
            sb.classList.remove('open');
        }
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') $('#sidebar')?.classList.remove('open');
    });
    $('#open-account-btn')?.addEventListener('click', openAccountModal);
    $('#topbar-account-btn')?.addEventListener('click', openAccountModal);
    $('#close-account-btn')?.addEventListener('click', () => $('#account-modal').classList.add('hidden'));
    $('#account-modal')?.addEventListener('click', (e) => {
        if (e.target.id === 'account-modal') $('#account-modal').classList.add('hidden');
    });
    $('#toggle-theme-btn').addEventListener('click', async () => {
        const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', next);
        window.DLArchDiagrams?.refreshTheme?.();
        window.DLModuleSimulators?.refreshTheme?.();
        window.DLActivationsLab?.refreshTheme?.();
        await apiPost('save_settings', { theme: next });
    });

    updateHeaderChips();
    render();
})();
