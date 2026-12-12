/* ===========================================================
   AXIOMA · API (Cloudflare Workers + D1)
   Rutas:
     GET  /api/config        → { googleClientId, appName, contactEmail }  (vacíos si no están configurados)
     GET  /api/me            → { user } o { user:null }
     POST /api/auth/google   → { credential } → verifica el ID token, crea sesión
     POST /api/auth/logout   → borra la sesión
     POST /api/scores        → { day, moves, hints } → guarda la puntuación del día (requiere sesión)
     GET  /api/ranking?day=N → { day, top:[…], me:{rank,total}|null }
     POST /api/sudoku        → { day, level, seconds, errors, hints } (seconds ya lleva las penalizaciones)
     GET  /api/sudoku/ranking?day=N&level=L → { top:[…], me }
     /api/events/* y /api/coop/*  → retos y sudoku en pareja, en retos.js
     /api/contests/*              → concursos y cuestionarios, en concursos.js
     /api/profile, /api/orgs/*, /api/courses/*, /api/banks/*, /api/admin/* → instituciones, en aula.js
     /api/guest/*                 → jugadores invitados verificados con código, en invitados.js
     /api/brands/*, /api/orgs/:id/(brand|contests|metrics|participants) → marcas, en marcas.js
     /api/admin/(summary|users…)  → administración de la plataforma, en plataforma.js
     /api/salas/*                 → salas de juego en vivo (Durable Object), en sala.js
     /api/granja/*               → Granja Express: la granja del día y su ranking, en granja.js
     /api/bloques/*              → Puertas de Color: reto del día, ranking y progreso, en bloques.js
     /api/progreso/(autos|rescate) → progreso en la cuenta de Turbo Neón y Rescate Peludo, en progreso.js
     /api/ciudad/*               → Ciudad Saber: mundos, vecinos, guardado comprobado y desafíos de curso, en ciudad.js
     /api/acceso, /api/grupos/*, /api/actividad, /api/admin/perfiles → perfiles, grupos de amigos y partidas, en perfiles.js
   Variables de entorno: GOOGLE_CLIENT_ID, SESSION_SECRET y las de ajustes.js. Binding D1: DB.
   =========================================================== */

import { handleRetos } from "./retos.js";
import { handleConcursos } from "./concursos.js";
import { handleIA } from "./ia.js";
import { handleMisPreguntas } from "./mispreguntas.js";
import { handleRepaso } from "./repaso.js";
import { handleCampanas } from "./campanas.js";
import { handleAula } from "./aula.js";
import { ajustesPublicos } from "./ajustes.js";
import { handleInvitados, esInvitado } from "./invitados.js";
import { handleMarcas } from "./marcas.js";
import { handlePlataforma } from "./plataforma.js";
import { handleSalas } from "./sala.js";
import { handlePerfiles } from "./perfiles.js";
import { handleGranja } from "./granja.js";
import { handleBloques } from "./bloques.js";
import { handleProgreso } from "./progreso.js";
import { handleCiudad } from "./ciudad.js";
import { handleMate } from "./mate.js";

var COOKIE="ax_session";
var SESSION_DAYS=30;
var TOP=20;

