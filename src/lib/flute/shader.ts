export const MAX_COLUMNS = 14;
/** Pictures drawn at once: the one on show and the one that takes its place. */
export const MAX_PICTURES = 2;

export const VERTEX = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

/**
 * First pass: one ribbon of light, drawn small into a texture. It is by far the most
 * expensive part, so it runs once per texel instead of several times per screen pixel.
 */
export const LIGHT_FRAGMENT = `#version 300 es
precision highp float;

uniform vec2 uSize;
uniform vec2 uExt;
uniform float uTime;
out vec4 outColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

float ribbon(vec2 p, float t) {
  float n = noise(p * vec2(0.9, 1.3) + vec2(t * 0.16, -t * 0.1));
  float curve = -0.42 * p.x + 0.30 * sin(p.x * 1.55 + t * 0.42) + 0.13 * sin(p.x * 3.3 - t * 0.6);
  float d = p.y - curve + (n - 0.5) * 0.55 - 0.1;
  float body = smoothstep(-0.02, 0.5, d) * smoothstep(1.35, 0.35, d);
  float crest = exp(-abs(d) * 26.0);
  float second = exp(-abs(d - 0.2 - 0.1 * n) * 34.0);
  float groove = exp(-pow((d - 0.11) * 13.0, 2.0));
  float sheen = 0.5 + 0.5 * sin(p.x * 2.1 - t * 0.5 + n * 3.0);
  // Thin sheets inside the ribbon, like light folding in thick glass.
  float strata = pow(0.5 + 0.5 * sin(d * 19.0 + n * 7.0 - t * 0.35 + p.x * 1.6), 9.0);
  float core = exp(-abs(d) * 90.0);
  return body * (0.2 + 0.5 * sheen) * (1.0 - 0.8 * groove) + body * strata * (0.2 + 0.45 * sheen)
    + crest * 0.62 + core * 0.4 + second * 0.55 * sheen;
}

void main() {
  vec2 p = (gl_FragCoord.xy / uSize * 2.0 - 1.0) * uExt;
  outColor = vec4(clamp(ribbon(p, uTime), 0.0, 1.0), 0.0, 0.0, 1.0);
}`;

/**
 * Second pass: that light seen through fluted glass.
 *
 * `field` joins the ribbon with its own 180° rotation, so the image is always
 * point-symmetric like the logo. Every column refracts the same field through its own
 * cylindrical lens. All positions are CSS pixels with y pointing down.
 *
 * `pictures` adds images behind the glass. It is a separate build of the shader, so the
 * scenes without them pay nothing.
 */
