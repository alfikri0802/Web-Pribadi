import { skyGLSL } from "./materials.js";

// The room is rigid. Flatten each material into a few spatially local meshes
// once, keeping the owner of every triangle for occlusion-aware ray picking.
export function bakeMeshes(T, batches, zoneOf, ownerOf) {
  const buckets = new Map();
  for (const { geo, mat, list } of batches.values()) {
    for (const { obj, color } of list) {
      const zone = zoneOf(obj, mat);
      const key = mat.uuid + zone;
      if (!buckets.has(key))
        buckets.set(key, { zone, mat, parts: [], vertices: 0, indices: 0 });
      const bin = buckets.get(key);
      bin.vertices += geo.attributes.position.count;
      bin.indices += geo.index?.count ?? geo.attributes.position.count;
      bin.parts.push({ geo, obj, color, id: ownerOf(obj) });
    }
  }
  const pos = new T.Vector3(),
    n = new T.Vector3(),
    normal = new T.Matrix3(),
    tint = new T.Color();
  const result = [];
  for (const { zone, mat, parts, vertices, indices } of buckets.values()) {
    const g = new T.BufferGeometry();
    const attr = (name, size) => {
      const a = new T.BufferAttribute(new Float32Array(vertices * size), size);
      g.setAttribute(name, a);
      return a;
    };
    const positions = attr("position", 3),
      normals = attr("normal", 3),
      uv = attr("uv", 2),
      colors = attr("color", 3);
    const index =
      vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
    const ids = new Int8Array(indices / 3);
    let base = 0,
      offset = 0;
    for (const { geo, obj, color, id } of parts) {
      const a = geo.attributes;
      const count = geo.index?.count ?? a.position.count;
      normal.getNormalMatrix(obj.matrixWorld);
      tint.set(color);
      const flip = obj.matrixWorld.determinant() < 0;
      for (let j = 0; j < count; j++) {
        const k = flip ? j + 2 - 2 * (j % 3) : j;
        index[offset + j] = base + (geo.index ? geo.index.getX(k) : k);
      }
      ids.fill(id, offset / 3, (offset + count) / 3);
      offset += count;
      for (let i = 0; i < a.position.count; i++, base++) {
        pos.fromBufferAttribute(a.position, i).applyMatrix4(obj.matrixWorld);
        n.fromBufferAttribute(a.normal, i).applyNormalMatrix(normal);
        positions.setXYZ(base, pos.x, pos.y, pos.z);
        normals.setXYZ(base, n.x, n.y, n.z);
        // Each batten takes a different strip of grain. Match texture density
        // across metre-long runs instead of squeezing a full log into a slat.
        if (mat.userData.batten) {
          const along = zone === "roof" ? pos.z : pos.y;
          uv.setXY(
            base,
            along * 0.55 + obj.position.x * 0.31,
            pos.x * 0.78 + obj.position.x * 0.73,
          );
        } else uv.setXY(base, a.uv.getX(i), a.uv.getY(i));
        // The underside of each shelf catches a warm strip of indirect light.
        let ambient = 1,
          amber = 0;
        if (zone === "library" && pos.y > 0.44 && pos.y < 2.77) {
          const gap = (pos.y / 1.0577 - 0.4) / 0.44;
          const v = gap - Math.floor(gap);
          ambient = 0.48 + 0.43 * Math.min(1, v * 5);
          amber = Math.pow(v, 2) * 0.94;
        }
        colors.setXYZ(
          base,
          tint.r * (a.color?.getX(i) ?? 1) * (ambient + amber),
          tint.g * (a.color?.getY(i) ?? 1) * (ambient + amber * 0.55),
          tint.b * (a.color?.getZ(i) ?? 1) * (ambient + amber * 0.23),
        );
      }
      obj.removeFromParent();
    }
    g.setIndex(new T.BufferAttribute(index, 1));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    mat.vertexColors = true;
    const mesh = new T.Mesh(g, mat);
    mesh.userData.ids = ids;
    mesh.userData.zone = zone;
    mesh.matrixAutoUpdate = false;
    result.push(mesh);
  }
  return result;
}

