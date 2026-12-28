// Height (R) and perceptual roughness (G) share a single linear texture.
// The color texture stays in sRGB. Patterns are generated only once.
// Generate one pair of canvases at a time while the library downloads.
// Yield between materials so the loading screen and menu stay responsive.
export async function prepareFinishes() {
  let seed = 791;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const noise = () => random() - 0.5;
  async function surface(
    pattern,
    roughness,
    bumpScale,
    metalness = 0,
    repeat = 1,
  ) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    const size = 512;
    const maps = [0, 1].map(() => {
      const c = document.createElement("canvas");
      c.width = c.height = size;
      const context = c.getContext("2d");
      return { context, pixels: context.createImageData(size, size) };
    });
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const [brightness, height, rough] = pattern(x, y);
        const i = 4 * (y * size + x);
        const color = maps[0].pixels.data,
          data = maps[1].pixels.data;
        color[i] = color[i + 1] = color[i + 2] = brightness;
        data[i] = height;
        data[i + 1] = rough;
        color[i + 3] = data[i + 3] = 255;
      }
    for (const { context, pixels } of maps) context.putImageData(pixels, 0, 0);
    return {
      canvases: maps.map(({ context }) => context.canvas),
      roughness,
      bumpScale,
      metalness,
      repeat,
    };
  }
  function makeMaterial(
    T,
    { canvases, roughness, bumpScale, metalness, repeat },
  ) {
    const [map, detail] = canvases.map((canvas) => {
      const tex = new T.CanvasTexture(canvas);
      tex.wrapS = tex.wrapT = T.RepeatWrapping;
      tex.repeat.set(repeat, repeat);
      return tex;
    });
    map.colorSpace = T.SRGBColorSpace;
    return new T.MeshStandardMaterial({
      map,
      bumpMap: detail,
      roughnessMap: detail,
      roughness,
      bumpScale,
      metalness,
    });
  }
  // Start decoding the four small, local assets while the other finishes
  // are built. The room is still usable if an individual file is missing.
  async function load(url) {
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
      return image;
    } catch {
      return null;
    }
  }
  const photos = Promise.all([
    load("./assets/walnut.webp"),
    load("./assets/walnut-normal.webp"),
    load("./assets/walnut-roughness.webp"),
    load("./assets/venice.webp"),
  ]);
  const lines = Array.from({ length: 512 }, noise);
  const { sin, cos } = Math;
  const fabric = await surface(
    (x, y) => {
      const thread =
        cos(x * 1.57) * sin(y * 0.785) + cos(y * 1.57) * cos(x * 0.785);
      const fiber = thread * 27 + noise() * 57;
      return [211 + fiber, 128 + fiber * 1.6, 228 + fiber * 0.4];
    },
    1,
    0.002,
    0,
    4,
  );
  const plaster = await surface(
    (x, y) => {
      const n = noise() * 40 + sin(x * 0.18 + sin(y * 0.12)) * 5;
      return [235 + n * 0.55, 128 + n * 2, 220 + n];
    },
    0.95,
    0.001,
    0,
    3,
  );
  const metal = await surface(
    (x, y) => {
      const scratch = lines[y] * 48 + noise() * 12;
      return [237 + scratch * 0.7, 128 + scratch, 175 + scratch * 1.7];
    },
    0.43,
    0.00028,
    0.91,
  );
  const cover = await surface(
    (x, y) => {
      const n = noise() * 46 + sin(x * 0.79) * 7 + cos(y * 0.79) * 6;
      return [225 + n, 128 + n * 1.4, 195 + n];
    },
    0.84,
    0.0007,
  );
  const glass = await surface(
    (x, y) => {
      const n = sin(0.028 * x + sin(0.021 * y)) * 7 + noise() * 5;
      return [252 + n * 0.3, 128 + n, 145 + n];
    },
    0.27,
    0.0003,
    0.35,
  );
  const [wood, relief, rough, sunset] = await photos;
  return (T) => {
    const materials = { fabric, plaster, metal, cover, glass };
    for (const key of Object.keys(materials))
      materials[key] = makeMaterial(T, materials[key]);
    function tile(image) {
      if (!image) return null;
      const tex = new T.Texture(image);
      tex.wrapS = tex.wrapT = T.RepeatWrapping;
      tex.needsUpdate = true;
      return tex;
    }
    const grain = tile(wood || cover.canvases[0]);
    grain.colorSpace = T.SRGBColorSpace;
    grain.anisotropy = 2;
    materials.timber = new T.MeshStandardMaterial({
      map: grain,
      normalMap: tile(relief),
      normalScale: new T.Vector2(0.67, 0.67),
      roughnessMap: tile(rough),
      roughness: rough ? 0.62 : 0.44,
    });
    materials.hdr = tile(sunset);
    if (materials.hdr) materials.hdr.wrapT = T.ClampToEdgeWrapping;
    materials.glass.transparent = true;
    materials.glass.opacity = 0.12;
    materials.glass.depthWrite = false;
    return materials;
  };
}

