// The skyline and terrace are static. Only rebuild them when the viewport changes.
const night = document.createElement('canvas');
function paintNight(w, h, horizon) {
    if (night.width === w && night.height === h) return;
    night.width = w;
    night.height = h;
    const c = night.getContext('2d');
    let seed = 7845;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    function rect(x,y,width,height,color) {
        c.fillStyle = color;
        c.fillRect(x,y,width,height);
    }
    function dot(x,y,r,color) {
        c.fillStyle = color;
        c.beginPath();
        c.arc(x,y,r,0,2*Math.PI);
        c.fill();
    }
    function glow(x,y,r,color) {
        const g = c.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,color);
        g.addColorStop(1,'transparent');
        rect(x-r,y-r,r*2,r*2,g);
    }
    const sky = c.createLinearGradient(0,0,0,horizon);
    ['#060921','#15183e','#362662','#78396b','#f68657'].forEach((color,i)=>sky.addColorStop(i/4,color));
    rect(0,0,w,horizon,sky);
    for (let i=0;i<w*0.45;i++) {
        const x=random()*w, y=random()*horizon*0.87;
        const r=random()**4+0.36;
        dot(x,y,r,'#ffefe4b0');
        if(r>1.25) {
            glow(x,y,8,'#eedbff7a');
            rect(x-3,y,6,0.7,'#fff9');
            rect(x,y-4,0.7,8,'#fff9');
        }
    }
    const mx=w*0.81, my=horizon*0.38, mr=Math.min(26,w*0.04,h*0.032);
    glow(mx,my,mr*4,'#ffe3a852');
    c.fillStyle='#fff3ca';
    c.beginPath();
    c.arc(mx,my,mr,-0.8,Math.PI+0.8);
    c.bezierCurveTo(mx-mr*0.9,my+mr*0.65,mx+mr*0.9,my+mr*0.65,mx+mr*Math.cos(.8),my-mr*Math.sin(.8));
    c.fill();
    // Layers of rooftops, water tanks and lit windows.
    for (let layer=0;layer<3;layer++) {
        const ink=['#603257','#382046','#15132e'][layer];
        for (let x=-1;x<w;) {
            const size=14+random()*32;
            const y=horizon-horizon*(0.06+random()*.18)*(1-layer*.23);
            rect(x,y,size+1,horizon-y+1,ink);
            rect(x+size*.4,y-6,8,7,ink);
            if(random()<.3) rect(x+3,y-16,1,17,ink);
            for(let a=x+4;a<x+size-4;a+=7)
                for(let b=y+5;b<horizon;b+=9)
                    if(random()<.28) rect(a,b,3,4,random()<.6?'#ffba7299':'#ffd79055');
            x+=size;
        }
    }
    // Perspective view of SRM University–AP. Cache it with the night sky.
    c.save();
    const scale=Math.min(w/525,horizon/485);
    c.translate(w/2-250*scale,horizon-7-230*scale);
    c.scale(scale,scale);
    function poly(fill,...points) {
        c.beginPath();
        for (const [x,y] of points) c.lineTo(x,y);
        c.closePath();
        c.fillStyle=fill;
        c.fill();
    }
    function line(a,b,color,weight=1) {
        c.strokeStyle=color;
        c.lineWidth=weight;
        c.beginPath();
        c.moveTo(...a);
        c.lineTo(...b);
        c.stroke();
    }
    const blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
    const left=[4,150], peak=[215,5], right=[494,76], rear=[251,176];
    const roof=c.createLinearGradient(0,15,0,155);
    roof.addColorStop(0,'#946375');
    roof.addColorStop(.6,'#40233e');
    roof.addColorStop(1,'#21182e');
    poly(roof,left,peak,right,rear);
    for(let i=0;i<=20;i++){
        const t=i/20;
        const ink=i%4?'#29193288':'#ffb77e8a';
        line(blend(left,peak,t),blend(rear,right,t),ink);
        line(blend(peak,right,t),blend(left,rear,t),ink);
    }
    line(left,peak,'#ffcb8c',2);
    line(peak,right,'#ffcb8c',2);
    // Recessed entrance, sandstone screens and glazed stairwells.
    rect(36,155,178,77,'#493049');
    for(let x=46;x<204;x+=19) rect(x,184,16,44,'#ffb369');
    poly('#392339',[140,111],[230,60],[373,91],[373,230],[140,230]);
    poly('#976976',[143,123],[231,81],[231,230],[143,230]);
    poly('#dfb1a0',[231,81],[312,95],[312,230],[231,230]);
    poly('#895565',[312,86],[366,97],[366,230],[312,230]);
    poly('#cca39b',[366,110],[427,122],[427,230],[366,230]);
    for(let x=316;x<365;x+=6) line([x,100],[x,230],'#43294590');
    for(let y=109;y<225;y+=9) line([313,y],[366,y+7],'#ffc39555');
    for(const x of [161,196,369]){
        const top=x===369?124:128-(x-151)*.46;
        for(let j=0;j<4;j++){
            const y=top+j*26;
            rect(x-2,y-2,18,26,'#d8b1b0');
            rect(x,y,14,22,random()<.42?'#ffcd86':'#30486a');
            rect(x+6,y,1,22,'#241932');
            rect(x,y+15,14,1,'#241932');
        }
    }
    // Steel columns flare out just beneath the canopy.
    for(const [x,y] of [[57,145],[110,120],[157,99],[222,53],[307,73],[376,87],[436,100]]){
        line([x,y],[x+6,230],'#271933',5);
        line([x,y],[x+6,230],'#e6b09b',2.5);
        for(let j=-2;j<=2;j++) line([x,y+14],[x+j*7,y-5+Math.abs(j)*2],'#ffd4a0',1.3);
        glow(x,y,22,'#ffa44999');
        dot(x,y,2,'#fff7bb');
    }
    // Freestanding illuminated campus sign.
    rect(23,145,147,47,'#251f39');
    rect(25,147,143,42,'#fff0ce');
    dot(46,168,14,'#ab7834');
    dot(46,168,11,'#252443');
    dot(46,168,8,'#fcce71');
    c.textAlign='center';
    c.fillStyle='#201932';
    c.font='bold 30px Georgia, serif';
    c.fillText('SRM',112,172);
    c.font='bold 11px sans-serif';
    c.fillText('UNIVERSITY AP',112,184);
    c.restore();

    // Low trees frame the academic block without hiding the sign.
    for(let x=0;x<w;x+=12+random()*14){
        const r=(Math.abs(x-w/2)<232*scale?8:17)*scale;
        const y=horizon-7-r*random();
        for(let i=0;i<14;i++){
            dot(x+random()*r*2-r,y-r*random(),r*.55,i<5?'#456053':'#162839');
        }
    }
    const floor=c.createLinearGradient(0,horizon,0,h);
    floor.addColorStop(0,'#472139');
    floor.addColorStop(.58,'#21132a');
    floor.addColorStop(1,'#0a091b');
    rect(0,horizon,w,h-horizon,floor);
    c.strokeStyle='#ffae7630';
    c.beginPath();
    for(let i=-16;i<=16;i++){
        c.moveTo(w/2+i*45,horizon);
        c.lineTo(w/2+i*165,h);
    }
    for(let y=10;y<h-horizon;y*=1.67){
        c.moveTo(0,horizon+y);
        c.lineTo(w,horizon+y);
    }
    c.stroke();
    rect(0,horizon-9,w,9,'#160e20');
    for(let x=6;x<w;x+=26){
        glow(x,horizon-6,19,'#ff741389');
        dot(x,horizon-6,2,'#ffe5a6');
    }
}

