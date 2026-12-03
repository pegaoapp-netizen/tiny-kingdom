// Brother Kingdom · prueba del guardado y los envíos de js/cuentas.js con el guardián (publicado, sin publicar y caído). Uso: node juego3d/pruebas/guardado-pruebas.js
var vm=require('vm'),fs=require('fs'),assert=require('assert');
async function caso(modoSeg){
  var sets=[], authCb=null, timers=[];
  var fb={initializeApp:function(){},auth:function(){return {onAuthStateChanged:function(f){authCb=f}}},firestore:function(){return {settings:function(){},collection:function(c){return {add:function(d){sets.push([c,'auto',d]);return Promise.resolve()},doc:function(id){return {set:function(d){sets.push([c,id,d]);return Promise.resolve()},get:function(){return Promise.resolve({exists:true,data:function(){return {partida:'{"gemas":5}'}}})}}}}}}}};
  var seg={env:0,enviar:function(){this.env++;return modoSeg==='falla'?Promise.reject(new Error('x')):Promise.resolve(modoSeg)},llamadas:0,guardar:function(doc){this.llamadas++; return modoSeg==='falla'?Promise.reject(new Error('caido')):Promise.resolve(modoSeg)},_reiniciar:function(){},hora:function(){return Promise.resolve({})}};
  var ctx={firebase:fb,FIREBASE_CONFIG:{},location:{protocol:'https:',hostname:'x.app',search:''},setTimeout:function(f,ms){timers.push(ms);return timers.length},clearTimeout:function(){},console:console,localStorage:{removeItem(){}},JSON:JSON,Promise:Promise,Math:Math,Date:Date};
  ctx.window=ctx; ctx.TkSeguridad=seg; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(''+require('path').join(__dirname,'../js/cuentas.js')+'','utf8')+';this.Cuentas=Cuentas;',ctx);
  authCb({uid:'A',email:'pepe@jugador.tinykingdom.app',displayName:'Pepe'});
  await ctx.Cuentas.cargarPartida();
  ctx.Cuentas.guardarPartida({gemas:9,actualizado:1},true); await new Promise(r=>setTimeout(r,20));
  var envOk=true; try{ await ctx.Cuentas.enviarRecursos({para:'B',recursos:{oro:1}}) }catch(e){envOk=false}
  return {envOk:envOk,env:seg.env,sets:sets,llamadas:seg.llamadas,err:ctx.Cuentas.errorGuardar(),timers:timers};
}
(async function(){
  var a=await caso('servidor'); assert.strictEqual(a.llamadas,1); assert.strictEqual(a.sets.length,0,'con el guardián no se escribe directo'); assert.strictEqual(a.env,1); assert.strictEqual(a.err,'');
  var b=await caso('directo'); assert.strictEqual(b.sets.filter(x=>x[0]==='jugadores').length,1,'sin guardián publicado: como antes'); assert.strictEqual(b.sets.filter(x=>x[0]==='envios').length,1,'envío directo como antes'); assert.strictEqual(JSON.parse(b.sets[0][2].partida).gemas,9);
  var c=await caso('falla'); assert.strictEqual(c.sets.length,0); assert.ok(c.err); assert.strictEqual(c.envOk,false,'envío rechazado: el juego devuelve los recursos'); assert.ok(c.timers.indexOf(20000)>=0,'si falla, se reintenta en 20 s (la partida no se pierde)');
  console.log('✓ cuentas.js: guardián, vuelta a lo de antes y reintento: bien');
})().catch(function(e){console.log('✗',e.message);process.exit(1)});
