/**
 * ============================================================================
 * 4. TRADITIONAL DIWALI ITEMS (Diya, Chakri, Anaar, Sutli, Rocket,
 *    100/1000/5000/10000 Wala Lads, and 12/30/60 Multi-Shot Sky Cakes)
 * ============================================================================
 */
// Lads: 100 & 1000 are straight hanging threads, 5000 & 10000 are big coiled rolls
const WALA_SPECS = {
    wala100:   { kind: 'thread', len: 58,  pairs: 12, cw: 9,   ch: 3.6, per: 1,  pops: 100,  frames: 300, weight: 0.30, tier: 1 },
    wala1000:  { kind: 'thread', len: 150, pairs: 46, cw: 6,   ch: 2.4, per: 5,  pops: 1000, frames: 600, weight: 0.20, tier: 2 },
    wala5000:  { kind: 'roll',   r: 34, turns: 4,   cw: 6,   per: 9,  pops: 2160, frames: 720, weight: 0.50, tier: 3 },
    wala10000: { kind: 'roll',   r: 44, turns: 5.5, cw: 7.5, per: 13, pops: 3640, frames: 840, weight: 0.75, tier: 4 }
};

class DiwaliItem {
    constructor(type, x, y, free = false) {
        this.type = type;
        this.x = x;
        this.y = free ? y : Math.max(floorY + 20, Math.min(height - 112, y));
        this.threadLen = WALA_SPECS[type] && WALA_SPECS[type].kind === 'thread'
            ? Math.max(40, Math.min(WALA_SPECS[type].len, this.y - 76)) : 0;
        this.popAcc = 0;
        this.muzzleGlow = 0;
        this.finishTimer = 50;
        this.shotTotal = 0;
        this.typeOffset = 0;
        this.state = 'unlit'; // 'unlit' -> 'fuse' -> 'active' -> 'done'
        this.fuseProgress = 0;
        this.fuseSpeed = type === 'diya' ? 0.09 : 0.018;
        this.activeTimer = 0;
        this.maxTimer = 1;
        this.spinAngle = 0;
        this.flameFlicker = Math.random() * 100;

        // Colour Fountain randomized multi-stage color identity
        if (type === 'colour_fountain') {
            const FOUNTAIN_PALETTES = [
                ['#FF9933', '#10B981', '#C084FC'], // Saffron -> Emerald -> Violet
                ['#EC4899', '#06B6D4', '#FACC15'], // Hot Pink -> Peacock Cyan -> Gold
                ['#8B5CF6', '#F97316', '#38BDF8'], // Electric Purple -> Tangerine -> Sky Blue
                ['#EF4444', '#10B981', '#F59E0B'], // Crimson -> Jade -> Amber
                ['#06B6D4', '#A855F7', '#FFFBEB'], // Cyan -> Neon Purple -> Diamond White
                ['#F43F5E', '#84CC16', '#E11D48']  // Ruby -> Lime Green -> Sizzling Rose
            ];
            this.fountainColors = FOUNTAIN_PALETTES[Math.floor(Math.random() * FOUNTAIN_PALETTES.length)];
        }

        // Rocket & Multi-Shot properties
        this.tiltAngle = (Math.random() - 0.5) * 0.28; // Natural launch slant
        this.shotsRemaining = 0;
        this.shotCooldown = 0;
        this.shotInterval = 18;
    }

    isWala() {
        return this.type.startsWith('wala');
    }

    isMultiShot() {
        return this.type.startsWith('shot');
    }

    // Returns world coordinates of the current fuse tip
    getFuseTip() {
        const p = this.fuseProgress;
        switch (this.type) {
            case 'diya':
                return { x: this.x + 18, y: this.y - 8 };
            case 'chakri': {
                const angle = -0.6 + p * 0.6;
                const dist = 34 * (1 - p) + 18 * p;
                return {
                    x: this.x + Math.cos(angle) * dist,
                    y: this.y + Math.sin(angle) * (dist * 0.55)
                };
            }
            case 'anaar':
                return {
                    x: this.x + Math.sin((1 - p) * 3) * 5,
                    y: this.y - 42 - (1 - p) * 16
                };
            case 'colour_fountain':
                return {
                    x: this.x + Math.sin((1 - p) * 3) * 5,
                    y: this.y - 48 - (1 - p) * 16
                };
            case 'surya_chakra': {
                const angle = -0.8 + p * 0.8;
                const dist = 40 * (1 - p) + 20 * p;
                return {
                    x: this.x + Math.cos(angle) * dist,
                    y: this.y + Math.sin(angle) * (dist * 0.55)
                };
            }
            case 'butterfly':
                return {
                    x: this.x,
                    y: this.y - 18 - (1 - p) * 14
                };
            case 'lotus':
            case 'helix':
            case 'meteor':
            case 'fan':
            case 'candle':
                return displayFuse(this);
            case 'wheel':
                return {x:this.x + 10*(1-p), y:this.y - 32 - 13*(1-p)};
            case 'sky_mine':
                return {
                    x: this.x + 12 * (1 - p),
                    y: this.y - 28 - (1 - p) * 12
                };
            case 'sutli':
                return {
                    x: this.x + (1 - p) * 14,
                    y: this.y - 24 - (1 - p) * 18
                };
            case 'rocket':
                return {
                    x: this.x - 10 * (1 - p),
                    y: this.y + 8 + (1 - p) * 14
                };
            case 'wala100':
            case 'wala1000':
                // thread is lit at its bottom end and burns upward
                return { x: this.x + (1 - p) * 9, y: this.y + 4 + (1 - p) * 14 };
            case 'wala5000':
            case 'wala10000': {
                const R = WALA_SPECS[this.type].r;
                return { x: this.x + R + (1 - p) * 16, y: this.y + (1 - p) * 4 };
            }
            case 'shot12':
            case 'shot30':
            case 'shot60': {
                const halfW = this.type === 'shot12' ? 20 : (this.type === 'shot30' ? 28 : 36);
                return {
                    x: this.x - halfW - (1 - p) * 12,
                    y: this.y - 22 - (1 - p) * 10
                };
            }
        }
        return { x: this.x, y: this.y };
    }

