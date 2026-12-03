// Brother Kingdom · prueba de la hora del servidor (js/tk-hora.js): cambiar la fecha del teléfono no cambia la hora del juego. Uso: node juego3d/pruebas/hora-servidor-pruebas.js
var vm=require('vm'),fs=require('fs'),assert=require('assert');
var reloj={t:Date.UTC(2026,11,3,10,0,0)}, perf={t:1000};
function RealDate(){ var a=[].slice.call(arguments); return a.length? new (Function.prototype.bind.apply(Date,[null].concat(a)))() : new Date(reloj.t); }
RealDate.now=function(){return reloj.t}; RealDate.prototype=Date.prototype; RealDate.UTC=Date.UTC; RealDate.parse=Date.parse;
var oyentes={}; var win={Date:RealDate,performance:{now:function(){return perf.t}},document:{addEventListener:function(k,f){oyentes[k]=f},visibilityState:'visible'}};
win.window=win; vm.createContext(win); vm.runInContext(fs.readFileSync(''+require('path').join(__dirname,'../js/tk-hora.js')+'','utf8'),win);
var D=win.Date, SRV=Date.UTC(2026,11,3,10,0,0);
assert.strictEqual(D.now(),reloj.t,'sin servidor: reloj del teléfono');
win.TkHora.sincronizar(SRV,200); assert.strictEqual(D.now(),SRV+100);
reloj.t+=5*86400000; assert.strictEqual(D.now(),SRV+100,'adelantar 5 días el teléfono NO cambia la hora del juego');
assert.strictEqual(new D().getTime(),SRV+100,'new Date() tampoco'); assert.ok(new D() instanceof D && new D() instanceof Date);
perf.t+=60000; assert.strictEqual(D.now(),SRV+60100,'el tiempo real sí avanza');
assert.strictEqual(new D(2020,0,1).getFullYear(),2020,'new Date(año, mes, día) sigue igual'); assert.strictEqual(new D(123456).getTime(),123456);
assert.strictEqual(typeof D(),'string'); assert.ok(Math.abs(win.TkHora.desfase()+5*86400000-60100)<5, 'sabe cuánto miente el teléfono');
win.TkHora.sincronizar(SRV+60100+800,0); assert.strictEqual(D.now(),SRV+60100,'diferencias pequeñas (<1,5 s) no hacen saltar el reloj');
console.log('✓ hora del servidor: 10 comprobaciones bien');
