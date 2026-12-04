import { backgroundSize } from './background-budget.js';

export const SPACE_THEME_PALETTES = Object.freeze({
  home: Object.freeze({
    voidColor: [0.0275, 0.0431, 0.0863],
    nebulaA: [0.118, 0.196, 0.405],
    nebulaB: [0.068, 0.245, 0.325],
    nebulaC: [0.205, 0.145, 0.385],
    starTint: [0.84, 0.91, 1.0],
  }),
  reading: Object.freeze({
    voidColor: [0.0275, 0.0431, 0.0902],
    nebulaA: [0.105, 0.215, 0.465],
    nebulaB: [0.065, 0.265, 0.405],
    nebulaC: [0.165, 0.148, 0.375],
    starTint: [0.80, 0.90, 1.0],
  }),
  writing: Object.freeze({
    voidColor: [0.0245, 0.052, 0.068],
    nebulaA: [0.062, 0.275, 0.295],
    nebulaB: [0.082, 0.220, 0.340],
    nebulaC: [0.095, 0.310, 0.265],
    starTint: [0.78, 0.97, 0.91],
  }),
  meaning: Object.freeze({
    voidColor: [0.036, 0.038, 0.075],
    nebulaA: [0.305, 0.205, 0.125],
    nebulaB: [0.165, 0.135, 0.335],
    nebulaC: [0.265, 0.155, 0.205],
    starTint: [1.0, 0.91, 0.78],
  }),
});

export const SPACE_SCENE = Object.freeze({
  speed: 0.78,
  seed: 17.0,
  ...SPACE_THEME_PALETTES.home,
});

const VERTEX_SHADER = `
attribute vec2 a_position;
void main() { gl_Position = vec4(a_position, 0.0, 1.0); }
`;

function lerpVec3(current, target, factor) {
  current[0] += (target[0] - current[0]) * factor;
  current[1] += (target[1] - current[1]) * factor;
  current[2] += (target[2] - current[2]) * factor;
}

export function createSpaceRenderer(canvas, fragmentSource, initialTheme = 'home') {
  let gl;
  try {
    gl = canvas.getContext('webgl', {
      alpha: false, antialias: false, depth: false, stencil: false,
      powerPreference: 'low-power',
    });
  } catch { return null; }
  if (!gl) return null;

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

    const startPalette = SPACE_THEME_PALETTES[initialTheme] ?? SPACE_THEME_PALETTES.home;
    const current = {
      voidColor: [...startPalette.voidColor],
      nebulaA: [...startPalette.nebulaA],
      nebulaB: [...startPalette.nebulaB],
      nebulaC: [...startPalette.nebulaC],
      starTint: [...startPalette.starTint],
    };
    let target = startPalette;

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
        target = SPACE_THEME_PALETTES[themeName] ?? SPACE_THEME_PALETTES.home;
        if (instant) {
          current.voidColor = [...target.voidColor];
          current.nebulaA = [...target.nebulaA];
          current.nebulaB = [...target.nebulaB];
          current.nebulaC = [...target.nebulaC];
          current.starTint = [...target.starTint];
          uploadPalette();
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
        lerpVec3(current.voidColor, target.voidColor, 0.08);
        lerpVec3(current.nebulaA, target.nebulaA, 0.08);
        lerpVec3(current.nebulaB, target.nebulaB, 0.08);
        lerpVec3(current.nebulaC, target.nebulaC, 0.08);
        lerpVec3(current.starTint, target.starTint, 0.08);
        uploadPalette();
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
