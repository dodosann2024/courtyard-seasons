/* ---------------- the ground's own wear: game trails, leaf litter ----------------
   The game trails are the paths the herds have beaten from where they graze to the water: a strip of bare, packed soil a
   hoof or two wide, braided where two lines of animals have worn side by side, widening as the trails converge on the
   shore. The litter is what falls under a crown: leaves, pods, twigs. Both are painted once into a ground mask (GM, r: trail,
   g: litter) that the terrain shader reads, and the grass is planted round the trails (30-grass.js). */
const TRAILS=[
  [[2.6,-6.4],[2.1,-3.4],[1.4,-1.1],[1.5,1.7]],
  [[-7.4,3.2],[-6.1,4.3],[-4.8,5.1]],
  [[-11.4,-5.8],[-8.6,-3.6],[-5.6,-1.6],[-3.2,.6],[-1.6,2.3]],
  [[12.2,3.3],[10.2,4.2],[8.3,5]],
  [[8.2,-9.6],[6.4,-5.6],[4.8,-1.8],[3.4,1.7]]];
/* each trail as a dense polyline, wandering a little between its control points, with its width at each point */
const TRL=TRAILS.map((C,ti)=>{const P=[],r=lcg(ti*97+5);
  const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
  for(let i=0;i<C.length-1;i++){const p0=C[Math.max(0,i-1)],p1=C[i],p2=C[i+1],p3=C[Math.min(C.length-1,i+2)],n=Math.ceil(Math.hypot(p2[0]-p1[0],p2[1]-p1[1])/.35);
    for(let k=0;k<n;k++){const t=k/n;P.push([cr(p0[0],p1[0],p2[0],p3[0],t),cr(p0[1],p1[1],p2[1],p3[1],t)])}}
  P.push(C[C.length-1].slice());
  for(let i=1;i<P.length-1;i++){const w=Math.sin(i*.9+ti)*.09+(r()-.5)*.06;const dx=P[i+1][0]-P[i-1][0],dz=P[i+1][1]-P[i-1][1],l=Math.hypot(dx,dz)||1;P[i][0]+=-dz/l*w;P[i][1]+=dx/l*w}
  return P.map((p,i)=>[p[0],p[1],.2+.16*ss(P.length*.45,P.length-1,i)+.05*Math.sin(i*1.7+ti)])});
/* wear here, 0 (untrodden) .. 1 (the packed middle of a trail); a second, fainter line runs beside the first where it braids */
function trailF(x,z){let best=0;
  for(let ti=0;ti<TRL.length;ti++){const P=TRL[ti];
    for(let i=0;i<P.length-1;i++){const[ax,az,aw]=P[i],[bx,bz,bw]=P[i+1],ux=bx-ax,uz=bz-az,L2=ux*ux+uz*uz;
      if(Math.abs(x-ax)>2&&Math.abs(x-bx)>2)continue;if(Math.abs(z-az)>2&&Math.abs(z-bz)>2)continue;
      const t=cl(((x-ax)*ux+(z-az)*uz)/L2,0,1),px=ax+ux*t-x,pz=az+uz*t-z,d=Math.hypot(px,pz),w=mix(aw,bw,t),L=Math.sqrt(L2);
      let f=ss(w,w*.35,d);
      const side=((x-ax)*-uz+(z-az)*ux)/L,br=ss(.35,.75,Math.sin((i+t)*.55+ti*2.1)*.5+.5);
      f=Math.max(f,.55*br*ss(w*.7,w*.2,Math.abs(side-(w+.16))));
      if(f>best)best=f}}
  return best}
