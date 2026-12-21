// CymGolf Worker. Serves the static site and one small endpoint that writes a
// single line of golfer chatter with Workers AI. The game always has an authored
// line ready, so any failure here just means the authored line is used.
//
// Settings (wrangler.jsonc "vars", all optional):
//   AI_CHATTER  "on" (default) or "off" to switch the endpoint off without a code change
//   AI_MODEL    Workers AI text model, default below
//   AI_PER_MIN  requests a minute per visitor (default 20)
const DEFAULT_MODEL='@cf/meta/llama-3.2-3b-instruct';
const ALLOWED=/^https:\/\/((www\.)?cymgolf\.com|[a-z0-9-]+-cymgolf\.brent-25b\.workers\.dev)$/;

const clip=(v,n)=>String(v??'').replace(/[\u0000-\u001f]/g,' ').slice(0,n);
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'no-store'}});

// Best-effort limits kept in this isolate's memory: per visitor and overall.
const hits=new Map();let globalWindow={start:0,count:0};
function limited(key,perMin){
  const now=Date.now();
  if(now-globalWindow.start>60000)globalWindow={start:now,count:0};
  if(++globalWindow.count>600)return true;
  const h=hits.get(key);
  if(!h||now-h.start>60000){hits.set(key,{start:now,count:1});if(hits.size>5000)hits.clear();return false}
  return ++h.count>perMin;
}
const TOPICS=new Set(['ocean','wildlife','gust','geese','shot']);
function tidy(text){
  let t=clip(text,300).split('\n')[0].replace(/^[\s"“”'‘’*-]+|[\s"“”'‘’*]+$/g,'').replace(/\s+/g,' ').trim();
  return t.length>=4&&t.length<=120?t:null;
}

async function chatter(request,env){
  const started=Date.now(),model=env.AI_MODEL||DEFAULT_MODEL;
  const log=(outcome,extra={})=>console.log(JSON.stringify({chatter:outcome,ms:Date.now()-started,model,...extra}));
  if(request.method!=='POST')return json({error:'POST only'},405);
  const origin=request.headers.get('origin')||'';
  if(!ALLOWED.test(origin)){log('forbidden');return json({error:'forbidden'},403)}
  if((env.AI_CHATTER||'on')==='off'){log('disabled');return json({line:null,disabled:true})}
  const visitor=request.headers.get('cf-connecting-ip')||'anon';
  if(limited(visitor,Number(env.AI_PER_MIN)||20)){log('limited');return json({line:null,error:'rate limited'},429)}
  const raw=await request.text();
  if(raw.length>4000){log('too large');return json({error:'too large'},413)}
  let b;try{b=JSON.parse(raw)}catch{log('bad json');return json({error:'bad json'},400)}
  if(!b||typeof b!=='object'||typeof b.event!=='string'||(b.topic&&!TOPICS.has(b.topic))){log('bad payload');return json({error:'bad payload'},400)}
  const recent=Array.isArray(b.recent)?b.recent.slice(-4).map(r=>clip(r,140)):[];
  const reply=b.replyingTo&&typeof b.replyingTo==='object'?`\nYou are answering ${clip(b.replyingTo.name,60)}, who just said: "${clip(b.replyingTo.line,140)}"`:'';
  const system='You write one line of spoken chatter for a golfer in a cozy golf course management game. '+
    'Reply with the line only: one sentence, under 15 words, plain words, no quotation marks, no emojis, no hashtags, no swearing. '+
    'Stay in character. Only mention what the golfer could see, hear or feel right now. Do not invent scores, names, places or numbers that are not in the facts. Do not narrate actions.';
  const user=`Character: ${clip(b.name,60)}, ${clip(b.character,220)}\nHow their round is going: ${clip(b.mood,120)}\nWhere: ${clip(b.place,120)}\nWhat just happened: ${clip(b.event,240)}${reply}`+
    (recent.length?`\nThe group already said (don't repeat): ${recent.join(' | ')}`:'')+
    (b.example?`\nThe kind of line we want, but say it your own way: ${clip(b.example,140)}`:'');
  try{
    const out=await env.AI.run(model,{messages:[{role:'system',content:system},{role:'user',content:user}],max_tokens:40,temperature:.8});
    const line=tidy(out?.response);
    log(line?'ok':'empty',{topic:clip(b.topic,12)});
    return json({line});
  }catch(e){
    log('error',{message:clip(e?.message,120)});
    return json({line:null,error:'model unavailable'},200);
  }
}

export default{
  async fetch(request,env){
    const url=new URL(request.url);
    if(url.pathname==='/api/chatter')return chatter(request,env);
    return env.ASSETS.fetch(request);
  }
};