export const glassFragment = (pictures: boolean) => `#version 300 es
${pictures ? '#define PICTURES' : ''}
precision highp float;

uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform float uLight;
uniform float uMark;
uniform float uFlat;
uniform float uGain;
uniform int uCount;
uniform float uEdges[${MAX_COLUMNS + 1}];
uniform vec4 uSegs[${MAX_COLUMNS}];
uniform vec3 uMarkBox;
uniform vec2 uFade;
uniform vec3 uAccent;
uniform vec3 uAccentDeep;
uniform vec3 uAccentBox;
uniform float uAccentReach;
uniform vec2 uExt;
uniform sampler2D uTex;
uniform sampler2D uLightTex;
#ifdef PICTURES
uniform vec4 uPicture[${MAX_PICTURES}];
uniform vec2 uTurn[${MAX_PICTURES}];
uniform sampler2D uPictureA;
uniform sampler2D uPictureB;
#endif
out vec4 outColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float field(vec2 p) {
  vec2 uv = p / uExt * 0.5;
  float a = texture(uLightTex, 0.5 + uv).r;
  float b = texture(uLightTex, 0.5 - uv).r;
  return 1.0 - (1.0 - a) * (1.0 - b);
}

// Dark: black, blue, cyan, white. Light: white, cyan, blue, black.
// An accent takes the place of blue and cyan by the amount k.
vec3 ramp(float v, float k) {
  v = clamp(v, 0.0, 1.0);
  vec3 blue = mix(vec3(0.0, 0.361, 0.992), mix(uAccent, uAccentDeep, uLight), k);
  vec3 cyan = mix(vec3(0.008, 0.878, 0.984), mix(mix(uAccent, vec3(1.0), 0.42), uAccent, uLight), k);
  vec3 dark = mix(vec3(0.0), blue * 0.42, smoothstep(0.0, 0.26, v));
  dark = mix(dark, blue, smoothstep(0.2, 0.46, v));
  dark = mix(dark, cyan, smoothstep(0.44, 0.7, v));
  dark = mix(dark, vec3(1.0), smoothstep(0.68, 0.94, v));
  vec3 light = mix(vec3(1.0), mix(vec3(1.0), cyan, 0.5), smoothstep(0.0, 0.2, v));
  light = mix(light, cyan, smoothstep(0.16, 0.36, v));
  light = mix(light, blue, smoothstep(0.34, 0.62, v));
  light = mix(light, vec3(0.0), smoothstep(0.62, 0.92, v));
  return mix(dark, light, uLight);
}

float accentAt(vec2 p) {
  return uAccentBox.z > 0.0 ? 1.0 - smoothstep(0.55, 1.0, distance(p, uAccentBox.xy) / uAccentBox.z) : 0.0;
}

// Share of a pixel row covered by the segment s. An edge between two rows tints both,
// so moving glass glides instead of stepping from one row to the next.
float cover(vec2 s, float y, float h) {
  return clamp(min(y + h, s.y) - max(y - h, s.x), 0.0, 2.0 * h) / (2.0 * h);
}

// Light of a thin line that fades inwards from an edge, averaged over the pixel row.
float rim(float d, float h) {
  return 1.6 / (2.0 * h) * (exp(-max(d - h, 0.0) / 1.6) - exp(-max(d + h, 0.0) / 1.6));
}

#ifdef PICTURES
/** Premultiplied colour of one picture. box = centre x, centre y, size, opacity. */
vec4 pictureAt(sampler2D tex, vec4 box, vec2 turn, vec2 q, float stretch) {
  float size = max(box.z, 1.0);
  vec2 d = (q - box.xy) / size;
  vec2 uv = vec2(turn.x * d.x + turn.y * d.y, turn.x * d.y - turn.y * d.x) + 0.5;
  if (box.w <= 0.0 || min(uv.x, uv.y) < 0.0 || max(uv.x, uv.y) > 1.0) return vec4(0.0);
  // Asks for a finer level than the exact one: blending two levels blurs the petals.
  float texel = 0.6 / (uDpr * size);
  return textureGrad(tex, uv, vec2(texel * stretch, 0.0), vec2(0.0, texel)) * box.w;
}
#endif

/** The pictures as they look at px, bent where glass lies over them. */
vec4 picturesAt(vec2 px, int col, vec2 seg, float covered) {
#ifdef PICTURES
  vec2 q = px;
  float stretch = 1.0;
  if (covered > 0.5) {
    // A gentler lens than the one for the light: every flute still shows what it covers.
    float w = uEdges[col + 1] - uEdges[col];
    float cx = 0.5 * (uEdges[col] + uEdges[col + 1]);
    float u = (px.x - cx) / (0.5 * w);
    float bend = 0.35 + 1.5 * u * u;
    float reach = min(w, 150.0) * 0.34;
    float ends = exp(-max(px.y - seg.x, 0.0) / reach) - exp(-max(seg.y - px.y, 0.0) / reach);
    q = vec2(cx + u * 0.5 * w * (1.0 + bend), px.y + ends * min(w, 150.0) * 0.3 * (1.0 - 0.55 * u * u));
    stretch = 1.0 + 3.0 * bend;
  }
  vec4 a = pictureAt(uPictureA, uPicture[0], uTurn[0], q, stretch);
  vec4 b = pictureAt(uPictureB, uPicture[1], uTurn[1], q, stretch);
  return b + a * (1.0 - b.a);
#else
  return vec4(0.0);
#endif
}

/** Clear area, lit by the glass next to it. */
vec3 clearAt(vec2 px, vec2 mid, float scale, vec3 bg) {
  float near = 1e9;
  for (int i = 0; i < uCount; i++) {
    vec4 s = uSegs[i];
    float dx = max(max(uEdges[i] - px.x, px.x - uEdges[i + 1]), 0.0);
    vec2 dy = max(max(s.xz - px.y, px.y - s.yw), 0.0);
    // Short glass gives little light, so a column that starts to grow does not flash.
    vec2 shown = clamp((min(s.yw, uRes.y) - max(s.xz, 0.0)) / (0.12 * uRes.y), 0.0, 1.0);
    vec2 weak = (1.0 - shown) * uRes.y;
    vec2 d = dx * dx + dy * dy + weak * weak + step(shown, vec2(0.0)) * 1e9;
    near = min(near, min(d.x, d.y));
  }
  float low = field((px - mid) / scale * 0.55);
  float fall = exp(-sqrt(near) / (0.2 * uRes.y));
  vec2 border = smoothstep(vec2(0.0), max(uFade, vec2(0.001)), vec2(px.y, uRes.y - px.y));
  vec3 tint = mix(vec3(0.0, 0.3, 0.9), vec3(0.0, 0.62, 0.95), low);
  tint = mix(tint, mix(uAccent, uAccentDeep, uLight), accentAt(px));
  float amount = fall * (0.1 + 0.42 * low) * uGain * border.x * border.y;
  return mix(bg + tint * amount * 0.62, bg - (vec3(1.0) - tint) * amount * 0.42, uLight);
}

/** What one column shows at px. seg is its glass, from top to bottom; pic, what lies behind it. */
vec3 glassAt(vec2 px, int col, vec2 seg, vec2 mid, float scale, vec3 bg, vec4 pic) {
  float l = uEdges[col], r = uEdges[col + 1];
  float w = r - l;
  float cx = 0.5 * (l + r);
  float u = (px.x - cx) / (0.5 * w);
  float glass = 1.0 - uFlat;
  float side = clamp((cx - mid.x) / (0.2 * uRes.x), -1.0, 1.0);

  vec2 q = px;
  q.x = cx + u * 0.5 * w * mix(1.0, 1.5 + 2.1 * u * u, glass);
  q.y += glass * side * min(w, 160.0) * 0.55 * (u * u - 0.33);

  // Rounded ends: the light folds back near the top and bottom of each block.
  float up = max(px.y - seg.x, 0.0), down = max(seg.y - px.y, 0.0);
  float reach = min(w, 150.0) * 0.34;
  q.y += glass * (exp(-up / reach) - exp(-down / reach)) * min(w, 150.0) * 1.25 * (1.0 - 0.55 * u * u);

  vec2 p = (q - mid) / scale;
  float f = field(p) * uGain;
  float f2 = field(p + vec2(0.016, 0.012)) * uGain;
  // One step per column, so two hues never blur into grey inside a flute.
  float k = uAccentReach > 0.0 ? step(abs(cx - uAccentBox.x), uAccentReach) : accentAt(vec2(cx, px.y));
  vec3 color = ramp(f, k);

  // Dispersion kept inside the brand palette: fringes are cyan, never rainbow.
  float fringe = clamp(abs(f - f2) * 2.2, 0.0, 1.0) * glass;
  color = mix(color, mix(mix(vec3(0.45, 0.95, 1.0), vec3(0.0, 0.32, 0.95), uLight), mix(mix(uAccent, vec3(1.0), 0.6), uAccentDeep, uLight), k), fringe * 0.55);

#ifdef PICTURES
  // Away from the light, this glass keeps a body of its own colour.
  float dome = 1.0 - u * u;
  vec3 night = mix(vec3(0.0, 0.361, 0.992), uAccent, k) * (0.13 + 0.13 * dome);
  vec3 day = mix(vec3(1.0), mix(vec3(0.0, 0.6, 0.95), uAccent, k), 0.16 + 0.1 * dome);
  color = mix(color, mix(night, day, uLight), 1.0 - smoothstep(0.02, 0.3, f));
  // The brighter the light, the more it veils the picture.
  color = mix(color, pic.rgb + color * (1.0 - pic.a), 0.84 - 0.3 * smoothstep(0.45, 0.95, f));
#endif

  if (uMark > 0.001) {
    vec2 uv = (q - uMarkBox.xy) / uMarkBox.z + 0.5;
    vec4 m = (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) ? texture(uTex, uv) : vec4(0.0);
    color = mix(color, bg, smoothstep(0.0, 0.85, uMark));
    // The halo ends before the nearest border of the canvas: the page scrolls it away whole.
    float room = min(uMarkBox.y, uRes.y - uMarkBox.y);
    float halo = 1.0 - smoothstep(0.0, 1.0, distance(q, uMarkBox.xy) / room);
    color = mix(color, vec3(0.0, 0.36, 0.99), halo * halo * uMark * mix(0.34, 0.13, uLight));
    // The page lays the crisp SVG on top at the end, so the soft copy steps aside.
    color = mix(color, m.rgb, m.a * smoothstep(0.1, 0.7, uMark) * (1.0 - smoothstep(0.992, 1.0, uFlat)));
  }

  // Glass body: soft shading toward the seams, a lit hairline on each one.
  color = mix(color, bg, smoothstep(0.72, 1.0, abs(u)) * glass * 0.38);
  float hair = (1.0 - smoothstep(0.4, 1.4, px.x - l)) * glass;
  return mix(color, mix(vec3(0.55, 0.85, 1.0), vec3(0.0, 0.25, 0.7), uLight), hair * 0.34);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
  vec2 mid = uRes * 0.5;
  float scale = 0.5 * max(uRes.y, uRes.x * 0.52);
  float h = 0.75 / uDpr;
  vec3 bg = vec3(uLight);

  int col = -1;
  vec2 seg = vec2(0.0);
  float covered = 0.0, lit = 0.0;
  for (int i = 0; i < uCount; i++) {
    if (px.x >= uEdges[i] && px.x < uEdges[i + 1]) {
      vec4 s = uSegs[i];
      vec2 c = vec2(cover(s.xy, px.y, h), cover(s.zw, px.y, h));
      col = i;
      seg = c.x >= c.y ? s.xy : s.zw;
      covered = min(c.x + c.y, 1.0);
      lit = rim(px.y - s.x, h) * step(0.001, s.y - s.x) + rim(s.y - px.y, h) * step(0.001, s.y - s.x)
        + rim(px.y - s.z, h) * step(0.001, s.w - s.z) + rim(s.w - px.y, h) * step(0.001, s.w - s.z);
      break;
    }
  }

  vec4 pic = picturesAt(px, col, seg, covered);
  vec3 color = covered < 1.0 ? pic.rgb + clearAt(px, mid, scale, bg) * (1.0 - pic.a) : vec3(0.0);
  if (covered > 0.0) color = mix(color, glassAt(px, col, seg, mid, scale, bg, pic), covered);
  color = mix(color, mix(vec3(0.75, 0.95, 1.0), vec3(0.0, 0.2, 0.6), uLight), min(lit, 1.0) * 0.5 * (1.0 - uFlat));

  color += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 160.0;
  outColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}`;