export async function handleApi(req,env,url){
  var path=url.pathname.replace(/^\/api/,"");
  try{
    if(path==="/config"&&req.method==="GET")
      /* solo se anuncia el inicio de sesión cuando las tres piezas están listas,
         para que el botón nunca aparezca si luego iría a fallar */
      return json(Object.assign({googleClientId:ready(env)?env.GOOGLE_CLIENT_ID:""},ajustesPublicos(env)));
    if(path==="/me"&&req.method==="GET")
      return json({user:await currentUser(req,env)});
    if(path==="/auth/google"&&req.method==="POST")
      return await loginWithGoogle(req,env);
    if(path==="/auth/logout"&&req.method==="POST")
      return json({ok:true},{"Set-Cookie":COOKIE+"=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax"});
    if(path==="/scores"&&req.method==="POST")
      return await submitScore(req,env);
    if(path==="/ranking"&&req.method==="GET")
      return await ranking(req,env,url);
    if(path==="/sudoku"&&req.method==="POST")
      return await sudokuGuarda(req,env);
    if(path==="/sudoku/ranking"&&req.method==="GET")
      return await sudokuRanking(req,env,url);
    if(/^\/salas(\/|$)/.test(path))
      return await handleSalas(req,env,url,path,{json:json,user:await currentUser(req,env)});
    if(path.indexOf("/guest/")===0)
      return await handleInvitados(req,env,url,path,{json:json,sesion:function(sub){return abreSesion(env,sub);}});
    if(/^\/brands(\/|$)/.test(path)||/^\/orgs\/[A-Z0-9]{6}\/(brand|contests|metrics|participants)$/.test(path))
      return await handleMarcas(req,env,url,path,{json:json,user:await currentUser(req,env)});
    if(/^\/campanas(\/|$)/.test(path)||/^\/orgs\/[A-Z0-9]{6}\/campanas$/.test(path))
      return await handleCampanas(req,env,url,path,{json:json,user:await currentUser(req,env)});
    if(/^\/repasos(\/|$)/.test(path))
      return await handleRepaso(req,env,url,path,{json:json,user:await currentUser(req,env)});
    if(/^\/mis-bancos(\/|$)/.test(path))
      return await handleMisPreguntas(req,env,url,path,{json:json,user:await currentUser(req,env)});
    if(/^\/ia\//.test(path)||/^\/admin\/(planes|ia)(\/|$)/.test(path))
      return await handleIA(req,env,url,path,{json:json,user:await currentUser(req,env)});
    if(/^\/ciudad\//.test(path))
      return await handleCiudad(req,env,url,path,{json:json,user:await currentUser(req,env)});
    if(/^\/mate\//.test(path))
      return await handleMate(req,env,url,path,{json:json,user:await currentUser(req,env)});
    if(/^\/bloques\//.test(path))
      return await handleBloques(req,env,url,path,{json:json,dayNumber:dayNumber,user:await currentUser(req,env)});
    if(/^\/progreso\//.test(path))
      return await handleProgreso(req,env,url,path,{json:json,user:await currentUser(req,env)});
    if(/^\/granja\//.test(path))
      return await handleGranja(req,env,url,path,{json:json,dayNumber:dayNumber,user:await currentUser(req,env)});
    if(/^\/(acceso|grupos|actividad)(\/|$)/.test(path)||path==="/admin/perfiles")
      return await handlePerfiles(req,env,url,path,{json:json,user:await currentUser(req,env)});
    if(/^\/admin\/(summary|users)(\/|$)/.test(path)||(path==="/admin/orgs"&&req.method==="POST")||/^\/admin\/orgs\/[A-Z0-9]{6}\/admins$/.test(path))
      return await handlePlataforma(req,env,url,path,{json:json,user:await currentUser(req,env)});
    if(/^\/(profile|orgs|courses|banks|admin|img|imagenes)(\/|$)/.test(path))
      return await handleAula(req,env,url,path,{json:json,user:await currentUser(req,env)});
    if(path.indexOf("/contests")===0)
      return await handleConcursos(req,env,url,path,{json:json,user:await currentUser(req,env)});
    if(path.indexOf("/events")===0||path.indexOf("/coop")===0)
      return await handleRetos(req,env,url,path,{json:json,dayNumber:dayNumber,user:await currentUser(req,env)});
    return json({error:"not_found"},null,404);
  }catch(e){
    /* la referencia sale en el mensaje de la app y en el registro: así se encuentra el detalle */
    var ref=Math.random().toString(36).slice(2,8).toUpperCase();
    console.error("axioma api",ref,req.method,path,e&&e.stack||e);   /* visible en Workers → axioma → Logs */
    return json({error:"server_error",ref:ref,detalle:String(e&&e.message||e).slice(0,160)},null,500);
  }
}

function ready(env){return !!(env.GOOGLE_CLIENT_ID&&env.SESSION_SECRET&&env.DB)}

/* ---------- respuestas ---------- */
function json(body,extraHeaders,status){
  var h={"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"};
  if(extraHeaders)for(var k in extraHeaders)h[k]=extraHeaders[k];
  return new Response(JSON.stringify(body),{status:status||200,headers:h});
}

/* ---------- día del reto (misma fórmula que app.js) ---------- */
function dayNumber(){
  var epoch=Date.UTC(2026,0,1);
  return Math.floor((Date.now()-epoch)/86400000)+1;
}

/* ---------- sesión: cookie firmada con HMAC, sin tabla de sesiones ---------- */
function b64url(bytes){
  var s=typeof bytes==="string"?bytes:String.fromCharCode.apply(null,new Uint8Array(bytes));
  return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}
function unb64url(s){
  s=s.replace(/-/g,"+").replace(/_/g,"/"); while(s.length%4)s+="=";
  return atob(s);
}
async function hmacKey(secret){
  return crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"]);
}
async function sign(payload,secret){
  var key=await hmacKey(secret), data=b64url(JSON.stringify(payload));
  var sig=await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(data));
  return data+"."+b64url(sig);
}
async function verify(token,secret){
  if(!token||token.indexOf(".")<0)return null;
  var parts=token.split("."), key=await hmacKey(secret);
  var sigBytes=Uint8Array.from(unb64url(parts[1]),function(c){return c.charCodeAt(0)});
  var ok=await crypto.subtle.verify("HMAC",key,sigBytes,new TextEncoder().encode(parts[0]));
  if(!ok)return null;
  try{var p=JSON.parse(unb64url(parts[0]));}catch(e){return null}
  if(!p.sub||!p.exp||p.exp<Date.now()/1000)return null;
  return p;
}
function readCookie(req,name){
  var c=req.headers.get("Cookie")||"", m=c.match(new RegExp("(?:^|;\\s*)"+name+"=([^;]+)"));
  return m?decodeURIComponent(m[1]):null;
}
async function currentUser(req,env){
  if(!env.SESSION_SECRET||!env.DB)return null;
  var p=await verify(readCookie(req,COOKIE),env.SESSION_SECRET);
  if(!p)return null;
  var row;
  try{
    row=await env.DB.prepare("SELECT u.id,u.name,u.picture,u.email,(SELECT 1 FROM user_blocks b WHERE b.user_id=u.id) AS bloqueado FROM users u WHERE u.id=?").bind(p.sub).first();
  }catch(e){ /* sin la tabla de bloqueos (base anterior a empresas) */
    row=await env.DB.prepare("SELECT id,name,picture,email FROM users WHERE id=?").bind(p.sub).first();
  }
  if(!row||row.bloqueado)return null;
  delete row.bloqueado;
  if(esInvitado(row))row.guest=true;
  return row;
}
/* cookie de sesión para un usuario ya verificado (Google o invitado) */
async function abreSesion(env,sub){
  var now=Math.floor(Date.now()/1000);
  var token=await sign({sub:sub,exp:now+SESSION_DAYS*86400},env.SESSION_SECRET);
  return COOKIE+"="+token+"; Path=/; Max-Age="+(SESSION_DAYS*86400)+"; HttpOnly; Secure; SameSite=Lax";
}
async function bloqueado(env,uid){
  try{return !!(await env.DB.prepare("SELECT 1 FROM user_blocks WHERE user_id=?").bind(uid).first());}catch(e){return false;}
}

/* ---------- entrada con Google ---------- */
async function loginWithGoogle(req,env){
  if(!ready(env))return json({error:"not_configured"},null,503);
  var body=await req.json().catch(function(){return {}});
  if(!body.credential)return json({error:"missing_credential"},null,400);

  /* Google valida la firma del ID token y nos devuelve sus campos */
  var r=await fetch("https://oauth2.googleapis.com/tokeninfo?id_token="+encodeURIComponent(body.credential));
  if(!r.ok)return json({error:"invalid_token"},null,401);
  var t=await r.json();
  if(t.aud!==env.GOOGLE_CLIENT_ID)return json({error:"wrong_audience"},null,401);
  if(t.iss!=="accounts.google.com"&&t.iss!=="https://accounts.google.com")return json({error:"wrong_issuer"},null,401);
  if(t.email_verified!=="true"&&t.email_verified!==true)return json({error:"email_not_verified"},null,401);
  if(!t.sub)return json({error:"invalid_token"},null,401);

  if(await bloqueado(env,t.sub))return json({error:"blocked"},null,403);
  var now=Math.floor(Date.now()/1000);
  var name=(t.name||t.given_name||t.email.split("@")[0]).slice(0,60);
  await env.DB.prepare(
    "INSERT INTO users(id,email,name,picture,created_at,last_seen) VALUES(?,?,?,?,?,?) "+
    "ON CONFLICT(id) DO UPDATE SET email=excluded.email,name=excluded.name,picture=excluded.picture,last_seen=excluded.last_seen"
  ).bind(t.sub,t.email,name,t.picture||"",now,now).run();

  var cookie=await abreSesion(env,t.sub);
  return json({user:{id:t.sub,name:name,picture:t.picture||"",email:t.email}},{"Set-Cookie":cookie});
}

/* ---------- puntuaciones ---------- */
async function submitScore(req,env){
  var user=await currentUser(req,env);
  if(!user)return json({error:"unauthorized"},null,401);
  var body=await req.json().catch(function(){return {}});
  var day=parseInt(body.day,10), moves=parseInt(body.moves,10), hints=parseInt(body.hints,10)||0;
  var seconds=parseInt(body.seconds,10); if(!(seconds>=0)||seconds>86400)seconds=0;
  var today=dayNumber();
  if(!(day>=1)||day>today||day<today-1)return json({error:"bad_day"},null,400);   /* hoy o ayer (husos horarios) */
  if(!(moves>=1)||moves>999||hints<0||hints>99)return json({error:"bad_score"},null,400);
  var now=Math.floor(Date.now()/1000);
  /* Se conserva el mejor resultado del día: menos movidas, y a igualdad menos pistas */
  try{
    await env.DB.prepare(
      "INSERT INTO scores(user_id,day,moves,hints,seconds,created_at) VALUES(?,?,?,?,?,?) "+
      "ON CONFLICT(user_id,day) DO UPDATE SET moves=excluded.moves,hints=excluded.hints,seconds=excluded.seconds,created_at=excluded.created_at "+
      "WHERE excluded.moves<scores.moves OR (excluded.moves=scores.moves AND excluded.hints<scores.hints)"
    ).bind(user.id,day,moves,hints,seconds,now).run();
  }catch(e){
    /* base creada antes de existir la columna de tiempo: se guarda sin ella */
    await env.DB.prepare(
      "INSERT INTO scores(user_id,day,moves,hints,created_at) VALUES(?,?,?,?,?) "+
      "ON CONFLICT(user_id,day) DO UPDATE SET moves=excluded.moves,hints=excluded.hints,created_at=excluded.created_at "+
      "WHERE excluded.moves<scores.moves OR (excluded.moves=scores.moves AND excluded.hints<scores.hints)"
    ).bind(user.id,day,moves,hints,now).run();
  }
  var me=await myRank(env,user.id,day);
  return json({ok:true,day:day,me:me});
}

async function myRank(env,userId,day){
  var mine=await env.DB.prepare("SELECT moves,hints,created_at FROM scores WHERE user_id=? AND day=?").bind(userId,day).first();
  if(!mine)return null;
  var ahead=await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM scores WHERE day=? AND (moves<? OR (moves=? AND hints<?) OR (moves=? AND hints=? AND created_at<?))"
  ).bind(day,mine.moves,mine.moves,mine.hints,mine.moves,mine.hints,mine.created_at).first();
  var total=await env.DB.prepare("SELECT COUNT(*) AS n FROM scores WHERE day=?").bind(day).first();
  return {rank:(ahead.n||0)+1,total:total.n||0,moves:mine.moves,hints:mine.hints};
}

async function ranking(req,env,url){
  if(!env.DB)return json({error:"not_configured"},null,503);
  var day=parseInt(url.searchParams.get("day"),10)||dayNumber();
  var rows=await env.DB.prepare(
    "SELECT u.id,u.name,u.picture,s.moves,s.hints,s.created_at FROM scores s JOIN users u ON u.id=s.user_id "+
    "WHERE s.day=? ORDER BY s.moves ASC,s.hints ASC,s.created_at ASC LIMIT ?"
  ).bind(day,TOP).all();
  var user=await currentUser(req,env);
  var top=(rows.results||[]).map(function(r,i){
    return {rank:i+1,name:r.name,picture:r.picture,moves:r.moves,hints:r.hints,me:!!(user&&user.id===r.id)};
  });
  var total=await env.DB.prepare("SELECT COUNT(*) AS n FROM scores WHERE day=?").bind(day).first();
  return json({day:day,total:total.n||0,top:top,me:user?await myRank(env,user.id,day):null});
}

/* ---------- sudoku ----------
   La tabla puede no existir todavía en bases creadas antes de esta
   función; en ese caso se responde que no está configurado, sin
   afectar al resto de la API. */
async function sudokuGuarda(req,env){
  if(!env.DB)return json({error:"not_configured"},null,503);
  var user=await currentUser(req,env);
  if(!user)return json({error:"unauthorized"},null,401);
  var body=await req.json().catch(function(){return {}});
  var day=parseInt(body.day,10), level=parseInt(body.level,10),
      seconds=parseInt(body.seconds,10),
      errors=parseInt(body.errors,10)||0, hints=parseInt(body.hints,10)||0;
  var today=dayNumber();
  if(!(day>=1)||day>today||day<today-1)return json({error:"bad_day"},null,400);
  if(!(level>=1&&level<=5))return json({error:"bad_level"},null,400);
  if(!(seconds>=1)||seconds>86400)return json({error:"bad_time"},null,400);
  if(errors<0||errors>999)errors=0;
  if(hints<0||hints>3)return json({error:"bad_hints"},null,400);
  /* en Ultra no hay ayudas ni recuento de fallos */
  if(level===5&&(hints||errors))return json({error:"bad_hints"},null,400);
  /* el tiempo enviado ya incluye las penalizaciones (30 s por fallo a
     partir del tercero, 60 s por pista), así que nunca puede ser menor */
  if(seconds<Math.max(0,errors-2)*30+hints*60)return json({error:"bad_time"},null,400);
  var now=Math.floor(Date.now()/1000);
  try{
    /* se conserva el mejor tiempo del día en ese nivel */
    await env.DB.prepare(
      "INSERT INTO sudoku(user_id,day,level,seconds,errors,hints,created_at) VALUES(?,?,?,?,?,?,?) "+
      "ON CONFLICT(user_id,day,level) DO UPDATE SET seconds=excluded.seconds,errors=excluded.errors,"+
      "hints=excluded.hints,created_at=excluded.created_at WHERE excluded.seconds<sudoku.seconds"
    ).bind(user.id,day,level,seconds,errors,hints,now).run();
  }catch(e){
    console.error("axioma sudoku insert",e&&e.stack||e);
    return json({error:"not_configured"},null,503);
  }
  return json({ok:true,day:day,level:level,me:await sudokuPuesto(env,user.id,day,level)});
}

async function sudokuPuesto(env,userId,day,level){
  var mio=await env.DB.prepare("SELECT seconds,created_at FROM sudoku WHERE user_id=? AND day=? AND level=?")
    .bind(userId,day,level).first();
  if(!mio)return null;
  var antes=await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM sudoku WHERE day=? AND level=? AND (seconds<? OR (seconds=? AND created_at<?))"
  ).bind(day,level,mio.seconds,mio.seconds,mio.created_at).first();
  var total=await env.DB.prepare("SELECT COUNT(*) AS n FROM sudoku WHERE day=? AND level=?")
    .bind(day,level).first();
  return {rank:(antes.n||0)+1,total:total.n||0,seconds:mio.seconds};
}

async function sudokuRanking(req,env,url){
  if(!env.DB)return json({error:"not_configured"},null,503);
  var day=parseInt(url.searchParams.get("day"),10)||dayNumber();
  var level=parseInt(url.searchParams.get("level"),10)||1;
  if(!(level>=1&&level<=5))level=1;
  var user=await currentUser(req,env), rows, total;
  try{
    rows=await env.DB.prepare(
      "SELECT u.id,u.name,u.picture,s.seconds,s.errors,s.hints FROM sudoku s JOIN users u ON u.id=s.user_id "+
      "WHERE s.day=? AND s.level=? ORDER BY s.seconds ASC,s.created_at ASC LIMIT ?"
    ).bind(day,level,TOP).all();
    total=await env.DB.prepare("SELECT COUNT(*) AS n FROM sudoku WHERE day=? AND level=?").bind(day,level).first();
  }catch(e){
    console.error("axioma sudoku ranking",e&&e.stack||e);
    return json({error:"not_configured"},null,503);
  }
  var top=(rows.results||[]).map(function(r,i){
    return {rank:i+1,name:r.name,picture:r.picture,seconds:r.seconds,errors:r.errors,hints:r.hints,
            me:!!(user&&user.id===r.id)};
  });
  return json({day:day,level:level,total:total.n||0,top:top,
               me:user?await sudokuPuesto(env,user.id,day,level):null});
}
