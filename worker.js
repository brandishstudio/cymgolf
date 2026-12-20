// CymGolf Worker. Serves the static site and one small endpoint that writes a
// single line of golfer chatter with Workers AI. The game always has an authored
// line ready, so any failure here just means the authored line is used.
const MODEL='@cf/meta/llama-3.2-3b-instruct';
const ALLOWED=/^https:\/\/(www\.)?cymgolf\.com$/;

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
    'Stay in character. Talk about what just happened, nothing else. Do not mention scores or numbers unless they are in the facts. Do not narrate actions.';
  const user=`Character: ${clip(b.name,60)}, ${clip(b.character,200)}\nHow their round is going: ${clip(b.mood,120)}\nWhat just happened: ${clip(b.event,240)}${reply}`+
    (recent.length?`\nThe group already said (don't repeat): ${recent.join(' | ')}`:'')+
    (b.example?`\nThe kind of line we want, but say it your own way: ${clip(b.example,140)}`:'');
  try{
    const out=await env.AI.run(MODEL,{messages:[{role:'system',content:system},{role:'user',content:user}],max_tokens:40,temperature:.8});
    const line=clip(out?.response,200).split('\n')[0].trim();
    return json({line:line||null});
  }catch(e){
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
