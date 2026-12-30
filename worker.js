// CymGolf Worker. Serves the static site and one small endpoint that writes a
// single line of golfer chatter with Workers AI. The game always has an authored
// line ready, so any failure here just means the authored line is used.
// Tried in order: the second one only runs if the first fails, for example because Cloudflare has retired it (that
// happened to the first model on December 22, 2026). Both think before answering unless told not to.
const MODELS=['@cf/qwen/qwen3.8-27b','@cf/google/gemma-4-26b-a4b-it'];
const ALLOWED=/^https:\/\/((www\.)?cymgolf\.com|[a-z0-9-]+-cymgolf\.brent-25b\.workers\.dev)$/;

const clip=(v,n)=>String(v??'').replace(/[\u0000-\u001f]/g,' ').slice(0,n);
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'no-store'}});

async function chatter(request,env){
  if(request.method!=='POST')return json({error:'POST only'},405);
  const origin=request.headers.get('origin')||'';
  if(!ALLOWED.test(origin))return json({error:'forbidden'},403);
  const raw=await request.text();
  if(raw.length>4000)return json({error:'too large'},413);
  let b;try{b=JSON.parse(raw)}catch{return json({error:'bad json'},400)}
  const recent=Array.isArray(b.recent)?b.recent.slice(-4).map(r=>clip(r,140)):[];
  const reply=b.replyingTo&&typeof b.replyingTo==='object'?`\nYou are answering ${clip(b.replyingTo.name,60)}, who just said: "${clip(b.replyingTo.line,140)}"`:'';
  const system='You write one line of spoken chatter for a golfer in a cozy golf course management game. '+
    'Reply with the line only: one sentence, under 15 words, plain words, no quotation marks, no emojis, no hashtags, no swearing. '+
    'Stay in character. Talk about what just happened, nothing else. Dry, friendly humor is welcome. Do not mention scores or numbers unless they are in the facts. Do not narrate actions. '+
    'You get a sample line for tone only: make a different joke and do not reuse its wording.';
  const user=`Character: ${clip(b.name,60)}, ${clip(b.character,200)}\nHow their round is going: ${clip(b.mood,120)}\nWhat just happened: ${clip(b.event,240)}${reply}`+
    (recent.length?`\nThe group already said (don't repeat): ${recent.join(' | ')}`:'')+
    (b.example?`\nSample line, for tone only: ${clip(b.example,140)}`:'');
  for(const model of MODELS)try{
    const out=await env.AI.run(model,{messages:[{role:'system',content:system},{role:'user',content:user}],max_tokens:40,temperature:.8,chat_template_kwargs:{enable_thinking:false}});
    const line=clip(out?.choices?.[0]?.message?.content??out?.response,200).split('\n')[0].trim();
    if(line)return json({line});
  }catch(e){console.error('chatter',model,String(e?.message||e).slice(0,200))}
  return json({line:null,error:'model unavailable'},200);
}

// Tell Gus: saves a player's note, or their answer to the question after a first round, in D1 (binding FEEDBACK).
// Nothing about who sent it is kept. Without the binding (preview copies) it checks the note and says it wasn't kept.
const PICK={terrain:/^[a-z]{2,20}$/,mode:/^(public|private|undecided)$/,difficulty:/^(casual|club|tour)$/,device:/^(phone|tablet|computer)$/,version:/^[\w.-]{1,24}$/,about:/^round-(easy|right|hard)$/};
const DAILY=1000;
// Players are asked to leave these out; anything that still looks like an email or phone number is removed.
const scrub=t=>t.replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g,'[email removed]').replace(/\+?\(?\d[\d\s().-]{8,}\d/g,'[number removed]');
async function suggest(request,env){
  if(request.method!=='POST')return json({error:'POST only'},405);
  if((request.headers.get('origin')||'')!==new URL(request.url).origin)return json({error:'forbidden'},403);
  const raw=await request.text();
  if(raw.length>4000)return json({error:'too large'},413);
  let b;try{b=JSON.parse(raw)}catch{return json({error:'bad json'},400)}
  if(!b||typeof b!=='object')return json({error:'bad json'},400);
  const text=scrub(String(b.text??'').replace(/[\u0000-\u0009\u000b-\u001f]/g,' ').slice(0,500).trim());
  const answer=/^(easy|right|hard)$/.test(b.answer)?b.answer:null;
  if(b.kind==='idea'?text.length<3:b.kind!=='round'||!answer)return json({error:'empty'},400);
  if(env.FEEDBACK_LIMIT){
    const {success}=await env.FEEDBACK_LIMIT.limit({key:request.headers.get('cf-connecting-ip')||'unknown'});
    if(!success)return json({error:'slow down'},429);
  }
  if(!env.FEEDBACK)return json({saved:false,preview:true});
  const pick=k=>typeof b[k]==='string'&&PICK[k].test(b[k])?b[k]:null;
  const num=(k,lo,hi)=>Number.isInteger(b[k])&&b[k]>=lo&&b[k]<=hi?b[k]:null;
  try{
    const out=await env.FEEDBACK.prepare(`INSERT INTO notes(kind,text,answer,about,version,terrain,mode,holes,day,difficulty,device,to_par,played)
      SELECT ?,?,?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM notes WHERE at>datetime('now','-1 day'))<${DAILY}`)
      .bind(b.kind,b.kind==='idea'?text:null,b.kind==='round'?answer:null,pick('about'),pick('version'),pick('terrain'),pick('mode'),num('holes',0,99),num('day',0,1e6),pick('difficulty'),pick('device'),num('toPar',-200,900),num('played',0,99)).run();
    return out.meta.changes?json({saved:true}):json({error:'full'},429);
  }catch(e){return json({saved:false,error:'storage'},500)}
}

export default{
  async fetch(request,env){
    const url=new URL(request.url);
    if(url.pathname==='/api/chatter')return chatter(request,env);
    if(url.pathname==='/api/suggest')return suggest(request,env);
    return env.ASSETS.fetch(request);
  }
};
