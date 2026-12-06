/* ---------------- animals I: bodies from signed distances, meshed once, skinned to their own bones on the GPU ----------------
   A species is a skeleton of bones (rest pose, metres, +z forward, ground at y=0) and a list of soft primitives hung on
   those bones: round cones and ellipsoids blended with a smooth minimum, so a shoulder flows into a neck the way muscle
   and skin do. The field is sampled on a grid and meshed by surface nets; each vertex is weighted to the bones of the
   primitives nearest it, so joints bend smoothly. Thin lower legs are plain tubes, rigid to their bone. Patterns
   (stripes, giraffe patches) are drawn per pixel from the rest-pose position, so they stay sharp and ride the skin. */
const NB=32;
function Rig(){this.B=[];this.by={};this.prims=[];this.tubes=[]}
Rig.prototype.bone=function(n,p,h,t){const i=this.B.length,H=new V3(...h),Tt=new V3(...t);
  this.B.push({n,p:p==null?-1:this.by[p],h:H,t:Tt,len:H.distanceTo(Tt),dir:new V3().subVectors(Tt,H).normalize()});this.by[n]=i;return i};
/* soft primitives: c = round cone a→b (radii ra→rb), e = ellipsoid (centre, radii, forward axis) */
Rig.prototype.c=function(bn,a,b,ra,rb,o){o=o||{};const A=new V3(...a),B=new V3(...b),ba=new V3().subVectors(B,A),l2=Math.max(ba.lengthSq(),1e-8),rr0=ra-rb,a2=l2-rr0*rr0,il2=1/l2;
  const d=(px,py,pz)=>{const pax=px-A.x,pay=py-A.y,paz=pz-A.z,y=pax*ba.x+pay*ba.y+paz*ba.z,z=y-l2;
    const xx=pax*l2-ba.x*y,xy=pay*l2-ba.y*y,xz=paz*l2-ba.z*y,x2=xx*xx+xy*xy+xz*xz,y2=y*y*l2,z2=z*z*l2,k=Math.sign(rr0)*rr0*rr0*x2;
    if(Math.sign(z)*a2*z2>k)return Math.sqrt(x2+z2)*il2-rb;
    if(Math.sign(y)*a2*y2<k)return Math.sqrt(x2+y2)*il2-ra;
    return(Math.sqrt(Math.max(0,x2*a2*il2))+y*rr0)*il2-ra};
  const m=Math.max(ra,rb)+(o.n||0);
  this._p(bn,d,[Math.min(A.x,B.x)-m,Math.min(A.y,B.y)-m,Math.min(A.z,B.z)-m,Math.max(A.x,B.x)+m,Math.max(A.y,B.y)+m,Math.max(A.z,B.z)+m],o);return this};
Rig.prototype.e=function(bn,c,r,o){o=o||{};const C=new V3(...c),R=new V3(...r),f=new V3(...(o.f||[0,0,1])).normalize(),u=new V3(...(o.u||[0,1,0]));
  const x=new V3().crossVectors(u,f).normalize();u.crossVectors(f,x).normalize();
  const d=(px,py,pz)=>{const qx=px-C.x,qy=py-C.y,qz=pz-C.z,lx=(qx*x.x+qy*x.y+qz*x.z)/R.x,ly=(qx*u.x+qy*u.y+qz*u.z)/R.y,lz=(qx*f.x+qy*f.y+qz*f.z)/R.z;
    const k0=Math.sqrt(lx*lx+ly*ly+lz*lz),k1=Math.sqrt(lx*lx/(R.x*R.x)+ly*ly/(R.y*R.y)+lz*lz/(R.z*R.z));return k1<1e-9?-Math.min(R.x,R.y,R.z):k0*(k0-1)/k1};
  const m=Math.max(R.x,R.y,R.z)+(o.n||0);this._p(bn,d,[C.x-m,C.y-m,C.z-m,C.x+m,C.y+m,C.z+m],o);return this};
Rig.prototype._p=function(bn,d0,bb,o){const n=o.n||0,nf=o.nf||6,sd=this.prims.length*7.3;
  const d=n?(x,y,z)=>d0(x,y,z)+n*(fbm3(x*nf+sd,y*nf,z*nf,3)-.5)*2:d0;
  this.prims.push({b:this.by[bn],d,bb,k:o.k==null?.06:o.k,tag:o.tag||0,rg:o.rg||0,w:o.w||1,sub:!!o.sub,lod:o.lod||0})};
/* hair: n strands rooted on the meshed surface near the points at(r) gives (rest metres), leaving along dir(p,n,r), each a
   tapered ribbon that droops under its own weight. Only the near body carries them. o: {n, at, dir, len:[a,b], w, seg,
   droop, lift (how far the root direction leans to the skin normal), tag, rg, root, tip (colour factors), cv} */
Rig.prototype.hair=function(bn,o){(this.hairs||(this.hairs=[])).push(Object.assign({b:this.by[bn],seg:4,w:.006,droop:.4,lift:.3,root:.65,tip:1.12,cv:.18,tag:0,rg:4},o));return this};
/* a rigid tube (lower legs, bird legs): rings along a→b */
Rig.prototype.tube=function(bn,a,b,ra,rb,o){this.tubes.push({b:this.by[bn],a:new V3(...a),bb:new V3(...b),ra,rb,o:o||{}});return this};

/* sample, mesh and skin. cell: grid spacing; colF(p,n,tag,rg,bone) → [r,g,b] (linear) */
/* opt.dil fattens the whole body by that much; opt.lo halves the rings of the rigid tubes (the coarse stand-in that draws
   the shadow and the reflection: it is left unfattened, since the full body takes its shadow and must not sit inside it) */
