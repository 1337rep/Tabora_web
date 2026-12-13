(() => {
  const hero = document.querySelector(".hero");
  const svg = hero.querySelector(".hero-waves");
  const art = hero.querySelector(".hero-art");
  const intro = hero.querySelector(".intro");
  const platform = intro.querySelector(".platform");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const impactTime = 1360;
  let drawStream;

  // Stagger the launch, but bring the entire crest to the tile at once.
  function timing(path, selector, i, t, lag) {
    const incoming = selector === ".wave-in";
    const spray = selector === ".wave-spray";
    const phase = i * 2.39 + lag * .01;
    const stagger = 57 * Math.sin(phase) + 32 * Math.sin(i * .83);
    // Spray reaches the top and the far side after the corner takes the hit.
    const delay = spray ? [60, 60, 90, 60, 170, 210][i % 6] : lag;
    const start = incoming ? 140 + 580 * Math.abs(t - .41) + stagger
      : impactTime + Math.max(0, delay + stagger * .62);
    const duration = incoming ? impactTime - start
      : (spray ? 610 : 930) + 185 * Math.sin(phase + .63);
    path.style.setProperty("--start", Math.round(start) + "ms");
    path.style.setProperty("--travel", Math.round(duration) + "ms");
    path.style.setProperty("--weight", (1 + .21 * Math.sin(phase)).toFixed(2));
    path.style.setProperty("--rest", (.34 + .095 * Math.cos(phase)).toFixed(2));
  }

  // Keep paths and their original animation clocks when the viewport changes.
  function strands(selector, count, lag, curve) {
    const group = svg.querySelector(selector);
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      let path = group.children[i];
      if (!path) {
        path = document.createElementNS(svg.namespaceURI, "path");
        path.setAttribute("pathLength", "1");
        timing(path, selector, i, t, lag);
        group.append(path);
      }
      path.setAttribute("d", curve(t, i));
    }
  }

  function layout() {
    // Work in logo widths. (0, 0) is the top left of the unrotated icon.
    const size = art.offsetWidth;
    const x = art.offsetLeft;
    const y = art.offsetTop;
    const point = (u, v) => (x + u * size) + " " + (y + v * size);
    const right = (hero.clientWidth - x + 8) / size;
    const leftRoom = Math.min(.55, (x - 12) / size);
    const stacked = intro.offsetTop >= y + size;
    const gap = stacked ? right - 1 : (intro.offsetLeft - x) / size - 1;
    const room = Math.min(.58, gap * .95);
    const depth = stacked ? (intro.offsetTop - y - size) / size : .47;
    const overhead = Math.min(.36, y / size);
    const below = intro.offsetTop + intro.offsetHeight;
    const clearance = (hero.clientHeight - below) / size;
    const reach = right - .87;
    const sideSpace = (hero.getBoundingClientRect().right - platform.getBoundingClientRect().right) / size;
    // Keep both turns clear of the download row, including narrow tablets and ultrawide displays.
    const turn = Math.min(3.1, reach);
    const bend = .87 + turn * .46;
    const lift = .14 * Math.min(1, sideSpace);
    const slope = lift / ((right - bend) * .46);
    const entry = Math.min((right - bend) * .31, Math.max(0, sideSpace - .38) * .5);

    // The front rolls under the copy and bends back on impact.
    drawStream = (roll, pressure) => strands(".wave-in", 24, 0, t => {
      const lane = t + .022 * Math.sin(4 * Math.PI * t);
      const angle = .06 + lane * 1.36;
      const hit = point(.80 + .17 * Math.cos(angle), .735 + .17 * Math.sin(angle));
      if (stacked) {
        return `M${point(right, -.12 + .98 * lane)}
                C${point(right - .33 * reach, .62 + .39 * t + roll)}
                 ${point(1.12 + pressure * .06, .82 + .33 * lane + pressure * .06)} ${hit}`;
      }
      const level = (below - y) / size + clearance * (.26 + .51 * lane);
      const start = Math.max(-.24, .45 - sideSpace * .56);
      const bow = level + roll * (.45 + .55 * t);
      const waist = bend + .12 * pressure;
      return `M${point(right, start + (1.19 - start) * lane)}
              C${point(right - entry * (1.12 - .5 * t), level - lift * .18)}
               ${point(waist + (right - bend) * .46, bow - lift)} ${point(waist, bow)}
              C${point(waist - turn * .13, bow + slope * turn * .13)}
               ${point(.87 + turn * .10 + .14 * pressure, level + .03 + .055 * t + .085 * pressure)} ${hit}`;
    });
    drawStream(0, 0);

    // Split around the edges of the tile. The tips fan out at different lengths.
    strands(".wave-side", 14, 8, (t, i) =>
      `M${point(.89, .74 + .14 * t)}
       C${point(1 + room * (.32 + .62 * t), .57 + .17 * t)}
        ${point(1 + room * (.02 + .34 * t), .07 + .48 * t)}
        ${point(1 + room * (.46 + .54 * t), -.21 + .74 * t + .073 * Math.sin(i * 1.7))}`);

    strands(".wave-upper-right", 4, 85, (t, i) => {
      const top = -.06 + .08 * Math.cos(i * 2.4);
      return `M${point(.95 + .04 * t, .54)}
              C${point(.998 + room * .13 * t, .38)}
               ${point(.945 + room * .14 * t, .14)}
               ${point(.97 + room * (.09 + .18 * t) - .24 * top, top)}`;
    });

    strands(".wave-top", 13, 144, (t, i) =>
      `M${point(.91 - .8 * t, .11)}
       Q${point(.97 - .93 * t, -.1)}
        ${point(1.32 - 1.5 * t, -overhead * (.74 + .22 * Math.cos(i * 1.9)))}`);

    strands(".wave-bottom", 12, 32, (t, i) =>
      `M${point(.87 + .04 * t, .84)}
       C${point(.69, 1 + depth * (.21 + .62 * t))}
        ${point(.08 + .35 * t, 1 + depth * (.08 + .27 * t))}
        ${point(-.26 + .84 * t, 1 + depth * (.63 + .23 * t + .1 * Math.sin(i * 2)))}`);

    strands(".wave-lower-left", 5, 135, (t, i) => {
      const span = leftRoom * (.53 + .08 * Math.sin(i * 2.3));
      return `M${point(.42, .89 + .09 * t)}
              Q${point(.015, .915 + (.09 + .24 * depth) * t)}
               ${point(-span * (1 - t) - .22 * t, 1 + depth * (.22 + .29 * t))}`;
    });

    // Trim each arc along its curve so neighbouring tips never cross.
    strands(".wave-left", 21, 190, (t, i) => {
      const length = .76 + .22 * Math.cos(i * 1.9);
      const span = (.13 + leftRoom) * length;
      const base = .20 + .7 * t;
      const tip = base + (.8 * t - .49) * length ** 2;
      return `M${point(.13, base)}
              Q${point(.13 - span / 2, base)} ${point(.13 - span, tip)}`;
    });

    // Short detached accents trace the spray, then disappear completely.
    strands(".wave-spray", 42, 0, (_, i) => {
      const u = (i % 11) / 10;
      const arc = .5 + .5 * Math.sin(i * 3.8);
      switch (i % 6) {
        case 0:
        case 1:
          return `M${point(1.005, .80)} Q${point(1 + room * (.3 + arc), .66)} ${point(1 + room * (.5 + u * .5), -.12 + .8 * u)}`;
        case 2:
          return `M${point(.88, .945)} Q${point(.69, 1.04)} ${point(.11 + .6 * u, 1 + depth * (.57 + .42 * arc))}`;
        case 3:
          return `M${point(.91, .94)} Q${point(1.12, .99)} ${point(1.2 + u * .47, 1 + depth * (.45 + .48 * arc))}`;
        case 4:
          return `M${point(.15 + .72 * u, .05)} Q${point(.01 + u, -.12)} ${point(-.29 + 1.59 * u, -overhead * (.6 + arc * .4))}`;
        default:
          return `M${point(.05, .28 + .58 * u)} Q${point(-.19, .16 + .71 * u)} ${point(-leftRoom * (.55 + .45 * arc), -.12 + 1.4 * u)}`;
      }
    });
  }

  // All incoming strokes finish together. Trigger the tilt on that frame.
  svg.querySelector(".wave-in").addEventListener("animationend", () => {
    art.classList.add("is-hit");
  }, { once: true });

  layout();
  const resize = new ResizeObserver(layout);
  resize.observe(hero);
  resize.observe(art);
  resize.observe(intro);
  resize.observe(platform);

  // Let the wave deform briefly after impact, then settle.
  const start = performance.now();
  function animate(now) {
    const time = now - start;
    const age = Math.max(0, time - impactTime);
    if (reducedMotion.matches || age > 950) {
      drawStream(0, 0);
      if (!reducedMotion.matches) hero.classList.add("waves-settled");
      return;
    }

    const pulse = age / 78;
    const pressure = pulse * Math.exp(1 - pulse);
    const fade = Math.exp(-age / 180);
    const roll = .025 * Math.sin(time / 112) + .013 * Math.sin(time / 67);
    drawStream(roll * fade, pressure);
    requestAnimationFrame(animate);
  }
  if (!reducedMotion.matches) requestAnimationFrame(animate);
})();