// Configurations are shared by the dock, launcher drawing and simulation.
const launchers = {
    fan: {name:'Sky Fan', color:'#44e8d6', count:7, interval:8, tubes:5},
    candle: {name:'Roman Candle', color:'#ff6499', count:8, interval:21, tubes:1},
    wheel: {name:'Star Wheel', color:'#b891ff', duration:230}
};

function fireLauncher(item) {
    const spec = launchers[item.type];
    const t = item.activeTimer++;
    if (item.type === 'wheel') {
        // Accelerate under thrust, then coast as the jets burn out.
        const power = Math.min(1,(spec.duration-t)/60);
        item.spinAngle += .42 * Math.min(1,t/45) * power;
        for(let i=0;i<2;i++) {
            const a = item.spinAngle + i*Math.PI;
            const x = item.x+18*Math.cos(a), y=item.y-21+18*Math.sin(a);
            for(let k=0;k<3;k++){
                const speed = (3+Math.random()*5)*power;
                const angle = a-Math.PI/2+(Math.random()-.5)*.4;
                sparks.push(new Spark(x,y,Math.cos(angle)*speed,Math.sin(angle)*speed,
                    i ? '#ffe59a' : spec.color,2,.028,.13,.967));
            }
        }
        if(item.activeTimer>=spec.duration) item.state='done';
        return;
    }
    if(t%spec.interval) return;
    const n=t/spec.interval;
    const y=item.y-32;
    audio.playTubeThump();
    if(item.type==='fan') {
        // Solve the discrete ballistic arc to reach each point along a fan.
        const spread=n/3-1;
        const frames=49;
        const target=height*(.19+.14*spread*spread);
        const dx=Math.max(28-item.x,Math.min(width-28-item.x,spread*Math.min(width*.39,310)));
        const vy=(target-y)/frames-.08*(frames-1)/2;
        const shell=new AerialShell(item.x,y,dx/frames,vy,target,.65,
            ['crossette','saturn_ring','silver_glitter','golden_willow'][Math.abs(n-3)]);
        shell.wobbleAmp=0;
        aerialShells.push(shell);
    } else {
        // Comets slow under gravity and split into four stars near their apex.
        const speed=Math.sqrt(2*.19*Math.max(55,y-height*(.2+Math.random()*.22)));
        const vx=(width/2-item.x)*.003+(n%2?1:-1)*1.2;
        sparks.push(new Spark(item.x,y,vx,-speed,DIWALI_COLORS[n%DIWALI_COLORS.length],
            4,.5*.19/speed,.19,.998,{tail:true,cross:.55}));
    }
    if(n+1===spec.count) item.state='done';
}

