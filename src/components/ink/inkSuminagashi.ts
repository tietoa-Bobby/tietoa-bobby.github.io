import type {
  InkRenderer,
  InkRendererFactory,
  InkRenderTarget,
} from "./inkRenderer";

/* =========================================================================
   SUMINAGASHI - GPU stable-fluids ink simulation (ported to <InkCanvas />)
   -------------------------------------------------------------------------
   A real Navier–Stokes solver (Stam's "Stable Fluids") running entirely in
   WebGL2 fragment shaders with ping-pong framebuffers. Ported from the
   standalone suminagashi.html into the InkRenderer contract:

     • <InkCanvas /> owns the canvas, sizing, the rAF loop, FPS cap, tab-hide
       pausing and the reduced-motion still frame.
     • This module owns ONLY the simulation + drawing, exposed as
       { resize, frame, renderStatic, dispose }.

   Per-frame pipeline (unchanged from the original):
     1. curl + vorticity confinement   (gentle swirling)
     2. advect velocity by itself      (semi-Lagrangian backtrace)
     3. divergence of velocity
     4. pressure Poisson solve         (Jacobi iterations)
     5. subtract pressure gradient     (divergence-free velocity)
     6. advect dye by velocity
     7. diffuse dye slightly           (ink feathering/bleed)

   The dye field stores ABSORBANCE per RGB channel (subtractive pigment).
   The ONLY meaningful change from the standalone piece is the final DISPLAY
   shader: the original printed dark ink on cream washi paper; here we render
   the ink as luminous, hue-preserving marbling on a near-black ground so it
   suits the dark portfolio. See the `display` shader below.
   ========================================================================= */

/* ----------------------------- Config ---------------------------------- */
const CONFIG = {
  SIM_RES: 192, // velocity/pressure grid (longest side)
  DYE_RES: 1440, // dye grid (longest side, capped)
  PRESSURE_ITERATIONS: 40, // Jacobi iterations for the Poisson solve
  PRESSURE_DECAY: 0.8, // warm-start damping of previous pressure
  VELOCITY_DECAY: 0.7, // per-second exponential velocity dissipation
  DYE_DECAY: 0.004, // per-second dye dissipation (ink stains & stays)
  SPLAT_FORCE: 3200, // velocity injected per unit of pointer movement
  SPLAT_RADIUS: 0.0022, // gaussian splat radius (aspect-corrected uv²)
  DYE_CLAMP: 4.0, // max absorbance (keeps ink from going pitch-tar)
} as const;

interface PaletteEntry {
  name: string;
  css: string;
}
const PALETTE: PaletteEntry[] = [
  { name: "sumi 墨", css: "#1a1a1a" },
  { name: "ai 藍", css: "#274472" },
  { name: "shu 朱", css: "#c1432a" },
  { name: "matsuba 松葉", css: "#3f5e3a" },
];

