// VMS3/4 use geometry only as a predictor. The signed normal coordinates and
// the shade are recovered modulo 256 from four separate planes of residuals.
// Keep this arithmetic identical in the packer, JS and WebAssembly viewers.
const scalar=new Float32Array(1), bits=new Uint32Array(scalar.buffer);

// Fixed iterations and IEEE arithmetic avoid implementation-dependent math
// functions in the bitstream. The precision only affects residual size.
function inverseLength(squared:number){
  if(squared<1e-30)return 0;
  scalar[0]=squared;
  bits[0]=0x5f375a86-(bits[0]>>>1);
  let x=scalar[0];
  const half=0.5*squared;
  x*=1.5-half*x*x;
  return x*(1.5-half*x*x);
}

function next(data:DataView,index:number,width:number,prev:number){
  return width===2?(prev+data.getUint16(index,true))&65535:(prev+data.getUint32(index,true))>>>0;
}

// Accumulate the face normal and outgoing unit edge at each vertex. The
// latter predicts the curvature term once the exact normal is available.
function add(sums:Float64Array,i:number,x:number,y:number,z:number,nx:number,ny:number,nz:number){
  const j=i*7;
  sums[j]+=nx;
  sums[j+1]+=ny;
  sums[j+2]+=nz;
  const norm=inverseLength(x*x+y*y+z*z);
  if(norm){
    sums[j+3]+=x*norm;
    sums[j+4]+=y*norm;
    sums[j+5]+=z*norm;
    sums[j+6]++;
  }
}

export function predictShading(
  data:DataView, start:number, n:number, m:number,
  scales:DataView, at:number, unit:boolean, residuals:Uint8Array, encode:boolean,
  sums:Float64Array,
){
  // Normalized bounding-box extents are stored as three unsigned 16-bit values.
  const sx=scales.getUint16(at,true)/65535;
  const sy=scales.getUint16(at+2,true)/65535;
  const sz=scales.getUint16(at+4,true)/65535;
  const width=n>65535?4:2;
  let prev=0, index=start+10*n;
  sums.fill(0,0,7*n);
  for(let t=0;t<m;t+=3){
    const a=next(data,index,width,prev);
    const b=next(data,index+width,width,a);
    const c=next(data,index+2*width,width,b);
    index+=3*width;
    prev=c;
    if(a>=n||b>=n||c>=n)throw Error('Invalid prediction index');
    const pa=start+6*a, pb=start+6*b, pc=start+6*c;
    const ax=data.getUint16(pa,true), ay=data.getUint16(pa+2,true), az=data.getUint16(pa+4,true);
    const x=(data.getUint16(pb,true)-ax)*sx;
    const y=(data.getUint16(pb+2,true)-ay)*sy;
    const z=(data.getUint16(pb+4,true)-az)*sz;
    const u=(data.getUint16(pc,true)-ax)*sx;
    const v=(data.getUint16(pc+2,true)-ay)*sy;
    const w=(data.getUint16(pc+4,true)-az)*sz;
    let nx=y*w-z*v, ny=z*u-x*w, nz=x*v-y*u;
    if(unit){
      const k=inverseLength(nx*nx+ny*ny+nz*nz);
      nx*=k;
      ny*=k;
      nz*=k;
    }
    add(sums,a,x,y,z,nx,ny,nz);
    add(sums,b,u-x,v-y,w-z,nx,ny,nz);
    add(sums,c,-u,-v,-w,nx,ny,nz);
  }
  applyShading(sums,data,start,n,residuals,encode);
}

function transfer(data:DataView,encode:boolean,residuals:Uint8Array,source:number,plane:number,value:number){
  // Values are in [-127,255]. Bias before rounding to avoid negative zero.
  const predicted=((value+256.5)|0)-256;
  if(encode)residuals[plane]=data.getUint8(source)-predicted;
  else data.setUint8(source,residuals[plane]+predicted);
}

function applyShading(sums:Float64Array,data:DataView,start:number,n:number,residuals:Uint8Array,encode:boolean){
  for(let i=0,j=0,p=start+6*n;i<n;i++,j+=7,p+=4){
    const x=sums[j],y=sums[j+1],z=sums[j+2];
    const k=127*inverseLength(x*x+y*y+z*z);
    transfer(data,encode,residuals,p,i,x*k);
    transfer(data,encode,residuals,p+1,n+i,y*k);
    transfer(data,encode,residuals,p+2,n*2+i,z*k);
    const dot=sums[j+3]*data.getInt8(p)+sums[j+4]*data.getInt8(p+1)+sums[j+5]*data.getInt8(p+2);
    const curve=dot/(127*(sums[j+6]||1));
    transfer(data,encode,residuals,p+3,n*3+i,255*Math.max(0.42,Math.min(1,0.94-1.32*curve)));
  }
}
