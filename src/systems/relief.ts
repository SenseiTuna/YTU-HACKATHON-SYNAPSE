import * as T from 'three';

// Orthographic contact shading. Measure local depth differences in screen pixels
// so fine grooves remain readable when switching between a body and one valve.
export function relief() {
  const target = new T.WebGLRenderTarget(1,1, {
    depthTexture: new T.DepthTexture(1,1,T.UnsignedIntType),
    samples: 4, minFilter: T.NearestFilter, magFilter: T.NearestFilter,
  });
  const camera = new T.OrthographicCamera(-1,1,1,-1,0,1);
  const overlay = new T.Scene();
  const geometry = new T.PlaneGeometry(2,2);
  const shader = new T.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: {
      image: {value:target.texture}, z: {value:target.depthTexture},
      size: {value:new T.Vector2()}, depthScale: {value:1},
    },
    vertexShader: `
      varying vec2 coord;
      void main() { coord = uv; gl_Position = vec4(position.xy,0.,1.); }`,
    fragmentShader: `
      varying vec2 coord;
      uniform sampler2D image, z;
      uniform vec2 size;
      uniform float depthScale;
      float occlusion(vec2 offset, float center, float radius) {
        float gap = (center-texture2D(z,coord+offset/size).r)*depthScale;
        return smoothstep(.12,1.1,gap/radius)*(1.-smoothstep(2.,9.,gap/radius));
      }
      void main() {
        vec4 base = texture2D(image,coord);
        if (base.a < .001) discard;
        float center = texture2D(z,coord).r;
        float shade = 0.;
        vec2 v = vec2(.97,.24);
        for(int i=0; i<12; i++){
          float radius = (2.+float(i*i)*.15)*clamp(size.y/840.,.7,1.6);
          vec2 offset = v*radius;
          float a = occlusion(offset,center,radius);
          float b = occlusion(-offset,center,radius);
          shade += max(0.,a+b-.24);
          v = mat2(-.737,.676,-.676,-.737)*v;
        }
        gl_FragColor = vec4(base.rgb*exp(-shade*.10),base.a);
        #include <colorspace_fragment>
      }`,
  });
  overlay.add(new T.Mesh(geometry,shader));
  return {
    render(renderer: T.WebGLRenderer, scene: T.Scene, view: T.OrthographicCamera) {
      const size = renderer.getDrawingBufferSize(shader.uniforms.size.value);
      target.setSize(size.x,size.y);
      shader.uniforms.depthScale.value = (view.far - view.near)*view.zoom*size.y;
      renderer.setRenderTarget(target);
      renderer.render(scene,view);
      renderer.setRenderTarget(null);
      renderer.render(overlay,camera);
    },
    dispose() { target.dispose(); geometry.dispose(); shader.dispose(); },
  };
}
