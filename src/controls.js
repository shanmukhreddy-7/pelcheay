/**
 * ============================================================================
 * 5. INITIAL FESTIVE COURTYARD SCENE (Responsive Across Mobile, Tablet & PC)
 * ============================================================================
 */
function populateDefaultCourtyard() {
    resizeCanvas();
    campus.reset();
    userHasIgnitedFirstCracker = false;
    updateTutorialContext();
    items.length = 0;
    aerialShells.length = 0;
    sparks.length = 0;
    shockwaves.length = 0;
    layoutDirty = false;
    if (audio.stopTrains) audio.stopTrains();

    // Usable courtyard band: between the horizon and the top of the dock
    const areaTop = floorY + 30;
    const areaBottom = getDockTop() - 12;
    const span = Math.max(32, areaBottom - areaTop);

    // Two clean rows: crackers on one shared baseline, diyas on a lower baseline in the gaps between crackers
    const crackerBase = areaTop + span * (height <= 530 ? 0.33 : 0.52);
    const diyaY = Math.min(areaBottom - 16, areaTop + span * 0.9);

    const rowW = Math.min(width * 0.94, 780);
    const colW = rowW / 5;
    const cx = width / 2;

    // [type, baseline offset so every cracker's bottom sits on the same line]
    const crackers = [
        ['helix', 0],
        ['anaar', 0],
        ['lotus', 0],
        ['rocket', -28],
        ['meteor', 0]
    ];
    crackers.forEach(([type, off], i) => {
        items.push(new DiwaliItem(type, cx + (i - 2) * colW, crackerBase + off, true));
    });

    for (let j = 0; j < 4; j++) {
        const diya = new DiwaliItem('diya', cx + (j - 1.5) * colW - 1, diyaY, true);
        diya.campusId = j;
        items.push(diya);
    }

    items.sort((a, b) => a.y - b.y);
}

/**
 * ============================================================================
 * 6. MOBILE-FRIENDLY INTERACTION & INPUT HANDLERS
 * Enlarged mobile touch hitboxes + swipe-to-ignite so mobile feels effortless!
 * ============================================================================
 */
function checkFuseProximity(px, py, pressed = true) {
    for (const item of items) {
        if (item.state === 'unlit') {
            if (item.campusId !== undefined && !pressed) continue;
            const tip = item.getFuseTip();
            const distTip = Math.hypot(px - tip.x, py - tip.y);
            const distBody = Math.hypot(px - item.x, py - (item.y - 12));

            // Enhanced detection for garland threads (wala100 / wala1000):
            // Users naturally swipe or bring the phuljhari anywhere along the hanging garland line
            let threadHit = false;
            if (item.threadLen > 0) {
                const topY = item.y - item.threadLen;
                if (px >= item.x - 24 && px <= item.x + 24 && py >= topY - 14 && py <= item.y + 18) {
                    threadHit = true;
                }
            }

            // Generous ignition radius: 48px on tip, body contact, or thread intersection
            if (distTip < (pressed ? 52 : 32) || (activeTool === 'sparkler' && (distBody < 48 || threadHit)) || (pressed && threadHit)) {
                item.igniteFuse();
            }
        }
    }
}

// Place a new cracker / diya on the courtyard floor
function placeItem(tool, x, y) {
    if (tool === 'sparkler' || !(y > floorY - 40 && y < getDockTop() - 6)) return false;
    layoutDirty = true;
    items.push(new DiwaliItem(tool, x, y));
    items.sort((a, b) => a.y - b.y);
    for (let i = 0; i < 8; i++) {
        const ang = Math.random() * Math.PI * 2;
        emitSpark(x, y, Math.cos(ang) * 2, Math.sin(ang) * 1.5, '#FFD700', 1.6, 0.06);
    }
    return true;
}

