import * as T from 'three';

export const vector=([x,y,z])=>new T.Vector3(x,y,z);
export const curve=points=>new T.CatmullRomCurve3(points.map(vector));
export const mix=T.MathUtils.lerp;
const {sin,cos,PI}=Math;

export function mesh(parent,geo,material,key) {
  const obj=new T.Mesh(geo,material);
  obj.userData.structure=key;
  parent.add(obj);
  return obj;
}

export function junctionCap(parent,material,key,at,radius) {
  const cap=mesh(parent,new T.SphereGeometry(radius,18,12),material,key);
  cap.position.fromArray(at);
}

// A rectangular parameter domain also allows partial sleeves with cut margins.
// The optional second surface has identical topology for reversible distension.
export function patch(rows,cols,surface,full,reverse=false) {
  const geo=new T.BufferGeometry();
  const indices=[];
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
    const a=j*(cols+1)+i, b=a+cols+1;
    if(reverse) indices.push(a,b,a+1,a+1,b,b+1);
    else indices.push(a,a+1,b,a+1,b+1,b);
  }
  geo.setIndex(indices);
  function sample(fn) {
    const data=[];
    for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
      const p=fn(i/cols,j/rows,j);
      data.push(p.x,p.y,p.z);
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(data,3));
    geo.computeVertexNormals();
    // Smooth the duplicated seam only on closed rings.
    const normal=geo.attributes.normal, pos=geo.attributes.position;
    const v=new T.Vector3(), w=new T.Vector3();
    for(let j=0;j<=rows;j++) {
      const a=j*(cols+1), b=a+cols;
      if(v.fromBufferAttribute(pos,a).distanceTo(w.fromBufferAttribute(pos,b))>.00001) continue;
      v.fromBufferAttribute(normal,a).add(w.fromBufferAttribute(normal,b)).normalize();
      normal.setXYZ(a,v.x,v.y,v.z);
      normal.setXYZ(b,v.x,v.y,v.z);
    }
  }
  if(full) {
    sample(full);
    for(const key of ['position','normal']) {
      geo.morphAttributes[key]=[geo.attributes[key]];
      geo.deleteAttribute(key);
    }
  }
  sample(surface);
  return geo;
}

export function tube(parent,material,key,points,radius,steps=40,sides=10,full) {
  // Parameterize by the same knots in both states so each tributary stays
  // attached to its parent even where the upright vessel is considerably longer.
  function path(nodes,r) {
    const spline=curve(nodes);
    const axis=[],radial=[],lateral=[];
    const size=typeof r==='number'?()=>r:r;
    for(let i=0;i<=steps;i++) {
      const u=i/steps, tangent=spline.getTangent(u);
      axis.push(spline.getPoint(u));
      const ref=i?radial[i-1].clone():new T.Vector3(0,0,1);
      if(Math.abs(tangent.dot(ref))>.998) ref.set(1,0,0);
      const a=ref.addScaledVector(tangent,-ref.dot(tangent)).normalize();
      radial.push(a);
      lateral.push(tangent.clone().cross(a));
    }
    return {
      spline,size,
      surface(u,v,j) {
        const theta=2*PI*u, rad=size(v);
        return axis[j].clone().addScaledVector(radial[j],rad*cos(theta))
          .addScaledVector(lateral[j],rad*sin(theta));
      },
    };
  }
  const start=path(points,radius), end=full?path(full.points,full.radius):start;
  const geo=patch(steps,sides,start.surface,full&&end.surface);
  const object=mesh(parent,geo,material,key);
  return {
    object,
    at:(u,f=0)=>start.spline.getPoint(u).lerp(end.spline.getPoint(u),f),
    size:(u,f=0)=>mix(start.size(u),end.size(u),f),
  };
}

export function palette() {
  const tones=[];
  function tissue(color,shine=36,highlight=0x738f98) {
    const mat=new T.MeshPhongMaterial({color,shininess:shine,specular:highlight});
    const tint=mat.color.clone(), light=mat.specular.multiplyScalar(.43).clone();
    // Three-dimensional grain is locked to the tissue, including during rotation.
    mat.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 tissuePoint;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\n tissuePoint=position;');
      shader.fragmentShader='varying vec3 tissuePoint;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',`
          vec3 p = tissuePoint*48.0;
          float fine = dot(sin(p+cos(p.zxy*1.37)), cos(p.yzx+sin(p*2.44)));
          float sheen = pow(1.0-abs(dot(normal,normalize(vViewPosition))),2.3);
          outgoingLight *= 0.94+0.052*fine;
          outgoingLight += sheen*(diffuse*0.59+0.08);
          #include <opaque_fragment>
        `);
    };
    const grey=c=>new T.Color().setScalar(.24*c.r+.65*c.g+.11*c.b);
    tones.push(mono=>{
      mat.color.copy(mono?grey(tint):tint);
      mat.specular.copy(mono?grey(light):light);
    });
    return mat;
  }
  function film(color) {
    const mat=tissue(color,74,0x9dcede);
    Object.assign(mat,{transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
    mat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        float edge = pow(1.0-abs(dot(normal,normalize(vViewPosition))),2.0);
        diffuseColor.a *= 0.27 + 0.73*edge;
        outgoingLight += diffuse*edge*0.85;
        #include <opaque_fragment>
      `);
    };
    return mat;
  }
  const vein=tissue(0x5876db,54,0x8a9ed2);
  const deep=tissue(0x6355bf,48,0x958ed0);
  const artery=tissue(0xf27856,52,0xfaaf8a);
  return {
    vein,deep,artery,
    renal:tissue(0x427fc3,42),aorta:tissue(0xb95747,42),
    organ:tissue(0x58b6a5,45),kidney:tissue(0x4f938f,37),
    membrane:film(0x73ded8),sleeve:film(0x5cc4c2),window:film(0x61d5c9),
    stroma:tissue(0x96ceb8,38),duct:tissue(0xd3bb88,48),
    fascia:tissue(0x70c5ba,44),fine:tissue(0x33697b,33),twig:tissue(0xbb665d,35),
    mono(value) { for(const apply of tones)apply(value); },
  };
}
