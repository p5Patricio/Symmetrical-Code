import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import logoSvg from '../../../brand/logo-mark.svg?raw';

/**
 * 3D version of the Symmetrical Code mark, built from brand/logo-mark.svg.
 *
 * Every face of the (already isometric) drawing is extruded with a small bevel,
 * and the original SVG is mapped onto the front caps as a texture, so the front
 * reads exactly like the flat logo while the model gains real depth, edges and light.
 */

const VIEWBOX = 512;
const DEPTH = 30; // SVG units
const TEXTURE_SIZE = 1024;

/** Base pose that shows the depth of the mark; pointer tilt is added on top. */
export const BASE_ROTATION = { x: -0.2, y: 0.38 };

const SIDE_COLORS: Record<string, string> = {
  'pieza-superior': '#0577a6',
  'pieza-inferior': '#073a94',
};

/**
 * Silhouette of each piece of brand/logo-mark.svg: the union of its drawn
 * faces (top, side and fold faces), traced along their outer edges.
 * Update together with the SVG.
 */
const PIECE_OUTLINES: Record<string, string> = {
  'pieza-superior':
    'M58.36 220.11C58.07 217.95 57.93 215.76 57.93 213.55L57.93 158.65C57.93 138.05 69.55 123.91 86.07 113.76' +
    'L242.65 17.57C252.69 11.41 262.77 11.49 275.05 18.91L329.95 52.08L441.97 119.76' +
    'C445.67 121.99 449.96 129.86 449.96 136.1L449.96 187.27C449.96 203.94 437.27 202.34 429.31 197.51' +
    'L259.8 94.8L138.39 169.89L137.57 170.42C124.45 179.3 124.33 198.59 139.46 207.6L248.46 272.51' +
    'C254.02 275.82 256.9 281.37 256.9 288.2L256.9 333.73C256.9 343 247.46 350.31 235.24 343.14L79.91 252.03' +
    'C66.46 244.14 59.81 232.27 58.28 219.48Z',
  'pieza-inferior':
    'M259.51 413.02L376.25 340.41L377.11 339.85C391.2 330.3 389.32 311.25 376.04 303.3L270.1 239.83' +
    'C261.75 234.83 260.62 228.98 260.62 215.47L260.62 179.35C260.62 164.22 271.2 161.85 281.47 168L432.23 258.36' +
    'C446.75 267.07 453.02 280.26 454.41 291.76C454.6 293.09 454.72 295 454.72 296.84L454.72 355.95' +
    'C454.72 368.27 447.32 382.43 435.61 389.74L271.61 492.19C264.67 496.53 258.35 497.56 250.77 492.95' +
    'L189.63 455.78L72.15 384.37C67.25 381.39 63.72 372.97 63.72 365.11L63.72 318.93' +
    'C63.72 308.07 72.1 301.8 81.42 307.33L259.49 413.01Z',
};

export interface LogoScene {
  renderer: THREE.WebGLRenderer;
  model: THREE.Group;
  render: () => void;
  setSize: (cssSize: number, pixelRatio?: number) => void;
  dispose: () => void;
}

export interface LogoSceneOptions {
  canvas: HTMLCanvasElement;
  size: number;
  pixelRatio?: number;
  preserveDrawingBuffer?: boolean;
}

const loadSvgImage = (svgText: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load the logo SVG'));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`;
  });

const createFaceTexture = async (svgText: string) => {
  const img = await loadSvgImage(svgText);
  const canvas = document.createElement('canvas');
  canvas.width = TEXTURE_SIZE;
  canvas.height = TEXTURE_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  ctx.drawImage(img, 0, 0, TEXTURE_SIZE, TEXTURE_SIZE);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  // Caps get UVs equal to raw SVG coordinates: map (x, y) -> (x/512, 1 - y/512).
  texture.repeat.set(1 / VIEWBOX, -1 / VIEWBOX);
  texture.offset.set(0, 1);
  return texture;
};

/** Builds the two pieces of the mark as a centred group roughly 2 units wide. */
export const buildLogoModel = (faceTexture: THREE.Texture) => {
  const model = new THREE.Group();
  model.name = 'SymmetricalCodeLogo';

  const faceMaterial = new THREE.MeshPhysicalMaterial({
    map: faceTexture,
    emissiveMap: faceTexture,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 0.6,
    roughness: 0.4,
    metalness: 0,
    clearcoat: 0.45,
    clearcoatRoughness: 0.25,
  });

  // One solid per piece: extruding every drawn face on its own bevelled each
  // face and left grooves where faces meet. The silhouettes below are the
  // union of each piece's faces (same SVG coordinates), so the folds are drawn
  // by the face texture on one continuous surface instead of being cut.
  for (const [pieceId, outline] of Object.entries(PIECE_OUTLINES)) {
    const piece = new THREE.Group();
    piece.name = pieceId;
    model.add(piece);

    const sideMaterial = new THREE.MeshStandardMaterial({
      color: SIDE_COLORS[pieceId] ?? '#0a5fc0',
      roughness: 0.38,
      metalness: 0.35,
    });

    const outlineData = new SVGLoader().parse(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEWBOX} ${VIEWBOX}"><path d="${outline}"/></svg>`,
    );
    for (const path of outlineData.paths) {
      for (const shape of SVGLoader.createShapes(path)) {
        const geometry = new THREE.ExtrudeGeometry(shape, {
          depth: DEPTH,
          curveSegments: 24,
          bevelEnabled: true,
          bevelThickness: 2.4,
          bevelSize: 1.6,
          bevelOffset: -1.6,
          bevelSegments: 5,
        });
        // SVG is y-down: flip y and z together (a rotation) so winding and normals stay valid.
        geometry.scale(1, -1, -1);
        geometry.translate(-VIEWBOX / 2, VIEWBOX / 2, DEPTH / 2);
        geometry.scale(2 / VIEWBOX, 2 / VIEWBOX, 2 / VIEWBOX);
        geometry.computeVertexNormals();

        const mesh = new THREE.Mesh(geometry, [faceMaterial, sideMaterial]);
        mesh.name = pieceId;
        piece.add(mesh);
      }
    }
  }

  return model;
};

export const createLogoScene = async ({
  canvas,
  size,
  pixelRatio = 1,
  preserveDrawingBuffer = false,
}: LogoSceneOptions): Promise<LogoScene> => {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer,
  });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envMap;
  scene.environmentIntensity = 0.45;

  const key = new THREE.DirectionalLight('#ffffff', 1.4);
  key.position.set(-2.5, 3, 4);
  const rim = new THREE.DirectionalLight('#02e0fb', 1.6);
  rim.position.set(3, -1.5, -2);
  scene.add(new THREE.AmbientLight('#ffffff', 0.15), key, rim);

  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
  camera.position.set(0, 0, 5.4);

  const faceTexture = await createFaceTexture(logoSvg);
  const model = buildLogoModel(faceTexture);
  model.rotation.set(BASE_ROTATION.x, BASE_ROTATION.y, 0);
  scene.add(model);

  const render = () => renderer.render(scene, camera);
  const setSize = (cssSize: number, ratio = pixelRatio) => {
    renderer.setPixelRatio(ratio);
    renderer.setSize(cssSize, cssSize, false);
  };
  setSize(size, pixelRatio);
  // Compiles the materials off the main thread instead of freezing the first frame.
  await renderer.compileAsync(scene, camera);

  const dispose = () => {
    model.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
        materials.forEach((m) => m.dispose());
      }
    });
    faceTexture.dispose();
    envMap.dispose();
    pmrem.dispose();
    renderer.dispose();
  };

  return { renderer, model, render, setSize, dispose };
};