    igniteFuse() {
        if (this.state !== 'unlit') return;
        audio.init();
        this.state = 'fuse';
        if (!userHasIgnitedFirstCracker) {
            userHasIgnitedFirstCracker = true;
            if (tutorialPill) {
                setTimeout(() => { if (tutorialPill) tutorialPill.style.opacity = '0'; }, 600);
            }
        }
        layoutDirty = true;
        if (this.type !== 'diya') {
            audio.playFuseHiss(1 / this.fuseSpeed / 60, 0.05);
        }

        // Initial ignition spark burst
        const tip = this.getFuseTip();
        for (let i = 0; i < 12; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 1 + Math.random() * 4;
            emitSpark(tip.x, tip.y, Math.cos(ang) * spd, Math.sin(ang) * spd, '#FFD700', 2, 0.05);
        }
    }

    triggerMainAction() {
        this.state = 'active';
        if (launchers[this.type]) {
            if (this.type === 'wheel') audio.playChakriSpin(3.8);
            return;
        }

        if (this.type === 'diya') {
            audio.playDiyaLit();
            campus.light(this.campusId);
        } else if (this.type === 'chakri') {
            this.activeTimer = 215;
            audio.playChakriSpin(3.6);
        } else if (this.type === 'surya_chakra') {
            this.activeTimer = 320;
            audio.playChakriSpin(5.0);
        } else if (this.type === 'colour_fountain') {
            this.activeTimer = 290;
            audio.playAnaarRoar(4.8);
        } else if (this.type === 'butterfly') {
            this.activeTimer = 110;
            this.flightVy = -4.2;
            this.flightVx = 0;
            audio.playChakriSpin(1.8);
        } else if (this.type === 'sky_mine') {
            audio.playSutliBomb(1.4);
            audio.playTubeThump();
            screenFlashColor = '255, 200, 80';
            screenFlash = 0.9;
            this.triggerScreenShake();
            shockwaves.push(new Shockwave(this.x, this.y - 12, 300, '#FFD700'));
            shockwaves.push(new Shockwave(this.x, this.y - 12, 180, '#FF4500'));
            for (let i = 0; i < 38; i++) {
                const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.6;
                const spd = 7 + Math.random() * 14;
                const col = DIWALI_COLORS[Math.floor(Math.random() * DIWALI_COLORS.length)];
                emitSpark(this.x, this.y - 20, Math.cos(ang) * spd, Math.sin(ang) * spd, col, 2.5 + Math.random() * 1.5, 0.012 + Math.random() * 0.008, 0.22, 0.98, { tail: true, crackle: Math.random() < 0.6 });
            }
            this.state = 'done';
        } else if (this.type === 'anaar') {
            this.activeTimer = 220;
            audio.playAnaarRoar(3.6);
        } else if (this.type === 'sutli') {
            audio.playSutliBomb(1.25);
            screenFlashColor = '255, 190, 80';
            screenFlash = 0.85;
            this.triggerScreenShake();
            for (let i = 0; i < 16; i++) {
                const ang = -Math.PI * (0.1 + Math.random() * 0.8);
                const spd = 3 + Math.random() * 9;
                emitSpark(this.x, this.y - 10, Math.cos(ang) * spd, Math.sin(ang) * spd, i % 3 ? '#15803D' : '#DC2626', 2.6, 0.02, 0.26, 0.95, { isPaper: true });
            }

            shockwaves.push(new Shockwave(this.x, this.y - 10, 260, '#FFD700'));
            shockwaves.push(new Shockwave(this.x, this.y - 10, 170, '#FF4500'));

            for (let i = 0; i < 140; i++) {
                const ang = Math.random() * Math.PI * 2;
                const spd = 2 + Math.random() * 16;
                const col = DIWALI_COLORS[Math.floor(Math.random() * DIWALI_COLORS.length)];
                emitSpark(
                    this.x,
                    this.y - 10,
                    Math.cos(ang) * spd,
                    Math.sin(ang) * spd - 2,
                    col,
                    1.8 + Math.random() * 2.5,
                    0.014 + Math.random() * 0.02,
                    0.18
                );
            }
            this.state = 'done';
        } else if (this.type === 'rocket') {
            // Launch an AerialShell with realistic varied angle, speed, and burst altitude
            const speed = 12.0 + Math.random() * 3.5;
            const launchVx = Math.sin(this.tiltAngle) * speed + (Math.random() - 0.5) * 2.0;
            const launchVy = -Math.cos(this.tiltAngle) * speed;
            const targetY = height * (0.10 + Math.random() * 0.24);
            const flightDuration = estimateFlightSeconds(this.y - 20, launchVy, targetY);

            audio.playRocketLaunch(flightDuration);
            aerialShells.push(new AerialShell(this.x, this.y - 20, launchVx, launchVy, targetY, 1.15));
            this.state = 'done';
        } else if (this.isWala()) {
            const spec = WALA_SPECS[this.type];
            this.maxTimer = spec.frames;
            this.activeTimer = spec.frames;
            this.popAcc = 0;
            audio.playCrackerTrain(spec.pops, spec.frames / 60, spec.weight, spec.kind, spec.per);
        } else if (this.isMultiShot()) {
            // Sky Shot Repeaters: 12, 30, 60 Shots
            const counts = { shot12: 12, shot30: 30, shot60: 60 };
            const intervals = { shot12: 26, shot30: 15, shot60: 14 };
            this.shotTotal = counts[this.type] || 12;
            this.shotsRemaining = this.shotTotal;
            this.shotInterval = intervals[this.type] || 18;
            this.shotCooldown = 2;
            this.finishTimer = 50;
            this.typeOffset = Math.floor(Math.random() * SKY_BURST_TYPES.length);
        }
    }

