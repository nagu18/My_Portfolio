import test from "node:test";
import assert from "node:assert/strict";
import { isMobileOrTablet } from "../src/components/Character/utils/deviceInput.ts";
import { createTiltLook } from "../src/components/Character/utils/tiltLook.ts";

function environment({ secure = true, permission } = {}) {
  const window = new EventTarget();
  const document = new EventTarget();
  const orientation = Object.assign(new EventTarget(), { angle: 0 });
  const timers = new Map();
  let timerId = 0;
  class DeviceOrientationEvent {}
  if (permission) DeviceOrientationEvent.requestPermission = permission;
  Object.assign(window, {
    isSecureContext: secure, DeviceOrientationEvent, screen: { orientation },
    setTimeout: callback => { timers.set(++timerId, callback); return timerId; },
    clearTimeout: id => timers.delete(id),
    matchMedia: () => ({ matches: false }),
  });
  document.hidden = false;
  Object.assign(globalThis, { window, document });
  const send = (beta, gamma, alpha = 0) => {
    window.dispatchEvent(Object.assign(new Event("deviceorientation"), { beta, gamma, alpha }));
  };
  return { window, document, orientation, timers, send };
}

test("detects phones and iPads without treating a touch laptop as a tablet", () => {
  const { window } = environment();
  const setNavigator = (userAgent, platform, maxTouchPoints) =>
    Object.defineProperty(globalThis, "navigator", {
      configurable: true, value: { userAgent, platform, maxTouchPoints },
    });
  setNavigator("Mozilla iPhone", "iPhone", 5);
  assert.equal(isMobileOrTablet(), true);
  setNavigator("Mozilla Macintosh", "MacIntel", 5);
  assert.equal(isMobileOrTablet(), true);
  setNavigator("Mozilla Android Tablet", "Linux", 5);
  assert.equal(isMobileOrTablet(), true);
  setNavigator("Mozilla Macintosh", "MacIntel", 0);
  assert.equal(isMobileOrTablet(), false);
  setNavigator("Mozilla Windows", "Win32", 10);
  assert.equal(isMobileOrTablet(), false);
  window.matchMedia = () => ({ matches: true });
  assert.equal(isMobileOrTablet(), true);
});

test("starts automatically and recenters after screen rotation", async () => {
  const env = environment();
  const statuses = [];
  const tilt = createTiltLook(status => statuses.push(status));
  await tilt.enable();
  assert.equal(statuses.at(-1), "waiting");
  env.send(60, 0);
  assert.equal(statuses.at(-1), "active");
  env.send(80, 10);
  assert.ok(tilt.getGaze().length() > 0);
  env.orientation.dispatchEvent(new Event("change"));
  assert.equal(tilt.getGaze(), undefined);
  env.send(80, 10);
  assert.equal(tilt.getGaze().length(), 0);
  tilt.disable();
  env.send(90, 20);
  assert.equal(statuses.at(-1), "idle");
  assert.equal(tilt.getGaze(), undefined);
  assert.equal(env.timers.size, 0);
});

test("requests iOS permission only from a gesture", async () => {
  let requests = 0;
  const env = environment({ permission: async () => { requests++; return "granted"; } });
  const statuses = [];
  const tilt = createTiltLook(status => statuses.push(status));
  await tilt.enable();
  assert.equal(requests, 0);
  assert.equal(statuses.at(-1), "permission");
  await tilt.enable(true);
  assert.equal(requests, 1);
  env.send(45, 0);
  assert.equal(statuses.at(-1), "active");
  tilt.dispose();
});

test("uses previously granted sensors without prompting", async () => {
  let requests = 0;
  const env = environment({ permission: async () => { requests++; return "granted"; } });
  const statuses = [];
  const tilt = createTiltLook(status => statuses.push(status));
  await tilt.enable();
  env.send(45, 0);
  assert.equal(requests, 0);
  assert.equal(statuses.at(-1), "active");
  tilt.dispose();
});

test("suspends sensor processing offscreen and recenters on return", async () => {
  const env = environment();
  const tilt = createTiltLook(() => {});
  await tilt.enable();
  env.send(50, 0);
  env.send(70, 10);
  assert.ok(tilt.getGaze().length() > 0);
  tilt.setSuspended(true);
  env.send(85, 20);
  assert.equal(tilt.getGaze(), undefined);
  tilt.setSuspended(false);
  env.send(85, 20);
  assert.equal(tilt.getGaze().length(), 0);
  tilt.dispose();
});

test("reports denial, insecure contexts and missing sensor events", async () => {
  environment({ permission: async () => "denied" });
  const statuses = [];
  const tilt = createTiltLook(status => statuses.push(status));
  await tilt.enable(true);
  assert.equal(statuses.at(-1), "denied");
  environment({ secure: false });
  await tilt.enable();
  assert.equal(statuses.at(-1), "insecure");
  const env = environment();
  await tilt.enable();
  for (const callback of [...env.timers.values()]) callback();
  assert.equal(statuses.at(-1), "unavailable");
  tilt.dispose();
});