/* ----------------------------- Shaders --------------------------------- */
const VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const SHADERS: Record<string, string> = {
  /* copy a texture (used for resize-preserve and pressure warm-start) */
  copy: `#version 300 es
  precision highp float; precision highp sampler2D;
  uniform sampler2D uTex; uniform float uScale;
  in vec2 vUv; out vec4 frag;
  void main() { frag = texture(uTex, vUv) * uScale; }`,

  /* gaussian splat: add colour/velocity at a point */
  splat: `#version 300 es
  precision highp float; precision highp sampler2D;
  uniform sampler2D uTarget;
  uniform float uAspect;
  uniform vec2 uPoint;
  uniform vec3 uColor;
  uniform float uRadius;
  uniform float uClamp;     // <=0 disables clamping (velocity splats)
  in vec2 vUv; out vec4 frag;
  void main() {
    vec2 p = vUv - uPoint;
    p.x *= uAspect;
    vec3 add = exp(-dot(p, p) / uRadius) * uColor;
    vec3 v = texture(uTarget, vUv).xyz + add;
    if (uClamp > 0.0) v = min(v, vec3(uClamp));
    frag = vec4(v, 1.0);
  }`,

  /* semi-Lagrangian advection: trace backwards along velocity, sample */
  advect: `#version 300 es
  precision highp float; precision highp sampler2D;
  uniform sampler2D uVelocity;
  uniform sampler2D uSource;
  uniform vec2 uTexelSize;   // texel size of the VELOCITY grid
  uniform float uDt;
  uniform float uDissipation; // multiplicative decay this frame
  in vec2 vUv; out vec4 frag;
  void main() {
    vec2 coord = vUv - uDt * texture(uVelocity, vUv).xy * uTexelSize;
    frag = uDissipation * texture(uSource, coord);
  }`,

  /* curl (scalar vorticity) of the velocity field */
  curl: `#version 300 es
  precision highp float; precision highp sampler2D;
  uniform sampler2D uVelocity;
  uniform vec2 uTexelSize;
  in vec2 vUv; out vec4 frag;
  void main() {
    float L = texture(uVelocity, vUv - vec2(uTexelSize.x, 0.0)).y;
    float R = texture(uVelocity, vUv + vec2(uTexelSize.x, 0.0)).y;
    float B = texture(uVelocity, vUv - vec2(0.0, uTexelSize.y)).x;
    float T = texture(uVelocity, vUv + vec2(0.0, uTexelSize.y)).x;
    frag = vec4(R - L - T + B, 0.0, 0.0, 1.0);
  }`,

  /* vorticity confinement: restore the gentle curling numerical diffusion smears */
  vorticity: `#version 300 es
  precision highp float; precision highp sampler2D;
  uniform sampler2D uVelocity;
  uniform sampler2D uCurl;
  uniform vec2 uTexelSize;
  uniform float uCurlStrength;
  uniform float uDt;
  in vec2 vUv; out vec4 frag;
  void main() {
    float L = texture(uCurl, vUv - vec2(uTexelSize.x, 0.0)).x;
    float R = texture(uCurl, vUv + vec2(uTexelSize.x, 0.0)).x;
    float B = texture(uCurl, vUv - vec2(0.0, uTexelSize.y)).x;
    float T = texture(uCurl, vUv + vec2(0.0, uTexelSize.y)).x;
    float C = texture(uCurl, vUv).x;
    vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
    force /= length(force) + 1e-4;
    force *= uCurlStrength * C;
    force.y *= -1.0;
    vec2 vel = texture(uVelocity, vUv).xy + force * uDt;
    frag = vec4(vel, 0.0, 1.0);
  }`,

  /* divergence of velocity (with simple reflective boundaries) */
  divergence: `#version 300 es
  precision highp float; precision highp sampler2D;
  uniform sampler2D uVelocity;
  uniform vec2 uTexelSize;
  in vec2 vUv; out vec4 frag;
  void main() {
    float L = texture(uVelocity, vUv - vec2(uTexelSize.x, 0.0)).x;
    float R = texture(uVelocity, vUv + vec2(uTexelSize.x, 0.0)).x;
    float B = texture(uVelocity, vUv - vec2(0.0, uTexelSize.y)).y;
    float T = texture(uVelocity, vUv + vec2(0.0, uTexelSize.y)).y;
    vec2 C = texture(uVelocity, vUv).xy;
    if (vUv.x - uTexelSize.x < 0.0) L = -C.x;
    if (vUv.x + uTexelSize.x > 1.0) R = -C.x;
    if (vUv.y - uTexelSize.y < 0.0) B = -C.y;
    if (vUv.y + uTexelSize.y > 1.0) T = -C.y;
    frag = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
  }`,

  /* one Jacobi iteration of the pressure Poisson equation */
  pressure: `#version 300 es
  precision highp float; precision highp sampler2D;
  uniform sampler2D uPressure;
  uniform sampler2D uDivergence;
  uniform vec2 uTexelSize;
  in vec2 vUv; out vec4 frag;
  void main() {
    float L = texture(uPressure, vUv - vec2(uTexelSize.x, 0.0)).x;
    float R = texture(uPressure, vUv + vec2(uTexelSize.x, 0.0)).x;
    float B = texture(uPressure, vUv - vec2(0.0, uTexelSize.y)).x;
    float T = texture(uPressure, vUv + vec2(0.0, uTexelSize.y)).x;
    float div = texture(uDivergence, vUv).x;
    frag = vec4((L + R + B + T - div) * 0.25, 0.0, 0.0, 1.0);
  }`,

  /* subtract pressure gradient → divergence-free velocity */
  gradientSubtract: `#version 300 es
  precision highp float; precision highp sampler2D;
  uniform sampler2D uPressure;
  uniform sampler2D uVelocity;
  uniform vec2 uTexelSize;
  in vec2 vUv; out vec4 frag;
  void main() {
    float L = texture(uPressure, vUv - vec2(uTexelSize.x, 0.0)).x;
    float R = texture(uPressure, vUv + vec2(uTexelSize.x, 0.0)).x;
    float B = texture(uPressure, vUv - vec2(0.0, uTexelSize.y)).x;
    float T = texture(uPressure, vUv + vec2(0.0, uTexelSize.y)).x;
    vec2 vel = texture(uVelocity, vUv).xy - vec2(R - L, T - B);
    frag = vec4(vel, 0.0, 1.0);
  }`,

  /* light dye diffusion: blend towards 4-neighbour average = ink bleed */
  diffuse: `#version 300 es
  precision highp float; precision highp sampler2D;
  uniform sampler2D uDye;
  uniform vec2 uTexelSize;
  uniform float uAmount;
  in vec2 vUv; out vec4 frag;
  void main() {
    vec4 C = texture(uDye, vUv);
    vec4 avg = 0.25 * (
      texture(uDye, vUv - vec2(uTexelSize.x, 0.0)) +
      texture(uDye, vUv + vec2(uTexelSize.x, 0.0)) +
      texture(uDye, vUv - vec2(0.0, uTexelSize.y)) +
      texture(uDye, vUv + vec2(0.0, uTexelSize.y)));
    frag = mix(C, avg, uAmount);
  }`,

  /* -----------------------------------------------------------------------
     DISPLAY (dark-mode adaptation)
     The dye field holds per-channel ABSORBANCE. Transmission `tint = exp(-A)`
     carries the ink's HUE (indigo lets blue through, vermilion lets red, etc.)
     and is stable regardless of ink thickness. We normalise that hue and
     drive its brightness by ink coverage, then add it to a near-black ground
     - so the ink GLOWS in its own colour instead of darkening paper.
     --------------------------------------------------------------------- */
  display: `#version 300 es
  precision highp float; precision highp sampler2D;
  uniform sampler2D uDye;
  uniform vec2 uResolution;
  in vec2 vUv; out vec4 frag;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    vec3 A = texture(uDye, vUv).rgb;            // absorbance
    vec3 tint = exp(-A);                         // transmission (hue carrier)
    float m = max(max(tint.r, tint.g), tint.b);
    vec3 hue = tint / max(m, 1e-3);             // hue, brightest channel = 1
    float coverage = clamp(1.0 - m, 0.0, 1.0);  // ink density
    coverage = pow(coverage, 0.62);             // lift the mid-tones a little

    // near-black ground with a soft off-centre lift (matches the site)
    vec2 uvc = vUv - vec2(0.42, 0.40);
    float vig = 1.0 - 0.55 * dot(uvc, uvc);
    vec3 ground = vec3(0.039, 0.039, 0.051) * vig;   // ~#0a0a0d

    vec3 glow = hue * coverage * 1.45;
    vec3 col = ground + glow;

    // paper grain: two scales of speckle, very low contrast
    vec2 px = vUv * uResolution;
    float g = hash(floor(px * 0.5)) * 0.6 + hash(floor(px * 0.13)) * 0.4;
    col += (g - 0.5) * 0.016;

    frag = vec4(col, 1.0);
  }`,
};

