/**
 * Browser side of scripts/render-logo.mjs. Exposes helpers on window that
 * render the 3D mark to images and export it as a binary glTF.
 */
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { createLogoScene } from '../../src/lib/logo3d/scene';

interface RenderOptions {
  size: number;
  mime: 'image/png' | 'image/webp';
  background?: string;
  padding?: number;
  rotation?: { x: number; y: number };
}

const bufferToBase64 = (buffer: ArrayBuffer) => {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
};

const api = {
  async render({ size, mime, background, padding = 0, rotation }: RenderOptions) {
    const canvas = document.createElement('canvas');
    const logo = await createLogoScene({ canvas, size, preserveDrawingBuffer: true });
    if (rotation) logo.model.rotation.set(rotation.x, rotation.y, 0);
    logo.render();

    const out = document.createElement('canvas');
    out.width = size;
    out.height = size;
    const ctx = out.getContext('2d')!;
    if (background) {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, size, size);
    }
    const inner = size - padding * 2;
    ctx.drawImage(canvas, padding, padding, inner, inner);
    logo.dispose();
    return out.toDataURL(mime, 0.92);
  },

  async exportGlb() {
    const canvas = document.createElement('canvas');
    const logo = await createLogoScene({ canvas, size: 512 });
    logo.model.rotation.set(0, 0, 0);
    const result = await new GLTFExporter().parseAsync(logo.model, { binary: true });
    logo.dispose();
    return bufferToBase64(result as ArrayBuffer);
  },
};

(window as unknown as { logoRender: typeof api }).logoRender = api;
document.title = 'ready';
