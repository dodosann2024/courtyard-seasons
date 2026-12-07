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
  [16.9,-1.6,.58],[17.1,2.2,.5],[19.2,.9,.5],[16.5,4.4,.45],[12.8,2.1,.45]];
/* the termite mound [x,z,height,kind]: one tall standing mound with its chimneys (kind 0) */
const TERMITE=[[-4.6,-6.4,2.1,0]];
/* a wildebeest the lions killed a season ago, picked clean and bleaching: [x,z,yaw] */
const CARCASS=[.6,-4.7,.7];
/* last season's fires: [x,z,radius] of the burnt ground, the ash already pricked with green */
const BURNS=[[-9.2,12.4,2.7],[6.2,-10.2,2.4]];
/* burrows [x,z,yaw]: an aardvark's dug into the mound's flank, warthogs' in the open */
const BURROWS=[[-3.54,-5.41,.75],[-6.6,-5.2,2.3],[-12.8,6.1,-.6],[14.8,9.6,3.6]];
/* the kopje: a pile of granite boulders worn round, sitting straight on the grass. [x,z,rx,ry,rz,yaw,crown,lift]: crown flattens
   the top above that height (in the boulder's own radii) into a sheeted slab, lift raises a boulder onto the ones below it.
   The low slabs step up to the two broad ledges the lions lie on; behind them three massive tors rise three to four metres,
   the tallest split down a joint with a capstone balanced across it. Few stones, all big. The last two are lone boulders out
   on the plain, the size of a hut. */
const NKOP=10;
const BOULD=[[14.63,1.39,1.82,.86,1.41,.35,.42],[16.06,3.02,1.41,.7,1.18,1.5,.4],[13.34,3.16,1.14,.49,.95,2.3,.35],
  [17.55,.2,2.05,2.5,1.7,.9],[15.6,-1.05,1.4,1.7,1.15,2.6],[18.8,2.35,1.55,2.05,1.35,.4],
  [14.9,4.25,.75,.45,.62,2.8,.35],[17.35,4.35,.85,.8,.75,1],[17.9,-1.75,.8,.85,.75,2],[17.75,.5,1.25,.95,1.05,2.1,0,1],
  [-20.6,-8.6,1.7,1.35,1.45,.4],[6.4,-16.2,1.3,1.05,1.15,2.2]];
/* the blocks split down a joint into two halves with a crevice between: {index:[angle of the joint in the block's frame, gap]} */
const KSPLIT={3:[0,.16],5:[1.57,.13]};
/* inside a boulder's footprint (m: metres of margin, negative to let grass and shrubs crowd its foot) */
const inBould=(x,z,m)=>BOULD.some(([bx,bz,rx,,rz,yaw])=>{const dx=x-bx,dz=z-bz,c=Math.cos(yaw),s=Math.sin(yaw),u=dx*c-dz*s,v=dx*s+dz*c;
  return(u/(rx+m))**2+(v/(rz+m))**2<1});
const TREE_EXCL=[...TREES.map(t=>[t.x,t.z,t.k==="baobab"?2.4:.5]),...TERMITE.map(([x,z,r,k])=>[x,z,r*(k===1?.85:.6)]),[CARCASS[0],CARCASS[1],.9],...BURROWS.map(([x,z])=>[x,z,.55]),...BOULD.slice(NKOP).map(b=>[b[0],b[1],Math.max(b[2],b[4])*.72])];
/* where the lions rest: the tops of the two broad ledges and the low slab, each heading looking west toward the water */
const LION_BEDS=[[14.7,1.39,-1.2],[16.12,3.02,-1.05],[13.4,3.16,-1.4]];
