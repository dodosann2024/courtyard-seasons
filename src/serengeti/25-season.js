/* ---------------- seasons: the East African rains, not four temperate seasons ----------------
   The site's four season buttons read here as 短雨 short rains (Nov–Dec: the grass flushes green, flowers come out),
   长雨 long rains (Mar–May: tall green grass, the pond full), 旱季 dry season (Jun–Oct: olive grass with gold tips, the water drawing back)
   and 深旱 late dry (straw and gold, grazed short and thin, dust in the air, cracked mud round a shrunken pond). Every quantity
   eases over ten seconds or so, so a change of season is a continuous turn of colour, height and water level, never a cut. */
/* g green, h height, fl flowers, wl water level, lf leaves, td gold on the tips, sp share of tufts grazed away, du dust in the air */
const SEAT=[{g:.8,h:.84,fl:.85,wl:.62,lf:.9,td:.08,sp:0,du:0},{g:1,h:1,fl:.45,wl:1,lf:1,td:0,sp:0,du:0},
  {g:.5,h:.94,fl:.06,wl:.4,lf:.62,td:.8,sp:.05,du:.3},{g:.04,h:.64,fl:0,wl:0,lf:.2,td:1,sp:.32,du:1}];
const SEA={...SEAT[2],set:false};
function seasonUpdate(dt){const T=SEAT[cl(Ct.season|0,0,3)]||SEAT[2],k=!SEA.set||dt<=0?1:ease(.3,dt);SEA.set=true;
  for(const q of["g","h","fl","wl","lf","td","sp","du"])SEA[q]+=(T[q]-SEA[q])*k;
  /* a long shower greens the grass a little and raises the pond, whatever the season */
  const wetB=.25*WX.wet;SEA.gE=Math.min(1,SEA.g+wetB*(1-SEA.g));
  POND.wy=mix(POND.wDry,POND.wWet,Math.min(1,SEA.wl+.35*WX.wet));
  terU.uGreen.value=SEA.gE;terU.uWet.value=Math.max(WX.wet,.3*SEA.wl);terU.uWL.value=POND.wy;SEADU=SEA.du*(1-WX.wet)}
/* wind: a prevailing easterly that swings slowly, with gust fronts running across the grass */
const WIND={a:2.6,x:Math.cos(2.6),z:Math.sin(2.6),ph:0,gt:0,d:.35};
function windUpdate(dt){WIND.d+=(st.wn-WIND.d)*Math.min(1,dt*.5);WIND.ph+=dt*(.01+.03*WIND.d);
  WIND.a=2.6+.35*Math.sin(WIND.ph*1.3)+.18*Math.sin(WIND.ph*3.1+1);WIND.x=Math.cos(WIND.a);WIND.z=Math.sin(WIND.a);WIND.gt+=dt*(.6+1.6*WIND.d)}
UPD.push(dt=>{seasonUpdate(dt);windUpdate(dt)});
