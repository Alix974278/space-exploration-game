// The world: one ship, seven planets to survey, drifting fuel pods, tumbling
// rocks, and the log of everything found. Fixed 1/60 s steps; the renderer
// only reads state, never mutates it.
import {
  ASTEROIDS, FUEL_POD_VALUE, FUEL_PODS, PLANETS, SCAN, SCORE_POD, SCORE_SURVEY,
  SHIP, STATION, WIN_ORE, WORLD_HEIGHT, WORLD_WIDTH,
} from './config.js';

export const EVENT_SURVEYED = 1;
export const EVENT_POD = 2;
export const EVENT_HIT = 4;
export const EVENT_WIN = 8;
export const EVENT_LOSE = 16;
export const EVENT_LOW_FUEL = 32;

const TAU = Math.PI * 2;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Fresh state for a new run: ship parked at Meridian Station, chart unsurveyed. */
export function createWorld(random) {
  const state = {
    time: 0,
    ship: {
      x: STATION.x + 90, y: STATION.y, vx: 0, vy: 0,
      angle: -Math.PI / 2, thrusting: false, flame: 0,
    },
    fuel: SHIP.startFuel,
    ore: 0,
    score: 0,
    surveyed: 0,
    won: false,
    lost: false,
    lowFuelWarned: false,
    scanTarget: null,
    scanProgress: 0,
    scanFlash: 0,
    shake: 0,
    planets: PLANETS.map((p) => ({
      ...p,
      surveyed: false,
      craters: Array.from({ length: 9 }, () => ({
        a: random.next() * TAU,
        d: random.range(0.15, 0.72) * p.radius,
        r: random.range(3, 9),
        shade: random.next() < 0.5 ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.10)',
      })),
    })),
    pods: FUEL_PODS.map((p) => ({ ...p, taken: false, bob: random.next() * TAU })),
    asteroids: ASTEROIDS.map((a) => ({ ...a, angle: random.next() * TAU })),
    particles: [],
    log: [],
    stars: Array.from({ length: 260 }, () => ({
      x: random.next() * WORLD_WIDTH,
      y: random.next() * WORLD_HEIGHT,
      r: random.range(0.6, 2.2),
      twinkle: random.next() * TAU,
      speed: random.next() * 0.6 + 0.2,
    })),
    nebulae: Array.from({ length: 7 }, () => ({
      x: random.next() * WORLD_WIDTH,
      y: random.next() * WORLD_HEIGHT,
      r: random.range(260, 520),
      hue: random.pick([265, 210, 320, 190, 20]),
    })),
  };
  addLog(state, 'Launch', 'Departed Meridian Station. Survey all 7 planets and bring home 100 ore.');
  return { state, random };
}

export function addLog(state, tag, text) {
  state.log.unshift({ time: state.time, tag, text });
  if (state.log.length > 9) state.log.length = 9;
}

function spawnParticles(state, x, y, count, color, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * TAU;
    const v = speed * (0.4 + Math.random() * 0.8);
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0.5 + Math.random() * 0.5, max: 1, color, size: 1.5 + Math.random() * 2.5,
    });
  }
  if (state.particles.length > 320) state.particles.splice(0, state.particles.length - 320);
}

/**
 * Advance the world one step. `control` is { thrust, turn, target } from input.
 * Returns a bitmask of events for sounds and announcements.
 */
