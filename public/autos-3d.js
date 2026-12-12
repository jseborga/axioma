/* ===========================================================
   THE FINAL TEST · Turbo Neón · autos en 3D low-poly
   -----------------------------------------------------------
   Cada auto es un modelo 3D pequeño (casco por secciones, cabina,
   ruedas cilíndricas, alerones, luces) que se dibuja en un lienzo
   2D con perspectiva, sombreado plano y brillo, como los arcades
   3D de los 90. Se pre-dibuja en varios ángulos para la carrera y
   se dibuja en vivo en el garaje (gira con el dedo).
     AxAuto3D.sprite(g,w,h,id,color,yaw,neon,texto) → meta
     AxAuto3D.vista(g,id,opciones)
   =========================================================== */
(function(){
"use strict";

/* ---------- utilidades ---------- */
function hx(h){var x=parseInt(String(h).slice(1),16);return [(x>>16)&255,(x>>8)&255,x&255];}
function css(c,a){return a==null?"rgb("+(c[0]|0)+","+(c[1]|0)+","+(c[2]|0)+")":"rgba("+(c[0]|0)+","+(c[1]|0)+","+(c[2]|0)+","+a+")";}
function tono(c,s){if(s<=1)return [c[0]*s,c[1]*s,c[2]*s];var t=Math.min(1,s-1);return [c[0]+(255-c[0])*t,c[1]+(255-c[1])*t,c[2]+(255-c[2])*t];}
function mezcla(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}
function norm(v){var l=Math.sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];}
function newell(p){var n=[0,0,0];for(var i=0;i<p.length;i++){var a=p[i],b=p[(i+1)%p.length];n[0]+=(a[1]-b[1])*(a[2]+b[2]);n[1]+=(a[2]-b[2])*(a[0]+b[0]);n[2]+=(a[0]-b[0])*(a[1]+b[1]);}return n;}
function centro(p){var c=[0,0,0];for(var i=0;i<p.length;i++){c[0]+=p[i][0];c[1]+=p[i][1];c[2]+=p[i][2];}return [c[0]/p.length,c[1]/p.length,c[2]/p.length];}
function lerp(a,b,t){return a+(b-a)*t;}
function suave(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);}

/* ---------- construcción de mallas ---------- */
function cara(M,p,mat,ctr,extra){
  var n=newell(p);if(Math.abs(n[0])+Math.abs(n[1])+Math.abs(n[2])<1e-7)return null;
  var c=centro(p);if((c[0]-ctr[0])*n[0]+(c[1]-ctr[1])*n[1]+(c[2]-ctr[2])*n[2]<0)p=p.slice().reverse();
  var f={p:p,m:mat,dec:[]};if(extra)for(var k in extra)f[k]=extra[k];M.push(f);return f;
}
function caja(M,x0,x1,y0,y1,z0,z1,mat,extra){
  var c=[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],v=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
  var out=[];[[0,1,2,3],[4,5,6,7],[0,1,5,4],[3,2,6,7],[0,3,7,4],[1,2,6,5]].forEach(function(f){out.push(cara(M,f.map(function(i){return v[i];}),mat,c,extra));});return out;
}
/* barra de sección cuadrada entre dos puntos */
function barra(M,a,b,t,mat){
  var d=norm([b[0]-a[0],b[1]-a[1],b[2]-a[2]]),up=Math.abs(d[1])>.9?[1,0,0]:[0,1,0];
  var u=norm([d[1]*up[2]-d[2]*up[1],d[2]*up[0]-d[0]*up[2],d[0]*up[1]-d[1]*up[0]]),v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]];
  function q(p,s1,s2){return [p[0]+(u[0]*s1+v[0]*s2)*t,p[1]+(u[1]*s1+v[1]*s2)*t,p[2]+(u[2]*s1+v[2]*s2)*t];}
  var A=[q(a,-1,-1),q(a,1,-1),q(a,1,1),q(a,-1,1)],B=[q(b,-1,-1),q(b,1,-1),q(b,1,1),q(b,-1,1)],c=centro([a,b]);
  for(var i=0;i<4;i++)cara(M,[A[i],A[(i+1)%4],B[(i+1)%4],B[i]],mat,c);
  cara(M,A,mat,c);cara(M,B,mat,c);
}
/* círculo como polígono en un plano: "z" (mira atrás/adelante) o "x" (mira a un lado) */
function circ(cx,cy,cz,r,plano,n,rz){n=n||14;var p=[];for(var i=0;i<n;i++){var a=i/n*Math.PI*2;
  if(plano==="z")p.push([cx+Math.cos(a)*r,cy+Math.sin(a)*(rz||r),cz]);else p.push([cx,cy+Math.sin(a)*r,cz+Math.cos(a)*r]);}return p;}
