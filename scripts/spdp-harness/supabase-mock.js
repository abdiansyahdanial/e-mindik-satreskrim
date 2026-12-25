// In-memory data only; this module never creates a network client.
const records = {
  documents: [
    {id:'fixture-sidik',case_id:'synthetic-case',template_code:'SPRIN_SIDIK',doc_number:'SIDIK-UJI-17',doc_title:'Surat Perintah Penyidikan',meta_values:{TANGGAL_SURAT:'2026-02-17'},created_at:'2026-02-17T00:00:00Z'},
    {id:'fixture-tap',case_id:'synthetic-case',template_code:'TAP_TSK',doc_number:'TAP-UJI-19',doc_title:'Penetapan Tersangka',meta_values:{TANGGAL_SURAT:'2026-02-19',target_suspect_id:'synthetic-suspect',target_suspect_name:'Tersangka Sintetis'},created_at:'2026-02-19T00:00:00Z'}
  ],
  case_suspects:[{id:'synthetic-suspect',case_id:'synthetic-case',nama:'Tersangka Sintetis',status:'tersangka'}], cases:[], document_templates:[]
};
const blocked = () => Promise.resolve({data:null,error:{message:'Storage tiruan tidak mendukung penulisan'}});
const query = table => {
  let operation='read', values=[], filters=[], one=false;
  const execute = () => {
    const data = records[table] || (records[table] = []);
    if (operation !== 'read') {
      if (operation === 'delete') return {data:null,error:{message:'Hapus dinonaktifkan'}};
      if (operation === 'update') { for (const item of data.filter(x => filters.every(([k,v]) => x[k] === v))) Object.assign(item, values); }
      else for (const value of values) { const existing = data.find(x => x.id && x.id === value.id); if (existing) Object.assign(existing,value); else data.push({...value}); }
      window.dispatchEvent(new CustomEvent('spdp-mock-write',{detail:{table,operation,values:structuredClone(values)}}));
      return {data:operation === 'update' ? [] : values,error:null};
    }
    const matched = data.filter(x => filters.every(([k,v]) => String(x[k]) === String(v)));
    return {data:one ? (matched[0] || null) : matched.map(x => ({...x})),error:null};
  };
  const q = {select:()=>q,eq:(k,v)=>(filters.push([k,v]),q),in:()=>q,order:()=>q,limit:()=>q,maybeSingle:()=>{one=true;return Promise.resolve(execute())},single:()=>{one=true;return Promise.resolve(execute())},insert:v=>(operation='insert',values=Array.isArray(v)?v:[v],q),upsert:v=>(operation='upsert',values=Array.isArray(v)?v:[v],q),update:v=>(operation='update',values=v,q),delete:()=>(operation='delete',q),then:(ok,fail)=>Promise.resolve(execute()).then(ok,fail)};
  return q;
};
export const supabase = {from:query,storage:{from:()=>({download:blocked,upload:blocked,remove:blocked,createSignedUrl:blocked,getPublicUrl:()=>({data:{publicUrl:''}})})},auth:{getSession:async()=>({data:{session:null},error:null})},channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){}};
export async function getSupabaseAuthHeaders() { return {}; }
