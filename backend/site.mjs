const json=(obj,status=200)=>Response.json(obj,{status,headers:{'Cache-Control':'no-store'}});
const err=(status,error)=>json({ok:false,error},status);
const id=()=>crypto.randomUUID().replaceAll('-','').slice(0,16);
const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join('');
const cleanPath=(str,fallback)=>typeof str==='string' && /^\/(?:[\w-]+\/)*$/.test(str)&&str.length<=160?str:fallback;
async function contact(data,req,db){
 const field=k=>typeof data[k]==='string'?data[k].trim():'';
 const name=field('name'),email=field('email'),message=field('message');
 if(name.length>100||email.length>254||!/^\S+@[^@\s]+\.[^@\s]+$/.test(email)||!message||message.length>4000)return err(400,'invalid_request');
 const payload=JSON.stringify({name,email,message});
 const sender=await hash(req.headers.get('cf-connecting-ip')||'local'),fingerprint=await hash(payload),now=Date.now(),since=now-600000,key='msg_'+id();
 const rows=await db.batch([
 db.prepare('DELETE FROM inbox_rate WHERE ts<?').bind(now-86400000),
 db.prepare('INSERT INTO inbox_rate SELECT ?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM inbox_rate WHERE fingerprint=? AND ts>?) AND (SELECT count(*) FROM inbox_rate WHERE sender=? AND ts>?)<3 AND (SELECT count(*) FROM inbox_rate WHERE sender=?)<10').bind(key,sender,fingerprint,now,fingerprint,since,sender,since,sender),
 db.prepare('INSERT INTO shipsite_contact_messages SELECT id,?,?,? FROM inbox_rate WHERE id=?').bind(cleanPath(data.path,'/contact/'),payload,new Date(now).toISOString(),key),
 db.prepare('SELECT 1 FROM inbox_rate WHERE fingerprint=? AND ts>? LIMIT 1').bind(fingerprint,since)]);
 return rows[3].results.length?json({ok:true}):err(429,'rate_limited');
}
async function events(data,req,db){
 const {name,path}=data;
 if(typeof name!=='string'||!/^([a-z][a-z0-9_]{1,39})$/.test(name)||!cleanPath(path)||/^(purchase|refund|checkout_started|checkout_completed)$/.test(name))return err(400,'invalid_request');
 const props={};
 for(const [k,v] of Object.entries(data.props||{})){
 if(!/^(site_version_id|retry|probe|utm_(source|medium|campaign|content)|tool(_id)?|capability|operation|format|duration(_ms)?|elapsed_ms|reason|code|error|plan|product|tier|moment|offer|variant|experiment|where|source|result|status|step|count|device|referrer_host|size_bucket|funnel|method)$/.test(k))continue;
 if(typeof v==='number'||typeof v==='boolean'||typeof v==='string'&&/^[\w .:+-]{1,120}$/.test(v))props[k]=v;
 }
 if(req.headers.get('x-shipsite-probe')==='1'||req.headers.has('x-shipsite-qa-visit'))props.probe=1;
 await db.prepare('INSERT INTO shipsite_events(id,name,path,props,occurred_at,sid) VALUES (?,?,?,?,?,?)').bind('evt_'+id(),name,path,JSON.stringify(props),new Date().toISOString(),'').run();
 return json({ok:true});
}
export async function siteApi(req,env){
 const url=new URL(req.url),p=url.pathname;
 if(!p.startsWith('/api/'))return null;
 if(p==='/api/pay/status')return json({keysBound:false,ready:false,mode:'setup',project:env.SHIPSITE_PROJECT_ID,products:[]});
 if(p==='/api/pay/plan')return json({ok:true,plan:'free',tier:'free',limits:{active_sessions:1,takes_per_prompt:2},active:false,payment_connected:false,delivery:{status:'not_purchased',due_at:null,refund_path:'/refund/'},expires_at:null});
 if(p==='/api/pay/return')return err(400,'invalid_return');
 if(p.startsWith('/api/pay/'))return err(503,'waffo_not_connected');
 if(!['/api/_site/events','/api/_site/contact'].includes(p))return err(404,'not_found');
 if(req.method!=='POST')return err(405,'method_not_allowed');
 if(req.headers.has('Origin')&&req.headers.get('Origin')!==url.origin||req.headers.get('Sec-Fetch-Site')==='cross-site')return err(403,'invalid_origin');
 if(!req.headers.get('Content-Type')?.startsWith('application/json'))return err(415,'unsupported_media_type');
 if(Number(req.headers.get('Content-Length'))>16384)return err(413,'payload_too_large');
 const bytes=await req.arrayBuffer();if(bytes.byteLength>16384)return err(413,'payload_too_large');
 let data;try{data=JSON.parse(new TextDecoder().decode(bytes))}catch{return err(400,'invalid_request')}
 if(!data||typeof data!=='object')return err(400,'invalid_request');
 try{return await (p.endsWith('contact')?contact:events)(data,req,env.DB)}catch{return err(503,'storage_unavailable')}
}
