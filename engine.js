// Illustrative PWR response model. All state variables use relative scales.
function makeGame(sound = () => {}, best = 0) {
  const cap = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
  const missions = [
    { title: "Demand increase", goal: 65, hold: 8, time: 65 },
    { title: "Pump disturbance", goal: 35, hold: 10, time: 60 },
    { title: "Demand recovery", goal: 80, hold: 12, time: 75 },
  ];
  const g = { best };
  function begin(shift = false) {
    Object.assign(g, {
      sec: 0,
      shift,
      stage: 0,

      hold: 0,
      remaining: 65,
      trip: false,
      heat: 46.2,
      power: 50,
      steam: 50,
      flow: 100,
      feed: 100,
      pumps: [true, true],
      rate: 100,
      rods: 50,
      position: 50,
      hot: false,
      store: 50,
      clock: 0,
      graph: [],
      events: [],
      report: null,
      lock: 0,
      incident: false,
      paused: false,
    });
    log(
      shift
        ? "Response test started. Stage 1 of 3."
        : "Manual mode. Initial conditions established.",
    );
    for (let i = 0; i < 100; i++) g.graph.push([46.2, 50, 50]);
  }
  function log(msg, type = "ok") {
    g.events.unshift({ msg, type, at: g.sec });
    g.events.length = Math.min(g.events.length, 20);
  }
  function stop(auto = false) {
    if (g.trip || g.report) return;
    g.trip = true;
    g.rods = 0;
    g.hold = 0;
    log(
      auto
        ? "Automatic shutdown · thermal index limit reached"
        : "Manual trip · control rods inserting",
      "alarm",
    );
    sound("alarm");
    if (g.shift)
      end(false, auto ? "The heat limit triggered a shutdown." : "A manual trip ended the test.");
  }
  function reset() {
    if (!g.trip || g.report) return;
    if (g.heat > 43 || g.position > 1 || g.power > 2) {
      log("Cooling in progress. Reset unlocks below 43.", "warn");
      return;
    }
    g.trip = false;
    g.hot = false;
    g.rods = 0;
    log("Reset complete. Rods fully lowered.");
    sound("ok");
  }
  function end(win, reason) {
    if (g.report) return;
    g.report = { win, reason };

    sound(win ? "win" : "alarm");
  }
  function pump(i) {
    if (g.lock && i === 1) {
      log("Pump B unavailable during the simulated fault.", "warn");
      return;
    }
    g.pumps[i] = !g.pumps[i];
    sound("click");
    log(
      "Coolant pump " + (i ? "B" : "A") + (g.pumps[i] ? " online" : " switched off"),
      g.pumps[i] ? "ok" : "warn",
    );
  }
  function set(k, v) {
    if (k === "rods" && g.trip) {
      if (g.events[0].msg !== "Rod drive locked during shutdown.")
        log("Rod drive locked during shutdown.", "warn");
      return;
    }
    g[k] = cap(Math.round(v), k === "rate" ? 20 : 0);
  }
  function advance(dt) {
    if (g.paused || g.report) return;
    const ease = (v, target, lag) => v + (target - v) * (1 - Math.exp(-dt / lag));
    g.sec += dt;
    g.clock += dt;
    g.position += cap(g.rods - g.position, -dt * (g.trip ? 90 : 24), dt * 24);
    g.power = ease(g.power, g.trip ? 0 : g.position, g.trip ? 0.52 : 1.5);
    g.store = ease(g.store, g.power, 12);
    let commanded = (+g.pumps[0] + +g.pumps[1]) * 0.5 * g.rate;
    g.flow = ease(g.flow, commanded, 1.5);
    let cooling = (g.flow / 100) * (0.08 + (0.92 * g.feed) / 100);
    let removal = (g.heat - 12) * cooling * 1.46;
    const decay = 0.92 * g.power + 0.08 * g.store;
    let residual = g.trip ? Math.max(0, (g.heat - 12) * 0.62) : 0;
    g.heat = cap(g.heat + (decay - removal - residual) * 0.092 * dt, 12, 100);
    g.steam = ease(g.steam, cap((removal * g.feed) / (8 + 0.92 * g.feed)), 1.05);
    if (g.heat >= 80 && !g.hot && !g.trip) {
      g.hot = true;
      log("High thermal index · automatic trip at 96%", "warn");
      sound("warn");
    }
    if (g.heat < 76 && g.hot && !g.trip) {
      g.hot = false;
      log("Thermal index below warning range.");
    }
    if (g.heat >= 96) stop(true);
    if (g.clock >= 0.35) {
      g.clock -= 0.35;
      g.graph.push([g.heat, g.steam, g.power]);
      g.graph.shift();
    }
    if (g.shift && !g.report) {
      let m = missions[g.stage];
      g.remaining -= dt;
      if (g.stage === 1 && !g.incident && g.remaining < 56) {
        g.lock = 9;
        g.incident = true;
        g.pumps[1] = false;
        log("Pump B fault · 9 seconds offline", "warn");
        sound("warn");
      }
      if (g.lock > 0) {
        g.lock = Math.max(0, g.lock - dt);
        if (!g.lock) log("Pump B available. Switch it on manually.");
      }
      let good = Math.abs(g.steam - m.goal) <= 5 && g.heat < 80;
      g.hold = good ? g.hold + dt : 0;
      if (g.hold >= m.hold) {
        if (g.stage === missions.length - 1) {
          end(true, "All three observation intervals were completed.");
          return;
        }
        g.stage++;
        g.remaining = missions[g.stage].time;
        g.hold = 0;
        log("Observation complete. Target band updated.");
        sound("ok");
      } else if (g.remaining <= 0)
        end(false, "Observation interval incomplete for " + m.title + ".");
    }
  }
  begin();
  return { g, missions, begin, stop, reset, pump, set, advance, log };
}
