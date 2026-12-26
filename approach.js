// Coordinates share the office's vertical origin. The north window is z = -3.5.
const pitch = 3.7;
const tau = Math.PI * 2;
export const entryEnd = 0.6;

// Timed Hermite keys keep the speed continuous, including at the pane and
// during the turn from the portrait to the familiar indoor camera.
const frames = [
  // scroll, eye, look-at, vertical FOV, extra FOV on a phone
  [0, [112, 146, -302], [-8, -14, 8], 51, 13],
  [0.075, [80, 24, -220], [-5, -45, 5], 45, 17],
  [0.155, [7, -85, -161], [-5, -45, 4], 47, 12],
  [0.19, [-5, -88, -151], [-5, -45, 4], 51, 12],
  [0.245, [-10, -46, -118], [-5, -32, 4], 46, 12],
  [0.29, [-1, 0, -71], [-5, -3, 1], 41, 16],
  [0.33, [5, 4, -29], [-1, 1.6, -3.5], 39, 25],
  [0.375, [1.06, 2.1, -7.2], [0.88, 1.78, -2], 46, 21],
  [0.405, [0.83, 1.85, -3.5], [1.12, 1.77, 3.3], 53, 17],
  [0.442, [0.97, 1.84, -0.5], [1.33, 1.8, 3.32], 51, 18],
  [0.49, [1.29, 1.82, 1.15], [1.36, 1.8, 3.32], 43, 26],
  [0.51, [1.18, 1.82, 1.18], [1.36, 1.8, 3.32], 43, 26],
  [0.555, [-1.5, 1.72, 2.08], [1.64, 1.58, 2.58], 51, 24],
];

export const entryStops = [
  { menuLabel: "Dari udara", scrollProgress: 0 },
  { menuLabel: "Menara", scrollProgress: 0.19 },
  { menuLabel: "Lantai 28", scrollProgress: 0.31 },
  { menuLabel: "Bingkai", scrollProgress: 0.49 },
];

export function flight(T, lobby) {
  const keys = [
    ...frames,
    [entryEnd, lobby.position, lobby.target, lobby.fov + 6, 20],
  ].map(([t, pos, aim, fov, mobile]) => [t, ...pos, ...aim, fov, mobile]);
  function slope(i, j) {
    if (i === 0 || i === keys.length - 1) return 0;
    const a = keys[i - 1],
      b = keys[i],
      c = keys[i + 1];
    const left = (b[j] - a[j]) / (b[0] - a[0]),
      right = (c[j] - b[j]) / (c[0] - b[0]);
    return left * right > 0 ? (2 * left * right) / (left + right) : 0;
  }
  return (t, eye, target, portrait) => {
    const i = keys.findIndex((k) => k[0] > t) - 1;
    const a = keys[i],
      b = keys[i + 1],
      duration = b[0] - a[0],
      u = (t - a[0]) / duration;
    const value = (j) =>
      T.MathUtils.lerp(a[j], b[j], u * u * (3 - 2 * u)) +
      duration * u * (1 - u) * ((1 - u) * slope(i, j) - u * slope(i + 1, j));
    eye.set(value(1), value(2), value(3));
    target.set(value(4), value(5), value(6));
    return value(7) + (portrait ? value(8) : 0);
  };
}

