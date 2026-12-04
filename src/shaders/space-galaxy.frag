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

float fbm2(vec2 p) {
  float value = 0.62 * noise(p);
  p = p * 2.04 + vec2(11.3, 7.1);
  value += 0.38 * noise(p);
  return value;
}

float fbm3(vec2 p) {
  float value = 0.54 * noise(p);
  p = p * 2.03 + vec2(11.3, 7.1);
  value += 0.30 * noise(p);
  p = p * 2.03 + vec2(11.3, 7.1);
  value += 0.16 * noise(p);
  return value;
}

vec3 starLayer(vec2 p, float scale, float density, float t, float layerSeed, float flareStrength) {
  vec2 uv = p * scale;
  vec2 cell = floor(uv);
  vec2 rnd = hash22(cell + vec2(layerSeed, layerSeed * 1.7));

  // Skip ~80% of empty star cells before computing distance, glow, flares, or twinkle.
  if (rnd.x < density) return vec3(0.0);

  vec2 local = fract(uv) - 0.5;
  vec2 delta = local - (rnd - 0.5) * 0.66;
  float d2 = dot(delta, delta);
  if (d2 > 0.18) return vec3(0.0);

  float d = sqrt(d2);
  float radius = mix(0.034, 0.074, rnd.y);
  float core = smoothstep(radius, 0.0, d);
  float halo = 0.34 / (1.0 + d2 * 220.0);

  float flare = 0.0;
  if (flareStrength > 0.01 && rnd.y > 0.68) {
    float adx = abs(delta.x);
    float ady = abs(delta.y);
    float spikeH = 1.0 / ((1.0 + ady * 62.0) * (1.0 + adx * 11.0));
    float spikeV = 1.0 / ((1.0 + adx * 62.0) * (1.0 + ady * 11.0));
    flare = (spikeH + spikeV) * flareStrength * smoothstep(0.68, 1.0, rnd.y) * 0.72;
  }

  float twinkle = 0.62 + 0.38 * sin(t * (1.7 + rnd.y * 2.6) + rnd.x * 6.28318);

  vec3 warm = vec3(1.0, 0.89, 0.72);
  vec3 paleCyan = vec3(0.74, 0.94, 1.0);
  vec3 tint = mix(u_starTint, warm, smoothstep(0.62, 0.96, rnd.y));
  tint = mix(tint, paleCyan, smoothstep(0.84, 1.0, fract(rnd.x * 17.3)) * 0.45);

  return tint * (core * 0.85 + halo + flare) * twinkle;
}

vec3 shootingStar(vec2 p, float t, float period, float phaseOffset, float laneSeed) {
  float shifted = t + phaseOffset;
  float cycle = floor(shifted / period);
  float localT = fract(shifted / period);

  float duration = 0.22;
  if (localT > duration) return vec3(0.0);

  float progress = localT / duration;
  vec2 rnd = hash22(vec2(cycle + laneSeed, laneSeed * 3.1));

  vec2 startPos = vec2(mix(-0.85, 0.45, rnd.x), mix(0.10, 0.62, rnd.y));
  vec2 dir = normalize(vec2(0.86, -0.44 - rnd.y * 0.14));
  vec2 head = startPos + dir * (progress * 0.95);

  vec2 rel = p - head;
  if (abs(rel.x) > 0.30 || abs(rel.y) > 0.24) return vec3(0.0);

  float along = dot(rel, dir);
  float perp = abs(dot(rel, vec2(-dir.y, dir.x)));

  float tailMask = smoothstep(-0.24, 0.0, along) * smoothstep(0.025, 0.0, along);
  float beam = tailMask / (1.0 + perp * 220.0 + perp * perp * 28000.0);
  float tip = 1.1 / (1.0 + dot(rel, rel) * 3200.0);

  float envelope = sin(progress * 3.14159);
  vec3 meteorColor = mix(u_starTint, vec3(1.0, 0.96, 0.88), 0.55);
  return meteorColor * (beam * 0.72 + tip * 0.52) * envelope;
}

void main() {
  vec2 screenUv = gl_FragCoord.xy / max(u_resolution.xy, vec2(1.0));
  vec2 p = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / max(min(u_resolution.x, u_resolution.y), 1.0);

  float t = mod(u_time, 628.3185);

  // Tilted Milky Way galactic arm with fast 2/3-octave domain-warped nebula flow.
  vec2 rp = mat2(0.9358968, -0.3522742, 0.3522742, 0.9358968) * p;

  vec2 nebFlow = vec2(t * 0.055, -t * 0.024);
  float bandWave = sin(rp.x * 2.1 - t * 0.16) * 0.12;
  float bandDist = rp.y + bandWave;
  float bandMask = exp(-(bandDist * bandDist) * 2.35);

  float warp = fbm2(rp * 1.35 + nebFlow * 0.7 + u_seed * 0.13);
  float dustA = fbm3(rp * 1.95 + vec2(warp * 1.15 - t * 0.06, -t * 0.032));
  float dustB = fbm2(rp * 3.15 - vec2(warp * 0.85 + t * 0.045, t * 0.028) + vec2(4.2, 1.9));
  float auroraArc = smoothstep(0.42, 0.88, dustA * 0.58 + (1.0 - dustB) * 0.48 + warp * 0.22 - 0.14);

  float breathe = 0.88 + 0.12 * sin(t * 0.42);
  vec3 col = u_void;
  col = mix(col, u_nebulaA, smoothstep(0.24, 0.84, dustA) * (0.28 + 0.72 * bandMask) * 0.78 * breathe);
  col = mix(col, u_nebulaB, smoothstep(0.32, 0.86, dustB) * (0.22 + 0.78 * bandMask) * 0.66);
  col = mix(col, u_nebulaC, auroraArc * (0.30 + 0.52 * bandMask) * 0.56);

  float darkLane = smoothstep(0.42, 0.80, dustB * 0.68 + warp * 0.32);
  col *= 1.0 - darkLane * bandMask * 0.22;

  // 3-depth parallax drifting starfield.
  vec3 stars = vec3(0.0);
  stars += starLayer(p + vec2(t * 0.012, -t * 0.005), 24.0, 0.78, t * 0.9, 23.0, 0.0) * 0.42;
  stars += starLayer(p + vec2(t * 0.024, -t * 0.010), 14.0, 0.77, t * 1.15, 11.0, 0.16) * 0.66;
  stars += starLayer(p + vec2(t * 0.040, -t * 0.017), 7.6, 0.81, t * 1.35, 3.0, 0.45) * 0.90;

  // Two delicate staggered shooting stars gliding across the cosmos.
  vec3 meteors = shootingStar(p, t, 6.2, 1.4, 7.0) + shootingStar(p, t, 8.7, 5.1, 19.0);

  float edgeVignette = 1.0 - 0.24 * smoothstep(0.45, 1.3, length(screenUv - 0.5) * 1.4142);
  col = col * edgeVignette + (stars + meteors) * (0.78 + 0.22 * edgeVignette);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
