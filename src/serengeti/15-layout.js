/* ---------------- where things stand (island metres; +x right, +z toward the default view) ----------------
   ~65% open grass, ~15% open woodland on the left, ~10% water, ~10% the rocky kopje on the right. */
const TREES=[
  {k:"acacia",x:-14.2,z:-1.2,h:7.4,r:6.4,s:3},
  {k:"acacia",x:-8.4,z:-9.6,h:5.6,r:4.4,s:5},
  {k:"acacia",x:-18.6,z:6.8,h:4.8,r:3.6,s:7},
  {k:"acacia",x:4.6,z:-13.4,h:4.2,r:3.2,s:9},
  {k:"acacia",x:-11.5,z:9.4,h:3.2,r:2.4,s:13},
  {k:"baobab",x:12.6,z:-10.8,h:9.6,r:5.2,s:21}];
const SHRUBS=[[-16.5,-6.5,1.2],[-10.5,-3.2,.9],[-6.6,-13.2,1.1],[-19.2,1.4,.8],[-3.2,-15.8,.8],[9.4,-6.2,.9],[16.6,-6.8,.8],[18.8,6.4,.7],[-13.6,13.2,.9],[7.6,12.6,.6],[-21,-3,.7],[1.5,-9.5,.6]];
const TERMITE=[[-4.6,-6.4,2.1],[10.4,9.6,1.3]];
/* the kopje's boulders: granite worn round and split; the flat slabs between them are part of the ground (the lions' beds) */
const BOULD=[[16.2,-1.4,1.9,1.4,1.5,.3],[17.9,1.6,1.4,1.1,1.2,1.1],[13.2,-1.8,1.1,.8,1,2],[12.2,5.4,1.2,1,.9,.5],[15.8,5.6,.9,.7,.8,2.4],
  [18.6,-3.8,1.,.8,.9,1.2],[11,1.6,.7,.5,.6,.2],[14.6,8.4,.8,.6,.7,2.9],[19.4,4,.8,.6,.7,.9],[9.8,-3.6,.6,.45,.55,1.7],[-20.6,-8.6,.7,.5,.6,.4],[6.4,-16.2,.6,.4,.5,2.2]];
const TREE_EXCL=[...TREES.map(t=>[t.x,t.z,t.k==="baobab"?2.4:.5]),...TERMITE.map(([x,z,r])=>[x,z,r*.6]),...BOULD.map(b=>[b[0],b[1],Math.max(b[2],b[4])*.85])];
/* where the lions rest: the flat tops of the kopje, each with the heading that keeps two lions side by side, looking west to the water */
const LION_BEDS=[[14.4,1.8,-1.15],[15.2,3.6,-1.15],[13.4,4.2,-1.4]];
