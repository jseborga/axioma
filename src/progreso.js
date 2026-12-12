/* ===========================================================
   THE FINAL TEST · progreso guardado de juegos sin ranking
   Turbo Neón (autos) y Rescate Peludo (rescate) guardan en el
   teléfono y, con sesión iniciada, una copia en la cuenta para no
   perderla al cambiar de dispositivo. El cliente mezcla las dos.

     GET  /api/progreso/(autos|rescate)        → { data }
     POST /api/progreso/(autos|rescate) { data } → { ok }
   =========================================================== */
var JUEGOS={autos:1,rescate:1}, MAX_PROG=250000;

export async function handleProgreso(req,env,url,path,ctx){
  var json=ctx.json, user=ctx.user;
  if(!env.DB)return json({error:"not_configured"},null,503);
  var m=/^\/progreso\/([a-z]+)$/.exec(path);
  if(!m||!JUEGOS[m[1]])return json({error:"not_found"},null,404);
  if(!user)return json({error:"unauthorized"},null,401);
  var juego=m[1];
  try{
    if(req.method==="GET"){
      var p=await env.DB.prepare("SELECT data FROM juego_prog WHERE user_id=? AND juego=?").bind(user.id,juego).first();
      return json({data:p?JSON.parse(p.data):null});
    }
    if(req.method==="POST"){
      var b=await req.json().catch(function(){return {};}), txt=JSON.stringify(b.data||null);
      if(!b.data||typeof b.data!=="object"||Array.isArray(b.data)||txt.length>MAX_PROG)return json({error:"bad_request"},null,400);
      await env.DB.prepare("INSERT INTO juego_prog(user_id,juego,data,updated_at) VALUES(?,?,?,?) ON CONFLICT(user_id,juego) DO UPDATE SET data=excluded.data,updated_at=excluded.updated_at").bind(user.id,juego,txt,Date.now()).run();
      return json({ok:true});
    }
    return json({error:"method_not_allowed"},null,405);
  }catch(e){
    if(/no such table: juego_prog/i.test(String(e&&e.message)))return json({error:"progreso_not_configured"},null,503);
    throw e;
  }
}
