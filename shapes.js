// Each face has a flat centre and a rounded border. Build in metres so
// even a thin desk slab has the same corner radius along all three axes.
export function shapes(T) {
  const cache = new Map();
  function bevel(w, h, d, r, segments = 2) {
    const key = [w, h, d, r, segments].join();
    if (cache.has(key)) return cache.get(key);
    const count = 2 * segments + 1;
    const geo = new T.BoxGeometry(1, 1, 1, count, count, count);
    const { position, normal, uv } = geo.attributes;
    const point = new T.Vector3(),
      core = new T.Vector3(),
      n = new T.Vector3();
    const dims = [w, h, d];
    function remap(t, size) {
      const u = (0.5 - Math.abs(t)) * count;
      return Math.sign(t) * (0.5 * size - r * Math.min(1, u / segments));
    }
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i);
      for (let j = 0; j < 3; j++) {
        const edge = dims[j] / 2 - r;
        const v = remap(point.getComponent(j), dims[j]);
        point.setComponent(j, v);
        core.setComponent(j, T.MathUtils.clamp(v, -edge, edge));
      }
      n.subVectors(point, core).normalize();
      point.copy(core).addScaledVector(n, r);
      const face = Math.floor(i / (count + 1) ** 2);
      const u = face < 2 ? point.z / d : point.x / w;
      const v = face === 2 || face === 3 ? point.z / d : point.y / h;
      uv.setXY(i, 0.5 + u, 0.5 + v);
      position.setXYZ(i, point.x, point.y, point.z);
      normal.setXYZ(i, n.x, n.y, n.z);
    }
    cache.set(key, geo);
    return geo;
  }
  function leaf(across = 6, along = 12) {
    const geo = new T.PlaneGeometry(1, 1, across, along);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const t = pos.getY(i) + 0.5,
        x = pos.getX(i);
      pos.setXYZ(
        i,
        x * Math.pow(Math.max(0, Math.sin(t * Math.PI)), 0.72),
        t,
        0.36 * t * t - 0.15 * Math.abs(x) + 0.022 * Math.sin(t * 12 + x),
      );
    }
    geo.computeVertexNormals();
    return geo;
  }
  return { bevel, leaf };
}
