// LumiChat · 간편 채팅 | local presentation for Lumiverse 1.3
// Never sends drafts, edits messages, or changes saved profiles.
// Proxy buttons only invoke the matching live native control on a user's click.
const css = `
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
[data-easy-chat] [data-ec-ready][data-part="character"]:not([class*="_hidden_"]):not([class*="_selected_"]):not([class*="_highlight_"]){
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
 font-size:calc(16px * var(--lumiverse-font-scale,1))!important;line-height:1.65!important;word-break:normal;
 --lumiverse-prose-dialogue:var(--ec-text);
 --lumiverse-prose-italic:var(--ec-muted);
}
[data-easy-chat] [data-ec-ready] [data-component="MessageContent"] :is([class*="_prose_"],[data-message-prose]) p:not(:last-child){
 margin-bottom:1.1em!important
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
[data-ec-paper="lilac"]{--ec-paper:#f4efff;--ec-ink:#251d37;--ec-note:#685e77;--ec-link:#6241a0}
[data-ec-paper="night"]{--ec-paper:#142c39;--ec-ink:#f1fbff;--ec-note:#b1c9d3;--ec-link:#8fdef1}
[data-ec-paper="plain"]{--ec-paper:transparent}
[data-easy-chat][data-ec-paper]:not([data-ec-paper="plain"]) [data-ec-ready][data-part="character"] [data-component="MessageContent"]{
 background:var(--ec-paper)!important;color:var(--ec-ink)!important;
 border-radius:4px 20px 20px 20px;box-sizing:border-box;max-width:100%;min-width:0;
 padding:16px 20px;line-height:1.62!important;
 --ec-text:var(--ec-ink);--ec-muted:var(--ec-note);
 --lumiverse-text:var(--ec-ink);--lumiverse-text-muted:var(--ec-note);--lumiverse-text-dim:var(--ec-note);
 --lumiverse-prose-bold:var(--ec-ink);--lumiverse-prose-italic:var(--ec-note);
 --lumiverse-prose-dialogue:var(--ec-ink);--lumiverse-primary-text:var(--ec-link);
 --lumiverse-fill-subtle:color-mix(in srgb,var(--ec-ink) 5%,transparent);
 --lumiverse-fill-strong:color-mix(in srgb,var(--ec-ink) 7%,transparent);
 --lumiverse-border:color-mix(in srgb,var(--ec-ink) 15%,transparent);
}
[data-easy-chat][data-ec-paper]:not([data-ec-paper="plain"]) [data-ec-ready][data-part="character"] [data-component="MessageContent"] [class*="_codeBlock_"]{
 background:#1a2835;--lumiverse-text:#edf5fb;--lumiverse-text-dim:#bdd1dc;--lumiverse-fill-subtle:#ffffff0f
}
/* Join the reply and its actions into one surface. Shortcuts can replace
   the native body with an independent design, so leave those cards alone. */
[data-easy-chat][data-ec-paper]:not([data-ec-paper="plain"]) [data-ec-ready][data-part="character"][data-ec-sheet] [data-component="MessageContent"]{
 border-bottom-left-radius:0;border-bottom-right-radius:0;padding-bottom:0
}
[data-easy-chat][data-ec-paper]:not([data-ec-paper="plain"]) [data-ec-ready][data-part="character"][data-ec-sheet] .ec-answer{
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
[data-easy-chat] [data-ec-slide] > [data-virtual-index] > *{
 translate:0 var(--ec-slide-y,0px)
}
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
 [data-easy-chat][data-ec-paper]:not([data-ec-paper="plain"]) [data-ec-ready][data-part="character"] [data-component="MessageContent"]{
  padding:13px 20px 13px clamp(11px,3.7vw,17px);border-radius:4px 17px 17px 17px
 }
 [data-easy-chat] [data-ec-ready] [data-component="SwipeControls"] button{min-width:40px;min-height:40px}
 .ec-panel button{min-height:44px}
 .ec-panel{padding:8px;grid-template-columns:repeat(2,minmax(0,1fr))}
 .ec-answer{gap:1px}
 .ec-answer button{padding-inline:7px;font-size:12.5px;gap:5px}
 [data-easy-chat][data-ec-paper]:not([data-ec-paper="plain"]) [data-ec-ready][data-part="character"][data-ec-sheet] .ec-answer{
  padding:32px 7px 8px;border-radius:0 0 17px 17px
 }
 .ec-row .ec-model{min-height:44px}
 .ec-panel .ec-section{position:sticky;top:-8px;background:var(--ec-bg);z-index:1}
 .ec-panel .ec-section button{min-height:40px}
}
`;
const paths = {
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
const papers={sky:'하늘',lilac:'라일락',night:'밤바다',plain:'기본'};
function loadPaper(){
 try{
  const value=window.localStorage.getItem(paperKey);
  if(Object.hasOwn(papers,value))return value;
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
// The Android WebView shrinks the list itself. Other hosts only move the
// composer. Measure the readable height once, without adding a second inset.
function followKeyboard(view,area,enabled,latest){
 const viewport=window.visualViewport;
 const composer='textarea[name="chat-message"]';
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 let session,raf=0,settle=0,release=0,slideFrame=0;
 // Observe layout before paint as Android may clamp scrollTop in the very
 // same frame that the WebView grows when the keyboard is dismissed.
 const watch=new ResizeObserver(()=>{
  if(!session)return;
  if(raf)cancelAnimationFrame(raf);
  adjust();
 });
 const insets=new MutationObserver(schedule);
 function measure(list){
  const box=list.getBoundingClientRect();
  const scale=box.height/list.clientHeight||1;
  const edge=Math.min(box.bottom,area.getBoundingClientRect().top,
    viewport?viewport.offsetTop+viewport.height:window.innerHeight);
  return {scale,edge,room:(edge-box.top)/scale,width:list.clientWidth,
   height:list.clientHeight,screen:viewport?.height||window.innerHeight,
   inset:parseFloat(getComputedStyle(area).bottom)||0};
 }
 function clearSlide(){
  cancelAnimationFrame(slideFrame);slideFrame=0;
  const surface=session?.surface;
  if(surface){
   surface.removeAttribute('data-ec-slide');
   surface.style.removeProperty('--ec-slide-y');
  }
  if(session){session.shift=0;session.surface=null}
 }
 function drawShift(state,dy){
  state.shift=Math.round(dy*100)/100;
  state.surface.style.setProperty('--ec-slide-y',state.shift+'px');
 }
 function moveTo(y){
  const state=session,{list}=state;
  // First give Lumiverse the real final offset for its virtualized rows.
  // Interpolate just their visual displacement, never the measured range.
  if(Math.abs(y-list.scrollTop)>.5)list.scrollTop=y;
  const dest=list.scrollTop;
  const delta=dest-state.goal;
  if(Math.abs(delta)<.5)return;
  const from=state.shift+delta;
  state.goal=dest;
  const surface=list.querySelector('[data-virtual-index]')?.parentElement;
  if(!surface||surface===list||reduced?.matches||Math.abs(from)<1.5){
   clearSlide();return;
  }
  if(surface!==state.surface){
   clearSlide();state.surface=surface;surface.setAttribute('data-ec-slide','');
  }
  cancelAnimationFrame(slideFrame);
  drawShift(state,from);
  const began=performance.now();
  // One large resize gets a full glide. A keyboard already delivering a
  // stream of small steps follows faster, starting at the current pixel.
  const ms=Math.min(235,86+Math.abs(delta)*.52);
  function tick(now){
   if(session!==state)return;
   if(!enabled()||!surface.isConnected||state.id!==latest())return stop();
   const t=Math.max(0,Math.min(1,(now-began)/ms));
   const dy=from*(1-t)**3;
   if(reduced?.matches||Math.abs(dy)<.25||t>=1){
    clearSlide();
    if(!state.open&&document.activeElement!==state.field)stop();
    return;
   }
   drawShift(state,dy);
   slideFrame=requestAnimationFrame(tick);
  }
  slideFrame=requestAnimationFrame(tick);
 }
 function stop(){
  if(!session)return;
  clearSlide();
  const {list}=session;session=null;
  watch.disconnect();insets.disconnect();
  cancelAnimationFrame(raf);raf=0;clearTimeout(settle);clearTimeout(release);
  window.removeEventListener('resize',schedule);
  viewport?.removeEventListener('resize',schedule);
  viewport?.removeEventListener('scroll',schedule);
  for(const event of ['wheel','touchmove','pointerdown','keydown'])list.removeEventListener(event,stop,true);
 }
 function start(e){
  if(!enabled()||!e.target.matches(composer)||e.target.disabled||e.target.readOnly)return;
  const list=area.parentElement.querySelector('[data-component="MessageList"]')||view.querySelector('[data-chat-scroll]');
  if(!list?.clientHeight||Math.abs((viewport?.scale||1)-1)>.02)return;
  if(session?.list===list&&session.field===e.target){
   clearTimeout(release);schedule();return;
  }
  stop();
  const base=measure(list);
  if(base.room<60)return;
  session={list,base,field:e.target,top:list.scrollTop,id:latest(),goal:list.scrollTop,shift:0,
   tail:list.scrollHeight-list.clientHeight-list.scrollTop<=80,open:false};
  for(const event of ['wheel','touchmove','pointerdown','keydown'])list.addEventListener(event,stop,{capture:true,passive:true});
  watch.observe(list);watch.observe(area);
  insets.observe(area.parentElement,{attributes:true,attributeFilter:['style']});
  window.addEventListener('resize',schedule);
  viewport?.addEventListener('resize',schedule);
  viewport?.addEventListener('scroll',schedule);
  if(e.type==='pointerdown'&&document.activeElement!==e.target)release=setTimeout(stop,1000);
  schedule();
 }
 function schedule(){
  if(!session)return;
  if(!raf)raf=requestAnimationFrame(adjust);
  clearTimeout(settle);
  // Let the virtualizer measure rows and publish its final input safe zone.
  settle=setTimeout(()=>{if(session&&!raf)raf=requestAnimationFrame(adjust)},160);
 }
 function adjust(){
  raf=0;
  if(!session)return;
  const {list,base,id,tail,top,field}=session;
  if(!enabled()||!list.isConnected||!field.isConnected||id!==latest()||
     Math.abs((viewport?.scale||1)-1)>.02)return stop();
  const now=measure(list);
  if(Math.abs(now.width-base.width)>40||now.room<22)return stop();
  const lost=base.room-now.room;
  if(!session.open){
   // A growing draft or an open tools panel alone isn't a keyboard.
   const changed=Math.max(base.height-now.height,base.screen-now.screen,now.inset-base.inset);
   if(lost<64||changed<48||document.activeElement!==field)return;
   session.open=true;
  }
  const max=Math.max(0,list.scrollHeight-list.clientHeight);
  // Keep the previously visible last line when reading older history.
  // At the tail prioritize prose if a large footer or code block would
  // consume the space above the keyboard. Do not change the message itself.
  let goal=tail?max:top+Math.max(0,lost);
  if(tail&&lost>36){
   const cards=list.querySelectorAll('[data-ec-ready]');
   const card=cards[cards.length-1];
   const body=card?.dataset.part==='character'&&card.querySelector('[data-component="MessageContent"]');
   if(body?.offsetHeight&&!body.hasAttribute('data-message-streaming')&&!body.querySelector('[data-long-message-toggle][aria-expanded="false"]')){
    const blocks=body.querySelectorAll(':is([class*="_prose_"],[data-message-prose]) :is(p,li,blockquote,table,h1,h2,h3,h4,h5,h6)');
    const line=blocks[blocks.length-1]||body;
    const end=line.getBoundingClientRect().bottom;
    const target=list.scrollTop+(end-now.edge)/now.scale-session.shift;
    const trailing=max-target;
    if(line.offsetHeight&&trailing>Math.min(148,now.room*.47)){
     const hasInfo=body.getBoundingClientRect().bottom-end>60&&body.querySelector('pre');
     // Show the actions too when there is room. Don't jump backwards to
     // an earlier paragraph during the first small steps of a resize.
     const actions=card.querySelector('.ec-answer:not([hidden])');
     const reserve=actions&&!hasInfo&&now.room>=226?128:Math.min(24,now.room*.12);
     goal=hasInfo?target+reserve:Math.max(top,target+reserve);
    }
   }
  }
  const y=Math.max(0,Math.min(max,goal));
  moveTo(y);
  if(lost<18){
   session.open=false;
   if(!slideFrame&&document.activeElement!==field)stop();
  }
 }
 function blur(e){
  if(session?.field!==e.target)return;
  clearTimeout(release);release=setTimeout(stop,800);
 }
 area.addEventListener('pointerdown',start,true);
 area.addEventListener('focusin',start);
 area.addEventListener('focusout',blur);
 return ()=>{
  stop();area.removeEventListener('pointerdown',start,true);
  area.removeEventListener('focusin',start);area.removeEventListener('focusout',blur);
 };
}
export function setup(ctx){
 const off=[], inputs=new Set(), replies=new Set(),heads=new Map();
 let active=true,live=true,raf=0,lock=0,paper=loadPaper();
 const current=()=>ctx.messages.getLatestMessageId();
 const viewOf=el=>el.closest('[data-component="ChatView"]');
 const latestInput=row=>[...inputs].find(i=>i.view===row.view&&i.area.isConnected&&i.row.isConnected);
 const removeCSS=ctx.dom.addStyle(css);
 function queue(){
  if(!live||raf)return;
  raf=requestAnimationFrame(()=>{
   raf=0;if(!live)return;
   const last=current();
   for(const i of inputs)i.refresh();
   for(const r of replies)r.refresh(last);
  });
 }
 function toggle(on){
  active=on;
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
  const note=makeButton('작가 노트','note',()=>subtool('note'),'ec-note');
  const model=makeButton('연결 전환','link',()=>trigger(action('connections')),'ec-model',false);
  const modelText=tag('span','ec-title','연결');
  model.append(modelText,icon('down'));
  row.append(plus,bolt,note,model);
  root.append(row,restore,panel);
  plus.setAttribute('aria-expanded','false');
  let request=0;
  function dismiss(){
   request++;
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
  // Use the actual chat settings and author's note. Never choose a menu row by index.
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
    pick.setAttribute('aria-pressed',String(paper===id));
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
   const colors=makeButton('본문 배경','',openPapers,'ec-papers');
   colors.prepend(paperChip(paper));panel.append(colors);
   const direct=['persona','lorebook','addons','tools','extras'];
   if(!action('tools')||!heads.has(area))direct.push(...writingIds);
   for(const id of direct)appendNative(action(id),menuNames[id]);
   const handled=[...direct,...writingIds,'connections','regen','continue'];
   const last=current();
   const hasAnswer=Array.from(replies).some(r=>r.view===view&&r.id===last&&r.ready());
   if(!hasAnswer)for(const id of ['regen','continue'])appendNative(action(id),menuNames[id]);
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
   if(on&&view.dataset.ecPaper!==paper)view.dataset.ecPaper=paper;
   if(!on)delete view.dataset.ecPaper;
   const {head,writing}=heads.get(area)||{};
   if(head){
    const tool=on&&openedTool(area);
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
   flag(area,'data-easy-slash',hasSlash||!!strip&&!shortcuts());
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
   if(changes.some(c=>!root.contains(c.target)))queue();
  });
  observer.observe(area,{subtree:true,childList:true,attributes:true,attributeFilter:['title','disabled','data-composer-action','class']});
  const ro=new ResizeObserver(dimensions);ro.observe(nativeRow);ro.observe(area);
  const unwatchKeyboard=followKeyboard(view,area,()=>live&&active&&area.hasAttribute('data-easy-input'),current);
  window.visualViewport?.addEventListener('resize',dimensions);
  const binding={area,view,row,action,dismiss,refresh,closeTool};
  inputs.add(binding);dimensions();queue();
  return ()=>{
   inputs.delete(binding);unwatchKeyboard();observer.disconnect();ro.disconnect();dismiss();
   document.removeEventListener('pointerdown',outside,true);
   document.removeEventListener('keydown',esc,true);
   window.visualViewport?.removeEventListener('resize',dimensions);
   row.remove();panel.remove();restore.remove();
   if(![...inputs].some(i=>i.area===area)){
    clearRelocated();
    const slots=heads.get(area);
    if(slots){slots.head.hidden=true;slots.writing.hidden=true;slots.writing.replaceChildren();delete slots.writing.dataset.keys}
    for(const a of ['data-easy-input','data-easy-slash','data-ec-narrow','data-ec-tight'])area.removeAttribute(a);
    area.style.removeProperty('--ec-cap');view.removeAttribute('data-easy-chat');delete view.dataset.ecPaper;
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
  line.setAttribute('role','group');line.setAttribute('aria-label','메시지 작업');
  const orig=()=>card.querySelector(':scope > [class*="_actionsWrap_"],:scope > [data-component="BubbleActions"]');
  const ready=()=>!!orig()&&card.dataset.part==='character'&&card.isConnected;
  function press(which){
   if(!active||current()!==id||!ready()||performance.now()<lock)return;
   const el=latestInput(binding)?.action(which);
   if(!el?.isConnected||el.disabled)return;
   lock=performance.now()+700;el.click();
  }
  const regen=makeButton('재생성','regen',()=>press('regen'),'ec-regen');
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
   flag(card,'data-ec-ready',on);line.hidden=!on;
   flag(card,'data-ec-sheet',on&&card.dataset.part==='character'&&
    !!card.querySelector('[data-component="MessageContent"]')&&!card.querySelector('.lsc-look[data-view="styled"]'));
   if(!on){collapse();return}
   const show=last===id&&ready();
   regen.hidden=!show||!input.action('regen');
   moreText.hidden=!show||!input.action('continue');
  }
  const binding={id,view,ready,refresh,collapse};
  replies.add(binding);
  const observer=new MutationObserver(queue);
  observer.observe(card,{childList:true,attributes:true,attributeFilter:['data-part']});
  const before=card.querySelector('[data-spindle-mount="message_body_before"]');
  if(before)observer.observe(before,{subtree:true,childList:true,attributes:true,attributeFilter:['data-view']});
  queue();
  return ()=>{observer.disconnect();replies.delete(binding);collapse();line.remove();card.removeAttribute('data-ec-ready');card.removeAttribute('data-ec-sheet');queue()};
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
   const slash=/^\s*\//.test(state.text||'');
   if(slash!==lastSlash||!state.mounted){lastSlash=slash;queue()}
  }));
  if(ctx.connections?.subscribe)off.push(ctx.connections.subscribe(queue));
 }catch(err){cleanup();throw err}
 return cleanup;
}
