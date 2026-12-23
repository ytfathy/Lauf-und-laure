// Secondary animation stays on the render side of the frame. Restore the
// pose before returning so the next simulation tick starts from its own rig.
(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const init = window.rwmWorldInit;
  window.rwmWorldInit = async function(R,...args){
    const result = await init.call(this,R,...args);
    const render = R.render;
    let fast = false;
    R.render = function(scene, camera){
      const game = window.__RWM, rig = game?.rig, anim = game?.anim;
      const sprint = !motion.matches && game?.state==='playing' && !game.crashed &&
        game.quality!=='low' && (game.powers.has('speed') || game.speed>24);
      if (sprint!==fast) {
        fast = sprint;
        root.classList.toggle('rwm-fast', fast);
      }
      if (!rig || !anim || game.renderer !== this) return render.call(this,scene,camera);
      const menu = game.state==='menu' && game.camera.mode==='menu';
      const rootX = rig.root.x;
      if (menu && this.cssW>=700 && this.cssW>this.cssH) rig.root.x-=1.31;
      const {state, t, phase, lean} = anim;
      const body = rig.body, head = rig.head, torso = rig.torso;
      const x = body.x, yaw = torso.ry, roll = head.rz, nod = head.rx, turn = head.ry;
      switch (motion.matches ? '' : state) {
        case 'idle':
          head.rz += .037*Math.sin(t*1.9);
          head.ry += .072*Math.sin(t*1.47);
          break;
        case 'run':
          body.x += .021*Math.sin(phase);
          torso.ry += .094*Math.sin(phase);
          head.ry -= .051*Math.sin(phase)+.15*lean;
          head.rz += .13*lean;
          break;
        case 'jump': case 'fall':
          head.rz += .079*Math.sin(Math.min(1,t*3)*Math.PI);
          break;
        case 'slide':
          torso.ry += .14;
          head.ry -= .12;
          break;
        case 'stumble': case 'crash':
          head.rz += Math.sin(t*17)*.23*Math.exp(-4*t);
          break;
        case 'victory':
          head.rx += .086*Math.sin(t*6);
          torso.ry += .17*Math.sin(t*4);
          break;
      }
      try { return render.call(this,scene,camera); }
      finally { rig.root.x=rootX;body.x=x;torso.ry=yaw;head.rz=roll;head.rx=nod;head.ry=turn; }
    };
    return result;
  };

  // Use the rendered numbers as the source. Never write into React text
  // nodes or the game's score, inventory or save data.
  function countUp(element) {
    if (!element || motion.matches) return;
    const label = element.textContent.trim();
    const total = Number(label.replaceAll(',',''));
    if (!Number.isSafeInteger(total) || total<=0) return;
    const begin = performance.now();
    const tick = now => {
      const f = Math.min(1,Math.max(0,(now-begin)/720));
      if (f===1 || !element.isConnected || motion.matches) {
        element.removeAttribute('data-tally');
        return;
      }
      element.dataset.tally = Math.round(total*(1-(1-f)**3)).toLocaleString('en-US');
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function watchRun(hud) {
    const coins = hud.querySelector('.hud-stats .chip:nth-child(2) b');
    if (!coins) return;
    const observer = new MutationObserver(()=>{
      if (motion.matches || !coins.isConnected) return;
      coins.animate([{scale:1},{scale:1.27,color:'#fff78e'},{scale:1}],{duration:200});
      const chip=coins.parentElement;
      if (chip.querySelector('.coin-glint') || window.__RWM?.quality==='low') return;
      for(let i=0;i<4;i++){
        const star=document.createElement('i');
        star.className='coin-glint';
        chip.append(star);
        const anim=star.animate([
          {transform:'translate(0,0) scale(.6)'},
          {transform:'translate('+(-27+i*17)+'px,'+(30+i%2*15)+'px) rotate(95deg) scale(.25)',opacity:0}
        ],{duration:340,easing:'ease-out'});
        anim.onfinish=anim.oncancel=()=>star.remove();
      }
    });
    observer.observe(coins,{childList:true,characterData:true,subtree:true});
  }

  const root = document.getElementById('root');
  new MutationObserver(mutations=>{
    for(const mutation of mutations)for(const node of mutation.addedNodes){
      if(node.nodeType!==1)continue;
      if (node.matches('.hud'))watchRun(node);
      const score=node.matches('.final-score')?node:node.querySelector('.final-score');
      if (score){
        countUp(score);
        countUp(score.parentElement.querySelector('.stat-grid .stat:nth-child(3) b'));
      }
    }
  }).observe(root,{childList:true,subtree:true});
})();
