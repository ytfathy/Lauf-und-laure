// Original Run with Malek track models, in metres. +Z faces the runner.
// Assemble once, then draw repeats with a single instanced mesh per part.
window.rwmTrackModels = function(T) {
  const pi=Math.PI, half=pi/2;
  const ink=0x111c3d, rubber=0x1e2341, steel=0x8395b3, silver=0xc4d7ea, white=0xfffbeb;
  const red=0xf51a32, amber=0xffae06, yellow=0xffcf17, blue=0x0061ff, aqua=0x00edff;
  const paint=0, glass=1, metal=2, lamp=3, gold=4;
  const pos=[],norm=[],colors=[],finish=[],indices=[],flares=[];
  const v=new T.Vector3(), n=new T.Vector3(), col=new T.Color(), rot=new T.Euler();
  function add(g,c,x,y,z,style=paint,rx=0,ry=0,rz=0) {
    const offset=pos.length/3, p=g.attributes.position, ns=g.attributes.normal;
    rot.set(rx,ry,rz);col.setHex(c);
    for(let j=0;j<p.count;j++){
      v.fromBufferAttribute(p,j).applyEuler(rot);
      n.fromBufferAttribute(ns,j).applyEuler(rot);
      pos.push(v.x+x,v.y+y,v.z+z);
      norm.push(n.x,n.y,n.z);
      colors.push(col.r,col.g,col.b);finish.push(style);
    }
    if(g.index)for(const i of g.index.array)indices.push(i+offset);
    else for(let i=0;i<p.count;i++)indices.push(i+offset);
  }
  function box(c,x,y,z,w,h,d,r=0,style=paint,rz=0,rx=0,ry=0) {
    const seg=r?3:1, g=new T.BoxGeometry(w,h,d,seg,seg,seg);
    if(r){
      // Project the outer vertices onto the bevel and keep the middle faces planar.
      const p=g.attributes.position, ns=g.attributes.normal;
      r=Math.min(r,w*.495,h*.495,d*.495);
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i);
        n.set(Math.abs(v.x)>w*.4?Math.sign(v.x):0,Math.abs(v.y)>h*.4?Math.sign(v.y):0,
          Math.abs(v.z)>d*.4?Math.sign(v.z):0).normalize();
        p.setXYZ(i,Math.sign(v.x)*(w/2-r)+n.x*r,Math.sign(v.y)*(h/2-r)+n.y*r,Math.sign(v.z)*(d/2-r)+n.z*r);
        ns.setXYZ(i,n.x,n.y,n.z);
      }
    }
    add(g,c,x,y,z,style,rx,ry,rz);
  }
  function disc(c,x,y,z,r,h,style=paint,rx=half,rz=0,segments=16,base=r) {
    add(new T.CylinderGeometry(r,base,h,segments),c,x,y,z,style,rx,0,rz);
  }
  function ring(c,x,y,z,r,t,style=metal,rx=0,seg=24){
    add(new T.TorusGeometry(r,t,6,seg),c,x,y,z,style,rx);
  }
  function plate(c,x,y,z,points,d,style=paint,angle=0,bevel=0) {
    const s=new T.Shape(points.map(([u,v])=>new T.Vector2(u,v)));
    s.closePath();
    const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:!!bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1});
    add(g,c,x,y,z,style,0,angle);
  }
  function badge(x,y,z,size,c,side=1,style=metal,bevel=.012){
    const m=[[-.5,-.4],[-.5,.4],[-.24,.4],[0,.035],[.24,.4],[.5,.4],[.5,-.4],
      [.255,-.4],[.255,.008],[.02,-.3],[-.02,-.3],[-.255,.008],[-.255,-.4]];
    plate(c,x,y,z,m.map(([u,v])=>[u*size,v*size]),.032,style,side<0?pi:0,bevel);
  }
  function light(x,y,z,r,c=amber){
    disc(ink,x,y,z,r*1.31,.08);
    disc(c,x,y,z+.044,r*1.08,.034,lamp);
    disc(0xfffaca,x,y,z+.068,r*.72,.023,lamp);
    flares.push([x,y,z+.1,r*7,c]);
  }
  function stripeBoard(x,y,z,w,h,dark=false){
    const base=dark?yellow:white, stripe=dark?ink:red;
    box(ink,x,y,z,w+.06,h+.06,.205,.059);
    box(base,x,y,z+.047,w,h,.16,.047);
    // Clip each diagonal to the inner rectangle.
    const H=h*.45,W=w*.483, period=W*.5;
    for(let i=-2;i<=2;i++){
      const left=period*(i-.25),right=period*(i+.25),skew=H*.65;
      const clamp=u=>Math.max(-W,Math.min(W,u));
      plate(stripe,x,y,z+.129,[[clamp(left-skew),-H],[clamp(right-skew),-H],
        [clamp(right+skew),H],[clamp(left+skew),H]],.008);
    }
    for(const sign of [-1,1])disc(steel,x+sign*W*.91,y,z+.143,.042,.025,metal,half,0,8);
  }

  function train(inbound){
    const body=inbound?red:0x0758e2, band=inbound?0xff8605:yellow;
    box(rubber,0,.34,-7.5,1.83,.49,14.65,.16);
    box(body,0,1.65,-7.54,2.1,2.77,14.89,.22);
    box(white,0,2.974,-7.55,1.89,.235,14.42,.104,metal);
    box(silver,0,3.051,-7.7,1.52,.093,12.56,.04,metal);
    for(let j=0;j<10;j++)box(steel,0,3.1,-2.7-j*1.1,1.21,.018,.056);
    // Lower fairing, rubber buffers, coupler and metal sill.
    box(ink,0,.31,-.121,1.88,.33,.28,.105);
    box(silver,0,.41,.006,1.67,.07,.074,.025,metal);
    box(steel,0,.24,.03,.49,.25,.151,.047,metal);
    box(rubber,0,.24,.114,.32,.143,.058,.021);
    box(band,0,.69,-.068,2.02,.51,.29,.12);
    box(ink,0,1.735,-.095,1.93,2.31,.334,.16);
    // Destination display and split windscreen with recessed surround.
    box(0x273450,0,2.702,.06,1.19,.26,.113,.053,metal);
    box(0x050c29,0,2.702,.121,1.04,.18,.04,.015);
    for(let i=-4;i<=4;i++)box(inbound?0xffc024:aqua,.102*i,2.7,.147,.078,.103,.012,0,lamp);
    if(inbound){
      for(const s of [-1,1]){
        box(steel,s*.438,1.985,.059,.856,1.12,.12,.055,metal);
        box(0x083478,s*.438,1.99,.106,.803,1.05,.09,.044,glass);
        box(ink,s*.46,1.61,.17,.056,.477,.038,0,paint,-s*.88);
        box(ink,s*.425,1.745,.17,.543,.034,.038,0,paint,s*.12);
        box(red,s*.714,.91,.013,.64,.62,.217,.09,paint,s*.2);
        box(ink,s*.704,.918,.11,.57,.31,.133,.065,paint,s*.24);
        light(s*.614,.891,.181,.113);
        light(s*.827,.95,.181,.067);
      }
      badge(0,1.01,.093,.48,0xffdb66,1,metal);
      box(steel,0,.614,.08,.545,.064,.065,.024,metal);
    }else{
      box(silver,0,1.461,.026,1.21,2.162,.15,.07,metal);
      box(body,0,1.479,.098,1.055,2.035,.093,.044);
      box(ink,0,1.966,.15,.877,.883,.093,.045);
      box(0x0a4597,0,1.973,.186,.76,.766,.046,.021,glass);
      box(white,.391,1.291,.164,.07,.257,.095,.03,metal);
      badge(0,1.038,.16,.45,yellow);
      for(const s of [-1,1]){
        box(white,s*.784,1.58,.057,.311,1.89,.117,.055,metal);
        box(band,s*.784,1.216,.119,.31,.242,.04);
        light(s*.79,.855,.121,.103,0xff1427);
      }
    }
    for(const s of [-1,1]){
      box(white,s*1.043,1.9,-7.53,.04,1.48,14.35);
      box(band,s*1.057,1.071,-7.49,.05,.22,14.43);
      box(silver,s*1.043,.493,-7.49,.044,.12,14.38,0,metal);
      for(let k=0;k<11;k++){
        const z=-1.03-1.29*k;
        if(k%4===1){
          box(ink,s*1.07,1.515,z,.075,2.2,1.17,.033);
          for(const j of [-1,1]){
            box(body,s*1.115,1.515,z+j*.267,.04,2.105,.495);
            box(0x174682,s*1.143,1.961,z+j*.267,.031,.873,.397,0,glass);
          }
        }else{
          box(ink,s*1.068,1.96,z,.109,1.086,1.184,.05);
          box(0x0b4387,s*1.124,1.96,z,.026,.971,1.049,0,glass);
        }
      }
      for(const z of [-1.4,-2.2,-12.8,-13.6]){
        disc(rubber,s*.78,.25,z,.255,.29,paint,0,half);
        disc(steel,s*.931,.25,z,.143,.06,metal,0,half);
      }
    }
  }

  function coin(small=false){
    if(small){
      disc(0xff9a00,0,0,0,.413,.138,gold,half,0,12);
      for(const s of [-1,1]){
        disc(0xec7000,0,0,s*.072,.312,.012,gold,half,0,12);
        badge(0,0,s*.08,.467,0xffed70,s,lamp,0);
      }
      return;
    }
    disc(0xf58502,0,0,0,.415,.129,gold,half,0,32);
    for(const s of [-1,1]){
      disc(0xeb7200,0,0,s*.067,.391,.035,gold,half,0,32);
      ring(0xffcc16,0,0,s*.073,.374,.042,gold,0,32);
      ring(0xbc5300,0,0,s*.084,.314,.011,paint,0,32);
      badge(0,-.017,s*.088,.475,0x933501,s,paint);
      badge(0,0,s*.111,.456,0xffe861,s,gold);
    }
    for(let j=0;j<24;j++){
      const a=j*pi/12;
      box(0xffd42d,.413*Math.sin(a),.413*Math.cos(a),0,.047,.015,.103,0,gold,-a);
    }
    flares.push([0,0,-.1,1.37,0xffb300]);
  }

  function cargo(){
    box(0x84142a,0,1.305,-3.5,2.04,2.52,6.96,.05);
    for(let j=0;j<7;j++)box(red,-.84+.28*j,1.3,-.01,.246,2.37,.097,.034);
    for(const s of [-1,1]){
      for(let j=0;j<14;j++)box(red,s*1.021,1.3,-.25-j*.5,.071,2.35,.371,.029);
      box(0xff3030,s*.946,1.3,-3.49,.204,2.56,7.06,.045);
      box(0xfa2e36,0,1.3+s*1.197,-3.49,2.1,.197,7.11,.046);
      box(0xff4742,0,1.305,.066,.183,2.88,.134,.042,paint,s*.651);
      for(const k of [-1,1]){
        box(0xff4a41,s*.914,1.3+k*1.161,.061,.28,.28,.197,.04);
        disc(ink,s*.914,1.3+k*1.161,.169,.071,.018,metal,half,0,8);
      }
    }
  }
  function crates(){
    for(const [x,y] of [[-.493,.491],[.493,.491],[0,1.461]]){
      box(0x78320d,x,y,-.503,.941,.955,.919,.038);
      for(let i=-2;i<=2;i++)box(i%2?0xb85512:0xd97719,x+.166*i,y,-.034,.155,.845,.058,.013);
      for(const a of [-1,1]){
        box(0xee8b23,x+a*.418,y,-.48,.13,.966,.967,.024);
        box(0xffa53b,x,y+a*.412,-.493,.965,.135,.99,.026);
        box(0xffac43,x,y,.016,.112,1.065,.071,.018,paint,a*pi/4);
        for(const j of [-1,1])disc(0x512422,x+a*.409,y+j*.411,.017,.038,.03,metal,half,0,8);
      }
    }
  }
  function drums(){
    for(const s of [-1,1]){
      const x=s*.49,c=s>0?red:blue;
      disc(c,x,.554,-.5,.434,1.088,metal,0,0,20);
      for(const y of [.052,.369,.751,1.06])ring(c,x,y,-.5,.429,.034,metal,half,20);
      disc(ink,x+.17,1.109,-.44,.069,.031,metal,0);
      box(yellow,x,.56,-.051,.266,.266,.032,.012,paint,pi/4);
      warning(x,.549,-.022,.51);
    }
  }
  function warning(x,y,z,f){
    box(ink,x,y+.071*f,z,.11*f,.245*f,.04,.018);
    disc(ink,x,y-.151*f,z,.06*f,.04);
  }
  function barrier(jump){
    const y=jump?.687:1.352;
    for(const s of [-1,1]){
      const x=s*.903;
      box(ink,x,.094,-.223,.318,.178,.588,.04);
      box(silver,x,y*.5,-.207,.161,y+.1,.182,.026,metal, jump?-s*.136:0);
      box(red,x,y+.361,-.203,.224,.121,.198,.031);
      light(x,y+.456,-.152,.101);
    }
    stripeBoard(0,y,-.145,2.054,.604,jump);
    if(jump){
      box(ink,0,y,.03,.515,.515,.059,.027,paint,pi/4);
      box(yellow,0,y,.063,.433,.433,.044,.018,paint,pi/4);
      warning(0,y,.104,.94);
    }
  }
  function frame(boost){
    for(const s of [-1,1]){
      const x=s*1.016;
      box(ink,x,1.462,-.297,.216,2.903,.284,.064,metal);
      box(steel,x,.182,-.3,.325,.359,.452,.046,metal);
      for(const j of [.48,2.52])box(amber,x,j,-.285,.238,.205,.311,.03);
      if(boost)box(aqua,x*.907,1.495,-.144,.068,1.796,.071,.028,lamp);
    }
    box(ink,0,2.873,-.295,2.247,.272,.295,.109,metal);
    for(let i=-2;i<=2;i++)box(i%2?ink:yellow,i*.323,2.876,-.153,.317,.213,.066,.022);
  }
  function hanging(sign){
    for(const x of [-.6,.6]){
      const h=sign?.571:1.031;
      disc(steel,x,-h/2,0,.04,h,metal,0,0,8);
      for(const y of [-.05,-h+.02])ring(silver,x,y,0,.064,.022,metal,0,10);
    }
    if(sign){
      box(red,0,-1,0,1.733,1.037,.152,.068);
      box(white,0,-1,.081,1.536,.837,.072,.033);
      plate(red,0,-1,.121,[[-.475,-.337],[.475,-.337],[0,.343]],.02,paint,0,.021);
      plate(white,0,-1,.169,[[-.349,-.278],[.349,-.278],[0,.212]],.012);
      warning(0,-1.109,.203,.773);
    }else stripeBoard(0,-1.381,0,1.842,.695,true);
  }
  function cones(){
    for(let i=-1;i<=1;i++){
      const x=i*.633,z=-.283-Math.abs(i)*.159;
      box(0xad2608,x,.063,z,.572,.115,.57,.048);
      box(0xff5903,x,.101,z,.553,.092,.55,.034);
      for(let j=0;j<5;j++){
        disc(j%2?white:0xff5102,x,.205+j*.126,z,.222-(j+1)*.033,.127,paint,0,0,16,.222-j*.033);
      }
      disc(ink,x,.777,z,.029,.008,paint,0);
    }
  }
  function tires(){
    for(const s of [-1,1])for(let j=0;j<(s<0?3:2);j++){
      const x=s*.488,y=.161+j*.311;
      // Rounded shoulder and recessed inner wall.
      const profile=[[.274,-.148],[.403,-.148],[.469,-.104],[.474,.096],
        [.423,.144],[.277,.144],[.247,.107],[.247,-.12],[.274,-.148]];
      add(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),20),rubber,x,y,-.485);
      ring(0x151829,x,y+.133,-.485,.313,.018,paint,half,16);
      for(let i=0;i<16;i++){
        const a=i*pi/8;
        box(0x141628,x+.468*Math.sin(a),y,-.485+.468*Math.cos(a),.135,.196,.022,0,paint,.26,0,a);
      }
    }
  }
  function ramp(){
    const angle=Math.atan2(3.1,6), length=Math.hypot(6,3.1);
    box(ink,0,1.48,-3,2.05,.154,length,.061,paint,0,angle);
    for(let j=1;j<16;j++){
      const t=j/16;
      box(0x35466b,0,3.1*t+.023,-6*t,1.796,.033,.062,0,paint,0,angle);
    }
    for(const s of [-1,1]){
      plate(ink,s*.956,0,0,[[0,0],[6,0],[6,3.1]],.068,metal,half);
      for(let i=0;i<3;i++)box(steel,s*.975,.382+i*.484,-2.74-i*1.11,.16,.19,1.72,.039,metal,0,angle);
      box(silver,s*.953,1.596,-3,.138,.118,length,.037,metal,0,angle);
      for(let i=0;i<4;i++){
        const t=(i+.5)/4;
        box(yellow,s*.294,3.1*t+.092,-6*t,.789,.047,.312,0,lamp,-s*.54,angle);
      }
    }
  }
  function rock(){
    const g=new T.DodecahedronGeometry(.82,1);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i);
      v.multiplyScalar(.986+.065*Math.sin(v.x*12+v.y*5)*Math.cos(v.z*9));
      p.setXYZ(i,v.x,v.y,v.z);
    }
    g.computeVertexNormals();add(g,0xaa5c36,0,0,0);
    for(let j=0;j<16;j++){
      const a=j*2.4,b=Math.acos(1-(j+.5)/8);
      add(new T.DodecahedronGeometry(.155+j%3*.029),j%2?0xe59b55:0x743b29,
        .65*Math.cos(a)*Math.sin(b),.655*Math.cos(b),.657*Math.sin(a)*Math.sin(b));
    }
  }
  const recipes={
    ...window.rwmChasers(T,{add,box,disc,plate,ring}),
    trainOncoming:()=>train(true),trainStopped:()=>train(false),ramp,container:cargo,
    crates,barrels:drums,cones,tires,coin,coinFar:()=>coin(true),
    highBarrier:()=>barrier(true),lowBarrier:()=>barrier(false),
    concrete(){
      box(steel,0,.469,-.493,1.991,.928,.834,.137);
      box(silver,0,.833,-.475,1.897,.319,.647,.074);
      stripeBoard(0,.319,-.086,2.007,.481,true);
      for(const s of [-1,1])disc(ink,s*.687,.793,-.135,.053,.067);
    },
    railGate(){
      box(ink,-1.028,.197,-.245,.433,.366,.45,.058);
      box(amber,-1.028,.813,-.244,.345,1.178,.39,.054);
      light(-1.028,1.448,-.111,.132,red);
    },
    railGateArm(){
      stripeBoard(1.052,0,0,2.058,.242);
      disc(ink,0,0,.12,.168,.128,metal);
      disc(silver,0,0,.198,.111,.069,metal);
    },
    hangingSign:()=>frame(false),swingBarrier:()=>frame(false),
    hangingSignArm:()=>hanging(true),swingBarrierArm:()=>hanging(false),
    boulderArm:rock,speedGate:()=>frame(true),
    speedGateArm(){
      for(let i=-1;i<=1;i++)for(const s of [-1,1]){
        box(aqua,s*.279,i*.431,0,.713,.129,.105,.046,lamp,-s*.605);
        box(white,s*.279,i*.431,.059,.653,.041,.013,0,lamp,-s*.605);
      }
    }
  };
  return function build(kind){
    if(!recipes[kind])return null;
    pos.length=norm.length=colors.length=finish.length=indices.length=flares.length=0;
    recipes[kind]();
    const geo=new T.BufferGeometry();
    for(const [key,data,size] of [['position',pos,3],['normal',norm,3],['color',colors,3],['finish',finish,1]])
      geo.setAttribute(key,new T.Float32BufferAttribute(data,size));
    geo.setIndex(indices.slice());
    return {geo,flares:flares.slice()};
  };
};