function quadZ(x0,x1,y0,y1,z){return [[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]];}

/* rueda: cilindro en el eje x; lado -1 = rueda izquierda (cara exterior en x-ancho/2) */
function rueda(M,x,y,z,r,w,lado,llanta,extra){
  var n=14,x0=x-w/2,x1=x+w/2,A=[],B=[],ctr=[x,y,z];
  for(var i=0;i<n;i++){var a=i/n*Math.PI*2;A.push([x0,y+Math.sin(a)*r,z+Math.cos(a)*r]);B.push([x1,y+Math.sin(a)*r,z+Math.cos(a)*r]);}
  for(i=0;i<n;i++)cara(M,[A[i],A[(i+1)%n],B[(i+1)%n],B[i]],"neumatico",ctr,extra);
  var xo=lado<0?x0:x1,fo=cara(M,lado<0?A:B,"flanco",ctr,extra);cara(M,lado<0?B:A,"neumatico",ctr,extra);
  if(!fo)return;
  if(llanta==="blanca"){fo.dec.push({p:circ(xo,y,z,r*.84,"x"),m:"blanco"});fo.dec.push({p:circ(xo,y,z,r*.68,"x"),m:"flanco"});fo.dec.push({p:circ(xo,y,z,r*.56,"x"),m:"cromo"});fo.dec.push({p:circ(xo,y,z,r*.16,"x",8),m:"llantaOsc"});return;}
  fo.dec.push({p:circ(xo,y,z,r*.68,"x"),m:llanta==="disco"?"llanta":"llantaOsc"});
  if(llanta==="disco"){for(var h=0;h<6;h++){var a2=h/6*Math.PI*2;fo.dec.push({p:circ(xo,y+Math.sin(a2)*r*.42,z+Math.cos(a2)*r*.42,r*.1,"x",8),m:"llantaOsc"});}}
  else{for(var s=0;s<5;s++){var b=s/5*Math.PI*2+.3,dy=Math.sin(b),dz=Math.cos(b),py=-dz,pz=dy,w1=r*.07,w2=r*.12;
    fo.dec.push({p:[[xo,y+dy*r*.14+py*w1,z+dz*r*.14+pz*w1],[xo,y+dy*r*.64+py*w2,z+dz*r*.64+pz*w2],[xo,y+dy*r*.64-py*w2,z+dz*r*.64-pz*w2],[xo,y+dy*r*.14-py*w1,z+dz*r*.14-pz*w1]],m:"llanta"});}}
  fo.dec.push({p:circ(xo,y,z,r*.17,"x",8),m:"llanta"});
}

/* ---------- los modelos ---------- */
var SPEC={
  rayo:   {L:4.3,hw:.95,c:.17,hr:.84,hf:.64,r:.33,tw:.3,ejes:[-1.35,1.32],cab:{a:-1.25,b:-.55,c:.3,d:1.02,h:1.2,w:.8,wt:.6},aleron:"ala",luces:"rect",escapes:4,llanta:"rayos"},
  toro:   {L:4.6,hw:1.0,c:.2,hr:.92,hf:.86,r:.36,tw:.34,ejes:[-1.45,1.5],cab:{a:-1.55,b:-.45,c:.32,d:.95,h:1.3,w:.8,wt:.64,pilar:true},rayas:true,aleron:"labio",luces:"rect",escapes:2,llanta:"disco"},
  duna:   {L:3.7,hw:.74,c:.42,hr:.88,hf:.78,r:.45,tw:.4,ejes:[-1.2,1.22],fuera:true,buggy:true,luces:"redondas",escapes:2,llanta:"disco"},
  clasico:{L:4.8,hw:.96,c:.18,hr:.84,hf:.8,r:.34,tw:.28,ejes:[-1.5,1.62],cab:{a:-1.25,b:-.72,c:.3,d:.9,h:1.32,w:.84,wt:.7,pilar:true},aleta:true,cromo:true,luces:"redondas",escapes:1,llanta:"blanca"},
  titan:  {L:4.5,hw:1.0,c:.36,hr:1.1,hf:1.04,r:.43,tw:.38,ejes:[-1.42,1.45],cab:{a:-2.12,b:-1.98,c:.45,d:1.05,h:1.88,w:.93,wt:.86},recto:true,repuesto:true,baca:true,luces:"rect",escapes:1,llanta:"disco"},
  flecha: {L:4.5,hw:.98,c:.14,hr:.72,hf:.48,r:.32,tw:.32,ejes:[-1.4,1.42],cab:{a:-.95,b:-.42,c:.25,d:1.08,h:1.05,w:.66,wt:.46},aleron:"ala",luces:"barra",acento:true,escapes:0,llanta:"rayos"},
  cuna:   {L:4.4,hw:1.0,c:.15,hr:.9,hf:.46,r:.34,tw:.34,ejes:[-1.38,1.4],cab:{a:-.82,b:-.42,c:.28,d:1.0,h:1.12,w:.72,wt:.56},persiana:true,aleron:"ala",luces:"rejilla",escapes:2,llanta:"disco"},
  formula:{L:4.6,hw:.62,c:.1,formula:true,luces:"lluvia",escapes:1,llanta:"rayos"},
  mini:   {L:3.5,hw:.86,c:.18,hr:.88,hf:.8,r:.3,tw:.26,ejes:[-1.12,1.15],cab:{a:-1.7,b:-1.56,c:.28,d:.88,h:1.5,w:.88,wt:.76},techo:true,luces:"redondas",escapes:1,llanta:"blanca"}
};

