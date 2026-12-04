#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec4 u_scene;
uniform vec3 u_void;
uniform vec3 u_nebulaA;
uniform vec3 u_nebulaB;
uniform vec3 u_nebulaC;
uniform vec3 u_starTint;

#define u_resolution u_scene.xy
#define u_time u_scene.z
#ifdef GL_FRAGMENT_PRECISION_HIGH
#define u_seed u_scene.w
#else
#define u_seed mod(u_scene.w, 31.0)
#endif

float hash21(vec2 p) {
#ifndef GL_FRAGMENT_PRECISION_HIGH
  p = mod(p, 31.0);
#else
  p = mod(p, 97.0);
#endif
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

vec2 hash22(vec2 p) {
#ifndef GL_FRAGMENT_PRECISION_HIGH
  p = mod(p, 31.0);
#else
  p = mod(p, 97.0);
#endif
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float grainHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    value += amp * noise(p);
    p = p * 2.02 + vec2(11.3, 7.1);
    amp *= 0.5;
  }
  return value;
}

vec3 starLayer(vec2 p, float scale, float density, float t, float layerSeed) {
  vec2 uv = p * scale;
  vec2 cell = floor(uv);
  vec2 local = fract(uv) - 0.5;
  vec2 rnd = hash22(cell + vec2(layerSeed, layerSeed * 1.7));

  float present = step(density, rnd.x);
  vec2 offset = (rnd - 0.5) * 0.68;
  float d = length(local - offset);

  float radius = mix(0.032, 0.068, rnd.y);
  float core = smoothstep(radius, 0.0, d);
  float halo = exp(-d * 18.0) * 0.28;
  float twinkle = 0.72 + 0.28 * sin(t * (1.1 + rnd.y * 1.8) + rnd.x * 6.28318);

  vec3 warm = vec3(1.0, 0.91, 0.80);
  vec3 cool = u_starTint;
  vec3 tint = mix(cool, warm, smoothstep(0.65, 1.0, rnd.y));

  return tint * (core * 0.68 + halo) * twinkle * present;
}

void main() {
  vec2 screenUv = gl_FragCoord.xy / max(u_resolution.xy, vec2(1.0));
  vec2 p = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / max(min(u_resolution.x, u_resolution.y), 1.0);

  float t = mod(u_time, 628.3185);
  vec2 drift = vec2(sin(t * 0.09) * 0.08, cos(t * 0.07) * 0.06);

  // Diagonal cosmic dust band tilted softly across the observatory field.
  float angle = 0.42;
  float ca = cos(angle), sa = sin(angle);
  vec2 rp = mat2(ca, -sa, sa, ca) * p;
  float bandMask = exp(-rp.y * rp.y * 3.1);

  float warp = fbm(rp * 1.45 + drift + u_seed * 0.13);
  float dustA = fbm(rp * 2.1 + vec2(warp * 0.9, -t * 0.025));
  float dustB = fbm(rp * 3.3 - vec2(warp * 0.7, t * 0.018) + vec2(4.2, 1.9));

  vec3 col = u_void;
  col = mix(col, u_nebulaA, smoothstep(0.32, 0.85, dustA) * bandMask * 0.62);
  col = mix(col, u_nebulaB, smoothstep(0.42, 0.88, dustB) * bandMask * 0.44);
  col = mix(col, u_nebulaC, smoothstep(0.45, 0.92, warp) * (0.28 + 0.35 * bandMask) * 0.42);

  // Subtle multi-layer twinkling starfield kept within dark WCAG AA background bounds.
  vec3 stars = vec3(0.0);
  stars += starLayer(p + drift * 0.12, 9.0, 0.78, t, 3.0) * 0.58;
  stars += starLayer(p + drift * 0.18, 16.0, 0.80, t * 1.15, 11.0) * 0.44;
  stars += starLayer(p + drift * 0.25, 25.0, 0.82, t * 1.3, 23.0) * 0.32;

  float edgeVignette = 1.0 - 0.28 * smoothstep(0.4, 1.25, length(screenUv - 0.5) * 1.4142);
  col = col * edgeVignette + stars * (0.72 + 0.28 * edgeVignette);

  col += (grainHash(gl_FragCoord.xy + vec2(u_seed * 7.0, u_seed * 13.0)) - 0.5) * 0.008;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
