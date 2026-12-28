import { bakeMeshes, projectLight, roomLighting } from "./static-room.js";
import { paintDisplay, paintPhone, hitsSearch } from "./displays.js";
import { environment, parquet, skyGLSL } from "./materials.js";
import { shapes } from "./shapes.js";
// Dimensions in metres. Static parts sharing geometry and finish are batched.
export function build(
  T,
  scene,
  config,
  sky,
  renderer,
  finishes,
  atlas,
  constrained,
) {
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

  const { timber, fabric, metal, plaster, glass, cover, hdr } = finishes;
  const lighting = roomLighting(T, atlas, hdr);
  metal.envMapIntensity = 0.62;
  const { bevel, leaf } = shapes(T);
  const plain = new T.MeshStandardMaterial({ roughness: 0.52 });
  const lit = new T.MeshBasicMaterial({ toneMapped: false });
  const dark = 0x25272b,
    oak = 0x996443,
    gold = 0xe4b675,
    white = 0xeee4d2;
  const plane = new T.PlaneGeometry();
  function rounded(p, x, y, z, w, h, d, r, color, material = plain) {
    return part(
      p,
      x,
      y,
      z,
      1,
      1,
      1,
      color,
      material,
      bevel(w, h, d, r, r > 0.015 ? 2 : 1),
    );
  }
  const cube = new T.BoxGeometry(),
    cyl = new T.CylinderGeometry(0.5, 0.5, 1, 16),
    ball = new T.SphereGeometry(0.5, 14, 9);
  const surfaces = new Map();
  function surface(mat, name) {
    const m = mat.clone();
    surfaces.set(m, name);
    return m;
  }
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
    opacity: atlas ? 0.53 : 1,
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
  const floor = parquet(T, timber, rand);
  floor.material.userData.parquet = true;
  part(
    room,
    0,
    0,
    0,
    1,
    1,
    1,
    0xffffff,
    surface(floor.material, "floor"),
    floor.geometry,
  ).rotation.x = -Math.PI / 2;
  // Darken the grooves and ends of the battens without a shadow map.
  const slat = new T.BoxGeometry(1, 1, 1, 2, 2, 2);
  const tones = [];
  const coords = slat.attributes.position;
  for (let i = 0; i < coords.count; i++) {
    const edge = Math.abs(coords.getY(i));
    const end = Math.abs(coords.getX(i));
    const value =
      (1 - 0.51 * Math.pow(edge * 2, 4)) * (1 - 0.57 * Math.pow(end * 2, 9));
    tones.push(value, value, value);
  }
  slat.setAttribute("color", new T.Float32BufferAttribute(tones, 3));
  const walnutFinish = timber.clone();
  walnutFinish.vertexColors = true;
  walnutFinish.userData.batten = true;
  walnutFinish.roughness = 0.84;
  const backWood = surface(walnutFinish, "back"),
    roofWood = surface(walnutFinish, "roof");
  const walnut = [0x926441, 0x74503a, 0x9b704c, 0x7e573e];
  const slatColor = () => walnut[Math.floor(rand() * walnut.length)];
  part(room, -5, 1.6, 0, 0.1, 3.2, 7, 0xefe0c9, surface(plaster, "wall"));
  part(room, -4.94, 0.056, 0, 0.05, 0.112, 7, white, plaster);
  part(south, 0, 1.6, 3.54, 10, 3.2, 0.07, 0x291810);
  part(south, -2.72, 1.6, 3.495, 4.55, 3.2, 0.04, 0xefe0c9, plaster);
  for (let x = -0.44; x < 5; x += 0.106)
    part(
      south,
      x,
      1.6,
      3.46,
      3.2,
      0.091,
      0.09,
      slatColor(),
      backWood,
      slat,
    ).rotation.z = Math.PI / 2;

  const { width, height, centerZ } = config.layout.walls.west.entranceDoor;
  const door = group(room, [-4.92, 0, centerZ], Math.PI / 2);
  part(
    door,
    0,
    height / 2,
    0,
    width + 0.12,
    height + 0.12,
    0.09,
    0x492b1a,
    timber,
  );
  part(door, 0, height / 2, 0.045, width, height, 0.027, 0x241814);
  part(
    door,
    0,
    height / 2,
    0.067,
    height - 0.024,
    width - 0.025,
    0.032,
    0x815032,
    timber,
  ).rotation.z = Math.PI / 2;
  part(door, -0.49, 1.04, 0.09, 0.047, 0.22, 0.018, gold, metal);
  rod(door, [-0.49, 1.09, 0.09], [-0.49, 1.09, 0.165], 0.024, gold, metal);
  rod(door, [-0.49, 1.09, 0.165], [-0.34, 1.09, 0.165], 0.021, gold, metal);
  part(door, -0.79, 1.2, 0.037, 0.078, 0.106, 0.018, white);

  for (const [x, z, w, posts, a] of [
    [0, -3.5, 10, config.layout.walls.north.mullions, 0],
    [5, 0, 7, config.layout.walls.east.mullions, -Math.PI / 2],
  ]) {
    const wall = group(room, [x, 0, z], a);
    part(wall, 0, 1.6, 0, w, 3.2, 1, 0x86aed2, glass, plane);
    for (const post of posts)
      part(wall, post, 1.6, 0, 0.054, 3.2, 0.105, 0x19191b, metal);
    for (const y of [0.075, 3.11]) part(wall, 0, y, 0, w, 0.15, 0.16, dark);
    part(wall, 0, 0.05, 0.07, w, 0.1, 0.1, white, plaster);
  }
  part(roof, 0, 3.25, 0, 10, 0.1, 7, 0x25160f);
  for (let x = -4.95; x < 5; x += 0.111)
    part(
      roof,
      x,
      3.15,
      0,
      7,
      0.11,
      0.094,
      slatColor(),
      roofWood,
      slat,
    ).rotation.y = Math.PI / 2;
  for (const x of [-3.95, -1.2, 1.65, 3.98]) {
    part(roof, x, 3.092, 0, 0.098, 0.018, 6.78, 0x483323, metal);
    part(roof, x, 3.079, 0, 0.055, 0.012, 6.72, 0xffecd2, lit);
  }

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
      c.fillStyle = i % 3 ? "#f6dfae" : "#fff7e5";
      for (const y of [-228, 222]) c.fillRect(-53, y, 106, 3);
      c.fillRect(-18, 148, 36, 34);
      c.fillRect(-8, -181, 16, 16);
      c.font = "bold 23px Georgia";
      c.fillText("0" + (i + 1), -14, -125);

      c.fillRect(-48, -213, 96, 6);
      c.fillRect(-48, 207, 96, 6);
      c.rotate(-Math.PI / 2);
      c.font = i % 2 ? "bold 54px Georgia" : "bold 52px Arial";
      c.textAlign = "center";
      c.fillText(title, -4, 14, 226);
      c.restore();
    }
  });
  const foil = new T.MeshBasicMaterial({
    map: ink,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const spines = titles.map((_, i) => {
    const geo = plane.clone();
    const uv = geo.attributes.uv;
    for (let j = 0; j < uv.count; j++)
      uv.setX(j, (uv.getX(j) + i) / titles.length);
    return geo;
  });
  const colors = [
    0x394756, 0xbd5e32, 0xe4d9be, 0x802e22, 0x232832, 0x354f47, 0xaf7538,
    0xc5aca0,
  ];

  function book(p, w, h, d, tint) {
    // A closed volume needs only one solid and two inset page edges.
    part(p, 0, 0, 0, w, h, d, tint, cover);
    for (const sign of [-1, 1])
      part(
        p,
        0,
        sign * (h / 2 + 0.0002),
        0,
        w - 0.006,
        d - 0.012,
        1,
        0xe2d4b7,
        plain,
        plane,
      ).rotation.x = (-sign * Math.PI) / 2;
    const type = Math.floor(rand() * spines.length);
    part(
      p,
      0,
      0,
      d / 2 + 0.0005,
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
      const lean = j === n - 1 && x - start < 0.69 && n % 2 ? -0.29 : 0;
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
    g.addColorStop(0, "#ffc476ef");
    g.addColorStop(0.42, "#e581313d");
    g.addColorStop(1, "#100704a5");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    const edge = c.createLinearGradient(0, 0, 128, 0);
    edge.addColorStop(0, "#220f04aa");
    edge.addColorStop(0.18, "#220f0400");
    edge.addColorStop(0.82, "#220f0400");
    edge.addColorStop(1, "#220f04aa");
    c.fillStyle = edge;
    c.fillRect(0, 0, 128, 128);
  });
  strip.wrapS = T.RepeatWrapping;
  strip.repeat.x = 4;
  const wash = new T.MeshBasicMaterial({
    map: strip,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  // Small framed landscapes on the shelves, all sharing one painted print.
  const landscape = new T.MeshBasicMaterial({
    map: texture(256, 320, (c) => {
      c.fillStyle = "#e9c9a3";
      c.fillRect(0, 0, 256, 320);
      c.fillStyle = "#bb633e";
      c.beginPath();
      c.arc(164, 97, 46, 0, Math.PI * 2);
      c.fill();
      ["#a97961", "#784c35", "#434a42", "#222d28"].forEach((tone, i) => {
        c.fillStyle = tone;
        c.beginPath();
        c.moveTo(0, 320);
        for (let x = 0; x <= 256; x += 2)
          c.lineTo(
            x,
            148 + i * 38 + 32 * Math.cos(x / 60 + 2 * i) + 9 * Math.sin(x / 22),
          );
        c.lineTo(256, 320);
        c.fill();
      });
    }),
    toneMapped: false,
  });
  function framedPrint(bay, x, angle) {
    const mount = group(bay, [x, 0.151, 0.01], angle);
    mount.rotation.x = -0.15;
    part(mount, 0, 0, 0, 0.226, 0.301, 0.019, 0x382515, timber);
    part(mount, 0, 0, 0.01, 0.209, 0.279, 0.006, white);
    part(mount, 0, 0, 0.014, 0.18, 0.231, 1, 0xffffff, landscape, plane);
  }
  const orbitRing = new T.TorusGeometry(0.135, 0.005, 7, 36);
  const shelving = f.builtInShelving;
  const side = group(room, shelving.position, Math.PI / 2);
  const rear = group(room, shelving.rearPosition, Math.PI);
  side.scale.x = shelving.size.depth / 4;
  rear.scale.y = side.scale.y = shelving.size.height / 2.6;
  function library(shelf, offset) {
    part(shelf, 0, 1.3, -0.2, 4, 2.6, 0.08, 0x703f27, timber);
    for (let i = -2; i <= 2; i++)
      part(shelf, i * 0.99, 1.3, 0, 2.6, 0.049, 0.5, oak, timber).rotation.z =
        Math.PI / 2;
    for (let i = 0; i <= 5; i++) {
      const y = 0.4 + i * 0.44;
      rounded(shelf, 0, y, 0, 4, 0.045, 0.5, 0.006, 0x804a2a, timber);
      part(shelf, 0, y - 0.026, 0.21, 3.94, 0.01, 0.024, 0xffda95, lit);
      if (i === 5) break;
      part(shelf, 0, y + 0.22, -0.158, 3.95, 0.4, 1, 0xffffff, wash, plane);
      for (let j = -2; j < 2; j++) {
        const bay = group(shelf, [j * 0.99 + 0.495, y + 0.024, 0.082]);
        shadow(bay, 0, 0.001, 0, 1.04, 0.34);
        const decor = (i * 3 + j + 2 + offset) % 8;
        if ((i + offset + j * 2) % 5 === 1 && i < 4) {
          framedPrint(bay, 0.249, -0.19);
          books(bay, -0.42, 0, 0, 7);
        } else if (i === 4 && (j === -2 || j === 0)) {
          books(bay, -0.425, 0, 0, 7);
        } else if (decor === 0) {
          for (const x of [-0.2, 0.2]) {
            part(bay, x, 0.094, 0, 0.365, 0.185, 0.25, 0x70513c, cover);
            part(bay, x, 0.19, 0, 0.372, 0.018, 0.258, 0x916f50, cover);
            part(bay, x, 0.11, 0.128, 0.116, 0.041, 0.009, gold, metal);
            part(bay, x, 0.11, 0.134, 0.096, 0.025, 0.005, white);
          }
        } else if (decor === 3) {
          const award = group(bay, [-0.16, 0.168, 0], 0.11);
          award.rotation.x = -0.13;
          part(award, 0, 0, 0, 0.438, 0.33, 0.026, 0x442615, timber);
          part(award, 0, 0, 0.014, 0.406, 0.301, 0.005, gold, metal);
          part(award, 0, 0, 0.018, 0.394, 0.288, 0.005, white);
          for (let k = 0; k < 5; k++)
            part(
              award,
              0,
              0.086 - k * 0.027,
              0.022,
              k === 0 ? 0.13 : 0.26,
              k === 0 ? 0.013 : 0.004,
              0.002,
              0x815635,
            );
          part(award, 0, -0.085, 0.024, 0.063, 0.063, 0.009, gold, metal, ball);
          books(bay, 0.138, 0, 0, 4);
        } else if (decor === 5) {
          part(bay, 0, 0.021, 0, 0.195, 0.041, 0.195, dark, plain, cyl);
          part(bay, 0, 0.17, 0, 0.084, 0.084, 0.084, gold, metal, ball);
          for (let k = 0; k < 3; k++)
            part(bay, 0, 0.17, 0, 1, 1, 1, gold, metal, orbitRing).rotation.set(
              k * 0.65,
              0.45 - k * 0.46,
              0,
            );
          books(bay, -0.433, 0, 0, 4);
        } else if (decor === 2) {
          for (let k = 0; k < 4; k++) {
            const volume = group(
              bay,
              [0.158 + rand() * 0.038, 0.026 + k * 0.052, 0],
              (rand() - 0.5) * 0.13,
            );
            volume.rotation.z = Math.PI / 2;
            book(
              volume,
              0.052,
              0.34 + rand() * 0.09,
              0.218,
              colors[(k + i + 1) % 8],
            );
          }
          part(bay, -0.238, 0.13, 0, 0.207, 0.26, 0.207, white, plain, ball);
          part(bay, -0.238, 0.25, 0, 0.084, 0.095, 0.084, white, plain, cyl);
        } else {
          books(bay, -0.409, 0, 0, 8 + Math.floor(rand() * 6));
        }
      }
    }
    part(shelf, 0, 0.2, 0, 4, 0.4, 0.48, oak, timber);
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
    shadow(shelf, 0, 0.002, 0.25, 5.3, 1.72);
  }
  library(side, 0);
  library(rear, 3);
  light(room, -3.47, 2.1, 2.02, 2.1, 3.8);
  const cabinet = group(room, f.credenza.position, Math.PI);
  part(cabinet, 0, 0.39, 0, 2.6, 0.77, 0.55, 0x613c26, timber);
  part(cabinet, 0, 0.78, 0, 2.66, 0.04, 0.58, oak, timber);
  for (let i = -1; i <= 1; i++) {
    part(cabinet, i * 0.86, 0.42, 0.277, 0.848, 0.64, 0.025, oak, timber);
    part(cabinet, i * 0.86, 0.651, 0.305, 0.19, 0.012, 0.03, gold, metal);
  }
  books(cabinet, -1.23, 0.8, 0.065, 8);

  // A matted portrait on the slatted wall directly behind the chair.
  const frame = group(south, [1.36, 1.8, 3.36], Math.PI);
  rounded(frame, 0, 0, 0, 1.02, 1.28, 0.08, 0.009, 0x30251e, timber);
  part(frame, 0, 0, 0.043, 0.965, 1.225, 0.009, gold, metal);
  part(frame, 0, 0, 0.051, 0.932, 1.19, 0.006, 0xfff0d5);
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
  part(frame, 0, 0, 0.059, 0.816, 1.02, 1, 0xffffff, print, plane);
  for (const x of [-0.23, 0.23])
    rod(frame, [x, 0.74, -0.03], [x, 0.74, 0.17], 0.016, gold, metal);
  rounded(frame, 0, 0.74, 0.17, 0.73, 0.05, 0.065, 0.01, gold, metal);
  part(frame, 0, 0.713, 0.17, 0.68, 0.005, 0.044, 0xffdfa1, lit);

  const blade = leaf(4, 6),
    smallLeaf = leaf(2, 4);
  const foliage = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    roughness: 0.48,
  });
  foliage.userData.leaf = true;
  foliage.map = texture(128, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 128, 0);
    for (const [x, tone] of [
      [0, "#97ab76"],
      [0.48, "#cee7b8"],
      [0.5, "#fffdd1"],
      [0.52, "#9cbe82"],
      [1, "#f3ffd7"],
    ])
      g.addColorStop(x, tone);
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 256);
    c.strokeStyle = "#ffffff44";
    for (let i = 0; i <= 272; i += 15)
      for (const x of [0, 128]) {
        c.beginPath();
        c.moveTo(64, i);
        c.quadraticCurveTo(64, i - 6, x, i - 28);
        c.stroke();
      }
  });
  const pot = new T.CylinderGeometry(0.2, 0.145, 0.38, 40);
  light(frame, 0, 0.71, 0.31, 0.89, 0.82);
  glow(frame, 0, 0.706, 0.109, 0.56);
  function plant(parent, x, y, z, s, narrow = false) {
    const p = group(parent, [x, y, z]);
    p.scale.setScalar(s);
    part(p, 0, 0.19, 0, 1, 1, 1, 0xd4b99d, plaster, pot);
    part(p, 0, 0.363, 0, 0.405, 0.036, 0.405, 0xb69472, plaster, cyl);
    part(p, 0, 0.381, 0, 0.376, 0.009, 0.376, 0x241910, plain, cyl);
    const green = [0x395b29, 0x234321, 0x608139, 0x324f24];
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4,
        t = i / 24,
        r = 0.052 + (1 - t) * (0.06 + rand() * 0.13);
      const h = narrow ? 0.39 : 0.49 + t * 0.83 + rand() * 0.16;
      const end = [r * Math.sin(a), h, r * Math.cos(a)];
      if (!narrow) rod(p, [0, 0.33, 0], end, 0.012, 0x46502a);
      const l = part(
        p,
        ...end,
        narrow ? 0.102 : 0.19 + rand() * 0.13,
        narrow ? 0.48 + rand() * 0.6 : 0.39 + rand() * 0.29,
        narrow ? 0.14 : 0.43,
        green[i % 4],
        foliage,
        s < 0.4 ? smallLeaf : blade,
      );
      l.rotation.set(
        (1 - t) * (narrow ? 0.35 : 1.08) + rand() * 0.25,
        a,
        rand() * 0.4 - 0.2,
        "YXZ",
      );
    }
    shadow(p, 0, 0.004, 0, 1.1, 1);
  }
  for (const p of f.plants) {
    const narrow = p.type === "snake_plant";
    plant(room, ...p.position, narrow ? 0.75 : 1.1, narrow);
  }
  plant(room, 4.37, 0, -2.06, 0.76);
  plant(room, 4.51, 0, -1.07, 0.62, true);
  plant(cabinet, 1.05, 0.8, 0, 0.285);
  for (const shelf of [side, rear]) {
    for (const x of [-1.18, 0.8]) {
      plant(shelf, x, 2.184, 0.1, 0.196);
      for (let i = 0; i < 16; i++) {
        const a = i * 0.44;
        const l = part(
          shelf,
          x + 0.072 * Math.sin(a),
          2.25 - i * 0.027,
          0.28 + 0.028 * Math.cos(a),
          0.092,
          0.12,
          0.06,
          0x4d6d30,
          foliage,
          smallLeaf,
        );
        l.rotation.z = Math.PI + 0.86 * Math.cos(a * 4);
      }
    }
  }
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
  part(meeting, 0, 0.7295, 0, 1, 1, 1, 0x965132, surface(timber, "table"), top);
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
    c.fillText("Alfikri", 32, 130);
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
  const tea = group(meeting, [-0.104, 0.741, -0.222], 0.15);
  shadow(tea, 0, 0.001, 0, 0.42, 0.33);
  const porcelain = 0xe7cda4;
  part(tea, 0, 0.086, 0, 0.235, 0.197, 0.213, porcelain, plain, ball);
  part(tea, 0, 0.018, 0, 0.145, 0.034, 0.145, porcelain, plain, cyl);
  part(tea, 0, 0.167, 0, 0.158, 0.024, 0.158, porcelain, plain, cyl);
  part(tea, 0, 0.192, 0, 0.041, 0.036, 0.041, gold, metal, ball);
  part(
    tea,
    -0.112,
    0.104,
    0,
    1,
    1,
    1,
    porcelain,
    plain,
    new T.TorusGeometry(0.063, 0.012, 8, 24),
  );
  part(
    tea,
    0.131,
    0.112,
    0,
    1,
    1,
    1,
    porcelain,
    plain,
    new T.CylinderGeometry(0.017, 0.033, 0.156, 16),
  ).rotation.z = -0.88;
  // Curved wraparound backrest and piping follow the same arc.
  const backAngle = 1.31;
  function curvePoint(a, y, r) {
    const radius = r;
    return new T.Vector3(
      radius * Math.sin(a),
      y - 0.099 * a * a,
      0.036 - radius * Math.cos(a) - 0.11 * (y - 0.59),
    );
  }
  function rail(y, r) {
    const points = Array.from({ length: 25 }, (_, i) => {
      const a = backAngle * (i / 12 - 1);
      const p = curvePoint(a, y, r);
      if (y < 0.7) p.y += 0.098 * a * a;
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
    seamBottom = rail(0.467, 0.299);
  const shell = new T.BoxGeometry(1, 1, 1, 28, 5, 2);
  const vertices = shell.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const a = vertices.getX(i) * 2 * backAngle;
    const t = vertices.getY(i) + 0.5;
    const point = curvePoint(
      a,
      0.467 + 0.453 * t,
      0.299 - vertices.getZ(i) * 0.064,
    );
    point.y += 0.098 * a * a * (1 - t);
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
    rounded(p, 0, 0.484, 0, 0.554, 0.109, 0.513, 0.053, 0xad633f, cover);
    part(p, 0, 0, 0, 1, 1, 1, 0x884125, cover, shell);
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
  // Two separate ceiling mounts and staggered brass shades.
  const [tableX, , tableZ] = f.meetingTable.position;
  const diffuser = new T.MeshBasicMaterial({
    map: texture(128, 128, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, "#9f6226");
      g.addColorStop(0.47, "#ffde91");
      g.addColorStop(0.86, "#ffffdf");
      g.addColorStop(1, "#fff8e1");
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    }),
    toneMapped: false,
  });
  const bell = new T.LatheGeometry(
    [
      [0.185, 0],
      [0.186, 0.008],
      [0.18, 0.014],
      [0.18, 0.036],
      [0.176, 0.063],
      [0.163, 0.093],
      [0.125, 0.121],
      [0.063, 0.144],
      [0.032, 0.154],
      [0.026, 0.176],
      [0.001, 0.176],
    ].map(([r, y]) => new T.Vector2(r, y)),
    40,
  );
  for (const [x, y] of [
    [-0.264, 2.18],
    [0.264, 1.95],
  ]) {
    const pendant = group(roof, [tableX + x, y, tableZ]);
    const drop = 3.1 - y;
    part(pendant, 0, drop, 0, 0.134, 0.039, 0.134, gold, metal, cyl);
    rod(pendant, [0, drop, 0], [0, 0.15, 0], 0.012, gold, metal);
    part(pendant, 0, 0.167, 0, 0.079, 0.062, 0.079, gold, metal, cyl);
    part(pendant, 0, 0, 0, 1, 1, 1, gold, metal, bell);
    part(
      pendant,
      0,
      -0.002,
      0,
      0.374,
      0.012,
      0.374,
      0x895028,
      metal,
      new T.CylinderGeometry(0.5, 0.5, 1, 40),
    );
    for (const h of [0.186, 0.199, 0.213])
      part(pendant, 0, h, 0, 0.061, 0.01, 0.061, 0xb4854a, metal, cyl);
    part(pendant, 0, 0, 0, 0.359, 0.123, 0.359, 0xffffff, diffuser, ball);
    glow(pendant, 0, -0.064, 0, 0.39);
  }
  light(room, tableX, 1.81, tableZ, 2.5, 3.6);
  light(room, 1.3, 2.49, -0.61, 2.8, 3.48);

  shadow(room, 2, 0.005, 3.02, 4, 1.85);

  const desk = group(room, f.executiveDesk.position, f.executiveDesk.rotationY);
  const { width: deskWidth, depth: deskDepth } = f.executiveDesk.size;
  rounded(
    desk,
    0,
    0.721,
    0,
    deskWidth,
    0.058,
    deskDepth,
    0.011,
    oak,
    surface(timber, "desk"),
  );
  rounded(
    desk,
    0,
    0.672,
    0,
    deskWidth - 0.116,
    0.048,
    deskDepth - 0.128,
    0.007,
    0x57341f,
    timber,
  );
  for (const x of [-1.195, 1.195])
    for (const z of [-0.394, 0.394]) {
      rounded(desk, x, 0.37, z, 0.076, 0.609, 0.076, 0.008, 0x71462e, timber);
      part(desk, x, 0.05, z, 0.077, 0.05, 0.077, gold, metal);
      shadow(desk, x, 0.028, z, 0.32, 0.32);
    }
  rounded(desk, 0.841, 0.503, 0, 0.57, 0.31, 0.69, 0.009, 0x7b492b, timber);
  for (const h of [0.423, 0.571]) {
    part(desk, 0.841, h, 0.35, 0.546, 0.138, 0.021, oak, timber);
    part(desk, 0.841, h, 0.37, 0.15, 0.012, 0.026, gold, metal);
  }
  plant(desk, -1.058, 0.751, 0.193, 0.205);
  const pencils = group(desk, [0.866, 0.751, 0.134]);
  part(pencils, 0, 0.061, 0, 0.091, 0.122, 0.091, 0x6e4632, cover, cyl);
  part(pencils, 0, 0.122, 0, 0.093, 0.006, 0.093, gold, metal, cyl);
  part(pencils, 0, 0.126, 0, 0.083, 0.004, 0.083, dark, plain, cyl);
  for (let i = -2; i <= 2; i++)
    rod(
      pencils,
      [i * 0.013, 0.11, 0],
      [i * 0.024, 0.21 + 0.013 * Math.cos(i * 2), 0.02 * Math.sin(i)],
      0.009,
      i % 2 ? dark : gold,
    );
  const notes = group(desk, [1.018, 0.752, -0.25], 0.18);
  shadow(notes, 0, -0.001, 0, 0.65, 0.42);
  part(notes, 0, 0.006, 0, 0.39, 0.012, 0.224, 0x583327, cover);
  for (const x of [-0.094, 0.094]) {
    part(notes, x, 0.016, 0, 0.184, 0.014, 0.213, white);
    for (let i = 0; i < 10; i++)
      part(notes, x, 0.0232, i * 0.018 - 0.08, 0.155, 0.0002, 0.001, 0xc3b497);
  }
  rod(notes, [-0.14, 0.03, -0.054], [-0.061, 0.03, 0.061], 0.011, dark);
  const headset = group(desk, [-1.082, 0.751, -0.167], -0.54);
  part(headset, 0, 0.009, 0, 0.15, 0.018, 0.15, dark, plain, cyl);
  rod(headset, [0, 0, 0], [0, 0.282, 0], 0.014, 0x78716a, metal);
  part(
    headset,
    0,
    0.17,
    0,
    1,
    1,
    1,
    dark,
    plain,
    new T.TorusGeometry(0.115, 0.013, 8, 26, Math.PI),
  );
  for (const x of [-0.108, 0.108]) {
    part(headset, x, 0.134, 0, 0.059, 0.138, 0.101, dark, plain, ball);
    part(
      headset,
      x * 1.18,
      0.134,
      0,
      0.032,
      0.11,
      0.082,
      0x797574,
      metal,
      ball,
    );
  }
  const rug = group(desk, [0, 0, 0]);
  // Larger, uneven loops remain visible at grazing angles along the floor.
  const weave = texture(512, 512, (c) => {
    c.fillStyle = "#8e7258";
    c.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 4) {
      for (let x = -4; x < 512; x += 4) {
        const brightness = 154 + Math.floor(rand() * 100);
        c.fillStyle =
          "rgb(" + brightness + "," + brightness + "," + brightness + ")";
        c.fillRect(x + (y % 8) / 2, y, 3, 3);
      }
    }
  });
  weave.anisotropy = 4;
  const jute = fabric.clone();
  jute.map = weave;

  part(
    rug,
    0,
    0.013,
    0.25,
    3.55,
    0.024,
    2.65,
    0xffe3b4,
    surface(jute, "floor"),
  );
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
        0x9f7953,
      );
      part(
        rug,
        s * (1.7 - inset),
        0.026,
        0.25,
        0.012,
        0.001,
        2.51 - 2 * inset,
        0x9f7953,
      );
    }
  }
  shadow(desk, 0, 0.028, 0, 3.5, 2);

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
  shadow(lamp, 0, 0.002, 0, 0.44, 0.35);
  // Porcelain cup, leather pad and brass trim.
  part(desk, 0.705, 0.818, -0.175, 0.109, 0.134, 0.109, white, plain, cyl);
  part(desk, 0.705, 0.8855, -0.175, 0.095, 0.002, 0.095, 0x302318, plain, cyl);
  part(
    desk,
    0.768,
    0.825,
    -0.175,
    1,
    1,
    1,
    white,
    plain,
    new T.TorusGeometry(0.033, 0.009, 8, 18),
  );
  shadow(desk, 0.705, 0.752, -0.175, 0.29, 0.29);
  part(desk, 0, 0.722, 0.48, 2.56, 0.004, 0.004, gold, metal);
  rounded(desk, 0.13, 0.754, 0.13, 0.82, 0.008, 0.45, 0.003, 0x332922, cover);
  const keys = new T.BoxGeometry(0.023, 0.011, 0.023);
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
  // Power lead feeds through a grommet, then follows the underside of the desk.
  const lead = new T.CatmullRomCurve3([
    V(0.076, 0, -0.059),
    V(0.086, -0.156, -0.104),
    V(0.068, -0.286, -0.136),
    V(0.041, -0.332, -0.181),
  ]);
  part(
    monitor,
    0,
    0,
    0,
    1,
    1,
    1,
    0x181719,
    plain,
    new T.TubeGeometry(lead, 16, 0.005, 6, false),
  );
  part(monitor, 0.041, -0.329, -0.181, 0.056, 0.004, 0.056, dark, plain, cyl);
  // Monitor control buttons along the underside of the bezel.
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
  const basePlate = group(
    desk,
    f.interactiveLaptop.deskOffset,
    f.interactiveLaptop.rotationY,
  );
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
  // Anodised aluminium lids with machined vents, a recessed hinge and
  // an inlaid geometric mark. Paint sub-millimetre features on the metal.
  function casing(small) {
    const map = texture(768, 384, (c) => {
      const g = c.createLinearGradient(48, 0, 527, 529);
      const stops = small
        ? ["#888581", "#ded9cd", "#a9a299", "#76716d"]
        : ["#3c4149", "#767b83", "#343942", "#252731"];
      stops.forEach((tone, i) => g.addColorStop([0, 0.28, 0.77, 1][i], tone));
      c.fillStyle = g;
      c.fillRect(0, 0, 768, 384);
      for (let i = 0; i < 384; i++) {
        c.fillStyle = i % 2 ? "#ffffff0a" : "#00000008";
        c.fillRect(0, i, 768, 1);
      }
      if (small) {
        c.translate(384, 177);
        c.fillStyle = "#34363c";
        for (let i = 0; i < 4; i++) {
          c.rotate(Math.PI / 2);
          c.beginPath();
          c.moveTo(0, -46);
          c.lineTo(33, -9);
          c.lineTo(0, -17);
          c.fill();
        }
      } else {
        c.fillStyle = "#101218";
        for (const x of [44, 502]) {
          for (let i = 0; i < 32; i++) c.fillRect(x + i * 7, 52, 4, 28);
          for (let i = 0; i < 46; i++) c.fillRect(x + i * 5, 306, 3, 15);
          c.fillStyle = "#b7b3a8";
          c.fillRect(x, 83, 217, 1);
          c.fillStyle = "#101218";
        }
        c.fillRect(545, 250, 112, 29);
        c.fillStyle = "#f4c68d";
        c.font = "bold 14px monospace";
        c.fillText("U L T R A", 562, 269);
      }
    });
    return new T.MeshStandardMaterial({
      map,
      metalness: 0.82,
      roughness: 0.32,
    });
  }
  const pivot = new T.TorusGeometry(0.044, 0.004, 8, 32);
  part(monitor, 0, 0, -0.064, 1, 1, 1, 0xb2afa8, metal, pivot);
  part(
    monitor,
    0,
    0,
    -0.067,
    0.076,
    0.016,
    0.076,
    0x51565e,
    metal,
    cyl,
  ).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    for (const j of [-1, 1])
      part(
        monitor,
        s * 0.102,
        j * 0.05,
        -0.062,
        0.009,
        0.004,
        0.009,
        0x9d9fa1,
        metal,
        cyl,
      ).rotation.x = Math.PI / 2;
    part(basePlate, s * 0.111, -0.12, -0.002, 0.092, 0.014, 0.023, dark, metal);
    part(basePlate, s * 0.189, -0.141, 0.077, 0.003, 0.006, 0.039, 0x16161a);
  }
  function screen(p, w, h, small) {
    rounded(p, 0, 0, 0, w + 0.014, h + 0.015, 0.022, 0.006, 0x1c1e22);
    const map = texture(small ? 1024 : 1536, 640, (c) =>
      paintDisplay(c, small),
    );
    map.anisotropy = 4;
    // At a distance the pane and its bezel can share a depth value.
    // Bias only the pixels of the display, keeping its picking plane fixed.
    const display = new T.MeshBasicMaterial({
      map,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -0.1,
      polygonOffsetUnits: -2,
    });
    if (!small) display.userData.searchField = hitsSearch;
    part(p, 0, 0, 0.0112, w, h, 1, 0xffffff, display, plane);
    rounded(
      p,
      0,
      0,
      -0.011,
      w + 0.009,
      h + 0.009,
      0.009,
      0.004,
      small ? 0xb7b2a9 : 0x626670,
      metal,
    );
    part(p, 0, 0, -0.0165, w, h, 1, 0xffffff, casing(small), plane).rotation.y =
      Math.PI;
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
  const pickable = [];
  const modes = [];
  glass.opacity = 0.125;
  const zones = [
    [rear, "library"],
    [side, "library"],
    [cabinet, "library"],
    [roof, "roof"],
    [south, "back"],
    [desk, "work"],
    [chair, "work"],
    [monitor, "work"],
    [lamp, "work"],
    [meeting, "meeting"],
  ];
  const zoneOf = (obj, mat) => {
    if (!mat.isMeshStandardMaterial) return "trim";
    return zones.find(([root]) => ancestor(obj, root))?.[1] ?? "room";
  };
  const ownerOf = (obj) =>
    targets.find(([root]) => ancestor(obj, root))?.[1] ?? -1;
  const meshes = bakeMeshes(T, batches, zoneOf, ownerOf);
  for (const batch of meshes) {
    const mat = batch.material;
    const name = surfaces.get(mat);
    if (name && atlas) {
      projectLight(T, batch.geometry, name);
      mat.aoMap = atlas;
      mat.aoMapIntensity = 1;
    }
    batch.castShadow =
      mat !== glass && batch.userData.zone !== "roof" && !mat.transparent;
    batch.receiveShadow = true;
    if (mat !== glass && mat !== shade && mat !== wash) pickable.push(batch);
    if (mat.isMeshStandardMaterial)
      modes.push({
        batch,
        full: lighting.full(mat, name),
        light: lighting.lightweight(mat, !!mat.aoMap),
      });
    room.add(batch);
  }
  batches.clear();
  let probe;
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
  sun.shadow.mapSize.setScalar(constrained ? 768 : 1024);
  sun.shadow.normalBias = 0.006;
  sun.shadow.bias = -0.00018;
  // Filter the single cached sun shadow over a wider radius at dusk.
  renderer.shadowMap.type = T.PCFShadowMap;
  function quality(high) {
    if (high && !probe && renderer.extensions.has("EXT_color_buffer_float")) {
      probe = environment(T, renderer, hdr, constrained ? 64 : 128);
      scene.environment = probe.texture;
    }
    for (const { batch, full, light } of modes)
      batch.material = high ? full : light;
    glass.opacity = 0.14;
    glass.envMapIntensity = 0.94;
    metal.envMap = glass.envMap = high ? scene.environment : null;
    if (!high) {
      scene.environment = null;
      probe?.dispose();
      probe = null;
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
  }
  quality(false);
  const fog = new T.Fog(0x9296b2, 35, 124);
  const hemi = new T.HemisphereLight(0xcde2ff, 0xe1bca6, 1.5);
  scene.add(sun, hemi);
  // A single sky dome follows the eye through the facade. Map elevation
  // to image height once so the skyline stays level even on tall screens.
  const dome = new T.SphereGeometry(1, 80, 40);
  const { position: domePosition, uv: domeUV } = dome.attributes;
  // Map the upper HDR sky once here, keeping the seam outside the
  // panorama and avoiding per-fragment trigonometry on mobile.
  const skyUV = new T.BufferAttribute(new Float32Array(domeUV.count * 2), 2);
  for (let i = 0; i < domeUV.count; i++) {
    const y = domePosition.getY(i);
    // Keep similar detail above and below the horizon, reserving more
    // of the lower half for the buildings seen when looking down.
    const v = y < 0 ? 0.44 * (1 + y) ** 1.8 : 1 - 0.56 * (1 - y) ** 1.42;
    // Frame the illuminated tower between the office mullions and keep
    // it clear of the main tower on the approach from the avenue.
    const u = domeUV.getX(i);
    const elevation = Math.atan2(y + 0.36, Math.sqrt(Math.max(0, 1 - y * y)));
    skyUV.setXY(i, 1.19 - u, 0.5 + elevation / Math.PI);
    const street = Math.max(0, Math.sin(u * 2 * Math.PI));
    domeUV.setXY(i, u + 0.05 * street * street, v);
  }
  dome.setAttribute("skyUV", skyUV);
  sky.wrapS = T.MirroredRepeatWrapping;
  sky.repeat.x = 2;
  sky.offset.x = -0.89;
  const city = new T.Mesh(
    dome,
    new T.MeshBasicMaterial({
      map: sky,
      side: T.BackSide,
      toneMapped: false,
      fog: false,
    }),
  );
  city.scale.setScalar(60);
  scene.add(city);
  scene.background = new T.Color(0x181d24);
  function theme(id) {
    const preset = config.lightingPresets.find((t) => t.id === id);
    lighting.theme(preset);
    daylight.value = id === "siang" ? 1 : 0;
    sun.shadow.radius = id === "siang" ? 1.55 : 2.5;
    sun.color.set(preset.sunColor);
    sun.position.fromArray(preset.sunPosition);
    sun.intensity = preset.sunIntensity * 0.8;
    hemi.intensity = preset.ambientIntensity * 1.7;
    bulb.intensity = preset.deskLampIntensity * 0.45;
    city.material.color.set(
      { siang: 0xffffff, golden_hour: 0xfffbfa, malam: 0x9aa9d5 }[id],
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
    shader.uniforms.radiance = { value: hdr };
    shader.vertexShader =
      "attribute vec2 skyUV; varying vec2 hdrUV;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n hdrUV=skyUV;",
      );
    shader.fragmentShader =
      skyGLSL +
      "varying vec2 hdrUV; uniform float daylight;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
 #include <map_fragment>
 // Leave the original city and mountain silhouettes intact.
 vec3 rgb=diffuseColor.rgb;
 vec3 clouds=decodeSky(hdrUV);
 float upper=smoothstep(.51,.88,vMapUv.y);
 rgb=mix(rgb,(clouds/(.45+clouds))*diffuse,upper*${hdr ? ".19" : "0."});
 float lum=dot(rgb,vec3(.25,.6,.15));
 vec3 day=mix(vec3(.18,.31,.49),vec3(.96,.95,.91),sqrt(lum));
 diffuseColor.rgb=mix(rgb,day,smoothstep(.39,.54,vMapUv.y)*daylight);
 `,
      );
  };
  // Long, thin walls share very large bounding spheres. Tighter boxes
  // keep shelves behind the camera out of the draw and picking passes.
  const frustum = new T.Frustum(),
    viewProjection = new T.Matrix4();
  theme(config.meta.defaultLighting);
  return {
    room,
    city,
    fog,
    portrait: print,
    laptopScreen,
    cull(camera, far) {
      if (!room.visible) return;
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(
        viewProjection.multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse,
        ),
      );
      const shadows =
        renderer.shadowMap.enabled && renderer.shadowMap.needsUpdate;
      for (const mesh of meshes) {
        const { boundingBox, boundingSphere } = mesh.geometry;
        mesh.visible =
          shadows ||
          ((!far || boundingSphere.radius > 0.39) &&
            frustum.intersectsBox(boundingBox));
      }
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
      meeting.localToWorld(V(0, 0.83, 0.135)),
      monitor.localToWorld(V(0, 0, 0.0112)),
      phone.localToWorld(V(0, 0, 0.0053)),
      laptop.localToWorld(V(0, 0, 0.0112)),
    ],
  };
}
