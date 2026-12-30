import {
  CatmullRomCurve3, Color, DynamicDrawUsage, InstancedMesh, MathUtils, Matrix4, Mesh,
  MeshStandardMaterial, SphereGeometry, TubeGeometry, Vector3, type Scene,
} from 'three';
import type { Study } from './types.ts';

type Update = (phase: number, time: number) => void;
type Path = NonNullable<Study['paths']>[number];
type Nodule = NonNullable<Study['nodules']>[number];

function pathOverlay(scene: Scene, path: Path): Update {
  const points = path.points.map(p => new Vector3(...p))
    .filter((p,i,all) => !i || p.distanceToSquared(all[i-1]) > 1e-14);
  if (points.length < 2 || !(path.radius > 0)) return () => {};
  const curve = new CatmullRomCurve3(points, false, 'centripetal');
  const length = curve.getLength();
  const tube = new TubeGeometry(curve, MathUtils.clamp(points.length * 8, 24, 256), path.radius, 10);
  const line = new MeshStandardMaterial({
    color: path.color, roughness: .44, transparent: true, depthWrite: false,
  });
  const vessel = new Mesh(tube,line);
  scene.add(vessel);

  const flow = path.flow ? flowMarkers(scene, path, curve, length) : undefined;
  return (phase, time) => {
    const amount = path.active === 'case' ? phase : path.active === 'normal' ? 1 - phase : 1;
    vessel.visible = amount > .001;
    line.opacity = amount * (flow ? .68 : .90);
    flow?.(amount, time);
  };
}

function flowMarkers(scene: Scene, path: Path, curve: CatmullRomCurve3, length: number): Update {
  // Beads are directional cues, not individual cells. Sample at equal arc
  // lengths so a sparsely sampled segment doesn't accelerate the flow.
  const count = MathUtils.clamp(Math.floor(length / (14 * path.radius)), 1, 12);
  const marker = new SphereGeometry(1,12,8);
  const hue = new Color(path.color);
  const bright = hue.getHSL({h:0,s:0,l:0}).l > .55;
  const material = new MeshStandardMaterial({
    color: hue.lerp(new Color(bright ? 0x382531 : 0xffefd4), .85),
    roughness: .39, transparent: true, depthWrite: false,
  });
  const dots = new InstancedMesh(marker, material, count);
  dots.instanceMatrix.setUsage(DynamicDrawUsage);
  dots.frustumCulled = false;
  dots.renderOrder = 1;
  // The scene owner disposes mesh geometries and materials. Instancing
  // adds one GPU buffer that must be released at the same time.
  marker.addEventListener('dispose', () => dots.dispose());
  scene.add(dots);

  const matrix = new Matrix4(), p = new Vector3();
  const period = MathUtils.clamp(length / .032, 1.6, 5.4);
  return (amount, time) => {
    dots.visible = amount > .001;
    if (!dots.visible) return;
    material.opacity = amount;
    for (let i=0; i<count; i++) {
      const u = (time / period + (i + .5) / count) % 1;
      curve.getPointAt(u, p);
      const size = 1.23 * path.radius * MathUtils.smoothstep(Math.min(u,1-u), 0, .32 / count);
      matrix.makeScale(size,size,size).setPosition(p);
      dots.setMatrixAt(i,matrix);
    }
    dots.instanceMatrix.needsUpdate = true;
  };
}

function noduleOverlay(scene: Scene, spec: Nodule, seed: number): Update {
  const geometry = new SphereGeometry(1,32,20);
  const {position, normal} = geometry.attributes;
  // Bounded relief, evaluated once on the unit sphere to keep the given
  // radii as outer limits. The analytical normal is continuous at the seam.
  const v = new Vector3(), slope = new Vector3();
  const waves = [
    [new Vector3(4.7,3.4,-1.6),.015],
    [new Vector3(-3.6,7.1,5.8),.009],
    [new Vector3(8.6,-10.3,14.4),.003],
  ] as const;
  for (let i=0; i<position.count; i++) {
    v.fromBufferAttribute(position, i);
    slope.set(0,0,0);
    let r = .973;
    for (const [direction, amplitude] of waves) {
      const a = v.dot(direction) + seed * 1.315;
      r += amplitude * Math.sin(a);
      slope.addScaledVector(direction, amplitude * Math.cos(a));
    }
    slope.addScaledVector(v, -slope.dot(v) - r).negate().normalize();
    normal.setXYZ(i,slope.x,slope.y,slope.z);
    position.setXYZ(i,r*v.x,r*v.y,r*v.z);
  }
  // The thyroid is a locator in this atlas. Taper the superior poles
  // and curve the bridge anteriorly around the tracheal rings.
  if(spec.shape) {
    const side=spec.shape==='leftLobe'?1:-1;
    for(let i=0;i<position.count;i++) {
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      if(spec.shape==='isthmus') {
        position.setXYZ(i,x,y*(.7+.7*x*x)-.22*(1-x*x),z-.95*x*x);
      } else {
        position.setXYZ(i,x*(1-.24*y)+side*(.28*y+.12*y*y),
          y,z*(1-.17*y)-.22*y+.19*(1-y*y)-.4*side*x);
      }
    }
    geometry.computeVertexNormals();
  }
  geometry.scale(...spec.radius);
  const material = new MeshStandardMaterial({color:spec.color, roughness:.49});
  const mass = new Mesh(geometry,material);
  mass.position.set(...spec.center);
  scene.add(mass);
  return phase => {
    mass.visible = phase > .001;
    mass.scale.setScalar(phase);
  };
}

export function buildOverlays(scene: Scene, study: Study): Update {
  const updates = [
    ...(study.paths ?? []).map(path => pathOverlay(scene,path)),
    ...(study.nodules ?? []).map((n,i) => noduleOverlay(scene,n,i)),
  ];
  const update = (phase: number, time: number) => {
    const amount = MathUtils.clamp(phase,0,1);
    for (const draw of updates) draw(amount,time);
  };
  update(0,0);
  return update;
}
