(()=>{var I="openchamber.sdk",V=1;var sc=`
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
`;function gr(p){let o=p.documentElement;if(o.hasAttribute("data-oc-scrollbar-activity"))return;o.setAttribute("data-oc-scrollbar-activity","");let b=new WeakMap;p.addEventListener("scroll",(x)=>{let _=x.target===p?o:x.target;if(!(_ instanceof Element))return;if(!_.hasAttribute("data-oc-scrolling"))_.setAttribute("data-oc-scrolling","");let c=b.get(_);if(c!==void 0)clearTimeout(c);b.set(_,setTimeout(()=>{b.delete(_),_.removeAttribute("data-oc-scrolling")},1000))},{capture:!0,passive:!0})}var Ia=`(${gr.toString()})(document);`;var jc=128,mc=65536;var O_=128;var g_=65536;var Gb=1024;var gx=1024;class R extends Error{code;constructor(p,o){super(o);this.name="HostRequestError",this.code=p}}var cp=(p,o=1024)=>{if(!p.trim()||p.length>o)throw new R("HOST_REJECTED",`Identity must contain 1 to ${o} characters.`)};var Ar=8000,Ur=192000,wr=120000;var Va=(p)=>{let o=[],b=0,x=0;return{push:(_)=>{o.push(_),x+=_.length;while(x-b>p&&o.length>1){let c=o.shift();x-=c?.length??0,b=0}},pull:(_)=>{let c=0;while(c<_.length&&o.length>0){let f=o[0],r=Math.min(_.length-c,f.length-b);if(_.set(f.subarray(b,b+r),c),c+=r,b+=r,b>=f.length)o.shift(),x-=f.length,b=0}_.fill(0,c)},clear:()=>{o.length=0,b=0,x=0}}},Sr=({isEnabled:p,envelope:o,nextId:b,send:x,postClose:_})=>{let c=null;return{open:async()=>{if(c)throw new R("HOST_REJECTED","The microphone is already open in this frame.");if(!p())throw new R("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let k=globalThis.AudioContext;if(!(k instanceof Function))throw new R("UNSUPPORTED","This frame has no Web Audio.");let n=new k;if(n.sampleRate<Ar||n.sampleRate>Ur)throw n.close().catch(()=>{return}),new R("UNSUPPORTED",`Audio at ${n.sampleRate} Hz is not supported.`);let O=n.state==="suspended"?n.resume().catch(()=>{return}):void 0,A=Va(Math.round(n.sampleRate/4)),g=n.createScriptProcessor(1024,1,1);g.onaudioprocess=(K)=>A.pull(K.outputBuffer.getChannelData(0));let N=n.createMediaStreamDestination();g.connect(N);let C=new Set,M={queue:A,endedListeners:C,release:()=>{g.onaudioprocess=null,g.disconnect(),A.clear();for(let K of N.stream.getTracks())K.stop();n.close().catch(()=>{return})}};c=M;try{let K=await x({...o,type:"microphone-open",id:b(),payload:{sampleRate:n.sampleRate}},wr);if(!K||!("opened"in K)||K.opened!==!0)throw new R("HOST_REJECTED","Host did not open the microphone.");if(await O,c!==M)throw new R("DISCONNECTED","The microphone closed while it was opening.")}catch(K){if(c===M)c=null;throw M.release(),_(),K}return{stream:N.stream,close:()=>{if(c!==M)return;c=null,M.release(),_()},onEnded:(K)=>{return C.add(K),()=>{C.delete(K)}}}},handleMessage:(k)=>{if(k.type==="microphone-audio"){c?.queue.push(k.payload.samples);return}let n=c;if(!n)return;c=null,n.release();for(let O of n.endedListeners)try{O(k.payload.reason)}catch(A){console.error(A)}},release:()=>{if(!c)return;_(),c.release(),c=null}}};var Cr=/^[a-z][a-z0-9-]{0,39}$/;var Rr=(p)=>Object(p)===p&&!Array.isArray(p),Bc=(p,o)=>Object.keys(p).every((b)=>o.includes(b)),Gr=(p)=>String(p)===p&&p.length>=1&&p.length<=60,Er=(p)=>String(p)===p&&p.length>=1&&p.length<=80,$r=(p)=>{if(!Array.isArray(p)||p.length>4)return!1;let o=new Set;for(let b of p){if(!Rr(b)||!Cr.test(b.id)||!Gr(b.label))return!1;if(b.disabled!==void 0&&b.disabled!==!0&&b.disabled!==!1)return!1;if(o.has(b.id))return!1;if(o.add(b.id),b.kind==="button"){if(!Bc(b,["kind","id","label","disabled"]))return!1;continue}if(b.kind!=="select"||!Bc(b,["kind","id","label","value","options","disabled"]))return!1;if(!Er(b.value)||!Array.isArray(b.options)||b.options.length<1||b.options.length>16)return!1;let x=new Set;for(let _ of b.options){if(!Rr(_)||!Bc(_,["value","label"])||!Er(_.value)||!Gr(_.label)||x.has(_.value))return!1;x.add(_.value)}if(!x.has(b.value))return!1}return!0};var A_=60,Xr=(p)=>{if(p===null||p===void 0)return{ok:!0,summary:null};if(typeof p!=="string")return{ok:!1,message:`Status summary must be a string of 1 to ${A_} characters, or null.`};let o=p.trim();if(o.length===0)return{ok:!0,summary:null};if(o.length>A_)return{ok:!1,message:`Status summary must be at most ${A_} characters.`};return{ok:!0,summary:o}},Nr=(p,o,b,x)=>({setStatusSummary:(_)=>{let c=x();if(c===void 0)return b("UNSUPPORTED","This host does not support status summaries.");let f=Xr(_);if(!f.ok)return b("HOST_REJECTED",f.message);return p({channel:I,v:V,type:"status-summary",id:o(),payload:{summary:f.summary,scope:c}})}});var ur=["{id}","{segment}","{segments+}"];var Ii=new Set(ur);var zr=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var Di=new Set(zr);var U_=20000000,w_=256;var vc=(p)=>("bytes"in p)?p.bytes.byteLength:p.content.length,Mr=(p,o)=>{if(p.path!==o.path||p.readOnly!==o.readOnly)return!1;if(p.encoding==="text"||o.encoding==="text")return p.encoding==="text"&&o.encoding==="text"&&p.content===o.content;if(p.bytes.byteLength!==o.bytes.byteLength)return!1;for(let b=0;b<p.bytes.byteLength;b+=1)if(p.bytes[b]!==o.bytes[b])return!1;return!0};var Ir=128,Vr=256,Hr=86400000,Wr=(p,o)=>String(p)===p&&p.length>0&&p.length<=o,lc=(p)=>p!==null&&p!==void 0&&Object(p)===p&&Wr(p.providerID,Ir)&&Wr(p.modelID,Vr),da=(p)=>Boolean(p&&"model"in p&&(p.model===null||lc(p.model))),Pr=(p,o,b,x)=>({pickModel:async(_={})=>{if(!x())return b("UNSUPPORTED","This OpenChamber cannot show its model picker to extensions.");let c=_.current;if(c!==void 0&&!lc(c))return b("HOST_REJECTED","current needs a providerID and a modelID.");let f=await p({channel:I,v:V,type:"pick-model",id:o(),payload:c?{current:{providerID:c.providerID,modelID:c.modelID}}:{}},Hr);if(!da(f))return b("HOST_REJECTED","Host did not return a model choice.");return f.model}});var tc=120,ec=500,p1=128,Lr=(p)=>Boolean(p&&"delivered"in p&&(p.delivered===!0||p.delivered===!1&&("reason"in p)&&p.reason==="extension-disabled")),Kr=(p,o,b,x)=>({notify:async(_)=>{if(!x())return b("UNSUPPORTED","This host does not support extension notifications.");let c=_.title.trim();if(!c||c.length>tc)return b("HOST_REJECTED",`Notification title must contain 1 to ${tc} characters.`);let f={title:c};if(_.body!==void 0){let T=_.body.trim();if(!T||T.length>ec)return b("HOST_REJECTED",`Notification body must contain 1 to ${ec} characters.`);f.body=T}if(_.tag!==void 0){let T=_.tag.trim();if(!T||T.length>p1)return b("HOST_REJECTED",`Notification tag must contain 1 to ${p1} characters.`);f.tag=T}if(_.showWhenFocused!==void 0)f.showWhenFocused=_.showWhenFocused;let r=await p({channel:I,v:V,type:"notify",id:o(),payload:f});if(!Lr(r))return b("HOST_REJECTED","Host did not return a notification result.");return r}});var Dr=/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;var qa=new Set(["prototype","constructor"]),S_=(p)=>p!==null&&p!==void 0&&Object(p)!==p&&String(p)===p,o1=(p)=>p===!0||p===!1,sa=(p)=>S_(p)||Number.isFinite(p)||o1(p);var X0=(p)=>S_(p)&&Dr.test(p)&&!qa.has(p);var Jr=(p)=>{if(p===null||p===void 0||Array.isArray(p)||Object(p)!==p)return!1;let o=Object.getPrototypeOf(p);return o===null||o===Object.prototype},N0=(p)=>{if(!Jr(p))return!1;let o=Object.entries(Object.getOwnPropertyDescriptors(p)).filter(([,b])=>b.enumerable);if(o.length>32)return!1;if(!o.every(([b,x])=>("value"in x)&&X0(b)&&sa(x.value)))return!1;return new TextEncoder().encode(JSON.stringify(p)).byteLength<=65536},b1=(p)=>{if(!Jr(p))return!1;let o=Object.entries(Object.getOwnPropertyDescriptors(p)).filter(([,b])=>b.enumerable);for(let[b,x]of o){if(!("value"in x))return!1;if(b==="options"){if(x.value!==void 0&&!N0(x.value))return!1}else if(b==="unset"){if(x.value!==void 0){if(!Array.isArray(x.value)||x.value.length>32)return!1;if(!x.value.every((_)=>S_(_)&&X0(_)))return!1}}else if(b==="replace"){if(x.value!==void 0&&!o1(x.value))return!1}else return!1}return!0},ja=(p)=>Array.isArray(p)&&p.length<=32&&p.every((o)=>S_(o)&&X0(o)),R_=(p)=>Boolean(p&&"kind"in p&&p.kind==="opencode-plugin-options"&&N0(p.options)&&ja(p.secretsSet)&&(p.applied===void 0||o1(p.applied)));var yr={channel:I,v:V},Fr=(p)=>p.applied===void 0?{options:p.options,secretsSet:p.secretsSet}:{options:p.options,secretsSet:p.secretsSet,applied:p.applied},ma=(p)=>{if(Array.isArray(p))return!1;let o=Object.getPrototypeOf(p);return o===null||o===Object.prototype},Ba=(p)=>Object(p)!==p&&String(p)===p,Zr=({send:p,nextId:o,refuse:b,hostSupportsOptions:x,emit:_})=>{let c=new Set,f=null;return{calls:{getOpenCodePluginOptions:async()=>{if(!x())return b("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");let T=await p({...yr,type:"opencode-plugin-options-get",id:o()});if(!R_(T))return b("HOST_REJECTED","Host did not return OpenCode plugin options.");return Fr(T)},setOpenCodePluginOptions:async(T,k)=>{if(!x())return b("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");if(!N0(T))return b("HOST_REJECTED","Plugin options must be a bounded JSON object with safe keys.");let n={options:T};if(k!==void 0){if(k===null||Object(k)!==k||!ma(k))return b("HOST_REJECTED","Plugin options update settings must be a plain object.");let A=Object.entries(Object.getOwnPropertyDescriptors(k)).filter(([,g])=>g.enumerable);for(let[g,N]of A)if(!("value"in N)||g!=="unset"&&g!=="replace")return b("HOST_REJECTED","Plugin options update only supports unset and replace.");if(k.unset!==void 0)n.unset=k.unset;if(k.replace!==void 0)n.replace=k.replace}if(!b1(n))return b("HOST_REJECTED","Plugin options update is invalid.");let O=await p({...yr,type:"opencode-plugin-options-set",id:o(),payload:n});if(!R_(O))return b("HOST_REJECTED","Host did not return updated OpenCode plugin options.");return Fr(O)},onOpenCodePluginOptions:(T)=>{if(c.add(T),f)T(f);return()=>{c.delete(T)}}},push:({payload:T})=>{if(!N0(T.options)||!Array.isArray(T.secretsSet)||!T.secretsSet.every((n)=>Ba(n)&&X0(n)))return;let k=T.applied===void 0?{options:T.options,secretsSet:T.secretsSet}:{options:T.options,secretsSet:T.secretsSet,applied:T.applied};f=k,_(c,k)},dispose:()=>{c.clear(),f=null}}};var Yr=(p,o)=>{let b=(_)=>{p.add(_);let c=o();if(c)_(c);return()=>{p.delete(_)}};return{onReady:b,onLocale:(_)=>{let c=null;return b((f)=>{if(f.locale===c)return;c=f.locale,_(f.locale)})}}};var Qr=/^[A-Za-z0-9_-]{1,80}$/;var dr=["left","right","top","bottom"];var qr=(p,o=0,b={remaining:16000})=>{if(--b.remaining<0||o>=32)return!1;if(p===null)return!0;let x=Array.isArray(p)?p:Object(p)===p?Object.values(p):[];for(let _ of x)if(!qr(_,o+1,b))return!1;return!0},x1=(p)=>{if(p===null||p===!0||p===!1)return!0;if(Array.isArray(p))return Object.keys(p).every((o)=>/^(0|[1-9]\d*)$/.test(o)&&Number(o)<p.length)&&p.every(x1);if(Object(p)===p){let o=Object.getPrototypeOf(p);return(o===null||o===Object.prototype)&&Object.values(p).every(x1)}return String(p)===p||Number.isFinite(p)},_1=(p)=>{try{if(String(p.id)!==p.id||!Qr.test(p.id)||!Number.isFinite(p.anchor.x)||Math.abs(p.anchor.x)>1e5||!Number.isFinite(p.anchor.y)||Math.abs(p.anchor.y)>1e5||!Number.isFinite(p.anchor.width)||!Number.isFinite(p.anchor.height)||p.anchor.width<=0||p.anchor.height<=0||p.anchor.width>1e5||p.anchor.height>1e5||!Number.isInteger(p.width)||p.width<160||p.width>640||!Number.isInteger(p.height)||p.height<48||p.height>480||p.side!==void 0&&!dr.includes(p.side)||p.focus!==void 0&&p.focus!==!0&&p.focus!==!1||!qr(p.data)||!x1(p.data))return!1;return JSON.stringify(p.data).length<=16000}catch{return!1}},c1=(p)=>p?.surface==="block"&&p.block?.placement==="popover"?p.block.name:null,sr=(p,o)=>(b)=>{if(!("key"in b)||b.key!=="Escape")return;let x=p(),_=x?.surface==="popover"?x.popover?.id:c1(x);if(!_)return;b.preventDefault(),o(_)};var jr=/^[0-9a-f]{7,64}$/i,mr=(p)=>jr.test(p),f1=255,Br=(p,o,b)=>({openSurface:(x,_)=>p({channel:I,v:V,type:"open-surface",id:o(),payload:_===void 0?{surfaceId:x}:{surfaceId:x,options:_}}),openCommit:(x)=>mr(x)?p({channel:I,v:V,type:"open-commit",id:o(),payload:{sha:x}}):b("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:x})=>{let _=x.trim();if(!_||_.length>f1)return b(`Base must contain 1 to ${f1} characters.`);return p({channel:I,v:V,type:"open-walkthrough",id:o(),payload:{base:_}})}});var va=(p)=>p<=31||p>=127&&p<=159||p===1564||p===8206||p===8207||p>=8234&&p<=8238||p>=8294&&p<=8297,vr=(p)=>{if(p===void 0||String(p)!==p)return;let o="";for(let x=0;x<p.length;x+=1){let _=p.charCodeAt(x);o+=va(_)?" ":p[x]}let b=o.replace(/\s+/g," ").trim().slice(0,200).trim();return b.length>0?b:void 0},lr=(p)=>{if(!p.dirty)return{dirty:!1};let o=vr(p.reason);return o?{dirty:!0,reason:o}:{dirty:!0}},tr=(p)=>{let o=null,b=null,x=(_)=>{if(!p.canPost()||!p.isSupported())return;if(b&&b.dirty===_.dirty&&b.reason===_.reason)return;b={dirty:_.dirty,reason:_.reason},p.post({...p.envelope,type:"page-dirty",payload:_})};return{report:(_)=>{if(!p.canPost()||!_||_.dirty!==!0&&_.dirty!==!1)return;let c=lr(_);if(!p.hasReady()){o=c;return}x(c)},onReady:(_)=>{if(!_){o=null,b=null;return}if(o!==null){let c=o;o=null,x(c)}},dispose:()=>{o=null,b=null}}};var k1=2000;var pk=["file","directory","other","missing"],h1=(p)=>Boolean(p&&"sessionId"in p),a1=(p)=>Boolean(p&&"sent"in p&&!("sessionId"in p));var G_=500,E_=32000,ok=16000,bk=128,xk=200,C_=2000,_k=16000,ck=80,fk=200,rk=16000;var kk=2000;var n1=20000,$_=1024,X_=2000000;var N_=64000,u_=8000,T1=4000;var i1=960000;var hk=999,ak=1e4,Ax=500,z_=1024,O1=512,M_=2048,Ux=32,g1=120000,nk=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","TOO_MANY_NOTIFICATIONS","UNSUPPORTED"],Tk=["stopped","starting","ready","failed"],la=new Set(nk),ik=(p)=>la.has(p),Ok=(p)=>p&&ik(p)?p:"HOST_REJECTED",u0=(p)=>{if(p===void 0)return!1;if(p===null||p===!0||p===!1)return!0;if(String(p)===p)return!0;if(Number(p)===p)return Number.isFinite(p);if(Array.isArray(p))return p.every(u0);if(Object(p)===p)return Object.values(p).every(u0);return!1},gk=(p)=>u0(p)&&JSON.stringify(p).length<=rk,er=(p)=>p?.trim().slice(0,fk)??"",jb=(p)=>{let o=p.id.trim().slice(0,bk),b=p.title.trim().slice(0,xk),x=p.url.trim().slice(0,C_),_=p.text?.trim().slice(0,_k),c=p.author?.trim().slice(0,ck),f=p.kind==="pull"?"pull":"issue",r={providerId:p.providerId.trim(),id:o,title:b||o,url:x,kind:f};if(_)r.text=_;if(c)r.author=c;if(f==="pull"){let T=er(p.branches?.head),k=er(p.branches?.base);if(T&&k)r.branches={head:T,base:k}}if(gk(p.data))r.data=p.data;return r},A1=(p)=>{let o=jb(p);if(p.projectId)o.projectId=p.projectId;if(p.navigation)o.navigation=p.navigation;if(p.worktree)o.worktree=p.worktree;return o},U1=(p)=>{let o={text:p.text.trim().slice(0,ok)};if(p.send)o.send=!0;return o},w1=(p)=>{if(p===null||!Number.isFinite(p))return null;return Math.min(hk,Math.max(0,Math.round(p)))},S1=(p)=>{if(!Number.isFinite(p))return 0;return Math.min(ak,Math.max(0,Math.ceil(p)))};var z0=(p)=>p.length>0&&p.length<=$_&&!p.includes("\x00")&&!p.includes("\\");var wx=(p)=>{if(!p.startsWith("/")||p.includes("\x00")||p.includes("\\")||p.includes("://"))return!1;if(p.length>kk)return!1;return!p.split("/").some((b)=>b==="."||b==="..")},ta=new Set(Tk),R1=(p)=>Boolean(p&&"status"in p&&ta.has(String(p.status))&&!("body"in p)),G1=(p)=>Boolean(p&&"content"in p&&String(p.content)===p.content),E1=(p)=>Boolean(p&&"written"in p&&p.written===!0),C1=(p)=>Boolean(p&&"entries"in p&&Array.isArray(p.entries)),ea=new Set(pk),$1=(p)=>Boolean(p&&"kind"in p&&"size"in p&&ea.has(String(p.kind))&&Number.isFinite(p.size)),X1=(p)=>Boolean(p&&"text"in p&&String(p.text)===p.text&&!("status"in p)),pn=new Set(["workspace","shells","knowledge","workflow-runs","ready","directory","session","connection","settings","opencode-plugin-options","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),on=(p)=>Object(p)===p?p:null,r1=(p)=>String(p)===p&&p.length>0,bn=(p)=>{if(!r1(p.id))return null;if(p.ok===!0){let o={channel:I,v:V,type:"result",id:p.id,ok:!0};if(Object(p.payload)===p.payload)o.payload=p.payload;return o}if(p.ok===!1&&r1(p.error))return{channel:I,v:V,type:"result",id:p.id,ok:!1,error:p.error,code:Ok(r1(p.code)?p.code:void 0)};return null},N1=(p)=>{let o=on(p);if(!o||o.channel!==I||o.v!==V)return null;if(o.type==="result")return bn(o);if(!pn.has(String(o.type))||Object(o.payload)!==o.payload)return null;return o};var Ak=(p,o,b,x)=>{let _={channel:I,v:V},c=(r)=>r!==void 0&&(!r.trim()||r.length>1024),f=()=>b("UNSUPPORTED","This OpenChamber cannot target a session or remove a link.");return{sessionLink:(r)=>{if(c(r.sessionId))return b("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(r.sessionId!==void 0&&!x())return f();return p({..._,type:"session-link",id:o(),payload:{...jb(r),sessionId:r.sessionId}})},sessionUnlink:({url:r,sessionId:T})=>{if(c(T))return b("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(!x())return f();let k=r.trim().slice(0,C_);if(!k)return b("BAD_PATH","A link URL is required.");return p({..._,type:"session-unlink",id:o(),payload:{url:k,sessionId:T}})}}};var u1=67108864,Uk=300000,W_=(p)=>Boolean(p&&"status"in p&&"body"in p&&Number.isInteger(p.status)),wk=(p)=>Boolean(p&&"status"in p&&"bytes"in p&&Number.isInteger(p.status)&&p.bytes instanceof Uint8Array),Sk=(p,o,b,x,_)=>{async function c(f){if(!wx(f.path))return x();let r=f.responseType==="bytes",T=f.bytes!==void 0||r;if(T&&!_())return b("UNSUPPORTED","This OpenChamber cannot move bytes between a panel and its service.");if(f.bytes!==void 0){if(!(f.bytes instanceof Uint8Array)||f.body!==void 0||f.method==="GET")return b("HOST_REJECTED","Send bytes as a Uint8Array, without a body, on a method other than GET.");if(f.bytes.byteLength>u1)return b("FILE_TOO_LARGE",`Bytes are over ${u1}.`)}let k={channel:I,v:V,type:"service-request",id:o(),payload:f},n=await(T?p(k,Uk):p(k));if(r){if(wk(n))return n}else if(W_(n))return n;return b("HOST_REJECTED","Host service request result was empty.")}return c};var Rk=(p)=>{if(!p||Object(p)!==p)return!1;let o=p;if(o.kind==="image"){let b=String(o.mime),x=String(o.dataUrl),_=o.background===null?null:String(o.background);return b===o.mime&&b.length>0&&x===o.dataUrl&&x.startsWith("data:")&&(_===null||_===o.background)}if(o.kind==="symbol"){let b=String(o.symbol),x=o.color===null?null:String(o.color);return b===o.symbol&&b.length>0&&(x===null||x===o.color)}return!1};var Gk=(p,o,b,x)=>{let _={channel:I,v:V},c=async(f)=>{if(f.kind!=="projects")b(f.projectId);let r=await p({..._,type:"workspace-read",id:o(),payload:f});if(!r||!("kind"in r)||!("state"in r)||r.kind!==f.kind)return x("Host did not return workspace data.");return r};return{listProjects:async()=>{let f=await c({kind:"projects"});if(f.kind!=="projects")return x("Expected projects.");return f},getProjectIcon:async(f)=>{b(f);let r=await p({..._,type:"project-icon",id:o(),payload:{projectId:f}});if(!Rk(r))return x("Host did not return a project icon.");return r},listWorktrees:async(f)=>{let r=await c({kind:"worktrees",projectId:f});if(r.kind!=="worktrees")return x("Expected worktrees.");return r},listSessions:async(f)=>{let r=await c({kind:"sessions",projectId:f});if(r.kind!=="sessions")return x("Expected sessions.");return r}}};var M0={channel:I,v:V},z1=(p)=>Number.isSafeInteger(p)&&p>=0,Ek=(p)=>Array.isArray(p.plans)&&Array.isArray(p.todos)&&z1(p.plansTotal)&&z1(p.todosTotal)&&(p.complete===!0||p.complete===!1)&&["ready","loading","error"].includes(p.state),Ck=({send:p,post:o,nextId:b,isDisposed:x,emit:_})=>{let c=new Map;return{calls:{listKnowledge:async(r,T)=>{cp(r,Gb);let{plansOffset:k,todosOffset:n}=T??{};if([k,n].some((A)=>A!==void 0&&!z1(A)))throw new R("HOST_REJECTED","Knowledge offsets must be non-negative safe integers.");let O=await p({...M0,type:"knowledge-list",id:b(),payload:{projectId:r,plansOffset:k,todosOffset:n}});if(!O||!("kind"in O)||O.kind!=="knowledge"||O.projectId!==r||!Ek(O))throw new R("HOST_REJECTED","Host did not return project knowledge.");return O},onKnowledge:async(r,T)=>{cp(r,Gb);let k=b(),n=()=>{if(!c.delete(k)||x())return;o({...M0,type:"knowledge-unsubscribe",id:b(),payload:{subscriptionId:k}})};c.set(k,(O)=>{if(O?.kind==="knowledge"&&O.projectId===r&&Ek(O))T(O)});try{await p({...M0,type:"knowledge-subscribe",id:b(),payload:{subscriptionId:k,projectId:r}})}catch(O){throw n(),O}return n},readKnowledgePlan:async(r,T)=>{cp(r,Gb),cp(T,Gb);let k=await p({...M0,type:"knowledge-read-plan",id:b(),payload:{projectId:r,planId:T}});if(!k||!("id"in k)||k.id!==T||!("title"in k)||String(k.title)!==k.title||!("body"in k)||String(k.body)!==k.body)throw new R("HOST_REJECTED","Host did not return a project plan.");return{id:k.id,title:k.title,body:k.body}},openKnowledgePlan:async(r,T)=>{cp(r,Gb),cp(T,Gb),await p({...M0,type:"knowledge-open-plan",id:b(),payload:{projectId:r,planId:T}})}},push:({payload:r})=>{let T=c.get(r.subscriptionId);if(T)_([T],r.snapshot)},dispose:()=>{for(let r of c.keys())o({...M0,type:"knowledge-unsubscribe",id:b(),payload:{subscriptionId:r}});c.clear()}}};var I_={channel:I,v:V},$k=(p,o)=>Boolean(p&&"kind"in p&&p.kind==="workflow-runs"&&p.sessionId===o&&Array.isArray(p.runs)&&Number.isSafeInteger(p.runsTotal)&&p.runsTotal>=0&&(p.complete===!0||p.complete===!1)&&["loading","ready","error","unavailable"].includes(p.state)),Xk=({send:p,post:o,nextId:b,isDisposed:x,emit:_})=>{let c=new Map,f=(T)=>o({...I_,type:"workflow-runs-unsubscribe",id:b(),payload:{subscriptionId:T}});return{calls:{listWorkflowRuns:async(T,k)=>{cp(T,gx);let{runsOffset:n}=k??{};if(n!==void 0&&(!Number.isSafeInteger(n)||n<0))throw new R("HOST_REJECTED","Workflow run offset must be a non-negative safe integer.");let O=await p({...I_,type:"workflow-runs-list",id:b(),payload:{sessionId:T,runsOffset:n}});if(!$k(O,T))throw new R("HOST_REJECTED","Host did not return workflow runs for that session.");return O},onWorkflowRuns:async(T,k)=>{cp(T,gx);let n=b(),O=()=>{if(c.delete(n)&&!x())f(n)};c.set(n,{sessionId:T,listener:k});try{await p({...I_,type:"workflow-runs-subscribe",id:b(),payload:{subscriptionId:n,sessionId:T}})}catch(A){throw O(),A}return O},openWorkflowRun:async(T,k)=>{cp(T,gx),cp(k,gx),await p({...I_,type:"workflow-run-open",id:b(),payload:{sessionId:T,runId:k}})}},push:({payload:T})=>{let k=c.get(T.subscriptionId);if(!k||!$k(T.snapshot,k.sessionId))return;if(T.terminal===!0)c.delete(T.subscriptionId);_([k.listener],T.snapshot)},dispose:()=>{for(let T of c.keys())f(T);c.clear()}}};var Nk=(p)=>{let o=Ck(p),b=Xk(p);return{calls:{...o.calls,...b.calls},push:(x)=>{if(x.type==="knowledge")o.push(x);else b.push(x)},dispose:()=>{o.dispose(),b.dispose()}}};var mb=100,uk=20,zk=128,Mk=1024;var xn=(p)=>p==="any"||p==="me"||p==="created",_n=(p)=>p==="all"||p==="none"||p==="urgent"||p==="high"||p==="medium"||p==="low",W1=(p,o,b)=>{let x=p.trim();if(!x||x.length>o)throw new R("HOST_REJECTED",`${b} must contain 1 to ${o} characters.`);return x},M1=(p,o,b)=>p===void 0?void 0:W1(p,o,b),cn=(p)=>{let o={},b=M1(p.query,O1,"Query");if(b!==void 0)o.query=b;let x=M1(p.cursor,M_,"Cursor");if(x!==void 0)o.cursor=x;let _=M1(p.state,Ux,"State filter");if(_!==void 0)o.state=_;if(p.people!==void 0){if(!xn(p.people))throw new R("HOST_REJECTED",`Unknown people filter: ${String(p.people)}`);o.people=p.people}if(p.priority!==void 0){if(!_n(p.priority))throw new R("HOST_REJECTED",`Unknown priority filter: ${String(p.priority)}`);o.priority=p.priority}if(p.containerId===null)o.containerId=null;else if(p.containerId!==void 0)o.containerId=W1(p.containerId,z_,"Container id");return o},fn=(p)=>p==="triage"||p==="backlog"||p==="todo"||p==="in-progress"||p==="done"||p==="canceled",rn=(p)=>p==="none"||p==="urgent"||p==="high"||p==="medium"||p==="low",kn=(p)=>p==="project"||p==="board"||p==="sprint",zp=(p,o)=>String(p)===p&&p.length>=1&&p.length<=o,Sx=(p,o)=>String(p)===p&&p.length<=o,eo=(p,o)=>p===null||p===void 0||Sx(p,o),hn=(p)=>zp(p,2048)&&/^https?:\/\//i.test(p)&&URL.canParse(p),Wk=(p)=>Object(p)===p&&!Array.isArray(p)&&eo(p.name,256)&&eo(p.avatarUrl,2048),an=(p)=>Object(p)===p&&!Array.isArray(p)&&(p.id===null||zp(p.id,1024))&&Sx(p.name,256)&&(p.category===null||fn(p.category)),nn=(p)=>Object(p)===p&&!Array.isArray(p)&&zp(p.id,1024)&&zp(p.name,256)&&eo(p.color,32),Tn=(p)=>Object(p)===p&&!Array.isArray(p)&&zp(p.id,1024)&&zp(p.label,zk)&&Sx(p.value,Mk),On=(p)=>Object(p)===p&&!Array.isArray(p)&&Number.isInteger(p.total)&&p.total>=0&&Number.isInteger(p.done)&&p.done>=0&&(p.more===!0||p.more===!1),gn=(p)=>Object(p)===p&&!Array.isArray(p)&&zp(p.id,1024)&&eo(p.key,64)&&zp(p.name,256),An=(p)=>Object(p)===p&&!Array.isArray(p)&&zp(p.id,1024)&&eo(p.key,64)&&zp(p.name,256)&&(p.kind===void 0||kn(p.kind))&&(p.parent===void 0||p.parent===null||gn(p.parent)),V_=(p)=>Object(p)===p&&!Array.isArray(p)&&zp(p.provider,256)&&zp(p.id,1024)&&zp(p.identifier,128)&&Sx(p.title,4096)&&hn(p.url)&&(p.state===null||an(p.state))&&(p.priority===void 0||p.priority===null||rn(p.priority))&&(p.labels===void 0||Array.isArray(p.labels)&&p.labels.length<=mb&&p.labels.every(nn))&&(p.fields===void 0||Array.isArray(p.fields)&&p.fields.length<=uk&&p.fields.every(Tn))&&(p.assignee===void 0||p.assignee===null||Wk(p.assignee))&&(p.container===void 0||p.container===null||An(p.container))&&(p.progress===void 0||p.progress===null||On(p.progress))&&eo(p.updatedAt,64)&&(p.parent===void 0||p.parent===null||V_(p.parent)),Un=(p)=>Object(p)===p&&!Array.isArray(p)&&zp(p.id,1024)&&Sx(p.body,65536)&&eo(p.createdAt,64)&&(p.author===null||Wk(p.author)),wn=(p)=>V_(p)&&eo(p.description,262144)&&(p.comments===void 0||Array.isArray(p.comments)&&p.comments.length<=mb&&p.comments.every(Un))&&(p.children===void 0||Array.isArray(p.children)&&p.children.length<=mb&&p.children.every(V_))&&(p.childrenMore===void 0||p.childrenMore===!0||p.childrenMore===!1),Sn=(p)=>{if(Object(p)!==p||Array.isArray(p))return!1;if(p.connected===!1)return!0;return p.connected===!0&&Array.isArray(p.items)&&p.items.length<=mb&&p.items.every(V_)&&eo(p.cursor,M_)&&(p.hasMore===!0||p.hasMore===!1)},Rn=(p)=>{if(Object(p)!==p||Array.isArray(p))return!1;if(p.connected===!1)return!0;return p.connected===!0&&(p.item===null||wn(p.item))},Gn=(p)=>Object(p)===p&&!Array.isArray(p)&&zp(p.name,256)&&Array.isArray(p.stateFilters)&&p.stateFilters.length<=Ux&&p.stateFilters.every((o)=>zp(o,Ux))&&(p.people===!0||p.people===!1)&&(p.priority===!0||p.priority===!1),Ik=(p,o)=>{if(!p||!("op"in p)||!("result"in p)||o!==void 0&&p.op!==o)return!1;if(p.op==="list")return Sn(p.result);if(p.op==="get")return Rn(p.result);if(p.op==="filters")return Gn(p.result);return!1},I1=({envelope:p,nextId:o,send:b})=>{let x=async(_)=>{let c=await b({...p,type:"tracker",id:o(),payload:_});if(!Ik(c,_.op))throw new R("HOST_REJECTED","Host did not return tracker data.");return c};return{list:async(_={})=>{let c=await x({op:"list",options:cn(_)});if(c.op!=="list")throw new R("HOST_REJECTED","Host did not return tracker items.");return c.result},get:async(_)=>{let c=await x({op:"get",id:W1(_,z_,"Item id")});if(c.op!=="get")throw new R("HOST_REJECTED","Host did not return the tracker item.");return c.result},filters:async()=>{let _=await x({op:"filters"});if(_.op!=="filters")throw new R("HOST_REJECTED","Host did not return tracker filters.");return _.result}}};var En=(p)=>("key"in p)&&("metaKey"in p)&&("ctrlKey"in p),Cn=(p)=>(p.metaKey||p.ctrlKey)&&!p.altKey&&!p.shiftKey&&p.key.toLowerCase()==="s",Vk=()=>Promise.reject(new R("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),H_=()=>Promise.reject(new R("BAD_PATH",`File path must be 1 to ${$_} characters without NUL or backslash.`)),P_=(p)=>{if(p===void 0)return;if(Object(p)!==p||Array.isArray(p)||p.scope!==void 0&&p.scope!=="instance"&&p.scope!=="device")throw new R("HOST_REJECTED",'Storage scope must be "instance" or "device".');return p.scope==="device"?"device":void 0},P=(p)=>{return p.value+=1,`oc-${p.value}`},V1=(p={})=>{let o=p.target??("window"in globalThis?window:null);if(!o)throw new R("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let b=p.acceptSource??((a)=>a===o.parent),x=p.requestTimeoutMs??n1,_=p.trackerTimeoutMs??g1,c=new Set,f=new Set,r=new Set,T=new Set,k=new Set,n=new Set,O=new Set,A=new Set,g=new Set,N=new Set,C=new Set,M=new Set,K=[],B=null,y=null,F=new Set,d=new Set,ap=null,Ep=null,np=!1,pp=new Map,up=new Map,Z=new Map,q=!1,E={value:0},G=null,Cp=null,Ro=!1,$p=!1,Jb=null,bo=(a)=>{if(!a)return null;return{sessionId:a.id,phase:a.busy?"started":"completed"}},hp=(a)=>{o.parent.postMessage(a,"*")},Mo=()=>{if(q||o.parent===o||M.size===0||G?.features?.lateGenerateResults!==!0)return;hp({channel:I,v:V,type:"generate-late-listen"})},j=(a,i)=>{for(let u of a)try{u(i)}catch(W){console.error(W)}},Wo=(a)=>{if(!(a instanceof MessageEvent))return;if(!b(a.source))return;let i=N1(a.data);if(!i)return;if(i.type==="workspace"){let W=up.get(i.payload.subscriptionId);if(W)j([W],i.payload.snapshot);return}if(i.type==="shells"){let W=Z.get(i.payload.subscriptionId);if(W)j([W],i.payload.snapshot);return}if(i.type==="knowledge"||i.type==="workflow-runs")return $0.push(i);if(i.type==="opencode-plugin-options")return qc.push(i);if(i.type==="microphone-audio"||i.type==="microphone-ended"){Fb.handleMessage(i);return}if(i.type==="ready"){if(G=i.payload,Cp=bo(i.payload.session),E0.onReady(i.payload.features?.pageDirtyGuard===!0),j(c,i.payload),j(f,i.payload.directory),j(r,i.payload.session),Cp)j(T,Cp);if(j(k,i.payload.connection),j(n,i.payload.settings),j(O,i.payload.item),i.payload.block)j(A,i.payload.block);Mo();return}if(i.type==="service-event"){j(g,i.payload);return}if(i.type==="generate-late"){if(M.size===0)K.push(i.payload);else j(M,i.payload);return}if(i.type==="directory"){if(G)G={...G,directory:i.payload.directory};j(f,i.payload.directory);return}if(i.type==="session"){if(G)G={...G,session:i.payload.session};if(!i.payload.session)Cp=null;else if(Cp?.sessionId!==i.payload.session.id)Cp=bo(i.payload.session);j(r,i.payload.session);return}if(i.type==="session-lifecycle"){Cp=i.payload,j(T,i.payload);return}if(i.type==="connection"){if(G)G={...G,connection:i.payload.connection};j(k,i.payload.connection);return}if(i.type==="settings"){if(G)G={...G,settings:i.payload.settings};j(n,i.payload.settings);return}if(i.type==="item"){if(G)G={...G,item:i.payload.item};j(O,i.payload.item);let W=a.ports[0];W?.postMessage(null),W?.close();return}if(i.type==="status-control-event"){j(N,i.payload);return}if(i.type==="popover-closed"){j(C,i.payload);return}if(i.type==="action"){let W=(op)=>{if(!q)hp({channel:I,v:V,type:"action-result",id:i.id,payload:op})},_p=y;if(!_p){W({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>_p(i.payload)).then(()=>W({ok:!0}),(op)=>{let Tp=(op instanceof Error?op.message:String(op)).trim();W({ok:!1,error:(Tp||"Action failed.").slice(0,Ax)})});return}if(i.type==="file-open"){let W=i.payload;if(Ep&&Mr(Ep,W))return;Ep=W,j(F,i.payload);return}if(i.type==="file-saved"){j(d,i.payload.version);return}if(i.type==="file-snapshot"){let W=(Tp)=>{if(!q)hp({channel:I,v:V,type:"file-snapshot-result",id:i.id,payload:Tp})},_p=(Tp)=>W({error:(Tp.trim()||"Could not read the edited file.").slice(0,Ax)}),op=ap;if(!op){_p("This extension does not edit files.");return}Promise.resolve().then(()=>op(i.payload.purpose)).then((Tp)=>{if(vc(Tp)>U_){_p(`The file is over ${U_} ${"bytes"in Tp?"bytes":"characters"}.`);return}if(Tp.version.length>w_){_p(`The snapshot version is over ${w_} characters.`);return}W({snapshot:"bytes"in Tp?{bytes:Tp.bytes,version:Tp.version}:{content:Tp.content,version:Tp.version}})},(Tp)=>_p(Tp instanceof Error?Tp.message:String(Tp)));return}if(i.type==="resolve"){let W=(op)=>{hp({channel:I,v:V,type:"resolve-result",id:i.id,payload:op})},_p=B;if(!_p){W({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>_p(i.payload)).then((op)=>W({item:op?jb(op):null}),(op)=>{let Tp=(op instanceof Error?op.message:String(op)).trim();W({error:(Tp||"Command failed.").slice(0,Ax)})});return}let u=pp.get(i.id);if(!u)return;if(clearTimeout(u.timer),pp.delete(i.id),i.ok){u.resolve(i.payload);return}u.reject(new R(i.code,i.error))},D=(a,i=x)=>{if(q||o.parent===o)return Promise.reject(new R("HOST_UNAVAILABLE","No host frame. This page is not in an iframe."));return new Promise((u,W)=>{let _p=setTimeout(()=>{pp.delete(a.id),W(new R("HOST_TIMEOUT","Host did not answer in time."))},i);pp.set(a.id,{resolve:u,reject:W,timer:_p}),hp(a)})},xp=(a)=>D(a).then(()=>{return}),l={channel:I,v:V},Sb=(a)=>{if(!q&&o.parent!==o)hp(a)},E0=tr({envelope:l,canPost:()=>!q&&o.parent!==o,hasReady:()=>G!==null,isSupported:()=>G?.features?.pageDirtyGuard===!0,post:Sb}),yb=()=>Sb({...l,type:"file-save"}),Fb=Sr({isEnabled:()=>G?.features?.microphone===!0,envelope:l,nextId:()=>P(E),send:D,postClose:()=>{if(!q&&o.parent!==o)hp({...l,type:"microphone-close",id:P(E)})}}),nx=(a)=>{if(!En(a)||!Cn(a))return;a.preventDefault(),yb()},Zb=sr(()=>G,(a)=>{sb(a,"escape").catch(()=>{return})}),Yb=()=>{let a=G?.surface==="popover"?G.popover:void 0;if(!a)return;let i=Ro||$p;if(Jb===i)return;Jb=i,Ox(a.id,i).catch(()=>{return})},Qb=()=>{if(G?.surface!=="popover"||Ro)return;Ro=!0,Yb()},db=(a)=>{if(G?.surface!=="popover"||a.relatedTarget!==null||!Ro)return;Ro=!1,Yb()},C0=()=>{if(G?.surface!=="popover"||$p)return;$p=!0,Yb()},Tx=()=>{if(G?.surface!=="popover"||!$p)return;$p=!1,Yb()},Rb=async(a,i)=>{if(a.kind!=="projects")cp(a.projectId);let u=P(E);up.set(u,i);try{await xp({...l,type:"workspace-subscribe",id:P(E),payload:{subscriptionId:u,query:a}})}catch(W){if(up.delete(u),!q)hp({...l,type:"workspace-unsubscribe",id:P(E),payload:{subscriptionId:u}});throw W}return()=>{if(!up.delete(u)||q)return;hp({...l,type:"workspace-unsubscribe",id:P(E),payload:{subscriptionId:u}})}},ix=async(a,i)=>{if(a.kind==="session")cp(a.sessionId);if(a.kind==="project")cp(a.projectId);let u=P(E);Z.set(u,i);try{await xp({...l,type:"shells-subscribe",id:P(E),payload:{subscriptionId:u,scope:a}})}catch(W){if(Z.delete(u),!q)hp({...l,type:"shells-unsubscribe",id:P(E),payload:{subscriptionId:u}});throw W}return()=>{if(!Z.delete(u)||q)return;hp({...l,type:"shells-unsubscribe",id:P(E),payload:{subscriptionId:u}})}},qb=async(a)=>{if("key"in a&&(a.key.length===0||a.key.length>jc))throw new R("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(a.op==="set"&&!u0(a.value))throw new R("HOST_REJECTED","Storage values must be JSON.");if(a.op==="set"&&new TextEncoder().encode(JSON.stringify(a.value)).length>mc)throw new R("HOST_REJECTED","Storage value exceeds 64 KiB.");if(a.scope==="device"&&G?.features?.deviceStorage!==!0)throw new R("UNSUPPORTED","This host does not support device storage.");let i=await D({...l,type:"storage",id:P(E),payload:a});if(!i||!("storage"in i)||i.op!==a.op)throw new R("HOST_REJECTED","Host did not return storage data.");return i},sb=(a,i)=>G?.features?.popovers!==!0&&!(G?.surface==="popover"&&G.popover?.id===a)&&c1(G)!==a?Promise.reject(new R("UNSUPPORTED","This host does not support popovers.")):xp({...l,type:"popover-close",id:P(E),payload:i?{id:a,reason:i}:{id:a}}),Ox=(a,i)=>G?.features?.popovers!==!0&&!(G?.surface==="popover"&&G.popover?.id===a)?Promise.reject(new R("UNSUPPORTED","This host does not support popovers.")):xp({...l,type:"popover-anchor",id:P(E),payload:{id:a,active:i}}),$0=Nk({send:D,post:hp,emit:j,nextId:()=>P(E),isDisposed:()=>q}),qc=Zr({send:D,emit:j,nextId:()=>P(E),refuse:(a,i)=>Promise.reject(new R(a,i)),hostSupportsOptions:()=>G?.features?.opencodePluginOptions===!0});return o.addEventListener("message",Wo),hp({...l,type:"hello"}),o.addEventListener("keydown",Zb,!0),o.addEventListener("pointerover",Qb),o.addEventListener("pointermove",Qb),o.addEventListener("pointerout",db),o.addEventListener("focus",C0),o.addEventListener("blur",Tx),{onAction:(a)=>{return y=a,()=>{if(y===a)y=null}},...Gk(D,()=>P(E),cp,(a)=>Promise.reject(new R("HOST_REJECTED",a))),onProjects:(a)=>Rb({kind:"projects"},(i)=>{if(i.kind==="projects")a(i)}),onWorktrees:(a,i)=>Rb({kind:"worktrees",projectId:a},(u)=>{if(u.kind==="worktrees")i(u)}),onSessions:(a,i)=>Rb({kind:"sessions",projectId:a},(u)=>{if(u.kind==="sessions")i(u)}),onRunningShells:(a,i)=>ix(a,i),...$0.calls,readShellOutput:async(a,i)=>{cp(a,O_);let u=i?.cursor;if(u!==void 0&&(!Number.isInteger(u)||u<0))throw new R("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let W=i?.tailBytes;if(W!==void 0&&(!Number.isInteger(W)||W<1||W>g_))throw new R("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${g_}.`);let op=await D({...l,type:"shell-output",id:P(E),payload:{shellId:a,cursor:u,tailBytes:W}});if(!op||typeof op.output!=="string"||!Number.isFinite(op.cursor))throw new R("HOST_REJECTED","Host did not return shell output.");return op},stopShell:async(a)=>{if(cp(a,O_),(await D({...l,type:"shell-stop",id:P(E),payload:{shellId:a}}))?.stopped!==!0)throw new R("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(a,i)=>{cp(a),await xp({...l,type:"open-session",id:P(E),payload:{sessionId:a,messageId:i?.messageId}})},storage:{get:async(a,i)=>{let u=P_(i),W={op:"get",key:a};if(u)W.scope=u;let _p=await qb(W);return _p.op==="get"&&_p.found?_p.value:void 0},set:async(a,i,u)=>{let W=P_(u),_p={op:"set",key:a,value:i};if(W)_p.scope=W;await qb(_p)},delete:async(a,i)=>{let u=P_(i),W={op:"delete",key:a};if(u)W.scope=u;await qb(W)},keys:async(a)=>{let i=P_(a),u={op:"keys"};if(i)u.scope=i;let W=await qb(u);if(W.op!=="keys")throw new R("HOST_REJECTED","Expected storage keys.");return W.keys}},...Yr(c,()=>G),onDirectory:(a)=>{if(f.add(a),G)a(G.directory);return()=>{f.delete(a)}},onSession:(a)=>{if(r.add(a),G)a(G.session);return()=>{r.delete(a)}},onSessionLifecycle:(a)=>{if(T.add(a),Cp)a(Cp);return()=>{T.delete(a)}},onConnection:(a)=>{if(k.add(a),G)a(G.connection);return()=>{k.delete(a)}},onSettings:(a)=>{if(n.add(a),G)a(G.settings);return()=>{n.delete(a)}},onItem:(a)=>{if(O.add(a),G)a(G.item);return()=>{O.delete(a)}},onBlock:(a)=>{if(A.add(a),G?.block)a(G.block);return()=>{A.delete(a)}},onServiceEvent:(a)=>{return g.add(a),()=>{g.delete(a)}},onStatusControl:(a)=>{return N.add(a),()=>{N.delete(a)}},onPopoverClosed:(a)=>{return C.add(a),()=>{C.delete(a)}},setStatusControls:(a)=>{if(G?.features?.statusControls!==!0)return Promise.reject(new R("UNSUPPORTED","This host does not support status controls."));if(!$r(a))return Promise.reject(new R("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options."));return xp({...l,type:"status-controls",id:P(E),payload:{controls:a}})},openPopover:(a)=>{if(G?.features?.popovers!==!0)return Promise.reject(new R("UNSUPPORTED","This host does not support popovers."));if(!_1(a))return Promise.reject(new R("HOST_REJECTED","Popover requests need bounded geometry and JSON data."));return xp({...l,type:"popover-open",id:P(E),payload:a})},closePopover:sb,setPopoverAnchorActive:Ox,onResolve:(a)=>{return B=a,()=>{if(B===a)B=null}},toast:(a)=>{let i=a.message.trim();if(!i||i.length>G_)return Promise.reject(new R("HOST_REJECTED",`Toast message must contain 1 to ${G_} characters.`));if(a.copy&&a.copy!==!0&&(!a.copy.text.length||a.copy.text.length>E_))return Promise.reject(new R("HOST_REJECTED",`Toast copy text must contain 1 to ${E_} characters.`));return xp({channel:I,v:V,type:"toast",id:P(E),payload:{...a,message:i}})},openUrl:(a)=>xp({channel:I,v:V,type:"open-url",id:P(E),payload:{url:a}}),...Br(xp,()=>P(E),(a)=>Promise.reject(new R("HOST_REJECTED",a))),answerBlock:(a)=>xp({channel:I,v:V,type:"block-answer",id:P(E),payload:{text:a.trim().slice(0,k1)}}),writeClipboard:(a)=>xp({channel:I,v:V,type:"clipboard-write",id:P(E),payload:{text:a}}),compose:(a)=>xp({channel:I,v:V,type:"compose",id:P(E),payload:a}),attach:(a)=>xp({channel:I,v:V,type:"attach",id:P(E),payload:jb(a)}),startSession:async(a)=>{if(a.projectId!==void 0)cp(a.projectId);let i=a.worktree;if(i&&i!==!0)if(i.kind==="existing")cp(i.directory);else{if(i.name!==void 0)cp(i.name,200);if(i.baseBranch!==void 0)cp(i.baseBranch,200)}let u=await D({channel:I,v:V,type:"start-session",id:P(E),payload:A1(a)},p.requestTimeoutMs??180000);if(!h1(u))throw new R("HOST_REJECTED","Host did not return a session.");return u},prompt:(a)=>D({channel:I,v:V,type:"prompt",id:P(E),payload:U1(a)}).then((i)=>{if(!a1(i))throw new R("HOST_REJECTED","Host did not return a prompt result.");return i}),...Ak(xp,()=>P(E),(a,i)=>Promise.reject(new R(a,i)),()=>G?.features?.sessionLinks===!0),...Pr(D,()=>P(E),(a,i)=>Promise.reject(new R(a,i)),()=>G?.features?.modelPicker===!0),...Kr(D,()=>P(E),(a,i)=>Promise.reject(new R(a,i)),()=>G?.features?.notify===!0),...Nr(xp,()=>P(E),(a,i)=>Promise.reject(new R(a,i)),()=>G?.features?.statusSummary===!0?G.statusScope:void 0),...qc.calls,close:()=>xp({channel:I,v:V,type:"close",id:P(E)}),oauthStart:()=>xp({channel:I,v:V,type:"oauth-start",id:P(E)}),oauthDisconnect:()=>xp({channel:I,v:V,type:"oauth-disconnect",id:P(E)}),request:(a)=>(wx(a.path)?D({channel:I,v:V,type:"request",id:P(E),payload:a}):Vk()).then((i)=>{if(!W_(i))throw new R("HOST_REJECTED","Host request result was empty.");return i}),serviceRequest:Sk(D,()=>P(E),(a,i)=>Promise.reject(new R(a,i)),Vk,()=>G?.features?.serviceBytes===!0),serviceStatus:()=>D({channel:I,v:V,type:"service-status",id:P(E)}).then((a)=>{if(!R1(a))throw new R("HOST_REJECTED","Host did not return service status.");return a}),tracker:I1({envelope:l,nextId:()=>P(E),send:(a)=>D(a,_)}),readFile:(a)=>(z0(a)?D({channel:I,v:V,type:"file-read",id:P(E),payload:{path:a}}):H_()).then((i)=>{if(!G1(i))throw new R("HOST_REJECTED","Host did not return file content.");return i}),writeFile:(a,i)=>{if(!z0(a))return H_();if(i.length>X_)return Promise.reject(new R("FILE_TOO_LARGE",`Content is over ${X_} characters.`));return D({channel:I,v:V,type:"file-write",id:P(E),payload:{path:a,content:i}}).then((u)=>{if(!E1(u))throw new R("HOST_REJECTED","Host did not confirm the write.");return u})},listDir:(a)=>(z0(a)?D({channel:I,v:V,type:"file-list",id:P(E),payload:{path:a}}):H_()).then((i)=>{if(!C1(i))throw new R("HOST_REJECTED","Host did not return directory entries.");return i}),stat:(a)=>(z0(a)?D({channel:I,v:V,type:"file-stat",id:P(E),payload:{path:a}}):H_()).then((i)=>{if(!$1(i))throw new R("HOST_REJECTED","Host did not return file status.");return i}),generate:(a)=>{let i=a.prompt.trim(),u=a.system?.trim();if(i.length===0||i.length>N_)return Promise.reject(new R("HOST_REJECTED",`Prompt must be 1 to ${N_} characters.`));if(u!==void 0&&(u.length===0||u.length>u_))return Promise.reject(new R("HOST_REJECTED",`System prompt must be 1 to ${u_} characters.`));let W=a.maxOutputTokens===void 0?void 0:Math.min(T1,Math.max(1,Math.floor(a.maxOutputTokens)));if(W!==void 0&&!Number.isFinite(W))return Promise.reject(new R("HOST_REJECTED","maxOutputTokens must be a number."));let _p={prompt:i};if(u!==void 0)_p.system=u;if(W!==void 0)_p.maxOutputTokens=W;return D({channel:I,v:V,type:"generate",id:P(E),payload:_p},p.requestTimeoutMs??i1).then((op)=>{if(!X1(op))throw new R("HOST_REJECTED","Host did not return generated text.");return op})},onLateGenerateResult:(a)=>{M.add(a);for(let i of K.splice(0))j([a],i);return Mo(),()=>{M.delete(a)}},openMicrophone:Fb.open,setBadge:(a)=>xp({channel:I,v:V,type:"badge",id:P(E),payload:{count:w1(a)}}),setHeight:(a)=>xp({channel:I,v:V,type:"resize",id:P(E),payload:{height:S1(a)}}),onFileOpen:(a)=>{if(F.add(a),!np)np=!0,o.addEventListener("keydown",nx,!0);if(Ep)a(Ep);return()=>{F.delete(a)}},onFileSnapshot:(a)=>{return ap=a,()=>{if(ap===a)ap=null}},onFileSaved:(a)=>{return d.add(a),()=>{d.delete(a)}},reportFileChange:(a)=>Sb({...l,type:"file-change",payload:{dirty:a.dirty,edited:a.edited}}),requestFileSave:yb,reportFileUnsupported:()=>Sb({...l,type:"file-unsupported"}),reportPageDirty:E0.report,dispose:()=>{E0.dispose();for(let a of up.keys())hp({...l,type:"workspace-unsubscribe",id:P(E),payload:{subscriptionId:a}});up.clear();for(let a of Z.keys())hp({...l,type:"shells-unsubscribe",id:P(E),payload:{subscriptionId:a}});if(Z.clear(),$0.dispose(),qc.dispose(),Fb.release(),q=!0,B=null,y=null,ap=null,F.clear(),d.clear(),np)o.removeEventListener("keydown",nx,!0);o.removeEventListener("message",Wo),o.removeEventListener("keydown",Zb,!0),o.removeEventListener("pointerover",Qb),o.removeEventListener("pointermove",Qb),o.removeEventListener("pointerout",db),o.removeEventListener("focus",C0),o.removeEventListener("blur",Tx);for(let a of pp.values())clearTimeout(a.timer),a.reject(new R("HOST_UNAVAILABLE","Host client was disposed."));pp.clear(),c.clear(),f.clear(),r.clear(),T.clear(),k.clear(),n.clear(),O.clear(),A.clear(),g.clear(),N.clear(),C.clear(),M.clear(),K.length=0}}};var Hk=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var cg=new Set(Hk);var Pk=["none","agent","user"];var hg=new Set(Pk);var $n=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],Xn=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],Lk=(p,o)=>{o.style.colorScheme=p.mode;for(let[b,x]of $n)o.style.setProperty(b,p.tokens[x]);for(let[b,x,_]of Xn){let c=p.tokens[_]??"";o.style.setProperty(b,c),o.style.setProperty(x,c)}o.style.setProperty("font-family",p.tokens.font),o.style.setProperty("font-size",p.tokens.fontSize??"0.875rem"),o.style.setProperty("line-height","1.45"),o.style.setProperty("color",p.tokens.foreground)},H1=(p,o)=>{if(Lk(p.theme,o),o.dataset)o.dataset.ocSurface=p.surface,o.dataset.ocTheme=p.theme.mode};var Nn={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg",primary:"primary","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},ip=(p,o)=>`var(--${p}, var(--oc-${Nn[p]}, ${o}))`,Bb=ip("surface-background","transparent"),Rx=ip("surface-elevated","transparent"),J1=ip("surface-elevated-foreground","inherit"),Q=ip("surface-foreground","inherit"),e=ip("surface-muted-foreground","gray"),L_=ip("interactive-border","currentColor"),Kk=ip("interactive-hover","transparent"),P1=ip("interactive-selection","transparent"),L1=ip("interactive-selection-foreground","inherit"),D_=ip("primary","currentColor"),Dk=ip("primary-text","inherit"),Gx=ip("error-text","inherit"),un=ip("font-sans","inherit"),K1=ip("font-mono","monospace"),$x=ip("radius","9px"),pb=`calc(${$x} - 2px)`,Jk=`calc(${$x} - 4px)`,yk=(p)=>`calc(${$x} * ${p} / 9)`,Cx=(p,o,b="transparent")=>`color-mix(in srgb, ${p} ${o}, ${b})`,m=(p,o,b)=>Cx(p,`${o}%`,b),Ex="var(--oc-sdk-ink)",I0=ip("status-error","red"),D1=(p,o="0.5px")=>`box-shadow: inset 0 0 0 ${o} ${p};`,Fk=`outline: 1.5px solid ${m(Q,60)}; outline-offset: -1.5px;`,W0="border-color: transparent; box-shadow: none;",Zk=(p)=>`color(from ${I0} xyz-d65 calc(clamp(0, (${p}) * 99999, 1) * 0.9505) clamp(0, (${p}) * 99999, 1) calc(clamp(0, (${p}) * 99999, 1) * 1.089))`,zn=`
:where(:root) { accent-color: ${Q}; caret-color: ${D_}; }
:root {
  --oc-sdk-ink: ${Bb};
  --oc-sdk-danger-ink: ${Bb};
  --oc-sdk-danger-away: ${I0};
  --oc-sdk-edge: ${m(Q,8)};
  --oc-sdk-field-bg: ${Rx};
  --oc-sdk-raised-bg: ${Bb};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.07);
  --oc-sdk-trigger: 6%;
  --oc-sdk-trigger-hover: 9%;
  --oc-sdk-trigger-open: 11%;
  --oc-sdk-float-surface: ${Bb};
  --oc-sdk-float-fg: ${Q};
  --oc-sdk-float-muted: ${m(Q,25,e)};
  --oc-sdk-float-opacity: 86%;
  --oc-sdk-float-filter: blur(22px) brightness(1.15) saturate(1.2);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.09);
  --oc-sdk-float: 0 2px 6px -2px rgb(0 0 0 / 0.07), 0 16px 36px -10px rgb(0 0 0 / 0.16);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${m(Q,8)};
  --oc-sdk-field-bg: ${m(Bb,50,Rx)};
  --oc-sdk-raised-bg: ${Rx};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.2);
  --oc-sdk-trigger: 7%;
  --oc-sdk-trigger-hover: 10%;
  --oc-sdk-trigger-open: 12%;
  --oc-sdk-float-surface: ${Rx};
  --oc-sdk-float-fg: ${J1};
  --oc-sdk-float-muted: ${m(J1,25,e)};
  --oc-sdk-float-opacity: 78%;
  --oc-sdk-float-filter: blur(26px) brightness(0.56) saturate(1.65);
  --oc-sdk-float-edge: rgb(255 255 255 / 0.07);
  --oc-sdk-float: 0 2px 6px 0 rgb(0 0 0 / 0.18), 0 18px 44px -10px rgb(0 0 0 / 0.5);
}
@supports (color: rgb(from red r g b / 1)) {
  :root { --oc-sdk-ink: rgb(from ${Bb} r g b / 1); --oc-sdk-float-surface: rgb(from ${Bb} r g b / 1); }
  :root[data-oc-theme="dark"] { --oc-sdk-float-surface: rgb(from ${Rx} r g b / 1); }
}
@supports (color: color(from red xyz-d65 calc(x * 1) y z)) {
  :root { --oc-sdk-danger-ink: ${Zk("0.179 - y")}; --oc-sdk-danger-away: ${Zk("y - 0.179")}; }
}`,K_=(p)=>{let o=ip(`status-${p}`,"currentColor");return`
.oc-sdk[data-tone="${p}"], .oc-sdk [data-tone="${p}"] { --oc-sdk-tone: ${o}; --oc-sdk-tone-text: ${ip(`${p}-text`,"inherit")}; }`},U=(p)=>`calc(${p}rem / 14)`,Mn=`
.oc-sdk { box-sizing: border-box; font-size: 0.875rem; line-height: 1.45; }
.oc-sdk *, .oc-sdk *::before, .oc-sdk *::after { box-sizing: border-box; }
.oc-sdk [hidden] { display: none; }
/* :where() keeps the reset at zero specificity so every primitive class below overrides it. */
:where(.oc-sdk) :where(button, input, textarea), :where(button.oc-sdk, input.oc-sdk, textarea.oc-sdk) { font: inherit; color: inherit; margin: 0; }
:where(.oc-sdk) :where(button), :where(button.oc-sdk) { cursor: pointer; background: none; border: 0; padding: 0; }
.oc-sdk button:disabled, button.oc-sdk:disabled, .oc-sdk[aria-disabled="true"], .oc-sdk [aria-disabled="true"] { opacity: .5; pointer-events: none; }

