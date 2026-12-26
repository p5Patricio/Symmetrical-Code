import * as THREE from 'three';

/**
 * Visual treatments for the live flower. Every look
 * adds petal detail in the fragment shader from the petal UVs
 * (u across the petal, v from base to tip): fan veins, a midrib and, for the
 * illustrated looks, an ink line along the petal border.
 */
export type FlowerLook = 'real' | 'toon' | 'glow' | 'pearl';

export const FLOWER_LOOKS: FlowerLook[] = ['real', 'toon', 'glow', 'pearl'];

/** Flat petal-like sheets: the only meshes whose UVs describe a petal. */
const SHEET = /petal|labellum|lea(f|ves)|sepal|bract/i;

interface DetailSettings {
  saturation: number;
  veins: number;
  ink: number;
  rim: number;
  rimPower: number;
  tipLift: number;
  /** Emissive strength of the veins (glowing lines on the petals). */
  veinGlow: number;
  /** Pushes shaded areas toward a cool violet, like an illustration's shadows. */
  coolShadows: number;
  /** Hard-edged rim (a cel-shaded highlight band) instead of a soft fresnel. */
  hardRim: boolean;
  /** Darkens the base of each part, like an illustrated petal throat. */
  baseShade: number;
}

const DETAIL: Record<FlowerLook, DetailSettings> = {
  real: { saturation: 1.0, veins: 0.12, ink: 0, rim: 0, rimPower: 3, tipLift: 0, veinGlow: 0, coolShadows: 0, hardRim: false, baseShade: 0 },
  toon: { saturation: 1.12, veins: 0.25, ink: 0.85, rim: 0.3, rimPower: 4, tipLift: 0.12, veinGlow: 0, coolShadows: 0.75, hardRim: true, baseShade: 0.3 },
  glow: { saturation: 1.3, veins: 0.0, ink: 0, rim: 2.2, rimPower: 1.8, tipLift: 0.15, veinGlow: 0.9, coolShadows: 0.35, hardRim: false, baseShade: 0 },
  pearl: { saturation: 1.15, veins: 0.14, ink: 0, rim: 0.35, rimPower: 3, tipLift: 0.12, veinGlow: 0, coolShadows: 0, hardRim: false, baseShade: 0 },
};

const patch = (
  detail: DetailSettings,
  sheet: boolean,
  rimColor: THREE.Color,
) => (shader: THREE.WebGLProgramParametersWithUniforms) => {
  shader.uniforms.uRimColor = { value: rimColor };
  shader.vertexShader = shader.vertexShader
    .replace(
      '#include <common>',
      `#include <common>
      attribute float _t;
      varying float vT;`,
    )
    .replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vT = _t;`,
    );

  const f = (n: number) => n.toFixed(3);
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
      uniform vec3 uRimColor;
      varying float vT;`,
    )
    .replace('void main() {', 'void main() {\n      float flowerVein = 0.0;')
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      {
        vec3 c = diffuseColor.rgb;
        float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = max(mix(vec3(luma), c, ${f(detail.saturation)}), 0.0);
        c *= 1.0 + ${f(detail.tipLift)} * smoothstep(0.4, 1.0, vT);
        c *= 1.0 - ${f(detail.baseShade)} * (1.0 - smoothstep(0.0, 0.35, vT));
        ${
          sheet
            ? `float u = vUv.x;
        float v = vUv.y;
        // Fan veins spread from the base toward the tip.
        float spread = (u - 0.5) / (0.25 + 0.75 * v);
        float cell = abs(fract(spread * 7.0) - 0.5);
        float vein = (1.0 - smoothstep(0.0, 0.09, 0.5 - cell)) * smoothstep(0.02, 0.15, v) * smoothstep(1.0, 0.55, v);
        float midrib = (1.0 - smoothstep(0.0, 0.03, abs(u - 0.5))) * smoothstep(0.9, 0.2, v);
        flowerVein = clamp(vein * 0.6 + midrib, 0.0, 1.0);
        c *= 1.0 - ${f(detail.veins)} * flowerVein;
        float edge = 1.0 - smoothstep(0.0, 0.035, min(u, 1.0 - u));
        c = mix(c, c * 0.28, ${f(detail.ink)} * edge);`
            : ''
        }
        diffuseColor.rgb = c;
      }`,
    )
    .replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      {
        float facing = abs(dot(normal, normalize(vViewPosition)));
        float rimMask = ${detail.hardRim ? 'smoothstep(0.62, 0.66, 1.0 - facing)' : `pow(1.0 - facing, ${f(detail.rimPower)})`};
        totalEmissiveRadiance += uRimColor * ${f(detail.rim)} * rimMask;
        totalEmissiveRadiance += uRimColor * ${f(detail.veinGlow)} * flowerVein * smoothstep(0.1, 0.5, vT);
      }`,
    )
    .replace(
      '#include <opaque_fragment>',
      `{
        float lum = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
        float shade = (1.0 - smoothstep(0.04, 0.4, lum)) * ${f(detail.coolShadows)};
        outgoingLight = mix(outgoingLight, outgoingLight * vec3(0.62, 0.55, 1.15) + vec3(0.025, 0.012, 0.06), shade);
      }
      #include <opaque_fragment>`,
    );
};

