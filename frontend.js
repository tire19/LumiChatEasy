// LumiChat · 간편 채팅 | local presentation for Lumiverse 1.3
// Never sends drafts, edits messages, or changes saved profiles.
// Proxy buttons only invoke the matching live native control on a user's click.
// Only remember the selected palette. Never store receipt contents.
function attachReceiptSkin(ctx,icons='off'){
 const doc=document;
 const themeKey='lumi_chat_easy:receipt:v1';
 let dark=false;
 try{dark=window.localStorage.getItem(themeKey)==='dark'}catch{}
 function paintMode(){
  const b=originalHead.mode;
  root.setAttribute('data-ec-ticket',dark?'dark':'light');
  root.dataset.ecCritters=icons;
  b.title=dark?'영수증을 밝게 보기':'영수증을 어둡게 보기';
  b.setAttribute('aria-label',b.title);
  b.replaceChildren(icon(dark?'sun':'moon'));
 }
 let active=true, root=null, unmount=null, originalHead=null;
 const watch=new MutationObserver(refresh);
 const roots=new MutationObserver(findRoot);
 function clear(){
  if(unmount){unmount();unmount=null}
  if(root&&originalHead){
   originalHead.mode.remove();
   originalHead.node.textContent=originalHead.text;
   if(originalHead.label!=null)root.setAttribute('aria-label',originalHead.label);
   else root.removeAttribute('aria-label');
   root.removeAttribute('data-ec-ticket');delete root.dataset.ecCritters;
   originalHead=null;
  }
 }
 function findRoot(){
  const next=doc.getElementById('mari-token-receipt');
  if(next===root)return;
  watch.disconnect();clear();root=next;
  if(!root)return;
  watch.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  refresh();
 }
 function refresh(){
  if(!root||!active)return;
  if(unmount&&!root.contains(unmount.model)){unmount();unmount=null}
  if(root.hidden)return;
  const head=root.querySelector('.tr-head>span'), body=root.querySelector('.tr-body');
  if(!head||!body||!root.querySelector('.tr-icon-btn[data-act="close"]'))return;
  if(!originalHead){
   if(body.querySelector('.lp-model'))return;
   const mode=makeButton('영수증 테마','',()=>{
    if(!active||!root||originalHead?.mode!==mode)return;
    dark=!dark;paintMode();
    try{window.localStorage.setItem(themeKey,dark?'dark':'light')}catch{}
   },'tr-icon-btn ec-ticket-mode',false);
   originalHead={node:head,text:head.textContent,label:root.getAttribute('aria-label'),mode};
   head.textContent='토큰 영수증';root.setAttribute('aria-label','토큰 영수증');
   head.after(mode);paintMode();
  }
  if(unmount||!body.querySelector(':scope>.tr-total')||body.querySelector('.lp-model'))return;
  try{unmount=decorateOpenReceipt(ctx,body)}catch{/* Incompatible versions keep their own rows. */}
 }
 roots.observe(doc.body,{childList:true});findRoot();
 return {set(on){active=on;if(on)refresh();else clear()},dispose(){watch.disconnect();roots.disconnect();clear();root=null}};
}
// A past answer belongs to its own swipe, never to the currently selected connection.
function receiptTime(message){
 const i=message?.swipe_id??0;
 const v=message?.swipe_dates?.[i]??(i===0?message?.send_date??message?.created_at:null);
 if(typeof v==='number'&&v>0)return v<1e12?v*1000:v;
 return typeof v==='string'&&/^\d{4}-\d\d-\d\dT/.test(v)?Date.parse(v):NaN;
}
function receiptBill(info,usage,raw,shown){
 const provider=info.provider;
 if(!['openrouter','nanogpt'].includes(provider)||!shown.matches||
    shown.title!==provider+' · '+info.model)return null;
 const input=usage.prompt_tokens,output=usage.completion_tokens;
 const count=v=>Number.isSafeInteger(v)&&v>=0;
 if(!count(input)||!count(output)||output!==shown.output||Number(info.requestCount)>1)return null;
 if(raw.prompt_tokens!=null&&raw.prompt_tokens!==input||raw.completion_tokens!=null&&raw.completion_tokens!==output)return null;
 const usd=v=>{
  if(typeof v==='string'&&/^\d+(?:\.\d+)?(?:e-\d+)?$/i.test(v))v=Number(v);
  return Number.isFinite(v)&&v>=0?v:null;
 };
 const currency=String(raw.currency??usage.currency??(provider==='openrouter'?'USD':'')).toUpperCase();
 if(currency!=='USD')return null;
 const paid=usd(raw.cost??usage.cost);
 const tier=String(raw.service_tier??raw.serviceTier??usage.service_tier??info.serviceTier??info.service_tier??'').toLowerCase();
 const byok=raw.is_byok===true||usage.is_byok===true;
 const detail=raw.prompt_tokens_details||raw.input_tokens_details||{};
 const cached=detail.cached_tokens??raw.cache_read_input_tokens??raw.prompt_cache_hit_tokens??0;
 const writes=detail.cache_write_tokens??raw.cache_creation_input_tokens??raw.cache_write_tokens??0;
 const base={paid,byok,tier,confirmed:tier==='flex',name:provider==='openrouter'?'OpenRouter':'NanoGPT'};
 if(byok||!count(cached)||cached>input||!count(writes)||writes>input-cached||
    [detail.audio_tokens,raw.completion_tokens_details?.audio_tokens,raw.num_search_queries,
     raw.server_tool_use?.web_search_requests].some(v=>Number(v)>0))return base;

 // Compare the same token mix, not the gross prompt. The native preset can
 // already include a time-specific offer. For known offers we compare with
 // the post-offer standard price, without ever discounting paid cost again.
 const model=info.model.replace(/^google\//,'');
 const carbon=model==='gemini-4-carbon';
 const flash=model==='gemini-3.8-flash';
 const gemini=carbon||flash;
 const at=shown.at;
 const launch=carbon?Date.UTC(2026,11,1):flash?Date.UTC(2027,0,1):null;
 const promo=gemini&&Number.isFinite(at)&&at<launch;
 let rates=shown.rates;
 if(gemini){
  if(writes>0)return base;
  rates=carbon?[4,.2,0,20]:[1.5,.15,0,7.5];
 }else if(!shown.official||!rates||shown.tiered||!Number.isFinite(at))return base;
 if(!rates.every(v=>v!==null&&Number.isFinite(v)&&v>=0))return base;
 const ordinary=input-cached-writes;
 if(!gemini&&shown.tokens.some((v,i)=>v!==[ordinary,cached,writes,output][i]))return base;
 const parts=[ordinary,cached,writes,output].map((v,i)=>v*rates[i]/1e6);
 const standard=parts.reduce((sum,x)=>sum+x,0);
 if(!(standard>0)||!Number.isFinite(standard)||!rates[0]||!rates[3])return base;
 const near=(a,b)=>Math.abs(a-b)<=Math.min(.00000051,b*.001);
 const current=promo?standard/2:standard;
 const half=paid!=null&&paid>0&&near(paid,current/2);
 const tierUnknown=!tier||tier==='auto';
 const flexRate=gemini&&provider==='openrouter'&&Number.isFinite(at)&&half&&tierUnknown&&
   !Number(raw.discount)&&!Number(raw.cost_details?.discount);
 const flex=base.confirmed||flexRate;
 // Unpriced, non-standard or fixed custom inputs must not fabricate a promotion.
 if(paid===null&&!(gemini&&Number.isFinite(at)&&base.confirmed))return base;
 const amount=paid??current/2;
 const comparison={...base,parts,ordinary,cached,amount,standard,estimated:paid===null};
 if(near(amount,standard))return {...base,parts,ordinary,cached};
 if(amount<=0||amount>=standard||standard-amount<.000001||
    !gemini&&standard-amount<Math.max(.000002,standard*.005))return base;
 const promotional=promo&&(near(amount,current)||(flex&&near(amount,current/2)));
 const percent=100*(standard-amount)/standard;
 const pct=percent.toLocaleString('ko-KR',{maximumFractionDigits:1});
 if(pct==='0'||pct==='100')return base;
 let kind='기준가 대비 절약';
 if(promotional)kind=flex?'기간 할인 + FLEX':'기간 할인';
 else if(flex)kind='FLEX 할인';
 return {...comparison,kind,pct,flexRate,promotional};
}
function decorateOpenReceipt(ctx,body) {
 const doc=body.ownerDocument;
 const title=body.querySelector(':scope>.tr-title'), total=body.querySelector(':scope>.tr-total');
 const usage=[...body.querySelectorAll(':scope>.tr-usage')],summary=body.querySelector(':scope>details>summary');
 const exchange=body.querySelector(':scope>.tr-row:not(.tr-usage):not(.tr-total)');
 const fx=exchange?.nextElementSibling;
 if (!title||!summary||usage.length!==4||total?.children.length!==2||
    usage.some((u,i)=>!u.querySelector('.tr-tokens')||!u.querySelector('b')||!u.firstElementChild?.textContent.includes(['입력','읽기','쓰기','출력'][i])))return;
 const button=doc.querySelector('button[aria-controls="mari-token-receipt"][aria-expanded="true"]');
 const recorded=[...body.querySelectorAll(':scope>.tr-muted')].map(node=>
   node.textContent.match(/^기록된 input: .+? · 메시지 (.+)$/)?.[1]).find(Boolean);
 const activeId=button?.closest('[data-message-id]')?.getAttribute('data-message-id');
 const id=recorded||activeId;
 const findMessage=limit=>ctx.messages.getRecent?.(limit)?.find(m=>m.id===id&&!m.is_user);
 const selected=id?(findMessage(50)??findMessage(200)):null;
 const obj=x=>{try{return (typeof x==='string'?JSON.parse(x):x)||{}}catch{return {}}};
 const extra=obj(selected?.extra);
 const part=name=>obj(Array.isArray(extra[name+'BySwipe'])?extra[name+'BySwipe'][selected?.swipe_id??0]:extra[name]);
 const info=part('generationMetrics'), counts=part('usage'),raw=obj(counts.provider_raw);
 const native=usage.map(u=>({tokens:u.querySelector('.tr-tokens').textContent.trim(),price:u.querySelector('b').textContent.trim()}));
 const currencyText=total.lastElementChild.textContent.trim();
 const fullPrice=x=>x.replace(/^USD\s+/,'$').replace(/^CNY\s+/,'CN¥').replace(/(\.\d\d\d*?)0+$/,'$1');
 const tokText=t=>t.replace(/\s*tok$/,' 토큰');
 const shownOut=Number(native[3].tokens.replace(/[\s,]|tok/g,''));
 const inferred=/화면 정보 기반/.test(body.textContent);
 const modelName=title.textContent;
 const matches=selected&&info.model&&modelName.endsWith(info.model)&&!inferred;
 const isGoogle=matches&&['google','google_vertex'].includes(info.provider)&&modelName.startsWith('google · ');
 const reasoning=isGoogle?counts.total_tokens-counts.prompt_tokens-counts.completion_tokens:
   raw.completion_tokens_details?.reasoning_tokens??raw.output_tokens_details?.reasoning_tokens??raw.reasoning_tokens;
 const known=matches&&Number.isSafeInteger(reasoning)&&reasoning>=0&&
   (isGoogle?reasoning>0&&counts.completion_tokens+reasoning===shownOut:shownOut===counts.completion_tokens&&reasoning<=shownOut);
 const rate=Number(body.querySelector('[name=output]')?.value);
 const currency=native[3].price.match(/^(USD|CNY) /)?.[1];
 const linePrice=v=>currency+' '+v.toFixed(v<.01?6:4);
 const split=isGoogle&&known&&currency&&Number.isFinite(rate)&&rate>=0&&linePrice(shownOut*rate/1e6)===native[3].price;
 const g={model:info.model||'',serviceTier:matches?info.serviceTier:''};
 const fields=['input','read','write','output'];
 const rates=fields.map(k=>{const v=body.querySelector('[name="'+k+'"]')?.value;return v?Number(v):null});
 const bill=receiptBill(info,counts,raw,{matches,title:modelName,output:shownOut,at:receiptTime(selected),
  rates,official:currency==='USD'&&body.textContent.includes('공식 Standard'),
  tiered:!!body.querySelector('.tr-tier'),tokens:native.map(x=>Number(x.tokens.replace(/[\s,]|tok/g,'')))});

 const discounted=bill?.standard!=null;
 const charged=bill?.amount??bill?.paid;
 const showCost=charged!=null;
 const dollars=x=>fullPrice('USD '+x.toFixed(x===0?2:x<.000001?9:x<.01?6:4));
 const n=x=>x.toLocaleString('ko-KR');
 const el=(cl,text,tag='div')=>{const x=doc.createElement(tag);x.className=cl;if(text!=null)x.textContent=text;return x};

  const icon = (value, color='') => {
    const a=el('lp-icon '+color,value,'span');a.setAttribute('aria-hidden','true');return a;
  };
  const model=el('lp-model');
  model.append(el('lp-key','✦ 모델'));
  const tier=String(bill?.tier??g.serviceTier??'').toLowerCase();
  const flex=tier==='flex'||(!tier&&matches&&/(?:^|[-_/])flex$/i.test(g.model));
  const badge=flex||bill?.flexRate?el('lp-badge',flex?'⚡ FLEX':'⚡ FLEX 단가','span'):null;
  const size=el('lp-size');
  const content=typeof selected?.content==='string'?selected.content:(id?ctx.messages.getContent?.(id):null);
  const count=t=>{let i=0;for(const ch of t)i++;return n(i)+'자'};
  const sizeVal=el('lp-size-val');
  if (content!=null) {
    const plain=content.replace(/^[ \t]*\x60{3}(?:jsx|tsx)[^\n]*\n[\s\S]*?^[ \t]*\x60{3}[ \t]*\r?$/gim,'');
    if (plain!==content) {
      const excluded=el('',count(plain)), included=el('',count(content));
      excluded.append(el('lp-fine',' (JSX 제외)','span'));included.append(el('lp-fine',' (JSX 포함)','span'));
      sizeVal.append(excluded,included);
    } else sizeVal.textContent=count(content);
    sizeVal.title='현재 답변 원문 기준 · 공백과 줄바꿈 포함';
  } else sizeVal.textContent='미확인';
  size.append(el('lp-key','📄 글자수'),sizeVal);
  const items=el('lp-items');
  const row=(symbol,type,label,tokens,price,parent=items)=>{
    const r=el('lp-row'),key=el('lp-label'),numbers=el('lp-value');
    key.append(icon(symbol,type),doc.createTextNode(label));
    numbers.append(el('lp-token',tokens,'span'));
    if(price)numbers.append(el('lp-fine',' ('+price+')','span'));
    r.append(key,numbers);parent.append(r);
  };
  const add=(i,symbol,type,label,parent=items)=>{
    const r=native[i];
    const tokens=bill?.parts&&i<2?n(i===0?bill.ordinary:bill.cached)+' 토큰':tokText(r.tokens);
    const price=bill?.parts?dollars(bill.parts[i]):showCost?null:fullPrice(r.price);
    row(symbol,type,label,tokens,r.tokens==='미확인'?null:price,parent);
  };
  if(discounted){
   const base=el('lp-baseline');
   base.append(el('','일반 요금 기준','span'),el('',dollars(bill.standard),'b'));
   items.append(base);
  }
  add(0,'→','sky','일반 입력');
  const cacheBox=el('lp-cache');
  add(1,'↙','mint','캐시 읽기',cacheBox);
  add(2,'↗','blue','캐시 쓰기',cacheBox);
  items.append(cacheBox);
  if(split){
   row('→','rose','출력',n(counts.completion_tokens)+' 토큰',fullPrice(linePrice(counts.completion_tokens*rate/1e6)));
   row('🧠','violet','추론 · 추정',n(reasoning)+' 토큰',fullPrice(linePrice(reasoning*rate/1e6)));
  }else{
   add(3,'→','rose','출력');
   row('🧠','violet',known&&isGoogle?'추론 · 추정':'추론',known?n(reasoning)+' 토큰':'미확인',known&&reasoning>0?'출력에 포함':null);
  }
  if(discounted){
   const discount=el('lp-discount');
   discount.append(el('','🏷️ '+bill.kind+' '+bill.pct+'%','span'),el('','−'+dollars(bill.standard-charged),'b'));
   items.append(discount);
  }
  const sum=el('lp-price');
  sum.append(el('lp-gold',showCost?dollars(charged):fullPrice(currencyText),'strong'));
  const more=el('lp-raw'),original=el('lp-original',[...total.children].map(i=>i.textContent).join('  '));
  const basis=currencyText==='—'?'단가 미확인':body.textContent.includes('공식 Standard')?'Standard 프리셋':'설정 단가';
  const fxNote=el('lp-fx');
  const fxText=fx?.classList.contains('tr-muted')?fx.textContent.split(' · ')[0]:'';
  if(fxText&&!/₩0(?:$|[^\d.])/.test(fxText))fxNote.textContent='* '+fxText+' · 기준 환율';
  const usdRate=Number(fxText.match(/USD\s*1\s*=\s*₩([\d,.]+)/i)?.[1]?.replaceAll(',',''));
  let krw=exchange?.querySelector('b')?.textContent;
  if(showCost){
   krw=null;
   if(Number.isFinite(usdRate)&&usdRate>0){
    const value=charged*usdRate;
    krw='약 ₩'+value.toLocaleString('ko-KR',{maximumFractionDigits:value<1?4:value<100?2:0});
   }else fxNote.textContent='';
  }
  if(krw)sum.append(el('lp-won','('+krw+')','span'));
  const oldSummary=summary.textContent,fieldTitle=el('lp-field-title',oldSummary);
  const label=showCost?(bill.estimated?'예상액':bill.byok?'OR 차감':'청구액'):bill||/^openrouter · |^nanogpt · /.test(modelName)?'예상액':'총';
  const positions=[],amount=[...total.childNodes], coin=el('lp-coin',label,'span');
  if(bill){
   let source=showCost?bill.name+' 기록 금액':'청구 정보 없음 · 기존 영수증 추정치';
   if(bill.estimated)source='청구 정보 없음 · FLEX 단가로 추정';
   else if(bill.byok&&showCost)source='OpenRouter 차감액 · 외부 결제 제외';
   else if(bill.flexRate)source+=' · FLEX 단가와 일치';
   else if(bill.confirmed&&showCost)source+=' · FLEX 적용';
   const ref=el('lp-source',source);
   if(bill.flexRate)ref.title='처리 등급이 기록되지 않아 토큰 수와 실제 금액을 대조했습니다.';
   items.append(ref);
   more.append(el('lp-field-title','기존 영수증 계산값 · '+basis));
  }
  const move=(node,parent)=>{
    const marker=doc.createComment('LumiChat');
    node.before(marker);positions.push([node,marker]);parent.append(node);
  };
  function undo(){
   if(!body.contains(model))return;
   total.replaceChildren(...amount);summary.textContent=oldSummary;
   for(const [node,marker] of positions)marker.replaceWith(node);
   for(const item of [model,size,items,fxNote,more,fieldTitle])item.remove();
  }
  undo.model=model;
  try{
   body.prepend(model,size,items);
   const shortName=bill&&({'google/gemini-4-carbon':'Gemini 4 Carbon','google/gemini-3.8-flash':'Gemini 3.8 Flash'})[info.model];
   if(typeof shortName==='string'){
    const compact=el('tr-title',shortName);
    compact.title=modelName;model.append(compact);move(title,more);
   }else move(title,model);
   if(badge)model.append(badge);
   total.replaceChildren(coin,sum);
   if(fxNote.textContent)total.after(fxNote);
   for(const u of usage)move(u,more);
   more.append(original);
   if(exchange)move(exchange,more);
   for(const item of [...body.children])if(item.classList.contains('tr-muted'))move(item,more);
   summary.textContent=(showCost?'원본 영수증':basis)+' · 상세 내역 및 단가 설정';summary.after(more,fieldTitle);
   body.scrollTop=0;
  }catch(err){undo();throw err}
  return undo;
}

const css = `
#mari-token-receipt[id][data-ec-ticket] .lp-baseline,
#mari-token-receipt[id][data-ec-ticket] .lp-discount{display:flex;gap:3px 8px;flex-wrap:wrap;align-items:baseline;justify-content:space-between;line-height:1.45;font-variant-numeric:tabular-nums}
#mari-token-receipt[id][data-ec-ticket] .lp-baseline{color:#706285;font-size:11.5px;padding-bottom:1px}
#mari-token-receipt[id][data-ec-ticket] .lp-discount{font-size:12px;font-weight:800;color:#ad3366;background:#fce5f0;padding:7px 9px;border-radius:9px;margin-top:3px}
#mari-token-receipt[id][data-ec-ticket] .lp-discount b{margin-left:auto}
#mari-token-receipt[id][data-ec-ticket] .lp-source{text-align:right;color:#76648b;font-size:11px;line-height:1.45}
#mari-token-receipt[id][data-ec-ticket=dark] .lp-discount{color:#ffaccf;background:#49293e}
#mari-token-receipt[id][data-ec-ticket=dark] :is(.lp-source,.lp-baseline){color:#ccbfdf}
#mari-token-receipt[id][data-ec-ticket] .lp-items ~ .tr-total .lp-price{min-width:0;overflow-wrap:anywhere}

/* Compact receipt, help and settings share one local palette. */
#mari-token-receipt[id][data-ec-ticket]{
 --ink:#302843;--muted:#726887;--divider:#e2dcec;--border:#e4dfeb;--secondary:#f5f3fa;--background:white;
 box-sizing:border-box;color-scheme:light;background:white;color:var(--ink);border:0;border-radius:14px;box-shadow:0 6px 24px #19112f30;
 width:min(320px,calc(100vw - 24px));max-height:min(86dvh,680px);font:13px/1.48 "Malgun Gothic","Apple SD Gothic Neo",system-ui,sans-serif;letter-spacing:-.02em;
}
#mari-token-receipt[id][data-ec-ticket] .tr-head{display:flex;align-items:center;padding:7px 8px 6px 14px;border:0;background:white;color:var(--ink);gap:2px;font-size:15px;font-weight:800;letter-spacing:-.045em}
#mari-token-receipt[id][data-ec-ticket] .tr-head>span{margin-right:auto}
#mari-token-receipt[id][data-ec-ticket] .tr-head .tr-icon-btn{display:grid;place-items:center;padding:0;background:white;color:#5c536d;border:0;border-radius:9px;width:31px;height:31px;font:600 16px/1 system-ui,sans-serif;cursor:pointer}
#mari-token-receipt[id][data-ec-ticket] .tr-head .tr-icon-btn[data-act=close]{font-size:21px;font-weight:400}
#mari-token-receipt[id][data-ec-ticket] .tr-head .tr-icon-btn[data-act=settings]{font-size:18px}
#mari-token-receipt[id][data-ec-ticket] .tr-head .tr-icon-btn:hover,#mari-token-receipt[id][data-ec-ticket] .tr-head .tr-icon-btn[aria-pressed=true]{background:#f0ebfb;color:#563a98}
#mari-token-receipt[id][data-ec-ticket] .tr-body{
 background:white;color:var(--ink);margin:0;padding:0 13px 12px;border:0;border-radius:0;overflow:auto;overflow-wrap:anywhere;overscroll-behavior:contain;
 scrollbar-width:thin;scrollbar-color:#cfbce1 transparent;font-variant-numeric:tabular-nums;
}
#mari-token-receipt[id][data-ec-ticket] .tr-body *{min-width:0}
#mari-token-receipt[id][data-ec-ticket] .tr-body .tr-help-note{color:#584a70;background:#f6f4fb;border-color:#e9e4f4}
#mari-token-receipt[id][data-ec-ticket] .tr-body .tr-toggle{border-color:#e8e4ee}
#mari-token-receipt[id][data-ec-ticket] .tr-body :is(.tr-muted,.tr-toggle small){color:#6c627e}
#mari-token-receipt[id][data-ec-ticket] .tr-body .tr-warn{color:#8c541a}
#mari-token-receipt[id][data-ec-ticket] .tr-body .tr-error{color:#a3334a}
#mari-token-receipt[id][data-ec-ticket] .tr-body :is(button,input,select,textarea){border-color:#dcd7ea;background:#faf9fd;color:#3f3158}
#mari-token-receipt[id][data-ec-ticket] .tr-body button:hover{background:#f0ebfb}
#mari-token-receipt[id][data-ec-ticket] .tr-body input[type=checkbox]{accent-color:#7151ae}
#mari-token-receipt[id][data-ec-ticket] :is(.lp-model,.lp-row,.lp-size,.lp-cache){display:flex;align-items:center;gap:8px;justify-content:space-between;font-size:12px;font-weight:700}
#mari-token-receipt[id][data-ec-ticket] .lp-model{padding:7px 9px;background:#f5f2fc;border-radius:9px;min-height:32px}
#mari-token-receipt[id][data-ec-ticket] .lp-key{color:#79669d;font-weight:800;white-space:nowrap;flex:none}
#mari-token-receipt[id][data-ec-ticket] .lp-model .tr-title{margin:0 0 0 auto;color:var(--ink);font-size:13px;line-height:1.35;font-weight:800;word-break:normal;overflow-wrap:anywhere;text-align:right}
#mari-token-receipt[id][data-ec-ticket] .lp-badge{flex:none;white-space:nowrap;border-radius:40px;padding:3px 8px;color:#5f4107;background:#f7c746;font-size:11px;letter-spacing:0;font-weight:900}
#mari-token-receipt[id][data-ec-ticket] .lp-size{align-items:flex-start;border-bottom:1.5px dashed var(--divider);padding:6px 0 7px}
#mari-token-receipt[id][data-ec-ticket] .lp-size-val{line-height:1.6;text-align:right}
#mari-token-receipt[id][data-ec-ticket] .lp-items{display:grid;gap:6px;padding:8px 0 0}
#mari-token-receipt[id][data-ec-ticket] .lp-label{display:flex;gap:5px;align-items:center;font-weight:800;color:#584b70;flex:none}
#mari-token-receipt[id][data-ec-ticket] .lp-icon{font:800 16px/1 system-ui,sans-serif;width:20px;height:20px;border-radius:6px;display:inline-grid;place-items:center}
#mari-token-receipt[id][data-ec-ticket] .lp-icon.sky{color:#3377c0;background:#dcebff}
#mari-token-receipt[id][data-ec-ticket] .lp-icon.rose{color:#c24f82;background:#fce1ee}
#mari-token-receipt[id][data-ec-ticket] .lp-icon.violet{font-size:13px;background:#eee1fc}
#mari-token-receipt[id][data-ec-ticket] .lp-value{text-align:right;line-height:1.6}
#mari-token-receipt[id][data-ec-ticket] .lp-token{font-weight:750;font-size:12.5px}
#mari-token-receipt[id][data-ec-ticket] .lp-fine{font-size:11.5px;font-weight:500;color:var(--muted);display:inline-block;margin-left:3px}
#mari-token-receipt[id][data-ec-ticket] .lp-cache{display:grid;grid-template-columns:minmax(0,1fr);justify-content:stretch;gap:6px;padding:6px 5px;margin:0 -5px;background:#f7f6fc;border-radius:8px}
#mari-token-receipt[id][data-ec-ticket] .lp-icon.mint{background:#d1eee6;color:#166f61}
#mari-token-receipt[id][data-ec-ticket] .lp-icon.blue{background:#dce0fc;color:#5454aa}
#mari-token-receipt[id][data-ec-ticket] .tr-body:has(.lp-model)>.tr-total{position:relative;display:flex;align-items:center;gap:6px;justify-content:space-between;border:none;background:#f2ecfd;border-radius:9px;padding:6px 9px;margin:10px 0 5px}

#mari-token-receipt[id][data-ec-ticket] .lp-alt{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
#mari-token-receipt[id][data-ec-ticket] .lp-coin{font-size:15px;font-weight:900;color:#332746;flex:none;display:inline-flex;align-items:center;gap:6px}
#mari-token-receipt[id][data-ec-ticket] .lp-coin:before{content:"1";display:inline-grid;place-items:center;width:18px;height:18px;background:linear-gradient(135deg,#fff49f,#ffd750 50%,#e79e25);color:#905007;border:1px solid #d39422;box-shadow:inset 0 0 0 1px #ffef9e,inset 0 0 0 2px #ebb642,0 1px 0 #ac6d16;font:800 12px/1 system-ui,sans-serif;text-shadow:0 1px 0 #fff2be;border-radius:50%}
#mari-token-receipt[id][data-ec-ticket] .lp-price{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:flex-end;gap:1px 6px;text-align:right}
#mari-token-receipt[id][data-ec-ticket] .lp-gold{font:850 21px/1.28 system-ui,sans-serif;letter-spacing:-.055em;color:#f7cb10;-webkit-text-stroke:.65px #a77508;text-shadow:0 1px 0 #bd8720}
#mari-token-receipt[id][data-ec-ticket] .lp-won{font-size:12px;color:#63527d;letter-spacing:-.035em;font-weight:800}
#mari-token-receipt[id][data-ec-ticket] .lp-fx{text-align:center;font-size:11px;line-height:1.4;color:#716683;margin:5px 0}
#mari-token-receipt[id][data-ec-ticket] .tr-body:has(.lp-model) :is(.tr-warn,.tr-tier,.lv-receipt-error){display:block;color:#824b18;background:#fff1db;border:none;margin:7px 0;padding:7px 9px;border-radius:8px;font-size:11.5px;line-height:1.55}
#mari-token-receipt[id][data-ec-ticket] .tr-body:has(.lp-model) .lv-receipt-note{color:#746688;line-height:1.42;font-size:11px;margin:5px 1px;text-align:left}
#mari-token-receipt[id][data-ec-ticket] .tr-body:has(.lp-model) .lv-turn-line{font-size:12px;color:#5e427d;font-weight:700;padding-block:4px}
#mari-token-receipt[id][data-ec-ticket] .tr-body:has(.lp-model) details{padding:0;border:0;margin:6px 0 0;color:#483e5d}
#mari-token-receipt[id][data-ec-ticket] .tr-body:has(.lp-model) summary{padding:7px 9px;background:#f6f4fb;font-weight:700;font-size:11.5px;color:#62517f;cursor:pointer;border-radius:10px;line-height:1.55}
#mari-token-receipt[id][data-ec-ticket] .tr-body:has(.lp-model) summary:after{content:"⤢";float:right;color:#8064a0}
#mari-token-receipt[id][data-ec-ticket] .lp-raw{font-size:11px;border-bottom:1.5px dashed var(--divider);padding:9px 0}
#mari-token-receipt[id][data-ec-ticket] .lp-raw .tr-usage{grid-template-columns:minmax(0,1.35fr) minmax(0,.95fr) minmax(0,1fr);gap:6px;padding:4px 0}
#mari-token-receipt[id][data-ec-ticket] .lp-raw .tr-tokens{white-space:normal}
#mari-token-receipt[id][data-ec-ticket] .lp-raw b{text-align:right}
#mari-token-receipt[id][data-ec-ticket] .lp-original{font-weight:700;text-align:right}
#mari-token-receipt[id][data-ec-ticket] .lp-field-title{margin-top:10px;font-weight:700}
#mari-token-receipt[id][data-ec-ticket] .lp-raw .tr-muted,#mari-token-receipt[id][data-ec-ticket] .tr-body:has(.lp-model) .tr-muted{color:#76658d;font-size:11px;line-height:1.5;margin:5px 0}
#mari-token-receipt[id][data-ec-ticket] .tr-body:has(.lp-model) :is(select,input,details button){font-size:12px;border-radius:7px;color:#423156;border-color:#d9cfe7;background:#f5effb}
#mari-token-receipt[id][data-ec-ticket] .tr-body:has(.lp-model) details button:hover{background:#e5d6f5}
#mari-token-receipt[id][data-ec-ticket] :focus-visible{outline:2px solid #9573ce;outline-offset:1px}
@media(max-width:520px){
 #mari-token-receipt[id][data-ec-ticket]{margin-inline:auto;max-height:calc(100dvh - 28px - env(safe-area-inset-bottom) - env(safe-area-inset-top))}
 #mari-token-receipt[id][data-ec-ticket] .tr-head .tr-icon-btn{width:36px;height:36px}
 #mari-token-receipt[id][data-ec-ticket] .tr-head{padding-block:5px}
}
@media(max-width:360px){
 #mari-token-receipt[id][data-ec-ticket] .tr-body{padding-inline:11px}
 #mari-token-receipt[id][data-ec-ticket] .lp-row{gap:4px}
}

#mari-token-receipt[id][data-ec-ticket] .tr-head>span{white-space:nowrap;flex-shrink:0}
#mari-token-receipt[id][data-ec-ticket] .tr-head button{flex-shrink:0;touch-action:manipulation}
#mari-token-receipt[id][data-ec-ticket] .ec-ticket-mode svg{width:17px;height:17px;display:block;pointer-events:none}
@media(max-width:305px){
 #mari-token-receipt[id][data-ec-ticket] .tr-head{padding-inline:8px 4px;font-size:14px;gap:0}
 #mari-token-receipt[id][data-ec-ticket] .tr-head .tr-icon-btn{width:30px}
}
#mari-token-receipt[id][data-ec-ticket=dark]{
 --ink:#f3efff;--muted:#bbb2d0;--divider:#50465f;--border:#50495f;--secondary:#332d42;
 --background:#201d2b;--foreground:var(--ink);--card:var(--background);
 color-scheme:dark;background:var(--background);box-shadow:0 10px 38px #07041370;
}
#mari-token-receipt[id][data-ec-ticket=dark] :is(.tr-head,.tr-body){background:var(--background)}
#mari-token-receipt[id][data-ec-ticket=dark] .tr-head .tr-icon-btn{background:transparent;color:#d9ceeb}
#mari-token-receipt[id][data-ec-ticket=dark] .tr-head .ec-ticket-mode{color:#ffdc87}
#mari-token-receipt[id][data-ec-ticket=dark] .tr-head .tr-icon-btn:is(:hover,[aria-pressed=true]){background:#433456;color:#f2e6ff}
#mari-token-receipt[id][data-ec-ticket=dark] .tr-body{scrollbar-color:#695c83 transparent}
#mari-token-receipt[id][data-ec-ticket=dark] .lp-model{background:#332d46}
#mari-token-receipt[id][data-ec-ticket=dark] .lp-key{color:#cdbaef}
#mari-token-receipt[id][data-ec-ticket=dark] .lp-label{color:#e4d9f7}
#mari-token-receipt[id][data-ec-ticket=dark] .lp-icon.sky{color:#9fd1ff;background:#25415e}
#mari-token-receipt[id][data-ec-ticket=dark] .lp-icon.rose{color:#ffb5cf;background:#5a3047}
#mari-token-receipt[id][data-ec-ticket=dark] .lp-icon.violet{background:#493559}
#mari-token-receipt[id][data-ec-ticket=dark] .lp-icon.mint{color:#84edd6;background:#22473f}
#mari-token-receipt[id][data-ec-ticket=dark] .lp-icon.blue{color:#b5c9ff;background:#353f66}
#mari-token-receipt[id][data-ec-ticket=dark] .lp-cache{background:#292636}
#mari-token-receipt[id][data-ec-ticket=dark] .tr-body:has(.lp-model)>.tr-total{background:#403255}
#mari-token-receipt[id][data-ec-ticket=dark] .lp-coin{color:var(--ink)}
#mari-token-receipt[id][data-ec-ticket=dark] .lp-gold{color:#ffda69;-webkit-text-stroke:0;text-shadow:none}
#mari-token-receipt[id][data-ec-ticket=dark] .lp-won{color:#e3d8ff}
#mari-token-receipt[id][data-ec-ticket=dark] .tr-body :is(.tr-muted,.tr-toggle small,.lp-fx),
#mari-token-receipt[id][data-ec-ticket=dark] .tr-body:has(.lp-model) :is(.tr-muted,.lv-receipt-note){color:var(--muted)}
#mari-token-receipt[id][data-ec-ticket=dark] .tr-body:has(.lp-model) :is(.lv-turn-line,details){color:#e1d3f9}
#mari-token-receipt[id][data-ec-ticket=dark] .tr-body:has(.lp-model) summary,
#mari-token-receipt[id][data-ec-ticket=dark] .tr-body .tr-help-note{background:#302a40;color:#dfd1f6;border-color:var(--border)}
#mari-token-receipt[id][data-ec-ticket=dark] .tr-body:has(.lp-model) summary:after{color:#ceadff}
#mari-token-receipt[id][data-ec-ticket=dark] .tr-body .tr-toggle{border-color:var(--border)}
#mari-token-receipt[id][data-ec-ticket=dark] .tr-body .tr-warn{color:#ffd191}
#mari-token-receipt[id][data-ec-ticket=dark] .tr-body .tr-error{color:#ffa5b7}
#mari-token-receipt[id][data-ec-ticket=dark] .tr-body:has(.lp-model) :is(.tr-warn,.tr-tier,.lv-receipt-error){background:#4b3427;color:#ffd69e}
#mari-token-receipt[id][data-ec-ticket=dark] .tr-body :is(button,input,select,textarea),
#mari-token-receipt[id][data-ec-ticket=dark] .tr-body:has(.lp-model) :is(select,input,details button){color:var(--ink);border-color:#615378;background:#362f48}
#mari-token-receipt[id][data-ec-ticket=dark] .tr-body button:hover,
#mari-token-receipt[id][data-ec-ticket=dark] .tr-body:has(.lp-model) details button:hover{background:#4a3d61}
#mari-token-receipt[id][data-ec-ticket=dark] .tr-body input[type=checkbox]{accent-color:#c8adff}
#mari-token-receipt[id][data-ec-ticket=dark] :focus-visible{outline-color:#c8adff}

dialog.ec-regen-dialog{
 box-sizing:border-box;width:min(338px,calc(100% - 32px));max-height:calc(100dvh - 32px);overflow:auto;
 margin:auto;padding:22px 20px 18px;border:1px solid var(--lumiverse-border,#86809950);border-radius:20px;
 background:var(--lumiverse-bg-opaque,var(--lumiverse-bg-elevated,#24202f));color:var(--lumiverse-text,#faf7ff);
 box-shadow:0 20px 64px #0d07194d;font:inherit;letter-spacing:-.025em;text-align:left;word-break:keep-all;
}
dialog.ec-regen-dialog::backdrop{background:#09061580}
.ec-regen-dialog h2{font:inherit;font-weight:750;font-size:17px;line-height:1.45;margin:0}
.ec-regen-dialog p{font:inherit;font-size:14px;line-height:1.58;opacity:.84;margin:9px 0 20px}
.ec-regen-dialog .ec-decisions{display:flex;gap:9px}
.ec-regen-dialog button{
 flex:1;min-height:44px;font:inherit;font-weight:650;font-size:14px;border:0;border-radius:12px;
 padding:9px;cursor:pointer;touch-action:manipulation;color:inherit;background:color-mix(in srgb,currentColor 9%,transparent)
}
.ec-regen-dialog .ec-agree{background:#7951b7;color:#fff}
.ec-regen-dialog button:focus-visible{outline:2px solid var(--lumiverse-primary,#bf9bf9);outline-offset:2px}
.ec-regen-dialog button:active{filter:brightness(.9)}
/* This layout only applies inside mounted chat views. Keep the native
   keyboard insets, visual viewport, scrolling, composer and modal behavior. */
[data-component="ChatView"][data-easy-chat]{
 --ec-text:var(--lumiverse-text);
 --ec-muted:color-mix(in srgb,var(--ec-text) 76%,transparent);
 --ec-bg:var(--lumiverse-bg-opaque,var(--lumiverse-bg-elevated,var(--lumiverse-bg)));
 --ec-accent:var(--lumiverse-primary);
 --ec-wash:color-mix(in srgb,var(--ec-text) 6%,transparent);
 --ec-line:color-mix(in srgb,var(--ec-text) 14%,transparent);
 --ec-tap:36px;
}
[data-easy-chat] [data-component="InputArea"][data-easy-input]{
 gap:0!important; border-radius:22px!important;
 padding-inline:12px!important;padding-top:7px!important;
 border:1px solid var(--ec-line)!important;
 background:color-mix(in srgb, var(--ec-bg) 98%, var(--ec-text))!important;
 box-shadow:0 3px 18px #130e3110,0 1px 3px #130e3108!important;
}
[data-easy-chat] [data-component="InputArea"][data-easy-input]:focus-within{
 border-color:color-mix(in srgb,var(--ec-accent) 55%,var(--ec-line))!important
}
[data-easy-chat] [data-component="InputArea"][data-easy-input]:has(.ec-panel:not([hidden])){z-index:35!important}
[data-easy-chat]:has(.ec-panel:not([hidden])) [data-component="ScrollToBottom"]{visibility:hidden!important}
[data-easy-chat][data-ec-at-tail] [data-component="ScrollToBottom"]{display:none!important;pointer-events:none!important}
[data-easy-input] > [class*="_actionBar_"],
[data-easy-input] > [class*="_inputRow_"] > [class*="_attachBtn_"]{display:none!important}
[data-easy-input]:not([data-easy-slash]) .lsq.strip{display:none!important}
[data-easy-input][data-easy-slash] .lsq.strip [class~="auto"]{max-height:min(27dvh,175px);overflow:auto}
[data-easy-input] > [class*="_inputRow_"]{
 display:flex!important;align-items:center!important;flex-wrap:wrap!important;
 gap:3px 5px!important;min-width:0;position:relative;
}
[data-easy-input] [class*="_inputWrapper_"]{
 flex:1 0 100%!important;max-width:100%;order:-2;
 min-height:38px!important;max-height:min(26dvh,170px)!important;
 background:none!important;box-shadow:none!important;border:0!important;border-radius:10px!important;
}
[data-easy-input] [class*="_inputWrapper_"] :is(textarea,[class*="_textareaMirror_"]){
 padding:7px 6px!important;font-size:max(16px,calc(16px * var(--lumiverse-font-scale,1)))!important;
 line-height:1.5!important;max-height:min(26dvh,170px)!important;
}
[data-easy-input] [data-spindle-mount="chat_input_tools_left"]{
 display:flex!important;align-items:center;flex:1 1 0!important;max-width:100%!important;
 min-width:0!important;overflow:visible!important
}
[data-easy-input] [data-spindle-mount="chat_input_tools_left"] > :has(.ec-row){display:contents!important}
[data-easy-input] [class*="_sendBtnShell_"]{flex:none!important;align-self:center!important}
[data-easy-input] [class*="_sendBtnShell_"]>button{
 width:var(--ec-tap)!important;height:var(--ec-tap)!important;min-width:var(--ec-tap)!important;
 border-radius:50%!important;display:flex;justify-content:center;align-items:center;
}
[data-easy-input] [class*="_sendBtnShell_"]>button svg{width:19px;height:19px}
[data-easy-input] [data-composer-popover] [class*="_popover_"]{
 max-height:min(40dvh,330px,var(--ec-cap,330px))!important;overflow-y:auto;
 overscroll-behavior:contain
}
.ec-row,.ec-answer{display:flex;align-items:center;min-width:0;gap:4px;color:var(--ec-muted);font:inherit}
.ec-row{width:100%;flex:1 1 0}
.ec-answer{gap:3px;flex-wrap:wrap;justify-content:flex-end;box-sizing:border-box;width:100%}
[data-easy-chat] [data-ec-ready][data-part="character"] .ec-answer{
 padding:30px 10px 9px;min-height:calc(39px + var(--ec-tap));line-height:1.25
}
[data-easy-chat] [data-ec-ready][data-part="character"] .ec-answer button{font-weight:500}
[data-easy-chat] [data-ec-ready][data-part="character"] .ec-more{border-radius:50%}
.ec-row button,.ec-answer button,.ec-panel button,.ec-restore{
 display:inline-flex;align-items:center;justify-content:center;gap:6px;
 color:inherit;font:inherit;line-height:1.3;font-size:13px;font-weight:500;letter-spacing:-.015em;
 border:none;box-shadow:none;border-radius:11px;padding:0 9px;background:none;cursor:pointer;
 min-width:var(--ec-tap,36px);min-height:var(--ec-tap,36px);white-space:nowrap;
 -webkit-tap-highlight-color:transparent;touch-action:manipulation
}
.ec-row button:disabled,.ec-panel button:disabled,.ec-answer button:disabled{opacity:.42;cursor:default}
.ec-row button:hover,.ec-answer button:hover,.ec-panel button:hover,.ec-restore:hover,
.ec-row button[aria-expanded=true],.ec-answer button[aria-expanded=true]{background:var(--ec-wash,#8882)}
.ec-row svg,.ec-answer svg,.ec-panel svg,.ec-restore svg{display:block;width:18px;height:18px;flex:none}
.ec-row .ec-plus{padding:0;border-radius:50%;border:1px solid var(--ec-line)}
.ec-row .ec-plus[aria-expanded=true] svg{transform:rotate(45deg)}
.ec-row .ec-bolt svg{color:var(--ec-accent)}
.ec-row .ec-model{
 margin-left:auto;max-width:min(44%,230px);min-width:0;flex:0 1 auto;
 border-radius:22px;background:var(--ec-wash);padding:0 12px;color:var(--ec-text);gap:6px;
 font-size:12.5px;font-weight:600;
}
.ec-model .ec-title{overflow:hidden;text-overflow:ellipsis;min-width:0;white-space:nowrap}
.ec-model svg{width:15px;height:15px}
.ec-model svg:first-child{color:var(--ec-accent)}
.ec-answer .ec-regen{color:var(--ec-text);font-weight:600}
.ec-answer .ec-more{padding:0}
.ec-answer .ec-more svg{width:19px}
.ec-panel{
 position:absolute;bottom:calc(100% + 7px);left:0;right:0;z-index:12;
 background:var(--lumiverse-bg-opaque,var(--lumiverse-bg,#24232d));
 background:var(--ec-bg);
 color:var(--ec-text);border-radius:18px;border:1px solid var(--ec-line);
 box-shadow:0 8px 36px #120c2c21;max-height:min(var(--ec-cap,380px),54dvh,390px);
 overflow:auto;overscroll-behavior:contain;padding:11px;
 display:grid;grid-template-columns:repeat(auto-fit,minmax(min(140px,100%),1fr));
 gap:4px;min-width:0;scrollbar-width:thin;box-sizing:border-box;
}
.ec-panel .ec-group{grid-column:1/-1;font-size:12px;font-weight:600;color:var(--ec-muted);
 display:flex;align-items:center;justify-content:space-between;gap:4px;padding:5px 8px}
.ec-panel .ec-group:not(:first-child){border-top:1px solid var(--ec-line);margin-top:5px;padding-top:12px}
.ec-panel button{justify-content:flex-start;font-size:13px;text-align:left;padding:6px 9px;min-height:40px;
 white-space:normal;overflow-wrap:anywhere;line-height:1.4;gap:9px}
.ec-panel .ec-label{word-break:keep-all;min-width:0;overflow-wrap:anywhere}
.ec-panel button svg{color:var(--ec-muted);width:17px;height:17px}
.ec-panel .ec-restore-link{color:var(--ec-muted);font-size:12px}
.ec-panel .ec-chip{
 width:18px;height:18px;border:1px solid #86939e8c;border-radius:50%;
 box-sizing:border-box;flex:none;background:var(--ec-paper,transparent)
}
.ec-panel .ec-paint{min-height:48px;border:1px solid var(--ec-line);font-weight:500}
.ec-panel .ec-paint[aria-pressed=true]{border-color:var(--ec-accent);background:var(--ec-wash)}
.ec-panel .ec-paint svg{margin-left:auto;color:var(--ec-accent)}
.ec-panel .ec-paint[aria-pressed=false] svg{visibility:hidden}
.ec-panel .ec-paint-head{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between}
.ec-panel:has(.ec-paint){grid-template-columns:repeat(2,minmax(0,1fr))}
.ec-tool-head{display:none}
[data-easy-input] [data-spindle-mount="chat_toolbar"] > :has(.ec-tool-head){display:contents!important}
[data-easy-input] .ec-tool-head:not([hidden]){
 display:flex;flex:1 0 100%;align-items:center;justify-content:space-between;
 min-width:0;padding:0 2px 4px 8px;box-sizing:border-box;
 font:inherit;font-size:13px;font-weight:600;color:var(--ec-text)
}
.ec-tool-head button{
 display:inline-flex;gap:5px;align-items:center;justify-content:center;
 min-height:var(--ec-tap,36px);padding:0 11px;border-radius:12px;
 font:inherit;font-weight:500;color:var(--ec-text);background:var(--ec-wash);
 cursor:pointer;border:0;touch-action:manipulation
}
.ec-tool-head button:hover{background:var(--ec-line)}
.ec-tool-head svg{width:17px;height:17px}
[data-easy-input] [data-composer-popover] button[data-ec-relocated]{display:none!important}
.ec-writing{display:none}
[data-easy-input] .ec-writing:not([hidden]){
 display:flex;flex:1 0 100%;min-width:0;gap:6px;margin:0 0 6px
}
.ec-writing button{
 display:flex;align-items:center;justify-content:center;gap:6px;
 flex:1 1 0;min-width:0;min-height:var(--ec-tap,36px);
 font:inherit;font-size:13px;font-weight:500;line-height:1.4;
 word-break:keep-all;overflow-wrap:anywhere;color:var(--ec-text);cursor:pointer;
 border:1px solid var(--ec-line);border-radius:10px;padding:5px 3px;
 background:var(--ec-wash);touch-action:manipulation
}
.ec-writing button:hover:not(:disabled){background:var(--ec-line)}
.ec-writing button:disabled{opacity:.45;cursor:default}
.ec-writing svg{width:16px;height:16px;flex:none;color:var(--ec-muted)}
[data-ec-tight] .ec-writing svg{display:none}
.ec-panel .ec-section{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between}
.ec-panel .ec-section button{min-height:34px}
.ec-restore{font-size:12px;border-radius:16px;min-height:32px;color:var(--lumiverse-text);background:var(--lumiverse-fill-subtle,#8882)}
.ec-answer[hidden],.ec-row[hidden],.ec-row [hidden],.ec-answer [hidden],.ec-panel[hidden],.ec-restore[hidden]{display:none!important}
/* Retain the native editors, context buttons, TTS, swipe handling and
   per-extension receipts. The actions no longer take a column beside text. */
[data-easy-chat] :is([data-component="MinimalMessage"],[data-component="BubbleMessage"])[data-ec-ready]{
 border-color:transparent!important;box-shadow:none!important;
 border-radius:16px!important;gap:0!important;flex-wrap:wrap!important;
}
[data-easy-chat] [data-ec-ready]:is([data-part="character"],[data-part="streaming"]):not([class*="_hidden_"]):not([class*="_selected_"]):not([class*="_highlight_"]){
 background:transparent!important;
}
[data-easy-chat] [data-component="MinimalMessage"][data-ec-ready]{
 padding:12px 13px 7px!important;position:relative;
}
[data-easy-chat] [data-component="MinimalMessage"][data-ec-ready]::before{display:none!important}
[data-easy-chat] [data-component="MinimalMessage"][data-ec-ready] > [class*="_avatar_"]{
 position:absolute;top:11px;left:13px;width:32px;height:32px
}
[data-easy-chat] [data-component="MinimalMessage"][data-ec-ready] > [class*="_bubble_"]{
 max-width:100%!important;flex:1 0 100%!important;min-width:0
}
[data-easy-chat] [data-component="MinimalMessage"][data-ec-ready] [class*="_header_"]{
 flex-direction:row!important;align-items:center!important;gap:7px;min-height:32px;
 margin:0 0 12px;padding-inline-start:42px;flex-wrap:wrap
}
[data-easy-chat] [data-component="MinimalMessage"][data-ec-ready] [class*="_name_"]{
 font-size:calc(14px * var(--lumiverse-font-scale,1))!important;color:var(--ec-text)
}
[data-easy-chat] [data-component="MinimalMessage"][data-ec-ready][data-part="user"]{
 background:var(--ec-wash)!important;
}
[data-easy-chat] [data-ec-ready] > :is([class*="_actionsWrap_"],[data-component="BubbleActions"]){
 display:none!important
}
[data-easy-chat] [data-ec-ready][data-ec-expanded] > :is([class*="_actionsWrap_"],[data-component="BubbleActions"]){
 display:flex!important;position:static!important;flex:1 0 100%!important;max-width:100%!important;
 flex-wrap:wrap!important;transform:none!important;visibility:visible!important;
 opacity:1!important;pointer-events:auto!important;padding:6px!important;box-sizing:border-box;
 justify-content:flex-start!important;z-index:auto!important;border:0!important;box-shadow:none!important;
 margin:2px 0 5px!important;background:var(--ec-wash)!important;border-radius:12px!important
}
[data-easy-chat] [data-ec-ready][data-ec-expanded] [class*="_actionsWrap_"]>div{
 flex-wrap:wrap!important;max-width:100%;margin:0!important;gap:3px!important
}
[data-easy-chat] [data-ec-ready][data-ec-expanded] > :is([class*="_actionsWrap_"],[data-component="BubbleActions"]) button{
 min-width:var(--ec-tap)!important;min-height:var(--ec-tap)!important;
 opacity:1!important;pointer-events:auto!important
}
[data-easy-chat] [data-ec-ready] [data-component="SwipeControls"] button{min-width:32px;min-height:32px}
[data-easy-chat] [data-ec-ready] [data-component="MessageContent"]{
 font-size:calc(15px * var(--lumiverse-font-scale,1))!important;line-height:1.5!important;word-break:normal;
 --lumiverse-prose-dialogue:var(--ec-text);
 --lumiverse-prose-italic:var(--ec-muted);
}
[data-easy-chat] [data-ec-ready] [data-component="MessageContent"] :is([class*="_prose_"],[data-message-prose]) p:not(:last-child){
 margin-bottom:1em!important
}
[data-easy-chat] [data-ec-ready] [data-component="MessageContent"] :is(em,[class*="_proseItalic_"]){
 font-style:normal!important;color:var(--ec-muted)!important
}
[data-easy-chat] [data-ec-ready] [data-component="MessageContent"] [class*="_proseDialogue_"]{
 color:var(--ec-text)!important;font-weight:500
}
[data-easy-chat] [data-ec-ready] [data-component="MessageContent"] :is(pre,table){max-width:100%;overflow-x:auto}
/* Paper belongs only to the AI's native body. Editors, receipts, user
   messages, and dedicated shortcut layouts keep their own backgrounds. */
[data-ec-paper="sky"]{--ec-paper:#e9fdff;--ec-ink:#09090b;--ec-note:#606b70;--ec-link:#006475}
[data-ec-paper="night"]{--ec-paper:#152c2d;--ec-ink:#f6f7f7;--ec-note:#8d9a9e;--ec-link:#92ded3}
[data-ec-paper="oatmeal"]{--ec-paper:#f4ebda;--ec-ink:#32281e;--ec-note:#706052;--ec-link:#80501f}
[data-ec-paper="plain"]{--ec-paper:transparent}
/* The first token may be painted before the action decorator is mounted.
   Both native assistant states own the paper independently of the footer. */
[data-easy-chat][data-ec-paper]:not([data-ec-paper="plain"]) :is([data-component="MinimalMessage"],[data-component="BubbleMessage"]):is([data-part="character"],[data-part="streaming"]) [data-component="MessageContent"]{
 background:var(--ec-paper)!important;color:var(--ec-ink)!important;
 border-radius:4px 20px 20px 20px;box-sizing:border-box;max-width:100%;min-width:0;
 padding:16px 20px;line-height:1.5!important;
 --ec-text:var(--ec-ink);--ec-muted:var(--ec-note);
 --lumiverse-text:var(--ec-ink);--lumiverse-text-muted:var(--ec-note);--lumiverse-text-dim:var(--ec-note);
 --lumiverse-prose-bold:var(--ec-ink);--lumiverse-prose-italic:var(--ec-note);
 --lumiverse-prose-dialogue:var(--ec-ink);--lumiverse-primary-text:var(--ec-link);
 --lumiverse-fill-subtle:color-mix(in srgb,var(--ec-ink) 5%,transparent);
 --lumiverse-fill-strong:color-mix(in srgb,var(--ec-ink) 7%,transparent);
 --lumiverse-border:color-mix(in srgb,var(--ec-ink) 15%,transparent);
}
[data-easy-chat][data-ec-paper]:not([data-ec-paper="plain"]) :is([data-component="MinimalMessage"],[data-component="BubbleMessage"]):is([data-part="character"],[data-part="streaming"]) [data-component="MessageContent"] [class*="_codeBlock_"]{
 background:#1a2835;--lumiverse-text:#edf5fb;--lumiverse-text-dim:#bdd1dc;--lumiverse-fill-subtle:#ffffff0f
}
/* Join the reply and its actions into one surface. Shortcuts can replace
   the native body with an independent design, so leave those cards alone. */
[data-easy-chat][data-ec-paper]:not([data-ec-paper="plain"]) [data-ec-ready][data-ec-sheet]:is([data-part="character"],[data-part="streaming"]) [data-component="MessageContent"]{
 border-bottom-left-radius:0;border-bottom-right-radius:0;padding-bottom:0
}
[data-easy-chat][data-ec-paper]:not([data-ec-paper="plain"]) [data-ec-ready][data-ec-sheet]:is([data-part="character"],[data-part="streaming"]) .ec-answer{
 color:var(--ec-note);--ec-text:var(--ec-note);--ec-wash:color-mix(in srgb,var(--ec-ink) 8%,transparent);
 background:var(--ec-paper);border-radius:0 0 20px 20px;box-shadow:0 -1px 0 var(--ec-paper);
 padding:36px 11px 10px;isolation:isolate
}
[data-easy-chat][data-ec-paper]:not([data-ec-paper="plain"]) [data-component="BubbleMessage"][data-ec-sheet] [class*="_content_"]:has(> [data-component="MessageContent"]){
 padding:0!important
}
[data-easy-chat] [data-ec-ready] [data-spindle-mount="message_body_after"] > :has(> .ec-answer){
 width:100%;min-width:0;box-sizing:border-box
}
/* Preserve virtual row heights and the scroll range during keyboard motion. */
[data-easy-chat] [data-ec-slide]{overflow:clip}
[data-easy-input][data-ec-narrow] .ec-row button:not(.ec-model){padding:0;gap:0}
[data-easy-input][data-ec-narrow] .ec-row .ec-label{display:none}
[data-easy-input][data-ec-tight] .ec-model svg:first-child{display:none}
[data-easy-input][data-ec-tight] .ec-model{padding:0 7px}
[data-easy-input][data-ec-tight] .ec-row{gap:1px}
@media(max-width:768px),(pointer:coarse){
 [data-component="ChatView"][data-easy-chat]{--ec-tap:44px}
 [data-easy-chat] [data-component="InputArea"][data-easy-input]{padding-inline:8px!important;padding-top:4px!important}
 [data-easy-input] [class*="_inputWrapper_"] :is(textarea,[class*="_textareaMirror_"]){
  padding-inline:6px!important;max-height:min(23dvh,145px)!important
 }
 [data-easy-chat] [data-component="MinimalMessage"][data-ec-ready]{padding-inline:7px!important}
 [data-easy-chat] [data-component="MinimalMessage"][data-ec-ready] > [class*="_avatar_"]{left:7px}
 [data-easy-chat][data-ec-paper]:not([data-ec-paper="plain"]) :is([data-component="MinimalMessage"],[data-component="BubbleMessage"]):is([data-part="character"],[data-part="streaming"]) [data-component="MessageContent"]{
  padding:16px clamp(11px,3.7vw,17px) 13px;border-radius:4px 17px 17px 17px
 }
 [data-easy-chat] [data-ec-ready] [data-component="SwipeControls"] button{min-width:40px;min-height:40px}
 .ec-panel button{min-height:44px}
 .ec-panel{padding:8px;grid-template-columns:repeat(2,minmax(0,1fr))}
 .ec-answer{gap:1px}
 .ec-answer button{padding-inline:7px;font-size:12.5px;gap:5px}
 [data-easy-chat][data-ec-paper]:not([data-ec-paper="plain"]) [data-ec-ready][data-ec-sheet]:is([data-part="character"],[data-part="streaming"]) .ec-answer{
  padding:32px 7px 8px;border-radius:0 0 17px 17px
 }
 .ec-row .ec-model{min-height:44px}
 .ec-panel .ec-section{position:sticky;top:-8px;background:var(--ec-bg);z-index:1}
 .ec-panel .ec-section button{min-height:40px}
}
[data-easy-chat] [data-component="MessageContent"] :is([class*="_prose_"], [data-message-prose]) > :is(p, ul, ol, blockquote) {
  font-family: "LumiChat Pretendard","Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif !important;
  font-size: calc(15px * var(--lumiverse-font-scale, 1)) !important;
  font-weight: 400;
  line-height: 1.5 !important;
  letter-spacing: normal;
  word-break: break-all;
  overflow-wrap: anywhere;
}

[data-easy-chat] [data-component="MessageContent"] :is([class*="_prose_"], [data-message-prose]) :is(em, [class*="_proseItalic_"]) {
  font-style: normal !important;
  line-height: 1.5 !important;
}

[data-easy-chat] [data-component="MessageContent"] :is([class*="_prose_"], [data-message-prose]) [class*="_proseDialogue_"] {
  font-weight: inherit !important;
  line-height: 1.5;
}

[data-easy-chat] [data-chat-scroll] :is([data-component="BubbleMessage"], [data-component="MinimalMessage"]):is([data-part="character"], [data-part="streaming"]) [data-component="MessageContent"] :is([class*="_prose_"], [data-message-prose]) > p:not(:last-child) {
  margin-bottom: 1em !important;
}
[data-easy-chat]:is([data-ec-paper="night"],[data-ec-paper="oatmeal"]) :is([data-part="character"],[data-part="streaming"]) [data-component="MessageContent"] :is(em,[class*="_proseItalic_"]) {
  font-style:normal!important;color:var(--ec-note)!important;
}
[data-easy-chat]:is([data-ec-paper="night"],[data-ec-paper="oatmeal"]) :is([data-part="character"],[data-part="streaming"]) [data-component="MessageContent"] :is([class*="_proseDialogue_"],[class*="_proseDialogue_"] em,[class*="_proseDialogue_"] [class*="_proseItalic_"]) {
  color:var(--ec-ink)!important;
}

/* Chat fences only. Leave inline code, cards and the prompt editor alone. */
[data-easy-chat] [data-component="MessageContent"] [class*="_codeBlock_"] {
  --ec-code-size:calc(14px * var(--lumiverse-font-scale,1));
  --ec-code-line:calc(20px * var(--lumiverse-font-scale,1));
  border:0!important;border-radius:0!important;background:transparent!important;
  box-shadow:none!important;backdrop-filter:none!important;overflow:visible;
  margin:0!important;padding:0!important;min-width:0;max-width:100%;
}
[data-easy-chat] [data-component="MessageContent"] [class*="_codeBlock_"]:not(:last-child) {
  margin-bottom:calc(20px * var(--lumiverse-font-scale,1))!important;
}
[data-easy-chat] [data-component="MessageContent"] [class*="_codeBlock_"] > [class*="_codeHeader_"] {
  display:flex;align-items:center;justify-content:space-between;gap:8px;
  box-sizing:border-box;min-height:36px;padding:0 16px!important;
  border:0!important;border-radius:12px 12px 0 0;background:#42413d!important;
}
[data-easy-chat] [data-component="MessageContent"] [class*="_codeBlock_"] [class*="_codeLang_"] {
  font:600 var(--ec-code-size)/1 "LumiChat Pretendard","Pretendard","Apple SD Gothic Neo",system-ui,sans-serif!important;
  color:#85837d!important;text-transform:uppercase;letter-spacing:normal!important;
  overflow:hidden;white-space:nowrap;text-overflow:ellipsis;min-width:0;
}
[data-easy-chat] [data-component="MessageContent"] [class*="_codeBlock_"] [data-code-copy] {
  opacity:1!important;display:flex;align-items:center;justify-content:center;position:relative;
  padding:2px!important;margin:0;box-sizing:border-box;flex:none;gap:0;
  height:20px;width:20px;min-width:0;min-height:0;border:none;border-radius:4px;
  color:#85837d;background:transparent;cursor:pointer;touch-action:manipulation;
}
[data-easy-chat] [data-component="MessageContent"] [class*="_codeBlock_"] [data-code-copy]::before {
  content:"";position:absolute;inset:-8px;
}
[data-easy-chat] [data-component="MessageContent"] [class*="_codeBlock_"] [data-code-copy] svg {
  height:16px;width:16px;flex:none;
}
[data-easy-chat] [data-component="MessageContent"] [class*="_codeBlock_"] [data-code-copy] span {
  position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden;white-space:nowrap;
}
[data-easy-chat] [data-component="MessageContent"] [class*="_codeBlock_"] [data-code-copy]:is(:hover,:focus-visible) {color:#e1e4e8}
[data-easy-chat] [data-component="MessageContent"] [class*="_codeBlock_"] [data-code-copy]:focus-visible {outline:2px solid #e1e4e8}
[data-easy-chat] [data-component="MessageContent"] [class*="_codeBlock_"] [class*="_codeCopied_"] {color:#7ee787!important}
[data-easy-chat] [data-component="MessageContent"] [class*="_codeBlock_"] > pre,
[data-easy-chat] [data-component="MessageContent"] :is([class*="_prose_"],[data-message-prose]) > code {
  display:block;box-sizing:border-box;max-width:100%;overflow:auto;
  border:0!important;border-radius:0 0 12px 12px!important;margin:0!important;
  padding:16px!important;background:#242321!important;box-shadow:none!important;
  font:400 calc(14px * var(--lumiverse-font-scale,1))/calc(20px * var(--lumiverse-font-scale,1)) monospace!important;
  color:#e1e4e8!important;letter-spacing:normal;white-space:pre-wrap!important;
  overflow-wrap:break-word!important;word-break:break-all!important;tab-size:8;
}
[data-easy-chat] [data-component="MessageContent"] :is([class*="_prose_"],[data-message-prose]) > code {
  border-radius:12px!important;margin-bottom:1.25rem!important;
}
[data-easy-chat] [data-component="MessageContent"] [class*="_codeBlock_"] > pre > code {
  display:inline;padding:0!important;border:0!important;background:transparent!important;
  font:inherit!important;color:inherit!important;letter-spacing:inherit!important;
  white-space:inherit!important;overflow-wrap:inherit!important;word-break:inherit!important;tab-size:inherit;
}
[data-easy-chat] [data-component="MessageContent"] [class*="_codeBlock_"] :is(.hljs-keyword,.hljs-selector-tag,.hljs-type,.hljs-literal) {color:#f97583}
[data-easy-chat] [data-component="MessageContent"] [class*="_codeBlock_"] :is(.hljs-string,.hljs-regexp,.hljs-addition) {color:#9ecbff}
[data-easy-chat] [data-component="MessageContent"] [class*="_codeBlock_"] :is(.hljs-title,.hljs-built_in) {color:#b392f0}
[data-easy-chat] [data-component="MessageContent"] [class*="_codeBlock_"] :is(.hljs-attr,.hljs-attribute,.hljs-variable) {color:#79b8ff}
[data-easy-chat] [data-component="MessageContent"] [class*="_codeBlock_"] :is(.hljs-comment,.hljs-quote) {color:#6a737d}
[data-easy-chat] [data-component="MessageContent"] [class*="_codeBlock_"] .hljs-number {color:#ffab70}
[data-easy-chat] [data-component="MessageContent"] [data-ec-info] [class*="_codeLang_"] {
  font-size:0!important;
}
[data-easy-chat] [data-component="MessageContent"] [class*="_codeBlock_"][data-ec-info] {
  --ec-code-line:calc(21.25px * var(--lumiverse-font-scale,1));
}
[data-easy-chat] [data-component="MessageContent"] [class*="_codeBlock_"][data-ec-info] > pre {
  font:400 calc(14.5px * var(--lumiverse-font-scale,1))/var(--ec-code-line) "LumiChat Pretendard","Pretendard",system-ui,sans-serif!important;
  padding:18px 16px!important;
}
[data-easy-chat] [data-component="MessageContent"] [data-ec-info] [class*="_codeLang_"]::after {
  content:"INFO";font-size:var(--ec-code-size);line-height:1;vertical-align:top;
}
[data-easy-chat] [data-component="MessageContent"] [data-ec-round]::before {
  content:attr(data-ec-round);display:block;
  font:400 calc(15px * var(--lumiverse-font-scale,1))/1.5 "LumiChat Pretendard","Pretendard",system-ui,sans-serif;
  margin:0 0 var(--ec-code-line);color:inherit;
}
/* Only the original title row is clipped. Native copy still reads the unmodified code. */
[data-easy-chat] [data-component="MessageContent"] [class*="_codeBlock_"][data-ec-inline-title] > pre > code {
  display:block;clip-path:inset(var(--ec-code-line) 0 0);
  margin-top:calc(-1 * var(--ec-code-line));
}
[data-easy-chat] [data-component="MessageContent"] [data-ec-info] pre code span[class^="hljs-"] {color:inherit}
[data-easy-chat] code::highlight(ec-code-numbers) {color:#ffab70}
[data-easy-chat] code::highlight(ec-info-date) {color:#f4d1a1}
[data-easy-chat] code::highlight(ec-info-place) {color:#8bd9c1}

/* A one-tap note shortcut never shows the intermediate native tool list.
   Animate only the note surface; no second height or scroll transition. */
[data-easy-input][data-ec-note-routing] :is([data-composer-popover],.ec-tool-head,.ec-writing){
 display:none!important;transition:none!important;animation:none!important
}
[data-easy-input] > [class*="_panel_"]:has(textarea[name="authors-note"]){
 animation:none!important;transition:none!important
}
@media(prefers-reduced-motion:no-preference){
 [data-easy-input] > [class*="_panel_"]:has(textarea[name="authors-note"]){
  animation:ec-reveal-note 105ms ease-out both!important
 }
}
@keyframes ec-reveal-note{from{opacity:.76;transform:translateY(4px)}to{opacity:1;transform:none}}
[data-easy-input] .ec-note[aria-expanded="true"]{
 background:var(--ec-wash);color:var(--ec-accent)
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-easy-input] > [class*="_panel_"]:has(textarea[name="authors-note"]){
 --lumiverse-text:var(--paw-text);--lumiverse-text-dim:var(--paw-soft);--lumiverse-text-muted:var(--paw-soft);
 --lumiverse-text-hint:var(--paw-soft);--lumiverse-border:var(--paw-rim);--lumiverse-fill-hover:var(--paw-ui);
 --lumiverse-primary:var(--paw-key);--lumiverse-primary-020:var(--paw-key);
 color:var(--paw-text);background:var(--paw-chip);border-color:var(--paw-rim)
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-easy-input] > [class*="_panel_"]:has(textarea[name="authors-note"]) :is(textarea,select,input){
 color:var(--paw-text);background-color:var(--paw-ui);border-color:var(--paw-rim)
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-easy-input] > [class*="_panel_"]:has(textarea[name="authors-note"]) button{color:var(--paw-soft)}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-easy-input] > [class*="_panel_"]:has(textarea[name="authors-note"]) select option{
 color:var(--paw-text);background:var(--paw-ui)
}
.ec-panel .ec-pages button[hidden]{display:none!important}
.ec-panel .ec-animals.ec-pages .ec-chip{height:19px;width:19px;box-shadow:inset 0 0 0 1px #ffffff43}
.ec-panel .ec-pages button[data-page="plain"] .ec-chip,.ec-panel .ec-old-paper [data-ec-paper="plain"]{
 background:linear-gradient(135deg,transparent 45%,var(--ec-muted) 47% 53%,transparent 55%)
}
.ec-panel .ec-animals.ec-pages button{gap:5px;min-height:48px}
[data-ec-narrow] .ec-panel .ec-animals.ec-pages .ec-chip{width:16px;height:16px}
[data-ec-narrow] .ec-panel .ec-animals.ec-pages button svg{height:11px;width:11px;top:2px;right:2px}
[data-ec-tight] .ec-panel .ec-animals.ec-pages button{flex-direction:column;font-size:11.5px;min-height:46px;gap:2px}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"])[data-ec-surface="plain"]{--ec-paper:transparent;--ec-ink:var(--paw-text);--ec-note:var(--paw-soft);--ec-link:var(--paw-key)}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"])[data-ec-surface="plain"] [data-ec-sheet][data-part="character"] :is([data-component="MessageContent"],.ec-answer){
 box-shadow:none!important
}

[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"])[data-ec-surface="sky"]{--ec-paper:#e9fdff;--ec-ink:#09090b;--ec-note:#606b70;--ec-link:#006475}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"])[data-ec-surface="oatmeal"]{--ec-paper:#f4ebda;--ec-ink:#32281e;--ec-note:#706052;--ec-link:#80501f}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"])[data-ec-surface="night"]{--ec-paper:#152c2d;--ec-ink:#f6f7f7;--ec-note:#8d9a9e;--ec-link:#92ded3}
`;
function readingStyles(ctx){
 if(!ctx.assets?.url)return '';
 return [['regular',400],['semibold',600]].map(([name,weight])=>{
  const url=ctx.assets.url('pretendard-'+name+'.woff2');
  return '@font-face{font-family:"LumiChat Pretendard";font-weight:'+weight+';font-style:normal;font-display:swap;src:url("'+url+'") format("woff2")}';
 }).join('\n');
}

// Decorations stay outside the message text. The native copy and edit paths
// continue to see the exact Markdown and the original first line.
function codeMarks(){
 const registry=typeof Highlight==='function'&&typeof CSS!=='undefined'&&CSS.highlights;
 const layers=new Map();
 function layer(name){
  if(!registry)return null;
  const marks=new Highlight();
  layers.set(name,marks);registry.set(name,marks);return marks;
 }
 const ranges=layer('ec-code-numbers'),dates=layer('ec-info-date'),places=layer('ec-info-place');
 function dispose(){
  for(const [name,marks] of layers){
   if(registry.get(name)===marks)registry.delete(name);
   marks.clear();
  }
 }
 function watch(card){
  const tracked=new Map();
  const selector='[data-component="MessageContent"] [class*="_codeBlock_"]';
  function clear(box){
   for(const [layer,item] of tracked.get(box)?.marks||[])layer.delete(item);
   tracked.delete(box);
   for(const key of ['ecRound','ecInfo','ecInlineTitle','ecLongTurn'])delete box.dataset[key];
  }
  function refresh(){
   const here=new Set(card.querySelectorAll(selector));
   for(const box of tracked.keys())if(!here.has(box))clear(box);
   for(const box of here){
    const code=box.querySelector(':scope > pre > code');
    const label=box.querySelector(':scope > [class*="_codeHeader_"] > [class*="_codeLang_"]');
    if(!code||!label){clear(box);continue}
    const text=code.textContent||'',lang=label.textContent.trim();
    const last=tracked.get(box);
    if(last&&last.code===code&&last.lang===lang&&last.text===text&&last.first===code.firstChild&&
       last.info===box.hasAttribute('data-ec-info')&&last.inline===box.hasAttribute('data-ec-inline-title')&&
       last.round===box.dataset.ecRound)continue;
    clear(box);
    const plain=/^(text|txt|plain(?:text)?|info)?$/i.test(lang);
    const heading=/^\s*(?:🌐\uFE0F?\s*\[?\s*(\d{1,10})\s*\]?\s*)?INFO\s*$/i;
    const header=lang.match(heading),end=text.indexOf('\n');
    const first=plain&&end>0&&end<48?text.slice(0,end).match(heading):null;
    const inline=!!first,info=!!(header||first);
    const turn=first?.[1]||header?.[1],round=turn?'🌐'+turn:undefined;
    if(info)box.dataset.ecInfo='';
    if(inline)box.dataset.ecInlineTitle='';
    if(round)box.dataset.ecRound=round;
    box.toggleAttribute('data-ec-long-turn',!!turn&&turn.length>5);
    const marks=[];
    tracked.set(box,{code,first:code.firstChild,text,lang,marks,round,info,inline});
    if(!ranges||(!plain&&!info)||text.length>48000)continue;
    // Match entire fields before assigning text ranges. A syntax highlighter
    // can split a single line across several nodes while a reply is growing.
    const spans=[];
    const firstBody=inline?end+1:0;
    const tokens=info
     ? /(?:^[ \t]*『[^』\r\n]*(?:』|$))|(?:^[ \t]*[▸▹▶►•‣·∙●▪][ \t]*[^\r\n:：]{1,80}?(?=[ \t]*[:：]))|\b\d+(?:\.\d+)?\b/gm
     : /\b\d+(?:\.\d+)?\b/g;
    for(const m of text.matchAll(tokens)){
     if(m.index<firstBody)continue;
     const value=m[0].trimStart();
     const layer=value.startsWith('『')?dates:/^\d/.test(value)?ranges:places;
     spans.push({start:m.index,end:m.index+m[0].length,layer});
     if(spans.length>=512)break;
    }
    const walker=document.createTreeWalker(code,4);
    let offset=0,i=0;
    for(let node=walker.nextNode();node&&i<spans.length;node=walker.nextNode()){
     const limit=offset+node.length;
     while(i<spans.length&&spans[i].start<limit){
      const s=spans[i];
      if(limit>offset){
       const r=document.createRange();
       r.setStart(node,Math.max(0,s.start-offset));r.setEnd(node,Math.min(node.length,s.end-offset));
       marks.push([s.layer,r]);s.layer.add(r);
      }
      if(s.end>limit)break;
      i++;
     }
     offset=limit;
    }
   }
  }
  refresh();
  const observer=new MutationObserver(changes=>{
   if(changes.some(c=>c.target.parentElement?.closest('[data-component="MessageContent"]')||
     c.target.matches?.('[data-component="MessageContent"]')||
     [...c.addedNodes,...c.removedNodes].some(n=>n.nodeType===1&&(n.matches('[data-component="MessageContent"]')||n.querySelector('[data-component="MessageContent"]')))))refresh();
  });
  observer.observe(card,{subtree:true,childList:true,characterData:true});
  return ()=>{observer.disconnect();for(const box of tracked.keys())clear(box)};
 }
 return {watch,dispose};
}

const paths = {
 moon:'M20.8 14.1A9 9 0 0 1 9.9 3.2a9 9 0 1 0 10.9 10.9Z',
 sun:'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
 check:'m5 12 4 4L19 6',
 plus:'M12 5v14M5 12h14', bolt:'M14 2 4 14h7l-1 8 10-13h-8l2-7Z',
 note:'M6 3h13a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM3 8h4m-4 8h4M10 8h6m-6 4h4',
 link:'M10 13a5 5 0 0 0 7.5 0l3-3a5 5 0 0 0-7-7L12 4.5M14 11a5 5 0 0 0-7.5 0l-3 3a5 5 0 0 0 7 7l1.5-1.5',
 down:'m6 9 6 6 6-6',regen:'M20 11a8 8 0 1 0-1.3 6.1M20 4v7h-7',
 play:'M6 4v16l13-8Z',more:'M5 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2m7 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2m7 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2',
 back:'M3 12h17M9 6l-6 6 6 6',settings:'M4 7h8m4 0h4M4 17h3m4 0h9M12 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0M7 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0',
 close:'m6 6 12 12M6 18 18 6',chat:'M4 4h16v13H9l-5 4V4Z'
};
const tag=(name,cls,text)=>{
 const e=document.createElement(name);
 if(cls)e.className=cls;
 if(text)e.textContent=text;
 return e;
};
function icon(key){
 const ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
 for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linejoin':'round','stroke-linecap':'round','aria-hidden':'true'}))svg.setAttribute(k,v);
 path.setAttribute('d',paths[key]||paths.chat);svg.append(path);return svg;
}
function makeButton(text,sym,cb,cls='',show=true){
 const b=tag('button',cls);b.type='button';b.title=text;b.setAttribute('aria-label',text);
 if(sym)b.append(icon(sym));
 if(show)b.append(tag('span','ec-label',text));
 b.addEventListener('click',e=>{e.stopPropagation();cb(e)});
 return b;
}
const flag=(el,k,v)=>{if(el.hasAttribute(k)!==!!v)el.toggleAttribute(k,!!v)};
const cell='[data-component="MinimalMessage"],[data-component="BubbleMessage"]';
const menuNames={home:'홈',regen:'재생성',continue:'계속 쓰기',oneliner:'대리 작성',persona:'페르소나',connections:'연결 전환',connectionsPicker:'연결 선택기',lorebook:'로어북',addons:'페르소나 애드온',guides:'유도 생성',quickReplies:'빠른 답장',tools:'채팅 도구',extras:'부가 기능',selectMessages:'메시지 선택',promptVariables:'프롬프트 변수',altFields:'대체 필드'};
const writingIds=['quickReplies','oneliner','guides'];
const paperKey='lumi_chat_easy:paper:v1';
const papers={sky:'하늘',oatmeal:'오트밀',night:'밤바다',plain:'기본'};
function loadPaper(){
 try{
  const value=window.localStorage.getItem(paperKey);
  if(Object.hasOwn(papers,value))return value;
  if(value==='lilac')return 'plain';
 }catch{}
 return 'sky';
}
function paperChip(id){
 const chip=tag('span','ec-chip');chip.dataset.ecPaper=id;
 chip.setAttribute('aria-hidden','true');return chip;
}
function shortcutKey(b){
 const name=b.textContent.trim();
 if(/^(작가 노트|Author[’']?s Note)$/i.test(name)||b.querySelector('.lucide-sticky-note'))return 'note';
 if(/^(채팅 설정|그룹 설정|Chat Settings|Group Settings)$/i.test(name)||b.querySelector('.lucide-settings-2'))return 'settings';
 return null;
}
const label=b=>b?.getAttribute('aria-label')||b?.title||'';
const toolsQuery='[data-composer-popover]';
const toolTitles={persona:'페르소나',extras:'부가 기능',tools:'채팅 도구',quickReplies:'빠른 답장',
 guides:'유도 생성',addons:'페르소나 애드온',altFields:'대체 필드',connections:'연결 전환',lorebook:'로어북'};
// Only native popover toggles may be used to close a panel. Never dispatch
// an action from a previously opened panel or a content/menu button.
function openedTool(area){
 if(!area.hasAttribute('data-easy-input')||
    !area.querySelector('[data-composer-popover][class*="_popoverSlotOpen_"]'))return null;
 for(const b of area.querySelectorAll('[data-composer-action] button[class*="_actionBtnActive_"]')){
  const key=b.closest('[data-composer-action]').dataset.composerAction;
  if(Object.hasOwn(toolTitles,key)&&!b.disabled)return {b,key,title:toolTitles[key]};
 }
 return null;
}
// Keep the conversation aligned with the lower edge of the readable area.
// A fresh composer press arms the keyboard. Reading messages never arms it.
function followKeyboard(view,area,enabled,chatKey){
 const viewport=window.visualViewport;
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 const fieldSelector='textarea[name="chat-message"]';
 const activation=window.PointerEvent?'pointerdown':'touchstart';
 const mobile=()=>document.documentElement.matches('[data-platform="android"],[data-tauri-mobile],[data-ios-pwa]')||
  window.matchMedia?.('(any-pointer: coarse)')?.matches||/Android|iPhone|iPad/i.test(navigator.userAgent);
 let session=null,raf=0,deadline=0,probe=0,motion=null;
 const watch=new ResizeObserver(()=>{
  if(!session)return;
  cancelAnimationFrame(raf);adjust();
 });
 const insets=new MutationObserver(schedule);
 function read(list){
  const box=list.getBoundingClientRect();
  const scale=box.height/list.clientHeight||1;
  return {height:list.clientHeight,width:list.clientWidth,screen:viewport?.height||window.innerHeight,
   inset:parseFloat(getComputedStyle(area).bottom)||0,scale};
 }
 function finishMotion(){
  if(!motion)return;
  const {animations,surface,begin}=motion;
  motion=null;
  if(begin)cancelAnimationFrame(begin);
  for(const a of animations)a.cancel();
  surface.removeAttribute('data-ec-slide');
 }
 // If Android supplies the actual keyboard frames we use them directly.
 // The host already positions the composer above the IME. Only ease message
 // rows on abrupt resizes so the field is usable on the first new frame.
 // No per-frame writes to the scroll position or inherited CSS variables.
 function slide(list,delta){
  if(!delta||reduced?.matches)return;
  let from=delta;
  if(motion){
   if(Math.abs(delta)<85&&Math.sign(delta)===Math.sign(motion.from))return;
   const p=motion.animations[0].effect?.getComputedTiming().progress??1;
   from+=motion.from*(1-p);
   finishMotion();
  }else if(Math.abs(delta)<85)return;
  if(Math.abs(from)<4)return;
  const surface=list.querySelector('[data-virtual-index]')?.parentElement;
  if(!surface||surface===list)return;
  const nodes=surface.querySelectorAll(':scope > [data-virtual-index] > :not([data-spindle-mount])');
  if(!nodes.length||typeof nodes[0].animate!=='function')return;
  const animations=[];
  const state=motion={surface,animations,from};
  surface.setAttribute('data-ec-slide','');
  const frames=[{translate:'0 '+from+'px'},{translate:'0 0px'}];
  const timing={duration:Math.min(235,155+Math.abs(from)*.23),easing:'cubic-bezier(.24,.08,.22,1)',fill:'both'};
  try{
   // The IME resize can block a frame. Start on the first new paint so
   // that this pause does not consume the entire animation on a busy phone.
   for(const node of nodes){
    const a=node.animate(frames,timing);
    animations.push(a);a.pause();a.currentTime=0;
   }
   const done=()=>{if(motion===state)finishMotion()};
   animations[0].onfinish=done;
   animations[0].oncancel=done;
   state.begin=requestAnimationFrame(()=>{
    if(motion!==state)return;
    state.begin=0;
    for(const a of animations)a.play();
   });
  }catch{finishMotion()}
 }
 function detach(){
  if(!session)return;
  const list=session.list;session=null;
  clearTimeout(deadline);clearTimeout(probe);cancelAnimationFrame(raf);raf=0;
  watch.disconnect();insets.disconnect();
  list.removeEventListener('scroll',scrolled);
  list.removeEventListener('touchstart',reading,true);
  list.removeEventListener('pointerdown',reading,true);
  window.removeEventListener('resize',schedule);
  viewport?.removeEventListener('resize',schedule);
  window.removeEventListener('lumiverse:keyboard-viewport',schedule);
  window.removeEventListener('pagehide',stop);
 }
 function stop(){detach();finishMotion()}
 function reading(){
  if(session&&!session.open)stop();
 }
 // Rebase after an actual scroll, including momentum. Never write scrollTop
 // from a scroll handler. The OS may clamp to the end before resize fires.
 function rebase(s,max){
  const current=s.list.scrollTop;
  if(Math.abs(current-s.goal)<=1)return;
  const clamp=Math.abs(current-max)<=1&&max!==s.max&&
    (s.goal>max||Math.abs(s.goal-s.max)<=1);
  if(clamp)return;
  s.origin=current-s.lift;s.goal=current;s.max=max;s.pending=0;
 }
 function scrolled(){
  if(!session)return;
  const {list}=session;
  rebase(session,Math.max(0,list.scrollHeight-list.clientHeight));
 }
 function start(e){
  if(!enabled()||!e.target.matches(fieldSelector)||e.target.disabled||e.target.readOnly)return;
  if(e.touches&&e.touches.length!==1)return;
  // Phone Link delivers a mouse press to the Android WebView.
  if(e.type==='pointerdown'&&(e.isPrimary===false||e.button>0||
     (!['touch','pen'].includes(e.pointerType)&&!mobile())))return;
  const list=area.parentElement.querySelector('[data-component="MessageList"]')||view.querySelector('[data-chat-scroll]');
  if(!list?.clientHeight||Math.abs((viewport?.scale||1)-1)>.02)return;
  if(session?.list===list&&session.field===e.target&&session.open)return;
  detach();
  const base=read(list);
  session={list,field:e.target,key:chatKey(),base,origin:list.scrollTop,goal:list.scrollTop,
   max:Math.max(0,list.scrollHeight-list.clientHeight),lift:0,pending:0,open:false,resized:false};
  list.addEventListener('scroll',scrolled,{passive:true});
  list.addEventListener('touchstart',reading,{passive:true,capture:true});
  list.addEventListener('pointerdown',reading,{passive:true,capture:true});
  watch.observe(list);watch.observe(area);
  insets.observe(area.parentElement,{attributes:true,attributeFilter:['style']});
  window.addEventListener('resize',schedule);
  viewport?.addEventListener('resize',schedule);
  window.addEventListener('lumiverse:keyboard-viewport',schedule);
  window.addEventListener('pagehide',stop);
  deadline=setTimeout(stop,1500);
  schedule();
 }
 function schedule(){
  if(session&&!raf)raf=requestAnimationFrame(adjust);
 }
 function adjust(){
  raf=0;
  const s=session;
  if(!s)return;
  const {list,base,field}=s;
  if(!enabled()||!list.isConnected||!field.isConnected||s.key!==chatKey()||
     Math.abs((viewport?.scale||1)-1)>.02)return stop();
  const now=read(list);
  if(Math.abs(now.width-base.width)>40||!now.height)return stop();
  const resized=base.height-now.height;
  const screen=(base.screen-now.screen)/base.scale;
  const inset=now.inset-base.inset;
  // A resizing WebView already paid the full keyboard height. Never add
  // visualViewport shrink or application padding on top of that.
  if(resized>2)s.resized=true;
  let lift=Math.max(0,s.resized?resized:inset>2?inset:screen);
  if(!s.open){
   if(document.activeElement!==field||lift<(mobile()?3:48))return;
   s.open=true;clearTimeout(deadline);
  }
  const max=Math.max(0,list.scrollHeight-list.clientHeight);
  rebase(s,max);
  if(lift<=2||(!s.resized&&screen<=2&&inset<=2))lift=0;
  const delta=lift-s.lift;
  if(Math.abs(delta)<.5&&lift>0&&!(s.pending>performance.now()&&max>s.max))return;
  const target=s.origin+lift;
  const y=Math.max(0,Math.min(max,target));
  const prev=s.goal;
  if(Math.abs(list.scrollTop-y)>.5)list.scrollTop=y;
  s.goal=list.scrollTop;s.max=max;s.lift=lift;
  s.pending=target>max+1&&!s.resized?performance.now()+300:0;
  if(Math.abs(s.goal-prev)>.5)slide(list,s.goal-prev);
  if(!lift)detach();
 }
 function blur(e){
  if(session?.field!==e.target)return;
  if(!session.open)return stop();
  // A tap, Back and a delayed IME dismissal need the same geometry check.
  const state=session;let n=0;
  clearTimeout(probe);
  function check(){
   if(state!==session)return;
   schedule();
   if(n<4)probe=setTimeout(check,[80,165,320,550][n++]);
  }
  check();
 }
 area.addEventListener(activation,start,{capture:true,passive:true});
 area.addEventListener('focusin',schedule);
 area.addEventListener('focusout',blur);
 return ()=>{
  stop();area.removeEventListener(activation,start,true);
  area.removeEventListener('focusin',schedule);area.removeEventListener('focusout',blur);
 };
}
// The host may keep its button mounted after a virtual list resize or a
// keyboard dismissal. Only suppress that local button. Never move the list.
function watchChatEnd(view,area,latest){
 const dock=area.parentElement,viewport=window.visualViewport;
 let list=null,space=null,frame=0,stopped=false;
 const schedule=()=>{
  if(!frame&&!stopped)frame=requestAnimationFrame(measure);
 };
 const size=new ResizeObserver(schedule);
 const structure=new MutationObserver(schedule);
 const rows=new MutationObserver(schedule);
 function bind(el,box){
  list?.removeEventListener('scroll',schedule);
  size.disconnect();rows.disconnect();
  list=el;space=box;
  size.observe(area);
  if(list){
   list.addEventListener('scroll',schedule,{passive:true});
   size.observe(list);
   rows.observe(list,{childList:true});
   if(space){size.observe(space);rows.observe(space,{childList:true})}
  }
 }
 function atEnd(){
  if(!list?.clientHeight||!view.hasAttribute('data-easy-chat'))return false;
  if(list.scrollHeight-list.clientHeight-list.scrollTop<=48)return true;
  // The safe zone after the last message may outlive the on-screen
  // keyboard. Check the end sentinel, not the last recycled row in view.
  const tail=list.querySelector('[data-virtual-index][data-item-type="bottom"]');
  let edge=tail;
  if(!edge){
   const id=latest();
   const last=space?.lastElementChild;
   if(!id||last?.dataset.messageId!==id||!last.hasAttribute('data-virtual-index'))return false;
   edge=last;
  }
  const rect=list.getBoundingClientRect(),input=area.getBoundingClientRect();
  let limit=rect.bottom;
  if(input.height>0&&input.top>rect.top)limit=Math.min(limit,input.top);
  const bottom=edge.getBoundingClientRect().bottom;
  return bottom>rect.top&&bottom<=limit+12;
 }
 function measure(){
  frame=0;
  if(stopped||!area.isConnected)return;
  const el=dock.querySelector(':scope > [data-component="MessageList"],:scope > [data-chat-scroll="true"]')||
   view.querySelector('[data-chat-scroll="true"]');
  const box=el?.querySelector(':scope > [class*="_virtualSpace_"]')||
   el?.querySelector('[data-virtual-index]')?.parentElement||null;
  if(el!==list||box!==space)bind(el,box);
  flag(view,'data-ec-at-tail',atEnd());
 }
 structure.observe(dock,{childList:true,attributes:true,attributeFilter:['style']});
 window.addEventListener('lumiverse:keyboard-viewport',schedule);
 viewport?.addEventListener('resize',schedule);
 schedule();
 return {schedule,stop(){
  stopped=true;cancelAnimationFrame(frame);
  list?.removeEventListener('scroll',schedule);
  structure.disconnect();rows.disconnect();size.disconnect();
  window.removeEventListener('lumiverse:keyboard-viewport',schedule);
  viewport?.removeEventListener('resize',schedule);
  view.removeAttribute('data-ec-at-tail');
 }};
}
const animalThemes={cat:'가디안의 창가',field:'이브이의 소풍',sea:'등꽃 아래 별밤'};
const animalKey='lumi_chat_easy:animals:v1:';
function loadAnimal(part){
 try{
  const id=window.localStorage.getItem(animalKey+part);
  if(id==='off'||Object.hasOwn(animalThemes,id))return id;
 }catch{}
 return 'cat';
}
function saveAnimal(part,id){
 try{window.localStorage.setItem(animalKey+part,id)}catch{}
}
// Use only the active character theme's bundled strip. The dialog never invokes a chat action.
const runGroups={
 cat:['랄토스 · 마릴 · 마휘핑 · 디안시','271/62','#fffaf6','#483331','#f8ebe5'],
 field:['마이농 · 플러시 · 피츄 · 피카츄','340/82','#fffdf4','#3c3526','#e8eecf'],
 sea:['미츠리 · 무이치로 · 시노부 · 기유','276/62','#1b2b44','#f4f2fc','#272e50']
};
function runStyles(id,asset){
 const [,ratio,paper,ink,lane]=runGroups[id];
 return '[data-easy-chat][data-ec-paper="'+id+'"],dialog.ec-run-preview[data-group="'+id+'"]{--ec-run:'+asset('runners')+';--run-ratio:'+ratio+';--run-paper:'+paper+';--run-ink:'+ink+';--run-lane:'+lane+'}';
}
function mountRunners(){
 let button=null,dialog=null,theme=null;
 function closeArt(){
  const box=dialog;if(!box)return;
  dialog=null;if(box.open)box.close();box.remove();
 }
 function openArt(){
  if(!theme||dialog||!button?.isConnected)return;
  const box=tag('dialog','ec-run-preview'),title=animalThemes[theme];
  const head=tag('header'),body=tag('section'),art=tag('div','ec-run-art');
  const close=makeButton('그림 닫기','',closeArt,'',false);
  close.textContent='×';close.autofocus=true;
  head.append(tag('span','',title),close);
  body.append(art,tag('p','',runGroups[theme][0]));
  box.dataset.group=theme;box.setAttribute('aria-label',title+' · 달리는 친구들');box.append(head,body);
  box.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();closeArt()}});
  box.addEventListener('cancel',e=>{e.preventDefault();closeArt()});
  box.addEventListener('close',()=>{if(dialog===box)closeArt()});
  box.addEventListener('click',e=>{e.stopPropagation();if(e.target===box)closeArt()});
  dialog=box;
  try{document.body.append(box);box.showModal();close.focus({preventScroll:true})}catch{closeArt()}
 }
 function clear(){
  closeArt();button?.remove();button=null;theme=null;
 }
 function update(host,id){
  if(!host||!Object.hasOwn(runGroups,id)){if(button)clear();return}
  if(button?.parentNode===host&&theme===id)return;
  clear();theme=id;
  button=makeButton(runGroups[id][0]+' 크게 보기','',openArt,'ec-runners',false);
  button.setAttribute('aria-haspopup','dialog');
  host.append(button);
 }
 return {clear,update};
}

function animalStyles(ctx){
 if(!ctx.assets?.url)return '';
 try{
  let rules='';
  for(const id of Object.keys(animalThemes)){
   const image=file=>'url("'+ctx.assets.url(file)+'")';
   const asset=what=>image('season-'+id+'-'+what+'.png');
   rules+=runStyles(id,asset);
   rules+='[data-easy-chat][data-ec-paper="'+id+'"],.ec-panel [data-swatch="'+id+'"]{--ec-scene:'+image('lumi-seasons-v1.webp')+';--ec-sides:'+asset('sides')+';--ec-pal:'+asset('pal')+';--ec-trail:'+asset('trail')+'}';
   rules+='@media (max-resolution:1.4dppx){[data-easy-chat][data-ec-paper="'+id+'"],.ec-panel [data-swatch="'+id+'"]{--ec-scene:'+image('lumi-seasons-small-v1.webp')+'}}';
   if(id==='field')rules+='#mari-token-receipt[data-ec-critters="field"]{--ec-animal-icons:'+image('paw-field-icons.png')+'}';
  }
  return rules+animalCSS;
 }catch{return ''}
}

const animalCSS=`/* Only change the five usage marks. Ticket dimensions, text, billing,
   built-in contrast and the original details remain owned by the receipt. */
#mari-token-receipt[id][data-ec-ticket]:is([data-ec-critters="cat"],[data-ec-critters="field"],[data-ec-critters="sea"]) .lp-items .lp-label .lp-icon {
 background:transparent var(--ec-animal-icons) var(--ec-at,0px) center / 100px 20px no-repeat!important;
 border-radius:0!important;color:transparent!important;
 font-size:0!important;text-shadow:none!important
}
#mari-token-receipt[data-ec-critters] .lp-icon.mint{--ec-at:-20px}
#mari-token-receipt[data-ec-critters] .lp-icon.blue{--ec-at:-40px}
#mari-token-receipt[data-ec-critters] .lp-icon.rose{--ec-at:-60px}
#mari-token-receipt[data-ec-critters] .lp-icon.violet{--ec-at:-80px}

/* Theme chooser stays in the existing composer menu. */
.ec-panel:has(.ec-animals){grid-template-columns:1fr}
.ec-panel .ec-animals{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;grid-column:1/-1}
.ec-panel .ec-animals button{position:relative;flex-direction:column;justify-content:center;padding:6px 3px;gap:4px;
 border:1px solid var(--ec-line);border-radius:11px;font-size:12px;font-weight:500;text-align:center;min-width:0}
.ec-panel .ec-animals button[aria-pressed="true"]{border-color:var(--ec-accent);background:var(--ec-wash)}
.ec-panel .ec-animals button[aria-pressed="false"] svg{display:none}
.ec-panel .ec-animals button svg{position:absolute;right:4px;top:4px;color:var(--ec-bg);background:var(--ec-accent);border-radius:50%;width:14px;height:14px;padding:1px}
.ec-panel .ec-animals .ec-original{display:grid;place-items:center;height:24px;color:var(--ec-muted);font-weight:700;letter-spacing:2px}
.ec-panel .ec-animals .ec-old-paper{height:39px;display:grid;place-items:center}
.ec-panel .ec-animals .ec-old-paper .ec-chip{width:25px;height:25px}
.ec-panel .ec-group.ec-animal-heading{margin-top:0;padding:4px 5px;border:0}
.ec-panel .ec-paint-head.ec-animal-heading{position:sticky;top:-11px;padding:2px 0;z-index:1;background:var(--ec-bg)}
.ec-panel .ec-animal-heading .ec-done{color:var(--ec-accent);font-weight:700}
@media(max-width:510px){
 .ec-panel .ec-animals{gap:4px}
 .ec-panel .ec-animals button{font-size:11.5px}
 .ec-panel .ec-animals .ec-scenery,.ec-panel .ec-animals .ec-old-paper{height:30px}
 .ec-panel .ec-paint-head.ec-animal-heading{top:-8px}
}
@media(max-width:359px){.ec-panel .ec-animals{grid-template-columns:repeat(2,minmax(0,1fr))}}

[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-spindle-mount="chat_top_dock"]{
 background:var(--paw-ui)!important;color:var(--paw-text);border-bottom-color:color-mix(in srgb,var(--paw-soft) 26%,transparent)
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-spindle-mount="chat_top_dock"] [class*="_toolbarBtn_"]{color:var(--paw-soft)}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-spindle-mount="chat_top_dock"] :is([class*="_toolbarBtn_"]:hover,[class*="_toolbarBtnActive_"]){
 background:var(--paw-chip);color:var(--paw-key)
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="ScrollToBottom"]{
 --lumiverse-primary-deep:var(--paw-send);--lumiverse-primary-deep-contrast:var(--paw-on);
 background:var(--paw-chip);color:var(--paw-soft);box-shadow:0 2px 9px #20150e24
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="ScrollToBottom"]:hover{background:var(--paw-over);color:var(--paw-on)}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready]:is([data-part="character"],[data-part="streaming"]){
 --ec-text:var(--paw-band-text);--ec-muted:var(--paw-band-text);--ec-wash:var(--paw-chip)
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready] [class*="_name_"]{color:var(--paw-band-text)!important}

[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready] [data-component="SwipeControls"]{
 --lumiverse-text:var(--paw-band-text);--lumiverse-text-dim:var(--paw-band-text);
 --lumiverse-text-muted:var(--paw-band-text);--lumiverse-accent:var(--paw-light);color:var(--paw-band-text)
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready] [data-component="SwipeControls"] button:not(:disabled){color:var(--paw-band-text)}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready] [data-component="SwipeControls"] button:not(:disabled):hover{background:var(--paw-chip)}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready][data-part="user"]:is([data-component="MinimalMessage"],[data-component="BubbleMessage"]):not(:is([class*="_hidden_"],[class*="_selected_"],[class*="_highlight_"])){
 background:var(--paw-user)!important;color:var(--paw-text);
 --ec-text:var(--paw-text);--ec-muted:var(--paw-soft);--ec-wash:color-mix(in srgb,var(--paw-text) 8%,transparent);
 --long-message-fade-color:var(--paw-user);
 box-shadow:none!important
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready][data-part="user"] [class*="_name_"]{color:var(--ec-text)!important}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready][data-part="user"] [class*="_metaPill_"]{
 color:var(--paw-soft)!important;background:var(--paw-ui)!important;border-color:transparent
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready][data-part="user"] [data-component="MessageContent"]{
 --lumiverse-text:var(--ec-text);--lumiverse-text-muted:var(--ec-muted);--lumiverse-text-dim:var(--ec-muted);
 --lumiverse-prose-bold:var(--ec-text);--lumiverse-prose-dialogue:var(--ec-text);--lumiverse-prose-italic:var(--ec-muted);
 --lumiverse-primary-text:var(--paw-key);--lumiverse-border:color-mix(in srgb,var(--ec-muted) 30%,transparent);
 color:var(--ec-text)!important
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready][data-ec-sheet] .ec-answer button:is(:hover,:focus-visible){background:var(--ec-wash);color:var(--ec-link)}
/* Composer controls only. Native writing, profile and shortcut popovers
   retain their own contrast, as do stop, queued-send and confirmation states. */
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="InputArea"][data-easy-input]{
 --ec-bg:var(--paw-ui);--ec-text:var(--paw-text);--ec-muted:var(--paw-soft);
 --ec-accent:var(--paw-key);--ec-wash:var(--paw-chip);--ec-line:color-mix(in srgb,var(--paw-soft) 26%,transparent);
 background:var(--paw-ui)!important;border-color:transparent!important;
 box-shadow:0 3px 12px #140d1721!important
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="InputArea"][data-easy-input]:focus-within{
 border-color:transparent!important;box-shadow:0 4px 14px #140d1730!important
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-easy-input] textarea[name="chat-message"]{
 color:var(--paw-text)!important;-webkit-text-fill-color:var(--paw-text)!important;
 caret-color:var(--paw-key)!important;background:transparent!important
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-easy-input] textarea[name="chat-message"]::placeholder{
 color:var(--paw-soft)!important;-webkit-text-fill-color:var(--paw-soft)!important;opacity:1!important
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-easy-input] textarea[name="chat-message"]::selection{background:color-mix(in srgb,var(--paw-key) 27%,transparent)}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-easy-input] [class*="_sendBtnShell_"]{
 --lumiverse-primary:var(--paw-send);--lumiverse-primary-hover:var(--paw-over);--lumiverse-primary-contrast:var(--paw-on)
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-easy-input] .ec-row .ec-model{
 background:var(--paw-chip);color:var(--paw-text);box-shadow:none
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-easy-input] .ec-row .ec-model:hover{background:color-mix(in srgb,var(--paw-chip) 89%,var(--paw-key))}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-easy-input] .ec-row .ec-plus{color:var(--paw-key);border-color:color-mix(in srgb,var(--paw-key) 40%,transparent)}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-easy-input] .ec-row .ec-plus[aria-expanded="true"]{color:var(--paw-on);background:var(--paw-send)}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-easy-input] .ec-panel{background:var(--paw-ui);box-shadow:0 6px 28px #130f2138}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-easy-input] :is(.ec-panel,.ec-row) button:focus-visible{outline:2px solid var(--paw-key);outline-offset:-2px}

[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready]:is([data-part="character"],[data-part="streaming"]) [data-component="MessageContent"]:not(:has(.lsc-look[data-view="styled"])){
 border-radius:18px 18px 0 0!important;
 box-shadow:none!important
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready][data-ec-sheet][data-part="character"] .ec-answer{
 box-shadow:none!important
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready] [class*="_metaPill_"] :is([class*="_metaSegment_"],[class*="_metaDot_"]){color:inherit}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready] [class*="_avatar_"]{border-color:var(--paw-rim)}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready] [aria-controls="mari-token-receipt"]{color:var(--paw-soft)}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready][data-part="user"] .ec-answer{color:var(--paw-soft)}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready] [class*="_metaPill_"]{
 color:var(--paw-soft)!important;background:var(--paw-ui)!important;border:1px solid transparent!important
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready][data-part="character"] [data-spindle-mount="message_body_after"]{
 --lumiverse-text:var(--paw-band-text);--lumiverse-text-dim:var(--paw-soft);--lumiverse-text-muted:var(--paw-soft)
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready] [data-component="SwipeControls"] button{background:var(--paw-ui);border-color:var(--paw-rim);border-radius:50%}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready] [data-component="SwipeControls"] button:enabled:hover{background:var(--paw-chip)}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready][data-ec-expanded]>:is([class*="_actionsWrap_"],[data-component="BubbleActions"]){
 --lumiverse-text:var(--paw-text);--lumiverse-text-muted:var(--paw-soft);--lumiverse-text-dim:var(--paw-soft);
 background:var(--paw-ui)!important;color:var(--paw-text)
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready][data-ec-expanded]>:is([class*="_actionsWrap_"],[data-component="BubbleActions"]) button{color:var(--paw-text)}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready][data-part="character"][data-ec-sheet] .ec-answer::before{
 content:"";flex:0 1 65px;width:65px;min-width:0;height:24px;margin:0 auto 0 4px;
 background:var(--ec-pal) left center/contain no-repeat;pointer-events:none
}
@media(max-width:360px){
 [data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready][data-part="character"][data-ec-sheet] .ec-answer::before{flex-basis:42px;height:18px;margin-left:0}
}

[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] :is([class*="_prose_"],[data-message-prose]) + [class*="_codeBlock_"]{
 margin-top:calc(12px * var(--lumiverse-font-scale,1))!important
}

/* One atlas is shared by the preview tiles, INFO line and the companion.
   The original storage keys keep each reader's window, picnic or night setting. */
[data-ec-paper="cat"],.ec-panel [data-swatch="cat"]{
 --ec-paper:#fffbf6;--ec-ink:#483331;--ec-note:#835d5b;--ec-link:#974b61;
 --paw-ui:#fffaf6;--paw-text:#483331;--paw-soft:#835d5b;--paw-chip:#f8e6e3;
 --paw-key:#974b61;--paw-send:#955665;--paw-over:#884d5d;--paw-on:#fbe7e7;
 --paw-user:#fbe3e3;--paw-band:#f6e7df;--paw-band-text:#563631;--paw-light:#905063;
 --paw-rim:#e5c8be;--paw-head:#f5e3dc;--paw-code:#fff6ef;--paw-code-text:#483331;--paw-label:#905063;
 --paw-date:#905063;--paw-place:#47715b;--paw-num:#994456;--paw-string:#48705c;--paw-keyword:#97405b;--paw-comment:#796154;
 --paw-wall:linear-gradient(169deg,#f6e7df 1%,#faf2e8 46%,#f6e5e3 97%);
 --scene-y:33.57%;--sprite-x:48.79%;--sprite-width:338.98%;--sprite-ratio:370/306;
}
[data-ec-paper="field"],.ec-panel [data-swatch="field"]{
 --ec-paper:#fffdf4;--ec-ink:#3c3526;--ec-note:#616a42;--ec-link:#496934;
 --paw-ui:#fffdf4;--paw-text:#3c3526;--paw-soft:#616a42;--paw-chip:#e8efd7;
 --paw-key:#47623a;--paw-send:#536b48;--paw-over:#475e3e;--paw-on:#eff3e4;
 --paw-user:#e4edce;--paw-band:#eef1db;--paw-band-text:#394632;--paw-light:#875528;
 --paw-rim:#c9d6af;--paw-head:#e3edce;--paw-code:#f6f7e8;--paw-code-text:#3c3526;--paw-label:#47623a;
 --paw-date:#47623a;--paw-place:#44683d;--paw-num:#954821;--paw-string:#2c6742;--paw-keyword:#994357;--paw-comment:#596e4f;
 --paw-wall:linear-gradient(151deg,#eef1db 2%,#f3f3e4 51%,#e7eccc 95%);
 --scene-y:62.63%;--sprite-x:100%;--sprite-width:291.63%;--sprite-ratio:430/306;
}
[data-ec-paper="sea"],.ec-panel [data-swatch="sea"]{
 --ec-paper:#202f48;--ec-ink:#f4f2fc;--ec-note:#c0cfe7;--ec-link:#a4e5dd;
 --paw-ui:#1b2b44;--paw-text:#f4f2fc;--paw-soft:#c0cfe7;--paw-chip:#314664;
 --paw-key:#ffda93;--paw-send:#bca37c;--paw-over:#c9b08d;--paw-on:#252839;
 --paw-user:#304464;--paw-band:#1a2842;--paw-band-text:#f4f2fc;--paw-light:#ffda93;
 --paw-rim:#4c6386;--paw-head:#304766;--paw-code:#182740;--paw-code-text:#f4f2fc;--paw-label:#ffda93;
 --paw-date:#ffda93;--paw-place:#a4e5dd;--paw-num:#ffc28e;--paw-string:#a0eada;--paw-keyword:#d7bfff;--paw-comment:#b4c5d8;
 --paw-wall:linear-gradient(155deg,#142642 0%,#202e4f 47%,#302f50 100%);
 --scene-y:4.31%;--sprite-x:0%;--sprite-width:305.85%;--sprite-ratio:410/306;
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-lumiverse-surface="chat-column"]{background:var(--paw-band) var(--paw-wall)}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-chat-scroll="true"]{
 background:var(--ec-sides) center top/368px 400px repeat,var(--paw-wall),var(--paw-band);
 scrollbar-color:var(--paw-rim) transparent
}
[data-easy-chat][data-ec-paper="sea"] [data-spindle-mount="chat_top_dock"]{
 background:linear-gradient(90deg,var(--paw-ui) 50%,transparent),conic-gradient(#205053 25%,transparent 0 50%,#205053 0 75%,transparent 0) 0 0/26px 26px,var(--paw-ui)!important
}
/* Use the companion slot at the left of the final answer, even on greetings. */
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready][data-ec-sheet][data-ec-companion] .ec-answer::before{
 background:var(--ec-scene) var(--sprite-x) 97.25%/var(--sprite-width) auto no-repeat;
 height:min(39px,var(--ec-tap,36px));aspect-ratio:var(--sprite-ratio);
 width:auto;min-width:0;flex:0 1 auto;margin:0 auto 0 0;filter:var(--paw-art-filter)
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready][data-ec-companion] .ec-answer{flex-wrap:nowrap}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="BubbleMessage"][data-ec-companion] [data-component="SwipeControls"]{
 align-self:stretch;background:transparent;border-color:transparent
}
/* The runner shares the native swipe row. Leave all three native controls intact.
   The negative margin uses four pixels of the host's existing six-pixel gap. */
.ec-runners{display:none!important}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready][data-ec-companion] [data-component="SwipeControls"] > button.ec-runners{
 display:flex!important;align-items:center;justify-content:flex-end;align-self:flex-end;
 flex:0 1 var(--run-width);width:var(--run-width);height:var(--ec-tap,36px);min-height:0;min-width:0;
 margin:-4px 3px 0 auto;box-sizing:border-box;overflow:hidden;
 border:0!important;background:none!important;box-shadow:none!important;border-radius:5px;
 padding:0;cursor:zoom-in;touch-action:manipulation;-webkit-tap-highlight-color:transparent
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-companion] .ec-runners::before,.ec-run-art{
 content:"";display:block;flex:none;pointer-events:none;user-select:none;
 width:100%;aspect-ratio:var(--run-ratio);background:var(--ec-run) center/contain no-repeat;
 -webkit-mask-image:linear-gradient(to right,transparent,#000 3%,#000 96%,transparent),linear-gradient(to bottom,transparent,#000 6%,#000 94%,transparent);
 -webkit-mask-composite:source-in;
 mask-image:linear-gradient(to right,transparent,#000 3%,#000 96%,transparent),linear-gradient(to bottom,transparent,#000 6%,#000 94%,transparent);
 mask-composite:intersect
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-companion] [data-component="SwipeControls"] > button.ec-runners{--run-width:calc(var(--ec-tap,36px) * var(--run-ratio))}
dialog.ec-run-preview{
 position:fixed;inset:0;box-sizing:border-box;width:min(370px,calc(100vw - 28px));max-height:calc(100dvh - 24px);
 margin:auto;padding:0;background:var(--run-paper);color:var(--run-ink);border:0;border-radius:18px;
 box-shadow:0 8px 36px #16112138;overflow:auto;font:500 14px/1.45 "LumiChat Pretendard",system-ui,sans-serif
}
dialog.ec-run-preview::backdrop{background:#10132562}
.ec-run-preview header{display:flex;align-items:center;justify-content:space-between;padding:2px 4px 2px 16px;font-weight:600}
.ec-run-preview header button{color:inherit;display:grid;place-items:center;background:transparent;box-shadow:none;border:0;font:400 21px/1 system-ui;width:42px;height:42px;cursor:pointer;border-radius:50%}
.ec-run-preview header button:focus-visible{outline:2px solid currentColor;outline-offset:-6px}
.ec-run-preview section{padding:12px 12px 16px;background:var(--run-lane);text-align:center}
.ec-run-preview p{margin:9px 0 0;font:inherit;font-size:12.5px;word-break:keep-all}

/* Keep symbols calmer than writing. The button states and receipt
   calculations are still owned by their respective extensions. */
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]){
 --paw-icon:color-mix(in srgb,var(--paw-soft) 88%,var(--paw-ui));
 --paw-art-filter:saturate(.88);
}
[data-easy-chat][data-ec-paper="sea"]{
 --paw-icon:#99acc3;--paw-art-filter:saturate(.82) brightness(.84);
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-spindle-mount="chat_top_dock"] [class*="_toolbarBtn_"]:not(:hover):not([aria-pressed="true"]) svg,
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-easy-input] .ec-row button:not(:hover,:focus-visible,[aria-expanded="true"]) svg,
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready] [data-component="SwipeControls"] button:not(:hover,:focus-visible,[class*="_btnAccent_"]),
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready] .lv-receipt-bridge button:not(:hover,:focus-visible,[aria-expanded="true"]){
 color:var(--paw-icon)!important
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready] .lv-receipt-bridge{
 --lumiverse-text-muted:var(--paw-soft);color:var(--paw-soft)
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready][data-ec-sheet] .ec-answer button:not(:hover,:focus-visible,[aria-expanded="true"]) svg{
 color:color-mix(in srgb,var(--ec-note) 80%,var(--ec-paper))
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready][data-ec-sheet] .ec-answer::before,
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] [class*="_codeBlock_"][data-ec-round]::after{filter:var(--paw-art-filter)}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-easy-input] .ec-row .ec-plus:not([aria-expanded="true"]){
 border-color:transparent;background:var(--paw-chip);color:var(--paw-icon)
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-easy-input] .ec-row .ec-plus:not([aria-expanded="true"]):hover{color:var(--paw-key)}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-easy-input] .ec-row button:focus-visible,
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready] :is(.ec-answer,[data-component="SwipeControls"]) button:focus-visible{
 outline:2px solid currentColor;outline-offset:-2px
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready][data-ec-sheet] .ec-answer :is(.ec-regen,.ec-next,.ec-more):not(:hover,:focus-visible,[aria-expanded="true"]){
 color:var(--ec-note)
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready] [data-component="SwipeControls"] button{border-color:transparent}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-ec-ready] [class*="_avatar_"]{border-color:transparent}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-spindle-mount="chat_top_dock"]{border-bottom-color:transparent}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-easy-input] .ec-row .ec-model{box-shadow:none}

/* Artwork on the right of the turn counter, with no separate banner. */
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] [class*="_codeBlock_"][data-ec-round]{
 position:relative;--turn-height:calc(60px * var(--lumiverse-font-scale,1));
 --turn-offset:4.8em;--friends-width:max(0px,min(100% - var(--turn-offset), calc(var(--turn-height) * 4.47)));
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] [class*="_codeBlock_"][data-ec-long-turn]{--turn-offset:8.6em}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] [class*="_codeBlock_"][data-ec-round]::before{
 display:flex;align-items:flex-end;box-sizing:border-box;height:var(--turn-height);padding:0 0 8px 2px;
 margin:0;color:var(--ec-ink);font-weight:600;white-space:nowrap;pointer-events:none;
 background:var(--ec-trail) left var(--turn-offset) bottom 2px / max(0px, calc(100% - var(--friends-width) - var(--turn-offset) - 1em)) 72% no-repeat
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] [class*="_codeBlock_"][data-ec-round]::after{
 content:"";display:block;position:absolute;right:6px;top:var(--turn-height);
 transform:translateY(-91.8%);z-index:1;width:var(--friends-width);aspect-ratio:1254/280;
 background:var(--ec-scene) center var(--scene-y)/100% auto no-repeat;pointer-events:none
}
.ec-panel .ec-animal-mark[data-swatch]{
 display:block;flex:none;width:auto;height:22px;aspect-ratio:var(--sprite-ratio);
 background:var(--ec-scene) var(--sprite-x) 97.25%/var(--sprite-width) auto no-repeat
}
.ec-panel .ec-animals .ec-scenery{
 display:block;flex:none;position:relative;width:100%;height:37px
}
.ec-panel .ec-animals .ec-scenery::before{
 content:"";position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:min(100%,154px);aspect-ratio:1254/280;
 background:var(--ec-scene) center var(--scene-y)/100% auto no-repeat
}
.ec-panel .ec-animals:not(.ec-pages) button[data-swatch]{color:var(--ec-text);padding:6px 4px;min-height:67px;gap:3px}
.ec-panel .ec-animals:not(.ec-pages) button[data-swatch] .ec-label{font-size:12px;white-space:nowrap}
[data-ec-narrow] .ec-panel .ec-animals:not(.ec-pages){grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
[data-ec-narrow] .ec-panel .ec-animals:not(.ec-pages) button[data-swatch]{min-height:61px;padding:4px}
[data-ec-narrow] .ec-panel .ec-animals :is(.ec-scenery,.ec-old-paper){height:31px}
.ec-panel .ec-animals.ec-pages{grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}
.ec-panel .ec-animals.ec-pages:has(button[hidden]){grid-template-columns:repeat(4,minmax(0,1fr))}
[data-ec-narrow] .ec-panel .ec-animals.ec-pages button{
 flex-direction:column;min-height:49px;padding:5px 0;gap:3px;font-size:11.5px;white-space:nowrap
}
[data-ec-narrow] .ec-panel .ec-animals.ec-pages .ec-label{white-space:nowrap}
[data-ec-narrow] .ec-panel .ec-animals.ec-pages button svg{height:10px;width:10px;top:1px;right:1px}
@media(max-width:355px){
 [data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] [class*="_codeBlock_"][data-ec-round]{--turn-height:calc(50px * var(--lumiverse-font-scale,1))}
}

/* Use the native button and its live label. No graphic inside the fence. */
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] [class*="_codeBlock_"] [data-code-copy]{
 position:relative;color:var(--paw-label)!important;width:auto;height:24px;min-width:36px;
 padding:2px 5px!important;border-radius:8px!important;white-space:nowrap;
 font:500 12px/1.3 "LumiChat Pretendard",system-ui,sans-serif!important
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] [class*="_codeBlock_"] [data-code-copy] svg{display:none!important}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] [class*="_codeBlock_"] [data-code-copy] span{
 display:inline!important;position:static!important;width:auto!important;height:auto!important;
 clip-path:none!important;overflow:visible!important;color:inherit!important;font:inherit!important
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] [class*="_codeBlock_"] [data-code-copy]:is(:hover,:focus-visible){
 background:var(--paw-ui);outline-color:var(--paw-key);color:var(--paw-key)!important
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] [class*="_codeBlock_"] [data-code-copy][class*="_codeCopied_"]{color:var(--paw-place)!important}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] [class*="_codeBlock_"] > [class*="_codeHeader_"]{
 background:var(--paw-head)!important;border-radius:14px 14px 0 0!important;
 color:var(--paw-label);padding:0 11px 0 15px!important;
 box-shadow:none!important;gap:8px
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] [class*="_codeBlock_"] [class*="_codeLang_"]{
 color:var(--paw-label)!important;font-weight:600!important;letter-spacing:.05em!important
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] [data-ec-info] [class*="_codeLang_"]::after{letter-spacing:.06em}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] [class*="_codeBlock_"] > pre,
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] :is([class*="_prose_"],[data-message-prose]) > code{
 background:var(--paw-code)!important;color:var(--paw-code-text)!important;
 scrollbar-color:var(--paw-comment) transparent;box-shadow:none!important
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] [class*="_codeBlock_"] > pre{
 border-radius:0 0 14px 14px!important;box-shadow:none!important
}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] [class*="_codeBlock_"] > pre > code.hljs{color:inherit!important}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] [class*="_codeBlock_"] > pre > code .hljs-subst{color:var(--paw-code-text)}

[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] [class*="_codeBlock_"]:not([data-ec-info]) :is(.hljs-keyword,.hljs-selector-tag,.hljs-type,.hljs-literal,.hljs-deletion){color:var(--paw-keyword)}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] [class*="_codeBlock_"]:not([data-ec-info]) :is(.hljs-string,.hljs-regexp,.hljs-addition){color:var(--paw-string)}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] [class*="_codeBlock_"]:not([data-ec-info]) :is(.hljs-title,.hljs-built_in){color:var(--paw-date)}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] [class*="_codeBlock_"]:not([data-ec-info]) :is(.hljs-attr,.hljs-attribute,.hljs-variable){color:var(--paw-place)}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] [class*="_codeBlock_"]:not([data-ec-info]) :is(.hljs-comment,.hljs-quote){color:var(--paw-comment)}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) [data-component="MessageContent"] [class*="_codeBlock_"]:not([data-ec-info]) .hljs-number{color:var(--paw-num)}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) code::highlight(ec-code-numbers){color:var(--paw-num)}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) code::highlight(ec-info-date){color:var(--paw-date)}
[data-easy-chat]:is([data-ec-paper="cat"],[data-ec-paper="field"],[data-ec-paper="sea"]) code::highlight(ec-info-place){color:var(--paw-place)}
`;
export function setup(ctx){
 const off=[], inputs=new Set(), replies=new Set(),heads=new Map();
 let active=true,live=true,raf=0,lock=0,paper=loadPaper();
 const current=()=>ctx.messages.getLatestMessageId();
 const viewOf=el=>el.closest('[data-component="ChatView"]');
 const latestInput=row=>[...inputs].find(i=>i.view===row.view&&i.area.isConnected&&i.row.isConnected);
 const artwork=animalStyles(ctx);
 let scene=artwork?loadAnimal('scene'):'off',surface='auto';
 try{const id=window.localStorage.getItem(animalKey+'surface');if(Object.hasOwn(papers,id))surface=id}catch{}
 // The receipt is always the meadow set, independent of all reading choices.
 const animalIcons=artwork?'field':'off';
 const shownPaper=()=>scene==='off'?paper:scene;
 const removeCSS=ctx.dom.addStyle(readingStyles(ctx)+css+artwork);
 const marks=codeMarks();off.push(marks.dispose);
 const ticket=attachReceiptSkin(ctx,animalIcons);off.push(()=>ticket.dispose());
 // Only use the host's swipe controls, never the destructive composer action.
 // Ignore lookalikes rendered inside message prose or installed decorators.
 function swipeSlot(card){
  if(!card?.isConnected||card.dataset.part!=='character')return null;
  const controls=[...card.querySelectorAll('[data-component="SwipeControls"]')].filter(el=>
   el.closest(cell)===card&&!el.closest('[data-component="MessageContent"],[data-spindle-mount]'));
  if(controls.length!==1)return null;
  const [prev,counter,next]=controls[0].children;
  if(prev?.tagName!=='BUTTON'||counter?.tagName!=='SPAN'||next?.tagName!=='BUTTON'||
     !next.hasAttribute('aria-keyshortcuts')||!next.getAttribute('aria-keyshortcuts').includes('Control+Enter'))return null;
  const nums=counter.textContent.match(/^\s*(\d+)\s*\/\s*(\d+)\s*$/);
  if(!nums||+nums[1]<1||+nums[1]>+nums[2])return null;
  return {next,index:+nums[1],total:+nums[2]};
 }
 // Lumiverse's built-in preference also turns off keyboard shortcuts. Block
 // only the body gesture, leaving vertical scrolling and button taps intact.
 function guardBodySwipes(view){
  let start=null;
  function down(e){
   start=null;
   if(!active||!live||!view.hasAttribute('data-easy-chat')||e.touches.length!==1)return;
   const card=e.target.closest?.(cell);
   if(!card||card.dataset.part==='user'||!card.closest('[data-component="MessageList"]'))return;
   const {clientX:x,clientY:y}=e.touches[0];
   start={x,y,horizontal:false};
  }
  function move(e){
   if(!start||!active||!live||e.touches.length!==1)return;
   if(!start.horizontal){
    const t=e.touches[0],dx=Math.abs(t.clientX-start.x),dy=Math.abs(t.clientY-start.y);
    if(dx+dy<10)return;
    if(dy>dx){start=null;return}
    start.horizontal=true;
   }
   // Keep the browser's own panning, selection and overflow behavior.
   e.stopPropagation();
  }
  view.addEventListener('touchstart',down,{capture:true,passive:true});
  view.addEventListener('touchmove',move,{capture:true,passive:true});
  return ()=>{
   view.removeEventListener('touchstart',down,true);
   view.removeEventListener('touchmove',move,true);
  };
 }
 let pendingRegen=null;
 function confirmRegen(input,source){
  if(!live||!active||pendingRegen||performance.now()<lock)return;
  const id=current(),chat=ctx.composer?.getState?.().chatId;
  const slot=swipeSlot(source.card);
  if(!slot)return;
  const validSlot=()=>{
   const now=swipeSlot(source.card);
   const action=input.action('regen');
   return action?.isConnected&&!action.disabled&&action.getAttribute('aria-disabled')!=='true'&&
    now?.next===slot.next&&now.index===slot.index&&now.total===slot.total&&
    !slot.next.disabled&&slot.next.getAttribute('aria-disabled')!=='true';
  };
  const valid=()=>live&&active&&inputs.has(input)&&input.area.isConnected&&
   input.area.hasAttribute('data-easy-input')&&current()===id&&ctx.composer?.getState?.().chatId===chat&&
   source.id===id&&source.ready()&&replies.has(source)&&validSlot();
  if(!valid())return;
  const box=tag('dialog','ec-regen-dialog');
  const title='새 답변을 추가할까요?';
  const earlier=slot.index<slot.total;
  const desc=(earlier?
   '기존 답변을 모두 남기고 맨 끝에 새 답변을 만듭니다. 지금 읽는 답변은 그대로 두고, 완료 후 › 버튼으로 확인할 수 있습니다.':
   '기존 답변을 모두 남기고 새 답변을 추가합니다. ‹ 버튼으로 이전 답변을 다시 볼 수 있습니다.')+
   ' 새로 생성하면 비용이 들 수 있습니다.';
  box.setAttribute('aria-label',title);
  box.setAttribute('aria-description',desc);
  const finish=(agree=false)=>{
   if(pendingRegen?.box!==box)return;
   pendingRegen=null;
   if(box.open)box.close();
   box.remove();
   if(!agree||performance.now()<lock||!valid())return;
   lock=performance.now()+700;
   // At the end a click generates one new active swipe. At an earlier
   // slot use Lumiverse's own append-in-background action, never page
   // through saved replies or delete the selected one.
   if(earlier)slot.next.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,ctrlKey:true}));
   else slot.next.click();
  };
  const cancel=makeButton('취소','',()=>finish(),'ec-cancel');
  cancel.autofocus=true;
  const yes=makeButton('새 답변 추가','',()=>finish(true),'ec-agree');
  const buttons=tag('div','ec-decisions');buttons.append(cancel,yes);
  box.append(tag('h2','',title),tag('p','',desc),buttons);
  box.addEventListener('cancel',e=>{e.preventDefault();finish()});
  box.addEventListener('close',()=>finish());
  box.addEventListener('keydown',e=>{
   e.stopPropagation();
   if(e.key==='Escape'){e.preventDefault();finish()}
  });
  box.addEventListener('click',e=>{
   if(e.target!==box)return;
   const r=box.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)finish();
  });
  pendingRegen={box,input,source,valid,cancel:()=>finish()};
  try{
   document.body.append(box);box.showModal();
   cancel.focus({preventScroll:true});
  }catch{finish()}
 }
 off.push(()=>pendingRegen?.cancel());
 function queue(){
  if(!live||raf)return;
  raf=requestAnimationFrame(()=>{
   raf=0;if(!live)return;
   const last=current();
   if(pendingRegen&&!pendingRegen.valid())pendingRegen.cancel();
   for(const i of inputs)i.refresh();
   for(const r of replies)r.refresh(last);
  });
 }
 function toggle(on){
  pendingRegen?.cancel();
  active=on;ticket.set(on);
  for(const i of inputs)i.dismiss();
  for(const r of replies)r.collapse();
  queue();
 }
 function mountToolHead(root,context){
  const area=(context?.node||root).closest('[data-component="InputArea"]');
  if(!area)return;
  const head=tag('div','ec-tool-head'),title=tag('span');
  head.hidden=true;
  const close=makeButton('닫기','close',()=>{
   const input=[...inputs].find(i=>i.area===area);
   input?.closeTool();
  });
  const writing=tag('div','ec-writing');
  writing.setAttribute('role','group');writing.setAttribute('aria-label','답장 도구');writing.hidden=true;
  head.append(title,close);root.append(head,writing);
  heads.set(area,{head,writing});queue();
  return ()=>{if(heads.get(area)?.head===head)heads.delete(area);head.remove();writing.remove();queue()};
 }
 function mountComposer(root,context){
  const anchor=context?.node||root;
  const view=viewOf(anchor),area=anchor.closest('[data-component="InputArea"]');
  const nativeRow=anchor.parentElement;
  if(!view||!area||!nativeRow?.querySelector('textarea[name="chat-message"]'))return;
  const action=id=>area.querySelector('[data-composer-action="'+id+'"] button');
  const shortcuts=()=>area.querySelector('.lsq.strip .chips button.soft');
  const row=tag('div','ec-row'),panel=tag('div','ec-panel');
  panel.setAttribute('role','group');panel.setAttribute('aria-label','채팅 도구');panel.hidden=true;
  const restore=makeButton('간편','chat',()=>toggle(true),'ec-restore');
  restore.title='간편 채팅 켜기';restore.setAttribute('aria-label',restore.title);
  const plus=makeButton('도구 더보기','plus',()=>panel.hidden?openPanel():dismiss(),'ec-plus',false);
  const bolt=makeButton('단축어','bolt',()=>trigger(shortcuts()),'ec-bolt');
  // Leave the Android IME attached while the compact picker is open.
  const holdComposer=e=>{
   if(shortcuts()?.hasAttribute('data-lsq-quick')&&document.activeElement===nativeRow.querySelector('textarea[name="chat-message"]'))e.preventDefault();
  };
  bolt.addEventListener('pointerdown',holdComposer);
  bolt.addEventListener('mousedown',holdComposer);
  const note=makeButton('작가 노트','note',toggleNote,'ec-note');
  note.setAttribute('aria-expanded','false');
  const model=makeButton('연결 전환','link',()=>trigger(action('connections')),'ec-model',false);
  const modelText=tag('span','ec-title','연결');
  model.append(modelText,icon('down'));
  row.append(plus,bolt,note,model);
  root.append(row,restore,panel);
  plus.setAttribute('aria-expanded','false');
  let request=0;
  function dismiss(){
   stopNoteJob();request++;
   if(!panel.hidden){panel.hidden=true;panel.replaceChildren();plus.setAttribute('aria-expanded','false')}
  }
  function closeTool(refocus=true){
   const tool=active&&openedTool(area);
   if(!tool)return false;
   dismiss();
   tool.b.click();
   if(refocus)plus.focus({preventScroll:true});
   return true;
  }
  function trigger(btn){
   dismiss();
   if(btn?.closest('[data-composer-action="regen"]'))return;
   if(btn?.isConnected&&!btn.disabled)btn.click();
  }
  // Keep the host-owned buttons mounted so the dedicated shortcuts still work.
  function syncWriting(writing,visible){
   const keys=visible?writingIds.filter(id=>action(id)):[];
   const layout=keys.join(' ');
   writing.hidden=!layout;
   if(writing.dataset.keys!==layout){
    writing.dataset.keys=layout;
    writing.replaceChildren(...keys.map(id=>{
     const btn=makeButton(menuNames[id],'',()=>{
      const native=action(id);
      if(!active||openedTool(area)?.key!=='tools'||!native||native.disabled||
         native.getAttribute('aria-disabled')==='true')return;
      if(id==='oneliner')closeTool(false);
      trigger(native);
     });
     const svg=action(id).querySelector('svg');
     if(svg)btn.prepend(svg.cloneNode(true));
     return btn;
    }));
   }
   keys.forEach((id,i)=>{
    const native=action(id);
    flag(writing.children[i],'disabled',native.disabled||native.getAttribute('aria-disabled')==='true');
   });
  }
  function clearRelocated(){
   area.querySelectorAll('button[data-ec-relocated]').forEach(b=>b.removeAttribute('data-ec-relocated'));
  }
// AuthorsNotePanel lives directly in the composer, outside the transient
  // tools slot. Its own close control keeps the host's edit/save lifecycle.
  let noteJob=null;
  function notePanel(){
   const noteField=area.querySelector('textarea[name="authors-note"]');
   if(!noteField||noteField.closest(toolsQuery))return null;
   const host=noteField.closest('[class*="_panel_"]');
   return host&&host.closest('[data-component="InputArea"]')===area?host:null;
  }
  function reflectNote(){
   const next=String(!!notePanel());
   if(note.getAttribute('aria-expanded')!==next)note.setAttribute('aria-expanded',next);
  }
  function stopNoteJob(){
   if(noteJob)clearTimeout(noteJob.timer);
   noteJob=null;area.removeAttribute('data-ec-note-routing');
  }
  function closeNote(host){
   const close=host.querySelector(':scope > [class*="_header_"] button[class*="_closeBtn_"]');
   if(close&&!close.disabled)close.click();
  }
  function advanceNote(){
   const job=noteJob;
   if(!job)return;
   if(!live||!active||!area.isConnected||job.n!==request){stopNoteJob();return}
   const host=notePanel();
   if(host){
    stopNoteJob();
    if(!job.want)closeNote(host);
    return;
   }
   if(job.sent)return;
   const slot=area.querySelector('[data-composer-popover][class*="_popoverSlotOpen_"]');
   if(!slot||openedTool(area)?.key!=='tools')return;
   const target=[...slot.querySelectorAll('button')].find(b=>
    !b.disabled&&!b.closest('[class*="_popoverClosing_"]')&&shortcutKey(b)==='note');
   if(!target)return;
   job.sent=true;
   target.click();
   // Hosts may close the slot synchronously and open the editor later.
   if(!openedTool(area))area.removeAttribute('data-ec-note-routing');
  }
  function toggleNote(){
   const host=notePanel();
   if(host){
    dismiss();closeNote(host);return;
   }
   if(noteJob){
    if(noteJob.sent){noteJob.want=!noteJob.want;return}
    const tools=openedTool(area);
    stopNoteJob();
    if(tools?.key==='tools')tools.b.click();
    return;
   }
   dismiss();
   const tools=action('tools');
   if(!tools||tools.disabled||tools.getAttribute('aria-disabled')==='true')return;
   const already=openedTool(area)?.key==='tools';
   const job={n:request,sent:false,want:true,timer:0};
   noteJob=job;
   // This state is set before React mounts the menu. Only the native note
   // panel should ever participate in the composer height measurement.
   area.setAttribute('data-ec-note-routing','');
   job.timer=setTimeout(()=>{
    if(noteJob===job){stopNoteJob();queue()}
   },900);
   if(!already)tools.click();
   advanceNote();
  }

  // Chat settings are hosted by the native tool popover.
  function subtool(key){
   dismiss();
   const n=request;
   const find=()=>[...area.querySelectorAll(toolsQuery+' button')].find(b=>shortcutKey(b)===key);
   const existing=find();
   if(existing&&!existing.closest('[class*="_popoverClosing_"]')){existing.click();return}
   const source=action('tools'); if(!source)return;
   source.click();
   let frames=0;
   const check=()=>{
    if(!live||!area.isConnected||request!==n||!active)return;
    const b=find();
    if(b&&!b.closest('[class*="_popoverClosing_"]')){b.click();return}
    if(++frames<24)requestAnimationFrame(check);
   };
   requestAnimationFrame(check);
  }
  function dimensions(){
   const width=nativeRow.clientWidth;
   flag(area,'data-ec-narrow',width<510);
   flag(area,'data-ec-tight',width<335);
   const scale=parseFloat(getComputedStyle(document.body).zoom)||1;
   const top=area.getBoundingClientRect().top-(window.visualViewport?.offsetTop||0);
   const popupHeight=area.querySelector(toolsQuery)?.offsetHeight||0;
   const cap=Math.max(104,Math.min(390,Math.floor(top/scale)+popupHeight-14));
   const val=cap+'px';
   if(area.style.getPropertyValue('--ec-cap')!==val)area.style.setProperty('--ec-cap',val);
  }
function openAnimals(){
   const header=tag('div','ec-paint-head ec-animal-heading');
   const back=makeButton('캐릭터 테마','back',()=>{openPanel();panel.querySelector('.ec-animal-menu')?.focus({preventScroll:true})});
   back.setAttribute('aria-label','더보기로 돌아가기');
   const done=makeButton('완료','',()=>{dismiss();plus.focus({preventScroll:true})},'ec-done');
   header.append(back,done);panel.replaceChildren(header);
   const group=title=>{
    const hint=tag('div','ec-group ec-animal-heading');
    const grid=tag('div','ec-animals');
    grid.setAttribute('role','group');grid.setAttribute('aria-label',title);
    panel.append(hint,grid);
    return {grid,hint};
   };
   const scenes=group('채팅 배경'),pages=group('본문 배경');
   pages.grid.classList.add('ec-pages');
   const sceneLabels={...animalThemes,off:'기존 배경'};
   const pageLabels={auto:'테마색',...papers,plain:'기본'};
   function sync(){
    const chosen=scene==='off'?paper:surface;
    for(const pick of scenes.grid.children)pick.setAttribute('aria-pressed',String(scene===pick.dataset.swatch));
    scenes.hint.textContent='채팅 배경 · '+sceneLabels[scene];
    for(const pick of pages.grid.children){
     const id=pick.dataset.page;
     pick.setAttribute('aria-pressed',String(chosen===id));
     if(id==='auto'){
      pick.hidden=scene==='off';
      pick.querySelector('.ec-chip').dataset.ecPaper=shownPaper();
     }
    }
    pages.hint.textContent='본문 배경 · '+pageLabels[chosen];
   }
   for(const [id,name] of Object.entries(sceneLabels)){
    const pick=makeButton(name,'',()=>{
     scene=id;saveAnimal('scene',id);sync();queue();
    });
    pick.dataset.swatch=id;
    const example=tag('span',id==='off'?'ec-old-paper':'ec-scenery');
    if(id==='off')example.append(paperChip('plain'));
    example.setAttribute('aria-hidden','true');pick.prepend(example);pick.append(icon('check'));
    scenes.grid.append(pick);
   }
   for(const [id,name] of Object.entries(pageLabels)){
    const pick=makeButton(name,'',()=>{
     if(id==='auto'&&scene==='off')return;
     if(scene==='off'){
      paper=id;
      try{window.localStorage.setItem(paperKey,id)}catch{}
     }else{
      surface=id;saveAnimal('surface',id);
     }
     sync();queue();
    });
    pick.dataset.page=id;
    pick.prepend(paperChip(id==='auto'?shownPaper():id));pick.append(icon('check'));pages.grid.append(pick);
   }
   sync();panel.scrollTop=0;back.focus({preventScroll:true});
  }

  function openPapers(){
   const back=makeButton('본문 배경','back',()=>{openPanel();panel.querySelector('.ec-papers')?.focus()});
   back.setAttribute('aria-label','더보기로 돌아가기');
   const header=tag('div','ec-paint-head');
   header.append(back,makeButton('닫기','close',()=>{dismiss();plus.focus({preventScroll:true})},'',false));
   panel.replaceChildren(header);
   for(const [id,name] of Object.entries(papers)){
    const pick=makeButton(name,'',()=>{
     paper=id;
     try{window.localStorage.setItem(paperKey,id)}catch{}
     dismiss();queue();plus.focus({preventScroll:true});
    },'ec-paint');
    pick.setAttribute('aria-pressed',String(shownPaper()===id));
    pick.prepend(paperChip(id));pick.append(icon('check'));panel.append(pick);
   }
   panel.scrollTop=0;panel.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  }
  function openPanel(){
   dismiss();closeTool(false);dimensions();
   const section=tag('div','ec-section');
   section.append(tag('span','ec-group','더보기'),makeButton('닫기','close',()=>{dismiss();plus.focus({preventScroll:true})},'',false));
   panel.append(section);
   const appendNative=(b,title)=>{
    if(!b)return;
    const proxy=makeButton(title||label(b),'',()=>trigger(b));
    const svg=b.querySelector('svg');
    if(svg)proxy.prepend(svg.cloneNode(true));
    proxy.disabled=b.disabled||b.getAttribute('aria-disabled')==='true';
    panel.append(proxy);
   };
   const leading=[...nativeRow.querySelectorAll(':scope > button[class*="_attachBtn_"]')];
   leading.forEach((b,i)=>appendNative(b,i?'음성 입력':'파일 첨부'));
   if(action('tools'))panel.append(makeButton('이 채팅 설정','settings',()=>subtool('settings')));
   if(artwork){
    const animals=makeButton('캐릭터 테마','',openAnimals,'ec-animal-menu');
    const mark=tag('span','ec-animal-mark');mark.setAttribute('aria-hidden','true');
    mark.dataset.swatch=scene!=='off'?scene:'field';
    animals.prepend(mark);panel.append(animals);
   }else{
    const colors=makeButton('본문 배경','',openPapers,'ec-papers');
    colors.prepend(paperChip(paper));panel.append(colors);
   }
   const direct=['persona','lorebook','addons','tools','extras'];
   if(!action('tools')||!heads.has(area))direct.push(...writingIds);
   for(const id of direct)appendNative(action(id),menuNames[id]);
   const handled=[...direct,...writingIds,'connections','regen','continue'];
   const last=current();
   const hasAnswer=Array.from(replies).some(r=>r.view===view&&r.id===last&&r.ready());
   if(!hasAnswer)appendNative(action('continue'),menuNames.continue);
   const bar=area.querySelector('[class*="_actionBar_"]');
   if(bar)for(const b of bar.querySelectorAll('button')){
    const k=b.closest('[data-composer-action]')?.dataset.composerAction;
    if(handled.includes(k))continue;
    appendNative(b,b.hasAttribute('data-composer-pinned')?'입력 도구 편집':menuNames[k]||label(b)||'기타 도구');
   }
   panel.append(makeButton('기본 화면으로','back',()=>toggle(false),'ec-restore-link'));
   plus.setAttribute('aria-expanded','true');panel.hidden=false;panel.scrollTop=0;
  }
  function refresh(){
   if(!row.isConnected)return;
   const good=!!(nativeRow.querySelector('textarea[name="chat-message"]')&&area.querySelector('[class*="_actionBar_"]'));
   const on=active&&good;
   row.hidden=!on;restore.hidden=on;
   flag(area,'data-easy-input',on);flag(view,'data-easy-chat',on);
   chatEnd.schedule();
   if(on&&view.dataset.ecPaper!==shownPaper())view.dataset.ecPaper=shownPaper();
   if(!on)delete view.dataset.ecPaper;
   if(on&&scene!=='off'&&surface!=='auto'){
    if(view.dataset.ecSurface!==surface)view.dataset.ecSurface=surface;
   }else if(view.hasAttribute('data-ec-surface'))delete view.dataset.ecSurface;
   reflectNote();
   const {head,writing}=heads.get(area)||{};
   if(head){
    const tool=on&&!noteJob&&openedTool(area);
    const toolsOpen=tool?.key==='tools';
    syncWriting(writing,toolsOpen);
    if(toolsOpen){
     for(const b of area.querySelectorAll(toolsQuery+' button'))flag(b,'data-ec-relocated',shortcutKey(b));
    }else clearRelocated();
    head.hidden=!tool;
    if(tool&&head.firstChild.textContent!==tool.title){
     head.firstChild.textContent=tool.title;
     head.lastChild.setAttribute('aria-label',tool.title+' 닫기');
    }
   }else clearRelocated();
   if(!on){dismiss();return}
   const strip=area.querySelector('.lsq.strip');
   const hasSlash=/^\s*\//.test(ctx.composer?.getState?.().text||'');
   flag(area,'data-easy-slash',(hasSlash&&!shortcuts()?.hasAttribute('data-lsq-quick'))||!!strip&&!shortcuts());
   bolt.hidden=!shortcuts();note.hidden=!action('tools');
   const conn=action('connections');
   model.hidden=!conn;
   if(conn){
    const name=(conn.title||'').replace(/^(연결|Connection)\s*[:：]\s*/i,'').trim()||'연결 전환';
    if(modelText.textContent!==name)modelText.textContent=name;
    const title='전역 연결 전환 · '+name+' (채팅별 모델은 ＋ → 이 채팅 설정)';
    if(model.title!==title){model.title=title;model.setAttribute('aria-label',title)}
   }
  }
  const outside=ev=>{if(!panel.hidden&&!panel.contains(ev.target)&&!plus.contains(ev.target))dismiss()};
  const esc=ev=>{
   if(ev.key!=='Escape'||ev.isComposing||ev.keyCode===229||ev.defaultPrevented)return;
   if(!panel.hidden){dismiss();plus.focus({preventScroll:true})}
   else if((!area.contains(ev.target)&&ev.target!==document.body)||
     document.querySelector('[aria-modal="true"]:not([hidden])')||!closeTool())return;
   ev.preventDefault();ev.stopPropagation();
  };
  document.addEventListener('pointerdown',outside,true);
  document.addEventListener('keydown',esc,true);
  const observer=new MutationObserver(changes=>{
   if(noteJob)advanceNote();
   if(changes.some(c=>!root.contains(c.target)))queue();
  });
  observer.observe(area,{subtree:true,childList:true,attributes:true,attributeFilter:['title','disabled','data-composer-action','class']});
  const ro=new ResizeObserver(dimensions);ro.observe(nativeRow);ro.observe(area);
  const unwatchKeyboard=followKeyboard(view,area,()=>live&&active&&area.hasAttribute('data-easy-input'),()=>ctx.composer?.getState?.()?.chatId||current());
  const unguardSwipes=guardBodySwipes(view);
  const chatEnd=watchChatEnd(view,area,current);
  window.visualViewport?.addEventListener('resize',dimensions);
  const binding={area,view,row,action,dismiss,refresh,closeTool};
  inputs.add(binding);dimensions();queue();
  return ()=>{
   if(pendingRegen?.input===binding)pendingRegen.cancel();
   inputs.delete(binding);chatEnd.stop();unwatchKeyboard();unguardSwipes();observer.disconnect();ro.disconnect();dismiss();
   document.removeEventListener('pointerdown',outside,true);
   document.removeEventListener('keydown',esc,true);
   window.visualViewport?.removeEventListener('resize',dimensions);
   row.remove();panel.remove();restore.remove();
   if(![...inputs].some(i=>i.area===area)){
    clearRelocated();
    const slots=heads.get(area);
    if(slots){slots.head.hidden=true;slots.writing.hidden=true;slots.writing.replaceChildren();delete slots.writing.dataset.keys}
    for(const a of ['data-easy-input','data-easy-slash','data-ec-narrow','data-ec-tight'])area.removeAttribute(a);
    area.style.removeProperty('--ec-cap');view.removeAttribute('data-easy-chat');delete view.dataset.ecPaper;delete view.dataset.ecSurface;
   }
   queue();
  };
 }
 function mountReply(root,context){
  const anchor=context?.node||root;
  const card=anchor.closest(cell),view=viewOf(anchor);
  if(!card||!view)return;
  const id=ctx.dom.getMessageId(card);
  if(!id)return;
  const line=tag('div','ec-answer');line.hidden=true;
  let runners=null;
  line.setAttribute('role','group');line.setAttribute('aria-label','메시지 작업');
  const orig=()=>card.querySelector(':scope > [class*="_actionsWrap_"],:scope > [data-component="BubbleActions"]');
  const ready=()=>!!orig()&&card.dataset.part==='character'&&card.isConnected;
  function press(which){
   if(!active||pendingRegen||current()!==id||!ready()||performance.now()<lock)return;
   const input=latestInput(binding),el=input?.action(which);
   if(!el?.isConnected||el.disabled)return;
   if(which==='regen'){confirmRegen(input,binding);return}
   lock=performance.now()+700;el.click();
  }
  const regen=makeButton('재생성','regen',()=>press('regen'),'ec-regen');
  regen.title='기존 답변을 남기고 새 답변 추가';
  regen.setAttribute('aria-haspopup','dialog');
  const moreText=makeButton('계속 쓰기','play',()=>press('continue'),'ec-next');
  const more=makeButton('메시지 도구','more',()=>{
   const open=!card.hasAttribute('data-ec-expanded');
   for(const entry of replies)entry.collapse();
   if(open){card.setAttribute('data-ec-expanded','');more.setAttribute('aria-expanded','true')}
  },'ec-more',false);
  more.setAttribute('aria-expanded','false');more.title='메시지 도구 · 편집 등';
  line.append(regen,moreText,more);root.append(line);
  const collapse=()=>{card.removeAttribute('data-ec-expanded');more.setAttribute('aria-expanded','false')};
  function refresh(last){
   const input=latestInput(binding);
   const on=active&&!!input&&view.hasAttribute('data-easy-chat')&&!!orig();
   const sheet=on&&(card.dataset.part==='character'||card.dataset.part==='streaming')&&
    !!card.querySelector('[data-component="MessageContent"]')&&!card.querySelector('.lsc-look[data-view="styled"]');
   const resized=card.hasAttribute('data-ec-ready')!==on||card.hasAttribute('data-ec-sheet')!==sheet;
   flag(card,'data-ec-ready',on);line.hidden=!on;
   flag(card,'data-ec-sheet',sheet);
   const companion=sheet&&last===id&&card.dataset.part==='character';
   flag(card,'data-ec-companion',companion);
   const slot=companion?swipeSlot(card):null;
   if(slot&&scene!=='off'){
    if(!runners)runners=mountRunners();
    runners.update(slot.next.parentElement,scene);
   }else if(runners){runners.clear();runners=null}
   // Older rows are recycled while scrolling. Tell the native virtualizer
   // to keep its visible anchor if our layout changes above the reader.
   if(resized&&card.isConnected&&card.closest('[data-virtual-index]')){
    card.dispatchEvent(new CustomEvent('lumiverse:message-content-layout',{
     bubbles:true,detail:{preserveScrollAnchor:true}
    }));
   }
   if(!on){collapse();return}
   const show=last===id&&ready();
   regen.hidden=!show||!input.action('regen')||!(sheet?slot:swipeSlot(card));
   moreText.hidden=!show||!input.action('continue');
  }
  const unmark=marks.watch(card);
  const binding={id,view,card,ready,refresh,collapse};
  replies.add(binding);
  // Apply the final layout at mount, before the list measures this row.
  refresh(current());
  const observer=new MutationObserver(queue);
  observer.observe(card,{childList:true,attributes:true,attributeFilter:['data-part']});
  const before=card.querySelector('[data-spindle-mount="message_body_before"]');
  if(before)observer.observe(before,{subtree:true,childList:true,attributes:true,attributeFilter:['data-view']});
  queue();
  return ()=>{if(pendingRegen?.source===binding)pendingRegen.cancel();observer.disconnect();runners?.clear();unmark();replies.delete(binding);collapse();line.remove();card.removeAttribute('data-ec-ready');card.removeAttribute('data-ec-sheet');card.removeAttribute('data-ec-companion');queue()};
 }
 function cleanup(){
  live=false;if(raf)cancelAnimationFrame(raf);
  for(const release of off.reverse())try{release?.()}catch{}
  removeCSS();
 }
 try{
  off.push(ctx.ui.registerDomDecorator({mount:'chat_toolbar',render:mountToolHead}));
  off.push(ctx.ui.registerDomDecorator({mount:'chat_input_tools_left',render:mountComposer}));
  off.push(ctx.ui.registerDomDecorator({mount:'message_body_after',render:mountReply}));
  let lastSlash=false;
  if(ctx.composer?.onChange)off.push(ctx.composer.onChange(state=>{
   if(pendingRegen&&(!state.mounted||!pendingRegen.valid()))pendingRegen.cancel();
   const slash=/^\s*\//.test(state.text||'');
   if(slash!==lastSlash||!state.mounted){lastSlash=slash;queue()}
  }));
  if(ctx.connections?.subscribe)off.push(ctx.connections.subscribe(queue));
 }catch(err){cleanup();throw err}
 return cleanup;
}
