/* ===========================================================
   THE FINAL TEST · Rescate Peludo · pantallas, laberinto y jardín
   -----------------------------------------------------------
   El laberinto se ve desde arriba con muros en relieve; la cámara
   sigue a quien rescata. Las mascotas rescatadas te siguen en fila;
   los atrapabots miran con su linterna (se ve hasta dónde llega) y
   no te ven si estás dentro de un arbusto. Si te atrapan, vuelves a
   la entrada y la última mascota de la fila se esconde otra vez.
   Al salir, las mascotas viven en tu Jardín Refugio: comen, juegan
   con la pelota, duermen de noche y se les hacen mimos; el jardín se
   decora con lo que se gana cuidándolas.
     AxRescateUI.portada() · AxRescateUI.para()
   =========================================================== */
(function(){
"use strict";
var A=window.AxRescate;
if(!A)return;
var $=function(id){return document.getElementById(id)};
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function clamp(v,a,b){return v<a?a:v>b?b:v;}
function lerp(a,b,t){return a+(b-a)*t;}
function mezclaHex(a,b,t){var x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);
  var r=Math.round(((x>>16)&255)*(1-t)+((y>>16)&255)*t),g=Math.round(((x>>8)&255)*(1-t)+((y>>8)&255)*t),bl=Math.round((x&255)*(1-t)+(y&255)*t);
  return "#"+((1<<24)+(r<<16)+(g<<8)+bl).toString(16).slice(1);}
function claro(h,t){return mezclaHex(h,"#ffffff",t);}
function oscuro(h,t){return mezclaHex(h,"#000000",t);}
function rgba(h,a){var x=parseInt(h.slice(1),16);return "rgba("+((x>>16)&255)+","+((x>>8)&255)+","+(x&255)+","+a+")";}
function rr(g,x,y,w,h,r){r=Math.min(r,w/2,h/2);g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function elipse(g,x,y,rx,ry,col,rot){g.fillStyle=col;g.beginPath();g.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),rot||0,0,7);g.fill();}
function circ(g,x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,Math.max(.1,r),0,7);g.fill();}
var EMO={perro:"🐶",gato:"🐱",conejo:"🐰",hamster:"🐹",pato:"🐥",cerdito:"🐷",tortuga:"🐢",zorro:"🦊",loro:"🦜",erizo:"🦔"};
var RAREZA=["","Común","Especial","Rara"];

/* ===================== PROGRESO ===================== */
var CLAVE="ax-rescate-v1";
function base(){return {v:1,nivel:1,est:{},huesos:8,corazones:6,mascotas:[],deco:[],cuenco:{tipo:null,n:0},
  op:{ctrl:"desliza",tranquilo:false,flecha:true,sonido:true,vibra:true,calma:false},vistas:{},t:0};}
var P=base();
try{var gu=JSON.parse(localStorage.getItem(CLAVE)||"null");if(gu&&gu.v===1){for(var k0 in gu)P[k0]=gu[k0];P.op=Object.assign(base().op,gu.op||{});}}catch(e){}
function usuario(){var u=window.AxAccount&&AxAccount.user&&AxAccount.user();return u||null;}
function api(path,body){return fetch(path,{method:body?"POST":"GET",credentials:"include",headers:body?{"Content-Type":"application/json"}:{},body:body?JSON.stringify(body):undefined}).then(function(r){return r.json();});}
var subeT=null;
function guarda(){P.t=Date.now();try{localStorage.setItem(CLAVE,JSON.stringify(P));}catch(e){}
  if(usuario()){clearTimeout(subeT);subeT=setTimeout(function(){api("/api/progreso/rescate",{data:P}).catch(function(){});},1500);}}
function mezcla(d){
  if(!d||d.v!==1)return;var nuevo=(d.t||0)>(P.t||0),k,i;
  P.nivel=Math.max(P.nivel,d.nivel||1);
  for(k in d.est||{})P.est[k]=Math.max(P.est[k]||0,d.est[k]);
  for(k in d.vistas||{})P.vistas[k]=1;
  var ids={};P.mascotas.forEach(function(m){ids[m.id]=m;});
  (d.mascotas||[]).forEach(function(m){var a=ids[m.id];if(!a){P.mascotas.push(m);ids[m.id]=m;}else if(nuevo){for(var q in m)a[q]=m[q];}});
  if(nuevo){P.huesos=d.huesos||0;P.corazones=d.corazones||0;P.deco=d.deco||[];P.cuenco=d.cuenco||P.cuenco;for(k in d.op||{})P.op[k]=d.op[k];}
}
function baja(){
  if(!usuario())return Promise.resolve(false);
  return api("/api/progreso/rescate").then(function(r){if(r&&r.data){mezcla(r.data);try{localStorage.setItem(CLAVE,JSON.stringify(P));}catch(e){}return true;}return false;}).catch(function(){return false;});
}
/* las necesidades bajan con el tiempo, pero nunca del todo: nadie se va ni enferma */
function necesidades(m){var ahora=Date.now(),h=(ahora-(m.ts||ahora))/3600000;
  m.h=Math.max(8,(m.h==null?70:m.h)-h*10);m.c=Math.max(8,(m.c==null?60:m.c)-h*7);m.ts=ahora;}
function enJardin(){return P.mascotas.filter(function(m){return !m.adoptada&&m.jardin!==false;}).slice(0,12);}
function amistad(m){return Math.min(5,Math.floor((m.xp||0)/6));}
function totalEstrellas(){var t=0;for(var k in P.est)t+=P.est[k];return t;}

/* ===================== SONIDO ===================== */
var AC=null;
function son(f,d,tipo,vol,f2){if(!P.op.sonido)return;try{if(!AC){var C=window.AudioContext||window.webkitAudioContext;if(!C)return;AC=new C();}
  if(AC.state==="suspended")AC.resume();var t=AC.currentTime,o=AC.createOscillator(),gg=AC.createGain();o.type=tipo||"sine";o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
  gg.gain.setValueAtTime(vol||.15,t);gg.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(gg);gg.connect(AC.destination);o.start(t);o.stop(t+d+.02);}catch(e){}}
function melodia(notas,paso){notas.forEach(function(n,i){setTimeout(function(){son(n,.18,"triangle",.14);},i*(paso||110));});}
function vibra(ms){if(P.op.vibra&&navigator.vibrate)try{navigator.vibrate(ms);}catch(e){}}

/* ===================== DIBUJOS ===================== */
/* mascota estilo peluche, vista de frente; (x,y) son los pies; s ≈ alto */
function dibujaMascota(g,m,x,y,s,an){
  var e=A.especie(m.esp),c=e.cols[(m.col||0)%e.cols.length],pel=c[0],cla=c[1],det=c[2];
  an=an||{};var t=an.t||0,paso=an.paso||0,dir=an.dir||1,gesto=an.gesto||"normal",salto=an.salto||0;
  s*=(m.tam||1);
  var bob=Math.abs(Math.sin(paso*Math.PI))*s*.05+salto*s*.5;
  g.save();g.translate(x,y);
  elipse(g,0,0,s*.3*(1-salto*.5),s*.07,"rgba(0,0,0,.2)");
  if(m.brillo){var gl=g.createRadialGradient(0,-s*.4,2,0,-s*.4,s*.6);gl.addColorStop(0,"rgba(255,240,160,.45)");gl.addColorStop(1,"rgba(255,240,160,0)");g.fillStyle=gl;g.fillRect(-s*.6,-s,s*1.2,s);}
  g.translate(0,-bob);if(dir<0)g.scale(-1,1);
  var tort=m.esp==="tortuga",ave=m.esp==="pato"||m.esp==="loro";
  var cabY=tort?-s*.36:-s*.6,cr=tort?s*.19:ave?s*.25:s*.27,br=s*.27,bry=s*.21,cy=-s*.25;
  var mov=Math.sin(t*6)*(gesto==="feliz"?1.4:.5);
  /* cola */
  g.strokeStyle=pel;g.lineCap="round";
  if(m.esp==="perro"){g.lineWidth=s*.07;g.beginPath();g.moveTo(br*.7,cy);g.quadraticCurveTo(br*1.25,cy-s*.12,br*1.1+mov*s*.06,cy-s*.26);g.stroke();}
  else if(m.esp==="gato"){g.lineWidth=s*.06;g.beginPath();g.moveTo(br*.7,cy+s*.05);g.bezierCurveTo(br*1.5,cy,br*1.1,cy-s*.3,br*1.3+mov*s*.04,cy-s*.36);g.stroke();}
  else if(m.esp==="zorro"){g.save();g.translate(br*.75,cy);g.rotate(-.6+mov*.12);elipse(g,s*.14,-s*.05,s*.2,s*.11,pel);elipse(g,s*.3,-s*.06,s*.07,s*.07,cla);g.restore();}
  else if(m.esp==="conejo")circ(g,br*.9,cy+s*.04,s*.08,cla);
  else if(m.esp==="cerdito"){g.lineWidth=s*.03;g.strokeStyle=det;g.beginPath();g.arc(br*.95,cy,s*.05,Math.PI,Math.PI*2.6);g.stroke();}
  else if(m.esp==="loro"){g.save();g.translate(br*.5,cy+s*.08);g.rotate(.7+mov*.05);elipse(g,0,s*.16,s*.05,s*.18,det);elipse(g,s*.04,s*.14,s*.04,s*.16,pel);g.restore();}
  else if(m.esp==="pato")elipse(g,br*.95,cy-s*.02,s*.07,s*.05,cla,-.5);
  /* patas */
  var pa=Math.sin(paso*Math.PI*2)*s*.035,colP=ave?"#ff9a1f":oscuro(pel,.12);
  elipse(g,-br*.5,-s*.035+pa,s*.085,s*.05,colP);elipse(g,br*.5,-s*.035-pa,s*.085,s*.05,colP);
  /* cuerpo */
  if(tort){var gc=g.createLinearGradient(0,cy-s*.2,0,cy+s*.15);gc.addColorStop(0,claro(det,.3));gc.addColorStop(1,det);
    elipse(g,-br*.9,-s*.06,s*.06,s*.05,pel);elipse(g,br*.9,-s*.06,s*.06,s*.05,pel);
    g.fillStyle=gc;g.beginPath();g.ellipse(0,cy+s*.06,s*.36,s*.24,0,Math.PI,0);g.lineTo(s*.36,cy+s*.1);g.quadraticCurveTo(0,cy+s*.18,-s*.36,cy+s*.1);g.closePath();g.fill();
    g.strokeStyle=rgba("#ffffff",.35);g.lineWidth=s*.015;for(var hx=-1;hx<=1;hx++){g.beginPath();g.arc(hx*s*.15,cy-s*.02,s*.07,0,7);g.stroke();}
    g.fillStyle=cla;g.fillRect(-s*.34,cy+s*.07,s*.68,s*.04);}
  else{var gb=g.createRadialGradient(-br*.3,cy-bry*.4,s*.02,0,cy,br*1.2);gb.addColorStop(0,claro(pel,.25));gb.addColorStop(1,oscuro(pel,.1));g.fillStyle=gb;g.beginPath();g.ellipse(0,cy,br,bry,0,0,7);g.fill();
    elipse(g,0,cy+bry*.2,br*.6,bry*.65,cla);
    if(m.esp==="erizo"){g.fillStyle=det;for(var k=0;k<11;k++){var a=Math.PI*(1.05+k*.09);g.beginPath();g.moveTo(Math.cos(a)*br*.8,cy+Math.sin(a)*bry*.8);g.lineTo(Math.cos(a)*br*1.35,cy+Math.sin(a)*bry*1.5);g.lineTo(Math.cos(a+.12)*br*.8,cy+Math.sin(a+.12)*bry*.8);g.fill();}}
    if(ave){elipse(g,-br*.85,cy,s*.08,s*.13,oscuro(pel,.08),.4+mov*.08);elipse(g,br*.85,cy,s*.08,s*.13,oscuro(pel,.08),-.4-mov*.08);}
    if(m.manchas&&!ave)elipse(g,br*.35,cy-bry*.3,br*.28,bry*.3,rgba(det,.55));}
  /* orejas de atrás */
  var orT=Math.sin(t*2.2)*.06;
  if(m.esp==="gato"||m.esp==="zorro"){var big=m.esp==="zorro"?1.25:1;[-1,1].forEach(function(sd){g.fillStyle=pel;g.beginPath();g.moveTo(sd*cr*.85,cabY-cr*.2);g.lineTo(sd*cr*.55*big,cabY-cr*1.25*big);g.lineTo(sd*cr*.15,cabY-cr*.75);g.closePath();g.fill();
    g.fillStyle=m.esp==="zorro"?det:"#f7a8c4";g.beginPath();g.moveTo(sd*cr*.7,cabY-cr*.4);g.lineTo(sd*cr*.55*big,cabY-cr*1.05*big);g.lineTo(sd*cr*.3,cabY-cr*.7);g.closePath();g.fill();});}
  else if(m.esp==="conejo"){[-1,1].forEach(function(sd){g.save();g.translate(sd*cr*.4,cabY-cr*.7);g.rotate(sd*(.15+orT));elipse(g,0,-cr*.6,cr*.24,cr*.75,pel);elipse(g,0,-cr*.55,cr*.12,cr*.55,"#f7b6c9");g.restore();});}
  else if(m.esp==="hamster"||m.esp==="erizo"){[-1,1].forEach(function(sd){circ(g,sd*cr*.68,cabY-cr*.68,cr*.25,pel);circ(g,sd*cr*.68,cabY-cr*.68,cr*.13,"#f7b6c9");});}
  else if(m.esp==="cerdito"){[-1,1].forEach(function(sd){g.fillStyle=oscuro(pel,.08);g.beginPath();g.moveTo(sd*cr*.85,cabY-cr*.35);g.lineTo(sd*cr*.75,cabY-cr*1.05);g.lineTo(sd*cr*.25,cabY-cr*.8);g.closePath();g.fill();});}
  /* cabeza */
  var gh=g.createRadialGradient(-cr*.35,cabY-cr*.35,cr*.1,0,cabY,cr*1.1);gh.addColorStop(0,claro(pel,.3));gh.addColorStop(1,oscuro(pel,.06));
  g.fillStyle=gh;g.beginPath();g.arc(0,cabY,cr,0,7);g.fill();
  if(m.esp==="zorro"||m.esp==="gato"&&m.col===3)elipse(g,0,cabY+cr*.35,cr*.62,cr*.45,cla);
  else if(!ave&&!tort)elipse(g,0,cabY+cr*.42,cr*.45,cr*.32,cla);
  if(m.esp==="erizo"){g.fillStyle=det;for(var q=0;q<7;q++){var b2=Math.PI*(1.1+q*.13);g.beginPath();g.moveTo(Math.cos(b2)*cr*.7,cabY+Math.sin(b2)*cr*.7);g.lineTo(Math.cos(b2+.07)*cr*1.25,cabY+Math.sin(b2+.07)*cr*1.25);g.lineTo(Math.cos(b2+.15)*cr*.7,cabY+Math.sin(b2+.15)*cr*.7);g.fill();}}
  if(m.manchas&&!ave&&!tort)elipse(g,cr*.38,cabY-cr*.05,cr*.36,cr*.32,rgba(det,.5));
  if(m.esp==="loro"){g.fillStyle=det;for(var f=0;f<3;f++){g.beginPath();g.ellipse((f-1)*cr*.18,cabY-cr*1.05,cr*.09,cr*.28,(f-1)*.35,0,7);g.fill();}}
  if(m.esp==="pato"){g.strokeStyle=pel;g.lineWidth=cr*.12;g.beginPath();g.moveTo(0,cabY-cr*.95);g.quadraticCurveTo(cr*.2,cabY-cr*1.35,cr*.05,cabY-cr*1.3);g.stroke();}
  /* cara */
  var ex=cr*.4,ey=cabY+cr*.02,er=cr*.21,parp=(t%3.7)<.12;
  g.strokeStyle="#2b1d14";g.lineCap="round";g.lineWidth=Math.max(1.2,cr*.09);
  if(gesto==="duerme"||parp&&gesto!=="miedo"){[-1,1].forEach(function(sd){g.beginPath();g.arc(sd*ex,ey-er*.2,er*.75,.15*Math.PI,.85*Math.PI);g.stroke();});}
  else if(gesto==="feliz"||gesto==="come"){[-1,1].forEach(function(sd){g.beginPath();g.arc(sd*ex,ey+er*.4,er*.75,1.15*Math.PI,1.85*Math.PI);g.stroke();});}
  else{var big2=gesto==="miedo"?1.15:1;[-1,1].forEach(function(sd){elipse(g,sd*ex,ey,er*.85*big2,er*big2,"#2b1d14");circ(g,sd*ex-er*.28,ey-er*.38,er*.36,"#ffffff");circ(g,sd*ex+er*.3,ey+er*.35,er*.14,"rgba(255,255,255,.85)");});}
  elipse(g,-cr*.62,cabY+cr*.36,cr*.16,cr*.1,"rgba(255,120,150,.45)");elipse(g,cr*.62,cabY+cr*.36,cr*.16,cr*.1,"rgba(255,120,150,.45)");
  if(m.esp==="cerdito"){elipse(g,0,cabY+cr*.36,cr*.3,cr*.2,oscuro(pel,.12));elipse(g,-cr*.1,cabY+cr*.36,cr*.05,cr*.07,oscuro(pel,.45));elipse(g,cr*.1,cabY+cr*.36,cr*.05,cr*.07,oscuro(pel,.45));}
  else if(m.esp==="pato"){elipse(g,0,cabY+cr*.38,cr*.36,cr*.16,"#ff9a1f");g.strokeStyle="#d9730f";g.lineWidth=1;g.beginPath();g.moveTo(-cr*.3,cabY+cr*.38);g.lineTo(cr*.3,cabY+cr*.38);g.stroke();}
  else if(m.esp==="loro"){g.fillStyle="#f5c542";g.beginPath();g.moveTo(-cr*.18,cabY+cr*.22);g.quadraticCurveTo(cr*.25,cabY+cr*.15,cr*.12,cabY+cr*.62);g.quadraticCurveTo(0,cabY+cr*.4,-cr*.18,cabY+cr*.22);g.fill();}
  else{elipse(g,0,cabY+cr*.3,cr*.11,cr*.08,m.esp==="conejo"||m.esp==="hamster"?"#f08aa8":"#3a2418");
    g.strokeStyle="#3a2418";g.lineWidth=Math.max(1,cr*.06);g.beginPath();g.arc(-cr*.09,cabY+cr*.42,cr*.09,.1*Math.PI,.9*Math.PI);g.arc(cr*.09,cabY+cr*.42,cr*.09,.1*Math.PI,.9*Math.PI);g.stroke();
    if(gesto==="come"||gesto==="feliz"){elipse(g,0,cabY+cr*.55,cr*.09,cr*.08,"#e8546f");}
    if(m.esp==="gato"||m.esp==="zorro"){g.strokeStyle=rgba("#ffffff",.8);g.lineWidth=1;[-1,1].forEach(function(sd){for(var w=0;w<2;w++){g.beginPath();g.moveTo(sd*cr*.3,cabY+cr*(.35+w*.1));g.lineTo(sd*cr*.85,cabY+cr*(.28+w*.16));g.stroke();}});}}
  if(m.esp==="perro"){[-1,1].forEach(function(sd){g.save();g.translate(sd*cr*.8,cabY-cr*.45);g.rotate(sd*(.35+orT*2));elipse(g,0,cr*.45,cr*.24,cr*.5,det);g.restore();});}
  if(gesto==="miedo"){g.fillStyle="#8fd3ff";g.beginPath();g.moveTo(cr*.9,cabY-cr*.5);g.quadraticCurveTo(cr*1.1,cabY-cr*.1,cr*.9,cabY);g.quadraticCurveTo(cr*.7,cabY-cr*.1,cr*.9,cabY-cr*.5);g.fill();}
  g.restore();
  if(m.brillo){for(var sp=0;sp<3;sp++){var aa=t*1.5+sp*2.1,sx=x+Math.cos(aa)*s*.45,sy=y-s*.5+Math.sin(aa)*s*.35,sz=s*.05*(1+.4*Math.sin(t*5+sp));estrella4(g,sx,sy,sz,"#fff6a8");}}
}
function estrella4(g,x,y,r,col){g.fillStyle=col;g.beginPath();g.moveTo(x,y-r*2);g.quadraticCurveTo(x,y,x+r*2,y);g.quadraticCurveTo(x,y,x,y+r*2);g.quadraticCurveTo(x,y,x-r*2,y);g.quadraticCurveTo(x,y,x,y-r*2);g.fill();}
function corazon(g,x,y,r,col){g.fillStyle=col;g.beginPath();g.moveTo(x,y+r*.9);g.bezierCurveTo(x-r*1.6,y-r*.2,x-r*.7,y-r*1.4,x,y-r*.5);g.bezierCurveTo(x+r*.7,y-r*1.4,x+r*1.6,y-r*.2,x,y+r*.9);g.fill();}

