/* The Final Test · service worker: la app entera queda en caché y funciona sin conexión */
var CACHE="tft-v70";
var FILES=["./","./index.html","./axioma.css","./app.js","./account.js","./rapidos-motor.js","./rapidos.js","./maraton-motor.js","./granja-motor.js","./granja-ui.js","./granja-grande-motor.js","./granja-grande-ui.js","./ciudad-motor.js","./ciudad-ui.js","./ciudad-3d.js","./aprender.js","./mate-motor.js","./mate-dibujos.js","./mate-ui.js","./ingles-motor.js","./ingles-ui.js","./ciencias-datos.js","./ciencias-motor.js","./ciencias-dibujos.js","./ciencias-ui.js","./lumina-motor.js","./lumina-dibujos.js","./lumina-vivo.js","./lumina-ui.js","./bloques-motor.js","./bloques-ui.js","./bloques-trabajo.js","./autos-3d.js","./autos.js","./rescate-motor.js","./rescate-ui.js","./lumina/lila.jpg","./lumina/lila-sola.webp","./lumina/cuarto.jpg","./lumina/lugares/cuarto.webp","./lumina/lugares/jardin.webp","./lumina/lugares/nubes.webp","./lumina/lugares/cristal.webp","./lumina/objetos/arbusto.webp","./lumina/objetos/cristal.webp","./lumina/objetos/cristal2.webp","./lumina/objetos/estrella.webp","./lumina/objetos/flor.webp","./lumina/objetos/girasol.webp","./lumina/objetos/hongo.webp","./lumina/objetos/nube.webp","./lumina/objetos/piedra.webp","./lumina/objetos/roca.webp","./lumina/objetos/tronco.webp","./lumina/objetos/tulipan.webp","./lumina/criaturas/mirlu.webp","./lumina/criaturas/petala.webp","./lumina/criaturas/astro.webp","./lumina/criaturas/chispa.webp","./lumina/criaturas/nube.webp","./lumina/criaturas/florita.webp","./lumina/criaturas/luzmi.webp","./lumina/criaturas/brasita.webp","./lumina/criaturas/iris.webp","./lumina/criaturas/rocio.webp","./lumina/criaturas/cometa.webp","./lumina/criaturas/rubi.webp","./lumina/criaturas/algodon.webp","./lumina/criaturas/miel.webp","./lumina/criaturas/polar.webp","./lumina/criaturas/cuarzo.webp","./lumina/alas-hada.webp","./lumina/alas-dragon.webp","./vendor/three.min.js","./maraton.js","./concursos.js","./banco-formato.js","./xlsx.js","./vendor/qrcode.js","./qr.js","./invitado.js","./marca.js","./registro.js","./aula.js","./amigos.js","./inicio.js","./fiesta.js","./fiesta/palabras.js","./fiesta/tabu.js","./fiesta/preguntas.js","./fiesta/pruebas.js","./areas.js","./sala.js","./juegos/nucleo.js","./juegos/gomoku.js","./juegos/hex.js","./juegos/cuantico.js","./juegos/dudo.js","./juegos/sexta.js","./juegos/verdades.js","./juegos/trivia.js","./juegos/hype.js","./juegos/carrera.js","./juegos/caballos.js","./juegos/caballos-ui.js","./juegos/sorteo.js","./juegos/bingo.js","./juegos/bingo-ui.js","./juegos/subasta.js","./juegos/paranoia.js","./juegos/yonunca.js","./juegos/estrategia-ui.js","./juegos/grupo-ui.js","./juegos/vivo-ui.js","./juegos/especial-ui.js","./juegos/adultos-ui.js","./terminos.html","./privacidad.html","./legal.css","./legal.js","./retos.js","./tutorial.js","./sudoku.js","./manifest.json","./icon.svg","./icon-192.png","./icon-512.png","./icon-maskable-512.png","./apple-touch-icon.png","./como-jugar.svg"];

self.addEventListener("install",function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(FILES);}).then(function(){return self.skipWaiting();}));
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);}));
  }).then(function(){return self.clients.claim();}));
});
self.addEventListener("fetch",function(e){
  if(e.request.method!=="GET")return;
  var u=new URL(e.request.url);
  if(u.origin!==location.origin||u.pathname.indexOf("/api/")===0)return;
  e.respondWith(caches.match(e.request).then(function(hit){
    return hit||fetch(e.request).then(function(res){
      var copy=res.clone();
      caches.open(CACHE).then(function(c){c.put(e.request,copy);});
      return res;
    }).catch(function(){return caches.match("./index.html");});
  }));
});
