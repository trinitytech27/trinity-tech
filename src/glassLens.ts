/**
 * A real glass lens for the Tools scene, drawn with one WebGL2 pass.
 *
 * The lens is a rounded box (a circle when its corner radius equals its half
 * size) that refracts what is behind it: the night photo and the app tiles.
 * Near the rim the glass bends light hard, so the tiles stretch along the
 * edge and split into colour; deeper in it is clear. It can twirl what it
 * holds and frost it over (blurred mip levels) as it becomes the Trinity tile.
 *
 * While it is on screen the lens draws the app tiles everywhere (inside it
 * refracted, outside it plain), so the DOM tiles are hidden and nothing is
 * ever drawn twice. Only the box around the lens and the tiles is drawn.
 */

export type LensTile = { x: number; y: number; half: number; rot: number; alpha: number };

export type LensState = {
  cx: number;
  cy: number;
  hx: number;
  hy: number;
  rad: number;
  /** refraction strength, 0..1.4 */
  power: number;
  /** radians of twirl at the centre */
  twirl: number;
  /** 0 clear .. 1 fully frosted */
  frost: number;
  /** overall opacity */
  alpha: number;
  /** drives the rim's colour drift */
  phase: number;
  /** 0..1: tiles left outside the glass fade away as it closes */
  clip: number;
  /** how much the glass magnifies at its centre (1 = none) */
  zoom: number;
  /** 0..1: the warm light that blooms behind the finished tile */
  glow: number;
};

export type Lens = {
  setBackground(img: HTMLImageElement, posY: number): void;
  setAtlas(canvas: HTMLCanvasElement, cols: number): void;
  resize(w: number, h: number): void;
  render(s: LensState, tiles: LensTile[]): void;
  clear(): void;
  ready(): boolean;
  destroy(): void;
};

export const MAX_TILES = 10;

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;      // css px
uniform float uDpr;
uniform vec2 uC;
uniform vec2 uHalf;
uniform float uRad;
uniform float uPow;
uniform float uTwirl;
uniform float uFrost;
uniform float uAlpha;
uniform float uPhase;
uniform float uClip;
uniform float uZoom;
uniform float uGlow;
uniform sampler2D uBg;
uniform vec4 uBgFit;    // offset x, offset y, drawn width, drawn height
uniform sampler2D uAtlas;
uniform float uCols;
uniform vec4 uTile[${MAX_TILES}];   // centre x, centre y, half size, rotation
uniform float uTileA[${MAX_TILES}];
out vec4 o;

float sdBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

vec3 photo(vec2 p, float lod) {
  vec2 uv = (p - uBgFit.xy) / uBgFit.zw;
  vec3 c = textureLod(uBg, clamp(uv, 0.001, 0.999), lod).rgb;
  // the scene's shade: darker sky at the top, a little at the foot
  float y = p.y / uRes.y;
  float top = 0.35 * (1.0 - smoothstep(0.0, 0.3, y));
  float foot = 0.25 * smoothstep(0.7, 1.0, y);
  return mix(c, vec3(0.024, 0.016, 0.086), top + foot);
}

vec3 scene(vec2 p, float lod) {
  vec3 col = photo(p, lod);
  for (int i = 0; i < ${MAX_TILES}; i++) {
    float a = uTileA[i];
    if (a < 0.004) continue;
    vec4 t = uTile[i];
    vec2 d = p - t.xy;
    if (abs(d.x) > t.z * 1.7 || abs(d.y) > t.z * 1.9) continue;
    float cs = cos(-t.w), sn = sin(-t.w);
    vec2 l = vec2(cs * d.x - sn * d.y, sn * d.x + cs * d.y) / t.z;
    // soft contact shadow under the tile
    float sh = sdBox(l - vec2(0.0, 0.22), vec2(0.95), 0.44);
    col *= 1.0 - 0.42 * a * (1.0 - smoothstep(-0.25, 0.45, sh));
    float s = sdBox(l, vec2(1.0), 0.46);
    float m = (1.0 - smoothstep(-0.03, 0.03, s)) * a;
    if (m > 0.0) {
      float fi = float(i);
      vec2 cell = vec2(mod(fi, uCols), floor(fi / uCols));
      vec2 uv = (cell + 0.5 + l * 0.46) / uCols;
      vec4 tc = textureLod(uAtlas, uv, lod);
      col = mix(col, tc.rgb, m * tc.a);
    }
  }
  return col;
}