const GM=(()=>{const NX=MOB?320:512,NZ=Math.round(NX*44/54),cv=document.createElement("canvas");cv.width=NX;cv.height=NZ;
  const cx=cv.getContext("2d"),img=cx.createImageData(NX,NZ),a=img.data;
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=-27+(i+.5)/NX*54,z=-22+(j+.5)/NZ*44,o=(j*NX+i)*4;
    a[o]=Math.round(255*trailF(x,z)*(.82+.18*fbm2(x*1.3,z*1.3,2)));
    let lt=0;for(const t of TREES){const d=Math.hypot(x-t.x,z-t.z);lt=Math.max(lt,ss(t.r*1.05,t.r*.25,d)*(t.k==="baobab"?.7:1))}
    for(const[sx,sz,s]of SHRUBS){const d=Math.hypot(x-sx,z-sz);lt=Math.max(lt,.75*ss(s*1.4,s*.3,d))}
    a[o+1]=Math.round(255*lt*(.7+.3*fbm2(x*.9+4,z*.9,2)));
    /* the bare ring round a termite mound: the clay washed off it smothers the grass, and the termites eat what grows there */
    let br=0;for(const[mx,mz,h,k]of TERMITE){const d=Math.hypot(x-mx,z-mz)*(1+.18*(fbm2(x*1.7+mx,z*1.7,2)-.5)),R=h*(k===1?1.35:k===2?1.1:.95);br=Math.max(br,ss(R*1.25,R*.55,d))}
    {const d=Math.hypot(x-CARCASS[0],z-CARCASS[1]);br=Math.max(br,.5*ss(1.3,.5,d))}
    a[o+2]=Math.round(255*br);a[o+3]=255}
  cx.putImageData(img,0,0);const t=new T.CTex(cv);t.flipY=false;t.needsUpdate=true;terU.uGM.value=t;
  /* the mask as the CPU reads it back (grass, pebbles, prints): bilinear, 0..1 */
  const at=(x,z,c)=>{const fx=cl((x+27)/54*NX-.5,0,NX-1.001),fz=cl((z+22)/44*NZ-.5,0,NZ-1.001),i=fx|0,j=fz|0,tx=fx-i,tz=fz-j,o=(j*NX+i)*4+c;
    return((a[o]*(1-tx)+a[o+4]*tx)*(1-tz)+(a[o+NX*4]*(1-tx)+a[o+NX*4+4]*tx)*tz)/255};
  return{NX,NZ,a,t,at,cv,cx}})();
/* the second mask: r the plain's bare patches (ragged, warped, a few metres across), g last season's burns, b the soil dug
   out of the burrows. The grass, the pebbles and the prints read it too, so what the shader shows is where it really is */
function bareF(x,z){const w=fbm2(x*.09+11,z*.09+3,3)-.5,n=fbm2(x*.21+3.2*w+5,z*.21-2.6*w+5,4)+.12*(fbm2(x*1.4,z*1.4,2)-.5);
  return ss(.63,.75,n)*(1-ss(2.5,.8,pondD(x,z)))*(1-ss(.1,.4,kopF(x,z)))}
function burnF(x,z){let b=0;for(const[bx,bz,r]of BURNS){const d=Math.hypot(x-bx,z-bz)*(1+.6*(fbm2(x*.55+bx,z*.55,3)-.5)+.15*(fbm2(x*2.2,z*2.2+bz,2)-.5));b=Math.max(b,ss(r,r*.55,d))}return b}
function dugF(x,z){let b=0;for(const[bx,bz,yaw]of BURROWS){const c=Math.cos(yaw),s=Math.sin(yaw),dx=x-bx,dz=z-bz,u=dx*c+dz*s,v=-dx*s+dz*c;
    b=Math.max(b,ss(.95,.35,Math.hypot((u-.55)*.85,v*1.25))*(.75+.5*fbm2(x*3,z*3,2)),ss(.5,.25,Math.hypot(u,v)))}return Math.min(1,b)}
const GM2=(()=>{const NX=GM.NX,NZ=GM.NZ,cv=document.createElement("canvas");cv.width=NX;cv.height=NZ;
  const cx=cv.getContext("2d"),img=cx.createImageData(NX,NZ),a=img.data;
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=-27+(i+.5)/NX*54,z=-22+(j+.5)/NZ*44,o=(j*NX+i)*4;
    a[o]=Math.round(255*bareF(x,z));a[o+1]=Math.round(255*burnF(x,z));a[o+2]=Math.round(255*dugF(x,z));a[o+3]=255}
  cx.putImageData(img,0,0);const t=new T.CTex(cv);t.flipY=false;t.needsUpdate=true;terU.uGM2.value=t;
  const at=(x,z,c)=>{const fx=cl((x+27)/54*NX-.5,0,NX-1.001),fz=cl((z+22)/44*NZ-.5,0,NZ-1.001),i=fx|0,j=fz|0,tx=fx-i,tz=fz-j,o=(j*NX+i)*4+c;
    return((a[o]*(1-tx)+a[o+4]*tx)*(1-tz)+(a[o+NX*4]*(1-tx)+a[o+NX*4+4]*tx)*tz)/255};
  return{a,t,at}})();
