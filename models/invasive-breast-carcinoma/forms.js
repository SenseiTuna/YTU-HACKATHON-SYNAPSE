import * as T from 'three';

export const v=p=>new T.Vector3(...p);
export const curve=points=>new T.CatmullRomCurve3(points.map(v));
export const mix=T.MathUtils.lerp;
export const tau=2*Math.PI;

export function palette() {
  const tones=[];
  function tone(color,alpha=false,light=0) {
    const mat=new T.MeshPhongMaterial({color,shininess:29,specular:0x434a50,transparent:alpha,
      depthWrite:!alpha,side:alpha?T.DoubleSide:T.FrontSide,forceSinglePass:true});
    const tint=mat.color.clone();
    const grey=new T.Color().setScalar(.24*tint.r+.65*tint.g+.11*tint.b);
    if(alpha) {
      mat.onBeforeCompile=s=>{
        s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
          float edge=pow(1.0-abs(dot(normal,normalize(vViewPosition))),2.0);
          outgoingLight+=diffuse*edge*.93;
          diffuseColor.a*=.204+edge*.796;
          #include <opaque_fragment>
        `);
      };
    } else if(!light) {
      mat.onBeforeCompile=s=>{
        s.vertexShader='varying vec3 specimenPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\n specimenPoint=position;');
        s.fragmentShader='varying vec3 specimenPoint;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 p=specimenPoint*43.0;
          float folds=dot(sin(p+cos(p.zxy*1.04)),cos(p.yzx+sin(p*1.4)));
          float grain=fract(sin(dot(floor(p*6.0),vec3(12.9898,78.233,47.346)))*43758.5453);
          float edge=pow(1.0-abs(dot(normal,normalize(vViewPosition))),2.2);
          outgoingLight*=.824+.062*folds+.121*grain;
          outgoingLight+=edge*(diffuse*.72+.045);
          #include <opaque_fragment>
        `);
      };
    }
    tones.push(mono=>{
      mat.color.copy(mono?grey:tint);
      mat.specular.setHex(mono?0x494949:0x434a50);
      mat.emissive.copy(mat.color).multiplyScalar(light);
    });
    return mat;
  }
  const m={
    gland:tone(0x479f91),bud:tone(0x66cfb0),acini:tone(0x429e97),duct:tone(0x7ee3d4),
    fat:tone(0xb67e4e),pale:tone(0xe1af68),skin:tone(0xb6645c),base:tone(0x5d373b),muscle:tone(0x9f4b5e),
    glass:tone(0x86d4d0,true),cover:tone(0x6dceea,true),sheath:tone(0x86bfb4,true),
    bed:tone(0x192736),fibre:tone(0x5c6d87),darkFibre:tone(0x384862),fibro:tone(0x9793ad),
    membrane:tone(0x98ffde,false,.38),lamina:tone(0x378b89),myo:tone(0x7761b0),myoNucleus:tone(0x2e214f),
    lumen:tone(0x0a1924),lining:tone(0x65bab9),cytoplasm:tone(0x72c8be),nucleus:tone(0x224068),
    atypia:tone(0xef976d),pallor:tone(0xffbe85),chromatin:tone(0x702d52),nucleolus:tone(0xe3b6d1),
    lymph:tone(0x70c393),endothelial:tone(0x2d7958),empty:tone(0x071919),
    adjust({glass,mono}){
      for(const apply of tones)apply(mono);
      m.glass.opacity=.11+.835*glass;
      m.sheath.opacity=.063+.79*glass;
      m.cover.opacity=.018+.63*glass;
    },
  };
  return m;
}

export function mesh(parent,geo,mat,key) {
  const obj=new T.Mesh(geo,mat);
  obj.userData.structure=key;
  parent.add(obj);
  return obj;
}

const ball=new T.SphereGeometry(1,24,16);
export function oval(group,mat,key,center,axes,angle=0) {
  const obj=mesh(group,ball,mat,key);
  obj.position.fromArray(center);obj.scale.fromArray(axes);obj.rotation.z=angle;
  return obj;
}

export function batch(group,material,key,entries) {
  const obj=new T.InstancedMesh(new T.SphereGeometry(1,10,7),material,entries.length);
  const t=new T.Object3D();
  entries.forEach(([p,s,r=0],i)=>{
    t.position.fromArray(p);t.scale.fromArray(s);t.rotation.z=r;t.updateMatrix();
    obj.setMatrixAt(i,t.matrix);
  });
  obj.userData.structure=key;
  group.add(obj);
  return obj;
}

// Taper the sweep along the centreline, preserving the orientation of each ring.
export function tube(group,mat,key,nodes,radius,steps=36,sides=12) {
  const path=Array.isArray(nodes)?curve(nodes):nodes;
  const geo=new T.TubeGeometry(path,steps,1,sides,false);
  const pos=geo.attributes.position,p=new T.Vector3();
  for(let i=0;i<=steps;i++) {
    const u=i/steps, c=path.getPointAt(u), r=typeof radius==='function'?radius(u):radius;
    for(let j=0;j<=sides;j++) {
      const k=i*(sides+1)+j;
      p.fromBufferAttribute(pos,k).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(k,p.x,p.y,p.z);
    }
  }
  mesh(group,geo,mat,key);
  return path;
}

export function section(group,mat,key,outline,z,depth,bevel=.018) {
  const contour=new T.CatmullRomCurve3(outline.map(([x,y])=>v([x,y,0])),true);
  const shape=new T.Shape(contour.getPoints(outline.length*5).map(p=>new T.Vector2(p.x,p.y)));
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3});
  const obj=mesh(group,geo,mat,key);
  obj.position.z=z-depth;
  return obj;
}
