/* ---------------- animals III: where they may walk ----------------
   A 0.5 m grid over the island holds, for every cell, the distance to the nearest thing an animal cannot walk through:
   the island's edge, open water (it follows the pond's level through the seasons), tree trunks, shrubs, termite mounds,
   boulders and — for all but the lions — the tops of the kopje's granite. An animal of radius r may stand wherever that
   distance is at least r; paths are A* over those cells, pulled straight wherever the line between two points is clear. */
const NAV={x0:-26,z0:-21,d:.5,nx:105,nz:85};
NAV.n=NAV.nx*NAV.nz;NAV.fix=new Uint8Array(NAV.n);NAV.gnd=new Uint8Array(NAV.n);NAV.dist=new Float32Array(NAV.n);NAV.distL=new Float32Array(NAV.n);NAV.wl=null;
(function navStatic(){const{x0,z0,d,nx,nz}=NAV;
  const OB=[...TREES.map(t=>[t.x,t.z,t.k==="baobab"?t.r*.48:.45]),...SHRUBS.map(([x,z,s])=>[x,z,s*.75]),...TERMITE.map(([x,z,h,k])=>[x,z,h*(k===1?.8:.55)]),[CARCASS[0],CARCASS[1],.7],...BURROWS.map(([x,z])=>[x,z,.5]),...PLAINROCK.filter(r=>r[2]>.2).map(([x,z,s])=>[x,z,s*1.3]),
    ...BOULD.slice(NKOP).map(b=>[b[0],b[1],Math.max(b[2],b[4])*.95])];
  /* on the kopje a lion may go wherever the rock 20 cm round is no more than a bound up or down (a top barely wider than a
     cell still holds one); the flanks under the tops are rock */
  /* the ground at the foot of a face higher than a bound is rock too, so the wall is never a single cell a path slips through */
  const kop=(x,z)=>{const fi=Math.round((x-RK.x0)/RK.d),fj=Math.round((z-RK.z0)/RK.d);if(fi<0||fj<0||fi>=RK.nx||fj>=RK.nz)return 0;
    if(!RK.fp[fj*RK.nx+fi]){const g=gH(x,z);for(let a=0;a<8;a++)if(rkH(x+Math.cos(a*TAU/8)*d,z+Math.sin(a*TAU/8)*d)>g+.8)return 1;return 0}
    const h=rkH(x,z);if(h<gH(x,z)+.08)return 1;let st=0;
    for(let a=0;a<8;a++)st=Math.max(st,Math.abs(gS(x+Math.cos(a*TAU/8)*.2,z+Math.sin(a*TAU/8)*.2)-h));return st>.32?1:2};
  /* the ground animals walk under the pride rock's overhang wherever its roof clears an elephant and no stone stands */
  const open=(x,z)=>{const fi=Math.round((x-RK.x0)/RK.d),fj=Math.round((z-RK.z0)/RK.d);if(fi<0||fj<0||fi>=RK.nx||fj>=RK.nz)return true;
    const k=fj*RK.nx+fi;return!RK.fp[k]||!RK.sol[k]&&RK.rf[k]>gH(x,z)+3.2};
  /* fix: what a lion meets (0 ground, 1 blocked, 2 the rock's top); gnd: whether any other animal is kept out */
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=x0+i*d,z=z0+j*d,k=j*nx+i;let f=0,g=0;
    if(!inIsland(x,z,1.5))f=g=1;
    else{for(const[ox,oz,r]of OB)if((x-ox)**2+(z-oz)**2<r*r){f=g=1;break}
      if(!f){const st=gN(x,z,_v).y<.8;g=st||!open(x,z)?1:0;f=kop(x,z);if(!f&&st)f=1}}
    NAV.fix[k]=f;NAV.gnd[k]=g}})();
function chamfer(D){const{nx,nz,d}=NAV,a=d,b=d*1.4142;
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i;let v=D[k];if(!v)continue;
    if(i>0)v=Math.min(v,D[k-1]+a);if(j>0){v=Math.min(v,D[k-nx]+a);if(i>0)v=Math.min(v,D[k-nx-1]+b);if(i<nx-1)v=Math.min(v,D[k-nx+1]+b)}D[k]=v}
  for(let j=nz-1;j>=0;j--)for(let i=nx-1;i>=0;i--){const k=j*nx+i;let v=D[k];if(!v)continue;
    if(i<nx-1)v=Math.min(v,D[k+1]+a);if(j<nz-1){v=Math.min(v,D[k+nx]+a);if(i<nx-1)v=Math.min(v,D[k+nx+1]+b);if(i>0)v=Math.min(v,D[k+nx-1]+b)}D[k]=v}}
function navWater(){const{x0,z0,d,nx,nz}=NAV,wl=POND.wy;NAV.wl=wl;
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i,x=x0+i*d,z=z0+j*d,f=NAV.fix[k],wet=pondD(x,z)<1&&gH(x,z)<wl+.04;
    NAV.dist[k]=NAV.gnd[k]||wet?0:99;NAV.distL[k]=f===1||wet?0:99}
  chamfer(NAV.dist);chamfer(NAV.distL)}
navWater();
UPD.push(()=>{if(Math.abs(POND.wy-NAV.wl)>.04)navWater()});
const navC=(x,z)=>{const i=Math.round((x-NAV.x0)/NAV.d),j=Math.round((z-NAV.z0)/NAV.d);return i<0||j<0||i>=NAV.nx||j>=NAV.nz?-1:j*NAV.nx+i};
function clear(x,z,lion){const{x0,z0,d,nx,nz}=NAV;let fx=(x-x0)/d,fz=(z-z0)/d;if(fx<0||fz<0||fx>nx-1.001||fz>nz-1.001)return 0;
  const D=lion?NAV.distL:NAV.dist,i=fx|0,j=fz|0,tx=fx-i,tz=fz-j,k=j*nx+i;
  return(D[k]*(1-tx)+D[k+1]*tx)*(1-tz)+(D[k+nx]*(1-tx)+D[k+nx+1]*tx)*tz}
