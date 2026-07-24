import * as THREE from 'three';

export interface ModelTransform {
  scale: number;        // Scale multiplier (0.2 ~ 3.0)
  offsetX: number;      // X position offset (-10.0 ~ 10.0)
  offsetY: number;      // Y position offset (-10.0 ~ 10.0)
  offsetZ: number;      // Z position offset (-10.0 ~ 10.0)
  rotationX: number;    // Rotation X degrees (0 ~ 360)
  rotationY: number;    // Rotation Y degrees (0 ~ 360)
  rotationZ: number;    // Rotation Z degrees (0 ~ 360)
}

export interface ModelItem {
  id: string;
  name: string;
  type?: 'obj' | 'image' | 'preset';
  source: 'preset' | 'user' | 'custom_preset';
  vertexCount: number;
  faceCount?: number;
  sizeKb?: number;
  geometry?: THREE.BufferGeometry;
  objData?: string;
  active: boolean;
  transform?: ModelTransform;
  particleParams?: ParticleParams;
}

export interface ModelGroup {
  id: string;
  name: string;
  description?: string;
  modelIds: string[];
}

export type ColorTheme = 'cyan-blue' | 'neon-purple' | 'matrix-green' | 'amber-fire' | 'cyber-magenta';

export type TransitionEffect = 'wave' | 'vortex' | 'quantum' | 'supernova' | 'cyberGrid' | 'fluid';

export interface ParticleParams {
  count: number;
  pointSize: number;
  bloomStrength: number;
  bloomRadius: number;
  bloomThreshold: number;
  morphSpeed: number; // morph duration in seconds (e.g. 0.8s)
  noiseIntensity: number;
  colorTheme: ColorTheme;
  transitionEffect: TransitionEffect;
  autoRotate: boolean;
  rotationSpeed: number;
}

export interface InteractionState {
  currentMorphState: 'nebula' | 'model';
  transitionProgress: number; // 0 to 1
  scale: number;
  targetScale: number;
  rotationY: number;
  targetRotationY: number;
  isMiddleMouseDown: boolean;
  isDragging: boolean;
  activeModelId: string;
  activeGroupId: string;
  autoCarousel: boolean;
  carouselInterval: number; // in seconds (e.g., 5s)
  carouselProgress: number; // 0 - 100 percentage
  fps: number;
}