// Nearest unlit item under the pointer (fuse tip or body)
function pickItem(x, y) {
    let best = null, bd = Infinity;
    for (const item of items) {
        if (item.state !== 'unlit') continue;
        const tip = item.getFuseTip();
        const dTip = Math.hypot(x - tip.x, y - tip.y);
        const dBody = Math.hypot(x - item.x, y - (item.y - 14));
        if (dTip < 54 || dBody < 46) {
            const d = Math.min(dTip, dBody);
            if (d < bd) { bd = d; best = item; }
        }
    }
    return best;
}

// Drag state for moving items already in the courtyard
let dragCand = null, dragItem = null, dragMoved = false, dragStartX = 0, dragStartY = 0, dragOffX = 0, dragOffY = 0;
let dropPreview = null;

function handlePointerDown(x, y) {
    audio.init();
    pointer.x = x;
    pointer.y = y;
    pointer.active = true;

    // 1. Pressing an unlit cracker/diya: a tap lights it, a drag moves it (decided on release / movement)
    const hit = pickItem(x, y);
    if (hit) {
        dragCand = hit;
        dragMoved = false;
        dragStartX = x; dragStartY = y;
        dragOffX = hit.x - x; dragOffY = hit.y - y;
        return;
    }

    // 2. If user has selected a Diya or Cracker from the dock, place it on the floor
    placeItem(activeTool, x, y);
}

function handlePointerUp(x, y) {
    const cand = dragCand;
    if (!cand) return;
    dragCand = null;
    if (dragMoved) {
        cand.dragging = false;
        dragItem = null;
        document.body.classList.remove('dragging-item');
        document.getElementById('dockScroll').classList.remove('drop-delete');
        if (y > getDockTop() - 6) {
            // dropped back onto the dock: remove it
            for (let i = 0; i < 10; i++) {
                const ang = Math.random() * Math.PI * 2;
                emitSpark(cand.x, cand.y, Math.cos(ang) * 2.5, Math.sin(ang) * 2, '#FFD700', 1.6, 0.06);
            }
            if (cand.campusId === undefined) cand.state = 'done';
            else {
                cand.x = dragStartX + dragOffX;
                cand.y = dragStartY + dragOffY;
            }
        } else {
            if (cand.threadLen) {
                cand.threadLen = Math.max(40, Math.min(WALA_SPECS[cand.type].len, cand.y - 76));
            }
            items.sort((a, b) => a.y - b.y);
        }
        dragMoved = false;
    } else if (cand.state === 'unlit') {
        layoutDirty = true;
        cand.igniteFuse();
    }
}

function handlePointerMove(x, y, pressed = true) {
    const dx = x - pointer.x;
    const dy = y - pointer.y;
    pointer.vx = dx;
    pointer.vy = dy;
    pointer.x = x;
    pointer.y = y;
    pointer.active = true;

    if (dragCand) {
        if (!dragMoved && Math.hypot(x - dragStartX, y - dragStartY) > 10) {
            dragMoved = true;
            dragItem = dragCand;
            dragItem.dragging = true;
            layoutDirty = true;
            document.body.classList.add('dragging-item');
        }
        if (dragMoved) {
            const ny = y + dragOffY;
            dragItem.x = Math.max(24, Math.min(width - 24, x + dragOffX));
            dragItem.y = Math.max(floorY + 10, Math.min(height - 20, ny));
            document.getElementById('dockScroll').classList.toggle('drop-delete', y > getDockTop() - 6);
        }
        return;
    }

    // Hover moves the sparkler. Only a deliberate sweep should light fuses.
    if (pressed && activeTool === 'sparkler' && !dockDragState) checkFuseProximity(x, y);
}

canvas.addEventListener('mousedown', (e) => handlePointerDown(e.clientX, e.clientY));
canvas.addEventListener('mousemove', (e) => handlePointerMove(e.clientX, e.clientY, (e.buttons & 1) === 1));

