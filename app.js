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
const stockSymbols={
 "삼성전자": "KRX:005930",
 "SK하이닉스": "KRX:000660",
 "주성엔지니어링": "KRX:036930",
 "서진시스템": "KRX:178320",
 "HPSP": "KRX:403870",
 "한미반도체": "KRX:042700",
 "가온칩스": "KRX:399720",
 "에이직랜드": "KRX:445090",
 "켐트로닉스": "KRX:089010",
 "동진쎄미켐": "KRX:005290",
 "HD현대일렉트릭": "KRX:267260",
 "LS ELECTRIC": "KRX:010120",
 "산일전기": "KRX:062040",
 "셀트리온": "KRX:068270",
 "삼성바이오로직스": "KRX:207940",
 "알테오젠": "KRX:196170",
 "보로노이": "KRX:310210",
 "SK바이오팜": "KRX:326030",
 "레인보우로보틱스": "KRX:277810",
 "현대모비스": "KRX:012330",
 "두산로보틱스": "KRX:454910",
 "로보스타": "KRX:090360",
 "로보티즈": "KRX:108490",
 "휴림로봇": "KRX:090710",
 "LG에너지솔루션": "KRX:373220",
 "에코프로비엠": "KRX:247540",
 "에코프로": "KRX:086520",
 "삼성SDI": "KRX:006400",
 "이수스페셜티케미컬": "KRX:457190",
 "POSCO홀딩스": "KRX:005490",
 "포스코퓨처엠": "KRX:003670",
 "필에너지": "KRX:378340",
 "NAVER": "KRX:035420",
 "삼성에스디에스": "KRX:018260",
 "카카오": "KRX:035720",
 "이스트소프트": "KRX:047560",
 "셀바스AI": "KRX:108860",
 "한전기술": "KRX:052690",
 "우리기술": "KRX:032820",
 "우진엔텍": "KRX:457550",
 "신한지주": "KRX:055550",
 "우리금융지주": "KRX:316140",
 "삼성생명": "KRX:032830",
 "카카오뱅크": "KRX:323410",
 "삼성증권": "KRX:016360",
 "현대차": "KRX:005380",
 "삼성중공업": "KRX:010140",
 "LIG디펜스앤에어로스페이스": "KRX:079550",
 "아이쓰리시스템": "KRX:214430",
 "한화비전": "KRX:489790",
 "현대건설": "KRX:000720",
 "GS건설": "KRX:006360",
 "전진건설로봇": "KRX:079900",
 "한화솔루션": "KRX:009830",
 "HD현대에너지솔루션": "KRX:322000",
 "OCI홀딩스": "KRX:010060",
 "씨에스윈드": "KRX:112610",
 "알파벳 A": "NASDAQ:GOOGL",
 "모더나": "NASDAQ:MRNA",
 "스페이스X": "NASDAQ:SPCX",
 "앤트로픽": "NASDAQ:ANT",
 "앨버말": "NYSE:ALB",
 "리튬아메리카스": "NYSE:LAC",
 "오라클": "NYSE:ORCL",
 "샌디스크": "NASDAQ:SNDK",
 "Direxion MSCI 한국 3X ETF": "AMEX:KORU",
 "엔비디아": "NASDAQ:NVDA",
 "인텔": "NASDAQ:INTC",
 "AMD": "NASDAQ:AMD",
 "테슬라": "NASDAQ:TSLA",
 "메타": "NASDAQ:META",
 "화이자": "NYSE:PFE",
 "코카콜라": "NYSE:KO",
 "펩시코": "NASDAQ:PEP",
 "존슨앤드존슨": "NYSE:JNJ",
 "머크": "NYSE:MRK",
 "마이크로소프트": "NASDAQ:MSFT",
 "브로드컴": "NASDAQ:AVGO",
 "아이온큐": "NYSE:IONQ",
 "리게티 컴퓨팅": "NASDAQ:RGTI"
};
const kosdaqCodes=new Set('036930 196170 277810 108490 247540 086520 178320 403870 399720 445090 089010 005290 310210 090360 090710 378340 047560 108860 032820 457550 214430'.split(' '));
const benchmarks=[['코스피','KRX:KOSPI'],['코스닥','KRX:KOSDAQ'],['나스닥','NASDAQ:IXIC']];
const periods=[['1','1분봉'],['D','일봉'],['W','주봉'],['M','월봉']];
function chartUrl(symbol,interval){return 'https://kr.tradingview.com/chart/?symbol='+encodeURIComponent(symbol)+'&interval='+interval}
const symbolNames=new Map([...benchmarks,...Object.entries(stockSymbols)].map(([name,symbol])=>[symbol,name]));
function observationChart(symbol){
  const name=symbolNames.get(symbol);
  const points=[...new Map([...(window.bhObservations?.[name]||[]),...(snapshot?.observations?.[name]||[])])].sort((a,b)=>a[0]-b[0]).slice(-60);
  if(points.length<2)return '';
  const prices=points.map(p=>p[1]),lo=Math.min(...prices),hi=Math.max(...prices);
  const x=t=>5+238*(t-points[0][0])/(points.at(-1)[0]-points[0][0]||1);
  const y=p=>hi===lo?54:10+80*(hi-p)/(hi-lo);
  const line=points.map(([t,p])=>x(t)+','+y(p)).join(' ');
  const when=t=>time(new Date(t*1000),{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  return '<div class="cached-chart"><span>수집 관측가 · '+points.length+'개 · 비정기 간격</span><svg viewBox="0 0 312 108" aria-label="실제 수집 가격 추이"><polyline points="'+line+'" fill="none" stroke="#6be5c1" stroke-width="2"/>'+[lo,hi].filter((n,i)=>!i||n!==lo).map(p=>'<text x="247" y="'+(y(p)+3)+'">'+esc(p.toLocaleString('ko-KR'))+'</text>').join('')+'</svg><span>'+esc(when(points[0][0]))+' – '+esc(when(points.at(-1)[0]))+' KST</span></div>';
}
function mountChart(host,symbol,interval,live=false){
  host.dataset.symbol=symbol;host.dataset.interval=interval;
  host.dataset.mode=live?'live':'saved';
  const cached=savedCandles(host)||observationChart(symbol);
  if(!live && cached){
    host.innerHTML=cached;
    const button=document.createElement('button');
    button.className='chart-switch';button.textContent='라이브 차트 열기';
    button.onclick=()=>mountChart(host,symbol,interval,true);
    host.append(button);return;
  }
  if(cached){
    const button=document.createElement('button');button.className='chart-switch';button.textContent='저장 차트';
    button.onclick=()=>mountChart(host,symbol,interval);
    mountExternal(host,symbol,interval);host.append(button);
  }else{mountExternal(host,symbol,interval)}
}
function mountExternal(host,symbol,interval){
  const shell=document.createElement('div');
  shell.className='tradingview-widget-container';
  const canvas=document.createElement('div');
  canvas.className='tradingview-widget-container__widget';
  shell.append(canvas);
  const status=document.createElement('small');
  status.textContent='차트 연결 중…';
  host.replaceChildren(status,shell);
  const loader=document.createElement('script');
  loader.async=true;
  loader.src='https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
  loader.textContent=JSON.stringify({autosize:true,symbol,interval,timezone:'Asia/Seoul',theme:'dark',style:'1',locale:'kr',allow_symbol_change:false,hide_top_toolbar:true,hide_side_toolbar:true,calendar:false,withdateranges:false,save_image:false,support_host:'https://www.tradingview.com'});
  const unavailable=()=>{status.textContent='차트 연결 대기 · 원문에서 확인'};
  function fallback(){
    if(!shell.isConnected)return;
    const cached=savedCandles(host)||observationChart(symbol);
    if(cached){mountChart(host,symbol,interval)}else{unavailable()}
  }
  loader.onerror=fallback;
  shell.append(loader);
  setTimeout(()=>{if(!shell.querySelector('iframe'))fallback()},10000);
}
function savedCandles(host){
  const name=symbolNames.get(host.dataset.symbol);
  if(!name||!snapshot)return '';
  const interval=host.dataset.interval;
  const cached=snapshot.chartHistory?.[name]?.[interval];
  const row=snapshot.rows.find(item=>item.name===name);
  const daily=row?.candles||[];
  let bars=cached?.bars;
  let derived=false;
  if(!bars?.length && interval==='D')bars=daily;
  if(!bars?.length && ['W','M'].includes(interval) && daily.length){
    const groups=new Map();
    for(const [stamp,o,h,l,c] of daily){
      const day=String(stamp).slice(0,10),date=new Date(day+'T00:00:00Z');
      if(!Number.isFinite(+date))continue;
      date.setUTCDate(date.getUTCDate()-(date.getUTCDay()+6)%7);
      const key=interval==='M'?day.slice(0,7):date.toISOString().slice(0,10);
      const prev=groups.get(key);
      groups.set(key,prev?[day,prev[1],Math.max(h,prev[2]),Math.min(l,prev[3]),c]:[day,o,h,l,c]);
    }
    bars=[...groups.values()];derived=true;
  }
  if(!bars?.length)return '';
  const points=bars.slice(-44);
  const low=Math.min(...points.map(b=>b[3])),high=Math.max(...points.map(b=>b[2]));
  const y=n=>14+110*(high-n)/(high-low||1);
  const fmt=n=>Number(n).toLocaleString('ko-KR',{maximumFractionDigits:1});
  const tick=t=>typeof t==='number'?time(new Date(t*1000),interval==='1'?{hour:'2-digit',minute:'2-digit'}:{month:'2-digit',day:'2-digit'}):String(t).slice(0,10);
  const sticks=points.map((bar,i)=>{
    const x=4+i*220/points.length,color=bar[4]>=bar[1]?'#ff8095':'#77baff';
    return '<g fill="'+color+'" stroke="'+color+'"><title>'+esc(tick(bar[0])+' · 시 '+fmt(bar[1])+' 고 '+fmt(bar[2])+' 저 '+fmt(bar[3])+' 종 '+fmt(bar[4]))+'</title><path d="M'+x+' '+y(bar[2])+'V'+y(bar[3])+'"/><rect x="'+(x-1.6)+'" y="'+Math.min(y(bar[1]),y(bar[4]))+'" width="3.2" height="'+Math.max(1,Math.abs(y(bar[1])-y(bar[4])))+'"/></g>';
  }).join('');
  return '<div class="cached-chart"><span>저장 시세 '+(derived?'· 일봉 집계(부분기간 포함) ':'')+'· '+esc(tick(points.at(-1)[0]))+'</span><svg viewBox="0 0 280 145" role="img" aria-label="저장된 캔들 차트">'+[high,(high+low)/2,low].map(n=>'<path d="M0 '+y(n)+'h222" stroke="#32455e"/><text x="226" y="'+(y(n)+3)+'">'+esc(fmt(n))+'</text>').join('')+sticks+'<text x="2" y="141">'+esc(tick(points[0][0]))+'</text><text x="162" y="141">'+esc(tick(points.at(-1)[0]))+'</text></svg></div>';
}
function buildCharts(){
  const matrix=$('matrix');
  const observer='IntersectionObserver' in window ? new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){
      observer.unobserve(entry.target);
      mountChart(entry.target,entry.target.dataset.symbol,entry.target.dataset.interval);
    }
  },{rootMargin:'260px'}):null;
  benchmarks.forEach(([name,symbol],i)=>{
    const line=document.createElement('section');
    line.className='chart-line';line.id='benchmark-'+i;
    const heading=document.createElement('h3');heading.textContent=name;
    const grid=document.createElement('div');grid.className='chart-grid';
    line.append(heading,grid);matrix.append(line);
    for(const [interval,label] of periods){
      const pane=document.createElement('div');pane.className='chart-pane';
      pane.innerHTML='<div class="chart-top"><b>'+label+'</b><a target="_blank" rel="noopener" href="'+esc(chartUrl(symbol,interval))+'">TradingView ↗</a></div><div class="chart-host"></div>';
      grid.append(pane);
      const host=pane.lastElementChild;
      host.dataset.symbol=symbol;host.dataset.interval=interval;
      if(savedCandles(host)||observationChart(symbol))mountChart(host,symbol,interval);
      else if(observer)observer.observe(host);else mountChart(host,symbol,interval);
    }
  });
}
function bindStockCharts(){
  const dialog=$('stock-dialog');let selected;
  function show(interval){
    $('periods').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.interval===interval)));
    $('stock-link').href=chartUrl(selected,interval);
    mountChart($('stock-host'),selected,interval);
  }
  $('periods').innerHTML=periods.map(([id,label])=>'<button data-interval="'+id+'">'+label+'</button>').join('');
  $('periods').onclick=e=>{if(e.target.dataset.interval)show(e.target.dataset.interval)};
  for(const id of ['kr-groups','us-stocks'])$(id).onclick=e=>{
    const button=e.target.closest('button[data-stock]');if(!button)return;
    const row=snapshot?.rows.find(r=>r.name===button.dataset.stock);
    selected=stockSymbols[button.dataset.stock];if(!row||!selected)return;
    $('stock-heading').textContent=row.name+' · '+selected;
    $('stock-meta').innerHTML=price(row)+' '+pct(row)+quoteMeta(row);
    dialog.showModal();show('D');
  };
  $('close-chart').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>$('stock-host').replaceChildren());
}

