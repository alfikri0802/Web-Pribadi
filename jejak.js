const moments = [
  {
    category: "trading",
    photo: "1_trading_finansial.jpg",
    alt: "Grafik harga, ponsel, dan buku di meja belajar",
    badge: "Trading & Kemandirian",
    icon: "M2 17l6-6 4 4 9-10m-6 0h6v6",
    title: "Proses & Disiplin Mandiri",
    event: "Eksperimen & Analisis",
    text: "Saya belajar membaca pola harga, membatasi risiko, dan mencatat alasan di balik setiap keputusan.",
    tags: "Support & Resistance · Jurnal Trading",
    accent: "#f4a448",
  },
  {
    category: "esports",
    photo: "2_esports_individu.jpg",
    alt: "Piala dan penghargaan juara kedua kompetisi esports",
    badge: "Esports · 2nd Place",
    icon: "M6 3h12v5c0 10-12 10-12 0zM6 5H2q0 7 6 7m10-7h4q0 7-6 7m-4 3v5m-5 1h10",
    title: "Kompetisi & Fokus Individu",
    event: "Tournament Season 3",
    text: "Meraih juara kedua di turnamen Free Fire mengajarkan saya untuk tetap tenang saat harus mengambil keputusan cepat.",
    tags: "Free Fire · Kompetisi Taktis",
    accent: "#f5c454",
  },
  {
    category: "sport",
    photo: "3_olahraga_komunitas.jpg",
    alt: "Penyerahan penghargaan di lapangan sepak bola",
    badge: "Olahraga & Tim",
    icon: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 7l5 4-2 5H9l-2-5zM12 7V2M7 11 2 9m15 2 5-2M9 16l-3 4m9-4 3 4",
    title: "Semangat di Lapangan Hijau",
    event: "Turnamen Komunitas",
    text: "Di lapangan, saya belajar kapan harus membawa bola sendiri dan kapan harus percaya pada rekan satu tim.",
    tags: "Sepak Bola · Juara Komunitas",
    accent: "#78c4ff",
  },
  {
    category: "esports",
    photo: "4_esports_tim.jpg",
    alt: "Tim esports berfoto bersama setelah turnamen",
    badge: "Teamwork & Solidaritas",
    icon: "M11 11a4 4 0 1 0-.01 0ZM3 21v-2c0-7 15-7 15 0v2M17 4q6 3 0 7m2 4q3 1 3 6",
    title: "Kemenangan Bersama Tim",
    event: "Esports Tournament",
    text: "Kemenangan ini kami raih bersama. Setiap anggota tim punya peran, dari membaca situasi sampai memberi aba-aba.",
    tags: "Tim Esports · Sinergi & Koordinasi",
    accent: "#ff857b",
  },
];

function cardFor(moment) {
  const card = document.createElement("button");
  card.className = "moment";
  card.style.setProperty("--accent", moment.accent);
  card.setAttribute("aria-label", "Buka foto " + moment.title);
  card.innerHTML = `
    <span class="moment-image"><img src="./assets/jejak/${moment.photo}" alt="${moment.alt}"></span>
    <span class="moment-body">
      <span class="moment-badge"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${moment.icon}"/></svg>${moment.badge}</span>
      <strong>${moment.title}</strong>
      <span class="moment-tag">${moment.event}</span>
      <span class="moment-copy">${moment.text}</span>
      <span class="moment-tag">${moment.tags}</span>
      <span class="moment-open">Lihat Detail <span aria-hidden="true">→</span></span>
    </span>`;
  return card;
}

// Match the cropped thumbnail and the uncropped photo with one moving image.
// The clip opens as the image scales, preserving its aspect ratio throughout.
function travel(root, thumb, photo, opening) {
  const from = thumb.getBoundingClientRect();
  const to = photo.getBoundingClientRect();
  const ratio = thumb.naturalWidth / thumb.naturalHeight;
  if (!ratio || !from.width || !to.width) return;
  const width = Math.min(to.width, to.height * ratio);
  const height = width / ratio;
  const scale = Math.max(from.width / width, from.height / height);
  const dx = (width - from.width / scale) / 2;
  const dy = (height - from.height / scale) / 2;
  const moving = photo.cloneNode();
  moving.className = "moving-photo";
  moving.setAttribute("aria-hidden", "true");
  moving.style.width = width + "px";
  moving.style.height = height + "px";
  root.append(moving);
  const frame = (rect, zoom, clipPath) => ({
    transform: `translate(${rect.x + rect.width / 2}px,${rect.y + rect.height / 2}px) translate(-50%,-50%) scale(${zoom})`,
    clipPath,
  });
  return moving.animate(
    [
      frame(from, scale, `inset(${dy}px ${dx}px round ${10 / scale}px)`),
      frame(to, 1, "inset(0px 0px round 0px)"),
    ],
    {
      direction: opening ? "normal" : "reverse",
      duration: opening ? 510 : 390,
      easing: "cubic-bezier(.22,.75,.17,1)",
    },
  );
}

