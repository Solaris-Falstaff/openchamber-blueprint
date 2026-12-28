(()=>{var d="openchamber.sdk",P=1;var g0=`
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
`;function lf(o){let p=o.documentElement;if(p.hasAttribute("data-oc-scrollbar-activity"))return;p.setAttribute("data-oc-scrollbar-activity","");let r=new WeakMap;o.addEventListener("scroll",(b)=>{let n=b.target===o?p:b.target;if(!(n instanceof Element))return;if(!n.hasAttribute("data-oc-scrolling"))n.setAttribute("data-oc-scrolling","");let c=r.get(n);if(c!==void 0)clearTimeout(c);r.set(n,setTimeout(()=>{r.delete(n),n.removeAttribute("data-oc-scrolling")},1000))},{capture:!0,passive:!0})}var _k=`(${lf.toString()})(document);`;var O0=128,S0=65536;var Ic=128;var zc=65536;var Hr=1024;var zn=1024;class C extends Error{code;constructor(o,p){super(p);this.name="HostRequestError",this.code=o}}var To=(o,p=1024)=>{if(!o.trim()||o.length>p)throw new C("HOST_REJECTED",`Identity must contain 1 to ${p} characters.`)};var Df=8000,Jf=192000,Zf=120000;var ik=(o)=>{let p=[],r=0,b=0;return{push:(n)=>{p.push(n),b+=n.length;while(b-r>o&&p.length>1){let c=p.shift();b-=c?.length??0,r=0}},pull:(n)=>{let c=0;while(c<n.length&&p.length>0){let a=p[0],x=Math.min(n.length-c,a.length-r);if(n.set(a.subarray(r,r+x),c),c+=x,r+=x,r>=a.length)p.shift(),b-=a.length,r=0}n.fill(0,c)},clear:()=>{p.length=0,r=0,b=0}}},Qf=({isEnabled:o,envelope:p,nextId:r,send:b,postClose:n})=>{let c=null;return{open:async()=>{if(c)throw new C("HOST_REJECTED","The microphone is already open in this frame.");if(!o())throw new C("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let i=globalThis.AudioContext;if(!(i instanceof Function))throw new C("UNSUPPORTED","This frame has no Web Audio.");let h=new i;if(h.sampleRate<Df||h.sampleRate>Jf)throw h.close().catch(()=>{return}),new C("UNSUPPORTED",`Audio at ${h.sampleRate} Hz is not supported.`);let T=h.state==="suspended"?h.resume().catch(()=>{return}):void 0,O=ik(Math.round(h.sampleRate/4)),S=h.createScriptProcessor(1024,1,1);S.onaudioprocess=(t)=>O.pull(t.outputBuffer.getChannelData(0));let w=h.createMediaStreamDestination();S.connect(w);let R=new Set,$={queue:O,endedListeners:R,release:()=>{S.onaudioprocess=null,S.disconnect(),O.clear();for(let t of w.stream.getTracks())t.stop();h.close().catch(()=>{return})}};c=$;try{let t=await b({...p,type:"microphone-open",id:r(),payload:{sampleRate:h.sampleRate}},Zf);if(!t||!("opened"in t)||t.opened!==!0)throw new C("HOST_REJECTED","Host did not open the microphone.");if(await T,c!==$)throw new C("DISCONNECTED","The microphone closed while it was opening.")}catch(t){if(c===$)c=null;throw $.release(),n(),t}return{stream:w.stream,close:()=>{if(c!==$)return;c=null,$.release(),n()},onEnded:(t)=>{return R.add(t),()=>{R.delete(t)}}}},handleMessage:(i)=>{if(i.type==="microphone-audio"){c?.queue.push(i.payload.samples);return}let h=c;if(!h)return;c=null,h.release();for(let T of h.endedListeners)try{T(i.payload.reason)}catch(O){console.error(O)}},release:()=>{if(!c)return;n(),c.release(),c=null}}};var mf=/^[a-z][a-z0-9-]{0,39}$/;var Ff=(o)=>Object(o)===o&&!Array.isArray(o),E0=(o,p)=>Object.keys(o).every((r)=>p.includes(r)),yf=(o)=>String(o)===o&&o.length>=1&&o.length<=60,Yf=(o)=>String(o)===o&&o.length>=1&&o.length<=80,jf=(o)=>{if(!Array.isArray(o)||o.length>4)return!1;let p=new Set;for(let r of o){if(!Ff(r)||!mf.test(r.id)||!yf(r.label))return!1;if(r.disabled!==void 0&&r.disabled!==!0&&r.disabled!==!1)return!1;if(p.has(r.id))return!1;if(p.add(r.id),r.kind==="button"){if(!E0(r,["kind","id","label","disabled"]))return!1;continue}if(r.kind!=="select"||!E0(r,["kind","id","label","value","options","disabled"]))return!1;if(!Yf(r.value)||!Array.isArray(r.options)||r.options.length<1||r.options.length>16)return!1;let b=new Set;for(let n of r.options){if(!Ff(n)||!E0(n,["value","label"])||!Yf(n.value)||!yf(n.label)||b.has(n.value))return!1;b.add(n.value)}if(!b.has(r.value))return!1}return!0};var dc=60,qf=(o)=>{if(o===null||o===void 0)return{ok:!0,summary:null};if(typeof o!=="string")return{ok:!1,message:`Status summary must be a string of 1 to ${dc} characters, or null.`};let p=o.trim();if(p.length===0)return{ok:!0,summary:null};if(p.length>dc)return{ok:!1,message:`Status summary must be at most ${dc} characters.`};return{ok:!0,summary:p}},Bf=(o,p,r,b)=>({setStatusSummary:(n)=>{let c=b();if(c===void 0)return r("UNSUPPORTED","This host does not support status summaries.");let a=qf(n);if(!a.ok)return r("HOST_REJECTED",a.message);return o({channel:d,v:P,type:"status-summary",id:p(),payload:{summary:a.summary,scope:c}})}});var vf=["{id}","{segment}","{segments+}"];var w2=new Set(vf);var ef=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var G2=new Set(ef);var Pc=20000000,Wc=256;var A0=(o)=>("bytes"in o)?o.bytes.byteLength:o.content.length,o1=(o,p)=>{if(o.path!==p.path||o.readOnly!==p.readOnly)return!1;if(o.encoding==="text"||p.encoding==="text")return o.encoding==="text"&&p.encoding==="text"&&o.content===p.content;if(o.bytes.byteLength!==p.bytes.byteLength)return!1;for(let r=0;r<o.bytes.byteLength;r+=1)if(o.bytes[r]!==p.bytes[r])return!1;return!0};var r1=128,b1=256,n1=86400000,p1=(o,p)=>String(o)===o&&o.length>0&&o.length<=p,w0=(o)=>o!==null&&o!==void 0&&Object(o)===o&&p1(o.providerID,r1)&&p1(o.modelID,b1),uk=(o)=>Boolean(o&&"model"in o&&(o.model===null||w0(o.model))),c1=(o,p,r,b)=>({pickModel:async(n={})=>{if(!b())return r("UNSUPPORTED","This OpenChamber cannot show its model picker to extensions.");let c=n.current;if(c!==void 0&&!w0(c))return r("HOST_REJECTED","current needs a providerID and a modelID.");let a=await o({channel:d,v:P,type:"pick-model",id:p(),payload:c?{current:{providerID:c.providerID,modelID:c.modelID}}:{}},n1);if(!uk(a))return r("HOST_REJECTED","Host did not return a model choice.");return a.model}});var U0=120,s0=500,u0=128,a1=(o)=>Boolean(o&&"delivered"in o&&(o.delivered===!0||o.delivered===!1&&("reason"in o)&&o.reason==="extension-disabled")),x1=(o,p,r,b)=>({notify:async(n)=>{if(!b())return r("UNSUPPORTED","This host does not support extension notifications.");let c=n.title.trim();if(!c||c.length>U0)return r("HOST_REJECTED",`Notification title must contain 1 to ${U0} characters.`);let a={title:c};if(n.body!==void 0){let f=n.body.trim();if(!f||f.length>s0)return r("HOST_REJECTED",`Notification body must contain 1 to ${s0} characters.`);a.body=f}if(n.tag!==void 0){let f=n.tag.trim();if(!f||f.length>u0)return r("HOST_REJECTED",`Notification tag must contain 1 to ${u0} characters.`);a.tag=f}if(n.showWhenFocused!==void 0)a.showWhenFocused=n.showWhenFocused;let x=await o({channel:d,v:P,type:"notify",id:p(),payload:a});if(!a1(x))return r("HOST_REJECTED","Host did not return a notification result.");return x}});var f1=/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;var Rk=new Set(["prototype","constructor"]),Vc=(o)=>o!==null&&o!==void 0&&Object(o)!==o&&String(o)===o,R0=(o)=>o===!0||o===!1,Ck=(o)=>Vc(o)||Number.isFinite(o)||R0(o);var Hb=(o)=>Vc(o)&&f1.test(o)&&!Rk.has(o);var _1=(o)=>{if(o===null||o===void 0||Array.isArray(o)||Object(o)!==o)return!1;let p=Object.getPrototypeOf(o);return p===null||p===Object.prototype},Kb=(o)=>{if(!_1(o))return!1;let p=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,r])=>r.enumerable);if(p.length>32)return!1;if(!p.every(([r,b])=>("value"in b)&&Hb(r)&&Ck(b.value)))return!1;return new TextEncoder().encode(JSON.stringify(o)).byteLength<=65536},C0=(o)=>{if(!_1(o))return!1;let p=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,r])=>r.enumerable);for(let[r,b]of p){if(!("value"in b))return!1;if(r==="options"){if(b.value!==void 0&&!Kb(b.value))return!1}else if(r==="unset"){if(b.value!==void 0){if(!Array.isArray(b.value)||b.value.length>32)return!1;if(!b.value.every((n)=>Vc(n)&&Hb(n)))return!1}}else if(r==="replace"){if(b.value!==void 0&&!R0(b.value))return!1}else return!1}return!0},Gk=(o)=>Array.isArray(o)&&o.length<=32&&o.every((p)=>Vc(p)&&Hb(p)),Lc=(o)=>Boolean(o&&"kind"in o&&o.kind==="opencode-plugin-options"&&Kb(o.options)&&Gk(o.secretsSet)&&(o.applied===void 0||R0(o.applied)));var i1={channel:d,v:P},k1=(o)=>o.applied===void 0?{options:o.options,secretsSet:o.secretsSet}:{options:o.options,secretsSet:o.secretsSet,applied:o.applied},tk=(o)=>{if(Array.isArray(o))return!1;let p=Object.getPrototypeOf(o);return p===null||p===Object.prototype},$k=(o)=>Object(o)!==o&&String(o)===o,h1=({send:o,nextId:p,refuse:r,hostSupportsOptions:b,emit:n})=>{let c=new Set,a=null;return{calls:{getOpenCodePluginOptions:async()=>{if(!b())return r("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");let f=await o({...i1,type:"opencode-plugin-options-get",id:p()});if(!Lc(f))return r("HOST_REJECTED","Host did not return OpenCode plugin options.");return k1(f)},setOpenCodePluginOptions:async(f,i)=>{if(!b())return r("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");if(!Kb(f))return r("HOST_REJECTED","Plugin options must be a bounded JSON object with safe keys.");let h={options:f};if(i!==void 0){if(i===null||Object(i)!==i||!tk(i))return r("HOST_REJECTED","Plugin options update settings must be a plain object.");let O=Object.entries(Object.getOwnPropertyDescriptors(i)).filter(([,S])=>S.enumerable);for(let[S,w]of O)if(!("value"in w)||S!=="unset"&&S!=="replace")return r("HOST_REJECTED","Plugin options update only supports unset and replace.");if(i.unset!==void 0)h.unset=i.unset;if(i.replace!==void 0)h.replace=i.replace}if(!C0(h))return r("HOST_REJECTED","Plugin options update is invalid.");let T=await o({...i1,type:"opencode-plugin-options-set",id:p(),payload:h});if(!Lc(T))return r("HOST_REJECTED","Host did not return updated OpenCode plugin options.");return k1(T)},onOpenCodePluginOptions:(f)=>{if(c.add(f),a)f(a);return()=>{c.delete(f)}}},push:({payload:f})=>{if(!Kb(f.options)||!Array.isArray(f.secretsSet)||!f.secretsSet.every((h)=>$k(h)&&Hb(h)))return;let i=f.applied===void 0?{options:f.options,secretsSet:f.secretsSet}:{options:f.options,secretsSet:f.secretsSet,applied:f.applied};a=i,n(c,i)},dispose:()=>{c.clear(),a=null}}};var T1=(o,p)=>{let r=(n)=>{o.add(n);let c=p();if(c)n(c);return()=>{o.delete(n)}};return{onReady:r,onLocale:(n)=>{let c=null;return r((a)=>{if(a.locale===c)return;c=a.locale,n(a.locale)})}}};var g1=/^[A-Za-z0-9_-]{1,80}$/;var O1=["left","right","top","bottom"];var S1=(o,p=0,r={remaining:16000})=>{if(--r.remaining<0||p>=32)return!1;if(o===null)return!0;let b=Array.isArray(o)?o:Object(o)===o?Object.values(o):[];for(let n of b)if(!S1(n,p+1,r))return!1;return!0},G0=(o)=>{if(o===null||o===!0||o===!1)return!0;if(Array.isArray(o))return Object.keys(o).every((p)=>/^(0|[1-9]\d*)$/.test(p)&&Number(p)<o.length)&&o.every(G0);if(Object(o)===o){let p=Object.getPrototypeOf(o);return(p===null||p===Object.prototype)&&Object.values(o).every(G0)}return String(o)===o||Number.isFinite(o)},t0=(o)=>{try{if(String(o.id)!==o.id||!g1.test(o.id)||!Number.isFinite(o.anchor.x)||Math.abs(o.anchor.x)>1e5||!Number.isFinite(o.anchor.y)||Math.abs(o.anchor.y)>1e5||!Number.isFinite(o.anchor.width)||!Number.isFinite(o.anchor.height)||o.anchor.width<=0||o.anchor.height<=0||o.anchor.width>1e5||o.anchor.height>1e5||!Number.isInteger(o.width)||o.width<160||o.width>640||!Number.isInteger(o.height)||o.height<48||o.height>480||o.side!==void 0&&!O1.includes(o.side)||o.focus!==void 0&&o.focus!==!0&&o.focus!==!1||!S1(o.data)||!G0(o.data))return!1;return JSON.stringify(o.data).length<=16000}catch{return!1}},$0=(o)=>o?.surface==="block"&&o.block?.placement==="popover"?o.block.name:null,E1=(o,p)=>(r)=>{if(!("key"in r)||r.key!=="Escape")return;let b=o(),n=b?.surface==="popover"?b.popover?.id:$0(b);if(!n)return;r.preventDefault(),p(n)};var A1=/^[0-9a-f]{7,64}$/i,w1=(o)=>A1.test(o),N0=255,U1=(o,p,r)=>({openSurface:(b,n)=>o({channel:d,v:P,type:"open-surface",id:p(),payload:n===void 0?{surfaceId:b}:{surfaceId:b,options:n}}),openCommit:(b)=>w1(b)?o({channel:d,v:P,type:"open-commit",id:p(),payload:{sha:b}}):r("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:b})=>{let n=b.trim();if(!n||n.length>N0)return r(`Base must contain 1 to ${N0} characters.`);return o({channel:d,v:P,type:"open-walkthrough",id:p(),payload:{base:n}})}});var Nk=(o)=>o<=31||o>=127&&o<=159||o===1564||o===8206||o===8207||o>=8234&&o<=8238||o>=8294&&o<=8297,s1=(o)=>{if(o===void 0||String(o)!==o)return;let p="";for(let b=0;b<o.length;b+=1){let n=o.charCodeAt(b);p+=Nk(n)?" ":o[b]}let r=p.replace(/\s+/g," ").trim().slice(0,200).trim();return r.length>0?r:void 0},u1=(o)=>{if(!o.dirty)return{dirty:!1};let p=s1(o.reason);return p?{dirty:!0,reason:p}:{dirty:!0}},R1=(o)=>{let p=null,r=null,b=(n)=>{if(!o.canPost()||!o.isSupported())return;if(r&&r.dirty===n.dirty&&r.reason===n.reason)return;r={dirty:n.dirty,reason:n.reason},o.post({...o.envelope,type:"page-dirty",payload:n})};return{report:(n)=>{if(!o.canPost()||!n||n.dirty!==!0&&n.dirty!==!1)return;let c=u1(n);if(!o.hasReady()){p=c;return}b(c)},onReady:(n)=>{if(!n){p=null,r=null;return}if(p!==null){let c=p;p=null,b(c)}},dispose:()=>{p=null,r=null}}};var X0=2000;var G1=["file","directory","other","missing"],I0=(o)=>Boolean(o&&"sessionId"in o),z0=(o)=>Boolean(o&&"sent"in o&&!("sessionId"in o));var Hc=500,Kc=32000,t1=16000,$1=128,N1=200,lc=2000,M1=16000,X1=80,I1=200,z1=16000;var d1=2000;var d0=20000,Dc=1024,Jc=2000000;var Zc=64000,Qc=8000,P0=4000;var W0=960000;var P1=999,W1=1e4,dn=500,Fc=1024,V0=512,yc=2048,Pn=32,L0=120000,V1=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","TOO_MANY_NOTIFICATIONS","UNSUPPORTED"],L1=["stopped","starting","ready","failed"],Mk=new Set(V1),H1=(o)=>Mk.has(o),K1=(o)=>o&&H1(o)?o:"HOST_REJECTED",lb=(o)=>{if(o===void 0)return!1;if(o===null||o===!0||o===!1)return!0;if(String(o)===o)return!0;if(Number(o)===o)return Number.isFinite(o);if(Array.isArray(o))return o.every(lb);if(Object(o)===o)return Object.values(o).every(lb);return!1},l1=(o)=>lb(o)&&JSON.stringify(o).length<=z1,C1=(o)=>o?.trim().slice(0,I1)??"",_b=(o)=>{let p=o.id.trim().slice(0,$1),r=o.title.trim().slice(0,N1),b=o.url.trim().slice(0,lc),n=o.text?.trim().slice(0,M1),c=o.author?.trim().slice(0,X1),a=o.kind==="pull"?"pull":"issue",x={providerId:o.providerId.trim(),id:p,title:r||p,url:b,kind:a};if(n)x.text=n;if(c)x.author=c;if(a==="pull"){let f=C1(o.branches?.head),i=C1(o.branches?.base);if(f&&i)x.branches={head:f,base:i}}if(l1(o.data))x.data=o.data;return x},H0=(o)=>{let p=_b(o);if(o.projectId)p.projectId=o.projectId;if(o.navigation)p.navigation=o.navigation;if(o.worktree)p.worktree=o.worktree;return p},K0=(o)=>{let p={text:o.text.trim().slice(0,t1)};if(o.send)p.send=!0;return p},l0=(o)=>{if(o===null||!Number.isFinite(o))return null;return Math.min(P1,Math.max(0,Math.round(o)))},D0=(o)=>{if(!Number.isFinite(o))return 0;return Math.min(W1,Math.max(0,Math.ceil(o)))};var Db=(o)=>o.length>0&&o.length<=Dc&&!o.includes("\x00")&&!o.includes("\\");var Wn=(o)=>{if(!o.startsWith("/")||o.includes("\x00")||o.includes("\\")||o.includes("://"))return!1;if(o.length>d1)return!1;return!o.split("/").some((r)=>r==="."||r==="..")},Xk=new Set(L1),J0=(o)=>Boolean(o&&"status"in o&&Xk.has(String(o.status))&&!("body"in o)),Z0=(o)=>Boolean(o&&"content"in o&&String(o.content)===o.content),Q0=(o)=>Boolean(o&&"written"in o&&o.written===!0),F0=(o)=>Boolean(o&&"entries"in o&&Array.isArray(o.entries)),Ik=new Set(G1),y0=(o)=>Boolean(o&&"kind"in o&&"size"in o&&Ik.has(String(o.kind))&&Number.isFinite(o.size)),Y0=(o)=>Boolean(o&&"text"in o&&String(o.text)===o.text&&!("status"in o)),zk=new Set(["workspace","shells","knowledge","workflow-runs","ready","directory","session","connection","settings","opencode-plugin-options","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),dk=(o)=>Object(o)===o?o:null,M0=(o)=>String(o)===o&&o.length>0,Pk=(o)=>{if(!M0(o.id))return null;if(o.ok===!0){let p={channel:d,v:P,type:"result",id:o.id,ok:!0};if(Object(o.payload)===o.payload)p.payload=o.payload;return p}if(o.ok===!1&&M0(o.error))return{channel:d,v:P,type:"result",id:o.id,ok:!1,error:o.error,code:K1(M0(o.code)?o.code:void 0)};return null},m0=(o)=>{let p=dk(o);if(!p||p.channel!==d||p.v!==P)return null;if(p.type==="result")return Pk(p);if(!zk.has(String(p.type))||Object(p.payload)!==p.payload)return null;return p};var D1=(o,p,r,b)=>{let n={channel:d,v:P},c=(x)=>x!==void 0&&(!x.trim()||x.length>1024),a=()=>r("UNSUPPORTED","This OpenChamber cannot target a session or remove a link.");return{sessionLink:(x)=>{if(c(x.sessionId))return r("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(x.sessionId!==void 0&&!b())return a();return o({...n,type:"session-link",id:p(),payload:{..._b(x),sessionId:x.sessionId}})},sessionUnlink:({url:x,sessionId:f})=>{if(c(f))return r("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(!b())return a();let i=x.trim().slice(0,lc);if(!i)return r("BAD_PATH","A link URL is required.");return o({...n,type:"session-unlink",id:p(),payload:{url:i,sessionId:f}})}}};var j0=67108864,J1=300000,Yc=(o)=>Boolean(o&&"status"in o&&"body"in o&&Number.isInteger(o.status)),Z1=(o)=>Boolean(o&&"status"in o&&"bytes"in o&&Number.isInteger(o.status)&&o.bytes instanceof Uint8Array),Q1=(o,p,r,b,n)=>{async function c(a){if(!Wn(a.path))return b();let x=a.responseType==="bytes",f=a.bytes!==void 0||x;if(f&&!n())return r("UNSUPPORTED","This OpenChamber cannot move bytes between a panel and its service.");if(a.bytes!==void 0){if(!(a.bytes instanceof Uint8Array)||a.body!==void 0||a.method==="GET")return r("HOST_REJECTED","Send bytes as a Uint8Array, without a body, on a method other than GET.");if(a.bytes.byteLength>j0)return r("FILE_TOO_LARGE",`Bytes are over ${j0}.`)}let i={channel:d,v:P,type:"service-request",id:p(),payload:a},h=await(f?o(i,J1):o(i));if(x){if(Z1(h))return h}else if(Yc(h))return h;return r("HOST_REJECTED","Host service request result was empty.")}return c};var F1=(o)=>{if(!o||Object(o)!==o)return!1;let p=o;if(p.kind==="image"){let r=String(p.mime),b=String(p.dataUrl),n=p.background===null?null:String(p.background);return r===p.mime&&r.length>0&&b===p.dataUrl&&b.startsWith("data:")&&(n===null||n===p.background)}if(p.kind==="symbol"){let r=String(p.symbol),b=p.color===null?null:String(p.color);return r===p.symbol&&r.length>0&&(b===null||b===p.color)}return!1};var y1=(o,p,r,b)=>{let n={channel:d,v:P},c=async(a)=>{if(a.kind!=="projects")r(a.projectId);let x=await o({...n,type:"workspace-read",id:p(),payload:a});if(!x||!("kind"in x)||!("state"in x)||x.kind!==a.kind)return b("Host did not return workspace data.");return x};return{listProjects:async()=>{let a=await c({kind:"projects"});if(a.kind!=="projects")return b("Expected projects.");return a},getProjectIcon:async(a)=>{r(a);let x=await o({...n,type:"project-icon",id:p(),payload:{projectId:a}});if(!F1(x))return b("Host did not return a project icon.");return x},listWorktrees:async(a)=>{let x=await c({kind:"worktrees",projectId:a});if(x.kind!=="worktrees")return b("Expected worktrees.");return x},listSessions:async(a)=>{let x=await c({kind:"sessions",projectId:a});if(x.kind!=="sessions")return b("Expected sessions.");return x}}};var Jb={channel:d,v:P},q0=(o)=>Number.isSafeInteger(o)&&o>=0,Y1=(o)=>Array.isArray(o.plans)&&Array.isArray(o.todos)&&q0(o.plansTotal)&&q0(o.todosTotal)&&(o.complete===!0||o.complete===!1)&&["ready","loading","error"].includes(o.state),m1=({send:o,post:p,nextId:r,isDisposed:b,emit:n})=>{let c=new Map;return{calls:{listKnowledge:async(x,f)=>{To(x,Hr);let{plansOffset:i,todosOffset:h}=f??{};if([i,h].some((O)=>O!==void 0&&!q0(O)))throw new C("HOST_REJECTED","Knowledge offsets must be non-negative safe integers.");let T=await o({...Jb,type:"knowledge-list",id:r(),payload:{projectId:x,plansOffset:i,todosOffset:h}});if(!T||!("kind"in T)||T.kind!=="knowledge"||T.projectId!==x||!Y1(T))throw new C("HOST_REJECTED","Host did not return project knowledge.");return T},onKnowledge:async(x,f)=>{To(x,Hr);let i=r(),h=()=>{if(!c.delete(i)||b())return;p({...Jb,type:"knowledge-unsubscribe",id:r(),payload:{subscriptionId:i}})};c.set(i,(T)=>{if(T?.kind==="knowledge"&&T.projectId===x&&Y1(T))f(T)});try{await o({...Jb,type:"knowledge-subscribe",id:r(),payload:{subscriptionId:i,projectId:x}})}catch(T){throw h(),T}return h},readKnowledgePlan:async(x,f)=>{To(x,Hr),To(f,Hr);let i=await o({...Jb,type:"knowledge-read-plan",id:r(),payload:{projectId:x,planId:f}});if(!i||!("id"in i)||i.id!==f||!("title"in i)||String(i.title)!==i.title||!("body"in i)||String(i.body)!==i.body)throw new C("HOST_REJECTED","Host did not return a project plan.");return{id:i.id,title:i.title,body:i.body}},openKnowledgePlan:async(x,f)=>{To(x,Hr),To(f,Hr),await o({...Jb,type:"knowledge-open-plan",id:r(),payload:{projectId:x,planId:f}})}},push:({payload:x})=>{let f=c.get(x.subscriptionId);if(f)n([f],x.snapshot)},dispose:()=>{for(let x of c.keys())p({...Jb,type:"knowledge-unsubscribe",id:r(),payload:{subscriptionId:x}});c.clear()}}};var mc={channel:d,v:P},j1=(o,p)=>Boolean(o&&"kind"in o&&o.kind==="workflow-runs"&&o.sessionId===p&&Array.isArray(o.runs)&&Number.isSafeInteger(o.runsTotal)&&o.runsTotal>=0&&(o.complete===!0||o.complete===!1)&&["loading","ready","error","unavailable"].includes(o.state)),q1=({send:o,post:p,nextId:r,isDisposed:b,emit:n})=>{let c=new Map,a=(f)=>p({...mc,type:"workflow-runs-unsubscribe",id:r(),payload:{subscriptionId:f}});return{calls:{listWorkflowRuns:async(f,i)=>{To(f,zn);let{runsOffset:h}=i??{};if(h!==void 0&&(!Number.isSafeInteger(h)||h<0))throw new C("HOST_REJECTED","Workflow run offset must be a non-negative safe integer.");let T=await o({...mc,type:"workflow-runs-list",id:r(),payload:{sessionId:f,runsOffset:h}});if(!j1(T,f))throw new C("HOST_REJECTED","Host did not return workflow runs for that session.");return T},onWorkflowRuns:async(f,i)=>{To(f,zn);let h=r(),T=()=>{if(c.delete(h)&&!b())a(h)};c.set(h,{sessionId:f,listener:i});try{await o({...mc,type:"workflow-runs-subscribe",id:r(),payload:{subscriptionId:h,sessionId:f}})}catch(O){throw T(),O}return T},openWorkflowRun:async(f,i)=>{To(f,zn),To(i,zn),await o({...mc,type:"workflow-run-open",id:r(),payload:{sessionId:f,runId:i}})}},push:({payload:f})=>{let i=c.get(f.subscriptionId);if(!i||!j1(f.snapshot,i.sessionId))return;if(f.terminal===!0)c.delete(f.subscriptionId);n([i.listener],f.snapshot)},dispose:()=>{for(let f of c.keys())a(f);c.clear()}}};var B1=(o)=>{let p=m1(o),r=q1(o);return{calls:{...p.calls,...r.calls},push:(b)=>{if(b.type==="knowledge")p.push(b);else r.push(b)},dispose:()=>{p.dispose(),r.dispose()}}};var ib=100,v1=20,e1=128,o_=1024;var Wk=(o)=>o==="any"||o==="me"||o==="created",Vk=(o)=>o==="all"||o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",v0=(o,p,r)=>{let b=o.trim();if(!b||b.length>p)throw new C("HOST_REJECTED",`${r} must contain 1 to ${p} characters.`);return b},B0=(o,p,r)=>o===void 0?void 0:v0(o,p,r),Lk=(o)=>{let p={},r=B0(o.query,V0,"Query");if(r!==void 0)p.query=r;let b=B0(o.cursor,yc,"Cursor");if(b!==void 0)p.cursor=b;let n=B0(o.state,Pn,"State filter");if(n!==void 0)p.state=n;if(o.people!==void 0){if(!Wk(o.people))throw new C("HOST_REJECTED",`Unknown people filter: ${String(o.people)}`);p.people=o.people}if(o.priority!==void 0){if(!Vk(o.priority))throw new C("HOST_REJECTED",`Unknown priority filter: ${String(o.priority)}`);p.priority=o.priority}if(o.containerId===null)p.containerId=null;else if(o.containerId!==void 0)p.containerId=v0(o.containerId,Fc,"Container id");return p},Hk=(o)=>o==="triage"||o==="backlog"||o==="todo"||o==="in-progress"||o==="done"||o==="canceled",Kk=(o)=>o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",lk=(o)=>o==="project"||o==="board"||o==="sprint",Ho=(o,p)=>String(o)===o&&o.length>=1&&o.length<=p,Vn=(o,p)=>String(o)===o&&o.length<=p,Or=(o,p)=>o===null||o===void 0||Vn(o,p),Dk=(o)=>Ho(o,2048)&&/^https?:\/\//i.test(o)&&URL.canParse(o),p_=(o)=>Object(o)===o&&!Array.isArray(o)&&Or(o.name,256)&&Or(o.avatarUrl,2048),Jk=(o)=>Object(o)===o&&!Array.isArray(o)&&(o.id===null||Ho(o.id,1024))&&Vn(o.name,256)&&(o.category===null||Hk(o.category)),Zk=(o)=>Object(o)===o&&!Array.isArray(o)&&Ho(o.id,1024)&&Ho(o.name,256)&&Or(o.color,32),Qk=(o)=>Object(o)===o&&!Array.isArray(o)&&Ho(o.id,1024)&&Ho(o.label,e1)&&Vn(o.value,o_),Fk=(o)=>Object(o)===o&&!Array.isArray(o)&&Number.isInteger(o.total)&&o.total>=0&&Number.isInteger(o.done)&&o.done>=0&&(o.more===!0||o.more===!1),yk=(o)=>Object(o)===o&&!Array.isArray(o)&&Ho(o.id,1024)&&Or(o.key,64)&&Ho(o.name,256),Yk=(o)=>Object(o)===o&&!Array.isArray(o)&&Ho(o.id,1024)&&Or(o.key,64)&&Ho(o.name,256)&&(o.kind===void 0||lk(o.kind))&&(o.parent===void 0||o.parent===null||yk(o.parent)),jc=(o)=>Object(o)===o&&!Array.isArray(o)&&Ho(o.provider,256)&&Ho(o.id,1024)&&Ho(o.identifier,128)&&Vn(o.title,4096)&&Dk(o.url)&&(o.state===null||Jk(o.state))&&(o.priority===void 0||o.priority===null||Kk(o.priority))&&(o.labels===void 0||Array.isArray(o.labels)&&o.labels.length<=ib&&o.labels.every(Zk))&&(o.fields===void 0||Array.isArray(o.fields)&&o.fields.length<=v1&&o.fields.every(Qk))&&(o.assignee===void 0||o.assignee===null||p_(o.assignee))&&(o.container===void 0||o.container===null||Yk(o.container))&&(o.progress===void 0||o.progress===null||Fk(o.progress))&&Or(o.updatedAt,64)&&(o.parent===void 0||o.parent===null||jc(o.parent)),mk=(o)=>Object(o)===o&&!Array.isArray(o)&&Ho(o.id,1024)&&Vn(o.body,65536)&&Or(o.createdAt,64)&&(o.author===null||p_(o.author)),jk=(o)=>jc(o)&&Or(o.description,262144)&&(o.comments===void 0||Array.isArray(o.comments)&&o.comments.length<=ib&&o.comments.every(mk))&&(o.children===void 0||Array.isArray(o.children)&&o.children.length<=ib&&o.children.every(jc))&&(o.childrenMore===void 0||o.childrenMore===!0||o.childrenMore===!1),qk=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&Array.isArray(o.items)&&o.items.length<=ib&&o.items.every(jc)&&Or(o.cursor,yc)&&(o.hasMore===!0||o.hasMore===!1)},Bk=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&(o.item===null||jk(o.item))},vk=(o)=>Object(o)===o&&!Array.isArray(o)&&Ho(o.name,256)&&Array.isArray(o.stateFilters)&&o.stateFilters.length<=Pn&&o.stateFilters.every((p)=>Ho(p,Pn))&&(o.people===!0||o.people===!1)&&(o.priority===!0||o.priority===!1),r_=(o,p)=>{if(!o||!("op"in o)||!("result"in o)||p!==void 0&&o.op!==p)return!1;if(o.op==="list")return qk(o.result);if(o.op==="get")return Bk(o.result);if(o.op==="filters")return vk(o.result);return!1},e0=({envelope:o,nextId:p,send:r})=>{let b=async(n)=>{let c=await r({...o,type:"tracker",id:p(),payload:n});if(!r_(c,n.op))throw new C("HOST_REJECTED","Host did not return tracker data.");return c};return{list:async(n={})=>{let c=await b({op:"list",options:Lk(n)});if(c.op!=="list")throw new C("HOST_REJECTED","Host did not return tracker items.");return c.result},get:async(n)=>{let c=await b({op:"get",id:v0(n,Fc,"Item id")});if(c.op!=="get")throw new C("HOST_REJECTED","Host did not return the tracker item.");return c.result},filters:async()=>{let n=await b({op:"filters"});if(n.op!=="filters")throw new C("HOST_REJECTED","Host did not return tracker filters.");return n.result}}};var ek=(o)=>("key"in o)&&("metaKey"in o)&&("ctrlKey"in o),oh=(o)=>(o.metaKey||o.ctrlKey)&&!o.altKey&&!o.shiftKey&&o.key.toLowerCase()==="s",b_=()=>Promise.reject(new C("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),qc=()=>Promise.reject(new C("BAD_PATH",`File path must be 1 to ${Dc} characters without NUL or backslash.`)),Bc=(o)=>{if(o===void 0)return;if(Object(o)!==o||Array.isArray(o)||o.scope!==void 0&&o.scope!=="instance"&&o.scope!=="device")throw new C("HOST_REJECTED",'Storage scope must be "instance" or "device".');return o.scope==="device"?"device":void 0},K=(o)=>{return o.value+=1,`oc-${o.value}`},ox=(o={})=>{let p=o.target??("window"in globalThis?window:null);if(!p)throw new C("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let r=o.acceptSource??((k)=>k===p.parent),b=o.requestTimeoutMs??d0,n=o.trackerTimeoutMs??L0,c=new Set,a=new Set,x=new Set,f=new Set,i=new Set,h=new Set,T=new Set,O=new Set,S=new Set,w=new Set,R=new Set,$=new Set,t=[],l=null,I=null,W=new Set,Y=new Set,_o=null,so=null,ko=!1,oo=new Map,Eo=new Map,Z=new Map,q=!1,G={value:0},u=null,wo=null,Jo=!1,U=!1,m=null,po=(k)=>{if(!k)return null;return{sessionId:k.id,phase:k.busy?"started":"completed"}},B=(k)=>{p.parent.postMessage(k,"*")},ao=()=>{if(q||p.parent===p||$.size===0||u?.features?.lateGenerateResults!==!0)return;B({channel:d,v:P,type:"generate-late-listen"})},H=(k,g)=>{for(let X of k)try{X(g)}catch(z){console.error(z)}},Uo=(k)=>{if(!(k instanceof MessageEvent))return;if(!r(k.source))return;let g=m0(k.data);if(!g)return;if(g.type==="workspace"){let z=Eo.get(g.payload.subscriptionId);if(z)H([z],g.payload.snapshot);return}if(g.type==="shells"){let z=Z.get(g.payload.subscriptionId);if(z)H([z],g.payload.snapshot);return}if(g.type==="knowledge"||g.type==="workflow-runs")return Lb.push(g);if(g.type==="opencode-plugin-options")return T0.push(g);if(g.type==="microphone-audio"||g.type==="microphone-ended"){jp.handleMessage(g);return}if(g.type==="ready"){if(u=g.payload,wo=po(g.payload.session),Hp.onReady(g.payload.features?.pageDirtyGuard===!0),H(c,g.payload),H(a,g.payload.directory),H(x,g.payload.session),wo)H(f,wo);if(H(i,g.payload.connection),H(h,g.payload.settings),H(T,g.payload.item),g.payload.block)H(O,g.payload.block);ao();return}if(g.type==="service-event"){H(S,g.payload);return}if(g.type==="generate-late"){if($.size===0)t.push(g.payload);else H($,g.payload);return}if(g.type==="directory"){if(u)u={...u,directory:g.payload.directory};H(a,g.payload.directory);return}if(g.type==="session"){if(u)u={...u,session:g.payload.session};if(!g.payload.session)wo=null;else if(wo?.sessionId!==g.payload.session.id)wo=po(g.payload.session);H(x,g.payload.session);return}if(g.type==="session-lifecycle"){wo=g.payload,H(f,g.payload);return}if(g.type==="connection"){if(u)u={...u,connection:g.payload.connection};H(i,g.payload.connection);return}if(g.type==="settings"){if(u)u={...u,settings:g.payload.settings};H(h,g.payload.settings);return}if(g.type==="item"){if(u)u={...u,item:g.payload.item};H(T,g.payload.item);let z=k.ports[0];z?.postMessage(null),z?.close();return}if(g.type==="status-control-event"){H(w,g.payload);return}if(g.type==="popover-closed"){H(R,g.payload);return}if(g.type==="action"){let z=(io)=>{if(!q)B({channel:d,v:P,type:"action-result",id:g.id,payload:io})},ho=I;if(!ho){z({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>ho(g.payload)).then(()=>z({ok:!0}),(io)=>{let uo=(io instanceof Error?io.message:String(io)).trim();z({ok:!1,error:(uo||"Action failed.").slice(0,dn)})});return}if(g.type==="file-open"){let z=g.payload;if(so&&o1(so,z))return;so=z,H(W,g.payload);return}if(g.type==="file-saved"){H(Y,g.payload.version);return}if(g.type==="file-snapshot"){let z=(uo)=>{if(!q)B({channel:d,v:P,type:"file-snapshot-result",id:g.id,payload:uo})},ho=(uo)=>z({error:(uo.trim()||"Could not read the edited file.").slice(0,dn)}),io=_o;if(!io){ho("This extension does not edit files.");return}Promise.resolve().then(()=>io(g.payload.purpose)).then((uo)=>{if(A0(uo)>Pc){ho(`The file is over ${Pc} ${"bytes"in uo?"bytes":"characters"}.`);return}if(uo.version.length>Wc){ho(`The snapshot version is over ${Wc} characters.`);return}z({snapshot:"bytes"in uo?{bytes:uo.bytes,version:uo.version}:{content:uo.content,version:uo.version}})},(uo)=>ho(uo instanceof Error?uo.message:String(uo)));return}if(g.type==="resolve"){let z=(io)=>{B({channel:d,v:P,type:"resolve-result",id:g.id,payload:io})},ho=l;if(!ho){z({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>ho(g.payload)).then((io)=>z({item:io?_b(io):null}),(io)=>{let uo=(io instanceof Error?io.message:String(io)).trim();z({error:(uo||"Command failed.").slice(0,dn)})});return}let X=oo.get(g.id);if(!X)return;if(clearTimeout(X.timer),oo.delete(g.id),g.ok){X.resolve(g.payload);return}X.reject(new C(g.code,g.error))},D=(k,g=b)=>{if(q||p.parent===p)return Promise.reject(new C("HOST_UNAVAILABLE","No host frame. This page is not in an iframe."));return new Promise((X,z)=>{let ho=setTimeout(()=>{oo.delete(k.id),z(new C("HOST_TIMEOUT","Host did not answer in time."))},g);oo.set(k.id,{resolve:X,reject:z,timer:ho}),B(k)})},co=(k)=>D(k).then(()=>{return}),v={channel:d,v:P},mp=(k)=>{if(!q&&p.parent!==p)B(k)},Hp=R1({envelope:v,canPost:()=>!q&&p.parent!==p,hasReady:()=>u!==null,isSupported:()=>u?.features?.pageDirtyGuard===!0,post:mp}),Bo=()=>mp({...v,type:"file-save"}),jp=Qf({isEnabled:()=>u?.features?.microphone===!0,envelope:v,nextId:()=>K(G),send:D,postClose:()=>{if(!q&&p.parent!==p)B({...v,type:"microphone-close",id:K(G)})}}),Nn=(k)=>{if(!ek(k)||!oh(k))return;k.preventDefault(),Bo()},bb=E1(()=>u,(k)=>{fb(k,"escape").catch(()=>{return})}),nb=()=>{let k=u?.surface==="popover"?u.popover:void 0;if(!k)return;let g=Jo||U;if(m===g)return;m=g,In(k.id,g).catch(()=>{return})},cb=()=>{if(u?.surface!=="popover"||Jo)return;Jo=!0,nb()},ab=(k)=>{if(u?.surface!=="popover"||k.relatedTarget!==null||!Jo)return;Jo=!1,nb()},Vb=()=>{if(u?.surface!=="popover"||U)return;U=!0,nb()},Mn=()=>{if(u?.surface!=="popover"||!U)return;U=!1,nb()},Lr=async(k,g)=>{if(k.kind!=="projects")To(k.projectId);let X=K(G);Eo.set(X,g);try{await co({...v,type:"workspace-subscribe",id:K(G),payload:{subscriptionId:X,query:k}})}catch(z){if(Eo.delete(X),!q)B({...v,type:"workspace-unsubscribe",id:K(G),payload:{subscriptionId:X}});throw z}return()=>{if(!Eo.delete(X)||q)return;B({...v,type:"workspace-unsubscribe",id:K(G),payload:{subscriptionId:X}})}},Xn=async(k,g)=>{if(k.kind==="session")To(k.sessionId);if(k.kind==="project")To(k.projectId);let X=K(G);Z.set(X,g);try{await co({...v,type:"shells-subscribe",id:K(G),payload:{subscriptionId:X,scope:k}})}catch(z){if(Z.delete(X),!q)B({...v,type:"shells-unsubscribe",id:K(G),payload:{subscriptionId:X}});throw z}return()=>{if(!Z.delete(X)||q)return;B({...v,type:"shells-unsubscribe",id:K(G),payload:{subscriptionId:X}})}},xb=async(k)=>{if("key"in k&&(k.key.length===0||k.key.length>O0))throw new C("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(k.op==="set"&&!lb(k.value))throw new C("HOST_REJECTED","Storage values must be JSON.");if(k.op==="set"&&new TextEncoder().encode(JSON.stringify(k.value)).length>S0)throw new C("HOST_REJECTED","Storage value exceeds 64 KiB.");if(k.scope==="device"&&u?.features?.deviceStorage!==!0)throw new C("UNSUPPORTED","This host does not support device storage.");let g=await D({...v,type:"storage",id:K(G),payload:k});if(!g||!("storage"in g)||g.op!==k.op)throw new C("HOST_REJECTED","Host did not return storage data.");return g},fb=(k,g)=>u?.features?.popovers!==!0&&!(u?.surface==="popover"&&u.popover?.id===k)&&$0(u)!==k?Promise.reject(new C("UNSUPPORTED","This host does not support popovers.")):co({...v,type:"popover-close",id:K(G),payload:g?{id:k,reason:g}:{id:k}}),In=(k,g)=>u?.features?.popovers!==!0&&!(u?.surface==="popover"&&u.popover?.id===k)?Promise.reject(new C("UNSUPPORTED","This host does not support popovers.")):co({...v,type:"popover-anchor",id:K(G),payload:{id:k,active:g}}),Lb=B1({send:D,post:B,emit:H,nextId:()=>K(G),isDisposed:()=>q}),T0=h1({send:D,emit:H,nextId:()=>K(G),refuse:(k,g)=>Promise.reject(new C(k,g)),hostSupportsOptions:()=>u?.features?.opencodePluginOptions===!0});return p.addEventListener("message",Uo),B({...v,type:"hello"}),p.addEventListener("keydown",bb,!0),p.addEventListener("pointerover",cb),p.addEventListener("pointermove",cb),p.addEventListener("pointerout",ab),p.addEventListener("focus",Vb),p.addEventListener("blur",Mn),{onAction:(k)=>{return I=k,()=>{if(I===k)I=null}},...y1(D,()=>K(G),To,(k)=>Promise.reject(new C("HOST_REJECTED",k))),onProjects:(k)=>Lr({kind:"projects"},(g)=>{if(g.kind==="projects")k(g)}),onWorktrees:(k,g)=>Lr({kind:"worktrees",projectId:k},(X)=>{if(X.kind==="worktrees")g(X)}),onSessions:(k,g)=>Lr({kind:"sessions",projectId:k},(X)=>{if(X.kind==="sessions")g(X)}),onRunningShells:(k,g)=>Xn(k,g),...Lb.calls,readShellOutput:async(k,g)=>{To(k,Ic);let X=g?.cursor;if(X!==void 0&&(!Number.isInteger(X)||X<0))throw new C("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let z=g?.tailBytes;if(z!==void 0&&(!Number.isInteger(z)||z<1||z>zc))throw new C("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${zc}.`);let io=await D({...v,type:"shell-output",id:K(G),payload:{shellId:k,cursor:X,tailBytes:z}});if(!io||typeof io.output!=="string"||!Number.isFinite(io.cursor))throw new C("HOST_REJECTED","Host did not return shell output.");return io},stopShell:async(k)=>{if(To(k,Ic),(await D({...v,type:"shell-stop",id:K(G),payload:{shellId:k}}))?.stopped!==!0)throw new C("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(k,g)=>{To(k),await co({...v,type:"open-session",id:K(G),payload:{sessionId:k,messageId:g?.messageId}})},storage:{get:async(k,g)=>{let X=Bc(g),z={op:"get",key:k};if(X)z.scope=X;let ho=await xb(z);return ho.op==="get"&&ho.found?ho.value:void 0},set:async(k,g,X)=>{let z=Bc(X),ho={op:"set",key:k,value:g};if(z)ho.scope=z;await xb(ho)},delete:async(k,g)=>{let X=Bc(g),z={op:"delete",key:k};if(X)z.scope=X;await xb(z)},keys:async(k)=>{let g=Bc(k),X={op:"keys"};if(g)X.scope=g;let z=await xb(X);if(z.op!=="keys")throw new C("HOST_REJECTED","Expected storage keys.");return z.keys}},...T1(c,()=>u),onDirectory:(k)=>{if(a.add(k),u)k(u.directory);return()=>{a.delete(k)}},onSession:(k)=>{if(x.add(k),u)k(u.session);return()=>{x.delete(k)}},onSessionLifecycle:(k)=>{if(f.add(k),wo)k(wo);return()=>{f.delete(k)}},onConnection:(k)=>{if(i.add(k),u)k(u.connection);return()=>{i.delete(k)}},onSettings:(k)=>{if(h.add(k),u)k(u.settings);return()=>{h.delete(k)}},onItem:(k)=>{if(T.add(k),u)k(u.item);return()=>{T.delete(k)}},onBlock:(k)=>{if(O.add(k),u?.block)k(u.block);return()=>{O.delete(k)}},onServiceEvent:(k)=>{return S.add(k),()=>{S.delete(k)}},onStatusControl:(k)=>{return w.add(k),()=>{w.delete(k)}},onPopoverClosed:(k)=>{return R.add(k),()=>{R.delete(k)}},setStatusControls:(k)=>{if(u?.features?.statusControls!==!0)return Promise.reject(new C("UNSUPPORTED","This host does not support status controls."));if(!jf(k))return Promise.reject(new C("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options."));return co({...v,type:"status-controls",id:K(G),payload:{controls:k}})},openPopover:(k)=>{if(u?.features?.popovers!==!0)return Promise.reject(new C("UNSUPPORTED","This host does not support popovers."));if(!t0(k))return Promise.reject(new C("HOST_REJECTED","Popover requests need bounded geometry and JSON data."));return co({...v,type:"popover-open",id:K(G),payload:k})},closePopover:fb,setPopoverAnchorActive:In,onResolve:(k)=>{return l=k,()=>{if(l===k)l=null}},toast:(k)=>{let g=k.message.trim();if(!g||g.length>Hc)return Promise.reject(new C("HOST_REJECTED",`Toast message must contain 1 to ${Hc} characters.`));if(k.copy&&k.copy!==!0&&(!k.copy.text.length||k.copy.text.length>Kc))return Promise.reject(new C("HOST_REJECTED",`Toast copy text must contain 1 to ${Kc} characters.`));return co({channel:d,v:P,type:"toast",id:K(G),payload:{...k,message:g}})},openUrl:(k)=>co({channel:d,v:P,type:"open-url",id:K(G),payload:{url:k}}),...U1(co,()=>K(G),(k)=>Promise.reject(new C("HOST_REJECTED",k))),answerBlock:(k)=>co({channel:d,v:P,type:"block-answer",id:K(G),payload:{text:k.trim().slice(0,X0)}}),writeClipboard:(k)=>co({channel:d,v:P,type:"clipboard-write",id:K(G),payload:{text:k}}),compose:(k)=>co({channel:d,v:P,type:"compose",id:K(G),payload:k}),attach:(k)=>co({channel:d,v:P,type:"attach",id:K(G),payload:_b(k)}),startSession:async(k)=>{if(k.projectId!==void 0)To(k.projectId);let g=k.worktree;if(g&&g!==!0)if(g.kind==="existing")To(g.directory);else{if(g.name!==void 0)To(g.name,200);if(g.baseBranch!==void 0)To(g.baseBranch,200)}let X=await D({channel:d,v:P,type:"start-session",id:K(G),payload:H0(k)},o.requestTimeoutMs??180000);if(!I0(X))throw new C("HOST_REJECTED","Host did not return a session.");return X},prompt:(k)=>D({channel:d,v:P,type:"prompt",id:K(G),payload:K0(k)}).then((g)=>{if(!z0(g))throw new C("HOST_REJECTED","Host did not return a prompt result.");return g}),...D1(co,()=>K(G),(k,g)=>Promise.reject(new C(k,g)),()=>u?.features?.sessionLinks===!0),...c1(D,()=>K(G),(k,g)=>Promise.reject(new C(k,g)),()=>u?.features?.modelPicker===!0),...x1(D,()=>K(G),(k,g)=>Promise.reject(new C(k,g)),()=>u?.features?.notify===!0),...Bf(co,()=>K(G),(k,g)=>Promise.reject(new C(k,g)),()=>u?.features?.statusSummary===!0?u.statusScope:void 0),...T0.calls,close:()=>co({channel:d,v:P,type:"close",id:K(G)}),oauthStart:()=>co({channel:d,v:P,type:"oauth-start",id:K(G)}),oauthDisconnect:()=>co({channel:d,v:P,type:"oauth-disconnect",id:K(G)}),request:(k)=>(Wn(k.path)?D({channel:d,v:P,type:"request",id:K(G),payload:k}):b_()).then((g)=>{if(!Yc(g))throw new C("HOST_REJECTED","Host request result was empty.");return g}),serviceRequest:Q1(D,()=>K(G),(k,g)=>Promise.reject(new C(k,g)),b_,()=>u?.features?.serviceBytes===!0),serviceStatus:()=>D({channel:d,v:P,type:"service-status",id:K(G)}).then((k)=>{if(!J0(k))throw new C("HOST_REJECTED","Host did not return service status.");return k}),tracker:e0({envelope:v,nextId:()=>K(G),send:(k)=>D(k,n)}),readFile:(k)=>(Db(k)?D({channel:d,v:P,type:"file-read",id:K(G),payload:{path:k}}):qc()).then((g)=>{if(!Z0(g))throw new C("HOST_REJECTED","Host did not return file content.");return g}),writeFile:(k,g)=>{if(!Db(k))return qc();if(g.length>Jc)return Promise.reject(new C("FILE_TOO_LARGE",`Content is over ${Jc} characters.`));return D({channel:d,v:P,type:"file-write",id:K(G),payload:{path:k,content:g}}).then((X)=>{if(!Q0(X))throw new C("HOST_REJECTED","Host did not confirm the write.");return X})},listDir:(k)=>(Db(k)?D({channel:d,v:P,type:"file-list",id:K(G),payload:{path:k}}):qc()).then((g)=>{if(!F0(g))throw new C("HOST_REJECTED","Host did not return directory entries.");return g}),stat:(k)=>(Db(k)?D({channel:d,v:P,type:"file-stat",id:K(G),payload:{path:k}}):qc()).then((g)=>{if(!y0(g))throw new C("HOST_REJECTED","Host did not return file status.");return g}),generate:(k)=>{let g=k.prompt.trim(),X=k.system?.trim();if(g.length===0||g.length>Zc)return Promise.reject(new C("HOST_REJECTED",`Prompt must be 1 to ${Zc} characters.`));if(X!==void 0&&(X.length===0||X.length>Qc))return Promise.reject(new C("HOST_REJECTED",`System prompt must be 1 to ${Qc} characters.`));let z=k.maxOutputTokens===void 0?void 0:Math.min(P0,Math.max(1,Math.floor(k.maxOutputTokens)));if(z!==void 0&&!Number.isFinite(z))return Promise.reject(new C("HOST_REJECTED","maxOutputTokens must be a number."));let ho={prompt:g};if(X!==void 0)ho.system=X;if(z!==void 0)ho.maxOutputTokens=z;return D({channel:d,v:P,type:"generate",id:K(G),payload:ho},o.requestTimeoutMs??W0).then((io)=>{if(!Y0(io))throw new C("HOST_REJECTED","Host did not return generated text.");return io})},onLateGenerateResult:(k)=>{$.add(k);for(let g of t.splice(0))H([k],g);return ao(),()=>{$.delete(k)}},openMicrophone:jp.open,setBadge:(k)=>co({channel:d,v:P,type:"badge",id:K(G),payload:{count:l0(k)}}),setHeight:(k)=>co({channel:d,v:P,type:"resize",id:K(G),payload:{height:D0(k)}}),onFileOpen:(k)=>{if(W.add(k),!ko)ko=!0,p.addEventListener("keydown",Nn,!0);if(so)k(so);return()=>{W.delete(k)}},onFileSnapshot:(k)=>{return _o=k,()=>{if(_o===k)_o=null}},onFileSaved:(k)=>{return Y.add(k),()=>{Y.delete(k)}},reportFileChange:(k)=>mp({...v,type:"file-change",payload:{dirty:k.dirty,edited:k.edited}}),requestFileSave:Bo,reportFileUnsupported:()=>mp({...v,type:"file-unsupported"}),reportPageDirty:Hp.report,dispose:()=>{Hp.dispose();for(let k of Eo.keys())B({...v,type:"workspace-unsubscribe",id:K(G),payload:{subscriptionId:k}});Eo.clear();for(let k of Z.keys())B({...v,type:"shells-unsubscribe",id:K(G),payload:{subscriptionId:k}});if(Z.clear(),Lb.dispose(),T0.dispose(),jp.release(),q=!0,l=null,I=null,_o=null,W.clear(),Y.clear(),ko)p.removeEventListener("keydown",Nn,!0);p.removeEventListener("message",Uo),p.removeEventListener("keydown",bb,!0),p.removeEventListener("pointerover",cb),p.removeEventListener("pointermove",cb),p.removeEventListener("pointerout",ab),p.removeEventListener("focus",Vb),p.removeEventListener("blur",Mn);for(let k of oo.values())clearTimeout(k.timer),k.reject(new C("HOST_UNAVAILABLE","Host client was disposed."));oo.clear(),c.clear(),a.clear(),x.clear(),f.clear(),i.clear(),h.clear(),T.clear(),O.clear(),S.clear(),w.clear(),R.clear(),$.clear(),t.length=0}}};var n_=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var YO=new Set(n_);var c_=["none","agent","user"];var BO=new Set(c_);var ph=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],rh=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],a_=(o,p)=>{p.style.colorScheme=o.mode;for(let[r,b]of ph)p.style.setProperty(r,o.tokens[b]);for(let[r,b,n]of rh){let c=o.tokens[n]??"";p.style.setProperty(r,c),p.style.setProperty(b,c)}p.style.setProperty("font-family",o.tokens.font),p.style.setProperty("font-size",o.tokens.fontSize??"0.875rem"),p.style.setProperty("line-height","1.45"),p.style.setProperty("color",o.tokens.foreground)},px=(o,p)=>{if(a_(o.theme,p),p.dataset)p.dataset.ocSurface=o.surface,p.dataset.ocTheme=o.theme.mode};var bh={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg",primary:"primary","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},Ro=(o,p)=>`var(--${o}, var(--oc-${bh[o]}, ${p}))`,kb=Ro("surface-background","transparent"),Ln=Ro("surface-elevated","transparent"),ax=Ro("surface-elevated-foreground","inherit"),j=Ro("surface-foreground","inherit"),xo=Ro("surface-muted-foreground","gray"),vc=Ro("interactive-border","currentColor"),x_=Ro("interactive-hover","transparent"),rx=Ro("interactive-selection","transparent"),bx=Ro("interactive-selection-foreground","inherit"),oa=Ro("primary","currentColor"),f_=Ro("primary-text","inherit"),Hn=Ro("error-text","inherit"),nh=Ro("font-sans","inherit"),nx=Ro("font-mono","monospace"),Dn=Ro("radius","9px"),Sr=`calc(${Dn} - 2px)`,__=`calc(${Dn} - 4px)`,i_=(o)=>`calc(${Dn} * ${o} / 9)`,ln=(o,p,r="transparent")=>`color-mix(in srgb, ${o} ${p}, ${r})`,ro=(o,p,r)=>ln(o,`${p}%`,r),Kn="var(--oc-sdk-ink)",Qb=Ro("status-error","red"),cx=(o,p="0.5px")=>`box-shadow: inset 0 0 0 ${p} ${o};`,k_=`outline: 1.5px solid ${ro(j,60)}; outline-offset: -1.5px;`,Zb="border-color: transparent; box-shadow: none;",h_=(o)=>`color(from ${Qb} xyz-d65 calc(clamp(0, (${o}) * 99999, 1) * 0.9505) clamp(0, (${o}) * 99999, 1) calc(clamp(0, (${o}) * 99999, 1) * 1.089))`,ch=`
:where(:root) { accent-color: ${j}; caret-color: ${oa}; }
:root {
  --oc-sdk-ink: ${kb};
  --oc-sdk-danger-ink: ${kb};
  --oc-sdk-danger-away: ${Qb};
  --oc-sdk-edge: ${ro(j,8)};
  --oc-sdk-field-bg: ${Ln};
  --oc-sdk-raised-bg: ${kb};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.07);
  --oc-sdk-trigger: 6%;
  --oc-sdk-trigger-hover: 9%;
  --oc-sdk-trigger-open: 11%;
  --oc-sdk-float-surface: ${kb};
  --oc-sdk-float-fg: ${j};
  --oc-sdk-float-muted: ${ro(j,25,xo)};
  --oc-sdk-float-opacity: 86%;
  --oc-sdk-float-filter: blur(22px) brightness(1.15) saturate(1.2);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.09);
  --oc-sdk-float: 0 2px 6px -2px rgb(0 0 0 / 0.07), 0 16px 36px -10px rgb(0 0 0 / 0.16);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${ro(j,8)};
  --oc-sdk-field-bg: ${ro(kb,50,Ln)};
  --oc-sdk-raised-bg: ${Ln};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.2);
  --oc-sdk-trigger: 7%;
  --oc-sdk-trigger-hover: 10%;
  --oc-sdk-trigger-open: 12%;
  --oc-sdk-float-surface: ${Ln};
  --oc-sdk-float-fg: ${ax};
  --oc-sdk-float-muted: ${ro(ax,25,xo)};
  --oc-sdk-float-opacity: 78%;
  --oc-sdk-float-filter: blur(26px) brightness(0.56) saturate(1.65);
  --oc-sdk-float-edge: rgb(255 255 255 / 0.07);
  --oc-sdk-float: 0 2px 6px 0 rgb(0 0 0 / 0.18), 0 18px 44px -10px rgb(0 0 0 / 0.5);
}
@supports (color: rgb(from red r g b / 1)) {
  :root { --oc-sdk-ink: rgb(from ${kb} r g b / 1); --oc-sdk-float-surface: rgb(from ${kb} r g b / 1); }
  :root[data-oc-theme="dark"] { --oc-sdk-float-surface: rgb(from ${Ln} r g b / 1); }
}
@supports (color: color(from red xyz-d65 calc(x * 1) y z)) {
  :root { --oc-sdk-danger-ink: ${h_("0.179 - y")}; --oc-sdk-danger-away: ${h_("y - 0.179")}; }
}`,ec=(o)=>{let p=Ro(`status-${o}`,"currentColor");return`
.oc-sdk[data-tone="${o}"], .oc-sdk [data-tone="${o}"] { --oc-sdk-tone: ${p}; --oc-sdk-tone-text: ${Ro(`${o}-text`,"inherit")}; }`},E=(o)=>`calc(${o}rem / 14)`,ah=`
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
`,T_=`${ch}
.oc-sdk { color: ${j}; font-family: ${nh}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { background-image: none; ${k_} }
.oc-sdk-mono { font-family: ${nx}; }
.oc-sdk-muted { color: ${xo}; }
${ec("success")}${ec("warning")}${ec("error")}${ec("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${oa}; --oc-sdk-tone-text: ${f_}; }

.oc-sdk-btn { border-radius: ${Sr}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${__}; }
.oc-sdk-btn[data-variant="default"] { color: ${Kn}; background: ${j}; ${Zb} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${ro(j,90,Kn)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${ro(j,83,Kn)}; }
.oc-sdk-btn[data-variant="secondary"], .oc-sdk-btn[data-variant="outline"] { background: ${ro(j,7)}; color: ${j}; ${Zb} }
.oc-sdk-btn[data-variant="outline"] { border-top-color: ${ro(j,4)}; }
.oc-sdk-btn[data-variant="secondary"]:hover, .oc-sdk-btn[data-variant="outline"]:hover { background: ${ro(j,11)}; }
.oc-sdk-btn[data-variant="secondary"]:active, .oc-sdk-btn[data-variant="outline"]:active, .oc-sdk-btn[data-variant="secondary"][aria-expanded="true"], .oc-sdk-btn[data-variant="outline"][aria-expanded="true"] { background: ${ro(j,15)}; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; color: ${xo}; }
.oc-sdk-btn[data-variant="ghost"]:hover, .oc-sdk-btn[data-variant="ghost"]:active, .oc-sdk-btn[data-variant="ghost"]:focus-visible, .oc-sdk-btn[data-variant="ghost"][aria-expanded="true"] { background: transparent; color: ${j}; }
.oc-sdk-btn[data-variant="destructive"] { background: transparent; color: ${Hn}; ${Zb} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: transparent; color: ${ro(Hn,78,j)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: transparent; color: ${ro(Hn,65,j)}; }
.oc-sdk-btn[data-variant="destructive-confirm"] { color: var(--oc-sdk-danger-ink); background: ${Qb}; ${Zb} }
.oc-sdk-btn[data-variant="destructive-confirm"]:hover { background: ${ro(Qb,90,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="destructive-confirm"]:active { background: ${ro(Qb,80,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="default"]:focus-visible, .oc-sdk-btn[data-variant="destructive-confirm"]:focus-visible { outline-offset: 1.5px; }

.oc-sdk-field-note { color: ${xo}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${Hn}; }
.oc-sdk-input { border-radius: ${Sr}; background: var(--oc-sdk-field-bg); color: ${ax}; caret-color: ${oa}; ${cx(ro(j,16))} }
.oc-sdk-input::placeholder { color: ${xo}; }
.oc-sdk-input:hover:not(:focus) { background-image: none; }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${cx(ro(j,45),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${cx(Qb,"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${nx}; }

.oc-sdk-search-icon, .oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${xo}; }
.oc-sdk-search-clear { border-radius: ${__}; color: ${xo}; transition: color 150ms ease-out; }
.oc-sdk-search-clear:hover { background: transparent; color: ${j}; }

.oc-sdk-trigger { border-radius: ${Sr}; background: ${ln(j,"var(--oc-sdk-trigger)")}; color: ${j}; ${Zb} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background: ${ln(j,"var(--oc-sdk-trigger-hover)")}; }
.oc-sdk-trigger[aria-expanded="true"] { background: ${ln(j,"var(--oc-sdk-trigger-open)")}; }
.oc-sdk-trigger-value[data-empty="true"] { color: ${xo}; }
.oc-sdk-trigger-chevron { color: ${xo}; }
.oc-sdk-popup { --surface-foreground: var(--oc-sdk-float-fg); --surface-muted-foreground: var(--oc-sdk-float-muted); border-color: var(--oc-sdk-float-edge); border-radius: ${i_(12)}; background: ${ln("var(--oc-sdk-float-surface)","var(--oc-sdk-float-opacity)")}; -webkit-backdrop-filter: var(--oc-sdk-float-filter); backdrop-filter: var(--oc-sdk-float-filter); color: var(--oc-sdk-float-fg); box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: ${Sr}; }
.oc-sdk-option[data-active="true"], .oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${x_}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${rx}; color: ${bx}; }
.oc-sdk-option-check { color: ${j}; }
.oc-sdk-option[data-destructive="true"] { color: ${Hn}; }
.oc-sdk-option-hint { color: ${xo}; }
.oc-sdk-popup-empty { color: ${xo}; }

.oc-sdk-check-box { border-color: ${ro(j,40,vc)}; border-radius: ${i_(4)}; color: ${Kn}; transition: background 150ms ease-out, border-color 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-box { border-color: ${ro(j,65,vc)}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { background: ${j}; border-color: transparent; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${ro(j,16)}; transition: background 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-thumb { background: ${ro(j,22)}; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${xo}; transition: transform 160ms ease-out, background 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${j}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { background: ${Kn}; transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
button.oc-sdk-check:focus-visible { box-shadow: none; outline: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { background-image: none; outline: 1.5px solid ${ro(j,60)}; outline-offset: 1.5px; }
.oc-sdk-check-desc { color: ${xo}; }

.oc-sdk-tabs { border-radius: ${Dn}; }
.oc-sdk-tabs[data-track="true"] { background: ${ro(j,4)}; box-shadow: none; }
.oc-sdk-tab { border-radius: ${Sr}; color: ${xo}; transition: color 150ms ease-out; }
.oc-sdk-tab:hover { color: ${j}; }
.oc-sdk-tab[aria-selected="true"] { color: ${bx}; background: ${rx}; border-color: transparent; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${j}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); }
.oc-sdk-tabs-indicator { border-radius: ${Sr}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); transition: transform 160ms ease-out, width 160ms ease-out; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tabs-indicator:not([hidden]) ~ .oc-sdk-tab[aria-selected="true"] { background: transparent; ${Zb} }
.oc-sdk-tab-count { color: ${xo}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${ro(j,6)}; color: ${xo}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${ro("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: ${Sr}; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${x_}; }
.oc-sdk-row[aria-selected="true"] { background: ${rx}; color: ${bx}; }
.oc-sdk-list { border-radius: ${Sr}; }
.oc-sdk-list:focus-visible:not(:has(> [data-active="true"])), .oc-sdk-list:focus-visible > .oc-sdk-row[data-active="true"] { ${k_} }
.oc-sdk-row-lead { font-family: ${nx}; color: ${xo}; }
.oc-sdk-row-sub { color: ${xo}; }
.oc-sdk-row-meta { color: ${xo}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${xo}; }

.oc-sdk-empty-body { color: ${xo}; }

.oc-sdk-spinner { color: ${xo}; }
.oc-sdk-spinner-ring { border-color: ${ro("currentColor",24)}; border-top-color: currentColor; border-radius: 9999px; }

.oc-sdk-banner { border-color: transparent; border-radius: ${Dn}; background: ${ro("var(--oc-sdk-tone)",8)}; }
.oc-sdk-banner-icon { color: var(--oc-sdk-tone); }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-icon ~ .oc-sdk-banner-text > .oc-sdk-banner-title { color: ${j}; }
.oc-sdk-banner-body { color: ${xo}; }

.oc-sdk-separator { color: ${xo}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${ro(vc,40)}; }

.oc-sdk-progress-label { color: ${xo}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${ro(j,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${oa}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${Ro("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${Ro("success-text","inherit")}; }

.oc-sdk-text a { color: ${f_}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: ${Sr}; border: 1px solid ${ro(vc,60)}; }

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
`,Zo=`
${g0}
${ah}
${T_}`;var g_=`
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
`;var O_=`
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

/* ------------------------------------------------------------ flow view (流程图) */
.bp-float-top .bp-btn.bp-flow-toggle[aria-pressed="true"] {
  background: var(--chip, #f5f5f5);
  border-color: #dadada;
  font-weight: 700;
}
/* Flow view is view-only: no drag handle on cards. */
.bp-flow-mode .bp-node-drag { display: none; }

/* Route switcher bar (bottom-left, mirroring the zoom controls' paper style). */
.bp-flow-bar {
  position: absolute;
  left: 12px;
  bottom: 12px;
  z-index: 12;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px;
  max-width: calc(100% - 220px);
  padding: 3px;
  border-radius: 2px;
  border: 1px solid #dadada;
  background: #fff;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.07);
  color: var(--ink, #171717);
  font: 500 12px/1 var(--font-ui);
}
.bp-flow-bar-title {
  padding: 0 6px;
  color: var(--ink-2, #626262);
  font-size: 11.5px;
  white-space: nowrap;
}
.bp-flow-type {
  appearance: none;
  -webkit-appearance: none;
  height: 24px;
  padding: 0 9px;
  border: 1px solid transparent;
  border-radius: 2px;
  background: transparent;
  color: var(--ink, #171717);
  font: 500 12px/1 var(--font-ui);
  cursor: pointer;
  white-space: nowrap;
}
.bp-flow-type:hover { background: var(--chip, #f5f5f5); border-color: #dadada; }
.bp-flow-type:focus-visible { outline: 1px solid var(--ink, #171717); outline-offset: 1px; }
.bp-flow-type.is-active { background: #171717; border-color: #171717; color: #fff; }
.bp-flow-bar-hint {
  padding: 0 6px;
  color: var(--muted, #8a8a8a);
  font-size: 11px;
  white-space: nowrap;
}

/* Virtual flow elements (column titles, end card, cross-row labels): read-only. */
.bp-flow-virtual {
  position: absolute;
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;
  font-family: var(--font-ui, var(--bp-sans));
}
.bp-flow-end {
  display: grid;
  place-items: center;
  border: 1px dashed var(--line-strong, #cfcfcf);
  border-radius: 2px;
  background: color-mix(in srgb, #fff 62%, transparent);
  color: var(--ink-2, #626262);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
}
.bp-flow-label {
  font-size: 11px;
  font-weight: 600;
  line-height: 16px;
  color: var(--ink-2, #626262);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bp-flow-label.is-skipped { color: var(--muted, #8a8a8a); opacity: 0.75; }
.bp-flow-label-cross-title { color: var(--muted, #8a8a8a); font-weight: 500; letter-spacing: 0.06em; }
.bp-flow-label-cross-label { color: var(--muted, #8a8a8a); font-weight: 500; font-size: 10.5px; }

/* Phases skipped by the current route: grayed, dashed card + corner badge.
   The badge sits under the card's left edge (clear of the centered + button). */
.bp-node.bp-flow-skipped { opacity: 0.48; }
.bp-node.bp-flow-skipped:hover { opacity: 0.72; }
.bp-node.bp-flow-skipped .nbrick { border-style: dashed; }
.bp-node.bp-flow-skipped::after {
  content: '本路线跳过';
  position: absolute;
  left: 0;
  bottom: -17px;
  padding: 1px 5px;
  border: 1px dashed color-mix(in srgb, var(--muted, #8a8a8a) 60%, transparent);
  border-radius: 2px;
  background: #fff;
  color: var(--muted, #8a8a8a);
  font: 500 9.5px/1.35 var(--font-ui, var(--bp-sans));
  white-space: nowrap;
  pointer-events: none;
}

/* Skipped-route edges: light dashed line. */
.bp-edge.bp-flow-edge-skipped {
  stroke-dasharray: 4 4;
  stroke: color-mix(in srgb, var(--bp-line, #a6a6a6) 65%, transparent);
  opacity: 0.6;
}
${g_}
`;var kh=1500,hh=800,S_=20000,Th=["可以，继续","先别做","收到"],No=200,Ao=88,va=280,Sa=160,Oo=32,gh=760,Ea=0.4,y_=1.8,E_=0.1,Y_="bp-view",A_=4,Wo="orchestrator",Oh=24,Yp="C:\\Users\\hspcadmin",w_={running:"运行中",waiting:"待批准",idle:"空闲",error:"失败",unknown:"未知"},Dx="节点正在等待批准或表单答复；再次运行会再发一次任务",wf='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M5 3.5 12 8 5 12.5Z" fill="currentColor"/></svg>',Uf='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="4" y="4" width="8" height="8" fill="currentColor"/></svg>';var Jx='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>',Sh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 8h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>',Aa='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 4.5h10M6.5 4.5V2.8h3v1.7M4.5 4.5l.6 8.7h5.8l.6-8.7M7 7v4M9 7v4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square"/></svg>',Eh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2.5 5.5h10M10 3l2.5 2.5L10 8M13.5 10.5h-10M6 8l-2.5 2.5L6 13" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square" stroke-linejoin="miter"/></svg>',Ah='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 14V2.5M4 3h8l-2 3 2 3H4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" stroke-linejoin="miter"/></svg>',wh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 14V2.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"/><path d="M4 3h8l-2 3 2 3H4Z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="miter"/></svg>',Uh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 4h4l1.3 1.5H14v7.5H2Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/><path d="M2 6.2h12" fill="none" stroke="currentColor" stroke-width="1.1"/></svg>',m_='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M1.5 6.5h4v3h-4zM10.5 2.5h4v3h-4zM10.5 10.5h4v3h-4zM5.5 8H8V4h2.5M8 8v4h2.5" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',sh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M6 1.5h4v3H6zM1.5 11.5h4v3h-4zM10.5 11.5h4v3h-4zM8 4.5V8H3.5v3.5M8 8h4.5v3.5" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',uh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M1.5 4.5h3v3h-3zM11.5 1.5h3v3h-3zM11.5 8.5h3v3h-3zM4.5 6h2.5V3h4.5M7 6v4h4.5" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',Rh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 9.5 4 3h8l2 6.5V13H2Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/><path d="M2 9.5h3.5l.8 1.7h3.4l.8-1.7H14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/></svg>',Ch='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 2.5h9v11h-9Z" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M5.5 5.5h5M5.5 8h5M5.5 10.5h3" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',Gh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 2.5h6l2.5 2.5v8.5H4Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/><path d="M10 2.5V5h2.5M6 8h4M6 10.5h4" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',th='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M8 1.8v1.6M8 12.6v1.6M1.8 8h1.6M12.6 8h1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M12.4 3.6l-1.1 1.1M4.7 11.3l-1.1 1.1" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square"/></svg>',Zx='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 13l.5-2.7L10.8 3l2.2 2.2-7.3 7.3L3 13ZM9.8 4l2.2 2.2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/></svg>',$h='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 2.2l1.8 3.7 4.1.6-3 2.9.7 4.1L8 11.6l-3.6 1.9.7-4.1-3-2.9 4.1-.6Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="miter"/></svg>',Nh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 2.2l1.8 3.7 4.1.6-3 2.9.7 4.1L8 11.6l-3.6 1.9.7-4.1-3-2.9 4.1-.6Z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="miter"/></svg>',Mh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 13V3M4 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" stroke-linejoin="miter"/></svg>',mb='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>',U_=3,_x=54,s_=8,u_=8,Xh=0.035,Ih=0.2,zh=650,dh=document.querySelector("#root"),an=ox(),wa=!1,tp=null,A=null,J=null,Q="",np=null,ix=null,kx=!1,sf="",Sc=!0,qb=!1,cp="",Ph=5,j_="bp-sidebar-open",q_="blueprint.canvas.direction";function Wh(){try{return localStorage.getItem(q_)==="横"?"横":"竖"}catch{return"竖"}}function Vh(o){try{localStorage.setItem(q_,o==="横"?"横":"竖")}catch{}}var Ub=Wh(),Lo=null,mr="",Qx=!1,br=!1,fp="feature",hx="",Tx=["requirement","design","develop","test","summary"],Lh={requirement:"需求",design:"设计",develop:"开发",test:"测试",summary:"总结","data-review":"数据变更核验"},gx=36,B_="bp-rail-dismissed",Ua=new Set,Fx="",yx="",Kp=null,uf=null,sr=!1,cc=null,Zr=!1,Yx=null,Kr=null,Ox=!1,Tr="",sa="",ua=null,s=new Set,Ra=null,Ca=null,R_=0,Rf=15000,Pp=null,mx=0,$p=null,Bp=null,Cf=0,xn=[],gp=!1,Xp=0,Ip=0,bo=1,jx=new Map,_p=new Map,Co=null,Ep=null,gb=!1,vp=[],ea=null,Ga="",ta=new Map,v_=0,Gr=[],qx="",C_=0,e_=0,Np=[],Bx="",na=new Map,Sx=!1,$a="",oi=null,er=[],Na="",Ex=!1,dr=new Map,Go=null,ur=!1,Ax=!1,_r=null,G_="",e=null,ep=!1,wx=!1,Wp=null,t_="",o0=1500,pi=15000,Mr=null,ca=o0,Xr=null,aa=o0,p0=!1,jr="",Ec=null,Xo=null,Jn=null,up=!1,Qr=null,sb=null,Nb=null,Ma="",Ux=!1,xa=null,jo=null,Po=null,Zn=null,$_=0,Bb,Yn,fa,vx,Ar,fn,ac,xc,ap,Jp,wr,ub,_a,hb,vb,Rr,jb,ia,tr,ex,Xa,fc,nr,of,lp,Ur,cr,Ob,pf,zp,Fo,_n,or,$r,rf,Fr=!1,Hh=null,ar,Dp,lr,qr,Nr,Rb,xr,bf,nf,Br,Qp,sn,Mp,ka,Ia,kn,cf,za,mn,af,_c,ic,da,Io,ip,Pa,xp,sx,Wa,ux,zo,Zp,Ac="",hn,Va,La,Mb,xf,jn,Up,Dr,Ir,Ha,Ka,Sb,Cb,Fp,Eb,ff,Tn,la,Yo,_f,ir,kr,pr,Xb,wp,Rp,kc,Vp,Vo,yp,pp,Do,Rx,qn,hc,Bn,ha,vn,Da,Ja,kp,Tc,Ab,sp,Cr,lo,hr,$o,So,yo,Gb,kf,wc,fr,eb,gn,Za,en,tb,rp,wb,oc,On,Cx,Qa,on,$b,qo,pn,Sn,pc,hf,En,An,rc,hp,Cp,Ko,Gp,dp,Fa,Uc,rn,wn,op,Er,bc,Tp,mo,eo,Jr,sc,bn;function _(o,p){let r=document.createElement("div");if(o)r.className=o;if(p!==void 0)r.textContent=p;return r}function N(o,p){let r=document.createElement("span");if(o)r.className=o;if(p!==void 0)r.textContent=p;return r}function M(o,p){let r=document.createElement("button");return r.type="button",r.className=p,r.textContent=o,r}function Ap(o,p,r){let b=M("",r);b.innerHTML=`<span class="bp-ic" aria-hidden="true">${o}</span><span class="bp-btn-label"></span>`;let n=b.querySelector(".bp-btn-label");if(n)n.textContent=p;return b}function r0(o,p){let r=o.querySelector(".bp-btn-label");if(r)r.textContent=p;else o.textContent=p}function Kh(o,p){let r=o.querySelector(".bp-ic");if(r)r.innerHTML=p}function ri(){if(!ap)return;let o=Ub==="横";r0(ap,o?"横排":"竖排"),Kh(ap,o?m_:sh),ap.title=o?"现在从左往右排，点一下改成从上往下":"现在从上往下排，点一下改成从左往右",ap.setAttribute("aria-label",o?"改成从上往下排":"改成从左往右排"),ap.setAttribute("aria-pressed",o?"true":"false")}function lh(){if(Ub=Ub==="横"?"竖":"横",Vh(Ub),ri(),Tr="",A)to(A);else Wb(gr());Ib()}function go(o,p){let r=document.createElement("label");r.className="bp-field";let b=document.createElement("span");return b.textContent=o,r.append(b,p),r}function Dh(){xg(),an.onDirectory((o)=>{tp=o}),an.onReady((o)=>{px(o,document.documentElement);let p=o.surface==="page";if(document.documentElement.classList.toggle("bp-surface-panel",!p),o.directory!==void 0)tp=o.directory;if(wa)return;if(wa=!0,Jh(),kT(),tc(),Gn(),Vr(),h0(),!p)an.setHeight(gh).catch(()=>{return});fo(),window.setInterval(()=>{fo()},kh),window.setInterval(()=>{YT()},hh)})}async function L(o,p,r){let b=await an.serviceRequest({method:o,path:p,body:r===void 0?void 0:JSON.stringify(r)}),n=null;if(b.body)try{n=JSON.parse(b.body)}catch{n=null}return{status:b.status,json:n}}function y(o){if(o&&typeof o==="object"){let p=o,r=typeof p.code==="string"?p.code:"",b=typeof p.message==="string"?p.message:"";if(r&&b)return`${r}（${b}）`;if(r)return r;if(b)return b}return String(o)}function F(o,p){if(o&&typeof o.error==="string"&&o.error)return o.detail?`${o.error}：${o.detail}`:o.error;return`HTTP ${p}`}function Jh(){let o=document.createElement("style");o.textContent=O_,document.head.append(o),Bb=_("bp-root");let p=_("bp-top bp-float-top");jb=M("","bp-logo"),jb.innerHTML='<span class="bp-logo-b">B</span>',jb.title="展开 / 收起项目侧栏",jb.setAttribute("aria-label","展开或收起项目侧栏"),ia=Ap(Uh,"项目列表","bp-float-btn bp-project-toggle"),ia.title="展开 / 收起项目侧栏";let r=_("bp-actions");fn=Ap(Jx,"新建独立节点","bp-btn bp-btn-primary bp-tool"),fn.title="新建独立节点",bc=Ap(Gh,"项目 brief","bp-btn bp-tool"),bc.title="编辑项目的目标、成果和规则（写入 .blueprint/项目记忆.md，节点开场会自动带上）",bc.setAttribute("aria-label","项目 brief"),ac=Ap(wf,"全部启动","bp-btn bp-tool"),ac.title="启动当前可见的全部节点",xc=Ap(Uf,"全部停止","bp-btn bp-tool"),xc.title="停止当前可见的全部节点",ap=Ap(m_,"横排","bp-btn bp-tool"),ri(),ap.addEventListener("click",lh),Jp=Ap(uh,"流程图","bp-btn bp-tool bp-flow-toggle"),Jp.title="流程图视图：按任务类型与阶段路线查看项目节点（项目有 .blueprint-flow/config.json 流程定义时可用）",Jp.hidden=!0,Jp.setAttribute("aria-pressed","false"),Jp.addEventListener("click",cT),ub=Ap(Aa,"回收站 (0)","bp-btn bp-tool"),ub.title="打开回收站",$b=Ap(Ch,"方案 (0)","bp-btn bp-tool"),$b.title="打开待确认方案（提案节点提出的新建 / 修改 / 删除）",tb=Ap(Rh,"收件箱 (0)","bp-btn bp-tool"),tb.title="打开收件箱（待处理的权限/表单与节点收件）",rc=Ap(th,"设置","bp-btn bp-tool"),rc.title="默认节点类型、默认模型与 prompt 模板",rc.setAttribute("aria-label","设置"),Yn=N("bp-live"),Yn.dataset.live="false",fa=N("bp-dot"),fa.dataset.status="idle",vx=N("bp-live-count","0"),Yn.append(fa,N("bp-live-label","LIVE"),vx),r.append(fn,ac,xc,Jp,ap,$b,ub,tb,bc,rc,Yn),p.append(jb,ia,r),Ar=_("bp-banner"),Ar.hidden=!0;let b=_("bp-body");try{if(localStorage.getItem(j_)==="0")Sc=!1}catch{}Bb.classList.toggle("bp-sidebar-collapsed",!Sc),_a=_("bp-sidebar");let n=_("bp-sidebar-head");n.append(N("bp-sidebar-title","项目"));let c=Mo("bp-icon-btn bp-sidebar-close",mb,"收起项目侧栏","收起项目侧栏");c.addEventListener("click",()=>ya(!1)),n.append(c);let a=_("bp-sidebar-section"),x=_("bp-sidebar-section-head");x.append(_("bp-sidebar-section-title","最近"));let f=M("打开已有项目…","bp-sidebar-open-btn");f.title="打开已有项目：输入包含 系统文档\\信息.db 的项目文件夹路径（支持 DSH / 原版 Blueprint 项目）",f.setAttribute("aria-label","打开已有项目"),f.addEventListener("click",jh),x.append(f),a.append(x),hb=_("bp-sidebar-list"),Rr=M("","bp-sidebar-more"),Rr.hidden=!0,a.append(hb,Rr);let i=_("bp-sidebar-section bp-sidebar-templates-section");i.append(_("bp-sidebar-section-title","模板")),vb=_("bp-sidebar-list"),i.append(vb),_a.append(n,a,i),Mp=document.createElement("aside"),Mp.className="bp-detail",Mp.hidden=!0;let h=_("bp-detail-head"),T=_("bp-detail-titlerow");Ia=N("bp-detail-num","N?"),kn=document.createElement("h2"),kn.className="bp-detail-title",La=Mo("bp-icon-btn bp-detail-edit-btn",Zx,"编辑节点名称与任务描述","编辑节点"),xf=Mo("bp-icon-btn bp-detail-close",mb,"关闭详情","关闭详情"),T.append(Ia,kn,La,xf);let O=_("bp-detail-statusrow");ka=N("bp-dot"),ka.dataset.status="idle",cf=_("bp-detail-status"),hf=_("bp-detail-meta"),O.append(ka,cf,hf),En=_("bp-detail-desc"),En.hidden=!0,An=_("bp-detail-lastnote"),An.hidden=!0,za=_("bp-detail-project"),mn=_("bp-detail-error"),mn.hidden=!0,af=_("bp-detail-error-text"),_c=M("重试","bp-btn bp-btn-primary bp-sm"),_c.title="清除失败状态并重新发送节点任务",mn.append(af,_c),ic=_("bp-detail-prompt");let S=_("bp-detail-model");da=_("bp-detail-model-text","当前模型：默认模型");let w=_("bp-detail-model-row");Io=document.createElement("select"),Io.className="bp-input bp-model-select",Io.setAttribute("aria-label","切换节点模型"),ip=document.createElement("select"),ip.className="bp-input bp-variant-select",ip.setAttribute("aria-label","切换思考强度"),w.append(Io,ip),S.append(da,w);let R=_("bp-detail-model bp-detail-agent");Pa=_("bp-detail-model-text",`当前类型：${Wo}`);let $=_("bp-detail-model-row");xp=document.createElement("select"),xp.className="bp-input bp-model-select",xp.setAttribute("aria-label","切换节点类型（OpenCode agent）"),$.append(xp),R.append(Pa,$),sx=_("bp-detail-model bp-detail-parent"),Wa=_("bp-detail-model-text","接在谁后面：无（独立节点）"),ux=_("bp-detail-model-row"),zo=document.createElement("select"),zo.className="bp-input bp-model-select",zo.setAttribute("aria-label","父节点（接在谁后面）"),ux.append(zo),Zp=_("bp-detail-edit-error"),Zp.hidden=!0,sx.append(Wa,ux,Zp),zo.addEventListener("change",()=>{PT()});let t=_("bp-detail-actions");hn=M("运行","bp-btn bp-btn-primary bp-sm"),Va=M("停止","bp-btn bp-sm"),Mb=M("删除节点","bp-btn bp-btn-danger bp-sm"),t.append(hn,Va,Mb),jn=_("bp-detail-edit"),jn.hidden=!0,Up=document.createElement("input"),Up.type="text",Up.className="bp-input",Up.maxLength=120,Up.autocomplete="off",Up.setAttribute("aria-label","节点名称"),Dr=document.createElement("textarea"),Dr.className="bp-textarea",Dr.rows=3,Dr.setAttribute("aria-label","任务描述"),Ir=_("bp-detail-edit-error"),Ir.hidden=!0;let l=_("bp-detail-actions");Ha=M("保存","bp-btn bp-btn-primary bp-sm"),Ka=M("取消","bp-btn bp-sm"),l.append(Ha,Ka),jn.append(go("名称",Up),go("任务描述",Dr),Ir,l),Sb=_("bp-delete-confirm"),Sb.hidden=!0;let I=document.createElement("label");I.className="bp-check",Cb=document.createElement("input"),Cb.type="checkbox",I.append(Cb,N("","同时删除 OpenCode 会话")),Sb.append(I,_("bp-delete-confirm-hint","节点会进入回收站，可在回收站恢复。"));let W=document.createElement("details");W.className="bp-detail-info";let Y=document.createElement("summary");Y.textContent="节点信息（任务描述 / 模型 / 类型 / 父节点）",W.append(Y,ic,S,R,sx),h.append(T,O,En,An,za,t,mn,jn,Sb,W),Eb=_("bp-detail-receipts bp-receipts-section"),Eb.hidden=!0,ff=_("bp-inbox-section-title","待它回话 / 待处理"),Tn=_("bp-detail-receipts-error"),Tn.hidden=!0,la=_("bp-receipts-list"),Eb.append(ff,Tn,la),Fp=_("bp-pending"),Fp.hidden=!0,wp=_("bp-messages"),Yo=_("bp-liveout"),Yo.hidden=!0;let _o=_("bp-liveout-head");_f=N("bp-liveout-title","实时输出"),_o.append(_f),ir=_("bp-liveout-tools"),ir.hidden=!0,pr=document.createElement("details"),pr.className="bp-liveout-reason",pr.hidden=!0;let so=document.createElement("summary");so.textContent="思考过程",Xb=_("bp-liveout-reason-body"),pr.append(so,Xb),kr=_("bp-liveout-text"),Yo.append(_o,ir,pr,kr);let ko=_("bp-composer");Rp=document.createElement("textarea"),Rp.className="bp-textarea",Rp.rows=2,Rp.placeholder="给这个节点发消息…（Ctrl+Enter 发送）",Rp.setAttribute("aria-label","发送给节点的消息"),kc=Ap(Mh,"发送","bp-btn bp-btn-primary bp-send"),kc.title="发送（Ctrl+Enter）",ko.append(Rp,kc),Mp.append(h,Eb,Fp,wp,Yo,ko),Vp=_("bp-canvas-wrap"),Vo=_("bp-canvas"),yp=_("bp-canvas-inner"),pp=document.createElementNS("http://www.w3.org/2000/svg","svg"),pp.setAttribute("class","bp-edges"),pp.style.display="none",Do=_("bp-nodes"),yp.append(pp,Do),Vo.append(yp),tr=_("bp-rail"),tr.hidden=!0;let oo=_("bp-rail-head");ex=N("bp-rail-title","待你 0"),Xa=N("bp-rail-title bp-rail-confirm","待确认 0"),oo.append(ex,Xa),fc=_("bp-rail-list"),tr.append(oo,fc),Rx=_("bp-zoom"),Bn=M("+","bp-zoom-btn"),Bn.title="放大",Bn.setAttribute("aria-label","放大画布"),hc=N("bp-zoom-label","100%"),hc.title="双击适应画布",qn=M("−","bp-zoom-btn"),qn.title="缩小",qn.setAttribute("aria-label","缩小画布"),ha=M("适应","bp-zoom-btn bp-zoom-fit"),ha.title="缩放到能看全所有节点（已能看全时重置 100%）",Rx.append(Bn,hc,qn,ha),wr=_("bp-flow-bar"),wr.hidden=!0,vn=_("bp-empty"),vn.hidden=!0;let Eo=_("bp-empty-card"),Z=M("新建独立节点","bp-btn bp-btn-primary");Da=_("bp-empty-title","画布还是空的"),Ja=_("bp-empty-sub","新建一个节点，把一句话交给一个 agent，让它开始工作。"),Eo.append(Da,Ja,Z),vn.append(Eo),Vp.append(Vo,p,tr,wr,Rx,vn),b.append(_a,Mp,Vp),kp=_("bp-modal-backdrop"),kp.hidden=!0;let q=_("bp-modal");q.setAttribute("role","dialog"),q.setAttribute("aria-modal","true"),Tc=_("bp-modal-title","新建节点"),Tc.id="bp-modal-title",Ab=_("bp-modal-parent-hint"),Ab.hidden=!0,sp=document.createElement("input"),sp.type="text",sp.className="bp-input",sp.placeholder="例如：调研登录流程",sp.maxLength=120,sp.autocomplete="off",Cr=document.createElement("textarea"),Cr.className="bp-textarea",Cr.rows=4,Cr.placeholder="节点启动时会把这个任务描述发给 agent…",lo=document.createElement("select"),lo.className="bp-input",lo.setAttribute("aria-label","项目目录"),lo.title="节点所属的项目目录（OpenCode 会话将在此目录打开）",Er=document.createElement("textarea"),Er.className="bp-textarea bp-new-brief",Er.rows=2,Er.maxLength=S_,Er.placeholder="可选：项目的目标、要交付的成果和规则。仅当所选目录还没有项目记忆时写入，已有内容不会被覆盖。",Er.setAttribute("aria-label","项目目标 / 规则（brief，可选）"),hr=document.createElement("select"),hr.className="bp-input",op=document.createElement("select"),op.className="bp-input",op.setAttribute("aria-label","prompt 模板"),$o=document.createElement("select"),$o.className="bp-input",$o.setAttribute("aria-label","节点类型（OpenCode agent）"),So=document.createElement("select"),So.className="bp-input",So.setAttribute("aria-label","模型"),yo=document.createElement("select"),yo.className="bp-input",yo.setAttribute("aria-label","思考强度"),yo.disabled=!0,Gb=_("bp-modal-error"),Gb.hidden=!0;let G=_("bp-modal-actions");kf=M("取消","bp-btn"),wc=M("创建","bp-btn bp-btn-primary"),G.append(kf,wc),q.append(Tc,Ab,go("名称",sp),go("模板",op),go("任务描述",Cr),go("项目目录",lo),go("项目目标 / 规则（brief，可选）",Er),go("父节点",hr),go("节点类型",$o),go("模型",So),go("思考强度",yo),Gb,G),kp.append(q),fr=_("bp-modal-backdrop"),fr.hidden=!0;let u=_("bp-modal bp-trash-modal");u.setAttribute("role","dialog"),u.setAttribute("aria-modal","true");let wo=_("bp-trash-head");wo.append(_("bp-modal-title","回收站")),en=M("×","bp-icon-btn"),en.title="关闭回收站",en.setAttribute("aria-label","关闭回收站"),wo.append(en),eb=_("bp-trash-list");let Jo=_("bp-trash-foot"),U=_("bp-trash-foot-row"),m=document.createElement("label");m.className="bp-check",gn=document.createElement("input"),gn.type="checkbox",m.append(gn,N("","同时删除 OpenCode 会话")),Za=M("清空回收站","bp-btn bp-btn-danger bp-sm"),U.append(m,Za),Jo.append(U,_("bp-delete-confirm-hint","「彻底删除」和「清空回收站」会遵循这个勾选项；「恢复」不受影响。")),u.append(wo,eb,Jo),fr.append(u),rp=_("bp-modal-backdrop"),rp.hidden=!0;let po=_("bp-modal bp-inbox-modal");po.setAttribute("role","dialog"),po.setAttribute("aria-modal","true");let B=_("bp-inbox-head");B.append(_("bp-modal-title","收件箱")),oc=M("×","bp-icon-btn"),oc.title="关闭收件箱",oc.setAttribute("aria-label","关闭收件箱"),B.append(oc),On=_("bp-modal-error"),On.hidden=!0,wb=_("bp-inbox-list"),Cx=_("bp-receipts-section"),Qa=_("bp-inbox-section-title","节点收件（0）"),on=_("bp-receipts-list"),Cx.append(Qa,on),po.append(B,On,wb,Cx),rp.append(po),qo=_("bp-modal-backdrop"),qo.hidden=!0;let ao=_("bp-modal bp-proposals-modal");ao.setAttribute("role","dialog"),ao.setAttribute("aria-modal","true");let H=_("bp-inbox-head");H.append(_("bp-modal-title","待确认方案")),pc=M("×","bp-icon-btn"),pc.title="关闭待确认方案",pc.setAttribute("aria-label","关闭待确认方案"),H.append(pc),Sn=_("bp-modal-error"),Sn.hidden=!0,pn=_("bp-proposals-list"),ao.append(H,Sn,pn),qo.append(ao),hp=_("bp-modal-backdrop"),hp.hidden=!0;let Uo=_("bp-modal bp-settings-modal");Uo.setAttribute("role","dialog"),Uo.setAttribute("aria-modal","true");let D=_("bp-trash-head");D.append(_("bp-modal-title","设置")),rn=M("×","bp-icon-btn"),rn.title="关闭设置",rn.setAttribute("aria-label","关闭设置"),D.append(rn),Cp=document.createElement("select"),Cp.className="bp-input",Cp.setAttribute("aria-label","默认节点类型（OpenCode agent）"),Ko=document.createElement("select"),Ko.className="bp-input bp-model-select",Ko.setAttribute("aria-label","默认模型"),Gp=document.createElement("select"),Gp.className="bp-input bp-variant-select",Gp.setAttribute("aria-label","默认思考强度"),Gp.disabled=!0;let co=_("bp-detail-model-row");co.append(Ko,Gp);let v=_("bp-settings-templates"),mp=_("bp-trash-head");mp.append(_("bp-modal-title bp-settings-subtitle","Prompt 模板")),Fa=M("+ 添加模板","bp-btn bp-sm"),mp.append(Fa),dp=_("bp-settings-template-list"),v.append(mp,_("bp-delete-confirm-hint","新建节点时可选用模板，把内容填入「任务描述」后再修改。名称最多 80 字，最多 20 条。"),dp),wn=_("bp-modal-error"),wn.hidden=!0;let Hp=_("bp-modal-actions");Uc=M("保存","bp-btn bp-btn-primary"),Hp.append(Uc),Uo.append(D,go("默认节点类型",Cp),go("默认模型",co),v,wn,Hp),hp.append(Uo),Tp=_("bp-modal-backdrop"),Tp.hidden=!0;let Bo=_("bp-modal bp-brief-modal");Bo.setAttribute("role","dialog"),Bo.setAttribute("aria-modal","true");let jp=_("bp-trash-head");jp.append(_("bp-modal-title","项目 brief（项目记忆）")),bn=M("×","bp-icon-btn"),bn.title="关闭项目 brief",bn.setAttribute("aria-label","关闭项目 brief"),jp.append(bn),mo=document.createElement("select"),mo.className="bp-input",mo.setAttribute("aria-label","选择项目"),eo=document.createElement("textarea"),eo.className="bp-textarea bp-brief-textarea",eo.rows=10,eo.maxLength=S_,eo.placeholder=`写这个项目的目标、要交付的成果、必须遵守的规则…
每个节点第一次启动的【开场】会自动带上这份内容。`,eo.setAttribute("aria-label","项目 brief 内容"),Jr=_("bp-brief-status"),Jr.hidden=!0;let Nn=_("bp-modal-actions");sc=M("保存","bp-btn bp-btn-primary"),Nn.append(sc),Bo.append(jp,go("项目",mo),_("bp-delete-confirm-hint","每个节点第一次启动的【开场】会自动带上这份目标、成果和规则；内容保存在所选目录的 .blueprint/项目记忆.md。"),go("项目 brief 内容",eo),Jr,Nn),Tp.append(Bo),nr=_("bp-modal-backdrop"),nr.hidden=!0;let bb=_("bp-modal bp-project-modal");bb.setAttribute("role","dialog"),bb.setAttribute("aria-modal","true");let nb=_("bp-trash-head");of=_("bp-modal-title","编辑项目"),pf=Mo("bp-icon-btn",mb,"关闭","关闭编辑项目"),nb.append(of,pf),lp=document.createElement("input"),lp.type="text",lp.className="bp-input",lp.maxLength=80,lp.autocomplete="off",lp.placeholder="显示名称（留空则用目录名）",Ur=document.createElement("textarea"),Ur.className="bp-textarea",Ur.rows=3,Ur.maxLength=200,Ur.placeholder="项目简介 / 备注（可选，最多 200 字）",cr=_("bp-modal-error"),cr.hidden=!0;let cb=_("bp-modal-actions");Ob=M("保存","bp-btn bp-btn-primary"),cb.append(Ob),bb.append(nb,go("显示名称",lp),go("描述",Ur),cr,cb),nr.append(bb),zp=_("bp-modal-backdrop"),zp.hidden=!0;let ab=_("bp-modal bp-project-modal");ab.setAttribute("role","dialog"),ab.setAttribute("aria-modal","true");let Vb=_("bp-trash-head");Vb.append(_("bp-modal-title","打开已有项目")),rf=Mo("bp-icon-btn",mb,"关闭","关闭打开项目"),Vb.append(rf),Fo=document.createElement("input"),Fo.type="text",Fo.className="bp-input",Fo.maxLength=500,Fo.autocomplete="off",Fo.spellcheck=!1,Fo.placeholder="项目文件夹绝对路径（例如 D:\\…\\projects\\Blueprint Flow V2）",Fo.setAttribute("aria-label","项目文件夹路径"),or=_("bp-open-project-candidates"),or.hidden=!0,_n=_("bp-modal-error"),_n.hidden=!0;let Mn=_("bp-modal-actions");$r=M("打开","bp-btn bp-btn-primary"),Mn.append($r),ab.append(Vb,go("项目文件夹路径",Fo),_("bp-delete-confirm-hint","选择包含 系统文档\\信息.db 的项目根目录（DSH / 原版 Blueprint 项目也可直接打开）。打开只登记项目，不会自动启动会话或改动已有节点数据。"),or,_n,Mn),zp.append(ab),ar=_("bp-modal-backdrop"),ar.hidden=!0;let Lr=_("bp-modal bp-template-modal");Lr.setAttribute("role","dialog"),Lr.setAttribute("aria-modal","true");let Xn=_("bp-trash-head");Xn.append(_("bp-modal-title","新建模板")),Rb=Mo("bp-icon-btn",mb,"关闭","关闭新建模板"),Xn.append(Rb),Dp=document.createElement("input"),Dp.type="text",Dp.className="bp-input",Dp.maxLength=80,Dp.autocomplete="off",Dp.placeholder="模板名称",lr=document.createElement("textarea"),lr.className="bp-textarea",lr.rows=5,lr.placeholder="模板内容：新建节点选中后会原样填入「任务描述」，仍可修改",qr=_("bp-modal-error"),qr.hidden=!0;let xb=_("bp-modal-actions");Nr=M("保存","bp-btn bp-btn-primary"),xb.append(Nr),Lr.append(Xn,go("模板名称",Dp),go("模板内容",lr),qr,xb),ar.append(Lr),xr=_("bp-modal-backdrop"),xr.hidden=!0;let fb=_("bp-modal bp-confirm-modal");fb.setAttribute("role","dialog"),fb.setAttribute("aria-modal","true");let In=_("bp-trash-head");bf=_("bp-modal-title","确认"),sn=Mo("bp-icon-btn",mb,"关闭","取消"),In.append(bf,sn),nf=_("bp-confirm-text"),Br=_("bp-modal-error"),Br.hidden=!0;let Lb=_("bp-modal-actions");Qp=M("确认","bp-btn bp-btn-danger"),Lb.append(Qp),fb.append(In,nf,Br,Lb),xr.append(fb),Bb.append(Ar,b,kp,fr,rp,qo,hp,Tp,nr,zp,ar,xr),dh.replaceChildren(Bb),Zh(Z),yr()}function Zh(o){fn.addEventListener("click",()=>ga()),o.addEventListener("click",()=>ga()),jb.addEventListener("click",()=>ya(!Sc)),ia.addEventListener("click",()=>ya(!Sc)),Rr.addEventListener("click",()=>{qb=!qb,cp="",Sp()}),ac.addEventListener("click",()=>void L_("start-all")),xc.addEventListener("click",()=>void L_("stop-all")),pf.addEventListener("click",Qn),Ob.addEventListener("click",()=>void Gx()),nr.addEventListener("mousedown",(p)=>{if(p.target===nr&&!s.has("project-meta"))Qn()}),lp.addEventListener("keydown",(p)=>{if(p.key==="Enter")p.preventDefault(),Gx();else if(p.key==="Escape")p.preventDefault(),Qn()}),Ur.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),Gx();else if(p.key==="Escape")p.preventDefault(),Qn()}),rf.addEventListener("click",()=>ba()),$r.addEventListener("click",()=>void M_()),zp.addEventListener("mousedown",(p)=>{if(p.target===zp&&!Fr)ba()}),Fo.addEventListener("keydown",(p)=>{if(p.key==="Enter")p.preventDefault(),M_();else if(p.key==="Escape")p.preventDefault(),ba()}),Rb.addEventListener("click",Fn),ar.addEventListener("mousedown",(p)=>{if(p.target===ar&&!sr)Fn()}),Nr.addEventListener("click",()=>void tx()),Dp.addEventListener("keydown",(p)=>{if(p.key==="Enter")p.preventDefault(),tx();else if(p.key==="Escape")p.preventDefault(),Fn()}),lr.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),tx();else if(p.key==="Escape")p.preventDefault(),Fn()}),sn.addEventListener("click",$x),xr.addEventListener("mousedown",(p)=>{if(p.target===xr&&!Zr)$x()}),Qp.addEventListener("click",()=>void oT()),xf.addEventListener("click",()=>uc()),hn.addEventListener("click",()=>{if(J)yn(J,"run")}),_c.addEventListener("click",()=>{if(J)yn(J,"run")}),Va.addEventListener("click",()=>{if(J)yn(J,"stop")}),La.addEventListener("click",vT),Ha.addEventListener("click",()=>void zx()),Ka.addEventListener("click",Ix),Up.addEventListener("keydown",(p)=>{if(p.key==="Enter")p.preventDefault(),zx();else if(p.key==="Escape")p.preventDefault(),Ix()}),Dr.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),zx();else if(p.key==="Escape")p.preventDefault(),Ix()}),Mb.addEventListener("click",BT),Cb.addEventListener("change",()=>qT()),ub.addEventListener("click",og),en.addEventListener("click",dx),Za.addEventListener("click",()=>void ng()),fr.addEventListener("mousedown",(p)=>{if(p.target===fr)dx()}),tb.addEventListener("click",Ef),oc.addEventListener("click",Px),rp.addEventListener("mousedown",(p)=>{if(p.target===rp)Px()}),$b.addEventListener("click",K_),pc.addEventListener("click",Vx),qo.addEventListener("mousedown",(p)=>{if(p.target===qo)Vx()}),kc.addEventListener("click",()=>void H_()),Rp.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),H_()}),Do.addEventListener("click",(p)=>{if(gb){gb=!1,p.stopPropagation();return}let r=p.target;if(!r)return;if(r.closest("[data-proposal-id]")&&!r.closest("[data-node-id]")){K_();return}let c=r.closest("[data-node-id]")?.dataset.nodeId;if(!c)return;let a=r.closest("[data-action]");if(a){let x=a.dataset.action,f=A?.nodes.find((i)=>i.id===c);if(x==="run")yn(c,"run");else if(x==="stop")yn(c,"stop");else if(x==="flag")WT(c);else if(x==="delete")Zi(c,!1);else if(x==="switch-agent")ti(c,a);else if(x==="versions")JT(c);else if(x==="add-child")ga({parentId:c,directory:f?.directory??null});return}ja(c)}),Do.addEventListener("keydown",(p)=>{if(p.key!=="Enter"&&p.key!==" ")return;let r=p.target;if(!r||r.closest("[data-action]"))return;let n=r.closest("[data-node-id]")?.dataset.nodeId;if(!n)return;p.preventDefault(),ja(n)}),Vo.addEventListener("click",(p)=>{if(gb){gb=!1;return}if(p.target===Vo||p.target===yp||p.target===Do)uc()}),hT(),qn.addEventListener("click",()=>{let p=Vo.getBoundingClientRect();Nx(bo-E_,p.width/2,p.height/2)}),Bn.addEventListener("click",()=>{let p=Vo.getBoundingClientRect();Nx(bo+E_,p.width/2,p.height/2)}),ha.addEventListener("click",()=>Ib()),hc.addEventListener("dblclick",()=>Ib()),window.addEventListener("resize",()=>yi()),Vo.addEventListener("wheel",(p)=>{p.preventDefault();let r=Vo.getBoundingClientRect();Nx(bo*(p.deltaY>0?0.9:1.1),p.clientX-r.left,p.clientY-r.top)},{passive:!1}),Io.addEventListener("change",()=>{Ai(""),z_()}),ip.addEventListener("change",()=>void z_()),xp.addEventListener("change",()=>void MT()),So.addEventListener("change",()=>{zb={key:So.value,variant:""},Ei("")}),yo.addEventListener("change",()=>{zb={key:So.value,variant:yo.value}}),$o.addEventListener("change",()=>{Rc=$o.value}),op.addEventListener("change",Af),kf.addEventListener("click",Oa),wc.addEventListener("click",()=>void lx()),kp.addEventListener("mousedown",(p)=>{if(p.target===kp)Oa()}),rc.addEventListener("click",()=>void ak()),rn.addEventListener("click",Lx),Uc.addEventListener("click",()=>void tg()),Fa.addEventListener("click",Rg),Ko.addEventListener("change",()=>rk()),hp.addEventListener("mousedown",(p)=>{if(p.target===hp)Lx()}),bc.addEventListener("click",()=>void Mg()),bn.addEventListener("click",Hx),sc.addEventListener("click",()=>void Ig()),mo.addEventListener("change",()=>void Xg(mo.value)),eo.addEventListener("input",()=>{Ec=eo.value,rr(null)}),Tp.addEventListener("mousedown",(p)=>{if(p.target===Tp)Hx()}),sp.addEventListener("keydown",(p)=>{if(p.key==="Enter")p.preventDefault(),lx()}),Cr.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),lx()}),document.addEventListener("keydown",(p)=>{if(p.key==="Escape"&&!kp.hidden)p.preventDefault(),Oa();else if(p.key==="Escape"&&!fr.hidden)p.preventDefault(),dx();else if(p.key==="Escape"&&!rp.hidden)p.preventDefault(),Px();else if(p.key==="Escape"&&!qo.hidden)p.preventDefault(),Vx();else if(p.key==="Escape"&&!hp.hidden)p.preventDefault(),Lx();else if(p.key==="Escape"&&!Tp.hidden)p.preventDefault(),Hx();else if(p.key==="Escape"&&!nr.hidden){if(p.preventDefault(),!s.has("project-meta"))Qn()}else if(p.key==="Escape"&&!zp.hidden){if(p.preventDefault(),!Fr)ba()}else if(p.key==="Escape"&&!ar.hidden){if(p.preventDefault(),!sr)Fn()}else if(p.key==="Escape"&&!xr.hidden){if(p.preventDefault(),!Zr)$x()}})}function Tf(){let o=Ra??Ca?.text??null,p=Ra?"error":Ca?.kind??"error";if(!o){Ar.hidden=!0,Ar.textContent="",delete Ar.dataset.kind;return}Ar.hidden=!1,Ar.textContent=o,Ar.dataset.kind=p}function gc(o){if(Ra===o)return;Ra=o,Tf()}function V(o,p="error",r=6000){Ca={text:o,kind:p},Tf(),window.clearTimeout(R_),R_=window.setTimeout(()=>{Ca=null,Tf()},r)}async function fo(){if(!wa||Ox)return;Ox=!0;try{let o;try{o=await L("GET","/state")}catch(p){gc(`服务不可用：${y(p)}`);return}if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.nodes))gc(null),to({nodes:o.json.nodes,liveCount:typeof o.json.liveCount==="number"?o.json.liveCount:0,...typeof o.json.trashCount==="number"?{trashCount:o.json.trashCount}:{},...typeof o.json.inboxCount==="number"?{inboxCount:o.json.inboxCount}:{},...typeof o.json.receiptCount==="number"?{receiptCount:o.json.receiptCount}:{}});else{let p=o.json??{};if(gc(`读取状态失败：${F(p,o.status)}`),Array.isArray(p.nodes))to({nodes:p.nodes,liveCount:typeof p.liveCount==="number"?p.liveCount:0,...typeof(o.json??{}).trashCount==="number"?{trashCount:o.json.trashCount}:{},...typeof(o.json??{}).inboxCount==="number"?{inboxCount:o.json.inboxCount}:{},...typeof(o.json??{}).receiptCount==="number"?{receiptCount:o.json.receiptCount}:{}})}if(J){await c0(J);let p=A?.nodes.find((r)=>r.id===J);if(p&&(p.pendingCount??0)>0)await di(J);else ZT();await Bi()}tn(),i0(),Vr(!0)}finally{Ox=!1}}function to(o){if(A=o,vx.textContent=String(o.liveCount),Yn.dataset.live=o.liveCount>0?"true":"false",fa.dataset.status=o.liveCount>0?"running":"idle",typeof o.trashCount==="number")Cf=o.trashCount,Qi();if(typeof o.inboxCount==="number")v_=o.inboxCount;if(typeof o.receiptCount==="number")e_=o.receiptCount;a0(),Sp();let p=ai(),r=gr();if(jo&&!r.some((n)=>n.id===jo.nodeId))vr();if(Po&&!r.some((n)=>n.id===Po.nodeId))Ba(!0);if(J&&!o.nodes.some((n)=>n.id===J))uc();else if(J&&!r.some((n)=>n.id===J))uc();let b=r.length>0||Wr();if(vn.hidden=b,Do.hidden=!b,pp.style.display=b?"":"none",Q)Da.textContent="该项目暂无节点",Ja.textContent="当前项目过滤后没有节点；切换到「全部项目」查看全部，或把新节点建到该项目。";else Da.textContent="画布还是空的",Ja.textContent="新建一个节点，把一句话交给一个 agent，让它开始工作。";if(Wb(r),Op(),no(),$n(),p)Ib()}function gr(){let o=A?.nodes??[];if(!Q)return o;return o.filter((p)=>(p.directory??Yp)===Q)}function ya(o){if(Sc=o,Bb)Bb.classList.toggle("bp-sidebar-collapsed",!o);try{localStorage.setItem(j_,o?"1":"0")}catch{}cp="",Sp()}function Gf(o){return(o.displayName||o.name||Pr(o.directory)).trim()}function Qh(o){let p=(o.description??"").trim();if(p)return p;return o.directory}function Fh(){let o=Array.isArray(np)?[...np]:[];if(tp&&!o.some((p)=>p.directory===tp))o.push({directory:tp,name:Pr(tp),displayName:Pr(tp),description:"",starred:!1,nodeCount:0});return o}function N_(o){if(Q=o,sf="",cp="",x0(),A)to(A);else Sp(),ai();if(tn(),o)L("PATCH","/projects",{directory:o,touch:!0}).then(()=>Vr(!0)).catch(()=>{return});if(typeof window.matchMedia==="function"&&window.matchMedia("(max-width: 760px)").matches)ya(!1)}function yh(o){let p=String(o??"").split(/\r?\n/).map((r)=>r.trim()).find(Boolean)??"";return p.length>48?`${p.slice(0,48)}…`:p||"（空模板）"}function Sp(){if(!hb||!_a)return;let o=Fh();if(Q&&!o.some((h)=>h.directory===Q))Q="";let p=Xo?.templates??[],r=(A?.nodes??[]).length,b=JSON.stringify([o,tp,Q,qb,p,r]);if(b===cp)return;cp=b,hb.replaceChildren();let n=_("bp-sidebar-item bp-sidebar-all"+(Q===""?" is-active":"")),c=M("","bp-sidebar-item-main");c.append(N("bp-sidebar-item-name","全部项目"));let a=(A?.nodes??[]).length;c.append(N("bp-sidebar-item-sub",`${a} 个节点`)),c.addEventListener("click",()=>N_("")),n.append(c);let x=Ph,f=qb?o:o.slice(0,x);if(o.length>0)hb.append(n);else hb.append(n);for(let h of f){let T=Gf(h),O=_("bp-sidebar-item"+(Q===h.directory?" is-active":""));O.title=h.directory;let S=M("","bp-sidebar-item-main"),w=N("bp-sidebar-item-name",T),R=N("bp-sidebar-item-sub",`${Qh(h)}${h.nodeCount>0?` · ${h.nodeCount}`:""}`);S.append(w,R),S.addEventListener("click",()=>N_(h.directory));let $=_("bp-sidebar-item-ops"),t=Mo("bp-side-op",Zx,`编辑项目「${T}」`,`编辑项目 ${T}`);t.addEventListener("click",(Y)=>{Y.stopPropagation(),Yh(h)});let l=h.starred===!0,I=Mo("bp-side-op bp-side-star"+(l?" is-on":""),l?Nh:$h,l?`取消星标「${T}」`:`给「${T}」加星标`,l?"取消星标":"设为星标");I.setAttribute("aria-pressed",l?"true":"false"),I.addEventListener("click",(Y)=>{Y.stopPropagation(),mh(h)});let W=Mo("bp-side-op bp-side-op-danger",Aa,`删除项目「${T}」`,`删除项目 ${T}`);W.addEventListener("click",(Y)=>{Y.stopPropagation(),Bh(h)}),$.append(t,I,W),O.append(S,$),hb.append(O)}if(o.length>x)Rr.hidden=!1,Rr.textContent=qb?"收起":`还有 ${o.length-x} 个`,Rr.title=qb?"收起项目列表":`展开其余 ${o.length-x} 个项目`;else Rr.hidden=!0,Rr.textContent="";vb.replaceChildren();let i=M("","bp-template-card bp-template-add");if(i.innerHTML='<span class="bp-template-add-plus">＋</span><span>新建模板</span>',i.title="新建一个 prompt 模板（保存在设置里）",i.addEventListener("click",vh),vb.append(i),p.length===0)vb.append(_("bp-sidebar-empty","还没有模板"));else p.forEach((h,T)=>{let O=_("bp-template-card"),S=M("","bp-template-card-main");S.append(N("bp-template-card-name",h.name),N("bp-template-card-sub",yh(h.prompt))),S.title=`${h.name}
— 点击用这个模板新建独立节点`,S.addEventListener("click",()=>{ga({directory:Q||null,templateIndex:T})});let w=_("bp-sidebar-item-ops"),R=Mo("bp-side-op",Zx,`编辑模板「${h.name}」（打开设置）`,`编辑模板 ${h.name}`);R.addEventListener("click",(t)=>{t.stopPropagation(),ak()});let $=Mo("bp-side-op bp-side-op-danger",Aa,`删除模板「${h.name}」`,`删除模板 ${h.name}`);$.addEventListener("click",(t)=>{t.stopPropagation(),eh(T,h.name)}),w.append(R,$),O.append(S,w),vb.append(O)})}function Yh(o){yx=o.directory,Kp=null,of.textContent=`编辑项目 · ${o.name}`,lp.value=o.displayName&&o.displayName!==o.name?o.displayName:o.displayName||o.name,Ur.value=o.description??"",cr.hidden=!0,cr.textContent="",nr.hidden=!1,window.setTimeout(()=>lp.focus(),0)}function Qn(){if(s.has("project-meta"))return;nr.hidden=!0,Kp=null,cr.hidden=!0}async function Gx(){if(s.has("project-meta")||!yx)return;let o=lp.value.trim(),p=Ur.value.trim();if(o.length>80)Kp="显示名称不能超过 80 字";else if(p.length>200)Kp="描述不能超过 200 字";else Kp=null;if(Kp){cr.textContent=Kp,cr.hidden=!1;return}let r=yx;s.add("project-meta"),Ob.disabled=!0,Ob.textContent="保存中…";try{let b=await L("PATCH","/projects",{directory:r,displayName:o||null,description:p||null});if(b.status>=200&&b.status<300){s.delete("project-meta"),nr.hidden=!0,await Vr(!0),cp="",Sp(),V("项目信息已保存","ok",3000);return}Kp=`保存失败：${F(b.json??{},b.status)}`}catch(b){Kp=`保存失败：${y(b)}`}finally{s.delete("project-meta"),Ob.disabled=!1,Ob.textContent="保存"}cr.textContent=Kp??"",cr.hidden=!Kp}async function mh(o){let p=o.starred!==!0;try{let r=await L("PATCH","/projects",{directory:o.directory,starred:p});if(r.status>=200&&r.status<300)await Vr(!0),cp="",Sp();else V(`星标失败：${F(r.json??{},r.status)}`,"error")}catch(r){V(`星标失败：${y(r)}`,"error")}}function Tb(o){if(Hh=o,!_n)return;_n.textContent=o??"",_n.hidden=!o}function jh(){Fr=!1,Tb(null),Fo.value="",or.hidden=!0,or.replaceChildren(),$r.disabled=!1,$r.textContent="打开",zp.hidden=!1,window.setTimeout(()=>Fo.focus(),0),qh()}function ba(){if(Fr)return;zp.hidden=!0,Tb(null)}async function qh(){try{let o=await L("GET","/projects/dsh");if(!zp||zp.hidden)return;let p=o.status>=200&&o.status<300&&Array.isArray(o.json?.candidates)?o.json.candidates:[];if(or.replaceChildren(),p.length===0){or.hidden=!0;return}or.hidden=!1,or.append(_("bp-delete-confirm-hint","在 DSH 项目存储里找到的项目（点击填入路径）："));for(let r of p){let b=typeof r.directory==="string"?r.directory:"";if(!b)continue;let n=typeof r.name==="string"&&r.name?r.name:Pr(b),c=M(`${n} — ${b}`,"bp-open-project-candidate");c.title=r.registered===!0?`已登记的项目：${b}`:`填入路径：${b}`,c.addEventListener("click",()=>{Fo.value=b,Fo.focus()}),or.append(c)}}catch{}}async function M_(){if(Fr)return;let o=Fo.value.trim();if(!o){Tb("请输入项目文件夹路径");return}Fr=!0,$r.disabled=!0,$r.textContent="打开中…",Tb(null);try{let p=await L("POST","/projects/open",{directory:o});if(p.status>=200&&p.status<300&&p.json?.ok===!0&&p.json?.project){let r=p.json.project;if(await Vr(!0),Q=Array.isArray(np)&&np.some((n)=>n.directory===r.directory)?r.directory:"",sf="",cp="",x0(),tn(),Fr=!1,zp.hidden=!0,Tb(null),A)to(A);else Sp();fo(),V(`已打开项目「${Gf(r)}」`,"ok",3000);return}Tb(`打开失败：${F(p.json??{},p.status)}`)}catch(p){Tb(`打开失败：${y(p)}`)}finally{Fr=!1,$r.disabled=!1,$r.textContent="打开"}}function Bh(o){let p=Gf(o),r=o.directory;bi({title:"删除项目",text:`删除项目「${p}」会把项目下 ${o.nodeCount} 个节点移入回收站，并同时删除该项目的 OpenCode 会话（节点会话与项目父会话）；不删除磁盘文件。回收站里的节点可恢复，但恢复后需要重新开始会话（会新建项目父会话与节点会话）。`,confirmLabel:"删除项目与会话",danger:!0,action:async()=>{let b=await L("DELETE","/projects",{directory:r});if(!(b.status>=200&&b.status<300))throw Error(F(b.json??{},b.status));if(Q===r)Q="",x0(),tn();await Vr(!0),cp="",Sp(),fo(),V(`已移除 ${b.json?.removed??0} 个节点到回收站`,"ok",4000)}})}function vh(){uf=null,sr=!1,Dp.value="",lr.value="",qr.hidden=!0,qr.textContent="",Nr.disabled=!1,Nr.textContent="保存",Rb.disabled=!1,ar.hidden=!1,window.setTimeout(()=>Dp.focus(),0)}function Fn(){if(sr)return;ar.hidden=!0,uf=null}async function tx(){if(sr)return;let o=Dp.value.trim(),p=lr.value.trim(),r=(b)=>{uf=b,qr.textContent=b,qr.hidden=!1};if(!o)return r("模板名称不能为空");if(o.length>80)return r("模板名称不能超过 80 字");if(!p)return r("模板内容不能为空");sr=!0,Nr.disabled=!0,Rb.disabled=!0,qr.hidden=!0;try{if(!Xo)await h0(!0);let b=Xo?.templates??[];if(b.length>=Gc)return sr=!1,Nr.disabled=!1,Rb.disabled=!1,r(`模板最多 ${Gc} 条`);let n=[...b.map((a)=>({...a})),{name:o,prompt:p}],c=await L("PATCH","/settings",{templates:n});if(c.status>=200&&c.status<300&&c.json?.settings&&typeof c.json.settings==="object"){Xo=k0(c.json.settings),sr=!1,ar.hidden=!0,cp="",Sp(),V("模板已保存","ok",3000);return}r(`保存失败：${F(c.json??{},c.status)}`)}catch(b){r(`保存失败：${y(b)}`)}finally{sr=!1,Nr.disabled=!1,Nr.textContent="保存",Rb.disabled=!1}}function eh(o,p){bi({title:"删除模板",text:`确定删除模板「${p}」吗？删除后新建节点时将不再能选择这个模板。`,confirmLabel:"删除模板",danger:!0,action:async()=>{let b=(Xo?.templates??[]).filter((c,a)=>a!==o).map((c)=>({...c})),n=await L("PATCH","/settings",{templates:b});if(!(n.status>=200&&n.status<300&&n.json?.settings&&typeof n.json.settings==="object"))throw Error(F(n.json??{},n.status));Xo=k0(n.json.settings),cp="",Sp(),V(`模板「${p}」已删除`,"ok",3000)}})}function bi(o){cc=o.action,Zr=!1,Yx=null,bf.textContent=o.title,nf.textContent=o.text,Qp.textContent=o.confirmLabel??"确认",Qp.className=o.danger===!1?"bp-btn bp-btn-primary":"bp-btn bp-btn-danger",Qp.disabled=!1,sn.disabled=!1,Br.hidden=!0,Br.textContent="",xr.hidden=!1}function $x(){if(Zr)return;cc=null,xr.hidden=!0}async function oT(){if(Zr||!cc)return;let o=cc;Zr=!0,Qp.disabled=!0,sn.disabled=!0,Br.hidden=!0;let p=Qp.textContent??"确认";Qp.textContent="处理中…";try{await o(),Zr=!1,cc=null,xr.hidden=!0}catch(r){Yx=r instanceof Error?r.message:String(r),Br.textContent=Yx,Br.hidden=!1}finally{Zr=!1,Qp.disabled=!1,sn.disabled=!1,Qp.textContent=p}}function Pr(o){let p=o.replace(/[\\/]+$/,"");if(!p)return o;let r=Math.max(p.lastIndexOf("\\"),p.lastIndexOf("/"));return(r>=0?p.slice(r+1):p)||p}function pT(o,p){let r=new Map,b=[];for(let T of o){let O=T.parentId&&T.parentId!==T.id?p.get(T.parentId):void 0;if(O){let S=r.get(O.id);if(S)S.push(T);else r.set(O.id,[T])}else b.push(T)}let n=new Map,c=new Map,a=new Map,x=0,f=0,i=0,h=(T,O)=>{let S=c.get(T.id);if(S==="visiting"||S==="done")return;c.set(T.id,"visiting");let w=[];for(let t of r.get(T.id)??[]){if(t.id===T.id)continue;let l=c.get(t.id);if(l==="visiting")continue;if(l==="done"){let W=a.get(t.id);if(W!==void 0)w.push(W);continue}h(t,O+1);let I=a.get(t.id);if(I!==void 0)w.push(I)}let R=w.length===0?Oo+x++*Sa:(w[0]+w[w.length-1])/2,$=Oo+O*va;n.set(T.id,{x:$,y:R,depth:O}),a.set(T.id,R),f=Math.max(f,$+No),i=Math.max(i,R+Ao),c.set(T.id,"done")};for(let T of b)h(T,0);for(let T of o)h(T,0);return{placed:n,width:f?f+Oo:0,height:i?i+Oo:0}}function ni(o){return Lo?.phaseLabels?.[o]??Lh[o]??o}function Cn(){return!!Q&&!!Lo&&Lo.available===!0&&mr===Q&&Array.isArray(Lo.taskTypes)&&Lo.taskTypes.length>0}function Wr(){return br&&Cn()}function rT(){let o=Lo?.taskTypes??[];return o.find((p)=>p.id===fp)??o[0]??null}function Ya(){if(!Jp)return;let o=Cn();Jp.hidden=!o,Jp.disabled=!o;let p=Wr();Jp.setAttribute("aria-pressed",p?"true":"false"),Jp.title=p?"流程图视图（点击回到画布视图：树 / 横竖排布局）":"流程图视图：按任务类型与阶段路线查看项目节点（项目有 .blueprint-flow/config.json 流程定义时可用）",bT(),ci()}function bT(){let o=Wr();if(ap)ap.hidden=o;if(fn)fn.hidden=o;if(Vp)Vp.classList.toggle("bp-flow-mode",o)}function ci(){if(!wr)return;let o=Wr();if(wr.hidden=!o,!o){hx="";return}let p=Lo.taskTypes;if(!p.some((b)=>b.id===fp))fp=p.find((b)=>b.id==="feature")?.id??p[0].id;let r=JSON.stringify([mr,fp,p.map((b)=>[b.id,b.label,b.phases])]);if(r===hx)return;hx=r,wr.replaceChildren(),wr.append(N("bp-flow-bar-title","任务类型"));for(let b of p){let n=M(b.label,"bp-flow-type"+(b.id===fp?" is-active":""));n.dataset.flowType=b.id,n.title=`${b.label} 路线阶段：${b.phases.map((c)=>ni(c)).join(" → ")}`,n.setAttribute("aria-pressed",b.id===fp?"true":"false"),n.addEventListener("click",()=>nT(b.id)),wr.append(n)}wr.append(N("bp-flow-bar-hint","灰显 = 本路线跳过"))}function nT(o){if(!Cn()||fp===o)return;if(!(Lo?.taskTypes??[]).some((p)=>p.id===o))return;if(fp=o,Tr="",ci(),A)to(A);else Wb(gr());Ib()}function X_(o){let p=o&&Cn();if(Co){try{Co.card.classList.remove("bp-dragging")}catch{}Co=null,Of()}let r=br!==p;if(br=p,p){let b=Lo?.taskTypes??[];if(!b.some((n)=>n.id===fp))fp=b.find((n)=>n.id==="feature")?.id??b[0]?.id??"feature"}if(r)Tr="";if(Ya(),r)if(A)to(A);else Wb(gr());Ib()}function cT(){if(br)X_(!1);else if(Cn())X_(!0)}async function aT(o){let p;try{let b=await L("GET",`/flow?directory=${encodeURIComponent(o)}`);if(mr!==o||Q!==o)return;let n=b.json;if(b.status>=200&&b.status<300&&n&&typeof n==="object"&&n.available===!0&&n.nodeRoles&&typeof n.nodeRoles==="object"&&!Array.isArray(n.nodeRoles)&&Array.isArray(n.taskTypes)){let c=n.taskTypes.filter((x)=>x&&typeof x==="object"&&typeof x.id==="string"&&typeof x.label==="string"&&Array.isArray(x.phases)),a={};for(let[x,f]of Object.entries(n.nodeRoles))if(typeof f==="string"&&f.trim())a[x]=f;p={available:c.length>0&&Object.keys(a).length>0,directory:typeof n.directory==="string"?n.directory:o,nodeRoles:a,...n.phaseLabels&&typeof n.phaseLabels==="object"?{phaseLabels:n.phaseLabels}:{},taskTypes:c}}else p={available:!1,directory:o,nodeRoles:{},taskTypes:[]}}catch{if(mr!==o||Q!==o)return;p={available:!1,directory:o,nodeRoles:{},taskTypes:[]}}if(mr!==o||Q!==o)return;if(Lo=p,Qx=!1,Lo.available&&!Lo.taskTypes.some((b)=>b.id===fp))fp=Lo.taskTypes.find((b)=>b.id==="feature")?.id??Lo.taskTypes[0].id;let r=!1;if(br&&!Cn())br=!1,Tr="",r=!0;if(Ya(),A)to(A);else Wb(gr());if(r)Ib()}function ai(){let o=Q,p=!1;if(!o){if(br)p=!0;if(mr="",Qx=!1,Lo=null,br=!1,p)Tr="";return Ya(),p}if(mr!==o){if(mr=o,Lo=null,Qx=!0,br)br=!1,Tr="",p=!0;aT(o)}return Ya(),p}function tf(o){let p=[],r=[],b=new Map,n={minX:0,minY:0,maxX:0,maxY:0},c=Lo,a=rT();if(!c||!c.available||!a)return{items:p,placed:b,edges:r,bounds:n};let x=new Set(Array.isArray(a.phases)?a.phases:[]),f=new Set((Array.isArray(a.extraGates)?a.extraGates:[]).filter((U)=>U&&typeof U.id==="string").map((U)=>U.id)),i=[];for(let U of c.taskTypes??[])for(let m of U.extraGates??[]){if(!m||typeof m.id!=="string"||typeof m.after!=="string")continue;if(!i.some((po)=>po.id===m.id))i.push(m)}let h=new Map;for(let U of o){let m=Yr(U).trim();if(m&&!h.has(m))h.set(m,U)}let T=c.nodeRoles??{},O=(U)=>{let m=T[U];if(typeof m!=="string")return;return h.get(m.trim())},S=(U)=>Oo+U*va,w=Oo,R=w+Ao+gx,$=R+Ao+gx,t=(U,m,po,B,ao)=>{if(!U)return null;let H={kind:"node",node:U,x:S(po),y:B,role:m,skipped:ao};return b.set(U.id,{x:H.x,y:H.y}),p.push(H),H},l=(U,m)=>{if(!U||!m)return null;let po=U.x+No/2,B=U.y+Ao,ao=m.x+No/2,H=m.y,Uo=(B+H)/2;return`M ${po} ${B} C ${po} ${Uo} ${ao} ${Uo} ${ao} ${H}`},I=(U,m)=>{if(!U||!m)return null;let po=U.x+No,B=U.y+Ao/2,ao=m.x,H=m.y+Ao/2,Uo=Math.max(40,Math.abs(ao-po));return`M ${po} ${B} C ${po+Uo*0.5} ${B} ${ao-Uo*0.5} ${H} ${ao} ${H}`},W=t(O("intake"),"intake",0,w,!1),Y=t(O("triage"),"triage",1,w,!1);if(W&&Y){let U=I(W,Y);if(U)r.push({d:U,fromId:W.node.id,toId:Y.node.id})}let _o=Y??W,so=[];Tx.forEach((U,m)=>{let po=2+m,B=x.has(U),ao=t(O(`phase:${U}`),`phase:${U}`,po,w,!B),H=t(O(`gate:${U}`),`gate:${U}`,po,R,!B);if(ao&&H){let v=l(ao,H);if(v)r.push({d:v,fromId:ao.node.id,toId:H.node.id,skipped:!B})}let Uo=H??ao,D=ao??H,co=H??ao;i.filter((v)=>v.after===U).forEach((v,mp)=>{let Hp=B&&f.has(v.id),Bo=t(O(`gate:${v.id}`),`gate:${v.id}`,po,$+mp*(Ao+gx),!Hp);if(!Bo)return;if(!D&&Hp)D=Bo;if(Uo){let jp=l(Uo,Bo);if(jp)r.push({d:jp,fromId:Uo.node.id,toId:Bo.node.id,skipped:!Hp})}if(Uo=Bo,Hp)co=Bo}),so.push({phase:U,active:B,entry:D,exit:co})}),Tx.forEach((U,m)=>{let po=x.has(U);p.push({kind:"virtual",variant:"col-title",text:`${ni(U)}${po?"":" · 本路线跳过"}`,x:S(2+m),y:6,w:No,h:16,skipped:!po})});let ko={kind:"virtual",variant:"end",text:"结束 · 归档",x:S(2+Tx.length),y:w,w:No,h:Ao};p.push(ko);let oo=_o?{x:_o.x,y:_o.y,id:_o.node.id}:null;for(let U of so){if(!U.active||!U.entry||!U.exit)continue;if(oo){let m=I(oo,{x:U.entry.x,y:U.entry.y});if(m)r.push({d:m,fromId:oo.id,toId:U.entry.node.id})}oo={x:U.exit.x,y:U.exit.y,id:U.exit.node.id}}if(oo){let U=I(oo,{x:ko.x,y:ko.y});if(U)r.push({d:U,fromId:oo.id})}let Eo=$+Ao+56,Z=t(O("review:critic"),"review:critic",2,Eo,!1),q=t(O("review:judge"),"review:judge",3,Eo,!1);if(Z||q)p.push({kind:"virtual",variant:"cross-title",text:"横切评审",x:S(0),y:Eo+Ao/2-8,w:No,h:16});if(Z)p.push({kind:"virtual",variant:"cross-label",text:"独立评审 · Critic（L1/L2 启用）",x:Z.x,y:Eo+Ao+6,w:No,h:16});if(q)p.push({kind:"virtual",variant:"cross-label",text:"L2 独立裁决（L2 启用）",x:q.x,y:Eo+Ao+6,w:No,h:16});if(p.length===0)return{items:p,placed:b,edges:r,bounds:n};let G=1/0,u=1/0,wo=-1/0,Jo=-1/0;for(let U of p){let m=U.kind==="node"?No:U.w,po=U.kind==="node"?Ao:U.h;G=Math.min(G,U.x),u=Math.min(u,U.y),wo=Math.max(wo,U.x+m),Jo=Math.max(Jo,U.y+po)}return{items:p,placed:b,edges:r,bounds:{minX:G,minY:u,maxX:wo,maxY:Jo}}}function xT(o){if(o.variant==="end"){let r=_("bp-flow-virtual bp-flow-end",o.text);return r.style.left=`${o.x}px`,r.style.top=`${o.y}px`,r.style.width=`${o.w}px`,r.style.height=`${o.h}px`,r}let p=_(`bp-flow-virtual bp-flow-label bp-flow-label-${o.variant}`+(o.skipped===!0?" is-skipped":""),o.text);return p.title=o.text,p.style.left=`${o.x}px`,p.style.top=`${o.y}px`,p.style.width=`${o.w}px`,p.style.height=`${o.h}px`,p}function xi(o,p){let b=new Map(p.map((c)=>[c.id,c])),n=[];for(let c of o.edges){let a=document.createElementNS("http://www.w3.org/2000/svg","path");a.setAttribute("d",c.d);let x=(c.fromId?b.get(c.fromId)?.status==="running":!1)||(c.toId?b.get(c.toId)?.status==="running":!1),f=["bp-edge"];if(x&&c.skipped!==!0)f.push("bp-edge-live");if(c.skipped===!0)f.push("bp-flow-edge-skipped");a.setAttribute("class",f.join(" ")),n.push(a)}pp.replaceChildren(...n)}function fT(o,p){let r=tf(o);_p=new Map(r.placed);let b=JSON.stringify(["flow",fp,p,Array.isArray(e)?e.map((x)=>[x.id,x.name]):null,fi(o,_p),r.items.map((x)=>x.kind==="node"?["n",x.node.id,x.role,x.skipped,Math.round(x.x),Math.round(x.y)]:["v",x.variant,x.text,x.skipped===!0,Math.round(x.x),Math.round(x.y)]),r.edges.map((x)=>[x.d,x.skipped===!0])]);if(b===Tr)return;Tr=b;let{bounds:n}=r,c=Math.max(n.maxX+Oo,1),a=Math.max(n.maxY+Oo,1);yp.style.width=`${c}px`,yp.style.height=`${a}px`,pp.setAttribute("width",String(c)),pp.setAttribute("height",String(a)),pp.setAttribute("viewBox",`0 0 ${c} ${a}`),pp.style.display=r.items.length>0?"":"none",xi(r,o),Do.replaceChildren();for(let x of r.items)if(x.kind==="node"){let f=ki(x.node,x.x,x.y,p);if(f.classList.add("bp-flow-card"),f.dataset.flowRole=x.role,f.dataset.flowSkipped=x.skipped?"true":"false",x.skipped)f.classList.add("bp-flow-skipped");Do.append(f)}else Do.append(xT(x));Ri()}function fi(o,p){return o.map((r)=>{let b=p.get(r.id)??{x:Oo,y:Oo};return[r.id,r.numberLabel??null,r.title,r.prompt,r.parentId,r.status,r.pendingCount??0,r.waitingReason??null,r.agent??Wo,r.error??null,r.directory??null,r.description??"",r.lastNote??"",r.receiptCount??0,r.receiptKind??null,r.flag??0,r.hasRun===!0,Mf(r),b0(r),Array.isArray(r.versions)?r.versions.map((n)=>[n.number,n.current===!0,n.title??"",n.lastActiveAt??"",n.running===!0]):null,Math.round(b.x),Math.round(b.y)]})}function $f(o){let p=new Map(o.map((i)=>[i.id,i])),r=[...o].sort((i,h)=>i.createdAt-h.createdAt);if(Ub==="横")return pT(r,p);let b=new Map,n=(i,h)=>{let T=b.get(i.id);if(T!==void 0)return T;let O=0;if(i.parentId&&p.has(i.parentId)&&!h.has(i.id))h.add(i.id),O=1+n(p.get(i.parentId),h);return b.set(i.id,O),O},c=new Map,a=new Map,x=0,f=0;for(let i of r){let h=n(i,new Set),T=c.get(h)??0;c.set(h,T+1);let O=Oo+T*va,S=Oo+h*Sa;a.set(i.id,{x:O,y:S,depth:h}),x=Math.max(x,O+No),f=Math.max(f,S+Ao)}return{placed:a,width:x?x+Oo:0,height:f?f+Oo:0}}function _i(o,p){let r=jx.get(o.id);if(r)return r;let b=o.position;if(b&&Number.isFinite(b.x)&&Number.isFinite(b.y))return{x:b.x,y:b.y};let n=p.get(o.id);return n?{x:n.x,y:n.y}:{x:Oo,y:Oo}}function Nf(o){let p=/^[Nn]?(\d+)$/.exec(String(o??"").trim());if(!p)return null;let r=Number(p[1]);return Number.isInteger(r)&&r>0?r:null}function _T(o){let p=[],r=new Map;for(let b of er){if(Q&&(b.directory??Yp)!==Q)continue;let n=(b.items??[]).filter((h)=>h.kind==="new");if(n.length===0)continue;let c=new Map(n.map((h)=>[h.key,h])),a=new Map,x=o.find((h)=>h.id===b.proposerNodeId),f=x?`${x.numberLabel??`N${x.number??0}`}「${x.title}」`:"提案节点",i=(h,T)=>{let O=a.get(h.key);if(O)return O;let S=null,w=f,R=(I)=>{let W=I?_p.get(I.id):void 0;return W?{x:W.x,y:W.y}:null};if(h.after){let I=(b.items??[]).find((W)=>W.key===h.after);if(I&&I.kind==="new"&&c.has(I.key)){if(w=`方案项 ${I.key}${I.name?`「${I.name}」`:""}`,!T.has(h.key)){T.add(h.key);let W=i(c.get(I.key),T);S={x:W.x,y:W.y}}}else if(I){let W=I.nodeId?o.find((Y)=>Y.id===I.nodeId):void 0;if(S=R(W),W)w=`${W.numberLabel??`N${W.number??0}`}「${W.title}」`}else{let W=Nf(h.after),Y=W!==null?o.find((_o)=>_o.number===W):o.find((_o)=>_o.id===h.after);if(S=R(Y),Y)w=`${Y.numberLabel??`N${Y.number??0}`}「${Y.title}」`}}if(!S){if(S=R(x),S)w=f}if(!S)S={x:Oo,y:Oo};let $=`${Math.round(S.x)},${Math.round(S.y)}`,t=r.get($)??0;r.set($,t+1);let l=Ub==="横"?{x:S.x+va,y:S.y+t*Sa,parentLabel:w}:{x:S.x+t*(No+24),y:S.y+Sa,parentLabel:w};return a.set(h.key,l),l};for(let h of n){let T=i(h,new Set);p.push({proposal:b,item:h,x:T.x,y:T.y,parentLabel:T.parentLabel})}}return p}function iT(o){let{proposal:p,item:r}=o,b=_("bp-node bp-proposal-ghost");b.dataset.proposalId=p.id,b.style.left=`${o.x}px`,b.style.top=`${o.y}px`,b.title=`方案 ${p.label??`F${p.number}`} 待确认：点击查看或编辑`;let n=_("bp-node-head"),a=`${r.numberLabel??(r.nodeNumber!==void 0?`N${r.nodeNumber}`:"")} ${r.name??r.key}`.trim(),x=N("bp-node-title",a);x.title=a;let f=N("bp-proposal-badge","方案待确认");n.append(x,f);let i=_("bp-node-status");i.append(N("bp-proposal-label",p.label??`F${p.number}`),N("bp-agent-badge",`[${r.type??Wo}]`));let h=_("bp-node-prompt",(r.description??"").trim()||"（无描述）"),T=_("bp-proposal-parent",`接在 ${o.parentLabel}`);return b.append(n,i,h,T),b}function Wb(o){if(Co)return;let p=(Array.isArray(np)?np.length:0)>1;if(Wr()){fT(o,p);return}let{placed:r}=$f(o);_p=new Map(o.map((i)=>[i.id,_i(i,r)]));let b=_T(o),n=JSON.stringify([p,Array.isArray(e)?e.map((i)=>[i.id,i.name]):null,fi(o,_p),b.map((i)=>[i.proposal.id,i.proposal.label??`F${i.proposal.number}`,i.item.key,i.item.numberLabel??null,i.item.name??"",i.item.type??"",i.item.description??"",i.parentLabel,Math.round(i.x),Math.round(i.y)])]);if(n===Tr)return;Tr=n;let c=0,a=0;for(let i of[..._p.values(),...b])c=Math.max(c,i.x+No),a=Math.max(a,i.y+Ao);let x=Math.max(c+Oo,1),f=Math.max(a+Oo,1);yp.style.width=`${x}px`,yp.style.height=`${f}px`,pp.setAttribute("width",String(x)),pp.setAttribute("height",String(f)),pp.setAttribute("viewBox",`0 0 ${x} ${f}`),gf(o,_p),Do.replaceChildren();for(let i of o){let h=_p.get(i.id);if(!h)continue;Do.append(ki(i,h.x,h.y,p))}for(let i of b)Do.append(iT(i));Ri()}function gf(o,p){if(Wr()){let a=gr();xi(tf(a),a);return}let r="http://www.w3.org/2000/svg",b=new Map(o.map((a)=>[a.id,a])),n=[],c=Ub==="横";for(let a of o){if(!a.parentId)continue;let x=p.get(a.parentId),f=p.get(a.id);if(!x||!f)continue;let i;if(c){let O=x.x+No,S=x.y+Ao/2,w=f.x,R=f.y+Ao/2,$=Math.max(40,Math.abs(w-O)),t=O+$*0.5,l=w-$*0.5;i=`M ${O} ${S} C ${t} ${S} ${l} ${R} ${w} ${R}`}else{let O=x.x+No/2,S=x.y+Ao,w=f.x+No/2,R=f.y,$=S+(R-S)/2;i=`M ${O} ${S} V ${$} H ${w} V ${R}`}let h=document.createElementNS(r,"path");h.setAttribute("d",i);let T=a.status==="running"||b.get(a.parentId)?.status==="running";h.setAttribute("class",T?"bp-edge bp-edge-live":"bp-edge"),n.push(h)}pp.replaceChildren(...n)}function yr(){yp.style.transform=`translate(${Xp}px, ${Ip}px) scale(${bo})`;let o=Oh*bo;Vo.style.backgroundSize=`${o}px ${o}px`,Vo.style.backgroundPosition=`${Xp}px ${Ip}px`,hc.textContent=`${Math.round(bo*100)}%`}function Nx(o,p,r){let b=Math.min(y_,Math.max(Ea,o));if(Math.abs(b-bo)<0.0001)return;let n=(p-Xp)/bo,c=(r-Ip)/bo;bo=b,Xp=p-n*bo,Ip=r-c*bo,yr(),nn()}function Ib(){if(Wr()){let T=tf(gr());if(T.items.length===0){Xp=0,Ip=0,bo=1,yr(),nn();return}let{minX:O,minY:S,maxX:w,maxY:R}=T.bounds,$=w-O,t=R-S,l=Vo.getBoundingClientRect(),I=Math.max(l.width-Oo*2,50),W=Math.max(l.height-Oo*2,50);if($<=I&&t<=W)bo=1;else bo=Math.min(1,Math.max(Ea,Math.min(I/$,W/t)));Xp=(l.width-$*bo)/2-O*bo,Ip=(l.height-t*bo)/2-S*bo,yr(),nn();return}let o=gr();if(o.length===0){Xp=0,Ip=0,bo=1,yr(),nn();return}let{placed:p}=$f(o),r=1/0,b=1/0,n=-1/0,c=-1/0;for(let T of o){let O=_i(T,p);r=Math.min(r,O.x),b=Math.min(b,O.y),n=Math.max(n,O.x+No),c=Math.max(c,O.y+Ao)}let a=n-r,x=c-b,f=Vo.getBoundingClientRect(),i=Math.max(f.width-Oo*2,50),h=Math.max(f.height-Oo*2,50);if(a<=i&&x<=h)bo=1;else bo=Math.min(1,Math.max(Ea,Math.min(i/a,h/x)));Xp=(f.width-a*bo)/2-r*bo,Ip=(f.height-x*bo)/2-b*bo,yr(),nn()}async function nn(){try{await an.storage.set(Y_,{x:Math.round(Xp),y:Math.round(Ip),zoom:Math.round(bo*1000)/1000})}catch{}}async function kT(){try{let o=await an.storage.get(Y_);if(!o||typeof o!=="object")return;let p=typeof o.x==="number"&&Number.isFinite(o.x)?o.x:0,r=typeof o.y==="number"&&Number.isFinite(o.y)?o.y:0,b=typeof o.zoom==="number"&&Number.isFinite(o.zoom)?o.zoom:1;Xp=p,Ip=r,bo=Math.min(y_,Math.max(Ea,b)),yr()}catch{}}function ii(){Vp.classList.add("bp-interacting")}function Of(){Vp.classList.remove("bp-interacting"),Vo.classList.remove("bp-panning")}function hT(){Vo.addEventListener("pointerdown",(p)=>{if(p.button!==0)return;gb=!1;let r=p.target;if(!r)return;let b=r.closest("[data-node-id]");if(b){if(r.closest(".bp-node-drag")&&b.dataset.nodeId){if(Wr())return;p.preventDefault(),TT(b,b.dataset.nodeId,p)}return}if(r===Vo||r===yp||r===Do)Ep={pointerId:p.pointerId,startClientX:p.clientX,startClientY:p.clientY,originViewX:Xp,originViewY:Ip,moved:!1},Vo.classList.add("bp-panning"),ii()}),window.addEventListener("pointermove",(p)=>{if(Co){let r=(p.clientX-Co.startClientX)/bo,b=(p.clientY-Co.startClientY)/bo;if(!Co.moved&&Math.hypot(r,b)<A_)return;Co.moved=!0;let n=Math.round(Co.originX+r),c=Math.round(Co.originY+b),a={x:n,y:c};if(jx.set(Co.id,a),_p.set(Co.id,a),Co.card.style.left=`${n}px`,Co.card.style.top=`${c}px`,A)gf(A.nodes,_p);return}if(Ep){let r=p.clientX-Ep.startClientX,b=p.clientY-Ep.startClientY;if(!Ep.moved&&Math.hypot(r,b)<A_)return;Ep.moved=!0,Xp=Ep.originViewX+r,Ip=Ep.originViewY+b,yr()}});let o=(p)=>{if(Co&&Co.pointerId===p.pointerId){let r=Co;if(Co=null,r.card.classList.remove("bp-dragging"),Of(),r.moved){gb=!0;let b=jx.get(r.id);if(b&&A)gf(A.nodes,_p),gT(r.id,b)}return}if(Ep&&Ep.pointerId===p.pointerId){let r=Ep;if(Ep=null,Of(),r.moved)gb=!0,nn()}};window.addEventListener("pointerup",o),window.addEventListener("pointercancel",o)}function TT(o,p,r){if(Wr())return;let b=_p.get(p);if(!b)return;Co={id:p,card:o,pointerId:r.pointerId,startClientX:r.clientX,startClientY:r.clientY,originX:b.x,originY:b.y,moved:!1},o.classList.add("bp-dragging"),ii()}async function gT(o,p){try{let r=await L("PATCH",`/nodes/${encodeURIComponent(o)}`,{position:p});if(r.status<200||r.status>=300)V(`节点位置保存失败：${F(r.json,r.status)}（画布上保留新位置）`)}catch(r){V(`节点位置保存失败：${y(r)}（画布上保留新位置）`)}}function ma(o){return o.flag===1||o.flag===2?o.flag:0}function OT(o){return((Array.isArray(e)?e.find((b)=>b.id===o):null)?.name||o||Wo).trim().toUpperCase()}function Yr(o){if(o.numberLabel)return o.numberLabel;return typeof o.number==="number"&&o.number>0?`N${o.number}`:""}function Mf(o){if(typeof o.versionCount==="number"&&Number.isFinite(o.versionCount)&&o.versionCount>=0)return Math.floor(o.versionCount);if(Array.isArray(o.versions))return o.versions.length;return o.hasRun===!0||o.sessionId?1:1}function b0(o){if(typeof o.currentVersion==="number"&&Number.isFinite(o.currentVersion)&&o.currentVersion>=0)return Math.floor(o.currentVersion);let p=Array.isArray(o.versions)?o.versions.find((r)=>r&&r.current===!0):null;if(p&&typeof p.number==="number")return p.number;return Mf(o)||1}function ST(o){let p=Mf(o),r=b0(o);return p>1||p>0&&r>p}function ET(o){if(o.status==="running")return{state:"run",word:"执行中",glyph:""};if(o.status==="waiting")return{state:"ask",word:"待批准",glyph:"!",title:o.waitingReason?`等待：${o.waitingReason}`:"等待批准或表单答复"};if(o.status==="error")return{state:"ask",word:"失败",glyph:"!",title:o.error??void 0};if(o.status==="idle"){if(o.hasRun!==!0)return{state:"idle",word:"等待指令",glyph:"−"};if(o.receiptKind==="answer")return{state:"ask",word:"待回答",glyph:"?"};if(o.receiptKind==="confirm")return{state:"ask",word:"待确认",glyph:"!",confirm:!0};return{state:"done",word:"完成",glyph:"✓"}}return{state:"idle",word:"空闲",glyph:"−"}}function Mo(o,p,r,b){let n=M("",o);return n.innerHTML=p,n.title=r,n.setAttribute("aria-label",b),n}function ki(o,p,r,b){let n=o.agent||Wo,c=ET(o),a=ma(o),x=o.status==="running",f=o.status==="waiting",i=b0(o),h=Yr(o),T=_("bp-node");if(T.dataset.nodeId=o.id,T.dataset.status=o.status,T.dataset.tone=c.state,T.dataset.flag=String(a),T.style.left=`${p}px`,T.style.top=`${r}px`,T.tabIndex=0,o.id===J)T.classList.add("bp-selected");let O=["nbrick",`o-${c.state}`,"ncompact","ntree","ndock"];if(c.state==="ask"&&!c.confirm)O.push("live");if(c.confirm)O.push("is-confirm");if(a>0)O.push("is-marked");if(a===2)O.push("is-marked-red");if(o.id===J)O.push("sel");let S=_(O.join(" ")),w=_("bhead"),R=document.createElement("i");R.className="num";let $=N("node-role-kind",OT(n));$.title=`节点类型：${If(n)}`;let t=N("node-role-number",h);t.title=h,R.append($,t);let l=N("node-tools");l.setAttribute("role","group"),l.setAttribute("aria-label","节点管理");let I=Mo("node-switch",Eh,"换类型","切换节点类型");I.dataset.action="switch-agent";let W=Mo("node-delete",Aa,"删除节点","删除节点");W.dataset.action="delete",l.append(I,W);let Y=N("bname",o.title);Y.title=o.title;let _o=N("node-actions");_o.setAttribute("role","group"),_o.setAttribute("aria-label","节点操作");let so=a===0?"标为黄色":a===1?"标为红色":"取消标记",ko=Mo("node-mark"+(a>0?" is-on":""),a>0?wh:Ah,so,"标记节点");if(ko.dataset.action="flag",ko.setAttribute("aria-pressed",a>0?"true":"false"),_o.append(ko),ST(o)){let D=M(`v${i}`,"node-versions");D.dataset.action="versions",D.title="版本",D.setAttribute("aria-label","切换节点版本"),_o.append(D)}let oo=Mo("node-toggle",x?Uf:wf,x?"停止节点":f?Dx:o.status==="error"&&o.error?o.error:"启动节点",x?"停止节点":"启动节点");oo.dataset.action=x?"stop":"run",_o.append(oo),w.append(R,l,Y,_o);let Eo=_(`band s-${c.state}`),Z=_("cell rail node-status-mark");if(Z.title=c.title||c.word,c.state==="run")Z.innerHTML='<i class="ld ld-wave"><b></b><b></b><b></b></i>';else{let D=document.createElement("i");D.textContent=c.glyph,Z.append(D)}let q=_("cell txt"),G=(o.description??"").trim(),u=(o.lastNote??"").trim()||G||o.prompt.replace(/\s+/g," ").trim()||"（无任务描述）",wo=_("r1 r1-two");wo.title=u;let Jo=N("r1-gap");Jo.setAttribute("aria-hidden","true");let U=N("node-tree-status",c.word);if(o.receiptKind==="answer"||o.receiptKind==="confirm")U.classList.add("is-clickable"),U.setAttribute("role","button"),U.tabIndex=0,U.title=`${c.title?c.title+"；":""}点击去收件箱处理`,U.addEventListener("click",(D)=>{D.stopPropagation(),Ef()}),U.addEventListener("keydown",(D)=>{if(D.key==="Enter"||D.key===" ")D.preventDefault(),D.stopPropagation(),Ef()});else if(c.title)U.title=c.title;wo.append(Jo,U,document.createTextNode(u)),q.append(wo),Eo.append(Z,q),S.append(w,Eo);let po=M("","bp-node-drag");po.title="按住拖动节点",po.setAttribute("aria-label","拖动节点");for(let D=0;D<6;D+=1)po.append(N("bp-node-drag-dot"));let B=_("bp-card-side"),ao=Mo("bp-card-side-btn",Jx,"在它后面新建子节点","在它后面新建子节点");ao.dataset.action="add-child";let H=Mo("bp-card-side-btn",Sh,"删除节点（移入回收站）","删除节点");H.dataset.action="delete",B.append(ao,H);let Uo=Mo("bp-card-bottom-add",Jx,"在它后面新建子节点","在它后面新建子节点");return Uo.dataset.action="add-child",T.append(po,S,B,Uo),T}function AT(o){if(o.status==="waiting"){let p=o.pendingCount??0,r=o.waitingReason?` · ${o.waitingReason}`:"";return`${w_.waiting}${p>0?` (${p})`:""}${r}`}return w_[o.status]??o.status}function no(){let o=new Map((A?.nodes??[]).map((T)=>[T.id,T]));for(let T of Do.querySelectorAll(".bp-node")){let O=T.dataset.nodeId??"",S=o.get(O);if(!S)continue;let w=S.status==="running",R=S.status==="waiting",$=T.querySelector(".bp-card-play, .node-toggle");if($)$.innerHTML=w?Uf:wf,$.dataset.action=w?"stop":"run",$.disabled=w?s.has(`stop:${O}`):s.has(`run:${O}`),$.title=w?"停止节点":R?Dx:S.status==="error"&&S.error?S.error:"启动节点",$.setAttribute("aria-label",w?"停止节点":"启动节点");let t=T.querySelector(".node-mark");if(t){let I=ma(S);t.disabled=s.has(`flag:${O}`),t.classList.toggle("is-on",I>0),t.dataset.flag=String(I),t.setAttribute("aria-pressed",I>0?"true":"false")}let l=T.querySelector(".node-switch");if(l)l.disabled=s.has(`agent:${O}`);for(let I of T.querySelectorAll('.node-delete, .bp-card-side-btn[data-action="delete"]'))I.disabled=s.has(`del:${O}`)}let p=J?o.get(J):void 0,r=p?.status==="running",b=p?.status==="waiting",n=p?$p===p.id:!1,c=p?s.has(`edit:${p.id}`):!1;hn.textContent=p?.status==="error"?"重试":"运行",hn.disabled=!p||r||s.has(`run:${J}`),hn.title=b?Dx:p?.status==="error"?"清除失败状态并重新发送节点任务":"",_c.disabled=!p||s.has(`run:${J??""}`),Va.disabled=!p||!r||s.has(`stop:${J}`),La.disabled=!p||n||c,Mb.disabled=!p||s.has(`del:${J}`),Ha.disabled=!n||c,Ka.disabled=c,kc.disabled=!p||s.has("say");let a=p?s.has(`model:${p.id}`):!1,x=Array.isArray(Go)&&Go.length>0,f=ob(rb(Io.value));Io.disabled=!p||a||!x,ip.disabled=!p||a||!f||f.variants.length===0;let i=p?s.has(`agent:${p.id}`):!1;xp.disabled=!p||i||!Array.isArray(e)||e.length===0;let h=s.has("start-all")||s.has("stop-all");if(ac.disabled=h,xc.disabled=h,ap)ap.disabled=h}function hi(){for(let o of Do.querySelectorAll(".bp-node")){let p=o.dataset.nodeId===J;o.classList.toggle("bp-selected",p);let r=o.querySelector(".nbrick");if(r)r.classList.toggle("sel",p)}}function ja(o){if(J===o)return;if(db(),Hf(),J=o,sa="",ua=null,Rp.value="",Wf(),Lf(),Ac="",$a="",oi=null,Zp.hidden=!0,Zp.textContent="",Mp.hidden=!1,wp.replaceChildren(_("bp-msg-empty","加载消息中…")),hi(),Op(),no(),!ur||_r!==null)tc(!0);if(!ep||Wp!==null)Gn(!0);c0(o),Bi()}function uc(){if(J===null&&Mp.hidden)return;db(),Hf(),J=null,sa="",ua=null,Rp.value="",Wf(),Lf(),Mp.hidden=!0,wp.replaceChildren(),hi(),no()}function Op(){let o=A?.nodes.find((h)=>h.id===J);if(!o){if(!J)Mp.hidden=!0;return}Mp.hidden=!1,ka.dataset.status=o.status;let p=o.numberLabel??(typeof o.number==="number"?`N${o.number}`:"");Ia.textContent=p||"N?",Ia.hidden=!p,kn.textContent=o.title,kn.title=p?`${p} ${o.title}`:o.title,cf.textContent=AT(o);let r=If(o.agent||Wo);hf.textContent=[p?`编号 ${p}`:"",`类型 ${r}`].filter(Boolean).join(" · ");let b=(o.description??"").trim();En.hidden=!b,En.textContent=b?`简介：${b}`:"",En.title=b;let n=(o.lastNote??"").trim();An.hidden=!n,An.textContent=n?`近况：${n}`:"",An.title=n;let c=o.directory??null;za.textContent=c?`项目：${c}`:"项目：默认目录（未记录）",za.title=c??"该节点创建时未记录目录（旧数据），按默认目录处理";let a=o.status==="error";if(mn.hidden=!a,a)af.textContent=o.error||"节点执行失败";let x=o.prompt.trim();ic.textContent=x||"（无任务描述）",ic.classList.toggle("bp-placeholder",!x);let f=$p===o.id;if(!f&&$p!==null)Hf();if(kn.hidden=f,ic.hidden=f,jn.hidden=!f,f)nc();if(Pp&&Pp.nodeId!==o.id)db();let i=Di(o.id);if(Mb.textContent=i?"再点一次确认删除":"删除节点",Sb.hidden=!i,Pp!==null&&!i)db();if(RT(o),NT(o),dT(o),qi(o),Ki(o)){if(Nb!==o.id)Lf()}else{let h=xa==="running"||xa==="waiting";if(sb||Nb===o.id){if(li(),h)c0(o.id)}}xa=o.status,no()}function un(o){return JSON.stringify([o.providerID,o.id])}function ob(o){if(!o||!Array.isArray(Go))return null;return Go.find((p)=>p.providerID===o.providerID&&p.id===o.id)??null}function Xf(o){return`${o.providerID} / ${o.name||o.id}`}function Ti(o){if(!o)return"默认模型";let p=ob(o),r=p?p.name||p.id:o.id;return o.variant?`${r} · ${o.variant}`:r}function rb(o){if(!o)return null;try{let p=JSON.parse(o);if(Array.isArray(p)&&typeof p[0]==="string"&&typeof p[1]==="string")return{providerID:p[0],id:p[1]}}catch{}return null}function wT(){if(Mr!==null)window.clearTimeout(Mr),Mr=null;ca=o0}function Mx(){if(Mr!==null)return;let o=ca;Mr=window.setTimeout(()=>{if(Mr=null,ur)return;tc(!0)},o),ca=Math.min(pi,ca*2)}async function tc(o=!1){if(Ax)return;if(ur&&!o)return;if(Mr!==null)window.clearTimeout(Mr),Mr=null;Ax=!0;try{let p=await L("GET","/models");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.models)){let r=p.json.models;if(Go=r,_r=null,r.length>0)ur=!0,wT();else ur=!1,Mx()}else Go=null,ur=!1,_r=F(p.json??{},p.status),Mx()}catch(p){Go=null,ur=!1,_r=y(p),Mx()}finally{if(Ax=!1,!kp.hidden)Si();if(!Mp.hidden)Op();if(!hp.hidden)nk()}}async function Vr(o=!1){if(kx)return;if(!o&&np!==null)return;kx=!0;try{let p=await L("GET","/projects");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.projects))np=p.json.projects,ix=null;else ix=F(p.json??{},p.status)}catch(p){ix=y(p)}finally{if(kx=!1,Sp(),!kp.hidden)Oi(!0)}}function UT(){let o=[];if(Array.isArray(np)){for(let r of np)if(!o.includes(r.directory))o.push(r.directory)}let p=tp||Yp;if(!o.includes(p))o.push(p);return o}function gi(o){if(Q&&o.includes(Q))return Q;let p=tp||Yp;if(o.includes(p))return p;return o[0]??p}function Oi(o=!1){if(!lo)return;let p=lo.value,r=UT();lo.replaceChildren();for(let n of r){let c=document.createElement("option");c.value=n,c.textContent=`${Pr(n)} — ${n}`,c.title=n,lo.append(c)}let b=o&&p&&r.includes(p)?p:gi(r);if(lo.value=b,lo.value!==b)lo.value=r[0]??""}var zb={key:"",variant:""};function Si(){if(!So)return;let o=zb.key;So.replaceChildren();let p=document.createElement("option");p.value="";let r=Xo?.defaultModel??null;if(Array.isArray(Go)){p.textContent=r?`默认（${Ti(r)}）`:"默认（跟随 OpenCode）",p.title=r?"使用设置里的默认模型":"不指定模型，由 OpenCode 决定",So.disabled=!1,So.append(p);for(let b of Go){let n=document.createElement("option");n.value=un(b),n.textContent=Xf(b),n.title=`${b.providerID}/${b.id}`,So.append(n)}if(So.value=o,So.value!==o)So.value=""}else if(_r!==null)p.textContent="模型列表加载失败（将使用默认模型）",So.disabled=!0,So.append(p),So.value="";else p.textContent="加载模型列表中…",So.disabled=!0,So.append(p),So.value="";Ei(zb.variant)}function Ei(o=""){if(!yo)return;let p=rb(So.value),r=ob(p),b=r&&Array.isArray(r.variants)?r.variants:[];yo.replaceChildren();let n=document.createElement("option");n.value="",n.textContent="默认",yo.append(n);for(let c of b){let a=document.createElement("option");a.value=c.id,a.textContent=c.id,yo.append(a)}if(o&&!b.some((c)=>c.id===o)){let c=document.createElement("option");c.value=o,c.textContent=o,yo.append(c)}yo.value=o,yo.disabled=!p||!r||b.length===0}function I_(){let o=Xo?.defaultModel??null;zb={key:o?un(o):"",variant:o?.variant??""},Si()}function sT(){let o=rb(So.value);if(!o)return null;let p=yo.value||void 0;return p?{...o,variant:p}:o}function uT(o){return JSON.stringify([o.id,o.model??null,Array.isArray(Go)?Go.map((p)=>[p.providerID,p.id,p.name,p.variants.map((r)=>r.id).join("|")]):null,_r])}function Ai(o){let p=ob(rb(Io.value)),r=p&&Array.isArray(p.variants)?p.variants:[];ip.replaceChildren();let b=document.createElement("option");b.value="",b.textContent="默认",ip.append(b);for(let n of r){let c=document.createElement("option");c.value=n.id,c.textContent=n.id,ip.append(c)}if(o&&!r.some((n)=>n.id===o)){let n=document.createElement("option");n.value=o,n.textContent=o,ip.append(n)}ip.value=o}function RT(o){let p=o.model??null;if(da.textContent=`当前模型：${Ti(p)}`,da.title=p?`${p.providerID}/${p.id}${p.variant?" · "+p.variant:""}`:"跟随 OpenCode 默认模型",s.has(`model:${o.id}`))return;let r=uT(o),b=p?un(p):"",n=p?.variant??"";if(r!==G_){G_=r,Io.replaceChildren();let f=document.createElement("option");if(f.value="",f.textContent=Array.isArray(Go)?"默认模型":_r!==null?"模型列表加载失败":"默认模型（加载中…）",Io.append(f),Array.isArray(Go))for(let i of Go){let h=document.createElement("option");h.value=un(i),h.textContent=Xf(i),h.title=`${i.providerID}/${i.id}`,Io.append(h)}if(p&&!ob(p)){let i=document.createElement("option");i.value=b,i.textContent=`${p.providerID} / ${p.id}`,Io.append(i)}if(Io.value=b,Io.value!==b)Io.value="";Ai(n)}let c=s.has(`model:${o.id}`),a=ob(rb(Io.value)),x=a&&Array.isArray(a.variants)?a.variants:[];Io.disabled=!Array.isArray(Go)||Go.length===0||c,ip.disabled=c||!a||x.length===0}function CT(){let o=rb(Io.value);if(!o)return null;let p=ip.value||void 0;return p?{...o,variant:p}:o}async function z_(){let o=J;if(!o)return;let p=`model:${o}`;if(s.has(p))return;if(!Array.isArray(Go)){V("模型列表尚未加载，无法切换模型","error"),Op();return}let r=CT();s.add(p),no();try{let b=await L("POST",`/nodes/${encodeURIComponent(o)}/model`,{model:r});if(b.status>=200&&b.status<300){let n=b.json?.node;if(n&&n.id===o&&A){let c=A.nodes.map((a)=>a.id===o?{...a,model:n.model??null}:a);to({nodes:c,liveCount:A.liveCount})}fo()}else V(`切换模型失败：${F(b.json??{},b.status)}`,"error")}catch(b){V(`切换模型失败：${y(b)}`,"error")}finally{s.delete(p),Op(),no()}}function If(o){let p=Array.isArray(e)?e.find((r)=>r.id===o):null;if(p&&p.name&&p.name!==o)return`${p.name} (${o})`;return o}function $c(o){return o.name&&o.name!==o.id?`${o.name} (${o.id})`:o.id}function GT(){if(Xr!==null)window.clearTimeout(Xr),Xr=null;aa=o0}function Xx(){if(Xr!==null)return;let o=aa;Xr=window.setTimeout(()=>{if(Xr=null,ep)return;Gn(!0)},o),aa=Math.min(pi,aa*2)}async function Gn(o=!1){if(wx)return;if(ep&&!o)return;if(Xr!==null)window.clearTimeout(Xr),Xr=null;wx=!0;try{let p=await L("GET","/agents");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.agents)){let r=p.json.agents;if(e=r,Wp=null,r.length>0)ep=!0,GT();else ep=!1,Xx()}else e=null,ep=!1,Wp=F(p.json??{},p.status),Xx()}catch(p){e=null,ep=!1,Wp=y(p),Xx()}finally{if(wx=!1,!kp.hidden)wi();if(!Mp.hidden)Op();if(!hp.hidden)nk()}}function zf(){return Xo?.defaultAgent?.trim()||Wo}var Rc=null;function wi(){if(!$o)return;$o.replaceChildren();let o=zf(),p=document.createElement("option");if(p.value="",p.textContent=`默认（${o}）`,p.title="使用设置里的默认节点类型",$o.append(p),Array.isArray(e)&&e.length>0){$o.disabled=!1;for(let b of e){let n=document.createElement("option");n.value=b.id,n.textContent=$c(b),n.title=`节点类型（OpenCode agent）：${b.id}`,$o.append(n)}let r=Rc===null?o:Rc;if($o.value=r,$o.value!==r)$o.value=""}else if(Wp!==null)p.textContent=`节点类型列表加载失败（将使用默认 ${o}）`,$o.disabled=!0,$o.value="";else p.textContent="加载节点类型中…",$o.disabled=!0,$o.value=""}function d_(){Rc=null,wi()}function tT(){return $o.value||""}function $T(o){return JSON.stringify([o.id,o.agent??Wo,Array.isArray(e)?e.map((p)=>[p.id,p.name]):null,Wp])}function NT(o){let p=o.agent||Wo;if(Pa.textContent=`当前类型：${If(p)}`,Pa.title=`节点类型（OpenCode agent）：${p}`,s.has(`agent:${o.id}`))return;let r=$T(o);if(r!==t_){if(t_=r,xp.replaceChildren(),Array.isArray(e))for(let n of e){let c=document.createElement("option");c.value=n.id,c.textContent=$c(n),c.title=`节点类型（OpenCode agent）：${n.id}`,xp.append(c)}if(!Array.isArray(e)||!e.some((n)=>n.id===p)){let n=document.createElement("option");n.value=p,n.textContent=Wp!==null&&!Array.isArray(e)?`${p}（类型列表加载失败）`:p,xp.append(n)}}if(xp.value!==p)xp.value=p;let b=s.has(`agent:${o.id}`);xp.disabled=b||!Array.isArray(e)||e.length===0}async function MT(){let o=J;if(!o)return;let p=`agent:${o}`;if(s.has(p))return;if(!Array.isArray(e)){V("节点类型列表尚未加载，无法切换","error"),Op();return}let r=xp.value;s.add(p),no();try{let b=await L("POST",`/nodes/${encodeURIComponent(o)}/agent`,{agent:r});if(b.status>=200&&b.status<300){let n=b.json?.node;if(n&&n.id===o&&A){let c=A.nodes.map((a)=>a.id===o?{...a,agent:n.agent??r}:a);to({nodes:c,liveCount:A.liveCount})}fo()}else V(`切换节点类型失败：${F(b.json??{},b.status)}`,"error")}catch(b){V(`切换节点类型失败：${y(b)}`,"error")}finally{s.delete(p),Op(),no()}}function XT(o,p){let r=new Set([o]),b=!0;while(b){b=!1;for(let n of p){let c=n.parentId??null;if(c&&r.has(c)&&!r.has(n.id))r.add(n.id),b=!0}}return r}function IT(o){let p=A?.nodes??[],r=XT(o.id,p);return p.filter((b)=>!r.has(b.id)).slice().sort((b,n)=>{let c=typeof b.number==="number"?b.number:Number.MAX_SAFE_INTEGER,a=typeof n.number==="number"?n.number:Number.MAX_SAFE_INTEGER;return c-a||b.createdAt-n.createdAt})}function zT(o,p){return JSON.stringify([o.id,o.parentId??null,p.map((r)=>[r.id,Yr(r),r.title,r.directory??null])])}function dT(o){if(!zo)return;let p=o.parentId??"",r=p?A?.nodes.find((a)=>a.id===p)??null:null;Wa.textContent=r?`接在谁后面：${Yr(r)}「${r.title}」`:"接在谁后面：无（独立节点）",Wa.title=r?`${Yr(r)}「${r.title}」`:"独立根节点";let b=s.has(`parent:${o.id}`);if(zo.disabled=b,b)return;let n=IT(o),c=zT(o,n);if(c!==Ac){Ac=c,zo.replaceChildren();let a=document.createElement("option");a.value="",a.textContent="无（独立节点）",zo.append(a);for(let x of n){let f=document.createElement("option");f.value=x.id;let i=Yr(x);f.textContent=i?`${i}「${x.title}」`:`「${x.title}」`,f.title=`${i?i+" ":""}${x.title}${x.directory?` — ${x.directory}`:""}`,zo.append(f)}if(p&&!n.some((x)=>x.id===p)){let x=document.createElement("option");x.value=p,x.textContent=r?`${Yr(r)}「${r.title}」`:p,zo.append(x)}if(zo.value=p,zo.value!==p)zo.value=""}}async function PT(){let o=J;if(!o)return;let p=`parent:${o}`;if(s.has(p))return;let r=A?.nodes.find((n)=>n.id===o);if(!r)return;let b=zo.value||null;if((r.parentId??null)===b)return;s.add(p),Zp.hidden=!0,Zp.textContent="",zo.disabled=!0,no();try{let n=await L("PATCH",`/nodes/${encodeURIComponent(o)}`,{parentId:b});if(n.status>=200&&n.status<300){let c=n.json?.node;if(c&&c.id===o&&A){let a=A.nodes.map((x)=>x.id===o?{...x,parentId:c.parentId??null}:x);Ac="",to({...A,nodes:a,liveCount:A.liveCount})}fo()}else Zp.textContent=`修改父节点失败：${F(n.json??{},n.status)}`,Zp.hidden=!1,zo.value=r.parentId??""}catch(n){Zp.textContent=`修改父节点失败：${y(n)}`,Zp.hidden=!1,zo.value=r.parentId??""}finally{s.delete(p),Ac="",Op(),no()}}function Ui(o){for(let p of Do.querySelectorAll("[data-node-id]"))if(p.dataset.nodeId===o)return p;return null}async function WT(o){let p=`flag:${o}`;if(s.has(p))return;let r=A?.nodes.find((c)=>c.id===o);if(!r)return;let b=ma(r),n=(b+1)%3;if(s.add(p),A){let c=A.nodes.map((a)=>a.id===o?{...a,flag:n}:a);to({...A,nodes:c})}no();try{let c=await L("PATCH",`/nodes/${encodeURIComponent(o)}`,{flag:n});if(c.status>=200&&c.status<300){let a=c.json?.node;if(a&&A){let x=A.nodes.map((f)=>f.id===o?{...f,flag:ma(a)}:f);to({...A,nodes:x})}fo()}else if(V(`标记失败：${F(c.json??{},c.status)}`,"error"),A){let a=A.nodes.map((x)=>x.id===o?{...x,flag:b}:x);to({...A,nodes:a})}}catch(c){if(V(`标记失败：${y(c)}`,"error"),A){let a=A.nodes.map((x)=>x.id===o?{...x,flag:b}:x);to({...A,nodes:a})}}finally{s.delete(p),no()}}function si(){if(!jo)return null;return Ui(jo.nodeId)?.querySelector('[data-action="switch-agent"]')??null}function ui(o,p){let r=Vp.getBoundingClientRect(),b=p.getBoundingClientRect();o.style.visibility="hidden";let n=o.getBoundingClientRect(),c=b.left-r.left;c=Math.max(4,Math.min(c,Math.max(4,r.width-n.width-4)));let a=b.top-r.top-n.height-4;if(a<4)a=b.bottom-r.top+4;o.style.left=`${c}px`,o.style.top=`${a}px`,o.style.visibility=""}function Ri(){if(!jo)return;let o=si();if(!o){vr();return}ui(jo.el,o)}function Ci(o){if(!jo)return;let p=o.target;if(p&&(jo.el.contains(p)||si()?.contains(p)))return;vr()}function Gi(o){if(o.key!=="Escape")return;o.preventDefault(),vr()}function vr(){if(!jo)return;jo.el.remove(),document.removeEventListener("pointerdown",Ci,!0),document.removeEventListener("keydown",Gi,!0),jo=null}function ti(o,p){let r=jo?.nodeId===o;if(vr(),r)return;let b=A?.nodes.find((a)=>a.id===o);if(!b)return;let n=_("bp-agent-menu");n.setAttribute("role","menu");let c=b.agent||Wo;if(!Array.isArray(e)||e.length===0){if(n.append(_("bp-agent-menu-empty",Wp?"类型列表加载失败":"加载类型列表中…")),!ep||Wp!==null)Gn(!0).then(()=>{if(jo&&jo.nodeId===o){let a=Ui(o)?.querySelector('[data-action="switch-agent"]')??null;if(vr(),a)ti(o,a)}})}else for(let a of e){let x=M("","bp-agent-menu-item");if(x.setAttribute("role","menuitem"),x.dataset.agent=a.id,x.textContent=$c(a),a.id===c)x.classList.add("bp-active");x.disabled=s.has(`agent:${o}`),x.addEventListener("click",(f)=>{f.stopPropagation(),vr(),VT(o,a.id)}),n.append(x)}Vp.append(n),jo={nodeId:o,el:n},ui(n,p),document.addEventListener("pointerdown",Ci,!0),document.addEventListener("keydown",Gi,!0)}async function VT(o,p){let r=`agent:${o}`;if(s.has(r))return;let b=A?.nodes.find((n)=>n.id===o);if(!b)return;if((b.agent||Wo)===p)return;s.add(r),no();try{let n=await L("POST",`/nodes/${encodeURIComponent(o)}/agent`,{agent:p});if(n.status>=200&&n.status<300){let c=n.json?.node;if(c&&c.id===o&&A){let a=A.nodes.map((x)=>x.id===o?{...x,agent:c.agent??p}:x);to({...A,nodes:a})}fo()}else V(`切换节点类型失败：${F(n.json??{},n.status)}`,"error")}catch(n){V(`切换节点类型失败：${y(n)}`,"error")}finally{if(s.delete(r),J===o)Op();no()}}function LT(o){if(!o)return;if(window.clearTimeout($_),Zn)Zn.remove();let p=_("bp-soft-note",o);Zn=p,Vp.append(p),$_=window.setTimeout(()=>{if(Zn===p)Zn=null;p.remove()},4300)}function $i(o){if(o===void 0||o===null||o==="")return"";let p=typeof o==="number"?new Date(o):new Date(String(o));if(Number.isNaN(p.getTime()))return"";let r=(n)=>String(n).padStart(2,"0");return`${p.getFullYear()===new Date().getFullYear()?"":`${p.getFullYear()}-`}${r(p.getMonth()+1)}-${r(p.getDate())} ${r(p.getHours())}:${r(p.getMinutes())}`}function HT(o,p=Date.now()){if(o===void 0||o===null||o==="")return"";let r=typeof o==="number"?o:new Date(String(o)).getTime();if(!r||Number.isNaN(r))return"";let b=Math.round((p-r)/60000);if(b<2)return"刚才";if(b<60)return`${b} 分钟前`;if(b<1440)return`${Math.round(b/60)} 小时前`;return $i(r)}function Ni(o){if(!o||typeof o!=="object")return null;let p=o,r=Number(p.number);if(!Number.isFinite(r)||r<=0)return null;return{number:Math.floor(r),sessionId:typeof p.sessionId==="string"?p.sessionId:null,createdAt:p.createdAt,lastActiveAt:p.lastActiveAt,title:typeof p.title==="string"?p.title:void 0,current:p.current===!0,running:p.running===!0||p.inBackground===!0}}function Mi(o){let r=[...Array.isArray(o.versions)?o.versions.map(Ni).filter((b)=>b!==null):[]].sort((b,n)=>b.number-n.number);if(r.length===0)return[{number:1,sessionId:o.sessionId,createdAt:o.createdAt,title:o.title,current:!0}];if(!r.some((b)=>b.current)){let b=b0(o),n=r.find((c)=>c.number===b);if(n)n.current=!0;else{let c=b>r.length?b:r.length+1;r.push({number:c,title:o.title,current:!0,fresh:!0})}}return r}function Ta(o,p,r){let b=o.map(Ni).filter((n)=>n!==null).sort((n,c)=>n.number-c.number);if(b.length===0)return r?Mi(r):[];if(!b.some((n)=>n.current)){let n=typeof p==="number"&&p>0?Math.floor(p):b.length,c=b.find((a)=>a.number===n);if(c)c.current=!0;else{let a=n>b.length?n:b.length+1;b.push({number:a,title:r?.title,current:!0,fresh:!0})}}return b}function KT(o,p,r){let b=o-p,n=Math.min(Math.abs(b),U_+1);if(b===0)return{top:0,height:r,scale:1,opacity:1,z:20,at:"mid"};let c=_x-s_,a=1-n*Xh,x=Math.abs(b)>U_?0:1-(n-1)*Ih;if(b<0)return{top:-u_-s_-n*c,height:_x,scale:a,opacity:x,z:20-n,at:"up"};return{top:r+u_+(n-1)*c,height:_x,scale:a,opacity:x,z:20-n,at:"down"}}function Un(o){if(!o.msg){if(o.msgEl)o.msgEl.remove(),o.msgEl=null;return}if(!o.msgEl)o.msgEl=document.createElement("p"),o.msgEl.className="bp-vs-msg",o.msgEl.setAttribute("role","alert"),o.stack.append(o.msgEl);o.msgEl.textContent=o.msg,o.msgEl.style.top=`${Math.max(84,Ao)+8}px`}function df(o){let p=Math.max(84,Ao),r=Math.max(0,Math.min(o.versions.length-1,o.focus));o.focus=r,o.cardEls.forEach(({el:a,card:x,index:f})=>{let i=o.opened&&!o.closing?KT(f,r,p):{top:0,height:p,scale:1,opacity:f===r?1:0,z:f===r?20:10,at:f===r?"mid":"up"},h=f-r;a.dataset.at=i.at,a.style.top=`${i.top}px`,a.style.height=`${i.height}px`,a.style.transform=`scale(${i.scale})`,a.style.opacity=String(i.opacity),a.style.zIndex=String(i.z),a.style.transitionDelay=o.opened&&!o.closing?"0s":`${Math.min(Math.abs(h),3)*0.03}s`,a.style.pointerEvents=i.opacity?"auto":"none";let T=f===r,O=o.metaEls.get(f);if(O){if(O.hidden=!T,T){let S=x.fresh?"":x.lastActiveAt?`最后动 ${HT(x.lastActiveAt)}`:"",w=x.current?"图上现在用的就是这一版":x.fresh?"":"停在这里一会儿就切到这一版";O.textContent=[S,w].filter(Boolean).join(" · ")}}});let b=o.rail.querySelectorAll("button");if(b[0])b[0].disabled=r<=0;if(b[1])b[1].disabled=r>=o.versions.length-1;let n=o.rail.querySelector("b");if(n)n.textContent=`${r+1} / ${o.versions.length}`;o.rail.querySelectorAll(".bp-vs-dots > i").forEach((a,x)=>{if(x===r)a.setAttribute("data-on","");else a.removeAttribute("data-on")}),Un(o)}function lT(o){o.rail.replaceChildren();let p=M("↑","");p.type="button",p.title="上一张",p.setAttribute("aria-label","上一张"),p.addEventListener("click",(a)=>{a.stopPropagation(),Cc(o,-1)});let r=document.createElement("b"),b=M("↓","");b.type="button",b.title="下一张",b.setAttribute("aria-label","下一张"),b.addEventListener("click",(a)=>{a.stopPropagation(),Cc(o,1)});let n=N("bp-vs-dots");n.setAttribute("aria-hidden","true"),o.versions.forEach((a,x)=>{let f=document.createElement("i");if(x===o.focus)f.setAttribute("data-on","");f.addEventListener("click",(i)=>{i.stopPropagation(),Pf(o,x)}),n.append(f)});let c=document.createElement("small");c.append(N("","滚轮或 ↑↓ 翻"),N("","Esc 收起")),o.rail.append(p,r,b,n,c)}function n0(o){for(let p of o.cardEls)p.el.remove();o.cardEls=[],o.metaEls.clear(),o.versions.forEach((p,r)=>{let b=_("bp-vs-card"+(p.current?" is-current":"")+(p.fresh?" is-fresh":""));if(b.setAttribute("role","button"),b.setAttribute("aria-label",`第 ${p.number} 版`),p.current)b.setAttribute("aria-current","true");let n=_("bp-vs-head"),c=document.createElement("i");c.textContent=`v${p.number}`;let a=N("",p.fresh?"当前会话尚未开始":$i(p.createdAt??p.lastActiveAt));if(a.title=a.textContent??"",n.append(c,a),p.current){let i=document.createElement("em");i.textContent="正在用",n.append(i)}else if(p.running){let i=document.createElement("em");i.className="is-run",i.textContent="在后台跑",n.append(i)}let x=document.createElement("b");x.className="bp-vs-title",x.textContent=p.fresh?o.nodeTitle||`第 ${p.number} 版`:p.title||`第 ${p.number} 版的对话`,x.title=x.textContent;let f=document.createElement("p");f.className="bp-vs-meta",f.hidden=!0,b.append(n,x,f),b.addEventListener("click",(i)=>{if(i.stopPropagation(),o.focus!==r)Pf(o,r);else if(p.fresh)Sf(o)}),o.cardEls.push({el:b,card:p,index:r}),o.metaEls.set(r,f),o.stack.insertBefore(b,o.rail)}),lT(o),df(o)}function qa(o){if(window.clearTimeout(o.switchTimer),!o.opened||o.closing)return;let p=o.versions[o.focus];if(!p||p.fresh)return;if(p.current||o.used===p.number)return;o.switchTimer=window.setTimeout(()=>{if(Po!==o||o.closing)return;Xi(o,p)},zh)}function Pf(o,p){let r=Math.max(0,Math.min(o.versions.length-1,p));if(r===o.focus){let n=o.versions[o.focus];if(n&&n.fresh)Sf(o);else qa(o);return}o.focus=r,df(o);let b=o.versions[o.focus];if(b&&b.fresh)Sf(o);else qa(o)}function Cc(o,p){Pf(o,o.focus+p)}function Xi(o,p){let r=o.switchChain.catch(()=>{return}).then(async()=>{if(Po!==o)return;if(o.used===p.number)return;o.msg="",Un(o);try{let b=await L("POST",`/nodes/${encodeURIComponent(o.nodeId)}/versions/switch`,{number:p.number});if(Po!==o)return;if(b.status>=200&&b.status<300){o.used=p.number,o.versions=o.versions.map((c)=>({...c,current:c.number===p.number,fresh:c.number===p.number?!1:c.fresh}));let n=o.versions.findIndex((c)=>c.number===p.number);if(n>=0)o.focus=n;if(A){let c=A.nodes.map((a)=>a.id===o.nodeId?{...a,currentVersion:p.number,sessionId:p.sessionId??a.sessionId,versions:o.versions.map((x)=>({...x}))}:a);to({...A,nodes:c})}LT(`${o.nodeTitle} 换成了第 ${p.number} 版`),n0(o),fo()}else o.msg=`切换版本失败：${F(b.json??{},b.status)}`,Un(o)}catch(b){o.msg=`切换版本失败：${y(b)}`,Un(o)}});return o.switchChain=r.catch(()=>{return}),r}async function Sf(o){if(o.creating||o.closing)return;let p=o.versions[o.focus];if(!p||!p.fresh)return;o.creating=!0,window.clearTimeout(o.switchTimer);try{let r=await L("POST",`/nodes/${encodeURIComponent(o.nodeId)}/versions`,{});if(Po!==o)return;if(r.status>=200&&r.status<300){let b=A?.nodes.find((x)=>x.id===o.nodeId),n=r.json??{},c=null,a;if(Array.isArray(n.versions))a=typeof n.currentVersion==="number"?n.currentVersion:void 0,c=Ta(n.versions,a,b);else if(n.node&&Array.isArray(n.node.versions))a=typeof n.node.currentVersion==="number"?n.node.currentVersion:void 0,c=Ta(n.node.versions,a,b);if(!c){let x=await L("GET",`/nodes/${encodeURIComponent(o.nodeId)}/versions`);if(x.status>=200&&x.status<300&&x.json&&Array.isArray(x.json.versions))a=typeof x.json.currentVersion==="number"?x.json.currentVersion:a,c=Ta(x.json.versions,a,b)}if(c&&c.length>0){o.versions=c;let x=c.find((i)=>i.current);o.used=x?.number??null;let f=c.findIndex((i)=>i.current===!0);o.focus=f>=0?f:Math.max(0,c.findIndex((i)=>i.number===p.number))}else{o.versions=o.versions.map((f)=>f.number===p.number?{...f,fresh:!1,current:!0}:{...f,current:!1,fresh:f.fresh});let x=o.versions.findIndex((f)=>f.number===p.number);o.focus=x>=0?x:o.focus,o.used=p.number}o.msg="",n0(o),fo()}else o.msg=`新建版本失败：${F(r.json??{},r.status)}`,Un(o)}catch(r){o.msg=`新建版本失败：${y(r)}`,Un(o)}finally{o.creating=!1}}function Ii(o){if(window.clearTimeout(o.switchTimer),document.removeEventListener("keydown",zi,!0),o.root.remove(),Po===o)Po=null}function zi(o){let p=Po;if(!p)return;if(o.key==="Escape")o.preventDefault(),o.stopPropagation(),Ba();else if(o.key==="ArrowUp")o.preventDefault(),o.stopPropagation(),Cc(p,-1);else if(o.key==="ArrowDown")o.preventDefault(),o.stopPropagation(),Cc(p,1)}function Ba(o=!1){let p=Po;if(!p)return Promise.resolve();if(p.closing)return p.switchChain.catch(()=>{return});p.closing=!0,window.clearTimeout(p.switchTimer);let r=()=>{p.root.dataset.closing="",delete p.root.dataset.open;let n=typeof window.matchMedia==="function"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;window.setTimeout(()=>{if(Po===p)Ii(p)},o||n?0:260)};if(o)return r(),Promise.resolve();let b=p.versions[p.focus];if(b&&!b.fresh&&!b.current)return Xi(p,b).finally(r);return p.switchChain.catch(()=>{return}).finally(r)}async function DT(o){try{let p=await L("GET",`/nodes/${encodeURIComponent(o.nodeId)}/versions`);if(Po!==o||o.closing)return;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.versions)){let r=A?.nodes.find((c)=>c.id===o.nodeId),b=typeof p.json.currentVersion==="number"?p.json.currentVersion:void 0,n=Ta(p.json.versions,b,r);if(n.length>0){o.versions=n;let c=n.find((x)=>x.current);o.used=c&&!c.fresh?c.number:null;let a=n.findIndex((x)=>x.current===!0);if(o.focus=a>=0?a:0,!o.closing)n0(o),qa(o)}}}catch{}}function JT(o){if(Po&&Po.nodeId===o){Ba();return}if(Po)Ii(Po);let p=A?.nodes.find((O)=>O.id===o),r=_p.get(o);if(!p||!r)return;vr();let b=Math.max(84,Ao),n=_("bp-vs"),c=_("bp-vs-dim");c.addEventListener("pointerdown",(O)=>{O.stopPropagation(),Ba()});let a=_("bp-vs-stack");a.tabIndex=-1,a.setAttribute("role","dialog"),a.setAttribute("aria-modal","true"),a.setAttribute("aria-label",`${p.title} 的版本`),a.style.left=`${r.x}px`,a.style.top=`${r.y}px`,a.style.width=`${No}px`,a.style.height=`${b}px`,a.addEventListener("pointerdown",(O)=>O.stopPropagation()),a.addEventListener("click",(O)=>O.stopPropagation());let x=_("bp-vs-rail");x.style.left=`${No+12}px`;let f=Mi(p),i=Math.max(0,f.findIndex((O)=>O.current===!0)),h={nodeId:o,nodeTitle:p.title,root:n,stack:a,rail:x,msgEl:null,versions:f,focus:i,opened:!1,closing:!1,msg:"",used:f[i]&&!f[i].fresh?f[i].number:null,creating:!1,wheelAcc:0,wheelAt:0,switchTimer:0,switchChain:Promise.resolve(),cardEls:[],metaEls:new Map};Po=h,a.addEventListener("wheel",(O)=>{O.preventDefault(),O.stopPropagation();let S=performance.now();if(S-h.wheelAt<140)return;if(h.wheelAcc+=O.deltaY,Math.abs(h.wheelAcc)>=40)Cc(h,h.wheelAcc>0?1:-1),h.wheelAcc=0,h.wheelAt=S},{passive:!1}),n.append(c,a),n.addEventListener("wheel",(O)=>{O.preventDefault(),O.stopPropagation()},{passive:!1}),a.append(x),yp.append(n),n0(h),document.addEventListener("keydown",zi,!0);try{a.focus({preventScroll:!0})}catch{a.focus()}let T=typeof requestAnimationFrame==="function"?requestAnimationFrame:(O)=>window.setTimeout(()=>O(Date.now()),16);T(()=>T(()=>{if(Po!==h)return;h.opened=!0,n.dataset.open="",n.removeAttribute("data-closing"),df(h),qa(h)})),DT(h)}function Wf(){if(vp=[],ea=null,Ga="",Fp)Fp.replaceChildren(),Fp.hidden=!0}function ZT(){if(vp.length===0&&Ga===""&&ea===null)return;Wf()}async function di(o){let p;try{p=await L("GET",`/nodes/${encodeURIComponent(o)}/pending`)}catch(r){gc(`服务不可用：${y(r)}`);return}if(J!==o)return;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.pending))vp=p.json.pending,ea=o,Pi();else if(p.status!==404)V(`读取待办失败：${F(p.json??{},p.status)}`,"error")}function Pi(){let o=JSON.stringify(vp);if(o===Ga)return;if(Ga=o,Fp.replaceChildren(),Fp.hidden=vp.length===0,vp.length===0)return;Fp.append(_("bp-pending-title",`待处理（${vp.length}）`));let p=ea;for(let r of vp)Fp.append(r.kind==="permission"?Vi(r,p):Hi(r,p))}function Wi(o,p){return`${o??""}::${p}`}function Vi(o,p){let r=_("bp-pending-card");r.dataset.pendingKind="permission",r.dataset.pendingId=o.id;let b=_("bp-pending-head");if(b.append(N("bp-pending-kind","权限请求"),N("bp-pending-action",o.action||"unknown")),r.append(b),o.message)r.append(_("bp-pending-msg",o.message));let n=Array.isArray(o.resources)?o.resources:[];if(n.length>0){let i=_("bp-pending-resources");for(let h of n)i.append(_("bp-pending-resource",String(h)));r.append(i)}let c=_("bp-pending-actions"),a=M("批准 (once)","bp-btn bp-btn-primary bp-sm");a.addEventListener("click",()=>void Oc(o,{decision:"once"},{nodeId:p}));let x=M("总是允许 (always)","bp-btn bp-sm");x.addEventListener("click",()=>void Oc(o,{decision:"always"},{nodeId:p}));let f=M("拒绝 (reject)","bp-btn bp-btn-danger bp-sm");return f.addEventListener("click",()=>void Oc(o,{decision:"reject"},{nodeId:p})),c.append(a,x,f),r.append(c),r}function P_(o){if(o===void 0||o===null)return"";if(Array.isArray(o))return o.map(String).join(",");return String(o)}function Vf(o,p){if(o.hidden)return!1;if(!Array.isArray(o.when)||o.when.length===0)return!0;for(let r of o.when){if(!r||typeof r.key!=="string")continue;let b=P_(p[r.key])===P_(r.value);if(r.op==="eq"&&!b)return!1;if(r.op==="neq"&&b)return!1}return!0}function Li(o){let p={};for(let r of o)p[r.field.key]=r.read();return p}function QT(o,p){if(o.type==="boolean")return p.checked;if(o.type==="multiselect")return Array.from(p.selectedOptions).map((b)=>b.value);return p.value}function FT(o,p,r,b){let n=_("bp-form-field");n.dataset.fieldKey=p.key;let c=p.title||p.key,a=r[p.key]!==void 0?r[p.key]:p.default;if(p.type==="external"){if(n.append(_("bp-form-label",`${c}（外部内容，无需填写）`)),p.description)n.append(_("bp-form-desc",p.description));if(typeof p.url==="string"&&p.url){let h=document.createElement("a");h.href=p.url,h.target="_blank",h.rel="noreferrer",h.textContent=p.url,h.className="bp-form-link",n.append(h)}return null}let x;if(p.type==="boolean"){let h=document.createElement("label");h.className="bp-form-check";let T=document.createElement("input");if(T.type="checkbox",T.checked=a===!0,h.append(T,N("",c)),n.append(h),p.description)n.append(_("bp-form-desc",p.description));x=T}else{let h=document.createElement("label");if(h.className="bp-form-label",h.textContent=`${c}${p.required?" *":""}`,n.append(h),p.type==="string"&&Array.isArray(p.options)&&p.options.length>0){let T=document.createElement("select");T.className="bp-input";let O=document.createElement("option");O.value="",O.textContent=p.required?"请选择…":"（不填写）",T.append(O);for(let w of p.options){let R=document.createElement("option");if(R.value=String(w.value),R.textContent=w.label||w.value,w.description)R.title=w.description;T.append(R)}let S=typeof a==="string"?a:"";if(T.value=S,T.value!==S)T.value="";x=T}else if(p.type==="multiselect"){let T=document.createElement("select");T.className="bp-input",T.multiple=!0;let O=Array.isArray(p.options)?p.options:[];T.size=Math.min(Math.max(O.length,2),5);let S=new Set(Array.isArray(a)?a.map(String):[]);for(let w of O){let R=document.createElement("option");if(R.value=String(w.value),R.textContent=w.label||w.value,w.description)R.title=w.description;R.selected=S.has(String(w.value)),T.append(R)}x=T}else if(p.type==="number"||p.type==="integer"){let T=document.createElement("input");if(T.type="number",T.className="bp-input",T.step=p.type==="integer"?"1":"any",typeof p.minimum==="number")T.min=String(p.minimum);if(typeof p.maximum==="number")T.max=String(p.maximum);T.value=typeof a==="number"||typeof a==="string"?String(a):"",x=T}else{let T=document.createElement("input");if(T.type=p.format==="email"?"email":p.format==="uri"?"url":p.format==="date"?"date":p.format==="date-time"?"datetime-local":"text",T.className="bp-input",p.placeholder)T.placeholder=p.placeholder;if(typeof p.minLength==="number")T.minLength=p.minLength;if(typeof p.maxLength==="number")T.maxLength=p.maxLength;T.value=typeof a==="string"?a:"",x=T}if(n.append(x),p.description)n.append(_("bp-form-desc",p.description))}let f;f={field:p,wrap:n,read:()=>QT(p,x)};let i=()=>{let h=ta.get(o)??{};h[p.key]=f.read(),ta.set(o,h);let T={};for(let O of b)T[O.field.key]=O.read();T[p.key]=f.read();for(let O of b)O.wrap.hidden=!Vf(O.field,T)};return x.addEventListener("input",i),x.addEventListener("change",i),b.push(f),f}function yT(o){let p={},r=Li(o);for(let b of o){let n=b.field;if(!Vf(n,r))continue;let c=n.title||n.key,a=r[n.key];if(n.type==="string"){let x=typeof a==="string"?a:a===void 0||a===null?"":String(a);if(x===""){if(n.required)return{answer:p,error:`请填写「${c}」`};continue}p[n.key]=x}else if(n.type==="number"||n.type==="integer"){let x=typeof a==="string"?a.trim():a===void 0||a===null?"":String(a);if(x===""){if(n.required)return{answer:p,error:`请填写「${c}」`};continue}let f=Number(x);if(!Number.isFinite(f))return{answer:p,error:`「${c}」必须是数字`};if(n.type==="integer"&&!Number.isInteger(f))return{answer:p,error:`「${c}」必须是整数`};p[n.key]=f}else if(n.type==="boolean")p[n.key]=a===!0;else if(n.type==="multiselect"){let x=Array.isArray(a)?a.map(String):[];if(x.length===0){if(n.required)return{answer:p,error:`请至少选择一项「${c}」`};continue}p[n.key]=x}else if(typeof a==="string"&&a!=="")p[n.key]=a;else if(n.required)return{answer:p,error:`请填写「${c}」`}}return{answer:p}}function Hi(o,p){let r=o.form??{id:o.id,title:o.title??"",fields:[]},b=r.title||o.title||o.id,n=_("bp-pending-card");n.dataset.pendingKind="form",n.dataset.pendingId=o.id;let c=_("bp-pending-head");c.append(N("bp-pending-kind","表单"),N("bp-pending-action",b)),n.append(c);let a=Wi(p,o.id),x=ta.get(a)??{},f=[],i=_("bp-form-fields"),h=Array.isArray(r.fields)?r.fields:[];for(let R of h){if(!R||typeof R.key!=="string"||R.hidden)continue;let $=FT(a,R,x,f);if($)i.append($.wrap)}if(f.length===0)i.append(_("bp-form-desc","这个表单没有可填写的字段，可直接提交。"));let T=Li(f);for(let R of f)R.wrap.hidden=!Vf(R.field,T);n.append(i);let O=_("bp-pending-actions"),S=M("提交","bp-btn bp-btn-primary bp-sm");S.addEventListener("click",()=>{let R=yT(f);if(R.error){let $=`表单「${b}」：${R.error}`;if(p&&!rp.hidden)bp($);else V($,"error");return}Oc(o,{body:{answer:R.answer}},{nodeId:p})});let w=M("取消表单","bp-btn bp-sm");return w.addEventListener("click",()=>void Oc(o,{cancel:!0},{nodeId:p})),O.append(S,w),n.append(O),n}function W_(o,p,r){for(let b of[Fp,wb]){if(!b)continue;for(let n of b.querySelectorAll(".bp-pending-card")){if(n.dataset.pendingKind!==o||n.dataset.pendingId!==p)continue;for(let c of n.querySelectorAll("button, input, select"))c.disabled=r;n.classList.toggle("bp-pending-busy",r)}}}async function Oc(o,p,r={}){let b=r.nodeId!==void 0?r.nodeId:J;if(!b)return;let n=`reply:${o.kind}:${o.id}`;if(s.has(n))return;s.add(n),W_(o.kind,o.id,!0);let c={kind:o.kind,id:o.id,...p};try{let a=await L("POST",`/nodes/${encodeURIComponent(b)}/reply`,c);if(a.status>=200&&a.status<300){if(J===b){if(vp=vp.filter((f)=>!(f.kind===o.kind&&f.id===o.id)),Pi(),A?.nodes.find((f)=>f.id===b))Op()}if(!rp.hidden)Gr=Gr.filter((x)=>!(x.nodeId===b&&x.kind===o.kind&&x.id===o.id)),f0(),bp(null);ta.delete(Wi(b,o.id)),fo()}else{let x=`提交失败：${F(a.json??{},a.status)}`;if(!rp.hidden)bp(x);else V(x,"error")}}catch(a){let x=`提交失败：${y(a)}`;if(!rp.hidden)bp(x);else V(x,"error")}finally{s.delete(n),W_(o.kind,o.id,!1),no()}}function Ki(o){return o.status==="running"||o.status==="waiting"||(o.pendingCount??0)>0}function Lf(){if(sb=null,Nb=null,Ma="",xa=null,Yo)Yo.hidden=!0,Yo.scrollTop=0;if(ir)ir.replaceChildren();if(kr)kr.textContent="",kr.classList.remove("bp-placeholder-text");if(Xb)Xb.textContent="";if(pr)pr.hidden=!0}function li(){if(sb=null,Nb=null,Ma="",Yo)Yo.hidden=!0;if(ir)ir.replaceChildren();if(kr)kr.textContent="",kr.classList.remove("bp-placeholder-text");if(Xb)Xb.textContent="";if(pr)pr.hidden=!0}async function YT(){if(!wa||Ux)return;let o=J;if(!o)return;let p=A?.nodes.find((r)=>r.id===o);if(!p||!Ki(p)){if(sb||Nb)li();return}Ux=!0;try{let r;try{r=await L("GET",`/nodes/${encodeURIComponent(o)}/live`)}catch{return}if(J!==o)return;if(r.status>=200&&r.status<300&&r.json&&typeof r.json==="object"){if(sb=r.json,Nb=o,mT(),sb.status==="idle"&&p.status!=="idle")fo()}}finally{Ux=!1}}function mT(){let o=sb,p=Nb;if(!o||!p||J!==p)return;let r=o.current??{text:"",reasoning:"",tools:[]},b=Array.isArray(r.tools)?r.tools:[],n=typeof r.text==="string"?r.text:"",c=typeof r.reasoning==="string"?r.reasoning:"",a=typeof o.status==="string"?o.status:"";Yo.hidden=!1,_f.textContent=a==="waiting"?"实时输出（等待批准/答复）":"实时输出";let x=JSON.stringify([p,a,n,c,b.map((h)=>[h.name,h.state,h.detail??""])]);if(x===Ma)return;let f=Yo.scrollHeight-Yo.scrollTop-Yo.clientHeight<48;Ma=x,ir.hidden=b.length===0,ir.replaceChildren();for(let h of b){let T=_("bp-liveout-tool");T.dataset.state=h.state;let O=h.name||"tool";T.textContent=`[tool] ${O} ${h.state}${h.detail?" · "+h.detail:""}`,T.title=T.textContent,ir.append(T)}pr.hidden=c==="",Xb.textContent=c;let i=!n&&b.length===0&&!c;if(kr.textContent=i?"等待模型输出…":n,kr.classList.toggle("bp-placeholder-text",i),f)Yo.scrollTop=Yo.scrollHeight}async function c0(o){let p;try{p=await L("GET",`/nodes/${encodeURIComponent(o)}/messages`)}catch(r){gc(`服务不可用：${y(r)}`);return}if(J!==o)return;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.messages))V_(o,p.json.messages);else if(p.status===400&&p.json?.error==="no-session")V_(o,[]);else if(p.status!==404)V(`读取消息失败：${F(p.json??{},p.status)}`,"error")}function V_(o,p){let r=JSON.stringify(p),b=ua===o;if(b&&r===sa)return;let n=!b||wp.scrollHeight-wp.scrollTop-wp.clientHeight<48;if(sa=r,ua=o,wp.replaceChildren(),p.length===0){wp.append(_("bp-msg-empty","还没有消息。点击「运行」让节点开始工作，或在下方发送消息。"));return}for(let c of p)wp.append(jT(c));if(n)wp.scrollTop=wp.scrollHeight}function jT(o){let p=o.role==="user"||o.role==="assistant"?o.role:"other",r=_(`bp-msg bp-msg-${p}`),b=_("bp-bubble"),n=typeof o.text==="string"?o.text:"",c=Array.isArray(o.tools)?o.tools:[];if(n)b.append(_("bp-msg-text",n));for(let a of c)b.append(_("bp-tool",`[tool] ${a}`));if(!n&&c.length===0)b.append(_("bp-tool","…"));return r.append(b),r}async function yn(o,p){let r=`${p}:${o}`;if(s.has(r))return;s.add(r),no();let b=A?.nodes.find((x)=>x.id===o),n=p==="run"&&b?.status==="error",c=p==="stop"?"stop":"start",a=p==="stop"?"停止":n?"重试":"启动";try{let x=await L("POST",`/nodes/${encodeURIComponent(o)}/${c}`);if(!(x.status>=200&&x.status<300))V(`${a}失败：${F(x.json??{},x.status)}`,"error")}catch(x){V(`${a}失败：${y(x)}`,"error")}finally{s.delete(r),no(),fo()}}async function L_(o){if(s.has("start-all")||s.has("stop-all"))return;s.add(o),no();let p=o==="start-all"?"全部启动":"全部停止";try{let r=await L("POST",`/${o}`);if(r.status>=200&&r.status<300){let n=((r.json??{}).results??[]).filter((c)=>!c.ok);if(n.length>0){let c=n[0],a=`${c.title??c.id}：${c.error??"失败"}${c.detail?" — "+c.detail:""}`;V(`${p}：${n.length} 个节点失败（${a}）`,"warn",8000)}}else V(`${p}失败：${F(r.json??{},r.status)}`,"error")}catch(r){V(`${p}失败：${y(r)}`,"error")}finally{s.delete(o),no(),fo()}}async function H_(){let o=J;if(!o)return;let p=Rp.value.trim();if(!p){Rp.focus();return}if(s.has("say"))return;s.add("say"),no();try{let r=await L("POST",`/nodes/${encodeURIComponent(o)}/say`,{text:p});if(r.status>=200&&r.status<300){if(J===o)Rp.value="";await c0(o),fo()}else V(`发送失败：${F(r.json??{},r.status)}`,"error")}catch(r){V(`发送失败：${y(r)}`,"error")}finally{s.delete("say"),no()}}function db(){if(Pp===null)return;Pp=null,window.clearTimeout(mx),Mb.textContent="删除节点",Sb.hidden=!0,Cb.checked=!1}function Di(o){return Pp!==null&&Pp.nodeId===o&&Date.now()<Pp.expireAt}function Ji(){window.clearTimeout(mx),mx=window.setTimeout(()=>{let o=Pp;if(!o||Date.now()<o.expireAt)return;db()},Rf+50)}function qT(){if(!Pp)return;Pp.expireAt=Date.now()+Rf,Ji()}function BT(){let o=J;if(!o)return;if(Di(o)){let p=Cb.checked;db(),Zi(o,p);return}Pp={nodeId:o,expireAt:Date.now()+Rf},Ji(),Cb.checked=!1,Sb.hidden=!1,Mb.textContent="再点一次确认删除"}async function Zi(o,p){let r=`del:${o}`;if(s.has(r))return;s.add(r),no();try{let b=await L("DELETE",`/nodes/${encodeURIComponent(o)}`,{deleteSession:p});if(b.status>=200&&b.status<300){let n=b.json??{};if(typeof n.sessionDeleteError==="string"&&n.sessionDeleteError)V(`节点已移入回收站，但删除 OpenCode 会话失败：${n.sessionDeleteError}`,"warn",8000);if(J===o)uc();if(fo(),!fr.hidden)Nc()}else V(`删除失败：${F(b.json??{},b.status)}`,"error")}catch(b){V(`删除失败：${y(b)}`,"error")}finally{s.delete(r),no()}}function Hf(){if($p=null,Bp=null,Ir)Ir.hidden=!0,Ir.textContent=""}function nc(){if(!Ir)return;Ir.hidden=!Bp,Ir.textContent=Bp??""}function vT(){let o=J;if(!o)return;let p=A?.nodes.find((r)=>r.id===o);if(!p)return;db(),$p=o,Bp=null,Up.value=p.title,Dr.value=p.prompt,Op(),no(),Up.focus()}function Ix(){if($p===null)return;$p=null,Bp=null,Op(),no()}async function zx(){let o=$p;if(!o)return;let p=`edit:${o}`;if(s.has(p))return;let r=Up.value.trim();if(!r){Bp="节点名称不能为空",nc(),no(),Up.focus();return}s.add(p),Bp=null,nc(),no();try{let b=await L("PATCH",`/nodes/${encodeURIComponent(o)}`,{title:r,prompt:Dr.value.trim()}),n=b.json?.node;if(b.status>=200&&b.status<300&&n&&n.id===o){if($p===o)$p=null,Bp=null;if(A){let c=A.nodes.map((a)=>a.id===o?{...a,title:n.title,prompt:n.prompt}:a);to({...A,nodes:c})}fo()}else if($p===o)Bp=`保存失败：${F(b.json??{},b.status)}`,nc()}catch(b){if($p===o)Bp=`保存失败：${y(b)}`,nc()}finally{s.delete(p),no()}}function Qi(){if(!ub)return;r0(ub,`回收站 (${Cf})`),ub.title="打开回收站"}function eT(o){if(typeof o!=="number"||!Number.isFinite(o))return"";let p=new Date(o),r=(b)=>String(b).padStart(2,"0");return`${p.getFullYear()}-${r(p.getMonth()+1)}-${r(p.getDate())} ${r(p.getHours())}:${r(p.getMinutes())}:${r(p.getSeconds())}`}function og(){fr.hidden=!1,pb(),Nc()}function dx(){fr.hidden=!0}async function Nc(){let o;try{o=await L("GET","/trash")}catch(p){V(`读取回收站失败：${y(p)}`,"error");return}if(!(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.items))){V(`读取回收站失败：${F(o.json??{},o.status)}`,"error");return}xn=o.json.items,Cf=xn.length,Qi(),pb()}function pb(){if(!eb)return;if(eb.replaceChildren(),xn.length===0)eb.append(_("bp-trash-empty","回收站是空的"));else for(let o of xn)eb.append(pg(o));Za.disabled=gp||xn.length===0,gn.disabled=gp}function pg(o){let p=_("bp-trash-item");p.dataset.trashId=o.id;let r=_("bp-trash-item-head"),b=N("bp-trash-item-title",o.title);b.title=o.title,r.append(b);let n=_("bp-trash-item-meta"),c=N("",`删除时间：${eT(o.deletedAt)}`);c.title=String(o.deletedAt);let a=N("",o.sessionId?"已绑定 OpenCode 会话":"未绑定会话");if(o.sessionId)a.title=o.sessionId;n.append(c,a);let x=_("bp-trash-item-actions"),f=M("恢复","bp-btn bp-btn-primary bp-sm");f.disabled=gp,f.addEventListener("click",()=>void rg(o.id));let i=M("彻底删除","bp-btn bp-btn-danger bp-sm");return i.disabled=gp,i.addEventListener("click",()=>void bg(o.id)),x.append(f,i),p.append(r,n,x),p}async function rg(o){if(gp)return;gp=!0,pb();try{let p=await L("POST",`/trash/${encodeURIComponent(o)}/restore`);if(p.status>=200&&p.status<300)await Nc(),fo();else V(`恢复失败：${F(p.json??{},p.status)}`,"error")}catch(p){V(`恢复失败：${y(p)}`,"error")}finally{gp=!1,pb()}}async function bg(o){if(gp)return;let p=gn.checked;gp=!0,pb();try{let r=await L("DELETE",`/trash/${encodeURIComponent(o)}`,{deleteSession:p});if(r.status>=200&&r.status<300){let b=r.json??{};if(typeof b.sessionDeleteError==="string"&&b.sessionDeleteError)V(`节点已彻底删除，但删除 OpenCode 会话失败：${b.sessionDeleteError}`,"warn",8000);await Nc(),fo()}else V(`彻底删除失败：${F(r.json??{},r.status)}`,"error")}catch(r){V(`彻底删除失败：${y(r)}`,"error")}finally{gp=!1,pb()}}async function ng(){if(gp||xn.length===0)return;let o=gn.checked;gp=!0,pb();try{let p=await L("POST","/trash/empty",{deleteSession:o});if(p.status>=200&&p.status<300){let r=p.json??{},b=Array.isArray(r.sessionDeleteErrors)?r.sessionDeleteErrors.length:0;if(b>0)V(`回收站已清空：移除 ${r.removed??0} 个节点，删除 ${r.sessionsDeleted??0} 个会话，${b} 个会话删除失败`,"warn",8000);await Nc(),fo()}else V(`清空回收站失败：${F(p.json??{},p.status)}`,"error")}catch(p){V(`清空回收站失败：${y(p)}`,"error")}finally{gp=!1,pb()}}function Fi(o){return o?`?directory=${encodeURIComponent(o)}`:""}function cg(o){let p=String(o??"").trim();if(!p)return"";let r=(Array.isArray(np)?np:[]).find((b)=>b.directory===p);if(r){let b=(r.displayName||r.name||Pr(r.directory)).trim();if(b)return b}return Pr(p)}function Mc(o){if(Q||!o)return"";let p=A?.nodes.find((b)=>b.id===o);if(!p)return"";let r=p.directory??Yp;return cg(r)}function ag(){if(!Q)return{inbox:v_,receipts:e_};let o=0,p=0;for(let r of A?.nodes??[]){if(r.directory!==Q)continue;o+=Number(r.pendingCount??0),p+=Number(r.receiptCount??0)}return{inbox:o,receipts:p}}function a0(){if(!tb)return;let o=ag();r0(tb,`收件箱 (${o.inbox+o.receipts})`),tb.title=Q?"打开收件箱（当前项目的待处理权限/表单与节点收件）":"打开收件箱（待处理的权限/表单与节点收件）"}function x0(){Gr=[],Np=[],qx="",Bx="",Fx="",$a="",f0(),Xc(),_0(),$n(),a0()}function bp(o){if(!On)return;On.textContent=o??"",On.hidden=!o}function Ef(){bp(null),rp.hidden=!1,f0(),Xc(),tn()}function Px(){rp.hidden=!0,bp(null)}async function tn(){let o=++C_,p=Q,r=Fi(p),[b,n]=await Promise.allSettled([L("GET",`/inbox${r}`),L("GET",`/receipts${r}`)]);if(o!==C_||p!==Q)return;let c=!rp.hidden,a=!1;if(b.status==="rejected"){if(c)bp(`读取收件箱失败：${y(b.reason)}`)}else{let x=b.value;if(x.status>=200&&x.status<300&&x.json&&Array.isArray(x.json.items))Gr=x.json.items,f0(),a=!0;else if(c)bp(`读取收件箱失败：${F(x.json??{},x.status)}`)}if(n.status==="rejected"){if(c)bp(`读取节点收件失败：${y(n.reason)}`)}else{let x=n.value;if(x.status>=200&&x.status<300&&x.json&&Array.isArray(x.json.receipts))Np=x.json.receipts,Xc(),_0();else if(a&&c)bp(`读取节点收件失败：${F(x.json??{},x.status)}`)}$n(),a0()}function xg(){try{let o=sessionStorage.getItem(B_);if(!o)return;let p=JSON.parse(o);if(Array.isArray(p)){for(let r of p)if(typeof r==="string"&&r)Ua.add(r)}}catch{}}function fg(){try{sessionStorage.setItem(B_,JSON.stringify([...Ua]))}catch{}}function _g(){let o=[];for(let p of Np)o.push({key:`r:${p.id}`,label:Yi(p),receipt:p});for(let p of Gr){let r=typeof p.nodeNumber==="number"&&p.nodeNumber>0?`N${p.nodeNumber}`:"",b=p.nodeTitle||p.nodeId,n=p.kind==="permission"?"待批准":p.kind==="form"?"待填表":"";o.push({key:`p:${p.nodeId}:${p.kind}:${p.id}`,label:`${r?`${r} `:""}${b}${n?` · ${n}`:""}`,entry:p})}return o}function ig(o){let p=o.receipt?.nodeId??o.entry?.nodeId??"";if(!p)return;let r=A?.nodes.find((n)=>n.id===p);if(!r){V("这条提醒对应的节点不存在或已删除","warn",4000);return}let b=r.directory??Yp;if(Q&&Q!==b){if(Q=b,sf="",cp="",x0(),A)to(A);tn()}if(ja(p),(r.pendingCount??0)>0)di(p)}function yi(){if(!tr||!Vp)return;let o=Vp.querySelector(".bp-float-top");if(!o)return;tr.style.top=`${o.offsetTop+o.offsetHeight+10}px`}function $n(){if(!tr)return;yi();let o=_g(),p=(c)=>Mc(c.receipt?.nodeId??c.entry?.nodeId),r=o.filter((c)=>!Ua.has(c.key)),b=JSON.stringify([Q,r.map((c)=>[c.key,c.label,p(c)]),o.map((c)=>c.key)]);if(b===Fx)return;if(Fx=b,r.length===0){tr.hidden=!0,fc.replaceChildren();return}tr.hidden=!1;let n=r.filter((c)=>c.receipt&&c.receipt.kind==="confirm").length;ex.textContent=`待你 ${r.length}`,Xa.textContent=`待确认 ${n}`,Xa.hidden=n===0,fc.replaceChildren();for(let c of r){let a=_("bp-rail-row");a.dataset.railKey=c.key;let x=N("bp-rail-box");x.setAttribute("aria-hidden","true");let f=M("","bp-rail-main"),i=p(c);if(i){let O=N("bp-project-badge",i);O.title=i,f.append(O)}let h=N("bp-rail-label",c.label);h.title=c.label,f.append(h,N("bp-rail-arrow","→")),f.title=i?`${i} · 打开 ${c.label}`:`打开 ${c.label}`,f.addEventListener("click",()=>ig(c));let T=M("×","bp-rail-x");T.title="忽略这条提醒（收件箱里仍在）",T.setAttribute("aria-label",`忽略提醒 ${c.label}`),T.addEventListener("click",(O)=>{O.stopPropagation(),Ua.add(c.key),fg(),$n()}),a.append(x,f,T),fc.append(a)}}function f0(){if(!wb)return;let o=Gr.map((r)=>Mc(r.nodeId)),p=JSON.stringify([Q,Gr,o]);if(p===qx)return;if(qx=p,wb.replaceChildren(),Gr.length===0){wb.append(_("bp-inbox-empty","收件箱是空的"));return}for(let r of Gr)wb.append(kg(r))}function kg(o){let p=_("bp-inbox-item");p.dataset.inboxNodeId=o.nodeId;let r=_("bp-inbox-item-head"),b=Mc(o.nodeId);if(b){let c=N("bp-project-badge",b);c.title=b,r.append(c)}let n=N("bp-inbox-item-title",o.nodeTitle||o.nodeId);return n.title=o.nodeTitle||o.nodeId,r.append(n),p.append(r),p.append(o.kind==="permission"?Vi(o,o.nodeId):Hi(o,o.nodeId)),p}function Yi(o){let p=o.numberLabel??(typeof o.nodeNumber==="number"&&o.nodeNumber>0?`N${o.nodeNumber}`:""),r=o.nodeTitle?`「${o.nodeTitle}」`:"";return`${p}${r}`.trim()||o.nodeId}function Xc(){if(!on)return;let o=Np.map((b)=>Mc(b.nodeId)),p=JSON.stringify([Q,Np,o]);if(p===Bx)return;if(Bx=p,Qa)Qa.textContent=`节点收件（${Np.length}）`;if(on.replaceChildren(),Np.length===0){on.append(_("bp-inbox-empty","没有待收件的节点消息"));return}let r=Q==="";for(let b of Np)on.append(mi(b,bp,r))}function mi(o,p=bp,r=!1){let b=_("bp-receipt-item");b.dataset.receiptId=o.id,b.dataset.kind=o.kind;let n=_("bp-inbox-item-head"),c=Yi(o),a=N("bp-receipt-tag",o.kind==="answer"?"答":"定");a.title=o.kind==="answer"?"它在问你，等你回复":"它在等你知晓/确认";let x=r?Mc(o.nodeId):"";if(x){let T=N("bp-project-badge",x);T.title=x,n.append(T)}let f=N("bp-inbox-item-title",c);f.title=c,n.append(a,f);let i=_("bp-receipt-text",o.text||"（没有文本）");if(o.kind==="answer")i.classList.add("bp-receipt-question");i.title=o.text||"",b.append(n,i);let h=s.has(`receipt:${o.id}`);if(o.kind==="answer"){let T=_("bp-receipt-actions"),O=document.createElement("textarea");O.className="bp-textarea bp-receipt-input",O.rows=1,O.placeholder="回复它…（Ctrl+Enter 发送）",O.setAttribute("aria-label",`回复 ${c}`),O.value=na.get(o.id)??"";let S=M("回复","bp-btn bp-btn-primary bp-sm"),w=()=>{S.disabled=!O.value.trim()||s.has(`receipt:${o.id}`)};O.addEventListener("input",()=>{na.set(o.id,O.value),w()});let R=()=>{if(S.disabled)return;hg(o,O,S,p)};S.addEventListener("click",R),O.addEventListener("keydown",(t)=>{if(t.key==="Enter"&&(t.ctrlKey||t.metaKey))t.preventDefault(),R()});let $=_("bp-receipt-quick");for(let t of Th){let l=M(t,"bp-btn bp-sm bp-receipt-quick-btn");l.title=`把「${t}」填入回复框，可修改后再点「回复」`,l.addEventListener("click",()=>{O.value=t,na.set(o.id,t),O.focus();let I=O.value.length;try{O.setSelectionRange(I,I)}catch{}w()}),$.append(l)}w(),T.append(O,S),b.append($,T)}else{let T=_("bp-receipt-actions"),O=M("知道了","bp-btn bp-sm");O.title="看过即完成（待确认收件）",O.disabled=h,O.addEventListener("click",()=>void Tg(o,O,p)),T.append(O),b.append(T)}return b}function ji(o){Np=Np.filter((p)=>p.id!==o),na.delete(o),Xc(),_0(),$n()}async function hg(o,p,r,b=bp){let n=p.value.trim();if(!n)return;let c=`receipt:${o.id}`;if(s.has(c))return;s.add(c),r.disabled=!0;try{let a=await L("POST",`/nodes/${encodeURIComponent(o.nodeId)}/receipts/reply`,{text:n});if(a.status>=200&&a.status<300)ji(o.id),b(null),fo();else b(`回复失败：${F(a.json??{},a.status)}`),r.disabled=!1}catch(a){b(`回复失败：${y(a)}`),r.disabled=!1}finally{s.delete(c)}}async function Tg(o,p,r=bp){let b=`receipt:${o.id}`;if(s.has(b))return;s.add(b),p.disabled=!0;try{let n=await L("POST",`/nodes/${encodeURIComponent(o.nodeId)}/receipts/ack`);if(n.status>=200&&n.status<300)ji(o.id),r(null),fo();else r(`确认失败：${F(n.json??{},n.status)}`),p.disabled=!1}catch(n){r(`确认失败：${y(n)}`),p.disabled=!1}finally{s.delete(b)}}function Wx(o){if(oi=o,!Tn)return;Tn.textContent=o??"",Tn.hidden=!o}function qi(o){if(!Eb)return;let p=Np.filter((b)=>b.nodeId===o.id),r=JSON.stringify([o.id,p]);if(r!==$a){$a=r,Wx(null),Eb.hidden=p.length===0,ff.textContent=p.length===1?p[0].kind==="answer"?"待它回话（1）":"待确认 / 待处理（1）":`待它回话 / 待处理（${p.length}）`,la.replaceChildren();for(let b of p)la.append(mi(b,Wx))}else Eb.hidden=p.length===0;if(p.length===0)Wx(null)}function _0(){if(!J)return;let o=A?.nodes.find((p)=>p.id===J);if(o)qi(o)}async function Bi(){if(Sx)return;Sx=!0;let o=Q;try{let p=await L("GET",`/receipts${Fi(o)}`);if(o!==Q)return;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.receipts))Np=p.json.receipts,Xc(),_0(),$n(),a0()}catch{}finally{Sx=!1}}function Kf(o){return o.label??`F${o.number}`}function vi(){if(!$b)return;r0($b,`方案 (${er.length})`),$b.title="打开待确认方案（提案节点提出的新建 / 修改 / 删除）"}function zr(o){if(!Sn)return;Sn.textContent=o??"",Sn.hidden=!o}function K_(){zr(null),qo.hidden=!1,Lp(),i0(!0)}function Vx(){qo.hidden=!0,zr(null)}async function i0(o=!1){if(Ex)return;Ex=!0;try{let p=await L("GET","/proposals");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.proposals))ei(p.json.proposals);else if(!qo.hidden)zr(`读取方案失败：${F(p.json??{},p.status)}`)}catch(p){if(!qo.hidden)zr(`读取方案失败：${y(p)}`)}finally{Ex=!1}}function ei(o){let p=new Set(o.map((b)=>b.id));for(let b of[...dr.keys()])if(!p.has(b))dr.delete(b);let r=JSON.stringify(o);if(r===Na)return;if(Na=r,er=o,vi(),qo&&!qo.hidden)Lp();if(A)Wb(gr())}function Lp(){if(!pn)return;if(pn.replaceChildren(),er.length===0){pn.append(_("bp-inbox-empty","没有待确认的方案"));return}for(let o of er)pn.append(Og(o))}function l_(o,p){if(!p)return"";let r=o.items.find((c)=>c.key===p);if(r)return`${r.kind==="new"?"方案项":"节点"} ${r.key}${r.name?`「${r.name}」`:""}`;let b=Nf(p),n=b!==null?(A?.nodes??[]).find((c)=>c.number===b):void 0;return n?`${n.numberLabel??`N${n.number??0}`}「${n.title}」`:p}function D_(o){return`${o.numberLabel??(o.nodeNumber!==void 0?`N${o.nodeNumber}`:"")}「${o.name??o.targetTitle??""}」`.trim()}function gg(o){let p=_("bp-proposal-items");for(let r of o.items??[]){let b=_("bp-proposal-item");b.dataset.kind=r.kind;let n=_("bp-proposal-item-main");if(r.kind==="new"){let c=r.after?` · 接在 ${l_(o,r.after)}`:" · 接在提案节点下";n.append(N("bp-proposal-kind","新建"),N("bp-proposal-item-name",D_(r)),N("bp-agent-badge",`[${r.type??Wo}]`)),b.append(n,_("bp-proposal-item-sub",`${(r.description??"").trim()||"（无描述）"}${c}`))}else if(r.kind==="edit"){let c=r.targetTitle??r.name??"",a=r.after?` · 改接在 ${l_(o,r.after)}`:"";n.append(N("bp-proposal-kind","修改"),N("bp-proposal-item-name",`${r.numberLabel??""}「${c}」 →「${r.name??""}」`),N("bp-agent-badge",`[${r.type??Wo}]`)),b.append(n,_("bp-proposal-item-sub",`${(r.description??"").trim()||"（无描述）"}${a}`))}else n.append(N("bp-proposal-kind","删除"),N("bp-proposal-item-name",D_({...r,name:r.targetTitle??r.name}))),b.append(n);p.append(b)}return p}function Og(o){let p=_("bp-proposal-card");p.dataset.proposalId=o.id;let r=_("bp-proposal-head"),b=o.proposerNumber!==void 0?`N${o.proposerNumber}「${o.proposerTitle??""}」`:o.proposerTitle??o.proposerNodeId,n=_("bp-proposal-title",`方案 ${Kf(o)} · 由 ${b} 提出`);n.title=n.textContent??"",r.append(n),p.append(r);let c=dr.get(o.id);if(c){if(p.append(Ug(o,c)),c.error)p.append(_("bp-proposal-error",c.error));return p}let a=_("bp-proposal-actions"),x=s.has(`proposal:${o.id}`),f=M("编辑","bp-btn bp-sm");f.disabled=x,f.title="改名字/简介/类型/接在谁后面，撤掉某项，或添加新节点",f.addEventListener("click",()=>Sg(o));let i=M("确认","bp-btn bp-btn-primary bp-sm");i.disabled=x,i.addEventListener("click",()=>void Z_(o,"confirm"));let h=M("拒绝","bp-btn bp-btn-danger bp-sm");return h.disabled=x,h.addEventListener("click",()=>void Z_(o,"reject")),a.append(f,i,h),p.append(a),p.append(gg(o)),p}function Sg(o){let p={items:(o.items??[]).map((r)=>({key:r.key,kind:r.kind,...r.nodeId?{nodeId:r.nodeId}:{},...r.nodeNumber!==void 0?{nodeNumber:r.nodeNumber}:{},name:r.kind==="delete"?r.targetTitle??r.name??"":r.name??"",type:r.type??"",description:r.description??"",after:r.after??""})),error:null,busy:!1};dr.set(o.id,p),zr(null),Lp()}function Eg(o){dr.delete(o),zr(null),Lp()}function Ag(o){let p=new Set(o.map((r)=>r.key));for(let r=1;;r+=1){let b=`n${r}`;if(!p.has(b))return b}}function wg(o){let p=dr.get(o);if(!p||p.busy)return;let r=Array.isArray(e)&&e.length>0?e[0].id:Wo;p.items.push({key:Ag(p.items),kind:"new",name:"",type:r,description:"",after:""}),p.error=null,Lp()}function J_(o,p){let r=dr.get(o);if(!r||r.busy)return;let[b]=r.items.splice(p,1);if(b&&b.kind==="new"){for(let n of r.items)if(n.after===b.key)n.after=""}r.error=null,Lp()}function Ug(o,p){let r=_("bp-proposal-editor"),b=p.items,n=b.filter((S)=>S.kind==="new").map((S)=>S.key),c=(A?.nodes??[]).filter((S)=>!o.directory||(S.directory??Yp)===o.directory),a=p.items.length!==(o.items??[]).length,x=_("bp-proposal-editor-head");x.append(_("bp-proposal-hint","可改名字、简介、类型、接在谁后面；「撤除」删掉这一项；保存后生效（方案仍待确认）。"));let f=_("bp-proposal-actions"),i=M(p.busy?"保存中…":"保存方案","bp-btn bp-btn-primary bp-sm");i.disabled=p.busy,i.addEventListener("click",()=>void ug(o,p));let h=M("取消","bp-btn bp-sm");if(h.disabled=p.busy,h.addEventListener("click",()=>Eg(o.id)),f.append(i,h),x.append(f),r.append(x),b.length===0)r.append(_("bp-inbox-empty","方案里没有项了，添加一个或取消编辑"));b.forEach((S,w)=>{let R=_("bp-proposal-edit-item");R.dataset.kind=S.kind;let $=_("bp-proposal-item-main"),t=S.kind==="new"?"新建":S.kind==="edit"?"修改":"删除";if($.append(N("bp-proposal-kind",t)),S.kind==="delete"){$.append(N("bp-proposal-item-name",`${S.nodeNumber!==void 0?`N${S.nodeNumber} `:""}「${S.name}」`));let Z=M("撤除","bp-btn bp-btn-danger bp-sm");Z.disabled=p.busy,Z.addEventListener("click",()=>J_(o.id,w)),$.append(Z),R.append($),r.append(R);return}if(S.kind==="edit"&&S.nodeNumber!==void 0)$.append(N("bp-proposal-item-name",`N${S.nodeNumber}`));else if(S.kind==="new"&&S.key)$.append(N("bp-proposal-item-key",`方案项 ${S.key}`));let l=M("撤除","bp-btn bp-btn-danger bp-sm");l.disabled=p.busy,l.title="从方案里撤掉这一项",l.addEventListener("click",()=>J_(o.id,w)),$.append(l),R.append($);let I=_("bp-proposal-edit-grid"),W=document.createElement("input");W.type="text",W.className="bp-input",W.placeholder="名字",W.value=S.name,W.disabled=p.busy,W.setAttribute("aria-label","名字"),W.addEventListener("input",()=>{S.name=W.value}),I.append(go("名字",W));let Y=document.createElement("select");Y.className="bp-input",Y.disabled=p.busy,Y.setAttribute("aria-label","类型");let so=[...Array.isArray(e)?e:[]];if(S.type&&!so.some((Z)=>Z.id===S.type))so.unshift({id:S.type,name:S.type});if(so.length===0)so.push({id:S.type||Wo,name:S.type||Wo});for(let Z of so){let q=document.createElement("option");q.value=Z.id,q.textContent=$c(Z),Y.append(q)}Y.value=S.type||so[0].id,S.type=Y.value,Y.addEventListener("change",()=>{S.type=Y.value}),I.append(go("类型",Y));let ko=document.createElement("input");ko.type="text",ko.className="bp-input",ko.placeholder="简介（不超过 25 字）",ko.value=S.description,ko.disabled=p.busy,ko.setAttribute("aria-label","简介"),ko.addEventListener("input",()=>{S.description=ko.value}),I.append(go("简介",ko));let oo=document.createElement("select");oo.className="bp-input",oo.disabled=p.busy,oo.setAttribute("aria-label","接在谁后面");let Eo=document.createElement("option");Eo.value="",Eo.textContent=S.kind==="edit"?"不改父节点":"接在提案节点下（默认）",oo.append(Eo);for(let Z of n){if(Z===S.key)continue;let q=b.find((u)=>u.key===Z),G=document.createElement("option");G.value=Z,G.textContent=`方案项 ${Z}${q?.name?`「${q.name}」`:""}`,oo.append(G)}for(let Z of c){if(S.kind==="edit"&&Z.id===S.nodeId)continue;let q=Z.numberLabel??(typeof Z.number==="number"?`N${Z.number}`:Z.id),G=document.createElement("option");G.value=q,G.textContent=`${q}「${Z.title}」`,oo.append(G)}if(S.after&&![...oo.options].some((Z)=>Z.value===S.after)){let Z=document.createElement("option");Z.value=S.after;let q=Nf(S.after),G=q!==null?c.find((u)=>u.number===q):c.find((u)=>u.id===S.after);Z.textContent=G?`${G.numberLabel??`N${G.number??0}`}「${G.title}」`:S.after,oo.append(Z)}oo.value=S.after,oo.addEventListener("change",()=>{S.after=oo.value}),I.append(go(S.kind==="edit"?"改接在":"接在",oo)),R.append(I),r.append(R)});let T=M("+ 添加节点项","bp-btn bp-sm");T.disabled=p.busy,T.addEventListener("click",()=>wg(o.id));let O=_("bp-proposal-actions");if(O.append(T),a)O.append(N("bp-proposal-dirty","有改动未保存"));return r.append(O),r}function sg(o){return o.items.map((p)=>{let r={key:p.key,kind:p.kind};if(p.nodeId)r.nodeId=p.nodeId;if(p.nodeNumber!==void 0)r.nodeNumber=p.nodeNumber;if(p.kind==="delete")return r;if(r.name=p.name.trim(),r.type=p.type,r.description=p.description.trim(),p.after)r.after=p.after;return r})}async function ug(o,p){if(p.busy)return;p.busy=!0,p.error=null,Lp();try{let r=await L("PATCH",`/proposals/${encodeURIComponent(o.id)}`,{items:sg(p)});if(r.status>=200&&r.status<300&&r.json?.ok===!0&&r.json.proposal){dr.delete(o.id);let b=r.json.proposal;Na="",ei(er.map((n)=>n.id===o.id?b:n)),V(`方案 ${Kf(b)} 已保存`,"ok",3000),i0(!0),fo()}else p.busy=!1,p.error=`保存失败：${F(r.json??{},r.status)}`,Lp()}catch(r){p.busy=!1,p.error=`保存失败：${y(r)}`,Lp()}}async function Z_(o,p){let r=`proposal:${o.id}`;if(s.has(r))return;s.add(r),dr.delete(o.id),zr(null),Lp();let b=p==="confirm"?"确认":"拒绝";try{let n=await L("POST",`/proposals/${encodeURIComponent(o.id)}/${p}`);if(n.status>=200&&n.status<300&&n.json?.ok===!0){let c=Array.isArray(n.json.created)?n.json.created.length:0,a=Array.isArray(n.json.updated)?n.json.updated.length:0,x=Array.isArray(n.json.deleted)?n.json.deleted.length:0,f=p==="confirm"?`（新建 ${c} · 修改 ${a} · 删除 ${x}）`:"";if(V(`方案 ${Kf(o)} 已${b}${f}`,"ok",5000),er=er.filter((i)=>i.id!==o.id),Na="",vi(),!qo.hidden)Lp();if(A)Wb(gr());i0(!0),Vr(!0),fo()}else zr(`${b}失败：${F(n.json??{},n.status)}`)}catch(n){zr(`${b}失败：${y(n)}`)}finally{if(s.delete(r),!qo.hidden)Lp()}}var Gc=20;function k0(o){let p=o&&typeof o==="object"?o:{},r=p.defaultModel&&typeof p.defaultModel==="object"?p.defaultModel:null,b=Array.isArray(p.templates)?p.templates:[];return{defaultAgent:typeof p.defaultAgent==="string"&&p.defaultAgent?p.defaultAgent:Wo,defaultModel:r&&typeof r.providerID==="string"&&typeof r.id==="string"?{providerID:r.providerID,id:r.id,...r.variant?{variant:r.variant}:{}}:null,templates:b.filter((n)=>n&&typeof n.name==="string"&&typeof n.prompt==="string").map((n)=>({name:n.name,prompt:n.prompt}))}}function h0(o=!1){if(Jn)return Jn;if(Xo&&!o)return Promise.resolve();return Jn=(async()=>{try{let p=await L("GET","/settings");if(p.status>=200&&p.status<300&&p.json&&p.json.settings&&typeof p.json.settings==="object")Xo=k0(p.json.settings),cp="",Sp()}catch{}finally{Jn=null}})(),Jn}function cn(){if(!wn)return;wn.hidden=!Qr,wn.textContent=Qr??""}function Pb(){if(!dp)return;let o=dp.querySelectorAll(".bp-template-row").length;Fa.disabled=up||o>=Gc,Uc.disabled=up,Uc.textContent=up?"保存中…":"保存",rn.disabled=up;for(let p of dp.querySelectorAll("input, textarea, button"))p.disabled=up;dp.classList.toggle("bp-pending-busy",up)}function ok(o){Cp.replaceChildren();let p=Array.isArray(e)?e:null;if(p&&p.length>0){Cp.disabled=!1;for(let r of p){let b=document.createElement("option");b.value=r.id,b.textContent=$c(r),b.title=`节点类型（OpenCode agent）：${r.id}`,Cp.append(b)}}else Cp.disabled=!0;if(!p||!p.some((r)=>r.id===o)){let r=document.createElement("option");r.value=o,r.textContent=Wp!==null&&!p?`${o}（列表加载失败）`:o,Cp.append(r)}Cp.value=o}function pk(o){Ko.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="跟随 OpenCode（不设置）",Ko.append(p);let r=Array.isArray(Go)?Go:null;if(r){Ko.disabled=!1;for(let n of r){let c=document.createElement("option");c.value=un(n),c.textContent=Xf(n),c.title=`${n.providerID}/${n.id}`,Ko.append(c)}}else Ko.disabled=!0,p.textContent=_r!==null?"模型列表加载失败":"加载模型列表中…";let b=o?un(o):"";if(o&&!ob(o)){let n=document.createElement("option");if(n.value=b,n.textContent=`${o.providerID} / ${o.id}`,Array.isArray(Go))n.title="这个模型不在当前列表里，新建节点时会回落到 OpenCode 默认模型";Ko.append(n)}if(Ko.value=b,Ko.value!==b)Ko.value="";rk(o?.variant??"")}function rk(o=""){let p=rb(Ko.value),r=ob(p),b=r&&Array.isArray(r.variants)?r.variants:[];Gp.replaceChildren();let n=document.createElement("option");n.value="",n.textContent="默认",Gp.append(n);for(let c of b){let a=document.createElement("option");a.value=c.id,a.textContent=c.id,Gp.append(a)}if(o&&!b.some((c)=>c.id===o)){let c=document.createElement("option");c.value=o,c.textContent=o,Gp.append(c)}Gp.value=o,Gp.disabled=!p||!r||b.length===0&&!o}function bk(){let o=rb(Ko.value);if(!o)return null;let p=Gp.value||void 0;return p?{...o,variant:p}:o}function nk(){ok(Cp.value||zf()),pk(bk())}function ck(o="",p=""){let r=_("bp-template-row"),b=_("bp-template-row-head"),n=document.createElement("input");n.type="text",n.className="bp-input bp-template-name",n.placeholder="模板名称",n.maxLength=80,n.autocomplete="off",n.value=o,n.setAttribute("aria-label","模板名称");let c=M("删除","bp-btn bp-btn-danger bp-sm");c.title="删除这条模板（保存后生效）",c.addEventListener("click",()=>{r.remove(),Pb()}),b.append(n,c);let a=document.createElement("textarea");return a.className="bp-textarea bp-template-prompt",a.rows=3,a.placeholder="模板内容：选中后原样填入新节点的「任务描述」，仍可修改",a.value=p,a.setAttribute("aria-label","模板内容"),r.append(b,a),r}function Rg(){dp.querySelector(".bp-trash-empty")?.remove();let o=ck();dp.append(o),Pb(),o.querySelector(".bp-template-name")?.focus()}function Cg(){let o=Xo??{defaultAgent:Wo,defaultModel:null,templates:[]};if(ok(o.defaultAgent),pk(o.defaultModel),dp.replaceChildren(),o.templates.length===0)dp.append(_("bp-trash-empty","还没有模板。点「添加模板」新建一条。"));else for(let p of o.templates)dp.append(ck(p.name,p.prompt));Pb()}async function ak(){if(Qr=null,cn(),hp.hidden=!1,up=!0,Pb(),await h0(!0),up=!1,hp.hidden)return;if(!Xo){Qr="读取设置失败：服务不可用",cn(),Pb();return}if(Cg(),!ur||_r!==null)tc(!0);if(!ep||Wp!==null)Gn(!0)}function Lx(){if(up)return;hp.hidden=!0}function Gg(){let o=[];for(let p of dp.querySelectorAll(".bp-template-row")){let r=(p.querySelector(".bp-template-name")?.value??"").trim(),b=p.querySelector(".bp-template-prompt")?.value??"";o.push({name:r,prompt:b})}return{defaultAgent:Cp.value||zf(),defaultModel:bk(),templates:o}}async function tg(){if(up)return;let o=Gg(),p=o.templates.filter((r)=>r.name||r.prompt.trim());if(p.length>Gc){Qr=`模板最多 ${Gc} 条（当前 ${p.length} 条）`,cn();return}up=!0,Qr=null,cn(),Pb();try{let r=await L("PATCH","/settings",{defaultAgent:o.defaultAgent,defaultModel:o.defaultModel,templates:p});if(r.status>=200&&r.status<300&&r.json?.settings&&typeof r.json.settings==="object"){Xo=k0(r.json.settings),hp.hidden=!0,cp="",Sp(),V("设置已保存","ok",3000);return}Qr=`保存失败：${F(r.json??{},r.status)}`,cn()}catch(r){Qr=`保存失败：${y(r)}`,cn()}finally{up=!1,Pb()}}function $g(){let o=[];for(let r of Array.isArray(np)?np:[])if(r.directory&&!o.includes(r.directory))o.push(r.directory);for(let r of A?.nodes??[]){let b=r.directory??Yp;if(b&&!o.includes(b))o.push(b)}let p=tp||Yp;if(!o.includes(p))o.push(p);if(Q&&!o.includes(Q))o.push(Q);return o}function Ng(){let o=$g();mo.replaceChildren();for(let r of o){let b=document.createElement("option");b.value=r,b.textContent=`${Pr(r)} — ${r}`,b.title=r,mo.append(b)}let p=gi(o);if(mo.value=p,mo.value!==p)mo.value=o[0]??"";jr=mo.value}function rr(o,p="ok"){if(!Jr)return;if(Jr.hidden=!o,Jr.textContent=o??"",o)Jr.dataset.kind=p;else delete Jr.dataset.kind}function Rn(o){p0=o,mo.disabled=o,eo.disabled=o,sc.disabled=o,bn.disabled=o,sc.textContent=o?"保存中…":"保存"}async function xk(o){jr=o,Ec=null,eo.value="",rr(null);let p;try{p=await L("GET",`/project-memory?directory=${encodeURIComponent(o)}`)}catch(r){if(jr===o)rr(`读取失败：${y(r)}`,"error");return}if(Tp.hidden||jr!==o||Ec!==null)return;if(p.status>=200&&p.status<300&&p.json&&typeof p.json.content==="string"){if(eo.value=p.json.content,p.json.exists!==!0)rr("该项目还没有项目记忆；写好内容后点「保存」即可创建。","ok")}else rr(`读取失败：${F(p.json??{},p.status)}`,"error")}async function Mg(){if(Tp.hidden===!1)return;if(Tp.hidden=!1,jr="",Ng(),Rn(!0),await xk(mo.value),!Tp.hidden)Rn(!1),window.setTimeout(()=>eo.focus(),0);Vr(!0)}async function Xg(o){if(!o||o===jr||p0)return;Rn(!0);try{await xk(o)}finally{if(!Tp.hidden)Rn(!1)}}async function Ig(){if(p0)return;let o=mo.value||jr;if(!o){rr("没有可保存的项目目录","error");return}let p=eo.value;Rn(!0),rr(null);try{let r=await L("PUT","/project-memory",{directory:o,content:p});if(r.status>=200&&r.status<300&&r.json?.ok===!0)Ec=null,jr=o,rr("已保存（节点下次开场会自动带上）","ok");else rr(`保存失败：${F(r.json??{},r.status)}`,"error")}catch(r){rr(`保存失败：${y(r)}`,"error")}finally{Rn(!1)}}function Hx(){if(p0)return;Tp.hidden=!0,Ec=null}async function zg(o,p){try{let r=await L("GET",`/project-memory?directory=${encodeURIComponent(o)}`);if(r.status<200||r.status>=300||!r.json||typeof r.json.content!=="string"){V(`节点已创建；项目 brief 读取失败：${F(r.json??{},r.status)}`,"warn",6000);return}if(r.json.exists===!0&&String(r.json.content).trim()!==""){V("节点已创建；该项目已有项目记忆，brief 未覆盖（可在「项目 brief」里编辑）","warn",6000);return}let b=await L("PUT","/project-memory",{directory:o,content:p});if(b.status>=200&&b.status<300&&b.json?.ok===!0)V("节点已创建，项目 brief 已写入","ok",4000);else V(`节点已创建；项目 brief 写入失败：${F(b.json??{},b.status)}`,"warn",6000)}catch(r){V(`节点已创建；项目 brief 写入失败：${y(r)}`,"warn",6000)}}function Q_(){op.replaceChildren();let o=document.createElement("option");o.value="",o.textContent="不使用模板",op.append(o);let p=Xo?.templates??[];for(let r=0;r<p.length;r+=1){let b=document.createElement("option");b.value=String(r),b.textContent=p[r].name,b.title=p[r].prompt,op.append(b)}op.disabled=p.length===0,op.value=""}function Af(){let o=Xo?.templates?.[Number(op.value)];if(!o)return;Cr.value=o.prompt}function F_(o){if(!o)return;if(![...lo.options].some((p)=>p.value===o)){let p=document.createElement("option");p.value=o,p.textContent=`${Pr(o)} — ${o}`,p.title=o,lo.append(p)}lo.value=o}function ga(o={}){fk(),sp.value="",Cr.value="",Er.value="",Tc.textContent="新建节点",Ab.hidden=!0,Ab.textContent="",Oi();let p=typeof o.parentId==="string"&&o.parentId?o.parentId:"",r=p?A?.nodes.find((b)=>b.id===p):void 0;if(r){let b=r.directory??Yp;F_(b);let n=`${Yr(r)}「${r.title}」`;Tc.textContent=`新建节点 · 接在 ${n} 后面`,Ab.textContent=`接在 ${n} 后面`,Ab.hidden=!1}else if(o.directory)F_(o.directory);if(dg(),hr.value=r?r.id:"",hr.value!==(r?r.id:""))hr.value="";if(Q_(),Kr=typeof o.templateIndex==="number"&&o.templateIndex>=0?o.templateIndex:null,Kr!==null&&Xo?.templates?.[Kr])op.value=String(Kr),Af();if(I_(),d_(),kp.hidden=!1,window.setTimeout(()=>sp.focus(),0),!ur||_r!==null)tc(!0);if(!ep||Wp!==null)Gn(!0);if(!Xo)h0().then(()=>{if(kp.hidden)return;if(Rc===null)d_();if(zb.key===""&&zb.variant==="")I_();if(op.value===""){if(Q_(),Kr!==null&&Xo?.templates?.[Kr])op.value=String(Kr),Af()}})}function Oa(){kp.hidden=!0,Kr=null}function fk(){Gb.hidden=!0,Gb.textContent=""}function Kx(o){Gb.hidden=!1,Gb.textContent=o}function dg(){let o=[...A?.nodes??[]].sort((b,n)=>b.createdAt-n.createdAt);hr.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="无（独立节点）",hr.append(p);let{placed:r}=$f(o);for(let b of o){let n=document.createElement("option");n.value=b.id;let c=r.get(b.id)?.depth??0;n.textContent=`${"  ".repeat(c)}${c>0?"↳ ":""}${b.title}`,hr.append(n)}}async function lx(){if(s.has("create"))return;let o=sp.value.trim();if(!o){Kx("请填写节点名称"),sp.focus();return}fk(),s.add("create"),wc.disabled=!0;try{let p={title:o,prompt:Cr.value.trim(),parentId:hr.value||null,directory:lo.value||tp||Yp},r=tT();if(r)p.agent=r;let b=sT();if(b)p.model=b;let n=await L("POST","/nodes",p),c=n.json&&n.json.node&&typeof n.json.node.id==="string"?n.json.node.id:null,a=Er.value.trim();if(n.status>=200&&n.status<300&&c){Oa();let x=n.json.node,f=A?.nodes??[],i=f.some((h)=>h.id===c)?f:[...f,{...x,status:x.status??"idle"}];if(to({nodes:i,liveCount:A?.liveCount??0}),ja(c),fo(),a)zg(String(p.directory??""),a)}else Kx(`创建失败：${F(n.json??{},n.status)}`)}catch(p){Kx(`创建失败：${y(p)}`)}finally{s.delete("create"),wc.disabled=!1}}Dh();})();