// the tiles as they sit on the page, over nothing (premultiplied)
vec4 tilesLayer(vec2 p) {
  vec4 acc = vec4(0.0);
  for (int i = 0; i < ${MAX_TILES}; i++) {
    float a = uTileA[i];
    if (a < 0.004) continue;
    vec4 t = uTile[i];
    vec2 d = p - t.xy;
    if (abs(d.x) > t.z * 1.7 || abs(d.y) > t.z * 1.9) continue;
    float cs = cos(-t.w), sn = sin(-t.w);
    vec2 l = vec2(cs * d.x - sn * d.y, sn * d.x + cs * d.y) / t.z;
    float sh = sdBox(l - vec2(0.0, 0.22), vec2(0.95), 0.44);
    float sa = 0.42 * a * (1.0 - smoothstep(-0.25, 0.45, sh));
    acc = vec4(0.0, 0.0, 0.0, sa) + acc * (1.0 - sa);
    float s = sdBox(l, vec2(1.0), 0.46);
    float aa = 0.03 + 1.0 / (t.z * uDpr);
    float m = (1.0 - smoothstep(-aa, aa, s)) * a;
    if (m > 0.0) {
      float fi = float(i);
      vec2 cell = vec2(mod(fi, uCols), floor(fi / uCols));
      vec4 tc = textureLod(uAtlas, (cell + 0.5 + l * 0.46) / uCols, 0.0);
      float ta = m * tc.a;
      acc = vec4(tc.rgb * ta, ta) + acc * (1.0 - ta);
    }
  }
  return acc;
}