function buildBody(R,cell,colF,opt){opt=opt||{};
  /* lod 1: only on the near body; lod 2: only on the coarser stand-ins */
  const keep=q=>!(q.lod===1&&opt.crs)&&!(q.lod===2&&!opt.crs),P=R.prims.filter(keep);let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;
  for(const p of P){x0=Math.min(x0,p.bb[0]);y0=Math.min(y0,p.bb[1]);z0=Math.min(z0,p.bb[2]);x1=Math.max(x1,p.bb[3]);y1=Math.max(y1,p.bb[4]);z1=Math.max(z1,p.bb[5])}
  const pad=cell*2+.08;x0-=pad;y0-=pad;z0-=pad;x1+=pad;y1+=pad;z1+=pad;
  const nx=Math.ceil((x1-x0)/cell)+1,ny=Math.ceil((y1-y0)/cell)+1,nz=Math.ceil((z1-z0)/cell)+1,sxy=nx*ny;
  const F=new Float32Array(nx*ny*nz).fill(9);
  for(const p of P){const ex=p.k+cell*2,i0=Math.max(0,Math.floor((p.bb[0]-ex-x0)/cell)),i1=Math.min(nx-1,Math.ceil((p.bb[3]+ex-x0)/cell)),
      j0=Math.max(0,Math.floor((p.bb[1]-ex-y0)/cell)),j1=Math.min(ny-1,Math.ceil((p.bb[4]+ex-y0)/cell)),k0=Math.max(0,Math.floor((p.bb[2]-ex-z0)/cell)),k1=Math.min(nz-1,Math.ceil((p.bb[5]+ex-z0)/cell)),k=p.k;
    for(let kk=k0;kk<=k1;kk++){const z=z0+kk*cell;for(let j=j0;j<=j1;j++){const y=y0+j*cell;let o=kk*sxy+j*nx+i0;for(let i=i0;i<=i1;i++,o++){
      const v=p.d(x0+i*cell,y,z),f=F[o];
      if(p.sub){const h=k>0?Math.max(k-Math.abs(-v-f),0)/k:0;F[o]=Math.max(f,-v)+h*h*k*.25}
      else if(k>0){const h=Math.max(k-Math.abs(f-v),0)/k;F[o]=Math.min(f,v)-h*h*k*.25}else F[o]=Math.min(f,v)}}}}
  if(opt.dil)for(let i=0;i<F.length;i++)F[i]-=opt.dil;
  const sF=(x,y,z)=>{let fx=(x-x0)/cell,fy=(y-y0)/cell,fz=(z-z0)/cell;fx=cl(fx,0,nx-1.001);fy=cl(fy,0,ny-1.001);fz=cl(fz,0,nz-1.001);
    const i=fx|0,j=fy|0,k=fz|0,tx=fx-i,ty=fy-j,tz=fz-k,o=k*sxy+j*nx+i;
    const a=F[o]+(F[o+1]-F[o])*tx,b=F[o+nx]+(F[o+nx+1]-F[o+nx])*tx,c=F[o+sxy]+(F[o+sxy+1]-F[o+sxy])*tx,d=F[o+sxy+nx]+(F[o+sxy+nx+1]-F[o+sxy+nx])*tx;
    const e=a+(b-a)*ty,f=c+(d-c)*ty;return e+(f-e)*tz};
  /* surface nets: one vertex per sign-changing cell, at the mean of its edge crossings */
  const cx=nx-1,cy=ny-1,cz=nz-1,cxy=cx*cy,VID=new Int32Array(cx*cy*cz).fill(-1),Pp=[];
  const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],cO=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]],cv=new Float32Array(8);
  for(let k=0;k<cz;k++)for(let j=0;j<cy;j++)for(let i=0;i<cx;i++){let m=0;
    for(let c=0;c<8;c++){const v=F[(k+cO[c][2])*sxy+(j+cO[c][1])*nx+i+cO[c][0]];cv[c]=v;if(v<0)m|=1<<c}
    if(m===0||m===255)continue;let sx=0,sy=0,sz=0,n=0;
    for(const[a,b]of E){const va=cv[a],vb=cv[b];if((va<0)===(vb<0))continue;const t=va/(va-vb);
      sx+=cO[a][0]+(cO[b][0]-cO[a][0])*t;sy+=cO[a][1]+(cO[b][1]-cO[a][1])*t;sz+=cO[a][2]+(cO[b][2]-cO[a][2])*t;n++}
    VID[k*cxy+j*cx+i]=Pp.length/3;Pp.push(x0+(i+sx/n)*cell,y0+(j+sy/n)*cell,z0+(k+sz/n)*cell)}
  const I=[],cid=(i,j,k)=>i<0||j<0||k<0||i>=cx||j>=cy||k>=cz?-1:VID[k*cxy+j*cx+i];
  const quad=(a,b,c,d,flip)=>{if(a<0||b<0||c<0||d<0)return;if(flip)I.push(a,c,b,a,d,c);else I.push(a,b,c,a,c,d)};
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const o=k*sxy+j*nx+i,v=F[o]<0;
    if(i<nx-1&&v!==(F[o+1]<0))quad(cid(i,j-1,k-1),cid(i,j,k-1),cid(i,j,k),cid(i,j-1,k),v);
    if(j<ny-1&&v!==(F[o+nx]<0))quad(cid(i-1,j,k-1),cid(i-1,j,k),cid(i,j,k),cid(i,j,k-1),v);
    if(k<nz-1&&v!==(F[o+sxy]<0))quad(cid(i-1,j-1,k),cid(i,j-1,k),cid(i,j,k),cid(i-1,j,k),v)}
  /* outward normals from the field's gradient; the winding is checked against them once */
  const nV=Pp.length/3,N=new Float32Array(nV*3),e=cell*.75;
  for(let v=0;v<nV;v++){const x=Pp[v*3],y=Pp[v*3+1],z=Pp[v*3+2];_v.set(sF(x+e,y,z)-sF(x-e,y,z),sF(x,y+e,z)-sF(x,y-e,z),sF(x,y,z+e)-sF(x,y,z-e)).normalize();N[v*3]=_v.x;N[v*3+1]=_v.y;N[v*3+2]=_v.z}
  {let agree=0;const a=new V3(),b=new V3(),c=new V3();for(let t=0;t<I.length;t+=3*Math.max(1,(I.length/300|0))){a.fromArray(Pp,I[t]*3);b.fromArray(Pp,I[t+1]*3).sub(a);c.fromArray(Pp,I[t+2]*3).sub(a);b.cross(c);
    agree+=Math.sign(b.x*N[I[t]*3]+b.y*N[I[t]*3+1]+b.z*N[I[t]*3+2])}
    if(agree<0)for(let t=0;t<I.length;t+=3){const s0=I[t+1];I[t+1]=I[t+2];I[t+2]=s0}}
  const out={P:Array.from(Pp),N:Array.from(N),C:[],SI:[],SW:[],RG:[],TG:[],I};
  const nb=R.B.length,wb=new Float32Array(nb),dd=new Float32Array(P.length);
  const wAt=(x,y,z,o)=>{let dmin=1e9,pm=0;
    for(let q=0;q<P.length;q++){const p=P[q];if(p.sub){dd[q]=9;continue}
      if(x<p.bb[0]-.3||x>p.bb[3]+.3||y<p.bb[1]-.3||y>p.bb[4]+.3||z<p.bb[2]-.3||z>p.bb[5]+.3){dd[q]=9;continue}
      const d=p.d(x,y,z);dd[q]=d;if(d<dmin){dmin=d;pm=q}}
    wb.fill(0);for(let q=0;q<P.length;q++){if(dd[q]>8)continue;const p=P[q],sg=Math.max(.012,p.k*.6);wb[p.b]+=p.w*Math.exp(-Math.max(0,dd[q]-dmin)/sg)}
    skin4(wb,o);return pm};
  for(let v=0;v<nV;v++){const x=Pp[v*3],y=Pp[v*3+1],z=Pp[v*3+2],pm=wAt(x,y,z,out);
    /* ambient occlusion from the field: how far the surface is free along its normal */
    const nx2=N[v*3],ny2=N[v*3+1],nz2=N[v*3+2],h1=cell*2.5,ao=cl(.35+.65*(cl(sF(x+nx2*h1,y+ny2*h1,z+nz2*h1)/h1,0,1)*.6+cl(sF(x+nx2*h1*3,y+ny2*h1*3,z+nz2*h1*3)/(h1*3),0,1)*.4),0,1);
    const pr=P[pm],c=colF(_v.set(x,y,z),_v2.set(nx2,ny2,nz2),pr.tag,pr.rg,R.B[pr.b].n);
    out.C.push(c[0]*ao,c[1]*ao,c[2]*ao);out.RG.push(pr.rg);out.TG.push(pr.tag)}
  out.RP=out.P.slice();
  if(opt.hair&&R.hairs)R.hairs.forEach((H,hi)=>hairInto(R,H,out,colF,sF,wAt,cell,lcg(hi*7919+R.prims.length*131+17)));
  for(const tb of R.tubes)if(keep(tb.o))tubeInto(R,tb,out,colF,opt.lo);
  for(let i=out.RP.length;i<out.P.length;i++)out.RP.push(out.P[i]);
  const g=geoFrom(out.P,out.N,out.C,out.I,{aSI:{a:out.SI,n:4},aSW:{a:out.SW,n:4},aRP:{a:out.RP,n:3},aRG:{a:out.RG,n:1},aTG:{a:out.TG,n:1}});
  return g}
