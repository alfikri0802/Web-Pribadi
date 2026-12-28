import {
  exterior,
  flight,
  tourStart,
  entryEnd,
  entryStops,
} from "./approach.js";
import { createJourney } from "./jejak.js";
import { createGallery, projects } from "./gallery.js";
const $ = (s) => document.querySelector(s);
const pins = [...document.querySelectorAll(".pins button")];
const icons = {
  external: "M5 19 19 5M6 5h13v13",
  bolt: "M14 2 3 14h8l-1 8 11-12h-8z",
  rocket:
    "M8 12C11 5 16 2 22 2c0 6-3 11-10 14zM10 8H6l-4 5 6-1M16 14v4l-5 4 1-6M6 15c-3 0-4 4-4 7 3-1 7-1 7-4zM18 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  shovel:
    "m10 14 7-7m-2-2 4 4c2-2 3-4 3-7-3 0-5 1-7 3zM7 10l7 7-4 4c-2 1-5 1-8 1 0-3 0-6 1-8z",
  risk: "M10 20H5a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v4M6 13l4-4 2 2 4-5M17 12l5 2v2c0 3-2 5-5 6-3-1-5-3-5-6v-2z",
  checklist:
    "M6 2h12q3 0 3 3v14q0 3-3 3H6q-3 0-3-3V5q0-3 3-3zM7 7l1 1 2-2m-3 6 1 1 2-2m-3 6 1 1 2-2M13 7h4m-4 5h4m-4 5h4",
  users:
    "M14 7a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0M2 21v-2q0-5 5-5h5q5 0 5 5v2M17 3a4 4 0 0 1 0 8m2 4q3 1 3 5v1",
  handshake:
    "M4 7H1v10h3zM20 7h3v10h-3zM4 8l4-2 4 1m8 1-5-2-7 5q1 3 5 0l6 5-4 4-6-1-5-4m13 3-3-2m6-1-1 1",
  download: "M12 2v13m-6-6 6 6 6-6M3 15v4q0 2 2 2h14q2 0 2-2v-4",
  whatsapp:
    "M3.7 17.3a10 10 0 1 1 3 3L2 22zM8 7c-3 3 6 12 9 9l.6-1.6-3-1.5-1.3 1.2a9 9 0 0 1-3.4-3.4l1.2-1.3-1.5-3z",
  file: "M5 2h9l5 5v15H5zM14 2v6h5M9 12h6M9 16h5",
  code: "M7 6l-6 6 6 6m10-12 6 6-6 6M14 3l-4 18",
  chat: "M4 17a10 10 0 1 1 4 4L2 22zM8 12h.5m3.5 0h.5m3.5 0h.5",
  mail: "M2 5h20v14H2zM2 6l10 7 10-7",
  reset: "M3 4v6h6M3 10a9 9 0 1 1 2 8",
  orbit:
    "M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 13a10 6 -35 1 0 20-2M22 11a10 6 -35 1 0-20 2",
  mouse: "M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0zM12 7v4",
  settings:
    "M3 7h4m5 0h9M3 17h9m5 0h4M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M17 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0",
  close: "M5 5l14 14M5 19 19 5",
  copy: "M8 8h13v13H8zM4 16H2V2h14v2",
};
document
  .querySelectorAll("[data-icon]")
  .forEach((el) =>
    el.insertAdjacentHTML(
      "afterbegin",
      `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[el.dataset.icon]}"/></svg>`,
    ),
  );

const email = $("#email").textContent.trim();
const copyButtons = document.querySelectorAll("[data-copy]");
for (const button of copyButtons) {
  button.onclick = async () => {
    const label = button.querySelector("span");
    try {
      await navigator.clipboard.writeText(email);
      label.textContent = "Tersalin ✓";
    } catch {
      const address = $("#email");
      address.scrollIntoView({ block: "center" });
      const range = document.createRange();
      range.selectNodeContents(address);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      label.textContent = "Salin alamat yang dipilih";
    }
  };
}

const log = $("#history"),
  input = $("#cmd");
