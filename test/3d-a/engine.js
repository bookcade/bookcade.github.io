// Rum for the Captain: the game rules, deterministic (fixed steps, seeded random), so simulated players can test it.
// Everything about the chapter comes from the game sheet (sheet.js).
(function (G) {
  const SH = G.BENBOW_SHEET, R = SH.room, LY = SH.layout;
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function create(seed) {
    const s = { t: 0, r: rng(seed || 1), stage: 0, mt: 0, done: null, points: 0, pennies: 0, cat: { guests: 0, captain: 0, months: 0 },
      served: 0, captainServed: 0, left: 0, hearts: SH.hearts || 3, inv: 0, fight: null, hits: 0, knives: [], nextThrow: 0, thrower: 0, wasted: 0, fx: [], oppT: 0, oppGap: 0, beatDone: false, lastBeatT: -1e9, beatsShown: [], firstFoeT: [],
      jim: { x: LY.jimStart.x, y: LY.jimStart.y, tray: R.tray, target: null, busy: 0, face: 1 } };
    s.spots = [{ kind: 'captain', x: LY.captain.x, y: LY.captain.y, open: true, d: { state: 'drinking', drinkT: 3, p: 1, full: 1, drinksLeft: Infinity } }]
      .concat(LY.tables.map((t, i) => ({ kind: 'guest', x: t.x, y: t.y, open: false, d: null, cool: 1 + i * 0.8, look: 0 })));
    applyLevel(s);
    return s;
  }
  function L(s) { return SH.levels[s.stage]; }
  function applyLevel(s) {
    const lv = L(s); s.mult = lv.mult; s.t0 = s.t; s.mt = 0; s.done_n = 0; s.beatDone = false; s.lastBeatT = -1e9; // one beat per level, after the level opener has gone
    // who is in the room this level (Act 1): the captain, Black Dog, the guests
    const cap = s.spots[0], bd = s.spots[1], cs = lv.captain || 'present', ds = lv.blackDog || 'none';
    cap.throwing = cs === 'throwing'; bd.throwing = ds === 'throwing';
    // the sickbed: the captain's place moves to the far corner, and the table there closes
    cap.bed = cs === 'bed'; const at = cap.bed ? LY.bed : LY.captain; cap.x = at.x; cap.y = at.y;
    if (cap.bed) { cap.open = true; if (!cap.d || cap.d.state === 'waiting') cap.d = { state: 'drinking', drinkT: 2, p: 1, full: 1, drinksLeft: Infinity }; }
    if (cs === 'throwing') { cap.open = true; cap.d = null; }
    else if (cs === 'bed') { /* set above */ }
    else if (cs === 'present') { cap.open = true; if (!cap.d) cap.d = { state: 'drinking', drinkT: 2, p: 1, full: 1, drinksLeft: Infinity }; cap.fallen = false; }
    else if (cs === 'fallen') { cap.open = true; cap.fallen = true; cap.d = { state: 'waiting', p: 1, full: lv.captainPatience, drinksLeft: Infinity }; }
    else { cap.open = false; cap.d = null; }
    if (ds === 'seated') { bd.kind = 'blackdog'; bd.open = true; if (!bd.d || bd.d.drinksLeft !== Infinity) bd.d = { state: 'waiting', p: 1, full: lv.blackDogPatience, drinksLeft: Infinity }; }
    else if (ds === 'fighting') { bd.kind = 'blackdog'; bd.open = false; bd.d = null; }
    else if (ds === 'throwing') { bd.kind = 'blackdog'; bd.open = true; bd.d = null; }
    else if (bd.kind === 'blackdog') { bd.kind = 'guest'; bd.d = null; bd.cool = 1; }
    s.spots.forEach((sp, i) => { if (sp.kind === 'guest') { const was = sp.open; sp.open = i <= lv.tables && !(cap.bed && i === 4); if (!sp.open) sp.d = null; if (sp.open && !was) sp.cool = 0.5 + s.r() * 1.5; } });
    s.pew = lv.pew ? { factor: 1, next: s.t + 1.5 } : null;
    s.fight = lv.fight ? { reach: lv.fight.reach, speed: lv.fight.speed } : null;
    s.knives = []; s.nextThrow = lv.knives ? 2 : 0;
    if (ds !== 'none' || lv.fight || lv.knives || lv.pew || cs === 'fallen') s.firstFoeT[s.stage] = 0; // an antagonist is there from the first second
  }
  // where the fight is: between the captain's table and Black Dog's, swinging out into the room
  function fightPos(s, at) { const t = at == null ? s.t : at, f = s.fight, A = s.spots[0], B = s.spots[1], m = 0.5 + 0.45 * Math.sin(t * f.speed * 2);
    return { x: A.x + (B.x - A.x) * m, y: A.y + (B.y - A.y) * m + 26 + 44 * Math.sin(t * f.speed * 1.3) }; }
  function opp(s) { s.oppGap = Math.max(s.oppGap, s.t - s.oppT); s.oppT = s.t; }
  function end(s, won, why) { if (!s.done) s.done = { won, why, t: s.t }; }
  // where Jim stands to use a spot
  function standAt(s, tg) { if (tg.kind === 'cask') return { x: LY.cask.x - 40, y: LY.cask.y + 62 }; const sp = s.spots[tg.i]; return { x: sp.x + (sp.x < 180 ? 52 : -52), y: sp.y + 14 }; }
  function command(s, tg) { if (s.done) return; s.jim.target = tg && tg.kind === 'stop' ? null : tg; s.jim.dir = null; }
  // keyboard: Pac-Man style. Jim keeps walking in the chosen direction until a wall or a table stops him;
  // walking into a table's serving spot or the cask uses it.
  function steer(s, dx, dy) { if (s.done) return; s.jim.target = null; s.jim.dir = { dx, dy }; }
  const BOUNDS = { x0: 16, x1: 344, y0: 192, y1: 558 };
  function blocked(s, x, y) {
    if (x < BOUNDS.x0 || x > BOUNDS.x1 || y < BOUNDS.y0 || y > BOUNDS.y1) return true;
    return s.spots.some(sp => ((x - sp.x) / 40) ** 2 + ((y - (sp.y + 8)) / 20) ** 2 < 1);
  }
  function zoneAt(s, x, y) {
    const c = standAt(s, { kind: 'cask' }); if (Math.hypot(x - c.x, y - c.y) < 26) return { kind: 'cask' };
    for (let i = 0; i < s.spots.length; i++) { if (!s.spots[i].open) continue; const a = standAt(s, { kind: 'spot', i }); if (Math.hypot(x - a.x, y - a.y) < 26) return { kind: 'spot', i }; }
    return null;
  }
  function waiting(sp) { return sp.open && sp.d && sp.d.state === 'waiting'; }

  function step(s, dt) {
    if (s.done) return;
    s.t += dt; s.mt += dt;
    const lv = L(s), j = s.jim, prog = Math.min(1, s.done_n / SH.encountersPerLevel), ramp = 1 - (1 - (lv.ramp || 1)) * prog;
    // drinkers: drink, then wait with patience running down
    for (const sp of s.spots) {
      if (!sp.open || sp.throwing) continue; // the bosses throwing knives are not drinking
      if (!sp.d) { sp.cool -= dt; if (sp.cool <= 0) { const full = lv.guestPatience; sp.d = { state: 'waiting', p: 1, full, drinksLeft: 1 + Math.floor(s.r() * lv.maxDrinks) }; sp.look = (s.guestN = (s.guestN || 0) + 1); opp(s); } continue; }
      const d = sp.d;
      d.full = (sp.kind === 'captain' ? lv.captainPatience : sp.kind === 'blackdog' ? lv.blackDogPatience : lv.guestPatience) * ramp;
      if (d.state === 'drinking') { d.drinkT -= dt; if (d.drinkT <= 0) { if (d.drinksLeft <= 0) { sp.d = null; sp.cool = lv.arrival; } else { d.state = 'waiting'; d.p = 1; opp(s); if (sp.kind === 'captain' && s.firstFoeT[s.stage] == null) s.firstFoeT[s.stage] = s.t - s.t0; } } }
      else if (d.state === 'waiting') {
        d.p -= dt / d.full;
        if (d.p <= 0) {
          if (sp.kind === 'captain') return end(s, false, sp.fallen ? 'Nobody came. The captain lay where he fell.' : 'The captain drew his knife. The inn emptied.');
          if (sp.kind === 'blackdog') return end(s, false, 'Black Dog lost patience, and his face changed horribly.');
          sp.d = null; sp.cool = lv.arrival; s.left++; s.fx.push({ k: 'left', x: sp.x, y: sp.y, t: 1 });
        }
      }
    }
    // Jim walks to his target and uses it
    if (j.busy > 0) { j.busy -= dt; if (j.busy <= 0) { j.busy = 0; if (j.doing === 'fill') j.tray = R.tray; j.doing = null; } }
    else if (j.dir) {
      const stepL = R.walk * (s.pew ? s.pew.factor : 1) * dt, nx = j.x + j.dir.dx * stepL, ny = j.y + j.dir.dy * stepL;
      if (j.dir.dx) j.face = j.dir.dx > 0 ? 1 : -1;
      if (blocked(s, nx, ny)) j.dir = null; else { j.x = nx; j.y = ny; }
      const z = zoneAt(s, j.x, j.y), zk = z ? z.kind + (z.i ?? '') : null;
      if (zk && zk !== j.zone) { if (z.kind === 'cask') { if (j.tray < R.tray) { j.busy = R.fillTime; j.doing = 'fill'; j.dir = null; } } else if (serve(s, z.i) === 'served') j.dir = null; }
      j.zone = zk;
    }
    else if (j.target) {
      const at = standAt(s, j.target), dx = at.x - j.x, dy = at.y - j.y, d = Math.hypot(dx, dy), stepL = R.walk * (s.pew ? s.pew.factor : 1) * dt;
      if (Math.abs(dx) > 1) j.face = dx > 0 ? 1 : -1;
      if (d > stepL) { j.x += dx / d * stepL; j.y += dy / d * stepL; }
      else {
        j.x = at.x; j.y = at.y; const tg = j.target; j.target = null;
        if (tg.kind === 'cask') { if (j.tray < R.tray) { j.busy = R.fillTime; j.doing = 'fill'; } }
        else serve(s, tg.i);
      }
    }
    if (s.inv > 0) s.inv -= dt;
    // Blind Pew holds Jim's arm: every few seconds he starts hurrying him along or holding him back
    if (s.pew) { const P = lv.pew; if (s.t >= s.pew.next) { s.pew.factor = s.pew.factor === P.hurry ? P.hold : s.pew.factor === P.hold ? (s.r() < 0.5 ? P.hurry : 1) : (s.r() < 0.5 ? P.hurry : P.hold); s.pew.next = s.t + P.every[0] + (P.every[1] - P.every[0]) * prog; } }
    // knives: only the flying blade touching Jim's body hurts (never the warning line)
    // knives: the captain and Black Dog take turns throwing at each other; each throw is wound up first (warn), then flies
    if (lv.knives) {
      const K = lv.knives;
      if (s.t >= s.nextThrow) { const a = s.spots[s.thrower], b = s.spots[1 - s.thrower]; s.knives.push({ from: s.thrower, t0: s.t, ax: a.x, ay: a.y - 34, bx: b.x, by: b.y - 34, fly: false, x: a.x, y: a.y - 34 }); s.thrower = 1 - s.thrower; s.nextThrow = s.t + K.every[0] + (K.every[1] - K.every[0]) * prog; opp(s); }
      for (const kn of s.knives) {
        if (!kn.fly && s.t - kn.t0 >= K.warn) kn.fly = true;
        if (kn.fly) { const L2 = Math.hypot(kn.bx - kn.ax, kn.by - kn.ay); kn.d = (kn.d || 0) + K.speed * dt; const f = Math.min(1, kn.d / L2); kn.x = kn.ax + (kn.bx - kn.ax) * f; kn.y = kn.ay + (kn.by - kn.ay) * f; if (f >= 1) kn.done = true;
          if (!kn.done && s.inv <= 0 && Math.abs(j.x - kn.x) < 14 + K.width * 0.35 && kn.y > j.y - 60 && kn.y < j.y + 22) { kn.done = true; s.hearts--; s.hits++; s.inv = 1; s.fx.push({ k: 'hit', x: j.x, y: j.y, kx: kn.x, ky: kn.y, t: 0.8 }); if (s.hearts <= 0) return end(s, false, 'A knife caught Jim. He should have waited for a gap.'); } }
      }
      s.knives = s.knives.filter(k => !k.done);
    }
    // the fight: the captain and Black Dog sweep back and forth across the room; a cutlass blow costs Jim a heart
    if (s.fight) {
      const fp = fightPos(s); s.fightPos = fp;
      const dj = Math.hypot(j.x - fp.x, j.y - fp.y);
      if (dj < s.fight.reach && s.inv <= 0) {
        s.hearts--; s.hits++; s.inv = 1.2; const k = 34 / Math.max(1, dj); j.x = Math.max(16, Math.min(344, j.x + (j.x - fp.x) * k)); j.y = Math.max(192, Math.min(558, j.y + (j.y - fp.y) * k));
        s.fx.push({ k: 'hit', x: j.x, y: j.y, kx: kn.x, ky: kn.y, t: 0.8 });
        if (s.hearts <= 0) return end(s, false, 'A cutlass caught Jim. He should have kept out of the fight.');
      }
    } else s.fightPos = null;
    // story beat in a calm moment
    const B = SH.beats, calm = s.spots.every(sp => !waiting(sp) || sp.d.p > B.calmAbove) && (!s.fight || Math.hypot(j.x - s.fightPos.x, j.y - s.fightPos.y) > s.fight.reach * 2);
    if (lv.beat && !s.beatDone && s.t - s.t0 >= B.afterStart && s.t - s.lastBeatT >= B.minGap && calm) {
      s.beatDone = true; s.lastBeatT = s.t; s.beat = { text: lv.beat, t: s.t };
      s.beatsShown.push({ stage: s.stage, minP: Math.min(1, ...s.spots.filter(waiting).map(sp => sp.d.p)) });
    }
    // end of the month: pay the bills
    if (s.done_n >= SH.encountersPerLevel) {
      s.pennies -= lv.bills;
      if (s.pennies < 0) { s.pennies = 0; return end(s, false, 'The inn couldn\'t pay its bills this month.'); }
      const bonus = SH.scoring.monthSurvived * s.mult; s.points += bonus; s.cat.months += bonus; opp(s);
      if (s.stage + 1 >= SH.levels.length) return end(s, true, 'Pew pressed a paper into the captain\'s hand: the black spot. "Ten o\'clock!" he cried, rose, and fell.');
      s.lastMonth = { stage: s.stage, bills: lv.bills, bonus, t: s.t, secs: s.mt };
      s.stage++; applyLevel(s);
    }
    s.fx = s.fx.filter(f => (f.t -= dt) > 0);
  }
  function serve(s, i) {
    const sp = s.spots[i], j = s.jim;
    if (!waiting(sp)) { s.wasted++; return 'nothing'; }
    if (j.tray <= 0) { s.fx.push({ k: 'empty', x: j.x, y: j.y, t: 0.8 }); return 'empty'; }
    j.tray--; j.busy = R.serveTime; j.doing = 'serve';
    const d = sp.d; d.state = 'drinking'; d.drinkT = R.drinkTime; d.drinksLeft--; s.done_n++;
    if (sp.kind === 'captain' && sp.fallen) { const v = SH.scoring.perGuestDrink.points * s.mult; s.points += v; s.cat.guests += v; s.fx.push({ k: 'pts', x: sp.x, y: sp.y - 40, v: Math.round(v), t: 1 }); }
    else if (sp.kind === 'captain') { const v = SH.scoring.perCaptainDrink.points * s.mult; s.points = Math.max(0, s.points + v); s.cat.captain += v; s.captainServed++; s.fx.push({ k: 'pts', x: sp.x, y: sp.y - 40, v: Math.round(v), t: 1 }); }
    else { const v = SH.scoring.perGuestDrink.points * s.mult; s.points += v; s.cat.guests += v; s.pennies += SH.scoring.perGuestDrink.pennies; s.served++; s.fx.push({ k: 'pts', x: sp.x, y: sp.y - 40, v: Math.round(v), t: 1 }); }
    opp(s);
    return 'served';
  }
  function score(s) {
    const r = Math.round, c = s.cat;
    const lines = [['Guests served (' + s.served + ')', r(c.guests)], ['Free rum for the captain (' + s.captainServed + ')', r(c.captain)], ['Levels cleared (' + (s.stage + (s.done && s.done.won ? 1 : 0)) + ')', r(c.months)]].filter(l => l[1] !== 0 || l[0].startsWith('Guests'));
    return { value: r(s.points), unit: 'points', lines, reached: s.stage + 1 };
  }

  // Simulated players. A novice walks to the nearest thirsty table and tops the captain up too early;
  // an expert goes to whoever will run out first and leaves the captain until it is nearly too late.
  // a player who sees a throw winding up stops short of the knife's line instead of walking into it
  function kHalt(s, k, j) {
    const seen = s.knives.filter(kn => s.t - kn.t0 >= (k.knifeReact || 0)); if (!seen.length || (k.knifeCare != null && s.r() > k.knifeCare * 0.05 + 0.95 * (k.knifeCare))) return false;
    const a = standAt(s, j.target), A = s.spots[0], B = s.spots[1], side = (px, py) => Math.sign((B.x - A.x) * (py - (A.y - 34)) - (B.y - A.y) * (px - A.x));
    const dist = Math.abs((B.y - A.y) * (j.x - A.x) - (B.x - A.x) * (j.y - 16 - (A.y - 34))) / Math.hypot(B.x - A.x, B.y - A.y);
    return side(j.x, j.y - 16) !== side(a.x, a.y - 16) && dist > 30 && dist < 70;
  }
  function bot(s, k) {
    const j = s.jim; if (j.busy) return null;
    if (j.target) { if (s.knives.length && !k.ignoreFight && kHalt(s, k, j)) return { kind: 'stop' }; return null; }
    if (s.botWait == null) s.botWait = k.react;
    if ((s.botWait -= 1 / 60) > 0) return null;
    s.botWait = k.react;
    const walkNow = R.walk * (s.pew ? s.pew.factor : 1);
    const travel = i => Math.hypot(standAt(s, { kind: 'spot', i }).x - j.x, standAt(s, { kind: 'spot', i }).y - j.y) / walkNow + R.serveTime;
    // is the walk there clear of the fight? check where the fight will be at each point of the walk
    const crossesKnives = tg => { const seen = s.knives.filter(kn => s.t - kn.t0 >= (k.knifeReact || 0)); if (!seen.length || k.ignoreFight || (k.knifeCare != null && s.r() > k.knifeCare)) return false; const a = standAt(s, tg), A = s.spots[0], B = s.spots[1];
      const seg = (p1, p2, p3, p4) => { const d = (p2.x - p1.x) * (p4.y - p3.y) - (p2.y - p1.y) * (p4.x - p3.x); if (!d) return false; const u = ((p3.x - p1.x) * (p4.y - p3.y) - (p3.y - p1.y) * (p4.x - p3.x)) / d, v = ((p3.x - p1.x) * (p2.y - p1.y) - (p3.y - p1.y) * (p2.x - p1.x)) / d; return u >= -0.1 && u <= 1.1 && v >= 0 && v <= 1; };
      return seg({ x: j.x, y: j.y - 16 }, { x: a.x, y: a.y - 16 }, { x: A.x, y: A.y - 34 }, { x: B.x, y: B.y - 34 }) || Math.abs((B.y - A.y) * (j.x - A.x) - (B.x - A.x) * (j.y - 16 - (A.y - 34))) / Math.hypot(B.x - A.x, B.y - A.y) < 34; };
    const safe = tg => { if (crossesKnives(tg)) return false; if (!s.fight || k.ignoreFight) return true; const a = standAt(s, tg), d = Math.hypot(a.x - j.x, a.y - j.y), n = Math.max(1, Math.ceil(d / 12));
      for (let q = 0; q <= n; q++) { const x = j.x + (a.x - j.x) * q / n, y = j.y + (a.y - j.y) * q / n, fp = fightPos(s, s.t + (d * q / n) / R.walk + (k.hazLag || 0)); if (Math.hypot(x - fp.x, y - fp.y) < s.fight.reach + (k.hazMargin || 12)) return false; } return true; };
    if (j.tray <= 0) return safe({ kind: 'cask' }) ? { kind: 'cask' } : null;
    const c = [];
    s.spots.forEach((sp, i) => {
      if (!waiting(sp) || !safe({ kind: 'spot', i })) return;
      const left = sp.d.p * sp.d.full - travel(i);
      if (sp.kind === 'captain') { if (k.early ? sp.d.p < k.early : left < (k.margin || 2.5)) c.push({ i, left }); }
      else c.push({ i, left });
    });
    if (!c.length) return j.tray < R.tray && safe({ kind: 'cask' }) ? { kind: 'cask' } : null;
    let pick;
    if (k.err && s.r() < k.err) pick = c[Math.floor(s.r() * c.length)];
    else if (k.greedy) pick = c.reduce((a, b) => travel(a.i) <= travel(b.i) ? a : b);
    else pick = c.reduce((a, b) => a.left <= b.left ? a : b);
    return { kind: 'spot', i: pick.i };
  }
  function simulate(seed, k, maxT) {
    const s = create(seed);
    while (!s.done && s.t < (maxT || 900)) { const c = bot(s, k); if (c) command(s, c); step(s, 1 / 60); }
    return s;
  }
  G.BB = { SHEET: SH, create, step, command, steer, blocked, fightPos, serve, score, bot, simulate, standAt, waiting };
})(typeof window !== 'undefined' ? window : globalThis);
