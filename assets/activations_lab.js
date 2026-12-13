/*
 * DL-Forge Menu 11: Eksplorasi Fungsi Aktivasi, Turunan & Contoh Pemodelan
 * Menggunakan Chart.js lokal + KaTeX (bebas error & responsif dark/light/mobile).
 */
window.DLActivationsLab = (() => {
    let activeChart = null;
    let activeId = 'sigmoid';
    let currentZ = 0.8;
    let currentAlpha = 0.1;
    let initNin = 512;
    let initNout = 256;
    let initAlpha = 0.1;
    let initLayers = 12;

    const ACTIVATIONS = [
        {
            id: 'sigmoid',
            name: 'Sigmoid',
            badge: 'Output Biner · Gate RNN',
            badgeCls: 'badge-info',
            formula: '$\\sigma(z) = \\frac{1}{1 + e^{-z}}$',
            derivFormula: '$\\sigma^\\prime(z) = \\sigma(z)(1 - \\sigma(z))$',
            range: '$(0,\\; 1)$',
            maxDeriv: '$0.2500$ (di $z=0$)',
            hasAlpha: false,
            fn: (z) => 1 / (1 + Math.exp(-z)),
            df: (z) => {
                const s = 1 / (1 + Math.exp(-z));
                return s * (1 - s);
            },
            useCase: 'Lapisan output klasifikasi biner (mengubah logit menjadi probabilitas), serta gerbang (<em>gate</em>) lupa/input/output pada LSTM dan GRU.',
            pitfall: 'Maksimum turunan hanya $0.25$: jika ditumpuk di banyak hidden layer, gradien menyusut eksponensial ($0.25^L \\to 0$, <em>vanishing gradient</em>). Selain itu outputnya tidak berpusat di nol.',
            modelTip: 'Pasangkan dengan <em>Binary Cross-Entropy</em> agar $\\sigma(1-\\sigma)$ saling mencoret dan gradien logitnya sederhana: $\\frac{\\partial L}{\\partial z} = \\hat{p} - y$.',
        },
        {
            id: 'tanh',
            name: 'Tanh',
            badge: 'Zero-Centered · LSTM Cell',
            badgeCls: 'badge-ekstra',
            formula: '$\\tanh(z) = \\frac{e^z - e^{-z}}{e^z + e^{-z}} = 2\\sigma(2z) - 1$',
            derivFormula: '$\\tanh^\\prime(z) = 1 - \\tanh^2(z)$',
            range: '$(-1,\\; 1)$',
            maxDeriv: '$1.0000$ (di $z=0$)',
            hasAlpha: false,
            fn: (z) => Math.tanh(z),
            df: (z) => {
                const t = Math.tanh(z);
                return 1 - t * t;
            },
            useCase: 'Hidden layer RNN/LSTM (<em>candidate cell state</em> $g_t$) dan model sekuensial klasik yang membutuhkan output simetris positif–negatif.',
            pitfall: 'Tetap mengalami saturasi (turunan mendekati $0$) saat $|z| > 3$, sehingga tetap butuh inisialisasi <strong>Xavier</strong> ($\\text{Var}(W) = \\frac{2}{n_{\\text{in}} + n_{\\text{out}}}$).',
            modelTip: 'Pada $z \\approx 0$, turunannya $4\\times$ lebih besar dari Sigmoid ($1.0$ vs $0.25$) dan rata-rata aktivasinya mendekati $0$ sehingga <em>zig-zag</em> GD berkurang.',
        },
        {
            id: 'relu',
            name: 'ReLU',
            badge: 'Standar MLP & CNN',
            badgeCls: 'badge-low',
            formula: '$\\text{ReLU}(z) = \\max(0,\\; z)$',
            derivFormula: '$\\text{ReLU}^\\prime(z) = \\begin{cases} 1, & z > 0 \\\\ 0, & z < 0 \\end{cases}$',
            range: '$[0,\\; +\\infty)$',
            maxDeriv: '$1.0000$ (untuk semua $z > 0$)',
            hasAlpha: false,
            fn: (z) => Math.max(0, z),
            df: (z) => (z > 0 ? 1 : 0),
            useCase: 'Aktivasi baku pada hampir semua MLP dan CNN (VGG, ResNet, U-Net) karena komputasi sangat cepat dan tidak jenuh di sisi positif.',
            pitfall: '<strong>Dying ReLU:</strong> jika bias/bobot mendorong $z \\le 0$ untuk semua sampel, turunan menjadi $0$ dan neuron tidak pernah bangkit lagi.',
            modelTip: 'Karena separuh sinyal negatif dinolkan, pakai inisialisasi <strong>He</strong> ($\\text{Var}(W) = \\frac{2}{n_{\\text{in}}}$) agar varians aktivasi tetap terjaga.',
        },
        {
            id: 'leaky_relu',
            name: 'Leaky ReLU',
            badge: 'Anti Dying ReLU',
            badgeCls: 'badge-low',
            formula: '$f(z) = \\max(\\alpha z,\\; z)$',
            derivFormula: '$f^\\prime(z) = \\begin{cases} 1, & z > 0 \\\\ \\alpha, & z < 0 \\end{cases}$',
            range: '$(-\\infty,\\; +\\infty)$',
            maxDeriv: '$1.0000$ ($z>0$), $\\alpha$ ($z<0$)',
            hasAlpha: true,
            fn: (z, alpha) => (z >= 0 ? z : alpha * z),
            df: (z, alpha) => (z > 0 ? 1 : alpha),
            useCase: 'Diskriminator GAN (DCGAN) dan CNN dalam yang rawan neuron mati saat memakai ReLU standar.',
            pitfall: 'Nilai $\\alpha$ perlu dipilih (umumnya $0.01$ atau $0.1$–$0.2$); sisi negatifnya tetap linear dan patah di $z=0$.',
            modelTip: 'Dengan $\\alpha = 0.1$, gradien sisi negatif tidak nol melainkan tetap mengalir sebesar $0.1$ sehingga neuron mati bisa pulih.',
        },
        {
            id: 'elu',
            name: 'ELU',
            badge: 'Halus di Nol',
            badgeCls: 'badge-med',
            formula: '$f(z) = \\begin{cases} z, & z > 0 \\\\ \\alpha(e^z - 1), & z \\le 0 \\end{cases}$',
            derivFormula: '$f^\\prime(z) = \\begin{cases} 1, & z > 0 \\\\ \\alpha e^z = f(z) + \\alpha, & z \\le 0 \\end{cases}$',
            range: '$(-\\alpha,\\; +\\infty)$',
            maxDeriv: '$1.0000$ (untuk $z \\ge 0$)',
            hasAlpha: true,
            fn: (z, alpha) => (z > 0 ? z : alpha * (Math.exp(z) - 1)),
            df: (z, alpha) => (z > 0 ? 1 : alpha * Math.exp(z)),
            useCase: 'Jaringan MLP/CNN sedang yang menginginkan aktivasi mulus ($C^1$ kontinu saat $\\alpha=1$) dan rata-rata lebih dekat ke nol.',
            pitfall: 'Lebih mahal secara komputasi daripada ReLU/LeakyReLU karena menghitung eksponensial $e^z$ untuk setiap elemen negatif.',
            modelTip: 'Saat $\\alpha = 1$, kurva dan turunannya tersambung mulus di $z=0$ ($f(0)=0,\\; f^\\prime(0)=1$).',
        },
        {
            id: 'gelu',
            name: 'GELU',
            badge: 'Standar Transformer (BERT/GPT/ViT)',
            badgeCls: 'badge-ekstra',
            formula: '$\\text{GELU}(z) = z\\,\\Phi(z) \\approx z\\,\\sigma(1.702z)$',
            derivFormula: '$\\text{GELU}^\\prime(z) \\approx \\sigma(1.702z) + 1.702z\\,\\sigma(1.702z)(1 - \\sigma(1.702z))$',
            range: '$[-0.1700,\\; +\\infty)$',
            maxDeriv: '$\\approx 1.129$ (di sekitar $z \\approx 1.2$)',
            hasAlpha: false,
            fn: (z) => z * (1 / (1 + Math.exp(-1.702 * z))),
            df: (z) => {
                const s = 1 / (1 + Math.exp(-1.702 * z));
                return s + 1.702 * z * s * (1 - s);
            },
            useCase: 'Blok FFN pada Transformer modern (BERT, GPT-2/3, ViT) karena membobot input berdasarkan probabilitas sebaran normalnya.',
            pitfall: 'Sedikit non-monoton di area negatif kecil ($z \\approx -0.75$); kurang hemat memori dibanding ReLU di perangkat edge.',
            modelTip: 'Bisa dibaca sebagai "dropout deterministik halus": makin besar $z$, makin dekat ke $z$; makin negatif $z$, makin mulus menuju $0$.',
        },
        {
            id: 'silu',
            name: 'SiLU / Swish',
            badge: 'Standar SwiGLU LLM (LLaMA)',
            badgeCls: 'badge-ekstra',
            formula: '$\\text{SiLU}(z) = z\\,\\sigma(z)$',
            derivFormula: '$\\text{SiLU}^\\prime(z) = \\sigma(z) + z\\,\\sigma(z)(1-\\sigma(z)) = \\text{SiLU}(z) + \\sigma(z)(1 - \\text{SiLU}(z))$',
            range: '$[-0.2785,\\; +\\infty)$',
            maxDeriv: '$\\approx 1.0998$ (di $z \\approx 2.4$)',
            hasAlpha: false,
            fn: (z) => z / (1 + Math.exp(-z)),
            df: (z) => {
                const s = 1 / (1 + Math.exp(-z));
                return s + z * s * (1 - s);
            },
            useCase: 'Komponen utama <em>SwiGLU FFN</em> di LLM modern (LLaMA, Mistral, Qwen) dan CNN efisien (EfficientNet).',
            pitfall: 'Membutuhkan operasi $\\sigma(z)$ sehingga sedikit lebih lambat dari ReLU murni pada perangkat tanpa akselerasi tensor.',
            modelTip: 'Dalam SwiGLU: $\\text{SwiGLU}(\\mathbf{x}) = (\\text{SiLU}(\\mathbf{x}\\mathbf{W}_{\\text{gate}}) \\odot \\mathbf{x}\\mathbf{W}_{\\text{up}})\\mathbf{W}_{\\text{down}}$.',
        },
        {
            id: 'softplus',
            name: 'Softplus',
            badge: 'Output Positif (Varians VAE)',
            badgeCls: 'badge-med',
            formula: '$\\text{Softplus}(z) = \\ln(1 + e^z)$',
            derivFormula: '$\\text{Softplus}^\\prime(z) = \\frac{e^z}{1 + e^z} = \\sigma(z)$',
            range: '$(0,\\; +\\infty)$',
            maxDeriv: '$1.0000$ (saat $z \\to +\\infty$)',
            hasAlpha: false,
            fn: (z) => (z > 20 ? z : Math.log1p(Math.exp(z))),
            df: (z) => 1 / (1 + Math.exp(-z)),
            useCase: 'Memprediksi parameter yang wajib positif murni seperti standar deviasi $\\sigma > 0$, laju Poisson, atau penalti halus pengganti ReLU.',
            pitfall: 'Jika $z$ sangat negatif ($z \\ll -10$), turunannya $\\sigma(z) \\to 0$ (rawan vanishing).',
            modelTip: 'Fakta favorit soal penurunan: <strong>turunan dari Softplus tepat sama dengan fungsi Sigmoid</strong>!',
        },
        {
            id: 'linear',
            name: 'Linear (Identity)',
            badge: 'Output Regresi',
            badgeCls: 'badge-info',
            formula: '$f(z) = z$',
            derivFormula: '$f^\\prime(z) = 1$',
            range: '$(-\\infty,\\; +\\infty)$',
            maxDeriv: '$1.0000$ (konstan)',
            hasAlpha: false,
            fn: (z) => z,
            df: () => 1,
            useCase: 'Lapisan output regresi (harga, suhu, koordinat bounding box) atau proyeksi linear ($\\mathbf{Q}, \\mathbf{K}, \\mathbf{V}$) sebelum aktivasi.',
            pitfall: 'Jika seluruh hidden layer memakai Linear tanpa aktivasi non-linear, jaringan 100 lapis tetap runtuh menjadi 1 fungsi garis lurus $(\\mathbf{W}_L\\cdots\\mathbf{W}_1)\\mathbf{x}$.',
            modelTip: 'Gunakan hanya pada lapisan output regresi atau jalur residual/proyeksi linear.',
        },
    ];

    function fmt4(v) {
        if (!Number.isFinite(v)) return '0.0000';
        return (Math.abs(v) < 0.00005 ? 0 : v).toFixed(4);
    }

    function getThemeColors() {
        const isLight = document.documentElement.getAttribute('data-theme') === 'light';
        return {
            text: isLight ? '#1f2328' : '#e6edf3',
            muted: isLight ? '#656d76' : '#8b949e',
            grid: isLight ? 'rgba(31,35,40,0.10)' : 'rgba(230,237,243,0.10)',
            zero: isLight ? 'rgba(31,35,40,0.32)' : 'rgba(230,237,243,0.28)',
            fnColor: isLight ? '#0969da' : '#58a6ff',
            dfColor: isLight ? '#9a6700' : '#f59e0b',
            ptColor: isLight ? '#cf222e' : '#f85149',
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
                ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code'],
            });
        }
    }

    function cleanup() {
        if (activeChart) {
            try { activeChart.destroy(); } catch {}
            activeChart = null;
        }
    }

    function getActive() {
        return ACTIVATIONS.find(a => a.id === activeId) || ACTIVATIONS[0];
    }

    function drawChart(container) {
        const canvas = container.querySelector('#act-lab-canvas');
        if (!canvas || typeof window.Chart !== 'function') return;
        cleanup();

        const act = getActive();
        const c = getThemeColors();
        const xs = [];
        const fVals = [];
        const dVals = [];
        for (let z = -5.0; z <= 5.001; z += 0.2) {
            const zr = Math.round(z * 10) / 10;
            xs.push(zr);
            fVals.push({ x: zr, y: Number(act.fn(zr, currentAlpha).toFixed(4)) });
            dVals.push({ x: zr, y: Number(act.df(zr, currentAlpha).toFixed(4)) });
        }

        const ptFx = { x: currentZ, y: Number(act.fn(currentZ, currentAlpha).toFixed(4)) };
        const ptDf = { x: currentZ, y: Number(act.df(currentZ, currentAlpha).toFixed(4)) };

        activeChart = new window.Chart(canvas.getContext('2d'), {
            type: 'line',
            data: {
                datasets: [
                    {
                        label: `f(z) — ${act.name}`,
                        data: fVals,
                        borderColor: c.fnColor,
                        backgroundColor: c.fnColor,
                        borderWidth: 2.6,
                        pointRadius: 0,
                        tension: act.id === 'relu' || act.id === 'leaky_relu' || act.id === 'linear' ? 0 : 0.25,
                    },
                    {
                        label: `f'(z) — Turunan`,
                        data: dVals,
                        borderColor: c.dfColor,
                        backgroundColor: c.dfColor,
                        borderWidth: 2.2,
                        borderDash: [6, 4],
                        pointRadius: 0,
                        tension: act.id === 'relu' || act.id === 'leaky_relu' ? 0 : 0.25,
                    },
                    {
                        label: `Titik z = ${currentZ.toFixed(1)}`,
                        data: [ptFx, ptDf],
                        borderColor: c.ptColor,
                        backgroundColor: c.ptColor,
                        showLine: false,
                        pointRadius: 6,
                        pointHoverRadius: 8,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: { duration: 120 },
                interaction: { mode: 'nearest', intersect: false },
                plugins: {
                    legend: {
                        labels: { color: c.text, font: { size: 12 } },
                    },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => `${ctx.dataset.label}: (${ctx.parsed.x.toFixed(1)}, ${ctx.parsed.y.toFixed(4)})`,
                        },
                    },
                },
                scales: {
                    x: {
                        type: 'linear',
                        min: -5,
                        max: 5,
                        title: { display: true, text: 'z (skor mentah / pre-aktivasi)', color: c.muted },
                        ticks: { color: c.muted, stepSize: 1 },
                        grid: {
                            color: (ctx) => (ctx.tick && ctx.tick.value === 0 ? c.zero : c.grid),
                        },
                    },
                    y: {
                        title: { display: true, text: "Nilai f(z) dan f'(z)", color: c.muted },
                        ticks: { color: c.muted },
                        grid: {
                            color: (ctx) => (ctx.tick && ctx.tick.value === 0 ? c.zero : c.grid),
                        },
                    },
                },
            },
        });
    }

    function updateReadout(container) {
        const act = getActive();
        const fx = act.fn(currentZ, currentAlpha);
        const dfx = act.df(currentZ, currentAlpha);
        const gradWarn = Math.abs(dfx) < 0.05
            ? '<span class="badge badge-high">Gradien Hampir Nol (Rawan Vanishing / Mati)</span>'
            : '<span class="badge badge-low">Aliran Gradien Aktif &amp; Sehat</span>';

        const rEl = container.querySelector('#act-live-readout');
        if (rEl) {
            rEl.innerHTML = `
                <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;">
                    <div><strong>$z = ${currentZ.toFixed(1)}$</strong></div>
                    <div>$f(z) = $ <code>${fmt4(fx)}</code></div>
                    <div>$f^\\prime(z) = $ <code>${fmt4(dfx)}</code></div>
                    ${gradWarn}
                </div>`;
            typeset(rEl);
        }
        const zLbl = container.querySelector('#act-z-val');
        if (zLbl) zLbl.textContent = currentZ.toFixed(1);
        const aLbl = container.querySelector('#act-alpha-val');
        if (aLbl) aLbl.textContent = currentAlpha.toFixed(2);
    }

    function renderHtml() {
        const act = getActive();
        return `
        <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:10px;">
                <div>
                    <span class="role-tag">[DOSEN + ASISTEN HITUNG]</span>
                    <h2 style="margin:6px 0 4px;">Peta Lengkap Fungsi Aktivasi, Turunan &amp; Contoh Pemodelan</h2>
                    <p class="muted" style="margin:0;font-size:13.5px;">Bandingkan kurva $f(z)$ vs $f^\\prime(z)$, uji sensitivitas gradien di berbagai nilai $z$, hafalkan tabel ringkasan ujian, dan pelajari 3 contoh pemodelan nyata langkah demi langkah.</p>
                </div>
                <span class="badge badge-info">${ACTIVATIONS.length} Aktivasi + Softmax</span>
            </div>

            <div class="tab-bar mt-12" id="act-selector-bar">
                ${ACTIVATIONS.map(a => `
                <button type="button" class="tab-pill ${a.id === act.id ? 'active' : ''}" data-act-pick="${a.id}">
                    ${a.name}
                </button>`).join('')}
            </div>

            <div class="grid-2 mt-16">
                <div class="card" style="padding:14px;background:var(--bg-code);">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                        <h3 style="margin:0;">Grafik Interaktif $f(z)$ vs $f^\\prime(z)$</h3>
                        <span class="badge ${act.badgeCls}">${act.badge}</span>
                    </div>
                    <div style="position:relative;height:270px;width:100%;">
                        <canvas id="act-lab-canvas"></canvas>
                    </div>
                    <div class="mt-12" style="display:flex;gap:14px;flex-wrap:wrap;align-items:center;">
                        <label style="flex:1;min-width:190px;margin:0;">
                            Geser input $z$: <strong id="act-z-val">${currentZ.toFixed(1)}</strong>
                            <input type="range" id="act-z-slider" min="-5" max="5" step="0.1" value="${currentZ}" style="margin-top:4px;accent-color:var(--accent);">
                        </label>
                        ${act.hasAlpha ? `
                        <label style="flex:1;min-width:160px;margin:0;">
                            Slope/Skala $\\alpha$: <strong id="act-alpha-val">${currentAlpha.toFixed(2)}</strong>
                            <input type="range" id="act-alpha-slider" min="0.01" max="1" step="0.01" value="${currentAlpha}" style="margin-top:4px;accent-color:var(--green);">
                        </label>` : ''}
                    </div>
                    <div id="act-live-readout" class="cek-box mt-12"></div>
                </div>

                <div class="card" style="padding:14px;background:var(--bg-code);">
                    <h3 style="margin:0 0 10px;">Kartu Rumus &amp; Sifat: ${act.name}</h3>
                    <div class="formula-card" style="margin-bottom:10px;">
                        <div class="formula-card-title">Fungsi Aktivasi $f(z)$</div>
                        <div style="font-size:15px;">${act.formula}</div>
                    </div>
                    <div class="formula-card" style="margin-bottom:10px;">
                        <div class="formula-card-title">Turunan Pertama $f^\\prime(z)$ (Wajib Backprop)</div>
                        <div style="font-size:15px;">${act.derivFormula}</div>
                    </div>
                    <div class="grid-2" style="gap:10px;">
                        <div class="formula-card">
                            <div class="formula-card-title">Rentang Output</div>
                            <div>${act.range}</div>
                        </div>
                        <div class="formula-card">
                            <div class="formula-card-title">Maksimum $f^\\prime(z)$</div>
                            <div>${act.maxDeriv}</div>
                        </div>
                    </div>
                    <div class="cek-box mt-12"><strong>Kapan Dipakai:</strong> ${act.useCase}</div>
                    <div class="cek-box" style="border-left-color:var(--red);background:var(--red-soft);"><strong>Jebakan / Kapan Gagal:</strong> ${act.pitfall}</div>
                    <div class="sma-bridge-box mt-12" style="margin-top:10px;">
                        <div class="sma-bridge-title">Tips Pemodelan &amp; Ujian Tulis</div>
                        ${act.modelTip}
                    </div>
                </div>
            </div>
        </div>

        <div class="card mt-16">
            <h3 style="margin-top:0;">Tabel Rangkuman Semua Fungsi Aktivasi &amp; Turunan (Siap Hafal)</h3>
            <div style="overflow-x:auto;">
                <table>
                    <thead>
                        <tr>
                            <th>Aktivasi</th>
                            <th>Rumus $f(z)$</th>
                            <th>Turunan $f^\\prime(z)$</th>
                            <th>Rentang</th>
                            <th>Pemakaian Utama</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${ACTIVATIONS.map(a => `
                        <tr>
                            <td><strong>${a.name}</strong><br><span class="badge ${a.badgeCls}" style="margin-top:3px;">${a.badge}</span></td>
                            <td>${a.formula}</td>
                            <td>${a.derivFormula}</td>
                            <td>${a.range}</td>
                            <td style="font-size:12.8px;">${a.useCase}</td>
                        </tr>`).join('')}
                        <tr>
                            <td><strong>Softmax</strong><br><span class="badge badge-info" style="margin-top:3px;">Output Multi-Kelas &amp; Attention</span></td>
                            <td>$p_i = \\frac{e^{z_i}}{\\sum_j e^{z_j}}$</td>
                            <td>$\\frac{\\partial p_i}{\\partial z_k} = p_i(\\delta_{ik} - p_k)$<br><span class="muted">(+ CE: $\\frac{\\partial L}{\\partial z_i} = p_i - y_i$)</span></td>
                            <td>$p_i \\in (0,1)$, $\\sum p_i = 1$</td>
                            <td style="font-size:12.8px;">Klasifikasi $K$ kelas dan pembobotan skor perhatian (<em>Attention weights</em>) di Transformer.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>

        <div class="card mt-16">
            <span class="role-tag">[CONTOH PEMODELAN NYATA]</span>
            <h3 style="margin:6px 0 4px;">3 Contoh Pemodelan: Memilih &amp; Menghitung Aktivasi pada Jaringan Nyata</h3>
            <p class="muted" style="font-size:13px;margin-top:0;">Menjawab kenapa jaringan dalam butuh aktivasi non-linear dan bagaimana angka mengalir saat dimodelkan di kertas ujian.</p>

            <div class="extra-ex-card" style="margin-top:12px;">
                <h4>Model 1: Mengapa Garis Lurus Gagal di XOR &amp; Solusi MLP (ReLU + Sigmoid)</h4>
                <p><strong>Masalah Pemodelan:</strong> Diberikan 4 titik XOR: $(0,0)\\to 0$, $(0,1)\\to 1$, $(1,0)\\to 1$, $(1,1)\\to 0$. Satu neuron linear/Sigmoid tidak dapat menarik 1 garis lurus yang memisahkan titik diagonal tersebut. Kita modelkan <strong>MLP 2-lapis</strong>: 2 neuron hidden <strong>ReLU</strong> ($\\mathbf{W}^{[1]} = \\begin{bmatrix} 1 & 1 \\\\ 1 & 1 \\end{bmatrix}$, $\\mathbf{b}^{[1]} = \\begin{bmatrix} 0 \\\\ -1 \\end{bmatrix}$) diikuti 1 output <strong>Sigmoid</strong> ($\\mathbf{W}^{[2]} = [2,\\; -4]$, $b^{[2]} = -1$).</p>
                <div class="card mt-12" style="padding:10px 14px;background:var(--bg-code);">
                    <div class="step-line">L1 (Titik $\\mathbf{x}=[0,0]^T$): $\\mathbf{z}^{[1]} = [0,\\; -1]^T \\xrightarrow{\\text{ReLU}} \\mathbf{a}^{[1]} = [0,\\; 0]^T \\implies z^{[2]} = -1 \\implies \\sigma(-1) = 0.2689 < 0.5$ (Kelas $0$) <span class="dim-pill dim-scalar">[skalar]</span></div>
                    <div class="step-line">L2 (Titik $\\mathbf{x}=[0,1]^T$): $\\mathbf{z}^{[1]} = [1,\\; 0]^T \\xrightarrow{\\text{ReLU}} \\mathbf{a}^{[1]} = [1,\\; 0]^T \\implies z^{[2]} = 2(1)-4(0)-1 = +1 \\implies \\sigma(+1) = 0.7311 \\ge 0.5$ (Kelas $1$) <span class="dim-pill dim-scalar">[skalar]</span></div>
                    <div class="step-line">L3 (Titik $\\mathbf{x}=[1,0]^T$): $\\mathbf{z}^{[1]} = [1,\\; 0]^T \\xrightarrow{\\text{ReLU}} \\mathbf{a}^{[1]} = [1,\\; 0]^T \\implies z^{[2]} = +1 \\implies \\sigma(+1) = 0.7311 \\ge 0.5$ (Kelas $1$) <span class="dim-pill dim-scalar">[skalar]</span></div>
                    <div class="step-line">L4 (Titik $\\mathbf{x}=[1,1]^T$): $\\mathbf{z}^{[1]} = [2,\\; 1]^T \\xrightarrow{\\text{ReLU}} \\mathbf{a}^{[1]} = [2,\\; 1]^T \\implies z^{[2]} = 2(2)-4(1)-1 = -1 \\implies \\sigma(-1) = 0.2689 < 0.5$ (Kelas $0$) <span class="dim-pill dim-scalar">[skalar]</span></div>
                </div>
                <div class="cek-box"><strong>Inti Pemodelan:</strong> Neuron hidden ke-1 berfungsi sebagai gerbang <code>OR</code>, neuron hidden ke-2 menyala khusus di $(1,1)$ (<code>AND</code>), dan bobot $-4$ mengurangkan keduanya sehingga tercipta pemisah non-linear sempurna!</div>
            </div>

            <div class="extra-ex-card">
                <h4>Model 2: Satu Layer Linear yang Sama Dipakai untuk Regresi vs Klasifikasi 3 Kelas (Softmax)</h4>
                <p><strong>Masalah Pemodelan:</strong> Diketahui keluaran linear $\\mathbf{z} = [2.0,\\; 1.0,\\; 0.0]^T$ (Tabel bantu: $e^2=7.3891,\\; e^1=2.7183,\\; e^0=1.0000$). Bandingkan cara membaca &amp; menghitung gradiennya bila target bertipe kontinu vs label one-hot $\\mathbf{y} = [0,\\; 1,\\; 0]^T$:</p>
                <div class="card mt-12" style="padding:10px 14px;background:var(--bg-code);">
                    <div class="step-line">L1 (Jika Regresi — pakai Linear): $\\hat{\\mathbf{y}} = f(\\mathbf{z}) = [2.0000,\\; 1.0000,\\; 0.0000]^T$ dengan $f^\\prime(z_i)=1$ <span class="dim-pill dim-col">[vektor kolom 3 &times; 1]</span></div>
                    <div class="step-line">L2 (Jika Klasifikasi — pakai Softmax): $S = 7.3891 + 2.7183 + 1.0000 = 11.1074$ <span class="dim-pill dim-scalar">[skalar]</span></div>
                    <div class="step-line">L3 (Probabilitas Softmax): $\\mathbf{p} = \\frac{1}{11.1074}[7.3891,\\; 2.7183,\\; 1.0000]^T = [0.6652,\\; 0.2447,\\; 0.0900]^T$ <span class="dim-pill dim-col">[vektor kolom 3 &times; 1]</span></div>
                    <div class="step-line">L4 (Gradien Cross-Entropy terhadap $\\mathbf{z}$): $\\frac{\\partial L_{\\text{CE}}}{\\partial \\mathbf{z}} = \\mathbf{p} - \\mathbf{y} = [0.6652,\\; -0.7553,\\; 0.0900]^T$ <span class="dim-pill dim-col">[vektor kolom 3 &times; 1]</span></div>
                </div>
                <div class="cek-box"><strong>CEK:</strong> Jumlah probabilitas $0.6652 + 0.2447 + 0.0900 = 0.9999 \\approx 1.0000$ (pembulatan 4 desimal), dan jumlah elemen gradien $\\mathbf{p}-\\mathbf{y}$ mendekati $0$.</div>
            </div>

            <div class="extra-ex-card">
                <h4>Model 3: Mengapa Transformer Memilih GELU / SiLU Dibanding ReLU pada $z = -0.5$</h4>
                <p><strong>Masalah Pemodelan:</strong> Misalkan skor fitur pre-aktivasi pada sebuah blok FFN adalah $z = -0.5$ (Tabel bantu: $\\sigma(-0.5) = 0.3775$, $\\sigma(-0.851) = 0.2992$). Bandingkan keluaran $f(-0.5)$ dan kekuatan gradien $f^\\prime(-0.5)$:</p>
                <div class="card mt-12" style="padding:10px 14px;background:var(--bg-code);">
                    <div class="step-line">L1 (ReLU): $f(-0.5) = 0.0000$, $\\text{ReLU}^\\prime(-0.5) = 0.0000$ — gradien terputus total di $z=-0.5$ <span class="dim-pill dim-scalar">[skalar]</span></div>
                    <div class="step-line">L2 (Leaky ReLU, $\\alpha=0.1$): $f(-0.5) = -0.0500$, $f^\\prime(-0.5) = 0.1000$ — mengalir konstan $10\\%$ <span class="dim-pill dim-scalar">[skalar]</span></div>
                    <div class="step-line">L3 (SiLU / Swish): $f(-0.5) = -0.5(0.3775) = -0.1888$, $f^\\prime(-0.5) = 0.3775 + (-0.5)(0.3775)(0.6225) = 0.2600$ <span class="dim-pill dim-scalar">[skalar]</span></div>
                    <div class="step-line">L4 (GELU hampiran): $f(-0.5) \\approx -0.5(0.2992) = -0.1496$, $f^\\prime(-0.5) \\approx 0.2992 + (-0.851)(0.2992)(0.7008) = 0.1208$ <span class="dim-pill dim-scalar">[skalar]</span></div>
                </div>
                <div class="cek-box"><strong>Inti Pemodelan:</strong> Di $z = -0.5$, ReLU mematikan sinyal ($0$), sedangkan <strong>SiLU</strong> ($f^\\prime = 0.2600$) dan <strong>GELU</strong> ($f^\\prime = 0.1208$) mempertahankan gradien halus non-nol sehingga optimasi Transformer &amp; LLM konvergen lebih stabil.</div>
            </div>
        </div>

        <div class="card mt-16" id="act-init-section">
            <span class="role-tag">[DOSEN + KALKULATOR INISIALISASI BOBOT]</span>
            <h3 style="margin:6px 0 4px;">Inisialisasi Bobot Awal untuk Semua Aktivasi (Bukan Hanya Sigmoid / Tanh / ReLU!)</h3>
            <p class="muted" style="font-size:13px;margin-top:0;">Semua layer berparameter $\\mathbf{W}$ (Linear, Leaky ReLU, ELU, GELU, SiLU/Swish, Softmax, maupun blok Transformer) wajib diinisialisasi acak dengan varians terkontrol agar: (1) <strong>memecah simetri</strong> (neuron tidak kembar identik) dan (2) <strong>menjaga varians sinyal &amp; gradien</strong> tetap stabil lintas layer.</p>

            <div class="grid-4 mt-12">
                <div><label>Neuron Masuk ($n_{\\text{in}}$)</label><input type="number" id="init-nin" min="1" value="${initNin}"></div>
                <div><label>Neuron Keluar ($n_{\\text{out}}$)</label><input type="number" id="init-nout" min="1" value="${initNout}"></div>
                <div><label>Slope Leaky ReLU ($\\alpha$)</label><input type="number" id="init-alpha" min="0" max="1" step="0.01" value="${initAlpha}"></div>
                <div><label>Jumlah Layer Residual ($L$)</label><input type="number" id="init-layers" min="1" value="${initLayers}"></div>
            </div>

            <div id="act-init-out" class="mt-12"></div>

            <div style="overflow-x:auto;" class="mt-16">
                <table>
                    <thead>
                        <tr>
                            <th>Kelompok Aktivasi</th>
                            <th>Metode Init</th>
                            <th>Varians Bobot $\\text{Var}(W)$</th>
                            <th>Batas Uniform $[-r, r]$</th>
                            <th>Alasan Pemakaian</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><strong>Linear, Sigmoid, Tanh, Softmax</strong></td>
                            <td><span class="badge badge-info">Xavier / Glorot</span></td>
                            <td>$\\frac{2}{n_{\\text{in}} + n_{\\text{out}}}$</td>
                            <td>$r = \\sqrt{\\frac{6}{n_{\\text{in}} + n_{\\text{out}}}}$</td>
                            <td style="font-size:12.8px;">Aktivasi simetris/linear di sekitar $z=0$ sehingga faktor skalanya $1$ (rata-rata $n_{\\text{in}}$ dan $n_{\\text{out}}$).</td>
                        </tr>
                        <tr>
                            <td><strong>ReLU, GELU, SiLU / Swish</strong></td>
                            <td><span class="badge badge-low">He / Kaiming</span></td>
                            <td>$\\frac{2}{n_{\\text{in}}}$</td>
                            <td>$r = \\sqrt{\\frac{6}{n_{\\text{in}}}}$</td>
                            <td style="font-size:12.8px;">Sisi negatif dinolkan/ditekan sehingga separuh varians hilang &rarr; wajib dikali faktor $2$.</td>
                        </tr>
                        <tr>
                            <td><strong>Leaky ReLU ($\\alpha$)</strong></td>
                            <td><span class="badge badge-med">He Umum</span></td>
                            <td>$\\frac{2}{(1 + \\alpha^2)\\,n_{\\text{in}}}$</td>
                            <td>$r = \\sqrt{\\frac{6}{(1 + \\alpha^2)\\,n_{\\text{in}}}}$</td>
                            <td style="font-size:12.8px;">Menyesuaikan sinyal negatif $\\alpha z$ yang masih lolos (saat $\\alpha=0$ kembali ke He standar).</td>
                        </tr>
                        <tr>
                            <td><strong>SELU / LeCun Normal</strong></td>
                            <td><span class="badge badge-ekstra">LeCun</span></td>
                            <td>$\\frac{1}{n_{\\text{in}}}$</td>
                            <td>$r = \\sqrt{\\frac{3}{n_{\\text{in}}}}$</td>
                            <td style="font-size:12.8px;">Menjaga rata-rata $0$ &amp; varians $1$ pada aktivasi <em>self-normalizing</em> (SELU).</td>
                        </tr>
                        <tr>
                            <td><strong>Transformer / LLM Residual</strong></td>
                            <td><span class="badge badge-high">Normal + Skala $1/\\sqrt{2L}$</span></td>
                            <td>$\\sigma_0 = 0.02,\\; \\sigma_{\\text{proj}} = \\frac{0.02}{\\sqrt{2L}}$</td>
                            <td>Normal $\\mathcal{N}(0,\\sigma^2)$</td>
                            <td style="font-size:12.8px;">Mencegah penumpukan varians pada $L$ blok residual Attention + FFN (GPT/LLaMA).</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>`;
    }

    function updateInitOutput(container) {
        const outEl = container.querySelector('#act-init-out');
        if (!outEl) return;
        const nin = Math.max(1, Number(initNin) || 512);
        const nout = Math.max(1, Number(initNout) || 256);
        const alp = Math.max(0, Number(initAlpha) || 0);
        const L = Math.max(1, Number(initLayers) || 12);

        const varXav = 2 / (nin + nout);
        const stdXav = Math.sqrt(varXav);
        const rXav = Math.sqrt(6 / (nin + nout));

        const varHe = 2 / nin;
        const stdHe = Math.sqrt(varHe);
        const rHe = Math.sqrt(6 / nin);

        const varLeaky = 2 / ((1 + alp * alp) * nin);
        const stdLeaky = Math.sqrt(varLeaky);
        const rLeaky = Math.sqrt(6 / ((1 + alp * alp) * nin));

        const varLecun = 1 / nin;
        const stdLecun = Math.sqrt(varLecun);

        const stdRes = 0.02 / Math.sqrt(2 * L);

        outEl.innerHTML = `
            <div class="card" style="padding:10px 14px;background:var(--bg-code);">
                <div class="step-line">L1 (Xavier — Tanh/Sigmoid/Linear): $\\text{Var}(W) = \\frac{2}{${nin}+${nout}} = ${varXav.toFixed(6)}$ &rarr; $\\sigma_{\\text{Xav}} = ${stdXav.toFixed(4)}$, Uniform $[-${rXav.toFixed(4)},\\; ${rXav.toFixed(4)}]$ <span class="dim-pill dim-scalar">[skalar]</span></div>
                <div class="step-line">L2 (He — ReLU/GELU/SiLU): $\\text{Var}(W) = \\frac{2}{${nin}} = ${varHe.toFixed(6)}$ &rarr; $\\sigma_{\\text{He}} = ${stdHe.toFixed(4)}$, Uniform $[-${rHe.toFixed(4)},\\; ${rHe.toFixed(4)}]$ <span class="dim-pill dim-scalar">[skalar]</span></div>
                <div class="step-line">L3 (He Umum — Leaky ReLU $\\alpha=${alp.toFixed(2)}$): $\\text{Var}(W) = \\frac{2}{(1+${alp.toFixed(2)}^2)\\cdot ${nin}} = ${varLeaky.toFixed(6)}$ &rarr; $\\sigma = ${stdLeaky.toFixed(4)}$, Uniform $[-${rLeaky.toFixed(4)},\\; ${rLeaky.toFixed(4)}]$ <span class="dim-pill dim-scalar">[skalar]</span></div>
                <div class="step-line">L4 (LeCun — SELU): $\\text{Var}(W) = \\frac{1}{${nin}} = ${varLecun.toFixed(6)}$ &rarr; $\\sigma_{\\text{LeCun}} = ${stdLecun.toFixed(4)}$ <span class="dim-pill dim-scalar">[skalar]</span></div>
                <div class="step-line">L5 (Residual LLM $L=${L}$ blok): $\\sigma_{\\text{proj}} = \\frac{0.02}{\\sqrt{2\\cdot ${L}}} = ${stdRes.toFixed(4)}$ <span class="dim-pill dim-scalar">[skalar]</span></div>
            </div>`;
        typeset(outEl);
    }

    function mount(container) {
        if (!container) return;
        container.innerHTML = renderHtml();
        typeset(container);
        updateReadout(container);
        updateInitOutput(container);
        drawChart(container);

        container.querySelectorAll('[data-act-pick]').forEach(btn => {
            btn.addEventListener('click', () => {
                activeId = btn.dataset.actPick;
                mount(container);
            });
        });

        const zSlider = container.querySelector('#act-z-slider');
        if (zSlider) {
            zSlider.addEventListener('input', (e) => {
                currentZ = Number(e.target.value);
                updateReadout(container);
                drawChart(container);
            });
        }

        const aSlider = container.querySelector('#act-alpha-slider');
        if (aSlider) {
            aSlider.addEventListener('input', (e) => {
                currentAlpha = Number(e.target.value);
                updateReadout(container);
                drawChart(container);
            });
        }

        const bindInit = (sel, setter) => {
            const el = container.querySelector(sel);
            if (el) {
                el.addEventListener('input', (e) => {
                    setter(Number(e.target.value));
                    updateInitOutput(container);
                });
            }
        };
        bindInit('#init-nin', (v) => { initNin = v; });
        bindInit('#init-nout', (v) => { initNout = v; });
        bindInit('#init-alpha', (v) => { initAlpha = v; });
        bindInit('#init-layers', (v) => { initLayers = v; });
    }

    function refreshTheme() {
        const root = document.querySelector('#activations-lab-root');
        if (root && root.querySelector('#act-lab-canvas')) {
            drawChart(root);
        }
    }

    return { mount, cleanup, refreshTheme, getAll: () => ACTIVATIONS };
})();