function skin4(wb,out){const idx=[0,0,0,0],w=[0,0,0,0];
  for(let b=0;b<wb.length;b++){const x=wb[b];if(x<=w[3])continue;let k=3;while(k>0&&x>w[k-1]){w[k]=w[k-1];idx[k]=idx[k-1];k--}w[k]=x;idx[k]=b}
  const s=w[0]+w[1]+w[2]+w[3]||1;out.SI.push(idx[0],idx[1],idx[2],idx[3]);out.SW.push(w[0]/s,w[1]/s,w[2]/s,w[3]/s)}
/* one hair group: each strand is found a root on the surface (a few Newton steps down the field), takes that spot's skin
   weights and coat colour, and is laid as a ribbon of seg quads that narrows to a point, both faces emitted so it shows from
   either side. Its rest position is its root's, so a striped coat stays striped up the hair. */
const _hP=new V3(),_hn=new V3(),_hd=new V3(),_hs=new V3(),_hc=new V3(),_hr=new V3();
function hairInto(R,H,out,colF,sF,wAt,cell,rn){const e=cell*.5,tw={SI:[],SW:[]},S=H.seg;
  const grad=(p,o)=>o.set(sF(p.x+e,p.y,p.z)-sF(p.x-e,p.y,p.z),sF(p.x,p.y+e,p.z)-sF(p.x,p.y-e,p.z),sF(p.x,p.y,p.z+e)-sF(p.x,p.y,p.z-e)).normalize();
  for(let s=0;s<H.n;s++){_hP.set(...H.at(rn));let d=9;
    for(let it=0;it<8;it++){d=sF(_hP.x,_hP.y,_hP.z);if(Math.abs(d)<cell*.04)break;grad(_hP,_hn);_hP.addScaledVector(_hn,-d)}
    if(Math.abs(d)>cell*.6)continue;grad(_hP,_hn);
    _hd.set(...H.dir(_hP,_hn,rn)).normalize().multiplyScalar(1-H.lift).addScaledVector(_hn,H.lift).normalize();
    const L=H.len[0]+(H.len[1]-H.len[0])*rn(),w=H.w*(.7+.6*rn());
    _hr.set(rn()-.5,rn()-.5,rn()-.5);_hs.crossVectors(_hd,_hr).normalize();
    tw.SI.length=tw.SW.length=0;const pm=wAt(_hP.x,_hP.y,_hP.z,tw);
    const c=colF(_hP,_hn,H.tag,H.rg,R.B[R.prims[pm].b].n),f=1+H.cv*(rn()*2-1),o=out.P.length/3,rx=_hP.x,ry=_hP.y,rz=_hP.z;
    _hc.copy(_hP).addScaledVector(_hn,-w*.4);
    for(let k=0;k<=S;k++){const t=k/S,wk=w*(1-t*.88)*.5,cf=f*(H.root+(H.tip-H.root)*Math.sqrt(t));
      const nx=_hn.x+_hd.x*.35,ny=_hn.y+_hd.y*.35,nz=_hn.z+_hd.z*.35,nl=Math.hypot(nx,ny,nz)||1;
      for(const sg of[-1,1]){out.P.push(_hc.x+_hs.x*wk*sg,_hc.y+_hs.y*wk*sg,_hc.z+_hs.z*wk*sg);out.N.push(nx/nl,ny/nl,nz/nl);
        out.C.push(c[0]*cf,c[1]*cf,c[2]*cf);out.SI.push(...tw.SI);out.SW.push(...tw.SW);out.RG.push(H.rg);out.TG.push(H.tag);out.RP.push(rx,ry,rz)}
      _hc.addScaledVector(_hd,L/S);_hd.y-=H.droop/S;_hd.x+=(rn()-.5)*.25/S;_hd.z+=(rn()-.5)*.25/S;_hd.normalize()}
    for(let k=0;k<S;k++){const a=o+k*2,b=a+1,c2=a+2,d2=a+3;out.I.push(a,b,d2,a,d2,c2,a,d2,b,a,c2,d2)}}}
