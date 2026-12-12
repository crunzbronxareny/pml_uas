/*
 * DL-Forge Video Penjelasan & Referensi Embed
 * 1) 25 Video Animasi SVG + KaTeX Asli (2-3 video per modul, < 1 menit, bebas overflow)
 * 2) Suara Pendukung Prosedural Web Audio (DLVideoAudio: nada fokus + suara pergerakan)
 * 3) Embed Video YouTube Referensi terverifikasi (Indonesia < 15m & Global < 3m)
 */
window.DLVideoStudio = (() => {
    const clamp01 = (v) => Math.max(0, Math.min(1, v));
    const lerp = (a, b, t) => a + (b - a) * clamp01(t);
    const prog = (sec, s0, dur) => clamp01((sec - s0) / Math.max(0.01, dur));
    const ease = (t) => {
        t = clamp01(t);
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    };

    function typesetMath(el) {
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

    function fmtTime(s) {
        const ss = Math.max(0, Math.floor(s));
        return `${String(Math.floor(ss / 60)).padStart(2, '0')}:${String(ss % 60).padStart(2, '0')}`;
    }

    // Verified external educational YouTube videos (Indonesian < 15 min first + Global < 3 min)
    const YOUTUBE_EMBEDS = [
        // --- Bahasa Indonesia (< 15 menit, terverifikasi) ---
        { modId: 'M00', lang: 'ID', id: '0y6mUUY--Es', dur: '2m 52d', title: 'Menuruni grafik loss dengan Gradient Descent | Backpropagation (bagian 1)', channel: 'Anak AI' },
        { modId: 'M01', lang: 'ID', id: 'VmQNVsU_mPU', dur: '3m 18d', title: 'Bentuk Otaknya AI | Pengenalan Artificial Neural Network', channel: 'Anak AI' },
        { modId: 'M01', lang: 'ID', id: 'mdbJ0lv1Trc', dur: '11m 28d', title: 'Neural Network: Bagaimana Komputer Belajar? | Penjelasan Lengkap dengan Animasi', channel: 'CodeBlank' },
        { modId: 'M02', lang: 'ID', id: 'Ny12OVobIWc', dur: '3m 17d', title: 'Apa itu Underfitting dan Overfitting?', channel: 'Anak AI' },
        { modId: 'M02', lang: 'ID', id: 'ciQTDDNoMcg', dur: '3m 41d', title: 'Dropout neuron untuk mengurangi overfitting', channel: 'Anak AI' },
        { modId: 'M03', lang: 'ID', id: '3NwE3Eu8g7c', dur: '5m 29d', title: 'Mengenal Convolutional Neural Network (CNN)', channel: 'Anak AI' },
        { modId: 'M03', lang: 'ID', id: '8Uca-cPfuRM', dur: '7m 28d', title: 'CNN: Cara Komputer Melihat Gambar | Convolutional Neural Network dari Nol (Bahasa Indonesia)', channel: 'CodeBlank' },
        { modId: 'M03', lang: 'ID', id: 'INh0A88iJC8', dur: '11m 15d', title: 'Cara Kerja CNN (Convolutional Neural Network) part1 | Machine Learning Python', channel: 'elektro programming' },
        { modId: 'M04', lang: 'ID', id: '2GgGu6kMSqE', dur: '4m 08d', title: 'Pengenalan RNN (Recurrent Neural Network)', channel: 'Anak AI' },
        { modId: 'M04', lang: 'ID', id: 'orG90H9E-nI', dur: '5m 12d', title: 'Mengenal LSTM', channel: 'Anak AI' },
        { modId: 'M05', lang: 'ID', id: 'mRAAZfzTq5U', dur: '5m 36d', title: 'Ringkasan Transformer', channel: 'Anak AI' },
        { modId: 'M06', lang: 'ID', id: 'HArTizIr_4g', dur: '7m 06d', title: 'GAN22 | Code DCGAN di Google Colab | Generative Adversarial Network', channel: 'JCOp Untuk Indonesia' },
        { modId: 'M07', lang: 'ID', id: 'kRISsk1pEKQ', dur: '6m 42d', title: 'No Code #2 - LLM Knowledge | Episode AI #92', channel: 'Abel K Widodo' },
        { modId: 'M07', lang: 'ID', id: 'H_BjGBDatm4', dur: '6m 54d', title: 'Metode IndoBERT: Revolusi NLP Bahasa Indonesia | Teori, Implementasi & Analisis Sentimen Akurat', channel: 'DR1' },
        { modId: 'M07', lang: 'ID', id: 'u78D4KEdpWE', dur: '3m 33d', title: 'Neural Network Compression dan 4 caranya', channel: 'Anak AI' },
        { modId: 'M09', lang: 'ID', id: 'M7O19hljzDE', dur: '4m 02d', title: 'Bedanya Accuracy, Precision, Recall, dan F1', channel: 'Anak AI' },
        { modId: 'M09', lang: 'ID', id: 'pD6Jbnt4l2M', dur: '5m 59d', title: 'Evaluasi Model Klasifikasi Machine Learning di Excel | Accuracy, Precision, Recall & F1-Score', channel: 'adi suwondo' },
        { modId: 'M10_EXTRA', lang: 'ID', id: 'Gufx35CtbjI', dur: '3m 50d', title: 'Bagaimana cara transfer learning pada deep learning?', channel: 'Anak AI' },
        { modId: 'M10_EXTRA', lang: 'ID', id: 'CSWDixzan4I', dur: '3m 39d', title: 'Pengenalan Reinforcement Learning beserta hal aneh yang bisa terjadi', channel: 'Anak AI' },
        // --- Global Ringkas (< 3 menit, English) ---
        { modId: 'M00', lang: 'EN', id: '_QzwKfQ3b8Y', dur: '1m 53d', title: 'Gradient Descent in 100 Seconds', channel: 'Infinite Codes' },
        { modId: 'M00', lang: 'EN', id: 'PeMlggyqz0Y', dur: '2m 34d', title: 'Machine Learning Explained in 100 Seconds', channel: 'Fireship' },
        { modId: 'M01', lang: 'EN', id: '3TeEqgqPK8M', dur: '2m 26d', title: 'Neural Networks in 100 seconds', channel: 'Infinite Codes' },
        { modId: 'M01', lang: 'EN', id: 'eb4UowDFico', dur: '1m 51d', title: 'Deep Learning in 100 seconds', channel: 'Infinite Codes' },
        { modId: 'M02', lang: 'EN', id: 'ORMx45xqWkA', dur: '2m 42d', title: 'PyTorch in 100 Seconds (Autograd & Training)', channel: 'Fireship' },
        { modId: 'M02', lang: 'EN', id: 'i8NETqtGHms', dur: '2m 39d', title: 'TensorFlow in 100 Seconds', channel: 'Fireship' },
        { modId: 'M03', lang: 'EN', id: 'vdqbAum4fuo', dur: '2m 51d', title: 'Convolutional Neural Network (CNN) explained in THREE minutes', channel: 'Ptolémé' },
        { modId: 'M03', lang: 'EN', id: '8LmtNXQTyiw', dur: '1m 56d', title: 'Computer Vision in 100 Seconds', channel: 'Infinite Codes' },
        { modId: 'M05', lang: 'EN', id: 'l4gPkeybVnU', dur: '2m 00d', title: 'Transformers in 100 seconds', channel: 'Infinite Codes' },
        { modId: 'M06', lang: 'EN', id: 'IEJkS4AzWaY', dur: '1m 47d', title: 'Generative AI in 100 seconds', channel: 'Infinite Codes' },
        { modId: 'M06', lang: 'EN', id: 'U0NWp8M5DGw', dur: '2m 27d', title: 'How Generative AI Works in 3 Minutes | Ep. 1', channel: 'Pranav Innovates' },
        { modId: 'M07', lang: 'EN', id: '_rivENRG1-4', dur: '2m 00d', title: 'GPTs in 100 seconds', channel: 'Infinite Codes' },
    ];

    // Local narrated MP4 videos stored in assets/videos/ (PML Kartun Ep. 01-10 + Pembahasan CW 1-4)
    const LOCAL_MP4_VIDEOS = [
        {
            id: 'MP4_EP01', kind: 'kartun', badge: 'Kartun Ep. 01', mods: ['M00'],
            file: 'PML Kartun Episode 01 bersuara.mp4',
            title: 'Episode 1: Probabilitas, Bayes, dan MLE',
            summary: '3 aturan probabilitas, Teorema Bayes & base rate fallacy, MLE vs MAP, serta entropi & divergensi KL.'
        },
        {
            id: 'MP4_EP02', kind: 'kartun', badge: 'Kartun Ep. 02', mods: ['M00', 'M09'],
            file: 'PML Kartun Episode 02 bersuara.mp4',
            title: 'Episode 2: Fondasi ML: Regresi, Klasifikasi, dan Evaluasi',
            summary: 'OLS, Gradient Descent, overfitting, regresi logistik, confusion matrix, F1-score, kebocoran data, dan selang kepercayaan akurasi.'
        },
        {
            id: 'MP4_EP03', kind: 'kartun', badge: 'Kartun Ep. 03', mods: ['M01', 'M02'],
            file: 'PML Kartun Episode 03 bersuara.mp4',
            title: 'Episode 3: Jaringan Saraf dan Backpropagation',
            summary: 'Masalah XOR, fungsi aktivasi, aturan rantai backprop, vanishing/exploding gradient, inisialisasi Xavier/He, BatchNorm, Optimizer, dan Dropout.'
        },
        {
            id: 'MP4_EP04', kind: 'kartun', badge: 'Kartun Ep. 04', mods: ['M03'],
            file: 'PML Kartun Episode 04 bersuara.mp4',
            title: 'Episode 4: CNN dan Computer Vision',
            summary: 'Conv2D, rumus ukuran output & parameter, pooling/ResNet, deteksi objek (Faster R-CNN/YOLO), IoU/NMS/mAP, U-Net/Dice, dan Grad-CAM.'
        },
        {
            id: 'MP4_EP05', kind: 'kartun', badge: 'Kartun Ep. 05', mods: ['M06'],
            file: 'PML Kartun Episode 05 bersuara.mp4',
            title: 'Episode 5: Model Generatif: Autoencoder, VAE, GAN, Diffusion',
            summary: 'AE/DAE, VAE dengan ELBO & reparameterization trick, GAN minimax & mode collapse, serta model difusi DDPM.'
        },
        {
            id: 'MP4_EP06', kind: 'kartun', badge: 'Kartun Ep. 06', mods: ['M04', 'M05'],
            file: 'PML Kartun Episode 06 bersuara.mp4',
            title: 'Episode 6: RNN, Attention, dan Transformer',
            summary: 'Vanilla RNN (CW3), vanishing gradient/LSTM, Bahdanau Attention (CW3), Scaled Dot-Product Self-Attention (CW3), Positional Encoding & Causal Mask.'
        },
        {
            id: 'MP4_EP07', kind: 'kartun', badge: 'Kartun Ep. 07', mods: ['M07', 'M10_EXTRA'],
            file: 'PML Kartun Episode 07 bersuara.mp4',
            title: 'Episode 7: NLP: Word Vectors dan Pretraining',
            summary: 'One-hot/TF-IDF, Skip-Gram (CW4) & Negative Sampling, arsitektur BERT/GPT/T5, tokenisasi BPE, dan Perplexity.'
        },
        {
            id: 'MP4_EP08', kind: 'kartun', badge: 'Kartun Ep. 08', mods: ['M07'],
            file: 'PML Kartun Episode 08 bersuara.mp4',
            title: 'Episode 8: LLM: Fine-tuning, RLHF, DPO, Prompting, dan PEFT',
            summary: 'Supervised Fine-Tuning (SFT), RLHF (Bradley-Terry & penalti KL), DPO, LoRA/PEFT, serta teknik prompting zero/few-shot & Chain-of-Thought.'
        },
        {
            id: 'MP4_EP09', kind: 'kartun', badge: 'Kartun Ep. 09', mods: ['M10_EXTRA', 'M04'],
            file: 'PML Kartun Episode 09 bersuara.mp4',
            title: 'Episode 9: Speech: ASR dan TTS',
            summary: 'Framing 25ms, spektrogram Mel & Nyquist, CTC Loss & contoh CW4 ("ia"), Whisper, metrik WER/RTF, serta FastPitch/HiFi-GAN/VITS.'
        },
        {
            id: 'MP4_EP10', kind: 'kartun', badge: 'Kartun Ep. 10', mods: ['M10_EXTRA'],
            file: 'PML Kartun Episode 10 bersuara.mp4',
            title: 'Episode 10: Reinforcement Learning',
            summary: 'MDP, trajektori (CW4), discounted return, dinamika kebijakan $(P_\\pi, r_\\pi)$, persamaan Bellman, Q-learning vs SARSA, dan RL pada LLM.'
        },
        {
            id: 'MP4_CW1', kind: 'cw', cwId: 'CW1', badge: 'Pembahasan CW #1', mods: ['M00', 'M09'],
            file: 'Pembahasan CW1 PML bersuara.mp4',
            title: 'Pembahasan CW #1 — Probabilitas, Teorema Bayes & MLE Bernoulli',
            summary: 'Video pembahasan bersuara langkah demi langkah untuk Individual Coursework #1 (distribusi bersama, Bayes base-rate, MLE Bernoulli).'
        },
        {
            id: 'MP4_CW2', kind: 'cw', cwId: 'CW2', badge: 'Pembahasan CW #2', mods: ['M01', 'M02', 'M03', 'M09'],
            file: 'Pembahasan CW2 PML bersuara.mp4',
            title: 'Pembahasan CW #2 — Backprop ANN, CNN GD & Selang Kepercayaan',
            summary: 'Video pembahasan bersuara Individual Coursework #2 (backprop MLP 1 hidden layer, CNN feature map & gradient descent, selang kepercayaan).'
        },
        {
            id: 'MP4_CW3', kind: 'cw', cwId: 'CW3', badge: 'Pembahasan CW #3', mods: ['M04', 'M05'],
            file: 'Pembahasan CW3 PML bersuara.mp4',
            title: 'Pembahasan CW #3 — Vanilla RNN, Bahdanau Attention & Self-Attention',
            summary: 'Video pembahasan bersuara Individual Coursework #3 (unrolling Vanilla RNN, energi/bobot Bahdanau, skor & bobot Self-Attention).'
        },
        {
            id: 'MP4_CW4', kind: 'cw', cwId: 'CW4', badge: 'Pembahasan CW #4', mods: ['M07', 'M10_EXTRA'],
            file: 'Pembahasan CW4 PML bersuara.mp4',
            title: 'Pembahasan CW #4 — Skip-Gram NLP, Speech CTC Loss & RL MDP',
            summary: 'Video pembahasan bersuara Individual Coursework #4 (gradien Skip-Gram, dinamika CTC align "ia", serta MDP/Bellman tanpa kalkulator).'
        },
    ];

    function mp4Src(file) {
        return `assets/videos/${encodeURIComponent(file)}`;
    }

    const VIDEOS = [
        // ---- M00 (2 videos) ----
        {
            id: 'V_M00_A', modId: 'M00', shortTitle: 'M00 #1: Sigmoid, BCE & GD',
            title: 'Sigmoid, BCE Loss & 1 Langkah Gradient Descent',
            duration: 45,
            summary: 'Dari logit z ke peluang sigmoid, penyederhanaan gradien p - y, hingga pembaruan bobot theta(1).',
            scenes: [
                { t: 0, label: '1. Kurva Sigmoid', caption: 'Sigmoid memetakan skor sembarang $z$ menjadi probabilitas rapi $p = \\sigma(z) \\in (0, 1)$.' },
                { t: 11, label: '2. Gradien $(\\mathbf{p} - \\mathbf{y})$', caption: 'Turunan Sigmoid digabung Binary Cross-Entropy saling meniadakan penyebutnya sehingga gradiennya cukup $\\frac{1}{m}\\mathbf{X}^T(\\mathbf{p} - \\mathbf{y})$.' },
                { t: 22, label: '3. Hitung L1..L4', caption: 'Substitusi $z_1 = 0.6 \\to p_1 = 0.6457$ dan $z_2 = -0.4 \\to p_2 = 0.4013$, lalu hitung vektor error $\\mathbf{e} = \\mathbf{p} - \\mathbf{y}$.' },
                { t: 34, label: '4. Update Bobot & Cek', caption: 'Satu langkah Gradient Descent ($\\eta = 1.0$) menggeser bobot menjadi $\\boldsymbol{\\theta}^{(1)} = [0.0765,\\; 0.8778]^T$ dan loss turun dari $0.4752 \\to 0.3482$!' },
            ],
            steps: [
                { t: 2, label: 'Rumus Forward Sigmoid', math: '$\\mathbf{z} = \\mathbf{X}\\boldsymbol{\\theta}, \\quad \\mathbf{p} = \\sigma(\\mathbf{z}) = \\frac{1}{1+e^{-\\mathbf{z}}}$' },
                { t: 11, label: 'Kunci Sigmoid + BCE', math: '$\\nabla_{\\boldsymbol{\\theta}} J = \\frac{1}{m}\\mathbf{X}^T(\\mathbf{p} - \\mathbf{y})$' },
                { t: 22, label: 'L1–L2: Logit & Peluang', math: '$\\mathbf{z} = \\begin{bmatrix}0.6 \\\\ -0.4\\end{bmatrix} \\implies \\mathbf{p} = \\begin{bmatrix}0.6457 \\\\ 0.4013\\end{bmatrix}$' },
                { t: 28, label: 'L3–L4: Loss & Gradien', math: '$J^{(0)} = 0.4752, \\quad \\mathbf{g} = \\begin{bmatrix}0.0235 \\\\ -0.3778\\end{bmatrix}$' },
                { t: 34, label: 'Hasil Update (eta = 1.0)', math: '$\\boldsymbol{\\theta}^{(1)} = \\begin{bmatrix}0.1 \\\\ 0.5\\end{bmatrix} - \\mathbf{g} = \\begin{bmatrix}0.0765 \\\\ 0.8778\\end{bmatrix}$' },
            ],
            svg(sec) {
                let pts = '';
                const sweep = ease(prog(sec, 0, 5));
                const nPts = 60;
                for (let i = 0; i <= Math.floor(nPts * Math.max(0.05, sweep)); i++) {
                    const z = -3.5 + (7 * i) / nPts;
                    const p = 1 / (1 + Math.exp(-z));
                    const x = 60 + ((z + 3.5) / 7) * 420;
                    const y = 255 - p * 180;
                    pts += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1) + ' ';
                }
                const dotZ = lerp(-2.2, 0.6, ease(prog(sec, 12, 12)));
                const dotP = 1 / (1 + Math.exp(-dotZ));
                const dx = 60 + ((dotZ + 3.5) / 7) * 420;
                const dy = 255 - dotP * 180;
                const showSamplePts = sec >= 22;
                const barProg = ease(prog(sec, 34, 6));
                const lossVal = lerp(0.4752, 0.3482, barProg);
                return `<svg viewBox="0 0 540 360">
                    <text x="24" y="28" fill="#94a3b8" font-size="13" font-weight="700">PLOT KURVA SIGMOID &amp; PENURUNAN LOSS</text>
                    <line x1="60" y1="255" x2="490" y2="255" stroke="#475569" stroke-width="1.5"/>
                    <line x1="270" y1="60" x2="270" y2="270" stroke="#475569" stroke-width="1.5" stroke-dasharray="4 4"/>
                    <text x="480" y="274" fill="#94a3b8" font-size="12" text-anchor="end">z</text>
                    <text x="278" y="72" fill="#94a3b8" font-size="12">p = 1.0</text>
                    <path d="${pts}" fill="none" stroke="#38bdf8" stroke-width="4" stroke-linecap="round"/>
                    <circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="7" fill="#f59e0b"/>
                    ${showSamplePts ? `
                        <circle cx="${(60 + ((0.6 + 3.5) / 7) * 420).toFixed(1)}" cy="${(255 - 0.6457 * 180).toFixed(1)}" r="6" fill="#10b981"/>
                        <text x="310" y="124" fill="#6ee7b7" font-size="12" font-weight="700">z1=0.6 -> p1=0.6457</text>
                        <circle cx="${(60 + ((-0.4 + 3.5) / 7) * 420).toFixed(1)}" cy="${(255 - 0.4013 * 180).toFixed(1)}" r="6" fill="#fb7185"/>
                        <text x="115" y="192" fill="#fda4af" font-size="12" font-weight="700">z2=-0.4 -> p2=0.4013</text>
                    ` : ''}
                    <rect x="60" y="294" width="420" height="44" rx="10" fill="#1e293b" stroke="#334155"/>
                    <text x="76" y="321" fill="#cbd5e1" font-size="13" font-weight="700">Loss J:</text>
                    <rect x="135" y="307" width="${(lossVal / 0.55) * 240}" height="18" rx="6" fill="${barProg > 0.5 ? '#10b981' : '#38bdf8'}"/>
                    <text x="466" y="321" fill="#a7f3d0" font-size="14" font-weight="700" text-anchor="end">${lossVal.toFixed(4)}</text>
                </svg>`;
            },
        },
        {
            id: 'V_M00_B', modId: 'M00', shortTitle: 'M00 #2: Ridge & Softmax T',
            title: 'Temperatur Softmax (T=1 vs T=2) & Entropi Distribusi',
            duration: 42,
            summary: 'Melihat bagaimana menaikkan temperatur T meratakan probabilitas Softmax sekaligus menaikkan entropi.',
            scenes: [
                { t: 0, label: '1. Logit Tajam ($T=1$)', caption: 'Pada suhu $T = 1.0$, selisih logit $[4.0,\\; 2.0]^T$ menghasilkan peluang yang sangat yakin pada kelas 1 ($0.8808$ vs $0.1192$).' },
                { t: 14, label: '2. Naikkan Suhu ($T=2$)', caption: 'Membagi logit dengan $T = 2$ mengubahnya jadi $[2.0,\\; 1.0]^T$: peluang bergeser lebih merata ($0.7311$ vs $0.2689$).' },
                { t: 28, label: '3. Dampak pada LLM', caption: 'Temperatur rendah ($T \\to 0$) memilih kata deterministik/aman, sedangkan $T > 1$ menaikkan entropi dan keberagaman keluaran.' },
            ],
            steps: [
                { t: 1, label: 'Rumus Softmax Temperatur', math: '$p_i = \\frac{\\exp(z_i / T)}{\\sum_j \\exp(z_j / T)}$' },
                { t: 6, label: 'Suhu T = 1.0 (Standar)', math: '$\\mathbf{z} = \\begin{bmatrix}4.0 \\\\ 2.0\\end{bmatrix} \\implies \\mathbf{p} = \\begin{bmatrix}0.8808 \\\\ 0.1192\\end{bmatrix}$' },
                { t: 16, label: 'Suhu T = 2.0 (Lebih Rata)', math: '$\\mathbf{z}/2 = \\begin{bmatrix}2.0 \\\\ 1.0\\end{bmatrix} \\implies \\mathbf{p} = \\begin{bmatrix}0.7311 \\\\ 0.2689\\end{bmatrix}$' },
                { t: 28, label: 'Hubungan Entropi', math: '$T \\uparrow \\implies \\text{Entropi } H(\\mathbf{p}) \\uparrow \\text{ (lebih kreatif)}$' },
            ],
            svg(sec) {
                const mix = ease(prog(sec, 14, 7));
                const p1 = lerp(0.8808, 0.7311, mix);
                const p2 = lerp(0.1192, 0.2689, mix);
                const tVal = lerp(1.0, 2.0, mix);
                return `<svg viewBox="0 0 540 360">
                    <text x="24" y="28" fill="#94a3b8" font-size="13" font-weight="700">PERGESERAN PROBABILITAS SAAT TEMPERATUR T NAIK (${tVal.toFixed(2)})</text>
                    <line x1="60" y1="265" x2="480" y2="265" stroke="#475569" stroke-width="1.5"/>
                    <rect x="130" y="${(265 - p1 * 185).toFixed(1)}" width="100" height="${(p1 * 185).toFixed(1)}" rx="8" fill="#38bdf8"/>
                    <text x="180" y="${(253 - p1 * 185).toFixed(1)}" fill="#7dd3fc" font-size="16" font-weight="700" text-anchor="middle">${p1.toFixed(4)}</text>
                    <text x="180" y="286" fill="#cbd5e1" font-size="13" text-anchor="middle">Kelas 1 (z=4)</text>

                    <rect x="300" y="${(265 - p2 * 185).toFixed(1)}" width="100" height="${(p2 * 185).toFixed(1)}" rx="8" fill="#f59e0b"/>
                    <text x="350" y="${(253 - p2 * 185).toFixed(1)}" fill="#fcd34d" font-size="16" font-weight="700" text-anchor="middle">${p2.toFixed(4)}</text>
                    <text x="350" y="286" fill="#cbd5e1" font-size="13" text-anchor="middle">Kelas 2 (z=2)</text>

                    <rect x="55" y="304" width="430" height="40" rx="8" fill="#1e293b" stroke="#334155"/>
                    <text x="270" y="329" fill="#6ee7b7" font-size="13" font-weight="700" text-anchor="middle">T lebih tinggi menyebarkan peluang ke kelas lain secara halus</text>
                </svg>`;
            },
        },
        {
            id: 'V_M00_C', modId: 'M00', shortTitle: 'M00 #3: Matriks, MLE & KL',
            title: 'Perkalian Matriks [m×k][k×n], MLE vs MAP & KL Divergence',
            duration: 46,
            summary: 'Cara cepat cek dimensi matriks, peran prior Gaussian pada MAP, serta jarak distribusi KL(P||Q).',
            scenes: [
                { t: 0, label: '1. Kunci Dimensi Matriks', caption: 'Pada $\\mathbf{C} = \\mathbf{A}\\mathbf{B}$, dimensi dalam ($k$) harus kembar agar baris $[1\\times k]$ bisa dikalikan kolom $[k\\times 1]$, menyisakan ukuran $[m\\times n]$.' },
                { t: 12, label: '2. Dot Product Baris × Kolom', caption: 'Setiap sel $C_{ij}$ adalah jumlah perkalian pasangan elemen ke-$t$: $\\sum_{t=1}^k A_{it}B_{tj}$.' },
                { t: 24, label: '3. MLE vs MAP (+ Prior)', caption: 'MLE hanya memaksimalkan kecocokan data $\\log P(\\mathcal{D}|\\theta)$, sedangkan MAP menambahkan *prior* $-\\frac{\\lambda}{2}\\|\\theta\\|_2^2$ yang menarik bobot agar tidak ekstrem.' },
                { t: 35, label: '4. Entropi Silang & Jarak KL', caption: '$H(P,Q) = H(P) + D_{\\mathrm{KL}}(P\\|Q)$: meminimalkan *Cross-Entropy* otomatis mengecilkan selisih distribusi $Q$ terhadap target $P$!' },
            ],
            steps: [
                { t: 2, label: 'Syarat Perkalian Matriks', math: '$[m \\times \\mathbf{k}] \\cdot [\\mathbf{k} \\times n] \\to [m \\times n]$' },
                { t: 12, label: 'Contoh Dot Product', math: '$[2,\\; -1] \\cdot [3,\\; 4]^T = 2(3) + (-1)(4) = 2$' },
                { t: 24, label: 'MAP = Log-Likelihood + Prior', math: '$\\hat{\\theta}_{\\mathrm{MAP}} = \\arg\\max_{\\theta} \\big[\\log P(\\mathcal{D}|\\theta) - \\frac{\\lambda}{2}\\|\\theta\\|_2^2\\big]$' },
                { t: 35, label: 'Hubungan CE & KL', math: '$D_{\\mathrm{KL}}(P\\|Q) = \\sum_i P_i \\ln\\frac{P_i}{Q_i} \\ge 0$' },
            ],
            svg(sec) {
                const dotMove = ease(prog(sec, 10, 10));
                const mapShift = ease(prog(sec, 24, 9));
                const klProg = ease(prog(sec, 35, 9));
                const q1 = lerp(0.35, 0.78, klProg);
                const q2 = 1 - q1;
                const kl = 0.8 * Math.log(0.8 / q1) + 0.2 * Math.log(0.2 / q2);
                const activeCell = Math.floor(dotMove * 4) % 4;
                const rowY = activeCell < 2 ? 102 : 138;
                const colX = activeCell % 2 === 0 ? 258 : 300;
                const mapX = lerp(395, 345, mapShift);
                return `<svg viewBox="0 0 540 360">
                    <text x="24" y="28" fill="#94a3b8" font-size="13" font-weight="700">DIMENSI MATRIKS, PRIOR MAP &amp; JARAK KL</text>
                    <rect x="24" y="48" width="492" height="140" rx="10" fill="#1e293b" stroke="#334155"/>
                    <text x="40" y="72" fill="#7dd3fc" font-size="12" font-weight="700">1) A [2x3]  x  B [3x2]  ->  C [2x2]</text>
                    <rect x="44" y="88" width="128" height="74" rx="8" fill="#0f172a" stroke="#38bdf8"/>
                    <rect x="48" y="${rowY - 12}" width="120" height="24" rx="5" fill="#0ea5e9" fill-opacity="0.28"/>
                    <text x="108" y="114" fill="#e2e8f0" font-size="13" text-anchor="middle">2   -1   1</text>
                    <text x="108" y="148" fill="#e2e8f0" font-size="13" text-anchor="middle">0    3   2</text>

                    <text x="196" y="130" fill="#fbbf24" font-size="18" font-weight="800" text-anchor="middle">x</text>

                    <rect x="220" y="84" width="110" height="82" rx="8" fill="#0f172a" stroke="#38bdf8"/>
                    <rect x="${colX - 18}" y="88" width="36" height="74" rx="5" fill="#10b981" fill-opacity="0.24"/>
                    <text x="275" y="108" fill="#e2e8f0" font-size="12.5" text-anchor="middle">3    1</text>
                    <text x="275" y="130" fill="#e2e8f0" font-size="12.5" text-anchor="middle">4   -2</text>
                    <text x="275" y="152" fill="#e2e8f0" font-size="12.5" text-anchor="middle">1    0</text>

                    <text x="354" y="130" fill="#fbbf24" font-size="18" font-weight="800" text-anchor="middle">=</text>

                    <rect x="378" y="88" width="118" height="74" rx="8" fill="#0f172a" stroke="#10b981"/>
                    <text x="437" y="116" fill="#6ee7b7" font-size="14" font-weight="700" text-anchor="middle">3     4</text>
                    <text x="437" y="148" fill="#6ee7b7" font-size="14" font-weight="700" text-anchor="middle">14   -6</text>

                    <rect x="24" y="202" width="240" height="140" rx="10" fill="#1e293b" stroke="#334155"/>
                    <text x="38" y="224" fill="#c4b5fd" font-size="12" font-weight="700">2) MAP menarik puncak ke 0</text>
                    <line x1="40" y1="318" x2="246" y2="318" stroke="#475569" stroke-width="1.5"/>
                    <path d="M52 318 Q175 210 232 318" fill="none" stroke="#94a3b8" stroke-width="2" stroke-dasharray="4 3"/>
                    <path d="M52 318 Q135 215 215 318" fill="none" stroke="#a855f7" stroke-width="3"/>
                    <circle cx="${(mapX * 0.42).toFixed(1)}" cy="264" r="6" fill="#f59e0b"/>
                    <text x="144" y="335" fill="#cbd5e1" font-size="11" text-anchor="middle">MLE (putus) vs MAP (tarikan prior L2)</text>

                    <rect x="276" y="202" width="240" height="140" rx="10" fill="#1e293b" stroke="#334155"/>
                    <text x="290" y="224" fill="#6ee7b7" font-size="12" font-weight="700">3) Jarak KL(P||Q) -> 0</text>
                    <text x="294" y="252" fill="#94a3b8" font-size="11">P1 = 0.80</text>
                    <rect x="358" y="241" width="112" height="14" rx="4" fill="#38bdf8"/>
                    <text x="294" y="276" fill="#94a3b8" font-size="11">Q1 = ${q1.toFixed(2)}</text>
                    <rect x="358" y="265" width="${(q1 * 140).toFixed(1)}" height="14" rx="4" fill="#10b981"/>
                    <text x="396" y="318" fill="#fde68a" font-size="13" font-weight="700" text-anchor="middle">D_KL = ${kl.toFixed(4)} nat</text>
                </svg>`;
            },
        },

        // ---- M01 (2 videos — FIXED M01!) ----
        {
            id: 'V_M01_A', modId: 'M01', shortTitle: 'M01 #1: Forward & Backprop',
            title: 'MLP 2-Lapis: Sinyal di Sepanjang Jalur Garis & Bobotnya',
            duration: 48,
            summary: 'Setiap sinyal maju dan gelombang delta mundur bergerak persis menyusuri 6 garis koneksi beserta bobot W1 & W2.',
            scenes: [
                { t: 0, label: '1. Forward Lapis 1 ($\\mathbf{W}^{[1]}$)', caption: 'Sinyal input $x_1=1$ dan $x_2=2$ bergerak menyusuri 4 garis berbobot $\\mathbf{W}^{[1]} = \\begin{bmatrix}0.4 & -0.1\\\\ 0.2 & 0.3\\end{bmatrix}$ menuju neuron ReLU $a_1$ dan $a_2$.' },
                { t: 11, label: '2. Forward Lapis 2 ($\\mathbf{W}^{[2]}$)', caption: 'Aktivasi $a_1=0.2$ dan $a_2=0.8$ diteruskan lewat garis berbobot $\\mathbf{W}^{[2]} = [0.5,\\; -0.2]$ ke output Sigmoid $a^{[2]} = 0.4850$.' },
                { t: 22, label: '3. Backprop Lapis 2 ($\\delta^{[2]}$)', caption: 'Error awal $\\delta^{[2]} = -0.5150$ berjalan mundur tepat sepanjang garis $\\mathbf{W}^{[2]}$ untuk menghitung $d\\mathbf{W}^{[2]}$ dan memantul ke layer 1.' },
                { t: 34, label: '4. Backprop Lapis 1 ($\\boldsymbol{\\delta}^{[1]}$)', caption: 'Gradien merah $\\boldsymbol{\\delta}^{[1]} = [-0.3605,\\; 0.2575]^T$ kembali di sepanjang 4 garis $\\mathbf{W}^{[1]}$ untuk menghitung $d\\mathbf{W}^{[1]}$.' },
            ],
            steps: [
                { t: 1, label: 'L1: Forward ke Layer 1', math: '$\\mathbf{z}^{[1]} = \\mathbf{W}^{[1]}\\mathbf{x} + \\mathbf{b}^{[1]} = [0.2,\\; 0.8]^T = \\mathbf{a}^{[1]}$' },
                { t: 11, label: 'L2: Forward ke Output', math: '$z^{[2]} = 0.5(0.2) - 0.2(0.8) = -0.06 \\implies a^{[2]} = 0.4850$' },
                { t: 22, label: 'Backprop Ujung & dW2', math: '$\\delta^{[2]} = -0.5150, \\quad d\\mathbf{W}^{[2]} = [-0.1030,\\; -0.4120]$' },
                { t: 32, label: 'Pantul Error ke Layer 1', math: '$\\boldsymbol{\\delta}^{[1]} = (\\mathbf{W}^{[2]T}\\delta^{[2]}) \\odot \\text{ReLU}^{\\prime}(\\mathbf{z}^{[1]}) = \\begin{bmatrix}-0.3605 \\\\ 0.2575\\end{bmatrix}$' },
                { t: 39, label: 'Gradien Bobot Layer 1', math: '$d\\mathbf{W}^{[1]} = \\boldsymbol{\\delta}^{[1]}\\mathbf{x}^T = \\begin{bmatrix}-0.3605 & -0.7210 \\\\ 0.2575 & 0.5150\\end{bmatrix}$' },
            ],
            svg(sec) {
                const nX1 = { x: 82, y: 112 }, nX2 = { x: 82, y: 238 };
                const nA1 = { x: 256, y: 112 }, nA2 = { x: 256, y: 238 };
                const nY  = { x: 440, y: 175 };
                const edges1 = [
                    { a: nX1, b: nA1, w: '0.4', lx: 169, ly: 100 },
                    { a: nX2, b: nA1, w: '-0.1', lx: 138, ly: 154 },
                    { a: nX1, b: nA2, w: '0.2', lx: 138, ly: 196 },
                    { a: nX2, b: nA2, w: '0.3', lx: 169, ly: 256 },
                ];
                const edges2 = [
                    { a: nA1, b: nY, w: '0.5', lx: 350, ly: 130 },
                    { a: nA2, b: nY, w: '-0.2', lx: 350, ly: 226 },
                ];

                const drawPulse = (edges, tVal, color) => {
                    if (tVal <= 0 || tVal >= 1) return '';
                    return edges.map(e => {
                        const px = lerp(e.a.x, e.b.x, tVal);
                        const py = lerp(e.a.y, e.b.y, tVal);
                        return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="6.5" fill="${color}"/>`;
                    }).join('');
                };

                const f1 = (sec >= 1 && sec < 11) ? clamp01(((sec - 1) % 5) / 5) : 0;
                const f2 = (sec >= 11 && sec < 22) ? clamp01(((sec - 11) % 5.5) / 5.5) : 0;
                const b2 = (sec >= 22 && sec < 33) ? clamp01(((sec - 22) % 5.5) / 5.5) : 0;
                const b1 = (sec >= 33) ? clamp01(((sec - 33) % 5) / 5) : 0;

                const revEdges2 = edges2.map(e => ({ a: e.b, b: e.a }));
                const revEdges1 = edges1.map(e => ({ a: e.b, b: e.a }));

                const renderEdges = (list, activeColor) => list.map(e => `
                    <line x1="${e.a.x}" y1="${e.a.y}" x2="${e.b.x}" y2="${e.b.y}" stroke="${activeColor}" stroke-width="2.5"/>
                    <rect x="${e.lx - 18}" y="${e.ly - 10}" width="36" height="17" rx="4" fill="#0f172a" stroke="#334155"/>
                    <text x="${e.lx}" y="${e.ly + 2}" fill="#fde68a" font-size="10.5" font-weight="700" text-anchor="middle">${e.w}</text>
                `).join('');

                return `<svg viewBox="0 0 540 360">
                    <text x="24" y="28" fill="#94a3b8" font-size="13" font-weight="700">SINYAL &amp; PENIMBANG BERGERAK PERSIS DI JALUR GARIS</text>
                    ${renderEdges(edges1, sec >= 33 ? '#fb7185' : (sec < 11 ? '#38bdf8' : '#334155'))}
                    ${renderEdges(edges2, (sec >= 22 && sec < 33) ? '#fb7185' : ((sec >= 11 && sec < 22) ? '#38bdf8' : '#334155'))}

                    ${f1 > 0 ? drawPulse(edges1, f1, '#38bdf8') : ''}
                    ${f2 > 0 ? drawPulse(edges2, f2, '#38bdf8') : ''}
                    ${b2 > 0 ? drawPulse(revEdges2, b2, '#fb7185') : ''}
                    ${b1 > 0 ? drawPulse(revEdges1, b1, '#fb7185') : ''}

                    <circle cx="${nX1.x}" cy="${nX1.y}" r="26" fill="#0f2942" stroke="#38bdf8" stroke-width="2.5"/>
                    <text x="${nX1.x}" y="${nX1.y + 4}" fill="#e2e8f0" font-size="12.5" font-weight="700" text-anchor="middle">x1=1</text>
                    <circle cx="${nX2.x}" cy="${nX2.y}" r="26" fill="#0f2942" stroke="#38bdf8" stroke-width="2.5"/>
                    <text x="${nX2.x}" y="${nX2.y + 4}" fill="#e2e8f0" font-size="12.5" font-weight="700" text-anchor="middle">x2=2</text>

                    <circle cx="${nA1.x}" cy="${nA1.y}" r="30" fill="#1e293b" stroke="${sec >= 30 ? '#fb7185' : '#10b981'}" stroke-width="2.5"/>
                    <text x="${nA1.x}" y="${nA1.y - 2}" fill="#6ee7b7" font-size="11.5" font-weight="700" text-anchor="middle">a1=0.2</text>
                    <text x="${nA1.x}" y="${nA1.y + 13}" fill="#fda4af" font-size="10.5" text-anchor="middle">${sec >= 30 ? 'd=-0.36' : 'ReLU'}</text>

                    <circle cx="${nA2.x}" cy="${nA2.y}" r="30" fill="#1e293b" stroke="${sec >= 30 ? '#fb7185' : '#10b981'}" stroke-width="2.5"/>
                    <text x="${nA2.x}" y="${nA2.y - 2}" fill="#6ee7b7" font-size="11.5" font-weight="700" text-anchor="middle">a2=0.8</text>
                    <text x="${nA2.x}" y="${nA2.y + 13}" fill="#fda4af" font-size="10.5" text-anchor="middle">${sec >= 30 ? 'd=+0.26' : 'ReLU'}</text>

                    <circle cx="${nY.x}" cy="${nY.y}" r="36" fill="#1e293b" stroke="${sec >= 22 ? '#fb7185' : '#f59e0b'}" stroke-width="3"/>
                    <text x="${nY.x}" y="${nY.y - 3}" fill="#fde68a" font-size="12" font-weight="700" text-anchor="middle">a=0.485</text>
                    <text x="${nY.x}" y="${nY.y + 14}" fill="#fda4af" font-size="11" font-weight="700" text-anchor="middle">${sec >= 22 ? 'd2=-0.515' : 'Sigmoid'}</text>

                    <rect x="40" y="298" width="460" height="40" rx="8" fill="#1e293b" stroke="#334155"/>
                    <text x="270" y="323" fill="${sec >= 22 ? '#fda4af' : '#7dd3fc'}" font-size="12.5" font-weight="700" text-anchor="middle">
                        ${sec >= 33 ? 'Gelombang Backprop d1 berjalan mundur di sepanjang 4 garis W1!' : sec >= 22 ? 'Error delta2 memantul mundur melewati garis v1=0.5, v2=-0.2' : 'Titik sinyal biru mengalir sepanjang garis berbobot W1 & W2'}
                    </text>
                </svg>`;
            },
        },
        {
            id: 'V_M01_B', modId: 'M01', shortTitle: 'M01 #2: ReLU Mati vs He Init',
            title: 'Mengapa Neuron ReLU Mati vs Solusi LeakyReLU & Init He',
            duration: 42,
            summary: 'Membandingkan turunan nol ReLU di area negatif melawan kemiringan aman 0.1 pada LeakyReLU dan skala bobot He.',
            scenes: [
                { t: 0, label: '1. Masalah Dying ReLU', caption: 'Begitu $z$ jatuh ke kiri nol ($z < 0$), nilai dan gradien $\\text{ReLU}(z)$ sama-sama $0$: bobot neuron berhenti belajar selamanya!' },
                { t: 15, label: '2. Penyelamatan LeakyReLU', caption: 'LeakyReLU memberi kemiringan kecil $\\alpha = 0.1$ di daerah negatif ($z < 0$) sehingga sinyal gradien tetap hidup.' },
                { t: 28, label: '3. Inisialisasi He vs Xavier', caption: 'Karena ReLU mematikan separuh aktivasi, He Init menggandakan varians bobot menjadi $\\text{Var}(W) = \\frac{2}{n_{\\text{in}}}$ agar sinyal stabil.' },
            ],
            steps: [
                { t: 2, label: 'ReLU Saat z = -2.0', math: '$\\text{ReLU}(-2) = 0, \\quad \\text{ReLU}^{\\prime}(-2) = 0 \\text{ (mati!)}$' },
                { t: 15, label: 'LeakyReLU (alpha = 0.1)', math: '$f(-2) = -0.20, \\quad f^{\\prime}(-2) = 0.10 \\text{ (gradien hidup)}$' },
                { t: 28, label: 'Standar Deviasi Init (768->256)', math: '$\\sigma_{\\text{He}} = \\sqrt{\\frac{2}{768}} = 0.0510, \\quad r_{\\text{Xav}} = \\sqrt{\\frac{6}{1024}} = 0.0765$' },
            ],
            svg(sec) {
                const showLeaky = sec >= 15;
                const ox = 270, oy = 215;
                return `<svg viewBox="0 0 540 360">
                    <text x="24" y="28" fill="#94a3b8" font-size="13" font-weight="700">KURVA AKTIVASI: ReLU DATAR vs LeakyReLU MIRING</text>
                    <line x1="65" y1="${oy}" x2="475" y2="${oy}" stroke="#475569" stroke-width="1.5"/>
                    <line x1="${ox}" y1="60" x2="${ox}" y2="275" stroke="#475569" stroke-width="1.5"/>
                    <polyline points="80,${oy} ${ox},${oy} 440,75" fill="none" stroke="#fb7185" stroke-width="4"/>
                    ${showLeaky ? `<line x1="80" y1="242" x2="${ox}" y2="${oy}" stroke="#10b981" stroke-width="4"/>` : ''}
                    <circle cx="150" cy="${showLeaky ? 232 : oy}" r="7" fill="${showLeaky ? '#6ee7b7' : '#fda4af'}"/>
                    <text x="150" y="185" fill="${showLeaky ? '#6ee7b7' : '#fda4af'}" font-size="12.5" font-weight="700" text-anchor="middle">
                        ${showLeaky ? 'LeakyReLU(-2) = -0.2 (slope 0.1)' : 'ReLU(-2) = 0 (slope = 0!)'}
                    </text>
                    <rect x="55" y="294" width="430" height="44" rx="8" fill="#1e293b" stroke="#334155"/>
                    <text x="270" y="321" fill="#fde68a" font-size="13" font-weight="700" text-anchor="middle">
                        ${sec >= 28 ? 'He Init menjaga varians tepat 2x lebih kuat untuk ReLU' : 'Gradien nol membuat update dW = 0 pada neuron tersebut'}
                    </text>
                </svg>`;
            },
        },

        // ---- M02 (2 videos) ----
        {
            id: 'V_M02_A', modId: 'M02', shortTitle: 'M02 #1: LayerNorm & Adam',
            title: 'LayerNorm (Pusatkan ke 0) & Koreksi Bias Adam t=1',
            duration: 44,
            summary: 'Visualisasi pergeseran distribusi LayerNorm + alasan Adam membagi $m_1$ dengan $(1 - \\beta_1^t)$.',
            scenes: [
                { t: 0, label: '1. Masalah Skala Liar', caption: 'Vektor aktivasi $\\mathbf{x} = [1,\\; 3,\\; 2]^T$ punya rata-rata $\\mu = 2.0$ dan perlu dinormalkan agar pelatihan stabil.' },
                { t: 11, label: '2. Transformasi LayerNorm', caption: 'Setelah dikurangi $\\mu = 2.0$ dan dibagi $\\sigma = 0.8165$, nilainya simetris menjadi $[-1.2247,\\; +1.2247,\\; 0]^T$.' },
                { t: 23, label: '3. Koreksi Bias Adam', caption: 'Saat $t=1$ dari kondisi awal $m_0 = 0$, EMA $m_1$ terlalu kecil! Membagi $(1 - 0.9^1)$ mengembalikannya ke $\\hat{m}_1 = 0.4000$.' },
                { t: 34, label: '4. Langkah Update Stabil', caption: 'Pembilang $\\hat{m}_1 = 0.4000$ dibagi $\\sqrt{\\hat{v}_1} = 0.4000$ memberi bobot baru tepat $\\theta_1 = 0.9000$.' },
            ],
            steps: [
                { t: 1, label: 'Data Awal & Statistik', math: '$\\mathbf{x} = [1,\\; 3,\\; 2]^T \\implies \\mu = 2.0, \\; \\sigma = 0.8165$' },
                { t: 11, label: 'Hasil LayerNorm (Mean 0)', math: '$\\text{LN}(\\mathbf{x}) = \\frac{\\mathbf{x} - \\mu}{\\sigma} = [-1.2247,\\; 1.2247,\\; 0.0000]^T$' },
                { t: 23, label: 'Momen Adam Mentah (t=1)', math: '$m_1 = 0.04, \\quad v_1 = 1.6\\times 10^{-4}$' },
                { t: 29, label: 'Koreksi Bias Wajib!', math: '$\\hat{m}_1 = \\frac{0.04}{1-0.9} = 0.4000, \\quad \\hat{v}_1 = \\frac{1.6\\times 10^{-4}}{1-0.999} = 0.1600$' },
                { t: 35, label: 'Bobot Baru Adam', math: '$\\theta_1 = 1.0 - 0.1\\frac{0.4000}{\\sqrt{0.1600}} = 0.9000$' },
            ],
            svg(sec) {
                const morph = ease(prog(sec, 10, 6));
                const raw = [1.0, 3.0, 2.0], nrm = [-1.2247, 1.2247, 0.0], zeroY = 205;
                const bars = raw.map((r, i) => {
                    const val = lerp(r, nrm[i], morph);
                    const bx = 95 + i * 145, h = Math.abs(val) * 40, by = val >= 0 ? zeroY - h : zeroY;
                    return `<rect x="${bx}" y="${by.toFixed(1)}" width="80" height="${Math.max(6, h).toFixed(1)}" rx="8" fill="${val >= 0 ? '#38bdf8' : '#fb7185'}"/>
                            <text x="${bx + 40}" y="${(val >= 0 ? by - 10 : by + h + 18).toFixed(1)}" fill="#f8fafc" font-size="14" font-weight="700" text-anchor="middle">${val.toFixed(4)}</text>`;
                }).join('');
                const showAdam = sec >= 23;
                return `<svg viewBox="0 0 540 360">
                    <text x="24" y="28" fill="#94a3b8" font-size="13" font-weight="700">${showAdam ? 'KOREKSI BIAS ADAM t=1' : 'LAYERNORM: GESER DISTRIBUSI KE RATA-RATA 0'}</text>
                    <line x1="55" y1="${zeroY}" x2="495" y2="${zeroY}" stroke="#475569" stroke-width="1.5"/>
                    ${bars}
                    <rect x="55" y="302" width="430" height="40" rx="8" fill="#1e293b" stroke="${showAdam ? '#f59e0b' : '#334155'}"/>
                    <text x="270" y="327" fill="${showAdam ? '#fcd34d' : '#7dd3fc'}" font-size="13" font-weight="700" text-anchor="middle">
                        ${showAdam ? 'Tanpa (1 - beta^t), m1 = 0.04 melenceng 10x terlalu kecil!' : 'Mean bergeser 2.0 -> 0.0 agar aktivasi tidak meledak'}
                    </text>
                </svg>`;
            },
        },
        {
            id: 'V_M02_B', modId: 'M02', shortTitle: 'M02 #2: Dropout & Grad Clip',
            title: 'Inverted Dropout (/ (1-p)) & Gradient Norm Clipping',
            duration: 40,
            summary: 'Memastikan energi sinyal saat training sama rata dengan eval() serta mencegah gradien raksasa.',
            scenes: [
                { t: 0, label: '1. Masking Dropout ($p=0.5$)', caption: 'Separuh neuron dimatikan sementara saat training ($p = 0.5$) untuk mencegah ketergantungan antar-neuron (<i>co-adaptation</i>).' },
                { t: 13, label: '2. Penskalaan $1/(1-p)$', caption: 'Aktivasi yang hidup dikali $1/(1-0.5) = 2\\times$ saat training agar fase evaluasi bersih tanpa faktor pengali tambahan.' },
                { t: 26, label: '3. Gradient Clipping $L_2$', caption: 'Vektor gradien $\\mathbf{g} = [3,\\; 4]^T$ dengan norma $\\|\\mathbf{g}\\|_2 = 5.0$ dipangkas searah menuju batas $c = 2.5$ menjadi $[1.5,\\; 2.0]^T$.' },
            ],
            steps: [
                { t: 2, label: 'Inverted Dropout (p=0.5)', math: '$\\mathbf{a}^{\\prime}_{\\text{train}} = \\frac{\\mathbf{m} \\odot \\mathbf{a}}{1 - p} = \\frac{[2, 0, 1.5, 0]^T}{0.5} = [4, 0, 3, 0]^T$' },
                { t: 14, label: 'Bukti Ekspektasi Eval', math: '$\\mathbb{E}[a^{\\prime}_{\\text{train}}] = (1-p)\\frac{a}{1-p} = a$' },
                { t: 26, label: 'Norm Clipping (max=2.5)', math: '$\\|\\mathbf{g}\\|_2 = 5.0 \\implies \\tilde{\\mathbf{g}} = \\frac{2.5}{5.0}\\begin{bmatrix}3 \\\\ 4\\end{bmatrix} = \\begin{bmatrix}1.5 \\\\ 2.0\\end{bmatrix}$' },
            ],
            svg(sec) {
                const scaleUp = sec >= 13;
                const clip = sec >= 26;
                return `<svg viewBox="0 0 540 360">
                    <text x="24" y="28" fill="#94a3b8" font-size="13" font-weight="700">${clip ? 'GRADIENT CLIPPING: POTONG PANJANG VEKTOR TANPA UBAH ARAH' : 'INVERTED DROPOUT: MATIKAN p=0.5 LALU KALIKAN 2x'}</text>
                    ${clip ? `
                        <line x1="90" y1="260" x2="430" y2="95" stroke="#fb7185" stroke-width="4" stroke-dasharray="6 4"/>
                        <line x1="90" y1="260" x2="260" y2="177.5" stroke="#10b981" stroke-width="5"/>
                        <circle cx="430" cy="95" r="7" fill="#fb7185"/><text x="415" y="82" fill="#fda4af" font-size="13" font-weight="700">Asli ||g||=5.0</text>
                        <circle cx="260" cy="177.5" r="7" fill="#10b981"/><text x="260" y="160" fill="#6ee7b7" font-size="13" font-weight="700">Clip ||g||=2.5</text>
                    ` : `
                        ${[2, 4, 1.5, 0.5].map((v, i) => {
                            const kept = i % 2 === 0;
                            const val = kept ? (scaleUp ? v * 2 : v) : 0;
                            return `<rect x="${75 + i * 105}" y="${(250 - val * 38).toFixed(1)}" width="72" height="${Math.max(8, val * 38).toFixed(1)}" rx="6" fill="${kept ? '#38bdf8' : '#334155'}"/>
                                    <text x="${111 + i * 105}" y="274" fill="#cbd5e1" font-size="12" text-anchor="middle">${kept ? val.toFixed(1) : 'DROP'}</text>`;
                        }).join('')}
                    `}
                    <rect x="55" y="302" width="430" height="40" rx="8" fill="#1e293b" stroke="#334155"/>
                    <text x="270" y="327" fill="#fde68a" font-size="13" font-weight="700" text-anchor="middle">
                        ${clip ? 'Arah sudut vektor tetap sama persis, hanya panjangnya dibatasi!' : 'Total energi sinyal rata-rata tetap seimbang antara train dan test'}
                    </text>
                </svg>`;
            },
        },
        {
            id: 'V_M02_C', modId: 'M02', shortTitle: 'M02 #3: AdamW & Cosine LR',
            title: 'L1 vs L2, AdamW Decoupled Weight Decay & Warmup-Cosine',
            duration: 45,
            summary: 'Beda efek sparsity L1 vs penyusutan L2, alasan AdamW memisahkan weight decay, dan kurva LR Cosine.',
            scenes: [
                { t: 0, label: '1. L1 Berlian vs L2 Lingkaran', caption: 'Kendala L1 berbentuk belah ketupat bersudut tajam di sumbu sehingga sering memotong bobot tepat $w_i = 0$ (*sparse*), sedangkan L2 mulus mengecilkan semua bobot.' },
                { t: 12, label: '2. AdamW Memisah Decay', caption: 'Di Adam biasa, $\\lambda\\theta$ ikut terbagi $\\sqrt{v_t}$ sehingga tidak konsisten. AdamW menerapkan $-\\eta\\lambda\\theta_{t-1}$ langsung di luar pecahan adaptif!' },
                { t: 24, label: '3. Linear Warmup Awal', caption: 'Pada langkah awal ($t < T_w$), varian gradien $v_t$ masih berisik sehingga *learning rate* dinaikkan perlahan $0 \\to \\eta_{\\max}$ agar tidak meledak.' },
                { t: 35, label: '4. Peluruhan Cosine Decay', caption: 'Setelah *warmup*, $\\eta_t$ turun halus menyerupai kurva kosinus ke $\\eta_{\\min}$ supaya model mendarat stabil di lembah rata.' },
            ],
            steps: [
                { t: 2, label: 'Penalti L1 vs L2', math: '$\\Omega_1(\\theta)=\\lambda\\sum|\\theta_i|, \\quad \\Omega_2(\\theta)=\\frac{\\lambda}{2}\\|\\theta\\|_2^2$' },
                { t: 12, label: 'Update AdamW (Decoupled)', math: '$\\theta_t = \\theta_{t-1} - \\eta\\left(\\frac{\\hat{m}_t}{\\sqrt{\\hat{v}_t}+\\varepsilon} + \\lambda\\theta_{t-1}\\right)$' },
                { t: 24, label: 'Fase Warmup', math: '$\\eta_t = \\eta_{\\max}\\cdot\\frac{t}{T_w}, \\quad t \\le T_w$' },
                { t: 35, label: 'Fase Cosine Decay', math: '$\\eta_t = \\eta_{\\min} + \\frac{1}{2}(\\eta_{\\max}-\\eta_{\\min})\\left(1+\\cos\\left(\\pi\\frac{t-T_w}{T-T_w}\\right)\\right)$' },
            ],
            svg(sec) {
                const l1Prog = ease(prog(sec, 2, 9));
                const adamw = sec >= 12;
                const lrProg = clamp01(prog(sec, 22, 20));
                let lrPath = '';
                const maxIdx = Math.max(2, Math.floor(lrProg * 50));
                for (let i = 0; i <= maxIdx; i++) {
                    const u = i / 50;
                    const lr = u < 0.2 ? (u / 0.2) : 0.08 + 0.92 * 0.5 * (1 + Math.cos(Math.PI * ((u - 0.2) / 0.8)));
                    const x = 44 + u * 452;
                    const y = 312 - lr * 105;
                    lrPath += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1) + ' ';
                }
                const curU = lrProg;
                const curLr = curU < 0.2 ? (curU / 0.2) : 0.08 + 0.92 * 0.5 * (1 + Math.cos(Math.PI * ((curU - 0.2) / 0.8)));
                const dotX = 44 + curU * 452;
                const dotY = 312 - curLr * 105;
                return `<svg viewBox="0 0 540 360">
                    <text x="24" y="28" fill="#94a3b8" font-size="13" font-weight="700">L1 SPARSE VS L2 &amp; KURVA WARMUP + COSINE DECAY</text>
                    <rect x="24" y="44" width="238" height="128" rx="10" fill="#1e293b" stroke="#334155"/>
                    <text x="143" y="64" fill="#7dd3fc" font-size="12" font-weight="700" text-anchor="middle">Kontur L1 (Sudut w1=0)</text>
                    <line x1="78" y1="116" x2="208" y2="116" stroke="#475569"/>
                    <line x1="143" y1="74" x2="143" y2="158" stroke="#475569"/>
                    <polygon points="143,80 179,116 143,152 107,116" fill="#0ea5e9" fill-opacity="0.22" stroke="#38bdf8" stroke-width="2.5"/>
                    <ellipse cx="${lerp(185, 143, l1Prog).toFixed(1)}" cy="${lerp(80, 80, l1Prog).toFixed(1)}" rx="26" ry="15" fill="none" stroke="#f59e0b" stroke-width="2" stroke-dasharray="3 2"/>
                    <circle cx="143" cy="80" r="5" fill="#10b981"/>
                    <text x="143" y="167" fill="#6ee7b7" font-size="10.5" text-anchor="middle">Menyentuh sumbu -> bobot nol!</text>

                    <rect x="278" y="44" width="238" height="128" rx="10" fill="#1e293b" stroke="${adamw ? '#10b981' : '#334155'}"/>
                    <text x="397" y="64" fill="#c4b5fd" font-size="12" font-weight="700" text-anchor="middle">AdamW: Decay Terpisah</text>
                    <rect x="296" y="78" width="202" height="32" rx="7" fill="#0f172a" stroke="#38bdf8"/>
                    <text x="397" y="99" fill="#e2e8f0" font-size="12" text-anchor="middle">Arah Adaptif: m_hat / (sqrt(v_hat)+eps)</text>
                    <rect x="296" y="120" width="202" height="32" rx="7" fill="#0f172a" stroke="${adamw ? '#10b981' : '#64748b'}"/>
                    <text x="397" y="141" fill="${adamw ? '#6ee7b7' : '#94a3b8'}" font-size="12" font-weight="700" text-anchor="middle">+ Decay Langsung: lambda * theta</text>

                    <rect x="24" y="186" width="492" height="156" rx="10" fill="#1e293b" stroke="#334155"/>
                    <text x="40" y="206" fill="#fde68a" font-size="12" font-weight="700">Jadwal Learning Rate: Warmup (0->max) lalu Cosine Decay</text>
                    <line x1="44" y1="312" x2="498" y2="312" stroke="#475569" stroke-width="1.5"/>
                    <line x1="134" y1="206" x2="134" y2="316" stroke="#64748b" stroke-dasharray="4 3"/>
                    <text x="90" y="330" fill="#94a3b8" font-size="11" text-anchor="middle">Warmup</text>
                    <text x="315" y="330" fill="#94a3b8" font-size="11" text-anchor="middle">Cosine Annealing (halus menuju eta_min)</text>
                    <path d="${lrPath}" fill="none" stroke="#10b981" stroke-width="3.5" stroke-linecap="round"/>
                    <circle cx="${dotX.toFixed(1)}" cy="${dotY.toFixed(1)}" r="6" fill="#f59e0b"/>
                </svg>`;
            },
        },

        // ---- M03 (2 videos) ----
        {
            id: 'V_M03_A', modId: 'M03', shortTitle: 'M03 #1: Conv2D & RF',
            title: 'Conv2D Filter 3x3 Bergeser, MaxPool 2x2 & Receptive Field',
            duration: 46,
            summary: 'Visualisasi jendela filter 3x3 bergeser di atas matriks input 4x4 dan cara RF membesar.',
            scenes: [
                { t: 0, label: '1. Rumus Ukuran Output', caption: 'Input $H=4$, filter $K=3$, padding $P=0$, stride $S=1 \\implies O = \\lfloor(4-3)/1\\rfloor + 1 = 2$ ($[2\\times 2]$).' },
                { t: 10, label: '2. Jendela $3\\times 3$ Bergeser', caption: 'Filter diseret ke $4$ posisi valid dan ditambah bias $b=1$ menjadi $\\begin{bmatrix}0 & 1\\\\ 4 & 3\\end{bmatrix}$.' },
                { t: 28, label: '3. MaxPool $2\\times 2$', caption: 'MaxPool mengambil nilai terbesar dari $\\{0, 1, 4, 3\\}$ yaitu $[[4]]$.' },
                { t: 36, label: '4. Parameter & RF Akhir', caption: 'Total parameter hanya $10$ bobot, dan setiap sel akhir mencakup $4\\times 4$ piksel asli.' },
            ],
            steps: [
                { t: 1, label: 'Rumus Dimensi Output', math: '$O = \\left\\lfloor\\frac{H + 2P - K}{S}\\right\\rfloor + 1 = \\frac{4 - 3}{1} + 1 = 2$' },
                { t: 11, label: 'Hasil Conv 3x3 + Bias b=1', math: '$\\mathbf{Z} = \\begin{bmatrix} 0 & 1 \\\\ 4 & 3 \\end{bmatrix} \\xrightarrow{\\text{ReLU}} \\begin{bmatrix} 0 & 1 \\\\ 4 & 3 \\end{bmatrix}$' },
                { t: 28, label: 'MaxPool 2x2 (Stride 2)', math: '$\\mathbf{Y} = \\max(0, 1, 4, 3) = [[4]] \\; [1\\times 1\\times 1]$' },
                { t: 36, label: 'Parameter & Receptive Field', math: '$\\text{Params} = 10, \\quad \\text{RF}_2 = 3 + (2-1)\\cdot 1 = 4\\times 4$' },
            ],
            svg(sec) {
                const X = [[1, 2, 0, 1], [3, 1, 2, 0], [0, 2, 1, 2], [1, 0, 2, 1]], out = [0, 1, 4, 3];
                const pos = sec < 10 ? 0 : Math.min(3, Math.floor((sec - 10) / 4.2));
                const wr = Math.floor(pos / 2), wc = pos % 2, cell = 46, gx = 36, gy = 70;
                let g = '';
                for (let r = 0; r < 4; r++) {
                    for (let c = 0; c < 4; c++) {
                        const hit = sec >= 8 && r >= wr && r < wr + 3 && c >= wc && c < wc + 3;
                        g += `<rect x="${gx + c * cell}" y="${gy + r * cell}" width="${cell - 4}" height="${cell - 4}" rx="6" fill="${hit ? 'rgba(245,158,11,0.28)' : '#1e293b'}" stroke="${hit ? '#f59e0b' : '#334155'}" stroke-width="${hit ? 2 : 1}"/>`;
                        g += `<text x="${gx + c * cell + 21}" y="${gy + r * cell + 27}" fill="#f8fafc" font-size="16" font-weight="700" text-anchor="middle">${X[r][c]}</text>`;
                    }
                }
                const box = sec >= 8 ? `<rect x="${gx + wc * cell - 2}" y="${gy + wr * cell - 2}" width="${cell * 3}" height="${cell * 3}" rx="8" fill="none" stroke="#fbbf24" stroke-width="3"/>` : '';
                let oSvg = '';
                for (let r = 0; r < 2; r++) {
                    for (let c = 0; c < 2; c++) {
                        const i = r * 2 + c, shown = sec >= 10 + i * 4.2;
                        oSvg += `<rect x="${280 + c * 58}" y="${105 + r * 58}" width="52" height="52" rx="8" fill="${shown ? 'rgba(16,185,129,0.22)' : '#1e293b'}" stroke="${shown ? '#10b981' : '#334155'}" stroke-width="2"/>`;
                        oSvg += `<text x="${306 + c * 58}" y="${138 + r * 58}" fill="${shown ? '#6ee7b7' : '#64748b'}" font-size="18" font-weight="700" text-anchor="middle">${shown ? out[i] : '?'}</text>`;
                    }
                }
                const pooled = sec >= 28;
                return `<svg viewBox="0 0 540 360">
                    <text x="24" y="28" fill="#94a3b8" font-size="13" font-weight="700">SLIDING WINDOW 3x3 -> FEATURE MAP 2x2 -> MAXPOOL 1x1</text>
                    ${g}${box}${oSvg}
                    <rect x="445" y="128" width="60" height="60" rx="10" fill="${pooled ? 'rgba(56,189,248,0.25)' : '#1e293b'}" stroke="${pooled ? '#38bdf8' : '#334155'}" stroke-width="2.5"/>
                    <text x="475" y="166" fill="${pooled ? '#7dd3fc' : '#64748b'}" font-size="24" font-weight="700" text-anchor="middle">${pooled ? '4' : '?'}</text>
                    <rect x="36" y="286" width="468" height="44" rx="8" fill="#1e293b" stroke="#334155"/>
                    <text x="270" y="313" fill="#fde68a" font-size="13" font-weight="700" text-anchor="middle">Total = 10 parameter | Receptive Field akhir = 4x4 piksel</text>
                </svg>`;
            },
        },
        {
            id: 'V_M03_B', modId: 'M03', shortTitle: 'M03 #2: MobileNet DW-Sep',
            title: 'Depthwise Separable Conv (MobileNet Hemat 8.4x Komputasi)',
            duration: 38,
            summary: 'Memecah konvolusi 3D berat menjadi penyaring spasial per-channel + pencampur channel 1x1.',
            scenes: [
                { t: 0, label: '1. Conv2D Standar Berat', caption: 'Filter $3\\times 3$ standar mengalikan spasial dan seluruh $64\\times 128$ channel sekaligus: $14.45$ juta MACs!' },
                { t: 15, label: '2. Pecah Jadi 2 Tahap', caption: 'Tahap 1: Depthwise $3\\times 3$ per channel terpisah; Tahap 2: Pointwise $1\\times 1$ menggabung ke $128$ channel output.' },
                { t: 28, label: '3. MACs Turun $8.4\\times$', caption: 'Total komputasi anjlok dari $14.45\\text{M} \\to 1.72\\text{M}$ MACs ($8.41\\times$ lebih ringan), ideal untuk ponsel!' },
            ],
            steps: [
                { t: 2, label: 'MACs Conv2D Standar (14x14)', math: '$14^2 \\cdot 3^2 \\cdot 64 \\cdot 128 = 14{,}450{,}688$' },
                { t: 15, label: 'Depthwise + Pointwise 1x1', math: '$14^2(9\\cdot 64 + 64\\cdot 128) = 1{,}718{,}528$' },
                { t: 28, label: 'Rasio Penghematan', math: '$\\frac{1}{\\frac{1}{128} + \\frac{1}{9}} = 8.4088\\times \\text{ lebih hemat!}$' },
            ],
            svg(sec) {
                const split = ease(prog(sec, 14, 5));
                return `<svg viewBox="0 0 540 360">
                    <text x="24" y="28" fill="#94a3b8" font-size="13" font-weight="700">PERBANDINGAN BEBAN KOMPUTASI (MACs)</text>
                    <text x="55" y="105" fill="#fda4af" font-size="13" font-weight="700">Conv2D Standar (14.45M)</text>
                    <rect x="55" y="120" width="420" height="42" rx="8" fill="#fb7185"/>
                    <text x="55" y="205" fill="#6ee7b7" font-size="13" font-weight="700">Depthwise Separable MobileNet (1.72M)</text>
                    <rect x="55" y="220" width="${lerp(420, 50, split).toFixed(1)}" height="42" rx="8" fill="#10b981"/>
                    <rect x="55" y="294" width="430" height="42" rx="8" fill="#1e293b" stroke="#334155"/>
                    <text x="270" y="320" fill="#7dd3fc" font-size="13" font-weight="700" text-anchor="middle">Komputasi menyusut hampir 9 kali lipat (1/K^2 + 1/C_out)</text>
                </svg>`;
            },
        },

        // ---- M04 ----
        {
            id: 'V_M04_A', modId: 'M04', shortTitle: 'M04: RNN vs LSTM',
            title: 'Vanishing Gradient RNN vs Jalan Tol Cell State LSTM',
            duration: 46,
            summary: 'Peluruhan eksponensial BPTT di Vanilla RNN dibanding penjumlahan linear cell state LSTM.',
            scenes: [
                { t: 0, label: '1. Rantai Perkalian BPTT', caption: 'Pada RNN standar, mengirim sinyal error ke masa lalu mengalikan $\\mathbf{W}_{hh}^T$ secara berulang kali.' },
                { t: 13, label: '2. Peluruhan Eksponensial', caption: 'Faktor $0.4^8 = 0.0007$ membuat jaringan melupakan kata awal kalimat (<i>vanishing gradient</i>).' },
                { t: 24, label: '3. Jalan Tol Cell State', caption: 'LSTM membuat jalur aditif $\\mathbf{c}_t = \\mathbf{f}_t \\odot \\mathbf{c}_{t-1} + \\mathbf{i}_t \\odot \\mathbf{g}_t$ tanpa menumpuk $\\tanh$ di jalur memori utama.' },
                { t: 35, label: '4. Hitung 1 Langkah LSTM', caption: 'Substitusi $f_t=0.7311, i_t=0.6225, g_t=0.7616$ memberi $c_t = 1.0590$ dan $h_t = 0.3927$.' },
            ],
            steps: [
                { t: 1, label: 'Peluruhan Gradien BPTT', math: '$\\frac{\\partial h_T}{\\partial h_1} = \\prod_{k=2}^{T} \\text{diag}(1-h_k^2)\\,\\mathbf{W}_{hh}^T \\to 0$' },
                { t: 14, label: 'Contoh Angka Vanishing', math: '$|f^{\\prime}\\cdot W_{hh}| = 0.4 \\implies 0.4^8 \\approx 0.0007$' },
                { t: 25, label: 'Jalur Linear Cell State LSTM', math: '$\\mathbf{c}_t = \\mathbf{f}_t \\odot \\mathbf{c}_{t-1} + \\mathbf{i}_t \\odot \\mathbf{g}_t$' },
                { t: 35, label: 'Hitung 1 Langkah LSTM', math: '$c_t = 0.7311(0.8) + 0.6225(0.7616) = 1.0590$' },
                { t: 40, label: 'Output Gerbang LSTM', math: '$h_t = o_t \\tanh(c_t) = 0.5000(0.7853) = 0.3927$' },
            ],
            svg(sec) {
                let bars = '';
                for (let idx = 0; idx < 8; idx++) {
                    const rev = ease(prog(sec, 2 + idx * 1.4, 1.2));
                    const mag = Math.pow(0.55, idx);
                    const h = Math.max(4, mag * 145 * rev), x = 60 + idx * 54;
                    bars += `<rect x="${x}" y="${(215 - h).toFixed(1)}" width="34" height="${h.toFixed(1)}" rx="5" fill="${mag > 0.25 ? '#fb7185' : '#9f1239'}"/>
                             <text x="${x + 17}" y="234" fill="#94a3b8" font-size="11" text-anchor="middle">t-${idx}</text>`;
                }
                const showLstm = sec >= 24, convW = showLstm ? ease(prog(sec, 24, 3)) * 410 : 0;
                return `<svg viewBox="0 0 540 360">
                    <text x="24" y="28" fill="#94a3b8" font-size="13" font-weight="700">SINYAL GRADIEN RNN MELURUH vs JALAN TOL LSTM</text>
                    <line x1="45" y1="215" x2="495" y2="215" stroke="#475569" stroke-width="1.5"/>
                    ${bars}
                    <rect x="45" y="255" width="450" height="82" rx="10" fill="#1e293b" stroke="${showLstm ? '#10b981' : '#334155'}" stroke-width="2"/>
                    <text x="65" y="280" fill="#6ee7b7" font-size="12.5" font-weight="700">LSTM Cell State Highway c_{t-1} -> c_t:</text>
                    <line x1="65" y1="312" x2="${65 + convW}" y2="312" stroke="#10b981" stroke-width="6" stroke-linecap="round"/>
                </svg>`;
            },
        },
        {
            id: 'V_M04_B', modId: 'M04', shortTitle: 'M04 #2: GRU, Seq2Seq & CTC',
            title: 'GRU 2-Gate (z, r), Teacher Forcing & Alignment CTC',
            duration: 46,
            summary: 'Cara GRU menghemat parameter menjadi 3x bobot, peran Teacher Forcing saat latih, dan aturan kolaps CTC.',
            scenes: [
                { t: 0, label: '1. GRU: 2 Gate Tanpa Cell Terpisah', caption: 'GRU menggabungkan gerbang lupa & masuk menjadi satu gerbang *Update* $z_t$ plus gerbang *Reset* $r_t$, sehingga jumlah parameternya $\\approx 25\\%$ lebih hemat dari LSTM.' },
                { t: 12, label: '2. Seq2Seq & Teacher Forcing', caption: 'Saat latihan, decoder diberi target asli $y_{t-1}$ (*Teacher Forcing*) agar konvergen cepat; saat uji, ia memakai tebakannya sendiri $\\hat{y}_{t-1}$.' },
                { t: 24, label: '3. Token Blank (-) pada CTC', caption: 'Untuk audio/tulisan tanpa penanda batas frame, CTC menyisipkan token kosong $\\epsilon$ agar huruf kembar bersebelahan tetap bisa dibedakan (`a - a` $\\ne$ `a a`).' },
                { t: 35, label: '4. Aturan Kolaps CTC B(pi)', caption: 'Fungsi $\\mathcal{B}(\\pi)$ pertama melebur pengulangan berurutan, lalu menghapus seluruh $\\epsilon$ (`a a - a b b` $\\to$ `a - a b` $\\to$ `aab`)!' },
            ],
            steps: [
                { t: 2, label: 'Update & Kandidat GRU', math: '$\\mathbf{h}_t = (1-\\mathbf{z}_t)\\odot\\mathbf{h}_{t-1} + \\mathbf{z}_t\\odot\\tilde{\\mathbf{h}}_t$' },
                { t: 12, label: 'Parameter GRU (3 Matriks)', math: '$P_{\\mathrm{GRU}} = 3\\big(d_h(d_x+d_h)+d_h\\big)$' },
                { t: 24, label: 'Teacher Forcing vs Inferensi', math: 'Latih: $y_{t-1}^{\\mathrm{asli}} \\to \\hat{y}_t$; \\; Uji: $\\hat{y}_{t-1} \\to \\hat{y}_t$' },
                { t: 35, label: 'Kolaps CTC B(pi)', math: '$\\mathcal{B}(\\texttt{a,a,-,a,b,b}) = \\texttt{aab}$' },
            ],
            svg(sec) {
                const zGate = lerp(0.25, 0.80, ease(prog(sec, 2, 9)));
                const tfMode = sec >= 12 && sec < 24;
                const ctcStep = ease(prog(sec, 25, 18));
                const collapsed = sec >= 36;
                const tokens = ['a', 'a', '-', 'a', 'b', 'b'];
                return `<svg viewBox="0 0 540 360">
                    <text x="24" y="28" fill="#94a3b8" font-size="13" font-weight="700">GRU 2-GATE, TEACHER FORCING &amp; ALIGNMENT CTC</text>
                    <rect x="24" y="44" width="242" height="142" rx="10" fill="#1e293b" stroke="#334155"/>
                    <text x="38" y="66" fill="#7dd3fc" font-size="12" font-weight="700">1) GRU Update Gate z_t</text>
                    <text x="38" y="92" fill="#94a3b8" font-size="11">Lama (1-z): ${(1 - zGate).toFixed(2)}</text>
                    <rect x="130" y="81" width="${((1 - zGate) * 116).toFixed(1)}" height="14" rx="4" fill="#64748b"/>
                    <text x="38" y="118" fill="#6ee7b7" font-size="11">Baru (z_t): ${zGate.toFixed(2)}</text>
                    <rect x="130" y="107" width="${(zGate * 116).toFixed(1)}" height="14" rx="4" fill="#10b981"/>
                    <text x="145" y="152" fill="#fde68a" font-size="11.5" font-weight="700" text-anchor="middle">Params = 3*(dx+dh+1)*dh</text>
                    <text x="145" y="170" fill="#94a3b8" font-size="10.5" text-anchor="middle">(25% lebih hemat vs LSTM 4x)</text>

                    <rect x="278" y="44" width="238" height="142" rx="10" fill="#1e293b" stroke="${tfMode ? '#f59e0b' : '#334155'}"/>
                    <text x="292" y="66" fill="#c4b5fd" font-size="12" font-weight="700">2) Seq2Seq Teacher Forcing</text>
                    <rect x="296" y="84" width="84" height="32" rx="7" fill="#0f172a" stroke="#10b981"/>
                    <text x="338" y="104" fill="#6ee7b7" font-size="11.5" font-weight="700" text-anchor="middle">Target y_{t-1}</text>
                    <path d="M380 100 L416 100" stroke="#10b981" stroke-width="2.5"/>
                    <rect x="416" y="84" width="84" height="32" rx="7" fill="#0f172a" stroke="#38bdf8"/>
                    <text x="458" y="104" fill="#e2e8f0" font-size="11.5" font-weight="700" text-anchor="middle">Decoder t</text>
                    <text x="397" y="148" fill="#cbd5e1" font-size="11" text-anchor="middle">Latih: pakai y asli (cepat)</text>
                    <text x="397" y="166" fill="#fda4af" font-size="11" text-anchor="middle">Uji: pakai y_hat sendiri (exposure bias)</text>

                    <rect x="24" y="200" width="492" height="142" rx="10" fill="#1e293b" stroke="${sec >= 24 ? '#38bdf8' : '#334155'}"/>
                    <text x="40" y="224" fill="#fde68a" font-size="12" font-weight="700">3) CTC Frame Alignment &amp; Aturan Kolaps B(pi)</text>
                    ${tokens.map((tk, i) => {
                        const x = 44 + i * 76;
                        const isBlank = tk === '-';
                        const dimDup = (i === 1 || i === 5) && ctcStep > 0.5;
                        return `<rect x="${x}" y="238" width="60" height="34" rx="7" fill="${isBlank ? '#334155' : '#0f172a'}" stroke="${dimDup ? '#64748b' : (isBlank ? '#94a3b8' : '#38bdf8')}" opacity="${dimDup && collapsed ? '0.35' : '1'}"/>
                                <text x="${x + 30}" y="260" fill="${isBlank ? '#cbd5e1' : '#e2e8f0'}" font-size="15" font-weight="800" text-anchor="middle">${tk}</text>`;
                    }).join('')}
                    <rect x="115" y="288" width="310" height="38" rx="8" fill="#0f172a" stroke="${collapsed ? '#10b981' : '#475569'}"/>
                    <text x="270" y="312" fill="${collapsed ? '#6ee7b7' : '#cbd5e1'}" font-size="13.5" font-weight="700" text-anchor="middle">
                        ${collapsed ? 'Gabung kembar lalu hapus "-" -> Hasil: "aab"' : 'Langkah 1: gabung huruf berurutan tanpa melewati "-"'}
                    </text>
                </svg>`;
            },
        },

        // ---- M05 (2 videos) ----
        {
            id: 'V_M05_A', modId: 'M05', shortTitle: 'M05 #1: Attention & Mask',
            title: 'Scaled Dot-Product Attention, Causal Mask & KV-Cache',
            duration: 50,
            summary: 'Proses pembagian $\\sqrt{d_k}$, pemblokiran masa depan ($-\\infty$) pada decoder, dan bobot Softmax $\\mathbf{A}\\mathbf{V}$.',
            scenes: [
                { t: 0, label: '1. Penskalaan $\\sqrt{d_k}$', caption: 'Skor mentah $\\mathbf{Q}\\mathbf{K}^T$ dibagi $\\sqrt{2} = 1.4142$ agar fungsi Softmax tetap memiliki gradien yang sehat.' },
                { t: 14, label: '2. Causal Mask ($-\\infty$)', caption: 'Di Decoder LLM, segitiga kanan atas dipaksa bernilai $-\\infty$ agar token awal tidak mengintip masa depan.' },
                { t: 26, label: '3. Bobot Softmax', caption: 'Baris 0 menjadi $[1.0000,\\; 0.0000]$, sedangkan baris 1 menjadi $[0.3302,\\; 0.6698]$.' },
                { t: 38, label: '4. Hasil $\\mathbf{A}\\mathbf{V}$ & KV-Cache', caption: 'Output akhir $[1.3302,\\; 2.0094]$ dan KV-cache $12$-layer FP16 pada $n=1024$ menelan $36\\text{ MiB}$.' },
            ],
            steps: [
                { t: 1, label: 'Skor Ternormalisasi', math: '$\\frac{\\mathbf{Q}\\mathbf{K}^T}{\\sqrt{2}} = \\begin{bmatrix}0.7071 & 0.0000 \\\\ 0.7071 & 1.4142\\end{bmatrix}$' },
                { t: 14, label: 'Causal Mask (Segitiga Atas)', math: '$\\mathbf{M}_{0,1} = -\\infty \\implies e^{-\\infty} = 0$' },
                { t: 26, label: 'Matriks Bobot Softmax A', math: '$\\mathbf{A} = \\begin{bmatrix}1.0000 & 0.0000 \\\\ 0.3302 & 0.6698\\end{bmatrix}$' },
                { t: 38, label: 'Agregasi Nilai A*V & KV', math: '$\\mathbf{A}\\mathbf{V} = \\begin{bmatrix}2.0000 & 0.0000 \\\\ 1.3302 & 2.0094\\end{bmatrix}, \\; \\text{KV}=36\\text{ MiB}$' },
            ],
            svg(sec) {
                const masked = sec >= 14 && sec < 26, soft = sec >= 26;
                const cells = soft ? [['1.0000', '0.0000'], ['0.3302', '0.6698']] : masked ? [['0.7071', '-inf'], ['0.7071', '1.4142']] : [['0.7071', '0.0000'], ['0.7071', '1.4142']];
                const title = soft ? 'Matriks Atensi Softmax A' : masked ? 'Causal Mask Diterapkan' : 'Skor QK^T / sqrt(2)';
                let mat = '';
                for (let r = 0; r < 2; r++) {
                    for (let c = 0; c < 2; c++) {
                        const isM = r === 0 && c === 1 && sec >= 14;
                        mat += `<rect x="${130 + c * 150}" y="${85 + r * 92}" width="136" height="80" rx="10" fill="${isM ? 'rgba(244,63,94,0.22)' : 'rgba(56,189,248,0.18)'}" stroke="${isM ? '#fb7185' : '#38bdf8'}" stroke-width="2"/>`;
                        mat += `<text x="${198 + c * 150}" y="${132 + r * 92}" fill="${isM ? '#fda4af' : '#f8fafc'}" font-size="19" font-weight="700" text-anchor="middle">${cells[r][c]}</text>`;
                    }
                }
                return `<svg viewBox="0 0 540 360">
                    <text x="270" y="34" fill="#7dd3fc" font-size="14" font-weight="700" text-anchor="middle">${title}</text>
                    <text x="198" y="72" fill="#94a3b8" font-size="12" text-anchor="middle">Key t=0</text>
                    <text x="348" y="72" fill="#94a3b8" font-size="12" text-anchor="middle">Key t=1</text>
                    ${mat}
                    <rect x="45" y="290" width="450" height="44" rx="8" fill="#1e293b" stroke="#334155"/>
                    <text x="270" y="317" fill="#6ee7b7" font-size="13" font-weight="700" text-anchor="middle">Sel [0,1] diblokir -inf: token awal tak melihat masa depan</text>
                </svg>`;
            },
        },
        {
            id: 'V_M05_B', modId: 'M05', shortTitle: 'M05 #2: RoPE & GQA',
            title: 'Rotasi Vektor RoPE 2D & Efisiensi Memori GQA',
            duration: 42,
            summary: 'Memutar vektor query di bidang 2D sebesar m*theta menjaga norma tetap utuh sekaligus menyisipkan jarak relatif.',
            scenes: [
                { t: 0, label: '1. Vektor Query Awal', caption: 'Vektor 2D $\\mathbf{q} = [2.0,\\; 1.0]^T$ memiliki panjang Euclidean $\\|\\mathbf{q}\\|_2 = \\sqrt{5} = 2.2361$.' },
                { t: 13, label: '2. Rotasi Sudut $1.0\\text{ rad}$', caption: 'Pada posisi $m=2$ ($\\theta=0.5$), vektor diputar sebesar $1.0\\text{ rad}$ menjadi $\\mathbf{q}_{\\text{rot}} = [0.2391,\\; 2.2232]^T$ tanpa mengubah panjangnya!' },
                { t: 28, label: '3. Hemat KV-Cache GQA $4\\times$', caption: 'Mengelompokkan $32$ Query head berbagi $8$ KV head memangkas KV-cache dari $2048\\text{ MiB} \\to 512\\text{ MiB}$.' },
            ],
            steps: [
                { t: 2, label: 'Vektor Awal & Norma', math: '$\\mathbf{q} = [2.0,\\; 1.0]^T, \\quad \\|\\mathbf{q}\\|_2 = \\sqrt{5} = 2.2361$' },
                { t: 14, label: 'Rotasi RoPE phi = 1.0 rad', math: '$\\mathbf{q}_{\\text{rot}} = \\begin{bmatrix}0.5403 & -0.8415 \\\\ 0.8415 & 0.5403\\end{bmatrix}\\begin{bmatrix}2\\\\1\\end{bmatrix} = \\begin{bmatrix}0.2391 \\\\ 2.2232\\end{bmatrix}$' },
                { t: 28, label: 'GQA 8 KV-Head vs MHA 32', math: '$\\text{MHA}=2048\\text{ MiB} \\to \\text{GQA}=512\\text{ MiB } (4\\times)$' },
            ],
            svg(sec) {
                const rot = ease(prog(sec, 13, 8));
                const ang0 = Math.atan2(1, 2);
                const ang = ang0 + rot * 1.0;
                const rLen = 105;
                const ox = 200, oy = 215;
                const ex = ox + rLen * Math.cos(ang), ey = oy - rLen * Math.sin(ang);
                return `<svg viewBox="0 0 540 360">
                    <text x="24" y="28" fill="#94a3b8" font-size="13" font-weight="700">ROTASI VEKTOR RoPE MEMPERTAHANKAN PANJANG LINGKARAN</text>
                    <circle cx="${ox}" cy="${oy}" r="${rLen}" fill="none" stroke="#334155" stroke-width="1.5" stroke-dasharray="4 4"/>
                    <line x1="${ox}" y1="${oy}" x2="${ox + rLen * Math.cos(ang0)}" y2="${oy - rLen * Math.sin(ang0)}" stroke="#475569" stroke-width="2"/>
                    <line x1="${ox}" y1="${oy}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="#38bdf8" stroke-width="4"/>
                    <circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="7" fill="#10b981"/>
                    <text x="340" y="135" fill="#7dd3fc" font-size="13" font-weight="700">Sudut rotasi: ${(rot * 1.0).toFixed(2)} rad</text>
                    <text x="340" y="165" fill="#6ee7b7" font-size="13" font-weight="700">Panjang ||q|| = 2.2361 (tetap!)</text>
                    <rect x="45" y="294" width="450" height="42" rx="8" fill="#1e293b" stroke="#334155"/>
                    <text x="270" y="320" fill="#fde68a" font-size="13" font-weight="700" text-anchor="middle">Dot product q_m . k_n otomatis hanya bergantung selisih posisi (m-n)</text>
                </svg>`;
            },
        },
        {
            id: 'V_M05_C', modId: 'M05', shortTitle: 'M05 #3: Pre-LN & FlashAttn',
            title: 'Stabilitas Pre-LN vs Post-LN & Tiling SRAM FlashAttention',
            duration: 45,
            summary: 'Mengapa LLM modern memakai Pre-LN agar gradien mulus dan cara FlashAttention menghindari matriks NxN di VRAM HBM.',
            scenes: [
                { t: 0, label: '1. Jalur Tol Identitas Pre-LN', caption: 'Pada *Pre-LN*, LayerNorm ditaruh sebelum sub-blok sehingga jalur *residual* utama tetap murni penjumlahan $+\\,x$ dari lapisan akhir hingga awal.' },
                { t: 12, label: '2. Post-LN Rawan di Awal Latih', caption: 'Pada *Post-LN*, gradien dari jalur *residual* ikut melewati LayerNorm berulang kali sehingga lapisan awal sering butuh *warmup* sangat ketat.' },
                { t: 24, label: '3. Masalah HBM Matriks N x N', caption: 'Attention standar menulis matriks skor $\\mathbf{S}, \\mathbf{P} \\in \\mathbb{R}^{N\\times N}$ ke memori HBM yang lambat — boros memori $O(N^2)$ untuk konteks panjang.' },
                { t: 35, label: '4. Tiling SRAM FlashAttention', caption: 'FlashAttention memecah $Q, K, V$ menjadi ubin kecil ($B_r\\times B_c$) di SRAM cepat dan menjaga statistik *online softmax* tanpa pernah menyimpan $N\\times N$ di HBM!' },
            ],
            steps: [
                { t: 2, label: 'Persamaan Pre-LN (Modern LLM)', math: '$\\mathbf{x}_{l+1} = \\mathbf{x}_l + \\mathrm{Sublayer}(\\mathrm{LN}(\\mathbf{x}_l))$' },
                { t: 12, label: 'Persamaan Post-LN (Asli)', math: '$\\mathbf{x}_{l+1} = \\mathrm{LN}(\\mathbf{x}_l + \\mathrm{Sublayer}(\\mathbf{x}_l))$' },
                { t: 24, label: 'Beban Memori Attention Biasa', math: 'Memori Matriks Skor $= O(N^2)$ di HBM' },
                { t: 35, label: 'Online Softmax FlashAttention', math: 'Memori HBM $= O(N)$, hasil eksak identik!' },
            ],
            svg(sec) {
                const gradSlide = ease(prog(sec, 2, 16));
                const tileStep = Math.floor(prog(sec, 24, 19) * 4) % 4;
                const tx = 312 + (tileStep % 2) * 88;
                const ty = 228 + Math.floor(tileStep / 2) * 42;
                return `<svg viewBox="0 0 540 360">
                    <text x="24" y="28" fill="#94a3b8" font-size="13" font-weight="700">PRE-LN VS POST-LN &amp; TILING SRAM FLASHATTENTION</text>
                    <rect x="24" y="46" width="242" height="136" rx="10" fill="#1e293b" stroke="#10b981"/>
                    <text x="145" y="68" fill="#6ee7b7" font-size="12" font-weight="700" text-anchor="middle">Pre-LN (Jalur Gradien Mulus)</text>
                    <line x1="60" y1="86" x2="60" y2="162" stroke="#10b981" stroke-width="5"/>
                    <circle cx="60" cy="${lerp(158, 88, gradSlide).toFixed(1)}" r="6" fill="#fde047"/>
                    <rect x="108" y="90" width="132" height="24" rx="5" fill="#0f172a" stroke="#38bdf8"/>
                    <text x="174" y="106" fill="#7dd3fc" font-size="11" text-anchor="middle">LayerNorm -> Sublayer</text>
                    <path d="M60 148 L108 102 M240 102 L60 88" fill="none" stroke="#38bdf8" stroke-width="2"/>
                    <text x="164" y="150" fill="#cbd5e1" font-size="11" text-anchor="middle">Tidak memotong jalur utama</text>

                    <rect x="278" y="46" width="238" height="136" rx="10" fill="#1e293b" stroke="#f59e0b"/>
                    <text x="397" y="68" fill="#fcd34d" font-size="12" font-weight="700" text-anchor="middle">Post-LN (Melewati LN)</text>
                    <line x1="316" y1="86" x2="316" y2="162" stroke="#94a3b8" stroke-width="3" stroke-dasharray="4 3"/>
                    <rect x="292" y="88" width="160" height="26" rx="6" fill="#78350f" stroke="#f59e0b"/>
                    <text x="372" y="105" fill="#fde68a" font-size="11" font-weight="700" text-anchor="middle">LN(...) di jalur utama</text>
                    <text x="397" y="150" fill="#fda4af" font-size="11" text-anchor="middle">Perlu LR warmup ketat di awal</text>

                    <rect x="24" y="196" width="492" height="146" rx="10" fill="#1e293b" stroke="#334155"/>
                    <text x="40" y="218" fill="#7dd3fc" font-size="12" font-weight="700">FlashAttention: Hitung per Ubin (Tile) di SRAM Cepat -> HBM O(N)</text>
                    <rect x="42" y="232" width="190" height="90" rx="8" fill="#0f172a" stroke="#fb7185" stroke-dasharray="4 3"/>
                    <text x="137" y="256" fill="#fda4af" font-size="12" font-weight="700" text-anchor="middle">Standar: Matriks N x N</text>
                    <text x="137" y="280" fill="#94a3b8" font-size="11.5" text-anchor="middle">Tulis S &amp; P penuh ke HBM</text>
                    <text x="137" y="302" fill="#fda4af" font-size="12" font-weight="700" text-anchor="middle">Memori O(N^2)</text>

                    <text x="256" y="282" fill="#fbbf24" font-size="18" font-weight="800" text-anchor="middle">-></text>

                    <rect x="296" y="222" width="204" height="106" rx="8" fill="#0f172a" stroke="#10b981"/>
                    <rect x="312" y="228" width="80" height="36" rx="5" fill="#1e293b"/>
                    <rect x="400" y="228" width="80" height="36" rx="5" fill="#1e293b"/>
                    <rect x="312" y="270" width="80" height="36" rx="5" fill="#1e293b"/>
                    <rect x="400" y="270" width="80" height="36" rx="5" fill="#1e293b"/>
                    <rect x="${tx}" y="${ty}" width="80" height="36" rx="5" fill="#10b981" fill-opacity="0.35" stroke="#34d399" stroke-width="2.5"/>
                    <text x="398" y="320" fill="#6ee7b7" font-size="11" font-weight="700" text-anchor="middle">Ubin SRAM aktif + Online Softmax</text>
                </svg>`;
            },
        },

        // ---- M06 (2 videos — FIXED M06 WITH REAL VISUALS!) ----
        {
            id: 'V_M06_A', modId: 'M06', shortTitle: 'M06 #1: Kurva VAE & Noise DDPM',
            title: 'Visualisasi Kurva Laten VAE & Gelombang Noise Difusi DDPM',
            duration: 46,
            summary: 'Kurva lonceng Gaussian VAE dengan titik sampel $z$ + gelombang sinyal bersih $\\mathbf{x}_0$ yang perlahan tercampur derau Gaussian $\\mathbf{x}_t$.',
            scenes: [
                { t: 0, label: '1. Kurva Lonceng VAE', caption: 'Encoder memetakan data ke $\\mathcal{N}(\\mu=0.5,\\; \\sigma=0.7408)$ sebelum titik sampel ditarik lewat $z = \\mu + \\sigma \\cdot \\varepsilon$.' },
                { t: 15, label: '2. Bypass Gradien VAE', caption: 'Karena $\\varepsilon \\sim \\mathcal{N}(0, 1)$ berada di cabang terpisah, turunan tetap mengalir lurus melewati $\\mu$ dan $\\sigma$ ke encoder!' },
                { t: 25, label: '3. Gelombang DDPM ($t=0 \\to t$)', caption: 'Di bawah: gelombang sinyal bersih $\\mathbf{x}_0$ (biru) bercampur derau Gaussian (merah) mengikuti $\\mathbf{x}_t = \\sqrt{\\bar{\\alpha}_t}\\,\\mathbf{x}_0 + \\sqrt{1-\\bar{\\alpha}_t}\\,\\boldsymbol{\\varepsilon}$.' },
            ],
            steps: [
                { t: 2, label: 'Trik Reparameterisasi VAE', math: '$z = \\mu + \\sigma \\odot \\varepsilon, \\quad \\sigma = e^{0.5(-0.6)} = 0.7408$' },
                { t: 15, label: 'Laten & Loss ELBO VAE', math: '$z = 0.7963, \\quad L_{\\text{Recon}} + D_{\\text{KL}} = 0.04 + 0.1994 = 0.2394$' },
                { t: 26, label: 'Rumus Lompatan DDPM', math: '$x_t = \\sqrt{\\bar{\\alpha}_t}\\,x_0 + \\sqrt{1-\\bar{\\alpha}_t}\\,\\varepsilon$' },
                { t: 36, label: 'Contoh Angka DDPM', math: '$x_t = 0.8(1.5) + 0.6(-0.5) = 0.9000$' },
            ],
            svg(sec) {
                // Top: Real Gaussian Bell Curve N(mu=0.5, sigma=0.7408)
                let bell = '';
                const sig = lerp(0.45, 0.7408, ease(prog(sec, 0, 8)));
                const mu = 0.5;
                for (let i = 0; i <= 60; i++) {
                    const xVal = -1.8 + (4.6 * i) / 60;
                    const gauss = Math.exp(-0.5 * Math.pow((xVal - mu) / sig, 2));
                    const px = 65 + ((xVal + 1.8) / 4.6) * 410;
                    const py = 165 - gauss * 95;
                    bell += (i === 0 ? 'M' : 'L') + px.toFixed(1) + ',' + py.toFixed(1) + ' ';
                }
                const zSample = 0.5 + sig * 0.4;
                const zx = 65 + ((zSample + 1.8) / 4.6) * 410;

                // Bottom: Real DDPM Signal Waveform mixing with deterministic noise wave
                const noiseMix = ease(prog(sec, 25, 16));
                let wave = '';
                const noisePts = [0.6, -0.8, 0.9, -0.4, -0.9, 0.7, 0.5, -0.7, 0.8, -0.6, 0.4, -0.9, 0.7, -0.5, 0.9, -0.3, -0.8, 0.6, -0.4, 0.8, -0.5];
                for (let i = 0; i <= 60; i++) {
                    const u = i / 60;
                    const clean = Math.sin(u * Math.PI * 3.5);
                    const nIdx = Math.floor(u * (noisePts.length - 1));
                    const noisy = (1 - 0.65 * noiseMix) * clean + (0.65 * noiseMix) * noisePts[nIdx];
                    const px = 65 + u * 410;
                    const py = 278 - noisy * 42;
                    wave += (i === 0 ? 'M' : 'L') + px.toFixed(1) + ',' + py.toFixed(1) + ' ';
                }

                return `<svg viewBox="0 0 540 360">
                    <text x="24" y="26" fill="#94a3b8" font-size="12.5" font-weight="700">ATAS: KURVA LONCENG VAE N(mu, sigma^2) &amp; SAMPEL z</text>
                    <line x1="65" y1="165" x2="475" y2="165" stroke="#475569" stroke-width="1.5"/>
                    <path d="${bell}" fill="none" stroke="#a855f7" stroke-width="3.5"/>
                    <line x1="${(65 + ((0.5 + 1.8) / 4.6) * 410).toFixed(1)}" y1="68" x2="${(65 + ((0.5 + 1.8) / 4.6) * 410).toFixed(1)}" y2="165" stroke="#38bdf8" stroke-dasharray="4 3" stroke-width="1.5"/>
                    <circle cx="${zx.toFixed(1)}" cy="165" r="6.5" fill="#10b981"/>
                    <text x="${zx.toFixed(1)}" y="182" fill="#6ee7b7" font-size="11.5" font-weight="700" text-anchor="middle">z = ${zSample.toFixed(3)}</text>

                    <text x="24" y="216" fill="#94a3b8" font-size="12.5" font-weight="700">BAWAH: SINYAL x0 BERCAMPUR NOISE DDPM (t = ${(noiseMix * 100).toFixed(0)}%)</text>
                    <line x1="65" y1="278" x2="475" y2="278" stroke="#334155" stroke-width="1"/>
                    <path d="${wave}" fill="none" stroke="${noiseMix > 0.4 ? '#fb7185' : '#38bdf8'}" stroke-width="3"/>
                    <text x="270" y="344" fill="#fde68a" font-size="12" font-weight="700" text-anchor="middle">Sinyal mulus x0 perlahan tertutupi Gaussian noise seiring naiknya t</text>
                </svg>`;
            },
        },
        {
            id: 'V_M06_B', modId: 'M06', shortTitle: 'M06 #2: GAN Nash & CFG',
            title: 'Ekuilibrium GAN D*(x) & Classifier-Free Guidance (CFG)',
            duration: 38,
            summary: 'Melihat kurva generator bergerak menyamakan kurva data asli + vektor ekstrapolasi CFG ke arah prompt.',
            scenes: [
                { t: 0, label: '1. Diskriminator Optimal', caption: 'Ketika $p_{\\text{data}}(x)=0.60 > p_g(x)=0.20$, Diskriminator membedakan nyata vs palsu dengan $D^*(x) = 0.7500$.' },
                { t: 14, label: '2. Menuju Nash Equilibrium', caption: 'Seiring Generator membaik menyamai $p_{\\text{data}}$, kurva merah bertumpuk dengan biru dan $D^*(x) \\to 0.5000$!' },
                { t: 25, label: '3. Ekstrapolasi Vektor CFG', caption: 'CFG mendorong prediksi noise dari $\\boldsymbol{\\varepsilon}_{\\varnothing}$ melewati $\\boldsymbol{\\varepsilon}_{c}$ sebesar bobot skala $w = 3.0$.' },
            ],
            steps: [
                { t: 1, label: 'Rumus D*(x) Optimal', math: '$D^*(x) = \\frac{p_{\\text{data}}(x)}{p_{\\text{data}}(x) + p_g(x)} = \\frac{0.6}{0.8} = 0.7500$' },
                { t: 15, label: 'Ekuilibrium Nash', math: '$p_g = p_{\\text{data}} \\implies D^*(x) = 0.5000$' },
                { t: 26, label: 'Vektor CFG (w = 3.0)', math: '$\\tilde{\\boldsymbol{\\varepsilon}} = \\begin{bmatrix}0.2\\\\-0.4\\end{bmatrix} + 3.0\\begin{bmatrix}0.6\\\\1.0\\end{bmatrix} = \\begin{bmatrix}2.0000\\\\2.6000\\end{bmatrix}$' },
            ],
            svg(sec) {
                const align = ease(prog(sec, 12, 10));
                const gShift = lerp(110, 0, align);
                let cReal = '', cFake = '';
                for (let i = 0; i <= 60; i++) {
                    const x = -3 + (6 * i) / 60;
                    const px = 65 + (i / 60) * 410;
                    const yR = 235 - Math.exp(-0.5 * x * x) * 140;
                    const yF = 235 - Math.exp(-0.5 * Math.pow((x - gShift / 65), 2)) * 140;
                    cReal += (i === 0 ? 'M' : 'L') + px.toFixed(1) + ',' + yR.toFixed(1) + ' ';
                    cFake += (i === 0 ? 'M' : 'L') + px.toFixed(1) + ',' + yF.toFixed(1) + ' ';
                }
                const dVal = lerp(0.75, 0.50, align);
                return `<svg viewBox="0 0 540 360">
                    <text x="24" y="28" fill="#94a3b8" font-size="13" font-weight="700">KURVA GENERATOR MENGEJAR DATA ASLI: D*(x) = ${dVal.toFixed(4)}</text>
                    <line x1="65" y1="235" x2="475" y2="235" stroke="#475569" stroke-width="1.5"/>
                    <path d="${cReal}" fill="none" stroke="#38bdf8" stroke-width="4"/>
                    <path d="${cFake}" fill="none" stroke="#fb7185" stroke-width="4" stroke-dasharray="6 4"/>
                    <text x="150" y="88" fill="#7dd3fc" font-size="12.5" font-weight="700">p_data (Asli)</text>
                    <text x="350" y="108" fill="#fda4af" font-size="12.5" font-weight="700">p_g (Generator)</text>
                    <rect x="55" y="290" width="430" height="44" rx="8" fill="#1e293b" stroke="#334155"/>
                    <text x="270" y="317" fill="#6ee7b7" font-size="13" font-weight="700" text-anchor="middle">Saat p_g bertumpuk sempurna dengan p_data, D*(x) menjadi tepat 0.50</text>
                </svg>`;
            },
        },

        // ---- M07 ----
        {
            id: 'V_M07_A', modId: 'M07', shortTitle: 'M07: LoRA & QLoRA',
            title: 'Adapter Low-Rank LoRA & Penghematan 4-bit QLoRA',
            duration: 42,
            summary: 'Membekukan bobot raksasa W0 dalam 4-bit sambil melatih cabang tipis A dan B dengan jumlah parameter <1%.',
            scenes: [
                { t: 0, label: '1. Masalah Full Fine-Tuning', caption: 'Melatih penuh LLM $7\\text{B}$ dalam mixed precision membutuhkan $\\sim 112\\text{ GB}$ VRAM hanya untuk bobot + gradien + state AdamW!' },
                { t: 14, label: '2. Cabang Tipis LoRA', caption: '$\\mathbf{W}_0$ dibekukan (tanpa gradien) dan ditambah jalur paralel tipis $\\mathbf{B}\\mathbf{A}$ dengan rank kecil $r=8$ (hemat $>99.6\\%$ parameter latih).' },
                { t: 28, label: '3. Merge Tanpa Latensi Ekstra', caption: 'Setelah selesai, $\\frac{\\alpha}{r}\\mathbf{B}\\mathbf{A}$ dilebur langsung ke $\\mathbf{W}_0$ sehingga kecepatan inferensi $100\\%$ sama dengan model asli.' },
            ],
            steps: [
                { t: 2, label: 'Update Low-Rank LoRA', math: '$\\mathbf{W}^{\\prime} = \\mathbf{W}_0 + \\frac{\\alpha}{r}\\mathbf{B}\\mathbf{A}$' },
                { t: 14, label: 'Contoh Matriks LoRA (alpha/r=2)', math: '$\\mathbf{W}^{\\prime} = \\begin{bmatrix}1.4 & -0.3 \\\\ 0.16 & 0.88\\end{bmatrix}, \\quad \\text{Params} = r(d_{\\text{in}}+d_{\\text{out}})$' },
                { t: 28, label: 'QLoRA 7B 4-bit NF4', math: '$14.0\\text{ GB (FP16)} \\to 3.50\\text{ GB (NF4)} + 16.8\\text{ MB LoRA}$' },
            ],
            svg(sec) {
                const merge = ease(prog(sec, 28, 7));
                return `<svg viewBox="0 0 540 360">
                    <text x="24" y="28" fill="#94a3b8" font-size="13" font-weight="700">CABANG PARALEL LoRA: W0 BEKU + ADAPTER TIPIS A*B</text>
                    <rect x="70" y="95" width="150" height="140" rx="10" fill="#1e293b" stroke="#38bdf8" stroke-width="2.5"/>
                    <text x="145" y="160" fill="#7dd3fc" font-size="15" font-weight="700" text-anchor="middle">W0 (Beku NF4)</text>
                    <text x="145" y="182" fill="#94a3b8" font-size="11.5" text-anchor="middle">Tidak butuh gradien</text>

                    <rect x="${lerp(290, 110, merge).toFixed(1)}" y="110" width="60" height="110" rx="8" fill="rgba(16,185,129,0.2)" stroke="#10b981" stroke-width="2.5"/>
                    <text x="${lerp(320, 140, merge).toFixed(1)}" y="170" fill="#6ee7b7" font-size="14" font-weight="700" text-anchor="middle">A</text>
                    <rect x="${lerp(385, 110, merge).toFixed(1)}" y="110" width="90" height="110" rx="8" fill="rgba(245,158,11,0.2)" stroke="#f59e0b" stroke-width="2.5"/>
                    <text x="${lerp(430, 155, merge).toFixed(1)}" y="170" fill="#fcd34d" font-size="14" font-weight="700" text-anchor="middle">B</text>

                    <rect x="45" y="294" width="450" height="42" rx="8" fill="#1e293b" stroke="#334155"/>
                    <text x="270" y="320" fill="#a7f3d0" font-size="13" font-weight="700" text-anchor="middle">
                        ${merge > 0.5 ? 'Di produksi, W0 + (alpha/r)BA digabung -> 0 latensi ekstra!' : 'Hanya matriks tipis A & B (rank r) yang diperbarui oleh AdamW'}
                    </text>
                </svg>`;
            },
        },
        {
            id: 'V_M07_B', modId: 'M07', shortTitle: 'M07 #2: BPE, MoE & DPO',
            title: 'Tokenisasi BPE, Router MoE Top-k & Alignment DPO',
            duration: 46,
            summary: 'Cara BPE menggabung sub-kata paling sering, efisiensi Mixture of Experts (Top-k), dan margin log-probabilitas DPO.',
            scenes: [
                { t: 0, label: '1. Penggabungan Sub-Kata BPE', caption: 'BPE mulai dari karakter tunggal lalu berulang kali menggabungkan pasangan terkerap menjadi sub-kata (`u+n -> un`, `t+u+k -> tuk`), menghindari kata tak dikenal (*OOV*).' },
                { t: 12, label: '2. Sparse Router MoE Top-k', caption: 'Pada MoE dengan $E=4$ pakar dan $k=2$, router memilih 2 pakar tertinggi per token sehingga biaya FLOPs per token tetap setengahnya meski kapasitas parameter besar!' },
                { t: 24, label: '3. Load Balancing Loss', caption: 'Tanpa penyeimbang beban, router berisiko mengirim seluruh token ke 1 pakar favorit (*expert collapse*). Penalti tambahan menjaga pembagian merata.' },
                { t: 35, label: '4. DPO Langsung dari Preferensi', caption: 'Alih-alih melatih *Reward Model* + PPO yang rumit, DPO langsung menaikkan rasio peluang jawaban terpilih $y_w$ atas jawaban ditolak $y_l$.' },
            ],
            steps: [
                { t: 2, label: 'Aturan Merge BPE', math: '$\\texttt{u n t u k} \\xrightarrow{\\text{merge}} \\texttt{un tuk}$' },
                { t: 12, label: 'Keluaran Router MoE Top-k', math: '$\\mathbf{y} = \\sum_{i \\in \\mathrm{TopK}} g_i(\\mathbf{x})\\,\\mathrm{FFN}_i(\\mathbf{x})$' },
                { t: 24, label: 'Compute Scaling Chinchilla', math: '$C \\approx 6ND, \\quad D \\approx 20N$' },
                { t: 35, label: 'Loss Optimasi DPO', math: '$\\mathcal{L}_{\\mathrm{DPO}} = -\\ln\\sigma\\!\\left(\\beta\\ln\\frac{\\pi_\\theta(y_w|x)}{\\pi_{\\mathrm{ref}}(y_w|x)} - \\beta\\ln\\frac{\\pi_\\theta(y_l|x)}{\\pi_{\\mathrm{ref}}(y_l|x)}\\right)$' },
            ],
            svg(sec) {
                const merged = sec >= 6;
                const dpo = ease(prog(sec, 34, 9));
                const expScores = [0.46, 0.34, 0.12, 0.08];
                return `<svg viewBox="0 0 540 360">
                    <text x="24" y="28" fill="#94a3b8" font-size="13" font-weight="700">TOKENISASI BPE, ROUTER MOE TOP-2 &amp; ALIGNMENT DPO</text>
                    <rect x="24" y="44" width="492" height="78" rx="10" fill="#1e293b" stroke="#334155"/>
                    <text x="40" y="66" fill="#7dd3fc" font-size="12" font-weight="700">1) BPE Merge: pasangan tersering digabung jadi sub-kata</text>
                    ${merged
                        ? `<rect x="44" y="78" width="90" height="30" rx="6" fill="#10b981" fill-opacity="0.25" stroke="#10b981"/><text x="89" y="98" fill="#6ee7b7" font-size="13" font-weight="700" text-anchor="middle">"un"</text>
                           <rect x="148" y="78" width="106" height="30" rx="6" fill="#10b981" fill-opacity="0.25" stroke="#10b981"/><text x="201" y="98" fill="#6ee7b7" font-size="13" font-weight="700" text-anchor="middle">"tuk"</text>
                           <text x="385" y="98" fill="#fde68a" font-size="12" text-anchor="middle">5 karakter -> 2 token padat!</text>`
                        : ['u', 'n', 't', 'u', 'k'].map((c, i) => `<rect x="${44 + i * 52}" y="78" width="42" height="30" rx="6" fill="#0f172a" stroke="#38bdf8"/><text x="${65 + i * 52}" y="98" fill="#e2e8f0" font-size="13" text-anchor="middle">"${c}"</text>`).join('') + `<text x="405" y="98" fill="#94a3b8" font-size="12" text-anchor="middle">5 karakter awal</text>`
                    }

                    <rect x="24" y="134" width="242" height="206" rx="10" fill="#1e293b" stroke="${sec >= 12 && sec < 34 ? '#10b981' : '#334155'}"/>
                    <text x="145" y="156" fill="#c4b5fd" font-size="12" font-weight="700" text-anchor="middle">2) Router MoE (Pilih Top-2)</text>
                    <rect x="92" y="168" width="106" height="26" rx="6" fill="#0f172a" stroke="#f59e0b"/>
                    <text x="145" y="185" fill="#fde68a" font-size="11.5" font-weight="700" text-anchor="middle">Softmax Gate</text>
                    ${expScores.map((s, i) => {
                        const y = 206 + i * 31;
                        const activeExp = i < 2;
                        return `<rect x="42" y="${y}" width="206" height="24" rx="5" fill="#0f172a" stroke="${activeExp ? '#10b981' : '#475569'}" opacity="${activeExp ? '1' : '0.45'}"/>
                                <text x="52" y="${y + 16}" fill="${activeExp ? '#6ee7b7' : '#94a3b8'}" font-size="11.5" font-weight="700">Expert ${i + 1}: ${s.toFixed(2)} ${activeExp ? '(AKTIF)' : '(skip)'}</text>`;
                    }).join('')}

                    <rect x="278" y="134" width="238" height="206" rx="10" fill="#1e293b" stroke="${sec >= 34 ? '#38bdf8' : '#334155'}"/>
                    <text x="397" y="156" fill="#7dd3fc" font-size="12" font-weight="700" text-anchor="middle">3) Margin DPO (y_w vs y_l)</text>
                    <text x="294" y="196" fill="#6ee7b7" font-size="11.5" font-weight="700">Chosen (y_w):</text>
                    <rect x="294" y="206" width="${lerp(100, 198, dpo).toFixed(1)}" height="22" rx="6" fill="#10b981"/>
                    <text x="294" y="258" fill="#fda4af" font-size="11.5" font-weight="700">Rejected (y_l):</text>
                    <rect x="294" y="268" width="${lerp(130, 58, dpo).toFixed(1)}" height="22" rx="6" fill="#fb7185"/>
                    <text x="397" y="322" fill="#fde68a" font-size="11.5" font-weight="700" text-anchor="middle">Tanpa Reward Model + PPO terpisah</text>
                </svg>`;
            },
        },

        // ---- M08 ----
        {
            id: 'V_M08_A', modId: 'M08', shortTitle: 'M08: Mamba Selective SSM',
            title: 'Mamba Selective SSM (Memori $O(1)$) vs Transformer $O(n)$',
            duration: 48,
            summary: 'Mengapa Mamba tetap $O(1)$ memori KV saat konteks panjang + perhitungan diskretisasi 2 langkah.',
            scenes: [
                { t: 0, label: '1. Memori Saat Konteks Panjang', caption: 'Transformer menimbun KV-cache bertambah linear $O(n)$ tiap token baru, sedangkan state Mamba $\\mathbf{h}_t$ tetap konstan $O(1)$!' },
                { t: 13, label: '2. Selektivitas Dinamis', caption: 'Mamba menjadikan $\\Delta_t, \\mathbf{B}_t$, dan $\\mathbf{C}_t$ bergantung input $\\mathbf{x}_t$ untuk menyaring token penting.' },
                { t: 24, label: '3. Hitung Langkah $t = 1$', caption: 'Dari $\\mathbf{h}_0 = [0,\\; 0]^T$ dan $x_1 = 2.0 \\implies$ state $\\mathbf{h}_1 = [0.5,\\; 1.0]^T$ dan $y_1 = 0.0$.' },
                { t: 36, label: '4. Hitung Langkah $t = 2$', caption: 'Melanjutkan ke $x_2 = 1.0$ memberi $\\mathbf{h}_2 = [0.5533,\\; 0.8679]^T$ dengan output $y_2 = 0.1194$.' },
            ],
            steps: [
                { t: 2, label: 'Pembaruan State Diskret', math: '$\\mathbf{h}_t = \\bar{\\mathbf{A}}\\odot \\mathbf{h}_{t-1} + \\bar{\\mathbf{B}}\\,x_t, \\quad y_t = \\mathbf{C}\\mathbf{h}_t$' },
                { t: 14, label: 'Parameter Diskret', math: '$\\bar{\\mathbf{A}} = [0.6065,\\; 0.3679]^T, \\quad \\bar{\\mathbf{B}} = [0.25,\\; 0.5]^T$' },
                { t: 24, label: 'Langkah t = 1 (x1 = 2.0)', math: '$\\mathbf{h}_1 = [0.5000,\\; 1.0000]^T, \\quad y_1 = 0.0000$' },
                { t: 36, label: 'Langkah t = 2 (x2 = 1.0)', math: '$\\mathbf{h}_2 = \\begin{bmatrix}0.5533 \\\\ 0.8679\\end{bmatrix}, \\quad y_2 = 0.1194$' },
            ],
            svg(sec) {
                const pLine = ease(prog(sec, 1, 6)), xEnd = 70 + pLine * 400, yTr = 235 - pLine * 145;
                return `<svg viewBox="0 0 540 360">
                    <text x="24" y="28" fill="#94a3b8" font-size="13" font-weight="700">MEMORI INFERENSI PER TOKEN SAAT KONTEKS MEMANJANG</text>
                    <line x1="70" y1="65" x2="70" y2="250" stroke="#475569" stroke-width="1.5"/>
                    <line x1="70" y1="250" x2="490" y2="250" stroke="#475569" stroke-width="1.5"/>
                    <line x1="70" y1="235" x2="${xEnd.toFixed(1)}" y2="${yTr.toFixed(1)}" stroke="#fb7185" stroke-width="4" stroke-linecap="round"/>
                    <line x1="70" y1="205" x2="${xEnd.toFixed(1)}" y2="205" stroke="#10b981" stroke-width="4.5" stroke-linecap="round"/>
                    <text x="260" y="128" fill="#fda4af" font-size="13" font-weight="700">Transformer KV-Cache O(n)</text>
                    <text x="260" y="192" fill="#6ee7b7" font-size="13" font-weight="700">Mamba State h_t Konstan O(1)</text>
                    <rect x="45" y="294" width="450" height="44" rx="8" fill="#1e293b" stroke="#334155"/>
                    <text x="270" y="321" fill="#7dd3fc" font-size="13" font-weight="700" text-anchor="middle">Delta_t, B_t, C_t dihitung dari x_t -> seleksi memori otomatis!</text>
                </svg>`;
            },
        },
        {
            id: 'V_M08_B', modId: 'M08', shortTitle: 'M08 #2: Flow Match & SpecDec',
            title: 'Flow Matching ODE, Speculative Decoding & Token ViT',
            duration: 46,
            summary: 'Lintasan lurus Flow Matching, verifikasi paralel Speculative Decoding, serta pemecahan gambar menjadi patch ViT.',
            scenes: [
                { t: 0, label: '1. Lintasan Lurus Flow Matching', caption: 'Berbeda dengan DDPM yang berbelok-belok acak, *Flow Matching* menginterpolasi lurus $x_t = (1-t)x_0 + t x_1$ sehingga cukup jauh lebih sedikit langkah sampling!' },
                { t: 12, label: '2. Draft vs Target Speculative Decoding', caption: 'Model kecil ($q$) menebak $\\gamma=4$ token beruntun cepat, lalu model besar ($p$) memeriksa keempat token itu dalam **1 kali forward pass** paralel!' },
                { t: 24, label: '3. Token Diterima Eksak (Lossless)', caption: 'Jika $q(x) \\le p(x)$ token langsung diterima tanpa mengubah distribusi probabilitas model besar — kecepatan naik $2\\text{--}3\\times$ tanpa kehilangan kualitas.' },
                { t: 35, label: '4. Pemotongan Patch ViT + [CLS]', caption: 'Vision Transformer memotong gambar $H\\times W$ menjadi $N = HW/P^2$ petak ukuran $P\\times P$ ditambah 1 token `[CLS]` untuk masuk ke Transformer.' },
            ],
            steps: [
                { t: 2, label: 'Lintasan Flow Matching', math: '$\\mathbf{x}_t = (1-t)\\mathbf{x}_0 + t\\mathbf{x}_1, \\quad \\mathbf{v}^\\star = \\mathbf{x}_1 - \\mathbf{x}_0$' },
                { t: 12, label: 'Aturan Terima Speculative', math: '$P(\\text{terima}) = \\min\\left(1,\\; \\frac{p(x_i)}{q(x_i)}\\right)$' },
                { t: 24, label: 'Jaminan Distribusi Eksak', math: 'Sampel tetap $\\sim p(x)$ persis' },
                { t: 35, label: 'Jumlah Token ViT', math: '$N_{\\mathrm{token}} = \\frac{H\\cdot W}{P^2} + 1\\;\\text{([CLS])}$' },
            ],
            svg(sec) {
                const flowT = ease(prog(sec, 2, 9));
                const specStep = Math.floor(prog(sec, 12, 20) * 5);
                const vitProg = ease(prog(sec, 34, 9));
                const tokens = ['The', 'quick', 'brown', 'fox'];
                return `<svg viewBox="0 0 540 360">
                    <text x="24" y="28" fill="#94a3b8" font-size="13" font-weight="700">FLOW MATCHING, SPECULATIVE DECODING &amp; PATCH VIT</text>
                    <rect x="24" y="44" width="242" height="142" rx="10" fill="#1e293b" stroke="#334155"/>
                    <text x="145" y="66" fill="#7dd3fc" font-size="12" font-weight="700" text-anchor="middle">1) Flow Matching vs DDPM</text>
                    <circle cx="54" cy="144" r="7" fill="#fb7185"/>
                    <text x="54" y="166" fill="#fda4af" font-size="10.5" text-anchor="middle">Noise x_0</text>
                    <circle cx="236" cy="96" r="7" fill="#10b981"/>
                    <text x="234" y="84" fill="#6ee7b7" font-size="10.5" text-anchor="middle">Data x_1</text>
                    <path d="M54 144 C100 170 155 76 236 96" fill="none" stroke="#94a3b8" stroke-width="2" stroke-dasharray="4 3"/>
                    <line x1="54" y1="144" x2="236" y2="96" stroke="#38bdf8" stroke-width="3.5"/>
                    <circle cx="${lerp(54, 236, flowT).toFixed(1)}" cy="${lerp(144, 96, flowT).toFixed(1)}" r="6" fill="#fde047"/>
                    <text x="145" y="174" fill="#cbd5e1" font-size="10.5" text-anchor="middle">Lintasan lurus = langkah sedikit</text>

                    <rect x="278" y="44" width="238" height="142" rx="10" fill="#1e293b" stroke="#334155"/>
                    <text x="397" y="66" fill="#c4b5fd" font-size="12" font-weight="700" text-anchor="middle">2) ViT: HW/P^2 + [CLS]</text>
                    <rect x="312" y="82" width="76" height="76" rx="6" fill="#0f172a" stroke="#38bdf8"/>
                    <line x1="350" y1="82" x2="350" y2="158" stroke="#38bdf8" stroke-dasharray="3 2"/>
                    <line x1="312" y1="120" x2="388" y2="120" stroke="#38bdf8" stroke-dasharray="3 2"/>
                    <text x="410" y="124" fill="#fbbf24" font-size="14" font-weight="800">-></text>
                    <rect x="434" y="84" width="66" height="22" rx="4" fill="#f59e0b" fill-opacity="0.28" stroke="#f59e0b"/>
                    <text x="467" y="99" fill="#fde68a" font-size="10.5" font-weight="700" text-anchor="middle">[CLS]</text>
                    <rect x="434" y="${lerp(112, 114, vitProg).toFixed(1)}" width="66" height="44" rx="4" fill="#10b981" fill-opacity="0.2" stroke="#10b981"/>
                    <text x="467" y="140" fill="#6ee7b7" font-size="10.5" font-weight="700" text-anchor="middle">4 Patch</text>

                    <rect x="24" y="200" width="492" height="142" rx="10" fill="#1e293b" stroke="${sec >= 12 && sec < 34 ? '#10b981' : '#334155'}"/>
                    <text x="40" y="224" fill="#fde68a" font-size="12" font-weight="700">3) Speculative Decoding: Draft Cepat q -> Verifikasi 1x Paralel p</text>
                    ${tokens.map((tk, i) => {
                        const x = 44 + i * 114;
                        const ok = i < 3;
                        const checked = specStep > i;
                        return `<rect x="${x}" y="242" width="96" height="42" rx="7" fill="#0f172a" stroke="${!checked ? '#38bdf8' : (ok ? '#10b981' : '#fb7185')}" stroke-width="2"/>
                                <text x="${x + 48}" y="261" fill="#e2e8f0" font-size="12.5" font-weight="700" text-anchor="middle">${tk}</text>
                                <text x="${x + 48}" y="277" fill="${!checked ? '#94a3b8' : (ok ? '#6ee7b7' : '#fda4af')}" font-size="10.5" text-anchor="middle">${!checked ? 'draft q' : (ok ? 'TERIMA' : 'TOLAK -> p')}</text>`;
                    }).join('')}
                    <text x="270" y="320" fill="#6ee7b7" font-size="12.5" font-weight="700" text-anchor="middle">3 token diterima sekaligus dalam 1 forward pass model besar!</text>
                </svg>`;
            },
        },

        // ---- M09 ----
        {
            id: 'V_M09_A', modId: 'M09', shortTitle: 'M09: F1, PPL & VRAM 16B',
            title: 'Precision/Recall/F1, Perplexity & Rumus 16 Byte/Param VRAM',
            duration: 40,
            summary: 'Membaca Confusion Matrix tanpa tertipu akurasi + membedah 16 byte per parameter pada Mixed Precision AdamW.',
            scenes: [
                { t: 0, label: '1. Confusion Matrix & $F_1$', caption: 'Dari $\\text{TP}=40,\\; \\text{FP}=10,\\; \\text{FN}=15$ diperoleh Precision $0.8000$, Recall $0.7273$, dan rata-rata harmonik $F_1 = 0.7619$.' },
                { t: 14, label: '2. Perplexity $e^{\\text{CE}}$', caption: 'Cross-Entropy $1.3863\\text{ nats}$ berarti model rata-rata ragu di antara $e^{1.3863} = 4.0000$ kata kandidat per token.' },
                { t: 26, label: '3. Rincian $16\\text{B/param}$', caption: 'Training $7\\text{B}$ AdamW Mixed Precision butuh $16\\text{B/param}$ ($2\\text{B } W + 2\\text{B } g + 4\\text{B } W_{32} + 4\\text{B } m + 4\\text{B } v$) $= 104.31\\text{ GiB}$!' },
            ],
            steps: [
                { t: 1, label: 'Precision, Recall & F1', math: '$P = \\frac{40}{50} = 0.80, \\; R = \\frac{40}{55} = 0.7273 \\implies F_1 = 0.7619$' },
                { t: 14, label: 'Perplexity Bahasa', math: '$\\text{PPL} = e^{\\text{CE}} = e^{1.3863} = 4.0000$' },
                { t: 26, label: 'VRAM 7B AdamW Mixed', math: '$16\\text{ B/param} \\times 7\\times 10^9 = 112\\text{ GB } (104.31\\text{ GiB})$' },
            ],
            svg(sec) {
                const segs = [
                    { lbl: 'W(2B)', w: 50, col: '#38bdf8' },
                    { lbl: 'G(2B)', w: 50, col: '#818cf8' },
                    { lbl: 'FP32(4B)', w: 100, col: '#a855f7' },
                    { lbl: 'Adam m(4B)', w: 100, col: '#f59e0b' },
                    { lbl: 'Adam v(4B)', w: 100, col: '#fb7185' },
                ];
                let xCur = 70;
                const memBar = segs.map(s => {
                    const el = `<rect x="${xCur}" y="205" width="${s.w - 4}" height="46" rx="6" fill="${s.col}"/>
                                <text x="${xCur + s.w / 2 - 2}" y="233" fill="#0b1220" font-size="11.5" font-weight="800" text-anchor="middle">${s.lbl}</text>`;
                    xCur += s.w;
                    return el;
                }).join('');
                return `<svg viewBox="0 0 540 360">
                    <text x="24" y="28" fill="#94a3b8" font-size="13" font-weight="700">METRIK EVALUASI &amp; ANATOMI MEMORI 16 BYTE/PARAMETER</text>
                    <rect x="70" y="65" width="185" height="90" rx="10" fill="rgba(16,185,129,0.18)" stroke="#10b981" stroke-width="2"/>
                    <text x="162" y="103" fill="#6ee7b7" font-size="15" font-weight="700" text-anchor="middle">Precision=0.80</text>
                    <text x="162" y="128" fill="#a7f3d0" font-size="13.5" text-anchor="middle">Recall=0.73 -> F1=0.76</text>

                    <rect x="285" y="65" width="185" height="90" rx="10" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="2"/>
                    <text x="377" y="103" fill="#7dd3fc" font-size="15" font-weight="700" text-anchor="middle">PPL = exp(CE)</text>
                    <text x="377" y="128" fill="#bae6fd" font-size="13.5" text-anchor="middle">exp(1.3863) = 4.00</text>

                    <text x="70" y="192" fill="#cbd5e1" font-size="12.5" font-weight="700">16 Byte / Parameter (Training Mixed Precision AdamW):</text>
                    ${memBar}
                    <rect x="55" y="294" width="430" height="42" rx="8" fill="#1e293b" stroke="#334155"/>
                    <text x="270" y="320" fill="#fde68a" font-size="13" font-weight="700" text-anchor="middle">Model 7B butuh ~104.3 GiB VRAM sebelum menghitung aktivasi!</text>
                </svg>`;
            },
        },
        {
            id: 'V_M09_B', modId: 'M09', shortTitle: 'M09 #2: Grad Check & ROC-AUC',
            title: 'Gradient Checking Numerik, Kurva ROC-AUC & Overfitting',
            duration: 45,
            summary: 'Cara menguji backprop dengan selisih simetris (2 eps), luas ROC-AUC saat ambang digeser, dan titik early stopping.',
            scenes: [
                { t: 0, label: '1. Uji Gradien Selisih Terpusat', caption: 'Untuk memastikan kode *backprop* tidak bug, bandingkan gradien analitik terhadap kemiringan tali busur simetris $\\frac{f(\\theta+\\varepsilon)-f(\\theta-\\varepsilon)}{2\\varepsilon}$ dengan galat relatif $< 10^{-7}$.' },
                { t: 12, label: '2. Menggeser Threshold -> ROC', caption: 'Kurva ROC memetakan *TPR* (Recall) vs *FPR* untuk seluruh ambang $\\tau \\in [0, 1]$; makin dekat ke pojok kiri atas, makin tinggi AUC.' },
                { t: 24, label: '3. Arti Nilai AUC = 0.5 vs 1.0', caption: 'AUC $= 0.5$ setara tebakan koin acak (garis diagonal), sedangkan AUC $= 1.0$ berarti pemeringkatan probabilitas memisahkan kelas positif dan negatif sempurna.' },
                { t: 35, label: '4. Deteksi Overfit & Early Stop', caption: 'Ketika *Train Loss* terus turun namun *Val Loss* berbalik naik, simpan bobot di titik minimum validasi (*Early Stopping*)!' },
            ],
            steps: [
                { t: 2, label: 'Finite Difference Terpusat', math: '$g_{\\mathrm{num}} = \\frac{f(\\theta+\\varepsilon) - f(\\theta-\\varepsilon)}{2\\varepsilon}, \\quad \\varepsilon = 10^{-4}$' },
                { t: 12, label: 'Galat Relatif Lulus Uji', math: '$\\frac{\\|g_{\\mathrm{analitik}} - g_{\\mathrm{num}}\\|_2}{\\|g_{\\mathrm{analitik}}\\|_2 + \\|g_{\\mathrm{num}}\\|_2} < 10^{-7}$' },
                { t: 24, label: 'Sumbu ROC', math: '$\\mathrm{TPR} = \\frac{TP}{TP+FN}, \\quad \\mathrm{FPR} = \\frac{FP}{FP+TN}$' },
                { t: 35, label: 'Aturan Early Stopping', math: '$\\text{Stop saat } L_{\\mathrm{val}}^{(t)} > L_{\\mathrm{val}}^{\\min} \\text{ selama } p \\text{ epoch}$' },
            ],
            svg(sec) {
                const eps = lerp(42, 16, ease(prog(sec, 1, 9)));
                const rocProg = ease(prog(sec, 12, 18));
                const overProg = ease(prog(sec, 34, 9));
                return `<svg viewBox="0 0 540 360">
                    <text x="24" y="28" fill="#94a3b8" font-size="13" font-weight="700">GRADIENT CHECKING, KURVA ROC-AUC &amp; EARLY STOPPING</text>
                    <rect x="24" y="46" width="238" height="142" rx="10" fill="#1e293b" stroke="#334155"/>
                    <text x="143" y="66" fill="#7dd3fc" font-size="12" font-weight="700" text-anchor="middle">1) Selisih Simetris (2 eps)</text>
                    <path d="M46 156 Q143 68 240 156" fill="none" stroke="#38bdf8" stroke-width="3"/>
                    <circle cx="${(143 - eps).toFixed(1)}" cy="${(112 + (eps * eps) * 0.015).toFixed(1)}" r="4.5" fill="#f59e0b"/>
                    <circle cx="${(143 + eps).toFixed(1)}" cy="${(112 + (eps * eps) * 0.015).toFixed(1)}" r="4.5" fill="#f59e0b"/>
                    <line x1="${(143 - eps - 18).toFixed(1)}" y1="112" x2="${(143 + eps + 18).toFixed(1)}" y2="112" stroke="#10b981" stroke-width="2.5"/>
                    <text x="143" y="175" fill="#6ee7b7" font-size="11" text-anchor="middle">Tali busur [theta-eps, theta+eps]</text>

                    <rect x="278" y="46" width="238" height="142" rx="10" fill="#1e293b" stroke="#334155"/>
                    <text x="397" y="66" fill="#c4b5fd" font-size="12" font-weight="700" text-anchor="middle">2) Kurva ROC (TPR vs FPR)</text>
                    <rect x="330" y="78" width="134" height="82" fill="#0f172a" stroke="#475569"/>
                    <line x1="330" y1="160" x2="464" y2="78" stroke="#64748b" stroke-dasharray="4 3"/>
                    <path d="M330 160 Q342 84 464 78" fill="none" stroke="#10b981" stroke-width="3"/>
                    <circle cx="${lerp(330, 464, rocProg).toFixed(1)}" cy="${lerp(160, 78, Math.pow(rocProg, 0.28)).toFixed(1)}" r="5" fill="#fde047"/>
                    <text x="397" y="177" fill="#fde68a" font-size="11" text-anchor="middle">AUC mendekati 1.0 = pisah sempurna</text>

                    <rect x="24" y="202" width="492" height="140" rx="10" fill="#1e293b" stroke="${sec >= 34 ? '#fb7185' : '#334155'}"/>
                    <text x="40" y="224" fill="#fda4af" font-size="12" font-weight="700">3) Learning Curve: Train Loss vs Val Loss (Titik Early Stopping)</text>
                    <line x1="56" y1="316" x2="488" y2="316" stroke="#475569"/>
                    <path d="M64 244 Q240 296 474 308" fill="none" stroke="#38bdf8" stroke-width="3"/>
                    <path d="M64 248 Q260 288 300 282 T474 238" fill="none" stroke="#fb7185" stroke-width="3"/>
                    <line x1="296" y1="234" x2="296" y2="316" stroke="#10b981" stroke-width="2" stroke-dasharray="4 3"/>
                    <circle cx="296" cy="282" r="${lerp(4, 7, overProg).toFixed(1)}" fill="#10b981"/>
                    <text x="296" y="332" fill="#6ee7b7" font-size="11" font-weight="700" text-anchor="middle">Simpan bobot di sini (Val minimum) — kanan mulai overfit!</text>
                </svg>`;
            },
        },

        // ---- M10_EXTRA ----
        {
            id: 'V_M10_A', modId: 'M10_EXTRA', shortTitle: 'PML+: Markov & Bellman TD',
            title: 'Markov Chain Stasioner & Update Reinforcement Learning TD(0)',
            duration: 40,
            summary: 'Konvergensi distribusi peluang 2-state ke titik stasioner [4/7, 3/7] serta update nilai Bellman TD(0).',
            scenes: [
                { t: 0, label: '1. Evolusi Rantai Markov', caption: 'Mulai dari $\\boldsymbol{\\pi}^{(0)} = [1,\\; 0]$, perkalian $\\boldsymbol{\\pi}\\mathbf{P}$ menggeser distribusi: $[0.7,\\; 0.3] \\to [0.61,\\; 0.39] \\to [0.5714,\\; 0.4286]$.' },
                { t: 18, label: '2. Titik Stasioner $\\boldsymbol{\\pi}^*\\mathbf{P} = \\boldsymbol{\\pi}^*$', caption: 'Pada keseimbangan $0.3\\pi_1^* = 0.4\\pi_2^*$, vektor stasioner tepat $\\boldsymbol{\\pi}^* = [4/7,\\; 3/7]$.' },
                { t: 28, label: '3. Update Bellman TD(0)', caption: 'Dari reward $r=1.0$ dan estimasi berikutnya $V(s^\\prime)=3.0$ ($\\gamma=0.9$), TD-target $= 3.70$ menarik $V(s)$ naik dari $2.0 \\to 2.34$!' },
            ],
            steps: [
                { t: 1, label: 'Evolusi pi(t+1) = pi(t)*P', math: '$\\boldsymbol{\\pi}^{(1)} = [0.7, 0.3] \\to \\boldsymbol{\\pi}^{(2)} = [0.61, 0.39]$' },
                { t: 18, label: 'Distribusi Stasioner Eksak', math: '$0.3\\pi_1^* = 0.4(1-\\pi_1^*) \\implies \\boldsymbol{\\pi}^* = [4/7,\\; 3/7] = [0.5714,\\; 0.4286]$' },
                { t: 28, label: 'Pembaruan Nilai RL TD(0)', math: '$\\delta = (1.0 + 0.9\\cdot 3.0) - 2.0 = 1.7 \\implies V_{\\text{baru}} = 2.0 + 0.2(1.7) = 2.34$' },
            ],
            svg(sec) {
                const pConv = ease(prog(sec, 2, 16));
                const pi1 = lerp(1.0, 0.5714, pConv), pi2 = 1.0 - pi1;
                return `<svg viewBox="0 0 540 360">
                    <text x="24" y="28" fill="#94a3b8" font-size="13" font-weight="700">KONVERGENSI MARKOV CHAIN KE TITIK STASIONER [4/7, 3/7]</text>
                    <line x1="80" y1="230" x2="460" y2="230" stroke="#475569" stroke-width="1.5"/>
                    <rect x="135" y="${(230 - pi1 * 155).toFixed(1)}" width="95" height="${(pi1 * 155).toFixed(1)}" rx="8" fill="#38bdf8"/>
                    <text x="182" y="${(218 - pi1 * 155).toFixed(1)}" fill="#7dd3fc" font-size="15" font-weight="700" text-anchor="middle">${pi1.toFixed(4)}</text>
                    <text x="182" y="252" fill="#cbd5e1" font-size="13" text-anchor="middle">State 1 (pi_1)</text>

                    <rect x="305" y="${(230 - pi2 * 155).toFixed(1)}" width="95" height="${(pi2 * 155).toFixed(1)}" rx="8" fill="#10b981"/>
                    <text x="352" y="${(218 - pi2 * 155).toFixed(1)}" fill="#6ee7b7" font-size="15" font-weight="700" text-anchor="middle">${pi2.toFixed(4)}</text>
                    <text x="352" y="252" fill="#cbd5e1" font-size="13" text-anchor="middle">State 2 (pi_2)</text>

                    <rect x="55" y="294" width="430" height="42" rx="8" fill="#1e293b" stroke="#334155"/>
                    <text x="270" y="320" fill="#fde68a" font-size="13" font-weight="700" text-anchor="middle">
                        ${sec >= 28 ? 'TD(0): V(s) diperbarui langsung ke arah target r + gamma * V(s\')' : 'Peluang antar state menyeimbangkan arus transisi 0.3*pi1 = 0.4*pi2'}
                    </text>
                </svg>`;
            },
        },
        {
            id: 'V_M10_B', modId: 'M10_EXTRA', shortTitle: 'PML+ #2: BERT & Speech ASR',
            title: 'BERT Bidirectional [MASK], Wav2Vec2 & Whisper Speech',
            duration: 46,
            summary: 'Perbedaan konteks dua arah BERT dengan GPT kausal, ekstraksi Mel-Spectrogram suara, dan arsitektur Wav2Vec2/Whisper.',
            scenes: [
                { t: 0, label: '1. BERT Memakai Konteks Dua Arah', caption: 'Dengan Masked LM, kata `[MASK]` melihat konteks kiri DAN kanan sekaligus melalui *Encoder* Transformer penuh — cocok untuk klasifikasi dan IndoBERT!' },
                { t: 12, label: '2. Dari Gelombang ke Mel-Spectrogram', caption: 'Gelombang suara 16 kHz dipecah menjadi irisan frame 25 ms (STFT) lalu dipetakan ke skala *Mel* yang meniru pendengaran telinga manusia.' },
                { t: 24, label: '3. Wav2Vec2 (Self-Supervised Audio)', caption: 'Wav2Vec2 mengompres gelombang mentah via CNN menjadi bingkai laten, menutupi sebagian bingkai (*masking*), dan melatih model menebak unit diskret via *Contrastive Loss*.' },
                { t: 35, label: '4. Whisper Encoder-Decoder Multitask', caption: 'Whisper memasukkan Log-Mel Spectrogram ke Encoder Transformer, lalu Decoder menghasilkan transkrip teks terarah beserta tanda bahasa & *timestamp*.' },
            ],
            steps: [
                { t: 2, label: 'Objektif BERT Masked LM', math: '$\\mathcal{L}_{\\mathrm{MLM}} = -\\sum_{i\\in\\mathcal{M}}\\ln P(x_i \\mid \\tilde{\\mathbf{x}})$' },
                { t: 12, label: 'Ekstraksi Fitur Audio', math: 'Waveform $\\xrightarrow{\\text{STFT}} |X(f,t)|^2 \\xrightarrow{\\text{Mel}} \\text{Log-Mel}$' },
                { t: 24, label: 'Loss Kontrastif Wav2Vec2', math: '$\\mathcal{L}_m = -\\ln\\frac{\\exp(\\mathrm{sim}(\\mathbf{c}_t, \\mathbf{q}_t)/\\kappa)}{\\sum_{\\tilde{q}} \\exp(\\mathrm{sim}(\\mathbf{c}_t, \\tilde{\\mathbf{q}})/\\kappa)}$' },
                { t: 35, label: 'Alur Whisper ASR', math: 'Log-Mel $\\to$ Encoder $\\xrightarrow{\\text{Cross-Attn}}$ Decoder Teks' },
            ],
            svg(sec) {
                const bert = sec < 12;
                const specProg = ease(prog(sec, 12, 11));
                const bars = [18, 42, 62, 34, 70, 52, 28, 60, 48, 30, 54, 22];
                return `<svg viewBox="0 0 540 360">
                    <text x="24" y="28" fill="#94a3b8" font-size="13" font-weight="700">BERT BIDIRECTIONAL [MASK] &amp; PEMROSESAN SUARA (WAV2VEC2 / WHISPER)</text>
                    <rect x="24" y="46" width="492" height="114" rx="10" fill="#1e293b" stroke="${bert ? '#38bdf8' : '#334155'}"/>
                    <text x="40" y="68" fill="#7dd3fc" font-size="12" font-weight="700">1) BERT Encoder: Perhatian Penuh Kiri &lt;-&gt; [MASK] &lt;-&gt; Kanan</text>
                    <rect x="46" y="88" width="90" height="32" rx="6" fill="#0f172a" stroke="#38bdf8"/>
                    <text x="91" y="109" fill="#e2e8f0" font-size="12.5" text-anchor="middle">"Model"</text>
                    <rect x="195" y="88" width="134" height="32" rx="6" fill="#f59e0b" fill-opacity="0.25" stroke="#f59e0b"/>
                    <text x="262" y="109" fill="#fde68a" font-size="12.5" font-weight="800" text-anchor="middle">[MASK]</text>
                    <rect x="388" y="88" width="106" height="32" rx="6" fill="#0f172a" stroke="#38bdf8"/>
                    <text x="441" y="109" fill="#e2e8f0" font-size="12.5" text-anchor="middle">"cepat"</text>
                    <path d="M138 104 L193 104 M386 104 L331 104" stroke="#10b981" stroke-width="2.5"/>
                    <text x="270" y="146" fill="#6ee7b7" font-size="11.5" text-anchor="middle">Konteks dua arah menebak kata yang ditutup ("belajar")</text>

                    <rect x="24" y="174" width="492" height="168" rx="10" fill="#1e293b" stroke="${sec >= 12 ? '#10b981' : '#334155'}"/>
                    <text x="40" y="196" fill="#c4b5fd" font-size="12" font-weight="700">2) Speech Pipeline: Gelombang Suara -&gt; Mel-Spectrogram -&gt; Teks</text>
                    ${bars.map((h, i) => {
                        const x = 44 + i * 16;
                        const scaled = h * (0.4 + 0.6 * specProg);
                        const masked = sec >= 24 && sec < 35 && (i === 4 || i === 5);
                        return `<rect x="${x}" y="${280 - scaled}" width="11" height="${scaled}" rx="3" fill="${masked ? '#f59e0b' : '#38bdf8'}"/>`;
                    }).join('')}
                    <text x="134" y="302" fill="#94a3b8" font-size="11" text-anchor="middle">${sec >= 24 && sec < 35 ? 'Masking frame audio (Wav2Vec2)' : 'Log-Mel Frame 25ms'}</text>

                    <text x="262" y="256" fill="#fbbf24" font-size="18" font-weight="800">-></text>

                    <rect x="292" y="218" width="100" height="66" rx="8" fill="#0f172a" stroke="#10b981"/>
                    <text x="342" y="246" fill="#6ee7b7" font-size="12" font-weight="700" text-anchor="middle">${sec >= 35 ? 'Whisper' : 'Transformer'}</text>
                    <text x="342" y="264" fill="#cbd5e1" font-size="10.5" text-anchor="middle">${sec >= 35 ? 'Enc -> Dec' : 'Konteks'}</text>

                    <text x="406" y="256" fill="#fbbf24" font-size="18" font-weight="800">-></text>

                    <rect x="424" y="226" width="76" height="50" rx="8" fill="#0f172a" stroke="#c084fc"/>
                    <text x="462" y="248" fill="#e9d5ff" font-size="11.5" font-weight="700" text-anchor="middle">"halo"</text>
                    <text x="462" y="264" fill="#94a3b8" font-size="10" text-anchor="middle">Teks ASR</text>
                </svg>`;
            },
        },
    ];

    function getList() {
        return VIDEOS;
    }

    function getLocalMp4List() {
        return LOCAL_MP4_VIDEOS;
    }

    function getLocalMp4ForCW(cwId) {
        return LOCAL_MP4_VIDEOS.find(v => v.cwId === cwId) || null;
    }

    function getModulesWithVideos() {
        return [...new Set(VIDEOS.map(v => v.modId))];
    }

    function mount(container, initialVideoId, opts = {}) {
        if (!container) return;
        const lockedModule = opts.lockedModule || null;
        let active = VIDEOS.find(v => v.id === initialVideoId || v.modId === initialVideoId) || VIDEOS[0];
        let activeModFilter = lockedModule || 'ALL';
        let embedLang = 'ALL'; // 'ALL' | 'ID' | 'EN'
        let mp4KindFilter = 'ALL'; // 'ALL' | 'kartun' | 'cw'
        let playing = false;
        let currentSec = 0;
        let speed = 1.0;
        let rafId = null;
        let lastTs = null;
        let lastCapKey = '';
        let lastAudioScene = -1;
        let lastAudioStep = -1;
        const audio = window.DLVideoAudio || null;

        function getAudioUI() {
            return audio ? audio.getPrefs() : { enabled: false, preset: 'kalimba', volume: 0.45, presets: {} };
        }

        function visibleVideos() {
            return activeModFilter === 'ALL' ? VIDEOS : VIDEOS.filter(v => v.modId === activeModFilter);
        }

        function visibleEmbeds() {
            const byMod = activeModFilter === 'ALL'
                ? YOUTUBE_EMBEDS.filter(e => e.modId === active.modId || e.modId === 'M00' || e.modId === 'M05')
                : YOUTUBE_EMBEDS.filter(e => e.modId === activeModFilter);
            return embedLang === 'ALL' ? byMod : byMod.filter(e => e.lang === embedLang);
        }

        function visibleMp4ByMod() {
            return activeModFilter === 'ALL'
                ? LOCAL_MP4_VIDEOS
                : LOCAL_MP4_VIDEOS.filter(m => m.mods.includes(activeModFilter));
        }

        function visibleMp4s() {
            const byMod = visibleMp4ByMod();
            return mp4KindFilter === 'ALL' ? byMod : byMod.filter(m => m.kind === mp4KindFilter);
        }

        function renderShell() {
            if (audio) audio.stopSession();
            container.querySelectorAll('video').forEach(v => { try { v.pause(); } catch {} });
            lastCapKey = '';
            lastAudioScene = -1;
            lastAudioStep = -1;
            const vList = visibleVideos();
            if (!vList.some(v => v.id === active.id) && vList.length) {
                active = vList[0];
            }
            const embeds = visibleEmbeds();
            const mp4Pool = visibleMp4ByMod();
            const mp4s = visibleMp4s();
            const kartunCnt = mp4Pool.filter(m => m.kind === 'kartun').length;
            const cwCnt = mp4Pool.filter(m => m.kind === 'cw').length;

            container.innerHTML = `
            ${lockedModule ? `
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
                <span class="badge badge-info">Video Penjelasan Tersemat (${lockedModule}) &middot; ${vList.length} Animasi + ${mp4Pool.length} Video MP4 + ${embeds.length} Embed</span>
                ${vList.length > 1 ? `
                <div class="tab-bar" id="vid-selector-bar">
                    ${vList.map(v => `<button type="button" class="tab-pill ${v.id === active.id ? 'active' : ''}" data-vid-pick="${v.id}">${v.shortTitle} (${v.duration}d)</button>`).join('')}
                </div>` : ''}
            </div>` : `
            <div class="card">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
                    <div>
                        <h2 style="margin-bottom:4px;">Video Penjelasan, Kartun Bersuara &amp; Embed</h2>
                        <p class="muted" style="font-size:13px;">Gabungan animasi interaktif SVG + KaTeX, ${LOCAL_MP4_VIDEOS.length} video MP4 lokal bersuara (Kartun Ep. 01–10 &amp; Pembahasan CW 1–4), serta referensi YouTube terverifikasi.</p>
                    </div>
                    <span class="badge badge-info">${VIDEOS.length} Animasi + ${LOCAL_MP4_VIDEOS.length} Video MP4 + ${YOUTUBE_EMBEDS.length} Embed</span>
                </div>

                <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;" class="mt-12">
                    <label style="margin:0;font-size:12px;">Filter Tema Modul:</label>
                    <select id="vid-mod-filter" style="width:auto;">
                        <option value="ALL" ${activeModFilter === 'ALL' ? 'selected' : ''}>Semua Tema (${VIDEOS.length} Video)</option>
                        ${getModulesWithVideos().map(m => `<option value="${m}" ${activeModFilter === m ? 'selected' : ''}>${m} (${VIDEOS.filter(x => x.modId === m).length} video)</option>`).join('')}
                    </select>
                </div>

                <div class="tab-bar mt-12" id="vid-selector-bar">
                    ${vList.map(v => `<button type="button" class="tab-pill ${v.id === active.id ? 'active' : ''}" data-vid-pick="${v.id}">${v.shortTitle} (${v.duration}d)</button>`).join('')}
                </div>
            </div>`}

            <div class="card${lockedModule ? '' : ' mt-16'}">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
                    <div>
                        <h3 id="vid-title" style="margin:0;">${active.modId}: ${active.title}</h3>
                        <div id="vid-summary" class="muted" style="font-size:13px;">${active.summary}</div>
                    </div>
                    <label style="margin:0;font-size:12px;">Kecepatan:
                        <select id="vid-speed" style="width:auto;padding:4px 8px;display:inline-block;">
                            <option value="0.75">0.75x</option>
                            <option value="1" selected>1.0x</option>
                            <option value="1.25">1.25x</option>
                            <option value="1.5">1.5x</option>
                        </select>
                    </label>
                </div>

                <div class="video-stage-wrap">
                    <div class="video-stage-grid">
                        <div class="video-svg-pane" id="vid-svg-pane"></div>
                        <div class="video-math-pane" id="vid-math-pane">
                            <div class="video-math-pane-title">Langkah Rumus &amp; Hitungan Manual</div>
                            ${active.steps.map((st, idx) => `
                            <div class="video-kstep" data-step-idx="${idx}">
                                <div class="kstep-lbl">${st.label}</div>
                                <div class="kstep-math">${st.math}</div>
                            </div>`).join('')}
                        </div>
                    </div>
                </div>

                <div class="video-controls mt-12">
                    <button class="btn btn-primary btn-sm" id="vid-play-btn">&#9654; Putar</button>
                    <button class="btn btn-sm" id="vid-restart-btn">&#8634; Ulang</button>
                    <input type="range" id="vid-scrubber" min="0" max="${active.duration}" step="0.05" value="0" style="flex:1;min-width:120px;">
                    <span id="vid-timecode" class="badge badge-info" style="font-family:var(--font-mono);">00:00 / ${fmtTime(active.duration)}</span>
                </div>

                ${audio ? (() => {
                    const ap = getAudioUI();
                    return `
                <div class="video-audio-bar mt-10">
                    <button type="button" class="btn btn-sm ${ap.enabled ? 'btn-primary' : ''}" id="vid-audio-toggle">${ap.enabled ? '&#128266; Suara: Aktif' : '&#128263; Suara: Senyap'}</button>
                    <label style="margin:0;font-size:12px;display:flex;align-items:center;gap:6px;">Nada:
                        <select id="vid-audio-preset" style="width:auto;padding:4px 8px;display:inline-block;">
                            ${Object.entries(ap.presets).map(([k, lbl]) => `<option value="${k}" ${ap.preset === k ? 'selected' : ''}>${lbl}</option>`).join('')}
                        </select>
                    </label>
                    <label style="margin:0;font-size:12px;display:flex;align-items:center;gap:6px;">Vol:
                        <input type="range" id="vid-audio-vol" min="0" max="100" step="5" value="${Math.round(ap.volume * 100)}" style="width:92px;">
                        <span id="vid-audio-vol-val" style="font-family:var(--font-mono);min-width:34px;">${Math.round(ap.volume * 100)}%</span>
                    </label>
                </div>`;
                })() : ''}

                <div id="vid-scenes-bar" class="stage-stepper mt-12"></div>
                <div id="vid-caption-box" class="sma-bridge-box mt-12"></div>
            </div>

            <div class="card mt-16" id="vid-mp4-card">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                    <div>
                        <h3 style="margin:0;">Video Kartun Bersuara &amp; Pembahasan CW (MP4 Lokal${activeModFilter === 'ALL' ? ' · 14 Video' : ' · Filter ' + activeModFilter})</h3>
                        <p class="muted" style="font-size:13px;margin:4px 0 0;">Seri PML Kartun Episode 01–10 dan Pembahasan Coursework #1–#4 siap diputar langsung di browser (offline/GitHub Pages ready).</p>
                    </div>
                    ${mp4Pool.length ? `
                    <div class="tab-bar" id="vid-mp4-kind-bar">
                        <button type="button" class="tab-pill ${mp4KindFilter === 'ALL' ? 'active' : ''}" data-mp4-kind="ALL">Semua (${mp4Pool.length})</button>
                        ${kartunCnt ? `<button type="button" class="tab-pill ${mp4KindFilter === 'kartun' ? 'active' : ''}" data-mp4-kind="kartun">Kartun Materi (${kartunCnt})</button>` : ''}
                        ${cwCnt ? `<button type="button" class="tab-pill ${mp4KindFilter === 'cw' ? 'active' : ''}" data-mp4-kind="cw">Pembahasan CW (${cwCnt})</button>` : ''}
                    </div>` : ''}
                </div>
                ${mp4s.length ? `
                <div class="grid-2 mt-12">
                    ${mp4s.map(m => `
                    <div class="card mp4-video-card" style="padding:12px;">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                                <span class="badge ${m.kind === 'cw' ? 'badge-high' : 'badge-low'}">${m.badge}</span>
                                ${m.mods.map(mid => `<span class="badge badge-info">${mid === 'M10_EXTRA' ? 'PML+' : mid}</span>`).join('')}
                            </div>
                            <span class="muted" style="font-size:11.5px;">MP4 Bersuara</span>
                        </div>
                        <div style="font-weight:700;margin:6px 0 4px;">${m.title}</div>
                        <p class="muted" style="font-size:12.5px;margin:0 0 8px;">${m.summary}</p>
                        <video class="local-mp4-video" controls preload="metadata" playsinline src="${mp4Src(m.file)}"></video>
                    </div>`).join('')}
                </div>` : `<p class="muted mt-12">Belum ada video MP4 khusus untuk ${activeModFilter === 'ALL' ? 'filter ini' : activeModFilter}. Gunakan animasi interaktif di atas atau pilih filter "Semua Tema" di menu 09 Video Penjelasan.</p>`}
            </div>

            <div class="card mt-16">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                    <div>
                        <h3 style="margin:0;">Video Referensi Singkat: Indonesia (&lt; 15m) &amp; Global (&lt; 3m) (${activeModFilter === 'ALL' ? 'Sorotan ' + active.modId + ' & Inti' : activeModFilter})</h3>
                        <p class="muted" style="font-size:13px;margin:4px 0 0;">Klik "Muat Pemutar Embed" untuk menonton langsung di sini atau buka di YouTube.</p>
                    </div>
                    <div class="tab-bar" id="vid-lang-bar">
                        <button type="button" class="tab-pill ${embedLang === 'ALL' ? 'active' : ''}" data-vid-lang="ALL">Semua Bahasa</button>
                        <button type="button" class="tab-pill ${embedLang === 'ID' ? 'active' : ''}" data-vid-lang="ID">Bahasa Indonesia (&lt; 15m)</button>
                        <button type="button" class="tab-pill ${embedLang === 'EN' ? 'active' : ''}" data-vid-lang="EN">English (&lt; 3m)</button>
                    </div>
                </div>
                ${embeds.length ? `
                <div class="grid-2 mt-12">
                    ${embeds.map(e => `
                    <div class="card" style="padding:12px;">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                                <span class="badge ${e.lang === 'ID' ? 'badge-low' : 'badge-ekstra'}">${e.lang === 'ID' ? 'Indonesia' : 'English'}</span>
                                <span class="badge badge-info">${e.modId} · ${e.channel} · ${e.dur}</span>
                            </div>
                            <a href="https://www.youtube.com/watch?v=${e.id}" target="_blank" rel="noopener" class="muted" style="font-size:12px;">Buka di YouTube</a>
                        </div>
                        <div style="font-weight:700;margin:6px 0 8px;">${e.title}</div>
                        <div class="yt-embed-slot" data-yt-id="${e.id}">
                            <button type="button" class="btn btn-sm btn-primary" data-load-yt="${e.id}" data-yt-title="${e.title.replace(/"/g, '&quot;')}">&#9654; Muat Pemutar Embed</button>
                        </div>
                    </div>`).join('')}
                </div>` : '<p class="muted mt-12">Belum ada video YouTube terkurasi untuk filter ini; gunakan animasi interaktif atau tab Simulasi Interaktif di atas.</p>'}
            </div>`;

            typesetMath(container.querySelector('#vid-title'));
            typesetMath(container.querySelector('#vid-math-pane'));
            typesetMath(container.querySelector('#vid-summary'));
            typesetMath(container.querySelector('#vid-mp4-card'));
            bindControls();
            renderScenesBar();
            drawFrame();
        }

        function renderScenesBar() {
            const bar = container.querySelector('#vid-scenes-bar');
            bar.innerHTML = active.scenes.map((sc, idx) =>
                `<button class="stage-btn" data-jump-sec="${sc.t}" data-scene-idx="${idx}">${sc.label} (${sc.t}d)</button>`
            ).join('');
            typesetMath(bar);
            bar.querySelectorAll('[data-jump-sec]').forEach(btn => {
                btn.addEventListener('click', () => {
                    currentSec = Number(btn.dataset.jumpSec);
                    lastAudioScene = -1;
                    lastAudioStep = -1;
                    if (audio) {
                        audio.unlock();
                        audio.onScrubTick();
                    }
                    drawFrame();
                });
            });
        }

        function drawFrame() {
            const svgPane = container.querySelector('#vid-svg-pane');
            const mathPane = container.querySelector('#vid-math-pane');
            const scrubber = container.querySelector('#vid-scrubber');
            const timeEl = container.querySelector('#vid-timecode');
            const capBox = container.querySelector('#vid-caption-box');
            const scenesBar = container.querySelector('#vid-scenes-bar');
            if (!svgPane || !mathPane) return;

            svgPane.innerHTML = active.svg(currentSec);

            let activeStepIdx = -1;
            active.steps.forEach((st, i) => {
                if (currentSec >= st.t) activeStepIdx = i;
            });
            mathPane.querySelectorAll('.video-kstep').forEach((el, i) => {
                el.classList.toggle('active', i === activeStepIdx);
                el.classList.toggle('done', i < activeStepIdx);
            });

            scrubber.max = String(active.duration);
            scrubber.value = String(currentSec);
            timeEl.textContent = `${fmtTime(currentSec)} / ${fmtTime(active.duration)}`;

            let curScene = 0;
            for (let i = 0; i < active.scenes.length; i++) {
                if (currentSec >= active.scenes[i].t) curScene = i;
            }
            const sc = active.scenes[curScene];
            const capKey = `${active.id}:${curScene}`;
            if (capKey !== lastCapKey) {
                lastCapKey = capKey;
                capBox.innerHTML = `<div class="sma-bridge-title">${sc.label}</div><div>${sc.caption}</div>`;
                typesetMath(capBox);
            }
            scenesBar.querySelectorAll('.stage-btn').forEach((b, i) => b.classList.toggle('active', i === curScene));

            if (playing && audio) {
                if (curScene !== lastAudioScene) {
                    lastAudioScene = curScene;
                    audio.onSceneChange(curScene);
                }
                if (activeStepIdx !== lastAudioStep && activeStepIdx >= 0) {
                    lastAudioStep = activeStepIdx;
                    audio.onStepChange(activeStepIdx);
                }
                audio.onMotionPulse(currentSec, active.duration);
            }
        }

        function stopPlayback() {
            playing = false;
            lastTs = null;
            if (rafId) cancelAnimationFrame(rafId);
            rafId = null;
            if (audio) audio.stopSession();
            const pb = container.querySelector('#vid-play-btn');
            if (pb) pb.innerHTML = '&#9654; Putar';
        }

        function tick(ts) {
            if (!playing || !document.body.contains(container) || container.closest('.hidden')) {
                stopPlayback();
                return;
            }
            if (lastTs === null) lastTs = ts;
            const dt = ((ts - lastTs) / 1000) * speed;
            lastTs = ts;
            currentSec += dt;
            if (currentSec >= active.duration) {
                currentSec = active.duration;
                drawFrame();
                if (audio) audio.onComplete();
                stopPlayback();
                return;
            }
            drawFrame();
            rafId = requestAnimationFrame(tick);
        }

        function startPlayback() {
            container.querySelectorAll('video.local-mp4-video').forEach(v => { try { if (!v.paused) v.pause(); } catch {} });
            if (currentSec >= active.duration) currentSec = 0;
            playing = true;
            lastTs = null;
            lastAudioScene = -1;
            lastAudioStep = -1;
            if (audio) audio.startSession();
            const pb = container.querySelector('#vid-play-btn');
            if (pb) pb.innerHTML = '&#10074;&#10074; Jeda';
            rafId = requestAnimationFrame(tick);
        }

        function bindControls() {
            container.querySelector('#vid-play-btn').addEventListener('click', () => {
                if (playing) stopPlayback(); else startPlayback();
            });
            container.querySelector('#vid-restart-btn').addEventListener('click', () => {
                currentSec = 0;
                drawFrame();
                startPlayback();
            });
            container.querySelector('#vid-scrubber').addEventListener('input', (e) => {
                currentSec = Number(e.target.value);
                drawFrame();
            });
            container.querySelector('#vid-speed').addEventListener('change', (e) => {
                speed = Number(e.target.value) || 1.0;
            });
            const aToggle = container.querySelector('#vid-audio-toggle');
            if (aToggle && audio) {
                aToggle.addEventListener('click', () => {
                    const next = !audio.getPrefs().enabled;
                    const updated = audio.setPrefs({ enabled: next });
                    if (next) {
                        audio.unlock();
                        audio.previewTone();
                    }
                    aToggle.innerHTML = updated.enabled ? '&#128266; Suara: Aktif' : '&#128263; Suara: Senyap';
                    aToggle.classList.toggle('btn-primary', updated.enabled);
                });
            }
            const aPreset = container.querySelector('#vid-audio-preset');
            if (aPreset && audio) {
                aPreset.addEventListener('change', (e) => {
                    audio.setPrefs({ preset: e.target.value });
                    audio.unlock();
                    audio.previewTone();
                });
            }
            const aVol = container.querySelector('#vid-audio-vol');
            if (aVol && audio) {
                aVol.addEventListener('input', (e) => {
                    const pct = Number(e.target.value);
                    audio.setPrefs({ volume: pct / 100 });
                    const lbl = container.querySelector('#vid-audio-vol-val');
                    if (lbl) lbl.textContent = `${pct}%`;
                });
            }
            const mf = container.querySelector('#vid-mod-filter');
            if (mf) {
                mf.addEventListener('change', (e) => {
                    stopPlayback();
                    activeModFilter = e.target.value;
                    currentSec = 0;
                    renderShell();
                });
            }
            container.querySelectorAll('[data-vid-pick]').forEach(btn => {
                btn.addEventListener('click', () => {
                    stopPlayback();
                    active = VIDEOS.find(v => v.id === btn.dataset.vidPick) || VIDEOS[0];
                    currentSec = 0;
                    renderShell();
                });
            });
            container.querySelectorAll('[data-vid-lang]').forEach(btn => {
                btn.addEventListener('click', () => {
                    embedLang = btn.dataset.vidLang || 'ALL';
                    renderShell();
                });
            });
            container.querySelectorAll('[data-mp4-kind]').forEach(btn => {
                btn.addEventListener('click', () => {
                    mp4KindFilter = btn.dataset.mp4Kind || 'ALL';
                    renderShell();
                });
            });
            container.querySelectorAll('video.local-mp4-video').forEach(vid => {
                vid.addEventListener('play', () => {
                    if (playing) stopPlayback();
                    else if (audio) audio.stopSession();
                    document.querySelectorAll('video').forEach(other => {
                        if (other !== vid && !other.paused) {
                            try { other.pause(); } catch {}
                        }
                    });
                });
            });
            container.querySelectorAll('[data-load-yt]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const yid = btn.dataset.loadYt;
                    const slot = btn.closest('.yt-embed-slot');
                    if (slot) {
                        slot.innerHTML = `<div class="yt-frame-wrap"><iframe src="https://www.youtube-nocookie.com/embed/${yid}?autoplay=1" title="${btn.dataset.ytTitle || 'YouTube Video'}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
                    }
                });
            });
        }

        renderShell();
    }

    return { mount, getList, getLocalMp4List, getLocalMp4ForCW };
})();
