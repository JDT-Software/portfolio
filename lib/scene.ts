import * as THREE from "three";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { TUISWYS } from "./data";
import { BELT, COMPONENTS, EVENT_SIZE, callback, event, record, ripples, sparks, view } from "./pipeline";
import { MOST_BOXES, inboundBoxes, inboundRipples, list, lookup } from "./inbound";
import { CHOMPER, DOTS, chompAt, chomper, leftOf } from "./chomper";
import { buildRobot, holdWave, playRobot } from "./robot";
import { GATES, STATIONS, gates, letter, order, orderRipples, orderSparks, pdf, saved } from "./order";
import { BLOCKS, FORMATIONS, HINGE, TRUCKS, foldCover, seeded } from "./formations";
import { BELTS, FRUIT, LANES, LIFE, SCANNER, SPACING, SPEED, TRUCK_X, journey, truckAt } from "./sorter";

const CELL = 0.3; // one grid cell, in world units
const FADED = new THREE.Color("#8d99ae"); // a skipped stage
const EVENT = new THREE.Color("#fca311");

/** Where each shape sits and how it is turned: side (-1 left, 1 right), tilt, turn, size. */
const POSES: Record<string, { side: number; tilt: number; turn: number; size: number; sway: number }> = {
  chomper: { side: 1, tilt: 0.05, turn: -0.42, size: 0.8, sway: 0.12 },
  sorter: { side: -1, tilt: 0.5, turn: -0.5, size: 0.98, sway: 0.1 },
  book: { side: -1, tilt: 0.1, turn: 0.34, size: 1.1, sway: 0.06 },
  system: { side: 1, tilt: 0.615, turn: -Math.PI / 4, size: 0.92, sway: 0 },
  landscape: { side: 0, tilt: 0.24, turn: 0.3, size: 2.5, sway: 0.04 },
  pipeline: { side: 1, tilt: 0.615, turn: -Math.PI / 4, size: 0.9, sway: 0 },
  robot: { side: -1, tilt: 0.1, turn: 0.26, size: 1.12, sway: 0.08 },
};

