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
    gland:tone(0xdf935d),lobule:tone(0xf1b176),duct:tone(0xffdd9d),gut:tone(0xa96265),
    wall:tone(0x963954),decidua:tone(0xd67379),sinus:tone(0x3c112a),liver:tone(0xb85452),
    plate:tone(0x986074),stem:tone(0x357f7b),rim:tone(0x74d8bb),nucleus:tone(0x683956),
    basal:tone(0xf6c4a5),core:tone(0x835168),matrix:tone(0xb27777),micro:tone(0x944a60),
    branch:tone(0xc48a7f),trophoblast:tone(0xe2a291),
    art:tone(0x715893),vein:tone(0x278db2),venule:tone(0x325984),arteriole:tone(0xe96c63),
    brain:tone(0x667ea4),bone:tone(0xbcd9da),tissue:tone(0x173149),cortex:tone(0x94acbf),
    cell:tone(0xe75d5a),red:tone(0xde4c42),sugar:tone(0xffae24,false,.61),insulin:tone(0x89ffed,false,.79),
    glass:tone(0x7fd5ee,true),villus:tone(0xdca49a,true),vessel:tone(0x689cba,true),
    pool:tone(0xdc7378,true),cord:tone(0xbca3eb,true),
    adjust({glass,mono}) {
      for(const apply of tones)apply(mono);
      for(const layer of [m.villus,m.glass,m.cord,m.pool,m.vessel])layer.opacity=.08+.87*glass;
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

// Geometry and moving cells use the very same centreline, sampled by arc length.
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
  geo.computeVertexNormals();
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
