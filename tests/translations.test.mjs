import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { collectTranslationKeys, validateTranslations } from '../tools/translation-keys.mjs';
import { HT_LANGUAGES, htText, htWithLanguage, htResolveLanguage, htLanguage } from '../src/localization/i18n.js';
import { HT_FRAGMENTS, HT_MESSAGES } from '../src/localization/catalogues.js';
import { fuelLabels, FUEL_TYPES } from '../src/configuration/fuel.js';

const languages=HT_LANGUAGES.map(([sId])=>sId).filter(sId=>!['de','en'].includes(sId));
function fixture(fnTest)
{
 const root=mkdtempSync(path.join(tmpdir(),'ht-translation-'));
 try {
  mkdirSync(path.join(root,'src'));
  const source=s=>writeFileSync(path.join(root,'src','fixture.js'),s);
  source('htText("Name");');
  const messages={Name:{nl:'Naam'}};
  const fragments={Name:[{message:'Name'}]};
  fnTest(source,()=>validateTranslations(root,messages,fragments,[],['nl']),messages,fragments);
 } finally { rmSync(root,{recursive:true,force:true}); }
}
test('valid literal source coverage',()=>fixture((_,check)=>assert.equal(check().keys,1)));
test('missing translation in all languages fails with source position',()=>fixture((source,check)=>{source('htText("Name");\nhtText("Vorlauf Soll");');assert.throws(check,/fixture.js:2: missing translation key.*Vorlauf Soll/);}));
test('missing locale translation fails',()=>fixture((_,check,messages)=>{delete messages.Name.nl;assert.throws(check,/nl: missing\/empty translation/);}));
test('empty locale translation fails',()=>fixture((_,check,messages)=>{messages.Name.nl=' ';assert.throws(check,/missing\/empty/);}));
test('HTML injection in translated text fails',()=>fixture((_,check,messages)=>{messages.Name.nl='<b>';assert.throws(check,/markup or unsafe quote/);}));
test('unknown fragment fails',()=>fixture((source,check)=>{source('htText("Name");htTemplate`<span>Neu</span>`;');assert.throws(check,/unclassified template fragment/);}));
test('nonliteral key fails',()=>assert.throws(()=>collectTranslationKeys('htText(sKey);'),/requires a literal key/));
test('concatenated key fails',()=>assert.throws(()=>collectTranslationKeys('htText("Name"+sKey);'),/requires a literal key/));
test('nested tagged template and registered key',()=>{const r=collectTranslationKeys('htTemplate`<b>${htTemplate`<i>${htMessage("State")}</i>`}</b>`');assert.deepEqual(r.keys.map(o=>o.key),['State']);assert.deepEqual(r.parts.map(o=>o.key),['<b>','<i>','</i>','</b>']);});
test('comments, strings and regex are not translation calls',()=>{const r=collectTranslationKeys('// htText("bad")\nconst x = "htText(bad)"; const r = /htText(bad)/; htText("Good");');assert.deepEqual(r.keys.map(o=>o.key),['Good']);});
test('all runtime locales share the complete build catalogue',()=>{const root=new URL('../',import.meta.url);const read=f=>JSON.parse(readFileSync(new URL(f,root),'utf8'));const result=validateTranslations(root.pathname,read('src/localization/messages.json'),read('src/localization/fragments.json'),read('src/localization/structural-fragments.json'),languages);assert.equal(result.keys,Object.keys(HT_FRAGMENTS).length);assert.equal(result.messages,Object.keys(HT_MESSAGES).length);});
test('all keys compose to nonempty strings in every locale',()=>{for(const [lang] of HT_LANGUAGES) htWithLanguage(lang,()=>{for(const key of Object.keys(HT_FRAGMENTS)){assert.equal(typeof htText(key),'string');assert.ok(htText(key).length);if(lang==='de')assert.equal(htText(key),key);}});assert.equal(htLanguage(),'de');});
test('auto locale and manual override including unsupported fallback',()=>{for(const [lang,,locale] of HT_LANGUAGES){assert.equal(htResolveLanguage({language:'auto'},{locale:{language:locale}}),lang);assert.equal(htResolveLanguage({language:lang},{language:'en'}),lang);}assert.equal(htResolveLanguage({}, {language:'sv-SE'}),'en');assert.equal(htResolveLanguage({},{}),'de');});
test('all fuel types have complete labels in every locale',()=>{for(const [lang] of HT_LANGUAGES)for(const [type] of FUEL_TYPES)htWithLanguage(lang,()=>{const labels=fuelLabels(type);assert.equal(labels.id,type);assert.ok(Object.values(labels).every(s=>typeof s==='string'&&s.length>0));});});
