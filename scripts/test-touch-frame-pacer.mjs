import assert from "node:assert/strict";
import test from "node:test";
import { createTouchFramePacer } from "../src/components/Workstation/touchFramePacer.ts";

test("keeps full frame cadence on a healthy touch device", () => {
  const pacer = createTouchFramePacer();
  for (let i = 1; i <= 60; i++) {
    const now = 1000 + i * 1000 / 60;
    pacer.noteScroll(now);
    assert.equal(pacer.shouldUpdate(now), true);
    pacer.updated(now, 3);
  }
});

test("paces costly updates during scrolling and resumes after it settles", () => {
  const pacer = createTouchFramePacer();
  let skipped = 0;
  let now = 1000;
  for (let i = 0; i < 30; i++) {
    now += 1000 / 60;
    pacer.noteScroll(now);
    if (pacer.shouldUpdate(now)) pacer.updated(now, 12);
    else skipped++;
  }
  assert.ok(skipped > 5);
  assert.equal(pacer.shouldUpdate(now + 200), true);
  pacer.reset();
  assert.equal(pacer.shouldUpdate(now + 250), true);
});

test("pacing also works at high refresh rates", () => {
  const pacer = createTouchFramePacer();
  let skipped = 0;
  for (let i = 1; i <= 48; i++) {
    const now = 1000 + i * 1000 / 120;
    pacer.noteScroll(now);
    if (pacer.shouldUpdate(now)) pacer.updated(now, 12);
    else skipped++;
  }
  assert.ok(skipped > 20);
});
