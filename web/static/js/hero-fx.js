/* Interactive hero backdrop, from shaders.com (MIT), on WebGPU.

   A hero (or a CTA panel) picks its effect in the page YAML — `fx: fog`, `fx: particleflow`,
   `fx: inkflow`, `fx: voronoi`, `fx: lunarterrace`, `fx: floralgalaxy`,
   `fx: starlitkite` or `fx: liquid` — which the template renders as data-fx.
   The effects are the PRESETS below:

     fog      a blue mist drifting over the hero, simulated as a real fluid;
              the cursor pushes it aside as it moves (Fog)
     particleflow  thousands of dust particles carried by a real fluid; the
              cursor stirs it into eddies the dust rides, and a light breeze
              keeps it drifting on its own (ParticleFlow)
     inkflow  the cursor paints ink into a real fluid; it swirls into eddies
              that keep moving after the mouse stops (InkFlow), mapped onto
              the brand tint (Duotone)
     voronoi  a cell network (Voronoi) drifting slowly; where the cursor passes,
              the cells stretch like fabric and settle back (Liquify)
     lunarterrace  Nik's "Lunar Terrace" from the shaders.com editor: aurora
              curtains, a chalk overlay and drifting arrow particles (Aurora,
              Chalkboard, ParticleFlow)
     floralgalaxy  Nik's "Floral Galaxy": a dark fog masked by a conic gradient,
              particles and a vignette (ConicGradient, Vignette, Fog,
              ParticleFlow)
     starlitkite  Nik's "Starlit Kite": a few large soft Voronoi cells in
              grey-blue, a chromatic fringe and a drop shadow masked by a
              hidden smoke (Voronoi, SmokeFlow, ChromaticAberration, DropShadow)
     roamingcrown  Nik's "Roaming Crown": a slow pale-blue swirl over a stone
              texture, a tint, a gradient and a light leak (Stone, SolidColor,
              MultiPointGradient, LightLeak, Swirl) — tried on the home CTA panel
     liquid   a liquid that follows the cursor (ChromaFlow), mapped onto the
              brand tint (Duotone)

   The library is self-hosted as a slim bundle in vendor/ holding just the
   components these name (scripts/vendor-shaders/ rebuilds it).

   site.js loads this module only when the visitor will actually see the
   effect: WebGPU present, no reduced motion, no Save-Data — on phones and
   tablets too, where a finger moves it as the cursor does. Anything else, and any failure on the way, leaves the static
   hero exactly as it was: the canvas is added by this script, so until it
   draws its first frame there is nothing to take away.

   How it sits in the page: the canvas lies inside .hero__bg, above the art and
   the hero's fades, and is MULTIPLIED onto them. In the site's own presets
   every colour is white or comes from the theme (--accent, --accent-ink), so
   they only ever tint the paper and the art in the site's hue; white changes
   nothing. Nik's editor compositions (lunarterrace, floralgalaxy, starlitkite) bring their
   own colours, exported as saved.
   Its mask in site.css (.hero__fx) holds it to a tenth of its strength
   behind the copy (a fifth for liquid), so the hero text keeps its contrast.

   No request leaves the site: the bundle carries no telemetry, and none is
   asked for here either. */

