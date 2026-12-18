(() => {
  "use strict";
  const $ = (id) => document.getElementById(id),
    screen = $("screen"),
    stage = $("stage"),
    out = screen.getContext("2d"),
    make = (w, h) => {
      let a = document.createElement("canvas");
      a.width = w;
      a.height = h;
      return a;
    };
  const master = make(1600, 940),
    glass = make(367, 417),
    main = master.getContext("2d");
  let c = main,
    mobile = false,
    labOpen = false,
    muted = true,
    audio,
    drone,
    volume,
    prev = performance.now(),
    timer = 0,
    best = 0;
  const ice = "#8bcced",
    mint = "#87cfbe",
    warm = "#f2bc77",
    red = "#ff9486",
    white = "#effbff",
    dim = "#95b7c7",
    ink = "#05141e",
    pi = Math.PI;
  const mono = 'Consolas, "DejaVu Sans Mono", monospace',
    sans = 'Arial, "Liberation Sans", sans-serif';
  const { g, missions, begin, stop, reset, pump, set, advance, log } = makeGame(chime, best);
  const pct = (n) => Math.round(n) + "%",
    zero = (n) => String(Math.floor(n)).padStart(2, "0"),
    time = (n) => zero(n / 60) + ":" + zero(n % 60);
  function chime(id) {
    if (muted || !audio) return;
    let tones = {
      click: [270],
      ok: [510, 825],
      warn: [540, 540],
      alarm: [360, 240, 360],
      win: [390, 520, 655, 780],
    };
    (tones[id] || tones.click).forEach((f, i) => {
      let o = audio.createOscillator(),
        a = audio.createGain(),
        now = audio.currentTime + i * 0.145;
      o.type = id === "alarm" ? "triangle" : "sine";
      o.frequency.value = f;
      a.gain.setValueAtTime(0.0001, now);
      a.gain.exponentialRampToValueAtTime(0.075, now + 0.01);
      a.gain.exponentialRampToValueAtTime(0.0001, now + (id === "click" ? 0.05 : 0.22));
      o.connect(a);
      a.connect(audio.destination);
      o.start(now);
      o.stop(now + 0.25);
    });
  }
  function toggleSound() {
    if (!audio) {
      try {
        audio = new AudioContext();
        drone = audio.createOscillator();
        volume = audio.createGain();
        volume.gain.value = 0;
        drone.connect(volume);
        volume.connect(audio.destination);
        drone.start();
      } catch {
        log("Sound unavailable on this device.", "warn");
        return;
      }
    }
    audio.resume();
    muted = !muted;
    chime("ok");
  }
  function rect(x, y, w, h, col, r = 0, stroke = null, line = 1) {
    c.beginPath();
    if (r) c.roundRect(x, y, w, h, r);
    else c.rect(x, y, w, h);
    if (col) {
      c.fillStyle = col;
      c.fill();
    }
    if (stroke) {
      c.lineWidth = line;
      c.strokeStyle = stroke;
      c.stroke();
    }
  }
  function grad(x, y, w, h, ...colors) {
    let m = c.createLinearGradient(x, y, x + w, y + h);
    colors.forEach((q, i) => m.addColorStop(i / (colors.length - 1), q));
    return m;
  }
  function text(
    str,
    x,
    y,
    size = 18,
    col = white,
    align = "left",
    bold = 600,
    font = sans,
    max = 999,
  ) {
    c.font = bold + " " + size + "px " + font;
    c.fillStyle = col;
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillText(str, x, y, max);
  }
  function line(p, col, width = 1) {
    c.beginPath();
    p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.strokeStyle = col;
    c.lineWidth = width;
    c.lineJoin = "round";
    c.stroke();
  }
  function circ(x, y, r, col, stroke, width = 1) {
    c.beginPath();
    c.arc(x, y, r, 0, pi * 2);
    if (col) {
      c.fillStyle = col;
      c.fill();
    }
    if (stroke) {
      c.lineWidth = width;
      c.strokeStyle = stroke;
      c.stroke();
    }
  }
  function glow(x, y, r, color, alpha = 1) {
    let a = c.createRadialGradient(x, y, 0, x, y, r);
    a.addColorStop(0, color);
    a.addColorStop(1, color + "00");
    c.save();
    c.globalAlpha *= alpha;
    rect(x - r, y - r, r * 2, r * 2, a);
    c.restore();
  }
  function led(x, y, col, size = 5) {
    circ(x, y, size + 3, "#020810", "#506170");
    if (col) {
      glow(x, y, 4 * size, col, 0.47);
      circ(x, y, size, col);
      circ(x - 1, y - 1, size * 0.48, "#ffffffaa");
    } else circ(x, y, size, "#34404a");
  }
  function panel(x, y, w, h, col = "#0a1d29") {
    rect(x, y, w, h, grad(x, y, 0, h, col, "#020c13"), 5, "#375363", 1.5);
    c.save();
    c.globalAlpha = 0.21;
    for (let j = y + 7; j < y + h; j += 4) rect(x, j, w, 1, "#02070c");
    c.restore();
  }
  function key(x, y, w, h, str, on = false, color = mint, size = 18) {
    rect(x, y, w, h, on ? "#a6d8e4" : "#213646", 3, on ? "#c0e4ed" : "#6d8494", 1);
    text(str, x + w / 2, y + h / 2 + 1, size, on ? "#031d23" : white, "center", 700, sans, w - 10);
  }
  function header() {
    rect(0, 0, 1600, 65, "#0c1f2d");
    if (!mobile) {
      text("NUCLEAR REACTOR SIMULATOR", 40, 32, 29, white, "left", 700, sans, 500);
      rect(0, 65, 1600, 48, "#172e40");
      text("PRESSURISED WATER REACTOR   /   PWR", 42, 89, 17, ice, "left", 600, mono);
      text("Relative model values (%)  ·  Time (min:s)", 800, 89, 17, white, "center", 500, sans);
      text("EDUCATIONAL MODEL   /   UNIT 01", 1559, 89, 16, dim, "right", 600, mono);
    } else {
      text("NUCLEAR REACTOR", 349, 23, 21, white);
      text("SIMULATOR   /   PWR", 349, 47, 16, ice, "left", 600, mono);
    }
    key(618, 10, 130, 36, "Explore 3D", false, mint, 16);
    key(761, 10, 91, 36, "Guide", false, mint, 16);
    key(865, 10, 117, 36, muted ? "Sound off" : "Sound on", !muted, mint, 16);
    key(995, 10, 107, 36, g.report ? "Results" : g.paused ? "Resume" : "Pause", g.paused, mint, 16);
    key(1115, 10, 126, 36, "New session", false, mint, 16);
    if (!mobile && document.fullscreenEnabled)
      key(
        1308,
        22,
        133,
        36,
        document.fullscreenElement ? "Exit full screen" : "Full screen",
        false,
        mint,
        16,
      );
  }
  function monitor(title, sign) {
    c = glass.getContext("2d");
    panel(0, 0, 367, 417);
    rect(0, 0, 367, 50, "#112f40");
    rect(0, 48, 367, 2, "#315568");
    text(title, 20, 25, 18, ice, "left", 700, mono);
    text(sign, 346, 25, 17, white, "right", 600, mono);
  }
  function putMonitor(x, side) {
    c = main;
    c.drawImage(glass, x, 154, 367, 417);
  }
  const { cos, sin } = Math;
  function telemetry() {
    monitor("TRANSIENT RESPONSE", time(g.sec));
    text("Core thermal index", 20, 82, 20, white);
    text(pct(g.heat), 347, 82, 26, g.heat >= 80 ? red : white, "right", 600, mono);
    rect(21, 105, 324, 10, "#304656");
    rect(21, 105, g.heat * 3.24, 10, g.heat >= 80 ? red : mint);
    rect(280, 99, 2, 22, warm);
    text("0", 21, 136, 14, dim, "left", 500, mono);
    text("80", 280, 136, 14, warm, "center", 500, mono);
    text("100", 346, 136, 14, dim, "right", 500, mono);
    for (let [y, label, n, col] of [
      [171, "Fission power", g.power, warm],
      [201, "Steam output", g.steam, ice],
    ]) {
      rect(21, y - 2, 18, 4, col);
      text(label, 52, y, 18, white, "left", 500);
      text(pct(n), 345, y, 20, col, "right", 600, mono);
    }
    text("Relative value (%)", 21, 240, 15, dim, "left", 500);
    for (let i = 0; i <= 4; i++) {
      let y = 266 + i * 28;
      text(String(100 - i * 25), 48, y, 13, dim, "right", 500, mono);
      rect(58, y, 284, 1, "#2c4454");
    }
    for (let j = 0; j <= 7; j++) rect(58 + j * 40.55, 266, 1, 113, "#263f51");
    for (let [k, col] of [
      [2, warm],
      [1, ice],
    ]) {
      let q = g.graph.map((v, i) => [58 + i * 2.87, 378 - v[k] * 1.12]);
      line(q, col, 2.6);
      circ(...q.at(-1), 3.5, col);
    }
    text("−35 s", 58, 398, 14, dim, "left", 500, mono);
    text("Time", 200, 398, 14, dim, "center", 500, sans);
    text("0 s", 345, 398, 14, dim, "right", 500, mono);
    putMonitor(42, 1);
  }
  function status() {
    if (g.trip)
      return g.heat > 43 || g.power > 2 || g.position > 1
        ? "SHUTDOWN  /  RESIDUAL COOLING"
        : "SHUTDOWN  /  RESET AVAILABLE";
    if (g.heat >= 80) return "WARNING  /  THERMAL INDEX";
    if (g.flow < 5) return "LOW PRIMARY FLOW";
    if (g.lock) return "PUMP B  /  OFFLINE " + Math.ceil(g.lock) + "s";
    if (g.feed < 15) return "ALERT  /  LOW FEED";
    if (g.paused) return "SIMULATION PAUSED";
    return g.power < 1 ? "FISSION POWER LOW" : "SIMULATION ACTIVE";
  }
  function rightPanel() {
    let m = missions[g.stage],
      hit = Math.abs(g.steam - m.goal) <= 5 && g.heat < 80;
    monitor(g.shift ? "RESPONSE TEST" : "MODEL VARIABLES", g.shift ? g.stage + 1 + " / 3" : "PWR");
    if (!g.shift) {
      for (const [j, label, value] of [
        [0, "Rod withdrawal", g.position],
        [1, "Pump speed setting", g.rate],
        [2, "Feedwater setting", g.feed],
      ]) {
        text(label, 21, 82 + 32 * j, 18, white, "left", 500);
        text(pct(value), 346, 82 + 32 * j, 19, ice, "right", 600, mono);
      }
      key(21, 176, 324, 48, "Run response test", false, ice, 18);
    } else {
      text(m.title, 20, 83, 20, white, "left", 600, sans, 230);
      text(
        time(Math.max(0, g.remaining) + 0.99),
        345,
        83,
        23,
        g.remaining < 12 ? red : ice,
        "right",
        600,
        mono,
      );
      text("STEAM OUTPUT BAND", 21, 122, 16, dim, "left", 600, mono);
      text(
        m.goal - 5 + "–" + (m.goal + 5) + "%",
        21,
        160,
        34,
        hit ? mint : white,
        "left",
        700,
        mono,
      );
      text(
        "Time " + g.hold.toFixed(1) + " / " + m.hold + "s",
        345,
        162,
        17,
        hit ? mint : dim,
        "right",
        600,
        mono,
      );
      rect(21, 193, 324, 11, "#24414e", 4);
      if (g.hold > 0.05) rect(21, 193, (324 * g.hold) / m.hold, 11, mint, 4);
      text(
        g.heat >= 80
          ? "Thermal index above limit"
          : hit
            ? "Within target band"
            : g.steam < m.goal
              ? "Below target band"
              : "Above target band",
        21,
        226,
        17,
        hit ? mint : warm,
      );
    }
    rect(20, 248, 326, 1, "#345267");
    text("PRIMARY FLOW", 21, 276, 16, dim, "left", 600, mono);
    text(pct(g.flow), 346, 276, 24, g.flow < 5 ? red : ice, "right", 700, mono);
    text("STEAM OUTPUT", 21, 316, 16, dim, "left", 600, mono);
    text(pct(g.steam), 346, 316, 24, white, "right", 700, mono);
    key(21, 350, 324, 42, "Event log   ·   " + g.events.length, false, mint, 17);
    putMonitor(1191, -1);
  }
  const phase = [0, 0, 0, 0];
  function flow(path, col, rate, progress, w = 9, shell = true) {
    let parts = [],
      total = 0;
    for (let j = 1; j < path.length; j++) {
      let a = path[j - 1],
        b = path[j],
        len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len) {
        parts.push({ a, b, len, from: total });
        total += len;
      }
    }
    let xy = (p) => {
      let s = parts.find((q) => q.from + q.len > p) || parts.at(-1),
        f = (p - s.from) / s.len;
      return s.a.map((v, i) => v + (s.b[i] - v) * f);
    };
    if (shell) {
      line(path, "#030b0f", w + 7);
      line(path, "#416275", w + 3);
      line(path, "#112330", w);
    }
    c.save();
    c.globalAlpha = 0.16 + (0.6 * rate) / 100;
    line(path, col, w * 0.61);
    c.restore();
    if (rate < 1) return;
    c.save();
    c.globalAlpha = 0.45 + (0.55 * rate) / 100;
    for (let i = progress % 32; i < total; i += 32) {
      let a = xy(i);
      line([xy(Math.max(0, i - 7)), a], col, w * 0.53);
      glow(...a, w * 1.2, col, 0.65);
      circ(...a, w * 0.235, white);
    }
    c.restore();
  }
  function centerDisplay() {
    c.save();
    c.beginPath();
    c.rect(461, 133, 678, 444);
    c.clip();
    panel(461, 133, 678, 444);
    for (let i = 0; i < 29; i++) rect(461 + i * 25, 174, 1, 410, "#122835");
    for (let i = 0; i < 17; i++) rect(461, 174 + i * 25, 678, 1, "#122835");
    const col = g.trip || g.heat >= 80 ? red : g.flow < 5 || g.lock || g.feed < 15 ? warm : mint;
    rect(461, 133, 678, 43, "#0e2938");
    led(484, 154, col);
    text(status(), 501, 155, 17, col, "left", 700, mono);
    text("PWR SECTION", 1118, 155, 16, ice, "right", 600, mono);
    glow(622, 379, 192, g.heat > 80 ? red : warm, 0.08 + g.heat * 0.0013);
    glow(979, 373, 181, ice, 0.16);
    let hot = g.heat > 80 ? red : warm;
    flow(
      [
        [1051, 486],
        [1097, 486],
        [1097, 526],
        [491, 526],
        [491, 315],
        [535, 315],
      ],
      ice,
      g.flow,
      phase[0],
    );
    flow(
      [
        [712, 315],
        [782, 315],
        [782, 486],
        [908, 486],
      ],
      hot,
      g.flow,
      phase[1],
    );
    flow(
      [
        [979, 187],
        [979, 197],
      ],
      white,
      g.steam,
      phase[2],
      9,
    );
    flow(
      [
        [1115, 281],
        [1061, 281],
      ],
      mint,
      g.feed,
      phase[3],
      6,
    );
    c.drawImage(assets.core, 443, 176, 358, 358);
    c.drawImage(assets.steam, 794, 170, 370, 370);
    // Rod ends move down into the assembly as the insertion depth increases.
    let depth = 347 + (100 - g.position) * 1.03;
    for (let i = -3; i <= 3; i++) {
      let x = 622 + i * 10.65;
      rect(x - 2.6, 282, 5.2, depth - 282, grad(x - 3, 0, 6, 0, "#051322", "#2f5269", "#09162b"));
      rect(x - 2.4, depth - 5, 4.8, 5, mint);
    }
    glow(622, 406, 91, hot, g.heat / 170);
    c.save();
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 65; i++) {
      let x = 584 + ((i * 73.83) % 76),
        y = 349 + ((i * 31.29) % 105);
      let p = (1 + Math.sin(g.sec * 6 + i * 13)) * 0.5;
      if (i < g.power * 0.65) {
        glow(x, y, 9, warm, p * 0.78);
        circ(x, y, 1 + p * 0.94, warm);
      }
    }
    c.restore();
    flow(
      [
        [534, 315],
        [572, 315],
        [572, 462],
        [593, 489],
        [622, 493],
        [622, 462],
      ],
      ice,
      g.flow,
      phase[0],
      4,
      false,
    );
    flow(
      [
        [622, 460],
        [622, 339],
        [652, 315],
        [713, 315],
      ],
      hot,
      g.flow,
      phase[1],
      4,
      false,
    );
    for (let i of [0, 1]) {
      let r = 18 + i * 11;
      let bend = Array.from({ length: 23 }, (_, j) => [
        979 - r * cos((j * pi) / 22),
        329 - r * sin((j * pi) / 22),
      ]);
      flow(
        [[906, 486], [979 - r, 486], ...bend.slice(0, 12)],
        hot,
        g.flow,
        phase[1] + i * 11,
        4,
        false,
      );
      flow(
        [...bend.slice(11), [979 + r, 486], [1053, 486]],
        ice,
        g.flow,
        phase[0] + i * 10,
        4,
        false,
      );
    }
    for (let i = 0; i < 60; i++) {
      let p = (phase[2] / 236 + i * 0.618) % 1;
      if (i >= g.steam * 0.6) continue;
      let x = 979 + sin(95 * i + 6 * p) * 34 * (1 - Math.max(0, p - 0.78) * 4),
        y = 454 - 266 * p;
      if (p < 0.63) circ(x, y, p * 3 + 0.8, null, "#a5f1ffbb", 1.35);
      else glow(x, y, 10, white, 0.44);
    }
    // Flow readouts and legend
    for (let [x, y, txt, val, color] of [
      [801, 219, "POWER", g.power, warm],
      [1078, 223, "STEAM", g.steam, white],
      [798, 416, "FLOW", g.flow, ice],
    ]) {
      rect(x - 48, y - 29, 96, 60, "#06141ef5", 5, "#2b4956");
      text(txt, x, y - 13, 14, dim, "center", 600, mono);
      text(pct(val), x, y + 10, 23, color, "center", 700, mono);
    }
    text("FEED", 1093, 266, 14, mint, "center", 600, mono);
    text("REACTOR", 622, 554, 17, white, "center", 600, mono);
    text("STEAM GENERATOR", 980, 554, 17, white, "center", 600, mono);
    for (let [x, n] of [
      [758, 0],
      [828, 1],
    ]) {
      let y = 526,
        run = g.pumps[n];
      circ(x, y, 22, "#030910", "#416070", 3);
      circ(x, y, 17, "#152c37", run ? ice : "#696969", 1.5);
      c.save();
      c.translate(x, y);
      c.rotate(run ? g.sec * 4 : 0);
      for (let j = 0; j < 5; j++) {
        c.rotate((pi * 2) / 5);
        rect(1, -2, 13, 5, run ? ice : "#727984", 2);
      }
      c.restore();
      circ(x, y, 5, "#091521");
      text(n ? "B" : "A", x, y + 33, 14, run ? ice : dim, "center", 600, mono);
    }
    c.restore();
  }
  function rail() {
    const last = g.events[0],
      alert = g.trip || g.heat >= 80;
    rect(410, 610, 780, 37, "#041018", 4, "#405468");
    text("LOG", 432, 629, 16, dim, "left", 700, mono);
    text(time(last.at), 480, 629, 16, ice, "left", 500, mono);
    text(
      last.msg,
      556,
      629,
      17,
      last.type === "alarm" ? red : last.type === "warn" ? warm : mint,
      "left",
      600,
      mono,
      612,
    );
    if (!mobile) {
      text("EVENT RECORD", 42, 630, 16, dim, "left", 600, mono);
      text("PWR    /    NORMALISED MODEL", 1559, 630, 16, dim, "right", 600, mono);
    }
  }
  function toggler(x, y, i) {
    let run = g.pumps[i],
      locked = i && g.lock > 0;
    rect(x - 39, y - 54, 78, 108, "#06111c", 9, "#7891a1", 2);
    rect(x - 33, y - 48, 66, 96, grad(x, y - 48, 0, 96, "#010509", "#40505a", "#020811"), 8);
    let yy = run ? y - 37 : y - 6;
    rect(x - 28, yy + 4, 56, 45, "#05080d", 5);
    rect(x - 28, yy, 56, 42, grad(x, yy, 0, 42, "#8d9fac", "#283943", "#16202a"), 6, "#9babb3");
    for (let k = 0; k < 3; k++) rect(x - 19, yy + 20 + k * 6, 38, 2, "#0a1720");
    rect(x - 18, yy + 8, 36, 5, run ? mint : locked ? red : "#455760", 2);
    if (run) glow(x, yy + 10, 26, mint, 0.45);
    text(
      locked ? "FAULT" : run ? "ON" : "OFF",
      x,
      y + 75,
      18,
      run ? mint : locked ? red : dim,
      "center",
      700,
      mono,
    );
  }
  function slider(x, y, w, frac, col) {
    rect(x - 12, y - 14, w + 24, 29, "#040d16", 7, "#496073");
    for (let j = 0; j <= 20; j++) {
      let xx = x + (w * j) / 20;
      rect(xx - 1, y - 26, 2, j % 5 === 0 ? 10 : 5, "#9cb6c9");
    }
    rect(x, y - 3, w, 6, "#344451", 2);
    if (frac > 0) rect(x, y - 3, w * frac, 6, col, 2);
    let xx = x + w * frac;
    rect(xx - 19, y - 27, 40, 58, "#050912", 5, "#040c12");
    rect(
      xx - 19,
      y - 29,
      38,
      52,
      grad(0, y - 29, 0, 52, "#b1c5ca", "#5c7386", "#203441", "#566c78"),
      5,
      "#c3d0d2",
    );
    for (let j = -2; j <= 2; j++) rect(xx - 13, y + j * 8 - 4, 26, 2, "#122330");
    rect(xx - 18, y - 5, 36, 5, col);
    glow(xx, y - 2, 16, col, 0.47);
  }
  function desk() {
    for (let [x, w, name] of [
      [109, 368, "PRIMARY COOLANT"],
      [501, 533, "CONTROL RODS"],
      [1058, 242, "FEEDWATER"],
      [1324, 167, "PROTECTION"],
    ]) {
      rect(
        x,
        665,
        w,
        237,
        grad(0, 665, 0, 237, "#253d50eb", "#142435fa", "#122232fa"),
        7,
        "#5b7183",
      );
      text(name, x + w / 2, 691, 18, white, "center", 700, mono);
      rect(x + 12, 709, w - 24, 1, "#526778");
    }
    for (let i = 0; i < 2; i++) {
      let x = 166 + i * 95;
      text(i ? "PUMP B" : "PUMP A", x, 730, 16, dim, "center", 700, mono);
      toggler(x, 803, i);
    }
    text("SPEED", 388, 735, 16, dim, "center", 600, mono);
    rect(331, 751, 113, 51, "#061523", 4, "#465e70");
    text(pct(g.rate), 388, 777, 25, ice, "center", 700, mono);
    slider(330, 853, 116, (g.rate - 20) / 80, ice);
    text("FULLY IN", 528, 740, 16, dim, "left", 700, mono);
    text("FULLY OUT", 1006, 740, 16, dim, "right", 700, mono);
    rect(684, 718, 169, 43, "#051421", 5, "#547384");
    text("OUT " + pct(g.position), 769, 740, 20, mint, "center", 700, mono);
    slider(547, 794, 442, g.rods / 100, mint);
    key(529, 844, 145, 39, "Lower  −5", false, mint, 17);
    key(695, 844, 145, 39, "50%", false, mint, 17);
    key(861, 844, 145, 39, "Raise  +5", false, mint, 17);
    let x = 1179,
      y = 781;
    for (let i = 0; i <= 20; i++) {
      let a = pi * (0.75 + i * 0.075);
      line(
        [
          [x + cos(a) * 55, y + sin(a) * 55],
          [x + cos(a) * 62, y + sin(a) * 62],
        ],
        i <= g.feed / 5 ? ice : "#718297",
        3,
      );
    }
    circ(x, y + 4, 51, "#030911");
    circ(x, y, 49, grad(x - 40, y - 45, 80, 85, "#d7e2e7", "#48525b", "#1d2732", "#687883"));
    circ(x, y, 41, grad(x - 30, y - 33, 60, 66, "#435669", "#0d1c27"), "#122130", 2);
    let angle = pi * (0.75 + g.feed * 0.015);
    line(
      [
        [x + cos(angle) * 30, y + sin(angle) * 30],
        [x + cos(angle) * 48, y + sin(angle) * 48],
      ],
      ice,
      6,
    );
    text(pct(g.feed), x, y + 1, 19, white, "center", 700, mono);
    key(1082, 846, 81, 37, "−10");
    key(1195, 846, 81, 37, "+10");
    let sx = 1407,
      sy = 777;
    circ(sx, sy + 4, 59, "#020b14");
    circ(sx, sy, 56, grad(sx, sy - 65, 0, 130, "#d9ae57", "#8f4b0c"));
    circ(sx, sy, 48, "#27080a");
    circ(sx, sy + 3, 44, "#680c0d");
    if (g.trip) glow(sx, sy, 98, red, 0.65);
    circ(sx, sy - 3, 42, grad(sx, sy - 49, 0, 90, "#ff9e82", "#ed332b", "#9b1416"), "#ffa688", 1);
    text("TRIP", sx, sy - 2, 20, white, "center", 800);
    key(
      1346,
      846,
      122,
      37,
      "Reset",
      g.trip && g.heat <= 43 && g.power <= 2 && g.position <= 1,
      mint,
      17,
    );
  }
  const popup = $("popup"),
    content = $("content");
  const tiles = [
    // source rectangle on the desk, then destination on the narrow layout
    [331, 0, 935, 65, 0, 0, 800, 76],
    [438, 106, 724, 495, 0, 76, 800, 542],
    [15, 118, 420, 487, 0, 618, 400, 462],
    [1165, 118, 420, 487, 400, 618, 400, 462],
    [400, 605, 800, 47, 0, 1080, 800, 52],
    [487, 652, 559, 264, 0, 1132, 602, 286],
    [1310, 652, 195, 264, 602, 1132, 198, 286],
    [96, 652, 394, 264, 0, 1418, 486, 315],
    [1045, 652, 265, 264, 486, 1418, 314, 315],
  ];
  const areas = [];
  function control(id, label, x, y, w, h, click, range) {
    let b = document.createElement(range ? "input" : "button");
    b.id = id;
    b.setAttribute("aria-label", label);
    b.title = label;
    if (range) {
      b.type = "range";
      b.min = range[0];
      b.max = 100;
      b.step = 1;
      b.oninput = () => set(range[1], Number(b.value));
      b.onchange = () => chime("click");
    } else
      b.onclick = () => {
        chime("click");
        click();
      };
    $("actions").appendChild(b);
    areas.push({ b, x, y, w, h });
    return b;
  }
  function layout() {
    mobile = window.innerWidth < 830 && window.innerHeight > window.innerWidth * 0.86;
    stage.classList.toggle("mobile", mobile);
    $("fullscreen").hidden = mobile || !document.fullscreenEnabled;
    let W = mobile ? 800 : 1600,
      H = mobile ? 1733 : 940;
    screen.width = W;
    screen.height = H;
    stage.style.aspectRatio = W + " / " + H;
    for (let a of areas) {
      let { x, y, w, h } = a;
      if (mobile) {
        let tile = tiles.find(
          ([l, t, r, b]) =>
            x + w / 2 >= l && x + w / 2 <= l + r && y + h / 2 >= t && y + h / 2 <= t + b,
        );
        if (!tile) continue;
        let [l, t, r, b, dx, dy, dw, dh] = tile;
        x = dx + ((x - l) * dw) / r;
        y = dy + ((y - t) * dh) / b;
        w *= dw / r;
        h *= dh / b;
      }
      Object.assign(a.b.style, {
        left: (x / W) * 100 + "%",
        top: (y / H) * 100 + "%",
        width: (w / W) * 100 + "%",
        height: (h / H) * 100 + "%",
      });
    }
  }
  let lastMsg,
    displayReport = null;
  function showDialog(title, body, buttons) {
    content.replaceChildren();
    let head = document.createElement("div");
    head.innerHTML = "<small>PWR   /   EDUCATIONAL MODEL</small><h2>" + title + "</h2>" + body;
    content.append(head);
    for (let [str, fn, secondary] of buttons) {
      let btn = document.createElement("button");
      btn.textContent = str;
      if (secondary) btn.className = "alt";
      btn.onclick = () => {
        popup.close();
        if (fn) fn();
        prev = performance.now();
      };
      content.append(btn);
    }
    if (!popup.open) popup.showModal();
  }
  function newGame(shift) {
    displayReport = null;
    begin(shift);
    chime("ok");
  }
  function menu() {
    showDialog("New session", "<p>Restore the initial conditions and clear the event log.</p>", [
      ["Manual mode", () => newGame(false)],
      ["Response test", () => newGame(true)],
      ["Cancel", null, true],
    ]);
  }
  function guide() {
    showDialog(
      "Operating the console",
      `<p>This simplified PWR model uses dimensionless indices. The percentages are relative to the model scale. They do not represent instrument readings from a plant.</p>
      <p><strong>Rod withdrawal</strong> increases the simulated fission power. The orange power trace responds before the blue steam output trace.</p>
      <p><strong>Primary coolant flow</strong> depends on the number of active pumps and their shared speed setting. The feedwater control acts on the secondary side.</p>
      <p><strong>Response test</strong> compares three changes in steam demand. The second stage includes a temporary loss of pump B.</p>
      <p><strong>Trip</strong> initiates simulated shutdown. The thermal index falls gradually. In manual mode, wait for the reset indication before selecting Reset.</p>`,
      [["Back to console"]],
    );
  }
  function events() {
    showDialog(
      "Event log",
      g.events
        .map((e) => '<div class="log"><time>' + time(e.at) + "</time>" + e.msg + "</div>")
        .join(""),
      [["Close"]],
    );
  }
  function shift() {
    if (g.shift) return;
    showDialog(
      "Steam demand response test",
      `<p>Observe the time lag between changes in fission power and steam output. Each stage specifies a target band, a continuous observation interval and a time limit.</p>
      <p>Stage 1 requires 60–70% steam output for eight consecutive seconds with the core thermal index below 80%. These are illustrative criteria for the model.</p>
      <p>Starting the test restores initial conditions. Opening a dialogue or the 3D view suspends model time.</p>`,
      [
        ["Begin test", () => newGame(true)],
        ["Cancel", null, true],
      ],
    );
  }
  function report() {
    displayReport = g.report;
    showDialog(
      g.report.win ? "Response test complete" : "Response test ended",
      "<p>" +
        g.report.reason +
        "</p><p>Stages completed &nbsp; <strong>" +
        (g.stage + Number(g.report.win)) +
        " / 3</strong><br>Elapsed time &nbsp; <strong>" +
        time(g.sec) +
        "</strong><br>Final steam output &nbsp; <strong>" +
        pct(g.steam) +
        "</strong></p>",
      [
        ["Repeat test", () => newGame(true)],
        ["Manual mode", () => newGame(false), true],
        ["View data", null, true],
      ],
    );
  }
  function pause() {
    if (g.report) {
      report();
      return;
    }
    g.paused = !g.paused;
  }
  function lab(open) {
    labOpen = open;
    $("lab").hidden = !open;
    stage.inert = open;
    if (open) {
      const frame = $("explorer");
      if (!frame.getAttribute("src") && !frame.srcdoc) {
        if (window.embeddedExplorer)
          frame.srcdoc = new TextDecoder().decode(
            Uint8Array.from(atob(window.embeddedExplorer), (x) => x.charCodeAt(0)),
          );
        else frame.src = "explore.html" + (location.hash === "#neutrons" ? "#neutrons" : "");
      }
      $("back").focus();
    } else {
      $("explorer").removeAttribute("srcdoc");
      $("explorer").removeAttribute("src");
      if (location.hash === "#neutrons" || location.hash === "#explore") location.hash = "room";
      $("explore").focus();
    }
    prev = performance.now();
  }
  $("back").onclick = () => lab(false);
  control("fullscreen", "Full screen", 1306, 19, 138, 43, async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      log("Full screen unavailable in this window.", "warn");
    }
  });
  control("explore", "Open the interactive 3D reactor", 617, 7, 133, 44, () => lab(true));
  control("guide", "Model guide", 759, 7, 96, 44, guide);
  control("sound", "Toggle sound", 863, 7, 121, 44, toggleSound);
  control("pause", "Pause or resume", 993, 7, 111, 44, pause);
  control("new", "New session", 1112, 7, 133, 44, menu);
  control("shift", "Run response test", 1210, 323, 329, 61, shift);
  control("events", "Read event log", 1210, 503, 329, 53, events);
  control("log", "Read announcements", 410, 609, 780, 40, events);
  for (let i = 0; i < 2; i++)
    control("pump" + i, "Switch pump " + (i ? "B" : "A"), 123 + i * 95, 719, 86, 172, () =>
      pump(i),
    );
  control("speed", "Coolant pump speed", 330, 817, 116, 72, null, [20, "rate"]);
  control("rods", "Rod height", 547, 760, 442, 70, null, [0, "rods"]);
  control("lower", "Lower rods by five", 524, 836, 155, 58, () => set("rods", g.rods - 5));
  control("half", "Move rods halfway", 690, 836, 155, 58, () => set("rods", 50));
  control("raise", "Raise rods by five", 856, 836, 155, 58, () => set("rods", g.rods + 5));
  control("less", "Reduce feedwater", 1076, 835, 92, 60, () => set("feed", g.feed - 10));
  control("more", "Increase feedwater", 1189, 835, 92, 60, () => set("feed", g.feed + 10));
  control("stop", "Simulated reactor trip", 1348, 718, 119, 117, () => stop());
  control("reset", "Reset after cooldown", 1339, 838, 136, 56, reset);
  let knob = control("dial", "Feedwater dial. Drag up or down.", 1117, 716, 124, 115, () => {});
  knob.style.touchAction = "none";
  knob.setAttribute("role", "slider");
  knob.setAttribute("aria-valuemin", "0");
  knob.setAttribute("aria-valuemax", "100");
  let drag = null;
  knob.onpointerdown = (e) => {
    drag = [e.clientY, g.feed];
    knob.setPointerCapture(e.pointerId);
  };
  knob.onpointermove = (e) => {
    if (drag) set("feed", drag[1] + (drag[0] - e.clientY) * 1.25);
  };
  knob.onlostpointercapture = knob.onpointercancel = knob.onpointerup = () => (drag = null);
  knob.onkeydown = (e) => {
    if (e.key.startsWith("Arrow")) {
      set("feed", g.feed + (["ArrowLeft", "ArrowDown"].includes(e.key) ? -5 : 5));
      e.stopPropagation();
      e.preventDefault();
    }
  };
  window.addEventListener("keydown", (e) => {
    if (
      g.report ||
      popup.open ||
      labOpen ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.target.tagName === "INPUT"
    )
      return;
    let k = e.key.toLowerCase();
    if (k === " " && e.target.tagName === "BUTTON") return;
    if (k === " ") {
      e.preventDefault();
      pause();
    } else if (k === "a" || k === "b") pump(k === "b" ? 1 : 0);
    else if (k === "x") stop();
    else if (k === "arrowup" || k === "arrowdown") {
      e.preventDefault();
      set("rods", g.rods + (k === "arrowup" ? 5 : -5));
    }
  });
  document.addEventListener("visibilitychange", () => {
    prev = performance.now();
    if (document.hidden && volume) volume.gain.value = 0;
  });
  function sync() {
    $("rods").value = g.rods;
    $("speed").value = g.rate;
    knob.setAttribute("aria-valuenow", g.feed);
    $("shift").hidden = g.shift;
    for (let id of [
      "rods",
      "raise",
      "lower",
      "half",
      "stop",
      "pump0",
      "pump1",
      "reset",
      "dial",
      "less",
      "more",
      "speed",
    ])
      $(id).disabled = !!g.report;
    $("sound").setAttribute("aria-pressed", !muted);
    $("pause").setAttribute("aria-pressed", g.paused);
    for (let i = 0; i < 2; i++) $("pump" + i).setAttribute("aria-pressed", g.pumps[i]);
    if (lastMsg !== g.events[0]) {
      lastMsg = g.events[0];
      $("announce").textContent = lastMsg.msg;
    }
  }
  function draw() {
    main.fillStyle = "#101e2a";
    main.fillRect(0, 0, 1600, 940);
    for (let [x, width] of [
      [30, 391],
      [449, 702],
      [1179, 391],
    ])
      rect(x, 122, width, 468, "#1e3343", 4, "#465e70");
    rect(0, 651, 1600, 289, "#213342");
    header();
    telemetry();
    rightPanel();
    centerDisplay();
    rail();
    desk();
    if (g.paused || g.report) {
      rect(566, 316, 468, 78, "#02101cf2", 8, "#71dbe5", 2);
      text(g.report ? "TEST ENDED" : "SIMULATION PAUSED", 800, 355, 28, white, "center", 700, mono);
    }
    if (!mobile) out.drawImage(master, 0, 0);
    else for (let a of tiles) out.drawImage(master, ...a);
    sync();
  }
  function frame(now) {
    const dt = Math.max(0, Math.min(0.16, (now - prev) / 1000));
    if (dt < 0.032) {
      requestAnimationFrame(frame);
      return;
    }
    prev = now;
    const live = !document.hidden && !labOpen && !popup.open && !g.paused && !g.report;
    if (volume) {
      volume.gain.setTargetAtTime(live && !muted ? 0.025 : 0, audio.currentTime, 0.06);
      drone.frequency.value = 44 + g.flow * 0.17;
    }
    if (live) {
      advance(dt);
      phase[0] = (phase[0] + dt * g.flow * 0.96) % 32;
      phase[1] = (phase[1] + dt * g.flow * 0.96) % 32;
      phase[2] = (phase[2] + dt * g.steam * 1.24) % (236 * 8);
      phase[3] = (phase[3] + dt * g.feed * 0.81) % 32;
    }
    if (!labOpen && !document.hidden) draw();
    if (g.report && g.report !== displayReport) report();
    requestAnimationFrame(frame);
  }
  window.addEventListener("resize", layout);
  layout();
  const assets = {};
  Promise.all(
    ["core", "steam"].map(
      (name) =>
        new Promise((resolve, reject) => {
          let img = new Image();
          assets[name] = img;
          img.onload = resolve;
          img.onerror = reject;
          img.src = window.roomImages?.[name] || name + ".webp";
        }),
    ),
  )
    .then(() => {
      $("load").hidden = true;
      prev = performance.now();
      draw();
      requestAnimationFrame(frame);
      if (location.hash === "#neutrons" || location.hash === "#explore") lab(true);
    })
    .catch((err) => {
      console.error(err);
      $("load").textContent = "Unable to start. Extract all files or open the standalone edition.";
    });
})();