    fireShotVolley() {
        const idx = this.shotTotal - this.shotsRemaining;
        const boxW = this.type === 'shot12' ? 30 : (this.type === 'shot30' ? 44 : 58);
        const finale = this.type === 'shot60' && this.shotsRemaining <= 6;
        let salvo = this.type === 'shot60' ? (finale ? this.shotsRemaining : 3) : 1;
        salvo = Math.min(salvo, this.shotsRemaining);

        audio.playTubeThump();
        for (let k = 0; k < salvo; k++) {
            const frac = salvo > 1 ? k / (salvo - 1) : 0.5;
            let vx;
            let tubeFrac;
            if (this.type === 'shot12') {
                vx = ((idx % 3) - 1) * 1.1 + (Math.random() - 0.5) * 0.6;   // tight vertical volleys
                tubeFrac = (idx * 0.618) % 1;
            } else if (this.type === 'shot30') {
                const ph = (idx % 10) / 9;
                const dir = Math.floor(idx / 10) % 2 === 0 ? ph : 1 - ph;    // left-right-left fan sweeps
                vx = (dir - 0.5) * 7;
                tubeFrac = dir;
            } else {
                vx = (frac - 0.5) * (finale ? 9.5 : 6.5) + (Math.random() - 0.5) * 0.8; // salvos of three, finale of six
                tubeFrac = frac;
            }
            const tubeX = this.x + (tubeFrac - 0.5) * boxW;
            const tubeY = this.y - 24;

            for (let i = 0; i < 8; i++) {
                const ang = -Math.PI / 2 + (Math.random() - 0.5) * 0.6;
                const spd = 2 + Math.random() * 5;
                emitSpark(tubeX, tubeY, Math.cos(ang) * spd, Math.sin(ang) * spd, '#FFD700', 1.8, 0.06, 0.1);
            }

            const launchVy = -(11.5 + Math.random() * 3.5) - (finale ? 1 : 0);
            const targetY = height * (0.08 + Math.random() * 0.28);
            const size = finale ? 1.1 : (this.type === 'shot12' ? 1.0 : (this.type === 'shot30' ? 0.9 : 0.8));
            let burst = SKY_BURST_TYPES[(this.typeOffset + idx + k) % SKY_BURST_TYPES.length];
            const shotNum = idx + k;
            const isGreetingShot = (shotNum === this.shotTotal - 1) ||
                                  (this.type === 'shot12' && (shotNum === 3 || shotNum === 7)) ||
                                  (this.type === 'shot30' && (shotNum % 8 === 7)) ||
                                  (this.type === 'shot60' && (shotNum % 10 === 9));
            if (isGreetingShot) burst = 'greeting';
            aerialShells.push(new AerialShell(tubeX, tubeY, vx, launchVy, targetY, size, burst));
        }
        this.shotsRemaining -= salvo;
        this.muzzleGlow = 1;
        screenFlashColor = '255, 195, 70';
        screenFlash = Math.min(0.4, screenFlash + 0.07);
    }

    triggerScreenShake() {
        document.body.classList.remove('shake');
        void document.body.offsetWidth;
        document.body.classList.add('shake');
    }

