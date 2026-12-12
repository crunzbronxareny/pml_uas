(() => {
    const activeCharts = [];

    function esc(s) {
        return String(s ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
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

    function destroyCharts() {
        while (activeCharts.length) {
            const c = activeCharts.pop();
            try { c.destroy(); } catch (_) {}
        }
    }

    function svgDefs(uid) {
        const mk = (id, varColor) => `
            <marker id="${uid}-${id}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                <path d="M 0 1.2 L 9 5 L 0 8.8 z" style="fill: var(--${varColor});"/>
            </marker>`;
        return `<defs>
            ${mk('arr-acc', 'accent')}
            ${mk('arr-grn', 'green')}
            ${mk('arr-amb', 'amber')}
            ${mk('arr-red', 'red')}
            ${mk('arr-pur', 'purple')}
            ${mk('arr-mut', 'muted')}
        </defs>`;
    }

    function node(x, y, w, h, title, sub = '', dim = '', tone = 'accent', customBody = '') {
        return `
        <div class="arch-node tone-${tone}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;">
            <div class="arch-node-title">${title}</div>
            ${customBody}
            ${sub ? `<div class="arch-node-sub">${sub}</div>` : ''}
            ${dim ? `<div class="arch-dim-pill">${dim}</div>` : ''}
        </div>`;
    }

    function plusNode(cx, cy, r = 16, tone = 'amber') {
        const d = r * 2;
        return `<div class="arch-plus tone-${tone}" style="left:${cx - r}px;top:${cy - r}px;width:${d}px;height:${d}px;">+</div>`;
    }

    function edgeLabel(lx, ly, html, tone = 'accent') {
        return `<div class="arch-edge-lbl tone-${tone}" style="left:${lx}px;top:${ly}px;">${html}</div>`;
    }

    function banner(x, y, w, h, html, tone = 'purple') {
        return `<div class="arch-banner tone-${tone}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;"><span>${html}</span></div>`;
    }

    function trackTitle(x, y, html, tone = 'accent') {
        return `<div class="arch-track-title" style="left:${x}px;top:${y}px;color:var(--${tone});">${html}</div>`;
    }

    function arrow(uid, d, color = 'accent', marker = 'arr-acc', dashed = false) {
        const varColor = `var(--${color})`;
        return `<path d="${d}" fill="none" marker-end="url(#${uid}-${marker})" style="stroke:${varColor};stroke-width:1.9;${dashed ? 'stroke-dasharray:5 4;' : ''}"/>`;
    }

    function wrapDiagram(uid, w, h, title, subtitle, svgPaths, htmlOverlay, legendItems = null) {
        const legend = legendItems || [
            { color: 'var(--accent)', text: 'Aliran Maju (Forward)' },
            { color: 'var(--amber)', text: 'Skip / Transformasi Khusus' },
            { color: 'var(--red)', text: 'Error / Gradien Mundur' },
        ];
        return `
        <div class="arch-card">
            <div class="arch-head">
                <div>
                    <div class="arch-title">${title}</div>
                    <div class="arch-sub">${subtitle}</div>
                </div>
                <div class="arch-legend">
                    ${legend.map(it => `<span class="arch-leg-item"><i style="background:${it.color};"></i>${it.text}</span>`).join('')}
                </div>
            </div>
            <div class="arch-svg-wrap">
                <div class="arch-stage" style="width:${w}px;height:${h}px;">
                    <svg viewBox="0 0 ${w} ${h}" class="arch-arrow-layer" aria-hidden="true">
                        ${svgDefs(uid)}
                        ${svgPaths}
                    </svg>
                    ${htmlOverlay}
                </div>
            </div>
        </div>`;
    }

    function inlineGridSvg(n, cell, stroke) {
        const size = n * cell + 2;
        let rects = '';
        for (let r = 0; r < n; r++) {
            for (let c = 0; c < n; c++) {
                rects += `<rect x="${1 + c * cell}" y="${1 + r * cell}" width="${cell}" height="${cell}" style="fill:var(--bg-code);stroke:${stroke};stroke-width:1.1;"/>`;
            }
        }
        return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="margin:3px 0;display:block;">${rects}</svg>`;
    }

    function renderDiagramForModule(modId) {
        const uid = `arch-${modId.toLowerCase()}`;
        switch (modId) {
            case 'M00': {
                const paths = [
                    arrow(uid, 'M 148 56 L 194 56', 'accent', 'arr-acc'),
                    arrow(uid, 'M 332 56 L 382 56', 'accent', 'arr-acc'),
                    arrow(uid, 'M 514 56 L 560 56', 'green', 'arr-grn'),
                    arrow(uid, 'M 632 94 L 632 162 L 568 162', 'red', 'arr-red', true),
                    arrow(uid, 'M 294 162 L 265 162 L 265 96', 'red', 'arr-red', true),
                ].join('');
                const nodes = [
                    node(14, 18, 134, 76, 'Data Input $\\mathbf{X}$', 'Fitur sampel', '$[m \\times d]$', 'accent'),
                    node(196, 18, 136, 76, 'Skor Linear $\\mathbf{z}$', '$\\mathbf{z} = \\mathbf{X}\\boldsymbol{\\theta}$', '$[m \\times 1]$', 'neutral'),
                    node(384, 18, 130, 76, 'Sigmoid', '$\\mathbf{p} = \\sigma(\\mathbf{z})$', '$[m \\times 1]$', 'green'),
                    node(562, 18, 140, 76, 'Loss BCE ($J$)', 'Bandingkan $\\mathbf{y}$', 'skalar', 'red'),
                    node(296, 130, 270, 62, 'Sinyal Error: $\\mathbf{e} = \\mathbf{p} - \\mathbf{y}$', 'Update: $\\boldsymbol{\\theta} \\leftarrow \\boldsymbol{\\theta} - \\frac{\\eta}{m}\\mathbf{X}^T\\mathbf{e}$', '', 'red'),
                    edgeLabel(171, 41, '$\\cdot \\boldsymbol{\\theta}$', 'accent'),
                    edgeLabel(357, 41, '$\\sigma(\\cdot)$', 'accent'),
                    edgeLabel(537, 41, 'vs $\\mathbf{y}$', 'green'),
                    edgeLabel(601, 145, 'turunan', 'red'),
                    edgeLabel(212, 162, 'koreksi $\\boldsymbol{\\theta}$', 'red'),
                ].join('');
                return wrapDiagram(uid, 716, 206, 'Alur Forward &amp; Update Gradien Regresi Logistik', 'Satu langkah Gradient Descent menghitung peluang lalu memundurkan selisih $\\mathbf{e} = \\mathbf{p} - \\mathbf{y}$ ke bobot $\\boldsymbol{\\theta}$.', paths, nodes);
            }
            case 'M01': {
                const paths = [
                    arrow(uid, 'M 132 56 L 182 56', 'accent', 'arr-acc'),
                    arrow(uid, 'M 342 56 L 392 56', 'accent', 'arr-acc'),
                    arrow(uid, 'M 548 56 L 590 56', 'green', 'arr-grn'),
                    arrow(uid, 'M 648 94 L 648 166 L 566 166', 'red', 'arr-red', true),
                    arrow(uid, 'M 384 166 L 352 166', 'red', 'arr-red', true),
                    arrow(uid, 'M 258 134 L 258 96', 'amber', 'arr-amb', true),
                ].join('');
                const nodes = [
                    node(14, 18, 118, 76, 'Input $\\mathbf{x}$', 'Fitur masuk', '$[2 \\times 1]$', 'accent'),
                    node(184, 18, 158, 76, 'Hidden + ReLU', '$\\mathbf{z}^{[1]} = \\mathbf{W}^{[1]}\\mathbf{x} + \\mathbf{b}^{[1]}$', '$\\mathbf{a}^{[1]}\\,[2\\times 1]$', 'green'),
                    node(394, 18, 154, 76, 'Output + Sigmoid', '$z^{[2]} = \\mathbf{W}^{[2]}\\mathbf{a}^{[1]} + b^{[2]}$', '$a^{[2]}\\,[1\\times 1]$', 'green'),
                    node(592, 18, 112, 76, 'Loss BCE', '$L(a^{[2]}, y)$', 'skalar', 'red'),
                    node(386, 134, 178, 64, '$\\delta^{[2]} = a^{[2]} - y$', '$d\\mathbf{W}^{[2]} = \\delta^{[2]}(\\mathbf{a}^{[1]})^T$', '', 'red'),
                    node(162, 134, 188, 64, '$\\boldsymbol{\\delta}^{[1]} = ((\\mathbf{W}^{[2]})^T\\delta^{[2]})\\odot f^\\prime$', '$d\\mathbf{W}^{[1]} = \\boldsymbol{\\delta}^{[1]}\\mathbf{x}^T$', '', 'red'),
                    edgeLabel(157, 40, '$\\mathbf{W}^{[1]}$', 'accent'),
                    edgeLabel(367, 40, '$\\mathbf{W}^{[2]}$', 'accent'),
                    edgeLabel(569, 40, '$\\hat{y}$', 'green'),
                    edgeLabel(608, 151, 'backprop', 'red'),
                    edgeLabel(368, 149, '$(\\mathbf{W}^{[2]})^T$', 'red'),
                    edgeLabel(298, 115, 'update $\\mathbf{W}^{[1]}$', 'amber'),
                ].join('');
                return wrapDiagram(uid, 718, 212, 'Arsitektur MLP 2-Lapisan: Forward Pass vs Backpropagation', 'Baris atas meneruskan sinyal maju; baris bawah menarik sinyal error $\\delta$ secara berantai.', paths, nodes);
            }
            case 'M02': {
                const paths = [
                    arrow(uid, 'M 130 112 L 164 112', 'accent', 'arr-acc'),
                    arrow(uid, 'M 294 112 L 324 112', 'accent', 'arr-acc'),
                    arrow(uid, 'M 450 112 L 472 112', 'purple', 'arr-pur'),
                    arrow(uid, 'M 510 112 L 542 112', 'green', 'arr-grn'),
                    arrow(uid, 'M 72 74 L 72 30 L 490 30 L 490 92', 'amber', 'arr-amb'),
                ].join('');
                const nodes = [
                    node(16, 74, 114, 76, 'Input $\\mathbf{x}$', 'Aktivasi awal', '$[B \\times d]$', 'accent'),
                    node(166, 74, 128, 76, 'Sublayer', 'MHA / Linear', '$[B \\times d]$', 'neutral'),
                    node(326, 74, 124, 76, 'Dropout', 'Acak matikan $p$', 'saat train', 'purple'),
                    plusNode(490, 112, 17, 'amber'),
                    node(544, 74, 156, 76, 'LayerNorm', 'Norm + skala $\\gamma$', '$\\text{out}\\,[B\\times d]$', 'green'),
                    edgeLabel(282, 22, 'Skip Connection ($+\\mathbf{x}$ Residual langsung lewat tanpa terhalang Dropout)', 'amber'),
                ].join('');
                return wrapDiagram(uid, 716, 170, 'Blok Stabilisasi Modern: Sublayer + Dropout + Residual + LayerNorm', 'Jalur pintas oranye menjaga gradien tetap mengalir utuh meskipun sublayer mengalami dropout/penyusutan.', paths, nodes);
            }
            case 'M03': {
                const paths = [
                    arrow(uid, 'M 182 96 L 260 96', 'accent', 'arr-acc'),
                    arrow(uid, 'M 442 96 L 518 96', 'green', 'arr-grn'),
                ].join('');
                const nodes = [
                    node(16, 18, 166, 152, 'Input Citra', '16 piksel masuk', '$[4 \\times 4 \\times 1]$', 'accent', inlineGridSvg(4, 13, 'var(--accent)')),
                    node(262, 18, 180, 152, 'Conv $3\\times 3$ + ReLU', '$F=1, P=0, S=1$ (10 params)', '$[2 \\times 2 \\times 1]$', 'green', inlineGridSvg(2, 18, 'var(--green)')),
                    node(520, 18, 178, 152, 'MaxPool $2\\times 2$', '$S=2$, $\\text{RF} = 4\\times 4$', '$[1 \\times 1 \\times 1]$', 'amber', inlineGridSvg(1, 26, 'var(--amber)')),
                    edgeLabel(221, 79, 'Geser $3\\times 3$', 'accent'),
                    edgeLabel(480, 79, 'Ambil $\\max$', 'green'),
                ].join('');
                return wrapDiagram(uid, 716, 186, 'Alur Penyusutan Dimensi Spasial CNN (Conv2D $\\to$ ReLU $\\to$ MaxPool)', 'Setiap operasi menyusutkan lebar &amp; tinggi peta fitur sambil memperluas Receptive Field ($4\\times 4$ piksel asli).', paths, nodes);
            }
            case 'M04': {
                const paths = [
                    arrow(uid, 'M 94 134 L 94 102', 'muted', 'arr-mut'),
                    arrow(uid, 'M 334 134 L 334 102', 'muted', 'arr-mut'),
                    arrow(uid, 'M 164 52 L 262 52', 'accent', 'arr-acc'),
                    arrow(uid, 'M 404 60 L 444 60', 'green', 'arr-grn'),
                    arrow(uid, 'M 564 60 L 600 60', 'red', 'arr-red'),
                    arrow(uid, 'M 602 76 L 406 76', 'red', 'arr-red', true),
                    arrow(uid, 'M 264 76 L 166 76', 'red', 'arr-red', true),
                ].join('');
                const nodes = [
                    node(24, 136, 140, 56, 'Input $\\mathbf{x}_1$', 'Token $t=1$', '$[d_x \\times 1]$', 'neutral'),
                    node(24, 24, 140, 76, 'RNN Cell $\\mathbf{h}_1$', '$\\tanh(\\mathbf{W}_{hh}\\mathbf{h}_0+\\dots)$', '$[d_h \\times 1]$', 'accent'),
                    node(264, 136, 140, 56, 'Input $\\mathbf{x}_2$', 'Token $t=2$', '$[d_x \\times 1]$', 'neutral'),
                    node(264, 24, 140, 76, 'RNN Cell $\\mathbf{h}_2$', 'Pakai ulang $\\mathbf{W}$', '$[d_h \\times 1]$', 'accent'),
                    node(446, 24, 118, 76, 'Prediksi $\\hat{\\mathbf{y}}_2$', 'Softmax / Linear', '$[d_y \\times 1]$', 'green'),
                    node(602, 24, 102, 76, 'Loss $L_2$', 'Error $t=2$', 'skalar', 'red'),
                    edgeLabel(214, 38, '$\\mathbf{h}_1$ (via $\\mathbf{W}_{hh}$)', 'accent'),
                    edgeLabel(214, 92, 'BPTT ($\\frac{\\partial L_2}{\\partial \\mathbf{h}_1}$)', 'red'),
                    edgeLabel(505, 114, 'Gradien mundur menembus waktu ($\\mathbf{W}_{hh}^T$)', 'red'),
                    banner(48, 202, 336, 28, 'Weight Sharing: $\\mathbf{W}_{xh}$ &amp; $\\mathbf{W}_{hh}$ identik di setiap langkah $t$', 'purple'),
                ].join('');
                return wrapDiagram(uid, 718, 240, 'Unrolled RNN &amp; Backpropagation Through Time (BPTT)', 'Bobot yang sama dipakai berulang di tiap $t$; saat backprop, gradien mengalikan $\\mathbf{W}_{hh}^T$ berkali-kali.', paths, nodes, [
                    { color: 'var(--accent)', text: 'Hidden State Maju' },
                    { color: 'var(--purple)', text: 'Weight Sharing' },
                    { color: 'var(--red)', text: 'Gradien BPTT Mundur' },
                ]);
            }
            case 'M05': {
                const paths = [
                    arrow(uid, 'M 70 68 L 90 68', 'accent', 'arr-acc'),
                    arrow(uid, 'M 154 68 L 174 68', 'accent', 'arr-acc'),
                    arrow(uid, 'M 256 68 L 274 68', 'accent', 'arr-acc'),
                    arrow(uid, 'M 306 68 L 324 68', 'accent', 'arr-acc'),
                    arrow(uid, 'M 388 68 L 408 68', 'accent', 'arr-acc'),
                    arrow(uid, 'M 490 68 L 508 68', 'accent', 'arr-acc'),
                    arrow(uid, 'M 540 68 L 560 68', 'green', 'arr-grn'),
                    arrow(uid, 'M 43 44 L 43 28 L 290 28 L 290 50', 'amber', 'arr-amb'),
                    arrow(uid, 'M 314 68 L 314 28 L 524 28 L 524 50', 'amber', 'arr-amb'),

                    arrow(uid, 'M 70 186 L 94 186', 'accent', 'arr-acc'),
                    arrow(uid, 'M 176 186 L 194 186', 'accent', 'arr-acc'),
                    arrow(uid, 'M 226 186 L 244 186', 'accent', 'arr-acc'),
                    arrow(uid, 'M 308 186 L 332 186', 'accent', 'arr-acc'),
                    arrow(uid, 'M 414 186 L 432 186', 'accent', 'arr-acc'),
                    arrow(uid, 'M 464 186 L 482 186', 'accent', 'arr-acc'),
                    arrow(uid, 'M 546 186 L 568 186', 'muted', 'arr-mut'),
                    arrow(uid, 'M 43 162 L 43 146 L 210 146 L 210 168', 'amber', 'arr-amb'),
                    arrow(uid, 'M 320 186 L 320 146 L 448 146 L 448 168', 'amber', 'arr-amb'),
                ].join('');
                const nodes = [
                    trackTitle(16, 4, 'A. Pre-LN (Modern — Jalur Residual Bersih &amp; Stabil)', 'green'),
                    node(16, 44, 54, 48, '$\\mathbf{x}$', '', '', 'neutral'),
                    node(92, 44, 62, 48, '$\\text{LN}$', '', '', 'purple'),
                    node(176, 44, 80, 48, '$\\text{MHA}$', 'Attention', '', 'accent'),
                    plusNode(290, 68, 15, 'amber'),
                    node(326, 44, 62, 48, '$\\text{LN}$', '', '', 'purple'),
                    node(410, 44, 80, 48, '$\\text{FFN}$', '2-layer', '', 'accent'),
                    plusNode(524, 68, 15, 'amber'),
                    node(562, 44, 82, 48, '$\\text{out}$', 'ke blok $+1$', '', 'green'),

                    trackTitle(16, 122, 'B. Post-LN (Transformer 2017 — Gradien Terhalang $\\text{LN}$ di Jalan Utama)', 'amber'),
                    node(16, 162, 54, 48, '$\\mathbf{x}$', '', '', 'neutral'),
                    node(96, 162, 80, 48, '$\\text{MHA}$', 'Attention', '', 'accent'),
                    plusNode(210, 186, 15, 'amber'),
                    node(246, 162, 62, 48, '$\\text{LN}$', '', '', 'red'),
                    node(334, 162, 80, 48, '$\\text{FFN}$', '2-layer', '', 'accent'),
                    plusNode(448, 186, 15, 'amber'),
                    node(484, 162, 62, 48, '$\\text{LN}$', '', '', 'red'),
                    node(570, 162, 76, 48, '$\\text{out}$', 'warmup', '', 'neutral'),
                ].join('');
                return wrapDiagram(uid, 668, 224, 'Perbandingan Blok Transformer: Pre-LN vs Post-LN', 'Pada Pre-LN, jalan tol residual ($+\\mathbf{x}$) tidak terputus LayerNorm sehingga model dalam tetap stabil dilatih.', paths, nodes, [
                    { color: 'var(--accent)', text: 'Sublayer (MHA / FFN)' },
                    { color: 'var(--purple)', text: 'LayerNorm Aman' },
                    { color: 'var(--amber)', text: 'Skip Connection' },
                ]);
            }
            case 'M06': {
                const paths = [
                    arrow(uid, 'M 90 64 L 110 64', 'accent', 'arr-acc'),
                    arrow(uid, 'M 206 64 L 226 64', 'purple', 'arr-pur'),
                    arrow(uid, 'M 338 64 L 364 64', 'amber', 'arr-amb'),
                    arrow(uid, 'M 484 64 L 508 64', 'green', 'arr-grn'),
                    arrow(uid, 'M 604 64 L 626 64', 'green', 'arr-grn'),
                    arrow(uid, 'M 424 114 L 424 102', 'red', 'arr-red'),

                    arrow(uid, 'M 116 210 L 172 210', 'amber', 'arr-amb'),
                    arrow(uid, 'M 294 210 L 340 210', 'accent', 'arr-acc'),
                    arrow(uid, 'M 474 210 L 520 210', 'red', 'arr-red'),
                ].join('');
                const nodes = [
                    trackTitle(16, 4, 'A. Variational Autoencoder (VAE) — Reparameterisasi Laten', 'accent'),
                    node(16, 28, 74, 70, 'Data $\\mathbf{x}$', '', 'input', 'neutral'),
                    node(112, 28, 94, 70, 'Encoder', '$q_{\\phi}(\\mathbf{z}\\mid\\mathbf{x})$', 'NN', 'accent'),
                    node(228, 28, 110, 70, '$\\boldsymbol{\\mu},\\; \\log\\boldsymbol{\\sigma}^2$', 'parameter', '$\\mathcal{N}(\\boldsymbol{\\mu},\\boldsymbol{\\sigma}^2)$', 'purple'),
                    node(366, 28, 118, 70, 'Reparam $\\mathbf{z}$', '$\\boldsymbol{\\mu}+\\boldsymbol{\\sigma}\\odot\\boldsymbol{\\varepsilon}$', 'laten $[d_z]$', 'amber'),
                    node(510, 28, 94, 70, 'Decoder', '$p_{\\theta}(\\mathbf{x}\\mid\\mathbf{z})$', 'NN', 'green'),
                    node(628, 28, 76, 70, '$\\hat{\\mathbf{x}}$', 'rekonstr.', 'output', 'green'),
                    node(366, 116, 118, 38, '$\\boldsymbol{\\varepsilon} \\sim \\mathcal{N}(\\mathbf{0},\\mathbf{I})$', 'acakan luar', '', 'red'),

                    trackTitle(16, 152, 'B. Denoising Diffusion (DDPM) [EKSTRA] — Prediksi Noise', 'green'),
                    node(16, 174, 100, 72, 'Gambar $\\mathbf{x}_0$', 'bersih', '$t = 0$', 'green'),
                    node(174, 174, 120, 72, '$\\mathbf{x}_t$ Berderau', '$\\sqrt{\\bar{\\alpha}_t}\\mathbf{x}_0+\\dots$', 'langkah $t$', 'amber'),
                    node(342, 174, 132, 72, 'U-Net / DiT', 'Jaringan noise', 'bobot $\\theta$', 'accent'),
                    node(522, 174, 182, 72, 'Tebakan $\\boldsymbol{\\varepsilon}_{\\theta}$', '$\\mathcal{L} = \\|\\boldsymbol{\\varepsilon}-\\boldsymbol{\\varepsilon}_{\\theta}\\|_2^2$', 'MSE loss', 'red'),
                    edgeLabel(145, 194, '$+\\text{noise } t$', 'amber'),
                ].join('');
                return wrapDiagram(uid, 720, 260, 'Model Generatif: Trik Reparameterisasi VAE &amp; Denoising DDPM', 'VAE memisahkan keacakan ke $\\boldsymbol{\\varepsilon}$ agar bisa di-backprop; DDPM menebak noise yang disuntikkan ke $\\mathbf{x}_t$.', paths, nodes);
            }
            case 'M07': {
                const paths = [
                    arrow(uid, 'M 128 98 L 194 52', 'accent', 'arr-acc'),
                    arrow(uid, 'M 412 52 L 516 80', 'accent', 'arr-acc'),
                    arrow(uid, 'M 128 118 L 176 154', 'amber', 'arr-amb'),
                    arrow(uid, 'M 310 154 L 340 154', 'amber', 'arr-amb'),
                    arrow(uid, 'M 476 154 L 526 104', 'amber', 'arr-amb'),
                    arrow(uid, 'M 556 88 L 586 88', 'green', 'arr-grn'),
                ].join('');
                const nodes = [
                    node(16, 74, 112, 68, 'Input $\\mathbf{x}$', 'Vektor token', '$[d_{\\text{in}}\\times 1]$', 'neutral'),
                    node(196, 16, 216, 68, 'Bobot Asli $\\mathbf{W}_0$ (BEKU)', 'Dibekukan / NF4 di QLoRA', '$[d_{\\text{out}}\\times d_{\\text{in}}]$', 'accent'),
                    node(178, 120, 132, 68, 'Matriks $\\mathbf{A}$ (Dilatih)', 'Inisialisasi Gaussian', '$[r\\times d_{\\text{in}}]$', 'amber'),
                    node(342, 120, 134, 68, 'Matriks $\\mathbf{B}$ (Dilatih)', 'Inisialisasi $\\mathbf{0}$ (Nol)', '$[d_{\\text{out}}\\times r]$', 'amber'),
                    plusNode(536, 88, 18, 'green'),
                    node(588, 54, 116, 68, 'Output $\\mathbf{h}$', '$\\mathbf{W}_0\\mathbf{x} + \\frac{\\alpha}{r}\\mathbf{B}\\mathbf{A}\\mathbf{x}$', '$[d_{\\text{out}}\\times 1]$', 'green'),
                    edgeLabel(516, 146, '$\\times \\frac{\\alpha}{r}$', 'amber'),
                    banner(154, 202, 412, 30, 'Saat Inferensi: $\\mathbf{W}^\\prime = \\mathbf{W}_0 + \\frac{\\alpha}{r}\\mathbf{B}\\mathbf{A}$ digabung $\\to 0\\text{ ms}$ latensi tambahan!', 'green'),
                ].join('');
                return wrapDiagram(uid, 718, 244, 'Adaptasi Hemat Memori: LoRA &amp; QLoRA Parallel Bypass', 'Hanya matriks berperingkat rendah $\\mathbf{A}$ dan $\\mathbf{B}$ ($r \\ll d$) yang dilatih; bobot raksasa $\\mathbf{W}_0$ tetap beku.', paths, nodes, [
                    { color: 'var(--accent)', text: 'Bobot Beku $\\mathbf{W}_0$' },
                    { color: 'var(--amber)', text: 'Adapter LoRA Dilatih' },
                    { color: 'var(--green)', text: 'Gabungan Output $\\mathbf{h}$' },
                ]);
            }
            case 'M08': {
                const paths = [
                    arrow(uid, 'M 110 98 L 140 98', 'accent', 'arr-acc'),
                    arrow(uid, 'M 282 98 L 312 98', 'amber', 'arr-amb'),
                    arrow(uid, 'M 454 98 L 484 98', 'purple', 'arr-pur'),
                    arrow(uid, 'M 604 98 L 628 98', 'green', 'arr-grn'),
                    arrow(uid, 'M 62 62 L 62 24 L 666 24 L 666 60', 'amber', 'arr-amb', true),
                ].join('');
                const nodes = [
                    node(14, 62, 96, 72, 'Input $x_t$', 'Token ke-$t$', '$[B\\times L\\times D]$', 'neutral'),
                    node(142, 62, 140, 72, 'Proyeksi Selektif', '$\\Delta_t, \\mathbf{B}_t, \\mathbf{C}_t$', 'dinamis $f(\\mathbf{x}_t)$', 'amber'),
                    node(314, 62, 140, 72, 'Diskretisasi SSM', '$\\bar{\\mathbf{A}}_t, \\bar{\\mathbf{B}}_t$ (ZOH)', 'dari $\\Delta_t$', 'purple'),
                    node(486, 62, 118, 72, 'Selective Scan', '$\\mathbf{h}_t \\to y_t$', 'state $[N]$', 'accent'),
                    node(630, 62, 72, 72, 'Output', '$y_t$', '$[D]$', 'green'),
                    edgeLabel(364, 18, 'Skip koneksi langsung $\\mathbf{D}\\mathbf{x}_t$', 'amber'),
                    banner(34, 154, 304, 30, 'Training: Paralel Scan Hardware-Aware $O(n)$', 'accent'),
                    banner(362, 154, 326, 30, 'Inferensi: Memori Konstan $O(1)/\\text{token}$ (Tanpa KV-Cache)', 'green'),
                ].join('');
                return wrapDiagram(uid, 718, 198, 'Arsitektur Selective State Space Model (Mamba)', 'Tidak seperti S4 kaku, Mamba menyetel $\\Delta_t, \\mathbf{B}_t, \\mathbf{C}_t$ secara dinamis dari tiap token $\\mathbf{x}_t$.', paths, nodes, [
                    { color: 'var(--amber)', text: 'Selektivitas Dinamis' },
                    { color: 'var(--purple)', text: 'Diskretisasi Kontinu $\\to$ Diskret' },
                    { color: 'var(--green)', text: 'Efisiensi Inferensi $O(1)$' },
                ]);
            }
            case 'M10_EXTRA': {
                const paths = [
                    arrow(uid, 'M 104 60 L 122 60', 'accent', 'arr-acc'),
                    arrow(uid, 'M 212 60 L 230 60', 'amber', 'arr-amb'),
                    arrow(uid, 'M 370 60 L 388 60', 'accent', 'arr-acc'),
                    arrow(uid, 'M 484 60 L 502 60', 'purple', 'arr-pur'),
                    arrow(uid, 'M 608 60 L 626 60', 'green', 'arr-grn'),

                    arrow(uid, 'M 104 176 L 124 176', 'purple', 'arr-pur'),
                    arrow(uid, 'M 244 176 L 264 176', 'accent', 'arr-acc'),
                    arrow(uid, 'M 398 166 L 426 146', 'amber', 'arr-amb'),
                    arrow(uid, 'M 398 186 L 426 198', 'green', 'arr-grn'),
                    arrow(uid, 'M 586 146 L 614 166', 'amber', 'arr-amb'),
                    arrow(uid, 'M 586 198 L 614 186', 'green', 'arr-grn'),
                ].join('');
                const nodes = [
                    trackTitle(16, 4, 'A. TTS Paralel (FastSpeech): Fonem $\\to$ Mel-Spektrogram $\\to$ Suara', 'accent'),
                    node(16, 26, 88, 68, 'Fonem', 'Teks masuk', '$[U \\times d]$', 'neutral'),
                    node(124, 26, 88, 68, 'Encoder', 'Transformer', '$[U \\times d]$', 'accent'),
                    node(232, 26, 138, 68, 'Length Regulator', 'Duplikasi durasi $d_u$', '$[T \\times d]$', 'amber'),
                    node(390, 26, 94, 68, 'Decoder', 'Paralel $O(1)$', '$\\text{Mel } [T\\times 80]$', 'accent'),
                    node(504, 26, 104, 68, 'Vocoder', 'HiFi-GAN/Glow', '1D Audio', 'purple'),
                    node(628, 26, 76, 68, 'Suara', 'Gelombang', 'output', 'green'),

                    trackTitle(16, 108, 'B. ASR (Pengenalan Ucapan): Suara $\\to$ Conformer $\\to$ CTC / LAS $\\to$ Teks', 'green'),
                    node(16, 140, 88, 72, 'Suara', 'Waveform', '1D audio', 'neutral'),
                    node(126, 140, 118, 72, 'Mel-Spektrogram', 'Waktu $\\times$ Frek.', '$[T \\times 80]$', 'purple'),
                    node(266, 140, 132, 72, 'Encoder Audio', 'Conformer / TF', 'fitur $T$', 'accent'),
                    node(428, 124, 158, 44, 'Cabang CTC ($+\\epsilon$)', 'Cepat, streaming, monoton', '', 'amber'),
                    node(428, 176, 158, 44, 'Cabang LAS Attention', 'Autoregresif + konteks', '', 'green'),
                    node(616, 140, 88, 72, 'Teks $[U]$', 'Transkrip', '$U \\ll T$', 'green'),
                ].join('');
                return wrapDiagram(uid, 720, 232, 'Ekosistem Speech Deep Learning (TTS Paralel &amp; ASR)', 'FastSpeech memanjangkan fonem lewat Length Regulator agar paralel; ASR memetakan $T$ frame audio menjadi $U$ token teks.', paths, nodes, [
                    { color: 'var(--accent)', text: 'Encoder / Decoder' },
                    { color: 'var(--amber)', text: 'Alignment Durasi / CTC' },
                    { color: 'var(--purple)', text: 'Spektrogram / Vocoder' },
                ]);
            }
            default:
                return '';
        }
    }

    function renderM09Charts(host) {
        host.innerHTML = `
        <div class="arch-card">
            <div class="arch-head">
                <div>
                    <div class="arch-title">Diagnosis Kurva Pembelajaran (Chart.js Interaktif)</div>
                    <div class="arch-sub">Arahkan kursor atau klik titik epoch pada grafik untuk membandingkan pola $\\mathcal{L}_{\\text{train}}$ vs $\\mathcal{L}_{\\text{val}}$ dan menentukan tindakan perbaikan.</div>
                </div>
            </div>
            <div class="arch-chart-grid">
                <div class="arch-chart-box">
                    <div class="arch-chart-label" style="color:var(--amber);">1. Underfitting (Bias Tinggi)</div>
                    <div class="arch-canvas-wrap"><canvas id="m09-chart-under"></canvas></div>
                    <div class="arch-chart-note">$\\mathcal{L}_{\\text{train}}$ &amp; $\\mathcal{L}_{\\text{val}}$ sama-sama tinggi/stagnan $\\to$ <strong>Tambah kapasitas model, latih lebih lama, atau periksa $\\eta$.</strong></div>
                </div>
                <div class="arch-chart-box">
                    <div class="arch-chart-label" style="color:var(--green);">2. Fit Seimbang (Ideal)</div>
                    <div class="arch-canvas-wrap"><canvas id="m09-chart-good"></canvas></div>
                    <div class="arch-chart-note">Keduanya turun mulus dengan celah tipis $\\to$ <strong>Model menggeneralisasi dengan baik!</strong></div>
                </div>
                <div class="arch-chart-box">
                    <div class="arch-chart-label" style="color:var(--red);">3. Overfitting (Variance Tinggi)</div>
                    <div class="arch-canvas-wrap"><canvas id="m09-chart-over"></canvas></div>
                    <div class="arch-chart-note">$\\mathcal{L}_{\\text{train}}$ turun terus, $\\mathcal{L}_{\\text{val}}$ berbalik naik $\\to$ <strong>Dropout, Weight Decay ($L_2$), Early Stopping, tambah data.</strong></div>
                </div>
                <div class="arch-chart-box">
                    <div class="arch-chart-label" style="color:var(--purple);">4. Curiga Data Leakage!</div>
                    <div class="arch-canvas-wrap"><canvas id="m09-chart-leak"></canvas></div>
                    <div class="arch-chart-note">$\\mathcal{L}_{\\text{val}}$ anehnya lebih rendah dari $\\mathcal{L}_{\\text{train}}$ di awal $\\to$ <strong>Cek kebocoran split / StandardScaler / pembicara ganda!</strong></div>
                </div>
            </div>
        </div>`;

        if (typeof window.Chart !== 'function') return;

        const cs = getComputedStyle(document.documentElement);
        const cText = cs.getPropertyValue('--text').trim() || '#e6edf3';
        const cMuted = cs.getPropertyValue('--muted').trim() || '#8b949e';
        const cBorder = cs.getPropertyValue('--border').trim() || '#30363d';
        const cAcc = cs.getPropertyValue('--accent').trim() || '#58a6ff';
        const cRed = cs.getPropertyValue('--red').trim() || '#f85149';
        const cGrn = cs.getPropertyValue('--green').trim() || '#3fb950';
        const cAmb = cs.getPropertyValue('--amber').trim() || '#d29922';
        const cPur = cs.getPropertyValue('--purple').trim() || '#bc8cff';
        const cGrid = cBorder.startsWith('#') ? (cBorder + '44') : 'rgba(128, 128, 128, 0.22)';

        const epochs = ['E1', 'E3', 'E5', 'E7', 'E9', 'E11', 'E13', 'E15'];
        const specs = [
            {
                id: 'm09-chart-under',
                train: [1.45, 1.38, 1.33, 1.30, 1.28, 1.27, 1.26, 1.25],
                val: [1.50, 1.44, 1.40, 1.38, 1.36, 1.35, 1.35, 1.34],
                valColor: cAmb,
            },
            {
                id: 'm09-chart-good',
                train: [1.40, 0.96, 0.65, 0.44, 0.31, 0.23, 0.19, 0.17],
                val: [1.46, 1.04, 0.72, 0.51, 0.39, 0.31, 0.27, 0.26],
                valColor: cGrn,
            },
            {
                id: 'm09-chart-over',
                train: [1.35, 0.88, 0.54, 0.32, 0.18, 0.10, 0.05, 0.02],
                val: [1.40, 0.96, 0.68, 0.58, 0.64, 0.78, 0.95, 1.12],
                valColor: cRed,
            },
            {
                id: 'm09-chart-leak',
                train: [1.30, 1.05, 0.82, 0.65, 0.52, 0.44, 0.38, 0.34],
                val: [0.35, 0.24, 0.19, 0.15, 0.12, 0.11, 0.10, 0.09],
                valColor: cPur,
            },
        ];

        specs.forEach(sp => {
            const ctx = document.getElementById(sp.id);
            if (!ctx) return;
            const ch = new window.Chart(ctx, {
                type: 'line',
                data: {
                    labels: epochs,
                    datasets: [
                        {
                            label: 'Train Loss',
                            data: sp.train,
                            borderColor: cAcc,
                            backgroundColor: cAcc,
                            borderWidth: 2.2,
                            pointRadius: 2.5,
                            tension: 0.32,
                        },
                        {
                            label: 'Val Loss',
                            data: sp.val,
                            borderColor: sp.valColor,
                            backgroundColor: sp.valColor,
                            borderWidth: 2.2,
                            borderDash: [5, 3],
                            pointRadius: 2.5,
                            tension: 0.32,
                        },
                    ],
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: { mode: 'index', intersect: false },
                    plugins: {
                        legend: {
                            labels: { color: cText, boxWidth: 14, font: { size: 11 } },
                        },
                    },
                    scales: {
                        x: {
                            ticks: { color: cMuted, font: { size: 10 } },
                            grid: { color: cGrid },
                        },
                        y: {
                            min: 0,
                            max: 1.6,
                            ticks: { color: cMuted, font: { size: 10 }, stepSize: 0.4 },
                            grid: { color: cGrid },
                        },
                    },
                },
            });
            activeCharts.push(ch);
        });
    }

    let lastMounted = null;

    function mount(hostEl, modId) {
        if (!hostEl) return;
        destroyCharts();
        lastMounted = { hostEl, modId };
        if (modId === 'M09') {
            renderM09Charts(hostEl);
        } else {
            const html = renderDiagramForModule(modId);
            if (html) hostEl.innerHTML = html;
        }
        typeset(hostEl);
    }

    function refreshTheme() {
        if (lastMounted && lastMounted.modId === 'M09' && document.body.contains(lastMounted.hostEl)) {
            renderM09Charts(lastMounted.hostEl);
            typeset(lastMounted.hostEl);
        }
    }

    window.DLArchDiagrams = { mount, refreshTheme, destroyCharts };
})();
