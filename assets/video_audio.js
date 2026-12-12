/*
 * DL-Forge Web Audio Engine (Suara Pergerakan & Nada Fokus Tanpa Voice-Over)
 * 100% Web Audio API prosedural: offline-ready, lembut di telinga, bebas clipping.
 */
window.DLVideoAudio = (() => {
    const STORE_KEY = 'dlforge_video_audio_v1';
    const PRESETS = {
        kalimba: 'Kalimba & Angin (Tenang)',
        lofi: 'Lo-Fi Fokus (Hangat)',
        synth: 'Sintesis Sains (Halus)',
        sfx_only: 'Efek Gerak Saja (Tanpa BGM)',
    };

    // Pentatonic C-major frequencies (C4..E6) for harmonious, non-fatiguing cues
    const PENTA = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];
    // Warm Lo-Fi / Ambient chord progressions (Hz)
    const CHORD_SETS = {
        kalimba: [
            [261.63, 329.63, 392.00, 493.88], // Cmaj7
            [220.00, 261.63, 329.63, 392.00], // Am7
            [174.61, 261.63, 329.63, 440.00], // Fmaj7
            [196.00, 293.66, 392.00, 440.00], // G6sus4
        ],
        lofi: [
            [174.61, 220.00, 261.63, 329.63], // Fmaj7
            [164.81, 246.94, 293.66, 392.00], // Em7
            [146.83, 220.00, 261.63, 329.63], // Dm9
            [130.81, 196.00, 246.94, 329.63], // Cmaj7
        ],
        synth: [
            [220.00, 329.63, 440.00, 587.33], // Asus2
            [196.00, 293.66, 392.00, 523.25], // Gsus4
            [174.61, 261.63, 392.00, 440.00], // Fmaj9
            [196.00, 246.94, 329.63, 440.00], // Em7/G
        ],
    };

    let prefs = loadPrefs();
    let ctx = null;
    let masterGain = null;
    let padGain = null;
    let noiseBuffer = null;
    let sessionActive = false;
    let padTimer = null;
    let chordStep = 0;
    let lastPulseMs = 0;
    let motionTickCount = 0;

    function loadPrefs() {
        const def = { enabled: true, preset: 'kalimba', volume: 0.45 };
        try {
            const raw = localStorage.getItem(STORE_KEY);
            if (!raw) return def;
            const parsed = JSON.parse(raw);
            return {
                enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : def.enabled,
                preset: PRESETS[parsed.preset] ? parsed.preset : def.preset,
                volume: typeof parsed.volume === 'number' ? Math.max(0, Math.min(1, parsed.volume)) : def.volume,
            };
        } catch {
            return def;
        }
    }

    function savePrefs() {
        try {
            localStorage.setItem(STORE_KEY, JSON.stringify(prefs));
        } catch {
            // ignore storage errors
        }
    }

    function getPrefs() {
        return { ...prefs, presets: { ...PRESETS } };
    }

    function setPrefs(patch = {}) {
        if (typeof patch.enabled === 'boolean') prefs.enabled = patch.enabled;
        if (patch.preset && PRESETS[patch.preset]) prefs.preset = patch.preset;
        if (typeof patch.volume === 'number') prefs.volume = Math.max(0, Math.min(1, patch.volume));
        savePrefs();
        syncMasterVolume();
        if (sessionActive) {
            if (!prefs.enabled || prefs.preset === 'sfx_only') {
                stopPadLoop();
            } else {
                startPadLoop();
            }
        }
        return getPrefs();
    }

    function ensureContext() {
        if (typeof window === 'undefined') return null;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        try {
            if (!ctx) {
                ctx = new AudioCtx();
                const comp = ctx.createDynamicsCompressor();
                comp.threshold.value = -16;
                comp.knee.value = 18;
                comp.ratio.value = 4;
                comp.attack.value = 0.01;
                comp.release.value = 0.18;

                masterGain = ctx.createGain();
                masterGain.gain.value = prefs.enabled ? prefs.volume : 0;

                padGain = ctx.createGain();
                padGain.gain.value = 0.28;

                padGain.connect(comp);
                comp.connect(masterGain);
                masterGain.connect(ctx.destination);

                // Keep direct SFX bus connected into compressor too
                masterGain._comp = comp;
                noiseBuffer = createSoftNoiseBuffer(ctx);
            }
            return ctx;
        } catch {
            return null;
        }
    }

    function createSoftNoiseBuffer(audioCtx) {
        const len = Math.floor(audioCtx.sampleRate * 0.6);
        const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const data = buf.getChannelData(0);
        // Simple pink-ish filtered noise for smooth air/motion whooshes
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < len; i++) {
            const white = Math.random() * 2 - 1;
            b0 = 0.997 * b0 + white * 0.029;
            b1 = 0.985 * b1 + white * 0.032;
            b2 = 0.950 * b2 + white * 0.048;
            data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2) * 1.4));
        }
        return buf;
    }

    function syncMasterVolume() {
        if (!ctx || !masterGain) return;
        try {
            const target = prefs.enabled ? prefs.volume : 0;
            masterGain.gain.cancelScheduledValues(ctx.currentTime);
            masterGain.gain.setTargetAtTime(target, ctx.currentTime, 0.04);
        } catch {
            // ignore
        }
    }

    function unlock() {
        const c = ensureContext();
        if (!c) return false;
        try {
            if (c.state === 'suspended') {
                const p = c.resume();
                if (p && typeof p.catch === 'function') p.catch(() => {});
            }
            syncMasterVolume();
            return true;
        } catch {
            return false;
        }
    }

    function canPlaySound() {
        return prefs.enabled && prefs.volume > 0.01 && unlock() && ctx && ctx.state !== 'closed';
    }

    function playTone(freq, {
        type = 'triangle',
        duration = 0.35,
        gain = 0.14,
        attack = 0.012,
        cutoff = 1400,
        delay = 0,
        slideTo = null,
    } = {}) {
        if (!canPlaySound() || !masterGain || !masterGain._comp) return;
        try {
            const t0 = ctx.currentTime + delay;
            const osc = ctx.createOscillator();
            const filt = ctx.createBiquadFilter();
            const env = ctx.createGain();

            osc.type = type;
            osc.frequency.setValueAtTime(freq, t0);
            if (slideTo && slideTo > 20) {
                osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration * 0.85);
            }

            filt.type = 'lowpass';
            filt.frequency.setValueAtTime(cutoff, t0);
            filt.Q.value = 0.7;

            env.gain.setValueAtTime(0.0001, t0);
            env.gain.linearRampToValueAtTime(Math.max(0.0002, gain), t0 + attack);
            env.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

            osc.connect(filt);
            filt.connect(env);
            env.connect(masterGain._comp);

            osc.start(t0);
            osc.stop(t0 + duration + 0.03);
        } catch {
            // ignore audio errors
        }
    }

    function playAirWhoosh(startHz = 260, endHz = 760, duration = 0.28, gain = 0.08) {
        if (!canPlaySound() || !noiseBuffer || !masterGain || !masterGain._comp) return;
        try {
            const t0 = ctx.currentTime;
            const src = ctx.createBufferSource();
            src.buffer = noiseBuffer;

            const bp = ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(startHz, t0);
            bp.frequency.exponentialRampToValueAtTime(endHz, t0 + duration);
            bp.Q.value = 1.4;

            const env = ctx.createGain();
            env.gain.setValueAtTime(0.0001, t0);
            env.gain.linearRampToValueAtTime(gain, t0 + duration * 0.3);
            env.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

            src.connect(bp);
            bp.connect(env);
            env.connect(masterGain._comp);

            src.start(t0);
            src.stop(t0 + duration + 0.02);
        } catch {
            // ignore
        }
    }

    function triggerAmbientChord() {
        if (!sessionActive || !prefs.enabled || prefs.preset === 'sfx_only') return;
        if (!canPlaySound() || !padGain) return;
        const set = CHORD_SETS[prefs.preset] || CHORD_SETS.kalimba;
        const chord = set[chordStep % set.length];
        chordStep += 1;

        try {
            const t0 = ctx.currentTime;
            const dur = prefs.preset === 'lofi' ? 2.6 : 2.9;
            const cutoff = prefs.preset === 'synth' ? 780 : prefs.preset === 'lofi' ? 520 : 640;

            chord.forEach((f, idx) => {
                const osc = ctx.createOscillator();
                const filt = ctx.createBiquadFilter();
                const env = ctx.createGain();

                osc.type = prefs.preset === 'lofi' ? 'triangle' : 'sine';
                osc.frequency.setValueAtTime(f, t0);
                osc.detune.setValueAtTime(idx % 2 === 0 ? -4 : 4, t0);

                filt.type = 'lowpass';
                filt.frequency.setValueAtTime(cutoff, t0);

                const amp = prefs.preset === 'lofi' ? 0.055 : 0.045;
                env.gain.setValueAtTime(0.0001, t0);
                env.gain.linearRampToValueAtTime(amp, t0 + 0.45);
                env.gain.setValueAtTime(amp * 0.85, t0 + dur * 0.6);
                env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

                osc.connect(filt);
                filt.connect(env);
                env.connect(padGain);

                osc.start(t0);
                osc.stop(t0 + dur + 0.05);
            });

            // Gentle melodic sparkle note over the pad
            const sparkleIdx = (chordStep * 2 + 1) % 6;
            const sparkleHz = PENTA[3 + sparkleIdx];
            if (prefs.preset === 'kalimba') {
                playTone(sparkleHz, { type: 'sine', duration: 0.55, gain: 0.055, cutoff: 1300, delay: 0.75 });
            } else if (prefs.preset === 'lofi') {
                playTone(sparkleHz * 0.5, { type: 'triangle', duration: 0.45, gain: 0.045, cutoff: 800, delay: 0.9 });
            } else if (prefs.preset === 'synth') {
                playTone(sparkleHz * 1.5, { type: 'sine', duration: 0.7, gain: 0.035, cutoff: 1600, delay: 0.65 });
            }
        } catch {
            // ignore
        }
    }

    function startPadLoop() {
        stopPadLoop();
        if (!prefs.enabled || prefs.preset === 'sfx_only') return;
        if (!canPlaySound()) return;
        try {
            if (padGain && ctx) {
                padGain.gain.cancelScheduledValues(ctx.currentTime);
                padGain.gain.setTargetAtTime(0.28, ctx.currentTime, 0.12);
            }
        } catch {
            // ignore
        }
        triggerAmbientChord();
        padTimer = setInterval(() => {
            if (!sessionActive) {
                stopPadLoop();
                return;
            }
            triggerAmbientChord();
        }, 2300);
    }

    function stopPadLoop() {
        if (padTimer) {
            clearInterval(padTimer);
            padTimer = null;
        }
        if (padGain && ctx) {
            try {
                padGain.gain.cancelScheduledValues(ctx.currentTime);
                padGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
            } catch {
                // ignore
            }
        }
    }

    function startSession() {
        sessionActive = true;
        motionTickCount = 0;
        lastPulseMs = 0;
        if (!unlock()) return;
        if (prefs.enabled && prefs.preset !== 'sfx_only') {
            startPadLoop();
        }
    }

    function stopSession() {
        sessionActive = false;
        stopPadLoop();
    }

    function onSceneChange(sceneIdx = 0) {
        if (!canPlaySound()) return;
        const base = PENTA[(sceneIdx * 2) % 6];
        const top = PENTA[(sceneIdx * 2 + 2) % PENTA.length];
        if (prefs.preset === 'synth') {
            playAirWhoosh(240, 820, 0.30, 0.065);
            playTone(base * 1.5, { type: 'sine', duration: 0.40, gain: 0.085, cutoff: 1800 });
            playTone(top * 1.5, { type: 'sine', duration: 0.45, gain: 0.075, cutoff: 1900, delay: 0.07 });
        } else {
            playAirWhoosh(200, 620, 0.24, 0.055);
            playTone(base, { type: 'triangle', duration: 0.34, gain: 0.095, cutoff: 1200 });
            playTone(top, { type: 'sine', duration: 0.42, gain: 0.09, cutoff: 1500, delay: 0.075 });
        }
    }

    function onStepChange(stepIdx = 0) {
        if (!canPlaySound()) return;
        const freq = PENTA[Math.min(PENTA.length - 1, 2 + (stepIdx % 7))];
        const type = prefs.preset === 'lofi' ? 'triangle' : 'sine';
        playTone(freq, { type, duration: 0.28, gain: 0.09, cutoff: 1450 });
        playTone(freq * 1.5, { type: 'sine', duration: 0.22, gain: 0.035, cutoff: 1700, delay: 0.03 });
    }

    function onMotionPulse(sec = 0, duration = 45) {
        if (!sessionActive || !canPlaySound()) return;
        const now = performance.now();
        // Smooth ~280ms rhythm matching animated dots/curves without clutter
        if (now - lastPulseMs < 280) return;
        lastPulseMs = now;
        motionTickCount += 1;

        const ratio = Math.max(0, Math.min(1, sec / Math.max(1, duration)));
        const idx = (motionTickCount + Math.floor(ratio * 5)) % 7;
        const f = PENTA[2 + idx];

        if (prefs.preset === 'synth') {
            playTone(f * 1.25, { type: 'sine', duration: 0.12, gain: 0.026, attack: 0.008, cutoff: 1350, slideTo: f * 1.32 });
        } else if (prefs.preset === 'lofi') {
            // Subtle warm brushed tick every second pulse
            if (motionTickCount % 2 === 0) {
                playTone(f * 0.5, { type: 'triangle', duration: 0.09, gain: 0.030, attack: 0.006, cutoff: 650 });
            } else {
                playAirWhoosh(450, 900, 0.07, 0.018);
            }
        } else {
            // Kalimba / SFX-only soft wooden marimba droplet pulse
            playTone(f, { type: 'sine', duration: 0.11, gain: 0.028, attack: 0.006, cutoff: 1100 });
        }
    }

    function onScrubTick() {
        if (!canPlaySound()) return;
        playTone(587.33, { type: 'sine', duration: 0.08, gain: 0.055, attack: 0.004, cutoff: 1100 });
    }

    function onComplete() {
        if (!canPlaySound()) return;
        // Warm major-9th resolution chime
        const chord = [261.63, 329.63, 392.00, 493.88, 587.33];
        chord.forEach((f, i) => {
            playTone(f, {
                type: i < 2 ? 'triangle' : 'sine',
                duration: 0.85,
                gain: 0.08,
                attack: 0.015,
                cutoff: 1600,
                delay: i * 0.075,
            });
        });
    }

    function previewTone() {
        if (!canPlaySound()) return;
        playTone(PENTA[4], { type: prefs.preset === 'lofi' ? 'triangle' : 'sine', duration: 0.25, gain: 0.10, cutoff: 1400 });
        playTone(PENTA[6], { type: 'sine', duration: 0.35, gain: 0.095, cutoff: 1600, delay: 0.09 });
    }

    if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
            if (document.hidden && sessionActive) {
                stopPadLoop();
            }
        });
    }

    return {
        PRESETS,
        getPrefs,
        setPrefs,
        unlock,
        startSession,
        stopSession,
        onSceneChange,
        onStepChange,
        onMotionPulse,
        onScrubTick,
        onComplete,
        previewTone,
    };
})();