/* quien rescata: gorra verde, chaleco naranja con huella; d: 0 abajo, 1 arriba, 2 izq, 3 der */
function dibujaHeroe(g,x,y,s,an){
  var d=an.d||0,paso=an.paso||0,bob=Math.abs(Math.sin(paso*Math.PI))*s*.05;
  g.save();g.translate(x,y);elipse(g,0,0,s*.26,s*.07,"rgba(0,0,0,.22)");g.translate(0,-bob);
  if(d===2)g.scale(-1,1);
  var lado=d>=2,pa=Math.sin(paso*Math.PI*2)*s*.06;
  g.fillStyle="#2d4a8a";rr(g,-s*.13,-s*.22+pa*.4,s*.1,s*.2,s*.04);g.fill();rr(g,s*.03,-s*.22-pa*.4,s*.1,s*.2,s*.04);g.fill();
  elipse(g,-s*.08,-s*.02+pa*.4,s*.08,s*.04,"#3a2a22");elipse(g,s*.08,-s*.02-pa*.4,s*.08,s*.04,"#3a2a22");
  if(d===1){g.fillStyle="#3a7be0";rr(g,-s*.17,-s*.52,s*.34,s*.3,s*.07);g.fill();g.fillStyle="#2a5fb8";rr(g,-s*.12,-s*.38,s*.24,s*.1,s*.03);g.fill();}
  var gv=g.createLinearGradient(0,-s*.55,0,-s*.18);gv.addColorStop(0,"#ff9a4a");gv.addColorStop(1,"#f06a1f");g.fillStyle=gv;rr(g,-s*.2,-s*.55,s*.4,s*.36,s*.1);g.fill();
  if(d!==1){g.fillStyle="#fff2e0";g.fillRect(-s*.035,-s*.55,s*.07,s*.3);circ(g,s*.1,-s*.36,s*.05,"#ffffff");circ(g,s*.1,-s*.37,s*.022,"#f06a1f");}
  var br=Math.sin(paso*Math.PI*2)*s*.05;elipse(g,-s*.22,-s*.4-br,s*.06,s*.1,"#f5c9a3");elipse(g,s*.22,-s*.4+br,s*.06,s*.1,"#f5c9a3");
  circ(g,0,-s*.74,s*.22,"#f5c9a3");
  g.fillStyle="#6b3e26";g.beginPath();g.arc(0,-s*.78,s*.22,Math.PI*1.05,Math.PI*1.95);g.fill();
  g.fillStyle="#2fbf71";g.beginPath();g.arc(0,-s*.8,s*.215,Math.PI,0);g.fill();
  if(d===0){g.fillStyle="#249a5b";g.beginPath();g.ellipse(0,-s*.8,s*.24,s*.06,0,0,Math.PI);g.fill();}
  else if(lado){g.fillStyle="#249a5b";g.beginPath();g.ellipse(s*.2,-s*.8,s*.14,s*.05,0,0,7);g.fill();}
  circ(g,0,-s*.95,s*.04,"#ffd84a");
  if(d!==1){var ox=lado?s*.08:0;elipse(g,-s*.08+ox,-s*.72,s*.03,s*.04,"#2b1d14");elipse(g,s*.08+ox,-s*.72,s*.03,s*.04,"#2b1d14");
    elipse(g,-s*.13+ox,-s*.66,s*.04,s*.025,"rgba(255,120,120,.5)");elipse(g,s*.13+ox,-s*.66,s*.04,s*.025,"rgba(255,120,120,.5)");
    g.strokeStyle="#7a3a2a";g.lineWidth=Math.max(1,s*.02);g.beginPath();g.arc(ox,-s*.66,s*.05,.2*Math.PI,.8*Math.PI);g.stroke();}
  g.restore();
}
/* atrapabot: cápsula plateada con pantalla, antena y red */
function dibujaBot(g,x,y,s,b,t){
  var e=b.estado,col=e==="persigue"?"#ff4d5a":e==="busca"?"#ffd34d":e==="mareado"?"#b48cff":"#4fd1ff",flot=Math.sin(t*4+b.x)*s*.03;
  g.save();g.translate(x,y);elipse(g,0,0,s*.28,s*.07,"rgba(0,0,0,.22)");g.translate(0,-s*.08+flot);
  var sd=b.d===1?-1:1;
  g.strokeStyle="#8a6a4a";g.lineWidth=s*.035;g.beginPath();g.moveTo(sd*s*.22,-s*.3);g.lineTo(sd*s*.45,-s*.62);g.stroke();
  g.strokeStyle="#5a6270";g.lineWidth=s*.03;g.beginPath();g.ellipse(sd*s*.5,-s*.72,s*.13,s*.11,0,0,7);g.stroke();
  g.strokeStyle="rgba(90,98,112,.5)";g.lineWidth=1;for(var k=-1;k<=1;k++){g.beginPath();g.moveTo(sd*s*.5+k*s*.06,-s*.82);g.lineTo(sd*s*.5+k*s*.06,-s*.62);g.stroke();}
  var gb=g.createLinearGradient(-s*.25,0,s*.25,0);gb.addColorStop(0,"#a9b4c2");gb.addColorStop(.45,"#eef2f7");gb.addColorStop(1,"#8792a3");g.fillStyle=gb;rr(g,-s*.25,-s*.72,s*.5,s*.66,s*.22);g.fill();
  g.fillStyle="#1b2130";rr(g,-s*.19,-s*.62,s*.38,s*.24,s*.08);g.fill();
  if(e==="mareado"){g.strokeStyle=col;g.lineWidth=s*.025;[-1,1].forEach(function(q){g.beginPath();for(var a=0;a<12;a++){var r=a*s*.006,an=a*.9+t*6;g.lineTo(q*s*.08+Math.cos(an)*r,-s*.5+Math.sin(an)*r);}g.stroke();});}
  else{g.save();g.shadowColor=col;g.shadowBlur=8;var ox=b.d===1?-s*.03:b.d===0?s*.03:0,oy=b.d===3?-s*.03:0;
    if(e==="persigue"){g.fillStyle=col;[-1,1].forEach(function(q){g.beginPath();g.moveTo(q*s*.13+ox,-s*.55+oy);g.lineTo(q*s*.03+ox,-s*.5+oy);g.lineTo(q*s*.13+ox,-s*.46+oy);g.fill();});}
    else{elipse(g,-s*.08+ox,-s*.5+oy,s*.04,s*.055,col);elipse(g,s*.08+ox,-s*.5+oy,s*.04,s*.055,col);}g.restore();}
  g.strokeStyle="#5a6270";g.lineWidth=s*.025;g.beginPath();g.moveTo(0,-s*.72);g.lineTo(0,-s*.86);g.stroke();
  circ(g,0,-s*.88,s*.045,(t*2|0)%2?col:oscuro(col,.4));
  elipse(g,-s*.15,-s*.04,s*.08,s*.05,"#3a404c");elipse(g,s*.15,-s*.04,s*.08,s*.05,"#3a404c");
  g.restore();
  if(e==="persigue"||e==="busca"){var by=y-s*1.15+Math.sin(t*8)*2;g.fillStyle="#fff";rr(g,x-s*.14,by-s*.2,s*.28,s*.26,s*.08);g.fill();
    g.fillStyle=e==="persigue"?"#ff3344":"#e0a400";g.font="900 "+(s*.22|0)+"px system-ui,sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText(e==="persigue"?"!":"?",x,by-s*.07);}
  if(e==="mareado")for(var st=0;st<3;st++){var a2=t*4+st*2.1;estrella4(g,x+Math.cos(a2)*s*.3,y-s*.95+Math.sin(a2)*s*.08,s*.04,"#ffe14d");}
}

/* ===================== ZONAS (paletas) ===================== */
var PAL={
  parque:{suelo:["#9bd776","#90cf6b"],top:"#5cbf5c",frente:"#2f7a3a",hoja:"#7fd36f",deco:["#ff8fb1","#ffe066","#ffffff"],arb:"#4fae4f",fondo:"#cfeeb4"},
  bosque:{suelo:["#7cb866","#73af5e"],top:"#2f7a45",frente:"#6b4a2b",hoja:"#3f9a55",deco:["#e8463a","#ffffff","#ffd34d"],arb:"#3c8f4a",fondo:"#a9d28e",arbol:true},
  barrio:{suelo:["#ddd7cd","#d3ccc1"],top:"#c4644a",frente:"#8d3b2a",hoja:"#d8836a",deco:["#9aa0a8","#7a8089"],arb:"#5fb35f",fondo:"#e9e4db",ladrillo:true},
  nieve:{suelo:["#eef5fc","#e3edf8"],top:"#f8fbff",frente:"#86a9cc",hoja:"#ffffff",deco:["#b9d4ee","#ffffff"],arb:"#e9f2fb",fondo:"#f4f8fd",nieve:true},
  noche:{suelo:["#4a6b55","#44634e"],top:"#3c5a86",frente:"#243a5c",hoja:"#5577aa",deco:["#ffe98a","#b9a6ff"],arb:"#2f5a45",fondo:"#2a3d33"},
  playa:{suelo:["#f5df9f","#efd692"],top:"#f2a97e",frente:"#c47a52",hoja:"#ffc29a",deco:["#ffffff","#ff9fb3","#8fd3ff"],arb:"#67b86a",fondo:"#fbe7b5"}
};

/* ===================== EL LABERINTO ===================== */
function crearLaberinto(cv,nv,cfg){
  var g=cv.getContext("2d"),Z=PAL[nv.zona]||PAL.parque,W=0,H=0,D=1,ts=40,mapa=null,capaN=null;
  var R=A.rng("deco"+nv.n),DIR=A.DIRS;
  var op=cfg.op||P.op,tranq=!!op.tranquilo;
  var J={x:nv.ini[0],y:nv.ini[1],fx:nv.ini[0],fy:nv.ini[1],tx:nv.ini[0],ty:nv.ini[1],prog:0,mov:false,d:0,quiere:-1,sigue:false,ruta:null,paso:0,
    vel:4.3,seg:[],hist:[],llaves:0,silbatos:0,golos:0,sustos:0,t:0,invul:0,fin:false,pausa:false,esc:false,msg:"",msgT:0,flash:0,cam:{x:0,y:0,ok:false}};
  var masc=nv.mascotas.map(function(m,i){return {i:i,x:m.x,y:m.y,ox:m.x,oy:m.y,jaula:m.jaula,m:m.m,est:"espera",fx:m.x,fy:m.y,d:1,paso:0};});
  var items=[];nv.golosinas.forEach(function(p){items.push({k:"golosina",x:p.x,y:p.y,on:1,v:(R()*3)|0});});nv.llaves.forEach(function(p){items.push({k:"llave",x:p.x,y:p.y,on:1});});nv.silbatos.forEach(function(p){items.push({k:"silbato",x:p.x,y:p.y,on:1});});
  var bots=nv.bots.map(function(b){return {x:b.x,y:b.y,fx:b.x,fy:b.y,tx:b.x,ty:b.y,prog:1,d:b.d,estado:"patrulla",t:0,visto:null,ruta:null};});
  var expl=new Uint8Array(nv.W*nv.H);var PART=[];
  function T(x,y){return x<0||y<0||x>=nv.W||y>=nv.H?1:nv.t[y*nv.W+x];}
  function libre(x,y){return T(x,y)!==1;}
  function explora(x,y){for(var j=-2;j<=2;j++)for(var i=-2;i<=2;i++){var a=x+i,b=y+j;if(a>=0&&b>=0&&a<nv.W&&b<nv.H)expl[b*nv.W+a]=1;}}
  explora(J.x,J.y);
  function aviso(t,dur){J.msg=t;J.msgT=dur||2.2;if(cfg.alAviso)cfg.alAviso(t);}
  function particulas(x,y,n,tipo){for(var i=0;i<n;i++)PART.push({x:x,y:y,vx:(Math.random()-.5)*2.2,vy:-Math.random()*2.2-.5,v:1+Math.random()*.6,v0:1.6,k:tipo});}

  /* ---------- tamaño y mapa pre-dibujado ---------- */
  function mide(){
    var r=cv.parentNode.getBoundingClientRect(),w=Math.max(260,Math.round(r.width)),full=document.body.classList.contains("ap-full");
    var h=full?Math.round(window.innerHeight-(cfg.reserva||0)):Math.round(Math.min(window.innerHeight*.66,w*1.05));h=Math.max(260,h);
    D=Math.min(2,window.devicePixelRatio||1);var nts=clamp(Math.round(Math.min(w,h)/(w<520?8.2:10.5)),34,64);
    if(w===W&&h===H&&nts===ts&&mapa)return;
    W=w;H=h;cv.width=Math.round(W*D);cv.height=Math.round(H*D);cv.style.height=H+"px";
    if(nts!==ts||!mapa){ts=nts;pintaMapa();}
    capaN=null;J.cam.ok=false;
  }
  function pintaMapa(){
    var md=Math.min(1.5,D),c=document.createElement("canvas");c.width=Math.ceil(nv.W*ts*md);c.height=Math.ceil((nv.H*ts+ts*.4)*md);
    var q=c.getContext("2d");q.scale(md,md);var Rd=A.rng("mapa"+nv.n),x,y;
    for(y=0;y<nv.H;y++)for(x=0;x<nv.W;x++){q.fillStyle=Z.suelo[(x+y)%2];q.fillRect(x*ts,y*ts,ts+.5,ts+.5);
      if(T(x,y)!==1){var rd=Rd();
        if(Z.ladrillo){q.strokeStyle="rgba(0,0,0,.06)";q.lineWidth=1;q.strokeRect(x*ts+.5,y*ts+.5,ts-1,ts-1);}
        else if(rd<.35){q.fillStyle=Z.deco[(Rd()*Z.deco.length)|0];var dx=x*ts+ts*(.15+Rd()*.7),dy=y*ts+ts*(.15+Rd()*.7);
          if(Z.nieve){q.globalAlpha=.6;circ(q,dx,dy,ts*.06,q.fillStyle);q.globalAlpha=1;}
          else{for(var p=0;p<5;p++)circ(q,dx+Math.cos(p*1.26)*ts*.045,dy+Math.sin(p*1.26)*ts*.045,ts*.035,q.fillStyle);circ(q,dx,dy,ts*.03,"#ffd34d");}}
        else if(rd<.6){q.strokeStyle=rgba(oscuro(Z.suelo[0],.25),.5);q.lineWidth=1.2;var gx=x*ts+ts*Rd(),gy=y*ts+ts*(.3+Rd()*.6);q.beginPath();q.moveTo(gx,gy);q.lineTo(gx-2,gy-5);q.moveTo(gx+2,gy);q.lineTo(gx+3,gy-6);q.stroke();}}}
    /* muros con relieve: la cara de arriba en su casilla y el frente cae sobre la de abajo */
    var alto=ts*.32;
    for(y=0;y<nv.H;y++)for(x=0;x<nv.W;x++){if(T(x,y)!==1)continue;var X=x*ts,Y=y*ts-alto*.6;
      if(T(x,y+1)!==1){var gf=q.createLinearGradient(0,Y+ts,0,Y+ts+alto);gf.addColorStop(0,Z.frente);gf.addColorStop(1,oscuro(Z.frente,.25));q.fillStyle=gf;q.fillRect(X,Y+ts-2,ts+.5,alto+2);
        if(Z.ladrillo){q.strokeStyle="rgba(255,220,200,.25)";q.lineWidth=1;for(var b=0;b<2;b++){q.beginPath();q.moveTo(X,Y+ts+alto*(b+.5)/2);q.lineTo(X+ts,Y+ts+alto*(b+.5)/2);q.stroke();}}
        if(Z.arbol){q.fillStyle="#7a5534";q.fillRect(X+ts*.42,Y+ts-2,ts*.16,alto+2);}
        q.fillStyle="rgba(0,0,0,.12)";q.fillRect(X,Y+ts+alto,ts+.5,ts*.12);}
      var gt=q.createLinearGradient(0,Y,0,Y+ts);gt.addColorStop(0,claro(Z.top,.12));gt.addColorStop(1,oscuro(Z.top,.08));q.fillStyle=gt;
      var rN=T(x,y-1)===1?0:ts*.22,rS=T(x,y+1)===1?0:ts*.22,rW=T(x-1,y)===1,rE=T(x+1,y)===1;
      if(Z.arbol){circ(q,X+ts/2,Y+ts/2,ts*.6,oscuro(Z.top,.05));for(var k=0;k<4;k++)circ(q,X+ts*(.25+Rd()*.5),Y+ts*(.25+Rd()*.5),ts*.25,claro(Z.top,.1+Rd()*.12));}
      else{rr(q,X-(rW?.5:0),Y,ts+(rW?.5:0)+(rE?.5:0),ts,Math.max(rN,rS));q.fill();
        if(!Z.ladrillo){for(var h2=0;h2<5;h2++)circ(q,X+ts*(.15+Rd()*.7),Y+ts*(.15+Rd()*.7),ts*(.06+Rd()*.06),rgba(Z.hoja,.55));}
        else{q.strokeStyle="rgba(120,40,20,.25)";q.lineWidth=1;for(var l=1;l<4;l++){q.beginPath();q.moveTo(X,Y+ts*l/4);q.lineTo(X+ts,Y+ts*l/4);q.stroke();}}
        if(Z.nieve){q.fillStyle="rgba(170,200,235,.35)";q.fillRect(X,Y+ts*.75,ts,ts*.25);}}}
    mapa=c;mapa.md=md;
  }

  /* ---------- movimiento por casillas ---------- */
  function puede(x,y,d){return libre(x+DIR[d][0],y+DIR[d][1]);}
  function eligePaso(){
    if(J.ruta&&J.ruta.length){var nx=J.ruta.shift();for(var d=0;d<4;d++)if(J.tx+DIR[d][0]===nx[0]&&J.ty+DIR[d][1]===nx[1])return d;J.ruta=null;}
    if(J.quiere>=0&&puede(J.tx,J.ty,J.quiere))return J.quiere;
    if(J.sigue&&puede(J.tx,J.ty,J.d))return J.d;
    return -1;
  }
  function arranca(d){J.d=d;J.mov=true;J.ox=J.tx;J.oy=J.ty;J.tx+=DIR[d][0];J.ty+=DIR[d][1];J.prog=0;}
  function llega(){
    var x=J.tx,y=J.ty;explora(x,y);
    J.esc=T(x,y)===2;
    for(var i=0;i<items.length;i++){var it=items[i];if(it.on&&it.x===x&&it.y===y){it.on=0;
      if(it.k==="golosina"){J.golos++;son(1046,.12,"triangle",.12,1568);particulas(x+.5,y+.3,5,"chispa");}
      else if(it.k==="llave"){J.llaves++;son(784,.3,"triangle",.15,1175);aviso("¡Una llave! 🔑 Abre una jaula.");particulas(x+.5,y+.3,8,"chispa");}
      else{J.silbatos++;son(1318,.2,"square",.08);aviso("¡Un silbato! 📯 Úsalo para marear a los atrapabots.");}
      if(cfg.alCambio)cfg.alCambio();}}
    for(i=0;i<masc.length;i++){var m=masc[i];if(m.est==="espera"&&Math.abs(m.x-x)+Math.abs(m.y-y)<=0){
      if(m.jaula){if(J.llaves>0){J.llaves--;m.jaula=false;son(523,.15,"square",.08);}else{if(!m.avisada||J.t-m.avisada>4){m.avisada=J.t;aviso("Esta jaula tiene candado: busca una llave 🔑");}continue;}}
      m.est="sigue";J.seg.push(m);melodia([659,784,1046]);particulas(x+.5,y,10,"corazon");vibra(30);
      aviso("¡Rescataste a "+m.m.nombre+"! "+(A.especie(m.m.esp).son));if(cfg.alCambio)cfg.alCambio();}}
    if(x===nv.salida[0]&&y===nv.salida[1]){var faltan=masc.filter(function(m){return m.est!=="sigue";}).length;
      if(!faltan)gana();else if(!J.avisoSal||J.t-J.avisoSal>3){J.avisoSal=J.t;aviso("Faltan "+faltan+(faltan===1?" mascota":" mascotas")+" por rescatar 🐾");}}
  }
  function mueveJugador(dt){
    if(J.fin)return;
    if(!J.mov){var d=eligePaso();if(d>=0)arranca(d);}
    if(J.mov){var v=J.vel*(J.esc?.85:1);J.prog+=v*dt;J.paso+=v*dt*.5;
      while(J.prog>=1&&J.mov){J.prog-=1;llega();if(J.fin)break;var d2=eligePaso();if(d2>=0){var rest=J.prog;arranca(d2);J.prog=rest;}else{J.mov=false;J.prog=0;J.ox=J.tx;J.oy=J.ty;}}
      J.fx=lerp(J.ox,J.tx,J.mov?J.prog:1);J.fy=lerp(J.oy,J.ty,J.mov?J.prog:1);}
    /* historial para la fila de mascotas */
    var h=J.hist,u=h[h.length-1];if(!u||Math.abs(u[0]-J.fx)+Math.abs(u[1]-J.fy)>=.1){h.push([J.fx,J.fy,J.d]);if(h.length>400)h.splice(0,h.length-400);}
    for(var i=0;i<J.seg.length;i++){var m=J.seg[i],k=h.length-1-(i+1)*8;var p=h[Math.max(0,k)];var ax=m.fx,ay=m.fy;m.fx=lerp(m.fx,p[0],Math.min(1,dt*14));m.fy=lerp(m.fy,p[1],Math.min(1,dt*14));
      var mv=Math.abs(m.fx-ax)+Math.abs(m.fy-ay);if(mv>.002)m.paso+=mv*2;if(m.fx-ax>.003)m.d=1;else if(m.fx-ax<-.003)m.d=-1;}
  }
  /* ---------- atrapabots ---------- */
  function mueveBots(dt){
    var px=J.mov&&J.prog>.5?J.tx:(J.mov?J.ox:J.tx),py=J.mov&&J.prog>.5?J.ty:(J.mov?J.oy:J.ty);
    for(var i=0;i<bots.length;i++){var b=bots[i];b.t+=dt;
      if(b.estado==="mareado"){if(b.t>3.5){b.estado="patrulla";b.t=0;}continue;}
      var vis=!J.esc&&J.invul<=0&&!J.fin&&A.ve(nv,{x:b.tx,y:b.ty,d:b.d},px,py,nv.rango);
      if(vis){if(b.estado!=="persigue"){b.estado="persigue";son(880,.12,"square",.07,660);if(!J.vistoAviso||J.t-J.vistoAviso>6){J.vistoAviso=J.t;aviso("¡Te vio un atrapabot! Escóndete en un arbusto 🌿");}}b.visto=[px,py];b.t=0;}
      var v=nv.vBot*(tranq?.7:1)*(b.estado==="persigue"?1.2:b.estado==="busca"?.8:1);v=Math.min(v,J.vel*.93);
      b.prog+=v*dt;
      if(b.prog>=1){b.prog=1;b.x=b.tx;b.y=b.ty;
        var nd=-1;
        if(b.estado==="persigue"&&!b.visto)b.estado="patrulla";
        if(b.estado==="persigue"){var r=A.camino(nv,[b.x,b.y],b.visto);
          if(r&&r.length>1){for(var d=0;d<4;d++)if(b.x+DIR[d][0]===r[1][0]&&b.y+DIR[d][1]===r[1][1])nd=d;}
          else{b.estado="busca";b.t=0;}}
        if(b.estado==="busca"){if(b.t>2.4){b.estado="patrulla";b.t=0;}else{b.d=(b.d+(b.t%0.8<dt?1:0))%4;continue;}}
        if(nd<0){var ops=[];for(d=0;d<4;d++){if(!puede(b.x,b.y,d))continue;if((d^1)===b.d&&d!==b.d)continue;ops.push(d);}
          if(!ops.length)for(d=0;d<4;d++)if(puede(b.x,b.y,d))ops.push(d);
          nd=ops.indexOf(b.d)>=0&&Math.random()<.55?b.d:ops[(Math.random()*ops.length)|0];}
        if(nd>=0){b.d=nd;b.x=b.tx;b.y=b.ty;b.tx=b.x+DIR[nd][0];b.ty=b.y+DIR[nd][1];b.prog=0;}}
      b.fx=lerp(b.x,b.tx,b.prog);b.fy=lerp(b.y,b.ty,b.prog);
      if(!J.esc&&J.invul<=0&&!J.fin&&Math.abs(b.fx-J.fx)+Math.abs(b.fy-J.fy)<.6)atrapado(b);}
  }
  function atrapado(b){
    J.sustos++;J.flash=1;vibra([60,40,60]);son(220,.4,"sawtooth",.12,110);
    var m=null;if(J.seg.length&&!tranq){m=J.seg.pop();m.est="espera";m.x=m.ox;m.y=m.oy;m.fx=m.ox;m.fy=m.oy;}
    aviso(m?"¡Uy! Te atrapó un atrapabot. "+m.m.nombre+" se asustó y volvió a esconderse.":"¡Uy! Te atrapó un atrapabot. Vuelves a la entrada.",3);
    J.tx=J.ox=nv.ini[0];J.ty=J.oy=nv.ini[1];J.fx=J.tx;J.fy=J.ty;J.mov=false;J.ruta=null;J.prog=0;J.invul=2.5;J.hist=[];
    J.seg.forEach(function(s){s.fx=J.fx;s.fy=J.fy;});
    bots.forEach(function(o){if(o.estado==="persigue"||o===b){o.estado="mareado";o.t=1.5;}});
    if(cfg.alCambio)cfg.alCambio();
  }
  function silbato(){
    if(J.silbatos<=0||J.fin)return false;J.silbatos--;son(1568,.5,"square",.1,1318);vibra(30);var n=0;
    bots.forEach(function(b){if(Math.abs(b.fx-J.fx)+Math.abs(b.fy-J.fy)<=6){b.estado="mareado";b.t=0;n++;}});
    PART.push({x:J.fx+.5,y:J.fy+.2,v:.8,v0:.8,k:"onda"});
    aviso(n?"¡Fiiiu! "+n+(n===1?" atrapabot mareado":" atrapabots mareados")+" 💫":"¡Fiiiu! No había atrapabots cerca.");if(cfg.alCambio)cfg.alCambio();return true;
  }
  function gana(){
    J.fin=true;J.mov=false;melodia([523,659,784,1046,1318],120);vibra([40,30,40]);
    for(var i=0;i<40;i++)PART.push({x:nv.salida[0]+.5,y:nv.salida[1]+.3,vx:(Math.random()-.5)*5,vy:-Math.random()*5-1,v:2,v0:2,k:"confeti",c:["#ff6a88","#ffd34d","#3ccf6e","#33b6ff","#b48cff"][i%5]});
    setTimeout(function(){if(cfg.alGanar&&L.activo)cfg.alGanar({sustos:J.sustos,golos:J.golos,t:J.t,mascotas:masc.map(function(m){return m.m;})});},1500);
  }
  function actualiza(dt){
    J.t+=dt;if(J.msgT>0)J.msgT-=dt;if(J.invul>0)J.invul-=dt;if(J.flash>0)J.flash-=dt*2;
    mueveJugador(dt);mueveBots(dt);
    for(var i=PART.length-1;i>=0;i--){var p=PART[i];p.v-=dt;if(p.v<=0){PART.splice(i,1);continue;}if(p.vx!=null){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=4*dt;}}
  }

  /* ---------- dibujo ---------- */
  function haciaPantalla(x,y){return [x*ts-J.cam.x,y*ts-J.cam.y];}
  function dibuja(){
    g.setTransform(D,0,0,D,0,0);g.fillStyle=Z.fondo;g.fillRect(0,0,W,H);
    var mw=nv.W*ts,mh=nv.H*ts,cx=(J.fx+.5)*ts-W/2,cy=(J.fy+.5)*ts-H/2;
    cx=mw<=W?(mw-W)/2:clamp(cx,0,mw-W);cy=mh+ts*.4<=H?(mh-H)/2:clamp(cy,-ts*.4,mh+ts*.4-H);
    if(!J.cam.ok){J.cam.x=cx;J.cam.y=cy;J.cam.ok=true;}else{J.cam.x=lerp(J.cam.x,cx,.14);J.cam.y=lerp(J.cam.y,cy,.14);}
    var md=mapa.md;g.drawImage(mapa,J.cam.x*md,J.cam.y*md+ts*.4*0,W*md,H*md,0,0,W,H);
    /* linternas de los bots */
    if(!nv.noche)haces(false);
    /* objetos */
    var t=J.t,ents=[];
    items.forEach(function(it){if(!it.on)return;var p=haciaPantalla(it.x+.5,it.y+.62),fl=Math.sin(t*3+it.x)*ts*.05;
      if(p[0]<-ts||p[0]>W+ts||p[1]<-ts||p[1]>H+ts)return;
      elipse(g,p[0],p[1],ts*.16,ts*.05,"rgba(0,0,0,.15)");
      if(it.k==="golosina"){g.save();g.translate(p[0],p[1]-ts*.25+fl);g.rotate(-.5);g.fillStyle="#fff3e0";rr(g,-ts*.16,-ts*.05,ts*.32,ts*.1,ts*.05);g.fill();[-1,1].forEach(function(s){circ(g,s*ts*.16,-ts*.05,ts*.06,"#fff3e0");circ(g,s*ts*.16,ts*.05,ts*.06,"#fff3e0");});
        g.strokeStyle="#d9b98a";g.lineWidth=1;rr(g,-ts*.16,-ts*.05,ts*.32,ts*.1,ts*.05);g.stroke();g.restore();}
      else if(it.k==="llave"){g.save();g.translate(p[0],p[1]-ts*.3+fl);g.shadowColor="#ffd34d";g.shadowBlur=10;g.strokeStyle="#f5b700";g.lineWidth=ts*.06;g.beginPath();g.arc(-ts*.1,0,ts*.09,0,7);g.moveTo(-ts*.01,0);g.lineTo(ts*.2,0);g.moveTo(ts*.14,0);g.lineTo(ts*.14,ts*.07);g.moveTo(ts*.2,0);g.lineTo(ts*.2,ts*.08);g.stroke();g.restore();}
      else{g.font=(ts*.42|0)+"px system-ui";g.textAlign="center";g.textBaseline="middle";g.fillText("📯",p[0],p[1]-ts*.3+fl);}});
    /* entidades ordenadas por profundidad */
    ents.push({y:nv.salida[1]+.5,f:function(){var p=haciaPantalla(nv.salida[0]+.5,nv.salida[1]+.85);furgoneta(p[0],p[1],ts,t,masc.every(function(m){return m.est==="sigue";}));}});
    masc.forEach(function(m){if(m.est==="espera")ents.push({y:m.y+.5,f:function(){var p=haciaPantalla(m.x+.5,m.y+.8);dibujaMascota(g,m.m,p[0],p[1],ts*.72,{t:t+m.i,gesto:m.jaula?"miedo":"normal",dir:1});
        if(m.jaula)jaula(p[0],p[1],ts);else{var b=Math.sin(t*4+m.i)*3;g.font=(ts*.3|0)+"px system-ui";g.textAlign="center";g.fillText("❓",p[0]+ts*.3,p[1]-ts*.85+b);}}});
      else if(m.est==="sigue")ents.push({y:m.fy+.5,f:function(){var p=haciaPantalla(m.fx+.5,m.fy+.82);dibujaMascota(g,m.m,p[0],p[1],ts*.6,{t:t+m.i,paso:m.paso,dir:m.d,gesto:J.fin?"feliz":"normal",salto:J.fin?Math.abs(Math.sin(t*6+m.i))*.3:0});}});});
    ents.push({y:J.fy+.5,f:function(){var p=haciaPantalla(J.fx+.5,J.fy+.86);if(J.invul>0&&(t*10|0)%2)return;g.globalAlpha=J.esc?.45:1;dibujaHeroe(g,p[0],p[1],ts*.9,{d:[3,2,0,1][J.d]||0,paso:J.mov?J.paso:0});g.globalAlpha=1;}});
    bots.forEach(function(b){ents.push({y:b.fy+.5,f:function(){var p=haciaPantalla(b.fx+.5,b.fy+.85);dibujaBot(g,p[0],p[1],ts*.85,{estado:b.estado,d:b.d,x:b.tx},t);}});});
    for(var y=0;y<nv.H;y++)for(var x=0;x<nv.W;x++)if(nv.t[y*nv.W+x]===2)(function(x,y){ents.push({y:y+.55,f:function(){arbusto(x,y,t);}});})(x,y);
    ents.sort(function(a,b){return a.y-b.y;});
    for(var i=0;i<ents.length;i++)ents[i].f();
    /* noche */
    if(nv.noche)noche();
    if(nv.noche)haces(true);
    /* partículas */
    for(i=0;i<PART.length;i++){var pa=PART[i],pp=haciaPantalla(pa.x,pa.y),al=Math.min(1,pa.v/pa.v0*1.4);g.globalAlpha=al;
      if(pa.k==="corazon")corazon(g,pp[0],pp[1],ts*.1,"#ff5c8a");
      else if(pa.k==="chispa")estrella4(g,pp[0],pp[1],ts*.04,"#ffe14d");
      else if(pa.k==="confeti"){g.fillStyle=pa.c;g.fillRect(pp[0],pp[1],ts*.12,ts*.07);}
      else if(pa.k==="onda"){g.strokeStyle="rgba(255,255,255,.8)";g.lineWidth=3;g.beginPath();g.arc(pp[0],pp[1],(1-pa.v/pa.v0)*ts*6,0,7);g.stroke();}}
    g.globalAlpha=1;
    if(op.flecha!==false&&!J.fin)flecha();
    if(J.flash>0){g.fillStyle="rgba(255,80,90,"+(J.flash*.35)+")";g.fillRect(0,0,W,H);}
    if(J.msgT>0&&J.msg)mensaje();
    if(J.pausa){g.fillStyle="rgba(0,0,0,.35)";g.fillRect(0,0,W,H);}
  }
  function haces(luz){
    bots.forEach(function(b){if(b.estado==="mareado")return;var n=A.alcanceVista(nv,{x:b.tx,y:b.ty,d:b.d},nv.rango);if(!n)return;
      var d=DIR[b.d],o=haciaPantalla(b.fx+.5,b.fy+.5),f=[o[0]+d[0]*(n+.45)*ts,o[1]+d[1]*(n+.45)*ts],px=-d[1],py=d[0];
      var w0=ts*.12,w1=ts*.42,col=b.estado==="persigue"?"255,80,90":"255,232,120";
      var gr=g.createLinearGradient(o[0],o[1],f[0],f[1]);gr.addColorStop(0,"rgba("+col+","+(luz?.55:.42)+")");gr.addColorStop(1,"rgba("+col+",0)");
      if(luz){g.save();g.globalCompositeOperation="lighter";}
      g.fillStyle=gr;g.beginPath();g.moveTo(o[0]+px*w0,o[1]+py*w0);g.lineTo(f[0]+px*w1,f[1]+py*w1);g.lineTo(f[0]-px*w1,f[1]-py*w1);g.lineTo(o[0]-px*w0,o[1]-py*w0);g.closePath();g.fill();
      if(luz)g.restore();});
  }
  function noche(){
    if(!capaN){capaN=document.createElement("canvas");capaN.width=Math.round(W*D);capaN.height=Math.round(H*D);}
    var q=capaN.getContext("2d");q.setTransform(D,0,0,D,0,0);q.globalCompositeOperation="source-over";q.clearRect(0,0,W,H);q.fillStyle="rgba(8,12,34,.9)";q.fillRect(0,0,W,H);
    q.globalCompositeOperation="destination-out";
    function hueco(x,y,r){var p=haciaPantalla(x,y),gr=q.createRadialGradient(p[0],p[1],r*.25,p[0],p[1],r);gr.addColorStop(0,"rgba(0,0,0,1)");gr.addColorStop(1,"rgba(0,0,0,0)");q.fillStyle=gr;q.beginPath();q.arc(p[0],p[1],r,0,7);q.fill();}
    hueco(J.fx+.5,J.fy+.5,ts*3.4);hueco(nv.salida[0]+.5,nv.salida[1]+.5,ts*1.3);
    for(var i=0;i<6;i++){var a=J.t*.4+i*1.7;hueco(J.fx+.5+Math.cos(a)*5,J.fy+.5+Math.sin(a*1.3)*4,ts*.35);}
    g.setTransform(1,0,0,1,0,0);g.drawImage(capaN,0,0);g.setTransform(D,0,0,D,0,0);
    for(i=0;i<6;i++){var b=J.t*.4+i*1.7,p=haciaPantalla(J.fx+.5+Math.cos(b)*5,J.fy+.5+Math.sin(b*1.3)*4);circ(g,p[0],p[1],2.5,"rgba(255,245,150,"+(.5+.5*Math.sin(J.t*3+i))+")");}
  }
  function arbusto(x,y,t){var p=haciaPantalla(x+.5,y+.9);if(p[0]<-ts||p[0]>W+ts||p[1]<-ts||p[1]>H+ts*1.5)return;
    var sw=Math.sin(t*2+x)*ts*.02,hid=J.esc&&J.tx===x&&J.ty===y;
    elipse(g,p[0],p[1],ts*.48,ts*.1,"rgba(0,0,0,.18)");
    var cs=Z.nieve?["#dfe9f5","#ffffff"]:[oscuro(Z.arb,.1),claro(Z.arb,.15)];
    [[-.25,-.28,.3],[.25,-.28,.3],[0,-.45,.33],[-.12,-.18,.28],[.14,-.16,.28]].forEach(function(b,i){circ(g,p[0]+b[0]*ts+sw,p[1]+b[1]*ts,b[2]*ts,i<3?cs[0]:cs[1]);});
    if(!Z.nieve)[[-.2,-.4],[.18,-.5],[.05,-.25]].forEach(function(b){circ(g,p[0]+b[0]*ts+sw,p[1]+b[1]*ts,ts*.045,Z.deco[0]);});
    if(hid){g.font=(ts*.3|0)+"px system-ui";g.textAlign="center";g.fillText("👀",p[0]+sw,p[1]-ts*.3);}}
  function jaula(x,y,s){g.strokeStyle="#6b7280";g.lineWidth=Math.max(1.5,s*.04);rr(g,x-s*.38,y-s*.82,s*.76,s*.82,s*.08);g.stroke();
    for(var i=1;i<5;i++){g.beginPath();g.moveTo(x-s*.38+s*.76*i/5,y-s*.82);g.lineTo(x-s*.38+s*.76*i/5,y);g.stroke();}
    g.fillStyle="#f5b700";rr(g,x-s*.1,y-s*.42,s*.2,s*.16,s*.03);g.fill();g.strokeStyle="#b98400";g.lineWidth=s*.035;g.beginPath();g.arc(x,y-s*.42,s*.065,Math.PI,0);g.stroke();}
  function furgoneta(x,y,s,t,lista){
    g.save();g.translate(x,y);elipse(g,0,0,s*.55,s*.1,"rgba(0,0,0,.2)");
    if(lista){var gl=g.createRadialGradient(0,-s*.4,4,0,-s*.4,s*1.1);gl.addColorStop(0,"rgba(255,240,140,"+(.45+.2*Math.sin(t*4))+")");gl.addColorStop(1,"rgba(255,240,140,0)");g.fillStyle=gl;g.fillRect(-s*1.1,-s*1.5,s*2.2,s*1.6);}
    var gb=g.createLinearGradient(0,-s*.8,0,-s*.1);gb.addColorStop(0,"#ffffff");gb.addColorStop(1,"#dfe6f0");g.fillStyle=gb;rr(g,-s*.5,-s*.78,s*1,s*.66,s*.14);g.fill();
    g.fillStyle="#6ec6ff";rr(g,-s*.42,-s*.7,s*.36,s*.22,s*.06);g.fill();rr(g,s*.02,-s*.7,s*.4,s*.22,s*.06);g.fill();
    g.fillStyle="#ff7aa2";g.fillRect(-s*.5,-s*.38,s*1,s*.07);
    circ(g,0,-s*.24,s*.08,"#ff7aa2");[-1,1].forEach(function(q){circ(g,q*s*.07,-s*.35,s*.035,"#ff7aa2");});circ(g,-s*.12,-s*.3,s*.03,"#ff7aa2");circ(g,s*.12,-s*.3,s*.03,"#ff7aa2");
    circ(g,-s*.3,-s*.1,s*.1,"#30343c");circ(g,s*.3,-s*.1,s*.1,"#30343c");circ(g,-s*.3,-s*.1,s*.045,"#c9ced6");circ(g,s*.3,-s*.1,s*.045,"#c9ced6");
    g.restore();
    g.font="800 "+Math.max(10,s*.22|0)+"px system-ui,sans-serif";g.textAlign="center";g.fillStyle=lista?"#1f7a3f":"rgba(30,40,60,.75)";g.fillText(lista?"¡Sube aquí!":"SALIDA",x,y-s*.9);
  }
  function flecha(){
    var obj=null,best=1e9;
    masc.forEach(function(m){if(m.est!=="espera")return;var d=Math.abs(m.x-J.fx)+Math.abs(m.y-J.fy);if(d<best){best=d;obj=[m.x,m.y,EMO[m.m.esp]||"🐾"];}});
    if(!obj)obj=[nv.salida[0],nv.salida[1],"🚐"];
    var p=haciaPantalla(obj[0]+.5,obj[1]+.5);if(p[0]>ts*.5&&p[0]<W-ts*.5&&p[1]>ts*.5&&p[1]<H-ts*.5)return;
    var c=[W/2,H/2],ang=Math.atan2(p[1]-c[1],p[0]-c[0]),m=ts*.55,ex=clamp(c[0]+Math.cos(ang)*W,m,W-m),ey=clamp(c[1]+Math.sin(ang)*H,m,H-m);
    var k=Math.min((W/2-m)/Math.abs(Math.cos(ang)||1e-6),(H/2-m)/Math.abs(Math.sin(ang)||1e-6));ex=c[0]+Math.cos(ang)*k;ey=c[1]+Math.sin(ang)*k;
    g.save();g.translate(ex,ey);circ(g,0,0,ts*.38,"rgba(255,255,255,.92)");g.rotate(ang);g.fillStyle="#ff7a45";g.beginPath();g.moveTo(ts*.5,0);g.lineTo(ts*.3,-ts*.13);g.lineTo(ts*.3,ts*.13);g.fill();g.restore();
    g.font=(ts*.36|0)+"px system-ui";g.textAlign="center";g.textBaseline="middle";g.fillText(obj[2],ex,ey+1);
  }
  function mensaje(){var fs=Math.max(13,Math.min(17,W*.04));g.font="800 "+fs+"px system-ui,sans-serif";g.textAlign="center";g.textBaseline="middle";
    var lineas=partir(J.msg,W*.82),h=lineas.length*fs*1.3+16,y=H-h-12,w=0;lineas.forEach(function(l){w=Math.max(w,g.measureText(l).width);});
    g.globalAlpha=Math.min(1,J.msgT*2);g.fillStyle="rgba(255,255,255,.95)";rr(g,W/2-w/2-14,y,w+28,h,14);g.fill();g.fillStyle="#2b2340";lineas.forEach(function(l,i){g.fillText(l,W/2,y+8+fs*.65+i*fs*1.3);});g.globalAlpha=1;}
  function partir(t,mx){var p=t.split(" "),l=[],a="";p.forEach(function(w){var b=a?a+" "+w:w;if(g.measureText(b).width>mx&&a){l.push(a);a=w;}else a=b;});if(a)l.push(a);return l;}

  /* ---------- controles ---------- */
  function dirDeTecla(k){return {ArrowRight:0,d:0,D:0,ArrowLeft:1,a:1,A:1,ArrowDown:2,s:2,S:2,ArrowUp:3,w:3,W:3}[k];}
  var teclas=[];
  function tecla(e){if(e.target&&/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
    if(e.type==="keydown"&&(e.key===" "||e.key==="Enter")){if(silbato())e.preventDefault();return;}
    var d=dirDeTecla(e.key);if(d==null)return;e.preventDefault();
    if(e.type==="keydown"){if(teclas.indexOf(d)<0)teclas.push(d);J.ruta=null;J.sigue=false;}else{var i=teclas.indexOf(d);if(i>=0)teclas.splice(i,1);}
    J.quiere=teclas.length?teclas[teclas.length-1]:-1;}
  document.addEventListener("keydown",tecla);document.addEventListener("keyup",tecla);
  var toque=null;
  function abajo(e){toque={x:e.clientX,y:e.clientY,t:Date.now(),id:e.pointerId};try{cv.setPointerCapture(e.pointerId);}catch(x){}e.preventDefault();}
  function mueve(e){if(!toque||toque.id!==e.pointerId||toque.usado)return;var dx=e.clientX-toque.x,dy=e.clientY-toque.y;
    if(Math.abs(dx)+Math.abs(dy)>22){var d=Math.abs(dx)>Math.abs(dy)?(dx>0?0:1):(dy>0?2:3);J.quiere=d;J.sigue=true;J.ruta=null;toque.usado=true;toque.x=e.clientX;toque.y=e.clientY;toque.usado=false;}}
  function arriba(e){if(!toque||toque.id!==e.pointerId)return;var dx=e.clientX-toque.x,dy=e.clientY-toque.y,quieto=Math.abs(dx)+Math.abs(dy)<10&&Date.now()-toque.t<350;toque=null;
    if(quieto){var r=cv.getBoundingClientRect(),x=Math.floor((e.clientX-r.left+J.cam.x)/ts),y=Math.floor((e.clientY-r.top+J.cam.y)/ts);
      if(libre(x,y)){var ruta=A.camino(nv,[J.tx,J.ty],[x,y]);if(ruta&&ruta.length>1){J.ruta=ruta.slice(1);J.quiere=-1;J.sigue=false;marca={x:x,y:y,t:.6};}}}}
  var marca=null;
  cv.addEventListener("pointerdown",abajo);cv.addEventListener("pointermove",mueve);cv.addEventListener("pointerup",arriba);cv.addEventListener("pointercancel",function(){toque=null;});

  /* ---------- bucle ---------- */
  var L={activo:true,raf:0,ult:0};
  function paso(ts2){if(!L.activo)return;L.raf=requestAnimationFrame(paso);if(!L.ult)L.ult=ts2;var dt=Math.min(.05,(ts2-L.ult)/1000);L.ult=ts2;
    if(!J.pausa)actualiza(dt);dibuja();
    if(marca){marca.t-=dt;if(marca.t>0){var p=haciaPantalla(marca.x+.5,marca.y+.5);g.strokeStyle="rgba(255,255,255,"+marca.t+")";g.lineWidth=3;g.beginPath();g.arc(p[0],p[1],ts*(.5-marca.t*.3),0,7);g.stroke();}else marca=null;}}
  function alRedim(){mide();}
  mide();window.addEventListener("resize",alRedim);L.raf=requestAnimationFrame(paso);
  return {J:J,bots:bots,masc:masc,
    dir:function(d,on){if(on){J.quiere=d;J.sigue=false;J.ruta=null;}else if(J.quiere===d)J.quiere=-1;},
    silbato:silbato,pausa:function(v){J.pausa=v==null?!J.pausa:!!v;L.ult=0;return J.pausa;},
    mapaMini:function(c){var q=c.getContext("2d"),k=Math.min(c.width/nv.W,c.height/nv.H);q.clearRect(0,0,c.width,c.height);
      var ox=(c.width-nv.W*k)/2,oy=(c.height-nv.H*k)/2;
      for(var y=0;y<nv.H;y++)for(var x=0;x<nv.W;x++){if(!expl[y*nv.W+x])continue;var v=nv.t[y*nv.W+x];q.fillStyle=v===1?"#3f7d4a":v===2?"#7fd36f":"#f4f1e6";q.fillRect(ox+x*k,oy+y*k,k+.3,k+.3);}
      masc.forEach(function(m){if(m.est==="espera"&&expl[m.y*nv.W+m.x]){q.fillStyle="#ff5c8a";q.fillRect(ox+m.x*k-1,oy+m.y*k-1,k+2,k+2);}});
      if(expl[nv.salida[1]*nv.W+nv.salida[0]]){q.fillStyle="#2b8cff";q.fillRect(ox+nv.salida[0]*k-1,oy+nv.salida[1]*k-1,k+2,k+2);}
      q.fillStyle="#ff7a00";q.beginPath();q.arc(ox+(J.fx+.5)*k,oy+(J.fy+.5)*k,Math.max(2.5,k*.8),0,7);q.fill();},
    _paso:function(s){for(var i=0;i<s*60;i++)actualiza(1/60);dibuja();},
    _ir:function(x,y){var r=A.camino(nv,[J.tx,J.ty],[x,y]);if(r)J.ruta=r.slice(1);},
    para:function(){L.activo=false;if(L.raf)cancelAnimationFrame(L.raf);window.removeEventListener("resize",alRedim);document.removeEventListener("keydown",tecla);document.removeEventListener("keyup",tecla);}
  };
}

/* ===================== EL JARDÍN ===================== */
var DECOS=[
  {k:"flores",n:"Flores",e:"🌷",precio:4},{k:"cama",n:"Camita",e:"🛏️",precio:8},{k:"farol",n:"Farolito",e:"🏮",precio:10},{k:"banco",n:"Banco",e:"🪑",precio:12},
  {k:"casita",n:"Casita",e:"🏠",precio:16},{k:"arbol",n:"Árbol",e:"🌳",precio:20},{k:"fuente",n:"Fuente",e:"⛲",precio:26},{k:"pelotas",n:"Piscina de pelotas",e:"🔴",precio:30},
  {k:"estanque",n:"Estanque",e:"🪷",precio:34},{k:"arcoiris",n:"Arcoíris",e:"🌈",precio:50}
];
function deco(k){for(var i=0;i<DECOS.length;i++)if(DECOS[i].k===k)return DECOS[i];return DECOS[0];}
var HORA=null;
function horaDia(){if(HORA!=null)return HORA;var h=new Date().getHours()+new Date().getMinutes()/60;return h;}
function esNoche(){var h=horaDia();return h>=21.5||h<6.5;}

function crearJardin(cv,cfg){
  var g=cv.getContext("2d"),W=0,H=0,D=1,fondo=null,yL=0,base=40;
  var demo=!!cfg.demo, lista=cfg.mascotas||enJardin();
  var PETS=lista.map(function(m,i){var R=A.rng("j"+m.id);return {m:m,u:.15+R()*.7,v:.25+R()*.65,tu:0,tv:0,est:"quieto",t:R()*2,dir:R()<.5?1:-1,paso:0,salto:0,zz:0,ped:0};});
  var cuenco={u:.12,v:.18};
  var bola=null,modo=null,PART=[],T0=0;
  function mide(){var r=cv.parentNode.getBoundingClientRect(),w=Math.max(260,Math.round(r.width)),full=document.body.classList.contains("ap-full")&&!demo;
    var h=cfg.alto||(full?Math.round(window.innerHeight-(cfg.reserva||0)):Math.round(Math.min(window.innerHeight*.6,w*.78)));h=Math.max(220,h);D=Math.min(2,window.devicePixelRatio||1);
    if(w===W&&h===H&&fondo)return;W=w;H=h;cv.width=Math.round(W*D);cv.height=Math.round(H*D);cv.style.height=H+"px";yL=H*.26;base=Math.min(W,H)*.15;fondo=null;}
  function aPant(u,v){return [W*(.04+u*.92),yL+(H-yL)*(.06+v*.9)];}
  function escala(v){return .72+v*.42;}
  function pintaFondo(){
    var c=document.createElement("canvas");c.width=Math.round(W*D);c.height=Math.round(H*D);var q=c.getContext("2d");q.scale(D,D);
    var h=horaDia(),noche=esNoche(),tarde=h>=18&&h<21,mañana=h>=7&&h<9;
    var cielo=noche?["#0f1846","#2a2f6e"]:tarde?["#ff9a7a","#ffd2a0"]:mañana?["#9fd8ff","#ffe8c8"]:["#7cc8ff","#d6f0ff"];
    var gs=q.createLinearGradient(0,0,0,yL);gs.addColorStop(0,cielo[0]);gs.addColorStop(1,cielo[1]);q.fillStyle=gs;q.fillRect(0,0,W,yL+2);
    if(noche){var R=A.rng("st");for(var i=0;i<50;i++){q.fillStyle="rgba(255,255,255,"+(.4+R()*.6)+")";q.fillRect(R()*W,R()*yL*.8,1.5,1.5);}circ(q,W*.82,yL*.3,Math.min(W,H)*.045,"#fff6d8");}
    else{var sx=W*(tarde?.2:.8),sy=yL*(tarde?.7:.3);var gl=q.createRadialGradient(sx,sy,4,sx,sy,yL);gl.addColorStop(0,"rgba(255,250,210,.9)");gl.addColorStop(1,"rgba(255,250,210,0)");q.fillStyle=gl;q.fillRect(0,0,W,yL);circ(q,sx,sy,Math.min(W,H)*.05,"#fff8c8");
      q.fillStyle="rgba(255,255,255,.85)";[[.25,.3],[.6,.2]].forEach(function(n){var x=W*n[0],y=yL*n[1];circ(q,x,y,18,"#fff");circ(q,x+18,y-6,22,"#fff");circ(q,x+38,y,16,"#fff");});}
    q.fillStyle=noche?"#2a4a3a":"#7cc86a";q.beginPath();q.moveTo(0,yL);for(var x=0;x<=W;x+=10)q.lineTo(x,yL-14-Math.sin(x*.012)*10-Math.sin(x*.031)*6);q.lineTo(W,yL);q.fill();
    var gp=q.createLinearGradient(0,yL,0,H);gp.addColorStop(0,noche?"#3d6b4a":"#8fd46d");gp.addColorStop(1,noche?"#2a5038":"#6cbf55");q.fillStyle=gp;q.fillRect(0,yL,W,H-yL);
    q.fillStyle=noche?"rgba(255,255,255,.03)":"rgba(255,255,255,.08)";for(var s=0;s<8;s++)if(s%2)q.fillRect(0,yL+(H-yL)*s/8,W,(H-yL)/8);
    var R2=A.rng("hierba");for(i=0;i<70;i++){var gx=R2()*W,gy=yL+8+R2()*(H-yL-8);q.strokeStyle=noche?"rgba(120,190,130,.4)":"rgba(60,140,60,.45)";q.lineWidth=1.3;q.beginPath();q.moveTo(gx,gy);q.lineTo(gx-2,gy-6);q.moveTo(gx+2,gy);q.lineTo(gx+3,gy-7);q.stroke();
      if(R2()<.25){circ(q,gx+6,gy-3,2.5,["#ff8fb1","#ffe066","#ffffff","#b9a6ff"][(R2()*4)|0]);}}
    q.fillStyle=noche?"#c9b89a":"#fff5e6";for(x=4;x<W;x+=16){rr(q,x,yL-20,10,26,4);q.fill();}q.fillRect(0,yL-12,W,4);q.fillRect(0,yL-2,W,4);
    fondo=c;fondo.noche=noche;
  }
  /* decorados del jardín */
  function dibujaDeco(d,x,y,s,t){
    var k=d.k;
    if(k==="flores"){elipse(g,x,y,s*.4,s*.12,"#6b4a2b");for(var i=0;i<5;i++){var fx=x+(i-2)*s*.16,fy=y-s*.15-Math.abs(i-2)*-s*.03;g.strokeStyle="#3c9a4a";g.lineWidth=2;g.beginPath();g.moveTo(fx,y-2);g.lineTo(fx,fy);g.stroke();
      var c=["#ff6a88","#ffd34d","#b48cff","#ff9a3c","#ffffff"][i];for(var p=0;p<5;p++)circ(g,fx+Math.cos(p*1.26+t)*s*.05,fy+Math.sin(p*1.26+t)*s*.05,s*.045,c);circ(g,fx,fy,s*.03,"#ffe14d");}}
    else if(k==="cama"){elipse(g,x,y,s*.45,s*.14,"rgba(0,0,0,.15)");elipse(g,x,y-s*.08,s*.42,s*.18,"#7aa6ff");elipse(g,x,y-s*.1,s*.32,s*.12,"#cfe0ff");}
    else if(k==="farol"){g.fillStyle="#4a4f5a";g.fillRect(x-2,y-s*.9,4,s*.9);var on=fondo&&fondo.noche;if(on){var gl=g.createRadialGradient(x,y-s*.9,2,x,y-s*.9,s*.6);gl.addColorStop(0,"rgba(255,230,150,.8)");gl.addColorStop(1,"rgba(255,230,150,0)");g.fillStyle=gl;g.fillRect(x-s*.6,y-s*1.5,s*1.2,s*1.2);}
      g.fillStyle=on?"#ffe58a":"#ffd0d0";rr(g,x-s*.1,y-s*1.02,s*.2,s*.22,4);g.fill();}
    else if(k==="banco"){g.fillStyle="#8a5a34";g.fillRect(x-s*.4,y-s*.3,s*.8,s*.08);g.fillRect(x-s*.4,y-s*.5,s*.8,s*.08);g.fillStyle="#5a3a20";g.fillRect(x-s*.36,y-s*.3,s*.06,s*.3);g.fillRect(x+s*.3,y-s*.3,s*.06,s*.3);}
    else if(k==="casita"){elipse(g,x,y,s*.5,s*.12,"rgba(0,0,0,.15)");g.fillStyle="#e8a25a";g.fillRect(x-s*.38,y-s*.5,s*.76,s*.5);g.fillStyle="#d9534f";g.beginPath();g.moveTo(x-s*.48,y-s*.48);g.lineTo(x,y-s*.88);g.lineTo(x+s*.48,y-s*.48);g.fill();
      g.fillStyle="#5a3a20";g.beginPath();g.arc(x,y-s*.16,s*.16,Math.PI,0);g.lineTo(x+s*.16,y);g.lineTo(x-s*.16,y);g.fill();g.fillStyle="#fff";g.font="700 "+(s*.13|0)+"px system-ui";g.textAlign="center";g.fillText("🐾",x,y-s*.4);}
    else if(k==="arbol"){elipse(g,x,y,s*.45,s*.12,"rgba(0,0,0,.15)");g.fillStyle="#7a5534";g.fillRect(x-s*.07,y-s*.6,s*.14,s*.6);
      [[0,-.95,.38],[-.25,-.75,.3],[.25,-.75,.3],[0,-.7,.3]].forEach(function(b,i){circ(g,x+b[0]*s,y+b[1]*s,b[2]*s,i?"#4fae4f":"#3c9a4a");});circ(g,x-s*.1,y-s*.95,s*.05,"#ff5a5a");circ(g,x+s*.18,y-s*.8,s*.05,"#ff5a5a");}
    else if(k==="fuente"){elipse(g,x,y-s*.05,s*.48,s*.16,"#b9c2cc");elipse(g,x,y-s*.08,s*.4,s*.12,"#7fd0ff");g.fillStyle="#b9c2cc";g.fillRect(x-s*.05,y-s*.55,s*.1,s*.45);elipse(g,x,y-s*.55,s*.18,s*.06,"#b9c2cc");
      g.strokeStyle="rgba(140,210,255,.9)";g.lineWidth=2;for(var j=-1;j<=1;j+=2){g.beginPath();g.moveTo(x,y-s*.6);g.quadraticCurveTo(x+j*s*.25,y-s*.85-Math.sin(t*6)*3,x+j*s*.32,y-s*.12);g.stroke();}}
    else if(k==="pelotas"){elipse(g,x,y-s*.05,s*.5,s*.18,"#3a8dff");elipse(g,x,y-s*.08,s*.44,s*.14,"#6fb1ff");var R=A.rng("pel");for(i=0;i<14;i++)circ(g,x+(R()-.5)*s*.75,y-s*.1+(R()-.5)*s*.18,s*.06,["#ff5a5a","#ffd34d","#3ccf6e","#ffffff","#b48cff"][i%5]);}
    else if(k==="estanque"){elipse(g,x,y,s*.62,s*.22,"#5aa3d6");elipse(g,x,y-s*.02,s*.54,s*.17,"#8fd0f5");elipse(g,x-s*.2,y,s*.1,s*.04,"#4fae4f");circ(g,x-s*.2,y-s*.03,s*.035,"#ff9ac0");elipse(g,x+s*.22,y+s*.02,s*.08,s*.03,"#4fae4f");
      g.strokeStyle="rgba(255,255,255,.6)";g.lineWidth=1;g.beginPath();g.ellipse(x+s*.05,y,s*.1+((t*20)%10),s*.03+((t*6)%3),0,0,7);g.stroke();}
    else if(k==="arcoiris"){var cs=["#ff5a5a","#ff9a3c","#ffd34d","#3ccf6e","#33b6ff","#9d63ff"];g.lineWidth=s*.07;cs.forEach(function(c,i){g.strokeStyle=c;g.beginPath();g.arc(x,y,s*(.9-i*.07),Math.PI,0);g.stroke();});
      circ(g,x-s*.9,y,s*.12,"#ffffff");circ(g,x+s*.9,y,s*.12,"#ffffff");}
  }
  function cuencoDib(x,y,s){elipse(g,x,y,s*.34,s*.1,"rgba(0,0,0,.15)");g.fillStyle="#ff7a9a";g.beginPath();g.ellipse(x,y-s*.08,s*.3,s*.12,0,0,Math.PI);g.lineTo(x-s*.3,y-s*.08);g.fill();elipse(g,x,y-s*.08,s*.3,s*.08,"#ffa8bd");
    if(P.cuenco.n>0){elipse(g,x,y-s*.09,s*.22,s*.05,"#c98a4b");g.font=(s*.24|0)+"px system-ui";g.textAlign="center";g.textBaseline="middle";g.fillText(A.comida(P.cuenco.tipo).e,x,y-s*.2);
      g.font="800 "+(s*.15|0)+"px system-ui";g.fillStyle="#fff";g.fillText("×"+P.cuenco.n,x+s*.34,y-s*.2);}}
  /* comportamiento */
  function elige(p){var n=esNoche();
    if(!demo&&P.cuenco.n>0&&p.m.h<85){p.est="aComer";p.tu=cuenco.u+(Math.random()-.5)*.08;p.tv=cuenco.v+.05;return;}
    if(p.despierta>0)n=false;
    if(n&&!demo){var cama=P.deco.filter(function(d){return d.k==="cama"||d.k==="casita";})[0];if(cama&&Math.random()<.7){p.tu=cama.u+(Math.random()-.5)*.06;p.tv=cama.v+.02;}else{p.tu=p.u;p.tv=p.v;}p.est="aDormir";return;}
    var r=Math.random();if(r<.6){p.est="camina";p.tu=clamp(p.u+(Math.random()-.5)*.5,.03,.97);p.tv=clamp(p.v+(Math.random()-.5)*.4,.05,.97);}else{p.est="quieto";p.t=1+Math.random()*2.5;}
  }
  function avanza(p,dt,vel){var du=p.tu-p.u,dv=p.tv-p.v,d=Math.sqrt(du*du+dv*dv);if(d<.01)return true;var st=Math.min(d,vel*dt);p.u+=du/d*st;p.v+=dv/d*st;p.paso+=st*14;if(Math.abs(du)>.002)p.dir=du>0?1:-1;return false;}
  function actualiza(dt){
    T0+=dt;
    PETS.forEach(function(p){p.t-=dt;if(p.despierta>0)p.despierta-=dt;if(p.salto>0)p.salto=Math.max(0,p.salto-dt*1.8);if(p.ped>0)p.ped-=dt;
      if(bola&&!bola.lleva&&p.est!=="duerme"&&p.persigue){p.tu=bola.u;p.tv=bola.v+.01;if(avanza(p,dt,.32)&&bola.z<.05){bola.lleva=p;p.persigue=false;p.est="feliz";p.t=1.4;p.salto=.6;premio(p,"juego");PETS.forEach(function(o){o.persigue=false;});}return;}
      if(p.est==="juega"&&!p.persigue){p.est="quieto";p.t=.5;}
      if(p.est==="quieto"||p.est==="feliz"){if(p.t<=0)elige(p);}
      else if(p.est==="camina"){if(avanza(p,dt,.07)){p.est="quieto";p.t=.8+Math.random()*2;}}
      else if(p.est==="aComer"){if(P.cuenco.n<=0){p.est="quieto";p.t=1;}else if(avanza(p,dt,.1)){p.est="come";p.t=2.6;}}
      else if(p.est==="come"){if(p.t<=0){if(P.cuenco.n>0){P.cuenco.n--;var fav=A.especie(p.m.esp).comida===P.cuenco.tipo;p.m.h=Math.min(100,p.m.h+40);premio(p,fav?"favorita":"comida");if(P.cuenco.n<=0)P.cuenco.tipo=null;guarda();if(cfg.alCambio)cfg.alCambio();}p.est="feliz";p.t=1;p.salto=.4;}}
      else if(p.est==="aDormir"){if(avanza(p,dt,.06)){p.est="duerme";}}
      else if(p.est==="duerme"){p.zz+=dt;if(!esNoche()||demo||p.despierta>0){p.est="quieto";p.t=1;}}});
    if(bola){if(bola.lleva){var q=bola.lleva;bola.u=q.u+q.dir*.03;bola.v=q.v+.005;bola.z=.06;bola.t=(bola.t||0)+dt;if(bola.t>1.6){bola=null;}}
      else{bola.u+=bola.vu*dt;bola.v+=bola.vv*dt;bola.vz-=2.4*dt;bola.z+=bola.vz*dt;if(bola.z<0){bola.z=0;bola.vz=-bola.vz*.5;bola.vu*=.7;bola.vv*=.7;}
        bola.u=clamp(bola.u,.02,.98);bola.v=clamp(bola.v,.03,.98);}}
    for(var i=PART.length-1;i>=0;i--){var pa=PART[i];pa.v-=dt;if(pa.v<=0){PART.splice(i,1);continue;}pa.x+=pa.vx*dt;pa.y+=pa.vy*dt;}
  }
  function premio(p,tipo){if(demo)return;var m=p.m,cor=1,xp=1;
    if(tipo==="favorita"){cor=2;xp=2;}if(tipo==="mimo"){m.c=Math.min(100,m.c+14);}if(tipo==="juego"){m.c=Math.min(100,m.c+8);}
    var antes=amistad(m);m.xp=(m.xp||0)+xp;P.corazones+=cor;
    var s=aPant(p.u,p.v);for(var i=0;i<(tipo==="favorita"?6:3);i++)PART.push({x:s[0]+(Math.random()-.5)*20,y:s[1]-base*escala(p.v)*.8,vx:(Math.random()-.5)*30,vy:-40-Math.random()*30,v:1.2,v0:1.2,k:"cor"});
    if(tipo==="favorita")PART.push({x:s[0],y:s[1]-base*escala(p.v)*1.15,vx:0,vy:-20,v:1.6,v0:1.6,k:"txt",t:"¡Mi favorita! +2 ❤️"});
    if(amistad(m)>antes){PART.push({x:s[0],y:s[1]-base*escala(p.v)*1.3,vx:0,vy:-14,v:2.2,v0:2.2,k:"txt",t:"¡Amistad nivel "+amistad(m)+"! 💖"});son(988,.25,"triangle",.14,1318);}
    else son(tipo==="favorita"?1175:880,.12,"triangle",.1);
    guarda();if(cfg.alCambio)cfg.alCambio();
  }
  function dibuja(){
    if(!fondo||fondo.noche!==esNoche())pintaFondo();
    g.setTransform(1,0,0,1,0,0);g.drawImage(fondo,0,0);g.setTransform(D,0,0,D,0,0);
    var ents=[];
    (demo?[]:P.deco).forEach(function(d){var s=aPant(d.u,d.v);ents.push({v:d.v,f:function(){dibujaDeco(d,s[0],s[1],base*1.25*escala(d.v),T0);}});});
    if(!demo){var cs=aPant(cuenco.u,cuenco.v);ents.push({v:cuenco.v,f:function(){cuencoDib(cs[0],cs[1],base*escala(cuenco.v));}});}
    PETS.forEach(function(p){var s=aPant(p.u,p.v);ents.push({v:p.v,f:function(){
      var ges=p.est==="duerme"?"duerme":p.est==="come"?"come":p.est==="feliz"||p.salto>0?"feliz":"normal";
      dibujaMascota(g,p.m,s[0],s[1],base*escala(p.v),{t:T0+p.u*9,paso:p.est==="camina"||p.est==="aComer"||p.est==="aDormir"||p.persigue?p.paso:0,dir:p.dir,gesto:ges,salto:p.salto});
      var sc=base*escala(p.v)*(p.m.tam||1);
      if(p.est==="duerme"){g.fillStyle="rgba(255,255,255,.9)";g.font="800 "+(sc*.2|0)+"px system-ui";g.textAlign="left";g.fillText("z",s[0]+sc*.3,s[1]-sc*.85-(p.zz*8%12));g.fillText("Z",s[0]+sc*.42,s[1]-sc*1-(p.zz*8%14));}
      else if(!demo&&(p.m.h<30||p.m.c<30)&&((T0+p.u*5)%6)<2.2){var e=p.m.h<30?A.comida(A.especie(p.m.esp).comida).e:"🤗";g.fillStyle="#fff";rr(g,s[0]+sc*.2,s[1]-sc*1.2,sc*.42,sc*.34,sc*.1);g.fill();g.font=(sc*.22|0)+"px system-ui";g.textAlign="center";g.textBaseline="middle";g.fillText(e,s[0]+sc*.41,s[1]-sc*1.03);}
    }});});
    if(bola){var bs=aPant(bola.u,bola.v);ents.push({v:bola.v+.001,f:function(){var r=base*.11*escala(bola.v);elipse(g,bs[0],bs[1],r,r*.35,"rgba(0,0,0,.18)");var by=bs[1]-r-bola.z*H*.5;
      var gb=g.createRadialGradient(bs[0]-r*.3,by-r*.3,1,bs[0],by,r);gb.addColorStop(0,"#fff7a0");gb.addColorStop(1,"#c8e21a");circ(g,bs[0],by,r,"#d4ee2a");g.fillStyle=gb;g.beginPath();g.arc(bs[0],by,r,0,7);g.fill();
      g.strokeStyle="#fff";g.lineWidth=1.5;g.beginPath();g.arc(bs[0]-r*.9,by,r*.8,-.8,.8);g.stroke();}});}
    ents.sort(function(a,b){return a.v-b.v;});ents.forEach(function(e){e.f();});
    if(!PETS.length&&!demo){g.fillStyle="rgba(255,255,255,.9)";rr(g,W*.1,H*.45,W*.8,H*.2,16);g.fill();g.fillStyle="#2b2340";g.font="800 "+Math.max(13,W*.035|0)+"px system-ui";g.textAlign="center";g.textBaseline="middle";
      g.fillText("Tu jardín espera a sus primeras mascotas 🐾",W/2,H*.53);g.font="600 "+Math.max(11,W*.028|0)+"px system-ui";g.fillText("Rescátalas en los laberintos y vivirán aquí.",W/2,H*.59);}
    PART.forEach(function(pa){g.globalAlpha=Math.min(1,pa.v/pa.v0*1.5);if(pa.k==="cor")corazon(g,pa.x,pa.y,7,"#ff5c8a");else{g.font="800 14px system-ui";g.textAlign="center";g.lineWidth=4;g.strokeStyle="rgba(0,0,0,.35)";g.strokeText(pa.t,pa.x,pa.y);g.fillStyle="#fff";g.fillText(pa.t,pa.x,pa.y);}});g.globalAlpha=1;
    if(modo==="decorar"){g.strokeStyle="rgba(255,255,255,.35)";g.setLineDash([4,6]);g.strokeRect(W*.04,yL+(H-yL)*.06,W*.92,(H-yL)*.9);g.setLineDash([]);}
  }
  function aMundo(cx,cy){var r=cv.getBoundingClientRect(),x=cx-r.left,y=cy-r.top;return {x:x,y:y,u:clamp((x/W-.04)/.92,0,1),v:clamp(((y-yL)/(H-yL)-.06)/.9,0,1),dentro:y>yL};}
  function petEn(x,y){var mejor=null;PETS.forEach(function(p){var s=aPant(p.u,p.v),sc=base*escala(p.v);if(x>s[0]-sc*.4&&x<s[0]+sc*.4&&y>s[1]-sc*.95&&y<s[1]+sc*.1){if(!mejor||p.v>mejor.v)mejor=p;}});return mejor;}
  var frote=null;
  if(!demo){
    cv.addEventListener("pointerdown",function(e){var w=aMundo(e.clientX,e.clientY);
      if(modo==="pelota"){if(!w.dentro)return;lanza(w.u,w.v);return;}
      if(modo==="decorar"){if(!w.dentro)return;if(cfg.alPoner)cfg.alPoner(w.u,w.v,decoEn(w.x,w.y));return;}
      if(modo==="mimos"){frote={id:e.pointerId,ult:0};try{cv.setPointerCapture(e.pointerId);}catch(x){}mimo(w.x,w.y);return;}
      var p=petEn(w.x,w.y);if(p){if(p.est==="duerme"){p.est="quieto";p.t=2;p.salto=.3;p.despierta=20;}if(cfg.alMascota)cfg.alMascota(p.m,p);}});
    cv.addEventListener("pointermove",function(e){if(modo==="mimos"&&frote&&frote.id===e.pointerId){var w=aMundo(e.clientX,e.clientY);mimo(w.x,w.y);}});
    cv.addEventListener("pointerup",function(){frote=null;});cv.addEventListener("pointercancel",function(){frote=null;});
  }
  function mimo(x,y){var p=petEn(x,y);if(!p)return;if(p.ped>0)return;p.ped=.45;p.salto=.25;if(p.est==="duerme"){p.est="quieto";p.t=2;}p.est="feliz";p.t=1.2;
    p.m.c=Math.min(100,p.m.c+5);p.frotes=(p.frotes||0)+1;var s=aPant(p.u,p.v);PART.push({x:s[0]+(Math.random()-.5)*20,y:s[1]-base*escala(p.v)*.8,vx:(Math.random()-.5)*20,vy:-40,v:1,v0:1,k:"cor"});
    if(p.frotes%4===0)premio(p,"mimo");else son(700+Math.random()*200,.06,"sine",.06);}
  function decoEn(x,y){var mejor=-1;P.deco.forEach(function(d,i){var s=aPant(d.u,d.v),sc=base*1.25*escala(d.v);if(Math.abs(x-s[0])<sc*.5&&y>s[1]-sc*.9&&y<s[1]+sc*.15)mejor=i;});return mejor;}
  function lanza(u,v){var p0=PETS.length?PETS[(Math.random()*PETS.length)|0]:null;bola={u:.5,v:.98,vu:(u-.5)*1.1,vv:(v-.98)*1.1,z:.05,vz:1.1,t:0};son(520,.1,"sine",.12,780);
    PETS.forEach(function(p){if(p.est==="duerme"){p.est="quieto";p.zz=0;p.despierta=8;}});
    var orden=PETS.slice().sort(function(a,b){return Math.abs(a.u-u)+Math.abs(a.v-v)-(Math.abs(b.u-u)+Math.abs(b.v-v));}).slice(0,3);
    orden.forEach(function(p){p.persigue=true;p.est="juega";});if(!orden.length&&p0){}}
  var L={activo:true,raf:0,ult:0};
  function paso(ts){if(!L.activo)return;L.raf=requestAnimationFrame(paso);if(!L.ult)L.ult=ts;var dt=Math.min(.05,(ts-L.ult)/1000);L.ult=ts;actualiza(dt);dibuja();}
  function alRedim(){mide();}
  mide();window.addEventListener("resize",alRedim);L.raf=requestAnimationFrame(paso);
  return {modo:function(m){modo=m;},PETS:PETS,lanza:lanza,
    salta:function(m,tipo){PETS.forEach(function(p){if(p.m===m){p.salto=.5;p.est="feliz";p.t=1.2;if(tipo)premio(p,tipo);}});},
    quita:function(m){for(var i=0;i<PETS.length;i++)if(PETS[i].m===m){PETS.splice(i,1);break;}},
    _paso:function(s){for(var i=0;i<s*60;i++)actualiza(1/60);dibuja();},
    para:function(){L.activo=false;if(L.raf)cancelAnimationFrame(L.raf);window.removeEventListener("resize",alRedim);}};
}

/* ===================== PANTALLAS ===================== */
var X={lab:null,jar:null,demo:null};
function panelEl(){return $("rapido-panel");}
function para(){if(X.lab){X.lab.para();X.lab=null;}if(X.jar){X.jar.para();X.jar=null;}if(X.demo){X.demo.para();X.demo=null;}clearInterval(X.reloj);}
function pinta(html,clase){para();var pn=panelEl();if(!pn)return null;pn.hidden=false;pn.innerHTML='<div class="rp '+(clase||"")+'">'+html+'</div>';
  try{if(pn.getBoundingClientRect().top<0)pn.scrollIntoView({block:"start"});}catch(e){}return pn.firstChild;}
function full(){return window.AxAprender?AxAprender.botonCompleta():'';}
function monedero(){return '<span class="rp-mon" title="Huesitos para comprar comida">🦴 <b id="rp-hue">'+P.huesos+'</b></span><span class="rp-mon rp-cor" title="Corazones para decorar">❤️ <b id="rp-cor">'+P.corazones+'</b></span>';}
function top(t,volver){return '<div class="rp-top">'+(volver?'<button type="button" class="rp-volver" id="rp-v" aria-label="Volver">‹</button>':'')+'<h3>'+t+'</h3><span class="rp-sp"></span>'+monedero()+full()+'</div>';}
function refrescaMonedero(){var a=$("rp-hue"),b=$("rp-cor");if(a)a.textContent=P.huesos;if(b)b.textContent=P.corazones;}
function capa(html){var c=$("rp-capa");if(!c)return null;c.innerHTML='<div class="rp-modal">'+html+'</div>';c.hidden=false;return c;}
function cierraCapa(){var c=$("rp-capa");if(c){c.hidden=true;c.innerHTML="";}}
function alerta(t){var a=$("rp-alerta");if(!a)return;a.textContent=t;a.classList.add("on");clearTimeout(X.alT);X.alT=setTimeout(function(){a.classList.remove("on");},2600);}
function retrato(m,tam,gesto){var c=document.createElement("canvas"),d=Math.min(2,window.devicePixelRatio||1);c.width=tam*d;c.height=tam*d;c.style.width=tam+"px";c.style.height=tam+"px";
  var q=c.getContext("2d");q.scale(d,d);dibujaMascota(q,m,tam/2,tam*.94,tam*.82,{t:1,gesto:gesto||"feliz"});return c;}
function estrellasTxt(e){return '★★★'.slice(0,e)+'<i>'+'★★★'.slice(e)+'</i>';}

function portada(){baja().then(function(c){if(c&&X.enPortada)portadaPinta();});portadaPinta();}
function portadaPinta(){
  var n=P.nivel,z=A.zonaDe(n),pets=P.mascotas.filter(function(m){return !m.adoptada;}),hambre=pets.filter(function(m){necesidades(m);return m.h<30||m.c<30;}).length;
  var g=pinta(top("🐾 Rescate Peludo")+
    '<div class="rp-hero"><canvas id="rp-demo"></canvas><div class="rp-hero-t"><b>Rescate Peludo</b><span>Rescata · Cuida · Decora</span></div></div>'+
    '<button type="button" class="rp-jugar" id="rp-jugar"><span class="rp-jugar-ico">▶</span><span><b>Rescatar · nivel '+n+'</b><small>'+z.e+' '+esc(z.n)+' · '+A.parametros(n).mascotas+(A.parametros(n).mascotas===1?' mascota':' mascotas')+' por rescatar</small></span></button>'+
    '<div class="rp-cards">'+
      '<button type="button" class="rp-card rp-c-jar" id="rp-jar"><span>🏡</span><b>Mi jardín</b><small>'+(pets.length?pets.length+(pets.length===1?' mascota':' mascotas')+(hambre?' · '+hambre+' te necesitan':' · todas felices'):'Aún vacío')+'</small></button>'+
      '<button type="button" class="rp-card" id="rp-niv"><span>🗺️</span><b>Laberintos</b><small>⭐ '+totalEstrellas()+' · zona '+(Math.floor((n-1)/A.POR_ZONA)+1)+'</small></button>'+
      '<button type="button" class="rp-card" id="rp-alb"><span>📖</span><b>Álbum</b><small>'+especiesVistas()+' de 10 especies</small></button>'+
      '<button type="button" class="rp-card" id="rp-aj"><span>⚙️</span><b>Ajustes</b><small>'+(P.op.ctrl==="cruceta"?'Cruceta':'Deslizar')+(P.op.tranquilo?' · tranquilo':'')+'</small></button>'+
    '</div>'+
    '<ul class="rp-pros"><li>🌿 Escóndete en los arbustos</li><li>🔦 Mira la linterna de los bots</li><li>🔑 Llaves para las jaulas</li><li>🍎 Cada especie tiene su comida favorita</li><li>🚫 Sin vidas ni anuncios</li></ul>'+
    '<p class="fine rp-nube">'+(usuario()?'Tus mascotas y tu jardín se guardan en tu cuenta.':'Tus mascotas se guardan en este teléfono. Entra con Google para guardarlas en tu cuenta.')+' <a href="#" class="guia-link" data-guia="rescate">¿Cómo se juega?</a></p>');
  if(!g)return;X.enPortada=true;
  $("rp-jugar").onclick=function(){juego(P.nivel);};$("rp-jar").onclick=jardin;$("rp-niv").onclick=niveles;$("rp-alb").onclick=album;$("rp-aj").onclick=ajustes;
  var muestra=pets.length?pets.slice(-5):[A.mascotaNueva("demo1"),A.mascotaNueva("demo4"),A.mascotaNueva("demo7"),A.mascotaNueva("demo9")];
  muestra=muestra.map(function(m){var c={};for(var k in m)c[k]=m[k];return c;});
  var cv=$("rp-demo");X.demo=crearJardin(cv,{demo:true,mascotas:muestra,alto:Math.round(Math.min(240,Math.max(170,cv.parentNode.getBoundingClientRect().width*.5)))});
}
function especiesVistas(){var s={};P.mascotas.forEach(function(m){s[m.esp]=1;});return Object.keys(s).length;}

function niveles(){
  X.enPortada=false;var html=top("🗺️ Laberintos",true)+'<div class="rp-zonas">',maxZ=Math.floor((P.nivel-1)/A.POR_ZONA)+1;
  for(var zi=0;zi<Math.max(6,maxZ+1);zi++){var z=A.ZONAS[zi%A.ZONAS.length],abierta=zi<maxZ,de=zi*A.POR_ZONA+1;
    html+='<div class="rp-zona z-'+z.id+(abierta?'':' cerrada')+'"><header><span>'+z.e+'</span><div><b>'+esc(z.n)+(zi>=A.ZONAS.length?' '+(Math.floor(zi/A.ZONAS.length)+1):'')+'</b><small>Niveles '+de+'–'+(de+A.POR_ZONA-1)+(z.noche?' · de noche, con linterna':'')+'</small></div></header>';
    if(abierta||zi===maxZ){html+='<div class="rp-nivs">';for(var n=de;n<de+A.POR_ZONA;n++){var e=P.est[n]||0,ok=n<=P.nivel;
      html+='<button type="button" data-n="'+n+'" class="'+(n===P.nivel?'actual':e?'hecho':'')+'"'+(ok?'':' disabled')+'><b>'+n+'</b><small>'+(e?estrellasTxt(e):ok?'·':'🔒')+'</small></button>';}html+='</div>';}
    else html+='<p class="fine">🔒 Termina la zona anterior.</p>';
    html+='</div>';if(!abierta)break;}
  var g=pinta(html+'</div>');if(!g)return;$("rp-v").onclick=portadaPinta;
  Array.prototype.forEach.call(g.querySelectorAll("[data-n]"),function(b){b.onclick=function(){juego(+b.getAttribute("data-n"));};});
}

/* ---------- el juego ---------- */
function juego(n){
  X.enPortada=false;var nv=A.nivel(n),z=A.zonaDe(n),pc=P.op.ctrl==="cruceta";
  var g=pinta('<div class="rp-top rp-top-j"><button type="button" class="rp-volver" id="rp-v" aria-label="Salir">‹</button><div class="rp-tit"><b>Nivel '+n+'</b><small>'+z.e+' '+esc(z.n)+(nv.noche?' · noche':'')+'</small></div><span class="rp-sp"></span>'+
      '<span class="rp-chip" id="rp-pets"></span><span class="rp-chip" id="rp-llaves" hidden></span>'+full()+'</div>'+
    '<div class="rp-lab" id="rp-lab"><canvas id="rp-cv"></canvas><canvas id="rp-mini" class="rp-mini" width="120" height="120" aria-hidden="true"></canvas>'+
      '<button type="button" class="rp-fl rp-pausa" id="rp-pausa" aria-label="Pausa">❚❚</button><button type="button" class="rp-fl rp-silbato" id="rp-sil" hidden>📯<i id="rp-nsil">1</i></button>'+
      (pc?'<div class="rp-cruz"><button type="button" data-d="3" aria-label="Arriba">▲</button><button type="button" data-d="1" aria-label="Izquierda">◀</button><button type="button" data-d="0" aria-label="Derecha">▶</button><button type="button" data-d="2" aria-label="Abajo">▼</button></div>':'')+
    '</div><p class="fine rp-ayuda">'+(pc?'Usa la cruceta':'Desliza el dedo para caminar')+' o toca una casilla para ir allí. Teclado: flechas y Espacio para el silbato.</p>'+
    '<div class="rp-capa" id="rp-capa" hidden></div><div class="rp-alerta" id="rp-alerta"></div>',"rp-j z-"+nv.zona);
  if(!g)return;
  var lab=X.lab=crearLaberinto($("rp-cv"),nv,{op:P.op,reserva:56,alCambio:hud,alGanar:function(r){gana(n,nv,r);}});
  function hud(){var J=lab.J,tot=lab.masc.length,res=J.seg.length;
    $("rp-pets").innerHTML=lab.masc.map(function(m){return '<i class="'+(m.est==="sigue"?'on':'')+'">'+(EMO[m.m.esp]||"🐾")+'</i>';}).join("")+' <b>'+res+'/'+tot+'</b>';
    var ll=$("rp-llaves");var tieneJaulas=lab.masc.some(function(m){return m.jaula;})||J.llaves>0;ll.hidden=!tieneJaulas;ll.innerHTML='🔑 '+J.llaves;
    var s=$("rp-sil");s.hidden=J.silbatos<=0;$("rp-nsil").textContent=J.silbatos;}
  hud();
  var mini=$("rp-mini");X.reloj=setInterval(function(){if(X.lab)X.lab.mapaMini(mini);},400);
  mini.onclick=function(){mini.classList.toggle("grande");};
  $("rp-sil").onclick=function(){lab.silbato();};
  Array.prototype.forEach.call(g.querySelectorAll(".rp-cruz button"),function(b){var d=+b.getAttribute("data-d");
    b.addEventListener("pointerdown",function(e){e.preventDefault();lab.dir(d,true);b.classList.add("on");try{b.setPointerCapture(e.pointerId);}catch(x){}});
    ["pointerup","pointercancel","lostpointercapture"].forEach(function(ev){b.addEventListener(ev,function(){lab.dir(d,false);b.classList.remove("on");});});});
  $("rp-v").onclick=function(){para();portadaPinta();};
  $("rp-pausa").onclick=function(){if(lab.J.fin)return;lab.pausa(true);capa('<h3>Pausa</h3><div class="rp-btns"><button type="button" class="rp-btn" id="rp-seg">▶ Seguir</button><button type="button" class="rp-btn sec" id="rp-rei">↻ Empezar de nuevo</button><button type="button" class="rp-btn sec" id="rp-sal">Salir</button></div>');
    $("rp-seg").onclick=function(){cierraCapa();lab.pausa(false);};$("rp-rei").onclick=function(){juego(n);};$("rp-sal").onclick=function(){para();portadaPinta();};};
  /* tarjetas de la primera vez */
  var intro=null;
  if(!P.vistas.intro)intro=['intro','¡A rescatar! 🐾','<ul class="rp-intro"><li><b>'+(pc?'Usa la cruceta':'Desliza el dedo')+'</b> para caminar, o <b>toca una casilla</b> y vas solo hasta allí.</li><li>Busca a las mascotas escondidas: al tocarlas te siguen en fila.</li><li>Llévalas a la <b>furgoneta 🚐</b> de la salida.</li><li>La flecha del borde te indica dónde está la más cercana.</li></ul>'];
  else if(nv.bots.length&&!P.vistas.bots)intro=['bots','¡Cuidado con los atrapabots! 🤖','<ul class="rp-intro"><li>Miran con su <b>linterna</b>: si entras en la luz, te ven.</li><li>Escóndete en un <b>arbusto 🌿</b>: ahí no te ven.</li><li>Si te atrapan vuelves a la entrada y la última mascota de la fila se esconde otra vez.</li></ul>'];
  else if(nv.llaves.length&&!P.vistas.llaves)intro=['llaves','Jaulas con candado 🔒','<p>Algunas mascotas están en una jaula. Busca una <b>llave 🔑</b> por el laberinto y vuelve a abrirla.</p>'];
  else if(nv.silbatos.length&&!P.vistas.silbato)intro=['silbato','El silbato 📯','<p>Si encuentras un silbato, tócalo (o pulsa Espacio) y los atrapabots cercanos se marean un rato.</p>'];
  else if(nv.noche&&!P.vistas.noche)intro=['noche','De noche 🌙','<p>Solo ves cerca de ti y de la furgoneta. Las linternas de los atrapabots sí se ven de lejos: aprovéchalo.</p>'];
  if(intro){lab.pausa(true);capa('<h3>'+intro[1]+'</h3>'+intro[2]+'<button type="button" class="rp-btn" id="rp-ok">¡Vamos!</button>');$("rp-ok").onclick=function(){P.vistas[intro[0]]=1;guarda();cierraCapa();lab.pausa(false);};}
}
function gana(n,nv,r){
  var est=A.estrellas(r.sustos,true),prev=P.est[n]||0,primera=!prev;
  P.est[n]=Math.max(prev,est);if(n>=P.nivel)P.nivel=n+1;
  var huesos=r.golos+(primera?r.mascotas.length*3:1)+est*2;P.huesos+=huesos;
  var nuevas=[];
  if(primera){r.mascotas.forEach(function(m){if(P.mascotas.some(function(x){return x.id===m.id;}))return;var c={};for(var k in m)c[k]=m[k];c.h=60;c.c=70;c.ts=Date.now();c.xp=0;c.nivel=n;c.jardin=enJardin().length<12;P.mascotas.push(c);nuevas.push(c);});}
  guarda();
  capa('<h3>¡Rescate completado!</h3><div class="rp-est">'+estrellasTxt(est)+'</div>'+
    '<p>'+(r.sustos===0?'¡Sin que te atrapen ni una vez!':r.sustos===1?'Te atraparon una vez.':'Te atraparon '+r.sustos+' veces.')+'</p>'+
    '<div class="rp-res"><span><small>Huesitos</small><b>+'+huesos+' 🦴</b></span><span><small>Golosinas</small><b>'+r.golos+'</b></span><span><small>Tiempo</small><b>'+Math.round(r.t)+' s</b></span></div>'+
    (nuevas.length?'<h4>¡Nuevos amigos para tu jardín!</h4><div class="rp-nuevas" id="rp-nuevas"></div>':primera?'':'<p class="fine">Estas mascotas ya viven en tu jardín: repetir da huesitos y estrellas.</p>')+
    '<div class="rp-btns">'+(nuevas.length?'<button type="button" class="rp-btn" id="rp-ajar">🏡 Llevarlas al jardín</button>':'')+'<button type="button" class="rp-btn'+(nuevas.length?' sec':'')+'" id="rp-sig">Siguiente nivel ▶</button>'+
    (est<3?'<button type="button" class="rp-btn sec" id="rp-otra">↻ Repetir por ★★★</button>':'')+'<button type="button" class="rp-btn sec" id="rp-men">Menú</button></div>');
  var cont=$("rp-nuevas");if(cont)nuevas.forEach(function(m){var d=document.createElement("div");d.className="rp-nueva"+(m.brillo?" brillo":"");d.appendChild(retrato(m,78));
    var t=document.createElement("span");t.innerHTML='<b>'+esc(m.nombre)+'</b><small>'+esc(A.especie(m.esp).n)+(m.brillo?' ✨ brillante':'')+'</small>';d.appendChild(t);cont.appendChild(d);});
  if($("rp-ajar"))$("rp-ajar").onclick=jardin;
  $("rp-sig").onclick=function(){juego(n+1);};if($("rp-otra"))$("rp-otra").onclick=function(){juego(n);};$("rp-men").onclick=portadaPinta;
}

/* ---------- el jardín ---------- */
function jardin(){
  X.enPortada=false;P.mascotas.forEach(necesidades);guarda();
  var g=pinta(top("🏡 Jardín Refugio",true)+
    '<div class="rp-jardin"><canvas id="rp-jcv"></canvas><div class="rp-modo" id="rp-modo" hidden></div></div>'+
    '<div class="rp-barra">'+
      '<button type="button" id="rp-b-comida"><span>🍽️</span>Comida</button><button type="button" id="rp-b-pelota"><span>🎾</span>Pelota</button>'+
      '<button type="button" id="rp-b-mimos"><span>🤚</span>Mimos</button><button type="button" id="rp-b-deco"><span>🌸</span>Decorar</button><button type="button" id="rp-b-alb"><span>📖</span>Álbum</button></div>'+
    '<p class="fine rp-ayuda" id="rp-jayuda">Toca una mascota para verla. Ganas ❤️ cuidándolas (y el doble con su comida favorita) y 🦴 rescatando.</p>'+
    '<div class="rp-capa" id="rp-capa" hidden></div><div class="rp-alerta" id="rp-alerta"></div>',"rp-jar");
  if(!g)return;
  $("rp-v").onclick=portadaPinta;
  var jar=X.jar=crearJardin($("rp-jcv"),{reserva:150,alCambio:refrescaMonedero,alMascota:ficha,alPoner:poner});
  var modoAct=null,decoSel=null;
  function modo(m,txt){modoAct=modoAct===m?null:m;jar.modo(modoAct);var b=$("rp-modo");b.hidden=!modoAct;b.innerHTML=modoAct?txt+' <button type="button" id="rp-mfin">Listo</button>':'';
    ["comida","pelota","mimos","deco"].forEach(function(k){$("rp-b-"+k).classList.toggle("on",modoAct===(k==="deco"?"decorar":k));});
    if(modoAct)$("rp-mfin").onclick=function(){modo(modoAct);};}
  $("rp-b-pelota").onclick=function(){modo("pelota","🎾 Toca el césped para lanzar la pelota");};
  $("rp-b-mimos").onclick=function(){modo("mimos","🤚 Pasa el dedo sobre una mascota para hacerle mimos");};
  $("rp-b-deco").onclick=function(){if(modoAct==="decorar"){modo("decorar");return;}tienda();};
  $("rp-b-alb").onclick=album;
  $("rp-b-comida").onclick=function(){menuComida(function(c){if(P.cuenco.n>0&&P.cuenco.tipo!==c.id){alerta("El cuenco aún tiene "+A.comida(P.cuenco.tipo).n.toLowerCase()+": espera a que se acabe.");return;}
      if(P.cuenco.n>=6){alerta("El cuenco está lleno.");return;}if(P.huesos<c.precio){alerta("Te faltan huesitos 🦴: rescata más mascotas para ganarlos.");return;}
      P.huesos-=c.precio;P.cuenco.tipo=c.id;P.cuenco.n+=2;guarda();refrescaMonedero();son(660,.15,"triangle",.12);alerta(c.e+" ¡Al cuenco! Las que tengan hambre vendrán a comer.");});};
  function tienda(){
    var h='<h3>🌸 Decorar el jardín</h3><p class="fine">Elige un adorno y tócalo en el césped para ponerlo. Para quitar uno, toca encima en modo decorar.</p><div class="rp-tienda">'+
      DECOS.map(function(d){return '<button type="button" data-k="'+d.k+'"'+(P.corazones<d.precio?' class="caro"':'')+'><span>'+d.e+'</span><b>'+d.n+'</b><small>❤️ '+d.precio+'</small></button>';}).join("")+'</div><button type="button" class="rp-btn sec" id="rp-cer">Cerrar</button>';
    capa(h);$("rp-cer").onclick=cierraCapa;
    Array.prototype.forEach.call(document.querySelectorAll(".rp-tienda [data-k]"),function(b){b.onclick=function(){var d=deco(b.getAttribute("data-k"));
      if(P.corazones<d.precio){alerta("Te faltan "+(d.precio-P.corazones)+" ❤️: dales mimos, comida y juega con ellas.");return;}
      decoSel=d;cierraCapa();modoAct=null;modo("decorar",d.e+" Toca el césped para poner: "+d.n);};});
  }
  function poner(u,v,idx){
    if(idx>=0&&!decoSel){var d=P.deco[idx];capa('<h3>'+deco(d.k).e+' '+deco(d.k).n+'</h3><div class="rp-btns"><button type="button" class="rp-btn sec" id="rp-quita">Quitar (te devuelve ❤️ '+Math.floor(deco(d.k).precio/2)+')</button><button type="button" class="rp-btn" id="rp-cer">Dejar</button></div>');
      $("rp-cer").onclick=cierraCapa;$("rp-quita").onclick=function(){P.deco.splice(idx,1);P.corazones+=Math.floor(deco(d.k).precio/2);guarda();refrescaMonedero();cierraCapa();};return;}
    if(!decoSel){alerta("Elige un adorno en «Decorar».");return;}
    if(P.corazones<decoSel.precio){alerta("Te faltan ❤️.");return;}
    P.corazones-=decoSel.precio;P.deco.push({k:decoSel.k,u:Math.round(u*1000)/1000,v:Math.round(v*1000)/1000});P.deco.sort(function(a,b){return a.v-b.v;});guarda();refrescaMonedero();son(880,.15,"triangle",.12);
    decoSel=null;modo("decorar");}
  function ficha(m,p){
    necesidades(m);var e=A.especie(m.esp),fav=A.comida(e.comida),am=amistad(m);
    capa('<div class="rp-ficha"><div id="rp-ret"></div><div><h3><span id="rp-nom">'+esc(m.nombre)+'</span> <button type="button" class="rp-lapiz" id="rp-ren" aria-label="Cambiar nombre">✏️</button></h3>'+
      '<p class="fine">'+esc(e.n)+' · '+RAREZA[e.rara]+(m.brillo?' · ✨ brillante':'')+' · rescatada en el nivel '+(m.nivel||1)+'</p>'+
      '<p class="rp-fav">Comida favorita: <b>'+fav.e+' '+fav.n+'</b></p></div></div>'+
      '<div class="rp-nec"><span>🍽️ Barriga</span><i><b style="width:'+Math.round(m.h)+'%;background:'+(m.h<30?'#ff7a45':'#3ccf6e')+'"></b></i></div>'+
      '<div class="rp-nec"><span>🤗 Mimos</span><i><b style="width:'+Math.round(m.c)+'%;background:'+(m.c<30?'#ff7a45':'#ff5c8a')+'"></b></i></div>'+
      '<p class="rp-amis">Amistad: '+'💖'.repeat(am)+'<i>'+'🤍'.repeat(5-am)+'</i></p>'+
      '<div class="rp-btns rp-btns-h"><button type="button" class="rp-btn" id="rp-acar">🤚 Acariciar</button><button type="button" class="rp-btn" id="rp-dar">'+fav.e+' Darle comida</button><button type="button" class="rp-btn sec" id="rp-jug">🎾 Jugar</button></div>'+
      (am>=5?'<button type="button" class="rp-btn rp-adop" id="rp-adop">🏠 Buscarle una familia</button>':'<p class="fine">Con 5 corazones de amistad podrás buscarle una familia que la adopte.</p>')+
      '<button type="button" class="rp-btn sec" id="rp-cer">Cerrar</button>');
    $("rp-ret").appendChild(retrato(m,96));
    $("rp-cer").onclick=cierraCapa;
    $("rp-ren").onclick=function(){var nn=prompt("¿Cómo se llama?",m.nombre);if(nn&&nn.trim()){m.nombre=nn.trim().slice(0,16);guarda();$("rp-nom").textContent=m.nombre;}};
    $("rp-acar").onclick=function(){if(Date.now()-(m.ultMimo||0)<1500){alerta("¡Le encanta! Espera un momentito.");return;}m.ultMimo=Date.now();jar.salta(m,"mimo");cierraCapa();};
    $("rp-dar").onclick=function(){menuComida(function(c){if(P.huesos<c.precio){alerta("Te faltan huesitos 🦴.");return;}P.huesos-=c.precio;m.h=Math.min(100,m.h+45);jar.salta(m,c.id===e.comida?"favorita":"comida");cierraCapa();},e.comida);};
    $("rp-jug").onclick=function(){cierraCapa();if(p)jar.lanza(clamp(p.u+(Math.random()-.5)*.4,.05,.95),clamp(p.v+(Math.random()-.5)*.3,.05,.95));};
    if($("rp-adop"))$("rp-adop").onclick=function(){
      capa('<h3>Una familia para '+esc(m.nombre)+'</h3><div id="rp-ret2" class="rp-centro"></div><p>Una familia que la va a querer mucho quiere adoptar a '+esc(m.nombre)+'. Seguirá en tu álbum con una postal, y tú ganas <b>🦴 30 y ❤️ 10</b>.</p>'+
        '<div class="rp-btns"><button type="button" class="rp-btn" id="rp-si">💌 ¡Que la adopten!</button><button type="button" class="rp-btn sec" id="rp-no">Mejor se queda conmigo</button></div>');
      $("rp-ret2").appendChild(retrato(m,110));$("rp-no").onclick=cierraCapa;
      $("rp-si").onclick=function(){m.adoptada=Date.now();P.huesos+=30;P.corazones+=10;guarda();refrescaMonedero();jar.quita(m);melodia([523,659,784,1046,784,1046],130);
        capa('<h3>💌 ¡Adoptada!</h3><p>'+esc(m.nombre)+' ya tiene un hogar. Te mandará postales: mira tu álbum.</p><button type="button" class="rp-btn" id="rp-cer">¡Qué bien!</button>');$("rp-cer").onclick=cierraCapa;};};
  }
  function menuComida(cb,fav){capa('<h3>🍽️ ¿Qué comida?</h3><p class="fine">Tienes 🦴 '+P.huesos+'. Cada especie tiene su favorita.</p><div class="rp-tienda">'+
      A.COMIDAS.map(function(c){return '<button type="button" data-c="'+c.id+'"'+(P.huesos<c.precio?' class="caro"':'')+(fav===c.id?' style="outline:3px solid #ff5c8a"':'')+'><span>'+c.e+'</span><b>'+c.n+'</b><small>🦴 '+c.precio+'</small></button>';}).join("")+'</div><button type="button" class="rp-btn sec" id="rp-cer">Cerrar</button>');
    $("rp-cer").onclick=cierraCapa;Array.prototype.forEach.call(document.querySelectorAll("[data-c]"),function(b){b.onclick=function(){var c=A.comida(b.getAttribute("data-c"));cierraCapa();cb(c);};});}
}

/* ---------- álbum ---------- */
function album(){
  X.enPortada=false;
  var g=pinta(top("📖 Álbum",true)+'<p class="rp-sub">'+especiesVistas()+' de 10 especies · '+P.mascotas.length+' rescatadas · '+P.mascotas.filter(function(m){return m.adoptada;}).length+' adoptadas</p>'+
    '<div class="rp-especies">'+A.ESPECIES.map(function(e){var n=P.mascotas.filter(function(m){return m.esp===e.id;}).length;return '<span class="'+(n?'':'no')+'" title="'+esc(e.n)+'">'+(n?EMO[e.id]:'❔')+'<small>'+(n?esc(e.n):RAREZA[e.rara])+'</small></span>';}).join("")+'</div>'+
    '<div class="rp-album" id="rp-album"></div>'+(P.mascotas.length?'':'<p class="fine">Aún no has rescatado a nadie. ¡Empieza por el nivel 1!</p>')+'<div class="rp-capa" id="rp-capa" hidden></div><div class="rp-alerta" id="rp-alerta"></div>');
  if(!g)return;$("rp-v").onclick=portadaPinta;
  var c=$("rp-album");P.mascotas.slice().reverse().forEach(function(m){var d=document.createElement("div");d.className="rp-tarj"+(m.adoptada?" adop":"")+(m.brillo?" brillo":"");d.appendChild(retrato(m,72,m.adoptada?"feliz":"normal"));
    var t=document.createElement("div");t.innerHTML='<b>'+esc(m.nombre)+'</b><small>'+esc(A.especie(m.esp).n)+(m.brillo?' ✨':'')+'</small>'+
      (m.adoptada?'<small class="rp-post">💌 «¡Hola! Estoy muy feliz en mi casa nueva. ¡Gracias por rescatarme!»</small>':
      '<label class="rp-enj"><input type="checkbox"'+(m.jardin!==false?' checked':'')+'> En el jardín</label>');
    d.appendChild(t);c.appendChild(d);
    var cb=t.querySelector("input");if(cb)cb.onchange=function(){if(cb.checked&&enJardin().length>=12){cb.checked=false;alerta("En el jardín caben 12: quita a otra primero.");return;}m.jardin=cb.checked;guarda();};});
}

/* ---------- ajustes ---------- */
function ajustes(){
  X.enPortada=false;
  function sw(id,t,d,on){return '<label class="rp-sw"><span><b>'+t+'</b><small>'+d+'</small></span><input type="checkbox" id="'+id+'"'+(on?' checked':'')+'><i></i></label>';}
  var g=pinta(top("⚙️ Ajustes",true)+'<div class="rp-aj">'+
    '<h4>Cómo caminar en el teléfono</h4><div class="rp-seg" id="rp-ctrl"><button type="button" data-v="desliza" aria-pressed="'+(P.op.ctrl!=="cruceta")+'">👆 Deslizar</button><button type="button" data-v="cruceta" aria-pressed="'+(P.op.ctrl==="cruceta")+'">✚ Cruceta</button></div>'+
    sw("rp-tr","Modo tranquilo","Atrapabots más lentos y, si te atrapan, nadie se vuelve a esconder. Ideal para peques.",P.op.tranquilo)+
    sw("rp-fle","Flecha guía","Una flecha en el borde señala la mascota más cercana (o la salida).",P.op.flecha)+
    sw("rp-son","Sonido","",P.op.sonido)+sw("rp-vib","Vibración","Al rescatar y si te atrapan.",P.op.vibra)+
    '<button type="button" class="rp-btn sec rp-peligro" id="rp-borra">Borrar mi progreso</button></div>');
  if(!g)return;$("rp-v").onclick=portadaPinta;
  Array.prototype.forEach.call($("rp-ctrl").querySelectorAll("button"),function(b){b.onclick=function(){P.op.ctrl=b.getAttribute("data-v");guarda();ajustes();};});
  [["rp-tr","tranquilo"],["rp-fle","flecha"],["rp-son","sonido"],["rp-vib","vibra"]].forEach(function(p){$(p[0]).onchange=function(){P.op[p[1]]=this.checked;guarda();};});
  $("rp-borra").onclick=function(){if(!confirm("¿Borrar tus mascotas, tu jardín y tus niveles de Rescate Peludo?"))return;var op=P.op;P=base();P.op=op;guarda();ajustes();};
}

window.AxRescateUI={_hora:function(h){HORA=h;},portada:portada,para:para,_P:function(){return P;},_X:X,dibujaMascota:dibujaMascota,juego:juego,jardin:jardin,album:album};
})();
