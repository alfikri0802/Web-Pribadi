import { buildDistrict } from "./district.js";
// Coordinates share the office's vertical origin. The north window is z = -3.5.
const pitch = 3.7;
const tau = Math.PI * 2;
export const entryEnd = 0.6;

// Timed Hermite keys keep the speed continuous, including at the pane and
// during the turn from the portrait to the familiar indoor camera.
const frames = [
  // scroll, eye, look-at, vertical FOV, extra FOV on a phone
  [0, [117, 141, -277], [-6, -10, 5], 51, 12],
  [0.075, [80, 24, -220], [-5, -45, 5], 45, 17],
  [0.155, [7, -85, -161], [-5, -45, 4], 47, 12],
  [0.19, [-5, -88, -151], [-5, -45, 4], 51, 12],
  [0.245, [-10, -46, -118], [-5, -32, 4], 46, 12],
  [0.29, [-1, 0, -71], [-5, -3, 1], 41, 16],
  [0.33, [5, 4, -29], [-1, 1.6, -3.5], 39, 25],
  [0.375, [0.84, 1.63, -7.02], [0.89, 1.63, 3.32], 48, 20],
  [0.405, [0.83, 1.68, -3.5], [1.12, 1.71, 3.3], 53, 17],
  [0.442, [0.97, 1.84, -0.5], [1.33, 1.8, 3.32], 51, 18],
  [0.49, [1.36, 1.8, 1.15], [1.36, 1.8, 3.32], 43, 26],
  [0.51, [1.18, 1.82, 1.18], [1.36, 1.8, 3.32], 43, 26],
  [0.555, [-1.5, 1.72, 2.08], [1.64, 1.58, 2.58], 51, 24],
];

export const entryStops = [
  { menuLabel: "Dari udara", scrollProgress: 0 },
  { menuLabel: "Menara", scrollProgress: 0.19 },
  { menuLabel: "Lantai 28", scrollProgress: 0.31 },
  { menuLabel: "Di Balik Kaca", scrollProgress: 0.375 },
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
    if (portrait) {
      // In portrait, approach the pane sooner to crop the concrete overhangs.
      const pane =
        T.MathUtils.smoothstep(t, 0.33, 0.375) *
        (1 - T.MathUtils.smoothstep(t, 0.375, 0.405));
      eye.z += 1.44 * pane;
      target.x += 0.84 * pane;
    }
    return value(7) + (portrait ? value(8) : 0);
  };
}

