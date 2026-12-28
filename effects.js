// High quality only. Reuse the scene depth for both reflections and camera
// motion. No second scene render, history texture or full-size normal buffer.
export function createEffects(T, renderer, constrained) {
  const frame = new T.WebGLRenderTarget(1, 1, {
    colorSpace: T.SRGBColorSpace,
    depthTexture: new T.DepthTexture(1, 1),
  });
  const bright = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const blur = bright.clone();
  const geometry = new T.BufferGeometry();
  geometry.setAttribute(
    "position",
    new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3),
  );
  const screen = new T.OrthographicCamera();
  const pixel = new T.Vector2();
  const view = new T.Matrix4();
  const previous = new T.Matrix4();
  const inverse = new T.Matrix4();
  let history = false;

  function pass(inputs, fragmentShader) {
    const uniforms = {};
    for (const [key, value] of Object.entries(inputs))
      uniforms[key] = { value };
    return new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      uniforms,
      vertexShader: `
        varying vec2 st;
        void main(){
          st=position.xy*.5+.5;
          gl_Position=vec4(position,1.);
        }`,
      fragmentShader:
        `
        varying vec2 st;
        uniform vec2 pixel;
        uniform sampler2D image;
        ` + fragmentShader,
    });
  }
  // Soft knee suppresses dark detail before the small separable blur.
  const threshold = pass(
    { image: frame.texture, pixel },
    `
    vec3 highlight(vec2 p){
      vec3 c=texture2D(image,p).rgb;
      // Favor warm emitters over white interface elements on the monitor.
      return c*smoothstep(.41,.84,dot(c,vec3(.26,.64,.10)))*
        (.16+.84*smoothstep(.02,.24,c.r-c.b));
    }
    void main(){
      vec2 d=pixel*1.1;
      vec3 c=highlight(st+d)+highlight(st-d)+
             highlight(st+vec2(d.x,-d.y))+highlight(st+vec2(-d.x,d.y));
      gl_FragColor=vec4(.25*c,1.);
    }`,
  );
  const kernel = `
    vec3 soften(sampler2D source, vec2 offset){
      vec2 nearTap=offset*1.385, farTap=offset*3.23;
      return texture2D(source,st).rgb*.227+
        (texture2D(source,st-nearTap).rgb+texture2D(source,st+nearTap).rgb)*.3162+
        (texture2D(source,st-farTap).rgb+texture2D(source,st+farTap).rgb)*.0703;
    }`;
  const horizontal = pass(
    { image: bright.texture, pixel },
    kernel +
      `
    void main(){ gl_FragColor=vec4(soften(image,vec2(pixel.x*4.,0.)),1.); }`,
  );
  const composite = pass(
    {
      image: frame.texture,
      depth: frame.depthTexture,
      halo: blur.texture,
      pixel,
      view,
      inverseView: inverse,
      previous,
      eyePosition: new T.Vector3(),
      shutter: 0,
      clip: new T.Vector2(),
    },
    kernel +
      `
    uniform mat4 view, inverseView, previous;
    uniform float shutter;
    uniform vec3 eyePosition;
    uniform vec2 clip;
    uniform sampler2D depth, halo;
    float distanceAt(float z){
      return clip.x / (1.-z*(1.-clip.x/clip.y));
    }
    // The only polished receivers are horizontal. Step along the projected
    // reflection ray, refine the depth crossing, then fade screen edges.
    vec3 reflectRoom(vec3 color, vec3 world, float z, float mask){
      vec3 eye=normalize(world-eyePosition);
      if(eye.y>=-.025) return color;
      vec3 ray=reflect(eye,vec3(0.,1.,0.));
      vec4 end=view*vec4(world+ray*5.,1.);
      if(end.w<=.01) return color;
      vec3 start=vec3(st,z), delta=end.xyz/end.w*.5+.5-start;
      if(dot(delta.xy,delta.xy)<.00001) return color;
      float lo=0.;
      const int steps=${constrained ? 8 : 14};
      for(int i=1;i<=steps;i++){
        float t=float(i)/float(steps);
        t=t*(.25+.75*t);
        vec3 p=start+delta*t;
        if(any(greaterThan(abs(p.xy-.5),vec2(.5)))) break;
        if(p.z>texture2D(depth,p.xy).r){
          for(int j=0;j<3;j++){
            float m=(lo+t)*.5;
            vec3 q=start+delta*m;
            if(q.z>texture2D(depth,q.xy).r) t=m;
            else lo=m;
          }
          p=start+delta*t;
          float gap=distanceAt(p.z)-distanceAt(texture2D(depth,p.xy).r);
          float edge=.5-max(abs(p.x-.5),abs(p.y-.5));
          float weight=smoothstep(0.,.06,edge)*(1.-smoothstep(.04,.28,gap));
          float fresnel=pow(max(0.,1.+eye.y),3.);
          weight*=mix(.16,.09,mask)+.24*fresnel;
          vec2 d=pixel*(1.2+4.*t);
          vec3 reflected=(texture2D(image,p.xy).rgb+
            texture2D(image,p.xy+d).rgb+texture2D(image,p.xy-d).rgb)/3.;
          return mix(color,reflected*vec3(.94,.82,.69),weight);
        }
        lo=t;
      }
      return color;
    }
    void main(){
      vec4 base=texture2D(image,st);
      // Soften high-contrast stair steps without a multisampled depth target.
      vec3 color=base.rgb;
      float luma=dot(color,vec3(.2126,.7152,.0722));
      vec2 slope=vec2(dFdx(luma),dFdy(luma));
      float edge=smoothstep(.045,.34,length(slope));
      if(edge>0.){
        vec2 offset=.48*pixel*normalize(slope);
        vec3 adjacent=texture2D(image,st+offset).rgb+texture2D(image,st-offset).rgb;
        color=mix(color,.5*adjacent,.58*edge);
      }
      if(base.a<.8 || shutter>0.){
        float z=texture2D(depth,st).r;
        vec4 point=inverseView*vec4(vec3(st,z)*2.-1.,1.);
        vec3 world=point.xyz/point.w;
        if(base.a<.8) color=reflectRoom(color,world,z,base.a);
        if(shutter>0.){
          vec4 old=previous*vec4(world,1.);
          if(old.w>0.){
            vec2 velocity=(old.xy/old.w*.5+.5-st)/pixel;
            velocity*=min(shutter,4./max(length(velocity),.001));
            vec2 d=velocity*pixel;
            color=mix(color,(texture2D(image,st+d*.33).rgb+
              texture2D(image,st+d*.67).rgb+texture2D(image,st+d).rgb)/3.,
              .56*smoothstep(.2,1.5,length(velocity)));
          }
        }
      }
      vec3 bloom=soften(halo,vec2(0.,pixel.y*4.));
      color+=bloom*vec3(.34,.26,.21)*(1.-color);
      float l=dot(color,vec3(.2126,.7152,.0722));
      color*=mix(vec3(.97,1.,1.09),vec3(1.07,1.01,.95),smoothstep(.02,.62,l));
      color=mix(vec3(l),color,1.04);
      gl_FragColor=vec4(max(color,0.),1.);
      #include <colorspace_fragment>
    }`,
  );
  const triangle = new T.Mesh(geometry, threshold);
  triangle.frustumCulled = false;
  function draw(material, target) {
    triangle.material = material;
    renderer.setRenderTarget(target);
    renderer.render(triangle, screen);
  }
  return {
    prepare(scene, camera) {
      renderer.setRenderTarget(frame);
      renderer.compile(scene, camera);
      renderer.setRenderTarget(null);
    },
    render(scene, camera, shutter) {
      const { width, height } = renderer.domElement;
      if (width !== frame.width || height !== frame.height) {
        frame.setSize(width, height);
        bright.setSize(Math.ceil(width / 4), Math.ceil(height / 4));
        blur.setSize(bright.width, bright.height);
        pixel.set(1 / width, 1 / height);
        history = false;
      }
      renderer.setRenderTarget(frame);
      renderer.render(scene, camera);
      view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      inverse.copy(view).invert();
      composite.uniforms.clip.value.set(camera.near, camera.far);
      composite.uniforms.shutter.value = history ? shutter : 0;
      composite.uniforms.eyePosition.value.copy(camera.position);
      draw(threshold, bright);
      draw(horizontal, blur);
      draw(composite, null);
      previous.copy(view);
      history = true;
    },
    dispose() {
      for (const item of [
        threshold,
        horizontal,
        composite,
        geometry,
        frame,
        bright,
        blur,
      ])
        item.dispose();
    },
  };
}
