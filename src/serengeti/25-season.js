/* ---------------- seasons: the East African rains, not four temperate seasons ----------------
   The site's four season buttons read here as 短雨 short rains (Nov–Dec: the grass flushes green, flowers come out),
   长雨 long rains (Mar–May: tall green grass, the pond full), 旱季 dry season (Jun–Oct: golden grass, the water drawing back)
   and 深旱 late dry (brown, grazed short, cracked mud round a shrunken pond). Every quantity eases over half a minute or so,
   so a change of season is a continuous turn of colour, height and water level, never a cut. */
const SEAT=[{g:.78,h:.82,fl:.85,wl:.62,lf:.85},{g:1,h:1,fl:.45,wl:1,lf:1},{g:.22,h:.92,fl:.08,wl:.38,lf:.55},{g:0,h:.62,fl:0,wl:0,lf:.18}];
const SEA={g:.22,h:.92,fl:.08,wl:.38,lf:.55,set:false};
function seasonUpdate(dt){const T=SEAT[cl(Ct.season|0,0,3)]||SEAT[2],k=!SEA.set||dt<=0?1:ease(.07,dt);SEA.set=true;
  for(const q of["g","h","fl","wl","lf"])SEA[q]+=(T[q]-SEA[q])*k;
  /* a long shower greens the grass a little and raises the pond, whatever the season */
  const wetB=.25*WX.wet;SEA.gE=Math.min(1,SEA.g+wetB*(1-SEA.g));
  POND.wy=mix(POND.wDry,POND.wWet,Math.min(1,SEA.wl+.35*WX.wet));
  terU.uGreen.value=SEA.gE;terU.uWet.value=Math.max(WX.wet,.3*SEA.wl);terU.uWL.value=POND.wy}
/* wind: a prevailing easterly that swings slowly, with gust fronts running across the grass */
const WIND={a:2.6,x:Math.cos(2.6),z:Math.sin(2.6),ph:0,gt:0,d:.35};
function windUpdate(dt){WIND.d+=(st.wn-WIND.d)*Math.min(1,dt*.5);WIND.ph+=dt*(.01+.03*WIND.d);
  WIND.a=2.6+.35*Math.sin(WIND.ph*1.3)+.18*Math.sin(WIND.ph*3.1+1);WIND.x=Math.cos(WIND.a);WIND.z=Math.sin(WIND.a);WIND.gt+=dt*(.6+1.6*WIND.d)}
UPD.push(dt=>{seasonUpdate(dt);windUpdate(dt)});
