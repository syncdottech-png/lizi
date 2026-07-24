import * as THREE from 'three';
import { ColorTheme, ModelTransform } from '../types';

export const MAX_PARTICLE_COUNT = 300000; // 最大缓冲区30万粒子
export const PARTICLE_COUNT = 180000; // 默认18万粒子

export function generateOuterSpacePositions(count: number = MAX_PARTICLE_COUNT): Float32Array {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const radius = 45.0 + Math.random() * 55.0; // Outer space positions far outside screen
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos((Math.random() * 2) - 1);

    positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
    positions[i3 + 2] = radius * Math.cos(phi);
  }
  return positions;
}

/**
 * Generate positions for the "Chaotic Nebula" (混沌星云)
 */
export function generateNebulaPositions(count: number = MAX_PARTICLE_COUNT): Float32Array {
  const positions = new Float32Array(count * 3);
  const arms = 5; // Spiral arms

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    
    // Mix spiral arm galaxy and chaotic outer nebula cloud
    if (Math.random() > 0.3) {
      // Spiral Galaxy Arm
      const radius = Math.pow(Math.random(), 1.8) * 18.0 + 0.5;
      const armIndex = i % arms;
      const armAngle = (armIndex / arms) * Math.PI * 2;
      const spinAngle = radius * 0.4;
      
      const totalAngle = armAngle + spinAngle + (Math.random() - 0.5) * 0.6;
      
      // Random dispersion around arms
      const dispersion = (Math.random() - 0.5) * (radius * 0.25 + 0.2);
      const heightDispersion = (Math.random() - 0.5) * (radius * 0.2 + 0.3);

      positions[i3] = Math.cos(totalAngle) * radius + dispersion;
      positions[i3 + 1] = heightDispersion;
      positions[i3 + 2] = Math.sin(totalAngle) * radius + dispersion;
    } else {
      // Outer Chaotic Nebula Cluster with Noise
      const radius = 5.0 + Math.random() * 22.0;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos((Math.random() * 2) - 1);

      positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.6; // Slightly flattened
      positions[i3 + 2] = radius * Math.cos(phi);
    }
  }

  return positions;
}

/**
 * Generate color buffer for particles based on theme (default Cyan-Blue gradient)
 */
export function generateParticleColors(count: number = MAX_PARTICLE_COUNT, theme: ColorTheme = 'cyan-blue'): Float32Array {
  const colors = new Float32Array(count * 3);
  
  let color1 = new THREE.Color(0x00f0ff); // Cyan
  let color2 = new THREE.Color(0x0044ff); // Deep Blue
  let color3 = new THREE.Color(0x7000ff); // Purple accent

  if (theme === 'neon-purple') {
    color1 = new THREE.Color(0xff00d0);
    color2 = new THREE.Color(0x7000ff);
    color3 = new THREE.Color(0x00ffff);
  } else if (theme === 'matrix-green') {
    color1 = new THREE.Color(0x00ff66);
    color2 = new THREE.Color(0x008833);
    color3 = new THREE.Color(0x88ff00);
  } else if (theme === 'amber-fire') {
    color1 = new THREE.Color(0xffaa00);
    color2 = new THREE.Color(0xff2200);
    color3 = new THREE.Color(0xffff00);
  } else if (theme === 'cyber-magenta') {
    color1 = new THREE.Color(0xff0055);
    color2 = new THREE.Color(0x00e5ff);
    color3 = new THREE.Color(0xff00ff);
  }

  const tempColor = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const ratio = Math.random();
    
    if (ratio < 0.7) {
      tempColor.copy(color1).lerp(color2, ratio / 0.7);
    } else {
      tempColor.copy(color2).lerp(color3, (ratio - 0.7) / 0.3);
    }

    // Add subtle brightness variation
    const brightness = 0.8 + Math.random() * 0.4;
    colors[i3] = tempColor.r * brightness;
    colors[i3 + 1] = tempColor.g * brightness;
    colors[i3 + 2] = tempColor.b * brightness;
  }

  return colors;
}

/**
 * Sample points on the surface or geometry of a THREE.BufferGeometry
 */
