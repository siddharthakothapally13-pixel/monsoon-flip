'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { Run, course } = require('../src/engine.js');

// Bound each wait so a stalled clock fails the test instead of hanging the suite.
function until(run, condition, dt = 1 / 60) {
  const limit = Math.ceil((run.finish + 1) / dt);
  for (let step = 0; step < limit && !condition(); step++) run.advance(dt);
  assert.ok(condition(), 'Run stalled at ' + run.t + ' seconds, seed ' + run.seed);
}

function playEvent(run, event, side, dt) {
  until(run, () => run.t >= event.time - 0.25, dt);
  if (run.side !== side) assert.ok(run.flip());
  until(run, () => event.done, dt);
}

function safeSide(event) {
  return event.kind === 'gate' ? -event.side : event.side;
}

test('2,400 perfect rides keep all hearts at 16, 30, 60 and 120 updates per second', () => {
  for (const daily of [false, true]) {
    for (const fps of [16, 30, 60, 120]) {
      for (let seed = 1; seed <= 300; seed++) {
        const run = new Run(seed, daily);
        let flips = 0;
        for (const event of run.events) {
          const side = safeSide(event);
          if (run.side !== side) flips++;
          playEvent(run, event, side, 1 / fps);
          assert.equal(event.hit, event.kind !== 'gate');
        }
        until(run, () => run.ended, 1 / fps);
        assert.ok(run.won);
        assert.equal(run.fares, run.n);
        assert.equal(run.chain, run.n);
        assert.equal(run.hp, 3);
        assert.equal(run.bonus, 800);
        assert.equal(run.flips, flips);
        assert.equal(run.flip(), false);
      }
    }
  }
});

test('800 cue-following rides complete with reaction delays up to 710 ms', () => {
  for (const daily of [false, true]) {
    for (const delay of [0.1, 0.34, 0.58, 0.71]) {
      for (let seed = 1; seed <= 100; seed++) {
        const run = new Run(seed, daily, () => {}, true);
        let lag = 0;
        for (let step = 0; step < 6000 && !run.ended; step++) {
          lag = run.nextAction().flip ? lag + 1 / 60 : 0;
          if (lag >= delay) {
            assert.ok(run.flip());
            lag = 0;
          }
          run.advance(1 / 60);
        }
        assert.ok(run.won);
        assert.equal(run.fares, run.n);
        assert.equal(run.hp, 3);
      }
    }
  }
});

test('1,000 unattended rides end in a loss with zero banked fares', () => {
  for (let seed = 0; seed < 1000; seed++) {
    const run = new Run(seed, seed % 2 === 0);
    until(run, () => run.ended, 0.035);
    assert.equal(run.won, false);
    assert.equal(run.fares, 0);
  }
});

test('a daily route repeats on the same date and changes the next day', () => {
  assert.deepEqual(course(20261227, true), course(20261227, true));
  assert.notDeepEqual(course(20261227, true), course(20261228, true));
});

test('flips ignore accidental double presses', () => {
  const run = new Run(1, false);
  assert.ok(run.flip());
  assert.equal(run.flip(), false);
  run.advance(0.2);
  assert.ok(run.flip());
});

test('three consecutive fares earn a shield that absorbs one hit', () => {
  const run = new Run(1, false);
  for (const event of run.events) {
    if (event.kind === 'gate' && run.fares === 3) {
      assert.ok(run.shield);
      playEvent(run, event, event.side, 0.03);
      assert.equal(run.shield, false);
      assert.equal(run.hp, 3);
      return;
    }
    playEvent(run, event, safeSide(event), 0.03);
  }
  assert.fail('Expected a barrier after the third fare');
});

test('the first lesson waits for both flips after an early input', () => {
  const run = new Run(8, false, () => {}, true);
  run.flip();
  until(run, () => run.waiting);
  assert.equal(run.nextAction().label, 'FLIP FOR GOLD');
  run.flip();
  run.advance(0.025);
  assert.ok(run.waiting);
  assert.equal(run.nextAction().label, 'FLIP FOR BLUE');
  const before = run.t;
  run.advance(90);
  assert.equal(run.t, before);
  run.flip();
  until(run, () => run.completed === 1);
  assert.equal(run.fares, 1);
  assert.equal(run.waiting, false);
});

test('reaching the finish needs at least 6 of 10 fares or 9 of 12 daily fares', () => {
  for (const [daily, total, goal] of [[false, 10, 6], [true, 12, 9]]) {
    for (const target of [goal - 1, goal]) {
      const run = new Run(7, daily);
      assert.equal(run.n, total);
      for (const event of run.events) {
        // Deliberately miss the remaining gold and touch blue without its partner.
        const miss = event.kind === 'gold' && event.i >= target;
        playEvent(run, event, miss ? -event.side : safeSide(event), 0.02);
      }
      until(run, () => run.ended);
      assert.equal(run.hp, 3);
      assert.equal(run.fares, target);
      assert.equal(run.won, target >= goal);
    }
  }
});

test('retrying a crashed daily route starts with a clean game state', () => {
  const crash = new Run(20261227, true);
  until(crash, () => crash.ended);
  assert.equal(crash.hp, 0);
  const retry = new Run(crash.seed, crash.daily);
  assert.equal(retry.hp, 3);
  assert.equal(retry.fares, 0);
  assert.equal(retry.score, 0);
  assert.ok(retry.events.every(event => !event.done));
  for (const event of retry.events) playEvent(retry, event, safeSide(event), 1 / 60);
  until(retry, () => retry.ended);
  assert.ok(retry.won);
});
