// Bridge the existing render traversal to instanced art. The simulation keeps
// ownership of every transform, animation pivot, collider, pickup and pool.
(() => {
  const init=window.rwmWorldInit;
  if(!init||!window.rwmTrackModels)return;
  function install(R){
    const T=R.T,build=window.rwmTrackModels(T), reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const material=new T.MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.34,
      envMap:R.envMap,envMapIntensity:.48});
    material.onBeforeCompile=shader=>{
      shader.vertexShader='attribute float finish; varying float vFinish; varying vec3 vLocal;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\n vFinish=finish; vLocal=position;');
      shader.fragmentShader='varying float vFinish; varying vec3 vLocal;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 base=diffuseColor.rgb;
        vec3 V=normalize(vViewPosition);
        float rim=pow(1.0-clamp(dot(normal,V),0.,1.),2.7);
        float strip=pow(max(dot(normal,normalize(vec3(-.45,.72,.5))),0.),9.);
        vec3 refl=reflect(-V,normal);
        float wrap=clamp(dot(normal,normalize(vec3(-.6,1.,.44))),0.,1.);
        outgoingLight*=.54+.35*wrap+.14*smoothstep(0.,1.5,vLocal.y);
        outgoingLight+=base*.064+vec3(.19,.29,.46)*rim+.23*strip;
        if(vFinish>4.5){
          outgoingLight=mix(outgoingLight,base*(.53+.65*wrap)+vec3(.19,.29,.46)*rim,.43);
        }else if(vFinish>3.5){
          // Warm bounce in the recess and cool white glints on the milled rim.
          float sheen=smoothstep(.26,.85,abs(refl.x-.33*refl.y));
          float gleam=pow(max(0.,1.-abs(vLocal.x+vLocal.y*.75+refl.x*.19-.14)*3.4),3.);
          outgoingLight=base*(.78+.68*vLocal.y+.2*sheen+.44*normal.y)
            +vec3(1.,.74,.15)*(.5*rim+.5*strip+.58*gleam)+.19*outgoingLight;
          float cut=pow(abs(dot(normalize(vLocal.xy+vec2(.0001)),normalize(vec2(-.63,.8)))),18.);
          float edge=smoothstep(.305,.361,length(vLocal.xy));
          outgoingLight+=vec3(1.,.88,.54)*edge*(cut*.98+.51*pow(abs(refl.y),6.));
          outgoingLight+=vec3(.35,.29,.095)*smoothstep(.139,.145,abs(vLocal.z));
        }else if(vFinish>2.5){
          outgoingLight=base*1.84+strip*.42;
        }else if(vFinish>.5 && vFinish<1.5){
          float band=fract((refl.x-.42*refl.y)*1.2+(vLocal.x-.44*vLocal.y)*.67);
          float gleam=smoothstep(.41,.43,band)*(1.-smoothstep(.52,.55,band))
            +smoothstep(.59,.60,band)*(1.-smoothstep(.62,.63,band));
          outgoingLight=base*(.36+smoothstep(1.44,2.44,vLocal.y)*1.43)
            +vec3(.18,.42,.76)*(gleam*.49+rim)+.052*strip;
        }else{
          float tint=.8+.23*smoothstep(.07,1.6,vLocal.y);
          outgoingLight*=tint;
          if(vFinish>1.5)outgoingLight+=base*.04+.27*strip;
        }
        #include <opaque_fragment>
      `);
    };

    const halo=new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`
        varying vec2 vP;
        varying vec3 vTint;
        void main(){
          vP=uv*2.-1.;
          vTint=instanceColor;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 vP;
        varying vec3 vTint;
        void main(){
          float d=max(0.,1.-length(vP));
          gl_FragColor=vec4(vTint,d*d*d*.72);
          #include <colorspace_fragment>
        }`
    });
    const batches=new Map(), nodes=new WeakMap(),world=new T.Matrix4(),local=new T.Matrix4();
    const pivot=new T.Matrix4(),flash=new T.Matrix4(),tint=new T.Color();
    function batch(key){
      if(batches.has(key))return batches.get(key);
      const glow=key==='glow',model=glow?{geo:new T.PlaneGeometry(),flares:[]}:build(key);
      if(!model)return null;
      const actor=/^(guard|dog)/.test(key);
      const mesh=new T.InstancedMesh(model.geo,glow?halo:material,glow?192:key.startsWith('coin')?128:actor?4:24);
      mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.name='Track / '+key;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.castShadow=mesh.receiveShadow=!glow&&!key.startsWith('coin');
      R.scene.add(mesh);
      const b={mesh,flares:model.flares};
      batches.set(key,b);
      return b;
    }
    function push(key,matrix,icon=false){
      const b=batch(key);
      if(!b||b.mesh.count>=b.mesh.instanceMatrix.count)return false;
      b.mesh.setMatrixAt(b.mesh.count++,matrix);
      if(!icon&&b.flares.length&&R.quality!=='low'){
        const glows=batch('glow').mesh;
        for(const [x,y,z,size,c] of b.flares){
          if(glows.count===glows.instanceMatrix.count)break;
          flash.makeScale(size,size,1).setPosition(x,y,z).premultiply(matrix);
          glows.setMatrixAt(glows.count,flash);
          glows.setColorAt(glows.count++,tint.setHex(c));
        }
      }
      return true;
    }
    const render=R.render, collect=R.collect, begin=R.x3Begin, flush=R.flush;
    function chase(rig,dog){
      // Fit both silhouettes inside a portrait camera. Offset only the
      // rendered poses, leaving the native chase and recovery distances intact.
      const inset=Math.min(1,Math.max(0,(.72-R.width/R.height)*3.9));
      const pose=joint=>{
        world.fromArray(joint.world);
        world.elements[12]+=inset*(dog?.32:-.45);
        return world;
      };
      if(dog){
        push('dogBody',pose(rig.body));
        push('dogHead',pose(rig.head));
        push('dogTail',pose(rig.tail));
        for(const leg of rig.legs)push('dogLeg',pose(leg));
      }else{
        for(const key of ['body','torso','head','armL','armR','foreL','foreR','legL','legR','shinL','shinR']){
          push('guard'+key.replace(/[LR]$/,''),pose(rig[key]));
        }
      }
    }
    R.render=function(scene,camera){
      const game=window.__RWM;
      if(game?.renderer===this){
        for(const o of game.obstacles.list)nodes.set(o.node,o);
        for(const c of game.collectibles.items)if(c.id==='coin')nodes.set(c.node,c);
      }
      return render.call(this,scene,camera);
    };
    R.x3Begin=function(){
      begin.call(this);
      for(const {mesh} of batches.values())mesh.count=0;
    };
    R.collect=function(node){
      if(!node.visible)return;
      const game=window.__RWM;
      if(node===game?.guard?.rig.root)return chase(game.guard.rig,false);
      if(node===game?.dog?.root)return chase(game.dog,true);
      const item=nodes.get(node);
      if(!item)return collect.call(this,node);
      world.fromArray(node.world);
      const distance=-world.elements[14]-window.__RWM.player.s;
      if(distance>this.env.fogFar+4)return;
      if(item.id==='coin'){
        // Pause visually near the face of the coin so the M reads at a distance.
        const a=node.children[0].ry;
        local.makeRotationY(reduced.matches?.28:a-.43*Math.sin(2*a));
        if(push(distance>(this.quality==='low'?10:25)?'coinFar':'coin',world.multiply(local)))return;
      }else{
        const k=item.kind;
        if(k==='boulder'||push(k,world)){
          if(item.anim)push(k+'Arm',pivot.fromArray(item.anim.world));
          if(k==='ramp')push('trainStopped',pivot.makeTranslation(0,0,-6).premultiply(world));
          return;
        }
      }
      return collect.call(this,node);
    };
    R.flush=function(){
      for(const {mesh} of batches.values()){
        mesh.visible=mesh.count>0;
        if(!mesh.visible)continue;
        this.markRange(mesh.instanceMatrix,mesh.count*16);
        if(mesh.instanceColor)this.markRange(mesh.instanceColor,mesh.count*3);
      }
      return flush.call(this);
    };
    // The HUD, shop and results share the game's 96px coin thumbnail.
    const thumbnail=R.thumbnail;
    R.thumbnail=function(node,w,h,...args){
      if(w===96&&h===96&&node.rx===Math.PI/2&&node.ry===.35){
        const original=this.collect;
        this.collect=()=>push('coin',local.makeRotationY(.33).scale(new T.Vector3(1.83,1.83,1.83)),true);
        try{return thumbnail.call(this,node,w,h,...args);}
        finally{this.collect=original;}
      }
      return thumbnail.call(this,node,w,h,...args);
    };
  }
  window.rwmWorldInit=async function(R,...args){
    const result=await init.call(this,R,...args);
    if(R.kind==='three')install(R);
    return result;
  };
})();
