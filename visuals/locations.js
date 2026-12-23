// Original scenery for the Three renderer. Each 24 m section shares one
// vertex-painted mesh with its repeats. No gameplay nodes or hits are added.
(() => {
  const init = window.rwmWorldInit;
  if (!init || !window.rwmPaintSky) return;
  const gold=0xffb31b, cream=0xfff0bf, ink=0x182660, red=0xf0203d, tile=0x007caf;
  const biomes = {
    cairo:      [0x0054dc,0xffe4b9,0xfff1ce,0x9ad2ff,0xb27a73],
    alexandria: [0x0054dc,0x99e7ff,0xfff5d8,0x9adfff,0x837eac],
    ancient:    [0x0054dc,0xffdda2,0xffe8b0,0xabcfff,0xbc7755],
    modern:     [0x0054dc,0xcdeaff,0xfff8ef,0xa2d7ff,0x807795],
    desert:     [0x345de6,0xffad77,0xffd18c,0xffd1d2,0xab4b6f],
    festival:   [0x10084f,0x9143c8,0xffad78,0xb7a5ff,0xab447e]
  };

  function install(R) {
    const T=R.T, lowMotion=matchMedia('(prefers-reduced-motion: reduce)');
    const shapes={
      box:new T.BoxGeometry(), ball:new T.SphereGeometry(.5,9,6),
      rock:new T.DodecahedronGeometry(.5), pot:new T.CylinderGeometry(.5,.37,1,10),
      cone:new T.ConeGeometry(.5,1,12), pole:new T.CylinderGeometry(.5,.5,1,10),
      jewel:new T.OctahedronGeometry(.5)
    };
    const paint=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
    // One batch of soft contact shadows and lantern flares per visible section.
    const soft=document.createElement('canvas');
    soft.width=soft.height=64;
    const ctx=soft.getContext('2d'),falloff=ctx.createRadialGradient(32,32,0,32,32,32);
    falloff.addColorStop(0,'#fff');falloff.addColorStop(.45,'#ffffff80');falloff.addColorStop(1,'#ffffff00');
    ctx.fillStyle=falloff;ctx.fillRect(0,0,64,64);
    const softPaint=new T.MeshBasicMaterial({map:new T.CanvasTexture(soft),vertexColors:true,
      transparent:true,depthWrite:false,toneMapped:false});
    const v=new T.Vector3(), n=new T.Vector3(), rot=new T.Euler(), color=new T.Color();
    const key=new T.Vector3(-.64,.8,.54).normalize();
    const rgb=hex=>[hex>>16,(hex>>8)&255,hex&255].map(x=>x/255);
    const palettes=Object.fromEntries(Object.entries(biomes).map(([k,p])=>[k,p.map(rgb)]));
    const sections=new Map(), instances=new Map(), skies=new Map();
    const makeSection=(world,phase,low,extension)=>{
      const night=world==='festival', dune=world==='desert', sea=world==='alexandria';
      const city=world==='modern', old=world==='ancient';
      const pos=[],colors=[],idx=[],fpos=[],fc=[],uv=[],fi=[];
      function softSpot(x,y,z,w,h,col=0x120c35,alpha=.63,vertical=false){
        const j=fpos.length/3;
        color.setHex(col);
        for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
          const dy=h*(v-.5);
          fpos.push(x+w*(u-.5),y+(vertical?dy:0),-z+(vertical?0:-dy));
          fc.push(color.r,color.g,color.b,alpha);uv.push(u,v);
        }
        fi.push(j,j+1,j+2,j,j+2,j+3);
      }
      // Bake a warm key, cool fill and contact shading into the shared mesh.
      function part(shape,col,x,y,z,w,h,d,rx=0,ry=0,rz=0,lit=false){
        const g=shapes[shape], p=g.attributes.position, normal=g.attributes.normal;
        const offset=pos.length/3;
        rot.set(rx,ry,rz);color.setHex(col);
        for(let i=0;i<p.count;i++){
          v.fromBufferAttribute(p,i);
          const height=v.y+.5;
          v.set(v.x*w,v.y*h,v.z*d).applyEuler(rot);
          pos.push(x+v.x,y+v.y,-z+v.z);
          n.fromBufferAttribute(normal,i);
          n.set(n.x/w,n.y/h,n.z/d).normalize().applyEuler(rot);
          const light=Math.max(0,n.dot(key));
          const shade=(.78+.26*height)*Math.min(1,.68+Math.max(0,y+v.y)*.58);
          const a=lit?1:shade*(.32+.16*n.y+.86*light);
          colors.push(color.r*a*(night&&!lit?.97:1.15),
            color.g*a*(night&&!lit?.64:dune?.87:1),
            color.b*(a+(lit?0:.19))*(dune&&!lit?.78:1));
        }
        if(g.index)for(const j of g.index.array)idx.push(offset+j);
        else for(let j=0;j<p.count;j++)idx.push(offset+j);
      }
      const box=(...a)=>part('box',...a), ball=(...a)=>part('ball',...a);
      const pole=(...a)=>part('pole',...a), rock=(...a)=>part('rock',...a);
      const shine=(...a)=>part('box',...a,0,0,0,true);
      function flowers(x,y,z,l){
        if(y<1)softSpot(x,y+.008,z,2.63,l+2.31);
        box(0xb74429,x,y+.26,z,.77,.56,l);
        box(cream,x,y+.57,z,.86,.14,l+.08);
        for(let j=-1;j<=1;j++){
          const a=z+j*l*.33;
          rock(j===0?0x78d60a:0x2aaf35,x,y+.82,a,1.13,.89,l*.6);
          if(!low)for(let k=-1;k<=1;k++)ball(k?0xff257b:gold,x+k*.27,y+1.15,a+k*.16,.28,.3,.3);
        }
      }
      function palm(x,z,h){
        softSpot(x,.217,z,3.91,4.12);
        part('pot',0xaa511d,x,h*.5,z,.34,h,.34,0,0,Math.PI);
        if(!low)for(let i=1;i<9;i++)pole(0x834321,x,h*i/9,z,.41-i*.015,.1,.41-i*.015);
        for(let j=0;j<11;j++){
          const a=j*2.4, s=Math.sin(a),c=Math.cos(a), up=j%2;
          const leaf=[0x49cb17,0x97dc09,0x00884a,0x0bae3d][j%4];
          part('jewel',leaf,x+s*.78,h+.32+up*.29,z-c*.78,.87,.42,2.15,-.25-up*.32,a);
          if(!low)part('jewel',leaf,x+2*s,h+.16+up*.71,z-2*c,.8,.35,1.98,.62-up*.28,a);
        }
        for(let j=-1;j<=1;j++)ball(0xdd6815,x+j*.22,h-.11,z-.21,.37,.49,.37);
      }
      function flag(side,z,h){
        const x=side*6.2;
        softSpot(x,.217,z,1.58,1.58);
        part('pot',ink,x,.5,z,.43,.76,.43,0,0,Math.PI);
        pole(gold,x,.86,z,.35,.12,.35);
        pole(ink,x,h/2,z,.12,h,.12);
        ball(gold,x,h+.1,z,.34,.38,.34);
        box(gold,x-side*.8,h-.12,z,1.98,.105,.1);
        for(let j=0;j<3;j++){
          const y=h-.62-j*.9;
          box([red,0xfffbec,0x131737][j],x-side*.9,y,z,1.55,.92,.07);
        }
        part('jewel',gold,x-side*.9,h-1.52,z-.07,.26,.59,.11);
        for(const i of [-1,1])box(gold,x-side*.9+i*.12,h-1.49,z-.07,.13,.34,.07,0,0,i*.23);
      }
      function canopy(side,z,col){
        for(let j=-5;j<=5;j++){
          const a=z+j*.41,cloth=j%2?col:cream;
          box(cloth,side*7.86,3.05,a,3.36,.11,.415,0,0,side*.28);
          box(cloth,side*6.26,2.48,a,.1,.34,.412);
          if(!low)ball(cloth,side*6.26,2.31,a,.14,.33,.414);
        }
        for(const t of [-2.15,2.15])pole(ink,side*6.4,1.4,z+t,.1,2.48,.1);
      }
      function crossing(){
        box(ink,0,10.3,14,26,.63,3.2);
        box(cream,0,10.58,14,26,.2,3.3);
        for(const j of [-1,1]){
          box(0x2774bd,j*6.4,5.25,14,.84,10.5,1.25);
          box(ink,j*5.46,9.27,14,.47,3.4,1,0,0,-j*.98);
        }
        // Blue and yellow metro on a separate viaduct above jetpack height.
        for(let i=-1;i<=1;i++){
          const x=i*7.2;
          box(gold,x,12.05,14,7,2.58,2.4);
          box(0x0055d5,x,11.31,14,7.04,.71,2.46);
          box(cream,x,13.44,14,7.03,.21,2.51);
          const side=extension?1:-1;
          for(let k=-2;k<=2;k++){
            box(ink,x+k*1.35,12.41,14+side*1.23,1.15,1.31,.1);
            box(0x41b1e4,x+k*1.35,12.64,14+side*1.3,.98,.6,.06);
          }
        }
      }
      function coast(){
        // Painted bands of surf, with the boat and its reflection in the bay.
        for(let j=0;j<5;j++)box([0x00e6dd,0x00bfe6,0x008bff,0x0066dd,0x1654c4][j],
          -11.8-j*8,-.105,12,8,.05,24);
        box(0x1654c4,-110,-.11,12,125,.05,24);
        for(let i=0;i<24;i++)shine(i%3?0x72ffff:0xffffff,-9-i*1.26,-.062,(i*7+phase*5)%24,1+i%5,.023,.16);
        if(phase%2===1){
          const x=phase===1?-13:-20;
          softSpot(x,-.073,12,10,4,ink,.74);
          part('pot',0xf33524,x,.45,12,5,1.1,2.1);
          box(cream,x,1,12,4.7,.23,1.9);
          pole(ink,x,4.02,12,.11,6.5,.11);
          for(let i=0;i<2;i++){
            const a=i?1:-1;
            part('cone',i?cream:gold,x+a*.955,3.89,12,2.91,5.27,.87,0,0,a*.24);
          }
          box(red,x+.51,6.94,12,1,.58,.1);
        }
        for(const z of [2,8,14,20]){
          box(cream,-7.44,1.05,z,.56,1.83,.59);
          box(tile,-7.44,1.92,z,.68,.23,.74);
          ball(gold,-7.44,2.17,z,.43,.45,.43);
        }
      }
      function camp(side){
        const x=side*9.8;
        softSpot(x,.218,9,10.3,9.5,0x923322);
        pole(0x9b1839,x,1.56,9,6,3.1,6);
        part('cone',red,x,4.17,9,7.8,2.87,7.8);
        part('cone',gold,x,4.85,9,4.23,1.65,4.23);
        ball(gold,x,5.8,9,.45,.61,.45);
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6,xx=x+Math.cos(a)*3,zz=9+Math.sin(a)*3;
          box(i%3?0x52103a:0xe33847,xx,1.54,zz,.44,3,1.62,0,a);
          box(gold,xx,2.56,zz,.55,.15,1.65,0,a);
          part('jewel',cream,xx,2.17,zz,.84,.67,.46,0,a);
          box(gold,xx,3.15,zz,.68,.14,1.76,0,a);
        }
      }
      function canyon(){
        for(const side of [-1,1]){
          softSpot(side*7,.215,12,5,31,0xa52e1a,.61);
          for(let i=0;i<3;i++){
            const x=side*(16+i*8),z=6+(i+phase*2)*6%18;
            const layers=2+(phase+side+i+4)%4;
            for(let j=0;j<layers;j++){
              const w=14-j*1.58,y=1.3+j*3.1;
              rock([0xbd4b36,0xe47732,0xf09542,0xbe4939,0xe76633][j],x,y,z,w,6.3,w*.87,.1,j*.45);
              rock(0xffb345,x,y+1.72,z,w*.96,2.06,w*.8,0,j*.45);
            }
          }
          for(let i=0;i<5;i++)rock(i%2?0xd75227:0xff8f39,side*(5.7+i%3),.29,2+i*4,1.4,.8,1.9,0,i);
        }
        if(phase===2){
          for(let j=-7;j<=7;j++){
            const a=j*Math.PI/14;
            const x=8.8*Math.sin(a),y=3.1+10*Math.cos(a);
            rock(j%2?0xf48c35:0xda652c,x,y,13,5.25,5.35,6.7,.12,j*.1,-a);
            rock(0xffb642,x*1.07,y+1.45,13,5.5,3.07,6.35,0,j*.14,-a);
            rock(0xff963c,x,y+.6,10.85,3.26,2.77,3.3,.04,j,-a);
          }
          for(const i of [-1,1])rock(0xdb6029,i*9,1.43,13,7.7,7.4,9);
        }else{
          if(phase===1)camp(-1);
          palm(phase%2?7.4:-7.4,17,6.7);
        }
      }
      function temple(){
        for(const side of [-1,1]){
          const x=side*5.45;
          box(0x1134ad,x,3.93,8,1.4,3.75,.13);
          for(const i of [-1,1])box(gold,x+i*.71,3.93,8,.1,3.85,.19);
          pole(ink,x+side*.84,3.08,8,.13,5.96,.13);
          ball(gold,x+side*.84,6.15,8,.36,.44,.36);
          box(gold,x,5.84,8,1.94,.15,.24);
          box(gold,x,3.65,7.9,.13,1.55,.11);
          box(gold,x,4.12,7.9,1,.15,.1);
          for(let j=0;j<12;j++){
            const a=j*Math.PI/6;
            box(gold,x+.28*Math.sin(a),4.58+.42*Math.cos(a),7.9,.155,.265,.12,0,0,Math.PI/2-a);
          }
          if(phase===2){
            box(0xd78236,side*10.5,5.6,16,9.2,11.2,4.6);
            box(0xffc76b,side*10.5,11.28,16,9.6,1,5);
            for(let i=0;i<7;i++){
              const a=side*(6.56+i*1.22);
              box(tile,a,6.68,13.6,.9,7.7,.25);
              part('jewel',gold,a,6.94,13.36,.6,3.66,.37);
            }
          }
          if(phase%2===1)palm(side*8,16,8.62);
        }
        if(phase===2){
          box(0xf49b46,0,10.53,16,13.65,2.17,3.6);
          box(0x0661aa,0,10.53,14.09,13.53,1.54,.28);
          for(let i=-9;i<=9;i++)box(gold,i*.62,10.46,13.88,.42,1.35-.05*Math.abs(i),.11,0,0,-.06*i);
          ball(red,0,10.51,13.61,1.67,1.63,.64);
          box(cream,0,11.73,16,14.46,.4,4.48);
        }
      }
      function lantern(x,y,z,r){
        pole(ink,x,y+1.3*r,z,.07,1.32*r,.07);
        part('pot',0xffdd33,x,y,z,r*1.12,r*1.39,r*1.12,0,0,0,true);
        for(const i of [-1,1])box(0x962152,x+i*r*.39,y,z-r*.32,.084,r*1.41,.11);
        softSpot(x,y,z-r*.67,4.45*r,4.45*r,0xff7612,.49,true);
        softSpot(x,.219,z,6,7,0xff9821,.56);
        part('cone',gold,x,y+r*.98,z,r*1.5,r*.72,r*1.5);
        for(let i=-1;i<=1;i+=2)pole(gold,x,y+i*.68*r,z,1.28*r,.15*r,1.28*r);
        part('jewel',0xffffdc,x,y,z-r*.42,r*.75,r*1.38,r*.48,0,0,0,true);
        part('jewel',gold,x,y-r*1.12,z,r*.35,r*.83,r*.35);
      }
      function arcade(){
        for(const side of [-1,1]){
          for(let j=0;j<3;j++){
            const x=side*(5.02+j*.57),z=2+12*j%17;
            lantern(x,4.33+j*.92,z,.82+j*.19);
            box(0x4c196d,side*7,5.96+j*1.28,z,4.44,.19,.24);
          }
          flowers(side*5.38,.21,8,1.65);
        }
        if(phase===2){
          for(let j=-10;j<=10;j++){
            const a=j*Math.PI/20;
            const x=6.66*Math.sin(a),y=5.76+6.34*Math.cos(a);
            box(0x4d2088,x,y,11,1.44,2.35,1.56,0,0,-a);
            box(gold,x,y,10.12,1.39,1.77,.28,0,0,-a);
            box(0xb91d5a,x,y,9.93,1.11,1.49,.27,0,0,-a);
            part('jewel',0xffff96,x,y,9.71,.72,1.3,.43,0,0,-a,true);
            softSpot(x,y,9.38,2.66,2.66,0xff8d19,.55,true);
          }
          for(const i of [-1,1]){
            pole(0x942885,i*6.64,2.95,11,1.92,6,1.92);
            for(let j=0;j<5;j++)pole(gold,i*6.64,1.15*j+1,11,2.05,.21,2.05);
          }
        }
      }
      // The menu looks back beyond the last simulated track section.
      // Continue its surface into the fog without adding gameplay nodes.
      if(extension){
        const sand=dune||old;
        box(sand?0xe79d55:night?0x653782:0x848899,0,-.17,12,8.6,.24,24);
        for(const side of [-1,1]){
          box(sand?0xf6bc74:0xc4c5cf,side*6.2,.05,12,3.1,.3,24);
          if(!sea||side>0)box(sand?0xd68647:0x847891,side*21,-.11,12,27,.2,24);
        }
        for(let z=.6;z<24;z+=1.5)for(const x of [-2.4,0,2.4]){
          box(city?0x636678:0x94512c,x,-.03,z,2,.08,.35);
        }
      }
      // A dark flange and a polished edge follow each existing rail.
      for(const lane of [-2.4,0,2.4])for(const side of [-1,1]){
        const x=lane+side*.62;
        box(0x242044,x,.02,12,.165,.065,24);
        box(0xabc6ea,x,.078,12,.118,.028,24);
        shine(night?0xffcc87:0xfff9d9,x-.042,.095,12,.028,.008,24);
      }
      // Alternating curb stones give a speed cue without changing the rails.
      for(const side of [-1,1]){
        for(let i=0;i<12;i++)box(i%2?cream:dune?0xd36624:night?gold:ink,
          side*4.46,.18,1+i*2,.534,.42,1.98);
        if(dune || night || old || (sea&&side<0))continue;
        const a=(phase+(side>0?1:0))%4;
        if(a!==3)flag(side,a===1?16:4,6.65);
        if(a!==1)palm(side*6.75,10,6.55+a*.5);
        flowers(side*5.54,.21,a===1?10:16,2.97);
        if(city){
          const x=side*8.52;
          box(0xe1edfa,x,3,12,2,6,21);
          box(0x1451a9,x-side*.9,2.9,12,.35,4.76,20.2);
          for(let j=0;j<4;j++){
            const z=5.25+j*4.5;
            box(0x39b4ec,x-side*1.09,3.63,z,.07,2.98,4.4);
            box(0x9aedff,x-side*1.14,3.63,z-.57,.05,3.31,.27,.44);
            box(0x75dcfe,x-side*1.14,3.63,z+.13,.05,3.31,.79,.44);
            box(ink,x-side*1.16,3,z,.07,4.57,.1);
          }
          for(const h of [1.94,4.32])box(cream,x-side*1.15,h,12,.11,.115,20);
          box(phase%2?gold:0x1ed4e9,x-side*1.22,5.47,12,.18,.26,20);
          box(tile,x,6,12,2.68,.5,21.2);
          for(let j=0;j<5;j++)box(cream,x-side*1.22,3,3+j*4.5,.44,5.74,.53);
          for(let j=0;j<3;j++)flowers(x-side*.9,6.17,6+j*6,5.63);
        }else{
          canopy(side,a===1?5:20,[red,tile,0xff6c11,0x00a887][a]);
          if(!low){
            box(cream,side*8.92,3.88,12,3.17,.21,2.35);
            flowers(side*7.83,3.97,12,2.1);
          }
        }
      }
      if(sea)coast();
      if(dune)canyon();
      if(night)arcade();
      if(old)temple();
      if((city||world==='cairo') && phase===3)crossing();
      const mesh=new T.BufferGeometry();
      mesh.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      mesh.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      mesh.setIndex(idx);mesh.computeBoundingSphere();
      const effects=new T.BufferGeometry();
      effects.setAttribute('position',new T.Float32BufferAttribute(fpos,3));
      effects.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      effects.setAttribute('color',new T.Float32BufferAttribute(fc,4));
      effects.setIndex(fi);
      return {mesh,effects};
    };

    const backdrop = [-48,-72,-96].map((s,i)=>({s,phase:[1,3,2][i],extension:true}));
    // The original reverse section has a bridge or arch directly over
    // the menu camera. Omit just that group from this view.
    let reverseSection;
    const collect=R.collect;
    R.collect=function(node){
      if(reverseSection && node.parent===reverseSection && !node.mesh &&
         node.x===0 && node.z===-12)return;
      return collect.call(this,node);
    };
    function streets(env,s,low,menu,world){
      const active=new Set(), used=new Set();
      reverseSection=undefined;
      for(const chunk of menu ? env.chunks.concat(backdrop) : env.chunks){
        if(menu ? chunk.s>24 : chunk.s<s-42 || chunk.s>s+(low?84:118))continue;
        const distant=!!chunk.extension;
        const biome=distant?world:chunk.world;
        if(menu && chunk.s===-24)reverseSection=chunk.node;
        const phase=menu && chunk.s<0 ? chunk.phase??0 : ((chunk.s/24)%4+4)%4;
        const key=biome+phase+(low||distant)+(distant?'back':'');
        used.add(key);
        if(!sections.has(key))sections.set(key,makeSection(biome,phase,low||distant,distant));
        let mesh=instances.get(chunk);
        const batch=sections.get(key);
        if(!mesh || mesh.geometry!==batch.mesh){
          if(mesh)R.scene.remove(mesh);
          mesh=new T.Mesh(batch.mesh,paint);
          if(batch.effects.index.count)mesh.add(new T.Mesh(batch.effects,softPaint));
          mesh.position.z=-chunk.s;mesh.updateMatrixWorld();
          instances.set(chunk,mesh);R.scene.add(mesh);
        }
        mesh.castShadow=!low && Math.abs(chunk.s-s)<45;
        active.add(chunk);
      }
      for(const [k,m] of instances)if(!active.has(k)){
        R.scene.remove(m);instances.delete(k);
      }
      for(const [k,g] of sections)if(!used.has(k)){g.mesh.dispose();g.effects.dispose();sections.delete(k);}
    }
    function horizon(world,next,blend,s,low,backward){
      for(const [key,m] of skies)if(m.userData.low!==low || (key!==world && (key!==next||!blend))){
        R.scene.remove(m);m.material.map.dispose();m.material.dispose();m.geometry.dispose();skies.delete(key);
      }
      for(const key of new Set(blend?[world,next]:[world])){
        let m=skies.get(key);
        if(!m){
          const map=new T.CanvasTexture(window.rwmPaintSky(key,low,biomes[key][1]));
          map.colorSpace=T.SRGBColorSpace;
          // Curve the panorama around the camera so wide, off-axis menu
          // views never meet the edge of a flat backdrop.
          const panorama=new T.PlaneGeometry(504,126,48,1);
          const pos=panorama.attributes.position;
          for(let i=0;i<pos.count;i++){
            const angle=pos.getX(i)/202;
            pos.setX(i,202*Math.sin(angle));
            pos.setZ(i,202*(1-Math.cos(angle)));
          }
          m=new T.Mesh(panorama,new T.MeshBasicMaterial({
            map,fog:false,transparent:true,depthWrite:false,toneMapped:false
          }));
          m.userData.low=low;
          skies.set(key,m);R.scene.add(m);
        }
        m.material.opacity=key===world?1:blend;
        m.renderOrder=key===world?-10:-9;
        m.rotation.y=backward?Math.PI:0;
        m.position.set(lowMotion.matches?0:2.2*Math.sin(s*.012),54.3,-s+(backward?202:-202));
        m.updateMatrixWorld();
      }
    }

    // The Blender loader clones the facade tints when a building is acquired.
    // Keep that pooling behaviour and vary the street palette by address.
    const use=R.x3Use;
    const walls=[0xffb051,0xf47c48,0xffdb96,0xffb87a,0xf08857,0xffe39c];
    R.x3Use=function(node){
      const d=node.x3,house=d?.c==='world'&&d.b.startsWith('building');
      if(house&&!node.__x3 && d.tint.glass[0]<.9){
        const i=Math.abs(Math.round(node.world[14]/8)+(node.world[12]>0?2:0))%6;
        const coast=d.tint.wall[2]>.65;
        d.tint.wall=rgb(coast?[0xfff4db,0xc9f0ff,0xffd59a][i%3]:walls[i]);
        d.tint.glass=rgb(coast?0x177eed:[0x14a6ac,0x197bd2,0x2863a9][i%3]);
      }
      use.call(this,node);
      // The engine retains several extra blocks past fully opaque fog.
      if(d?.c==='world' && node.__x3 && window.__RWM?.renderer===this){
        const distance=-node.world[14]-window.__RWM.player.s;
        if(distance>this.env.fogFar+6)node.__x3.visible=false;
      }
      if(house && node.__x3){
        // Keep the main street open to the skyline.
        node.__x3.matrix.elements[5]*=.79;
      }
    };
    const render=R.render;
    R.render=function(scene,camera){
      const game=window.__RWM;
      if(game?.renderer===this && game.env?.chunks && game.player){
        const s=game.player.s, env=game.env,low=this.quality==='low';
        const {world,next,blend}=env.worldAt(s);
        // Keep bright stone and pale facades below the flare from night bulbs.
        const bloom=this.composer?.passes.find(pass=>'strength' in pass && 'threshold' in pass);
        if(bloom)bloom.strength=.21+.21*this.env.night;
        const a=palettes[world],b=palettes[next];
        const mix=i=>a[i].map((x,j)=>x+(b[i][j]-x)*blend);
        const menu=game.state==='menu' && camera.z<camera.tz;
        this.env={...this.env,skyTop:mix(0),fog:mix(1),light:mix(2),ambSky:mix(3),ambGround:mix(4),
          fogNear:menu?14:low?30:40,fogFar:menu?77:low?93:121,sun:[0,0,0]};
        for(const node of env.horizons.values())node.visible=false;
        horizon(world,next,blend,s,low,camera.z<camera.tz);
        streets(env,s,low,menu,world);
      }
      return render.call(this,scene,camera);
    };
  }
  window.rwmWorldInit=async function(R,...args){
    const result=await init.call(this,R,...args);
    if(R.kind==='three')install(R);
    return result;
  };
})();