    update() {
        this.flameFlicker += 0.18;
        if (this.muzzleGlow > 0) this.muzzleGlow *= 0.86;

        // 1. Burning thread fuse state
        if (this.state === 'fuse') {
            this.fuseProgress += this.fuseSpeed;
            const tip = this.getFuseTip();

            for (let i = 0; i < 3; i++) {
                const ang = Math.random() * Math.PI * 2;
                const spd = 0.8 + Math.random() * 3.2;
                emitSpark(
                    tip.x,
                    tip.y,
                    Math.cos(ang) * spd,
                    Math.sin(ang) * spd - 0.8,
                    Math.random() > 0.35 ? '#FFD700' : '#FF5E00',
                    1.6,
                    0.06,
                    0.1
                );
            }
            if (Math.random() < 0.45) audio.playSparkPop(3400, 0.03);

            if (this.fuseProgress >= 1) {
                this.fuseProgress = 1;
                this.triggerMainAction();
            }
        }

        // 2. Active state per cracker type
        if (this.state === 'active') {
            if (launchers[this.type]) return fireLauncher(this);
            if (this.type === 'diya') {
                if (Math.random() < 0.08) {
                    emitSpark(
                        this.x + 18 + (Math.random() - 0.5) * 3,
                        this.y - 18,
                        (Math.random() - 0.5) * 0.4,
                        -0.8 - Math.random() * 0.8,
                        '#FFD700',
                        1.5,
                        0.03,
                        -0.02
                    );
                }
            } else if (this.type === 'chakri') {
                this.activeTimer--;
                this.spinAngle += 0.48;
                this.x += Math.cos(this.spinAngle * 0.17) * 1.4;
                this.y += Math.sin(this.spinAngle * 0.13) * 0.6;
                this.x = Math.max(24, Math.min(width - 24, this.x));
                this.y = Math.max(floorY + 10, Math.min(height - 108, this.y));

                for (let i = 0; i < 7; i++) {
                    const tangAngle = this.spinAngle + (i * Math.PI * 0.5) + (Math.random() - 0.5) * 0.3;
                    const spd = 4 + Math.random() * 7;
                    const col = i % 2 === 0 ? '#FFD700' : '#FF6B00';
                    emitSpark(
                        this.x + Math.cos(tangAngle) * 14,
                        this.y + Math.sin(tangAngle) * 8,
                        Math.cos(tangAngle) * spd,
                        Math.sin(tangAngle) * spd * 0.65,
                        col,
                        2.1,
                        0.032,
                        0.05
                    );
                }
                if (Math.random() < 0.35) audio.playSparkPop(2600, 0.025);
                if (this.activeTimer <= 0) this.state = 'done';

            } else if (this.type === 'surya_chakra') {
                this.activeTimer--;
                const speed = this.activeTimer > 100 ? 0.65 : 0.45;
                this.spinAngle += speed;
                this.x += Math.cos(this.spinAngle * 0.15) * 1.8;
                this.y += Math.sin(this.spinAngle * 0.11) * 0.7;
                this.x = Math.max(28, Math.min(width - 28, this.x));
                this.y = Math.max(floorY + 12, Math.min(height - 108, this.y));

                for (let i = 0; i < 11; i++) {
                    const tangAngle = this.spinAngle + (i * Math.PI * 0.33) + (Math.random() - 0.5) * 0.25;
                    const spd = 6 + Math.random() * 11;
                    const col = i % 3 === 0 ? '#FEF08A' : (i % 3 === 1 ? '#F59E0B' : '#EF4444');
                    emitSpark(
                        this.x + Math.cos(tangAngle) * 22,
                        this.y + Math.sin(tangAngle) * 11,
                        Math.cos(tangAngle) * spd,
                        Math.sin(tangAngle) * spd * 0.65,
                        col,
                        2.4,
                        0.028,
                        0.04,
                        0.98,
                        { crackle: Math.random() < 0.15 }
                    );
                }
                if (Math.random() < 0.45) audio.playSparkPop(3200, 0.03);
                if (this.activeTimer <= 0) this.state = 'done';

            } else if (this.type === 'butterfly') {
                this.activeTimer--;
                this.spinAngle += 0.55;
                this.flightVx = Math.sin(this.activeTimer * 0.18) * 3.5;
                this.flightVy = (this.flightVy || -4.2) + 0.022;
                this.x += this.flightVx;
                this.y += this.flightVy;

                for (let w = -1; w <= 1; w += 2) {
                    const wingX = this.x + w * 14;
                    const wingY = this.y + 4;
                    const col = Math.random() < 0.5 ? '#06B6D4' : (Math.random() < 0.8 ? '#10B981' : '#FDE047');
                    emitSpark(wingX, wingY, (Math.random() - 0.5) * 2 + w * 1.5, 1 + Math.random() * 2.5, col, 1.8, 0.045, 0.08);
                }
                if (Math.random() < 0.35) audio.playSparkPop(2800, 0.02);

                if (this.activeTimer <= 0 || this.y < height * 0.18) {
                    audio.playSparkPop(1600, 0.08);
                    shockwaves.push(new Shockwave(this.x, this.y, 45, '#38BDF8'));
                    for (let i = 0; i < 28; i++) {
                        const ang = Math.random() * Math.PI * 2;
                        const spd = 2 + Math.random() * 6;
                        emitSpark(this.x, this.y, Math.cos(ang) * spd, Math.sin(ang) * spd, Math.random() < 0.5 ? '#06B6D4' : '#FDE047', 2.0, 0.035, 0.14, 0.96, { crackle: i % 4 === 0 });
                    }
                    this.state = 'done';
                }

            } else if (this.type === 'colour_fountain') {
                this.activeTimer--;
                const elapsed = 290 - this.activeTimer;
                const pal = this.fountainColors || ['#FF9933', '#10B981', '#C084FC'];
                let phaseColor, plumeMult;
                if (elapsed < 90) {
                    phaseColor = Math.random() > 0.35 ? pal[0] : '#FFD700';
                    plumeMult = 0.95;
                } else if (elapsed < 190) {
                    phaseColor = Math.random() > 0.4 ? pal[1] : pal[0];
                    plumeMult = 1.3;
                } else {
                    phaseColor = Math.random() > 0.4 ? pal[2] : '#FFFBEB';
                    plumeMult = 1.6;
                }

                for (let i = 0; i < 11; i++) {
                    const spread = (Math.random() - 0.5) * 0.52;
                    const angle = -Math.PI / 2 + spread;
                    const spd = (6.5 + Math.random() * 8.5) * plumeMult;
                    emitSpark(
                        this.x,
                        this.y - 48,
                        Math.cos(angle) * spd,
                        Math.sin(angle) * spd,
                        phaseColor,
                        2.3 + Math.random() * 1.5,
                        0.015 + Math.random() * 0.012,
                        0.22,
                        0.98,
                        { crackle: elapsed > 190 && Math.random() < 0.3 }
                    );
                }
                if (Math.random() < 0.5) audio.playSparkPop(2400, 0.03);
                if (this.activeTimer <= 0) this.state = 'done';

            } else if (this.type === 'anaar') {
                this.activeTimer--;
                for (let i = 0; i < 9; i++) {
                    const spread = (Math.random() - 0.5) * 0.48;
                    const angle = -Math.PI / 2 + spread;
                    const spd = 7 + Math.random() * 9.5;
                    const col = Math.random() > 0.3 ? '#FFD700' : (Math.random() > 0.5 ? '#FFFBEB' : '#FF7B00');
                    emitSpark(
                        this.x,
                        this.y - 40,
                        Math.cos(angle) * spd,
                        Math.sin(angle) * spd,
                        col,
                        2.2 + Math.random() * 1.5,
                        0.016 + Math.random() * 0.012,
                        0.24
                    );
                }
                if (Math.random() < 0.5) audio.playSparkPop(2200, 0.03);
                if (this.activeTimer <= 0) this.state = 'done';

            } else if (this.isWala()) {
                const spec = WALA_SPECS[this.type];
                const tier = spec.tier;
                this.activeTimer--;
                const prog = Math.min(1, 1 - this.activeTimer / this.maxTimer);

                // Burning head: threads burn bottom -> top, rolls burn outside -> inside along the spiral
                let bx, by;
                if (spec.kind === 'thread') {
                    bx = this.x + (Math.random() - 0.5) * 8;
                    by = this.y - prog * this.threadLen;
                } else {
                    const th = prog * spec.turns * Math.PI * 2;
                    const rr = spec.r - (spec.r - spec.r * 0.2) * prog;
                    bx = this.x + Math.cos(th) * rr;
                    by = this.y + Math.sin(th) * rr * 0.58;
                }
                this.lastBlastX = bx;
                this.lastBlastY = by;

                // one cracker beat every 3 frames (0.05 s)
                const elapsed = this.maxTimer - this.activeTimer;
                let ev = (elapsed % 3 === 1) ? Math.min(spec.per, spec.kind === 'thread' ? 2 : 4) : 0;

                for (let e = 0; e < ev; e++) {
                    const jx = bx + (Math.random() - 0.5) * (spec.kind === 'thread' ? 10 : 14);
                    const jy = by + (Math.random() - 0.5) * (spec.kind === 'thread' ? 8 : 6);
                    screenFlashColor = '255, 195, 70';
                    screenFlash = Math.min(0.5, screenFlash + 0.02 + 0.013 * tier);

                    const n = 5 + tier * 2;
                    for (let i = 0; i < n; i++) {
                        const ang = spec.kind === 'thread' ? Math.random() * Math.PI * 2 : -Math.PI * Math.random() * 1.2;
                        const spd = 2 + Math.random() * (5 + tier);
                        const col = i % 3 === 0 ? '#FFFBEB' : (Math.random() > 0.35 ? '#FFD700' : '#FF5E00');
                        emitSpark(jx, jy, Math.cos(ang) * spd, Math.sin(ang) * spd - 1, col, 1.8 + Math.random() * 1.2, 0.05 + Math.random() * 0.03, 0.22, 0.95);
                    }
                    const papers = spec.kind === 'thread' ? 1 : 2;
                    for (let q = 0; q < papers; q++) {
                        const ang = -Math.PI * (0.1 + Math.random() * 0.8);
                        const spd = 2 + Math.random() * 5;
                        emitSpark(jx, jy, Math.cos(ang) * spd, Math.sin(ang) * spd, Math.random() > 0.25 ? '#DC2626' : '#FACC15', 2.2 + Math.random() * 1.2, 0.028, 0.24, 0.94, { isPaper: true });
                    }
                    if (Math.random() < 0.1) {
                        shockwaves.push(new Shockwave(jx, jy, 24 + tier * 10, Math.random() > 0.4 ? '#FFD700' : '#FF5E00'));
                    }
                }
                if (tier >= 3 && Math.random() < 0.025) this.triggerScreenShake();

                if (this.activeTimer <= 0) {
                    // Heavy head cracker at the end of the string
                    setTimeout(() => audio.playLadFinale(tier), 90);
                    screenFlashColor = '255, 195, 70';
                    screenFlash = Math.min(0.85, screenFlash + 0.5);
                    if (tier >= 2) this.triggerScreenShake();
                    shockwaves.push(new Shockwave(bx, by, 120 + tier * 28, '#FFD700'));
                    for (let i = 0; i < 40 + tier * 12; i++) {
                        const ang = Math.random() * Math.PI * 2;
                        const spd = 2 + Math.random() * (8 + tier * 2);
                        emitSpark(bx, by, Math.cos(ang) * spd, Math.sin(ang) * spd - 1.5, i % 3 ? '#FFD700' : '#FFFBEB', 2.2, 0.03, 0.2, 0.96, { crackle: i % 6 === 0 });
                    }
                    this.state = 'done';
                }

            } else if (this.isMultiShot()) {
                if (this.shotsRemaining > 0) {
                    this.shotCooldown--;
                    if (this.shotCooldown <= 0) {
                        this.fireShotVolley();
                        this.shotCooldown = this.shotInterval + Math.floor((Math.random() - 0.5) * 4);
                    }
                } else {
                    this.finishTimer--;
                    if (this.finishTimer <= 0) this.state = 'done';
                }
            }
        }
    }