canvas.addEventListener('touchstart', (e) => {
    if (e.cancelable) e.preventDefault();
    if (e.touches.length > 0) {
        handlePointerDown(e.touches[0].clientX, e.touches[0].clientY);
    }
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
    if (e.cancelable) e.preventDefault();
    if (e.touches.length > 0) {
        handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
    }
}, { passive: false });

const endTouch = (e) => {
    const t = e.changedTouches && e.changedTouches[0];
    if (t) handlePointerUp(t.clientX, t.clientY);
    else if (dragCand) handlePointerUp(pointer.x, pointer.y);
};
canvas.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); endTouch(e); }, { passive: false });
canvas.addEventListener('touchcancel', endTouch);
window.addEventListener('mouseup', (e) => handlePointerUp(e.clientX, e.clientY));

// Dynamic Onboarding & Context Guidance Hints
const tutorialPill = document.getElementById('tutorialPill');
const tutorialHintText = document.getElementById('tutorialHintText');
let userHasIgnitedFirstCracker = false;
let tutorialFadeTimeout = null;

function setTutorialHint(msg, keepVisible = false) {
    if (!tutorialPill || !tutorialHintText) return;
    tutorialHintText.textContent = msg;
    tutorialPill.style.opacity = '0.95';
    clearTimeout(tutorialFadeTimeout);
    if (!keepVisible) {
        tutorialFadeTimeout = setTimeout(() => {
            if (tutorialPill) tutorialPill.style.opacity = '0';
        }, 5500);
    }
}

function updateTutorialContext() {
    if (activeTool === 'sparkler') {
        setTutorialHint('Tap a firecracker to light it • Drag to move');
    } else {
        const names = {
            diya: 'Diya', chakri: 'Chakri', surya_chakra: 'Surya Chakra', anaar: 'Anaar',
            colour_fountain: 'Colour Fountain', butterfly: 'Butterfly', sutli: 'Sutli Bomb',
            rocket: 'Rocket', wala100: '100 Wala', wala1000: '1000 Wala', wala5000: '5000 Wala',
            wala10000: '10K Wala', shot12: '12 Shots', shot30: '30 Shots', shot60: '60 Shots', sky_mine: 'Sky Mine'
        };
        const toolName = launchers[activeTool]?.name || names[activeTool] || activeTool;
        setTutorialHint(`Tap courtyard floor to place ${toolName} • Touch with sparkler to light`);
    }
}

// Tool Dock Selection
const toolButtons = document.querySelectorAll('[data-tool]');
toolButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        audio.init();
        toolButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeTool = btn.getAttribute('data-tool');
        updateTutorialContext();
        const target = btn.offsetLeft - (dockScroll.clientWidth - btn.offsetWidth) / 2;
        dockScroll.scrollTo({ left: target, behavior: 'smooth' });
    });
});

// Dock scrolling: touch works natively; mouse gets drag + wheel; edge fades show more items
const dockScroll = document.getElementById('dockScroll');
function updateDockFade() {
    const max = dockScroll.scrollWidth - dockScroll.clientWidth;
    dockScroll.classList.toggle('fade-l', dockScroll.scrollLeft > 4);
    dockScroll.classList.toggle('fade-r', dockScroll.scrollLeft < max - 4);
}
dockScroll.addEventListener('scroll', updateDockFade, { passive: true });
dockScroll.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        dockScroll.scrollLeft += e.deltaY;
        e.preventDefault();
    }
}, { passive: false });
let dockDrag = false, dockMoved = false, dockStartX = 0, dockStartScroll = 0;
dockScroll.addEventListener('mousedown', (e) => {
    dockDrag = true; dockMoved = false;
    dockStartX = e.pageX; dockStartScroll = dockScroll.scrollLeft;
});
window.addEventListener('mousemove', (e) => {
    if (!dockDrag) return;
    const dx = e.pageX - dockStartX;
    if (Math.abs(dx) > 5) dockMoved = true;
    dockScroll.scrollLeft = dockStartScroll - dx;
});
window.addEventListener('mouseup', () => { dockDrag = false; });
dockScroll.addEventListener('click', (e) => {
    if (dockMoved) { e.stopPropagation(); e.preventDefault(); dockMoved = false; }
}, true);
updateDockFade();

