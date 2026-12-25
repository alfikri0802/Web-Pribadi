import { build } from "./room.js";
const $ = (s) => document.querySelector(s);
const pins = [...document.querySelectorAll(".pins button")];
const icons = {
  download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  file: "M5 2h9l5 5v15H5zM14 2v6h5M9 12h6M9 16h5",
  code: "M7 6l-6 6 6 6m10-12 6 6-6 6M14 3l-4 18",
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

const email = "",
  linkedin = "";
$("#email").textContent = email || "Email · Belum tersedia";
if (email) $("#email").href = "mailto:" + email;
if (linkedin) {
  $("#linkedin").href = linkedin;
  $("#linkedin").textContent = "LinkedIn ↗";
}
$("#copy").disabled = !email;
$("#copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(email);
    $("#copy").textContent = "Tersalin ✓";
  } catch {
    $("#copy").textContent = "Salin alamat secara manual";
  }
};

const log = $("#history"),
  input = $("#cmd");
const responses = new Map([
  [
    "help",
    "Pilih atau ketik perintah: tentang, proyek, kontak, cv, tema [siang|golden_hour|malam], clear.",
  ],
  ["about", $("article p").innerText.trim().replace(/\s+/g, " ")],
  [
    "projects",
    "01 / Portofolio kantor 3D\nHTML · CSS · Vanilla JS · Three.js\n",
  ],
  [
    "contact",
    [email, linkedin, "https://github.com/alfikri0802"]
      .filter(Boolean)
      .join("\n"),
  ],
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
  if (command === "cv") {
    const link = $("article a[download]").cloneNode(true);
    log.append(link);
    link.click();
    return;
  }
  if (command === "clear") {
    log.replaceChildren();
    return;
  }
  log.append(
    "fikri:~$ " +
      command +
      "\n" +
      (responses.get(command) ?? "Perintah tidak dikenal. Ketik help."),
  );
  if (command === "projects") {
    const a = document.createElement("a");
    a.href = "https://github.com/alfikri0802/Web-Pribadi";
    a.textContent = "Lihat kode di GitHub ↗";
    log.append(a);
  }
  log.append("\n");
  log.scrollTop = log.scrollHeight;
}
for (const name of responses.keys()) {
  const b = document.createElement("button");
  b.textContent = name;
  b.onclick = () => run(name);
  $("#commands").append(b);
}
$("form").onsubmit = (e) => {
  e.preventDefault();
  run(input.value.trim().toLowerCase());
  input.value = "";
};
const dialog = $("dialog");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const menu = $("#areas"),
  opening = $("#opening");
let focus = () => {},
  pending,
  skip = reduced,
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
function panel(objectId, zoom = false) {
  toggle(false);
  // The shelf and the corner window share contact content, with distinct views.
  const id = objectId === 4 ? 2 : objectId;
  const terminal = id === 3 || (zoom && id === 1);
  function show() {
    $("#title").textContent = pins[id].textContent;
    document
      .querySelectorAll("article")
      .forEach((a, i) => (a.hidden = i !== (terminal ? 1 : [0, 3, 2][id])));
    dialog.classList.toggle("console", terminal);
    dialog.showModal();
    if (terminal) {
      run("clear");
      run(id === 1 ? "projects" : "help");
      input.value = "";
      input.focus({ preventScroll: true });
    }
  }
  if (zoom && !document.body.classList.contains("static")) {
    selected = objectId;
    pending = show;
    focus(objectId);
  } else {
    closeFocus();
    show();
  }
}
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
dialog.onclose = closeFocus;
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !dialog.open) {
    toggle(false);
    closeFocus();
  }
});
pins.forEach((b) => (b.hidden = true));
$("#skip").onclick = () => {
  skip = true;
  $("#skip").textContent = "Memuat…";
};
history.scrollRestoration = "manual";
scrollTo(0, 0);
try {
  const [T, config] = await Promise.all([
    import("three").catch(() => import("./assets/three/three.module.min.js")),
    fetch("./ruangan.json").then((r) => r.json()),
  ]);
  const sky = await new T.TextureLoader().loadAsync("./assets/kota.png");
  sky.colorSpace = T.SRGBColorSpace;
  init(T, config, sky);
} catch (error) {
  console.warn("Mode statis", error);
  opening.hidden = true;
  document.body.classList.add("static");
  $("canvas").hidden = true;
  $("#hint").textContent = "Mode statis";
}
function init(T, config, sky) {
  const canvas = $("canvas"),
    renderer = new T.WebGLRenderer({ canvas, antialias: true });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(46, 1, 0.018, 120);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMappingExposure = 0.94;
  const model = build(T, scene, config, sky, renderer);
  const V = (a) => new T.Vector3(...a);
  const steps = config.waypoints;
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
  // Keep labels off the desktop titles and the laptop prompt.
  const pinPositions = [
    [0, 0, 0],
    [0.289, 0.102, 0.084],
    [0, 0, 0],
    [-0.065, 0.076, -0.015],
  ].map((delta, i) => model.anchors[i].clone().add(V(delta)));
  const dots = [];
  let progress = 0,
    destination = 0,
    free = false,
    high = false,
    yaw = 0,
    pitch = 0,
    orbitX = 0,
    orbitY = 0,
    frame = 0,
    last,
    started,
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
  function go(i) {
    toggle(false);
    orbit(false);
    closeFocus();
    scrollTo(
      0,
      (document.documentElement.scrollHeight - innerHeight) *
        steps[i].scrollProgress,
    );
  }
  steps.forEach((s, i) => {
    for (const area of ["#places", "#dots"]) {
      const button = document.createElement("button");
      button.setAttribute("aria-label", s.menuLabel);
      if (area === "#places") button.textContent = s.id + "   " + s.menuLabel;
      else dots.push(button);
      button.onclick = () => go(i);
      $(area).append(button);
    }
  });
  $("#reset").onclick = () => go(0);
  $("#explore").onclick = () => go(1);
  $("#orbit").onclick = () => {
    toggle(false);
    orbit(!free);
  };
  $("#theme").onchange = (e) => {
    model.theme(e.target.value);
    renderer.shadowMap.needsUpdate = true;
    request();
  };
  $("#quality").onclick = () => {
    high = !high;
    model.quality(high);
    renderer.shadowMap.enabled = high;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    $("#quality span").textContent = high ? "Tinggi" : "Ringan";
    size();
  };
  function onScroll() {
    destination = clamp(
      scrollY / (document.documentElement.scrollHeight - innerHeight),
      0,
      1,
    );
    if (selected >= 0 && !dialog.open) closeFocus();
    request();
  }
  addEventListener("scroll", onScroll);
  addEventListener("resize", size);
  // Reduce the pixel budget during motion on slower devices only.
  // Restore the full resolution on the last frame, then stop rendering.
  let slowFrames = 0;
  function drawingSize(moving) {
    const limit = high ? 1.5 : 1;
    const budget = moving && !high && slowFrames >= 3 ? 480000 : Infinity;
    const ratio = Math.min(
      devicePixelRatio,
      limit,
      Math.sqrt(budget / (innerWidth * innerHeight)),
    );
    if (renderer.getPixelRatio() !== ratio) {
      renderer.setPixelRatio(ratio);
      renderer.getDrawingBufferSize(model.resolution.value);
    }
  }
  function size() {
    camera.aspect = innerWidth / innerHeight;
    drawingSize(false);
    renderer.setSize(innerWidth, innerHeight);
    renderer.getDrawingBufferSize(model.resolution.value);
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
      last = performance.now();
      frame = requestAnimationFrame(draw);
    }
  }
  function draw(now) {
    frame = 0;
    started ??= now;
    const t = skip ? 9 : (now - started) / 1000;
    const intro = t < 6.6;
    const alpha = reduced ? 1 : 1 - Math.exp(-Math.max(0, now - last) / 155);
    if (now - last > 36) slowFrames = Math.min(3, slowFrames + 1);
    last = now;
    const damp = (a, b) =>
      Math.abs(a - b) < 0.0003 ? b : T.MathUtils.lerp(a, b, alpha);
    progress = damp(progress, destination);
    blend = damp(blend, selected < 0 ? 0 : 1);
    const i = progress < 0.33 ? 0 : progress < 0.68 ? 1 : 2;
    const u =
      (i +
        (progress - steps[i].scrollProgress) /
          (steps[i + 1].scrollProgress - steps[i].scrollProgress)) /
      3;
    const index = Math.round(u * 3);
    const mobile = innerWidth < innerHeight;
    const eye = path.getPoint(u),
      target = aim.getPoint(u);
    if (mobile) target.x -= 0.33 * Math.max(0, 1 - Math.abs(u * 3 - 2));
    let fov =
      T.MathUtils.lerp(
        steps[i].camera.fov,
        steps[i + 1].camera.fov,
        u * 3 - i,
      ) + (mobile ? 26 : 6);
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
      let closeUp = [
        V([-1.6, 1.38, 1.43]),
        null,
        V([4.13, 1.56, -1.48]),
        null,
        V([-3.38, 1.43, 0.33]),
      ][detail];
      const screen = model.displays[detail];
      if (screen) {
        // Face the display along its physical normal. Project the real
        // screen dimensions into CSS pixels, including after a resize.
        const { width, height, normal } = screen;
        const span = 2 * Math.tan(T.MathUtils.degToRad(18));
        const distance = clamp(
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
    model.room.scale.y = 0.005 + 0.995 * smooth(t, 1.25, 3.1);
    model.sweep.value = -0.05 + 1.5 * smooth(t, 3.12, 4.65);
    model.roof.visible = t >= 6.32;
    model.south.visible = t >= 6.32;
    model.city.visible = t >= 5.96;
    opening.hidden = !intro;
    if (intro) {
      const reveal = smooth(t, 0.95, 1.65),
        fly = smooth(t, 4.75, 6.6);
      opening.style.backgroundColor = "rgba(20,23,28," + (1 - reveal) + ")";
      $("#opening img").style.opacity = 1 - reveal;
      $("#badge").textContent =
        ["01 DENAH", "02 BANGUN", "03 WARNA", "04 MASUK"][
          t < 1.2 ? 0 : t < 3.12 ? 1 : t < 4.75 ? 2 : 3
        ] + " · Ruang Kerja LT. 28";
      $("#progress").style.transform = "scaleX(" + t / 6.6 + ")";
      const angle = smooth(t, 1.16, 3.18);
      const start = V([
        0.01 + 6 * angle,
        13 - 5 * angle,
        0.03 + 10 * angle,
      ]).multiplyScalar(Math.max(1, 0.96 / camera.aspect));
      eye.lerp(start, 1 - fly);
      target.lerp(V([0, 0.55, 0]), 1 - fly);
      fov = T.MathUtils.lerp(48, fov, fly);
    }
    camera.position.copy(eye);
    camera.lookAt(target);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    const moving =
      intro ||
      orbitX !== yaw ||
      orbitY !== pitch ||
      progress !== destination ||
      blend !== (selected < 0 ? 0 : 1);
    drawingSize(moving);
    renderer.render(scene, camera);
    if (pending && blend === 1) {
      const show = pending;
      pending = null;
      show();
    }
    $("main").classList.toggle("tour", !intro);
    $(".intro").style.opacity = 1 - smooth(progress, 0, 0.115);
    $(".intro").hidden = free || progress >= 0.115;
    $("#step").textContent = steps[index].code;
    dots.forEach((dot, j) => dot.classList.toggle("on", index === j));
    pins.forEach((pin, j) => {
      const pos = pinPositions[j].clone().project(camera);
      pin.hidden =
        intro ||
        free ||
        blend > 0 ||
        Math.abs(u * 3 - [1, 2, 3, 2][j]) > 0.31 ||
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
    ray.setFromCamera(
      new T.Vector2(
        (e.clientX / innerWidth) * 2 - 1,
        1 - (e.clientY / innerHeight) * 2,
      ),
      camera,
    );
    // The closest opaque surface owns the click, even when it has no action.
    const hit = ray.intersectObjects(model.pickable, false)[0];
    if (!hit) return -1;
    return hit.object.userData.ids[hit.instanceId ?? 0];
  }
  let down, hoverFrame;
  function hover(e) {
    const id = pick(e);
    canvas.style.cursor = id >= 0 ? "pointer" : free ? "grab" : "";
    pins.forEach((b, i) =>
      b.classList.toggle("active", (id === 4 ? 2 : id) === i),
    );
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
          if (!down) hover(latest);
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
