/**
 * ============================================================================
 * 2. CANVAS, SCENE & PURE DIWALI PALETTE SETUP
 * ============================================================================
 */
const canvas = document.getElementById('diwaliCanvas');
const ctx = canvas.getContext('2d');

let width = window.innerWidth;
let height = window.innerHeight;
let floorY = height * 0.58;

// Traditional Festive Colors (Haldi Gold, Marigold, Kumkum Red, Copper, Warm Ivory)
const DIWALI_COLORS = [
    '#FFD700', // Haldi Gold
    '#FF9933', // Kesari Saffron
    '#FF5E00', // Deep Marigold
    '#FFF3B0', // White-Hot Spark
    '#E63946', // Kumkum Crimson
    '#FFB703', // Warm Amber
    '#10B981', // Panna Emerald
    '#38BDF8', // Neelam Sapphire
    '#F43F5E', // Gulabi Rose
    '#A855F7'  // Jamuni Royal Violet
];

let activeTool = 'sparkler';
let pointer = { x: width * 0.06, y: height * 0.59, vx: 0, vy: 0, active: true };
let screenFlash = 0;
let screenFlashColor = '255, 195, 70';

const sparks = [];
const shockwaves = [];
const aerialShells = []; // Projectiles launched from Rockets & Multi-Shot Repeaters
const items = [];

let layoutDirty = false; // becomes true once the user interacts, so we stop auto re-aligning

if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
        r = Math.min(Array.isArray(r) ? r[0] : (r || 0), w / 2, h / 2);
        this.moveTo(x + r, y);
        this.arcTo(x + w, y, x + w, y + h, r);
        this.arcTo(x + w, y + h, x, y + h, r);
        this.arcTo(x, y + h, x, y, r);
        this.arcTo(x, y, x + w, y, r);
        this.closePath();
    };
}

