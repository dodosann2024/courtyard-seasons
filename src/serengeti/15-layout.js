/* ---------------- where things stand (island metres; +x right, +z toward the default view) ----------------
   ~65% open grass, ~15% open woodland on the left, ~10% water, ~10% the rocky kopje on the right. */
const TREES=[
  {k:"acacia",x:-14.2,z:-1.2,h:7.4,r:6.4,s:3},
  {k:"acacia",x:-8.4,z:-9.6,h:5.6,r:4.4,s:5},
  {k:"acacia",x:-18.6,z:6.8,h:4.8,r:3.6,s:7},
  {k:"acacia",x:4.6,z:-13.4,h:4.2,r:3.2,s:9},
  {k:"acacia",x:-11.5,z:9.4,h:3.2,r:2.4,s:13},
  {k:"baobab",x:12.6,z:-10.8,h:9.6,r:5.2,s:21}];
const SHRUBS=[[-16.5,-6.5,1.2],[-10.5,-3.2,.9],[-6.6,-13.2,1.1],[-19.2,1.4,.8],[-3.2,-15.8,.8],[9.4,-6.2,.9],[16.6,-6.8,.8],[18.8,6.4,.7],[-13.6,13.2,.9],[7.6,12.6,.6],[-21,-3,.7],[1.5,-9.5,.6],
  /* bushes rooted round the pride rock's foot, clear of the way up its back */
  ...[[2,-4.1,.58],[6.3,-3.3,.5],[-1.9,-3.1,.5],[3.4,4.6,.45],[-1.1,4.3,.42]].map(([s,u,r])=>[...prW(s,u),r])];
/* the termite mound [x,z,height,kind]: one tall standing mound with its chimneys (kind 0) */
const TERMITE=[[-4.6,-6.4,2.1,0]];
/* a wildebeest the lions killed a season ago, picked clean and bleaching: [x,z,yaw] */
const CARCASS=[.6,-4.7,.7];
/* last season's fires: [x,z,radius] of the burnt ground; none this year, so the plain stands as one unbroken sward */
const BURNS=[];
/* burrows [x,z,yaw]: none, their dark mouths read as holes in the plain */
const BURROWS=[];
/* lone granite boulders out on the plain, the size of a hut: [x,z,rx,ry,rz,yaw,crown,lift] (crown flattens the top above that
   height in the boulder's own radii, lift sets one onto another). The first NKOP are the kopje's corestones round the pride
   rock, laid in its frame (s along, u across, in metres, prW): a pile on the far side that the sheeted slab juts out of, a
   stone balanced on the pile's crown and another stacked on its neighbour, one split down a joint, the wedge under the
   overhang the slab rests on (in the leaning pillar's place: the pillar keeps its footprint but is not drawn), a flat-topped one by the nose and one in front of the ledge;
   none on the lions' ways up (the slab's tail at s 0, the ledge's root) or by their beds */
const NKOP=10;
const BOULD=[...[[1.5,-2.85,1.6,1.3,1.35,.3,0,0],[3.45,-2.6,1.1,.95,1,1.1,.55,0],[1.85,-2.85,.55,.48,.5,2,0,1],[-.75,-2.4,.8,.66,.75,.6,0,0],
  [3,-.4,.9,1.05,.85,.9,0,0],[5.4,-2,.75,.6,.65,2.4,0,0],[3.55,-2.65,.6,.5,.55,.5,0,1],[2.75,3.5,.55,.42,.5,1.7,.3,0],
  [4.6,-3.45,.7,.58,.62,.2,0,0],[.1,-3.75,.75,.58,.66,1.3,0,0]].map(([s,u,...b])=>[...prW(s,u),...b]),
  [-20.6,-8.6,1.7,1.35,1.45,.4],[6.4,-16.2,1.3,1.05,1.15,2.2]];
/* the blocks split down a joint into two halves with a crevice between: {index:[angle of the joint in the block's frame, gap]} */
const KSPLIT={3:[.5,.08]};
/* the pride rock, in its frame (PR, 10-terrain.js), laid out at full size and scaled by PRV, PRL and PRB: s metres along its heading, u across, a turned from the heading toward n.
   slab: a bedded plate whose top climbs from the ground to h metres over its length l, l0..l1 wide, t0..t1 thick; its
   underside lies in the ground up to the fraction c0 of its length and sweeps up under the overhang by c1; lip turns its
   tip up. The main slab is the promontory the male stands out on; the low one beside it toward the view is the lioness's
   ledge. blk: a block of the same rock l long, w wide, h high, tipped by tl; the three big ones are the mass the slab
   springs from, the small ones fell off its edges. pil: the leaning pillar under the overhang, from its foot to the slab */