export function exterior(T, scene, sky, level) {
  const district = new T.Group();
  scene.add(district);
  const ground = -(level - 1) * pitch;
  const { sin, cos } = Math;
  let seed = 571;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function map(w, h, paint) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    paint(c.getContext("2d"));
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 2;
    return tex;
  }
  function finish(options = {}) {
    return new T.MeshBasicMaterial({ toneMapped: false, ...options });
  }
  // Bake directional shading into geometry shared by every block.
  function shade(geo) {
    const normal = geo.attributes.normal,
      colors = [];
    for (let i = 0; i < normal.count; i++) {
      const l =
        0.48 +
        0.23 * normal.getX(i) -
        0.14 * normal.getZ(i) +
        0.44 * normal.getY(i);
      colors.push(l, l * 0.96, l * 0.99);
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    return geo;
  }
  const cube = shade(new T.BoxGeometry()),
    stone = finish({ vertexColors: true });
  const batches = new Map(),
    transform = new T.Object3D();
  function add(x, y, z, w, h, d, color, angle = 0, mat = stone, geo = cube) {
    const key = mat.uuid + geo.uuid;
    if (!batches.has(key)) batches.set(key, { geo, mat, items: [] });
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    transform.rotation.y = angle;
    transform.updateMatrix();
    batches.get(key).items.push([transform.matrix.clone(), new T.Color(color)]);
  }
  function windows(columns, rows) {
    const texture = map(768, rows === 1 ? 160 : 768, (c) => {
      const w = 768 / columns,
        h = c.canvas.height / rows;
      c.fillStyle = "#101725";
      c.fillRect(0, 0, 768, 768);
      for (let i = 0; i < columns; i++)
        for (let j = 0; j < rows; j++) {
          const x = i * w,
            y = j * h;
          const lit = rand() < 0.36;
          const g = c.createLinearGradient(0, y, 0, y + h);
          g.addColorStop(0, lit ? "#d98950" : "#102439");
          g.addColorStop(0.19, lit ? "#ffde99" : "#355271");
          g.addColorStop(0.23, lit ? "#b37449" : "#24364e");
          g.addColorStop(1, lit ? "#422832" : "#675359");
          c.globalAlpha = 0.4 + 0.6 * rand();
          c.fillStyle = g;
          c.fillRect(x + w * 0.035, y + h * 0.04, w * 0.94, h * 0.91);
          c.fillStyle = lit ? "#fff0be" : "#b3cfee";
          c.fillRect(x + w * 0.15, y + h * 0.14, w * 0.72, h * 0.026);
          c.fillStyle = "#162437a0";
          c.fillRect(x + w * 0.44, y, w * 0.035, h);
          c.fillRect(x, y + h * 0.72, w * 0.75, h * 0.25);
          if (rand() < 0.45) {
            c.fillStyle = "#aaa5a288";
            c.fillRect(x, y, w * 0.35, h);
          }
        }
    });
    return finish({ map: texture, vertexColors: true });
  }
  const blocks = windows(9, 14),
    glass = [windows(6, 1), windows(6, 1), windows(6, 1)];
  const glow = finish();
  const rail = finish({ transparent: true, opacity: 0.29, depthWrite: false });
  // Ring roads, radial boulevards and warm lane lights.
  const streets = map(1024, 1024, (c) => {
    c.fillStyle = "#283341";
    c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 35000; i++) {
      c.fillStyle = i % 2 ? "#29433c" : "#484346";
      c.fillRect(rand() * 1024, rand() * 1024, 3, 4);
    }
    c.translate(512, 512);
    function road() {
      for (const [width, color] of [
        [20, "#826652"],
        [16, "#383642"],
        [1, "#ffb15b"],
      ]) {
        c.lineWidth = width;
        c.strokeStyle = color;
        c.stroke();
      }
      c.setLineDash([2, 5]);
      c.strokeStyle = "#ffddac";
      c.lineWidth = 1.5;
      c.stroke();
      c.setLineDash([]);
    }
    for (let i = 0; i < 8; i++) {
      c.rotate(tau / 8);
      c.beginPath();
      c.moveTo(0, 45);
      c.lineTo(0, 740);
      road();
    }
    for (let r = 46; r < 600; r += 50) {
      c.beginPath();
      c.arc(0, 0, r, 0, tau);
      road();
    }
  });
  const pavement = new T.Mesh(
    new T.PlaneGeometry(3200, 3200),
    finish({ color: 0x3a3941 }),
  );
  pavement.position.y = ground - 0.5;
  pavement.rotation.x = -Math.PI / 2;
  district.add(pavement);
  const land = new T.Mesh(
    new T.PlaneGeometry(1024, 1024),
    finish({ map: streets }),
  );
  land.position.set(-5, ground, 4.5);
  land.rotation.x = -Math.PI / 2;
  district.add(land);
  const canopy = shade(new T.IcosahedronGeometry(1, 0));
  for (let ring = 0; ring < 8; ring++) {
    const radius = 71 + ring * 50,
      n = (ring + 1) * 16 + 8;
    for (let k = 0; k < n; k++) {
      const angle = (tau * (k + 0.5)) / n;
      const x = -5 + sin(angle) * radius,
        z = 4.5 + cos(angle) * radius;
      // The entrance boulevard must stay clear along the whole descent.
      if (z < 0 && radius < 195 && Math.abs(x + 5) < 22) continue;
      const w = (radius * tau) / n - 3 - rand() * 3,
        d = 14 + rand() * 11;
      const h = ring < 3 ? 5 + rand() * 9 : 12 + rand() ** 3 * 75;
      const tint = rand() > 0.5 ? 0xe6d4c6 : 0xc2c6da;
      const roof = [0x987d70, 0x69646b, 0xb5a190, 0x716963, 0xd1b191][
        Math.floor(rand() * 5)
      ];
      add(x, ground + h / 2, z, w, h, d, tint, angle, blocks);
      add(x, ground + h, z, w + 0.2, 0.7, d + 0.25, roof, angle);
      add(x + 2, ground + h + 0.8, z, w * 0.36, 1.8, d * 0.48, 0x716969, angle);
      add(x - 1, ground + h + 1.8, z, w * 0.28, 0.14, d * 0.38, roof, angle);
      for (let j = 0; j < 4; j++) {
        const a = angle + ((j - 1.5) * tau) / (4 * n);
        const r = radius + 19;
        add(
          -5 + sin(a) * r,
          ground + 0.9,
          4.5 + cos(a) * r,
          0.75,
          0.8,
          0.68,
          rand() < 0.7 ? 0xffc26a : 0xf6e3c5,
          a,
          glow,
        );
        add(
          -5 + sin(a) * (r + 3),
          ground + 0.4,
          4.5 + cos(a) * (r + 3),
          rand() * 4 + 0.6,
          0.2,
          0.7,
          rand() < 0.45 ? 0xff632e : 0xffd696,
          a,
          glow,
        );
      }
      for (const side of [-1, 1]) {
        const r = radius + side * 15;
        add(
          -5 + sin(angle) * r,
          ground + 1,
          4.5 + cos(angle) * r,
          3,
          4,
          3,
          0x355245,
          angle,
          stone,
          canopy,
        );
      }
    }
  }
  for (let i = 0; i < 860; i++) {
    const a = rand() * tau,
      r = 470 + rand() * 460,
      h = 18 + rand() ** 2 * 104;
    add(
      r * sin(a),
      ground + h / 2,
      r * cos(a),
      16 + rand() * 24,
      h,
      32,
      0xb7b1c7,
      a,
      blocks,
    );
  }
  // Split each storey into bays: the eastern corner of floor 28 is
  // deliberately open, exactly where the real office sits.
  const floors = level + 4,
    top = ground + floors * pitch;
  for (let i = 0; i < floors; i++) {
    const y = ground + i * pitch;
    const office = i === level - 1,
      overhang = i % 4 === 0 ? 1.7 : 1;
    const width = 20 + 2 * overhang;
    add(-5, y - 0.28, 4.5, width, 0.44, 18, 0xece0d3);
    add(-5, y - 0.51, 4.5, width - 0.15, 0.06, 17.85, 0x655250);
    add(-5, y - 0.12, -4.51, width, 0.065, 0.04, 0xffd69b, 0, glow);
    if (!office) {
      const edge = i % 3 === 0 ? -14.68 : 4.68;
      add(edge, y + 1.6, -3.61, 0.19, 3.18, 0.08, 0xffd6a4, 0, glow);
    }
    for (const x of [-10, 0]) {
      if (office && x === 0) {
        add(0, y + 1.6, 8.1, 10, 3.2, 8.8, 0xf2effa, 0, glass[0]);
      } else {
        add(x, y + 1.6, 4.5, 10, 3.2, 16, 0xffffff, 0, glass[i % 3]);
      }
    }
    for (const x of [-14.9, -10, -5, 4.99])
      add(x, y + 1.6, -3.62, 0.17, 3.2, 0.3, 0x958780);
    for (const x of [-15.08, 5.08])
      add(x, y + 1.6, 4.5, 0.12, 3.2, 0.25, 0xb3a392);
    if (!office) {
      add(-5, y + 0.53, -4.34, 20.9, 1.04, 0.045, 0x88a9c1, 0, rail);
      add(-5, y + 1.05, -4.34, 21, 0.06, 0.065, 0xe4ddda);
      for (const x of [-13, -9, -5, -1, 3])
        add(x, y + 0.53, -4.34, 0.04, 1.06, 0.04, 0x302d32);
    }
  }
  add(-5, top - 0.28, 4.5, 23, 0.7, 18.5, 0xf6e6cc);
  add(-5, top + 0.97, 4.5, 17, 2.1, 12, 0xbbc9ef, 0, glass[2]);
  add(-5, top + 2.1, 4.5, 18, 0.28, 13, 0xffdba1, 0, glow);
  add(-5, top + 2.6, 4.5, 14, 1, 10, 0x868084);
  // Low podium with deep vertical bronze fins and a lit entrance.
  add(-5, ground + 4, 4.5, 44, 8, 32, 0xffffff, 0, glass[1]);
  add(-5, ground + 8, 4.5, 45, 0.55, 33, 0xcfb693);
  add(-5, ground + 4, -13, 13, 0.29, 8, 0xe2bc84);
  add(-5, ground + 7.71, -12.45, 44, 0.17, 0.09, 0xffe3ab, 0, glow);
  add(-5, ground + 3.9, -17, 13, 0.17, 0.08, 0xffdd99, 0, glow);
  for (let i = -22; i <= 22; i++) {
    if (i % 3 === 0)
      add(i - 5, ground + 1.88, -11.9, 0.23, 3.7, 0.13, 0xffbf74, 0, glow);
    add(i - 5, ground + 5.85, -12, 0.23, 4, 0.9, 0xd2ac84);
    add(i - 5, ground + 3.78, -12, 0.22, 0.12, 0.8, 0xffc679, 0, glow);
  }
  for (let i = 0; i < 42; i++) {
    const a = (i * tau) / 42;
    if (cos(a) < -0.93) continue;
    const x = -5 + sin(a) * 34,
      z = 4.5 + cos(a) * 34;
    add(x, ground + 2.5, z, 0.35, 5, 0.35, 0x594239);
    add(x, ground + 5, z, 2.1, 2.5, 2, 0x476453, a, stone, canopy);
    add(x, ground + 0.48, z, 0.4, 0.93, 0.4, 0xffcc87, 0, glow);
  }
  // Amber approach lights in front of the canopy.
  for (let i = 0; i < 24; i++) {
    for (const side of [-1, 1]) {
      const z = -18 - i * 5.5;
      const x = -5 + side * 9;
      add(x, ground + 1.51, z, 0.12, 3, 0.12, 0x453a39);
      add(x, ground + 3.09, z, 0.42, 0.64, 0.42, 0xffdaa4, 0, glow);
      if (i % 2 === 0) {
        add(x + side * 4, ground + 2.6, z, 0.65, 5.2, 0.65, 0x412c2a);
        for (let j = 0; j < 6; j++) {
          const a = (j * tau) / 6;
          add(
            x + side * 4 + cos(a) * 1.1,
            ground + 5 + rand(),
            z + sin(a) * 1.1,
            2.25,
            2.65,
            2.25,
            j % 2 ? 0x253f38 : 0x3b5544,
            a,
            stone,
            canopy,
          );
        }
      }
    }
  }
  for (const { mat, geo, items } of batches.values()) {
    const mesh = new T.InstancedMesh(geo, mat, items.length);
    items.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    district.add(mesh);
  }
  // Several overlapping layers of soft mist frame the skyline at altitude.
  const clouds = new T.Group();
  const soft = map(256, 128, (c) => {
    for (let i = 0; i < 250; i++) {
      const x = 45 + rand() * 166,
        y = 64 + (rand() - 0.5) * 42;
      const g = c.createRadialGradient(x, y, 0, x, y, 10 + rand() * 32);
      g.addColorStop(0, "#ffead614");
      g.addColorStop(1, "#ffdbbc00");
      c.fillStyle = g;
      c.fillRect(0, 0, 256, 128);
    }
  });
  const mist = new T.SpriteMaterial({
    map: soft,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  });
  for (const [x, y, z, w, h] of [
    [-104, 55, -128, 230, 96],
    [194, 101, -171, 210, 94],
    [136, 45, -210, 146, 54],
    [-127, 68, 83, 274, 82],
    [215, 80, 80, 195, 72],
  ]) {
    const cloud = new T.Sprite(mist);
    cloud.position.set(x, y, z);
    cloud.scale.set(w, h, 1);
    clouds.add(cloud);
  }
  district.add(clouds);
  const panorama = sky.clone();
  panorama.wrapS = T.MirroredRepeatWrapping;
  panorama.repeat.set(1.78, 2.6);
  panorama.offset.set(-0.28, -0.74);
  const horizon = new T.Mesh(
    new T.CylinderGeometry(790, 790, 3000, 64, 1, true),
    finish({ map: panorama, side: T.BackSide, fog: false }),
  );
  horizon.rotation.y = Math.PI;
  district.add(horizon);
  const haze = new T.Fog(0xb48781, 150, 860);
  const scan = finish({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    map: map(4, 128, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 128);
      for (const [n, a] of [
        [0, 0],
        [0.22, 0.08],
        [0.44, 0.5],
        [0.49, 1],
        [0.51, 1],
        [0.56, 0.5],
        [0.78, 0.08],
        [1, 0],
      ])
        g.addColorStop(n, "rgba(255,197,99," + a + ")");
      c.fillStyle = g;
      c.fillRect(0, 0, 4, 128);
    }),
  });
  const stripe = new T.Mesh(new T.PlaneGeometry(22.6, 7), scan);
  stripe.rotation.y = Math.PI;
  district.add(stripe);
  const reflection = sky.clone();
  reflection.repeat.set(0.45, 0.4);
  reflection.offset.set(0.21, 0.32);
  const veil = new T.Mesh(
    new T.PlaneGeometry(10, 3.2),
    finish({
      map: reflection,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  veil.position.set(0, 1.6, -3.58);
  district.add(veil);
  const label = document.querySelector("#scan");
  const smooth = T.MathUtils.smoothstep;
  return (t, eye, model, camera) => {
    const outside = t < 0.405;
    camera.far = outside ? 1800 : 120;
    camera.near = t < 0.3 ? 0.35 : 0.018;
    district.visible = outside;
    model.room.visible = t > 0.285;
    model.city.visible = !outside;
    scene.fog = outside ? haze : model.fog;
    label.hidden = t < 0.157 || t > 0.355;
    if (!outside) return;
    horizon.material.color.copy(model.city.material.color);
    clouds.visible = t < 0.075;
    mist.opacity = 0.58 * (1 - smooth(t, 0.01, 0.075));
    horizon.position.copy(eye);
    panorama.offset.y =
      -0.76 +
      0.116 * (1 - smooth(t, 0, 0.11)) -
      0.11 * smooth(t, 0.1, 0.17) * (1 - smooth(t, 0.21, 0.275));
    haze.near = 185 - 120 * smooth(t, 0.05, 0.23);
    haze.far = 850 - 180 * smooth(t, 0, 0.27);
    const floor = 1 + (level - 1) * smooth(t, 0.18, 0.283);
    scan.opacity = smooth(t, 0.16, 0.185) * (1 - smooth(t, 0.33, 0.364));
    const podium = 1 - smooth(floor, 3, 4);
    const focus = smooth(t, 0.285, 0.342);
    stripe.scale.x = 1 + podium - 0.55 * focus;
    stripe.scale.y = 1 - 0.45 * focus;
    stripe.position.set(
      -5 + 5 * focus,
      (floor - level) * pitch + 1.6,
      -4.65 - 12.6 * podium,
    );
    label.style.opacity = scan.opacity;
    label.querySelector("strong").textContent = String(
      Math.round(floor),
    ).padStart(2, "0");
    reflection.offset.x = 0.2 + eye.x * 0.007;
    veil.material.opacity = 0.45 * (1 - smooth(t, 0.375, 0.405));
  };
}