function setFlashColor(hex) {
    if (typeof hex !== 'string' || hex[0] !== '#' || hex.length !== 7) return;
    const n = parseInt(hex.slice(1), 16);
    screenFlashColor = `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

function hexToRgb(hex) {
    if (!hex || !hex.startsWith('#')) return '255, 200, 80';
    const n = parseInt(hex.slice(1), 16);
    if (hex.length === 4) {
        const r = ((n >> 8) & 15) * 17;
        const g = ((n >> 4) & 15) * 17;
        const b = (n & 15) * 17;
        return `${r}, ${g}, ${b}`;
    }
    return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

// Real flight time (seconds) of a shell, simulated with the same physics as AerialShell
function estimateFlightSeconds(y, vy, targetY) {
    let frames = 0;
    while (frames < 600) {
        y += vy; vy += 0.08; frames++;
        if (y <= targetY || vy >= -1.5) break;
    }
    return frames / 60;
}

function getDockTop() {
    const el = document.getElementById('dockScroll');
    if (!el) return height;
    const r = el.getBoundingClientRect();
    return r.height > 40 ? r.top : height - 104;
}

function resizeCanvas() {
    const oldW = width || window.innerWidth;
    const oldH = height || window.innerHeight;
    width = window.innerWidth;
    height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3200000 / (width * height)));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    floorY = height * (height <= 530 ? 0.48 : 0.56);

    // Keep existing courtyard items proportionally anchored when screen rotates or resizes
    if (items.length > 0 && oldW > 0 && oldH > 0) {
        const scaleX = width / oldW;
        const scaleY = height / oldH;
        for (const item of items) {
            item.x = Math.max(28, Math.min(width - 28, item.x * scaleX));
            item.y = Math.max(floorY + 18, Math.min(height - 112, item.y * scaleY));
        }
    }
}
function onResize() {
    resizeCanvas();
    if (!layoutDirty && typeof populateDefaultCourtyard === 'function' && items.length) populateDefaultCourtyard();
    if (typeof updateDockFade === 'function') updateDockFade();
}
window.addEventListener('resize', onResize);
window.addEventListener('orientationchange', () => setTimeout(onResize, 250));
resizeCanvas();

/**
 * ============================================================================
 * 3. PARTICLE, SHOCKWAVE & AERIAL SHELL PHYSICS
 * ============================================================================
 */
const recycledSparks = [];
let sparkBudget = 2400;

function emitSpark(x, y, vx, vy, color, size, decay, gravity, drag, opts) {
    // Thin short-lived embers first, leaving space for new bursts.
    if (sparks.length > sparkBudget * .65 && decay >= .03 && Math.random() < .65) return;
    const spark = recycledSparks.pop() || new Spark();
    spark.reset(x, y, vx, vy, color, size, decay, gravity, drag, opts);
    sparks.push(spark);
}

class Spark {
    reset(x, y, vx, vy, color, size, decay, gravity = 0.15, drag = 0.985, opts = null) {
        this.x = x;
        this.y = y;
        this.prevX = x;
        this.prevY = y;
        this.vx = vx;
        this.vy = vy;
        this.color = color;
        this.size = size;
        this.alpha = 1;
        this.decay = decay;
        this.gravity = gravity;
        this.drag = drag;
        // Optional attributes for "chit-chit" crackling stars, strobing glitters, and red paper confetti
        this.crackle = opts?.crackle || false;
        this.strobe = opts?.strobe || false;
        this.isPaper = opts?.isPaper || false;
        this.hasCrackled = false;
        this.cross = opts?.cross || 0;      // crossette: splits into 4 stars
        this.crossed = false;
        this.tail = opts?.tail || false;    // comet: leaves a trail of embers
        this.age = 0;
    }

    update() {
        this.prevX = this.x;
        this.prevY = this.y;
        this.vx *= this.drag;
        this.vy *= this.drag;
        this.vy += this.gravity;
        this.x += this.vx;
        this.y += this.vy;
        this.alpha -= this.decay;

        // Bounce sparks off the courtyard floor if they hit near the bottom
        if (this.gravity > 0.08 && this.y > height - 85 && this.vy > 0) {
            this.vy *= -0.45;
            this.vx *= 0.75;
        }

        if (this.cross && !this.crossed && this.alpha < this.cross) {
            this.crossed = true;
            const base = Math.atan2(this.vy, this.vx) + Math.PI / 4;
            for (let k = 0; k < 4; k++) {
                const a = base + k * Math.PI / 2;
                const sp = 2.4 + Math.random() * 0.8;
                emitSpark(this.x, this.y, Math.cos(a) * sp, Math.sin(a) * sp, '#FFFBEB', 2.1, 0.032, 0.05, 0.95);
            }
        }
        if (this.tail && (++this.age % 2 === 0)) {
            emitSpark(this.x, this.y, (Math.random() - 0.5) * 0.4, Math.random() * 0.4, this.color, 1.6, 0.05, 0.02, 0.9);
        }

        // "Chit-Chit" Secondary Star Crackle Pop at end of trail!
        if (this.crackle && !this.hasCrackled && this.alpha < 0.36) {
            this.hasCrackled = true;
            for (let i = 0; i < 5; i++) {
                const a = Math.random() * Math.PI * 2;
                const s = 1.6 + Math.random() * 3.8;
                emitSpark(
                    this.x,
                    this.y,
                    Math.cos(a) * s,
                    Math.sin(a) * s,
                    i % 2 === 0 ? '#FFFBEB' : this.color,
                    1.7,
                    0.065,
                    0.05,
                    0.94
                );
            }
        }
    }

    draw(ctx) {
        if (this.alpha <= 0 || this.x < -32 || this.x > width + 32 || this.y < -32 || this.y > height + 32) return;
        if (this.strobe && Math.random() < 0.32) return; // Twinkling glitter effect

        ctx.globalAlpha = this.alpha;
        // Avoid stroking a path and a white core for every tiny ember.
        if (sparks.length > 850 && !this.isPaper && this.size <= 2.5) {
            ctx.fillStyle = this.color;
            ctx.fillRect(this.x, this.y, this.size, this.size);
            return;
        }

        // Red Paper Confetti Debris for 100/1K/5K/10K Wala Lads
        if (this.isPaper) {
            ctx.save();
            ctx.fillStyle = this.color;
            ctx.translate(this.x, this.y);
            ctx.rotate(this.vx * 0.5 + this.alpha * 6);
            ctx.fillRect(-this.size, -this.size * 0.5, this.size * 2, this.size);
            ctx.restore();
            return;
        }

        ctx.strokeStyle = this.color;
        ctx.lineWidth = this.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(this.prevX, this.prevY);
        ctx.lineTo(this.x, this.y);
        ctx.stroke();

        // Hot core
        ctx.fillStyle = '#FFFBEB';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * 0.45, 0, Math.PI * 2);
        ctx.fill();
    }
}

class Shockwave {
    constructor(x, y, maxRadius, color) {
        this.x = x;
        this.y = y;
        this.radius = 6;
        this.maxRadius = maxRadius;
        this.color = color;
        this.alpha = 1;
    }

    update() {
        this.radius += (this.maxRadius - this.radius) * 0.16;
        this.alpha -= 0.04;
    }

    draw(ctx) {
        if (this.alpha <= 0) return;
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.alpha);
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 3.5 * this.alpha;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }
}

// Dedicated Aerial Shell Projectile (Used by Rockets & 12/30/60 Multi-Shot Cakes)
// Features 6 distinct Diwali sky burst patterns + sizzling "Chit-Chit" crackling stars!
const SKY_BURST_TYPES = [
    'navratna_crackle', // Multi-color Navratna jewel burst with "chit-chit" crackling tips
    'heart',            // Glowing red heart with a golden heart inside
    'satrangi_rings',   // Concentric double-ring Satrangi wave + silver strobing core
    'crossette',        // Stars that split into four crossing sparks
    'golden_willow',    // Long weeping golden brocade willow trails + crackling tips
    'ganga_jamuna',     // Saffron and green split burst
    'kundan_palm',      // Thick rising golden palm fronds + emerald/ruby pistils
    'double_break',     // Big burst followed by a second ring burst
    'diwali_chakra',    // Spiral galaxy pinwheel burst in the sky
    'saturn_ring',      // Ball of stars wrapped in a tilted ring
    'spider_comets',    // Long-tailed comets
    'silver_glitter',   // White strobing glitter with crackle
    'chit_chit_storm',  // Pure crackling star cluster with rapid "chit-chit" pops
    'greeting'          // Writes Happy Diwali / Happy Deepavali / Telugu wishes in the sky
];

// ---- Greeting bursts: sparks fly out and settle into readable words ----
const GREETINGS = [
    { t: 'Happy Diwali',            f: '800 {px}px "Plus Jakarta Sans", "Segoe UI", Arial, sans-serif', cols: ['#FFD700', '#FFF3B0'] },
    { t: 'शुभ दीपावली',              f: '700 {px}px "Noto Sans Devanagari", "Mangal", "Nirmala UI", sans-serif', cols: ['#FF9933', '#FFE082'] },
    { t: 'దీపావళి\nశుభాకాంక్షలు',      f: '700 {px}px "PelcheyTelugu", "Noto Sans Telugu", "Nirmala UI", "Gautami", sans-serif', cols: ['#FFB703', '#FFF3B0'] },
    { t: 'Happy Deepavali',         f: '800 {px}px "Plus Jakarta Sans", "Segoe UI", Arial, sans-serif', cols: ['#FF9933', '#FFE082'] },
    { t: 'శుభ దీపావళి',               f: '700 {px}px "PelcheyTelugu", "Noto Sans Telugu", "Nirmala UI", "Gautami", sans-serif', cols: ['#FF9933', '#FFD700'] }
];

function buildGreetingPoints(g) {
    const px = 96;
    const font = g.f.replace('{px}', px);
    const c = document.createElement('canvas');
    let x = c.getContext('2d');
    x.font = font;
    const lines = g.t.split('\n');
    const lh = px * 1.5;
    const w = Math.ceil(Math.max(...lines.map(l => x.measureText(l).width))) + 30;
    const h = Math.round(lh * lines.length + px * 0.4);
    c.width = w; c.height = h;
    x = c.getContext('2d');
    x.font = font;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = '#fff';
    lines.forEach((l, i) => x.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * lh));
    const data = x.getImageData(0, 0, w, h).data;
    let filled = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 90) filled++;
    const step = Math.max(2, Math.round(Math.sqrt(filled / 560)));
    const pts = [];
    for (let yy = 0; yy < h; yy += step) {
        for (let xx = 0; xx < w; xx += step) {
            if (data[(yy * w + xx) * 4 + 3] > 90) pts.push({ x: (xx - w / 2) / w, y: (yy - h / 2) / w });
        }
    }
    g.pts = pts;
    g.aspect = h / w;
    return pts;
}
function getGreetingPoints(g) { return g.pts || buildGreetingPoints(g); }
if (document.fonts && document.fonts.load) {
    Promise.all([
        document.fonts.load('800 40px "Plus Jakarta Sans"', 'Happy Diwali'),
        document.fonts.load('700 40px "Noto Sans Devanagari"', 'शुभ दीपावली'),
        document.fonts.load('700 40px "PelcheyTelugu"', 'దీపావళి శుభాకాంక్షలు')
    ]).then(() => document.fonts.ready).then(() => GREETINGS.forEach(buildGreetingPoints)).catch(() => {});
}

class AerialShell {
    constructor(x, y, vx, vy, targetY, shellSize = 1.0, burstType = null) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.targetY = targetY;
        this.shellSize = shellSize;
        this.wobbleSeed = Math.random() * 100;
        this.wobbleAmp = (Math.random() - 0.5) * 0.32;
        this.done = false;
        if (burstType) {
            this.burstType = burstType;
        } else if (Math.random() < 0.4) {
            this.burstType = 'greeting';   // rockets often write Happy Diwali / Happy Deepavali / Telugu wishes
        } else {
            const pool = SKY_BURST_TYPES.filter(b => b !== 'greeting');
            this.burstType = pool[Math.floor(Math.random() * pool.length)];
        }
        this.color = DIWALI_COLORS[Math.floor(Math.random() * DIWALI_COLORS.length)];
        this.secondaryColor = DIWALI_COLORS[Math.floor(Math.random() * DIWALI_COLORS.length)];
    }

    update() {
        this.wobbleSeed += 0.25;
        // Natural aerodynamic flight curve
        this.vx += Math.sin(this.wobbleSeed) * this.wobbleAmp * 0.14;
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.08;

        if (this.burstType === 'helix') helixTrail(this);
        else for (let i = 0; i < 4; i++) {
            emitSpark(
                this.x + (Math.random() - 0.5) * 3,
                this.y + 6,
                -this.vx * 0.22 + (Math.random() - 0.5) * 1.5,
                2.2 + Math.random() * 3.2,
                Math.random() > 0.3 ? '#FFD700' : '#FF5E00',
                2.2,
                0.048,
                0.05
            );
        }

        // Detonate at target apex
        if (this.y <= this.targetY || this.vy >= -1.5) {
            this.detonate();
            this.done = true;
        }
    }

    detonate() {
        audio.playBurstBoom(0.95 * this.shellSize);
        setFlashColor(this.color);
        screenFlash = Math.min(0.82, screenFlash + 0.36 * this.shellSize);
        shockwaves.push(new Shockwave(this.x, this.y, 175 * this.shellSize, this.color));
        shockwaves.push(new Shockwave(this.x, this.y, 110 * this.shellSize, '#FFF3B0'));

        const s = this.shellSize;

        if (launchers[this.burstType]?.display) return burstDisplay(this);

        // PATTERN 1: Navratna Multi-Color Crackle Peony ("Chit-Chit" finale)
        if (this.burstType === 'navratna_crackle') {
            const count = Math.floor(95 * s);
            for (let i = 0; i < count; i++) {
                const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.08;
                const spd = (3.8 + Math.random() * 8.8) * s;
                const col = DIWALI_COLORS[i % DIWALI_COLORS.length];
                emitSpark(
                    this.x, this.y,
                    Math.cos(ang) * spd, Math.sin(ang) * spd,
                    col, 2.5, 0.014 + Math.random() * 0.01, 0.09, 0.975,
                    { crackle: i % 3 === 0, strobe: i % 2 === 0 }
                );
            }
            setTimeout(() => audio.playChitChitCluster(18, 0.75), 240);
        }

        // PATTERN 2: Satrangi Concentric Double Rings + Strobe Core
        else if (this.burstType === 'satrangi_rings') {
            const outerCount = Math.floor(54 * s);
            for (let i = 0; i < outerCount; i++) {
                const ang = (Math.PI * 2 * i) / outerCount;
                const spd = 9.2 * s;
                emitSpark(
                    this.x, this.y,
                    Math.cos(ang) * spd, Math.sin(ang) * spd,
                    this.color, 2.6, 0.015, 0.07, 0.972,
                    { strobe: true }
                );
            }
            const innerCount = Math.floor(36 * s);
            for (let i = 0; i < innerCount; i++) {
                const ang = (Math.PI * 2 * i) / innerCount + 0.08;
                const spd = 5.4 * s;
                emitSpark(
                    this.x, this.y,
                    Math.cos(ang) * spd, Math.sin(ang) * spd,
                    this.secondaryColor, 2.3, 0.016, 0.07, 0.972,
                    { crackle: i % 2 === 0 }
                );
            }
            setTimeout(() => audio.playChitChitCluster(14, 0.65), 280);
        }

        // PATTERN 3: Royal Golden Brocade Willow (Long weeping trails)
        else if (this.burstType === 'golden_willow') {
            const count = Math.floor(80 * s);
            for (let i = 0; i < count; i++) {
                const ang = Math.random() * Math.PI * 2;
                const spd = (2.5 + Math.random() * 8.2) * s;
                const col = i % 4 === 0 ? '#FFF3B0' : (i % 2 === 0 ? '#FFD700' : '#FF9933');
                emitSpark(
                    this.x, this.y,
                    Math.cos(ang) * spd, Math.sin(ang) * spd,
                    col, 2.4, 0.008 + Math.random() * 0.006, 0.14, 0.982,
                    { crackle: i % 5 === 0 }
                );
            }
            setTimeout(() => audio.playChitChitCluster(12, 0.85), 350);
        }

        // PATTERN 4: Kundan Palm Burst (Thick golden fronds + jewel pistils)
        else if (this.burstType === 'kundan_palm') {
            const branches = 10;
            for (let b = 0; b < branches; b++) {
                const baseAng = (Math.PI * 2 * b) / branches + (Math.random() - 0.5) * 0.15;
                for (let k = 1; k <= 8; k++) {
                    const spd = (k * 1.25) * s;
                    emitSpark(
                        this.x, this.y,
                        Math.cos(baseAng) * spd + (Math.random() - 0.5) * 0.5,
                        Math.sin(baseAng) * spd + (Math.random() - 0.5) * 0.5,
                        k > 6 ? this.color : '#FFD700',
                        3.0 - k * 0.15,
                        0.013,
                        0.11,
                        0.976,
                        { crackle: k === 8 }
                    );
                }
            }
            setTimeout(() => audio.playChitChitCluster(14, 0.6), 260);
        }

        // PATTERN 5: Diwali Sky Chakra (Spiral Pinwheel Galaxy)
        else if (this.burstType === 'diwali_chakra') {
            const arms = 6;
            const perArm = Math.floor(16 * s);
            for (let a = 0; a < arms; a++) {
                const armColor = DIWALI_COLORS[(a * 2) % DIWALI_COLORS.length];
                for (let j = 0; j < perArm; j++) {
                    const frac = j / perArm;
                    const ang = (Math.PI * 2 * a) / arms + frac * 1.6;
                    const spd = (2.5 + frac * 8.5) * s;
                    emitSpark(
                        this.x, this.y,
                        Math.cos(ang) * spd, Math.sin(ang) * spd,
                        armColor, 2.4, 0.014, 0.08, 0.975,
                        { strobe: j % 2 === 0, crackle: j === perArm - 1 }
                    );
                }
            }
            setTimeout(() => audio.playChitChitCluster(15, 0.7), 250);
        }

        // NEW: Greeting text written in sparks
        else if (this.burstType === 'greeting') {
            if (typeof window._greetingIdx === 'undefined') window._greetingIdx = 0;
            const g = GREETINGS[(window._greetingIdx++) % GREETINGS.length];
            const pts = getGreetingPoints(g);
            const W = Math.min(width * 0.88, 600);
            const halfW = W / 2;
            const cx = Math.max(halfW + 8, Math.min(width - halfW - 8, this.x));
            const cy = Math.max(90, this.y);
            shockwaves.push(new Shockwave(cx, cy, 150 * s, g.cols[0]));
            for (let i = 0; i < pts.length; i++) {
                const col = g.cols[i % 3 === 0 ? 1 : 0];
                emitSpark(cx, cy, (pts[i].x * W) / 17, (pts[i].y * W) / 17, col, 3.6, 0.0082, 0.01, 0.945,
                    { strobe: i % 6 === 0, crackle: i % 40 === 0 });
            }
            for (let i = 0; i < 24; i++) {
                const ang = Math.random() * Math.PI * 2;
                const spd = 3 + Math.random() * 6;
                emitSpark(cx, cy, Math.cos(ang) * spd, Math.sin(ang) * spd, '#FFF3B0', 2, 0.03, 0.05, 0.95);
            }
            setTimeout(() => audio.playChitChitCluster(16, 0.9), 900);
        }

        // NEW: Heart
        else if (this.burstType === 'heart') {
            for (let layer = 0; layer < 2; layer++) {
                const k = (layer === 0 ? 0.46 : 0.25) * s;
                const col = layer === 0 ? '#F43F5E' : '#FFD700';
                const n = Math.floor((layer === 0 ? 68 : 40) * s);
                for (let i = 0; i < n; i++) {
                    const t = (i / n) * Math.PI * 2;
                    const hx = 16 * Math.pow(Math.sin(t), 3);
                    const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
                    emitSpark(this.x, this.y, hx * k, hy * k, col, 2.7, 0.016, 0.012, 0.965, { strobe: layer === 1, crackle: i % 9 === 0 });
                }
            }
            setTimeout(() => audio.playChitChitCluster(10, 0.6), 300);
        }

        // NEW: Ganga-Jamuna (saffron + green halves)
        else if (this.burstType === 'ganga_jamuna') {
            const n = Math.floor(104 * s);
            for (let i = 0; i < n; i++) {
                const ang = (Math.PI * 2 * i) / n;
                const spd = (4.8 + Math.random() * 4.6) * s;
                const col = i < n / 2 ? '#FF9933' : '#10B981';
                emitSpark(this.x, this.y, Math.cos(ang) * spd, Math.sin(ang) * spd, col, 2.6, 0.015, 0.07, 0.972, { strobe: i % 3 === 0, crackle: i % 8 === 0 });
            }
            setTimeout(() => audio.playChitChitCluster(12, 0.7), 280);
        }

        // NEW: Crossette (each star splits into 4)
        else if (this.burstType === 'crossette') {
            const n = Math.floor(18 * s);
            for (let i = 0; i < n; i++) {
                const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.1;
                const spd = (6 + Math.random() * 2.2) * s;
                emitSpark(this.x, this.y, Math.cos(ang) * spd, Math.sin(ang) * spd, i % 2 ? '#FFD700' : this.color, 3.0, 0.012, 0.06, 0.975, { cross: 0.5 });
            }
            setTimeout(() => audio.playChitChitCluster(22, 0.7), 520);
        }

        // NEW: Double break (second burst a moment later)
        else if (this.burstType === 'double_break') {
            const bx = this.x, by = this.y, col2 = this.secondaryColor;
            const n = Math.floor(70 * s);
            for (let i = 0; i < n; i++) {
                const ang = (Math.PI * 2 * i) / n;
                const spd = (3 + Math.random() * 6) * s;
                emitSpark(bx, by, Math.cos(ang) * spd, Math.sin(ang) * spd, this.color, 2.6, 0.015, 0.08, 0.974, { strobe: i % 2 === 0 });
            }
            setTimeout(() => {
                audio.playBurstBoom(0.65 * s);
                setFlashColor(col2);
                screenFlash = Math.min(0.8, screenFlash + 0.25);
                shockwaves.push(new Shockwave(bx, by, 120 * s, col2));
                for (let i = 0; i < 60; i++) {
                    const ang = (Math.PI * 2 * i) / 60;
                    emitSpark(bx, by, Math.cos(ang) * 7.5 * s, Math.sin(ang) * 7.5 * s, col2, 2.5, 0.016, 0.07, 0.972, { crackle: i % 4 === 0 });
                }
                for (let i = 0; i < 30; i++) {
                    const ang = Math.random() * Math.PI * 2;
                    const spd = (1.5 + Math.random() * 3.5) * s;
                    emitSpark(bx, by, Math.cos(ang) * spd, Math.sin(ang) * spd, '#FFF3B0', 2.2, 0.018, 0.06, 0.972, { strobe: true });
                }
                audio.playChitChitCluster(12, 0.6);
            }, 380);
        }

        // NEW: Saturn (ball of stars + tilted ring)
        else if (this.burstType === 'saturn_ring') {
            for (let i = 0; i < 34; i++) {
                const ang = Math.random() * Math.PI * 2;
                const spd = (1.5 + Math.random() * 4) * s;
                emitSpark(this.x, this.y, Math.cos(ang) * spd, Math.sin(ang) * spd, this.color, 2.5, 0.015, 0.05, 0.97);
            }
            const tilt = -0.45, ct = Math.cos(tilt), st = Math.sin(tilt);
            for (let i = 0; i < 60; i++) {
                const th = (Math.PI * 2 * i) / 60;
                const vx = Math.cos(th) * 9.5 * s, vy = Math.sin(th) * 9.5 * s * 0.26;
                emitSpark(this.x, this.y, vx * ct - vy * st, vx * st + vy * ct, this.secondaryColor, 2.7, 0.014, 0.035, 0.972, { strobe: i % 2 === 0 });
            }
            setTimeout(() => audio.playChitChitCluster(10, 0.6), 300);
        }

        // NEW: Spider comets (long-tailed streakers)
        else if (this.burstType === 'spider_comets') {
            const n = Math.floor(13 * s);
            for (let i = 0; i < n; i++) {
                const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.25;
                const spd = (5 + Math.random() * 3.5) * s;
                emitSpark(this.x, this.y, Math.cos(ang) * spd, Math.sin(ang) * spd, i % 2 ? '#FFF3B0' : '#FFD700', 3.4, 0.0105, 0.1, 0.982, { tail: true, crackle: true });
            }
            setTimeout(() => audio.playChitChitCluster(14, 0.8), 700);
        }

        // NEW: Silver glitter (ice-white strobe)
        else if (this.burstType === 'silver_glitter') {
            const n = Math.floor(110 * s);
            const cols = ['#E0F2FE', '#FFFFFF', '#BAE6FD'];
            for (let i = 0; i < n; i++) {
                const ang = Math.random() * Math.PI * 2;
                const spd = (2 + Math.random() * 7.5) * s;
                emitSpark(this.x, this.y, Math.cos(ang) * spd, Math.sin(ang) * spd, cols[i % 3], 2.3, 0.011, 0.05, 0.975, { strobe: true, crackle: i % 2 === 0 });
            }
            setTimeout(() => audio.playChitChitCluster(30, 1.2), 250);
        }

        // PATTERN 6: Chit-Chit Crackling Crossette Storm
        else {
            const count = Math.floor(72 * s);
            for (let i = 0; i < count; i++) {
                const ang = Math.random() * Math.PI * 2;
                const spd = (3.5 + Math.random() * 7.8) * s;
                const col = DIWALI_COLORS[Math.floor(Math.random() * DIWALI_COLORS.length)];
                emitSpark(
                    this.x, this.y,
                    Math.cos(ang) * spd, Math.sin(ang) * spd,
                    col, 2.7, 0.018 + Math.random() * 0.01, 0.08, 0.97,
                    { crackle: true, strobe: true }
                );
            }
            setTimeout(() => audio.playChitChitCluster(26, 0.95), 180);
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.fillStyle = '#FFFBEB';
        ctx.beginPath();
        ctx.arc(this.x, this.y, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}