export function sampleGeometryPositions(
  geometry: THREE.BufferGeometry,
  targetCount: number = MAX_PARTICLE_COUNT,
  transform?: ModelTransform
): Float32Array {
  const targetPositions = new Float32Array(targetCount * 3);
  
  // Clone geometry, compute bounding box & center it
  const geo = geometry.clone();
  geo.computeBoundingBox();
  
  if (geo.boundingBox) {
    const center = new THREE.Vector3();
    geo.boundingBox.getCenter(center);
    geo.translate(-center.x, -center.y, -center.z);

    const size = new THREE.Vector3();
    geo.boundingBox.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z);
    
    if (maxDim > 0) {
      const scaleFactor = 12.0 / maxDim; // Standard base normalize
      geo.scale(scaleFactor, scaleFactor, scaleFactor);
    }
  }

  // Apply individual ModelTransform alignment parameters
  if (transform) {
    if (transform.rotationX) geo.rotateX(THREE.MathUtils.degToRad(transform.rotationX));
    if (transform.rotationY) geo.rotateY(THREE.MathUtils.degToRad(transform.rotationY));
    if (transform.rotationZ) geo.rotateZ(THREE.MathUtils.degToRad(transform.rotationZ));
    if (transform.scale && transform.scale !== 1.0) {
      geo.scale(transform.scale, transform.scale, transform.scale);
    }
    if (transform.offsetX || transform.offsetY || transform.offsetZ) {
      geo.translate(transform.offsetX || 0, transform.offsetY || 0, transform.offsetZ || 0);
    }
  }

  const posAttribute = geo.getAttribute('position');
  if (!posAttribute) return generateNebulaPositions(targetCount);

  const indexAttribute = geo.getIndex();
  const positionArray = posAttribute.array;

  if (indexAttribute && indexAttribute.count >= 3) {
    // Face-area weighted surface sampling
    const indices = indexAttribute.array;
    const triangleCount = indices.length / 3;
    const faceAreas: number[] = new Array(triangleCount);
    let totalArea = 0;

    const vA = new THREE.Vector3();
    const vB = new THREE.Vector3();
    const vC = new THREE.Vector3();

    for (let i = 0; i < triangleCount; i++) {
      const a = indices[i * 3] * 3;
      const b = indices[i * 3 + 1] * 3;
      const c = indices[i * 3 + 2] * 3;

      vA.set(positionArray[a], positionArray[a + 1], positionArray[a + 2]);
      vB.set(positionArray[b], positionArray[b + 1], positionArray[b + 2]);
      vC.set(positionArray[c], positionArray[c + 1], positionArray[c + 2]);

      // Cross product area
      const area = vB.clone().sub(vA).cross(vC.clone().sub(vA)).length() * 0.5;
      faceAreas[i] = area;
      totalArea += area;
    }

    // Cumulative Distribution Function
    const cdf = new Float32Array(triangleCount);
    let acc = 0;
    for (let i = 0; i < triangleCount; i++) {
      acc += faceAreas[i] / (totalArea || 1);
      cdf[i] = acc;
    }

    // Binary search helper
    const pickFace = () => {
      const r = Math.random();
      let low = 0, high = triangleCount - 1;
      while (low < high) {
        const mid = (low + high) >> 1;
        if (cdf[mid] < r) low = mid + 1;
        else high = mid;
      }
      return low;
    };

    for (let i = 0; i < targetCount; i++) {
      const i3 = i * 3;
      const faceIdx = pickFace();

      const a = indices[faceIdx * 3] * 3;
      const b = indices[faceIdx * 3 + 1] * 3;
      const c = indices[faceIdx * 3 + 2] * 3;

      vA.set(positionArray[a], positionArray[a + 1], positionArray[a + 2]);
      vB.set(positionArray[b], positionArray[b + 1], positionArray[b + 2]);
      vC.set(positionArray[c], positionArray[c + 1], positionArray[c + 2]);

      // Barycentric coordinates
      let r1 = Math.random();
      let r2 = Math.random();
      if (r1 + r2 > 1) {
        r1 = 1 - r1;
        r2 = 1 - r2;
      }
      const r3 = 1 - r1 - r2;

      // Surface position + tiny jitter for thickness/glow
      const jitterX = (Math.random() - 0.5) * 0.12;
      const jitterY = (Math.random() - 0.5) * 0.12;
      const jitterZ = (Math.random() - 0.5) * 0.12;

      targetPositions[i3] = vA.x * r1 + vB.x * r2 + vC.x * r3 + jitterX;
      targetPositions[i3 + 1] = vA.y * r1 + vB.y * r2 + vC.y * r3 + jitterY;
      targetPositions[i3 + 2] = vA.z * r1 + vB.z * r2 + vC.z * r3 + jitterZ;
    }
  } else {
    // Non-indexed sampling by vertices
    const vertexCount = posAttribute.count;
    for (let i = 0; i < targetCount; i++) {
      const i3 = i * 3;
      const idx = (i % vertexCount) * 3;
      
      const jitter = (Math.random() - 0.5) * 0.15;
      targetPositions[i3] = positionArray[idx] + jitter;
      targetPositions[i3 + 1] = positionArray[idx + 1] + jitter;
      targetPositions[i3 + 2] = positionArray[idx + 2] + jitter;
    }
  }

  geo.dispose();
  return targetPositions;
}