// Bounds in metres and pixel rectangles in the 1024 x 1280 light atlas.
// The floor and the two tables have separate projections to preserve
// contact shadows at their different heights.
export function projectLight(T, g, surface) {
  const uv = new T.BufferAttribute(
    new Float32Array(g.attributes.position.count * 2),
    2,
  );
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    let rect, u, v;
    switch (surface) {
      case "floor":
        rect = [0, 0, 1024, 704];
        u = (x + 5) / 10;
        v = (z + 3.5) / 7;
        break;
      case "desk":
        rect = [0, 704, 512, 192];
        u = (x - 0.04) / 2.64;
        v = (z + 1.52) / 0.96;
        break;
      case "table":
        rect = [512, 704, 192, 192];
        u = (x + 2.55) / 1.1;
        v = (z - 0.05) / 1.1;
        break;
      case "wall":
        rect = [704, 704, 320, 192];
        u = (z + 3.5) / 7;
        v = y / 3.2;
        break;
      case "back":
        rect = [0, 896, 512, 320];
        u = (x + 0.5) / 5.5;
        v = y / 3.2;
        break;
      case "roof":
        rect = [512, 896, 512, 368];
        u = (x + 5) / 10;
        v = (z + 3.5) / 7;
        break;
    }
    const [left, top, w, h] = rect;
    uv.setXY(
      i,
      (left + T.MathUtils.clamp(u * w, 1, w - 1)) / 1024,
      (top + T.MathUtils.clamp(v * h, 1, h - 1)) / 1280,
    );
  }
  g.setAttribute("uv1", uv);
}

