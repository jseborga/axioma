/* ===========================================================
   THE FINAL TEST · Turbo Neón · carreras de autos arcade
   -----------------------------------------------------------
   Carretera en pseudo-3D dibujada en lienzo (segmentos proyectados,
   curvas, colinas, niebla, fondos en paralaje, rejilla de neón, lluvia,
   aurora y túneles de anillos), doce circuitos con su paisaje, siete
   rivales con IA, nitro, derrapes, rebufo, monedas, garaje con nueve
   autos en 3D low-poly (autos-3d.js), pinturas, neón y mejoras; contrarreloj con
   fantasma de la mejor vuelta y circuito del día.
   Sin vidas, sin anuncios ni compras: chocar solo frena.
     AxAutosUI.portada() · AxAutosUI.para()
   =========================================================== */
(function(){
"use strict";
var $=function(id){return document.getElementById(id)};
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function hashStr(s){var h=2166136261>>>0;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function rng(s){var a=typeof s==="number"?s>>>0:hashStr(String(s));return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function clamp(v,a,b){return v<a?a:v>b?b:v;}
function lerp(a,b,t){return a+(b-a)*t;}
function easeIn(a,b,t){return a+(b-a)*t*t;}
function easeInOut(a,b,t){return a+(b-a)*((-Math.cos(t*Math.PI)/2)+0.5);}
function mezclaHex(a,b,t){var x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);
  var r=Math.round(((x>>16)&255)*(1-t)+((y>>16)&255)*t),g=Math.round(((x>>8)&255)*(1-t)+((y>>8)&255)*t),bl=Math.round((x&255)*(1-t)+(y&255)*t);
  return "#"+((1<<24)+(r<<16)+(g<<8)+bl).toString(16).slice(1);}
function claro(h,t){return mezclaHex(h,"#ffffff",t);}
function oscuro(h,t){return mezclaHex(h,"#000000",t);}
function rgba(h,a){var x=parseInt(h.slice(1),16);return "rgba("+((x>>16)&255)+","+((x>>8)&255)+","+(x&255)+","+a+")";}
function tiempo(ms){if(ms==null||!isFinite(ms))return "—";var s=ms/1000,m=Math.floor(s/60);s=s-m*60;return m+":"+(s<10?"0":"")+s.toFixed(2);}
function dia(){return Math.floor((Date.now()-Date.UTC(2026,0,1))/86400000)+1;}

/* ---------- constantes del mundo ---------- */
var SEG=200, RW=2000, CAMH=1000, RUMBLE=3, DRAW=170, FOV=100, CAR_W=780, SPR_W=1110, VMAX=SEG*62, START=40, VUELTAS=3;
var CAMD=1/Math.tan(FOV/2*Math.PI/180), PZ=CAMH*CAMD;

/* ---------- autos ---------- */
var MODELOS=[
  {id:"rayo",nombre:"Rayo",tipo:"Deportivo",precio:0,vel:1,acel:1,manejo:1,ancho:.94,alto:.36,cab:.6,cabH:.24,rueda:.15,aleron:true,luces:"rect"},
  {id:"toro",nombre:"Toro",tipo:"Muscle",precio:150,vel:1.04,acel:.94,manejo:.92,ancho:.98,alto:.42,cab:.64,cabH:.24,rueda:.17,rayas:true,luces:"rect"},
  {id:"duna",nombre:"Duna",tipo:"Buggy",precio:220,vel:.97,acel:1.1,manejo:1.12,ancho:.9,alto:.3,cab:.5,cabH:.3,rueda:.24,jaula:true,luces:"redondas"},
  {id:"clasico",nombre:"Clásico 60",tipo:"Clásico",precio:300,vel:1.02,acel:1,manejo:1.04,ancho:.92,alto:.38,cab:.58,cabH:.27,rueda:.14,luces:"redondas",cromo:true},
  {id:"titan",nombre:"Titán",tipo:"Todoterreno",precio:420,vel:1.03,acel:1.04,manejo:.98,ancho:.96,alto:.5,cab:.72,cabH:.3,rueda:.2,luces:"rect"},
  {id:"mini",nombre:"Mini",tipo:"Compacto",precio:90,vel:.96,acel:1.07,manejo:1.12,ancho:.86,alto:.4,cab:.7,cabH:.3,rueda:.13,luces:"redondas"},
  {id:"cuna",nombre:"Cuña 84",tipo:"Superdeportivo retro",precio:520,vel:1.07,acel:1.03,manejo:1.02,ancho:.98,alto:.32,cab:.5,cabH:.2,rueda:.14,aleron:true,luces:"rect"},
  {id:"flecha",nombre:"Flecha",tipo:"Futurista",precio:650,vel:1.09,acel:1.06,manejo:1.06,ancho:.96,alto:.3,cab:.48,cabH:.2,rueda:.13,aleron:true,luces:"barra"},
  {id:"formula",nombre:"Fórmula Neón",tipo:"Monoplaza",precio:900,vel:1.1,acel:1.11,manejo:1.13,ancho:.9,alto:.28,cab:.3,cabH:.2,rueda:.16,aleron:true,luces:"barra"}
];
var PINTURAS=["#e8173a","#ff7a00","#ffd400","#21c45d","#00b4d8","#2b59ff","#8b3dff","#ff3fa4","#f4f4f6","#22252b"];
var NEONES=[{c:"#00e5ff",n:"Cian",precio:80},{c:"#ff2bd6",n:"Rosa",precio:80},{c:"#7cff4f",n:"Lima",precio:80},{c:"#ffb000",n:"Ámbar",precio:80},{c:"#9b5cff",n:"Violeta",precio:80}];
var MEJORAS=[{id:"motor",n:"Motor",d:"Más velocidad punta",ico:"⚙️"},{id:"nitro",n:"Nitro",d:"Dura más y carga antes",ico:"🔥"},{id:"agarre",n:"Agarre",d:"Menos derrape en las curvas",ico:"🛞"}];
var COSTE_MEJORA=[120,220,360];
var RIVALES=[["Nova","#ff3fa4","flecha"],["Kira","#00b4d8","cuna"],["Rex","#ff7a00","toro"],["Luna","#9b5cff","clasico"],["Bolt","#ffd400","duna"],["Zeta","#21c45d","titan"],["Max","#f4f4f6","formula"],["Iris","#2b59ff","rayo"],["Pipo","#ff7a00","mini"]];

/* ---------- circuitos ---------- */
var CIRCUITOS=[
  {id:"costa",nombre:"Costa Atardecer",emoji:"🌅",d:"Curvas suaves junto al mar y palmeras.",semilla:"costa-7",largo:1500,curvas:.8,colinas:.5,
   cielo:["#283a8f","#c64f9b","#ff8a6b","#ffc27a"],astro:{t:"sol",x:.7,y:.66,r:.11,c:"#fff3c4"},niebla:"#ffa58a",dens:4,
   cesped:["#e9cf8f","#e2c582"],arcen:["#ffffff","#ff4d5a"],asfalto:["#5d5e6b","#595a66"],linea:"#ffffff",lejos:"mar",colina:"#d9b46e",
   deco:[["palmera",7],["roca",1],["cartel",1],["sombrilla",2]],densidad:.55,lado:1.4},
  {id:"neon",nombre:"Ciudad Neón",emoji:"🌃",d:"De noche entre rascacielos y carteles de luz.",semilla:"neon-3",largo:1650,curvas:1.05,colinas:.45,noche:true,
   cielo:["#07021f","#1e0a4d","#5a1a7a","#a8327e"],astro:{t:"luna",x:.8,y:.2,r:.05,c:"#ffe9f6"},niebla:"#2a0b4e",dens:3.2,
   cesped:["#170a2a","#1c0d33"],arcen:["#ff2bd6","#26e0ff"],asfalto:["#2a2540","#262139"],linea:"#ffe45e",lejos:"ciudad",colina:"#120726",
   deco:[["edificio",6],["cartelNeon",2]],densidad:.75,lado:1.6,lamparas:true},
  {id:"canon",nombre:"Cañón Rojo",emoji:"🏜️",d:"Rectas largas, colinas y saltos en el desierto.",semilla:"canon-2",largo:1750,curvas:.9,colinas:1.5,
   cielo:["#1a63c7","#4f96e6","#a8d0f5","#ffe4b0"],astro:{t:"sol",x:.25,y:.2,r:.05,c:"#fffbe8"},niebla:"#f3c89a",dens:3.5,
   cesped:["#d98a4c","#d18144"],arcen:["#ffffff","#c1272d"],asfalto:["#6b5d58","#665853"],linea:"#fff2c0",lejos:"mesas",colina:"#b8643a",
   deco:[["cactus",6],["roca",3],["cartel",1]],densidad:.5,lado:1.5},
  {id:"nieve",nombre:"Pico Nevado",emoji:"🏔️",d:"Pinos, nieve que cae y curvas cerradas.",semilla:"nieve-5",largo:1700,curvas:1.25,colinas:1.1,
   cielo:["#4f82cf","#86b3ea","#c9e2fb","#eef6ff"],astro:{t:"sol",x:.82,y:.18,r:.04,c:"#ffffff"},niebla:"#e6f0fb",dens:4.5,
   cesped:["#f6f9ff","#e9f0fa"],arcen:["#d62f3c","#ffffff"],asfalto:["#55606e","#515b69"],linea:"#ffd84d",lejos:"montes",colina:"#c9d8ee",
   deco:[["pino",8],["roca",1],["cartel",1]],densidad:.75,lado:1.35,clima:"nieve"},
  {id:"volcan",nombre:"Volcán Ardiente",emoji:"🌋",d:"Ríos de lava, ceniza y eses peligrosas.",semilla:"volcan-9",largo:1800,curvas:1.35,colinas:1.2,noche:true,
   cielo:["#140303","#3d0a05","#8a1d06","#e0520f"],astro:{t:"luna",x:.18,y:.16,r:.04,c:"#ffb38a"},niebla:"#5a1606",dens:3,
   cesped:["#2c1b15","#25160f"],arcen:["#ffb000","#1d1d1d"],asfalto:["#3b3335","#363031"],linea:"#ffb000",lejos:"volcanes",colina:"#1d0f0b",
   deco:[["rocaLava",6],["antorcha",3]],densidad:.6,lado:1.4,clima:"ceniza",lamparas:false},
  {id:"galaxia",nombre:"Autopista Galáctica",emoji:"🪐",d:"Entre estrellas, cristales y planetas.",semilla:"galaxia-4",largo:1900,curvas:1.4,colinas:1.3,noche:true,
   cielo:["#00000c","#0a0836","#2a0d63","#6a1b8a"],astro:{t:"planeta",x:.72,y:.3,r:.13,c:"#ff9de2"},niebla:"#1a0840",dens:2.6,
   cesped:["#06051a","#0a0826"],arcen:["#7cf7ff","#b26bff"],asfalto:["#17153d","#141236"],linea:"#7cf7ff",lejos:"neon",colina:"#0c0a2a",
   deco:[["cristal",6],["torre",2],["cartel",1]],densidad:.6,lado:1.5,clima:"estrellas"},
  {id:"retro",nombre:"Ruta Retro 84",emoji:"🕹️",d:"Sol de neón, rejilla infinita y palmeras de los 80.",semilla:"retro-84",largo:1700,curvas:1.1,colinas:.9,noche:true,
   cielo:["#0d0221","#2b0a4f","#7a1c78","#ff5e7e"],astro:{t:"synth",x:.5,y:.78,r:.2,c:"#ffd36b"},niebla:"#3a0d52",dens:2.6,
   cesped:["#12042a","#150530"],grid:"#ff2bd6",arcen:["#ff2bd6","#26e0ff"],asfalto:["#1c1036","#190e31"],linea:"#26e0ff",lejos:"synth",colina:"#1a0636",
   deco:[["palmeraNoche",6],["prisma",2],["cartelNeon",1]],densidad:.6,lado:1.5},
  {id:"selva",nombre:"Selva Esmeralda",emoji:"🌴",d:"Árboles gigantes, helechos y ruinas en la niebla.",semilla:"selva-2",largo:1750,curvas:1.2,colinas:1.0,
   cielo:["#2c7fc4","#6cb7e3","#bfe6dc","#e4f5d8"],astro:{t:"sol",x:.3,y:.2,r:.05,c:"#fffbe0"},niebla:"#cfe8d2",dens:4.2,
   cesped:["#3c9a3a","#379135"],arcen:["#ffffff","#2a9d4b"],asfalto:["#5a625c","#555d57"],linea:"#fff7c2",lejos:"selva",colina:"#2d7a33",
   deco:[["arbolSelva",6],["helecho",4],["ruina",1]],densidad:.85,lado:1.3,clima:"hojas",hojas:["#5fbf4a","#8fd85a","#3f8f3a"]},
  {id:"lluvia",nombre:"Metrópolis Lluvia",emoji:"🌧️",d:"Noche de lluvia: el asfalto mojado refleja las luces.",semilla:"lluvia-6",largo:1800,curvas:1.2,colinas:.6,noche:true,mojado:true,
   cielo:["#060b16","#0f1a2e","#1d2e4a","#34496a"],niebla:"#1c2a40",dens:3.4,
   cesped:["#141a24","#121721"],arcen:["#e8e8ee","#c81e2a"],asfalto:["#20252f","#1d222b"],linea:"#f4f4f4",lejos:"rascacielos",colina:"#0d1320",
   deco:[["edificio",6],["cartelNeon",2]],densidad:.75,lado:1.6,lamparas:true,clima:"lluvia"},
  {id:"otono",nombre:"Valle Otoñal",emoji:"🍂",d:"Atardecer dorado entre arces, granjas y hojas que caen.",semilla:"otono-3",largo:1850,curvas:1.3,colinas:1.4,
   cielo:["#4a6fb8","#9ab1dd","#f4c08a","#ffd59a"],astro:{t:"sol",x:.75,y:.72,r:.08,c:"#fff1c9"},niebla:"#f2c99a",dens:3.8,
   cesped:["#a8873a","#9f7f33"],arcen:["#ffffff","#d35400"],asfalto:["#5f5a57","#5a5552"],linea:"#ffffff",lejos:"otono",colina:"#8a5a24",
   deco:[["arbolOtono",7],["valla",2],["granero",1]],densidad:.7,lado:1.4,clima:"hojas",hojas:["#e0601c","#f2a33a","#c4371f","#f5c542"]},
  {id:"aurora",nombre:"Aurora Polar",emoji:"🌌",d:"Hielo, iglús y luces del norte que bailan en el cielo.",semilla:"aurora-1",largo:1900,curvas:1.35,colinas:1.2,noche:true,aurora:true,
   cielo:["#020814","#04162b","#0a2d42","#174f5c"],astro:{t:"luna",x:.82,y:.22,r:.035,c:"#e9fbff"},niebla:"#123a4a",dens:3,
   cesped:["#d9e6f0","#cddcea"],arcen:["#2bd6ff","#ffffff"],asfalto:["#3a4656","#364252"],linea:"#9ff3ff",lejos:"glaciar",colina:"#9fb8cc",
   deco:[["pino",4],["hielo",4],["iglu",1]],densidad:.6,lado:1.4},
  {id:"cyber",nombre:"Túnel Cibernético",emoji:"🌀",d:"Anillos de neón, pantallas y curvas a toda velocidad.",semilla:"cyber-7",largo:2000,curvas:1.5,colinas:1.4,noche:true,tuneles:true,
   cielo:["#000006","#05051c","#0b1440","#16307a"],astro:{t:"planeta",x:.25,y:.25,r:.07,c:"#7cf7ff"},niebla:"#0a1238",dens:2.6,
   cesped:["#04040f","#060618"],grid:"#26e0ff",arcen:["#26e0ff","#ff2bd6"],asfalto:["#0f1128","#0d0f23"],linea:"#ff2bd6",lejos:"cyber",colina:"#070a24",
   deco:[["pantalla",3],["torre",2],["cristal",1]],densidad:.55,lado:1.5}
];
function circuitoDelDia(d){
  var b=CIRCUITOS[d%CIRCUITOS.length], c={};for(var k in b)c[k]=b[k];
  c.id="dia";c.semilla="dia-"+d;c.nombre="Circuito del día";c.largo=1500+(d%4)*120;c.curvas=.9+(d%5)*.12;c.colinas=.6+(d%3)*.4;c.base=b.id;
  return c;
}

/* ---------- progreso ---------- */
var CLAVE="ax-autos-v1", CLAVE_F="ax-autos-fant";
function base(){return {v:1,monedas:0,coches:{rayo:1},coche:"rayo",pintura:0,neon:-1,neones:{},mej:{motor:0,nitro:0,agarre:0},circ:{},dias:{},carreras:0,
  op:{dif:"normal",auto:true,asist:true,ctrl:"botones",sonido:true,vibra:true,calma:false,crt:true},t:0};}
var P=base();
try{var gu=JSON.parse(localStorage.getItem(CLAVE)||"null");if(gu&&gu.v===1){for(var k0 in gu)P[k0]=gu[k0];P.op=Object.assign(base().op,gu.op||{});P.mej=Object.assign(base().mej,gu.mej||{});}}catch(e){}
var FANT={};try{FANT=JSON.parse(localStorage.getItem(CLAVE_F)||"{}")||{};}catch(e){}
function usuario(){var u=window.AxAccount&&AxAccount.user&&AxAccount.user();return u||null;}
function api(path,body){return fetch(path,{method:body?"POST":"GET",credentials:"include",headers:body?{"Content-Type":"application/json"}:{},body:body?JSON.stringify(body):undefined}).then(function(r){return r.json();});}
var subeT=null;
function guarda(){P.t=Date.now();try{localStorage.setItem(CLAVE,JSON.stringify(P));}catch(e){}
  if(usuario()){clearTimeout(subeT);subeT=setTimeout(function(){api("/api/progreso/autos",{data:P}).catch(function(){});},1500);}}
function mezcla(d){
  if(!d||d.v!==1)return;
  var nuevo=(d.t||0)>(P.t||0), k;
  for(k in d.coches||{})P.coches[k]=1;
  for(k in d.neones||{})P.neones[k]=1;
  for(k in d.mej||{})P.mej[k]=Math.max(P.mej[k]||0,d.mej[k]||0);
  for(k in d.circ||{}){var a=P.circ[k]||{},b=d.circ[k];P.circ[k]={mejor:Math.min(a.mejor||1e12,b.mejor||1e12),vuelta:Math.min(a.vuelta||1e12,b.vuelta||1e12),puesto:Math.min(a.puesto||9,b.puesto||9)};}
  for(k in d.dias||{})if(!P.dias[k]||d.dias[k]<P.dias[k])P.dias[k]=d.dias[k];
  P.carreras=Math.max(P.carreras||0,d.carreras||0);
  if(nuevo){P.monedas=d.monedas||0;P.coche=d.coche||P.coche;P.pintura=d.pintura||0;P.neon=d.neon==null?-1:d.neon;for(k in d.op||{})P.op[k]=d.op[k];}
}
function baja(){
  if(!usuario())return Promise.resolve(false);
  return api("/api/progreso/autos").then(function(r){if(r&&r.data){mezcla(r.data);try{localStorage.setItem(CLAVE,JSON.stringify(P));}catch(e){}return true;}return false;}).catch(function(){return false;});
}
function modelo(id){for(var i=0;i<MODELOS.length;i++)if(MODELOS[i].id===id)return MODELOS[i];return MODELOS[0];}
function desbloqueado(i){if(i===0)return true;var c=P.circ[CIRCUITOS[i-1].id];return !!(c&&c.puesto<=3);}
function medalla(p){return p===1?"🥇":p===2?"🥈":p===3?"🥉":"";}

/* ===================== SPRITES (lienzos pre-dibujados) ===================== */
var CACHE={};
function lienzo(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function hecho(clave,w,h,fn){if(CACHE[clave])return CACHE[clave];var c=lienzo(w,h);fn(c.getContext("2d"),w,h);CACHE[clave]=c;return c;}
function rr(g,x,y,w,h,r){r=Math.min(r,w/2,h/2);g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}

/* el auto visto desde atrás; lado: -1 se ve el costado izquierdo, 1 el derecho */
function dibujaCoche(g,w,h,m,col,lado,neon){
  var cx=w/2, base=h*.93, bw=w*m.ancho*.86, bh=h*m.alto, tr=h*m.rueda, by=base-bh-tr*.35, bx=cx-bw/2, sh=lado*bw*.05;
  if(neon){var ng=g.createRadialGradient(cx,base,2,cx,base,bw*.62);ng.addColorStop(0,rgba(neon,.85));ng.addColorStop(1,rgba(neon,0));g.fillStyle=ng;g.save();g.scale(1,.28);g.beginPath();g.arc(cx,base/.28,bw*.62,0,7);g.fill();g.restore();}
  g.fillStyle="rgba(0,0,0,.42)";g.beginPath();g.ellipse(cx,base,bw*.56,h*.05,0,0,7);g.fill();
  /* ruedas */
  var tw=bw*(m.jaula?.2:.16), ty=by+bh*.45;
  [bx-tw*.15,bx+bw-tw*.85].forEach(function(x){var gr=g.createLinearGradient(x,0,x+tw,0);gr.addColorStop(0,"#0b0c10");gr.addColorStop(.5,"#2a2c33");gr.addColorStop(1,"#0b0c10");g.fillStyle=gr;rr(g,x,ty,tw,base-ty,tw*.3);g.fill();
    g.strokeStyle="rgba(255,255,255,.07)";g.lineWidth=1;for(var k=1;k<5;k++){g.beginPath();g.moveTo(x+2,ty+(base-ty)*k/5);g.lineTo(x+tw-2,ty+(base-ty)*k/5);g.stroke();}});
  /* costado visible */
  if(lado){var sx=lado<0?bx:bx+bw, d=lado*bw*.07;g.fillStyle=oscuro(col,.45);g.beginPath();g.moveTo(sx,by+bh*.1);g.lineTo(sx+d,by+bh*.2);g.lineTo(sx+d,by+bh*.95);g.lineTo(sx,by+bh);g.closePath();g.fill();}
  /* carrocería */
  var gb=g.createLinearGradient(0,by,0,by+bh);gb.addColorStop(0,claro(col,.35));gb.addColorStop(.35,col);gb.addColorStop(1,oscuro(col,.45));
  g.fillStyle=gb;g.beginPath();g.moveTo(bx+bw*.05,by);g.lineTo(bx+bw*.95,by);g.quadraticCurveTo(bx+bw,by+bh*.05,bx+bw,by+bh*.3);g.lineTo(bx+bw,by+bh*.86);g.quadraticCurveTo(bx+bw,by+bh,bx+bw*.92,by+bh);
  g.lineTo(bx+bw*.08,by+bh);g.quadraticCurveTo(bx,by+bh,bx,by+bh*.86);g.lineTo(bx,by+bh*.3);g.quadraticCurveTo(bx,by+bh*.05,bx+bw*.05,by);g.closePath();g.fill();
  g.strokeStyle=rgba("#ffffff",.35);g.lineWidth=Math.max(1,h*.01);g.beginPath();g.moveTo(bx+bw*.08,by+1.5);g.lineTo(bx+bw*.92,by+1.5);g.stroke();
  /* cabina */
  var cw=bw*m.cab, ch=h*m.cabH, cy=by-ch;
  if(m.jaula){
    g.strokeStyle="#2b2d33";g.lineWidth=Math.max(2,h*.03);g.beginPath();g.moveTo(cx-cw/2,by);g.lineTo(cx-cw*.38+sh,cy);g.lineTo(cx+cw*.38+sh,cy);g.lineTo(cx+cw/2,by);g.moveTo(cx-cw*.45+sh*.5,by-ch*.5);g.lineTo(cx+cw*.45+sh*.5,by-ch*.5);g.stroke();
    g.fillStyle="#f4f4f6";g.beginPath();g.arc(cx+sh*.7,by-ch*.45,ch*.32,0,7);g.fill();g.fillStyle=col;g.fillRect(cx-ch*.32+sh*.7,by-ch*.5,ch*.64,ch*.12);
  }else{
    var gc=g.createLinearGradient(0,cy,0,by);gc.addColorStop(0,oscuro(col,.1));gc.addColorStop(1,oscuro(col,.3));g.fillStyle=gc;
    g.beginPath();g.moveTo(cx-cw/2,by+1);g.lineTo(cx-cw*.39+sh,cy+ch*.08);g.quadraticCurveTo(cx-cw*.38+sh,cy,cx-cw*.3+sh,cy);g.lineTo(cx+cw*.3+sh,cy);g.quadraticCurveTo(cx+cw*.38+sh,cy,cx+cw*.39+sh,cy+ch*.08);g.lineTo(cx+cw/2,by+1);g.closePath();g.fill();
    var gv=g.createLinearGradient(0,cy,0,by);gv.addColorStop(0,"#1d3550");gv.addColorStop(1,"#0a1320");g.fillStyle=gv;
    g.beginPath();g.moveTo(cx-cw*.42,by-ch*.06);g.lineTo(cx-cw*.33+sh,cy+ch*.2);g.lineTo(cx+cw*.33+sh,cy+ch*.2);g.lineTo(cx+cw*.42,by-ch*.06);g.closePath();g.fill();
    g.fillStyle="rgba(255,255,255,.22)";g.beginPath();g.moveTo(cx-cw*.2+sh,cy+ch*.22);g.lineTo(cx-cw*.05+sh,cy+ch*.22);g.lineTo(cx-cw*.2,by-ch*.08);g.lineTo(cx-cw*.35,by-ch*.08);g.closePath();g.fill();
  }
  if(m.rayas){g.fillStyle="rgba(255,255,255,.85)";g.fillRect(cx-bw*.07,by,bw*.045,bh*.55);g.fillRect(cx+bw*.025,by,bw*.045,bh*.55);if(!m.jaula){g.fillRect(cx-bw*.07+sh*.6,cy,bw*.045,ch);g.fillRect(cx+bw*.025+sh*.6,cy,bw*.045,ch);}}
  /* luces traseras */
  g.save();g.shadowColor="#ff1a2e";g.shadowBlur=h*.07;g.fillStyle="#ff2a3c";
  var ly=by+bh*.16, lh=bh*.2;
  if(m.luces==="barra"){rr(g,bx+bw*.06,ly,bw*.88,lh*.55,lh*.25);g.fill();}
  else if(m.luces==="redondas"){[bx+bw*.12,bx+bw*.88].forEach(function(x){g.beginPath();g.arc(x,ly+lh*.5,lh*.55,0,7);g.fill();});}
  else{rr(g,bx+bw*.05,ly,bw*.24,lh,lh*.3);g.fill();rr(g,bx+bw*.71,ly,bw*.24,lh,lh*.3);g.fill();}
  g.restore();
  g.fillStyle="rgba(255,255,255,.55)";if(m.luces!=="redondas"){g.fillRect(bx+bw*.08,ly+lh*.15,bw*.06,lh*.18);g.fillRect(bx+bw*.74,ly+lh*.15,bw*.06,lh*.18);}
  /* paragolpes, matrícula y escapes */
  g.fillStyle=m.cromo?"#c9ced6":"#1a1c21";rr(g,bx+bw*.03,by+bh*.62,bw*.94,bh*.26,bh*.1);g.fill();
  if(m.cromo){g.fillStyle="rgba(255,255,255,.6)";g.fillRect(bx+bw*.05,by+bh*.65,bw*.9,bh*.04);}
  g.fillStyle="#f2f2f2";rr(g,cx-bw*.11,by+bh*.4,bw*.22,bh*.17,2);g.fill();
  g.fillStyle="#1b2a6b";g.font="bold "+Math.max(6,bh*.13|0)+"px system-ui,sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText("AX·"+m.nombre.slice(0,3).toUpperCase(),cx,by+bh*.49);
  [cx-bw*.3,cx+bw*.3].forEach(function(x){g.fillStyle="#8d939c";g.beginPath();g.arc(x,by+bh*.8,bh*.07,0,7);g.fill();g.fillStyle="#111";g.beginPath();g.arc(x,by+bh*.8,bh*.045,0,7);g.fill();});
  /* alerón */
  if(m.aleron){var ay=by-h*.075;g.fillStyle=oscuro(col,.35);g.fillRect(cx-bw*.3,ay,bw*.03,h*.08);g.fillRect(cx+bw*.27,ay,bw*.03,h*.08);
    var ga=g.createLinearGradient(0,ay-h*.035,0,ay+h*.02);ga.addColorStop(0,claro(col,.3));ga.addColorStop(1,oscuro(col,.35));g.fillStyle=ga;rr(g,bx-bw*.02+sh*.4,ay-h*.035,bw*1.04,h*.05,h*.02);g.fill();}
}
function spriteCoche(m,col,lado,neon,ancho){
  var w=ancho||180,tres=!!window.AxAuto3D,h=Math.round(w*(tres?.7:.62));
  return hecho("car|"+m.id+"|"+col+"|"+lado+"|"+(neon||"")+"|"+w,w,h,function(g,w,h){
    if(tres)g.canvas.meta=AxAuto3D.sprite(g,w,h,m.id,col,-lado*.3,neon,"AX·"+m.nombre.slice(0,3).toUpperCase());
    else{dibujaCoche(g,w,h,m,col,Math.round(lado),neon);g.canvas.meta={luces:[[.2,.5],[.8,.5]],escapes:[[.3,.8],[.7,.8]],ruedas:[[.2,.93],[.8,.93]]};}});
}
/* lado continuo (-1 se ve el costado izquierdo … 1 el derecho) redondeado a pasos */
function ladoQ(v,pasos){return Math.round(clamp(v,-1,1)*pasos)/pasos;}

/* decorados de la orilla: cada uno con su anchura en el mundo */
var DECOS={
  palmera:{w:1700,f:function(g,w,h){
    for(var i=0;i<16;i++){var t=i/16,x=w*.42+Math.sin(t*1.7)*w*.2,y=h-t*h*.72;g.fillStyle=i%2?"#8b5a2b":"#7a4b22";g.beginPath();g.ellipse(x,y,w*.045*(1-t*.3),h*.03,0,0,7);g.fill();}
    var tx=w*.42+Math.sin(1.7)*w*.2,ty=h*.28;
    for(var k=0;k<8;k++){var a=-Math.PI/2+(k-3.5)*.48,L=w*(.42+(k%2)*.06),ex=tx+Math.cos(a)*L,ey=ty+Math.sin(a)*L*.5+L*.42,cx=tx+Math.cos(a)*L*.55,cy=ty+Math.sin(a)*L*.55-h*.04;
      var gl=g.createLinearGradient(tx,ty,ex,ey);gl.addColorStop(0,"#2f7d32");gl.addColorStop(1,"#7cc243");g.fillStyle=gl;
      g.beginPath();g.moveTo(tx,ty);g.quadraticCurveTo(cx,cy-h*.035,ex,ey);g.quadraticCurveTo(cx,cy+h*.035,tx,ty);g.fill();
      g.strokeStyle="rgba(20,60,20,.5)";g.lineWidth=1.5;g.beginPath();g.moveTo(tx,ty);g.quadraticCurveTo(cx,cy,ex,ey);g.stroke();}
    g.fillStyle="#5b3a1a";[[-8,10],[6,12],[-1,18]].forEach(function(p){g.beginPath();g.arc(tx+p[0],ty+p[1],w*.035,0,7);g.fill();});}},
  sombrilla:{w:900,f:function(g,w,h){g.fillStyle="#ddd";g.fillRect(w*.48,h*.3,w*.04,h*.7);var c=["#ff4d5a","#ffffff","#2bb0ff","#ffffff","#ff4d5a","#ffffff"];
    for(var i=0;i<6;i++){g.fillStyle=c[i];g.beginPath();g.moveTo(w*.5,h*.12);g.lineTo(w*(.05+i*.15),h*.38);g.lineTo(w*(.2+i*.15),h*.38);g.closePath();g.fill();}
    g.fillStyle="#ffcf6b";rr(g,w*.08,h*.84,w*.84,h*.1,8);g.fill();}},
  roca:{w:1100,f:function(g,w,h){var gr=g.createLinearGradient(0,h*.3,0,h);gr.addColorStop(0,"#a08b7a");gr.addColorStop(1,"#5a4a40");g.fillStyle=gr;
    g.beginPath();g.moveTo(w*.05,h);g.lineTo(w*.12,h*.55);g.lineTo(w*.35,h*.3);g.lineTo(w*.62,h*.38);g.lineTo(w*.85,h*.5);g.lineTo(w*.96,h);g.closePath();g.fill();
    g.fillStyle="rgba(255,255,255,.18)";g.beginPath();g.moveTo(w*.35,h*.3);g.lineTo(w*.62,h*.38);g.lineTo(w*.45,h*.6);g.closePath();g.fill();}},
  cactus:{w:900,f:function(g,w,h){var c="#3f9b4a",d="#2c7536";function brazo(x,y,ww,hh){var gr=g.createLinearGradient(x,0,x+ww,0);gr.addColorStop(0,d);gr.addColorStop(.5,c);gr.addColorStop(1,d);g.fillStyle=gr;rr(g,x,y,ww,hh,ww/2);g.fill();}
    brazo(w*.4,h*.08,w*.2,h*.92);brazo(w*.14,h*.35,w*.14,h*.3);brazo(w*.14,h*.55,w*.3,h*.1);brazo(w*.72,h*.25,w*.14,h*.32);brazo(w*.56,h*.47,w*.3,h*.1);
    g.strokeStyle="rgba(0,0,0,.18)";g.lineWidth=1;for(var i=0;i<3;i++){g.beginPath();g.moveTo(w*(.45+i*.05),h*.12);g.lineTo(w*(.45+i*.05),h);g.stroke();}}},
  pino:{w:1300,f:function(g,w,h){g.fillStyle="#5a3a22";g.fillRect(w*.46,h*.82,w*.08,h*.18);
    for(var i=0;i<4;i++){var y=h*(.08+i*.2),hw=w*(.18+i*.1);var gr=g.createLinearGradient(w*.5-hw,0,w*.5+hw,0);gr.addColorStop(0,"#164d2e");gr.addColorStop(1,"#2e7a4a");g.fillStyle=gr;
      g.beginPath();g.moveTo(w*.5,y);g.lineTo(w*.5+hw,y+h*.3);g.lineTo(w*.5-hw,y+h*.3);g.closePath();g.fill();
      g.fillStyle="#ffffff";g.beginPath();g.moveTo(w*.5,y);g.lineTo(w*.5+hw*.5,y+h*.15);g.lineTo(w*.5+hw*.15,y+h*.12);g.lineTo(w*.5-hw*.2,y+h*.16);g.lineTo(w*.5-hw*.5,y+h*.15);g.closePath();g.fill();}}},
  edificio:{w:3200,v:4,f:function(g,w,h,v){var R=rng("ed"+v),cols=["#1d1240","#251852","#1a1a3e","#2a1238"],c=cols[v%4];
    var gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,oscuro(c,.3));gr.addColorStop(.7,c);gr.addColorStop(1,claro(c,.08));g.fillStyle=gr;var top=h*(.05+R()*.25);g.fillRect(w*.05,top,w*.9,h-top);
    var lit=["#ffe08a","#7cf7ff","#ff8be0"];for(var y=top+12;y<h-14;y+=16)for(var x=w*.1;x<w*.88;x+=14){if(R()<.45){g.fillStyle=lit[(R()*3)|0];g.globalAlpha=.55+R()*.45;g.fillRect(x,y,8,9);g.globalAlpha=1;}}
    g.save();g.shadowBlur=14;var nc=["#ff2bd6","#26e0ff","#ffe45e","#7cff4f"][v%4];g.shadowColor=nc;g.fillStyle=nc;g.fillRect(w*.05,top,w*.9,4);
    if(v%2===0){g.font="bold "+(w*.16|0)+"px system-ui,sans-serif";g.textAlign="center";g.fillText(["HOTEL","AXIOMA","24H","TURBO"][v],w*.5,top+w*.2);}g.restore();
    g.fillStyle="#555";g.fillRect(w*.48,top-h*.08,3,h*.08);g.fillStyle="#ff3030";g.beginPath();g.arc(w*.48+1.5,top-h*.08,3,0,7);g.fill();}},
  cartelNeon:{w:1400,v:3,f:function(g,w,h,v){g.fillStyle="#333";g.fillRect(w*.46,h*.4,w*.08,h*.6);var t=["¡NITRO!","PIZZA","GAME"][v],c=["#ff2bd6","#26e0ff","#7cff4f"][v];
    g.fillStyle="#120a24";rr(g,w*.04,h*.06,w*.92,h*.36,12);g.fill();g.save();g.shadowColor=c;g.shadowBlur=18;g.strokeStyle=c;g.lineWidth=4;rr(g,w*.06,h*.08,w*.88,h*.32,10);g.stroke();
    g.fillStyle="#fff";g.font="bold "+(h*.15|0)+"px system-ui,sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText(t,w*.5,h*.24);g.restore();}},
  cartel:{w:2200,v:4,f:function(g,w,h,v){g.fillStyle="#666";g.fillRect(w*.2,h*.45,w*.04,h*.55);g.fillRect(w*.76,h*.45,w*.04,h*.55);
    var gr=g.createLinearGradient(0,h*.05,0,h*.5),pal=[["#ff4d5a","#ffb000"],["#2b59ff","#00e5ff"],["#8b3dff","#ff3fa4"],["#21c45d","#ffd400"]][v];gr.addColorStop(0,pal[0]);gr.addColorStop(1,pal[1]);
    g.fillStyle="#fff";rr(g,w*.02,h*.04,w*.96,h*.46,10);g.fill();g.fillStyle=gr;rr(g,w*.04,h*.06,w*.92,h*.42,8);g.fill();
    g.fillStyle="#fff";g.font="900 "+(h*.17|0)+"px system-ui,sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText(["TURBO NEÓN","AXIOMA","¡A TODO GAS!","SUDOKU"][v],w*.5,h*.27);}},
  chevD:{w:1000,f:function(g,w,h){g.fillStyle="#777";g.fillRect(w*.47,h*.5,w*.06,h*.5);g.fillStyle="#c81e2a";rr(g,0,h*.05,w,h*.45,6);g.fill();g.strokeStyle="#fff";g.lineWidth=w*.07;g.lineCap="round";
    for(var i=0;i<3;i++){var x=w*(.22+i*.24);g.beginPath();g.moveTo(x,h*.13);g.lineTo(x+w*.12,h*.27);g.lineTo(x,h*.41);g.stroke();}}},
  chevI:{w:1000,f:function(g,w,h){g.fillStyle="#777";g.fillRect(w*.47,h*.5,w*.06,h*.5);g.fillStyle="#c81e2a";rr(g,0,h*.05,w,h*.45,6);g.fill();g.strokeStyle="#fff";g.lineWidth=w*.07;g.lineCap="round";
    for(var i=0;i<3;i++){var x=w*(.78-i*.24);g.beginPath();g.moveTo(x,h*.13);g.lineTo(x-w*.12,h*.27);g.lineTo(x,h*.41);g.stroke();}}},
  farola:{w:700,f:function(g,w,h){g.fillStyle="#3b3f4a";g.fillRect(w*.47,h*.1,w*.06,h*.9);g.fillRect(w*.47,h*.1,w*.4,h*.025);
    var gl=g.createRadialGradient(w*.82,h*.15,2,w*.82,h*.15,w*.3);gl.addColorStop(0,"rgba(255,240,190,.95)");gl.addColorStop(1,"rgba(255,220,150,0)");g.fillStyle=gl;g.beginPath();g.arc(w*.82,h*.15,w*.3,0,7);g.fill();
    g.fillStyle="#fff6d8";g.fillRect(w*.74,h*.12,w*.16,h*.025);}},
  rocaLava:{w:1200,f:function(g,w,h){g.fillStyle="#1c1210";g.beginPath();g.moveTo(w*.04,h);g.lineTo(w*.15,h*.45);g.lineTo(w*.4,h*.22);g.lineTo(w*.7,h*.35);g.lineTo(w*.92,h*.6);g.lineTo(w*.97,h);g.closePath();g.fill();
    g.save();g.shadowColor="#ff6a00";g.shadowBlur=12;g.strokeStyle="#ff8a1a";g.lineWidth=3;g.beginPath();g.moveTo(w*.3,h*.95);g.lineTo(w*.38,h*.6);g.lineTo(w*.5,h*.45);g.moveTo(w*.38,h*.6);g.lineTo(w*.62,h*.7);g.lineTo(w*.7,h*.5);g.stroke();g.restore();}},
  antorcha:{w:600,f:function(g,w,h){g.fillStyle="#4a3020";g.fillRect(w*.45,h*.3,w*.1,h*.7);var gl=g.createRadialGradient(w*.5,h*.2,2,w*.5,h*.22,w*.45);gl.addColorStop(0,"rgba(255,240,170,1)");gl.addColorStop(.4,"rgba(255,140,20,.8)");gl.addColorStop(1,"rgba(255,60,0,0)");
    g.fillStyle=gl;g.beginPath();g.arc(w*.5,h*.22,w*.45,0,7);g.fill();g.fillStyle="#fff3b0";g.beginPath();g.moveTo(w*.5,h*.04);g.quadraticCurveTo(w*.66,h*.22,w*.5,h*.3);g.quadraticCurveTo(w*.34,h*.22,w*.5,h*.04);g.fill();}},
  cristal:{w:1200,f:function(g,w,h){[[.3,.2,.12],[.52,.05,.15],[.72,.3,.1]].forEach(function(c,i){var x=w*c[0],t=h*c[1],hw=w*c[2],col=i%2?"#7cf7ff":"#b26bff";
    g.save();g.shadowColor=col;g.shadowBlur=16;var gr=g.createLinearGradient(x-hw,0,x+hw,0);gr.addColorStop(0,rgba(col,.5));gr.addColorStop(.5,claro(col,.5));gr.addColorStop(1,rgba(col,.7));g.fillStyle=gr;
    g.beginPath();g.moveTo(x,t);g.lineTo(x+hw,t+h*.18);g.lineTo(x+hw*.8,h);g.lineTo(x-hw*.8,h);g.lineTo(x-hw,t+h*.18);g.closePath();g.fill();g.restore();});}},
  torre:{w:900,f:function(g,w,h){g.strokeStyle="#7cf7ff";g.lineWidth=3;g.save();g.shadowColor="#7cf7ff";g.shadowBlur=10;g.beginPath();g.moveTo(w*.3,h);g.lineTo(w*.5,0);g.lineTo(w*.7,h);g.stroke();
    for(var i=1;i<6;i++){var y=h*i/6;g.strokeStyle=i%2?"#b26bff":"#7cf7ff";g.beginPath();g.ellipse(w*.5,y,w*(.08+.2*i/6),h*.015,0,0,7);g.stroke();}g.restore();}},
  tribuna:{w:4200,f:function(g,w,h){g.fillStyle="#3a3f4b";g.fillRect(0,h*.2,w,h*.8);g.fillStyle="#d72638";g.fillRect(0,h*.12,w,h*.1);var R=rng("trib");
    for(var y=h*.3;y<h*.9;y+=10)for(var x=6;x<w-6;x+=9){g.fillStyle=["#ffd166","#ef476f","#06d6a0","#118ab2","#fff","#f78c6b"][(R()*6)|0];g.beginPath();g.arc(x+(R()*3),y,3.2,0,7);g.fill();}}},
  palmeraNoche:{w:1700,f:function(g,w,h){g.save();g.shadowColor="#ff2bd6";g.shadowBlur=10;g.strokeStyle="#ff4fd8";g.lineWidth=3;g.fillStyle="#12031f";
    g.beginPath();g.moveTo(w*.4,h);g.quadraticCurveTo(w*.36,h*.55,w*.5,h*.28);g.lineTo(w*.54,h*.29);g.quadraticCurveTo(w*.42,h*.55,w*.48,h);g.closePath();g.fill();g.stroke();
    var tx=w*.52,ty=h*.28;for(var k=0;k<7;k++){var a=-Math.PI/2+(k-3)*.55,L=w*.45,ex=tx+Math.cos(a)*L,ey=ty+Math.sin(a)*L*.45+L*.4,cx=tx+Math.cos(a)*L*.55,cy=ty+Math.sin(a)*L*.5-h*.05;
      g.beginPath();g.moveTo(tx,ty);g.quadraticCurveTo(cx,cy-h*.04,ex,ey);g.quadraticCurveTo(cx,cy+h*.03,tx,ty);g.fill();g.stroke();}g.restore();}},
  prisma:{w:1600,f:function(g,w,h){g.save();g.shadowColor="#26e0ff";g.shadowBlur=14;g.lineWidth=3;g.strokeStyle="#26e0ff";var gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,"rgba(38,224,255,.35)");gr.addColorStop(1,"rgba(255,43,214,.15)");g.fillStyle=gr;
    g.beginPath();g.moveTo(w*.5,h*.04);g.lineTo(w*.95,h*.96);g.lineTo(w*.05,h*.96);g.closePath();g.fill();g.stroke();g.strokeStyle="#ff2bd6";g.beginPath();g.moveTo(w*.5,h*.04);g.lineTo(w*.62,h*.96);g.stroke();
    for(var i=1;i<4;i++){var y=h*(.04+.92*i/4),hw=w*.45*i/4;g.beginPath();g.moveTo(w*.5-hw,y);g.lineTo(w*.5+hw,y);g.stroke();}g.restore();}},
  helecho:{w:900,f:function(g,w,h){for(var k=0;k<9;k++){var a=-Math.PI/2+(k-4)*.32,L=h*(.75+(k%3)*.1),ex=w/2+Math.cos(a)*L*1.1,ey=h+Math.sin(a)*L;
    g.strokeStyle=k%2?"#3f9b3a":"#2f7d2e";g.lineWidth=w*.045;g.lineCap="round";g.beginPath();g.moveTo(w/2,h);g.quadraticCurveTo(w/2+Math.cos(a)*L*.4,h+Math.sin(a)*L*.8,ex,ey);g.stroke();
    g.fillStyle=k%2?"#5fbf4a":"#4aa63f";for(var j=1;j<6;j++){var t=j/6,px=w/2+(ex-w/2)*t,py=h+(ey-h)*t-Math.sin(t*3)*h*.05;g.beginPath();g.ellipse(px,py,w*.06,h*.03,a,0,7);g.fill();}}}},
  arbolSelva:{w:2300,f:function(g,w,h){var gr=g.createLinearGradient(w*.44,0,w*.56,0);gr.addColorStop(0,"#5a3d24");gr.addColorStop(1,"#8a6440");g.fillStyle=gr;g.fillRect(w*.45,h*.3,w*.1,h*.7);
    g.fillRect(w*.38,h*.92,w*.24,h*.08);var R=rng("selva");
    [["#1f6b2a",.5,.28,.42],["#2b8a35",.3,.22,.3],["#2b8a35",.7,.24,.3],["#3fa845",.5,.14,.3],["#56c25a",.42,.1,.16],["#56c25a",.62,.16,.14]].forEach(function(c){g.fillStyle=c[0];g.beginPath();g.ellipse(w*c[1],h*c[2],w*c[3],h*c[3]*.55,0,0,7);g.fill();});
    g.strokeStyle="#2f7d2e";g.lineWidth=2;for(var i=0;i<6;i++){var x=w*(.25+R()*.5);g.beginPath();g.moveTo(x,h*.28);g.quadraticCurveTo(x+6,h*.45,x,h*(.5+R()*.2));g.stroke();}}},
  ruina:{w:1500,f:function(g,w,h){g.fillStyle="#8d8a7c";g.fillRect(w*.08,h*.3,w*.22,h*.7);g.fillRect(w*.7,h*.3,w*.22,h*.7);g.fillRect(w*.05,h*.18,w*.9,h*.16);
    g.strokeStyle="rgba(0,0,0,.25)";g.lineWidth=2;for(var y=h*.34;y<h;y+=h*.13){g.beginPath();g.moveTo(w*.08,y);g.lineTo(w*.3,y);g.moveTo(w*.7,y);g.lineTo(w*.92,y);g.stroke();}
    g.fillStyle="#4f9a3e";[[.1,.18],[.4,.18],[.75,.2],[.12,.6],[.8,.75]].forEach(function(p){g.beginPath();g.ellipse(w*p[0]+10,h*p[1]+4,w*.09,h*.05,0,0,7);g.fill();});}},
  arbolOtono:{w:1700,v:3,f:function(g,w,h,v){g.fillStyle="#5b3a22";g.fillRect(w*.46,h*.5,w*.08,h*.5);var pal=[["#e0601c","#f28a3a","#b8461a"],["#f2b33a","#f5d06a","#d08a1e"],["#c4371f","#e2553a","#8f2414"]][v];
    [[.5,.36,.34,0],[.32,.46,.22,2],[.68,.44,.22,2],[.5,.2,.24,1],[.38,.28,.16,1],[.62,.3,.16,0]].forEach(function(c){g.fillStyle=pal[c[3]];g.beginPath();g.arc(w*c[0],h*c[1],w*c[2],0,7);g.fill();});}},
  granero:{w:2600,f:function(g,w,h){g.fillStyle="#b3261e";g.fillRect(w*.1,h*.4,w*.8,h*.6);g.fillStyle="#7a1a14";g.beginPath();g.moveTo(w*.04,h*.42);g.lineTo(w*.5,h*.06);g.lineTo(w*.96,h*.42);g.closePath();g.fill();
    g.strokeStyle="#fff";g.lineWidth=4;g.strokeRect(w*.38,h*.6,w*.24,h*.4);g.beginPath();g.moveTo(w*.38,h*.6);g.lineTo(w*.62,h);g.moveTo(w*.62,h*.6);g.lineTo(w*.38,h);g.stroke();
    g.fillStyle="#fff";g.fillRect(w*.45,h*.24,w*.1,h*.1);}},
  valla:{w:1400,f:function(g,w,h){g.fillStyle="#8a5a2b";for(var i=0;i<5;i++)g.fillRect(w*(.04+i*.22),h*.15,w*.05,h*.85);g.fillStyle="#a06c38";g.fillRect(0,h*.3,w,h*.12);g.fillRect(0,h*.62,w,h*.12);}},
  hielo:{w:1100,f:function(g,w,h){[[.3,.15,.14],[.55,.02,.16],[.75,.3,.11]].forEach(function(c,i){var x=w*c[0],t=h*c[1],hw=w*c[2],gr=g.createLinearGradient(x-hw,0,x+hw,0);
    gr.addColorStop(0,"#bfefff");gr.addColorStop(.5,"#ffffff");gr.addColorStop(1,"#7ccbe8");g.fillStyle=gr;g.globalAlpha=.92;
    g.beginPath();g.moveTo(x,t);g.lineTo(x+hw,t+h*.25);g.lineTo(x+hw*.7,h);g.lineTo(x-hw*.7,h);g.lineTo(x-hw,t+h*.22);g.closePath();g.fill();g.globalAlpha=1;});}},
  iglu:{w:1500,f:function(g,w,h){var gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,"#ffffff");gr.addColorStop(1,"#bcd6ea");g.fillStyle=gr;g.beginPath();g.ellipse(w*.5,h,w*.46,h*.95,0,Math.PI,0);g.fill();
    g.strokeStyle="rgba(120,160,200,.55)";g.lineWidth=2;for(var i=1;i<4;i++){g.beginPath();g.ellipse(w*.5,h,w*.46*(1-i*.02),h*.95*i/4,0,Math.PI,0);g.stroke();}
    g.fillStyle="#3a5268";g.beginPath();g.ellipse(w*.72,h,w*.1,h*.36,0,Math.PI,0);g.fill();}},
  pantalla:{w:1700,v:3,f:function(g,w,h,v){g.fillStyle="#1a1d33";g.fillRect(w*.46,h*.45,w*.08,h*.55);var c=["#26e0ff","#ff2bd6","#7cff4f"][v];
    g.save();g.shadowColor=c;g.shadowBlur=16;g.strokeStyle=c;g.lineWidth=4;g.fillStyle="rgba(10,14,40,.85)";g.fillRect(w*.04,h*.04,w*.92,h*.42);g.strokeRect(w*.04,h*.04,w*.92,h*.42);
    g.fillStyle=c;g.font="900 "+(h*.17|0)+"px system-ui,sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText(["2084","NEO","TURBO"][v],w*.5,h*.25);g.restore();
    g.fillStyle="rgba(255,255,255,.08)";for(var y=h*.06;y<h*.45;y+=5)g.fillRect(w*.05,y,w*.9,2);}},
  anillo:{w:RW*3.1,f:function(g,w,h){g.save();g.lineJoin="round";var pts=[[.06,1],[.06,.32],[.24,.06],[.76,.06],[.94,.32],[.94,1]];
    function forma(){g.beginPath();pts.forEach(function(p,i){i?g.lineTo(w*p[0],h*p[1]):g.moveTo(w*p[0],h*p[1]);});}
    g.strokeStyle="#0a0c22";g.lineWidth=w*.05;forma();g.stroke();
    g.shadowColor="#ff2bd6";g.shadowBlur=18;g.strokeStyle="#ff2bd6";g.lineWidth=w*.012;forma();g.stroke();
    g.shadowColor="#26e0ff";g.strokeStyle="#26e0ff";g.lineWidth=w*.006;g.save();g.translate(0,h*.03);g.scale(1,.97);forma();g.stroke();g.restore();g.restore();}},
  arco:{w:RW*2.7,f:function(g,w,h){var pw=w*.05;g.fillStyle="#22252b";g.fillRect(w*.02,h*.1,pw,h*.9);g.fillRect(w*.98-pw,h*.1,pw,h*.9);
    g.fillStyle="#111";g.fillRect(w*.02,h*.06,w*.96,h*.2);var n=24;for(var i=0;i<n;i++)for(var j=0;j<2;j++){g.fillStyle=(i+j)%2?"#fff":"#111";g.fillRect(w*.02+i*w*.96/n,h*.06+j*h*.04,w*.96/n,h*.04);}
    g.fillStyle="#ffd400";g.font="900 "+(h*.085|0)+"px system-ui,sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText("TURBO NEÓN  ·  META",w*.5,h*.2);}}
};
function spriteDeco(k,v){var d=DECOS[k],vv=d.v?(v||0)%d.v:0,dims={palmera:[200,300],sombrilla:[140,150],roca:[160,110],cactus:[150,210],pino:[180,280],edificio:[220,420],cartelNeon:[200,240],cartel:[300,200],chevD:[140,140],chevI:[140,140],farola:[120,330],rocaLava:[170,120],antorcha:[90,190],cristal:[170,220],torre:[120,380],tribuna:[480,160],arco:[620,260],palmeraNoche:[200,300],prisma:[200,220],helecho:[160,120],arbolSelva:[240,360],ruina:[200,170],arbolOtono:[200,280],granero:[280,220],valla:[200,80],hielo:[160,200],iglu:[200,130],pantalla:[220,260],anillo:[640,440]}[k];
  return hecho("deco|"+k+"|"+vv,dims[0],dims[1],function(g,w,h){d.f(g,w,h,vv);});}

/* paisaje lejano: una tira que se repite */
function lejos(th){
  return hecho("lejos|"+th.id+"|"+th.lejos,1024,220,function(g,w,h){
    var R=rng(th.semilla+"bg");
    function cresta(base,amp,col,n,dent){g.fillStyle=col;g.beginPath();g.moveTo(0,h);var p=[];for(var i=0;i<=n;i++)p.push(i===n?p[0]:base-amp*(.3+R()*.7));
      for(i=0;i<=n;i++){var x=w*i/n;if(dent)g.lineTo(x,p[i]);else{var px=w*(i-.5)/n;i?g.quadraticCurveTo(px,p[i-1],x,(p[i]+p[i-1])/2):g.lineTo(0,p[0]);}}g.lineTo(w,p[n]);g.lineTo(w,h);g.closePath();g.fill();return p;}
    if(th.lejos==="mar"){cresta(h*.72,h*.25,"#7a4d8f",10);cresta(h*.8,h*.12,"#5a3a78",14);
      var gs=g.createLinearGradient(0,h*.82,0,h);gs.addColorStop(0,"#ff9a7a");gs.addColorStop(1,"#5a6fc4");g.fillStyle=gs;g.fillRect(0,h*.82,w,h*.18);
      g.fillStyle="rgba(255,245,200,.6)";for(var i=0;i<14;i++){var yy=h*.84+i*3,ww=60-i*3;g.fillRect(w*.7-ww/2+(R()*8-4),yy,ww,1.5);}}
    else if(th.lejos==="ciudad"){for(var x=0;x<w;){var bw=20+R()*46,bh=h*(.2+R()*.65);g.fillStyle=R()<.5?"#160a33":"#1d0f40";g.fillRect(x,h-bh,bw,bh);
      for(var yy=h-bh+6;yy<h-4;yy+=8)for(var xx=x+4;xx<x+bw-4;xx+=7)if(R()<.3){g.fillStyle=["#ffe08a","#7cf7ff","#ff8be0"][(R()*3)|0];g.globalAlpha=.6;g.fillRect(xx,yy,3,4);g.globalAlpha=1;}
      if(R()<.2){g.fillStyle="#ff3030";g.fillRect(x+bw/2,h-bh-8,2,8);}x+=bw+2;}}
    else if(th.lejos==="mesas"){g.fillStyle="#c9774a";for(var i2=0;i2<6;i2++){var mx=i2*w/6+R()*60,mw=80+R()*90,mh=h*(.3+R()*.35);g.beginPath();g.moveTo(mx-mw*.2,h);g.lineTo(mx,h-mh);g.lineTo(mx+mw,h-mh);g.lineTo(mx+mw*1.2,h);g.fill();
      g.fillStyle="rgba(120,50,20,.35)";g.fillRect(mx,h-mh,mw,6);g.fillStyle="#c9774a";}cresta(h*.92,h*.12,"#b0603a",16);}
    else if(th.lejos==="montes"){var p=cresta(h*.55,h*.5,"#7f9cc7",7,true);g.fillStyle="#ffffff";for(var k=0;k<7;k++){var x0=w*k/7,x1=w*(k+1)/7,y0=p[k],y1=p[k+1];if(y0<y1){g.beginPath();g.moveTo(x0,y0);g.lineTo(x0+(x1-x0)*.28,y0+(y1-y0)*.28);g.lineTo(x0+(x1-x0)*.18,y0+(y1-y0)*.38+8);g.closePath();g.fill();}
      else{g.beginPath();g.moveTo(x1,y1);g.lineTo(x1-(x1-x0)*.28,y1+(y0-y1)*.28);g.lineTo(x1-(x1-x0)*.18,y1+(y0-y1)*.38+8);g.closePath();g.fill();}}
      cresta(h*.82,h*.25,"#a8c0e0",12);}
    else if(th.lejos==="volcanes"){[[.25,.85,.3],[.7,.7,.22]].forEach(function(v){var x=w*v[0],hh=h*v[1],bw2=w*v[2];var gv=g.createLinearGradient(0,h-hh,0,h);gv.addColorStop(0,"#3a1008");gv.addColorStop(1,"#120403");g.fillStyle=gv;
        g.beginPath();g.moveTo(x-bw2,h);g.lineTo(x-bw2*.12,h-hh);g.lineTo(x+bw2*.12,h-hh);g.lineTo(x+bw2,h);g.fill();g.save();g.shadowColor="#ff6a00";g.shadowBlur=20;g.strokeStyle="#ff7a1a";g.lineWidth=3;
        g.beginPath();g.moveTo(x-bw2*.1,h-hh);g.lineTo(x-bw2*.2,h-hh*.6);g.lineTo(x-bw2*.35,h-hh*.2);g.moveTo(x+bw2*.08,h-hh);g.lineTo(x+bw2*.25,h-hh*.45);g.stroke();g.restore();
        g.fillStyle="rgba(80,60,60,.5)";for(var s=0;s<6;s++){g.beginPath();g.arc(x+s*6-10,h-hh-10-s*14,10+s*4,0,7);g.fill();}});cresta(h*.9,h*.15,"#1a0806",14);}
    else if(th.lejos==="synth"){g.save();[[.78,.42,"#2a0a4a"],[.9,.26,"#1a0636"]].forEach(function(cfg,ix){var p=cresta(h*cfg[0],h*cfg[1],cfg[2],ix?11:7,true);
        g.shadowColor="#ff2bd6";g.shadowBlur=8;g.strokeStyle=ix?"#ff2bd6":"#b026ff";g.lineWidth=2;g.beginPath();for(var i=0;i<p.length;i++)i?g.lineTo(w*i/(p.length-1),p[i]):g.moveTo(0,p[0]);g.stroke();
        g.shadowBlur=0;g.strokeStyle="rgba(255,43,214,.25)";g.lineWidth=1;for(var j=1;j<p.length-1;j++){g.beginPath();g.moveTo(w*j/(p.length-1),p[j]);g.lineTo(w*j/(p.length-1)+(R()-.5)*30,h);g.stroke();}});g.restore();}
    else if(th.lejos==="selva"){cresta(h*.55,h*.4,"#5d9c79",9);var c2=cresta(h*.72,h*.3,"#3f8a4a",13);
      g.fillStyle="rgba(240,250,255,.85)";g.fillRect(w*.33,h*.4,7,h*.4);g.fillStyle="rgba(255,255,255,.4)";g.beginPath();g.ellipse(w*.33+3,h*.8,18,5,0,0,7);g.fill();
      for(var b=0;b<70;b++){g.fillStyle=["#2f7d35","#3a9440","#276b2d"][b%3];g.beginPath();g.arc(R()*w,h*.82+R()*h*.1,8+R()*14,0,7);g.fill();}cresta(h*.95,h*.08,"#2a7330",20);}
    else if(th.lejos==="otono"){cresta(h*.6,h*.35,"#b98a5a",7);cresta(h*.78,h*.28,"#c99a4e",10);
      for(var b2=0;b2<60;b2++){var bx=R()*w,by=h*.78+R()*h*.14;g.fillStyle=["#e0601c","#f2a33a","#c4371f","#d98c2b"][b2%4];g.beginPath();g.arc(bx,by,5+R()*9,0,7);g.fill();}cresta(h*.95,h*.08,"#a8873a",18);}
    else if(th.lejos==="glaciar"){var pg=cresta(h*.5,h*.48,"#8fb4d6",8,true);g.fillStyle="rgba(255,255,255,.85)";
      for(var k2=0;k2<8;k2++){var xa=w*k2/8,xb=w*(k2+1)/8;g.beginPath();g.moveTo(xa,pg[k2]);g.lineTo(xb,pg[k2+1]);g.lineTo(xb,pg[k2+1]+14);g.lineTo(xa,pg[k2]+14);g.fill();}
      cresta(h*.78,h*.25,"#c9dcec",12,true);cresta(h*.92,h*.1,"#e6f0f8",16);}
    else if(th.lejos==="cyber"){for(var x3=0;x3<w;){var bw3=24+R()*60,bh3=h*(.25+R()*.7);g.fillStyle=R()<.5?"#070b26":"#0a1033";g.fillRect(x3,h-bh3,bw3,bh3);
        g.fillStyle=R()<.5?"#26e0ff":"#ff2bd6";g.globalAlpha=.8;for(var yy3=h-bh3+8;yy3<h;yy3+=14+R()*20)g.fillRect(x3+2,yy3,bw3-4,1.5);g.globalAlpha=1;
        if(R()<.3){g.fillStyle="#ff2bd6";g.fillRect(x3+bw3/2,h-bh3-14,2,14);}x3+=bw3+3;}}
    else if(th.lejos==="rascacielos"){for(var x4=0;x4<w;){var bw4=22+R()*50,bh4=h*(.25+R()*.7);g.fillStyle=R()<.5?"#141d2e":"#18233a";g.fillRect(x4,h-bh4,bw4,bh4);
        for(var y4=h-bh4+6;y4<h-4;y4+=8)for(var xx4=x4+4;xx4<x4+bw4-4;xx4+=7)if(R()<.22){g.fillStyle=R()<.8?"#ffd88a":"#9fd8ff";g.globalAlpha=.55;g.fillRect(xx4,y4,3,4);g.globalAlpha=1;}
        x4+=bw4+2;}}
    else if(th.lejos==="neon"){g.save();g.shadowColor="#ff2bd6";g.shadowBlur=10;g.strokeStyle="#ff2bd6";g.lineWidth=2;for(var r2=0;r2<2;r2++){g.beginPath();var n2=9;var ps=[];for(var i3=0;i3<=n2;i3++)ps.push(i3===n2?ps[0]:h*(.35+r2*.25)+R()*h*.3);
      for(i3=0;i3<=n2;i3++)g.lineTo(w*i3/n2,ps[i3]);g.stroke();g.strokeStyle="#7cf7ff";}g.restore();}
  });
}

/* ===================== LA PISTA ===================== */
var PISTAS={};
function pistaDe(def){
  if(PISTAS[def.id+def.semilla])return PISTAS[def.id+def.semilla];
  var R=rng(def.semilla), segs=[];
  function lastY(){return segs.length?segs[segs.length-1].y2:0;}
  function add(c,y){segs.push({i:segs.length,y1:lastY(),y2:y,c:c,sp:[],it:[],cars:[]});}
  function tramo(ent,man,sal,c,alto){var y0=lastY(),y1=y0+alto*SEG,tot=ent+man+sal,n;
    for(n=0;n<ent;n++)add(easeIn(0,c,n/ent),easeInOut(y0,y1,(n+1)/tot));
    for(n=0;n<man;n++)add(c,easeInOut(y0,y1,(ent+n+1)/tot));
    for(n=0;n<sal;n++)add(easeInOut(c,0,n/sal),easeInOut(y0,y1,(ent+man+n+1)/tot));}
  function alto(){var a=0;if(R()<def.colinas*.6)a=(R()<.5?-1:1)*(15+R()*35)*Math.min(1.3,def.colinas);var y=lastY()/SEG;if(y+a>70)a=-Math.abs(a);if(y+a<-30)a=Math.abs(a);return a;}
  tramo(10,50,10,0,0);
  while(segs.length<def.largo-160){
    var r=R(),dir=R()<.5?-1:1,c=dir*(2+((R()*3)|0)*1.6)*def.curvas;
    if(r<.2)tramo(10,20+((R()*40)|0),10,0,alto());
    else if(r<.55)tramo(15+((R()*20)|0),20+((R()*45)|0),15+((R()*20)|0),c,alto());
    else if(r<.75){var a2=alto()/2;tramo(12,20,12,c,a2);tramo(12,20,12,-c,a2);}
    else if(r<.87){for(var k=0;k<3;k++)tramo(8,5,8,0,(k%2?-1:1)*9*def.colinas);}
    else tramo(20,55,20,c*.55,alto());
  }
  tramo(30,40,30,0,-lastY()/SEG);tramo(10,40,10,0,0);
  segs[segs.length-1].y2=0;segs[0].y1=0;
  var N=segs.length,i,s;
  /* decorados */
  var tot=0;def.deco.forEach(function(d){tot+=d[1];});
  function elige(){var x=R()*tot;for(var j=0;j<def.deco.length;j++){x-=def.deco[j][1];if(x<=0)return def.deco[j][0];}return def.deco[0][0];}
  var previaC=0,tunel={};
  if(def.tuneles)for(var t0=START+120;t0<N-120;t0+=260+((R()*120)|0)){var tl=70+((R()*40)|0);for(var tt=t0;tt<t0+tl&&tt<N-60;tt++)tunel[tt]=1;}
  for(i=0;i<N;i++){s=segs[i];
    if(tunel[i]){s.tunel=1;if(i%3===0)s.sp.push({k:"anillo",o:0,c:1});continue;}
    if(i===START+2)s.sp.push({k:"arco",o:0,c:1});
    if(i>START-30&&i<START+34&&i%9===0){s.sp.push({k:"tribuna",o:-1.5});s.sp.push({k:"tribuna",o:1.5});continue;}
    if(def.lamparas&&i%12===0){s.sp.push({k:"farola",o:-1.12,f:1,ilu:1});s.sp.push({k:"farola",o:1.12,ilu:1});}
    if(Math.abs(s.c)>=2.6&&Math.abs(previaC)<2.6){for(var q=0;q<28&&i+q<N;q+=4)segs[i+q].sp.push({k:s.c>0?"chevD":"chevI",o:s.c>0?-1.25:1.25,s:1});}
    previaC=s.c;
    if(i%150===75){s.sp.push({k:"cartel",o:R()<.5?-1.55:1.55,v:(R()*4)|0,s:1});continue;}
    if(i%3===0&&R()<def.densidad){var k2=elige(),sd=R()<.5?-1:1;s.sp.push({k:k2,o:sd*(def.lado+R()*(k2==="edificio"?1.6:2.4)),v:(R()*8)|0,s:1});}
  }
  /* nitro y monedas */
  for(i=START+70;i<N-40;i+=60+((R()*70)|0)){var o=[-.6,0,.6][(R()*3)|0];
    if(R()<.35)segs[i].it.push({k:"nitro",o:o,on:1});
    else for(var m=0;m<12;m+=2)segs[i+m].it.push({k:"moneda",o:o,on:1});}
  /* minimapa */
  var sumC=0;for(i=0;i<N;i++)sumC+=segs[i].c;var K=.0045,extra=(Math.PI*2*(sumC>=0?1:-1)-K*sumC)/N,ang=0,px=0,py=0,pts=[];
  for(i=0;i<N;i++){ang+=segs[i].c*K+extra;px+=Math.sin(ang);py-=Math.cos(ang);pts.push([px,py]);}
  var ex=pts[N-1][0],ey=pts[N-1][1],mnx=1e9,mny=1e9,mxx=-1e9,mxy=-1e9;
  for(i=0;i<N;i++){pts[i][0]-=ex*i/N;pts[i][1]-=ey*i/N;mnx=Math.min(mnx,pts[i][0]);mxx=Math.max(mxx,pts[i][0]);mny=Math.min(mny,pts[i][1]);mxy=Math.max(mxy,pts[i][1]);}
  var esc2=1/Math.max(mxx-mnx,mxy-mny);for(i=0;i<N;i++){pts[i][0]=(pts[i][0]-(mnx+mxx)/2)*esc2;pts[i][1]=(pts[i][1]-(mny+mxy)/2)*esc2;}
  return (PISTAS[def.id+def.semilla]={segs:segs,N:N,LEN:N*SEG,mapa:pts});
}

/* ===================== SONIDO ===================== */
var AU=null;
function audio(){
  if(AU)return AU;var C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
  try{var ctx=new C(),mg=ctx.createGain();mg.gain.value=.5;mg.connect(ctx.destination);
    var o1=ctx.createOscillator(),o2=ctx.createOscillator(),lp=ctx.createBiquadFilter(),eg=ctx.createGain();o1.type="sawtooth";o2.type="square";lp.type="lowpass";lp.frequency.value=700;eg.gain.value=0;
    o1.connect(lp);o2.connect(lp);lp.connect(eg);eg.connect(mg);o1.start();o2.start();
    var nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),d=nb.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    var ns=ctx.createBufferSource();ns.buffer=nb;ns.loop=true;var bp=ctx.createBiquadFilter();bp.type="bandpass";bp.frequency.value=900;var ng=ctx.createGain();ng.gain.value=0;ns.connect(bp);bp.connect(ng);ng.connect(mg);ns.start();
    AU={ctx:ctx,o1:o1,o2:o2,lp:lp,eg:eg,ng:ng,bp:bp,nb:nb,mg:mg};}catch(e){AU=null;}
  return AU;
}
function sonMotor(v,boost,on){var a=AU;if(!a)return;var t=a.ctx.currentTime;
  if(!on){a.eg.gain.setTargetAtTime(0,t,.05);a.ng.gain.setTargetAtTime(0,t,.05);return;}
  var marcha=Math.min(4,Math.floor(v*5)),f=v*5-marcha,fr=48+f*95+marcha*14+(v<.02?0:6);
  a.o1.frequency.setTargetAtTime(fr,t,.04);a.o2.frequency.setTargetAtTime(fr/2,t,.04);a.lp.frequency.setTargetAtTime(500+v*1500,t,.05);
  a.eg.gain.setTargetAtTime(.05+v*.06,t,.05);a.ng.gain.setTargetAtTime(boost?.12:v*.025,t,.08);a.bp.frequency.setTargetAtTime(boost?1800:700+v*900,t,.1);}
function pita(f,dur,tipo,vol){var a=AU;if(!a)return;try{var t=a.ctx.currentTime,o=a.ctx.createOscillator(),gg=a.ctx.createGain();o.type=tipo||"sine";o.frequency.setValueAtTime(f,t);
  if(tipo==="triangle")o.frequency.exponentialRampToValueAtTime(f*1.5,t+dur);gg.gain.setValueAtTime(vol||.2,t);gg.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(gg);gg.connect(a.mg);o.start(t);o.stop(t+dur+.02);}catch(e){}}
function golpe(){var a=AU;if(!a)return;try{var t=a.ctx.currentTime,s=a.ctx.createBufferSource(),f=a.ctx.createBiquadFilter(),gg=a.ctx.createGain();s.buffer=a.nb;f.type="lowpass";f.frequency.value=320;gg.gain.setValueAtTime(.5,t);gg.gain.exponentialRampToValueAtTime(.001,t+.3);
  s.connect(f);f.connect(gg);gg.connect(a.mg);s.start(t);s.stop(t+.32);}catch(e){}}
function vibra(ms){if(P.op.vibra&&navigator.vibrate)try{navigator.vibrate(ms);}catch(e){}}

/* ===================== LA CARRERA ===================== */
function crearCarrera(cv,cfg){
  var g=cv.getContext("2d"), def=cfg.def, T=pistaDe(def), segs=T.segs, N=T.N, LEN=T.LEN;
  var W=0,H=0,D=1,fx=1,fy=1,Hz=0,cielo=null;
  var mc=cfg.coche.m, mej=cfg.coche.mej||{motor:0,nitro:0,agarre:0};
  var vmax=VMAX*mc.vel*(1+.03*mej.motor), acel=vmax/5.2*mc.acel, cf=.3*(1-.1*mej.agarre)/mc.manejo;
  var demo=!!cfg.demo, op=cfg.op||P.op, vueltas=cfg.vueltas||VUELTAS;
  var S={pos:0,x:0,v:0,nitro:.35,boost:0,t:0,fase:demo?"carrera":"cuenta",cuenta:3.5,giro:0,dist:0,z0:0,vuelta:0,lapT0:0,vueltasT:[],mejorV:null,choque:0,tiembla:0,
    derrapa:0,rebufo:0,monedas:0,msg:"",msgT:0,puesto:1,fin:null,pausa:false,bg1:0,bg2:0,ultSeg:0,frame:0,perfecta:false,acHeld:0,adelantos:0,fantasma:null,grab:[],tiempo:0};
  var IN={izq:0,der:0,acel:0,freno:0,nitro:0,tilt:null};
  /* parrilla: 8 lugares en filas de dos detrás de la meta */
  var cars=[], hueco=demo?0:(cfg.salida==null?5:cfg.salida), nRiv=cfg.rivales==null?7:cfg.rivales;
  var difV={paseo:[.68,.8],normal:[.83,.96],pro:[.92,1.03]}[op.dif]||[.78,.9];
  function slotZ(k){return (START-3)*SEG-Math.floor(k/2)*SEG*3.5;}
  function slotX(k){return k%2?.45:-.45;}
  for(var k=0,ri=0;k<nRiv+1;k++){
    if(k===hueco){S.z0=slotZ(k);S.x=slotX(k);continue;}
    var rv=RIVALES[ri%RIVALES.length],R0=rng(def.semilla+"r"+ri),mm=modelo(rv[2]);
    var tv=VMAX*lerp(difV[0],difV[1],ri/(nRiv-1||1))*(.97+R0()*.06);
    cars.push({nombre:rv[0],col:rv[1],m:mm,z:slotZ(k),z0:slotZ(k),x:slotX(k),lane:slotX(k),v:0,tv:tv,dist:0,seg:null,img:null,fin:null});
    ri++;
  }
  if(demo){S.z0=(START+2)*SEG;S.x=0;}
  S.pos=S.z0-PZ;S.ultSeg=segIdx(S.z0);
  function imgRival(c,lado){return spriteCoche(c.m,c.col,ladoQ(lado,2),null,demo?160:220);}
  var anchoP=demo?300:360;function imgJug(lado){return spriteCoche(mc,cfg.coche.col,ladoQ(lado,3),cfg.coche.neon,anchoP);}
  /* se dibujan antes de salir para que no haya tirones en carrera */
  for(var c1=0;c1<cars.length;c1++)for(var pr2=-2;pr2<=2;pr2++)imgRival(cars[c1],pr2/2);
  var fant=cfg.fantasma||null, imgF=fant?spriteCoche(mc,"#9fe8ff",0,null,200):null;
  function mod(n,m){return ((n%m)+m)%m;}
  function segIdx(z){return mod(Math.floor(z/SEG),N);}
  function segAt(z){return segs[segIdx(z)];}
  function progP(){return S.z0-START*SEG+S.dist;}
  function progC(c){return c.z0-START*SEG+c.dist;}
  for(var c0=0;c0<cars.length;c0++){var sg=segAt(cars[c0].z);sg.cars.push(cars[c0]);cars[c0].seg=sg;}

  /* tamaño */
  function mide(){
    var r=cv.parentNode.getBoundingClientRect(), w=Math.max(280,Math.round(r.width)), full=document.body.classList.contains("ap-full");
    var h=cfg.alto?cfg.alto:full?Math.round(window.innerHeight-(cfg.reserva||0)):Math.round(Math.min(window.innerHeight*.74,w>560?w*.56:w*1.15));
    h=Math.max(240,h);D=Math.min(2,window.devicePixelRatio||1);
    if(w===W&&h===H&&cv.width===Math.round(w*D))return;
    W=w;H=h;cv.width=Math.round(W*D);cv.height=Math.round(H*D);cv.style.height=H+"px";
    var pt=W<H&&!cfg.demo;Hz=H*(pt?.4:.5);fy=H-Hz-H*(pt?.2:.04);fx=Math.min(W/2,fy*1.9);if(pt)fx=W*.5;
    cielo=null;capaRetro=null;
    if(!demo){var need=Math.round(clamp(SPR_W*fx/CAMH*1.05*D/120,2,8))*120;if(need!==anchoP){anchoP=need;for(var q=-3;q<=3;q++)imgJug(q/3);}}
  }
  /* cielo pintado una vez por tamaño */
  function pintaCielo(){
    var c=lienzo(Math.round(W*D),Math.round(H*D)),q=c.getContext("2d");q.scale(D,D);
    var gr=q.createLinearGradient(0,0,0,Hz);def.cielo.forEach(function(col,i){gr.addColorStop(i/(def.cielo.length-1),col);});q.fillStyle=gr;q.fillRect(0,0,W,Hz+2);
    q.fillStyle=def.cielo[def.cielo.length-1];q.fillRect(0,Hz,W,H-Hz);
    if(def.noche||def.clima==="estrellas"){var R=rng("st"+def.id);for(var i=0;i<140;i++){q.globalAlpha=.3+R()*.7;q.fillStyle="#fff";q.fillRect(R()*W,R()*Hz*.85,R()<.1?2:1,R()<.1?2:1);}q.globalAlpha=1;}
    var a=def.astro;if(a){var ax=W*a.x,ay=Hz*a.y,ar=Math.min(W,H)*a.r;var gl=q.createRadialGradient(ax,ay,ar*.3,ax,ay,ar*3);gl.addColorStop(0,rgba(a.c,.55));gl.addColorStop(1,rgba(a.c,0));q.fillStyle=gl;q.fillRect(ax-ar*3,ay-ar*3,ar*6,ar*6);
      if(a.t==="planeta"){var gp=q.createLinearGradient(ax-ar,ay-ar,ax+ar,ay+ar);gp.addColorStop(0,"#ffd1f3");gp.addColorStop(1,"#6b2bd1");q.fillStyle=gp;q.beginPath();q.arc(ax,ay,ar,0,7);q.fill();
        q.strokeStyle="rgba(255,220,255,.7)";q.lineWidth=ar*.12;q.beginPath();q.ellipse(ax,ay,ar*1.8,ar*.4,-.3,0,7);q.stroke();}
      else if(a.t==="synth"){var sc2=lienzo(Math.ceil(ar*2+4),Math.ceil(ar*2+4)),sq=sc2.getContext("2d"),sg=sq.createLinearGradient(0,0,0,ar*2);sg.addColorStop(0,"#ffe76b");sg.addColorStop(.5,"#ff9a3d");sg.addColorStop(1,"#ff2b8a");
        sq.fillStyle=sg;sq.beginPath();sq.arc(ar+2,ar+2,ar,0,7);sq.fill();sq.globalCompositeOperation="destination-out";for(var b=0;b<7;b++){var yb=ar*(1.05+b*.14),hb=ar*(.03+b*.014);sq.fillRect(0,yb,ar*2+4,hb);}
        q.save();q.shadowColor="#ff4f9a";q.shadowBlur=ar*.5;q.drawImage(sc2,ax-ar-2,ay-ar-2);q.restore();}
      else{q.fillStyle=a.c;q.beginPath();q.arc(ax,ay,ar,0,7);q.fill();if(a.t==="sol"&&def.id==="costa"){q.fillStyle=rgba(def.cielo[1],.35);for(var j=0;j<4;j++)q.fillRect(ax-ar,ay+ar*(.1+j*.22),ar*2,ar*.08);}}}
    cielo=c;
  }

  /* partículas en pantalla */
  var PART=[], CLIMA=[];
  function chispa(x,y,n,col,vel,vida,tam,grav){for(var i=0;i<n;i++)PART.push({x:x,y:y,vx:(Math.random()-.5)*vel,vy:(Math.random()-.8)*vel,v:vida*(.6+Math.random()*.6),v0:vida,c:col,t:tam*(.6+Math.random()*.8),g:grav||0});}
  function aviso(t,dur){S.msg=t;S.msgT=dur||1.6;}

  /* ---------- actualización ---------- */
  function piloto(ps){var objetivo=0,c;
    for(var n=1;n<14;n++){var sg=segs[(ps.i+n)%N];for(var j=0;j<sg.cars.length;j++){c=sg.cars[j];if(Math.abs(c.x-S.x)<.5&&c.v<S.v){objetivo=c.x>0?-.55:.55;}}}
    return clamp((objetivo-S.x)*2.5+ps.c*.09,-1,1);}
  function actualiza(dt){
    var ps=segAt(S.pos+PZ), sp=S.v/vmax;
    S.t+=dt;if(S.msgT>0)S.msgT-=dt;if(S.tiembla>0)S.tiembla-=dt;if(S.choque>0)S.choque-=dt;
    if(S.fase==="cuenta"){var antes=Math.ceil(S.cuenta);S.cuenta-=dt;if(IN.acel||op.auto)S.acHeld+=dt;else S.acHeld=0;
      if(Math.ceil(S.cuenta)!==antes&&S.cuenta>0&&op.sonido)pita(520,.18,"sine",.2);
      if(S.cuenta<=0){S.fase="carrera";S.lapT0=S.t;if(op.sonido)pita(1040,.4,"sine",.25);
        if(!op.auto&&S.acHeld>0&&S.acHeld<.6){S.boost=1;S.perfecta=true;S.v=vmax*.3;aviso("¡Salida perfecta!");}}
      sonMotor(IN.acel||op.auto?.25:.05,0,op.sonido&&!demo);return;}
    /* dirección */
    var steer=0;
    if(demo||S.fase==="fin")steer=piloto(ps);
    else if(IN.tilt!=null&&op.ctrl==="inclina")steer=IN.tilt;
    else steer=(IN.der?1:0)-(IN.izq?1:0);
    S.giro=lerp(S.giro,steer,Math.min(1,dt*10));
    var dx=dt*2.1*Math.min(1,sp*1.5+.2);
    S.x+=steer*dx;
    var fc=dx*sp*ps.c*cf;S.x-=fc;
    if(op.asist&&!demo){S.x+=fc*.55;if(Math.abs(S.x)>.8&&steer*S.x<=0)S.x-=Math.sign(S.x)*dt*.7*sp;}
    /* velocidad */
    var acelera=demo||S.fase==="fin"||op.auto||IN.acel, frena=IN.freno&&S.fase!=="fin";
    var usaN=(IN.nitro||(demo&&S.nitro>.6))&&S.nitro>0&&S.fase==="carrera";
    if(usaN){S.boost=Math.min(1,S.boost+dt*4);S.nitro=Math.max(0,S.nitro-dt*.3/(1+.18*mej.nitro));}else S.boost=Math.max(0,S.boost-dt*1.5);
    var tope=vmax*(1+.32*S.boost);
    if(frena)S.v-=vmax*1.1*dt;else if(acelera)S.v+=acel*dt*(1-sp*.35)+vmax*.9*dt*S.boost;else S.v-=vmax/5*dt;
    if(S.fase==="fin")tope=vmax*.55;
    if(Math.abs(S.x)>1.08){if(S.v>vmax*.32)S.v-=vmax*.95*dt;S.tiembla=.1;if(Math.random()<.5)chispa(W/2+(Math.random()-.5)*W*.2,Hz+fy,1,def.colina,60,.5,6,-20);}
    if(S.v>tope)S.v=Math.max(tope,S.v-vmax*.8*dt);
    S.v=Math.max(0,S.v);S.x=clamp(S.x,-2.6,2.6);
    /* choques con la orilla */
    var pw=CAR_W/RW*.5;
    if(Math.abs(S.x)>1.05&&S.choque<=0){for(var j=0;j<ps.sp.length;j++){var o=ps.sp[j];if(!o.s)continue;var ow=DECOS[o.k].w/RW*.5,oc=o.o+(o.o<0?-ow:ow);
      if(Math.abs(S.x-oc)<pw+ow*.8){S.v=Math.min(S.v,vmax*.25);S.x-=Math.sign(S.x)*.12;S.choque=.6;S.tiembla=.35;chispa(W/2,Hz+fy*.85,14,"#ffd166",260,.5,3,200);if(op.sonido)golpe();vibra(40);aviso("¡Ups!",.8);break;}}}
    /* choques con autos, rebufo y adelantos */
    var pz=S.pos+PZ;S.rebufo=0;
    for(j=0;j<cars.length;j++){var c=cars[j],dz=mod(c.z-pz,LEN);
      if(dz<SEG*1.1&&Math.abs(c.x-S.x)<.42&&S.v>c.v&&S.choque<=0){S.v=c.v*.8;S.x+=(S.x>c.x?1:-1)*.1;c.v*=1.04;S.choque=.4;S.tiembla=.3;chispa(W/2,Hz+fy*.8,12,"#ffe08a",220,.45,3,220);if(op.sonido)golpe();vibra(30);}
      if(dz>SEG*2&&dz<SEG*14&&Math.abs(c.x-S.x)<.32&&S.v>vmax*.5){S.rebufo=1;S.nitro=Math.min(1,S.nitro+dt*.07*(1+.18*mej.nitro));}}
    /* derrape */
    S.derrapa=sp>.72&&Math.abs(ps.c)>=2.4&&steer*ps.c>.3?1:0;
    if(S.derrapa){S.nitro=Math.min(1,S.nitro+dt*.09*(1+.18*mej.nitro));if(Math.random()<.7){var ww=CAR_W*fx/CAMH;chispa(W/2+(Math.random()<.5?-1:1)*ww*.33,Hz+fy-4,1,"#e8e8f0",50,.7,10,-30);}}
    /* avanzar */
    S.pos=S.pos+S.v*dt;if(S.pos>=LEN)S.pos-=LEN;S.dist+=S.v*dt;
    /* objetos recogidos */
    var si=segIdx(S.pos+PZ);
    while(S.ultSeg!==si){S.ultSeg=(S.ultSeg+1)%N;var sg=segs[S.ultSeg];
      for(j=0;j<sg.it.length;j++){var it=sg.it[j];if(it.on&&Math.abs(it.o-S.x)<.32){it.on=0;
        if(it.k==="moneda"){S.monedas++;if(op.sonido)pita(1320,.12,"triangle",.12);chispa(W/2,Hz+fy*.6,5,"#ffd400",160,.45,3,160);}
        else{S.nitro=Math.min(1,S.nitro+.4);if(op.sonido)pita(660,.3,"triangle",.18);aviso("+ Nitro",.8);chispa(W/2,Hz+fy*.6,10,"#26e0ff",200,.5,4,100);}}}}
    /* vueltas */
    if(!demo&&S.fase==="carrera"){var pr=progP(),vu=Math.floor(pr/LEN);
      if(pr>=0&&vu>S.vuelta){var tv=S.t-S.lapT0;S.vueltasT.push(tv);S.lapT0=S.t;S.vuelta=vu;
        if(vu>=2&&S.grab.length&&(!fant||tv*1000<fant.t))S.nueva={t:Math.round(tv*1000),z:S.grab.slice(),x:S.grabX.slice()};S.grab=[];S.grabX=[];
        if(S.mejorV==null||tv<S.mejorV){S.mejorV=tv;if(vu>1)aviso("¡Mejor vuelta! "+tiempo(tv*1000));}
        for(var a2=0;a2<N;a2++)for(var b2=0;b2<segs[a2].it.length;b2++)segs[a2].it[b2].on=1;
        if(vu>=vueltas){terminar();}
        else if(vu===vueltas-1)aviso("¡Última vuelta!",2);else aviso("Vuelta "+(vu+1)+" de "+vueltas,1.4);}
      if(pr>=0){S.grabT=(S.grabT||0)+dt;if(!S.grabX)S.grabX=[];if(S.grabT>=.1){S.grabT-=.1;S.grab.push(Math.round(mod(pr,LEN)/10));S.grabX.push(Math.round(S.x*100));}}
      S.tiempo=S.t-(S.t0||(S.t0=S.lapT0));}
    /* rivales */
    var pp=progP(),orden=1;
    for(j=0;j<cars.length;j++){c=cars[j];var gap=progC(c)-pp,tv2=c.tv;
      if(S.fase==="carrera"&&!demo){if(gap>SEG*40)tv2*=.92;else if(gap<-SEG*50)tv2=Math.min(VMAX*1.02,tv2*1.07);}
      if(c.fin)tv2=c.tv*.6;
      c.v+=(c.v<tv2?VMAX/6:-VMAX/4)*dt;if(Math.abs(c.v-tv2)<VMAX/40)c.v=tv2;
      var dir=0,cs=segIdx(c.z);
      for(var n=1;n<10&&!dir;n++){var sg2=segs[(cs+n)%N];
        if(!demo&&sg2.i===segIdx(pz)&&Math.abs(S.x-c.x)<.5&&S.v<c.v)dir=S.x>c.x?-1:1;
        for(var q=0;q<sg2.cars.length;q++){var o2=sg2.cars[q];if(o2!==c&&Math.abs(o2.x-c.x)<.5&&o2.v<c.v){dir=o2.x>c.x?-1:1;break;}}}
      if(dir){c.x+=dir*dt*1.1;if(Math.abs(c.x)>.82){c.x=clamp(c.x,-.82,.82);c.lane=-c.lane;}}else c.x+=(c.lane-c.x)*dt*.4;
      c.z+=c.v*dt;if(c.z>=LEN)c.z-=LEN;c.dist+=c.v*dt;
      var nsg=segAt(c.z);if(nsg!==c.seg){var ix=c.seg.cars.indexOf(c);if(ix>=0)c.seg.cars.splice(ix,1);nsg.cars.push(c);c.seg=nsg;}
      if(!c.fin&&progC(c)>=vueltas*LEN&&!demo)c.fin=S.t;
      if(progC(c)>pp||(c.fin&&!S.fin))orden++;}
    if(!demo&&S.fase==="carrera"){if(orden<S.puesto&&S.t>4){S.adelantos++;if(op.sonido)pita(880,.12,"triangle",.1);}S.puesto=orden;}
    /* paralaje */
    S.bg1+=ps.c*sp*dt*14;S.bg2+=ps.c*sp*dt*38;
    sonMotor(sp/(1+.32),S.boost>.3,op.sonido&&!demo&&S.fase!=="fin");
    /* partículas */
    for(j=PART.length-1;j>=0;j--){var p=PART[j];p.v-=dt;if(p.v<=0){PART.splice(j,1);continue;}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;}
    if(PART.length>260)PART.splice(0,PART.length-260);
  }
  function terminar(){
    S.fase="fin";var total=S.t-S.t0, puesto=1;
    for(var j=0;j<cars.length;j++)if(cars[j].fin&&cars[j].fin<=S.t)puesto++;
    S.fin={puesto:puesto,total:total,mejorV:S.mejorV,monedas:S.monedas,vueltas:S.vueltasT.slice(),nueva:S.nueva||null,adelantos:S.adelantos};
    aviso(puesto===1?"¡GANASTE!":"¡Meta!",3);if(op.sonido){pita(784,.18);setTimeout(function(){pita(1046,.35);},180);}
    for(var i=0;i<60;i++)PART.push({x:Math.random()*W,y:-10-Math.random()*H*.3,vx:(Math.random()-.5)*60,vy:60+Math.random()*120,v:3,v0:3,c:["#ffd400","#ff3fa4","#26e0ff","#7cff4f","#fff"][i%5],t:5,g:30,conf:1});
    setTimeout(function(){if(cfg.alTerminar&&L.activo)cfg.alTerminar(S.fin);},2300);
  }

  /* ---------- dibujo ---------- */
  function quad(x1,y1,w1,x2,y2,w2,col){g.fillStyle=col;g.beginPath();g.moveTo(x1-w1,y1);g.lineTo(x2-w2,y2);g.lineTo(x2+w2,y2);g.lineTo(x1+w1,y1);g.closePath();g.fill();}
  function quadL(xa,ya,xb,yb,xc,yc,xd,yd,col){g.fillStyle=col;g.beginPath();g.moveTo(xa,ya);g.lineTo(xb,yb);g.lineTo(xc,yc);g.lineTo(xd,yd);g.closePath();g.fill();}
  function sprite(img,ww,sc,X,Y,ox,clip,alpha){var dw=ww*sc*fx,dh=dw*img.height/img.width,x=X+dw*ox,y=Y-dh;if(dw<1||x>W||x+dw<0)return;
    var cut=clip?Math.max(0,y+dh-clip):0;if(cut>=dh)return;if(alpha!=null)g.globalAlpha=alpha;g.drawImage(img,0,0,img.width,img.height*(1-cut/dh),x,y,dw,dh-cut);if(alpha!=null)g.globalAlpha=1;}
  var GRID=[1.5,2.4,3.6,5.2,7.4,10.4,14.6];
  function rejilla(s,X1,Y1,w1,X2,Y2,w2,sc1,sc2){
    var lim=Math.min(Y1,s.clip);if(lim<=Y2)return;g.fillStyle=def.grid;
    if(s.i%2===0&&Y1<=s.clip+1.5){var lh=Math.max(1,w1/110);g.globalAlpha=.85;g.fillRect(0,Y1-lh,W,lh);}
    g.globalAlpha=.75;g.beginPath();
    for(var i=0;i<GRID.length;i++){var o1=GRID[i]*RW*sc1*fx,o2=GRID[i]*RW*sc2*fx,a=Math.max(.6,w1/80),b=Math.max(.5,w2/80);
      for(var sd=-1;sd<=1;sd+=2){var xa=X1+sd*o1,xb=X2+sd*o2;if((xa<-20&&xb<-20)||(xa>W+20&&xb>W+20))continue;g.moveTo(xa-a,Y1);g.lineTo(xb-b,Y2);g.lineTo(xb+b,Y2);g.lineTo(xa+a,Y1);g.closePath();}}
    g.fill();g.globalAlpha=1;
  }
  function aurora(){
    var t=S.t*.25;g.save();g.globalCompositeOperation="lighter";
    [["rgba(80,255,170,",.0,.28],["rgba(60,200,255,",2.1,.2],["rgba(170,90,255,",4.2,.14]].forEach(function(c){
      var top=Hz*c[2],alto=Hz*.38,gr=g.createLinearGradient(0,top,0,top+alto);gr.addColorStop(0,c[0]+"0)");gr.addColorStop(.25,c[0]+".48)");gr.addColorStop(1,c[0]+"0)");g.fillStyle=gr;
      g.beginPath();g.moveTo(0,top+alto);for(var x=0;x<=W;x+=W/24){var y=top+Math.sin(x*.008+t+c[1])*Hz*.06+Math.sin(x*.021-t*1.3)*Hz*.03;g.lineTo(x,y);}g.lineTo(W,top+alto);g.closePath();g.fill();});
    g.restore();
  }
  var capaRetro=null;
  function retro(){
    if(!capaRetro){var c=lienzo(Math.round(W*D),Math.round(H*D)),q=c.getContext("2d");q.scale(D,D);
      q.fillStyle="rgba(0,0,0,.13)";for(var y=0;y<H;y+=3)q.fillRect(0,y,W,1);
      var v=q.createRadialGradient(W/2,H*.55,Math.min(W,H)*.35,W/2,H*.55,Math.max(W,H)*.78);v.addColorStop(0,"rgba(0,0,0,0)");v.addColorStop(1,"rgba(0,0,0,.42)");q.fillStyle=v;q.fillRect(0,0,W,H);capaRetro=c;}
    g.setTransform(1,0,0,1,0,0);g.drawImage(capaRetro,0,0);g.setTransform(D,0,0,D,0,0);
  }
  function dibuja(){
    S.frame++;
    if(!cielo)pintaCielo();
    g.setTransform(1,0,0,1,0,0);g.drawImage(cielo,0,0);g.setTransform(D,0,0,D,0,0);
    if(def.aurora)aurora();
    var tb=(S.tiembla>0&&!op.calma)?(Math.random()-.5)*6:0;if(tb)g.translate(tb,tb*.5);
    var base=segAt(S.pos),bp=mod(S.pos,SEG)/SEG,ps=segAt(S.pos+PZ),pp=mod(S.pos+PZ,SEG)/SEG,pY=lerp(ps.y1,ps.y2,pp);
    var camY=pY+CAMH+(S.v>0&&!op.calma?Math.sin(S.t*30)*S.v/vmax*6:0), camX=S.x*RW;
    var fov=1+S.boost*.08;
    /* fondos */
    var bgL=lejos(def),lh=H*.3,lw=bgL.width*lh/bgL.height,ly=Hz-lh*.97+clamp(pY/120,-20,30),off=mod(S.bg1*lw*.01,lw);
    for(var x0=-off-lw;x0<W;x0+=lw)g.drawImage(bgL,x0,ly,lw,lh);
    g.fillStyle=def.colina;var off2=S.bg2*2,ch=H*.06,cyy=Hz-ch*.4+clamp(pY/80,-20,40);g.beginPath();g.moveTo(0,H);
    for(var xx=0;xx<=W+8;xx+=8)g.lineTo(xx,cyy-ch*(.5+.5*Math.sin((xx+off2)*.011)+.3*Math.sin((xx+off2)*.031)));g.lineTo(W,H);g.closePath();g.fill();
    /* carretera */
    var maxy=H,x=0,dxc=-(base.c*bp),looped,n,s;
    for(n=0;n<DRAW;n++){
      s=segs[(base.i+n)%N];looped=s.i<base.i;var cz=S.pos-(looped?LEN:0);
      var z1=s.i*SEG-cz,z2=(s.i+1)*SEG-cz;s.fr=0;
      var sc1=CAMD/z1/fov,sc2=CAMD/z2/fov;
      var X1=W/2+sc1*(x-camX)*fx,X2=W/2+sc2*(x+dxc-camX)*fx;
      var Y1=Hz-sc1*(s.y1-camY)*fy,Y2=Hz-sc2*(s.y2-camY)*fy;
      var w1=sc1*RW*fx,w2=sc2*RW*fx;
      x+=dxc;dxc+=s.c;
      s.clip=maxy;
      if(z1<=CAMD*10||Y2>=Y1||Y2>=maxy)continue;
      s.fr=S.frame;s.X1=X1;s.Y1=Y1;s.X2=X2;s.Y2=Y2;s.sc1=sc1;s.sc2=sc2;
      var k=Math.floor(s.i/RUMBLE)%2;Y2-=.8;
      g.fillStyle=def.cesped[k];g.fillRect(0,Y2,W,Math.min(Y1,s.clip)-Y2);
      if(def.grid&&!s.tunel)rejilla(s,X1,Y1,w1,X2,Y2,w2,sc1,sc2);
      var r1=w1/7,r2=w2/7;
      quadL(X1-w1-r1,Y1,X1-w1,Y1,X2-w2,Y2,X2-w2-r2,Y2,def.arcen[k]);quadL(X1+w1+r1,Y1,X1+w1,Y1,X2+w2,Y2,X2+w2+r2,Y2,def.arcen[k]);
      if(s.i===START+2||s.i===START+3){var nc=12;for(var c=0;c<nc;c++){var a1=X1-w1+2*w1*c/nc,b1=X1-w1+2*w1*(c+1)/nc,a3=X2-w2+2*w2*c/nc,b3=X2-w2+2*w2*(c+1)/nc;quadL(a1,Y1,b1,Y1,b3,Y2,a3,Y2,(c+s.i)%2?"#f4f4f4":"#16161a");}}
      else{quad(X1,Y1,w1,X2,Y2,w2,def.asfalto[k]);
        if(!k){var l1=w1/38,l2=w2/38;for(var ln=1;ln<3;ln++){var lx1=X1-w1+2*w1*ln/3,lx2=X2-w2+2*w2*ln/3;quad(lx1,Y1,l1,lx2,Y2,l2,def.linea);}}
        if(def.noche){g.fillStyle=rgba(def.arcen[0],.07);g.fillRect(X1-w1-r1,Y1-1,r1*.6,1);}}
      var f=1/Math.exp(Math.pow(n/DRAW,2)*def.dens);
      if(f<.98){g.fillStyle=rgba(def.niebla,1-f);g.fillRect(0,Y2,W,Math.min(Y1,s.clip)-Y2);}
      maxy=Y2;
    }
    /* faros de noche */
    if(def.noche){g.save();g.globalCompositeOperation="lighter";var hg=g.createLinearGradient(0,Hz+fy,0,Hz+fy*.2);hg.addColorStop(0,"rgba(255,240,200,.16)");hg.addColorStop(1,"rgba(255,240,200,0)");g.fillStyle=hg;
      g.beginPath();g.moveTo(W/2-fx*.4,Hz+fy);g.lineTo(W/2-fx*.12,Hz+fy*.25);g.lineTo(W/2+fx*.12,Hz+fy*.25);g.lineTo(W/2+fx*.4,Hz+fy);g.fill();g.restore();}
    /* de atrás hacia adelante: decorados, objetos, autos y el jugador */
    var pz=S.pos+PZ, fz=null;
    if(fant&&S.fase==="carrera"&&S.vuelta>=1){var idx=Math.floor((S.t-S.lapT0)*10);if(idx<fant.z.length){fz={z:mod(fant.z[idx]*10+START*SEG,LEN),x:fant.x[idx]/100};}}
    for(n=DRAW-1;n>0;n--){s=segs[(base.i+n)%N];if(s.fr!==S.frame)continue;
      for(var j=0;j<s.sp.length;j++){var o=s.sp[j],d=DECOS[o.k],img=spriteDeco(o.k,o.v);
        var X=s.X1+s.sc1*o.o*RW*fx;sprite(img,d.w,s.sc1,X,s.Y1,(o.k==="arco"||o.k==="anillo")?-.5:(o.o<0?-1:0),s.clip);
        if(o.ilu&&def.noche){var rr2=d.w*s.sc1*fx*.35;if(rr2>2){g.save();g.globalCompositeOperation="lighter";g.fillStyle="rgba(255,230,160,.08)";g.beginPath();g.ellipse(X+(o.o<0?rr2*.3:rr2*.6),s.Y1,rr2*1.4,rr2*.35,0,0,7);g.fill();
          if(def.mojado){var lx=X+(o.o<0?rr2*.3:rr2*.6),lr=Math.min(s.clip,s.Y1+rr2*5)-s.Y1;if(lr>1){var gm=g.createLinearGradient(0,s.Y1,0,s.Y1+lr);gm.addColorStop(0,"rgba(255,225,150,.32)");gm.addColorStop(1,"rgba(255,225,150,0)");g.fillStyle=gm;g.fillRect(lx-rr2*.25,s.Y1,rr2*.5,lr);}}
          g.restore();}}}
      for(j=0;j<s.it.length;j++){var it=s.it[j];if(!it.on)continue;var Xi=s.X1+s.sc1*it.o*RW*fx,ri=Math.max(1.5,s.sc1*230*fx),Yi=s.Y1-ri*1.6;if(Yi+ri>s.clip)continue;
        if(it.k==="moneda"){var sx2=Math.abs(Math.cos(S.t*4+s.i*.3));g.fillStyle="#b8860b";g.beginPath();g.ellipse(Xi,Yi,ri*Math.max(.15,sx2),ri,0,0,7);g.fill();g.fillStyle="#ffd400";g.beginPath();g.ellipse(Xi,Yi,ri*.78*Math.max(.12,sx2),ri*.78,0,0,7);g.fill();}
        else{var gn=g.createRadialGradient(Xi,Yi,1,Xi,Yi,ri*1.8);gn.addColorStop(0,"#ffffff");gn.addColorStop(.35,"#26e0ff");gn.addColorStop(1,"rgba(38,224,255,0)");g.fillStyle=gn;g.beginPath();g.arc(Xi,Yi,ri*1.8*(1+.12*Math.sin(S.t*8)),0,7);g.fill();
          g.fillStyle="#fff";g.font="bold "+Math.max(6,ri*1.2|0)+"px system-ui";g.textAlign="center";g.textBaseline="middle";g.fillText("N",Xi,Yi);}}
      if(fz&&segIdx(fz.z)===s.i){var pc=mod(fz.z,SEG)/SEG,scg=lerp(s.sc1,s.sc2,pc);sprite(imgF,SPR_W,scg,lerp(s.X1,s.X2,pc)+scg*fz.x*RW*fx,lerp(s.Y1,s.Y2,pc),-.5,s.clip,.45);}
      for(j=0;j<s.cars.length;j++){var c2=s.cars[j],pc2=mod(c2.z,SEG)/SEG,scc=lerp(s.sc1,s.sc2,pc2),Xc=lerp(s.X1,s.X2,pc2)+scc*c2.x*RW*fx,Yc=lerp(s.Y1,s.Y2,pc2);
        var imR=imgRival(c2,(W/2-Xc)/(W*.42));sprite(imR,SPR_W,scc,Xc,Yc,-.5,s.clip);
        luzRival(imR,Xc,Yc,SPR_W*scc*fx,s.clip);}
      if(s===ps)dibujaJugador();
    }
    dibujaJugador();
    /* clima */
    clima();
    /* líneas de velocidad */
    var sp=S.v/vmax;if((sp>.92||S.boost>.2)&&!op.calma){g.save();g.strokeStyle="rgba(255,255,255,"+(.12+S.boost*.25)+")";g.lineWidth=1.5;var R=rng((S.frame/2|0)+1);
      for(var l=0;l<16+S.boost*20;l++){var a=R()*Math.PI*2,r0=Math.max(W,H)*(.35+R()*.25),r1=r0+40+R()*90*(1+S.boost);g.beginPath();g.moveTo(W/2+Math.cos(a)*r0,Hz+Math.sin(a)*r0*.6);g.lineTo(W/2+Math.cos(a)*r1,Hz+Math.sin(a)*r1*.6);g.stroke();}g.restore();}
    /* partículas */
    for(j=0;j<PART.length;j++){var p=PART[j],al=Math.min(1,p.v/p.v0*1.5);g.globalAlpha=al;g.fillStyle=p.c;
      if(p.conf){g.fillRect(p.x,p.y,p.t,p.t*.5);}else{g.beginPath();g.arc(p.x,p.y,p.t*(p.g<0?(1.6-al):1),0,7);g.fill();}}
    g.globalAlpha=1;
    if(tb)g.setTransform(D,0,0,D,0,0);
    if(op.crt!==false)retro();
    if(!demo)hud();
  }
  function luzRival(img,X,Y,dw,clip){
    var mt=img.meta;if(!mt||!(def.noche||def.mojado)||dw<12)return;var dh=dw*img.height/img.width;
    g.save();g.globalCompositeOperation="lighter";
    for(var i=0;i<mt.luces.length;i++){var lx=X-dw/2+mt.luces[i][0]*dw,ly=Y-dh+mt.luces[i][1]*dh;if(ly>clip)continue;var r=dw*.1;
      var gr=g.createRadialGradient(lx,ly,0,lx,ly,r);gr.addColorStop(0,"rgba(255,70,90,.6)");gr.addColorStop(1,"rgba(255,30,60,0)");g.fillStyle=gr;g.fillRect(lx-r,ly-r,r*2,r*2);
      if(def.mojado){var rl=Math.min(clip,Y+dh*.8)-Y;if(rl>1){var gs=g.createLinearGradient(0,Y,0,Y+rl);gs.addColorStop(0,"rgba(255,50,70,.4)");gs.addColorStop(1,"rgba(255,50,70,0)");g.fillStyle=gs;g.fillRect(lx-dw*.035,Y,dw*.07,rl);}}}
    g.restore();
  }
  function dibujaJugador(){
    if(S.pintado===S.frame)return;S.pintado=S.frame;
    var sc=CAMD/PZ,dw=SPR_W*sc*fx*1.05,img=imgJug(-S.giro*(S.derrapa?1.1:.8)),dh=dw*img.height/img.width,mt=img.meta||{luces:[],escapes:[],ruedas:[]};
    var X=W/2,Y=Hz+fy+(S.v>0&&!op.calma?Math.abs(Math.sin(S.t*24))*S.v/vmax*1.5:0);
    function pt(p){return [-dw/2+p[0]*dw,-dh+p[1]*dh];}
    g.save();g.translate(X,Y);g.rotate(-S.giro*(S.derrapa?.05:.02));
    g.drawImage(img,-dw/2,-dh,dw,dh);
    g.globalCompositeOperation="lighter";
    var frena=IN.freno&&S.fase!=="fin";
    if(frena||def.noche||def.mojado)mt.luces.forEach(function(p){var q=pt(p),r=dw*(frena?.16:.09);var gr=g.createRadialGradient(q[0],q[1],0,q[0],q[1],r);gr.addColorStop(0,frena?"rgba(255,90,100,.9)":"rgba(255,60,80,.45)");gr.addColorStop(1,"rgba(255,20,50,0)");g.fillStyle=gr;g.fillRect(q[0]-r,q[1]-r,r*2,r*2);
      if(def.mojado){var gs=g.createLinearGradient(0,0,0,dh*.9);gs.addColorStop(0,"rgba(255,50,70,.45)");gs.addColorStop(1,"rgba(255,50,70,0)");g.fillStyle=gs;g.fillRect(q[0]-dw*.03,0,dw*.06,dh*.9);}});
    if(S.boost>.05){var esc=mt.escapes.length?mt.escapes:mt.luces.map(function(p){return [p[0],p[1]+.12];});
      esc.forEach(function(p){var q=pt(p),fl=dh*(.1+Math.random()*.08)*S.boost;
        var gf=g.createRadialGradient(q[0],q[1],1,q[0],q[1],fl*1.6);gf.addColorStop(0,"rgba(255,255,255,.95)");gf.addColorStop(.3,"rgba(80,200,255,.9)");gf.addColorStop(.7,"rgba(120,80,255,.5)");gf.addColorStop(1,"rgba(120,80,255,0)");g.fillStyle=gf;g.beginPath();g.arc(q[0],q[1]+fl*.3,fl*1.6,0,7);g.fill();});}
    g.globalCompositeOperation="source-over";g.restore();
    if(S.derrapa&&!op.calma&&S.frame%2===0)mt.ruedas.forEach(function(p){var q=pt(p);chispa(X+q[0],Y+q[1]-2,1,"#d9dbe6",50,.8,dw*.05,-30);});
  }
  function clima(){
    if(!def.clima||op.calma)return;var sp=S.v/vmax;
    if(!CLIMA.length)for(var i=0;i<({estrellas:60,lluvia:150,hojas:36}[def.clima]||110);i++)CLIMA.push({x:Math.random()*W,y:Math.random()*H,z:.3+Math.random()*.7,a:Math.random()*6,c:def.hojas?def.hojas[i%def.hojas.length]:null});
    if(def.clima==="lluvia"){g.strokeStyle="rgba(190,215,255,.45)";g.lineWidth=1.1;g.beginPath();
      for(i=0;i<CLIMA.length;i++){var r=CLIMA[i],vy=(700+sp*500)*r.z/60,vx=(-60-S.giro*160)*r.z/60;r.y+=vy;r.x+=vx-(r.x-W/2)/W*sp*6;if(r.y>H||r.x<-10||r.x>W+10){r.y=-10-Math.random()*40;r.x=Math.random()*W*1.1;}
        var ln=(10+sp*14)*r.z;g.moveTo(r.x,r.y);g.lineTo(r.x-vx/vy*ln,r.y-ln);}g.stroke();return;}
    if(def.clima==="hojas"){for(i=0;i<CLIMA.length;i++){var hj=CLIMA[i];hj.y+=(30+sp*40)*hj.z/60;hj.x+=(Math.sin(S.t*1.5+hj.a)*.8-(hj.x-W/2)/W*sp*5)*hj.z;hj.a+=.05;
        if(hj.y>H||hj.x<-10||hj.x>W+10){hj.y=-8;hj.x=Math.random()*W;}g.fillStyle=hj.c;g.beginPath();g.ellipse(hj.x,hj.y,4.5*hj.z+1,2.2*hj.z+.6,hj.a,0,7);g.fill();}return;}
    for(i=0;i<CLIMA.length;i++){var p=CLIMA[i];
      if(def.clima==="estrellas"){var dx=p.x-W/2,dy=p.y-Hz,len=Math.sqrt(dx*dx+dy*dy)||1;var v=(20+sp*500)*p.z;p.x+=dx/len*v/60;p.y+=dy/len*v/60;
        if(p.x<0||p.x>W||p.y<0||p.y>H){p.x=W/2+(Math.random()-.5)*W*.3;p.y=Hz+(Math.random()-.5)*H*.2;}
        g.strokeStyle="rgba(200,230,255,"+(.3+p.z*.6)+")";g.lineWidth=p.z*1.6;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-dx/len*sp*14*p.z,p.y-dy/len*sp*14*p.z);g.stroke();}
      else{p.y+=(def.clima==="nieve"?40:25)*p.z/60*(1+sp);p.x+=(Math.sin(S.t+i)*.4-(p.x-W/2)/W*sp*3)*p.z;
        if(p.y>H||p.x<0||p.x>W){p.y=-5;p.x=Math.random()*W;}
        g.fillStyle=def.clima==="nieve"?"rgba(255,255,255,"+(.5+p.z*.5)+")":"rgba(255,"+(120+p.z*80|0)+",60,"+(.3+p.z*.4)+")";g.beginPath();g.arc(p.x,p.y,p.z*(def.clima==="nieve"?2.6:1.6),0,7);g.fill();}}
  }
  function panel(x,y,w,h){g.fillStyle="rgba(10,12,24,.55)";rr(g,x,y,w,h,12);g.fill();}
  function hud(){
    var m=Math.max(8,W*.02),fs=Math.max(12,Math.min(18,W*.028));
    g.textBaseline="alphabetic";g.textAlign="left";
    if(cars.length){panel(m,m,fs*5.2,fs*3.3);g.fillStyle="#fff";g.font="900 "+(fs*1.7|0)+"px system-ui,sans-serif";g.fillText(S.puesto+"º",m+fs*.6,m+fs*1.9);
      g.font="600 "+(fs*.8|0)+"px system-ui,sans-serif";g.fillStyle="rgba(255,255,255,.7)";g.fillText("de "+(cars.length+1),m+fs*2.8,m+fs*1.9);}
    var vy=cars.length?m+fs*3.3+6:m;panel(m,vy,fs*5.2,fs*2.4);g.fillStyle="#fff";g.font="700 "+(fs*.8|0)+"px system-ui,sans-serif";
    g.fillText("Vuelta "+clamp(S.vuelta+1,1,vueltas)+"/"+vueltas,m+fs*.6,vy+fs*1.05);g.font="600 "+(fs*.85|0)+"px ui-monospace,monospace";g.fillText(tiempo(S.fase==="cuenta"?0:(S.fin?S.fin.total:S.t-(S.t0||S.lapT0))*1000),m+fs*.6,vy+fs*2);
    /* minimapa */
    var mr=Math.min(W,H)*.11,mx=W-m-mr,my=m+mr;panel(mx-mr-6,my-mr-6,mr*2+12,mr*2+12);g.strokeStyle="rgba(255,255,255,.75)";g.lineWidth=3;g.beginPath();
    for(var i=0;i<N;i+=6){var p=T.mapa[i];i?g.lineTo(mx+p[0]*mr*1.8,my+p[1]*mr*1.8):g.moveTo(mx+p[0]*mr*1.8,my+p[1]*mr*1.8);}g.closePath();g.stroke();
    function punto(z,col,r){var p=T.mapa[segIdx(z)];g.fillStyle=col;g.beginPath();g.arc(mx+p[0]*mr*1.8,my+p[1]*mr*1.8,r,0,7);g.fill();}
    for(i=0;i<cars.length;i++)punto(cars[i].z,cars[i].col,3);punto(S.pos+PZ,"#fff",5);punto(S.pos+PZ,cfg.coche.col,3.4);
    /* velocímetro y nitro */
    var sr=Math.min(W,H)*(W<H?.12:.085),sx=W/2,sy=m+sr*1.05;var kmh=Math.round(S.v/VMAX*290);
    g.lineWidth=sr*.16;g.strokeStyle="rgba(10,12,24,.55)";g.beginPath();g.arc(sx,sy,sr,Math.PI,0);g.stroke();
    var gs=g.createLinearGradient(sx-sr,0,sx+sr,0);gs.addColorStop(0,"#26e0ff");gs.addColorStop(.7,"#ffd400");gs.addColorStop(1,"#ff2b4a");g.strokeStyle=gs;g.beginPath();g.arc(sx,sy,sr,Math.PI,Math.PI+Math.PI*clamp(S.v/(vmax*1.3),0,1));g.stroke();
    g.lineWidth=sr*.09;g.strokeStyle="rgba(10,12,24,.55)";g.beginPath();g.arc(sx,sy,sr*.74,Math.PI,0);g.stroke();
    g.strokeStyle=S.nitro>=.99?"#ffffff":"#7cf7ff";g.beginPath();g.arc(sx,sy,sr*.74,Math.PI,Math.PI+Math.PI*S.nitro);g.stroke();
    g.textAlign="center";g.fillStyle="#fff";g.font="900 "+(sr*.42|0)+"px system-ui,sans-serif";g.fillText(kmh,sx,sy-sr*.08);g.font="700 "+(sr*.17|0)+"px system-ui,sans-serif";g.fillStyle="rgba(255,255,255,.75)";g.fillText("km/h · NITRO",sx,sy+sr*.18);
    /* monedas */
    g.textAlign="right";g.font="800 "+(fs*.95|0)+"px system-ui,sans-serif";g.fillStyle="#ffd400";g.fillText("🪙 "+S.monedas,W-m,my+mr+fs*1.6+6);
    if(S.rebufo){g.fillStyle="#7cf7ff";g.fillText("REBUFO ⇡",W-m,my+mr+fs*2.8+6);}else if(S.derrapa){g.fillStyle="#ffb000";g.fillText("DERRAPE ✦",W-m,my+mr+fs*2.8+6);}
    /* semáforo */
    if(S.fase==="cuenta"){var n2=Math.ceil(S.cuenta),bw=fs*9,bx=W/2-bw/2,by=H*.3;panel(bx,by,bw,fs*3);
      for(i=0;i<3;i++){var on=n2<=3-i;g.fillStyle=on?(n2===0?"#21c45d":"#ff2b4a"):"#2a2d3a";if(on){g.save();g.shadowColor=g.fillStyle;g.shadowBlur=16;}g.beginPath();g.arc(bx+bw*(.2+i*.3),by+fs*1.5,fs*.95,0,7);g.fill();if(on)g.restore();}
      g.textAlign="center";g.fillStyle="#fff";g.font="900 "+(fs*2.6|0)+"px system-ui,sans-serif";g.fillText(n2>3?"":n2>0?n2:"",W/2,by+fs*6.4);}
    if(S.fase==="carrera"&&S.t-S.lapT0<.9&&S.vuelta===0){g.textAlign="center";g.fillStyle="#21c45d";g.font="900 "+(fs*3|0)+"px system-ui,sans-serif";g.fillText("¡YA!",W/2,H*.44);}
    if(S.msgT>0&&S.msg){g.textAlign="center";g.globalAlpha=Math.min(1,S.msgT*2);g.font="900 "+(fs*1.8|0)+"px system-ui,sans-serif";g.lineWidth=5;g.strokeStyle="rgba(10,12,24,.7)";g.strokeText(S.msg,W/2,H*.3);g.fillStyle="#fff";g.fillText(S.msg,W/2,H*.3);g.globalAlpha=1;}
    if(S.pausa){g.fillStyle="rgba(0,0,0,.45)";g.fillRect(0,0,W,H);}
  }

  /* ---------- bucle ---------- */
  var L={activo:true,raf:0,ult:0,acc:0};
  function paso(ts){
    if(!L.activo)return;L.raf=requestAnimationFrame(paso);
    if(!L.ult)L.ult=ts;var dt=Math.min(.1,(ts-L.ult)/1000);L.ult=ts;
    if(!S.pausa){L.acc+=dt;var n=0;while(L.acc>=1/60&&n<6){actualiza(1/60);L.acc-=1/60;n++;}if(n===6)L.acc=0;}
    else sonMotor(0,0,false);
    dibuja();
  }
  function alRedim(){mide();}
  mide();window.addEventListener("resize",alRedim);
  L.raf=requestAnimationFrame(paso);
  return {
    IN:IN,S:S,
    pausa:function(v){S.pausa=v==null?!S.pausa:!!v;L.ult=0;return S.pausa;},
    mide:mide,
    para:function(){L.activo=false;window.removeEventListener("resize",alRedim);if(L.raf)cancelAnimationFrame(L.raf);L.raf=0;sonMotor(0,0,false);},
    _paso:function(seg){for(var i=0;i<seg*60;i++)actualiza(1/60);dibuja();}
  };
}

/* ===================== PANTALLAS ===================== */
var X={car:null,demo:null,teclas:null,tilt:null,cv:null};
function panelEl(){return $("rapido-panel");}
function para(){
  if(X.car){X.car.para();X.car=null;}
  if(X.demo){X.demo.para();X.demo=null;}
  if(X.gar){cancelAnimationFrame(X.gar);X.gar=0;}
  if(X.teclas){document.removeEventListener("keydown",X.teclas);document.removeEventListener("keyup",X.teclas);X.teclas=null;}
  if(X.tilt){window.removeEventListener("deviceorientation",X.tilt);X.tilt=null;}
  if(X.vis){document.removeEventListener("visibilitychange",X.vis);X.vis=null;}
  sonMotor(0,0,false);
}
function pinta(html,oscuro){
  para();var pn=panelEl();if(!pn)return null;pn.hidden=false;
  pn.innerHTML='<div class="tn'+(oscuro===false?' claro':'')+'">'+html+'</div>';
  try{if(pn.getBoundingClientRect().top<0)pn.scrollIntoView({block:"start"});}catch(e){}
  return pn.firstChild;
}
function full(){return window.AxAprender?AxAprender.botonCompleta():'';}
function top(titulo,volver){return '<div class="tn-top">'+(volver?'<button type="button" class="tn-volver" id="tn-v" aria-label="Volver">‹</button>':'')+'<h3>'+titulo+'</h3><span class="tn-sp"></span><span class="tn-mon" title="Monedas">🪙 '+P.monedas+'</span>'+full()+'</div>';}
function cocheActual(){var m=modelo(P.coche);return {m:m,col:PINTURAS[P.pintura]||PINTURAS[0],neon:P.neon>=0?NEONES[P.neon].c:null,mej:P.mej};}
function capa(html){var c=$("tn-capa");if(!c)return null;c.innerHTML='<div class="tn-modal">'+html+'</div>';c.hidden=false;return c;}
function cierraCapa(){var c=$("tn-capa");if(c){c.hidden=true;c.innerHTML="";}}

function portada(){
  baja().then(function(c){if(c&&X.enPortada)portadaPinta();});
  portadaPinta();
}
function siguienteCircuito(){for(var i=0;i<CIRCUITOS.length;i++){var c=P.circ[CIRCUITOS[i].id];if(!c||c.puesto>3)return i;}return CIRCUITOS.length-1;}
function portadaPinta(){
  var i=siguienteCircuito(),C=CIRCUITOS[i],hoy=dia(),hechoHoy=P.dias[hoy];
  var g=pinta(top("🏁 Turbo Neón")+
    '<div class="tn-hero"><canvas id="tn-demo"></canvas><div class="tn-hero-t"><b>TURBO NEÓN</b><span>Carreras arcade en 3D</span></div></div>'+
    '<button type="button" class="tn-jugar" id="tn-jugar"><span class="tn-jugar-ico">▶</span><span><b>Correr</b><small>'+C.emoji+' '+esc(C.nombre)+' · 3 vueltas · 8 autos</small></span></button>'+
    '<div class="tn-cards">'+
      '<button type="button" class="tn-card" id="tn-circ"><span>🗺️</span><b>Circuitos</b><small>'+contarMedallas()+' de '+CIRCUITOS.length+' en el podio</small></button>'+
      '<button type="button" class="tn-card" id="tn-gar"><span>🚗</span><b>Garaje</b><small>'+esc(modelo(P.coche).nombre)+' · mejoras</small></button>'+
      '<button type="button" class="tn-card" id="tn-dia"><span>📅</span><b>Circuito del día</b><small>'+(hechoHoy?'Tu mejor: '+tiempo(hechoHoy):'Nuevo cada día')+'</small></button>'+
      '<button type="button" class="tn-card" id="tn-crono"><span>⏱️</span><b>Contrarreloj</b><small>Contra tu fantasma</small></button>'+
      '<button type="button" class="tn-card" id="tn-aj"><span>⚙️</span><b>Ajustes</b><small>'+({paseo:"Paseo",normal:"Normal",pro:"Pro"}[P.op.dif])+(P.op.auto?' · acelera solo':'')+(P.op.asist?' · asistencia':'')+'</small></button>'+
    '</div>'+
    '<ul class="tn-pros"><li>🚫 Sin vidas ni anuncios</li><li>💥 Chocar solo frena</li><li>🎮 Táctil, teclado o inclinando</li><li>🧒 Modo Paseo y asistencia</li><li>👻 Fantasma de tu mejor vuelta</li></ul>'+
    '<p class="fine tn-nube">'+(usuario()?'Tu garaje y tus marcas se guardan en tu cuenta.':'Tu garaje se guarda en este teléfono. Entra con Google para guardarlo en tu cuenta.')+' <a href="#" class="guia-link" data-guia="autos">¿Cómo se juega?</a></p>');
  if(!g)return;X.enPortada=true;
  $("tn-jugar").onclick=function(){carrera(C);};
  $("tn-circ").onclick=circuitos;$("tn-gar").onclick=garaje;$("tn-aj").onclick=ajustes;
  $("tn-dia").onclick=function(){carrera(circuitoDelDia(hoy),{dia:hoy});};
  $("tn-crono").onclick=function(){circuitos(true);};
  var cv=$("tn-demo");
  X.demo=crearCarrera(cv,{def:CIRCUITOS[1],demo:true,alto:Math.round(Math.min(260,Math.max(180,cv.parentNode.getBoundingClientRect().width*.5))),coche:cocheActual(),rivales:5,op:{dif:"normal",calma:false,sonido:false}});
}
function contarMedallas(){var n=0;CIRCUITOS.forEach(function(c){var r=P.circ[c.id];if(r&&r.puesto<=3)n++;});return n;}

function circuitos(crono){
  X.enPortada=false;
  var h=top(crono===true?"⏱️ Contrarreloj":"🗺️ Circuitos",true)+'<p class="tn-sub">'+(crono===true?'Corre solo y bate a tu fantasma: el auto azul transparente repite tu mejor vuelta.':'Termina en el podio para abrir el siguiente circuito.')+'</p><div class="tn-circs">';
  CIRCUITOS.forEach(function(c,i){var r=P.circ[c.id]||{},ok=desbloqueado(i)||crono===true&&r.mejor;
    h+='<button type="button" class="tn-circ'+(ok?'':' bloq')+'" data-i="'+i+'" style="--a:'+c.cielo[1]+';--b:'+c.cielo[c.cielo.length-1]+'"'+(ok?'':' disabled')+'>'+
      '<canvas class="tn-mini" data-i="'+i+'" width="120" height="120"></canvas><span class="tn-circ-t"><b>'+c.emoji+' '+esc(c.nombre)+'</b><small>'+esc(c.d)+'</small>'+
      '<small class="tn-marca">'+(ok?(r.puesto?medalla(r.puesto)+' '+r.puesto+'º · ':'')+(r.mejor?'⏱ '+tiempo(r.mejor)+(r.vuelta?' · vuelta '+tiempo(r.vuelta):''):'Sin correr'):'🔒 Termina en el podio de '+esc(CIRCUITOS[i-1].nombre))+'</small></span></button>';});
  var g=pinta(h+'</div>');if(!g)return;
  $("tn-v").onclick=portadaPinta;
  Array.prototype.forEach.call(g.querySelectorAll(".tn-mini"),function(cv){var c=CIRCUITOS[+cv.getAttribute("data-i")],t=pistaDe(c),q=cv.getContext("2d");
    q.strokeStyle="rgba(255,255,255,.95)";q.lineWidth=5;q.lineJoin="round";q.beginPath();for(var i=0;i<t.N;i+=5){var p=t.mapa[i];i?q.lineTo(60+p[0]*100,60+p[1]*100):q.moveTo(60+p[0]*100,60+p[1]*100);}q.closePath();q.stroke();
    q.strokeStyle=c.arcen[0];q.lineWidth=2;q.stroke();});
  Array.prototype.forEach.call(g.querySelectorAll(".tn-circ"),function(b){b.onclick=function(){var c=CIRCUITOS[+b.getAttribute("data-i")];carrera(c,crono===true?{crono:true}:null);};});
}

function garaje(){
  X.enPortada=false;var sel=P.coche;
  function dibuja(){
    var m=modelo(sel),tiene=!!P.coches[sel],cc=cocheActual();
    var h=top("🚗 Garaje",true)+'<div class="tn-gar"><div class="tn-escaparate"><canvas id="tn-auto" aria-label="El auto en 3D: arrástralo para girarlo"></canvas><small class="tn-gira">↔ Arrastra para girarlo</small></div>'+
      '<div class="tn-ficha"><h4>'+esc(m.nombre)+' <small>'+esc(m.tipo)+'</small></h4>'+
      barra("Velocidad",m.vel,.95,1.1)+barra("Aceleración",m.acel,.9,1.12)+barra("Manejo",m.manejo,.9,1.14)+
      (tiene?(sel===P.coche?'<p class="tn-ok">✓ Lo estás usando</p>':'<button type="button" class="tn-btn" id="tn-usar">Usar este auto</button>'):
        '<button type="button" class="tn-btn tn-compra" id="tn-comprar"'+(P.monedas<m.precio?' disabled':'')+'>Comprar por 🪙 '+m.precio+'</button>'+(P.monedas<m.precio?'<p class="fine">Te faltan '+(m.precio-P.monedas)+' monedas: gánalas corriendo.</p>':''))+
      '</div></div>'+
      '<div class="tn-modelos">'+MODELOS.map(function(x){return '<button type="button" class="tn-mod'+(x.id===sel?' on':'')+'" data-m="'+x.id+'"><canvas width="96" height="60" data-m="'+x.id+'"></canvas><b>'+esc(x.nombre)+'</b><small>'+(P.coches[x.id]?(x.id===P.coche?'✓ en uso':'tuyo'):'🪙 '+x.precio)+'</small></button>';}).join("")+'</div>'+
      '<h4 class="tn-h">Pintura</h4><div class="tn-pinturas">'+PINTURAS.map(function(c,i){return '<button type="button" class="tn-pin'+(i===P.pintura?' on':'')+'" data-p="'+i+'" style="background:'+c+'" aria-label="Pintura '+(i+1)+'"></button>';}).join("")+'</div>'+
      '<h4 class="tn-h">Neón de los bajos</h4><div class="tn-pinturas"><button type="button" class="tn-pin tn-sin'+(P.neon<0?' on':'')+'" data-n="-1">Sin</button>'+NEONES.map(function(n,i){var t=P.neones[i];return '<button type="button" class="tn-pin tn-neon'+(i===P.neon?' on':'')+(t?'':' caro')+'" data-n="'+i+'" style="--n:'+n.c+'" title="'+n.n+'">'+(t?'':'🪙'+n.precio)+'</button>';}).join("")+'</div>'+
      '<h4 class="tn-h">Mejoras <small>(sirven para todos tus autos)</small></h4><div class="tn-mejoras">'+MEJORAS.map(function(x){var nv=P.mej[x.id]||0,c=COSTE_MEJORA[nv];
        return '<div class="tn-mej"><span>'+x.ico+'</span><b>'+x.n+'</b><small>'+x.d+'</small><i>'+'●●●'.slice(0,nv)+'<em>'+'●●●'.slice(nv)+'</em></i>'+(c?'<button type="button" class="tn-btn sm" data-mej="'+x.id+'"'+(P.monedas<c?' disabled':'')+'>🪙 '+c+'</button>':'<small class="tn-ok">Al máximo</small>')+'</div>';}).join("")+'</div>';
    var g=pinta(h);if(!g)return;
    $("tn-v").onclick=portadaPinta;
    var cv=$("tn-auto"),q=cv.getContext("2d"),r=cv.parentNode.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);var hh=Math.round(Math.min(270,r.width*.62));cv.width=Math.round(r.width*dpr);cv.height=Math.round(hh*dpr);cv.style.height=hh+"px";
    escaparate(cv,m,cc,dpr);
    Array.prototype.forEach.call(g.querySelectorAll(".tn-mod canvas"),function(c){var mm=modelo(c.getAttribute("data-m")),x=c.getContext("2d");c.width=192;c.height=120;
      if(window.AxAuto3D)AxAuto3D.vista(x,mm.id,{col:cc.col,k:31,cx:96,cy:70,yaw:2.45,pitch:.34,D:11,ty:.5,brillo:false});else x.drawImage(spriteCoche(mm,cc.col,-1,null,180),0,0,192,120);});
    Array.prototype.forEach.call(g.querySelectorAll(".tn-mod"),function(b){b.onclick=function(){sel=b.getAttribute("data-m");dibuja();};});
    Array.prototype.forEach.call(g.querySelectorAll("[data-p]"),function(b){b.onclick=function(){P.pintura=+b.getAttribute("data-p");guarda();dibuja();};});
    Array.prototype.forEach.call(g.querySelectorAll("[data-n]"),function(b){b.onclick=function(){var i=+b.getAttribute("data-n");
      if(i>=0&&!P.neones[i]){if(P.monedas<NEONES[i].precio){alerta("Te faltan "+(NEONES[i].precio-P.monedas)+" monedas para el neón "+NEONES[i].n+".");return;}P.monedas-=NEONES[i].precio;P.neones[i]=1;}
      P.neon=i;guarda();dibuja();};});
    Array.prototype.forEach.call(g.querySelectorAll("[data-mej]"),function(b){b.onclick=function(){var id=b.getAttribute("data-mej"),nv=P.mej[id]||0,c=COSTE_MEJORA[nv];if(!c||P.monedas<c)return;P.monedas-=c;P.mej[id]=nv+1;guarda();dibuja();};});
    if($("tn-usar"))$("tn-usar").onclick=function(){P.coche=sel;guarda();dibuja();};
    if($("tn-comprar"))$("tn-comprar").onclick=function(){if(P.monedas<m.precio)return;P.monedas-=m.precio;P.coches[sel]=1;P.coche=sel;guarda();dibuja();};
  }
  function barra(n,v,a,b){var p=Math.round(clamp((v-a)/(b-a),.08,1)*100);return '<div class="tn-stat"><span>'+n+'</span><i><b style="width:'+p+'%"></b></i></div>';}
  dibuja();
}
/* escaparate del garaje: el auto gira en una plataforma y se puede girar con el dedo */
function escaparate(cv,m,cc,dpr){
  var q=cv.getContext("2d"),W=cv.width/dpr,H=cv.height/dpr,yaw=2.55,vel=P.op.calma?0:.45,arr=null,ult=0,fondo=lienzo(cv.width,cv.height),fq=fondo.getContext("2d");
  var gp=fq.createRadialGradient(cv.width/2,cv.height*.9,10,cv.width/2,cv.height*.9,cv.width*.65);gp.addColorStop(0,"#3b2a6e");gp.addColorStop(1,"#0b0b1a");fq.fillStyle=gp;fq.fillRect(0,0,cv.width,cv.height);
  fq.save();fq.scale(dpr,dpr);fq.strokeStyle="rgba(255,43,214,.25)";fq.lineWidth=1;
  for(var i=0;i<=12;i++){var x=W/2+(i-6)*W*.16;fq.beginPath();fq.moveTo(W/2+(i-6)*W*.04,H*.5);fq.lineTo(x,H);fq.stroke();}
  for(i=0;i<7;i++){var y=H*.5+H*.5*Math.pow(i/6,1.7);fq.globalAlpha=.3+i*.1;fq.beginPath();fq.moveTo(0,y);fq.lineTo(W,y);fq.stroke();}fq.globalAlpha=1;
  var cy=H*.7,rx=Math.min(W*.44,H*1.05),ry=rx*.2,pl=fq.createRadialGradient(W/2,cy,2,W/2,cy,rx);pl.addColorStop(0,"#3c4170");pl.addColorStop(1,"#1a1c36");fq.fillStyle=pl;fq.beginPath();fq.ellipse(W/2,cy,rx,ry,0,0,7);fq.fill();
  fq.shadowColor="#26e0ff";fq.shadowBlur=14;fq.strokeStyle="#26e0ff";fq.lineWidth=2.5;fq.beginPath();fq.ellipse(W/2,cy,rx,ry,0,0,7);fq.stroke();fq.restore();
  var k=Math.min(W*.2,H*.36);
  function frame(ts){
    if(!document.body.contains(cv)){X.gar=0;return;}
    X.gar=requestAnimationFrame(frame);var dt=ult?Math.min(.05,(ts-ult)/1000):0;ult=ts;if(!arr)yaw+=vel*dt;
    q.setTransform(1,0,0,1,0,0);q.drawImage(fondo,0,0);q.setTransform(dpr,0,0,dpr,0,0);
    if(window.AxAuto3D)AxAuto3D.vista(q,m.id,{col:cc.col,neon:cc.neon,k:k,cx:W/2,cy:cy-k*.25,yaw:yaw,pitch:.3,D:11,ty:.5,texto:"AX·"+m.nombre.slice(0,3).toUpperCase()});
    else{var img=spriteCoche(m,cc.col,0,cc.neon,360),dw=Math.min(W*.7,H*1.4),dh=dw*img.height/img.width;q.drawImage(img,W/2-dw/2,H*.96-dh,dw,dh);}
  }
  cv.style.touchAction="pan-y";cv.style.cursor="grab";
  cv.onpointerdown=function(e){arr={x:e.clientX,y:yaw};try{cv.setPointerCapture(e.pointerId);}catch(x){}};
  cv.onpointermove=function(e){if(arr)yaw=arr.y+(e.clientX-arr.x)*.012;};
  cv.onpointerup=cv.onpointercancel=function(){arr=null;};
  if(X.gar)cancelAnimationFrame(X.gar);X.gar=requestAnimationFrame(frame);
}
function alerta(t){var g=$("tn-alerta");if(!g){g=document.createElement("div");g.id="tn-alerta";g.className="tn-alerta";var pn=panelEl();if(pn&&pn.firstChild)pn.firstChild.appendChild(g);}g.textContent=t;g.classList.add("on");clearTimeout(X.alT);X.alT=setTimeout(function(){g.classList.remove("on");},2600);}

function ajustes(){
  X.enPortada=false;
  function sw(id,t,d,on){return '<label class="tn-sw"><span><b>'+t+'</b><small>'+d+'</small></span><input type="checkbox" id="'+id+'"'+(on?' checked':'')+'><i></i></label>';}
  function seg(id,ops,v){return '<div class="tn-seg" id="'+id+'">'+ops.map(function(o){return '<button type="button" data-v="'+o[0]+'" aria-pressed="'+(o[0]===v)+'">'+o[1]+'</button>';}).join("")+'</div>';}
  var g=pinta(top("⚙️ Ajustes",true)+'<div class="tn-ajustes">'+
    '<h4 class="tn-h">Dificultad</h4>'+seg("tn-dif",[["paseo","🧒 Paseo"],["normal","🚗 Normal"],["pro","🔥 Pro"]],P.op.dif)+
    '<p class="fine">Paseo: rivales tranquilos, ideal para peques. Pro: rivales rápidos que no perdonan.</p>'+
    '<h4 class="tn-h">Control en el teléfono</h4>'+seg("tn-ctrl",[["botones","👆 Botones"],["inclina","📱 Inclinar"]],P.op.ctrl)+
    sw("tn-auto","Acelera solo","Solo hay que girar (y frenar si quieres).",P.op.auto)+
    sw("tn-asist","Asistencia de dirección","Ayuda a no salirse en las curvas.",P.op.asist)+
    sw("tn-son","Sonido","Motor, nitro y monedas.",P.op.sonido)+
    sw("tn-vib","Vibración","Al chocar.",P.op.vibra)+
    sw("tn-crt","Filtro retro","Líneas de pantalla antigua y bordes oscuros, como en los arcades.",P.op.crt!==false)+
    sw("tn-calma","Menos movimiento","Sin sacudidas, líneas de velocidad ni clima.",P.op.calma)+
    '<p class="fine">Teclado: ← → girar · ↑ acelerar · ↓ frenar · Espacio nitro · P pausa.</p>'+
    '<button type="button" class="tn-btn tn-peligro" id="tn-borra">Borrar mi progreso</button></div>');
  if(!g)return;
  $("tn-v").onclick=portadaPinta;
  [["tn-dif","dif"],["tn-ctrl","ctrl"]].forEach(function(p){Array.prototype.forEach.call($(p[0]).querySelectorAll("button"),function(b){b.onclick=function(){P.op[p[1]]=b.getAttribute("data-v");guarda();ajustes();
    if(p[1]==="ctrl"&&P.op.ctrl==="inclina"&&window.DeviceOrientationEvent&&DeviceOrientationEvent.requestPermission)DeviceOrientationEvent.requestPermission().catch(function(){});};});});
  [["tn-auto","auto"],["tn-asist","asist"],["tn-son","sonido"],["tn-vib","vibra"],["tn-calma","calma"],["tn-crt","crt"]].forEach(function(p){$(p[0]).onchange=function(){P.op[p[1]]=this.checked;guarda();};});
  $("tn-borra").onclick=function(){if(!confirm("¿Borrar tus autos, monedas y marcas de Turbo Neón?"))return;var op=P.op;P=base();P.op=op;FANT={};try{localStorage.removeItem(CLAVE_F);}catch(e){}guarda();ajustes();};
}

/* ---------- la carrera en pantalla ---------- */
function carrera(def,modo){
  modo=modo||{};X.enPortada=false;
  if(P.op.sonido)audio();if(AU&&AU.ctx.state==="suspended")AU.ctx.resume();
  var crono=!!modo.crono, cc=cocheActual();
  var g=pinta('<div class="tn-top tn-top-c"><button type="button" class="tn-volver" id="tn-v" aria-label="Salir">‹</button><h3>'+def.emoji+' '+esc(def.nombre)+(crono?' · contrarreloj':'')+'</h3><span class="tn-sp"></span>'+full()+'</div>'+
    '<div class="tn-pista" id="tn-pista"><canvas id="tn-cv"></canvas>'+
      '<button type="button" class="tn-pausa" id="tn-pausa" aria-label="Pausa">❚❚</button>'+
      '<div class="tn-ctl" aria-hidden="true"><div class="tn-ctl-i"><button type="button" data-k="izq">◀</button><button type="button" data-k="der">▶</button></div>'+
      '<div class="tn-ctl-d">'+(P.op.auto?'':'<button type="button" data-k="acel" class="tn-gas">▲</button>')+'<button type="button" data-k="freno" class="tn-fre">▼</button><button type="button" data-k="nitro" class="tn-nit">🔥</button></div></div>'+
    '</div><p class="fine tn-teclas">← → girar · '+(P.op.auto?'':'↑ acelerar · ')+'↓ frenar · Espacio nitro · P pausa</p><div class="tn-capa" id="tn-capa" hidden></div>');
  if(!g)return;
  if(P.op.ctrl==="inclina"&&window.DeviceOrientationEvent)g.querySelector(".tn-ctl-i").classList.add("tn-off");
  var fant=crono?FANT[def.id]||null:null;
  var car=X.car=crearCarrera($("tn-cv"),{def:def,coche:cc,op:P.op,rivales:crono?0:7,salida:crono?0:(P.op.dif==="paseo"?3:5),fantasma:fant,reserva:52,
    alTerminar:function(r){resultado(def,modo,r);}});
  var IN=car.IN;
  Array.prototype.forEach.call(g.querySelectorAll("[data-k]"),function(b){var k=b.getAttribute("data-k");
    function on(e){e.preventDefault();IN[k]=1;b.classList.add("on");try{b.setPointerCapture(e.pointerId);}catch(x){}}
    function off(){IN[k]=0;b.classList.remove("on");}
    b.addEventListener("pointerdown",on);b.addEventListener("pointerup",off);b.addEventListener("pointercancel",off);b.addEventListener("lostpointercapture",off);b.addEventListener("contextmenu",function(e){e.preventDefault();});});
  var MAPA={ArrowLeft:"izq",a:"izq",A:"izq",ArrowRight:"der",d:"der",D:"der",ArrowUp:"acel",w:"acel",W:"acel",ArrowDown:"freno",s:"freno",S:"freno"," ":"nitro",Shift:"nitro"};
  X.teclas=function(e){if(e.target&&/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;var k=MAPA[e.key];
    if(e.type==="keydown"&&(e.key==="p"||e.key==="P"||e.key==="Escape")){if(e.key!=="Escape"||!document.body.classList.contains("ap-full"))pausa();return;}
    if(!k)return;e.preventDefault();IN[k]=e.type==="keydown"?1:0;};
  document.addEventListener("keydown",X.teclas);document.addEventListener("keyup",X.teclas);
  if(P.op.ctrl==="inclina"){X.tilt=function(e){var a=(screen.orientation&&screen.orientation.angle)||window.orientation||0,v=a===90?e.beta:(a===-90||a===270)?-e.beta:e.gamma;if(v==null)return;
    v=Math.abs(v)<3?0:v;IN.tilt=clamp(v/22,-1,1);};window.addEventListener("deviceorientation",X.tilt);}
  X.vis=function(){if(document.hidden&&X.car&&!X.car.S.fin)pausa(true);};document.addEventListener("visibilitychange",X.vis);
  $("tn-v").onclick=function(){para();portadaPinta();};
  $("tn-pausa").onclick=function(){pausa();};
  function pausa(forzar){if(!X.car||X.car.S.fin)return;var p=X.car.pausa(forzar===true?true:undefined);
    if(p){capa('<h3>Pausa</h3><div class="tn-btns"><button type="button" class="tn-btn" id="tn-seguir">▶ Seguir</button><button type="button" class="tn-btn sec" id="tn-rei">↻ Empezar de nuevo</button><button type="button" class="tn-btn sec" id="tn-sal">Salir</button></div>');
      $("tn-seguir").onclick=function(){cierraCapa();X.car.pausa(false);};$("tn-rei").onclick=function(){carrera(def,modo);};$("tn-sal").onclick=function(){para();portadaPinta();};}
    else cierraCapa();}
  if(!crono&&!modo.dia&&!P.vistoIntro){P.vistoIntro=1;guarda();car.pausa(true);
    capa('<h3>¡A correr! 🏁</h3><ul class="tn-intro"><li><b>'+(P.op.ctrl==="inclina"?'Inclina el teléfono':'◀ ▶')+'</b> para girar'+(P.op.auto?'; el auto acelera solo.':'; ▲ acelera.')+'</li><li><b>🔥 Nitro</b>: se carga derrapando en curvas, yendo detrás de otro auto (rebufo) y con las esferas azules.</li><li><b>🪙 Monedas</b> en la pista: sirven para el garaje.</li><li>Chocar no te elimina: solo frena.</li></ul><button type="button" class="tn-btn" id="tn-ok">¡Vamos!</button>');
    $("tn-ok").onclick=function(){cierraCapa();car.pausa(false);};}
}
function resultado(def,modo,r){
  var crono=!!modo.crono,id=def.id,ganadas=0,mejora=false,rec=P.circ[id]||{};
  var premio=crono?10:[0,60,40,30,20,15,12,10,10][r.puesto]||10;
  ganadas=premio+r.monedas;P.monedas+=ganadas;P.carreras=(P.carreras||0)+1;
  var tot=Math.round(r.total*1000),mv=r.mejorV?Math.round(r.mejorV*1000):null;
  if(modo.dia){var hoy=modo.dia;if(!P.dias[hoy]||tot<P.dias[hoy]){P.dias[hoy]=tot;mejora=true;}}
  else{if(!rec.mejor||tot<rec.mejor){rec.mejor=tot;mejora=true;}if(mv&&(!rec.vuelta||mv<rec.vuelta))rec.vuelta=mv;if(!crono&&(!rec.puesto||r.puesto<rec.puesto))rec.puesto=r.puesto;P.circ[id]=rec;}
  var nuevoF=false;if(r.nueva&&!modo.dia&&(!FANT[id]||r.nueva.t<FANT[id].t)){FANT[id]=r.nueva;nuevoF=true;try{localStorage.setItem(CLAVE_F,JSON.stringify(FANT));}catch(e){}}
  var abre=null;if(!crono&&!modo.dia&&r.puesto<=3){var i=CIRCUITOS.indexOf(def);if(i>=0&&i<CIRCUITOS.length-1&&!P["ab"+(i+1)]){P["ab"+(i+1)]=1;abre=CIRCUITOS[i+1];}}
  guarda();
  var podio=crono?'<div class="tn-res-big">⏱️ '+tiempo(tot)+'</div>':'<div class="tn-res-big">'+(medalla(r.puesto)||'🏁')+' '+r.puesto+'º puesto</div>';
  var msg=crono?(nuevoF?'¡Nuevo récord de vuelta! Tu fantasma ahora es más rápido.':'Tu fantasma te espera para la revancha.'):r.puesto===1?'¡Primer puesto! Eres imparable.':r.puesto<=3?'¡Al podio!':'¡Buena carrera! Usa el nitro en las rectas y prueba de nuevo.';
  var share=modo.dia?'🏁 Turbo Neón · circuito del día '+modo.dia+'\n'+(medalla(r.puesto)||'')+' '+r.puesto+'º · ⏱ '+tiempo(tot):'';
  capa('<h3>'+(crono?'Contrarreloj':'¡Meta!')+'</h3>'+podio+'<p>'+msg+'</p>'+
    '<div class="tn-res"><span><small>Tiempo</small><b>'+tiempo(tot)+'</b></span><span><small>Mejor vuelta</small><b>'+tiempo(mv)+'</b></span><span><small>Monedas</small><b>+'+ganadas+'</b></span>'+(crono?'':'<span><small>Adelantos</small><b>'+r.adelantos+'</b></span>')+'</div>'+
    (mejora?'<p class="tn-ok">★ Nueva mejor marca en este circuito</p>':'')+(abre?'<p class="tn-ok">🔓 Abriste '+abre.emoji+' '+esc(abre.nombre)+'</p>':'')+
    '<div class="tn-btns">'+(abre?'<button type="button" class="tn-btn" id="tn-sig">Ir a '+esc(abre.nombre)+' ▶</button>':'')+'<button type="button" class="tn-btn'+(abre?' sec':'')+'" id="tn-otra">↻ Otra vez</button>'+
    (share?'<button type="button" class="tn-btn sec" id="tn-comp">Compartir</button>':'')+'<button type="button" class="tn-btn sec" id="tn-gar2">🚗 Garaje</button><button type="button" class="tn-btn sec" id="tn-ini">Menú</button></div>');
  if($("tn-sig"))$("tn-sig").onclick=function(){carrera(abre);};
  $("tn-otra").onclick=function(){carrera(def,modo);};$("tn-gar2").onclick=garaje;$("tn-ini").onclick=portadaPinta;
  if($("tn-comp"))$("tn-comp").onclick=function(){if(navigator.share)navigator.share({text:share}).catch(function(){});else if(navigator.clipboard)navigator.clipboard.writeText(share).then(function(){alerta("Copiado: pégalo donde quieras.");});};
}

window.AxAutosUI={portada:portada,para:para,_P:function(){return P;},_X:X,_crearCarrera:crearCarrera,_pista:pistaDe,_sprite:spriteCoche,CIRCUITOS:CIRCUITOS,MODELOS:MODELOS};
})();
