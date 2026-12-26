import { paintDisplay, paintPhone, hitsSearch } from "./displays.js";
import { environment } from "./materials.js";
import { shapes } from "./shapes.js";
// Dimensions in metres. Static parts sharing geometry and finish are batched.
export function build(T, scene, config, sky, renderer, finishes) {
  const f = config.layout.furniture;
  const room = new T.Group(),
    roof = new T.Group();
  scene.add(room);
  room.add(roof);
  const V = (...a) => new T.Vector3(...a);
  let seed = 28;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  function texture(w, h, paint) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    paint(c.getContext("2d"));
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    return map;
  }

  const { timber, fabric, metal, plaster, glass, cover } = finishes;
  metal.envMapIntensity = 0.62;
  const { bevel, leaf } = shapes(T);
  const plain = new T.MeshStandardMaterial({ roughness: 0.52 });
  const lit = new T.MeshBasicMaterial({ toneMapped: false });
  const dark = 0x25272b,
    oak = 0xa66440,
    gold = 0xe4b675,
    white = 0xeee4d2;
  const plane = new T.PlaneGeometry();
  function rounded(p, x, y, z, w, h, d, r, color, material = plain) {
    return part(p, x, y, z, 1, 1, 1, color, material, bevel(w, h, d, r));
  }
  const cube = new T.BoxGeometry(),
    cyl = new T.CylinderGeometry(0.5, 0.5, 1, 32),
    ball = new T.SphereGeometry(0.5, 24, 16);
  const batches = new Map();
  function group(parent, [x, y, z], angle = 0) {
    const p = new T.Group();
    parent.add(p);
    p.position.set(x, y, z);
    p.rotation.y = angle;
    return p;
  }
  function part(p, x, y, z, w, h, d, color, mat = plain, geo = cube) {
    const obj = new T.Object3D();
    p.add(obj);
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    const key = geo.uuid + mat.uuid;
    if (!batches.has(key)) batches.set(key, { mat, geo, list: [] });
    batches.get(key).list.push({ obj, color });
    return obj;
  }
  const wire = new T.CylinderGeometry(0.5, 0.5, 1, 9);
  function rod(p, a, b, r, color, mat = plain) {
    const dir = V(...b).sub(V(...a));
    const o = part(
      p,
      ...V(...a)
        .addScaledVector(dir, 0.5)
        .toArray(),
      r,
      dir.length(),
      r,
      color,
      mat,
      r < 0.024 ? wire : cyl,
    );
    o.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
  }
  function light(p, x, y, z, power, range) {
    const l = new T.PointLight(0xffa351, power, range, 1.65);
    p.add(l);
    l.position.set(x, y, z);
    return l;
  }
  const halo = new T.SpriteMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    toneMapped: false,
    map: texture(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "#ffa857b5");
      g.addColorStop(0.36, "#ff802f36");
      g.addColorStop(1, "#fb801600");
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    }),
  });
  function glow(p, x, y, z, size) {
    const o = new T.Sprite(halo);
    o.position.set(x, y, z);
    o.scale.set(size, size, 1);
    p.add(o);
  }
  const shade = new T.MeshBasicMaterial({
    map: texture(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "#000b");
      g.addColorStop(0.6, "#0006");
      g.addColorStop(1, "#0000");
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    }),
    transparent: true,
    depthWrite: false,
  });
  function shadow(p, x, y, z, w, d) {
    part(p, x, y, z, w, d, 1, 0xffffff, shade, plane).rotation.x = -Math.PI / 2;
  }
  const south = new T.Group();
  room.add(south);
  part(room, 0, -0.095, 0, 10, 0.14, 7, dark);
  for (let i = 0; i < 35; i++) {
    for (let j = 0; j < 6; j++) {
      const x = -5 + 2 * j - (i % 3) * 0.63,
        a = Math.max(-5, x),
        b = Math.min(5, x + 2);
      if (a < b)
        part(
          room,
          (a + b) / 2,
          -0.014,
          i * 0.2 - 3.4,
          b - a - 0.004,
          0.028,
          0.197,
          [0xa87852, 0x8d5939, 0x996b47][Math.floor(rand() * 3)],
          timber,
        );
    }
  }
  part(room, -5, 1.6, 0, 0.1, 3.2, 7, 0xb3a998, plaster);
  part(south, 0, 1.6, 3.54, 10, 3.2, 0.07, dark);
  for (let x = -5; x < 5; x += 0.12)
    if (Math.abs(x + 3.2) > 0.72)
      part(south, x, 1.6, 3.46, 0.09, 3.2, 0.09, oak, timber);
  part(south, -3.2, 1.2, 3.45, 1.4, 2.4, 0.04, 0x88aaff, glass);
  part(south, -2.69, 1.15, 3.36, 0.03, 0.65, 0.03, gold, metal);
  for (const [x, z, w, n, a] of [
    [0, -3.5, 10, 6, 0],
    [5, 0, 7, 4, -Math.PI / 2],
  ]) {
    const wall = group(room, [x, 0, z], a);
    // The outside reflection is already drawn by the approach. Only shade
    // the inside face here, avoiding a second full-window PBR pass.
    part(wall, 0, 1.6, 0, w, 3.2, 1, 0x86aed2, glass, plane);
    for (let i = 0; i <= n; i++)
      part(wall, w * (i / n - 0.5), 1.6, 0, 0.055, 3.2, 0.11, dark);
    for (const y of [0.075, 3.11]) part(wall, 0, y, 0, w, 0.15, 0.16, dark);
    part(wall, 0, 0.145, 0.09, w, 0.012, 0.012, 0xffc482, lit);
  }
  part(roof, 0, 3.25, 0, 10, 0.1, 7, dark);
  for (let i = 0; i < 55; i++)
    part(roof, i * 0.184 - 4.96, 3.15, 0, 0.124, 0.11, 7, oak, timber);
  for (const x of [-4.3, -1.5, 1.5, 4.3])
    part(roof, x, 3.082, 0, 0.035, 0.02, 6.4, 0xffe6bf, lit);
  const shelf = group(room, f.builtInShelving.position, Math.PI / 2);

  // Reuse one atlas for the typography on all the spines.
  const titles = [
    "DESIGN",
    "ARSIP",
    "FORMA",
    "JOURNAL",
    "TYPE",
    "TRAVEL",
    "STUDIO",
    "ATLAS",
  ];
  const ink = texture(1024, 512, (c) => {
    for (const [i, title] of titles.entries()) {
      c.save();
      c.translate(64 + 128 * i, 256);
      c.fillStyle = "#ecd49d";
      c.fillRect(-48, -213, 96, 6);
      c.fillRect(-48, 207, 96, 6);
      c.rotate(-Math.PI / 2);
      c.font = i % 2 ? "bold 48px Georgia" : "bold 46px Arial";
      c.textAlign = "center";
      c.fillText(title, 0, 14, 340);
      c.restore();
    }
  });
  const foil = new T.MeshStandardMaterial({
    map: ink,
    transparent: true,
    depthWrite: false,
    roughness: 0.58,
  });
  const spines = titles.map((_, i) => {
    const geo = plane.clone();
    const uv = geo.attributes.uv;
    for (let j = 0; j < uv.count; j++)
      uv.setX(j, (uv.getX(j) + i) / titles.length);
    return geo;
  });
  const colors = [
    0x25405a, 0x9a4628, 0xd5be9e, 0x602e20, 0x292d38, 0x31564d, 0x995e31,
    0xb2aaa1,
  ];
  const binding = bevel(0.05, 0.28, 0.02, 0.007, 1);
  function book(p, w, h, d, tint) {
    part(p, 0, 0, 0, w - 0.005, h - 0.006, d - 0.011, 0xe2d4b7, plain);
    for (const sign of [-1, 1])
      part(p, (sign * (w - 0.003)) / 2, 0, 0, 0.003, h, d, tint, cover);
    part(p, 0, 0, d / 2 - 0.005, w / 0.05, h / 0.28, 1, tint, cover, binding);
    const type = Math.floor(rand() * spines.length);
    part(
      p,
      0,
      0,
      d / 2 + 0.0053,
      w * 0.89,
      h * 0.94,
      1,
      0xffffff,
      foil,
      spines[type],
    );
  }
  function books(p, x, y, z, n) {
    const start = x;
    for (let j = 0; j < n; j++) {
      const h = 0.226 + rand() * 0.13,
        w = 0.031 + rand() * 0.032,
        d = 0.15 + rand() * 0.067;
      const lean = j === n - 1 && x - start < 0.69 && n % 2 ? -0.21 : 0;
      const volume = group(p, [
        x + w / 2 - (Math.sin(lean) * h) / 2,
        y + (Math.cos(lean) * h) / 2 - (Math.sin(lean) * w) / 2,
        z + rand() * 0.023,
      ]);
      volume.rotation.z = lean;
      book(volume, w, h, d, colors[Math.floor(rand() * colors.length)]);
      x += w + 0.003;
    }
  }
  // Warm strip lighting on the rear panels without 20 extra lights.
  const strip = texture(128, 128, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, "#ffa84a99");
    g.addColorStop(0.42, "#b660192a");
    g.addColorStop(1, "#100704a5");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  const wash = new T.MeshBasicMaterial({
    map: strip,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  for (let i = 0; i < 5; i++)
    part(
      shelf,
      0,
      0.62 + i * 0.44,
      -0.158,
      3.95,
      0.4,
      1,
      0xffffff,
      wash,
      plane,
    );
  part(shelf, 0, 1.3, -0.2, 4, 2.6, 0.08, 0x623725, timber);
  for (let i = -2; i <= 2; i++)
    part(shelf, i * 0.99, 1.3, 0, 0.047, 2.6, 0.5, oak, timber);
  const orbitRing = new T.TorusGeometry(0.135, 0.005, 7, 36);
  for (let i = 0; i < 6; i++) {
    const y = 0.4 + i * 0.44;
    rounded(shelf, 0, y, 0, 4, 0.045, 0.5, 0.006, oak, timber);
    part(shelf, 0, y - 0.009, 0.251, 3.99, 0.003, 0.002, gold, metal);
    part(shelf, 0, y - 0.025, 0.21, 4, 0.012, 0.02, 0xffce76, lit);
    if (i === 5) break;
    for (let j = -2; j < 2; j++) {
      if ((i + j) % 3)
        books(
          shelf,
          j * 0.99 + 0.09,
          y + 0.024,
          0.09,
          9 + Math.floor(rand() * 7),
        );
      else if (i === 2 || i === 1) {
        const center = j + 0.5;
        part(
          shelf,
          center,
          y + 0.045,
          0.065,
          0.195,
          0.041,
          0.195,
          dark,
          plain,
          cyl,
        );
        part(
          shelf,
          center,
          y + 0.19,
          0.065,
          0.079,
          0.079,
          0.079,
          gold,
          metal,
          ball,
        );
        for (let ring = 0; ring < 3; ring++) {
          const o = part(
            shelf,
            center,
            y + 0.19,
            0.065,
            1,
            1,
            1,
            gold,
            metal,
            orbitRing,
          );
          o.rotation.set(ring * 0.65, 0.45 - ring * 0.46, 0);
        }
      } else if (i % 2 === 0) {
        for (let k = 0; k < 5; k++) {
          const volume = group(
            shelf,
            [
              j + 0.49 + rand() * 0.038,
              y + 0.051 + k * 0.052,
              0.067 + rand() * 0.02,
            ],
            (rand() - 0.5) * 0.13,
          );
          volume.rotation.z = Math.PI / 2;
          book(
            volume,
            0.052,
            0.36 + rand() * 0.092,
            0.23,
            colors[(k + i + 1) % 8],
          );
        }
      } else {
        part(
          shelf,
          j + 0.49,
          y + 0.18,
          0.06,
          0.23,
          0.3,
          0.23,
          i % 2 ? gold : white,
          plain,
          ball,
        );
        part(
          shelf,
          j + 0.49,
          y + 0.31,
          0.06,
          0.1,
          0.095,
          0.1,
          i % 2 ? gold : white,
          plain,
          cyl,
        );
      }
    }
  }
  part(shelf, 0, 0.2, 0, 4, 0.4, 0.48, oak, timber);
  light(shelf, 0, 1.6, 0.77, 1.4, 3);
  for (let i = -2; i < 2; i++) {
    rounded(
      shelf,
      i + 0.5,
      0.2,
      0.25,
      0.984,
      0.36,
      0.03,
      0.006,
      0x824b30,
      timber,
    );
    part(shelf, i + 0.5, 0.307, 0.28, 0.18, 0.011, 0.026, gold, metal);
  }
  part(room, 2, 0.4, 3.16, 2.6, 0.8, 0.55, oak, timber);
  books(group(room, [1.54, 0.8, 3.08], Math.PI), 0, 0, 0, 9);

  // A matted portrait on the slatted wall directly behind the chair.
  const frame = group(south, [1.36, 1.8, 3.36], Math.PI);
  rounded(frame, 0, 0, 0, 1.02, 1.28, 0.08, 0.009, 0x30251e, timber);
  part(frame, 0, 0, 0.043, 0.965, 1.225, 0.009, gold, metal);
  part(frame, 0, 0, 0.049, 0.932, 1.19, 0.006, 0xfff0d5);
  // Keep the print free of text even if the photo is still downloading.
  const print = new T.MeshBasicMaterial({
    map: texture(480, 640, (c) => {
      const bg = c.createLinearGradient(0, 0, 0, 570);
      bg.addColorStop(0, "#183047");
      bg.addColorStop(0.6, "#e19b6b");
      bg.addColorStop(1, "#f6da8a");
      c.fillStyle = bg;
      c.fillRect(0, 0, 480, 640);
      c.fillStyle = "#ffe2aa";
      c.beginPath();
      c.arc(283, 238, 106, 0, Math.PI * 2);
      c.fill();
      ["#a26355", "#694c50", "#2e3947", "#162639"].forEach((color, i) => {
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(0, 640);
        for (let x = 0; x <= 480; x += 3)
          c.lineTo(
            x,
            320 +
              i * 52 +
              55 * Math.sin(x * 0.012 + i * 2) +
              9 * Math.cos(x * 0.045 + i * 0.65),
          );
        c.lineTo(480, 640);
        c.fill();
      });
    }),
    toneMapped: false,
  });
  part(frame, 0, 0, 0.053, 0.816, 1.02, 1, 0xffffff, print, plane);
  for (const x of [-0.23, 0.23])
    rod(frame, [x, 0.74, -0.03], [x, 0.74, 0.17], 0.016, gold, metal);
  rounded(frame, 0, 0.74, 0.17, 0.73, 0.05, 0.065, 0.01, gold, metal);
  part(frame, 0, 0.713, 0.17, 0.68, 0.005, 0.044, 0xffdfa1, lit);

  const blade = leaf();
  const foliage = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    roughness: 0.48,
  });
  const pot = new T.CylinderGeometry(0.2, 0.145, 0.38, 40);
  function plant(x, y, z, s) {
    const p = group(room, [x, y, z]);
    p.scale.setScalar(s);
    part(p, 0, 0.19, 0, 1, 1, 1, 0xad9679, plaster, pot);
    part(p, 0, 0.365, 0, 0.405, 0.022, 0.405, gold, metal, cyl);
    part(p, 0, 0.381, 0, 0.376, 0.009, 0.376, 0x241910, plain, cyl);
    for (let i = 0; i < 38; i++) {
      const a = i * 2.4,
        h = 0.56 + rand() * 1.02,
        r = 0.09 + rand() * 0.19;
      const end = [r * Math.sin(a), h, r * Math.cos(a)];
      rod(p, [0, 0.33, 0], end, 0.008, 0x475634);
      const l = part(
        p,
        ...end,
        0.105 + rand() * 0.11,
        0.25 + rand() * 0.2,
        0.29,
        i % 2 ? 0x527132 : 0x2d542d,
        foliage,
        blade,
      );
      l.rotation.set(0.6 + rand() * 0.85, a, rand() * 0.54 - 0.27, "YXZ");
    }
    shadow(p, 0, 0.004, 0, 1.1, 1);
  }
  for (const p of f.plants) plant(...p.position, 1.25);
  plant(4.1, 0, -3, 0.87);
  plant(-3.8, 0, 2.95, 0.87);
  const meeting = group(room, f.meetingTable.position);
  // Rolled solid edge, inset brass band and a fluted pedestal.
  const edgeProfile = [
    [0.489, 0.67],
    [0.536, 0.689],
    [0.546, 0.696],
    [0.55, 0.709],
    [0.55, 0.727],
    [0.546, 0.736],
    [0.538, 0.74],
  ];
  const edge = new T.LatheGeometry(
    edgeProfile.map(([r, y]) => new T.Vector2(r, y)),
    80,
  );
  part(meeting, 0, 0, 0, 1, 1, 1, 0x82401f, timber, edge);
  const top = new T.CylinderGeometry(0.539, 0.535, 0.021, 80);
  part(meeting, 0, 0.7295, 0, 1, 1, 1, 0x965132, timber, top);
  part(
    meeting,
    0,
    0.71,
    0,
    1.104,
    0.005,
    1.104,
    gold,
    metal,
    new T.CylinderGeometry(0.5, 0.5, 1, 80),
  );
  part(meeting, 0, 0.675, 0, 1.002, 0.023, 1.002, 0x402318, timber, cyl);
  part(meeting, 0, 0.347, 0, 0.325, 0.61, 0.325, 0x462719, timber, cyl);
  for (let k = 0; k < 44; k++) {
    const a = (k * Math.PI) / 22;
    part(
      meeting,
      Math.sin(a) * 0.163,
      0.35,
      Math.cos(a) * 0.163,
      0.021,
      0.602,
      0.021,
      oak,
      timber,
      wire,
    );
  }
  for (const y of [0.06, 0.647])
    part(meeting, 0, y, 0, 0.352, 0.033, 0.352, gold, metal, cyl);
  const cup = group(meeting, [0.26, 0.741, -0.145], -0.43);
  shadow(cup, 0, 0.001, 0, 0.265, 0.265);
  part(cup, 0, 0.007, 0, 0.184, 0.013, 0.184, white, plain, cyl);
  const profile = [
    [0.035, 0],
    [0.04, 0.009],
    [0.049, 0.048],
    [0.05, 0.077],
    [0.046, 0.077],
    [0.045, 0.051],
    [0.03, 0.01],
  ];
  part(
    cup,
    0,
    0.013,
    0,
    1,
    1,
    1,
    white,
    plain,
    new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      32,
    ),
  );
  part(cup, 0, 0.079, 0, 0.091, 0.002, 0.091, 0x301811, plain, cyl);
  part(
    cup,
    0.052,
    0.056,
    0,
    1,
    1,
    1,
    white,
    plain,
    new T.TorusGeometry(0.023, 0.005, 8, 20),
  );

  part(meeting, 0, 0.03, 0, 0.61, 0.05, 0.61, dark, plain, cyl);
  shadow(meeting, 0, 0.006, 0, 1.16, 1.16);
  shadow(meeting, 0, 0.008, 0, 2.4, 2.4);

  const folder = group(meeting, [0, 0.741, 0.139], -0.43);
  shadow(folder, 0, 0.001, 0, 0.67, 0.475);
  rounded(folder, 0, 0.008, 0, 0.39, 0.015, 0.29, 0.006, 0x6f361b, cover);
  for (let i = 0; i < 4; i++)
    part(
      folder,
      -0.009 + i * 0.002,
      0.017 + i * 0.002,
      0,
      0.324,
      0.0016,
      0.235,
      white,
    ).rotation.y = i * 0.018;
  rounded(
    folder,
    -0.027,
    0.028,
    0.009,
    0.334,
    0.009,
    0.264,
    0.004,
    0xb65e31,
    cover,
  );
  part(folder, -0.172, 0.033, 0, 0.003, 0.001, 0.24, gold, metal);
  part(folder, 0.144, 0.031, 0.05, 0.103, 0.014, 0.045, 0x7d381c, cover);
  part(folder, 0.11, 0.038, 0.05, 0.018, 0.006, 0.018, gold, metal, cyl);
  const title = texture(512, 256, (c) => {
    c.fillStyle = "#ffda90";
    c.font = "54px Georgia";
    c.fillText("Al Fikri", 32, 130);
    c.font = "24px monospace";
    c.fillText("CURRICULUM VITAE", 32, 178);
  });
  part(
    folder,
    -0.022,
    0.0335,
    0,
    0.26,
    0.13,
    1,
    0xffffff,
    new T.MeshBasicMaterial({ map: title, transparent: true }),
    plane,
  ).rotation.x = -Math.PI / 2;
  rod(
    folder,
    [-0.108, 0.009, 0.181],
    [0.118, 0.009, 0.181],
    0.014,
    dark,
    metal,
  );
  rod(folder, [0.08, 0.009, 0.181], [0.098, 0.009, 0.181], 0.015, gold, metal);
  plant(-2.33, 0.74, 0.35, 0.3);
  // Curved wraparound backrest and piping follow the same arc.
  const backAngle = 1.31;
  function curvePoint(a, y, r) {
    const radius = r;
    return new T.Vector3(
      radius * Math.sin(a),
      y - 0.111 * a * a,
      0.036 - radius * Math.cos(a) - 0.11 * (y - 0.59),
    );
  }
  function rail(y, r) {
    const points = Array.from({ length: 25 }, (_, i) => {
      const a = backAngle * (i / 12 - 1);
      const p = curvePoint(a, y, r);
      if (y < 0.7) p.y += 0.106 * a * a;
      return p;
    });
    return new T.TubeGeometry(
      new T.CatmullRomCurve3(points),
      30,
      0.004,
      6,
      false,
    );
  }
  const seamTop = rail(0.92, 0.299),
    seamBottom = rail(0.612, 0.299);
  const shell = new T.BoxGeometry(1, 1, 1, 28, 5, 2);
  const vertices = shell.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const a = vertices.getX(i) * 2 * backAngle;
    const t = vertices.getY(i) + 0.5;
    const point = curvePoint(
      a,
      0.613 + 0.305 * t,
      0.299 - vertices.getZ(i) * 0.064,
    );
    point.y += 0.106 * a * a * (1 - t);
    vertices.setXYZ(i, ...point.toArray());
  }
  shell.computeVertexNormals();
  for (const item of f.meetingTable.chairs) {
    const p = group(room, item.position, item.rotationY);
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        rod(
          p,
          [i * 0.23, 0, j * 0.22],
          [i * 0.16, 0.44, j * 0.15],
          0.034,
          dark,
        );

    rounded(p, 0, 0.414, 0, 0.533, 0.046, 0.506, 0.022, 0x653518, timber);
    rounded(p, 0, 0.484, 0, 0.554, 0.109, 0.513, 0.053, 0xb47349, cover);
    part(p, 0, 0, 0, 1, 1, 1, 0x984625, cover, shell);
    part(p, 0, 0, 0, 1, 1, 1, 0xe4a071, cover, seamTop);
    part(p, 0, 0, 0, 1, 1, 1, 0x593021, timber, seamBottom);
    for (const sign of [-1, 1]) {
      rod(
        p,
        [sign * 0.217, 0.407, -0.163],
        [sign * 0.217, 0.643, -0.175],
        0.031,
        gold,
        metal,
      );
      rod(
        p,
        [sign * 0.248, 0.421, 0.064],
        [sign * 0.285, 0.632, -0.044],
        0.022,
        0x573527,
        timber,
      );
      for (const k of [-1, 1])
        part(
          p,
          sign * 0.23,
          0.021,
          k * 0.22,
          0.041,
          0.04,
          0.041,
          gold,
          metal,
          cyl,
        );
    }
    shadow(p, 0, 0.004, 0, 1.14, 1.14);
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        shadow(p, i * 0.23, 0.003, j * 0.22, 0.19, 0.195);
  }
  // Twin pendants above the meeting table. Both cords terminate in a
  // ceiling rail spanning the slats, with a brass rim and an opal diffuser.
  const [tableX, , tableZ] = f.meetingTable.position;
  const pendants = group(roof, [tableX, 0, tableZ]);
  rounded(pendants, 0, 3.076, 0, 0.89, 0.052, 0.13, 0.012, dark, metal);
  const bell = new T.LatheGeometry(
    [
      [0.183, -0.003],
      [0.185, 0.009],
      [0.173, 0.03],
      [0.133, 0.072],
      [0.083, 0.102],
      [0.05, 0.133],
      [0.045, 0.145],
    ].map(([r, y]) => new T.Vector2(r, y)),
    32,
  );
  for (const x of [-0.315, 0.315]) {
    part(pendants, x, 3.032, 0, 0.066, 0.05, 0.066, gold, metal, cyl);
    rod(pendants, [x, 3.03, 0], [x, 2.326, 0], 0.02, dark);
    part(pendants, x, 2.304, 0, 0.078, 0.108, 0.078, gold, metal, cyl);
    part(pendants, x, 2.12, 0, 1, 1, 1, 0x373335, metal, bell);
    part(pendants, x, 2.115, 0, 0.37, 0.021, 0.37, gold, metal, cyl);
    part(pendants, x, 2.1, 0, 0.341, 0.022, 0.341, 0xffe1b0, lit, cyl);
    part(pendants, x, 2.096, 0, 0.32, 0.144, 0.32, 0xffe8bf, lit, ball);
    glow(pendants, x, 2.045, 0, 0.72);
  }
  light(room, tableX, 1.96, tableZ, 2.8, 3.6);
  light(room, 1.3, 2.77, 0.32, 2.3, 4);
  shadow(room, -4.67, 0.005, -0.1, 1.95, 6);
  shadow(room, 2, 0.005, 3.02, 4, 1.85);

  const desk = group(room, f.executiveDesk.position, f.executiveDesk.rotationY);
  rounded(desk, 0, 0.71, 0, 2.2, 0.08, 0.85, 0.018, oak, timber);
  rounded(desk, 0, 0.661, 0, 2.13, 0.025, 0.79, 0.009, dark);
  for (const x of [-0.965, 0.965]) {
    for (const z of [-0.32, 0.32]) {
      rounded(desk, x, 0.35, z, 0.052, 0.627, 0.065, 0.008, 0x403d39, metal);
      part(desk, x, 0.099, z, 0.054, 0.021, 0.067, gold, metal);
    }
    rounded(desk, x, 0.05, 0, 0.062, 0.045, 0.75, 0.01, dark);
    rounded(desk, x, 0.626, 0, 0.075, 0.055, 0.762, 0.01, dark);
    shadow(desk, x, 0.027, 0, 0.3, 1.2);
  }
  part(desk, 0, 0.49, -0.33, 1.9, 0.32, 0.045, oak, timber);
  const rug = group(room, f.executiveDesk.position, f.executiveDesk.rotationY);
  part(rug, 0, 0.013, 0.25, 3.55, 0.024, 2.65, 0x948879, fabric);
  for (const s of [-1, 1]) {
    for (const inset of [0, 0.045]) {
      part(
        rug,
        0,
        0.026,
        0.25 + s * (1.251 - inset),
        3.4 - 2 * inset,
        0.001,
        0.012,
        0xc7b494,
      );
      part(
        rug,
        s * (1.7 - inset),
        0.026,
        0.25,
        0.012,
        0.001,
        2.51 - 2 * inset,
        0xc7b494,
      );
    }
  }
  shadow(desk, 0, 0.028, 0, 3.5, 2);
  shadow(desk, 0, 0.03, 0.05, 2.9, 1.46);
  const chair = group(room, f.officeChair.position, f.officeChair.rotationY);
  shadow(chair, 0, 0.029, 0, 1.26, 1.26);
  part(chair, 0, 0.28, 0, 0.066, 0.32, 0.066, 0xb7b3ad, metal, cyl);
  part(chair, 0, 0.194, 0, 0.087, 0.165, 0.087, dark, plain, cyl);
  for (let i = 0; i < 5; i++) {
    const base = group(chair, [0, 0, 0], (i * 2 * Math.PI) / 5);
    rounded(
      base,
      0.17,
      0.146,
      0,
      0.366,
      0.045,
      0.054,
      0.015,
      0x56585b,
      metal,
    ).rotation.z = -0.18;
    part(base, 0.337, 0.105, 0, 0.045, 0.05, 0.045, dark, plain, cyl);
    for (const j of [-1, 1]) {
      part(
        base,
        0.343,
        0.068,
        j * 0.017,
        0.078,
        0.029,
        0.078,
        dark,
        plain,
        cyl,
      ).rotation.x = Math.PI / 2;
      part(
        base,
        0.343,
        0.068,
        j * 0.032,
        0.035,
        0.004,
        0.035,
        0x92908b,
        metal,
        cyl,
      ).rotation.x = Math.PI / 2;
    }
    shadow(base, 0.343, 0.031, 0, 0.15, 0.15);
  }
  rounded(chair, 0, 0.419, 0, 0.414, 0.057, 0.39, 0.024, dark);
  rounded(chair, 0, 0.488, -0.015, 0.53, 0.102, 0.485, 0.049, 0x484952, fabric);
  // Perforated upholstery with a shaped lumbar curve and perimeter frame.
  const back = new T.PlaneGeometry(0.47, 0.57, 12, 20);
  const pos = back.attributes.position;
  function backPoint(x, y) {
    return [
      x * (1 - 0.1 * Math.cos((y + 0.065) * 9)),
      0.86 + y,
      0.277 + 0.16 * y - 0.046 * Math.cos((y + 0.095) * 10) - 0.82 * x * x,
    ];
  }
  for (let i = 0; i < pos.count; i++)
    pos.setXYZ(i, ...backPoint(pos.getX(i), pos.getY(i)));
  back.computeVertexNormals();
  const net = texture(512, 512, (c) => {
    c.fillStyle = "#dedede";
    for (let x = 0; x < 512; x += 8) c.fillRect(x, 0, 3, 512);
    for (let y = 0; y < 512; y += 6) c.fillRect(0, y, 512, 2);
  });
  const mesh = new T.MeshStandardMaterial({
    map: net,
    side: T.DoubleSide,
    transparent: true,
    roughness: 0.93,
    depthWrite: false,
  });
  part(chair, 0, 0, 0, 1, 1, 1, 0x3e4145, mesh, back);
  for (const s of [-1, 1]) {
    rounded(
      chair,
      s * 0.28,
      0.59,
      0,
      0.036,
      0.227,
      0.054,
      0.014,
      0x565660,
      metal,
    );
    rounded(chair, s * 0.28, 0.71, -0.02, 0.078, 0.039, 0.267, 0.017, dark);
    rounded(
      chair,
      s * 0.28,
      0.728,
      -0.02,
      0.075,
      0.02,
      0.255,
      0.009,
      0x464449,
      cover,
    );
    for (let i = 0; i < 12; i++) {
      const edge = (n) => backPoint(s * 0.235, 0.57 * (n / 12 - 0.5));
      rod(chair, edge(i), edge(i + 1), 0.027, dark);
    }
    for (let i = 0; i < 8; i++) {
      const edge = (n) => backPoint(0.47 * (n / 8 - 0.5), s * 0.285);
      rod(chair, edge(i), edge(i + 1), 0.027, dark);
    }
    rod(
      chair,
      [0, 0.702, 0.364],
      [s * 0.195, 0.91, 0.303],
      0.042,
      0x626368,
      metal,
    );
    rod(chair, [s * 0.16, 0.408, 0.14], [0, 0.629, 0.373], 0.052, dark);
  }
  rounded(chair, 0, 0.689, 0.357, 0.069, 0.243, 0.044, 0.018, dark);
  rounded(chair, 0, 0.754, 0.269, 0.382, 0.089, 0.044, 0.019, 0x424042);
  part(chair, 0, 1.139, 0.343, 0.105, 0.19, 0.022, dark);
  rounded(
    chair,
    0,
    1.24,
    0.32,
    0.35,
    0.15,
    0.091,
    0.044,
    0x454445,
    fabric,
  ).rotation.x = 0.17;
  // Articulated brass task light with a tapered shade and rolled lip.
  const lamp = group(room, f.deskLamp.position);
  part(lamp, 0, 0.013, 0, 0.191, 0.026, 0.191, gold, metal, cyl);
  part(lamp, 0, 0.033, 0, 0.143, 0.017, 0.143, dark, plain, cyl);
  for (const z of [-0.018, 0.018]) {
    rod(lamp, [0, 0.035, z], [0.113, 0.365, z], 0.013, gold, metal);
    rod(lamp, [0.113, 0.365, z], [-0.14, 0.604, z], 0.013, gold, metal);
  }
  for (const [x, y] of [
    [0, 0.055],
    [0.113, 0.365],
    [-0.14, 0.604],
  ]) {
    part(lamp, x, y, 0, 0.054, 0.061, 0.054, dark, plain, cyl).rotation.x =
      Math.PI / 2;
    part(lamp, x, y, 0, 0.028, 0.066, 0.028, gold, metal, cyl).rotation.x =
      Math.PI / 2;
  }
  const cap = group(lamp, [-0.14, 0.604, 0]);
  cap.rotation.z = -0.48;
  part(cap, 0, -0.055, 0, 0.073, 0.094, 0.073, gold, metal, cyl);
  part(
    cap,
    0,
    -0.133,
    0,
    1,
    1,
    1,
    0xb68a55,
    metal,
    new T.CylinderGeometry(0.045, 0.123, 0.116, 40),
  );
  part(cap, 0, -0.192, 0, 0.248, 0.009, 0.248, gold, metal, cyl);
  part(cap, 0, -0.199, 0, 0.235, 0.009, 0.235, 0xffe2ae, lit, cyl);
  part(cap, 0, -0.204, 0, 0.092, 0.062, 0.092, 0xfff3cd, lit, ball);
  glow(cap, 0, -0.22, 0, 0.65);
  const bulb = light(cap, 0, -0.258, 0, 1, 1.48);
  shadow(lamp, 0, -0.008, 0, 0.44, 0.35);
  // Porcelain cup, leather pad and brass trim.
  part(desk, 0.77, 0.818, -0.13, 0.109, 0.134, 0.109, white, plain, cyl);
  part(desk, 0.77, 0.8855, -0.13, 0.095, 0.002, 0.095, 0x302318, plain, cyl);
  part(
    desk,
    0.833,
    0.825,
    -0.13,
    1,
    1,
    1,
    white,
    plain,
    new T.TorusGeometry(0.033, 0.009, 8, 18),
  );
  shadow(desk, 0.77, 0.752, -0.13, 0.29, 0.29);
  part(desk, 0, 0.722, 0.425, 2.16, 0.004, 0.004, gold, metal);
  rounded(desk, 0.13, 0.754, 0.13, 0.82, 0.008, 0.45, 0.003, 0x332922, cover);
  const keys = bevel(0.024, 0.011, 0.024, 0.003, 1);
  function keyboard(p, x, y, z, width) {
    const body = group(p, [x, y, z]);
    body.scale.setScalar(width / 0.42);
    rounded(body, 0, 0, 0, 0.42, 0.017, 0.162, 0.007, 0x85898c, metal);
    rounded(body, 0, 0.008, 0, 0.412, 0.008, 0.155, 0.003, 0x232527);
    const rows = [
      "1 2 3 4 5 6 7 8 9 0 - = ⌫",
      "Q W E R T Y U I O P [ ] \\",
      "A S D F G H J K L \u003b Enter",
      "Z X C V B N M , . Shift",
      "Alt Ctrl Space Alt ← ↑ ↓ →",
    ];
    const legends = texture(1024, 384, (c) => {
      c.fillStyle = "#fef7df";
      c.textAlign = "center";
      c.font = "bold 18px monospace";
      rows.forEach((row, i) => {
        const labels = row.split(" ");
        const units = labels.map((key) =>
          key === "Space" ? 6 : key.length > 1 ? 1.55 : 1,
        );
        let offset = 0.016;
        const stride = 0.388 / units.reduce((a, b) => a + b);
        labels.forEach((key, j) => {
          const span = units[j] * stride;
          const u = offset + span / 2,
            v = 0.023 + i * 0.029;
          part(
            body,
            u - 0.21,
            0.017,
            v - 0.081,
            (span - 0.003) / 0.024,
            1,
            1,
            i === 0 && j === 0 ? gold : i === 4 ? 0x414349 : 0x26282d,
            plain,
            keys,
          );
          if (key !== "Space")
            c.fillText(key, (u / 0.42) * 1024, (v / 0.162) * 384 + 6);
          offset += span;
        });
      });
    });
    part(
      body,
      0,
      0.0228,
      0,
      0.42,
      0.162,
      1,
      0xdce6ed,
      new T.MeshBasicMaterial({
        map: legends,
        transparent: true,
        toneMapped: false,
        depthWrite: false,
      }),
      plane,
    ).rotation.x = -Math.PI / 2;
  }
  shadow(desk, 0.08, 0.759, 0.18, 0.69, 0.26);
  shadow(desk, -0.682, 0.751, 0.186, 0.53, 0.38);
  shadow(desk, 0, 0.751, -0.146, 0.62, 0.32);
  keyboard(desk, 0.09, 0.769, 0.18, 0.42);
  const mouse = group(desk, [0.424, 0.76, 0.191], -0.08);
  shadow(mouse, 0, 0.001, 0, 0.155, 0.178);
  part(mouse, 0, 0.014, 0, 0.077, 0.054, 0.119, 0xb5b8b9, metal, ball);
  part(mouse, 0, 0.024, 0, 0.076, 0.05, 0.119, white, plain, ball);
  part(mouse, 0, 0.042, -0.026, 0.0016, 0.015, 0.048, dark).rotation.x = -0.26;
  part(
    mouse,
    0,
    0.048,
    -0.018,
    0.021,
    0.009,
    0.021,
    dark,
    plain,
    cyl,
  ).rotation.z = Math.PI / 2;
  // A tilted charging stand next to the mouse, with a separate metal rim
  // and glass face. All dimensions and the zoom target use the same screen.
  const stand = group(desk, f.smartphone.deskOffset, f.smartphone.rotationY);
  shadow(stand, 0, 0.001, 0, 0.22, 0.21);
  rounded(stand, 0, 0.004, 0, 0.108, 0.008, 0.106, 0.003, dark, metal);
  rounded(stand, 0, 0.055, -0.029, 0.047, 0.105, 0.01, 0.004, dark, metal);
  const phone = group(stand, [0, 0.105, 0]);
  phone.rotation.x = -0.36;
  const phoneW = 0.079,
    phoneH = 0.166;
  function silhouette(w, h, r) {
    const path = new T.Shape();
    const x = w / 2 - r,
      y = h / 2 - r;
    path.absarc(x, y, r, 0, Math.PI / 2);
    path.absarc(-x, y, r, Math.PI / 2, Math.PI);
    path.absarc(-x, -y, r, Math.PI, Math.PI * 1.5);
    path.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2);
    return path;
  }
  const rim = new T.ExtrudeGeometry(silhouette(0.085, 0.172, 0.014), {
    depth: 0.008,
    bevelThickness: 0.001,
    bevelSize: 0.001,
    bevelSegments: 2,
    curveSegments: 6,
  });
  part(phone, 0, 0, -0.004, 1, 1, 1, 0xb6afa4, metal, rim);
  for (const y of [0.018, 0.04])
    rounded(phone, -0.044, y, 0, 0.002, 0.015, 0.004, 0.0008, dark, metal);
  rounded(phone, 0.044, 0.022, 0, 0.002, 0.023, 0.004, 0.0008, dark, metal);
  const bezel = new T.ShapeGeometry(silhouette(0.085, 0.172, 0.014), 8);
  part(phone, 0, 0, 0.0051, 1, 1, 1, 0x07090e, lit, bezel);
  const face = new T.ShapeGeometry(silhouette(phoneW, phoneH, 0.011), 8);
  const { position, uv } = face.attributes;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(
      i,
      position.getX(i) / phoneW + 0.5,
      position.getY(i) / phoneH + 0.5,
    );
  const phoneGlass = new T.MeshBasicMaterial({
    map: texture(360, 756, paintPhone),
    toneMapped: false,
  });
  part(phone, 0, 0, 0.0053, 1, 1, 1, 0xffffff, phoneGlass, face);

  const monitor = group(
    room,
    f.ultrawideMonitor.position,
    f.ultrawideMonitor.rotationY,
  );
  rounded(monitor, 0, -0.321, 0, 0.313, 0.015, 0.175, 0.006, 0x8f8c89, metal);
  rounded(
    monitor,
    0,
    -0.182,
    -0.044,
    0.065,
    0.277,
    0.036,
    0.01,
    0x69696b,
    metal,
  );
  rounded(monitor, 0, 0, -0.033, 0.263, 0.149, 0.057, 0.022, dark);
  // A separate hinge keeps the base level when the lid tilts.
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 6; i++)
      part(
        monitor,
        sign * (0.24 + i * 0.018),
        -0.183,
        0.011,
        0.011,
        0.001,
        0.002,
        0x656870,
        metal,
      );
  }
  const basePlate = group(desk, [-0.683, 0.9, 0.023], 0.06);
  for (const s of [-1, 1])
    part(
      basePlate,
      s * 0.131,
      -0.129,
      0.012,
      0.018,
      0.082,
      0.018,
      0x999da3,
      metal,
      cyl,
    ).rotation.z = Math.PI / 2;
  const laptop = group(basePlate, [0, -0.006, -0.011]);
  laptop.rotation.x = -0.18;
  keyboard(basePlate, 0, -0.137, 0.09, 0.349);
  rounded(
    basePlate,
    0,
    -0.141,
    0.157,
    0.38,
    0.014,
    0.299,
    0.006,
    0x999a9a,
    metal,
  );
  rounded(
    basePlate,
    0,
    -0.133,
    0.239,
    0.158,
    0.003,
    0.092,
    0.001,
    0x777a7b,
    metal,
  );
  function screen(p, w, h, small) {
    rounded(p, 0, 0, 0, w + 0.014, h + 0.015, 0.022, 0.006, 0x1c1e22);
    const map = texture(small ? 1024 : 1536, 640, (c) =>
      paintDisplay(c, small),
    );
    map.anisotropy = 4;
    const display = new T.MeshBasicMaterial({ map, toneMapped: false });
    if (!small) display.userData.searchField = hitsSearch;
    part(p, 0, 0, 0.0112, w, h, 1, 0xffffff, display, plane);
    part(p, 0, 0, -0.011, 0.994 * w, 0.989 * h, 0.004, 0x64676f, metal);
    part(
      p,
      0,
      h / 2 + 0.003,
      0.0114,
      0.004,
      0.004,
      0.002,
      0x202834,
      plain,
      ball,
    );
    if (small)
      part(p, 0, -h / 2 - 0.003, 0.0114, 0.342, 0.004, 0.001, 0x373b42, metal);
    part(
      p,
      w * 0.43,
      -h / 2 - 0.003,
      0.0113,
      0.008,
      0.0018,
      0.001,
      0xade3da,
      lit,
    );
    return display;
  }
  screen(monitor, 0.88, 0.36, false);
  const laptopScreen = screen(laptop, 0.369, 0.23, true);
  // Retain object identity for ray picking after batching.
  room.updateMatrixWorld(true);
  function ancestor(obj, root) {
    while (obj && obj !== root) obj = obj.parent;
    return !!obj;
  }
  // Check the individual devices before their parent desk.
  const targets = [
    [meeting, 0],
    [monitor, 1],
    [stand, 2],
    [basePlate, 3],
    [chair, 1],
    [desk, 1],
  ];
  // From outside, keycaps and book spines occupy only a few pixels.
  // Share the instance transforms and materials across both detail levels.
  const distant = new Map([
    [binding, new T.BoxGeometry(0.05, 0.28, 0.02)],
    [keys, new T.BoxGeometry(0.024, 0.011, 0.024)],
    [blade, leaf(2, 5)],
  ]);
  const details = [];
  const pickable = [];
  for (const { mat, geo, list } of batches.values()) {
    for (const root of [room, roof, south]) {
      const parts = list.filter(
        ({ obj }) =>
          (ancestor(obj, roof) ? roof : ancestor(obj, south) ? south : room) ===
          root,
      );
      if (!parts.length) continue;
      geo.computeBoundingBox();
      const batch = new T.InstancedMesh(geo, mat, parts.length);
      batch.userData.ids = parts.map(({ obj, color }, i) => {
        batch.setMatrixAt(i, obj.matrixWorld);
        batch.setColorAt(i, new T.Color(color));
        const target = targets.find(([root]) => ancestor(obj, root));
        obj.removeFromParent();
        return target?.[1] ?? -1;
      });
      if (distant.has(geo))
        details.push({ batch, full: geo, simple: distant.get(geo) });
      root.add(batch);
      if (mat !== glass && mat !== shade && mat !== wash) pickable.push(batch);
    }
  }
  const probe = environment(T, renderer, scene);
  const sun = new T.DirectionalLight(0xffd4aa, 2);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -7,
    right: 7,
    top: 6,
    bottom: -6,
    near: 0.1,
    far: 35,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.006;
  sun.shadow.bias = -0.00018;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  function quality(high) {
    probe(high);
    glass.opacity = high ? 0.19 : 0.105;
    glass.envMap = scene.environment;
    metal.envMap = scene.environment;
    glass.envMapIntensity = high ? 1.3 : 0.62;
    glass.needsUpdate = true;
  }
  quality(false);
  const fog = new T.Fog(0x9296b2, 35, 124);
  scene.fog = fog;
  for (const mesh of pickable) {
    mesh.castShadow = mesh.material !== glass && mesh.parent !== roof;
    mesh.receiveShadow = true;
  }
  const hemi = new T.HemisphereLight(0xcde2ff, 0xe1bca6, 1.5);
  scene.add(sun, hemi);
  const city = new T.Mesh(
    new T.CylinderGeometry(60, 60, 83, 96, 1, true),
    new T.MeshBasicMaterial({ map: sky, side: T.BackSide, toneMapped: false }),
  );
  sky.wrapS = T.MirroredRepeatWrapping;
  sky.repeat.x = 2;
  sky.offset.x = 0.07;
  city.position.y = 5;
  scene.add(city);
  scene.background = new T.Color(0x181d24);
  function theme(id) {
    const preset = config.lightingPresets.find((t) => t.id === id);
    daylight.value = id === "siang" ? 1 : 0;
    sun.color.set(preset.sunColor);
    sun.position.fromArray(preset.sunPosition);
    sun.intensity = preset.sunIntensity * 0.8;
    hemi.intensity = preset.ambientIntensity * 1.7;
    bulb.intensity = preset.deskLampIntensity * 0.45;
    city.material.color.set(
      { siang: 0xffffff, golden_hour: 0xffeedf, malam: 0x9aa9d5 }[id],
    );
    scene.background.set(preset.skyTopColor);
    scene.environmentIntensity = 0.15 + preset.ambientIntensity * 0.28;
    fog.color.set(preset.skyHorizonColor);
    fog.far = id === "siang" ? 148 : 185;
  }
  // Preserve bright windows when darkening the sky at night.
  const daylight = { value: 0 };
  city.material.onBeforeCompile = (shader) => {
    shader.uniforms.daylight = daylight;
    shader.fragmentShader =
      "uniform float daylight;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
 #include <map_fragment>
 vec3 rgb=diffuseColor.rgb;
 float lum=dot(rgb,vec3(.25,.6,.15));
 vec3 day=mix(vec3(.18,.31,.49),vec3(.96,.95,.91),sqrt(lum));
 diffuseColor.rgb=mix(rgb,day,smoothstep(.39,.54,vMapUv.y)*daylight);
 `,
      );
  };
  theme(config.meta.defaultLighting);
  return {
    room,
    city,
    fog,
    portrait: print,
    laptopScreen,
    setDistant(value) {
      for (const { batch, full, simple } of details)
        batch.geometry = value ? simple : full;
    },
    quality,
    pickable,
    theme,
    displays: {
      1: { width: 0.88, height: 0.36, normal: monitor.getWorldDirection(V()) },
      2: {
        width: phoneW,
        height: phoneH,
        normal: phone.getWorldDirection(V()),
      },
      3: { width: 0.369, height: 0.23, normal: laptop.getWorldDirection(V()) },
    },
    anchors: [
      V(-2.3, 0.83, 0.735),
      monitor.localToWorld(V(0, 0, 0.0112)),
      phone.localToWorld(V(0, 0, 0.0053)),
      laptop.localToWorld(V(0, 0, 0.0112)),
    ],
  };
}
