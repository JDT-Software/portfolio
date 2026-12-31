import * as THREE from "three";
import { gsap } from "gsap";

/** The robot arm at the end of the page: it stamps an envelope, posts it, and waves. All in grid cells. */
export const GROUND = -12.5;
export const POSTBOX = { x: -11, width: 9, bottom: -9, height: 6, depth: 7 };
export const ROOF = POSTBOX.bottom + POSTBOX.height - 0.5;
export const DESK = { x: 10, front: 3 }; // steps up by one block towards the back
export const MAIL = { width: 5.4, height: 3.6, thick: 0.3 };
const ON_DESK = { y: GROUND + 2.5 + DESK.front + 0.2, back: -Math.PI / 4 }; // lies on the steps, facing the reader

const SHOULDER = GROUND + 5;
const UPPER = 9;
const FORE = 8;
const HAND = 3.6; // from the wrist to the fingertips
const HELD = 1.2; // how far below the fingertips the envelope's middle hangs

// Heights are for the wrist, above the shoulder.
const PRESS = ON_DESK.y + HAND - SHOULDER + 0.1;
const TAKE = ON_DESK.y + HELD + HAND - SHOULDER;
const POST = 9.6;
const LEFT = -Math.PI; // turning from the desk to the mailbox goes past the front
const START = { yaw: 0, reach: 8, height: 8, pitch: 0, swing: 0, turn: 0, grip: 0.4, size: 0, stamped: 0, jump: 0, held: 0, drop: 0, sway: 0, flag: 0 };

/** What the scene shows right now. Angles are in radians; pitch 0 points the hand down, π up. The rest run from 0 to 1. */
export const robot = { ...START };

/** For people who asked for less motion: a still picture, hand in the air and an envelope on the desk. */
export const holdWave = () => Object.assign(robot, START, { yaw: -0.3, reach: 4.5, height: 12.5, pitch: Math.PI, turn: 1, grip: 1, size: 1, stamped: 1 });

/** Stamp, take, post, wave. Paused: the scene plays it while the arm is on screen. */
export function playRobot() {
  return gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.3, defaults: { ease: "power2.inOut", duration: 0.5 } })
    .set(robot, { ...START })
    .to(robot, { size: 1, duration: 0.4, ease: "back.out(2)" }, 0.1)
    .to(robot, { reach: DESK.x, height: 9.5, grip: 0 }, 0.3)
    .to(robot, { height: 10.5, duration: 0.3, ease: "power2.out" }) // winds up
    .to(robot, { height: PRESS, duration: 0.13, ease: "power3.in" })
    .addLabel("stamp")
    .set(robot, { stamped: 1 })
    .to(robot, { jump: 1, duration: 0.1, yoyo: true, repeat: 1, ease: "power2.out" }, "<")
    .to(robot, { height: TAKE + 0.5, grip: 1, duration: 0.45 }) // only just clear, so taking it never looks like a second stamp
    .to(robot, { height: TAKE, duration: 0.25, ease: "sine.inOut" })
    .to(robot, { grip: 0, duration: 0.2 })
    .addLabel("take")
    .to(robot, { held: 1, duration: 0.45 }, "take")
    .to(robot, { height: 11, duration: 0.6 }, "take")
    .addLabel("carry", ">-0.15")
    .to(robot, { yaw: LEFT, duration: 1.4 }, "carry")
    .to(robot, { reach: 8, duration: 0.7, ease: "sine.inOut" }, "carry")
    .to(robot, { reach: -POSTBOX.x, duration: 0.7, ease: "sine.inOut" }, "carry+=0.7")
    .to(robot, { sway: 1, duration: 0.45, ease: "sine.out" }, "carry") // the envelope trails behind, then settles
    .to(robot, { sway: 0, duration: 1.1, ease: "elastic.out(1, 0.35)" }, "carry+=1.05")
    .to(robot, { height: POST, duration: 0.45 }, "carry+=1.7")
    .addLabel("post")
    .to(robot, { grip: 1, duration: 0.15 }, "post")
    .to(robot, { drop: 1, duration: 0.35, ease: "power2.in" }, "post+=0.1")
    .set(robot, { size: 0 })
    .to(robot, { height: 11.5, duration: 0.4 }, "post+=0.3")
    .to(robot, { flag: 1, duration: 0.5, ease: "back.out(2.2)" }, "post+=0.5")
    .to(robot, { grip: 0, duration: 0.15, yoyo: true, repeat: 3 }, "post+=0.8") // claps for itself
    .addLabel("turn", "post+=1.4")
    .to(robot, { yaw: -0.3, reach: 4.5, height: 12.5, duration: 1.1 }, "turn")
    .to(robot, { pitch: Math.PI, turn: 1, duration: 0.8, ease: "back.out(1.3)" }, "turn+=0.5")
    .to(robot, { swing: -0.45, duration: 0.2, ease: "sine.inOut" })
    .addLabel("wave")
    .to(robot, { swing: 0.45, duration: 0.3, yoyo: true, repeat: 6, ease: "sine.inOut" })
    .to(robot, { swing: 0, duration: 0.2, ease: "sine.inOut" })
    .to(robot, { grip: 0.2, duration: 0.14, yoyo: true, repeat: 3 }, ">0.05")
    .to(robot, { flag: 0, duration: 0.4, ease: "power2.in" }, ">0.2")
    .to(robot, { yaw: 0, reach: START.reach, height: START.height, pitch: 0, turn: 0, grip: START.grip, duration: 0.8 }, "<");
}

