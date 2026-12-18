(() => {
  "use strict";
  const $ = (q) => document.querySelector(q),
    el = (id) => document.getElementById(id),
    cv = $("canvas"),
    c = cv.getContext("2d"),
    pi = Math.PI;
  const icons = {
    core: '<path d="M6 7h12v10a6 4 0 0 1-12 0zM4 7h16M8 4V2m4 2V2m4 2V2M9 10v6m3-6v6m3-6v6"/>',
    fuel: '<ellipse cx="12" cy="5" rx="6" ry="3"/><path d="M6 5v14a6 3 0 0 0 12 0V5M6 12a6 3 0 0 0 12 0"/>',
    atom: '<ellipse cx="12" cy="12" rx="11" ry="4" transform="rotate(45 12 12)"/><ellipse cx="12" cy="12" rx="11" ry="4" transform="rotate(-45 12 12)"/><circle cx="12" cy="12" r="1"/>',
    steam: '<path d="M5 21C-1 14 12 10 5 3M12 21C6 14 19 10 12 3M19 21C13 14 26 10 19 3"/>',
    notes: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-5m0-4v.5"/>',
    labels: '<path d="M2 12Q12 -4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    play: '<path d="M7 4L20 12 7 20Z" fill="currentColor"/>',
    pause: '<path d="M9 6V18M15 6V18" stroke-width="3.5"/>',
    reset: '<path d="M4 5v6h6M4 11a8 8 0 1 1 2 7"/>',
    zoom: '<circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M7 10h6m-3-3v6"/>',
  };
  const icon = (k) => '<svg aria-hidden="true" viewBox="0 0 24 24">' + icons[k] + "</svg>";
  for (let k of ["notes", "labels", "reset"]) el(k).innerHTML = icon(k) + el(k).innerHTML;
  el("notes").onclick = () => $("dialog").showModal();
  let prev = "",
    view = 0,
    t = 0,
    running = !matchMedia("(prefers-reduced-motion: reduce)").matches,
    speed = 1,
    show = true,
    mode = 0,
    cut = 73,
    focus = 0,
    phase = -1,
    W,
    H,
    u,
    X,
    Y,
    links = [],
    last = performance.now();
  const aqua = "#69cfff",
    orange = "#ffb065",
    mint = "#91f0d2",
    white = "#effbff";
  const scenes = [
    [
      "Reactor core",
      "core",
      "Vessel cutaway",
      "Reactor pressure vessel",
      "Look in the <strong>lower half of the vessel</strong>. The closely spaced silver tubes are fuel rods. Each one holds a stack of solid uranium fuel pellets.",
      "Look inside a fuel rod",
      [
        [
          "Fuel rods",
          0.83,
          -1.92,
          1,
          0.64,
          "Fuel rods in the core",
          "Groups of rods form fuel assemblies. Water flows up between the rods, picking up heat through their metal walls. Tap the rods to see the uranium.",
        ],
        [
          "Rod drives",
          -1.12,
          5.13,
          -1,
          0.14,
          "Control rod drives",
          "These mechanisms move control rods into the core. Control rods absorb neutrons, so inserting them reduces the rate of fission. The uranium stays in separate fuel rods.",
        ],
        [
          "Water in",
          -3.03,
          1.58,
          -1,
          0.365,
          "Cooler water enters",
          "A pump returns water at roughly 290°C. It flows down the gap around the core, turns at the bottom and rises between the rods.",
        ],
        [
          "Hot water out",
          3.05,
          1.58,
          1,
          0.32,
          "Why does it stay liquid?",
          "Water leaves at roughly 325–330°C. A pressuriser keeps the circuit near 155 bar, high enough to keep the bulk water liquid. It carries heat to the steam generator.",
        ],
        [
          "Steel vessel",
          -2.25,
          -3.93,
          -1,
          0.81,
          "A sealed pressure vessel",
          "The thick steel shell contains the pressurised water. During normal operation, liquid water fills the vessel all the way to the top.",
        ],
      ],
    ],
    [
      "Fuel rod",
      "fuel",
      "Fuel rod · enlarged",
      "Fuel pellets and cladding",
      "The dark cylinders are <strong>uranium dioxide (UO₂)</strong>, a hard ceramic. A sealed zirconium-alloy tube surrounds the stack. Drag the cut edge or use the slider to reveal the pellets. Tap a pellet to follow a neutron between rods.",
      "Zoom into uranium-235",
      [
        [
          "Uranium pellet",
          0.44,
          0,
          1,
          0.47,
          "Uranium isotopes",
          "Each pellet contains enormous numbers of uranium atoms. Most are uranium-238. A small fraction are uranium-235, the isotope we’ll follow into the next view.",
        ],
        [
          "Cladding",
          -1.36,
          3.6,
          -1,
          0.24,
          "A thin metal barrier",
          "The cladding seals the ceramic inside the fuel rod. Heat passes through this metal to the moving water while the fuel stays inside.",
        ],
        [
          "Water",
          2.18,
          -3.62,
          1,
          0.79,
          "Heat enters the water",
          "The fragments from fission slow down inside the ceramic, heating it. Heat travels out through the cladding and the flowing water carries it away.",
        ],
      ],
    ],
    [
      "Fission",
      "atom",
      "Nuclear scale · slow motion",
      "Uranium-235 fission",
      "<strong>Fission</strong> means splitting a heavy nucleus. Fusion joins light nuclei together. This reactor gets its heat from fission.",
      "Follow the heat to steam",
      [],
    ],
    [
      "Steam",
      "steam",
      "Steam generator cutaway",
      "Steam generator",
      "Hot reactor water flows <strong>inside</strong> thousands of U-shaped tubes. Separate water surrounds them at a lower pressure. Heat crosses the metal and boils this second supply.",
      "Return to the core",
      [
        [
          "U-tubes",
          -0.89,
          -0.65,
          -1,
          0.54,
          "Two separate water circuits",
          "Follow the hot water up the left side of a tube, around the bend and down the right. The cooled water returns to the reactor. Only heat crosses the tube wall.",
        ],
        [
          "Feedwater",
          2.97,
          2.79,
          1,
          0.32,
          "Where the steam comes from",
          "Feedwater enters here and flows down the outside of the tube bundle. As it rises among the hot tubes, some of it boils into steam.",
        ],
        [
          "Steam outlet",
          0.09,
          6.15,
          1,
          0.085,
          "Steam leaves at the top",
          "Steam passes through the outlet into a sealed pipe. Any separated droplets drain back down inside the generator.",
        ],
        [
          "Separators",
          -1.02,
          3.87,
          -1,
          0.205,
          "Removing water droplets",
          "The separators spin droplets out of the rising mixture. Zigzag dryer plates above catch more droplets before the steam leaves.",
        ],
        [
          "Hot inlet",
          -2.25,
          -4.97,
          -1,
          0.86,
          "From the reactor",
          "Hot pressurised water enters the left chamber. A metal divider separates it from the cooler returning water on the right.",
        ],
        [
          "Return",
          2.25,
          -4.97,
          1,
          0.86,
          "Back to the reactor",
          "After transferring heat, the liquid leaves here. A pump circulates it back to the reactor to collect more heat.",
        ],
      ],
    ],
  ];
  const stages = [
    [
      "Approach",
      "A neutron approaches",
      "A slow neutron approaches a uranium-235 nucleus in the pellet. This nucleus contains 92 protons and 143 neutrons.",
    ],
    [
      "Capture",
      "The nucleus absorbs it",
      "The extra neutron makes an excited uranium-236 nucleus. In this example it stretches, narrows in the middle and begins to split.",
    ],
    [
      "Split",
      "Two fragments fly apart",
      "The nucleus splits. The positively charged fragments repel each other and fly apart. Three neutrons escape in this example. Other splits can produce different fragments and neutron counts.",
    ],
    [
      "Heat",
      "Motion becomes heat",
      "The fragments collide with nearby atoms and slow down, heating the pellet. Some neutrons can split more uranium nuclei. At steady power each split leads to one more, on average.",
    ],
  ];
  const times = [0, 0.29, 0.53, 0.78],
    duration = [8, 6, 12, 9];
  const legend = (items) =>
    '<div class="legend">' +
    items
      .map(([col, name]) => '<span><i style="background:' + col + '"></i>' + name + "</span>")
      .join("") +
    "</div>";
  const range = (a, v) => {
    a.value = v;
    a.style.setProperty("--pct", (100 * v) / a.max + "%");
  };
  function play(v) {
    running = v;
    el("play").innerHTML = icon(v ? "pause" : "play");
    el("play").ariaLabel = el("play").title = v ? "Pause" : "Play";
  }
  el("play").onclick = () => {
    if (t >= 1) t = 0;
    play(!running);
  };
  el("reset").onclick = () => {
    t = 0;
    play(true);
  };
  el("time").oninput = (e) => {
    t = e.target.value / 1000;
    play(false);
  };
  el("speed").onclick = (e) => {
    speed = speed == 1 ? 0.5 : speed == 0.5 ? 0.25 : speed == 0.25 ? 2 : 1;
    e.currentTarget.textContent = speed + "×";
  };
  el("labels").onclick = () => {
    show = !show;
    el("labels").setAttribute("aria-pressed", show);
    el("tags").hidden = !show || closed;
  };
  function detail(h, p) {
    el("point").textContent = h;
    el("copy").innerHTML = p;
  }
  function select(i) {
    focus = i;
    let a = scenes[view][6][i];
    detail(a[5], a[6]);
    links.forEach((l, j) => l.classList.toggle("on", i == j));
    if (view === 1 && i === 0 && cut < 61) {
      setCut(65);
    }
  }
  function setCut(v) {
    cut = +v;
    range(el("reveal"), cut);
    el("amount").textContent = cut + "%";
    links[0].style.display = cut < 53 ? "none" : "";
    if (cut < 53 && focus === 0) select(1);
  }
  const order = [0, 1, 4, 2, 3];
  icons.track =
    '<circle cx="4" cy="6" r="2"/><path d="M6 7l7 3-4 4 8 3"/><circle cx="20" cy="18" r="2"/>';
  scenes.push([
    "Neutrons",
    "track",
    "Pellet scale",
    "Neutron transport",
    "The highlighted path represents a neutron crossing the <strong>water moderator</strong> and the zirconium-alloy cladding before entering a fuel pellet.",
    "See a nucleus split",
    [],
  ]);
  scenes[1][5] = "Follow a neutron";
  duration.push(14);
  const phasesN = [
    [
      "Birth",
      "The fuel supplies neutrons",
      "Inside the left rod, one uranium nucleus splits and releases fast neutrons in different directions. Follow just one of them.",
    ],
    [
      "Water",
      "Water slows it down",
      "The neutron collides with nuclei in the water, especially hydrogen. It changes direction and gives up energy. A slower neutron is more likely to cause fission in uranium-235.",
    ],
    [
      "Entry",
      "Through a sealed wall",
      "The silver tube keeps the ceramic and water apart. Its zirconium alloy absorbs few neutrons, so this one passes straight through the wall and into the solid pellet.",
    ],
    [
      "Result",
      "The next fission",
      "A uranium-235 nucleus absorbs this neutron and splits. New neutrons fly out in different directions. At steady power each fission leads to one more on average.",
    ],
  ];
  function explainTrack() {
    let k = t < 0.25 ? 0 : t < 0.59 ? 1 : t < 0.77 ? 2 : 3;
    if (k === phase) return;
    phase = k;
    let [_, h, p] = phasesN[k];
    if (mode === 1 && k === 0) {
      h = "Where the first neutrons come from";
      p =
        "In this example, spontaneous fission in the source emits neutrons without an incident neutron. Detectors register the resulting neutron population.";
    }
    if (mode === 1 && k === 3) {
      h = "Self-sustaining chain reaction";
      p =
        "This neutron causes a fission in the fuel. Once the chain reaction sustains itself, the fuel supplies the neutrons needed to keep it going.";
    }
    if (mode === 2 && k === 3) {
      h = "This path ends here";
      p =
        "A uranium-238 nucleus absorbs this neutron without splitting. Other neutrons can escape the core or be absorbed by water or control rods.";
    }
    detail(h, p);
    document.querySelectorAll("#phase button").forEach((b, j) => b.classList.toggle("on", j === k));
  }
  function trackUI(panel) {
    panel.innerHTML =
      '<div class="options"></div><div id="phase"></div><p id="tip">One possible route, greatly slowed down. The dots are enlarged and only a few collisions are shown.</p>';
    ["Running", "First startup", "Capture"].forEach((name, j) => {
      let b = document.createElement("button");
      b.textContent = name;
      b.onclick = () => {
        mode = j;
        phase = -1;
        t = 0;
        home();
        play(true);
        document
          .querySelectorAll(".options button")
          .forEach((btn, i) => btn.setAttribute("aria-pressed", i === j));
        explainTrack();
      };
      b.setAttribute("aria-pressed", j === 0);
      $(".options").append(b);
    });
    phasesN.forEach(([name], i) => {
      let b = document.createElement("button");
      b.textContent = name;
      b.onclick = () => {
        t = [0.1, 0.45, 0.667, 0.918][i];
        play(false);
        explainTrack();
      };
      el("phase").append(b);
    });
    explainTrack();
  }
  function transport() {
    explainTrack();
    const source = mode === 1,
      caught = mode === 2;
    let nodes = [
      [-2.12, 2.28, 0.17, 0.075],
      [0.28, 1.47, 0.08, 0.25],
      [-0.34, 0.69, -0.18, 0.345],
      [0.14, 0.03, -0.26, 0.428],
      [-0.17, -0.74, 0.07, 0.536],
      [1.92, -2.12, 0.31, 0.77],
    ];
    let origin = nodes[0],
      target = nodes.at(-1);
    let pick = (a) => screen(a[0], a[1], a[2]);
    let light = (a, r, col, alpha = 1) => halo(...pick(a), r * u, col, alpha);
    let segment = (a, b, col, size, alpha = 1) => {
      c.save();
      c.globalAlpha = alpha;
      c.strokeStyle = col;
      c.lineWidth = Math.max(1, u * size);
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(...pick(a));
      c.lineTo(...pick(b));
      c.stroke();
      c.restore();
    };
    let particle = (a, col, r = 0.11) => {
      let p = pick(a);
      light(a, r * 4, col, 0.84);
      dot(...p, r * u, col);
      dot(...p, r * 0.54 * u, "#ffffff");
    };
    function burst(a, q, spread, sourceOnly) {
      if (q < 0 || q > 1) return;
      if (!sourceOnly) {
        light(a, 0.5 + q * 1.2, orange, 1 - q * 0.55);
        light(a, 0.48, white, 1 - q);
      }
      for (let i = 0; i < spread; i++) {
        let dir = (sourceOnly ? 0.68 : 1.26) + i * (sourceOnly ? 1.17 : 2.27),
          d = 2.55 * q;
        let at = (distance) => [
          a[0] + distance * cos(dir),
          a[1] + distance * sin(dir),
          a[2] + 0.54 * distance * sin(dir * 2),
        ];
        c.save();
        c.globalAlpha = clamp(1.6 - q * 1.6);
        particle(at(d), mint, 0.072);
        c.restore();
        segment(at(d * 0.37), at(d), mint, 0.024, 0.72 * (1 - q));
      }
    }
    c.save();
    let g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#2487c300");
    g.addColorStop(0.5, "#2487c333");
    g.addColorStop(1, "#2487c300");
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    for (let i = 1; i <= 55; i++) {
      let x = Math.sin(i * 197) * 4.68,
        y = 9 * ((t + i * 0.618033) % 1) - 4.5;
      dot(...screen(x, y, -0.8), 0.019 * u, "#90dfff58");
    }
    paint();
    c.drawImage(bitmap, 0, 0, W, H);
    light(origin, 0.64, source ? mint : orange, 0.65);
    burst(origin, (t - 0.022) / 0.225, source ? 5 : 2, source);
    let head = origin;
    for (let i = 1; i < nodes.length; i++) {
      let a = nodes[i - 1],
        b = nodes[i],
        v = clamp((t - a[3]) / (b[3] - a[3]));
      if (v <= 0) break;
      head = a.map((x, j) => x + (b[j] - x) * v);
      segment(a, head, "#05101d", 0.105, 0.85);
      segment(a, head, mint, 0.042, 0.94);
      if (i < 5 && v >= 1) {
        let e = clamp((t - b[3]) / 0.095);
        light(b, 0.38, aqua, 0.57);
        dot(...pick(b), u * 0.055, white);
        if (e < 1) {
          c.strokeStyle = aqua;
          c.globalAlpha = 1 - e;
          c.lineWidth = 2;
          c.beginPath();
          c.arc(...pick(b), (0.08 + e * 0.34) * u, 0, tau);
          c.stroke();
          c.globalAlpha = 1;
        }
      }
    }
    if (t < 0.77) particle(head, mint, 0.134);
    else {
      let q = (t - 0.77) / 0.23;
      light(target, 0.72, caught ? aqua : orange, 0.69);
      if (!caught) burst(target, q, 3, false);
      else {
        c.strokeStyle = aqua;
        c.lineWidth = 2;
        c.beginPath();
        c.arc(...pick(target), 0.18 * u, 0, tau);
        c.stroke();
      }
    }
    if (show) {
      function note(pt, str, color = white) {
        let [x, y] = pick(pt);
        let size = Math.max(11, Math.min(16, W / 36));
        c.font = "600 " + size + "px system-ui";
        c.textAlign = "center";
        c.textBaseline = "middle";
        let width = c.measureText(str).width + 16,
          height = size + 13;
        x = Math.max(width / 2 + 2, Math.min(W - width / 2 - 2, x));
        y = Math.max(height / 2 + 2, Math.min(H - height / 2 - 2, y));
        c.fillStyle = "#06121ef2";
        c.beginPath();
        c.roundRect(x - width / 2, y - height / 2, width, height, 6);
        c.fill();
        c.fillStyle = color;
        c.fillText(str, x, y);
      }
      note([-2.12, 3.96, 0], source ? "Source rod" : "Fuel rod A");
      note([2.12, 3.96, 0], source ? "Fuel rod" : "Fuel rod B");
      note([0, -3.98, 0], "Water", aqua);
      if (phase === 0)
        note([-2.1, 1.21, 0.5], source ? "Neutron source" : "Fission", source ? mint : orange);
      if (phase === 1) note([2.13, 0.4, 0.5], "Slowing down", mint);
      if (phase === 2) {
        let q = [0.755, -1.35, 0.17];
        segment(q, [1.54, -0.43, 0.21], white, 0.021);
        note([2.14, -0.2, 0.32], "Metal wall");
      }
      if (phase === 3)
        note([1.96, -0.81, 0.38], caught ? "Captured" : "New fission", caught ? aqua : orange);
    }
    c.restore();
  }

  function go(i) {
    cv.style.touchAction = "none";
    view = i;
    closed = false;
    home();
    t = 0;
    phase = -1;
    mode = 0;
    focus = 0;
    let s = scenes[i];
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) play(true);
    else play(false);
    document
      .querySelectorAll("nav button")
      .forEach((a, k) => a.setAttribute("aria-current", i === order[k]));
    el("scale").textContent = "3D · " + s[2];
    el("kicker").textContent = "Step " + (order.indexOf(i) + 1) + " of 5  /  " + s[0];
    $("h1").textContent = s[3];
    el("intro").innerHTML = s[4];
    el("next").innerHTML = icon(["zoom", "track", "steam", "reset", "atom"][i]) + s[5];
    el("tags").replaceChildren();
    links = s[6].map(([title], k) => {
      let b = document.createElement("button");
      b.className = "tag";
      b.textContent = title;
      b.onclick = () => {
        home();
        select(k);
      };
      el("tags").append(b);
      return b;
    });
    let panel = el("interact");
    if (i === 4) trackUI(panel);
    else if (i === 1) {
      panel.innerHTML =
        '<label for="reveal" class="row">Reveal fuel pellets <span id="amount"></span></label><input type="range" id="reveal" min="0" max="100"><div class="row" style="font-size:13px;color:#bbbbbb"><span>Sealed</span><span>Cut away</span></div><div id="tip"></div>';
      el("tip").innerHTML = legend([
        [orange, "Heat moving out"],
        [aqua, "Water rising"],
      ]);
      el("reveal").oninput = (e) => setCut(e.target.value);
      setCut(73);
    } else if (i === 2) {
      panel.innerHTML =
        legend([
          ["#f4915e", "Proton"],
          ["#b3ccdf", "Neutron"],
          [mint, "Free neutron"],
        ]) +
        '<div id="phase"></div><button id="fire">' +
        icon("reset") +
        "Replay fission</button>";
      stages.forEach(([name], k) => {
        let b = document.createElement("button");
        b.textContent = name;
        b.onclick = () => {
          t = [0.12, 0.425, 0.665, 0.9][k];
          play(false);
        };
        el("phase").append(b);
      });
      el("fire").onclick = () => {
        t = 0;
        play(true);
      };
    } else {
      panel.innerHTML = '<div class="options"></div><div id="tip"></div>';
      let options = i
        ? ["Both flows", "Reactor water", "Steam side"]
        : ["Water flow", "Fuel location", "Bare metal"];
      options.forEach((name, j) => {
        let b = document.createElement("button");
        b.textContent = name;
        b.onclick = () => {
          mode = j;
          document
            .querySelectorAll(".options button")
            .forEach((q, k) => q.setAttribute("aria-pressed", j === k));
          if (closed) shell(false);
          if (!i && j === 1) select(0);
          if (i && j) select(j === 1 ? 0 : 1);
          el("tip").innerHTML = i
            ? legend([
                ...(j == 2
                  ? []
                  : [
                      [orange, "Hot"],
                      [aqua, "Cooled"],
                    ]),
                ...(j == 1
                  ? []
                  : [
                      [mint, "Feedwater"],
                      [white, "Steam"],
                    ]),
              ])
            : [
                legend([
                  [aqua, "Cooler water"],
                  [orange, "Hotter water"],
                ]),
                "Gold marks the fuel region inside the rods.",
                "Flow colours are hidden. Select a label to explore.",
              ][j];
        };
        $(".options").append(b);
      });
      $(".options button").click();
    }
    if (i !== 2 && i !== 4) select(0);
    else if (i === 2) detail(...stages[0].slice(1));
    shell(false);
    $("aside").scrollTop = 0;
    window.scrollTo(0, 0);
  }
  order.forEach((i) => {
    let [title, k] = scenes[i];
    let b = document.createElement("button");
    b.innerHTML = icon(k) + title;
    b.onclick = () => go(i);
    $("nav").append(b);
  });
  el("next").onclick = () => go(order[(order.indexOf(view) + 1) % 5]);
  function resize() {
    if (typeof prev !== "undefined") prev = "";
    W = el("field").clientWidth;
    H = el("field").clientHeight;
    let d = Math.min(2, devicePixelRatio);
    cv.width = W * d;
    cv.height = H * d;
    c.setTransform(d, 0, 0, d, 0, 0);
    X = W / 2;
    Y = H / 2;
  }
  new ResizeObserver(resize).observe(el("field"));
  resize();
  function dot(x, y, r, col) {
    c.beginPath();
    c.arc(x, y, r, 0, 2 * pi);
    c.fillStyle = col;
    c.fill();
  }
  function halo(x, y, r, col, a = 1) {
    let g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, col + "00");
    c.save();
    c.globalAlpha *= a;
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  }
  function drawLabels() {
    if (!show) return;
    links.forEach((b, i) => {
      if (b.style.display == "none") return;
      let [, x, y, d, yp] = scenes[view][6][i];
      let [a, h] = screen(x, y, view === 1 && i === 0 ? 1.14 : 0),
        ty = H * yp,
        left = d < 0 ? W * 0.035 : W * 0.965 - b.offsetWidth;
      b.style.left = left + "px";
      b.style.top = ty + "px";
      let end = d < 0 ? left + b.offsetWidth : left;
      let col = i == focus ? "#ffffff" : "#bbbbbb";
      c.beginPath();
      c.moveTo(a, h);
      c.lineTo(end * 0.48 + a * 0.52, ty);
      c.lineTo(end, ty);
      c.strokeStyle = col;
      c.lineWidth = 1;
      c.stroke();
      dot(a, h, 5, "#0a151f");
      dot(a, h, 3, col);
      if (i == focus) {
        c.beginPath();
        c.arc(a, h, 8 + 4 * Math.sin(t * 6 * pi) ** 2, 0, 2 * pi);
        c.stroke();
      }
    });
  }
  const [coreFlows, tubes, feed] = [
    [
      [
        [-3.65, 1.33],
        [-3.598, 1.33],
        [-3.546, 1.33],
        [-3.494, 1.33],
        [-3.442, 1.33],
        [-3.39, 1.33],
        [-3.338, 1.33],
        [-3.286, 1.33],
        [-3.234, 1.33],
        [-3.182, 1.33],
        [-3.13, 1.33],
        [-3.078, 1.33],
        [-3.026, 1.33],
        [-2.974, 1.33],
        [-2.922, 1.33],
        [-2.87, 1.33],
        [-2.818, 1.33],
        [-2.766, 1.33],
        [-2.714, 1.33],
        [-2.662, 1.33],
        [-2.61, 1.33],
        [-2.558, 1.33],
        [-2.512, 1.349],
        [-2.463, 1.37],
        [-2.413, 1.386],
        [-2.363, 1.396],
        [-2.311, 1.398],
        [-2.26, 1.389],
        [-2.213, 1.369],
        [-2.171, 1.336],
        [-2.139, 1.297],
        [-2.113, 1.252],
        [-2.092, 1.203],
        [-2.077, 1.153],
        [-2.065, 1.104],
        [-2.056, 1.052],
        [-2.05, 1],
        [-2.045, 0.95],
        [-2.042, 0.896],
        [-2.04, 0.845],
        [-2.04, 0.793],
        [-2.04, 0.741],
        [-2.04, 0.689],
        [-2.04, 0.637],
        [-2.04, 0.585],
        [-2.04, 0.533],
        [-2.04, 0.481],
        [-2.04, 0.429],
        [-2.04, 0.377],
        [-2.04, 0.325],
        [-2.04, 0.273],
        [-2.04, 0.221],
        [-2.04, 0.169],
        [-2.04, 0.117],
        [-2.04, 0.065],
        [-2.04, 0.013],
        [-2.04, -0.039],
        [-2.04, -0.091],
        [-2.04, -0.143],
        [-2.04, -0.195],
        [-2.04, -0.247],
        [-2.04, -0.299],
        [-2.04, -0.351],
        [-2.04, -0.403],
        [-2.04, -0.455],
        [-2.04, -0.507],
        [-2.04, -0.559],
        [-2.04, -0.611],
        [-2.04, -0.663],
        [-2.04, -0.715],
        [-2.04, -0.767],
        [-2.04, -0.819],
        [-2.04, -0.87],
        [-2.04, -0.922],
        [-2.04, -0.974],
        [-2.04, -1.026],
        [-2.04, -1.078],
        [-2.04, -1.13],
        [-2.04, -1.182],
        [-2.04, -1.234],
        [-2.04, -1.286],
        [-2.04, -1.338],
        [-2.04, -1.39],
        [-2.04, -1.442],
        [-2.04, -1.494],
        [-2.04, -1.546],
        [-2.04, -1.598],
        [-2.04, -1.65],
        [-2.04, -1.702],
        [-2.04, -1.754],
        [-2.04, -1.806],
        [-2.04, -1.858],
        [-2.04, -1.91],
        [-2.04, -1.962],
        [-2.04, -2.014],
        [-2.04, -2.066],
        [-2.04, -2.118],
        [-2.04, -2.17],
        [-2.04, -2.222],
        [-2.04, -2.274],
        [-2.04, -2.326],
        [-2.04, -2.378],
        [-2.04, -2.43],
        [-2.04, -2.482],
        [-2.04, -2.534],
        [-2.04, -2.586],
        [-2.04, -2.638],
        [-2.04, -2.69],
        [-2.04, -2.742],
        [-2.04, -2.794],
        [-2.04, -2.846],
        [-2.04, -2.898],
        [-2.04, -2.95],
        [-2.04, -3.002],
        [-2.04, -3.054],
        [-2.04, -3.106],
        [-2.04, -3.158],
        [-2.04, -3.21],
        [-2.04, -3.262],
        [-2.04, -3.314],
        [-2.04, -3.366],
        [-2.04, -3.417],
        [-2.04, -3.469],
        [-2.04, -3.521],
        [-2.04, -3.573],
        [-2.04, -3.625],
        [-2.04, -3.677],
        [-2.04, -3.729],
        [-2.04, -3.781],
        [-2.04, -3.833],
        [-2.04, -3.885],
        [-2.04, -3.937],
        [-2.04, -3.989],
        [-2.04, -4.041],
        [-2.04, -4.093],
        [-2.04, -4.145],
        [-2.04, -4.197],
        [-2.04, -4.249],
        [-2.035, -4.299],
        [-2.029, -4.354],
        [-2.023, -4.405],
        [-2.017, -4.454],
        [-2.009, -4.508],
        [-2.001, -4.557],
        [-1.992, -4.611],
        [-1.982, -4.66],
        [-1.972, -4.711],
        [-1.96, -4.762],
        [-1.947, -4.814],
        [-1.934, -4.865],
        [-1.92, -4.913],
        [-1.905, -4.961],
        [-1.888, -5.011],
        [-1.87, -5.062],
        [-1.851, -5.109],
        [-1.831, -5.155],
        [-1.808, -5.204],
        [-1.784, -5.251],
        [-1.759, -5.295],
        [-1.732, -5.339],
        [-1.701, -5.384],
        [-1.671, -5.425],
        [-1.639, -5.464],
        [-1.603, -5.504],
        [-1.567, -5.539],
        [-1.529, -5.573],
        [-1.488, -5.605],
        [-1.445, -5.635],
        [-1.4, -5.661],
        [-1.354, -5.685],
        [-1.306, -5.706],
        [-1.258, -5.723],
        [-1.208, -5.738],
        [-1.157, -5.75],
        [-1.106, -5.759],
        [-1.052, -5.765],
        [-1.001, -5.769],
        [-0.95, -5.77],
        [-1.001, -5.757],
        [-1.042, -5.726],
        [-1.074, -5.684],
        [-1.098, -5.637],
        [-1.117, -5.59],
        [-1.134, -5.542],
        [-1.147, -5.492],
        [-1.16, -5.44],
        [-1.17, -5.39],
        [-1.179, -5.34],
        [-1.187, -5.288],
        [-1.194, -5.236],
        [-1.201, -5.184],
        [-1.206, -5.134],
        [-1.211, -5.08],
        [-1.216, -5.028],
        [-1.22, -4.977],
        [-1.223, -4.925],
        [-1.226, -4.873],
        [-1.229, -4.823],
        [-1.231, -4.77],
        [-1.233, -4.718],
        [-1.235, -4.666],
        [-1.236, -4.613],
        [-1.237, -4.562],
        [-1.238, -4.51],
        [-1.239, -4.457],
        [-1.24, -4.406],
        [-1.24, -4.353],
        [-1.24, -4.3],
        [-1.24, -4.25],
        [-1.24, -4.198],
        [-1.24, -4.146],
        [-1.24, -4.094],
        [-1.24, -4.042],
        [-1.24, -3.99],
        [-1.24, -3.938],
        [-1.24, -3.886],
        [-1.24, -3.834],
        [-1.24, -3.782],
        [-1.24, -3.73],
        [-1.24, -3.678],
        [-1.24, -3.626],
        [-1.24, -3.574],
        [-1.24, -3.522],
        [-1.24, -3.47],
        [-1.24, -3.418],
        [-1.24, -3.366],
        [-1.24, -3.314],
        [-1.24, -3.262],
        [-1.24, -3.21],
        [-1.24, -3.158],
        [-1.24, -3.106],
        [-1.24, -3.054],
        [-1.24, -3.002],
        [-1.24, -2.951],
        [-1.24, -2.899],
        [-1.24, -2.847],
        [-1.24, -2.795],
        [-1.24, -2.743],
        [-1.24, -2.691],
        [-1.24, -2.639],
        [-1.24, -2.587],
        [-1.24, -2.535],
        [-1.24, -2.483],
        [-1.24, -2.431],
        [-1.24, -2.379],
        [-1.24, -2.327],
        [-1.24, -2.275],
        [-1.24, -2.223],
        [-1.24, -2.171],
        [-1.24, -2.119],
        [-1.24, -2.067],
        [-1.24, -2.015],
        [-1.24, -1.963],
        [-1.24, -1.911],
        [-1.24, -1.859],
        [-1.24, -1.807],
        [-1.24, -1.755],
        [-1.24, -1.703],
        [-1.24, -1.651],
        [-1.24, -1.599],
        [-1.24, -1.547],
        [-1.24, -1.495],
        [-1.24, -1.443],
        [-1.24, -1.391],
        [-1.24, -1.339],
        [-1.24, -1.287],
        [-1.24, -1.235],
        [-1.24, -1.183],
        [-1.24, -1.131],
        [-1.24, -1.079],
        [-1.24, -1.027],
        [-1.24, -0.975],
        [-1.24, -0.923],
        [-1.24, -0.871],
        [-1.24, -0.819],
        [-1.24, -0.767],
        [-1.24, -0.715],
        [-1.24, -0.663],
        [-1.24, -0.611],
        [-1.24, -0.559],
        [-1.24, -0.507],
        [-1.24, -0.455],
        [-1.24, -0.404],
        [-1.24, -0.352],
        [-1.24, -0.3],
        [-1.24, -0.248],
        [-1.24, -0.196],
        [-1.24, -0.144],
        [-1.24, -0.092],
        [-1.24, -0.04],
        [-1.24, 0.012],
        [-1.24, 0.064],
        [-1.24, 0.116],
        [-1.24, 0.168],
        [-1.24, 0.22],
        [-1.24, 0.272],
        [-1.24, 0.324],
        [-1.24, 0.376],
        [-1.24, 0.428],
        [-1.24, 0.48],
        [-1.24, 0.532],
        [-1.239, 0.583],
        [-1.231, 0.633],
        [-1.216, 0.686],
        [-1.194, 0.734],
        [-1.168, 0.777],
        [-1.137, 0.817],
        [-1.102, 0.854],
        [-1.063, 0.888],
        [-1.022, 0.92],
        [-0.978, 0.949],
        [-0.933, 0.975],
        [-0.887, 1],
        [-0.841, 1.022],
        [-0.791, 1.044],
        [-0.741, 1.064],
        [-0.696, 1.08],
        [-0.646, 1.097],
        [-0.598, 1.112],
        [-0.543, 1.128],
        [-0.496, 1.141],
        [-0.443, 1.154],
        [-0.394, 1.166],
        [-0.346, 1.176],
        [-0.295, 1.187],
        [-0.241, 1.198],
        [-0.191, 1.207],
        [-0.138, 1.216],
        [-0.091, 1.224],
        [-0.034, 1.232],
        [0.017, 1.24],
        [0.068, 1.246],
        [0.117, 1.253],
        [0.172, 1.259],
        [0.22, 1.265],
        [0.274, 1.27],
        [0.326, 1.276],
        [0.379, 1.281],
        [0.431, 1.285],
        [0.482, 1.289],
        [0.533, 1.293],
        [0.584, 1.297],
        [0.634, 1.3],
        [0.69, 1.304],
        [0.739, 1.307],
        [0.794, 1.31],
        [0.843, 1.312],
        [0.897, 1.315],
        [0.946, 1.317],
        [0.999, 1.319],
        [1.053, 1.321],
        [1.106, 1.322],
        [1.154, 1.324],
        [1.207, 1.325],
        [1.259, 1.326],
        [1.308, 1.327],
        [1.364, 1.328],
        [1.418, 1.329],
        [1.467, 1.329],
        [1.518, 1.33],
        [1.571, 1.33],
        [1.621, 1.33],
        [1.675, 1.33],
        [1.727, 1.33],
        [1.779, 1.33],
        [1.831, 1.33],
        [1.883, 1.33],
        [1.935, 1.33],
        [1.987, 1.33],
        [2.039, 1.33],
        [2.091, 1.33],
        [2.143, 1.33],
        [2.195, 1.33],
        [2.247, 1.33],
        [2.299, 1.33],
        [2.351, 1.33],
        [2.402, 1.33],
        [2.454, 1.33],
        [2.506, 1.33],
        [2.558, 1.33],
        [2.61, 1.33],
        [2.662, 1.33],
        [2.714, 1.33],
        [2.766, 1.33],
        [2.818, 1.33],
        [2.87, 1.33],
        [2.922, 1.33],
        [2.974, 1.33],
        [3.026, 1.33],
        [3.078, 1.33],
        [3.13, 1.33],
        [3.182, 1.33],
        [3.234, 1.33],
        [3.286, 1.33],
        [3.338, 1.33],
        [3.39, 1.33],
        [3.442, 1.33],
        [3.494, 1.33],
        [3.546, 1.33],
        [3.598, 1.33],
        [3.65, 1.33],
      ],
      [
        [-3.65, 1.455],
        [-3.6, 1.455],
        [-3.55, 1.455],
        [-3.499, 1.455],
        [-3.449, 1.455],
        [-3.399, 1.455],
        [-3.349, 1.455],
        [-3.299, 1.455],
        [-3.248, 1.455],
        [-3.198, 1.455],
        [-3.148, 1.455],
        [-3.098, 1.455],
        [-3.048, 1.455],
        [-2.998, 1.455],
        [-2.947, 1.455],
        [-2.897, 1.455],
        [-2.847, 1.455],
        [-2.797, 1.455],
        [-2.747, 1.455],
        [-2.696, 1.455],
        [-2.646, 1.455],
        [-2.596, 1.455],
        [-2.546, 1.456],
        [-2.497, 1.467],
        [-2.447, 1.474],
        [-2.397, 1.477],
        [-2.348, 1.475],
        [-2.297, 1.466],
        [-2.25, 1.451],
        [-2.207, 1.428],
        [-2.167, 1.397],
        [-2.131, 1.36],
        [-2.102, 1.32],
        [-2.077, 1.276],
        [-2.057, 1.23],
        [-2.041, 1.183],
        [-2.028, 1.134],
        [-2.018, 1.086],
        [-2.01, 1.035],
        [-2.004, 0.986],
        [-1.999, 0.935],
        [-1.997, 0.885],
        [-1.995, 0.835],
        [-1.995, 0.785],
        [-1.995, 0.735],
        [-1.995, 0.685],
        [-1.995, 0.635],
        [-1.995, 0.584],
        [-1.995, 0.534],
        [-1.995, 0.484],
        [-1.995, 0.434],
        [-1.995, 0.384],
        [-1.995, 0.333],
        [-1.995, 0.283],
        [-1.995, 0.233],
        [-1.995, 0.183],
        [-1.995, 0.133],
        [-1.995, 0.083],
        [-1.995, 0.032],
        [-1.995, -0.018],
        [-1.995, -0.068],
        [-1.995, -0.118],
        [-1.995, -0.168],
        [-1.995, -0.219],
        [-1.995, -0.269],
        [-1.995, -0.319],
        [-1.995, -0.369],
        [-1.995, -0.419],
        [-1.995, -0.47],
        [-1.995, -0.52],
        [-1.995, -0.57],
        [-1.995, -0.62],
        [-1.995, -0.67],
        [-1.995, -0.721],
        [-1.995, -0.771],
        [-1.995, -0.821],
        [-1.995, -0.871],
        [-1.995, -0.921],
        [-1.995, -0.972],
        [-1.995, -1.022],
        [-1.995, -1.072],
        [-1.995, -1.122],
        [-1.995, -1.172],
        [-1.995, -1.222],
        [-1.995, -1.273],
        [-1.995, -1.323],
        [-1.995, -1.373],
        [-1.995, -1.423],
        [-1.995, -1.473],
        [-1.995, -1.524],
        [-1.995, -1.574],
        [-1.995, -1.624],
        [-1.995, -1.674],
        [-1.995, -1.724],
        [-1.995, -1.775],
        [-1.995, -1.825],
        [-1.995, -1.875],
        [-1.995, -1.925],
        [-1.995, -1.975],
        [-1.995, -2.026],
        [-1.995, -2.076],
        [-1.995, -2.126],
        [-1.995, -2.176],
        [-1.995, -2.226],
        [-1.995, -2.276],
        [-1.995, -2.327],
        [-1.995, -2.377],
        [-1.995, -2.427],
        [-1.995, -2.477],
        [-1.995, -2.527],
        [-1.995, -2.578],
        [-1.995, -2.628],
        [-1.995, -2.678],
        [-1.995, -2.728],
        [-1.995, -2.778],
        [-1.995, -2.829],
        [-1.995, -2.879],
        [-1.995, -2.929],
        [-1.995, -2.979],
        [-1.995, -3.029],
        [-1.995, -3.08],
        [-1.995, -3.13],
        [-1.995, -3.18],
        [-1.995, -3.23],
        [-1.995, -3.28],
        [-1.995, -3.331],
        [-1.995, -3.381],
        [-1.995, -3.431],
        [-1.995, -3.481],
        [-1.995, -3.531],
        [-1.995, -3.581],
        [-1.995, -3.632],
        [-1.995, -3.682],
        [-1.995, -3.732],
        [-1.995, -3.782],
        [-1.995, -3.832],
        [-1.995, -3.883],
        [-1.995, -3.933],
        [-1.995, -3.983],
        [-1.995, -4.033],
        [-1.995, -4.083],
        [-1.995, -4.134],
        [-1.995, -4.184],
        [-1.995, -4.234],
        [-1.993, -4.283],
        [-1.988, -4.333],
        [-1.983, -4.384],
        [-1.977, -4.435],
        [-1.971, -4.484],
        [-1.964, -4.532],
        [-1.956, -4.583],
        [-1.947, -4.631],
        [-1.936, -4.683],
        [-1.925, -4.731],
        [-1.914, -4.778],
        [-1.9, -4.827],
        [-1.885, -4.876],
        [-1.869, -4.923],
        [-1.853, -4.969],
        [-1.832, -5.018],
        [-1.812, -5.063],
        [-1.791, -5.107],
        [-1.767, -5.151],
        [-1.74, -5.196],
        [-1.713, -5.237],
        [-1.683, -5.278],
        [-1.652, -5.316],
        [-1.619, -5.352],
        [-1.583, -5.388],
        [-1.544, -5.421],
        [-1.504, -5.452],
        [-1.463, -5.48],
        [-1.42, -5.505],
        [-1.375, -5.528],
        [-1.328, -5.548],
        [-1.281, -5.565],
        [-1.234, -5.58],
        [-1.184, -5.592],
        [-1.135, -5.601],
        [-1.086, -5.608],
        [-1.036, -5.612],
        [-0.986, -5.615],
        [-0.937, -5.614],
        [-0.887, -5.602],
        [-0.846, -5.575],
        [-0.81, -5.539],
        [-0.783, -5.498],
        [-0.759, -5.454],
        [-0.74, -5.407],
        [-0.723, -5.36],
        [-0.709, -5.311],
        [-0.697, -5.263],
        [-0.686, -5.214],
        [-0.677, -5.163],
        [-0.668, -5.114],
        [-0.661, -5.065],
        [-0.655, -5.015],
        [-0.649, -4.966],
        [-0.644, -4.916],
        [-0.64, -4.865],
        [-0.636, -4.815],
        [-0.633, -4.765],
        [-0.63, -4.717],
        [-0.627, -4.666],
        [-0.625, -4.616],
        [-0.624, -4.564],
        [-0.622, -4.515],
        [-0.621, -4.465],
        [-0.621, -4.415],
        [-0.62, -4.364],
        [-0.62, -4.315],
        [-0.62, -4.264],
        [-0.62, -4.213],
        [-0.62, -4.163],
        [-0.62, -4.113],
        [-0.62, -4.063],
        [-0.62, -4.013],
        [-0.62, -3.963],
        [-0.62, -3.912],
        [-0.62, -3.862],
        [-0.62, -3.812],
        [-0.62, -3.762],
        [-0.62, -3.712],
        [-0.62, -3.661],
        [-0.62, -3.611],
        [-0.62, -3.561],
        [-0.62, -3.511],
        [-0.62, -3.461],
        [-0.62, -3.41],
        [-0.62, -3.36],
        [-0.62, -3.31],
        [-0.62, -3.26],
        [-0.62, -3.21],
        [-0.62, -3.159],
        [-0.62, -3.109],
        [-0.62, -3.059],
        [-0.62, -3.009],
        [-0.62, -2.959],
        [-0.62, -2.908],
        [-0.62, -2.858],
        [-0.62, -2.808],
        [-0.62, -2.758],
        [-0.62, -2.708],
        [-0.62, -2.658],
        [-0.62, -2.607],
        [-0.62, -2.557],
        [-0.62, -2.507],
        [-0.62, -2.457],
        [-0.62, -2.407],
        [-0.62, -2.356],
        [-0.62, -2.306],
        [-0.62, -2.256],
        [-0.62, -2.206],
        [-0.62, -2.156],
        [-0.62, -2.105],
        [-0.62, -2.055],
        [-0.62, -2.005],
        [-0.62, -1.955],
        [-0.62, -1.905],
        [-0.62, -1.854],
        [-0.62, -1.804],
        [-0.62, -1.754],
        [-0.62, -1.704],
        [-0.62, -1.654],
        [-0.62, -1.604],
        [-0.62, -1.553],
        [-0.62, -1.503],
        [-0.62, -1.453],
        [-0.62, -1.403],
        [-0.62, -1.353],
        [-0.62, -1.302],
        [-0.62, -1.252],
        [-0.62, -1.202],
        [-0.62, -1.152],
        [-0.62, -1.102],
        [-0.62, -1.051],
        [-0.62, -1.001],
        [-0.62, -0.951],
        [-0.62, -0.901],
        [-0.62, -0.851],
        [-0.62, -0.8],
        [-0.62, -0.75],
        [-0.62, -0.7],
        [-0.62, -0.65],
        [-0.62, -0.6],
        [-0.62, -0.55],
        [-0.62, -0.499],
        [-0.62, -0.449],
        [-0.62, -0.399],
        [-0.62, -0.349],
        [-0.62, -0.299],
        [-0.62, -0.248],
        [-0.62, -0.198],
        [-0.62, -0.148],
        [-0.62, -0.098],
        [-0.62, -0.048],
        [-0.62, 0.003],
        [-0.62, 0.053],
        [-0.62, 0.103],
        [-0.62, 0.153],
        [-0.62, 0.203],
        [-0.62, 0.254],
        [-0.62, 0.304],
        [-0.62, 0.354],
        [-0.62, 0.404],
        [-0.62, 0.454],
        [-0.62, 0.505],
        [-0.62, 0.554],
        [-0.618, 0.605],
        [-0.612, 0.654],
        [-0.603, 0.702],
        [-0.587, 0.754],
        [-0.569, 0.801],
        [-0.547, 0.846],
        [-0.523, 0.886],
        [-0.493, 0.928],
        [-0.459, 0.968],
        [-0.427, 1.001],
        [-0.387, 1.037],
        [-0.351, 1.066],
        [-0.31, 1.095],
        [-0.267, 1.123],
        [-0.223, 1.149],
        [-0.178, 1.173],
        [-0.131, 1.195],
        [-0.088, 1.214],
        [-0.041, 1.233],
        [0.006, 1.251],
        [0.054, 1.268],
        [0.102, 1.283],
        [0.149, 1.297],
        [0.196, 1.31],
        [0.246, 1.323],
        [0.296, 1.335],
        [0.342, 1.345],
        [0.395, 1.356],
        [0.44, 1.364],
        [0.492, 1.374],
        [0.544, 1.382],
        [0.592, 1.389],
        [0.64, 1.396],
        [0.691, 1.403],
        [0.741, 1.409],
        [0.792, 1.415],
        [0.842, 1.42],
        [0.892, 1.424],
        [0.941, 1.429],
        [0.991, 1.432],
        [1.04, 1.436],
        [1.089, 1.439],
        [1.141, 1.442],
        [1.193, 1.445],
        [1.241, 1.447],
        [1.29, 1.449],
        [1.344, 1.451],
        [1.392, 1.452],
        [1.441, 1.453],
        [1.493, 1.454],
        [1.544, 1.454],
        [1.594, 1.455],
        [1.642, 1.455],
        [1.693, 1.455],
        [1.743, 1.455],
        [1.793, 1.455],
        [1.843, 1.455],
        [1.893, 1.455],
        [1.943, 1.455],
        [1.994, 1.455],
        [2.044, 1.455],
        [2.094, 1.455],
        [2.144, 1.455],
        [2.194, 1.455],
        [2.245, 1.455],
        [2.295, 1.455],
        [2.345, 1.455],
        [2.395, 1.455],
        [2.445, 1.455],
        [2.496, 1.455],
        [2.546, 1.455],
        [2.596, 1.455],
        [2.646, 1.455],
        [2.696, 1.455],
        [2.747, 1.455],
        [2.797, 1.455],
        [2.847, 1.455],
        [2.897, 1.455],
        [2.947, 1.455],
        [2.998, 1.455],
        [3.048, 1.455],
        [3.098, 1.455],
        [3.148, 1.455],
        [3.198, 1.455],
        [3.248, 1.455],
        [3.299, 1.455],
        [3.349, 1.455],
        [3.399, 1.455],
        [3.449, 1.455],
        [3.499, 1.455],
        [3.55, 1.455],
        [3.6, 1.455],
        [3.65, 1.455],
      ],
      [
        [-3.65, 1.58],
        [-3.6, 1.58],
        [-3.551, 1.58],
        [-3.501, 1.58],
        [-3.452, 1.58],
        [-3.402, 1.58],
        [-3.353, 1.58],
        [-3.303, 1.58],
        [-3.254, 1.58],
        [-3.204, 1.58],
        [-3.154, 1.58],
        [-3.105, 1.58],
        [-3.055, 1.58],
        [-3.006, 1.58],
        [-2.956, 1.58],
        [-2.907, 1.58],
        [-2.857, 1.58],
        [-2.808, 1.58],
        [-2.758, 1.58],
        [-2.708, 1.58],
        [-2.659, 1.58],
        [-2.609, 1.58],
        [-2.56, 1.58],
        [-2.51, 1.58],
        [-2.461, 1.578],
        [-2.411, 1.573],
        [-2.363, 1.563],
        [-2.316, 1.55],
        [-2.268, 1.53],
        [-2.226, 1.508],
        [-2.185, 1.48],
        [-2.147, 1.448],
        [-2.113, 1.411],
        [-2.084, 1.373],
        [-2.057, 1.329],
        [-2.035, 1.286],
        [-2.016, 1.24],
        [-2, 1.192],
        [-1.987, 1.146],
        [-1.976, 1.097],
        [-1.967, 1.047],
        [-1.961, 0.998],
        [-1.956, 0.949],
        [-1.953, 0.901],
        [-1.951, 0.85],
        [-1.95, 0.801],
        [-1.95, 0.751],
        [-1.95, 0.702],
        [-1.95, 0.652],
        [-1.95, 0.603],
        [-1.95, 0.553],
        [-1.95, 0.504],
        [-1.95, 0.454],
        [-1.95, 0.405],
        [-1.95, 0.355],
        [-1.95, 0.305],
        [-1.95, 0.256],
        [-1.95, 0.206],
        [-1.95, 0.157],
        [-1.95, 0.107],
        [-1.95, 0.058],
        [-1.95, 0.008],
        [-1.95, -0.042],
        [-1.95, -0.091],
        [-1.95, -0.141],
        [-1.95, -0.19],
        [-1.95, -0.24],
        [-1.95, -0.289],
        [-1.95, -0.339],
        [-1.95, -0.388],
        [-1.95, -0.438],
        [-1.95, -0.488],
        [-1.95, -0.537],
        [-1.95, -0.587],
        [-1.95, -0.636],
        [-1.95, -0.686],
        [-1.95, -0.735],
        [-1.95, -0.785],
        [-1.95, -0.834],
        [-1.95, -0.884],
        [-1.95, -0.934],
        [-1.95, -0.983],
        [-1.95, -1.033],
        [-1.95, -1.082],
        [-1.95, -1.132],
        [-1.95, -1.181],
        [-1.95, -1.231],
        [-1.95, -1.28],
        [-1.95, -1.33],
        [-1.95, -1.38],
        [-1.95, -1.429],
        [-1.95, -1.479],
        [-1.95, -1.528],
        [-1.95, -1.578],
        [-1.95, -1.627],
        [-1.95, -1.677],
        [-1.95, -1.726],
        [-1.95, -1.776],
        [-1.95, -1.826],
        [-1.95, -1.875],
        [-1.95, -1.925],
        [-1.95, -1.974],
        [-1.95, -2.024],
        [-1.95, -2.073],
        [-1.95, -2.123],
        [-1.95, -2.172],
        [-1.95, -2.222],
        [-1.95, -2.272],
        [-1.95, -2.321],
        [-1.95, -2.371],
        [-1.95, -2.42],
        [-1.95, -2.47],
        [-1.95, -2.519],
        [-1.95, -2.569],
        [-1.95, -2.618],
        [-1.95, -2.668],
        [-1.95, -2.718],
        [-1.95, -2.767],
        [-1.95, -2.817],
        [-1.95, -2.866],
        [-1.95, -2.916],
        [-1.95, -2.965],
        [-1.95, -3.015],
        [-1.95, -3.065],
        [-1.95, -3.114],
        [-1.95, -3.164],
        [-1.95, -3.213],
        [-1.95, -3.263],
        [-1.95, -3.312],
        [-1.95, -3.362],
        [-1.95, -3.411],
        [-1.95, -3.461],
        [-1.95, -3.511],
        [-1.95, -3.56],
        [-1.95, -3.61],
        [-1.95, -3.659],
        [-1.95, -3.709],
        [-1.95, -3.758],
        [-1.95, -3.808],
        [-1.95, -3.857],
        [-1.95, -3.907],
        [-1.95, -3.957],
        [-1.95, -4.006],
        [-1.95, -4.056],
        [-1.95, -4.105],
        [-1.95, -4.155],
        [-1.95, -4.204],
        [-1.95, -4.253],
        [-1.947, -4.303],
        [-1.944, -4.354],
        [-1.94, -4.401],
        [-1.934, -4.451],
        [-1.928, -4.502],
        [-1.921, -4.55],
        [-1.912, -4.598],
        [-1.903, -4.646],
        [-1.891, -4.697],
        [-1.879, -4.744],
        [-1.865, -4.791],
        [-1.85, -4.837],
        [-1.832, -4.886],
        [-1.813, -4.931],
        [-1.792, -4.975],
        [-1.768, -5.02],
        [-1.745, -5.06],
        [-1.717, -5.103],
        [-1.687, -5.143],
        [-1.654, -5.182],
        [-1.62, -5.218],
        [-1.584, -5.251],
        [-1.545, -5.283],
        [-1.505, -5.311],
        [-1.464, -5.337],
        [-1.42, -5.361],
        [-1.374, -5.382],
        [-1.329, -5.4],
        [-1.282, -5.415],
        [-1.235, -5.428],
        [-1.187, -5.439],
        [-1.138, -5.447],
        [-1.088, -5.453],
        [-1.039, -5.457],
        [-0.989, -5.459],
        [-0.94, -5.46],
        [-0.891, -5.459],
        [-0.841, -5.456],
        [-0.792, -5.451],
        [-0.742, -5.444],
        [-0.694, -5.435],
        [-0.645, -5.424],
        [-0.598, -5.41],
        [-0.551, -5.394],
        [-0.506, -5.375],
        [-0.462, -5.354],
        [-0.417, -5.328],
        [-0.378, -5.302],
        [-0.338, -5.272],
        [-0.302, -5.239],
        [-0.267, -5.204],
        [-0.234, -5.166],
        [-0.204, -5.126],
        [-0.176, -5.084],
        [-0.152, -5.042],
        [-0.129, -4.998],
        [-0.108, -4.951],
        [-0.09, -4.905],
        [-0.075, -4.859],
        [-0.061, -4.812],
        [-0.048, -4.764],
        [-0.037, -4.714],
        [-0.028, -4.666],
        [-0.021, -4.617],
        [-0.014, -4.569],
        [-0.009, -4.52],
        [-0.005, -4.469],
        [-0.003, -4.419],
        [-0.001, -4.371],
        [0, -4.321],
        [0, -4.271],
        [0, -4.222],
        [0, -4.172],
        [0, -4.123],
        [0, -4.073],
        [0, -4.024],
        [0, -3.974],
        [0, -3.924],
        [0, -3.875],
        [0, -3.825],
        [0, -3.776],
        [0, -3.726],
        [0, -3.677],
        [0, -3.627],
        [0, -3.578],
        [0, -3.528],
        [0, -3.478],
        [0, -3.429],
        [0, -3.379],
        [0, -3.33],
        [0, -3.28],
        [0, -3.231],
        [0, -3.181],
        [0, -3.132],
        [0, -3.082],
        [0, -3.032],
        [0, -2.983],
        [0, -2.933],
        [0, -2.884],
        [0, -2.834],
        [0, -2.785],
        [0, -2.735],
        [0, -2.685],
        [0, -2.636],
        [0, -2.586],
        [0, -2.537],
        [0, -2.487],
        [0, -2.438],
        [0, -2.388],
        [0, -2.339],
        [0, -2.289],
        [0, -2.239],
        [0, -2.19],
        [0, -2.14],
        [0, -2.091],
        [0, -2.041],
        [0, -1.992],
        [0, -1.942],
        [0, -1.893],
        [0, -1.843],
        [0, -1.793],
        [0, -1.744],
        [0, -1.694],
        [0, -1.645],
        [0, -1.595],
        [0, -1.546],
        [0, -1.496],
        [0, -1.447],
        [0, -1.397],
        [0, -1.347],
        [0, -1.298],
        [0, -1.248],
        [0, -1.199],
        [0, -1.149],
        [0, -1.1],
        [0, -1.05],
        [0, -1.001],
        [0, -0.951],
        [0, -0.901],
        [0, -0.852],
        [0, -0.802],
        [0, -0.753],
        [0, -0.703],
        [0, -0.654],
        [0, -0.604],
        [0, -0.555],
        [0, -0.505],
        [0, -0.455],
        [0, -0.406],
        [0, -0.356],
        [0, -0.307],
        [0, -0.257],
        [0, -0.208],
        [0, -0.158],
        [0, -0.109],
        [0, -0.059],
        [0, -0.009],
        [0, 0.04],
        [0, 0.09],
        [0, 0.139],
        [0, 0.189],
        [0, 0.238],
        [0, 0.288],
        [0, 0.338],
        [0, 0.387],
        [0, 0.437],
        [0, 0.486],
        [0, 0.536],
        [0, 0.585],
        [0.003, 0.634],
        [0.007, 0.683],
        [0.015, 0.735],
        [0.024, 0.783],
        [0.036, 0.831],
        [0.05, 0.878],
        [0.067, 0.925],
        [0.087, 0.969],
        [0.11, 1.013],
        [0.135, 1.055],
        [0.163, 1.096],
        [0.194, 1.135],
        [0.227, 1.173],
        [0.263, 1.208],
        [0.299, 1.24],
        [0.336, 1.27],
        [0.378, 1.3],
        [0.419, 1.326],
        [0.465, 1.353],
        [0.507, 1.376],
        [0.551, 1.396],
        [0.595, 1.416],
        [0.643, 1.435],
        [0.691, 1.452],
        [0.737, 1.467],
        [0.783, 1.48],
        [0.832, 1.493],
        [0.882, 1.505],
        [0.928, 1.516],
        [0.978, 1.525],
        [1.027, 1.534],
        [1.074, 1.542],
        [1.124, 1.549],
        [1.173, 1.555],
        [1.223, 1.56],
        [1.273, 1.565],
        [1.319, 1.568],
        [1.371, 1.572],
        [1.419, 1.575],
        [1.47, 1.577],
        [1.518, 1.578],
        [1.569, 1.579],
        [1.62, 1.58],
        [1.668, 1.58],
        [1.717, 1.58],
        [1.767, 1.58],
        [1.816, 1.58],
        [1.866, 1.58],
        [1.915, 1.58],
        [1.965, 1.58],
        [2.015, 1.58],
        [2.064, 1.58],
        [2.114, 1.58],
        [2.163, 1.58],
        [2.213, 1.58],
        [2.262, 1.58],
        [2.312, 1.58],
        [2.362, 1.58],
        [2.411, 1.58],
        [2.461, 1.58],
        [2.51, 1.58],
        [2.56, 1.58],
        [2.609, 1.58],
        [2.659, 1.58],
        [2.708, 1.58],
        [2.758, 1.58],
        [2.808, 1.58],
        [2.857, 1.58],
        [2.907, 1.58],
        [2.956, 1.58],
        [3.006, 1.58],
        [3.055, 1.58],
        [3.105, 1.58],
        [3.154, 1.58],
        [3.204, 1.58],
        [3.254, 1.58],
        [3.303, 1.58],
        [3.353, 1.58],
        [3.402, 1.58],
        [3.452, 1.58],
        [3.501, 1.58],
        [3.551, 1.58],
        [3.6, 1.58],
        [3.65, 1.58],
      ],
      [
        [-3.65, 1.705],
        [-3.601, 1.705],
        [-3.551, 1.705],
        [-3.502, 1.705],
        [-3.453, 1.705],
        [-3.403, 1.705],
        [-3.354, 1.705],
        [-3.304, 1.705],
        [-3.255, 1.705],
        [-3.206, 1.705],
        [-3.156, 1.705],
        [-3.107, 1.705],
        [-3.058, 1.705],
        [-3.008, 1.705],
        [-2.959, 1.705],
        [-2.91, 1.705],
        [-2.86, 1.705],
        [-2.811, 1.705],
        [-2.761, 1.705],
        [-2.712, 1.705],
        [-2.663, 1.705],
        [-2.613, 1.705],
        [-2.564, 1.705],
        [-2.515, 1.699],
        [-2.467, 1.688],
        [-2.419, 1.675],
        [-2.373, 1.659],
        [-2.327, 1.64],
        [-2.284, 1.618],
        [-2.241, 1.593],
        [-2.2, 1.564],
        [-2.162, 1.533],
        [-2.126, 1.499],
        [-2.094, 1.462],
        [-2.063, 1.422],
        [-2.036, 1.38],
        [-2.013, 1.339],
        [-1.992, 1.293],
        [-1.974, 1.249],
        [-1.958, 1.201],
        [-1.944, 1.153],
        [-1.933, 1.105],
        [-1.924, 1.057],
        [-1.917, 1.008],
        [-1.912, 0.958],
        [-1.908, 0.91],
        [-1.906, 0.861],
        [-1.905, 0.81],
        [-1.905, 0.761],
        [-1.905, 0.712],
        [-1.905, 0.663],
        [-1.905, 0.613],
        [-1.905, 0.564],
        [-1.905, 0.515],
        [-1.905, 0.465],
        [-1.905, 0.416],
        [-1.905, 0.367],
        [-1.905, 0.317],
        [-1.905, 0.268],
        [-1.905, 0.218],
        [-1.905, 0.169],
        [-1.905, 0.12],
        [-1.905, 0.07],
        [-1.905, 0.021],
        [-1.905, -0.028],
        [-1.905, -0.078],
        [-1.905, -0.127],
        [-1.905, -0.176],
        [-1.905, -0.226],
        [-1.905, -0.275],
        [-1.905, -0.325],
        [-1.905, -0.374],
        [-1.905, -0.423],
        [-1.905, -0.473],
        [-1.905, -0.522],
        [-1.905, -0.571],
        [-1.905, -0.621],
        [-1.905, -0.67],
        [-1.905, -0.719],
        [-1.905, -0.769],
        [-1.905, -0.818],
        [-1.905, -0.868],
        [-1.905, -0.917],
        [-1.905, -0.966],
        [-1.905, -1.016],
        [-1.905, -1.065],
        [-1.905, -1.114],
        [-1.905, -1.164],
        [-1.905, -1.213],
        [-1.905, -1.262],
        [-1.905, -1.312],
        [-1.905, -1.361],
        [-1.905, -1.411],
        [-1.905, -1.46],
        [-1.905, -1.509],
        [-1.905, -1.559],
        [-1.905, -1.608],
        [-1.905, -1.657],
        [-1.905, -1.707],
        [-1.905, -1.756],
        [-1.905, -1.805],
        [-1.905, -1.855],
        [-1.905, -1.904],
        [-1.905, -1.954],
        [-1.905, -2.003],
        [-1.905, -2.052],
        [-1.905, -2.102],
        [-1.905, -2.151],
        [-1.905, -2.2],
        [-1.905, -2.25],
        [-1.905, -2.299],
        [-1.905, -2.348],
        [-1.905, -2.398],
        [-1.905, -2.447],
        [-1.905, -2.497],
        [-1.905, -2.546],
        [-1.905, -2.595],
        [-1.905, -2.645],
        [-1.905, -2.694],
        [-1.905, -2.743],
        [-1.905, -2.793],
        [-1.905, -2.842],
        [-1.905, -2.891],
        [-1.905, -2.941],
        [-1.905, -2.99],
        [-1.905, -3.04],
        [-1.905, -3.089],
        [-1.905, -3.138],
        [-1.905, -3.188],
        [-1.905, -3.237],
        [-1.905, -3.286],
        [-1.905, -3.336],
        [-1.905, -3.385],
        [-1.905, -3.434],
        [-1.905, -3.484],
        [-1.905, -3.533],
        [-1.905, -3.583],
        [-1.905, -3.632],
        [-1.905, -3.681],
        [-1.905, -3.731],
        [-1.905, -3.78],
        [-1.905, -3.829],
        [-1.905, -3.879],
        [-1.905, -3.928],
        [-1.905, -3.977],
        [-1.905, -4.027],
        [-1.905, -4.076],
        [-1.905, -4.126],
        [-1.905, -4.175],
        [-1.905, -4.224],
        [-1.905, -4.274],
        [-1.903, -4.324],
        [-1.901, -4.373],
        [-1.897, -4.42],
        [-1.892, -4.47],
        [-1.886, -4.521],
        [-1.878, -4.567],
        [-1.868, -4.617],
        [-1.857, -4.663],
        [-1.843, -4.712],
        [-1.827, -4.76],
        [-1.81, -4.805],
        [-1.79, -4.851],
        [-1.768, -4.893],
        [-1.743, -4.936],
        [-1.715, -4.978],
        [-1.685, -5.017],
        [-1.652, -5.054],
        [-1.618, -5.087],
        [-1.578, -5.121],
        [-1.539, -5.15],
        [-1.498, -5.176],
        [-1.456, -5.2],
        [-1.411, -5.221],
        [-1.366, -5.239],
        [-1.319, -5.255],
        [-1.271, -5.268],
        [-1.222, -5.28],
        [-1.173, -5.288],
        [-1.124, -5.295],
        [-1.074, -5.3],
        [-1.025, -5.303],
        [-0.976, -5.305],
        [-0.929, -5.305],
        [-0.878, -5.304],
        [-0.828, -5.303],
        [-0.779, -5.302],
        [-0.732, -5.3],
        [-0.681, -5.297],
        [-0.631, -5.293],
        [-0.582, -5.289],
        [-0.535, -5.285],
        [-0.483, -5.279],
        [-0.436, -5.272],
        [-0.386, -5.265],
        [-0.337, -5.257],
        [-0.29, -5.248],
        [-0.241, -5.237],
        [-0.191, -5.226],
        [-0.145, -5.213],
        [-0.099, -5.2],
        [-0.051, -5.184],
        [-0.003, -5.167],
        [0.042, -5.15],
        [0.086, -5.13],
        [0.13, -5.109],
        [0.176, -5.085],
        [0.218, -5.06],
        [0.258, -5.034],
        [0.299, -5.003],
        [0.336, -4.973],
        [0.371, -4.941],
        [0.406, -4.905],
        [0.439, -4.867],
        [0.469, -4.827],
        [0.496, -4.786],
        [0.52, -4.743],
        [0.541, -4.699],
        [0.56, -4.654],
        [0.576, -4.608],
        [0.59, -4.56],
        [0.6, -4.512],
        [0.609, -4.46],
        [0.615, -4.412],
        [0.618, -4.363],
        [0.62, -4.314],
        [0.62, -4.265],
        [0.62, -4.215],
        [0.62, -4.166],
        [0.62, -4.117],
        [0.62, -4.067],
        [0.62, -4.018],
        [0.62, -3.969],
        [0.62, -3.919],
        [0.62, -3.87],
        [0.62, -3.82],
        [0.62, -3.771],
        [0.62, -3.722],
        [0.62, -3.672],
        [0.62, -3.623],
        [0.62, -3.574],
        [0.62, -3.524],
        [0.62, -3.475],
        [0.62, -3.426],
        [0.62, -3.376],
        [0.62, -3.327],
        [0.62, -3.277],
        [0.62, -3.228],
        [0.62, -3.179],
        [0.62, -3.129],
        [0.62, -3.08],
        [0.62, -3.031],
        [0.62, -2.981],
        [0.62, -2.932],
        [0.62, -2.883],
        [0.62, -2.833],
        [0.62, -2.784],
        [0.62, -2.734],
        [0.62, -2.685],
        [0.62, -2.636],
        [0.62, -2.586],
        [0.62, -2.537],
        [0.62, -2.488],
        [0.62, -2.438],
        [0.62, -2.389],
        [0.62, -2.34],
        [0.62, -2.29],
        [0.62, -2.241],
        [0.62, -2.191],
        [0.62, -2.142],
        [0.62, -2.093],
        [0.62, -2.043],
        [0.62, -1.994],
        [0.62, -1.945],
        [0.62, -1.895],
        [0.62, -1.846],
        [0.62, -1.797],
        [0.62, -1.747],
        [0.62, -1.698],
        [0.62, -1.648],
        [0.62, -1.599],
        [0.62, -1.55],
        [0.62, -1.5],
        [0.62, -1.451],
        [0.62, -1.402],
        [0.62, -1.352],
        [0.62, -1.303],
        [0.62, -1.254],
        [0.62, -1.204],
        [0.62, -1.155],
        [0.62, -1.105],
        [0.62, -1.056],
        [0.62, -1.007],
        [0.62, -0.957],
        [0.62, -0.908],
        [0.62, -0.859],
        [0.62, -0.809],
        [0.62, -0.76],
        [0.62, -0.711],
        [0.62, -0.661],
        [0.62, -0.612],
        [0.62, -0.562],
        [0.62, -0.513],
        [0.62, -0.464],
        [0.62, -0.414],
        [0.62, -0.365],
        [0.62, -0.316],
        [0.62, -0.266],
        [0.62, -0.217],
        [0.62, -0.168],
        [0.62, -0.118],
        [0.62, -0.069],
        [0.62, -0.019],
        [0.62, 0.03],
        [0.62, 0.079],
        [0.62, 0.129],
        [0.62, 0.178],
        [0.62, 0.227],
        [0.62, 0.277],
        [0.62, 0.326],
        [0.62, 0.375],
        [0.62, 0.425],
        [0.62, 0.474],
        [0.62, 0.524],
        [0.62, 0.573],
        [0.621, 0.623],
        [0.623, 0.672],
        [0.626, 0.722],
        [0.63, 0.769],
        [0.636, 0.82],
        [0.643, 0.868],
        [0.651, 0.916],
        [0.661, 0.966],
        [0.672, 1.011],
        [0.686, 1.061],
        [0.702, 1.109],
        [0.718, 1.153],
        [0.738, 1.199],
        [0.76, 1.245],
        [0.783, 1.286],
        [0.81, 1.328],
        [0.838, 1.369],
        [0.87, 1.407],
        [0.903, 1.444],
        [0.937, 1.476],
        [0.975, 1.508],
        [1.017, 1.539],
        [1.058, 1.565],
        [1.1, 1.589],
        [1.144, 1.61],
        [1.19, 1.629],
        [1.236, 1.646],
        [1.284, 1.66],
        [1.332, 1.672],
        [1.381, 1.682],
        [1.43, 1.69],
        [1.479, 1.696],
        [1.529, 1.701],
        [1.578, 1.704],
        [1.627, 1.705],
        [1.675, 1.705],
        [1.725, 1.705],
        [1.774, 1.705],
        [1.824, 1.705],
        [1.873, 1.705],
        [1.922, 1.705],
        [1.972, 1.705],
        [2.021, 1.705],
        [2.07, 1.705],
        [2.12, 1.705],
        [2.169, 1.705],
        [2.218, 1.705],
        [2.268, 1.705],
        [2.317, 1.705],
        [2.367, 1.705],
        [2.416, 1.705],
        [2.465, 1.705],
        [2.515, 1.705],
        [2.564, 1.705],
        [2.613, 1.705],
        [2.663, 1.705],
        [2.712, 1.705],
        [2.761, 1.705],
        [2.811, 1.705],
        [2.86, 1.705],
        [2.91, 1.705],
        [2.959, 1.705],
        [3.008, 1.705],
        [3.058, 1.705],
        [3.107, 1.705],
        [3.156, 1.705],
        [3.206, 1.705],
        [3.255, 1.705],
        [3.304, 1.705],
        [3.354, 1.705],
        [3.403, 1.705],
        [3.453, 1.705],
        [3.502, 1.705],
        [3.551, 1.705],
        [3.601, 1.705],
        [3.65, 1.705],
      ],
      [
        [-3.65, 1.83],
        [-3.6, 1.83],
        [-3.551, 1.83],
        [-3.501, 1.83],
        [-3.452, 1.83],
        [-3.402, 1.83],
        [-3.353, 1.83],
        [-3.303, 1.83],
        [-3.253, 1.83],
        [-3.204, 1.83],
        [-3.154, 1.83],
        [-3.105, 1.83],
        [-3.055, 1.83],
        [-3.005, 1.83],
        [-2.956, 1.83],
        [-2.906, 1.83],
        [-2.857, 1.83],
        [-2.807, 1.83],
        [-2.758, 1.83],
        [-2.708, 1.83],
        [-2.658, 1.83],
        [-2.609, 1.83],
        [-2.559, 1.83],
        [-2.512, 1.817],
        [-2.466, 1.799],
        [-2.42, 1.779],
        [-2.376, 1.757],
        [-2.332, 1.733],
        [-2.29, 1.708],
        [-2.249, 1.68],
        [-2.209, 1.65],
        [-2.172, 1.618],
        [-2.136, 1.584],
        [-2.102, 1.548],
        [-2.071, 1.51],
        [-2.041, 1.47],
        [-2.013, 1.427],
        [-1.988, 1.384],
        [-1.966, 1.34],
        [-1.947, 1.296],
        [-1.929, 1.25],
        [-1.914, 1.202],
        [-1.9, 1.153],
        [-1.889, 1.104],
        [-1.88, 1.057],
        [-1.873, 1.007],
        [-1.867, 0.959],
        [-1.863, 0.909],
        [-1.861, 0.859],
        [-1.86, 0.81],
        [-1.86, 0.76],
        [-1.86, 0.711],
        [-1.86, 0.661],
        [-1.86, 0.612],
        [-1.86, 0.562],
        [-1.86, 0.513],
        [-1.86, 0.463],
        [-1.86, 0.413],
        [-1.86, 0.364],
        [-1.86, 0.314],
        [-1.86, 0.265],
        [-1.86, 0.215],
        [-1.86, 0.165],
        [-1.86, 0.116],
        [-1.86, 0.066],
        [-1.86, 0.017],
        [-1.86, -0.033],
        [-1.86, -0.082],
        [-1.86, -0.132],
        [-1.86, -0.182],
        [-1.86, -0.231],
        [-1.86, -0.281],
        [-1.86, -0.33],
        [-1.86, -0.38],
        [-1.86, -0.43],
        [-1.86, -0.479],
        [-1.86, -0.529],
        [-1.86, -0.578],
        [-1.86, -0.628],
        [-1.86, -0.677],
        [-1.86, -0.727],
        [-1.86, -0.777],
        [-1.86, -0.826],
        [-1.86, -0.876],
        [-1.86, -0.925],
        [-1.86, -0.975],
        [-1.86, -1.025],
        [-1.86, -1.074],
        [-1.86, -1.124],
        [-1.86, -1.173],
        [-1.86, -1.223],
        [-1.86, -1.272],
        [-1.86, -1.322],
        [-1.86, -1.372],
        [-1.86, -1.421],
        [-1.86, -1.471],
        [-1.86, -1.52],
        [-1.86, -1.57],
        [-1.86, -1.62],
        [-1.86, -1.669],
        [-1.86, -1.719],
        [-1.86, -1.768],
        [-1.86, -1.818],
        [-1.86, -1.867],
        [-1.86, -1.917],
        [-1.86, -1.967],
        [-1.86, -2.016],
        [-1.86, -2.066],
        [-1.86, -2.115],
        [-1.86, -2.165],
        [-1.86, -2.215],
        [-1.86, -2.264],
        [-1.86, -2.314],
        [-1.86, -2.363],
        [-1.86, -2.413],
        [-1.86, -2.462],
        [-1.86, -2.512],
        [-1.86, -2.562],
        [-1.86, -2.611],
        [-1.86, -2.661],
        [-1.86, -2.71],
        [-1.86, -2.76],
        [-1.86, -2.81],
        [-1.86, -2.859],
        [-1.86, -2.909],
        [-1.86, -2.958],
        [-1.86, -3.008],
        [-1.86, -3.057],
        [-1.86, -3.107],
        [-1.86, -3.157],
        [-1.86, -3.206],
        [-1.86, -3.256],
        [-1.86, -3.305],
        [-1.86, -3.355],
        [-1.86, -3.404],
        [-1.86, -3.454],
        [-1.86, -3.504],
        [-1.86, -3.553],
        [-1.86, -3.603],
        [-1.86, -3.652],
        [-1.86, -3.702],
        [-1.86, -3.752],
        [-1.86, -3.801],
        [-1.86, -3.851],
        [-1.86, -3.9],
        [-1.86, -3.95],
        [-1.86, -3.999],
        [-1.86, -4.049],
        [-1.86, -4.099],
        [-1.86, -4.148],
        [-1.86, -4.198],
        [-1.86, -4.247],
        [-1.861, -4.298],
        [-1.861, -4.347],
        [-1.86, -4.397],
        [-1.856, -4.445],
        [-1.851, -4.494],
        [-1.843, -4.544],
        [-1.832, -4.593],
        [-1.819, -4.641],
        [-1.804, -4.686],
        [-1.785, -4.733],
        [-1.762, -4.779],
        [-1.737, -4.821],
        [-1.709, -4.861],
        [-1.678, -4.898],
        [-1.642, -4.935],
        [-1.606, -4.967],
        [-1.566, -4.996],
        [-1.524, -5.023],
        [-1.479, -5.047],
        [-1.435, -5.067],
        [-1.388, -5.085],
        [-1.342, -5.1],
        [-1.293, -5.113],
        [-1.246, -5.124],
        [-1.196, -5.133],
        [-1.148, -5.139],
        [-1.098, -5.144],
        [-1.047, -5.147],
        [-1, -5.149],
        [-0.95, -5.15],
        [-0.902, -5.15],
        [-0.853, -5.15],
        [-0.803, -5.149],
        [-0.751, -5.148],
        [-0.699, -5.147],
        [-0.651, -5.146],
        [-0.603, -5.144],
        [-0.554, -5.142],
        [-0.503, -5.14],
        [-0.452, -5.138],
        [-0.403, -5.135],
        [-0.355, -5.132],
        [-0.306, -5.128],
        [-0.257, -5.125],
        [-0.208, -5.12],
        [-0.158, -5.116],
        [-0.109, -5.111],
        [-0.058, -5.105],
        [-0.008, -5.099],
        [0.039, -5.093],
        [0.086, -5.086],
        [0.138, -5.078],
        [0.186, -5.07],
        [0.234, -5.062],
        [0.283, -5.052],
        [0.333, -5.042],
        [0.379, -5.032],
        [0.432, -5.019],
        [0.479, -5.007],
        [0.526, -4.994],
        [0.574, -4.979],
        [0.621, -4.963],
        [0.669, -4.947],
        [0.712, -4.93],
        [0.759, -4.91],
        [0.802, -4.89],
        [0.848, -4.867],
        [0.893, -4.842],
        [0.931, -4.819],
        [0.973, -4.79],
        [1.013, -4.759],
        [1.051, -4.726],
        [1.086, -4.691],
        [1.12, -4.652],
        [1.147, -4.615],
        [1.173, -4.572],
        [1.195, -4.527],
        [1.212, -4.481],
        [1.225, -4.434],
        [1.235, -4.383],
        [1.239, -4.334],
        [1.24, -4.285],
        [1.24, -4.235],
        [1.24, -4.186],
        [1.24, -4.136],
        [1.24, -4.087],
        [1.24, -4.037],
        [1.24, -3.987],
        [1.24, -3.938],
        [1.24, -3.888],
        [1.24, -3.839],
        [1.24, -3.789],
        [1.24, -3.74],
        [1.24, -3.69],
        [1.24, -3.64],
        [1.24, -3.591],
        [1.24, -3.541],
        [1.24, -3.492],
        [1.24, -3.442],
        [1.24, -3.392],
        [1.24, -3.343],
        [1.24, -3.293],
        [1.24, -3.244],
        [1.24, -3.194],
        [1.24, -3.145],
        [1.24, -3.095],
        [1.24, -3.045],
        [1.24, -2.996],
        [1.24, -2.946],
        [1.24, -2.897],
        [1.24, -2.847],
        [1.24, -2.797],
        [1.24, -2.748],
        [1.24, -2.698],
        [1.24, -2.649],
        [1.24, -2.599],
        [1.24, -2.55],
        [1.24, -2.5],
        [1.24, -2.45],
        [1.24, -2.401],
        [1.24, -2.351],
        [1.24, -2.302],
        [1.24, -2.252],
        [1.24, -2.202],
        [1.24, -2.153],
        [1.24, -2.103],
        [1.24, -2.054],
        [1.24, -2.004],
        [1.24, -1.955],
        [1.24, -1.905],
        [1.24, -1.855],
        [1.24, -1.806],
        [1.24, -1.756],
        [1.24, -1.707],
        [1.24, -1.657],
        [1.24, -1.607],
        [1.24, -1.558],
        [1.24, -1.508],
        [1.24, -1.459],
        [1.24, -1.409],
        [1.24, -1.36],
        [1.24, -1.31],
        [1.24, -1.26],
        [1.24, -1.211],
        [1.24, -1.161],
        [1.24, -1.112],
        [1.24, -1.062],
        [1.24, -1.012],
        [1.24, -0.963],
        [1.24, -0.913],
        [1.24, -0.864],
        [1.24, -0.814],
        [1.24, -0.765],
        [1.24, -0.715],
        [1.24, -0.665],
        [1.24, -0.616],
        [1.24, -0.566],
        [1.24, -0.517],
        [1.24, -0.467],
        [1.24, -0.417],
        [1.24, -0.368],
        [1.24, -0.318],
        [1.24, -0.269],
        [1.24, -0.219],
        [1.24, -0.17],
        [1.24, -0.12],
        [1.24, -0.07],
        [1.24, -0.021],
        [1.24, 0.029],
        [1.24, 0.078],
        [1.24, 0.128],
        [1.24, 0.178],
        [1.24, 0.227],
        [1.24, 0.277],
        [1.24, 0.326],
        [1.24, 0.376],
        [1.24, 0.425],
        [1.24, 0.475],
        [1.24, 0.525],
        [1.24, 0.574],
        [1.24, 0.623],
        [1.241, 0.673],
        [1.242, 0.723],
        [1.243, 0.773],
        [1.245, 0.822],
        [1.247, 0.871],
        [1.25, 0.921],
        [1.253, 0.971],
        [1.257, 1.019],
        [1.261, 1.068],
        [1.266, 1.118],
        [1.272, 1.168],
        [1.279, 1.218],
        [1.286, 1.265],
        [1.295, 1.316],
        [1.304, 1.362],
        [1.316, 1.413],
        [1.328, 1.461],
        [1.342, 1.507],
        [1.358, 1.554],
        [1.376, 1.599],
        [1.397, 1.644],
        [1.422, 1.688],
        [1.451, 1.728],
        [1.486, 1.765],
        [1.523, 1.794],
        [1.569, 1.816],
        [1.618, 1.828],
        [1.667, 1.83],
        [1.716, 1.83],
        [1.766, 1.83],
        [1.815, 1.83],
        [1.865, 1.83],
        [1.915, 1.83],
        [1.964, 1.83],
        [2.014, 1.83],
        [2.063, 1.83],
        [2.113, 1.83],
        [2.163, 1.83],
        [2.212, 1.83],
        [2.262, 1.83],
        [2.311, 1.83],
        [2.361, 1.83],
        [2.41, 1.83],
        [2.46, 1.83],
        [2.51, 1.83],
        [2.559, 1.83],
        [2.609, 1.83],
        [2.658, 1.83],
        [2.708, 1.83],
        [2.758, 1.83],
        [2.807, 1.83],
        [2.857, 1.83],
        [2.906, 1.83],
        [2.956, 1.83],
        [3.005, 1.83],
        [3.055, 1.83],
        [3.105, 1.83],
        [3.154, 1.83],
        [3.204, 1.83],
        [3.253, 1.83],
        [3.303, 1.83],
        [3.353, 1.83],
        [3.402, 1.83],
        [3.452, 1.83],
        [3.501, 1.83],
        [3.551, 1.83],
        [3.6, 1.83],
        [3.65, 1.83],
      ],
    ],
    [
      [
        [-2.85, -4.97],
        [-2.807, -4.97],
        [-2.764, -4.97],
        [-2.72, -4.97],
        [-2.677, -4.97],
        [-2.634, -4.97],
        [-2.591, -4.97],
        [-2.548, -4.97],
        [-2.504, -4.97],
        [-2.461, -4.97],
        [-2.418, -4.97],
        [-2.375, -4.97],
        [-2.331, -4.97],
        [-2.288, -4.97],
        [-2.245, -4.97],
        [-2.202, -4.97],
        [-2.159, -4.97],
        [-2.115, -4.97],
        [-2.072, -4.97],
        [-2.029, -4.97],
        [-1.986, -4.97],
        [-1.943, -4.97],
        [-1.899, -4.97],
        [-1.856, -4.97],
        [-1.813, -4.97],
        [-1.77, -4.97],
        [-1.727, -4.97],
        [-1.683, -4.97],
        [-1.64, -4.97],
        [-1.597, -4.97],
        [-1.554, -4.97],
        [-1.51, -4.97],
        [-1.467, -4.97],
        [-1.424, -4.97],
        [-1.381, -4.97],
        [-1.338, -4.97],
        [-1.294, -4.969],
        [-1.252, -4.967],
        [-1.208, -4.965],
        [-1.164, -4.961],
        [-1.122, -4.956],
        [-1.079, -4.951],
        [-1.037, -4.944],
        [-0.995, -4.937],
        [-0.951, -4.927],
        [-0.91, -4.917],
        [-0.869, -4.905],
        [-0.828, -4.891],
        [-0.788, -4.876],
        [-0.747, -4.858],
        [-0.709, -4.84],
        [-0.671, -4.819],
        [-0.634, -4.795],
        [-0.598, -4.77],
        [-0.564, -4.742],
        [-0.533, -4.713],
        [-0.503, -4.682],
        [-0.476, -4.649],
        [-0.451, -4.614],
        [-0.429, -4.579],
        [-0.407, -4.539],
        [-0.389, -4.5],
        [-0.373, -4.46],
        [-0.36, -4.42],
        [-0.349, -4.378],
        [-0.339, -4.336],
        [-0.332, -4.293],
        [-0.327, -4.25],
        [-0.323, -4.207],
        [-0.321, -4.164],
        [-0.32, -4.121],
        [-0.32, -4.078],
        [-0.32, -4.034],
        [-0.32, -3.991],
        [-0.32, -3.948],
        [-0.32, -3.905],
        [-0.32, -3.861],
        [-0.32, -3.818],
        [-0.32, -3.775],
        [-0.32, -3.732],
        [-0.32, -3.689],
        [-0.32, -3.645],
        [-0.32, -3.602],
        [-0.32, -3.559],
        [-0.32, -3.516],
        [-0.32, -3.473],
        [-0.32, -3.429],
        [-0.32, -3.386],
        [-0.32, -3.343],
        [-0.32, -3.3],
        [-0.32, -3.257],
        [-0.32, -3.213],
        [-0.32, -3.17],
        [-0.32, -3.127],
        [-0.32, -3.084],
        [-0.32, -3.04],
        [-0.32, -2.997],
        [-0.32, -2.954],
        [-0.32, -2.911],
        [-0.32, -2.868],
        [-0.32, -2.824],
        [-0.32, -2.781],
        [-0.32, -2.738],
        [-0.32, -2.695],
        [-0.32, -2.652],
        [-0.32, -2.608],
        [-0.32, -2.565],
        [-0.32, -2.522],
        [-0.32, -2.479],
        [-0.32, -2.436],
        [-0.32, -2.392],
        [-0.32, -2.349],
        [-0.32, -2.306],
        [-0.32, -2.263],
        [-0.32, -2.219],
        [-0.32, -2.176],
        [-0.32, -2.133],
        [-0.32, -2.09],
        [-0.32, -2.047],
        [-0.32, -2.003],
        [-0.32, -1.96],
        [-0.32, -1.917],
        [-0.32, -1.874],
        [-0.32, -1.831],
        [-0.32, -1.787],
        [-0.32, -1.744],
        [-0.32, -1.701],
        [-0.32, -1.658],
        [-0.32, -1.615],
        [-0.32, -1.571],
        [-0.32, -1.528],
        [-0.32, -1.485],
        [-0.32, -1.442],
        [-0.32, -1.398],
        [-0.32, -1.355],
        [-0.32, -1.312],
        [-0.32, -1.269],
        [-0.32, -1.226],
        [-0.32, -1.182],
        [-0.32, -1.139],
        [-0.32, -1.096],
        [-0.32, -1.053],
        [-0.32, -1.01],
        [-0.32, -0.966],
        [-0.32, -0.923],
        [-0.32, -0.88],
        [-0.32, -0.837],
        [-0.32, -0.794],
        [-0.32, -0.75],
        [-0.32, -0.707],
        [-0.32, -0.664],
        [-0.32, -0.621],
        [-0.32, -0.577],
        [-0.32, -0.534],
        [-0.32, -0.491],
        [-0.32, -0.448],
        [-0.32, -0.405],
        [-0.32, -0.361],
        [-0.32, -0.318],
        [-0.32, -0.275],
        [-0.32, -0.232],
        [-0.32, -0.189],
        [-0.32, -0.145],
        [-0.32, -0.102],
        [-0.32, -0.059],
        [-0.32, -0.016],
        [-0.32, 0.027],
        [-0.32, 0.071],
        [-0.32, 0.114],
        [-0.32, 0.157],
        [-0.32, 0.2],
        [-0.32, 0.244],
        [-0.32, 0.287],
        [-0.32, 0.33],
        [-0.32, 0.373],
        [-0.32, 0.416],
        [-0.32, 0.46],
        [-0.32, 0.503],
        [-0.32, 0.546],
        [-0.32, 0.589],
        [-0.32, 0.632],
        [-0.32, 0.676],
        [-0.32, 0.719],
        [-0.32, 0.762],
        [-0.32, 0.805],
        [-0.32, 0.848],
        [-0.32, 0.892],
        [-0.32, 0.935],
        [-0.32, 0.978],
        [-0.319, 1.021],
        [-0.314, 1.064],
        [-0.302, 1.106],
        [-0.285, 1.145],
        [-0.263, 1.182],
        [-0.236, 1.216],
        [-0.205, 1.246],
        [-0.17, 1.271],
        [-0.132, 1.292],
        [-0.091, 1.307],
        [-0.049, 1.316],
        [-0.006, 1.32],
        [0.037, 1.318],
        [0.08, 1.31],
        [0.121, 1.296],
        [0.159, 1.278],
        [0.195, 1.254],
        [0.228, 1.225],
        [0.256, 1.192],
        [0.279, 1.156],
        [0.298, 1.117],
        [0.311, 1.076],
        [0.318, 1.033],
        [0.32, 0.99],
        [0.32, 0.947],
        [0.32, 0.904],
        [0.32, 0.861],
        [0.32, 0.817],
        [0.32, 0.774],
        [0.32, 0.731],
        [0.32, 0.688],
        [0.32, 0.645],
        [0.32, 0.601],
        [0.32, 0.558],
        [0.32, 0.515],
        [0.32, 0.472],
        [0.32, 0.428],
        [0.32, 0.385],
        [0.32, 0.342],
        [0.32, 0.299],
        [0.32, 0.256],
        [0.32, 0.212],
        [0.32, 0.169],
        [0.32, 0.126],
        [0.32, 0.083],
        [0.32, 0.04],
        [0.32, -0.004],
        [0.32, -0.047],
        [0.32, -0.09],
        [0.32, -0.133],
        [0.32, -0.176],
        [0.32, -0.22],
        [0.32, -0.263],
        [0.32, -0.306],
        [0.32, -0.349],
        [0.32, -0.393],
        [0.32, -0.436],
        [0.32, -0.479],
        [0.32, -0.522],
        [0.32, -0.565],
        [0.32, -0.609],
        [0.32, -0.652],
        [0.32, -0.695],
        [0.32, -0.738],
        [0.32, -0.781],
        [0.32, -0.825],
        [0.32, -0.868],
        [0.32, -0.911],
        [0.32, -0.954],
        [0.32, -0.997],
        [0.32, -1.041],
        [0.32, -1.084],
        [0.32, -1.127],
        [0.32, -1.17],
        [0.32, -1.214],
        [0.32, -1.257],
        [0.32, -1.3],
        [0.32, -1.343],
        [0.32, -1.386],
        [0.32, -1.43],
        [0.32, -1.473],
        [0.32, -1.516],
        [0.32, -1.559],
        [0.32, -1.602],
        [0.32, -1.646],
        [0.32, -1.689],
        [0.32, -1.732],
        [0.32, -1.775],
        [0.32, -1.818],
        [0.32, -1.862],
        [0.32, -1.905],
        [0.32, -1.948],
        [0.32, -1.991],
        [0.32, -2.035],
        [0.32, -2.078],
        [0.32, -2.121],
        [0.32, -2.164],
        [0.32, -2.207],
        [0.32, -2.251],
        [0.32, -2.294],
        [0.32, -2.337],
        [0.32, -2.38],
        [0.32, -2.423],
        [0.32, -2.467],
        [0.32, -2.51],
        [0.32, -2.553],
        [0.32, -2.596],
        [0.32, -2.639],
        [0.32, -2.683],
        [0.32, -2.726],
        [0.32, -2.769],
        [0.32, -2.812],
        [0.32, -2.856],
        [0.32, -2.899],
        [0.32, -2.942],
        [0.32, -2.985],
        [0.32, -3.028],
        [0.32, -3.072],
        [0.32, -3.115],
        [0.32, -3.158],
        [0.32, -3.201],
        [0.32, -3.244],
        [0.32, -3.288],
        [0.32, -3.331],
        [0.32, -3.374],
        [0.32, -3.417],
        [0.32, -3.46],
        [0.32, -3.504],
        [0.32, -3.547],
        [0.32, -3.59],
        [0.32, -3.633],
        [0.32, -3.677],
        [0.32, -3.72],
        [0.32, -3.763],
        [0.32, -3.806],
        [0.32, -3.849],
        [0.32, -3.893],
        [0.32, -3.936],
        [0.32, -3.979],
        [0.32, -4.022],
        [0.32, -4.065],
        [0.32, -4.109],
        [0.32, -4.152],
        [0.322, -4.195],
        [0.326, -4.238],
        [0.331, -4.281],
        [0.338, -4.323],
        [0.348, -4.365],
        [0.359, -4.407],
        [0.372, -4.447],
        [0.39, -4.49],
        [0.407, -4.527],
        [0.428, -4.564],
        [0.452, -4.602],
        [0.478, -4.636],
        [0.506, -4.669],
        [0.536, -4.701],
        [0.568, -4.73],
        [0.601, -4.757],
        [0.636, -4.781],
        [0.673, -4.805],
        [0.71, -4.826],
        [0.748, -4.844],
        [0.79, -4.863],
        [0.829, -4.878],
        [0.87, -4.892],
        [0.91, -4.905],
        [0.953, -4.916],
        [0.996, -4.926],
        [1.037, -4.935],
        [1.079, -4.942],
        [1.121, -4.949],
        [1.166, -4.955],
        [1.208, -4.959],
        [1.253, -4.963],
        [1.295, -4.966],
        [1.337, -4.968],
        [1.381, -4.969],
        [1.424, -4.97],
        [1.467, -4.97],
        [1.51, -4.97],
        [1.554, -4.97],
        [1.597, -4.97],
        [1.64, -4.97],
        [1.683, -4.97],
        [1.727, -4.97],
        [1.77, -4.97],
        [1.813, -4.97],
        [1.856, -4.97],
        [1.899, -4.97],
        [1.943, -4.97],
        [1.986, -4.97],
        [2.029, -4.97],
        [2.072, -4.97],
        [2.115, -4.97],
        [2.159, -4.97],
        [2.202, -4.97],
        [2.245, -4.97],
        [2.288, -4.97],
        [2.331, -4.97],
        [2.375, -4.97],
        [2.418, -4.97],
        [2.461, -4.97],
        [2.504, -4.97],
        [2.548, -4.97],
        [2.591, -4.97],
        [2.634, -4.97],
        [2.677, -4.97],
        [2.72, -4.97],
        [2.764, -4.97],
        [2.807, -4.97],
        [2.85, -4.97],
      ],
      [
        [-2.85, -4.97],
        [-2.805, -4.97],
        [-2.761, -4.97],
        [-2.716, -4.97],
        [-2.671, -4.97],
        [-2.626, -4.97],
        [-2.582, -4.97],
        [-2.537, -4.97],
        [-2.492, -4.97],
        [-2.448, -4.97],
        [-2.403, -4.97],
        [-2.358, -4.97],
        [-2.313, -4.97],
        [-2.269, -4.97],
        [-2.224, -4.97],
        [-2.179, -4.97],
        [-2.135, -4.97],
        [-2.09, -4.97],
        [-2.045, -4.97],
        [-2, -4.97],
        [-1.956, -4.97],
        [-1.911, -4.97],
        [-1.866, -4.97],
        [-1.821, -4.97],
        [-1.777, -4.97],
        [-1.732, -4.97],
        [-1.687, -4.97],
        [-1.643, -4.97],
        [-1.598, -4.97],
        [-1.553, -4.97],
        [-1.508, -4.97],
        [-1.464, -4.97],
        [-1.419, -4.97],
        [-1.374, -4.97],
        [-1.33, -4.969],
        [-1.285, -4.966],
        [-1.241, -4.961],
        [-1.197, -4.952],
        [-1.154, -4.941],
        [-1.112, -4.928],
        [-1.069, -4.909],
        [-1.031, -4.889],
        [-0.993, -4.864],
        [-0.957, -4.837],
        [-0.925, -4.806],
        [-0.894, -4.772],
        [-0.868, -4.738],
        [-0.844, -4.7],
        [-0.822, -4.66],
        [-0.803, -4.62],
        [-0.787, -4.578],
        [-0.773, -4.535],
        [-0.761, -4.492],
        [-0.751, -4.448],
        [-0.742, -4.405],
        [-0.735, -4.36],
        [-0.73, -4.316],
        [-0.726, -4.272],
        [-0.723, -4.228],
        [-0.721, -4.183],
        [-0.72, -4.138],
        [-0.72, -4.094],
        [-0.72, -4.049],
        [-0.72, -4.004],
        [-0.72, -3.96],
        [-0.72, -3.915],
        [-0.72, -3.87],
        [-0.72, -3.826],
        [-0.72, -3.781],
        [-0.72, -3.736],
        [-0.72, -3.691],
        [-0.72, -3.647],
        [-0.72, -3.602],
        [-0.72, -3.557],
        [-0.72, -3.513],
        [-0.72, -3.468],
        [-0.72, -3.423],
        [-0.72, -3.378],
        [-0.72, -3.334],
        [-0.72, -3.289],
        [-0.72, -3.244],
        [-0.72, -3.199],
        [-0.72, -3.155],
        [-0.72, -3.11],
        [-0.72, -3.065],
        [-0.72, -3.021],
        [-0.72, -2.976],
        [-0.72, -2.931],
        [-0.72, -2.886],
        [-0.72, -2.842],
        [-0.72, -2.797],
        [-0.72, -2.752],
        [-0.72, -2.708],
        [-0.72, -2.663],
        [-0.72, -2.618],
        [-0.72, -2.573],
        [-0.72, -2.529],
        [-0.72, -2.484],
        [-0.72, -2.439],
        [-0.72, -2.395],
        [-0.72, -2.35],
        [-0.72, -2.305],
        [-0.72, -2.26],
        [-0.72, -2.216],
        [-0.72, -2.171],
        [-0.72, -2.126],
        [-0.72, -2.082],
        [-0.72, -2.037],
        [-0.72, -1.992],
        [-0.72, -1.947],
        [-0.72, -1.903],
        [-0.72, -1.858],
        [-0.72, -1.813],
        [-0.72, -1.768],
        [-0.72, -1.724],
        [-0.72, -1.679],
        [-0.72, -1.634],
        [-0.72, -1.59],
        [-0.72, -1.545],
        [-0.72, -1.5],
        [-0.72, -1.455],
        [-0.72, -1.411],
        [-0.72, -1.366],
        [-0.72, -1.321],
        [-0.72, -1.277],
        [-0.72, -1.232],
        [-0.72, -1.187],
        [-0.72, -1.142],
        [-0.72, -1.098],
        [-0.72, -1.053],
        [-0.72, -1.008],
        [-0.72, -0.964],
        [-0.72, -0.919],
        [-0.72, -0.874],
        [-0.72, -0.829],
        [-0.72, -0.785],
        [-0.72, -0.74],
        [-0.72, -0.695],
        [-0.72, -0.651],
        [-0.72, -0.606],
        [-0.72, -0.561],
        [-0.72, -0.516],
        [-0.72, -0.472],
        [-0.72, -0.427],
        [-0.72, -0.382],
        [-0.72, -0.337],
        [-0.72, -0.293],
        [-0.72, -0.248],
        [-0.72, -0.203],
        [-0.72, -0.159],
        [-0.72, -0.114],
        [-0.72, -0.069],
        [-0.72, -0.024],
        [-0.72, 0.02],
        [-0.72, 0.065],
        [-0.72, 0.11],
        [-0.72, 0.154],
        [-0.72, 0.199],
        [-0.72, 0.244],
        [-0.72, 0.289],
        [-0.72, 0.333],
        [-0.72, 0.378],
        [-0.72, 0.423],
        [-0.72, 0.467],
        [-0.72, 0.512],
        [-0.72, 0.557],
        [-0.72, 0.602],
        [-0.72, 0.646],
        [-0.72, 0.691],
        [-0.72, 0.736],
        [-0.72, 0.78],
        [-0.72, 0.825],
        [-0.72, 0.87],
        [-0.72, 0.915],
        [-0.72, 0.959],
        [-0.72, 1.004],
        [-0.718, 1.049],
        [-0.714, 1.093],
        [-0.707, 1.137],
        [-0.697, 1.181],
        [-0.684, 1.224],
        [-0.669, 1.266],
        [-0.651, 1.307],
        [-0.631, 1.347],
        [-0.608, 1.385],
        [-0.583, 1.422],
        [-0.556, 1.458],
        [-0.526, 1.491],
        [-0.495, 1.523],
        [-0.461, 1.553],
        [-0.426, 1.58],
        [-0.389, 1.606],
        [-0.351, 1.629],
        [-0.311, 1.649],
        [-0.27, 1.667],
        [-0.229, 1.683],
        [-0.186, 1.696],
        [-0.142, 1.706],
        [-0.098, 1.713],
        [-0.054, 1.718],
        [-0.009, 1.72],
        [0.036, 1.719],
        [0.08, 1.716],
        [0.125, 1.709],
        [0.168, 1.7],
        [0.211, 1.688],
        [0.254, 1.674],
        [0.295, 1.657],
        [0.335, 1.637],
        [0.374, 1.615],
        [0.412, 1.591],
        [0.448, 1.564],
        [0.482, 1.535],
        [0.514, 1.504],
        [0.544, 1.471],
        [0.572, 1.437],
        [0.598, 1.4],
        [0.622, 1.362],
        [0.643, 1.323],
        [0.662, 1.282],
        [0.679, 1.241],
        [0.692, 1.198],
        [0.703, 1.155],
        [0.711, 1.111],
        [0.717, 1.067],
        [0.72, 1.022],
        [0.72, 0.977],
        [0.72, 0.933],
        [0.72, 0.888],
        [0.72, 0.843],
        [0.72, 0.798],
        [0.72, 0.754],
        [0.72, 0.709],
        [0.72, 0.664],
        [0.72, 0.619],
        [0.72, 0.575],
        [0.72, 0.53],
        [0.72, 0.485],
        [0.72, 0.441],
        [0.72, 0.396],
        [0.72, 0.351],
        [0.72, 0.306],
        [0.72, 0.262],
        [0.72, 0.217],
        [0.72, 0.172],
        [0.72, 0.128],
        [0.72, 0.083],
        [0.72, 0.038],
        [0.72, -0.007],
        [0.72, -0.051],
        [0.72, -0.096],
        [0.72, -0.141],
        [0.72, -0.185],
        [0.72, -0.23],
        [0.72, -0.275],
        [0.72, -0.32],
        [0.72, -0.364],
        [0.72, -0.409],
        [0.72, -0.454],
        [0.72, -0.498],
        [0.72, -0.543],
        [0.72, -0.588],
        [0.72, -0.633],
        [0.72, -0.677],
        [0.72, -0.722],
        [0.72, -0.767],
        [0.72, -0.812],
        [0.72, -0.856],
        [0.72, -0.901],
        [0.72, -0.946],
        [0.72, -0.99],
        [0.72, -1.035],
        [0.72, -1.08],
        [0.72, -1.125],
        [0.72, -1.169],
        [0.72, -1.214],
        [0.72, -1.259],
        [0.72, -1.303],
        [0.72, -1.348],
        [0.72, -1.393],
        [0.72, -1.438],
        [0.72, -1.482],
        [0.72, -1.527],
        [0.72, -1.572],
        [0.72, -1.616],
        [0.72, -1.661],
        [0.72, -1.706],
        [0.72, -1.751],
        [0.72, -1.795],
        [0.72, -1.84],
        [0.72, -1.885],
        [0.72, -1.929],
        [0.72, -1.974],
        [0.72, -2.019],
        [0.72, -2.064],
        [0.72, -2.108],
        [0.72, -2.153],
        [0.72, -2.198],
        [0.72, -2.243],
        [0.72, -2.287],
        [0.72, -2.332],
        [0.72, -2.377],
        [0.72, -2.421],
        [0.72, -2.466],
        [0.72, -2.511],
        [0.72, -2.556],
        [0.72, -2.6],
        [0.72, -2.645],
        [0.72, -2.69],
        [0.72, -2.734],
        [0.72, -2.779],
        [0.72, -2.824],
        [0.72, -2.869],
        [0.72, -2.913],
        [0.72, -2.958],
        [0.72, -3.003],
        [0.72, -3.047],
        [0.72, -3.092],
        [0.72, -3.137],
        [0.72, -3.182],
        [0.72, -3.226],
        [0.72, -3.271],
        [0.72, -3.316],
        [0.72, -3.36],
        [0.72, -3.405],
        [0.72, -3.45],
        [0.72, -3.495],
        [0.72, -3.539],
        [0.72, -3.584],
        [0.72, -3.629],
        [0.72, -3.674],
        [0.72, -3.718],
        [0.72, -3.763],
        [0.72, -3.808],
        [0.72, -3.852],
        [0.72, -3.897],
        [0.72, -3.942],
        [0.72, -3.987],
        [0.72, -4.031],
        [0.72, -4.076],
        [0.72, -4.121],
        [0.721, -4.166],
        [0.722, -4.21],
        [0.725, -4.255],
        [0.729, -4.298],
        [0.735, -4.344],
        [0.742, -4.388],
        [0.751, -4.432],
        [0.761, -4.475],
        [0.774, -4.518],
        [0.788, -4.56],
        [0.805, -4.602],
        [0.825, -4.643],
        [0.847, -4.68],
        [0.872, -4.718],
        [0.899, -4.754],
        [0.93, -4.787],
        [0.962, -4.817],
        [0.996, -4.844],
        [1.035, -4.87],
        [1.073, -4.891],
        [1.113, -4.91],
        [1.155, -4.926],
        [1.198, -4.939],
        [1.241, -4.95],
        [1.286, -4.958],
        [1.33, -4.964],
        [1.375, -4.968],
        [1.419, -4.97],
        [1.464, -4.97],
        [1.508, -4.97],
        [1.553, -4.97],
        [1.598, -4.97],
        [1.643, -4.97],
        [1.687, -4.97],
        [1.732, -4.97],
        [1.777, -4.97],
        [1.821, -4.97],
        [1.866, -4.97],
        [1.911, -4.97],
        [1.956, -4.97],
        [2, -4.97],
        [2.045, -4.97],
        [2.09, -4.97],
        [2.135, -4.97],
        [2.179, -4.97],
        [2.224, -4.97],
        [2.269, -4.97],
        [2.313, -4.97],
        [2.358, -4.97],
        [2.403, -4.97],
        [2.448, -4.97],
        [2.492, -4.97],
        [2.537, -4.97],
        [2.582, -4.97],
        [2.626, -4.97],
        [2.671, -4.97],
        [2.716, -4.97],
        [2.761, -4.97],
        [2.805, -4.97],
        [2.85, -4.97],
      ],
      [
        [-2.85, -4.97],
        [-2.804, -4.97],
        [-2.757, -4.97],
        [-2.711, -4.97],
        [-2.664, -4.97],
        [-2.618, -4.97],
        [-2.571, -4.97],
        [-2.525, -4.97],
        [-2.478, -4.97],
        [-2.432, -4.97],
        [-2.385, -4.97],
        [-2.339, -4.97],
        [-2.292, -4.97],
        [-2.246, -4.97],
        [-2.199, -4.97],
        [-2.153, -4.97],
        [-2.106, -4.97],
        [-2.06, -4.97],
        [-2.013, -4.97],
        [-1.967, -4.97],
        [-1.92, -4.97],
        [-1.874, -4.97],
        [-1.827, -4.97],
        [-1.781, -4.97],
        [-1.734, -4.97],
        [-1.688, -4.97],
        [-1.641, -4.97],
        [-1.595, -4.97],
        [-1.548, -4.97],
        [-1.502, -4.97],
        [-1.455, -4.97],
        [-1.409, -4.97],
        [-1.362, -4.97],
        [-1.318, -4.959],
        [-1.279, -4.932],
        [-1.25, -4.896],
        [-1.227, -4.857],
        [-1.208, -4.814],
        [-1.193, -4.769],
        [-1.181, -4.724],
        [-1.171, -4.678],
        [-1.163, -4.633],
        [-1.156, -4.588],
        [-1.15, -4.541],
        [-1.145, -4.495],
        [-1.141, -4.449],
        [-1.138, -4.402],
        [-1.135, -4.356],
        [-1.133, -4.309],
        [-1.132, -4.263],
        [-1.131, -4.217],
        [-1.13, -4.17],
        [-1.13, -4.123],
        [-1.13, -4.077],
        [-1.13, -4.03],
        [-1.13, -3.984],
        [-1.13, -3.937],
        [-1.13, -3.891],
        [-1.13, -3.844],
        [-1.13, -3.798],
        [-1.13, -3.751],
        [-1.13, -3.705],
        [-1.13, -3.658],
        [-1.13, -3.612],
        [-1.13, -3.565],
        [-1.13, -3.519],
        [-1.13, -3.472],
        [-1.13, -3.426],
        [-1.13, -3.379],
        [-1.13, -3.333],
        [-1.13, -3.286],
        [-1.13, -3.24],
        [-1.13, -3.193],
        [-1.13, -3.147],
        [-1.13, -3.1],
        [-1.13, -3.054],
        [-1.13, -3.007],
        [-1.13, -2.961],
        [-1.13, -2.914],
        [-1.13, -2.868],
        [-1.13, -2.821],
        [-1.13, -2.775],
        [-1.13, -2.728],
        [-1.13, -2.682],
        [-1.13, -2.635],
        [-1.13, -2.589],
        [-1.13, -2.542],
        [-1.13, -2.496],
        [-1.13, -2.449],
        [-1.13, -2.403],
        [-1.13, -2.356],
        [-1.13, -2.31],
        [-1.13, -2.263],
        [-1.13, -2.217],
        [-1.13, -2.17],
        [-1.13, -2.124],
        [-1.13, -2.077],
        [-1.13, -2.031],
        [-1.13, -1.984],
        [-1.13, -1.938],
        [-1.13, -1.891],
        [-1.13, -1.845],
        [-1.13, -1.798],
        [-1.13, -1.752],
        [-1.13, -1.705],
        [-1.13, -1.659],
        [-1.13, -1.612],
        [-1.13, -1.566],
        [-1.13, -1.519],
        [-1.13, -1.473],
        [-1.13, -1.426],
        [-1.13, -1.38],
        [-1.13, -1.333],
        [-1.13, -1.287],
        [-1.13, -1.24],
        [-1.13, -1.194],
        [-1.13, -1.147],
        [-1.13, -1.101],
        [-1.13, -1.054],
        [-1.13, -1.008],
        [-1.13, -0.961],
        [-1.13, -0.915],
        [-1.13, -0.868],
        [-1.13, -0.822],
        [-1.13, -0.775],
        [-1.13, -0.729],
        [-1.13, -0.682],
        [-1.13, -0.636],
        [-1.13, -0.589],
        [-1.13, -0.543],
        [-1.13, -0.496],
        [-1.13, -0.45],
        [-1.13, -0.403],
        [-1.13, -0.357],
        [-1.13, -0.31],
        [-1.13, -0.264],
        [-1.13, -0.217],
        [-1.13, -0.171],
        [-1.13, -0.124],
        [-1.13, -0.078],
        [-1.13, -0.031],
        [-1.13, 0.015],
        [-1.13, 0.062],
        [-1.13, 0.108],
        [-1.13, 0.155],
        [-1.13, 0.201],
        [-1.13, 0.248],
        [-1.13, 0.294],
        [-1.13, 0.341],
        [-1.13, 0.387],
        [-1.13, 0.434],
        [-1.13, 0.48],
        [-1.13, 0.527],
        [-1.13, 0.573],
        [-1.13, 0.62],
        [-1.13, 0.666],
        [-1.13, 0.713],
        [-1.13, 0.759],
        [-1.13, 0.806],
        [-1.13, 0.852],
        [-1.13, 0.899],
        [-1.13, 0.945],
        [-1.13, 0.992],
        [-1.129, 1.038],
        [-1.127, 1.085],
        [-1.122, 1.131],
        [-1.116, 1.177],
        [-1.108, 1.223],
        [-1.098, 1.268],
        [-1.086, 1.313],
        [-1.072, 1.358],
        [-1.056, 1.401],
        [-1.039, 1.444],
        [-1.02, 1.487],
        [-0.999, 1.528],
        [-0.976, 1.569],
        [-0.952, 1.609],
        [-0.926, 1.647],
        [-0.899, 1.685],
        [-0.87, 1.721],
        [-0.839, 1.756],
        [-0.808, 1.79],
        [-0.774, 1.823],
        [-0.74, 1.854],
        [-0.704, 1.884],
        [-0.667, 1.912],
        [-0.629, 1.939],
        [-0.59, 1.964],
        [-0.55, 1.987],
        [-0.509, 2.009],
        [-0.467, 2.029],
        [-0.424, 2.047],
        [-0.381, 2.064],
        [-0.337, 2.079],
        [-0.292, 2.092],
        [-0.247, 2.103],
        [-0.201, 2.112],
        [-0.155, 2.119],
        [-0.109, 2.125],
        [-0.063, 2.128],
        [-0.016, 2.13],
        [0.03, 2.13],
        [0.077, 2.127],
        [0.123, 2.123],
        [0.169, 2.117],
        [0.215, 2.109],
        [0.26, 2.1],
        [0.305, 2.088],
        [0.35, 2.074],
        [0.394, 2.059],
        [0.437, 2.042],
        [0.48, 2.023],
        [0.521, 2.003],
        [0.562, 1.98],
        [0.602, 1.956],
        [0.641, 1.931],
        [0.679, 1.904],
        [0.715, 1.875],
        [0.751, 1.845],
        [0.785, 1.813],
        [0.817, 1.78],
        [0.849, 1.746],
        [0.879, 1.71],
        [0.907, 1.674],
        [0.934, 1.636],
        [0.96, 1.597],
        [0.983, 1.557],
        [1.005, 1.516],
        [1.026, 1.474],
        [1.044, 1.431],
        [1.061, 1.388],
        [1.076, 1.344],
        [1.09, 1.3],
        [1.101, 1.254],
        [1.111, 1.209],
        [1.118, 1.163],
        [1.124, 1.117],
        [1.128, 1.071],
        [1.13, 1.024],
        [1.13, 0.978],
        [1.13, 0.931],
        [1.13, 0.885],
        [1.13, 0.838],
        [1.13, 0.792],
        [1.13, 0.745],
        [1.13, 0.699],
        [1.13, 0.652],
        [1.13, 0.606],
        [1.13, 0.559],
        [1.13, 0.513],
        [1.13, 0.466],
        [1.13, 0.42],
        [1.13, 0.373],
        [1.13, 0.327],
        [1.13, 0.28],
        [1.13, 0.234],
        [1.13, 0.187],
        [1.13, 0.141],
        [1.13, 0.094],
        [1.13, 0.048],
        [1.13, 0.001],
        [1.13, -0.045],
        [1.13, -0.092],
        [1.13, -0.138],
        [1.13, -0.185],
        [1.13, -0.231],
        [1.13, -0.278],
        [1.13, -0.324],
        [1.13, -0.371],
        [1.13, -0.417],
        [1.13, -0.464],
        [1.13, -0.51],
        [1.13, -0.557],
        [1.13, -0.603],
        [1.13, -0.65],
        [1.13, -0.696],
        [1.13, -0.743],
        [1.13, -0.789],
        [1.13, -0.836],
        [1.13, -0.882],
        [1.13, -0.929],
        [1.13, -0.975],
        [1.13, -1.022],
        [1.13, -1.068],
        [1.13, -1.115],
        [1.13, -1.161],
        [1.13, -1.208],
        [1.13, -1.254],
        [1.13, -1.301],
        [1.13, -1.347],
        [1.13, -1.394],
        [1.13, -1.44],
        [1.13, -1.487],
        [1.13, -1.533],
        [1.13, -1.58],
        [1.13, -1.626],
        [1.13, -1.673],
        [1.13, -1.719],
        [1.13, -1.766],
        [1.13, -1.812],
        [1.13, -1.859],
        [1.13, -1.905],
        [1.13, -1.952],
        [1.13, -1.998],
        [1.13, -2.045],
        [1.13, -2.091],
        [1.13, -2.138],
        [1.13, -2.184],
        [1.13, -2.231],
        [1.13, -2.277],
        [1.13, -2.324],
        [1.13, -2.37],
        [1.13, -2.417],
        [1.13, -2.463],
        [1.13, -2.51],
        [1.13, -2.556],
        [1.13, -2.603],
        [1.13, -2.649],
        [1.13, -2.696],
        [1.13, -2.742],
        [1.13, -2.789],
        [1.13, -2.835],
        [1.13, -2.882],
        [1.13, -2.928],
        [1.13, -2.975],
        [1.13, -3.021],
        [1.13, -3.068],
        [1.13, -3.114],
        [1.13, -3.161],
        [1.13, -3.207],
        [1.13, -3.254],
        [1.13, -3.3],
        [1.13, -3.347],
        [1.13, -3.393],
        [1.13, -3.44],
        [1.13, -3.486],
        [1.13, -3.533],
        [1.13, -3.579],
        [1.13, -3.626],
        [1.13, -3.672],
        [1.13, -3.719],
        [1.13, -3.765],
        [1.13, -3.812],
        [1.13, -3.858],
        [1.13, -3.905],
        [1.13, -3.951],
        [1.13, -3.998],
        [1.13, -4.044],
        [1.13, -4.091],
        [1.13, -4.137],
        [1.13, -4.183],
        [1.131, -4.23],
        [1.133, -4.276],
        [1.135, -4.323],
        [1.138, -4.369],
        [1.142, -4.416],
        [1.147, -4.463],
        [1.152, -4.508],
        [1.159, -4.554],
        [1.167, -4.601],
        [1.177, -4.645],
        [1.188, -4.691],
        [1.202, -4.735],
        [1.218, -4.778],
        [1.238, -4.821],
        [1.261, -4.86],
        [1.29, -4.897],
        [1.325, -4.929],
        [1.365, -4.953],
        [1.409, -4.966],
        [1.455, -4.97],
        [1.502, -4.97],
        [1.548, -4.97],
        [1.595, -4.97],
        [1.641, -4.97],
        [1.688, -4.97],
        [1.734, -4.97],
        [1.781, -4.97],
        [1.827, -4.97],
        [1.874, -4.97],
        [1.92, -4.97],
        [1.967, -4.97],
        [2.013, -4.97],
        [2.06, -4.97],
        [2.106, -4.97],
        [2.153, -4.97],
        [2.199, -4.97],
        [2.246, -4.97],
        [2.292, -4.97],
        [2.339, -4.97],
        [2.385, -4.97],
        [2.432, -4.97],
        [2.478, -4.97],
        [2.525, -4.97],
        [2.571, -4.97],
        [2.618, -4.97],
        [2.664, -4.97],
        [2.711, -4.97],
        [2.757, -4.97],
        [2.804, -4.97],
        [2.85, -4.97],
      ],
    ],
    [
      [3.46, 2.78],
      [3.432, 2.78],
      [3.404, 2.78],
      [3.375, 2.78],
      [3.347, 2.78],
      [3.319, 2.78],
      [3.291, 2.78],
      [3.263, 2.78],
      [3.234, 2.78],
      [3.206, 2.78],
      [3.178, 2.78],
      [3.15, 2.78],
      [3.122, 2.78],
      [3.093, 2.78],
      [3.065, 2.78],
      [3.037, 2.78],
      [3.009, 2.78],
      [2.981, 2.78],
      [2.952, 2.78],
      [2.924, 2.78],
      [2.896, 2.78],
      [2.868, 2.78],
      [2.84, 2.78],
      [2.812, 2.78],
      [2.783, 2.78],
      [2.755, 2.78],
      [2.727, 2.78],
      [2.699, 2.78],
      [2.671, 2.78],
      [2.642, 2.78],
      [2.614, 2.78],
      [2.586, 2.78],
      [2.558, 2.78],
      [2.53, 2.78],
      [2.501, 2.78],
      [2.473, 2.78],
      [2.445, 2.78],
      [2.417, 2.78],
      [2.389, 2.78],
      [2.36, 2.78],
      [2.332, 2.78],
      [2.304, 2.78],
      [2.276, 2.78],
      [2.248, 2.78],
      [2.219, 2.78],
      [2.191, 2.78],
      [2.163, 2.78],
      [2.135, 2.78],
      [2.107, 2.78],
      [2.078, 2.78],
      [2.05, 2.78],
      [2.022, 2.78],
      [1.994, 2.78],
      [1.965, 2.779],
      [1.939, 2.776],
      [1.91, 2.771],
      [1.883, 2.764],
      [1.857, 2.755],
      [1.83, 2.744],
      [1.805, 2.73],
      [1.781, 2.715],
      [1.758, 2.698],
      [1.737, 2.68],
      [1.718, 2.661],
      [1.698, 2.639],
      [1.68, 2.617],
      [1.664, 2.593],
      [1.649, 2.57],
      [1.635, 2.545],
      [1.623, 2.521],
      [1.611, 2.496],
      [1.6, 2.47],
      [1.59, 2.444],
      [1.58, 2.418],
      [1.571, 2.389],
      [1.563, 2.362],
      [1.556, 2.336],
      [1.549, 2.309],
      [1.542, 2.28],
      [1.537, 2.254],
      [1.531, 2.225],
      [1.526, 2.199],
      [1.522, 2.17],
      [1.517, 2.141],
      [1.514, 2.114],
      [1.51, 2.087],
      [1.507, 2.059],
      [1.504, 2.031],
      [1.502, 2.002],
      [1.499, 1.974],
      [1.498, 1.946],
      [1.496, 1.918],
      [1.494, 1.89],
      [1.493, 1.86],
      [1.492, 1.834],
      [1.491, 1.805],
      [1.491, 1.778],
      [1.49, 1.749],
      [1.49, 1.72],
      [1.49, 1.692],
      [1.49, 1.664],
      [1.49, 1.636],
      [1.49, 1.608],
      [1.49, 1.579],
      [1.49, 1.551],
      [1.49, 1.523],
      [1.49, 1.495],
      [1.49, 1.467],
      [1.49, 1.439],
      [1.49, 1.41],
      [1.49, 1.382],
      [1.49, 1.354],
      [1.49, 1.326],
      [1.49, 1.298],
      [1.49, 1.269],
      [1.49, 1.241],
      [1.49, 1.213],
      [1.49, 1.185],
      [1.49, 1.157],
      [1.49, 1.128],
      [1.49, 1.1],
      [1.49, 1.072],
      [1.49, 1.044],
      [1.49, 1.016],
      [1.49, 0.987],
      [1.49, 0.959],
      [1.49, 0.931],
      [1.49, 0.903],
      [1.49, 0.875],
      [1.49, 0.846],
      [1.49, 0.818],
      [1.49, 0.79],
      [1.49, 0.762],
      [1.49, 0.734],
      [1.49, 0.705],
      [1.49, 0.677],
      [1.49, 0.649],
      [1.49, 0.621],
      [1.49, 0.593],
      [1.49, 0.564],
      [1.49, 0.536],
      [1.49, 0.508],
      [1.49, 0.48],
      [1.49, 0.452],
      [1.49, 0.424],
      [1.49, 0.395],
      [1.49, 0.367],
      [1.49, 0.339],
      [1.49, 0.311],
      [1.49, 0.283],
      [1.49, 0.254],
      [1.49, 0.226],
      [1.49, 0.198],
      [1.49, 0.17],
      [1.49, 0.142],
      [1.49, 0.113],
      [1.49, 0.085],
      [1.49, 0.057],
      [1.49, 0.029],
      [1.49, 0.001],
      [1.49, -0.028],
      [1.49, -0.056],
      [1.49, -0.084],
      [1.49, -0.112],
      [1.49, -0.14],
      [1.49, -0.169],
      [1.49, -0.197],
      [1.49, -0.225],
      [1.49, -0.253],
      [1.49, -0.281],
      [1.49, -0.31],
      [1.49, -0.338],
      [1.49, -0.366],
      [1.49, -0.394],
      [1.49, -0.422],
      [1.49, -0.451],
      [1.49, -0.479],
      [1.49, -0.507],
      [1.49, -0.535],
      [1.49, -0.563],
      [1.49, -0.591],
      [1.49, -0.62],
      [1.49, -0.648],
      [1.49, -0.676],
      [1.49, -0.704],
      [1.49, -0.732],
      [1.49, -0.761],
      [1.49, -0.789],
      [1.49, -0.817],
      [1.49, -0.845],
      [1.49, -0.873],
      [1.49, -0.902],
      [1.49, -0.93],
      [1.49, -0.958],
      [1.49, -0.986],
      [1.49, -1.014],
      [1.49, -1.043],
      [1.49, -1.071],
      [1.49, -1.099],
      [1.49, -1.127],
      [1.49, -1.155],
      [1.49, -1.184],
      [1.49, -1.212],
      [1.49, -1.24],
      [1.49, -1.268],
      [1.49, -1.296],
      [1.49, -1.325],
      [1.49, -1.353],
      [1.49, -1.381],
      [1.49, -1.409],
      [1.49, -1.437],
      [1.49, -1.466],
      [1.49, -1.494],
      [1.49, -1.522],
      [1.49, -1.55],
      [1.49, -1.578],
      [1.49, -1.606],
      [1.49, -1.635],
      [1.49, -1.663],
      [1.49, -1.691],
      [1.49, -1.719],
      [1.49, -1.747],
      [1.49, -1.776],
      [1.49, -1.804],
      [1.49, -1.832],
      [1.49, -1.86],
      [1.49, -1.888],
      [1.49, -1.917],
      [1.49, -1.945],
      [1.49, -1.973],
      [1.49, -2.001],
      [1.49, -2.029],
      [1.49, -2.058],
      [1.49, -2.086],
      [1.49, -2.114],
      [1.49, -2.142],
      [1.49, -2.17],
      [1.49, -2.199],
      [1.49, -2.227],
      [1.49, -2.255],
      [1.49, -2.283],
      [1.49, -2.311],
      [1.49, -2.34],
      [1.49, -2.368],
      [1.49, -2.396],
      [1.49, -2.424],
      [1.49, -2.452],
      [1.49, -2.481],
      [1.49, -2.509],
      [1.49, -2.537],
      [1.49, -2.565],
      [1.49, -2.593],
      [1.49, -2.622],
      [1.49, -2.65],
      [1.49, -2.678],
      [1.49, -2.706],
      [1.49, -2.734],
      [1.49, -2.762],
      [1.49, -2.791],
      [1.49, -2.819],
      [1.49, -2.847],
      [1.49, -2.875],
      [1.49, -2.903],
      [1.49, -2.932],
      [1.49, -2.96],
      [1.49, -2.988],
      [1.49, -3.016],
      [1.49, -3.044],
      [1.49, -3.073],
      [1.49, -3.101],
      [1.49, -3.129],
      [1.49, -3.157],
      [1.49, -3.185],
      [1.49, -3.214],
      [1.49, -3.242],
      [1.49, -3.27],
      [1.49, -3.298],
      [1.49, -3.326],
      [1.49, -3.355],
      [1.49, -3.383],
      [1.49, -3.411],
      [1.49, -3.439],
      [1.49, -3.467],
      [1.49, -3.496],
      [1.49, -3.524],
      [1.49, -3.552],
      [1.49, -3.58],
      [1.49, -3.608],
      [1.49, -3.636],
      [1.489, -3.665],
      [1.489, -3.693],
      [1.487, -3.721],
      [1.485, -3.749],
      [1.482, -3.778],
      [1.478, -3.806],
      [1.474, -3.834],
      [1.468, -3.861],
      [1.46, -3.888],
      [1.451, -3.914],
      [1.439, -3.941],
      [1.424, -3.964],
      [1.405, -3.985],
      [1.383, -4.001],
      [1.356, -4.009],
      [1.327, -4.011],
      [1.299, -4.006],
      [1.273, -3.997],
      [1.248, -3.986],
      [1.223, -3.971],
      [1.2, -3.956],
      [1.177, -3.939],
      [1.155, -3.922],
      [1.133, -3.904],
      [1.112, -3.884],
      [1.092, -3.866],
      [1.071, -3.845],
      [1.052, -3.826],
      [1.032, -3.805],
      [1.013, -3.784],
      [0.994, -3.763],
      [0.975, -3.742],
      [0.958, -3.722],
      [0.94, -3.699],
      [0.94, -3.671],
      [0.94, -3.643],
      [0.94, -3.615],
      [0.94, -3.586],
      [0.94, -3.558],
      [0.94, -3.53],
      [0.94, -3.502],
      [0.94, -3.474],
      [0.94, -3.445],
      [0.94, -3.417],
      [0.94, -3.389],
      [0.94, -3.361],
      [0.94, -3.333],
      [0.94, -3.304],
      [0.94, -3.276],
      [0.94, -3.248],
      [0.94, -3.22],
      [0.94, -3.192],
      [0.94, -3.163],
      [0.94, -3.135],
      [0.94, -3.107],
      [0.94, -3.079],
      [0.94, -3.051],
      [0.94, -3.023],
      [0.94, -2.994],
      [0.94, -2.966],
      [0.94, -2.938],
      [0.94, -2.91],
      [0.94, -2.882],
      [0.94, -2.853],
      [0.94, -2.825],
      [0.94, -2.797],
      [0.94, -2.769],
      [0.94, -2.741],
      [0.94, -2.712],
      [0.94, -2.684],
      [0.94, -2.656],
      [0.94, -2.628],
      [0.94, -2.6],
      [0.94, -2.571],
      [0.94, -2.543],
      [0.94, -2.515],
      [0.94, -2.487],
      [0.94, -2.459],
      [0.94, -2.43],
      [0.94, -2.402],
      [0.94, -2.374],
      [0.94, -2.346],
      [0.94, -2.318],
      [0.94, -2.289],
      [0.94, -2.261],
      [0.94, -2.233],
      [0.94, -2.205],
      [0.94, -2.177],
      [0.94, -2.148],
      [0.94, -2.12],
      [0.94, -2.092],
      [0.94, -2.064],
      [0.94, -2.036],
      [0.94, -2.008],
      [0.94, -1.979],
      [0.94, -1.951],
      [0.94, -1.923],
      [0.94, -1.895],
      [0.94, -1.867],
      [0.94, -1.838],
      [0.94, -1.81],
      [0.94, -1.782],
      [0.94, -1.754],
      [0.94, -1.726],
      [0.94, -1.697],
      [0.94, -1.669],
      [0.94, -1.641],
      [0.94, -1.613],
      [0.94, -1.585],
      [0.94, -1.556],
      [0.94, -1.528],
      [0.94, -1.5],
    ],
  ];
  function stream(p, q, count, size, colour, alpha = 0.9) {
    c.save();
    c.lineCap = "round";
    c.lineWidth = size * 0.64;
    for (let k = 0; k < 400; k += 4) {
      c.strokeStyle = colour(k / 400);
      c.globalAlpha = 0.105 * alpha;
      c.beginPath();
      c.moveTo(...p[k]);
      c.lineTo(...p[k + 4]);
      c.stroke();
    }
    for (let j = 0; j < count; j++) {
      let a = Math.floor(((q + j / count) % 1) * 400),
        col = colour(a / 400);
      c.globalAlpha = alpha;
      halo(...p[a], size * 2, col, 0.75);
      for (let k = 0; k < 10 && a - k >= 0; k++) {
        c.globalAlpha = alpha * (1 - k / 10);
        dot(...p[a - k], size * (1 - k * 0.067), k ? col : "#ffffff");
      }
    }
    c.restore();
  }
  const mix = (a, b, r) =>
    "#" +
    [1, 3, 5]
      .map((i) =>
        Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - r) + parseInt(b.slice(i, i + 2), 16) * r)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("");
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const ramp = Array.from({ length: 101 }, (_, i) => mix(aqua, orange, i / 100));
  function steamFlow() {
    if (mode != 2)
      tubes.forEach((p, i) =>
        stream(
          p,
          t + 0.07 * i,
          10,
          0.067,
          (v) => ramp[100 - Math.round(100 * clamp((v - 0.13) * 1.35))],
        ),
      );
    if (mode != 1) {
      stream(feed, 2 * t, 7, 0.065, () => mint);
      for (let j = 0; j < 106; j++) {
        let a = (t * (1 + (j % 2)) + j * 0.618) % 1,
          x =
            (Math.sin(j * 791) * 1.18 + 0.065 * Math.sin(30 * a + j)) *
            (1 - 0.83 * clamp((a - 0.82) * 6)),
          y = -3.85 + 10.82 * a;
        c.globalAlpha = clamp(a * 6) * clamp((1 - a) * 12);
        if (y < 2.8) {
          c.lineWidth = 0.014;
          c.strokeStyle = "#cdf8ff";
          c.beginPath();
          c.arc(x, y, 0.029 + 0.058 * a, 0, 2 * pi);
          c.stroke();
          dot(x - 0.016, y + 0.015, 0.012, white);
        } else halo(x, y, 0.21, white, 0.57);
      }
      c.globalAlpha = 1;
    }
  }

  let seed = 2834;
  function rnd() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  function cluster(n, protons) {
    let p = [];
    for (let x = -9; x <= 9; x++)
      for (let y = -9; y <= 9; y++)
        for (let z = -9; z <= 9; z++)
          if ((x + y + z) % 2 === 0)
            p.push({ x: x * 0.331, y: y * 0.331, z: z * 0.331, d: x * x + y * y + z * z + rnd() });
    p = p.sort((a, b) => a.d - b.d).slice(0, n);
    p.forEach((a, i) => {
      a.type = i < protons ? 0 : 1;
      a.r = rnd();
    });
    return p.sort((a, b) => a.r - b.r);
  }
  let start = cluster(235, 92).sort((a, b) => a.x - b.x),
    left = cluster(141, 56),
    right = cluster(92, 36);
  let leaving = start
    .filter((a) => a.type === 1)
    .sort((a, b) => Math.abs(a.x) - Math.abs(b.x))
    .slice(0, 2);
  for (let type of [0, 1]) {
    let group = start.filter((a) => a.type === type && !leaving.includes(a));
    let final = [...left, ...right].filter((a) => a.type === type);
    group.forEach((a, i) => {
      a.dest = final[i];
      a.side = left.includes(a.dest) ? -1 : 1;
    });
  }
  start.push({ x: 0, y: 0, z: 0, type: 1, r: 0.4 });
  const smooth = (r) => ((r = clamp(r)), r * r * (3 - 2 * r));
  function sphere(x, y, r, k) {
    let col = ["#f0834d", "#95b4ce", mint][k];
    let g = c.createRadialGradient(
      x - r * 0.31,
      y - r * 0.43,
      0,
      x - r * 0.17,
      y - r * 0.16,
      r * 1.22,
    );
    g.addColorStop(0, "#fff8e9");
    g.addColorStop(0.26, col);
    g.addColorStop(0.79, ["#8c361d", "#364e66", "#269f86"][k]);
    g.addColorStop(1, "#182b3e");
    dot(x, y, r, g);
  }
  function screenLocal(x, y, z) {
    let [a, b] = xyz(x, -y, z);
    return [a, -b];
  }
  function nuclear() {
    let p = t < 0.29 ? 0 : t < 0.53 ? 1 : t < 0.78 ? 2 : 3;
    if (phase !== p) {
      phase = p;
      detail(...stages[p].slice(1));
      document
        .querySelectorAll("#phase button")
        .forEach((b, i) => b.classList.toggle("on", i === p));
    }
    let absorb = clamp(t / 0.29),
      stretch = smooth((t - 0.31) / 0.21),
      split = smooth((t - 0.49) / 0.135),
      fly = 1 - (1 - clamp((t - 0.54) / 0.3)) ** 2,
      heat = smooth((t - 0.72) / 0.21),
      angle = 0.7 * t;
    let pts = [],
      l = -2.69,
      r = 3.45;
    c.save();
    c.translate(X + panX, Y + panY);
    c.scale(u, u);
    if (heat > 0)
      for (let d of [l, r]) {
        halo(...screenLocal(d, 0, 0), 3.28, orange, heat * (0.6 + 0.1 * Math.sin(42 * t)));
        for (let i = 0; i < 24; i++) {
          let a = (i * pi) / 12,
            v =
              1.5 +
              (0.32 + heat * 0.52) * Math.cos(i * 807) ** 2 +
              heat * 0.09 * Math.sin(t * 144 + i);
          dot(
            ...screenLocal(d + v * Math.cos(a), v * Math.sin(a), 0),
            0.065,
            "rgba(255,191,121," + heat * 0.67 + ")",
          );
        }
      }
    for (let [i, b] of start.entries()) {
      let x = b.x * Math.cos(angle) - b.z * Math.sin(angle),
        y = b.y,
        z = b.z * Math.cos(angle) + b.x * Math.sin(angle),
        k = b.type;
      x *= 1 + stretch * 0.51;
      y *= 1 - stretch * 0.16;
      z *= 1 - stretch * 0.16;
      if (b.dest) {
        let v = b.dest,
          s = b.side,
          off = s < 0 ? l : r,
          rot = t * s * 1.49;
        x =
          x * (1 - split) +
          (v.x * Math.cos(rot) - v.z * Math.sin(rot) + s * 1.31) * split +
          fly * (off - s * 1.31);
        y = y * (1 - split) + v.y * split;
        z = z * (1 - split) + (v.z * Math.cos(rot) + v.x * Math.sin(rot)) * split;
      } else {
        if (i == 235 && t < 0.29) {
          x = -5.35 + 3.48 * absorb;
          y = 0;
          z = 0.48;
          k = 2;
          halo(...screenLocal(x, 0, z), 0.8, mint, 0.65);
          for (let j = 1; j < 24; j++)
            dot(
              ...screenLocal(x - j * 0.074, 0, z),
              0.096 * (1 - j / 24),
              "rgba(138,244,208," + (0.8 - j * 0.033) + ")",
            );
        }
        if (i == 235 && t >= 0.29 && t < 0.38) x = -1.87 * (1 - smooth((t - 0.29) / 0.09));
        if (t > 0.53) {
          let a = i == 235 ? -1.1 : b === leaving[0] ? 1.27 : -2.08,
            v = (t - 0.53) * 21;
          k = 2;
          x = v * Math.cos(a);
          y = v * Math.sin(a);
          z = 1.5;
          halo(...screenLocal(x, y, z), 0.64, mint, 0.61);
        }
      }
      let [rx, ry, rz] = xyz(x, -y, z);
      pts.push([rx, -ry, rz, k]);
    }
    pts.sort((a, b) => a[2] - b[2]);
    for (let [x, y, z, k] of pts) sphere(x, y, 0.253 + z * 0.009, k);
    c.restore();
    if (show) {
      function caption(x, y, str, col) {
        c.fillStyle = col;
        c.textAlign = "center";
        c.font = "550 " + Math.max(13, Math.min(18, u * 0.33)) + "px system-ui";
        c.fillText(str, ...screen(x, -y));
      }
      if (W < 650) {
        let msg = [
          "A neutron approaches uranium-235",
          "The nucleus absorbs the neutron",
          "The nucleus splits in two",
          "The fragments slow down and heat the fuel",
        ][p];
        c.font = "500 13px system-ui";
        c.fillStyle = white;
        c.textAlign = "center";
        c.fillText(msg, X, H - 11, W - 14);
      }
      if (!p) {
        caption(0, -2.46, "Uranium-235", white);
        caption(-4.15, 0.82, "Neutron", mint);
      }
      if (p === 1) caption(0, -2.48, "Excited uranium-236", mint);
      if (p >= 2) {
        caption(l, 2.64, "Barium-141", white);
        caption(r, 2.64, "Krypton-92", white);
        caption(
          0,
          -3.1,
          p === 2 ? "3 neutrons released" : "Heat in the pellet",
          p === 2 ? mint : orange,
        );
      }
    }
  }

  let yaw = -0.265,
    tilt = 0.14,
    mag = 1,
    closed = false,
    baseKey = "",
    solidKey = "",
    solid,
    spinning = false,
    panX = 0,
    panY = 0;
  const cos = Math.cos,
    sin = Math.sin,
    abs = Math.abs,
    tau = 2 * pi;
  const bitmap = document.createElement("canvas"),
    bc = bitmap.getContext("2d");
  function shape(id) {
    let pos = [],
      faces = [];
    function v(x, y, z, n, m, o) {
      pos.push(x, y, z, n, m, o);
      return pos.length / 6 - 1;
    }
    function quad(a, b, e, f, col) {
      faces.push(a, b, e, col, e, f, a, col);
    }
    function lathe(x, z, profile, col = 0, part = 0, n = 32, axis = 0, off = 0) {
      let sa = part === 1 ? pi / 2 : part === 2 ? -pi / 2 : 0,
        arc = part ? pi : tau;
      function vert(r, h, angle, nr, ny, az = 0) {
        let sn = sin(angle),
          cs = cos(angle),
          nx = nr * sn + az * cs,
          nz = nr * cs - az * sn;
        return axis
          ? v(x + axis * h, off + r * sn, z + r * cs, axis * ny, nx, nz)
          : v(x + r * sn, h, z + r * cs, nx, ny, nz);
      }
      for (let k = 0; k < profile.length; k++) {
        let [a, b] = profile[k],
          [e, f] = profile[(k + 1) % profile.length],
          len = Math.hypot(e - a, f - b);
        if (len < 1e-7 || a + e < 0.0001) continue;
        let nr = (f - b) / len,
          ny = (a - e) / len;
        for (let j = 0; j <= n; j++) {
          let angle = sa + (j * arc) / n,
            i = vert(a, b, angle, nr, ny);
          vert(e, f, angle, nr, ny);
          if (j) quad(i - 2, i - 1, i + 1, i, col);
        }
      }
      if (part)
        for (let j = 0; j <= 1; j++) {
          let idx = profile.map(([r, h]) => vert(r, h, sa + j * pi, 0, 0, j ? 1 : -1));
          for (let k = 0; k < idx.length / 2 - 1; k++)
            quad(idx[k], idx[k + 1], idx.at(-k - 2), idx.at(-k - 1), 2);
        }
    }
    function cyl(x, z, a, b, r, col = 0, ri = 0, part = 0, n = 24) {
      lathe(
        x,
        z,
        [
          [r, a],
          [r, b],
          [ri, b],
          [ri, a],
        ],
        col,
        part,
        n,
      );
    }
    function box(x, y, z, w, h, d, col = 0) {
      for (let k = 0; k < 3; k++)
        for (let sign of [-1, 1]) {
          let p = pos.length / 6;
          for (let [a, b] of [
            [-1, -1],
            [-1, 1],
            [1, 1],
            [1, -1],
          ]) {
            let q = [0, 0, 0],
              l = [0, 0, 0];
            q[k] = sign;
            q[(k + 1) % 3] = a;
            q[(k + 2) % 3] = b;
            l[k] = sign;
            v(x + (q[0] * w) / 2, y + (q[1] * h) / 2, z + (q[2] * d) / 2, ...l);
          }
          quad(p, p + 1, p + 2, p + 3, col);
        }
    }
    function dome(y, r, h, side, part) {
      for (let j = 0; j < 18; j++) {
        let p = (j * pi) / 36,
          q = p + pi / 36;
        const ring = (a, t) => [(r - t) * cos(a), y + side * (h - t) * sin(a)];
        let profile = [ring(p, 0), ring(q, 0), ring(q, 0.165), ring(p, 0.165)];
        if (side < 0) profile.reverse();
        lathe(0, 0, profile, 0, part, part ? 48 : 72);
      }
    }
    function pipe(x, y, s, r) {
      for (let [a, b, R, C] of [
        [0, 0.28, 1.2, 3],
        [0.28, 1.02, 1, 0],
        [1.02, 1.08, 1.045, 1],
        [1.08, 1.53, 1, 0],
        [1.53, 1.58, 1.08, 1],
      ])
        lathe(
          x * s,
          0,
          [
            [r * R, a],
            [r * R, b],
            [r * 0.78, b],
            [r * 0.78, a],
          ],
          C,
          closed ? 0 : 1,
          28,
          s,
          y,
        );
    }
    let half = closed ? 0 : 1;
    if (id === 4) {
      for (let x of [-2.12, 2.12]) {
        if (mode === 1 && x < 0) {
          cyl(x, 0, -4.72, 4.72, 0.57, 0, 0, 0, 48);
          for (let y of [1.5, 2.95]) cyl(x, 0, y, y + 0.08, 0.64, 1);
          cyl(x, 0, 1.58, 2.95, 0.588, 3);
        } else {
          cyl(x, 0, -5.85, 5.85, 1.46, 1, 1.26, 1, 64);
          for (let j = -2; j <= 2; j++)
            lathe(
              x,
              0,
              [
                [1.17, -1.15],
                [1.23, -1.09],
                [1.23, 1.09],
                [1.17, 1.15],
                [0.94, 1.15],
                [0, 1.07],
                [0, -1.07],
                [0.94, -1.15],
              ].map(([r, y]) => [r, y + j * 2.34]),
              4,
              0,
              58,
            );
        }
      }
    } else if (id === 0) {
      dome(-4.55, 2.38, 1.66, -1, half);
      cyl(0, 0, -4.55, 2.82, 2.38, 0, 2.14, half, 84);
      for (let y of [-4.55, -4.46, -0.8, 2.55]) cyl(0, 0, y, y + 0.034, 2.399, 1, 2.36, half, 84);
      dome(3.36, 2.32, 1.34, 1, 0);
      for (let j = 0; j < 2; j++) cyl(0, 0, 2.79 + j * 0.34, 3.112 + j * 0.34, 2.67, j, 0, 0, 96);
      for (let j = 0; j < 44; j++) {
        let x = 2.47 * sin((j * tau) / 44),
          z = 2.47 * cos((j * tau) / 44);
        cyl(x, z, 3.45, 3.5, 0.126, 3, 0, 0, 10);
        cyl(x, z, 3.5, 3.66, 0.11, 1, 0, 0, 6);
        cyl(x, z, 3.66, 3.71, 0.075, 0, 0, 0, 10);
      }
      for (let d of [-1, 1]) pipe(2.12, 1.58, d, 0.45);
      for (let j = -1; j <= 1; j++)
        for (let i = -4; i <= 4; i++) {
          let x = i * 0.41,
            z = j * 0.46,
            top = 6.32 - 0.12 * abs(i % 2) - 0.16 * abs(j);
          cyl(x, z, 3.97, top, 0.118, 1, 0, 0, 16);
          for (let [y, r, l, m] of [
            [4.43, 0.15, 0.41, 3],
            [4.85, 0.164, 0.09, 1],
            [5.02, 0.151, 0.67, 0],
            [5.72, 0.155, 0.06, 3],
            [top - 0.22, 0.138, 0.16, 1],
            [top, 0.065, 0.08, 3],
          ])
            cyl(x, z, y, y + l, r, m, 0, 0, 12);
        }
      if (!closed) {
        cyl(0, 0, -4.36, 1.03, 1.79, 3, 1.7, 1, 48);
        for (let y of [-4.38, -4.13, 0.48, 2.32]) cyl(0, 0, y, y + 0.145, 1.8, 0, 0, 0, 60);
        for (let i = -6; i <= 6; i++) cyl(i * 0.245, 0, -4.86, -4.25, 0.076, 3);
        for (let j = 0; j < 9; j++)
          for (let i = -16; i <= 16; i++) {
            let x = i * 0.095,
              z = -j * 0.139;
            if (x * x + z * z < 2.54)
              cyl(x, z, -4, 0.42, 0.043, mode === 1 ? 5 : (i + j) % 3 ? 1 : 0, 0, 0, 10);
          }
        for (let y of [-3.96, -3.21, -2.38, -1.55, -0.72, 0.11, 0.36])
          for (let i = -2; i <= 2; i++) {
            box(i * 0.644, y, 0.065, 0.635, 0.123, 0.075, 3);
            for (let k = -3; k <= 3; k++)
              box(i * 0.644 + k * 0.088, y, 0.108, 0.049, 0.076, 0.02, 0);
          }
        for (let i = -4; i <= 4; i++) {
          for (let j = -2; j <= 2; j++)
            cyl(i * 0.38 + j * 0.061, -0.08, 0.6, 2.5, 0.025, 1, 0, 0, 10);
          for (let y of [0.68, 1.97, 2.21]) cyl(i * 0.38, -0.08, y, y + 0.14, 0.17, 0);
        }
      }
    } else if (id === 1) {
      cyl(0, 0, -7, 7, 1.47, 1, 1.27, 1, 96);
      if (cut < 100) cyl(0, 0, -7, 7 - (14 * cut) / 100, 1.47, 1, 1.27, 2, 96);
      for (let i = -2; i <= 2; i++)
        lathe(
          0,
          0,
          [
            [1.2, -1.38],
            [1.24, -1.32],
            [1.24, 1.32],
            [1.18, 1.38],
            [0.92, 1.38],
            [0.76, 1.31],
            [0, 1.24],
            [0, -1.24],
            [0.76, -1.31],
            [0.92, -1.38],
          ].map(([r, y]) => [r, y + 2.8 * i]),
          4,
          0,
          96,
        );
    } else {
      dome(-4.46, 1.69, 1.48, -1, half);
      box(0, -5.1, -0.65, 0.1, 1.42, 1.31);
      for (let d of [-1, 1]) pipe(1.31, -4.97, d, 0.33);
      cyl(0, 0, -4.46, -4.08, 1.7, 0, 0, 0, 72);
      lathe(
        0,
        0,
        [
          [1.69, -4.1],
          [1.69, 1.72],
          [2.21, 2.56],
          [2.21, 5.04],
          [2.06, 5.04],
          [2.06, 2.61],
          [1.56, 1.76],
          [1.56, -4.1],
        ],
        0,
        half,
        72,
      );
      for (let [y, r] of [
        [-4.32, 1.72],
        [-3.89, 1.72],
        [1.69, 1.72],
        [2.59, 2.24],
        [4.92, 2.24],
      ])
        cyl(0, 0, y, y + 0.065, r, 1, r - 0.09, half, 72);
      dome(5.04, 2.21, 1.04, 1, half);
      cyl(0, 0, 5.98, 6.52, 0.47, 0, 0.34, half, 48);
      cyl(0, 0, 6.42, 6.51, 0.54, 1, 0.4, half, 48);
      pipe(2.01, 2.78, 1, 0.17);
      if (!closed) {
        for (let j = 0; j < 4; j++)
          for (let i = 1; i <= 16 - j; i++) {
            let r = 0.081 * i,
              z = -j * 0.138,
              m = i % 3 ? 1 : 0;
            for (let d of [-1, 1]) cyl(d * r, z, -4.1, 1, 0.034, m, 0, 0, 10);
            for (let a = 0; a <= 24; a++)
              for (let k = 0; k <= 10; k++) {
                let h = (a * pi) / 24,
                  q = (k * tau) / 10,
                  x = -cos(h),
                  y = sin(h),
                  l = r + 0.034 * cos(q);
                let ix = v(x * l, 1 + y * l, z + 0.034 * sin(q), x * cos(q), y * cos(q), sin(q));
                if (a && k) quad(ix - 12, ix - 11, ix, ix - 1, m);
              }
          }
        for (let y of [-3.45, -2.5, -1.55, -0.6, 0.35, 0.97]) box(0, y, 0.07, 2.74, 0.06, 0.1, 3);
        for (let d of [-1, 1]) box(1.387 * d, -0.35, -0.19, 0.05, 6.6, 0.52);
        for (let y of [3.04, 4.21]) cyl(0, 0, y, y + 0.09, 1.91, 0, 0, 0, 60);
        for (let i = -3; i <= 3; i++) {
          let x = i * 0.51;
          lathe(
            x,
            0,
            [
              [0.09, 3.1],
              [0.09, 3.35],
              [0.228, 3.79],
              [0.228, 4.22],
              [0, 4.22],
              [0, 3.1],
            ],
            1,
          );
          cyl(x, 0, 3.98, 4.08, 0.241, 3);
          for (let j = 0; j < 5; j++)
            for (let d of [-1, 1]) {
              let y = 4.46 + j * 0.123,
                p = pos.length / 6;
              for (let [l, z] of [
                [0, -0.45],
                [0, 0.45],
                [1, 0.45],
                [1, -0.45],
              ])
                v(x + d * l * 0.25, y - 0.102 * l, z, 0.38 * d, 0.92, 0);
              quad(p, p + 1, p + 2, p + 3, 1);
            }
        }
      }
    }
    return { P: new Float32Array(pos), F: new Int32Array(faces), V: new Float32Array(pos.length) };
  }
  function xyz(x, y, z = 0) {
    let a = x * cos(yaw) + z * sin(yaw),
      d = z * cos(yaw) - x * sin(yaw);
    return [a, y * cos(tilt) - d * sin(tilt), d * cos(tilt) + y * sin(tilt)];
  }
  function screen(x, y, z = 0) {
    let [a, b] = xyz(x, y, z);
    return [X + panX + a * u, Y + panY - b * u];
  }
  let active = false;
  function paint() {
    const key = [view, mode, closed, cut].join();
    if (key !== solidKey) {
      solid = shape(view);
      solidKey = key;
    }
    let scale =
      active || spinning ? Math.min(1, 780 / Math.max(W, H)) : Math.min(2, 1750 / Math.max(W, H));
    let mk = [key, W, H, panX, panY, u, yaw, tilt, scale].join();
    if (mk === baseKey) return;
    const w = (bitmap.width = Math.round(W * scale)),
      h = (bitmap.height = Math.round(H * scale)),
      s = u * scale;
    let I = bc.createImageData(w, h),
      rgb = I.data,
      zbuf = new Float32Array(w * h).fill(-20),
      shade = new Float32Array(w * h),
      material = new Uint8Array(w * h);
    let { P, F, V } = solid,
      cy = cos(yaw),
      sy = sin(yaw),
      ct = cos(tilt),
      st = sin(tilt);
    for (let i = 0; i < P.length; i += 6) {
      let x = P[i],
        y = P[i + 1],
        z = P[i + 2],
        d = z * cy - x * sy;
      V[i] = (X + panX) * scale + s * (x * cy + z * sy);
      V[i + 1] = (Y + panY) * scale - s * (y * ct - d * st);
      V[i + 2] = d * ct + y * st;
      x = P[i + 3];
      y = P[i + 4];
      z = P[i + 5];
      d = z * cy - x * sy;
      let a = x * cy + z * sy,
        b = y * ct - d * st,
        e = d * ct + y * st;
      V[i + 3] = a;
      V[i + 4] = b;
      V[i + 5] = e;
    }
    for (let k = 0; k < F.length; k += 4) {
      let a = F[k] * 6,
        b = F[k + 1] * 6,
        d = F[k + 2] * 6,
        mat = F[k + 3],
        x = V[a],
        y = V[a + 1],
        bx = V[b] - x,
        by = V[b + 1] - y,
        dx = V[d] - x,
        dy = V[d + 1] - y;
      let D = bx * dy - dx * by;
      if (abs(D) < 0.00001) continue;
      let x0 = Math.max(0, Math.ceil(Math.min(x, V[b], V[d]))),
        x1 = Math.min(w - 1, Math.floor(Math.max(x, V[b], V[d]))),
        y0 = Math.max(0, Math.ceil(Math.min(y, V[b + 1], V[d + 1]))),
        y1 = Math.min(h - 1, Math.floor(Math.max(y, V[b + 1], V[d + 1])));
      if (x1 < x0 || y1 < y0) continue;
      let zb = V[b + 2] - V[a + 2],
        zd = V[d + 2] - V[a + 2],
        du = dy / D,
        dv = -by / D;
      for (let j = y0; j <= y1; j++) {
        let p = ((x0 - x) * dy - (j - y) * dx) / D,
          q = ((j - y) * bx - (x0 - x) * by) / D,
          idx = j * w + x0;
        for (let i = x0; i <= x1; i++, idx++, p += du, q += dv) {
          if (p < -0.000001 || q < -0.000001 || p + q > 1.000001) continue;
          let z = V[a + 2] + p * zb + q * zd;
          if (z <= zbuf[idx]) continue;
          zbuf[idx] = z;
          material[idx] = mat;
          let l = 1 - p - q,
            nx = l * V[a + 3] + p * V[b + 3] + q * V[d + 3],
            ny = l * V[a + 4] + p * V[b + 4] + q * V[d + 4],
            nz = l * V[a + 5] + p * V[b + 5] + q * V[d + 5];
          if (nz < 0) {
            nx = -nx;
            ny = -ny;
            nz = -nz;
          }
          let leftLight = nx + 0.42,
            rightLight = nx - 0.55;
          let glint =
            136 / (1 + 48 * leftLight * leftLight + 5 * (ny - 0.2) ** 2) +
            127 / (1 + 115 * rightLight * rightLight + 6 * ny * ny) +
            60 / (1 + 340 * (nx + 0.83) ** 2);
          shade[idx] =
            mat === 4
              ? 37 + ny * 15 + glint * 0.29
              : 62 + ny * 51 - nx * 13 + nz * 19 + glint + 40 * (1 - nz) ** 4;
        }
      }
    }
    let radius = Math.max(2, Math.round(0.09 * s)),
      offsets = [-radius, radius, w * radius, -w * radius, 2, -2, 2 * w, -2 * w];
    for (let i = 0; i < w * h; i++) {
      let z = zbuf[i];
      if (z === -20) continue;
      let m = material[i],
        a = 0;
      for (let k = 0; k < 8; k++) {
        let d = zbuf[i + offsets[k]] - z;
        if (d > 0.035) a += Math.min(1, d * 5);
      }
      let noise = ((((i * 4973) ^ ((i >>> 3) * 397)) % 31) - 15) * 0.25;
      let f =
        (shade[i] * (m === 3 ? 0.52 : m === 1 ? 1.18 : m === 2 ? 1.27 : 1) + noise) *
        (1 - a * 0.065) *
        Math.max(0.48, 1 + Math.min(z, 0) * 0.23);
      rgb[i * 4] = m === 5 ? f * 1.7 : f * 0.95;
      rgb[i * 4 + 1] = m === 5 ? f * 0.96 : f * 1.025;
      rgb[i * 4 + 2] = m === 5 ? f * 0.31 : f * 1.09;
      rgb[i * 4 + 3] = 255;
    }
    bc.putImageData(I, 0, 0);
    baseKey = mk;
  }
  const ptsDown = new Map();
  let dx0,
    dy0,
    dist0,
    dragType,
    moved,
    px,
    py,
    dirty = 0;
  function home() {
    yaw = view === 4 ? -0.09 : view === 2 ? 0 : -0.265;
    tilt = view === 4 ? 0.072 : view === 2 ? 0 : 0.14;
    panX = panY = 0;
    mag = 1;
    spin(false);
    dirty++;
  }
  function spin(b) {
    spinning = b;
    el("spin").textContent = b ? "Stop spin" : "Spin";
    el("spin").setAttribute("aria-pressed", b);
    dirty++;
  }
  function shell(b) {
    closed = b;
    el("shell").textContent = b ? "Cut away" : "Seal vessel";
    el("shell").hidden = view === 1 || view === 2 || view === 4;
    el("tags").hidden = !show || b;
    if (b)
      detail(
        "Sealed pressure boundary",
        view
          ? "Water and steam remain inside the steel shell and connected pipes. Cut away the front to follow the two water circuits."
          : "In service the vessel is closed and filled with pressurised water. Cut away the front to see the fuel and the moving coolant.",
      );
    else if (view !== 2 && view !== 4) select(focus);
    dirty++;
  }
  function zoomBy(z) {
    mag = Math.max(0.65, Math.min(3, mag * z));
    dirty++;
  }
  el("zoomIn").onclick = () => zoomBy(1.24);
  el("zoomOut").onclick = () => zoomBy(1 / 1.24);
  el("home").onclick = home;
  el("spin").onclick = () => spin(!spinning);
  el("shell").onclick = () => {
    home();
    shell(!closed);
  };
  cv.onwheel = (e) => {
    e.preventDefault();
    zoomBy(Math.exp(-e.deltaY * 0.0014));
  };
  cv.ondblclick = home;
  function distance() {
    let [a, b] = ptsDown.values();
    return Math.hypot(a.x - b.x, a.y - b.y) || 1;
  }
  cv.onpointerdown = (e) => {
    cv.setPointerCapture(e.pointerId);
    ptsDown.set(e.pointerId, e);
    spin(false);
    active = true;
    if (ptsDown.size > 1) {
      dist0 = distance();
      moved = true;
      return;
    }
    dx0 = px = e.clientX;
    dy0 = py = e.clientY;
    moved = false;
    dragType = e.shiftKey || e.button === 2 ? "pan" : "turn";
    if (
      view === 1 &&
      abs(e.offsetY - screen(0, 7 - (14 * cut) / 100, 1.47)[1]) < 18 &&
      abs(e.offsetX - X - panX) < 1.6 * u
    )
      dragType = "cut";
  };
  cv.oncontextmenu = (e) => e.preventDefault();
  cv.onpointermove = (e) => {
    if (!ptsDown.has(e.pointerId)) return;
    ptsDown.set(e.pointerId, e);
    if (ptsDown.size > 1) {
      let d = distance();
      zoomBy(d / dist0);
      dist0 = d;
      return;
    }
    let delta = e.clientX - px,
      dy = e.clientY - py;
    px = e.clientX;
    py = e.clientY;
    if (Math.hypot(px - dx0, py - dy0) > 4) moved = true;
    if (!moved) return;
    if (dragType === "cut") setCut(Math.round(clamp(cut / 100 + dy / (14 * u)) * 100));
    else if (dragType === "pan") {
      panX += delta;
      panY += dy;
    } else {
      yaw += delta * 0.009;
      tilt = Math.max(-1.45, Math.min(1.45, tilt + dy * 0.008));
    }
    dirty++;
  };
  cv.onpointerup =
    cv.onpointercancel =
    cv.onlostpointercapture =
      (e) => {
        if (!ptsDown.delete(e.pointerId)) return;
        if (ptsDown.size) {
          let a = ptsDown.values().next().value;
          px = a.clientX;
          py = a.clientY;
          return;
        }
        active = false;
        dirty++;
        if (e.type !== "pointerup" || moved || closed) return;
        let x = e.offsetX,
          y = e.offsetY;
        if (view === 4 || view === 2) {
          if (t === 1) t = 0;
          play(!running);
          return;
        }
        if (abs(cos(yaw)) < 0.4 || cos(yaw) < 0) return;
        let [sx, sy] = screen(0, view === 0 ? -1.8 : 0, view === 1 ? 1 : 0);
        if (abs(x - sx) < 1.68 * u && view === 0 && abs(y - sy) < 2.27 * u) go(1);
        else if (view === 1 && abs(x - sx) < 1.5 * u && dragType !== "cut") {
          if (y < screen(0, 7 - (14 * cut) / 100, 1.3)[1]) go(4);
          else setCut(75);
        } else if (view === 3 && abs(x - sx) < 1.65 * u)
          select(y < Y - 3 * u ? 3 : y > Y + 4.25 * u ? (x < X ? 4 : 5) : 0);
      };
  cv.onkeydown = (e) => {
    if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      spin(false);
      yaw += e.key === "ArrowRight" ? 0.15 : e.key === "ArrowLeft" ? -0.15 : 0;
      tilt += e.key === "ArrowUp" ? -0.12 : e.key === "ArrowDown" ? 0.12 : 0;
    }
    if (e.key === "+") zoomBy(1.2);
    if (e.key === "-") zoomBy(0.83);
    if (e.key === "Home") home();
  };
  function hardware3d() {
    paint();
    c.drawImage(bitmap, 0, 0, W, H);
    if (closed || cos(yaw) < 0.12) return;
    c.save();
    c.translate(X + panX, Y + panY);
    c.transform(u * cos(yaw), -u * sin(yaw) * sin(tilt), 0, -u * cos(tilt), 0, 0);
    c.globalAlpha = clamp(2 * cos(yaw));
    if (view === 0 && mode === 0)
      coreFlows.forEach((p, i) =>
        stream(p, t + i * 0.037, 8, 0.072, (v) => ramp[Math.round(clamp((v - 0.51) * 4) * 100)]),
      );
    if (view === 3) steamFlow();
    c.restore();
    if (view === 1) {
      for (let d of [-1, 1]) {
        for (let j = 0; j < 12; j++) {
          let y = 14 * ((t + j * 0.08333) % 1) - 7,
            x = d * (1.72 + 0.67 * sin(j * 91) ** 2),
            a = screen(x, y, 0.1);
          halo(...a, 0.23 * u, aqua, 0.55);
          dot(...a, 0.041 * u, aqua);
        }
        for (let j = -3; j <= 3; j++) {
          let v = (t * 3 + j * 0.327 + 2) % 1,
            a = screen(d * (0.5 + 1.63 * v), j * 1.91, 0.55);
          c.globalAlpha = sin(pi * v) * 0.9;
          halo(...a, 0.43 * u, orange, 0.91);
          dot(...a, 0.066 * u, orange);
          c.globalAlpha = 1;
        }
      }
    }
  }
  function render(now) {
    let dt = Math.min(Math.max(0, (now - last) / 1000), 0.08);
    last = now;
    if (spinning && !$("dialog").open) yaw += dt * 0.61;
    if (running && !$("dialog").open) {
      t += (dt * speed) / duration[view];
      if (t >= 1) {
        if (view === 2) {
          t = 1;
          play(false);
        } else t %= 1;
      }
    }
    let key = [t, view, focus, cut, show, mode, W, H, dirty, yaw].join();
    if (key === prev || !W || !H) return;
    prev = key;
    u =
      mag * Math.min(W / (view === 2 ? 12.6 : view === 1 ? 9 : 11.2), H / (view === 2 ? 9.4 : 14));
    c.clearRect(0, 0, W, H);
    if (view === 4) {
      u = mag * Math.min(W / 9.75, H / 10.5);
      transport();
    } else if (view === 2) nuclear();
    else {
      hardware3d();
      if (!closed) drawLabels();
    }
    range(el("time"), Math.round(t * 1000));
    el("clock").textContent = Math.floor(t * duration[view]) + "s / " + duration[view] + "s";
    el("poster").hidden = true;
  }
  function frame(now) {
    try {
      render(now);
    } catch (err) {
      console.error(err);
      el("poster").hidden = false;
      el("tags").hidden = true;
      el("hint").textContent = "Static preview · reload to try again";
      return;
    }
    requestAnimationFrame(frame);
  }
  go(window.location.hash === "#neutrons" ? 4 : 0);
  frame(performance.now());
})();