// swirl an offset from the centre: strongest in the middle, none past the rim
vec2 twirl(vec2 r, float m) {
  float f = 1.0 - smoothstep(0.0, m * 1.15, length(r));
  float ang = uTwirl * f * f;
  float cs = cos(ang), sn = sin(ang);
  return vec2(cs * r.x - sn * r.y, sn * r.x + cs * r.y);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
  vec2 r = p - uC;
  float d = sdBox(r, uHalf, uRad);
  float m = min(uHalf.x, uHalf.y);

  // rim colour drifts round the lens: pink, lilac, cream
  float ang = atan(r.y, r.x) + uPhase;
  vec3 rimCol = mix(vec3(0.05, 0.43, 1.0), vec3(0.26, 0.82, 1.0), 0.5 + 0.5 * sin(ang * 2.0));
  rimCol = mix(rimCol, vec3(0.64, 0.90, 1.0), pow(0.5 + 0.5 * sin(ang * 3.0 + 1.3), 6.0));

  // A completely covered pixel cannot show the un-refracted icons.
  // Avoid the extra ten-tile compositing pass in the fully gathered glass.
  bool covered = d < -1.2 && uAlpha >= 0.9999 && (uZoom > 1.004 || uFrost > 0.004);
  bool outsideClipped = d > 0.0 && uClip >= 0.9999;
  vec4 plain = covered || outsideClipped ? vec4(0.0) : tilesLayer(p);
  if (d > 0.0) {
    plain *= 1.0 - uClip;
    // outside: the tiles as they are, with the lens's glow behind them
    float g = min(1.0, exp(-d / 3.0) * 0.74 + exp(-d / 16.0) * 0.26) * uAlpha;
    vec3 c = rimCol * g;
    // a warm bloom behind the tile, brightest over its top edge, as if lit
    // from behind; it is soft enough to cost one exp per pixel
    if (uGlow > 0.002) {
      float up = 0.6 + 0.4 * smoothstep(-0.3, 1.0, -r.y / max(length(r), 1.0));
      float w = (exp(-d / 9.0) * 0.5 + exp(-d / 38.0) * 0.38) * uGlow * uAlpha * up;
      c += vec3(0.08, 0.51, 1.0) * w;
      g = max(g, w);
    }
    o = plain + vec4(min(c, vec3(g)), min(g, 1.0)) * (1.0 - plain.a);
    return;
  }

  // the surface normal from the shape's gradient
  vec2 e = vec2(1.0, 0.0);
  vec2 n = vec2(sdBox(r + e.xy, uHalf, uRad) - sdBox(r - e.xy, uHalf, uRad),
                sdBox(r + e.yx, uHalf, uRad) - sdBox(r - e.yx, uHalf, uRad));
  n = n / max(length(n), 1e-4);

  float thick = m * 0.56;
  float depth = clamp(-d / thick, 0.0, 1.0);
  float bend = pow(1.0 - depth, 2.4);

  float clear = bend * uPow + abs(uTwirl) + uFrost + (uZoom - 1.0);
  float edgeAA = uAlpha;
  // perfectly clear glass: the page shows through, so just the tiles
  if (clear < 0.004 && d < -6.0) { o = plain; return; }

  // a magnifier: the middle shows what is near the centre, larger; near the
  // rim the glass bends hard and shows a squeezed view from further out
  float shift = bend * uPow * m * mix(0.22, 0.39, smoothstep(0.46, 1.0, uRad / max(m, 1.0)));
  float ca = bend * uPow * m * 0.006 + uFrost * 0.5 + (uZoom - 1.0) * 0.4;
  vec2 q = uC + twirl(r, m) / uZoom + n * shift;
  float lod = uFrost * 5.8 + bend * uPow * 0.6;
  vec3 col;
  if (ca < 0.15 || uFrost > 0.82) col = scene(q, lod);
  else {
    col.r = scene(q + n * ca, lod).r;
    col.g = scene(q, lod).g;
    col.b = scene(q - n * ca, lod).b;
  }

  // frosting: milky and warm, like the finished tile's glass
  col = mix(col, vec3(0.94, 0.97, 1.0), uFrost * 0.10 + uFrost * uFrost * 0.45);

  // inner rim light and a soft highlight on the upper left
  col += rimCol * pow(1.0 - depth, 7.0) * 0.55;
  float spec = pow(max(dot(n, normalize(vec2(-0.55, -0.83))), 0.0), 10.0) * pow(1.0 - depth, 3.0);
  col += vec3(1.0) * spec * 0.55;
  // the bright rim line itself
  float line = 1.0 - smoothstep(0.0, 2.8, abs(d + 1.8));
  col = mix(col, mix(rimCol, vec3(1.0), 0.55), line * 0.95);

  // fades between the plain page and the glass as the lens comes and goes
  // a lens that hardly bends yet is let through to the page, so it grows in
  // from nothing instead of switching on
  // Match the colour and opacity on both sides of the contour so the
  // glow remains continuous at fractional pixel positions.
  col = mix(rimCol, col, smoothstep(0.0, 1.8 / uDpr, -d));
  o = mix(plain, vec4(col, 1.0), edgeAA);
}`;

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error("lens shader: " + log);
  }
  return s;
}

export function createLens(canvas: HTMLCanvasElement, maxDpr: number): Lens | null {
  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
    });
  } catch {
    gl = null;
  }
  if (!gl) return null;
  const g = gl;

  let prog: WebGLProgram;
  try {
    prog = g.createProgram()!;
    g.attachShader(prog, compile(g, g.VERTEX_SHADER, VERT));
    g.attachShader(prog, compile(g, g.FRAGMENT_SHADER, FRAG));
    g.linkProgram(prog);
    if (!g.getProgramParameter(prog, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(prog) || "link");
  } catch (err) {
    if (import.meta.env.DEV) console.warn(err);
    return null;
  }
  g.useProgram(prog);

  const buf = g.createBuffer();
  g.bindBuffer(g.ARRAY_BUFFER, buf);
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  const aPos = g.getAttribLocation(prog, "aPos");
  g.enableVertexAttribArray(aPos);
  g.vertexAttribPointer(aPos, 2, g.FLOAT, false, 0, 0);

  const U = (n: string) => g.getUniformLocation(prog, n);
  const u = {
    res: U("uRes"),
    dpr: U("uDpr"),
    c: U("uC"),
    half: U("uHalf"),
    rad: U("uRad"),
    pow: U("uPow"),
    twirl: U("uTwirl"),
    frost: U("uFrost"),
    alpha: U("uAlpha"),
    phase: U("uPhase"),
    clip: U("uClip"),
    zoom: U("uZoom"),
    glow: U("uGlow"),
    bg: U("uBg"),
    bgFit: U("uBgFit"),
    atlas: U("uAtlas"),
    cols: U("uCols"),
    tile: U("uTile"),
    tileA: U("uTileA"),
  };
  g.uniform1i(u.bg, 0);
  g.uniform1i(u.atlas, 1);
  g.enable(g.BLEND);
  g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);

  const makeTex = (unit: number, src: TexImageSource) => {
    const t = g.createTexture();
    g.activeTexture(g.TEXTURE0 + unit);
    g.bindTexture(g.TEXTURE_2D, t);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src);
    g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    return t;
  };

  let bgTex: WebGLTexture | null = null;
  let atlasTex: WebGLTexture | null = null;
  let bgImg: HTMLImageElement | null = null;
  let bgPosY = 0.5;
  let W = 1;
  let H = 1;
  let dpr = 1;
  let lost = false;
  const tileData = new Float32Array(MAX_TILES * 4);
  const tileAlpha = new Float32Array(MAX_TILES);

  const fitBg = () => {
    if (!bgImg) return;
    const iw = bgImg.naturalWidth || 1;
    const ih = bgImg.naturalHeight || 1;
    const sc = Math.max(W / iw, H / ih);
    const dw = iw * sc;
    const dh = ih * sc;
    g.uniform4f(u.bgFit, (W - dw) * 0.5, (H - dh) * bgPosY, dw, dh);
  };

  const onLost = (e: Event) => {
    e.preventDefault();
    lost = true;
  };
  canvas.addEventListener("webglcontextlost", onLost);

  return {
    setBackground(img, posY) {
      bgImg = img;
      bgPosY = posY;
      if (bgTex) g.deleteTexture(bgTex);
      bgTex = makeTex(0, img);
      fitBg();
    },
    setAtlas(c, cols) {
      atlasTex = makeTex(1, c);
      g.uniform1f(u.cols, cols);
    },
    resize(w, h) {
      W = Math.max(1, w);
      H = Math.max(1, h);
      // a pixel budget: big screens draw the glass a little softer rather than slower
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr, Math.sqrt(1.15e6 / (W * H)));
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = W + "px";
      canvas.style.height = H + "px";
      g.viewport(0, 0, canvas.width, canvas.height);
      g.uniform2f(u.res, W, H);
      g.uniform1f(u.dpr, dpr);
      fitBg();
    },
    ready: () => !lost && !!bgTex && !!atlasTex,
    clear() {
      if (lost) return;
      g.disable(g.SCISSOR_TEST);
      g.clearColor(0, 0, 0, 0);
      g.clear(g.COLOR_BUFFER_BIT);
    },
    render(s, tiles) {
      if (lost || !bgTex || !atlasTex) return;
      g.disable(g.SCISSOR_TEST);
      g.clearColor(0, 0, 0, 0);
      g.clear(g.COLOR_BUFFER_BIT);

      // draw only the box that holds the lens (and its glow) and the tiles
      let bx0 = Infinity;
      let by0 = Infinity;
      let bx1 = -Infinity;
      let by1 = -Infinity;
      if (s.alpha > 0.002) {
        const pad = s.glow > 0.002 ? 140 : 70;
        bx0 = s.cx - s.hx - pad;
        bx1 = s.cx + s.hx + pad;
        by0 = s.cy - s.hy - pad;
        by1 = s.cy + s.hy + pad;
      }
      for (let i = 0; i < MAX_TILES; i++) {
        const t = tiles[i];
        if (!t || t.alpha < 0.004) continue;
        const r = t.half * 1.9;
        bx0 = Math.min(bx0, t.x - r);
        bx1 = Math.max(bx1, t.x + r);
        by0 = Math.min(by0, t.y - r);
        by1 = Math.max(by1, t.y + r);
      }
      const x0 = Math.max(0, bx0);
      const x1 = Math.min(W, bx1);
      const y0 = Math.max(0, by0);
      const y1 = Math.min(H, by1);
      if (x1 <= x0 || y1 <= y0) return;
      g.enable(g.SCISSOR_TEST);
      g.scissor(
        Math.floor(x0 * dpr),
        Math.floor((H - y1) * dpr),
        Math.ceil((x1 - x0) * dpr),
        Math.ceil((y1 - y0) * dpr),
      );

      for (let i = 0; i < MAX_TILES; i++) {
        const t = tiles[i];
        tileData[i * 4] = t ? t.x : 0;
        tileData[i * 4 + 1] = t ? t.y : 0;
        tileData[i * 4 + 2] = t ? t.half : 1;
        tileData[i * 4 + 3] = t ? t.rot : 0;
        tileAlpha[i] = t ? t.alpha : 0;
      }
      g.uniform4fv(u.tile, tileData);
      g.uniform1fv(u.tileA, tileAlpha);
      g.uniform2f(u.c, s.cx, s.cy);
      g.uniform2f(u.half, s.hx, s.hy);
      g.uniform1f(u.rad, Math.min(s.rad, s.hx, s.hy));
      g.uniform1f(u.pow, s.power);
      g.uniform1f(u.twirl, s.twirl);
      g.uniform1f(u.frost, s.frost);
      g.uniform1f(u.alpha, s.alpha);
      g.uniform1f(u.phase, s.phase);
      g.uniform1f(u.clip, s.clip);
      g.uniform1f(u.zoom, s.zoom);
      g.uniform1f(u.glow, s.glow);
      g.drawArrays(g.TRIANGLES, 0, 3);
    },
    destroy() {
      canvas.removeEventListener("webglcontextlost", onLost);
      g.deleteTexture(bgTex);
      g.deleteTexture(atlasTex);
      g.deleteBuffer(buf);
      g.deleteProgram(prog);
      bgTex = atlasTex = null;
    },
  };
}

/** Paint the app tiles (as they look in the DOM) into one square atlas. */
export async function buildAtlas(apps: HTMLElement[], cell = 256): Promise<{ canvas: HTMLCanvasElement; cols: number }> {
  const cols = Math.ceil(Math.sqrt(apps.length));
  const size = cols * cell;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  const pad = cell * 0.04;
  const draw = cell - pad * 2;

  await Promise.all(
    apps.map(async (app, i) => {
      const x = (i % cols) * cell + pad;
      const y = Math.floor(i / cols) * cell + pad;
      const cs = getComputedStyle(app);
      // the tile's own gradient (or plain colour)
      const stops = cs.backgroundImage.match(/rgba?\([^)]*\)/g) || [];
      const angM = cs.backgroundImage.match(/(-?[\d.]+)deg/);
      const deg = angM ? parseFloat(angM[1]) : 180;
      const rad = ((deg - 90) * Math.PI) / 180;
      const cx = x + draw / 2;
      const cy = y + draw / 2;
      const dx = (Math.cos(rad) * draw) / 2;
      const dy = (Math.sin(rad) * draw) / 2;
      if (stops.length >= 2) {
        const grad = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
        stops.forEach((s, k) => grad.addColorStop(k / (stops.length - 1), s));
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = cs.backgroundColor && cs.backgroundColor !== "rgba(0, 0, 0, 0)" ? cs.backgroundColor : "#fff";
      }
      ctx.fillRect(x, y, draw, draw);

      const svg = app.querySelector("svg");
      if (svg) {
        const clone = svg.cloneNode(true) as SVGSVGElement;
        clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        clone.setAttribute("width", String(Math.round(draw)));
        clone.setAttribute("height", String(Math.round(draw)));
        const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(clone));
        const img = new Image();
        img.decoding = "async";
        img.src = url;
        try {
          await img.decode();
          ctx.drawImage(img, x, y, draw, draw);
        } catch {
          /* leave the plain tile */
        }
      }
      // the top sheen the DOM tiles have
      const sheen = ctx.createLinearGradient(0, y, 0, y + draw * 0.46);
      sheen.addColorStop(0, "rgba(255,255,255,0.28)");
      sheen.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = sheen;
      ctx.fillRect(x, y, draw, draw * 0.46);
    }),
  );
  return { canvas: c, cols };
}