export function createJourney(root, reduced, leave) {
  const find = (selector) => root.querySelector(selector);
  const journal = find(".journal");
  const scroll = find(".journal-scroll");
  const grid = find(".moments");
  const viewer = find(".photo-view");
  const stack = find(".photo-stack");
  const back = find(".back-photos");
  const prev = find(".prev-photo");
  const next = find(".next-photo");
  const filters = [...root.querySelectorAll("[data-filter]")];
  let cards = [],
    current = -1,
    opened,
    route,
    transitioning = false;

  function filter(button) {
    filters.forEach((b) => b.setAttribute("aria-pressed", b === button));
    cards = moments
      .filter((m) => ["all", m.category].includes(button.dataset.filter))
      .map((moment, i) => {
        const card = cardFor(moment);
        card.style.setProperty("--order", i);
        card.onclick = () => showPhoto(i);
        return card;
      });
    grid.replaceChildren(...cards);
    scroll.scrollTop = 0;
  }
  filters.forEach((b) => (b.onclick = () => filter(b)));
  root.querySelectorAll("[data-stop]").forEach(
    (b) =>
      (b.onclick = () => {
        route = Number(b.dataset.stop);
        root.close();
      }),
  );
  find('[aria-current="page"]').onclick = () => filter(filters[0]);

  function updateStack() {
    if (viewer.hidden || !stack.clientHeight) return;
    const progress = stack.scrollTop / stack.clientHeight;
    const index = Math.min(cards.length - 1, Math.max(0, Math.round(progress)));
    // Keep the snap targets fixed. Only the inner sheets move so the
    // browser can always find the previous page when scrolling backwards.
    if (!reduced) {
      Array.from(stack.children).forEach((page, i) => {
        const sheet = page.firstElementChild;
        const overlap = Math.max(0, Math.min(1, progress - i));
        sheet.style.transform = `translateY(${overlap * 100}%) scale(${1 - overlap * 0.09})`;
        sheet.style.opacity = 1 - overlap;
      });
    }
    if (index === current) return;
    current = index;
    Array.from(stack.children).forEach((page, i) =>
      page.setAttribute("aria-hidden", i !== index),
    );
    const card = cards[index];
    find(".photo-count").textContent = `0${index + 1} / 0${cards.length}`;
    find(".photo-title").textContent = card.querySelector("strong").textContent;
    find(".photo-description").textContent =
      card.querySelector(".moment-copy").textContent;
    find(".photo-category").textContent =
      card.querySelector(".moment-badge").textContent;
    viewer.style.setProperty(
      "--accent",
      card.style.getPropertyValue("--accent"),
    );
    if (
      (document.activeElement === prev && index === 0) ||
      (document.activeElement === next && index === cards.length - 1)
    )
      stack.focus({ preventScroll: true });
    prev.disabled = index === 0;
    next.disabled = index === cards.length - 1;
    prev.hidden = next.hidden = cards.length === 1;
  }

  async function morph(index, opening) {
    if (reduced || !root.animate) return;
    const thumb = cards[index].querySelector("img");
    const photo = stack.children[index].querySelector("img");
    const animation = travel(root, thumb, photo, opening);
    if (!animation) return;
    transitioning = true;
    stack.inert = true;
    thumb.style.visibility = photo.style.visibility = "hidden";
    const fade = viewer.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: opening ? 510 : 390,
      direction: opening ? "normal" : "reverse",
      fill: "both",
    });
    try {
      await animation.finished;
    } finally {
      fade.cancel();
      animation.effect.target.remove();
      thumb.style.visibility = photo.style.visibility = "";
      stack.inert = false;
      transitioning = false;
    }
  }

  async function showPhoto(index) {
    opened = index;
    stack.replaceChildren(
      ...cards.map((card) => {
        const page = document.createElement("div");
        const sheet = document.createElement("div");
        sheet.className = "photo-sheet";
        sheet.style.setProperty(
          "--accent",
          card.style.getPropertyValue("--accent"),
        );
        sheet.append(card.querySelector("img").cloneNode());
        page.append(sheet);
        return page;
      }),
    );
    journal.inert = true;
    viewer.hidden = false;
    current = -1;
    stack.scrollTop = index * stack.clientHeight;
    updateStack();
    back.focus({ preventScroll: true });
    await morph(index, true);
  }
  async function closePhoto() {
    if (transitioning || viewer.hidden) return;
    const index = current;
    const card = cards[index];
    stack.scrollTop = index * stack.clientHeight;
    updateStack();
    if (index !== opened) {
      // A different photo may have been selected in the stack.
      grid.classList.add("locating");
      const top =
        card.getBoundingClientRect().top - scroll.getBoundingClientRect().top;
      scroll.scrollTop +=
        top - Math.max(60, (scroll.clientHeight - card.offsetHeight) / 2);
      grid.classList.remove("locating");
    }
    await morph(index, false);
    viewer.hidden = true;
    stack.replaceChildren();
    journal.inert = false;
    card.focus({ preventScroll: true });
  }
  function step(delta) {
    if (!transitioning)
      stack.scrollTo({
        top: (current + delta) * stack.clientHeight,
        behavior: reduced ? "instant" : "smooth",
      });
  }
  stack.onscroll = updateStack;
  prev.onclick = () => step(-1);
  next.onclick = () => step(1);
  back.onclick = closePhoto;
  root.onkeydown = (e) => {
    if (viewer.hidden) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closePhoto();
    } else if (
      ["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown"].includes(e.key)
    ) {
      e.preventDefault();
      step(e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 1);
    }
  };
  root.oncancel = (e) => {
    if (!viewer.hidden) {
      e.preventDefault();
      closePhoto();
    }
  };
  root.onclose = () => {
    viewer.hidden = true;
    journal.inert = false;
    stack.replaceChildren();
    leave(route);
  };
  return () => {
    route = null;
    root.showModal();
    filter(filters[0]);
    scroll.focus({ preventScroll: true });
  };
}