/**
 * Generate Procedural Preset Geometries
 */
export function createPresetGeometry(type: 'skull' | 'torusKnot' | 'cyberSphere' | 'lotus' | 'star' | 'helix' | 'pyramid'): THREE.BufferGeometry {
  if (type === 'helix') {
    // Procedural DNA Double Helix geometry
    return new THREE.TorusKnotGeometry(4.0, 0.8, 180, 24, 3, 7);
  } else if (type === 'pyramid') {
    // Quantum Octahedron / Pyramid core
    return new THREE.OctahedronGeometry(5.2, 2);
  } else if (type === 'torusKnot') {
    return new THREE.TorusKnotGeometry(4.5, 1.4, 250, 48, 2, 3);
  } else if (type === 'cyberSphere') {
    const geo = new THREE.IcosahedronGeometry(5.5, 4);
    return geo;
  } else if (type === 'lotus') {
    // Procedural Lotus Flower geometry
    const geometry = new THREE.BufferGeometry();
    const vertices: number[] = [];
    const indices: number[] = [];
    
    // Layers of lotus petals
    const petalLayers = [
      { count: 12, length: 7, width: 2.2, angleOffset: 0.1, tilt: 0.3 },
      { count: 10, length: 6, width: 2.0, angleOffset: 0.8, tilt: 0.6 },
      { count: 8, length: 4.8, width: 1.8, angleOffset: 1.2, tilt: 0.9 },
      { count: 6, length: 3.2, width: 1.2, angleOffset: 1.5, tilt: 1.2 }
    ];

    let vIdx = 0;
    petalLayers.forEach((layer) => {
      for (let p = 0; p < layer.count; p++) {
        const baseAngle = (p / layer.count) * Math.PI * 2;
        const segments = 12;

        for (let s = 0; s <= segments; s++) {
          const t = s / segments;
          const r = t * layer.length;
          const width = Math.sin(t * Math.PI) * layer.width;
          const h = Math.sin(t * Math.PI * 0.5) * layer.length * layer.tilt;

          // Left vertex
          const xL = (r * Math.cos(baseAngle)) - (width * Math.sin(baseAngle));
          const zL = (r * Math.sin(baseAngle)) + (width * Math.cos(baseAngle));
          vertices.push(xL, h, zL);

          // Right vertex
          const xR = (r * Math.cos(baseAngle)) + (width * Math.sin(baseAngle));
          const zR = (r * Math.sin(baseAngle)) - (width * Math.cos(baseAngle));
          vertices.push(xR, h, zR);

          if (s < segments) {
            const curr = vIdx + s * 2;
            indices.push(curr, curr + 1, curr + 2);
            indices.push(curr + 1, curr + 3, curr + 2);
          }
        }
        vIdx += (segments + 1) * 2;
      }
    });

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  } else if (type === 'star') {
    // Cyber Dodecahedron Star Core
    return new THREE.DodecahedronGeometry(5.0, 2);
  } else {
    // Default Cyber Mech Mask / Helmet Skull approximation
    const group = new THREE.Group();
    const head = new THREE.Mesh(new THREE.SphereGeometry(4.5, 32, 32));
    head.scale.set(1.0, 1.2, 1.0);
    
    const jaw = new THREE.Mesh(new THREE.ConeGeometry(3.5, 4.0, 16));
    jaw.position.set(0, -3.2, 0.5);
    jaw.rotation.x = Math.PI;

    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(1.0, 16, 16));
    eyeL.position.set(-1.8, 0.5, 3.5);

    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(1.0, 16, 16));
    eyeR.position.set(1.8, 0.5, 3.5);

    group.add(head);
    group.add(jaw);
    group.add(eyeL);
    group.add(eyeR);

    // Merge group geometry
    const geometries: THREE.BufferGeometry[] = [];
    group.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const g = mesh.geometry.clone();
        g.applyMatrix4(mesh.matrix);
        geometries.push(g);
      }
    });

    return geometries[0] || new THREE.SphereGeometry(5, 32, 32);
  }
}
