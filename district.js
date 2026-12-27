import { shapes } from "./shapes.js";
// Streets and buildings use the same polar coordinates in metres.
const tau = Math.PI * 2;
const rings = [46, 96, 146, 196];
const { sin, cos } = Math;

function streets(c, rand) {
  const units = c.canvas.width / 512;
  c.translate(c.canvas.width / 2, c.canvas.height / 2);
  c.scale(units, units);
  c.fillStyle = "#273526";
  c.fillRect(-256, -256, 512, 512);
  for (let i = 0; i < 14000; i++) {
    c.fillStyle = i % 2 ? "#435036" : "#353a2a";
    c.fillRect(rand() * 512 - 256, rand() * 512 - 256, 3, 3);
  }
  // Draw curbs before asphalt, leaving the intersections open.
  for (const [width, color] of [
    [19, "#72665b"],
    [16, "#b5a38b"],
    [15.4, "#363435"],
  ]) {
    c.strokeStyle = color;
    c.lineWidth = width;
    for (const r of rings) {
      c.beginPath();
      c.arc(0, 0, r, 0, tau);
      c.stroke();
    }
    for (let i = 0; i < 8; i++) {
      c.rotate(tau / 8);
      c.beginPath();
      c.moveTo(0, 46);
      c.lineTo(0, 370);
      c.stroke();
    }
  }
  c.lineWidth = 0.19;
  for (const r of rings) {
    const gap = 10 / r;
    for (let i = 0; i < 8; i++) {
      c.rotate(tau / 8);
      for (const offset of [-7, -3.5, 0, 3.5, 7]) {
        c.strokeStyle = offset === 0 ? "#cd9f65" : "#d9d0b2";
        c.setLineDash(Math.abs(offset) === 3.5 ? [2, 3] : []);
        c.beginPath();
        c.arc(0, 0, r + offset, gap, tau / 8 - gap);
        c.stroke();
        c.beginPath();
        c.moveTo(offset, r + 10);
        c.lineTo(offset, r + 40);
        c.stroke();
      }
      c.fillStyle = "#b8afa0";
      for (let x = -6; x <= 6; x += 1.2) c.fillRect(x, r + 8, 0.52, 1.7);
    }
  }
  c.setLineDash([]);
  c.fillStyle = "#776859";
  c.fillRect(-25, -18, 50, 38);
  c.fillStyle = "#534e48";
  c.fillRect(-12, -39, 24, 23);
  for (const [r, tint] of [
    [9, "#a99680"],
    [8, "#363233"],
    [4, "#86725e"],
    [3.4, "#374029"],
  ]) {
    c.fillStyle = tint;
    c.beginPath();
    c.ellipse(0, -27, r, r * 0.79, 0, 0, tau);
    c.fill();
  }
  // The entrance drive has its own paving, pedestrian crossing and median.
  c.fillStyle = "#39323a";
  c.fillRect(-8, -38, 16, 22);
  c.fillStyle = "#c3ac91";
  for (const x of [-7.7, 7.5]) c.fillRect(x, -138, 0.2, 117);
  c.fillStyle = "#44383b";
  c.fillRect(-14, -17, 28, 5);
  c.fillStyle = "#e7d7bb";
  for (let x = -7; x < 7; x += 0.85) c.fillRect(x, -52, 0.44, 2.3);
  // Bake lamp pools into the asphalt instead of adding dynamic lights.
  for (const side of [-1, 1]) {
    for (let z = -16; z > -150; z -= 6) {
      const x = side * 8;
      const glow = c.createRadialGradient(x, z, 0, x, z, 8);
      glow.addColorStop(0, "#ffc369ab");
      glow.addColorStop(0.45, "#f493433b");
      glow.addColorStop(1, "#ef7c2200");
      c.fillStyle = glow;
      c.fillRect(x - 8, z - 8, 16, 16);
    }
  }
}

// Layer small leaf clusters on a reusable cutout. Two intersecting crowns
// give each tree depth from the street and during the climb.
function canopy(c, rand) {
  c.fillStyle = "#3b2922";
  c.fillRect(123, 158, 10, 98);
  c.scale(1, 0.81);
  for (let i = 0; i < 380; i++) {
    const a = rand() * tau,
      r = Math.sqrt(rand()) * (0.88 + 0.08 * sin(7 * a) + 0.06 * cos(11 * a));
    const x = 128 + cos(a) * r * 104,
      y = 128 + sin(a) * r * 99;
    const light = 9 + (256 - y - x * 0.28) * 0.071 + rand() * 9;
    c.fillStyle = "#12231b";
    c.beginPath();
    c.arc(x, y, 8 + rand() * 8, 0, tau);
    c.fill();
    for (let j = 0; j < 30; j++) {
      c.fillStyle =
        "hsl(" +
        (75 + rand() * 50) +
        ", 35%, " +
        (light + rand() * 14 - 6) +
        "%)";
      c.fillRect(
        x - 18 + rand() * 32,
        y - 19 + rand() * 29,
        2 + rand() * 5,
        2 + rand() * 3,
      );
    }
  }
}