const responses = new Map([
  [
    "help",
    "Pilih atau ketik perintah: tentang, proyek, kontak, tema [siang|golden_hour|malam], clear.",
  ],
  [
    "about",
    Array.from(
      document.querySelectorAll("#about h2, #about h3, #about em, #about p"),
      (el) => el.textContent.trim().replace(/\s+/g, " "),
    ).join("\n"),
  ],
  [
    "projects",
    projects
      .map(({ name, category }, i) => `${i + 1}. ${name} — ${category}`)
      .join("\n"),
  ],
  ["contact", [email, $("#whatsapp").href, $("#github").href].join("\n")],
  ["clear", ""],
]);
function run(command) {
  command =
    { tentang: "about", proyek: "projects", kontak: "contact" }[command] ||
    command;
  if (command.startsWith("tema ")) {
    const id = command.slice(5);
    if (["siang", "golden_hour", "malam"].includes(id)) {
      $("#theme").value = id;
      $("#theme").dispatchEvent(new Event("change"));
      responses.set(command, "Suasana diubah.");
    }
  }
  if (command === "clear") {
    log.replaceChildren();
    return;
  }
  const responseStart = log.scrollHeight;
  log.append(
    "alfikri:~$ " +
      command +
      "\n" +
      (responses.get(command) ?? "Perintah tidak dikenal. Ketik help."),
  );
  if (command === "projects") {
    const a = document.createElement("button");
    a.textContent = "Buka galeri →";
    a.onclick = () => panel(1);
    log.append(a);
  }
  log.append("\n");
  log.scrollTop = command === "about" ? responseStart : log.scrollHeight;
}
for (const name of responses.keys()) {
  const b = document.createElement("button");
  b.textContent = name;
  b.onclick = () => run(name);
  $("#commands").append(b);
}
$("#terminal form").onsubmit = (e) => {
  e.preventDefault();
  run(input.value.trim().toLowerCase());
  input.value = "";
};
const dialog = $("#panel");
const journey = $("#journey");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const menu = $("#areas");
let focus = () => {},
  pending,
  selected = -1;
function toggle(show) {
  menu.hidden = !show;
  $("#menu").setAttribute("aria-expanded", show);
}
$("#menu").onclick = () => toggle(menu.hidden);
function closeFocus() {
  pending = null;
  selected = -1;
  focus(-1);
}
// Search and portfolio share the monitor. The phone owns the contact screen.
function panel(objectId, zoom = false) {
  toggle(false);
  const search = objectId === 5;
  const id = search ? 1 : objectId;
  const article = search
    ? "google"
    : ["about", "portfolio", "contacts", "journey", "terminal"][id];
  function show() {
    if (article === "journey") {
      openJourney();
      return;
    }
    $("#title").textContent = search
      ? "Google"
      : id === 4
        ? "Terminal"
        : pins[id].textContent;
    document
      .querySelectorAll("article")
      .forEach((a) => (a.hidden = a.id !== article));
    dialog.classList.toggle("console", zoom && id === 1);
    const info = article === "about" || article === "contacts";
    dialog.classList.toggle("info", info);
    dialog.classList.toggle("contact", article === "contacts");
    $("#title").hidden = info;
    dialog.setAttribute(
      "aria-labelledby",
      info ? article + "-heading" : "title",
    );
    dialog.classList.toggle("gallery", article === "portfolio");

    if (article === "contacts") {
      for (const button of copyButtons)
        button.querySelector("span").textContent = "Salin Email";
    }
    if (!dialog.open) dialog.showModal();
    if (article === "portfolio") {
      gallery.reset();
      $("#slides").focus({ preventScroll: true });
    } else if (search) $("#google input").focus({ preventScroll: true });
    else if (article === "terminal") {
      run("clear");
      run("help");
      input.value = "";
      input.focus({ preventScroll: true });
    } else $("#close").focus({ preventScroll: true });
    dialog.scrollTop = 0;
  }
  if (zoom && !document.body.classList.contains("static")) {
    selected = id;
    if (dialog.open) {
      show();
      return;
    }
    pending = show;
    focus(selected);
  } else {
    if (!journey.open) closeFocus();
    show();
  }
}
let navigate;
const openJourney = createJourney(journey, reduced, (stop) => {
  closeFocus();
  if (stop != null) navigate?.(stop);
});
const gallery = createGallery($("#slides"), reduced);
$("#find").onclick = () => panel(5);
$("#open-search").onclick = () => panel(5, selected === 1);
$("#open-gallery").onclick = () => panel(1, selected === 1);
document
  .querySelectorAll("[data-id]")
  .forEach((b) => (b.onclick = () => panel(+b.dataset.id, pins.includes(b))));
