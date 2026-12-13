const downloadButton = document.querySelector('[aria-controls="download-note"]');
const downloadNote = document.getElementById("download-note");
downloadButton.addEventListener("click", () => {
  downloadNote.hidden = !downloadNote.hidden;
  downloadButton.setAttribute("aria-expanded", String(!downloadNote.hidden));
});

const year = document.querySelector("footer time");
year.dateTime = year.textContent = String(new Date().getFullYear());

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const viewer = document.querySelector(".viewer");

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

if (!reducedMotion.matches && "IntersectionObserver" in window) {
  // Measure the screenshot before it moves, independently of the caption height.
  function reveal(preview) {
    observer.unobserve(preview);
    preview.closest(".feature").classList.replace("waiting", "revealed");
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.intersectionRatio >= .5) reveal(entry.target);
    }
  }, { threshold: .5 });

  for (const preview of document.querySelectorAll(".preview")) {
    preview.closest(".feature").classList.add("waiting");
    preview.addEventListener("focus", () => reveal(preview), { once: true });
    observer.observe(preview);
  }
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