/** Pixels to move a shape down on phones, where its blocks are not centred on its own middle. */
const LOWER: Record<string, number> = { landscape: 32, robot: -14 };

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

  // The dots that the dot-eater eats, and the bits it leaves when it is caught.
  const SPLINTERS = 12;
  const chalk = new THREE.MeshStandardMaterial({ roughness: 0.45, emissive: "#ffffff", emissiveIntensity: 0.06 });
  const crumbs = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL, CELL, CELL), chalk, DOTS + SPLINTERS);
  crumbs.frustumCulled = false;
  group.add(crumbs);
  const catcher = document.querySelector<HTMLElement>("[data-chomper]");

  function runChomper(dots: { x: number; size: number }[], built: number) {
    let n = 0;
    const put = (x: number, y: number, size: number, color: string) => {
      place.set((CHOMPER.x + x) * CELL, y * CELL, 0);
      crumbs.setMatrixAt(n, matrix.compose(place, none, scale.setScalar(Math.max(0.001, size * built))));
      crumbs.setColorAt(n++, tint.set(color));
    };
    dots.forEach(({ x, size }) => put(x, 0, 1.9 * size * chomper.dots, "#ffffff"));
    for (let i = 0; i < SPLINTERS; i++) {
      const angle = (i / SPLINTERS) * Math.PI * 2;
      const out = 1.5 + chomper.burst * (i % 2 ? 7 : 10);
      put(Math.cos(angle) * out, Math.sin(angle) * out, chomper.burst < 1 ? 1.5 * (1 - chomper.burst) : 0, i % 2 ? "#ffffff" : "#fca311");
    }
    crumbs.instanceMatrix.needsUpdate = true;
    if (crumbs.instanceColor) crumbs.instanceColor.needsUpdate = true;
  }

  /** Lays the button over the dot-eater, wherever it is on the screen. */
  function placeCatcher(here: boolean) {
    if (!catcher) return;
    catcher.style.visibility = here ? "visible" : "hidden";
    if (!here) return;
    const at = (y: number) => {
      place.set(CHOMPER.x * CELL, y * CELL, 0).applyMatrix4(group.matrixWorld).project(camera);
      return [((place.x + 1) / 2) * width, ((1 - place.y) / 2) * height];
    };
    const [x, y] = at(0);
    const reach = y - at(CHOMPER.radius)[1];
    catcher.style.width = catcher.style.height = `${reach * 2}px`;
    catcher.style.transform = `translate(${x - reach}px, ${y - reach}px)`;
  }

  // Everything that moves on the packhouse line. lib/sorter.ts says where the fruit is.
  const line = new THREE.Group();
  group.add(line);
  const peel = new THREE.MeshStandardMaterial({ color: "#fca311", roughness: 0.5 });
  const skin = new THREE.MeshStandardMaterial({ color: "#7a3d06", roughness: 0.9 });
  const plain = new THREE.MeshBasicMaterial();
  const slat = new THREE.MeshStandardMaterial({ color: "#e5e5e5", roughness: 0.6 });
  const beamLight = new THREE.MeshBasicMaterial({ color: "#fca311", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const ball = new THREE.IcosahedronGeometry(0.5, 3);
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const BITS = 7;
  const SLATS = 3; // cells from one to the next
  const many = (shape: THREE.BufferGeometry, material: THREE.Material, most: number, shadow = false) => {
    const mesh = new THREE.InstancedMesh(shape, material, most);
    mesh.frustumCulled = false;
    mesh.castShadow = shadow;
    line.add(mesh);
    return mesh;
  };
  const fruit = many(ball, peel, FRUIT.length, true);
  const marks = many(ball, skin, FRUIT.length * 4); // the stem, and bruises on faulty fruit
  const data = many(unit, peel, FRUIT.length, true);
  const tape = many(unit, slat, FRUIT.length); // the strip that makes each block of data a box
  const PUFFS = 5;
  const bits = many(unit, plain, FRUIT.length * BITS + TRUCKS.length * PUFFS);
  const paint = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.05 });
  const trucks = many(unit, paint, TRUCKS.reduce((sum, cells) => sum + cells.length, 0), true);
  TRUCKS.flat().forEach(([, , , [red, green, blue]], i) => trucks.setColorAt(i, new THREE.Color(red, green, blue)));
  const tyre = new THREE.CylinderGeometry(1.15, 1.15, 0.9, 20).rotateX(Math.PI / 2);
  const wheels = many(tyre, new THREE.MeshStandardMaterial({ color: "#000000", roughness: 0.7 }), TRUCKS.length * 4, true);
  const hubs = many(unit, slat, TRUCKS.length * 4); // square, so you can see the wheels turn
  const brackets = many(unit, plain, FRUIT.length * 24);
  const slats = many(unit, slat, 40);
  const beam = new THREE.Mesh(unit, beamLight);
  beam.position.set(SCANNER, 3.6, 0);
  beam.scale.set(0.35, 6, 7);
  line.add(beam);
  line.scale.set(-CELL, CELL, CELL); // mirrored, like the shape it belongs to
  const MARKS = [[0, 1, 0], [0.8, 0.1, 0.6], [-0.5, -0.4, 0.77], [-0.6, 0.3, 0.74]].map(([x, y, z]) => new THREE.Vector3(x, y, z).normalize());
  const CORNERS = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x, y, z])));

  /** Draws the line at this moment. How far the shape is built, 0 to 1, sets the size of everything on it. */
  function runLine(time: number, built: number) {
    let [b, m, k] = [0, 0, 0];
    let flash = 0;
    let alarm = 0;
    FRUIT.forEach(({ fault, size }, i) => {
      const age = (time + (FRUIT.length - i) * SPACING) % LIFE;
      const { x, y, z, show, roll, digital, sinceScan } = journey(i, age);
      const full = size * show * built;
      const square = smooth(digital);
      turn.setFromAxisAngle(rollAxis, -roll);
      const pop = 1 + Math.sin(digital * Math.PI) * 0.35;
      place.set(x, y, z);
      fruit.setMatrixAt(i, matrix.compose(place, turn, scale.setScalar(Math.max(0.001, full * (1 - square)))));
      data.setMatrixAt(i, matrix.compose(place, none, scale.setScalar(Math.max(0.001, full * square * 0.88 * pop))));
      tape.setMatrixAt(i, matrix.compose(place, none, scale.set(1.02, 1.02, 0.2).multiplyScalar(Math.max(0.001, full * square * 0.88 * pop))));

      if (square < 0.5) {
        MARKS.slice(0, fault ? 4 : 1).forEach((mark, n) => {
          const wide = full * (n === 0 ? 0.14 : 0.2 + n * 0.04);
          spot.copy(mark).applyQuaternion(turn).multiplyScalar(full * (n === 0 ? 0.48 : 0.41)).add(place);
          marks.setMatrixAt(m++, matrix.compose(spot, none, scale.setScalar(Math.max(0.001, wide))));
        });
      }

      // The scanner's view: brackets close in on the fruit, then show the verdict.
      const lock = gsap.utils.clamp(0, 1, (sinceScan + 0.95) / 0.5);
      const leave = gsap.utils.clamp(0, 1, ((fault ? 1.1 : 0.45) - sinceScan) / 0.2);
      if (lock > 0 && leave > 0 && age > 1.1) {
        const half = (size / 2 + 0.35 + (1 - smooth(lock)) * 1.6) * built;
        const length = half * 0.6;
        tint.set(sinceScan < 0 ? "#ffffff" : fault ? "#e5383b" : "#fca311");
        CORNERS.forEach((corner) => [0, 1, 2].forEach((axis) => {
          spot.set(corner[0] * half, corner[1] * half, corner[2] * half).add(place);
          spot.setComponent(axis, spot.getComponent(axis) - (corner[axis] * length) / 2);
          scale.setScalar(0.2 * lock * leave * built).setComponent(axis, length);
          brackets.setMatrixAt(k, matrix.compose(spot, none, scale));
          brackets.setColorAt(k++, tint);
        }));
      }

      // What the scanner learned flies out of its top.
      if (sinceScan > 0 && sinceScan < 1.1) {
        const t = sinceScan / 1.1;
        for (let n = 0; n < BITS; n++) {
          const angle = n * 2.4 + i;
          const out = 0.6 + t * (2 + (n % 3));
          spot.set(SCANNER + Math.cos(angle) * out, 9 + (7 + (n % 4) * 1.6) * t * (1.5 - t), Math.sin(angle) * out);
          bits.setMatrixAt(b, matrix.compose(spot, none, scale.setScalar(0.65 * (1 - t) * built)));
          bits.setColorAt(b++, tint.set(fault ? "#e5383b" : n % 2 ? "#ffffff" : "#fca311"));
        }
      }
      const near = Math.max(0, 1 - Math.abs(sinceScan) / 0.3);
      flash = Math.max(flash, near);
      if (fault) alarm = Math.max(alarm, near);
    });

    let c = 0;
    TRUCKS.forEach((cells, lane) => {
      const { x, y, leaving } = truckAt(lane, time);
      const middle = TRUCK_X + x;
      const { z } = LANES[lane];
      cells.forEach(([cx, cy, cz]) => {
        place.set(middle + cx, cy + y, z + cz);
        trucks.setMatrixAt(c++, matrix.compose(place, none, scale.setScalar(Math.max(0.001, 0.92 * built))));
      });
      turn.setFromAxisAngle(rollAxis, -x / 1.15);
      [-2, 4.6].forEach((wx, axle) => [-3.2, 3.2].forEach((wz, side) => {
        const w = lane * 4 + axle * 2 + side;
        place.set(middle + wx, -4, z + wz);
        wheels.setMatrixAt(w, matrix.compose(place, turn, scale.setScalar(Math.max(0.001, built))));
        place.z += Math.sign(wz) * 0.3;
        hubs.setMatrixAt(w, matrix.compose(place, turn, scale.set(0.9, 0.9, 0.5).multiplyScalar(Math.max(0.001, built))));
      }));
      // Exhaust, left hanging where the truck set off.
      if (leaving > 0) {
        for (let n = 0; n < PUFFS; n++) {
          const t = gsap.utils.clamp(0, 1, leaving * 1.6 - n * 0.14);
          if (t === 0 || t === 1) continue;
          spot.set(TRUCK_X - 4 + n * 1.6, -4 + t * 3, z + (n % 2 ? 1 : -1));
          bits.setMatrixAt(b, matrix.compose(spot, none, scale.setScalar(1.3 * Math.sin(t * Math.PI) * built)));
          bits.setColorAt(b++, tint.set("#e5e5e5"));
        }
      }
    });

    let s = 0;
    BELTS.forEach(({ from: [ax, az], to: [bx, bz] }) => {
      const length = Math.hypot(bx - ax, bz - az);
      const alongX = az === bz;
      for (let at = (time * SPEED) % SLATS; at < length; at += SLATS) {
        const edge = Math.min(1, at, length - at); // slides under at both ends
        place.set(mix(ax, bx, at / length), 0.5, mix(az, bz, at / length));
        slats.setMatrixAt(s++, matrix.compose(place, none, scale.set(alongX ? 0.3 : 2.9, 0.16, alongX ? 2.9 : 0.3).multiplyScalar(Math.max(0.001, edge * built))));
      }
    });

    marks.count = m;
    bits.count = b;
    brackets.count = k;
    slats.count = s;
    [fruit, marks, data, tape, bits, brackets, trucks, wheels, hubs, slats].forEach((mesh) => { mesh.instanceMatrix.needsUpdate = true; });
    [bits, brackets].forEach(({ instanceColor }) => { if (instanceColor) instanceColor.needsUpdate = true; });
    beamLight.color.set(alarm > 0 ? "#e5383b" : "#fca311");
    beamLight.opacity = (0.16 + flash * 0.26) * built;
  }

  // What moves along the two flows: cubes, a letter, the beam that calls back, and small bits that fly.
  const show = new THREE.Group();
  show.scale.setScalar(CELL);
  group.add(show);
  const SHARDS = 14;
  const FETCHED = 10;
  const ARM = 5; // blocks in the arm of a barrier
  const WHITE = new THREE.Color("#ffffff");
  const SKY = new THREE.Color("#7fa4e8");
  const shiny = new THREE.MeshStandardMaterial({ roughness: 0.35, emissive: "#ffffff", emissiveIntensity: 0.06 });
  const FLOWS = {
    pipeline: { cubes: [event, record], colors: [EVENT, EVENT], to: [0, 8, COMPONENTS.capture.place[1]], from: [COMPONENTS.erp.place[0], 8, COMPONENTS.erp.place[1]], call: callback, sparks, ripples, sheets: [], gates: [], boxes: () => [] },
    inverse: {
      cubes: [list], colors: [EVENT], to: [COMPONENTS.transform.place[0], 14, COMPONENTS.transform.place[1]], from: [COMPONENTS.database.place[0], 3, COMPONENTS.database.place[1]], call: lookup,
      sparks: [], ripples: inboundRipples, sheets: [], gates: [], boxes: inboundBoxes,
    },
    system: {
      cubes: [order, ...saved], colors: [EVENT, EVENT, SKY, WHITE], to: [0, 0, 0], from: [0, 0, 1], call: { reach: 0, fetched: 0 }, sparks: orderSparks, ripples: orderRipples,
      sheets: [{ sheet: letter, wide: 3.2, tall: 2.1, mark: 0 }, { sheet: pdf, wide: 2.6, tall: 3.5, mark: 0.9 }], gates, boxes: () => [],
    },
  };
  const cubes = new THREE.InstancedMesh(unit, shiny, 8 + MOST_BOXES);
  cubes.castShadow = true;
  const extras = new THREE.InstancedMesh(unit, plain, orderSparks.length * SHARDS + FETCHED + GATES.length * (ARM + 1));
  const callbackLight = new THREE.MeshBasicMaterial({ color: "#7fa4e8", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const callbackBeam = new THREE.Mesh(unit, callbackLight);
  [cubes, extras].forEach((mesh) => { mesh.frustumCulled = false; });
  show.add(cubes, extras, callbackBeam);

  /** Draws one flow at this moment. */
  function runShow(flow: (typeof FLOWS)[keyof typeof FLOWS], built: number) {
    let c = 0;
    flow.cubes.forEach(({ x, y, z, size, faded, squash }, i) => {
      const full = Math.max(0.001, size * built * EVENT_SIZE);
      place.set(x, y + (full * (1 - squash)) / 2, z);
      cubes.setMatrixAt(c, matrix.compose(place, none, scale.set(full * (1 + squash * 0.5), full * (1 - squash), full * (1 + squash * 0.5))));
      cubes.setColorAt(c++, tint.lerpColors(flow.colors[i], FADED, faded));
    });
    // A letter or a page: a flat sheet with an orange mark on both sides.
    flow.sheets.forEach(({ sheet: { x, y, z, size, spin }, wide, tall, mark }) => {
      const full = size * built;
      if (full <= 0.01) return;
      turn.setFromAxisAngle(upright, spin * Math.PI * 2);
      place.set(x, y + (tall / 2) * full, z);
      cubes.setMatrixAt(c, matrix.compose(place, turn, scale.set(wide, tall, 0.5).multiplyScalar(full)));
      cubes.setColorAt(c++, WHITE);
      place.y += mark * full;
      cubes.setMatrixAt(c, matrix.compose(place, turn, scale.set(mark ? 1.6 : 0.7, 0.7, 0.7).multiplyScalar(full)));
      cubes.setColorAt(c++, EVENT);
    });
    flow.boxes().forEach(({ x, y, z, w, h, d, color, faded }) => {
      place.set(x, y + (h * built) / 2, z);
      cubes.setMatrixAt(c, matrix.compose(place, none, scale.set(w, h, d).multiplyScalar(Math.max(0.001, built))));
      cubes.setColorAt(c++, tint.set(color).lerp(FADED, faded));
    });
    cubes.count = c;

    let n = 0;
    const extra = (size: number, color: string) => {
      if (size <= 0.01) return;
      extras.setMatrixAt(n, matrix.compose(spot, none, scale.setScalar(size * built)));
      extras.setColorAt(n++, tint.set(color));
    };

    // The call back to where it came from: a beam, and the answer coming along it.
    const { to, from, call } = flow;
    beamTo.fromArray(to);
    beamFrom.fromArray(from);
    const length = beamTo.distanceTo(beamFrom) * call.reach;
    callbackBeam.visible = length > 0.1;
    callbackBeam.position.lerpVectors(beamTo, beamFrom, call.reach / 2);
    callbackBeam.quaternion.setFromUnitVectors(sideways, spot.subVectors(beamFrom, beamTo).normalize());
    callbackBeam.scale.set(Math.max(0.01, length), 0.7, 0.7);
    callbackLight.opacity = 0.75 * built;
    for (let k = 0; k < FETCHED; k++) {
      const t = call.fetched * 1.6 - (k / FETCHED) * 0.6; // one after the other
      if (t <= 0 || t >= 1) continue;
      spot.lerpVectors(beamFrom, beamTo, Math.min(1, t / 0.85));
      if (flow.cubes[0] === event) spot.y = mix(spot.y, BELT + 1, Math.max(0, (t - 0.85) / 0.15)); // the last stretch drops into the event
      extra(0.95, k % 2 ? "#ffffff" : "#fca311");
    }

    // The barriers: a striped arm that lifts, and a light on the post that comes on.
    flow.gates.forEach(({ open }, i) => {
      const angle = open * 1.35;
      for (let k = 0; k < ARM; k++) {
        const out = 0.8 + k * 0.85;
        spot.set(GATES[i], 1.6 + Math.sin(angle) * out, -2 + Math.cos(angle) * out);
        extra(0.8, k % 2 ? "#ffffff" : "#fca311");
      }
      spot.set(GATES[i], 4.4, -2);
      extra(0.8 + open * 0.5, open > 0.5 ? "#7fa4e8" : "#8d99ae");
    });

    flow.sparks.forEach(({ x, y, z, t }) => {
      if (t >= 1) return;
      for (let k = 0; k < SHARDS; k++) {
        const angle = k * 2.4;
        const rise = 1 - (2 * (k + 0.5)) / SHARDS; // spread evenly over a ball
        const out = t * (6 + (k % 3) * 2);
        const flat = Math.sqrt(1 - rise * rise) * out;
        spot.set(x + Math.cos(angle) * flat, y + rise * out + 3 * t - 7 * t * t, z + Math.sin(angle) * flat);
        extra(0.9 * (1 - t), k % 2 ? "#ffffff" : "#fca311");
      }
    });

    extras.count = n;
    [cubes, extras].forEach(({ instanceMatrix, instanceColor }) => {
      instanceMatrix.needsUpdate = true;
      if (instanceColor) instanceColor.needsUpdate = true;
    });
  }

  const loader = new THREE.TextureLoader();
  const print = (texture: THREE.Texture) => Object.assign(texture, { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 });
  // The workbook's pages. Each leaf has a cover on its front. The site is printed across
  // the last spread: its right half lies on the right-hand page, its left half on the
  // back of the last leaf, mirrored because that side is seen from behind.
  const picture = print(loader.load(TUISWYS.screenshot, () => { leftHalf.needsUpdate = true; }));
  const leftHalf = picture.clone();
  leftHalf.repeat.x = -0.5;
  leftHalf.offset.x = 0.5;
  const covers = TUISWYS.pages.map((page) => print(loader.load(page)));
  const PAGE = { width: 16.5, height: 20, columns: 14 };
  const book = new THREE.Group();
  group.add(book);
  const pageShape = (uv: (across: number) => number) => {
    const shape = new THREE.PlaneGeometry(PAGE.width, PAGE.height, PAGE.columns, 1);
    const { uv: map } = shape.attributes;
    for (let i = 0; i < map.count; i++) map.setX(i, uv(map.getX(i)));
    return shape;
  };
  const printed = new THREE.MeshBasicMaterial({ map: picture, transparent: true, fog: false });
  const printedBack = new THREE.MeshBasicMaterial({ map: leftHalf, transparent: true, fog: false, side: THREE.BackSide });
  const fronts = covers.map((map) => new THREE.MeshBasicMaterial({ map, transparent: true, fog: false }));
  const paperBack = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, fog: false, side: THREE.BackSide });
  const rightPage = new THREE.Mesh(pageShape((across) => 0.5 + across / 2), printed);
  rightPage.position.set(PAGE.width / 2, -0.5, 0.6);
  book.add(rightPage);
  const leaves = fronts.map((front, k) => {
    const last = k === fronts.length - 1;
    const shape = pageShape((across) => across);
    const leaf = new THREE.Group();
    leaf.add(new THREE.Mesh(shape, front), new THREE.Mesh(shape, last ? printedBack : paperBack));
    book.add(leaf);
    return { leaf, shape, depth: (fronts.length - 1) * 0.06 - k * 0.12, turned: 0 }; // turned: 0 on the right, 1 on the left
  });
  book.scale.setScalar(CELL);

  /** Lays every leaf where it belongs, curled while it turns. */
  function turnPages() {
    leaves.forEach(({ shape, depth, turned }) => {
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

  const arm = buildRobot();
  group.add(arm.root);

  // Every block gets its own start delay, detour and spin.
  const random = seeded(7);
  const own = Array.from({ length: BLOCKS }, () => {
    const out = new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize();
    return { delay: random(), out, far: 2 + random() * 5, axis: new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize() };
  });

  /* ---- Size ---- */
  let halfWidth = 1;
  let narrow = false;
  let rooms: number[] = []; // on phones, the pixels each section keeps free above its words
  let bar = 0; // the height of the menu at the top, on phones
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
    bar = document.querySelector(".site-nav")?.clientHeight ?? 0;
    rooms = [...document.querySelectorAll("[data-shape]")].map((stop) => parseFloat(getComputedStyle(stop).paddingTop) || 0);
    rail = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--rail")) || 0) / width;
  };
  const watcher = new ResizeObserver(resize);
  watcher.observe(root);
  resize();

  /* ---- What GSAP drives: stage follows the scroll, built 0 to 1 is the opening ---- */
  const state = { stage: 0, built: 0, open: 0, dim: 0 }; // open: the front cover of the book. dim: how far the landscape has sunk behind text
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
    if (calm) { state.built = 1; state.open = 1; gsap.set(leaves, { turned: 1 }); holdWave(); return; }

    // The book opens by itself once it is in place, stopping at each page long enough to see it.
    const LOOK = 1;
    const reading = gsap.timeline({ paused: true, defaults: { duration: 0.8, ease: "power2.inOut" } });
    reading.fromTo(state, { open: 0 }, { open: 1, duration: 1 }, 0.3);
    leaves.forEach((leaf) => reading.fromTo(leaf, { turned: 0 }, { turned: 1 }, `>${LOOK}`));
    ScrollTrigger.create({ trigger: "[data-shape=book]", start: "top 22%", end: "bottom 40%", onToggle: ({ isActive }) => (isActive ? reading.play() : reading.pause()) });
    // Out of sight it closes again, ready for the next visit.
    ScrollTrigger.create({ trigger: "[data-shape=book]", start: "top bottom", end: "bottom top", onToggle: ({ isActive }) => { if (!isActive) reading.pause(0); } });

    // The arm works while it is on screen, and starts again on the next visit.
    // Not onToggle: the page ends here, and at the very bottom a trigger already counts as passed.
    const working = playRobot();
    ScrollTrigger.create({ trigger: "[data-shape=robot]", start: "top 22%", onEnter: () => { working.play(); }, onLeaveBack: () => { working.pause(); } });
    ScrollTrigger.create({ trigger: "[data-shape=robot]", start: "top bottom", onLeaveBack: () => { working.pause(0); } });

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
  const rollAxis = new THREE.Vector3(0, 0, 1);
  const spot = new THREE.Vector3();
  const beamTo = new THREE.Vector3();
  const beamFrom = new THREE.Vector3();
  const sideways = new THREE.Vector3(1, 0, 0);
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
    const cover = (1 - state.open) * Math.PI;

    // Behind text the landscape sinks into haze, and clears again once the text has
    // passed. On phones the text has its own ground, so it stays clear.
    const hazy = narrow ? 0 : state.dim * wave;
    haze.near = mix(27, -44, hazy);
    haze.far = mix(46, 28, hazy);

    const shape = near(state.stage, "system") > 0 ? "system" : "pipeline";
    const flow = shape === "pipeline" && view.inverse ? "inverse" : shape;
    const steady = near(state.stage, shape);
    const thumps = steady > 0 ? FLOWS[flow].ripples.filter(({ t }) => t < 1) : [];
    const eating = near(state.stage, "chomper");
    const { mouth, dots } = chompAt(calm ? 0.33 : time); // calm: mouth open, about to eat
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
      let [ay, by] = [a.positions[n + 1], b.positions[n + 1]];
      if (view.swap > 0) {
        // The two end buildings trade places for the inverse flow: one goes high, the other higher.
        const over = Math.sin(view.swap * Math.PI);
        if (a.name === "pipeline" && Math.abs(ax) > 20) { ay += over * (ax < 0 ? 24 : 12); ax *= 1 - 2 * view.swap; }
        if (b.name === "pipeline" && Math.abs(bx) > 20) { by += over * (bx < 0 ? 24 : 12); bx *= 1 - 2 * view.swap; }
      }
      place.set(
        mix(ax, bx, t) * CELL + out.x * far * loose,
        mix(ay, by, t) * CELL + out.y * far * loose,
        mix(az, bz, t) * CELL + out.z * far * loose,
      );
      let tall = 1;
      if (wave > 0) {
        const swell = Math.sin(place.x * 0.9 + time * 0.9) * Math.cos(place.z * 0.8 - time * 0.6) + 1;
        place.y += swell * 0.55 * wave;
        tall = 1 + swell * 1.6 * wave;
      }
      if (thumps.length) {
        // Rings run out through the floor from wherever an event has landed.
        const [cx, cz] = [place.x / CELL, place.z / CELL];
        for (const { x, z, force, t: age } of thumps) {
          const off = Math.abs(Math.hypot(cx - x, cz - z) - age * 9);
          if (off < 2.4) place.y += (1 - off / 2.4) * (1 - age) * force * 0.9 * CELL * steady;
        }
      }
      turn.setFromAxisAngle(axis, loose * 2.4);
      if (hinged) turn.multiply(swing.setFromAxisAngle(upright, cover * hinged));
      scale.set(1, tall, 1);
      if (a.name === "chomper") {
        // Blocks in the open mouth are missing. They grow back as they leave for the next shape.
        const whole = leftOf(ax - CHOMPER.x, ay, mouth * opening) * chomper.size;
        scale.multiplyScalar(Math.max(0.001, mix(whole, 1, Math.min(1, t * 4))));
      }
      matrix.compose(place, turn, scale);
      blocks.setMatrixAt(i, matrix);
      for (let c = 0; c < 3; c++) colors[n + c] = mix(a.colors[n + c], b.colors[n + c], t);
    }
    blocks.instanceMatrix.needsUpdate = true;
    blocks.instanceColor!.needsUpdate = true;

    // The whole shape moves across the page between sections.
    const free = 1 - steady; // both flows are seen from one fixed angle
    const p = POSES[a.name];
    const q = POSES[b.name];
    const t = smooth(travel);
    const pixel = (2 * halfWidth) / width; // one screen pixel, in world units
    const small = Math.min((halfWidth * 1.8) / 13, ((rooms[1] ?? 0) - bar) * pixel * 0.115); // phones: as big as the room allows
    const tiny = (32 * pixel) / (CHOMPER.radius * CELL * POSES.chomper.size); // the dot-eater is 64 pixels tall there
    const fit = narrow ? (a.name === "chomper" ? mix(tiny, small, t) : small) : Math.min(1.12, (halfWidth * (1 - rail)) / 14);
    // Phones: in the middle of the room between the menu and the words.
    const middle = (bar + mix(rooms[from] ?? 0, rooms[from + 1] ?? 0, t)) / 2 + mix(LOWER[a.name] ?? 0, LOWER[b.name] ?? 0, t);
    const raised = (1 - (2 * middle) / height) * (halfWidth / camera.aspect);
    group.position.set(narrow ? 0 : (mix(p.side, q.side, t) * 0.45 * (1 - rail) - rail * (1 - wave)) * halfWidth, narrow ? raised : mix(0, -5.2, wave), 0);
    group.rotation.set(
      mix(p.tilt, q.tilt, t) + pointer.y * 0.12 * free,
      mix(p.turn, q.turn, t) * (narrow ? mix(1, 0.7, free) : 1) + Math.sin(time * 0.5) * mix(p.sway, q.sway, t) + pointer.x * 0.22 * free,
      0,
    );
    group.scale.setScalar(mix(p.size, q.size, t) * fit);
    glow.position.set(pointer.x * halfWidth, -pointer.y * 8, 9);

    const shown = near(state.stage, "book");
    book.visible = shown > 0;
    if (shown > 0) {
      turnPages();
      [printed, printedBack, paperBack, ...fronts].forEach((side) => { side.opacity = shown; });
    }

    crumbs.visible = eating > 0;
    if (eating > 0) runChomper(dots, eating * state.built ** 6); // the dots come last, once the blocks have landed

    const greeting = near(state.stage, "robot");
    arm.root.visible = greeting > 0;
    if (greeting > 0) {
      arm.pose();
      arm.root.scale.setScalar(CELL * greeting);
    }

    const sorting = near(state.stage, "sorter");
    line.visible = sorting > 0;
    if (sorting > 0) runLine(time, sorting);

    show.visible = steady > 0;
    if (steady > 0) runShow(FLOWS[flow], steady);

    // The near end of the line looks bigger, so the whole line moves over to make room for it.
    group.position.x -= 0.5 * steady;
    group.position.y += (narrow ? 0 : shape === "system" ? -1.6 : 0.9) * steady; // into the gap in the section names
    if (narrow) group.scale.multiplyScalar(mix(1, 0.98, steady));

    group.updateMatrixWorld();
    placeCatcher(eating > 0.9 && state.built > 0.95);
    const crowded = narrow && (rooms[1] ?? 0) - bar < 150; // a phone on its side: no room for names, and the step below says them
    labels.forEach((label) => {
      const { group: owner, label: key } = label.dataset as { group: string; label: string };
      const visible = owner === shape && !crowded ? steady : 0;
      label.style.opacity = String(visible);
      if (!visible) return;
      const { place: [x, z], height: tall } = (shape === "system" ? STATIONS : COMPONENTS as Record<string, typeof STATIONS.api>)[key as "api"];
      // Some names go in front of their station, so that neighbours never touch.
      const front = ["queue", "log", "dispatch", "database", "shop", "api", "customer"].includes(key);
      const lift = key === "capture" ? (narrow ? 5 : 1.5) : key === "erp" ? 2.5 * view.swap : 0; // folders land on the ERP's roof
      const turned = key === "erp" || key === "scp" ? 1 - 2 * view.swap : 1; // these two trade places
      place.set(x * turned, front ? -2 : tall + 3 + lift, front ? z + 4 : z);
      place.multiplyScalar(CELL).applyMatrix4(group.matrixWorld).project(camera);
      label.style.transform = `translate(${((place.x + 1) / 2) * width}px, ${((1 - place.y) / 2) * height}px) translate(${front || (narrow && key === "capture") ? -75 : -50}%, 0)`;
    });

    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(draw);

  return () => {
    renderer.setAnimationLoop(null);
    media.revert();
    watcher.disconnect();
    [cube, crumbs.geometry, chalk, ball, unit, tyre, paint, wheels.material, peel, skin, plain, slat, beamLight, blocks.material, shiny, callbackLight, rightPage.geometry, ...leaves.map(({ shape }) => shape), printed, printedBack, paperBack, ...fronts, picture, leftHalf, ...covers].flat().forEach((item) => item.dispose());
    arm.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