function construye(id){
  var s=SPEC[id]||SPEC.rayo, M=[], L2=s.L/2;
  if(s.formula)return formula(s);
  var ancho=function(t){var a=Math.abs(t);return s.hw*(1-(s.recto?.04:.1)*Math.pow(a,s.recto?8:5));};
  var alto=function(t){var y=s.hr+(s.hf-s.hr)*suave((t+.25)/1.15);var a=Math.abs(t);if(a>.86)y-=(s.recto?.03:.07)*(a-.86)/.14;return y;};
  var bajo=function(z){var y=s.c;if(!s.fuera)for(var i=0;i<2;i++){var d=Math.abs(z-s.ejes[i]),ra=s.r*1.16;if(d<ra)y=Math.max(y,s.r+Math.sqrt(ra*ra-d*d)*.92);}return Math.min(y,alto(z/L2)-.1);};
  var ytAt=function(z){return alto(z/L2);};
  /* casco */
  var zs=[-L2],N=16;for(var i=0;i<=N;i++)zs.push(-L2+.1+(s.L-.2)*i/N);zs.push(L2);
  var rings=zs.map(function(z,ix){var t=z/L2,end=ix===0||ix===zs.length-1,hw=ancho(t),yt=alto(t),yb=bajo(z);
    if(end){hw*=.9;yt-=.06;yb=Math.min(yb+.05,yt-.1);}
    var mid=Math.max(yb,s.c+(yt-s.c)*.42),up=yt-(yt-s.c)*.16,fin=(s.aleta&&t<-.2)?.07*suave((-t-.2)/.5):0;
    return [[-hw*.95,yb,z],[-hw,mid,z],[-hw*.97,up,z],[-hw*.8,yt+fin,z],[-hw*.17,yt,z],[hw*.17,yt,z],[hw*.8,yt+fin,z],[hw*.97,up,z],[hw,mid,z],[hw*.95,yb,z]];});
  var ctr=[0,(s.c+s.hr)/2,0];
  for(i=0;i<rings.length-1;i++)for(var j=0;j<9;j++){
    var mat="car",z0=rings[i][0][2];
    if(j===4&&s.rayas)mat="raya";
    if(s.persiana&&(j>=3&&j<=5)&&z0>-L2+.25&&z0<s.cab.a-.05)mat="persiana";
    cara(M,[rings[i][j],rings[i][j+1],rings[i+1][j+1],rings[i+1][j]],mat,ctr);}
  var atras=cara(M,rings[0],"car",ctr),frente=cara(M,rings[rings.length-1],"car",ctr);
  luces(atras,rings[0],s,-1);luces(frente,rings[rings.length-1],s,1);
  /* cabina */
  if(s.cab){var c=s.cab,cz=[c.a,c.b,c.c,c.d],cr=cz.map(function(z,k){var t=z/L2,hw=ancho(t),yb=ytAt(z)-.01,top=(k===0||k===3)?yb+.03:c.h,wb=hw*c.w,wt=(k===0||k===3)?wb:hw*c.wt;
      return [[-wb,yb,z],[-wt,top,z],[-wt*.22,top,z],[wt*.22,top,z],[wt,top,z],[wb,yb,z]];}),cc=[0,(ytAt(0)+c.h)/2,(c.a+c.d)/2];
    for(i=0;i<3;i++)for(j=0;j<5;j++){var lado=j===0||j===4,m2;
      if(i===1)m2=lado?"car":(s.techo?"techo":(j===2&&s.rayas?"raya":"car"));
      else m2=lado?"car":"vidrio";
      if(i===0&&!lado&&s.pilar&&j!==2)m2="vidrio";
      var f=cara(M,[cr[i][j],cr[i][j+1],cr[i+1][j+1],cr[i+1][j]],m2,cc);
      if(f&&lado&&!(i===0&&s.pilar)){var ce=centro(f.p);f.dec.push({p:f.p.map(function(p){var k2=i===1?.8:.7;return [ce[0]+(p[0]-ce[0])*k2,ce[1]+(p[1]-ce[1])*k2,ce[2]+(p[2]-ce[2])*k2];}),m:"vidrio"});}}
  }
  /* ruedas */
  var bias={bias:s.fuera?0:40};
  [s.ejes[0],s.ejes[1]].forEach(function(z){[-1,1].forEach(function(l){var x=s.fuera?l*(s.hw+s.tw/2+.03):l*(ancho(z/L2)-s.tw/2-.015);rueda(M,x,s.r,z,s.r,s.tw,l,s.llanta,bias);});});
  /* extras */
  var yr=ytAt(-L2+.2);
  if(s.aleron==="ala"){[-1,1].forEach(function(l){caja(M,l*s.hw*.6-.04,l*s.hw*.6+.04,yr-.02,yr+.22,-L2+.16,-L2+.3,"oscuro");});caja(M,-s.hw*1.0,s.hw*1.0,yr+.2,yr+.27,-L2+.02,-L2+.42,"car");
    [-1,1].forEach(function(l){caja(M,l*s.hw*1.0-.03,l*s.hw*1.0+.03,yr+.12,yr+.32,-L2+.0,-L2+.44,"oscuro");});}
  if(s.aleron==="labio")caja(M,-s.hw*.86,s.hw*.86,yr,yr+.07,-L2+.04,-L2+.22,"car");
  if(s.repuesto)repuesto(M,0,(s.c+s.hr)/2+.08,-L2,.32,.22);
  if(s.baca){var yh=s.cab.h;[-1,1].forEach(function(l){caja(M,l*s.hw*.74-.03,l*s.hw*.74+.03,yh,yh+.07,-1.8,.3,"oscuro");});for(var q=0;q<4;q++)caja(M,-s.hw*.74,s.hw*.74,yh+.07,yh+.1,-1.6+q*.55,-1.55+q*.55,"oscuro");}
  if(s.buggy)buggy(M,s,ytAt);
  return {M:M,s:s};
}
/* rueda de repuesto en el portón (cilindro en z) */
function repuesto(M,x,y,z0,r,w){var n=14,A=[],B=[],ctr=[x,y,z0-w/2];
  for(var i=0;i<n;i++){var a=i/n*Math.PI*2;A.push([x+Math.cos(a)*r,y+Math.sin(a)*r,z0]);B.push([x+Math.cos(a)*r,y+Math.sin(a)*r,z0-w]);}
  for(i=0;i<n;i++)cara(M,[A[i],A[(i+1)%n],B[(i+1)%n],B[i]],"neumatico",ctr);
  var f=cara(M,B,"flanco",ctr);if(f){f.dec.push({p:circ(x,y,z0-w,r*.66,"z"),m:"car"});f.dec.push({p:circ(x,y,z0-w,r*.22,"z",8),m:"cromo"});}}