function tubeInto(R,tb,out,colF,lo){const m=lo?Math.max(5,Math.ceil((tb.o.m||9)/2)):tb.o.m||9,n=lo?Math.max(2,Math.ceil((tb.o.n||5)/2)):tb.o.n||5,o=out.P.length/3,ax=new V3().subVectors(tb.bb,tb.a),L=ax.length();ax.normalize();
  const u=Math.abs(ax.y)>.9?new V3(1,0,0):new V3(0,1,0),bx=new V3().crossVectors(ax,u).normalize(),by=new V3().crossVectors(bx,ax);
  for(let i=0;i<=n;i++){const t=i/n,r=mix(tb.ra,tb.rb,t)*(tb.o.bulge?1+tb.o.bulge*Math.sin(t*Math.PI):1),c=_v2.copy(tb.a).addScaledVector(ax,L*t);
    for(let k=0;k<m;k++){const a=k/m*TAU,nx=bx.x*Math.cos(a)+by.x*Math.sin(a),ny=bx.y*Math.cos(a)+by.y*Math.sin(a),nz=bx.z*Math.cos(a)+by.z*Math.sin(a);
      const px=c.x+nx*r,py=c.y+ny*r,pz=c.z+nz*r;out.P.push(px,py,pz);out.N.push(nx,ny,nz);
      const col=colF(_v.set(px,py,pz),new V3(nx,ny,nz),tb.o.tag||0,tb.o.rg==null?1:tb.o.rg,R.B[tb.b].n);out.C.push(col[0],col[1],col[2]);
      out.SI.push(tb.b,0,0,0);out.SW.push(1,0,0,0);out.RG.push(tb.o.rg==null?1:tb.o.rg);out.TG.push(tb.o.tag||0)}}
  for(let i=0;i<n;i++)for(let k=0;k<m;k++){const a=o+i*m+k,b=o+i*m+(k+1)%m;out.I.push(a,a+m,b,b,a+m,b+m)}
  /* a closed bottom (hoof / foot) */
  const ci=out.P.length/3;out.P.push(tb.bb.x,tb.bb.y-tb.rb*.4,tb.bb.z);out.N.push(ax.x,ax.y,ax.z);
  const col=colF(_v.copy(tb.bb),ax,tb.o.tag||0,1,R.B[tb.b].n);out.C.push(col[0],col[1],col[2]);out.SI.push(tb.b,0,0,0);out.SW.push(1,0,0,0);out.RG.push(1);out.TG.push(tb.o.tag||0);
  for(let k=0;k<m;k++)out.I.push(o+n*m+k,o+n*m+(k+1)%m,ci)}

/* the skinned material: a standard (or, on phones, Lambert) surface whose vertices are moved by up to four bones;
   pat picks the per-pixel coat: 0 plain fur, 1 zebra, 2 giraffe, 4 elephant skin, 5 feathers */
