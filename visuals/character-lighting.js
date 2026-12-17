// Inject after rwm-world, before the game's module starts.
// Camera-relative softbox lighting for the character materials only.
(() => {
  const init = window.rwmWorldInit;
  if (!init) return;

  const softbox = `
    vec3 viewRay = normalize(vViewPosition);
    vec3 keyDir = normalize(vec3(-0.88, 0.56, 0.62));
    float key = smoothstep(-0.18, 0.92, dot(normal, keyDir));
    float upLight = clamp(normal.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 studio = mix(vec3(0.16, 0.12, 0.19), vec3(0.32, 0.42, 0.60), upLight);
    studio += key * vec3(1.20, 1.08, 0.92);
    // Keep light and shadow from the current world, including festival night.
    outgoingLight = outgoingLight * 0.37 + diffuseColor.rgb * studio * 0.84;
    float facing = clamp(dot(viewRay, normal), 0.0, 1.0);
    float edge = (1.0 - facing) * (1.0 - facing);
    float cool = smoothstep(0.25, 1.0, dot(normal, normalize(vec3(-0.97, 0.62, -0.14))));
    float warm = smoothstep(0.18, 1.0, dot(normal, normalize(vec3(0.90, 0.72, -0.24))));
    vec3 rim = vec3(0.38, 0.66, 1.0) * cool + vec3(1.0, 0.69, 0.34) * warm;
    outgoingLight += rim * (0.10 + 1.12 * edge);
    float shine = max(dot(normal, normalize(viewRay + keyDir)), 0.0);
    outgoingLight += vec3(1.0, 0.90, 0.79) * pow(shine, 12.0 + 30.0 * (1.0 - roughness)) *
                     (0.020 + 0.17 * (1.0 - smoothstep(0.38, 0.61, roughness)));
    #ifdef USE_COLOR_ALPHA
      // These materials are opaque. The fourth vertex channel holds the
      // Blender contact shade. It also softens highlights inside creases.
      outgoingLight *= mix(0.13, 1.0, vColor.a);
    #endif
  `;

  const materials = new WeakSet();
  function lightMesh(mesh) {
    const mat = mesh.material;
    if (!mat?.isMeshStandardMaterial || materials.has(mat)) return;
    materials.add(mat);
    const compile = mat.onBeforeCompile;
    const key = mat.customProgramCacheKey();
    mat.onBeforeCompile = function(shader, renderer) {
      compile.call(this, shader, renderer);
      const output = '#include <opaque_fragment>';
      shader.fragmentShader = shader.fragmentShader.replace(output, softbox + output);
    };
    mat.customProgramCacheKey = () => key + '-rwm-softbox-v1';
    mat.needsUpdate = true;
  }

  function addFootShadow(renderer) {
    const T = renderer.T;
    const surface = document.createElement('canvas');
    surface.width = surface.height = 64;
    const ctx = surface.getContext('2d');
    const shade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    shade.addColorStop(0, 'rgba(9,6,23,0.67)');
    shade.addColorStop(0.42, 'rgba(9,6,23,0.44)');
    shade.addColorStop(1, 'rgba(9,6,23,0)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 64, 64);
    const mat = new T.MeshBasicMaterial({
      map: new T.CanvasTexture(surface), transparent: true, depthWrite: false,
      toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1
    });
    const shadow = new T.Mesh(new T.PlaneGeometry(1, 1), mat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.visible = false;
    renderer.scene.add(shadow);
    const render = renderer.render;
    renderer.render = function(scene, camera) {
      const game = window.__RWM;
      const ground = game?.fx?.shadow;
      // Low already draws its own blob. Follow the game's ground calculation
      // so ramps, trains, jumps and lane changes use the same height.
      shadow.visible = !!(ground && this.shadows && game.rig?.root.visible && !game.player.flying);
      if (shadow.visible) {
        const gap = Math.max(0, game.player.y - ground.y);
        shadow.position.set(ground.x, ground.y + 0.016, ground.z);
        shadow.scale.set(ground.sx * 1.04, ground.sz * 0.78, 1);
        mat.opacity = 1 / (1 + gap * 2.4);
      }
      return render.call(this, scene, camera);
    };
  }

  // Browsers deny fetch() of sibling GLBs on file:// pages. A classic script
  // can read the local pack without changing the browser's security settings.
  // HTTP builds and self-contained previews never request this pack.
  let localPack;
  window.rwmLoadModel = async function(loader, path) {
    if (location.protocol !== 'file:' || path.startsWith('data:')) {
      return loader.loadAsync(path);
    }
    localPack ??= new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = './assets/local-models.js';
      script.onload = () => resolve(window.rwmLocalModels);
      script.onerror = () => reject(new Error('Missing assets/local-models.js'));
      document.head.append(script);
    });
    const models = await localPack;
    if (!models?.[path]) throw new Error('Missing local model ' + path);
    const bytes = Uint8Array.from(atob(models[path]), c => c.charCodeAt(0));
    return loader.parseAsync(bytes.buffer, '');
  };

  // On the web only the selected look is needed at startup.
  async function streamLooks(renderer, paths) {
    const { GLTFLoader, DRACOLoader } = renderer.mods;
    if (!GLTFLoader || !DRACOLoader) return;
    const decoder = new DRACOLoader();
    decoder.setWorkerLimit(2);
    const loader = new GLTFLoader().setDRACOLoader(decoder);
    const models = new Map(), loading = new Map(), visible = new Set();
    const joints = ['body','torso','head','armL','armR','foreL','foreR','legL','legR','shinL','shinR'];
    function load(id) {
      if (!Object.hasOwn(paths, id)) return;
      if (!loading.has(id)) loading.set(id, window.rwmLoadModel(loader, paths[id] + '.glb').then(({scene}) => {
        const bones = new Map(joints.map(name => [name, scene.getObjectByName(name)]));
        if ([...bones.values()].some(bone => !bone)) throw Error('Incomplete character rig');
        for (const bone of bones.values()) {
          bone.matrixAutoUpdate = false;
          bone.visible = false;
          bone.traverse(mesh => {
            if (!mesh.isMesh) return;
            mesh.castShadow = mesh.receiveShadow = true;
            mesh.material.envMap = renderer.envMap;
            mesh.material.envMapIntensity = .5;
            lightMesh(mesh);
          });
          renderer.scene.add(bone);
        }
        models.set(id, bones);
      }).catch(error => {
        console.warn('[looks] Using built-in character', id, error);
        models.set(id, null);
      }));
      return loading.get(id);
    }
    const thumb = renderer.thumbnail, begin = renderer.x3Begin, use = renderer.x3Use;
    renderer.thumbnail = function(node, width, height, ...args) {
      const id = node.children[0]?.x3?.c;
      if (width === 128 && height === 128 && Object.hasOwn(paths, id)) return paths[id] + '.webp';
      return thumb.call(this, node, width, height, ...args);
    };
    renderer.x3Begin = function() {
      for (const bone of visible) bone.visible = false;
      visible.clear();
      begin.call(this);
    };
    renderer.x3Use = function(node) {
      const {c:id, b:key} = node.x3;
      if (!Object.hasOwn(paths, id) || models.get(id) === null) return use.call(this, node);
      if (!models.has(id)) { load(id); return; }
      const bone = models.get(id).get(key);
      if (!bone) return use.call(this, node);
      bone.matrix.fromArray(node.world);
      bone.matrixWorldNeedsUpdate = bone.visible = true;
      node.__x3 = bone;
      visible.add(bone);
    };
    await load(window.__RWM?.save?.data?.selectedLook || 'malek');
  }

  window.rwmWorldInit = function(renderer, ...args) {
    const use = renderer.x3Use;
    if (renderer.kind === 'three' && typeof use === 'function') {
      addFootShadow(renderer);
      if (window.rwmLooks) {
        return Promise.all([init.call(this, renderer, ...args), streamLooks(renderer, window.rwmLooks)])
          .then(([result]) => result);
      }
      renderer.x3Use = function(node) {
        const fresh = !node.__x3;
        use.call(this, node);
        if (fresh && Object.hasOwn(window.__RWM_CHARS, node.x3?.c)) {
          node.__x3?.traverse(lightMesh);
        }
      };
    }
    return init.call(this, renderer, ...args);
  };
})();
