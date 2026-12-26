import { createFrameQueue } from './queue';
import { LIGHT_FRAGMENT, MAX_COLUMNS, MAX_PICTURES, VERTEX, glassFragment } from './shader';

export { MAX_COLUMNS };

/** What a scene looks like in one frame. Lengths are CSS pixels, y points down. */
export interface FluteFrame {
  count: number;
  /** count + 1 column boundaries. */
  edges: Float32Array;
  /** Per column: two vertical glass segments as [top, bottom, top, bottom]. Empty when top === bottom. */
  segs: Float32Array;
  /** 0 = flowing light, 1 = the light has resolved into the logo. */
  mark: number;
  /** 0 = full refraction, 1 = flat glass. */
  flat: number;
  gain: number;
  /** Centre x, centre y and size of the logo. */
  markBox: [number, number, number];
  /** Heights next to the top and bottom borders where the glow fades into the page. */
  fade: [number, number];
  /** Tints the glass around a point. Farther columns keep the brand colours. */
  accent?: FluteAccent;
  /** Images behind the glass, two at most. Later ones lie on top. */
  pictures?: FlutePicture[];
}

export interface FlutePicture {
  /** Place in the list of images the scene was created with. */
  index: number;
  /** Centre and size, in CSS pixels. */
  x: number;
  y: number;
  size: number;
  /** Radians, clockwise. */
  turn: number;
  opacity: number;
}

export type Rgb = [number, number, number];

export interface FluteAccent {
  vivid: Rgb;
  deep: Rgb;
  /** Centre x, centre y and reach, in CSS pixels. */
  box: [number, number, number];
  /** Tints whole columns up to this distance from the centre, instead of a circle around it. */
  reach?: number;
}

const NO_ACCENT: FluteAccent = { vivid: [0, 0, 0], deep: [0, 0, 0], box: [0, 0, 0] };

export const createFrame = (): FluteFrame => ({
  count: 0,
  edges: new Float32Array(MAX_COLUMNS + 1),
  segs: new Float32Array(MAX_COLUMNS * 4),
  mark: 0,
  flat: 0,
  gain: 1,
  markBox: [0, 0, 1],
  fade: [0, 0],
});

export interface FluteInput {
  time: number;
  light: boolean;
}

export interface FluteSources {
  /** Image the light resolves into (`frame.mark`). */
  mark?: string;
  /** Images that `frame.pictures` can show. */
  pictures?: HTMLImageElement[];
}

export interface FluteScene {
  /** `waiting` until the shaders are compiled and the pictures uploaded. Never blocks where the browser can tell. */
  status(): 'waiting' | 'ready' | 'failed';
  /** False while the GPU is still busy with earlier frames. */
  hasRoom(): boolean;
  resize(width: number, height: number, dpr: number): void;
  /** Only when the status is `ready`. */
  draw(frame: FluteFrame, input: FluteInput): void;
  /** False while the logo is still loading. */
  isMarkReady(): boolean;
  dispose(): void;
}

const LIGHT_UNIFORMS = ['uSize', 'uExt', 'uTime'] as const;
const GLASS_UNIFORMS = [
  'uRes', 'uDpr', 'uTime', 'uLight', 'uMark', 'uFlat', 'uGain', 'uCount',
  'uEdges', 'uSegs', 'uMarkBox', 'uFade', 'uExt', 'uTex', 'uLightTex',
  'uAccent', 'uAccentDeep', 'uAccentBox', 'uAccentReach',
  'uPicture', 'uTurn', 'uPictureA', 'uPictureB',
] as const;

/** CSS pixels covered by one texel of the light texture. The lens squeezes it sideways. */
const TEXEL_X = 3;
const TEXEL_Y = 2.4;
const MARK_SIZE = 1024;

/** Loads an image now, even a lazy one, and decodes it away from the main thread. */
async function toBitmap(image: HTMLImageElement): Promise<ImageBitmap> {
  image.loading = 'eager';
  await image.decode();
  const file = await fetch(image.currentSrc, { cache: 'force-cache' });
  return createImageBitmap(await file.blob(), { premultiplyAlpha: 'premultiply' });
}

