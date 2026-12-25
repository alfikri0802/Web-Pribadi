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
  ["help", "Pilih atau ketik perintah: help, about, projects, contact, clear."],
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
let move = () => {},
  timer;
function openPanel(id, zoom = false) {
  clearTimeout(timer);
  if (zoom) move(id + 1);
  timer = setTimeout(
    () => {
      $("#title").textContent = pins[id].textContent;
      document
        .querySelectorAll("article")
        .forEach((a, i) => (a.hidden = i !== id));
      if (id === 1) {
        run("clear");
        run("projects");
        input.value = "";
      }
      dialog.showModal();
      if (id === 1) input.focus();
    },
    zoom && !matchMedia("(prefers-reduced-motion: reduce)").matches ? 740 : 0,
  );
}
document
  .querySelectorAll("[data-id]")
  .forEach(
    (b) => (b.onclick = () => openPanel(+b.dataset.id, pins.includes(b))),
  );
$("#close").onclick = () => dialog.close();
dialog.onclick = (e) => {
  const r = dialog.getBoundingClientRect();
  if (
    e.target === dialog &&
    (e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom)
  )
    dialog.close();
};
dialog.onclose = () => move(0);

const finish = () => ($("#loading").hidden = true);
setTimeout(finish, 2500);
try {
  const T = await import("three").catch(
    () => import("./assets/three/three.module.min.js"),
  );
  const texture = await new T.TextureLoader().loadAsync("./assets/office.png");
  texture.colorSpace = T.SRGBColorSpace;
  init(T, texture);
} catch (error) {
  console.warn("Mode statis", error);
  $("footer").hidden = true;
  $("canvas").hidden = true;
} finally {
  finish();
}

