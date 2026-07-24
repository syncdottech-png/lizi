import * as THREE from 'three';

export const CyberParticleShader = {
  vertexShader: `
    attribute vec3 aTargetPosition;
    attribute vec3 aColor;
    attribute float aRandom;

    uniform float uTransition;
    uniform float uTime;
    uniform float uPointSize;
    uniform float uPixelRatio;
    uniform vec3 uPointer;
    uniform float uPointerStrength;
    uniform int uEffectType; // 0: wave, 1: vortex, 2: quantum, 3: supernova, 4: cyberGrid, 5: fluid

    varying vec3 vColor;
    varying float vAlpha;
    varying float vDistToPointer;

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
      // Smooth interpolation curve
      float t = smoothstep(0.0, 1.0, uTransition);
      
      // Base linear mix between source position and target position
      vec3 mixedPos = mix(position, aTargetPosition, t);
      
      // 1. Dispersal Arc (Peaks in the middle of transition at t=0.5: particles scatter into 3D screen space)
      float disperseArc = sin(t * 3.14159265);
      
      // 2. Continuous breathing pulse rhythm
      float breathPulse = sin(uTime * 1.8 + aRandom * 6.28) * 0.05;
      
      // 3. 3D Simplex Noise for organic turbulence during dispersal
      float noiseTime = uTime * 0.35 + aRandom * 12.0;
      vec3 noiseVec = vec3(
        snoise(mixedPos * 0.08 + vec3(noiseTime, 0.0, 0.0)),
        snoise(mixedPos * 0.08 + vec3(0.0, noiseTime, 0.0)),
        snoise(mixedPos * 0.08 + vec3(0.0, 0.0, noiseTime))
      );

      vec3 outwardDir = normalize(mixedPos + vec3(0.0001));

      // Disperse particles outward in all directions to fill screen at t=0.5, then converge into target model at t=1.0
      vec3 disperseOffset = (outwardDir * (12.0 + aRandom * 18.0) + noiseVec * 6.0) * disperseArc;

      // Nebula floating turbulence (fades to 0 as model fully forms at t=1.0)
      float nebulaTurbulence = mix(0.25, 0.0, t);
      vec3 nebulaOffset = noiseVec * nebulaTurbulence;

      // Final position combining mixedPos + disperseOffset + nebula floating + breathing pulse
      vec3 finalPos = mixedPos + disperseOffset + nebulaOffset + (outwardDir * breathPulse);

      float dist = distance(finalPos, uPointer);
      vDistToPointer = dist;
      if (dist < 8.0 && uPointerStrength > 0.001) {
        vec3 pushDir = normalize(finalPos - uPointer);
        float force = (1.0 - dist / 8.0) * uPointerStrength * 4.5;
        finalPos += pushDir * force;
      }

      vec4 mvPosition = modelViewMatrix * vec4(finalPos, 1.0);
      gl_Position = projectionMatrix * mvPosition;

      float distToCam = -mvPosition.z;
      
      // Dynamic Particle Point Size: Grows LARGER and MORE LUMINOUS during nebula dispersal (never too small, fills viewport!)
      float transitionSizeFactor = 1.6 + disperseArc * 2.2;
      gl_PointSize = (uPointSize * uPixelRatio * 300.0 * transitionSizeFactor) / (distToCam + 0.1);
      gl_PointSize = clamp(gl_PointSize, 2.0, 48.0);

      vColor = aColor;
      vAlpha = clamp(1.2 - (distToCam / 70.0) + disperseArc * 0.35, 0.45, 1.0);
    }
  `,
  fragmentShader: `
    varying vec3 vColor;
    varying float vAlpha;
    varying float vDistToPointer;

    void main() {
      vec2 coord = gl_PointCoord - vec2(0.5);
      float distSq = dot(coord, coord);
      
      if (distSq > 0.25) discard;
      
      float alpha = smoothstep(0.25, 0.0, distSq) * vAlpha;
      vec3 glowColor = vColor * 1.7;
      
      if (vDistToPointer < 5.0) {
        float factor = 1.0 - vDistToPointer / 5.0;
        glowColor += vec3(0.1, 0.6, 1.0) * factor * 0.8;
      }

      gl_FragColor = vec4(glowColor, alpha);
    }
  `
};
