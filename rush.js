const board = document.querySelector('#board');
const start = document.querySelector('#start');
const hint = document.querySelector('#hint');
const score = document.querySelector('#score');
const time = document.querySelector('#time');
const best = document.querySelector('#best');
const recordKey = 'jwala.rush.best';
let record = 0;
try { record = Number(localStorage.getItem(recordKey)) || 0; } catch {}
best.textContent = record;

let deadline, timer, target, points, remaining;
const lamps = Array.from({length: 9}, (_, index) => {
    const lamp = document.createElement('button');
    lamp.className = 'lamp';
    lamp.disabled = true;
    lamp.innerHTML = '<span>' + (index + 1) + '</span>';
    lamp.addEventListener('click', () => hit(index));
    board.append(lamp);
    return lamp;
});

function nextLamp() {
    if (!remaining.length) {
        remaining = lamps.map((lamp, i) => {
            lamp.className = 'lamp';
            lamp.disabled = false;
            return i;
        });
    }
    const pick = Math.floor(Math.random() * remaining.length);
    target = remaining.splice(pick, 1)[0];
    lamps[target].classList.add('target');
    hint.textContent = 'Light lamp ' + (target + 1) + ' · Tap or press ' + (target + 1);
}

function tick() {
    const left = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
    time.textContent = left + 's';
    if (left) return true;
    clearInterval(timer);
    timer = null;
    lamps[target].classList.remove('target');
    lamps.forEach(lamp => lamp.disabled = true);
    hint.textContent = (points > record ? 'New personal best! ' : 'Time’s up! ') + 'Score: ' + points;
    if (points > record) {
        best.textContent = record = points;
        try { localStorage.setItem(recordKey, record); } catch {}
    }
    start.textContent = 'Play again';
    start.style.display = '';
    return false;
}

function hit(index) {
    if (!timer || !tick() || lamps[index].disabled) return;
    if (index === target) {
        points++;
        lamps[index].className = 'lamp lit';
        lamps[index].disabled = true;
        nextLamp();
    } else {
        points = Math.max(0, points - 1);
        hint.textContent = 'Miss! Aim for lamp ' + (target + 1);
    }
    score.textContent = points;
}

start.addEventListener('click', () => {
    start.style.display = 'none';
    score.textContent = points = 0;
    remaining = [];
    nextLamp();
    deadline = performance.now() + 30000;
    timer = setInterval(tick, 100);
    tick();
});

document.addEventListener('keydown', event => {
    if (!event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey && /^[1-9]$/.test(event.key)) {
        hit(Number(event.key) - 1);
    }
});