// Each preset gets the theme's colours as [r, g, b] — `accent` (--accent) and
// `ink` (--accent-ink, the darker one text uses) — and returns the shader's
// layers plus how long to keep rendering after the last mouse movement.
// tint(c, amount) runs from white (0) to the colour itself (1); re-check the
// hero text's contrast after raising any of them (README, "The interactive hero").
const PRESETS = {
  fog: ({ accent }) => ({
    // The mist drifts on its own, so this decides when it stops: it freezes
    // this long after the mouse does, and moves again with it.
    idleMs: 20000,
    components: [
      {
        type: "Fog",
        props: {
          colorA: tint(accent, 0.25),  // the thin mist
          colorB: tint(accent, 0.7),   // its denser wisps
          blending: 0.4,               // 0 = the two stay apart, 1 = they fully mix
          turbulence: 1.1,             // ambient motion (0-3)
          detail: 18,                  // fine wisps and vortices (0-50)
          speed: 1,                    // simulation speed (0.1-3)
          mouseInfluence: 0.6,         // how hard the cursor pushes the mist (0-2)
          mouseRadius: 0.15,           // the cursor's reach (0.02-0.5)
          seed: 7,                     // a different starting pattern per number
        },
      },
    ],
  }),

  particleflow: ({ accent, ink }) => ({
    // The breeze keeps the dust drifting, so this decides when it stops: the
    // field freezes this long after the mouse does, and moves again with it.
    idleMs: 20000,
    components: [
      {
        type: "ParticleFlow",
        props: {
          colorA: tint(accent, 0.6),  // dust drifting slowly with the flow
          colorB: hex(ink),           // dust whipped up in fast jets and wakes
          shape: "streak",            // streak | arrow | dot | square | glow
          count: 6000,                // particles (1000-16000)
          size: 1.3,                  // (0.3-3)
          trails: 0.2,                // 0 = crisp dust, 1 = long ribbons
          speed: 1,                   // how strongly the fluid carries the dust (0.2-3)
          force: 1,                   // how hard the cursor pushes the fluid (0-3)
          swirl: 25,                  // eddies the dust orbits (0-60)
          momentum: 0.6,              // how long the fluid flows on after a stroke (0-1)
          ambient: 0.15,              // the breeze; 0 = moves only when stirred (0-1)
        },
      },
    ],
  }),

  inkflow: ({ accent }) => ({
    idleMs: 12000, // the ink has settled and faded by then
    components: [
      {
        type: "InkFlow",
        props: {
          colorMode: "single",
          color: tint(accent, 1),
          radius: 0.6,    // brush size (0.1-5)
          force: 1.2,     // how hard a stroke throws the fluid (0-3)
          curl: 15,       // eddies: 0 = smooth ribbons, up to 60 = boiling
          decay: 0.45,    // how fast the ink fades (lower = longer trails)
          momentum: 0.7,  // how long the fluid keeps flowing after a stroke (0-1)
        },
      },
      // On its own thinning ink fades to grey; this keeps every stage of the
      // stroke in the brand tint, from the fresh ink (colorA) to the paper.
      { type: "Duotone", props: { colorA: tint(accent, 0.9), colorB: "#ffffff", blend: 0.5 } },
    ],
  }),

  voronoi: ({ accent }) => ({
    idleMs: 12000, // the drift stops this long after the mouse does
    components: [
      {
        type: "Voronoi",
        props: {
          colorA: "#ffffff",              // cell centres: the paper
          colorB: tint(accent, 0.22),     // towards the walls: a pale wash
          colorBorder: tint(accent, 0.72),// the walls themselves
          scale: 6,                       // cells across the hero
          speed: 0.25,                    // drift
          edgeIntensity: 0.5,
          edgeSoftness: 0.02,             // thin, crisp walls
        },
      },
      // Warps the layer below where the cursor moves.
      { type: "Liquify", props: { intensity: 10, stiffness: 3, damping: 3, radius: 1 } },
    ],
  }),

  // "Lunar Terrace": Nik's own composition from the shaders.com editor
  // (saved shader 4743709), installed as exported — aurora curtains blended
  // in multiply, a chalk-drawn overlay masked by a field of drifting arrow
  // particles. Its colours are its own (all blues), not the theme's. The
  // export also carries an ImageTexture masked by the aurora (the rook's
  // top); add it back as a local file under static/img/ once it is there —
  // the site makes no third-party requests, so the shaders.com URL stays out.
  lunarterrace: () => ({
    idleMs: 20000, // the breeze keeps the particles drifting
    components: [
      {
        type: "Aurora",
        id: "idmveoash935a0mhqen",
        props: {
          balance: 27, blendMode: "multiply",
          colorA: "#4d79d1", colorB: "#22b4ee", colorC: "#7ebad9",
          curtainCount: 3, height: 131, intensity: 68, rayDensity: 0,
          seed: 49, speed: 7.1, waviness: 200,
        },
      },
      {
        type: "Chalkboard",
        id: "idmveodz2gfcxmq7b6m",
        props: {
          blendMode: "overlay", boardColor: "#a7ccfa",
          edgeSensitivity: 0.79, edgeThickness: 2.4, grain: 0.7, hatchScale: 24,
          maskSource: "idmveofkr0o5jqv5uem", shading: 0.55,
        },
      },
      {
        type: "ParticleFlow",
        id: "idmveofkr0o5jqv5uem",
        props: {
          ambient: 0.52, colorA: "#276bb3", colorB: "#4270cf", momentum: 0.71,
          opacity: 0.5, shape: "arrow", size: 0.65, speed: 0.35, trails: 0.84,
        },
      },
    ],
  }),

  // "Floral Galaxy": Nik's own composition (saved shader 4743497), installed
  // as exported: a dark teal-blue fog masked by a conic gradient (the gradient
  // is hidden, it serves only as the fog's mask), particles drifting over it
  // and a vignette closing the edges. Like lunarterrace, its colours are its
  // own, not the theme's — it is dark, so the hero goes dark with it.
  floralgalaxy: () => ({
    idleMs: 20000, // the breeze keeps the particles drifting
    components: [
      {
        type: "ConicGradient",
        id: "idmven4atkw07xzp18k",
        props: {
          blendMode: "difference", center: { x: 0.43, y: 0.89 }, rotation: 57,
          stops: [{ color: "#405366", position: 0 }, { color: "#997232", position: 1 }],
          visible: false,
        },
      },
      { type: "Vignette", id: "idmven9bmstyb6r80nj", props: {} },
      {
        type: "Fog",
        id: "idmvena479ncj1z35jv",
        props: {
          blending: 0, colorA: "#198ccf", colorB: "#31687a", colorSpace: "lch",
          detail: 37, maskSource: "idmven4atkw07xzp18k",
          mouseInfluence: 0.67, mouseRadius: 0.2, speed: 0.6, turbulence: 2.12,
        },
      },
      {
        type: "ParticleFlow",
        id: "idmvepoehfszm111z3z",
        props: { colorA: "#3689e0", colorB: "#1a60d985" },
      },
    ],
  }),

  // "Starlit Kite": Nik's own composition (saved shader 4743935), installed
  // as exported: a few large, soft Voronoi cells in grey-blue with blue
  // walls, drifting slowly; over them a chromatic fringe and a drop shadow,
  // both masked by a hidden SmokeFlow (it is there only as their mask).
  // Its colours are its own, not the theme's.
  starlitkite: () => ({
    idleMs: 12000, // the drift stops this long after the mouse does
    components: [
      {
        type: "Voronoi",
        id: "idmvfpjwloetfyte9ic",
        props: {
          blendMode: "normal-oklab", colorBorder: "#579ecf", colorSpace: "oklab",
          edgeIntensity: 0, edgeSoftness: 0.015, scale: 2, seed: 30, speed: 0.4,
          stops: [{ color: "#d5dde3", position: 0 }, { color: "#579ecf", position: 1 }],
        },
      },
      { type: "SmokeFlow", id: "idmvfpo6kic09sneoi6", props: { visible: false } },
      {
        type: "ChromaticAberration",
        id: "idmvfpt9eivmwlxb0iw",
        props: {
          angle: 121, blendMode: "overlay", blueOffset: -1.3, redOffset: 0.1, strength: 1,
          maskSource: "idmvfpo6kic09sneoi6", maskType: "luminance",
        },
      },
      {
        type: "DropShadow",
        id: "idmvfptpiv9brzkpigm",
        props: {
          angle: 265, blur: 14.5, distance: 0.74, intensity: 1, opacity: 0.3,
          maskSource: "idmvfpo6kic09sneoi6",
        },
      },
    ],
  }),

  // "Roaming Crown": Nik's own composition (saved shader 4743936), installed
  // as exported, as a trial on the home CTA panel: a slow pale-blue swirl
  // (Swirl) over a stone texture, a translucent blue, a five-point gradient
  // and a light leak. The swirl is opaque and drawn last, so it is what
  // shows; the layers under it are kept as exported. Light colours, so it
  // only tints the panel.
  roamingcrown: () => ({
    idleMs: 15000, // the swirl drifts on its own, slowly
    components: [
      { type: "Stone", id: "idmvfqajvipiy5pspb2", props: {} },
      { type: "SolidColor", id: "idmvfqavq25tlsp1gcb", props: { color: "#1883ca45" } },
      {
        type: "MultiPointGradient",
        id: "idmvfqbtdurbz5rpsrt",
        props: { colorA: "#7090db", colorB: "#caccd985", colorC: "#9fb2c7", colorD: "#c3cbd4", colorE: "#8599c9" },
      },
      {
        type: "LightLeak",
        id: "idmvfqdm3ikf29feu7s",
        props: { colorFringe: "#a3b6d9", colorHot: "#6073f091", colorMid: "#2fa5ff" },
      },
      {
        type: "Swirl",
        id: "idmvfqfakdelsoip8bc",
        props: {
          detail: 1.6, speed: 0.1,
          stops: [{ color: "#dae0e6", position: 0 }, { color: "#9dcef2", position: 1 }],
        },
      },
    ],
  }),

  liquid: ({ accent }) => ({
    idleMs: 7000, // the liquid has faded by then
    components: [
      {
        type: "ChromaFlow",
        // These colours only set how light each flow direction reads; Duotone
        // maps every one of them onto the brand tint.
        props: {
          baseColor: "#ffffff",
          upColor: "#9cc6f8", downColor: "#3d8ff0",
          leftColor: "#c9e1fb", rightColor: "#6aa9f3",
          intensity: 1.3, radius: 3, momentum: 30,
        },
      },
      { type: "Duotone", props: { colorA: tint(accent, 0.85), colorB: "#ffffff", blend: 0.5 } },
    ],
  }),
};