function luces(f,ring,s,dir){
  if(!f)return;var z=ring[0][2],hw=ring[8][0],yb=ring[0][1],yt=ring[4][1],h=yt-yb,dec=f.dec;
  var y1=yb+h*.56,y2=yb+h*.8;
  if(dir>0){/* frente: faros y parrilla */
    dec.push({p:quadZ(-hw*.34,hw*.34,yb+h*.25,yb+h*.5,z),m:"negro"});
    if(s.luces==="redondas"||s.buggy){[-1,1].forEach(function(l){dec.push({p:circ(l*hw*.66,yb+h*.62,z,h*.14,"z"),m:"faro",tag:"faro"});});}
    else [-1,1].forEach(function(l){dec.push({p:quadZ(Math.min(l*hw*.88,l*hw*.48),Math.max(l*hw*.88,l*hw*.48),yb+h*.6,yb+h*.76,z),m:"faro",tag:"faro"});});
    dec.push({p:quadZ(-hw*.9,hw*.9,yb+h*.04,yb+h*.2,z),m:s.cromo?"cromo":"oscuro"});
    return;}
  /* parachoques */
  dec.push({p:quadZ(-hw*.9,hw*.9,yb+h*.03,yb+h*.3,z),m:s.cromo?"cromo":"oscuro"});
  if(s.luces==="rejilla"){dec.push({p:quadZ(-hw*.93,hw*.93,y1-h*.06,y2+h*.02,z),m:"negro"});
    [-1,1].forEach(function(l){dec.push({p:quadZ(Math.min(l*hw*.9,l*hw*.42),Math.max(l*hw*.9,l*hw*.42),y1,y2-h*.02,z),m:"luz",tag:"luz"});});
    for(var k=0;k<4;k++){var yy=y1+(y2-y1)*k/4;dec.push({p:quadZ(-hw*.9,hw*.9,yy,yy+h*.018,z),m:"negro"});}}
  else if(s.luces==="barra"){dec.push({p:quadZ(-hw*.9,hw*.9,y1+h*.04,y1+h*.15,z),m:"luz",tag:"luz"});dec.push({p:quadZ(-hw*.86,hw*.86,y1-h*.06,y1-h*.025,z),m:"acento"});}
  else if(s.luces==="redondas"){[-1,1].forEach(function(l){dec.push({p:circ(l*hw*.7,y1+h*.1,z,h*.13,"z"),m:"luz",tag:"luz"});dec.push({p:circ(l*hw*.42,y1+h*.1,z,h*.09,"z"),m:"luz"});});}
  else if(s.luces==="lluvia"){dec.push({p:quadZ(-.07,.07,yb+h*.35,yb+h*.6,z),m:"luz",tag:"luz"});}
  else{[-1,1].forEach(function(l){var a=l*hw*.9,b=l*hw*.5;dec.push({p:quadZ(Math.min(a,b),Math.max(a,b),y1,y2,z),m:"luz",tag:"luz"});
    dec.push({p:quadZ(Math.min(a,b)+hw*.04,Math.max(a,b)-hw*.04,y1+h*.07,y1+h*.1,z),m:"luzB"});});}
  /* matrícula */
  if(!s.buggy&&s.luces!=="lluvia")dec.push({p:quadZ(-.25,.25,yb+h*.33,yb+h*.5,z),m:"placa",texto:true});
  /* escapes */
  var xs={1:[hw*.55],2:[-hw*.5,hw*.5],4:[-hw*.58,-hw*.42,hw*.42,hw*.58]}[s.escapes]||[];
  xs.forEach(function(x){dec.push({p:circ(x,yb+h*.13,z,.06,"z",10),m:"cromo",tag:"escape"});dec.push({p:circ(x,yb+h*.13,z,.038,"z",8),m:"negro"});});
}

