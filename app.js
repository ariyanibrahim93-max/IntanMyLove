(() => {
  "use strict";

  const DEFAULT_ENDING = "until it became you";
  const PHOTO_W = 960;
  const PHOTO_H = 1200;
  const PHOTO_RATIO = 0.8; // 4:5

  const PHRASES = [
    ["English", "I love you"],
    ["Hindi", "मुझे तुमसे प्यार है"],
    ["Bengali", "আমি তোমাকে ভালোবাসি"],
    ["Tamil", "நான் உன்னை காதலிக்கிறேன்"],
    ["Telugu", "నేను నిన్ను ప్రేమిస్తున్నాను"],
    ["Marathi", "माझं तुझ्यावर प्रेम आहे"],
    ["Gujarati", "હું તને પ્રેમ કરું છું"],
    ["Kannada", "ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ"],
    ["Malayalam", "ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു"],
    ["Punjabi", "ਮੈਨੂੰ ਤੇਰੇ ਨਾਲ ਪਿਆਰ ਹੈ"],
    ["Odia", "ମୁଁ ତୁମକୁ ଭଲପାଏ"],
    ["Urdu", "مجھے تم سے محبت ہے"],
    ["Assamese", "মই তোমাক ভাল পাওঁ"],
    ["Nepali", "म तिमीलाई माया गर्छु"],
    ["Sinhala", "මම ඔයාට ආදරෙයි"],
    ["Spanish", "Te amo"],
    ["French", "Je t’aime"],
    ["Italian", "Ti amo"],
    ["Portuguese", "Eu te amo"],
    ["German", "Ich liebe dich"],
    ["Dutch", "Ik hou van jou"],
    ["Swedish", "Jag älskar dig"],
    ["Danish", "Jeg elsker dig"],
    ["Norwegian", "Jeg elsker deg"],
    ["Finnish", "Rakastan sinua"],
    ["Icelandic", "Ég elska þig"],
    ["Polish", "Kocham cię"],
    ["Czech", "Miluji tě"],
    ["Slovak", "Ľúbim ťa"],
    ["Hungarian", "Szeretlek"],
    ["Romanian", "Te iubesc"],
    ["Turkish", "Seni seviyorum"],
    ["Greek", "Σ’ αγαπώ"],
    ["Russian", "Я тебя люблю"],
    ["Ukrainian", "Я тебе кохаю"],
    ["Croatian", "Volim te"],
    ["Estonian", "Ma armastan sind"],
    ["Latvian", "Es tevi mīlu"],
    ["Lithuanian", "Aš tave myliu"],
    ["Albanian", "Të dua"],
    ["Irish", "Is breá liom thú"],
    ["Welsh", "Rwy’n dy garu di"],
    ["Catalan", "T’estimo"],
    ["Basque", "Maite zaitut"],
    ["Arabic", "أحبك"],
    ["Persian", "دوستت دارم"],
    ["Kurdish", "Ez ji te hez dikim"],
    ["Georgian", "მიყვარხარ"],
    ["Armenian", "Ես քեզ սիրում եմ"],
    ["Japanese", "愛してる"],
    ["Korean", "사랑해"],
    ["Chinese", "我爱你"],
    ["Thai", "ฉันรักเธอ"],
    ["Indonesian", "Aku cinta kamu"],
    ["Filipino", "Mahal kita"],
    ["Swahili", "Nakupenda"],
    ["Zulu", "Ngiyakuthanda"],
    ["Afrikaans", "Ek is lief vir jou"],
    ["Hawaiian", "Aloha au iā ʻoe"],
    ["Esperanto", "Mi amas vin"],
  ];

  const MOSAIC_FONT = 'Georgia, "Noto Serif", "Times New Roman", serif';
  const TYPING_MARKS = [0.9, 1.2, 1.5, 1.74, 1.96, 2.2, 2.42, 3.05, 3.3, 3.54];

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const smootherstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * t * (t * (6 * t - 15) + 10);
  };
  const lerp = (a, b, t) => a + (b - a) * t;

  function springStep(x, v, target, omega, dt) {
    const exp = Math.exp(-omega * dt);
    const dx = x - target;
    const temp = (v + omega * dx) * dt;
    return [target + (dx + temp) * exp, (v - omega * temp) * exp];
  }

  let cachedAtlas = null;

  function extractAlpha(canvas) {
    const data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    const alpha = new Uint8Array(canvas.width * canvas.height);
    for (let i = 0; i < alpha.length; i++) {
      alpha[i] = data[i * 4 + 3];
    }
    return alpha;
  }

  function hasGlyph(ctx, text) {
    const sample = (ch) => {
      ctx.clearRect(0, 0, 60, 60);
      ctx.fillText(ch, 8, 42);
      return ctx.getImageData(0, 0, 60, 60).data;
    };
    const ch = [...text].find((c) => c.trim() && c.charCodeAt(0) > 591);
    if (!ch) return true;
    const a = sample(ch);
    const tofu = sample("\uFFFD");
    let total = 0;
    let diff = 0;
    for (let i = 3; i < a.length; i += 4) {
      total += a[i];
      diff += Math.abs(a[i] - tofu[i]);
    }
    return total > 0 && diff > 0.12 * total;
  }

  function buildAtlas() {
    if (cachedAtlas) return cachedAtlas;

    const testCanvas = document.createElement("canvas");
    testCanvas.width = testCanvas.height = 60;
    const testCtx = testCanvas.getContext("2d", { willReadFrequently: true });
    testCtx.font = `700 32px ${MOSAIC_FONT}`;
    const valid = PHRASES.filter(([, text]) => hasGlyph(testCtx, text));

    const sharpCanvas = document.createElement("canvas");
    sharpCanvas.width = 2048;
    sharpCanvas.height = 4096;
    const sCtx = sharpCanvas.getContext("2d", { willReadFrequently: true });
    sCtx.font = `700 74px ${MOSAIC_FONT}`;
    sCtx.textBaseline = "alphabetic";
    sCtx.fillStyle = "#fff";

    const glowCanvas = document.createElement("canvas");
    glowCanvas.width = 512;
    glowCanvas.height = 1024;
    const gCtx = glowCanvas.getContext("2d", { willReadFrequently: true });
    gCtx.font = `700 18.5px ${MOSAIC_FONT}`;
    gCtx.shadowColor = "#fff";
    gCtx.shadowOffsetX = 4000;

    const words = [];
    let x = 0;
    let y = 0;

    for (const [lang, text] of valid) {
      const measured = sCtx.measureText(text).width;
      const scale = Math.min(1, 944 / measured);
      const cellW = Math.ceil(measured * scale + 80);

      if (x + cellW > 2048) {
        x = 0;
        y += 128;
      }
      if (y + 128 > 4096) break;

      const baseline = y + 83.2;
      sCtx.save();
      sCtx.translate(x + 40, baseline);
      sCtx.scale(scale, scale);
      sCtx.fillText(text, 0, 0);
      sCtx.restore();

      for (const blur of [5, 14]) {
        gCtx.save();
        gCtx.shadowBlur = blur;
        gCtx.translate((x + 40) / 4 - 4000, baseline / 4);
        gCtx.scale(scale, scale);
        gCtx.fillText(text, 0, 0);
        gCtx.restore();
      }

      words.push({
        lang,
        text,
        u: [x / 2048, y / 4096, (x + cellW) / 2048, (y + 128) / 4096],
        w: cellW,
      });
      x += cellW;
    }

    const totalBaseW = 80 + sCtx.measureText("I love you").width;
    const edges = [...Array(11).keys()].map(
      (i) => (40 + sCtx.measureText("I love you".slice(0, i)).width) / totalBaseW
    );

    cachedAtlas = {
      sharp: extractAlpha(sharpCanvas),
      glow: extractAlpha(glowCanvas),
      w: 2048,
      h: 4096,
      gw: glowCanvas.width,
      gh: glowCanvas.height,
      edges,
      words,
    };
    return cachedAtlas;
  }

  function processPhoto(canvas) {
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const w = canvas.width;
    const h = canvas.height;
    const pixels = ctx.getImageData(0, 0, w, h).data;
    const count = w * h;
    const hist = new Uint32Array(256);
    const luma = new Float32Array(count);

    for (let i = 0, p = 0; i < count; i++, p += 4) {
      const lum = 0.299 * pixels[p] + 0.587 * pixels[p + 1] + 0.114 * pixels[p + 2];
      luma[i] = lum;
      hist[lum | 0]++;
    }

    let lo = 0;
    let hi = 255;
    for (let acc = 0; lo < 254 && (acc += hist[lo]) < 0.015 * count; ) lo++;
    for (let acc = 0; hi > 1 && (acc += hist[hi]) < 0.01 * count; ) hi--;
    if (hi - lo < 50) {
      lo = Math.max(0, lo - 25);
      hi = Math.min(255, lo + 100);
    }

    let avg = 0;
    for (let i = 0; i < 256; i++) {
      avg += hist[i] * clamp((i - lo) / (hi - lo), 0, 1);
    }
    avg = clamp(avg / count, 0.04, 0.96);
    const gamma = clamp(Math.log(0.4) / Math.log(avg), 0.6, 2.1);

    for (let i = 0, p = 0; i < count; i++, p += 4) {
      const nx = (i % w) / w - 0.5;
      const py = (i / w) | 0;
      const ny = py / h - 0.47;
      let val = Math.pow(clamp((luma[i] - lo) / (hi - lo), 0, 1), gamma);
      val = lerp(val, val * val * (3 - 2 * val), 0.25);
      const dist = Math.hypot(1.12 * nx, ny);
      const edge = Math.min(0.5 - Math.abs(nx), 0.5 - Math.abs(py / h - 0.5));
      val *= (1 - 0.55 * smoothstep(0.4, 0.74, dist)) * smoothstep(0, 0.075, edge);
      pixels[p + 3] = 255 * val;
    }

    const candidates = [];
    const step = Math.round(w / 40);
    for (let y = 4 * step; y < h - 4 * step; y += step) {
      for (let x = 4 * step; x < w - 4 * step; x += step) {
        let sum = 0;
        let sq = 0;
        for (let k = 0; k < 25; k++) {
          const ox = (k % 5 - 2) * step;
          const oy = ((k / 5) | 0) - 2;
          const a = pixels[((y + ox) * w + x + oy * step) * 4 + 3] / 255;
          sum += a;
          sq += a * a;
        }
        const mean = sum / 25;
        const dx = x / w - 0.5;
        const dy = y / h - 0.42;
        const score =
          Math.sqrt(Math.max(0, sq / 25 - mean * mean)) *
          (0.35 + mean) *
          Math.exp(-(dx * dx * 7 + dy * dy * 9));
        candidates.push({ x: PHOTO_RATIO * dx, y: 0.5 - y / h, s: score });
      }
    }

    candidates.sort((a, b) => b.s - a.s);
    const spots = [];
    for (const c of candidates) {
      if (spots.length < 3 && spots.every(([sx, sy]) => Math.hypot(sx - c.x, sy - c.y) > 0.2)) {
        spots.push([c.x, c.y]);
      }
    }
    while (spots.length < 3) {
      spots.push([(spots.length - 1) * 0.16, 0.05]);
    }
    spots.sort((a, b) => b[1] - a[1]);

    return { pixels, spots };
  }

  function sampleTimeline(t, spots, start) {
    const pull = smootherstep(4.1, 15, t);
    let typed = 0;
    for (const mark of TYPING_MARKS) {
      typed += smoothstep(mark, mark + 0.16, t);
    }

    const tour = smootherstep(18, 21.4, t) * (1 - smootherstep(27.6, 31, t));
    const idxFloat = clamp((t - 19.6) / 4.1, 0, 2);
    const idx = Math.min(1, Math.floor(idxFloat));
    const frac = smootherstep(0, 1, idxFloat - idx);
    const p0 = spots[idx];
    const p1 = spots[idx + 1];

    const spotX = lerp(p0[0], p1[0], frac) + 0.01 * Math.sin(0.9 * t);
    const spotY = lerp(p0[1], p1[1], frac) + 0.008 * Math.cos(0.75 * t);
    const tourZoom = Math.exp(Math.log(2.7) * tour);
    const panWeight = (1 - 1 / tourZoom) * 1.1;

    return {
      zoom:
        Math.exp(Math.log(start.zoom * (1 + 0.03 * Math.max(0, 1 - t / 4))) * (1 - pull)) *
        tourZoom,
      x: spotX * panWeight,
      y: lerp(start.y, 0, pull) + spotY * panWeight,
      photo: smoothstep(9.6, 15.2, t),
      reveal: smoothstep(4.3, 9.5, t),
      spotX,
      spotY,
      spot: smoothstep(0.15, 0.9, tour),
      typed,
      caret:
        t < 4.6
          ? (t < 0.8 || t > 3.7 ? Number(Math.sin(7.4 * t) > -0.2) : 1) *
            (1 - smoothstep(4.2, 4.6, t))
          : 0,
      line1: smoothstep(6.6, 7.8, t) * (1 - smoothstep(10.4, 11.6, t)),
      line2: Math.max(
        smoothstep(14.6, 15.8, t) * (1 - smoothstep(18, 19.2, t)),
        smoothstep(30, 31.4, t)
      ),
    };
  }

  const VERTEX_SHADER = `#version 300 es
precision highp float;
layout(location=0) in vec2 corner;
layout(location=1) in vec4 place; // centre, size
layout(location=2) in vec4 uvs;
layout(location=3) in vec4 rnd;   // three random numbers; for the first word, where its "you" begins
uniform vec2 uCam; uniform float uZoom; uniform vec2 uView; // half the world the screen shows, at zoom 1
uniform float uReveal, uPhoto, uTime, uSpot, uSpotR, uSway; uniform vec2 uSpotAt;
out vec2 vUv; out vec2 vHome; out vec2 vIn; out float vNear; out float vShow; out float vTurn; flat out vec3 vRnd; flat out float vFirst;
void main(){
  vec2 d = (place.xy - uSpotAt) / vec2(uSpotR * 1.25, uSpotR);
  float near = uSpot * exp(-dot(d, d) * 1.4);
  vec2 at = place.xy + corner * place.zw * (1.0 + near * 0.75);
  if (rnd.w <= 0.0) at += uSway * (vec2(sin(uTime * 0.75 + place.y * 11.0 + place.x * 3.0) * 0.0036, sin(uTime * 0.95 + place.x * 8.0 - place.y * 5.0) * 0.0028)
    + place.w * 0.08 * vec2(1.2 * sin(uTime * (0.7 + rnd.x * 0.6) + rnd.x * 6.28), cos(uTime * (0.8 + rnd.y * 0.6) + rnd.y * 6.28))); // the words sway, like cloth
  at += near * place.w * 0.5 * vec2(sin(uTime * 0.9 + rnd.x * 6.28), cos(uTime * 1.1 + rnd.y * 6.28)); // they float
  gl_Position = vec4((at - uCam) * uZoom / uView, 0.0, 1.0);
  vUv = mix(uvs.xy, uvs.zw, vec2(corner.x + 0.5, 0.5 - corner.y));
  vHome = place.xy + corner * place.zw;
  vIn = vec2(corner.x + 0.5, corner.y);
  vNear = near; vRnd = rnd.xyz; vFirst = rnd.w;
  // the words come out of the dark one by one, nearest the first; later each turns into its piece of the photo in its own time
  float far = min(1.0, length(place.xy * vec2(1.0, 1.4)) * 9.0);
  vShow = rnd.w > 0.0 ? 1.0 : smoothstep(0.0, 1.0, uReveal * 2.4 - far * 0.55 - rnd.z * 0.85);
  vTurn = smoothstep(0.0, 1.0, uPhoto * 2.0 - rnd.z * 0.55 - min(0.45, length(place.xy) * 0.7));
  if (vShow <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;

  const FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec2 vUv; in vec2 vHome; in vec2 vIn; in float vNear; in float vShow; in float vTurn; flat in vec3 vRnd; flat in float vFirst;
uniform sampler2D uSharp, uGlow, uPhotoTex;
uniform float uTime, uColour, uGain, uSoft, uEdge, uCaret;
out vec4 o;
void main(){
  float ink = texture(uSharp, vUv, uSoft).r;
  // the glow fades out before the edge of the word's own box, so no box ever shows
  float halo = texture(uGlow, vUv).r * smoothstep(0.5, 0.3, abs(vIn.y)) * smoothstep(0.0, 0.07, vIn.x) * smoothstep(1.0, 0.93, vIn.x);
  vec4 ph = texture(uPhotoTex, vec2(vHome.x / 0.80 + 0.5, 0.5 - vHome.y));
  float l = ph.a;
  vec3 neon = mix(vec3(1.0, 0.80, 0.54), vec3(1.0, 0.66, 0.58), smoothstep(0.35, 0.75, vRnd.y)) * (0.78 + 0.42 * vRnd.x);
  vec3 shine = vec3(1.0, 0.60, 0.34) * (0.75 + 0.5 * vRnd.x);
  float caret = 0.0;
  if (vFirst > 0.0) {
    neon = vec3(1.0, 0.90, 0.74);
    shine = vec3(1.0, 0.62, 0.34) * 1.35;
    // typed so far: up to uEdge
    float upto = 1.0 - step(uEdge, vIn.x);
    float lit = 1.0 - smoothstep(uEdge - 0.015, uEdge + 0.05, vIn.x);
    ink *= upto; halo *= lit;
    float cx = abs(vIn.x - uEdge - 0.012);
    caret = uCaret * step(cx, 0.0042) * step(abs(vIn.y + 0.05), 0.30);
    halo += uCaret * 0.5 * exp(-cx * cx * 2600.0) * smoothstep(0.5, 0.2, abs(vIn.y + 0.05));
  }
  float beat = 0.92 + 0.08 * sin(uTime * 1.2 + vRnd.z * 6.28);
  vec3 a = (neon * (ink * 0.95 + caret) + shine * halo * 0.5) * beat;
  // the photo, in light: brighter places have bolder letters
  float bold = ink * (0.62 + 1.15 * l) + halo * l * l * 0.22;
  vec3 grey = vec3(1.0, 0.90, 0.79) * l;
  vec3 full = ph.rgb * (0.25 + l * 1.15) / max(0.35, max(ph.r, max(ph.g, ph.b)));
  vec3 b = (mix(grey, full, uColour) * bold + vec3(0.075, 0.050, 0.037) * ink) * uGain; // seen whole, the letters are thin, so they shine a little more
  // under the finger: the photo's own colours, glowing
  float top = max(ph.r, max(ph.g, ph.b));
  vec3 warm = mix(vec3(dot(ph.rgb, vec3(0.333))), ph.rgb, 1.55) / max(0.3, top);
  vec3 c = clamp(warm, 0.0, 1.4) * (ink * (0.30 + 0.75 * l) + halo * (0.05 + 0.26 * l));
  vec3 col = mix(mix(a, b, vTurn), c, smoothstep(0.0, 0.85, vNear) * vTurn);
  o = vec4(col * vShow, 1.0);
}`;

  function buildWordLayout(atlas, halfW, halfH) {
    let seed = 7;
    const rng = () => {
      let s = (seed = (seed + 0x6d2b79f5) | 0);
      s = Math.imul(s ^ (s >>> 15), 1 | s);
      s = (s + Math.imul(s ^ (s >>> 7), 61 | s)) ^ s;
      return ((s ^ (s >>> 14)) >>> 0) / 0x100000000;
    };

    const pitch = 0.004;
    const unit = pitch / 72.52;
    const cellH = unit * 128;
    const gap = unit * 23.68;
    const instances = [];
    const rows = [];
    let inside = 0;
    let bag = [];

    const nextWord = () => {
      if (!bag.length) {
        bag = atlas.words.map((_, i) => i);
        for (let i = bag.length - 1; i > 0; i--) {
          const j = Math.floor(rng() * (i + 1));
          [bag[i], bag[j]] = [bag[j], bag[i]];
        }
      }
      return bag.pop();
    };

    const extraRows = Math.ceil(Math.max(0, halfH - 0.5) / pitch);
    const totalRows = 250 + 2 * extraRows;
    const top = 0.5 + pitch * extraRows;
    const centerRow = extraRows + 125;

    for (let r = 0; r < totalRows; r++) {
      const cy = top - (r + 0.5) * pitch;
      const rowItems = [];

      const pushWord = (wordIdx, left, isFirst = false) => {
        const word = atlas.words[wordIdx];
        const width = (word.w - 80) * unit;
        const cx = left + width / 2;
        instances.push(
          cx,
          cy,
          word.w * unit,
          cellH,
          word.u[0],
          word.u[1],
          word.u[2],
          word.u[3],
          rng(),
          rng(),
          rng(),
          isFirst ? atlas.edges[7] : 0
        );
        rowItems.push({ x: left, end: left + width, word: wordIdx });
        if (Math.abs(cx) < 0.4 && Math.abs(cy) < 0.5) inside++;
        return width;
      };

      const firstWidth = (atlas.words[0].w - 80) * unit;
      const rightStart = r === centerRow ? firstWidth / 2 + gap : 0.04 * rng();
      const leftStart = r === centerRow ? -firstWidth / 2 - gap : rightStart - gap;

      if (r === centerRow) {
        pushWord(0, -firstWidth / 2, true);
      }

      for (let x = rightStart; x < halfW; ) {
        x += pushWord(nextWord(), x) + gap;
      }
      for (let x = leftStart; x > -halfW; ) {
        const idx = nextWord();
        x -= (atlas.words[idx].w - 80) * unit;
        pushWord(idx, x);
        x -= gap;
      }

      rowItems.sort((a, b) => a.x - b.x);
      rows.push(rowItems);
    }

    const firstWordWidth = (atlas.words[0].w - 80) * unit;
    return {
      n: instances.length / 12,
      inside,
      data: new Float32Array(instances),
      rows,
      top,
      pitch,
      start: {
        zoom: 0.6 / firstWordWidth,
        y: top - (centerRow + 0.5) * pitch,
      },
    };
  }

  class LoveMosaicRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.spots = [
        [-0.1, 0.12],
        [0.1, 0.05],
        [0, -0.1],
      ];
      this.uniforms = {};
      this.sway = Number(!matchMedia("(prefers-reduced-motion: reduce)").matches);

      const gl = canvas.getContext("webgl2", {
        alpha: false,
        antialias: false,
        preserveDrawingBuffer: true,
        powerPreference: "high-performance",
      });
      if (!gl) throw new Error("no webgl2");
      this.gl = gl;

      const atlas = buildAtlas();
      const [vw, vh] = this.view();
      this.placed = buildWordLayout(atlas, clamp(1.06 * vw, 0.4, 1.5), clamp(1.06 * vh, 0.5, 1.2));
      this.count = this.placed.inside;
      this.edges = atlas.edges;
      this.start = this.placed.start;

      const compile = (type, src) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, src);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          throw new Error(gl.getShaderInfoLog(shader) || "shader error");
        }
        return shader;
      };

      const program = gl.createProgram();
      gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX_SHADER));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) || "link error");
      }
      gl.useProgram(program);

      for (const name of [
        "uCam",
        "uZoom",
        "uView",
        "uReveal",
        "uTime",
        "uSoft",
        "uEdge",
        "uCaret",
        "uSpot",
        "uSpotR",
        "uSpotAt",
        "uSharp",
        "uGlow",
        "uPhotoTex",
        "uPhoto",
        "uColour",
        "uGain",
        "uSway",
      ]) {
        this.uniforms[name] = gl.getUniformLocation(program, name);
      }

      const quad = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

      const inst = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, inst);
      gl.bufferData(gl.ARRAY_BUFFER, this.placed.data, gl.STATIC_DRAW);
      for (let i = 0; i < 3; i++) {
        gl.enableVertexAttribArray(i + 1);
        gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, 48, i * 16);
        gl.vertexAttribDivisor(i + 1, 1);
      }

      const uploadR8 = (unit, w, h, data) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, data);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      };

      uploadR8(0, atlas.w, atlas.h, atlas.sharp);
      uploadR8(1, atlas.gw, atlas.gh, atlas.glow);

      gl.activeTexture(gl.TEXTURE2);
      this.photoTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.photoTex);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([120, 60, 90, 60])
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      gl.uniform1i(this.uniforms.uSharp, 0);
      gl.uniform1i(this.uniforms.uGlow, 1);
      gl.uniform1i(this.uniforms.uPhotoTex, 2);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.clearColor(18 / 255, 11 / 255, 9 / 255, 1);
    }

    setPhoto(photo, w = PHOTO_W, h = PHOTO_H) {
      const { gl } = this;
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, this.photoTex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        w,
        h,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array(photo.pixels.buffer, photo.pixels.byteOffset, photo.pixels.length)
      );
      this.spots = photo.spots;
    }

    view() {
      const aspect = this.canvas.width / this.canvas.height;
      const halfH = Math.max(1, PHOTO_RATIO / aspect) / 2;
      return [halfH * aspect, halfH];
    }

    draw(state, nowSec, colourMix) {
      const { gl, uniforms: u } = this;
      const [vw, vh] = this.view();
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);

      const breathe = this.sway * state.photo;
      gl.uniform1f(u.uSway, this.sway);
      gl.uniform2f(
        u.uCam,
        state.x + (0.011 * breathe * Math.sin(0.47 * nowSec)) / state.zoom,
        state.y + (0.009 * breathe * Math.sin(0.38 * nowSec + 1.2)) / state.zoom
      );
      gl.uniform1f(u.uZoom, state.zoom * (1 + 0.012 * breathe * (1 + Math.sin(0.42 * nowSec))));
      gl.uniform2f(u.uView, vw, vh);
      gl.uniform1f(u.uReveal, state.reveal);

      const typedClamped = clamp(state.typed, 0, 10);
      const idx = Math.min(9, Math.floor(typedClamped));
      gl.uniform1f(
        u.uEdge,
        typedClamped >= 10 ? 2 : lerp(this.edges[idx], this.edges[idx + 1], typedClamped - idx)
      );
      gl.uniform1f(u.uCaret, state.caret);
      gl.uniform1f(u.uSoft, lerp(0.35, 0, smoothstep(1, 2.2, state.zoom)));
      gl.uniform1f(u.uTime, nowSec);
      gl.uniform1f(u.uSpot, state.spot);
      gl.uniform1f(u.uSpotR, 0.085);
      gl.uniform2f(u.uSpotAt, state.spotX, state.spotY);
      gl.uniform1f(u.uPhoto, state.photo);
      gl.uniform1f(u.uColour, colourMix);
      gl.uniform1f(u.uGain, lerp(1.6, 1, smoothstep(1, 2.3, state.zoom)));

      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.placed.n);
    }

    wordAt(wx, wy) {
      const row = this.placed.rows[Math.floor((this.placed.top - wy) / this.placed.pitch)];
      if (!row || !row.length) return null;
      const closest = row.reduce((best, item) =>
        Math.abs((item.x + item.end) / 2 - wx) < Math.abs((best.x + best.end) / 2 - wx)
          ? item
          : best
      );
      return buildAtlas().words[closest.word];
    }

    dispose() {
      this.gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
  }

  // ---- UI Elements ----
  const stageEl = document.getElementById("stage");
  const failedEl = document.getElementById("failed");
  const line1El = document.getElementById("line1");
  const line2El = document.getElementById("line2");
  const tagEl = document.getElementById("tag");
  const hintEl = document.getElementById("hint");
  const footControlsEl = document.getElementById("footControls");

  const btnWarm = document.getElementById("btnWarm");
  const btnColour = document.getElementById("btnColour");
  const modalBtnWarm = document.getElementById("modalBtnWarm");
  const modalBtnColour = document.getElementById("modalBtnColour");
  const btnReplay = document.getElementById("btnReplay");
  const btnCustomize = document.getElementById("btnCustomize");

  const editModal = document.getElementById("editModal");
  const endingInput = document.getElementById("endingInput");
  const fileInput = document.getElementById("fileInput");
  const editError = document.getElementById("editError");
  const btnEditDone = document.getElementById("btnEditDone");
  const btnEditReplay = document.getElementById("btnEditReplay");

  const cropModal = document.getElementById("cropModal");
  const cropBox = document.getElementById("cropBox");
  const cropImg = document.getElementById("cropImg");
  const cropZoom = document.getElementById("cropZoom");
  const btnCropUse = document.getElementById("btnCropUse");
  const btnCropCancel = document.getElementById("btnCropCancel");

  // ---- App State ----
  let photoData = null;
  let useColour = false;
  let whole = false;
  let interacted = false;
  let renderer = null;
  let canvasEl = null;
  let rafId = 0;
  let resizeObserver = null;
  let initialAspect = 1;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const anim = {
    t: reducedMotion ? 32 : 0,
    free: false,
    idle: 0,
    on: false,
    x: 0,
    y: 0,
    px: 0,
    py: 0,
  };

  function setColourMode(next) {
    useColour = next;
    for (const [el, active] of [
      [btnWarm, !useColour],
      [modalBtnWarm, !useColour],
      [btnColour, useColour],
      [modalBtnColour, useColour],
    ]) {
      el.setAttribute("aria-pressed", String(active));
      el.classList.toggle("is-active", active);
    }
  }

  function updateOverlayVisibility() {
    hintEl.dataset.on = String(whole && !interacted);
    hintEl.setAttribute("aria-hidden", String(!whole || interacted));
    footControlsEl.dataset.on = String(whole);
  }

  function replayAnimation() {
    anim.t = reducedMotion ? 32 : 0;
    anim.free = false;
    anim.on = false;
    anim.idle = 0;
    whole = false;
    updateOverlayVisibility();
  }

  function applyImageToPhoto(img, sx, sy, sw, sh) {
    const off = document.createElement("canvas");
    off.width = PHOTO_W;
    off.height = PHOTO_H;
    const ctx = off.getContext("2d", { willReadFrequently: true });
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, PHOTO_W, PHOTO_H);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, PHOTO_W, PHOTO_H);
    photoData = processPhoto(off);
    renderer?.setPhoto(photoData);
    replayAnimation();
  }

  function resizeCanvas() {
    if (!canvasEl) return;
    canvasEl.width = Math.max(2, Math.round(stageEl.clientWidth * dpr));
    canvasEl.height = Math.max(2, Math.round(stageEl.clientHeight * dpr));
  }

  function mountRenderer() {
    cancelAnimationFrame(rafId);
    resizeObserver?.disconnect();
    renderer?.dispose();
    canvasEl?.remove();
    renderer = null;

    canvasEl = document.createElement("canvas");
    canvasEl.setAttribute("aria-hidden", "true");
    stageEl.prepend(canvasEl);
    resizeCanvas();

    try {
      renderer = new LoveMosaicRenderer(canvasEl);
    } catch {
      canvasEl.remove();
      failedEl.hidden = false;
      return;
    }

    if (photoData) {
      renderer.setPhoto(photoData);
    }

    initialAspect = stageEl.clientWidth / Math.max(1, stageEl.clientHeight);
    resizeObserver = new ResizeObserver(() => {
      resizeCanvas();
      const aspect = stageEl.clientWidth / Math.max(1, stageEl.clientHeight);
      if (aspect / initialAspect > 1.25 || aspect / initialAspect < 0.8) {
        mountRenderer();
      }
    });
    resizeObserver.observe(stageEl);

    let lastTime = performance.now();
    let slowFrames = 0;
    let lastWhole = whole;
    let prevState = null;
    let vel = { zoom: 0, spot: 0, line2: 0, x: 0, y: 0 };
    let targetPos = { x: 0, y: 0 };

    const tick = (now) => {
      rafId = requestAnimationFrame(tick);
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      if (document.hidden) return;

      const dt = Math.min(rawDt, 0.05);
      slowFrames = rawDt > 0.034 && rawDt < 0.5 ? slowFrames + 1 : Math.max(0, slowFrames - 0.5);
      if (slowFrames > 20 && dpr > 1) {
        dpr = Math.max(1, dpr - 0.34);
        slowFrames = 0;
        resizeCanvas();
      }

      anim.t += dt;
      if (!photoData && anim.t > 9) anim.t = 9;
      const t = anim.t;

      if (anim.on && t > 15 && !anim.free) {
        anim.free = true;
        const snap = prevState || sampleTimeline(t, renderer.spots, renderer.start);
        const factor = 1 - 1 / snap.zoom;
        targetPos = snap.zoom > 1.05 ? { x: snap.x / factor, y: snap.y / factor } : { x: anim.x, y: anim.y };
        vel = { ...vel, x: 0, y: 0, spot: 0, line2: 0 };
      }

      let state;
      if (anim.free && prevState) {
        if (!anim.on) anim.idle += dt;
        const zoomedIn = anim.on || anim.idle < 0.8;
        const [lnZ, vZ] = springStep(Math.log(prevState.zoom), vel.zoom, zoomedIn ? Math.log(2.8) : 0, 2.9, dt);
        const [px, vX] = springStep(targetPos.x, vel.x, anim.x, 6.5, dt);
        const [py, vY] = springStep(targetPos.y, vel.y, anim.y, 6.5, dt);
        const [sp, vSp] = springStep(prevState.spot, vel.spot, Number(zoomedIn), 3.6, dt);
        const [l2, vL2] = springStep(prevState.line2, vel.line2, Number(!zoomedIn), 3, dt);

        vel = { zoom: vZ, x: vX, y: vY, spot: vSp, line2: vL2 };
        targetPos = { x: px, y: py };

        const z = Math.exp(lnZ);
        state = {
          ...prevState,
          zoom: z,
          x: px * (1 - 1 / z),
          y: py * (1 - 1 / z),
          spotX: px,
          spotY: py,
          spot: sp,
          line2: clamp(l2, 0, 1),
          photo: 1,
          reveal: 1,
          typed: 10,
          caret: 0,
          line1: 0,
        };
      } else {
        state = sampleTimeline(Math.min(t, 32), renderer.spots, renderer.start);
        if (prevState && dt > 0) {
          vel.zoom = (Math.log(state.zoom) - Math.log(prevState.zoom)) / dt;
        }
      }

      prevState = state;
      renderer.draw(state, now / 1000, Number(useColour));

      const isWhole = anim.free || t > 15;
      if (isWhole !== lastWhole) {
        lastWhole = isWhole;
        whole = isWhole;
        updateOverlayVisibility();
      }

      line1El.style.opacity = String(state.line1);
      line2El.style.opacity = String(state.line2);

      const word = anim.free && anim.on && state.spot > 0.6 ? renderer.wordAt(state.spotX, state.spotY) : null;
      tagEl.style.opacity = word ? "1" : "0";
      if (word) {
        tagEl.textContent = word.lang;
        const w = stageEl.clientWidth;
        tagEl.style.transform = `translate(${clamp(anim.px, 60, w - 60)}px, ${Math.max(8, anim.py - 92)}px) translateX(-50%)`;
      }
    };

    rafId = requestAnimationFrame(tick);
  }

  function updatePointer(e) {
    if (!renderer) return;
    const rect = stageEl.getBoundingClientRect();
    const [vw, vh] = renderer.view();
    anim.px = e.clientX - rect.left;
    anim.py = e.clientY - rect.top;
    anim.x = clamp(clamp((anim.px / rect.width) * 2 - 1, -1, 1) * vw, -0.4, 0.4);
    anim.y = clamp(clamp(1 - (anim.py / rect.height) * 2, -1, 1) * vh, -0.5, 0.5);
    anim.idle = 0;
  }

  stageEl.addEventListener("pointerdown", (e) => {
    if (e.target.closest("footer")) return;
    updatePointer(e);
    anim.on = true;
    if (whole) {
      interacted = true;
      updateOverlayVisibility();
    }
    stageEl.setPointerCapture(e.pointerId);
  });

  stageEl.addEventListener("pointermove", (e) => {
    if (anim.on) updatePointer(e);
  });

  const endPointer = () => {
    anim.on = false;
  };
  stageEl.addEventListener("pointerup", endPointer);
  stageEl.addEventListener("pointercancel", endPointer);

  // ---- Controls ----
  btnWarm.addEventListener("click", () => setColourMode(false));
  btnColour.addEventListener("click", () => setColourMode(true));
  modalBtnWarm.addEventListener("click", () => setColourMode(false));
  modalBtnColour.addEventListener("click", () => setColourMode(true));
  btnReplay.addEventListener("click", replayAnimation);

  btnCustomize.addEventListener("click", () => {
    editError.hidden = true;
    editModal.hidden = false;
    endingInput.focus();
  });

  btnEditDone.addEventListener("click", () => {
    editModal.hidden = true;
  });

  btnEditReplay.addEventListener("click", () => {
    editModal.hidden = true;
    replayAnimation();
  });

  endingInput.addEventListener("input", () => {
    line2El.textContent = endingInput.value.trim() || DEFAULT_ENDING;
  });

  editModal.addEventListener("click", (e) => {
    if (e.target === editModal) editModal.hidden = true;
  });

  // ---- Interactive 4:5 Cropper ----
  let cropState = null;

  function renderCrop() {
    if (!cropState) return;
    const { img, zoom, cx, cy } = cropState;
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    const cw = Math.min(nw, nh * PHOTO_RATIO) / zoom;
    const ch = cw / PHOTO_RATIO;
    const clampedX = clamp(cx, cw / 2 / nw, 1 - cw / 2 / nw);
    const clampedY = clamp(cy, ch / 2 / nh, 1 - ch / 2 / nh);
    const sx = clampedX * nw - cw / 2;
    const sy = clampedY * nh - ch / 2;

    cropState.last = { sx, sy, cw, ch, cx: clampedX, cy: clampedY };
    cropImg.style.width = `${(nw / cw) * 100}%`;
    cropImg.style.left = `${(-sx / cw) * 100}%`;
    cropImg.style.top = `${(-sy / ch) * 100}%`;
  }

  function openCropper(file) {
    if (!file) return;
    editError.hidden = true;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      cropState = {
        img,
        url,
        zoom: 1,
        cx: 0.5,
        cy: img.naturalWidth / img.naturalHeight < PHOTO_RATIO ? 0.4 : 0.5,
        drag: null,
        last: null,
      };
      cropImg.src = url;
      cropZoom.value = "1";
      editModal.hidden = true;
      cropModal.hidden = false;
      renderCrop();
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      editError.textContent = "That file won’t open as a photo here. Try a JPG or PNG, or take a screenshot of it and use that.";
      editError.hidden = false;
    };
    img.src = url;
  }

  function closeCropper() {
    if (cropState?.url) URL.revokeObjectURL(cropState.url);
    cropState = null;
    cropModal.hidden = true;
  }

  fileInput.addEventListener("change", () => {
    openCropper(fileInput.files?.[0]);
    fileInput.value = "";
  });

  stageEl.addEventListener("dragover", (e) => e.preventDefault());
  stageEl.addEventListener("drop", (e) => {
    e.preventDefault();
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith("image/")) openCropper(file);
  });

  cropZoom.addEventListener("input", () => {
    if (!cropState) return;
    cropState.zoom = Number(cropZoom.value);
    renderCrop();
  });

  cropBox.addEventListener("pointerdown", (e) => {
    if (!cropState?.last) return;
    cropState.drag = {
      px: e.clientX,
      py: e.clientY,
      mx: cropState.last.cx,
      my: cropState.last.cy,
    };
    cropBox.setPointerCapture(e.pointerId);
  });

  cropBox.addEventListener("pointermove", (e) => {
    if (!cropState?.drag || !cropState.last) return;
    const rect = cropBox.getBoundingClientRect();
    const nw = cropState.img.naturalWidth;
    const nh = cropState.img.naturalHeight;
    cropState.cx = cropState.drag.mx - ((e.clientX - cropState.drag.px) / rect.width) * (cropState.last.cw / nw);
    cropState.cy = cropState.drag.my - ((e.clientY - cropState.drag.py) / rect.height) * (cropState.last.ch / nh);
    renderCrop();
  });

  const endCropDrag = () => {
    if (cropState) cropState.drag = null;
  };
  cropBox.addEventListener("pointerup", endCropDrag);
  cropBox.addEventListener("pointercancel", endCropDrag);

  btnCropUse.addEventListener("click", () => {
    if (!cropState?.last) return;
    const { sx, sy, cw, ch } = cropState.last;
    applyImageToPhoto(cropState.img, sx, sy, cw, ch);
    closeCropper();
  });

  btnCropCancel.addEventListener("click", closeCropper);

  // ---- Escape key closes modals ----
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!cropModal.hidden) closeCropper();
      else if (!editModal.hidden) editModal.hidden = true;
    }
  });

  // ---- Boot ----
  mountRenderer();
  const initialImg = new Image();
  initialImg.onload = () => applyImageToPhoto(initialImg, 0, 0, initialImg.naturalWidth, initialImg.naturalHeight);
  initialImg.src = window.DEFAULT_PHOTO_URL || "photo.jpg";
})();