const PRS=[
  {k:"slab",s:0,u:0,a:0,l:9.4,h:4.7,l0:3.8,l1:3,t0:1.7,t1:.48,c0:.36,c1:.56,lip:.22,sd:1},
  {k:"slab",s:1.3,u:2.7,a:.22,l:5,h:1.85,l0:2.9,l1:2.6,t0:1.1,t1:.5,c0:.5,c1:.74,lip:.08,sd:2},
  {k:"blk",s:1.8,u:-2.45,a:.3,l:3.2,w:2.3,h:2.5,tl:.08,sd:3},{k:"blk",s:4.1,u:-2.05,a:-.25,l:2.3,w:1.9,h:2.1,tl:-.1,sd:4},
  {k:"blk",s:-.5,u:-2.1,a:.7,l:1.7,w:1.4,h:1.25,tl:.15,sd:5},
  {k:"pil",s:6.9,u:-.55,s1:5.3,u1:-.25,w:1,d:1.2,sd:6},
  {k:"blk",s:7.6,u:3.2,a:.9,l:1.15,w:.85,h:.62,tl:.32,sd:7},{k:"blk",s:7.3,u:-2.35,a:2.1,l:.95,w:.7,h:.55,tl:-.28,sd:8},
  {k:"blk",s:5.6,u:4.1,a:.4,l:.75,w:.6,h:.42,tl:.2,sd:9},{k:"blk",s:9.2,u:-2.6,a:1.7,l:.62,w:.5,h:.36,tl:-.35,sd:10},
  {k:"blk",s:-.7,u:3.2,a:2.6,l:.8,w:.65,h:.45,tl:.25,sd:11},
  /* slabs fallen from the nose and the flank, lying tilted at the foot */
  {k:"blk",s:10.9,u:.9,a:1.25,l:1.9,w:1.3,h:.5,tl:.22,sd:12},{k:"blk",s:9.7,u:2.7,a:.45,l:1.4,w:1,h:.38,tl:-.26,sd:13}];
for(const p of PRS){for(const k of["s","l","s1"])if(p[k]!=null)p[k]*=PRL;for(const k of["u","l0","l1","w","d","u1"])if(p[k]!=null)p[k]*=PRB;
  for(const k of["h","t0","t1","lip"])if(p[k]!=null)p[k]*=PRV;if(p.tl!=null)p.tl*=PRV/PRL}
/* a piece's heading, and its point at fraction t along it, in island x,z */
const prH=p=>{const c=Math.cos(p.a||0),s=Math.sin(p.a||0);return[PR.dx*c+PR.nx*s,PR.dz*c+PR.nz*s]};
const prAt=(p,t,u)=>{const[o0,o1]=prW(p.s,p.u),[hx,hz]=prH(p),L=p.l||0;return[o0+hx*L*t+hz*(u||0),o1+hz*L*t-hx*(u||0)]};
/* a slab's top at fraction t along it: up from the ground at its root, easing level over its last fifth where the lions lie,
   the lip turned up */
const prTop=(p,t)=>gH(...prW(p.s,p.u))+.1+p.h*(1-Math.pow(1-Math.min(1,t/.8),1.7))+p.lip*ss(.92,1,t);
/* where each piece meets the ground, as boulder-like ellipses [x,z,rx,ry,rz,yaw] */
const PRF=PRS.map(p=>{const[hx,hz]=prH(p),yaw=Math.atan2(-hz,hx);
  if(p.k==="slab"){const[x,z]=prAt(p,p.c0*.5,0);return[x,z,p.l*p.c0*.55,p.h,p.l0*.48,yaw]}
  if(p.k==="pil"){const[x,z]=prW(p.s,p.u);return[x,z,p.d*.55,1,p.w*.55,yaw]}
  const[x,z]=prW(p.s,p.u);return[x,z,p.l*.5,p.h,p.w*.5,yaw]});
/* inside a boulder's or the pride rock's footprint (m: metres of margin, negative to let grass and shrubs crowd its foot) */
const inBould=(x,z,m)=>BOULD.concat(PRF).some(([bx,bz,rx,,rz,yaw])=>{const dx=x-bx,dz=z-bz,c=Math.cos(yaw),s=Math.sin(yaw),u=dx*c-dz*s,v=dx*s+dz*c;
  return(u/(rx+m))**2+(v/(rz+m))**2<1});
const TREE_EXCL=[...TREES.map(t=>[t.x,t.z,t.k==="baobab"?2.4:.5]),...TERMITE.map(([x,z,r,k])=>[x,z,r*(k===1?.85:.6)]),[CARCASS[0],CARCASS[1],.9],...BURROWS.map(([x,z])=>[x,z,.55]),...BOULD.slice(NKOP).map(b=>[b[0],b[1],Math.max(b[2],b[4])*.72])];
/* where the lions rest, head up the rock the way it points: the male up on the promontory's top, the lioness below him on the
   low ledge; each body, head to tail, lies a hand's breadth or more inside the stone's edges, and each bed is far enough in for
   a lion's walking room (.55 m), so it gets up and walks off by the way it came rather than stopping at an edge; and a third
   place halfway up the slab */
const LION_BEDS=[[PRS[0],.625,.1,-.2],[PRS[1],.45,.2,-.1],[PRS[0],.5,0,0]].map(([p,t,u,d])=>{const[hx,hz]=prH(p);return[...prAt(p,t,u),Math.atan2(hx,hz)+d]});
