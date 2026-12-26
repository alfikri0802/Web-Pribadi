// Streets, buildings and traffic use the same polar coordinates in metres.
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
  const shade = c.createRadialGradient(0, 0, 12, 0, 0, 41);
  shade.addColorStop(0, "#0b0612db");
  shade.addColorStop(1, "#01051100");
  c.fillStyle = shade;
  c.fillRect(-41, -41, 82, 82);
}

function facade(c, rand, type) {
  const rows = [4, 22, 34, 19][type],
    columns = [10, 12, 15, 11][type];
  const h = c.canvas.height / rows,
    w = c.canvas.width / columns;
  const g = c.createLinearGradient(0, 0, 0, c.canvas.height);
  g.addColorStop(0, ["#846c5e", "#b4a59f", "#828b98", "#9e8074"][type]);
  g.addColorStop(0.38, ["#504546", "#595361", "#45485b", "#736363"][type]);
  g.addColorStop(1, "#181b25");
  c.fillStyle = g;
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  for (let j = 0; j < rows; j++) {
    const y = j * h;
    for (let i = 0; i < columns; i++) {
      const x = i * w,
        lit = rand() < 0.105;
      c.fillStyle = lit ? "#f8c181" : "#1a1d26";
      c.globalAlpha = lit ? 0.45 + rand() * 0.55 : rand() * 0.53;
      c.fillRect(x, y, w, h);
      c.globalAlpha = 1;
      if (lit) {
        c.fillStyle = "#ffeecc";
        c.fillRect(x + w * 0.15, y + h * 0.15, 0.7 * w, h * 0.06);
        c.fillStyle = "#623b2680";
        c.fillRect(x, y + 0.7 * h, w, 0.3 * h);
      }
      c.fillStyle = "#151721a8";
      c.fillRect(x, y, 0.056 * w, h);
      c.fillRect(x, y, w, h * 0.08);
      if (i % 3 === 0 && type === 1) {
        c.fillStyle = "#c6b4a3";
        c.fillRect(x, y, w * 0.22, h);
      }
    }
    c.fillStyle = type === 3 ? "#c7b5aa" : "#16172588";
    c.fillRect(0, y, c.canvas.width, h * (type === 0 ? 0.29 : 0.16));
    c.fillStyle = "#f5d7bd70";
    c.fillRect(0, y + 0.025 * h, c.canvas.width, h * 0.04);
  }
}