function facade(c, rand, type, image) {
  const rows = [22, 34, 19][type - 1],
    columns = [12, 15, 11][type - 1];
  const h = c.canvas.height / rows,
    w = c.canvas.width / columns;
  const g = c.createLinearGradient(0, 0, 0, c.canvas.height);
  g.addColorStop(0, ["#534f69", "#394861", "#5d536a"][type - 1]);
  g.addColorStop(0.38, ["#2c2c46", "#21243a", "#35354c"][type - 1]);
  g.addColorStop(1, "#181b25");
  c.fillStyle = g;
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  for (let j = 0; j < rows; j++) {
    const y = j * h;
    for (let i = 0; i < columns; i++) {
      const x = i * w,
        lit = rand() < 0.2;
      c.fillStyle = lit ? "#f8c181" : "#1a1d26";
      c.globalAlpha = lit ? 0.45 + rand() * 0.55 : rand() * 0.53;
      c.fillRect(x, y, w, h);
      c.globalAlpha = 1;
      if (lit) {
        const pane = [0, 7, 9, 13, 15][(i + j * 3) % 5];
        c.drawImage(
          image,
          (pane * image.width) / 16,
          0,
          image.width / 16,
          image.height / 4,
          x,
          y,
          w,
          h,
        );
        c.fillStyle = "#ffeecc";
        c.fillRect(x + w * 0.15, y + h * 0.15, 0.7 * w, h * 0.06);
        c.fillStyle = "#623b2680";
        c.fillRect(x, y + 0.7 * h, w, 0.3 * h);
      }
      c.fillStyle = "#151721a8";
      c.fillRect(x, y, 0.056 * w, h);
      c.fillRect(x, y, w, h * 0.08);
      if (i % 3 === 0 && type === 1) {
        c.fillStyle = "#837c88";
        c.fillRect(x, y, w * 0.22, h);
      }
    }
    c.fillStyle = type === 3 ? "#8a8086" : "#16172588";
    c.fillRect(0, y, c.canvas.width, h * 0.16);
    c.fillStyle = "#f5d7bd70";
    c.fillRect(0, y + 0.025 * h, c.canvas.width, h * 0.04);
  }
}

