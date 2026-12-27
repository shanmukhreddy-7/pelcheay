// Accelerate simulation ticks so the longest garlands finish during the test.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const url = process.argv[2] || 'http://127.0.0.1:8080/';

(async () => {
    const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
    try {
        const page = await browser.newPage({viewport:{width:1280,height:780},hasTouch:true});
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.goto(url);
        const tools = await page.locator('[data-tool]').evaluateAll(nodes => nodes.map(n => n.dataset.tool));
        for (const tool of tools) {
            await page.locator('[data-tool="'+tool+'"]').tap();
            assert.equal(await page.evaluate(() => activeTool),tool);
            if (tool === 'sparkler') continue;
            await page.evaluate(() => {
                items.length = aerialShells.length = sparks.length = shockwaves.length = 0;
                audio.stopTrains();
            });
            await page.touchscreen.tap(600,550);
            await page.touchscreen.tap(600,542);
            const result = await page.evaluate(() => {
                const item=items[0];
                if (!item) throw Error('Item missing');
                let peak=0;
                for (let t=0;t<1200;t++) {
                    advanceSimulation();
                    if (t%10===0) {
                        item.draw(ctx);
                        for (const s of sparks) {
                            if (!Number.isFinite(s.x+s.y+s.alpha)) throw Error('Invalid particle');
                        }
                    }
                    peak=Math.max(peak,sparks.length);
                    if (item.state==='done' && !aerialShells.length) break;
                    if (item.type==='diya' && item.state==='active') break;
                }
                return {type:item.type,state:item.state,peak,remaining:item.shotsRemaining};
            });
            assert.equal(result.type,tool);
            assert.equal(result.state,tool==='diya'?'active':'done',tool);
            if(tool.startsWith('shot')) assert.equal(result.remaining,0);
            assert.ok(result.peak>0,tool);
            console.log(tool,result.state);
        }
        const patterns=await page.evaluate(() => {
            for(const type of SKY_BURST_TYPES) {
                sparks.length=0;
                new AerialShell(500,200,0,0,200,1,type).detonate();
                if(!sparks.length) throw Error(type);
            }
            for (const g of GREETINGS) if(!getGreetingPoints(g).length) throw Error(g.t);
            return SKY_BURST_TYPES.length;
        });
        console.log(patterns,'shell patterns and all greeting masks passed');
        await page.waitForTimeout(1100);
        assert.deepEqual(errors,[]);
    } finally {
        await browser.close();
    }
})().catch(e=>{console.error(e); process.exitCode=1;});
