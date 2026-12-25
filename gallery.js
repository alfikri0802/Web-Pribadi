export const projects = [
  {
    name: "Chinese Stars",
    category: "Galeri profil",
    description:
      "Pengunjung bisa mengenal aktor dan aktris Tiongkok lewat foto, nama dalam aksara Mandarin, dan profil singkat.",
    image: "./assets/portfolio/chinese-stars.jpg",
  },
  {
    name: "Datwon Betta",
    category: "Katalog produk",
    description:
      "Pembeli bisa melihat koleksi ikan cupang, membandingkan harga, dan menghubungi penjual lewat WhatsApp.",
    image: "./assets/portfolio/datwon-betta.jpg",
  },
  {
    name: "Katalog Drama Korea",
    category: "Direktori tontonan",
    description:
      "Penonton bisa menyaring drama berdasarkan platform dan genre, membaca sinopsis, lalu menyimpan pilihan ke daftar tontonan.",
    image: "./assets/portfolio/katalog-drama.jpg",
  },
];

export function createGallery(view, reduced) {
  const prev = document.querySelector("#previous");
  const next = document.querySelector("#next");
  const counter = document.querySelector("#counter");
  const track = document.createElement("div");
  track.className = "track";
  view.append(track);
  const slides = projects.map(({ name, category, description, image }) => {
    const slide = document.createElement("figure");
    slide.setAttribute("aria-label", name);
    const caption = document.createElement("figcaption");
    const label = document.createElement("span");
    const title = document.createElement("strong");
    const summary = document.createElement("p");
    label.textContent = category;
    title.textContent = name;
    summary.textContent = description;
    caption.append(label, title, summary);
    slide.append(caption);

    if (image) {
      const link = document.createElement("a");
      link.href = image;
      link.target = "_blank";
      link.rel = "noopener";
      link.setAttribute("aria-label", "Buka gambar penuh " + name);
      const preview = new Image();
      preview.loading = "lazy";
      preview.alt = "Tangkapan layar " + name;
      preview.draggable = false;
      preview.onerror = () => link.remove();
      preview.src = image;
      link.append(preview);
      slide.append(link);
    }
    track.append(slide);
    return slide;
  });
  let current = 0;
  function select(index, animate = true) {
    current = Math.max(0, Math.min(index, slides.length - 1));
    // Preserve keyboard navigation when the focused control becomes disabled.
    const focused = document.activeElement;
    if (
      (current === 0 && focused === prev) ||
      (current === slides.length - 1 && focused === next) ||
      (view.contains(focused) &&
        !slides[current].contains(focused) &&
        focused !== view)
    ) {
      view.focus({ preventScroll: true });
    }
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
    if (dragged && e.detail) e.preventDefault();
  };
  return {
    reset() {
      select(0, false);
    },
  };
}
