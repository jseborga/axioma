/* ===========================================================
   THE FINAL TEST · Rescate Peludo · el motor
   -----------------------------------------------------------
   Laberintos generados con semilla (cada nivel es siempre el mismo),
   con bucles para poder escapar, arbustos para esconderse, mascotas
   en los rincones (algunas en jaulas con candado), llaves, golosinas,
   silbatos y atrapabots que patrullan. Sin dependencias: se puede
   probar en Node.
     AxRescate.nivel(n) → { W, H, t[], zona, ini, salida, mascotas, llaves, golosinas, silbatos, bots, … }
     AxRescate.camino(nv, a, b) → [[x,y]…]   ruta más corta (BFS)
     AxRescate.ve(nv, bot, x, y, rango) → ¿el bot ve esa casilla?
     AxRescate.ESPECIES · COMIDAS · ZONAS · mascotaNueva(semilla)
   Casillas: 0 suelo, 1 muro, 2 arbusto (suelo donde esconderse).
   =========================================================== */
(function(G){
"use strict";
function hashStr(s){var h=2166136261>>>0;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function rng(s){var a=typeof s==="number"?s>>>0:hashStr(String(s));return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function entre(R,a,b){return a+Math.floor(R()*(b-a+1));}
function baraja(R,a){for(var i=a.length-1;i>0;i--){var j=Math.floor(R()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}

var COMIDAS=[
  {id:"carne",n:"Croquetas",e:"🥩",precio:2},{id:"pescado",n:"Pescado",e:"🐟",precio:3},{id:"zanahoria",n:"Zanahoria",e:"🥕",precio:2},
  {id:"semillas",n:"Semillas",e:"🌻",precio:2},{id:"fruta",n:"Fruta",e:"🍎",precio:3},{id:"lechuga",n:"Lechuga",e:"🥬",precio:2}
];
/* colores: [pelaje, panza/claro, detalle] */
var ESPECIES=[
  {id:"perro",n:"Perrito",rara:1,comida:"carne",cols:[["#c98a4b","#f6dfbf","#6b3f1c"],["#efe2c8","#fffaf0","#b08b5a"],["#3a3a40","#f4f4f4","#1c1c20"],["#e0a84a","#ffeebd","#9a6620"]],son:"¡Guau!"},
  {id:"gato",n:"Gatito",rara:1,comida:"pescado",cols:[["#f0a04b","#fff0dc","#c06a1c"],["#8d939e","#eef0f3","#5a5f69"],["#2d2d33","#f1f1f1","#111114"],["#f6f0e6","#ffffff","#d9a066"]],son:"¡Miau!"},
  {id:"conejo",n:"Conejito",rara:1,comida:"zanahoria",cols:[["#f4f1ec","#ffffff","#e8b7c8"],["#b98d6a","#f3e2d0","#7d5a3e"],["#9aa0a8","#eef0f2","#6c727b"]],son:"¡Hop!"},
  {id:"hamster",n:"Hámster",rara:1,comida:"semillas",cols:[["#e9a75c","#fff3e0","#b9763a"],["#f2e6d6","#ffffff","#c9b08e"],["#c7c1b8","#f7f5f2","#8e877d"]],son:"¡Ñam!"},
  {id:"pato",n:"Patito",rara:2,comida:"lechuga",cols:[["#ffd84a","#fff4b8","#ff9a1f"],["#f6f6f2","#ffffff","#ff9a1f"]],son:"¡Cuac!"},
  {id:"cerdito",n:"Cerdito",rara:2,comida:"fruta",cols:[["#ffb3c4","#ffd6df","#e57a96"],["#f2c9a8","#fbe3cf","#c98c64"]],son:"¡Oink!"},
  {id:"tortuga",n:"Tortuguita",rara:2,comida:"lechuga",cols:[["#7cc46a","#c9ec9a","#3f7d3a"],["#9bc95a","#e2f2b0","#5c8a2e"]],son:"…¡Hola!"},
  {id:"zorro",n:"Zorrito",rara:3,comida:"fruta",cols:[["#f08a3c","#fff4e8","#3a2618"],["#e9e2d8","#ffffff","#7a6a5a"]],son:"¡Yip!"},
  {id:"loro",n:"Lorito",rara:3,comida:"semillas",cols:[["#3cc46a","#ffe066","#e8343e"],["#3a8dff","#ffe066","#ff7a2a"]],son:"¡Hola, hola!"},
  {id:"erizo",n:"Erizo",rara:3,comida:"fruta",cols:[["#9a7558","#f6e6d2","#5e4330"],["#c9b6a0","#fff5e8","#7d6a55"]],son:"¡Snif!"}
];
var NOMBRES=["Luna","Toby","Coco","Nala","Max","Kiwi","Pelusa","Rocky","Mía","Simba","Canela","Bruno","Lola","Chispa","Oreo","Manchas","Bigotes","Tofu","Pipo","Nube",
  "Pancho","Frida","Lucas","Mango","Galleta","Copito","Trufa","Bombón","Cacao","Pimienta","Olivia","Rufo","Maní","Bolita","Zuri","Tango","Fresa","Lupe","Gaspar","Mora",
  "Churro","Pecas","Duna","Milo","Perla","Anís","Bimba","Tito","Sol","Rayo"];
var ZONAS=[
  {id:"parque",n:"Parque Soleado",e:"🌳"},{id:"bosque",n:"Bosque Encantado",e:"🍄"},{id:"barrio",n:"Barrio de Ladrillo",e:"🏘️"},
  {id:"nieve",n:"Valle Nevado",e:"❄️"},{id:"noche",n:"Jardín de Noche",e:"🌙",noche:true},{id:"playa",n:"Playa Dorada",e:"🏖️"}
];
var POR_ZONA=5;
function zonaDe(n){return ZONAS[Math.floor((n-1)/POR_ZONA)%ZONAS.length];}

function mascotaNueva(semilla){
  var R=rng("m:"+semilla),x=R(),rara=x<.62?1:x<.9?2:3,lista=ESPECIES.filter(function(e){return e.rara===rara;}),e=lista[Math.floor(R()*lista.length)];
  return {esp:e.id,col:Math.floor(R()*e.cols.length),nombre:NOMBRES[Math.floor(R()*NOMBRES.length)],brillo:R()<.06?1:0,manchas:R()<.35?1:0,tam:.9+R()*.2,id:"p"+hashStr(String(semilla)).toString(36)};
}
function especie(id){for(var i=0;i<ESPECIES.length;i++)if(ESPECIES[i].id===id)return ESPECIES[i];return ESPECIES[0];}
function comida(id){for(var i=0;i<COMIDAS.length;i++)if(COMIDAS[i].id===id)return COMIDAS[i];return COMIDAS[0];}

/* ---------- el laberinto ---------- */
var DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
function parametros(n){
  var cw=Math.min(15,5+Math.floor(n*.55)),ch=Math.min(17,6+Math.floor(n*.6));
  return {cw:cw,ch:ch,mascotas:Math.min(5,1+Math.floor(n/3)),bots:n<2?0:Math.min(6,1+Math.floor((n-2)/3)),
    candados:n<4?0:Math.min(3,Math.floor((1+Math.floor(n/3))/2)),bucles:.3+Math.min(.35,n*.012),
    vBot:2.2+Math.min(1.3,n*.045),rango:n<8?4:5,noche:zonaDe(n).noche||(n>30&&n%4===0),silbatos:n<3?0:1+(n>12?1:0)};
}
function nivel(n,semillaExtra){
  var cfg=parametros(n),R=rng("rescate:"+n+(semillaExtra||"")),cw=cfg.cw,ch=cfg.ch,W=cw*2+1,H=ch*2+1,t=[],i,x,y;
  for(i=0;i<W*H;i++)t.push(1);
  function T(x,y){return x<0||y<0||x>=W||y>=H?1:t[y*W+x];}
  /* recorrido en profundidad */
  var vis=[],pila=[[0,0]];for(i=0;i<cw*ch;i++)vis.push(0);vis[0]=1;t[1*W+1]=0;
  while(pila.length){var c=pila[pila.length-1],op=[];
    for(i=0;i<4;i++){var nx=c[0]+DIRS[i][0],ny=c[1]+DIRS[i][1];if(nx>=0&&ny>=0&&nx<cw&&ny<ch&&!vis[ny*cw+nx])op.push([nx,ny,i]);}
    if(!op.length){pila.pop();continue;}
    var o=op[Math.floor(R()*op.length)];vis[o[1]*cw+o[0]]=1;
    t[(c[1]*2+1+DIRS[o[2]][1])*W+(c[0]*2+1+DIRS[o[2]][0])]=0;t[(o[1]*2+1)*W+(o[0]*2+1)]=0;pila.push([o[0],o[1]]);}
  /* bucles: abrir callejones sin salida para que se pueda escapar */
  function salidas(x,y){var k=0;for(var d=0;d<4;d++)if(!T(x+DIRS[d][0],y+DIRS[d][1]))k++;return k;}
  var celdas=[];for(y=0;y<ch;y++)for(x=0;x<cw;x++)celdas.push([x*2+1,y*2+1]);baraja(R,celdas);
  celdas.forEach(function(c){if(salidas(c[0],c[1])===1&&R()<cfg.bucles){var ds=baraja(R,DIRS.slice());
    for(var d=0;d<4;d++){var mx=c[0]+ds[d][0],my=c[1]+ds[d][1];if(mx>0&&my>0&&mx<W-1&&my<H-1&&T(mx,my)===1){t[my*W+mx]=0;break;}}}});
  /* plazas: algunos claros de 3×3 */
  var plazas=Math.floor(cw*ch/40);
  for(i=0;i<plazas;i++){var px=entre(R,1,cw-2)*2+1,py=entre(R,1,ch-2)*2+1;for(y=py-1;y<=py+1;y++)for(x=px-1;x<=px+1;x++)t[y*W+x]=0;}
  var ini=[1,1];
  var dist=bfs(W,H,t,ini);
  /* callejones y casillas lejanas */
  var suelo=[],sinSalida=[];
  for(y=1;y<H-1;y++)for(x=1;x<W-1;x++)if(!t[y*W+x]){suelo.push([x,y]);if(salidas(x,y)===1)sinSalida.push([x,y]);}
  var lejos=suelo.slice().sort(function(a,b){return dist[b[1]*W+b[0]]-dist[a[1]*W+a[0]];});
  var salida=lejos[0];
  var usado={};function marca(p){usado[p[0]+","+p[1]]=1;}function libre(p){return !usado[p[0]+","+p[1]]&&!(p[0]===ini[0]&&p[1]===ini[1]);}
  marca(salida);
  for(y=ini[1]-1;y<=ini[1]+2;y++)for(x=ini[0]-1;x<=ini[0]+2;x++)usado[x+","+y]=1;
  /* mascotas: en rincones repartidos y lejos del inicio */
  var cand=sinSalida.filter(function(p){return dist[p[1]*W+p[0]]>6&&libre(p);});baraja(R,cand);
  if(cand.length<cfg.mascotas)cand=cand.concat(baraja(R,suelo.filter(function(p){return dist[p[1]*W+p[0]]>5&&libre(p);})));
  var mascotas=[];
  for(i=0;i<cand.length&&mascotas.length<cfg.mascotas;i++){var p=cand[i];if(!libre(p))continue;
    var lejosDeOtras=mascotas.every(function(m){return Math.abs(m.x-p[0])+Math.abs(m.y-p[1])>4;});
    if(!lejosDeOtras&&i<cand.length-cfg.mascotas)continue;
    mascotas.push({x:p[0],y:p[1],jaula:false,m:mascotaNueva(n+":"+mascotas.length)});marca(p);}
  for(i=0;i<cfg.candados&&i<mascotas.length;i++)mascotas[mascotas.length-1-i].jaula=true;
  /* llaves: una por jaula, a media distancia */
  var medio=suelo.filter(function(p){var d=dist[p[1]*W+p[0]];return d>4&&libre(p);});baraja(R,medio);
  var llaves=[];for(i=0;i<cfg.candados&&medio.length;i++){var k=medio.pop();llaves.push({x:k[0],y:k[1]});marca(k);}
  var silbatos=[];for(i=0;i<cfg.silbatos&&medio.length;i++){var s=medio.pop();silbatos.push({x:s[0],y:s[1]});marca(s);}
  /* golosinas */
  var golosinas=[],ng=8+Math.floor(suelo.length/18);
  for(i=0;i<ng&&medio.length;i++){var gq=medio.pop();golosinas.push({x:gq[0],y:gq[1]});marca(gq);}
  /* arbustos para esconderse: en pasillos rectos, nunca en la salida */
  var nArb=Math.max(2,Math.floor(suelo.length/26));
  var pas=suelo.filter(function(p){return libre(p)&&salidas(p[0],p[1])===2&&dist[p[1]*W+p[0]]>3;});baraja(R,pas);
  for(i=0;i<nArb&&i<pas.length;i++){t[pas[i][1]*W+pas[i][0]]=2;marca(pas[i]);}
  /* atrapabots: lejos del inicio */
  var bots=[],lugares=suelo.filter(function(p){return dist[p[1]*W+p[0]]>9&&t[p[1]*W+p[0]]===0;});baraja(R,lugares);
  for(i=0;i<cfg.bots&&i<lugares.length;i++){var b=lugares[i];
    if(bots.some(function(o){return Math.abs(o.x-b[0])+Math.abs(o.y-b[1])<5;}))continue;
    bots.push({x:b[0],y:b[1],d:Math.floor(R()*4)});}
  return {n:n,W:W,H:H,t:t,zona:zonaDe(n).id,noche:!!cfg.noche,ini:ini,salida:salida,mascotas:mascotas,llaves:llaves,golosinas:golosinas,silbatos:silbatos,bots:bots,
    vBot:cfg.vBot,rango:cfg.noche?Math.max(3,cfg.rango-1):cfg.rango,dist:dist};
}
function bfs(W,H,t,ini){
  var d=[],i;for(i=0;i<W*H;i++)d.push(-1);var q=[ini],h=0;d[ini[1]*W+ini[0]]=0;
  while(h<q.length){var c=q[h++];for(i=0;i<4;i++){var x=c[0]+DIRS[i][0],y=c[1]+DIRS[i][1];if(x<0||y<0||x>=W||y>=H)continue;var k=y*W+x;if(t[k]!==1&&d[k]<0){d[k]=d[c[1]*W+c[0]]+1;q.push([x,y]);}}}
  return d;
}
function camino(nv,a,b){
  var W=nv.W,H=nv.H,t=nv.t,prev={},q=[a],h=0,k0=a[1]*W+a[0],kb=b[1]*W+b[0];prev[k0]=-1;
  if(t[kb]===1)return null;
  while(h<q.length){var c=q[h++],kc=c[1]*W+c[0];if(kc===kb)break;
    for(var i=0;i<4;i++){var x=c[0]+DIRS[i][0],y=c[1]+DIRS[i][1];if(x<0||y<0||x>=W||y>=H)continue;var k=y*W+x;if(t[k]===1||prev[k]!==undefined)continue;prev[k]=kc;q.push([x,y]);}}
  if(prev[kb]===undefined)return null;
  var r=[],k2=kb;while(k2!==-1){r.push([k2%W,Math.floor(k2/W)]);k2=prev[k2];}
  return r.reverse();
}
/* el bot mira en su dirección: ve en línea recta hasta un muro, o muy de cerca */
function ve(nv,bot,x,y,rango){
  var bx=Math.round(bot.x),by=Math.round(bot.y),dx=x-bx,dy=y-by;
  if(Math.abs(dx)+Math.abs(dy)<=1)return true;
  var d=DIRS[bot.d];
  if(d[0]&&dy!==0)return false;if(d[1]&&dx!==0)return false;
  var paso=d[0]?dx*d[0]:dy*d[1];if(paso<=0||paso>rango)return false;
  for(var i=1;i<paso;i++){if(nv.t[(by+d[1]*i)*nv.W+bx+d[0]*i]===1)return false;}
  return true;
}
function alcanceVista(nv,bot,rango){var bx=Math.round(bot.x),by=Math.round(bot.y),d=DIRS[bot.d],n=0;
  for(var i=1;i<=rango;i++){var x=bx+d[0]*i,y=by+d[1]*i;if(x<0||y<0||x>=nv.W||y>=nv.H||nv.t[y*nv.W+x]===1)break;n=i;}return n;}
function estrellas(sustos,todas){if(!todas)return 1;return sustos===0?3:sustos<=2?2:1;}

G.AxRescate={nivel:nivel,camino:camino,ve:ve,alcanceVista:alcanceVista,bfs:bfs,parametros:parametros,zonaDe:zonaDe,estrellas:estrellas,
  mascotaNueva:mascotaNueva,especie:especie,comida:comida,rng:rng,DIRS:DIRS,ESPECIES:ESPECIES,COMIDAS:COMIDAS,ZONAS:ZONAS,NOMBRES:NOMBRES,POR_ZONA:POR_ZONA};
})(typeof globalThis!=="undefined"?globalThis:this);