function buggy(M,s,ytAt){
  var y0=ytAt(0),c=[0,y0,0];
  /* asiento y motor */
  caja(M,-.3,.3,y0,y0+.35,-.5,-.15,"oscuro");caja(M,-.42,.42,y0,y0+.3,-1.6,-.85,"oscuro");
  for(var i=0;i<4;i++)caja(M,-.4,.4,y0+.3,y0+.33,-1.55+i*.18,-1.49+i*.18,"cromo");
  /* jaula */
  var t=.035,top=y0+.95,b=[[-.6,y0,-.4],[.6,y0,-.4],[-.5,top,-.25],[.5,top,-.25],[-.48,top,.35],[.48,top,.35],[-.66,y0,.9],[.66,y0,.9]];
  [[0,2],[1,3],[2,3],[2,4],[3,5],[4,5],[4,6],[5,7],[0,3]].forEach(function(p){barra(M,b[p[0]],b[p[1]],t,"barra");});
  barra(M,[-.25,y0+.2,-1.5],[-.35,y0+.4,-2.0],.035,"cromo");barra(M,[.25,y0+.2,-1.5],[.35,y0+.4,-2.0],.035,"cromo");
  M.push({esfera:true,c:[0,y0+.62,-.02],r:.2,m:"car"});
  /* parachoques tubular delantero */
  barra(M,[-.6,s.c+.15,1.95],[.6,s.c+.15,1.95],.035,"barra");
}

