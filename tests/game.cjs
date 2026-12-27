// Run with Node and Playwright against a local server or public deployment.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const url = process.argv[2] || 'http://localhost:8080/';

async function testGame(browser, width, height) {
    const page = await browser.newPage({viewport: {width, height}, hasTouch: true});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(12000);
    try {
        await page.goto(url);
        await page.waitForFunction(() => campus.blocks.size === 4);
        assert.equal(await page.locator('#soundToggleBtn').getAttribute('aria-pressed'), 'true');
        const tray = await page.locator('[data-tool]').evaluateAll(nodes => nodes.map(n => n.dataset.tool));
        assert.equal(new Set(tray).size, 23);
        assert.deepEqual(tray.slice(-6), ['lotus','helix','meteor','fan','candle','wheel']);
        const icons = await page.locator('img[data-display]').evaluateAll(images =>
            images.filter(image => image.complete && image.naturalWidth > 0).map(image => image.dataset.display));
        assert.deepEqual(icons, ['lotus', 'helix', 'meteor', 'fan', 'candle']);
        if (process.env.CAPTURE && width === 1280) {
            await page.evaluate(() => { dockScroll.scrollLeft = dockScroll.scrollWidth; });
            await page.screenshot({path: process.env.CAPTURE + '/launchers.jpg', quality: 93});
        }
        const order = [2, 0, 3, 1];
        for (const id of order) {
            const [x,y] = await page.evaluate(id => {
                const lamp = items.find(item => item.campusId === id);
                return [lamp.x, lamp.y - 3];
            }, id);
            await page.touchscreen.tap(x,y);
            await page.waitForFunction(id => campus.order.includes(id), id);
        }
        assert.deepEqual(await page.evaluate(() => campus.order), order);
        await page.waitForFunction(() => audio.ctx.state === 'running');
        await page.waitForFunction(() => campus.tick >= 108);
        if (process.env.CAPTURE) {
            await page.screenshot({path: process.env.CAPTURE + '/finale-' + width + '.jpg', quality: 91});
        }
        await page.waitForFunction(() => campus.tick === -1 && aerialShells.length === 0);
        await page.locator('#soundToggleBtn').tap();
        await page.waitForFunction(() => audio.muted && audio.masterLimiter.gain.value < .001);
        await page.locator('#soundToggleBtn').tap();
        await page.waitForFunction(() => !audio.muted && audio.masterLimiter.gain.value > .8);
        await page.locator('#clearBtn').tap();
        assert.equal(await page.evaluate(() => campus.order.length), 0);
        assert.equal(await page.evaluate(() => items.length), 9);
        // Exercise all permutations synchronously, independent of animation frame rate.
        const count = await page.evaluate(() => {
            function permutations(values) {
                if (!values.length) return [[]];
                return values.flatMap(id => permutations(values.filter(x => x !== id))
                    .map(rest => [id, ...rest]));
            }
            const orders = permutations([0,1,2,3]);
            audio.muted = true;
            for (const ids of orders) {
                campus.reset();
                aerialShells.length = 0;
                for (const id of ids) campus.light(id);
                for (let i = 0; i < 140; i++) campus.advance();
                const result = aerialShells.map(shell => shell.burstType);
                if (result.join() !== ids.map(id => campus.patterns[id]).join()) {
                    throw Error('Incorrect finale for ' + ids.join());
                }
            }
            return orders.length;
        });
        assert.equal(count, 24);
        await page.evaluate(async () => { await navigator.serviceWorker.ready; });
        await page.waitForFunction(() => !!navigator.serviceWorker.controller);
        await page.context().setOffline(true);
        await page.reload({waitUntil:'domcontentloaded'});
        await page.waitForFunction(() => campus.blocks.size === 4 && items.length === 9);
        assert.deepEqual(errors, []);
        console.log(width, height, 'passed');
    } finally {
        await page.close();
    }
}

(async () => {
    const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH});
    try {
        for (const [w,h] of [[375,780],[1280,780],[740,360]]) await testGame(browser,w,h);
    } finally {
        await browser.close();
    }
})().catch(error => {console.error(error); process.exitCode = 1;});
