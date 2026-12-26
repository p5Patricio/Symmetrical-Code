import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createLookMaterial, lookLighting, type FlowerLook } from './looks';

/**
 * Live flower for a service page. The model comes from scripts/flora (Blender):
 * every mesh carries COLOR_0 (petal gradient), `_t` (0 at a petal's base -> 1 at
 * its tip), `_seed` (per-petal random) and, for moving parts, a "Bud" morph target.
 *
 * Nothing animates on its own: the page calls `update()` when the scroll changes
 * and `render()` right after.
 */

export interface FlowerPose {
  /** 0 = full bloom, 1 = closed bud (drives the "Bud" morph target). */
  bud: number;
  /** Turn around the flower's own stem axis, in radians (applied before the tilt). */
  spin: number;
  /** Lean of the flower's face toward the viewer, in radians (0 = facing up). */
  tilt: number;
  /** Screen position of the flower head in normalized device coordinates. */
  x: number;
  y: number;
  /** Uniform scale relative to the fitted size. */
  scale: number;
}

export interface FlowerStage {
  update: (pose: FlowerPose) => void;
  render: () => void;
  setSize: (width: number, height: number, pixelRatio?: number) => void;
  dispose: () => void;
}

interface Options {
  canvas: HTMLCanvasElement;
  url: string;
  width: number;
  height: number;
  pixelRatio?: number;
  sheenColor?: string;
  look?: FlowerLook;
}

/** Green, woody or leafy parts: matte material, and left out of the head framing. */
const FOLIAGE = /stem|lea(f|ves)|branch|bract|sepal|calyx/i;

export const createFlowerStage = async ({
  canvas,
  url,
  width,
  height,
  pixelRatio = 1,
  sheenColor = '#ffffff',
  look = 'real',
}: Options): Promise<FlowerStage> => {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const lighting = lookLighting(look);
  renderer.toneMapping = lighting.toneMapping;
  renderer.toneMappingExposure = lighting.exposure;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envMap;
  scene.environmentIntensity = lighting.environment;

  const key = new THREE.DirectionalLight('#fff4e8', lighting.key);
  key.position.set(-3, 4, 5);
  const rim = new THREE.DirectionalLight('#cfe0ff', lighting.rim);
  rim.position.set(2, 3, -4);
  const fill = new THREE.DirectionalLight('#ffffff', 0.5);
  fill.position.set(4, -1, 3);
  scene.add(key, rim, fill, new THREE.AmbientLight('#ffffff', lighting.ambient));

  const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 100);
  camera.position.set(0, 0, 10);

  const gltf = await new GLTFLoader().loadAsync(url);
  const flower = gltf.scene;

  const morphMeshes: THREE.Mesh[] = [];
  const materials: THREE.Material[] = [];

  flower.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const material = createLookMaterial(look, obj.name, FOLIAGE.test(obj.name), sheenColor);
    obj.material = material;
    materials.push(material);
    if (obj.morphTargetInfluences?.length) morphMeshes.push(obj);
  });

  // Center the flower head on the origin and fit it to a predictable size. Measure
  // vertex by vertex: GLTFLoader's bounds are inflated by the "Bud" morph deltas.
  const pivot = new THREE.Group();
  const head = new THREE.Box3();
  flower.traverse((obj) => {
    if (obj instanceof THREE.Mesh && !FOLIAGE.test(obj.name)) head.expandByObject(obj, true);
  });
  if (head.isEmpty()) head.setFromObject(flower, true);
  const center = head.getCenter(new THREE.Vector3());
  const size = head.getSize(new THREE.Vector3()).length();
  flower.position.sub(center);
  const fit = 3.4 / size;
  pivot.scale.setScalar(fit);
  pivot.add(flower);
  scene.add(pivot);

  let pose: FlowerPose = { bud: 0, spin: 0, tilt: 0, x: 0, y: 0, scale: 1 };

  const halfHeightAtOrigin = () => Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;

  const update = (next: FlowerPose) => {
    pose = next;
    morphMeshes.forEach((mesh) => {
      mesh.morphTargetInfluences![0] = THREE.MathUtils.clamp(pose.bud, 0, 1);
    });
    const h = halfHeightAtOrigin();
    pivot.position.set(pose.x * h * camera.aspect, pose.y * h, 0);
    // Spin around the stem first, then lean: the open face keeps looking at the viewer.
    pivot.rotation.set(pose.tilt, pose.spin, 0, 'XYZ');
    pivot.scale.setScalar(fit * pose.scale);
  };

  const render = () => renderer.render(scene, camera);

  const setSize = (w: number, h: number, ratio = pixelRatio) => {
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    update(pose);
  };
  setSize(width, height, pixelRatio);

  const dispose = () => {
    flower.traverse((obj) => {
      if (obj instanceof THREE.Mesh) obj.geometry.dispose();
    });
    materials.forEach((m) => m.dispose());
    envMap.dispose();
    pmrem.dispose();
    renderer.dispose();
  };

  return { update, render, setSize, dispose };
};
