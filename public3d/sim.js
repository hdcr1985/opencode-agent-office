/* Simulación: navegación, descansos (café, recreación, foosball, arcade), reuniones y animación de poses */
import { NODES, EDGES, ACTIVITIES, ACTIVITY_WEIGHTS, DESK_SEAT_Y, CONFERENCE } from "./config.js";
import { setRigCup } from "./avatars.js";

const rand = (a, b) => a + Math.random() * (b - a);
const nowSec = () => performance.now() / 1000;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const easeInOut = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);

/* ---------- Grafo de navegación ---------- */
const ADJ = {};
for (const name of Object.keys(NODES)) ADJ[name] = [];
for (const [a, b] of EDGES) {
  ADJ[a].push(b);
  ADJ[b].push(a);
}

function nearestNode(x, z) {
  let best = null;
  let bestDist = Infinity;
  for (const [name, [nx, nz]] of Object.entries(NODES)) {
    const d = (nx - x) * (nx - x) + (nz - z) * (nz - z);
    if (d < bestDist) {
      bestDist = d;
      best = name;
    }
  }
  return best;
}

function shortestPath(start, end) {
  if (start === end) return [start];
  const dist = new Map([[start, 0]]);
  const prev = new Map();
  const visited = new Set();
  while (true) {
    let current = null;
    let best = Infinity;
    for (const [name, d] of dist) {
      if (!visited.has(name) && d < best) {
        best = d;
        current = name;
      }
    }
    if (current === null) return null;
    if (current === end) break;
    visited.add(current);
    const [cx, cz] = NODES[current];
    for (const neighbor of ADJ[current]) {
      if (visited.has(neighbor)) continue;
      const [nx, nz] = NODES[neighbor];
      const next = best + Math.hypot(nx - cx, nz - cz);
      if (next < (dist.get(neighbor) ?? Infinity)) {
        dist.set(neighbor, next);
        prev.set(neighbor, current);
      }
    }
  }
  const path = [end];
  let cur = end;
  while (cur !== start) {
    cur = prev.get(cur);
    if (!cur) return null;
    path.unshift(cur);
  }
  return path;
}

function planRoute(from, to, fromNode, toNode) {
  const startName = fromNode || nearestNode(from.x, from.z);
  const endName = toNode || nearestNode(to.x, to.z);
  const names = shortestPath(startName, endName) || [startName];
  const pts = [];
  const push = (x, z) => {
    const last = pts[pts.length - 1];
    if (!last || Math.hypot(last.x - x, last.z - z) > 0.02) pts.push({ x, z });
  };
  push(from.x, from.z);
  names.forEach((name) => push(NODES[name][0], NODES[name][1]));
  push(to.x, to.z);
  return pts;
}

function rankSession(session) {
  if (session.status === "waiting") return 5;
  if (session.status === "working") return 4;
  return 2;
}

function activeSession(list) {
  if (!list || !list.length) return null;
  return [...list].sort((a, b) => rankSession(b) - rankSession(a) || (b.updatedAt || 0) - (a.updatedAt || 0))[0];
}

