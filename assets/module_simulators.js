(() => {
    const activeCharts = [];
    let animTimers = [];

    function esc(s) {
        return String(s ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function cleanup() {
        while (activeCharts.length) {
            try { activeCharts.pop().destroy(); } catch (_) {}
        }
        while (animTimers.length) {
            clearInterval(animTimers.pop());
        }
    }

    function themeColors() {
        const cs = getComputedStyle(document.documentElement);
        const border = cs.getPropertyValue('--border').trim() || '#30363d';
        return {
            text: cs.getPropertyValue('--text').trim() || '#e6edf3',
            muted: cs.getPropertyValue('--muted').trim() || '#8b949e',
            border,
            grid: border.startsWith('#') ? (border + '44') : 'rgba(128,128,128,0.22)',
            accent: cs.getPropertyValue('--accent').trim() || '#58a6ff',
            green: cs.getPropertyValue('--green').trim() || '#3fb950',
            amber: cs.getPropertyValue('--amber').trim() || '#d29922',
            red: cs.getPropertyValue('--red').trim() || '#f85149',
            purple: cs.getPropertyValue('--purple').trim() || '#bc8cff',
        };
    }

    function typeset(el) {
        if (typeof window.renderMathInElement === 'function' && el) {
            window.renderMathInElement(el, {
                delimiters: [
                    { left: '$$', right: '$$', display: true },
                    { left: '$', right: '$', display: false },
                ],
                throwOnError: false,
            });
        }
    }

    function setReadout(id, html) {
        const el = document.getElementById(id);
        if (!el) return;
        el.innerHTML = html;
        typeset(el);
    }

    function mkChart(canvasId, cfg) {
        if (typeof window.Chart !== 'function') return null;
        const el = document.getElementById(canvasId);
        if (!el) return null;
        const ch = new window.Chart(el, cfg);
        activeCharts.push(ch);
        return ch;
    }

    function sig(z) { return 1 / (1 + Math.exp(-z)); }

    function ctrlSlider(id, label, min, max, step, val) {
        return `<div class="sim-ctrl-item">
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">
                <span>${label}</span>
                <strong id="${id}-val" style="color:var(--accent);">${val}</strong>
            </div>
            <input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}">
        </div>`;
    }

    // ---------------- M00 ----------------
    function mountM00(host) {
        host.innerHTML = `
        <div class="sim-lab-card">
            <div class="sim-lab-head">
                <div>
                    <div class="arch-title">Simulasi M00: Kurva Sigmoid, Loss BCE &amp; Softmax Temperatur</div>
                    <div class="arch-sub">Geser nilai logit $z_1, z_2$ dan suhu $T$ untuk melihat titik peluang bergeser di atas kurva Sigmoid serta distribusi Softmax-nya.</div>
                </div>
            </div>
            <div class="sim-ctrl-grid">
                ${ctrlSlider('s0-z1', 'Logit Sampel 1 (y=1)', -3.5, 3.5, 0.1, 0.6)}
                ${ctrlSlider('s0-z2', 'Logit Sampel 2 (y=0)', -3.5, 3.5, 0.1, -0.4)}
                ${ctrlSlider('s0-temp', 'Temperatur Softmax (T)', 0.5, 3.0, 0.1, 1.0)}
            </div>
            <div class="sim-vis-grid">
                <div class="sim-vis-box">
                    <div class="sim-vis-title">Plot Kurva Sigmoid &amp; Meteran BCE (Ala Video M00)</div>
                    <div id="s0-svg-wrap" class="arch-svg-wrap"></div>
                </div>
                <div class="sim-vis-box">
                    <div class="sim-vis-title">Distribusi Softmax pada Suhu T</div>
                    <div class="arch-canvas-wrap"><canvas id="s0-chart"></canvas></div>
                </div>
            </div>
            <div id="s0-readout" class="cek-box mt-12"></div>
        </div>`;

        const tc = themeColors();
        const ch = mkChart('s0-chart', {
            type: 'bar',
            data: {
                labels: ['Kelas 1 (z1)', 'Kelas 2 (z2)'],
                datasets: [{ label: 'Probabilitas Softmax p_i', data: [0.7311, 0.2689], backgroundColor: [tc.accent, tc.amber], borderRadius: 6 }],
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { ticks: { color: tc.text }, grid: { display: false } },
                    y: { min: 0, max: 1, ticks: { color: tc.muted }, grid: { color: tc.grid } },
                },
            },
        });

        const draw = () => {
            const z1 = Number(document.getElementById('s0-z1').value);
            const z2 = Number(document.getElementById('s0-z2').value);
            const T = Number(document.getElementById('s0-temp').value);
            document.getElementById('s0-z1-val').textContent = z1.toFixed(1);
            document.getElementById('s0-z2-val').textContent = z2.toFixed(1);
            document.getElementById('s0-temp-val').textContent = T.toFixed(1);

            const p1 = sig(z1), p2 = sig(z2);
            const bce = -0.5 * (Math.log(Math.max(1e-6, p1)) + Math.log(Math.max(1e-6, 1 - p2)));

            let pts = '';
            for (let i = 0; i <= 50; i++) {
                const z = -4 + (8 * i) / 50;
                const x = 50 + ((z + 4) / 8) * 430;
                const y = 185 - sig(z) * 145;
                pts += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1) + ' ';
            }
            const x1 = 50 + ((z1 + 4) / 8) * 430, y1 = 185 - p1 * 145;
            const x2 = 50 + ((z2 + 4) / 8) * 430, y2 = 185 - p2 * 145;

            document.getElementById('s0-svg-wrap').innerHTML = `
            <svg viewBox="0 0 520 250" class="arch-svg" style="min-width:340px;">
                <line x1="50" y1="185" x2="480" y2="185" stroke="var(--border)" stroke-width="1.5"/>
                <line x1="265" y1="30" x2="265" y2="195" stroke="var(--border)" stroke-dasharray="4 4"/>
                <path d="${pts}" fill="none" stroke="var(--accent)" stroke-width="3.2"/>
                <circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="6.5" fill="var(--green)"/>
                <text x="${Math.min(435, Math.max(80, x1)).toFixed(1)}" y="${Math.max(24, y1 - 12).toFixed(1)}" fill="var(--green)" font-size="11.5" font-weight="700" text-anchor="middle">z1=${z1.toFixed(1)} -> ${p1.toFixed(4)}</text>
                <circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="6.5" fill="var(--red)"/>
                <text x="${Math.min(435, Math.max(80, x2)).toFixed(1)}" y="${Math.min(180, y2 + 18).toFixed(1)}" fill="var(--red)" font-size="11.5" font-weight="700" text-anchor="middle">z2=${z2.toFixed(1)} -> ${p2.toFixed(4)}</text>
                <rect x="50" y="204" width="430" height="34" rx="8" fill="var(--bg-card)" stroke="var(--border)"/>
                <text x="64" y="226" fill="var(--text)" font-size="12" font-weight="700">BCE Loss:</text>
                <rect x="135" y="213" width="${Math.min(240, (bce / 3.5) * 240).toFixed(1)}" height="16" rx="5" fill="${bce < 0.45 ? 'var(--green)' : (bce < 1.0 ? 'var(--amber)' : 'var(--red)')}"/>
                <text x="466" y="226" fill="var(--text)" font-size="12.5" font-weight="700" text-anchor="end">${bce.toFixed(4)}</text>
            </svg>`;

            const m = Math.max(z1 / T, z2 / T);
            const e1 = Math.exp(z1 / T - m), e2 = Math.exp(z2 / T - m);
            const sm1 = e1 / (e1 + e2), sm2 = e2 / (e1 + e2);
            if (ch) {
                ch.data.datasets[0].data = [Number(sm1.toFixed(4)), Number(sm2.toFixed(4))];
                ch.update('none');
            }
            const H = -(sm1 * Math.log(Math.max(1e-9, sm1)) + sm2 * Math.log(Math.max(1e-9, sm2)));
            setReadout('s0-readout', `<strong>Sigmoid BCE:</strong> $p_1=${p1.toFixed(4)}, p_2=${p2.toFixed(4)}, J=${bce.toFixed(4)}$ | <strong>Softmax ($T=${T.toFixed(1)}$):</strong> $[${sm1.toFixed(4)},\\; ${sm2.toFixed(4)}]$ · Entropi $H=${H.toFixed(4)}\\text{ nats}$`);
        };
        ['s0-z1', 's0-z2', 's0-temp'].forEach(id => document.getElementById(id).addEventListener('input', draw));
        draw();
    }

    // ---------------- M01 ----------------
    function mountM01(host) {
        host.innerHTML = `
        <div class="sim-lab-card">
            <div class="sim-lab-head">
                <div>
                    <div class="arch-title">Simulasi M01: Aliran Sinyal MLP 2-2-1 &amp; Dying ReLU vs LeakyReLU</div>
                    <div class="arch-sub">Ubah input x1, x2 dan amati sinyal bergerak persis di jalur garis berbobot W1 &amp; W2 beserta perubahan gradien Backprop!</div>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button type="button" class="btn btn-primary btn-sm" id="s1-pulse-btn">&#9654; Kirim Pulsa Forward/Backprop</button>
                </div>
            </div>
            <div class="sim-ctrl-grid">
                ${ctrlSlider('s1-x1', 'Input x1', -3.0, 3.0, 0.2, 1.0)}
                ${ctrlSlider('s1-x2', 'Input x2', -3.0, 3.0, 0.2, 2.0)}
                <div class="sim-ctrl-item">
                    <div style="font-size:12px;margin-bottom:4px;">Aktivasi Hidden &amp; Target</div>
                    <div style="display:flex;gap:6px;">
                        <select id="s1-act" style="flex:1;padding:4px 8px;font-size:12px;"><option value="relu">ReLU</option><option value="leaky">LeakyReLU (0.1)</option></select>
                        <select id="s1-y" style="width:72px;padding:4px 8px;font-size:12px;"><option value="1" selected>y = 1</option><option value="0">y = 0</option></select>
                    </div>
                </div>
            </div>
            <div class="sim-vis-grid">
                <div class="sim-vis-box">
                    <div class="sim-vis-title">Graf MLP Berbobot (Sinyal Mengikuti Garis Koneksi)</div>
                    <div id="s1-svg-wrap" class="arch-svg-wrap"></div>
                </div>
                <div class="sim-vis-box">
                    <div class="sim-vis-title">Kurva Aktivasi Hidden (a1 &amp; Turunannya)</div>
                    <div class="arch-canvas-wrap"><canvas id="s1-chart"></canvas></div>
                </div>
            </div>
            <div id="s1-readout" class="cek-box mt-12"></div>
        </div>`;

        const tc = themeColors();
        const zs = Array.from({ length: 25 }, (_, i) => Number((-3 + i * 0.25).toFixed(2)));
        const ch = mkChart('s1-chart', {
            type: 'line',
            data: {
                labels: zs,
                datasets: [
                    { label: 'f(z)', data: zs.map(z => Math.max(0, z)), borderColor: tc.accent, borderWidth: 2.2, pointRadius: 0 },
                    { label: 'Posisi z1', data: [], borderColor: tc.red, backgroundColor: tc.red, pointRadius: 6, showLine: false },
                ],
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                scales: {
                    x: { ticks: { color: tc.muted, maxTicksLimit: 7 }, grid: { color: tc.grid } },
                    y: { min: -1, max: 3, ticks: { color: tc.muted }, grid: { color: tc.grid } },
                },
            },
        });

        let pulsePhase = -1; // -1 idle, 0..1 forward, 1..2 backward
        const draw = () => {
            const elX1 = document.getElementById('s1-x1');
            if (!elX1) { cleanup(); return; }
            const x1 = Number(elX1.value);
            const x2 = Number(document.getElementById('s1-x2').value);
            const act = document.getElementById('s1-act').value;
            const y = Number(document.getElementById('s1-y').value);
            document.getElementById('s1-x1-val').textContent = x1.toFixed(1);
            document.getElementById('s1-x2-val').textContent = x2.toFixed(1);

            const z1 = 0.5 * x1 - 0.2 * x2 + 0.1;
            const z2 = -0.4 * x1 + 0.6 * x2;
            const alpha = act === 'leaky' ? 0.1 : 0;
            const f = z => (z > 0 ? z : alpha * z);
            const df = z => (z > 0 ? 1 : alpha);
            const a1 = f(z1), a2 = f(z2);
            const z3 = 0.7 * a1 - 0.5 * a2 + 0.2;
            const a3 = sig(z3);
            const d3 = a3 - y;
            const d1_1 = (0.7 * d3) * df(z1), d1_2 = (-0.5 * d3) * df(z2);

            const nX1 = { x: 75, y: 78 }, nX2 = { x: 75, y: 184 };
            const nA1 = { x: 255, y: 78 }, nA2 = { x: 255, y: 184 };
            const nY  = { x: 435, y: 131 };
            const e1 = [
                { a: nX1, b: nA1, w: '0.5', lx: 165, ly: 66 },
                { a: nX2, b: nA1, w: '-0.2', lx: 132, ly: 112 },
                { a: nX1, b: nA2, w: '-0.4', lx: 132, ly: 152 },
                { a: nX2, b: nA2, w: '0.6', lx: 165, ly: 198 },
            ];
            const e2 = [
                { a: nA1, b: nY, w: '0.7', lx: 348, ly: 92 },
                { a: nA2, b: nY, w: '-0.5', lx: 348, ly: 172 },
            ];

            let pulses = '';
            if (pulsePhase >= 0 && pulsePhase < 1) {
                const sub = pulsePhase < 0.5 ? pulsePhase * 2 : (pulsePhase - 0.5) * 2;
                const list = pulsePhase < 0.5 ? e1 : e2;
                pulses = list.map(e => `<circle cx="${(e.a.x + (e.b.x - e.a.x) * sub).toFixed(1)}" cy="${(e.a.y + (e.b.y - e.a.y) * sub).toFixed(1)}" r="6" fill="var(--accent)"/>`).join('');
            } else if (pulsePhase >= 1 && pulsePhase <= 2) {
                const p = pulsePhase - 1;
                const sub = p < 0.5 ? p * 2 : (p - 0.5) * 2;
                const list = p < 0.5 ? e2 : e1;
                pulses = list.map(e => `<circle cx="${(e.b.x + (e.a.x - e.b.x) * sub).toFixed(1)}" cy="${(e.b.y + (e.a.y - e.b.y) * sub).toFixed(1)}" r="6" fill="var(--red)"/>`).join('');
            }

            const renderE = (list, col) => list.map(e => `
                <line x1="${e.a.x}" y1="${e.a.y}" x2="${e.b.x}" y2="${e.b.y}" stroke="${col}" stroke-width="2.2"/>
                <rect x="${e.lx - 17}" y="${e.ly - 9}" width="34" height="16" rx="4" fill="var(--bg-code)" stroke="var(--border)"/>
                <text x="${e.lx}" y="${e.ly + 2.5}" fill="var(--amber)" font-size="10" font-weight="700" text-anchor="middle">${e.w}</text>
            `).join('');

            document.getElementById('s1-svg-wrap').innerHTML = `
            <svg viewBox="0 0 510 250" class="arch-svg" style="min-width:360px;">
                ${renderE(e1, pulsePhase >= 1.5 ? 'var(--red)' : 'var(--accent)')}
                ${renderE(e2, (pulsePhase >= 1 && pulsePhase < 1.5) ? 'var(--red)' : 'var(--green)')}
                ${pulses}
                <circle cx="${nX1.x}" cy="${nX1.y}" r="24" fill="var(--bg-card)" stroke="var(--accent)" stroke-width="2"/>
                <text x="${nX1.x}" y="${nX1.y + 4}" fill="var(--text)" font-size="11.5" font-weight="700" text-anchor="middle">x1=${x1.toFixed(1)}</text>
                <circle cx="${nX2.x}" cy="${nX2.y}" r="24" fill="var(--bg-card)" stroke="var(--accent)" stroke-width="2"/>
                <text x="${nX2.x}" y="${nX2.y + 4}" fill="var(--text)" font-size="11.5" font-weight="700" text-anchor="middle">x2=${x2.toFixed(1)}</text>
                <circle cx="${nA1.x}" cy="${nA1.y}" r="28" fill="var(--bg-card)" stroke="${df(z1) === 0 ? 'var(--red)' : 'var(--green)'}" stroke-width="2.2"/>
                <text x="${nA1.x}" y="${nA1.y - 2}" fill="var(--text)" font-size="11" font-weight="700" text-anchor="middle">a1=${a1.toFixed(2)}</text>
                <text x="${nA1.x}" y="${nA1.y + 12}" fill="var(--red)" font-size="9.5" text-anchor="middle">d=${d1_1.toFixed(2)}</text>
                <circle cx="${nA2.x}" cy="${nA2.y}" r="28" fill="var(--bg-card)" stroke="${df(z2) === 0 ? 'var(--red)' : 'var(--green)'}" stroke-width="2.2"/>
                <text x="${nA2.x}" y="${nA2.y - 2}" fill="var(--text)" font-size="11" font-weight="700" text-anchor="middle">a2=${a2.toFixed(2)}</text>
                <text x="${nA2.x}" y="${nA2.y + 12}" fill="var(--red)" font-size="9.5" text-anchor="middle">d=${d1_2.toFixed(2)}</text>
                <circle cx="${nY.x}" cy="${nY.y}" r="33" fill="var(--bg-card)" stroke="var(--amber)" stroke-width="2.5"/>
                <text x="${nY.x}" y="${nY.y - 2}" fill="var(--text)" font-size="11" font-weight="700" text-anchor="middle">y^=${a3.toFixed(3)}</text>
                <text x="${nY.x}" y="${nY.y + 13}" fill="var(--red)" font-size="10" font-weight="700" text-anchor="middle">d2=${d3.toFixed(3)}</text>
            </svg>`;

            if (ch) {
                ch.data.datasets[0].data = zs.map(z => (z > 0 ? z : alpha * z));
                const nearestIdx = zs.reduce((best, z, idx) => Math.abs(z - z1) < Math.abs(zs[best] - z1) ? idx : best, 0);
                ch.data.datasets[1].data = zs.map((_, idx) => (idx === nearestIdx ? Number(a1.toFixed(3)) : null));
                ch.update('none');
            }
            setReadout('s1-readout', `<strong>Hasil Live:</strong> $z_1=${z1.toFixed(2)}\\;(f^\\prime=${df(z1)}),\\; z_2=${z2.toFixed(2)}\\;(f^\\prime=${df(z2)}) \\implies \\hat{y}=${a3.toFixed(4)},\\; \\delta^{[2]}=${d3.toFixed(4)},\\; \\boldsymbol{\\delta}^{[1]}=[${d1_1.toFixed(4)},\\; ${d1_2.toFixed(4)}]^T$.`);
        };
        ['s1-x1', 's1-x2', 's1-act', 's1-y'].forEach(id => document.getElementById(id).addEventListener('input', draw));
        document.getElementById('s1-pulse-btn').addEventListener('click', () => {
            while (animTimers.length) clearInterval(animTimers.pop());
            pulsePhase = 0;
            const t = setInterval(() => {
                if (!document.getElementById('s1-x1')) { clearInterval(t); return; }
                pulsePhase += 0.06;
                if (pulsePhase > 2.02) {
                    pulsePhase = -1;
                    clearInterval(t);
                }
                draw();
            }, 40);
            animTimers.push(t);
        });
        draw();
    }

    // ---------------- M02 ----------------
    function mountM02(host) {
        host.innerHTML = `
        <div class="sim-lab-card">
            <div class="sim-lab-head">
                <div>
                    <div class="arch-title">Simulasi M02: Konvergensi GD vs Momentum vs AdamW &amp; Inverted Dropout</div>
                    <div class="arch-sub">Bandingkan laju penurunan loss ketiga optimizer pada permukaan kurva melengkung dan lihat skala Inverted Dropout.</div>
                </div>
            </div>
            <div class="sim-ctrl-grid">
                ${ctrlSlider('s2-eta', 'Learning Rate (eta)', 0.05, 0.45, 0.05, 0.2)}
                ${ctrlSlider('s2-beta', 'Momentum (beta1)', 0.0, 0.95, 0.05, 0.8)}
                ${ctrlSlider('s2-drop', 'Dropout Rate (p)', 0.0, 0.7, 0.05, 0.2)}
            </div>
            <div class="sim-vis-box">
                <div class="sim-vis-title">Trajektori Loss 20 Langkah (GD Polos vs Momentum vs AdamW)</div>
                <div class="arch-canvas-wrap" style="height:220px;"><canvas id="s2-chart"></canvas></div>
            </div>
            <div id="s2-readout" class="cek-box mt-12"></div>
        </div>`;
        const tc = themeColors();
        const ch = mkChart('s2-chart', {
            type: 'line',
            data: {
                labels: Array.from({ length: 20 }, (_, i) => `S${i + 1}`),
                datasets: [
                    { label: 'GD Polos', data: [], borderColor: tc.red, borderWidth: 2, tension: 0.2 },
                    { label: 'Momentum', data: [], borderColor: tc.amber, borderWidth: 2.2, tension: 0.2 },
                    { label: 'AdamW (Bias-Corrected)', data: [], borderColor: tc.green, borderWidth: 2.6, tension: 0.2 },
                ],
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                scales: {
                    x: { ticks: { color: tc.muted }, grid: { color: tc.grid } },
                    y: { min: 0, ticks: { color: tc.muted }, grid: { color: tc.grid } },
                },
            },
        });
        const draw = () => {
            const eta = Number(document.getElementById('s2-eta').value);
            const beta = Number(document.getElementById('s2-beta').value);
            const drop = Number(document.getElementById('s2-drop').value);
            document.getElementById('s2-eta-val').textContent = eta.toFixed(2);
            document.getElementById('s2-beta-val').textContent = beta.toFixed(2);
            document.getElementById('s2-drop-val').textContent = drop.toFixed(2);

            // Simulasi loss f(x,y) = 0.2x^2 + 2.2y^2
            const simOpt = (mode) => {
                let x = 3.0, y = 1.5, mx = 0, my = 0, vx = 0, vy = 0;
                const hist = [];
                for (let t = 1; t <= 20; t++) {
                    const loss = 0.2 * x * x + 2.2 * y * y;
                    hist.push(Number(loss.toFixed(4)));
                    const gx = 0.4 * x, gy = 4.4 * y;
                    if (mode === 'gd') {
                        x -= eta * gx * 0.35; y -= eta * gy * 0.35;
                    } else if (mode === 'mom') {
                        mx = beta * mx + (1 - beta) * gx; my = beta * my + (1 - beta) * gy;
                        x -= eta * mx * 0.7; y -= eta * my * 0.7;
                    } else {
                        mx = beta * mx + (1 - beta) * gx; my = beta * my + (1 - beta) * gy;
                        vx = 0.99 * vx + 0.01 * gx * gx; vy = 0.99 * vy + 0.01 * gy * gy;
                        const mhx = mx / (1 - Math.pow(Math.max(0.01, beta), t));
                        const mhy = my / (1 - Math.pow(Math.max(0.01, beta), t));
                        const vhx = vx / (1 - Math.pow(0.99, t));
                        const vhy = vy / (1 - Math.pow(0.99, t));
                        x -= eta * mhx / (Math.sqrt(vhx) + 1e-4);
                        y -= eta * mhy / (Math.sqrt(vhy) + 1e-4);
                    }
                }
                return hist;
            };
            const lGd = simOpt('gd'), lMom = simOpt('mom'), lAdm = simOpt('adam');
            if (ch) {
                ch.data.datasets[0].data = lGd;
                ch.data.datasets[1].data = lMom;
                ch.data.datasets[2].data = lAdm;
                ch.update('none');
            }
            const invScale = 1 / Math.max(0.01, 1 - drop);
            setReadout('s2-readout', `<strong>Loss Akhir (Step 20):</strong> GD=${lGd[19].toFixed(4)} | Momentum=${lMom[19].toFixed(4)} | AdamW=${lAdm[19].toFixed(4)}.<br><strong>Inverted Dropout ($p=${drop.toFixed(2)}$):</strong> neuron aktif dikali $\\frac{1}{1-p} = ${invScale.toFixed(4)}\\times$ selama training agar ekspektasi sinyal tetap sama.`);
        };
        ['s2-eta', 's2-beta', 's2-drop'].forEach(id => document.getElementById(id).addEventListener('input', draw));
        draw();
    }

    // ---------------- M03 ----------------
    function mountM03(host) {
        host.innerHTML = `
        <div class="sim-lab-card">
            <div class="sim-lab-head">
                <div>
                    <div class="arch-title">Simulasi M03: Jendela Geser Conv2D, Receptive Field &amp; Dimensi Output</div>
                    <div class="arch-sub">Geser filter 3x3 di atas citra 4x4 dan ubah Padding/Stride/Dilasi untuk menghitung dimensi dan RF seketika!</div>
                </div>
            </div>
            <div class="sim-ctrl-grid">
                ${ctrlSlider('s3-pos', 'Posisi Geser Filter (0..3)', 0, 3, 1, 0)}
                ${ctrlSlider('s3-h', 'Ukuran Input H', 4, 32, 1, 15)}
                ${ctrlSlider('s3-d', 'Dilasi D', 1, 3, 1, 1)}
                ${ctrlSlider('s3-s', 'Stride S', 1, 3, 1, 1)}
                ${ctrlSlider('s3-p', 'Padding P', 0, 3, 1, 0)}
            </div>
            <div class="sim-vis-box">
                <div class="sim-vis-title">Visualisasi Konvolusi 4x4 &rarr; 2x2 &rarr; MaxPool 1x1 (Ala Video M03)</div>
                <div id="s3-svg-wrap" class="arch-svg-wrap"></div>
            </div>
            <div id="s3-readout" class="cek-box mt-12"></div>
        </div>`;

        const img = [[1, 0, 2, 1], [0, 1, 1, 0], [2, 1, 0, 1], [1, 2, 1, 0]];
        const ker = [[1, 0, -1], [1, 0, -1], [0, 1, 0]];
        const convVal = (r0, c0) => {
            let s = 1;
            for (let kr = 0; kr < 3; kr++) for (let kc = 0; kc < 3; kc++) s += img[r0 + kr][c0 + kc] * ker[kr][kc];
            return Math.max(0, s);
        };
        const out = [[convVal(0, 0), convVal(0, 1)], [convVal(1, 0), convVal(1, 1)]];
        const maxPool = Math.max(out[0][0], out[0][1], out[1][0], out[1][1]);

        const draw = () => {
            const pos = Number(document.getElementById('s3-pos').value);
            const H = Number(document.getElementById('s3-h').value);
            const D = Number(document.getElementById('s3-d').value);
            const S = Number(document.getElementById('s3-s').value);
            const P = Number(document.getElementById('s3-p').value);
            document.getElementById('s3-pos-val').textContent = pos;
            document.getElementById('s3-h-val').textContent = H;
            document.getElementById('s3-d-val').textContent = D;
            document.getElementById('s3-s-val').textContent = S;
            document.getElementById('s3-p-val').textContent = P;

            const r0 = Math.floor(pos / 2), c0 = pos % 2;
            let cells = '';
            for (let r = 0; r < 4; r++) {
                for (let c = 0; c < 4; c++) {
                    const inside = (r >= r0 && r < r0 + 3 && c >= c0 && c < c0 + 3);
                    cells += `<rect x="${25 + c * 34}" y="${42 + r * 34}" width="32" height="32" rx="4" fill="${inside ? 'var(--accent-soft)' : 'var(--bg-card)'}" stroke="${inside ? 'var(--accent)' : 'var(--border)'}"/>`;
                    cells += `<text x="${41 + c * 34}" y="${62 + r * 34}" fill="var(--text)" font-size="12" font-weight="700" text-anchor="middle">${img[r][c]}</text>`;
                }
            }
            let outCells = '';
            for (let r = 0; r < 2; r++) {
                for (let c = 0; c < 2; c++) {
                    const active = (r === r0 && c === c0);
                    outCells += `<rect x="${245 + c * 42}" y="${74 + r * 42}" width="38" height="38" rx="6" fill="${active ? 'var(--green-soft)' : 'var(--bg-card)'}" stroke="${active ? 'var(--green)' : 'var(--border)'}" stroke-width="${active ? 2.2 : 1}"/>`;
                    outCells += `<text x="${264 + c * 42}" y="${98 + r * 42}" fill="var(--text)" font-size="13" font-weight="700" text-anchor="middle">${out[r][c]}</text>`;
                }
            }

            document.getElementById('s3-svg-wrap').innerHTML = `
            <svg viewBox="0 0 510 205" class="arch-svg" style="min-width:360px;">
                <text x="92" y="26" fill="var(--text)" font-size="12" font-weight="700" text-anchor="middle">Input [4x4] (Jendela 3x3 Aktif)</text>
                ${cells}
                <path d="M 172 108 L 228 108" stroke="var(--accent)" stroke-width="2.2" marker-end="none"/>
                <text x="200" y="98" fill="var(--accent)" font-size="10.5" font-weight="700" text-anchor="middle">+ReLU</text>
                <text x="284" y="56" fill="var(--green)" font-size="12" font-weight="700" text-anchor="middle">Conv Out [2x2]</text>
                ${outCells}
                <path d="M 340 112 L 386 112" stroke="var(--amber)" stroke-width="2.2"/>
                <text x="363" y="102" fill="var(--amber)" font-size="10" font-weight="700" text-anchor="middle">MaxPool</text>
                <rect x="396" y="88" width="54" height="54" rx="8" fill="var(--amber-soft)" stroke="var(--amber)" stroke-width="2"/>
                <text x="423" y="121" fill="var(--text)" font-size="17" font-weight="800" text-anchor="middle">${maxPool}</text>
                <text x="423" y="76" fill="var(--amber)" font-size="11.5" font-weight="700" text-anchor="middle">Out [1x1]</text>
            </svg>`;

            const Keff = D * 2 + 1;
            const O = Math.floor((H + 2 * P - Keff) / S) + 1;
            const rf2 = 1 + (3 - 1) * 1 + D * (3 - 1) * S;
            setReadout('s3-readout', `<strong>Posisi (${r0},${c0}) ReLU Output = ${out[r0][c0]}.</strong><br><strong>Kalkulator Lapisan ($K=3$):</strong> $K_{\\text{eff}} = ${D}(3-1)+1 = ${Keff}$, Output spasial $O = \\lfloor(${H}+2\\cdot${P}-${Keff})/${S}\\rfloor + 1 = ${O}$, Receptive Field setelah lapis ke-2 ($S_1=${S}, D_2=${D}$) $= ${rf2}\\times ${rf2}$.`);
        };
        ['s3-pos', 's3-h', 's3-d', 's3-s', 's3-p'].forEach(id => document.getElementById(id).addEventListener('input', draw));
        draw();
    }

    // ---------------- M04 ----------------
    function mountM04(host) {
        host.innerHTML = `
        <div class="sim-lab-card">
            <div class="sim-lab-head">
                <div>
                    <div class="arch-title">Simulasi M04: Peluruhan Gradien RNN vs Memori LSTM &amp; Collapsing CTC</div>
                    <div class="arch-sub">Lihat perbedaan $\\rho^t$ (Vanilla RNN) vs $f_t^t$ (LSTM) seiring panjang kalimat $T$, dan uji penyusutan jalur CTC secara langsung.</div>
                </div>
            </div>
            <div class="sim-ctrl-grid">
                ${ctrlSlider('s4-rho', 'Skala Bobot W_hh (rho)', 0.50, 1.20, 0.05, 0.75)}
                ${ctrlSlider('s4-ft', 'Forget Gate LSTM (f_t)', 0.40, 0.98, 0.02, 0.94)}
                <div class="sim-ctrl-item">
                    <div style="font-size:12px;margin-bottom:4px;">Jalur Frame CTC (pakai e untuk blank)</div>
                    <input type="text" id="s4-ctc" value="b-o-e-o-o-k" style="padding:5px 8px;font-size:12.5px;">
                </div>
            </div>
            <div class="sim-vis-box">
                <div class="sim-vis-title">Sisa Sinyal Gradien / Memori Selama T = 1..16 Langkah</div>
                <div class="arch-canvas-wrap" style="height:210px;"><canvas id="s4-chart"></canvas></div>
            </div>
            <div id="s4-readout" class="cek-box mt-12"></div>
        </div>`;

        const tc = themeColors();
        const ts = Array.from({ length: 16 }, (_, i) => i + 1);
        const ch = mkChart('s4-chart', {
            type: 'line',
            data: {
                labels: ts.map(t => `t=${t}`),
                datasets: [
                    { label: 'Vanilla RNN (rho^t)', data: [], borderColor: tc.red, borderWidth: 2.2, tension: 0.2 },
                    { label: 'LSTM Cell (f_t^t)', data: [], borderColor: tc.green, borderWidth: 2.5, tension: 0.2 },
                ],
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                scales: {
                    x: { ticks: { color: tc.muted }, grid: { color: tc.grid } },
                    y: { min: 0, suggestedMax: 2.0, ticks: { color: tc.muted }, grid: { color: tc.grid } },
                },
            },
        });

        const draw = () => {
            const rho = Number(document.getElementById('s4-rho').value);
            const ft = Number(document.getElementById('s4-ft').value);
            const raw = (document.getElementById('s4-ctc').value || '').trim();
            document.getElementById('s4-rho-val').textContent = rho.toFixed(2);
            document.getElementById('s4-ft-val').textContent = ft.toFixed(2);

            const rnn = ts.map(t => Number(Math.min(5, Math.pow(rho, t)).toFixed(4)));
            const lstm = ts.map(t => Number(Math.pow(ft, t).toFixed(4)));
            if (ch) {
                ch.data.datasets[0].data = rnn;
                ch.data.datasets[1].data = lstm;
                ch.update('none');
            }
            const tokens = raw.replace(/-/g, '').split('');
            const dedup = [];
            tokens.forEach(tok => { if (!dedup.length || dedup[dedup.length - 1] !== tok) dedup.push(tok); });
            const collapsed = dedup.filter(t => t !== 'e' && t !== 'ε' && t !== '_').join('');
            setReadout('s4-readout', `<strong>Pada $t=16$:</strong> Vanilla RNN $= ${Math.pow(rho, 16).toFixed(4)}$ (${rho < 1 ? 'Vanishing!' : (rho > 1 ? 'Exploding!' : 'Stabil')}) vs LSTM $= ${Math.pow(ft, 16).toFixed(4)}$.<br><strong>Collapsing CTC:</strong> <code>${esc(raw)}</code> &rarr; (1) gabung kembar: <code>${esc(dedup.join('-'))}</code> &rarr; (2) buang blank <code>e</code>: <strong><code>"${esc(collapsed)}"</code></strong>.`);
        };
        ['s4-rho', 's4-ft', 's4-ctc'].forEach(id => document.getElementById(id).addEventListener('input', draw));
        draw();
    }

    // ---------------- M05 ----------------
    function mountM05(host) {
        host.innerHTML = `
        <div class="sim-lab-card">
            <div class="sim-lab-head">
                <div>
                    <div class="arch-title">Simulasi M05: Heatmap Causal Attention &amp; Perbandingan KV-Cache MHA vs GQA vs MQA</div>
                    <div class="arch-sub">Atur skala skor attention, nyalakan/matikan Causal Mask, dan lihat penghematan memori KV-Cache secara langsung.</div>
                </div>
            </div>
            <div class="sim-ctrl-grid">
                ${ctrlSlider('s5-dk', 'Dimensi d_k (Skala 1/sqrt(d_k))', 1, 64, 1, 2)}
                ${ctrlSlider('s5-n', 'Panjang Konteks n', 512, 16384, 512, 4096)}
                <div class="sim-ctrl-item">
                    <div style="font-size:12px;margin-bottom:4px;">Mode Masking Attention</div>
                    <select id="s5-mask" style="width:100%;padding:5px 8px;font-size:12px;"><option value="causal" selected>Causal Mask (GPT Decoder)</option><option value="full">Bidirectional Penuh (BERT Encoder)</option></select>
                </div>
            </div>
            <div class="sim-vis-grid">
                <div class="sim-vis-box">
                    <div class="sim-vis-title">Matriks Bobot Attention 3x3 (Terskala)</div>
                    <div id="s5-svg-wrap" class="arch-svg-wrap"></div>
                </div>
                <div class="sim-vis-box">
                    <div class="sim-vis-title">Memori KV-Cache (GiB, L=32, d=4096, FP16)</div>
                    <div class="arch-canvas-wrap"><canvas id="s5-chart"></canvas></div>
                </div>
            </div>
            <div id="s5-readout" class="cek-box mt-12"></div>
        </div>`;

        const tc = themeColors();
        const ch = mkChart('s5-chart', {
            type: 'bar',
            data: {
                labels: ['MHA (H_kv=32)', 'GQA-8 (H_kv=8)', 'MQA (H_kv=1)'],
                datasets: [{ label: 'KV-Cache (GiB)', data: [2.0, 0.5, 0.0625], backgroundColor: [tc.red, tc.accent, tc.green], borderRadius: 6 }],
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { ticks: { color: tc.text, font: { size: 11 } }, grid: { display: false } },
                    y: { min: 0, ticks: { color: tc.muted }, grid: { color: tc.grid } },
                },
            },
        });

        const rawScores = [[2.0, 3.5, 1.0], [1.2, 2.8, 4.0], [0.5, 1.8, 3.2]];
        const toks = ['Saya', 'suka', 'AI'];
        const draw = () => {
            const dk = Number(document.getElementById('s5-dk').value);
            const n = Number(document.getElementById('s5-n').value);
            const mask = document.getElementById('s5-mask').value;
            document.getElementById('s5-dk-val').textContent = dk;
            document.getElementById('s5-n-val').textContent = n;

            const invSqrt = 1 / Math.sqrt(dk);
            const probs = rawScores.map((row, r) => {
                const scaled = row.map((v, c) => (mask === 'causal' && c > r) ? -Infinity : v * invSqrt);
                const mx = Math.max(...scaled);
                const exps = scaled.map(v => (v === -Infinity ? 0 : Math.exp(v - mx)));
                const sum = exps.reduce((a, b) => a + b, 0);
                return exps.map(e => e / sum);
            });

            let grid = '';
            for (let r = 0; r < 3; r++) {
                grid += `<text x="64" y="${74 + r * 44}" fill="var(--text)" font-size="11.5" font-weight="700" text-anchor="end">${toks[r]}</text>`;
                grid += `<text x="${98 + r * 84}" y="42" fill="var(--text)" font-size="11.5" font-weight="700" text-anchor="middle">${toks[r]}</text>`;
                for (let c = 0; c < 3; c++) {
                    const p = probs[r][c];
                    const masked = (mask === 'causal' && c > r);
                    grid += `<rect x="${68 + c * 84}" y="${50 + r * 44}" width="76" height="38" rx="6" fill="var(--accent)" fill-opacity="${masked ? 0.05 : (0.12 + p * 0.78).toFixed(2)}" stroke="${masked ? 'var(--border)' : 'var(--accent)'}"/>`;
                    grid += `<text x="${106 + c * 84}" y="${73 + r * 44}" fill="var(--text)" font-size="12" font-weight="700" text-anchor="middle">${masked ? '0 (-inf)' : p.toFixed(3)}</text>`;
                }
            }
            document.getElementById('s5-svg-wrap').innerHTML = `<svg viewBox="0 0 340 195" class="arch-svg" style="min-width:290px;">${grid}</svg>`;

            const mhaGiB = (2 * 32 * n * 4096 * 2) / (1024 ** 3);
            const gqaGiB = mhaGiB / 4;
            const mqaGiB = mhaGiB / 32;
            if (ch) {
                ch.data.datasets[0].data = [Number(mhaGiB.toFixed(3)), Number(gqaGiB.toFixed(3)), Number(mqaGiB.toFixed(4))];
                ch.update('none');
            }
            setReadout('s5-readout', `<strong>Skala $1/\\sqrt{${dk}} = ${invSqrt.toFixed(4)}$</strong> (${mask === 'causal' ? 'segitiga atas diblokir $-\\infty$' : 'semua token saling melihat'}). Pada $n=${n}$: MHA = <strong>${mhaGiB.toFixed(2)} GiB</strong> vs GQA = <strong>${gqaGiB.toFixed(2)} GiB</strong> vs MQA = <strong>${mqaGiB.toFixed(3)} GiB</strong>.`);
        };
        ['s5-dk', 's5-n', 's5-mask'].forEach(id => document.getElementById(id).addEventListener('input', draw));
        draw();
    }

    // ---------------- M06 ----------------
    function mountM06(host) {
        host.innerHTML = `
        <div class="sim-lab-card">
            <div class="sim-lab-head">
                <div>
                    <div class="arch-title">Simulasi M06: Lonceng Gaussian VAE (Reparameterisasi) &amp; Jadwal Noise DDPM</div>
                    <div class="arch-sub">Atur mean $\\mu$, simpangan $\\sigma$, serta langkah waktu difusi $t$ untuk melihat keseimbangan sinyal vs noise secara langsung.</div>
                </div>
            </div>
            <div class="sim-ctrl-grid">
                ${ctrlSlider('s6-mu', 'VAE Mean (mu)', -2.0, 2.0, 0.2, 0.6)}
                ${ctrlSlider('s6-sig', 'VAE Std (sigma)', 0.3, 1.8, 0.1, 0.7)}
                ${ctrlSlider('s6-eps', 'Noise Acak (eps)', -2.0, 2.0, 0.2, 0.5)}
                ${ctrlSlider('s6-t', 'Langkah Difusi DDPM t', 0, 1000, 50, 400)}
            </div>
            <div class="sim-vis-grid">
                <div class="sim-vis-box">
                    <div class="sim-vis-title">Distribusi Laten q(z|x) vs Prior N(0,1)</div>
                    <div class="arch-canvas-wrap"><canvas id="s6-chart"></canvas></div>
                </div>
                <div class="sim-vis-box">
                    <div class="sim-vis-title">Peluruhan Gambar DDPM pada Langkah t (Ala Video M06)</div>
                    <div id="s6-svg-wrap" class="arch-svg-wrap"></div>
                </div>
            </div>
            <div id="s6-readout" class="cek-box mt-12"></div>
        </div>`;

        const tc = themeColors();
        const xs = Array.from({ length: 41 }, (_, i) => Number((-4 + i * 0.2).toFixed(1)));
        const gauss = (x, m, s) => Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI));
        const ch = mkChart('s6-chart', {
            type: 'line',
            data: {
                labels: xs,
                datasets: [
                    { label: 'Prior N(0,1)', data: xs.map(x => Number(gauss(x, 0, 1).toFixed(4))), borderColor: tc.muted, borderDash: [4, 4], borderWidth: 1.8, pointRadius: 0 },
                    { label: 'Encoder q(z|x)', data: [], borderColor: tc.accent, backgroundColor: tc.accent + '22', fill: true, borderWidth: 2.4, pointRadius: 0 },
                ],
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                scales: {
                    x: { ticks: { color: tc.muted, maxTicksLimit: 9 }, grid: { color: tc.grid } },
                    y: { min: 0, suggestedMax: 0.7, ticks: { color: tc.muted }, grid: { color: tc.grid } },
                },
            },
        });

        const baseGrid = [[0, 1, 1, 1, 1, 0], [1, 0, 1, 1, 0, 1], [1, 1, 1, 1, 1, 1], [1, 0, 0, 0, 0, 1], [1, 1, 0, 0, 1, 1], [0, 1, 1, 1, 1, 0]];
        const noisePattern = [[0.2, -0.8, 0.5, -0.4, 0.9, -0.2], [-0.6, 0.7, -0.3, 0.8, -0.5, 0.4], [0.4, -0.9, 0.2, -0.7, 0.6, -0.1], [-0.5, 0.3, -0.6, 0.9, -0.4, 0.7], [0.8, -0.2, 0.4, -0.5, 0.1, -0.8], [-0.3, 0.6, -0.7, 0.2, -0.9, 0.5]];

        const draw = () => {
            const mu = Number(document.getElementById('s6-mu').value);
            const sigV = Number(document.getElementById('s6-sig').value);
            const eps = Number(document.getElementById('s6-eps').value);
            const t = Number(document.getElementById('s6-t').value);
            document.getElementById('s6-mu-val').textContent = mu.toFixed(1);
            document.getElementById('s6-sig-val').textContent = sigV.toFixed(1);
            document.getElementById('s6-eps-val').textContent = eps.toFixed(1);
            document.getElementById('s6-t-val').textContent = t;

            if (ch) {
                ch.data.datasets[1].data = xs.map(x => Number(gauss(x, mu, sigV).toFixed(4)));
                ch.update('none');
            }
            const z = mu + sigV * eps;
            const kl = -0.5 * (1 + Math.log(sigV * sigV) - mu * mu - sigV * sigV);
            const aBar = Math.max(0.01, Math.cos((t / 1000) * (Math.PI / 2)) ** 2);
            const sSig = Math.sqrt(aBar), sNoi = Math.sqrt(1 - aBar);

            let cells = '';
            for (let r = 0; r < 6; r++) {
                for (let c = 0; c < 6; c++) {
                    const val = Math.max(0, Math.min(1, sSig * baseGrid[r][c] + sNoi * (0.5 + 0.5 * noisePattern[r][c])));
                    const alpha = (0.15 + 0.85 * val).toFixed(2);
                    cells += `<rect x="${92 + c * 28}" y="${32 + r * 28}" width="26" height="26" rx="4" fill="var(--accent)" fill-opacity="${alpha}" stroke="var(--border)"/>`;
                }
            }
            document.getElementById('s6-svg-wrap').innerHTML = `
            <svg viewBox="0 0 360 220" class="arch-svg" style="min-width:280px;">
                ${cells}
                <text x="176" y="212" fill="var(--text)" font-size="11.5" font-weight="700" text-anchor="middle">Sinyal ${sSig.toFixed(2)} * x_0 + Noise ${sNoi.toFixed(2)} * eps</text>
            </svg>`;
            setReadout('s6-readout', `<strong>VAE:</strong> $z = ${mu.toFixed(1)} + (${sigV.toFixed(1)})(${eps.toFixed(1)}) = ${z.toFixed(4)}$, $D_{\\text{KL}} = ${kl.toFixed(4)}$.<br><strong>DDPM ($t=${t}$):</strong> $\\bar{\\alpha}_t \\approx ${aBar.toFixed(4)}$ ($\\sqrt{\\bar{\\alpha}_t}=${sSig.toFixed(3)},\\; \\sqrt{1-\\bar{\\alpha}_t}=${sNoi.toFixed(3)}$).`);
        };
        ['s6-mu', 's6-sig', 's6-eps', 's6-t'].forEach(id => document.getElementById(id).addEventListener('input', draw));
        draw();
    }

    // ---------------- M07 ----------------
    function mountM07(host) {
        host.innerHTML = `
        <div class="sim-lab-card">
            <div class="sim-lab-head">
                <div>
                    <div class="arch-title">Simulasi M07: Efisiensi VRAM LoRA/QLoRA &amp; Kurva Loss Alignment DPO</div>
                    <div class="arch-sub">Bandingkan kebutuhan memori GPU saat training Full Fine-Tuning vs LoRA vs QLoRA dan lihat fungsi loss DPO!</div>
                </div>
            </div>
            <div class="sim-ctrl-grid">
                ${ctrlSlider('s7-b', 'Ukuran LLM (Miliar Param)', 1, 70, 1, 7)}
                ${ctrlSlider('s7-r', 'Rank LoRA (r)', 4, 64, 4, 16)}
                ${ctrlSlider('s7-beta', 'DPO beta', 0.05, 0.50, 0.05, 0.10)}
            </div>
            <div class="sim-vis-grid">
                <div class="sim-vis-box">
                    <div class="sim-vis-title">Estimasi Minimum VRAM Bobot + Optimizer (GB)</div>
                    <div class="arch-canvas-wrap"><canvas id="s7-chart1"></canvas></div>
                </div>
                <div class="sim-vis-box">
                    <div class="sim-vis-title">Kurva Loss DPO terhadap Margin Preferensi</div>
                    <div class="arch-canvas-wrap"><canvas id="s7-chart2"></canvas></div>
                </div>
            </div>
            <div id="s7-readout" class="cek-box mt-12"></div>
        </div>`;

        const tc = themeColors();
        const ch1 = mkChart('s7-chart1', {
            type: 'bar',
            data: {
                labels: ['Full AdamW', 'LoRA FP16', 'QLoRA NF4'],
                datasets: [{ label: 'Memori (GB)', data: [112, 14.5, 4.0], backgroundColor: [tc.red, tc.accent, tc.green], borderRadius: 6 }],
            },
            options: {
                responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
                scales: { x: { ticks: { color: tc.text } }, y: { min: 0, ticks: { color: tc.muted }, grid: { color: tc.grid } } },
            },
        });
        const margins = [-3, -2, -1, 0, 1, 2, 3, 4];
        const ch2 = mkChart('s7-chart2', {
            type: 'line',
            data: {
                labels: margins,
                datasets: [{ label: 'Loss DPO', data: [], borderColor: tc.purple, borderWidth: 2.5, tension: 0.25 }],
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                scales: { x: { ticks: { color: tc.muted } }, y: { min: 0, ticks: { color: tc.muted }, grid: { color: tc.grid } } },
            },
        });

        const draw = () => {
            const B = Number(document.getElementById('s7-b').value);
            const r = Number(document.getElementById('s7-r').value);
            const beta = Number(document.getElementById('s7-beta').value);
            document.getElementById('s7-b-val').textContent = `${B}B`;
            document.getElementById('s7-r-val').textContent = r;
            document.getElementById('s7-beta-val').textContent = beta.toFixed(2);

            const loraParamsM = (B * 0.0012 * (r / 16)) * 1000; // approx Millions
            const fullGB = B * 16;
            const loraGB = B * 2 + (loraParamsM * 16) / 1000;
            const qloraGB = B * 0.5 + (loraParamsM * 16) / 1000;
            if (ch1) {
                ch1.data.datasets[0].data = [Number(fullGB.toFixed(1)), Number(loraGB.toFixed(2)), Number(qloraGB.toFixed(2))];
                ch1.update('none');
            }
            if (ch2) {
                ch2.data.datasets[0].data = margins.map(m => Number((-Math.log(sig(beta * m))).toFixed(4)));
                ch2.update('none');
            }
            setReadout('s7-readout', `<strong>Model ${B}B (Rank $r=${r}$):</strong> Full AdamW $\\approx ${fullGB.toFixed(1)}\\text{ GB}$, LoRA FP16 $\\approx ${loraGB.toFixed(2)}\\text{ GB}$, QLoRA 4-bit $\\approx ${qloraGB.toFixed(2)}\\text{ GB}$ (hemat $${(fullGB / qloraGB).toFixed(1)}\\times$)!`);
        };
        ['s7-b', 's7-r', 's7-beta'].forEach(id => document.getElementById(id).addEventListener('input', draw));
        draw();
    }

    // ---------------- M08 ----------------
    function mountM08(host) {
        host.innerHTML = `
        <div class="sim-lab-card">
            <div class="sim-lab-head">
                <div>
                    <div class="arch-title">Simulasi M08: Skala Mamba O(n) vs Transformer O(n&sup2;) &amp; Interpolasi Lurus Flow Matching</div>
                    <div class="arch-sub">Geser waktu $t \\in [0, 1]$ untuk melihat perbedaan lintasan lurus Flow Matching melawan lintasan melengkung DDPM.</div>
                </div>
            </div>
            <div class="sim-ctrl-grid">
                ${ctrlSlider('s8-n', 'Panjang Konteks Maks (K)', 2, 32, 2, 16)}
                ${ctrlSlider('s8-t', 'Flow Matching t', 0.0, 1.0, 0.05, 0.4)}
            </div>
            <div class="sim-vis-grid">
                <div class="sim-vis-box">
                    <div class="sim-vis-title">Kompleksitas Operasi (Juta Ops per Head)</div>
                    <div class="arch-canvas-wrap"><canvas id="s8-chart"></canvas></div>
                </div>
                <div class="sim-vis-box">
                    <div class="sim-vis-title">Flow Matching OT Path vs Jalur Melengkung DDPM</div>
                    <div id="s8-svg-wrap" class="arch-svg-wrap"></div>
                </div>
            </div>
            <div id="s8-readout" class="cek-box mt-12"></div>
        </div>`;

        const tc = themeColors();
        const ch = mkChart('s8-chart', {
            type: 'line',
            data: {
                labels: [],
                datasets: [
                    { label: 'Attention O(n^2 d)', data: [], borderColor: tc.red, borderWidth: 2.3 },
                    { label: 'Mamba / Linear O(n d^2)', data: [], borderColor: tc.green, borderWidth: 2.5 },
                ],
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                scales: { x: { ticks: { color: tc.muted } }, y: { min: 0, ticks: { color: tc.muted }, grid: { color: tc.grid } } },
            },
        });

        const draw = () => {
            const maxK = Number(document.getElementById('s8-n').value);
            const t = Number(document.getElementById('s8-t').value);
            document.getElementById('s8-n-val').textContent = `${maxK}K`;
            document.getElementById('s8-t-val').textContent = t.toFixed(2);

            const ks = Array.from({ length: 8 }, (_, i) => Math.round(((i + 1) / 8) * maxK));
            const d = 64;
            if (ch) {
                ch.data.labels = ks.map(k => `${k}K`);
                ch.data.datasets[0].data = ks.map(k => Number(((k * 1024) ** 2 * d / 1e6).toFixed(1)));
                ch.data.datasets[1].data = ks.map(k => Number(((k * 1024) * d * d * 2 / 1e6).toFixed(1)));
                ch.update('none');
            }
            const x0 = { x: 60, y: 155 }, x1 = { x: 300, y: 45 };
            const fx = x0.x + t * (x1.x - x0.x), fy = x0.y + t * (x1.y - x0.y);
            const cx = (1 - t) * (1 - t) * x0.x + 2 * (1 - t) * t * 255 + t * t * x1.x;
            const cy = (1 - t) * (1 - t) * x0.y + 2 * (1 - t) * t * 185 + t * t * x1.y;
            document.getElementById('s8-svg-wrap').innerHTML = `
            <svg viewBox="0 0 360 205" class="arch-svg" style="min-width:280px;">
                <path d="M ${x0.x} ${x0.y} Q 255 185 ${x1.x} ${x1.y}" fill="none" stroke="var(--amber)" stroke-width="2.5" stroke-dasharray="5 4"/>
                <line x1="${x0.x}" y1="${x0.y}" x2="${x1.x}" y2="${x1.y}" stroke="var(--green)" stroke-width="3"/>
                <circle cx="${x0.x}" cy="${x0.y}" r="6" fill="var(--muted)"/>
                <text x="${x0.x}" y="176" fill="var(--muted)" font-size="11" font-weight="700" text-anchor="middle">x_0 (Noise)</text>
                <circle cx="${x1.x}" cy="${x1.y}" r="6" fill="var(--accent)"/>
                <text x="${x1.x}" y="32" fill="var(--accent)" font-size="11" font-weight="700" text-anchor="middle">x_1 (Data)</text>
                <circle cx="${fx.toFixed(1)}" cy="${fy.toFixed(1)}" r="7" fill="var(--green)"/>
                <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="6" fill="var(--amber)"/>
                <text x="180" y="196" fill="var(--green)" font-size="11" font-weight="700" text-anchor="middle">Garis Lurus Flow (t=${t.toFixed(2)}) vs Kurva DDPM</text>
            </svg>`;

            const xt0 = (1 - t) * 2.0 + t * 0.5, xt1 = (1 - t) * (-1.0) + t * 1.5;
            setReadout('s8-readout', `<strong>Pada $t=${t.toFixed(2)}$:</strong> Posisi OT-path $\\mathbf{x}_t = [${xt0.toFixed(3)},\\; ${xt1.toFixed(3)}]^T$ dengan kecepatan konstan $\\mathbf{u}_t = [-1.5,\\; 2.5]^T$. Pada konteks $${maxK}\\text{K}$, rasio speedup Linear/Mamba mencapai $\\sim ${Math.round((maxK * 1024) / (2 * 64))}\\times$!`);
        };
        ['s8-n', 's8-t'].forEach(id => document.getElementById(id).addEventListener('input', draw));
        draw();
    }

    // ---------------- M09 ----------------
    function mountM09(host) {
        host.innerHTML = `
        <div class="sim-lab-card">
            <div class="sim-lab-head">
                <div>
                    <div class="arch-title">Simulasi M09: Confusion Matrix Interaktif (Data Timpang) &amp; Rincian VRAM Training</div>
                    <div class="arch-sub">Lihat bagaimana akurasi bisa tampak tinggi (menipu) saat TN besar, serta rincian 16B/param pada Mixed Precision AdamW.</div>
                </div>
            </div>
            <div class="sim-ctrl-grid">
                ${ctrlSlider('s9-tp', 'TP (Benar Positif)', 0, 50, 1, 3)}
                ${ctrlSlider('s9-fp', 'FP (Alarm Palsu)', 0, 50, 1, 2)}
                ${ctrlSlider('s9-fn', 'FN (Terlewat)', 0, 50, 1, 2)}
                ${ctrlSlider('s9-tn', 'TN (Benar Negatif)', 10, 300, 5, 95)}
            </div>
            <div class="sim-vis-grid">
                <div class="sim-vis-box">
                    <div class="sim-vis-title">Metrik Klasifikasi (Accuracy vs Precision/Recall/F1)</div>
                    <div class="arch-canvas-wrap"><canvas id="s9-chart1"></canvas></div>
                </div>
                <div class="sim-vis-box">
                    <div class="sim-vis-title">Pecahan 16 Byte/Param AdamW Mixed Precision</div>
                    <div class="arch-canvas-wrap"><canvas id="s9-chart2"></canvas></div>
                </div>
            </div>
            <div id="s9-readout" class="cek-box mt-12"></div>
        </div>`;

        const tc = themeColors();
        const ch1 = mkChart('s9-chart1', {
            type: 'bar',
            data: {
                labels: ['Accuracy', 'Precision', 'Recall', 'F1-Positif', 'Macro-F1'],
                datasets: [{ label: 'Skor', data: [0.96, 0.6, 0.6, 0.6, 0.79], backgroundColor: [tc.muted, tc.accent, tc.amber, tc.green, tc.purple], borderRadius: 6 }],
            },
            options: {
                responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
                scales: { x: { ticks: { color: tc.text, font: { size: 11 } } }, y: { min: 0, max: 1, ticks: { color: tc.muted }, grid: { color: tc.grid } } },
            },
        });
        mkChart('s9-chart2', {
            type: 'doughnut',
            data: {
                labels: ['Bobot FP16 (2B)', 'Gradien FP16 (2B)', 'Master FP32 (4B)', 'Adam m (4B)', 'Adam v (4B)'],
                datasets: [{ data: [2, 2, 4, 4, 4], backgroundColor: [tc.accent, tc.green, tc.amber, tc.purple, tc.red] }],
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { position: 'right', labels: { color: tc.text, boxWidth: 12, font: { size: 11 } } } },
            },
        });

        const draw = () => {
            const tp = Number(document.getElementById('s9-tp').value);
            const fp = Number(document.getElementById('s9-fp').value);
            const fn = Number(document.getElementById('s9-fn').value);
            const tn = Number(document.getElementById('s9-tn').value);
            document.getElementById('s9-tp-val').textContent = tp;
            document.getElementById('s9-fp-val').textContent = fp;
            document.getElementById('s9-fn-val').textContent = fn;
            document.getElementById('s9-tn-val').textContent = tn;

            const tot = Math.max(1, tp + fp + fn + tn);
            const acc = (tp + tn) / tot;
            const p = tp + fp > 0 ? tp / (tp + fp) : 0;
            const r = tp + fn > 0 ? tp / (tp + fn) : 0;
            const f1 = (p + r) > 0 ? (2 * p * r) / (p + r) : 0;
            const pn = tn + fn > 0 ? tn / (tn + fn) : 0;
            const rn = tn + fp > 0 ? tn / (tn + fp) : 0;
            const f1n = (pn + rn) > 0 ? (2 * pn * rn) / (pn + rn) : 0;
            const mf1 = 0.5 * (f1 + f1n);

            if (ch1) {
                ch1.data.datasets[0].data = [acc, p, r, f1, mf1].map(v => Number(v.toFixed(4)));
                ch1.update('none');
            }
            setReadout('s9-readout', `<strong>Total Sampel $n=${tot}$:</strong> $\\text{Acc}=${acc.toFixed(4)},\\; P=${p.toFixed(4)},\\; R=${r.toFixed(4)},\\; F_1=${f1.toFixed(4)},\\; \\text{Macro-}F_1=${mf1.toFixed(4)}$. Perhatikan jika $\\text{TN}$ sangat besar, Accuracy tampak tinggi walau $F_1$ kelas positif rendah!`);
        };
        ['s9-tp', 's9-fp', 's9-fn', 's9-tn'].forEach(id => document.getElementById(id).addEventListener('input', draw));
        draw();
    }

    // ---------------- M10_EXTRA (PML+) ----------------
    function mountM10(host) {
        host.innerHTML = `
        <div class="sim-lab-card">
            <div class="sim-lab-head">
                <div>
                    <div class="arch-title">Simulasi PML+: Konvergensi Rantai Markov (RL) &amp; Length Regulator FastSpeech</div>
                    <div class="arch-sub">Atur peluang transisi rantai Markov untuk melihat konvergensi menuju distribusi stasioner $\\pi^*$ dan durasi fonem TTS!</div>
                </div>
            </div>
            <div class="sim-ctrl-grid">
                ${ctrlSlider('s10-a', 'P(S1 -> S2)', 0.05, 0.90, 0.05, 0.30)}
                ${ctrlSlider('s10-b', 'P(S2 -> S1)', 0.05, 0.90, 0.05, 0.40)}
                ${ctrlSlider('s10-d1', 'Durasi Fonem a', 1, 4, 1, 2)}
                ${ctrlSlider('s10-d2', 'Durasi Fonem b', 1, 4, 1, 3)}
                ${ctrlSlider('s10-d3', 'Durasi Fonem c', 1, 4, 1, 1)}
            </div>
            <div class="sim-vis-grid">
                <div class="sim-vis-box">
                    <div class="sim-vis-title">Evolusi Probabilitas State pi^(t) Menuju Stasioner pi*</div>
                    <div class="arch-canvas-wrap"><canvas id="s10-chart"></canvas></div>
                </div>
                <div class="sim-vis-box">
                    <div class="sim-vis-title">Ekspansi Paralel Length Regulator (FastSpeech)</div>
                    <div id="s10-svg-wrap" class="arch-svg-wrap"></div>
                </div>
            </div>
            <div id="s10-readout" class="cek-box mt-12"></div>
        </div>`;

        const tc = themeColors();
        const ch = mkChart('s10-chart', {
            type: 'line',
            data: {
                labels: Array.from({ length: 12 }, (_, i) => `t=${i}`),
                datasets: [
                    { label: 'Peluang State 1 (pi_1)', data: [], borderColor: tc.accent, borderWidth: 2.4 },
                    { label: 'Peluang State 2 (pi_2)', data: [], borderColor: tc.amber, borderWidth: 2.4 },
                ],
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                scales: { x: { ticks: { color: tc.muted } }, y: { min: 0, max: 1, ticks: { color: tc.muted }, grid: { color: tc.grid } } },
            },
        });

        const draw = () => {
            const a = Number(document.getElementById('s10-a').value);
            const b = Number(document.getElementById('s10-b').value);
            const d1 = Number(document.getElementById('s10-d1').value);
            const d2 = Number(document.getElementById('s10-d2').value);
            const d3 = Number(document.getElementById('s10-d3').value);
            document.getElementById('s10-a-val').textContent = a.toFixed(2);
            document.getElementById('s10-b-val').textContent = b.toFixed(2);
            document.getElementById('s10-d1-val').textContent = d1;
            document.getElementById('s10-d2-val').textContent = d2;
            document.getElementById('s10-d3-val').textContent = d3;

            let p1 = 1.0, p2 = 0.0;
            const s1 = [], s2 = [];
            for (let t = 0; t < 12; t++) {
                s1.push(Number(p1.toFixed(4))); s2.push(Number(p2.toFixed(4)));
                const np1 = p1 * (1 - a) + p2 * b;
                const np2 = p1 * a + p2 * (1 - b);
                p1 = np1; p2 = np2;
            }
            if (ch) {
                ch.data.datasets[0].data = s1;
                ch.data.datasets[1].data = s2;
                ch.update('none');
            }
            const pi1Star = b / (a + b), pi2Star = a / (a + b);
            const expanded = [...Array(d1).fill('a'), ...Array(d2).fill('b'), ...Array(d3).fill('c')];
            const boxW = Math.min(34, Math.floor(310 / Math.max(1, expanded.length)) - 3);
            const colMap = { a: 'var(--accent)', b: 'var(--green)', c: 'var(--amber)' };
            let expRects = '';
            expanded.forEach((ph, idx) => {
                const bx = 20 + idx * (boxW + 3);
                expRects += `<rect x="${bx}" y="112" width="${boxW}" height="38" rx="5" fill="${colMap[ph]}" fill-opacity="0.24" stroke="${colMap[ph]}" stroke-width="1.5"/>`;
                expRects += `<text x="${bx + boxW / 2}" y="135" fill="var(--text)" font-size="12" font-weight="700" text-anchor="middle">${ph}</text>`;
            });

            document.getElementById('s10-svg-wrap').innerHTML = `
            <svg viewBox="0 0 360 185" class="arch-svg" style="min-width:290px;">
                <text x="180" y="20" fill="var(--muted)" font-size="11" font-weight="700" text-anchor="middle">Input Fonem [U=3]: [a (x${d1}), b (x${d2}), c (x${d3})]</text>
                <rect x="75" y="30" width="60" height="32" rx="6" fill="var(--accent-soft)" stroke="var(--accent)"/><text x="105" y="50" fill="var(--text)" font-size="12" font-weight="700" text-anchor="middle">a</text>
                <rect x="150" y="30" width="60" height="32" rx="6" fill="var(--green-soft)" stroke="var(--green)"/><text x="180" y="50" fill="var(--text)" font-size="12" font-weight="700" text-anchor="middle">b</text>
                <rect x="225" y="30" width="60" height="32" rx="6" fill="var(--amber-soft)" stroke="var(--amber)"/><text x="255" y="50" fill="var(--text)" font-size="12" font-weight="700" text-anchor="middle">c</text>
                <text x="180" y="92" fill="var(--accent)" font-size="11.5" font-weight="700" text-anchor="middle">&darr; Length Regulator &rarr; Mel-Frame Output T = ${expanded.length}</text>
                ${expRects}
            </svg>`;
            setReadout('s10-readout', `<strong>Distribusi Stasioner Teoretis $\\pi^*$:</strong> $[${pi1Star.toFixed(4)},\\; ${pi2Star.toFixed(4)}]$.<br><strong>Length Regulator:</strong> $U=3$ fonem dipanjangkan paralel menjadi $T = ${d1}+${d2}+${d3} = ${expanded.length}$ frame Mel-spektrogram!`);
        };
        ['s10-a', 's10-b', 's10-d1', 's10-d2', 's10-d3'].forEach(id => document.getElementById(id).addEventListener('input', draw));
        draw();
    }

    const MOUNTERS = {
        M00: mountM00, M01: mountM01, M02: mountM02, M03: mountM03, M04: mountM04,
        M05: mountM05, M06: mountM06, M07: mountM07, M08: mountM08, M09: mountM09,
        M10_EXTRA: mountM10,
    };

    let lastCtx = null;

    function mount(hostEl, modId) {
        if (!hostEl) return;
        cleanup();
        lastCtx = { hostEl, modId };
        const fn = MOUNTERS[modId] || mountM00;
        fn(hostEl);
        typeset(hostEl);
    }

    function refreshTheme() {
        if (lastCtx && document.body.contains(lastCtx.hostEl)) {
            mount(lastCtx.hostEl, lastCtx.modId);
        }
    }

    window.DLModuleSimulators = { mount, refreshTheme, cleanup };
})();