// Venice Sunset, downsampled in linear radiance before logarithmic encoding.
// The same sun direction (+X, -Z) is used by the dome and the window probe.
export const skyGLSL = `
  uniform sampler2D radiance;
  vec3 decodeSky(vec2 coord){
    return (exp2(texture2D(radiance,coord).rgb*14.)-1.)*.0625;
  }
  vec3 skyLight(vec3 d){
    vec2 coord=vec2(atan(d.z,d.x)*.159155+.69,asin(clamp(d.y,-1.,1.))*.31831+.5);
    return decodeSky(coord);
  }
`;

// Capture the HDR sky through the two windows plus the local light strips.
// Skip PMREM on the default path. Only retain the finished cube-UV atlas.
export function environment(T, renderer, hdr, size) {
  const studio = new T.Scene();
  const geo = new T.SphereGeometry(6, 24, 12);
  const sky = new T.ShaderMaterial({
    side: T.BackSide,
    uniforms: { radiance: { value: hdr } },
    vertexShader: `varying vec3 direction;
      void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:
      skyGLSL +
      `varying vec3 direction;
    void main(){
      vec3 d=normalize(direction);
      vec3 rgb=mix(vec3(.16,.095,.055),vec3(.15,.21,.35),smoothstep(-.4,.35,d.y));
      if(max(d.x,-d.z)>.6 && abs(d.y)<.57){
        rgb+=mix(vec3(1.3,.68,.35),vec3(.48,.74,1.2),smoothstep(-.26,.27,d.y));
        rgb+=min(skyLight(d)*.88,vec3(8.));
        if(fract(atan(d.z,d.x)*3.)<.06)rgb*=.08;
      }
      if(d.y>.6 && abs(abs(d.x)-.38)<.043)rgb+=vec3(7.,5.,3.);
      if(d.z>.7 && abs(d.y-.24)<.04)rgb+=vec3(4.,2.,.9);
      gl_FragColor=vec4(rgb,1.);
    }`,
  });
  studio.add(new T.Mesh(geo, sky));
  const pmrem = new T.PMREMGenerator(renderer);
  const probe = pmrem.fromScene(studio, 0, 0.1, 12, { size });
  pmrem.dispose();
  geo.dispose();
  sky.dispose();
  return probe;
}

// A single tiled herringbone surface, with grain along each board.
// Generate the tile in pairs so even the cut ends meet across its edges.
export function parquet(T, timber, random) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 1024;
  const c = tile.getContext("2d");
  const tones = [
    "#a76b45",
    "#874e30",
    "#915c3d",
    "#b47d53",
    "#965837",
    "#996343",
  ];
  function board(x, y, vertical) {
    // Wrap the origin, then duplicate any board crossing the tile boundary.
    x = (x + 16) % 16;
    y = (y + 16) % 16;
    const tone = tones[Math.floor(random() * tones.length)];
    const offset = Math.floor(random() * 380);
    for (const dx of x > 12 ? [0, -16] : [0])
      for (const dy of y > 12 ? [0, -16] : [0]) {
        c.save();
        c.translate((x + dx) * 64, (y + dy) * 64);
        if (vertical) {
          c.translate(64, 0);
          c.rotate(Math.PI / 2);
        }
        c.drawImage(timber.map.image, 0, offset, 512, 128, 0, 0, 256, 64);
        c.globalCompositeOperation = "multiply";
        c.fillStyle = tone;
        c.fillRect(0, 0, 256, 64);
        c.globalCompositeOperation = "source-over";
        c.fillStyle = "#30190caa";
        c.fillRect(0, 0, 256, 1);
        c.fillRect(0, 0, 1, 64);
        c.fillStyle = "#ffc49155";
        c.fillRect(0, 1, 256, 1);
        c.restore();
      }
  }
  for (let x = 0; x < 16; x++)
    for (const y of [16 - x, 24 - x]) {
      board(x, y, false);
      board(x + 4, y, true);
    }
  const map = new T.CanvasTexture(tile);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  const geometry = new T.PlaneGeometry(10, 7, 40, 28);
  const { position, uv } = geometry.attributes;
  const shades = [];
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i);
    const unit = Math.SQRT1_2 / 2.24;
    uv.setXY(i, (x - y) * unit, (x + y) * unit);
    const distance = Math.min(5 - Math.abs(x), 3.5 - Math.abs(y));
    const ambient = 0.38 + 0.62 * T.MathUtils.smoothstep(distance, 0, 1.2);
    shades.push(ambient, ambient, ambient);
  }
  geometry.setAttribute("color", new T.Float32BufferAttribute(shades, 3));
  const material = new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.003,
    roughness: 0.38,
    vertexColors: true,
  });
  return { geometry, material };
}
