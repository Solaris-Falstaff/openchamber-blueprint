(()=>{var M="openchamber.sdk",I=1;var ox=`
:root {
  /* Quiet at rest like the app's own thumbs; hover gives a clear grab target. */
  --oc-scrollbar-thumb: color-mix(in srgb, var(--oc-muted, currentColor) 18%, transparent);
  --oc-scrollbar-thumb-hover: color-mix(in srgb, var(--oc-muted, currentColor) 36%, transparent);
  scrollbar-gutter: stable;
}
* {
  scrollbar-width: thin;
  scrollbar-color: transparent transparent;
}
:hover, [data-oc-scrolling] {
  scrollbar-color: var(--oc-scrollbar-thumb) transparent;
}
/* Chromium's standard scrollbar properties otherwise override its pseudo-elements. */
@supports selector(::-webkit-scrollbar) {
  *, :hover, [data-oc-scrolling] { scrollbar-width: auto; scrollbar-color: auto; }
  ::-webkit-scrollbar { width: 6px; height: 6px; background: transparent; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb {
    background: transparent;
    border-radius: 999px;
    min-width: 24px;
    min-height: 24px;
  }
  :hover::-webkit-scrollbar-thumb, [data-oc-scrolling]::-webkit-scrollbar-thumb { background: var(--oc-scrollbar-thumb); }
  ::-webkit-scrollbar-thumb:hover { background: var(--oc-scrollbar-thumb-hover); }
  ::-webkit-scrollbar-corner { background: transparent; }
  ::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
}
@media (forced-colors: active) {
  *, :hover, [data-oc-scrolling] { scrollbar-color: auto; }
  ::-webkit-scrollbar-thumb, ::-webkit-scrollbar-thumb:hover { background: CanvasText; }
}
`;function si(o){let p=o.documentElement;if(p.hasAttribute("data-oc-scrollbar-activity"))return;p.setAttribute("data-oc-scrollbar-activity","");let r=new WeakMap;o.addEventListener("scroll",(b)=>{let n=b.target===o?p:b.target;if(!(n instanceof Element))return;if(!n.hasAttribute("data-oc-scrolling"))n.setAttribute("data-oc-scrolling","");let c=r.get(n);if(c!==void 0)clearTimeout(c);r.set(n,setTimeout(()=>{r.delete(n),n.removeAttribute("data-oc-scrolling")},1000))},{capture:!0,passive:!0})}var W1=`(${si.toString()})(document);`;var px=128,rx=65536;var Ac=128;var wc=65536;var ur=1024;var An=1024;class t extends Error{code;constructor(o,p){super(p);this.name="HostRequestError",this.code=o}}var co=(o,p=1024)=>{if(!o.trim()||o.length>p)throw new t("HOST_REJECTED",`Identity must contain 1 to ${p} characters.`)};var Ui=8000,ui=192000,Ri=120000;var V1=(o)=>{let p=[],r=0,b=0;return{push:(n)=>{p.push(n),b+=n.length;while(b-r>o&&p.length>1){let c=p.shift();b-=c?.length??0,r=0}},pull:(n)=>{let c=0;while(c<n.length&&p.length>0){let a=p[0],x=Math.min(n.length-c,a.length-r);if(n.set(a.subarray(r,r+x),c),c+=x,r+=x,r>=a.length)p.shift(),b-=a.length,r=0}n.fill(0,c)},clear:()=>{p.length=0,r=0,b=0}}},Ci=({isEnabled:o,envelope:p,nextId:r,send:b,postClose:n})=>{let c=null;return{open:async()=>{if(c)throw new t("HOST_REJECTED","The microphone is already open in this frame.");if(!o())throw new t("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let i=globalThis.AudioContext;if(!(i instanceof Function))throw new t("UNSUPPORTED","This frame has no Web Audio.");let k=new i;if(k.sampleRate<Ui||k.sampleRate>ui)throw k.close().catch(()=>{return}),new t("UNSUPPORTED",`Audio at ${k.sampleRate} Hz is not supported.`);let g=k.state==="suspended"?k.resume().catch(()=>{return}):void 0,O=V1(Math.round(k.sampleRate/4)),S=k.createScriptProcessor(1024,1,1);S.onaudioprocess=(P)=>O.pull(P.outputBuffer.getChannelData(0));let C=k.createMediaStreamDestination();S.connect(C);let G=new Set,X={queue:O,endedListeners:G,release:()=>{S.onaudioprocess=null,S.disconnect(),O.clear();for(let P of C.stream.getTracks())P.stop();k.close().catch(()=>{return})}};c=X;try{let P=await b({...p,type:"microphone-open",id:r(),payload:{sampleRate:k.sampleRate}},Ri);if(!P||!("opened"in P)||P.opened!==!0)throw new t("HOST_REJECTED","Host did not open the microphone.");if(await g,c!==X)throw new t("DISCONNECTED","The microphone closed while it was opening.")}catch(P){if(c===X)c=null;throw X.release(),n(),P}return{stream:C.stream,close:()=>{if(c!==X)return;c=null,X.release(),n()},onEnded:(P)=>{return G.add(P),()=>{G.delete(P)}}}},handleMessage:(i)=>{if(i.type==="microphone-audio"){c?.queue.push(i.payload.samples);return}let k=c;if(!k)return;c=null,k.release();for(let g of k.endedListeners)try{g(i.payload.reason)}catch(O){console.error(O)}},release:()=>{if(!c)return;n(),c.release(),c=null}}};var Ni=/^[a-z][a-z0-9-]{0,39}$/;var Gi=(o)=>Object(o)===o&&!Array.isArray(o),bx=(o,p)=>Object.keys(o).every((r)=>p.includes(r)),di=(o)=>String(o)===o&&o.length>=1&&o.length<=60,$i=(o)=>String(o)===o&&o.length>=1&&o.length<=80,Mi=(o)=>{if(!Array.isArray(o)||o.length>4)return!1;let p=new Set;for(let r of o){if(!Gi(r)||!Ni.test(r.id)||!di(r.label))return!1;if(r.disabled!==void 0&&r.disabled!==!0&&r.disabled!==!1)return!1;if(p.has(r.id))return!1;if(p.add(r.id),r.kind==="button"){if(!bx(r,["kind","id","label","disabled"]))return!1;continue}if(r.kind!=="select"||!bx(r,["kind","id","label","value","options","disabled"]))return!1;if(!$i(r.value)||!Array.isArray(r.options)||r.options.length<1||r.options.length>16)return!1;let b=new Set;for(let n of r.options){if(!Gi(n)||!bx(n,["value","label"])||!$i(n.value)||!di(n.label)||b.has(n.value))return!1;b.add(n.value)}if(!b.has(r.value))return!1}return!0};var tc=60,Ii=(o)=>{if(o===null||o===void 0)return{ok:!0,summary:null};if(typeof o!=="string")return{ok:!1,message:`Status summary must be a string of 1 to ${tc} characters, or null.`};let p=o.trim();if(p.length===0)return{ok:!0,summary:null};if(p.length>tc)return{ok:!1,message:`Status summary must be at most ${tc} characters.`};return{ok:!0,summary:p}},Xi=(o,p,r,b)=>({setStatusSummary:(n)=>{let c=b();if(c===void 0)return r("UNSUPPORTED","This host does not support status summaries.");let a=Ii(n);if(!a.ok)return r("HOST_REJECTED",a.message);return o({channel:M,v:I,type:"status-summary",id:p(),payload:{summary:a.summary,scope:c}})}});var li=["{id}","{segment}","{segments+}"];var Wg=new Set(li);var Pi=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var Kg=new Set(Pi);var sc=20000000,Uc=256;var nx=(o)=>("bytes"in o)?o.bytes.byteLength:o.content.length,zi=(o,p)=>{if(o.path!==p.path||o.readOnly!==p.readOnly)return!1;if(o.encoding==="text"||p.encoding==="text")return o.encoding==="text"&&p.encoding==="text"&&o.content===p.content;if(o.bytes.byteLength!==p.bytes.byteLength)return!1;for(let r=0;r<o.bytes.byteLength;r+=1)if(o.bytes[r]!==p.bytes[r])return!1;return!0};var Vi=128,Li=256,Di=86400000,Wi=(o,p)=>String(o)===o&&o.length>0&&o.length<=p,cx=(o)=>o!==null&&o!==void 0&&Object(o)===o&&Wi(o.providerID,Vi)&&Wi(o.modelID,Li),j1=(o)=>Boolean(o&&"model"in o&&(o.model===null||cx(o.model))),yi=(o,p,r,b)=>({pickModel:async(n={})=>{if(!b())return r("UNSUPPORTED","This OpenChamber cannot show its model picker to extensions.");let c=n.current;if(c!==void 0&&!cx(c))return r("HOST_REJECTED","current needs a providerID and a modelID.");let a=await o({channel:M,v:I,type:"pick-model",id:p(),payload:c?{current:{providerID:c.providerID,modelID:c.modelID}}:{}},Di);if(!j1(a))return r("HOST_REJECTED","Host did not return a model choice.");return a.model}});var ax=120,xx=500,ix=128,Hi=(o)=>Boolean(o&&"delivered"in o&&(o.delivered===!0||o.delivered===!1&&("reason"in o)&&o.reason==="extension-disabled")),Ki=(o,p,r,b)=>({notify:async(n)=>{if(!b())return r("UNSUPPORTED","This host does not support extension notifications.");let c=n.title.trim();if(!c||c.length>ax)return r("HOST_REJECTED",`Notification title must contain 1 to ${ax} characters.`);let a={title:c};if(n.body!==void 0){let h=n.body.trim();if(!h||h.length>xx)return r("HOST_REJECTED",`Notification body must contain 1 to ${xx} characters.`);a.body=h}if(n.tag!==void 0){let h=n.tag.trim();if(!h||h.length>ix)return r("HOST_REJECTED",`Notification tag must contain 1 to ${ix} characters.`);a.tag=h}if(n.showWhenFocused!==void 0)a.showWhenFocused=n.showWhenFocused;let x=await o({channel:M,v:I,type:"notify",id:p(),payload:a});if(!Hi(x))return r("HOST_REJECTED","Host did not return a notification result.");return x}});var Fi=/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;var q1=new Set(["prototype","constructor"]),uc=(o)=>o!==null&&o!==void 0&&Object(o)!==o&&String(o)===o,fx=(o)=>o===!0||o===!1,B1=(o)=>uc(o)||Number.isFinite(o)||fx(o);var Cb=(o)=>uc(o)&&Fi.test(o)&&!q1.has(o);var Yi=(o)=>{if(o===null||o===void 0||Array.isArray(o)||Object(o)!==o)return!1;let p=Object.getPrototypeOf(o);return p===null||p===Object.prototype},Gb=(o)=>{if(!Yi(o))return!1;let p=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,r])=>r.enumerable);if(p.length>32)return!1;if(!p.every(([r,b])=>("value"in b)&&Cb(r)&&B1(b.value)))return!1;return new TextEncoder().encode(JSON.stringify(o)).byteLength<=65536},_x=(o)=>{if(!Yi(o))return!1;let p=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,r])=>r.enumerable);for(let[r,b]of p){if(!("value"in b))return!1;if(r==="options"){if(b.value!==void 0&&!Gb(b.value))return!1}else if(r==="unset"){if(b.value!==void 0){if(!Array.isArray(b.value)||b.value.length>32)return!1;if(!b.value.every((n)=>uc(n)&&Cb(n)))return!1}}else if(r==="replace"){if(b.value!==void 0&&!fx(b.value))return!1}else return!1}return!0},v1=(o)=>Array.isArray(o)&&o.length<=32&&o.every((p)=>uc(p)&&Cb(p)),Rc=(o)=>Boolean(o&&"kind"in o&&o.kind==="opencode-plugin-options"&&Gb(o.options)&&v1(o.secretsSet)&&(o.applied===void 0||fx(o.applied)));var Ji={channel:M,v:I},Zi=(o)=>o.applied===void 0?{options:o.options,secretsSet:o.secretsSet}:{options:o.options,secretsSet:o.secretsSet,applied:o.applied},e1=(o)=>{if(Array.isArray(o))return!1;let p=Object.getPrototypeOf(o);return p===null||p===Object.prototype},oh=(o)=>Object(o)!==o&&String(o)===o,Qi=({send:o,nextId:p,refuse:r,hostSupportsOptions:b,emit:n})=>{let c=new Set,a=null;return{calls:{getOpenCodePluginOptions:async()=>{if(!b())return r("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");let h=await o({...Ji,type:"opencode-plugin-options-get",id:p()});if(!Rc(h))return r("HOST_REJECTED","Host did not return OpenCode plugin options.");return Zi(h)},setOpenCodePluginOptions:async(h,i)=>{if(!b())return r("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");if(!Gb(h))return r("HOST_REJECTED","Plugin options must be a bounded JSON object with safe keys.");let k={options:h};if(i!==void 0){if(i===null||Object(i)!==i||!e1(i))return r("HOST_REJECTED","Plugin options update settings must be a plain object.");let O=Object.entries(Object.getOwnPropertyDescriptors(i)).filter(([,S])=>S.enumerable);for(let[S,C]of O)if(!("value"in C)||S!=="unset"&&S!=="replace")return r("HOST_REJECTED","Plugin options update only supports unset and replace.");if(i.unset!==void 0)k.unset=i.unset;if(i.replace!==void 0)k.replace=i.replace}if(!_x(k))return r("HOST_REJECTED","Plugin options update is invalid.");let g=await o({...Ji,type:"opencode-plugin-options-set",id:p(),payload:k});if(!Rc(g))return r("HOST_REJECTED","Host did not return updated OpenCode plugin options.");return Zi(g)},onOpenCodePluginOptions:(h)=>{if(c.add(h),a)h(a);return()=>{c.delete(h)}}},push:({payload:h})=>{if(!Gb(h.options)||!Array.isArray(h.secretsSet)||!h.secretsSet.every((k)=>oh(k)&&Cb(k)))return;let i=h.applied===void 0?{options:h.options,secretsSet:h.secretsSet}:{options:h.options,secretsSet:h.secretsSet,applied:h.applied};a=i,n(c,i)},dispose:()=>{c.clear(),a=null}}};var mi=(o,p)=>{let r=(n)=>{o.add(n);let c=p();if(c)n(c);return()=>{o.delete(n)}};return{onReady:r,onLocale:(n)=>{let c=null;return r((a)=>{if(a.locale===c)return;c=a.locale,n(a.locale)})}}};var ji=/^[A-Za-z0-9_-]{1,80}$/;var qi=["left","right","top","bottom"];var Bi=(o,p=0,r={remaining:16000})=>{if(--r.remaining<0||p>=32)return!1;if(o===null)return!0;let b=Array.isArray(o)?o:Object(o)===o?Object.values(o):[];for(let n of b)if(!Bi(n,p+1,r))return!1;return!0},hx=(o)=>{if(o===null||o===!0||o===!1)return!0;if(Array.isArray(o))return Object.keys(o).every((p)=>/^(0|[1-9]\d*)$/.test(p)&&Number(p)<o.length)&&o.every(hx);if(Object(o)===o){let p=Object.getPrototypeOf(o);return(p===null||p===Object.prototype)&&Object.values(o).every(hx)}return String(o)===o||Number.isFinite(o)},kx=(o)=>{try{if(String(o.id)!==o.id||!ji.test(o.id)||!Number.isFinite(o.anchor.x)||Math.abs(o.anchor.x)>1e5||!Number.isFinite(o.anchor.y)||Math.abs(o.anchor.y)>1e5||!Number.isFinite(o.anchor.width)||!Number.isFinite(o.anchor.height)||o.anchor.width<=0||o.anchor.height<=0||o.anchor.width>1e5||o.anchor.height>1e5||!Number.isInteger(o.width)||o.width<160||o.width>640||!Number.isInteger(o.height)||o.height<48||o.height>480||o.side!==void 0&&!qi.includes(o.side)||o.focus!==void 0&&o.focus!==!0&&o.focus!==!1||!Bi(o.data)||!hx(o.data))return!1;return JSON.stringify(o.data).length<=16000}catch{return!1}},Tx=(o)=>o?.surface==="block"&&o.block?.placement==="popover"?o.block.name:null,vi=(o,p)=>(r)=>{if(!("key"in r)||r.key!=="Escape")return;let b=o(),n=b?.surface==="popover"?b.popover?.id:Tx(b);if(!n)return;r.preventDefault(),p(n)};var ei=/^[0-9a-f]{7,64}$/i,of=(o)=>ei.test(o),gx=255,pf=(o,p,r)=>({openSurface:(b,n)=>o({channel:M,v:I,type:"open-surface",id:p(),payload:n===void 0?{surfaceId:b}:{surfaceId:b,options:n}}),openCommit:(b)=>of(b)?o({channel:M,v:I,type:"open-commit",id:p(),payload:{sha:b}}):r("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:b})=>{let n=b.trim();if(!n||n.length>gx)return r(`Base must contain 1 to ${gx} characters.`);return o({channel:M,v:I,type:"open-walkthrough",id:p(),payload:{base:n}})}});var ph=(o)=>o<=31||o>=127&&o<=159||o===1564||o===8206||o===8207||o>=8234&&o<=8238||o>=8294&&o<=8297,rf=(o)=>{if(o===void 0||String(o)!==o)return;let p="";for(let b=0;b<o.length;b+=1){let n=o.charCodeAt(b);p+=ph(n)?" ":o[b]}let r=p.replace(/\s+/g," ").trim().slice(0,200).trim();return r.length>0?r:void 0},bf=(o)=>{if(!o.dirty)return{dirty:!1};let p=rf(o.reason);return p?{dirty:!0,reason:p}:{dirty:!0}},nf=(o)=>{let p=null,r=null,b=(n)=>{if(!o.canPost()||!o.isSupported())return;if(r&&r.dirty===n.dirty&&r.reason===n.reason)return;r={dirty:n.dirty,reason:n.reason},o.post({...o.envelope,type:"page-dirty",payload:n})};return{report:(n)=>{if(!o.canPost()||!n||n.dirty!==!0&&n.dirty!==!1)return;let c=bf(n);if(!o.hasReady()){p=c;return}b(c)},onReady:(n)=>{if(!n){p=null,r=null;return}if(p!==null){let c=p;p=null,b(c)}},dispose:()=>{p=null,r=null}}};var Sx=2000;var af=["file","directory","other","missing"],Ex=(o)=>Boolean(o&&"sessionId"in o),Ax=(o)=>Boolean(o&&"sent"in o&&!("sessionId"in o));var Cc=500,Gc=32000,xf=16000,ff=128,_f=200,dc=2000,hf=16000,kf=80,Tf=200,gf=16000;var Of=2000;var wx=20000,$c=1024,Nc=2000000;var Mc=64000,Ic=8000,tx=4000;var sx=960000;var Sf=999,Ef=1e4,wn=500,Xc=1024,Ux=512,lc=2048,tn=32,ux=120000,Af=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","TOO_MANY_NOTIFICATIONS","UNSUPPORTED"],wf=["stopped","starting","ready","failed"],rh=new Set(Af),tf=(o)=>rh.has(o),sf=(o)=>o&&tf(o)?o:"HOST_REJECTED",db=(o)=>{if(o===void 0)return!1;if(o===null||o===!0||o===!1)return!0;if(String(o)===o)return!0;if(Number(o)===o)return Number.isFinite(o);if(Array.isArray(o))return o.every(db);if(Object(o)===o)return Object.values(o).every(db);return!1},Uf=(o)=>db(o)&&JSON.stringify(o).length<=gf,cf=(o)=>o?.trim().slice(0,Tf)??"",jr=(o)=>{let p=o.id.trim().slice(0,ff),r=o.title.trim().slice(0,_f),b=o.url.trim().slice(0,dc),n=o.text?.trim().slice(0,hf),c=o.author?.trim().slice(0,kf),a=o.kind==="pull"?"pull":"issue",x={providerId:o.providerId.trim(),id:p,title:r||p,url:b,kind:a};if(n)x.text=n;if(c)x.author=c;if(a==="pull"){let h=cf(o.branches?.head),i=cf(o.branches?.base);if(h&&i)x.branches={head:h,base:i}}if(Uf(o.data))x.data=o.data;return x},Rx=(o)=>{let p=jr(o);if(o.projectId)p.projectId=o.projectId;if(o.navigation)p.navigation=o.navigation;if(o.worktree)p.worktree=o.worktree;return p},Cx=(o)=>{let p={text:o.text.trim().slice(0,xf)};if(o.send)p.send=!0;return p},Gx=(o)=>{if(o===null||!Number.isFinite(o))return null;return Math.min(Sf,Math.max(0,Math.round(o)))},dx=(o)=>{if(!Number.isFinite(o))return 0;return Math.min(Ef,Math.max(0,Math.ceil(o)))};var $b=(o)=>o.length>0&&o.length<=$c&&!o.includes("\x00")&&!o.includes("\\");var sn=(o)=>{if(!o.startsWith("/")||o.includes("\x00")||o.includes("\\")||o.includes("://"))return!1;if(o.length>Of)return!1;return!o.split("/").some((r)=>r==="."||r==="..")},bh=new Set(wf),$x=(o)=>Boolean(o&&"status"in o&&bh.has(String(o.status))&&!("body"in o)),Nx=(o)=>Boolean(o&&"content"in o&&String(o.content)===o.content),Mx=(o)=>Boolean(o&&"written"in o&&o.written===!0),Ix=(o)=>Boolean(o&&"entries"in o&&Array.isArray(o.entries)),nh=new Set(af),Xx=(o)=>Boolean(o&&"kind"in o&&"size"in o&&nh.has(String(o.kind))&&Number.isFinite(o.size)),lx=(o)=>Boolean(o&&"text"in o&&String(o.text)===o.text&&!("status"in o)),ch=new Set(["workspace","shells","knowledge","workflow-runs","ready","directory","session","connection","settings","opencode-plugin-options","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),ah=(o)=>Object(o)===o?o:null,Ox=(o)=>String(o)===o&&o.length>0,xh=(o)=>{if(!Ox(o.id))return null;if(o.ok===!0){let p={channel:M,v:I,type:"result",id:o.id,ok:!0};if(Object(o.payload)===o.payload)p.payload=o.payload;return p}if(o.ok===!1&&Ox(o.error))return{channel:M,v:I,type:"result",id:o.id,ok:!1,error:o.error,code:sf(Ox(o.code)?o.code:void 0)};return null},Px=(o)=>{let p=ah(o);if(!p||p.channel!==M||p.v!==I)return null;if(p.type==="result")return xh(p);if(!ch.has(String(p.type))||Object(p.payload)!==p.payload)return null;return p};var uf=(o,p,r,b)=>{let n={channel:M,v:I},c=(x)=>x!==void 0&&(!x.trim()||x.length>1024),a=()=>r("UNSUPPORTED","This OpenChamber cannot target a session or remove a link.");return{sessionLink:(x)=>{if(c(x.sessionId))return r("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(x.sessionId!==void 0&&!b())return a();return o({...n,type:"session-link",id:p(),payload:{...jr(x),sessionId:x.sessionId}})},sessionUnlink:({url:x,sessionId:h})=>{if(c(h))return r("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(!b())return a();let i=x.trim().slice(0,dc);if(!i)return r("BAD_PATH","A link URL is required.");return o({...n,type:"session-unlink",id:p(),payload:{url:i,sessionId:h}})}}};var zx=67108864,Rf=300000,Pc=(o)=>Boolean(o&&"status"in o&&"body"in o&&Number.isInteger(o.status)),Cf=(o)=>Boolean(o&&"status"in o&&"bytes"in o&&Number.isInteger(o.status)&&o.bytes instanceof Uint8Array),Gf=(o,p,r,b,n)=>{async function c(a){if(!sn(a.path))return b();let x=a.responseType==="bytes",h=a.bytes!==void 0||x;if(h&&!n())return r("UNSUPPORTED","This OpenChamber cannot move bytes between a panel and its service.");if(a.bytes!==void 0){if(!(a.bytes instanceof Uint8Array)||a.body!==void 0||a.method==="GET")return r("HOST_REJECTED","Send bytes as a Uint8Array, without a body, on a method other than GET.");if(a.bytes.byteLength>zx)return r("FILE_TOO_LARGE",`Bytes are over ${zx}.`)}let i={channel:M,v:I,type:"service-request",id:p(),payload:a},k=await(h?o(i,Rf):o(i));if(x){if(Cf(k))return k}else if(Pc(k))return k;return r("HOST_REJECTED","Host service request result was empty.")}return c};var df=(o)=>{if(!o||Object(o)!==o)return!1;let p=o;if(p.kind==="image"){let r=String(p.mime),b=String(p.dataUrl),n=p.background===null?null:String(p.background);return r===p.mime&&r.length>0&&b===p.dataUrl&&b.startsWith("data:")&&(n===null||n===p.background)}if(p.kind==="symbol"){let r=String(p.symbol),b=p.color===null?null:String(p.color);return r===p.symbol&&r.length>0&&(b===null||b===p.color)}return!1};var $f=(o,p,r,b)=>{let n={channel:M,v:I},c=async(a)=>{if(a.kind!=="projects")r(a.projectId);let x=await o({...n,type:"workspace-read",id:p(),payload:a});if(!x||!("kind"in x)||!("state"in x)||x.kind!==a.kind)return b("Host did not return workspace data.");return x};return{listProjects:async()=>{let a=await c({kind:"projects"});if(a.kind!=="projects")return b("Expected projects.");return a},getProjectIcon:async(a)=>{r(a);let x=await o({...n,type:"project-icon",id:p(),payload:{projectId:a}});if(!df(x))return b("Host did not return a project icon.");return x},listWorktrees:async(a)=>{let x=await c({kind:"worktrees",projectId:a});if(x.kind!=="worktrees")return b("Expected worktrees.");return x},listSessions:async(a)=>{let x=await c({kind:"sessions",projectId:a});if(x.kind!=="sessions")return b("Expected sessions.");return x}}};var Nb={channel:M,v:I},Wx=(o)=>Number.isSafeInteger(o)&&o>=0,Nf=(o)=>Array.isArray(o.plans)&&Array.isArray(o.todos)&&Wx(o.plansTotal)&&Wx(o.todosTotal)&&(o.complete===!0||o.complete===!1)&&["ready","loading","error"].includes(o.state),Mf=({send:o,post:p,nextId:r,isDisposed:b,emit:n})=>{let c=new Map;return{calls:{listKnowledge:async(x,h)=>{co(x,ur);let{plansOffset:i,todosOffset:k}=h??{};if([i,k].some((O)=>O!==void 0&&!Wx(O)))throw new t("HOST_REJECTED","Knowledge offsets must be non-negative safe integers.");let g=await o({...Nb,type:"knowledge-list",id:r(),payload:{projectId:x,plansOffset:i,todosOffset:k}});if(!g||!("kind"in g)||g.kind!=="knowledge"||g.projectId!==x||!Nf(g))throw new t("HOST_REJECTED","Host did not return project knowledge.");return g},onKnowledge:async(x,h)=>{co(x,ur);let i=r(),k=()=>{if(!c.delete(i)||b())return;p({...Nb,type:"knowledge-unsubscribe",id:r(),payload:{subscriptionId:i}})};c.set(i,(g)=>{if(g?.kind==="knowledge"&&g.projectId===x&&Nf(g))h(g)});try{await o({...Nb,type:"knowledge-subscribe",id:r(),payload:{subscriptionId:i,projectId:x}})}catch(g){throw k(),g}return k},readKnowledgePlan:async(x,h)=>{co(x,ur),co(h,ur);let i=await o({...Nb,type:"knowledge-read-plan",id:r(),payload:{projectId:x,planId:h}});if(!i||!("id"in i)||i.id!==h||!("title"in i)||String(i.title)!==i.title||!("body"in i)||String(i.body)!==i.body)throw new t("HOST_REJECTED","Host did not return a project plan.");return{id:i.id,title:i.title,body:i.body}},openKnowledgePlan:async(x,h)=>{co(x,ur),co(h,ur),await o({...Nb,type:"knowledge-open-plan",id:r(),payload:{projectId:x,planId:h}})}},push:({payload:x})=>{let h=c.get(x.subscriptionId);if(h)n([h],x.snapshot)},dispose:()=>{for(let x of c.keys())p({...Nb,type:"knowledge-unsubscribe",id:r(),payload:{subscriptionId:x}});c.clear()}}};var zc={channel:M,v:I},If=(o,p)=>Boolean(o&&"kind"in o&&o.kind==="workflow-runs"&&o.sessionId===p&&Array.isArray(o.runs)&&Number.isSafeInteger(o.runsTotal)&&o.runsTotal>=0&&(o.complete===!0||o.complete===!1)&&["loading","ready","error","unavailable"].includes(o.state)),Xf=({send:o,post:p,nextId:r,isDisposed:b,emit:n})=>{let c=new Map,a=(h)=>p({...zc,type:"workflow-runs-unsubscribe",id:r(),payload:{subscriptionId:h}});return{calls:{listWorkflowRuns:async(h,i)=>{co(h,An);let{runsOffset:k}=i??{};if(k!==void 0&&(!Number.isSafeInteger(k)||k<0))throw new t("HOST_REJECTED","Workflow run offset must be a non-negative safe integer.");let g=await o({...zc,type:"workflow-runs-list",id:r(),payload:{sessionId:h,runsOffset:k}});if(!If(g,h))throw new t("HOST_REJECTED","Host did not return workflow runs for that session.");return g},onWorkflowRuns:async(h,i)=>{co(h,An);let k=r(),g=()=>{if(c.delete(k)&&!b())a(k)};c.set(k,{sessionId:h,listener:i});try{await o({...zc,type:"workflow-runs-subscribe",id:r(),payload:{subscriptionId:k,sessionId:h}})}catch(O){throw g(),O}return g},openWorkflowRun:async(h,i)=>{co(h,An),co(i,An),await o({...zc,type:"workflow-run-open",id:r(),payload:{sessionId:h,runId:i}})}},push:({payload:h})=>{let i=c.get(h.subscriptionId);if(!i||!If(h.snapshot,i.sessionId))return;if(h.terminal===!0)c.delete(h.subscriptionId);n([i.listener],h.snapshot)},dispose:()=>{for(let h of c.keys())a(h);c.clear()}}};var lf=(o)=>{let p=Mf(o),r=Xf(o);return{calls:{...p.calls,...r.calls},push:(b)=>{if(b.type==="knowledge")p.push(b);else r.push(b)},dispose:()=>{p.dispose(),r.dispose()}}};var qr=100,Pf=20,zf=128,Wf=1024;var ih=(o)=>o==="any"||o==="me"||o==="created",fh=(o)=>o==="all"||o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",Lx=(o,p,r)=>{let b=o.trim();if(!b||b.length>p)throw new t("HOST_REJECTED",`${r} must contain 1 to ${p} characters.`);return b},Vx=(o,p,r)=>o===void 0?void 0:Lx(o,p,r),_h=(o)=>{let p={},r=Vx(o.query,Ux,"Query");if(r!==void 0)p.query=r;let b=Vx(o.cursor,lc,"Cursor");if(b!==void 0)p.cursor=b;let n=Vx(o.state,tn,"State filter");if(n!==void 0)p.state=n;if(o.people!==void 0){if(!ih(o.people))throw new t("HOST_REJECTED",`Unknown people filter: ${String(o.people)}`);p.people=o.people}if(o.priority!==void 0){if(!fh(o.priority))throw new t("HOST_REJECTED",`Unknown priority filter: ${String(o.priority)}`);p.priority=o.priority}if(o.containerId===null)p.containerId=null;else if(o.containerId!==void 0)p.containerId=Lx(o.containerId,Xc,"Container id");return p},hh=(o)=>o==="triage"||o==="backlog"||o==="todo"||o==="in-progress"||o==="done"||o==="canceled",kh=(o)=>o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",Th=(o)=>o==="project"||o==="board"||o==="sprint",No=(o,p)=>String(o)===o&&o.length>=1&&o.length<=p,Un=(o,p)=>String(o)===o&&o.length<=p,ep=(o,p)=>o===null||o===void 0||Un(o,p),gh=(o)=>No(o,2048)&&/^https?:\/\//i.test(o)&&URL.canParse(o),Vf=(o)=>Object(o)===o&&!Array.isArray(o)&&ep(o.name,256)&&ep(o.avatarUrl,2048),Oh=(o)=>Object(o)===o&&!Array.isArray(o)&&(o.id===null||No(o.id,1024))&&Un(o.name,256)&&(o.category===null||hh(o.category)),Sh=(o)=>Object(o)===o&&!Array.isArray(o)&&No(o.id,1024)&&No(o.name,256)&&ep(o.color,32),Eh=(o)=>Object(o)===o&&!Array.isArray(o)&&No(o.id,1024)&&No(o.label,zf)&&Un(o.value,Wf),Ah=(o)=>Object(o)===o&&!Array.isArray(o)&&Number.isInteger(o.total)&&o.total>=0&&Number.isInteger(o.done)&&o.done>=0&&(o.more===!0||o.more===!1),wh=(o)=>Object(o)===o&&!Array.isArray(o)&&No(o.id,1024)&&ep(o.key,64)&&No(o.name,256),th=(o)=>Object(o)===o&&!Array.isArray(o)&&No(o.id,1024)&&ep(o.key,64)&&No(o.name,256)&&(o.kind===void 0||Th(o.kind))&&(o.parent===void 0||o.parent===null||wh(o.parent)),Wc=(o)=>Object(o)===o&&!Array.isArray(o)&&No(o.provider,256)&&No(o.id,1024)&&No(o.identifier,128)&&Un(o.title,4096)&&gh(o.url)&&(o.state===null||Oh(o.state))&&(o.priority===void 0||o.priority===null||kh(o.priority))&&(o.labels===void 0||Array.isArray(o.labels)&&o.labels.length<=qr&&o.labels.every(Sh))&&(o.fields===void 0||Array.isArray(o.fields)&&o.fields.length<=Pf&&o.fields.every(Eh))&&(o.assignee===void 0||o.assignee===null||Vf(o.assignee))&&(o.container===void 0||o.container===null||th(o.container))&&(o.progress===void 0||o.progress===null||Ah(o.progress))&&ep(o.updatedAt,64)&&(o.parent===void 0||o.parent===null||Wc(o.parent)),sh=(o)=>Object(o)===o&&!Array.isArray(o)&&No(o.id,1024)&&Un(o.body,65536)&&ep(o.createdAt,64)&&(o.author===null||Vf(o.author)),Uh=(o)=>Wc(o)&&ep(o.description,262144)&&(o.comments===void 0||Array.isArray(o.comments)&&o.comments.length<=qr&&o.comments.every(sh))&&(o.children===void 0||Array.isArray(o.children)&&o.children.length<=qr&&o.children.every(Wc))&&(o.childrenMore===void 0||o.childrenMore===!0||o.childrenMore===!1),uh=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&Array.isArray(o.items)&&o.items.length<=qr&&o.items.every(Wc)&&ep(o.cursor,lc)&&(o.hasMore===!0||o.hasMore===!1)},Rh=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&(o.item===null||Uh(o.item))},Ch=(o)=>Object(o)===o&&!Array.isArray(o)&&No(o.name,256)&&Array.isArray(o.stateFilters)&&o.stateFilters.length<=tn&&o.stateFilters.every((p)=>No(p,tn))&&(o.people===!0||o.people===!1)&&(o.priority===!0||o.priority===!1),Lf=(o,p)=>{if(!o||!("op"in o)||!("result"in o)||p!==void 0&&o.op!==p)return!1;if(o.op==="list")return uh(o.result);if(o.op==="get")return Rh(o.result);if(o.op==="filters")return Ch(o.result);return!1},Dx=({envelope:o,nextId:p,send:r})=>{let b=async(n)=>{let c=await r({...o,type:"tracker",id:p(),payload:n});if(!Lf(c,n.op))throw new t("HOST_REJECTED","Host did not return tracker data.");return c};return{list:async(n={})=>{let c=await b({op:"list",options:_h(n)});if(c.op!=="list")throw new t("HOST_REJECTED","Host did not return tracker items.");return c.result},get:async(n)=>{let c=await b({op:"get",id:Lx(n,Xc,"Item id")});if(c.op!=="get")throw new t("HOST_REJECTED","Host did not return the tracker item.");return c.result},filters:async()=>{let n=await b({op:"filters"});if(n.op!=="filters")throw new t("HOST_REJECTED","Host did not return tracker filters.");return n.result}}};var Gh=(o)=>("key"in o)&&("metaKey"in o)&&("ctrlKey"in o),dh=(o)=>(o.metaKey||o.ctrlKey)&&!o.altKey&&!o.shiftKey&&o.key.toLowerCase()==="s",Df=()=>Promise.reject(new t("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),Vc=()=>Promise.reject(new t("BAD_PATH",`File path must be 1 to ${$c} characters without NUL or backslash.`)),Lc=(o)=>{if(o===void 0)return;if(Object(o)!==o||Array.isArray(o)||o.scope!==void 0&&o.scope!=="instance"&&o.scope!=="device")throw new t("HOST_REJECTED",'Storage scope must be "instance" or "device".');return o.scope==="device"?"device":void 0},z=(o)=>{return o.value+=1,`oc-${o.value}`},yx=(o={})=>{let p=o.target??("window"in globalThis?window:null);if(!p)throw new t("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let r=o.acceptSource??((_)=>_===p.parent),b=o.requestTimeoutMs??wx,n=o.trackerTimeoutMs??ux,c=new Set,a=new Set,x=new Set,h=new Set,i=new Set,k=new Set,g=new Set,O=new Set,S=new Set,C=new Set,G=new Set,X=new Set,P=[],J=null,V=null,y=new Set,Z=new Set,_o=null,Uo=null,ho=!1,po=new Map,$o=new Map,H=new Map,Q=!1,U={value:0},s=null,uo=null,Up=!1,Ro=!1,yr=null,np=(_)=>{if(!_)return null;return{sessionId:_.id,phase:_.busy?"started":"completed"}},fo=(_)=>{p.parent.postMessage(_,"*")},Xp=()=>{if(Q||p.parent===p||X.size===0||s?.features?.lateGenerateResults!==!0)return;fo({channel:M,v:I,type:"generate-late-listen"})},j=(_,T)=>{for(let d of _)try{d(T)}catch(N){console.error(N)}},lp=(_)=>{if(!(_ instanceof MessageEvent))return;if(!r(_.source))return;let T=Px(_.data);if(!T)return;if(T.type==="workspace"){let N=$o.get(T.payload.subscriptionId);if(N)j([N],T.payload.snapshot);return}if(T.type==="shells"){let N=H.get(T.payload.subscriptionId);if(N)j([N],T.payload.snapshot);return}if(T.type==="knowledge"||T.type==="workflow-runs")return Rb.push(T);if(T.type==="opencode-plugin-options")return ea.push(T);if(T.type==="microphone-audio"||T.type==="microphone-ended"){Kr.handleMessage(T);return}if(T.type==="ready"){if(s=T.payload,uo=np(T.payload.session),Ub.onReady(T.payload.features?.pageDirtyGuard===!0),j(c,T.payload),j(a,T.payload.directory),j(x,T.payload.session),uo)j(h,uo);if(j(i,T.payload.connection),j(k,T.payload.settings),j(g,T.payload.item),T.payload.block)j(O,T.payload.block);Xp();return}if(T.type==="service-event"){j(S,T.payload);return}if(T.type==="generate-late"){if(X.size===0)P.push(T.payload);else j(X,T.payload);return}if(T.type==="directory"){if(s)s={...s,directory:T.payload.directory};j(a,T.payload.directory);return}if(T.type==="session"){if(s)s={...s,session:T.payload.session};if(!T.payload.session)uo=null;else if(uo?.sessionId!==T.payload.session.id)uo=np(T.payload.session);j(x,T.payload.session);return}if(T.type==="session-lifecycle"){uo=T.payload,j(h,T.payload);return}if(T.type==="connection"){if(s)s={...s,connection:T.payload.connection};j(i,T.payload.connection);return}if(T.type==="settings"){if(s)s={...s,settings:T.payload.settings};j(k,T.payload.settings);return}if(T.type==="item"){if(s)s={...s,item:T.payload.item};j(g,T.payload.item);let N=_.ports[0];N?.postMessage(null),N?.close();return}if(T.type==="status-control-event"){j(C,T.payload);return}if(T.type==="popover-closed"){j(G,T.payload);return}if(T.type==="action"){let N=(ro)=>{if(!Q)fo({channel:M,v:I,type:"action-result",id:T.id,payload:ro})},no=V;if(!no){N({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>no(T.payload)).then(()=>N({ok:!0}),(ro)=>{let ko=(ro instanceof Error?ro.message:String(ro)).trim();N({ok:!1,error:(ko||"Action failed.").slice(0,wn)})});return}if(T.type==="file-open"){let N=T.payload;if(Uo&&zi(Uo,N))return;Uo=N,j(y,T.payload);return}if(T.type==="file-saved"){j(Z,T.payload.version);return}if(T.type==="file-snapshot"){let N=(ko)=>{if(!Q)fo({channel:M,v:I,type:"file-snapshot-result",id:T.id,payload:ko})},no=(ko)=>N({error:(ko.trim()||"Could not read the edited file.").slice(0,wn)}),ro=_o;if(!ro){no("This extension does not edit files.");return}Promise.resolve().then(()=>ro(T.payload.purpose)).then((ko)=>{if(nx(ko)>sc){no(`The file is over ${sc} ${"bytes"in ko?"bytes":"characters"}.`);return}if(ko.version.length>Uc){no(`The snapshot version is over ${Uc} characters.`);return}N({snapshot:"bytes"in ko?{bytes:ko.bytes,version:ko.version}:{content:ko.content,version:ko.version}})},(ko)=>no(ko instanceof Error?ko.message:String(ko)));return}if(T.type==="resolve"){let N=(ro)=>{fo({channel:M,v:I,type:"resolve-result",id:T.id,payload:ro})},no=J;if(!no){N({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>no(T.payload)).then((ro)=>N({item:ro?jr(ro):null}),(ro)=>{let ko=(ro instanceof Error?ro.message:String(ro)).trim();N({error:(ko||"Command failed.").slice(0,wn)})});return}let d=po.get(T.id);if(!d)return;if(clearTimeout(d.timer),po.delete(T.id),T.ok){d.resolve(T.payload);return}d.reject(new t(T.code,T.error))},L=(_,T=b)=>{if(Q||p.parent===p)return Promise.reject(new t("HOST_UNAVAILABLE","No host frame. This page is not in an iframe."));return new Promise((d,N)=>{let no=setTimeout(()=>{po.delete(_.id),N(new t("HOST_TIMEOUT","Host did not answer in time."))},T);po.set(_.id,{resolve:d,reject:N,timer:no}),fo(_)})},bo=(_)=>L(_).then(()=>{return}),v={channel:M,v:I},sr=(_)=>{if(!Q&&p.parent!==p)fo(_)},Ub=nf({envelope:v,canPost:()=>!Q&&p.parent!==p,hasReady:()=>s!==null,isSupported:()=>s?.features?.pageDirtyGuard===!0,post:sr}),Hr=()=>sr({...v,type:"file-save"}),Kr=Ci({isEnabled:()=>s?.features?.microphone===!0,envelope:v,nextId:()=>z(U),send:L,postClose:()=>{if(!Q&&p.parent!==p)fo({...v,type:"microphone-close",id:z(U)})}}),gn=(_)=>{if(!Gh(_)||!dh(_))return;_.preventDefault(),Hr()},Fr=vi(()=>s,(_)=>{mr(_,"escape").catch(()=>{return})}),Yr=()=>{let _=s?.surface==="popover"?s.popover:void 0;if(!_)return;let T=Up||Ro;if(yr===T)return;yr=T,En(_.id,T).catch(()=>{return})},Jr=()=>{if(s?.surface!=="popover"||Up)return;Up=!0,Yr()},Zr=(_)=>{if(s?.surface!=="popover"||_.relatedTarget!==null||!Up)return;Up=!1,Yr()},ub=()=>{if(s?.surface!=="popover"||Ro)return;Ro=!0,Yr()},On=()=>{if(s?.surface!=="popover"||!Ro)return;Ro=!1,Yr()},Ur=async(_,T)=>{if(_.kind!=="projects")co(_.projectId);let d=z(U);$o.set(d,T);try{await bo({...v,type:"workspace-subscribe",id:z(U),payload:{subscriptionId:d,query:_}})}catch(N){if($o.delete(d),!Q)fo({...v,type:"workspace-unsubscribe",id:z(U),payload:{subscriptionId:d}});throw N}return()=>{if(!$o.delete(d)||Q)return;fo({...v,type:"workspace-unsubscribe",id:z(U),payload:{subscriptionId:d}})}},Sn=async(_,T)=>{if(_.kind==="session")co(_.sessionId);if(_.kind==="project")co(_.projectId);let d=z(U);H.set(d,T);try{await bo({...v,type:"shells-subscribe",id:z(U),payload:{subscriptionId:d,scope:_}})}catch(N){if(H.delete(d),!Q)fo({...v,type:"shells-unsubscribe",id:z(U),payload:{subscriptionId:d}});throw N}return()=>{if(!H.delete(d)||Q)return;fo({...v,type:"shells-unsubscribe",id:z(U),payload:{subscriptionId:d}})}},Qr=async(_)=>{if("key"in _&&(_.key.length===0||_.key.length>px))throw new t("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(_.op==="set"&&!db(_.value))throw new t("HOST_REJECTED","Storage values must be JSON.");if(_.op==="set"&&new TextEncoder().encode(JSON.stringify(_.value)).length>rx)throw new t("HOST_REJECTED","Storage value exceeds 64 KiB.");if(_.scope==="device"&&s?.features?.deviceStorage!==!0)throw new t("UNSUPPORTED","This host does not support device storage.");let T=await L({...v,type:"storage",id:z(U),payload:_});if(!T||!("storage"in T)||T.op!==_.op)throw new t("HOST_REJECTED","Host did not return storage data.");return T},mr=(_,T)=>s?.features?.popovers!==!0&&!(s?.surface==="popover"&&s.popover?.id===_)&&Tx(s)!==_?Promise.reject(new t("UNSUPPORTED","This host does not support popovers.")):bo({...v,type:"popover-close",id:z(U),payload:T?{id:_,reason:T}:{id:_}}),En=(_,T)=>s?.features?.popovers!==!0&&!(s?.surface==="popover"&&s.popover?.id===_)?Promise.reject(new t("UNSUPPORTED","This host does not support popovers.")):bo({...v,type:"popover-anchor",id:z(U),payload:{id:_,active:T}}),Rb=lf({send:L,post:fo,emit:j,nextId:()=>z(U),isDisposed:()=>Q}),ea=Qi({send:L,emit:j,nextId:()=>z(U),refuse:(_,T)=>Promise.reject(new t(_,T)),hostSupportsOptions:()=>s?.features?.opencodePluginOptions===!0});return p.addEventListener("message",lp),fo({...v,type:"hello"}),p.addEventListener("keydown",Fr,!0),p.addEventListener("pointerover",Jr),p.addEventListener("pointermove",Jr),p.addEventListener("pointerout",Zr),p.addEventListener("focus",ub),p.addEventListener("blur",On),{onAction:(_)=>{return V=_,()=>{if(V===_)V=null}},...$f(L,()=>z(U),co,(_)=>Promise.reject(new t("HOST_REJECTED",_))),onProjects:(_)=>Ur({kind:"projects"},(T)=>{if(T.kind==="projects")_(T)}),onWorktrees:(_,T)=>Ur({kind:"worktrees",projectId:_},(d)=>{if(d.kind==="worktrees")T(d)}),onSessions:(_,T)=>Ur({kind:"sessions",projectId:_},(d)=>{if(d.kind==="sessions")T(d)}),onRunningShells:(_,T)=>Sn(_,T),...Rb.calls,readShellOutput:async(_,T)=>{co(_,Ac);let d=T?.cursor;if(d!==void 0&&(!Number.isInteger(d)||d<0))throw new t("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let N=T?.tailBytes;if(N!==void 0&&(!Number.isInteger(N)||N<1||N>wc))throw new t("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${wc}.`);let ro=await L({...v,type:"shell-output",id:z(U),payload:{shellId:_,cursor:d,tailBytes:N}});if(!ro||typeof ro.output!=="string"||!Number.isFinite(ro.cursor))throw new t("HOST_REJECTED","Host did not return shell output.");return ro},stopShell:async(_)=>{if(co(_,Ac),(await L({...v,type:"shell-stop",id:z(U),payload:{shellId:_}}))?.stopped!==!0)throw new t("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(_,T)=>{co(_),await bo({...v,type:"open-session",id:z(U),payload:{sessionId:_,messageId:T?.messageId}})},storage:{get:async(_,T)=>{let d=Lc(T),N={op:"get",key:_};if(d)N.scope=d;let no=await Qr(N);return no.op==="get"&&no.found?no.value:void 0},set:async(_,T,d)=>{let N=Lc(d),no={op:"set",key:_,value:T};if(N)no.scope=N;await Qr(no)},delete:async(_,T)=>{let d=Lc(T),N={op:"delete",key:_};if(d)N.scope=d;await Qr(N)},keys:async(_)=>{let T=Lc(_),d={op:"keys"};if(T)d.scope=T;let N=await Qr(d);if(N.op!=="keys")throw new t("HOST_REJECTED","Expected storage keys.");return N.keys}},...mi(c,()=>s),onDirectory:(_)=>{if(a.add(_),s)_(s.directory);return()=>{a.delete(_)}},onSession:(_)=>{if(x.add(_),s)_(s.session);return()=>{x.delete(_)}},onSessionLifecycle:(_)=>{if(h.add(_),uo)_(uo);return()=>{h.delete(_)}},onConnection:(_)=>{if(i.add(_),s)_(s.connection);return()=>{i.delete(_)}},onSettings:(_)=>{if(k.add(_),s)_(s.settings);return()=>{k.delete(_)}},onItem:(_)=>{if(g.add(_),s)_(s.item);return()=>{g.delete(_)}},onBlock:(_)=>{if(O.add(_),s?.block)_(s.block);return()=>{O.delete(_)}},onServiceEvent:(_)=>{return S.add(_),()=>{S.delete(_)}},onStatusControl:(_)=>{return C.add(_),()=>{C.delete(_)}},onPopoverClosed:(_)=>{return G.add(_),()=>{G.delete(_)}},setStatusControls:(_)=>{if(s?.features?.statusControls!==!0)return Promise.reject(new t("UNSUPPORTED","This host does not support status controls."));if(!Mi(_))return Promise.reject(new t("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options."));return bo({...v,type:"status-controls",id:z(U),payload:{controls:_}})},openPopover:(_)=>{if(s?.features?.popovers!==!0)return Promise.reject(new t("UNSUPPORTED","This host does not support popovers."));if(!kx(_))return Promise.reject(new t("HOST_REJECTED","Popover requests need bounded geometry and JSON data."));return bo({...v,type:"popover-open",id:z(U),payload:_})},closePopover:mr,setPopoverAnchorActive:En,onResolve:(_)=>{return J=_,()=>{if(J===_)J=null}},toast:(_)=>{let T=_.message.trim();if(!T||T.length>Cc)return Promise.reject(new t("HOST_REJECTED",`Toast message must contain 1 to ${Cc} characters.`));if(_.copy&&_.copy!==!0&&(!_.copy.text.length||_.copy.text.length>Gc))return Promise.reject(new t("HOST_REJECTED",`Toast copy text must contain 1 to ${Gc} characters.`));return bo({channel:M,v:I,type:"toast",id:z(U),payload:{..._,message:T}})},openUrl:(_)=>bo({channel:M,v:I,type:"open-url",id:z(U),payload:{url:_}}),...pf(bo,()=>z(U),(_)=>Promise.reject(new t("HOST_REJECTED",_))),answerBlock:(_)=>bo({channel:M,v:I,type:"block-answer",id:z(U),payload:{text:_.trim().slice(0,Sx)}}),writeClipboard:(_)=>bo({channel:M,v:I,type:"clipboard-write",id:z(U),payload:{text:_}}),compose:(_)=>bo({channel:M,v:I,type:"compose",id:z(U),payload:_}),attach:(_)=>bo({channel:M,v:I,type:"attach",id:z(U),payload:jr(_)}),startSession:async(_)=>{if(_.projectId!==void 0)co(_.projectId);let T=_.worktree;if(T&&T!==!0)if(T.kind==="existing")co(T.directory);else{if(T.name!==void 0)co(T.name,200);if(T.baseBranch!==void 0)co(T.baseBranch,200)}let d=await L({channel:M,v:I,type:"start-session",id:z(U),payload:Rx(_)},o.requestTimeoutMs??180000);if(!Ex(d))throw new t("HOST_REJECTED","Host did not return a session.");return d},prompt:(_)=>L({channel:M,v:I,type:"prompt",id:z(U),payload:Cx(_)}).then((T)=>{if(!Ax(T))throw new t("HOST_REJECTED","Host did not return a prompt result.");return T}),...uf(bo,()=>z(U),(_,T)=>Promise.reject(new t(_,T)),()=>s?.features?.sessionLinks===!0),...yi(L,()=>z(U),(_,T)=>Promise.reject(new t(_,T)),()=>s?.features?.modelPicker===!0),...Ki(L,()=>z(U),(_,T)=>Promise.reject(new t(_,T)),()=>s?.features?.notify===!0),...Xi(bo,()=>z(U),(_,T)=>Promise.reject(new t(_,T)),()=>s?.features?.statusSummary===!0?s.statusScope:void 0),...ea.calls,close:()=>bo({channel:M,v:I,type:"close",id:z(U)}),oauthStart:()=>bo({channel:M,v:I,type:"oauth-start",id:z(U)}),oauthDisconnect:()=>bo({channel:M,v:I,type:"oauth-disconnect",id:z(U)}),request:(_)=>(sn(_.path)?L({channel:M,v:I,type:"request",id:z(U),payload:_}):Df()).then((T)=>{if(!Pc(T))throw new t("HOST_REJECTED","Host request result was empty.");return T}),serviceRequest:Gf(L,()=>z(U),(_,T)=>Promise.reject(new t(_,T)),Df,()=>s?.features?.serviceBytes===!0),serviceStatus:()=>L({channel:M,v:I,type:"service-status",id:z(U)}).then((_)=>{if(!$x(_))throw new t("HOST_REJECTED","Host did not return service status.");return _}),tracker:Dx({envelope:v,nextId:()=>z(U),send:(_)=>L(_,n)}),readFile:(_)=>($b(_)?L({channel:M,v:I,type:"file-read",id:z(U),payload:{path:_}}):Vc()).then((T)=>{if(!Nx(T))throw new t("HOST_REJECTED","Host did not return file content.");return T}),writeFile:(_,T)=>{if(!$b(_))return Vc();if(T.length>Nc)return Promise.reject(new t("FILE_TOO_LARGE",`Content is over ${Nc} characters.`));return L({channel:M,v:I,type:"file-write",id:z(U),payload:{path:_,content:T}}).then((d)=>{if(!Mx(d))throw new t("HOST_REJECTED","Host did not confirm the write.");return d})},listDir:(_)=>($b(_)?L({channel:M,v:I,type:"file-list",id:z(U),payload:{path:_}}):Vc()).then((T)=>{if(!Ix(T))throw new t("HOST_REJECTED","Host did not return directory entries.");return T}),stat:(_)=>($b(_)?L({channel:M,v:I,type:"file-stat",id:z(U),payload:{path:_}}):Vc()).then((T)=>{if(!Xx(T))throw new t("HOST_REJECTED","Host did not return file status.");return T}),generate:(_)=>{let T=_.prompt.trim(),d=_.system?.trim();if(T.length===0||T.length>Mc)return Promise.reject(new t("HOST_REJECTED",`Prompt must be 1 to ${Mc} characters.`));if(d!==void 0&&(d.length===0||d.length>Ic))return Promise.reject(new t("HOST_REJECTED",`System prompt must be 1 to ${Ic} characters.`));let N=_.maxOutputTokens===void 0?void 0:Math.min(tx,Math.max(1,Math.floor(_.maxOutputTokens)));if(N!==void 0&&!Number.isFinite(N))return Promise.reject(new t("HOST_REJECTED","maxOutputTokens must be a number."));let no={prompt:T};if(d!==void 0)no.system=d;if(N!==void 0)no.maxOutputTokens=N;return L({channel:M,v:I,type:"generate",id:z(U),payload:no},o.requestTimeoutMs??sx).then((ro)=>{if(!lx(ro))throw new t("HOST_REJECTED","Host did not return generated text.");return ro})},onLateGenerateResult:(_)=>{X.add(_);for(let T of P.splice(0))j([_],T);return Xp(),()=>{X.delete(_)}},openMicrophone:Kr.open,setBadge:(_)=>bo({channel:M,v:I,type:"badge",id:z(U),payload:{count:Gx(_)}}),setHeight:(_)=>bo({channel:M,v:I,type:"resize",id:z(U),payload:{height:dx(_)}}),onFileOpen:(_)=>{if(y.add(_),!ho)ho=!0,p.addEventListener("keydown",gn,!0);if(Uo)_(Uo);return()=>{y.delete(_)}},onFileSnapshot:(_)=>{return _o=_,()=>{if(_o===_)_o=null}},onFileSaved:(_)=>{return Z.add(_),()=>{Z.delete(_)}},reportFileChange:(_)=>sr({...v,type:"file-change",payload:{dirty:_.dirty,edited:_.edited}}),requestFileSave:Hr,reportFileUnsupported:()=>sr({...v,type:"file-unsupported"}),reportPageDirty:Ub.report,dispose:()=>{Ub.dispose();for(let _ of $o.keys())fo({...v,type:"workspace-unsubscribe",id:z(U),payload:{subscriptionId:_}});$o.clear();for(let _ of H.keys())fo({...v,type:"shells-unsubscribe",id:z(U),payload:{subscriptionId:_}});if(H.clear(),Rb.dispose(),ea.dispose(),Kr.release(),Q=!0,J=null,V=null,_o=null,y.clear(),Z.clear(),ho)p.removeEventListener("keydown",gn,!0);p.removeEventListener("message",lp),p.removeEventListener("keydown",Fr,!0),p.removeEventListener("pointerover",Jr),p.removeEventListener("pointermove",Jr),p.removeEventListener("pointerout",Zr),p.removeEventListener("focus",ub),p.removeEventListener("blur",On);for(let _ of po.values())clearTimeout(_.timer),_.reject(new t("HOST_UNAVAILABLE","Host client was disposed."));po.clear(),c.clear(),a.clear(),x.clear(),h.clear(),i.clear(),k.clear(),g.clear(),O.clear(),S.clear(),C.clear(),G.clear(),X.clear(),P.length=0}}};var yf=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var _O=new Set(yf);var Hf=["none","agent","user"];var gO=new Set(Hf);var $h=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],Nh=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],Kf=(o,p)=>{p.style.colorScheme=o.mode;for(let[r,b]of $h)p.style.setProperty(r,o.tokens[b]);for(let[r,b,n]of Nh){let c=o.tokens[n]??"";p.style.setProperty(r,c),p.style.setProperty(b,c)}p.style.setProperty("font-family",o.tokens.font),p.style.setProperty("font-size",o.tokens.fontSize??"0.875rem"),p.style.setProperty("line-height","1.45"),p.style.setProperty("color",o.tokens.foreground)},Hx=(o,p)=>{if(Kf(o.theme,p),p.dataset)p.dataset.ocSurface=o.surface,p.dataset.ocTheme=o.theme.mode};var Mh={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg",primary:"primary","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},To=(o,p)=>`var(--${o}, var(--oc-${Mh[o]}, ${p}))`,Br=To("surface-background","transparent"),un=To("surface-elevated","transparent"),Zx=To("surface-elevated-foreground","inherit"),F=To("surface-foreground","inherit"),oo=To("surface-muted-foreground","gray"),Dc=To("interactive-border","currentColor"),Ff=To("interactive-hover","transparent"),Kx=To("interactive-selection","transparent"),Fx=To("interactive-selection-foreground","inherit"),Hc=To("primary","currentColor"),Yf=To("primary-text","inherit"),Rn=To("error-text","inherit"),Ih=To("font-sans","inherit"),Yx=To("font-mono","monospace"),dn=To("radius","9px"),or=`calc(${dn} - 2px)`,Jf=`calc(${dn} - 4px)`,Zf=(o)=>`calc(${dn} * ${o} / 9)`,Gn=(o,p,r="transparent")=>`color-mix(in srgb, ${o} ${p}, ${r})`,q=(o,p,r)=>Gn(o,`${p}%`,r),Cn="var(--oc-sdk-ink)",Ib=To("status-error","red"),Jx=(o,p="0.5px")=>`box-shadow: inset 0 0 0 ${p} ${o};`,Qf=`outline: 1.5px solid ${q(F,60)}; outline-offset: -1.5px;`,Mb="border-color: transparent; box-shadow: none;",mf=(o)=>`color(from ${Ib} xyz-d65 calc(clamp(0, (${o}) * 99999, 1) * 0.9505) clamp(0, (${o}) * 99999, 1) calc(clamp(0, (${o}) * 99999, 1) * 1.089))`,Xh=`
:where(:root) { accent-color: ${F}; caret-color: ${Hc}; }
:root {
  --oc-sdk-ink: ${Br};
  --oc-sdk-danger-ink: ${Br};
  --oc-sdk-danger-away: ${Ib};
  --oc-sdk-edge: ${q(F,8)};
  --oc-sdk-field-bg: ${un};
  --oc-sdk-raised-bg: ${Br};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.07);
  --oc-sdk-trigger: 6%;
  --oc-sdk-trigger-hover: 9%;
  --oc-sdk-trigger-open: 11%;
  --oc-sdk-float-surface: ${Br};
  --oc-sdk-float-fg: ${F};
  --oc-sdk-float-muted: ${q(F,25,oo)};
  --oc-sdk-float-opacity: 86%;
  --oc-sdk-float-filter: blur(22px) brightness(1.15) saturate(1.2);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.09);
  --oc-sdk-float: 0 2px 6px -2px rgb(0 0 0 / 0.07), 0 16px 36px -10px rgb(0 0 0 / 0.16);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${q(F,8)};
  --oc-sdk-field-bg: ${q(Br,50,un)};
  --oc-sdk-raised-bg: ${un};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.2);
  --oc-sdk-trigger: 7%;
  --oc-sdk-trigger-hover: 10%;
  --oc-sdk-trigger-open: 12%;
  --oc-sdk-float-surface: ${un};
  --oc-sdk-float-fg: ${Zx};
  --oc-sdk-float-muted: ${q(Zx,25,oo)};
  --oc-sdk-float-opacity: 78%;
  --oc-sdk-float-filter: blur(26px) brightness(0.56) saturate(1.65);
  --oc-sdk-float-edge: rgb(255 255 255 / 0.07);
  --oc-sdk-float: 0 2px 6px 0 rgb(0 0 0 / 0.18), 0 18px 44px -10px rgb(0 0 0 / 0.5);
}
@supports (color: rgb(from red r g b / 1)) {
  :root { --oc-sdk-ink: rgb(from ${Br} r g b / 1); --oc-sdk-float-surface: rgb(from ${Br} r g b / 1); }
  :root[data-oc-theme="dark"] { --oc-sdk-float-surface: rgb(from ${un} r g b / 1); }
}
@supports (color: color(from red xyz-d65 calc(x * 1) y z)) {
  :root { --oc-sdk-danger-ink: ${mf("0.179 - y")}; --oc-sdk-danger-away: ${mf("y - 0.179")}; }
}`,yc=(o)=>{let p=To(`status-${o}`,"currentColor");return`
.oc-sdk[data-tone="${o}"], .oc-sdk [data-tone="${o}"] { --oc-sdk-tone: ${p}; --oc-sdk-tone-text: ${To(`${o}-text`,"inherit")}; }`},E=(o)=>`calc(${o}rem / 14)`,lh=`
.oc-sdk { box-sizing: border-box; font-size: 0.875rem; line-height: 1.45; }
.oc-sdk *, .oc-sdk *::before, .oc-sdk *::after { box-sizing: border-box; }
.oc-sdk [hidden] { display: none; }
/* :where() keeps the reset at zero specificity so every primitive class below overrides it. */
:where(.oc-sdk) :where(button, input, textarea), :where(button.oc-sdk, input.oc-sdk, textarea.oc-sdk) { font: inherit; color: inherit; margin: 0; }
:where(.oc-sdk) :where(button), :where(button.oc-sdk) { cursor: pointer; background: none; border: 0; padding: 0; }
.oc-sdk button:disabled, button.oc-sdk:disabled, .oc-sdk[aria-disabled="true"], .oc-sdk [aria-disabled="true"] { opacity: .5; pointer-events: none; }

.oc-sdk-btn { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: ${E(8)}; height: ${E(32)}; padding: 0 ${E(12)}; border: 1px solid transparent; font-size: 0.875rem; font-weight: 500; line-height: 1; white-space: nowrap; }
.oc-sdk-btn[data-size="sm"] { gap: ${E(6)}; height: ${E(28)}; padding: 0 ${E(10)}; font-size: 0.8125rem; }
.oc-sdk-btn[data-size="xs"] { gap: ${E(4)}; height: ${E(24)}; padding: 0 ${E(8)}; font-size: 0.75rem; }
.oc-sdk-btn[data-loading="true"] { opacity: .5; pointer-events: none; }
.oc-sdk-btn .oc-sdk-spinner-ring { width: ${E(14)}; height: ${E(14)}; }
.oc-sdk-btn-state { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
.oc-sdk-btn[data-feedback] > .oc-sdk-btn-label { opacity: 0; }
.oc-sdk-announcer { position: fixed; inset: 0 auto auto 0; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.oc-sdk-field { display: flex; flex-direction: column; gap: ${E(4)}; min-width: 0; }
.oc-sdk-field-label { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-field-note { font-size: 0.75rem; }
.oc-sdk-input { display: block; width: 100%; min-width: 0; height: ${E(32)}; padding: 0 ${E(10)}; border: 0; font-size: 0.875rem; line-height: 1.45; appearance: none; }
textarea.oc-sdk-input { height: auto; padding: ${E(8)} ${E(10)}; resize: vertical; }

.oc-sdk-search { position: relative; min-width: 0; }
.oc-sdk-search .oc-sdk-input { padding-inline: ${E(34)}; }
.oc-sdk-search-icon { position: absolute; inset-inline-start: ${E(11)}; top: 50%; transform: translateY(-50%); pointer-events: none; }
.oc-sdk-search-clear { position: absolute; inset-inline-end: ${E(4)}; top: 50%; transform: translateY(-50%); display: none; align-items: center; justify-content: center; width: ${E(24)}; height: ${E(24)}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-clear { display: inline-flex; }

.oc-sdk-select { position: relative; display: flex; flex-direction: column; gap: ${E(4)}; min-width: 0; }
.oc-sdk-trigger { display: inline-flex; align-items: center; gap: ${E(6)}; align-self: flex-start; width: auto; max-width: 100%; min-width: 0; height: ${E(28)}; padding: 0 ${E(10)}; border: 1px solid transparent; font-size: 0.8125rem; text-align: start; }
.oc-sdk-trigger-value { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-trigger-chevron { flex: 0 0 auto; }
.oc-sdk-popup { position: fixed; z-index: 50; display: flex; flex-direction: column; min-width: ${E(160)}; max-width: calc(100vw - ${E(16)}); max-height: min(${E(320)}, calc(100vh - ${E(16)})); overflow: auto; padding: ${E(4)}; border: 1px solid transparent; }
.oc-sdk-popup-search { flex: 0 0 auto; padding: ${E(2)} ${E(2)} ${E(4)}; }
.oc-sdk-popup-search .oc-sdk-input { height: ${E(28)}; font-size: 0.8125rem; }
.oc-sdk-option { display: flex; align-items: center; gap: ${E(8)}; width: 100%; min-height: ${E(28)}; padding: ${E(4)} ${E(8)}; font-size: 0.8125rem; text-align: start; }
.oc-sdk-option-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-option-hint { flex: 0 0 auto; font-size: 0.75rem; }
.oc-sdk-option-check { flex: 0 0 auto; display: inline-flex; width: ${E(14)}; visibility: hidden; }
.oc-sdk-option[aria-selected="true"] > .oc-sdk-option-check { visibility: visible; }
.oc-sdk-popup-empty { padding: ${E(8)}; font-size: 0.8125rem; }

.oc-sdk-check { display: inline-flex; align-items: flex-start; gap: ${E(8)}; width: 100%; text-align: start; }
.oc-sdk-check-box { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: ${E(14)}; height: ${E(14)}; margin-top: ${E(3)}; border: 1px solid transparent; }
.oc-sdk-check-box > svg { display: none; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box > svg { display: block; }
.oc-sdk-check-thumb { flex: 0 0 auto; position: relative; width: ${E(28)}; height: ${E(16)}; margin-top: ${E(2)}; --oc-sdk-thumb-travel: ${E(12)}; }
.oc-sdk-check-thumb:dir(rtl) { --oc-sdk-thumb-travel: ${E(-12)}; }
.oc-sdk-check-thumb::after { content: ""; position: absolute; top: ${E(2)}; inset-inline-start: ${E(2)}; width: ${E(12)}; height: ${E(12)}; }
.oc-sdk-check-text { display: flex; flex-direction: column; min-width: 0; }
.oc-sdk-check-label { font-size: 0.875rem; }
.oc-sdk-check-desc { font-size: 0.75rem; }

.oc-sdk-tabs { position: relative; display: inline-flex; gap: ${E(2)}; padding: ${E(2)}; max-width: 100%; overflow: auto; }
.oc-sdk-tab { display: inline-flex; align-items: center; gap: ${E(6)}; height: ${E(28)}; padding: 0 ${E(10)}; border: 1px solid transparent; font-size: 0.8125rem; font-weight: 500; white-space: nowrap; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tab { position: relative; height: ${E(24)}; }
.oc-sdk-tabs-indicator { position: absolute; top: 0; left: 0; border: 1px solid transparent; pointer-events: none; }
.oc-sdk-tab-count { font-size: 0.75rem; font-variant-numeric: tabular-nums; }

.oc-sdk-badge { display: inline-flex; align-items: center; padding: ${E(1)} ${E(6)}; font-size: ${E(11)}; font-weight: 500; line-height: ${E(16)}; white-space: nowrap; }

.oc-sdk-list { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.oc-sdk-row { display: flex; align-items: center; gap: ${E(8)}; width: 100%; min-height: ${E(28)}; padding: ${E(4)} ${E(8)}; text-align: start; }
.oc-sdk-row-lead { flex: 0 0 auto; width: ${E(64)}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
.oc-sdk-row-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-row-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-meta { flex: 0 0 auto; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-list-empty { padding: ${E(16)} ${E(8)}; text-align: center; font-size: 0.8125rem; }

.oc-sdk-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${E(4)}; padding: ${E(40)} ${E(16)}; text-align: center; }
.oc-sdk-empty-title { margin: 0; font-size: 0.8125rem; font-weight: 600; }
.oc-sdk-empty-body { margin: 0; max-width: 32rem; font-size: 0.8125rem; }
.oc-sdk-empty-action { margin-top: ${E(12)}; }

@keyframes oc-sdk-spin { to { transform: rotate(360deg); } }
.oc-sdk-spinner { display: inline-flex; align-items: center; gap: ${E(8)}; font-size: 0.8125rem; }
.oc-sdk-spinner-ring { width: ${E(16)}; height: ${E(16)}; border: 2px solid transparent; animation: oc-sdk-spin .8s linear infinite; }
.oc-sdk-spinner[data-size="sm"] .oc-sdk-spinner-ring { width: ${E(12)}; height: ${E(12)}; }

.oc-sdk-banner { display: flex; align-items: flex-start; gap: ${E(10)}; padding: ${E(10)} ${E(12)}; border: 1px solid transparent; }
.oc-sdk-banner-icon { flex: 0 0 auto; margin-top: ${E(1.5)}; }
.oc-sdk-banner-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: ${E(2)}; }
.oc-sdk-banner-title { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-banner-body { font-size: 0.8125rem; }
.oc-sdk-banner-action { flex: 0 0 auto; }

.oc-sdk-separator { display: flex; align-items: center; gap: ${E(8)}; width: 100%; margin: ${E(8)} 0; font-size: 0.75rem; }
.oc-sdk-separator::before, .oc-sdk-separator::after { content: ""; flex: 1 1 auto; height: 1px; }
.oc-sdk-separator[data-labeled="false"]::after { display: none; }
.oc-sdk-popup > .oc-sdk-separator { width: auto; margin: ${E(2)} ${E(-4)}; }

.oc-sdk-progress { display: flex; flex-direction: column; gap: ${E(4)}; min-width: 0; }
.oc-sdk-progress-label { display: flex; justify-content: space-between; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-progress-track { height: ${E(6)}; overflow: hidden; }
.oc-sdk-progress-fill { height: 100%; transform-origin: left; transition: transform 200ms ease-out; }
.oc-sdk-progress-fill:dir(rtl) { transform-origin: right; }
.oc-sdk-progress-value { display: inline-flex; align-items: center; gap: ${E(2)}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { font-weight: 600; }

.oc-sdk-menu { position: relative; display: inline-flex; }

.oc-sdk-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.oc-sdk-text img { display: block; max-width: 100%; margin: ${E(8)} 0; }

/* Under a finger the controls reach the app's touch sizes: rows and options 44px like its sheets, every other
   control at least 36px. Inputs keep 16px text, below which iOS zooms the page on focus. */
@media (pointer: coarse) {
  .oc-sdk-btn, .oc-sdk-input { height: ${E(40)}; }
  .oc-sdk-btn[data-size="sm"], .oc-sdk-btn[data-size="xs"], .oc-sdk-trigger, .oc-sdk-tab, .oc-sdk-tabs[data-track="true"] > .oc-sdk-tab, .oc-sdk-popup-search .oc-sdk-input { height: ${E(36)}; }
  .oc-sdk-input, .oc-sdk-popup-search .oc-sdk-input { font-size: max(16px, 0.875rem); }
  .oc-sdk-search-clear { width: ${E(36)}; height: ${E(36)}; inset-inline-end: 0; }
  .oc-sdk-row, .oc-sdk-option { min-height: ${E(44)}; }
  .oc-sdk-check { min-height: ${E(36)}; padding: ${E(8)} 0; }
  .oc-sdk-check-thumb { width: ${E(36)}; height: ${E(20)}; margin-top: 0; --oc-sdk-thumb-travel: ${E(16)}; }
  .oc-sdk-check-thumb:dir(rtl) { --oc-sdk-thumb-travel: ${E(-16)}; }
  .oc-sdk-check-thumb::after { width: ${E(16)}; height: ${E(16)}; }
}
`,jf=`${Xh}
.oc-sdk { color: ${F}; font-family: ${Ih}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { background-image: none; ${Qf} }
.oc-sdk-mono { font-family: ${Yx}; }
.oc-sdk-muted { color: ${oo}; }
${yc("success")}${yc("warning")}${yc("error")}${yc("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${Hc}; --oc-sdk-tone-text: ${Yf}; }

.oc-sdk-btn { border-radius: ${or}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${Jf}; }
.oc-sdk-btn[data-variant="default"] { color: ${Cn}; background: ${F}; ${Mb} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${q(F,90,Cn)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${q(F,83,Cn)}; }
.oc-sdk-btn[data-variant="secondary"], .oc-sdk-btn[data-variant="outline"] { background: ${q(F,7)}; color: ${F}; ${Mb} }
.oc-sdk-btn[data-variant="outline"] { border-top-color: ${q(F,4)}; }
.oc-sdk-btn[data-variant="secondary"]:hover, .oc-sdk-btn[data-variant="outline"]:hover { background: ${q(F,11)}; }
.oc-sdk-btn[data-variant="secondary"]:active, .oc-sdk-btn[data-variant="outline"]:active, .oc-sdk-btn[data-variant="secondary"][aria-expanded="true"], .oc-sdk-btn[data-variant="outline"][aria-expanded="true"] { background: ${q(F,15)}; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; color: ${oo}; }
.oc-sdk-btn[data-variant="ghost"]:hover, .oc-sdk-btn[data-variant="ghost"]:active, .oc-sdk-btn[data-variant="ghost"]:focus-visible, .oc-sdk-btn[data-variant="ghost"][aria-expanded="true"] { background: transparent; color: ${F}; }
.oc-sdk-btn[data-variant="destructive"] { background: transparent; color: ${Rn}; ${Mb} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: transparent; color: ${q(Rn,78,F)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: transparent; color: ${q(Rn,65,F)}; }
.oc-sdk-btn[data-variant="destructive-confirm"] { color: var(--oc-sdk-danger-ink); background: ${Ib}; ${Mb} }
.oc-sdk-btn[data-variant="destructive-confirm"]:hover { background: ${q(Ib,90,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="destructive-confirm"]:active { background: ${q(Ib,80,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="default"]:focus-visible, .oc-sdk-btn[data-variant="destructive-confirm"]:focus-visible { outline-offset: 1.5px; }

.oc-sdk-field-note { color: ${oo}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${Rn}; }
.oc-sdk-input { border-radius: ${or}; background: var(--oc-sdk-field-bg); color: ${Zx}; caret-color: ${Hc}; ${Jx(q(F,16))} }
.oc-sdk-input::placeholder { color: ${oo}; }
.oc-sdk-input:hover:not(:focus) { background-image: none; }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${Jx(q(F,45),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${Jx(Ib,"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${Yx}; }

.oc-sdk-search-icon, .oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${oo}; }
.oc-sdk-search-clear { border-radius: ${Jf}; color: ${oo}; transition: color 150ms ease-out; }
.oc-sdk-search-clear:hover { background: transparent; color: ${F}; }

.oc-sdk-trigger { border-radius: ${or}; background: ${Gn(F,"var(--oc-sdk-trigger)")}; color: ${F}; ${Mb} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background: ${Gn(F,"var(--oc-sdk-trigger-hover)")}; }
.oc-sdk-trigger[aria-expanded="true"] { background: ${Gn(F,"var(--oc-sdk-trigger-open)")}; }
.oc-sdk-trigger-value[data-empty="true"] { color: ${oo}; }
.oc-sdk-trigger-chevron { color: ${oo}; }
.oc-sdk-popup { --surface-foreground: var(--oc-sdk-float-fg); --surface-muted-foreground: var(--oc-sdk-float-muted); border-color: var(--oc-sdk-float-edge); border-radius: ${Zf(12)}; background: ${Gn("var(--oc-sdk-float-surface)","var(--oc-sdk-float-opacity)")}; -webkit-backdrop-filter: var(--oc-sdk-float-filter); backdrop-filter: var(--oc-sdk-float-filter); color: var(--oc-sdk-float-fg); box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: ${or}; }
.oc-sdk-option[data-active="true"], .oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${Ff}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${Kx}; color: ${Fx}; }
.oc-sdk-option-check { color: ${F}; }
.oc-sdk-option[data-destructive="true"] { color: ${Rn}; }
.oc-sdk-option-hint { color: ${oo}; }
.oc-sdk-popup-empty { color: ${oo}; }

.oc-sdk-check-box { border-color: ${q(F,40,Dc)}; border-radius: ${Zf(4)}; color: ${Cn}; transition: background 150ms ease-out, border-color 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-box { border-color: ${q(F,65,Dc)}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { background: ${F}; border-color: transparent; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${q(F,16)}; transition: background 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-thumb { background: ${q(F,22)}; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${oo}; transition: transform 160ms ease-out, background 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${F}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { background: ${Cn}; transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
button.oc-sdk-check:focus-visible { box-shadow: none; outline: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { background-image: none; outline: 1.5px solid ${q(F,60)}; outline-offset: 1.5px; }
.oc-sdk-check-desc { color: ${oo}; }

.oc-sdk-tabs { border-radius: ${dn}; }
.oc-sdk-tabs[data-track="true"] { background: ${q(F,4)}; box-shadow: none; }
.oc-sdk-tab { border-radius: ${or}; color: ${oo}; transition: color 150ms ease-out; }
.oc-sdk-tab:hover { color: ${F}; }
.oc-sdk-tab[aria-selected="true"] { color: ${Fx}; background: ${Kx}; border-color: transparent; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${F}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); }
.oc-sdk-tabs-indicator { border-radius: ${or}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); transition: transform 160ms ease-out, width 160ms ease-out; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tabs-indicator:not([hidden]) ~ .oc-sdk-tab[aria-selected="true"] { background: transparent; ${Mb} }
.oc-sdk-tab-count { color: ${oo}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${q(F,6)}; color: ${oo}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${q("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: ${or}; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${Ff}; }
.oc-sdk-row[aria-selected="true"] { background: ${Kx}; color: ${Fx}; }
.oc-sdk-list { border-radius: ${or}; }
.oc-sdk-list:focus-visible:not(:has(> [data-active="true"])), .oc-sdk-list:focus-visible > .oc-sdk-row[data-active="true"] { ${Qf} }
.oc-sdk-row-lead { font-family: ${Yx}; color: ${oo}; }
.oc-sdk-row-sub { color: ${oo}; }
.oc-sdk-row-meta { color: ${oo}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${oo}; }

.oc-sdk-empty-body { color: ${oo}; }

.oc-sdk-spinner { color: ${oo}; }
.oc-sdk-spinner-ring { border-color: ${q("currentColor",24)}; border-top-color: currentColor; border-radius: 9999px; }

.oc-sdk-banner { border-color: transparent; border-radius: ${dn}; background: ${q("var(--oc-sdk-tone)",8)}; }
.oc-sdk-banner-icon { color: var(--oc-sdk-tone); }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-icon ~ .oc-sdk-banner-text > .oc-sdk-banner-title { color: ${F}; }
.oc-sdk-banner-body { color: ${oo}; }

.oc-sdk-separator { color: ${oo}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${q(Dc,40)}; }

.oc-sdk-progress-label { color: ${oo}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${q(F,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${Hc}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${To("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${To("success-text","inherit")}; }

.oc-sdk-text a { color: ${Yf}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: ${or}; border: 1px solid ${q(Dc,60)}; }

@supports not ((-webkit-backdrop-filter: blur(1px)) or (backdrop-filter: blur(1px))) {
  .oc-sdk-popup { background: var(--oc-sdk-float-surface); }
}
@media (prefers-reduced-transparency: reduce) {
  .oc-sdk-popup { background: var(--oc-sdk-float-surface); -webkit-backdrop-filter: none; backdrop-filter: none; }
}
@keyframes oc-sdk-breathe { 50% { opacity: .35; } }
@media (prefers-reduced-motion: reduce) {
  .oc-sdk, .oc-sdk *, .oc-sdk *::after { transition: none !important; }
  .oc-sdk-spinner-ring { animation: oc-sdk-breathe 1.6s ease-in-out infinite; }
}
@media (forced-colors: active) {
  .oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible, .oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { outline: 2px solid Highlight; }
  button.oc-sdk-check:focus-visible { outline: none; }
  .oc-sdk-popup { background: Canvas; -webkit-backdrop-filter: none; backdrop-filter: none; }
  .oc-sdk-input { outline: 1px solid CanvasText; outline-offset: -1px; }
  .oc-sdk-input:focus, .oc-sdk-input:focus-visible { outline: 2px solid Highlight; }
  .oc-sdk-option[data-active="true"], .oc-sdk-row[aria-selected="true"], .oc-sdk-list:focus-visible > .oc-sdk-row[data-active="true"] { outline: 1px solid Highlight; outline-offset: -1px; }
  .oc-sdk-tabs .oc-sdk-tab[aria-selected="true"], .oc-sdk-tabs[data-track="true"] > .oc-sdk-tabs-indicator:not([hidden]) ~ .oc-sdk-tab[aria-selected="true"] { border-color: Highlight; }
  .oc-sdk-spinner-ring { border-top-color: Highlight; }
  .oc-sdk-check-thumb { outline: 1px solid ButtonText; outline-offset: -1px; }
  .oc-sdk-check-thumb::after { forced-color-adjust: none; background: ButtonText; }
  .oc-sdk-check[aria-checked="true"] :is(.oc-sdk-check-box, .oc-sdk-check-thumb) { forced-color-adjust: none; background: Highlight; border-color: Highlight; color: HighlightText; }
  .oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { background: HighlightText; }
  .oc-sdk-progress-track { outline: 1px solid CanvasText; }
  .oc-sdk-progress-fill { forced-color-adjust: none; background: Highlight; }
}
`,lo=`
${ox}
${lh}
${jf}`;var qf=`
/* ---------------------------------------------------- original design tokens */
.bp-root {
  --ink: #171717;
  --ink-2: #626262;
  --ink-3: #707070;
  --surface: #FFFFFF;
  --hairline: #E6E6E6;
  --line-strong: #CFCFCF;
  --chip: #F5F5F5;
  --frame: #F0F0F0;
  --sys-head: #F0F0F0;
  --sys-border: #9B9B9B;
  --sys-fill: #171717;
  --sys-ink: #FFFFFF;
  --selection-line: #171717;
  --workspace: #F6F6F6;
  --st-run-rail: #4DBDD6; --st-run-paper: #F1FAFD; --st-run-line: #7CCDE0; --st-run-ink: #06313B;
  --st-done-rail: #14A177; --st-done-paper: #EAF4EF; --st-done-line: #C9E0D6; --st-done-ink: #183D2D;
  --st-wait-rail: #E9A100; --st-wait-paper: #FFF7E2; --st-wait-line: #EFC24E; --st-wait-ink: #3A2600;
  --st-idle-rail: #B4B4B4; --st-idle-paper: #E4E4E4; --st-idle-line: #B4B4B4; --st-idle-ink: #393E3A;
  --st-ask-rail: #F2601C; --st-ask-paper: #FFF0E6; --st-ask-line: #F59A66; --st-ask-ink: #3A1400;
  --st-stop-rail: #D64535; --st-stop-paper: #FFF0EE; --st-stop-line: #F0897C; --st-stop-ink: #110300;
  --st-dead-rail: #3C424A; --st-dead-paper: #22252A; --st-dead-line: #363B41; --st-dead-ink: #A7AFB7;
  --font-ui: -apple-system, system-ui, "Segoe UI", "PingFang SC", "Microsoft YaHei UI", "Microsoft YaHei", sans-serif;
  --font-mono: ui-monospace, "SF Mono", Menlo, "Cascadia Mono", Consolas, monospace;
}

/* ---------------------------------------------------------- card wrapper */
.bp-node {
  position: absolute;
  width: 200px;
  height: 88px;
  overflow: visible;
  cursor: default;
  font-family: var(--font-ui);
  color: var(--ink);
}
.bp-node * { box-sizing: border-box; }

/* ------------------------------------------- original node brick (mirror.css) */
.bp-node .nbrick {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  background: var(--surface);
  border: 1px solid var(--ink);
  border-radius: 0;
  cursor: pointer;
  color: var(--ink);
  font: 13px/1.5 var(--font-ui);
}
.bp-node .nbrick .bhead {
  height: 20px;
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 10px;
  border-bottom: 1px solid rgba(23, 23, 23, 0.13);
}
.bp-node .nbrick .bhead .num {
  font: 600 10px/1 var(--font-mono);
  font-style: normal;
  color: var(--ink-2);
  min-width: 20px;
}
.bp-node .nbrick .bhead .bname {
  font: 600 12px/1 var(--font-ui);
  color: var(--ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
  flex: 1;
}
.bp-node .band {
  height: 40px;
  flex: none;
  display: flex;
  border-top: 1px solid rgba(23, 23, 23, 0.08);
}
.bp-node .band:first-of-type { border-top: none; }
.bp-node .nbrick > .band { flex-shrink: 1; min-height: 0; }
.bp-node .band > .cell { border-left: 1px solid rgba(23, 23, 23, 0.08); }
.bp-node .band > .cell:first-child { border-left: none; }
.bp-node .band .txt { flex: 1; align-items: flex-start; padding: 0 10px; gap: 2px; min-width: 0; }
.bp-node .band .r1 {
  font: 600 12px/16px var(--font-ui);
  color: var(--ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}
.bp-node .cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-left: 1px solid currentColor;
  flex: none;
}
.bp-node .rail {
  width: 20px;
  font: 600 10px/1 var(--font-mono);
  color: #FFFFFF;
  overflow: hidden;
  position: relative;
}
.bp-node .rail > i { font-style: normal; position: relative; z-index: 1; }
.bp-node .txt { flex: 1 1 auto; align-items: stretch; justify-content: center; padding: 0 10px; min-width: 0; }

/* --------------------------------------------------------- state colors */
.bp-node .s-idle { background: var(--st-idle-paper); }
.bp-node .s-idle .rail { background: var(--st-idle-rail); color: var(--st-idle-ink); }
.bp-node .s-run { background: var(--st-run-paper); }
.bp-node .s-run .rail { background: var(--st-run-rail); color: var(--st-run-ink); }
.bp-node .s-wait { background: var(--st-wait-paper); }
.bp-node .s-wait .rail { background: var(--st-wait-rail); color: var(--st-wait-ink); }
.bp-node .s-done { background: var(--st-done-paper); }
.bp-node .s-done .rail { background: var(--st-done-rail); color: var(--st-done-paper); }
.bp-node .s-ask { background: var(--st-ask-paper); }
.bp-node .s-ask .rail { background: var(--st-ask-rail); color: var(--st-ask-ink); }
.bp-node .s-stop { background: var(--st-stop-paper); }
.bp-node .s-stop .rail { background: var(--st-stop-rail); color: var(--st-stop-ink); }
.bp-node .s-dead { background: var(--st-dead-paper); }
.bp-node .s-dead .rail { background: var(--st-dead-rail); color: var(--st-dead-ink); }

/* --------------------------------------------------------- brick outline */
.bp-node .nbrick.o-run { border: 1px solid var(--st-run-line); }
.bp-node .nbrick.o-wait { border: 1px solid var(--st-wait-line); }
.bp-node .nbrick.o-done { border: 1px solid var(--st-done-line); }
.bp-node .nbrick.o-idle { border: 1px solid var(--st-idle-line); box-shadow: none; background: var(--st-idle-paper); }
.bp-node .nbrick.o-ask {
  border: 1.5px solid var(--st-ask-line);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--st-ask-rail) 22%, transparent);
}
.bp-node .nbrick.o-stop {
  border: 1.5px solid var(--st-stop-line);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--st-stop-rail) 20%, transparent);
}
.bp-node .nbrick.is-confirm {
  --st-ask-rail: var(--st-wait-rail);
  --st-ask-paper: var(--st-wait-paper);
  --st-ask-line: var(--st-wait-line);
  --st-ask-ink: var(--st-wait-ink);
}
@keyframes bp-orig-call {
  0%, 100% { box-shadow: 0 0 0 3px color-mix(in srgb, var(--st-ask-rail) 22%, transparent); }
  50% { box-shadow: 0 0 0 5px color-mix(in srgb, var(--st-ask-rail) 46%, transparent); }
}
.bp-node .nbrick.o-ask.live { animation: bp-orig-call 2.8s ease-in-out infinite; }

/* selected + drag states (original .sel ring) */
.bp-node .nbrick.sel,
.bp-node.bp-selected > .nbrick {
  border-width: 1px;
  border-color: var(--selection-line);
  outline: 2px solid var(--selection-line);
  outline-offset: 2px;
  box-shadow: 0 6px 16px #0000001f;
  z-index: 3;
}
.bp-node .nbrick:focus-visible { outline: 1.5px solid var(--selection-line); outline-offset: 1px; }
.bp-node.bp-dragging { z-index: 6; }
.bp-node.bp-dragging .nbrick { box-shadow: 0 2px 6px rgba(24, 32, 44, 0.08), 0 14px 36px rgba(24, 32, 44, 0.16); }

/* ------------------------------------------------- running wave animation */
.bp-node .ld { display: block; position: relative; }
.bp-node .ld b { background: currentColor; display: block; }
.bp-node .ld-wave { display: flex; flex-direction: column; gap: 2px; width: 4px; }
.bp-node .ld-wave b { width: 4px; height: 4px; opacity: 0.26; animation: bp-orig-wave 1.4s ease-in-out infinite; }
.bp-node .ld-wave b:nth-child(2) { animation-delay: 0.19s; }
.bp-node .ld-wave b:nth-child(3) { animation-delay: 0.38s; }
@keyframes bp-orig-wave {
  0%, 64%, 100% { opacity: 0.26; }
  32% { opacity: 1; }
}
.bp-node .node-status-mark .ld-wave { width: 3px; gap: 1px; }
.bp-node .node-status-mark .ld-wave b { width: 3px; height: 3px; }

/* ------------------------------------ original compact Dock tree node card */
.bp-node .ncompact .bhead {
  height: 28px;
  min-height: 28px;
  flex-shrink: 0;
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr) max-content auto;
  align-items: center;
  gap: 0;
  padding: 0 0 0 6px;
}
.bp-node .ncompact .num { min-width: 14px; margin-right: 6px; }
.bp-node .ncompact .bname {
  font-size: 11px;
  line-height: 14px;
  height: 14px;
  margin-right: 6px;
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: clip;
}
.bp-node .ncompact .node-actions { display: flex; align-items: center; gap: 0; align-self: stretch; }
.bp-node .ncompact .node-icon { display: block; width: 12px; height: 12px; pointer-events: none; }
.bp-node .ncompact > .band { height: 44px; min-height: 44px; flex-shrink: 0; }
.bp-node .ncompact .rail { width: 24px; flex: 0 0 24px; }
.bp-node .ncompact .txt { flex: 1; min-width: 0; width: auto; padding: 4px 8px; }

.bp-node .ncompact.ndock {
  --dock-meta-paper: #eef1f3;
  --dock-meta-ink: #53616d;
}
.bp-node .ncompact.ndock.ntree { --dock-meta-paper: var(--sys-head); }
.bp-node .ncompact.ndock > .bhead {
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-rows: 17px minmax(0, 1fr);
  height: 41px;
  min-height: 41px;
  padding: 0 0 0 8px;
  background: linear-gradient(var(--dock-meta-paper) 17px, var(--surface) 17px);
}
.bp-node .ncompact.ndock .num {
  grid-column: 1;
  grid-row: 1;
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  margin-right: 6px;
  color: var(--dock-meta-ink);
  font: 600 10px/12px var(--font-mono);
  white-space: nowrap;
}
.bp-node .ncompact.ndock .node-role-number {
  min-width: 0;
  padding-left: 6px;
  border-left: 1px solid var(--hairline);
  overflow: hidden;
  text-overflow: ellipsis;
}
.bp-node .ncompact.ndock.ntree .num { align-self: stretch; color: var(--ink); }
.bp-node .ncompact.ndock.ntree .node-role-number { padding-left: 0; border-left: 0; }
.bp-node .ncompact.ndock .bname {
  grid-column: 1;
  grid-row: 2;
  height: 16px;
  font: 600 13px/16px var(--font-ui);
}
.bp-node .bpc .ncompact.ndock .node-actions { grid-column: 2; grid-row: 2; justify-self: end; align-items: stretch; }
.bp-node .ncompact.ndock .node-actions {
  grid-column: 2;
  grid-row: 2;
  justify-self: end;
  align-items: stretch;
}
.bp-node .ncompact.ndock > .band { height: 45px; min-height: 0; flex-shrink: 1; }

.bp-node .bpc .bpc-stage > .ncompact.ntree { --status-spine-width: 20px; --status-head-height: 41px; }
.bp-node .ncompact.ntree { --status-spine-width: 20px; --status-head-height: 41px; }
.bp-node .ncompact.ntree > .bhead { padding-left: calc(var(--status-spine-width) + 8px); }
.bp-node .ncompact.ntree > .bhead + .band { border-top: 0; }
.bp-node .ncompact.ntree > .band:not(.s-dead, .s-gone) { background: var(--surface); }
.bp-node .ncompact.ntree > .band:not(.s-dead, .s-gone) .r1 {
  color: var(--ink-2);
  font: 400 11px/16px var(--font-ui);
  text-overflow: ellipsis;
}
.bp-node .ncompact.ntree .node-role-kind {
  margin-left: 0;
  padding: 0;
  background: transparent;
  color: var(--ink-2);
  font-weight: 500;
  text-transform: uppercase;
}
.bp-node .ncompact.ntree .node-role-kind {
  display: inline-block;
  max-width: 96px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  vertical-align: bottom;
}
.bp-node .ncompact.ndock.ntree .node-for { display: none; }
.bp-node .ncompact.ntree > .bhead > .bname { text-overflow: ellipsis; }

/* left full-height status rail (original node-status-mark) */
.bp-node .ncompact .node-status-mark {
  width: 16px;
  height: 16px;
  flex: 0 0 16px;
  border: 0;
  font-size: 11px;
  animation: none;
}
.bp-node .ncompact > .band > .node-status-mark {
  width: var(--status-spine-width);
  height: auto;
  flex-basis: var(--status-spine-width);
  overflow: visible;
}
.bp-node .ncompact > .bhead + .band > .node-status-mark::before {
  content: "";
  position: absolute;
  inset: calc(-1 * var(--status-head-height)) 0 100%;
  background: inherit;
  pointer-events: none;
}
.bp-node .ncompact > .bhead + .band > .node-status-mark > i {
  transform: translateY(calc(var(--status-head-height) / -2));
}

/* card buttons: top row (换类型 / 删除) and second row (标记 / 版本 / 启停) */
.bp-node .ncompact.ntree .node-tools {
  grid-column: 2;
  grid-row: 1;
  justify-self: end;
  align-self: center;
  display: flex;
  gap: 3px;
  margin-right: 6px;
}
.bp-node .ncompact.ntree .node-actions {
  grid-column: 2;
  grid-row: 2;
  justify-self: end;
  align-self: center;
  display: flex;
  align-items: center;
  gap: 3px;
  margin-right: 6px;
}
.bp-node .ncompact.ntree :is(.node-tools, .node-actions) button {
  display: grid;
  place-items: center;
  flex: none;
  width: 20px;
  min-width: 20px;
  max-width: 20px;
  height: 20px;
  min-height: 0;
  max-height: none;
  aspect-ratio: auto;
  margin: 0;
  padding: 0;
  border: 1px solid var(--line-strong);
  border-radius: 0;
  background: var(--surface);
  color: var(--ink-2);
  cursor: pointer;
  font: inherit;
}
.bp-node .ncompact.ntree .node-tools button { height: 15px; }
.bp-node .ncompact.ntree :is(.node-tools, .node-actions) .node-icon { width: 11px; height: 11px; }
.bp-node .ncompact.ntree .node-tools .node-icon { width: 10px; height: 10px; }
.bp-node .ncompact.ntree :is(.node-tools, .node-actions) button:hover:not(:disabled) {
  border-color: var(--ink);
  color: var(--ink);
  background: var(--surface);
}
.bp-node .ncompact.ntree :is(.node-tools, .node-actions) button:focus-visible { outline: 1px solid var(--ink); outline-offset: 1px; }
.bp-node .ncompact.ntree :is(.node-tools, .node-actions) button:disabled { opacity: 0.35; cursor: default; }
.bp-node .ncompact.ntree .node-actions button.node-versions {
  border-color: var(--ink);
  color: var(--ink);
  font: 600 9px/1 var(--font-mono);
  letter-spacing: 0;
}
.bp-node .ncompact.ntree .node-actions button.node-versions:hover:not(:disabled) {
  background: var(--ink);
  color: var(--surface);
}

/* mark (flag) ring + button */
.bp-node .nbrick.ncompact.ntree.is-marked {
  --mark-rail: #FFC61A;
  --mark-edge: #B98A00;
  --mark-ink: #2B1F00;
  --mark-ring: 0 0 0 1px var(--mark-edge), 0 0 0 4px var(--mark-rail), 0 0 0 5px var(--mark-edge);
}
.bp-node .nbrick.ncompact.ntree.is-marked.is-marked-red {
  --mark-rail: #F2524B;
  --mark-edge: #B32620;
  --mark-ink: #310704;
}
.bp-node:not(.bp-selected) .nbrick.ncompact.ntree.is-marked:not(.sel) { box-shadow: var(--mark-ring); }
.bp-node .nbrick.ncompact.ntree.is-marked.sel,
.bp-node.bp-selected > .nbrick.ncompact.ntree.is-marked {
  box-shadow: var(--mark-ring), 0 6px 16px #0000001f;
  outline-offset: 7px;
}
.bp-node .nbrick.ncompact.ntree.is-marked .node-actions button.node-mark.is-on,
.bp-node .nbrick.ncompact.ntree.is-marked .node-actions button.node-mark.is-on:hover {
  border-color: var(--mark-edge);
  background: var(--mark-rail);
  color: var(--mark-ink);
  box-shadow: inset 0 1px 2px #0000002e;
}

/* two-line summary with bottom-right status word (original r1-two float layout) */
.bp-node .ncompact.ntree .r1.r1-two {
  display: block;
  flex: none;
  align-self: stretch;
  width: 100%;
  height: auto;
  white-space: normal;
  overflow: hidden;
  text-overflow: clip;
  overflow-wrap: anywhere;
  line-height: 16px;
  max-height: 32px;
}
.bp-node .ncompact.ntree .r1-two > .r1-gap { float: right; width: 0; height: 16px; }
.bp-node .ncompact.ntree .r1-two > .node-tree-status {
  float: right;
  clear: right;
  margin-left: 8px;
  line-height: 16px;
}
.bp-node .node-tree-status {
  flex: none;
  margin-left: auto;
  color: var(--ink-2);
  white-space: nowrap;
  font: 10px/15px var(--font-ui);
}
.bp-node .s-ask .node-tree-status { color: var(--st-ask-ink); font-weight: 600; }
.bp-node .s-stop .node-tree-status { color: var(--st-stop-ink); }
.bp-node .s-dead .node-tree-status { color: var(--st-dead-ink); }
.bp-node .s-wait .node-tree-status { color: var(--st-wait-ink); font-weight: 600; }
.bp-node .s-run .node-tree-status { color: var(--st-run-ink); font-weight: 600; }
.bp-node .s-idle .node-tree-status { color: var(--st-idle-ink); }
.bp-node .ncompact.ntree > .band.s-run { background: var(--st-run-paper); }

/* ------------------------------------------ drag handle + outer +/- buttons */
.bp-node-drag {
  appearance: none;
  -webkit-appearance: none;
  position: absolute;
  left: -22px;
  top: 2px;
  width: 18px;
  height: 26px;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(2, 3px);
  grid-template-rows: repeat(3, 3px);
  align-content: center;
  justify-content: center;
  gap: 3px;
  border: 1px solid var(--line-strong, #cfcfcf);
  border-radius: 0;
  background: var(--surface, #fff);
  color: var(--ink-3, #707070);
  cursor: grab;
  touch-action: none;
  z-index: 4;
}
.bp-node-drag:hover { border-color: var(--ink, #171717); color: var(--ink, #171717); }
.bp-node-drag-dot { width: 3px; height: 3px; border-radius: 50%; background: currentColor; }
.bp-node.bp-dragging .bp-node-drag { cursor: grabbing; }

.bp-card-side {
  position: absolute;
  left: calc(100% + 5px);
  top: 4px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  z-index: 4;
}
.bp-card-bottom-add {
  position: absolute;
  left: 50%;
  top: calc(100% + 5px);
  transform: translateX(-50%);
  z-index: 4;
}
.bp-card-side-btn, .bp-card-bottom-add {
  appearance: none;
  -webkit-appearance: none;
  width: 18px;
  height: 18px;
  margin: 0;
  padding: 0;
  display: grid;
  place-items: center;
  border: 1px solid var(--line-strong, #cfcfcf);
  border-radius: 0;
  background: var(--surface, #fff);
  color: var(--ink-2, #626262);
  font: 500 13px/1 var(--font-mono);
  cursor: pointer;
}
.bp-card-side-btn:hover:not(:disabled), .bp-card-bottom-add:hover:not(:disabled) {
  border-color: var(--ink, #171717);
  color: var(--ink, #171717);
}
.bp-card-side-btn:disabled, .bp-card-bottom-add:disabled { opacity: 0.35; cursor: default; }
.bp-card-side-btn .node-icon, .bp-card-bottom-add .node-icon { display: block; width: 10px; height: 10px; pointer-events: none; }

/* -------------------------------------------------------- agent menu (popup) */
.bp-agent-menu {
  position: absolute;
  z-index: 32;
  min-width: 150px;
  max-width: 240px;
  max-height: 240px;
  overflow-y: auto;
  padding: 4px;
  border: 1px solid var(--line-strong, #cfcfcf);
  border-radius: 0;
  background: var(--surface, #fff);
  color: var(--ink, #171717);
  box-shadow: 0 2px 6px #1018200d, 0 9px 30px #10182021;
  font: 12.5px/1.35 var(--font-ui);
}
.bp-agent-menu-item {
  appearance: none;
  -webkit-appearance: none;
  display: flex;
  align-items: center;
  width: 100%;
  min-height: 28px;
  margin: 0;
  padding: 4px 8px;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: var(--ink, #171717);
  font: inherit;
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
}
.bp-agent-menu-item:hover:not(:disabled), .bp-agent-menu-item.bp-active { background: var(--chip, #f5f5f5); }
.bp-agent-menu-item.bp-active { font-weight: 600; }
.bp-agent-menu-item:disabled { opacity: 0.45; cursor: default; }
.bp-agent-menu-empty { padding: 6px 8px; color: var(--ink-3, #707070); font-size: 11.5px; white-space: nowrap; }

/* ----------------------------------------------------------- soft note toast */
.bp-soft-note {
  position: absolute;
  left: 50%;
  bottom: 24px;
  z-index: 30;
  transform: translateX(-50%);
  margin: 0;
  padding: 8px 14px;
  border: 1px solid var(--ink, #171717);
  background: var(--surface, #fff);
  color: var(--ink, #171717);
  font: 12px/1.4 var(--font-ui);
  box-shadow: 0 8px 24px rgba(16, 19, 24, 0.14);
  pointer-events: none;
  animation: bp-orig-soft-note 4.2s ease both;
}
@keyframes bp-orig-soft-note {
  0% { opacity: 0; translate: 0 6px; }
  8%, 85% { opacity: 1; translate: 0 0; }
  100% { opacity: 0; }
}

/* ------------------------------------------- version stack (original 版本叠) */
.bp-vs { position: absolute; left: 0; top: 0; z-index: 30; pointer-events: none; }
.bp-vs-dim {
  position: absolute;
  left: -50000px;
  top: -50000px;
  width: 100000px;
  height: 100000px;
  background: var(--bp-bg, #0f141a);
  opacity: 0;
  pointer-events: auto;
  transition: opacity 0.28s ease;
}
.bp-vs[data-open] .bp-vs-dim { opacity: 0.72; }
.bp-vs[data-closing] .bp-vs-dim { opacity: 0; }
.bp-vs-stack { position: absolute; pointer-events: auto; outline: none; }
.bp-vs-card {
  position: absolute;
  left: 0;
  right: 0;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--surface, #fff);
  border: 1px solid var(--line-strong, #cfcfcf);
  color: var(--ink, #171717);
  transform-origin: 50% 50%;
  cursor: pointer;
  transition: top 0.34s cubic-bezier(0.2, 0.85, 0.25, 1), height 0.34s cubic-bezier(0.2, 0.85, 0.25, 1),
    width 0.34s cubic-bezier(0.2, 0.85, 0.25, 1), transform 0.34s cubic-bezier(0.2, 0.85, 0.25, 1),
    opacity 0.26s ease, box-shadow 0.2s ease, border-color 0.2s ease;
}
.bp-vs-card[data-at="up"] { transform-origin: 50% 100%; box-shadow: 0 -1px 0 rgba(0, 0, 0, 0.02), 0 -6px 14px rgba(20, 24, 28, 0.05); }
.bp-vs-card[data-at="down"] { transform-origin: 50% 0; justify-content: flex-end; box-shadow: 0 6px 14px rgba(20, 24, 28, 0.05); }
.bp-vs-card[data-at="mid"] { cursor: default; border-color: var(--ink, #171717); box-shadow: 0 0 0 1px var(--ink, #171717), 0 14px 34px rgba(20, 24, 28, 0.14); }
.bp-vs-card:not([data-at="mid"]):hover { border-color: var(--ink, #171717); }
.bp-vs-head {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: none;
  height: 24px;
  padding: 0 8px;
  border-bottom: 1px solid var(--hairline, #e6e6e6);
  background: var(--chip, #f5f5f5);
  font: 10px/1 var(--font-mono);
  color: var(--ink-3, #8a8a8a);
  white-space: nowrap;
}
.bp-vs-head > i { font-style: normal; font-weight: 700; color: var(--ink, #171717); letter-spacing: 0.02em; }
.bp-vs-head > span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.bp-vs-head > em { font-style: normal; font-weight: 600; letter-spacing: 0.08em; color: var(--ink, #171717); }
.bp-vs-head > em.is-run { color: var(--st-run-rail, #1f8ea6); font-weight: 500; letter-spacing: 0; }
.bp-vs-head > em.is-run::before { content: "● "; }
.bp-vs-card.is-current .bp-vs-head > i { padding: 2px 4px; background: var(--ink, #171717); color: var(--surface, #fff); }
.bp-vs-title {
  display: block;
  flex: none;
  padding: 6px 8px 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font: 600 12.5px/1.35 "PingFang SC", "Microsoft YaHei", var(--font-ui);
}
.bp-vs-card[data-at="down"] .bp-vs-title { padding-bottom: 6px; }
.bp-vs-meta {
  margin: 0;
  padding: 4px 8px 8px;
  font: 10.5px/1.5 "PingFang SC", var(--font-ui);
  color: var(--ink-2, #626262);
  animation: bp-orig-vs-fade 0.3s ease both 0.12s;
}
.bp-vs-card.is-fresh .bp-vs-head > i { background: none; color: var(--ink, #171717); border: 1px dashed var(--ink, #171717); }
.bp-vs-rail {
  position: absolute;
  top: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  opacity: 0;
  transform: translateX(-6px);
  transition: opacity 0.25s ease 0.1s, transform 0.3s cubic-bezier(0.2, 0.85, 0.25, 1) 0.1s,
    left 0.34s cubic-bezier(0.2, 0.85, 0.25, 1);
}
.bp-vs[data-open] .bp-vs-rail { opacity: 1; transform: none; }
.bp-vs[data-closing] .bp-vs-rail { opacity: 0; transition-delay: 0s; }
.bp-vs-rail > button {
  width: 24px;
  height: 24px;
  display: grid;
  place-items: center;
  margin: 0;
  padding: 0;
  border: 1px solid var(--line-strong, #cfcfcf);
  border-radius: 0;
  background: var(--surface, #fff);
  color: var(--ink, #171717);
  font: 12px/1 var(--font-mono);
  cursor: pointer;
}
.bp-vs-rail > button:hover:not(:disabled) { border-color: var(--ink, #171717); }
.bp-vs-rail > button:disabled { opacity: 0.35; cursor: default; }
.bp-vs-rail > b {
  min-width: 24px;
  white-space: nowrap;
  text-align: center;
  font: 600 10.5px/16px var(--font-mono);
}
.bp-vs-dots { display: flex; flex-direction: column; gap: 4px; margin: 4px 0 0 9px; }
.bp-vs-dots > i {
  width: 6px;
  height: 6px;
  box-sizing: border-box;
  border: 1px solid var(--ink-3, #9a9a9a);
  cursor: pointer;
  transition: background 0.2s ease, border-color 0.2s ease;
}
.bp-vs-dots > i[data-on] { background: var(--ink, #171717); border-color: var(--ink, #171717); }
.bp-vs-rail > small {
  display: flex;
  flex-direction: column;
  margin-top: 6px;
  white-space: nowrap;
  font: 10px/1.4 var(--font-mono);
  color: var(--ink-3, #8a8a8a);
}
.bp-vs-msg {
  position: absolute;
  left: 0;
  right: 0;
  margin: 0;
  padding: 6px 8px;
  background: var(--surface, #fff);
  border: 1px solid var(--st-stop-line, #d9a3a0);
  font: 11px/1.45 "PingFang SC", var(--font-ui);
  color: var(--st-stop-ink, #9b4037);
}
@keyframes bp-orig-vs-fade {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: none; }
}

/* ------------------------------------------------- proposal ghost card */
.bp-node.bp-proposal-ghost {
  width: 200px;
  height: auto;
  min-height: 88px;
  padding: 7px 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  overflow: hidden;
  cursor: pointer;
  border: 1px dashed var(--ink-3, #8a8a8a);
  border-radius: 0;
  background: var(--frame, #f3f3f3);
  color: var(--ink-2);
  opacity: 0.85;
  box-shadow: none;
  font: 12px/1.4 var(--font-ui);
}
.bp-node.bp-proposal-ghost:hover { opacity: 1; border-color: var(--ink, #171717); }
.bp-node.bp-proposal-ghost .bp-node-head { display: flex; align-items: center; gap: 6px; min-width: 0; cursor: pointer; }
.bp-node.bp-proposal-ghost .bp-node-title {
  flex: 1 1 auto;
  min-width: 0;
  font: 600 12px/1.3 var(--font-ui);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--ink-2, #626262);
}
.bp-node.bp-proposal-ghost .bp-node-status {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 10px;
  color: var(--ink-3, #8a8a8a);
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
}
.bp-node.bp-proposal-ghost .bp-node-prompt {
  font-size: 10.5px;
  line-height: 1.35;
  color: var(--ink-2, #626262);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* --------------------------------------------- create modal parent hint */
.bp-modal-parent-hint {
  font-size: 12px;
  font-weight: 600;
  color: var(--bp-info);
  padding: 5px 8px;
  border: 1px solid color-mix(in srgb, var(--bp-info) 45%, var(--bp-border));
  border-radius: 8px;
  background: color-mix(in srgb, var(--bp-info) 10%, transparent);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

@media (prefers-reduced-motion: reduce) {
  .bp-node .ld { display: none; }
  .bp-node .nbrick.o-ask.live { animation: none; }
  .bp-vs-card, .bp-vs-dim, .bp-vs-rail { transition: none !important; }
  .bp-vs-meta, .bp-soft-note { animation: none; }
}
`;var Bf=`
:root {
  /* Original Blueprint light paper/ink theme: white surfaces, thin hairlines, black ink. */
  --bp-bg: #F6F6F6;
  --bp-panel: #FFFFFF;
  --bp-elevated: #FAFAFA;
  --bp-fg: #171717;
  --bp-muted: #6E6E6E;
  --bp-border: #E2E2E2;
  --bp-hover: rgba(23, 23, 23, 0.06);
  --bp-primary: #171717;
  --bp-primary-fg: #FFFFFF;
  --bp-success: #14A177;
  --bp-error: #D64535;
  --bp-warning: #B98A00;
  --bp-wait: #E9A100;
  --bp-info: #1E6FA8;
  --bp-accent: #0E7C86;
  /* Running / executing accent: lake blue (replaces the old light green). */
  --bp-run: #4DBDD6;
  --bp-grid: #EAEAEA;
  --bp-line: #A6A6A6;
  --bp-bubble-user: #F2F2F2;
  --bp-bubble-assistant: transparent;
  --bp-danger: #D64535;
  --bp-radius: 2px;
  --bp-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;
  --bp-sans: -apple-system, system-ui, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  color-scheme: light;
}

/* The panel always keeps the original light paper look, regardless of host theme tokens. */
html[data-oc-theme],
html[data-oc-theme="light"],
html[data-oc-theme="dark"] { color-scheme: light; }

* { box-sizing: border-box; }
[hidden] { display: none !important; }

html, body {
  height: 100%;
  margin: 0;
  padding: 0;
}

body {
  font-family: var(--bp-sans);
  color: var(--bp-fg);
  background: transparent;
  overflow: hidden;
  -webkit-font-smoothing: antialiased;
}

#root { height: 100%; width: 100%; }

/* Sidebar panel surface: the frame height comes from host.setHeight, so anchor
   the page to the viewport height instead of an auto (collapsing) 100%. */
html.bp-surface-panel body { height: 100vh; min-height: 420px; }
html.bp-surface-panel #root { height: 100%; }

.bp-root {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  background: var(--bp-bg);
  color: var(--bp-fg);
  font-family: var(--bp-sans);
  font-size: 13px;
  line-height: 1.45;
}

/* ------------------------------------------------------------------ top bar */

.bp-top {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding: 9px 14px;
  border-bottom: 1px solid var(--bp-border);
  background: var(--bp-bg);
}

.bp-brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.bp-brand-mark {
  width: 14px;
  height: 14px;
  border-radius: 4px;
  background: linear-gradient(135deg, var(--bp-primary), var(--bp-accent));
  box-shadow: 0 0 10px -2px var(--bp-primary);
  flex: 0 0 auto;
  transform: rotate(45deg);
}

.bp-brand-title {
  font-weight: 700;
  font-size: 1.1rem;
  letter-spacing: 0.2px;
  white-space: nowrap;
}

.bp-actions {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.bp-live {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 9px;
  border-radius: 999px;
  border: 1px solid var(--bp-border);
  background: var(--bp-panel);
  color: var(--bp-muted);
  font-family: var(--bp-mono);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  white-space: nowrap;
}

.bp-live[data-live="true"] {
  color: var(--bp-success);
  border-color: color-mix(in srgb, var(--bp-success) 45%, var(--bp-border));
}

/* top-bar project filter */
.bp-project-select {
  width: auto;
  max-width: 220px;
  min-width: 0;
  flex: 0 1 auto;
  font-size: 12px;
  padding: 5px 8px;
}

.bp-btn {
  appearance: none;
  -webkit-appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border: 1px solid var(--bp-border);
  background: var(--bp-panel);
  color: var(--bp-fg);
  border-radius: 8px;
  padding: 6px 12px;
  font: inherit;
  font-size: 12.5px;
  line-height: 1.2;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s ease, border-color 0.15s ease, filter 0.15s ease;
}

.bp-btn:hover:not(:disabled) {
  background: var(--bp-hover);
  border-color: color-mix(in srgb, var(--bp-primary) 45%, var(--bp-border));
}

.bp-btn:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--bp-primary) 45%, transparent);
}

.bp-btn:disabled { opacity: 0.5; cursor: not-allowed; }

.bp-btn-primary {
  background: var(--bp-primary);
  border-color: var(--bp-primary);
  color: var(--bp-primary-fg);
  font-weight: 600;
}

.bp-btn-primary:hover:not(:disabled) {
  background: var(--bp-primary);
  filter: brightness(1.08);
  border-color: var(--bp-primary);
}

.bp-btn-danger {
  color: var(--bp-danger);
  border-color: color-mix(in srgb, var(--bp-danger) 40%, var(--bp-border));
}

.bp-btn-danger:hover:not(:disabled) {
  background: color-mix(in srgb, var(--bp-danger) 12%, transparent);
  border-color: var(--bp-danger);
}

.bp-sm { padding: 4px 10px; font-size: 12px; }

.bp-icon-btn {
  appearance: none;
  -webkit-appearance: none;
  flex: 0 0 auto;
  width: 24px;
  height: 24px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--bp-muted);
  font: inherit;
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.bp-icon-btn:hover { background: var(--bp-hover); color: var(--bp-fg); }

/* ------------------------------------------------------------------- banner */

.bp-banner {
  flex: 0 0 auto;
  padding: 6px 14px;
  font-size: 12.5px;
  background: color-mix(in srgb, var(--bp-error) 14%, var(--bp-bg));
  color: var(--bp-error);
  border-bottom: 1px solid color-mix(in srgb, var(--bp-error) 30%, var(--bp-border));
  word-break: break-word;
}

.bp-banner[data-kind="warn"] {
  background: color-mix(in srgb, var(--bp-warning) 14%, var(--bp-bg));
  color: var(--bp-warning);
  border-bottom-color: color-mix(in srgb, var(--bp-warning) 30%, var(--bp-border));
}

.bp-banner[data-kind="ok"] {
  background: color-mix(in srgb, var(--bp-success) 14%, var(--bp-bg));
  color: var(--bp-success);
  border-bottom-color: color-mix(in srgb, var(--bp-success) 30%, var(--bp-border));
}

/* --------------------------------------------------------------------- body */

.bp-body {
  position: relative;
  display: flex;
  flex: 1 1 auto;
  min-height: 0;
}

/* ------------------------------------------------------------------ detail */

.bp-detail {
  flex: 0 0 360px;
  width: 360px;
  max-width: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  border-right: 1px solid var(--bp-border);
  background: var(--bp-panel);
}

.bp-detail-head {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 14px 10px;
  border-bottom: 1px solid var(--bp-border);
}

.bp-detail-titlerow {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.bp-detail-title {
  margin: 0;
  flex: 1 1 auto;
  min-width: 0;
  font-size: 14.5px;
  font-weight: 700;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bp-detail-status {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--bp-muted);
}

.bp-detail-prompt {
  font-size: 12px;
  color: var(--bp-muted);
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 84px;
  overflow-y: auto;
  padding: 6px 8px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--bp-bg) 70%, transparent);
  border: 1px solid color-mix(in srgb, var(--bp-border) 70%, transparent);
}

.bp-detail-prompt.bp-placeholder { font-style: italic; opacity: 0.75; }

/* project line of the detail panel (small muted text) */
.bp-detail-project {
  font-size: 11px;
  color: var(--bp-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bp-detail-error {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 7px 8px;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, var(--bp-error) 45%, var(--bp-border));
  background: color-mix(in srgb, var(--bp-error) 10%, transparent);
  color: var(--bp-error);
  font-size: 12px;
}

.bp-detail-error-text {
  flex: 1 1 auto;
  min-width: 0;
  word-break: break-word;
  white-space: pre-wrap;
  max-height: 96px;
  overflow-y: auto;
}

.bp-detail-error .bp-btn {
  flex: 0 0 auto;
}

.bp-detail-model {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px 8px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--bp-bg) 70%, transparent);
  border: 1px solid color-mix(in srgb, var(--bp-border) 70%, transparent);
}

.bp-detail-model-text {
  font-size: 11.5px;
  color: var(--bp-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bp-detail-model-row {
  display: flex;
  gap: 6px;
  min-width: 0;
}

.bp-detail-model-row .bp-input {
  min-width: 0;
  font-size: 11.5px;
  padding: 4px 6px;
}

.bp-detail-model-row .bp-model-select { flex: 1 1 auto; }
.bp-detail-model-row .bp-variant-select { flex: 0 0 88px; }

.bp-input:disabled { opacity: 0.55; cursor: default; }

.bp-detail-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding-top: 2px;
}

/* --------------------------------------------------- inline node editing */

.bp-detail-edit {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, var(--bp-primary) 35%, var(--bp-border));
  background: color-mix(in srgb, var(--bp-primary) 6%, transparent);
}

.bp-detail-edit .bp-input,
.bp-detail-edit .bp-textarea {
  font-size: 12px;
  padding: 5px 8px;
}

.bp-detail-edit .bp-textarea {
  resize: vertical;
  min-height: 56px;
  max-height: 160px;
}

.bp-detail-edit-error {
  font-size: 12px;
  color: var(--bp-error);
  word-break: break-word;
}

/* ------------------------------------------- delete confirmation / checks */

.bp-delete-confirm {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px 8px;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, var(--bp-danger) 35%, var(--bp-border));
  background: color-mix(in srgb, var(--bp-danger) 8%, transparent);
}

.bp-delete-confirm-hint {
  font-size: 11.5px;
  color: var(--bp-muted);
  line-height: 1.4;
}

.bp-check {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--bp-fg);
  cursor: pointer;
}

.bp-check input[type="checkbox"] {
  accent-color: var(--bp-primary);
  cursor: pointer;
}

/* --------------------------------------------------- pending approvals/forms */

.bp-pending {
  flex: 0 0 auto;
  max-height: 46%;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--bp-border);
  background: color-mix(in srgb, var(--bp-wait) 7%, var(--bp-panel));
}

.bp-pending-title {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--bp-wait);
  letter-spacing: 0.02em;
}

.bp-pending-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid color-mix(in srgb, var(--bp-wait) 45%, var(--bp-border));
  background: var(--bp-elevated);
}

.bp-pending-card.bp-pending-busy { opacity: 0.7; }

.bp-pending-head {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.bp-pending-kind {
  flex: 0 0 auto;
  font-size: 10.5px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 999px;
  color: var(--bp-wait);
  border: 1px solid color-mix(in srgb, var(--bp-wait) 50%, transparent);
  background: color-mix(in srgb, var(--bp-wait) 12%, transparent);
}

.bp-pending-action {
  flex: 1 1 auto;
  min-width: 0;
  font-family: var(--bp-mono);
  font-size: 12px;
  font-weight: 600;
  color: var(--bp-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bp-pending-msg {
  font-size: 12px;
  color: var(--bp-fg);
  white-space: pre-wrap;
  word-break: break-word;
}

.bp-pending-resources {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.bp-pending-resource {
  font-family: var(--bp-mono);
  font-size: 11px;
  color: var(--bp-muted);
  background: color-mix(in srgb, var(--bp-bg) 70%, transparent);
  border-radius: 6px;
  padding: 3px 6px;
  word-break: break-all;
  white-space: pre-wrap;
  max-height: 72px;
  overflow-y: auto;
}

.bp-pending-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.bp-form-fields {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.bp-form-field {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.bp-form-label {
  font-size: 11.5px;
  color: var(--bp-muted);
}

.bp-form-desc {
  font-size: 11px;
  color: var(--bp-muted);
  opacity: 0.85;
  white-space: pre-wrap;
  word-break: break-word;
}

.bp-form-check {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  cursor: pointer;
}

.bp-form-link {
  font-size: 11px;
  color: var(--bp-info);
  word-break: break-all;
}

.bp-form-fields .bp-input {
  padding: 5px 8px;
  font-size: 12px;
}

/* -------------------------------------------------------------- live output */

.bp-liveout {
  flex: 0 0 auto;
  max-height: 40%;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 12px 10px;
  border-top: 1px solid color-mix(in srgb, var(--bp-primary) 30%, var(--bp-border));
  background: color-mix(in srgb, var(--bp-primary) 5%, var(--bp-panel));
}

.bp-liveout-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.bp-liveout-title {
  font-size: 11px;
  font-weight: 700;
  color: var(--bp-primary);
  letter-spacing: 0.03em;
}

.bp-liveout-title::before {
  content: "";
  display: inline-block;
  width: 6px;
  height: 6px;
  margin-right: 6px;
  border-radius: 50%;
  background: var(--bp-primary);
  animation: bp-pulse 1.5s ease-in-out infinite;
  vertical-align: middle;
}

.bp-liveout-tools {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.bp-liveout-tool {
  font-family: var(--bp-mono);
  font-size: 11px;
  line-height: 1.5;
  color: var(--bp-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bp-liveout-tool[data-state="success"] { color: var(--bp-success); }
.bp-liveout-tool[data-state="failed"] { color: var(--bp-error); }
.bp-liveout-tool[data-state="called"], .bp-liveout-tool[data-state="progress"] { color: var(--bp-info); }

.bp-liveout-reason {
  font-size: 11px;
  color: var(--bp-muted);
}

.bp-liveout-reason summary {
  cursor: pointer;
  user-select: none;
  color: var(--bp-muted);
  font-style: italic;
}

.bp-liveout-reason-body {
  margin-top: 4px;
  padding: 4px 6px;
  border-left: 2px solid var(--bp-border);
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 120px;
  overflow-y: auto;
  opacity: 0.85;
}

.bp-liveout-text {
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--bp-fg);
  white-space: pre-wrap;
  word-break: break-word;
}

.bp-liveout-text:empty { display: none; }

.bp-liveout-text.bp-placeholder-text {
  color: var(--bp-muted);
  font-style: italic;
  font-size: 12px;
}

/* ---------------------------------------------------------------- messages */

.bp-messages {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.bp-msg { display: flex; flex-direction: column; max-width: 92%; min-width: 0; }
.bp-msg-user { align-self: flex-end; align-items: flex-end; }
.bp-msg-assistant, .bp-msg-other { align-self: flex-start; align-items: flex-start; }

.bp-bubble {
  padding: 8px 10px;
  border-radius: 10px;
  font-size: 12.5px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
  border: 1px solid var(--bp-border);
  background: var(--bp-bubble-assistant);
  max-width: 100%;
}

.bp-msg-user .bp-bubble {
  background: var(--bp-bubble-user);
  border-color: color-mix(in srgb, var(--bp-primary) 35%, transparent);
}

.bp-msg-other .bp-bubble {
  background: transparent;
  border-style: dashed;
  color: var(--bp-muted);
}

.bp-tool {
  font-family: var(--bp-mono);
  font-size: 11px;
  line-height: 1.5;
  color: var(--bp-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.bp-bubble .bp-tool:first-child { margin-top: 0; }
.bp-bubble .bp-tool + .bp-tool { margin-top: 2px; }
.bp-bubble .bp-tool:not(:first-child) { margin-top: 4px; }

.bp-msg-empty {
  color: var(--bp-muted);
  font-size: 12px;
  text-align: center;
  padding: 24px 8px;
}

/* ---------------------------------------------------------------- composer */

.bp-composer {
  flex: 0 0 auto;
  display: flex;
  align-items: flex-end;
  gap: 8px;
  padding: 10px;
  border-top: 1px solid var(--bp-border);
}

.bp-input, .bp-textarea {
  width: 100%;
  font: inherit;
  font-size: 12.5px;
  line-height: 1.45;
  color: var(--bp-fg);
  background: var(--bp-bg);
  border: 1px solid var(--bp-border);
  border-radius: 8px;
  padding: 7px 10px;
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.bp-input::placeholder, .bp-textarea::placeholder { color: var(--bp-muted); opacity: 0.8; }

.bp-input:focus, .bp-textarea:focus {
  border-color: var(--bp-primary);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--bp-primary) 25%, transparent);
}

.bp-textarea { resize: none; }

.bp-composer .bp-textarea {
  flex: 1 1 auto;
  min-height: 38px;
  max-height: 140px;
  min-width: 0;
}

.bp-composer .bp-btn { flex: 0 0 auto; }

select.bp-input { cursor: pointer; }

/* ------------------------------------------------------------------ canvas */

.bp-canvas-wrap {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background-color: var(--bp-bg);
}

/* While a node drag or canvas pan is active: no text selection, grabbing cursor. */
.bp-canvas-wrap.bp-interacting {
  user-select: none;
  -webkit-user-select: none;
}

/* Viewport: panning/zooming happens on .bp-canvas-inner's transform, not on
   native scrolling. */
.bp-canvas {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background-color: var(--bp-bg);
  /* Grid lives on the viewport so it always covers the whole canvas, even when
     there is no content yet; applyViewTransform() keeps position/size in sync
     with pan/zoom so the grid moves and scales with the canvas. */
  background-image:
    linear-gradient(var(--bp-grid) 1px, transparent 1px),
    linear-gradient(90deg, var(--bp-grid) 1px, transparent 1px);
  background-size: 24px 24px;
  background-position: 0 0;
}

.bp-canvas.bp-panning { cursor: grabbing; }

.bp-canvas-inner {
  position: absolute;
  left: 0;
  top: 0;
  transform-origin: 0 0;
  will-change: transform;
}

/* Bottom-right zoom controls (− / percentage / + / fit). */
.bp-zoom {
  position: absolute;
  right: 14px;
  bottom: 14px;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: 10px;
  border: 1px solid var(--bp-border);
  background: color-mix(in srgb, var(--bp-panel) 92%, transparent);
  box-shadow: 0 8px 22px -16px rgba(0, 0, 0, 0.6);
}

.bp-zoom-btn {
  appearance: none;
  -webkit-appearance: none;
  font: inherit;
  font-size: 12px;
  line-height: 1;
  min-width: 26px;
  height: 24px;
  padding: 0 6px;
  border-radius: 7px;
  border: none;
  background: transparent;
  color: var(--bp-fg, inherit);
  cursor: pointer;
}

.bp-zoom-btn:hover { background: color-mix(in srgb, var(--bp-border) 45%, transparent); }
.bp-zoom-btn:disabled { opacity: 0.45; cursor: default; }
.bp-zoom-fit { font-weight: 700; }

.bp-zoom-label {
  min-width: 44px;
  text-align: center;
  font-size: 11.5px;
  color: var(--bp-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.bp-edges {
  position: absolute;
  left: 0;
  top: 0;
  pointer-events: none;
  overflow: visible;
}

.bp-edge {
  fill: none;
  stroke: var(--bp-line);
  stroke-width: 1.5;
  stroke-linejoin: round;
  stroke-linecap: round;
}

.bp-edge-live {
  stroke: color-mix(in srgb, var(--bp-success) 70%, var(--bp-line));
  stroke-dasharray: 6 5;
  animation: bp-dash 1.1s linear infinite;
}

@keyframes bp-dash {
  to { stroke-dashoffset: -22; }
}

.bp-nodes { position: absolute; left: 0; top: 0; right: 0; bottom: 0; }

/* status dots used by the top bar / detail panel and legacy proposal cards */
.bp-dot {
  flex: 0 0 auto;
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--bp-muted);
}

.bp-dot[data-status="running"] {
  background: var(--bp-success);
  animation: bp-pulse 1.5s ease-in-out infinite;
}

.bp-dot[data-status="waiting"] {
  background: var(--bp-wait);
  animation: bp-pulse-wait 1.2s ease-in-out infinite;
}

.bp-dot[data-status="error"] { background: var(--bp-error); }
.bp-dot[data-status="unknown"] { background: var(--bp-warning); }

@keyframes bp-pulse {
  0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--bp-success) 60%, transparent); }
  70% { box-shadow: 0 0 0 5px transparent; }
  100% { box-shadow: 0 0 0 0 transparent; }
}

@keyframes bp-pulse-wait {
  0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--bp-wait) 65%, transparent); }
  70% { box-shadow: 0 0 0 5px transparent; }
  100% { box-shadow: 0 0 0 0 transparent; }
}

@media (prefers-reduced-motion: reduce) {
  .bp-dot[data-status="running"], .bp-dot[data-status="waiting"], .bp-edge-live, .bp-liveout-title::before { animation: none; }
}

.bp-wait-badge {
  flex: 0 0 auto;
  font-size: 10px;
  font-weight: 700;
  line-height: 1.4;
  padding: 1px 6px;
  border-radius: 999px;
  color: var(--bp-wait);
  background: color-mix(in srgb, var(--bp-wait) 16%, transparent);
  border: 1px solid color-mix(in srgb, var(--bp-wait) 55%, transparent);
  white-space: nowrap;
}

.bp-agent-badge {
  flex: 0 1 auto;
  min-width: 0;
  max-width: 84px;
  font-size: 10px;
  line-height: 1.4;
  padding: 0 5px;
  border-radius: 999px;
  color: var(--bp-muted);
  background: color-mix(in srgb, var(--bp-border) 28%, transparent);
  border: 1px solid color-mix(in srgb, var(--bp-border) 70%, transparent);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bp-proj-badge {
  flex: 0 1 auto;
  min-width: 0;
  max-width: 72px;
  font-size: 9.5px;
  line-height: 1.5;
  padding: 0 5px;
  border-radius: 999px;
  color: var(--bp-accent);
  background: color-mix(in srgb, var(--bp-accent) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--bp-accent) 45%, transparent);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ------------------------------------------------------------------- empty */

.bp-empty {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  z-index: 2;
}

.bp-empty-card {
  pointer-events: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  text-align: center;
  max-width: 320px;
  padding: 26px 24px;
  border-radius: 14px;
  border: 1px dashed var(--bp-border);
  background: color-mix(in srgb, var(--bp-panel) 82%, transparent);
}

.bp-empty-title { font-weight: 700; font-size: 15px; }
.bp-empty-sub { color: var(--bp-muted); font-size: 12.5px; }

/* ------------------------------------------------------------------- modal */

.bp-modal-backdrop {
  position: absolute;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(2, 6, 12, 0.55);
  backdrop-filter: blur(2px);
}

.bp-modal {
  width: min(420px, 100%);
  max-height: 100%;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  border-radius: 14px;
  border: 1px solid var(--bp-border);
  background: var(--bp-panel);
  box-shadow: 0 26px 60px -24px rgba(0, 0, 0, 0.65);
}

.bp-modal-title { font-weight: 700; font-size: 15px; }

.bp-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: var(--bp-muted);
}

.bp-modal-error {
  font-size: 12px;
  color: var(--bp-error);
  word-break: break-word;
}

.bp-modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

/* -------------------------------------------------------------- recycle bin */

.bp-modal.bp-trash-modal {
  width: min(520px, 100%);
}

.bp-trash-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.bp-trash-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 72px;
  max-height: 52vh;
  overflow-y: auto;
  padding-right: 2px;
}

.bp-trash-empty {
  color: var(--bp-muted);
  font-size: 12.5px;
  text-align: center;
  padding: 22px 6px;
  border: 1px dashed var(--bp-border);
  border-radius: 10px;
}

.bp-trash-item {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid var(--bp-border);
  background: var(--bp-elevated);
}

.bp-trash-item-head {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.bp-trash-item-title {
  flex: 1 1 auto;
  min-width: 0;
  font-weight: 700;
  font-size: 12.5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bp-trash-item-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  font-size: 11.5px;
  color: var(--bp-muted);
}

.bp-trash-item-actions {
  display: flex;
  gap: 6px;
}

.bp-trash-foot {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 10px;
  border-top: 1px solid var(--bp-border);
}

.bp-trash-foot-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

/* -------------------------------------------------------------------- inbox */

.bp-modal.bp-inbox-modal {
  width: min(560px, 100%);
}

.bp-inbox-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.bp-inbox-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 72px;
  max-height: 56vh;
  overflow-y: auto;
  padding-right: 2px;
}

.bp-inbox-empty {
  color: var(--bp-muted);
  font-size: 12.5px;
  text-align: center;
  padding: 22px 6px;
  border: 1px dashed var(--bp-border);
  border-radius: 10px;
}

.bp-inbox-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid var(--bp-border);
  background: var(--bp-elevated);
}

.bp-inbox-item-head {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.bp-inbox-item-title {
  flex: 1 1 auto;
  min-width: 0;
  font-weight: 700;
  font-size: 12.5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Project badge on pending items when 「全部项目」 is selected (paper/ink tone). */
.bp-project-badge {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  max-width: 112px;
  padding: 1px 5px;
  border: 1px solid #d6d6d6;
  border-radius: 2px;
  background: #f7f7f7;
  color: var(--ink-2, #626262);
  font: 600 10px/1.35 var(--font-ui);
  letter-spacing: 0.02em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bp-rail-main .bp-project-badge {
  max-width: 82px;
  font-size: 9.5px;
  padding: 0 4px;
}

.bp-inbox-item .bp-pending-card {
  background: var(--bp-panel);
}


/* ---------------------------------------------------------------- settings */

.bp-modal.bp-settings-modal {
  width: min(560px, 100%);
}

.bp-settings-subtitle { font-size: 13.5px; }

.bp-settings-templates {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 10px;
  border-top: 1px solid var(--bp-border);
}

.bp-settings-template-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 40vh;
  overflow-y: auto;
  padding-right: 2px;
}

.bp-template-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid var(--bp-border);
  background: var(--bp-elevated);
}

.bp-template-row-head {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.bp-template-row-head .bp-input { flex: 1 1 auto; min-width: 0; }
.bp-template-row-head .bp-btn { flex: 0 0 auto; }

.bp-template-row .bp-textarea {
  resize: vertical;
  min-height: 56px;
  max-height: 220px;
  font-size: 12px;
}

.bp-settings-modal .bp-detail-model-row .bp-input { font-size: 12.5px; padding: 6px 10px; }
.bp-settings-modal .bp-detail-model-row .bp-variant-select { flex: 0 0 112px; }

.bp-icon-btn:disabled { opacity: 0.5; cursor: not-allowed; }


/* ------------------------------------------------- detail meta / desc / 近况 */

.bp-detail-meta {
  font-size: 11px;
  color: var(--bp-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bp-detail-desc,
.bp-detail-lastnote {
  font-size: 11.5px;
  color: var(--bp-muted);
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 52px;
  overflow-y: auto;
}

.bp-detail-desc {
  color: var(--bp-fg);
  opacity: 0.85;
}

/* ------------------------------------------- pending proposals: ghost cards */

.bp-node.bp-proposal-ghost {
  cursor: pointer;
  border-style: dashed;
  border-color: color-mix(in srgb, var(--bp-muted) 65%, var(--bp-border));
  background: color-mix(in srgb, var(--bp-panel) 60%, transparent);
  opacity: 0.78;
  box-shadow: none;
}

.bp-node.bp-proposal-ghost:hover {
  opacity: 1;
  border-color: color-mix(in srgb, var(--bp-primary) 55%, var(--bp-border));
}

.bp-node.bp-proposal-ghost .bp-node-head { cursor: pointer; }

.bp-proposal-badge {
  flex: 0 0 auto;
  font-size: 10px;
  font-weight: 700;
  line-height: 1.4;
  padding: 1px 6px;
  border-radius: 999px;
  color: var(--bp-muted);
  background: color-mix(in srgb, var(--bp-muted) 16%, transparent);
  border: 1px dashed color-mix(in srgb, var(--bp-muted) 55%, transparent);
  white-space: nowrap;
}

.bp-proposal-label {
  font-size: 10.5px;
  font-family: var(--bp-mono);
  font-weight: 700;
  color: var(--bp-info);
}

.bp-proposal-parent {
  font-size: 10.5px;
  color: var(--bp-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bp-receipt-badge {
  flex: 0 0 auto;
  font-size: 10px;
  font-weight: 700;
  line-height: 1.4;
  padding: 1px 6px;
  border-radius: 999px;
  color: var(--bp-info);
  background: color-mix(in srgb, var(--bp-info) 16%, transparent);
  border: 1px solid color-mix(in srgb, var(--bp-info) 55%, transparent);
  white-space: nowrap;
}

/* ------------------------------------------ detail: pending receipts section */

.bp-detail-receipts.bp-receipts-section {
  flex: 0 0 auto;
  max-height: 42%;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  border-top: none;
  border-bottom: 1px solid var(--bp-border);
  background: color-mix(in srgb, var(--bp-wait) 7%, var(--bp-panel));
}
.bp-detail-receipts .bp-receipts-list { max-height: none; overflow: visible; }
.bp-detail-receipts .bp-receipt-item { background: var(--bp-elevated); }
.bp-detail-receipts-error { color: var(--bp-error); font-size: 12px; line-height: 1.4; }
.bp-node .node-tree-status.is-clickable { cursor: pointer; text-decoration: underline dotted; }

/* ----------------------------------------------- inbox: node receipts section */

.bp-receipts-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 10px;
  border-top: 1px solid var(--bp-border);
}

.bp-inbox-section-title {
  font-size: 12px;
  font-weight: 700;
  color: var(--bp-muted);
}

.bp-receipts-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 40vh;
  overflow-y: auto;
  padding-right: 2px;
}

.bp-receipt-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid var(--bp-border);
  background: var(--bp-elevated);
}

.bp-receipt-tag {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;
  border: 1px solid var(--bp-border);
  color: var(--bp-muted);
  background: color-mix(in srgb, var(--bp-border) 28%, transparent);
}

.bp-receipt-item[data-kind="answer"] .bp-receipt-tag {
  color: var(--bp-info);
  border-color: color-mix(in srgb, var(--bp-info) 55%, transparent);
  background: color-mix(in srgb, var(--bp-info) 14%, transparent);
}

.bp-receipt-item[data-kind="confirm"] .bp-receipt-tag {
  color: var(--bp-muted);
}

.bp-receipt-text {
  font-size: 12.5px;
  color: var(--bp-fg);
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 96px;
  overflow-y: auto;
}

.bp-receipt-actions {
  display: flex;
  align-items: flex-end;
  gap: 6px;
}

.bp-receipt-input {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 30px;
  max-height: 90px;
  resize: vertical;
  font-size: 12.5px;
  padding: 5px 8px;
}

.bp-receipt-actions .bp-btn { flex: 0 0 auto; }

/* 「答」 receipt as a question card: left accent bar + bubble, full text shown */
.bp-receipt-item[data-kind="answer"] {
  border-left: 3px solid color-mix(in srgb, var(--bp-info) 70%, var(--bp-border));
}

.bp-receipt-question {
  padding: 7px 10px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--bp-info) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--bp-info) 30%, var(--bp-border));
  font-size: 13px;
  line-height: 1.5;
  max-height: none;
  overflow: visible;
  white-space: pre-wrap;
  word-break: break-word;
}

.bp-receipt-quick {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.bp-receipt-quick-btn {
  padding: 3px 9px;
  font-size: 12px;
  line-height: 1.35;
  border-radius: 999px;
  color: var(--bp-info);
  border-color: color-mix(in srgb, var(--bp-info) 45%, var(--bp-border));
}

.bp-receipt-quick-btn:hover:not(:disabled) {
  background: color-mix(in srgb, var(--bp-info) 16%, transparent);
}

/* ------------------------------------------------------- project brief modal */

.bp-modal.bp-brief-modal {
  width: min(620px, 100%);
}

.bp-brief-textarea {
  min-height: 180px;
  max-height: 48vh;
  resize: vertical;
  font-size: 12.5px;
  line-height: 1.5;
}

.bp-brief-status {
  font-size: 12px;
  color: var(--bp-muted);
  word-break: break-word;
}

.bp-brief-status[data-kind="ok"] { color: var(--bp-success); }
.bp-brief-status[data-kind="error"] { color: var(--bp-error); }

.bp-new-brief {
  min-height: 44px;
  max-height: 160px;
  resize: vertical;
  font-size: 12.5px;
}

/* ---------------------------------------------------- proposals modal */

.bp-modal.bp-proposals-modal {
  width: min(620px, 100%);
}

.bp-proposals-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 72px;
  max-height: 60vh;
  overflow-y: auto;
  padding-right: 2px;
}

.bp-proposal-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
  border-radius: 10px;
  border: 1px solid var(--bp-border);
  background: var(--bp-elevated);
}

.bp-proposal-head {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.bp-proposal-title {
  flex: 1 1 auto;
  min-width: 0;
  font-weight: 700;
  font-size: 13px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bp-proposal-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.bp-proposal-items {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.bp-proposal-item {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 6px 8px;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, var(--bp-border) 70%, transparent);
  background: color-mix(in srgb, var(--bp-panel) 70%, transparent);
}

.bp-proposal-item-main {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}

.bp-proposal-kind {
  flex: 0 0 auto;
  font-size: 10.5px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 999px;
  color: var(--bp-info);
  background: color-mix(in srgb, var(--bp-info) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--bp-info) 40%, transparent);
}

.bp-proposal-item[data-kind="delete"] .bp-proposal-kind,
.bp-proposal-edit-item[data-kind="delete"] .bp-proposal-kind {
  color: var(--bp-danger);
  background: color-mix(in srgb, var(--bp-danger) 12%, transparent);
  border-color: color-mix(in srgb, var(--bp-danger) 40%, transparent);
}

.bp-proposal-item-name {
  font-size: 12.5px;
  font-weight: 600;
  min-width: 0;
  overflow-wrap: anywhere;
}

.bp-proposal-item-key {
  font-family: var(--bp-mono);
  font-size: 11px;
  color: var(--bp-muted);
}

.bp-proposal-item-sub {
  font-size: 11.5px;
  color: var(--bp-muted);
  overflow-wrap: anywhere;
}

.bp-proposal-editor {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.bp-proposal-editor-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.bp-proposal-hint {
  flex: 1 1 220px;
  min-width: 0;
  font-size: 11.5px;
  color: var(--bp-muted);
}

.bp-proposal-edit-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px;
  border-radius: 8px;
  border: 1px solid var(--bp-border);
  background: color-mix(in srgb, var(--bp-panel) 80%, transparent);
}

.bp-proposal-edit-item .bp-proposal-item-main .bp-btn {
  margin-left: auto;
}

.bp-proposal-edit-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px 8px;
}

.bp-proposal-edit-grid .bp-input {
  font-size: 12px;
  padding: 5px 8px;
  min-width: 0;
}

.bp-proposal-error {
  font-size: 12px;
  color: var(--bp-error);
  white-space: pre-wrap;
  word-break: break-word;
}

.bp-proposal-dirty {
  font-size: 11.5px;
  color: var(--bp-warning);
}

@media (max-width: 520px) {
  .bp-proposal-edit-grid { grid-template-columns: minmax(0, 1fr); }
}

/* --------------------------------------------------------------- narrow UX */

@media (max-width: 640px) {
  .bp-detail {
    position: absolute;
    inset: 0;
    width: auto;
    flex: none;
    z-index: 20;
    border-right: none;
  }
  .bp-brand-title { font-size: 1rem; }
}

/* ====================================================================== */
/* UI rework: original Blueprint light paper/ink look                     */
/* ====================================================================== */

/* ---------------------------------------------------------- project sidebar */
.bp-sidebar {
  flex: 0 0 272px;
  width: 272px;
  max-width: 82%;
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  background: var(--surface, #fff);
  border-right: 1px solid var(--hairline, #e6e6e6);
  color: var(--ink, #171717);
  font-family: var(--font-ui);
  z-index: 14;
}
.bp-root.bp-sidebar-collapsed .bp-sidebar { display: none; }
.bp-sidebar-head {
  position: sticky;
  top: 0;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 10px 10px 14px;
  background: var(--surface, #fff);
  border-bottom: 1px solid var(--hairline, #e6e6e6);
}
.bp-sidebar-title {
  font: 700 13px/1.2 var(--font-ui);
  letter-spacing: 0.08em;
  color: var(--ink, #171717);
}
.bp-sidebar-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 10px 8px;
}
.bp-sidebar-templates-section { border-top: 1px solid var(--hairline, #e6e6e6); margin-top: 6px; }
.bp-sidebar-section-title {
  font-size: 11px;
  font-weight: 700;
  color: var(--ink-3, #707070);
  letter-spacing: 0.06em;
  padding: 0 4px;
}
.bp-sidebar-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
}
.bp-sidebar-open-btn {
  appearance: none;
  -webkit-appearance: none;
  flex: 0 1 auto;
  min-width: 0;
  max-width: 70%;
  padding: 2px 6px;
  border: 1px dashed var(--line, #cfcfcf);
  border-radius: 2px;
  background: transparent;
  color: var(--ink-3, #707070);
  font: 600 10.5px/1.4 var(--font-ui);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
}
.bp-sidebar-open-btn:hover {
  color: var(--ink, #171717);
  border-color: var(--ink, #171717);
  background: var(--chip, #f5f5f5);
}
.bp-open-project-candidates {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 160px;
  overflow-y: auto;
}
.bp-open-project-candidate {
  appearance: none;
  -webkit-appearance: none;
  text-align: left;
  padding: 5px 7px;
  border: 1px solid var(--hairline, #e6e6e6);
  border-radius: 2px;
  background: #fff;
  color: var(--ink, #171717);
  font: 400 11.5px/1.35 var(--font-mono);
  overflow-wrap: anywhere;
  cursor: pointer;
}
.bp-open-project-candidate:hover {
  border-color: var(--ink, #171717);
  background: var(--chip, #f5f5f5);
}
.bp-sidebar-list { display: flex; flex-direction: column; gap: 5px; }
.bp-sidebar-item {
  display: flex;
  align-items: stretch;
  gap: 2px;
  background: var(--surface, #fff);
  border: 1px solid transparent;
  border-radius: 0;
  min-width: 0;
}
.bp-sidebar-item:hover { background: var(--chip, #f5f5f5); }
.bp-sidebar-item.is-active {
  border-color: var(--ink, #171717);
  box-shadow: inset 3px 0 0 var(--ink, #171717);
  background: var(--surface, #fff);
}
.bp-sidebar-item-main {
  appearance: none;
  -webkit-appearance: none;
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 7px 6px 7px 10px;
  border: 0;
  background: transparent;
  color: var(--ink, #171717);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.bp-sidebar-item-name {
  max-width: 100%;
  font: 700 12.5px/1.3 var(--font-ui);
  color: var(--ink, #171717);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bp-sidebar-item-sub {
  max-width: 100%;
  font: 400 10.5px/1.35 var(--font-mono);
  color: var(--ink-3, #707070);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bp-sidebar-item-ops {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 0;
  padding-right: 3px;
  opacity: 0.62;
}
.bp-sidebar-item:hover .bp-sidebar-item-ops,
.bp-template-card:hover .bp-sidebar-item-ops,
.bp-sidebar-item.is-active .bp-sidebar-item-ops { opacity: 1; }
.bp-side-op {
  appearance: none;
  -webkit-appearance: none;
  width: 22px;
  height: 22px;
  padding: 0;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: var(--ink-2, #626262);
  cursor: pointer;
}
.bp-side-op .node-icon { width: 12px; height: 12px; display: block; }
.bp-side-op:hover { background: var(--chip, #f5f5f5); color: var(--ink, #171717); }
.bp-side-op-danger:hover { color: var(--bp-danger, #d64535); }
.bp-side-star.is-on { color: var(--ink, #171717); }
.bp-sidebar-more {
  appearance: none;
  -webkit-appearance: none;
  width: 100%;
  margin-top: 2px;
  padding: 5px 8px;
  border: 1px dashed var(--line-strong, #cfcfcf);
  border-radius: 0;
  background: var(--surface, #fff);
  color: var(--ink-2, #626262);
  font: 500 11.5px/1.3 var(--font-ui);
  cursor: pointer;
}
.bp-sidebar-more:hover { border-color: var(--ink, #171717); color: var(--ink, #171717); }
.bp-sidebar-empty {
  padding: 6px 6px;
  font-size: 11.5px;
  color: var(--ink-3, #707070);
}
.bp-template-card {
  display: flex;
  align-items: stretch;
  gap: 2px;
  border: 1px solid var(--hairline, #e6e6e6);
  border-radius: 0;
  background: var(--surface, #fff);
  min-width: 0;
}
.bp-template-card:hover { border-color: var(--line-strong, #cfcfcf); }
.bp-template-card-main {
  appearance: none;
  -webkit-appearance: none;
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 7px 6px 7px 9px;
  border: 0;
  background: transparent;
  color: var(--ink, #171717);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.bp-template-card-name {
  max-width: 100%;
  font: 700 12px/1.3 var(--font-ui);
  color: var(--ink, #171717);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bp-template-card-sub {
  max-width: 100%;
  font: 400 10.5px/1.35 var(--font-ui);
  color: var(--ink-3, #707070);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bp-template-card.bp-template-add {
  appearance: none;
  -webkit-appearance: none;
  width: 100%;
  align-items: center;
  justify-content: flex-start;
  gap: 5px;
  padding: 7px 9px;
  border-style: dashed;
  border-color: var(--line-strong, #cfcfcf);
  background: var(--surface, #fff);
  color: var(--ink-2, #626262);
  font: 600 12px/1.3 var(--font-ui);
  cursor: pointer;
}
.bp-template-card.bp-template-add:hover { border-color: var(--ink, #171717); color: var(--ink, #171717); }
.bp-template-add-plus { font-size: 13px; line-height: 1; }

/* -------------------------------------------------- floating canvas toolbar */
.bp-float-top {
  position: absolute;
  left: 12px;
  right: 12px;
  top: 12px;
  z-index: 13;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  flex-wrap: wrap;
  max-width: calc(100% - 24px);
  padding: 0;
  border: 0;
  background: transparent;
  pointer-events: none;
}
.bp-float-top > * { pointer-events: auto; }
.bp-banner { font-size: 12px; }
.bp-logo {
  appearance: none;
  -webkit-appearance: none;
  flex: 0 0 auto;
  width: 34px;
  height: 34px;
  padding: 0;
  display: grid;
  place-items: center;
  border: 1px solid var(--ink, #171717);
  border-radius: 2px;
  background: #171717;
  color: #fff;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.12);
}
.bp-logo:hover { background: #000; }
.bp-logo-b { font: 800 17px/1 var(--font-mono); letter-spacing: 0; }
.bp-float-btn {
  appearance: none;
  -webkit-appearance: none;
  flex: 0 0 auto;
  height: 34px;
  padding: 0 10px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid var(--line-strong, #cfcfcf);
  border-radius: 2px;
  background: #fff;
  color: var(--ink, #171717);
  font: 600 12px/1 var(--font-ui);
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
  white-space: nowrap;
}
.bp-float-btn:hover { border-color: var(--ink, #171717); }
.bp-float-top .bp-actions {
  margin-left: 0;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px;
  max-width: 100%;
  padding: 3px;
  background: #fff;
  border: 1px solid #dadada;
  border-radius: 2px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.07);
}
.bp-ic { display: inline-flex; align-items: center; justify-content: center; width: 14px; height: 14px; flex: 0 0 auto; }
.bp-ic .node-icon { display: block; width: 14px; height: 14px; }
.bp-float-top .bp-btn,
.bp-float-top .bp-btn-primary {
  height: 26px;
  padding: 0 7px;
  gap: 5px;
  border: 1px solid transparent;
  border-radius: 2px;
  background: transparent;
  color: var(--ink, #171717);
  font: 500 12px/1 var(--font-ui);
  box-shadow: none;
}
.bp-float-top .bp-btn:hover:not(:disabled) { background: var(--chip, #f5f5f5); border-color: #dadada; }
.bp-float-top .bp-btn:focus-visible { outline: 1px solid var(--ink, #171717); box-shadow: none; }
.bp-float-top .bp-btn:disabled { opacity: 0.38; cursor: default; }
.bp-float-top .bp-live {
  height: 24px;
  margin: 0 3px;
  padding: 0 8px;
  border-radius: 2px;
  border-color: var(--line-strong, #cfcfcf);
  background: #fff;
  color: var(--ink-2, #626262);
  box-shadow: none;
}
.bp-float-top .bp-live[data-live="true"] {
  color: #1E8AA3;
  border-color: color-mix(in srgb, var(--bp-run, #4dbdd6) 65%, #cfcfcf);
}

/* ------------------------------------------------------------- zoom controls */
.bp-zoom {
  right: 12px;
  bottom: 12px;
  z-index: 12;
  gap: 1px;
  padding: 3px;
  border-radius: 2px;
  border: 1px solid #dadada;
  background: #fff;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.07);
}
.bp-zoom-btn {
  border-radius: 2px;
  min-width: 24px;
  height: 24px;
  padding: 0 6px;
  font-size: 13px;
  color: var(--ink, #171717);
}
.bp-zoom-btn:hover { background: var(--chip, #f5f5f5); }
.bp-zoom-fit { font-size: 11.5px; font-weight: 600; border-left: 1px solid var(--hairline, #e6e6e6); margin-left: 2px; }
.bp-zoom-label { min-width: 42px; color: var(--ink, #171717); font-size: 11.5px; cursor: pointer; user-select: none; }

/* --------------------------------------------------------------- confirm rail */
.bp-rail {
  position: absolute;
  left: 12px;
  top: 62px;
  z-index: 11;
  width: 264px;
  max-width: calc(100% - 24px);
  display: flex;
  flex-direction: column;
  background: #fff;
  border: 1px solid #d6d6d6;
  border-radius: 2px;
  box-shadow: 0 3px 12px rgba(0, 0, 0, 0.09);
  color: var(--ink, #171717);
  font-family: var(--font-ui);
}
.bp-rail-head {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 8px 10px 6px;
  border-bottom: 1px solid var(--hairline, #e6e6e6);
}
.bp-rail-title { font-size: 12px; font-weight: 700; color: var(--ink, #171717); white-space: nowrap; }
.bp-rail-confirm { color: var(--ink-2, #626262); font-weight: 600; }
.bp-rail-list { display: flex; flex-direction: column; max-height: 250px; overflow-y: auto; }
.bp-rail-row {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 7px 4px 9px;
  border-bottom: 1px solid #f2f2f2;
  min-width: 0;
}
.bp-rail-row:last-child { border-bottom: 0; }
.bp-rail-box { width: 10px; height: 10px; border: 1px solid var(--ink-2, #626262); flex: 0 0 auto; }
.bp-rail-main {
  appearance: none;
  -webkit-appearance: none;
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 3px 0;
  border: 0;
  background: transparent;
  color: var(--ink, #171717);
  font: 400 12px/1.35 var(--font-ui);
  text-align: left;
  cursor: pointer;
}
.bp-rail-main:hover .bp-rail-label { text-decoration: underline; }
.bp-rail-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bp-rail-arrow { color: var(--ink-3, #707070); flex: 0 0 auto; }
.bp-rail-x {
  appearance: none;
  -webkit-appearance: none;
  flex: 0 0 auto;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: 2px;
  background: transparent;
  color: var(--ink-2, #626262);
  font: 400 15px/1 var(--font-ui);
  cursor: pointer;
}
.bp-rail-x:hover { background: var(--chip, #f5f5f5); color: var(--ink, #171717); }

/* ------------------------------------------------------------- detail panel */
.bp-detail {
  flex: 0 0 380px;
  width: 380px;
  background: #fff;
  border-right: 1px solid var(--hairline, #e6e6e6);
  color: var(--ink, #171717);
}
.bp-detail-head {
  gap: 7px;
  padding: 11px 14px 10px;
  border-bottom: 1px solid var(--hairline, #e6e6e6);
  background: #fff;
}
.bp-detail-titlerow { gap: 6px; }
.bp-detail-num {
  flex: 0 0 auto;
  padding: 3px 5px;
  border: 1px solid var(--ink, #171717);
  font: 700 11px/1 var(--font-mono);
  color: var(--ink, #171717);
  background: #fff;
}
.bp-detail-title {
  font: 700 15px/1.3 var(--font-ui);
  color: var(--ink, #171717);
}
.bp-detail-edit-btn, .bp-detail-close { color: var(--ink-2, #626262); }
.bp-detail-edit-btn .node-icon, .bp-detail-close .node-icon { width: 13px; height: 13px; }
.bp-detail-statusrow {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex-wrap: wrap;
}
.bp-detail-status { font-size: 11.5px; color: var(--ink-2, #626262); }
.bp-detail-statusrow .bp-detail-meta { flex: 1 1 auto; text-align: right; }
.bp-detail-meta { font-size: 11px; color: var(--ink-3, #707070); }
.bp-detail-desc, .bp-detail-lastnote { font-size: 12px; color: var(--ink-2, #626262); max-height: 62px; }
.bp-detail-desc { color: var(--ink, #171717); opacity: 0.9; }
.bp-detail-project { font-size: 10.5px; color: var(--ink-3, #707070); }
.bp-detail-actions { gap: 6px; }
.bp-detail-actions .bp-btn { border-radius: 2px; }
.bp-detail-error { border-radius: 2px; }
.bp-detail-prompt {
  margin: 0;
  padding: 6px 8px;
  border-radius: 2px;
  border: 1px solid var(--hairline, #e6e6e6);
  background: #fafafa;
  color: var(--ink-2, #626262);
  font-size: 12px;
}
.bp-detail-info {
  border: 1px solid var(--hairline, #e6e6e6);
  border-radius: 2px;
  background: #fafafa;
  padding: 5px 8px;
}
.bp-detail-info > summary {
  cursor: pointer;
  font: 600 11.5px/1.4 var(--font-ui);
  color: var(--ink-2, #626262);
  list-style: none;
  user-select: none;
}
.bp-detail-info > summary::-webkit-details-marker { display: none; }
.bp-detail-info > summary::before { content: "▸ "; color: var(--ink-3, #707070); }
.bp-detail-info[open] > summary::before { content: "▾ "; }
.bp-detail-info .bp-detail-prompt { margin-top: 6px; }
.bp-detail-info .bp-detail-model {
  margin-top: 6px;
  padding: 5px 6px;
  border-radius: 2px;
  border: 1px solid var(--hairline, #e6e6e6);
  background: #fff;
}
.bp-detail-edit, .bp-delete-confirm { border-radius: 2px; }
.bp-detail-receipts.bp-receipts-section {
  background: #fffdf5;
  border-bottom: 1px solid var(--hairline, #e6e6e6);
}
.bp-pending { background: #fffdf5; border-bottom: 1px solid var(--hairline, #e6e6e6); }

/* ---------------------------------------------------------------- messages */
.bp-messages {
  background: #fff;
  color: var(--ink, #171717);
  padding: 14px 16px;
  gap: 14px;
}
.bp-msg { max-width: 100%; }
.bp-msg-user { align-self: flex-end; max-width: 92%; }
.bp-bubble {
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: var(--ink, #171717);
  font-size: 13px;
  line-height: 1.6;
}
.bp-msg-user .bp-bubble {
  padding: 7px 10px;
  border: 1px solid var(--hairline, #e6e6e6);
  border-radius: 2px;
  background: #f5f5f5;
}
.bp-msg-other .bp-bubble {
  padding-left: 9px;
  border: 0;
  border-left: 2px solid var(--line-strong, #cfcfcf);
  background: transparent;
  color: var(--ink-2, #626262);
}
.bp-tool { font-size: 11px; color: var(--ink-3, #707070); }
.bp-msg-empty { color: var(--ink-3, #707070); }

/* ---------------------------------------------------------------- composer */
.bp-composer {
  align-items: stretch;
  gap: 8px;
  padding: 10px 12px;
  border-top: 1px solid var(--hairline, #e6e6e6);
  background: #fff;
}
.bp-composer .bp-textarea {
  flex: 1 1 auto;
  min-height: 38px;
  height: 38px;
  max-height: 120px;
  min-width: 0;
  padding: 9px 10px;
  border: 1px solid var(--line-strong, #cfcfcf);
  border-radius: 2px;
  background: #fff;
  color: var(--ink, #171717);
  font-size: 13px;
  line-height: 1.4;
  resize: none;
}
.bp-composer .bp-textarea:focus {
  border-color: var(--ink, #171717);
  box-shadow: none;
}
.bp-composer .bp-send {
  flex: 0 0 auto;
  height: 38px;
  min-width: 76px;
  padding: 0 14px;
  gap: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 2px;
  font: 600 13px/1 var(--font-ui);
}
.bp-composer .bp-send .node-icon { width: 14px; height: 14px; }

/* ----------------------------------------------------------- inputs / modals */
.bp-input, .bp-textarea {
  border: 1px solid var(--line-strong, #cfcfcf);
  border-radius: 2px;
  background: #fff;
  color: var(--ink, #171717);
}
.bp-input:focus, .bp-textarea:focus {
  border-color: var(--ink, #171717);
  box-shadow: none;
}
.bp-btn { border-radius: 2px; background: #fff; color: var(--ink, #171717); border-color: var(--line-strong, #cfcfcf); }
.bp-btn:hover:not(:disabled) { background: var(--chip, #f5f5f5); border-color: var(--ink, #171717); }
.bp-btn-primary { background: #171717; border-color: #171717; color: #fff; }
.bp-btn-primary:hover:not(:disabled) { background: #171717; border-color: #171717; filter: brightness(1.15); }
.bp-modal-backdrop { background: rgba(23, 23, 23, 0.30); backdrop-filter: none; }
.bp-modal {
  border-radius: 2px;
  border: 1px solid #d6d6d6;
  background: #fff;
  color: var(--ink, #171717);
  box-shadow: 0 18px 48px -22px rgba(0, 0, 0, 0.35);
}
.bp-modal-title { color: var(--ink, #171717); }
.bp-field { color: var(--ink-2, #626262); }
.bp-trash-item, .bp-inbox-item, .bp-receipt-item, .bp-proposal-card, .bp-proposal-item,
.bp-template-row, .bp-pending-card, .bp-proposal-edit-item {
  border-radius: 2px;
  border-color: var(--hairline, #e6e6e6);
}
.bp-inbox-empty, .bp-trash-empty { border-radius: 2px; }
.bp-receipt-question { border-radius: 2px; }
.bp-modal.bp-confirm-modal { width: min(430px, 100%); }
.bp-confirm-text { font-size: 12.5px; line-height: 1.55; color: var(--ink, #171717); white-space: pre-wrap; }
.bp-modal.bp-project-modal, .bp-modal.bp-template-modal { width: min(460px, 100%); }

/* ------------------------------------------------- executing = lake blue dots */
.bp-dot[data-status="running"] {
  background: var(--bp-run, #4dbdd6);
  animation: bp-pulse-run 1.5s ease-in-out infinite;
}
@keyframes bp-pulse-run {
  0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--bp-run, #4dbdd6) 60%, transparent); }
  70% { box-shadow: 0 0 0 5px transparent; }
  100% { box-shadow: 0 0 0 0 transparent; }
}
.bp-edge-live { stroke: color-mix(in srgb, var(--bp-run, #4dbdd6) 80%, var(--bp-line, #a6a6a6)); }
.bp-liveout {
  border-top-color: color-mix(in srgb, var(--bp-run, #4dbdd6) 45%, var(--hairline, #e6e6e6));
  background: #f7fcfe;
}
.bp-liveout-title { color: #1e8aa3; }
.bp-liveout-title::before { background: var(--bp-run, #4dbdd6); }
@media (prefers-reduced-motion: reduce) {
  .bp-dot[data-status="running"] { animation: none; }
}

@media (max-width: 760px) {
  .bp-sidebar {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    z-index: 45;
    width: min(280px, 86vw);
    max-width: none;
    box-shadow: 6px 0 22px rgba(0, 0, 0, 0.16);
  }
  .bp-detail { flex-basis: 340px; width: 340px; }
}
${qf}
`;var Lh=1500,Dh=800,vf=20000,yh=["可以，继续","先别做","收到"],zr=200,sb=88,Hh=280,$_=160,Yo=32,Kh=760,v0=0.4,N_=1.8,ef=0.1,M_="bp-view",o_=4,so="orchestrator",Fh=24,Ip="C:\\Users\\hspcadmin",p_={running:"运行中",waiting:"待批准",idle:"空闲",error:"失败",unknown:"未知"},R0="节点正在等待批准或表单答复；再次运行会再发一次任务",e0='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M5 3.5 12 8 5 12.5Z" fill="currentColor"/></svg>',oi='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="4" y="4" width="8" height="8" fill="currentColor"/></svg>';var C0='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>',Yh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 8h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>',na='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 4.5h10M6.5 4.5V2.8h3v1.7M4.5 4.5l.6 8.7h5.8l.6-8.7M7 7v4M9 7v4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square"/></svg>',Jh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2.5 5.5h10M10 3l2.5 2.5L10 8M13.5 10.5h-10M6 8l-2.5 2.5L6 13" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square" stroke-linejoin="miter"/></svg>',Zh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 14V2.5M4 3h8l-2 3 2 3H4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" stroke-linejoin="miter"/></svg>',Qh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 14V2.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"/><path d="M4 3h8l-2 3 2 3H4Z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="miter"/></svg>',mh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 4h4l1.3 1.5H14v7.5H2Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/><path d="M2 6.2h12" fill="none" stroke="currentColor" stroke-width="1.1"/></svg>',jh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="2" y="2.5" width="4" height="11" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="9" y="2.5" width="5" height="4.5" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="9" y="9" width="5" height="4.5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',qh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 9.5 4 3h8l2 6.5V13H2Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/><path d="M2 9.5h3.5l.8 1.7h3.4l.8-1.7H14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/></svg>',Bh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 2.5h9v11h-9Z" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M5.5 5.5h5M5.5 8h5M5.5 10.5h3" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',vh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 2.5h6l2.5 2.5v8.5H4Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/><path d="M10 2.5V5h2.5M6 8h4M6 10.5h4" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',eh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M8 1.8v1.6M8 12.6v1.6M1.8 8h1.6M12.6 8h1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M12.4 3.6l-1.1 1.1M4.7 11.3l-1.1 1.1" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square"/></svg>',G0='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 13l.5-2.7L10.8 3l2.2 2.2-7.3 7.3L3 13ZM9.8 4l2.2 2.2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/></svg>',ok='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 2.2l1.8 3.7 4.1.6-3 2.9.7 4.1L8 11.6l-3.6 1.9.7-4.1-3-2.9 4.1-.6Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="miter"/></svg>',pk='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 2.2l1.8 3.7 4.1.6-3 2.9.7 4.1L8 11.6l-3.6 1.9.7-4.1-3-2.9 4.1-.6Z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="miter"/></svg>',rk='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 13V3M4 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" stroke-linejoin="miter"/></svg>',zb='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>',r_=3,jx=54,b_=8,n_=8,bk=0.035,nk=0.2,ck=650,ak=document.querySelector("#root"),Zb=yx(),ca=!1,Tp=null,w=null,W=null,Y="",Qo=null,qx=null,Bx=!1,pi="",rc=!0,Vb=!1,mo="",xk=5,I_="bp-sidebar-open",X_="bp-rail-dismissed",aa=new Set,d0="",$0="",Rp=null,ri=null,nr=!1,Jn=null,$r=!1,N0=null,Rr=null,vx=!1,xa="",ia="",fa=null,A=new Set,_a=null,ha=null,c_=0,bi=15000,wp=null,M0=0,gp=null,zp=null,ni=0,Qb=[],op=!1,Bp=0,vp=0,io=1,mb=new Map,$p=new Map,Co=null,cp=null,ob=!1,Wp=[],ya=null,ka="",Ta=new Map,l_=0,ir=[],I0="",a_=0,P_=0,Op=[],X0="",Jc=new Map,ex=!1,ga="",z_=null,Wr=[],Oa="",o0=!1,Ar=new Map,go=null,cr=!1,p0=!1,Zp=null,x_="",m=null,Vp=!1,r0=!1,tp=null,i_="",Ha=1500,W_=15000,Tr=null,Zc=Ha,gr=null,Qc=Ha,Ka=!1,Ir="",bc=null,Eo=null,$n=null,fp=!1,Nr=null,ib=null,Ob=null,Sa="",b0=!1,mc=null,Do=null,to=null,Nn=null,f_=0,Lb,ln,jc,l0,rr,qc,Zn,Qn,pb,fb,Bc,vr,Db,ar,Wb,vc,fr,P0,Ea,mn,Hp,z0,Cp,br,Kp,rb,W0,Ep,zo,jb,Lp,_r,V0,Mr=!1,ik=null,Fp,Gp,Cr,Xr,hr,_b,Yp,L0,D0,lr,Np,an,Sp,ec,Aa,qb,y0,wa,Pn,H0,jn,qn,ta,Ao,qo,sa,jo,n0,Ua,c0,wo,dp,nc="",Bb,ua,Ra,Sb,K0,zn,xp,Gr,Or,Ca,Ga,bb,hb,Mp,nb,F0,vb,da,Vo,Y0,Qp,mp,Dp,Eb,ap,_p,Bn,jp,Xo,Sr,kr,pp,a0,Wn,vn,Vn,oa,Ln,$a,Na,Bo,en,cb,ip,xr,Io,qp,Oo,xo,Wo,kb,J0,cc,Jp,yb,eb,Ma,Dn,Tb,Jo,ab,yn,on,x0,Ia,Hb,gb,yo,Kb,pn,Hn,Z0,rn,bn,Kn,vo,hp,Mo,kp,Ap,Xa,ac,Fb,nn,Fo,pr,Fn,eo,Lo,Ko,dr,xc,Yb;function f(o,p){let r=document.createElement("div");if(o)r.className=o;if(p!==void 0)r.textContent=p;return r}function u(o,p){let r=document.createElement("span");if(o)r.className=o;if(p!==void 0)r.textContent=p;return r}function R(o,p){let r=document.createElement("button");return r.type="button",r.className=p,r.textContent=o,r}function up(o,p,r){let b=R("",r);b.innerHTML=`<span class="bp-ic" aria-hidden="true">${o}</span><span class="bp-btn-label"></span>`;let n=b.querySelector(".bp-btn-label");if(n)n.textContent=p;return b}function ci(o,p){let r=o.querySelector(".bp-btn-label");if(r)r.textContent=p;else o.textContent=p}function ao(o,p){let r=document.createElement("label");r.className="bp-field";let b=document.createElement("span");return b.textContent=o,r.append(b,p),r}function fk(){RT(),Zb.onDirectory((o)=>{Tp=o}),Zb.onReady((o)=>{Hx(o,document.documentElement);let p=o.surface==="page";if(document.documentElement.classList.toggle("bp-surface-panel",!p),o.directory!==void 0)Tp=o.directory;if(ca)return;if(ca=!0,_k(),Ck(),Tc(),hn(),tr(),va(),!p)Zb.setHeight(Kh).catch(()=>{return});e(),window.setInterval(()=>{e()},Lh),window.setInterval(()=>{fT()},Dh)})}async function l(o,p,r){let b=await Zb.serviceRequest({method:o,path:p,body:r===void 0?void 0:JSON.stringify(r)}),n=null;if(b.body)try{n=JSON.parse(b.body)}catch{n=null}return{status:b.status,json:n}}function K(o){if(o&&typeof o==="object"){let p=o,r=typeof p.code==="string"?p.code:"",b=typeof p.message==="string"?p.message:"";if(r&&b)return`${r}（${b}）`;if(r)return r;if(b)return b}return String(o)}function D(o,p){if(o&&typeof o.error==="string"&&o.error)return o.detail?`${o.error}：${o.detail}`:o.error;return`HTTP ${p}`}function _k(){let o=document.createElement("style");o.textContent=Bf,document.head.append(o),Lb=f("bp-root");let p=f("bp-top bp-float-top");Wb=R("","bp-logo"),Wb.innerHTML='<span class="bp-logo-b">B</span>',Wb.title="展开 / 收起项目侧栏",Wb.setAttribute("aria-label","展开或收起项目侧栏"),vc=up(mh,"项目列表","bp-float-btn bp-project-toggle"),vc.title="展开 / 收起项目侧栏";let r=f("bp-actions");qc=up(C0,"新建独立节点","bp-btn bp-btn-primary bp-tool"),qc.title="新建独立节点",Fn=up(vh,"项目 brief","bp-btn bp-tool"),Fn.title="编辑项目的目标、成果和规则（写入 .blueprint/项目记忆.md，节点开场会自动带上）",Fn.setAttribute("aria-label","项目 brief"),Zn=up(e0,"全部启动","bp-btn bp-tool"),Zn.title="启动当前可见的全部节点",Qn=up(oi,"全部停止","bp-btn bp-tool"),Qn.title="停止当前可见的全部节点",pb=up(jh,"横排","bp-btn bp-tool"),pb.title="清除手动拖动的位置，恢复自动树形横排布局",pb.setAttribute("aria-label","自动横排布局"),fb=up(na,"回收站 (0)","bp-btn bp-tool"),fb.title="打开回收站",gb=up(Bh,"方案 (0)","bp-btn bp-tool"),gb.title="打开待确认方案（提案节点提出的新建 / 修改 / 删除）",Tb=up(qh,"收件箱 (0)","bp-btn bp-tool"),Tb.title="打开收件箱（待处理的权限/表单与节点收件）",Kn=up(eh,"设置","bp-btn bp-tool"),Kn.title="默认节点类型、默认模型与 prompt 模板",Kn.setAttribute("aria-label","设置"),ln=u("bp-live"),ln.dataset.live="false",jc=u("bp-dot"),jc.dataset.status="idle",l0=u("bp-live-count","0"),ln.append(jc,u("bp-live-label","LIVE"),l0),r.append(qc,Zn,Qn,pb,gb,fb,Tb,Fn,Kn,ln),p.append(Wb,vc,r),rr=f("bp-banner"),rr.hidden=!0;let b=f("bp-body");try{if(localStorage.getItem(I_)==="0")rc=!1}catch{}Lb.classList.toggle("bp-sidebar-collapsed",!rc),Bc=f("bp-sidebar");let n=f("bp-sidebar-head");n.append(u("bp-sidebar-title","项目"));let c=So("bp-icon-btn bp-sidebar-close",zb,"收起项目侧栏","收起项目侧栏");c.addEventListener("click",()=>la(!1)),n.append(c);let a=f("bp-sidebar-section"),x=f("bp-sidebar-section-head");x.append(f("bp-sidebar-section-title","最近"));let h=R("打开已有项目…","bp-sidebar-open-btn");h.title="打开已有项目：输入包含 系统文档\\信息.db 的项目文件夹路径（支持 DSH / 原版 Blueprint 项目）",h.setAttribute("aria-label","打开已有项目"),h.addEventListener("click",Ek),x.append(h),a.append(x),vr=f("bp-sidebar-list"),ar=R("","bp-sidebar-more"),ar.hidden=!0,a.append(vr,ar);let i=f("bp-sidebar-section bp-sidebar-templates-section");i.append(f("bp-sidebar-section-title","模板")),Db=f("bp-sidebar-list"),i.append(Db),Bc.append(n,a,i),Sp=document.createElement("aside"),Sp.className="bp-detail",Sp.hidden=!0;let k=f("bp-detail-head"),g=f("bp-detail-titlerow");Aa=u("bp-detail-num","N?"),qb=document.createElement("h2"),qb.className="bp-detail-title",Ra=So("bp-icon-btn bp-detail-edit-btn",G0,"编辑节点名称与任务描述","编辑节点"),K0=So("bp-icon-btn bp-detail-close",zb,"关闭详情","关闭详情"),g.append(Aa,qb,Ra,K0);let O=f("bp-detail-statusrow");ec=u("bp-dot"),ec.dataset.status="idle",y0=f("bp-detail-status"),Z0=f("bp-detail-meta"),O.append(ec,y0,Z0),rn=f("bp-detail-desc"),rn.hidden=!0,bn=f("bp-detail-lastnote"),bn.hidden=!0,wa=f("bp-detail-project"),Pn=f("bp-detail-error"),Pn.hidden=!0,H0=f("bp-detail-error-text"),jn=R("重试","bp-btn bp-btn-primary bp-sm"),jn.title="清除失败状态并重新发送节点任务",Pn.append(H0,jn),qn=f("bp-detail-prompt");let S=f("bp-detail-model");ta=f("bp-detail-model-text","当前模型：默认模型");let C=f("bp-detail-model-row");Ao=document.createElement("select"),Ao.className="bp-input bp-model-select",Ao.setAttribute("aria-label","切换节点模型"),qo=document.createElement("select"),qo.className="bp-input bp-variant-select",qo.setAttribute("aria-label","切换思考强度"),C.append(Ao,qo),S.append(ta,C);let G=f("bp-detail-model bp-detail-agent");sa=f("bp-detail-model-text",`当前类型：${so}`);let X=f("bp-detail-model-row");jo=document.createElement("select"),jo.className="bp-input bp-model-select",jo.setAttribute("aria-label","切换节点类型（OpenCode agent）"),X.append(jo),G.append(sa,X),n0=f("bp-detail-model bp-detail-parent"),Ua=f("bp-detail-model-text","接在谁后面：无（独立节点）"),c0=f("bp-detail-model-row"),wo=document.createElement("select"),wo.className="bp-input bp-model-select",wo.setAttribute("aria-label","父节点（接在谁后面）"),c0.append(wo),dp=f("bp-detail-edit-error"),dp.hidden=!0,n0.append(Ua,c0,dp),wo.addEventListener("change",()=>{jk()});let P=f("bp-detail-actions");Bb=R("运行","bp-btn bp-btn-primary bp-sm"),ua=R("停止","bp-btn bp-sm"),Sb=R("删除节点","bp-btn bp-btn-danger bp-sm"),P.append(Bb,ua,Sb),zn=f("bp-detail-edit"),zn.hidden=!0,xp=document.createElement("input"),xp.type="text",xp.className="bp-input",xp.maxLength=120,xp.autocomplete="off",xp.setAttribute("aria-label","节点名称"),Gr=document.createElement("textarea"),Gr.className="bp-textarea",Gr.rows=3,Gr.setAttribute("aria-label","任务描述"),Or=f("bp-detail-edit-error"),Or.hidden=!0;let J=f("bp-detail-actions");Ca=R("保存","bp-btn bp-btn-primary bp-sm"),Ga=R("取消","bp-btn bp-sm"),J.append(Ca,Ga),zn.append(ao("名称",xp),ao("任务描述",Gr),Or,J),bb=f("bp-delete-confirm"),bb.hidden=!0;let V=document.createElement("label");V.className="bp-check",hb=document.createElement("input"),hb.type="checkbox",V.append(hb,u("","同时删除 OpenCode 会话")),bb.append(V,f("bp-delete-confirm-hint","节点会进入回收站，可在回收站恢复。"));let y=document.createElement("details");y.className="bp-detail-info";let Z=document.createElement("summary");Z.textContent="节点信息（任务描述 / 模型 / 类型 / 父节点）",y.append(Z,qn,S,G,n0),k.append(g,O,rn,bn,wa,P,Pn,zn,bb,y),nb=f("bp-detail-receipts bp-receipts-section"),nb.hidden=!0,F0=f("bp-inbox-section-title","待它回话 / 待处理"),vb=f("bp-detail-receipts-error"),vb.hidden=!0,da=f("bp-receipts-list"),nb.append(F0,vb,da),Mp=f("bp-pending"),Mp.hidden=!0,ap=f("bp-messages"),Vo=f("bp-liveout"),Vo.hidden=!0;let _o=f("bp-liveout-head");Y0=u("bp-liveout-title","实时输出"),_o.append(Y0),Qp=f("bp-liveout-tools"),Qp.hidden=!0,Dp=document.createElement("details"),Dp.className="bp-liveout-reason",Dp.hidden=!0;let Uo=document.createElement("summary");Uo.textContent="思考过程",Eb=f("bp-liveout-reason-body"),Dp.append(Uo,Eb),mp=f("bp-liveout-text"),Vo.append(_o,Qp,Dp,mp);let ho=f("bp-composer");_p=document.createElement("textarea"),_p.className="bp-textarea",_p.rows=2,_p.placeholder="给这个节点发消息…（Ctrl+Enter 发送）",_p.setAttribute("aria-label","发送给节点的消息"),Bn=up(rk,"发送","bp-btn bp-btn-primary bp-send"),Bn.title="发送（Ctrl+Enter）",ho.append(_p,Bn),Sp.append(k,nb,Mp,ap,Vo,ho),jp=f("bp-canvas-wrap"),Xo=f("bp-canvas"),Sr=f("bp-canvas-inner"),kr=document.createElementNS("http://www.w3.org/2000/svg","svg"),kr.setAttribute("class","bp-edges"),kr.style.display="none",pp=f("bp-nodes"),Sr.append(kr,pp),Xo.append(Sr),fr=f("bp-rail"),fr.hidden=!0;let po=f("bp-rail-head");P0=u("bp-rail-title","待你 0"),Ea=u("bp-rail-title bp-rail-confirm","待确认 0"),po.append(P0,Ea),mn=f("bp-rail-list"),fr.append(po,mn),a0=f("bp-zoom"),Vn=R("+","bp-zoom-btn"),Vn.title="放大",Vn.setAttribute("aria-label","放大画布"),vn=u("bp-zoom-label","100%"),vn.title="双击适应画布",Wn=R("−","bp-zoom-btn"),Wn.title="缩小",Wn.setAttribute("aria-label","缩小画布"),oa=R("适应","bp-zoom-btn bp-zoom-fit"),oa.title="缩放到能看全所有节点（已能看全时重置 100%）",a0.append(Vn,vn,Wn,oa),Ln=f("bp-empty"),Ln.hidden=!0;let $o=f("bp-empty-card"),H=R("新建独立节点","bp-btn bp-btn-primary");$a=f("bp-empty-title","画布还是空的"),Na=f("bp-empty-sub","新建一个节点，把一句话交给一个 agent，让它开始工作。"),$o.append($a,Na,H),Ln.append($o),jp.append(Xo,p,fr,a0,Ln),b.append(Bc,Sp,jp),Bo=f("bp-modal-backdrop"),Bo.hidden=!0;let Q=f("bp-modal");Q.setAttribute("role","dialog"),Q.setAttribute("aria-modal","true"),en=f("bp-modal-title","新建节点"),en.id="bp-modal-title",cb=f("bp-modal-parent-hint"),cb.hidden=!0,ip=document.createElement("input"),ip.type="text",ip.className="bp-input",ip.placeholder="例如：调研登录流程",ip.maxLength=120,ip.autocomplete="off",xr=document.createElement("textarea"),xr.className="bp-textarea",xr.rows=4,xr.placeholder="节点启动时会把这个任务描述发给 agent…",Io=document.createElement("select"),Io.className="bp-input",Io.setAttribute("aria-label","项目目录"),Io.title="节点所属的项目目录（OpenCode 会话将在此目录打开）",pr=document.createElement("textarea"),pr.className="bp-textarea bp-new-brief",pr.rows=2,pr.maxLength=vf,pr.placeholder="可选：项目的目标、要交付的成果和规则。仅当所选目录还没有项目记忆时写入，已有内容不会被覆盖。",pr.setAttribute("aria-label","项目目标 / 规则（brief，可选）"),qp=document.createElement("select"),qp.className="bp-input",Fo=document.createElement("select"),Fo.className="bp-input",Fo.setAttribute("aria-label","prompt 模板"),Oo=document.createElement("select"),Oo.className="bp-input",Oo.setAttribute("aria-label","节点类型（OpenCode agent）"),xo=document.createElement("select"),xo.className="bp-input",xo.setAttribute("aria-label","模型"),Wo=document.createElement("select"),Wo.className="bp-input",Wo.setAttribute("aria-label","思考强度"),Wo.disabled=!0,kb=f("bp-modal-error"),kb.hidden=!0;let U=f("bp-modal-actions");J0=R("取消","bp-btn"),cc=R("创建","bp-btn bp-btn-primary"),U.append(J0,cc),Q.append(en,cb,ao("名称",ip),ao("模板",Fo),ao("任务描述",xr),ao("项目目录",Io),ao("项目目标 / 规则（brief，可选）",pr),ao("父节点",qp),ao("节点类型",Oo),ao("模型",xo),ao("思考强度",Wo),kb,U),Bo.append(Q),Jp=f("bp-modal-backdrop"),Jp.hidden=!0;let s=f("bp-modal bp-trash-modal");s.setAttribute("role","dialog"),s.setAttribute("aria-modal","true");let uo=f("bp-trash-head");uo.append(f("bp-modal-title","回收站")),Dn=R("×","bp-icon-btn"),Dn.title="关闭回收站",Dn.setAttribute("aria-label","关闭回收站"),uo.append(Dn),yb=f("bp-trash-list");let Up=f("bp-trash-foot"),Ro=f("bp-trash-foot-row"),yr=document.createElement("label");yr.className="bp-check",eb=document.createElement("input"),eb.type="checkbox",yr.append(eb,u("","同时删除 OpenCode 会话")),Ma=R("清空回收站","bp-btn bp-btn-danger bp-sm"),Ro.append(yr,Ma),Up.append(Ro,f("bp-delete-confirm-hint","「彻底删除」和「清空回收站」会遵循这个勾选项；「恢复」不受影响。")),s.append(uo,yb,Up),Jp.append(s),Jo=f("bp-modal-backdrop"),Jo.hidden=!0;let np=f("bp-modal bp-inbox-modal");np.setAttribute("role","dialog"),np.setAttribute("aria-modal","true");let fo=f("bp-inbox-head");fo.append(f("bp-modal-title","收件箱")),yn=R("×","bp-icon-btn"),yn.title="关闭收件箱",yn.setAttribute("aria-label","关闭收件箱"),fo.append(yn),on=f("bp-modal-error"),on.hidden=!0,ab=f("bp-inbox-list"),x0=f("bp-receipts-section"),Ia=f("bp-inbox-section-title","节点收件（0）"),Hb=f("bp-receipts-list"),x0.append(Ia,Hb),np.append(fo,on,ab,x0),Jo.append(np),yo=f("bp-modal-backdrop"),yo.hidden=!0;let Xp=f("bp-modal bp-proposals-modal");Xp.setAttribute("role","dialog"),Xp.setAttribute("aria-modal","true");let j=f("bp-inbox-head");j.append(f("bp-modal-title","待确认方案")),Hn=R("×","bp-icon-btn"),Hn.title="关闭待确认方案",Hn.setAttribute("aria-label","关闭待确认方案"),j.append(Hn),pn=f("bp-modal-error"),pn.hidden=!0,Kb=f("bp-proposals-list"),Xp.append(j,pn,Kb),yo.append(Xp),vo=f("bp-modal-backdrop"),vo.hidden=!0;let lp=f("bp-modal bp-settings-modal");lp.setAttribute("role","dialog"),lp.setAttribute("aria-modal","true");let L=f("bp-trash-head");L.append(f("bp-modal-title","设置")),Fb=R("×","bp-icon-btn"),Fb.title="关闭设置",Fb.setAttribute("aria-label","关闭设置"),L.append(Fb),hp=document.createElement("select"),hp.className="bp-input",hp.setAttribute("aria-label","默认节点类型（OpenCode agent）"),Mo=document.createElement("select"),Mo.className="bp-input bp-model-select",Mo.setAttribute("aria-label","默认模型"),kp=document.createElement("select"),kp.className="bp-input bp-variant-select",kp.setAttribute("aria-label","默认思考强度"),kp.disabled=!0;let bo=f("bp-detail-model-row");bo.append(Mo,kp);let v=f("bp-settings-templates"),sr=f("bp-trash-head");sr.append(f("bp-modal-title bp-settings-subtitle","Prompt 模板")),Xa=R("+ 添加模板","bp-btn bp-sm"),sr.append(Xa),Ap=f("bp-settings-template-list"),v.append(sr,f("bp-delete-confirm-hint","新建节点时可选用模板，把内容填入「任务描述」后再修改。名称最多 80 字，最多 20 条。"),Ap),nn=f("bp-modal-error"),nn.hidden=!0;let Ub=f("bp-modal-actions");ac=R("保存","bp-btn bp-btn-primary"),Ub.append(ac),lp.append(L,ao("默认节点类型",hp),ao("默认模型",bo),v,nn,Ub),vo.append(lp),eo=f("bp-modal-backdrop"),eo.hidden=!0;let Hr=f("bp-modal bp-brief-modal");Hr.setAttribute("role","dialog"),Hr.setAttribute("aria-modal","true");let Kr=f("bp-trash-head");Kr.append(f("bp-modal-title","项目 brief（项目记忆）")),Yb=R("×","bp-icon-btn"),Yb.title="关闭项目 brief",Yb.setAttribute("aria-label","关闭项目 brief"),Kr.append(Yb),Lo=document.createElement("select"),Lo.className="bp-input",Lo.setAttribute("aria-label","选择项目"),Ko=document.createElement("textarea"),Ko.className="bp-textarea bp-brief-textarea",Ko.rows=10,Ko.maxLength=vf,Ko.placeholder=`写这个项目的目标、要交付的成果、必须遵守的规则…
每个节点第一次启动的【开场】会自动带上这份内容。`,Ko.setAttribute("aria-label","项目 brief 内容"),dr=f("bp-brief-status"),dr.hidden=!0;let gn=f("bp-modal-actions");xc=R("保存","bp-btn bp-btn-primary"),gn.append(xc),Hr.append(Kr,ao("项目",Lo),f("bp-delete-confirm-hint","每个节点第一次启动的【开场】会自动带上这份目标、成果和规则；内容保存在所选目录的 .blueprint/项目记忆.md。"),ao("项目 brief 内容",Ko),dr,gn),eo.append(Hr),Hp=f("bp-modal-backdrop"),Hp.hidden=!0;let Fr=f("bp-modal bp-project-modal");Fr.setAttribute("role","dialog"),Fr.setAttribute("aria-modal","true");let Yr=f("bp-trash-head");z0=f("bp-modal-title","编辑项目"),W0=So("bp-icon-btn",zb,"关闭","关闭编辑项目"),Yr.append(z0,W0),Cp=document.createElement("input"),Cp.type="text",Cp.className="bp-input",Cp.maxLength=80,Cp.autocomplete="off",Cp.placeholder="显示名称（留空则用目录名）",br=document.createElement("textarea"),br.className="bp-textarea",br.rows=3,br.maxLength=200,br.placeholder="项目简介 / 备注（可选，最多 200 字）",Kp=f("bp-modal-error"),Kp.hidden=!0;let Jr=f("bp-modal-actions");rb=R("保存","bp-btn bp-btn-primary"),Jr.append(rb),Fr.append(Yr,ao("显示名称",Cp),ao("描述",br),Kp,Jr),Hp.append(Fr),Ep=f("bp-modal-backdrop"),Ep.hidden=!0;let Zr=f("bp-modal bp-project-modal");Zr.setAttribute("role","dialog"),Zr.setAttribute("aria-modal","true");let ub=f("bp-trash-head");ub.append(f("bp-modal-title","打开已有项目")),V0=So("bp-icon-btn",zb,"关闭","关闭打开项目"),ub.append(V0),zo=document.createElement("input"),zo.type="text",zo.className="bp-input",zo.maxLength=500,zo.autocomplete="off",zo.spellcheck=!1,zo.placeholder="项目文件夹绝对路径（例如 D:\\…\\projects\\Blueprint Flow V2）",zo.setAttribute("aria-label","项目文件夹路径"),Lp=f("bp-open-project-candidates"),Lp.hidden=!0,jb=f("bp-modal-error"),jb.hidden=!0;let On=f("bp-modal-actions");_r=R("打开","bp-btn bp-btn-primary"),On.append(_r),Zr.append(ub,ao("项目文件夹路径",zo),f("bp-delete-confirm-hint","选择包含 系统文档\\信息.db 的项目根目录（DSH / 原版 Blueprint 项目也可直接打开）。打开只登记项目，不会自动启动会话或改动已有节点数据。"),Lp,jb,On),Ep.append(Zr),Fp=f("bp-modal-backdrop"),Fp.hidden=!0;let Ur=f("bp-modal bp-template-modal");Ur.setAttribute("role","dialog"),Ur.setAttribute("aria-modal","true");let Sn=f("bp-trash-head");Sn.append(f("bp-modal-title","新建模板")),_b=So("bp-icon-btn",zb,"关闭","关闭新建模板"),Sn.append(_b),Gp=document.createElement("input"),Gp.type="text",Gp.className="bp-input",Gp.maxLength=80,Gp.autocomplete="off",Gp.placeholder="模板名称",Cr=document.createElement("textarea"),Cr.className="bp-textarea",Cr.rows=5,Cr.placeholder="模板内容：新建节点选中后会原样填入「任务描述」，仍可修改",Xr=f("bp-modal-error"),Xr.hidden=!0;let Qr=f("bp-modal-actions");hr=R("保存","bp-btn bp-btn-primary"),Qr.append(hr),Ur.append(Sn,ao("模板名称",Gp),ao("模板内容",Cr),Xr,Qr),Fp.append(Ur),Yp=f("bp-modal-backdrop"),Yp.hidden=!0;let mr=f("bp-modal bp-confirm-modal");mr.setAttribute("role","dialog"),mr.setAttribute("aria-modal","true");let En=f("bp-trash-head");L0=f("bp-modal-title","确认"),an=So("bp-icon-btn",zb,"关闭","取消"),En.append(L0,an),D0=f("bp-confirm-text"),lr=f("bp-modal-error"),lr.hidden=!0;let Rb=f("bp-modal-actions");Np=R("确认","bp-btn bp-btn-danger"),Rb.append(Np),mr.append(En,D0,lr,Rb),Yp.append(mr),Lb.append(rr,b,Bo,Jp,Jo,yo,vo,eo,Hp,Ep,Fp,Yp),ak.replaceChildren(Lb),hk(H),xn()}function hk(o){qc.addEventListener("click",()=>ra()),o.addEventListener("click",()=>ra()),Wb.addEventListener("click",()=>la(!rc)),vc.addEventListener("click",()=>la(!rc)),ar.addEventListener("click",()=>{Vb=!Vb,mo="",bp()}),Zn.addEventListener("click",()=>void w_("start-all")),Qn.addEventListener("click",()=>void w_("stop-all")),pb.addEventListener("click",()=>void kT()),W0.addEventListener("click",Mn),rb.addEventListener("click",()=>void i0()),Hp.addEventListener("mousedown",(p)=>{if(p.target===Hp&&!A.has("project-meta"))Mn()}),Cp.addEventListener("keydown",(p)=>{if(p.key==="Enter")p.preventDefault(),i0();else if(p.key==="Escape")p.preventDefault(),Mn()}),br.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),i0();else if(p.key==="Escape")p.preventDefault(),Mn()}),V0.addEventListener("click",()=>Yc()),_r.addEventListener("click",()=>void h_()),Ep.addEventListener("mousedown",(p)=>{if(p.target===Ep&&!Mr)Yc()}),zo.addEventListener("keydown",(p)=>{if(p.key==="Enter")p.preventDefault(),h_();else if(p.key==="Escape")p.preventDefault(),Yc()}),_b.addEventListener("click",In),Fp.addEventListener("mousedown",(p)=>{if(p.target===Fp&&!nr)In()}),hr.addEventListener("click",()=>void f0()),Gp.addEventListener("keydown",(p)=>{if(p.key==="Enter")p.preventDefault(),f0();else if(p.key==="Escape")p.preventDefault(),In()}),Cr.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),f0();else if(p.key==="Escape")p.preventDefault(),In()}),an.addEventListener("click",_0),Yp.addEventListener("mousedown",(p)=>{if(p.target===Yp&&!$r)_0()}),Np.addEventListener("click",()=>void Uk()),K0.addEventListener("click",()=>ic()),Bb.addEventListener("click",()=>{if(W)Xn(W,"run")}),jn.addEventListener("click",()=>{if(W)Xn(W,"run")}),ua.addEventListener("click",()=>{if(W)Xn(W,"stop")}),Ra.addEventListener("click",OT),Ca.addEventListener("click",()=>void O0()),Ga.addEventListener("click",g0),xp.addEventListener("keydown",(p)=>{if(p.key==="Enter")p.preventDefault(),O0();else if(p.key==="Escape")p.preventDefault(),g0()}),Gr.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),O0();else if(p.key==="Escape")p.preventDefault(),g0()}),Sb.addEventListener("click",gT),hb.addEventListener("change",()=>TT()),fb.addEventListener("click",ET),Dn.addEventListener("click",S0),Ma.addEventListener("click",()=>void sT()),Jp.addEventListener("mousedown",(p)=>{if(p.target===Jp)S0()}),Tb.addEventListener("click",q0),yn.addEventListener("click",E0),Jo.addEventListener("mousedown",(p)=>{if(p.target===Jo)E0()}),gb.addEventListener("click",s_),Hn.addEventListener("click",w0),yo.addEventListener("mousedown",(p)=>{if(p.target===yo)w0()}),Bn.addEventListener("click",()=>void t_()),_p.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),t_()}),pp.addEventListener("click",(p)=>{if(ob){ob=!1,p.stopPropagation();return}let r=p.target;if(!r)return;if(r.closest("[data-proposal-id]")&&!r.closest("[data-node-id]")){s_();return}let c=r.closest("[data-node-id]")?.dataset.nodeId;if(!c)return;let a=r.closest("[data-action]");if(a){let x=a.dataset.action,h=w?.nodes.find((i)=>i.id===c);if(x==="run")Xn(c,"run");else if(x==="stop")Xn(c,"stop");else if(x==="flag")qk(c);else if(x==="delete")S1(c,!1);else if(x==="switch-agent")e_(c,a);else if(x==="versions")nT(c);else if(x==="add-child")ra({parentId:c,directory:h?.directory??null});return}Va(c)}),pp.addEventListener("keydown",(p)=>{if(p.key!=="Enter"&&p.key!==" ")return;let r=p.target;if(!r||r.closest("[data-action]"))return;let n=r.closest("[data-node-id]")?.dataset.nodeId;if(!n)return;p.preventDefault(),Va(n)}),Xo.addEventListener("click",(p)=>{if(ob){ob=!1;return}if(p.target===Xo||p.target===Sr||p.target===pp)ic()}),Gk(),Wn.addEventListener("click",()=>{let p=Xo.getBoundingClientRect();h0(io-ef,p.width/2,p.height/2)}),Vn.addEventListener("click",()=>{let p=Xo.getBoundingClientRect();h0(io+ef,p.width/2,p.height/2)}),oa.addEventListener("click",()=>Pa()),vn.addEventListener("dblclick",()=>Pa()),window.addEventListener("resize",()=>w1()),Xo.addEventListener("wheel",(p)=>{p.preventDefault();let r=Xo.getBoundingClientRect();h0(io*(p.deltaY>0?0.9:1.1),p.clientX-r.left,p.clientY-r.top)},{passive:!1}),Ao.addEventListener("change",()=>{Z_(""),g_()}),qo.addEventListener("change",()=>void g_()),jo.addEventListener("change",()=>void Yk()),xo.addEventListener("change",()=>{Ab={key:xo.value,variant:""},J_("")}),Wo.addEventListener("change",()=>{Ab={key:xo.value,variant:Wo.value}}),Oo.addEventListener("change",()=>{fc=Oo.value}),Fo.addEventListener("change",B0),J0.addEventListener("click",ba),cc.addEventListener("click",()=>void u0()),Bo.addEventListener("mousedown",(p)=>{if(p.target===Bo)ba()}),Kn.addEventListener("click",()=>void l1()),Fb.addEventListener("click",t0),ac.addEventListener("click",()=>void FT()),Xa.addEventListener("click",yT),Mo.addEventListener("change",()=>N1()),vo.addEventListener("mousedown",(p)=>{if(p.target===vo)t0()}),Fn.addEventListener("click",()=>void ZT()),Yb.addEventListener("click",s0),xc.addEventListener("click",()=>void mT()),Lo.addEventListener("change",()=>void QT(Lo.value)),Ko.addEventListener("input",()=>{bc=Ko.value,yp(null)}),eo.addEventListener("mousedown",(p)=>{if(p.target===eo)s0()}),ip.addEventListener("keydown",(p)=>{if(p.key==="Enter")p.preventDefault(),u0()}),xr.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),u0()}),document.addEventListener("keydown",(p)=>{if(p.key==="Escape"&&!Bo.hidden)p.preventDefault(),ba();else if(p.key==="Escape"&&!Jp.hidden)p.preventDefault(),S0();else if(p.key==="Escape"&&!Jo.hidden)p.preventDefault(),E0();else if(p.key==="Escape"&&!yo.hidden)p.preventDefault(),w0();else if(p.key==="Escape"&&!vo.hidden)p.preventDefault(),t0();else if(p.key==="Escape"&&!eo.hidden)p.preventDefault(),s0();else if(p.key==="Escape"&&!Hp.hidden){if(p.preventDefault(),!A.has("project-meta"))Mn()}else if(p.key==="Escape"&&!Ep.hidden){if(p.preventDefault(),!Mr)Yc()}else if(p.key==="Escape"&&!Fp.hidden){if(p.preventDefault(),!nr)In()}else if(p.key==="Escape"&&!Yp.hidden){if(p.preventDefault(),!$r)_0()}})}function Q0(){let o=_a??ha?.text??null,p=_a?"error":ha?.kind??"error";if(!o){rr.hidden=!0,rr.textContent="",delete rr.dataset.kind;return}rr.hidden=!1,rr.textContent=o,rr.dataset.kind=p}function oc(o){if(_a===o)return;_a=o,Q0()}function $(o,p="error",r=6000){ha={text:o,kind:p},Q0(),window.clearTimeout(c_),c_=window.setTimeout(()=>{ha=null,Q0()},r)}async function e(){if(!ca||vx)return;vx=!0;try{let o;try{o=await l("GET","/state")}catch(p){oc(`服务不可用：${K(p)}`);return}if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.nodes))oc(null),Go({nodes:o.json.nodes,liveCount:typeof o.json.liveCount==="number"?o.json.liveCount:0,...typeof o.json.trashCount==="number"?{trashCount:o.json.trashCount}:{},...typeof o.json.inboxCount==="number"?{inboxCount:o.json.inboxCount}:{},...typeof o.json.receiptCount==="number"?{receiptCount:o.json.receiptCount}:{}});else{let p=o.json??{};if(oc(`读取状态失败：${D(p,o.status)}`),Array.isArray(p.nodes))Go({nodes:p.nodes,liveCount:typeof p.liveCount==="number"?p.liveCount:0,...typeof(o.json??{}).trashCount==="number"?{trashCount:o.json.trashCount}:{},...typeof(o.json??{}).inboxCount==="number"?{inboxCount:o.json.inboxCount}:{},...typeof(o.json??{}).receiptCount==="number"?{receiptCount:o.json.receiptCount}:{}})}if(W){await Ja(W);let p=w?.nodes.find((r)=>r.id===W);if(p&&(p.pendingCount??0)>0)await a1(W);else cT();await R1()}kn(),qa(),tr(!0)}finally{vx=!1}}function Go(o){if(w=o,l0.textContent=String(o.liveCount),ln.dataset.live=o.liveCount>0?"true":"false",jc.dataset.status=o.liveCount>0?"running":"idle",typeof o.trashCount==="number")ni=o.trashCount,E1();if(typeof o.inboxCount==="number")l_=o.inboxCount;if(typeof o.receiptCount==="number")P_=o.receiptCount;Za(),bp();let p=kc();if(Do&&!p.some((b)=>b.id===Do.nodeId))Pr();if(to&&!p.some((b)=>b.id===to.nodeId))Da(!0);if(W&&!o.nodes.some((b)=>b.id===W))ic();else if(W&&!p.some((b)=>b.id===W))ic();let r=p.length>0;if(Ln.hidden=r,pp.hidden=!r,kr.style.display=r?"":"none",Y)$a.textContent="该项目暂无节点",Na.textContent="当前项目过滤后没有节点；切换到「全部项目」查看全部，或把新节点建到该项目。";else $a.textContent="画布还是空的",Na.textContent="新建一个节点，把一句话交给一个 agent，让它开始工作。";fi(p),rp(),B(),Tn()}function kc(){let o=w?.nodes??[];if(!Y)return o;return o.filter((p)=>(p.directory??Ip)===Y)}function la(o){if(rc=o,Lb)Lb.classList.toggle("bp-sidebar-collapsed",!o);try{localStorage.setItem(I_,o?"1":"0")}catch{}mo="",bp()}function ai(o){return(o.displayName||o.name||wr(o.directory)).trim()}function kk(o){let p=(o.description??"").trim();if(p)return p;return o.directory}function Tk(){let o=Array.isArray(Qo)?[...Qo]:[];if(Tp&&!o.some((p)=>p.directory===Tp))o.push({directory:Tp,name:wr(Tp),displayName:wr(Tp),description:"",starred:!1,nodeCount:0});return o}function __(o){if(Y=o,pi="",mo="",Qa(),w)Go(w);else bp();if(kn(),o)l("PATCH","/projects",{directory:o,touch:!0}).then(()=>tr(!0)).catch(()=>{return});if(typeof window.matchMedia==="function"&&window.matchMedia("(max-width: 760px)").matches)la(!1)}function gk(o){let p=String(o??"").split(/\r?\n/).map((r)=>r.trim()).find(Boolean)??"";return p.length>48?`${p.slice(0,48)}…`:p||"（空模板）"}function bp(){if(!vr||!Bc)return;let o=Tk();if(Y&&!o.some((k)=>k.directory===Y))Y="";let p=Eo?.templates??[],r=(w?.nodes??[]).length,b=JSON.stringify([o,Tp,Y,Vb,p,r]);if(b===mo)return;mo=b,vr.replaceChildren();let n=f("bp-sidebar-item bp-sidebar-all"+(Y===""?" is-active":"")),c=R("","bp-sidebar-item-main");c.append(u("bp-sidebar-item-name","全部项目"));let a=(w?.nodes??[]).length;c.append(u("bp-sidebar-item-sub",`${a} 个节点`)),c.addEventListener("click",()=>__("")),n.append(c);let x=xk,h=Vb?o:o.slice(0,x);if(o.length>0)vr.append(n);else vr.append(n);for(let k of h){let g=ai(k),O=f("bp-sidebar-item"+(Y===k.directory?" is-active":""));O.title=k.directory;let S=R("","bp-sidebar-item-main"),C=u("bp-sidebar-item-name",g),G=u("bp-sidebar-item-sub",`${kk(k)}${k.nodeCount>0?` · ${k.nodeCount}`:""}`);S.append(C,G),S.addEventListener("click",()=>__(k.directory));let X=f("bp-sidebar-item-ops"),P=So("bp-side-op",G0,`编辑项目「${g}」`,`编辑项目 ${g}`);P.addEventListener("click",(Z)=>{Z.stopPropagation(),Ok(k)});let J=k.starred===!0,V=So("bp-side-op bp-side-star"+(J?" is-on":""),J?pk:ok,J?`取消星标「${g}」`:`给「${g}」加星标`,J?"取消星标":"设为星标");V.setAttribute("aria-pressed",J?"true":"false"),V.addEventListener("click",(Z)=>{Z.stopPropagation(),Sk(k)});let y=So("bp-side-op bp-side-op-danger",na,`删除项目「${g}」`,`删除项目 ${g}`);y.addEventListener("click",(Z)=>{Z.stopPropagation(),wk(k)}),X.append(P,V,y),O.append(S,X),vr.append(O)}if(o.length>x)ar.hidden=!1,ar.textContent=Vb?"收起":`还有 ${o.length-x} 个`,ar.title=Vb?"收起项目列表":`展开其余 ${o.length-x} 个项目`;else ar.hidden=!0,ar.textContent="";Db.replaceChildren();let i=R("","bp-template-card bp-template-add");if(i.innerHTML='<span class="bp-template-add-plus">＋</span><span>新建模板</span>',i.title="新建一个 prompt 模板（保存在设置里）",i.addEventListener("click",tk),Db.append(i),p.length===0)Db.append(f("bp-sidebar-empty","还没有模板"));else p.forEach((k,g)=>{let O=f("bp-template-card"),S=R("","bp-template-card-main");S.append(u("bp-template-card-name",k.name),u("bp-template-card-sub",gk(k.prompt))),S.title=`${k.name}
— 点击用这个模板新建独立节点`,S.addEventListener("click",()=>{ra({directory:Y||null,templateIndex:g})});let C=f("bp-sidebar-item-ops"),G=So("bp-side-op",G0,`编辑模板「${k.name}」（打开设置）`,`编辑模板 ${k.name}`);G.addEventListener("click",(P)=>{P.stopPropagation(),l1()});let X=So("bp-side-op bp-side-op-danger",na,`删除模板「${k.name}」`,`删除模板 ${k.name}`);X.addEventListener("click",(P)=>{P.stopPropagation(),sk(g,k.name)}),C.append(G,X),O.append(S,C),Db.append(O)})}function Ok(o){$0=o.directory,Rp=null,z0.textContent=`编辑项目 · ${o.name}`,Cp.value=o.displayName&&o.displayName!==o.name?o.displayName:o.displayName||o.name,br.value=o.description??"",Kp.hidden=!0,Kp.textContent="",Hp.hidden=!1,window.setTimeout(()=>Cp.focus(),0)}function Mn(){if(A.has("project-meta"))return;Hp.hidden=!0,Rp=null,Kp.hidden=!0}async function i0(){if(A.has("project-meta")||!$0)return;let o=Cp.value.trim(),p=br.value.trim();if(o.length>80)Rp="显示名称不能超过 80 字";else if(p.length>200)Rp="描述不能超过 200 字";else Rp=null;if(Rp){Kp.textContent=Rp,Kp.hidden=!1;return}let r=$0;A.add("project-meta"),rb.disabled=!0,rb.textContent="保存中…";try{let b=await l("PATCH","/projects",{directory:r,displayName:o||null,description:p||null});if(b.status>=200&&b.status<300){A.delete("project-meta"),Hp.hidden=!0,await tr(!0),mo="",bp(),$("项目信息已保存","ok",3000);return}Rp=`保存失败：${D(b.json??{},b.status)}`}catch(b){Rp=`保存失败：${K(b)}`}finally{A.delete("project-meta"),rb.disabled=!1,rb.textContent="保存"}Kp.textContent=Rp??"",Kp.hidden=!Rp}async function Sk(o){let p=o.starred!==!0;try{let r=await l("PATCH","/projects",{directory:o.directory,starred:p});if(r.status>=200&&r.status<300)await tr(!0),mo="",bp();else $(`星标失败：${D(r.json??{},r.status)}`,"error")}catch(r){$(`星标失败：${K(r)}`,"error")}}function er(o){if(ik=o,!jb)return;jb.textContent=o??"",jb.hidden=!o}function Ek(){Mr=!1,er(null),zo.value="",Lp.hidden=!0,Lp.replaceChildren(),_r.disabled=!1,_r.textContent="打开",Ep.hidden=!1,window.setTimeout(()=>zo.focus(),0),Ak()}function Yc(){if(Mr)return;Ep.hidden=!0,er(null)}async function Ak(){try{let o=await l("GET","/projects/dsh");if(!Ep||Ep.hidden)return;let p=o.status>=200&&o.status<300&&Array.isArray(o.json?.candidates)?o.json.candidates:[];if(Lp.replaceChildren(),p.length===0){Lp.hidden=!0;return}Lp.hidden=!1,Lp.append(f("bp-delete-confirm-hint","在 DSH 项目存储里找到的项目（点击填入路径）："));for(let r of p){let b=typeof r.directory==="string"?r.directory:"";if(!b)continue;let n=typeof r.name==="string"&&r.name?r.name:wr(b),c=R(`${n} — ${b}`,"bp-open-project-candidate");c.title=r.registered===!0?`已登记的项目：${b}`:`填入路径：${b}`,c.addEventListener("click",()=>{zo.value=b,zo.focus()}),Lp.append(c)}}catch{}}async function h_(){if(Mr)return;let o=zo.value.trim();if(!o){er("请输入项目文件夹路径");return}Mr=!0,_r.disabled=!0,_r.textContent="打开中…",er(null);try{let p=await l("POST","/projects/open",{directory:o});if(p.status>=200&&p.status<300&&p.json?.ok===!0&&p.json?.project){let r=p.json.project;if(await tr(!0),Y=Array.isArray(Qo)&&Qo.some((n)=>n.directory===r.directory)?r.directory:"",pi="",mo="",Qa(),kn(),Mr=!1,Ep.hidden=!0,er(null),w)Go(w);else bp();e(),$(`已打开项目「${ai(r)}」`,"ok",3000);return}er(`打开失败：${D(p.json??{},p.status)}`)}catch(p){er(`打开失败：${K(p)}`)}finally{Mr=!1,_r.disabled=!1,_r.textContent="打开"}}function wk(o){let p=ai(o),r=o.directory;V_({title:"删除项目",text:`删除项目「${p}」会把项目下 ${o.nodeCount} 个节点移入回收站，并同时删除该项目的 OpenCode 会话（节点会话与项目父会话）；不删除磁盘文件。回收站里的节点可恢复，但恢复后需要重新开始会话（会新建项目父会话与节点会话）。`,confirmLabel:"删除项目与会话",danger:!0,action:async()=>{let b=await l("DELETE","/projects",{directory:r});if(!(b.status>=200&&b.status<300))throw Error(D(b.json??{},b.status));if(Y===r)Y="",Qa(),kn();await tr(!0),mo="",bp(),e(),$(`已移除 ${b.json?.removed??0} 个节点到回收站`,"ok",4000)}})}function tk(){ri=null,nr=!1,Gp.value="",Cr.value="",Xr.hidden=!0,Xr.textContent="",hr.disabled=!1,hr.textContent="保存",_b.disabled=!1,Fp.hidden=!1,window.setTimeout(()=>Gp.focus(),0)}function In(){if(nr)return;Fp.hidden=!0,ri=null}async function f0(){if(nr)return;let o=Gp.value.trim(),p=Cr.value.trim(),r=(b)=>{ri=b,Xr.textContent=b,Xr.hidden=!1};if(!o)return r("模板名称不能为空");if(o.length>80)return r("模板名称不能超过 80 字");if(!p)return r("模板内容不能为空");nr=!0,hr.disabled=!0,_b.disabled=!0,Xr.hidden=!0;try{if(!Eo)await va(!0);let b=Eo?.templates??[];if(b.length>=hc)return nr=!1,hr.disabled=!1,_b.disabled=!1,r(`模板最多 ${hc} 条`);let n=[...b.map((a)=>({...a})),{name:o,prompt:p}],c=await l("PATCH","/settings",{templates:n});if(c.status>=200&&c.status<300&&c.json?.settings&&typeof c.json.settings==="object"){Eo=Ba(c.json.settings),nr=!1,Fp.hidden=!0,mo="",bp(),$("模板已保存","ok",3000);return}r(`保存失败：${D(c.json??{},c.status)}`)}catch(b){r(`保存失败：${K(b)}`)}finally{nr=!1,hr.disabled=!1,hr.textContent="保存",_b.disabled=!1}}function sk(o,p){V_({title:"删除模板",text:`确定删除模板「${p}」吗？删除后新建节点时将不再能选择这个模板。`,confirmLabel:"删除模板",danger:!0,action:async()=>{let b=(Eo?.templates??[]).filter((c,a)=>a!==o).map((c)=>({...c})),n=await l("PATCH","/settings",{templates:b});if(!(n.status>=200&&n.status<300&&n.json?.settings&&typeof n.json.settings==="object"))throw Error(D(n.json??{},n.status));Eo=Ba(n.json.settings),mo="",bp(),$(`模板「${p}」已删除`,"ok",3000)}})}function V_(o){Jn=o.action,$r=!1,N0=null,L0.textContent=o.title,D0.textContent=o.text,Np.textContent=o.confirmLabel??"确认",Np.className=o.danger===!1?"bp-btn bp-btn-primary":"bp-btn bp-btn-danger",Np.disabled=!1,an.disabled=!1,lr.hidden=!0,lr.textContent="",Yp.hidden=!1}function _0(){if($r)return;Jn=null,Yp.hidden=!0}async function Uk(){if($r||!Jn)return;let o=Jn;$r=!0,Np.disabled=!0,an.disabled=!0,lr.hidden=!0;let p=Np.textContent??"确认";Np.textContent="处理中…";try{await o(),$r=!1,Jn=null,Yp.hidden=!0}catch(r){N0=r instanceof Error?r.message:String(r),lr.textContent=N0,lr.hidden=!1}finally{$r=!1,Np.disabled=!1,an.disabled=!1,Np.textContent=p}}function wr(o){let p=o.replace(/[\\/]+$/,"");if(!p)return o;let r=Math.max(p.lastIndexOf("\\"),p.lastIndexOf("/"));return(r>=0?p.slice(r+1):p)||p}function xi(o){let p=new Map(o.map((i)=>[i.id,i])),r=[...o].sort((i,k)=>i.createdAt-k.createdAt),b=new Map,n=(i,k)=>{let g=b.get(i.id);if(g!==void 0)return g;let O=0;if(i.parentId&&p.has(i.parentId)&&!k.has(i.id))k.add(i.id),O=1+n(p.get(i.parentId),k);return b.set(i.id,O),O},c=new Map,a=new Map,x=0,h=0;for(let i of r){let k=n(i,new Set),g=c.get(k)??0;c.set(k,g+1);let O=Yo+g*Hh,S=Yo+k*$_;a.set(i.id,{x:O,y:S,depth:k}),x=Math.max(x,O+zr),h=Math.max(h,S+sb)}return{placed:a,width:x?x+Yo:0,height:h?h+Yo:0}}function L_(o,p){let r=mb.get(o.id);if(r)return r;let b=o.position;if(b&&Number.isFinite(b.x)&&Number.isFinite(b.y))return{x:b.x,y:b.y};let n=p.get(o.id);return n?{x:n.x,y:n.y}:{x:Yo,y:Yo}}function ii(o){let p=/^[Nn]?(\d+)$/.exec(String(o??"").trim());if(!p)return null;let r=Number(p[1]);return Number.isInteger(r)&&r>0?r:null}function uk(o){let p=[],r=new Map;for(let b of Wr){if(Y&&(b.directory??Ip)!==Y)continue;let n=(b.items??[]).filter((k)=>k.kind==="new");if(n.length===0)continue;let c=new Map(n.map((k)=>[k.key,k])),a=new Map,x=o.find((k)=>k.id===b.proposerNodeId),h=x?`${x.numberLabel??`N${x.number??0}`}「${x.title}」`:"提案节点",i=(k,g)=>{let O=a.get(k.key);if(O)return O;let S=null,C=h,G=(V)=>{let y=V?$p.get(V.id):void 0;return y?{x:y.x,y:y.y}:null};if(k.after){let V=(b.items??[]).find((y)=>y.key===k.after);if(V&&V.kind==="new"&&c.has(V.key)){if(C=`方案项 ${V.key}${V.name?`「${V.name}」`:""}`,!g.has(k.key)){g.add(k.key);let y=i(c.get(V.key),g);S={x:y.x,y:y.y}}}else if(V){let y=V.nodeId?o.find((Z)=>Z.id===V.nodeId):void 0;if(S=G(y),y)C=`${y.numberLabel??`N${y.number??0}`}「${y.title}」`}else{let y=ii(k.after),Z=y!==null?o.find((_o)=>_o.number===y):o.find((_o)=>_o.id===k.after);if(S=G(Z),Z)C=`${Z.numberLabel??`N${Z.number??0}`}「${Z.title}」`}}if(!S){if(S=G(x),S)C=h}if(!S)S={x:Yo,y:Yo};let X=`${Math.round(S.x)},${Math.round(S.y)}`,P=r.get(X)??0;r.set(X,P+1);let J={x:S.x+P*(zr+24),y:S.y+$_,parentLabel:C};return a.set(k.key,J),J};for(let k of n){let g=i(k,new Set);p.push({proposal:b,item:k,x:g.x,y:g.y,parentLabel:g.parentLabel})}}return p}function Rk(o){let{proposal:p,item:r}=o,b=f("bp-node bp-proposal-ghost");b.dataset.proposalId=p.id,b.style.left=`${o.x}px`,b.style.top=`${o.y}px`,b.title=`方案 ${p.label??`F${p.number}`} 待确认：点击查看或编辑`;let n=f("bp-node-head"),a=`${r.numberLabel??(r.nodeNumber!==void 0?`N${r.nodeNumber}`:"")} ${r.name??r.key}`.trim(),x=u("bp-node-title",a);x.title=a;let h=u("bp-proposal-badge","方案待确认");n.append(x,h);let i=f("bp-node-status");i.append(u("bp-proposal-label",p.label??`F${p.number}`),u("bp-agent-badge",`[${r.type??so}]`));let k=f("bp-node-prompt",(r.description??"").trim()||"（无描述）"),g=f("bp-proposal-parent",`接在 ${o.parentLabel}`);return b.append(n,i,k,g),b}function fi(o){if(Co)return;let p=(Array.isArray(Qo)?Qo.length:0)>1,{placed:r}=xi(o);$p=new Map(o.map((i)=>[i.id,L_(i,r)]));let b=uk(o),n=JSON.stringify([p,Array.isArray(m)?m.map((i)=>[i.id,i.name]):null,o.map((i)=>{let k=$p.get(i.id)??{x:Yo,y:Yo};return[i.id,i.numberLabel??null,i.title,i.prompt,i.parentId,i.status,i.pendingCount??0,i.waitingReason??null,i.agent??so,i.error??null,i.directory??null,i.description??"",i.lastNote??"",i.receiptCount??0,i.receiptKind??null,i.flag??0,i.hasRun===!0,_i(i),Fa(i),Array.isArray(i.versions)?i.versions.map((g)=>[g.number,g.current===!0,g.title??"",g.lastActiveAt??"",g.running===!0]):null,Math.round(k.x),Math.round(k.y)]}),b.map((i)=>[i.proposal.id,i.proposal.label??`F${i.proposal.number}`,i.item.key,i.item.numberLabel??null,i.item.name??"",i.item.type??"",i.item.description??"",i.parentLabel,Math.round(i.x),Math.round(i.y)])]);if(n===xa)return;xa=n;let c=0,a=0;for(let i of[...$p.values(),...b])c=Math.max(c,i.x+zr),a=Math.max(a,i.y+sb);let x=Math.max(c+Yo,1),h=Math.max(a+Yo,1);Sr.style.width=`${x}px`,Sr.style.height=`${h}px`,kr.setAttribute("width",String(x)),kr.setAttribute("height",String(h)),kr.setAttribute("viewBox",`0 0 ${x} ${h}`),m0(o,$p),pp.replaceChildren();for(let i of o){let k=$p.get(i.id);if(!k)continue;pp.append(Xk(i,k.x,k.y,p))}for(let i of b)pp.append(Rk(i));Bk()}function m0(o,p){let b=new Map(o.map((c)=>[c.id,c])),n=[];for(let c of o){if(!c.parentId)continue;let a=p.get(c.parentId),x=p.get(c.id);if(!a||!x)continue;let h=a.x+zr/2,i=a.y+sb,k=x.x+zr/2,g=x.y,O=i+(g-i)/2,S=document.createElementNS("http://www.w3.org/2000/svg","path");S.setAttribute("d",`M ${h} ${i} V ${O} H ${k} V ${g}`);let C=c.status==="running"||b.get(c.parentId)?.status==="running";S.setAttribute("class",C?"bp-edge bp-edge-live":"bp-edge"),n.push(S)}kr.replaceChildren(...n)}function xn(){Sr.style.transform=`translate(${Bp}px, ${vp}px) scale(${io})`;let o=Fh*io;Xo.style.backgroundSize=`${o}px ${o}px`,Xo.style.backgroundPosition=`${Bp}px ${vp}px`,vn.textContent=`${Math.round(io*100)}%`}function h0(o,p,r){let b=Math.min(N_,Math.max(v0,o));if(Math.abs(b-io)<0.0001)return;let n=(p-Bp)/io,c=(r-vp)/io;io=b,Bp=p-n*io,vp=r-c*io,xn(),za()}function Pa(){let o=kc();if(o.length===0){Bp=0,vp=0,io=1,xn(),za();return}let{placed:p}=xi(o),r=1/0,b=1/0,n=-1/0,c=-1/0;for(let g of o){let O=L_(g,p);r=Math.min(r,O.x),b=Math.min(b,O.y),n=Math.max(n,O.x+zr),c=Math.max(c,O.y+sb)}let a=n-r,x=c-b,h=Xo.getBoundingClientRect(),i=Math.max(h.width-Yo*2,50),k=Math.max(h.height-Yo*2,50);if(a<=i&&x<=k)io=1;else io=Math.min(1,Math.max(v0,Math.min(i/a,k/x)));Bp=(h.width-a*io)/2-r*io,vp=(h.height-x*io)/2-b*io,xn(),za()}async function za(){try{await Zb.storage.set(M_,{x:Math.round(Bp),y:Math.round(vp),zoom:Math.round(io*1000)/1000})}catch{}}async function Ck(){try{let o=await Zb.storage.get(M_);if(!o||typeof o!=="object")return;let p=typeof o.x==="number"&&Number.isFinite(o.x)?o.x:0,r=typeof o.y==="number"&&Number.isFinite(o.y)?o.y:0,b=typeof o.zoom==="number"&&Number.isFinite(o.zoom)?o.zoom:1;Bp=p,vp=r,io=Math.min(N_,Math.max(v0,b)),xn()}catch{}}function D_(){jp.classList.add("bp-interacting")}function k_(){jp.classList.remove("bp-interacting"),Xo.classList.remove("bp-panning")}function Gk(){Xo.addEventListener("pointerdown",(p)=>{if(p.button!==0)return;ob=!1;let r=p.target;if(!r)return;let b=r.closest("[data-node-id]");if(b){if(r.closest(".bp-node-drag")&&b.dataset.nodeId)p.preventDefault(),dk(b,b.dataset.nodeId,p);return}if(r===Xo||r===Sr||r===pp)cp={pointerId:p.pointerId,startClientX:p.clientX,startClientY:p.clientY,originViewX:Bp,originViewY:vp,moved:!1},Xo.classList.add("bp-panning"),D_()}),window.addEventListener("pointermove",(p)=>{if(Co){let r=(p.clientX-Co.startClientX)/io,b=(p.clientY-Co.startClientY)/io;if(!Co.moved&&Math.hypot(r,b)<o_)return;Co.moved=!0;let n=Math.round(Co.originX+r),c=Math.round(Co.originY+b),a={x:n,y:c};if(mb.set(Co.id,a),$p.set(Co.id,a),Co.card.style.left=`${n}px`,Co.card.style.top=`${c}px`,w)m0(w.nodes,$p);return}if(cp){let r=p.clientX-cp.startClientX,b=p.clientY-cp.startClientY;if(!cp.moved&&Math.hypot(r,b)<o_)return;cp.moved=!0,Bp=cp.originViewX+r,vp=cp.originViewY+b,xn()}});let o=(p)=>{if(Co&&Co.pointerId===p.pointerId){let r=Co;if(Co=null,r.card.classList.remove("bp-dragging"),k_(),r.moved){ob=!0;let b=mb.get(r.id);if(b&&w)m0(w.nodes,$p),$k(r.id,b)}return}if(cp&&cp.pointerId===p.pointerId){let r=cp;if(cp=null,k_(),r.moved)ob=!0,za()}};window.addEventListener("pointerup",o),window.addEventListener("pointercancel",o)}function dk(o,p,r){let b=$p.get(p);if(!b)return;Co={id:p,card:o,pointerId:r.pointerId,startClientX:r.clientX,startClientY:r.clientY,originX:b.x,originY:b.y,moved:!1},o.classList.add("bp-dragging"),D_()}async function $k(o,p){try{let r=await l("PATCH",`/nodes/${encodeURIComponent(o)}`,{position:p});if(r.status<200||r.status>=300)$(`节点位置保存失败：${D(r.json,r.status)}（画布上保留新位置）`)}catch(r){$(`节点位置保存失败：${K(r)}（画布上保留新位置）`)}}function Wa(o){return o.flag===1||o.flag===2?o.flag:0}function Nk(o){return((Array.isArray(m)?m.find((b)=>b.id===o):null)?.name||o||so).trim().toUpperCase()}function xb(o){if(o.numberLabel)return o.numberLabel;return typeof o.number==="number"&&o.number>0?`N${o.number}`:""}function _i(o){if(typeof o.versionCount==="number"&&Number.isFinite(o.versionCount)&&o.versionCount>=0)return Math.floor(o.versionCount);if(Array.isArray(o.versions))return o.versions.length;return o.hasRun===!0||o.sessionId?1:1}function Fa(o){if(typeof o.currentVersion==="number"&&Number.isFinite(o.currentVersion)&&o.currentVersion>=0)return Math.floor(o.currentVersion);let p=Array.isArray(o.versions)?o.versions.find((r)=>r&&r.current===!0):null;if(p&&typeof p.number==="number")return p.number;return _i(o)||1}function Mk(o){let p=_i(o),r=Fa(o);return p>1||p>0&&r>p}function Ik(o){if(o.status==="running")return{state:"run",word:"执行中",glyph:""};if(o.status==="waiting")return{state:"ask",word:"待批准",glyph:"!",title:o.waitingReason?`等待：${o.waitingReason}`:"等待批准或表单答复"};if(o.status==="error")return{state:"ask",word:"失败",glyph:"!",title:o.error??void 0};if(o.status==="idle"){if(o.hasRun!==!0)return{state:"idle",word:"等待指令",glyph:"−"};if(o.receiptKind==="answer")return{state:"ask",word:"待回答",glyph:"?"};if(o.receiptKind==="confirm")return{state:"ask",word:"待确认",glyph:"!",confirm:!0};return{state:"done",word:"完成",glyph:"✓"}}return{state:"idle",word:"空闲",glyph:"−"}}function So(o,p,r,b){let n=R("",o);return n.innerHTML=p,n.title=r,n.setAttribute("aria-label",b),n}function Xk(o,p,r,b){let n=o.agent||so,c=Ik(o),a=Wa(o),x=o.status==="running",h=o.status==="waiting",i=Fa(o),k=xb(o),g=f("bp-node");if(g.dataset.nodeId=o.id,g.dataset.status=o.status,g.dataset.tone=c.state,g.dataset.flag=String(a),g.style.left=`${p}px`,g.style.top=`${r}px`,g.tabIndex=0,o.id===W)g.classList.add("bp-selected");let O=["nbrick",`o-${c.state}`,"ncompact","ntree","ndock"];if(c.state==="ask"&&!c.confirm)O.push("live");if(c.confirm)O.push("is-confirm");if(a>0)O.push("is-marked");if(a===2)O.push("is-marked-red");if(o.id===W)O.push("sel");let S=f(O.join(" ")),C=f("bhead"),G=document.createElement("i");G.className="num";let X=u("node-role-kind",Nk(n));X.title=`节点类型：${ki(n)}`;let P=u("node-role-number",k);P.title=k,G.append(X,P);let J=u("node-tools");J.setAttribute("role","group"),J.setAttribute("aria-label","节点管理");let V=So("node-switch",Jh,"换类型","切换节点类型");V.dataset.action="switch-agent";let y=So("node-delete",na,"删除节点","删除节点");y.dataset.action="delete",J.append(V,y);let Z=u("bname",o.title);Z.title=o.title;let _o=u("node-actions");_o.setAttribute("role","group"),_o.setAttribute("aria-label","节点操作");let Uo=a===0?"标为黄色":a===1?"标为红色":"取消标记",ho=So("node-mark"+(a>0?" is-on":""),a>0?Qh:Zh,Uo,"标记节点");if(ho.dataset.action="flag",ho.setAttribute("aria-pressed",a>0?"true":"false"),_o.append(ho),Mk(o)){let L=R(`v${i}`,"node-versions");L.dataset.action="versions",L.title="版本",L.setAttribute("aria-label","切换节点版本"),_o.append(L)}let po=So("node-toggle",x?oi:e0,x?"停止节点":h?R0:o.status==="error"&&o.error?o.error:"启动节点",x?"停止节点":"启动节点");po.dataset.action=x?"stop":"run",_o.append(po),C.append(G,J,Z,_o);let $o=f(`band s-${c.state}`),H=f("cell rail node-status-mark");if(H.title=c.title||c.word,c.state==="run")H.innerHTML='<i class="ld ld-wave"><b></b><b></b><b></b></i>';else{let L=document.createElement("i");L.textContent=c.glyph,H.append(L)}let Q=f("cell txt"),U=(o.description??"").trim(),s=(o.lastNote??"").trim()||U||o.prompt.replace(/\s+/g," ").trim()||"（无任务描述）",uo=f("r1 r1-two");uo.title=s;let Up=u("r1-gap");Up.setAttribute("aria-hidden","true");let Ro=u("node-tree-status",c.word);if(o.receiptKind==="answer"||o.receiptKind==="confirm")Ro.classList.add("is-clickable"),Ro.setAttribute("role","button"),Ro.tabIndex=0,Ro.title=`${c.title?c.title+"；":""}点击去收件箱处理`,Ro.addEventListener("click",(L)=>{L.stopPropagation(),q0()}),Ro.addEventListener("keydown",(L)=>{if(L.key==="Enter"||L.key===" ")L.preventDefault(),L.stopPropagation(),q0()});else if(c.title)Ro.title=c.title;uo.append(Up,Ro,document.createTextNode(s)),Q.append(uo),$o.append(H,Q),S.append(C,$o);let np=R("","bp-node-drag");np.title="按住拖动节点",np.setAttribute("aria-label","拖动节点");for(let L=0;L<6;L+=1)np.append(u("bp-node-drag-dot"));let fo=f("bp-card-side"),Xp=So("bp-card-side-btn",C0,"在它后面新建子节点","在它后面新建子节点");Xp.dataset.action="add-child";let j=So("bp-card-side-btn",Yh,"删除节点（移入回收站）","删除节点");j.dataset.action="delete",fo.append(Xp,j);let lp=So("bp-card-bottom-add",C0,"在它后面新建子节点","在它后面新建子节点");return lp.dataset.action="add-child",g.append(np,S,fo,lp),g}function lk(o){if(o.status==="waiting"){let p=o.pendingCount??0,r=o.waitingReason?` · ${o.waitingReason}`:"";return`${p_.waiting}${p>0?` (${p})`:""}${r}`}return p_[o.status]??o.status}function B(){let o=new Map((w?.nodes??[]).map((g)=>[g.id,g]));for(let g of pp.querySelectorAll(".bp-node")){let O=g.dataset.nodeId??"",S=o.get(O);if(!S)continue;let C=S.status==="running",G=S.status==="waiting",X=g.querySelector(".bp-card-play, .node-toggle");if(X)X.innerHTML=C?oi:e0,X.dataset.action=C?"stop":"run",X.disabled=C?A.has(`stop:${O}`):A.has(`run:${O}`),X.title=C?"停止节点":G?R0:S.status==="error"&&S.error?S.error:"启动节点",X.setAttribute("aria-label",C?"停止节点":"启动节点");let P=g.querySelector(".node-mark");if(P){let V=Wa(S);P.disabled=A.has(`flag:${O}`),P.classList.toggle("is-on",V>0),P.dataset.flag=String(V),P.setAttribute("aria-pressed",V>0?"true":"false")}let J=g.querySelector(".node-switch");if(J)J.disabled=A.has(`agent:${O}`);for(let V of g.querySelectorAll('.node-delete, .bp-card-side-btn[data-action="delete"]'))V.disabled=A.has(`del:${O}`)}let p=W?o.get(W):void 0,r=p?.status==="running",b=p?.status==="waiting",n=p?gp===p.id:!1,c=p?A.has(`edit:${p.id}`):!1;Bb.textContent=p?.status==="error"?"重试":"运行",Bb.disabled=!p||r||A.has(`run:${W}`),Bb.title=b?R0:p?.status==="error"?"清除失败状态并重新发送节点任务":"",jn.disabled=!p||A.has(`run:${W??""}`),ua.disabled=!p||!r||A.has(`stop:${W}`),Ra.disabled=!p||n||c,Sb.disabled=!p||A.has(`del:${W}`),Ca.disabled=!n||c,Ga.disabled=c,Bn.disabled=!p||A.has("say");let a=p?A.has(`model:${p.id}`):!1,x=Array.isArray(go)&&go.length>0,h=Vr(Dr(Ao.value));Ao.disabled=!p||a||!x,qo.disabled=!p||a||!h||h.variants.length===0;let i=p?A.has(`agent:${p.id}`):!1;jo.disabled=!p||i||!Array.isArray(m)||m.length===0;let k=A.has("start-all")||A.has("stop-all");if(Zn.disabled=k,Qn.disabled=k,pb)pb.disabled=k||A.has("layout")}function y_(){for(let o of pp.querySelectorAll(".bp-node")){let p=o.dataset.nodeId===W;o.classList.toggle("bp-selected",p);let r=o.querySelector(".nbrick");if(r)r.classList.toggle("sel",p)}}function Va(o){if(W===o)return;if(wb(),wi(),W=o,ia="",fa=null,_p.value="",Si(),Ai(),nc="",ga="",z_=null,dp.hidden=!0,dp.textContent="",Sp.hidden=!1,ap.replaceChildren(f("bp-msg-empty","加载消息中…")),y_(),rp(),B(),!cr||Zp!==null)Tc(!0);if(!Vp||tp!==null)hn(!0);Ja(o),R1()}function ic(){if(W===null&&Sp.hidden)return;wb(),wi(),W=null,ia="",fa=null,_p.value="",Si(),Ai(),Sp.hidden=!0,ap.replaceChildren(),y_(),B()}function rp(){let o=w?.nodes.find((k)=>k.id===W);if(!o){if(!W)Sp.hidden=!0;return}Sp.hidden=!1,ec.dataset.status=o.status;let p=o.numberLabel??(typeof o.number==="number"?`N${o.number}`:"");Aa.textContent=p||"N?",Aa.hidden=!p,qb.textContent=o.title,qb.title=p?`${p} ${o.title}`:o.title,y0.textContent=lk(o);let r=ki(o.agent||so);Z0.textContent=[p?`编号 ${p}`:"",`类型 ${r}`].filter(Boolean).join(" · ");let b=(o.description??"").trim();rn.hidden=!b,rn.textContent=b?`简介：${b}`:"",rn.title=b;let n=(o.lastNote??"").trim();bn.hidden=!n,bn.textContent=n?`近况：${n}`:"",bn.title=n;let c=o.directory??null;wa.textContent=c?`项目：${c}`:"项目：默认目录（未记录）",wa.title=c??"该节点创建时未记录目录（旧数据），按默认目录处理";let a=o.status==="error";if(Pn.hidden=!a,a)H0.textContent=o.error||"节点执行失败";let x=o.prompt.trim();qn.textContent=x||"（无任务描述）",qn.classList.toggle("bp-placeholder",!x);let h=gp===o.id;if(!h&&gp!==null)wi();if(qb.hidden=h,qn.hidden=h,zn.hidden=!h,h)Yn();if(wp&&wp.nodeId!==o.id)wb();let i=g1(o.id);if(Sb.textContent=i?"再点一次确认删除":"删除节点",bb.hidden=!i,wp!==null&&!i)wb();if(Lk(o),Fk(o),mk(o),u1(o),k1(o)){if(Ob!==o.id)Ai()}else{let k=mc==="running"||mc==="waiting";if(ib||Ob===o.id){if(T1(),k)Ja(o.id)}}mc=o.status,B()}function fn(o){return JSON.stringify([o.providerID,o.id])}function Vr(o){if(!o||!Array.isArray(go))return null;return go.find((p)=>p.providerID===o.providerID&&p.id===o.id)??null}function hi(o){return`${o.providerID} / ${o.name||o.id}`}function H_(o){if(!o)return"默认模型";let p=Vr(o),r=p?p.name||p.id:o.id;return o.variant?`${r} · ${o.variant}`:r}function Dr(o){if(!o)return null;try{let p=JSON.parse(o);if(Array.isArray(p)&&typeof p[0]==="string"&&typeof p[1]==="string")return{providerID:p[0],id:p[1]}}catch{}return null}function Pk(){if(Tr!==null)window.clearTimeout(Tr),Tr=null;Zc=Ha}function k0(){if(Tr!==null)return;let o=Zc;Tr=window.setTimeout(()=>{if(Tr=null,cr)return;Tc(!0)},o),Zc=Math.min(W_,Zc*2)}async function Tc(o=!1){if(p0)return;if(cr&&!o)return;if(Tr!==null)window.clearTimeout(Tr),Tr=null;p0=!0;try{let p=await l("GET","/models");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.models)){let r=p.json.models;if(go=r,Zp=null,r.length>0)cr=!0,Pk();else cr=!1,k0()}else go=null,cr=!1,Zp=D(p.json??{},p.status),k0()}catch(p){go=null,cr=!1,Zp=K(p),k0()}finally{if(p0=!1,!Bo.hidden)Y_();if(!Sp.hidden)rp();if(!vo.hidden)I1()}}async function tr(o=!1){if(Bx)return;if(!o&&Qo!==null)return;Bx=!0;try{let p=await l("GET","/projects");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.projects))Qo=p.json.projects,qx=null;else qx=D(p.json??{},p.status)}catch(p){qx=K(p)}finally{if(Bx=!1,bp(),!Bo.hidden)F_(!0)}}function zk(){let o=[];if(Array.isArray(Qo)){for(let r of Qo)if(!o.includes(r.directory))o.push(r.directory)}let p=Tp||Ip;if(!o.includes(p))o.push(p);return o}function K_(o){if(Y&&o.includes(Y))return Y;let p=Tp||Ip;if(o.includes(p))return p;return o[0]??p}function F_(o=!1){if(!Io)return;let p=Io.value,r=zk();Io.replaceChildren();for(let n of r){let c=document.createElement("option");c.value=n,c.textContent=`${wr(n)} — ${n}`,c.title=n,Io.append(c)}let b=o&&p&&r.includes(p)?p:K_(r);if(Io.value=b,Io.value!==b)Io.value=r[0]??""}var Ab={key:"",variant:""};function Y_(){if(!xo)return;let o=Ab.key;xo.replaceChildren();let p=document.createElement("option");p.value="";let r=Eo?.defaultModel??null;if(Array.isArray(go)){p.textContent=r?`默认（${H_(r)}）`:"默认（跟随 OpenCode）",p.title=r?"使用设置里的默认模型":"不指定模型，由 OpenCode 决定",xo.disabled=!1,xo.append(p);for(let b of go){let n=document.createElement("option");n.value=fn(b),n.textContent=hi(b),n.title=`${b.providerID}/${b.id}`,xo.append(n)}if(xo.value=o,xo.value!==o)xo.value=""}else if(Zp!==null)p.textContent="模型列表加载失败（将使用默认模型）",xo.disabled=!0,xo.append(p),xo.value="";else p.textContent="加载模型列表中…",xo.disabled=!0,xo.append(p),xo.value="";J_(Ab.variant)}function J_(o=""){if(!Wo)return;let p=Dr(xo.value),r=Vr(p),b=r&&Array.isArray(r.variants)?r.variants:[];Wo.replaceChildren();let n=document.createElement("option");n.value="",n.textContent="默认",Wo.append(n);for(let c of b){let a=document.createElement("option");a.value=c.id,a.textContent=c.id,Wo.append(a)}if(o&&!b.some((c)=>c.id===o)){let c=document.createElement("option");c.value=o,c.textContent=o,Wo.append(c)}Wo.value=o,Wo.disabled=!p||!r||b.length===0}function T_(){let o=Eo?.defaultModel??null;Ab={key:o?fn(o):"",variant:o?.variant??""},Y_()}function Wk(){let o=Dr(xo.value);if(!o)return null;let p=Wo.value||void 0;return p?{...o,variant:p}:o}function Vk(o){return JSON.stringify([o.id,o.model??null,Array.isArray(go)?go.map((p)=>[p.providerID,p.id,p.name,p.variants.map((r)=>r.id).join("|")]):null,Zp])}function Z_(o){let p=Vr(Dr(Ao.value)),r=p&&Array.isArray(p.variants)?p.variants:[];qo.replaceChildren();let b=document.createElement("option");b.value="",b.textContent="默认",qo.append(b);for(let n of r){let c=document.createElement("option");c.value=n.id,c.textContent=n.id,qo.append(c)}if(o&&!r.some((n)=>n.id===o)){let n=document.createElement("option");n.value=o,n.textContent=o,qo.append(n)}qo.value=o}function Lk(o){let p=o.model??null;if(ta.textContent=`当前模型：${H_(p)}`,ta.title=p?`${p.providerID}/${p.id}${p.variant?" · "+p.variant:""}`:"跟随 OpenCode 默认模型",A.has(`model:${o.id}`))return;let r=Vk(o),b=p?fn(p):"",n=p?.variant??"";if(r!==x_){x_=r,Ao.replaceChildren();let h=document.createElement("option");if(h.value="",h.textContent=Array.isArray(go)?"默认模型":Zp!==null?"模型列表加载失败":"默认模型（加载中…）",Ao.append(h),Array.isArray(go))for(let i of go){let k=document.createElement("option");k.value=fn(i),k.textContent=hi(i),k.title=`${i.providerID}/${i.id}`,Ao.append(k)}if(p&&!Vr(p)){let i=document.createElement("option");i.value=b,i.textContent=`${p.providerID} / ${p.id}`,Ao.append(i)}if(Ao.value=b,Ao.value!==b)Ao.value="";Z_(n)}let c=A.has(`model:${o.id}`),a=Vr(Dr(Ao.value)),x=a&&Array.isArray(a.variants)?a.variants:[];Ao.disabled=!Array.isArray(go)||go.length===0||c,qo.disabled=c||!a||x.length===0}function Dk(){let o=Dr(Ao.value);if(!o)return null;let p=qo.value||void 0;return p?{...o,variant:p}:o}async function g_(){let o=W;if(!o)return;let p=`model:${o}`;if(A.has(p))return;if(!Array.isArray(go)){$("模型列表尚未加载，无法切换模型","error"),rp();return}let r=Dk();A.add(p),B();try{let b=await l("POST",`/nodes/${encodeURIComponent(o)}/model`,{model:r});if(b.status>=200&&b.status<300){let n=b.json?.node;if(n&&n.id===o&&w){let c=w.nodes.map((a)=>a.id===o?{...a,model:n.model??null}:a);Go({nodes:c,liveCount:w.liveCount})}e()}else $(`切换模型失败：${D(b.json??{},b.status)}`,"error")}catch(b){$(`切换模型失败：${K(b)}`,"error")}finally{A.delete(p),rp(),B()}}function ki(o){let p=Array.isArray(m)?m.find((r)=>r.id===o):null;if(p&&p.name&&p.name!==o)return`${p.name} (${o})`;return o}function gc(o){return o.name&&o.name!==o.id?`${o.name} (${o.id})`:o.id}function yk(){if(gr!==null)window.clearTimeout(gr),gr=null;Qc=Ha}function T0(){if(gr!==null)return;let o=Qc;gr=window.setTimeout(()=>{if(gr=null,Vp)return;hn(!0)},o),Qc=Math.min(W_,Qc*2)}async function hn(o=!1){if(r0)return;if(Vp&&!o)return;if(gr!==null)window.clearTimeout(gr),gr=null;r0=!0;try{let p=await l("GET","/agents");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.agents)){let r=p.json.agents;if(m=r,tp=null,r.length>0)Vp=!0,yk();else Vp=!1,T0()}else m=null,Vp=!1,tp=D(p.json??{},p.status),T0()}catch(p){m=null,Vp=!1,tp=K(p),T0()}finally{if(r0=!1,!Bo.hidden)Q_();if(!Sp.hidden)rp();if(!vo.hidden)I1()}}function Ti(){return Eo?.defaultAgent?.trim()||so}var fc=null;function Q_(){if(!Oo)return;Oo.replaceChildren();let o=Ti(),p=document.createElement("option");if(p.value="",p.textContent=`默认（${o}）`,p.title="使用设置里的默认节点类型",Oo.append(p),Array.isArray(m)&&m.length>0){Oo.disabled=!1;for(let b of m){let n=document.createElement("option");n.value=b.id,n.textContent=gc(b),n.title=`节点类型（OpenCode agent）：${b.id}`,Oo.append(n)}let r=fc===null?o:fc;if(Oo.value=r,Oo.value!==r)Oo.value=""}else if(tp!==null)p.textContent=`节点类型列表加载失败（将使用默认 ${o}）`,Oo.disabled=!0,Oo.value="";else p.textContent="加载节点类型中…",Oo.disabled=!0,Oo.value=""}function O_(){fc=null,Q_()}function Hk(){return Oo.value||""}function Kk(o){return JSON.stringify([o.id,o.agent??so,Array.isArray(m)?m.map((p)=>[p.id,p.name]):null,tp])}function Fk(o){let p=o.agent||so;if(sa.textContent=`当前类型：${ki(p)}`,sa.title=`节点类型（OpenCode agent）：${p}`,A.has(`agent:${o.id}`))return;let r=Kk(o);if(r!==i_){if(i_=r,jo.replaceChildren(),Array.isArray(m))for(let n of m){let c=document.createElement("option");c.value=n.id,c.textContent=gc(n),c.title=`节点类型（OpenCode agent）：${n.id}`,jo.append(c)}if(!Array.isArray(m)||!m.some((n)=>n.id===p)){let n=document.createElement("option");n.value=p,n.textContent=tp!==null&&!Array.isArray(m)?`${p}（类型列表加载失败）`:p,jo.append(n)}}if(jo.value!==p)jo.value=p;let b=A.has(`agent:${o.id}`);jo.disabled=b||!Array.isArray(m)||m.length===0}async function Yk(){let o=W;if(!o)return;let p=`agent:${o}`;if(A.has(p))return;if(!Array.isArray(m)){$("节点类型列表尚未加载，无法切换","error"),rp();return}let r=jo.value;A.add(p),B();try{let b=await l("POST",`/nodes/${encodeURIComponent(o)}/agent`,{agent:r});if(b.status>=200&&b.status<300){let n=b.json?.node;if(n&&n.id===o&&w){let c=w.nodes.map((a)=>a.id===o?{...a,agent:n.agent??r}:a);Go({nodes:c,liveCount:w.liveCount})}e()}else $(`切换节点类型失败：${D(b.json??{},b.status)}`,"error")}catch(b){$(`切换节点类型失败：${K(b)}`,"error")}finally{A.delete(p),rp(),B()}}function Jk(o,p){let r=new Set([o]),b=!0;while(b){b=!1;for(let n of p){let c=n.parentId??null;if(c&&r.has(c)&&!r.has(n.id))r.add(n.id),b=!0}}return r}function Zk(o){let p=w?.nodes??[],r=Jk(o.id,p);return p.filter((b)=>!r.has(b.id)).slice().sort((b,n)=>{let c=typeof b.number==="number"?b.number:Number.MAX_SAFE_INTEGER,a=typeof n.number==="number"?n.number:Number.MAX_SAFE_INTEGER;return c-a||b.createdAt-n.createdAt})}function Qk(o,p){return JSON.stringify([o.id,o.parentId??null,p.map((r)=>[r.id,xb(r),r.title,r.directory??null])])}function mk(o){if(!wo)return;let p=o.parentId??"",r=p?w?.nodes.find((a)=>a.id===p)??null:null;Ua.textContent=r?`接在谁后面：${xb(r)}「${r.title}」`:"接在谁后面：无（独立节点）",Ua.title=r?`${xb(r)}「${r.title}」`:"独立根节点";let b=A.has(`parent:${o.id}`);if(wo.disabled=b,b)return;let n=Zk(o),c=Qk(o,n);if(c!==nc){nc=c,wo.replaceChildren();let a=document.createElement("option");a.value="",a.textContent="无（独立节点）",wo.append(a);for(let x of n){let h=document.createElement("option");h.value=x.id;let i=xb(x);h.textContent=i?`${i}「${x.title}」`:`「${x.title}」`,h.title=`${i?i+" ":""}${x.title}${x.directory?` — ${x.directory}`:""}`,wo.append(h)}if(p&&!n.some((x)=>x.id===p)){let x=document.createElement("option");x.value=p,x.textContent=r?`${xb(r)}「${r.title}」`:p,wo.append(x)}if(wo.value=p,wo.value!==p)wo.value=""}}async function jk(){let o=W;if(!o)return;let p=`parent:${o}`;if(A.has(p))return;let r=w?.nodes.find((n)=>n.id===o);if(!r)return;let b=wo.value||null;if((r.parentId??null)===b)return;A.add(p),dp.hidden=!0,dp.textContent="",wo.disabled=!0,B();try{let n=await l("PATCH",`/nodes/${encodeURIComponent(o)}`,{parentId:b});if(n.status>=200&&n.status<300){let c=n.json?.node;if(c&&c.id===o&&w){let a=w.nodes.map((x)=>x.id===o?{...x,parentId:c.parentId??null}:x);nc="",Go({...w,nodes:a,liveCount:w.liveCount})}e()}else dp.textContent=`修改父节点失败：${D(n.json??{},n.status)}`,dp.hidden=!1,wo.value=r.parentId??""}catch(n){dp.textContent=`修改父节点失败：${K(n)}`,dp.hidden=!1,wo.value=r.parentId??""}finally{A.delete(p),nc="",rp(),B()}}function m_(o){for(let p of pp.querySelectorAll("[data-node-id]"))if(p.dataset.nodeId===o)return p;return null}async function qk(o){let p=`flag:${o}`;if(A.has(p))return;let r=w?.nodes.find((c)=>c.id===o);if(!r)return;let b=Wa(r),n=(b+1)%3;if(A.add(p),w){let c=w.nodes.map((a)=>a.id===o?{...a,flag:n}:a);Go({...w,nodes:c})}B();try{let c=await l("PATCH",`/nodes/${encodeURIComponent(o)}`,{flag:n});if(c.status>=200&&c.status<300){let a=c.json?.node;if(a&&w){let x=w.nodes.map((h)=>h.id===o?{...h,flag:Wa(a)}:h);Go({...w,nodes:x})}e()}else if($(`标记失败：${D(c.json??{},c.status)}`,"error"),w){let a=w.nodes.map((x)=>x.id===o?{...x,flag:b}:x);Go({...w,nodes:a})}}catch(c){if($(`标记失败：${K(c)}`,"error"),w){let a=w.nodes.map((x)=>x.id===o?{...x,flag:b}:x);Go({...w,nodes:a})}}finally{A.delete(p),B()}}function j_(){if(!Do)return null;return m_(Do.nodeId)?.querySelector('[data-action="switch-agent"]')??null}function q_(o,p){let r=jp.getBoundingClientRect(),b=p.getBoundingClientRect();o.style.visibility="hidden";let n=o.getBoundingClientRect(),c=b.left-r.left;c=Math.max(4,Math.min(c,Math.max(4,r.width-n.width-4)));let a=b.top-r.top-n.height-4;if(a<4)a=b.bottom-r.top+4;o.style.left=`${c}px`,o.style.top=`${a}px`,o.style.visibility=""}function Bk(){if(!Do)return;let o=j_();if(!o){Pr();return}q_(Do.el,o)}function B_(o){if(!Do)return;let p=o.target;if(p&&(Do.el.contains(p)||j_()?.contains(p)))return;Pr()}function v_(o){if(o.key!=="Escape")return;o.preventDefault(),Pr()}function Pr(){if(!Do)return;Do.el.remove(),document.removeEventListener("pointerdown",B_,!0),document.removeEventListener("keydown",v_,!0),Do=null}function e_(o,p){let r=Do?.nodeId===o;if(Pr(),r)return;let b=w?.nodes.find((a)=>a.id===o);if(!b)return;let n=f("bp-agent-menu");n.setAttribute("role","menu");let c=b.agent||so;if(!Array.isArray(m)||m.length===0){if(n.append(f("bp-agent-menu-empty",tp?"类型列表加载失败":"加载类型列表中…")),!Vp||tp!==null)hn(!0).then(()=>{if(Do&&Do.nodeId===o){let a=m_(o)?.querySelector('[data-action="switch-agent"]')??null;if(Pr(),a)e_(o,a)}})}else for(let a of m){let x=R("","bp-agent-menu-item");if(x.setAttribute("role","menuitem"),x.dataset.agent=a.id,x.textContent=gc(a),a.id===c)x.classList.add("bp-active");x.disabled=A.has(`agent:${o}`),x.addEventListener("click",(h)=>{h.stopPropagation(),Pr(),vk(o,a.id)}),n.append(x)}jp.append(n),Do={nodeId:o,el:n},q_(n,p),document.addEventListener("pointerdown",B_,!0),document.addEventListener("keydown",v_,!0)}async function vk(o,p){let r=`agent:${o}`;if(A.has(r))return;let b=w?.nodes.find((n)=>n.id===o);if(!b)return;if((b.agent||so)===p)return;A.add(r),B();try{let n=await l("POST",`/nodes/${encodeURIComponent(o)}/agent`,{agent:p});if(n.status>=200&&n.status<300){let c=n.json?.node;if(c&&c.id===o&&w){let a=w.nodes.map((x)=>x.id===o?{...x,agent:c.agent??p}:x);Go({...w,nodes:a})}e()}else $(`切换节点类型失败：${D(n.json??{},n.status)}`,"error")}catch(n){$(`切换节点类型失败：${K(n)}`,"error")}finally{if(A.delete(r),W===o)rp();B()}}function ek(o){if(!o)return;if(window.clearTimeout(f_),Nn)Nn.remove();let p=f("bp-soft-note",o);Nn=p,jp.append(p),f_=window.setTimeout(()=>{if(Nn===p)Nn=null;p.remove()},4300)}function o1(o){if(o===void 0||o===null||o==="")return"";let p=typeof o==="number"?new Date(o):new Date(String(o));if(Number.isNaN(p.getTime()))return"";let r=(n)=>String(n).padStart(2,"0");return`${p.getFullYear()===new Date().getFullYear()?"":`${p.getFullYear()}-`}${r(p.getMonth()+1)}-${r(p.getDate())} ${r(p.getHours())}:${r(p.getMinutes())}`}function oT(o,p=Date.now()){if(o===void 0||o===null||o==="")return"";let r=typeof o==="number"?o:new Date(String(o)).getTime();if(!r||Number.isNaN(r))return"";let b=Math.round((p-r)/60000);if(b<2)return"刚才";if(b<60)return`${b} 分钟前`;if(b<1440)return`${Math.round(b/60)} 小时前`;return o1(r)}function p1(o){if(!o||typeof o!=="object")return null;let p=o,r=Number(p.number);if(!Number.isFinite(r)||r<=0)return null;return{number:Math.floor(r),sessionId:typeof p.sessionId==="string"?p.sessionId:null,createdAt:p.createdAt,lastActiveAt:p.lastActiveAt,title:typeof p.title==="string"?p.title:void 0,current:p.current===!0,running:p.running===!0||p.inBackground===!0}}function r1(o){let r=[...Array.isArray(o.versions)?o.versions.map(p1).filter((b)=>b!==null):[]].sort((b,n)=>b.number-n.number);if(r.length===0)return[{number:1,sessionId:o.sessionId,createdAt:o.createdAt,title:o.title,current:!0}];if(!r.some((b)=>b.current)){let b=Fa(o),n=r.find((c)=>c.number===b);if(n)n.current=!0;else{let c=b>r.length?b:r.length+1;r.push({number:c,title:o.title,current:!0,fresh:!0})}}return r}function pa(o,p,r){let b=o.map(p1).filter((n)=>n!==null).sort((n,c)=>n.number-c.number);if(b.length===0)return r?r1(r):[];if(!b.some((n)=>n.current)){let n=typeof p==="number"&&p>0?Math.floor(p):b.length,c=b.find((a)=>a.number===n);if(c)c.current=!0;else{let a=n>b.length?n:b.length+1;b.push({number:a,title:r?.title,current:!0,fresh:!0})}}return b}function pT(o,p,r){let b=o-p,n=Math.min(Math.abs(b),r_+1);if(b===0)return{top:0,height:r,scale:1,opacity:1,z:20,at:"mid"};let c=jx-b_,a=1-n*bk,x=Math.abs(b)>r_?0:1-(n-1)*nk;if(b<0)return{top:-n_-b_-n*c,height:jx,scale:a,opacity:x,z:20-n,at:"up"};return{top:r+n_+(n-1)*c,height:jx,scale:a,opacity:x,z:20-n,at:"down"}}function cn(o){if(!o.msg){if(o.msgEl)o.msgEl.remove(),o.msgEl=null;return}if(!o.msgEl)o.msgEl=document.createElement("p"),o.msgEl.className="bp-vs-msg",o.msgEl.setAttribute("role","alert"),o.stack.append(o.msgEl);o.msgEl.textContent=o.msg,o.msgEl.style.top=`${Math.max(84,sb)+8}px`}function gi(o){let p=Math.max(84,sb),r=Math.max(0,Math.min(o.versions.length-1,o.focus));o.focus=r,o.cardEls.forEach(({el:a,card:x,index:h})=>{let i=o.opened&&!o.closing?pT(h,r,p):{top:0,height:p,scale:1,opacity:h===r?1:0,z:h===r?20:10,at:h===r?"mid":"up"},k=h-r;a.dataset.at=i.at,a.style.top=`${i.top}px`,a.style.height=`${i.height}px`,a.style.transform=`scale(${i.scale})`,a.style.opacity=String(i.opacity),a.style.zIndex=String(i.z),a.style.transitionDelay=o.opened&&!o.closing?"0s":`${Math.min(Math.abs(k),3)*0.03}s`,a.style.pointerEvents=i.opacity?"auto":"none";let g=h===r,O=o.metaEls.get(h);if(O){if(O.hidden=!g,g){let S=x.fresh?"":x.lastActiveAt?`最后动 ${oT(x.lastActiveAt)}`:"",C=x.current?"图上现在用的就是这一版":x.fresh?"":"停在这里一会儿就切到这一版";O.textContent=[S,C].filter(Boolean).join(" · ")}}});let b=o.rail.querySelectorAll("button");if(b[0])b[0].disabled=r<=0;if(b[1])b[1].disabled=r>=o.versions.length-1;let n=o.rail.querySelector("b");if(n)n.textContent=`${r+1} / ${o.versions.length}`;o.rail.querySelectorAll(".bp-vs-dots > i").forEach((a,x)=>{if(x===r)a.setAttribute("data-on","");else a.removeAttribute("data-on")}),cn(o)}function rT(o){o.rail.replaceChildren();let p=R("↑","");p.type="button",p.title="上一张",p.setAttribute("aria-label","上一张"),p.addEventListener("click",(a)=>{a.stopPropagation(),_c(o,-1)});let r=document.createElement("b"),b=R("↓","");b.type="button",b.title="下一张",b.setAttribute("aria-label","下一张"),b.addEventListener("click",(a)=>{a.stopPropagation(),_c(o,1)});let n=u("bp-vs-dots");n.setAttribute("aria-hidden","true"),o.versions.forEach((a,x)=>{let h=document.createElement("i");if(x===o.focus)h.setAttribute("data-on","");h.addEventListener("click",(i)=>{i.stopPropagation(),Oi(o,x)}),n.append(h)});let c=document.createElement("small");c.append(u("","滚轮或 ↑↓ 翻"),u("","Esc 收起")),o.rail.append(p,r,b,n,c)}function Ya(o){for(let p of o.cardEls)p.el.remove();o.cardEls=[],o.metaEls.clear(),o.versions.forEach((p,r)=>{let b=f("bp-vs-card"+(p.current?" is-current":"")+(p.fresh?" is-fresh":""));if(b.setAttribute("role","button"),b.setAttribute("aria-label",`第 ${p.number} 版`),p.current)b.setAttribute("aria-current","true");let n=f("bp-vs-head"),c=document.createElement("i");c.textContent=`v${p.number}`;let a=u("",p.fresh?"当前会话尚未开始":o1(p.createdAt??p.lastActiveAt));if(a.title=a.textContent??"",n.append(c,a),p.current){let i=document.createElement("em");i.textContent="正在用",n.append(i)}else if(p.running){let i=document.createElement("em");i.className="is-run",i.textContent="在后台跑",n.append(i)}let x=document.createElement("b");x.className="bp-vs-title",x.textContent=p.fresh?o.nodeTitle||`第 ${p.number} 版`:p.title||`第 ${p.number} 版的对话`,x.title=x.textContent;let h=document.createElement("p");h.className="bp-vs-meta",h.hidden=!0,b.append(n,x,h),b.addEventListener("click",(i)=>{if(i.stopPropagation(),o.focus!==r)Oi(o,r);else if(p.fresh)j0(o)}),o.cardEls.push({el:b,card:p,index:r}),o.metaEls.set(r,h),o.stack.insertBefore(b,o.rail)}),rT(o),gi(o)}function La(o){if(window.clearTimeout(o.switchTimer),!o.opened||o.closing)return;let p=o.versions[o.focus];if(!p||p.fresh)return;if(p.current||o.used===p.number)return;o.switchTimer=window.setTimeout(()=>{if(to!==o||o.closing)return;b1(o,p)},ck)}function Oi(o,p){let r=Math.max(0,Math.min(o.versions.length-1,p));if(r===o.focus){let n=o.versions[o.focus];if(n&&n.fresh)j0(o);else La(o);return}o.focus=r,gi(o);let b=o.versions[o.focus];if(b&&b.fresh)j0(o);else La(o)}function _c(o,p){Oi(o,o.focus+p)}function b1(o,p){let r=o.switchChain.catch(()=>{return}).then(async()=>{if(to!==o)return;if(o.used===p.number)return;o.msg="",cn(o);try{let b=await l("POST",`/nodes/${encodeURIComponent(o.nodeId)}/versions/switch`,{number:p.number});if(to!==o)return;if(b.status>=200&&b.status<300){o.used=p.number,o.versions=o.versions.map((c)=>({...c,current:c.number===p.number,fresh:c.number===p.number?!1:c.fresh}));let n=o.versions.findIndex((c)=>c.number===p.number);if(n>=0)o.focus=n;if(w){let c=w.nodes.map((a)=>a.id===o.nodeId?{...a,currentVersion:p.number,sessionId:p.sessionId??a.sessionId,versions:o.versions.map((x)=>({...x}))}:a);Go({...w,nodes:c})}ek(`${o.nodeTitle} 换成了第 ${p.number} 版`),Ya(o),e()}else o.msg=`切换版本失败：${D(b.json??{},b.status)}`,cn(o)}catch(b){o.msg=`切换版本失败：${K(b)}`,cn(o)}});return o.switchChain=r.catch(()=>{return}),r}async function j0(o){if(o.creating||o.closing)return;let p=o.versions[o.focus];if(!p||!p.fresh)return;o.creating=!0,window.clearTimeout(o.switchTimer);try{let r=await l("POST",`/nodes/${encodeURIComponent(o.nodeId)}/versions`,{});if(to!==o)return;if(r.status>=200&&r.status<300){let b=w?.nodes.find((x)=>x.id===o.nodeId),n=r.json??{},c=null,a;if(Array.isArray(n.versions))a=typeof n.currentVersion==="number"?n.currentVersion:void 0,c=pa(n.versions,a,b);else if(n.node&&Array.isArray(n.node.versions))a=typeof n.node.currentVersion==="number"?n.node.currentVersion:void 0,c=pa(n.node.versions,a,b);if(!c){let x=await l("GET",`/nodes/${encodeURIComponent(o.nodeId)}/versions`);if(x.status>=200&&x.status<300&&x.json&&Array.isArray(x.json.versions))a=typeof x.json.currentVersion==="number"?x.json.currentVersion:a,c=pa(x.json.versions,a,b)}if(c&&c.length>0){o.versions=c;let x=c.find((i)=>i.current);o.used=x?.number??null;let h=c.findIndex((i)=>i.current===!0);o.focus=h>=0?h:Math.max(0,c.findIndex((i)=>i.number===p.number))}else{o.versions=o.versions.map((h)=>h.number===p.number?{...h,fresh:!1,current:!0}:{...h,current:!1,fresh:h.fresh});let x=o.versions.findIndex((h)=>h.number===p.number);o.focus=x>=0?x:o.focus,o.used=p.number}o.msg="",Ya(o),e()}else o.msg=`新建版本失败：${D(r.json??{},r.status)}`,cn(o)}catch(r){o.msg=`新建版本失败：${K(r)}`,cn(o)}finally{o.creating=!1}}function n1(o){if(window.clearTimeout(o.switchTimer),document.removeEventListener("keydown",c1,!0),o.root.remove(),to===o)to=null}function c1(o){let p=to;if(!p)return;if(o.key==="Escape")o.preventDefault(),o.stopPropagation(),Da();else if(o.key==="ArrowUp")o.preventDefault(),o.stopPropagation(),_c(p,-1);else if(o.key==="ArrowDown")o.preventDefault(),o.stopPropagation(),_c(p,1)}function Da(o=!1){let p=to;if(!p)return Promise.resolve();if(p.closing)return p.switchChain.catch(()=>{return});p.closing=!0,window.clearTimeout(p.switchTimer);let r=()=>{p.root.dataset.closing="",delete p.root.dataset.open;let n=typeof window.matchMedia==="function"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;window.setTimeout(()=>{if(to===p)n1(p)},o||n?0:260)};if(o)return r(),Promise.resolve();let b=p.versions[p.focus];if(b&&!b.fresh&&!b.current)return b1(p,b).finally(r);return p.switchChain.catch(()=>{return}).finally(r)}async function bT(o){try{let p=await l("GET",`/nodes/${encodeURIComponent(o.nodeId)}/versions`);if(to!==o||o.closing)return;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.versions)){let r=w?.nodes.find((c)=>c.id===o.nodeId),b=typeof p.json.currentVersion==="number"?p.json.currentVersion:void 0,n=pa(p.json.versions,b,r);if(n.length>0){o.versions=n;let c=n.find((x)=>x.current);o.used=c&&!c.fresh?c.number:null;let a=n.findIndex((x)=>x.current===!0);if(o.focus=a>=0?a:0,!o.closing)Ya(o),La(o)}}}catch{}}function nT(o){if(to&&to.nodeId===o){Da();return}if(to)n1(to);let p=w?.nodes.find((O)=>O.id===o),r=$p.get(o);if(!p||!r)return;Pr();let b=Math.max(84,sb),n=f("bp-vs"),c=f("bp-vs-dim");c.addEventListener("pointerdown",(O)=>{O.stopPropagation(),Da()});let a=f("bp-vs-stack");a.tabIndex=-1,a.setAttribute("role","dialog"),a.setAttribute("aria-modal","true"),a.setAttribute("aria-label",`${p.title} 的版本`),a.style.left=`${r.x}px`,a.style.top=`${r.y}px`,a.style.width=`${zr}px`,a.style.height=`${b}px`,a.addEventListener("pointerdown",(O)=>O.stopPropagation()),a.addEventListener("click",(O)=>O.stopPropagation());let x=f("bp-vs-rail");x.style.left=`${zr+12}px`;let h=r1(p),i=Math.max(0,h.findIndex((O)=>O.current===!0)),k={nodeId:o,nodeTitle:p.title,root:n,stack:a,rail:x,msgEl:null,versions:h,focus:i,opened:!1,closing:!1,msg:"",used:h[i]&&!h[i].fresh?h[i].number:null,creating:!1,wheelAcc:0,wheelAt:0,switchTimer:0,switchChain:Promise.resolve(),cardEls:[],metaEls:new Map};to=k,a.addEventListener("wheel",(O)=>{O.preventDefault(),O.stopPropagation();let S=performance.now();if(S-k.wheelAt<140)return;if(k.wheelAcc+=O.deltaY,Math.abs(k.wheelAcc)>=40)_c(k,k.wheelAcc>0?1:-1),k.wheelAcc=0,k.wheelAt=S},{passive:!1}),n.append(c,a),n.addEventListener("wheel",(O)=>{O.preventDefault(),O.stopPropagation()},{passive:!1}),a.append(x),Sr.append(n),Ya(k),document.addEventListener("keydown",c1,!0);try{a.focus({preventScroll:!0})}catch{a.focus()}let g=typeof requestAnimationFrame==="function"?requestAnimationFrame:(O)=>window.setTimeout(()=>O(Date.now()),16);g(()=>g(()=>{if(to!==k)return;k.opened=!0,n.dataset.open="",n.removeAttribute("data-closing"),gi(k),La(k)})),bT(k)}function Si(){if(Wp=[],ya=null,ka="",Mp)Mp.replaceChildren(),Mp.hidden=!0}function cT(){if(Wp.length===0&&ka===""&&ya===null)return;Si()}async function a1(o){let p;try{p=await l("GET",`/nodes/${encodeURIComponent(o)}/pending`)}catch(r){oc(`服务不可用：${K(r)}`);return}if(W!==o)return;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.pending))Wp=p.json.pending,ya=o,x1();else if(p.status!==404)$(`读取待办失败：${D(p.json??{},p.status)}`,"error")}function x1(){let o=JSON.stringify(Wp);if(o===ka)return;if(ka=o,Mp.replaceChildren(),Mp.hidden=Wp.length===0,Wp.length===0)return;Mp.append(f("bp-pending-title",`待处理（${Wp.length}）`));let p=ya;for(let r of Wp)Mp.append(r.kind==="permission"?f1(r,p):h1(r,p))}function i1(o,p){return`${o??""}::${p}`}function f1(o,p){let r=f("bp-pending-card");r.dataset.pendingKind="permission",r.dataset.pendingId=o.id;let b=f("bp-pending-head");if(b.append(u("bp-pending-kind","权限请求"),u("bp-pending-action",o.action||"unknown")),r.append(b),o.message)r.append(f("bp-pending-msg",o.message));let n=Array.isArray(o.resources)?o.resources:[];if(n.length>0){let i=f("bp-pending-resources");for(let k of n)i.append(f("bp-pending-resource",String(k)));r.append(i)}let c=f("bp-pending-actions"),a=R("批准 (once)","bp-btn bp-btn-primary bp-sm");a.addEventListener("click",()=>void pc(o,{decision:"once"},{nodeId:p}));let x=R("总是允许 (always)","bp-btn bp-sm");x.addEventListener("click",()=>void pc(o,{decision:"always"},{nodeId:p}));let h=R("拒绝 (reject)","bp-btn bp-btn-danger bp-sm");return h.addEventListener("click",()=>void pc(o,{decision:"reject"},{nodeId:p})),c.append(a,x,h),r.append(c),r}function S_(o){if(o===void 0||o===null)return"";if(Array.isArray(o))return o.map(String).join(",");return String(o)}function Ei(o,p){if(o.hidden)return!1;if(!Array.isArray(o.when)||o.when.length===0)return!0;for(let r of o.when){if(!r||typeof r.key!=="string")continue;let b=S_(p[r.key])===S_(r.value);if(r.op==="eq"&&!b)return!1;if(r.op==="neq"&&b)return!1}return!0}function _1(o){let p={};for(let r of o)p[r.field.key]=r.read();return p}function aT(o,p){if(o.type==="boolean")return p.checked;if(o.type==="multiselect")return Array.from(p.selectedOptions).map((b)=>b.value);return p.value}function xT(o,p,r,b){let n=f("bp-form-field");n.dataset.fieldKey=p.key;let c=p.title||p.key,a=r[p.key]!==void 0?r[p.key]:p.default;if(p.type==="external"){if(n.append(f("bp-form-label",`${c}（外部内容，无需填写）`)),p.description)n.append(f("bp-form-desc",p.description));if(typeof p.url==="string"&&p.url){let k=document.createElement("a");k.href=p.url,k.target="_blank",k.rel="noreferrer",k.textContent=p.url,k.className="bp-form-link",n.append(k)}return null}let x;if(p.type==="boolean"){let k=document.createElement("label");k.className="bp-form-check";let g=document.createElement("input");if(g.type="checkbox",g.checked=a===!0,k.append(g,u("",c)),n.append(k),p.description)n.append(f("bp-form-desc",p.description));x=g}else{let k=document.createElement("label");if(k.className="bp-form-label",k.textContent=`${c}${p.required?" *":""}`,n.append(k),p.type==="string"&&Array.isArray(p.options)&&p.options.length>0){let g=document.createElement("select");g.className="bp-input";let O=document.createElement("option");O.value="",O.textContent=p.required?"请选择…":"（不填写）",g.append(O);for(let C of p.options){let G=document.createElement("option");if(G.value=String(C.value),G.textContent=C.label||C.value,C.description)G.title=C.description;g.append(G)}let S=typeof a==="string"?a:"";if(g.value=S,g.value!==S)g.value="";x=g}else if(p.type==="multiselect"){let g=document.createElement("select");g.className="bp-input",g.multiple=!0;let O=Array.isArray(p.options)?p.options:[];g.size=Math.min(Math.max(O.length,2),5);let S=new Set(Array.isArray(a)?a.map(String):[]);for(let C of O){let G=document.createElement("option");if(G.value=String(C.value),G.textContent=C.label||C.value,C.description)G.title=C.description;G.selected=S.has(String(C.value)),g.append(G)}x=g}else if(p.type==="number"||p.type==="integer"){let g=document.createElement("input");if(g.type="number",g.className="bp-input",g.step=p.type==="integer"?"1":"any",typeof p.minimum==="number")g.min=String(p.minimum);if(typeof p.maximum==="number")g.max=String(p.maximum);g.value=typeof a==="number"||typeof a==="string"?String(a):"",x=g}else{let g=document.createElement("input");if(g.type=p.format==="email"?"email":p.format==="uri"?"url":p.format==="date"?"date":p.format==="date-time"?"datetime-local":"text",g.className="bp-input",p.placeholder)g.placeholder=p.placeholder;if(typeof p.minLength==="number")g.minLength=p.minLength;if(typeof p.maxLength==="number")g.maxLength=p.maxLength;g.value=typeof a==="string"?a:"",x=g}if(n.append(x),p.description)n.append(f("bp-form-desc",p.description))}let h;h={field:p,wrap:n,read:()=>aT(p,x)};let i=()=>{let k=Ta.get(o)??{};k[p.key]=h.read(),Ta.set(o,k);let g={};for(let O of b)g[O.field.key]=O.read();g[p.key]=h.read();for(let O of b)O.wrap.hidden=!Ei(O.field,g)};return x.addEventListener("input",i),x.addEventListener("change",i),b.push(h),h}function iT(o){let p={},r=_1(o);for(let b of o){let n=b.field;if(!Ei(n,r))continue;let c=n.title||n.key,a=r[n.key];if(n.type==="string"){let x=typeof a==="string"?a:a===void 0||a===null?"":String(a);if(x===""){if(n.required)return{answer:p,error:`请填写「${c}」`};continue}p[n.key]=x}else if(n.type==="number"||n.type==="integer"){let x=typeof a==="string"?a.trim():a===void 0||a===null?"":String(a);if(x===""){if(n.required)return{answer:p,error:`请填写「${c}」`};continue}let h=Number(x);if(!Number.isFinite(h))return{answer:p,error:`「${c}」必须是数字`};if(n.type==="integer"&&!Number.isInteger(h))return{answer:p,error:`「${c}」必须是整数`};p[n.key]=h}else if(n.type==="boolean")p[n.key]=a===!0;else if(n.type==="multiselect"){let x=Array.isArray(a)?a.map(String):[];if(x.length===0){if(n.required)return{answer:p,error:`请至少选择一项「${c}」`};continue}p[n.key]=x}else if(typeof a==="string"&&a!=="")p[n.key]=a;else if(n.required)return{answer:p,error:`请填写「${c}」`}}return{answer:p}}function h1(o,p){let r=o.form??{id:o.id,title:o.title??"",fields:[]},b=r.title||o.title||o.id,n=f("bp-pending-card");n.dataset.pendingKind="form",n.dataset.pendingId=o.id;let c=f("bp-pending-head");c.append(u("bp-pending-kind","表单"),u("bp-pending-action",b)),n.append(c);let a=i1(p,o.id),x=Ta.get(a)??{},h=[],i=f("bp-form-fields"),k=Array.isArray(r.fields)?r.fields:[];for(let G of k){if(!G||typeof G.key!=="string"||G.hidden)continue;let X=xT(a,G,x,h);if(X)i.append(X.wrap)}if(h.length===0)i.append(f("bp-form-desc","这个表单没有可填写的字段，可直接提交。"));let g=_1(h);for(let G of h)G.wrap.hidden=!Ei(G.field,g);n.append(i);let O=f("bp-pending-actions"),S=R("提交","bp-btn bp-btn-primary bp-sm");S.addEventListener("click",()=>{let G=iT(h);if(G.error){let X=`表单「${b}」：${G.error}`;if(p&&!Jo.hidden)Zo(X);else $(X,"error");return}pc(o,{body:{answer:G.answer}},{nodeId:p})});let C=R("取消表单","bp-btn bp-sm");return C.addEventListener("click",()=>void pc(o,{cancel:!0},{nodeId:p})),O.append(S,C),n.append(O),n}function E_(o,p,r){for(let b of[Mp,ab]){if(!b)continue;for(let n of b.querySelectorAll(".bp-pending-card")){if(n.dataset.pendingKind!==o||n.dataset.pendingId!==p)continue;for(let c of n.querySelectorAll("button, input, select"))c.disabled=r;n.classList.toggle("bp-pending-busy",r)}}}async function pc(o,p,r={}){let b=r.nodeId!==void 0?r.nodeId:W;if(!b)return;let n=`reply:${o.kind}:${o.id}`;if(A.has(n))return;A.add(n),E_(o.kind,o.id,!0);let c={kind:o.kind,id:o.id,...p};try{let a=await l("POST",`/nodes/${encodeURIComponent(b)}/reply`,c);if(a.status>=200&&a.status<300){if(W===b){if(Wp=Wp.filter((h)=>!(h.kind===o.kind&&h.id===o.id)),x1(),w?.nodes.find((h)=>h.id===b))rp()}if(!Jo.hidden)ir=ir.filter((x)=>!(x.nodeId===b&&x.kind===o.kind&&x.id===o.id)),ma(),Zo(null);Ta.delete(i1(b,o.id)),e()}else{let x=`提交失败：${D(a.json??{},a.status)}`;if(!Jo.hidden)Zo(x);else $(x,"error")}}catch(a){let x=`提交失败：${K(a)}`;if(!Jo.hidden)Zo(x);else $(x,"error")}finally{A.delete(n),E_(o.kind,o.id,!1),B()}}function k1(o){return o.status==="running"||o.status==="waiting"||(o.pendingCount??0)>0}function Ai(){if(ib=null,Ob=null,Sa="",mc=null,Vo)Vo.hidden=!0,Vo.scrollTop=0;if(Qp)Qp.replaceChildren();if(mp)mp.textContent="",mp.classList.remove("bp-placeholder-text");if(Eb)Eb.textContent="";if(Dp)Dp.hidden=!0}function T1(){if(ib=null,Ob=null,Sa="",Vo)Vo.hidden=!0;if(Qp)Qp.replaceChildren();if(mp)mp.textContent="",mp.classList.remove("bp-placeholder-text");if(Eb)Eb.textContent="";if(Dp)Dp.hidden=!0}async function fT(){if(!ca||b0)return;let o=W;if(!o)return;let p=w?.nodes.find((r)=>r.id===o);if(!p||!k1(p)){if(ib||Ob)T1();return}b0=!0;try{let r;try{r=await l("GET",`/nodes/${encodeURIComponent(o)}/live`)}catch{return}if(W!==o)return;if(r.status>=200&&r.status<300&&r.json&&typeof r.json==="object"){if(ib=r.json,Ob=o,_T(),ib.status==="idle"&&p.status!=="idle")e()}}finally{b0=!1}}function _T(){let o=ib,p=Ob;if(!o||!p||W!==p)return;let r=o.current??{text:"",reasoning:"",tools:[]},b=Array.isArray(r.tools)?r.tools:[],n=typeof r.text==="string"?r.text:"",c=typeof r.reasoning==="string"?r.reasoning:"",a=typeof o.status==="string"?o.status:"";Vo.hidden=!1,Y0.textContent=a==="waiting"?"实时输出（等待批准/答复）":"实时输出";let x=JSON.stringify([p,a,n,c,b.map((k)=>[k.name,k.state,k.detail??""])]);if(x===Sa)return;let h=Vo.scrollHeight-Vo.scrollTop-Vo.clientHeight<48;Sa=x,Qp.hidden=b.length===0,Qp.replaceChildren();for(let k of b){let g=f("bp-liveout-tool");g.dataset.state=k.state;let O=k.name||"tool";g.textContent=`[tool] ${O} ${k.state}${k.detail?" · "+k.detail:""}`,g.title=g.textContent,Qp.append(g)}Dp.hidden=c==="",Eb.textContent=c;let i=!n&&b.length===0&&!c;if(mp.textContent=i?"等待模型输出…":n,mp.classList.toggle("bp-placeholder-text",i),h)Vo.scrollTop=Vo.scrollHeight}async function Ja(o){let p;try{p=await l("GET",`/nodes/${encodeURIComponent(o)}/messages`)}catch(r){oc(`服务不可用：${K(r)}`);return}if(W!==o)return;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.messages))A_(o,p.json.messages);else if(p.status===400&&p.json?.error==="no-session")A_(o,[]);else if(p.status!==404)$(`读取消息失败：${D(p.json??{},p.status)}`,"error")}function A_(o,p){let r=JSON.stringify(p),b=fa===o;if(b&&r===ia)return;let n=!b||ap.scrollHeight-ap.scrollTop-ap.clientHeight<48;if(ia=r,fa=o,ap.replaceChildren(),p.length===0){ap.append(f("bp-msg-empty","还没有消息。点击「运行」让节点开始工作，或在下方发送消息。"));return}for(let c of p)ap.append(hT(c));if(n)ap.scrollTop=ap.scrollHeight}function hT(o){let p=o.role==="user"||o.role==="assistant"?o.role:"other",r=f(`bp-msg bp-msg-${p}`),b=f("bp-bubble"),n=typeof o.text==="string"?o.text:"",c=Array.isArray(o.tools)?o.tools:[];if(n)b.append(f("bp-msg-text",n));for(let a of c)b.append(f("bp-tool",`[tool] ${a}`));if(!n&&c.length===0)b.append(f("bp-tool","…"));return r.append(b),r}async function Xn(o,p){let r=`${p}:${o}`;if(A.has(r))return;A.add(r),B();let b=w?.nodes.find((x)=>x.id===o),n=p==="run"&&b?.status==="error",c=p==="stop"?"stop":"start",a=p==="stop"?"停止":n?"重试":"启动";try{let x=await l("POST",`/nodes/${encodeURIComponent(o)}/${c}`);if(!(x.status>=200&&x.status<300))$(`${a}失败：${D(x.json??{},x.status)}`,"error")}catch(x){$(`${a}失败：${K(x)}`,"error")}finally{A.delete(r),B(),e()}}async function w_(o){if(A.has("start-all")||A.has("stop-all"))return;A.add(o),B();let p=o==="start-all"?"全部启动":"全部停止";try{let r=await l("POST",`/${o}`);if(r.status>=200&&r.status<300){let n=((r.json??{}).results??[]).filter((c)=>!c.ok);if(n.length>0){let c=n[0],a=`${c.title??c.id}：${c.error??"失败"}${c.detail?" — "+c.detail:""}`;$(`${p}：${n.length} 个节点失败（${a}）`,"warn",8000)}}else $(`${p}失败：${D(r.json??{},r.status)}`,"error")}catch(r){$(`${p}失败：${K(r)}`,"error")}finally{A.delete(o),B(),e()}}async function kT(){if(A.has("layout"))return;let p=kc().filter((b)=>{if(mb.has(b.id))return!0;let n=b.position;return!!n&&Number.isFinite(n.x)&&Number.isFinite(n.y)});if(p.length===0){if(mb.clear(),xa="",w)Go(w);Pa(),$("所有节点已经在自动横排布局","ok",2500);return}A.add("layout"),B();let r=0;try{for(let b of p)try{let n=await l("PATCH",`/nodes/${encodeURIComponent(b.id)}`,{position:null});if(n.status>=200&&n.status<300)mb.delete(b.id);else r+=1}catch{r+=1}}finally{if(A.delete("layout"),xa="",B(),r>0)$(`横排：${r} 个节点的位置没能重置（保留原位置）`,"error",6000);else $("已清除手动位置，恢复自动横排布局","ok",3000);await e(),window.setTimeout(()=>Pa(),30)}}async function t_(){let o=W;if(!o)return;let p=_p.value.trim();if(!p){_p.focus();return}if(A.has("say"))return;A.add("say"),B();try{let r=await l("POST",`/nodes/${encodeURIComponent(o)}/say`,{text:p});if(r.status>=200&&r.status<300){if(W===o)_p.value="";await Ja(o),e()}else $(`发送失败：${D(r.json??{},r.status)}`,"error")}catch(r){$(`发送失败：${K(r)}`,"error")}finally{A.delete("say"),B()}}function wb(){if(wp===null)return;wp=null,window.clearTimeout(M0),Sb.textContent="删除节点",bb.hidden=!0,hb.checked=!1}function g1(o){return wp!==null&&wp.nodeId===o&&Date.now()<wp.expireAt}function O1(){window.clearTimeout(M0),M0=window.setTimeout(()=>{let o=wp;if(!o||Date.now()<o.expireAt)return;wb()},bi+50)}function TT(){if(!wp)return;wp.expireAt=Date.now()+bi,O1()}function gT(){let o=W;if(!o)return;if(g1(o)){let p=hb.checked;wb(),S1(o,p);return}wp={nodeId:o,expireAt:Date.now()+bi},O1(),hb.checked=!1,bb.hidden=!1,Sb.textContent="再点一次确认删除"}async function S1(o,p){let r=`del:${o}`;if(A.has(r))return;A.add(r),B();try{let b=await l("DELETE",`/nodes/${encodeURIComponent(o)}`,{deleteSession:p});if(b.status>=200&&b.status<300){let n=b.json??{};if(typeof n.sessionDeleteError==="string"&&n.sessionDeleteError)$(`节点已移入回收站，但删除 OpenCode 会话失败：${n.sessionDeleteError}`,"warn",8000);if(W===o)ic();if(e(),!Jp.hidden)Oc()}else $(`删除失败：${D(b.json??{},b.status)}`,"error")}catch(b){$(`删除失败：${K(b)}`,"error")}finally{A.delete(r),B()}}function wi(){if(gp=null,zp=null,Or)Or.hidden=!0,Or.textContent=""}function Yn(){if(!Or)return;Or.hidden=!zp,Or.textContent=zp??""}function OT(){let o=W;if(!o)return;let p=w?.nodes.find((r)=>r.id===o);if(!p)return;wb(),gp=o,zp=null,xp.value=p.title,Gr.value=p.prompt,rp(),B(),xp.focus()}function g0(){if(gp===null)return;gp=null,zp=null,rp(),B()}async function O0(){let o=gp;if(!o)return;let p=`edit:${o}`;if(A.has(p))return;let r=xp.value.trim();if(!r){zp="节点名称不能为空",Yn(),B(),xp.focus();return}A.add(p),zp=null,Yn(),B();try{let b=await l("PATCH",`/nodes/${encodeURIComponent(o)}`,{title:r,prompt:Gr.value.trim()}),n=b.json?.node;if(b.status>=200&&b.status<300&&n&&n.id===o){if(gp===o)gp=null,zp=null;if(w){let c=w.nodes.map((a)=>a.id===o?{...a,title:n.title,prompt:n.prompt}:a);Go({...w,nodes:c})}e()}else if(gp===o)zp=`保存失败：${D(b.json??{},b.status)}`,Yn()}catch(b){if(gp===o)zp=`保存失败：${K(b)}`,Yn()}finally{A.delete(p),B()}}function E1(){if(!fb)return;ci(fb,`回收站 (${ni})`),fb.title="打开回收站"}function ST(o){if(typeof o!=="number"||!Number.isFinite(o))return"";let p=new Date(o),r=(b)=>String(b).padStart(2,"0");return`${p.getFullYear()}-${r(p.getMonth()+1)}-${r(p.getDate())} ${r(p.getHours())}:${r(p.getMinutes())}:${r(p.getSeconds())}`}function ET(){Jp.hidden=!1,Lr(),Oc()}function S0(){Jp.hidden=!0}async function Oc(){let o;try{o=await l("GET","/trash")}catch(p){$(`读取回收站失败：${K(p)}`,"error");return}if(!(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.items))){$(`读取回收站失败：${D(o.json??{},o.status)}`,"error");return}Qb=o.json.items,ni=Qb.length,E1(),Lr()}function Lr(){if(!yb)return;if(yb.replaceChildren(),Qb.length===0)yb.append(f("bp-trash-empty","回收站是空的"));else for(let o of Qb)yb.append(AT(o));Ma.disabled=op||Qb.length===0,eb.disabled=op}function AT(o){let p=f("bp-trash-item");p.dataset.trashId=o.id;let r=f("bp-trash-item-head"),b=u("bp-trash-item-title",o.title);b.title=o.title,r.append(b);let n=f("bp-trash-item-meta"),c=u("",`删除时间：${ST(o.deletedAt)}`);c.title=String(o.deletedAt);let a=u("",o.sessionId?"已绑定 OpenCode 会话":"未绑定会话");if(o.sessionId)a.title=o.sessionId;n.append(c,a);let x=f("bp-trash-item-actions"),h=R("恢复","bp-btn bp-btn-primary bp-sm");h.disabled=op,h.addEventListener("click",()=>void wT(o.id));let i=R("彻底删除","bp-btn bp-btn-danger bp-sm");return i.disabled=op,i.addEventListener("click",()=>void tT(o.id)),x.append(h,i),p.append(r,n,x),p}async function wT(o){if(op)return;op=!0,Lr();try{let p=await l("POST",`/trash/${encodeURIComponent(o)}/restore`);if(p.status>=200&&p.status<300)await Oc(),e();else $(`恢复失败：${D(p.json??{},p.status)}`,"error")}catch(p){$(`恢复失败：${K(p)}`,"error")}finally{op=!1,Lr()}}async function tT(o){if(op)return;let p=eb.checked;op=!0,Lr();try{let r=await l("DELETE",`/trash/${encodeURIComponent(o)}`,{deleteSession:p});if(r.status>=200&&r.status<300){let b=r.json??{};if(typeof b.sessionDeleteError==="string"&&b.sessionDeleteError)$(`节点已彻底删除，但删除 OpenCode 会话失败：${b.sessionDeleteError}`,"warn",8000);await Oc(),e()}else $(`彻底删除失败：${D(r.json??{},r.status)}`,"error")}catch(r){$(`彻底删除失败：${K(r)}`,"error")}finally{op=!1,Lr()}}async function sT(){if(op||Qb.length===0)return;let o=eb.checked;op=!0,Lr();try{let p=await l("POST","/trash/empty",{deleteSession:o});if(p.status>=200&&p.status<300){let r=p.json??{},b=Array.isArray(r.sessionDeleteErrors)?r.sessionDeleteErrors.length:0;if(b>0)$(`回收站已清空：移除 ${r.removed??0} 个节点，删除 ${r.sessionsDeleted??0} 个会话，${b} 个会话删除失败`,"warn",8000);await Oc(),e()}else $(`清空回收站失败：${D(p.json??{},p.status)}`,"error")}catch(p){$(`清空回收站失败：${K(p)}`,"error")}finally{op=!1,Lr()}}function A1(o){return o?`?directory=${encodeURIComponent(o)}`:""}function UT(o){let p=String(o??"").trim();if(!p)return"";let r=(Array.isArray(Qo)?Qo:[]).find((b)=>b.directory===p);if(r){let b=(r.displayName||r.name||wr(r.directory)).trim();if(b)return b}return wr(p)}function Sc(o){if(Y||!o)return"";let p=w?.nodes.find((b)=>b.id===o);if(!p)return"";let r=p.directory??Ip;return UT(r)}function uT(){if(!Y)return{inbox:l_,receipts:P_};let o=0,p=0;for(let r of w?.nodes??[]){if(r.directory!==Y)continue;o+=Number(r.pendingCount??0),p+=Number(r.receiptCount??0)}return{inbox:o,receipts:p}}function Za(){if(!Tb)return;let o=uT();ci(Tb,`收件箱 (${o.inbox+o.receipts})`),Tb.title=Y?"打开收件箱（当前项目的待处理权限/表单与节点收件）":"打开收件箱（待处理的权限/表单与节点收件）"}function Qa(){ir=[],Op=[],I0="",X0="",d0="",ga="",ma(),Ec(),ja(),Tn(),Za()}function Zo(o){if(!on)return;on.textContent=o??"",on.hidden=!o}function q0(){Zo(null),Jo.hidden=!1,ma(),Ec(),kn()}function E0(){Jo.hidden=!0,Zo(null)}async function kn(){let o=++a_,p=Y,r=A1(p),[b,n]=await Promise.allSettled([l("GET",`/inbox${r}`),l("GET",`/receipts${r}`)]);if(o!==a_||p!==Y)return;let c=!Jo.hidden,a=!1;if(b.status==="rejected"){if(c)Zo(`读取收件箱失败：${K(b.reason)}`)}else{let x=b.value;if(x.status>=200&&x.status<300&&x.json&&Array.isArray(x.json.items))ir=x.json.items,ma(),a=!0;else if(c)Zo(`读取收件箱失败：${D(x.json??{},x.status)}`)}if(n.status==="rejected"){if(c)Zo(`读取节点收件失败：${K(n.reason)}`)}else{let x=n.value;if(x.status>=200&&x.status<300&&x.json&&Array.isArray(x.json.receipts))Op=x.json.receipts,Ec(),ja();else if(a&&c)Zo(`读取节点收件失败：${D(x.json??{},x.status)}`)}Tn(),Za()}function RT(){try{let o=sessionStorage.getItem(X_);if(!o)return;let p=JSON.parse(o);if(Array.isArray(p)){for(let r of p)if(typeof r==="string"&&r)aa.add(r)}}catch{}}function CT(){try{sessionStorage.setItem(X_,JSON.stringify([...aa]))}catch{}}function GT(){let o=[];for(let p of Op)o.push({key:`r:${p.id}`,label:t1(p),receipt:p});for(let p of ir){let r=typeof p.nodeNumber==="number"&&p.nodeNumber>0?`N${p.nodeNumber}`:"",b=p.nodeTitle||p.nodeId,n=p.kind==="permission"?"待批准":p.kind==="form"?"待填表":"";o.push({key:`p:${p.nodeId}:${p.kind}:${p.id}`,label:`${r?`${r} `:""}${b}${n?` · ${n}`:""}`,entry:p})}return o}function dT(o){let p=o.receipt?.nodeId??o.entry?.nodeId??"";if(!p)return;let r=w?.nodes.find((n)=>n.id===p);if(!r){$("这条提醒对应的节点不存在或已删除","warn",4000);return}let b=r.directory??Ip;if(Y&&Y!==b){if(Y=b,pi="",mo="",Qa(),w)Go(w);kn()}if(Va(p),(r.pendingCount??0)>0)a1(p)}function w1(){if(!fr||!jp)return;let o=jp.querySelector(".bp-float-top");if(!o)return;fr.style.top=`${o.offsetTop+o.offsetHeight+10}px`}function Tn(){if(!fr)return;w1();let o=GT(),p=(c)=>Sc(c.receipt?.nodeId??c.entry?.nodeId),r=o.filter((c)=>!aa.has(c.key)),b=JSON.stringify([Y,r.map((c)=>[c.key,c.label,p(c)]),o.map((c)=>c.key)]);if(b===d0)return;if(d0=b,r.length===0){fr.hidden=!0,mn.replaceChildren();return}fr.hidden=!1;let n=r.filter((c)=>c.receipt&&c.receipt.kind==="confirm").length;P0.textContent=`待你 ${r.length}`,Ea.textContent=`待确认 ${n}`,Ea.hidden=n===0,mn.replaceChildren();for(let c of r){let a=f("bp-rail-row");a.dataset.railKey=c.key;let x=u("bp-rail-box");x.setAttribute("aria-hidden","true");let h=R("","bp-rail-main"),i=p(c);if(i){let O=u("bp-project-badge",i);O.title=i,h.append(O)}let k=u("bp-rail-label",c.label);k.title=c.label,h.append(k,u("bp-rail-arrow","→")),h.title=i?`${i} · 打开 ${c.label}`:`打开 ${c.label}`,h.addEventListener("click",()=>dT(c));let g=R("×","bp-rail-x");g.title="忽略这条提醒（收件箱里仍在）",g.setAttribute("aria-label",`忽略提醒 ${c.label}`),g.addEventListener("click",(O)=>{O.stopPropagation(),aa.add(c.key),CT(),Tn()}),a.append(x,h,g),mn.append(a)}}function ma(){if(!ab)return;let o=ir.map((r)=>Sc(r.nodeId)),p=JSON.stringify([Y,ir,o]);if(p===I0)return;if(I0=p,ab.replaceChildren(),ir.length===0){ab.append(f("bp-inbox-empty","收件箱是空的"));return}for(let r of ir)ab.append($T(r))}function $T(o){let p=f("bp-inbox-item");p.dataset.inboxNodeId=o.nodeId;let r=f("bp-inbox-item-head"),b=Sc(o.nodeId);if(b){let c=u("bp-project-badge",b);c.title=b,r.append(c)}let n=u("bp-inbox-item-title",o.nodeTitle||o.nodeId);return n.title=o.nodeTitle||o.nodeId,r.append(n),p.append(r),p.append(o.kind==="permission"?f1(o,o.nodeId):h1(o,o.nodeId)),p}function t1(o){let p=o.numberLabel??(typeof o.nodeNumber==="number"&&o.nodeNumber>0?`N${o.nodeNumber}`:""),r=o.nodeTitle?`「${o.nodeTitle}」`:"";return`${p}${r}`.trim()||o.nodeId}function Ec(){if(!Hb)return;let o=Op.map((b)=>Sc(b.nodeId)),p=JSON.stringify([Y,Op,o]);if(p===X0)return;if(X0=p,Ia)Ia.textContent=`节点收件（${Op.length}）`;if(Hb.replaceChildren(),Op.length===0){Hb.append(f("bp-inbox-empty","没有待收件的节点消息"));return}let r=Y==="";for(let b of Op)Hb.append(s1(b,Zo,r))}function s1(o,p=Zo,r=!1){let b=f("bp-receipt-item");b.dataset.receiptId=o.id,b.dataset.kind=o.kind;let n=f("bp-inbox-item-head"),c=t1(o),a=u("bp-receipt-tag",o.kind==="answer"?"答":"定");a.title=o.kind==="answer"?"它在问你，等你回复":"它在等你知晓/确认";let x=r?Sc(o.nodeId):"";if(x){let g=u("bp-project-badge",x);g.title=x,n.append(g)}let h=u("bp-inbox-item-title",c);h.title=c,n.append(a,h);let i=f("bp-receipt-text",o.text||"（没有文本）");if(o.kind==="answer")i.classList.add("bp-receipt-question");i.title=o.text||"",b.append(n,i);let k=A.has(`receipt:${o.id}`);if(o.kind==="answer"){let g=f("bp-receipt-actions"),O=document.createElement("textarea");O.className="bp-textarea bp-receipt-input",O.rows=1,O.placeholder="回复它…（Ctrl+Enter 发送）",O.setAttribute("aria-label",`回复 ${c}`),O.value=Jc.get(o.id)??"";let S=R("回复","bp-btn bp-btn-primary bp-sm"),C=()=>{S.disabled=!O.value.trim()||A.has(`receipt:${o.id}`)};O.addEventListener("input",()=>{Jc.set(o.id,O.value),C()});let G=()=>{if(S.disabled)return;NT(o,O,S,p)};S.addEventListener("click",G),O.addEventListener("keydown",(P)=>{if(P.key==="Enter"&&(P.ctrlKey||P.metaKey))P.preventDefault(),G()});let X=f("bp-receipt-quick");for(let P of yh){let J=R(P,"bp-btn bp-sm bp-receipt-quick-btn");J.title=`把「${P}」填入回复框，可修改后再点「回复」`,J.addEventListener("click",()=>{O.value=P,Jc.set(o.id,P),O.focus();let V=O.value.length;try{O.setSelectionRange(V,V)}catch{}C()}),X.append(J)}C(),g.append(O,S),b.append(X,g)}else{let g=f("bp-receipt-actions"),O=R("知道了","bp-btn bp-sm");O.title="看过即完成（待确认收件）",O.disabled=k,O.addEventListener("click",()=>void MT(o,O,p)),g.append(O),b.append(g)}return b}function U1(o){Op=Op.filter((p)=>p.id!==o),Jc.delete(o),Ec(),ja(),Tn()}async function NT(o,p,r,b=Zo){let n=p.value.trim();if(!n)return;let c=`receipt:${o.id}`;if(A.has(c))return;A.add(c),r.disabled=!0;try{let a=await l("POST",`/nodes/${encodeURIComponent(o.nodeId)}/receipts/reply`,{text:n});if(a.status>=200&&a.status<300)U1(o.id),b(null),e();else b(`回复失败：${D(a.json??{},a.status)}`),r.disabled=!1}catch(a){b(`回复失败：${K(a)}`),r.disabled=!1}finally{A.delete(c)}}async function MT(o,p,r=Zo){let b=`receipt:${o.id}`;if(A.has(b))return;A.add(b),p.disabled=!0;try{let n=await l("POST",`/nodes/${encodeURIComponent(o.nodeId)}/receipts/ack`);if(n.status>=200&&n.status<300)U1(o.id),r(null),e();else r(`确认失败：${D(n.json??{},n.status)}`),p.disabled=!1}catch(n){r(`确认失败：${K(n)}`),p.disabled=!1}finally{A.delete(b)}}function A0(o){if(z_=o,!vb)return;vb.textContent=o??"",vb.hidden=!o}function u1(o){if(!nb)return;let p=Op.filter((b)=>b.nodeId===o.id),r=JSON.stringify([o.id,p]);if(r!==ga){ga=r,A0(null),nb.hidden=p.length===0,F0.textContent=p.length===1?p[0].kind==="answer"?"待它回话（1）":"待确认 / 待处理（1）":`待它回话 / 待处理（${p.length}）`,da.replaceChildren();for(let b of p)da.append(s1(b,A0))}else nb.hidden=p.length===0;if(p.length===0)A0(null)}function ja(){if(!W)return;let o=w?.nodes.find((p)=>p.id===W);if(o)u1(o)}async function R1(){if(ex)return;ex=!0;let o=Y;try{let p=await l("GET",`/receipts${A1(o)}`);if(o!==Y)return;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.receipts))Op=p.json.receipts,Ec(),ja(),Tn(),Za()}catch{}finally{ex=!1}}function ti(o){return o.label??`F${o.number}`}function C1(){if(!gb)return;ci(gb,`方案 (${Wr.length})`),gb.title="打开待确认方案（提案节点提出的新建 / 修改 / 删除）"}function Er(o){if(!pn)return;pn.textContent=o??"",pn.hidden=!o}function s_(){Er(null),yo.hidden=!1,sp(),qa(!0)}function w0(){yo.hidden=!0,Er(null)}async function qa(o=!1){if(o0)return;o0=!0;try{let p=await l("GET","/proposals");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.proposals))G1(p.json.proposals);else if(!yo.hidden)Er(`读取方案失败：${D(p.json??{},p.status)}`)}catch(p){if(!yo.hidden)Er(`读取方案失败：${K(p)}`)}finally{o0=!1}}function G1(o){let p=new Set(o.map((b)=>b.id));for(let b of[...Ar.keys()])if(!p.has(b))Ar.delete(b);let r=JSON.stringify(o);if(r===Oa)return;if(Oa=r,Wr=o,C1(),yo&&!yo.hidden)sp();if(w)fi(kc())}function sp(){if(!Kb)return;if(Kb.replaceChildren(),Wr.length===0){Kb.append(f("bp-inbox-empty","没有待确认的方案"));return}for(let o of Wr)Kb.append(XT(o))}function U_(o,p){if(!p)return"";let r=o.items.find((c)=>c.key===p);if(r)return`${r.kind==="new"?"方案项":"节点"} ${r.key}${r.name?`「${r.name}」`:""}`;let b=ii(p),n=b!==null?(w?.nodes??[]).find((c)=>c.number===b):void 0;return n?`${n.numberLabel??`N${n.number??0}`}「${n.title}」`:p}function u_(o){return`${o.numberLabel??(o.nodeNumber!==void 0?`N${o.nodeNumber}`:"")}「${o.name??o.targetTitle??""}」`.trim()}function IT(o){let p=f("bp-proposal-items");for(let r of o.items??[]){let b=f("bp-proposal-item");b.dataset.kind=r.kind;let n=f("bp-proposal-item-main");if(r.kind==="new"){let c=r.after?` · 接在 ${U_(o,r.after)}`:" · 接在提案节点下";n.append(u("bp-proposal-kind","新建"),u("bp-proposal-item-name",u_(r)),u("bp-agent-badge",`[${r.type??so}]`)),b.append(n,f("bp-proposal-item-sub",`${(r.description??"").trim()||"（无描述）"}${c}`))}else if(r.kind==="edit"){let c=r.targetTitle??r.name??"",a=r.after?` · 改接在 ${U_(o,r.after)}`:"";n.append(u("bp-proposal-kind","修改"),u("bp-proposal-item-name",`${r.numberLabel??""}「${c}」 →「${r.name??""}」`),u("bp-agent-badge",`[${r.type??so}]`)),b.append(n,f("bp-proposal-item-sub",`${(r.description??"").trim()||"（无描述）"}${a}`))}else n.append(u("bp-proposal-kind","删除"),u("bp-proposal-item-name",u_({...r,name:r.targetTitle??r.name}))),b.append(n);p.append(b)}return p}function XT(o){let p=f("bp-proposal-card");p.dataset.proposalId=o.id;let r=f("bp-proposal-head"),b=o.proposerNumber!==void 0?`N${o.proposerNumber}「${o.proposerTitle??""}」`:o.proposerTitle??o.proposerNodeId,n=f("bp-proposal-title",`方案 ${ti(o)} · 由 ${b} 提出`);n.title=n.textContent??"",r.append(n),p.append(r);let c=Ar.get(o.id);if(c){if(p.append(VT(o,c)),c.error)p.append(f("bp-proposal-error",c.error));return p}let a=f("bp-proposal-actions"),x=A.has(`proposal:${o.id}`),h=R("编辑","bp-btn bp-sm");h.disabled=x,h.title="改名字/简介/类型/接在谁后面，撤掉某项，或添加新节点",h.addEventListener("click",()=>lT(o));let i=R("确认","bp-btn bp-btn-primary bp-sm");i.disabled=x,i.addEventListener("click",()=>void C_(o,"confirm"));let k=R("拒绝","bp-btn bp-btn-danger bp-sm");return k.disabled=x,k.addEventListener("click",()=>void C_(o,"reject")),a.append(h,i,k),p.append(a),p.append(IT(o)),p}function lT(o){let p={items:(o.items??[]).map((r)=>({key:r.key,kind:r.kind,...r.nodeId?{nodeId:r.nodeId}:{},...r.nodeNumber!==void 0?{nodeNumber:r.nodeNumber}:{},name:r.kind==="delete"?r.targetTitle??r.name??"":r.name??"",type:r.type??"",description:r.description??"",after:r.after??""})),error:null,busy:!1};Ar.set(o.id,p),Er(null),sp()}function PT(o){Ar.delete(o),Er(null),sp()}function zT(o){let p=new Set(o.map((r)=>r.key));for(let r=1;;r+=1){let b=`n${r}`;if(!p.has(b))return b}}function WT(o){let p=Ar.get(o);if(!p||p.busy)return;let r=Array.isArray(m)&&m.length>0?m[0].id:so;p.items.push({key:zT(p.items),kind:"new",name:"",type:r,description:"",after:""}),p.error=null,sp()}function R_(o,p){let r=Ar.get(o);if(!r||r.busy)return;let[b]=r.items.splice(p,1);if(b&&b.kind==="new"){for(let n of r.items)if(n.after===b.key)n.after=""}r.error=null,sp()}function VT(o,p){let r=f("bp-proposal-editor"),b=p.items,n=b.filter((S)=>S.kind==="new").map((S)=>S.key),c=(w?.nodes??[]).filter((S)=>!o.directory||(S.directory??Ip)===o.directory),a=p.items.length!==(o.items??[]).length,x=f("bp-proposal-editor-head");x.append(f("bp-proposal-hint","可改名字、简介、类型、接在谁后面；「撤除」删掉这一项；保存后生效（方案仍待确认）。"));let h=f("bp-proposal-actions"),i=R(p.busy?"保存中…":"保存方案","bp-btn bp-btn-primary bp-sm");i.disabled=p.busy,i.addEventListener("click",()=>void DT(o,p));let k=R("取消","bp-btn bp-sm");if(k.disabled=p.busy,k.addEventListener("click",()=>PT(o.id)),h.append(i,k),x.append(h),r.append(x),b.length===0)r.append(f("bp-inbox-empty","方案里没有项了，添加一个或取消编辑"));b.forEach((S,C)=>{let G=f("bp-proposal-edit-item");G.dataset.kind=S.kind;let X=f("bp-proposal-item-main"),P=S.kind==="new"?"新建":S.kind==="edit"?"修改":"删除";if(X.append(u("bp-proposal-kind",P)),S.kind==="delete"){X.append(u("bp-proposal-item-name",`${S.nodeNumber!==void 0?`N${S.nodeNumber} `:""}「${S.name}」`));let H=R("撤除","bp-btn bp-btn-danger bp-sm");H.disabled=p.busy,H.addEventListener("click",()=>R_(o.id,C)),X.append(H),G.append(X),r.append(G);return}if(S.kind==="edit"&&S.nodeNumber!==void 0)X.append(u("bp-proposal-item-name",`N${S.nodeNumber}`));else if(S.kind==="new"&&S.key)X.append(u("bp-proposal-item-key",`方案项 ${S.key}`));let J=R("撤除","bp-btn bp-btn-danger bp-sm");J.disabled=p.busy,J.title="从方案里撤掉这一项",J.addEventListener("click",()=>R_(o.id,C)),X.append(J),G.append(X);let V=f("bp-proposal-edit-grid"),y=document.createElement("input");y.type="text",y.className="bp-input",y.placeholder="名字",y.value=S.name,y.disabled=p.busy,y.setAttribute("aria-label","名字"),y.addEventListener("input",()=>{S.name=y.value}),V.append(ao("名字",y));let Z=document.createElement("select");Z.className="bp-input",Z.disabled=p.busy,Z.setAttribute("aria-label","类型");let Uo=[...Array.isArray(m)?m:[]];if(S.type&&!Uo.some((H)=>H.id===S.type))Uo.unshift({id:S.type,name:S.type});if(Uo.length===0)Uo.push({id:S.type||so,name:S.type||so});for(let H of Uo){let Q=document.createElement("option");Q.value=H.id,Q.textContent=gc(H),Z.append(Q)}Z.value=S.type||Uo[0].id,S.type=Z.value,Z.addEventListener("change",()=>{S.type=Z.value}),V.append(ao("类型",Z));let ho=document.createElement("input");ho.type="text",ho.className="bp-input",ho.placeholder="简介（不超过 25 字）",ho.value=S.description,ho.disabled=p.busy,ho.setAttribute("aria-label","简介"),ho.addEventListener("input",()=>{S.description=ho.value}),V.append(ao("简介",ho));let po=document.createElement("select");po.className="bp-input",po.disabled=p.busy,po.setAttribute("aria-label","接在谁后面");let $o=document.createElement("option");$o.value="",$o.textContent=S.kind==="edit"?"不改父节点":"接在提案节点下（默认）",po.append($o);for(let H of n){if(H===S.key)continue;let Q=b.find((s)=>s.key===H),U=document.createElement("option");U.value=H,U.textContent=`方案项 ${H}${Q?.name?`「${Q.name}」`:""}`,po.append(U)}for(let H of c){if(S.kind==="edit"&&H.id===S.nodeId)continue;let Q=H.numberLabel??(typeof H.number==="number"?`N${H.number}`:H.id),U=document.createElement("option");U.value=Q,U.textContent=`${Q}「${H.title}」`,po.append(U)}if(S.after&&![...po.options].some((H)=>H.value===S.after)){let H=document.createElement("option");H.value=S.after;let Q=ii(S.after),U=Q!==null?c.find((s)=>s.number===Q):c.find((s)=>s.id===S.after);H.textContent=U?`${U.numberLabel??`N${U.number??0}`}「${U.title}」`:S.after,po.append(H)}po.value=S.after,po.addEventListener("change",()=>{S.after=po.value}),V.append(ao(S.kind==="edit"?"改接在":"接在",po)),G.append(V),r.append(G)});let g=R("+ 添加节点项","bp-btn bp-sm");g.disabled=p.busy,g.addEventListener("click",()=>WT(o.id));let O=f("bp-proposal-actions");if(O.append(g),a)O.append(u("bp-proposal-dirty","有改动未保存"));return r.append(O),r}function LT(o){return o.items.map((p)=>{let r={key:p.key,kind:p.kind};if(p.nodeId)r.nodeId=p.nodeId;if(p.nodeNumber!==void 0)r.nodeNumber=p.nodeNumber;if(p.kind==="delete")return r;if(r.name=p.name.trim(),r.type=p.type,r.description=p.description.trim(),p.after)r.after=p.after;return r})}async function DT(o,p){if(p.busy)return;p.busy=!0,p.error=null,sp();try{let r=await l("PATCH",`/proposals/${encodeURIComponent(o.id)}`,{items:LT(p)});if(r.status>=200&&r.status<300&&r.json?.ok===!0&&r.json.proposal){Ar.delete(o.id);let b=r.json.proposal;Oa="",G1(Wr.map((n)=>n.id===o.id?b:n)),$(`方案 ${ti(b)} 已保存`,"ok",3000),qa(!0),e()}else p.busy=!1,p.error=`保存失败：${D(r.json??{},r.status)}`,sp()}catch(r){p.busy=!1,p.error=`保存失败：${K(r)}`,sp()}}async function C_(o,p){let r=`proposal:${o.id}`;if(A.has(r))return;A.add(r),Ar.delete(o.id),Er(null),sp();let b=p==="confirm"?"确认":"拒绝";try{let n=await l("POST",`/proposals/${encodeURIComponent(o.id)}/${p}`);if(n.status>=200&&n.status<300&&n.json?.ok===!0){let c=Array.isArray(n.json.created)?n.json.created.length:0,a=Array.isArray(n.json.updated)?n.json.updated.length:0,x=Array.isArray(n.json.deleted)?n.json.deleted.length:0,h=p==="confirm"?`（新建 ${c} · 修改 ${a} · 删除 ${x}）`:"";if($(`方案 ${ti(o)} 已${b}${h}`,"ok",5000),Wr=Wr.filter((i)=>i.id!==o.id),Oa="",C1(),!yo.hidden)sp();if(w)fi(kc());qa(!0),tr(!0),e()}else Er(`${b}失败：${D(n.json??{},n.status)}`)}catch(n){Er(`${b}失败：${K(n)}`)}finally{if(A.delete(r),!yo.hidden)sp()}}var hc=20;function Ba(o){let p=o&&typeof o==="object"?o:{},r=p.defaultModel&&typeof p.defaultModel==="object"?p.defaultModel:null,b=Array.isArray(p.templates)?p.templates:[];return{defaultAgent:typeof p.defaultAgent==="string"&&p.defaultAgent?p.defaultAgent:so,defaultModel:r&&typeof r.providerID==="string"&&typeof r.id==="string"?{providerID:r.providerID,id:r.id,...r.variant?{variant:r.variant}:{}}:null,templates:b.filter((n)=>n&&typeof n.name==="string"&&typeof n.prompt==="string").map((n)=>({name:n.name,prompt:n.prompt}))}}function va(o=!1){if($n)return $n;if(Eo&&!o)return Promise.resolve();return $n=(async()=>{try{let p=await l("GET","/settings");if(p.status>=200&&p.status<300&&p.json&&p.json.settings&&typeof p.json.settings==="object")Eo=Ba(p.json.settings),mo="",bp()}catch{}finally{$n=null}})(),$n}function Jb(){if(!nn)return;nn.hidden=!Nr,nn.textContent=Nr??""}function tb(){if(!Ap)return;let o=Ap.querySelectorAll(".bp-template-row").length;Xa.disabled=fp||o>=hc,ac.disabled=fp,ac.textContent=fp?"保存中…":"保存",Fb.disabled=fp;for(let p of Ap.querySelectorAll("input, textarea, button"))p.disabled=fp;Ap.classList.toggle("bp-pending-busy",fp)}function d1(o){hp.replaceChildren();let p=Array.isArray(m)?m:null;if(p&&p.length>0){hp.disabled=!1;for(let r of p){let b=document.createElement("option");b.value=r.id,b.textContent=gc(r),b.title=`节点类型（OpenCode agent）：${r.id}`,hp.append(b)}}else hp.disabled=!0;if(!p||!p.some((r)=>r.id===o)){let r=document.createElement("option");r.value=o,r.textContent=tp!==null&&!p?`${o}（列表加载失败）`:o,hp.append(r)}hp.value=o}function $1(o){Mo.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="跟随 OpenCode（不设置）",Mo.append(p);let r=Array.isArray(go)?go:null;if(r){Mo.disabled=!1;for(let n of r){let c=document.createElement("option");c.value=fn(n),c.textContent=hi(n),c.title=`${n.providerID}/${n.id}`,Mo.append(c)}}else Mo.disabled=!0,p.textContent=Zp!==null?"模型列表加载失败":"加载模型列表中…";let b=o?fn(o):"";if(o&&!Vr(o)){let n=document.createElement("option");if(n.value=b,n.textContent=`${o.providerID} / ${o.id}`,Array.isArray(go))n.title="这个模型不在当前列表里，新建节点时会回落到 OpenCode 默认模型";Mo.append(n)}if(Mo.value=b,Mo.value!==b)Mo.value="";N1(o?.variant??"")}function N1(o=""){let p=Dr(Mo.value),r=Vr(p),b=r&&Array.isArray(r.variants)?r.variants:[];kp.replaceChildren();let n=document.createElement("option");n.value="",n.textContent="默认",kp.append(n);for(let c of b){let a=document.createElement("option");a.value=c.id,a.textContent=c.id,kp.append(a)}if(o&&!b.some((c)=>c.id===o)){let c=document.createElement("option");c.value=o,c.textContent=o,kp.append(c)}kp.value=o,kp.disabled=!p||!r||b.length===0&&!o}function M1(){let o=Dr(Mo.value);if(!o)return null;let p=kp.value||void 0;return p?{...o,variant:p}:o}function I1(){d1(hp.value||Ti()),$1(M1())}function X1(o="",p=""){let r=f("bp-template-row"),b=f("bp-template-row-head"),n=document.createElement("input");n.type="text",n.className="bp-input bp-template-name",n.placeholder="模板名称",n.maxLength=80,n.autocomplete="off",n.value=o,n.setAttribute("aria-label","模板名称");let c=R("删除","bp-btn bp-btn-danger bp-sm");c.title="删除这条模板（保存后生效）",c.addEventListener("click",()=>{r.remove(),tb()}),b.append(n,c);let a=document.createElement("textarea");return a.className="bp-textarea bp-template-prompt",a.rows=3,a.placeholder="模板内容：选中后原样填入新节点的「任务描述」，仍可修改",a.value=p,a.setAttribute("aria-label","模板内容"),r.append(b,a),r}function yT(){Ap.querySelector(".bp-trash-empty")?.remove();let o=X1();Ap.append(o),tb(),o.querySelector(".bp-template-name")?.focus()}function HT(){let o=Eo??{defaultAgent:so,defaultModel:null,templates:[]};if(d1(o.defaultAgent),$1(o.defaultModel),Ap.replaceChildren(),o.templates.length===0)Ap.append(f("bp-trash-empty","还没有模板。点「添加模板」新建一条。"));else for(let p of o.templates)Ap.append(X1(p.name,p.prompt));tb()}async function l1(){if(Nr=null,Jb(),vo.hidden=!1,fp=!0,tb(),await va(!0),fp=!1,vo.hidden)return;if(!Eo){Nr="读取设置失败：服务不可用",Jb(),tb();return}if(HT(),!cr||Zp!==null)Tc(!0);if(!Vp||tp!==null)hn(!0)}function t0(){if(fp)return;vo.hidden=!0}function KT(){let o=[];for(let p of Ap.querySelectorAll(".bp-template-row")){let r=(p.querySelector(".bp-template-name")?.value??"").trim(),b=p.querySelector(".bp-template-prompt")?.value??"";o.push({name:r,prompt:b})}return{defaultAgent:hp.value||Ti(),defaultModel:M1(),templates:o}}async function FT(){if(fp)return;let o=KT(),p=o.templates.filter((r)=>r.name||r.prompt.trim());if(p.length>hc){Nr=`模板最多 ${hc} 条（当前 ${p.length} 条）`,Jb();return}fp=!0,Nr=null,Jb(),tb();try{let r=await l("PATCH","/settings",{defaultAgent:o.defaultAgent,defaultModel:o.defaultModel,templates:p});if(r.status>=200&&r.status<300&&r.json?.settings&&typeof r.json.settings==="object"){Eo=Ba(r.json.settings),vo.hidden=!0,mo="",bp(),$("设置已保存","ok",3000);return}Nr=`保存失败：${D(r.json??{},r.status)}`,Jb()}catch(r){Nr=`保存失败：${K(r)}`,Jb()}finally{fp=!1,tb()}}function YT(){let o=[];for(let r of Array.isArray(Qo)?Qo:[])if(r.directory&&!o.includes(r.directory))o.push(r.directory);for(let r of w?.nodes??[]){let b=r.directory??Ip;if(b&&!o.includes(b))o.push(b)}let p=Tp||Ip;if(!o.includes(p))o.push(p);if(Y&&!o.includes(Y))o.push(Y);return o}function JT(){let o=YT();Lo.replaceChildren();for(let r of o){let b=document.createElement("option");b.value=r,b.textContent=`${wr(r)} — ${r}`,b.title=r,Lo.append(b)}let p=K_(o);if(Lo.value=p,Lo.value!==p)Lo.value=o[0]??"";Ir=Lo.value}function yp(o,p="ok"){if(!dr)return;if(dr.hidden=!o,dr.textContent=o??"",o)dr.dataset.kind=p;else delete dr.dataset.kind}function _n(o){Ka=o,Lo.disabled=o,Ko.disabled=o,xc.disabled=o,Yb.disabled=o,xc.textContent=o?"保存中…":"保存"}async function P1(o){Ir=o,bc=null,Ko.value="",yp(null);let p;try{p=await l("GET",`/project-memory?directory=${encodeURIComponent(o)}`)}catch(r){if(Ir===o)yp(`读取失败：${K(r)}`,"error");return}if(eo.hidden||Ir!==o||bc!==null)return;if(p.status>=200&&p.status<300&&p.json&&typeof p.json.content==="string"){if(Ko.value=p.json.content,p.json.exists!==!0)yp("该项目还没有项目记忆；写好内容后点「保存」即可创建。","ok")}else yp(`读取失败：${D(p.json??{},p.status)}`,"error")}async function ZT(){if(eo.hidden===!1)return;if(eo.hidden=!1,Ir="",JT(),_n(!0),await P1(Lo.value),!eo.hidden)_n(!1),window.setTimeout(()=>Ko.focus(),0);tr(!0)}async function QT(o){if(!o||o===Ir||Ka)return;_n(!0);try{await P1(o)}finally{if(!eo.hidden)_n(!1)}}async function mT(){if(Ka)return;let o=Lo.value||Ir;if(!o){yp("没有可保存的项目目录","error");return}let p=Ko.value;_n(!0),yp(null);try{let r=await l("PUT","/project-memory",{directory:o,content:p});if(r.status>=200&&r.status<300&&r.json?.ok===!0)bc=null,Ir=o,yp("已保存（节点下次开场会自动带上）","ok");else yp(`保存失败：${D(r.json??{},r.status)}`,"error")}catch(r){yp(`保存失败：${K(r)}`,"error")}finally{_n(!1)}}function s0(){if(Ka)return;eo.hidden=!0,bc=null}async function jT(o,p){try{let r=await l("GET",`/project-memory?directory=${encodeURIComponent(o)}`);if(r.status<200||r.status>=300||!r.json||typeof r.json.content!=="string"){$(`节点已创建；项目 brief 读取失败：${D(r.json??{},r.status)}`,"warn",6000);return}if(r.json.exists===!0&&String(r.json.content).trim()!==""){$("节点已创建；该项目已有项目记忆，brief 未覆盖（可在「项目 brief」里编辑）","warn",6000);return}let b=await l("PUT","/project-memory",{directory:o,content:p});if(b.status>=200&&b.status<300&&b.json?.ok===!0)$("节点已创建，项目 brief 已写入","ok",4000);else $(`节点已创建；项目 brief 写入失败：${D(b.json??{},b.status)}`,"warn",6000)}catch(r){$(`节点已创建；项目 brief 写入失败：${K(r)}`,"warn",6000)}}function G_(){Fo.replaceChildren();let o=document.createElement("option");o.value="",o.textContent="不使用模板",Fo.append(o);let p=Eo?.templates??[];for(let r=0;r<p.length;r+=1){let b=document.createElement("option");b.value=String(r),b.textContent=p[r].name,b.title=p[r].prompt,Fo.append(b)}Fo.disabled=p.length===0,Fo.value=""}function B0(){let o=Eo?.templates?.[Number(Fo.value)];if(!o)return;xr.value=o.prompt}function d_(o){if(!o)return;if(![...Io.options].some((p)=>p.value===o)){let p=document.createElement("option");p.value=o,p.textContent=`${wr(o)} — ${o}`,p.title=o,Io.append(p)}Io.value=o}function ra(o={}){z1(),ip.value="",xr.value="",pr.value="",en.textContent="新建节点",cb.hidden=!0,cb.textContent="",F_();let p=typeof o.parentId==="string"&&o.parentId?o.parentId:"",r=p?w?.nodes.find((b)=>b.id===p):void 0;if(r){let b=r.directory??Ip;d_(b);let n=`${xb(r)}「${r.title}」`;en.textContent=`新建节点 · 接在 ${n} 后面`,cb.textContent=`接在 ${n} 后面`,cb.hidden=!1}else if(o.directory)d_(o.directory);if(qT(),qp.value=r?r.id:"",qp.value!==(r?r.id:""))qp.value="";if(G_(),Rr=typeof o.templateIndex==="number"&&o.templateIndex>=0?o.templateIndex:null,Rr!==null&&Eo?.templates?.[Rr])Fo.value=String(Rr),B0();if(T_(),O_(),Bo.hidden=!1,window.setTimeout(()=>ip.focus(),0),!cr||Zp!==null)Tc(!0);if(!Vp||tp!==null)hn(!0);if(!Eo)va().then(()=>{if(Bo.hidden)return;if(fc===null)O_();if(Ab.key===""&&Ab.variant==="")T_();if(Fo.value===""){if(G_(),Rr!==null&&Eo?.templates?.[Rr])Fo.value=String(Rr),B0()}})}function ba(){Bo.hidden=!0,Rr=null}function z1(){kb.hidden=!0,kb.textContent=""}function U0(o){kb.hidden=!1,kb.textContent=o}function qT(){let o=[...w?.nodes??[]].sort((b,n)=>b.createdAt-n.createdAt);qp.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="无（独立节点）",qp.append(p);let{placed:r}=xi(o);for(let b of o){let n=document.createElement("option");n.value=b.id;let c=r.get(b.id)?.depth??0;n.textContent=`${"  ".repeat(c)}${c>0?"↳ ":""}${b.title}`,qp.append(n)}}async function u0(){if(A.has("create"))return;let o=ip.value.trim();if(!o){U0("请填写节点名称"),ip.focus();return}z1(),A.add("create"),cc.disabled=!0;try{let p={title:o,prompt:xr.value.trim(),parentId:qp.value||null,directory:Io.value||Tp||Ip},r=Hk();if(r)p.agent=r;let b=Wk();if(b)p.model=b;let n=await l("POST","/nodes",p),c=n.json&&n.json.node&&typeof n.json.node.id==="string"?n.json.node.id:null,a=pr.value.trim();if(n.status>=200&&n.status<300&&c){ba();let x=n.json.node,h=w?.nodes??[],i=h.some((k)=>k.id===c)?h:[...h,{...x,status:x.status??"idle"}];if(Go({nodes:i,liveCount:w?.liveCount??0}),Va(c),e(),a)jT(String(p.directory??""),a)}else U0(`创建失败：${D(n.json??{},n.status)}`)}catch(p){U0(`创建失败：${K(p)}`)}finally{A.delete("create"),cc.disabled=!1}}fk();})();