function drawLauncher(c,item) {
    const spec=launchers[item.type];
    c.translate(item.x,item.y);
    c.strokeStyle='#ffdc8e';
    c.lineWidth=1.6;
    if(item.state!=='active'){
        const tip=item.getFuseTip();
        c.beginPath();
        c.moveTo(0,-32);
        c.lineTo(tip.x-item.x,tip.y-item.y);
        c.stroke();
    }
    c.fillStyle='#341937';
    c.fillRect(-15,-5,30,6);
    c.strokeRect(-15,-5,30,6);
    c.fillStyle=spec.color;
    if(item.type==='wheel'){
        c.translate(0,-21);
        c.rotate(item.spinAngle);
        c.beginPath();
        c.arc(0,0,18,0,2*Math.PI);
        c.stroke();
        for(let i=0;i<6;i++){
            c.rotate(Math.PI/3);
            c.fillRect(-2,-18,4,17);
        }
    } else {
        for(let k=0;k<spec.tubes;k++){
            c.save();
            c.rotate((k-(spec.tubes-1)/2)*.29);
            const r=spec.tubes===1?7:4;
            c.fillRect(-r,-33,2*r,28);
            c.strokeRect(-r,-33,2*r,28);
            c.fillStyle='#4e1846';
            for(let j=0;j<3;j++) c.fillRect(-r,-27+j*8,2*r,3);
            c.restore();
        }
    }
}