// Drag a cracker / diya from the dock straight onto the courtyard
let dockDragState = null;
toolButtons.forEach(btn => {
    const tool = btn.getAttribute('data-tool');
    if (tool === 'sparkler') return;
    btn.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        dockDragState = { btn, tool, id: e.pointerId, sx: e.clientX, sy: e.clientY, active: false, ghost: null };
    });
});
function endDockDrag(e, drop) {
    const d = dockDragState;
    if (!d) return;
    dockDragState = null;
    dropPreview = null;
    if (d.ghost) {
        d.ghost.remove();
        if (drop && e && placeItem(d.tool, e.clientX, e.clientY)) {
            toolButtons.forEach(b => b.classList.remove('active'));
            d.btn.classList.add('active');
            activeTool = d.tool;
        }
        dockMoved = true;           // swallow the click that follows
        setTimeout(() => { dockMoved = false; }, 0);
    }
}
window.addEventListener('pointermove', (e) => {
    const d = dockDragState;
    if (!d || e.pointerId !== d.id) return;
    if (!d.active) {
        const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
        if (dy < -14 && Math.abs(dy) > Math.abs(dx) * 0.8) {
            d.active = true;
            dockDrag = false;       // stop mouse drag-scroll
            audio.init();
            const g = d.btn.cloneNode(true);
            g.removeAttribute('data-tool');
            g.classList.add('drag-ghost');
            g.style.width = d.btn.offsetWidth + 'px';
            g.style.height = d.btn.offsetHeight + 'px';
            document.body.appendChild(g);
            d.ghost = g;
        } else {
            return;
        }
    }
    d.ghost.style.transform = `translate(${e.clientX - d.ghost.offsetWidth / 2}px, ${e.clientY - d.ghost.offsetHeight * 0.7}px)`;
    const ok = e.clientY > floorY - 40 && e.clientY < getDockTop() - 6;
    dropPreview = ok ? { x: e.clientX, y: e.clientY } : null;
    if (e.cancelable) e.preventDefault();
}, { passive: false });
window.addEventListener('pointerup', (e) => { if (dockDragState && e.pointerId === dockDragState.id) endDockDrag(e, true); });
window.addEventListener('pointercancel', (e) => { if (dockDragState && e.pointerId === dockDragState.id) endDockDrag(e, false); });

// Sound Mute Toggle
const soundToggleBtn = document.getElementById('soundToggleBtn');
const soundOnIcon = document.getElementById('soundOnIcon');
const soundOffIcon = document.getElementById('soundOffIcon');
// A browser may keep Web Audio suspended until a trusted user gesture.
function syncSoundButton() {
    const enabled = !audio.muted;
    soundOnIcon.classList.toggle('hidden', !enabled);
    soundOffIcon.classList.toggle('hidden', enabled);
    soundToggleBtn.title = enabled ? 'Mute sound' : 'Enable sound';
    soundToggleBtn.setAttribute('aria-label', soundToggleBtn.title);
    soundToggleBtn.setAttribute('aria-pressed', String(enabled));
}

function startSound() {
    if (audio.muted || document.hidden) return;
    audio.init();
    syncSoundButton();
}

for (const event of ['pointerdown', 'touchend', 'keydown', 'click']) {
    window.addEventListener(event, e => {
        if (!soundToggleBtn.contains(e.target) && audio.ctx?.state !== 'running') startSound();
    }, {capture:true, passive:true});
}
soundToggleBtn.addEventListener('click', () => {
    audio.muted = !audio.muted;
    if (audio.muted) audio.stopTrains();
    else startSound();
    if (audio.masterLimiter) {
        audio.masterLimiter.gain.setTargetAtTime(audio.muted ? 0 : .88, audio.ctx.currentTime, .005);
        if (!audio.muted && audio.ctx.state === 'running') audio.playFuseHiss(.25, .055);
    }
    syncSoundButton();
});