function init(T, map) {
  const canvas = $("canvas"),
    renderer = new T.WebGLRenderer({ canvas, alpha: true });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(45, 1, 0.1, 60);
  const ray = new T.Raycaster(),
    cursor = new T.Vector2();
  // Camera projection in source pixels. Each vertex has an independent depth.
  const W = 1672,
    H = 941,
    F = 1300;
  function point(x, y, d) {
    return new T.Vector3(((x - W / 2) * d) / F, ((H / 2 - y) * d) / F, 10 - d);
  }
  const objects = [[], [], []];
  function surface(coords, d, id) {
    const shape = coords.map(([x, y]) => new T.Vector2(x, y));
    const geometry = new T.BufferGeometry().setFromPoints(
      coords.map(([x, y, z = d]) => point(x, y, z)),
    );

    geometry.setIndex(T.ShapeUtils.triangulateShape(shape, []).flat());
    const mesh = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: { photo: { value: map }, gain: { value: 1 } },
        vertexShader: `
 varying vec3 projected;
 void main(){
 projected=vec3(position.xy*vec2(1300./1672.,1300./941.),10.-position.z);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
        fragmentShader: `
 varying vec3 projected;
 uniform sampler2D photo;
 uniform float gain;
 void main(){
 gl_FragColor=vec4(texture2D(photo,projected.xy/projected.z+0.5).rgb*gain,1.);
 #include <colorspace_fragment>
 }`,
      }),
    );
    mesh.userData.id = id;
    objects[id]?.push(mesh);
    scene.add(mesh);
  }
  function rect(x, y, r, b, d, id) {
    surface(
      [
        [x, y],
        [r, y],
        [r, b],
        [x, b],
      ],
      d,
      id,
    );
  }
  rect(0, 0, W, H, 15);
  surface(
    [
      [0, 676, 12],
      [W, 676, 12],
      [W, H],
      [0, H],
    ],
    5,
  );
  // Window frames, side table, leather folder
  for (const x of [50, 504, 885, 1239]) rect(x, 0, x + 13, 675, 12);
  surface(
    [
      [18, 535, 8],
      [404, 572, 8],
      [404, 663],
      [146, 745],
      [15, 732],
    ],
    6.8,
    0,
  );
  surface(
    [
      [94, 588],
      [232, 565],
      [354, 577],
      [313, 611],
      [145, 634],
    ],
    6.65,
    0,
  );
  surface(
    [
      [131, 736],
      [227, 710],
      [259, 636],
      [353, 604],
      [325, 732],
      [360, 864],
      [347, 864],
      [310, 760],
      [239, 789],
      [249, 934],
      [235, 934],
      [213, 789],
      [146, 789],
      [120, 938],
      [108, 938],
    ],
    6.4,
    0,
  );
  // Walnut desk, monitor and stand
  rect(425, 560, 1353, 649, 9.6, 1);
  for (const x of [425, 1240]) rect(x, 564, x + 110, 747, 9.4, 1);
  surface(
    [
      [409, 546],
      [469, 517, 10],
      [1290, 517, 10],
      [1363, 546],
      [1363, 565],
      [409, 565],
    ],
    9.2,
    1,
  );
  rect(639, 351, 1030, 487, 9, 1);
  rect(823, 486, 846, 520, 9, 1);
  // Ergonomic chair and wheel base
  surface(
    [
      [1194, 530],
      [1208, 476],
      [1241, 448],
      [1338, 436],
      [1344, 455],
      [1290, 565],
      [1308, 668],
      [1298, 702],
      [1190, 739],
      [1155, 739],
      [1020, 680],
      [1030, 657],
      [1108, 643],
      [1101, 610],
      [1035, 598],
      [1040, 583],
      [1152, 584],
      [1150, 607],
      [1132, 611],
      [1137, 633],
      [1178, 630],
    ],
    7,
    1,
  );
  surface(
    [
      [1160, 727],
      [1191, 726],
      [1185, 771],
      [1326, 821],
      [1326, 851],
      [1307, 852],
      [1294, 824],
      [1182, 793],
      [1184, 870],
      [1154, 870],
      [1158, 793],
      [1064, 817],
      [1054, 838],
      [1032, 838],
      [1040, 800],
      [1157, 771],
    ],
    6.9,
    1,
  );
  surface(
    [
      [1378, 0, 11],
      [W, 0],
      [W, 811],
      [1378, 675, 11],
    ],
    8,
    2,
  );
  for (const [a, b] of [
    [211, 117],
    [402, 395],
    [517, 565],
    [649, 746],
  ])
    surface(
      [
        [1383, a, 10.8],
        [W, b],
        [W, b + 10],
        [1383, a + 9, 10.8],
      ],
      7.9,
      2,
    );

  const anchors = [
    point(232, 595, 6.65),
    point(835, 422, 9),
    point(1470, 494, 9.5),
  ];
  let stage = 0,
    free = false,
    high = false,
    frame = 0;
  const state = { x: 0, y: 0, zoom: 1, yaw: 0, pitch: 0 },
    goal = { ...state };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let previous = performance.now();
  function draw(now) {
    const factor = 1 - Math.exp(-now - previous / 120);
    previous = now;
    frame = 0;
    let moving = false;
    for (const k in state) {
      const delta = goal[k] - state[k];
      if (reduced.matches || Math.abs(delta) < 0.0001) state[k] = goal[k];
      else {
        state[k] += delta * factor;
        moving = true;
      }
    }
    const { x, y, zoom, yaw, pitch } = state;
    camera.position.setFromSphericalCoords(10, Math.PI / 2 - pitch, yaw);
    camera.lookAt(0, 0, 0);
    const width =
      Math.max(innerWidth, Math.min((innerHeight * W) / H, innerWidth * 1.12)) *
      zoom;
    const height = (width * H) / W;
    camera.fov = (2 * Math.atan(H / 2 / F) * 180) / Math.PI;
    camera.setViewOffset(
      width,
      height,
      (width - innerWidth) / 2 + x * width,
      (height - innerHeight) / 2 + y * height,
      innerWidth,
      innerHeight,
    );
    renderer.render(scene, camera);
    anchors.forEach((anchor, i) => {
      const p = anchor.clone().project(camera);
      const b = pins[i],
        margin = innerWidth < 700 ? 55 : 80;
      b.style.left =
        Math.max(
          margin,
          Math.min(innerWidth - margin, ((1 + p.x) * innerWidth) / 2),
        ) + "px";
      b.style.top = (1 - p.y) * 50 + "%";
      b.hidden = stage !== 0 && stage !== i + 1;
    });
    if (moving) frame = requestAnimationFrame(draw);
  }
  function schedule() {
    if (!frame) {
      previous = performance.now();
      frame = requestAnimationFrame(draw);
    }
  }
  function size() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, high ? 1.5 : 1));
    renderer.setSize(innerWidth, innerHeight);
    schedule();
  }
  addEventListener("resize", size);
  size();
  function setOrbit(value) {
    free = value;
    $("#orbit").setAttribute("aria-pressed", free);
    $("#hint span").textContent = free
      ? "Seret untuk memutar"
      : matchMedia("(pointer:coarse)").matches
        ? "Usap untuk tur"
        : "Gulir untuk tur";
  }
  setOrbit(false);
  move = (n) => {
    clearTimeout(timer);
    stage = Math.max(0, Math.min(3, n));
    setOrbit(false);
    $("main").classList.toggle("focus", !!stage);
    const [x, y, zoom] = [
      [0, 0, 1],
      [-0.25, 0.105, 1.92],
      [0, -0.05, 2.4],
      [0.27, 0.015, 2.2],
    ][stage];
    Object.assign(goal, {
      x,
      y,
      zoom,
      yaw: [0, -0.012, 0, 0.012][stage],
      pitch: stage === 1 ? 0.012 : 0,
    });
    schedule();
  };
  $("#reset").onclick = () => move(0);
  $("#orbit").onclick = () => {
    if (free) {
      move(0);
      return;
    }
    move(0);
    setOrbit(true);
    goal.zoom = 1.17;
  };
  $("#quality").onclick = () => {
    high = !high;
    $("#quality span").textContent = high ? "Tinggi" : "Ringan";
    map.anisotropy = high
      ? Math.min(4, renderer.capabilities.getMaxAnisotropy())
      : 1;
    map.needsUpdate = true;
    size();
  };
  let last = -Infinity,
    down,
    active;
  function tour(delta) {
    if (free || performance.now() - last < 650 || Math.abs(delta) < 3) return;
    last = performance.now();
    move(stage + Math.sign(delta));
  }
  $("main").onwheel = (e) => tour(e.deltaY);
  function pick(e) {
    cursor.set(
      (e.clientX / innerWidth) * 2 - 1,
      1 - (e.clientY / innerHeight) * 2,
    );
    ray.setFromCamera(cursor, camera);
    return ray.intersectObjects(scene.children, false)[0]?.object.userData.id;
  }
  function highlight(id) {
    if (active === id) return;
    active = id;
    canvas.style.cursor = id != null ? "pointer" : free ? "grab" : "default";
    objects.forEach((group, i) => {
      pins[i].classList.toggle("active", i === id);
      group.forEach(
        (mesh) => (mesh.material.uniforms.gain.value = i === id ? 1.42 : 1),
      );
    });
    schedule();
  }
  pins.forEach((b, i) => {
    b.onpointerenter = () => highlight(i);
    b.onpointerleave = () => highlight();
  });
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    down = { ...goal, x: e.clientX, y: e.clientY };
  };
  canvas.onpointermove = (e) => {
    if (!down) return highlight(pick(e));
    if (free) {
      goal.yaw = T.MathUtils.clamp(
        down.yaw + (down.x - e.clientX) * 0.00025,
        -0.09,
        0.09,
      );
      goal.pitch = T.MathUtils.clamp(
        down.pitch + (e.clientY - down.y) * 0.00025,
        -0.065,
        0.065,
      );
      schedule();
    }
  };
  canvas.onpointerup = (e) => {
    if (!down) return;
    const dx = e.clientX - down.x,
      dy = e.clientY - down.y;
    down = null;
    if (Math.hypot(dx, dy) < 9) {
      const id = pick(e);
      if (id != null) openPanel(id, true);
    } else if (Math.abs(dy) > 28) tour(-dy);
    highlight();
  };
  canvas.onpointercancel = () => (down = null);
  canvas.onpointerleave = () => highlight();
}
