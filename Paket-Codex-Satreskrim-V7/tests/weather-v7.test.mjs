import test from 'node:test';
import assert from 'node:assert/strict';
import {parseBMKG,parseOpenMeteo,validRecord,getPublicWeather,BMKG_URL,OPEN_METEO_URL,fallbackLight} from '../src/views/publicWeatherV7.mjs';
import {RAIN_PARTICLES} from '../src/views/publicRainV7.mjs';
const now=Date.now(),utc=new Date(now).toISOString().slice(0,19).replace('T',' ');
const local=new Date(now+8*3600000).toISOString().slice(0,16);
const bmkg=(weather,weather_desc)=>({data:[{cuaca:[[{utc_datetime:utc,weather,weather_desc,t:24,ws:8}]]}]});
const open=(weather_code,is_day=0)=>({current:{time:local,weather_code,is_day,temperature_2m:24,wind_speed_10m:8}});
const response=(data,ok=true)=>({ok,status:ok?200:503,json:async()=>data});
test('BMKG maps clear, light/moderate/heavy rain, thunder-only, storm',()=>{
 for(const [code,desc,rain,thunder] of [[0,'Cerah',0,false],[60,'Hujan Ringan',.68,false],[63,'Hujan Sedang',1.15,false],[65,'Hujan Lebat',1.7,false],[17,'Petir',0,true],[95,'Hujan Petir',1.45,true]]){
  const r=parseBMKG(bmkg(code,desc),now);assert.equal(r.rain,rain);assert.equal(r.thunder,thunder);assert.ok(validRecord(r,now));
 }
});
test('Open-Meteo maps current model data and uses day/night',()=>{
 const r=parseOpenMeteo(open(95),now);assert.equal(r.source,'Open-Meteo');assert.equal(r.light,'night');assert.equal(r.thunder,true);assert.ok(validRecord(r,now));
 assert.equal(parseOpenMeteo(open(0,1),now).light,'day');assert.equal(parseOpenMeteo(open(0,1),now).rain,0);
});
test('reject missing/stale results and unsupported source',()=>{
 assert.throws(()=>parseBMKG({},now));assert.throws(()=>parseOpenMeteo({},now));
 const stale=parseBMKG(bmkg(0,'Cerah'),now);assert.equal(validRecord(stale,now+4*3600000),false);assert.equal(validRecord({...stale,source:'Other'},now),false);
});
test('use BMKG first, Open-Meteo on failure, never fabricate',async()=>{
 let seen=[];const primary=await getPublicWeather({fetchImpl:async u=>{seen.push(u);return response(bmkg(95,'Hujan Petir'));}});assert.equal(primary.source,'BMKG');assert.deepEqual(seen,[BMKG_URL]);
 seen=[];const fallback=await getPublicWeather({fetchImpl:async u=>{seen.push(u);return u===BMKG_URL?response(null,false):response(open(61));}});assert.equal(fallback.source,'Open-Meteo');assert.deepEqual(seen,[BMKG_URL,OPEN_METEO_URL]);
 await assert.rejects(getPublicWeather({fetchImpl:async()=>response(null,false)}));
});
test('optional fixed endpoint is used without contacting other sources if valid',async()=>{
 const record=parseBMKG(bmkg(0,'Cerah'),now);const seen=[];
 const r=await getPublicWeather({endpoint:'/api/public-weather',fetchImpl:async u=>{seen.push(u);return response({record});}});assert.equal(r.source,'BMKG');assert.deepEqual(seen,['/api/public-weather']);
});
test('optional invalid endpoint falls back to public BMKG',async()=>{
 const seen=[];const r=await getPublicWeather({endpoint:'/api/public-weather',fetchImpl:async u=>{seen.push(u);return u==='/api/public-weather'?response({}):response(bmkg(0,'Cerah'));}});assert.equal(r.source,'BMKG');assert.deepEqual(seen,['/api/public-weather',BMKG_URL]);
});
test('fallback derives local WITA regardless of device timezone',()=>{
 assert.equal(fallbackLight(new Date('2026-12-20T20:00:00Z')),'night');assert.equal(fallbackLight(new Date('2026-12-21T04:00:00Z')),'day');
});
test('exact 235 particle definitions',()=>{assert.equal(RAIN_PARTICLES.length,235);assert.equal(RAIN_PARTICLES.filter(x=>x.depth===1).length,85);assert.equal(RAIN_PARTICLES.filter(x=>x.depth===2).length,75);assert.equal(RAIN_PARTICLES.filter(x=>x.depth===3).length,75);});
