// Everything the player sees: deep-space backdrop, banded planets with rings
// and craters, the station, the ship with its flame, and the side panel with
// the resource readouts, the mission objective and the discovery log.
import {
  MAP_WIDTH, PANEL_WIDTH, SHIP, STATION, VIEW_HEIGHT, VIEW_WIDTH,
  WIN_ORE, WORLD_HEIGHT, WORLD_WIDTH,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const TAU = Math.PI * 2;

function fmtTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW_WIDTH;
  canvas.height = VIEW_HEIGHT;
  let camera = { x: 0, y: 0 };

  function updateCamera(state) {
    const tx = state.ship.x - MAP_WIDTH / 2;
    const ty = state.ship.y - VIEW_HEIGHT / 2;
    camera.x = Math.max(0, Math.min(WORLD_WIDTH - MAP_WIDTH, tx));
    camera.y = Math.max(0, Math.min(WORLD_HEIGHT - VIEW_HEIGHT, ty));
  }

  function drawBackground(state) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
    g.addColorStop(0, '#050914');
    g.addColorStop(0.55, '#0a1030');
    g.addColorStop(1, '#12082a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    // Nebulae: big soft colour washes, drawn in screen space from world spots.
    for (const n of state.nebulae) {
      const sx = n.x - camera.x;
      const sy = n.y - camera.y;
      if (sx < -n.r || sx > MAP_WIDTH + n.r || sy < -n.r || sy > VIEW_HEIGHT + n.r) continue;
      const ng = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r);
      ng.addColorStop(0, `hsla(${n.hue}, 70%, 45%, 0.20)`);
      ng.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
      ctx.fillStyle = ng;
      ctx.fillRect(sx - n.r, sy - n.r, n.r * 2, n.r * 2);
    }

    // Stars: a far layer that drifts slower than the world, plus the chart stars.
    ctx.save();
    for (let i = 0; i < 90; i += 1) {
      const x = ((i * 173.3 - camera.x * 0.25) % (MAP_WIDTH + 40) + MAP_WIDTH + 40) % (MAP_WIDTH + 40) - 20;
      const y = ((i * 97.7 - camera.y * 0.25) % (VIEW_HEIGHT + 40) + VIEW_HEIGHT + 40) % (VIEW_HEIGHT + 40) - 20;
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(state.time * 0.7 + i);
      ctx.fillStyle = '#cfe0ff';
      ctx.fillRect(x, y, 1.4, 1.4);
    }
    ctx.restore();
    for (const star of state.stars) {
      const sx = star.x - camera.x;
      const sy = star.y - camera.y;
      if (sx < -4 || sx > MAP_WIDTH + 4 || sy < -4 || sy > VIEW_HEIGHT + 4) continue;
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(state.time * star.speed + star.twinkle);
      ctx.fillStyle = '#e8f0ff';
      ctx.beginPath();
      ctx.arc(sx, sy, star.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawPlanet(p, state) {
    const sx = p.x - camera.x;
    const sy = p.y - camera.y;
    if (sx < -p.radius - 160 || sx > MAP_WIDTH + p.radius + 160
      || sy < -p.radius - 160 || sy > VIEW_HEIGHT + p.radius + 160) return;

    // Scan ring while this planet is being surveyed.
    if (state.scanTarget === p) {
      ctx.save();
      ctx.strokeStyle = 'rgba(120, 220, 255, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(sx, sy, p.radius + 26, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#7ddcff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(sx, sy, p.radius + 26, -Math.PI / 2, -Math.PI / 2 + TAU * state.scanProgress);
      ctx.stroke();
      ctx.restore();
    }

    // Atmosphere glow.
    const glow = ctx.createRadialGradient(sx, sy, p.radius * 0.85, sx, sy, p.radius * 1.45);
    glow.addColorStop(0, p.mid + '55');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, p.radius * 1.45, 0, TAU);
    ctx.fill();

    // Body: banded sphere with a lit side.
    const body = ctx.createRadialGradient(sx - p.radius * 0.35, sy - p.radius * 0.4, p.radius * 0.1, sx, sy, p.radius);
    body.addColorStop(0, p.core);
    body.addColorStop(0.55, p.mid);
    body.addColorStop(1, p.rim);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(sx, sy, p.radius, 0, TAU);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(sx, sy, p.radius, 0, TAU);
    ctx.clip();
    for (let i = 0; i < p.bands.length; i += 1) {
      ctx.fillStyle = p.bands[i] + '66';
      const by = sy - p.radius + ((i + 0.5) * p.radius * 2) / p.bands.length;
      ctx.fillRect(sx - p.radius, by - p.radius * 0.14, p.radius * 2, p.radius * 0.28);
    }
    for (const c of p.craters) {
      ctx.fillStyle = c.shade;
      ctx.beginPath();
      ctx.arc(sx + Math.cos(c.a) * c.d, sy + Math.sin(c.a) * c.d, c.r, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.arc(sx + p.radius * 0.3, sy + p.radius * 0.3, p.radius * 0.95, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Ring, drawn as a tilted ellipse behind and in front of the disc.
    if (p.ring) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(-0.35);
      ctx.strokeStyle = p.ringColor;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.radius * 1.55, p.radius * 0.34, 0, Math.PI * 0.08, Math.PI * 0.92);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 0, p.radius * 1.55, p.radius * 0.34, 0, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
      ctx.restore();
    }

    // Name plate and survey state.
    ctx.textAlign = 'center';
    ctx.font = '700 15px Verdana, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 5;
    ctx.fillText(p.name.toUpperCase(), sx, sy - p.radius - 14);
    ctx.shadowBlur = 0;
    ctx.font = '11px Verdana, sans-serif';
    if (p.surveyed) {
      ctx.fillStyle = '#7dff9a';
      ctx.fillText(`✓ SURVEYED  ·  +${p.ore} ore`, sx, sy + p.radius + 18);
    } else {
      ctx.fillStyle = '#bcd6ff';
      ctx.fillText(p.feature, sx, sy + p.radius + 18);
    }
    if (state.scanTarget === p) {
      ctx.fillStyle = '#7ddcff';
      ctx.font = '700 13px Verdana, sans-serif';
      ctx.fillText(`SCANNING ${Math.floor(state.scanProgress * 100)}% — hold position`, sx, sy - p.radius - 56);
    }
  }

  function drawStation(state) {
    const sx = STATION.x - camera.x;
    const sy = STATION.y - camera.y;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.strokeStyle = '#ffd97d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, STATION.radius, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 217, 125, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, STATION.radius + 10, 0, TAU);
    ctx.stroke();
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2 + state.time * 0.15;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
      ctx.lineTo(Math.cos(a) * STATION.radius, Math.sin(a) * STATION.radius);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd97d';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, TAU);
    ctx.fill();
    ctx.fillStyle = Math.floor(state.time * 2) % 2 === 0 ? '#ff5a5a' : '#7dff9a';
    ctx.beginPath();
    ctx.arc(0, -STATION.radius - 10, 3, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.font = '700 12px Verdana, sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText('MERIDIAN STATION · REFUEL', sx, sy - STATION.radius - 22);
  }

  function drawShip(state) {
    const ship = state.ship;
    const sx = ship.x - camera.x;
    const sy = ship.y - camera.y;
    ctx.save();
    ctx.translate(sx, sy);
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake * 14, (Math.random() - 0.5) * state.shake * 14);
    }
    ctx.rotate(ship.angle + Math.PI / 2);
    // Engine flame.
    if (ship.flame > 0.05) {
      const len = 20 + ship.flame * 22;
      const fg = ctx.createLinearGradient(0, 10, 0, 10 + len);
      fg.addColorStop(0, 'rgba(255, 240, 170, 0.95)');
      fg.addColorStop(0.5, 'rgba(255, 150, 60, 0.8)');
      fg.addColorStop(1, 'rgba(255, 80, 40, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(-6, 10);
      ctx.lineTo(0, 10 + len);
      ctx.lineTo(6, 10);
      ctx.closePath();
      ctx.fill();
    }
    // Hull: a sleek dart with fins and a cockpit window.
    ctx.fillStyle = '#dfe8f5';
    ctx.strokeStyle = '#5a7ba6';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(11, 10);
    ctx.lineTo(5, 6);
    ctx.lineTo(0, 10);
    ctx.lineTo(-5, 6);
    ctx.lineTo(-11, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7ddcff';
    ctx.beginPath();
    ctx.arc(0, -6, 3.4, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ff5a5a';
    ctx.beginPath();
    ctx.arc(0, 4, 1.8, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawTopBar(state) {
    ctx.fillStyle = 'rgba(5, 10, 26, 0.82)';
    ctx.fillRect(0, 0, MAP_WIDTH, 46);
    ctx.fillStyle = 'rgba(125, 220, 255, 0.25)';
    ctx.fillRect(0, 46, MAP_WIDTH, 1);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 13px Verdana, sans-serif';
    ctx.fillStyle = '#7ddcff';
    ctx.fillText('STARLIGHT SURVEY', 14, 24);
    // Fuel gauge.
    const fx = 190;
    ctx.fillStyle = '#8fa8c8';
    ctx.font = '11px Verdana, sans-serif';
    ctx.fillText('FUEL', fx, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(fx + 42, 15, 150, 16);
    const fuelRatio = state.fuel / SHIP.fuelMax;
    ctx.fillStyle = fuelRatio > 0.5 ? '#7dff9a' : fuelRatio > 0.2 ? '#ffb347' : '#ff5a5a';
    ctx.fillRect(fx + 42, 15, 150 * fuelRatio, 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 11px Verdana, sans-serif';
    ctx.fillText(`${Math.ceil(state.fuel)}`, fx + 198, 24);
    // Ore, surveyed, score, time.
    const items = [
      ['ORE', `${state.ore} / ${WIN_ORE}`, '#ffb347'],
      ['SURVEYED', `${state.surveyed} / 7`, '#7dff9a'],
      ['SCORE', `${state.score}`, '#ffffff'],
      ['TIME', fmtTime(state.time), '#bcd6ff'],
    ];
    let x = 420;
    for (const [label, value, color] of items) {
      ctx.fillStyle = '#8fa8c8';
      ctx.font = '11px Verdana, sans-serif';
      ctx.fillText(label, x, 24);
      ctx.fillStyle = color;
      ctx.font = '700 13px Verdana, sans-serif';
      ctx.fillText(value, x + ctx.measureText(label).width + 8, 24);
      x += ctx.measureText(label).width + ctx.measureText(value).width + 42;
    }
    ctx.textBaseline = 'alphabetic';
  }

  function drawPanel(state, muted) {
    const px = MAP_WIDTH;
    ctx.fillStyle = '#070d1d';
    ctx.fillRect(px, 0, PANEL_WIDTH, VIEW_HEIGHT);
    ctx.fillStyle = 'rgba(125, 220, 255, 0.25)';
    ctx.fillRect(px, 0, 1, VIEW_HEIGHT);
    let y = 24;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7ddcff';
    ctx.font = '700 13px Verdana, sans-serif';
    ctx.fillText('MISSION', px + 16, y);
    y += 22;
    ctx.fillStyle = '#e8f0ff';
    ctx.font = '12px Verdana, sans-serif';
    ctx.fillText('Survey all 7 planets and', px + 16, y);
    y += 17;
    ctx.fillText(`bring home ${WIN_ORE} ore. Refuel at`, px + 16, y);
    y += 17;
    ctx.fillText('Meridian Station or fuel pods.', px + 16, y);
    y += 26;
    // Objective progress bars.
    const bars = [
      ['Planets surveyed', state.surveyed, 7, '#7dff9a'],
      ['Ore collected', Math.min(state.ore, WIN_ORE), WIN_ORE, '#ffb347'],
    ];
    for (const [label, value, max, color] of bars) {
      ctx.fillStyle = '#8fa8c8';
      ctx.font = '11px Verdana, sans-serif';
      ctx.fillText(`${label}  ${value}/${max}`, px + 16, y);
      y += 8;
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(px + 16, y, PANEL_WIDTH - 32, 8);
      ctx.fillStyle = color;
      ctx.fillRect(px + 16, y, (PANEL_WIDTH - 32) * (value / max), 8);
      y += 24;
    }
    // Discovery log.
    y += 8;
    ctx.fillStyle = '#7ddcff';
    ctx.font = '700 13px Verdana, sans-serif';
    ctx.fillText('DISCOVERY LOG', px + 16, y);
    y += 20;
    ctx.font = '11px Verdana, sans-serif';
    for (const entry of state.log) {
      const tagColor = entry.tag === 'Surveyed' ? '#7dff9a'
        : entry.tag === 'Warning' || entry.tag === 'Collision' ? '#ff8a7a'
        : entry.tag === 'Mission complete' ? '#ffd97d' : '#7ddcff';
      ctx.fillStyle = tagColor;
      ctx.fillText(`[${fmtTime(entry.time)}] ${entry.tag}`, px + 16, y);
      y += 15;
      ctx.fillStyle = '#d7e2f2';
      const words = entry.text.split(' ');
      let line = '';
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > PANEL_WIDTH - 32 && line) {
          ctx.fillText(line, px + 16, y);
          y += 14;
          line = word;
        } else line = test;
      }
      if (line) { ctx.fillText(line, px + 16, y); y += 14; }
      y += 8;
      if (y > 560) break;
    }
    // Minimap.
    const mw = PANEL_WIDTH - 32;
    const mh = 132;
    const mx = px + 16;
    const my = VIEW_HEIGHT - mh - 46;
    ctx.fillStyle = 'rgba(125, 220, 255, 0.08)';
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = 'rgba(125, 220, 255, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(mx, my, mw, mh);
    ctx.fillStyle = '#7ddcff';
    ctx.font = '700 11px Verdana, sans-serif';
    ctx.fillText('STAR CHART', mx, my - 8);
    const sx = (v) => mx + (v / WORLD_WIDTH) * mw;
    const sy = (v) => my + (v / WORLD_HEIGHT) * mh;
    for (const p of state.planets) {
      ctx.fillStyle = p.surveyed ? '#7dff9a' : p.core;
      ctx.beginPath();
      ctx.arc(sx(p.x), sy(p.y), p.surveyed ? 4 : 3, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd97d';
    ctx.fillRect(sx(STATION.x) - 3, sy(STATION.y) - 3, 6, 6);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(sx(state.ship.x), sy(state.ship.y), 3.5, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.arc(sx(state.ship.x), sy(state.ship.y), 6, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = '#8fa8c8';
    ctx.font = '11px Verdana, sans-serif';
    ctx.fillText('WASD / arrows fly · click to navigate · M mute', px + 16, VIEW_HEIGHT - 18);
    ctx.fillText(muted ? 'Sound: OFF' : 'Sound: ON', px + 16, VIEW_HEIGHT - 34);
  }

  function drawOverlay(title, lines, accent, button) {
    ctx.fillStyle = 'rgba(3, 6, 16, 0.8)';
    ctx.fillRect(0, 0, MAP_WIDTH, VIEW_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = '700 44px Verdana, sans-serif';
    ctx.fillText(title, MAP_WIDTH / 2, 250);
    ctx.fillStyle = '#e8f0ff';
    ctx.font = '15px Verdana, sans-serif';
    let y = 300;
    for (const line of lines) {
      ctx.fillText(line, MAP_WIDTH / 2, y);
      y += 26;
    }
    if (button) {
      ctx.font = '700 17px Verdana, sans-serif';
      const bw = Math.max(260, ctx.measureText(button).width + 64);
      ctx.fillStyle = accent;
      ctx.fillRect(MAP_WIDTH / 2 - bw / 2, y + 22, bw, 48);
      ctx.fillStyle = '#06101f';
      ctx.fillText(button, MAP_WIDTH / 2, y + 53);
    }
    ctx.textAlign = 'left';
  }

  function drawWorld(state) {
    drawBackground(state);
    for (const p of state.planets) drawPlanet(p, state);
    drawStation(state);
    for (const pod of state.pods) {
      if (pod.taken) continue;
      const sx = pod.x - camera.x;
      const sy = pod.y - camera.y + Math.sin(pod.bob) * 3;
      if (sx < -20 || sx > MAP_WIDTH + 20 || sy < -20 || sy > VIEW_HEIGHT + 20) continue;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#2f9e57';
      ctx.fillRect(-7, -7, 14, 14);
      ctx.strokeStyle = '#7dff9a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-7, -7, 14, 14);
      ctx.restore();
      ctx.fillStyle = '#7dff9a';
      ctx.font = '10px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('+25 FUEL', sx, sy - 14);
      ctx.textAlign = 'left';
    }
    for (const a of state.asteroids) {
      const sx = a.x - camera.x;
      const sy = a.y - camera.y;
      if (sx < -30 || sx > MAP_WIDTH + 30 || sy < -30 || sy > VIEW_HEIGHT + 30) continue;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a.angle);
      ctx.fillStyle = '#8a7a6a';
      ctx.strokeStyle = '#5e5248';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const ang = (i / 8) * TAU;
        const r = a.radius * (0.8 + 0.25 * Math.sin(i * 2.7));
        if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
        else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    for (const pt of state.particles) {
      const sx = pt.x - camera.x;
      const sy = pt.y - camera.y;
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(sx, sy, pt.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawShip(state);
  }

  return {
    draw(state, screen, best, muted, target) {
      updateCamera(state);
      drawWorld(state);
      if (target && screen === SCREEN_PLAY) {
        const sx = target.x - camera.x;
        const sy = target.y - camera.y;
        ctx.strokeStyle = 'rgba(125, 220, 255, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sx, sy, 12, 0, TAU);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx - 18, sy);
        ctx.lineTo(sx + 18, sy);
        ctx.moveTo(sx, sy - 18);
        ctx.lineTo(sx, sy + 18);
        ctx.stroke();
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.moveTo(state.ship.x - camera.x, state.ship.y - camera.y);
        ctx.lineTo(sx, sy);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      drawTopBar(state);
      drawPanel(state, muted);
      if (screen === SCREEN_TITLE) {
        drawOverlay('STARLIGHT SURVEY', [
          'Chart seven unknown worlds. Bring home 100 ore.',
          '',
          'WASD or arrow keys to thrust and steer — or click the star map to fly there.',
          'Hold position inside a planet\u2019s scan ring to survey it. Scoop green fuel pods.',
          'Refuel at Meridian Station. Watch your fuel — drifting dark ends the run.',
          '',
          best > 0 ? `Best score: ${best}` : 'Your first voyage awaits, Captain.',
        ], '#7ddcff', 'PRESS SPACE OR CLICK TO LAUNCH');
      } else if (screen === SCREEN_PAUSED) {
        drawOverlay('PAUSED', ['The stars wait for no one — except right now.', 'Press P or Space to resume.'], '#bcd6ff', 'RESUME');
      } else if (screen === SCREEN_WIN) {
        drawOverlay('MISSION COMPLETE', [
          `All 7 planets surveyed. ${state.ore} ore aboard. Score ${state.score}.`,
          `Time ${fmtTime(state.time)}  ·  Best ${Math.max(best, state.score)}`,
          '',
          'The chart is yours, Captain. The system is mapped.',
        ], '#7dff9a', 'FLY AGAIN — SPACE');
      } else if (screen === SCREEN_OVER) {
        drawOverlay('OUT OF FUEL', [
          `The ship drifts dark among the stars. Score ${state.score}.`,
          `Planets surveyed: ${state.surveyed} / 7  ·  Ore: ${state.ore} / ${WIN_ORE}`,
          '',
          'Meridian Station was never far. Refuel sooner next time.',
        ], '#ff8a7a', 'TRY AGAIN — SPACE');
      }
    },
  };
}
