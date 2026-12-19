import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three';

// Material-space texture follows the moving mesh. It never changes the orifice
// or the attachment points. The two layers use different fibre orientations.
export function tissueMap(leaflet:boolean) {
  const size=256;
  const data=new Uint8Array(size*size*4);
  let seed=4123;
  function grain(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296-.5;
  }
  for (let y=0;y<size;y++) for(let x=0;x<size;x++){
    const u=x/size*2*Math.PI, v=y/size*2*Math.PI;
    const warp = .13*Math.sin(3*u+2*v) + .05*Math.sin(4*v-7*u);
    const fibre = leaflet ? v+.27*Math.sin(u)+warp : u+.48*Math.sin(v)+warp;
    const bundle=Math.sin(fibre*27 + 2*Math.sin(18*v+u));
    const stria = Math.sin(fibre*83+Math.sin(37*u-8*v)+bundle*1.6);
    const tone = 207+10*bundle+12*stria+44*grain()+10*Math.sin(3*u+7*v);
    const at=(y*size+x)*4;
    data[at]=Math.min(255,tone+14);
    data[at+1]=Math.min(255,tone);
    data[at+2]=Math.min(255,tone-4);
    data[at+3]=255;
  }
  const texture=new DataTexture(data,size,size);
  texture.wrapS=texture.wrapT=RepeatWrapping;
  texture.minFilter=LinearMipmapLinearFilter;
  texture.magFilter=LinearFilter;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
  return texture;
}
