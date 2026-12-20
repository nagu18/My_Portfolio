type BlackHoleRenderer = {
  resize: (width: number, height: number, quality?: number) => void;
  render: (time: number, radius: number, exit: number) => boolean;
  dispose: () => void;
};

const vertexSource = `
attribute vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

// Draw the rim and curved disk directly to keep the intro responsive.
const fragmentSource = `
precision highp float;
uniform vec2 u_resolution;
uniform vec2 u_size;
uniform float u_radius;
uniform float u_time;
uniform float u_exit;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}

void main() {
  vec2 pixel = vec2(gl_FragCoord.x / u_resolution.x,
    1.0 - gl_FragCoord.y / u_resolution.y) * u_size;
  vec2 p = vec2(pixel.x - u_size.x * 0.5, u_size.y * 0.5 - pixel.y) / u_radius;
  float r = length(p);
  if (r > 4.4) {
    gl_FragColor = vec4(0.0);
    return;
  }

  // The thin rim and the soft halo share the portfolio's green and cyan palette.
  vec2 direction = p / max(r, 0.001);
  float flow = u_time * 0.19;
  float c = cos(flow);
  float s = sin(flow);
  vec2 rotating = mat2(c, -s, s, c) * direction;
  float cloud = noise(rotating * 4.0 + vec2(r * 3.0, r * 2.0));
  float thread = 0.5 + 0.5 * sin(r * 113.0 + cloud * 6.0);
  float side = 0.62 + 0.38 * smoothstep(-0.8, 0.9, p.x - p.y * 0.45);
  float rim = exp(-abs(r - 1.015) * 105.0) * 0.78;
  float filaments = exp(-abs(r - 1.09) * 19.0) * (0.08 + thread * 0.12);
  float halo = exp(-abs(r - 1.15) * 5.5) * 0.15;
  float arcRadius = length(p * vec2(0.79, 0.92));
  float upperArc = smoothstep(-0.12, 0.32, p.y - p.x * 0.155);
  float arc = exp(-abs(arcRadius - 1.12) * 48.0) * 0.16
    + exp(-abs(arcRadius - 1.15) * 15.0) * 0.045;
  float ringLight = (rim + filaments + halo + arc * upperArc) * side;
  vec3 emerald = vec3(0.015, 0.94, 0.60);
  vec3 cyan = vec3(0.0, 0.72, 0.82);
  vec3 ringColor = mix(emerald, cyan, smoothstep(-0.8, 0.9, p.x) * 0.35);

  // A gently curved disk passes across the lower part of the dark center.
  vec2 q = mat2(0.988, -0.155, 0.155, 0.988) * p;
  float bend = -0.22 + 0.045 * q.x * q.x / (1.0 + abs(q.x));
  float bandY = q.y - bend;
  float bandWidth = 0.035 + 0.052 * sqrt(abs(q.x));
  float v = bandY / bandWidth;
  float envelope = exp(-v * v * 0.55)
    * (1.0 - smoothstep(1.8, 4.1, abs(q.x)));
  float wisps = noise(vec2(q.x * 2.0 - flow * 1.7, bandY * 19.0));
  float strands = 0.5 + 0.5 * sin(bandY * 150.0 + wisps * 5.0 - q.x * 1.8);
  float disk = envelope * (0.09 + wisps * 0.14 + strands * 0.08);
  disk *= mix(0.42, 1.0, smoothstep(0.8, 1.4, r));

  float core = 1.0 - smoothstep(0.99, 1.005, r);
  vec3 light = ringColor * ringLight + mix(emerald, cyan, 0.22) * disk;
  light += vec3(0.003, 0.009, 0.008) * core;
  light *= 1.0 + u_exit * 0.08;
  float alpha = max(core, clamp(max(light.r, max(light.g, light.b)), 0.0, 1.0));
  gl_FragColor = vec4(light / max(alpha, 0.001), alpha);
}
`;

export function createCinematicBlackHole(canvas: HTMLCanvasElement): BlackHoleRenderer | null {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    premultipliedAlpha: false,
    antialias: false,
    powerPreference: "high-performance",
  });
  if (!gl || !gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)?.precision) return null;

  const shaders: WebGLShader[] = [];
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    shaders.push(shader);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  };
  const vertex = compile(gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  const cleanup = () => {
    if (buffer) gl.deleteBuffer(buffer);
    if (program) gl.deleteProgram(program);
    shaders.forEach((shader) => gl.deleteShader(shader));
  };
  if (!vertex || !fragment || !program || !buffer) {
    cleanup();
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    cleanup();
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "a_position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const resolution = gl.getUniformLocation(program, "u_resolution");
  const size = gl.getUniformLocation(program, "u_size");
  const radius = gl.getUniformLocation(program, "u_radius");
  const time = gl.getUniformLocation(program, "u_time");
  const exit = gl.getUniformLocation(program, "u_exit");
  let width = 0;
  let height = 0;

  return {
    resize(w, h, quality = 1) {
      width = w;
      height = h;
      const scale = Math.min(1, Math.sqrt(850000 / Math.max(1, w * h))) * quality;
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    render(seconds, r, finishing) {
      if (gl.isContextLost() || !width || !height) return false;
      gl.useProgram(program);
      gl.uniform2f(resolution, canvas.width, canvas.height);
      gl.uniform2f(size, width, height);
      gl.uniform1f(radius, r);
      gl.uniform1f(time, seconds);
      gl.uniform1f(exit, finishing);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    },
    dispose: cleanup,
  };
}