// Body, cabin and running lights are batched once per carriageway.
// Rotate the two lanes as groups instead of updating hundreds of cars.
function cars(T, district, ground, rand, shade, finish) {
  const meshShape = shade(new T.BoxGeometry());
  const mat = finish({ vertexColors: true });
  const transform = new T.Object3D();
  return [-1, 1].map((sign) => {
    const parts = [];
    const paint = [0xeee9db, 0xd1d1ca, 0x363a43, 0x282731, 0x9e5640, 0x847e76];
    for (const r of rings) {
      const count = Math.floor((tau * r) / 13);
      for (let i = 0; i < count; i++) {
        if (rand() < 0.18) continue;
        const angle = (tau * (i + rand() * 0.5)) / count;
        const radius = r + sign * (rand() < 0.5 ? 1.8 : 5.2);
        function part(shift, y, w, h, d, color) {
          const x = sin(angle) * radius + cos(angle) * shift * sign;
          const z = cos(angle) * radius - sin(angle) * shift * sign;
          transform.position.set(x, y, z);
          transform.rotation.y = angle;
          transform.scale.set(w, h, d);
          transform.updateMatrix();
          parts.push([transform.matrix.clone(), new T.Color(color)]);
        }
        const color = paint[Math.floor(rand() * paint.length)];
        part(0, 0.54, 4, 0.84, 1.78, color);
        part(-0.15, 1.05, 2.54, 0.55, 1.6, 0x333843);
        part(-0.22, 1.36, 1.72, 0.1, 1.5, color);
        part(2, 0.67, 0.19, 0.23, 1.61, 0xffebc5);
        part(-2, 0.64, 0.15, 0.24, 1.58, 0xfe4e26);
      }
    }
    const mesh = new T.InstancedMesh(meshShape, mat, parts.length);
    parts.forEach(([m, tint], i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, tint);
    });
    mesh.position.set(-5, ground, 4.5);
    district.add(mesh);
    return mesh;
  });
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
}) {
  const land = new T.Mesh(
    new T.PlaneGeometry(512, 512),
    finish({ map: map(1536, 1536, (c) => streets(c, rand)) }),
  );
  land.position.set(-5, ground, 4.5);
  land.rotation.x = -Math.PI / 2;
  district.add(land);
  const styles = [0, 1, 2, 3].map((i) =>
    finish({
      map: map(384, i ? 768 : 192, (c) => facade(c, rand, i)),
      vertexColors: true,
    }),
  );
  const leaves = shade(new T.IcosahedronGeometry(1, 0));
  const foliage = finish({ vertexColors: true });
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
    add(x, ground + 1.5, z, 0.38, 3, 0.38, 0x594638);
    for (let i = 0; i < 3; i++) {
      const a = rand() * tau;
      add(
        x + cos(a) * 0.95,
        ground + size + rand() * 1.4,
        z + sin(a) * 0.95,
        size * 0.87,
        size,
        size * 0.85,
        [0x37502b, 0x526538, 0x2b452e][i],
        a,
        foliage,
        leaves,
      );
    }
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
      // Keep the descending approach clear above the south avenue.
      if (!low && z < -165 && x > -26 && x < 125) continue;
      const w = low
        ? Math.min(23, slot * (0.72 + 0.14 * rand()))
        : 14 + rand() * 13;
      const d = low ? 16 + rand() * 7 : 15 + rand() * 11;
      const h = low
        ? 9 + rand() * 6
        : 20 + rand() ** 1.55 * (row === 3 ? 59 : 84);
      const type = low ? 0 : 1 + Math.floor(rand() * 3);
      const roof = [0xfff3e5, 0xdacdcc, 0xa9a3a1, 0xe9d8c5][i % 4];
      const rot = low ? a : (Math.round((4 * a) / Math.PI) * Math.PI) / 4;
      add(
        x,
        ground + h / 2,
        z,
        w,
        h,
        d,
        rand() > 0.5 ? 0xe3dfeb : 0xfff4ec,
        rot,
        styles[type],
      );
      add(x, ground + h, z, w + 0.42, 0.59, d + 0.42, roof, rot, roofs);
      add(
        x,
        ground + h + 0.93,
        z,
        w * (0.28 + rand() * 0.2),
        1.7,
        d * 0.31,
        roof,
        rot,
        roofs,
      );
      if (low) {
        // Recess the lower storeys with a second cornice and cast shadow.
        add(x, ground + h * 0.63, z, w + 0.32, 0.24, d + 0.32, 0xa59385, a);
        for (const side of [-1, 1]) {
          const offset = side * (d / 2 + 0.07);
          add(
            x + sin(a) * offset,
            ground + h * 0.29,
            z + cos(a) * offset,
            w,
            0.16,
            0.12,
            0xc0ad95,
            a,
          );
          add(
            x + sin(a) * offset,
            ground + h * 0.91,
            z + cos(a) * offset,
            w,
            0.17,
            0.12,
            0xb7a18b,
            a,
          );
        }
        const ctx = land.material.map.image.getContext("2d");
        ctx.save();
        ctx.translate(x + 5, z - 4.5);
        ctx.rotate(-a);
        ctx.fillStyle = "#100d1877";
        ctx.fillRect(-w * 0.6, -d * 0.57, w * 1.19, d * 1.14);
        ctx.restore();
        for (const side of [-1, 1]) {
          const r = radius + side * 13;
          tree(-5 + sin(a) * r, 4.5 + cos(a) * r, 2 + rand() * 1.5);
        }
      } else if (type !== 2) {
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
  const lamps = finish();
  for (const r of rings) {
    for (let i = 0; i < Math.round(r / 3); i++) {
      const a = (tau * i) / Math.round(r / 3);
      if (Math.abs(sin(4 * a)) * r < 44) continue;
      const x = -5 + sin(a) * (r + 8.7),
        z = 4.5 + cos(a) * (r + 8.7);
      add(x, ground + 1.8, z, 0.11, 3.6, 0.11, 0x433734);
      add(x, ground + 3.7, z, 0.46, 0.35, 0.46, 0xffdfaa, a, lamps);
    }
  }
  const [inbound, outbound] = cars(T, district, ground, rand, shade, finish);
  return (t, seconds) => {
    inbound.rotation.y = -t * 1.8 - seconds * 0.048;
    outbound.rotation.y = t * 2.2 + seconds * 0.056;
  };
}