export function buildDistrict({
  T,
  district,
  ground,
  add,
  map,
  shade,
  finish,
  rand,
  offices,
  edge,
}) {
  const land = new T.Mesh(
    new T.PlaneGeometry(512, 512),
    finish({ map: map(1536, 1536, (c) => streets(c, rand)) }),
  );
  land.material.map.anisotropy = 4;
  land.position.set(-5, ground, 4.5);
  land.rotation.x = -Math.PI / 2;
  district.add(land);
  const styles = [
    finish({ map: offices, vertexColors: true }),
    ...[1, 2, 3].map((i) =>
      finish({
        map: map(384, 768, (c) => facade(c, rand, i, offices.image)),
        vertexColors: true,
      }),
    ),
  ];
  const trim = finish({ vertexColors: true });
  const rounded = shade(shapes(T).bevel(1, 1, 1, 0.055, 1));
  const card = new T.PlaneGeometry();
  const foliage = finish({
    map: map(256, 256, (c) => canopy(c, rand)),
    side: T.DoubleSide,
    alphaTest: 0.42,
  });
  const lamps = finish({
    map: map(96, 96, (c) => {
      const g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
      g.addColorStop(0, "#fffeda");
      g.addColorStop(0.085, "#ffeda9");
      g.addColorStop(0.12, "#ffc16a8a");
      g.addColorStop(0.36, "#ff9c4818");
      g.addColorStop(1, "#fa761200");
      c.fillStyle = g;
      c.fillRect(0, 0, 96, 96);
    }),
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  function light(x, y, z, size) {
    add(x, ground + y, z - 0.12, size, size, 1, 0xffffff, Math.PI, lamps, card);
  }
  const paving = map(512, 512, (c) => {
    c.fillStyle = "#ded6c9";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 18000; i++) {
      c.fillStyle = rand() > 0.5 ? "#fff2" : "#54413922";
      c.fillRect(rand() * 512, rand() * 512, 3, 3);
    }
    for (const [n, color] of [
      [0, "#272630"],
      [0.035, "#fff2db"],
      [0.09, "#64585a"],
      [0.115, "#ede1cc"],
    ]) {
      c.strokeStyle = color;
      c.lineWidth = 512 * 0.035;
      c.strokeRect(512 * n, 512 * n, 512 * (1 - 2 * n), 512 * (1 - 2 * n));
    }
    c.fillStyle = "#3b313675";
    c.fillRect(112, 146, 255, 210);
    for (let x = 155; x <= 355; x += 79) {
      c.fillStyle = "#554b4c";
      c.fillRect(x, 172, 68, 142);
      c.fillStyle = "#bbb5ac";
      c.fillRect(x + 5, 173, 57, 138);
      for (let y = 198; y < 305; y += 42) {
        c.fillStyle = "#5b5052";
        c.beginPath();
        c.arc(x + 33, y, 17, 0, tau);
        c.fill();
      }
    }
  });
  const roofs = finish({ map: paving, vertexColors: true });
  function tree(x, z, size) {
    const y = ground + size * 0.62;
    const tint = rand() < 0.5 ? 0xc2c59f : 0xffe0a6;
    const angle = rand() * 1.15 - 0.57;
    add(x, y, z, size, size * 1.24, 1, tint, angle, foliage, card);
    add(
      x,
      y,
      z,
      size * 0.93,
      size * 1.24,
      1,
      tint,
      angle + Math.PI / 2,
      foliage,
      card,
    );
  }
  for (let row = 0; row < 6; row++) {
    const radius = 71 + row * 50;
    const n = [16, 24, 40, 56, 64, 72][row];
    // Leave a full road plus pavements on either side of each sector.
    const perSector = n / 8;
    const slot = ((radius * tau) / 8 - 20) / perSector;
    const low = row < 3;
    for (let i = 0; i < n; i++) {
      const a = low
        ? (Math.floor(i / perSector) * tau) / 8 +
          (10 + ((i % perSector) + 0.5) * slot) / radius
        : (tau * (i + 0.5)) / n;
      const x = -5 + sin(a) * radius,
        z = 4.5 + cos(a) * radius;
      // The camera only approaches from the south. Skip blocks behind
      // it, keeping a generous margin for wide screens and roof edges.
      if (z < -162 || Math.abs(x + 5) > (z + 195) * 2.2) continue;
      const w = low
        ? Math.min(22, slot * (0.64 + 0.16 * rand()))
        : 14 + rand() * 13;
      const d = low ? 16 + rand() * 7 : 15 + rand() * 11;
      const h = low
        ? (z < -95 ? 11 : 6) + rand() * 5
        : 17 + rand() ** 1.55 * (row === 3 ? 64 : 89);
      const type = low ? 0 : 1 + Math.floor(rand() * 3);
      const roof = [0x9992a4, 0x7e7a92, 0x636583, 0x918597][i % 4];
      const rot = low ? a : (Math.round((4 * a) / Math.PI) * Math.PI) / 4;
      add(
        x,
        ground + h / 2,
        z,
        w,
        h,
        d,
        rand() > 0.5 ? 0xbac9e6 : new T.Color(1.4, 1.2, 1.15),
        rot,
        styles[type],
      );
      add(x, ground + h, z, w + 0.42, 0.42, d + 0.42, roof, rot, roofs);
      const plantWidth = w * (0.28 + rand() * 0.17);
      add(x, ground + h + 0.95, z, plantWidth, 1.7, d * 0.31, roof, rot, roofs);
      if (low) {
        // Projecting floor plates catch the last light along curved edges.
        const near = z < -35 && Math.abs(x + 5) < 88;
        for (let floor = 1; floor <= (near ? 4 : 1); floor++) {
          add(
            x,
            ground + (h * floor) / 4 - 0.12,
            z,
            w + 0.73,
            0.38,
            d + 0.73,
            0xa59995,
            a,
            near ? trim : undefined,
            near ? rounded : undefined,
          );
        }
        add(
          x,
          ground + h + 1.84,
          z,
          plantWidth + 0.3,
          0.12,
          d * 0.31 + 0.3,
          0xaca4a1,
          a,
        );
        const ctx = land.material.map.image.getContext("2d");
        ctx.save();
        ctx.translate(x + 5, z - 4.5);
        ctx.rotate(-a);
        ctx.fillStyle = "#100d1877";
        ctx.fillRect(-w * 0.6, -d * 0.57, w * 1.19, d * 1.14);
        ctx.restore();
        for (let j = -1; j <= 1; j++) {
          const r = radius - 13;
          const angle = a + (j * 6) / radius;
          tree(-5 + sin(angle) * r, 4.5 + cos(angle) * r, 5 + rand() * 5);
        }
      } else if (type !== 2) {
        if (h > 45 && i % 3 === 0) {
          // Setbacks only on taller buildings, below a slim lit parapet.
          add(x, ground + h + 2.7, z, w * 0.79, 5.4, d * 0.8, 0x4f5064, rot);
          add(
            x,
            ground + h + 5.4,
            z,
            w * 0.8,
            0.23,
            d * 0.81,
            0xc3a381,
            rot,
            edge,
          );
        }
        for (const side of [-1, 1]) {
          const dx = side * (w * 0.5 - 0.48);
          add(
            x + dx * cos(rot),
            ground + h / 2,
            z - dx * sin(rot),
            0.84,
            h,
            d + 0.32,
            roof,
            rot,
          );
        }
      }
    }
  }
  // The viaduct bends through the business district. The deck, supports
  // and two warm edge strips reuse the existing instanced meshes.
  const viaduct = new T.CatmullRomCurve3(
    [
      [-93, 192],
      [-69, 155],
      [-57, 102],
      [-68, 48],
      [-102, 12],
      [-157, -20],
      [-193, -34],
    ].map(([x, z]) => new T.Vector3(x, 0, z)),
  );
  const spans = viaduct.getSpacedPoints(48);
  for (let i = 1; i < spans.length; i++) {
    const start = spans[i - 1],
      end = spans[i];
    const { x, z } = start.clone().lerp(end, 0.5);
    const a = Math.atan2(start.z - end.z, end.x - start.x);
    const length = start.distanceTo(end);
    add(x, ground + 14, z, length + 0.76, 1.15, 10, 0x524951, a);
    if (i % 4 === 0) add(x, ground + 7, z, 1.6, 14, 5, 0x524854, a);
    for (const side of [-1, 1]) {
      const dx = x + sin(a) * 4.7 * side,
        dz = z + cos(a) * 4.7 * side;
      add(
        dx,
        ground + 14.84,
        dz,
        length + 0.6,
        0.42,
        0.42,
        side === 1 ? 0xffc171 : 0xf4713c,
        a,
        edge,
      );
      if (i % 2 === 0) light(dx, 15.4, dz, 6.5);
    }
  }
  // Follow the curves with warm stationary lights.
  for (const r of rings) {
    for (let i = 0; i < r; i++) {
      const a = (tau * i) / r;
      if (Math.abs(sin(4 * a)) * r < 40) continue;
      const x = -5 + sin(a) * (r + 8.7),
        z = 4.5 + cos(a) * (r + 8.7);
      if (z < -135 || Math.abs(x + 5) > (z + 165) * 1.55) continue;
      light(x, 3.5, z, 6.4);
    }
  }
  for (let i = 0; i < 36; i++) {
    const a = (i * tau) / 36;
    if (cos(a) > -0.91)
      tree(-5 + sin(a) * 32, 4.5 + cos(a) * 32, 6 + rand() * 5);
  }
  // Trees beside the near kerb and on the verges break up the roof grid.
  for (const r of [62, 84, 133, 184]) {
    for (let i = 0; i < r; i++) {
      const a = (tau * (i + 0.3)) / r;
      const x = -5 + sin(a) * r,
        z = 4.5 + cos(a) * r;
      if (
        z < -126 ||
        Math.abs(sin(4 * a)) * r < 48 ||
        Math.abs(x + 5) > (z + 165) * 1.3
      )
        continue;
      tree(x, z, 4 + rand() * 5);
      if (i % 3 === 0) light(x, 3.4, z - 3, 7);
    }
  }
  // Raised oval planter, clipped median and bronze kerbs.
  const island = shade(new T.CylinderGeometry(0.5, 0.5, 1, 32));
  add(-5, ground + 0.22, -22.5, 15, 0.44, 7, 0xcda982, 0, trim, island);
  add(-5, ground + 0.49, -22.5, 14.4, 0.23, 6.5, 0x3c562d, 0, trim, island);
  for (const side of [-1, 1]) {
    const x = -5 + side * 8.65;
    for (let i = 0; i < 21; i++) {
      const z = -17 - i * 6;
      if (i === 4 || i === 5 || i === 12 || i === 13) continue;
      add(x, ground + 1.7, z, 0.12, 3.4, 0.12, 0x493b36);
      light(x, 3.48, z, 5.8);
      tree(x + side * 3.5, z, 4 + rand() * 3);
    }
    for (const z of [-67, -117]) {
      for (let line = -12; line <= 12; line += 6)
        add(
          -5 + side * 4.15,
          ground + 0.04,
          z + line,
          0.14,
          0.03,
          2.45,
          0xeae0d8,
          0,
          edge,
        );
      add(-5 + side * 0.79, ground + 0.18, z, 0.15, 0.32, 29, 0xcba68a);
      add(-5 + side * 7.95, ground + 0.15, z, 0.28, 0.25, 29, 0xe8c4a6);
    }
    light(-5 + side * 7.7, 3.65, -17.2, 8);
    for (let i = 0; i < 5; i++) light(-5 + side * (1 + i * 2.4), 0.35, -14, 6);
  }
  for (const z of [-67, -117])
    add(-5, ground + 0.19, z, 1.46, 0.38, 29, 0x4b6031);
}
