import { backgroundSize, isSoftwareWebGLRenderer } from './background-budget.js';

export const SPACE_THEME_PALETTES = Object.freeze({
  home: Object.freeze({
    voidColor: [0.0275, 0.0314, 0.0863],
    nebulaA: [0.165, 0.135, 0.420],
    nebulaB: [0.065, 0.215, 0.365],
    nebulaC: [0.255, 0.120, 0.335],
    starTint: [0.88, 0.90, 1.0],
  }),
  reading: Object.freeze({
    voidColor: [0.0314, 0.0275, 0.0941],
    nebulaA: [0.220, 0.145, 0.485],
    nebulaB: [0.125, 0.145, 0.400],
    nebulaC: [0.305, 0.130, 0.385],
    starTint: [0.87, 0.84, 1.0],
  }),
  writing: Object.freeze({
    voidColor: [0.0235, 0.0392, 0.0863],
    nebulaA: [0.060, 0.240, 0.435],
    nebulaB: [0.105, 0.165, 0.420],
    nebulaC: [0.080, 0.295, 0.380],
    starTint: [0.78, 0.94, 1.0],
  }),
  meaning: Object.freeze({
    voidColor: [0.0392, 0.0235, 0.0745],
    nebulaA: [0.335, 0.125, 0.295],
    nebulaB: [0.165, 0.120, 0.380],
    nebulaC: [0.380, 0.150, 0.265],
    starTint: [1.0, 0.86, 0.94],
  }),
});

export const SPACE_SCENE = Object.freeze({
  speed: 0.78,
  seed: 17.0,
  voidColor: SPACE_THEME_PALETTES.home.voidColor,
  nebulaA: SPACE_THEME_PALETTES.home.nebulaA,
  nebulaB: SPACE_THEME_PALETTES.home.nebulaB,
  nebulaC: SPACE_THEME_PALETTES.home.nebulaC,
  starTint: SPACE_THEME_PALETTES.home.starTint,
});

const VERTEX_SHADER = `
attribute vec2 a_position;
void main() { gl_Position = vec4(a_position, 0.0, 1.0); }
`;

function lerpVec3(current, target, factor) {
  let moved = false;
  for (let i = 0; i < 3; i++) {
    const diff = target[i] - current[i];
    if (Math.abs(diff) > 0.0005) {
      current[i] += diff * factor;
      moved = true;
    } else if (diff !== 0) {
      current[i] = target[i];
    }
  }
  return moved;
}

export function createSpaceRenderer(canvas, fragmentSource, initialTheme = 'home') {
  let gl;
  try {
    const attrs = {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      failIfMajorPerformanceCaveat: true,
      powerPreference: 'low-power',
    };
    gl = canvas.getContext('webgl', attrs) || canvas.getContext('experimental-webgl', attrs);
  } catch { return null; }
  if (!gl) return null;

  // Reject software rasterizers (SwiftShader/llvmpipe/WARP) so older GPUs use the 60fps CSS engine.
  try {
    const debugInfo = typeof gl.getExtension === 'function' ? gl.getExtension('WEBGL_debug_renderer_info') : null;
    if (debugInfo && typeof gl.getParameter === 'function') {
      const rendererName = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
      if (isSoftwareWebGLRenderer(rendererName)) return null;
    }
  } catch {
    // Ignore blocked debug renderer extensions on privacy-hardened browsers.
  }

  const shaders = [];
  let program;
  let buffer;
  const dispose = () => {
    gl.useProgram(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    if (buffer) gl.deleteBuffer(buffer);
    if (program) gl.deleteProgram(program);
    shaders.forEach(shader => gl.deleteShader(shader));
  };

  try {
    const compile = (type, source) => {
      const shader = gl.createShader(type);
      if (!shader) throw new Error('Shader allocation failed');
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error('Shader compilation failed');
      return shader;
    };

    const vertex = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
    program = gl.createProgram();
    if (!program) throw new Error('Program allocation failed');
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Shader link failed');
    gl.useProgram(program);

    buffer = gl.createBuffer();
    if (!buffer) throw new Error('Triangle allocation failed');
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const uniforms = {
      voidColor: gl.getUniformLocation(program, 'u_void'),
      nebulaA: gl.getUniformLocation(program, 'u_nebulaA'),
      nebulaB: gl.getUniformLocation(program, 'u_nebulaB'),
      nebulaC: gl.getUniformLocation(program, 'u_nebulaC'),
      starTint: gl.getUniformLocation(program, 'u_starTint'),
      scene: gl.getUniformLocation(program, 'u_scene'),
    };

    const startPalette = SPACE_THEME_PALETTES[initialTheme] || SPACE_THEME_PALETTES.home;
    const current = {
      voidColor: new Float32Array(startPalette.voidColor),
      nebulaA: new Float32Array(startPalette.nebulaA),
      nebulaB: new Float32Array(startPalette.nebulaB),
      nebulaC: new Float32Array(startPalette.nebulaC),
      starTint: new Float32Array(startPalette.starTint),
    };
    let target = startPalette;
    let paletteDirty = false;

    const uploadPalette = () => {
      gl.uniform3fv(uniforms.voidColor, current.voidColor);
      gl.uniform3fv(uniforms.nebulaA, current.nebulaA);
      gl.uniform3fv(uniforms.nebulaB, current.nebulaB);
      gl.uniform3fv(uniforms.nebulaC, current.nebulaC);
      gl.uniform3fv(uniforms.starTint, current.starTint);
    };
    uploadPalette();

    const maxViewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
    const maxBuffer = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);

    return {
      setTheme(themeName, instant = false) {
        target = SPACE_THEME_PALETTES[themeName] || SPACE_THEME_PALETTES.home;
        if (instant) {
          current.voidColor.set(target.voidColor);
          current.nebulaA.set(target.nebulaA);
          current.nebulaB.set(target.nebulaB);
          current.nebulaC.set(target.nebulaC);
          current.starTint.set(target.starTint);
          paletteDirty = false;
          uploadPalette();
        } else {
          paletteDirty = true;
        }
      },
      resize(width, height, pixelRatio = 1, quality = 1) {
        const size = backgroundSize(width, height, pixelRatio, quality, maxViewport, maxBuffer);
        const changed = canvas.width !== size.width || canvas.height !== size.height;
        if (changed) {
          canvas.width = size.width;
          canvas.height = size.height;
        }
        gl.viewport(0, 0, canvas.width, canvas.height);
        return changed;
      },
      draw(seconds) {
        if (paletteDirty) {
          let stillMoving = false;
          if (lerpVec3(current.voidColor, target.voidColor, 0.1)) stillMoving = true;
          if (lerpVec3(current.nebulaA, target.nebulaA, 0.1)) stillMoving = true;
          if (lerpVec3(current.nebulaB, target.nebulaB, 0.1)) stillMoving = true;
          if (lerpVec3(current.nebulaC, target.nebulaC, 0.1)) stillMoving = true;
          if (lerpVec3(current.starTint, target.starTint, 0.1)) stillMoving = true;
          uploadPalette();
          paletteDirty = stillMoving;
        }
        gl.uniform4f(uniforms.scene, canvas.width, canvas.height, seconds * SPACE_SCENE.speed, SPACE_SCENE.seed);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      dispose,
    };
  } catch {
    dispose();
    return null;
  }
}
