/**
 * ============================================================================
 * 1. PROCEDURAL WEB AUDIO ENGINE (Zero External MP3s)
 * Pure Diwali acoustics & Zero-Pollution celebration logic built-in.
 * Upgraded Chakri rhythmic fizzy spin, Rocket aerodynamic whoosh,
 * Rapid-fire Garland Lads (100 to 10,000 Wala), and Multi-Shot mortar thumps.
 * ============================================================================
 */
class DiwaliSoundEngine {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.noiseBuffer = null;
        this.lastSound = Object.create(null);
    }

    // Coalesce near-simultaneous audio nodes of the same kind.
    canPlay(kind, interval) {
        if (this.muted || !this.ctx) return false;
        const now = this.ctx.currentTime;
        if (now - (this.lastSound[kind] ?? -Infinity) < interval) return false;
        this.lastSound[kind] = now;
        return true;
    }

    init() {
        if (this.ctx) {
            if (!this.muted && ['suspended', 'interrupted'].includes(this.ctx.state)) {
                this.ctx.resume().catch(syncSoundButton);
            }
            return;
        }
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        try {
            this.ctx = new AudioCtx({latencyHint: 'interactive'});
        } catch {
            return; // Retry on the next gesture if audio is unavailable at load.
        }

        // Create 2-second white noise buffer for fire, fuses, and explosions
        const sampleRate = this.ctx.sampleRate;
        this.noiseBuffer = this.ctx.createBuffer(1, sampleRate * 2, sampleRate);
        const output = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < sampleRate * 2; i++) {
            output[i] = Math.random() * 2 - 1;
        }

        // Master bus: compressor (so dense lads never clip) + street-echo convolver
        this.comp = this.ctx.createDynamicsCompressor();
        this.comp.threshold.value = -12;
        this.comp.knee.value = 8;
        this.comp.ratio.value = 12;
        this.comp.attack.value = 0.001;
        this.comp.release.value = 0.12;

        // Master Limiter Ceiling to guarantee zero digital clipping or browser mute
        this.masterLimiter = this.ctx.createGain();
        this.masterLimiter.gain.value = 0.88;
        this.comp.connect(this.masterLimiter);
        this.masterLimiter.connect(this.ctx.destination);

        this.bus = this.ctx.createGain();
        this.bus.gain.value = 1;
        this.bus.connect(this.comp);

        const irLen = Math.floor(sampleRate * 1.5);
        const ir = this.ctx.createBuffer(2, irLen, sampleRate);
        for (let ch = 0; ch < 2; ch++) {
            const d = ir.getChannelData(ch);
            for (let i = 0; i < irLen; i++) {
                d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 3.4);
            }
        }
        this.verb = this.ctx.createConvolver();
        this.verb.buffer = ir;
        this.verb.connect(this.comp);
        this.trainSources = new Set();
        const onStateChange = () => {
            syncSoundButton();
            if (this.ctx.state === 'running' && !document.hidden) this.playFuseHiss(.65, .065);
        };
        this.ctx.addEventListener('statechange', onStateChange);
        onStateChange();
    }

    // Route a node to the master bus with an optional echo send
    route(node, wet = 0.15) {
        node.connect(this.bus);
        if (wet > 0) {
            const send = this.ctx.createGain();
            send.gain.value = wet;
            node.connect(send);
            send.connect(this.verb);
        }
    }

    noiseAt(t, dur) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        src.start(t, Math.random() * Math.max(0, 2 - dur - 0.05), dur);
        return src;
    }

    // Burning-fuse sizzle (rocket, sutli, lads, batteries)
    playFuseHiss(duration = 0.9, vol = 0.05) {
        if (this.muted || !this.ctx) return;
        const now = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        src.loop = true;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 5200;
        bp.Q.value = 0.6;
        const g = this.ctx.createGain();
        const n = Math.max(8, Math.floor(duration * 45));
        const curve = new Float32Array(n);
        for (let i = 0; i < n; i++) curve[i] = vol * (0.35 + Math.random() * 0.9);
        curve[n - 1] = 0;
        g.gain.setValueCurveAtTime(curve, now, duration);
        src.connect(bp);
        bp.connect(g);
        this.route(g, 0.05);
        src.start(now);
        src.stop(now + duration + 0.02);
    }

    stopTrains() {
        if (!this.trainSources) return;
        this.trainSources.forEach(s => { try { s.stop(); } catch (e) {} });
        this.trainSources.clear();
    }

    /**
     * Cracker-lad train, built from individual paper-cracker "taks".
     *  - every cracker is a dry click + tiny paper-snap ring (no motor-like hum)
     *  - timing is irregular around the 0.05 s beat: pairs, hiccups, random placement
     *  - occasional bigger cracker with a short thump
     *  kind 'thread' -> one cracker per beat (clear tak-tak-tak)
     *  kind 'roll'   -> several crackers per beat, scattered -> crackling roar
     */
    playCrackerTrain(popCount, duration, weight = 0.4, kind = 'thread', perBeat = 1) {
        if (this.muted || !this.ctx) return;
        const sr = this.ctx.sampleRate;
        const len = Math.floor((duration + 0.6) * sr);
        const buf = this.ctx.createBuffer(1, len, sr);
        const d = buf.getChannelData(0);

        const addPop = (s0, amp, w) => {
            const L = Math.floor(sr * (0.016 + w * 0.024));
            const decC = Math.exp(-1 / ((0.0009 + Math.random() * 0.0006) * sr));
            const decB = Math.exp(-1 / ((0.004 + w * 0.009) * sr));
            const a = 0.12 + (1 - w) * 0.28;
            let ec = 1, eb = 1, lp = 0;
            const end = Math.min(L, len - s0);
            for (let j = 0; j < end; j++) {
                const n = Math.random() * 2 - 1;
                lp += (n - lp) * a;
                // Sharp cardboard snap (high transient) + crisp explosive body without synthetic sine drums
                const v = n * ec * 1.05 + lp * eb * (1.6 + w * 2.0);
                d[s0 + j] += v * amp;
                ec *= decC; eb *= decB;
            }
        };

        // Realistic ladi firing timeline: individual crackers with organic spacing and micro-delays
        let t0 = 0.02;
        while (t0 < duration) {
            const s0 = Math.floor(t0 * sr);
            const amp = kind === 'thread' ? (0.65 + Math.random() * 0.35) : (0.42 + Math.random() * 0.58);
            addPop(s0, amp, weight * (0.85 + Math.random() * 0.3));

            // Thread ladi: 0.045s - 0.085s delay between individual crackers with occasional pairs (0.02s)
            // Roll ladi: clustered bursts with subtle turns
            let delay;
            if (kind === 'thread') {
                const isPair = Math.random() < 0.24;
                delay = isPair ? 0.022 : (0.062 + (Math.random() - 0.5) * 0.024);
            } else {
                const isCluster = Math.random() < 0.72;
                delay = isCluster ? (0.034 + Math.random() * 0.018) : (0.075 + Math.random() * 0.03);
            }
            t0 += delay;
        }

        // Street acoustic reflections & crisp limiter
        const ed = Math.floor(0.068 * sr);
        for (let i = ed; i < len; i++) d[i] += d[i - ed] * 0.16;
        for (let i = 0; i < len; i++) d[i] = Math.tanh(d[i] * 0.88);

        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const g = this.ctx.createGain();
        g.gain.value = kind === 'roll' ? 0.82 : 0.76;
        src.connect(g);
        this.route(g, 0.08);
        this.trainSources.add(src);
        src.onended = () => this.trainSources.delete(src);
        src.start(this.ctx.currentTime);
    }

    // Lad finale: the heavy head cracker at the very end of the string
    playLadFinale(tier = 1) {
        this.playSutliBomb(0.75 + tier * 0.22);
        this.playChitChitCluster(8 + tier * 4, 0.5);
    }

    // Real sutli bomb: sharp paper-tearing CRACK + chest thump + street echo
    playSutliBomb(size = 1) {
        if (this.muted || !this.ctx) return;
        const t = this.ctx.currentTime;

        // 1. Instant sharp crack
        const crack = this.noiseAt(t, 0.12);
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 1100;
        const cg = this.ctx.createGain();
        cg.gain.setValueAtTime(1.0 * size, t);
        cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
        crack.connect(hp); hp.connect(cg);
        this.route(cg, 0.3);

        // 2. Body of the blast (tight, drops fast)
        const body = this.noiseAt(t, 0.45);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(2800, t);
        lp.frequency.exponentialRampToValueAtTime(180, t + 0.3);
        const bg = this.ctx.createGain();
        bg.gain.setValueAtTime(0.75 * size, t);
        bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
        body.connect(lp); lp.connect(bg);
        this.route(bg, 0.35);

        // 3. Concussive flash-powder shock front (broadband pressure impulse, zero synth sine drum)
        const impulse = this.noiseAt(t, 0.22);
        const ibp = this.ctx.createBiquadFilter();
        ibp.type = 'bandpass';
        ibp.frequency.setValueAtTime(240, t);
        ibp.frequency.exponentialRampToValueAtTime(80, t + 0.18);
        ibp.Q.value = 2.2;
        const ig = this.ctx.createGain();
        ig.gain.setValueAtTime(0.85 * size, t);
        ig.gain.exponentialRampToValueAtTime(0.0001, t + 0.20);
        impulse.connect(ibp); ibp.connect(ig);
        this.route(ig, 0.25);

        // 4. Wall slap-back echo
        const slap = this.noiseAt(t + 0.11, 0.2);
        const sl = this.ctx.createBiquadFilter();
        sl.type = 'lowpass';
        sl.frequency.value = 1400;
        const sg = this.ctx.createGain();
        sg.gain.setValueAtTime(0.0001, t);
        sg.gain.setValueAtTime(0.32 * size, t + 0.11);
        sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
        slap.connect(sl); sl.connect(sg);
        this.route(sg, 0.3);

        // 5. Torn paper bits landing
        for (let i = 0; i < 6; i++) {
            const tt = t + 0.1 + Math.random() * 0.3;
            const bit = this.noiseAt(tt, 0.03);
            const bf = this.ctx.createBiquadFilter();
            bf.type = 'bandpass';
            bf.frequency.value = 3000 + Math.random() * 3000;
            bf.Q.value = 3;
            const bgn = this.ctx.createGain();
            bgn.gain.setValueAtTime(0.06, tt);
            bgn.gain.exponentialRampToValueAtTime(0.0001, tt + 0.03);
            bit.connect(bf); bf.connect(bgn);
            this.route(bgn, 0.05);
        }
    }

    // Aerial shell break: soft-edged crack, deep chest "dhoom", rolling echo off the buildings
    playBurstBoom(size = 1) {
        if (!this.canPlay('playBurstBoom', .045)) return;
        const t = this.ctx.currentTime + 0.14; // sound lags the flash, like real distance

        // Soft saturation so the low end hits without harshness
        const shaper = this.ctx.createWaveShaper();
        const curve = new Float32Array(256);
        for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 2.2); }
        shaper.curve = curve;

        // 1. Crack (band-limited, not hissy)
        const crack = this.noiseAt(t, 0.12);
        const cb = this.ctx.createBiquadFilter();
        cb.type = 'bandpass'; cb.frequency.value = 1300; cb.Q.value = 0.55;
        const cl = this.ctx.createBiquadFilter();
        cl.type = 'lowpass'; cl.frequency.value = 5000;
        const cg = this.ctx.createGain();
        cg.gain.setValueAtTime(0.0001, t);
        cg.gain.linearRampToValueAtTime(0.7 * size, t + 0.004);
        cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
        crack.connect(cb); cb.connect(cl); cl.connect(cg);
        this.route(cg, 0.4);

        // 2. Body: low rolling thunder of the shell
        const body = this.noiseAt(t, 1.2);
        const bl = this.ctx.createBiquadFilter();
        bl.type = 'lowpass';
        bl.frequency.setValueAtTime(1400, t);
        bl.frequency.exponentialRampToValueAtTime(90, t + 1.0);
        const bg = this.ctx.createGain();
        bg.gain.setValueAtTime(0.0001, t);
        bg.gain.linearRampToValueAtTime(0.6 * size, t + 0.012);
        bg.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
        body.connect(bl); bl.connect(bg);
        this.route(bg, 0.55);

        // 3. Concussive aerial pressure blast (broadband atmospheric detonation shockwave, zero synth sine drum)
        const boomImpulse = this.noiseAt(t, 0.42);
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(195, t);
        bp.frequency.exponentialRampToValueAtTime(75, t + 0.32);
        bp.Q.value = 2.4;
        const bog = this.ctx.createGain();
        bog.gain.setValueAtTime(0.0001, t);
        bog.gain.linearRampToValueAtTime(0.95 * size, t + 0.006);
        bog.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
        boomImpulse.connect(bp); bp.connect(bog);
        this.route(bog, 0.28);
    }

    // Sharp metallic spark pop
    playSparkPop(freq = 2800, vol = 0.04) {
        if (!this.canPlay('playSparkPop', .018)) return;
        const now = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(freq + Math.random() * 1400, now);
        filter.Q.setValueAtTime(6, now);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

        src.connect(filter);
        filter.connect(gain);
        this.route(gain, 0.05);

        src.start(now, Math.random() * 1.5, 0.05);
    }

    // Soft warm ignition chime for Diya
    playDiyaLit() {
        if (this.muted || !this.ctx) return;
        const now = this.ctx.currentTime;
        const freqs = [528, 660, 792, 1056];
        freqs.forEach((f, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, now + idx * 0.05);
            gain.gain.setValueAtTime(0.06, now + idx * 0.05);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.05 + 0.9);
            osc.connect(gain);
            this.route(gain, 0.05);
            osc.start(now + idx * 0.05);
            osc.stop(now + idx * 0.05 + 0.95);
        });
    }

    // Anaar Fountain Roar
    playAnaarRoar(duration = 3.6) {
        if (this.muted || !this.ctx) return;
        const now = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        src.loop = true;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1100, now);
        filter.frequency.linearRampToValueAtTime(2200, now + duration * 0.5);
        filter.frequency.linearRampToValueAtTime(800, now + duration);
        filter.Q.setValueAtTime(1.4, now);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.22, now + 0.3);
        gain.gain.setValueAtTime(0.22, now + duration - 0.5);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        src.connect(filter);
        filter.connect(gain);
        this.route(gain, 0.05);

        src.start(now);
        src.stop(now + duration);
    }

    // Upgraded Chakri Sound: Rhythmic rapid fizzy-whoosh pulsing (like real spinning gunpowder coil)
    playChakriSpin(duration = 3.6) {
        if (this.muted || !this.ctx) return;
        const now = this.ctx.currentTime;

        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        src.loop = true;

        // Bandpass filter sweeping up as spin accelerates
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(900, now);
        filter.frequency.exponentialRampToValueAtTime(2400, now + duration * 0.6);
        filter.frequency.exponentialRampToValueAtTime(1100, now + duration);
        filter.Q.setValueAtTime(3.2, now);

        // LFO to modulate volume at spinning rotation speed (whir-whir-whir)
        const lfo = this.ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(8, now);
        lfo.frequency.linearRampToValueAtTime(22, now + duration * 0.7);
        lfo.frequency.linearRampToValueAtTime(10, now + duration);

        const lfoDepth = this.ctx.createGain();
        lfoDepth.gain.setValueAtTime(0.06, now);

        const masterGain = this.ctx.createGain();
        masterGain.gain.setValueAtTime(0.09, now);
        masterGain.gain.linearRampToValueAtTime(0.15, now + 0.3);
        masterGain.gain.setValueAtTime(0.14, now + duration - 0.5);
        masterGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        lfo.connect(lfoDepth);
        lfoDepth.connect(masterGain.gain);

        src.connect(filter);
        filter.connect(masterGain);
        this.route(masterGain, 0.08);

        src.start(now);
        lfo.start(now);
        src.stop(now + duration);
        lfo.stop(now + duration);
    }

    // Real Diwali rocket: ignition "pfffft", then a rough, crackling motor burn that
    // thins out with distance as the rocket climbs; length matches the real flight time.
    playRocketLaunch(duration = 1.6) {
        if (this.muted || !this.ctx) return;
        const t = this.ctx.currentTime;
        const D = Math.max(0.7, duration);
        const burn = D * 0.94;

        // 1. Ignition puff
        const puff = this.noiseAt(t, 0.2);
        const pf = this.ctx.createBiquadFilter();
        pf.type = 'bandpass';
        pf.frequency.value = 2200;
        pf.Q.value = 0.8;
        const pg = this.ctx.createGain();
        pg.gain.setValueAtTime(0.0001, t);
        pg.gain.linearRampToValueAtTime(0.32, t + 0.02);
        pg.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        puff.connect(pf); pf.connect(pg);
        this.route(pg, 0.1);

        // 2. Motor burn: rough hiss that rises slightly in pitch and fades with distance
        const motor = this.ctx.createBufferSource();
        motor.buffer = this.noiseBuffer;
        motor.loop = true;
        const mf = this.ctx.createBiquadFilter();
        mf.type = 'bandpass';
        mf.frequency.setValueAtTime(1500, t);
        mf.frequency.exponentialRampToValueAtTime(2700, t + burn);
        mf.Q.value = 0.7;

        const rattle = this.ctx.createGain();
        rattle.gain.value = 0.68;
        const lfo = this.ctx.createOscillator();
        lfo.type = 'sawtooth';
        lfo.frequency.setValueAtTime(36, t);
        lfo.frequency.linearRampToValueAtTime(64, t + burn);
        const lfoDepth = this.ctx.createGain();
        lfoDepth.gain.value = 0.32;
        lfo.connect(lfoDepth);
        lfoDepth.connect(rattle.gain);

        const mg = this.ctx.createGain();
        mg.gain.setValueAtTime(0.0001, t);
        mg.gain.linearRampToValueAtTime(0.34, t + 0.07);
        mg.gain.linearRampToValueAtTime(0.2, t + burn * 0.55);
        mg.gain.linearRampToValueAtTime(0.07, t + burn);
        mg.gain.exponentialRampToValueAtTime(0.0001, t + D);

        motor.connect(mf); mf.connect(rattle); rattle.connect(mg);
        this.route(mg, 0.15);
        motor.start(t); lfo.start(t);
        motor.stop(t + D + 0.05); lfo.stop(t + D + 0.05);

        // 3. Low roar of the propellant
        const roar = this.ctx.createBufferSource();
        roar.buffer = this.noiseBuffer;
        roar.loop = true;
        const rf = this.ctx.createBiquadFilter();
        rf.type = 'lowpass';
        rf.frequency.setValueAtTime(900, t);
        rf.frequency.exponentialRampToValueAtTime(300, t + burn);
        const rg = this.ctx.createGain();
        rg.gain.setValueAtTime(0.0001, t);
        rg.gain.linearRampToValueAtTime(0.26, t + 0.08);
        rg.gain.exponentialRampToValueAtTime(0.03, t + burn);
        rg.gain.exponentialRampToValueAtTime(0.0001, t + D);
        roar.connect(rf); rf.connect(rg);
        this.route(rg, 0.1);
        roar.start(t); roar.stop(t + D + 0.05);

        // 4. Faint thin whistle on the stick
        const w = this.ctx.createOscillator();
        const wg = this.ctx.createGain();
        w.type = 'triangle';
        w.frequency.setValueAtTime(1250, t);
        w.frequency.exponentialRampToValueAtTime(2100, t + burn);
        wg.gain.setValueAtTime(0.0001, t);
        wg.gain.linearRampToValueAtTime(0.011, t + 0.15);
        wg.gain.exponentialRampToValueAtTime(0.0001, t + burn);
        w.connect(wg);
        this.route(wg, 0.05);
        w.start(t); w.stop(t + D);
    }

    // Sizzling "Chit-Chit-Chit" Crackling Star Cluster Sound after Sky Bursts
    playChitChitCluster(count = 16, spreadDuration = 0.9) {
        if (!this.canPlay('playChitChitCluster', .12)) return;
        const now = this.ctx.currentTime;

        for (let i = 0; i < count; i++) {
            const delay = (Math.pow(Math.random(), 1.3)) * spreadDuration;
            const t = now + delay;

            const src = this.ctx.createBufferSource();
            src.buffer = this.noiseBuffer;

            const hp = this.ctx.createBiquadFilter();
            hp.type = 'bandpass';
            hp.frequency.setValueAtTime(2600 + Math.random() * 2400, t);
            hp.Q.setValueAtTime(4.5, t);

            const g = this.ctx.createGain();
            const amp = 0.08 + Math.random() * 0.1;
            g.gain.setValueAtTime(amp, t);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);

            src.connect(hp);
            hp.connect(g);
            this.route(g, 0.1);

            src.start(t, Math.random() * 1.2, 0.035);
        }
    }

    // Deep Mortar Tube Launch Thump (for 12, 30, 60 Multi-Shot Sky Repeaters)
    // Sky shot / mortar launch tube: muffled gas expulsion puff (broadband noise, zero synth sine drum)
    playTubeThump() {
        if (!this.canPlay('playTubeThump', .035)) return;
        const now = this.ctx.currentTime;

        const noise = this.noiseAt(now, 0.11);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(210, now);
        filter.Q.value = 1.3;

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.46, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

        noise.connect(filter);
        filter.connect(gain);
        this.route(gain, 0.04);
    }

    // Authentic "Phat-Phat-Phat" Staccato Garland Lad Cracker Sound (100 / 1K / 5K / 10K Wala)
    playLadCrackerPop(intensity = 0.8) {
        if (this.muted || !this.ctx) return;
        const now = this.ctx.currentTime;

        // 1. Sharp, dry gunpowder paper whip-crack (high-pressure transient)
        const noiseSrc = this.ctx.createBufferSource();
        noiseSrc.buffer = this.noiseBuffer;

        const bandpass = this.ctx.createBiquadFilter();
        bandpass.type = 'bandpass';
        bandpass.frequency.setValueAtTime(1650 + Math.random() * 1900, now);
        bandpass.Q.setValueAtTime(0.85, now);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.55 * intensity, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

        noiseSrc.connect(bandpass);
        bandpass.connect(gain);
        this.route(gain, 0.05);

        noiseSrc.start(now, Math.random() * 1.4, 0.06);

        // 2. Crisp cardboard body resonance & street-echo slap (zero synth sine drum)
        const bodyNoise = this.noiseAt(now, 0.06);
        const bodyFilter = this.ctx.createBiquadFilter();
        bodyFilter.type = 'bandpass';
        bodyFilter.frequency.setValueAtTime(320, now);
        bodyFilter.Q.setValueAtTime(1.8, now);

        const punchGain = this.ctx.createGain();
        punchGain.gain.setValueAtTime(0.48 * intensity, now);
        punchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);

        bodyNoise.connect(bodyFilter);
        bodyFilter.connect(punchGain);
        this.route(punchGain, 0.04);
    }

    // Heavy Sutli Bomb / Sky Burst Explosion
    // High-caliber fireworks shell aerial detonation:
    // 1. Instant razor-sharp shell break snap (flash powder tearing cardboard casing)
    // 2. Concussive pressure shockwave (broadband acoustic thump, NOT an 808 sine drum)
    // 3. Rolling atmospheric sky rumble & multi-tap courtyard echo
    playExplosion(intensity = 1.0) {
        if (this.muted || !this.ctx) return;
        const now = this.ctx.currentTime;
        const s = Math.max(0.5, Math.min(2.2, intensity));

        // 1. Supersonic shell casing break snap (high-pass noise: 0 - 25ms)
        const crack = this.noiseAt(now, 0.05);
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(1700, now);
        hp.frequency.exponentialRampToValueAtTime(600, now + 0.03);
        const cg = this.ctx.createGain();
        cg.gain.setValueAtTime(0.85 * s, now);
        cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
        crack.connect(hp); hp.connect(cg);
        this.route(cg, 0.02);

        // 2. Concussive shockwave boom (bandpass filtered noise, 200Hz down to 80Hz)
        const boom = this.noiseAt(now, 0.36 * s);
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(200, now);
        bp.frequency.exponentialRampToValueAtTime(80, now + 0.26 * s);
        bp.Q.value = 2.0;
        const bg = this.ctx.createGain();
        bg.gain.setValueAtTime(0.92 * s, now);
        bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.32 * s);
        boom.connect(bp); bp.connect(bg);
        this.route(bg, 0.10);

        // 3. Atmospheric rolling rumble and distant courtyard reverberation
        const rumble = this.noiseAt(now, 1.2 * s);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(850, now);
        lp.frequency.exponentialRampToValueAtTime(100, now + 1.0 * s);
        const rg = this.ctx.createGain();
        rg.gain.setValueAtTime(0.52 * s, now);
        rg.gain.exponentialRampToValueAtTime(0.0001, now + 1.1 * s);
        rumble.connect(lp); lp.connect(rg);
        this.route(rg, 0.18);
    }
}

const audio = new DiwaliSoundEngine();
