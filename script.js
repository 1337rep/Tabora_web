const year = document.querySelector("footer time");
year.dateTime = year.textContent = String(new Date().getFullYear());

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const viewer = document.querySelector(".viewer");
const download = document.getElementById("download");
const description = document.getElementById("description");
const firstFeature = description.querySelector(".feature");

// Keep native fragment navigation and leave the first feature fully in view on short screens.
function alignAnchors() {
  const height = document.documentElement.clientHeight;
  const first = firstFeature.getBoundingClientRect();
  const inset = first.top - description.getBoundingClientRect().top;
  const space = Math.max(0, (height - first.height) / 2);
  const offset = (height - download.getBoundingClientRect().height) / 2;
  download.style.scrollMarginTop = `${offset}px`;
  description.style.scrollMarginTop = `${Math.min(0, space - inset)}px`;
}

alignAnchors();
window.addEventListener("resize", alignAnchors);
const layoutObserver = new ResizeObserver(alignAnchors);
layoutObserver.observe(firstFeature);
layoutObserver.observe(download);

const shine = document.getElementById("button-shine");
for (const button of document.querySelectorAll(".button")) {
  button.append(shine.content.cloneNode(true));
}

function setupDownloadWaves() {
  const waves = document.querySelector(".download-waves");
  const svg = waves.querySelector("svg");
  // Upper and lower crests and troughs, from right to left. The middle dips below the button.
  const points = [
    [1700, 94, 1680, 155], [1540, 24, 1490, 89], [1350, 87, 1305, 147],
    [1180, 39, 1152, 98], [984, 113, 958, 158], [810, 85, 773, 127],
    [648, 108, 604, 155], [476, 38, 428, 100], [302, 81, 242, 144],
    [98, 15, 58, 90], [-92, 96, -126, 158]
  ];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const path = document.createElementNS(svg.namespaceURI, "path");
    const curve = points.map(([x, y, endX, endY]) => [x + (endX - x) * t, y + (endY - y) * t]);
    let [x, y] = curve.shift();
    let d = `M${x} ${y}`;
    for (const [nextX, nextY] of curve) {
      const reach = (x - nextX) * .43;
      d += ` C${x - reach} ${y} ${nextX + reach} ${nextY} ${nextX} ${nextY}`;
      x = nextX;
      y = nextY;
    }
    path.setAttribute("d", d);
    path.setAttribute("pathLength", "1");
    path.style.setProperty("--lag", i * 15 + "ms");
    svg.append(path);
  }

  svg.lastElementChild.addEventListener("animationend", () => {
    download.classList.replace("revealed", "waves-settled");
  }, { once: true });
}

setupDownloadWaves();

// Smooth discrete mouse-wheel steps. Leave touch, fine trackpad movement and zoom native.
function smoothWheel() {
  let frame = 0;
  let position, target, lastTime;

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function tick(now) {
    const elapsed = Math.max(0, now - lastTime);
    lastTime = now;
    position += (target - position) * (1 - Math.exp(-elapsed / 80));
    if (Math.abs(target - position) < .5) position = target;
    window.scrollTo({ top: position, behavior: "instant" });
    frame = position === target ? 0 : requestAnimationFrame(tick);
  }

  window.addEventListener("wheel", event => {
    const { deltaY, deltaX, deltaMode } = event;
    const fineInput = deltaMode === WheelEvent.DOM_DELTA_PIXEL && Math.abs(deltaY) < 40;
    if (reducedMotion.matches || viewer.open || event.defaultPrevented || !event.cancelable ||
        event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
        fineInput || Math.abs(deltaX) >= Math.abs(deltaY)) {
      stop();
      return;
    }

    event.preventDefault();
    const unit = deltaMode === WheelEvent.DOM_DELTA_LINE ? 32 :
      deltaMode === WheelEvent.DOM_DELTA_PAGE ? innerHeight : 1;
    const maxY = document.documentElement.scrollHeight - innerHeight;
    if (!frame) {
      target = position = window.scrollY;
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    }
    if ((target - position) * deltaY < 0) target = position;
    target = Math.max(0, Math.min(maxY, target + deltaY * unit));
  }, { passive: false });

  for (const type of ["pointerdown", "touchstart", "keydown", "resize", "hashchange"]) {
    window.addEventListener(type, stop, { passive: true });
  }
  reducedMotion.addEventListener("change", stop);
}

smoothWheel();

if (!reducedMotion.matches) {
  const pending = new Map();

  function reveal(section) {
    pending.delete(section);
    section.classList.replace("waiting", "revealed");
    if (!pending.size) {
      window.removeEventListener("scroll", checkVisibility);
      window.removeEventListener("resize", checkVisibility);
    }
  }

  function checkVisibility() {
    const viewport = document.documentElement.clientHeight;
    for (const [section, lastCenter] of pending) {
      const { top, bottom, height } = section.getBoundingClientRect();
      const visible = Math.min(bottom, viewport) - Math.max(top, 0);
      const center = (top + bottom - viewport) / 2;
      // A fast scroll can cross the entire fully visible range between frames.
      const crossed = lastCenter !== null && lastCenter * center < 0;
      if (visible >= Math.min(height, viewport) - 1 || (visible > 0 && crossed)) {
        reveal(section);
      } else {
        pending.set(section, center);
      }
    }
  }

  for (const section of document.querySelectorAll(".feature, .download")) {
    section.classList.add("waiting");
    pending.set(section, null);
    section.querySelector(".preview")?.addEventListener("focus", () => reveal(section), { once: true });
  }
  window.addEventListener("scroll", checkVisibility, { passive: true });
  window.addEventListener("resize", checkVisibility);
  checkVisibility();
}

// Keep native summary keyboard handling and reverse the animation on a second click.
for (const item of document.querySelectorAll("details")) {
  const answer = item.querySelector(".answer");
  let animation;

  item.querySelector("summary").addEventListener("click", event => {
    if (reducedMotion.matches || !answer.animate) return;
    event.preventDefault();
    if (animation) {
      animation.reverse();
      return;
    }

    const opening = !item.open;
    item.open = true;
    const height = answer.scrollHeight + "px";
    animation = answer.animate(
      { height: opening ? ["0px", height] : [height, "0px"] },
      { duration: 340, easing: "cubic-bezier(.22,.7,.25,1)" }
    );
    animation.onfinish = () => {
      item.open = animation.playbackRate > 0 ? opening : !opening;
      animation = null;
    };
  });
}

if (viewer.showModal) {
  const image = viewer.querySelector("img");
  for (const preview of document.querySelectorAll(".preview")) {
    preview.setAttribute("aria-haspopup", "dialog");
    preview.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      image.src = preview.href;
      image.alt = preview.querySelector("img").alt;
      viewer.showModal();
    });
  }
  const zoom = viewer.querySelector(".viewer-zoom");
  function setZoom(enabled) {
    viewer.classList.toggle("zoomed", enabled);
    zoom.setAttribute("aria-pressed", String(enabled));
  }
  zoom.addEventListener("click", () => setZoom(!viewer.classList.contains("zoomed")));
  image.addEventListener("click", () => {
    if (zoom.offsetWidth) zoom.click();
  });
  viewer.addEventListener("close", () => setZoom(false));
  viewer.querySelector(".viewer-close").addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", event => {
    if (event.target === viewer) viewer.close();
  });
}