function formula(s){
  var M=[],L2=s.L/2;
  var ancho=function(t){if(t<-.82)return lerp(.42,.48,(t+1)/.18);if(t<-.62)return lerp(.48,.68,(t+.82)/.2);if(t<-.05)return .68;if(t<.2)return lerp(.68,.28,(t+.05)/.25);return lerp(.28,.12,(t-.2)/.8);};
  var alto=function(t){if(t<-.6)return .56;if(t<.0)return .55;if(t<.25)return lerp(.62,.55,(t)/.25);return lerp(.52,.3,(t-.25)/.75);};
  var zs=[-L2],N=24;for(var i=0;i<=N;i++)zs.push(-L2+.08+(s.L-.16)*i/N);zs.push(L2);
  var rings=zs.map(function(z,ix){var t=z/L2,end=ix===0||ix===zs.length-1,hw=ancho(t),yt=alto(t),yb=s.c+.05;if(end){hw*=.9;yt-=.04;}
    var mid=yb+(yt-yb)*.45,up=yt-(yt-yb)*.2;
    return [[-hw*.9,yb,z],[-hw,mid,z],[-hw*.94,up,z],[-hw*.7,yt,z],[-hw*.15,yt,z],[hw*.15,yt,z],[hw*.7,yt,z],[hw*.94,up,z],[hw,mid,z],[hw*.9,yb,z]];});
  var ctr=[0,.35,0];
  for(i=0;i<rings.length-1;i++)for(var j=0;j<9;j++)cara(M,[rings[i][j],rings[i][j+1],rings[i+1][j+1],rings[i+1][j]],j===4?"raya":"car",ctr);
  var atras=cara(M,rings[0],"oscuro",ctr);cara(M,rings[rings.length-1],"car",ctr);
  luces(atras,rings[0],s,-1);
  /* toma de aire / aleta tras el piloto */
  var cr=[[-.2,.55,-1.5],[-.05,.98,-.7],[.05,.98,-.7],[.2,.55,-1.5]],cr2=[[-.24,.55,-.25],[-.1,.98,-.3],[.1,.98,-.3],[.24,.55,-.25]],cc=[0,.7,-.8];
  for(j=0;j<3;j++)cara(M,[cr[j],cr[j+1],cr2[j+1],cr2[j]],j===1?"raya":"car",cc);
  cara(M,cr,"car",cc);cara(M,cr2,"negro",cc);
  /* cabina abierta y piloto */
  caja(M,-.22,.22,.555,.57,-.25,.55,"negro");
  M.push({esfera:true,c:[0,.74,.08],r:.17,m:"car"});
  /* alerones */
  caja(M,-.86,.86,1.0,1.08,-L2+.02,-L2+.36,"car");caja(M,-.86,.86,.86,.9,-L2+.06,-L2+.3,"oscuro");
  [-1,1].forEach(function(l){caja(M,l*.86-.025,l*.86+.025,.62,1.14,-L2-.02,-L2+.42,"oscuro");});
  caja(M,-.05,.05,.55,1.0,-L2+.1,-L2+.26,"oscuro");
  caja(M,-1.0,1.0,.1,.15,L2-.42,L2-.08,"car");[-1,1].forEach(function(l){caja(M,l*1.0-.025,l*1.0+.025,.08,.3,L2-.46,L2-.04,"oscuro");});
  /* ruedas descubiertas y brazos */
  [[-1.55,.37,.44,.98],[1.45,.33,.34,.92]].forEach(function(w){[-1,1].forEach(function(l){rueda(M,l*w[3],w[1],w[0],w[1],w[2],l,"rayos");
    barra(M,[l*.4,.3,w[0]],[l*(w[3]-w[2]/2),w[1],w[0]],.025,"oscuro");barra(M,[l*.4,.45,w[0]+.1],[l*(w[3]-w[2]/2),w[1]+.08,w[0]],.022,"oscuro");});});
  return {M:M,s:{L:s.L,hw:1.0,c:s.c,r:.37,luces:s.luces}};
}

var MALLAS={};
function malla(id){return MALLAS[id]||(MALLAS[id]=construye(id));}

/* ---------- materiales ---------- */
var BASE={oscuro:[30,31,37],negro:[10,10,13],cromo:[208,214,222],vidrio:[22,40,62],neumatico:[26,27,31],flanco:[20,21,24],llanta:[200,205,214],llantaOsc:[44,47,54],
  placa:[240,240,234],raya:[246,246,246],techo:[246,246,244],blanco:[246,246,240],barra:[40,42,48],persiana:[16,18,24]};
var EMI={luz:[255,30,52],luzB:[255,160,170],faro:[255,248,214]};
var BRILLO={car:1,raya:1,techo:1,cromo:1.4,vidrio:1.2,llanta:.9,persiana:.4};
var LUZ=norm([-.5,.82,-.55]);

