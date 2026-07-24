import * as THREE from 'three';
import { ModelItem, ModelGroup, ModelTransform, ParticleParams } from '../types';
import { parseOBJContent } from './objParser';

const DB_NAME = 'CyberParticleDB';
const DB_VERSION = 1;

const STORE_MODELS = 'custom_models';
const STORE_GROUPS = 'custom_groups';

export interface StoredModelRecord {
  id: string;
  name: string;
  type: 'obj' | 'preset' | 'image';
  source: 'user' | 'custom_preset' | 'preset';
  vertexCount: number;
  faceCount?: number;
  sizeKb?: number;
  objData?: string;
  positionArray?: number[];
  transform?: ModelTransform;
  particleParams?: ParticleParams;
  createdAt: number;
  isSavedAsPreset?: boolean;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      if (!db.objectStoreNames.contains(STORE_MODELS)) {
        db.createObjectStore(STORE_MODELS, { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains(STORE_GROUPS)) {
        db.createObjectStore(STORE_GROUPS, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

/**
 * Save a custom model asset to IndexedDB
 */
export async function saveModelToStorage(model: ModelItem, isSavedAsPreset: boolean = true): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_MODELS, 'readwrite');
    const store = tx.objectStore(STORE_MODELS);

    let positionArray: number[] | undefined = undefined;

    // Extract geometry position array if objData is not available
    if (!model.objData && model.geometry) {
      const posAttr = model.geometry.getAttribute('position');
      if (posAttr) {
        positionArray = Array.from(posAttr.array as Float32Array);
      }
    }

    const record: StoredModelRecord = {
      id: model.id,
      name: model.name,
      type: model.type,
      source: isSavedAsPreset ? 'custom_preset' : model.source,
      vertexCount: model.vertexCount,
      faceCount: model.faceCount,
      sizeKb: model.sizeKb,
      objData: model.objData,
      positionArray,
      transform: model.transform,
      particleParams: model.particleParams,
      createdAt: Date.now(),
      isSavedAsPreset
    };

    await new Promise<void>((resolve, reject) => {
      const req = store.put(record);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('Failed to save model to IndexedDB:', err);
  }
}

/**
 * Delete a custom model from IndexedDB
 */
export async function deleteModelFromStorage(modelId: string): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_MODELS, 'readwrite');
    const store = tx.objectStore(STORE_MODELS);

    await new Promise<void>((resolve, reject) => {
      const req = store.delete(modelId);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('Failed to delete model from IndexedDB:', err);
  }
}

/**
 * Load all custom saved models from IndexedDB
 */
export async function loadModelsFromStorage(): Promise<ModelItem[]> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_MODELS, 'readonly');
    const store = tx.objectStore(STORE_MODELS);

    const records = await new Promise<StoredModelRecord[]>((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });

    const loadedModels: ModelItem[] = [];

    for (const record of records) {
      let geometry: THREE.BufferGeometry | null = null;

      if (record.objData) {
        try {
          const parsed = parseOBJContent(record.objData);
          geometry = parsed.geometry;
        } catch (e) {
          console.warn(`Could not re-parse stored OBJ for ${record.name}:`, e);
        }
      }

      if (!geometry && record.positionArray && record.positionArray.length > 0) {
        geometry = new THREE.BufferGeometry();
        const floatArr = new Float32Array(record.positionArray);
        geometry.setAttribute('position', new THREE.BufferAttribute(floatArr, 3));
        geometry.computeVertexNormals();
        geometry.computeBoundingBox();
        geometry.computeBoundingSphere();
      }

      if (geometry) {
        loadedModels.push({
          id: record.id,
          name: record.name,
          type: record.type,
          source: record.source || 'custom_preset',
          vertexCount: record.vertexCount,
          faceCount: record.faceCount,
          sizeKb: record.sizeKb,
          geometry,
          objData: record.objData,
          active: false,
          transform: record.transform,
          particleParams: record.particleParams
        });
      }
    }

    return loadedModels;
  } catch (err) {
    console.error('Failed to load custom models from IndexedDB:', err);
    return [];
  }
}

/**
 * Save custom groups to IndexedDB
 */
export async function saveGroupsToStorage(groups: ModelGroup[]): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_GROUPS, 'readwrite');
    const store = tx.objectStore(STORE_GROUPS);

    await new Promise<void>((resolve, reject) => {
      const clearReq = store.clear();
      clearReq.onsuccess = () => {
        let pending = groups.length;
        if (pending === 0) {
          resolve();
          return;
        }
        groups.forEach((g) => {
          const req = store.put(g);
          req.onsuccess = () => {
            pending--;
            if (pending === 0) resolve();
          };
          req.onerror = () => reject(req.error);
        });
      };
      clearReq.onerror = () => reject(clearReq.error);
    });
  } catch (err) {
    console.error('Failed to save groups to IndexedDB:', err);
  }
}

/**
 * Load saved custom groups from IndexedDB
 */
export async function loadGroupsFromStorage(): Promise<ModelGroup[]> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_GROUPS, 'readonly');
    const store = tx.objectStore(STORE_GROUPS);

    return new Promise<ModelGroup[]>((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('Failed to load groups from IndexedDB:', err);
    return [];
  }
}
