// In-memory data only; this module never creates a network client.
const records = {
  documents: [
    {id:'fixture-sidik',case_id:'UJI-01',template_code:'SPRIN_SIDIK',doc_number:'SP.Sidik/UJI-17/V/2026/Reskrim',doc_title:'Surat Perintah Penyidikan',meta_values:{TANGGAL_SURAT:'2026-05-05'},created_at:'2026-05-05T00:00:00Z'},
    {id:'fixture-tap-a',case_id:'UJI-01',template_code:'TAP_TSK',doc_number:'TAP-UJI-19',doc_title:'Penetapan Tersangka',meta_values:{TANGGAL_SURAT:'2026-05-10',target_suspect_id:'suspect-a',target_suspect_name:'Tersangka Alfa Sintetis'},created_at:'2026-05-10T00:00:00Z'},
    {id:'fixture-tap-b',case_id:'UJI-01',template_code:'TAP_TSK',doc_number:'TAP-UJI-20',doc_title:'Penetapan Tersangka',meta_values:{TANGGAL_SURAT:'2026-05-12',target_suspect_id:'suspect-b',target_suspect_name:'Tersangka Beta Sintetis'},created_at:'2026-05-12T00:00:00Z'},
    {id:'fixture-tap-other-case',case_id:'UJI-02',template_code:'TAP_TSK',doc_number:'TAP-UJI-99-BOCOR',doc_title:'Penetapan Tersangka',meta_values:{TANGGAL_SURAT:'2026-05-15',target_suspect_id:'suspect-a',target_suspect_name:'Tersangka Alfa Sintetis'},created_at:'2026-05-15T00:00:00Z'}
  ],
  case_suspects:[
    {id:'suspect-a',case_id:'UJI-01',nama:'Tersangka Alfa Sintetis',status:'tersangka',nik:'7400000000000001',pekerjaan:'Wiraswasta',alamat:'Alamat Alfa Sintetis'},
    {id:'suspect-b',case_id:'UJI-01',nama:'Tersangka Beta Sintetis',status:'tersangka',nik:'7400000000000002',pekerjaan:'Karyawan',alamat:'Alamat Beta Sintetis'}
  ],
  cases:[], document_templates:[]
};
const blocked = () => Promise.resolve({data:null,error:{message:'Storage tiruan tidak mendukung penulisan'}});
const query = table => {
  let operation='read', values=[], filters=[], inFilters=[], orderSpec=null, one=false;
  const execute = () => {
    const data = records[table] || (records[table] = []);
    if (operation !== 'read') {
      if (operation === 'delete') return {data:null,error:{message:'Hapus dinonaktifkan'}};
      if (operation === 'update') { for (const item of data.filter(x => filters.every(([k,v]) => String(x[k]) === String(v)))) Object.assign(item, values); }
      else for (const value of values) { const existing = data.find(x => x.id && x.id === value.id); if (existing) Object.assign(existing,value); else data.push({...value}); }
      if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('spdp-mock-write',{detail:{table,operation,values:structuredClone(values)}}));
      return {data:operation === 'update' ? [] : values,error:null};
    }
    let matched = data.filter(x =>
      filters.every(([k,v]) => String(x[k]) === String(v)) &&
      inFilters.every(([k,arr]) => arr.map(String).includes(String(x[k])))
    );
    if (orderSpec) {
      const { col, asc } = orderSpec;
      matched = [...matched].sort((a, b) => {
        const av = a?.[col] ?? '';
        const bv = b?.[col] ?? '';
        return asc ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
      });
    }
    return {data:one ? (matched[0] || null) : matched.map(x => ({...x})),error:null};
  };
  const q = {select:()=>q,eq:(k,v)=>(filters.push([k,v]),q),in:(k,arr)=>(inFilters.push([k,Array.isArray(arr)?arr:[arr]]),q),neq:()=>q,ilike:()=>q,or:()=>q,is:()=>q,order:(col,opts)=>(orderSpec={col,asc:opts?.ascending!==false},q),limit:()=>q,maybeSingle:()=>{one=true;return Promise.resolve(execute())},single:()=>{one=true;return Promise.resolve(execute())},insert:v=>(operation='insert',values=Array.isArray(v)?v:[v],q),upsert:v=>(operation='upsert',values=Array.isArray(v)?v:[v],q),update:v=>(operation='update',values=v,q),delete:()=>(operation='delete',q),then:(ok,fail)=>Promise.resolve(execute()).then(ok,fail)};
  return q;
};
export const supabase = {from:query,storage:{from:()=>({download:blocked,upload:blocked,remove:blocked,createSignedUrl:blocked,getPublicUrl:()=>({data:{publicUrl:''}})})},auth:{getSession:async()=>({data:{session:null},error:null})},channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){}};
export async function getSupabaseAuthHeaders() { return {}; }
