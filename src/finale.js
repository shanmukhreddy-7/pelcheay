// The four original lamps form a playable sequence. Extra lamps are for free play.
const campus = {
    blocks: new Map(),
    names: ['GANGA', 'SR BLOCK', 'CV RAMAN', 'VEDAVATHI'],
    colors: ['#ffb84d', '#54f0ff', '#ff79b7', '#bc98ff'],
    patterns: ['golden_willow', 'helix', 'lotus', 'saturn_ring'],
    order: [],
    tick: -1,
    status: document.getElementById('campusStatus'),

    reset() {
        this.order.length = 0;
        this.tick = -1;
        this.status.textContent = 'Light 4 diyas for the campus finale';
    },

    light(id) {
        if (id === undefined || this.order.includes(id)) return;
        this.order.push(id);
        this.status.textContent = this.names[id] + ' lit · ' + this.order.length + ' / 4';
        if (this.order.length === 4) {
            this.status.textContent = 'Happy Diwali! · Campus finale';
            this.tick = 0;
        }
    },

    advance() {
        if (this.tick < 0) return;
        // Keep the show in simulation time so reset cancels pending launches.
        if (this.tick % 35 === 0) {
            const id = this.order[this.tick / 35];
            const block = this.blocks.get(this.names[id]);
            if (!block) return;
            const type = this.patterns[id];
            const target = Math.min(height * .2, block.y - 35);
            audio.playTubeThump();
            if (type === 'helix' || type === 'lotus') {
                launchDisplay({type, x:block.x, y:block.y + 32}, 0, target);
            } else {
                const frames = Math.min(48, Math.floor(Math.sqrt((block.y - target) / .08)));
                const vx = (width / 2 - block.x) * .36 / frames;
                const vy = (target - block.y) / frames - .04 * (frames - 1);
                const shell = new AerialShell(block.x, block.y, vx, vy, target, .8, type);
                shell.color = this.colors[id];
                aerialShells.push(shell);
            }
        }
        if (++this.tick >= 140) {
            this.tick = -1;
            this.status.textContent = 'Campus lit! · Reset to play again';
        }
    },

    draw(c) {
        c.save();
        for (const id of this.order) {
            const b = this.blocks.get(this.names[id]);
            if (!b) continue;
            const color = this.colors[id];
            c.shadowColor = color;
            c.shadowBlur = 8;
            c.fillStyle = color;
            c.fillRect(b.x - b.width / 2, b.y - 2, b.width, 2);
            for (let i = 0; i <= 16; i++) {
                const x = b.x + b.width * (i / 16 - .5);
                const y = b.y - 14 + 9 * Math.abs(Math.sin(i * Math.PI / 8));
                c.beginPath();
                c.arc(x, y, i % 2 ? 1.6 : 2.2, 0, Math.PI * 2);
                c.fill();
            }
        }
        c.restore();
    }
};
