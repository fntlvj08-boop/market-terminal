const $=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const time=(d,opt)=>new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',...opt}).format(d);
function clock(){const now=new Date();$('clock').textContent=time(now,{hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})+' KST';$('day').textContent=time(now,{year:'numeric',month:'long',day:'numeric',weekday:'short'})}
clock();setInterval(clock,1000);
function candle(rows){
 if(!rows?.length)return '<small>일봉 미수신</small>';
 const lo=Math.min(...rows.map(r=>r[3])),hi=Math.max(...rows.map(r=>r[2])),y=v=>5+57*(hi-v)/(hi-lo||1);
 return '<svg class="mini" viewBox="0 0 240 68" preserveAspectRatio="none" role="img" aria-label="최근 '+rows.length+'거래일 캔들차트">'+[16,36,56].map(n=>'<path d="M0 '+n+'h240" stroke="#314457"/>').join('')+rows.map((r,i)=>{const x=(i+.5)*240/rows.length,c=r[4]>=r[1]?'#ff929e':'#80baff';return '<g fill="'+c+'" stroke="'+c+'"><title>'+esc(r[0])+' · '+r.slice(1).join(' / ')+'</title><path d="M'+x+' '+y(r[2])+'V'+y(r[3])+'"/><rect x="'+(x-2.4)+'" y="'+Math.min(y(r[1]),y(r[4]))+'" width="4.8" height="'+Math.max(1,Math.abs(y(r[1])-y(r[4])))+'"/></g>'}).join('')+'</svg>';
}
function price(r){return r.price==null?'—':r.price.toLocaleString('ko-KR',{maximumFractionDigits:2})+(r.unit?' '+esc(r.unit):'')}
function pct(r){return '<span class="pct '+(r.pct>0?'up':r.pct<0?'down':'')+'">'+(r.pct==null?'미수신':(r.pct>0?'+':'')+r.pct.toFixed(2)+'%')+'</span>'}
const storageKey = 'bh-market-snapshot-6.1';
const dateOptions = {month:'2-digit',day:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'};
function instant(value) {
  return typeof value === 'string' && /(?:Z|[+-]\d\d:\d\d)$/i.test(value) ? Date.parse(value) : NaN;
}
function quoteMeta(row) {
  const stamp = instant(row.date);
  const minutes = Math.floor((Date.now()-stamp)/60000);
  const age = minutes >= 1440 ? Math.floor(minutes/1440)+'일 전' : minutes >= 0 ? minutes+'분 전' : '';
  const label = Number.isFinite(stamp) ? time(new Date(stamp),dateOptions)+' KST · '+age : '원본 시각 미제공';
  return '<small class="quote-meta">'+esc([row.stale?'조회 실패 · 마지막 정상값':'',row.source,row.tradeDay, label].filter(Boolean).join(' · '))+'</small>';
}
function completedIndex(row, at) {
  const nyFormatter=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const ny=nyFormatter.format(new Date(at));
  const quoteNY=Number.isFinite(instant(row.date))?nyFormatter.format(new Date(row.date)):'';
  const today=ny.slice(0,10);
  const closed=quoteNY.slice(0,10)===today && quoteNY.slice(11,16)>='16:00';
  const bars=(row.candles||[]).filter(b=>{
    const day=String(b[0]).slice(0,10);
    return day<today || (day===today && closed);
  });
  const last=bars.at(-1), prev=bars.at(-2);
  if(!last)return {...row,price:null,pct:null,date:null,candles:[]};
  const day=String(last[0]).slice(0,10);
  const matching=String(row.date||'').slice(0,10)===day && Math.abs(last[4]-row.price)<0.005;
  return {...row,price:last[4],pct:prev?.[4]?(last[4]/prev[4]-1)*100:null,tradeDay:'미국 거래일 '+day,
    date:Number.isFinite(instant(last[0]))?last[0]:matching?row.date:null,source:row.candleSource||row.source,candles:bars};
}
function indexCard(row) {
  return '<article class="index"><h3>'+esc(row.name)+'</h3><div class="tick num"><span class="big">'+price(row)+'</span>'+pct(row)+'</div>'+quoteMeta(row)+candle(row.candles)+'</article>';
}
function sectorGrid(rows) {
  const groups = Array.from(new Set(rows.map(row=>row.group)), (name, index) => ({
    name, index, rows:rows.filter(row=>row.group===name)
  }));
  // Keep each sector together and balance the heights of three independent lists.
  const height = list => list.reduce((sum,group)=>sum+1+group.rows.length,0);
  let columns=[groups], best=Infinity;
  for(let left=1;left<groups.length-1;left++){
    for(let right=left+1;right<groups.length;right++){
      const lists=[groups.slice(0,left),groups.slice(left,right),groups.slice(right)];
      const heights=lists.map(height);
      const spread=Math.max(...heights)-Math.min(...heights);
      if(spread<best){best=spread;columns=lists}
    }
  }
  if(groups.length===2)columns=groups.map(group=>[group]);
  return columns.map(list=>'<div class="tape"><div class="tape-label"><span>종목</span><span>현재가</span><span>등락률</span></div>'+
    list.map(group=>'<h4 class="band tone-'+group.index%5+'">'+esc(group.name)+'</h4>'+
      group.rows.map(row=>'<details class="ticker"><summary><b>'+esc(row.name)+'</b><span>'+price(row)+'</span>'+pct(row)+'</summary>'+quoteMeta(row)+'</details>').join('')
    ).join('')+'</div>').join('');
}
function render(s){
 for(const region of ['kr','us']){
 const rows=s.rows.filter(r=>r.section===region);
 const indices=rows.filter(r=>r.group==='지수');
 const futures=indices.filter(r=>r.name.includes('선물'));
 $(region+'-index').innerHTML=indices.filter(r=>!futures.includes(r)).map(r=>indexCard(region==='us'?completedIndex(r,r.stale?(r.lastGoodAt||r.date||s.at):s.at):r)).join('');
 if(region==='us')$('futures').innerHTML=futures.map(indexCard).join('');
 if(region==='kr'){
   $('kr-groups').innerHTML=sectorGrid(rows.filter(r=>r.group!=='지수'));
   continue;
 }
 const stocks=rows.filter(r=>r.group!=='지수' && !r.group.includes('원자재'));
 $('us-stocks').innerHTML=sectorGrid(stocks);
 const groups=[...new Set(rows.filter(r=>r.group.includes('원자재')).map(r=>r.group))];if(region==='us' && groups.length)groups.unshift(groups.pop());
 $(region+'-groups').innerHTML=groups.map(g=>'<article><h3>'+esc(g)+'</h3>'+rows.filter(r=>r.group===g).map(r=>{const meta=[r.source,r.date,r.stale?'이전 수집값':''].filter(Boolean).join(' · ')||'제공처에서 수신 대기';return '<details><summary class="row num"><b>'+esc(r.name)+'</b><span>'+price(r)+'</span>'+pct(r)+'</summary><small class="meta">'+esc(meta)+(r.name==='공포·탐욕지수'?' · <a href="https://www.cnn.com/markets/fear-and-greed" target="_blank" rel="noopener">CNN 원문 ↗</a>':'')+'</small></details>'+quoteMeta(r)}).join('')+'</article>').join('');
 }
 $('articles').innerHTML=['kr','us'].map(k=>'<article><h3>'+(k==='kr'?'국내 주요뉴스':'해외 주요뉴스 · 한글 요약')+'</h3>'+s.news[k].map(n=>'<a target="_blank" rel="noopener" href="'+esc(n.url)+'"><small>'+esc(n.source)+' · '+esc(/^\d{14}$/.test(n.date)?n.date.slice(4,6)+'.'+n.date.slice(6,8)+' '+n.date.slice(8,10)+':'+n.date.slice(10,12):time(new Date(n.date),{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}))+'</small><p>'+esc(n.title||n.summary)+'</p>'+(n.title?'<small>'+esc(n.summary)+'</small>':'')+'</a>').join('')+'</article>').join('');
 $('asof').textContent='수집 '+time(new Date(s.at),{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+' KST · 15분 예약 수집';
}

let snapshot, pending;
function accept(next) {
  if (!Number.isFinite(instant(next.at)) || !Array.isArray(next.rows) || !next.rows.length || !Array.isArray(next.news?.kr) || !Array.isArray(next.news?.us)) throw Error('invalid snapshot');
  if (snapshot && instant(next.at)<instant(snapshot.at)) return;
  const known=new Map((snapshot?.rows||[]).map(r=>[r.section+'|'+r.name,r]));
  const rows=next.rows.map(r=>{
    const old=known.get(r.section+'|'+r.name);
    return !Number.isFinite(r.price) && Number.isFinite(old?.price) ? {...old,stale:true,lastGoodAt:old.lastGoodAt||snapshot.at} : r;
  });
  const merged={...next,rows};
  render(merged);
  snapshot=merged;
}
function update() {
  if (pending) return pending;
  pending=(async()=>{
    try {
      const res=await fetch('./market.json',{cache:'no-store',signal:AbortSignal.timeout(15000)});
      if(!res.ok)throw Error('snapshot unavailable');
      accept(await res.json());
      try{localStorage.setItem(storageKey,JSON.stringify(snapshot))}catch{}
    }catch {
      if(snapshot)render(snapshot);
      $('asof').textContent=snapshot?'조회 실패 · 마지막 정상 수집 '+time(new Date(snapshot.at),dateOptions)+' KST':'조회 실패 · 저장된 정상값 없음';
    }
  })().finally(()=>{pending=null});
  return pending;
}
if(window.initialMarket)accept(window.initialMarket);
if(!window.previewOnly){
  try{const saved=localStorage.getItem(storageKey);if(saved)accept(JSON.parse(saved))}catch{}
  const visibleRefresh=()=>{if(document.visibilityState==='visible')update()};
  window.addEventListener('pageshow',visibleRefresh);
  window.addEventListener('online',visibleRefresh);
  document.addEventListener('visibilitychange',visibleRefresh);
  setInterval(visibleRefresh,60000);
  visibleRefresh();
  $('refresh').onclick=update;
  if(location.protocol==='https:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
}else{
  $('refresh').textContent='저장본 미리보기';
  $('refresh').disabled=true;
}
