// Screenshot scenes behind ?shot=start|play|survey|win. Each one plays the
// real rules forward from a fresh world, steered by a simple autopilot that
// flies to the nearest unsurveyed planet and holds in its scan ring, so the
// frame is what a real game looks like and the same seed always gives the
// same frame.
import { SCAN, STATION, STEP } from './config.js';
import { stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 6;
const WIN_LIMIT_SECONDS = 600;

/** Steer toward `target`, thrusting in pulses when roughly on course and slow. */
function steerTo(state, tx, ty) {
  const ship = state.ship;
  const want = Math.atan2(ty - ship.y, tx - ship.x);
  let diff = want - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const dist = Math.hypot(tx - ship.x, ty - ship.y);
  const speed = Math.hypot(ship.vx, ship.vy);
  return {
    thrust: Math.abs(diff) < 0.6 && dist > 40 && speed < 200,
    turn: diff > 0.12 ? 1 : diff < -0.12 ? -1 : 0,
    target: null,
  };
}

/** The nearest planet not yet surveyed, or null when the chart is done. */
function nextPlanet(state) {
  let best = null;
  let bestDist = Infinity;
  for (const p of state.planets) {
    if (p.surveyed) continue;
    const d = Math.hypot(p.x - state.ship.x, p.y - state.ship.y);
    if (d < bestDist) { bestDist = d; best = p; }
  }
  return best;
}

/** One autopilot step: dodge rocks, refuel when low, else fly to the next planet and hold in its scan ring. */
function autopilot(state) {
  const ship = state.ship;
  // Dodge: a rock close ahead means steering off to the side until clear.
  let rock = null;
  let rockDist = Infinity;
  for (const a of state.asteroids) {
    const d = Math.hypot(a.x - ship.x, a.y - ship.y) - a.radius;
    if (d < rockDist) { rockDist = d; rock = a; }
  }
  if (rock && rockDist < 150) {
    const away = Math.atan2(ship.y - rock.y, ship.x - rock.x);
    return steerTo(state, ship.x + Math.cos(away) * 260, ship.y + Math.sin(away) * 260);
  }
  // Low on fuel: head for whichever refill is nearer, pod or home station.
  if (state.fuel < 45) {
    let pod = null;
    let podDist = Infinity;
    for (const p of state.pods) {
      if (p.taken) continue;
      const d = Math.hypot(p.x - state.ship.x, p.y - state.ship.y);
      if (d < podDist) { podDist = d; pod = p; }
    }
    const stationDist = Math.hypot(STATION.x - state.ship.x, STATION.y - state.ship.y);
    if (pod && podDist < stationDist) {
      if (podDist < 60) return { thrust: false, turn: 0, target: null };
      return steerTo(state, pod.x, pod.y);
    }
    if (stationDist < 120) return { thrust: false, turn: 0, target: null };
    return steerTo(state, STATION.x, STATION.y);
  }
  const target = nextPlanet(state);
  if (!target) return { thrust: false, turn: 0, target: null };
  const edge = Math.hypot(target.x - state.ship.x, target.y - state.ship.y) - target.radius;
  if (edge < SCAN.range * 0.55) {
    // Hold still in the ring: brake gently, no thrust.
    const speed = Math.hypot(state.ship.vx, state.ship.vy);
    if (speed > 24) {
      const want = Math.atan2(-state.ship.vy, -state.ship.vx);
      let diff = want - state.ship.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      return { thrust: Math.abs(diff) < 0.8, turn: diff > 0.1 ? 1 : diff < -0.1 ? -1 : 0, target: null };
    }
    return { thrust: false, turn: 0, target: null };
  }
  return steerTo(state, target.x, target.y);
}

function runFor(world, seconds, pilot) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    stepWorld(world, STEP, pilot(world.state));
    if (world.state.won || world.state.lost) break;
  }
}

/** Run until `done(state)` is true, then a few more seconds; caps the run. */
function runUntil(world, done, extraSeconds, capSeconds) {
  for (let i = 0; i < capSeconds / STEP; i += 1) {
    stepWorld(world, STEP, autopilot(world.state));
    if (world.state.won || world.state.lost) return;
    if (done(world.state)) {
      runFor(world, extraSeconds, autopilot);
      return;
    }
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Unknown names stage the title scene.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    // Two worlds charted, pulling away from the second: ship, planet, log and
    // healthy fuel all in frame.
    runUntil(world, (s) => s.surveyed >= 2, 2.5, 120);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'survey') {
    // Freeze mid-scan of the third world, ring and progress arc visible.
    runUntil(world, (s) => s.scanTarget !== null && s.scanProgress >= 0.55, 0, 150);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'win') {
    runFor(world, WIN_LIMIT_SECONDS, autopilot);
    const over = world.state.won || world.state.lost;
    return { screen: over ? (world.state.won ? SCREEN_WIN : SCREEN_OVER) : SCREEN_PLAY, best: world.state.score };
  }
  runFor(world, START_SECONDS, () => ({ thrust: false, turn: 0, target: null }));
  return { screen: SCREEN_TITLE, best: 0 };
}