let toonRamp: THREE.DataTexture | null = null;
const toonGradient = () => {
  if (toonRamp) return toonRamp;
  const steps = [95, 185, 255];
  toonRamp = new THREE.DataTexture(new Uint8Array(steps), steps.length, 1, THREE.RedFormat);
  toonRamp.minFilter = THREE.NearestFilter;
  toonRamp.magFilter = THREE.NearestFilter;
  toonRamp.generateMipmaps = false;
  toonRamp.needsUpdate = true;
  return toonRamp;
};

export const createLookMaterial = (
  look: FlowerLook,
  meshName: string,
  foliage: boolean,
  accent: string,
): THREE.Material => {
  const rimColor = new THREE.Color(foliage ? '#9fd8a0' : accent);
  let material: THREE.Material;
  switch (look) {
    case 'toon':
      material = new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide, gradientMap: toonGradient() });
      break;
    case 'glow':
      material = new THREE.MeshStandardMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        roughness: 0.55,
        metalness: 0,
        emissive: '#000000',
      });
      break;
    case 'pearl':
      material = new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        roughness: foliage ? 0.5 : 0.28,
        clearcoat: foliage ? 0.2 : 0.6,
        clearcoatRoughness: 0.25,
        iridescence: foliage ? 0 : 0.85,
        iridescenceIOR: 1.35,
        iridescenceThicknessRange: [180, 520],
        sheen: 0.6,
        sheenRoughness: 0.35,
        sheenColor: new THREE.Color(accent),
      });
      break;
    default:
      material = new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        roughness: foliage ? 0.6 : 0.45,
        sheen: foliage ? 0.15 : 0.35,
        sheenRoughness: 0.4,
        sheenColor: new THREE.Color(accent),
        clearcoat: foliage ? 0.15 : 0,
      });
  }
  const sheet = SHEET.test(meshName);
  if (sheet) {
    const withDefines = material as THREE.Material & { defines?: Record<string, string> };
    withDefines.defines = { ...withDefines.defines, USE_UV: '' };
  }
  material.onBeforeCompile = patch(DETAIL[look], sheet, rimColor);
  material.customProgramCacheKey = () => `flower-${look}-${sheet ? 'sheet' : 'solid'}`;
  return material;
};

/** Renderer and light settings that suit each look. */
export const lookLighting = (look: FlowerLook) => ({
  toneMapping: THREE.NeutralToneMapping,
  exposure: look === 'glow' ? 0.85 : look === 'toon' ? 1.0 : 0.92,
  environment: look === 'toon' ? 0 : look === 'pearl' ? 0.55 : 0.3,
  key: look === 'toon' ? 1.9 : 1.7,
  rim: look === 'glow' ? 1.2 : 2.2,
  ambient: look === 'toon' ? 0.35 : 0.12,
});