/* ---------- Simulación ---------- */
export function createSimulation({ rigs }) {
  const slotOwners = {};
  for (const [type, act] of Object.entries(ACTIVITIES)) slotOwners[type] = act.slots.map(() => null);
  const meetingSeatOwners = CONFERENCE.seats.map(() => null);

  function releaseSlot(rig) {
    if (rig.slot) {
      const { type, index } = rig.slot;
      if (slotOwners[type] && slotOwners[type][index] === rig.id) slotOwners[type][index] = null;
      rig.slot = null;
    }
  }

  function releaseMeetingSeat(rig) {
    if (rig.meetingSeat !== null && rig.meetingSeat !== undefined) {
      if (meetingSeatOwners[rig.meetingSeat] === rig.id) meetingSeatOwners[rig.meetingSeat] = null;
    }
    rig.meetingSeat = null;
    rig.meetingTarget = null;
    if (rig.inMeeting) {
      rig.inMeeting = false;
      if (rig.activityInfo && rig.activityInfo.icon === "📋") rig.activityInfo = null;
    }
  }

  function startWalk(rig, path, onArrive, speed, returning) {
    rig.mode = "walk";
    rig.returning = Boolean(returning);
    rig.atDesk = false;
    const index = path.length > 1 ? 1 : Math.max(0, path.length - 1);
    rig.nav = { path, index, speed, active: path.length > 1, onArrive };
    if (path.length <= 1) {
      rig.nav.active = false;
      if (onArrive) onArrive();
    }
  }

  function advanceWalk(rig, dt) {
    const nav = rig.nav;
    if (!nav.active) return;
    let remaining = nav.speed * dt;
    let guard = 0;
    while (remaining > 0 && nav.index < nav.path.length && guard++ < 80) {
      const target = nav.path[nav.index];
      const dx = target.x - rig.root.position.x;
      const dz = target.z - rig.root.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.035) {
        nav.index += 1;
        continue;
      }
      const step = Math.min(dist, remaining);
      remaining -= step;
      rig.root.position.x += (dx / dist) * step;
      rig.root.position.z += (dz / dist) * step;
      rig.targetYaw = Math.atan2(dx, dz);
      rig.walkPhase += step * 5.4;
      if (dist - step < 0.035) nav.index += 1;
    }
    if (nav.index >= nav.path.length) {
      nav.active = false;
      const last = nav.path[nav.path.length - 1];
      if (last) {
        rig.root.position.x = last.x;
        rig.root.position.z = last.z;
      }
      const cb = nav.onArrive;
      nav.onArrive = null;
      if (cb) cb();
    }
  }

  function sitAtDesk(rig) {
    rig.mode = "desk";
    rig.atDesk = true;
    rig.returning = false;
    rig.activity = null;
    rig.activityInfo = null;
    rig.seatOffset = DESK_SEAT_Y;
    rig.targetYaw = 0;
    rig.root.position.x = rig.seat.x;
    rig.root.position.z = rig.seat.z;
    setRigCup(rig, false);
    rig.breakTimer = rig.mustWork ? 0 : rand(8, 17);
  }

  function goToDesk(rig, urgent) {
    releaseSlot(rig);
    releaseMeetingSeat(rig);
    rig.pending = null;
    rig.activity = null;
    rig.activityInfo = null;
    setRigCup(rig, false);
    const path = planRoute(rig.root.position, { x: rig.seat.x, z: rig.seat.z }, null, rig.seat.linkNode);
    startWalk(rig, path, () => sitAtDesk(rig), urgent ? 3.2 : 1.55, true);
  }

  function sitInMeeting(rig, seatIndex) {
    const seat = CONFERENCE.seats[seatIndex];
    if (!seat) {
      goToDesk(rig, false);
      return;
    }
    rig.mode = "conference";
    rig.atDesk = false;
    rig.returning = false;
    rig.inMeeting = true;
    rig.meetingSeat = seatIndex;
    rig.meetingTarget = null;
    meetingSeatOwners[seatIndex] = rig.id;
    rig.seatOffset = DESK_SEAT_Y;
    rig.targetYaw = seat.yaw;
    rig.root.position.x = seat.x;
    rig.root.position.z = seat.z;
    setRigCup(rig, false);
    rig.activity = null;
    rig.activityInfo = { icon: "📋", label: "En reunión" };
  }

  function sendToMeeting(rig, seatIndex) {
    releaseSlot(rig);
    rig.pending = null;
    rig.activity = null;
    rig.activityInfo = { icon: "📋", label: "Yendo a reunión" };
    setRigCup(rig, false);
    const seat = CONFERENCE.seats[seatIndex];
    const fromNode = rig.atDesk ? rig.seat.linkNode : null;
    const path = planRoute(rig.root.position, { x: seat.x, z: seat.z }, fromNode, seat.node);
    rig.meetingTarget = seatIndex;
    rig.meetingSeat = seatIndex;
    meetingSeatOwners[seatIndex] = rig.id;
    startWalk(rig, path, () => sitInMeeting(rig, seatIndex), 1.65, false);
  }

  /** La reunión activa (o su fin) cambia los destinos de los asistentes. */
  function setMeeting(meeting) {
    const active = Boolean(meeting && meeting.active && Array.isArray(meeting.attendees));
    const attendees = active ? meeting.attendees : [];
    for (const rig of rigs.values()) {
      const seatIndex = attendees.indexOf(rig.id);
      const involved = rig.inMeeting || rig.meetingSeat !== null || rig.meetingTarget !== null;
      if (seatIndex >= 0) {
        if (rig.mustWork) continue;
        if (rig.inMeeting && rig.mode === "conference" && rig.meetingSeat === seatIndex) continue;
        if (rig.mode === "walk" && !rig.returning && rig.meetingTarget === seatIndex) {
          rig.meetingSeat = seatIndex;
          meetingSeatOwners[seatIndex] = rig.id;
          continue;
        }
        sendToMeeting(rig, seatIndex);
      } else if (involved) {
        releaseMeetingSeat(rig);
        if (rig.mode === "conference" || rig.mode === "walk") goToDesk(rig, false);
      }
    }
  }

  function freeSlot(type, exclude = -1) {
    const owners = slotOwners[type];
    if (!owners) return -1;
    const free = [];
    owners.forEach((owner, index) => {
      if (!owner && index !== exclude) free.push(index);
    });
    return free.length ? free[Math.floor(Math.random() * free.length)] : -1;
  }

  function pickActivity() {
    const pool = Object.keys(ACTIVITIES);
    while (pool.length) {
      let total = 0;
      for (const type of pool) total += ACTIVITY_WEIGHTS[type] || 1;
      let r = Math.random() * total;
      let chosen = pool[0];
      for (const type of pool) {
        r -= ACTIVITY_WEIGHTS[type] || 1;
        if (r <= 0) {
          chosen = type;
          break;
        }
      }
      pool.splice(pool.indexOf(chosen), 1);
      const index = freeSlot(chosen);
      if (index >= 0) return { type: chosen, index };
    }
    return null;
  }

  function arriveAtActivity(rig) {
    if (!rig.pending) {
      sitAtDesk(rig);
      return;
    }
    const { type, index } = rig.pending;
    rig.pending = null;
    const slot = ACTIVITIES[type].slots[index];
    rig.targetYaw = slot.yaw;
    rig.atDesk = false;
    rig.returning = false;
    rig.activity = { type, index };
    if (type === "coffee") {
      rig.mode = "coffee-brew";
      rig.activity.phase = "brew";
      rig.activity.until = nowSec() + 1.7;
    } else if (type === "sofa" || type === "beanbag") {
      rig.mode = type;
      rig.seatOffset = slot.seat ?? -0.24;
      rig.activity.phase = "chill";
      rig.activity.until = nowSec() + rand(11, 19);
    } else if (type === "foosball") {
      rig.mode = "foosball";
      rig.seatOffset = 0;
      rig.activity.phase = "play";
      rig.activity.until = nowSec() + rand(9, 15);
    } else if (type === "arcade") {
      rig.mode = "arcade";
      rig.seatOffset = 0;
      rig.activity.phase = "play";
      rig.activity.until = nowSec() + rand(8, 13);
    } else {
      rig.mode = "rack";
      rig.seatOffset = 0;
      rig.activity.phase = "check";
      rig.activity.until = nowSec() + rand(5, 8);
    }
  }

  function startActivityTrip(rig, type, index) {
    slotOwners[type][index] = rig.id;
    rig.slot = { type, index };
    rig.pending = { type, index };
    rig.activityInfo = ACTIVITIES[type];
    const dest = ACTIVITIES[type].slots[index];
    const path = planRoute(rig.root.position, dest, null, dest.node || null);
    startWalk(rig, path, () => arriveAtActivity(rig), 1.45, false);
  }

  function finishActivity(rig) {
    const act = rig.activity;
    if (!act) return;
    const type = act.type;
    releaseSlot(rig);
    rig.activity = null;

    if (type === "coffee") {
      // a veces se lleva el café al sillón
      const sofaIndex = Math.random() < 0.55 ? freeSlot("sofa") : -1;
      if (sofaIndex >= 0) {
        startActivityTrip(rig, "sofa", sofaIndex);
        return;
      }
      goToDesk(rig, false);
      return;
    }

    if (type === "sofa" || type === "beanbag") {
      if (Math.random() < 0.3) {
        const coffeeIndex = freeSlot("coffee");
        if (coffeeIndex >= 0) {
          setRigCup(rig, false);
          startActivityTrip(rig, "coffee", coffeeIndex);
          return;
        }
      }
      goToDesk(rig, false);
      return;
    }

    if (Math.random() < 0.22) {
      const coffeeIndex = freeSlot("coffee");
      if (coffeeIndex >= 0) {
        startActivityTrip(rig, "coffee", coffeeIndex);
        return;
      }
    }
    goToDesk(rig, false);
  }

  function updateActivity(rig, t) {
    const act = rig.activity;
    if (!act) return;
    if (rig.mode === "coffee-brew") {
      if (t >= act.until) {
        rig.mode = "coffee";
        act.phase = "sip";
        rig.activityInfo = ACTIVITIES.coffee;
        setRigCup(rig, true);
        act.until = t + rand(4.5, 8);
      }
      return;
    }
    if (rig.mode === "coffee" || rig.mode === "sofa" || rig.mode === "beanbag" || rig.mode === "foosball" || rig.mode === "arcade" || rig.mode === "rack") {
      if (t >= act.until) finishActivity(rig);
    }
  }

  function tryStartBreak(rig) {
    const pick = pickActivity();
    if (!pick) return false;
    const { type, index } = pick;
    slotOwners[type][index] = rig.id;
    rig.slot = { type, index };
    rig.pending = { type, index };
    rig.activityInfo = ACTIVITIES[type];
    const dest = ACTIVITIES[type].slots[index];
    const path = planRoute(rig.root.position, dest, rig.seat.linkNode, dest.node || null);
    startWalk(rig, path, () => arriveAtActivity(rig), 1.45, false);
    return true;
  }

  function ensureWork(rig) {
    if (!rig.mustWork) return;
    if (rig.mode === "desk" && rig.atDesk) return;
    if (rig.mode === "walk" && rig.returning) return;
    goToDesk(rig, true);
  }

  function setSessions(sessions) {
    const grouped = new Map();
    for (const session of sessions || []) {
      const agent = session.agent || "build";
      if (!grouped.has(agent)) grouped.set(agent, []);
      grouped.get(agent).push(session);
    }
    for (const rig of rigs.values()) {
      const current = activeSession(grouped.get(rig.id));
      const mustWork = Boolean(current && (current.status === "working" || current.status === "waiting"));
      const was = rig.mustWork;
      rig.workStatus = current ? current.status : null;
      rig.mustWork = mustWork;
      if (mustWork) {
        ensureWork(rig);
      } else if (was && rig.atDesk && rig.mode === "desk") {
        rig.breakTimer = Math.max(rig.breakTimer, rand(6, 12));
      }
    }
  }

  /* ---------- Animación de poses ---------- */
  function animateRig(rig, t, dt) {
    const av = rig.avatar;
    const a = 1 - Math.exp(-dt * 14);
    const aRot = 1 - Math.exp(-dt * 10);
    const sitting = rig.mode === "desk" || rig.mode === "sofa" || rig.mode === "beanbag" || rig.mode === "conference";
    const walking = rig.mode === "walk" && rig.nav.active;
    const working = rig.mustWork && rig.workStatus === "working";
    const waiting = rig.mustWork && rig.workStatus === "waiting";

    // altura y giro de la raíz
    let targetY = 0;
    if (sitting) targetY = rig.mode === "desk" ? DESK_SEAT_Y : rig.seatOffset;
    if (walking) targetY = Math.abs(Math.sin(rig.walkPhase)) * 0.028;
    rig.root = av.root;
    av.root.position.y = lerp(av.root.position.y, targetY, 1 - Math.exp(-dt * 12));

    const yawDiff = ((rig.targetYaw - av.root.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    av.root.rotation.y += yawDiff * aRot;

    // objetivos de pose
    let hipLX = 0;
    let hipRX = 0;
    let kneeLX = 0;
    let kneeRX = 0;
    let shLX = 0;
    let shRX = 0;
    let shLZ = -0.08;
    let shRZ = 0.08;
    let elLX = -0.12;
    let elRX = -0.12;
    let headX = 0;
    let headY = 0;
    let headZ = 0;
    let bodyX = 0;
    let bodyY = 0.82;

    if (sitting) {
      hipLX = -1.42;
      hipRX = -1.42;
      kneeLX = 1.42;
      kneeRX = 1.42;
      if (rig.mode === "desk") {
        if (working) {
          shLX = -0.62 + Math.sin(t * 16 + rig.phase) * 0.02;
          shRX = -0.62 + Math.sin(t * 16 + rig.phase + 1.2) * 0.02;
          shLZ = 0.2;
          shRZ = -0.2;
          elLX = -1.0 + Math.sin(t * 17 + rig.phase) * 0.055;
          elRX = -1.0 + Math.sin(t * 17 + rig.phase + Math.PI) * 0.055;
          bodyX = 0.07;
          headX = 0.06;
          headY = Math.sin(t * 0.7 + rig.phase) * 0.06;
        } else if (waiting) {
          shLX = -0.5;
          shRX = -0.5;
          shLZ = 0.16;
          shRZ = -0.16;
          elLX = -0.85;
          elRX = -0.85;
          bodyX = 0.02;
          headZ = Math.sin(t * 0.9 + rig.phase) * 0.07;
          headY = Math.sin(t * 0.5 + rig.phase) * 0.16;
        } else {
          shLX = -0.36;
          shRX = -0.36;
          shLZ = 0.12;
          shRZ = -0.12;
          elLX = -0.82;
          elRX = -0.82;
          bodyX = 0.02;
          headY = Math.sin(t * 0.45 + rig.phase) * 0.28;
          headX = Math.sin(t * 0.7 + rig.phase) * 0.03;
        }
      } else if (rig.mode === "conference") {
        // sentado en la mesa de la sala de conferencias
        bodyX = rig.speaking ? 0.08 : 0.03;
        headX = 0.02;
        headY = Math.sin(t * 0.55 + rig.phase) * 0.22;
        headZ = Math.sin(t * 0.8 + rig.phase) * 0.04;
        if (rig.speaking) {
          shRX = -0.95 + Math.sin(t * 4.2 + rig.phase) * 0.16;
          shRZ = -0.22;
          elRX = -0.7 + Math.sin(t * 5 + rig.phase) * 0.18;
          shLX = -0.48;
          shLZ = 0.16;
          elLX = -0.95;
        } else {
          shLX = -0.5;
          shRX = -0.5;
          shLZ = 0.15;
          shRZ = -0.15;
          elLX = -0.95;
          elRX = -0.95;
        }
      } else {
        // sillón o puf
        bodyX = rig.mode === "beanbag" ? -0.14 : -0.08;
        shLX = -0.4;
        shRX = -0.4;
        shLZ = 0.08;
        shRZ = -0.08;
        elLX = -0.95;
        elRX = -0.95;
        headY = Math.sin(t * 0.35 + rig.phase) * 0.36;
        headX = 0.02;
      }
    } else if (walking) {
      const s = Math.sin(rig.walkPhase);
      hipLX = -s * 0.6;
      hipRX = s * 0.6;
      kneeLX = Math.max(0, -s) * 0.8;
      kneeRX = Math.max(0, s) * 0.8;
      shLX = s * 0.5;
      shRX = -s * 0.5;
      shLZ = -0.08;
      shRZ = 0.08;
      elLX = -0.24 - Math.max(0, s) * 0.25;
      elRX = -0.24 - Math.max(0, -s) * 0.25;
      bodyX = 0.05;
      headY = 0;
    } else if (rig.mode === "coffee-brew") {
      shLX = -1.15 + Math.sin(t * 3 + rig.phase) * 0.04;
      shRX = -1.15 + Math.sin(t * 3 + rig.phase + 1) * 0.04;
      shLZ = 0.12;
      shRZ = -0.12;
      elLX = -0.55;
      elRX = -0.55;
      bodyX = 0.04;
      headX = 0.12;
      headY = Math.sin(t * 0.6 + rig.phase) * 0.2;
    } else if (rig.mode === "coffee") {
      shLX = 0;
      shLZ = -0.08;
      elLX = -0.15;
      bodyX = 0.0;
      headY = Math.sin(t * 0.55 + rig.phase) * 0.28;
    } else if (rig.mode === "foosball") {
      shLX = -0.85 + Math.sin(t * 7 + rig.phase) * 0.3;
      shRX = -0.85 + Math.sin(t * 7 + rig.phase + Math.PI) * 0.3;
      shLZ = 0.1;
      shRZ = -0.1;
      elLX = -0.8 + Math.sin(t * 7 + rig.phase + 1) * 0.12;
      elRX = -0.8 + Math.sin(t * 7 + rig.phase + Math.PI + 1) * 0.12;
      bodyX = 0.07;
      headX = 0.1;
    } else if (rig.mode === "arcade") {
      shLX = -0.92 + Math.sin(t * 11 + rig.phase) * 0.04;
      shRX = -0.92 + Math.sin(t * 11 + rig.phase + Math.PI) * 0.04;
      shLZ = 0.1;
      shRZ = -0.1;
      elLX = -0.85 + Math.sin(t * 13 + rig.phase) * 0.05;
      elRX = -0.85 + Math.sin(t * 13 + rig.phase + 1.5) * 0.05;
      bodyX = 0.02;
      headX = 0.04;
    } else if (rig.mode === "rack") {
      shLX = 0;
      shLZ = -0.08;
      elLX = -0.15;
      bodyX = 0.02;
      headY = Math.sin(t * 0.8 + rig.phase) * 0.18;
      headX = 0.02;
    }

    // brazo derecho con café
    let sipTarget = 0;
    if (rig.hasCup) {
      if (rig.mode === "coffee" || rig.mode === "sofa" || rig.mode === "beanbag") {
        const cycle = (t + rig.phase * 1.3) % 5.6;
        sipTarget = cycle > 4.3 ? 1 : 0;
      }
    }
    rig.sip = lerp(rig.sip, sipTarget, 1 - Math.exp(-dt * 4.5));

    if (rig.hasCup) {
      if (rig.mode === "coffee" || rig.mode === "sofa" || rig.mode === "beanbag" || walking) {
        const k = rig.sip;
        shRX = lerp(-0.74 + Math.sin(t * 1.6 + rig.phase) * 0.03, -1.72, k);
        shRZ = lerp(-0.14, -0.3, k);
        elRX = lerp(-1.4, -1.75, k);
      }
      const restX = 0.26;
      const restY = sitting ? 0.1 : 0.14;
      const restZ = 0.33;
      const sipX = 0.07;
      const sipY = 0.71;
      const sipZ = 0.25;
      const k = rig.sip;
      av.cup.position.set(lerp(restX, sipX, k), lerp(restY, sipY, k), lerp(restZ, sipZ, k));
      av.cup.rotation.x = -0.5 * k;
      av.cup.rotation.z = 0.15 * k;
    } else {
      av.cup.visible = false;
    }

    // aplicar lerps
    av.legL.hip.rotation.x = lerp(av.legL.hip.rotation.x, hipLX, a);
    av.legR.hip.rotation.x = lerp(av.legR.hip.rotation.x, hipRX, a);
    av.legL.hip.rotation.z = lerp(av.legL.hip.rotation.z, -0.05, a);
    av.legR.hip.rotation.z = lerp(av.legR.hip.rotation.z, 0.05, a);
    av.legL.knee.rotation.x = lerp(av.legL.knee.rotation.x, kneeLX, a);
    av.legR.knee.rotation.x = lerp(av.legR.knee.rotation.x, kneeRX, a);

    av.armL.shoulder.rotation.x = lerp(av.armL.shoulder.rotation.x, shLX, a);
    av.armR.shoulder.rotation.x = lerp(av.armR.shoulder.rotation.x, shRX, a);
    av.armL.shoulder.rotation.z = lerp(av.armL.shoulder.rotation.z, shLZ, a);
    av.armR.shoulder.rotation.z = lerp(av.armR.shoulder.rotation.z, shRZ, a);
    av.armL.elbow.rotation.x = lerp(av.armL.elbow.rotation.x, elLX, a);
    av.armR.elbow.rotation.x = lerp(av.armR.elbow.rotation.x, elRX, a);

    av.head.rotation.x = lerp(av.head.rotation.x, headX, a);
    av.head.rotation.y = lerp(av.head.rotation.y, headY, a);
    av.head.rotation.z = lerp(av.head.rotation.z, headZ, a);
    av.body.rotation.x = lerp(av.body.rotation.x, bodyX, a);
    av.body.position.y = bodyY + Math.sin(t * 1.6 + rig.phase) * (sitting ? 0.006 : 0.003);

    // parpadeo
    const blink = ((t + rig.phase * 1.7) % 4.6) < 0.12;
    const eyeTarget = blink ? 0.14 : 1.15;
    const eyeK = 1 - Math.exp(-dt * 26);
    for (const eye of av.eyes) eye.scale.y = lerp(eye.scale.y, eyeTarget, eyeK);

    // boca (en espera, más pequeña)
    const mouthTarget = waiting ? 0.68 : 1;
    av.mouth.scale.x = lerp(av.mouth.scale.x, mouthTarget, 1 - Math.exp(-dt * 8));

    // texto de actividad en la etiqueta
    const activityText = rig.activityInfo ? `${rig.activityInfo.icon} ${rig.activityInfo.label}` : "";
    if (rig.label.activityEl.textContent !== activityText) rig.label.activityEl.textContent = activityText;
  }

  function update(t, dt) {
    let foosballPlaying = false;
    let offDesk = 0;
    for (const rig of rigs.values()) {
      if (rig.mode !== "desk" || !rig.atDesk) offDesk += 1;
    }
    for (const rig of rigs.values()) {
      if (rig.mode === "walk") advanceWalk(rig, dt);
      if (rig.mustWork) {
        ensureWork(rig);
      } else if (rig.atDesk && rig.mode === "desk") {
        rig.breakTimer -= dt;
        if (rig.breakTimer <= 0) {
          // máximo 5 agentes fuera a la vez: siempre queda gente en los escritorios
          if (rig.inMeeting || rig.meetingTarget !== null) {
            rig.breakTimer = rand(3, 6);
          } else if (offDesk >= 5) {
            rig.breakTimer = rand(3, 6);
          } else if (!tryStartBreak(rig)) {
            rig.breakTimer = rand(2, 4);
          } else {
            offDesk += 1;
          }
        }
      }
      updateActivity(rig, t, dt);
      if (rig.inMeeting && rig.activityInfo) {
        const label = rig.speaking ? "Hablando en reunión" : "En reunión";
        if (rig.activityInfo.label !== label) rig.activityInfo = { icon: "📋", label };
      }
      animateRig(rig, t, dt);
      if (rig.mode === "foosball") foosballPlaying = true;
    }
    return { foosballPlaying };
  }

  function resetAll() {
    meetingSeatOwners.fill(null);
    for (const rig of rigs.values()) {
      releaseSlot(rig);
      releaseMeetingSeat(rig);
      rig.pending = null;
      rig.activity = null;
      rig.activityInfo = null;
      rig.speaking = false;
      setRigCup(rig, false);
      rig.nav = { path: [], index: 0, speed: 1.5, active: false, onArrive: null };
      rig.mode = "desk";
      rig.atDesk = true;
      rig.returning = false;
      rig.seatOffset = DESK_SEAT_Y;
      rig.targetYaw = 0;
      rig.walkPhase = 0;
      rig.root.position.set(rig.seat.x, DESK_SEAT_Y, rig.seat.z);
      rig.root.rotation.y = 0;
      rig.breakTimer = rand(3, 9);
      rig.mustWork = false;
      rig.workStatus = null;
      rig.lastStatus = "none";
    }
  }

  function debugAssign(rigId, type, index) {
    const rig = rigs.get(rigId);
    if (!rig || !ACTIVITIES[type] || !ACTIVITIES[type].slots[index]) return false;
    if (slotOwners[type][index]) return false;
    if (rig.slot) releaseSlot(rig);
    rig.pending = null;
    rig.activity = null;
    setRigCup(rig, false);
    startActivityTrip(rig, type, index);
    return true;
  }

  return { update, setSessions, ensureWork, easeInOut, debugAssign, resetAll, setMeeting };
}
