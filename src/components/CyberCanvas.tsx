import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

import { InteractionState, ModelTransform, ParticleParams } from '../types';
import { MAX_PARTICLE_COUNT, generateOuterSpacePositions, generateNebulaPositions, generateParticleColors, sampleGeometryPositions } from '../utils/particleGenerator';
import { CyberParticleShader } from '../utils/cyberShader';

interface CyberCanvasProps {
  particleParams: ParticleParams;
  interactionState: InteractionState;
  setInteractionState: React.Dispatch<React.SetStateAction<InteractionState>>;
  activeGeometry: THREE.BufferGeometry | null;
  activeModelTransform?: ModelTransform;
  onCanvasClick: () => void;
}

export const CyberCanvas: React.FC<CyberCanvasProps> = ({
  particleParams,
  interactionState,
  setInteractionState,
  activeGeometry,
  activeModelTransform,
  onCanvasClick,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Three.js References
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const composerRef = useRef<EffectComposer | null>(null);
  const bloomPassRef = useRef<UnrealBloomPass | null>(null);
  const pointsRef = useRef<THREE.Points | null>(null);
  const geometryRef = useRef<THREE.BufferGeometry | null>(null);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);

  // Mouse & Touch interaction refs
  const mousePosRef = useRef({ x: 0, y: 0 });
  const isMiddleMouseDownRef = useRef(false);
  const isLeftMouseDownRef = useRef(false);
  const lastMousePosRef = useRef({ x: 0, y: 0 });
  const lastMouseYRef = useRef(0);
  const isDraggingRef = useRef(false);
  const mouseDownPosRef = useRef({ x: 0, y: 0 });

  // Transition animation refs
  const currentTransitionRef = useRef(interactionState.currentMorphState === 'model' ? 1.0 : 0.0);
  const targetTransitionRef = useRef(interactionState.currentMorphState === 'model' ? 1.0 : 0.0);
  const lastSampledKeyRef = useRef<string>('');

  // Smooth rotation & scale refs
  const rotationYRef = useRef(0);
  const targetRotationYRef = useRef(0);
  const rotationXRef = useRef(0);
  const targetRotationXRef = useRef(0);
  const scaleRef = useRef(1.0);
  const targetScaleRef = useRef(1.0);

  // Keep particleParams ref updated for live animation loop
  const particleParamsRef = useRef(particleParams);
  useEffect(() => {
    particleParamsRef.current = particleParams;
    
    const effectTypeMap: Record<string, number> = {
      wave: 0,
      vortex: 1,
      quantum: 2,
      supernova: 3,
      cyberGrid: 4,
      fluid: 5
    };
    const effectTypeIdx = effectTypeMap[particleParams.transitionEffect] ?? 0;

    if (materialRef.current) {
      materialRef.current.uniforms.uPointSize.value = particleParams.pointSize;
      materialRef.current.uniforms.uEffectType.value = effectTypeIdx;
    }
    if (bloomPassRef.current) {
      bloomPassRef.current.strength = particleParams.bloomStrength;
      bloomPassRef.current.radius = particleParams.bloomRadius;
      bloomPassRef.current.threshold = particleParams.bloomThreshold;
    }
  }, [particleParams]);

  // Keep transition state synced
  useEffect(() => {
    targetTransitionRef.current = interactionState.currentMorphState === 'model' ? 1.0 : 0.0;
  }, [interactionState.currentMorphState]);

  // Dynamic Particle Count Draw Range Update
  useEffect(() => {
    if (geometryRef.current) {
      geometryRef.current.setDrawRange(0, particleParams.count);
    }
  }, [particleParams.count]);

  // Update particle colors when theme changes
  useEffect(() => {
    if (geometryRef.current) {
      const newColors = generateParticleColors(MAX_PARTICLE_COUNT, particleParams.colorTheme);
      geometryRef.current.setAttribute('aColor', new THREE.BufferAttribute(newColors, 3));
      geometryRef.current.attributes.aColor.needsUpdate = true;
    }
  }, [particleParams.colorTheme]);

  // Update target model geometry positions when active geometry or alignment transform changes
  useEffect(() => {
    if (!geometryRef.current) return;

    const transformKey = activeModelTransform
      ? `${activeModelTransform.scale}_${activeModelTransform.offsetX}_${activeModelTransform.offsetY}_${activeModelTransform.offsetZ}_${activeModelTransform.rotationX}_${activeModelTransform.rotationY}_${activeModelTransform.rotationZ}`
      : 'default';
    const currentKey = `${activeGeometry ? activeGeometry.uuid : 'nebula'}_${transformKey}`;

    if (lastSampledKeyRef.current === currentKey) {
      return; // Skip duplicate execution caused by timer re-renders
    }
    lastSampledKeyRef.current = currentKey;

    let targetPositions: Float32Array;
    if (activeGeometry) {
      targetPositions = sampleGeometryPositions(activeGeometry, MAX_PARTICLE_COUNT, activeModelTransform);
    } else {
      targetPositions = generateNebulaPositions(MAX_PARTICLE_COUNT);
    }

    // Copy previous target positions into source position attribute to ensure smooth continuous morphing without abrupt jumps
    const existingTargetAttr = geometryRef.current.getAttribute('aTargetPosition') as THREE.BufferAttribute;
    if (existingTargetAttr && existingTargetAttr.array) {
      const prevArray = existingTargetAttr.array as Float32Array;
      geometryRef.current.setAttribute('position', new THREE.BufferAttribute(new Float32Array(prevArray), 3));
      geometryRef.current.attributes.position.needsUpdate = true;
    }

    geometryRef.current.setAttribute('aTargetPosition', new THREE.BufferAttribute(targetPositions, 3));
    geometryRef.current.attributes.aTargetPosition.needsUpdate = true;

    // Trigger smooth particle reconstruction transition into OBJ model outline
    currentTransitionRef.current = 0.0;
    targetTransitionRef.current = 1.0;
  }, [activeGeometry, activeModelTransform]);

  // Initialize Three.js Scene
  useEffect(() => {
    if (!containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    // 1. Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#000406'); // Deep Cyber Space background
    sceneRef.current = scene;

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 1000);
    camera.position.set(0, 0, 24);
    cameraRef.current = camera;

    // 3. WebGL Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
      stencil: false,
      depth: true
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    rendererRef.current = renderer;

    containerRef.current.innerHTML = '';
    containerRef.current.appendChild(renderer.domElement);

    // 4. Postprocessing Unreal Bloom Pass
    const composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      particleParams.bloomStrength,
      particleParams.bloomRadius,
      particleParams.bloomThreshold
    );
    composer.addPass(bloomPass);
    composerRef.current = composer;
    bloomPassRef.current = bloomPass;

    // 5. Build Particle Geometry & Custom Shader Material (up to MAX_PARTICLE_COUNT)
    // Initial particle state: scattered in outer space far outside viewport to fly in from all directions
    const initialSpacePositions = generateOuterSpacePositions(MAX_PARTICLE_COUNT);
    const particleColors = generateParticleColors(MAX_PARTICLE_COUNT, particleParams.colorTheme);

    // Random attribute for noise turbulence variations
    const randoms = new Float32Array(MAX_PARTICLE_COUNT);
    for (let i = 0; i < MAX_PARTICLE_COUNT; i++) {
      randoms[i] = Math.random();
    }

    // Default target positions
    let targetPositions: Float32Array;
    if (activeGeometry) {
      targetPositions = sampleGeometryPositions(activeGeometry, MAX_PARTICLE_COUNT, activeModelTransform);
    } else {
      targetPositions = generateNebulaPositions(MAX_PARTICLE_COUNT);
    }

    currentTransitionRef.current = 0.0;
    targetTransitionRef.current = 1.0;

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(initialSpacePositions, 3));
    geometry.setAttribute('aTargetPosition', new THREE.BufferAttribute(targetPositions, 3));
    geometry.setAttribute('aColor', new THREE.BufferAttribute(particleColors, 3));
    geometry.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 1));
    geometry.setDrawRange(0, particleParams.count);
    geometryRef.current = geometry;

    const material = new THREE.ShaderMaterial({
      vertexShader: CyberParticleShader.vertexShader,
      fragmentShader: CyberParticleShader.fragmentShader,
      uniforms: {
        uTransition: { value: currentTransitionRef.current },
        uTime: { value: 0 },
        uPointSize: { value: particleParams.pointSize },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uPointer: { value: new THREE.Vector3(999, 999, 999) },
        uPointerStrength: { value: 0 },
        uEffectType: { value: 0 }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    materialRef.current = material;

    const points = new THREE.Points(geometry, material);
    pointsRef.current = points;
    scene.add(points);

    // 6. Animation Loop (60FPS high performance)
    let animationFrameId: number;
    let clock = new THREE.Clock();
    let frameCount = 0;
    let lastTime = performance.now();
    let lastFrameTime = performance.now();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const currentTime = performance.now();
      const elapsedTime = clock.getElapsedTime();
      const delta = Math.min((currentTime - lastFrameTime) / 1000.0, 0.1);
      lastFrameTime = currentTime;
      
      // Calculate real FPS
      frameCount++;
      if (currentTime >= lastTime + 1000) {
        const fps = Math.round((frameCount * 1000) / (currentTime - lastTime));
        setInteractionState((prev) => ({ ...prev, fps }));
        frameCount = 0;
        lastTime = currentTime;
      }

      const params = particleParamsRef.current;

      // 2-Second Time-based Dispersal & Reconstruction Morph Transition
      const morphDuration = 2.0; // Fixed 2-second dispersal to reconstruction duration
      const step = delta / Math.max(0.1, morphDuration);

      if (targetTransitionRef.current > currentTransitionRef.current) {
        currentTransitionRef.current = Math.min(targetTransitionRef.current, currentTransitionRef.current + step);
      } else if (targetTransitionRef.current < currentTransitionRef.current) {
        currentTransitionRef.current = Math.max(targetTransitionRef.current, currentTransitionRef.current - step);
      }

      // Smooth Y-axis auto-rotation (rotates smoothly when not dragging)
      if (params.autoRotate && !isDraggingRef.current && !isLeftMouseDownRef.current) {
        targetRotationYRef.current += 0.5 * delta * params.rotationSpeed;
      }

      // Smooth Rotation Damping for Y-axis and X-axis
      const rotDiffY = targetRotationYRef.current - rotationYRef.current;
      rotationYRef.current += rotDiffY * 0.1;

      const rotDiffX = targetRotationXRef.current - rotationXRef.current;
      rotationXRef.current += rotDiffX * 0.1;

      // Smooth Scale Damping
      const scaleDiff = targetScaleRef.current - scaleRef.current;
      scaleRef.current += scaleDiff * 0.12;

      // Dynamic Bloom/Glow Intensity Adjustment based on Scale ("发光强度随缩放进行调整")
      if (bloomPassRef.current) {
        const scaleGlowMultiplier = Math.pow(scaleRef.current, 0.45);
        bloomPassRef.current.strength = params.bloomStrength * scaleGlowMultiplier;
      }

      // Apply transformation to points (3D rotation around X & Y axes)
      if (pointsRef.current) {
        pointsRef.current.rotation.x = rotationXRef.current;
        pointsRef.current.rotation.y = rotationYRef.current;
        pointsRef.current.rotation.z = 0;
        pointsRef.current.scale.set(scaleRef.current, scaleRef.current, scaleRef.current);
      }

      // Update shader uniforms
      if (materialRef.current) {
        materialRef.current.uniforms.uTime.value = elapsedTime;
        materialRef.current.uniforms.uTransition.value = currentTransitionRef.current;
        materialRef.current.uniforms.uPointSize.value = params.pointSize;
        materialRef.current.uniforms.uPointerStrength.value *= 0.9;
      }

      // Render with bloom
      if (composerRef.current) {
        composerRef.current.render();
      }
    };

    animate();

    // Resize Handler
    const handleResize = () => {
      if (!containerRef.current || !rendererRef.current || !cameraRef.current || !composerRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;

      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();

      rendererRef.current.setSize(w, h);
      composerRef.current.setSize(w, h);

      if (materialRef.current) {
        materialRef.current.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio, 2);
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      renderer.dispose();
      geometry.dispose();
      material.dispose();
    };
  }, []);

  // Event Listeners for 3D Drag Rotation & Interactions:
  // 1. Mouse Drag 3D Free Rotation (Yaw & Pitch)
  // 2. Middle Mouse Button Drag / Wheel Scaling
  // 3. Mouse Click Morph Toggle (dist < 5px)

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;

    const deltaX = e.clientX - lastMousePosRef.current.x;
    const deltaY = e.clientY - lastMousePosRef.current.y;
    lastMousePosRef.current = { x: e.clientX, y: e.clientY };

    // Left Mouse Drag 3D Free Rotation (Yaw & Pitch)
    if (isLeftMouseDownRef.current) {
      const dist = Math.hypot(e.clientX - mouseDownPosRef.current.x, e.clientY - mouseDownPosRef.current.y);
      if (dist > 3) {
        isDraggingRef.current = true;
      }
      targetRotationYRef.current += deltaX * 0.008;
      targetRotationXRef.current += deltaY * 0.008;
    }

    // Middle Mouse Drag Scale Logic
    if (isMiddleMouseDownRef.current) {
      const deltaYScale = lastMouseYRef.current - e.clientY;
      const scaleDelta = deltaYScale * 0.008;
      
      targetScaleRef.current = Math.min(Math.max(targetScaleRef.current + scaleDelta, 0.2), 3.5);
      lastMouseYRef.current = e.clientY;
    }

    mousePosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    mouseDownPosRef.current = { x: e.clientX, y: e.clientY };
    lastMousePosRef.current = { x: e.clientX, y: e.clientY };
    isDraggingRef.current = false;

    if (e.button === 0) {
      isLeftMouseDownRef.current = true;
    } else if (e.button === 1) {
      e.preventDefault();
      isMiddleMouseDownRef.current = true;
      lastMouseYRef.current = e.clientY;
      setInteractionState((prev) => ({ ...prev, isMiddleMouseDown: true }));
    }
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLDivElement>) => {
    const dist = Math.hypot(e.clientX - mouseDownPosRef.current.x, e.clientY - mouseDownPosRef.current.y);
    
    if (e.button === 0) {
      isLeftMouseDownRef.current = false;
      if (dist < 5 && !isDraggingRef.current) {
        // Left Click without drag -> Morph Toggle!
        onCanvasClick();
      }
      isDraggingRef.current = false;
    }

    if (e.button === 1) {
      isMiddleMouseDownRef.current = false;
      setInteractionState((prev) => ({ ...prev, isMiddleMouseDown: false }));
    }
  };

  const handleMouseLeave = () => {
    isLeftMouseDownRef.current = false;
    isMiddleMouseDownRef.current = false;
    isDraggingRef.current = false;
    setInteractionState((prev) => ({ ...prev, isMiddleMouseDown: false }));
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      mouseDownPosRef.current = { x: touch.clientX, y: touch.clientY };
      lastMousePosRef.current = { x: touch.clientX, y: touch.clientY };
      isLeftMouseDownRef.current = true;
      isDraggingRef.current = false;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 1 && isLeftMouseDownRef.current) {
      const touch = e.touches[0];
      const deltaX = touch.clientX - lastMousePosRef.current.x;
      const deltaY = touch.clientY - lastMousePosRef.current.y;
      lastMousePosRef.current = { x: touch.clientX, y: touch.clientY };

      const dist = Math.hypot(touch.clientX - mouseDownPosRef.current.x, touch.clientY - mouseDownPosRef.current.y);
      if (dist > 3) {
        isDraggingRef.current = true;
      }

      targetRotationYRef.current += deltaX * 0.008;
      targetRotationXRef.current += deltaY * 0.008;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.changedTouches.length === 1) {
      const touch = e.changedTouches[0];
      const dist = Math.hypot(touch.clientX - mouseDownPosRef.current.x, touch.clientY - mouseDownPosRef.current.y);
      if (dist < 5 && !isDraggingRef.current) {
        onCanvasClick();
      }
    }
    isLeftMouseDownRef.current = false;
    isDraggingRef.current = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    // Wheel scroll also smoothly adjusts scale
    const scaleFactor = e.deltaY > 0 ? 0.92 : 1.08;
    targetScaleRef.current = Math.min(Math.max(targetScaleRef.current * scaleFactor, 0.2), 3.5);
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-screen overflow-hidden cursor-grab active:cursor-grabbing select-none"
      onMouseMove={handleMouseMove}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onWheel={handleWheel}
      onContextMenu={(e) => e.preventDefault()}
    />
  );
};
