// OPTIONAL: copy to root api/public-weather.mjs ONLY if compatible with the project's existing Vercel Node runtime.
// Fixed location and upstream sources; no user input, secret, session or arbitrary URL forwarding.
import {getPublicWeather} from '../src/views/publicWeatherV7.mjs';
export default async function handler(req,res){
 if(req.method!=='GET'){res.setHeader('Allow','GET');res.status(405).json({error:'Method not allowed'});return;}
 try{
  const record=await getPublicWeather();
  const ttl=Math.max(0,Math.min(900,Math.floor((record.expires-Date.now())/1000)));
  res.setHeader('Cache-Control','public, max-age=60, s-maxage='+ttl);
  res.status(200).json({record});
 }catch{
  res.setHeader('Cache-Control','no-store');
  res.status(503).json({error:'Weather temporarily unavailable'});
 }
}