/** The two angles that put the wrist at this reach and height, elbow up. */
export function bend(reach: number, height: number) {
  const far = Math.min(UPPER + FORE - 0.01, Math.hypot(reach, height));
  const shoulder = Math.atan2(height, reach) + Math.acos((UPPER ** 2 + far ** 2 - FORE ** 2) / (2 * UPPER * far));
  const elbow = Math.acos((UPPER ** 2 + FORE ** 2 - far ** 2) / (2 * UPPER * FORE)) - Math.PI;
  return { shoulder, elbow };
}

/** Builds the arm, the envelope and the flag. Call pose() before each frame. */
export function buildRobot() {
  const paint = (color: string, roughness = 0.45, metalness = 0.05) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const [orange, white, steel, dark, paper, line, light] = [paint("#fca311"), paint("#ffffff"), paint("#aab2c0", 0.35, 0.3), paint("#26375c", 0.5), paint("#ffffff", 0.8), paint("#aab2c0", 0.8), paint("#7fa4e8", 0.3)];
  light.emissive.set("#7fa4e8");
  const root = new THREE.Group();
  const joint = (parent: THREE.Object3D, x = 0, y = 0, z = 0) => {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  };
  const add = (parent: THREE.Object3D, shape: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(shape, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const drum = (top: number, low: number, tall: number) => new THREE.CylinderGeometry(top, low, tall, 40);
  /** A joint's axle, pointing at the reader. */
  const axle = (parent: THREE.Object3D, radius: number, wide: number) => {
    add(parent, drum(radius, radius, wide), dark).rotation.x = Math.PI / 2;
    add(parent, drum(radius * 0.62, radius * 0.62, wide + 0.4), white).rotation.x = Math.PI / 2;
    add(parent, drum(radius * 0.2, radius * 0.2, wide + 0.6), steel).rotation.x = Math.PI / 2;
  };
  /** A link along x: round at both ends and narrower at the far one. */
  const link = (parent: THREE.Object3D, long: number, near: number, end: number, thick: number) => {
    const slope = Math.acos((near - end) / long);
    const shape = new THREE.Shape();
    shape.absarc(0, 0, near, slope, Math.PI * 2 - slope, false);
    shape.absarc(long, 0, end, -slope, slope, false);
    shape.closePath();
    add(parent, new THREE.ExtrudeGeometry(shape, { depth: thick, bevelSize: 0.25, bevelThickness: 0.25, bevelSegments: 4, curveSegments: 24 }), orange, 0, 0, -thick / 2);
    // A dark inlay on each side.
    const inlay = new THREE.CapsuleGeometry(end * 0.42, long * 0.42, 6, 16);
    [-1, 1].forEach((side) => { const mesh = add(parent, inlay, dark, long * 0.52, 0, side * (thick / 2 + 0.2)); mesh.rotation.z = Math.PI / 2; mesh.scale.z = 0.25; });
  };

  add(root, drum(3.6, 4.1, 1.2), dark, 0, GROUND + 0.6);
  add(root, drum(2.9, 3.4, 1.4), white, 0, GROUND + 1.9);
  const yaw = joint(root, 0, SHOULDER);
  add(yaw, drum(2.2, 2.7, 2.2), orange, 0, -1.6);
  [-1, 1].forEach((side) => add(yaw, new THREE.BoxGeometry(2.6, 3, 0.8), orange, 0, -0.6, side * 1.75));
  const shoulder = joint(yaw);
  link(shoulder, UPPER, 1.65, 1.25, 1.5);
  axle(shoulder, 1.4, 4.6);
  const elbow = joint(shoulder, UPPER);
  link(elbow, FORE, 1.3, 0.8, 1.1);
  axle(elbow, 1.15, 2.6);
  const level = joint(elbow, FORE); // cancels both joints, and then the turn of the base, so the hand always faces the reader
  axle(level, 0.8, 2.1);
  const facing = joint(level);
  const hand = joint(facing);
  const wrist = joint(hand);
  add(wrist, drum(0.55, 0.55, 1.2), steel, 0, -0.8);
  add(wrist, drum(1, 1.2, 0.9), white, 0, -1.6);
  add(wrist, drum(1.22, 1.22, 0.22), light, 0, -2); // a ring that lights up
  add(wrist, new THREE.BoxGeometry(1.3, 0.5, 3.2), dark, 0, -2.3);
  const fingers = [-1, 1].map((side) => {
    const finger = joint(wrist, 0, -2.4);
    const bone = new THREE.CapsuleGeometry(0.42, 1, 8, 16);
    add(finger, bone, orange, 0, -0.45, side * 0.25).rotation.x = -side * 0.4;
    add(finger, bone, orange, 0, -1.0, side * 0.2).rotation.x = side * 0.3;
    return { finger, side };
  });
  const tip = joint(hand, 0, -HAND);

  // The envelope: its flap in thin lines, and the stamp it gets.
  const mail = joint(root);
  const sheet = add(mail, new THREE.BoxGeometry(MAIL.width, MAIL.height, MAIL.thick), paper);
  const corner = new THREE.Vector2(MAIL.width / 2, MAIL.height * 0.55);
  [-1, 1].forEach((side) => {
    const edge = add(mail, new THREE.BoxGeometry(corner.length(), 0.14, 0.06), line, (side * corner.x) / 2, MAIL.height / 2 - corner.y / 2, MAIL.thick / 2 + 0.02);
    edge.rotation.z = side * corner.angle();
  });
  const stamp = joint(mail, 0, -0.25, MAIL.thick / 2 + 0.06);
  add(stamp, drum(0.75, 0.75, 0.12), orange).rotation.x = Math.PI / 2;
  add(stamp, drum(0.4, 0.4, 0.16), paper).rotation.x = Math.PI / 2;

  const flag = joint(root, POSTBOX.x - POSTBOX.width / 2 - 0.4, POSTBOX.bottom + 2, 1);
  add(flag, new THREE.BoxGeometry(0.5, 5.6, 0.7), orange, 0, 2.6);
  add(flag, new THREE.BoxGeometry(0.5, 1.8, 2.4), orange, 0, 4.6, 1.2);

  const grabbed = new THREE.Vector3();
  return {
    root, tip, mail, sheet,
    pose() {
      const { reach, height, pitch, swing, turn, grip, size, stamped, jump, held, drop, sway } = robot;
      const angles = bend(reach, height);
      yaw.rotation.y = robot.yaw;
      shoulder.rotation.z = angles.shoulder;
      elbow.rotation.z = angles.elbow;
      level.rotation.z = -angles.shoulder - angles.elbow;
      facing.rotation.y = -robot.yaw;
      hand.rotation.z = pitch + swing;
      wrist.rotation.y = turn * (Math.PI / 2);
      fingers.forEach(({ finger, side }) => { finger.position.z = side * (0.22 + grip * 0.85); finger.rotation.x = -side * grip * 0.35; });
      light.emissiveIntensity = 0.4 + grip * 0.8;
      flag.rotation.x = (1 - robot.flag) * (Math.PI / 2);

      root.updateMatrixWorld();
      root.worldToLocal(tip.getWorldPosition(grabbed));
      mail.position.set(DESK.x, ON_DESK.y + jump * 0.6, 0).lerp(grabbed.setY(grabbed.y - HELD), held);
      if (drop > 0) mail.position.set(POSTBOX.x, THREE.MathUtils.lerp(SHOULDER + POST - HAND - HELD, POSTBOX.bottom + 1.6, drop), 0);
      mail.rotation.set(ON_DESK.back * (1 - held), 0, sway * 0.4);
      mail.scale.setScalar(Math.max(0.001, size));
      mail.visible = size > 0;
      stamp.visible = stamped > 0;
    },
    dispose() {
      root.traverse((item) => { if (item instanceof THREE.Mesh) item.geometry.dispose(); });
      [orange, white, steel, dark, paper, line, light].forEach((material) => material.dispose());
    },
  };
}
