import * as THREE from 'three';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';

/**
 * Parse an OBJ string or file buffer into a combined THREE.BufferGeometry
 */
export function parseOBJContent(objText: string): { geometry: THREE.BufferGeometry; vertexCount: number; faceCount: number } {
  const loader = new OBJLoader();
  const objGroup = loader.parse(objText);

  const geometries: THREE.BufferGeometry[] = [];
  let totalVertices = 0;
  let totalFaces = 0;

  objGroup.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      if (mesh.geometry) {
        const geo = mesh.geometry.clone();
        mesh.updateMatrixWorld(true);
        geo.applyMatrix4(mesh.matrixWorld);

        const posAttr = geo.getAttribute('position');
        if (posAttr) {
          totalVertices += posAttr.count;
        }

        const indexAttr = geo.getIndex();
        if (indexAttr) {
          totalFaces += indexAttr.count / 3;
        } else if (posAttr) {
          totalFaces += posAttr.count / 3;
        }

        geometries.push(geo);
      }
    }
  });

  if (geometries.length === 0) {
    throw new Error('未在OBJ文件中找到有效的3D网格顶点数据');
  }

  // Combine geometries if multiple meshes exist in OBJ
  let mergedGeometry: THREE.BufferGeometry;
  
  if (geometries.length === 1) {
    mergedGeometry = geometries[0];
  } else {
    // Merge positions and indices
    const totalPosCount = geometries.reduce((acc, g) => acc + (g.getAttribute('position')?.count || 0), 0);
    const combinedPositions = new Float32Array(totalPosCount * 3);
    
    let offset = 0;
    geometries.forEach((g) => {
      const pos = g.getAttribute('position');
      if (pos) {
        combinedPositions.set(pos.array, offset * 3);
        offset += pos.count;
      }
    });

    mergedGeometry = new THREE.BufferGeometry();
    mergedGeometry.setAttribute('position', new THREE.BufferAttribute(combinedPositions, 3));
  }

  mergedGeometry.computeBoundingBox();
  mergedGeometry.computeVertexNormals();

  return {
    geometry: mergedGeometry,
    vertexCount: totalVertices,
    faceCount: Math.round(totalFaces)
  };
}

/**
 * Generates sample OBJ Wavefront string data for built-in sample downloading or preview
 */
export function getSampleOBJString(type: 'cube' | 'pyramid' | 'star'): string {
  if (type === 'pyramid') {
    return `# Cyber Pyramid OBJ Sample
v 0.000000 5.000000 0.000000
v -4.000000 -3.000000 4.000000
v 4.000000 -3.000000 4.000000
v 4.000000 -3.000000 -4.000000
v -4.000000 -3.000000 -4.000000
f 1 2 3
f 1 3 4
f 1 4 5
f 1 5 2
f 2 5 4 3
`;
  } else if (type === 'star') {
    return `# Cyber Octahedron Star OBJ Sample
v 0 6 0
v 0 -6 0
v 6 0 0
v -6 0 0
v 0 0 6
v 0 0 -6
f 1 3 5
f 1 5 4
f 1 4 6
f 1 6 3
f 2 5 3
f 2 4 5
f 2 6 4
f 2 3 6
`;
  }
  return `# Cyber Cube OBJ Sample
v -3 -3 3
v 3 -3 3
v 3 3 3
v -3 3 3
v -3 -3 -3
v 3 -3 -3
v 3 3 -3
v -3 3 -3
f 1 2 3 4
f 8 7 6 5
f 4 3 7 8
f 5 6 2 1
f 5 1 4 8
f 2 6 7 3
`;
}