export function stepWorld(world, dt, control) {
  const s = world.state;
  if (s.won || s.lost) return 0;
  s.time += dt;
  let events = 0;
  const ship = s.ship;

  // Steering: turn keys rotate, click-to-fly steers toward the clicked point.
  if (control.target) {
    const want = Math.atan2(control.target.y - ship.y, control.target.x - ship.x);
    let diff = want - ship.angle;
    while (diff > Math.PI) diff -= TAU;
    while (diff < -Math.PI) diff += TAU;
    const step = Math.max(-SHIP.turnRate * dt, Math.min(SHIP.turnRate * dt, diff));
    ship.angle += step;
    if (Math.abs(diff) < 0.25 && distance(ship.x, ship.y, control.target.x, control.target.y) > 60) {
      control.thrust = true;
    }
  } else if (control.turn !== 0) {
    ship.angle += control.turn * SHIP.turnRate * dt;
  }

  // Thrust: accelerate along the nose, burn fuel, spit flame particles.
  ship.thrusting = control.thrust && s.fuel > 0;
  if (ship.thrusting) {
    ship.vx += Math.cos(ship.angle) * SHIP.thrust * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.thrust * dt;
    s.fuel = Math.max(0, s.fuel - SHIP.fuelBurnThrust * dt);
    ship.flame = 0.7 + Math.random() * 0.5;
    const bx = ship.x - Math.cos(ship.angle) * 16;
    const by = ship.y - Math.sin(ship.angle) * 16;
    spawnParticles(s, bx, by, 2, Math.random() < 0.5 ? '#ffb347' : '#ff7b2f', 90);
  } else {
    ship.flame = Math.max(0, ship.flame - dt * 3);
    s.fuel = Math.max(0, s.fuel - SHIP.fuelBurnIdle * dt);
  }

  // Drag, speed cap, then move; the chart's edge is a soft wall.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.vx *= 1 - SHIP.drag * dt;
  ship.vy *= 1 - SHIP.drag * dt;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (ship.x < 30) { ship.x = 30; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD_WIDTH - 30) { ship.x = WORLD_WIDTH - 30; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 30) { ship.y = 30; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD_HEIGHT - 30) { ship.y = WORLD_HEIGHT - 30; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Planets are solid: bounce off their surface instead of passing through.
  for (const p of s.planets) {
    const d = distance(ship.x, ship.y, p.x, p.y);
    const min = p.radius + SHIP.radius;
    if (d < min && d > 0.01) {
      const nx = (ship.x - p.x) / d;
      const ny = (ship.y - p.y) / d;
      ship.x = p.x + nx * min;
      ship.y = p.y + ny * min;
      const dot = ship.vx * nx + ship.vy * ny;
      if (dot < 0) {
        ship.vx -= 1.6 * dot * nx;
        ship.vy -= 1.6 * dot * ny;
      }
    }
  }

  // Scanning: hold inside a planet's scan ring and the survey fills up.
  let nearest = null;
  let nearestDist = Infinity;
  for (const p of s.planets) {
    if (p.surveyed) continue;
    const d = distance(ship.x, ship.y, p.x, p.y) - p.radius;
    if (d < nearestDist) { nearestDist = d; nearest = p; }
  }
  if (nearest && nearestDist < SCAN.range) {
    s.scanTarget = nearest;
    s.scanProgress += dt / SCAN.seconds;
    if (s.scanProgress >= 1) {
      nearest.surveyed = true;
      s.surveyed += 1;
      s.ore += nearest.ore;
      s.score += SCORE_SURVEY + nearest.ore;
      s.scanFlash = 1;
      addLog(s, 'Surveyed', `${nearest.name} — ${nearest.feature}. +${nearest.ore} ore.`);
      spawnParticles(s, nearest.x, nearest.y, 40, '#9fd8ff', 160);
      s.scanTarget = null;
      s.scanProgress = 0;
      events |= EVENT_SURVEYED;
    }
  } else {
    s.scanTarget = null;
    s.scanProgress = Math.max(0, s.scanProgress - dt * 0.4);
  }
  if (s.scanFlash > 0) s.scanFlash = Math.max(0, s.scanFlash - dt * 1.4);

  // Refuel at Meridian Station.
  if (distance(ship.x, ship.y, STATION.x, STATION.y) < STATION.radius + 90) {
    if (s.fuel < SHIP.fuelMax) {
      const before = s.fuel;
      s.fuel = Math.min(SHIP.fuelMax, s.fuel + STATION.refuelRate * dt);
      if (before < SHIP.fuelMax - 1 && s.fuel >= SHIP.fuelMax - 1) {
        addLog(s, 'Refuelled', 'Tanks full at Meridian Station.');
      }
    }
    s.lowFuelWarned = false;
  }

  // Fuel pods: scoop one up for +25 fuel.
  for (const pod of s.pods) {
    if (pod.taken) continue;
    pod.bob += dt * 2;
    if (distance(ship.x, ship.y, pod.x, pod.y) < SHIP.radius + 18) {
      pod.taken = true;
      s.fuel = Math.min(SHIP.fuelMax, s.fuel + FUEL_POD_VALUE);
      s.score += SCORE_POD;
      addLog(s, 'Fuel pod', `+${FUEL_POD_VALUE} fuel scooped from a drifting pod.`);
      spawnParticles(s, pod.x, pod.y, 18, '#7dff9a', 120);
      events |= EVENT_POD;
    }
  }

  // Asteroids drift and tumble; a bump costs 5 fuel and shakes the view.
  for (const a of s.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.angle += a.spin * dt;
    if (a.x < 20 || a.x > WORLD_WIDTH - 20) a.vx *= -1;
    if (a.y < 20 || a.y > WORLD_HEIGHT - 20) a.vy *= -1;
    if (distance(ship.x, ship.y, a.x, a.y) < SHIP.radius + a.radius) {
      const d = Math.max(1, distance(ship.x, ship.y, a.x, a.y));
      const nx = (ship.x - a.x) / d;
      const ny = (ship.y - a.y) / d;
      ship.vx = nx * 220;
      ship.vy = ny * 220;
      ship.x = a.x + nx * (SHIP.radius + a.radius + 2);
      ship.y = a.y + ny * (SHIP.radius + a.radius + 2);
      s.fuel = Math.max(0, s.fuel - 5);
      s.shake = 0.5;
      addLog(s, 'Collision', 'Clipped an asteroid — hull holds, −5 fuel.');
      events |= EVENT_HIT;
    }
  }
  if (s.shake > 0) s.shake = Math.max(0, s.shake - dt);

  // Particles age out.
  for (let i = s.particles.length - 1; i >= 0; i -= 1) {
    const p = s.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) s.particles.splice(i, 1);
  }

  // Low-fuel alarm once per dip below 20.
  if (s.fuel < 20 && !s.lowFuelWarned) {
    s.lowFuelWarned = true;
    addLog(s, 'Warning', 'Fuel below 20 — reach Meridian Station or a fuel pod.');
    events |= EVENT_LOW_FUEL;
  }

  // Win: every planet surveyed and 100 ore aboard. Lose: tanks dry.
  if (s.surveyed === PLANETS.length && s.ore >= WIN_ORE) {
    s.won = true;
    addLog(s, 'Mission complete', `All ${PLANETS.length} planets surveyed, ${s.ore} ore aboard.`);
    events |= EVENT_WIN;
  } else if (s.fuel <= 0) {
    s.lost = true;
    addLog(s, 'Out of fuel', 'The ship drifts dark among the stars.');
    events |= EVENT_LOSE;
  }
  return events;
}

/** Reset a world in place for a fresh run (keeps the same chart). */
export function resetWorld(world) {
  const fresh = createWorld(world.random);
  world.state = fresh.state;
}
