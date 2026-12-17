// Original layered panorama artwork. Paint once per biome, in milliradians
// relative to the horizon, so the skyline stays in frame on tall screens.
window.rwmPaintSky = function(world, low, fog) {
  const night = world === 'festival', dusk = world === 'desert';
  const sea = world === 'alexandria';
  const sheet = document.createElement('canvas');
  sheet.width = low ? 1024 : 2048;
  sheet.height = sheet.width / 4;
  const c = sheet.getContext('2d');
  c.scale(sheet.width / 2400, sheet.height / 600);
  c.translate(1200, 540);
  let seed = 356;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  function grad(x,y,a,b,...colors) {
    const g = c.createLinearGradient(x,y,a,b);
    colors.forEach((col,i) => g.addColorStop(i/(colors.length-1), col));
    return g;
  }
  const rect = (col,x,y,w,h) => { c.fillStyle = col; c.fillRect(x,y,w,h); };
  function oval(col,x,y,w,h=w) {
    c.beginPath(); c.ellipse(x,y,w,h,0,0,Math.PI*2);
    c.fillStyle=col; c.fill();
  }
  function poly(col,...p) {
    c.beginPath();
    for (let i=0;i<p.length;i+=2) c.lineTo(p[i],p[i+1]);
    c.fillStyle=col; c.fill();
  }
  function glow(x,y,r,rgba) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,rgba); g.addColorStop(1,rgba.slice(0,7)+'00');
    oval(g,x,y,r);
  }
  const sky = night ? ['#10084f','#27218d','#7340c7','#fa7d9c']
    : dusk ? ['#345de6','#9680ef','#ff9987','#ffdf75']
    : ['#0057dc','#008ff5','#5fd6ff','#fff3cd'];
  rect(grad(0,-470,0,22,...sky),-1200,-540,2400,600);
  const sx=night? -23 : dusk? -89 : sea? -270 : 177, sy=night?-275:dusk?-162:-293;
  if(night) {
    for(let i=0;i<420;i++){
      const x=rand()*1600-800,y=-rand()*480,r=rand()*1.7;
      oval('#fff3ca',x,y,r);
      if(i%10===0){
        poly('#fffce2',x-5,y,x-1,y-1,x,y-8,x+1,y-1,x+5,y,x+1,y+1,x,y+8,x-1,y+1);
      }
    }
    glow(sx,sy,100,'#ffb958a0');
    c.shadowColor='#fff76a'; c.shadowBlur=14;
    c.beginPath(); c.arc(sx,sy,36,-.32,Math.PI*1.33);
    c.arc(sx+10,sy-15,32,Math.PI*1.22,.11,true);
    c.fillStyle='#fff6a6'; c.fill(); c.shadowBlur=0;
  } else {
    glow(sx,sy,dusk?245:155,dusk?'#fff08f':'#fffce8');
    oval('#fff8c7',sx,sy,dusk?55:33);
    for(let i=0;i<26;i++){
      const x=(i%13-6)*175+rand()*74,y=-105-rand()*275;
      const cloud=grad(0,y-51,0,y+7,dusk?'#fff9cf':'#ffffff',dusk?'#ffb597':'#c7ebff');
      c.globalAlpha=dusk?.46:.82;
      c.beginPath();
      for(let j=-3;j<=3;j++){
        const h=8+rand()*16+(3-Math.abs(j))*rand()*16;
        c.moveTo(x+j*25+38,y); c.ellipse(x+j*25,y,38,h,0,Math.PI,2*Math.PI);
      }
      c.fillStyle=cloud;c.fill(); oval(cloud,x,y,111,6);
    }
    c.globalAlpha=1;
    for(let i=0;i<9;i++){
      let x=rand()*250-168,y=-200-rand()*60;
      poly('#334f89',x-7,y-4,x,y-1,x+7,y-5,x,y+2);
    }
  }

  const gold=night?'#ffce43':'#ffaa24',blue=night?'#28146a':'#24509f';
  function drum(x,y,w,h,...colors) {
    rect(grad(x-w/2,0,x+w/2,0,...colors),x-w/2,y,w,h);
  }
  function dome(x,y,r) {
    const paint=grad(x-r,y,x+r,y,'#71fff2','#00a8d7','#3053ae','#302d85');
    oval(paint,x,y,r,r*1.15);
    for(let j=-3;j<=3;j++){
      c.beginPath();c.moveTo(x,y-r*1.14);
      c.quadraticCurveTo(x+j*r*.33,y-r*.87,x+j*r*.26,y);
      c.lineWidth=1.6;c.strokeStyle='#ffdd826e';c.stroke();
    }
    drum(x,y,r*2,155,...(night?['#b5517d','#812370','#34186a']:['#fff9ca','#ffac62','#c56369']));
    rect(gold,x-r-3,y,r*2+6,6);rect(blue,x-r,y+38,r*2,5);
    rect(gold,x-1.6,y-r*1.6,3.2,r*.52);
    oval(gold,x,y-r*1.28,4);
    for(let i=-2;i<=2;i++){
      oval(night?gold:blue,x+i*r*.37,y+19,r*.1,9);
      rect(night?gold:blue,x+i*r*.37-r*.1,y+19,r*.2,16);
    }
  }
  function spire(x,y,w){
    const wall=night?['#ffd560','#e57459','#472388']:['#fff9cc','#ffbb67','#b06674'];
    drum(x,y,w,300,...wall);
    for(let j=0;j<3;j++){
      const t=y+j*41;
      rect(blue,x-w*.7,t,w*1.4,10);
      rect(gold,x-w*.8,t,w*1.6,4);
      for(let i=-1;i<=1;i++)rect(blue,x+i*w*.29-2,t+18,4,13);
    }
    poly(blue,x-w*.55,y,x,y-48,x+w*.55,y);oval(gold,x,y-43,4);
  }
  function pyramid(x,y,w){
    poly(grad(x,y,x,10,'#ffef9b','#fbaf4e','#dc7042'),x-w,18,x,y,x+w*.18,18);
    poly(grad(x,y,x+w,0,'#dd7735','#a23b4f'),x,y,x+w*.18,18,x+w,18);
    for(let i=1;i<34;i++){
      let t=i/34;
      rect('#c16d3e7a',x-w*t,y+(18-y)*t,1.15*w*t,1.8);
    }
    poly('#fffbd4',x-w*.15,y*.85+2,x,y,x+w*.025,y*.85+2);
  }
  for(let i=-50;i<50;i++){
    const x=i*21,y=-rand()*(world==='modern'?210:90)-25;
    if (dusk || world==='ancient') oval(dusk?'#f39051':'#ffcf83',x,10,128,-y*.75);
    else {
      rect(night?'#49217a':i%2?'#85bce0':'#71a5d0',x,y,25,180-y);
      for(let j=y+9;j<0;j+=18)rect(night?gold:'#afd8ed',x+4,j,14,5);
    }
  }
  if (world==='cairo' || night) {
    dome(-12,night?-107:-126,54);
    spire(-84,-191,22); spire(59,night?-171:-141,19);
    if(!night) {
      const x=26;
      drum(x,-231,28,179,'#fffecb','#ebba93','#9e6795');
      for(let i=0;i<13;i++)for(let j=-1;j<=1;j++){
        const a=x+j*9,y=-222+13*i;
        poly('#824768',a-4,y,a,y-6,a+4,y,a,y+6);
      }
      drum(x,-251,40,25,'#ffe266','#ff8634','#aa5464');
      rect(blue,x-21,-242,42,10); rect(gold,x-2,-291,4,42);
      oval(gold,x,-272,5);
    }
  } else if(sea) {
    for(let i=-6;i<=1;i++){
      const x=i*28-55,y=-67-Math.cos(i)*18;
      rect(i%2?'#ffe6a4':'#ffb16d',x,y,28,125);
      for(let j=0;j<3;j++)rect(blue,x+4+j*8,y+6,4,9);
    }
    // Qaitbay and the harbour beacon.
    for(const [x,y,w] of [[-56,-129,108],[-112,-143,29],[0,-143,29],[-56,-172,57]]){
      drum(x,y,w,175,'#fff3ab','#ffc05c','#ca6850');
      for(let i=0;i<w-4;i+=9)rect('#ffdc89',x-w/2+i,y-8,6,9);
      rect('#cd6839',x-w/2,y+5,w,3);
      for(let i=7;i<w;i+=14){
        oval('#954639',x-w/2+i,y+20,3,7);
        rect('#b05639',x-w/2+i-2,y+44,4,9);
      }
    }
    oval('#7c3450',-56,-66,16,25);rect('#7c3450',-72,-66,32,71);
    rect(blue,-57,-219,3,50);
    ['#f32332','#ffffff','#121737'].forEach((col,i)=>rect(col,-54,-218+i*7,34,7));
    const x=-184;
    for(let j=0;j<6;j++){
      const y=-218+j*32;
      drum(x,y,26+j*3,33,...(j%2?['#ff7452','#f13842','#ad3556']:['#fff','#f2e5cf','#8478a4']));
      oval(blue,x,y+14,3,6);
    }
    rect(blue,x-23,-224,46,9); rect('#fff685',x-14,-249,28,25);
    poly('#f5333c',x-21,-249,x,-272,x+21,-249);glow(x,-236,42,'#fffa87');
  } else if(dusk || world==='ancient'){
    pyramid(-222,-125,187);pyramid(190,-156,221);pyramid(dusk?47:0,dusk?-124:-285,dusk?190:336);
  } else {
    for(const [x,y,w] of [[-92,-217,58],[74,-258,55],[8,-142,45],[-29,-288,37],[114,-186,40]]){
      rect('#4270da',x-2,y-54,4,65);
      for(let j=2;j>=0;j--) rect('#2563ad',x-w/(2+j),y-j*12,2*w/(2+j),45);
      drum(x,y,w,350,'#befcff','#2ca5f7','#1452ba','#102c7e');
      for(let j=y;j<0;j+=11)rect('#d1faff',x-w/2-2,j,w+4,2.2);
    }
  }
  // Carry the haze to the bottom edge. The menu camera can see below
  // the horizon, where the raw bottoms of the painted towers used to show.
  const haze='#'+fog.toString(16).padStart(6,'0');
  rect(grad(0,-150,0,4,haze+'00',haze+'56',haze),-1200,-150,2400,210);
  c.globalCompositeOperation='destination-in';
  rect(grad(0,-540,0,-406,'transparent','#fff'),-1200,-540,2400,600);
  const edges=grad(-1200,0,1200,0,'transparent','transparent');
  edges.addColorStop(.08,'#fff');
  edges.addColorStop(.92,'#fff');
  rect(edges,-1200,-540,2400,600);
  return sheet;
};