const PAT_GLSL={
0:``,
1:`{float rg=vRG,ph;vec3 p=vRP;float w=dn3(p*3.1)*.5;
  if(rg<.5){ph=p.z*7.2+sin(p.y*5.+p.z*2.)*.35+w;
    if(p.z<uZ.x){float r=length(vec2(p.z-uZ.x,(p.y-uZ.y)*1.25));ph=mix(ph,r*8.8+w,smoothstep(0.,.25,uZ.x-p.z));}}
  else if(rg<1.5){float pb=p.z*7.2+sin(p.y*5.+p.z*2.)*.35+w;
    if(p.z<uZ.x){float r=length(vec2(p.z-uZ.x,(p.y-uZ.y)*1.25));pb=mix(pb,r*8.8+w,smoothstep(0.,.25,uZ.x-p.z));}
    ph=mix(p.y*13.+w*.6,pb,smoothstep(uZ.z-.2,uZ.z+.02,p.y));}
  else if(rg<2.5)ph=p.y*16.+p.z*5.+w*.6;
  else if(rg<3.5)ph=(p.z*.6+p.y*.8)*9.5+w;
  else ph=p.z*11.+w;
  float sv=sin(ph*6.2832)+(dn3(p*38.)-.5)*.22,aa=max(fwidth(sv)*.75,.015);float s=smoothstep(-aa,aa,sv);
  float bel=smoothstep(uZ.z+.08,uZ.z-.06,p.y)*step(rg,.5);s*=1.-bel*.85;
  if(rg>4.5&&rg<5.5)s=.15;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.016,.016),s*step(rg,4.5));}`,
2:`{vec3 p=vRP;float rg=vRG;float sc=rg<.5?4.:rg<1.5?7.5:rg<2.5?12.:5.;
  if(rg<3.5&&!(rg>.5&&rg<1.5&&p.y<uZ.y)){vec3 q=p*sc+vec3(dn3(p*6.)*.35);vec3 i=floor(q),f=fract(q);float d1=9.,d2=9.;vec3 cid;
    for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),o=vec3(dh3(i+g),dh3(i+g+17.1),dh3(i+g+31.7));
      float d=length(g+o-f);if(d<d1){d2=d1;d1=d;cid=i+g;}else if(d<d2)d2=d;}
    /* Masai patches: ragged, lobed edges (the cell border pushed about by fine noise), darkest at the heart */
    float jg=(dn3(p*sc*5.3)-.5)*.11+(dn3(p*sc*13.)-.5)*.05,b=smoothstep(.07+jg,.13+jg,d2-d1);
    vec3 pc=mix(vec3(.16,.065,.022),vec3(.33,.15,.05),dh3(cid))*(1.-.25*dh3(cid+5.))*mix(.8,1.12,smoothstep(.12,.4,d2-d1));
    diffuseColor.rgb=mix(diffuseColor.rgb,pc*(diffuseColor.rgb/max(.001,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))))*1.4,b);}}`,
4:`{vec3 p=vRP;float w=sin(p.y*(vRG>.5&&vRG<1.5?55.:vRG>5.5?70.:28.)+dn3(p*5.)*4.);diffuseColor.rgb*=.9+.1*smoothstep(-.6,.6,w)+.06*(dn3(p*14.)-.5);
  float rc=min(abs(dn3(p*26.+3.)-.5),abs(dn3(p*55.)-.5)*1.3);diffuseColor.rgb*=.88+.12*smoothstep(.0,.07,rc);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.12,.98,.86),smoothstep(.45,.7,dn3(p*1.7))*.5);}`,
5:`{vec3 p=vRP;float f=dn3(vec3(p.x*30.,p.y*30.,p.z*9.));diffuseColor.rgb*=.86+.24*f;}`,
/* buffalo hide: sparse hair lying back along the body and down the legs over grey skin, worn bare in places; wallow mud on
   the legs, belly and rump, dried pale and cracked into plates where it is thick */
3:`{vec3 p=vRP;float rg=vRG,px=length(fwidth(p));bSk=(vTG<.5||(vTG>6.5&&vTG<7.5)||vTG>11.5)?1.:0.;
  if(bSk>.5){float hs=dn3(bHq(p,rg));diffuseColor.rgb*=mix(1.,.78+.44*hs,fd(px,.012));
    float wr=smoothstep(.5,.8,dn3(p*vec3(3.5,4.,2.6)+3.)+.18*(dn3(p*14.)-.5))*(rg>.5&&rg<1.5?.4:1.);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.5,1.46,1.42)+vec3(.003),wr*.5);diffuseColor.rgb*=.88+.24*dn3(p*vec3(40.,30.,40.)+8.);
    float lg=rg>.5&&rg<1.5?1.:0.,bd=rg<.5?1.:0.;
    float mz=lg*smoothstep(.66,.3,p.y)+bd*smoothstep(.95,.72,p.y)*.9+bd*step(p.z,-.2)*smoothstep(.6,.78,dn3(p*vec3(2.2,2.6,2.2)+7.));
    mz=clamp(mz*smoothstep(.3,.6,dn3(p*vec3(5.,7.,5.)+1.)+.35*mz),0.,1.);
    bMv=bVo(p*17.+vec3(dn3(p*7.),dn3(p*7.+5.),dn3(p*7.+9.))*1.6);bMv.x=mix(.5,bMv.x,smoothstep(.25,.5,dn3(p*6.+4.)));float tk=smoothstep(.55,.9,mz)*smoothstep(.35,.6,dn3(p*4.+2.));float pl=mix(.85,smoothstep(0.,.1,bMv.x),tk)*fd(px,.03)+(1.-fd(px,.03))*.85;
    vec3 mc=mix(vec3(.028,.02,.013),vec3(.07,.05,.032),smoothstep(.2,.8,mz)*(.55+.45*dn3(p*30.)))*(.88+.24*bMv.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,mc*mix(.55,1.,pl)*(.85+.3*dn3(p*vec3(12.,40.,12.))),mz*.85);bMud=mz;bTk=tk;}
  if(vTG>2.5&&vTG<3.5){float bs=smoothstep(.3,.16,abs(p.x))*smoothstep(1.16,1.24,p.y),rv=abs(dn3(p*22.)-.5);diffuseColor.rgb*=mix(1.,.55+.6*smoothstep(.02,.16,rv)*(.8+.4*dn3(p*vec3(40.,60.,40.))),bs);}}`};
/* relief drawn per pixel on top of the meshed body, in rest-pose metres: the elephant's creased, cracked hide, the lie of
   short fur, the mane's hanging locks. Each term fades out once its wavelength is under a few pixels, so far bodies stay clean. */