$("#close").onclick = () => dialog.close();
dialog.onclick = (e) => {
  const r = dialog.getBoundingClientRect();
  if (
    e.clientX < r.left ||
    e.clientX > r.right ||
    e.clientY < r.top ||
    e.clientY > r.bottom
  )
    dialog.close();
};
dialog.onclose = () => {
  if (!journey.open) closeFocus();
};
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !dialog.open && !journey.open) {
    toggle(false);
    closeFocus();
  }
});
pins.forEach((b) => (b.hidden = true));
history.scrollRestoration = "manual";
scrollTo(0, 0);
async function loadThree() {
  let timer;
  try {
    // Do not leave visitors waiting on an unresponsive CDN.
    return await Promise.race([
      import("three"),
      new Promise((_, reject) => {
        timer = setTimeout(reject, 2500);
      }),
    ]);
  } catch {
    return import("./assets/three/three.module.min.js");
  } finally {
    clearTimeout(timer);
  }
}
try {
  const field = new Image();
  field.src = "./assets/penumbra.webp";
  const facade = new Image();
  facade.src = "./assets/fasad.webp";
  const skyImage = new Image();
  skyImage.src = "./assets/panorama.webp";
  const [T, config, { build }, finishes] = await Promise.all([
    loadThree(),
    fetch("./ruangan.json").then((r) => r.json()),
    import("./room.js"),
    import("./materials.js").then(({ prepareFinishes }) => prepareFinishes()),
    skyImage.decode(),
    facade.decode().catch(() => {}),
    field.decode().catch(() => {}),
  ]);
  const sky = new T.Texture(skyImage);
  sky.needsUpdate = true;
  sky.colorSpace = T.SRGBColorSpace;
  $(".loading span").textContent = "Menyiapkan pencahayaan";
  await new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  );
  const atlas = field.naturalWidth ? new T.Texture(field) : null;
  if (atlas) {
    atlas.flipY = false;
    atlas.channel = 1;
    atlas.needsUpdate = true;
  }
  await init(T, config, sky, build, finishes, atlas, facade);
} catch (error) {
  console.warn("Mode statis", error);

  document.body.classList.add("static");
  $("canvas").hidden = true;
  $("#hint").textContent = "Mode statis";
}
async function init(T, config, sky, build, finishes, atlas, facade) {
  const canvas = $("canvas"),
    renderer = new T.WebGLRenderer({ canvas, antialias: true });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(46, 1, 0.018, 120);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMappingExposure = 0.94;
  const constrained =
    navigator.deviceMemory <= 4 ||
    navigator.hardwareConcurrency <= 4 ||
    matchMedia("(pointer: coarse)").matches;
  const model = build(
    T,
    scene,
    config,
    sky,
    renderer,
    finishes(T),
    atlas,
    constrained,
  );
  // Start compiling while the city is built. The room and its lights must
  // be visible here so Three.js prepares the same variants used on entry.
  scene.fog = model.fog;
  const indoorPrograms = renderer.compileAsync(scene, camera);
  let ready = false;
  // Load independently of the first frame. Preserve the image's proportions.
  function loadImage(src, material, ratio) {
    new T.TextureLoader().load(src, (photo) => {
      photo.colorSpace = T.SRGBColorSpace;
      const aspect = photo.image.width / photo.image.height;
      photo.repeat.set(
        Math.min(1, ratio / aspect),
        Math.min(1, aspect / ratio),
      );
      photo.offset.set((1 - photo.repeat.x) / 2, (1 - photo.repeat.y) / 2);
      photo.anisotropy = material.map.anisotropy;
      material.map.dispose();
      material.map = photo;
      if (ready) {
        renderer.initTexture(photo);
        if (model.room.visible) request();
      }
    });
  }
  if (config.meta.portraitImage)
    loadImage(config.meta.portraitImage, model.portrait, 0.8);
  loadImage("./assets/jejak/layar.jpg", model.laptopScreen, 1.6);
  const V = (a) => new T.Vector3(...a);
  const steps = config.waypoints;
  const stops = [
    ...entryStops,
    ...steps.map((s) => ({
      menuLabel: s.menuLabel,
      scrollProgress: entryEnd + (1 - entryEnd) * s.scrollProgress,
    })),
  ];
  // A 400 x 128 view of the actual office doubles as our warm-up pass.
  // At street distance its window occupies fewer pixels than this texture.
  $(".loading span").textContent = "Menyiapkan tur kantor";
  await indoorPrograms;
  const windowView = new T.WebGLRenderTarget(400, 128);
  const windowCamera = new T.PerspectiveCamera(5.55, 400 / 128, 0.1, 120);
  windowCamera.position.set(0, 1.6, -36.5);
  windowCamera.lookAt(0, 1.6, 0);
  renderer.setRenderTarget(windowView);
  renderer.render(scene, windowCamera);
  renderer.setRenderTarget(null);
  const updateExterior = exterior(
    T,
    scene,
    sky,
    config.meta.floorLevel,
    windowView.texture,
    facade,
  );
  // Compile the screen colour-space variants, including fog, before scrolling.
  renderer.setSize(8, 8, false);
  camera.position.set(0, 1.6, -16);
  camera.lookAt(0, 1.6, 0);
  renderer.render(scene, camera);
  // Avoid multisampling the entire 3D scene during slow swipes. Keep
  // normal canvas antialiasing at rest, including on low-memory phones.
  const travel =
    constrained &&
    !reduced &&
    renderer.getContext().getContextAttributes()?.antialias
      ? createTravelBuffer()
      : null;
  function createTravelBuffer() {
    const buffer = new T.WebGLRenderTarget(48, 32, {
      colorSpace: T.SRGBColorSpace,
    });
    const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const copy = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.MeshBasicMaterial({
        map: buffer.texture,
        toneMapped: false,
        depthWrite: false,
        depthTest: false,
      }),
    );
    // Warm both indoor and street shaders in the small target before
    // the first scroll, without changing the camera path.
    renderer.setRenderTarget(buffer);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    return (warmup = false) => {
      if (!warmup) buffer.setSize(canvas.width, canvas.height);
      renderer.setRenderTarget(buffer);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(copy, flat);
    };
  }
  ready = true;
  const enter = flight(T, steps[0].camera);
  const curve = (points) => new T.CatmullRomCurve3(points.map(V));
  const [a, b, c, d] = steps.map((s) => s.camera);
  // Midpoints keep the camera clear of the chairs and pass around the desk.
  const path = curve([
    a.position,
    [-1.8, 1.7, 2.43],
    b.position,
    [-0.14, 1.62, 1.65],
    c.position,
    d.curveVia,
    d.position,
  ]);
  const aim = curve([
    a.target,
    [-1, 1.15, -1.6],
    b.target,
    [-0.6, 1.14, -1.56],
    c.target,
    [1.8, 1, -1.15],
    d.target,
  ]);
  // Keep labels off the desktop titles and the laptop gallery.
  const pinPositions = [
    [0, 0, 0],
    [0.289, 0.102, 0.084],
    [0, 0.145, 0],
    [-0.065, 0.076, -0.015],
  ].map((delta, i) => model.anchors[i].clone().add(V(delta)));
  const dots = [];
  let lastStop = -1;
  let progress = tourStart,
    destination = tourStart,
    free = false,
    high = false,
    yaw = 0,
    pitch = 0,
    orbitX = 0,
    orbitY = 0,
    frame = 0,
    last,
    blend = 0,
    detail = 0;
  const clamp = T.MathUtils.clamp,
    smooth = (v, min, max) => T.MathUtils.smoothstep(v, min, max);
  function orbit(value) {
    free = value;
    document.body.classList.toggle("orbit", free);
    $("#orbit").setAttribute("aria-pressed", free);
    $("#hint").textContent = free ? "Seret untuk memutar" : "Gulir untuk tur ↓";
    if (!free) yaw = pitch = 0;
    request();
  }
  // Map the full scroll range to the camera path from floor 1 onward.
  let scrollRange = 1;
  function scrollToProgress(t) {
    scrollTo(0, ((t - tourStart) / (1 - tourStart)) * scrollRange);
  }
  function go(i) {
    toggle(false);
    orbit(false);
    closeFocus();
    scrollToProgress(stops[i].scrollProgress);
  }
  navigate = go;
  stops.forEach((s, i) => {
    for (const area of ["#places", "#dots"]) {
      const button = document.createElement("button");
      button.setAttribute("aria-label", s.menuLabel);
      if (area === "#places")
        button.textContent =
          String(i + 1).padStart(2, "0") + "   " + s.menuLabel;
      else dots.push(button);
      button.onclick = () => go(i);
      $(area).append(button);
    }
  });
  $("#reset").onclick = () => go(0);
  $("#explore").onclick = () => go(entryStops.length - 1);
  $("#orbit").onclick = () => {
    toggle(false);
    orbit(!free);
  };
  $("#theme").onchange = (e) => {
    model.theme(e.target.value);
    renderer.shadowMap.needsUpdate = true;
    request();
  };
  let effects = null;
  const quality = $("#quality");
  quality.onclick = async () => {
    quality.disabled = true;
    try {
      if (!high) {
        const { createEffects } = await import("./effects.js");
        effects = createEffects(T, renderer, constrained);
      } else {
        effects.dispose();
        effects = null;
      }
      model.quality(!!effects);
      renderer.shadowMap.enabled = !!effects;
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = true;
      if (effects) {
        const visible = model.room.visible;
        model.room.visible = true;
        try {
          effects.prepare(scene, camera);
        } finally {
          model.room.visible = visible;
        }
      }
    } catch (error) {
      console.warn("Efek tambahan tidak tersedia", error);
      effects?.dispose();
      effects = null;
      renderer.setRenderTarget(null);
      renderer.shadowMap.enabled = false;
      model.quality(false);
    } finally {
      high = !!effects;
      quality.disabled = false;
      quality.querySelector("span").textContent = high ? "Tinggi" : "Ringan";
      slowFrames = fastFrames = 0;
      size();
    }
  };
  function render(shutter = 0, moving = false) {
    if (effects) effects.render(scene, camera, shutter);
    else if (moving && travel && pixelBudget < maxMovingPixels) travel();
    else renderer.render(scene, camera);
  }
  function onScroll() {
    destination = T.MathUtils.lerp(
      tourStart,
      1,
      clamp(scrollY / scrollRange, 0, 1),
    );
    if (selected >= 0 && !dialog.open && !journey.open) closeFocus();
    request();
  }
  addEventListener("scroll", onScroll, { passive: true });
  let resizeTimer;
  addEventListener("resize", () => {
    // Mobile browser chrome sends a stream of resize events during swipes.
    // Let CSS stretch the current buffer and only reallocate once it settles.
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      scrollRange = Math.max(
        1,
        document.documentElement.scrollHeight - innerHeight,
      );
      scrollToProgress(destination);
      size();
    }, 120);
  });
  const maxMovingPixels = constrained ? 320000 : 650000;
  let pixelBudget = maxMovingPixels;
  let slowFrames = 0,
    fastFrames = 0;
  let restoreTimer;
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) request();
  });
  function drawingSize(moving) {
    const stillBudget = constrained ? 1100000 : 2100000;
    const budget = moving ? pixelBudget : stillBudget;
    const ratio = Math.min(
      devicePixelRatio,
      high ? 1.5 : 1,
      Math.sqrt(budget / (innerWidth * innerHeight)),
    );
    if (
      renderer.getPixelRatio() !== ratio ||
      canvas.width !== Math.floor(innerWidth * ratio) ||
      canvas.height !== Math.floor(innerHeight * ratio)
    ) {
      renderer.setDrawingBufferSize(innerWidth, innerHeight, ratio);
      return true;
    }
    return false;
  }
  function size() {
    camera.aspect = innerWidth / innerHeight;
    scrollRange = Math.max(
      1,
      document.documentElement.scrollHeight - innerHeight,
    );
    drawingSize(false);
    onScroll();
  }
  focus = (id) => {
    if (id >= 0) {
      detail = id;
      if (free) orbit(false);
    }
    request();
  };
  function request() {
    if (!frame) {
      last = null;
      frame = requestAnimationFrame(draw);
    }
  }
  function draw(now) {
    frame = 0;
    const initial = last === null;
    const elapsed = initial ? 16.67 : Math.max(1, now - last);
    // Count consecutive slow animation frames, never the pause between swipes.
    if (last !== null) {
      slowFrames = elapsed > 30 ? slowFrames + 1 : 0;
      fastFrames = elapsed < 20 ? fastFrames + 1 : 0;
      if (slowFrames === 3) {
        pixelBudget = Math.max(148000, Math.floor(pixelBudget * 0.62));
        slowFrames = 0;
      } else if (fastFrames === 60) {
        pixelBudget = Math.min(maxMovingPixels, Math.ceil(pixelBudget * 1.25));
        fastFrames = 0;
      }
    }
    last = now;
    const dt = Math.min(elapsed, 80);
    const alpha = reduced ? 1 : 1 - Math.exp(-dt / 130);
    const damp = (a, b) =>
      Math.abs(a - b) < 0.00015 ? b : T.MathUtils.lerp(a, b, alpha);
    const next = damp(progress, destination);
    // Use a continuous speed cap through the lobby, in both directions.
    // Crossing the threshold used to remove the cap in a single frame.
    const speed = 0.00015 + 0.00013 * smooth(progress, 0.57, 0.68);
    const limit = dt * speed;
    progress = reduced
      ? next
      : progress + clamp(next - progress, -limit, limit);
    const inside = clamp((progress - entryEnd) / (1 - entryEnd), 0, 1);
    blend = damp(blend, selected < 0 ? 0 : 1);
    const i = inside < 0.33 ? 0 : inside < 0.68 ? 1 : 2;
    const u =
      (i +
        (inside - steps[i].scrollProgress) /
          (steps[i + 1].scrollProgress - steps[i].scrollProgress)) /
      3;
    const index = stops.reduce(
      (nearest, s, i) =>
        Math.abs(s.scrollProgress - progress) <
        Math.abs(stops[nearest].scrollProgress - progress)
          ? i
          : nearest,
      0,
    );
    const indoor = progress >= entryEnd - 0.0003;
    const mobile = innerWidth < innerHeight;
    const eye = path.getPoint(u),
      target = aim.getPoint(u);
    // Pull back over the chair so the laptop and phone fit on narrow screens.
    const deskView = Math.max(0, 1 - Math.abs(u * 3 - 2));
    const narrow = 1 - smooth(camera.aspect, 0.88, 1.45);
    if (narrow) {
      const extra =
        clamp(0.74 / camera.aspect - 0.62, 0.12, 1.25) * deskView * narrow;
      eye.y += extra * 0.8;
      eye.z += extra * 0.85;
      eye.x -= extra * 0.26;
    }
    let fov =
      T.MathUtils.lerp(
        steps[i].camera.fov,
        steps[i + 1].camera.fov,
        u * 3 - i,
      ) + T.MathUtils.lerp(mobile ? 26 : 6, 6 + 34 * narrow, deskView);
    if (!indoor) fov = enter(progress, eye, target, mobile);
    if (free && !indoor) orbit(false);
    $("#orbit").disabled = !indoor;
    orbitX = damp(orbitX, yaw);
    orbitY = damp(orbitY, pitch);
    if (free || orbitX || orbitY) {
      // Rotate around a point just ahead of the viewer, inside the walls.
      const pivot = eye.clone().lerp(target, 0.155);
      const offset = eye.clone().sub(pivot);
      const spherical = new T.Spherical().setFromVector3(offset);
      spherical.theta += orbitX;
      spherical.phi = clamp(spherical.phi + orbitY, 0.5, 2.6);
      eye.copy(pivot).add(offset.setFromSpherical(spherical));
      target.copy(eye).addScaledVector(offset, -1 / 0.155);
    }
    if (blend) {
      const anchor = model.anchors[detail];
      let closeUp = V([-1.3, 1.38, 1.43]);
      const screen = model.displays[detail];
      if (screen) {
        // Face the display along its physical normal. Project the real
        // screen dimensions into CSS pixels, including after a resize.
        const { width, height, normal } = screen;
        const span = 2 * Math.tan(T.MathUtils.degToRad(18));
        const distance =
          detail === 2
            ? Math.max(
                width / (span * camera.aspect * 0.88),
                height / (span * Math.max(0.87, 490 / innerHeight)),
              )
            : clamp(
                width / (0.89 * camera.aspect * span),
                height / (span * 0.72),
                height / (span * 0.51),
              );
        closeUp = anchor.clone().addScaledVector(normal, distance);
        const scale = innerHeight / (span * distance);
        dialog.style.setProperty("--display-w", width * scale + "px");
        dialog.style.setProperty("--display-h", height * scale + "px");
      }
      eye.lerp(closeUp, blend);
      target.lerp(anchor, blend);
      fov = T.MathUtils.lerp(fov, screen ? 36 : 41, blend);
    }
    const wasVisible = model.room.visible;
    updateExterior(progress, eye, model, camera);
    if (high && model.room.visible && !wasVisible)
      renderer.shadowMap.needsUpdate = true;
    camera.position.copy(eye);
    camera.lookAt(target);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    model.cull(camera, progress < 0.359);
    const moving =
      orbitX !== yaw ||
      orbitY !== pitch ||
      progress !== destination ||
      blend !== (selected < 0 ? 0 : 1);
    clearTimeout(restoreTimer);
    if (moving) drawingSize(true);
    // No blur when idle, after a pause, on a jump or with reduced motion.
    const shutter =
      moving && !initial && !reduced && elapsed < 80
        ? Math.min(0.42, 7 / elapsed)
        : 0;
    if (lastStop === -1) travel?.(true);
    render(shutter, moving);
    if (!moving) {
      restoreTimer = setTimeout(() => {
        if (!frame && !document.hidden && drawingSize(false)) render();
      }, 115);
    }
    if (pending && blend === 1) {
      const show = pending;
      pending = null;
      show();
    }
    $("main").classList.add("tour");
    const opening = progress - tourStart;
    $(".intro").style.opacity = 1 - smooth(opening, 0, 0.06);
    $(".intro").hidden = free || opening >= 0.06;
    $(".intro").inert = opening > 0.045;
    if (index !== lastStop) {
      $("#step").textContent =
        String(index + 1).padStart(2, "0") +
        " — " +
        stops[index].menuLabel.toUpperCase();
      dots.forEach((dot, j) => dot.classList.toggle("on", index === j));
      lastStop = index;
    }
    pins.forEach((pin, j) => {
      const pos = pinPositions[j].clone().project(camera);
      pin.hidden =
        free ||
        blend > 0 ||
        Math.abs(u * 3 - [1, 2, 2, 2][j]) > 0.31 ||
        pos.z > 1;
      if (pin.hidden) return;
      const x = ((1 + pos.x) * innerWidth) / 2;
      pin.style.left = clamp(x, 65, innerWidth - 65) + "px";
      pin.style.top =
        clamp(((1 - pos.y) * innerHeight) / 2, 130, innerHeight - 80) + "px";
    });
    if (moving) frame = requestAnimationFrame(draw);
  }
  const ray = new T.Raycaster();
  function pick(e) {
    if (progress < entryEnd - 0.0003 || blend > 0) return -1;
    ray.setFromCamera(
      new T.Vector2(
        (e.clientX / innerWidth) * 2 - 1,
        1 - (e.clientY / innerHeight) * 2,
      ),
      camera,
    );
    // The closest opaque surface owns the click, even when it has no action.
    const hit = ray.intersectObjects(
      model.pickable.filter((mesh) => mesh.visible),
      false,
    )[0];
    if (!hit) return -1;
    const id = hit.object.userData.ids[hit.faceIndex];
    if (id === 1 && hit.object.material.userData.searchField?.(hit.uv))
      return 5;
    return id;
  }
  let down, hoverFrame;
  function hover(e) {
    const id = pick(e);
    canvas.style.cursor =
      id === 5 ? "text" : id >= 0 ? "pointer" : free ? "grab" : "";
    pins.forEach((b, i) => b.classList.toggle("active", id === i));
  }
  let latest;
  canvas.onpointerdown = (e) => {
    if (!menu.hidden) {
      toggle(false);
      return;
    }
    down = { x: e.clientX, y: e.clientY, yaw, pitch };
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (free && down) {
      yaw = down.yaw + (down.x - e.clientX) * 0.005;
      pitch = clamp(down.pitch + (down.y - e.clientY) * 0.005, -1.25, 1.25);
      request();
    } else if (!down) {
      latest = e;
      if (!hoverFrame)
        hoverFrame = requestAnimationFrame(() => {
          hoverFrame = null;
          if (!down && !frame && latest.pointerType !== "touch") hover(latest);
        });
    }
  };
  canvas.onpointerleave = () => {
    cancelAnimationFrame(hoverFrame);
    hoverFrame = null;
    pins.forEach((b) => b.classList.remove("active"));
  };
  canvas.onpointercancel = () => (down = null);
  canvas.onpointerup = (e) => {
    if (!down) return;
    const dist = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (dist < 7) {
      const id = pick(e);
      if (id >= 0) panel(id, true);
    }
  };
  size();
}