// On integrated GPUs use the precomputed diffuse field in place of five
// per-pixel lights. The reflection still follows the real view direction.
export function roomLighting(T, atlas, hdr) {
  const direction = { value: new T.Vector3() };
  const sky = { value: new T.Color() },
    sun = { value: new T.Color() },
    warm = { value: 1 };
  const cache = new Map();
  // ACES normally runs only on the default framebuffer. Apply it to
  // PBR surfaces before writing the compact sRGB effects buffer as well.
  // The alpha of opaque varnished surfaces doubles as a reflection mask.
  function full(source, surface) {
    const floor = source.userData.parquet;
    if (floor || surface === "desk" || surface === "table")
      source.defines.VARNISH = floor ? "0.32" : "0.55";
    if (source.userData.leaf) source.defines.LEAF = 1;
    source.onBeforeCompile = (shader) => {
      shader.uniforms.sunDirection = direction;
      shader.uniforms.sunTint = sun;
      shader.fragmentShader =
        `#ifndef TONE_MAPPING
          #include <tonemapping_pars_fragment>
        #endif
        uniform vec3 sunDirection, sunTint;
        ` +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `#ifdef LEAF
            vec3 worldNormal=inverseTransformDirection(normal,viewMatrix);
            float through=max(0.,-dot(worldNormal,sunDirection));
            outgoingLight+=diffuseColor.rgb*sunTint*vec3(1.2,1.36,.53)*through;
          #endif
          #include <opaque_fragment>
          #ifndef TONE_MAPPING
            gl_FragColor.rgb=ACESFilmicToneMapping(gl_FragColor.rgb);
            #ifdef VARNISH
              if(inverseTransformDirection(normal,viewMatrix).y>.9) gl_FragColor.a=VARNISH;
            #endif
          #endif`,
        );
    };
    return source;
  }
  function lightweight(source, mapped) {
    if (!source.isMeshStandardMaterial) return source;
    const key = source.uuid + mapped;
    if (cache.has(key)) return cache.get(key);
    const material = new T.ShaderMaterial({
      vertexColors: true,
      side: source.side,
      transparent: source.transparent,
      depthWrite: source.depthWrite,
      defines: {
        ...(source.map ? { TEXTURED: 1 } : {}),
        ...(mapped ? { BAKED: 1 } : {}),
        ...(source.userData.leaf ? { LEAF: 1 } : {}),
        ...(source.normalMap && mapped && !source.userData.batten
          ? { RELIEF: 1 }
          : {}),
        ...(source.metalness > 0.7 ? { BRASS: 1 } : {}),
      },
      uniforms: {
        sky,
        sun,
        warm,
        direction,
        radiance: { value: hdr },
        relief: { value: source.normalMap },
        field: { value: atlas },
        grain: { value: source.map },
        repeat: { value: source.map?.repeat ?? new T.Vector2(1, 1) },
        alpha: { value: source.opacity },
      },
      vertexShader: `
        varying vec3 tint, N, world;
        varying vec2 st;
        uniform vec2 repeat;
        #ifdef BAKED
          attribute vec2 uv1;
          varying vec2 lightUV;
        #endif
        void main(){
          #ifdef BAKED
            lightUV=uv1;
          #endif
          st=uv*repeat; tint=color; N=normal; world=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec3 tint, N, world;
        varying vec2 st;
        // Three.js skips tone mapping for offscreen targets. Match the canvas.
        #ifndef TONE_MAPPING
        #include <tonemapping_pars_fragment>
        #endif
        uniform vec3 sky,sun,direction;
        #ifdef BRASS
          ${skyGLSL}
        #endif
        #ifdef RELIEF
          uniform sampler2D relief;
          #define USE_NORMALMAP_TANGENTSPACE
          #include <normalmap_pars_fragment>
        #endif
        uniform float warm,alpha;
        uniform sampler2D grain;
        #ifdef BAKED
          uniform sampler2D field;
          varying vec2 lightUV;
        #endif
        void main(){
          vec4 base=vec4(tint,alpha);
          #ifdef TEXTURED
            base*=texture2D(grain,st);
          #endif
          vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
          #ifdef RELIEF
            vec3 local=texture2D(relief,st).xyz*2.-1.;
            local.xy*=.72;
            n=normalize(getTangentFrame(world,n,st)*local);
          #endif
          vec3 view=normalize(cameraPosition-world);
          vec3 r=reflect(-view,n);
          vec3 honey=vec3(1.,.56,.255)*warm;
          float lit=max(dot(n,direction),0.);
          vec3 light=sky*(.48+.21*n.y+.12*n.x-.09*n.z);
          #ifdef BAKED
            vec3 sampleLight=texture2D(field,lightUV).rgb;
            float ambient=sampleLight.r;
            light=(light*.92+sun*lit*sampleLight.b*1.23+honey*sampleLight.g*.96)*(.1+.9*ambient*ambient);
            // Soft light bounced from the recessed ceiling strips.
            float line=min(min(abs(world.x-3.98),abs(world.x-1.65)),min(abs(world.x+1.2),abs(world.x+3.95)));
            light+=honey*smoothstep(2.8,3.1,world.y)*(.34+.33/(1.+line*line*17.));
            light+=sky*.22*smoothstep(1.,4.8,world.x);
          #else
            vec3 d=world-vec3(2.15,1.14,-.97);
            vec3 e=world-vec3(-2.,1.87,.6);
            light+=sun*lit*.56+honey*(.12/(.09+dot(d,d))+.52/(.45+dot(e,e)));
          #endif
          #ifdef LEAF
            light+=sun*vec3(1.2,1.36,.53)*max(-dot(n,direction),0.);
          #endif
          vec3 rgb=base.rgb*light;
          #ifdef BRASS
            float skyBand=smoothstep(.50,.73,max(-r.z,r.x))*(1.-smoothstep(.18,.58,abs(r.y)));
            float rail=1.-smoothstep(.012,.14,abs(abs(r.x)-.38));
            vec3 env=vec3(.116,.097,.087)+skyBand*mix(vec3(1.6,.89,.46),vec3(.69,.98,1.32),smoothstep(-.31,.25,r.y));
            env+=skyBand*min(skyLight(r)*1.6,vec3(6.))*sky;
            env+=honey*rail*smoothstep(.26,.71,r.y)*2.2;
            env+=honey*1.3*pow(max(dot(r,vec3(-.52,.28,.806)),0.),42.);
            float panes=smoothstep(.12,.39,abs(fract(r.x*2.4+r.z*1.4)-.5));
            env*=1.-skyBand*.47*panes;
            rgb=base.rgb*(env+.27*light);
          #else
            float rim=1.-max(dot(n,view),0.);
            rgb+=sky*(.009+.062*rim*rim)*smoothstep(.4,.96,max(-r.z,r.x));
            float spec=max(dot(r,direction),0.);
            rgb+=sun*.095*pow(spec,18.);
            #ifdef BAKED
              rgb+=honey*.055*pow(max(r.y,0.),5.)*sampleLight.g;
            #endif
          #endif
          gl_FragColor=vec4(rgb,base.a);
          #ifdef TONE_MAPPING
          #include <tonemapping_fragment>
          #else
          gl_FragColor.rgb=ACESFilmicToneMapping(gl_FragColor.rgb);
          #endif
          // Split tone in the existing pass. Keep screens and text neutral.
          float l=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));
          gl_FragColor.rgb*=mix(vec3(.97,1.,1.08),vec3(1.07,1.01,.955),smoothstep(.02,.62,l));
          #include <colorspace_fragment>
        }`,
    });
    cache.set(key, material);
    return material;
  }
  return {
    full,
    lightweight,
    theme(preset) {
      direction.value.fromArray(preset.sunPosition).normalize();
      sky.value.set(0xdfebff).multiplyScalar(preset.ambientIntensity * 1.9);
      sun.value.set(preset.sunColor).multiplyScalar(preset.sunIntensity * 0.59);
      warm.value = preset.id === "siang" ? 0.68 : 1;
    },
  };
}
