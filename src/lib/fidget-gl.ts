/**
 * Fragment shaders for small pieces of UI. Every part on the page shares one WebGL
 * context and copies its result into a plain canvas, so browsers' context limits never apply.
 */
const VERT = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`;

// P is the pixel in CSS units from the top left, R the canvas size in CSS units, S the pixel ratio.
const HEAD = `#version 300 es
precision highp float;precision highp int;
uniform vec2 R;uniform float S;out vec4 o;
#define P (vec2(gl_FragCoord.x,R.y*S-gl_FragCoord.y)/S)
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
`;

export interface Texture {
  data: TexImageSource | Float32Array;
  /** Needed for Float32Array data, which is read as one channel. */
  width?: number;
  height?: number;
  /** Raise it whenever the data changes. */
  version: number;
  mipmap?: boolean;
}
export type Uniforms = Record<string, number | readonly number[] | Float32Array>;

let gl: WebGL2RenderingContext | null | undefined;
let programs = new Map<string, { program: WebGLProgram; at: Map<string, WebGLUniformLocation | null> }>();
let uploads = new WeakMap<Texture, { texture: WebGLTexture; version: number }>();

// True when there is no graphics card to draw with, so the processor works out every pixel.
let soft = false;
/** When each canvas was last drawn, its usual time between frames, what it takes of that itself, and how much of the detail it can afford while it moves. */
const paces = new WeakMap<HTMLCanvasElement, { last: number; gap: number; cost: number; detail: number; rest: number }>();

function context() {
  if (gl === undefined) {
    gl = document.createElement("canvas").getContext("webgl2", { alpha: true, antialias: false });
    if (!gl) return null;
    // Chrome does not count this as a performance caveat, so it has to be told by name.
    soft = /swiftshader|llvmpipe|basic render/i.test(gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
    gl.canvas.addEventListener("webglcontextlost", () => {
      gl = undefined;
      programs = new Map();
      uploads = new WeakMap();
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }
  return gl;
}

function compile(g: WebGL2RenderingContext, frag: string) {
  const program = g.createProgram();
  for (const [type, source] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, HEAD + frag]] as const) {
    const shader = g.createShader(type)!;
    g.shaderSource(shader, source);
    g.compileShader(shader);
    if (!g.getShaderParameter(shader, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(shader) ?? "shader");
    g.attachShader(program, shader);
  }
  g.bindAttribLocation(program, 0, "a");
  g.linkProgram(program);
  return { program, at: new Map<string, WebGLUniformLocation | null>() };
}

/**
 * Runs `frag` over the canvas at its laid out size. Returns false when WebGL is not available.
 * On a machine that cannot keep up, frames in motion are worked out with fewer pixels, and the last one is drawn again in full.
 */
export function shade(canvas: HTMLCanvasElement, frag: string, uniforms: Uniforms = {}, textures: Record<string, Texture> = {}) {
  let pace = paces.get(canvas);
  if (!pace) paces.set(canvas, (pace = { last: -1e4, gap: 16, cost: 0, detail: 1, rest: 0 }));
  const now = performance.now();
  const gap = now - pace.last;
  pace.last = now;
  clearTimeout(pace.rest);
  if (gap > 250) {
    // It had come to rest. Whatever held it up may be over.
    pace.detail = Math.min(1, pace.detail * 1.2);
    return paint(canvas, frag, uniforms, textures, 1);
  }
  // A little at a time, so the change is never seen. It has to come back while moving too: some parts never rest.
  // An even 30 frames a second is left alone, because browsers hold pages to that to save power.
  pace.gap += (gap - pace.gap) * 0.15;
  // But a part that takes most of a frame by itself is what holds the page to 30. A copy waits for the drawing, so the clock sees it.
  if (pace.gap > 36 || pace.cost > 10) pace.detail = Math.max(0.6, pace.detail * 0.97);
  else if (pace.gap < 20 && pace.cost < 6) pace.detail = Math.min(1, pace.detail * 1.005);
  const full = canvas.width * canvas.height;
  const detail = Math.max(0.6, Math.min(pace.detail, soft ? Math.sqrt(MOST / full) : 1));
  if (detail < 1) pace.rest = window.setTimeout(() => paint(canvas, frag, uniforms, textures, 1), 160 + pace.gap * 2);
  const done = paint(canvas, frag, uniforms, textures, detail);
  // One long hiccup says little about the next frame, so it counts for 30 at most.
  pace.cost += (Math.min(performance.now() - now, 30) - pace.cost) * 0.15;
  return done;
}

/** How many pixels a moving frame may have when the processor draws them. */
const MOST = 5e4;

function paint(canvas: HTMLCanvasElement, frag: string, uniforms: Uniforms, textures: Record<string, Texture>, detail: number) {
  const g = context();
  const flat = canvas.getContext("2d");
  const [w, h] = [canvas.offsetWidth, canvas.offsetHeight];
  if (!g || !flat || !w || !h) return false;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  const [pw, ph] = [Math.round(w * ratio), Math.round(h * ratio)];
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }
  const [vw, vh] = [Math.round(pw * detail), Math.round(ph * detail)];
  // Browsers copy the whole shared canvas, however little of it is asked for, so it is always just as big as this part.
  if (g.canvas.width !== vw || g.canvas.height !== vh) {
    g.canvas.width = vw;
    g.canvas.height = vh;
  }
  let p = programs.get(frag);
  if (!p) programs.set(frag, (p = compile(g, frag)));
  const at = (name: string) => {
    if (!p.at.has(name)) p.at.set(name, g.getUniformLocation(p.program, name));
    return p.at.get(name)!;
  };
  g.useProgram(p.program);
  g.viewport(0, 0, vw, vh);
  g.uniform2f(at("R"), w, h);
  g.uniform1f(at("S"), ratio * detail);
  for (const [name, v] of Object.entries(uniforms)) {
    if (typeof v === "number") g.uniform1f(at(name), v);
    else if (v instanceof Float32Array) g.uniform4fv(at(name), v);
    else if (v.length === 2) g.uniform2f(at(name), v[0], v[1]);
    else if (v.length === 3) g.uniform3f(at(name), v[0], v[1], v[2]);
    else g.uniform4f(at(name), v[0], v[1], v[2], v[3]);
  }
  Object.entries(textures).forEach(([name, t], unit) => {
    g.activeTexture(g.TEXTURE0 + unit);
    let up = uploads.get(t);
    if (!up) uploads.set(t, (up = { texture: g.createTexture(), version: NaN }));
    g.bindTexture(g.TEXTURE_2D, up.texture);
    if (up.version !== t.version) {
      up.version = t.version;
      if (t.data instanceof Float32Array) g.texImage2D(g.TEXTURE_2D, 0, g.R16F, t.width!, t.height!, 0, g.RED, g.FLOAT, t.data);
      else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, t.data);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, t.mipmap ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR);
      if (t.mipmap) g.generateMipmap(g.TEXTURE_2D);
    }
    g.uniform1i(at(name), unit);
  });
  g.clearColor(0, 0, 0, 0);
  g.clear(g.COLOR_BUFFER_BIT);
  g.drawArrays(g.TRIANGLES, 0, 3);
  flat.globalCompositeOperation = "copy";
  flat.drawImage(g.canvas, 0, 0, vw, vh, 0, 0, pw, ph);
  return true;
}