export function exterior(T, scene, sky, level, sunset, windowMap) {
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
  function flush(parent) {
    for (const { mat, geo, items } of batches.values()) {
      const mesh = new T.InstancedMesh(geo, mat, items.length);
      items.forEach(([matrix, color], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color);
      });
      parent.add(mesh);
    }
    batches.clear();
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
  const glass = [windows(6, 1), windows(6, 1), windows(6, 1)];
  const glow = finish();
  const rail = finish({ transparent: true, opacity: 0.29, depthWrite: false });
  // Submit street-level detail separately so it can be culled as one unit.
  const streetLevel = new T.Group();
  district.add(streetLevel);
  const traffic = buildDistrict({
    T,
    district: streetLevel,
    ground,
    add,
    map,
    shade,
    finish,
    rand,
  });
  flush(streetLevel);
  glass.push(windows(6, 1), windows(6, 1));
  // Split each storey into bays: the eastern corner of floor 28 is
  // deliberately open, exactly where the real office sits.
  const floors = level + 4,
    top = ground + floors * pitch;
  for (let i = 0; i < floors; i++) {
    const y = ground + i * pitch;
    const office = i === level - 1,
      overhang = i % 4 === 0 ? 1.7 : 1;
    const width = 20 + 2 * overhang;
    add(-5, y - 0.28, 4.5, width, 0.44, 18, 0xb9b3b0);
    add(-5, y - 0.51, 4.5, width - 0.15, 0.06, 17.85, 0x655250);
    add(-5, y - 0.12, -4.51, width, 0.065, 0.04, 0xc4a980, 0, glow);
    if (!office) {
      const edge = i % 3 === 0 ? -14.68 : 4.68;
      add(edge, y + 1.6, -3.61, 0.19, 3.18, 0.08, 0xffd6a4, 0, glow);
    }
    for (const x of [-10, 0]) {
      if (office && x === 0) {
        add(0, y + 1.6, 8.1, 10, 3.2, 8.8, 0xf2effa, 0, glass[0]);
      } else {
        add(
          x,
          y + 1.6,
          4.5,
          10,
          3.2,
          16,
          0xffffff,
          0,
          glass[(i + (x === 0 ? 2 : 0)) % glass.length],
        );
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
  add(-5, top - 0.28, 4.5, 23, 0.7, 18.5, 0xd2c7bc);
  add(-5, top + 0.97, 4.5, 17, 2.1, 12, 0xbbc9ef, 0, glass[2]);
  add(-5, top + 2.1, 4.5, 18, 0.28, 13, 0xcead89, 0, glow);
  add(-5, top + 2.6, 4.5, 14, 1, 10, 0x868084);
  // Roof parapet and mechanical plant.
  for (const side of [-1, 1]) {
    add(-5, top + 3.23, 4.5 + side * 4.91, 14, 0.34, 0.18, 0xe1d6c6);
    add(-5 + side * 6.91, top + 3.23, 4.5, 0.18, 0.34, 10, 0xe1d6c6);
    add(-5 + side * 2.9, top + 3.49, 4.5, 4.8, 0.82, 5.4, 0xb5afa9);
    for (let j = -2; j <= 2; j++)
      add(
        -5 + side * 2.9,
        top + 3.91,
        4.5 + j * 0.85,
        4.3,
        0.05,
        0.56,
        0x524a4a,
      );
  }
  flush(district);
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
  // Speckled leaf clusters break up the outline of the trees on the avenue.
  const canopy = shade(new T.IcosahedronGeometry(1, 1));
  const crown = finish({
    vertexColors: true,
    map: map(256, 128, (c) => {
      c.fillStyle = "#736f65";
      c.fillRect(0, 0, 256, 128);
      for (let i = 0; i < 5100; i++) {
        c.fillStyle = ["#fbefc7", "#b5bda3", "#62696d", "#373c40"][i % 4];
        const size = 1 + rand() * 4;
        c.fillRect(rand() * 256, rand() * 128, size, size * 0.76);
      }
    }),
  });
  // Planted terraces and gravel paths along the podium edges.
  add(-5, ground + 8.32, 4.5, 44, 0.14, 32, 0x76655c);
  for (const side of [-1, 1]) {
    add(-5, ground + 8.52, 4.5 + side * 16, 45, 0.43, 0.46, 0xe5d6c4);
    add(-5 + side * 22, ground + 8.52, 4.5, 0.46, 0.43, 32, 0xe5d6c4);
    add(-5 + side * 17, ground + 8.49, 4.5, 6.5, 0.26, 27, 0x394131);
    add(-5, ground + 8.49, 4.5 + side * 12, 24, 0.26, 3, 0x515132);
    for (let i = 0; i < 22; i++) {
      const r = 0.69 + rand() * 0.85;
      add(
        -5 + side * (16 + rand() * 2),
        ground + 8.9,
        -7 + i * 1.09,
        r,
        r,
        r,
        i % 2 ? 0x455632 : 0x5c642d,
        i,
        crown,
        canopy,
      );
    }
  }
  for (let i = 0; i < 42; i++) {
    const a = (i * tau) / 42;
    if (cos(a) < -0.93) continue;
    const x = -5 + sin(a) * 34,
      z = 4.5 + cos(a) * 34;
    add(x, ground + 2.5, z, 0.35, 5, 0.35, 0x594239);
    for (let j = 0; j < 4; j++) {
      const size = 1.4 + rand() * 0.65;
      add(
        x + cos(j * 1.57),
        ground + 4.6 + rand() * 1.6,
        z + sin(j * 1.57),
        size,
        size * 1.12,
        size,
        0x55703c,
        a + j,
        crown,
        canopy,
      );
    }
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
            ground + 4.3 + rand() * 2.4,
            z + sin(a) * 1.1,
            1.4 + rand() * 0.65,
            1.65 + rand() * 0.65,
            1.4 + rand() * 0.65,
            j % 2 ? 0x496333 : 0x566f47,
            a,
            crown,
            canopy,
          );
        }
      }
    }
  }
  flush(streetLevel);
  // Distant clouds and river lie beyond the last row of real geometry.
  const panorama = new T.Texture(sunset.naturalWidth ? sunset : sky.image);
  panorama.colorSpace = T.SRGBColorSpace;
  panorama.needsUpdate = true;
  panorama.wrapS = T.MirroredRepeatWrapping;

  const horizon = new T.Mesh(
    new T.PlaneGeometry(5000, 4500),
    finish({ map: panorama, fog: false }),
  );
  // Scatter warm light into the blue shadows of the distant skyline.
  horizon.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `
      #include <map_fragment>
      float luminance = dot(diffuseColor.rgb, vec3(.21,.72,.07));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(luminance), .41)
        + vec3(.013, .013, .028);
    `,
    );
  };
  district.add(horizon);
  const haze = new T.Fog(0xb69989, 330, 1030);
  // Thin, feathered pools of light fall off at the mullions and edges.
  const scan = finish({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    map: map(512, 128, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 128);
      for (const [y, a] of [
        [0, 0],
        [0.29, 0.08],
        [0.47, 0.39],
        [0.5, 0.82],
        [0.53, 0.39],
        [0.71, 0.08],
        [1, 0],
      ])
        g.addColorStop(y, "rgba(255,188,112," + a + ")");
      c.fillStyle = g;
      c.fillRect(0, 0, 512, 128);
      c.globalCompositeOperation = "destination-in";
      const fade = c.createLinearGradient(0, 0, 512, 0);
      for (const [x, a] of [
        [0, 0],
        [0.08, 0.63],
        [0.34, 1],
        [0.8, 0.94],
        [1, 0],
      ])
        fade.addColorStop(x, "rgba(255,255,255," + a + ")");
      c.fillStyle = fade;
      c.fillRect(0, 0, 512, 128);
    }),
  });
  const stripe = new T.Mesh(new T.PlaneGeometry(22.6, 7), scan);
  stripe.rotation.y = Math.PI;
  district.add(stripe);
  const officeWindow = new T.Mesh(
    new T.PlaneGeometry(10, 3.2),
    finish({
      map: windowMap,
      transparent: true,
      depthWrite: false,
      toneMapped: true,
    }),
  );
  officeWindow.rotation.y = Math.PI;
  officeWindow.position.set(0, 1.6, -3.56);
  district.add(officeWindow);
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
  veil.renderOrder = 1;
  district.add(veil);
  const label = document.querySelector("#scan");
  const floorNumber = label.querySelector("strong");
  const smooth = T.MathUtils.smoothstep;
  return (t, eye, target, model, camera, seconds) => {
    const outside = t < 0.405;
    camera.far = outside ? 1800 : 120;
    // Keep sufficient depth precision for the thin metal and glass layers.
    camera.near = outside ? 0.35 - 0.332 * smooth(t, 0.35, 0.396) : 0.018;
    district.visible = outside;
    officeWindow.visible = t < 0.348;
    officeWindow.material.opacity = 1 - smooth(t, 0.338, 0.348);
    model.room.visible = t > 0.338;

    model.city.visible = eye.z > -8.5;
    scene.fog = outside ? haze : model.fog;
    label.hidden = t < 0.157 || t > 0.355;
    if (!outside) return;
    horizon.material.color.copy(model.city.material.color);
    // Once the facade fills the view, the streets and towers are occluded.
    streetLevel.visible = !model.city.visible && t < 0.37;
    traffic(t, seconds);
    // A level backdrop keeps the river horizontal on wide screens.
    const yaw = Math.atan2(target.x - eye.x, target.z - eye.z);
    horizon.rotation.y = Math.PI + yaw;
    horizon.position.set(eye.x + 790 * sin(yaw), eye.y, eye.z + 790 * cos(yaw));
    panorama.repeat.x = 2.25;
    panorama.offset.x = 0.455 - (yaw * 2.25) / tau - panorama.repeat.x * 0.5;
    const street = smooth(t, 0.06, 0.155) * (1 - smooth(t, 0.2, 0.3));
    panorama.repeat.y = (3.4 - 1.42 * street) * 1.5;
    panorama.offset.y =
      0.41 -
      panorama.repeat.y * 0.5 +
      0.172 * (1 - smooth(t, 0, 0.105)) -
      0.12 * street;
    haze.near = 265 - 190 * smooth(t, 0.01, 0.14);
    haze.far = 1020 - 340 * smooth(t, 0.07, 0.24);
    const floor = 1 + (level - 1) * smooth(t, 0.18, 0.283);
    const highlight = smooth(t, 0.16, 0.185) * (1 - smooth(t, 0.33, 0.364));
    // Settle the scan below the pendant lights instead of bleaching the glass.
    const locked = smooth(t, 0.27, 0.306);
    scan.opacity = highlight * (0.72 - 0.38 * locked);
    const podium = 1 - smooth(floor, 3, 4);
    const focus = smooth(t, 0.285, 0.342);
    stripe.scale.x = 1 + podium - 0.55 * focus;
    stripe.scale.y = 0.77 - 0.59 * locked;
    stripe.position.set(
      -5 + 5 * focus,
      (floor - level) * pitch + 1.6 - 1.49 * locked,
      -4.65 - 12.6 * podium,
    );
    label.style.opacity = highlight;
    const reading = String(Math.round(floor)).padStart(2, "0");
    if (floorNumber.textContent !== reading) floorNumber.textContent = reading;
    reflection.offset.x = 0.2 + eye.x * 0.007;
    const angle = Math.abs(eye.x) / (Math.abs(eye.z + 3.5) + 1);
    veil.material.opacity =
      (0.24 + 0.35 * angle) * (1 - smooth(t, 0.338, 0.387));
  };
}