const BUMP_GLSL={
0:`float h=0.;if(vTG>4.5&&vTG<5.5){h=(dn3(p*vec3(26.,5.,26.))-.5)*.016*fd(px,.05)+(dn3(p*vec3(70.,12.,70.))-.5)*.006*fd(px,.016);}
  else h=(dn3(p*vec3(120.,120.,22.))-.5)*.0011*fd(px,.01)+(dn3(p*9.)-.5)*.0012*fd(px,.1);`,
1:`float h=(dn3(p*vec3(110.,110.,20.))-.5)*.0012*fd(px,.01);`,
2:`float h=(dn3(p*vec3(100.,100.,20.))-.5)*.0012*fd(px,.01);`,
4:`float fq=vRG>.5&&vRG<1.5?24.:vRG>5.5?34.:11.,ph=p.y*fq+dn3(p*4.)*3.;
  float cr=-exp(-pow(sin(ph)*2.,2.))*(vRG>.5&&vRG<1.5||vRG>5.5?.0022:.0006)*fd(px,6.2832/fq);
  float ck=-smoothstep(.06,0.,abs(dn3(p*26.+3.)-.5))*.0016*fd(px,.035)-smoothstep(.06,0.,abs(dn3(p*55.)-.5))*.0007*fd(px,.016);
  float h=cr*(vTG>6.5&&vTG<7.5?.4:1.)+ck;`,
5:`float h=(dn3(vec3(p.x*30.,p.y*30.,p.z*9.))-.5)*.0025*fd(px,.03);`,
/* folds of thick skin ringing the neck and creasing the dewlap, wrinkles at the knees, hocks and pasterns, a crazed pebbly
   hide, the hair's grain; the mud stands proud in plates; the boss is rugged as bark */
3:`float h=0.,rg=vRG;
  if(bSk>.5){float nk=rg>2.5&&rg<3.5?1.:rg<.5?smoothstep(.45,.75,p.z)*smoothstep(1.25,1.,p.y):0.;
    float ph=dot(p.yz,vec2(.35,.94))*44.+dn3(p*6.)*3.5,fm=smoothstep(.28,.62,dn3(p*vec3(9.,4.,9.)+2.));
    h-=exp(-pow(sin(ph)*1.8,2.))*.0045*fd(px,.14)*nk*fm;
    float dw=smoothstep(.95,.8,p.y)*smoothstep(.55,.75,p.z)*step(abs(p.x),.2);h-=exp(-pow(sin(p.x*70.+dn3(p*8.)*3.)*2.2,2.))*.0022*fd(px,.09)*dw*(rg>2.5&&rg<3.5||rg<.5?1.:0.);
    float lg=rg>.5&&rg<1.5?1.:0.,jt=exp(-pow((p.y-.38)/.08,2.))+exp(-pow((p.y-.13)/.05,2.))*.8+exp(-pow((p.y-.72)/.07,2.))*.6;
    h-=exp(-pow(sin(p.y*60.+dn3(p*9.)*3.)*2.2,2.))*.0022*fd(px,.1)*lg*jt;
    float sk=(dn3(p*45.+3.)-.5)*.0007*fd(px,.025)+(dn3(p*90.)-.5)*.0007*fd(px,.012)+(dn3(bHq(p,rg))-.5)*.0007*fd(px,.01);
    h=h*(1.-bMud*.7)+sk*(1.-bMud)+bMud*(bTk*(smoothstep(0.,.15,bMv.x)*.0022-.0011)+(dn3(p*80.)-.5)*.0012+(dn3(p*28.)-.5)*.0012)*fd(px,.04)+(dn3(p*9.)-.5)*.0012*fd(px,.1);}
  if(vTG>2.5&&vTG<3.5){float bs=smoothstep(.34,.18,abs(p.x))*smoothstep(1.16,1.24,p.y);h+=((dn3(p*vec3(40.,60.,40.))-.5)*.006+(abs(dn3(p*22.)-.5)-.25)*.012+(dn3(p*110.)-.5)*.0015)*bs*fd(px,.03);
    h+=(dn3(vec3(p.x*30.,p.y*30.,p.z*30.)*vec3(1.,3.,1.))-.5)*.0012*(1.-bs)*fd(px,.02);}`};
/* the buffalo's helpers: which tags are hide, the hair's grain per region, and cells for the cracked mud */
const BUF_HDR="\nfloat bMud=0.,bTk=0.;vec2 bMv=vec2(.5);float bSk=0.;"+
  "vec3 bHq(vec3 p,float rg){return rg>.5&&rg<1.5?vec3(p.x*190.,p.y*30.,p.z*190.):rg>1.5&&rg<2.5?vec3(p.x*170.,p.y*150.,p.z*60.):vec3(p.x*170.,p.y*120.,p.z*30.);}"+
  "vec2 bVo(vec3 p){vec3 i=floor(p),f=fract(p);float d1=9.,d2=9.,id=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),c=i+g;"+
  "float d=length(g+vec3(dh3(c),dh3(c+17.1),dh3(c+31.7))-f);if(d<d1){d2=d1;d1=d;id=dh3(c+5.3);}else if(d<d2)d2=d;}return vec2(d2-d1,id);}";
