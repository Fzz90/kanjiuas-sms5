import { backgroundSize } from './background-budget.js';

export const SPACE_SCENE = Object.freeze({
  speed: 0.42,
  seed: 17.0,
  voidColor: [0.0431, 0.0588, 0.1020],
  nebulaA: [0.094, 0.145, 0.278],
  nebulaB: [0.059, 0.165, 0.216],
  nebulaC: [0.141, 0.114, 0.239],
  starTint: [0.855, 0.906, 1.0],
});

const VERTEX_SHADER = `
attribute vec2 a_position;
void main() { gl_Position = vec4(a_position, 0.0, 1.0); }
`;

export function createSpaceRenderer(canvas, fragmentSource) {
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

    gl.uniform3fv(gl.getUniformLocation(program, 'u_void'), SPACE_SCENE.voidColor);
    gl.uniform3fv(gl.getUniformLocation(program, 'u_nebulaA'), SPACE_SCENE.nebulaA);
    gl.uniform3fv(gl.getUniformLocation(program, 'u_nebulaB'), SPACE_SCENE.nebulaB);
    gl.uniform3fv(gl.getUniformLocation(program, 'u_nebulaC'), SPACE_SCENE.nebulaC);
    gl.uniform3fv(gl.getUniformLocation(program, 'u_starTint'), SPACE_SCENE.starTint);

    const scene = gl.getUniformLocation(program, 'u_scene');
    const maxViewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
    const maxBuffer = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);

    return {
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
        gl.uniform4f(scene, canvas.width, canvas.height, seconds * SPACE_SCENE.speed, SPACE_SCENE.seed);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      dispose,
    };
  } catch {
    dispose();
    return null;
  }
}
