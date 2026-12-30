import * as THREE from "three";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { TUISWYS } from "./data";
import { COMPONENTS, MOST_EVENTS, events, type ComponentId } from "./pipeline";
import { BLOCKS, FORMATIONS, HINGE, SYSTEM, foldCover, seeded } from "./formations";
import { LANES, fruitAt } from "./sorter";

const CELL = 0.3; // one grid cell, in world units
const FAILURE = new THREE.Color("#e5383b"); // the same red as --failure in globals.css
const EVENT = new THREE.Color("#fca311");

/** Where each shape sits and how it is turned: side (-1 left, 1 right), tilt, turn, size. */
const POSES: Record<string, { side: number; tilt: number; turn: number; size: number; sway: number }> = {
  csharp: { side: 1, tilt: 0.05, turn: -0.42, size: 1, sway: 0.16 },
  sorter: { side: -1, tilt: 0.6, turn: 0.42, size: 0.95, sway: 0.06 },
  book: { side: -1, tilt: 0.1, turn: 0.34, size: 1.1, sway: 0.06 },
  system: { side: 1, tilt: 0.55, turn: -0.5, size: 1, sway: 0.12 },
  landscape: { side: 0, tilt: 0.24, turn: 0.3, size: 2.5, sway: 0.04 },
  pipeline: { side: 1, tilt: 0.62, turn: -0.34, size: 0.95, sway: 0.05 },
  envelope: { side: -1, tilt: 0.1, turn: 0.38, size: 1.1, sway: 0.2 },
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
/** 1 while the named shape is built, falling to 0 as the blocks leave it. A shape can be used more than once. */
const near = (stage: number, name: string, falloff = 2.6) =>
  Math.max(0, ...FORMATIONS.map((f, i) => (f.name === name ? 1 - Math.abs(stage - i) * falloff : 0)));

export function startScene(root: HTMLElement): () => void {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  root.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const haze = new THREE.Fog("#14213d", 27, 46);
  scene.fog = haze;
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 80);
  camera.position.z = 30;

  scene.add(new THREE.HemisphereLight("#dfe8ff", "#14213d", 1.5));
  const sun = new THREE.DirectionalLight("#ffffff", 3);
  sun.position.set(-8, 14, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 14, bottom: -14, near: 1, far: 50 });
  scene.add(sun);
  const glow = new THREE.PointLight("#fca311", 80, 26); // follows the pointer
  glow.position.set(4, 2, 9);
  scene.add(glow);

  const group = new THREE.Group();
  scene.add(group);

  const cube = new THREE.BoxGeometry(CELL * 0.92, CELL * 0.92, CELL * 0.92);
  const blocks = new THREE.InstancedMesh(cube, new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.05 }), BLOCKS);
  blocks.castShadow = blocks.receiveShadow = true;
  blocks.frustumCulled = false;
  blocks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  blocks.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(BLOCKS * 3), 3).setUsage(THREE.DynamicDrawUsage);
  group.add(blocks);

  // The orders that travel through the system.
  const ROUTES = [["shop", "api"], ["api", "database"], ["api", "email"]] as const;
  const PER_ROUTE = 4;
  const orders = new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial({ color: "#fca311" }), ROUTES.length * PER_ROUTE);
  orders.frustumCulled = false;
  group.add(orders);

  // The fruit on the packhouse line. Scrolling on turns it into data: round becomes square.
  const FRUIT = 15;
  const peel = new THREE.MeshStandardMaterial({ color: "#fca311", roughness: 0.55 });
  const ball = new THREE.IcosahedronGeometry(CELL / 2, 3);
  const fruit = new THREE.InstancedMesh(ball, peel, FRUIT);
  const data = new THREE.InstancedMesh(cube, peel, FRUIT);
  [fruit, data].forEach((mesh) => { mesh.frustumCulled = false; mesh.castShadow = true; group.add(mesh); });

  // The events on the event pipeline. components/Pipeline.tsx moves them.
  const eventMesh = new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial(), MOST_EVENTS);
  eventMesh.frustumCulled = false;
  group.add(eventMesh);
  const follow = { x: 0, z: 0 };

  const picture = new THREE.TextureLoader().load(TUISWYS.screenshot);
  picture.colorSpace = THREE.SRGBColorSpace;
  picture.anisotropy = 8;
  // The workbook's pages. The site is printed across the last spread: its right
  // half lies on the right-hand page, its left half on the back of the last leaf.
  const PAGE = { width: 16.5, height: 20, columns: 14 };
  const LEAVES = 3;
  const book = new THREE.Group();
  group.add(book);
  const pageShape = (uv: (across: number) => number) => {
    const shape = new THREE.PlaneGeometry(PAGE.width, PAGE.height, PAGE.columns, 1);
    const { uv: map } = shape.attributes;
    for (let i = 0; i < map.count; i++) map.setX(i, uv(map.getX(i)));
    return shape;
  };
  const printed = new THREE.MeshBasicMaterial({ map: picture, transparent: true, fog: false });
  const printedBack = new THREE.MeshBasicMaterial({ map: picture, transparent: true, fog: false, side: THREE.BackSide });
  const paper = new THREE.MeshBasicMaterial({ color: "#e5e5e5", transparent: true, fog: false });
  const paperBack = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, fog: false, side: THREE.BackSide });
  const rightPage = new THREE.Mesh(pageShape((across) => 0.5 + across / 2), printed);
  rightPage.position.set(PAGE.width / 2, -0.5, 0.6);
  book.add(rightPage);
  const leaves = Array.from({ length: LEAVES }, (_, k) => {
    const last = k === LEAVES - 1;
    const shape = pageShape((across) => (last ? 0.5 - across / 2 : across));
    const leaf = new THREE.Group();
    leaf.add(new THREE.Mesh(shape, paper), new THREE.Mesh(shape, last ? printedBack : paperBack));
    book.add(leaf);
    return { leaf, shape, depth: (LEAVES - 1) * 0.06 - k * 0.12 };
  });
  book.scale.setScalar(CELL);

  /** Lays every leaf where it belongs when the book is this far open, 0 to 1. */
  function turnPages(open: number) {
    leaves.forEach(({ shape, depth }, k) => {
      const turned = smooth(gsap.utils.clamp(0, 1, (open - 0.16 * (k + 1)) / 0.52));
      const angle = turned * Math.PI;
      const curl = Math.sin(angle) * 2.2;
      const { position } = shape.attributes;
      for (let i = 0; i < position.count; i++) {
        const across = (i % (PAGE.columns + 1)) / PAGE.columns;
        const out = across * PAGE.width;
        const lift = depth + Math.sin(across * Math.PI) * curl;
        position.setX(i, out * Math.cos(angle) - lift * Math.sin(angle));
        position.setZ(i, HINGE - 0.2 + out * Math.sin(angle) + lift * Math.cos(angle));
      }
      position.needsUpdate = true;
    });
  }
  leaves.forEach(({ leaf }) => { leaf.position.y = -0.5; leaf.children.forEach((side) => { side.frustumCulled = false; }); });

  // Every block gets its own start delay, detour and spin.
  const random = seeded(7);
  const own = Array.from({ length: BLOCKS }, () => {
    const out = new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize();
    return { delay: random(), out, far: 2 + random() * 5, axis: new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize() };
  });

  /* ---- Size ---- */
  let halfWidth = 1;
  let narrow = false;
  let rail = 0; // the part of the width kept free for the section names, 0 to 1
  let width = 1;
  let height = 1;
  const resize = () => {
    width = root.clientWidth;
    height = root.clientHeight;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    halfWidth = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z * camera.aspect;
    narrow = width <= 860;
    rail = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--rail")) || 0) / width;
  };
  const watcher = new ResizeObserver(resize);
  watcher.observe(root);
  resize();

  /* ---- What GSAP drives: stage follows the scroll, built 0 to 1 is the opening ---- */
  const state = { stage: 0, built: 0, open: 0, digital: 0, dim: 0 }; // open: the book. digital: fruit turned into data. dim: how far the landscape has sunk behind text
  const pointer = { x: 0, y: 0 };
  const media = gsap.matchMedia();
  let calm = false;
  media.add({ calm: "(prefers-reduced-motion: reduce)", lively: "(prefers-reduced-motion: no-preference)" }, (context) => {
    calm = Boolean(context.conditions?.calm);
    const stops = gsap.utils.toArray<HTMLElement>("[data-shape]");
    // Every trigger only measures how far it has been scrolled. The scene is set
    // from their sum, so a jump across several sections always lands on the right shape.
    const settle = gsap.quickTo(state, "stage", { duration: 0.7, ease: "power3" });
    const update = () => {
      const stage = arrivals.reduce((sum, { progress }) => sum + progress, 0);
      if (calm) state.stage = Math.round(stage); // no flying blocks: each shape is simply there
      else settle(stage);
      state.dim = covers.reduce((sum, [text, gone]) => sum + text.progress - gone.progress, 0);
    };
    const measure = (trigger: HTMLElement, start: string, end: string) => ScrollTrigger.create({ trigger, start, end, onUpdate: () => update(), onRefresh: () => update() });
    const arrivals: ScrollTrigger[] = [];
    const covers: [ScrollTrigger, ScrollTrigger][] = [];
    stops.slice(1).forEach((stop) => arrivals.push(measure(stop, "top 95%", "top 20%")));
    gsap.utils.toArray<HTMLElement>("[data-dims]").forEach((text) => {
      covers.push([measure(text, "top 125%", "top 85%"), measure(text, "bottom 30%", "bottom 0%")]);
    });
    if (calm) { state.built = 1; state.open = 1; return; }

    gsap.fromTo(state, { open: 0 }, {
      open: 1, ease: "none", immediateRender: false,
      scrollTrigger: { trigger: "[data-shape=book]", start: "top 28%", end: () => (narrow ? "top 4%" : "top -18%"), scrub: 0.7 },
    });

    gsap.fromTo(state, { digital: 0 }, {
      digital: 1, ease: "none", immediateRender: false,
      scrollTrigger: { trigger: "[data-shape=sorter]", start: () => (narrow ? "top 18%" : "top 16%"), end: () => (narrow ? "top 2%" : "top -20%"), scrub: 0.7 },
    });

    gsap.to(state, { built: 1, duration: 2.4, ease: "power2.inOut" });
    const lean = { x: gsap.quickTo(pointer, "x", { duration: 0.9, ease: "power3" }), y: gsap.quickTo(pointer, "y", { duration: 0.9, ease: "power3" }) };
    const move = (event: PointerEvent) => {
      lean.x((event.clientX / window.innerWidth) * 2 - 1);
      lean.y((event.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  });

  /* ---- Every frame ---- */
  const matrix = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const place = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const none = new THREE.Quaternion();
  const tint = new THREE.Color();
  const upright = new THREE.Vector3(0, 1, 0);
  const swing = new THREE.Quaternion();
  const labels = [...root.querySelectorAll<HTMLElement>("[data-label]")];
  const clock = new THREE.Timer();

  function draw() {
    clock.update();
    const time = calm ? 0 : clock.getElapsed();
    const from = Math.min(Math.floor(state.stage), FORMATIONS.length - 2);
    const travel = state.stage - from;
    const a = FORMATIONS[from];
    const b = FORMATIONS[from + 1];
    const colors = blocks.instanceColor!.array as Float32Array;
    const wave = near(state.stage, "landscape", 1);
    const cover = (1 - smooth(Math.min(1, state.open / 0.55))) * Math.PI;

    // Behind text the landscape sinks into haze, and clears again once the text has
    // passed. On phones the text has its own ground, so it stays clear.
    const hazy = narrow ? 0 : state.dim * wave;
    haze.near = mix(27, -44, hazy);
    haze.far = mix(46, 28, hazy);

    for (let i = 0; i < BLOCKS; i++) {
      const { delay, out, far, axis } = own[i];
      const t = smooth(gsap.utils.clamp(0, 1, travel * 1.6 - delay * 0.6));
      const opening = smooth(gsap.utils.clamp(0, 1, state.built * 1.6 - delay * 0.6));
      const loose = Math.sin(t * Math.PI) + (1 - opening) * 4; // how far off its path
      const n = i * 3;
      let [ax, az] = [a.positions[n], a.positions[n + 2]];
      let [bx, bz] = [b.positions[n], b.positions[n + 2]];
      let hinged = 0; // how much of the cover's swing this block follows
      if (a.name === "book" && ax < 0) { [ax, az] = foldCover(ax, az, cover); hinged += 1 - t; }
      if (b.name === "book" && bx < 0) { [bx, bz] = foldCover(bx, bz, cover); hinged += t; }
      place.set(
        mix(ax, bx, t) * CELL + out.x * far * loose,
        mix(a.positions[n + 1], b.positions[n + 1], t) * CELL + out.y * far * loose,
        mix(az, bz, t) * CELL + out.z * far * loose,
      );
      let tall = 1;
      if (wave > 0) {
        const swell = Math.sin(place.x * 0.9 + time * 0.9) * Math.cos(place.z * 0.8 - time * 0.6) + 1;
        place.y += swell * 0.55 * wave;
        tall = 1 + swell * 1.6 * wave;
      }
      turn.setFromAxisAngle(axis, loose * 2.4);
      if (hinged) turn.multiply(swing.setFromAxisAngle(upright, cover * hinged));
      matrix.compose(place, turn, scale.set(1, tall, 1));
      blocks.setMatrixAt(i, matrix);
      for (let c = 0; c < 3; c++) colors[n + c] = mix(a.colors[n + c], b.colors[n + c], t);
    }
    blocks.instanceMatrix.needsUpdate = true;
    blocks.instanceColor!.needsUpdate = true;

    // The whole shape moves across the page between sections.
    const p = POSES[a.name];
    const q = POSES[b.name];
    const t = smooth(travel);
    const fit = narrow ? Math.min(1, (halfWidth * 1.7) / 13) : Math.min(1.12, (halfWidth * (1 - rail)) / 14);
    group.position.set(narrow ? 0 : (mix(p.side, q.side, t) * 0.45 * (1 - rail) - rail * (1 - wave)) * halfWidth, narrow ? 3.9 : mix(0, -5.2, wave), 0);
    group.rotation.set(
      mix(p.tilt, q.tilt, t) + pointer.y * 0.12,
      mix(p.turn, q.turn, t) * (narrow ? 0.7 : 1) + Math.sin(time * 0.5) * mix(p.sway, q.sway, t) + pointer.x * 0.22,
      0,
    );
    group.scale.setScalar(mix(p.size, q.size, t) * fit);
    glow.position.set(pointer.x * halfWidth, -pointer.y * 8, 9);

    const shown = near(state.stage, "book");
    book.visible = shown > 0;
    if (shown > 0) {
      turnPages(state.open);
      [printed, printedBack, paper, paperBack].forEach((side) => { side.opacity = shown; });
    }

    const sorting = near(state.stage, "sorter");
    fruit.visible = data.visible = sorting > 0;
    if (sorting > 0) {
      for (let i = 0; i < FRUIT; i++) {
        const lane = (i * 2) % LANES.length;
        const s = (time * 0.05 + i / FRUIT) % 1;
        const { x, y, z } = fruitAt(s, lane);
        const square = smooth(gsap.utils.clamp(0, 1, state.digital * 2 - s)); // the first fruit in changes first
        const size = LANES[lane].size * sorting * Math.min(1, s * 14, (1 - s) * 14);
        place.set(x, y, z).multiplyScalar(CELL);
        matrix.compose(place, none, scale.setScalar(Math.max(0.001, size * (1 - square))));
        fruit.setMatrixAt(i, matrix);
        matrix.compose(place, none, scale.setScalar(Math.max(0.001, size * square * 0.9)));
        data.setMatrixAt(i, matrix);
      }
      fruit.instanceMatrix.needsUpdate = data.instanceMatrix.needsUpdate = true;
    }

    const live = near(state.stage, "system");
    orders.visible = live > 0;
    if (live > 0) {
      ROUTES.forEach(([start, end], r) => {
        for (let k = 0; k < PER_ROUTE; k++) {
          const s = (time * 0.28 + k / PER_ROUTE + r * 0.09 + 0.1) % 1;
          const [sx, , sz] = SYSTEM[start];
          const [ex, , ez] = SYSTEM[end];
          place.set(mix(sx, ex, s), 6 + Math.sin(s * Math.PI) * 8, mix(sz, ez, s)).multiplyScalar(CELL);
          matrix.compose(place, none, scale.setScalar(live * 1.7 * Math.min(1, Math.sin(s * Math.PI) * 3)));
          orders.setMatrixAt(r * PER_ROUTE + k, matrix);
        }
      });
      orders.instanceMatrix.needsUpdate = true;
    }

    // The view drifts gently with the first event, so the eye stays on it.
    const pipeline = near(state.stage, "pipeline");
    eventMesh.visible = pipeline > 0;
    if (pipeline > 0) {
      events.forEach((event, i) => {
        place.set(event.x, event.y, event.z).multiplyScalar(CELL);
        matrix.compose(place, none, scale.setScalar(Math.max(0.001, event.size * pipeline * 2)));
        eventMesh.setMatrixAt(i, matrix);
        eventMesh.setColorAt(i, tint.lerpColors(EVENT, FAILURE, event.failed));
      });
      eventMesh.instanceMatrix.needsUpdate = true;
      if (eventMesh.instanceColor) eventMesh.instanceColor.needsUpdate = true;
      const [lead] = events;
      follow.x += ((calm ? 0 : lead.x * lead.size) - follow.x) * 0.03;
      follow.z += ((calm ? 0 : lead.z * lead.size) - follow.z) * 0.03;
      group.position.x -= follow.x * CELL * 0.12 * pipeline;
      group.position.y += follow.z * CELL * 0.12 * pipeline;
    }

    group.updateMatrixWorld();
    labels.forEach((label) => {
      const component = label.dataset.group === "pipeline" ? COMPONENTS[label.dataset.label as ComponentId] : null;
      const visible = component ? pipeline : live;
      label.style.opacity = String(visible);
      if (!visible) return;
      const [x, , z] = component ? [component.place[0], 0, component.place[1]] : SYSTEM[label.dataset.label as keyof typeof SYSTEM];
      // Email stands behind the shop, so its label goes on top.
      if (component) {
        // Back row on top, front row below. On phones every second name in the back row sits higher, so they never touch.
        const raised = narrow && (x === -15 || x === 5) ? 5 : 0;
        place.set(x, z < 0 ? 11 + raised : -2, z < 0 ? z : z + 4);
      }
      else place.set(x, label.dataset.label === "email" ? 7 : -2.2, label.dataset.label === "email" ? z : z + 5.5);
      place.multiplyScalar(CELL).applyMatrix4(group.matrixWorld).project(camera);
      label.style.transform = `translate(${((place.x + 1) / 2) * width}px, ${((1 - place.y) / 2) * height}px) translate(-50%, 0)`;
    });

    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(draw);

  return () => {
    renderer.setAnimationLoop(null);
    media.revert();
    watcher.disconnect();
    [cube, ball, peel, blocks.material, orders.material, eventMesh.material, rightPage.geometry, ...leaves.map(({ shape }) => shape), printed, printedBack, paper, paperBack, picture].flat().forEach((item) => item.dispose());
    renderer.dispose();
    renderer.domElement.remove();
  };
}