/* --------------------------- GL resource types ------------------------- */
interface Program {
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
}
interface FBO {
  tex: WebGLTexture;
  fbo: WebGLFramebuffer;
  w: number;
  h: number;
  texelSize: [number, number];
  attach(unit: number): number;
  dispose(): void;
}
interface DoubleFBO {
  readonly read: FBO;
  readonly write: FBO;
  w: number;
  h: number;
  texelSize: [number, number];
  swap(): void;
  dispose(): void;
}
interface Format {
  i: number;
  f: number;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/* =========================================================================
   The renderer
   ========================================================================= */
class SuminagashiRenderer implements InkRenderer {
  private gl: WebGL2RenderingContext;
  private canvas: HTMLCanvasElement;
  private readonly autoPlay: boolean;

  private programs: Record<string, Program> = {};
  private quad: WebGLBuffer;
  private FMT: { R: Format; RG: Format; RGBA: Format };

  private velocity!: DoubleFBO;
  private pressure!: DoubleFBO;
  private dye!: DoubleFBO;
  private divergence!: FBO;
  private curl!: FBO;

  private lastW = 0;
  private lastH = 0;
  private disposed = false;
  private warmedUp = false;

  // sim parameters (formerly UI sliders)
  private swirlStrength = 10; // vorticity confinement ε
  private diffusionAmount = 25; // 0–100 → diffusion mix factor

