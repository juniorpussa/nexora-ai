const test=require('node:test'),assert=require('node:assert/strict');
const i18n=require('../i18n.js');
const aida=require('../hidden-aida-engine.js');
test('social actions translated as complete phrases in both languages',()=>{
 assert.equal(i18n.translate('▣ AGENDAR PUBLICAÇÃO','en'),'▣ SCHEDULE POST');
 assert.equal(i18n.translate('▣ AGENDAR PUBLICAÇÃO','es'),'▣ PROGRAMAR PUBLICACIÓN');
 assert.equal(i18n.translate('Cancelado','en'),'Cancelled');
 assert.equal(i18n.translate('Ações','es'),'Acciones');
 assert.equal(i18n.translate('Verificar conexões (sem publicar)','en'),'Check connections (without posting)');
});
test('localized AIDA generates nonempty scripts for all standard durations, no provider calls',()=>{
 for(const [lang,title,cta] of [['en','Black wristwatch',/shopping bag/i],['es','Reloj negro',/bolsa de compras/i]]) {
   let last=0;for(const sec of [10,15,20,30]){const r=aida.buildAidaScript({title,description:'',category:''},sec,{lang,seed:'watch|'+sec});assert.ok(r.ok);assert.ok(r.text.includes(title));assert.match(r.text,cta);assert.ok(r.text.length>last);last=r.text.length;}
 }
});