// Two kinds of host: a hero (the canvas goes into its .hero__bg, as
// .hero__fx) and a CTA panel (`fx:` on a cta section; the canvas goes into
// the panel itself, as .panel__fx, above its art). One shader per host.
for (const host of document.querySelectorAll(".hero[data-fx], .panel[data-fx]")) {
  const preset = PRESETS[host.getAttribute("data-fx")];
  const isHero = host.classList.contains("hero");
  const mount = isHero ? host.querySelector(".hero__bg") : host;
  if (preset && mount) start(host, mount, preset, isHero ? "hero__fx" : "panel__fx");
}

async function start(hero, bg, preset, className) {
  // Some browsers expose WebGPU but grant no adapter (a blocklisted GPU, a
  // policy): ask first, so they never download the ~335 kB bundle.
  let adapter = null;
  try { adapter = await navigator.gpu.requestAdapter(); } catch (e) { /* none */ }
  if (!adapter) return;

  // The bundle takes this module's own ?v= cache-buster, so a rebuilt bundle
  // under the same file name is never served stale.
  let createShader;
  try {
    ({ createShader } = await import("./vendor/shaders-4.0.4.js" + new URL(import.meta.url).search));
  } catch (e) { return; }

  const css = getComputedStyle(hero);
  const accent = cssColor(css.getPropertyValue("--accent"));
  const ink = cssColor(css.getPropertyValue("--accent-ink")) || accent;
  if (!accent) return;
  const { components, idleMs } = preset({ accent, ink });

  const canvas = document.createElement("canvas");
  canvas.className = className;
  canvas.setAttribute("aria-hidden", "true");
  bg.appendChild(canvas);

  let shader = null;
  const giveUp = () => {
    if (shader) { try { shader.destroy(); } catch (e) { /* already down */ } }
    canvas.remove();
  };

  try {
    shader = await createShader(canvas, { components }, {
      disableTelemetry: true,
      onReady: () => canvas.classList.add("is-on"),
      // A terminal failure (no adapter, device lost for good, ...) fires once;
      // a recoverable device loss rebuilds itself and needs nothing from us.
      onError: () => setTimeout(() => { if (shader && shader.getFailureReason()) giveUp(); }, 0),
    });
  } catch (e) {
    giveUp();
    return;
  }
  if (shader.getFailureReason()) { giveUp(); return; }

  // Idle pause: render only while something can still be moving. The
  // library's own pause when the canvas scrolls out of view still applies.
  let paused = false, timer = 0, inView = true;
  const sleep = () => { if (!paused) { shader.pause(); paused = true; } };
  const wake = () => {
    clearTimeout(timer);
    if (!inView) return;
    if (paused) { shader.resume(); paused = false; }
    timer = setTimeout(sleep, idleMs);
  };
  new IntersectionObserver((entries) => {
    inView = entries[entries.length - 1].isIntersecting;
    if (inView) { wake(); } else { clearTimeout(timer); sleep(); }
  }).observe(hero);
  // A finger wakes it as the cursor does (the library follows touches itself).
  for (const ev of ["mousemove", "touchstart", "touchmove"]) {
    window.addEventListener(ev, wake, { passive: true });
  }
}

/* Any CSS colour -> [r, g, b], by letting a 1x1 canvas parse and paint it.
   Computed colours come back in forms (color(srgb ...), oklch()) no regex
   should be trusted to read. */
function cssColor(value) {
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const g = c.getContext("2d");
  if (!g || !value.trim()) return null;
  g.fillStyle = value.trim();
  g.fillRect(0, 0, 1, 1);
  const d = g.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}

const hex = (rgb) => tint(rgb, 1);

// The colour, `amount` of the way from white (0 = white, 1 = the colour).
function tint(rgb, amount) {
  return "#" + rgb.map((v) => Math.round(255 + (v - 255) * amount).toString(16).padStart(2, "0")).join("");
}
