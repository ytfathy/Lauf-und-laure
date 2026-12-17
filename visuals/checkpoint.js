// Present the existing question, reward and speech controls. Only the
// checkpoint controller owns answers, pause/resume and the 500 m trigger.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const panel = document.getElementById('rwm-cp');
  const result = document.getElementById('rwm-cp-fb');

  new MutationObserver(() => {
    if (panel.hidden) return;
    panel.querySelector('.rwm-cp-body').scrollTop = 0;
  }).observe(panel, {attributes:true, attributeFilter:['hidden']});

  new MutationObserver(() => {
    if (panel.hidden || !result.textContent) return;
    const right = panel.querySelector('.rwm-cp-opt.btn-green');
    if (!right) return;
    const correct = result.classList.contains('ok');
    if (!correct) {
      // Repeat the actual option for readers who can't distinguish red/green.
      result.textContent = 'Richtig ist „' + right.querySelector('span').textContent + '“';
    }
    const body = panel.querySelector('.rwm-cp-body');
    if (result.offsetHeight && body.scrollHeight > body.clientHeight) body.scrollTop = body.scrollHeight;
    if (reduced.matches) return;
    if (!correct) {
      panel.querySelector('.btn-red')?.animate([0,-5,4,-2,0].map(x=>({translate:x+'px'})),{duration:285});
      return;
    }
    const colors = ['#ffcb12','#80f947','#fe6da6','#38e8ff','#fff'];
    for (let i=0; i<26; i++) {
      const flake = document.createElement('i');
      flake.className = 'cp-confetti';
      flake.style.background = colors[i%colors.length];
      flake.style.left = (i%2 ? 94 : 6)+'%';
      panel.append(flake);
      const dx = (i%2 ? -1 : 1)*(24+(i*37)%216);
      const rise = -(60+(i*59)%200);
      const animation = flake.animate([
        {transform:'translateY(0)',opacity:1},
        {transform:'translate('+dx*.48+'px,'+rise+'px) rotate(230deg)',offset:.38},
        {transform:'translate('+dx+'px,160px) rotate(550deg)',opacity:0}
      ],{duration:890+i%4*105,delay:i%5*24,easing:'ease-out',fill:'both'});
      animation.onfinish = animation.oncancel = () => flake.remove();
    }
  }).observe(result,{attributes:true,attributeFilter:['class']});

  const init = window.rwmWorldInit;
  window.rwmWorldInit = async function(R,...args) {
    const res = await init.call(this,R,...args);
    if (R.kind !== 'three' || !R.mods.DRACOLoader) return res;
    let gate, requested = false;
    function load() {
      requested = true;
      const draco = new R.mods.DRACOLoader();
      draco.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/gltf/');
      const loader = new R.mods.GLTFLoader().setDRACOLoader(draco);
      loader.loadAsync('./assets/checkpoint/gate.glb').then(({scene})=>{
        scene.traverse(obj=>{
          if (!obj.isMesh) return;
          obj.castShadow = obj.receiveShadow = true;
          obj.material.envMap = R.envMap;
          obj.material.envMapIntensity = .54;
        });
        gate = scene;
        gate.name = 'Checkpoint arch';
        gate.visible = false;
        R.scene.add(gate);
      }).catch(err=>console.warn('[checkpoint] Could not load arch',err)).finally(()=>draco.dispose());
    }
    const render = R.render;
    R.render = function(scene,camera) {
      const game = window.__RWM;
      if (!requested && game?.state === 'playing') load();
      if (gate && game?.player && window.__RWM_CP) {
        const at = window.__RWM_CP.gateAt(), ahead = at-game.player.s;
        gate.visible = game.state !== 'menu' && ahead < 125 && ahead > -20;
        if (gate.visible) {
          const progress = reduced.matches ? 1 : Math.max(0,Math.min(1,(101-ahead)/36));
          const ease = 1-Math.pow(1-progress,3);
          gate.position.set(0, -10.3*(1-ease), -at);
          gate.updateMatrixWorld();
        }
      }
      return render.call(this,scene,camera);
    };
    return res;
  };
})();