    draw(ctx) {
        if (this.state === 'done') return;

        ctx.save();

        if (launchers[this.type]) {
            drawLauncher(ctx, this);
            ctx.restore();
            return;
        }
        // 1. Draw Mitti Diya
        if (this.type === 'diya') {
            if (this.campusId !== undefined) {
                ctx.fillStyle = campus.colors[this.campusId];
                ctx.shadowColor = ctx.fillStyle;
                ctx.shadowBlur = 7;
                ctx.fillRect(this.x - 10, this.y + 12, 20, 3);
                ctx.shadowBlur = 0;
            }
            // Ambient floor glow when lit
            if (this.state === 'active') {
                const glowRadius = 115 + Math.sin(this.flameFlicker) * 8;
                const grad = ctx.createRadialGradient(this.x + 18, this.y - 14, 2, this.x, this.y, glowRadius);
                grad.addColorStop(0, 'rgba(255, 200, 50, 0.48)');
                grad.addColorStop(0.45, 'rgba(255, 110, 0, 0.16)');
                grad.addColorStop(1, 'rgba(255, 80, 0, 0)');
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(this.x + 10, this.y - 6, glowRadius, 0, Math.PI * 2);
                ctx.fill();
            }

            // Cotton Wick
            ctx.strokeStyle = this.state === 'unlit' ? '#FDE68A' : '#78350F';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(this.x + 12, this.y - 2);
            ctx.quadraticCurveTo(this.x + 17, this.y - 6, this.x + 19, this.y - 9);
            ctx.stroke();

            // Terracotta Clay Bowl
            ctx.fillStyle = '#9E3B18';
            ctx.strokeStyle = '#F59E0B';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(this.x - 22, this.y - 3);
            ctx.quadraticCurveTo(this.x, this.y + 18, this.x + 24, this.y - 3);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Decorative Gold Rim
            ctx.strokeStyle = '#FFD700';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.ellipse(this.x + 1, this.y - 3, 23, 4.5, 0, 0, Math.PI * 2);
            ctx.fillStyle = '#5C1D0A';
            ctx.fill();
            ctx.stroke();

            // Living Flame
            if (this.state === 'active') {
                const sway = Math.sin(this.flameFlicker) * 2.2;
                const stretch = Math.cos(this.flameFlicker * 1.3) * 2;

                // Outer Saffron Flame
                ctx.fillStyle = '#FF7B00';
                ctx.beginPath();
                ctx.moveTo(this.x + 18, this.y - 7);
                ctx.quadraticCurveTo(this.x + 27, this.y - 16, this.x + 18 + sway, this.y - 30 - stretch);
                ctx.quadraticCurveTo(this.x + 9, this.y - 16, this.x + 18, this.y - 7);
                ctx.fill();

                // Inner White-Gold Core
                ctx.fillStyle = '#FFFBEB';
                ctx.beginPath();
                ctx.moveTo(this.x + 18, this.y - 8);
                ctx.quadraticCurveTo(this.x + 23, this.y - 14, this.x + 18 + sway * 0.5, this.y - 22 - stretch * 0.5);
                ctx.quadraticCurveTo(this.x + 13, this.y - 14, this.x + 18, this.y - 8);
                ctx.fill();
            }
        }

        // 2. Draw Chakri (Ground Spinner)
        else if (this.type === 'chakri') {
            // Fuse cord
            if (this.state !== 'active') {
                const tip = this.getFuseTip();
                ctx.strokeStyle = '#FDE047';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(this.x + 16, this.y);
                ctx.lineTo(tip.x, tip.y);
                ctx.stroke();
            }

            ctx.translate(this.x, this.y);
            ctx.scale(1, 0.58); // Isometric floor perspective
            ctx.rotate(this.spinAngle);

            // Outer Red Coil
            ctx.fillStyle = '#B91C1C';
            ctx.strokeStyle = '#FBBF24';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, 18, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Inner Foil Pattern
            ctx.fillStyle = '#1D4ED8';
            ctx.beginPath();
            ctx.arc(0, 0, 11, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#FFD700';
            ctx.beginPath();
            ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
            ctx.fill();
        }

        // Surya Chakra (Giant Solar Spinner)
        else if (this.type === 'surya_chakra') {
            if (this.state !== 'active') {
                const tip = this.getFuseTip();
                ctx.strokeStyle = '#FDE047';
                ctx.lineWidth = 2.2;
                ctx.beginPath();
                ctx.moveTo(this.x + 20, this.y);
                ctx.lineTo(tip.x, tip.y);
                ctx.stroke();
            }

            ctx.translate(this.x, this.y);
            ctx.scale(1, 0.58);
            ctx.rotate(this.spinAngle);

            // Outer Radiant Sun Disc
            ctx.fillStyle = '#DC2626';
            ctx.strokeStyle = '#FBBF24';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(0, 0, 24, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Solar ray teeth
            ctx.strokeStyle = '#F59E0B';
            ctx.lineWidth = 2;
            for (let a = 0; a < 8; a++) {
                const ang = a * Math.PI / 4;
                ctx.beginPath();
                ctx.moveTo(Math.cos(ang) * 14, Math.sin(ang) * 14);
                ctx.lineTo(Math.cos(ang) * 23, Math.sin(ang) * 23);
                ctx.stroke();
            }

            // Inner Golden Hub
            ctx.fillStyle = '#FEF08A';
            ctx.beginPath();
            ctx.arc(0, 0, 8, 0, Math.PI * 2);
            ctx.fill();
        }

        // Butterfly (Patanga)
        else if (this.type === 'butterfly') {
            if (this.state !== 'active') {
                const tip = this.getFuseTip();
                ctx.strokeStyle = '#FDE047';
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.moveTo(this.x, this.y - 12);
                ctx.lineTo(tip.x, tip.y);
                ctx.stroke();
            }

            ctx.translate(this.x, this.y);
            if (this.state === 'active') {
                ctx.rotate(Math.sin(this.spinAngle) * 0.25);
            }

            // Butterfly Wings (Cyan & Magenta foil)
            ctx.fillStyle = '#06B6D4';
            ctx.strokeStyle = '#FEF08A';
            ctx.lineWidth = 1.4;
            // Left wing
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.bezierCurveTo(-22, -18, -26, 8, 0, 6);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Right wing
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.bezierCurveTo(22, -18, 26, 8, 0, 6);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Wing Ornaments
            ctx.fillStyle = '#F43F5E';
            ctx.beginPath();
            ctx.arc(-11, -3, 3.5, 0, Math.PI * 2);
            ctx.arc(11, -3, 3.5, 0, Math.PI * 2);
            ctx.fill();

            // Central cylindrical fuse body
            ctx.fillStyle = '#DC2626';
            ctx.strokeStyle = '#FBBF24';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(-3.5, -12, 7, 20, 2);
            ctx.fill();
            ctx.stroke();
        }

        // Colour Fountain (Multi-Stage Flower Pot)
        else if (this.type === 'colour_fountain') {
            if (this.state !== 'active') {
                const tip = this.getFuseTip();
                ctx.strokeStyle = '#FDE047';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(this.x, this.y - 48);
                ctx.lineTo(tip.x, tip.y);
                ctx.stroke();
            }

            if (this.state === 'active') {
                const g = ctx.createRadialGradient(this.x, this.y - 46, 2, this.x, this.y - 30, 145);
                g.addColorStop(0, 'rgba(168, 85, 247, 0.7)');
                g.addColorStop(0.5, 'rgba(6, 182, 212, 0.25)');
                g.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(this.x, this.y - 30, 145, 0, Math.PI * 2);
                ctx.fill();
            }

            // Multi-tiered ornamental cone
            ctx.fillStyle = '#7C3AED';
            ctx.strokeStyle = '#FEF08A';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(this.x - 6, this.y - 48);
            ctx.lineTo(this.x + 6, this.y - 48);
            ctx.lineTo(this.x + 22, this.y);
            ctx.lineTo(this.x - 22, this.y);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Tier 2: Emerald band
            ctx.fillStyle = '#059669';
            ctx.beginPath();
            ctx.moveTo(this.x - 12, this.y - 32);
            ctx.lineTo(this.x + 12, this.y - 32);
            ctx.lineTo(this.x + 16, this.y - 18);
            ctx.lineTo(this.x - 16, this.y - 18);
            ctx.closePath();
            ctx.fill();

            // Tier 3: Gold foil band
            ctx.fillStyle = '#F59E0B';
            ctx.beginPath();
            ctx.moveTo(this.x - 16, this.y - 18);
            ctx.lineTo(this.x + 16, this.y - 18);
            ctx.lineTo(this.x + 19, this.y - 8);
            ctx.lineTo(this.x - 19, this.y - 8);
            ctx.closePath();
            ctx.fill();
        }

        // Sky Mine (Ground Mortar)
        else if (this.type === 'sky_mine') {
            if (this.state !== 'active') {
                const tip = this.getFuseTip();
                ctx.strokeStyle = '#FDE047';
                ctx.lineWidth = 2.2;
                ctx.beginPath();
                ctx.moveTo(this.x + 9, this.y - 28);
                ctx.lineTo(tip.x, tip.y);
                ctx.stroke();
            }

            // Heavy mortar canister
            ctx.fillStyle = '#1E293B';
            ctx.strokeStyle = '#F59E0B';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.roundRect(this.x - 14, this.y - 28, 28, 28, 3);
            ctx.fill();
            ctx.stroke();

            // Warning bands
            ctx.fillStyle = '#DC2626';
            ctx.fillRect(this.x - 13, this.y - 20, 26, 5);
            ctx.fillStyle = '#FACC15';
            ctx.fillRect(this.x - 13, this.y - 11, 26, 4);

            // Reinforced muzzle ring
            ctx.strokeStyle = '#FEF08A';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.ellipse(this.x, this.y - 28, 14, 4, 0, 0, Math.PI * 2);
            ctx.stroke();
        }

        // 3. Draw Anaar (Conical Flower Pot)
        else if (this.type === 'anaar') {
            // Fuse cord
            if (this.state !== 'active') {
                const tip = this.getFuseTip();
                ctx.strokeStyle = '#FDE047';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(this.x, this.y - 40);
                ctx.lineTo(tip.x, tip.y);
                ctx.stroke();
            }

            // Active Fountain Base Glow
            if (this.state === 'active') {
                const g = ctx.createRadialGradient(this.x, this.y - 40, 2, this.x, this.y - 25, 130);
                g.addColorStop(0, 'rgba(255, 235, 150, 0.65)');
                g.addColorStop(0.5, 'rgba(255, 120, 0, 0.22)');
                g.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(this.x, this.y - 25, 130, 0, Math.PI * 2);
                ctx.fill();
            }

            // Conical Body
            ctx.fillStyle = '#991B1B';
            ctx.strokeStyle = '#FBBF24';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(this.x - 5, this.y - 40);
            ctx.lineTo(this.x + 5, this.y - 40);
            ctx.lineTo(this.x + 18, this.y);
            ctx.lineTo(this.x - 18, this.y);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Traditional Gold Foil Band
            ctx.fillStyle = '#F59E0B';
            ctx.beginPath();
            ctx.moveTo(this.x - 10, this.y - 24);
            ctx.lineTo(this.x + 10, this.y - 24);
            ctx.lineTo(this.x + 14, this.y - 11);
            ctx.lineTo(this.x - 14, this.y - 11);
            ctx.closePath();
            ctx.fill();
        }

        // 4. Draw Sutli Bomb (Green Twine Cracker)
        else if (this.type === 'sutli') {
            const tip = this.getFuseTip();
            ctx.strokeStyle = '#FDE047';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(this.x, this.y - 24);
            ctx.quadraticCurveTo(this.x + 4, this.y - 34, tip.x, tip.y);
            ctx.stroke();

            // Green Jute Twine Body
            ctx.fillStyle = '#15803D';
            ctx.strokeStyle = '#86EFAC';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.roundRect(this.x - 14, this.y - 24, 28, 26, 4);
            ctx.fill();
            ctx.stroke();

            // Red & Gold Thread Wrappings
            ctx.strokeStyle = '#DC2626';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(this.x - 14, this.y - 16);
            ctx.lineTo(this.x + 14, this.y - 16);
            ctx.moveTo(this.x - 14, this.y - 6);
            ctx.lineTo(this.x + 14, this.y - 6);
            ctx.stroke();

            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(this.x - 14, this.y - 11);
            ctx.lineTo(this.x + 14, this.y - 11);
            ctx.stroke();
        }

        // 5. Draw Akash Rocket (Bottle Rocket)
        else if (this.type === 'rocket') {
            ctx.translate(this.x, this.y);
            ctx.rotate(this.tiltAngle * 0.5);

            // Bamboo Guide Stick
            ctx.strokeStyle = '#A16207';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(3, -15);
            ctx.lineTo(3, 28);
            ctx.stroke();

            // Fuse
            if (this.state !== 'active') {
                ctx.strokeStyle = '#FDE047';
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.moveTo(-2, 6);
                ctx.lineTo(-10 * (1 - this.fuseProgress), 8 + (1 - this.fuseProgress) * 14);
                ctx.stroke();
            }

            // Rocket Red Cylinder
            ctx.fillStyle = '#DC2626';
            ctx.strokeStyle = '#FDE047';
            ctx.lineWidth = 1.2;
            ctx.fillRect(-6, -16, 12, 22);
            ctx.strokeRect(-6, -16, 12, 22);

            // Golden Nose Cone
            ctx.fillStyle = '#FACC15';
            ctx.beginPath();
            ctx.moveTo(0, -30);
            ctx.lineTo(-8, -16);
            ctx.lineTo(8, -16);
            ctx.closePath();
            ctx.fill();
        }

        // 6. Draw Lads: 100 / 1000 = straight hanging thread, 5000 / 10000 = coiled roll
        else if (this.isWala()) {
            const spec = WALA_SPECS[this.type];
            const active = this.state === 'active';
            const prog = active ? Math.min(1, 1 - this.activeTimer / this.maxTimer) : 0;
            const tier = spec.tier;

            if (spec.kind === 'thread') {
                const len = this.threadLen;
                const topY = this.y - len;
                const headY = this.y - prog * len;

                // Hanging peg
                ctx.fillStyle = '#FFD700';
                ctx.beginPath();
                ctx.arc(this.x, topY - 4, 3.2, 0, Math.PI * 2);
                ctx.fill();

                if (!active) {
                    const tip = this.getFuseTip();
                    ctx.strokeStyle = '#FDE047';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(this.x, this.y);
                    ctx.lineTo(tip.x, tip.y);
                    ctx.stroke();
                }

                // Straight twine
                ctx.strokeStyle = '#F59E0B';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(this.x, topY);
                ctx.lineTo(this.x, headY);
                ctx.stroke();

                // Crackers in pairs along the thread
                const gap = len / spec.pairs;
                ctx.fillStyle = '#DC2626';
                for (let i = 0; i < spec.pairs; i++) {
                    const py = topY + 4 + i * gap;
                    if (py > headY) break;
                    const jit = active && Math.abs(py - headY) < 12 ? (Math.random() - 0.5) * 2.5 : 0;
                    ctx.fillRect(this.x - spec.cw - 1 + jit, py - spec.ch / 2, spec.cw, spec.ch);
                    ctx.fillRect(this.x + 1 + jit, py - spec.ch / 2, spec.cw, spec.ch);
                }
                if (this.type === 'wala1000') {
                    ctx.fillStyle = '#FEF08A';
                    ctx.font = 'bold 8px sans-serif';
                    ctx.textAlign = 'center';
                    if (!active) ctx.fillText('1K', this.x, topY - 10);
                }

                if (active) {
                    const fr = 18 + tier * 7;
                    const fg = ctx.createRadialGradient(this.x, headY, 1, this.x, headY, fr);
                    fg.addColorStop(0, 'rgba(255, 255, 230, 0.95)');
                    fg.addColorStop(0.45, 'rgba(255, 165, 0, 0.6)');
                    fg.addColorStop(1, 'rgba(255, 50, 0, 0)');
                    ctx.fillStyle = fg;
                    ctx.beginPath();
                    ctx.arc(this.x, headY, fr, 0, Math.PI * 2);
                    ctx.fill();
                }
            } else {
                const R = spec.r;
                const r0 = R * 0.2;
                const Th = spec.turns * Math.PI * 2;
                const thB = prog * Th;
                const rAt = th => R - (R - r0) * (th / Th);

                if (!active) {
                    const tip = this.getFuseTip();
                    ctx.strokeStyle = '#FDE047';
                    ctx.lineWidth = 2.2;
                    ctx.beginPath();
                    ctx.moveTo(this.x + R, this.y);
                    ctx.lineTo(tip.x, tip.y);
                    ctx.stroke();
                }

                ctx.save();
                ctx.translate(this.x + (active ? (Math.random() - 0.5) * 1.2 : 0), this.y);
                ctx.scale(1, 0.58);

                ctx.fillStyle = 'rgba(30, 6, 4, 0.55)';
                ctx.beginPath();
                ctx.arc(0, 0, R + 4, 0, Math.PI * 2);
                ctx.fill();

                const spiral = () => {
                    ctx.beginPath();
                    for (let th = thB; th <= Th; th += 0.1) {
                        const rr = rAt(th);
                        const px = Math.cos(th) * rr, py = Math.sin(th) * rr;
                        if (th === thB) ctx.moveTo(px, py); else ctx.lineTo(px, py);
                    }
                    ctx.stroke();
                };
                ctx.lineCap = 'butt';
                ctx.strokeStyle = '#B45309';
                ctx.lineWidth = spec.cw + 1.5;
                spiral();
                ctx.strokeStyle = '#DC2626';
                ctx.lineWidth = spec.cw;
                ctx.setLineDash([5, 2.2]);
                spiral();
                ctx.setLineDash([]);

                ctx.fillStyle = '#7F1D1D';
                ctx.strokeStyle = '#FFD700';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.arc(0, 0, r0 * 0.95, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.restore();

                ctx.fillStyle = '#FEF08A';
                ctx.font = 'bold 9px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(this.type === 'wala5000' ? '5K' : '10K', this.x, this.y + 3);

                if (active) {
                    const hx = this.x + Math.cos(thB) * rAt(thB);
                    const hy = this.y + Math.sin(thB) * rAt(thB) * 0.58;
                    const fr = 24 + tier * 6;
                    const fg = ctx.createRadialGradient(hx, hy, 2, hx, hy, fr);
                    fg.addColorStop(0, 'rgba(255, 255, 240, 0.98)');
                    fg.addColorStop(0.4, 'rgba(255, 180, 20, 0.7)');
                    fg.addColorStop(1, 'rgba(255, 60, 0, 0)');
                    ctx.fillStyle = fg;
                    ctx.beginPath();
                    ctx.arc(hx, hy, fr, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }

        // 8. Draw 12 / 30 / 60 Multi-Shot Sky Battery Boxes
        else if (this.isMultiShot()) {
            const halfW = this.type === 'shot12' ? 18 : (this.type === 'shot30' ? 26 : 34);
            const boxH = 24;

            if (this.state !== 'active') {
                const tip = this.getFuseTip();
                ctx.strokeStyle = '#FDE047';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(this.x - halfW, this.y - boxH + 4);
                ctx.lineTo(tip.x, tip.y);
                ctx.stroke();
            }

            // Battery Outer Box
            ctx.fillStyle = this.type === 'shot60' ? '#581C87' : (this.type === 'shot30' ? '#991B1B' : '#7C2D12');
            ctx.strokeStyle = '#FFD700';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.roundRect(this.x - halfW, this.y - boxH, halfW * 2, boxH, 3);
            ctx.fill();
            ctx.stroke();

            // Gold Tube Dividers & Shot Count Label
            ctx.fillStyle = '#FEF08A';
            ctx.font = 'bold 7.5px sans-serif';
            ctx.textAlign = 'center';
            const label = this.type === 'shot12' ? '12 SHOT' : (this.type === 'shot30' ? '30 SHOT' : '60 SHOT');
            ctx.fillText(label, this.x, this.y - 9);

            if (this.muzzleGlow > 0.03) {
                const mg = ctx.createRadialGradient(this.x, this.y - boxH, 2, this.x, this.y - boxH, 70);
                mg.addColorStop(0, `rgba(255, 230, 150, ${0.7 * this.muzzleGlow})`);
                mg.addColorStop(0.5, `rgba(255, 130, 20, ${0.25 * this.muzzleGlow})`);
                mg.addColorStop(1, 'rgba(255, 80, 0, 0)');
                ctx.fillStyle = mg;
                ctx.beginPath();
                ctx.arc(this.x, this.y - boxH, 70, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Subtle unlit wick indicator ring
        if (this.state === 'unlit') {
            const tip = this.getFuseTip();
            const pulse = 3.5 + Math.sin(this.flameFlicker * 0.8) * 1.5;
            ctx.strokeStyle = 'rgba(255, 215, 0, 0.65)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(tip.x, tip.y, pulse, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.restore();
    }
}
