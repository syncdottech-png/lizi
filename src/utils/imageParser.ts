import * as THREE from 'three';

/**
 * Parse an image file (PNG/JPG/SVG/WebP) into a THREE.BufferGeometry point cloud representation.
 */
export async function parseImageToGeometry(file: File): Promise<{ geometry: THREE.BufferGeometry; vertexCount: number; sizeKb: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('无法初始化 Canvas 2D 上下文'));
            return;
          }

          // Scale image down to max dimension 200px for efficient high-density sampling
          const maxDim = 180;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w > h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }

          canvas.width = w;
          canvas.height = h;
          ctx.drawImage(img, 0, 0, w, h);

          const imgData = ctx.getImageData(0, 0, w, h);
          const data = imgData.data;

          const points: number[] = [];

          // Aspect ratio scaling to keep proportions in 3D scene
          const aspect = w / h;
          const scaleX = 12.0 * (aspect >= 1 ? 1 : aspect);
          const scaleY = 12.0 * (aspect >= 1 ? 1 / aspect : 1);

          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
              const idx = (y * w + x) * 4;
              const r = data[idx];
              const g = data[idx + 1];
              const b = data[idx + 2];
              const a = data[idx + 3];

              // Filter out transparent pixels or extremely dark pixels if PNG logo
              if (a < 30) continue;

              const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255.0;

              // Normalized coordinates (-scaleX/2 to +scaleX/2, -scaleY/2 to +scaleY/2)
              const posX = (x / w - 0.5) * scaleX;
              const posY = (0.5 - y / h) * scaleY; // flip Y
              
              // Z depth based on luminance with 3D relief height
              const posZ = (luminance - 0.5) * 1.8 + (Math.random() - 0.5) * 0.15;

              points.push(posX, posY, posZ);
            }
          }

          if (points.length === 0) {
            reject(new Error('图片中未检出有效色彩像素'));
            return;
          }

          const geometry = new THREE.BufferGeometry();
          geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
          geometry.computeBoundingBox();

          resolve({
            geometry,
            vertexCount: points.length / 3,
            sizeKb: Math.round(file.size / 1024)
          });
        } catch (err) {
          reject(err);
        }
      };

      img.onerror = () => reject(new Error('图片文件加载失败'));
      img.src = event.target?.result as string;
    };

    reader.onerror = () => reject(new Error('读取图片文件失败'));
    reader.readAsDataURL(file);
  });
}