/* ---------- dibujo ---------- */
function dibuja(g,id,o){
  var me=malla(id),M=me.M,s=me.s,col=hx(o.col||"#e8173a"),acento=hx(o.acento||o.neon||"#26e0ff");
  var cyw=Math.cos(o.yaw||0),syw=Math.sin(o.yaw||0),cp=Math.cos(o.pitch),sp=Math.sin(o.pitch),Dc=o.D||10,ty=o.ty==null?.5:o.ty,f=o.k*(Dc-2.2);
  var cam=[0,ty+Dc*sp,-Dc*cp];
  function Wt(p){return [p[0]*cyw+p[2]*syw,p[1],-p[0]*syw+p[2]*cyw];}
  function Pj(q){var y=q[1]-ty,z=q[2],y2=y*cp+z*sp,d=-y*sp+z*cp+Dc;return [o.cx+f*q[0]/d,o.cy-f*y2/d,d];}
  var meta={luces:[],escapes:[],ruedas:[]};
  /* sombra y neón en el suelo */
  var hwS=s.hw+.12,L2=s.L/2+.1,fp=[[-hwS,0,-L2],[hwS,0,-L2],[hwS,0,L2],[-hwS,0,L2]].map(function(p){return Pj(Wt(p));});
  var mnx=1e9,mxx=-1e9,mny=1e9,mxy=-1e9;fp.forEach(function(p){mnx=Math.min(mnx,p[0]);mxx=Math.max(mxx,p[0]);mny=Math.min(mny,p[1]);mxy=Math.max(mxy,p[1]);});
  var ecx=(mnx+mxx)/2,ecy=(mny+mxy)/2,erx=(mxx-mnx)/2,ery=Math.max(2,(mxy-mny)/2);
  if(o.neon){g.save();g.globalCompositeOperation=o.aditivo===false?"source-over":"lighter";var ng=g.createRadialGradient(ecx,ecy,1,ecx,ecy,erx*1.15);ng.addColorStop(0,css(hx(o.neon),.85));ng.addColorStop(.6,css(hx(o.neon),.35));ng.addColorStop(1,css(hx(o.neon),0));
    g.fillStyle=ng;g.translate(ecx,ecy);g.scale(1,ery*1.25/(erx*1.15));g.beginPath();g.arc(0,0,erx*1.15,0,7);g.fill();g.restore();}
  if(o.sombra!==false){g.save();var sg=g.createRadialGradient(ecx,ecy,1,ecx,ecy,erx*1.05);sg.addColorStop(0,"rgba(0,0,0,.55)");sg.addColorStop(.7,"rgba(0,0,0,.35)");sg.addColorStop(1,"rgba(0,0,0,0)");
    g.fillStyle=sg;g.translate(ecx,ecy);g.scale(1,ery*1.1/(erx*1.05));g.beginPath();g.arc(0,0,erx*1.05,0,7);g.fill();g.restore();}
  /* caras visibles */
  var lista=[];
  for(var i=0;i<M.length;i++){var F=M[i];
    if(F.esfera){var cw=Wt(F.c),pc=Pj(cw);lista.push({e:F,P:pc,r:f*F.r/pc[2],d:pc[2]});continue;}
    var tp=F.p.map(Wt),n=newell(tp),c=centro(tp);
    if((cam[0]-c[0])*n[0]+(cam[1]-c[1])*n[1]+(cam[2]-c[2])*n[2]<=0)continue;
    var P=tp.map(Pj),d=0;for(var k=0;k<P.length;k++)d+=P[k][2];d=d/P.length+(F.bias||0);
    lista.push({F:F,P:P,n:norm(n),c:c,d:d});}
  lista.sort(function(a,b){return b.d-a.d;});
  var lw=Math.max(.5,o.k*.006);g.lineJoin="round";
  function camino(P){g.beginPath();g.moveTo(P[0][0],P[0][1]);for(var k=1;k<P.length;k++)g.lineTo(P[k][0],P[k][1]);g.closePath();}
  function relleno(m,n,c,P){
    if(EMI[m])return css(EMI[m]);
    if(m==="acento")return css(acento);
    var base=m==="car"?col:BASE[m]||BASE.oscuro;
    var V=norm([cam[0]-c[0],cam[1]-c[1],cam[2]-c[2]]),dif=Math.max(0,n[0]*LUZ[0]+n[1]*LUZ[1]+n[2]*LUZ[2]);
    var sh=.42+.62*dif+.12*n[1];
    if(m==="cromo")sh=.55+.7*dif+.25*n[1];
    var cl=tono(base,sh),bri=BRILLO[m]||0;
    if(bri){var H=norm([LUZ[0]+V[0],LUZ[1]+V[1],LUZ[2]+V[2]]),sp2=Math.pow(Math.max(0,n[0]*H[0]+n[1]*H[1]+n[2]*H[2]),36)*.75*bri;
      /* reflejo del cielo en las superficies que miran arriba */
      var cielo=Math.max(0,n[1])*.12*bri;cl=mezcla(cl,[255,255,255],Math.min(.85,sp2+cielo));}
    if(P&&bri&&m==="vidrio"){var y0=1e9,y1=-1e9;for(var k=0;k<P.length;k++){y0=Math.min(y0,P[k][1]);y1=Math.max(y1,P[k][1]);}
      if(y1-y0>5){var gr=g.createLinearGradient(0,y0,0,y1);gr.addColorStop(0,css(tono(cl,1.12)));gr.addColorStop(1,css(tono(cl,.5)));return gr;}}
    return css(cl);
  }
  for(i=0;i<lista.length;i++){var it=lista[i];
    if(it.e){var e=it.e,bc=e.m==="car"?col:BASE[e.m]||BASE.oscuro,rg=g.createRadialGradient(it.P[0]-it.r*.35,it.P[1]-it.r*.4,it.r*.1,it.P[0],it.P[1],it.r);
      rg.addColorStop(0,css(tono(bc,1.5)));rg.addColorStop(.5,css(bc));rg.addColorStop(1,css(tono(bc,.45)));g.fillStyle=rg;g.beginPath();g.arc(it.P[0],it.P[1],Math.max(.5,it.r),0,7);g.fill();
      /* visera */
      g.fillStyle="rgba(10,14,24,.85)";g.beginPath();g.ellipse(it.P[0],it.P[1]+it.r*.05,it.r*.62,it.r*.28,0,0,7);g.fill();continue;}
    var F2=it.F,fs=relleno(F2.m,it.n,it.c,it.P);
    camino(it.P);g.fillStyle=fs;g.fill();g.strokeStyle=fs;g.lineWidth=lw;g.stroke();
    if(F2.m==="persiana"){g.strokeStyle="rgba(255,255,255,.16)";g.lineWidth=Math.max(.6,o.k*.012);var P0=it.P[0],P1=it.P[1],P2=it.P[2],P3=it.P[3];
      for(var q=1;q<4;q++){var t=q/4;g.beginPath();g.moveTo(lerp(P0[0],P3[0],t),lerp(P0[1],P3[1],t));g.lineTo(lerp(P1[0],P2[0],t),lerp(P1[1],P2[1],t));g.stroke();}}
    for(var dI=0;dI<F2.dec.length;dI++){var dc=F2.dec[dI],DP=dc.p.map(function(p){return Pj(Wt(p));});
      var emi=EMI[dc.m]||dc.m==="acento";
      if(emi&&o.brillo!==false){g.save();g.shadowColor=dc.m==="faro"?"rgba(255,240,200,.9)":dc.m==="acento"?css(acento):"rgba(255,20,40,.95)";g.shadowBlur=Math.max(2,o.k*.14);}
      camino(DP);var fd=relleno(dc.m,it.n,it.c,DP);g.fillStyle=fd;g.fill();if(!emi){g.strokeStyle=fd;g.lineWidth=lw*.8;g.stroke();}
      if(emi&&o.brillo!==false)g.restore();
      if(dc.tag){var cc2=[0,0];DP.forEach(function(p){cc2[0]+=p[0];cc2[1]+=p[1];});cc2[0]/=DP.length;cc2[1]/=DP.length;if(dc.tag==="luz")meta.luces.push(cc2);if(dc.tag==="escape")meta.escapes.push(cc2);}
      if(dc.texto&&o.texto){var A=DP[3],B=DP[2],C=DP[0],wpx=Math.hypot(B[0]-A[0],B[1]-A[1]);
        if(wpx>16){g.save();g.transform((B[0]-A[0])/100,(B[1]-A[1])/100,(C[0]-A[0])/100,(C[1]-A[1])/100,A[0],A[1]);g.fillStyle="#1b2a6b";g.font="900 62px system-ui,sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText(o.texto,50,54,90);g.restore();}}}
  }
  /* puntos de contacto de las ruedas traseras */
  var zr=-(s.L/2)*.62;[-1,1].forEach(function(l){var p=Pj(Wt([l*s.hw*.8,0,zr]));meta.ruedas.push([p[0],p[1]]);});
  return meta;
}

/* sprite para la carrera: siempre la misma escala para que todos los autos midan igual */
function sprite(g,w,h,id,col,yaw,neon,texto){
  var me=malla(id),s=me.s,k=w*.3,pitch=.2,ty=.5,Dc=10,f=k*(Dc-2.2);
  var y=-ty,z=-s.L/2,y2=y*Math.cos(pitch)+z*Math.sin(pitch),d=-y*Math.sin(pitch)+z*Math.cos(pitch)+Dc;
  var cy=h*.965+f*y2/d;
  var meta=dibuja(g,id,{col:col,neon:neon,k:k,cx:w/2,cy:cy,yaw:yaw,pitch:pitch,D:Dc,ty:ty,texto:texto});
  meta.luces=meta.luces.map(function(p){return [p[0]/w,p[1]/h];});meta.escapes=meta.escapes.map(function(p){return [p[0]/w,p[1]/h];});meta.ruedas=meta.ruedas.map(function(p){return [p[0]/w,p[1]/h];});
  return meta;
}
/* vista libre (garaje, miniaturas) */
function vista(g,id,o){return dibuja(g,id,o);}

window.AxAuto3D={sprite:sprite,vista:vista,SPEC:SPEC,_malla:malla};
})();