document.getElementById('clearBtn').addEventListener('click', populateDefaultCourtyard);

// High-Resolution Screenshot (Full Screen with All Elements)
const screenshotBtn = document.getElementById('screenshotBtn');
if (screenshotBtn) {
    screenshotBtn.addEventListener('click', async () => {
        audio.init();
        wakeUI();

        // Temporarily hide the tutorial hint pill so it NEVER appears in the screenshot
        const pill = document.getElementById('tutorialPill');
        const prevDisplay = pill ? pill.style.display : '';
        if (pill) pill.style.display = 'none';

        try {
            let captured = null;
            if (typeof html2canvas === 'function') {
                try {
                    captured = await html2canvas(document.body, {
                        useCORS: true,
                        allowTaint: true,
                        backgroundColor: '#040203',
                        scale: Math.max(window.devicePixelRatio || 1, 2),
                        ignoreElements: (el) => {
                            if (!el) return false;
                            const id = (el.id || '').toLowerCase();
                            const cls = (typeof el.className === 'string' ? el.className : '').toLowerCase();
                            return id.includes('extension') || id.includes('driver') || id.includes('share-modal') ||
                                   cls.includes('extension') || cls.includes('driver') || cls.includes('share-modal');
                        },
                        onclone: (clonedDoc) => {
                            // 1. Ensure tutorial pill is completely removed from clone
                            const p = clonedDoc.getElementById('tutorialPill');
                            if (p) p.remove();

                            // 2. Preserve pitch-black body background
                            clonedDoc.body.style.backgroundColor = '#040203';

                            // 3. Render brass panels with crisp dark brass glassmorphism
                            const panels = clonedDoc.querySelectorAll('.brass-panel');
                            panels.forEach(el => {
                                el.style.backgroundColor = 'rgba(12, 7, 3, 0.90)';
                                el.style.backgroundImage = 'linear-gradient(135deg, rgba(28, 16, 7, 0.92), rgba(12, 7, 3, 0.95))';
                                el.style.borderColor = 'rgba(245, 158, 11, 0.45)';
                                el.style.boxShadow = '0 6px 24px rgba(0, 0, 0, 0.9)';
                                el.style.backdropFilter = 'none';
                            });

                            // 4. Ensure dock mask is clean
                            const dock = clonedDoc.getElementById('dockScroll');
                            if (dock) {
                                dock.style.webkitMaskImage = 'none';
                                dock.style.maskImage = 'none';
                            }
                        }
                    });
                } catch (h2cErr) {
                    console.warn('html2canvas DOM capture fallback to canvas:', h2cErr);
                    captured = canvas;
                }
            } else {
                captured = canvas;
            }

            // Restore tutorial pill visibility on the live page
            if (pill) pill.style.display = prevDisplay;

            // Camera shutter flash and chime
            setFlashColor('#FFFFFF');
            screenFlash = 0.35;
            if (audio.playDiyaLit) audio.playDiyaLit();

            captured.toBlob((blob) => {
                if (!blob) {
                    setTutorialHint('Screenshot capture failed');
                    setTimeout(() => updateTutorialContext(), 2500);
                    return;
                }
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                const now = new Date();
                const pad = (n) => String(n).padStart(2, '0');
                const ts = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
                a.download = `pelchey-${ts}.png`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                setTimeout(() => URL.revokeObjectURL(url), 2000);

                setTutorialHint('High-resolution screenshot saved');
                setTimeout(() => updateTutorialContext(), 3000);
            }, 'image/png');
        } catch (err) {
            if (pill) pill.style.display = prevDisplay;
            console.error('Screenshot error:', err);
            setTutorialHint('Screenshot capture failed');
            setTimeout(() => updateTutorialContext(), 2500);
        }
    });
}