function skinMat(pat,U,zP){
  const m=MOB?new T.LAM({vertexColors:true}):new T.MSM({vertexColors:true,roughness:.88,metalness:0});
  /* fur takes a soft sheen at the silhouette; eyes, noses, horns and hooves are glossier than the coat */
  const RIM=pat===4?.05:pat===5||pat===3?.1:.16;
  m.onBeforeCompile=sh=>{sh.uniforms.uB=U.uB;sh.uniforms.uZ={value:zP||new V3()};sh.uniforms.uWl=U.uWl;sh.uniforms.uWm=U.uWm;
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nuniform mat4 uB["+NB+"];attribute vec4 aSI,aSW;attribute vec3 aRP;attribute float aRG,aTG;varying vec3 vRP,vWw;varying float vRG;flat varying float vTG;")
      .replace("#include <beginnormal_vertex>","mat4 SK=uB[int(aSI.x)]*aSW.x+uB[int(aSI.y)]*aSW.y+uB[int(aSI.z)]*aSW.z+uB[int(aSI.w)]*aSW.w;\n#include <beginnormal_vertex>\nobjectNormal=normalize(mat3(SK)*objectNormal);")
      .replace("#include <begin_vertex>","#include <begin_vertex>\ntransformed=(SK*vec4(transformed,1.)).xyz;vRP=aRP;vRG=aRG;vTG=aTG;vWw=(modelMatrix*vec4(transformed,1.)).xyz;");
    sh.fragmentShader=softShadow(sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vRP,vWw;varying float vRG;flat varying float vTG;uniform vec3 uZ;uniform vec4 uWl,uWm;float wWet=0.;"+GLSL_NOISE+
        "\nfloat fd(float px,float wl){return 1.-smoothstep(wl*.12,wl*.3,px);}"+(pat===3?BUF_HDR:""))
      .replace("#include <color_fragment>","#include <color_fragment>\n"+PAT_GLSL[pat]+"\ndiffuseColor.rgb*=.94+.12*dn3(vRP*vec3(55.,38.,55.));"+
        "\n{float wL=uWl.x*smoothstep(-uWl.w,uWl.w,uWl.y-vWw.y),wM=uWl.z*(1.-smoothstep(uWm.w*.45,uWm.w,distance(vWw,uWm.xyz)));wWet=clamp(max(wL,wM),0.,1.);"+
        "diffuseColor.rgb*=mix(vec3(1.),wL>wM?vec3(.4,.36,.31):vec3(.58,.56,.56),wWet);}"+
        (pat===0?"\nif(vTG>4.5&&vTG<5.5){float lk=dn3(vRP*vec3(26.,5.,26.));diffuseColor.rgb*=.62+.7*lk;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.25,1.08,.85),smoothstep(.6,.85,lk)*.5);}":""))
      .replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\n{vec3 p=vRP;float px=length(fwidth(vRP));"+BUMP_GLSL[pat]+
        "\nif(vTG>1.5&&vTG<2.5)h+=(dn3(p*vec3(300.,12.,300.))-.5)*.0012*fd(px,.006);"+
        (pat===0||pat===3?"\nif(vTG>2.5&&vTG<3.5){float rp=(abs(p.x)*.25+p.y)*120.;h+=-pow(abs(sin(rp)),3.)*.0016*fd(px,6.2832/120.)"+(pat===3?"*smoothstep(.2,.3,abs(p.x))":"")+";}":"")+
        "\nh*="+S.toFixed(4)+";vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1)*faceDirection;"+
        "vec3 gB=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);if(abs(det)>1e-12)normal=normalize(abs(det)*normal-gB);}")
      .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\n"+
        "roughnessFactor=vTG>.5&&vTG<1.5?.12:vTG>3.5&&vTG<4.5?.58:(vTG>1.5&&vTG<3.5)||(vTG>10.5&&vTG<11.5)?.5:vTG>11.5?.7:roughnessFactor;"+(pat===3?"roughnessFactor=vTG>3.5&&vTG<4.5?.45:vTG>2.5&&vTG<3.5?mix(.5,.78,smoothstep(.34,.18,abs(vRP.x))):mix(roughnessFactor,1.,bMud);":"")+"roughnessFactor=mix(roughnessFactor,.16,wWet);")
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n"+
        "{float nv=abs(dot(normal,normalize(vViewPosition)));float fur=vTG<.5||(vTG>4.5&&vTG<7.5)||(vTG>7.5&&vTG<9.5)?1.:.3;"+
        "totalEmissiveRadiance+=diffuseColor.rgb*(pow(1.-nv,3.)*"+RIM.toFixed(3)+"*fur+"+(MOB?".07":"0.")+");"+
        /* skin is not a hard surface: a warm band where the light turns away, and thin ears glow red with the sun behind them */
        "\n#if NUM_DIR_LIGHTS>0\n{vec3 Ld=directionalLights[0].direction,Lc=directionalLights[0].color;float nl=dot(normal,Ld);"+
        "totalEmissiveRadiance+=diffuseColor.rgb*Lc*vec3(.9,.42,.28)*.07*smoothstep(-.35,0.,nl)*smoothstep(.3,0.,nl)*fur;"+
        "if(vTG>6.5&&vTG<7.5)totalEmissiveRadiance+=diffuseColor.rgb*Lc*vec3(1.,.55,.4)*pow(max(dot(-normalize(vViewPosition),Ld),0.),3.)*.2;}\n#endif\n"+
        "if(vTG>.5&&vTG<1.5){float li=.3;\n#if NUM_DIR_LIGHTS>0\nli=min(dot(directionalLights[0].color,vec3(.3,.59,.11)),2.)*.3+.04;\n#endif\n"+
        "totalEmissiveRadiance+=vec3(.92,.95,1.)*li*(pow(max(dot(normal,normalize(vec3(.35,.55,.76))),0.),60.)*1.6+pow(max(dot(normal,normalize(vec3(-.4,.3,.86))),0.),90.)*.5);}}"))};
  m.customProgramCacheKey=()=>"serAn"+pat+(MOB?"m":"");return m}
function skinDepth(U){return new T.SM({uniforms:{uB:U.uB},
  vertexShader:`uniform mat4 uB[${NB}];attribute vec4 aSI,aSW;void main(){mat4 SK=uB[int(aSI.x)]*aSW.x+uB[int(aSI.y)]*aSW.y+uB[int(aSI.z)]*aSW.z+uB[int(aSI.w)]*aSW.w;
    gl_Position=projectionMatrix*modelViewMatrix*(SK*vec4(position,1.));}`,
  fragmentShader:`#include <packing>
    void main(){gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}`})}

/* ---------------- pose: forward kinematics with rest-relative rotations, two-bone legs, FABRIK chains ---------------- */
const _a1=new V3(),_a2=new V3(),_a3=new V3(),_a4=new V3(),_qa=new Q4(),_qb=new Q4(),_m4=new T.M4(),_sV=new V3();
function Pose(R,s){this.R=R;this.s=s;const n=R.B.length;this.H=[];this.Q=[];for(let i=0;i<n;i++){this.H.push(new V3());this.Q.push(new Q4())}
  this.U={uB:{value:Array.from({length:NB},()=>new T.M4())},uWl:{value:new T.V4(0,-1e4,0,1)},uWm:{value:new T.V4(0,-1e4,0,.01)}}}