  // auto-mode wandering brush
  private brush = {
    x: 0.5,
    y: 0.5,
    angle: Math.random() * Math.PI * 2,
    colorIdx: 0,
    rest: 0,
  };

  constructor(target: InkRenderTarget, autoPlay: boolean) {
    this.canvas = target.canvas;
    this.autoPlay = autoPlay;

    const gl = this.canvas.getContext("webgl2", {
      alpha: false,
      depth: false,
      stencil: false,
      antialias: false,
      preserveDrawingBuffer: false,
    });
    if (!gl) throw new Error("Suminagashi: WebGL2 is not supported here.");
    this.gl = gl;

    // Rendering to float textures requires this extension in WebGL2.
    if (!gl.getExtension("EXT_color_buffer_float")) {
      throw new Error("Suminagashi: EXT_color_buffer_float unavailable.");
    }

    this.FMT = {
      R: this.formatSupported(gl.R16F, gl.RED)
        ? { i: gl.R16F, f: gl.RED }
        : { i: gl.RGBA16F, f: gl.RGBA },
      RG: this.formatSupported(gl.RG16F, gl.RG)
        ? { i: gl.RG16F, f: gl.RG }
        : { i: gl.RGBA16F, f: gl.RGBA },
      RGBA: { i: gl.RGBA16F, f: gl.RGBA },
    };

    // compile programs
    for (const k of Object.keys(SHADERS)) {
      this.programs[k] = this.createProgram(SHADERS[k]);
    }

    // Fullscreen quad (two triangles via a strip)
    const quad = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.quad = quad;

    this.allocFields(false);
    this.lastW = this.canvas.width;
    this.lastH = this.canvas.height;

    // quiet opening: one indigo breath in the centre
    this.splat(0.5, 0.52, 0, 0, PALETTE[1].css, 0.7);
    this.splat(0.48, 0.48, 0.004, -0.002, PALETTE[0].css, 0.4);
  }

