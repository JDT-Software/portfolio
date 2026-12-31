import { afterEach, describe, expect, it } from "vitest";
import * as THREE from "three";
import { DESK, MAIL, POSTBOX, ROOF, bend, buildRobot, holdWave, playRobot, robot } from "./robot";

const arm = buildRobot();
const shows: ReturnType<typeof playRobot>[] = [];
const start = () => { const show = playRobot(); shows.push(show); return show; };
afterEach(() => { shows.splice(0).forEach((show) => show.kill()); });
const at = (part: THREE.Object3D) => {
  arm.pose();
  arm.root.updateMatrixWorld(true);
  return part.getWorldPosition(new THREE.Vector3());
};

describe("the robot arm", () => {
  it("can reach everywhere it is sent", () => {
    const show = start();
    for (let t = 0; t < show.duration(); t += 0.02) {
      show.time(t);
      const { shoulder, elbow } = bend(robot.reach, robot.height);
      expect(Math.hypot(robot.reach, robot.height)).toBeLessThan(17);
      expect(9 * Math.cos(shoulder) + 8 * Math.cos(shoulder + elbow)).toBeCloseTo(robot.reach);
      expect(9 * Math.sin(shoulder) + 8 * Math.sin(shoulder + elbow)).toBeCloseTo(robot.height);
    }
  });

  it("only stamps the envelope by touching it", () => {
    const show = start();
    show.time(show.labels.stamp - 0.05);
    expect(robot.stamped).toBe(0);
    show.time(show.labels.stamp);
    expect(at(arm.tip).distanceTo(at(arm.mail))).toBeLessThan(0.5);
    show.time(show.labels.stamp + 0.01);
    expect(robot.stamped).toBe(1);
  });

  it("stamps once a round", () => {
    const show = start();
    show.time(show.labels.stamp);
    const touch = robot.height;
    let [thumps, down] = [0, false];
    for (let t = 0; t < show.labels.take; t += 0.01) {
      show.time(t);
      const pressing = robot.grip < 0.1 && robot.height < touch + 0.3;
      if (pressing && !down) thumps++;
      down = pressing;
    }
    expect(thumps).toBe(1);
  });

  it("carries the envelope in its fingers, over the mailbox and never through it", () => {
    const show = start();
    for (let t = show.labels.carry; t < show.labels.post; t += 0.02) {
      show.time(t);
      const mail = at(arm.mail);
      expect(at(arm.tip).distanceTo(mail)).toBeLessThan(MAIL.height / 2);
      if (Math.abs(mail.x - POSTBOX.x) > 0.6 && mail.x < POSTBOX.x + POSTBOX.width / 2 + 3) expect(mail.y - MAIL.height / 2).toBeGreaterThan(ROOF);
    }
  });

  it("drops it straight through the slot, without a jump", () => {
    const show = start();
    show.time(show.labels.post + 0.09);
    const before = at(arm.mail);
    show.time(show.labels.post + 0.12);
    expect(at(arm.mail).distanceTo(before)).toBeLessThan(0.3);
    expect(before.x).toBeCloseTo(POSTBOX.x);
    expect(before.z).toBeCloseTo(0);
    show.time(show.labels.post + 0.44);
    expect(at(arm.mail).y + MAIL.height / 2).toBeLessThan(ROOF);
  });

  it("waves from side to side with its hand in the air", () => {
    const show = start();
    const xs: number[] = [];
    for (let t = show.labels.wave; t < show.labels.wave + 1.8; t += 0.05) {
      show.time(t);
      const { x, y } = at(arm.tip);
      expect(y).toBeGreaterThan(6);
      xs.push(x);
    }
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(2);
  });

  it("ends each round as it began, so the loop never jumps", () => {
    const show = start();
    show.time(show.duration());
    expect(robot).toMatchObject({ size: 0, flag: 0, reach: 8, height: 8, grip: 0.4 });
    for (const angle of [robot.yaw, robot.pitch, robot.swing, robot.turn]) expect(angle).toBeCloseTo(0);
  });

  it("holds its hand up for people who asked for less motion", () => {
    expect(holdWave()).toMatchObject({ pitch: Math.PI, swing: 0, size: 1 });
    expect(at(arm.mail).x).toBe(DESK.x);
  });
});