.oc-sdk-btn { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: ${U(8)}; height: ${U(32)}; padding: 0 ${U(12)}; border: 1px solid transparent; font-size: 0.875rem; font-weight: 500; line-height: 1; white-space: nowrap; }
.oc-sdk-btn[data-size="sm"] { gap: ${U(6)}; height: ${U(28)}; padding: 0 ${U(10)}; font-size: 0.8125rem; }
.oc-sdk-btn[data-size="xs"] { gap: ${U(4)}; height: ${U(24)}; padding: 0 ${U(8)}; font-size: 0.75rem; }
.oc-sdk-btn[data-loading="true"] { opacity: .5; pointer-events: none; }
.oc-sdk-btn .oc-sdk-spinner-ring { width: ${U(14)}; height: ${U(14)}; }
.oc-sdk-btn-state { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
.oc-sdk-btn[data-feedback] > .oc-sdk-btn-label { opacity: 0; }
.oc-sdk-announcer { position: fixed; inset: 0 auto auto 0; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.oc-sdk-field { display: flex; flex-direction: column; gap: ${U(4)}; min-width: 0; }
.oc-sdk-field-label { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-field-note { font-size: 0.75rem; }
.oc-sdk-input { display: block; width: 100%; min-width: 0; height: ${U(32)}; padding: 0 ${U(10)}; border: 0; font-size: 0.875rem; line-height: 1.45; appearance: none; }
textarea.oc-sdk-input { height: auto; padding: ${U(8)} ${U(10)}; resize: vertical; }

.oc-sdk-search { position: relative; min-width: 0; }
.oc-sdk-search .oc-sdk-input { padding-inline: ${U(34)}; }
.oc-sdk-search-icon { position: absolute; inset-inline-start: ${U(11)}; top: 50%; transform: translateY(-50%); pointer-events: none; }
.oc-sdk-search-clear { position: absolute; inset-inline-end: ${U(4)}; top: 50%; transform: translateY(-50%); display: none; align-items: center; justify-content: center; width: ${U(24)}; height: ${U(24)}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-clear { display: inline-flex; }

.oc-sdk-select { position: relative; display: flex; flex-direction: column; gap: ${U(4)}; min-width: 0; }
.oc-sdk-trigger { display: inline-flex; align-items: center; gap: ${U(6)}; align-self: flex-start; width: auto; max-width: 100%; min-width: 0; height: ${U(28)}; padding: 0 ${U(10)}; border: 1px solid transparent; font-size: 0.8125rem; text-align: start; }
.oc-sdk-trigger-value { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-trigger-chevron { flex: 0 0 auto; }
.oc-sdk-popup { position: fixed; z-index: 50; display: flex; flex-direction: column; min-width: ${U(160)}; max-width: calc(100vw - ${U(16)}); max-height: min(${U(320)}, calc(100vh - ${U(16)})); overflow: auto; padding: ${U(4)}; border: 1px solid transparent; }
.oc-sdk-popup-search { flex: 0 0 auto; padding: ${U(2)} ${U(2)} ${U(4)}; }
.oc-sdk-popup-search .oc-sdk-input { height: ${U(28)}; font-size: 0.8125rem; }
.oc-sdk-option { display: flex; align-items: center; gap: ${U(8)}; width: 100%; min-height: ${U(28)}; padding: ${U(4)} ${U(8)}; font-size: 0.8125rem; text-align: start; }
.oc-sdk-option-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-option-hint { flex: 0 0 auto; font-size: 0.75rem; }
.oc-sdk-option-check { flex: 0 0 auto; display: inline-flex; width: ${U(14)}; visibility: hidden; }
.oc-sdk-option[aria-selected="true"] > .oc-sdk-option-check { visibility: visible; }
.oc-sdk-popup-empty { padding: ${U(8)}; font-size: 0.8125rem; }

.oc-sdk-check { display: inline-flex; align-items: flex-start; gap: ${U(8)}; width: 100%; text-align: start; }
.oc-sdk-check-box { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: ${U(14)}; height: ${U(14)}; margin-top: ${U(3)}; border: 1px solid transparent; }
.oc-sdk-check-box > svg { display: none; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box > svg { display: block; }
.oc-sdk-check-thumb { flex: 0 0 auto; position: relative; width: ${U(28)}; height: ${U(16)}; margin-top: ${U(2)}; --oc-sdk-thumb-travel: ${U(12)}; }
.oc-sdk-check-thumb:dir(rtl) { --oc-sdk-thumb-travel: ${U(-12)}; }
.oc-sdk-check-thumb::after { content: ""; position: absolute; top: ${U(2)}; inset-inline-start: ${U(2)}; width: ${U(12)}; height: ${U(12)}; }
.oc-sdk-check-text { display: flex; flex-direction: column; min-width: 0; }
.oc-sdk-check-label { font-size: 0.875rem; }
.oc-sdk-check-desc { font-size: 0.75rem; }

.oc-sdk-tabs { position: relative; display: inline-flex; gap: ${U(2)}; padding: ${U(2)}; max-width: 100%; overflow: auto; }
.oc-sdk-tab { display: inline-flex; align-items: center; gap: ${U(6)}; height: ${U(28)}; padding: 0 ${U(10)}; border: 1px solid transparent; font-size: 0.8125rem; font-weight: 500; white-space: nowrap; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tab { position: relative; height: ${U(24)}; }
.oc-sdk-tabs-indicator { position: absolute; top: 0; left: 0; border: 1px solid transparent; pointer-events: none; }
.oc-sdk-tab-count { font-size: 0.75rem; font-variant-numeric: tabular-nums; }

.oc-sdk-badge { display: inline-flex; align-items: center; padding: ${U(1)} ${U(6)}; font-size: ${U(11)}; font-weight: 500; line-height: ${U(16)}; white-space: nowrap; }

.oc-sdk-list { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.oc-sdk-row { display: flex; align-items: center; gap: ${U(8)}; width: 100%; min-height: ${U(28)}; padding: ${U(4)} ${U(8)}; text-align: start; }
.oc-sdk-row-lead { flex: 0 0 auto; width: ${U(64)}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
.oc-sdk-row-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-row-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-meta { flex: 0 0 auto; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-list-empty { padding: ${U(16)} ${U(8)}; text-align: center; font-size: 0.8125rem; }

.oc-sdk-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${U(4)}; padding: ${U(40)} ${U(16)}; text-align: center; }
.oc-sdk-empty-title { margin: 0; font-size: 0.8125rem; font-weight: 600; }
.oc-sdk-empty-body { margin: 0; max-width: 32rem; font-size: 0.8125rem; }
.oc-sdk-empty-action { margin-top: ${U(12)}; }

@keyframes oc-sdk-spin { to { transform: rotate(360deg); } }
.oc-sdk-spinner { display: inline-flex; align-items: center; gap: ${U(8)}; font-size: 0.8125rem; }
.oc-sdk-spinner-ring { width: ${U(16)}; height: ${U(16)}; border: 2px solid transparent; animation: oc-sdk-spin .8s linear infinite; }
.oc-sdk-spinner[data-size="sm"] .oc-sdk-spinner-ring { width: ${U(12)}; height: ${U(12)}; }

.oc-sdk-banner { display: flex; align-items: flex-start; gap: ${U(10)}; padding: ${U(10)} ${U(12)}; border: 1px solid transparent; }
.oc-sdk-banner-icon { flex: 0 0 auto; margin-top: ${U(1.5)}; }
.oc-sdk-banner-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: ${U(2)}; }
.oc-sdk-banner-title { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-banner-body { font-size: 0.8125rem; }
.oc-sdk-banner-action { flex: 0 0 auto; }

.oc-sdk-separator { display: flex; align-items: center; gap: ${U(8)}; width: 100%; margin: ${U(8)} 0; font-size: 0.75rem; }
.oc-sdk-separator::before, .oc-sdk-separator::after { content: ""; flex: 1 1 auto; height: 1px; }
.oc-sdk-separator[data-labeled="false"]::after { display: none; }
.oc-sdk-popup > .oc-sdk-separator { width: auto; margin: ${U(2)} ${U(-4)}; }

.oc-sdk-progress { display: flex; flex-direction: column; gap: ${U(4)}; min-width: 0; }
.oc-sdk-progress-label { display: flex; justify-content: space-between; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-progress-track { height: ${U(6)}; overflow: hidden; }
.oc-sdk-progress-fill { height: 100%; transform-origin: left; transition: transform 200ms ease-out; }
.oc-sdk-progress-fill:dir(rtl) { transform-origin: right; }
.oc-sdk-progress-value { display: inline-flex; align-items: center; gap: ${U(2)}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { font-weight: 600; }

.oc-sdk-menu { position: relative; display: inline-flex; }

.oc-sdk-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.oc-sdk-text img { display: block; max-width: 100%; margin: ${U(8)} 0; }

/* Under a finger the controls reach the app's touch sizes: rows and options 44px like its sheets, every other
   control at least 36px. Inputs keep 16px text, below which iOS zooms the page on focus. */
@media (pointer: coarse) {
  .oc-sdk-btn, .oc-sdk-input { height: ${U(40)}; }
  .oc-sdk-btn[data-size="sm"], .oc-sdk-btn[data-size="xs"], .oc-sdk-trigger, .oc-sdk-tab, .oc-sdk-tabs[data-track="true"] > .oc-sdk-tab, .oc-sdk-popup-search .oc-sdk-input { height: ${U(36)}; }
  .oc-sdk-input, .oc-sdk-popup-search .oc-sdk-input { font-size: max(16px, 0.875rem); }
  .oc-sdk-search-clear { width: ${U(36)}; height: ${U(36)}; inset-inline-end: 0; }
  .oc-sdk-row, .oc-sdk-option { min-height: ${U(44)}; }
  .oc-sdk-check { min-height: ${U(36)}; padding: ${U(8)} 0; }
  .oc-sdk-check-thumb { width: ${U(36)}; height: ${U(20)}; margin-top: 0; --oc-sdk-thumb-travel: ${U(16)}; }
  .oc-sdk-check-thumb:dir(rtl) { --oc-sdk-thumb-travel: ${U(-16)}; }
  .oc-sdk-check-thumb::after { width: ${U(16)}; height: ${U(16)}; }
}
`,Yk=`${zn}
.oc-sdk { color: ${Q}; font-family: ${un}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { background-image: none; ${Fk} }
.oc-sdk-mono { font-family: ${K1}; }
.oc-sdk-muted { color: ${e}; }
${K_("success")}${K_("warning")}${K_("error")}${K_("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${D_}; --oc-sdk-tone-text: ${Dk}; }

.oc-sdk-btn { border-radius: ${pb}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${Jk}; }
.oc-sdk-btn[data-variant="default"] { color: ${Ex}; background: ${Q}; ${W0} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${m(Q,90,Ex)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${m(Q,83,Ex)}; }
.oc-sdk-btn[data-variant="secondary"], .oc-sdk-btn[data-variant="outline"] { background: ${m(Q,7)}; color: ${Q}; ${W0} }
.oc-sdk-btn[data-variant="outline"] { border-top-color: ${m(Q,4)}; }
.oc-sdk-btn[data-variant="secondary"]:hover, .oc-sdk-btn[data-variant="outline"]:hover { background: ${m(Q,11)}; }
.oc-sdk-btn[data-variant="secondary"]:active, .oc-sdk-btn[data-variant="outline"]:active, .oc-sdk-btn[data-variant="secondary"][aria-expanded="true"], .oc-sdk-btn[data-variant="outline"][aria-expanded="true"] { background: ${m(Q,15)}; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; color: ${e}; }
.oc-sdk-btn[data-variant="ghost"]:hover, .oc-sdk-btn[data-variant="ghost"]:active, .oc-sdk-btn[data-variant="ghost"]:focus-visible, .oc-sdk-btn[data-variant="ghost"][aria-expanded="true"] { background: transparent; color: ${Q}; }
.oc-sdk-btn[data-variant="destructive"] { background: transparent; color: ${Gx}; ${W0} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: transparent; color: ${m(Gx,78,Q)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: transparent; color: ${m(Gx,65,Q)}; }
.oc-sdk-btn[data-variant="destructive-confirm"] { color: var(--oc-sdk-danger-ink); background: ${I0}; ${W0} }
.oc-sdk-btn[data-variant="destructive-confirm"]:hover { background: ${m(I0,90,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="destructive-confirm"]:active { background: ${m(I0,80,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="default"]:focus-visible, .oc-sdk-btn[data-variant="destructive-confirm"]:focus-visible { outline-offset: 1.5px; }

.oc-sdk-field-note { color: ${e}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${Gx}; }
.oc-sdk-input { border-radius: ${pb}; background: var(--oc-sdk-field-bg); color: ${J1}; caret-color: ${D_}; ${D1(m(Q,16))} }
.oc-sdk-input::placeholder { color: ${e}; }
.oc-sdk-input:hover:not(:focus) { background-image: none; }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${D1(m(Q,45),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${D1(I0,"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${K1}; }

.oc-sdk-search-icon, .oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${e}; }
.oc-sdk-search-clear { border-radius: ${Jk}; color: ${e}; transition: color 150ms ease-out; }
.oc-sdk-search-clear:hover { background: transparent; color: ${Q}; }

.oc-sdk-trigger { border-radius: ${pb}; background: ${Cx(Q,"var(--oc-sdk-trigger)")}; color: ${Q}; ${W0} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background: ${Cx(Q,"var(--oc-sdk-trigger-hover)")}; }
.oc-sdk-trigger[aria-expanded="true"] { background: ${Cx(Q,"var(--oc-sdk-trigger-open)")}; }
.oc-sdk-trigger-value[data-empty="true"] { color: ${e}; }
.oc-sdk-trigger-chevron { color: ${e}; }
.oc-sdk-popup { --surface-foreground: var(--oc-sdk-float-fg); --surface-muted-foreground: var(--oc-sdk-float-muted); border-color: var(--oc-sdk-float-edge); border-radius: ${yk(12)}; background: ${Cx("var(--oc-sdk-float-surface)","var(--oc-sdk-float-opacity)")}; -webkit-backdrop-filter: var(--oc-sdk-float-filter); backdrop-filter: var(--oc-sdk-float-filter); color: var(--oc-sdk-float-fg); box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: ${pb}; }
.oc-sdk-option[data-active="true"], .oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${Kk}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${P1}; color: ${L1}; }
.oc-sdk-option-check { color: ${Q}; }
.oc-sdk-option[data-destructive="true"] { color: ${Gx}; }
.oc-sdk-option-hint { color: ${e}; }
.oc-sdk-popup-empty { color: ${e}; }

.oc-sdk-check-box { border-color: ${m(Q,40,L_)}; border-radius: ${yk(4)}; color: ${Ex}; transition: background 150ms ease-out, border-color 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-box { border-color: ${m(Q,65,L_)}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { background: ${Q}; border-color: transparent; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${m(Q,16)}; transition: background 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-thumb { background: ${m(Q,22)}; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${e}; transition: transform 160ms ease-out, background 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${Q}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { background: ${Ex}; transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
button.oc-sdk-check:focus-visible { box-shadow: none; outline: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { background-image: none; outline: 1.5px solid ${m(Q,60)}; outline-offset: 1.5px; }
.oc-sdk-check-desc { color: ${e}; }

.oc-sdk-tabs { border-radius: ${$x}; }
.oc-sdk-tabs[data-track="true"] { background: ${m(Q,4)}; box-shadow: none; }
.oc-sdk-tab { border-radius: ${pb}; color: ${e}; transition: color 150ms ease-out; }
.oc-sdk-tab:hover { color: ${Q}; }
.oc-sdk-tab[aria-selected="true"] { color: ${L1}; background: ${P1}; border-color: transparent; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${Q}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); }
.oc-sdk-tabs-indicator { border-radius: ${pb}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); transition: transform 160ms ease-out, width 160ms ease-out; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tabs-indicator:not([hidden]) ~ .oc-sdk-tab[aria-selected="true"] { background: transparent; ${W0} }
.oc-sdk-tab-count { color: ${e}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${m(Q,6)}; color: ${e}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${m("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: ${pb}; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${Kk}; }
.oc-sdk-row[aria-selected="true"] { background: ${P1}; color: ${L1}; }
.oc-sdk-list { border-radius: ${pb}; }
.oc-sdk-list:focus-visible:not(:has(> [data-active="true"])), .oc-sdk-list:focus-visible > .oc-sdk-row[data-active="true"] { ${Fk} }
.oc-sdk-row-lead { font-family: ${K1}; color: ${e}; }
.oc-sdk-row-sub { color: ${e}; }
.oc-sdk-row-meta { color: ${e}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${e}; }

.oc-sdk-empty-body { color: ${e}; }

.oc-sdk-spinner { color: ${e}; }
.oc-sdk-spinner-ring { border-color: ${m("currentColor",24)}; border-top-color: currentColor; border-radius: 9999px; }

.oc-sdk-banner { border-color: transparent; border-radius: ${$x}; background: ${m("var(--oc-sdk-tone)",8)}; }
.oc-sdk-banner-icon { color: var(--oc-sdk-tone); }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-icon ~ .oc-sdk-banner-text > .oc-sdk-banner-title { color: ${Q}; }
.oc-sdk-banner-body { color: ${e}; }

.oc-sdk-separator { color: ${e}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${m(L_,40)}; }

.oc-sdk-progress-label { color: ${e}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${m(Q,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${D_}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${ip("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${ip("success-text","inherit")}; }

.oc-sdk-text a { color: ${Dk}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: ${pb}; border: 1px solid ${m(L_,60)}; }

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
`,Vp=`
${sc}
${Mn}
${Yk}`;var Qk=`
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
`;var dk=`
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
${Qk}
`;var Pn=1500,Ln=800,qk=20000,Kn=["可以，继续","先别做","收到"],Hb=200,G0=88,Dn=280,Ch=160,Qp=32,Jn=760,df=0.4,$h=1.8,sk=0.1,Xh="bp-view",jk=4,Gp="orchestrator",yn=24,vo="C:\\Users\\hspcadmin",mk={running:"运行中",waiting:"待批准",idle:"空闲",error:"失败",unknown:"未知"},wf="节点正在等待批准或表单答复；再次运行会再发一次任务",qf='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M5 3.5 12 8 5 12.5Z" fill="currentColor"/></svg>',sf='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="4" y="4" width="8" height="8" fill="currentColor"/></svg>';var Sf='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>',Fn='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 8h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>',pc='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 4.5h10M6.5 4.5V2.8h3v1.7M4.5 4.5l.6 8.7h5.8l.6-8.7M7 7v4M9 7v4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square"/></svg>',Zn='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2.5 5.5h10M10 3l2.5 2.5L10 8M13.5 10.5h-10M6 8l-2.5 2.5L6 13" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square" stroke-linejoin="miter"/></svg>',Yn='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 14V2.5M4 3h8l-2 3 2 3H4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" stroke-linejoin="miter"/></svg>',Qn='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 14V2.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"/><path d="M4 3h8l-2 3 2 3H4Z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="miter"/></svg>',dn='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 4h4l1.3 1.5H14v7.5H2Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/><path d="M2 6.2h12" fill="none" stroke="currentColor" stroke-width="1.1"/></svg>',qn='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="2" y="2.5" width="4" height="11" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="9" y="2.5" width="5" height="4.5" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="9" y="9" width="5" height="4.5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',sn='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 9.5 4 3h8l2 6.5V13H2Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/><path d="M2 9.5h3.5l.8 1.7h3.4l.8-1.7H14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/></svg>',jn='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 2.5h9v11h-9Z" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M5.5 5.5h5M5.5 8h5M5.5 10.5h3" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',mn='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 2.5h6l2.5 2.5v8.5H4Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/><path d="M10 2.5V5h2.5M6 8h4M6 10.5h4" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',Bn='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M8 1.8v1.6M8 12.6v1.6M1.8 8h1.6M12.6 8h1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M12.4 3.6l-1.1 1.1M4.7 11.3l-1.1 1.1" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square"/></svg>',Rf='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 13l.5-2.7L10.8 3l2.2 2.2-7.3 7.3L3 13ZM9.8 4l2.2 2.2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/></svg>',vn='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 2.2l1.8 3.7 4.1.6-3 2.9.7 4.1L8 11.6l-3.6 1.9.7-4.1-3-2.9 4.1-.6Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="miter"/></svg>',ln='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 2.2l1.8 3.7 4.1.6-3 2.9.7 4.1L8 11.6l-3.6 1.9.7-4.1-3-2.9 4.1-.6Z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="miter"/></svg>',tn='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 13V3M4 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" stroke-linejoin="miter"/></svg>',L0='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>',Bk=3,Z1=54,vk=8,lk=8,en=0.035,p2=0.2,o2=650,b2=document.querySelector("#root"),s0=V1(),oc=!1,no=null,S=null,L=null,bp="",So=null,Y1=null,Q1=!1,jf="",ex=!0,D0=!1,qp="",x2=5,Nh="bp-sidebar-open",uh="bp-rail-dismissed",bc=new Set,tk="",Gf="",Eo=null,mf=null,_b=!1,Yx=null,Nb=!1,Ef=null,Eb=null,d1=!1,xc="",_c="",cc=null,w=new Set,fc=null,rc=null,ek=0,Bf=15000,Ao=null,Cf=0,To=null,Vo=null,vf=0,j0=[],tp=!1,lo=0,to=0,kp=1,m0=new Map,No=new Map,Xp=null,xo=null,tb=!1,Ho=[],Lc=null,kc="",hc=new Map,zh=0,f0=[],ph="",q1=!1,Mh=0,Jo=[],oh="",Z_=new Map,s1=!1,$f="",Wh=null,Pb=[],ac="",j1=!1,Ub=new Map,Op=null,cb=!1,m1=!1,qo=null,bh="",s=null,Po=!1,B1=!1,Uo=null,xh="",Kc=1500,Ih=15000,Tb=null,Y_=Kc,ib=null,Q_=Kc,Dc=!1,Mb="",p_=null,Up=null,Xx=null,ro=!1,ub=null,r0=null,O0=null,nc="",v1=!1,d_=null,Jp=null,Rp=null,Nx=null,_h=0,J0,Wx,q_,Xf,bb,s_,Qx,dx,eb,k0,j_,vb,y0,fb,K0,m_,kb,Nf,Tc,qx,yo,uf,Co,xb,Fo,p0,zf,Oo,Pp,B0,Lo,hb,Mf,zb=!1,_2=null,Zo,$o,Cb,Wb,ab,h0,Yo,Wf,If,Ib,uo,fx,io,B_,ic,v0,Vf,Oc,Ix,Hf,sx,jx,gc,wp,jp,Ac,sp,l1,Uc,t1,Sp,Xo,o_="",l0,wc,Sc,g0,Pf,Vx,co,$b,Ob,Rc,Gc,o0,a0,zo,b0,Lf,t0,Ec,Kp,Kf,so,jo,Ko,A0,_o,ko,mx,mo,Ip,gb,nb,ep,e1,Hx,Bx,Px,v_,Lx,Cc,$c,mp,vx,x0,fo,rb,Wp,Bo,gp,rp,Lp,n0,Df,b_,Qo,F0,e0,Xc,Kx,T0,dp,_0,Dx,px,pf,Nc,Z0,i0,yp,Y0,ox,Jx,Jf,bx,xx,yx,Bp,ho,Mp,ao,go,uc,x_,Q0,_x,Yp,ob,Fx,vp,Dp,Zp,Xb,__,d0;function h(p,o){let b=document.createElement("div");if(p)b.className=p;if(o!==void 0)b.textContent=o;return b}function $(p,o){let b=document.createElement("span");if(p)b.className=p;if(o!==void 0)b.textContent=o;return b}function X(p,o){let b=document.createElement("button");return b.type="button",b.className=o,b.textContent=p,b}function Go(p,o,b){let x=X("",b);x.innerHTML=`<span class="bp-ic" aria-hidden="true">${p}</span><span class="bp-btn-label"></span>`;let _=x.querySelector(".bp-btn-label");if(_)_.textContent=o;return x}function lf(p,o){let b=p.querySelector(".bp-btn-label");if(b)b.textContent=o;else p.textContent=o}function fp(p,o){let b=document.createElement("label");b.className="bp-field";let x=document.createElement("span");return x.textContent=p,b.append(x,o),b}function c2(){ST(),s0.onDirectory((p)=>{no=p}),s0.onReady((p)=>{H1(p,document.documentElement);let o=p.surface==="page";if(document.documentElement.classList.toggle("bp-surface-panel",!o),p.directory!==void 0)no=p.directory;if(oc)return;if(oc=!0,f2(),G2(),a_(),ax(),wb(),dc(),!o)s0.setHeight(Jn).catch(()=>{return});t(),window.setInterval(()=>{t()},Pn),window.setInterval(()=>{cT()},Ln)})}async function H(p,o,b){let x=await s0.serviceRequest({method:p,path:o,body:b===void 0?void 0:JSON.stringify(b)}),_=null;if(x.body)try{_=JSON.parse(x.body)}catch{_=null}return{status:x.status,json:_}}function Y(p){if(p&&typeof p==="object"){let o=p,b=typeof o.code==="string"?o.code:"",x=typeof o.message==="string"?o.message:"";if(b&&x)return`${b}（${x}）`;if(b)return b;if(x)return x}return String(p)}function J(p,o){if(p&&typeof p.error==="string"&&p.error)return p.detail?`${p.error}：${p.detail}`:p.error;return`HTTP ${o}`}function f2(){let p=document.createElement("style");p.textContent=dk,document.head.append(p),J0=h("bp-root");let o=h("bp-top bp-float-top");K0=X("","bp-logo"),K0.innerHTML='<span class="bp-logo-b">B</span>',K0.title="展开 / 收起项目侧栏",K0.setAttribute("aria-label","展开或收起项目侧栏"),m_=Go(dn,"项目列表","bp-float-btn bp-project-toggle"),m_.title="展开 / 收起项目侧栏";let b=h("bp-actions");s_=Go(Sf,"新建独立节点","bp-btn bp-btn-primary bp-tool"),s_.title="新建独立节点",Fx=Go(mn,"项目 brief","bp-btn bp-tool"),Fx.title="编辑项目的目标、成果和规则（写入 .blueprint/项目记忆.md，节点开场会自动带上）",Fx.setAttribute("aria-label","项目 brief"),Qx=Go(qf,"全部启动","bp-btn bp-tool"),Qx.title="启动当前可见的全部节点",dx=Go(sf,"全部停止","bp-btn bp-tool"),dx.title="停止当前可见的全部节点",eb=Go(qn,"横排","bp-btn bp-tool"),eb.title="清除手动拖动的位置，恢复自动树形横排布局",eb.setAttribute("aria-label","自动横排布局"),k0=Go(pc,"回收站 (0)","bp-btn bp-tool"),k0.title="打开回收站",i0=Go(jn,"方案 (0)","bp-btn bp-tool"),i0.title="打开待确认方案（提案节点提出的新建 / 修改 / 删除）",T0=Go(sn,"收件箱 (0)","bp-btn bp-tool"),T0.title="打开收件箱（待处理的权限/表单与节点收件）",yx=Go(Bn,"设置","bp-btn bp-tool"),yx.title="默认节点类型、默认模型与 prompt 模板",yx.setAttribute("aria-label","设置"),Wx=$("bp-live"),Wx.dataset.live="false",q_=$("bp-dot"),q_.dataset.status="idle",Xf=$("bp-live-count","0"),Wx.append(q_,$("bp-live-label","LIVE"),Xf),b.append(s_,Qx,dx,eb,i0,k0,T0,Fx,yx,Wx),o.append(K0,m_,b),bb=h("bp-banner"),bb.hidden=!0;let x=h("bp-body");try{if(localStorage.getItem(Nh)==="0")ex=!1}catch{}J0.classList.toggle("bp-sidebar-collapsed",!ex),j_=h("bp-sidebar");let _=h("bp-sidebar-head");_.append($("bp-sidebar-title","项目"));let c=Ap("bp-icon-btn bp-sidebar-close",L0,"收起项目侧栏","收起项目侧栏");c.addEventListener("click",()=>zc(!1)),_.append(c);let f=h("bp-sidebar-section"),r=h("bp-sidebar-section-head");r.append(h("bp-sidebar-section-title","最近"));let T=X("打开已有项目…","bp-sidebar-open-btn");T.title="打开已有项目：输入包含 系统文档\\信息.db 的项目文件夹路径（支持 DSH / 原版 Blueprint 项目）",T.setAttribute("aria-label","打开已有项目"),T.addEventListener("click",i2),r.append(T),f.append(r),vb=h("bp-sidebar-list"),fb=X("","bp-sidebar-more"),fb.hidden=!0,f.append(vb,fb);let k=h("bp-sidebar-section bp-sidebar-templates-section");k.append(h("bp-sidebar-section-title","模板")),y0=h("bp-sidebar-list"),k.append(y0),j_.append(_,f,k),io=document.createElement("aside"),io.className="bp-detail",io.hidden=!0;let n=h("bp-detail-head"),O=h("bp-detail-titlerow");ic=$("bp-detail-num","N?"),v0=document.createElement("h2"),v0.className="bp-detail-title",Sc=Ap("bp-icon-btn bp-detail-edit-btn",Rf,"编辑节点名称与任务描述","编辑节点"),Pf=Ap("bp-icon-btn bp-detail-close",L0,"关闭详情","关闭详情"),O.append(ic,v0,Sc,Pf);let A=h("bp-detail-statusrow");B_=$("bp-dot"),B_.dataset.status="idle",Vf=h("bp-detail-status"),Jf=h("bp-detail-meta"),A.append(B_,Vf,Jf),bx=h("bp-detail-desc"),bx.hidden=!0,xx=h("bp-detail-lastnote"),xx.hidden=!0,Oc=h("bp-detail-project"),Ix=h("bp-detail-error"),Ix.hidden=!0,Hf=h("bp-detail-error-text"),sx=X("重试","bp-btn bp-btn-primary bp-sm"),sx.title="清除失败状态并重新发送节点任务",Ix.append(Hf,sx),jx=h("bp-detail-prompt");let g=h("bp-detail-model");gc=h("bp-detail-model-text","当前模型：默认模型");let N=h("bp-detail-model-row");wp=document.createElement("select"),wp.className="bp-input bp-model-select",wp.setAttribute("aria-label","切换节点模型"),jp=document.createElement("select"),jp.className="bp-input bp-variant-select",jp.setAttribute("aria-label","切换思考强度"),N.append(wp,jp),g.append(gc,N);let C=h("bp-detail-model bp-detail-agent");Ac=h("bp-detail-model-text",`当前类型：${Gp}`);let M=h("bp-detail-model-row");sp=document.createElement("select"),sp.className="bp-input bp-model-select",sp.setAttribute("aria-label","切换节点类型（OpenCode agent）"),M.append(sp),C.append(Ac,M),l1=h("bp-detail-model bp-detail-parent"),Uc=h("bp-detail-model-text","接在谁后面：无（独立节点）"),t1=h("bp-detail-model-row"),Sp=document.createElement("select"),Sp.className="bp-input bp-model-select",Sp.setAttribute("aria-label","父节点（接在谁后面）"),t1.append(Sp),Xo=h("bp-detail-edit-error"),Xo.hidden=!0,l1.append(Uc,t1,Xo),Sp.addEventListener("change",()=>{q2()});let K=h("bp-detail-actions");l0=X("运行","bp-btn bp-btn-primary bp-sm"),wc=X("停止","bp-btn bp-sm"),g0=X("删除节点","bp-btn bp-btn-danger bp-sm"),K.append(l0,wc,g0),Vx=h("bp-detail-edit"),Vx.hidden=!0,co=document.createElement("input"),co.type="text",co.className="bp-input",co.maxLength=120,co.autocomplete="off",co.setAttribute("aria-label","节点名称"),$b=document.createElement("textarea"),$b.className="bp-textarea",$b.rows=3,$b.setAttribute("aria-label","任务描述"),Ob=h("bp-detail-edit-error"),Ob.hidden=!0;let B=h("bp-detail-actions");Rc=X("保存","bp-btn bp-btn-primary bp-sm"),Gc=X("取消","bp-btn bp-sm"),B.append(Rc,Gc),Vx.append(fp("名称",co),fp("任务描述",$b),Ob,B),o0=h("bp-delete-confirm"),o0.hidden=!0;let y=document.createElement("label");y.className="bp-check",a0=document.createElement("input"),a0.type="checkbox",y.append(a0,$("","同时删除 OpenCode 会话")),o0.append(y,h("bp-delete-confirm-hint","节点会进入回收站，可在回收站恢复。"));let F=document.createElement("details");F.className="bp-detail-info";let d=document.createElement("summary");d.textContent="节点信息（任务描述 / 模型 / 类型 / 父节点）",F.append(d,jx,g,C,l1),n.append(O,A,bx,xx,Oc,K,Ix,Vx,o0,F),b0=h("bp-detail-receipts bp-receipts-section"),b0.hidden=!0,Lf=h("bp-inbox-section-title","待它回话 / 待处理"),t0=h("bp-detail-receipts-error"),t0.hidden=!0,Ec=h("bp-receipts-list"),b0.append(Lf,t0,Ec),zo=h("bp-pending"),zo.hidden=!0,_o=h("bp-messages"),Kp=h("bp-liveout"),Kp.hidden=!0;let ap=h("bp-liveout-head");Kf=$("bp-liveout-title","实时输出"),ap.append(Kf),so=h("bp-liveout-tools"),so.hidden=!0,Ko=document.createElement("details"),Ko.className="bp-liveout-reason",Ko.hidden=!0;let Ep=document.createElement("summary");Ep.textContent="思考过程",A0=h("bp-liveout-reason-body"),Ko.append(Ep,A0),jo=h("bp-liveout-text"),Kp.append(ap,so,Ko,jo);let np=h("bp-composer");ko=document.createElement("textarea"),ko.className="bp-textarea",ko.rows=2,ko.placeholder="给这个节点发消息…（Ctrl+Enter 发送）",ko.setAttribute("aria-label","发送给节点的消息"),mx=Go(tn,"发送","bp-btn bp-btn-primary bp-send"),mx.title="发送（Ctrl+Enter）",np.append(ko,mx),io.append(n,b0,zo,_o,Kp,np),mo=h("bp-canvas-wrap"),Ip=h("bp-canvas"),gb=h("bp-canvas-inner"),nb=document.createElementNS("http://www.w3.org/2000/svg","svg"),nb.setAttribute("class","bp-edges"),nb.style.display="none",ep=h("bp-nodes"),gb.append(nb,ep),Ip.append(gb),kb=h("bp-rail"),kb.hidden=!0;let pp=h("bp-rail-head");Nf=$("bp-rail-title","待你 0"),Tc=$("bp-rail-title bp-rail-confirm","待确认 0"),pp.append(Nf,Tc),qx=h("bp-rail-list"),kb.append(pp,qx),e1=h("bp-zoom"),Px=X("+","bp-zoom-btn"),Px.title="放大",Px.setAttribute("aria-label","放大画布"),Bx=$("bp-zoom-label","100%"),Bx.title="双击适应画布",Hx=X("−","bp-zoom-btn"),Hx.title="缩小",Hx.setAttribute("aria-label","缩小画布"),v_=X("适应","bp-zoom-btn bp-zoom-fit"),v_.title="缩放到能看全所有节点（已能看全时重置 100%）",e1.append(Px,Bx,Hx,v_),Lx=h("bp-empty"),Lx.hidden=!0;let up=h("bp-empty-card"),Z=X("新建独立节点","bp-btn bp-btn-primary");Cc=h("bp-empty-title","画布还是空的"),$c=h("bp-empty-sub","新建一个节点，把一句话交给一个 agent，让它开始工作。"),up.append(Cc,$c,Z),Lx.append(up),mo.append(Ip,o,kb,e1,Lx),x.append(j_,io,mo),mp=h("bp-modal-backdrop"),mp.hidden=!0;let q=h("bp-modal");q.setAttribute("role","dialog"),q.setAttribute("aria-modal","true"),vx=h("bp-modal-title","新建节点"),vx.id="bp-modal-title",x0=h("bp-modal-parent-hint"),x0.hidden=!0,fo=document.createElement("input"),fo.type="text",fo.className="bp-input",fo.placeholder="例如：调研登录流程",fo.maxLength=120,fo.autocomplete="off",rb=document.createElement("textarea"),rb.className="bp-textarea",rb.rows=4,rb.placeholder="节点启动时会把这个任务描述发给 agent…",Wp=document.createElement("select"),Wp.className="bp-input",Wp.setAttribute("aria-label","项目目录"),Wp.title="节点所属的项目目录（OpenCode 会话将在此目录打开）",ob=document.createElement("textarea"),ob.className="bp-textarea bp-new-brief",ob.rows=2,ob.maxLength=qk,ob.placeholder="可选：项目的目标、要交付的成果和规则。仅当所选目录还没有项目记忆时写入，已有内容不会被覆盖。",ob.setAttribute("aria-label","项目目标 / 规则（brief，可选）"),Bo=document.createElement("select"),Bo.className="bp-input",Yp=document.createElement("select"),Yp.className="bp-input",Yp.setAttribute("aria-label","prompt 模板"),gp=document.createElement("select"),gp.className="bp-input",gp.setAttribute("aria-label","节点类型（OpenCode agent）"),rp=document.createElement("select"),rp.className="bp-input",rp.setAttribute("aria-label","模型"),Lp=document.createElement("select"),Lp.className="bp-input",Lp.setAttribute("aria-label","思考强度"),Lp.disabled=!0,n0=h("bp-modal-error"),n0.hidden=!0;let E=h("bp-modal-actions");Df=X("取消","bp-btn"),b_=X("创建","bp-btn bp-btn-primary"),E.append(Df,b_),q.append(vx,x0,fp("名称",fo),fp("模板",Yp),fp("任务描述",rb),fp("项目目录",Wp),fp("项目目标 / 规则（brief，可选）",ob),fp("父节点",Bo),fp("节点类型",gp),fp("模型",rp),fp("思考强度",Lp),n0,E),mp.append(q),Qo=h("bp-modal-backdrop"),Qo.hidden=!0;let G=h("bp-modal bp-trash-modal");G.setAttribute("role","dialog"),G.setAttribute("aria-modal","true");let Cp=h("bp-trash-head");Cp.append(h("bp-modal-title","回收站")),Kx=X("×","bp-icon-btn"),Kx.title="关闭回收站",Kx.setAttribute("aria-label","关闭回收站"),Cp.append(Kx),F0=h("bp-trash-list");let Ro=h("bp-trash-foot"),$p=h("bp-trash-foot-row"),Jb=document.createElement("label");Jb.className="bp-check",e0=document.createElement("input"),e0.type="checkbox",Jb.append(e0,$("","同时删除 OpenCode 会话")),Xc=X("清空回收站","bp-btn bp-btn-danger bp-sm"),$p.append(Jb,Xc),Ro.append($p,h("bp-delete-confirm-hint","「彻底删除」和「清空回收站」会遵循这个勾选项；「恢复」不受影响。")),G.append(Cp,F0,Ro),Qo.append(G),dp=h("bp-modal-backdrop"),dp.hidden=!0;let bo=h("bp-modal bp-inbox-modal");bo.setAttribute("role","dialog"),bo.setAttribute("aria-modal","true");let hp=h("bp-inbox-head");hp.append(h("bp-modal-title","收件箱")),Dx=X("×","bp-icon-btn"),Dx.title="关闭收件箱",Dx.setAttribute("aria-label","关闭收件箱"),hp.append(Dx),px=h("bp-modal-error"),px.hidden=!0,_0=h("bp-inbox-list"),pf=h("bp-receipts-section"),Nc=h("bp-inbox-section-title","节点收件（0）"),Z0=h("bp-receipts-list"),pf.append(Nc,Z0),bo.append(hp,px,_0,pf),dp.append(bo),yp=h("bp-modal-backdrop"),yp.hidden=!0;let Mo=h("bp-modal bp-proposals-modal");Mo.setAttribute("role","dialog"),Mo.setAttribute("aria-modal","true");let j=h("bp-inbox-head");j.append(h("bp-modal-title","待确认方案")),Jx=X("×","bp-icon-btn"),Jx.title="关闭待确认方案",Jx.setAttribute("aria-label","关闭待确认方案"),j.append(Jx),ox=h("bp-modal-error"),ox.hidden=!0,Y0=h("bp-proposals-list"),Mo.append(j,ox,Y0),yp.append(Mo),Bp=h("bp-modal-backdrop"),Bp.hidden=!0;let Wo=h("bp-modal bp-settings-modal");Wo.setAttribute("role","dialog"),Wo.setAttribute("aria-modal","true");let D=h("bp-trash-head");D.append(h("bp-modal-title","设置")),Q0=X("×","bp-icon-btn"),Q0.title="关闭设置",Q0.setAttribute("aria-label","关闭设置"),D.append(Q0),ho=document.createElement("select"),ho.className="bp-input",ho.setAttribute("aria-label","默认节点类型（OpenCode agent）"),Mp=document.createElement("select"),Mp.className="bp-input bp-model-select",Mp.setAttribute("aria-label","默认模型"),ao=document.createElement("select"),ao.className="bp-input bp-variant-select",ao.setAttribute("aria-label","默认思考强度"),ao.disabled=!0;let xp=h("bp-detail-model-row");xp.append(Mp,ao);let l=h("bp-settings-templates"),Sb=h("bp-trash-head");Sb.append(h("bp-modal-title bp-settings-subtitle","Prompt 模板")),uc=X("+ 添加模板","bp-btn bp-sm"),Sb.append(uc),go=h("bp-settings-template-list"),l.append(Sb,h("bp-delete-confirm-hint","新建节点时可选用模板，把内容填入「任务描述」后再修改。名称最多 80 字，最多 20 条。"),go),_x=h("bp-modal-error"),_x.hidden=!0;let E0=h("bp-modal-actions");x_=X("保存","bp-btn bp-btn-primary"),E0.append(x_),Wo.append(D,fp("默认节点类型",ho),fp("默认模型",xp),l,_x,E0),Bp.append(Wo),vp=h("bp-modal-backdrop"),vp.hidden=!0;let yb=h("bp-modal bp-brief-modal");yb.setAttribute("role","dialog"),yb.setAttribute("aria-modal","true");let Fb=h("bp-trash-head");Fb.append(h("bp-modal-title","项目 brief（项目记忆）")),d0=X("×","bp-icon-btn"),d0.title="关闭项目 brief",d0.setAttribute("aria-label","关闭项目 brief"),Fb.append(d0),Dp=document.createElement("select"),Dp.className="bp-input",Dp.setAttribute("aria-label","选择项目"),Zp=document.createElement("textarea"),Zp.className="bp-textarea bp-brief-textarea",Zp.rows=10,Zp.maxLength=qk,Zp.placeholder=`写这个项目的目标、要交付的成果、必须遵守的规则…
每个节点第一次启动的【开场】会自动带上这份内容。`,Zp.setAttribute("aria-label","项目 brief 内容"),Xb=h("bp-brief-status"),Xb.hidden=!0;let nx=h("bp-modal-actions");__=X("保存","bp-btn bp-btn-primary"),nx.append(__),yb.append(Fb,fp("项目",Dp),h("bp-delete-confirm-hint","每个节点第一次启动的【开场】会自动带上这份目标、成果和规则；内容保存在所选目录的 .blueprint/项目记忆.md。"),fp("项目 brief 内容",Zp),Xb,nx),vp.append(yb),yo=h("bp-modal-backdrop"),yo.hidden=!0;let Zb=h("bp-modal bp-project-modal");Zb.setAttribute("role","dialog"),Zb.setAttribute("aria-modal","true");let Yb=h("bp-trash-head");uf=h("bp-modal-title","编辑项目"),zf=Ap("bp-icon-btn",L0,"关闭","关闭编辑项目"),Yb.append(uf,zf),Co=document.createElement("input"),Co.type="text",Co.className="bp-input",Co.maxLength=80,Co.autocomplete="off",Co.placeholder="显示名称（留空则用目录名）",xb=document.createElement("textarea"),xb.className="bp-textarea",xb.rows=3,xb.maxLength=200,xb.placeholder="项目简介 / 备注（可选，最多 200 字）",Fo=h("bp-modal-error"),Fo.hidden=!0;let Qb=h("bp-modal-actions");p0=X("保存","bp-btn bp-btn-primary"),Qb.append(p0),Zb.append(Yb,fp("显示名称",Co),fp("描述",xb),Fo,Qb),yo.append(Zb),Oo=h("bp-modal-backdrop"),Oo.hidden=!0;let db=h("bp-modal bp-project-modal");db.setAttribute("role","dialog"),db.setAttribute("aria-modal","true");let C0=h("bp-trash-head");C0.append(h("bp-modal-title","打开已有项目")),Mf=Ap("bp-icon-btn",L0,"关闭","关闭打开项目"),C0.append(Mf),Pp=document.createElement("input"),Pp.type="text",Pp.className="bp-input",Pp.maxLength=500,Pp.autocomplete="off",Pp.spellcheck=!1,Pp.placeholder="项目文件夹绝对路径（例如 D:\\…\\projects\\Blueprint Flow V2）",Pp.setAttribute("aria-label","项目文件夹路径"),Lo=h("bp-open-project-candidates"),Lo.hidden=!0,B0=h("bp-modal-error"),B0.hidden=!0;let Tx=h("bp-modal-actions");hb=X("打开","bp-btn bp-btn-primary"),Tx.append(hb),db.append(C0,fp("项目文件夹路径",Pp),h("bp-delete-confirm-hint","选择包含 系统文档\\信息.db 的项目根目录（DSH / 原版 Blueprint 项目也可直接打开）。打开只登记项目，不会自动启动会话或改动已有节点数据。"),Lo,B0,Tx),Oo.append(db),Zo=h("bp-modal-backdrop"),Zo.hidden=!0;let Rb=h("bp-modal bp-template-modal");Rb.setAttribute("role","dialog"),Rb.setAttribute("aria-modal","true");let ix=h("bp-trash-head");ix.append(h("bp-modal-title","新建模板")),h0=Ap("bp-icon-btn",L0,"关闭","关闭新建模板"),ix.append(h0),$o=document.createElement("input"),$o.type="text",$o.className="bp-input",$o.maxLength=80,$o.autocomplete="off",$o.placeholder="模板名称",Cb=document.createElement("textarea"),Cb.className="bp-textarea",Cb.rows=5,Cb.placeholder="模板内容：新建节点选中后会原样填入「任务描述」，仍可修改",Wb=h("bp-modal-error"),Wb.hidden=!0;let qb=h("bp-modal-actions");ab=X("保存","bp-btn bp-btn-primary"),qb.append(ab),Rb.append(ix,fp("模板名称",$o),fp("模板内容",Cb),Wb,qb),Zo.append(Rb),Yo=h("bp-modal-backdrop"),Yo.hidden=!0;let sb=h("bp-modal bp-confirm-modal");sb.setAttribute("role","dialog"),sb.setAttribute("aria-modal","true");let Ox=h("bp-trash-head");Wf=h("bp-modal-title","确认"),fx=Ap("bp-icon-btn",L0,"关闭","取消"),Ox.append(Wf,fx),If=h("bp-confirm-text"),Ib=h("bp-modal-error"),Ib.hidden=!0;let $0=h("bp-modal-actions");uo=X("确认","bp-btn bp-btn-danger"),$0.append(uo),sb.append(Ox,If,Ib,$0),Yo.append(sb),J0.append(bb,x,mp,Qo,dp,yp,Bp,vp,yo,Oo,Zo,Yo),b2.replaceChildren(J0),r2(Z),rx()}function r2(p){s_.addEventListener("click",()=>t_()),p.addEventListener("click",()=>t_()),K0.addEventListener("click",()=>zc(!ex)),m_.addEventListener("click",()=>zc(!ex)),fb.addEventListener("click",()=>{D0=!D0,qp="",oo()}),Qx.addEventListener("click",()=>void Oh("start-all")),dx.addEventListener("click",()=>void Oh("stop-all")),eb.addEventListener("click",()=>void kT()),zf.addEventListener("click",ux),p0.addEventListener("click",()=>void of()),yo.addEventListener("mousedown",(o)=>{if(o.target===yo&&!w.has("project-meta"))ux()}),Co.addEventListener("keydown",(o)=>{if(o.key==="Enter")o.preventDefault(),of();else if(o.key==="Escape")o.preventDefault(),ux()}),xb.addEventListener("keydown",(o)=>{if(o.key==="Enter"&&(o.ctrlKey||o.metaKey))o.preventDefault(),of();else if(o.key==="Escape")o.preventDefault(),ux()}),Mf.addEventListener("click",()=>F_()),hb.addEventListener("click",()=>void fh()),Oo.addEventListener("mousedown",(o)=>{if(o.target===Oo&&!zb)F_()}),Pp.addEventListener("keydown",(o)=>{if(o.key==="Enter")o.preventDefault(),fh();else if(o.key==="Escape")o.preventDefault(),F_()}),h0.addEventListener("click",zx),Zo.addEventListener("mousedown",(o)=>{if(o.target===Zo&&!_b)zx()}),ab.addEventListener("click",()=>void bf()),$o.addEventListener("keydown",(o)=>{if(o.key==="Enter")o.preventDefault(),bf();else if(o.key==="Escape")o.preventDefault(),zx()}),Cb.addEventListener("keydown",(o)=>{if(o.key==="Enter"&&(o.ctrlKey||o.metaKey))o.preventDefault(),bf();else if(o.key==="Escape")o.preventDefault(),zx()}),fx.addEventListener("click",xf),Yo.addEventListener("mousedown",(o)=>{if(o.target===Yo&&!Nb)xf()}),uo.addEventListener("click",()=>void w2()),Pf.addEventListener("click",()=>c_()),l0.addEventListener("click",()=>{if(L)Mx(L,"run")}),sx.addEventListener("click",()=>{if(L)Mx(L,"run")}),wc.addEventListener("click",()=>{if(L)Mx(L,"stop")}),Sc.addEventListener("click",nT),Rc.addEventListener("click",()=>void kf()),Gc.addEventListener("click",rf),co.addEventListener("keydown",(o)=>{if(o.key==="Enter")o.preventDefault(),kf();else if(o.key==="Escape")o.preventDefault(),rf()}),$b.addEventListener("keydown",(o)=>{if(o.key==="Enter"&&(o.ctrlKey||o.metaKey))o.preventDefault(),kf();else if(o.key==="Escape")o.preventDefault(),rf()}),g0.addEventListener("click",aT),a0.addEventListener("change",()=>hT()),k0.addEventListener("click",iT),Kx.addEventListener("click",hf),Xc.addEventListener("click",()=>void UT()),Qo.addEventListener("mousedown",(o)=>{if(o.target===Qo)hf()}),T0.addEventListener("click",Yf),Dx.addEventListener("click",af),dp.addEventListener("mousedown",(o)=>{if(o.target===dp)af()}),i0.addEventListener("click",Ah),Jx.addEventListener("click",Tf),yp.addEventListener("mousedown",(o)=>{if(o.target===yp)Tf()}),mx.addEventListener("click",()=>void gh()),ko.addEventListener("keydown",(o)=>{if(o.key==="Enter"&&(o.ctrlKey||o.metaKey))o.preventDefault(),gh()}),ep.addEventListener("click",(o)=>{if(tb){tb=!1,o.stopPropagation();return}let b=o.target;if(!b)return;if(b.closest("[data-proposal-id]")&&!b.closest("[data-node-id]")){Ah();return}let c=b.closest("[data-node-id]")?.dataset.nodeId;if(!c)return;let f=b.closest("[data-action]");if(f){let r=f.dataset.action,T=S?.nodes.find((k)=>k.id===c);if(r==="run")Mx(c,"run");else if(r==="stop")Mx(c,"stop");else if(r==="flag")s2(c);else if(r==="delete")na(c,!1);else if(r==="switch-agent")mh(c,f);else if(r==="versions")pT(c);else if(r==="add-child")t_({parentId:c,directory:T?.directory??null});return}Vc(c)}),ep.addEventListener("keydown",(o)=>{if(o.key!=="Enter"&&o.key!==" ")return;let b=o.target;if(!b||b.closest("[data-action]"))return;let _=b.closest("[data-node-id]")?.dataset.nodeId;if(!_)return;o.preventDefault(),Vc(_)}),Ip.addEventListener("click",(o)=>{if(tb){tb=!1;return}if(o.target===Ip||o.target===gb||o.target===ep)c_()}),E2(),Hx.addEventListener("click",()=>{let o=Ip.getBoundingClientRect();_f(kp-sk,o.width/2,o.height/2)}),Px.addEventListener("click",()=>{let o=Ip.getBoundingClientRect();_f(kp+sk,o.width/2,o.height/2)}),v_.addEventListener("click",()=>Mc()),Bx.addEventListener("dblclick",()=>Mc()),window.addEventListener("resize",()=>Oa()),Ip.addEventListener("wheel",(o)=>{o.preventDefault();let b=Ip.getBoundingClientRect();_f(kp*(o.deltaY>0?0.9:1.1),o.clientX-b.left,o.clientY-b.top)},{passive:!1}),wp.addEventListener("change",()=>{Zh(""),hh()}),jp.addEventListener("change",()=>void hh()),sp.addEventListener("change",()=>void F2()),rp.addEventListener("change",()=>{w0={key:rp.value,variant:""},Fh("")}),Lp.addEventListener("change",()=>{w0={key:rp.value,variant:Lp.value}}),gp.addEventListener("change",()=>{f_=gp.value}),Yp.addEventListener("change",Qf),Df.addEventListener("click",e_),b_.addEventListener("click",()=>void Uf()),mp.addEventListener("mousedown",(o)=>{if(o.target===mp)e_()}),yx.addEventListener("click",()=>void za()),Q0.addEventListener("click",Of),x_.addEventListener("click",()=>void JT()),uc.addEventListener("click",LT),Mp.addEventListener("change",()=>$a()),Bp.addEventListener("mousedown",(o)=>{if(o.target===Bp)Of()}),Fx.addEventListener("click",()=>void ZT()),d0.addEventListener("click",gf),__.addEventListener("click",()=>void QT()),Dp.addEventListener("change",()=>void YT(Dp.value)),Zp.addEventListener("input",()=>{p_=Zp.value,Do(null)}),vp.addEventListener("mousedown",(o)=>{if(o.target===vp)gf()}),fo.addEventListener("keydown",(o)=>{if(o.key==="Enter")o.preventDefault(),Uf()}),rb.addEventListener("keydown",(o)=>{if(o.key==="Enter"&&(o.ctrlKey||o.metaKey))o.preventDefault(),Uf()}),document.addEventListener("keydown",(o)=>{if(o.key==="Escape"&&!mp.hidden)o.preventDefault(),e_();else if(o.key==="Escape"&&!Qo.hidden)o.preventDefault(),hf();else if(o.key==="Escape"&&!dp.hidden)o.preventDefault(),af();else if(o.key==="Escape"&&!yp.hidden)o.preventDefault(),Tf();else if(o.key==="Escape"&&!Bp.hidden)o.preventDefault(),Of();else if(o.key==="Escape"&&!vp.hidden)o.preventDefault(),gf();else if(o.key==="Escape"&&!yo.hidden){if(o.preventDefault(),!w.has("project-meta"))ux()}else if(o.key==="Escape"&&!Oo.hidden){if(o.preventDefault(),!zb)F_()}else if(o.key==="Escape"&&!Zo.hidden){if(o.preventDefault(),!_b)zx()}else if(o.key==="Escape"&&!Yo.hidden){if(o.preventDefault(),!Nb)xf()}})}function yf(){let p=fc??rc?.text??null,o=fc?"error":rc?.kind??"error";if(!p){bb.hidden=!0,bb.textContent="",delete bb.dataset.kind;return}bb.hidden=!1,bb.textContent=p,bb.dataset.kind=o}function lx(p){if(fc===p)return;fc=p,yf()}function z(p,o="error",b=6000){rc={text:p,kind:o},yf(),window.clearTimeout(ek),ek=window.setTimeout(()=>{rc=null,yf()},b)}async function t(){if(!oc||d1)return;d1=!0;try{let p;try{p=await H("GET","/state")}catch(o){lx(`服务不可用：${Y(o)}`);return}if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.nodes))lx(null),Np({nodes:p.json.nodes,liveCount:typeof p.json.liveCount==="number"?p.json.liveCount:0,...typeof p.json.trashCount==="number"?{trashCount:p.json.trashCount}:{},...typeof p.json.inboxCount==="number"?{inboxCount:p.json.inboxCount}:{},...typeof p.json.receiptCount==="number"?{receiptCount:p.json.receiptCount}:{}});else{let o=p.json??{};if(lx(`读取状态失败：${J(o,p.status)}`),Array.isArray(o.nodes))Np({nodes:o.nodes,liveCount:typeof o.liveCount==="number"?o.liveCount:0,...typeof(p.json??{}).trashCount==="number"?{trashCount:p.json.trashCount}:{},...typeof(p.json??{}).inboxCount==="number"?{inboxCount:p.json.inboxCount}:{},...typeof(p.json??{}).receiptCount==="number"?{receiptCount:p.json.receiptCount}:{}})}if(L){await Fc(L);let o=S?.nodes.find((b)=>b.id===L);if(o&&(o.pendingCount??0)>0)await oa(L);else oT();await Sa()}ia(),Yc(),wb(!0)}finally{d1=!1}}function Np(p){if(S=p,Xf.textContent=String(p.liveCount),Wx.dataset.live=p.liveCount>0?"true":"false",q_.dataset.status=p.liveCount>0?"running":"idle",typeof p.trashCount==="number")vf=p.trashCount,Ta();if(typeof p.inboxCount==="number")zh=p.inboxCount;if(typeof p.receiptCount==="number")Mh=p.receiptCount;wT(),oo();let o=h_();if(Jp&&!o.some((x)=>x.id===Jp.nodeId))Vb();if(Rp&&!o.some((x)=>x.id===Rp.nodeId))Pc(!0);if(L&&!p.nodes.some((x)=>x.id===L))c_();else if(L&&!o.some((x)=>x.id===L))c_();let b=o.length>0;if(Lx.hidden=b,ep.hidden=!b,nb.style.display=b?"":"none",bp)Cc.textContent="该项目暂无节点",$c.textContent="当前项目过滤后没有节点；切换到「全部项目」查看全部，或把新节点建到该项目。";else Cc.textContent="画布还是空的",$c.textContent="新建一个节点，把一句话交给一个 agent，让它开始工作。";or(o),po(),v(),i_()}function h_(){let p=S?.nodes??[];if(!bp)return p;return p.filter((o)=>(o.directory??vo)===bp)}function zc(p){if(ex=p,J0)J0.classList.toggle("bp-sidebar-collapsed",!p);try{localStorage.setItem(Nh,p?"1":"0")}catch{}qp="",oo()}function tf(p){return(p.displayName||p.name||U0(p.directory)).trim()}function k2(p){let o=(p.description??"").trim();if(o)return o;return p.directory}function h2(){let p=Array.isArray(So)?[...So]:[];if(no&&!p.some((o)=>o.directory===no))p.push({directory:no,name:U0(no),displayName:U0(no),description:"",starred:!1,nodeCount:0});return p}function ch(p){if(bp=p,jf="",qp="",S)Np(S);else oo();if(p)H("PATCH","/projects",{directory:p,touch:!0}).then(()=>wb(!0)).catch(()=>{return});if(typeof window.matchMedia==="function"&&window.matchMedia("(max-width: 760px)").matches)zc(!1)}function a2(p){let o=String(p??"").split(/\r?\n/).map((b)=>b.trim()).find(Boolean)??"";return o.length>48?`${o.slice(0,48)}…`:o||"（空模板）"}function oo(){if(!vb||!j_)return;let p=h2();if(bp&&!p.some((n)=>n.directory===bp))bp="";let o=Up?.templates??[],b=(S?.nodes??[]).length,x=JSON.stringify([p,no,bp,D0,o,b]);if(x===qp)return;qp=x,vb.replaceChildren();let _=h("bp-sidebar-item bp-sidebar-all"+(bp===""?" is-active":"")),c=X("","bp-sidebar-item-main");c.append($("bp-sidebar-item-name","全部项目"));let f=(S?.nodes??[]).length;c.append($("bp-sidebar-item-sub",`${f} 个节点`)),c.addEventListener("click",()=>ch("")),_.append(c);let r=x2,T=D0?p:p.slice(0,r);if(p.length>0)vb.append(_);else vb.append(_);for(let n of T){let O=tf(n),A=h("bp-sidebar-item"+(bp===n.directory?" is-active":""));A.title=n.directory;let g=X("","bp-sidebar-item-main"),N=$("bp-sidebar-item-name",O),C=$("bp-sidebar-item-sub",`${k2(n)}${n.nodeCount>0?` · ${n.nodeCount}`:""}`);g.append(N,C),g.addEventListener("click",()=>ch(n.directory));let M=h("bp-sidebar-item-ops"),K=Ap("bp-side-op",Rf,`编辑项目「${O}」`,`编辑项目 ${O}`);K.addEventListener("click",(d)=>{d.stopPropagation(),n2(n)});let B=n.starred===!0,y=Ap("bp-side-op bp-side-star"+(B?" is-on":""),B?ln:vn,B?`取消星标「${O}」`:`给「${O}」加星标`,B?"取消星标":"设为星标");y.setAttribute("aria-pressed",B?"true":"false"),y.addEventListener("click",(d)=>{d.stopPropagation(),T2(n)});let F=Ap("bp-side-op bp-side-op-danger",pc,`删除项目「${O}」`,`删除项目 ${O}`);F.addEventListener("click",(d)=>{d.stopPropagation(),g2(n)}),M.append(K,y,F),A.append(g,M),vb.append(A)}if(p.length>r)fb.hidden=!1,fb.textContent=D0?"收起":`还有 ${p.length-r} 个`,fb.title=D0?"收起项目列表":`展开其余 ${p.length-r} 个项目`;else fb.hidden=!0,fb.textContent="";y0.replaceChildren();let k=X("","bp-template-card bp-template-add");if(k.innerHTML='<span class="bp-template-add-plus">＋</span><span>新建模板</span>',k.title="新建一个 prompt 模板（保存在设置里）",k.addEventListener("click",A2),y0.append(k),o.length===0)y0.append(h("bp-sidebar-empty","还没有模板"));else o.forEach((n,O)=>{let A=h("bp-template-card"),g=X("","bp-template-card-main");g.append($("bp-template-card-name",n.name),$("bp-template-card-sub",a2(n.prompt))),g.title=`${n.name}
— 点击用这个模板新建独立节点`,g.addEventListener("click",()=>{t_({directory:bp||null,templateIndex:O})});let N=h("bp-sidebar-item-ops"),C=Ap("bp-side-op",Rf,`编辑模板「${n.name}」（打开设置）`,`编辑模板 ${n.name}`);C.addEventListener("click",(K)=>{K.stopPropagation(),za()});let M=Ap("bp-side-op bp-side-op-danger",pc,`删除模板「${n.name}」`,`删除模板 ${n.name}`);M.addEventListener("click",(K)=>{K.stopPropagation(),U2(O,n.name)}),N.append(C,M),A.append(g,N),y0.append(A)})}function n2(p){Gf=p.directory,Eo=null,uf.textContent=`编辑项目 · ${p.name}`,Co.value=p.displayName&&p.displayName!==p.name?p.displayName:p.displayName||p.name,xb.value=p.description??"",Fo.hidden=!0,Fo.textContent="",yo.hidden=!1,window.setTimeout(()=>Co.focus(),0)}function ux(){if(w.has("project-meta"))return;yo.hidden=!0,Eo=null,Fo.hidden=!0}async function of(){if(w.has("project-meta")||!Gf)return;let p=Co.value.trim(),o=xb.value.trim();if(p.length>80)Eo="显示名称不能超过 80 字";else if(o.length>200)Eo="描述不能超过 200 字";else Eo=null;if(Eo){Fo.textContent=Eo,Fo.hidden=!1;return}let b=Gf;w.add("project-meta"),p0.disabled=!0,p0.textContent="保存中…";try{let x=await H("PATCH","/projects",{directory:b,displayName:p||null,description:o||null});if(x.status>=200&&x.status<300){w.delete("project-meta"),yo.hidden=!0,await wb(!0),qp="",oo(),z("项目信息已保存","ok",3000);return}Eo=`保存失败：${J(x.json??{},x.status)}`}catch(x){Eo=`保存失败：${Y(x)}`}finally{w.delete("project-meta"),p0.disabled=!1,p0.textContent="保存"}Fo.textContent=Eo??"",Fo.hidden=!Eo}async function T2(p){let o=p.starred!==!0;try{let b=await H("PATCH","/projects",{directory:p.directory,starred:o});if(b.status>=200&&b.status<300)await wb(!0),qp="",oo();else z(`星标失败：${J(b.json??{},b.status)}`,"error")}catch(b){z(`星标失败：${Y(b)}`,"error")}}function lb(p){if(_2=p,!B0)return;B0.textContent=p??"",B0.hidden=!p}function i2(){zb=!1,lb(null),Pp.value="",Lo.hidden=!0,Lo.replaceChildren(),hb.disabled=!1,hb.textContent="打开",Oo.hidden=!1,window.setTimeout(()=>Pp.focus(),0),O2()}function F_(){if(zb)return;Oo.hidden=!0,lb(null)}async function O2(){try{let p=await H("GET","/projects/dsh");if(!Oo||Oo.hidden)return;let o=p.status>=200&&p.status<300&&Array.isArray(p.json?.candidates)?p.json.candidates:[];if(Lo.replaceChildren(),o.length===0){Lo.hidden=!0;return}Lo.hidden=!1,Lo.append(h("bp-delete-confirm-hint","在 DSH 项目存储里找到的项目（点击填入路径）："));for(let b of o){let x=typeof b.directory==="string"?b.directory:"";if(!x)continue;let _=typeof b.name==="string"&&b.name?b.name:U0(x),c=X(`${_} — ${x}`,"bp-open-project-candidate");c.title=b.registered===!0?`已登记的项目：${x}`:`填入路径：${x}`,c.addEventListener("click",()=>{Pp.value=x,Pp.focus()}),Lo.append(c)}}catch{}}async function fh(){if(zb)return;let p=Pp.value.trim();if(!p){lb("请输入项目文件夹路径");return}zb=!0,hb.disabled=!0,hb.textContent="打开中…",lb(null);try{let o=await H("POST","/projects/open",{directory:p});if(o.status>=200&&o.status<300&&o.json?.ok===!0&&o.json?.project){let b=o.json.project;if(await wb(!0),bp=Array.isArray(So)&&So.some((_)=>_.directory===b.directory)?b.directory:"",jf="",qp="",zb=!1,Oo.hidden=!0,lb(null),S)Np(S);else oo();t(),z(`已打开项目「${tf(b)}」`,"ok",3000);return}lb(`打开失败：${J(o.json??{},o.status)}`)}catch(o){lb(`打开失败：${Y(o)}`)}finally{zb=!1,hb.disabled=!1,hb.textContent="打开"}}function g2(p){let o=tf(p),b=p.directory;Vh({title:"删除项目",text:`删除项目「${o}」会把项目下 ${p.nodeCount} 个节点移入回收站，并同时删除该项目的 OpenCode 会话（节点会话与项目父会话）；不删除磁盘文件。回收站里的节点可恢复，但恢复后需要重新开始会话（会新建项目父会话与节点会话）。`,confirmLabel:"删除项目与会话",danger:!0,action:async()=>{let x=await H("DELETE","/projects",{directory:b});if(!(x.status>=200&&x.status<300))throw Error(J(x.json??{},x.status));if(bp===b)bp="";await wb(!0),qp="",oo(),t(),z(`已移除 ${x.json?.removed??0} 个节点到回收站`,"ok",4000)}})}function A2(){mf=null,_b=!1,$o.value="",Cb.value="",Wb.hidden=!0,Wb.textContent="",ab.disabled=!1,ab.textContent="保存",h0.disabled=!1,Zo.hidden=!1,window.setTimeout(()=>$o.focus(),0)}function zx(){if(_b)return;Zo.hidden=!0,mf=null}async function bf(){if(_b)return;let p=$o.value.trim(),o=Cb.value.trim(),b=(x)=>{mf=x,Wb.textContent=x,Wb.hidden=!1};if(!p)return b("模板名称不能为空");if(p.length>80)return b("模板名称不能超过 80 字");if(!o)return b("模板内容不能为空");_b=!0,ab.disabled=!0,h0.disabled=!0,Wb.hidden=!0;try{if(!Up)await dc(!0);let x=Up?.templates??[];if(x.length>=k_)return _b=!1,ab.disabled=!1,h0.disabled=!1,b(`模板最多 ${k_} 条`);let _=[...x.map((f)=>({...f})),{name:p,prompt:o}],c=await H("PATCH","/settings",{templates:_});if(c.status>=200&&c.status<300&&c.json?.settings&&typeof c.json.settings==="object"){Up=Qc(c.json.settings),_b=!1,Zo.hidden=!0,qp="",oo(),z("模板已保存","ok",3000);return}b(`保存失败：${J(c.json??{},c.status)}`)}catch(x){b(`保存失败：${Y(x)}`)}finally{_b=!1,ab.disabled=!1,ab.textContent="保存",h0.disabled=!1}}function U2(p,o){Vh({title:"删除模板",text:`确定删除模板「${o}」吗？删除后新建节点时将不再能选择这个模板。`,confirmLabel:"删除模板",danger:!0,action:async()=>{let x=(Up?.templates??[]).filter((c,f)=>f!==p).map((c)=>({...c})),_=await H("PATCH","/settings",{templates:x});if(!(_.status>=200&&_.status<300&&_.json?.settings&&typeof _.json.settings==="object"))throw Error(J(_.json??{},_.status));Up=Qc(_.json.settings),qp="",oo(),z(`模板「${o}」已删除`,"ok",3000)}})}function Vh(p){Yx=p.action,Nb=!1,Ef=null,Wf.textContent=p.title,If.textContent=p.text,uo.textContent=p.confirmLabel??"确认",uo.className=p.danger===!1?"bp-btn bp-btn-primary":"bp-btn bp-btn-danger",uo.disabled=!1,fx.disabled=!1,Ib.hidden=!0,Ib.textContent="",Yo.hidden=!1}function xf(){if(Nb)return;Yx=null,Yo.hidden=!0}async function w2(){if(Nb||!Yx)return;let p=Yx;Nb=!0,uo.disabled=!0,fx.disabled=!0,Ib.hidden=!0;let o=uo.textContent??"确认";uo.textContent="处理中…";try{await p(),Nb=!1,Yx=null,Yo.hidden=!0}catch(b){Ef=b instanceof Error?b.message:String(b),Ib.textContent=Ef,Ib.hidden=!1}finally{Nb=!1,uo.disabled=!1,fx.disabled=!1,uo.textContent=o}}function U0(p){let o=p.replace(/[\\/]+$/,"");if(!o)return p;let b=Math.max(o.lastIndexOf("\\"),o.lastIndexOf("/"));return(b>=0?o.slice(b+1):o)||o}function ef(p){let o=new Map(p.map((k)=>[k.id,k])),b=[...p].sort((k,n)=>k.createdAt-n.createdAt),x=new Map,_=(k,n)=>{let O=x.get(k.id);if(O!==void 0)return O;let A=0;if(k.parentId&&o.has(k.parentId)&&!n.has(k.id))n.add(k.id),A=1+_(o.get(k.parentId),n);return x.set(k.id,A),A},c=new Map,f=new Map,r=0,T=0;for(let k of b){let n=_(k,new Set),O=c.get(n)??0;c.set(n,O+1);let A=Qp+O*Dn,g=Qp+n*Ch;f.set(k.id,{x:A,y:g,depth:n}),r=Math.max(r,A+Hb),T=Math.max(T,g+G0)}return{placed:f,width:r?r+Qp:0,height:T?T+Qp:0}}function Hh(p,o){let b=m0.get(p.id);if(b)return b;let x=p.position;if(x&&Number.isFinite(x.x)&&Number.isFinite(x.y))return{x:x.x,y:x.y};let _=o.get(p.id);return _?{x:_.x,y:_.y}:{x:Qp,y:Qp}}function pr(p){let o=/^[Nn]?(\d+)$/.exec(String(p??"").trim());if(!o)return null;let b=Number(o[1]);return Number.isInteger(b)&&b>0?b:null}function S2(p){let o=[],b=new Map;for(let x of Pb){if(bp&&(x.directory??vo)!==bp)continue;let _=(x.items??[]).filter((n)=>n.kind==="new");if(_.length===0)continue;let c=new Map(_.map((n)=>[n.key,n])),f=new Map,r=p.find((n)=>n.id===x.proposerNodeId),T=r?`${r.numberLabel??`N${r.number??0}`}「${r.title}」`:"提案节点",k=(n,O)=>{let A=f.get(n.key);if(A)return A;let g=null,N=T,C=(y)=>{let F=y?No.get(y.id):void 0;return F?{x:F.x,y:F.y}:null};if(n.after){let y=(x.items??[]).find((F)=>F.key===n.after);if(y&&y.kind==="new"&&c.has(y.key)){if(N=`方案项 ${y.key}${y.name?`「${y.name}」`:""}`,!O.has(n.key)){O.add(n.key);let F=k(c.get(y.key),O);g={x:F.x,y:F.y}}}else if(y){let F=y.nodeId?p.find((d)=>d.id===y.nodeId):void 0;if(g=C(F),F)N=`${F.numberLabel??`N${F.number??0}`}「${F.title}」`}else{let F=pr(n.after),d=F!==null?p.find((ap)=>ap.number===F):p.find((ap)=>ap.id===n.after);if(g=C(d),d)N=`${d.numberLabel??`N${d.number??0}`}「${d.title}」`}}if(!g){if(g=C(r),g)N=T}if(!g)g={x:Qp,y:Qp};let M=`${Math.round(g.x)},${Math.round(g.y)}`,K=b.get(M)??0;b.set(M,K+1);let B={x:g.x+K*(Hb+24),y:g.y+Ch,parentLabel:N};return f.set(n.key,B),B};for(let n of _){let O=k(n,new Set);o.push({proposal:x,item:n,x:O.x,y:O.y,parentLabel:O.parentLabel})}}return o}function R2(p){let{proposal:o,item:b}=p,x=h("bp-node bp-proposal-ghost");x.dataset.proposalId=o.id,x.style.left=`${p.x}px`,x.style.top=`${p.y}px`,x.title=`方案 ${o.label??`F${o.number}`} 待确认：点击查看或编辑`;let _=h("bp-node-head"),f=`${b.numberLabel??(b.nodeNumber!==void 0?`N${b.nodeNumber}`:"")} ${b.name??b.key}`.trim(),r=$("bp-node-title",f);r.title=f;let T=$("bp-proposal-badge","方案待确认");_.append(r,T);let k=h("bp-node-status");k.append($("bp-proposal-label",o.label??`F${o.number}`),$("bp-agent-badge",`[${b.type??Gp}]`));let n=h("bp-node-prompt",(b.description??"").trim()||"（无描述）"),O=h("bp-proposal-parent",`接在 ${p.parentLabel}`);return x.append(_,k,n,O),x}function or(p){if(Xp)return;let o=(Array.isArray(So)?So.length:0)>1,{placed:b}=ef(p);No=new Map(p.map((k)=>[k.id,Hh(k,b)]));let x=S2(p),_=JSON.stringify([o,Array.isArray(s)?s.map((k)=>[k.id,k.name]):null,p.map((k)=>{let n=No.get(k.id)??{x:Qp,y:Qp};return[k.id,k.numberLabel??null,k.title,k.prompt,k.parentId,k.status,k.pendingCount??0,k.waitingReason??null,k.agent??Gp,k.error??null,k.directory??null,k.description??"",k.lastNote??"",k.receiptCount??0,k.receiptKind??null,k.flag??0,k.hasRun===!0,br(k),Jc(k),Array.isArray(k.versions)?k.versions.map((O)=>[O.number,O.current===!0,O.title??"",O.lastActiveAt??"",O.running===!0]):null,Math.round(n.x),Math.round(n.y)]}),x.map((k)=>[k.proposal.id,k.proposal.label??`F${k.proposal.number}`,k.item.key,k.item.numberLabel??null,k.item.name??"",k.item.type??"",k.item.description??"",k.parentLabel,Math.round(k.x),Math.round(k.y)])]);if(_===xc)return;xc=_;let c=0,f=0;for(let k of[...No.values(),...x])c=Math.max(c,k.x+Hb),f=Math.max(f,k.y+G0);let r=Math.max(c+Qp,1),T=Math.max(f+Qp,1);gb.style.width=`${r}px`,gb.style.height=`${T}px`,nb.setAttribute("width",String(r)),nb.setAttribute("height",String(T)),nb.setAttribute("viewBox",`0 0 ${r} ${T}`),Ff(p,No),ep.replaceChildren();for(let k of p){let n=No.get(k.id);if(!n)continue;ep.append(z2(k,n.x,n.y,o))}for(let k of x)ep.append(R2(k));j2()}function Ff(p,o){let x=new Map(p.map((c)=>[c.id,c])),_=[];for(let c of p){if(!c.parentId)continue;let f=o.get(c.parentId),r=o.get(c.id);if(!f||!r)continue;let T=f.x+Hb/2,k=f.y+G0,n=r.x+Hb/2,O=r.y,A=k+(O-k)/2,g=document.createElementNS("http://www.w3.org/2000/svg","path");g.setAttribute("d",`M ${T} ${k} V ${A} H ${n} V ${O}`);let N=c.status==="running"||x.get(c.parentId)?.status==="running";g.setAttribute("class",N?"bp-edge bp-edge-live":"bp-edge"),_.push(g)}nb.replaceChildren(..._)}function rx(){gb.style.transform=`translate(${lo}px, ${to}px) scale(${kp})`;let p=yn*kp;Ip.style.backgroundSize=`${p}px ${p}px`,Ip.style.backgroundPosition=`${lo}px ${to}px`,Bx.textContent=`${Math.round(kp*100)}%`}function _f(p,o,b){let x=Math.min($h,Math.max(df,p));if(Math.abs(x-kp)<0.0001)return;let _=(o-lo)/kp,c=(b-to)/kp;kp=x,lo=o-_*kp,to=b-c*kp,rx(),Wc()}function Mc(){let p=h_();if(p.length===0){lo=0,to=0,kp=1,rx(),Wc();return}let{placed:o}=ef(p),b=1/0,x=1/0,_=-1/0,c=-1/0;for(let O of p){let A=Hh(O,o);b=Math.min(b,A.x),x=Math.min(x,A.y),_=Math.max(_,A.x+Hb),c=Math.max(c,A.y+G0)}let f=_-b,r=c-x,T=Ip.getBoundingClientRect(),k=Math.max(T.width-Qp*2,50),n=Math.max(T.height-Qp*2,50);if(f<=k&&r<=n)kp=1;else kp=Math.min(1,Math.max(df,Math.min(k/f,n/r)));lo=(T.width-f*kp)/2-b*kp,to=(T.height-r*kp)/2-x*kp,rx(),Wc()}async function Wc(){try{await s0.storage.set(Xh,{x:Math.round(lo),y:Math.round(to),zoom:Math.round(kp*1000)/1000})}catch{}}async function G2(){try{let p=await s0.storage.get(Xh);if(!p||typeof p!=="object")return;let o=typeof p.x==="number"&&Number.isFinite(p.x)?p.x:0,b=typeof p.y==="number"&&Number.isFinite(p.y)?p.y:0,x=typeof p.zoom==="number"&&Number.isFinite(p.zoom)?p.zoom:1;lo=o,to=b,kp=Math.min($h,Math.max(df,x)),rx()}catch{}}function Ph(){mo.classList.add("bp-interacting")}function rh(){mo.classList.remove("bp-interacting"),Ip.classList.remove("bp-panning")}function E2(){Ip.addEventListener("pointerdown",(o)=>{if(o.button!==0)return;tb=!1;let b=o.target;if(!b)return;let x=b.closest("[data-node-id]");if(x){if(b.closest(".bp-node-drag")&&x.dataset.nodeId)o.preventDefault(),C2(x,x.dataset.nodeId,o);return}if(b===Ip||b===gb||b===ep)xo={pointerId:o.pointerId,startClientX:o.clientX,startClientY:o.clientY,originViewX:lo,originViewY:to,moved:!1},Ip.classList.add("bp-panning"),Ph()}),window.addEventListener("pointermove",(o)=>{if(Xp){let b=(o.clientX-Xp.startClientX)/kp,x=(o.clientY-Xp.startClientY)/kp;if(!Xp.moved&&Math.hypot(b,x)<jk)return;Xp.moved=!0;let _=Math.round(Xp.originX+b),c=Math.round(Xp.originY+x),f={x:_,y:c};if(m0.set(Xp.id,f),No.set(Xp.id,f),Xp.card.style.left=`${_}px`,Xp.card.style.top=`${c}px`,S)Ff(S.nodes,No);return}if(xo){let b=o.clientX-xo.startClientX,x=o.clientY-xo.startClientY;if(!xo.moved&&Math.hypot(b,x)<jk)return;xo.moved=!0,lo=xo.originViewX+b,to=xo.originViewY+x,rx()}});let p=(o)=>{if(Xp&&Xp.pointerId===o.pointerId){let b=Xp;if(Xp=null,b.card.classList.remove("bp-dragging"),rh(),b.moved){tb=!0;let x=m0.get(b.id);if(x&&S)Ff(S.nodes,No),$2(b.id,x)}return}if(xo&&xo.pointerId===o.pointerId){let b=xo;if(xo=null,rh(),b.moved)tb=!0,Wc()}};window.addEventListener("pointerup",p),window.addEventListener("pointercancel",p)}function C2(p,o,b){let x=No.get(o);if(!x)return;Xp={id:o,card:p,pointerId:b.pointerId,startClientX:b.clientX,startClientY:b.clientY,originX:x.x,originY:x.y,moved:!1},p.classList.add("bp-dragging"),Ph()}async function $2(p,o){try{let b=await H("PATCH",`/nodes/${encodeURIComponent(p)}`,{position:o});if(b.status<200||b.status>=300)z(`节点位置保存失败：${J(b.json,b.status)}（画布上保留新位置）`)}catch(b){z(`节点位置保存失败：${Y(b)}（画布上保留新位置）`)}}function Ic(p){return p.flag===1||p.flag===2?p.flag:0}function X2(p){return((Array.isArray(s)?s.find((x)=>x.id===p):null)?.name||p||Gp).trim().toUpperCase()}function c0(p){if(p.numberLabel)return p.numberLabel;return typeof p.number==="number"&&p.number>0?`N${p.number}`:""}function br(p){if(typeof p.versionCount==="number"&&Number.isFinite(p.versionCount)&&p.versionCount>=0)return Math.floor(p.versionCount);if(Array.isArray(p.versions))return p.versions.length;return p.hasRun===!0||p.sessionId?1:1}function Jc(p){if(typeof p.currentVersion==="number"&&Number.isFinite(p.currentVersion)&&p.currentVersion>=0)return Math.floor(p.currentVersion);let o=Array.isArray(p.versions)?p.versions.find((b)=>b&&b.current===!0):null;if(o&&typeof o.number==="number")return o.number;return br(p)||1}function N2(p){let o=br(p),b=Jc(p);return o>1||o>0&&b>o}function u2(p){if(p.status==="running")return{state:"run",word:"执行中",glyph:""};if(p.status==="waiting")return{state:"ask",word:"待批准",glyph:"!",title:p.waitingReason?`等待：${p.waitingReason}`:"等待批准或表单答复"};if(p.status==="error")return{state:"ask",word:"失败",glyph:"!",title:p.error??void 0};if(p.status==="idle"){if(p.hasRun!==!0)return{state:"idle",word:"等待指令",glyph:"−"};if(p.receiptKind==="answer")return{state:"ask",word:"待回答",glyph:"?"};if(p.receiptKind==="confirm")return{state:"ask",word:"待确认",glyph:"!",confirm:!0};return{state:"done",word:"完成",glyph:"✓"}}return{state:"idle",word:"空闲",glyph:"−"}}function Ap(p,o,b,x){let _=X("",p);return _.innerHTML=o,_.title=b,_.setAttribute("aria-label",x),_}function z2(p,o,b,x){let _=p.agent||Gp,c=u2(p),f=Ic(p),r=p.status==="running",T=p.status==="waiting",k=Jc(p),n=c0(p),O=h("bp-node");if(O.dataset.nodeId=p.id,O.dataset.status=p.status,O.dataset.tone=c.state,O.dataset.flag=String(f),O.style.left=`${o}px`,O.style.top=`${b}px`,O.tabIndex=0,p.id===L)O.classList.add("bp-selected");let A=["nbrick",`o-${c.state}`,"ncompact","ntree","ndock"];if(c.state==="ask"&&!c.confirm)A.push("live");if(c.confirm)A.push("is-confirm");if(f>0)A.push("is-marked");if(f===2)A.push("is-marked-red");if(p.id===L)A.push("sel");let g=h(A.join(" ")),N=h("bhead"),C=document.createElement("i");C.className="num";let M=$("node-role-kind",X2(_));M.title=`节点类型：${_r(_)}`;let K=$("node-role-number",n);K.title=n,C.append(M,K);let B=$("node-tools");B.setAttribute("role","group"),B.setAttribute("aria-label","节点管理");let y=Ap("node-switch",Zn,"换类型","切换节点类型");y.dataset.action="switch-agent";let F=Ap("node-delete",pc,"删除节点","删除节点");F.dataset.action="delete",B.append(y,F);let d=$("bname",p.title);d.title=p.title;let ap=$("node-actions");ap.setAttribute("role","group"),ap.setAttribute("aria-label","节点操作");let Ep=f===0?"标为黄色":f===1?"标为红色":"取消标记",np=Ap("node-mark"+(f>0?" is-on":""),f>0?Qn:Yn,Ep,"标记节点");if(np.dataset.action="flag",np.setAttribute("aria-pressed",f>0?"true":"false"),ap.append(np),N2(p)){let D=X(`v${k}`,"node-versions");D.dataset.action="versions",D.title="版本",D.setAttribute("aria-label","切换节点版本"),ap.append(D)}let pp=Ap("node-toggle",r?sf:qf,r?"停止节点":T?wf:p.status==="error"&&p.error?p.error:"启动节点",r?"停止节点":"启动节点");pp.dataset.action=r?"stop":"run",ap.append(pp),N.append(C,B,d,ap);let up=h(`band s-${c.state}`),Z=h("cell rail node-status-mark");if(Z.title=c.title||c.word,c.state==="run")Z.innerHTML='<i class="ld ld-wave"><b></b><b></b><b></b></i>';else{let D=document.createElement("i");D.textContent=c.glyph,Z.append(D)}let q=h("cell txt"),E=(p.description??"").trim(),G=(p.lastNote??"").trim()||E||p.prompt.replace(/\s+/g," ").trim()||"（无任务描述）",Cp=h("r1 r1-two");Cp.title=G;let Ro=$("r1-gap");Ro.setAttribute("aria-hidden","true");let $p=$("node-tree-status",c.word);if(p.receiptKind==="answer"||p.receiptKind==="confirm")$p.classList.add("is-clickable"),$p.setAttribute("role","button"),$p.tabIndex=0,$p.title=`${c.title?c.title+"；":""}点击去收件箱处理`,$p.addEventListener("click",(D)=>{D.stopPropagation(),Yf()}),$p.addEventListener("keydown",(D)=>{if(D.key==="Enter"||D.key===" ")D.preventDefault(),D.stopPropagation(),Yf()});else if(c.title)$p.title=c.title;Cp.append(Ro,$p,document.createTextNode(G)),q.append(Cp),up.append(Z,q),g.append(N,up);let bo=X("","bp-node-drag");bo.title="按住拖动节点",bo.setAttribute("aria-label","拖动节点");for(let D=0;D<6;D+=1)bo.append($("bp-node-drag-dot"));let hp=h("bp-card-side"),Mo=Ap("bp-card-side-btn",Sf,"在它后面新建子节点","在它后面新建子节点");Mo.dataset.action="add-child";let j=Ap("bp-card-side-btn",Fn,"删除节点（移入回收站）","删除节点");j.dataset.action="delete",hp.append(Mo,j);let Wo=Ap("bp-card-bottom-add",Sf,"在它后面新建子节点","在它后面新建子节点");return Wo.dataset.action="add-child",O.append(bo,g,hp,Wo),O}function M2(p){if(p.status==="waiting"){let o=p.pendingCount??0,b=p.waitingReason?` · ${p.waitingReason}`:"";return`${mk.waiting}${o>0?` (${o})`:""}${b}`}return mk[p.status]??p.status}function v(){let p=new Map((S?.nodes??[]).map((O)=>[O.id,O]));for(let O of ep.querySelectorAll(".bp-node")){let A=O.dataset.nodeId??"",g=p.get(A);if(!g)continue;let N=g.status==="running",C=g.status==="waiting",M=O.querySelector(".bp-card-play, .node-toggle");if(M)M.innerHTML=N?sf:qf,M.dataset.action=N?"stop":"run",M.disabled=N?w.has(`stop:${A}`):w.has(`run:${A}`),M.title=N?"停止节点":C?wf:g.status==="error"&&g.error?g.error:"启动节点",M.setAttribute("aria-label",N?"停止节点":"启动节点");let K=O.querySelector(".node-mark");if(K){let y=Ic(g);K.disabled=w.has(`flag:${A}`),K.classList.toggle("is-on",y>0),K.dataset.flag=String(y),K.setAttribute("aria-pressed",y>0?"true":"false")}let B=O.querySelector(".node-switch");if(B)B.disabled=w.has(`agent:${A}`);for(let y of O.querySelectorAll('.node-delete, .bp-card-side-btn[data-action="delete"]'))y.disabled=w.has(`del:${A}`)}let o=L?p.get(L):void 0,b=o?.status==="running",x=o?.status==="waiting",_=o?To===o.id:!1,c=o?w.has(`edit:${o.id}`):!1;l0.textContent=o?.status==="error"?"重试":"运行",l0.disabled=!o||b||w.has(`run:${L}`),l0.title=x?wf:o?.status==="error"?"清除失败状态并重新发送节点任务":"",sx.disabled=!o||w.has(`run:${L??""}`),wc.disabled=!o||!b||w.has(`stop:${L}`),Sc.disabled=!o||_||c,g0.disabled=!o||w.has(`del:${L}`),Rc.disabled=!_||c,Gc.disabled=c,mx.disabled=!o||w.has("say");let f=o?w.has(`model:${o.id}`):!1,r=Array.isArray(Op)&&Op.length>0,T=Lb(Db(wp.value));wp.disabled=!o||f||!r,jp.disabled=!o||f||!T||T.variants.length===0;let k=o?w.has(`agent:${o.id}`):!1;sp.disabled=!o||k||!Array.isArray(s)||s.length===0;let n=w.has("start-all")||w.has("stop-all");if(Qx.disabled=n,dx.disabled=n,eb)eb.disabled=n||w.has("layout")}function Lh(){for(let p of ep.querySelectorAll(".bp-node")){let o=p.dataset.nodeId===L;p.classList.toggle("bp-selected",o);let b=p.querySelector(".nbrick");if(b)b.classList.toggle("sel",o)}}function Vc(p){if(L===p)return;if(S0(),nr(),L=p,_c="",cc=null,ko.value="",kr(),ar(),o_="",$f="",Wh=null,Xo.hidden=!0,Xo.textContent="",io.hidden=!1,_o.replaceChildren(h("bp-msg-empty","加载消息中…")),Lh(),po(),v(),!cb||qo!==null)a_(!0);if(!Po||Uo!==null)ax(!0);Fc(p),Sa()}function c_(){if(L===null&&io.hidden)return;S0(),nr(),L=null,_c="",cc=null,ko.value="",kr(),ar(),io.hidden=!0,_o.replaceChildren(),Lh(),v()}function po(){let p=S?.nodes.find((n)=>n.id===L);if(!p){if(!L)io.hidden=!0;return}io.hidden=!1,B_.dataset.status=p.status;let o=p.numberLabel??(typeof p.number==="number"?`N${p.number}`:"");ic.textContent=o||"N?",ic.hidden=!o,v0.textContent=p.title,v0.title=o?`${o} ${p.title}`:p.title,Vf.textContent=M2(p);let b=_r(p.agent||Gp);Jf.textContent=[o?`编号 ${o}`:"",`类型 ${b}`].filter(Boolean).join(" · ");let x=(p.description??"").trim();bx.hidden=!x,bx.textContent=x?`简介：${x}`:"",bx.title=x;let _=(p.lastNote??"").trim();xx.hidden=!_,xx.textContent=_?`近况：${_}`:"",xx.title=_;let c=p.directory??null;Oc.textContent=c?`项目：${c}`:"项目：默认目录（未记录）",Oc.title=c??"该节点创建时未记录目录（旧数据），按默认目录处理";let f=p.status==="error";if(Ix.hidden=!f,f)Hf.textContent=p.error||"节点执行失败";let r=p.prompt.trim();jx.textContent=r||"（无任务描述）",jx.classList.toggle("bp-placeholder",!r);let T=To===p.id;if(!T&&To!==null)nr();if(v0.hidden=T,jx.hidden=T,Vx.hidden=!T,T)Zx();if(Ao&&Ao.nodeId!==p.id)S0();let k=ha(p.id);if(g0.textContent=k?"再点一次确认删除":"删除节点",o0.hidden=!k,Ao!==null&&!k)S0();if(P2(p),y2(p),d2(p),wa(p),ra(p)){if(O0!==p.id)ar()}else{let n=d_==="running"||d_==="waiting";if(r0||O0===p.id){if(ka(),n)Fc(p.id)}}d_=p.status,v()}function kx(p){return JSON.stringify([p.providerID,p.id])}function Lb(p){if(!p||!Array.isArray(Op))return null;return Op.find((o)=>o.providerID===p.providerID&&o.id===p.id)??null}function xr(p){return`${p.providerID} / ${p.name||p.id}`}function Kh(p){if(!p)return"默认模型";let o=Lb(p),b=o?o.name||o.id:p.id;return p.variant?`${b} · ${p.variant}`:b}function Db(p){if(!p)return null;try{let o=JSON.parse(p);if(Array.isArray(o)&&typeof o[0]==="string"&&typeof o[1]==="string")return{providerID:o[0],id:o[1]}}catch{}return null}function W2(){if(Tb!==null)window.clearTimeout(Tb),Tb=null;Y_=Kc}function cf(){if(Tb!==null)return;let p=Y_;Tb=window.setTimeout(()=>{if(Tb=null,cb)return;a_(!0)},p),Y_=Math.min(Ih,Y_*2)}async function a_(p=!1){if(m1)return;if(cb&&!p)return;if(Tb!==null)window.clearTimeout(Tb),Tb=null;m1=!0;try{let o=await H("GET","/models");if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.models)){let b=o.json.models;if(Op=b,qo=null,b.length>0)cb=!0,W2();else cb=!1,cf()}else Op=null,cb=!1,qo=J(o.json??{},o.status),cf()}catch(o){Op=null,cb=!1,qo=Y(o),cf()}finally{if(m1=!1,!mp.hidden)yh();if(!io.hidden)po();if(!Bp.hidden)Na()}}async function wb(p=!1){if(Q1)return;if(!p&&So!==null)return;Q1=!0;try{let o=await H("GET","/projects");if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.projects))So=o.json.projects,Y1=null;else Y1=J(o.json??{},o.status)}catch(o){Y1=Y(o)}finally{if(Q1=!1,oo(),!mp.hidden)Jh(!0)}}function I2(){let p=[];if(Array.isArray(So)){for(let b of So)if(!p.includes(b.directory))p.push(b.directory)}let o=no||vo;if(!p.includes(o))p.push(o);return p}function Dh(p){if(bp&&p.includes(bp))return bp;let o=no||vo;if(p.includes(o))return o;return p[0]??o}function Jh(p=!1){if(!Wp)return;let o=Wp.value,b=I2();Wp.replaceChildren();for(let _ of b){let c=document.createElement("option");c.value=_,c.textContent=`${U0(_)} — ${_}`,c.title=_,Wp.append(c)}let x=p&&o&&b.includes(o)?o:Dh(b);if(Wp.value=x,Wp.value!==x)Wp.value=b[0]??""}var w0={key:"",variant:""};function yh(){if(!rp)return;let p=w0.key;rp.replaceChildren();let o=document.createElement("option");o.value="";let b=Up?.defaultModel??null;if(Array.isArray(Op)){o.textContent=b?`默认（${Kh(b)}）`:"默认（跟随 OpenCode）",o.title=b?"使用设置里的默认模型":"不指定模型，由 OpenCode 决定",rp.disabled=!1,rp.append(o);for(let x of Op){let _=document.createElement("option");_.value=kx(x),_.textContent=xr(x),_.title=`${x.providerID}/${x.id}`,rp.append(_)}if(rp.value=p,rp.value!==p)rp.value=""}else if(qo!==null)o.textContent="模型列表加载失败（将使用默认模型）",rp.disabled=!0,rp.append(o),rp.value="";else o.textContent="加载模型列表中…",rp.disabled=!0,rp.append(o),rp.value="";Fh(w0.variant)}function Fh(p=""){if(!Lp)return;let o=Db(rp.value),b=Lb(o),x=b&&Array.isArray(b.variants)?b.variants:[];Lp.replaceChildren();let _=document.createElement("option");_.value="",_.textContent="默认",Lp.append(_);for(let c of x){let f=document.createElement("option");f.value=c.id,f.textContent=c.id,Lp.append(f)}if(p&&!x.some((c)=>c.id===p)){let c=document.createElement("option");c.value=p,c.textContent=p,Lp.append(c)}Lp.value=p,Lp.disabled=!o||!b||x.length===0}function kh(){let p=Up?.defaultModel??null;w0={key:p?kx(p):"",variant:p?.variant??""},yh()}function V2(){let p=Db(rp.value);if(!p)return null;let o=Lp.value||void 0;return o?{...p,variant:o}:p}function H2(p){return JSON.stringify([p.id,p.model??null,Array.isArray(Op)?Op.map((o)=>[o.providerID,o.id,o.name,o.variants.map((b)=>b.id).join("|")]):null,qo])}function Zh(p){let o=Lb(Db(wp.value)),b=o&&Array.isArray(o.variants)?o.variants:[];jp.replaceChildren();let x=document.createElement("option");x.value="",x.textContent="默认",jp.append(x);for(let _ of b){let c=document.createElement("option");c.value=_.id,c.textContent=_.id,jp.append(c)}if(p&&!b.some((_)=>_.id===p)){let _=document.createElement("option");_.value=p,_.textContent=p,jp.append(_)}jp.value=p}function P2(p){let o=p.model??null;if(gc.textContent=`当前模型：${Kh(o)}`,gc.title=o?`${o.providerID}/${o.id}${o.variant?" · "+o.variant:""}`:"跟随 OpenCode 默认模型",w.has(`model:${p.id}`))return;let b=H2(p),x=o?kx(o):"",_=o?.variant??"";if(b!==bh){bh=b,wp.replaceChildren();let T=document.createElement("option");if(T.value="",T.textContent=Array.isArray(Op)?"默认模型":qo!==null?"模型列表加载失败":"默认模型（加载中…）",wp.append(T),Array.isArray(Op))for(let k of Op){let n=document.createElement("option");n.value=kx(k),n.textContent=xr(k),n.title=`${k.providerID}/${k.id}`,wp.append(n)}if(o&&!Lb(o)){let k=document.createElement("option");k.value=x,k.textContent=`${o.providerID} / ${o.id}`,wp.append(k)}if(wp.value=x,wp.value!==x)wp.value="";Zh(_)}let c=w.has(`model:${p.id}`),f=Lb(Db(wp.value)),r=f&&Array.isArray(f.variants)?f.variants:[];wp.disabled=!Array.isArray(Op)||Op.length===0||c,jp.disabled=c||!f||r.length===0}function L2(){let p=Db(wp.value);if(!p)return null;let o=jp.value||void 0;return o?{...p,variant:o}:p}async function hh(){let p=L;if(!p)return;let o=`model:${p}`;if(w.has(o))return;if(!Array.isArray(Op)){z("模型列表尚未加载，无法切换模型","error"),po();return}let b=L2();w.add(o),v();try{let x=await H("POST",`/nodes/${encodeURIComponent(p)}/model`,{model:b});if(x.status>=200&&x.status<300){let _=x.json?.node;if(_&&_.id===p&&S){let c=S.nodes.map((f)=>f.id===p?{...f,model:_.model??null}:f);Np({nodes:c,liveCount:S.liveCount})}t()}else z(`切换模型失败：${J(x.json??{},x.status)}`,"error")}catch(x){z(`切换模型失败：${Y(x)}`,"error")}finally{w.delete(o),po(),v()}}function _r(p){let o=Array.isArray(s)?s.find((b)=>b.id===p):null;if(o&&o.name&&o.name!==p)return`${o.name} (${p})`;return p}function n_(p){return p.name&&p.name!==p.id?`${p.name} (${p.id})`:p.id}function K2(){if(ib!==null)window.clearTimeout(ib),ib=null;Q_=Kc}function ff(){if(ib!==null)return;let p=Q_;ib=window.setTimeout(()=>{if(ib=null,Po)return;ax(!0)},p),Q_=Math.min(Ih,Q_*2)}async function ax(p=!1){if(B1)return;if(Po&&!p)return;if(ib!==null)window.clearTimeout(ib),ib=null;B1=!0;try{let o=await H("GET","/agents");if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.agents)){let b=o.json.agents;if(s=b,Uo=null,b.length>0)Po=!0,K2();else Po=!1,ff()}else s=null,Po=!1,Uo=J(o.json??{},o.status),ff()}catch(o){s=null,Po=!1,Uo=Y(o),ff()}finally{if(B1=!1,!mp.hidden)Yh();if(!io.hidden)po();if(!Bp.hidden)Na()}}function cr(){return Up?.defaultAgent?.trim()||Gp}var f_=null;function Yh(){if(!gp)return;gp.replaceChildren();let p=cr(),o=document.createElement("option");if(o.value="",o.textContent=`默认（${p}）`,o.title="使用设置里的默认节点类型",gp.append(o),Array.isArray(s)&&s.length>0){gp.disabled=!1;for(let x of s){let _=document.createElement("option");_.value=x.id,_.textContent=n_(x),_.title=`节点类型（OpenCode agent）：${x.id}`,gp.append(_)}let b=f_===null?p:f_;if(gp.value=b,gp.value!==b)gp.value=""}else if(Uo!==null)o.textContent=`节点类型列表加载失败（将使用默认 ${p}）`,gp.disabled=!0,gp.value="";else o.textContent="加载节点类型中…",gp.disabled=!0,gp.value=""}function ah(){f_=null,Yh()}function D2(){return gp.value||""}function J2(p){return JSON.stringify([p.id,p.agent??Gp,Array.isArray(s)?s.map((o)=>[o.id,o.name]):null,Uo])}function y2(p){let o=p.agent||Gp;if(Ac.textContent=`当前类型：${_r(o)}`,Ac.title=`节点类型（OpenCode agent）：${o}`,w.has(`agent:${p.id}`))return;let b=J2(p);if(b!==xh){if(xh=b,sp.replaceChildren(),Array.isArray(s))for(let _ of s){let c=document.createElement("option");c.value=_.id,c.textContent=n_(_),c.title=`节点类型（OpenCode agent）：${_.id}`,sp.append(c)}if(!Array.isArray(s)||!s.some((_)=>_.id===o)){let _=document.createElement("option");_.value=o,_.textContent=Uo!==null&&!Array.isArray(s)?`${o}（类型列表加载失败）`:o,sp.append(_)}}if(sp.value!==o)sp.value=o;let x=w.has(`agent:${p.id}`);sp.disabled=x||!Array.isArray(s)||s.length===0}async function F2(){let p=L;if(!p)return;let o=`agent:${p}`;if(w.has(o))return;if(!Array.isArray(s)){z("节点类型列表尚未加载，无法切换","error"),po();return}let b=sp.value;w.add(o),v();try{let x=await H("POST",`/nodes/${encodeURIComponent(p)}/agent`,{agent:b});if(x.status>=200&&x.status<300){let _=x.json?.node;if(_&&_.id===p&&S){let c=S.nodes.map((f)=>f.id===p?{...f,agent:_.agent??b}:f);Np({nodes:c,liveCount:S.liveCount})}t()}else z(`切换节点类型失败：${J(x.json??{},x.status)}`,"error")}catch(x){z(`切换节点类型失败：${Y(x)}`,"error")}finally{w.delete(o),po(),v()}}function Z2(p,o){let b=new Set([p]),x=!0;while(x){x=!1;for(let _ of o){let c=_.parentId??null;if(c&&b.has(c)&&!b.has(_.id))b.add(_.id),x=!0}}return b}function Y2(p){let o=S?.nodes??[],b=Z2(p.id,o);return o.filter((x)=>!b.has(x.id)).slice().sort((x,_)=>{let c=typeof x.number==="number"?x.number:Number.MAX_SAFE_INTEGER,f=typeof _.number==="number"?_.number:Number.MAX_SAFE_INTEGER;return c-f||x.createdAt-_.createdAt})}function Q2(p,o){return JSON.stringify([p.id,p.parentId??null,o.map((b)=>[b.id,c0(b),b.title,b.directory??null])])}function d2(p){if(!Sp)return;let o=p.parentId??"",b=o?S?.nodes.find((f)=>f.id===o)??null:null;Uc.textContent=b?`接在谁后面：${c0(b)}「${b.title}」`:"接在谁后面：无（独立节点）",Uc.title=b?`${c0(b)}「${b.title}」`:"独立根节点";let x=w.has(`parent:${p.id}`);if(Sp.disabled=x,x)return;let _=Y2(p),c=Q2(p,_);if(c!==o_){o_=c,Sp.replaceChildren();let f=document.createElement("option");f.value="",f.textContent="无（独立节点）",Sp.append(f);for(let r of _){let T=document.createElement("option");T.value=r.id;let k=c0(r);T.textContent=k?`${k}「${r.title}」`:`「${r.title}」`,T.title=`${k?k+" ":""}${r.title}${r.directory?` — ${r.directory}`:""}`,Sp.append(T)}if(o&&!_.some((r)=>r.id===o)){let r=document.createElement("option");r.value=o,r.textContent=b?`${c0(b)}「${b.title}」`:o,Sp.append(r)}if(Sp.value=o,Sp.value!==o)Sp.value=""}}async function q2(){let p=L;if(!p)return;let o=`parent:${p}`;if(w.has(o))return;let b=S?.nodes.find((_)=>_.id===p);if(!b)return;let x=Sp.value||null;if((b.parentId??null)===x)return;w.add(o),Xo.hidden=!0,Xo.textContent="",Sp.disabled=!0,v();try{let _=await H("PATCH",`/nodes/${encodeURIComponent(p)}`,{parentId:x});if(_.status>=200&&_.status<300){let c=_.json?.node;if(c&&c.id===p&&S){let f=S.nodes.map((r)=>r.id===p?{...r,parentId:c.parentId??null}:r);o_="",Np({...S,nodes:f,liveCount:S.liveCount})}t()}else Xo.textContent=`修改父节点失败：${J(_.json??{},_.status)}`,Xo.hidden=!1,Sp.value=b.parentId??""}catch(_){Xo.textContent=`修改父节点失败：${Y(_)}`,Xo.hidden=!1,Sp.value=b.parentId??""}finally{w.delete(o),o_="",po(),v()}}function Qh(p){for(let o of ep.querySelectorAll("[data-node-id]"))if(o.dataset.nodeId===p)return o;return null}async function s2(p){let o=`flag:${p}`;if(w.has(o))return;let b=S?.nodes.find((c)=>c.id===p);if(!b)return;let x=Ic(b),_=(x+1)%3;if(w.add(o),S){let c=S.nodes.map((f)=>f.id===p?{...f,flag:_}:f);Np({...S,nodes:c})}v();try{let c=await H("PATCH",`/nodes/${encodeURIComponent(p)}`,{flag:_});if(c.status>=200&&c.status<300){let f=c.json?.node;if(f&&S){let r=S.nodes.map((T)=>T.id===p?{...T,flag:Ic(f)}:T);Np({...S,nodes:r})}t()}else if(z(`标记失败：${J(c.json??{},c.status)}`,"error"),S){let f=S.nodes.map((r)=>r.id===p?{...r,flag:x}:r);Np({...S,nodes:f})}}catch(c){if(z(`标记失败：${Y(c)}`,"error"),S){let f=S.nodes.map((r)=>r.id===p?{...r,flag:x}:r);Np({...S,nodes:f})}}finally{w.delete(o),v()}}function dh(){if(!Jp)return null;return Qh(Jp.nodeId)?.querySelector('[data-action="switch-agent"]')??null}function qh(p,o){let b=mo.getBoundingClientRect(),x=o.getBoundingClientRect();p.style.visibility="hidden";let _=p.getBoundingClientRect(),c=x.left-b.left;c=Math.max(4,Math.min(c,Math.max(4,b.width-_.width-4)));let f=x.top-b.top-_.height-4;if(f<4)f=x.bottom-b.top+4;p.style.left=`${c}px`,p.style.top=`${f}px`,p.style.visibility=""}function j2(){if(!Jp)return;let p=dh();if(!p){Vb();return}qh(Jp.el,p)}function sh(p){if(!Jp)return;let o=p.target;if(o&&(Jp.el.contains(o)||dh()?.contains(o)))return;Vb()}function jh(p){if(p.key!=="Escape")return;p.preventDefault(),Vb()}function Vb(){if(!Jp)return;Jp.el.remove(),document.removeEventListener("pointerdown",sh,!0),document.removeEventListener("keydown",jh,!0),Jp=null}function mh(p,o){let b=Jp?.nodeId===p;if(Vb(),b)return;let x=S?.nodes.find((f)=>f.id===p);if(!x)return;let _=h("bp-agent-menu");_.setAttribute("role","menu");let c=x.agent||Gp;if(!Array.isArray(s)||s.length===0){if(_.append(h("bp-agent-menu-empty",Uo?"类型列表加载失败":"加载类型列表中…")),!Po||Uo!==null)ax(!0).then(()=>{if(Jp&&Jp.nodeId===p){let f=Qh(p)?.querySelector('[data-action="switch-agent"]')??null;if(Vb(),f)mh(p,f)}})}else for(let f of s){let r=X("","bp-agent-menu-item");if(r.setAttribute("role","menuitem"),r.dataset.agent=f.id,r.textContent=n_(f),f.id===c)r.classList.add("bp-active");r.disabled=w.has(`agent:${p}`),r.addEventListener("click",(T)=>{T.stopPropagation(),Vb(),m2(p,f.id)}),_.append(r)}mo.append(_),Jp={nodeId:p,el:_},qh(_,o),document.addEventListener("pointerdown",sh,!0),document.addEventListener("keydown",jh,!0)}async function m2(p,o){let b=`agent:${p}`;if(w.has(b))return;let x=S?.nodes.find((_)=>_.id===p);if(!x)return;if((x.agent||Gp)===o)return;w.add(b),v();try{let _=await H("POST",`/nodes/${encodeURIComponent(p)}/agent`,{agent:o});if(_.status>=200&&_.status<300){let c=_.json?.node;if(c&&c.id===p&&S){let f=S.nodes.map((r)=>r.id===p?{...r,agent:c.agent??o}:r);Np({...S,nodes:f})}t()}else z(`切换节点类型失败：${J(_.json??{},_.status)}`,"error")}catch(_){z(`切换节点类型失败：${Y(_)}`,"error")}finally{if(w.delete(b),L===p)po();v()}}function B2(p){if(!p)return;if(window.clearTimeout(_h),Nx)Nx.remove();let o=h("bp-soft-note",p);Nx=o,mo.append(o),_h=window.setTimeout(()=>{if(Nx===o)Nx=null;o.remove()},4300)}function Bh(p){if(p===void 0||p===null||p==="")return"";let o=typeof p==="number"?new Date(p):new Date(String(p));if(Number.isNaN(o.getTime()))return"";let b=(_)=>String(_).padStart(2,"0");return`${o.getFullYear()===new Date().getFullYear()?"":`${o.getFullYear()}-`}${b(o.getMonth()+1)}-${b(o.getDate())} ${b(o.getHours())}:${b(o.getMinutes())}`}function v2(p,o=Date.now()){if(p===void 0||p===null||p==="")return"";let b=typeof p==="number"?p:new Date(String(p)).getTime();if(!b||Number.isNaN(b))return"";let x=Math.round((o-b)/60000);if(x<2)return"刚才";if(x<60)return`${x} 分钟前`;if(x<1440)return`${Math.round(x/60)} 小时前`;return Bh(b)}function vh(p){if(!p||typeof p!=="object")return null;let o=p,b=Number(o.number);if(!Number.isFinite(b)||b<=0)return null;return{number:Math.floor(b),sessionId:typeof o.sessionId==="string"?o.sessionId:null,createdAt:o.createdAt,lastActiveAt:o.lastActiveAt,title:typeof o.title==="string"?o.title:void 0,current:o.current===!0,running:o.running===!0||o.inBackground===!0}}function lh(p){let b=[...Array.isArray(p.versions)?p.versions.map(vh).filter((x)=>x!==null):[]].sort((x,_)=>x.number-_.number);if(b.length===0)return[{number:1,sessionId:p.sessionId,createdAt:p.createdAt,title:p.title,current:!0}];if(!b.some((x)=>x.current)){let x=Jc(p),_=b.find((c)=>c.number===x);if(_)_.current=!0;else{let c=x>b.length?x:b.length+1;b.push({number:c,title:p.title,current:!0,fresh:!0})}}return b}function l_(p,o,b){let x=p.map(vh).filter((_)=>_!==null).sort((_,c)=>_.number-c.number);if(x.length===0)return b?lh(b):[];if(!x.some((_)=>_.current)){let _=typeof o==="number"&&o>0?Math.floor(o):x.length,c=x.find((f)=>f.number===_);if(c)c.current=!0;else{let f=_>x.length?_:x.length+1;x.push({number:f,title:b?.title,current:!0,fresh:!0})}}return x}function l2(p,o,b){let x=p-o,_=Math.min(Math.abs(x),Bk+1);if(x===0)return{top:0,height:b,scale:1,opacity:1,z:20,at:"mid"};let c=Z1-vk,f=1-_*en,r=Math.abs(x)>Bk?0:1-(_-1)*p2;if(x<0)return{top:-lk-vk-_*c,height:Z1,scale:f,opacity:r,z:20-_,at:"up"};return{top:b+lk+(_-1)*c,height:Z1,scale:f,opacity:r,z:20-_,at:"down"}}function cx(p){if(!p.msg){if(p.msgEl)p.msgEl.remove(),p.msgEl=null;return}if(!p.msgEl)p.msgEl=document.createElement("p"),p.msgEl.className="bp-vs-msg",p.msgEl.setAttribute("role","alert"),p.stack.append(p.msgEl);p.msgEl.textContent=p.msg,p.msgEl.style.top=`${Math.max(84,G0)+8}px`}function fr(p){let o=Math.max(84,G0),b=Math.max(0,Math.min(p.versions.length-1,p.focus));p.focus=b,p.cardEls.forEach(({el:f,card:r,index:T})=>{let k=p.opened&&!p.closing?l2(T,b,o):{top:0,height:o,scale:1,opacity:T===b?1:0,z:T===b?20:10,at:T===b?"mid":"up"},n=T-b;f.dataset.at=k.at,f.style.top=`${k.top}px`,f.style.height=`${k.height}px`,f.style.transform=`scale(${k.scale})`,f.style.opacity=String(k.opacity),f.style.zIndex=String(k.z),f.style.transitionDelay=p.opened&&!p.closing?"0s":`${Math.min(Math.abs(n),3)*0.03}s`,f.style.pointerEvents=k.opacity?"auto":"none";let O=T===b,A=p.metaEls.get(T);if(A){if(A.hidden=!O,O){let g=r.fresh?"":r.lastActiveAt?`最后动 ${v2(r.lastActiveAt)}`:"",N=r.current?"图上现在用的就是这一版":r.fresh?"":"停在这里一会儿就切到这一版";A.textContent=[g,N].filter(Boolean).join(" · ")}}});let x=p.rail.querySelectorAll("button");if(x[0])x[0].disabled=b<=0;if(x[1])x[1].disabled=b>=p.versions.length-1;let _=p.rail.querySelector("b");if(_)_.textContent=`${b+1} / ${p.versions.length}`;p.rail.querySelectorAll(".bp-vs-dots > i").forEach((f,r)=>{if(r===b)f.setAttribute("data-on","");else f.removeAttribute("data-on")}),cx(p)}function t2(p){p.rail.replaceChildren();let o=X("↑","");o.type="button",o.title="上一张",o.setAttribute("aria-label","上一张"),o.addEventListener("click",(f)=>{f.stopPropagation(),r_(p,-1)});let b=document.createElement("b"),x=X("↓","");x.type="button",x.title="下一张",x.setAttribute("aria-label","下一张"),x.addEventListener("click",(f)=>{f.stopPropagation(),r_(p,1)});let _=$("bp-vs-dots");_.setAttribute("aria-hidden","true"),p.versions.forEach((f,r)=>{let T=document.createElement("i");if(r===p.focus)T.setAttribute("data-on","");T.addEventListener("click",(k)=>{k.stopPropagation(),rr(p,r)}),_.append(T)});let c=document.createElement("small");c.append($("","滚轮或 ↑↓ 翻"),$("","Esc 收起")),p.rail.append(o,b,x,_,c)}function yc(p){for(let o of p.cardEls)o.el.remove();p.cardEls=[],p.metaEls.clear(),p.versions.forEach((o,b)=>{let x=h("bp-vs-card"+(o.current?" is-current":"")+(o.fresh?" is-fresh":""));if(x.setAttribute("role","button"),x.setAttribute("aria-label",`第 ${o.number} 版`),o.current)x.setAttribute("aria-current","true");let _=h("bp-vs-head"),c=document.createElement("i");c.textContent=`v${o.number}`;let f=$("",o.fresh?"当前会话尚未开始":Bh(o.createdAt??o.lastActiveAt));if(f.title=f.textContent??"",_.append(c,f),o.current){let k=document.createElement("em");k.textContent="正在用",_.append(k)}else if(o.running){let k=document.createElement("em");k.className="is-run",k.textContent="在后台跑",_.append(k)}let r=document.createElement("b");r.className="bp-vs-title",r.textContent=o.fresh?p.nodeTitle||`第 ${o.number} 版`:o.title||`第 ${o.number} 版的对话`,r.title=r.textContent;let T=document.createElement("p");T.className="bp-vs-meta",T.hidden=!0,x.append(_,r,T),x.addEventListener("click",(k)=>{if(k.stopPropagation(),p.focus!==b)rr(p,b);else if(o.fresh)Zf(p)}),p.cardEls.push({el:x,card:o,index:b}),p.metaEls.set(b,T),p.stack.insertBefore(x,p.rail)}),t2(p),fr(p)}function Hc(p){if(window.clearTimeout(p.switchTimer),!p.opened||p.closing)return;let o=p.versions[p.focus];if(!o||o.fresh)return;if(o.current||p.used===o.number)return;p.switchTimer=window.setTimeout(()=>{if(Rp!==p||p.closing)return;th(p,o)},o2)}function rr(p,o){let b=Math.max(0,Math.min(p.versions.length-1,o));if(b===p.focus){let _=p.versions[p.focus];if(_&&_.fresh)Zf(p);else Hc(p);return}p.focus=b,fr(p);let x=p.versions[p.focus];if(x&&x.fresh)Zf(p);else Hc(p)}function r_(p,o){rr(p,p.focus+o)}function th(p,o){let b=p.switchChain.catch(()=>{return}).then(async()=>{if(Rp!==p)return;if(p.used===o.number)return;p.msg="",cx(p);try{let x=await H("POST",`/nodes/${encodeURIComponent(p.nodeId)}/versions/switch`,{number:o.number});if(Rp!==p)return;if(x.status>=200&&x.status<300){p.used=o.number,p.versions=p.versions.map((c)=>({...c,current:c.number===o.number,fresh:c.number===o.number?!1:c.fresh}));let _=p.versions.findIndex((c)=>c.number===o.number);if(_>=0)p.focus=_;if(S){let c=S.nodes.map((f)=>f.id===p.nodeId?{...f,currentVersion:o.number,sessionId:o.sessionId??f.sessionId,versions:p.versions.map((r)=>({...r}))}:f);Np({...S,nodes:c})}B2(`${p.nodeTitle} 换成了第 ${o.number} 版`),yc(p),t()}else p.msg=`切换版本失败：${J(x.json??{},x.status)}`,cx(p)}catch(x){p.msg=`切换版本失败：${Y(x)}`,cx(p)}});return p.switchChain=b.catch(()=>{return}),b}async function Zf(p){if(p.creating||p.closing)return;let o=p.versions[p.focus];if(!o||!o.fresh)return;p.creating=!0,window.clearTimeout(p.switchTimer);try{let b=await H("POST",`/nodes/${encodeURIComponent(p.nodeId)}/versions`,{});if(Rp!==p)return;if(b.status>=200&&b.status<300){let x=S?.nodes.find((r)=>r.id===p.nodeId),_=b.json??{},c=null,f;if(Array.isArray(_.versions))f=typeof _.currentVersion==="number"?_.currentVersion:void 0,c=l_(_.versions,f,x);else if(_.node&&Array.isArray(_.node.versions))f=typeof _.node.currentVersion==="number"?_.node.currentVersion:void 0,c=l_(_.node.versions,f,x);if(!c){let r=await H("GET",`/nodes/${encodeURIComponent(p.nodeId)}/versions`);if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.versions))f=typeof r.json.currentVersion==="number"?r.json.currentVersion:f,c=l_(r.json.versions,f,x)}if(c&&c.length>0){p.versions=c;let r=c.find((k)=>k.current);p.used=r?.number??null;let T=c.findIndex((k)=>k.current===!0);p.focus=T>=0?T:Math.max(0,c.findIndex((k)=>k.number===o.number))}else{p.versions=p.versions.map((T)=>T.number===o.number?{...T,fresh:!1,current:!0}:{...T,current:!1,fresh:T.fresh});let r=p.versions.findIndex((T)=>T.number===o.number);p.focus=r>=0?r:p.focus,p.used=o.number}p.msg="",yc(p),t()}else p.msg=`新建版本失败：${J(b.json??{},b.status)}`,cx(p)}catch(b){p.msg=`新建版本失败：${Y(b)}`,cx(p)}finally{p.creating=!1}}function eh(p){if(window.clearTimeout(p.switchTimer),document.removeEventListener("keydown",pa,!0),p.root.remove(),Rp===p)Rp=null}function pa(p){let o=Rp;if(!o)return;if(p.key==="Escape")p.preventDefault(),p.stopPropagation(),Pc();else if(p.key==="ArrowUp")p.preventDefault(),p.stopPropagation(),r_(o,-1);else if(p.key==="ArrowDown")p.preventDefault(),p.stopPropagation(),r_(o,1)}function Pc(p=!1){let o=Rp;if(!o)return Promise.resolve();if(o.closing)return o.switchChain.catch(()=>{return});o.closing=!0,window.clearTimeout(o.switchTimer);let b=()=>{o.root.dataset.closing="",delete o.root.dataset.open;let _=typeof window.matchMedia==="function"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;window.setTimeout(()=>{if(Rp===o)eh(o)},p||_?0:260)};if(p)return b(),Promise.resolve();let x=o.versions[o.focus];if(x&&!x.fresh&&!x.current)return th(o,x).finally(b);return o.switchChain.catch(()=>{return}).finally(b)}async function e2(p){try{let o=await H("GET",`/nodes/${encodeURIComponent(p.nodeId)}/versions`);if(Rp!==p||p.closing)return;if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.versions)){let b=S?.nodes.find((c)=>c.id===p.nodeId),x=typeof o.json.currentVersion==="number"?o.json.currentVersion:void 0,_=l_(o.json.versions,x,b);if(_.length>0){p.versions=_;let c=_.find((r)=>r.current);p.used=c&&!c.fresh?c.number:null;let f=_.findIndex((r)=>r.current===!0);if(p.focus=f>=0?f:0,!p.closing)yc(p),Hc(p)}}}catch{}}function pT(p){if(Rp&&Rp.nodeId===p){Pc();return}if(Rp)eh(Rp);let o=S?.nodes.find((A)=>A.id===p),b=No.get(p);if(!o||!b)return;Vb();let x=Math.max(84,G0),_=h("bp-vs"),c=h("bp-vs-dim");c.addEventListener("pointerdown",(A)=>{A.stopPropagation(),Pc()});let f=h("bp-vs-stack");f.tabIndex=-1,f.setAttribute("role","dialog"),f.setAttribute("aria-modal","true"),f.setAttribute("aria-label",`${o.title} 的版本`),f.style.left=`${b.x}px`,f.style.top=`${b.y}px`,f.style.width=`${Hb}px`,f.style.height=`${x}px`,f.addEventListener("pointerdown",(A)=>A.stopPropagation()),f.addEventListener("click",(A)=>A.stopPropagation());let r=h("bp-vs-rail");r.style.left=`${Hb+12}px`;let T=lh(o),k=Math.max(0,T.findIndex((A)=>A.current===!0)),n={nodeId:p,nodeTitle:o.title,root:_,stack:f,rail:r,msgEl:null,versions:T,focus:k,opened:!1,closing:!1,msg:"",used:T[k]&&!T[k].fresh?T[k].number:null,creating:!1,wheelAcc:0,wheelAt:0,switchTimer:0,switchChain:Promise.resolve(),cardEls:[],metaEls:new Map};Rp=n,f.addEventListener("wheel",(A)=>{A.preventDefault(),A.stopPropagation();let g=performance.now();if(g-n.wheelAt<140)return;if(n.wheelAcc+=A.deltaY,Math.abs(n.wheelAcc)>=40)r_(n,n.wheelAcc>0?1:-1),n.wheelAcc=0,n.wheelAt=g},{passive:!1}),_.append(c,f),_.addEventListener("wheel",(A)=>{A.preventDefault(),A.stopPropagation()},{passive:!1}),f.append(r),gb.append(_),yc(n),document.addEventListener("keydown",pa,!0);try{f.focus({preventScroll:!0})}catch{f.focus()}let O=typeof requestAnimationFrame==="function"?requestAnimationFrame:(A)=>window.setTimeout(()=>A(Date.now()),16);O(()=>O(()=>{if(Rp!==n)return;n.opened=!0,_.dataset.open="",_.removeAttribute("data-closing"),fr(n),Hc(n)})),e2(n)}function kr(){if(Ho=[],Lc=null,kc="",zo)zo.replaceChildren(),zo.hidden=!0}function oT(){if(Ho.length===0&&kc===""&&Lc===null)return;kr()}async function oa(p){let o;try{o=await H("GET",`/nodes/${encodeURIComponent(p)}/pending`)}catch(b){lx(`服务不可用：${Y(b)}`);return}if(L!==p)return;if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.pending))Ho=o.json.pending,Lc=p,ba();else if(o.status!==404)z(`读取待办失败：${J(o.json??{},o.status)}`,"error")}function ba(){let p=JSON.stringify(Ho);if(p===kc)return;if(kc=p,zo.replaceChildren(),zo.hidden=Ho.length===0,Ho.length===0)return;zo.append(h("bp-pending-title",`待处理（${Ho.length}）`));let o=Lc;for(let b of Ho)zo.append(b.kind==="permission"?_a(b,o):fa(b,o))}function xa(p,o){return`${p??""}::${o}`}function _a(p,o){let b=h("bp-pending-card");b.dataset.pendingKind="permission",b.dataset.pendingId=p.id;let x=h("bp-pending-head");if(x.append($("bp-pending-kind","权限请求"),$("bp-pending-action",p.action||"unknown")),b.append(x),p.message)b.append(h("bp-pending-msg",p.message));let _=Array.isArray(p.resources)?p.resources:[];if(_.length>0){let k=h("bp-pending-resources");for(let n of _)k.append(h("bp-pending-resource",String(n)));b.append(k)}let c=h("bp-pending-actions"),f=X("批准 (once)","bp-btn bp-btn-primary bp-sm");f.addEventListener("click",()=>void tx(p,{decision:"once"},{nodeId:o}));let r=X("总是允许 (always)","bp-btn bp-sm");r.addEventListener("click",()=>void tx(p,{decision:"always"},{nodeId:o}));let T=X("拒绝 (reject)","bp-btn bp-btn-danger bp-sm");return T.addEventListener("click",()=>void tx(p,{decision:"reject"},{nodeId:o})),c.append(f,r,T),b.append(c),b}function nh(p){if(p===void 0||p===null)return"";if(Array.isArray(p))return p.map(String).join(",");return String(p)}function hr(p,o){if(p.hidden)return!1;if(!Array.isArray(p.when)||p.when.length===0)return!0;for(let b of p.when){if(!b||typeof b.key!=="string")continue;let x=nh(o[b.key])===nh(b.value);if(b.op==="eq"&&!x)return!1;if(b.op==="neq"&&x)return!1}return!0}function ca(p){let o={};for(let b of p)o[b.field.key]=b.read();return o}function bT(p,o){if(p.type==="boolean")return o.checked;if(p.type==="multiselect")return Array.from(o.selectedOptions).map((x)=>x.value);return o.value}function xT(p,o,b,x){let _=h("bp-form-field");_.dataset.fieldKey=o.key;let c=o.title||o.key,f=b[o.key]!==void 0?b[o.key]:o.default;if(o.type==="external"){if(_.append(h("bp-form-label",`${c}（外部内容，无需填写）`)),o.description)_.append(h("bp-form-desc",o.description));if(typeof o.url==="string"&&o.url){let n=document.createElement("a");n.href=o.url,n.target="_blank",n.rel="noreferrer",n.textContent=o.url,n.className="bp-form-link",_.append(n)}return null}let r;if(o.type==="boolean"){let n=document.createElement("label");n.className="bp-form-check";let O=document.createElement("input");if(O.type="checkbox",O.checked=f===!0,n.append(O,$("",c)),_.append(n),o.description)_.append(h("bp-form-desc",o.description));r=O}else{let n=document.createElement("label");if(n.className="bp-form-label",n.textContent=`${c}${o.required?" *":""}`,_.append(n),o.type==="string"&&Array.isArray(o.options)&&o.options.length>0){let O=document.createElement("select");O.className="bp-input";let A=document.createElement("option");A.value="",A.textContent=o.required?"请选择…":"（不填写）",O.append(A);for(let N of o.options){let C=document.createElement("option");if(C.value=String(N.value),C.textContent=N.label||N.value,N.description)C.title=N.description;O.append(C)}let g=typeof f==="string"?f:"";if(O.value=g,O.value!==g)O.value="";r=O}else if(o.type==="multiselect"){let O=document.createElement("select");O.className="bp-input",O.multiple=!0;let A=Array.isArray(o.options)?o.options:[];O.size=Math.min(Math.max(A.length,2),5);let g=new Set(Array.isArray(f)?f.map(String):[]);for(let N of A){let C=document.createElement("option");if(C.value=String(N.value),C.textContent=N.label||N.value,N.description)C.title=N.description;C.selected=g.has(String(N.value)),O.append(C)}r=O}else if(o.type==="number"||o.type==="integer"){let O=document.createElement("input");if(O.type="number",O.className="bp-input",O.step=o.type==="integer"?"1":"any",typeof o.minimum==="number")O.min=String(o.minimum);if(typeof o.maximum==="number")O.max=String(o.maximum);O.value=typeof f==="number"||typeof f==="string"?String(f):"",r=O}else{let O=document.createElement("input");if(O.type=o.format==="email"?"email":o.format==="uri"?"url":o.format==="date"?"date":o.format==="date-time"?"datetime-local":"text",O.className="bp-input",o.placeholder)O.placeholder=o.placeholder;if(typeof o.minLength==="number")O.minLength=o.minLength;if(typeof o.maxLength==="number")O.maxLength=o.maxLength;O.value=typeof f==="string"?f:"",r=O}if(_.append(r),o.description)_.append(h("bp-form-desc",o.description))}let T;T={field:o,wrap:_,read:()=>bT(o,r)};let k=()=>{let n=hc.get(p)??{};n[o.key]=T.read(),hc.set(p,n);let O={};for(let A of x)O[A.field.key]=A.read();O[o.key]=T.read();for(let A of x)A.wrap.hidden=!hr(A.field,O)};return r.addEventListener("input",k),r.addEventListener("change",k),x.push(T),T}function _T(p){let o={},b=ca(p);for(let x of p){let _=x.field;if(!hr(_,b))continue;let c=_.title||_.key,f=b[_.key];if(_.type==="string"){let r=typeof f==="string"?f:f===void 0||f===null?"":String(f);if(r===""){if(_.required)return{answer:o,error:`请填写「${c}」`};continue}o[_.key]=r}else if(_.type==="number"||_.type==="integer"){let r=typeof f==="string"?f.trim():f===void 0||f===null?"":String(f);if(r===""){if(_.required)return{answer:o,error:`请填写「${c}」`};continue}let T=Number(r);if(!Number.isFinite(T))return{answer:o,error:`「${c}」必须是数字`};if(_.type==="integer"&&!Number.isInteger(T))return{answer:o,error:`「${c}」必须是整数`};o[_.key]=T}else if(_.type==="boolean")o[_.key]=f===!0;else if(_.type==="multiselect"){let r=Array.isArray(f)?f.map(String):[];if(r.length===0){if(_.required)return{answer:o,error:`请至少选择一项「${c}」`};continue}o[_.key]=r}else if(typeof f==="string"&&f!=="")o[_.key]=f;else if(_.required)return{answer:o,error:`请填写「${c}」`}}return{answer:o}}function fa(p,o){let b=p.form??{id:p.id,title:p.title??"",fields:[]},x=b.title||p.title||p.id,_=h("bp-pending-card");_.dataset.pendingKind="form",_.dataset.pendingId=p.id;let c=h("bp-pending-head");c.append($("bp-pending-kind","表单"),$("bp-pending-action",x)),_.append(c);let f=xa(o,p.id),r=hc.get(f)??{},T=[],k=h("bp-form-fields"),n=Array.isArray(b.fields)?b.fields:[];for(let C of n){if(!C||typeof C.key!=="string"||C.hidden)continue;let M=xT(f,C,r,T);if(M)k.append(M.wrap)}if(T.length===0)k.append(h("bp-form-desc","这个表单没有可填写的字段，可直接提交。"));let O=ca(T);for(let C of T)C.wrap.hidden=!hr(C.field,O);_.append(k);let A=h("bp-pending-actions"),g=X("提交","bp-btn bp-btn-primary bp-sm");g.addEventListener("click",()=>{let C=_T(T);if(C.error){let M=`表单「${x}」：${C.error}`;if(o&&!dp.hidden)lp(M);else z(M,"error");return}tx(p,{body:{answer:C.answer}},{nodeId:o})});let N=X("取消表单","bp-btn bp-sm");return N.addEventListener("click",()=>void tx(p,{cancel:!0},{nodeId:o})),A.append(g,N),_.append(A),_}function Th(p,o,b){for(let x of[zo,_0]){if(!x)continue;for(let _ of x.querySelectorAll(".bp-pending-card")){if(_.dataset.pendingKind!==p||_.dataset.pendingId!==o)continue;for(let c of _.querySelectorAll("button, input, select"))c.disabled=b;_.classList.toggle("bp-pending-busy",b)}}}async function tx(p,o,b={}){let x=b.nodeId!==void 0?b.nodeId:L;if(!x)return;let _=`reply:${p.kind}:${p.id}`;if(w.has(_))return;w.add(_),Th(p.kind,p.id,!0);let c={kind:p.kind,id:p.id,...o};try{let f=await H("POST",`/nodes/${encodeURIComponent(x)}/reply`,c);if(f.status>=200&&f.status<300){if(L===x){if(Ho=Ho.filter((T)=>!(T.kind===p.kind&&T.id===p.id)),ba(),S?.nodes.find((T)=>T.id===x))po()}if(!dp.hidden)f0=f0.filter((r)=>!(r.nodeId===x&&r.kind===p.kind&&r.id===p.id)),Tr(),lp(null);hc.delete(xa(x,p.id)),t()}else{let r=`提交失败：${J(f.json??{},f.status)}`;if(!dp.hidden)lp(r);else z(r,"error")}}catch(f){let r=`提交失败：${Y(f)}`;if(!dp.hidden)lp(r);else z(r,"error")}finally{w.delete(_),Th(p.kind,p.id,!1),v()}}function ra(p){return p.status==="running"||p.status==="waiting"||(p.pendingCount??0)>0}function ar(){if(r0=null,O0=null,nc="",d_=null,Kp)Kp.hidden=!0,Kp.scrollTop=0;if(so)so.replaceChildren();if(jo)jo.textContent="",jo.classList.remove("bp-placeholder-text");if(A0)A0.textContent="";if(Ko)Ko.hidden=!0}function ka(){if(r0=null,O0=null,nc="",Kp)Kp.hidden=!0;if(so)so.replaceChildren();if(jo)jo.textContent="",jo.classList.remove("bp-placeholder-text");if(A0)A0.textContent="";if(Ko)Ko.hidden=!0}async function cT(){if(!oc||v1)return;let p=L;if(!p)return;let o=S?.nodes.find((b)=>b.id===p);if(!o||!ra(o)){if(r0||O0)ka();return}v1=!0;try{let b;try{b=await H("GET",`/nodes/${encodeURIComponent(p)}/live`)}catch{return}if(L!==p)return;if(b.status>=200&&b.status<300&&b.json&&typeof b.json==="object"){if(r0=b.json,O0=p,fT(),r0.status==="idle"&&o.status!=="idle")t()}}finally{v1=!1}}function fT(){let p=r0,o=O0;if(!p||!o||L!==o)return;let b=p.current??{text:"",reasoning:"",tools:[]},x=Array.isArray(b.tools)?b.tools:[],_=typeof b.text==="string"?b.text:"",c=typeof b.reasoning==="string"?b.reasoning:"",f=typeof p.status==="string"?p.status:"";Kp.hidden=!1,Kf.textContent=f==="waiting"?"实时输出（等待批准/答复）":"实时输出";let r=JSON.stringify([o,f,_,c,x.map((n)=>[n.name,n.state,n.detail??""])]);if(r===nc)return;let T=Kp.scrollHeight-Kp.scrollTop-Kp.clientHeight<48;nc=r,so.hidden=x.length===0,so.replaceChildren();for(let n of x){let O=h("bp-liveout-tool");O.dataset.state=n.state;let A=n.name||"tool";O.textContent=`[tool] ${A} ${n.state}${n.detail?" · "+n.detail:""}`,O.title=O.textContent,so.append(O)}Ko.hidden=c==="",A0.textContent=c;let k=!_&&x.length===0&&!c;if(jo.textContent=k?"等待模型输出…":_,jo.classList.toggle("bp-placeholder-text",k),T)Kp.scrollTop=Kp.scrollHeight}async function Fc(p){let o;try{o=await H("GET",`/nodes/${encodeURIComponent(p)}/messages`)}catch(b){lx(`服务不可用：${Y(b)}`);return}if(L!==p)return;if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.messages))ih(p,o.json.messages);else if(o.status===400&&o.json?.error==="no-session")ih(p,[]);else if(o.status!==404)z(`读取消息失败：${J(o.json??{},o.status)}`,"error")}function ih(p,o){let b=JSON.stringify(o),x=cc===p;if(x&&b===_c)return;let _=!x||_o.scrollHeight-_o.scrollTop-_o.clientHeight<48;if(_c=b,cc=p,_o.replaceChildren(),o.length===0){_o.append(h("bp-msg-empty","还没有消息。点击「运行」让节点开始工作，或在下方发送消息。"));return}for(let c of o)_o.append(rT(c));if(_)_o.scrollTop=_o.scrollHeight}function rT(p){let o=p.role==="user"||p.role==="assistant"?p.role:"other",b=h(`bp-msg bp-msg-${o}`),x=h("bp-bubble"),_=typeof p.text==="string"?p.text:"",c=Array.isArray(p.tools)?p.tools:[];if(_)x.append(h("bp-msg-text",_));for(let f of c)x.append(h("bp-tool",`[tool] ${f}`));if(!_&&c.length===0)x.append(h("bp-tool","…"));return b.append(x),b}async function Mx(p,o){let b=`${o}:${p}`;if(w.has(b))return;w.add(b),v();let x=S?.nodes.find((r)=>r.id===p),_=o==="run"&&x?.status==="error",c=o==="stop"?"stop":"start",f=o==="stop"?"停止":_?"重试":"启动";try{let r=await H("POST",`/nodes/${encodeURIComponent(p)}/${c}`);if(!(r.status>=200&&r.status<300))z(`${f}失败：${J(r.json??{},r.status)}`,"error")}catch(r){z(`${f}失败：${Y(r)}`,"error")}finally{w.delete(b),v(),t()}}async function Oh(p){if(w.has("start-all")||w.has("stop-all"))return;w.add(p),v();let o=p==="start-all"?"全部启动":"全部停止";try{let b=await H("POST",`/${p}`);if(b.status>=200&&b.status<300){let _=((b.json??{}).results??[]).filter((c)=>!c.ok);if(_.length>0){let c=_[0],f=`${c.title??c.id}：${c.error??"失败"}${c.detail?" — "+c.detail:""}`;z(`${o}：${_.length} 个节点失败（${f}）`,"warn",8000)}}else z(`${o}失败：${J(b.json??{},b.status)}`,"error")}catch(b){z(`${o}失败：${Y(b)}`,"error")}finally{w.delete(p),v(),t()}}async function kT(){if(w.has("layout"))return;let o=h_().filter((x)=>{if(m0.has(x.id))return!0;let _=x.position;return!!_&&Number.isFinite(_.x)&&Number.isFinite(_.y)});if(o.length===0){if(m0.clear(),xc="",S)Np(S);Mc(),z("所有节点已经在自动横排布局","ok",2500);return}w.add("layout"),v();let b=0;try{for(let x of o)try{let _=await H("PATCH",`/nodes/${encodeURIComponent(x.id)}`,{position:null});if(_.status>=200&&_.status<300)m0.delete(x.id);else b+=1}catch{b+=1}}finally{if(w.delete("layout"),xc="",v(),b>0)z(`横排：${b} 个节点的位置没能重置（保留原位置）`,"error",6000);else z("已清除手动位置，恢复自动横排布局","ok",3000);await t(),window.setTimeout(()=>Mc(),30)}}async function gh(){let p=L;if(!p)return;let o=ko.value.trim();if(!o){ko.focus();return}if(w.has("say"))return;w.add("say"),v();try{let b=await H("POST",`/nodes/${encodeURIComponent(p)}/say`,{text:o});if(b.status>=200&&b.status<300){if(L===p)ko.value="";await Fc(p),t()}else z(`发送失败：${J(b.json??{},b.status)}`,"error")}catch(b){z(`发送失败：${Y(b)}`,"error")}finally{w.delete("say"),v()}}function S0(){if(Ao===null)return;Ao=null,window.clearTimeout(Cf),g0.textContent="删除节点",o0.hidden=!0,a0.checked=!1}function ha(p){return Ao!==null&&Ao.nodeId===p&&Date.now()<Ao.expireAt}function aa(){window.clearTimeout(Cf),Cf=window.setTimeout(()=>{let p=Ao;if(!p||Date.now()<p.expireAt)return;S0()},Bf+50)}function hT(){if(!Ao)return;Ao.expireAt=Date.now()+Bf,aa()}function aT(){let p=L;if(!p)return;if(ha(p)){let o=a0.checked;S0(),na(p,o);return}Ao={nodeId:p,expireAt:Date.now()+Bf},aa(),a0.checked=!1,o0.hidden=!1,g0.textContent="再点一次确认删除"}async function na(p,o){let b=`del:${p}`;if(w.has(b))return;w.add(b),v();try{let x=await H("DELETE",`/nodes/${encodeURIComponent(p)}`,{deleteSession:o});if(x.status>=200&&x.status<300){let _=x.json??{};if(typeof _.sessionDeleteError==="string"&&_.sessionDeleteError)z(`节点已移入回收站，但删除 OpenCode 会话失败：${_.sessionDeleteError}`,"warn",8000);if(L===p)c_();if(t(),!Qo.hidden)T_()}else z(`删除失败：${J(x.json??{},x.status)}`,"error")}catch(x){z(`删除失败：${Y(x)}`,"error")}finally{w.delete(b),v()}}function nr(){if(To=null,Vo=null,Ob)Ob.hidden=!0,Ob.textContent=""}function Zx(){if(!Ob)return;Ob.hidden=!Vo,Ob.textContent=Vo??""}function nT(){let p=L;if(!p)return;let o=S?.nodes.find((b)=>b.id===p);if(!o)return;S0(),To=p,Vo=null,co.value=o.title,$b.value=o.prompt,po(),v(),co.focus()}function rf(){if(To===null)return;To=null,Vo=null,po(),v()}async function kf(){let p=To;if(!p)return;let o=`edit:${p}`;if(w.has(o))return;let b=co.value.trim();if(!b){Vo="节点名称不能为空",Zx(),v(),co.focus();return}w.add(o),Vo=null,Zx(),v();try{let x=await H("PATCH",`/nodes/${encodeURIComponent(p)}`,{title:b,prompt:$b.value.trim()}),_=x.json?.node;if(x.status>=200&&x.status<300&&_&&_.id===p){if(To===p)To=null,Vo=null;if(S){let c=S.nodes.map((f)=>f.id===p?{...f,title:_.title,prompt:_.prompt}:f);Np({...S,nodes:c})}t()}else if(To===p)Vo=`保存失败：${J(x.json??{},x.status)}`,Zx()}catch(x){if(To===p)Vo=`保存失败：${Y(x)}`,Zx()}finally{w.delete(o),v()}}function Ta(){if(!k0)return;lf(k0,`回收站 (${vf})`),k0.title="打开回收站"}function TT(p){if(typeof p!=="number"||!Number.isFinite(p))return"";let o=new Date(p),b=(x)=>String(x).padStart(2,"0");return`${o.getFullYear()}-${b(o.getMonth()+1)}-${b(o.getDate())} ${b(o.getHours())}:${b(o.getMinutes())}:${b(o.getSeconds())}`}function iT(){Qo.hidden=!1,Kb(),T_()}function hf(){Qo.hidden=!0}async function T_(){let p;try{p=await H("GET","/trash")}catch(o){z(`读取回收站失败：${Y(o)}`,"error");return}if(!(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.items))){z(`读取回收站失败：${J(p.json??{},p.status)}`,"error");return}j0=p.json.items,vf=j0.length,Ta(),Kb()}function Kb(){if(!F0)return;if(F0.replaceChildren(),j0.length===0)F0.append(h("bp-trash-empty","回收站是空的"));else for(let p of j0)F0.append(OT(p));Xc.disabled=tp||j0.length===0,e0.disabled=tp}function OT(p){let o=h("bp-trash-item");o.dataset.trashId=p.id;let b=h("bp-trash-item-head"),x=$("bp-trash-item-title",p.title);x.title=p.title,b.append(x);let _=h("bp-trash-item-meta"),c=$("",`删除时间：${TT(p.deletedAt)}`);c.title=String(p.deletedAt);let f=$("",p.sessionId?"已绑定 OpenCode 会话":"未绑定会话");if(p.sessionId)f.title=p.sessionId;_.append(c,f);let r=h("bp-trash-item-actions"),T=X("恢复","bp-btn bp-btn-primary bp-sm");T.disabled=tp,T.addEventListener("click",()=>void gT(p.id));let k=X("彻底删除","bp-btn bp-btn-danger bp-sm");return k.disabled=tp,k.addEventListener("click",()=>void AT(p.id)),r.append(T,k),o.append(b,_,r),o}async function gT(p){if(tp)return;tp=!0,Kb();try{let o=await H("POST",`/trash/${encodeURIComponent(p)}/restore`);if(o.status>=200&&o.status<300)await T_(),t();else z(`恢复失败：${J(o.json??{},o.status)}`,"error")}catch(o){z(`恢复失败：${Y(o)}`,"error")}finally{tp=!1,Kb()}}async function AT(p){if(tp)return;let o=e0.checked;tp=!0,Kb();try{let b=await H("DELETE",`/trash/${encodeURIComponent(p)}`,{deleteSession:o});if(b.status>=200&&b.status<300){let x=b.json??{};if(typeof x.sessionDeleteError==="string"&&x.sessionDeleteError)z(`节点已彻底删除，但删除 OpenCode 会话失败：${x.sessionDeleteError}`,"warn",8000);await T_(),t()}else z(`彻底删除失败：${J(b.json??{},b.status)}`,"error")}catch(b){z(`彻底删除失败：${Y(b)}`,"error")}finally{tp=!1,Kb()}}async function UT(){if(tp||j0.length===0)return;let p=e0.checked;tp=!0,Kb();try{let o=await H("POST","/trash/empty",{deleteSession:p});if(o.status>=200&&o.status<300){let b=o.json??{},x=Array.isArray(b.sessionDeleteErrors)?b.sessionDeleteErrors.length:0;if(x>0)z(`回收站已清空：移除 ${b.removed??0} 个节点，删除 ${b.sessionsDeleted??0} 个会话，${x} 个会话删除失败`,"warn",8000);await T_(),t()}else z(`清空回收站失败：${J(o.json??{},o.status)}`,"error")}catch(o){z(`清空回收站失败：${Y(o)}`,"error")}finally{tp=!1,Kb()}}function wT(){if(!T0)return;lf(T0,`收件箱 (${zh+Mh})`),T0.title="打开收件箱（待处理的权限/表单与节点收件）"}function lp(p){if(!px)return;px.textContent=p??"",px.hidden=!p}function Yf(){lp(null),dp.hidden=!1,Tr(),Zc(),ia()}function af(){dp.hidden=!0,lp(null)}async function ia(){if(q1)return;q1=!0;try{let[p,o]=await Promise.allSettled([H("GET","/inbox"),H("GET","/receipts")]),b=!dp.hidden,x=!1;if(p.status==="rejected"){if(b)lp(`读取收件箱失败：${Y(p.reason)}`)}else{let _=p.value;if(_.status>=200&&_.status<300&&_.json&&Array.isArray(_.json.items))f0=_.json.items,Tr(),x=!0;else if(b)lp(`读取收件箱失败：${J(_.json??{},_.status)}`)}if(o.status==="rejected"){if(b)lp(`读取节点收件失败：${Y(o.reason)}`)}else{let _=o.value;if(_.status>=200&&_.status<300&&_.json&&Array.isArray(_.json.receipts))Jo=_.json.receipts,Zc(),ir();else if(x&&b)lp(`读取节点收件失败：${J(_.json??{},_.status)}`)}i_()}finally{q1=!1}}function ST(){try{let p=sessionStorage.getItem(uh);if(!p)return;let o=JSON.parse(p);if(Array.isArray(o)){for(let b of o)if(typeof b==="string"&&b)bc.add(b)}}catch{}}function RT(){try{sessionStorage.setItem(uh,JSON.stringify([...bc]))}catch{}}function GT(){let p=[];for(let o of Jo)p.push({key:`r:${o.id}`,label:ga(o),receipt:o});for(let o of f0){let b=typeof o.nodeNumber==="number"&&o.nodeNumber>0?`N${o.nodeNumber}`:"",x=o.nodeTitle||o.nodeId,_=o.kind==="permission"?"待批准":o.kind==="form"?"待填表":"";p.push({key:`p:${o.nodeId}:${o.kind}:${o.id}`,label:`${b?`${b} `:""}${x}${_?` · ${_}`:""}`,entry:o})}return p}function ET(p){let o=p.receipt?.nodeId??p.entry?.nodeId??"";if(!o)return;let b=S?.nodes.find((_)=>_.id===o);if(!b){z("这条提醒对应的节点不存在或已删除","warn",4000);return}let x=b.directory??vo;if(bp&&bp!==x){if(bp=x,jf="",qp="",S)Np(S)}if(Vc(o),(b.pendingCount??0)>0)oa(o)}function Oa(){if(!kb||!mo)return;let p=mo.querySelector(".bp-float-top");if(!p)return;kb.style.top=`${p.offsetTop+p.offsetHeight+10}px`}function i_(){if(!kb)return;Oa();let p=GT(),o=p.filter((_)=>!bc.has(_.key)),b=JSON.stringify([o.map((_)=>[_.key,_.label]),p.map((_)=>_.key)]);if(b===tk)return;if(tk=b,o.length===0){kb.hidden=!0,qx.replaceChildren();return}kb.hidden=!1;let x=o.filter((_)=>_.receipt&&_.receipt.kind==="confirm").length;Nf.textContent=`待你 ${o.length}`,Tc.textContent=`待确认 ${x}`,Tc.hidden=x===0,qx.replaceChildren();for(let _ of o){let c=h("bp-rail-row");c.dataset.railKey=_.key;let f=$("bp-rail-box");f.setAttribute("aria-hidden","true");let r=X("","bp-rail-main"),T=$("bp-rail-label",_.label);T.title=_.label,r.append(T,$("bp-rail-arrow","→")),r.title=`打开 ${_.label}`,r.addEventListener("click",()=>ET(_));let k=X("×","bp-rail-x");k.title="忽略这条提醒（收件箱里仍在）",k.setAttribute("aria-label",`忽略提醒 ${_.label}`),k.addEventListener("click",(n)=>{n.stopPropagation(),bc.add(_.key),RT(),i_()}),c.append(f,r,k),qx.append(c)}}function Tr(){if(!_0)return;let p=JSON.stringify(f0);if(p===ph)return;if(ph=p,_0.replaceChildren(),f0.length===0){_0.append(h("bp-inbox-empty","收件箱是空的"));return}for(let o of f0)_0.append(CT(o))}function CT(p){let o=h("bp-inbox-item");o.dataset.inboxNodeId=p.nodeId;let b=h("bp-inbox-item-head"),x=$("bp-inbox-item-title",p.nodeTitle||p.nodeId);return x.title=p.nodeTitle||p.nodeId,b.append(x),o.append(b),o.append(p.kind==="permission"?_a(p,p.nodeId):fa(p,p.nodeId)),o}function ga(p){let o=p.numberLabel??(typeof p.nodeNumber==="number"&&p.nodeNumber>0?`N${p.nodeNumber}`:""),b=p.nodeTitle?`「${p.nodeTitle}」`:"";return`${o}${b}`.trim()||p.nodeId}function Zc(){if(!Z0)return;let p=JSON.stringify(Jo);if(p===oh)return;if(oh=p,Nc)Nc.textContent=`节点收件（${Jo.length}）`;if(Z0.replaceChildren(),Jo.length===0){Z0.append(h("bp-inbox-empty","没有待收件的节点消息"));return}for(let o of Jo)Z0.append(Aa(o))}function Aa(p,o=lp){let b=h("bp-receipt-item");b.dataset.receiptId=p.id,b.dataset.kind=p.kind;let x=h("bp-inbox-item-head"),_=ga(p),c=$("bp-receipt-tag",p.kind==="answer"?"答":"定");c.title=p.kind==="answer"?"它在问你，等你回复":"它在等你知晓/确认";let f=$("bp-inbox-item-title",_);f.title=_,x.append(c,f);let r=h("bp-receipt-text",p.text||"（没有文本）");if(p.kind==="answer")r.classList.add("bp-receipt-question");r.title=p.text||"",b.append(x,r);let T=w.has(`receipt:${p.id}`);if(p.kind==="answer"){let k=h("bp-receipt-actions"),n=document.createElement("textarea");n.className="bp-textarea bp-receipt-input",n.rows=1,n.placeholder="回复它…（Ctrl+Enter 发送）",n.setAttribute("aria-label",`回复 ${_}`),n.value=Z_.get(p.id)??"";let O=X("回复","bp-btn bp-btn-primary bp-sm"),A=()=>{O.disabled=!n.value.trim()||w.has(`receipt:${p.id}`)};n.addEventListener("input",()=>{Z_.set(p.id,n.value),A()});let g=()=>{if(O.disabled)return;$T(p,n,O,o)};O.addEventListener("click",g),n.addEventListener("keydown",(C)=>{if(C.key==="Enter"&&(C.ctrlKey||C.metaKey))C.preventDefault(),g()});let N=h("bp-receipt-quick");for(let C of Kn){let M=X(C,"bp-btn bp-sm bp-receipt-quick-btn");M.title=`把「${C}」填入回复框，可修改后再点「回复」`,M.addEventListener("click",()=>{n.value=C,Z_.set(p.id,C),n.focus();let K=n.value.length;try{n.setSelectionRange(K,K)}catch{}A()}),N.append(M)}A(),k.append(n,O),b.append(N,k)}else{let k=h("bp-receipt-actions"),n=X("知道了","bp-btn bp-sm");n.title="看过即完成（待确认收件）",n.disabled=T,n.addEventListener("click",()=>void XT(p,n,o)),k.append(n),b.append(k)}return b}function Ua(p){Jo=Jo.filter((o)=>o.id!==p),Z_.delete(p),Zc(),ir(),i_()}async function $T(p,o,b,x=lp){let _=o.value.trim();if(!_)return;let c=`receipt:${p.id}`;if(w.has(c))return;w.add(c),b.disabled=!0;try{let f=await H("POST",`/nodes/${encodeURIComponent(p.nodeId)}/receipts/reply`,{text:_});if(f.status>=200&&f.status<300)Ua(p.id),x(null),t();else x(`回复失败：${J(f.json??{},f.status)}`),b.disabled=!1}catch(f){x(`回复失败：${Y(f)}`),b.disabled=!1}finally{w.delete(c)}}async function XT(p,o,b=lp){let x=`receipt:${p.id}`;if(w.has(x))return;w.add(x),o.disabled=!0;try{let _=await H("POST",`/nodes/${encodeURIComponent(p.nodeId)}/receipts/ack`);if(_.status>=200&&_.status<300)Ua(p.id),b(null),t();else b(`确认失败：${J(_.json??{},_.status)}`),o.disabled=!1}catch(_){b(`确认失败：${Y(_)}`),o.disabled=!1}finally{w.delete(x)}}function nf(p){if(Wh=p,!t0)return;t0.textContent=p??"",t0.hidden=!p}function wa(p){if(!b0)return;let o=Jo.filter((x)=>x.nodeId===p.id),b=JSON.stringify([p.id,o]);if(b!==$f){$f=b,nf(null),b0.hidden=o.length===0,Lf.textContent=o.length===1?o[0].kind==="answer"?"待它回话（1）":"待确认 / 待处理（1）":`待它回话 / 待处理（${o.length}）`,Ec.replaceChildren();for(let x of o)Ec.append(Aa(x,nf))}else b0.hidden=o.length===0;if(o.length===0)nf(null)}function ir(){if(!L)return;let p=S?.nodes.find((o)=>o.id===L);if(p)wa(p)}async function Sa(){if(s1)return;s1=!0;try{let p=await H("GET","/receipts");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.receipts))Jo=p.json.receipts,Zc(),ir(),i_()}catch{}finally{s1=!1}}function Or(p){return p.label??`F${p.number}`}function Ra(){if(!i0)return;lf(i0,`方案 (${Pb.length})`),i0.title="打开待确认方案（提案节点提出的新建 / 修改 / 删除）"}function Ab(p){if(!ox)return;ox.textContent=p??"",ox.hidden=!p}function Ah(){Ab(null),yp.hidden=!1,wo(),Yc(!0)}function Tf(){yp.hidden=!0,Ab(null)}async function Yc(p=!1){if(j1)return;j1=!0;try{let o=await H("GET","/proposals");if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.proposals))Ga(o.json.proposals);else if(!yp.hidden)Ab(`读取方案失败：${J(o.json??{},o.status)}`)}catch(o){if(!yp.hidden)Ab(`读取方案失败：${Y(o)}`)}finally{j1=!1}}function Ga(p){let o=new Set(p.map((x)=>x.id));for(let x of[...Ub.keys()])if(!o.has(x))Ub.delete(x);let b=JSON.stringify(p);if(b===ac)return;if(ac=b,Pb=p,Ra(),yp&&!yp.hidden)wo();if(S)or(h_())}function wo(){if(!Y0)return;if(Y0.replaceChildren(),Pb.length===0){Y0.append(h("bp-inbox-empty","没有待确认的方案"));return}for(let p of Pb)Y0.append(uT(p))}function Uh(p,o){if(!o)return"";let b=p.items.find((c)=>c.key===o);if(b)return`${b.kind==="new"?"方案项":"节点"} ${b.key}${b.name?`「${b.name}」`:""}`;let x=pr(o),_=x!==null?(S?.nodes??[]).find((c)=>c.number===x):void 0;return _?`${_.numberLabel??`N${_.number??0}`}「${_.title}」`:o}function wh(p){return`${p.numberLabel??(p.nodeNumber!==void 0?`N${p.nodeNumber}`:"")}「${p.name??p.targetTitle??""}」`.trim()}function NT(p){let o=h("bp-proposal-items");for(let b of p.items??[]){let x=h("bp-proposal-item");x.dataset.kind=b.kind;let _=h("bp-proposal-item-main");if(b.kind==="new"){let c=b.after?` · 接在 ${Uh(p,b.after)}`:" · 接在提案节点下";_.append($("bp-proposal-kind","新建"),$("bp-proposal-item-name",wh(b)),$("bp-agent-badge",`[${b.type??Gp}]`)),x.append(_,h("bp-proposal-item-sub",`${(b.description??"").trim()||"（无描述）"}${c}`))}else if(b.kind==="edit"){let c=b.targetTitle??b.name??"",f=b.after?` · 改接在 ${Uh(p,b.after)}`:"";_.append($("bp-proposal-kind","修改"),$("bp-proposal-item-name",`${b.numberLabel??""}「${c}」 →「${b.name??""}」`),$("bp-agent-badge",`[${b.type??Gp}]`)),x.append(_,h("bp-proposal-item-sub",`${(b.description??"").trim()||"（无描述）"}${f}`))}else _.append($("bp-proposal-kind","删除"),$("bp-proposal-item-name",wh({...b,name:b.targetTitle??b.name}))),x.append(_);o.append(x)}return o}function uT(p){let o=h("bp-proposal-card");o.dataset.proposalId=p.id;let b=h("bp-proposal-head"),x=p.proposerNumber!==void 0?`N${p.proposerNumber}「${p.proposerTitle??""}」`:p.proposerTitle??p.proposerNodeId,_=h("bp-proposal-title",`方案 ${Or(p)} · 由 ${x} 提出`);_.title=_.textContent??"",b.append(_),o.append(b);let c=Ub.get(p.id);if(c){if(o.append(VT(p,c)),c.error)o.append(h("bp-proposal-error",c.error));return o}let f=h("bp-proposal-actions"),r=w.has(`proposal:${p.id}`),T=X("编辑","bp-btn bp-sm");T.disabled=r,T.title="改名字/简介/类型/接在谁后面，撤掉某项，或添加新节点",T.addEventListener("click",()=>zT(p));let k=X("确认","bp-btn bp-btn-primary bp-sm");k.disabled=r,k.addEventListener("click",()=>void Rh(p,"confirm"));let n=X("拒绝","bp-btn bp-btn-danger bp-sm");return n.disabled=r,n.addEventListener("click",()=>void Rh(p,"reject")),f.append(T,k,n),o.append(f),o.append(NT(p)),o}function zT(p){let o={items:(p.items??[]).map((b)=>({key:b.key,kind:b.kind,...b.nodeId?{nodeId:b.nodeId}:{},...b.nodeNumber!==void 0?{nodeNumber:b.nodeNumber}:{},name:b.kind==="delete"?b.targetTitle??b.name??"":b.name??"",type:b.type??"",description:b.description??"",after:b.after??""})),error:null,busy:!1};Ub.set(p.id,o),Ab(null),wo()}function MT(p){Ub.delete(p),Ab(null),wo()}function WT(p){let o=new Set(p.map((b)=>b.key));for(let b=1;;b+=1){let x=`n${b}`;if(!o.has(x))return x}}function IT(p){let o=Ub.get(p);if(!o||o.busy)return;let b=Array.isArray(s)&&s.length>0?s[0].id:Gp;o.items.push({key:WT(o.items),kind:"new",name:"",type:b,description:"",after:""}),o.error=null,wo()}function Sh(p,o){let b=Ub.get(p);if(!b||b.busy)return;let[x]=b.items.splice(o,1);if(x&&x.kind==="new"){for(let _ of b.items)if(_.after===x.key)_.after=""}b.error=null,wo()}function VT(p,o){let b=h("bp-proposal-editor"),x=o.items,_=x.filter((g)=>g.kind==="new").map((g)=>g.key),c=(S?.nodes??[]).filter((g)=>!p.directory||(g.directory??vo)===p.directory),f=o.items.length!==(p.items??[]).length,r=h("bp-proposal-editor-head");r.append(h("bp-proposal-hint","可改名字、简介、类型、接在谁后面；「撤除」删掉这一项；保存后生效（方案仍待确认）。"));let T=h("bp-proposal-actions"),k=X(o.busy?"保存中…":"保存方案","bp-btn bp-btn-primary bp-sm");k.disabled=o.busy,k.addEventListener("click",()=>void PT(p,o));let n=X("取消","bp-btn bp-sm");if(n.disabled=o.busy,n.addEventListener("click",()=>MT(p.id)),T.append(k,n),r.append(T),b.append(r),x.length===0)b.append(h("bp-inbox-empty","方案里没有项了，添加一个或取消编辑"));x.forEach((g,N)=>{let C=h("bp-proposal-edit-item");C.dataset.kind=g.kind;let M=h("bp-proposal-item-main"),K=g.kind==="new"?"新建":g.kind==="edit"?"修改":"删除";if(M.append($("bp-proposal-kind",K)),g.kind==="delete"){M.append($("bp-proposal-item-name",`${g.nodeNumber!==void 0?`N${g.nodeNumber} `:""}「${g.name}」`));let Z=X("撤除","bp-btn bp-btn-danger bp-sm");Z.disabled=o.busy,Z.addEventListener("click",()=>Sh(p.id,N)),M.append(Z),C.append(M),b.append(C);return}if(g.kind==="edit"&&g.nodeNumber!==void 0)M.append($("bp-proposal-item-name",`N${g.nodeNumber}`));else if(g.kind==="new"&&g.key)M.append($("bp-proposal-item-key",`方案项 ${g.key}`));let B=X("撤除","bp-btn bp-btn-danger bp-sm");B.disabled=o.busy,B.title="从方案里撤掉这一项",B.addEventListener("click",()=>Sh(p.id,N)),M.append(B),C.append(M);let y=h("bp-proposal-edit-grid"),F=document.createElement("input");F.type="text",F.className="bp-input",F.placeholder="名字",F.value=g.name,F.disabled=o.busy,F.setAttribute("aria-label","名字"),F.addEventListener("input",()=>{g.name=F.value}),y.append(fp("名字",F));let d=document.createElement("select");d.className="bp-input",d.disabled=o.busy,d.setAttribute("aria-label","类型");let Ep=[...Array.isArray(s)?s:[]];if(g.type&&!Ep.some((Z)=>Z.id===g.type))Ep.unshift({id:g.type,name:g.type});if(Ep.length===0)Ep.push({id:g.type||Gp,name:g.type||Gp});for(let Z of Ep){let q=document.createElement("option");q.value=Z.id,q.textContent=n_(Z),d.append(q)}d.value=g.type||Ep[0].id,g.type=d.value,d.addEventListener("change",()=>{g.type=d.value}),y.append(fp("类型",d));let np=document.createElement("input");np.type="text",np.className="bp-input",np.placeholder="简介（不超过 25 字）",np.value=g.description,np.disabled=o.busy,np.setAttribute("aria-label","简介"),np.addEventListener("input",()=>{g.description=np.value}),y.append(fp("简介",np));let pp=document.createElement("select");pp.className="bp-input",pp.disabled=o.busy,pp.setAttribute("aria-label","接在谁后面");let up=document.createElement("option");up.value="",up.textContent=g.kind==="edit"?"不改父节点":"接在提案节点下（默认）",pp.append(up);for(let Z of _){if(Z===g.key)continue;let q=x.find((G)=>G.key===Z),E=document.createElement("option");E.value=Z,E.textContent=`方案项 ${Z}${q?.name?`「${q.name}」`:""}`,pp.append(E)}for(let Z of c){if(g.kind==="edit"&&Z.id===g.nodeId)continue;let q=Z.numberLabel??(typeof Z.number==="number"?`N${Z.number}`:Z.id),E=document.createElement("option");E.value=q,E.textContent=`${q}「${Z.title}」`,pp.append(E)}if(g.after&&![...pp.options].some((Z)=>Z.value===g.after)){let Z=document.createElement("option");Z.value=g.after;let q=pr(g.after),E=q!==null?c.find((G)=>G.number===q):c.find((G)=>G.id===g.after);Z.textContent=E?`${E.numberLabel??`N${E.number??0}`}「${E.title}」`:g.after,pp.append(Z)}pp.value=g.after,pp.addEventListener("change",()=>{g.after=pp.value}),y.append(fp(g.kind==="edit"?"改接在":"接在",pp)),C.append(y),b.append(C)});let O=X("+ 添加节点项","bp-btn bp-sm");O.disabled=o.busy,O.addEventListener("click",()=>IT(p.id));let A=h("bp-proposal-actions");if(A.append(O),f)A.append($("bp-proposal-dirty","有改动未保存"));return b.append(A),b}function HT(p){return p.items.map((o)=>{let b={key:o.key,kind:o.kind};if(o.nodeId)b.nodeId=o.nodeId;if(o.nodeNumber!==void 0)b.nodeNumber=o.nodeNumber;if(o.kind==="delete")return b;if(b.name=o.name.trim(),b.type=o.type,b.description=o.description.trim(),o.after)b.after=o.after;return b})}async function PT(p,o){if(o.busy)return;o.busy=!0,o.error=null,wo();try{let b=await H("PATCH",`/proposals/${encodeURIComponent(p.id)}`,{items:HT(o)});if(b.status>=200&&b.status<300&&b.json?.ok===!0&&b.json.proposal){Ub.delete(p.id);let x=b.json.proposal;ac="",Ga(Pb.map((_)=>_.id===p.id?x:_)),z(`方案 ${Or(x)} 已保存`,"ok",3000),Yc(!0),t()}else o.busy=!1,o.error=`保存失败：${J(b.json??{},b.status)}`,wo()}catch(b){o.busy=!1,o.error=`保存失败：${Y(b)}`,wo()}}async function Rh(p,o){let b=`proposal:${p.id}`;if(w.has(b))return;w.add(b),Ub.delete(p.id),Ab(null),wo();let x=o==="confirm"?"确认":"拒绝";try{let _=await H("POST",`/proposals/${encodeURIComponent(p.id)}/${o}`);if(_.status>=200&&_.status<300&&_.json?.ok===!0){let c=Array.isArray(_.json.created)?_.json.created.length:0,f=Array.isArray(_.json.updated)?_.json.updated.length:0,r=Array.isArray(_.json.deleted)?_.json.deleted.length:0,T=o==="confirm"?`（新建 ${c} · 修改 ${f} · 删除 ${r}）`:"";if(z(`方案 ${Or(p)} 已${x}${T}`,"ok",5000),Pb=Pb.filter((k)=>k.id!==p.id),ac="",Ra(),!yp.hidden)wo();if(S)or(h_());Yc(!0),wb(!0),t()}else Ab(`${x}失败：${J(_.json??{},_.status)}`)}catch(_){Ab(`${x}失败：${Y(_)}`)}finally{if(w.delete(b),!yp.hidden)wo()}}var k_=20;function Qc(p){let o=p&&typeof p==="object"?p:{},b=o.defaultModel&&typeof o.defaultModel==="object"?o.defaultModel:null,x=Array.isArray(o.templates)?o.templates:[];return{defaultAgent:typeof o.defaultAgent==="string"&&o.defaultAgent?o.defaultAgent:Gp,defaultModel:b&&typeof b.providerID==="string"&&typeof b.id==="string"?{providerID:b.providerID,id:b.id,...b.variant?{variant:b.variant}:{}}:null,templates:x.filter((_)=>_&&typeof _.name==="string"&&typeof _.prompt==="string").map((_)=>({name:_.name,prompt:_.prompt}))}}function dc(p=!1){if(Xx)return Xx;if(Up&&!p)return Promise.resolve();return Xx=(async()=>{try{let o=await H("GET","/settings");if(o.status>=200&&o.status<300&&o.json&&o.json.settings&&typeof o.json.settings==="object")Up=Qc(o.json.settings),qp="",oo()}catch{}finally{Xx=null}})(),Xx}function q0(){if(!_x)return;_x.hidden=!ub,_x.textContent=ub??""}function R0(){if(!go)return;let p=go.querySelectorAll(".bp-template-row").length;uc.disabled=ro||p>=k_,x_.disabled=ro,x_.textContent=ro?"保存中…":"保存",Q0.disabled=ro;for(let o of go.querySelectorAll("input, textarea, button"))o.disabled=ro;go.classList.toggle("bp-pending-busy",ro)}function Ea(p){ho.replaceChildren();let o=Array.isArray(s)?s:null;if(o&&o.length>0){ho.disabled=!1;for(let b of o){let x=document.createElement("option");x.value=b.id,x.textContent=n_(b),x.title=`节点类型（OpenCode agent）：${b.id}`,ho.append(x)}}else ho.disabled=!0;if(!o||!o.some((b)=>b.id===p)){let b=document.createElement("option");b.value=p,b.textContent=Uo!==null&&!o?`${p}（列表加载失败）`:p,ho.append(b)}ho.value=p}function Ca(p){Mp.replaceChildren();let o=document.createElement("option");o.value="",o.textContent="跟随 OpenCode（不设置）",Mp.append(o);let b=Array.isArray(Op)?Op:null;if(b){Mp.disabled=!1;for(let _ of b){let c=document.createElement("option");c.value=kx(_),c.textContent=xr(_),c.title=`${_.providerID}/${_.id}`,Mp.append(c)}}else Mp.disabled=!0,o.textContent=qo!==null?"模型列表加载失败":"加载模型列表中…";let x=p?kx(p):"";if(p&&!Lb(p)){let _=document.createElement("option");if(_.value=x,_.textContent=`${p.providerID} / ${p.id}`,Array.isArray(Op))_.title="这个模型不在当前列表里，新建节点时会回落到 OpenCode 默认模型";Mp.append(_)}if(Mp.value=x,Mp.value!==x)Mp.value="";$a(p?.variant??"")}function $a(p=""){let o=Db(Mp.value),b=Lb(o),x=b&&Array.isArray(b.variants)?b.variants:[];ao.replaceChildren();let _=document.createElement("option");_.value="",_.textContent="默认",ao.append(_);for(let c of x){let f=document.createElement("option");f.value=c.id,f.textContent=c.id,ao.append(f)}if(p&&!x.some((c)=>c.id===p)){let c=document.createElement("option");c.value=p,c.textContent=p,ao.append(c)}ao.value=p,ao.disabled=!o||!b||x.length===0&&!p}function Xa(){let p=Db(Mp.value);if(!p)return null;let o=ao.value||void 0;return o?{...p,variant:o}:p}function Na(){Ea(ho.value||cr()),Ca(Xa())}function ua(p="",o=""){let b=h("bp-template-row"),x=h("bp-template-row-head"),_=document.createElement("input");_.type="text",_.className="bp-input bp-template-name",_.placeholder="模板名称",_.maxLength=80,_.autocomplete="off",_.value=p,_.setAttribute("aria-label","模板名称");let c=X("删除","bp-btn bp-btn-danger bp-sm");c.title="删除这条模板（保存后生效）",c.addEventListener("click",()=>{b.remove(),R0()}),x.append(_,c);let f=document.createElement("textarea");return f.className="bp-textarea bp-template-prompt",f.rows=3,f.placeholder="模板内容：选中后原样填入新节点的「任务描述」，仍可修改",f.value=o,f.setAttribute("aria-label","模板内容"),b.append(x,f),b}function LT(){go.querySelector(".bp-trash-empty")?.remove();let p=ua();go.append(p),R0(),p.querySelector(".bp-template-name")?.focus()}function KT(){let p=Up??{defaultAgent:Gp,defaultModel:null,templates:[]};if(Ea(p.defaultAgent),Ca(p.defaultModel),go.replaceChildren(),p.templates.length===0)go.append(h("bp-trash-empty","还没有模板。点「添加模板」新建一条。"));else for(let o of p.templates)go.append(ua(o.name,o.prompt));R0()}async function za(){if(ub=null,q0(),Bp.hidden=!1,ro=!0,R0(),await dc(!0),ro=!1,Bp.hidden)return;if(!Up){ub="读取设置失败：服务不可用",q0(),R0();return}if(KT(),!cb||qo!==null)a_(!0);if(!Po||Uo!==null)ax(!0)}function Of(){if(ro)return;Bp.hidden=!0}function DT(){let p=[];for(let o of go.querySelectorAll(".bp-template-row")){let b=(o.querySelector(".bp-template-name")?.value??"").trim(),x=o.querySelector(".bp-template-prompt")?.value??"";p.push({name:b,prompt:x})}return{defaultAgent:ho.value||cr(),defaultModel:Xa(),templates:p}}async function JT(){if(ro)return;let p=DT(),o=p.templates.filter((b)=>b.name||b.prompt.trim());if(o.length>k_){ub=`模板最多 ${k_} 条（当前 ${o.length} 条）`,q0();return}ro=!0,ub=null,q0(),R0();try{let b=await H("PATCH","/settings",{defaultAgent:p.defaultAgent,defaultModel:p.defaultModel,templates:o});if(b.status>=200&&b.status<300&&b.json?.settings&&typeof b.json.settings==="object"){Up=Qc(b.json.settings),Bp.hidden=!0,qp="",oo(),z("设置已保存","ok",3000);return}ub=`保存失败：${J(b.json??{},b.status)}`,q0()}catch(b){ub=`保存失败：${Y(b)}`,q0()}finally{ro=!1,R0()}}function yT(){let p=[];for(let b of Array.isArray(So)?So:[])if(b.directory&&!p.includes(b.directory))p.push(b.directory);for(let b of S?.nodes??[]){let x=b.directory??vo;if(x&&!p.includes(x))p.push(x)}let o=no||vo;if(!p.includes(o))p.push(o);if(bp&&!p.includes(bp))p.push(bp);return p}function FT(){let p=yT();Dp.replaceChildren();for(let b of p){let x=document.createElement("option");x.value=b,x.textContent=`${U0(b)} — ${b}`,x.title=b,Dp.append(x)}let o=Dh(p);if(Dp.value=o,Dp.value!==o)Dp.value=p[0]??"";Mb=Dp.value}function Do(p,o="ok"){if(!Xb)return;if(Xb.hidden=!p,Xb.textContent=p??"",p)Xb.dataset.kind=o;else delete Xb.dataset.kind}function hx(p){Dc=p,Dp.disabled=p,Zp.disabled=p,__.disabled=p,d0.disabled=p,__.textContent=p?"保存中…":"保存"}async function Ma(p){Mb=p,p_=null,Zp.value="",Do(null);let o;try{o=await H("GET",`/project-memory?directory=${encodeURIComponent(p)}`)}catch(b){if(Mb===p)Do(`读取失败：${Y(b)}`,"error");return}if(vp.hidden||Mb!==p||p_!==null)return;if(o.status>=200&&o.status<300&&o.json&&typeof o.json.content==="string"){if(Zp.value=o.json.content,o.json.exists!==!0)Do("该项目还没有项目记忆；写好内容后点「保存」即可创建。","ok")}else Do(`读取失败：${J(o.json??{},o.status)}`,"error")}async function ZT(){if(vp.hidden===!1)return;if(vp.hidden=!1,Mb="",FT(),hx(!0),await Ma(Dp.value),!vp.hidden)hx(!1),window.setTimeout(()=>Zp.focus(),0);wb(!0)}async function YT(p){if(!p||p===Mb||Dc)return;hx(!0);try{await Ma(p)}finally{if(!vp.hidden)hx(!1)}}async function QT(){if(Dc)return;let p=Dp.value||Mb;if(!p){Do("没有可保存的项目目录","error");return}let o=Zp.value;hx(!0),Do(null);try{let b=await H("PUT","/project-memory",{directory:p,content:o});if(b.status>=200&&b.status<300&&b.json?.ok===!0)p_=null,Mb=p,Do("已保存（节点下次开场会自动带上）","ok");else Do(`保存失败：${J(b.json??{},b.status)}`,"error")}catch(b){Do(`保存失败：${Y(b)}`,"error")}finally{hx(!1)}}function gf(){if(Dc)return;vp.hidden=!0,p_=null}async function dT(p,o){try{let b=await H("GET",`/project-memory?directory=${encodeURIComponent(p)}`);if(b.status<200||b.status>=300||!b.json||typeof b.json.content!=="string"){z(`节点已创建；项目 brief 读取失败：${J(b.json??{},b.status)}`,"warn",6000);return}if(b.json.exists===!0&&String(b.json.content).trim()!==""){z("节点已创建；该项目已有项目记忆，brief 未覆盖（可在「项目 brief」里编辑）","warn",6000);return}let x=await H("PUT","/project-memory",{directory:p,content:o});if(x.status>=200&&x.status<300&&x.json?.ok===!0)z("节点已创建，项目 brief 已写入","ok",4000);else z(`节点已创建；项目 brief 写入失败：${J(x.json??{},x.status)}`,"warn",6000)}catch(b){z(`节点已创建；项目 brief 写入失败：${Y(b)}`,"warn",6000)}}function Gh(){Yp.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="不使用模板",Yp.append(p);let o=Up?.templates??[];for(let b=0;b<o.length;b+=1){let x=document.createElement("option");x.value=String(b),x.textContent=o[b].name,x.title=o[b].prompt,Yp.append(x)}Yp.disabled=o.length===0,Yp.value=""}function Qf(){let p=Up?.templates?.[Number(Yp.value)];if(!p)return;rb.value=p.prompt}function Eh(p){if(!p)return;if(![...Wp.options].some((o)=>o.value===p)){let o=document.createElement("option");o.value=p,o.textContent=`${U0(p)} — ${p}`,o.title=p,Wp.append(o)}Wp.value=p}function t_(p={}){Wa(),fo.value="",rb.value="",ob.value="",vx.textContent="新建节点",x0.hidden=!0,x0.textContent="",Jh();let o=typeof p.parentId==="string"&&p.parentId?p.parentId:"",b=o?S?.nodes.find((x)=>x.id===o):void 0;if(b){let x=b.directory??vo;Eh(x);let _=`${c0(b)}「${b.title}」`;vx.textContent=`新建节点 · 接在 ${_} 后面`,x0.textContent=`接在 ${_} 后面`,x0.hidden=!1}else if(p.directory)Eh(p.directory);if(qT(),Bo.value=b?b.id:"",Bo.value!==(b?b.id:""))Bo.value="";if(Gh(),Eb=typeof p.templateIndex==="number"&&p.templateIndex>=0?p.templateIndex:null,Eb!==null&&Up?.templates?.[Eb])Yp.value=String(Eb),Qf();if(kh(),ah(),mp.hidden=!1,window.setTimeout(()=>fo.focus(),0),!cb||qo!==null)a_(!0);if(!Po||Uo!==null)ax(!0);if(!Up)dc().then(()=>{if(mp.hidden)return;if(f_===null)ah();if(w0.key===""&&w0.variant==="")kh();if(Yp.value===""){if(Gh(),Eb!==null&&Up?.templates?.[Eb])Yp.value=String(Eb),Qf()}})}function e_(){mp.hidden=!0,Eb=null}function Wa(){n0.hidden=!0,n0.textContent=""}function Af(p){n0.hidden=!1,n0.textContent=p}function qT(){let p=[...S?.nodes??[]].sort((x,_)=>x.createdAt-_.createdAt);Bo.replaceChildren();let o=document.createElement("option");o.value="",o.textContent="无（独立节点）",Bo.append(o);let{placed:b}=ef(p);for(let x of p){let _=document.createElement("option");_.value=x.id;let c=b.get(x.id)?.depth??0;_.textContent=`${"  ".repeat(c)}${c>0?"↳ ":""}${x.title}`,Bo.append(_)}}async function Uf(){if(w.has("create"))return;let p=fo.value.trim();if(!p){Af("请填写节点名称"),fo.focus();return}Wa(),w.add("create"),b_.disabled=!0;try{let o={title:p,prompt:rb.value.trim(),parentId:Bo.value||null,directory:Wp.value||no||vo},b=D2();if(b)o.agent=b;let x=V2();if(x)o.model=x;let _=await H("POST","/nodes",o),c=_.json&&_.json.node&&typeof _.json.node.id==="string"?_.json.node.id:null,f=ob.value.trim();if(_.status>=200&&_.status<300&&c){e_();let r=_.json.node,T=S?.nodes??[],k=T.some((n)=>n.id===c)?T:[...T,{...r,status:r.status??"idle"}];if(Np({nodes:k,liveCount:S?.liveCount??0}),Vc(c),t(),f)dT(String(o.directory??""),f)}else Af(`创建失败：${J(_.json??{},_.status)}`)}catch(o){Af(`创建失败：${Y(o)}`)}finally{w.delete("create"),b_.disabled=!1}}c2();})();