  /* ----------------------- GL helpers -------------------------------- */
  private formatSupported(internalFormat: number, format: number): boolean {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, 4, 4, 0, format, gl.HALF_FLOAT, null);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fbo);
    gl.deleteTexture(tex);
    return ok;
  }

  private compile(type: number, src: string): WebGLShader {
    const gl = this.gl;
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(s);
      gl.deleteShader(s);
      throw new Error("Suminagashi shader error: " + log);
    }
    return s;
  }

  private createProgram(fragSrc: string): Program {
    const gl = this.gl;
    const p = gl.createProgram()!;
    gl.attachShader(p, this.compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, this.compile(gl.FRAGMENT_SHADER, fragSrc));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error("Suminagashi program link error: " + gl.getProgramInfoLog(p));
    }
    const uniforms: Record<string, WebGLUniformLocation | null> = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(p, i);
      if (info) uniforms[info.name] = gl.getUniformLocation(p, info.name);
    }
    return { program: p, uniforms };
  }

  private createFBO(w: number, h: number, fmt: Format, filtering: number): FBO {
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtering);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtering);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, fmt.i, w, h, 0, fmt.f, gl.HALF_FLOAT, null);
    const fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const self = this;
    return {
      tex,
      fbo,
      w,
      h,
      texelSize: [1 / w, 1 / h],
      attach(unit: number) {
        self.gl.activeTexture(self.gl.TEXTURE0 + unit);
        self.gl.bindTexture(self.gl.TEXTURE_2D, tex);
        return unit;
      },
      dispose() {
        self.gl.deleteTexture(tex);
        self.gl.deleteFramebuffer(fbo);
      },
    };
  }

  private createDoubleFBO(
    w: number,
    h: number,
    fmt: Format,
    filtering: number
  ): DoubleFBO {
    let a = this.createFBO(w, h, fmt, filtering);
    let b = this.createFBO(w, h, fmt, filtering);
    return {
      get read() {
        return a;
      },
      get write() {
        return b;
      },
      w,
      h,
      texelSize: a.texelSize,
      swap() {
        const t = a;
        a = b;
        b = t;
      },
      dispose() {
        a.dispose();
        b.dispose();
      },
    };
  }

  /** Draw the current program into a target FBO (or the canvas if null). */
  private blit(target: FBO | null) {
    const gl = this.gl;
    if (target == null) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    } else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
      gl.viewport(0, 0, target.w, target.h);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /* ----------------------- Field allocation -------------------------- */
  private fieldSizes() {
    const aspect = this.canvas.width / this.canvas.height;
    const sim = CONFIG.SIM_RES;
    const dmax = Math.min(
      CONFIG.DYE_RES,
      Math.max(this.canvas.width, this.canvas.height)
    );
    return aspect >= 1
      ? {
          sw: sim,
          sh: Math.max(2, Math.round(sim / aspect)),
          dw: dmax,
          dh: Math.max(2, Math.round(dmax / aspect)),
        }
      : {
          sw: Math.max(2, Math.round(sim * aspect)),
          sh: sim,
          dw: Math.max(2, Math.round(dmax * aspect)),
          dh: dmax,
        };
  }

  private allocFields(preserve: boolean) {
    const gl = this.gl;
    const { sw, sh, dw, dh } = this.fieldSizes();
    const oldDye = preserve ? this.dye : null;
    const oldVel = preserve ? this.velocity : null;

    const newVel = this.createDoubleFBO(sw, sh, this.FMT.RG, gl.LINEAR);
    const newDye = this.createDoubleFBO(dw, dh, this.FMT.RGBA, gl.LINEAR);

    // Carry existing ink & motion across a resize via a scaled copy.
    if (oldDye && oldVel) {
      const copy = this.programs.copy;
      gl.useProgram(copy.program);
      gl.uniform1f(copy.uniforms.uScale, 1.0);
      gl.uniform1i(copy.uniforms.uTex, oldDye.read.attach(0));
      this.blit(newDye.read);
      gl.uniform1i(copy.uniforms.uTex, oldVel.read.attach(0));
      this.blit(newVel.read);
      oldDye.dispose();
      oldVel.dispose();
      this.pressure.dispose();
      this.divergence.dispose();
      this.curl.dispose();
    }

    this.velocity = newVel;
    this.dye = newDye;
    this.pressure = this.createDoubleFBO(sw, sh, this.FMT.R, gl.NEAREST);
    this.divergence = this.createFBO(sw, sh, this.FMT.R, gl.NEAREST);
    this.curl = this.createFBO(sw, sh, this.FMT.R, gl.NEAREST);
  }

  /* --------------------------- Simulation ---------------------------- */
  private step(dt: number) {
    const gl = this.gl;
    const P = this.programs;
    gl.disable(gl.BLEND);

    /* 1. vorticity confinement */
    if (this.swirlStrength > 0.01) {
      gl.useProgram(P.curl.program);
      gl.uniform2fv(P.curl.uniforms.uTexelSize, this.velocity.texelSize);
      gl.uniform1i(P.curl.uniforms.uVelocity, this.velocity.read.attach(0));
      this.blit(this.curl);

      gl.useProgram(P.vorticity.program);
      gl.uniform2fv(P.vorticity.uniforms.uTexelSize, this.velocity.texelSize);
      gl.uniform1i(P.vorticity.uniforms.uVelocity, this.velocity.read.attach(0));
      gl.uniform1i(P.vorticity.uniforms.uCurl, this.curl.attach(1));
      gl.uniform1f(P.vorticity.uniforms.uCurlStrength, this.swirlStrength);
      gl.uniform1f(P.vorticity.uniforms.uDt, dt);
      this.blit(this.velocity.write);
      this.velocity.swap();
    }

    /* 2. advect velocity by itself */
    gl.useProgram(P.advect.program);
    gl.uniform2fv(P.advect.uniforms.uTexelSize, this.velocity.texelSize);
    gl.uniform1f(P.advect.uniforms.uDt, dt);
    gl.uniform1f(
      P.advect.uniforms.uDissipation,
      Math.exp(-CONFIG.VELOCITY_DECAY * dt)
    );
    gl.uniform1i(P.advect.uniforms.uVelocity, this.velocity.read.attach(0));
    gl.uniform1i(P.advect.uniforms.uSource, this.velocity.read.attach(0));
    this.blit(this.velocity.write);
    this.velocity.swap();

    /* 3. divergence */
    gl.useProgram(P.divergence.program);
    gl.uniform2fv(P.divergence.uniforms.uTexelSize, this.velocity.texelSize);
    gl.uniform1i(P.divergence.uniforms.uVelocity, this.velocity.read.attach(0));
    this.blit(this.divergence);

    /* 4. pressure solve (warm-started Jacobi) */
    gl.useProgram(P.copy.program);
    gl.uniform1f(P.copy.uniforms.uScale, CONFIG.PRESSURE_DECAY);
    gl.uniform1i(P.copy.uniforms.uTex, this.pressure.read.attach(0));
    this.blit(this.pressure.write);
    this.pressure.swap();

    gl.useProgram(P.pressure.program);
    gl.uniform2fv(P.pressure.uniforms.uTexelSize, this.velocity.texelSize);
    gl.uniform1i(P.pressure.uniforms.uDivergence, this.divergence.attach(0));
    for (let i = 0; i < CONFIG.PRESSURE_ITERATIONS; i++) {
      gl.uniform1i(P.pressure.uniforms.uPressure, this.pressure.read.attach(1));
      this.blit(this.pressure.write);
      this.pressure.swap();
    }

    /* 5. subtract pressure gradient */
    gl.useProgram(P.gradientSubtract.program);
    gl.uniform2fv(
      P.gradientSubtract.uniforms.uTexelSize,
      this.velocity.texelSize
    );
    gl.uniform1i(
      P.gradientSubtract.uniforms.uPressure,
      this.pressure.read.attach(0)
    );
    gl.uniform1i(
      P.gradientSubtract.uniforms.uVelocity,
      this.velocity.read.attach(1)
    );
    this.blit(this.velocity.write);
    this.velocity.swap();

    /* 6. advect dye (very slow decay - ink stains and stays) */
    gl.useProgram(P.advect.program);
    gl.uniform2fv(P.advect.uniforms.uTexelSize, this.velocity.texelSize);
    gl.uniform1f(P.advect.uniforms.uDt, dt);
    gl.uniform1f(P.advect.uniforms.uDissipation, Math.exp(-CONFIG.DYE_DECAY * dt));
    gl.uniform1i(P.advect.uniforms.uVelocity, this.velocity.read.attach(0));
    gl.uniform1i(P.advect.uniforms.uSource, this.dye.read.attach(1));
    this.blit(this.dye.write);
    this.dye.swap();

    /* 7. dye diffusion - soft feathered bleed */
    const amt = (this.diffusionAmount / 100) * 0.45;
    if (amt > 0.002) {
      gl.useProgram(P.diffuse.program);
      gl.uniform2fv(P.diffuse.uniforms.uTexelSize, this.dye.texelSize);
      gl.uniform1f(P.diffuse.uniforms.uAmount, amt);
      gl.uniform1i(P.diffuse.uniforms.uDye, this.dye.read.attach(0));
      this.blit(this.dye.write);
      this.dye.swap();
    }
  }

  /* ----------------------------- Splats ------------------------------
     x, y in [0,1] canvas uv (y up). dx, dy in uv units.
     color: ink css colour; strength scales the deposited pigment. */
  private splat(
    x: number,
    y: number,
    dx: number,
    dy: number,
    color: string,
    strength: number
  ) {
    const gl = this.gl;
    const P = this.programs.splat;
    const aspect = this.canvas.width / this.canvas.height;

    // velocity
    gl.useProgram(P.program);
    gl.uniform1f(P.uniforms.uAspect, aspect);
    gl.uniform2f(P.uniforms.uPoint, x, y);
    gl.uniform1f(P.uniforms.uRadius, CONFIG.SPLAT_RADIUS);
    gl.uniform1f(P.uniforms.uClamp, -1.0);
    gl.uniform3f(
      P.uniforms.uColor,
      dx * CONFIG.SPLAT_FORCE,
      dy * CONFIG.SPLAT_FORCE,
      0
    );
    gl.uniform1i(P.uniforms.uTarget, this.velocity.read.attach(0));
    this.blit(this.velocity.write);
    this.velocity.swap();

    // dye: deposit ABSORBANCE = (1 − inkColour) · strength (subtractive)
    const [r, g, b] = hexToRgb(color);
    gl.uniform1f(P.uniforms.uRadius, CONFIG.SPLAT_RADIUS * 0.8);
    gl.uniform1f(P.uniforms.uClamp, CONFIG.DYE_CLAMP);
    gl.uniform3f(
      P.uniforms.uColor,
      (1 - r) * strength,
      (1 - g) * strength,
      (1 - b) * strength
    );
    gl.uniform1i(P.uniforms.uTarget, this.dye.read.attach(0));
    this.blit(this.dye.write);
    this.dye.swap();
  }

  /* ------------------------- Auto-play brush -------------------------
     A wandering invisible brush, slow and deliberate. */
  private autoTick(dt: number) {
    const brush = this.brush;
    if (brush.rest > 0) {
      brush.rest -= dt;
      return;
    }

    // meander: heading drifts smoothly
    brush.angle += (Math.random() - 0.5) * 1.6 * dt * 3;
    const speed = 0.07 * dt; // uv per second - very slow
    const nx = brush.x + Math.cos(brush.angle) * speed;
    const ny = brush.y + Math.sin(brush.angle) * speed;

    // turn away from edges
    if (nx < 0.12 || nx > 0.88 || ny < 0.12 || ny > 0.88) {
      brush.angle =
        Math.atan2(0.5 - brush.y, 0.5 - brush.x) + (Math.random() - 0.5);
      return;
    }

    const dx = nx - brush.x,
      dy = ny - brush.y;
    brush.x = nx;
    brush.y = ny;
    this.splat(
      brush.x,
      brush.y,
      dx * 0.55,
      dy * 0.55,
      PALETTE[brush.colorIdx].css,
      0.05
    );

    // occasionally pause, drop a blot, change colour
    if (Math.random() < dt * 0.18) {
      this.splat(brush.x, brush.y, 0, 0, PALETTE[brush.colorIdx].css, 0.8);
      brush.colorIdx =
        (brush.colorIdx + ((Math.random() * 3) | 0) + 1) % PALETTE.length;
      brush.rest = 1.5 + Math.random() * 3;
    }
  }

  /* ----------------------------- Display ----------------------------- */
  private renderToScreen() {
    const gl = this.gl;
    const P = this.programs.display;
    gl.useProgram(P.program);
    gl.uniform2f(P.uniforms.uResolution, this.canvas.width, this.canvas.height);
    gl.uniform1i(P.uniforms.uDye, this.dye.read.attach(0));
    this.blit(null);
  }

  /* ====================== InkRenderer interface ====================== */
  resize(target: InkRenderTarget): void {
    if (this.disposed) return;
    // <InkCanvas /> has already set canvas.width/height. Reallocate the
    // fields (preserving ink) only when the backing store actually changed.
    if (target.width === this.lastW && target.height === this.lastH) return;
    this.allocFields(true);
    this.lastW = target.width;
    this.lastH = target.height;
  }

  frame(dt: number, _target: InkRenderTarget): void {
    if (this.disposed) return;
    // Clamp dt for solver stability (matches the original's 1/30 cap).
    const d = Math.min(dt, 1 / 30);
    if (this.autoPlay) this.autoTick(d);
    this.step(d);
    this.renderToScreen();
  }

  renderStatic(_target: InkRenderTarget): void {
    if (this.disposed) return;
    // Develop a calm, representative marble once, then just redraw it.
    if (!this.warmedUp) {
      this.warmedUp = true;
      // a few deliberate drops…
      this.splat(0.42, 0.46, 0.01, 0.0, PALETTE[1].css, 0.85);
      this.splat(0.6, 0.55, -0.008, 0.004, PALETTE[0].css, 0.6);
      this.splat(0.5, 0.5, 0.0, -0.006, PALETTE[2].css, 0.5);
      this.splat(0.34, 0.62, 0.006, 0.0, PALETTE[3].css, 0.45);
      // …let them spread for a while (fixed dt for determinism)
      for (let i = 0; i < 90; i++) this.step(1 / 30);
    }
    this.renderToScreen();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    const gl = this.gl;
    this.velocity?.dispose();
    this.dye?.dispose();
    this.pressure?.dispose();
    this.divergence?.dispose();
    this.curl?.dispose();
    for (const k of Object.keys(this.programs)) {
      gl.deleteProgram(this.programs[k].program);
    }
    gl.deleteBuffer(this.quad);
  }
}

/** Factory conforming to InkRendererFactory - the default for <InkCanvas />. */
export const createSuminagashiRenderer: InkRendererFactory = (target, options) =>
  new SuminagashiRenderer(target, options.autoPlay);
