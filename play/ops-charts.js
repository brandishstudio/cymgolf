(window.FairBuild||={})['ops-charts.js']='sig9003';
/* Charts for the Club operations screen. Plain SVG, no libraries.
   Colors: money in / profit #3aa68c, money out / loss #e5732f (checked for
   colorblind separation and contrast on the dialog background). Every mark has
   a hover tooltip, and each chart has a readable summary for screen readers. */
(() => {
  'use strict';
  const IN='#3aa68c',OUT='#e5732f',GRID='#ffffff26',AXIS='#ffffff66';
  const W=300,PAD={l:40,r:8,t:8,b:22};
  const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const short=n=>{const a=Math.abs(n),sign=n<0?'-':'';return a>=10000?sign+'$'+Math.round(a/1000)+'k':a>=1000?sign+'$'+(a/1000).toFixed(1).replace(/\.0$/,'')+'k':sign+'$'+Math.round(a)};
  // Round numbers for an axis that starts at zero.
  function ticks(max,count=3){
    if(max<=0)return [0];
    const raw=max/count,mag=10**Math.floor(Math.log10(raw)),step=[1,2,2.5,5,10].map(m=>m*mag).find(m=>m>=raw);
    const out=[];for(let v=0;v<=max+step*.001;v+=step)out.push(v);if(out.at(-1)<max)out.push(out.at(-1)+step);return out;
  }
  // A bar with a 4px rounded top and a square base on the baseline.
  function bar(x,y,w,h,fill,tip,hitH){
    if(h<=0)return '';
    const r=Math.min(4,w/2,h);
    const d='M'+x+','+(y+h)+'V'+(y+r)+'Q'+x+','+y+' '+(x+r)+','+y+'H'+(x+w-r)+'Q'+(x+w)+','+y+' '+(x+w)+','+(y+r)+'V'+(y+h)+'Z';
    return '<path d="'+d+'" fill="'+fill+'"/><rect x="'+(x-2)+'" y="'+(PAD.t)+'" width="'+(w+4)+'" height="'+hitH+'" fill="transparent" data-tip="'+esc(tip)+'" style="pointer-events:all"/>';
  }
  function frame(title,sub,body,summary,legend=''){
    return '<figure class="ops-chart"><figcaption><b>'+esc(title)+'</b><small>'+esc(sub)+'</small></figcaption>'+legend+body+
      '<p class="sr-only">'+esc(summary)+'</p></figure>';
  }
  const legendRow=items=>'<div class="ops-legend" aria-hidden="true">'+items.map(([c,l])=>'<span><i style="background:'+c+'"></i>'+esc(l)+'</span>').join('')+'</div>';
  const empty=(title,sub,text)=>'<figure class="ops-chart ops-chart-empty"><figcaption><b>'+esc(title)+'</b><small>'+esc(sub)+'</small></figcaption><p>'+esc(text)+'</p></figure>';

  // Grouped bars, one group per closed day.
  function grouped(days,series,H=150,fmt=short){
    const max=Math.max(1,...days.flatMap(d=>series.map(s=>s.value(d)))),t=ticks(max),top=t.at(-1);
    const iw=W-PAD.l-PAD.r,ih=H-PAD.t-PAD.b,y=v=>PAD.t+ih-v/top*ih;
    const slot=iw/days.length,gap=2,bw=Math.min(16,(slot*.72-gap*(series.length-1))/series.length);
    let out='<svg viewBox="0 0 '+W+' '+H+'" class="ops-svg" role="img" aria-hidden="true">';
    for(const v of t)out+='<line x1="'+PAD.l+'" x2="'+(W-PAD.r)+'" y1="'+y(v)+'" y2="'+y(v)+'" stroke="'+(v?GRID:AXIS)+'" stroke-width="1"/><text x="'+(PAD.l-5)+'" y="'+(y(v)+3.5)+'" text-anchor="end" class="ops-tick">'+fmt(v)+'</text>';
    days.forEach((d,i)=>{
      const gx=PAD.l+slot*i+(slot-(bw*series.length+gap*(series.length-1)))/2;
      series.forEach((s,k)=>{const v=s.value(d),x=gx+k*(bw+gap);out+=bar(x,y(v),bw,ih+PAD.t-y(v),s.color,s.tip(d),ih)});
      out+='<text x="'+(PAD.l+slot*i+slot/2)+'" y="'+(H-6)+'" text-anchor="middle" class="ops-tick">'+esc(d.label)+'</text>';
    });
    return out+'</svg>';
  }
  // A single line with a dot and hover target at each day.
  function line(points,H=130){
    const vals=points.map(p=>p.value),lo=Math.min(0,...vals),hi=Math.max(1,...vals),t=ticks(hi-lo).map(v=>v+lo),top=t.at(-1);
    const iw=W-PAD.l-PAD.r,ih=H-PAD.t-PAD.b,y=v=>PAD.t+ih-(v-lo)/(top-lo||1)*ih,x=i=>PAD.l+(points.length<2?iw/2:i*iw/(points.length-1));
    let out='<svg viewBox="0 0 '+W+' '+H+'" class="ops-svg" role="img" aria-hidden="true">';
    for(const v of t)out+='<line x1="'+PAD.l+'" x2="'+(W-PAD.r)+'" y1="'+y(v)+'" y2="'+y(v)+'" stroke="'+(v===lo?AXIS:GRID)+'" stroke-width="1"/><text x="'+(PAD.l-5)+'" y="'+(y(v)+3.5)+'" text-anchor="end" class="ops-tick">'+short(v)+'</text>';
    out+='<polyline fill="none" stroke="'+IN+'" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="'+points.map((p,i)=>x(i)+','+y(p.value)).join(' ')+'"/>';
    points.forEach((p,i)=>{
      out+='<circle cx="'+x(i)+'" cy="'+y(p.value)+'" r="4" fill="'+IN+'" stroke="#5b390c" stroke-width="2"/>'+
        '<rect x="'+(x(i)-iw/points.length/2)+'" y="'+PAD.t+'" width="'+(iw/points.length)+'" height="'+ih+'" fill="transparent" data-tip="'+esc(p.tip)+'" style="pointer-events:all"/>'+
        '<text x="'+x(i)+'" y="'+(H-6)+'" text-anchor="middle" class="ops-tick">'+esc(p.label)+'</text>';
    });
    const last=points.at(-1);
    out+='<text x="'+Math.min(W-PAD.r,x(points.length-1))+'" y="'+Math.max(10,y(last.value)-9)+'" text-anchor="end" class="ops-label">'+short(last.value)+'</text>';
    return out+'</svg>';
  }
  // Horizontal bars from a zero line. Negative values go left in the "out" color.
  function horizontal(rows,{diverging=false}={}){
    const rowH=22,H=rows.length*rowH+6,labelW=104,valueW=52;
    const min=diverging?Math.min(0,...rows.map(r=>r.value)):0,max=Math.max(0,...rows.map(r=>r.value));
    const span=(max-min)||1,iw=W-labelW-valueW-6,x=v=>labelW+(v-min)/span*iw,zero=x(0);
    let out='<svg viewBox="0 0 '+W+' '+H+'" class="ops-svg" role="img" aria-hidden="true">';
    rows.forEach((r,i)=>{
      const yy=4+i*rowH,h=14,x0=Math.min(zero,x(r.value)),w=Math.abs(x(r.value)-zero),fill=r.value<0?OUT:IN;
      out+='<text x="'+(labelW-6)+'" y="'+(yy+11)+'" text-anchor="end" class="ops-tick ops-row">'+esc(r.label)+'</text>';
      if(w>0){
        const rr=Math.min(4,w,h/2),right=r.value>=0;
        const d=right?'M'+x0+','+yy+'H'+(x0+w-rr)+'Q'+(x0+w)+','+yy+' '+(x0+w)+','+(yy+rr)+'V'+(yy+h-rr)+'Q'+(x0+w)+','+(yy+h)+' '+(x0+w-rr)+','+(yy+h)+'H'+x0+'Z'
          :'M'+(x0+w)+','+yy+'H'+(x0+rr)+'Q'+x0+','+yy+' '+x0+','+(yy+rr)+'V'+(yy+h-rr)+'Q'+x0+','+(yy+h)+' '+(x0+rr)+','+(yy+h)+'H'+(x0+w)+'Z';
        out+='<path d="'+d+'" fill="'+fill+'"/>';
      }
      out+='<text x="'+(W-2)+'" y="'+(yy+11)+'" text-anchor="end" class="ops-label">'+short(r.value)+'</text>';
      out+='<rect x="0" y="'+(yy-3)+'" width="'+W+'" height="'+rowH+'" fill="transparent" data-tip="'+esc(r.tip)+'" style="pointer-events:all"/>';
    });
    out+='<line x1="'+zero+'" x2="'+zero+'" y1="0" y2="'+H+'" stroke="'+AXIS+'" stroke-width="1"/>';
    return out+'</svg>';
  }

  function daily(G){
    const s=G.s,money=G.money,days=(s.finished||[]).slice(0,7).reverse().map(d=>({...d,label:'D'+d.day}));
    if(!days.length)return empty('Money in and out','Last 7 closed days','Your first chart appears when today closes at 6 PM.')+
      empty('Golfers per day','Last 7 closed days','Visits per day show up after the first day closes.')+
      empty('Club funds','At each day’s close','Your cash trend starts after the first day closes.');
    const money7=grouped(days,[
      {color:IN,value:d=>Math.max(0,d.income),tip:d=>'Day '+d.day+' · Money in '+money(d.income)+' · Net '+money(d.income-d.expenses)},
      {color:OUT,value:d=>Math.max(0,d.expenses),tip:d=>'Day '+d.day+' · Money out '+money(d.expenses)+' · Net '+money(d.income-d.expenses)}]);
    const totIn=days.reduce((a,d)=>a+d.income,0),totOut=days.reduce((a,d)=>a+d.expenses,0);
    const best=days.reduce((a,d)=>d.income-d.expenses>a.income-a.expenses?d:a);
    const golfers=grouped(days,[{color:IN,value:d=>d.visits||0,tip:d=>'Day '+d.day+' · '+(d.visits||0)+' visits · '+(d.rounds||0)+' full rounds'}],130,v=>String(Math.round(v)));
    const cashDays=days.filter(d=>Number.isFinite(d.cash));
    const funds=cashDays.length?frame('Club funds','At each day’s close',line(cashDays.map(d=>({value:d.cash,label:d.label,tip:'Day '+d.day+' closed with '+money(d.cash)+' in the bank'}))),
      'Club funds at close: '+cashDays.map(d=>'day '+d.day+' '+money(d.cash)).join(', ')+'.'):empty('Club funds','At each day’s close','Your cash trend starts with the next day close.');
    return frame('Money in and out','Last '+days.length+' closed day'+(days.length===1?'':'s')+' · net '+money(totIn-totOut),money7,
      'Money in and out by day: '+days.map(d=>'day '+d.day+' in '+money(d.income)+', out '+money(d.expenses)).join('; ')+'. Best day was day '+best.day+'.',
      legendRow([[IN,'Money in'],[OUT,'Money out']]))+
      frame('Golfers per day','Last '+days.length+' closed day'+(days.length===1?'':'s'),golfers,
      'Visits by day: '+days.map(d=>'day '+d.day+' '+(d.visits||0)).join(', ')+'.')+funds;
  }
  function today(G){
    const B=G.club,money=G.money,rows=Object.entries(B.receiptNames).map(([k])=>({label:B.receiptLabel?B.receiptLabel(k):B.receiptNames[k],value:B.book.today[k]||0}))
      .filter(r=>r.value>0).sort((a,b)=>b.value-a.value);
    if(!rows.length)return empty('Where today’s money came from','So far today','Takings show up here as golfers pay.');
    const top=rows.slice(0,7),rest=rows.slice(7).reduce((a,r)=>a+r.value,0);
    if(rest>0)top.push({label:'Everything else',value:rest});
    const total=rows.reduce((a,r)=>a+r.value,0);
    top.forEach(r=>r.tip=r.label+' · '+money(r.value)+' · '+Math.round(r.value/total*100)+'% of today');
    return frame('Where today’s money came from','So far today · '+money(total),horizontal(top),
      'Today so far: '+top.map(r=>r.label+' '+money(r.value)).join(', ')+'.');
  }
  function businesses(G){
    const B=G.club,money=G.money,rows=Object.entries(B.outlets).filter(([id])=>B.book.outlets[id].owned)
      .map(([id,cfg])=>({label:B.outletName?B.outletName(id):cfg.name,value:Math.round(B.netToDate(id))})).sort((a,b)=>b.value-a.value);
    if(!rows.length)return empty('Your businesses','Lifetime profit or loss',B.outletOpen('shop')?'Open a business below and its profit or loss will show up here.':'Your first business can open at five holes.');
    rows.forEach(r=>r.tip=r.label+' · '+(r.value>=0?'up ':'down ')+money(Math.abs(r.value))+' after fit-out, supplies and staffing');
    const paid=rows.filter(r=>r.value>=0).length;
    return frame('Your businesses','Lifetime profit or loss · '+paid+' of '+rows.length+' paid off',horizontal(rows,{diverging:true}),
      'Lifetime net by business: '+rows.map(r=>r.label+' '+money(r.value)).join(', ')+'.',legendRow([[IN,'Profit'],[OUT,'Still paying off']]));
  }
  function render(G){
    return '<section class="ops-charts" aria-label="Club charts"><div class="ops-chart-grid"><div id="ops-daily" class="ops-chart-set">'+daily(G)+'</div>'+
      '<div id="ops-today">'+today(G)+'</div><div id="ops-business">'+businesses(G)+'</div></div><div class="ops-tip" role="tooltip" hidden></div></section>';
  }
  function update(G,root){
    for(const [id,fn] of [['ops-daily',daily],['ops-today',today],['ops-business',businesses]]){
      const box=root.querySelector('#'+id);if(!box)continue;
      const html=fn(G);if(box.dataset.html!==html){box.innerHTML=html;box.dataset.html=html}
    }
    const host=root.querySelector('.ops-charts');
    if(host&&!host.dataset.tips){
      host.dataset.tips='1';const tip=host.querySelector('.ops-tip');
      const show=e=>{
        const t=e.target.closest?.('[data-tip]');
        if(!t){tip.hidden=true;return}
        tip.textContent=t.dataset.tip;tip.hidden=false;
        const box=host.getBoundingClientRect(),px=(e.touches?.[0]||e).clientX-box.left,py=(e.touches?.[0]||e).clientY-box.top;
        tip.style.left=Math.max(4,Math.min(box.width-tip.offsetWidth-4,px-tip.offsetWidth/2))+'px';tip.style.top=Math.max(0,py-tip.offsetHeight-12)+'px';
      };
      host.addEventListener('pointermove',show);host.addEventListener('pointerdown',show);host.addEventListener('pointerleave',()=>tip.hidden=true);
    }
  }
  window.FairOpsCharts=Object.freeze({render,update});
})();
