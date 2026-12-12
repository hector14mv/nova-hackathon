// The browser never supplies a provider decision or a session ID. An HttpOnly
// receipt binds an opaque browser profile to exactly one workflow and subject.
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

const base = 'https://verification.didit.me/v3/session/';
const sign = (key, value) => createHmac('sha256',key).update(value).digest('base64url');
const same = (a,b) => a.length===b.length && timingSafeEqual(Buffer.from(a),Buffer.from(b));
const validID = v => typeof v==='string' && /^[a-zA-Z0-9_-]{6,100}$/.test(v);
const normalise = name => String(name||'').trim().normalize('NFKC').toLowerCase().replace(/\s+/g,' ');
const companies = row => [row?.company_name,row?.company_details?.company_name,
  row?.company?.name,row?.registry?.company_name,row?.company_details?.legal_name];
const attempts = new Map();

export function verifier(env,request=fetch){
  const key=env.DIDIT_API_KEY,secret=env.DIDIT_SESSION_SECRET;
  const workflows={user:env.DIDIT_KYC_WORKFLOW_ID,business:env.DIDIT_KYB_WORKFLOW_ID};
  const enabled=key||secret||workflows.user||workflows.business;
  const mode=enabled ? (env.DIDIT_ENVIRONMENT==='live'?'live':'sandbox') :
    env.TRYOUT_DEMO==='1'?'demo':'disabled';
  return async (req,res)=>{
    const send=(status,body)=>{
      res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'});
      res.end(JSON.stringify(body));
    };
    if(req.method==='GET')return send(200,{mode});
    if(req.method!=='POST'||!/^application\/json\b/i.test(req.headers['content-type'])||
      req.headers['sec-fetch-site'] && req.headers['sec-fetch-site']!=='same-origin')return send(403,{});
    try{
      const data=typeof req.body==='string'?JSON.parse(req.body):req.body;
      const {kind,action,subject}=data;
      if(!['user','business'].includes(kind)||!['start','check','simulate'].includes(action)||
        typeof subject!=='string'||!subject.trim()||subject.length>160)return send(400,{});
      const workflow=workflows[kind];
      if(mode==='demo')return send(200,{mode,state:action==='simulate'?'approved':'unverified'});
      if(!key||!secret||secret.length<32||!workflow||workflow===workflows[kind==='user'?'business':'user'])return send(503,{mode});
      const ref=sign(secret,JSON.stringify([mode,workflow,kind,normalise(subject)]));
      const cookie='tryout_'+kind;
      const value=(req.headers.cookie||'').split(/;\s*/).find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1)||'';
      const [id,nonce,expiry,mac]=value.split('.');
      const receipt=(session,salt,end)=>sign(secret,[ref,session,salt,end].join('.'));
      const call=async (url,body)=>{
        const result=await request(url,{method:body?'POST':'GET',headers:{'x-api-key':key,'content-type':'application/json'},
          redirect:'error',signal:AbortSignal.timeout(10000),body:body?JSON.stringify(body):undefined});
        if(!result.ok)throw Error('Didit unavailable');
        return result.json();
      };
      if(action==='start'){
        const ip=req.socket?.remoteAddress||'unknown';
        const now=Date.now();
        for(const [k,v] of attempts)if(v.until<now)attempts.delete(k);
        const limit=attempts.get(ip)||{count:0,until:now+60000};
        attempts.set(ip,limit);
        if(++limit.count>6)return send(429,{mode});
        const salt=randomUUID(),end=now+7*864e5;
        const session=await call(base,{workflow_id:workflow,vendor_data:sign(secret,ref+salt)});
        const url=new URL(session.url);
        if(!validID(session.session_id)||session.session_kind!==kind||url.origin!=='https://verify.didit.me'||
          url.username||url.password)return send(502,{mode});
        const sid=session.session_id;
        const local=/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host||'');
        res.setHeader('Set-Cookie',`${cookie}=${sid}.${salt}.${end}.${receipt(sid,salt,end)}; HttpOnly; SameSite=Strict; Path=/api/verify; Max-Age=604800${local?'':'; Secure'}`);
        return send(200,{mode,state:'pending',url:url.href});
      }
      if(action!=='check'||!validID(id)||!validID(nonce)||!(Number(expiry)>Date.now())||
        !/^[\w-]{43}$/.test(mac)||!same(mac,receipt(id,nonce,expiry)))return send(200,{mode,state:'unverified'});
      const d=await call(base+id+'/decision/');
      if(d.session_id!==id||d.workflow_id!==workflow||d.vendor_data!==sign(secret,ref+nonce)||
        d.session_kind!==kind||d.environment!==mode)return send(403,{mode});
      let state='pending';
      if(d.status==='Approved'){
        state='approved';
        if(kind==='business'&&!d.registry_checks?.some(row=>companies(row).some(n=>normalise(n)===normalise(subject))))state='mismatch';
        if(d.expires_at&&!(Date.parse(d.expires_at)>Date.now()))state='declined';
      }else if(['Declined','Expired','Abandoned','KYC Expired'].includes(d.status))state='declined';
      return send(200,{mode,state});
    }catch{return send(502,{mode})}
  };
}
export default verifier(process.env);