/** Returns null when WebGL2 is missing. */
export function createFluteScene(canvas: HTMLCanvasElement, sources: FluteSources = {}): FluteScene | null {
  // Not opaque on purpose: the browser then always repaints the page background below the
  // canvas, so a late frame can never leave pixels of an earlier one on screen.
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false });
  if (!gl || typeof gl.createVertexArray !== 'function' || gl.isContextLost()) return null;

  const images = sources.pictures ?? [];
  const parallel = gl.getExtension('KHR_parallel_shader_compile');

  // Asking for the result right away would freeze the page until the compiler is done.
  const compile = (source: string) => {
    const program = gl.createProgram()!;
    const shaders = [
      [gl.VERTEX_SHADER, VERTEX] as const,
      [gl.FRAGMENT_SHADER, source] as const,
    ].map(([type, code]) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      return shader;
    });
    gl.bindAttribLocation(program, 0, 'aPos');
    gl.linkProgram(program);
    return { program, shaders };
  };
  type Compiling = ReturnType<typeof compile>;

  const isCompiled = ({ program }: Compiling) =>
    !parallel || Boolean(gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR));

  const link = <K extends string>({ program, shaders }: Compiling, names: readonly K[]) => {
    const ok = gl.getProgramParameter(program, gl.LINK_STATUS);
    if (!ok && import.meta.env.DEV) {
      console.error('[flute]', shaders.map((s) => gl.getShaderInfoLog(s)).join('\n'), gl.getProgramInfoLog(program));
    }
    shaders.forEach((shader) => gl.deleteShader(shader));
    if (!ok) {
      gl.deleteProgram(program);
      return null;
    }
    const u = Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(program, name)])) as Record<
      K,
      WebGLUniformLocation | null
    >;
    return { program, u };
  };

  const compiling = [compile(LIGHT_FRAGMENT), compile(glassFragment(images.length > 0))] as const;
  const linkAll = () => {
    const light = link(compiling[0], LIGHT_UNIFORMS);
    const glass = link(compiling[1], GLASS_UNIFORMS);
    return light && glass ? { light, glass } : null;
  };
  /** Undefined while they compile, null when they did not. */
  let programs: ReturnType<typeof linkAll> | undefined;

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  // Half floats keep the gradients free of banding; 8 bits are the fallback.
  const deep = Boolean(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  const lightTexture = gl.createTexture();
  const target = gl.createFramebuffer();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, lightTexture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);

  const markTexture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, markTexture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));

  let disposed = false;
  let markReady = !sources.mark;
  if (sources.mark) {
    const image = new Image();
    image.onload = () => {
      if (disposed) return;
      // An SVG would be uploaded at its nominal size; draw it larger first.
      const bitmap = document.createElement('canvas');
      bitmap.width = bitmap.height = MARK_SIZE;
      bitmap.getContext('2d')?.drawImage(image, 0, 0, MARK_SIZE, MARK_SIZE);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, markTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      markReady = true;
    };
    image.src = sources.mark;
  }

  const pictures: (WebGLTexture | undefined)[] = [];
  const pictureBoxes = new Float32Array(MAX_PICTURES * 4);
  const pictureTurns = new Float32Array(MAX_PICTURES * 2);
  let missing = images.length;
  images.forEach(async (image, index) => {
    try {
      const bitmap = await toBitmap(image);
      if (disposed) return;
      const texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      bitmap.close();
      pictures[index] = texture ?? undefined;
    } catch {
      // That picture stays out of the glass; the others and the text still work.
    }
    missing -= 1;
  });

  const queue = createFrameQueue(gl);

  const size = { width: 1, height: 1, dpr: 1 };
  const map = { width: 0, height: 0, extX: 1, extY: 1 };

  return {
    status() {
      if (programs === undefined && compiling.every(isCompiled)) programs = linkAll();
      if (programs === null) return 'failed';
      return programs && missing === 0 ? 'ready' : 'waiting';
    },
    hasRoom: () => queue.hasRoom(),
    resize(width, height, dpr) {
      Object.assign(size, { width, height, dpr });
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));

      // The lens reads past the edges of the canvas, so the light map is larger than it.
      const reachX = width * 0.74;
      const reachY = height * 0.5 + 160;
      const scale = 0.5 * Math.max(height, width * 0.52);
      map.extX = reachX / scale;
      map.extY = reachY / scale;
      const w = Math.min(1024, Math.max(64, Math.round((reachX * 2) / TEXEL_X)));
      const h = Math.min(768, Math.max(64, Math.round((reachY * 2) / TEXEL_Y)));
      if (w === map.width && h === map.height) return;
      map.width = w;
      map.height = h;
      gl.activeTexture(gl.TEXTURE1);
      if (deep) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, lightTexture, 0);
    },
    draw(frame, input) {
      if (!programs) return;
      const { light, glass } = programs;
      if (frame.mark < 1) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, target);
        gl.viewport(0, 0, map.width, map.height);
        gl.useProgram(light.program);
        gl.uniform2f(light.u.uSize, map.width, map.height);
        gl.uniform2f(light.u.uExt, map.extX, map.extY);
        gl.uniform1f(light.u.uTime, input.time);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      const { u } = glass;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(glass.program);
      gl.uniform1i(u.uTex, 0);
      gl.uniform1i(u.uLightTex, 1);
      gl.uniform2f(u.uExt, map.extX, map.extY);
      gl.uniform2f(u.uRes, size.width, size.height);
      gl.uniform1f(u.uDpr, size.dpr);
      gl.uniform1f(u.uTime, input.time);
      gl.uniform1f(u.uLight, input.light ? 1 : 0);
      gl.uniform1f(u.uMark, frame.mark);
      gl.uniform1f(u.uFlat, frame.flat);
      gl.uniform1f(u.uGain, frame.gain);
      gl.uniform1i(u.uCount, frame.count);
      gl.uniform1fv(u.uEdges, frame.edges);
      gl.uniform4fv(u.uSegs, frame.segs);
      gl.uniform3f(u.uMarkBox, ...frame.markBox);
      gl.uniform2f(u.uFade, ...frame.fade);
      const accent = frame.accent ?? NO_ACCENT;
      gl.uniform3f(u.uAccent, ...accent.vivid);
      gl.uniform3f(u.uAccentDeep, ...accent.deep);
      gl.uniform3f(u.uAccentBox, ...accent.box);
      gl.uniform1f(u.uAccentReach, accent.reach ?? 0);

      if (images.length) {
        for (let i = 0; i < MAX_PICTURES; i++) {
          const picture = frame.pictures?.[i];
          const texture = picture && pictures[picture.index];
          gl.activeTexture(gl.TEXTURE2 + i);
          gl.bindTexture(gl.TEXTURE_2D, texture ?? markTexture);
          pictureBoxes.set(texture ? [picture.x, picture.y, picture.size, picture.opacity] : [0, 0, 0, 0], i * 4);
          pictureTurns.set(texture ? [Math.cos(picture.turn), Math.sin(picture.turn)] : [1, 0], i * 2);
        }
        gl.uniform1i(u.uPictureA, 2);
        gl.uniform1i(u.uPictureB, 3);
        gl.uniform4fv(u.uPicture, pictureBoxes);
        gl.uniform2fv(u.uTurn, pictureTurns);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      queue.push();
    },
    isMarkReady: () => markReady,
    dispose() {
      disposed = true;
      gl.deleteTexture(markTexture);
      gl.deleteTexture(lightTexture);
      gl.deleteFramebuffer(target);
      gl.deleteBuffer(buffer);
      pictures.forEach((texture) => texture && gl.deleteTexture(texture));
      compiling.forEach(({ program }) => gl.deleteProgram(program));
    },
  };
}
