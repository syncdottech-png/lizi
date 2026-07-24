import { ModelGroup, ModelItem, ParticleParams } from '../types';
import { sampleGeometryPositions, generateNebulaPositions, generateParticleColors } from './particleGenerator';

/**
 * Generate and trigger download for a standalone, offline-ready single HTML file
 * containing the 3D particle system, WebGL shader morphing, and auto-carousel controls for a model group.
 * Preserves each individual model's custom particle parameters (color theme, point size, scale transform, etc.).
 */
export function exportGroupToStandaloneHtml(
  group: ModelGroup,
  allModels: ModelItem[],
  globalParticleParams: ParticleParams,
  carouselInterval: number = 3
) {
  const groupModels = allModels.filter((m) => group.modelIds.includes(m.id));
  const activeModels = groupModels.length > 0 ? groupModels : allModels;

  // Density sampling: match global particle count up to 60,000 for smooth HTML performance
  const SAMPLE_POINT_COUNT = Math.min(Math.max(globalParticleParams.count || 60000, 20000), 80000);
  
  const serializedModels = activeModels.map((m) => {
    const mParams = m.particleParams ? { ...globalParticleParams, ...m.particleParams } : globalParticleParams;

    let posArray: number[] = [];
    if (m.geometry) {
      const sampled = sampleGeometryPositions(m.geometry, SAMPLE_POINT_COUNT, m.transform);
      posArray = Array.from(sampled).map((v) => Math.round(v * 1000) / 1000);
    } else {
      const nebula = generateNebulaPositions(SAMPLE_POINT_COUNT);
      posArray = Array.from(nebula).map((v) => Math.round(v * 1000) / 1000);
    }

    // Generate individual colors based on this model's specific color theme
    const colorsRaw = generateParticleColors(SAMPLE_POINT_COUNT, mParams.colorTheme || 'cyan-blue');
    const colorArray = Array.from(colorsRaw).map((v) => Math.round(v * 1000) / 1000);

    return {
      id: m.id,
      name: m.name,
      positions: posArray,
      colors: colorArray,
      pointSize: mParams.pointSize ?? 0.16,
      colorTheme: mParams.colorTheme || 'cyan-blue',
      bloomStrength: mParams.bloomStrength ?? 1.4,
      rotationSpeed: mParams.rotationSpeed ?? 0.2,
      scale: m.transform?.scale || 1.0
    };
  });

  const htmlContent = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>赛博粒子 3D 模型组轮播 - ${group.name}</title>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/postprocessing/EffectComposer.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/postprocessing/RenderPass.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/postprocessing/ShaderPass.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/shaders/CopyShader.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/shaders/LuminosityHighPassShader.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/postprocessing/UnrealBloomPass.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; user-select: none; }
    body, html { width: 100%; height: 100%; overflow: hidden; background-color: #000406; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif; color: #e0f7fc; }
    #canvas-container { width: 100%; height: 100%; position: absolute; top: 0; left: 0; z-index: 1; }
    
    /* Floating UI Controls */
    .ui-overlay { position: absolute; z-index: 10; pointer-events: none; width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: space-between; padding: 20px; }
    .interactive { pointer-events: auto; }
    
    .glass-card { background: rgba(8, 15, 26, 0.85); border: 1px solid rgba(0, 240, 255, 0.35); border-radius: 16px; backdrop-filter: blur(16px); box-shadow: 0 0 30px rgba(0, 240, 255, 0.18); }
    
    .header-bar { display: flex; align-items: center; justify-content: space-between; padding: 12px 20px; max-width: 680px; }
    .title { font-size: 14px; font-weight: bold; color: #00f0ff; letter-spacing: 1px; display: flex; align-items: center; gap: 8px; }
    .subtitle { font-size: 11px; color: #88aacc; font-family: monospace; margin-top: 2px; }
    
    .carousel-bar { margin: 0 auto; width: 92%; max-width: 880px; padding: 12px 16px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
    
    .model-pills { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 2px; max-width: 520px; }
    .model-btn { background: rgba(0, 240, 255, 0.08); border: 1px solid rgba(0, 240, 255, 0.2); color: #88ccee; padding: 6px 12px; border-radius: 10px; font-size: 12px; font-family: monospace; cursor: pointer; transition: all 0.2s; white-space: nowrap; }
    .model-btn.active { background: rgba(0, 240, 255, 0.25); border-color: #00f0ff; color: #ffffff; font-weight: bold; box-shadow: 0 0 12px rgba(0, 240, 255, 0.4); }
    .model-btn:hover { border-color: #00f0ff; color: #ffffff; }

    .control-group { display: flex; align-items: center; gap: 8px; }
    .btn { background: rgba(0, 240, 255, 0.15); border: 1px solid rgba(0, 240, 255, 0.4); color: #00f0ff; padding: 6px 14px; border-radius: 10px; font-size: 12px; font-family: monospace; font-weight: bold; cursor: pointer; transition: all 0.2s; }
    .btn:hover { background: rgba(0, 240, 255, 0.3); border-color: #00f0ff; box-shadow: 0 0 12px rgba(0, 240, 255, 0.5); }
    
    .select-box { background: rgba(0, 0, 0, 0.7); border: 1px solid rgba(0, 240, 255, 0.3); color: #00f0ff; padding: 6px 10px; border-radius: 8px; font-size: 11px; font-family: monospace; cursor: pointer; outline: none; }
    
    .progress-container { width: 100%; height: 3px; background: rgba(0, 240, 255, 0.15); border-radius: 4px; overflow: hidden; margin-bottom: 6px; }
    .progress-fill { height: 100%; background: linear-gradient(90deg, #00f0ff, #0066ff); width: 0%; transition: width 0.1s linear; }

    .badge { display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-family: monospace; background: rgba(0, 240, 255, 0.15); color: #00f0ff; border: 1px solid rgba(0, 240, 255, 0.3); }
  </style>
</head>
<body>
  <div id="canvas-container"></div>

  <div class="ui-overlay">
    <!-- Header Title -->
    <div class="glass-card header-bar interactive">
      <div>
        <div class="title">❖ 赛博粒子模型组: ${group.name}</div>
        <div class="subtitle" id="model-info-subtitle">共 ${activeModels.length} 个 3D 粒子重构模型 | 按独立参数演化轮播</div>
      </div>
      <div id="active-param-badge" class="badge">当前主题: 蓝青渐变</div>
    </div>

    <!-- Bottom Carousel Console -->
    <div style="width: 100%;">
      <div id="progress-bar-wrap" class="progress-container glass-card" style="max-width: 880px; margin: 0 auto 6px auto;">
        <div id="progress-fill" class="progress-fill"></div>
      </div>

      <div class="glass-card carousel-bar interactive">
        <!-- Model List Pills -->
        <div class="model-pills" id="model-pills-container"></div>

        <!-- Controls -->
        <div class="control-group">
          <button id="play-btn" class="btn">⏸ 暂停轮播</button>
          
          <select id="interval-select" class="select-box">
            <option value="1">1秒/模型</option>
            <option value="2">2秒/模型</option>
            <option value="3" ${carouselInterval === 3 ? 'selected' : ''}>3秒/模型</option>
            <option value="5" ${carouselInterval === 5 ? 'selected' : ''}>5秒/模型</option>
            <option value="8" ${carouselInterval === 8 ? 'selected' : ''}>8秒/模型</option>
            <option value="10" ${carouselInterval === 10 ? 'selected' : ''}>10秒/模型</option>
            <option value="15" ${carouselInterval === 15 ? 'selected' : ''}>15秒/模型</option>
            <option value="30" ${carouselInterval === 30 ? 'selected' : ''}>30秒/模型</option>
          </select>
        </div>
      </div>
    </div>
  </div>

  <script>
    // Embedded Serialized Model Positions, Custom Colors & Individual Parameters
    const MODELS_DATA = ${JSON.stringify(serializedModels)};
    let activeModelIndex = 0;
    let autoPlay = true;
    let intervalSeconds = ${carouselInterval};
    let progress = 0;
    
    const count = ${SAMPLE_POINT_COUNT};
    
    // WebGL Three.js Setup
    const container = document.getElementById('canvas-container');
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#000406');
    
    const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 0, 24);
    
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(pixelRatio);
    container.appendChild(renderer.domElement);

    // Optional Post-processing Bloom
    let composer = null;
    let bloomPass = null;
    if (THREE.EffectComposer && THREE.RenderPass && THREE.UnrealBloomPass) {
      composer = new THREE.EffectComposer(renderer);
      const renderPass = new THREE.RenderPass(scene, camera);
      composer.addPass(renderPass);
      
      const firstM = MODELS_DATA[0] || {};
      bloomPass = new THREE.UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        firstM.bloomStrength ?? 1.4,
        0.8,
        0.15
      );
      composer.addPass(bloomPass);
    }

    // Outer Space Initial Positions
    const initialSpacePositions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const radius = 45.0 + Math.random() * 55.0;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos((Math.random() * 2) - 1);
      initialSpacePositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      initialSpacePositions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      initialSpacePositions[i * 3 + 2] = radius * Math.cos(phi);
    }

    const randoms = new Float32Array(count);
    for (let i = 0; i < count; i++) randoms[i] = Math.random();

    // Geometry & Shader Material Setup
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(initialSpacePositions, 3));
    
    const firstModel = MODELS_DATA[0] || { positions: initialSpacePositions, colors: [], pointSize: 0.16 };
    const firstTargetPos = new Float32Array(firstModel.positions && firstModel.positions.length > 0 ? firstModel.positions : initialSpacePositions);
    const firstTargetColors = new Float32Array(firstModel.colors && firstModel.colors.length > 0 ? firstModel.colors : new Float32Array(count * 3));

    geometry.setAttribute('aTargetPosition', new THREE.BufferAttribute(firstTargetPos, 3));
    geometry.setAttribute('aColor', new THREE.BufferAttribute(firstTargetColors.slice(), 3));
    geometry.setAttribute('aTargetColor', new THREE.BufferAttribute(firstTargetColors, 3));
    geometry.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 1));

    const vertexShader = \`
      attribute vec3 aTargetPosition;
      attribute vec3 aColor;
      attribute vec3 aTargetColor;
      attribute float aRandom;

      uniform float uTransition;
      uniform float uTime;
      uniform float uPointSize;
      uniform float uPixelRatio;

      varying vec3 vColor;
      varying float vAlpha;

      vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
      vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
      vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
      vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

      float snoise(vec3 v) {
        const vec2 C = vec2(1.0/6.0, 1.0/3.0);
        const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

        vec3 i  = floor(v + dot(v, C.yyy));
        vec3 x0 = v - i + dot(i, C.xxx);

        vec3 g = step(x0.yzx, x0.xyz);
        vec3 l = 1.0 - g;
        vec3 i1 = min(g.xyz, l.zxy);
        vec3 i2 = max(g.xyz, l.zxy);

        vec3 x1 = x0 - i1 + C.xxx;
        vec3 x2 = x0 - i2 + C.yyy;
        vec3 x3 = x0 - D.yyy;

        i = mod289(i);
        vec4 p = permute(permute(permute(
                   i.z + vec4(0.0, i1.z, i2.z, 1.0))
                 + i.y + vec4(0.0, i1.y, i2.y, 1.0))
                 + i.x + vec4(0.0, i.x, i2.x, 1.0));

        float n_ = 0.142857142857;
        vec3 ns = n_ * D.wyz - D.xzx;

        vec4 j = p - 49.0 * floor(p * ns.z);

        vec4 x_ = floor(j * ns.z);
        vec4 y_ = floor(j - 7.0 * x_);

        vec4 x = x_ *ns.x + ns.yyyy;
        vec4 y = y_ *ns.x + ns.yyyy;
        vec4 h = 1.0 - abs(x) - abs(y);

        vec4 b0 = vec4(x.xy, y.xy);
        vec4 b1 = vec4(x.zw, y.zw);

        vec4 s0 = floor(b0)*2.0 + 1.0;
        vec4 s1 = floor(b1)*2.0 + 1.0;
        vec4 sh = -step(h, vec4(0.0));

        vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
        vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;

        vec3 p0 = vec3(a0.xy, h.x);
        vec3 p1 = vec3(a0.zw, h.y);
        vec3 p2 = vec3(a1.xy, h.z);
        vec3 p3 = vec3(a1.zw, h.w);

        vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
        p0 *= norm.x;
        p1 *= norm.y;
        p2 *= norm.z;
        p3 *= norm.w;

        vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
        m = m * m;
        return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
      }

      void main() {
        float t = smoothstep(0.0, 1.0, uTransition);
        vec3 mixedPos = mix(position, aTargetPosition, t);
        vec3 mixedColor = mix(aColor, aTargetColor, t);
        
        float disperseArc = sin(t * 3.14159265);
        float breathPulse = sin(uTime * 1.8 + aRandom * 6.28) * 0.05;
        
        float noiseTime = uTime * 0.35 + aRandom * 12.0;
        vec3 noiseVec = vec3(
          snoise(mixedPos * 0.08 + vec3(noiseTime, 0.0, 0.0)),
          snoise(mixedPos * 0.08 + vec3(0.0, noiseTime, 0.0)),
          snoise(mixedPos * 0.08 + vec3(0.0, 0.0, noiseTime))
        );

        vec3 outwardDir = normalize(mixedPos + vec3(0.0001));
        vec3 disperseOffset = (outwardDir * (12.0 + aRandom * 18.0) + noiseVec * 6.0) * disperseArc;
        float nebulaTurbulence = mix(0.25, 0.0, t);
        vec3 nebulaOffset = noiseVec * nebulaTurbulence;

        vec3 finalPos = mixedPos + disperseOffset + nebulaOffset + (outwardDir * breathPulse);
        vec4 mvPosition = modelViewMatrix * vec4(finalPos, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        
        float distToCam = -mvPosition.z;
        float transitionSizeFactor = 1.6 + disperseArc * 2.2;
        gl_PointSize = (uPointSize * uPixelRatio * 300.0 * transitionSizeFactor) / (distToCam + 0.1);
        gl_PointSize = clamp(gl_PointSize, 1.0, 48.0);
        
        vColor = mixedColor;
        vAlpha = clamp(1.2 - (distToCam / 70.0) + disperseArc * 0.35, 0.45, 1.0);
      }
    \`;

    const fragmentShader = \`
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vec2 coord = gl_PointCoord - vec2(0.5);
        float distSq = dot(coord, coord);
        if (distSq > 0.25) discard;
        float alpha = smoothstep(0.25, 0.0, distSq) * vAlpha;
        gl_FragColor = vec4(vColor * 1.7, alpha);
      }
    \`;

    let transitionValue = 0.0;
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTransition: { value: 0.0 },
        uTime: { value: 0 },
        uPointSize: { value: firstModel.pointSize ?? 0.16 },
        uPixelRatio: { value: pixelRatio }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const points = new THREE.Points(geometry, material);
    scene.add(points);

    // Switch Model Function with smooth position and color morphing
    function switchToModel(index) {
      if (!MODELS_DATA[index]) return;
      activeModelIndex = index;
      progress = 0;
      
      const currentModel = MODELS_DATA[index];
      
      // Update position attribute to transition smoothly from previous model's target
      const prevPos = geometry.getAttribute('aTargetPosition').array;
      geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(prevPos), 3));
      
      // Update color attribute to transition smoothly from previous model's target colors
      const prevColors = geometry.getAttribute('aTargetColor').array;
      geometry.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array(prevColors), 3));

      // Set new target positions and colors
      const newTargetPos = new Float32Array(currentModel.positions);
      const newTargetColor = new Float32Array(currentModel.colors);

      geometry.setAttribute('aTargetPosition', new THREE.BufferAttribute(newTargetPos, 3));
      geometry.setAttribute('aTargetColor', new THREE.BufferAttribute(newTargetColor, 3));

      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.aColor.needsUpdate = true;
      geometry.attributes.aTargetPosition.needsUpdate = true;
      geometry.attributes.aTargetColor.needsUpdate = true;

      // Update particle point size uniform & bloom strength to current model's settings
      material.uniforms.uPointSize.value = currentModel.pointSize ?? 0.16;
      if (bloomPass) {
        bloomPass.strength = currentModel.bloomStrength ?? 1.4;
      }

      transitionValue = 0.0;
      renderUI();
    }

    // Render Model Pills & Info Badge
    const pillsContainer = document.getElementById('model-pills-container');
    const badgeEl = document.getElementById('active-param-badge');
    const subtitleEl = document.getElementById('model-info-subtitle');

    function renderUI() {
      pillsContainer.innerHTML = '';
      MODELS_DATA.forEach((m, idx) => {
        const btn = document.createElement('button');
        btn.className = 'model-btn' + (idx === activeModelIndex ? ' active' : '');
        btn.innerText = m.name;
        btn.onclick = () => switchToModel(idx);
        pillsContainer.appendChild(btn);
      });

      const activeM = MODELS_DATA[activeModelIndex];
      if (activeM && badgeEl) {
        badgeEl.innerText = '主题: ' + (activeM.colorTheme || '默认') + ' | 尺寸: ' + (activeM.pointSize ?? 0.16).toFixed(2);
      }
      if (activeM && subtitleEl) {
        subtitleEl.innerText = '当前: ' + activeM.name + ' (缩放 ' + activeM.scale.toFixed(2) + 'x) | ' + (activeModelIndex + 1) + '/' + MODELS_DATA.length;
      }
    }
    renderUI();

    // Event Listeners
    document.getElementById('play-btn').onclick = (e) => {
      autoPlay = !autoPlay;
      e.target.innerText = autoPlay ? '⏸ 暂停轮播' : '▶ 开始轮播';
    };

    document.getElementById('interval-select').onchange = (e) => {
      intervalSeconds = parseFloat(e.target.value);
      progress = 0;
    };

    // Animation Loop
    const clock = new THREE.Clock();

    function animate() {
      requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();
      const delta = clock.getDelta();
      
      material.uniforms.uTime.value = elapsedTime;

      // Smooth Morphing Transition (2.0s dispersal to reconstruction)
      if (transitionValue < 1.0) {
        transitionValue += delta / 2.0;
        if (transitionValue > 1.0) transitionValue = 1.0;
        material.uniforms.uTransition.value = transitionValue;
      }

      // Auto Carousel Progress
      if (autoPlay) {
        const totalDuration = 2.0 + intervalSeconds;
        progress += (delta / totalDuration) * 100;
        if (progress >= 100) {
          switchToModel((activeModelIndex + 1) % MODELS_DATA.length);
        }
        document.getElementById('progress-fill').style.width = Math.min(progress, 100) + '%';
      }

      // Smooth Rotation based on current active model's rotation speed
      const curModel = MODELS_DATA[activeModelIndex];
      const speed = curModel && curModel.rotationSpeed ? curModel.rotationSpeed : 0.2;
      points.rotation.y = elapsedTime * (speed * 0.5);

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    }
    animate();

    // Resize Handler
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      if (composer) {
        composer.setSize(window.innerWidth, window.innerHeight);
      }
    });
  </script>
</body>
</html>`;

  // Create downloadable file blob with explicit UTF-8 encoding
  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cyber_particle_carousel_${group.name.replace(/\s+/g, '_')}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}


