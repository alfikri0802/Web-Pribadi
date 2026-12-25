// Dimensions in metres. Static parts sharing geometry and finish are batched.
export function build(T, scene, config, sky) {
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
  const grain = texture(512, 256, (c) => {
    c.fillStyle = "#f3ce9f";
    c.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 4000; i++) {
      c.fillStyle = rand() < 0.5 ? "#401a080f" : "#fff5ce15";
      c.fillRect(rand() * 600 - 120, rand() * 256, rand() * 145, rand() * 2);
    }
  });
  const cloth = texture(256, 256, (c) => {
    c.fillStyle = "#aaa7a0";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 256; i += 2) {
      c.fillStyle = "#ffffff66";
      c.fillRect(0, i, 256, 1);
      c.fillRect(i, 0, 1, 256);
    }
  });
  const plain = new T.MeshPhongMaterial({ shininess: 24, specular: 0x171717 });
  const timber = new T.MeshPhongMaterial({
    map: grain,
    shininess: 32,
    specular: 0x33281e,
  });
  const fabric = new T.MeshLambertMaterial({ map: cloth });
  const lit = new T.MeshBasicMaterial();
  const metal = new T.MeshPhongMaterial({ shininess: 65, specular: 0xffdca0 });
  const glass = new T.MeshPhongMaterial({
    transparent: true,
    opacity: 0.09,
    depthWrite: false,
    shininess: 20,
    side: T.DoubleSide,
  });
  const dark = 0x25272b,
    oak = 0xa96741,
    gold = 0xd8a25e,
    white = 0xeee4d2;
  const cube = new T.BoxGeometry(),
    cyl = new T.CylinderGeometry(0.5, 0.5, 1, 32),
    ball = new T.SphereGeometry(0.5, 14, 10);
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
      cyl,
    );
    o.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
  }
  function light(p, x, y, z, power, range) {
    const l = new T.PointLight(0xffae60, power, range, 1.65);
    p.add(l);
    l.position.set(x, y, z);
    return l;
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
    const o = new T.Mesh(new T.PlaneGeometry(w, d), shade);
    o.rotation.x = -Math.PI / 2;
    o.position.set(x, y, z);
    p.add(o);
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
  part(room, -5, 1.6, 0, 0.1, 3.2, 7, 0xb3a998);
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
    part(wall, 0, 1.6, 0, w, 3.2, 0.01, 0x86aed2, glass);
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
  function books(p, x, y, z, n) {
    for (let j = 0; j < n; j++) {
      const h = 0.2 + rand() * 0.145;
      part(
        p,
        x + j * 0.057,
        y + h / 2,
        z,
        0.053,
        h,
        0.17,
        [0x334041, 0x924333, 0xdccbaa, 0x514336, 0x303743][
          Math.floor(rand() * 5)
        ],
      );
      part(p, x + j * 0.057, y + 0.05, z + 0.086, 0.045, 0.012, 0.004, gold);
    }
  }
  part(shelf, 0, 1.3, -0.2, 4, 2.6, 0.08, 0x623725, timber);
  for (let i = -2; i <= 2; i++)
    part(shelf, i * 0.99, 1.3, 0, 0.047, 2.6, 0.5, oak, timber);
  for (let i = 0; i < 6; i++) {
    const y = 0.4 + i * 0.44;
    part(shelf, 0, y, 0, 4, 0.045, 0.5, oak, timber);
    part(shelf, 0, y - 0.025, 0.21, 4, 0.012, 0.02, 0xffce76, lit);
    if (i === 5) break;
    for (let j = -2; j < 2; j++) {
      if ((i + j) % 3)
        books(
          shelf,
          j * 0.99 + 0.09,
          y + 0.024,
          0.09,
          6 + Math.floor(rand() * 9),
        );
      else if (i % 2 === 0) {
        for (let k = 0; k <= 4; k++)
          part(
            shelf,
            j + 0.51,
            y + 0.055 + k * 0.055,
            0.06,
            0.38 + rand() * 0.08,
            0.051,
            0.24,
            [dark, white, 0x923919][k % 3],
          );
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
  light(shelf, 0, 1.6, 0.77, 2.4, 3);
  part(room, 2, 0.4, 3.16, 2.6, 0.8, 0.55, oak, timber);
  books(room, 1, 0.8, 3, 9);
  function plant(x, y, z, s) {
    const p = group(room, [x, y, z]);
    p.scale.setScalar(s);
    part(p, 0, 0.19, 0, 0.39, 0.38, 0.39, 0xc9b297, plain, cyl);
    part(p, 0, 0.38, 0, 0.35, 0.012, 0.35, 0x251f1a, plain, cyl);
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4,
        h = 0.65 + rand() * 0.93,
        r = 0.14 + rand() * 0.27;
      const end = [r * Math.sin(a), h, r * Math.cos(a)];
      rod(p, [0, 0.33, 0], end, 0.013, 0x465429);
      const leaf = part(
        p,
        ...end,
        0.18,
        0.45,
        0.052,
        i % 2 ? 0x65804b : 0x355339,
        plain,
        ball,
      );
      leaf.rotation.set(0.75, a, 0, "YXZ");
    }
    shadow(p, 0, 0.004, 0, 1.1, 1);
  }
  for (const p of f.plants) plant(...p.position, 1.25);
  plant(4.35, 0, -2.98, 1);
  plant(-3.8, 0, 2.95, 0.87);
  const meeting = group(room, f.meetingTable.position);
  part(meeting, 0, 0.71, 0, 1.1, 0.06, 1.1, oak, timber, cyl);
  part(meeting, 0, 0.35, 0, 0.12, 0.7, 0.12, gold, metal, cyl);
  part(meeting, 0, 0.03, 0, 0.61, 0.05, 0.61, dark, plain, cyl);
  shadow(meeting, 0, 0.008, 0, 2.4, 2.4);
  part(
    meeting,
    0,
    0.755,
    0.17,
    0.34,
    0.025,
    0.25,
    0xbb6436,
    timber,
  ).rotation.y = -0.23;
  part(meeting, 0, 0.77, 0.17, 0.26, 0.005, 0.19, white).rotation.y = -0.23;
  plant(-2.33, 0.74, 0.35, 0.3);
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
    part(p, 0, 0.46, 0, 0.6, 0.175, 0.57, 0xab6843, fabric, ball);
    part(
      p,
      0,
      0.69,
      -0.22,
      0.62,
      0.51,
      0.18,
      0xac6740,
      fabric,
      ball,
    ).rotation.x = -0.19;
    shadow(p, 0, 0.004, 0, 1.14, 1.14);
  }
  for (const x of [-2.6, -2]) {
    rod(roof, [x, 3.12, 0.6], [x, 2.12, 0.6], 0.012, dark);
    part(roof, x, 2.08, 0.6, 0.14, 0.18, 0.14, gold, metal, cyl);
    part(roof, x, 1.935, 0.6, 0.24, 0.24, 0.24, 0xffe5af, lit, ball);
  }
  light(room, -2.3, 1.8, 0.6, 2.6, 3.6);
  light(room, 1.3, 2.77, 0.32, 3.1, 4);
  shadow(room, -4.67, 0.005, -0.1, 1.95, 6);
  shadow(room, 2, 0.005, 3.02, 4, 1.85);

  const desk = group(room, f.executiveDesk.position, f.executiveDesk.rotationY);
  part(desk, 0, 0.71, 0, 2.2, 0.08, 0.85, oak, timber);
  for (const x of [-0.965, 0.965]) {
    part(desk, x, 0.335, 0, 0.085, 0.67, 0.77, dark);
    part(desk, x, 0.64, 0, 0.092, 0.025, 0.775, gold, metal);
  }
  part(desk, 0, 0.49, -0.33, 1.9, 0.34, 0.045, oak, timber);
  part(desk, 0, 0.013, 0.25, 3.55, 0.024, 2.65, 0x887d70, fabric);
  for (const z of [-1, 1.5])
    part(desk, 0, 0.026, z, 3.42, 0.002, 0.016, 0xc7b494);
  shadow(desk, 0, 0.028, 0, 3, 1.83);
  const chair = group(room, f.officeChair.position, f.officeChair.rotationY);
  shadow(chair, 0, 0.029, 0, 1.26, 1.26);
  part(chair, 0, 0.295, 0, 0.084, 0.42, 0.084, dark, metal, cyl);
  for (let i = 0; i < 5; i++) {
    const base = group(chair, [0, 0, 0], i * 1.257);
    rod(base, [0, 0.17, 0], [0.33, 0.102, 0], 0.044, dark);
    part(
      base,
      0.33,
      0.073,
      0,
      0.085,
      0.085,
      0.07,
      dark,
      plain,
      cyl,
    ).rotation.x = 1.57;
  }
  part(chair, 0, 0.49, 0, 0.59, 0.17, 0.55, dark, fabric, ball);
  for (const i of [-1, 1]) {
    part(chair, i * 0.29, 0.594, 0, 0.032, 0.22, 0.04, dark);
    part(chair, i * 0.29, 0.712, 0, 0.074, 0.045, 0.27, dark);
    rod(chair, [i * 0.21, 0.47, 0.19], [i * 0.23, 1.12, 0.33], 0.035, dark);
  }
  part(chair, 0, 0.844, 0.28, 0.49, 0.64, 0.093, 0x44474b, fabric).rotation.x =
    0.19;
  part(chair, 0, 1.226, 0.34, 0.41, 0.21, 0.13, dark, fabric, ball);
  const lamp = group(room, f.deskLamp.position);
  part(lamp, 0, 0.013, 0, 0.2, 0.028, 0.2, gold, metal, cyl);
  rod(lamp, [0, 0, 0], [0.09, 0.35, 0], 0.025, gold, metal);
  rod(lamp, [0.09, 0.35, 0], [-0.2, 0.57, 0], 0.023, gold, metal);
  part(lamp, -0.2, 0.52, 0, 0.19, 0.12, 0.19, gold, metal, cyl);
  part(lamp, -0.2, 0.456, 0, 0.178, 0.01, 0.178, 0xffefa1, lit, cyl);
  const bulb = light(lamp, -0.2, 0.4, 0, 1, 1.35);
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
  part(desk, 0, 0.722, 0.426, 2.18, 0.004, 0.004, gold, metal);
  part(desk, 0.13, 0.754, 0.13, 0.82, 0.008, 0.45, 0x333130);
  function keyboard(p, x, y, z, width) {
    part(p, x, y, z, width, 0.016, width * 0.38, 0x66676a);
    for (let i = 0; i < 14; i++)
      for (let j = 0; j < 5; j++)
        part(
          p,
          x + ((i - 6.5) * width) / 14.6,
          y + 0.011,
          z + ((j - 2) * width) / 14,
          width / 16,
          0.009,
          width / 16,
          dark,
        );
  }
  keyboard(desk, 0.09, 0.771, 0.18, 0.42);
  part(desk, 0.42, 0.79, 0.18, 0.068, 0.065, 0.116, white, plain, ball);
  const monitor = group(room, f.ultrawideMonitor.position, -0.28);
  part(monitor, 0, -0.315, 0, 0.31, 0.017, 0.17, dark);
  part(monitor, 0, -0.2, -0.04, 0.063, 0.25, 0.05, dark);
  const laptop = group(desk, [-0.685, 0.9, 0.023], 0.06);
  keyboard(laptop, 0, -0.132, 0.1, 0.368);
  part(laptop, 0, -0.14, 0.157, 0.38, 0.014, 0.299, 0x999a9a);
  function screen(p, w, h, small) {
    part(p, 0, 0, 0, w + 0.02, h + 0.02, 0.025, dark);
    const map = texture(1024, small ? 640 : 420, (c) => {
      c.fillStyle = "#10181c";
      c.fillRect(0, 0, 1024, 640);
      c.fillStyle = "#c6ab76";
      c.font = "24px monospace";
      c.fillText(
        "AF    /    LT. 28                                    " +
          (small ? "TERMINAL" : "DASHBOARD"),
        42,
        53,
      );
      c.fillStyle = "#eee9dd";
      c.font = small ? "38px monospace" : "62px Georgia";
      c.fillText(small ? "fikri:~$ help _" : "Project archive", 42, 154);
      for (let i = 0; i < 8; i++) {
        c.fillStyle = i % 3 ? "#526468" : "#a5bfc1";
        c.fillRect(45, 211 + i * 21, 70 + rand() * 340, 8);
      }
      if (!small)
        for (let i = 0; i < 28; i++) {
          c.fillStyle = "#d4b783";
          c.fillRect(540 + i * 16, 358, 10, -(38 + rand() * 60 + i * 5));
        }
    });
    part(
      p,
      0,
      0,
      0.014,
      w,
      h,
      0.003,
      0xffffff,
      new T.MeshBasicMaterial({ map }),
    );
  }
  screen(monitor, 0.88, 0.36, false);
  screen(laptop, 0.369, 0.23, true);
  // Retain object identity for ray picking after batching.
  room.updateMatrixWorld(true);
  function ancestor(obj, root) {
    while (obj && obj !== root) obj = obj.parent;
    return !!obj;
  }
  const targets = [meeting, monitor, null, laptop, shelf, chair, desk];
  const pickable = [];
  for (const { mat, geo, list } of batches.values()) {
    for (const root of [room, roof, south]) {
      const parts = list.filter(
        ({ obj }) =>
          (ancestor(obj, roof) ? roof : ancestor(obj, south) ? south : room) ===
          root,
      );
      if (!parts.length) continue;
      const batch = new T.InstancedMesh(geo, mat, parts.length);
      batch.userData.ids = parts.map(({ obj, color }, i) => {
        batch.setMatrixAt(i, obj.matrixWorld);
        batch.setColorAt(i, new T.Color(color));
        obj.visible = false;
        const id = targets.findIndex((t) => t && ancestor(obj, t));
        return id === 4 ? 0 : id >= 5 ? 1 : id;
      });
      root.add(batch);
      if (mat !== glass) pickable.push(batch);
    }
  }
  // Keep ray hits on the glass separate from the opaque furniture.
  const corner = new T.Mesh(new T.BoxGeometry(1.6, 3.2, 0.02), glass);
  corner.position.set(4.2, 1.6, -3.49);
  corner.userData.ids = [2];
  const side = corner.clone();
  side.rotation.y = Math.PI / 2;
  side.position.set(4.99, 1.6, -2.66);
  room.add(corner, side);
  corner.visible = side.visible = false; // Pick volumes only. Glass is drawn by the window batch.
  pickable.push(corner, side);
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
  sun.shadow.normalBias = 0.009;
  for (const mesh of pickable) {
    mesh.castShadow = mesh.material !== glass && mesh.parent !== roof;
    mesh.receiveShadow = true;
  }
  const hemi = new T.HemisphereLight(0xfff7ef, 0xe1bca6, 1.5);
  scene.add(sun, hemi);
  const city = new T.Mesh(
    new T.CylinderGeometry(60, 60, 83, 96, 1, true),
    new T.MeshBasicMaterial({ map: sky, side: T.BackSide }),
  );
  sky.wrapS = T.MirroredRepeatWrapping;
  sky.repeat.x = 2;
  sky.offset.x = 0.07;
  city.position.y = 5;
  scene.add(city);
  scene.background = new T.Color(0x181d24);
  const sweep = { value: 2 },
    resolution = { value: new T.Vector2() };
  for (const { mat } of batches.values()) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.sweep = sweep;
      shader.uniforms.resolution = resolution;
      shader.vertexShader =
        "varying vec3 clayNormal;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `
 #include <begin_vertex>
 #ifdef USE_INSTANCING
 clayNormal=normalize(normalMatrix*mat3(instanceMatrix)*normal);
 #else
 clayNormal=normalize(normalMatrix*normal);
 #endif
 `,
        );
      shader.fragmentShader =
        "varying vec3 clayNormal;uniform float sweep;uniform vec2 resolution;\n" +
        shader.fragmentShader.replace(
          "#include <colorspace_fragment>",
          `
 #include <colorspace_fragment>
 vec2 pos=gl_FragCoord.xy/resolution;
 float boundary=smoothstep(sweep-.016,sweep+.016,pos.x+.38*(1.-pos.y));
 vec3 n=normalize(clayNormal);
 float clay=.66+.24*dot(n,normalize(vec3(.48,.84,.35)))+.09*dot(gl_FragColor.rgb,vec3(.33));
 gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(clay,clay*.99,clay*.955),boundary);
 `,
        );
    };
  }
  function theme(id) {
    const preset = config.lightingPresets.find((t) => t.id === id);
    daylight.value = id === "siang" ? 1 : 0;
    sun.color.set(preset.sunColor);
    sun.position.fromArray(preset.sunPosition);
    sun.intensity = preset.sunIntensity;
    hemi.intensity = preset.ambientIntensity * 2.35;
    bulb.intensity = preset.deskLampIntensity * 0.45;
    city.material.color.set(
      { siang: 0xffffff, golden_hour: 0xffe3ba, malam: 0x9aa9d5 }[id],
    );
    scene.background.set(preset.skyTopColor);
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
    roof,
    south,
    city,
    sweep,
    resolution,
    pickable,
    theme,
    screen: laptop.localToWorld(V(0, 0, 0.016)),
    anchors: [
      V(-2.3, 0.83, 0.6),
      monitor.localToWorld(V(0, 0, 0.02)),
      V(4.75, 1.42, -2.65),
      laptop.localToWorld(V(0, 0, 0.016)),
    ],
  };
}
