/**
 * ============================================================================
 * 7. RENDERING COURTYARD, RANGOLI MANDALA & PHULJHARI SPARKLER
 * ============================================================================
 */
// Real-Time Dynamic Point-Light Emissive Pass:
// Illuminates courtyard ground tiles, horizon, and night sky realistically in dark rooms
// Soft lights tolerate a lower resolution than the skyline and spark trails.
const lightMap = document.createElement('canvas');
const lights = lightMap.getContext('2d');
function drawDynamicSceneLighting() {
    const w = Math.ceil(width / 5), h = Math.ceil(height / 5);
    if (lightMap.width !== w || lightMap.height !== h) {
        lightMap.width = w;
        lightMap.height = h;
    }
    lights.setTransform(w / width, 0, 0, h / height, 0, 0);
    lights.clearRect(0, 0, width, height);
    paintLights(lights);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.drawImage(lightMap, 0, 0, width, height);
    ctx.restore();
}

function paintLights(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    // 1. Phuljhari pointer light bubble (dynamic warm light follows touch/mouse)
    if (pointer.active) {
        const rad = 230;
        const g = ctx.createRadialGradient(pointer.x, pointer.y, 4, pointer.x, pointer.y, rad);
        g.addColorStop(0, 'rgba(255, 225, 120, 0.35)');
        g.addColorStop(0.4, 'rgba(255, 140, 20, 0.14)');
        g.addColorStop(1, 'rgba(255, 60, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, rad, 0, Math.PI * 2);
        ctx.fill();
    }

    // 2. Active courtyard items: Diyas, Anaar, Chakri, Surya Chakra, Colour Fountain, Wala
    for (const item of items) {
        if (item.state === 'active') {
            if (item.type === 'diya') {
                const flicker = 1 + Math.sin(item.flameFlicker * 1.5) * 0.08;
                const r = 160 * flicker;
                const g = ctx.createRadialGradient(item.x + 18, item.y - 12, 2, item.x, item.y, r);
                g.addColorStop(0, 'rgba(255, 190, 60, 0.35)');
                g.addColorStop(0.45, 'rgba(255, 100, 10, 0.12)');
                g.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(item.x + 18, item.y - 12, r, 0, Math.PI * 2);
                ctx.fill();
            } else if (item.type === 'anaar' || item.type === 'colour_fountain') {
                const r = 320;
                const col = item.type === 'colour_fountain' && item.fountainColors ? hexToRgb(item.fountainColors[1]) : '255, 180, 50';
                const g = ctx.createRadialGradient(item.x, item.y - 45, 10, item.x, item.y - 45, r);
                g.addColorStop(0, `rgba(${col}, 0.55)`);
                g.addColorStop(0.4, `rgba(${col}, 0.18)`);
                g.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(item.x, item.y - 45, r, 0, Math.PI * 2);
                ctx.fill();
            } else if (item.type === 'chakri' || item.type === 'surya_chakra') {
                const r = item.type === 'surya_chakra' ? 300 : 220;
                const g = ctx.createRadialGradient(item.x, item.y, 4, item.x, item.y, r);
                g.addColorStop(0, 'rgba(255, 230, 80, 0.45)');
                g.addColorStop(0.5, 'rgba(255, 120, 10, 0.15)');
                g.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(item.x, item.y, r, 0, Math.PI * 2);
                ctx.fill();
            } else if (item.isWala() && item.lastBlastX !== undefined) {
                const r = 190;
                const g = ctx.createRadialGradient(item.lastBlastX, item.lastBlastY, 2, item.lastBlastX, item.lastBlastY, r);
                g.addColorStop(0, 'rgba(255, 245, 160, 0.6)');
                g.addColorStop(0.5, 'rgba(255, 110, 20, 0.2)');
                g.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(item.lastBlastX, item.lastBlastY, r, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    // 3. Aerial shell explosion glow onto the sky and courtyard below
    for (const shell of aerialShells) {
        if (!shell.done && shell.burstType) {
            const rad = 360 * (shell.shellSize || 1);
            const col = hexToRgb(shell.color || '#FFD700');
            const g = ctx.createRadialGradient(shell.x, shell.y, 8, shell.x, shell.y, rad);
            g.addColorStop(0, `rgba(${col}, 0.38)`);
            g.addColorStop(0.55, `rgba(${col}, 0.10)`);
            g.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(shell.x, shell.y, rad, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    ctx.restore();
}

function drawBackgroundAndCourtyard(litDiyaCount) {
    // Pure Light Celebration: Room illumination grows with every lit Diya & Cracker (Zero Smoke)
    const ambientBoost = Math.min(1, (litDiyaCount * 0.12) + (sparks.length * 0.0018) + screenFlash);

    paintNight(width, height, floorY);
    ctx.drawImage(night,0,0);
    campus.draw(ctx);
    // Screen Flash overlay from Sutli Bomb / Sky bursts
    if (screenFlash > 0.01) {
        ctx.fillStyle = `rgba(${screenFlashColor}, ${screenFlash * 0.35})`;
        ctx.fillRect(0, 0, width, height);
        // light spilling across the courtyard floor in the colour of the burst
        const fg = ctx.createLinearGradient(0, floorY, 0, height);
        fg.addColorStop(0, `rgba(${screenFlashColor}, ${screenFlash * 0.22})`);
        fg.addColorStop(1, `rgba(${screenFlashColor}, ${screenFlash * 0.05})`);
        ctx.fillStyle = fg;
        ctx.fillRect(0, floorY, width, height - floorY);
        screenFlash *= 0.86;
    }

    // Courtyard Horizon Divider Line
    ctx.strokeStyle = `rgba(255, 180, 40, ${0.18 + ambientBoost * 0.25})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(width, floorY);
    ctx.stroke();

    // Subtle Traditional Floor Rangoli Mandala in Center of Courtyard
    ctx.save();
    ctx.translate(width / 2, floorY + (height - floorY) * 0.42);
    ctx.scale(1, 0.42);
    const rangoliAlpha = 0.12 + ambientBoost * 0.22;
    ctx.strokeStyle = `rgba(255, 190, 40, ${rangoliAlpha})`;
    ctx.lineWidth = 2;

    for (let i = 0; i < 12; i++) {
        ctx.rotate(Math.PI / 6);
        ctx.beginPath();
        ctx.ellipse(48, 0, 32, 14, 0, 0, Math.PI * 2);
        ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 88, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
}

function drawLivePhuljhari() {
    const x = pointer.x;
    const y = pointer.y;
    const vx = pointer.vx || 0;
    const vy = pointer.vy || 0;
    const speed = Math.hypot(vx, vy);

    // 1. Dynamic continuous sparks from tip
    const baseCount = speed > 3 ? 4 : 2;
    for (let i = 0; i < baseCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.2 + Math.random() * 3.8;
        emitSpark(
            x,
            y,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd,
            Math.random() > 0.3 ? '#FFD700' : '#FFFBEB',
            1.5,
            0.075,
            0.08
        );
    }

    // 2. Trailing inertia sparks left in the wake when moving (Phuljhari Trail Effect)
    if (speed > 1.2) {
        const trailSparks = Math.min(5, Math.floor(speed * 0.45));
        for (let i = 0; i < trailSparks; i++) {
            const frac = Math.random();
            const tx = x - vx * frac + (Math.random() - 0.5) * 4;
            const ty = y - vy * frac + (Math.random() - 0.5) * 4;
            const spread = (Math.random() - 0.5) * 1.8;
            emitSpark(
                tx,
                ty,
                -vx * 0.15 + spread,
                -vy * 0.15 + spread + 0.5, // slight downward gravity
                Math.random() > 0.4 ? '#FFE082' : '#FFB703',
                1.2 + Math.random() * 0.8,
                0.085 + Math.random() * 0.04,
                0.06
            );
        }
    }

    if (audio.ctx?.state === 'running' && Math.random() < 0.22) {
        audio.playSparkPop(3600 + Math.random() * 600, 0.016);
    }

    ctx.save();
    // Hand-held Phuljhari stem
    ctx.strokeStyle = '#9CA3AF';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 28, y + 28);
    ctx.lineTo(x, y);
    ctx.stroke();

    // Glowing tip halo
    const haloRadius = 42 + Math.min(14, speed * 1.5);
    const g = ctx.createRadialGradient(x, y, 1, x, y, haloRadius);
    g.addColorStop(0, 'rgba(255, 250, 210, 0.95)');
    g.addColorStop(0.35, 'rgba(255, 180, 0, 0.45)');
    g.addColorStop(1, 'rgba(255, 100, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, haloRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

/**
 * ============================================================================
 * 8. MAIN ANIMATION LOOP
 * ============================================================================
 */
const stepMs = 1000 / 60;
let lastFrame = 0, accumulated = 0, frameCost = stepMs;

function advanceSimulation() {
    campus.advance();
    for (const item of items) {
        if (item.state !== 'done') item.update();
    }
    for (let i = aerialShells.length - 1; i >= 0; i--) {
        aerialShells[i].update();
        if (aerialShells[i].done) aerialShells.splice(i, 1);
    }
    for (let i = shockwaves.length - 1; i >= 0; i--) {
        shockwaves[i].update();
        if (shockwaves[i].alpha <= 0) shockwaves.splice(i, 1);
    }
    // Keep fresh effects when several batteries fire together.
    const excess = sparks.length - sparkBudget;
    if (excess > 0) {
        for (let i = 0; i < excess && recycledSparks.length < 2400; i++) {
            recycledSparks.push(sparks[i]);
        }
        sparks.splice(0, excess);
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
        const spark = sparks[i];
        spark.update();
        if (spark.alpha <= 0) {
            sparks[i] = sparks[sparks.length - 1];
            sparks.pop();
            if (recycledSparks.length < 2400) recycledSparks.push(spark);
        }
    }
}

function animate(now = performance.now()) {
    requestAnimationFrame(animate);
    const elapsed = lastFrame ? now - lastFrame : stepMs;
    lastFrame = now;
    // Run fixed physics ticks, with at most one catch-up tick after a slow frame.
    accumulated = Math.min(2 * stepMs, accumulated + Math.max(0, elapsed));
    if (accumulated < stepMs - .5) return;
    const maxBudget = width < 640 ? 1500 : 2400;
    sparkBudget = Math.min(maxBudget, Math.max(750, Math.round(maxBudget * stepMs / frameCost)));
    const start = performance.now();
    do {
        advanceSimulation();
        accumulated -= stepMs;
    } while (accumulated >= stepMs - .5);

    // Count active Diyas for real-time room brightness
    let litDiyas = 0;
    for (let i = items.length - 1; i >= 0; i--) {
        if (items[i].type === 'diya' && items[i].state === 'active') litDiyas++;
        if (items[i].state === 'done') items.splice(i, 1);
    }

    drawBackgroundAndCourtyard(litDiyas);
    drawDynamicSceneLighting();

    // Update & Render Items (Diyas & Crackers)
    for (const item of items) {
        if (item.dragging) {
            ctx.save();
            ctx.globalAlpha = 0.8;
            item.draw(ctx);
            ctx.restore();
        } else {
            item.draw(ctx);
        }
    }
    if (dropPreview || (dragItem && dragMoved)) {
        const px = dropPreview ? dropPreview.x : dragItem.x;
        const py = dropPreview ? dropPreview.y : dragItem.y;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 215, 0, 0.55)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.ellipse(px, py + 4, 30, 11, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    // Update & Render Shockwaves, Aerial Shells, and Sparks with Additive Blending
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const shell of aerialShells) shell.draw(ctx);
    for (const wave of shockwaves) wave.draw(ctx);
    ctx.save();
    for (const spark of sparks) spark.draw(ctx);
    ctx.restore();
    drawLivePhuljhari();
    ctx.restore();

    const cost = Math.max(stepMs, performance.now() - start, elapsed < 100 ? elapsed : 0);
    frameCost += (cost - frameCost) * .1;
}

window.addEventListener('DOMContentLoaded', () => {
    resizeCanvas();
    populateDefaultCourtyard();
    updateDockFade();
    startSound();
    animate();
});
// Re-align once fonts/styles have settled so the dock height is exact
window.addEventListener('load', () => {
    if (!layoutDirty) populateDefaultCourtyard();
    updateDockFade();
});

// Dark-room comfort: keep the screen awake and dim the UI when idle
(async () => {
    try { if ('wakeLock' in navigator) await navigator.wakeLock.request('screen'); } catch (e) {}
})();
document.addEventListener('visibilitychange', async () => {
    // keep sound in step with the frozen animation while the tab is hidden
    if (document.hidden) audio.ctx?.suspend().catch(syncSoundButton);
    else startSound();
    if (document.visibilityState === 'visible') {
        try { if ('wakeLock' in navigator) await navigator.wakeLock.request('screen'); } catch (e) {}
    }
});
let idleTimer = null;
function wakeUI() {
    document.documentElement.classList.remove('ui-dim');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => document.documentElement.classList.add('ui-dim'), 6000);
}
['pointerdown', 'pointermove', 'touchstart', 'keydown'].forEach(ev => window.addEventListener(ev, wakeUI, { passive: true }));
wakeUI();