function indexCard(row) {
  const i=benchmarks.findIndex(([name])=>name===row.name);
  const title=i<0?esc(row.name):'<a href="#benchmark-'+i+'">'+esc(row.name)+'</a>';
  return '<article class="index"><h3>'+title+'</h3><div class="tick num"><span class="big">'+price(row)+'</span>'+pct(row)+'</div>'+quoteMeta(row)+'</article>';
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
      group.rows.map(row=>{
        const isKosdaq=row.exchange?row.exchange==='KOSDAQ':kosdaqCodes.has(stockSymbols[row.name]?.split(':')[1]);
        return '<button class="stock-row'+(isKosdaq?' kosdaq':'')+'" data-stock="'+esc(row.name)+'" aria-label="'+esc(row.name+(isKosdaq?' 코스닥':'')+' 차트 열기')+'"><b>'+esc(row.name)+'</b><span>'+price(row)+'</span>'+pct(row)+'</button>';
      }).join('')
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
 $('us-groups').innerHTML=rows.filter(r=>r.group.includes('원자재')).map(r=>'<details><summary><b>'+esc(r.name)+'</b><strong>'+price(r)+'</strong>'+pct(r)+'</summary>'+quoteMeta(r)+'</details>').join('');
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
  document.querySelectorAll?.('.chart-host[data-mode="saved"]').forEach(host=>mountChart(host,host.dataset.symbol,host.dataset.interval));
}
async function latestSnapshot(manual) {
  if (manual) {
    try {
      const response = await fetch('https://api.github.com/repos/fntlvj08-boop/market-terminal/contents/market.json?ref=main', {
        headers: {Accept: 'application/vnd.github.raw+json'}, cache: 'no-store', signal: AbortSignal.timeout(6000)
      });
      if (response.ok) {
        const data = await response.json();
        if (instant(data.at) && data.rows?.length && Array.isArray(data.news?.kr) && Array.isArray(data.news?.us)) return data;
      }
    } catch {}
  }
  const url=window.previewOnly?'https://raw.githubusercontent.com/fntlvj08-boop/market-terminal/main/market.json':'./market.json';
  const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('snapshot unavailable');
  return response.json();
}
function update(manual=false) {
  if (pending) return pending;
  pending=(async()=>{
    try {
      const received=await latestSnapshot(manual);
      const prior=snapshot;
      accept(received);
      if(!window.previewOnly){try{localStorage.setItem(storageKey,JSON.stringify(snapshot))}catch{}}
      return {prior, latest:snapshot, older:instant(received.at)<instant(snapshot.at)};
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
  if(location.protocol==='https:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
}

if(typeof document.createElement==='function'){buildCharts();bindStockCharts()}

async function refreshAll(){
  const button=$('refresh'), status=$('batch-status');
  if(button.disabled)return;
  button.disabled=true;button.textContent='전체 확인 중…';
  status.textContent='최근 수집본을 조회하고 있습니다.';
  try{
    if(pending)await pending;
    const result=await update(true);
    if(!result){status.textContent=snapshot?'연결 실패 · 마지막 정상 데이터 유지':'연결 실패 · 저장된 데이터 없음';return}
    const {prior,latest,older}=result;
    const prices=new Map((prior?.rows||[]).map(row=>[row.section+'|'+row.name,row.price]));
    const changed=latest.rows.filter(row=>Number.isFinite(row.price)&&!row.stale&&prices.has(row.section+'|'+row.name)&&prices.get(row.section+'|'+row.name)!==row.price).length;
    const stale=latest.rows.filter(row=>row.stale||!Number.isFinite(row.price)).length;
    const label=older?'이전 응답 · 최신 저장본 유지':prior?.at===latest.at?'새 수집본 없음':'수집본 반영';
    const checked=time(new Date(),{hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
    status.textContent=checked+' KST 확인 · '+label+' · '+latest.rows.length+'개 시세'+(prior?' 중 가격 변경 '+changed+'개':'')+(stale?' · 미수신/이전값 '+stale+'개':'')+' · 뉴스 '+(latest.news.kr.length+latest.news.us.length)+'건';
  }finally{button.disabled=false;button.textContent='최근 수집본 불러오기'}
}
$('refresh').onclick=refreshAll;
$('refresh').textContent='최근 수집본 불러오기';
if(typeof document.createElement==='function'){
  const trigger=document.createElement('a');
  trigger.textContent='새 시세 수집 실행 ↗';
  trigger.href='https://github.com/fntlvj08-boop/market-terminal/actions/workflows/refresh.yml';
  trigger.target='_blank';
  trigger.rel='noopener noreferrer';
  trigger.style.marginInlineStart='0.8em';
  trigger.onclick=()=>{ $('batch-status').textContent='GitHub에서 Run workflow를 눌러 수집을 시작하세요. 완료 후 최근 수집본을 불러오세요.'; };
  $('refresh').after(trigger);
}