const losClear=(ax,az,bx,bz,r,lion)=>{const L=Math.hypot(bx-ax,bz-az),n=Math.ceil(L/.25);for(let i=1;i<=n;i++){const t=i/n;if(clear(ax+(bx-ax)*t,az+(bz-az)*t,lion)<r)return false}return true};
/* the nearest cell an animal of radius r fits in */
function navSnap(x,z,r,lion){if(clear(x,z,lion)>=r)return[x,z];let best=null,bd=1e9;
  for(let rad=.5;rad<8&&!best;rad+=.5)for(let a=0;a<16;a++){const px=x+Math.cos(a/16*TAU)*rad,pz=z+Math.sin(a/16*TAU)*rad;if(clear(px,pz,lion)>=r){const dd=rad;if(dd<bd){bd=dd;best=[px,pz]}}}
  return best||[x,z]}
const _hp=[];
function navPath(ax,az,bx,bz,r,lion){const{nx,nz,d,x0,z0}=NAV,D=lion?NAV.distL:NAV.dist;
  [bx,bz]=navSnap(bx,bz,r,lion);if(losClear(ax,az,bx,bz,r,lion))return[[bx,bz]];
  const s=navC(ax,az),g=navC(bx,bz);if(s<0||g<0)return null;
  const G=new Float32Array(NAV.n).fill(1e9),Fr=new Int32Array(NAV.n).fill(-1),C=new Uint8Array(NAV.n);
  const gi=g%nx,gj=g/nx|0,hh=k=>{const di=Math.abs(k%nx-gi),dj=Math.abs((k/nx|0)-gj);return(Math.max(di,dj)+.414*Math.min(di,dj))*d};
  const H=_hp;H.length=0;const push=(k,f)=>{H.push([f,k]);let i=H.length-1;while(i>0){const p=(i-1)>>1;if(H[p][0]<=H[i][0])break;[H[p],H[i]]=[H[i],H[p]];i=p}};
  const pop=()=>{const t=H[0],l=H.pop();if(H.length){H[0]=l;let i=0;for(;;){const a=2*i+1,b=a+1;let m=i;if(a<H.length&&H[a][0]<H[m][0])m=a;if(b<H.length&&H[b][0]<H[m][0])m=b;if(m===i)break;[H[m],H[i]]=[H[i],H[m]];i=m}}return t};
  G[s]=0;push(s,hh(s));let it=0,found=false;const rr2=r*.92;
  while(H.length&&it++<12000){const[,k]=pop();if(C[k])continue;C[k]=1;if(k===g){found=true;break}
    const i=k%nx,j=k/nx|0;
    for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ii=i+di,jj=j+dj;if(ii<0||jj<0||ii>=nx||jj>=nz)continue;
      const q=jj*nx+ii;if(C[q]||(D[q]<rr2&&q!==g))continue;const c=G[k]+(di&&dj?1.414:1)*d*(1+.6*Math.max(0,1.5-D[q]));if(c<G[q]){G[q]=c;Fr[q]=k;push(q,c+hh(q))}}}
  if(!found)return null;
  const raw=[];for(let k=g;k!==s&&k>=0;k=Fr[k])raw.push([x0+(k%nx)*d,z0+(k/nx|0)*d]);raw.reverse();raw[raw.length-1]=[bx,bz];
  const out=[];let cx=ax,cz=az,i=0;
  while(i<raw.length){let j=raw.length-1;while(j>i&&!losClear(cx,cz,raw[j][0],raw[j][1],r*.9,lion))j--;out.push(raw[j]);cx=raw[j][0];cz=raw[j][1];i=j+1}
  return out}
/* the waterline today, as seen from the pond's centre along angle a; and where an animal should stand to drink there */
function shoreAt(a){const ca=Math.cos(a),sa=Math.sin(a);let x=POND.x,z=POND.z;
  for(let r=0;r<12;r+=.1){x=POND.x+ca*r;z=POND.z+sa*r;if(gH(x,z)>POND.wy+.02)return[x,z,ca,sa]}return[x,z,ca,sa]}
const DRINK=[];
function drinkSpot(ag,reach){let best=null,bs=-1e9;
  for(let k=0;k<36;k++){const a=k/36*TAU,[wx,wz,ca,sa]=shoreAt(a),px=wx+ca*reach,pz=wz+sa*reach;
    if(clear(px,pz,ag.lion)<ag.r*.75)continue;if(DRINK.some(o=>o.ag!==ag&&Math.hypot(o.x-px,o.z-pz)<ag.r+o.ag.r+.4))continue;
    const sc=-Math.hypot(px-ag.x,pz-ag.z)*.3+rnd()*2+(ag.lion?0:-3*ss(16,8,Math.hypot(px-KOP.x,pz-KOP.z)));
    if(sc>bs){bs=sc;best={x:px,z:pz,wx,wz,yaw:Math.atan2(-ca,-sa),ag}}}
  return best}
const reserve=(ag,s)=>{unreserve(ag);if(s)DRINK.push(s)};
const unreserve=ag=>{const i=DRINK.findIndex(o=>o.ag===ag);if(i>=0)DRINK.splice(i,1)};