/* where bone i's head sits given its parent's pose */
Pose.prototype.fp=function(i){const b=this.R.B[i],p=b.p;if(p<0)return this.H[i];
  return this.H[i].copy(b.h).sub(this.R.B[p].h).multiplyScalar(this.s).applyQuaternion(this.Q[p]).add(this.H[p])};
Pose.prototype.root=function(i,pos,q){this.H[i].copy(pos);this.Q[i].copy(q)};
Pose.prototype.loc=function(i,lq){this.fp(i);const p=this.R.B[i].p;this.Q[i].copy(this.Q[p]);if(lq)this.Q[i].multiply(lq);return this};
/* point bone i along a world direction with the least twist from its parent */
Pose.prototype.aim=function(i,dir){this.fp(i);const p=this.R.B[i].p,pq=p<0?_qb.identity():this.Q[p];
  _a1.copy(this.R.B[i].dir).applyQuaternion(pq);_a2.copy(dir).normalize();_qa.setFromUnitVectors(_a1,_a2);this.Q[i].copy(_qa).multiply(pq);return this};
Pose.prototype.tip=function(i,o){const b=this.R.B[i];return(o||new V3()).copy(b.t).sub(b.h).multiplyScalar(this.s).applyQuaternion(this.Q[i]).add(this.H[i])};
/* a rest-pose point carried by bone i */
Pose.prototype.pt=function(i,rp,o){const b=this.R.B[i];return(o||new V3()).copy(rp).sub(b.h).multiplyScalar(this.s).applyQuaternion(this.Q[i]).add(this.H[i])};
Pose.prototype.upload=function(){const B=this.R.B,M=this.U.uB.value,s=this.s;_sV.set(s,s,s);
  for(let i=0;i<B.length;i++){const m=M[i];m.compose(this.H[i],this.Q[i],_sV);_a1.copy(B[i].h).multiplyScalar(s).applyQuaternion(this.Q[i]);
    m.elements[12]=this.H[i].x-_a1.x;m.elements[13]=this.H[i].y-_a1.y;m.elements[14]=this.H[i].z-_a1.z}};
/* two-bone leg: u (hip→knee), l (knee→ankle), c (ankle→foot). F = foot on the ground, cd = direction ankle→foot,
   pole = which way the middle joint points */
Pose.prototype.leg=function(u,l,c,F,cd,pole){const s=this.s,B=this.R.B,Lu=B[u].len*s,Ll=B[l].len*s,Lc=B[c].len*s;
  const A=this.fp(u),K=_a3.copy(F).addScaledVector(cd,-Lc),d=_a1.subVectors(K,A);let dist=d.length();
  const dc=cl(dist,Math.abs(Lu-Ll)+1e-3,(Lu+Ll)*.999);d.multiplyScalar(1/Math.max(dist,1e-6));K.copy(A).addScaledVector(d,dc);dist=dc;
  const a=(Lu*Lu-Ll*Ll+dist*dist)/(2*dist),h=Math.sqrt(Math.max(0,Lu*Lu-a*a));
  const pv=_a2.copy(pole).addScaledVector(d,-pole.dot(d));if(pv.lengthSq()<1e-8)pv.set(0,0,1);pv.normalize();
  const J=_a4.copy(A).addScaledVector(d,a).addScaledVector(pv,h);
  this.aim(u,_v.subVectors(J,A));this.aim(l,_v.subVectors(K,this.fp(l)));this.aim(c,_v.copy(cd));return this};
/* FABRIK through a chain of bones ids[] from its fixed base to target T; P keeps the joints between frames */
Pose.prototype.chain=function(ids,T0,P,prior,it){const s=this.s,B=this.R.B,n=ids.length;
  const base=this.fp(ids[0]).clone();
  if(!P.length){for(let k=0;k<=n;k++)P.push(new V3());let acc=base.clone();P[0].copy(base);
    for(let k=0;k<n;k++){const dv=_v.copy(B[ids[k]].dir).applyQuaternion(this.Q[B[ids[0]].p]);acc.addScaledVector(dv,B[ids[k]].len*s);P[k+1].copy(acc)}}
  if(prior)for(let k=1;k<n;k++)P[k].lerp(prior[k],prior.w||.2);
  for(let r=0;r<(it||5);r++){P[n].copy(T0);for(let k=n-1;k>=0;k--){const L=B[ids[k]].len*s;_v.subVectors(P[k],P[k+1]);const l=_v.length()||1;P[k].copy(P[k+1]).addScaledVector(_v,L/l)}
    P[0].copy(base);for(let k=0;k<n;k++){const L=B[ids[k]].len*s;_v.subVectors(P[k+1],P[k]);const l=_v.length()||1;P[k+1].copy(P[k]).addScaledVector(_v,L/l)}}
  for(let k=0;k<n;k++)this.aim(ids[k],_v2.subVectors(P[k+1],P[k]));return this};
/* a rotation whose forward is f and up is near u, relative to the rest forward f0 / up (0,1,0) */
const _mb=new T.M4(),_mc=new T.M4();
function qLook(f,u,f0,o){const z=_a1.copy(f).normalize(),x=_a2.crossVectors(u,z);if(x.lengthSq()<1e-8)x.set(1,0,0);x.normalize();const y=_a3.crossVectors(z,x);
  _mb.makeBasis(x,y,z);const z0=_a4.copy(f0).normalize(),x0=_v.crossVectors(_yAx,z0).normalize(),y0=_v2.crossVectors(z0,x0);_mc.makeBasis(x0,y0,z0).transpose();
  return(o||new Q4()).setFromRotationMatrix(_mb.multiply(_mc))}
