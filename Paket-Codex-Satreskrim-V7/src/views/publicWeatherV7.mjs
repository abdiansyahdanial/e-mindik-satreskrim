// Public weather only. No authentication, cookies, or user-specific data.
export const BMKG_URL='https://www.bmkg.go.id/publik/cuaca/74.11.01.1002';
export const OPEN_METEO_URL='https://api.open-meteo.com/v1/forecast?latitude=-4.0361&longitude=121.8956&current=temperature_2m,weather_code,is_day,wind_speed_10m,precipitation&timezone=Asia%2FMakassar';
export const witaFmt=new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Makassar',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export const dateFmt=new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Makassar',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export const fallbackLight=(date=new Date())=>{const h=Number(witaFmt.formatToParts(date).find(p=>p.type==='hour')?.value);return h>=18||h<6?'night':'day';};
export function forecastTime(row){
 const t=row?.utc_datetime;if(typeof t!=='string')return NaN;
 return Date.parse(t.replace(' ','T')+(/Z$|[+-]\d\d:\d\d$/.test(t)?'':'Z'));
}
function collectRows(payload){
 const rows=[];function walk(v){if(!v||typeof v!=='object')return;if(Array.isArray(v)){v.forEach(walk);return;}if(v.utc_datetime&&v.weather_desc)rows.push(v);else Object.values(v).forEach(walk);}
 walk(payload);return rows;
}
export function parseBMKG(payload,now=Date.now()){
 const row=collectRows(payload).filter(x=>Number.isFinite(forecastTime(x))&&Math.abs(forecastTime(x)-now)<=3*3600000).sort((a,b)=>Math.abs(forecastTime(a)-now)-Math.abs(forecastTime(b)-now))[0];
 if(!row)throw Error('BMKG: no valid forecast');
 const code=Number(row.weather),desc=String(row.weather_desc);
 const thunder=[17,95,96,99].includes(code)||/petir/i.test(desc);
 const rain=[95,96,99].includes(code)||/hujan.*petir/i.test(desc)?1.45:code===65||/hujan lebat/i.test(desc)?1.7:code===63||/hujan sedang/i.test(desc)?1.15:[60,61].includes(code)||/hujan ringan/i.test(desc)?0.68:/hujan/i.test(desc)?1:0;
 return {source:'BMKG',desc,rain,thunder,cloudy:[2,3,4,10,45,17].includes(code),ws:row.ws,t:row.t,time:forecastTime(row),expires:forecastTime(row)+3*3600000};
}
export function parseOpenMeteo(payload,now=Date.now()){
 const c=payload?.current,code=Number(c?.weather_code),time=Date.parse((c?.time||'')+'+08:00');
 if(!c||c.weather_code==null||!Number.isFinite(code)||!Number.isFinite(time)||Math.abs(now-time)>90*60000)throw Error('Open-Meteo: no valid forecast');
 const thunder=[95,96,99].includes(code),rain=thunder?1.45:[65,67,82].includes(code)?1.7:[63,66,81].includes(code)?1.15:[51,53,55,56,57,61,80].includes(code)?0.68:0;
 const desc=thunder?'Hujan petir':rain>1.3?'Hujan lebat':rain>0.8?'Hujan sedang':rain?'Hujan ringan':code===0?'Cerah':code===1?'Cerah berawan':code===2||code===3?'Berawan':[45,48].includes(code)?'Kabut':'Cuaca lainnya';
 return {source:'Open-Meteo',desc,rain,thunder,cloudy:[1,2,3,45,48].includes(code),ws:c.wind_speed_10m,t:c.temperature_2m,light:c.is_day===0?'night':c.is_day===1?'day':null,time,expires:time+90*60000};
}
export function validRecord(rec,now=Date.now()){
 return Boolean(rec&&['BMKG','Open-Meteo'].includes(rec.source)&&typeof rec.desc==='string'&&typeof rec.rain==='number'&&rec.rain>=0&&rec.rain<=2&&typeof rec.thunder==='boolean'&&Number.isFinite(rec.time)&&Math.abs(rec.time-now)<=3*3600000&&Number.isFinite(rec.expires)&&rec.expires>now&&rec.expires<=rec.time+3*3600000);
}
async function fetchJSON(url,{signal,fetchImpl=fetch,timeout=4500}={}){
 const controller=new AbortController(),abort=()=>controller.abort();
 if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
 const timer=setTimeout(abort,timeout);
 try{
  const response=await fetchImpl(url,{signal:controller.signal,credentials:'omit',headers:{Accept:'application/json'}});
  if(!response.ok)throw Error('HTTP '+response.status);
  return await response.json();
 }finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
}
export async function getPublicWeather({endpoint=null,signal,fetchImpl=fetch}={}){
 const opts={signal,fetchImpl};
 // Optional same-origin route; direct browser calls still work without it.
 if(endpoint==='/api/public-weather'){
  try{const data=await fetchJSON(endpoint,{...opts,timeout:11000});if(validRecord(data.record))return data.record;}catch{if(signal?.aborted)throw Error('Cancelled');}
 }
 try{const rec=parseBMKG(await fetchJSON(BMKG_URL,opts));if(validRecord(rec))return rec;throw Error('Invalid BMKG record');}
 catch{if(signal?.aborted)throw Error('Cancelled');}
 const rec=parseOpenMeteo(await fetchJSON(OPEN_METEO_URL,opts));
 if(!validRecord(rec))throw Error('Invalid Open-Meteo record');
 return rec;
}
