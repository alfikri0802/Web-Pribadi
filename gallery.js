// Add the original screenshot paths here once they are supplied.
const projects = [
  { name: "Website 01", image: null },
  { name: "Website 02", image: null },
  { name: "Website 03", image: null },
];

export function createGallery(view, reduced) {
  const prev = document.querySelector("#previous");
  const next = document.querySelector("#next");
  const counter = document.querySelector("#counter");
  const track = document.createElement("div");
  track.className = "track";
  view.append(track);
  const slides = projects.map(({ name, image }) => {
    const slide = document.createElement("figure");
    slide.setAttribute("aria-label", name);
    if (image) {
      const link = document.createElement("a");
      link.href = image;
      link.target = "_blank";
      link.rel = "noopener";
      const preview = new Image();
      preview.loading = "lazy";
      preview.src = image;
      preview.alt = name;
      preview.draggable = false;
      link.append(preview);
      slide.append(link);
    } else {
      const caption = document.createElement("figcaption");
      const title = document.createElement("strong");
      title.textContent = name;
      caption.append(title, "Pratinjau menyusul");
      slide.append(caption);
    }
    track.append(slide);
    return slide;
  });
  let current = 0;
  function select(index, animate = true) {
    current = Math.max(0, Math.min(index, slides.length - 1));
    prev.disabled = current === 0;
    next.disabled = current === slides.length - 1;
    slides.forEach((s, i) => (s.inert = i !== current));
    counter.textContent = current + 1 + " / " + slides.length;
    track.style.transitionDuration = reduced || !animate ? "0s" : ".46s";
    track.style.transform = "translateX(" + -100 * current + "%)";
  }
  prev.onclick = () => select(current - 1);
  next.onclick = () => select(current + 1);
  view.closest("dialog").addEventListener("keydown", (e) => {
    if (!view.clientWidth) return;
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      select(current + (e.key === "ArrowRight" ? 1 : -1));
    }
  });
  // Treat a trackpad's momentum as part of the same gesture.
  let pause,
    delta = 0,
    locked = false;
  view.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      clearTimeout(pause);
      pause = setTimeout(() => {
        locked = false;
        delta = 0;
      }, 170);
      if (locked) return;
      const amount =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      delta += amount * (e.deltaMode ? 20 : 1);
      if (Math.abs(delta) >= 22) {
        select(current + Math.sign(delta));
        locked = true;
      }
    },
    { passive: false },
  );
  let start,
    dragged = false;
  view.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    start = e.clientX;
    dragged = false;
  };
  view.onpointermove = (e) => {
    if (start == null || !e.isPrimary) return;
    const offset = e.clientX - start;
    if (Math.abs(offset) > 7) {
      dragged = true;
      view.setPointerCapture(e.pointerId);
      if (!reduced) {
        track.style.transitionDuration = "0s";
        track.style.transform =
          "translateX(calc(" + -current * 100 + "% + " + offset + "px))";
      }
    }
  };
  view.onpointerup = (e) => {
    if (start == null || !e.isPrimary) return;
    const offset = start - e.clientX;
    start = null;
    select(current + (Math.abs(offset) > 30 ? Math.sign(offset) : 0));
  };
  view.onpointercancel = () => {
    start = null;
    select(current);
  };
  view.onclick = (e) => {
    if (dragged) e.preventDefault();
  };
  return {
    reset() {
      select(0, false);
    },
  };
}
