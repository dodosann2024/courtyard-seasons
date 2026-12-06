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
  /* bushes rooted in the kopje's gaps */
  [17,-2.5,.6],[13.75,-1.5,.6],[18.5,3.5,.5],[11.5,.5,.5],[19.25,.25,.5]];
/* termite mounds [x,z,height,kind]: 0 a standing mound with its chimneys, 1 an old one slumped and broken open, 2 a young one */
const TERMITE=[[-4.6,-6.4,2.1,0],[10.4,9.6,1.3,0],[-1.6,-13.6,1.1,1],[-17.6,-12.2,.7,2],[3.4,14.4,.6,2]];
/* a wildebeest the lions killed a season ago, picked clean and bleaching: [x,z,yaw] */
const CARCASS=[.6,-4.7,.7];
/* last season's fires: [x,z,radius] of the burnt ground, the ash already pricked with green */
const BURNS=[[-9.2,12.4,2.7],[6.2,-10.2,2.4]];
/* burrows [x,z,yaw]: an aardvark's dug into the old mound's flank, warthogs' in the open */
const BURROWS=[[-.5,-12.9,.9],[-6.6,-5.2,2.3],[-12.8,6.1,-.6],[14.8,9.6,3.6]];
/* the kopje: a pile of granite boulders worn round, sitting straight on the grass. [x,z,rx,ry,rz,yaw,crown,lift]: crown flattens
   the top above that height (in the boulder's own radii) into a sheeted slab, lift raises a boulder onto the ones below it.
   The low slabs step up to the two broad ledges the lions lie on; the round tors behind and the one perched on top give the
   outline. The last two are lone boulders out on the plain. */
const NKOP=13;
const BOULD=[[14.5,1.1,2.4,1.05,1.85,.35,.42],[16.6,3.5,1.85,.85,1.55,1.5,.4],[12.6,3.7,1.5,.6,1.25,2.3,.35],[11.3,2.0,.8,.42,.7,.6,.3],
  [17.4,-.2,1.9,1.75,1.6,.9],[15.3,-1.3,1.4,1.2,1.2,2.6],[18.9,1.9,1.4,1.35,1.3,.4],[12.8,-.3,1.0,.8,.95,1.9],
  [14.9,5.2,.85,.5,.75,2.8,.35],[18.2,4.9,.9,.75,.8,1.],[18.6,-2.3,.95,.85,.9,2.],[16.3,-.6,.9,.85,.85,1.2,0,1.55],[10.6,-1.6,.55,.4,.5,1.7],
  [-20.6,-8.6,.7,.5,.6,.4],[6.4,-16.2,.6,.4,.5,2.2]];
/* inside a boulder's footprint (m: metres of margin, negative to let grass and shrubs crowd its foot) */
const inBould=(x,z,m)=>BOULD.some(([bx,bz,rx,,rz,yaw])=>{const dx=x-bx,dz=z-bz,c=Math.cos(yaw),s=Math.sin(yaw),u=dx*c-dz*s,v=dx*s+dz*c;
  return(u/(rx+m))**2+(v/(rz+m))**2<1});
const TREE_EXCL=[...TREES.map(t=>[t.x,t.z,t.k==="baobab"?2.4:.5]),...TERMITE.map(([x,z,r,k])=>[x,z,r*(k===1?.85:.6)]),[CARCASS[0],CARCASS[1],.9],...BURROWS.map(([x,z])=>[x,z,.55]),...BOULD.slice(NKOP).map(b=>[b[0],b[1],Math.max(b[2],b[4])*.85])];
/* where the lions rest: the tops of the two broad ledges and the low slab, each heading looking west toward the water */
const LION_BEDS=[[14.6,1.1,-1.2],[16.7,3.5,-1.05],[12.7,3.7,-1.4]];
