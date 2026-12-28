(()=>{var h="openchamber.sdk",C=1;var Gn=`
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
`;function x_(o){let r=o.documentElement;if(r.hasAttribute("data-oc-scrollbar-activity"))return;r.setAttribute("data-oc-scrollbar-activity","");let c=new WeakMap;o.addEventListener("scroll",(n)=>{let p=n.target===o?r:n.target;if(!(p instanceof Element))return;if(!p.hasAttribute("data-oc-scrolling"))p.setAttribute("data-oc-scrolling","");let t=c.get(p);if(t!==void 0)clearTimeout(t);c.set(p,setTimeout(()=>{c.delete(p),p.removeAttribute("data-oc-scrolling")},1000))},{capture:!0,passive:!0})}var Gb=`(${x_.toString()})(document);`;var Nn=128,dn=65536;var Uc=128;var hc=65536;var vo=1024;var Yr=1024;class O extends Error{code;constructor(o,r){super(r);this.name="HostRequestError",this.code=o}}var z=(o,r=1024)=>{if(!o.trim()||o.length>r)throw new O("HOST_REJECTED",`Identity must contain 1 to ${r} characters.`)};var S_=8000,O_=192000,k_=120000;var Nb=(o)=>{let r=[],c=0,n=0;return{push:(p)=>{r.push(p),n+=p.length;while(n-c>o&&r.length>1){let t=r.shift();n-=t?.length??0,c=0}},pull:(p)=>{let t=0;while(t<p.length&&r.length>0){let a=r[0],i=Math.min(p.length-t,a.length-c);if(p.set(a.subarray(c,c+i),t),t+=i,c+=i,c>=a.length)r.shift(),n-=a.length,c=0}p.fill(0,t)},clear:()=>{r.length=0,c=0,n=0}}},A_=({isEnabled:o,envelope:r,nextId:c,send:n,postClose:p})=>{let t=null;return{open:async()=>{if(t)throw new O("HOST_REJECTED","The microphone is already open in this frame.");if(!o())throw new O("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let T=globalThis.AudioContext;if(!(T instanceof Function))throw new O("UNSUPPORTED","This frame has no Web Audio.");let f=new T;if(f.sampleRate<S_||f.sampleRate>O_)throw f.close().catch(()=>{return}),new O("UNSUPPORTED",`Audio at ${f.sampleRate} Hz is not supported.`);let s=f.state==="suspended"?f.resume().catch(()=>{return}):void 0,R=Nb(Math.round(f.sampleRate/4)),g=f.createScriptProcessor(1024,1,1);g.onaudioprocess=($)=>R.pull($.outputBuffer.getChannelData(0));let d=f.createMediaStreamDestination();g.connect(d);let L=new Set,X={queue:R,endedListeners:L,release:()=>{g.onaudioprocess=null,g.disconnect(),R.clear();for(let $ of d.stream.getTracks())$.stop();f.close().catch(()=>{return})}};t=X;try{let $=await n({...r,type:"microphone-open",id:c(),payload:{sampleRate:f.sampleRate}},k_);if(!$||!("opened"in $)||$.opened!==!0)throw new O("HOST_REJECTED","Host did not open the microphone.");if(await s,t!==X)throw new O("DISCONNECTED","The microphone closed while it was opening.")}catch($){if(t===X)t=null;throw X.release(),p(),$}return{stream:d.stream,close:()=>{if(t!==X)return;t=null,X.release(),p()},onEnded:($)=>{return L.add($),()=>{L.delete($)}}}},handleMessage:(T)=>{if(T.type==="microphone-audio"){t?.queue.push(T.payload.samples);return}let f=t;if(!f)return;t=null,f.release();for(let s of f.endedListeners)try{s(T.payload.reason)}catch(R){console.error(R)}},release:()=>{if(!t)return;p(),t.release(),t=null}}};var C_=/^[a-z][a-z0-9-]{0,39}$/;var R_=(o)=>Object(o)===o&&!Array.isArray(o),wn=(o,r)=>Object.keys(o).every((c)=>r.includes(c)),U_=(o)=>String(o)===o&&o.length>=1&&o.length<=60,h_=(o)=>String(o)===o&&o.length>=1&&o.length<=80,g_=(o)=>{if(!Array.isArray(o)||o.length>4)return!1;let r=new Set;for(let c of o){if(!R_(c)||!C_.test(c.id)||!U_(c.label))return!1;if(c.disabled!==void 0&&c.disabled!==!0&&c.disabled!==!1)return!1;if(r.has(c.id))return!1;if(r.add(c.id),c.kind==="button"){if(!wn(c,["kind","id","label","disabled"]))return!1;continue}if(c.kind!=="select"||!wn(c,["kind","id","label","value","options","disabled"]))return!1;if(!h_(c.value)||!Array.isArray(c.options)||c.options.length<1||c.options.length>16)return!1;let n=new Set;for(let p of c.options){if(!R_(p)||!wn(p,["value","label"])||!h_(p.value)||!U_(p.label)||n.has(p.value))return!1;n.add(p.value)}if(!n.has(c.value))return!1}return!0};var Cc=60,M_=(o)=>{if(o===null||o===void 0)return{ok:!0,summary:null};if(typeof o!=="string")return{ok:!1,message:`Status summary must be a string of 1 to ${Cc} characters, or null.`};let r=o.trim();if(r.length===0)return{ok:!0,summary:null};if(r.length>Cc)return{ok:!1,message:`Status summary must be at most ${Cc} characters.`};return{ok:!0,summary:r}},I_=(o,r,c,n)=>({setStatusSummary:(p)=>{let t=n();if(t===void 0)return c("UNSUPPORTED","This host does not support status summaries.");let a=M_(p);if(!a.ok)return c("HOST_REJECTED",a.message);return o({channel:h,v:C,type:"status-summary",id:r(),payload:{summary:a.summary,scope:t}})}});var G_=["{id}","{segment}","{segments+}"];var bf=new Set(G_);var N_=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var xf=new Set(N_);var gc=20000000,Mc=256;var Pn=(o)=>("bytes"in o)?o.bytes.byteLength:o.content.length,d_=(o,r)=>{if(o.path!==r.path||o.readOnly!==r.readOnly)return!1;if(o.encoding==="text"||r.encoding==="text")return o.encoding==="text"&&r.encoding==="text"&&o.content===r.content;if(o.bytes.byteLength!==r.bytes.byteLength)return!1;for(let c=0;c<o.bytes.byteLength;c+=1)if(o.bytes[c]!==r.bytes[c])return!1;return!0};var P_=128,u_=256,$_=86400000,w_=(o,r)=>String(o)===o&&o.length>0&&o.length<=r,un=(o)=>o!==null&&o!==void 0&&Object(o)===o&&w_(o.providerID,P_)&&w_(o.modelID,u_),mb=(o)=>Boolean(o&&"model"in o&&(o.model===null||un(o.model))),L_=(o,r,c,n)=>({pickModel:async(p={})=>{if(!n())return c("UNSUPPORTED","This OpenChamber cannot show its model picker to extensions.");let t=p.current;if(t!==void 0&&!un(t))return c("HOST_REJECTED","current needs a providerID and a modelID.");let a=await o({channel:h,v:C,type:"pick-model",id:r(),payload:t?{current:{providerID:t.providerID,modelID:t.modelID}}:{}},$_);if(!mb(a))return c("HOST_REJECTED","Host did not return a model choice.");return a.model}});var $n=120,Ln=500,Xn=128,X_=(o)=>Boolean(o&&"delivered"in o&&(o.delivered===!0||o.delivered===!1&&("reason"in o)&&o.reason==="extension-disabled")),D_=(o,r,c,n)=>({notify:async(p)=>{if(!n())return c("UNSUPPORTED","This host does not support extension notifications.");let t=p.title.trim();if(!t||t.length>$n)return c("HOST_REJECTED",`Notification title must contain 1 to ${$n} characters.`);let a={title:t};if(p.body!==void 0){let E=p.body.trim();if(!E||E.length>Ln)return c("HOST_REJECTED",`Notification body must contain 1 to ${Ln} characters.`);a.body=E}if(p.tag!==void 0){let E=p.tag.trim();if(!E||E.length>Xn)return c("HOST_REJECTED",`Notification tag must contain 1 to ${Xn} characters.`);a.tag=E}if(p.showWhenFocused!==void 0)a.showWhenFocused=p.showWhenFocused;let i=await o({channel:h,v:C,type:"notify",id:r(),payload:a});if(!X_(i))return c("HOST_REJECTED","Host did not return a notification result.");return i}});var V_=/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;var Hb=new Set(["prototype","constructor"]),Ic=(o)=>o!==null&&o!==void 0&&Object(o)!==o&&String(o)===o,Dn=(o)=>o===!0||o===!1,zb=(o)=>Ic(o)||Number.isFinite(o)||Dn(o);var Mr=(o)=>Ic(o)&&V_.test(o)&&!Hb.has(o);var y_=(o)=>{if(o===null||o===void 0||Array.isArray(o)||Object(o)!==o)return!1;let r=Object.getPrototypeOf(o);return r===null||r===Object.prototype},Ir=(o)=>{if(!y_(o))return!1;let r=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,c])=>c.enumerable);if(r.length>32)return!1;if(!r.every(([c,n])=>("value"in n)&&Mr(c)&&zb(n.value)))return!1;return new TextEncoder().encode(JSON.stringify(o)).byteLength<=65536},Vn=(o)=>{if(!y_(o))return!1;let r=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,c])=>c.enumerable);for(let[c,n]of r){if(!("value"in n))return!1;if(c==="options"){if(n.value!==void 0&&!Ir(n.value))return!1}else if(c==="unset"){if(n.value!==void 0){if(!Array.isArray(n.value)||n.value.length>32)return!1;if(!n.value.every((p)=>Ic(p)&&Mr(p)))return!1}}else if(c==="replace"){if(n.value!==void 0&&!Dn(n.value))return!1}else return!1}return!0},Kb=(o)=>Array.isArray(o)&&o.length<=32&&o.every((r)=>Ic(r)&&Mr(r)),Gc=(o)=>Boolean(o&&"kind"in o&&o.kind==="opencode-plugin-options"&&Ir(o.options)&&Kb(o.secretsSet)&&(o.applied===void 0||Dn(o.applied)));var W_={channel:h,v:C},m_=(o)=>o.applied===void 0?{options:o.options,secretsSet:o.secretsSet}:{options:o.options,secretsSet:o.secretsSet,applied:o.applied},Yb=(o)=>{if(Array.isArray(o))return!1;let r=Object.getPrototypeOf(o);return r===null||r===Object.prototype},lb=(o)=>Object(o)!==o&&String(o)===o,H_=({send:o,nextId:r,refuse:c,hostSupportsOptions:n,emit:p})=>{let t=new Set,a=null;return{calls:{getOpenCodePluginOptions:async()=>{if(!n())return c("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");let E=await o({...W_,type:"opencode-plugin-options-get",id:r()});if(!Gc(E))return c("HOST_REJECTED","Host did not return OpenCode plugin options.");return m_(E)},setOpenCodePluginOptions:async(E,T)=>{if(!n())return c("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");if(!Ir(E))return c("HOST_REJECTED","Plugin options must be a bounded JSON object with safe keys.");let f={options:E};if(T!==void 0){if(T===null||Object(T)!==T||!Yb(T))return c("HOST_REJECTED","Plugin options update settings must be a plain object.");let R=Object.entries(Object.getOwnPropertyDescriptors(T)).filter(([,g])=>g.enumerable);for(let[g,d]of R)if(!("value"in d)||g!=="unset"&&g!=="replace")return c("HOST_REJECTED","Plugin options update only supports unset and replace.");if(T.unset!==void 0)f.unset=T.unset;if(T.replace!==void 0)f.replace=T.replace}if(!Vn(f))return c("HOST_REJECTED","Plugin options update is invalid.");let s=await o({...W_,type:"opencode-plugin-options-set",id:r(),payload:f});if(!Gc(s))return c("HOST_REJECTED","Host did not return updated OpenCode plugin options.");return m_(s)},onOpenCodePluginOptions:(E)=>{if(t.add(E),a)E(a);return()=>{t.delete(E)}}},push:({payload:E})=>{if(!Ir(E.options)||!Array.isArray(E.secretsSet)||!E.secretsSet.every((f)=>lb(f)&&Mr(f)))return;let T=E.applied===void 0?{options:E.options,secretsSet:E.secretsSet}:{options:E.options,secretsSet:E.secretsSet,applied:E.applied};a=T,p(t,T)},dispose:()=>{t.clear(),a=null}}};var z_=(o,r)=>{let c=(p)=>{o.add(p);let t=r();if(t)p(t);return()=>{o.delete(p)}};return{onReady:c,onLocale:(p)=>{let t=null;return c((a)=>{if(a.locale===t)return;t=a.locale,p(a.locale)})}}};var K_=/^[A-Za-z0-9_-]{1,80}$/;var Y_=["left","right","top","bottom"];var l_=(o,r=0,c={remaining:16000})=>{if(--c.remaining<0||r>=32)return!1;if(o===null)return!0;let n=Array.isArray(o)?o:Object(o)===o?Object.values(o):[];for(let p of n)if(!l_(p,r+1,c))return!1;return!0},yn=(o)=>{if(o===null||o===!0||o===!1)return!0;if(Array.isArray(o))return Object.keys(o).every((r)=>/^(0|[1-9]\d*)$/.test(r)&&Number(r)<o.length)&&o.every(yn);if(Object(o)===o){let r=Object.getPrototypeOf(o);return(r===null||r===Object.prototype)&&Object.values(o).every(yn)}return String(o)===o||Number.isFinite(o)},Wn=(o)=>{try{if(String(o.id)!==o.id||!K_.test(o.id)||!Number.isFinite(o.anchor.x)||Math.abs(o.anchor.x)>1e5||!Number.isFinite(o.anchor.y)||Math.abs(o.anchor.y)>1e5||!Number.isFinite(o.anchor.width)||!Number.isFinite(o.anchor.height)||o.anchor.width<=0||o.anchor.height<=0||o.anchor.width>1e5||o.anchor.height>1e5||!Number.isInteger(o.width)||o.width<160||o.width>640||!Number.isInteger(o.height)||o.height<48||o.height>480||o.side!==void 0&&!Y_.includes(o.side)||o.focus!==void 0&&o.focus!==!0&&o.focus!==!1||!l_(o.data)||!yn(o.data))return!1;return JSON.stringify(o.data).length<=16000}catch{return!1}},mn=(o)=>o?.surface==="block"&&o.block?.placement==="popover"?o.block.name:null,J_=(o,r)=>(c)=>{if(!("key"in c)||c.key!=="Escape")return;let n=o(),p=n?.surface==="popover"?n.popover?.id:mn(n);if(!p)return;c.preventDefault(),r(p)};var Z_=/^[0-9a-f]{7,64}$/i,F_=(o)=>Z_.test(o),Hn=255,Q_=(o,r,c)=>({openSurface:(n,p)=>o({channel:h,v:C,type:"open-surface",id:r(),payload:p===void 0?{surfaceId:n}:{surfaceId:n,options:p}}),openCommit:(n)=>F_(n)?o({channel:h,v:C,type:"open-commit",id:r(),payload:{sha:n}}):c("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:n})=>{let p=n.trim();if(!p||p.length>Hn)return c(`Base must contain 1 to ${Hn} characters.`);return o({channel:h,v:C,type:"open-walkthrough",id:r(),payload:{base:p}})}});var Jb=(o)=>o<=31||o>=127&&o<=159||o===1564||o===8206||o===8207||o>=8234&&o<=8238||o>=8294&&o<=8297,j_=(o)=>{if(o===void 0||String(o)!==o)return;let r="";for(let n=0;n<o.length;n+=1){let p=o.charCodeAt(n);r+=Jb(p)?" ":o[n]}let c=r.replace(/\s+/g," ").trim().slice(0,200).trim();return c.length>0?c:void 0},B_=(o)=>{if(!o.dirty)return{dirty:!1};let r=j_(o.reason);return r?{dirty:!0,reason:r}:{dirty:!0}},q_=(o)=>{let r=null,c=null,n=(p)=>{if(!o.canPost()||!o.isSupported())return;if(c&&c.dirty===p.dirty&&c.reason===p.reason)return;c={dirty:p.dirty,reason:p.reason},o.post({...o.envelope,type:"page-dirty",payload:p})};return{report:(p)=>{if(!o.canPost()||!p||p.dirty!==!0&&p.dirty!==!1)return;let t=B_(p);if(!o.hasReady()){r=t;return}n(t)},onReady:(p)=>{if(!p){r=null,c=null;return}if(r!==null){let t=r;r=null,n(t)}},dispose:()=>{r=null,c=null}}};var Kn=2000;var e_=["file","directory","other","missing"],Yn=(o)=>Boolean(o&&"sessionId"in o),ln=(o)=>Boolean(o&&"sent"in o&&!("sessionId"in o));var Nc=500,dc=32000,ot=16000,rt=128,ct=200,wc=2000,nt=16000,pt=80,_t=200,tt=16000;var bt=2000;var Jn=20000,Pc=1024,uc=2000000;var $c=64000,Lc=8000,Zn=4000;var Fn=960000;var at=999,it=1e4,lr=500,Xc=1024,Qn=512,Dc=2048,Jr=32,jn=120000,ft=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","TOO_MANY_NOTIFICATIONS","UNSUPPORTED"],Et=["stopped","starting","ready","failed"],Zb=new Set(ft),Tt=(o)=>Zb.has(o),st=(o)=>o&&Tt(o)?o:"HOST_REJECTED",Gr=(o)=>{if(o===void 0)return!1;if(o===null||o===!0||o===!1)return!0;if(String(o)===o)return!0;if(Number(o)===o)return Number.isFinite(o);if(Array.isArray(o))return o.every(Gr);if(Object(o)===o)return Object.values(o).every(Gr);return!1},xt=(o)=>Gr(o)&&JSON.stringify(o).length<=tt,v_=(o)=>o?.trim().slice(0,_t)??"",_r=(o)=>{let r=o.id.trim().slice(0,rt),c=o.title.trim().slice(0,ct),n=o.url.trim().slice(0,wc),p=o.text?.trim().slice(0,nt),t=o.author?.trim().slice(0,pt),a=o.kind==="pull"?"pull":"issue",i={providerId:o.providerId.trim(),id:r,title:c||r,url:n,kind:a};if(p)i.text=p;if(t)i.author=t;if(a==="pull"){let E=v_(o.branches?.head),T=v_(o.branches?.base);if(E&&T)i.branches={head:E,base:T}}if(xt(o.data))i.data=o.data;return i},Bn=(o)=>{let r=_r(o);if(o.projectId)r.projectId=o.projectId;if(o.navigation)r.navigation=o.navigation;if(o.worktree)r.worktree=o.worktree;return r},qn=(o)=>{let r={text:o.text.trim().slice(0,ot)};if(o.send)r.send=!0;return r},vn=(o)=>{if(o===null||!Number.isFinite(o))return null;return Math.min(at,Math.max(0,Math.round(o)))},en=(o)=>{if(!Number.isFinite(o))return 0;return Math.min(it,Math.max(0,Math.ceil(o)))};var Nr=(o)=>o.length>0&&o.length<=Pc&&!o.includes("\x00")&&!o.includes("\\");var Zr=(o)=>{if(!o.startsWith("/")||o.includes("\x00")||o.includes("\\")||o.includes("://"))return!1;if(o.length>bt)return!1;return!o.split("/").some((c)=>c==="."||c==="..")},Fb=new Set(Et),op=(o)=>Boolean(o&&"status"in o&&Fb.has(String(o.status))&&!("body"in o)),rp=(o)=>Boolean(o&&"content"in o&&String(o.content)===o.content),cp=(o)=>Boolean(o&&"written"in o&&o.written===!0),np=(o)=>Boolean(o&&"entries"in o&&Array.isArray(o.entries)),Qb=new Set(e_),pp=(o)=>Boolean(o&&"kind"in o&&"size"in o&&Qb.has(String(o.kind))&&Number.isFinite(o.size)),_p=(o)=>Boolean(o&&"text"in o&&String(o.text)===o.text&&!("status"in o)),jb=new Set(["workspace","shells","knowledge","workflow-runs","ready","directory","session","connection","settings","opencode-plugin-options","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),Bb=(o)=>Object(o)===o?o:null,zn=(o)=>String(o)===o&&o.length>0,qb=(o)=>{if(!zn(o.id))return null;if(o.ok===!0){let r={channel:h,v:C,type:"result",id:o.id,ok:!0};if(Object(o.payload)===o.payload)r.payload=o.payload;return r}if(o.ok===!1&&zn(o.error))return{channel:h,v:C,type:"result",id:o.id,ok:!1,error:o.error,code:st(zn(o.code)?o.code:void 0)};return null},tp=(o)=>{let r=Bb(o);if(!r||r.channel!==h||r.v!==C)return null;if(r.type==="result")return qb(r);if(!jb.has(String(r.type))||Object(r.payload)!==r.payload)return null;return r};var St=(o,r,c,n)=>{let p={channel:h,v:C},t=(i)=>i!==void 0&&(!i.trim()||i.length>1024),a=()=>c("UNSUPPORTED","This OpenChamber cannot target a session or remove a link.");return{sessionLink:(i)=>{if(t(i.sessionId))return c("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(i.sessionId!==void 0&&!n())return a();return o({...p,type:"session-link",id:r(),payload:{..._r(i),sessionId:i.sessionId}})},sessionUnlink:({url:i,sessionId:E})=>{if(t(E))return c("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(!n())return a();let T=i.trim().slice(0,wc);if(!T)return c("BAD_PATH","A link URL is required.");return o({...p,type:"session-unlink",id:r(),payload:{url:T,sessionId:E}})}}};var bp=67108864,Ot=300000,Vc=(o)=>Boolean(o&&"status"in o&&"body"in o&&Number.isInteger(o.status)),kt=(o)=>Boolean(o&&"status"in o&&"bytes"in o&&Number.isInteger(o.status)&&o.bytes instanceof Uint8Array),At=(o,r,c,n,p)=>{async function t(a){if(!Zr(a.path))return n();let i=a.responseType==="bytes",E=a.bytes!==void 0||i;if(E&&!p())return c("UNSUPPORTED","This OpenChamber cannot move bytes between a panel and its service.");if(a.bytes!==void 0){if(!(a.bytes instanceof Uint8Array)||a.body!==void 0||a.method==="GET")return c("HOST_REJECTED","Send bytes as a Uint8Array, without a body, on a method other than GET.");if(a.bytes.byteLength>bp)return c("FILE_TOO_LARGE",`Bytes are over ${bp}.`)}let T={channel:h,v:C,type:"service-request",id:r(),payload:a},f=await(E?o(T,Ot):o(T));if(i){if(kt(f))return f}else if(Vc(f))return f;return c("HOST_REJECTED","Host service request result was empty.")}return t};var Rt=(o)=>{if(!o||Object(o)!==o)return!1;let r=o;if(r.kind==="image"){let c=String(r.mime),n=String(r.dataUrl),p=r.background===null?null:String(r.background);return c===r.mime&&c.length>0&&n===r.dataUrl&&n.startsWith("data:")&&(p===null||p===r.background)}if(r.kind==="symbol"){let c=String(r.symbol),n=r.color===null?null:String(r.color);return c===r.symbol&&c.length>0&&(n===null||n===r.color)}return!1};var Ut=(o,r,c,n)=>{let p={channel:h,v:C},t=async(a)=>{if(a.kind!=="projects")c(a.projectId);let i=await o({...p,type:"workspace-read",id:r(),payload:a});if(!i||!("kind"in i)||!("state"in i)||i.kind!==a.kind)return n("Host did not return workspace data.");return i};return{listProjects:async()=>{let a=await t({kind:"projects"});if(a.kind!=="projects")return n("Expected projects.");return a},getProjectIcon:async(a)=>{c(a);let i=await o({...p,type:"project-icon",id:r(),payload:{projectId:a}});if(!Rt(i))return n("Host did not return a project icon.");return i},listWorktrees:async(a)=>{let i=await t({kind:"worktrees",projectId:a});if(i.kind!=="worktrees")return n("Expected worktrees.");return i},listSessions:async(a)=>{let i=await t({kind:"sessions",projectId:a});if(i.kind!=="sessions")return n("Expected sessions.");return i}}};var dr={channel:h,v:C},ap=(o)=>Number.isSafeInteger(o)&&o>=0,ht=(o)=>Array.isArray(o.plans)&&Array.isArray(o.todos)&&ap(o.plansTotal)&&ap(o.todosTotal)&&(o.complete===!0||o.complete===!1)&&["ready","loading","error"].includes(o.state),Ct=({send:o,post:r,nextId:c,isDisposed:n,emit:p})=>{let t=new Map;return{calls:{listKnowledge:async(i,E)=>{z(i,vo);let{plansOffset:T,todosOffset:f}=E??{};if([T,f].some((R)=>R!==void 0&&!ap(R)))throw new O("HOST_REJECTED","Knowledge offsets must be non-negative safe integers.");let s=await o({...dr,type:"knowledge-list",id:c(),payload:{projectId:i,plansOffset:T,todosOffset:f}});if(!s||!("kind"in s)||s.kind!=="knowledge"||s.projectId!==i||!ht(s))throw new O("HOST_REJECTED","Host did not return project knowledge.");return s},onKnowledge:async(i,E)=>{z(i,vo);let T=c(),f=()=>{if(!t.delete(T)||n())return;r({...dr,type:"knowledge-unsubscribe",id:c(),payload:{subscriptionId:T}})};t.set(T,(s)=>{if(s?.kind==="knowledge"&&s.projectId===i&&ht(s))E(s)});try{await o({...dr,type:"knowledge-subscribe",id:c(),payload:{subscriptionId:T,projectId:i}})}catch(s){throw f(),s}return f},readKnowledgePlan:async(i,E)=>{z(i,vo),z(E,vo);let T=await o({...dr,type:"knowledge-read-plan",id:c(),payload:{projectId:i,planId:E}});if(!T||!("id"in T)||T.id!==E||!("title"in T)||String(T.title)!==T.title||!("body"in T)||String(T.body)!==T.body)throw new O("HOST_REJECTED","Host did not return a project plan.");return{id:T.id,title:T.title,body:T.body}},openKnowledgePlan:async(i,E)=>{z(i,vo),z(E,vo),await o({...dr,type:"knowledge-open-plan",id:c(),payload:{projectId:i,planId:E}})}},push:({payload:i})=>{let E=t.get(i.subscriptionId);if(E)p([E],i.snapshot)},dispose:()=>{for(let i of t.keys())r({...dr,type:"knowledge-unsubscribe",id:c(),payload:{subscriptionId:i}});t.clear()}}};var yc={channel:h,v:C},gt=(o,r)=>Boolean(o&&"kind"in o&&o.kind==="workflow-runs"&&o.sessionId===r&&Array.isArray(o.runs)&&Number.isSafeInteger(o.runsTotal)&&o.runsTotal>=0&&(o.complete===!0||o.complete===!1)&&["loading","ready","error","unavailable"].includes(o.state)),Mt=({send:o,post:r,nextId:c,isDisposed:n,emit:p})=>{let t=new Map,a=(E)=>r({...yc,type:"workflow-runs-unsubscribe",id:c(),payload:{subscriptionId:E}});return{calls:{listWorkflowRuns:async(E,T)=>{z(E,Yr);let{runsOffset:f}=T??{};if(f!==void 0&&(!Number.isSafeInteger(f)||f<0))throw new O("HOST_REJECTED","Workflow run offset must be a non-negative safe integer.");let s=await o({...yc,type:"workflow-runs-list",id:c(),payload:{sessionId:E,runsOffset:f}});if(!gt(s,E))throw new O("HOST_REJECTED","Host did not return workflow runs for that session.");return s},onWorkflowRuns:async(E,T)=>{z(E,Yr);let f=c(),s=()=>{if(t.delete(f)&&!n())a(f)};t.set(f,{sessionId:E,listener:T});try{await o({...yc,type:"workflow-runs-subscribe",id:c(),payload:{subscriptionId:f,sessionId:E}})}catch(R){throw s(),R}return s},openWorkflowRun:async(E,T)=>{z(E,Yr),z(T,Yr),await o({...yc,type:"workflow-run-open",id:c(),payload:{sessionId:E,runId:T}})}},push:({payload:E})=>{let T=t.get(E.subscriptionId);if(!T||!gt(E.snapshot,T.sessionId))return;if(E.terminal===!0)t.delete(E.subscriptionId);p([T.listener],E.snapshot)},dispose:()=>{for(let E of t.keys())a(E);t.clear()}}};var It=(o)=>{let r=Ct(o),c=Mt(o);return{calls:{...r.calls,...c.calls},push:(n)=>{if(n.type==="knowledge")r.push(n);else c.push(n)},dispose:()=>{r.dispose(),c.dispose()}}};var tr=100,Gt=20,Nt=128,dt=1024;var vb=(o)=>o==="any"||o==="me"||o==="created",eb=(o)=>o==="all"||o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",fp=(o,r,c)=>{let n=o.trim();if(!n||n.length>r)throw new O("HOST_REJECTED",`${c} must contain 1 to ${r} characters.`);return n},ip=(o,r,c)=>o===void 0?void 0:fp(o,r,c),oa=(o)=>{let r={},c=ip(o.query,Qn,"Query");if(c!==void 0)r.query=c;let n=ip(o.cursor,Dc,"Cursor");if(n!==void 0)r.cursor=n;let p=ip(o.state,Jr,"State filter");if(p!==void 0)r.state=p;if(o.people!==void 0){if(!vb(o.people))throw new O("HOST_REJECTED",`Unknown people filter: ${String(o.people)}`);r.people=o.people}if(o.priority!==void 0){if(!eb(o.priority))throw new O("HOST_REJECTED",`Unknown priority filter: ${String(o.priority)}`);r.priority=o.priority}if(o.containerId===null)r.containerId=null;else if(o.containerId!==void 0)r.containerId=fp(o.containerId,Xc,"Container id");return r},ra=(o)=>o==="triage"||o==="backlog"||o==="todo"||o==="in-progress"||o==="done"||o==="canceled",ca=(o)=>o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",na=(o)=>o==="project"||o==="board"||o==="sprint",no=(o,r)=>String(o)===o&&o.length>=1&&o.length<=r,Fr=(o,r)=>String(o)===o&&o.length<=r,Zo=(o,r)=>o===null||o===void 0||Fr(o,r),pa=(o)=>no(o,2048)&&/^https?:\/\//i.test(o)&&URL.canParse(o),wt=(o)=>Object(o)===o&&!Array.isArray(o)&&Zo(o.name,256)&&Zo(o.avatarUrl,2048),_a=(o)=>Object(o)===o&&!Array.isArray(o)&&(o.id===null||no(o.id,1024))&&Fr(o.name,256)&&(o.category===null||ra(o.category)),ta=(o)=>Object(o)===o&&!Array.isArray(o)&&no(o.id,1024)&&no(o.name,256)&&Zo(o.color,32),ba=(o)=>Object(o)===o&&!Array.isArray(o)&&no(o.id,1024)&&no(o.label,Nt)&&Fr(o.value,dt),aa=(o)=>Object(o)===o&&!Array.isArray(o)&&Number.isInteger(o.total)&&o.total>=0&&Number.isInteger(o.done)&&o.done>=0&&(o.more===!0||o.more===!1),ia=(o)=>Object(o)===o&&!Array.isArray(o)&&no(o.id,1024)&&Zo(o.key,64)&&no(o.name,256),fa=(o)=>Object(o)===o&&!Array.isArray(o)&&no(o.id,1024)&&Zo(o.key,64)&&no(o.name,256)&&(o.kind===void 0||na(o.kind))&&(o.parent===void 0||o.parent===null||ia(o.parent)),Wc=(o)=>Object(o)===o&&!Array.isArray(o)&&no(o.provider,256)&&no(o.id,1024)&&no(o.identifier,128)&&Fr(o.title,4096)&&pa(o.url)&&(o.state===null||_a(o.state))&&(o.priority===void 0||o.priority===null||ca(o.priority))&&(o.labels===void 0||Array.isArray(o.labels)&&o.labels.length<=tr&&o.labels.every(ta))&&(o.fields===void 0||Array.isArray(o.fields)&&o.fields.length<=Gt&&o.fields.every(ba))&&(o.assignee===void 0||o.assignee===null||wt(o.assignee))&&(o.container===void 0||o.container===null||fa(o.container))&&(o.progress===void 0||o.progress===null||aa(o.progress))&&Zo(o.updatedAt,64)&&(o.parent===void 0||o.parent===null||Wc(o.parent)),Ea=(o)=>Object(o)===o&&!Array.isArray(o)&&no(o.id,1024)&&Fr(o.body,65536)&&Zo(o.createdAt,64)&&(o.author===null||wt(o.author)),Ta=(o)=>Wc(o)&&Zo(o.description,262144)&&(o.comments===void 0||Array.isArray(o.comments)&&o.comments.length<=tr&&o.comments.every(Ea))&&(o.children===void 0||Array.isArray(o.children)&&o.children.length<=tr&&o.children.every(Wc))&&(o.childrenMore===void 0||o.childrenMore===!0||o.childrenMore===!1),sa=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&Array.isArray(o.items)&&o.items.length<=tr&&o.items.every(Wc)&&Zo(o.cursor,Dc)&&(o.hasMore===!0||o.hasMore===!1)},xa=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&(o.item===null||Ta(o.item))},Sa=(o)=>Object(o)===o&&!Array.isArray(o)&&no(o.name,256)&&Array.isArray(o.stateFilters)&&o.stateFilters.length<=Jr&&o.stateFilters.every((r)=>no(r,Jr))&&(o.people===!0||o.people===!1)&&(o.priority===!0||o.priority===!1),Pt=(o,r)=>{if(!o||!("op"in o)||!("result"in o)||r!==void 0&&o.op!==r)return!1;if(o.op==="list")return sa(o.result);if(o.op==="get")return xa(o.result);if(o.op==="filters")return Sa(o.result);return!1},Ep=({envelope:o,nextId:r,send:c})=>{let n=async(p)=>{let t=await c({...o,type:"tracker",id:r(),payload:p});if(!Pt(t,p.op))throw new O("HOST_REJECTED","Host did not return tracker data.");return t};return{list:async(p={})=>{let t=await n({op:"list",options:oa(p)});if(t.op!=="list")throw new O("HOST_REJECTED","Host did not return tracker items.");return t.result},get:async(p)=>{let t=await n({op:"get",id:fp(p,Xc,"Item id")});if(t.op!=="get")throw new O("HOST_REJECTED","Host did not return the tracker item.");return t.result},filters:async()=>{let p=await n({op:"filters"});if(p.op!=="filters")throw new O("HOST_REJECTED","Host did not return tracker filters.");return p.result}}};var Oa=(o)=>("key"in o)&&("metaKey"in o)&&("ctrlKey"in o),ka=(o)=>(o.metaKey||o.ctrlKey)&&!o.altKey&&!o.shiftKey&&o.key.toLowerCase()==="s",ut=()=>Promise.reject(new O("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),mc=()=>Promise.reject(new O("BAD_PATH",`File path must be 1 to ${Pc} characters without NUL or backslash.`)),Hc=(o)=>{if(o===void 0)return;if(Object(o)!==o||Array.isArray(o)||o.scope!==void 0&&o.scope!=="instance"&&o.scope!=="device")throw new O("HOST_REJECTED",'Storage scope must be "instance" or "device".');return o.scope==="device"?"device":void 0},I=(o)=>{return o.value+=1,`oc-${o.value}`},Tp=(o={})=>{let r=o.target??("window"in globalThis?window:null);if(!r)throw new O("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let c=o.acceptSource??((_)=>_===r.parent),n=o.requestTimeoutMs??Jn,p=o.trackerTimeoutMs??jn,t=new Set,a=new Set,i=new Set,E=new Set,T=new Set,f=new Set,s=new Set,R=new Set,g=new Set,d=new Set,L=new Set,X=new Set,$=[],po=null,Ro=null,pr=new Set,Yo=new Set,lo=null,qo=null,hr=!1,Lo=new Map,Cr=new Map,gr=new Map,To=!1,M={value:0},k=null,Jo=null,zr=!1,Kr=!1,c_=null,n_=(_)=>{if(!_)return null;return{sessionId:_.id,phase:_.busy?"started":"completed"}},_o=(_)=>{r.parent.postMessage(_,"*")},p_=()=>{if(To||r.parent===r||X.size===0||k?.features?.lateGenerateResults!==!0)return;_o({channel:h,v:C,type:"generate-late-listen"})},y=(_,b)=>{for(let A of _)try{A(b)}catch(U){console.error(U)}},__=(_)=>{if(!(_ instanceof MessageEvent))return;if(!c(_.source))return;let b=tp(_.data);if(!b)return;if(b.type==="workspace"){let U=Cr.get(b.payload.subscriptionId);if(U)y([U],b.payload.snapshot);return}if(b.type==="shells"){let U=gr.get(b.payload.subscriptionId);if(U)y([U],b.payload.snapshot);return}if(b.type==="knowledge"||b.type==="workflow-runs")return Mn.push(b);if(b.type==="opencode-plugin-options")return In.push(b);if(b.type==="microphone-audio"||b.type==="microphone-ended"){Cn.handleMessage(b);return}if(b.type==="ready"){if(k=b.payload,Jo=n_(b.payload.session),hn.onReady(b.payload.features?.pageDirtyGuard===!0),y(t,b.payload),y(a,b.payload.directory),y(i,b.payload.session),Jo)y(E,Jo);if(y(T,b.payload.connection),y(f,b.payload.settings),y(s,b.payload.item),b.payload.block)y(R,b.payload.block);p_();return}if(b.type==="service-event"){y(g,b.payload);return}if(b.type==="generate-late"){if(X.size===0)$.push(b.payload);else y(X,b.payload);return}if(b.type==="directory"){if(k)k={...k,directory:b.payload.directory};y(a,b.payload.directory);return}if(b.type==="session"){if(k)k={...k,session:b.payload.session};if(!b.payload.session)Jo=null;else if(Jo?.sessionId!==b.payload.session.id)Jo=n_(b.payload.session);y(i,b.payload.session);return}if(b.type==="session-lifecycle"){Jo=b.payload,y(E,b.payload);return}if(b.type==="connection"){if(k)k={...k,connection:b.payload.connection};y(T,b.payload.connection);return}if(b.type==="settings"){if(k)k={...k,settings:b.payload.settings};y(f,b.payload.settings);return}if(b.type==="item"){if(k)k={...k,item:b.payload.item};y(s,b.payload.item);let U=_.ports[0];U?.postMessage(null),U?.close();return}if(b.type==="status-control-event"){y(d,b.payload);return}if(b.type==="popover-closed"){y(L,b.payload);return}if(b.type==="action"){let U=(W)=>{if(!To)_o({channel:h,v:C,type:"action-result",id:b.id,payload:W})},H=Ro;if(!H){U({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>H(b.payload)).then(()=>U({ok:!0}),(W)=>{let B=(W instanceof Error?W.message:String(W)).trim();U({ok:!1,error:(B||"Action failed.").slice(0,lr)})});return}if(b.type==="file-open"){let U=b.payload;if(qo&&d_(qo,U))return;qo=U,y(pr,b.payload);return}if(b.type==="file-saved"){y(Yo,b.payload.version);return}if(b.type==="file-snapshot"){let U=(B)=>{if(!To)_o({channel:h,v:C,type:"file-snapshot-result",id:b.id,payload:B})},H=(B)=>U({error:(B.trim()||"Could not read the edited file.").slice(0,lr)}),W=lo;if(!W){H("This extension does not edit files.");return}Promise.resolve().then(()=>W(b.payload.purpose)).then((B)=>{if(Pn(B)>gc){H(`The file is over ${gc} ${"bytes"in B?"bytes":"characters"}.`);return}if(B.version.length>Mc){H(`The snapshot version is over ${Mc} characters.`);return}U({snapshot:"bytes"in B?{bytes:B.bytes,version:B.version}:{content:B.content,version:B.version}})},(B)=>H(B instanceof Error?B.message:String(B)));return}if(b.type==="resolve"){let U=(W)=>{_o({channel:h,v:C,type:"resolve-result",id:b.id,payload:W})},H=po;if(!H){U({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>H(b.payload)).then((W)=>U({item:W?_r(W):null}),(W)=>{let B=(W instanceof Error?W.message:String(W)).trim();U({error:(B||"Command failed.").slice(0,lr)})});return}let A=Lo.get(b.id);if(!A)return;if(clearTimeout(A.timer),Lo.delete(b.id),b.ok){A.resolve(b.payload);return}A.reject(new O(b.code,b.error))},F=(_,b=n)=>{if(To||r.parent===r)return Promise.reject(new O("HOST_UNAVAILABLE","No host frame. This page is not in an iframe."));return new Promise((A,U)=>{let H=setTimeout(()=>{Lo.delete(_.id),U(new O("HOST_TIMEOUT","Host did not answer in time."))},b);Lo.set(_.id,{resolve:A,reject:U,timer:H}),_o(_)})},Q=(_)=>F(_).then(()=>{return}),m={channel:h,v:C},Oc=(_)=>{if(!To&&r.parent!==r)_o(_)},hn=q_({envelope:m,canPost:()=>!To&&r.parent!==r,hasReady:()=>k!==null,isSupported:()=>k?.features?.pageDirtyGuard===!0,post:Oc}),t_=()=>Oc({...m,type:"file-save"}),Cn=A_({isEnabled:()=>k?.features?.microphone===!0,envelope:m,nextId:()=>I(M),send:F,postClose:()=>{if(!To&&r.parent!==r)_o({...m,type:"microphone-close",id:I(M)})}}),b_=(_)=>{if(!Oa(_)||!ka(_))return;_.preventDefault(),t_()},a_=J_(()=>k,(_)=>{T_(_,"escape").catch(()=>{return})}),kc=()=>{let _=k?.surface==="popover"?k.popover:void 0;if(!_)return;let b=zr||Kr;if(c_===b)return;c_=b,s_(_.id,b).catch(()=>{return})},Ac=()=>{if(k?.surface!=="popover"||zr)return;zr=!0,kc()},i_=(_)=>{if(k?.surface!=="popover"||_.relatedTarget!==null||!zr)return;zr=!1,kc()},f_=()=>{if(k?.surface!=="popover"||Kr)return;Kr=!0,kc()},E_=()=>{if(k?.surface!=="popover"||!Kr)return;Kr=!1,kc()},gn=async(_,b)=>{if(_.kind!=="projects")z(_.projectId);let A=I(M);Cr.set(A,b);try{await Q({...m,type:"workspace-subscribe",id:I(M),payload:{subscriptionId:A,query:_}})}catch(U){if(Cr.delete(A),!To)_o({...m,type:"workspace-unsubscribe",id:I(M),payload:{subscriptionId:A}});throw U}return()=>{if(!Cr.delete(A)||To)return;_o({...m,type:"workspace-unsubscribe",id:I(M),payload:{subscriptionId:A}})}},Ib=async(_,b)=>{if(_.kind==="session")z(_.sessionId);if(_.kind==="project")z(_.projectId);let A=I(M);gr.set(A,b);try{await Q({...m,type:"shells-subscribe",id:I(M),payload:{subscriptionId:A,scope:_}})}catch(U){if(gr.delete(A),!To)_o({...m,type:"shells-unsubscribe",id:I(M),payload:{subscriptionId:A}});throw U}return()=>{if(!gr.delete(A)||To)return;_o({...m,type:"shells-unsubscribe",id:I(M),payload:{subscriptionId:A}})}},Rc=async(_)=>{if("key"in _&&(_.key.length===0||_.key.length>Nn))throw new O("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(_.op==="set"&&!Gr(_.value))throw new O("HOST_REJECTED","Storage values must be JSON.");if(_.op==="set"&&new TextEncoder().encode(JSON.stringify(_.value)).length>dn)throw new O("HOST_REJECTED","Storage value exceeds 64 KiB.");if(_.scope==="device"&&k?.features?.deviceStorage!==!0)throw new O("UNSUPPORTED","This host does not support device storage.");let b=await F({...m,type:"storage",id:I(M),payload:_});if(!b||!("storage"in b)||b.op!==_.op)throw new O("HOST_REJECTED","Host did not return storage data.");return b},T_=(_,b)=>k?.features?.popovers!==!0&&!(k?.surface==="popover"&&k.popover?.id===_)&&mn(k)!==_?Promise.reject(new O("UNSUPPORTED","This host does not support popovers.")):Q({...m,type:"popover-close",id:I(M),payload:b?{id:_,reason:b}:{id:_}}),s_=(_,b)=>k?.features?.popovers!==!0&&!(k?.surface==="popover"&&k.popover?.id===_)?Promise.reject(new O("UNSUPPORTED","This host does not support popovers.")):Q({...m,type:"popover-anchor",id:I(M),payload:{id:_,active:b}}),Mn=It({send:F,post:_o,emit:y,nextId:()=>I(M),isDisposed:()=>To}),In=H_({send:F,emit:y,nextId:()=>I(M),refuse:(_,b)=>Promise.reject(new O(_,b)),hostSupportsOptions:()=>k?.features?.opencodePluginOptions===!0});return r.addEventListener("message",__),_o({...m,type:"hello"}),r.addEventListener("keydown",a_,!0),r.addEventListener("pointerover",Ac),r.addEventListener("pointermove",Ac),r.addEventListener("pointerout",i_),r.addEventListener("focus",f_),r.addEventListener("blur",E_),{onAction:(_)=>{return Ro=_,()=>{if(Ro===_)Ro=null}},...Ut(F,()=>I(M),z,(_)=>Promise.reject(new O("HOST_REJECTED",_))),onProjects:(_)=>gn({kind:"projects"},(b)=>{if(b.kind==="projects")_(b)}),onWorktrees:(_,b)=>gn({kind:"worktrees",projectId:_},(A)=>{if(A.kind==="worktrees")b(A)}),onSessions:(_,b)=>gn({kind:"sessions",projectId:_},(A)=>{if(A.kind==="sessions")b(A)}),onRunningShells:(_,b)=>Ib(_,b),...Mn.calls,readShellOutput:async(_,b)=>{z(_,Uc);let A=b?.cursor;if(A!==void 0&&(!Number.isInteger(A)||A<0))throw new O("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let U=b?.tailBytes;if(U!==void 0&&(!Number.isInteger(U)||U<1||U>hc))throw new O("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${hc}.`);let W=await F({...m,type:"shell-output",id:I(M),payload:{shellId:_,cursor:A,tailBytes:U}});if(!W||typeof W.output!=="string"||!Number.isFinite(W.cursor))throw new O("HOST_REJECTED","Host did not return shell output.");return W},stopShell:async(_)=>{if(z(_,Uc),(await F({...m,type:"shell-stop",id:I(M),payload:{shellId:_}}))?.stopped!==!0)throw new O("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(_,b)=>{z(_),await Q({...m,type:"open-session",id:I(M),payload:{sessionId:_,messageId:b?.messageId}})},storage:{get:async(_,b)=>{let A=Hc(b),U={op:"get",key:_};if(A)U.scope=A;let H=await Rc(U);return H.op==="get"&&H.found?H.value:void 0},set:async(_,b,A)=>{let U=Hc(A),H={op:"set",key:_,value:b};if(U)H.scope=U;await Rc(H)},delete:async(_,b)=>{let A=Hc(b),U={op:"delete",key:_};if(A)U.scope=A;await Rc(U)},keys:async(_)=>{let b=Hc(_),A={op:"keys"};if(b)A.scope=b;let U=await Rc(A);if(U.op!=="keys")throw new O("HOST_REJECTED","Expected storage keys.");return U.keys}},...z_(t,()=>k),onDirectory:(_)=>{if(a.add(_),k)_(k.directory);return()=>{a.delete(_)}},onSession:(_)=>{if(i.add(_),k)_(k.session);return()=>{i.delete(_)}},onSessionLifecycle:(_)=>{if(E.add(_),Jo)_(Jo);return()=>{E.delete(_)}},onConnection:(_)=>{if(T.add(_),k)_(k.connection);return()=>{T.delete(_)}},onSettings:(_)=>{if(f.add(_),k)_(k.settings);return()=>{f.delete(_)}},onItem:(_)=>{if(s.add(_),k)_(k.item);return()=>{s.delete(_)}},onBlock:(_)=>{if(R.add(_),k?.block)_(k.block);return()=>{R.delete(_)}},onServiceEvent:(_)=>{return g.add(_),()=>{g.delete(_)}},onStatusControl:(_)=>{return d.add(_),()=>{d.delete(_)}},onPopoverClosed:(_)=>{return L.add(_),()=>{L.delete(_)}},setStatusControls:(_)=>{if(k?.features?.statusControls!==!0)return Promise.reject(new O("UNSUPPORTED","This host does not support status controls."));if(!g_(_))return Promise.reject(new O("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options."));return Q({...m,type:"status-controls",id:I(M),payload:{controls:_}})},openPopover:(_)=>{if(k?.features?.popovers!==!0)return Promise.reject(new O("UNSUPPORTED","This host does not support popovers."));if(!Wn(_))return Promise.reject(new O("HOST_REJECTED","Popover requests need bounded geometry and JSON data."));return Q({...m,type:"popover-open",id:I(M),payload:_})},closePopover:T_,setPopoverAnchorActive:s_,onResolve:(_)=>{return po=_,()=>{if(po===_)po=null}},toast:(_)=>{let b=_.message.trim();if(!b||b.length>Nc)return Promise.reject(new O("HOST_REJECTED",`Toast message must contain 1 to ${Nc} characters.`));if(_.copy&&_.copy!==!0&&(!_.copy.text.length||_.copy.text.length>dc))return Promise.reject(new O("HOST_REJECTED",`Toast copy text must contain 1 to ${dc} characters.`));return Q({channel:h,v:C,type:"toast",id:I(M),payload:{..._,message:b}})},openUrl:(_)=>Q({channel:h,v:C,type:"open-url",id:I(M),payload:{url:_}}),...Q_(Q,()=>I(M),(_)=>Promise.reject(new O("HOST_REJECTED",_))),answerBlock:(_)=>Q({channel:h,v:C,type:"block-answer",id:I(M),payload:{text:_.trim().slice(0,Kn)}}),writeClipboard:(_)=>Q({channel:h,v:C,type:"clipboard-write",id:I(M),payload:{text:_}}),compose:(_)=>Q({channel:h,v:C,type:"compose",id:I(M),payload:_}),attach:(_)=>Q({channel:h,v:C,type:"attach",id:I(M),payload:_r(_)}),startSession:async(_)=>{if(_.projectId!==void 0)z(_.projectId);let b=_.worktree;if(b&&b!==!0)if(b.kind==="existing")z(b.directory);else{if(b.name!==void 0)z(b.name,200);if(b.baseBranch!==void 0)z(b.baseBranch,200)}let A=await F({channel:h,v:C,type:"start-session",id:I(M),payload:Bn(_)},o.requestTimeoutMs??180000);if(!Yn(A))throw new O("HOST_REJECTED","Host did not return a session.");return A},prompt:(_)=>F({channel:h,v:C,type:"prompt",id:I(M),payload:qn(_)}).then((b)=>{if(!ln(b))throw new O("HOST_REJECTED","Host did not return a prompt result.");return b}),...St(Q,()=>I(M),(_,b)=>Promise.reject(new O(_,b)),()=>k?.features?.sessionLinks===!0),...L_(F,()=>I(M),(_,b)=>Promise.reject(new O(_,b)),()=>k?.features?.modelPicker===!0),...D_(F,()=>I(M),(_,b)=>Promise.reject(new O(_,b)),()=>k?.features?.notify===!0),...I_(Q,()=>I(M),(_,b)=>Promise.reject(new O(_,b)),()=>k?.features?.statusSummary===!0?k.statusScope:void 0),...In.calls,close:()=>Q({channel:h,v:C,type:"close",id:I(M)}),oauthStart:()=>Q({channel:h,v:C,type:"oauth-start",id:I(M)}),oauthDisconnect:()=>Q({channel:h,v:C,type:"oauth-disconnect",id:I(M)}),request:(_)=>(Zr(_.path)?F({channel:h,v:C,type:"request",id:I(M),payload:_}):ut()).then((b)=>{if(!Vc(b))throw new O("HOST_REJECTED","Host request result was empty.");return b}),serviceRequest:At(F,()=>I(M),(_,b)=>Promise.reject(new O(_,b)),ut,()=>k?.features?.serviceBytes===!0),serviceStatus:()=>F({channel:h,v:C,type:"service-status",id:I(M)}).then((_)=>{if(!op(_))throw new O("HOST_REJECTED","Host did not return service status.");return _}),tracker:Ep({envelope:m,nextId:()=>I(M),send:(_)=>F(_,p)}),readFile:(_)=>(Nr(_)?F({channel:h,v:C,type:"file-read",id:I(M),payload:{path:_}}):mc()).then((b)=>{if(!rp(b))throw new O("HOST_REJECTED","Host did not return file content.");return b}),writeFile:(_,b)=>{if(!Nr(_))return mc();if(b.length>uc)return Promise.reject(new O("FILE_TOO_LARGE",`Content is over ${uc} characters.`));return F({channel:h,v:C,type:"file-write",id:I(M),payload:{path:_,content:b}}).then((A)=>{if(!cp(A))throw new O("HOST_REJECTED","Host did not confirm the write.");return A})},listDir:(_)=>(Nr(_)?F({channel:h,v:C,type:"file-list",id:I(M),payload:{path:_}}):mc()).then((b)=>{if(!np(b))throw new O("HOST_REJECTED","Host did not return directory entries.");return b}),stat:(_)=>(Nr(_)?F({channel:h,v:C,type:"file-stat",id:I(M),payload:{path:_}}):mc()).then((b)=>{if(!pp(b))throw new O("HOST_REJECTED","Host did not return file status.");return b}),generate:(_)=>{let b=_.prompt.trim(),A=_.system?.trim();if(b.length===0||b.length>$c)return Promise.reject(new O("HOST_REJECTED",`Prompt must be 1 to ${$c} characters.`));if(A!==void 0&&(A.length===0||A.length>Lc))return Promise.reject(new O("HOST_REJECTED",`System prompt must be 1 to ${Lc} characters.`));let U=_.maxOutputTokens===void 0?void 0:Math.min(Zn,Math.max(1,Math.floor(_.maxOutputTokens)));if(U!==void 0&&!Number.isFinite(U))return Promise.reject(new O("HOST_REJECTED","maxOutputTokens must be a number."));let H={prompt:b};if(A!==void 0)H.system=A;if(U!==void 0)H.maxOutputTokens=U;return F({channel:h,v:C,type:"generate",id:I(M),payload:H},o.requestTimeoutMs??Fn).then((W)=>{if(!_p(W))throw new O("HOST_REJECTED","Host did not return generated text.");return W})},onLateGenerateResult:(_)=>{X.add(_);for(let b of $.splice(0))y([_],b);return p_(),()=>{X.delete(_)}},openMicrophone:Cn.open,setBadge:(_)=>Q({channel:h,v:C,type:"badge",id:I(M),payload:{count:vn(_)}}),setHeight:(_)=>Q({channel:h,v:C,type:"resize",id:I(M),payload:{height:en(_)}}),onFileOpen:(_)=>{if(pr.add(_),!hr)hr=!0,r.addEventListener("keydown",b_,!0);if(qo)_(qo);return()=>{pr.delete(_)}},onFileSnapshot:(_)=>{return lo=_,()=>{if(lo===_)lo=null}},onFileSaved:(_)=>{return Yo.add(_),()=>{Yo.delete(_)}},reportFileChange:(_)=>Oc({...m,type:"file-change",payload:{dirty:_.dirty,edited:_.edited}}),requestFileSave:t_,reportFileUnsupported:()=>Oc({...m,type:"file-unsupported"}),reportPageDirty:hn.report,dispose:()=>{hn.dispose();for(let _ of Cr.keys())_o({...m,type:"workspace-unsubscribe",id:I(M),payload:{subscriptionId:_}});Cr.clear();for(let _ of gr.keys())_o({...m,type:"shells-unsubscribe",id:I(M),payload:{subscriptionId:_}});if(gr.clear(),Mn.dispose(),In.dispose(),Cn.release(),To=!0,po=null,Ro=null,lo=null,pr.clear(),Yo.clear(),hr)r.removeEventListener("keydown",b_,!0);r.removeEventListener("message",__),r.removeEventListener("keydown",a_,!0),r.removeEventListener("pointerover",Ac),r.removeEventListener("pointermove",Ac),r.removeEventListener("pointerout",i_),r.removeEventListener("focus",f_),r.removeEventListener("blur",E_);for(let _ of Lo.values())clearTimeout(_.timer),_.reject(new O("HOST_UNAVAILABLE","Host client was disposed."));Lo.clear(),t.clear(),a.clear(),i.clear(),E.clear(),T.clear(),f.clear(),s.clear(),R.clear(),g.clear(),d.clear(),L.clear(),X.clear(),$.length=0}}};var $t=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var VE=new Set($t);var Lt=["none","agent","user"];var HE=new Set(Lt);var Aa=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],Ra=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],Xt=(o,r)=>{r.style.colorScheme=o.mode;for(let[c,n]of Aa)r.style.setProperty(c,o.tokens[n]);for(let[c,n,p]of Ra){let t=o.tokens[p]??"";r.style.setProperty(c,t),r.style.setProperty(n,t)}r.style.setProperty("font-family",o.tokens.font),r.style.setProperty("font-size",o.tokens.fontSize??"0.875rem"),r.style.setProperty("line-height","1.45"),r.style.setProperty("color",o.tokens.foreground)},sp=(o,r)=>{if(Xt(o.theme,r),r.dataset)r.dataset.ocSurface=o.surface,r.dataset.ocTheme=o.theme.mode};var Ua={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg",primary:"primary","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},q=(o,r)=>`var(--${o}, var(--oc-${Ua[o]}, ${r}))`,br=q("surface-background","transparent"),Qr=q("surface-elevated","transparent"),Ap=q("surface-elevated-foreground","inherit"),w=q("surface-foreground","inherit"),V=q("surface-muted-foreground","gray"),zc=q("interactive-border","currentColor"),Dt=q("interactive-hover","transparent"),xp=q("interactive-selection","transparent"),Sp=q("interactive-selection-foreground","inherit"),Yc=q("primary","currentColor"),Vt=q("primary-text","inherit"),jr=q("error-text","inherit"),ha=q("font-sans","inherit"),Op=q("font-mono","monospace"),vr=q("radius","9px"),Fo=`calc(${vr} - 2px)`,yt=`calc(${vr} - 4px)`,Wt=(o)=>`calc(${vr} * ${o} / 9)`,qr=(o,r,c="transparent")=>`color-mix(in srgb, ${o} ${r}, ${c})`,P=(o,r,c)=>qr(o,`${r}%`,c),Br="var(--oc-sdk-ink)",Pr=q("status-error","red"),kp=(o,r="0.5px")=>`box-shadow: inset 0 0 0 ${r} ${o};`,mt=`outline: 1.5px solid ${P(w,60)}; outline-offset: -1.5px;`,wr="border-color: transparent; box-shadow: none;",Ht=(o)=>`color(from ${Pr} xyz-d65 calc(clamp(0, (${o}) * 99999, 1) * 0.9505) clamp(0, (${o}) * 99999, 1) calc(clamp(0, (${o}) * 99999, 1) * 1.089))`,Ca=`
:where(:root) { accent-color: ${w}; caret-color: ${Yc}; }
:root {
  --oc-sdk-ink: ${br};
  --oc-sdk-danger-ink: ${br};
  --oc-sdk-danger-away: ${Pr};
  --oc-sdk-edge: ${P(w,8)};
  --oc-sdk-field-bg: ${Qr};
  --oc-sdk-raised-bg: ${br};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.07);
  --oc-sdk-trigger: 6%;
  --oc-sdk-trigger-hover: 9%;
  --oc-sdk-trigger-open: 11%;
  --oc-sdk-float-surface: ${br};
  --oc-sdk-float-fg: ${w};
  --oc-sdk-float-muted: ${P(w,25,V)};
  --oc-sdk-float-opacity: 86%;
  --oc-sdk-float-filter: blur(22px) brightness(1.15) saturate(1.2);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.09);
  --oc-sdk-float: 0 2px 6px -2px rgb(0 0 0 / 0.07), 0 16px 36px -10px rgb(0 0 0 / 0.16);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${P(w,8)};
  --oc-sdk-field-bg: ${P(br,50,Qr)};
  --oc-sdk-raised-bg: ${Qr};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.2);
  --oc-sdk-trigger: 7%;
  --oc-sdk-trigger-hover: 10%;
  --oc-sdk-trigger-open: 12%;
  --oc-sdk-float-surface: ${Qr};
  --oc-sdk-float-fg: ${Ap};
  --oc-sdk-float-muted: ${P(Ap,25,V)};
  --oc-sdk-float-opacity: 78%;
  --oc-sdk-float-filter: blur(26px) brightness(0.56) saturate(1.65);
  --oc-sdk-float-edge: rgb(255 255 255 / 0.07);
  --oc-sdk-float: 0 2px 6px 0 rgb(0 0 0 / 0.18), 0 18px 44px -10px rgb(0 0 0 / 0.5);
}
@supports (color: rgb(from red r g b / 1)) {
  :root { --oc-sdk-ink: rgb(from ${br} r g b / 1); --oc-sdk-float-surface: rgb(from ${br} r g b / 1); }
  :root[data-oc-theme="dark"] { --oc-sdk-float-surface: rgb(from ${Qr} r g b / 1); }
}
@supports (color: color(from red xyz-d65 calc(x * 1) y z)) {
  :root { --oc-sdk-danger-ink: ${Ht("0.179 - y")}; --oc-sdk-danger-away: ${Ht("y - 0.179")}; }
}`,Kc=(o)=>{let r=q(`status-${o}`,"currentColor");return`
.oc-sdk[data-tone="${o}"], .oc-sdk [data-tone="${o}"] { --oc-sdk-tone: ${r}; --oc-sdk-tone-text: ${q(`${o}-text`,"inherit")}; }`},x=(o)=>`calc(${o}rem / 14)`,ga=`
.oc-sdk { box-sizing: border-box; font-size: 0.875rem; line-height: 1.45; }
.oc-sdk *, .oc-sdk *::before, .oc-sdk *::after { box-sizing: border-box; }
.oc-sdk [hidden] { display: none; }
/* :where() keeps the reset at zero specificity so every primitive class below overrides it. */
:where(.oc-sdk) :where(button, input, textarea), :where(button.oc-sdk, input.oc-sdk, textarea.oc-sdk) { font: inherit; color: inherit; margin: 0; }
:where(.oc-sdk) :where(button), :where(button.oc-sdk) { cursor: pointer; background: none; border: 0; padding: 0; }
.oc-sdk button:disabled, button.oc-sdk:disabled, .oc-sdk[aria-disabled="true"], .oc-sdk [aria-disabled="true"] { opacity: .5; pointer-events: none; }

.oc-sdk-btn { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: ${x(8)}; height: ${x(32)}; padding: 0 ${x(12)}; border: 1px solid transparent; font-size: 0.875rem; font-weight: 500; line-height: 1; white-space: nowrap; }
.oc-sdk-btn[data-size="sm"] { gap: ${x(6)}; height: ${x(28)}; padding: 0 ${x(10)}; font-size: 0.8125rem; }
.oc-sdk-btn[data-size="xs"] { gap: ${x(4)}; height: ${x(24)}; padding: 0 ${x(8)}; font-size: 0.75rem; }
.oc-sdk-btn[data-loading="true"] { opacity: .5; pointer-events: none; }
.oc-sdk-btn .oc-sdk-spinner-ring { width: ${x(14)}; height: ${x(14)}; }
.oc-sdk-btn-state { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
.oc-sdk-btn[data-feedback] > .oc-sdk-btn-label { opacity: 0; }
.oc-sdk-announcer { position: fixed; inset: 0 auto auto 0; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.oc-sdk-field { display: flex; flex-direction: column; gap: ${x(4)}; min-width: 0; }
.oc-sdk-field-label { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-field-note { font-size: 0.75rem; }
.oc-sdk-input { display: block; width: 100%; min-width: 0; height: ${x(32)}; padding: 0 ${x(10)}; border: 0; font-size: 0.875rem; line-height: 1.45; appearance: none; }
textarea.oc-sdk-input { height: auto; padding: ${x(8)} ${x(10)}; resize: vertical; }

.oc-sdk-search { position: relative; min-width: 0; }
.oc-sdk-search .oc-sdk-input { padding-inline: ${x(34)}; }
.oc-sdk-search-icon { position: absolute; inset-inline-start: ${x(11)}; top: 50%; transform: translateY(-50%); pointer-events: none; }
.oc-sdk-search-clear { position: absolute; inset-inline-end: ${x(4)}; top: 50%; transform: translateY(-50%); display: none; align-items: center; justify-content: center; width: ${x(24)}; height: ${x(24)}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-clear { display: inline-flex; }

.oc-sdk-select { position: relative; display: flex; flex-direction: column; gap: ${x(4)}; min-width: 0; }
.oc-sdk-trigger { display: inline-flex; align-items: center; gap: ${x(6)}; align-self: flex-start; width: auto; max-width: 100%; min-width: 0; height: ${x(28)}; padding: 0 ${x(10)}; border: 1px solid transparent; font-size: 0.8125rem; text-align: start; }
.oc-sdk-trigger-value { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-trigger-chevron { flex: 0 0 auto; }
.oc-sdk-popup { position: fixed; z-index: 50; display: flex; flex-direction: column; min-width: ${x(160)}; max-width: calc(100vw - ${x(16)}); max-height: min(${x(320)}, calc(100vh - ${x(16)})); overflow: auto; padding: ${x(4)}; border: 1px solid transparent; }
.oc-sdk-popup-search { flex: 0 0 auto; padding: ${x(2)} ${x(2)} ${x(4)}; }
.oc-sdk-popup-search .oc-sdk-input { height: ${x(28)}; font-size: 0.8125rem; }
.oc-sdk-option { display: flex; align-items: center; gap: ${x(8)}; width: 100%; min-height: ${x(28)}; padding: ${x(4)} ${x(8)}; font-size: 0.8125rem; text-align: start; }
.oc-sdk-option-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-option-hint { flex: 0 0 auto; font-size: 0.75rem; }
.oc-sdk-option-check { flex: 0 0 auto; display: inline-flex; width: ${x(14)}; visibility: hidden; }
.oc-sdk-option[aria-selected="true"] > .oc-sdk-option-check { visibility: visible; }
.oc-sdk-popup-empty { padding: ${x(8)}; font-size: 0.8125rem; }

.oc-sdk-check { display: inline-flex; align-items: flex-start; gap: ${x(8)}; width: 100%; text-align: start; }
.oc-sdk-check-box { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: ${x(14)}; height: ${x(14)}; margin-top: ${x(3)}; border: 1px solid transparent; }
.oc-sdk-check-box > svg { display: none; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box > svg { display: block; }
.oc-sdk-check-thumb { flex: 0 0 auto; position: relative; width: ${x(28)}; height: ${x(16)}; margin-top: ${x(2)}; --oc-sdk-thumb-travel: ${x(12)}; }
.oc-sdk-check-thumb:dir(rtl) { --oc-sdk-thumb-travel: ${x(-12)}; }
.oc-sdk-check-thumb::after { content: ""; position: absolute; top: ${x(2)}; inset-inline-start: ${x(2)}; width: ${x(12)}; height: ${x(12)}; }
.oc-sdk-check-text { display: flex; flex-direction: column; min-width: 0; }
.oc-sdk-check-label { font-size: 0.875rem; }
.oc-sdk-check-desc { font-size: 0.75rem; }

.oc-sdk-tabs { position: relative; display: inline-flex; gap: ${x(2)}; padding: ${x(2)}; max-width: 100%; overflow: auto; }
.oc-sdk-tab { display: inline-flex; align-items: center; gap: ${x(6)}; height: ${x(28)}; padding: 0 ${x(10)}; border: 1px solid transparent; font-size: 0.8125rem; font-weight: 500; white-space: nowrap; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tab { position: relative; height: ${x(24)}; }
.oc-sdk-tabs-indicator { position: absolute; top: 0; left: 0; border: 1px solid transparent; pointer-events: none; }
.oc-sdk-tab-count { font-size: 0.75rem; font-variant-numeric: tabular-nums; }

.oc-sdk-badge { display: inline-flex; align-items: center; padding: ${x(1)} ${x(6)}; font-size: ${x(11)}; font-weight: 500; line-height: ${x(16)}; white-space: nowrap; }

.oc-sdk-list { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.oc-sdk-row { display: flex; align-items: center; gap: ${x(8)}; width: 100%; min-height: ${x(28)}; padding: ${x(4)} ${x(8)}; text-align: start; }
.oc-sdk-row-lead { flex: 0 0 auto; width: ${x(64)}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
.oc-sdk-row-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-row-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-meta { flex: 0 0 auto; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-list-empty { padding: ${x(16)} ${x(8)}; text-align: center; font-size: 0.8125rem; }

.oc-sdk-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${x(4)}; padding: ${x(40)} ${x(16)}; text-align: center; }
.oc-sdk-empty-title { margin: 0; font-size: 0.8125rem; font-weight: 600; }
.oc-sdk-empty-body { margin: 0; max-width: 32rem; font-size: 0.8125rem; }
.oc-sdk-empty-action { margin-top: ${x(12)}; }

@keyframes oc-sdk-spin { to { transform: rotate(360deg); } }
.oc-sdk-spinner { display: inline-flex; align-items: center; gap: ${x(8)}; font-size: 0.8125rem; }
.oc-sdk-spinner-ring { width: ${x(16)}; height: ${x(16)}; border: 2px solid transparent; animation: oc-sdk-spin .8s linear infinite; }
.oc-sdk-spinner[data-size="sm"] .oc-sdk-spinner-ring { width: ${x(12)}; height: ${x(12)}; }

.oc-sdk-banner { display: flex; align-items: flex-start; gap: ${x(10)}; padding: ${x(10)} ${x(12)}; border: 1px solid transparent; }
.oc-sdk-banner-icon { flex: 0 0 auto; margin-top: ${x(1.5)}; }
.oc-sdk-banner-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: ${x(2)}; }
.oc-sdk-banner-title { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-banner-body { font-size: 0.8125rem; }
.oc-sdk-banner-action { flex: 0 0 auto; }

.oc-sdk-separator { display: flex; align-items: center; gap: ${x(8)}; width: 100%; margin: ${x(8)} 0; font-size: 0.75rem; }
.oc-sdk-separator::before, .oc-sdk-separator::after { content: ""; flex: 1 1 auto; height: 1px; }
.oc-sdk-separator[data-labeled="false"]::after { display: none; }
.oc-sdk-popup > .oc-sdk-separator { width: auto; margin: ${x(2)} ${x(-4)}; }

.oc-sdk-progress { display: flex; flex-direction: column; gap: ${x(4)}; min-width: 0; }
.oc-sdk-progress-label { display: flex; justify-content: space-between; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-progress-track { height: ${x(6)}; overflow: hidden; }
.oc-sdk-progress-fill { height: 100%; transform-origin: left; transition: transform 200ms ease-out; }
.oc-sdk-progress-fill:dir(rtl) { transform-origin: right; }
.oc-sdk-progress-value { display: inline-flex; align-items: center; gap: ${x(2)}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { font-weight: 600; }

.oc-sdk-menu { position: relative; display: inline-flex; }

.oc-sdk-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.oc-sdk-text img { display: block; max-width: 100%; margin: ${x(8)} 0; }

/* Under a finger the controls reach the app's touch sizes: rows and options 44px like its sheets, every other
   control at least 36px. Inputs keep 16px text, below which iOS zooms the page on focus. */
@media (pointer: coarse) {
  .oc-sdk-btn, .oc-sdk-input { height: ${x(40)}; }
  .oc-sdk-btn[data-size="sm"], .oc-sdk-btn[data-size="xs"], .oc-sdk-trigger, .oc-sdk-tab, .oc-sdk-tabs[data-track="true"] > .oc-sdk-tab, .oc-sdk-popup-search .oc-sdk-input { height: ${x(36)}; }
  .oc-sdk-input, .oc-sdk-popup-search .oc-sdk-input { font-size: max(16px, 0.875rem); }
  .oc-sdk-search-clear { width: ${x(36)}; height: ${x(36)}; inset-inline-end: 0; }
  .oc-sdk-row, .oc-sdk-option { min-height: ${x(44)}; }
  .oc-sdk-check { min-height: ${x(36)}; padding: ${x(8)} 0; }
  .oc-sdk-check-thumb { width: ${x(36)}; height: ${x(20)}; margin-top: 0; --oc-sdk-thumb-travel: ${x(16)}; }
  .oc-sdk-check-thumb:dir(rtl) { --oc-sdk-thumb-travel: ${x(-16)}; }
  .oc-sdk-check-thumb::after { width: ${x(16)}; height: ${x(16)}; }
}
`,zt=`${Ca}
.oc-sdk { color: ${w}; font-family: ${ha}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { background-image: none; ${mt} }
.oc-sdk-mono { font-family: ${Op}; }
.oc-sdk-muted { color: ${V}; }
${Kc("success")}${Kc("warning")}${Kc("error")}${Kc("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${Yc}; --oc-sdk-tone-text: ${Vt}; }

.oc-sdk-btn { border-radius: ${Fo}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${yt}; }
.oc-sdk-btn[data-variant="default"] { color: ${Br}; background: ${w}; ${wr} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${P(w,90,Br)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${P(w,83,Br)}; }
.oc-sdk-btn[data-variant="secondary"], .oc-sdk-btn[data-variant="outline"] { background: ${P(w,7)}; color: ${w}; ${wr} }
.oc-sdk-btn[data-variant="outline"] { border-top-color: ${P(w,4)}; }
.oc-sdk-btn[data-variant="secondary"]:hover, .oc-sdk-btn[data-variant="outline"]:hover { background: ${P(w,11)}; }
.oc-sdk-btn[data-variant="secondary"]:active, .oc-sdk-btn[data-variant="outline"]:active, .oc-sdk-btn[data-variant="secondary"][aria-expanded="true"], .oc-sdk-btn[data-variant="outline"][aria-expanded="true"] { background: ${P(w,15)}; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; color: ${V}; }
.oc-sdk-btn[data-variant="ghost"]:hover, .oc-sdk-btn[data-variant="ghost"]:active, .oc-sdk-btn[data-variant="ghost"]:focus-visible, .oc-sdk-btn[data-variant="ghost"][aria-expanded="true"] { background: transparent; color: ${w}; }
.oc-sdk-btn[data-variant="destructive"] { background: transparent; color: ${jr}; ${wr} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: transparent; color: ${P(jr,78,w)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: transparent; color: ${P(jr,65,w)}; }
.oc-sdk-btn[data-variant="destructive-confirm"] { color: var(--oc-sdk-danger-ink); background: ${Pr}; ${wr} }
.oc-sdk-btn[data-variant="destructive-confirm"]:hover { background: ${P(Pr,90,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="destructive-confirm"]:active { background: ${P(Pr,80,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="default"]:focus-visible, .oc-sdk-btn[data-variant="destructive-confirm"]:focus-visible { outline-offset: 1.5px; }

.oc-sdk-field-note { color: ${V}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${jr}; }
.oc-sdk-input { border-radius: ${Fo}; background: var(--oc-sdk-field-bg); color: ${Ap}; caret-color: ${Yc}; ${kp(P(w,16))} }
.oc-sdk-input::placeholder { color: ${V}; }
.oc-sdk-input:hover:not(:focus) { background-image: none; }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${kp(P(w,45),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${kp(Pr,"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${Op}; }

.oc-sdk-search-icon, .oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${V}; }
.oc-sdk-search-clear { border-radius: ${yt}; color: ${V}; transition: color 150ms ease-out; }
.oc-sdk-search-clear:hover { background: transparent; color: ${w}; }

.oc-sdk-trigger { border-radius: ${Fo}; background: ${qr(w,"var(--oc-sdk-trigger)")}; color: ${w}; ${wr} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background: ${qr(w,"var(--oc-sdk-trigger-hover)")}; }
.oc-sdk-trigger[aria-expanded="true"] { background: ${qr(w,"var(--oc-sdk-trigger-open)")}; }
.oc-sdk-trigger-value[data-empty="true"] { color: ${V}; }
.oc-sdk-trigger-chevron { color: ${V}; }
.oc-sdk-popup { --surface-foreground: var(--oc-sdk-float-fg); --surface-muted-foreground: var(--oc-sdk-float-muted); border-color: var(--oc-sdk-float-edge); border-radius: ${Wt(12)}; background: ${qr("var(--oc-sdk-float-surface)","var(--oc-sdk-float-opacity)")}; -webkit-backdrop-filter: var(--oc-sdk-float-filter); backdrop-filter: var(--oc-sdk-float-filter); color: var(--oc-sdk-float-fg); box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: ${Fo}; }
.oc-sdk-option[data-active="true"], .oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${Dt}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${xp}; color: ${Sp}; }
.oc-sdk-option-check { color: ${w}; }
.oc-sdk-option[data-destructive="true"] { color: ${jr}; }
.oc-sdk-option-hint { color: ${V}; }
.oc-sdk-popup-empty { color: ${V}; }

.oc-sdk-check-box { border-color: ${P(w,40,zc)}; border-radius: ${Wt(4)}; color: ${Br}; transition: background 150ms ease-out, border-color 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-box { border-color: ${P(w,65,zc)}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { background: ${w}; border-color: transparent; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${P(w,16)}; transition: background 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-thumb { background: ${P(w,22)}; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${V}; transition: transform 160ms ease-out, background 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${w}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { background: ${Br}; transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
button.oc-sdk-check:focus-visible { box-shadow: none; outline: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { background-image: none; outline: 1.5px solid ${P(w,60)}; outline-offset: 1.5px; }
.oc-sdk-check-desc { color: ${V}; }

.oc-sdk-tabs { border-radius: ${vr}; }
.oc-sdk-tabs[data-track="true"] { background: ${P(w,4)}; box-shadow: none; }
.oc-sdk-tab { border-radius: ${Fo}; color: ${V}; transition: color 150ms ease-out; }
.oc-sdk-tab:hover { color: ${w}; }
.oc-sdk-tab[aria-selected="true"] { color: ${Sp}; background: ${xp}; border-color: transparent; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${w}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); }
.oc-sdk-tabs-indicator { border-radius: ${Fo}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); transition: transform 160ms ease-out, width 160ms ease-out; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tabs-indicator:not([hidden]) ~ .oc-sdk-tab[aria-selected="true"] { background: transparent; ${wr} }
.oc-sdk-tab-count { color: ${V}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${P(w,6)}; color: ${V}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${P("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: ${Fo}; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${Dt}; }
.oc-sdk-row[aria-selected="true"] { background: ${xp}; color: ${Sp}; }
.oc-sdk-list { border-radius: ${Fo}; }
.oc-sdk-list:focus-visible:not(:has(> [data-active="true"])), .oc-sdk-list:focus-visible > .oc-sdk-row[data-active="true"] { ${mt} }
.oc-sdk-row-lead { font-family: ${Op}; color: ${V}; }
.oc-sdk-row-sub { color: ${V}; }
.oc-sdk-row-meta { color: ${V}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${V}; }

.oc-sdk-empty-body { color: ${V}; }

.oc-sdk-spinner { color: ${V}; }
.oc-sdk-spinner-ring { border-color: ${P("currentColor",24)}; border-top-color: currentColor; border-radius: 9999px; }

.oc-sdk-banner { border-color: transparent; border-radius: ${vr}; background: ${P("var(--oc-sdk-tone)",8)}; }
.oc-sdk-banner-icon { color: var(--oc-sdk-tone); }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-icon ~ .oc-sdk-banner-text > .oc-sdk-banner-title { color: ${w}; }
.oc-sdk-banner-body { color: ${V}; }

.oc-sdk-separator { color: ${V}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${P(zc,40)}; }

.oc-sdk-progress-label { color: ${V}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${P(w,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${Yc}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${q("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${q("success-text","inherit")}; }

.oc-sdk-text a { color: ${Vt}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: ${Fo}; border: 1px solid ${P(zc,60)}; }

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
`,to=`
${Gn}
${ga}
${zt}`;var Kt=`
:root {
  --bp-bg: #0a0f14;
  --bp-panel: #101923;
  --bp-elevated: #16222f;
  --bp-fg: #e6edf3;
  --bp-muted: #8b98a5;
  --bp-border: #223042;
  --bp-hover: rgba(90, 140, 200, 0.10);
  --bp-primary: #3b9eff;
  --bp-primary-fg: #ffffff;
  --bp-success: #3fb950;
  --bp-error: #f85149;
  --bp-warning: #d29922;
  --bp-wait: #f0883e;
  --bp-info: #58a6ff;
  --bp-accent: #2dd4bf;
  --bp-grid: rgba(120, 170, 230, 0.07);
  --bp-line: rgba(90, 165, 255, 0.50);
  --bp-bubble-user: rgba(59, 158, 255, 0.20);
  --bp-bubble-assistant: #141f2b;
  --bp-danger: #f85149;
  --bp-radius: 10px;
  --bp-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;
  --bp-sans: system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  color-scheme: dark;
}

html[data-oc-theme] {
  --bp-bg: var(--oc-bg, #0a0f14);
  --bp-panel: var(--oc-elevated, #101923);
  --bp-elevated: var(--oc-muted-surface, var(--oc-elevated, #16222f));
  --bp-fg: var(--oc-fg, #e6edf3);
  --bp-muted: var(--oc-muted, #8b98a5);
  --bp-border: var(--oc-border, #223042);
  --bp-hover: var(--oc-hover, rgba(90, 140, 200, 0.10));
  --bp-primary: var(--oc-primary, #3b9eff);
  --bp-primary-fg: var(--oc-primary-fg, #ffffff);
  --bp-success: var(--oc-success, #3fb950);
  --bp-error: var(--oc-error, #f85149);
  --bp-warning: var(--oc-warning, #d29922);
  --bp-info: var(--oc-info, #58a6ff);
  --bp-accent: var(--oc-info, #2dd4bf);
  --bp-danger: var(--oc-error, #f85149);
  --bp-radius: var(--oc-radius, 10px);
  --bp-mono: var(--oc-mono, ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace);
  --bp-sans: var(--oc-font, system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif);
  --bp-bubble-user: color-mix(in srgb, var(--oc-primary, #3b9eff) 16%, transparent);
  --bp-bubble-assistant: var(--oc-muted-surface, var(--oc-elevated, #141f2b));
  --bp-grid: color-mix(in srgb, var(--oc-border, #223042) 55%, transparent);
  --bp-line: color-mix(in srgb, var(--oc-primary, #3b9eff) 55%, transparent);
}

html[data-oc-theme="light"] { color-scheme: light; }
html[data-oc-theme="dark"] { color-scheme: dark; }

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
  overflow: auto;
  background-color: var(--bp-bg);
}

.bp-canvas {
  position: relative;
  min-width: 100%;
  min-height: 100%;
  background-color: var(--bp-bg);
  background-image:
    linear-gradient(var(--bp-grid) 1px, transparent 1px),
    linear-gradient(90deg, var(--bp-grid) 1px, transparent 1px);
  background-size: 24px 24px;
  background-position: 0 0;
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

.bp-node {
  position: absolute;
  width: 240px;
  height: 110px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  border-radius: 12px;
  border: 1px solid var(--bp-border);
  background: var(--bp-panel);
  cursor: pointer;
  overflow: hidden;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
  box-shadow: 0 6px 18px -14px rgba(0, 0, 0, 0.55);
}

.bp-node:hover {
  border-color: color-mix(in srgb, var(--bp-primary) 45%, var(--bp-border));
}

.bp-node[data-status="running"] {
  border-color: color-mix(in srgb, var(--bp-success) 55%, var(--bp-border));
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--bp-success) 25%, transparent), 0 0 22px -8px color-mix(in srgb, var(--bp-success) 55%, transparent);
}

.bp-node[data-status="waiting"] {
  border-color: color-mix(in srgb, var(--bp-wait) 65%, var(--bp-border));
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--bp-wait) 28%, transparent), 0 0 22px -8px color-mix(in srgb, var(--bp-wait) 60%, transparent);
}

.bp-node[data-status="error"] {
  border-color: color-mix(in srgb, var(--bp-error) 65%, var(--bp-border));
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--bp-error) 28%, transparent), 0 0 20px -10px color-mix(in srgb, var(--bp-error) 55%, transparent);
}

.bp-node.bp-selected {
  border-color: var(--bp-primary);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--bp-primary) 35%, transparent), 0 10px 26px -16px var(--bp-primary);
}

.bp-node-head {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.bp-node-title {
  flex: 1 1 auto;
  min-width: 0;
  font-weight: 700;
  font-size: 13px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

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

/* tiny project badge on the card status row (only with >1 project) */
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

.bp-node[data-status="waiting"] .bp-node-status { color: color-mix(in srgb, var(--bp-wait) 80%, var(--bp-muted)); }

.bp-node-status {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--bp-muted);
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.bp-node-status .bp-dot { width: 6px; height: 6px; }

.bp-node[data-status="running"] .bp-node-status { color: color-mix(in srgb, var(--bp-success) 75%, var(--bp-muted)); }
.bp-node[data-status="error"] .bp-node-status { color: var(--bp-error); }

.bp-node-prompt {
  font-size: 11.5px;
  color: var(--bp-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-height: 16px;
}

.bp-node-actions {
  display: flex;
  gap: 6px;
  margin-top: auto;
}

.bp-mini {
  appearance: none;
  -webkit-appearance: none;
  flex: 1 1 0;
  font: inherit;
  font-size: 11px;
  line-height: 1.2;
  padding: 3px 0;
  border-radius: 6px;
  border: 1px solid var(--bp-border);
  background: transparent;
  color: var(--bp-fg);
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
}

.bp-mini:hover:not(:disabled) { background: var(--bp-hover); }
.bp-mini:disabled { opacity: 0.38; cursor: default; }

.bp-mini-run:not(:disabled) {
  color: var(--bp-success);
  border-color: color-mix(in srgb, var(--bp-success) 45%, var(--bp-border));
}

.bp-mini-stop:not(:disabled) {
  color: var(--bp-danger);
  border-color: color-mix(in srgb, var(--bp-danger) 45%, var(--bp-border));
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
`;var da=1500,wa=800,Xp=240,rb=110,Pa=280,ua=160,Zc=32,$a=760,ao="build",xc="C:\\Users\\hspcadmin",Yt={running:"运行中",waiting:"待批准",idle:"空闲",error:"失败",unknown:"未知"},lt="节点正在等待批准或表单答复；再次运行会再发一次任务",La=document.querySelector("#root"),Fc=Tp(),ec=!1,so=null,J=null,N=null,So="",cr=null,hp=null,Cp=!1,Dp="",gp=!1,Jt="",on="",rn=null,G=new Set,cn=null,nn=null,Zt=0,Qp=15000,Po=null,Vp=0,Io=null,Do=null,jp=0,Dr=[],Ao=!1,Vo=[],Bp=null,pn="",Ec=new Map,co=null,yp=!1,Mp=!1,ir=null,Ft="",j=null,Wp=!1,Ip=!1,fr=null,Qt="",Er=null,Or=null,_n="",Gp=!1,Qc=null,Np,oc,jc,mp,jo,Hp,Go,tn,bn,Tr,No,Bc,Vr,zp,an,rc,Kp,bc,ac,fn,ro,ko,En,Oo,yr,Tn,sn,kr,cc,nc,ho,eo,Bo,xn,Sn,ar,sr,uo,io,Yp,Ho,zo,yo,Ar,Uo,go,On,dp,xr,Wo,Ko,pc,kn,An,wo,qc,Co,or,xo,rr,K,Y,Mo,Sr,lp,Tc,mo,Xr,Wr,Rn,_c;function S(o,r){let c=document.createElement("div");if(o)c.className=o;if(r!==void 0)c.textContent=r;return c}function l(o,r){let c=document.createElement("span");if(o)c.className=o;if(r!==void 0)c.textContent=r;return c}function D(o,r){let c=document.createElement("button");return c.type="button",c.className=r,c.textContent=o,c}function Qo(o,r){let c=document.createElement("label");c.className="bp-field";let n=document.createElement("span");return n.textContent=o,c.append(n,r),c}function Xa(){Fc.onDirectory((o)=>{so=o}),Fc.onReady((o)=>{sp(o,document.documentElement);let r=o.surface==="page";if(document.documentElement.classList.toggle("bp-surface-panel",!r),o.directory!==void 0)so=o.directory;if(ec)return;if(ec=!0,Da(),bb(),Sb(),ab(),!r)Fc.setHeight($a).catch(()=>{return});fo(),window.setInterval(()=>{fo()},da),window.setInterval(()=>{bi()},wa)})}async function v(o,r,c){let n=await Fc.serviceRequest({method:o,path:r,body:c===void 0?void 0:JSON.stringify(c)}),p=null;if(n.body)try{p=JSON.parse(n.body)}catch{p=null}return{status:n.status,json:p}}function e(o){if(o&&typeof o==="object"){let r=o,c=typeof r.code==="string"?r.code:"",n=typeof r.message==="string"?r.message:"";if(c&&n)return`${c}（${n}）`;if(c)return c;if(n)return n}return String(o)}function oo(o,r){if(o&&typeof o.error==="string"&&o.error)return o.detail?`${o.error}：${o.detail}`:o.error;return`HTTP ${r}`}function Da(){let o=document.createElement("style");o.textContent=Kt,document.head.append(o),Np=S("bp-root");let r=S("bp-top"),c=S("bp-brand");c.append(l("bp-brand-mark"),l("bp-brand-title","Blueprint"));let n=S("bp-actions");Go=document.createElement("select"),Go.className="bp-input bp-project-select",Go.setAttribute("aria-label","按项目筛选画布"),Go.title="按项目筛选画布节点",Hp=D("+ 新建独立节点","bp-btn bp-btn-primary"),tn=D("全部启动","bp-btn"),bn=D("全部停止","bp-btn"),Tr=D("回收站 (0)","bp-btn"),Tr.title="打开回收站",oc=l("bp-live"),oc.dataset.live="false",jc=l("bp-dot"),jc.dataset.status="idle",mp=l("bp-live-count","0"),oc.append(jc,l("bp-live-label","LIVE"),mp),n.append(Go,Hp,tn,bn,Tr,oc),r.append(c,n),jo=S("bp-banner"),jo.hidden=!0;let p=S("bp-body");No=document.createElement("aside"),No.className="bp-detail",No.hidden=!0;let t=S("bp-detail-head"),a=S("bp-detail-titlerow");Bc=l("bp-dot"),Bc.dataset.status="idle",Vr=document.createElement("h2"),Vr.className="bp-detail-title",cc=D("×","bp-icon-btn"),cc.title="关闭详情",cc.setAttribute("aria-label","关闭详情"),a.append(Bc,Vr,cc),zp=S("bp-detail-status"),an=S("bp-detail-project"),rc=S("bp-detail-error"),rc.hidden=!0,Kp=S("bp-detail-error-text"),bc=D("重试","bp-btn bp-btn-primary bp-sm"),bc.title="清除失败状态并重新发送节点任务",rc.append(Kp,bc),ac=S("bp-detail-prompt");let i=S("bp-detail-model");fn=S("bp-detail-model-text","当前模型：默认模型");let E=S("bp-detail-model-row");ro=document.createElement("select"),ro.className="bp-input bp-model-select",ro.setAttribute("aria-label","切换节点模型"),ko=document.createElement("select"),ko.className="bp-input bp-variant-select",ko.setAttribute("aria-label","切换思考强度"),E.append(ro,ko),i.append(fn,E);let T=S("bp-detail-model bp-detail-agent");En=S("bp-detail-model-text",`当前类型：${ao}`);let f=S("bp-detail-model-row");Oo=document.createElement("select"),Oo.className="bp-input bp-model-select",Oo.setAttribute("aria-label","切换节点类型（OpenCode agent）"),f.append(Oo),T.append(En,f);let s=S("bp-detail-actions");yr=D("运行","bp-btn bp-btn-primary bp-sm"),Tn=D("停止","bp-btn bp-sm"),sn=D("编辑","bp-btn bp-sm"),kr=D("删除节点","bp-btn bp-btn-danger bp-sm"),s.append(yr,Tn,sn,kr),nc=S("bp-detail-edit"),nc.hidden=!0,ho=document.createElement("input"),ho.type="text",ho.className="bp-input",ho.maxLength=120,ho.autocomplete="off",ho.setAttribute("aria-label","节点名称"),eo=document.createElement("textarea"),eo.className="bp-textarea",eo.rows=3,eo.setAttribute("aria-label","任务描述"),Bo=S("bp-detail-edit-error"),Bo.hidden=!0;let R=S("bp-detail-actions");xn=D("保存","bp-btn bp-btn-primary bp-sm"),Sn=D("取消","bp-btn bp-sm"),R.append(xn,Sn),nc.append(Qo("名称",ho),Qo("任务描述",eo),Bo,R),ar=S("bp-delete-confirm"),ar.hidden=!0;let g=document.createElement("label");g.className="bp-check",sr=document.createElement("input"),sr.type="checkbox",g.append(sr,l("","同时删除 OpenCode 会话")),ar.append(g,S("bp-delete-confirm-hint","节点会进入回收站，可在回收站恢复。")),t.append(a,zp,an,rc,ac,nc,i,T,s,ar),uo=S("bp-pending"),uo.hidden=!0,Uo=S("bp-messages"),io=S("bp-liveout"),io.hidden=!0;let d=S("bp-liveout-head");Yp=l("bp-liveout-title","实时输出"),d.append(Yp),Ho=S("bp-liveout-tools"),Ho.hidden=!0,yo=document.createElement("details"),yo.className="bp-liveout-reason",yo.hidden=!0;let L=document.createElement("summary");L.textContent="思考过程",Ar=S("bp-liveout-reason-body"),yo.append(L,Ar),zo=S("bp-liveout-text"),io.append(d,Ho,yo,zo);let X=S("bp-composer");go=document.createElement("textarea"),go.className="bp-textarea",go.rows=2,go.placeholder="给这个节点发消息…（Ctrl+Enter 发送）",go.setAttribute("aria-label","发送给节点的消息"),On=D("发送","bp-btn bp-btn-primary"),X.append(go,On),No.append(t,uo,Uo,io,X),dp=S("bp-canvas-wrap"),xr=S("bp-canvas"),Wo=document.createElementNS("http://www.w3.org/2000/svg","svg"),Wo.setAttribute("class","bp-edges"),Wo.style.display="none",Ko=S("bp-nodes"),xr.append(Wo,Ko),pc=S("bp-empty"),pc.hidden=!0;let $=S("bp-empty-card"),po=D("新建独立节点","bp-btn bp-btn-primary");kn=S("bp-empty-title","画布还是空的"),An=S("bp-empty-sub","新建一个节点，把一句话交给一个 agent，让它开始工作。"),$.append(kn,An,po),pc.append($),dp.append(xr,pc),p.append(No,dp),wo=S("bp-modal-backdrop"),wo.hidden=!0;let Ro=S("bp-modal");Ro.setAttribute("role","dialog"),Ro.setAttribute("aria-modal","true"),qc=S("bp-modal-title","新建节点"),qc.id="bp-modal-title",Co=document.createElement("input"),Co.type="text",Co.className="bp-input",Co.placeholder="例如：调研登录流程",Co.maxLength=120,Co.autocomplete="off",or=document.createElement("textarea"),or.className="bp-textarea",or.rows=4,or.placeholder="节点启动时会把这个任务描述发给 agent…",xo=document.createElement("select"),xo.className="bp-input",xo.setAttribute("aria-label","项目目录"),xo.title="节点所属的项目目录（OpenCode 会话将在此目录打开）",rr=document.createElement("select"),rr.className="bp-input",K=document.createElement("select"),K.className="bp-input",K.setAttribute("aria-label","节点类型（OpenCode agent）"),Y=document.createElement("select"),Y.className="bp-input",Y.setAttribute("aria-label","模型"),Mo=document.createElement("select"),Mo.className="bp-input",Mo.setAttribute("aria-label","思考强度"),Mo.disabled=!0,Sr=S("bp-modal-error"),Sr.hidden=!0;let pr=S("bp-modal-actions");lp=D("取消","bp-btn"),Tc=D("创建","bp-btn bp-btn-primary"),pr.append(lp,Tc),Ro.append(qc,Qo("名称",Co),Qo("任务描述",or),Qo("项目目录",xo),Qo("父节点",rr),Qo("节点类型",K),Qo("模型",Y),Qo("思考强度",Mo),Sr,pr),wo.append(Ro),mo=S("bp-modal-backdrop"),mo.hidden=!0;let Yo=S("bp-modal bp-trash-modal");Yo.setAttribute("role","dialog"),Yo.setAttribute("aria-modal","true");let lo=S("bp-trash-head");lo.append(S("bp-modal-title","回收站")),_c=D("×","bp-icon-btn"),_c.title="关闭回收站",_c.setAttribute("aria-label","关闭回收站"),lo.append(_c),Xr=S("bp-trash-list");let qo=S("bp-trash-foot"),hr=S("bp-trash-foot-row"),Lo=document.createElement("label");Lo.className="bp-check",Wr=document.createElement("input"),Wr.type="checkbox",Lo.append(Wr,l("","同时删除 OpenCode 会话")),Rn=D("清空回收站","bp-btn bp-btn-danger bp-sm"),hr.append(Lo,Rn),qo.append(hr,S("bp-delete-confirm-hint","「彻底删除」和「清空回收站」会遵循这个勾选项；「恢复」不受影响。")),Yo.append(lo,Xr,qo),mo.append(Yo),Np.append(r,jo,p,wo,mo),La.replaceChildren(Np),Va(po)}function Va(o){Hp.addEventListener("click",ob),o.addEventListener("click",ob),Go.addEventListener("change",()=>{if(So=Go.value,Dp="",J)Rr(J)}),tn.addEventListener("click",()=>void vt("start-all")),bn.addEventListener("click",()=>void vt("stop-all")),cc.addEventListener("click",()=>sc()),yr.addEventListener("click",()=>{if(N)er(N,"run")}),bc.addEventListener("click",()=>{if(N)er(N,"run")}),Tn.addEventListener("click",()=>{if(N)er(N,"stop")}),sn.addEventListener("click",xi),xn.addEventListener("click",()=>void Pp()),Sn.addEventListener("click",wp),ho.addEventListener("keydown",(r)=>{if(r.key==="Enter")r.preventDefault(),Pp();else if(r.key==="Escape")r.preventDefault(),wp()}),eo.addEventListener("keydown",(r)=>{if(r.key==="Enter"&&(r.ctrlKey||r.metaKey))r.preventDefault(),Pp();else if(r.key==="Escape")r.preventDefault(),wp()}),kr.addEventListener("click",Ti),sr.addEventListener("change",()=>Ei()),Tr.addEventListener("click",Oi),_c.addEventListener("click",up),Rn.addEventListener("click",()=>void Ui()),mo.addEventListener("mousedown",(r)=>{if(r.target===mo)up()}),On.addEventListener("click",()=>void et()),go.addEventListener("keydown",(r)=>{if(r.key==="Enter"&&(r.ctrlKey||r.metaKey))r.preventDefault(),et()}),Ko.addEventListener("click",(r)=>{let c=r.target;if(!c)return;let p=c.closest("[data-node-id]")?.dataset.nodeId;if(!p)return;let t=c.closest("[data-action]");if(t){let a=t.dataset.action;if(a==="run")er(p,"run");else if(a==="stop")er(p,"stop");return}Zp(p)}),Ko.addEventListener("keydown",(r)=>{if(r.key!=="Enter"&&r.key!==" ")return;let c=r.target;if(!c||c.closest("[data-action]"))return;let p=c.closest("[data-node-id]")?.dataset.nodeId;if(!p)return;r.preventDefault(),Zp(p)}),xr.addEventListener("click",(r)=>{if(r.target===xr||r.target===Ko)sc()}),ro.addEventListener("change",()=>{Tb(""),jt()}),ko.addEventListener("change",()=>void jt()),Oo.addEventListener("change",()=>void va()),Y.addEventListener("change",()=>Eb()),lp.addEventListener("click",vc),Tc.addEventListener("click",()=>void Lp()),wo.addEventListener("mousedown",(r)=>{if(r.target===wo)vc()}),Co.addEventListener("keydown",(r)=>{if(r.key==="Enter")r.preventDefault(),Lp()}),or.addEventListener("keydown",(r)=>{if(r.key==="Enter"&&(r.ctrlKey||r.metaKey))r.preventDefault(),Lp()}),document.addEventListener("keydown",(r)=>{if(r.key==="Escape"&&!wo.hidden)r.preventDefault(),vc();else if(r.key==="Escape"&&!mo.hidden)r.preventDefault(),up()})}function Jp(){let o=cn??nn?.text??null,r=cn?"error":nn?.kind??"error";if(!o){jo.hidden=!0,jo.textContent="",delete jo.dataset.kind;return}jo.hidden=!1,jo.textContent=o,jo.dataset.kind=r}function ic(o){if(cn===o)return;cn=o,Jp()}function u(o,r="error",c=6000){nn={text:o,kind:r},Jp(),window.clearTimeout(Zt),Zt=window.setTimeout(()=>{nn=null,Jp()},c)}async function fo(){if(!ec||gp)return;gp=!0;try{let o;try{o=await v("GET","/state")}catch(r){ic(`服务不可用：${e(r)}`);return}if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.nodes))ic(null),Rr({nodes:o.json.nodes,liveCount:typeof o.json.liveCount==="number"?o.json.liveCount:0,...typeof o.json.trashCount==="number"?{trashCount:o.json.trashCount}:{}});else{let r=o.json??{};if(ic(`读取状态失败：${oo(r,o.status)}`),Array.isArray(r.nodes))Rr({nodes:r.nodes,liveCount:typeof r.liveCount==="number"?r.liveCount:0,...typeof(o.json??{}).trashCount==="number"?{trashCount:o.json.trashCount}:{}})}if(N){await Un(N);let r=J?.nodes.find((c)=>c.id===N);if(r&&(r.pendingCount??0)>0)await oi(N);else ea()}ab(!0)}finally{gp=!1}}function Rr(o){if(J=o,mp.textContent=String(o.liveCount),oc.dataset.live=o.liveCount>0?"true":"false",jc.dataset.status=o.liveCount>0?"running":"idle",typeof o.trashCount==="number")jp=o.trashCount,gb();cb();let r=ya();if(N&&!o.nodes.some((n)=>n.id===N))sc();else if(N&&!r.some((n)=>n.id===N))sc();let c=r.length>0;if(pc.hidden=c,Ko.hidden=!c,Wo.style.display=c?"":"none",So)kn.textContent="该项目暂无节点",An.textContent="当前项目过滤后没有节点；切换到「全部项目」查看全部，或把新节点建到该项目。";else kn.textContent="画布还是空的",An.textContent="新建一个节点，把一句话交给一个 agent，让它开始工作。";Wa(r),$o(),Z()}function ya(){let o=J?.nodes??[];if(!So)return o;return o.filter((r)=>(r.directory??xc)===So)}function cb(){if(!Go)return;let o=Array.isArray(cr)?cr:[],r=JSON.stringify([o,so,So]),c=[{value:"",label:"全部项目"}];for(let n of o){let p=so!==null&&n.directory===so;c.push({value:n.directory,label:p?`${n.name}（当前）`:`${n.name} (${n.nodeCount})`,title:n.directory})}if(so&&!o.some((n)=>n.directory===so))c.push({value:so,label:`当前项目（${qp(so)}）`,title:so});if(r!==Dp){Dp=r,Go.replaceChildren();for(let n of c){let p=document.createElement("option");if(p.value=n.value,p.textContent=n.label,n.title)p.title=n.title;Go.append(p)}}if(So&&!c.some((n)=>n.value===So))So="";if(Go.value!==So)Go.value=So}function qp(o){let r=o.replace(/[\\/]+$/,"");if(!r)return o;let c=Math.max(r.lastIndexOf("\\"),r.lastIndexOf("/"));return(c>=0?r.slice(c+1):r)||r}function nb(o){let r=new Map(o.map((T)=>[T.id,T])),c=[...o].sort((T,f)=>T.createdAt-f.createdAt),n=new Map,p=(T,f)=>{let s=n.get(T.id);if(s!==void 0)return s;let R=0;if(T.parentId&&r.has(T.parentId)&&!f.has(T.id))f.add(T.id),R=1+p(r.get(T.parentId),f);return n.set(T.id,R),R},t=new Map,a=new Map,i=0,E=0;for(let T of c){let f=p(T,new Set),s=t.get(f)??0;t.set(f,s+1);let R=Zc+s*Pa,g=Zc+f*ua;a.set(T.id,{x:R,y:g,depth:f}),i=Math.max(i,R+Xp),E=Math.max(E,g+rb)}return{placed:a,width:i?i+Zc:0,height:E?E+Zc:0}}function Wa(o){let r=(Array.isArray(cr)?cr.length:0)>1,c=JSON.stringify([r,o.map((f)=>[f.id,f.title,f.prompt,f.parentId,f.status,f.pendingCount??0,f.waitingReason??null,f.agent??ao,f.error??null,f.directory??null])]);if(c===Jt)return;Jt=c;let{placed:n,width:p,height:t}=nb(o),a=Math.max(p,1),i=Math.max(t,1);xr.style.width=`${a}px`,xr.style.height=`${i}px`,Wo.setAttribute("width",String(a)),Wo.setAttribute("height",String(i)),Wo.setAttribute("viewBox",`0 0 ${a} ${i}`),Wo.replaceChildren();let E="http://www.w3.org/2000/svg",T=new Map(o.map((f)=>[f.id,f]));for(let f of o){if(!f.parentId)continue;let s=n.get(f.parentId),R=n.get(f.id);if(!s||!R)continue;let g=s.x+Xp/2,d=s.y+rb,L=R.x+Xp/2,X=R.y,$=d+(X-d)/2,po=document.createElementNS(E,"path");po.setAttribute("d",`M ${g} ${d} V ${$} H ${L} V ${X}`);let Ro=f.status==="running"||T.get(f.parentId)?.status==="running";po.setAttribute("class",Ro?"bp-edge bp-edge-live":"bp-edge"),Wo.append(po)}Ko.replaceChildren();for(let f of o){let s=n.get(f.id);if(!s)continue;Ko.append(ma(f,s.x,s.y,r))}}function ma(o,r,c,n){let p=S("bp-node");if(p.dataset.nodeId=o.id,p.dataset.status=o.status,p.style.left=`${r}px`,p.style.top=`${c}px`,p.tabIndex=0,o.id===N)p.classList.add("bp-selected");let t=S("bp-node-head"),a=l("bp-dot");a.dataset.status=o.status;let i=l("bp-node-title",o.title);i.title=o.title;let E=o.agent||ao,T=l("bp-agent-badge",`[${E}]`);if(T.title=`节点类型：${sb(E)}`,t.append(a,i,T),o.status==="waiting"){let $=l("bp-wait-badge",`待批准 ${o.pendingCount??0}`);$.title=o.waitingReason?`等待：${o.waitingReason}`:"等待批准或表单答复",t.append($)}let f=pb(o),s=S("bp-node-status",f);if(o.status==="error"&&o.error)s.title=o.error;if(n){let $=o.directory??xc,po=l("bp-proj-badge",qp($));po.title=`项目：${$}`,s.append(po)}let R=o.prompt.replace(/\s+/g," ").trim(),g=S("bp-node-prompt",R||"（无任务描述）");g.title=o.prompt.trim();let d=S("bp-node-actions"),L=D(o.status==="error"?"重试":"运行","bp-mini bp-mini-run");L.dataset.action="run";let X=D("停止","bp-mini bp-mini-stop");return X.dataset.action="stop",d.append(L,X),p.append(t,s,g,d),p}function pb(o){if(o.status==="waiting"){let r=o.pendingCount??0,c=o.waitingReason?` · ${o.waitingReason}`:"";return`${Yt.waiting}${r>0?` (${r})`:""}${c}`}return Yt[o.status]??o.status}function Z(){let o=new Map((J?.nodes??[]).map((s)=>[s.id,s]));for(let s of Ko.querySelectorAll(".bp-node")){let R=s.dataset.nodeId??"",g=o.get(R),d=g?.status==="running",L=g?.status==="waiting",X=s.querySelector('[data-action="run"]'),$=s.querySelector('[data-action="stop"]');if(X)X.textContent=g?.status==="error"?"重试":"运行",X.disabled=d||G.has(`run:${R}`),X.title=L?lt:g?.status==="error"&&g.error?g.error:"";if($)$.disabled=!d||G.has(`stop:${R}`)}let r=N?o.get(N):void 0,c=r?.status==="running",n=r?.status==="waiting",p=r?Io===r.id:!1,t=r?G.has(`edit:${r.id}`):!1;yr.textContent=r?.status==="error"?"重试":"运行",yr.disabled=!r||c||G.has(`run:${N}`),yr.title=n?lt:r?.status==="error"?"清除失败状态并重新发送节点任务":"",bc.disabled=!r||G.has(`run:${N??""}`),Tn.disabled=!r||!c||G.has(`stop:${N}`),sn.disabled=!r||p||t,kr.disabled=!r||G.has(`del:${N}`),xn.disabled=!p||t,Sn.disabled=t,On.disabled=!r||G.has("say");let a=r?G.has(`model:${r.id}`):!1,i=Array.isArray(co)&&co.length>0,E=mr(Hr(ro.value));ro.disabled=!r||a||!i,ko.disabled=!r||a||!E||E.variants.length===0;let T=r?G.has(`agent:${r.id}`):!1;Oo.disabled=!r||T||!Array.isArray(j)||j.length===0;let f=G.has("start-all")||G.has("stop-all");tn.disabled=f,bn.disabled=f}function _b(){for(let o of Ko.querySelectorAll(".bp-node"))o.classList.toggle("bp-selected",o.dataset.nodeId===N)}function Zp(o){if(N===o)return;Ur(),r_(),N=o,on="",rn=null,go.value="",vp(),o_(),No.hidden=!1,Uo.replaceChildren(S("bp-msg-empty","加载消息中…")),_b(),$o(),Z(),Un(o)}function sc(){if(N===null&&No.hidden)return;Ur(),r_(),N=null,on="",rn=null,go.value="",vp(),o_(),No.hidden=!0,Uo.replaceChildren(),_b(),Z()}function $o(){let o=J?.nodes.find((a)=>a.id===N);if(!o){if(!N)No.hidden=!0;return}No.hidden=!1,Bc.dataset.status=o.status,Vr.textContent=o.title,Vr.title=o.title,zp.textContent=pb(o);let r=o.directory??null;an.textContent=r?`项目：${r}`:"项目：默认目录（未记录）",an.title=r??"该节点创建时未记录目录（旧数据），按默认目录处理";let c=o.status==="error";if(rc.hidden=!c,c)Kp.textContent=o.error||"节点执行失败";let n=o.prompt.trim();ac.textContent=n||"（无任务描述）",ac.classList.toggle("bp-placeholder",!n);let p=Io===o.id;if(!p&&Io!==null)r_();if(Vr.hidden=p,ac.hidden=p,nc.hidden=!p,p)tc();if(Po&&Po.nodeId!==o.id)Ur();let t=hb(o.id);if(kr.textContent=t?"再点一次确认删除":"删除节点",ar.hidden=!t,Po!==null&&!t)Ur();if(Za(o),qa(o),Rb(o)){if(Or!==o.id)o_()}else{let a=Qc==="running"||Qc==="waiting";if(Er||Or===o.id){if(Ub(),a)Un(o.id)}}Qc=o.status,Z()}function Fp(o){return JSON.stringify([o.providerID,o.id])}function mr(o){if(!o||!Array.isArray(co))return null;return co.find((r)=>r.providerID===o.providerID&&r.id===o.id)??null}function tb(o){return`${o.providerID} / ${o.name||o.id}`}function Ha(o){if(!o)return"默认模型";let r=mr(o),c=r?r.name||r.id:o.id;return o.variant?`${c} · ${o.variant}`:c}function Hr(o){if(!o)return null;try{let r=JSON.parse(o);if(Array.isArray(r)&&typeof r[0]==="string"&&typeof r[1]==="string")return{providerID:r[0],id:r[1]}}catch{}return null}async function bb(o=!1){if(Mp)return;if(yp&&!o)return;Mp=!0;try{let r=await v("GET","/models");if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.models))co=r.json.models,yp=!0,ir=null;else co=null,ir=oo(r.json??{},r.status)}catch(r){co=null,ir=e(r)}finally{if(Mp=!1,!wo.hidden)fb();if(!No.hidden)$o()}}async function ab(o=!1){if(Cp)return;if(!o&&cr!==null)return;Cp=!0;try{let r=await v("GET","/projects");if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.projects))cr=r.json.projects,hp=null;else hp=oo(r.json??{},r.status)}catch(r){hp=e(r)}finally{if(Cp=!1,cb(),!wo.hidden)ib(!0)}}function za(){let o=[];if(Array.isArray(cr)){for(let c of cr)if(!o.includes(c.directory))o.push(c.directory)}let r=so||xc;if(!o.includes(r))o.push(r);return o}function Ka(o){if(So&&o.includes(So))return So;let r=so||xc;if(o.includes(r))return r;return o[0]??r}function ib(o=!1){if(!xo)return;let r=xo.value,c=za();xo.replaceChildren();for(let p of c){let t=document.createElement("option");t.value=p,t.textContent=`${qp(p)} — ${p}`,t.title=p,xo.append(t)}let n=o&&r&&c.includes(r)?r:Ka(c);if(xo.value=n,xo.value!==n)xo.value=c[0]??""}function fb(){if(!Y)return;let o=Y.value;Y.replaceChildren();let r=document.createElement("option");if(r.value="",Array.isArray(co)){r.textContent="默认（跟随 OpenCode）",Y.disabled=!1,Y.append(r);for(let c of co){let n=document.createElement("option");n.value=Fp(c),n.textContent=tb(c),n.title=`${c.providerID}/${c.id}`,Y.append(n)}if(Y.value=o,Y.value!==o)Y.value=""}else if(ir!==null)r.textContent="模型列表加载失败（将使用默认模型）",Y.disabled=!0,Y.append(r),Y.value="";else r.textContent="加载模型列表中…",Y.disabled=!0,Y.append(r),Y.value="";Eb()}function Eb(){if(!Mo)return;let o=Hr(Y.value),r=mr(o),c=r&&Array.isArray(r.variants)?r.variants:[];Mo.replaceChildren();let n=document.createElement("option");n.value="",n.textContent="默认",Mo.append(n);for(let p of c){let t=document.createElement("option");t.value=p.id,t.textContent=p.id,Mo.append(t)}Mo.value="",Mo.disabled=!o||!r||c.length===0}function Ya(){Y.value="",fb()}function la(){let o=Hr(Y.value);if(!o)return null;let r=Mo.value||void 0;return r?{...o,variant:r}:o}function Ja(o){return JSON.stringify([o.id,o.model??null,Array.isArray(co)?co.map((r)=>[r.providerID,r.id,r.name,r.variants.map((c)=>c.id).join("|")]):null,ir])}function Tb(o){let r=mr(Hr(ro.value)),c=r&&Array.isArray(r.variants)?r.variants:[];ko.replaceChildren();let n=document.createElement("option");n.value="",n.textContent="默认",ko.append(n);for(let p of c){let t=document.createElement("option");t.value=p.id,t.textContent=p.id,ko.append(t)}if(o&&!c.some((p)=>p.id===o)){let p=document.createElement("option");p.value=o,p.textContent=o,ko.append(p)}ko.value=o}function Za(o){let r=o.model??null;if(fn.textContent=`当前模型：${Ha(r)}`,fn.title=r?`${r.providerID}/${r.id}${r.variant?" · "+r.variant:""}`:"跟随 OpenCode 默认模型",G.has(`model:${o.id}`))return;let c=Ja(o),n=r?Fp(r):"",p=r?.variant??"";if(c!==Ft){Ft=c,ro.replaceChildren();let E=document.createElement("option");if(E.value="",E.textContent=Array.isArray(co)?"默认模型":ir!==null?"模型列表加载失败":"默认模型（加载中…）",ro.append(E),Array.isArray(co))for(let T of co){let f=document.createElement("option");f.value=Fp(T),f.textContent=tb(T),f.title=`${T.providerID}/${T.id}`,ro.append(f)}if(r&&!mr(r)){let T=document.createElement("option");T.value=n,T.textContent=`${r.providerID} / ${r.id}`,ro.append(T)}if(ro.value=n,ro.value!==n)ro.value="";Tb(p)}let t=G.has(`model:${o.id}`),a=mr(Hr(ro.value)),i=a&&Array.isArray(a.variants)?a.variants:[];ro.disabled=!Array.isArray(co)||co.length===0||t,ko.disabled=t||!a||i.length===0}function Fa(){let o=Hr(ro.value);if(!o)return null;let r=ko.value||void 0;return r?{...o,variant:r}:o}async function jt(){let o=N;if(!o)return;let r=`model:${o}`;if(G.has(r))return;if(!Array.isArray(co)){u("模型列表尚未加载，无法切换模型","error"),$o();return}let c=Fa();G.add(r),Z();try{let n=await v("POST",`/nodes/${encodeURIComponent(o)}/model`,{model:c});if(n.status>=200&&n.status<300){let p=n.json?.node;if(p&&p.id===o&&J){let t=J.nodes.map((a)=>a.id===o?{...a,model:p.model??null}:a);Rr({nodes:t,liveCount:J.liveCount})}fo()}else u(`切换模型失败：${oo(n.json??{},n.status)}`,"error")}catch(n){u(`切换模型失败：${e(n)}`,"error")}finally{G.delete(r),$o(),Z()}}function sb(o){let r=Array.isArray(j)?j.find((c)=>c.id===o):null;if(r&&r.name&&r.name!==o)return`${r.name} (${o})`;return o}function xb(o){return o.name&&o.name!==o.id?`${o.name} (${o.id})`:o.id}async function Sb(o=!1){if(Ip)return;if(Wp&&!o)return;Ip=!0;try{let r=await v("GET","/agents");if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.agents))j=r.json.agents,Wp=!0,fr=null;else j=null,fr=oo(r.json??{},r.status)}catch(r){j=null,fr=e(r)}finally{if(Ip=!1,!wo.hidden)Ob();if(!No.hidden)$o()}}function Ob(){if(!K)return;let o=K.value;if(K.replaceChildren(),Array.isArray(j)&&j.length>0){K.disabled=!1;for(let c of j){let n=document.createElement("option");n.value=c.id,n.textContent=xb(c),n.title=`节点类型（OpenCode agent）：${c.id}`,K.append(n)}let r=o||ao;if(K.value=r,K.value!==r){if(K.value=ao,K.value!==ao)K.value=j[0]?.id??""}}else if(fr!==null){let r=document.createElement("option");r.value=ao,r.textContent="agent 列表加载失败（将使用 build）",K.disabled=!0,K.append(r),K.value=ao}else{let r=document.createElement("option");r.value=ao,r.textContent="加载节点类型中…",K.disabled=!0,K.append(r),K.value=ao}}function Qa(){K.value=ao,Ob(),K.value=ao}function ja(){return K.value||ao}function Ba(o){return JSON.stringify([o.id,o.agent??ao,Array.isArray(j)?j.map((r)=>[r.id,r.name]):null,fr])}function qa(o){let r=o.agent||ao;if(En.textContent=`当前类型：${sb(r)}`,En.title=`节点类型（OpenCode agent）：${r}`,G.has(`agent:${o.id}`))return;let c=Ba(o);if(c!==Qt){if(Qt=c,Oo.replaceChildren(),Array.isArray(j))for(let p of j){let t=document.createElement("option");t.value=p.id,t.textContent=xb(p),t.title=`节点类型（OpenCode agent）：${p.id}`,Oo.append(t)}if(!Array.isArray(j)||!j.some((p)=>p.id===r)){let p=document.createElement("option");p.value=r,p.textContent=fr!==null&&!Array.isArray(j)?`${r}（类型列表加载失败）`:r,Oo.append(p)}}if(Oo.value!==r)Oo.value=r;let n=G.has(`agent:${o.id}`);Oo.disabled=n||!Array.isArray(j)||j.length===0}async function va(){let o=N;if(!o)return;let r=`agent:${o}`;if(G.has(r))return;if(!Array.isArray(j)){u("节点类型列表尚未加载，无法切换","error"),$o();return}let c=Oo.value;G.add(r),Z();try{let n=await v("POST",`/nodes/${encodeURIComponent(o)}/agent`,{agent:c});if(n.status>=200&&n.status<300){let p=n.json?.node;if(p&&p.id===o&&J){let t=J.nodes.map((a)=>a.id===o?{...a,agent:p.agent??c}:a);Rr({nodes:t,liveCount:J.liveCount})}fo()}else u(`切换节点类型失败：${oo(n.json??{},n.status)}`,"error")}catch(n){u(`切换节点类型失败：${e(n)}`,"error")}finally{G.delete(r),$o(),Z()}}function vp(){if(Vo=[],Bp=null,pn="",Ec.clear(),uo)uo.replaceChildren(),uo.hidden=!0}function ea(){if(Vo.length===0&&pn===""&&Bp===null)return;vp()}async function oi(o){let r;try{r=await v("GET",`/nodes/${encodeURIComponent(o)}/pending`)}catch(c){ic(`服务不可用：${e(c)}`);return}if(N!==o)return;if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.pending))Vo=r.json.pending,Bp=o,kb();else if(r.status!==404)u(`读取待办失败：${oo(r.json??{},r.status)}`,"error")}function kb(){let o=JSON.stringify(Vo);if(o===pn)return;if(pn=o,uo.replaceChildren(),uo.hidden=Vo.length===0,Vo.length===0)return;uo.append(S("bp-pending-title",`待处理（${Vo.length}）`));for(let r of Vo)uo.append(r.kind==="permission"?ri(r):_i(r))}function ri(o){let r=S("bp-pending-card");r.dataset.pendingKind="permission",r.dataset.pendingId=o.id;let c=S("bp-pending-head");if(c.append(l("bp-pending-kind","权限请求"),l("bp-pending-action",o.action||"unknown")),r.append(c),o.message)r.append(S("bp-pending-msg",o.message));let n=Array.isArray(o.resources)?o.resources:[];if(n.length>0){let E=S("bp-pending-resources");for(let T of n)E.append(S("bp-pending-resource",String(T)));r.append(E)}let p=S("bp-pending-actions"),t=D("批准 (once)","bp-btn bp-btn-primary bp-sm");t.addEventListener("click",()=>void fc(o,{decision:"once"}));let a=D("总是允许 (always)","bp-btn bp-sm");a.addEventListener("click",()=>void fc(o,{decision:"always"}));let i=D("拒绝 (reject)","bp-btn bp-btn-danger bp-sm");return i.addEventListener("click",()=>void fc(o,{decision:"reject"})),p.append(t,a,i),r.append(p),r}function Bt(o){if(o===void 0||o===null)return"";if(Array.isArray(o))return o.map(String).join(",");return String(o)}function ep(o,r){if(o.hidden)return!1;if(!Array.isArray(o.when)||o.when.length===0)return!0;for(let c of o.when){if(!c||typeof c.key!=="string")continue;let n=Bt(r[c.key])===Bt(c.value);if(c.op==="eq"&&!n)return!1;if(c.op==="neq"&&n)return!1}return!0}function Ab(o){let r={};for(let c of o)r[c.field.key]=c.read();return r}function ci(o,r){if(o.type==="boolean")return r.checked;if(o.type==="multiselect")return Array.from(r.selectedOptions).map((n)=>n.value);return r.value}function ni(o,r,c,n){let p=S("bp-form-field");p.dataset.fieldKey=r.key;let t=r.title||r.key,a=c[r.key]!==void 0?c[r.key]:r.default;if(r.type==="external"){if(p.append(S("bp-form-label",`${t}（外部内容，无需填写）`)),r.description)p.append(S("bp-form-desc",r.description));if(typeof r.url==="string"&&r.url){let f=document.createElement("a");f.href=r.url,f.target="_blank",f.rel="noreferrer",f.textContent=r.url,f.className="bp-form-link",p.append(f)}return null}let i;if(r.type==="boolean"){let f=document.createElement("label");f.className="bp-form-check";let s=document.createElement("input");if(s.type="checkbox",s.checked=a===!0,f.append(s,l("",t)),p.append(f),r.description)p.append(S("bp-form-desc",r.description));i=s}else{let f=document.createElement("label");if(f.className="bp-form-label",f.textContent=`${t}${r.required?" *":""}`,p.append(f),r.type==="string"&&Array.isArray(r.options)&&r.options.length>0){let s=document.createElement("select");s.className="bp-input";let R=document.createElement("option");R.value="",R.textContent=r.required?"请选择…":"（不填写）",s.append(R);for(let d of r.options){let L=document.createElement("option");if(L.value=String(d.value),L.textContent=d.label||d.value,d.description)L.title=d.description;s.append(L)}let g=typeof a==="string"?a:"";if(s.value=g,s.value!==g)s.value="";i=s}else if(r.type==="multiselect"){let s=document.createElement("select");s.className="bp-input",s.multiple=!0;let R=Array.isArray(r.options)?r.options:[];s.size=Math.min(Math.max(R.length,2),5);let g=new Set(Array.isArray(a)?a.map(String):[]);for(let d of R){let L=document.createElement("option");if(L.value=String(d.value),L.textContent=d.label||d.value,d.description)L.title=d.description;L.selected=g.has(String(d.value)),s.append(L)}i=s}else if(r.type==="number"||r.type==="integer"){let s=document.createElement("input");if(s.type="number",s.className="bp-input",s.step=r.type==="integer"?"1":"any",typeof r.minimum==="number")s.min=String(r.minimum);if(typeof r.maximum==="number")s.max=String(r.maximum);s.value=typeof a==="number"||typeof a==="string"?String(a):"",i=s}else{let s=document.createElement("input");if(s.type=r.format==="email"?"email":r.format==="uri"?"url":r.format==="date"?"date":r.format==="date-time"?"datetime-local":"text",s.className="bp-input",r.placeholder)s.placeholder=r.placeholder;if(typeof r.minLength==="number")s.minLength=r.minLength;if(typeof r.maxLength==="number")s.maxLength=r.maxLength;s.value=typeof a==="string"?a:"",i=s}if(p.append(i),r.description)p.append(S("bp-form-desc",r.description))}let E;E={field:r,wrap:p,read:()=>ci(r,i)};let T=()=>{let f=Ec.get(o)??{};f[r.key]=E.read(),Ec.set(o,f);let s={};for(let R of n)s[R.field.key]=R.read();s[r.key]=E.read();for(let R of n)R.wrap.hidden=!ep(R.field,s)};return i.addEventListener("input",T),i.addEventListener("change",T),n.push(E),E}function pi(o){let r={},c=Ab(o);for(let n of o){let p=n.field;if(!ep(p,c))continue;let t=p.title||p.key,a=c[p.key];if(p.type==="string"){let i=typeof a==="string"?a:a===void 0||a===null?"":String(a);if(i===""){if(p.required)return{answer:r,error:`请填写「${t}」`};continue}r[p.key]=i}else if(p.type==="number"||p.type==="integer"){let i=typeof a==="string"?a.trim():a===void 0||a===null?"":String(a);if(i===""){if(p.required)return{answer:r,error:`请填写「${t}」`};continue}let E=Number(i);if(!Number.isFinite(E))return{answer:r,error:`「${t}」必须是数字`};if(p.type==="integer"&&!Number.isInteger(E))return{answer:r,error:`「${t}」必须是整数`};r[p.key]=E}else if(p.type==="boolean")r[p.key]=a===!0;else if(p.type==="multiselect"){let i=Array.isArray(a)?a.map(String):[];if(i.length===0){if(p.required)return{answer:r,error:`请至少选择一项「${t}」`};continue}r[p.key]=i}else if(typeof a==="string"&&a!=="")r[p.key]=a;else if(p.required)return{answer:r,error:`请填写「${t}」`}}return{answer:r}}function _i(o){let r=o.form??{id:o.id,title:o.title??"",fields:[]},c=r.title||o.title||o.id,n=S("bp-pending-card");n.dataset.pendingKind="form",n.dataset.pendingId=o.id;let p=S("bp-pending-head");p.append(l("bp-pending-kind","表单"),l("bp-pending-action",c)),n.append(p);let t=Ec.get(o.id)??{},a=[],i=S("bp-form-fields"),E=Array.isArray(r.fields)?r.fields:[];for(let g of E){if(!g||typeof g.key!=="string"||g.hidden)continue;let d=ni(o.id,g,t,a);if(d)i.append(d.wrap)}if(a.length===0)i.append(S("bp-form-desc","这个表单没有可填写的字段，可直接提交。"));let T=Ab(a);for(let g of a)g.wrap.hidden=!ep(g.field,T);n.append(i);let f=S("bp-pending-actions"),s=D("提交","bp-btn bp-btn-primary bp-sm");s.addEventListener("click",()=>{let g=pi(a);if(g.error){u(`表单「${c}」：${g.error}`,"error");return}fc(o,{body:{answer:g.answer}})});let R=D("取消表单","bp-btn bp-sm");return R.addEventListener("click",()=>void fc(o,{cancel:!0})),f.append(s,R),n.append(f),n}function ti(o,r){for(let c of uo.querySelectorAll(".bp-pending-card"))if(c.dataset.pendingKind===o&&c.dataset.pendingId===r)return c;return null}function qt(o,r,c){let n=ti(o,r);if(!n)return;for(let p of n.querySelectorAll("button, input, select"))p.disabled=c;n.classList.toggle("bp-pending-busy",c)}async function fc(o,r){let c=N;if(!c)return;let n=`reply:${o.kind}:${o.id}`;if(G.has(n))return;G.add(n),qt(o.kind,o.id,!0);let p={kind:o.kind,id:o.id,...r};try{let t=await v("POST",`/nodes/${encodeURIComponent(c)}/reply`,p);if(t.status>=200&&t.status<300){if(N===c){if(Vo=Vo.filter((i)=>!(i.kind===o.kind&&i.id===o.id)),Ec.delete(o.id),kb(),J?.nodes.find((i)=>i.id===c))$o()}fo()}else u(`提交失败：${oo(t.json??{},t.status)}`,"error")}catch(t){u(`提交失败：${e(t)}`,"error")}finally{G.delete(n),qt(o.kind,o.id,!1),Z()}}function Rb(o){return o.status==="running"||o.status==="waiting"||(o.pendingCount??0)>0}function o_(){if(Er=null,Or=null,_n="",Qc=null,io)io.hidden=!0,io.scrollTop=0;if(Ho)Ho.replaceChildren();if(zo)zo.textContent="",zo.classList.remove("bp-placeholder-text");if(Ar)Ar.textContent="";if(yo)yo.hidden=!0}function Ub(){if(Er=null,Or=null,_n="",io)io.hidden=!0;if(Ho)Ho.replaceChildren();if(zo)zo.textContent="",zo.classList.remove("bp-placeholder-text");if(Ar)Ar.textContent="";if(yo)yo.hidden=!0}async function bi(){if(!ec||Gp)return;let o=N;if(!o)return;let r=J?.nodes.find((c)=>c.id===o);if(!r||!Rb(r)){if(Er||Or)Ub();return}Gp=!0;try{let c;try{c=await v("GET",`/nodes/${encodeURIComponent(o)}/live`)}catch{return}if(N!==o)return;if(c.status>=200&&c.status<300&&c.json&&typeof c.json==="object"){if(Er=c.json,Or=o,ai(),Er.status==="idle"&&r.status!=="idle")fo()}}finally{Gp=!1}}function ai(){let o=Er,r=Or;if(!o||!r||N!==r)return;let c=o.current??{text:"",reasoning:"",tools:[]},n=Array.isArray(c.tools)?c.tools:[],p=typeof c.text==="string"?c.text:"",t=typeof c.reasoning==="string"?c.reasoning:"",a=typeof o.status==="string"?o.status:"";io.hidden=!1,Yp.textContent=a==="waiting"?"实时输出（等待批准/答复）":"实时输出";let i=JSON.stringify([r,a,p,t,n.map((f)=>[f.name,f.state,f.detail??""])]);if(i===_n)return;let E=io.scrollHeight-io.scrollTop-io.clientHeight<48;_n=i,Ho.hidden=n.length===0,Ho.replaceChildren();for(let f of n){let s=S("bp-liveout-tool");s.dataset.state=f.state;let R=f.name||"tool";s.textContent=`[tool] ${R} ${f.state}${f.detail?" · "+f.detail:""}`,s.title=s.textContent,Ho.append(s)}yo.hidden=t==="",Ar.textContent=t;let T=!p&&n.length===0&&!t;if(zo.textContent=T?"等待模型输出…":p,zo.classList.toggle("bp-placeholder-text",T),E)io.scrollTop=io.scrollHeight}async function Un(o){let r;try{r=await v("GET",`/nodes/${encodeURIComponent(o)}/messages`)}catch(c){ic(`服务不可用：${e(c)}`);return}if(N!==o)return;if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.messages))ii(o,r.json.messages);else if(r.status!==404)u(`读取消息失败：${oo(r.json??{},r.status)}`,"error")}function ii(o,r){let c=JSON.stringify(r),n=rn===o;if(n&&c===on)return;let p=!n||Uo.scrollHeight-Uo.scrollTop-Uo.clientHeight<48;if(on=c,rn=o,Uo.replaceChildren(),r.length===0){Uo.append(S("bp-msg-empty","还没有消息。点击「运行」让节点开始工作，或在下方发送消息。"));return}for(let t of r)Uo.append(fi(t));if(p)Uo.scrollTop=Uo.scrollHeight}function fi(o){let r=o.role==="user"||o.role==="assistant"?o.role:"other",c=S(`bp-msg bp-msg-${r}`),n=S("bp-bubble"),p=typeof o.text==="string"?o.text:"",t=Array.isArray(o.tools)?o.tools:[];if(p)n.append(S("bp-msg-text",p));for(let a of t)n.append(S("bp-tool",`[tool] ${a}`));if(!p&&t.length===0)n.append(S("bp-tool","…"));return c.append(n),c}async function er(o,r){let c=`${r}:${o}`;if(G.has(c))return;G.add(c),Z();let n=J?.nodes.find((i)=>i.id===o),p=r==="run"&&n?.status==="error",t=r==="stop"?"stop":p?"retry":"start",a=r==="stop"?"停止":p?"重试":"启动";try{let i=await v("POST",`/nodes/${encodeURIComponent(o)}/${t}`);if(!(i.status>=200&&i.status<300))u(`${a}失败：${oo(i.json??{},i.status)}`,"error")}catch(i){u(`${a}失败：${e(i)}`,"error")}finally{G.delete(c),Z(),fo()}}async function vt(o){if(G.has("start-all")||G.has("stop-all"))return;G.add(o),Z();let r=o==="start-all"?"全部启动":"全部停止";try{let c=await v("POST",`/${o}`);if(c.status>=200&&c.status<300){let p=((c.json??{}).results??[]).filter((t)=>!t.ok);if(p.length>0){let t=p[0],a=`${t.title??t.id}：${t.error??"失败"}${t.detail?" — "+t.detail:""}`;u(`${r}：${p.length} 个节点失败（${a}）`,"warn",8000)}}else u(`${r}失败：${oo(c.json??{},c.status)}`,"error")}catch(c){u(`${r}失败：${e(c)}`,"error")}finally{G.delete(o),Z(),fo()}}async function et(){let o=N;if(!o)return;let r=go.value.trim();if(!r){go.focus();return}if(G.has("say"))return;G.add("say"),Z();try{let c=await v("POST",`/nodes/${encodeURIComponent(o)}/say`,{text:r});if(c.status>=200&&c.status<300){if(N===o)go.value="";await Un(o),fo()}else u(`发送失败：${oo(c.json??{},c.status)}`,"error")}catch(c){u(`发送失败：${e(c)}`,"error")}finally{G.delete("say"),Z()}}function Ur(){if(Po===null)return;Po=null,window.clearTimeout(Vp),kr.textContent="删除节点",ar.hidden=!0,sr.checked=!1}function hb(o){return Po!==null&&Po.nodeId===o&&Date.now()<Po.expireAt}function Cb(){window.clearTimeout(Vp),Vp=window.setTimeout(()=>{let o=Po;if(!o||Date.now()<o.expireAt)return;Ur()},Qp+50)}function Ei(){if(!Po)return;Po.expireAt=Date.now()+Qp,Cb()}function Ti(){let o=N;if(!o)return;if(hb(o)){let r=sr.checked;Ur(),si(o,r);return}Po={nodeId:o,expireAt:Date.now()+Qp},Cb(),sr.checked=!1,ar.hidden=!1,kr.textContent="再点一次确认删除"}async function si(o,r){let c=`del:${o}`;if(G.has(c))return;G.add(c),Z();try{let n=await v("DELETE",`/nodes/${encodeURIComponent(o)}`,{deleteSession:r});if(n.status>=200&&n.status<300){let p=n.json??{};if(typeof p.sessionDeleteError==="string"&&p.sessionDeleteError)u(`节点已移入回收站，但删除 OpenCode 会话失败：${p.sessionDeleteError}`,"warn",8000);if(N===o)sc();if(fo(),!mo.hidden)Sc()}else u(`删除失败：${oo(n.json??{},n.status)}`,"error")}catch(n){u(`删除失败：${e(n)}`,"error")}finally{G.delete(c),Z()}}function r_(){if(Io=null,Do=null,Bo)Bo.hidden=!0,Bo.textContent=""}function tc(){if(!Bo)return;Bo.hidden=!Do,Bo.textContent=Do??""}function xi(){let o=N;if(!o)return;let r=J?.nodes.find((c)=>c.id===o);if(!r)return;Ur(),Io=o,Do=null,ho.value=r.title,eo.value=r.prompt,$o(),Z(),ho.focus()}function wp(){if(Io===null)return;Io=null,Do=null,$o(),Z()}async function Pp(){let o=Io;if(!o)return;let r=`edit:${o}`;if(G.has(r))return;let c=ho.value.trim();if(!c){Do="节点名称不能为空",tc(),Z(),ho.focus();return}G.add(r),Do=null,tc(),Z();try{let n=await v("PATCH",`/nodes/${encodeURIComponent(o)}`,{title:c,prompt:eo.value.trim()}),p=n.json?.node;if(n.status>=200&&n.status<300&&p&&p.id===o){if(Io===o)Io=null,Do=null;if(J){let t=J.nodes.map((a)=>a.id===o?{...a,title:p.title,prompt:p.prompt}:a);Rr({...J,nodes:t})}fo()}else if(Io===o)Do=`保存失败：${oo(n.json??{},n.status)}`,tc()}catch(n){if(Io===o)Do=`保存失败：${e(n)}`,tc()}finally{G.delete(r),Z()}}function gb(){if(!Tr)return;Tr.textContent=`回收站 (${jp})`,Tr.title="打开回收站"}function Si(o){if(typeof o!=="number"||!Number.isFinite(o))return"";let r=new Date(o),c=(n)=>String(n).padStart(2,"0");return`${r.getFullYear()}-${c(r.getMonth()+1)}-${c(r.getDate())} ${c(r.getHours())}:${c(r.getMinutes())}:${c(r.getSeconds())}`}function Oi(){mo.hidden=!1,nr(),Sc()}function up(){mo.hidden=!0}async function Sc(){let o;try{o=await v("GET","/trash")}catch(r){u(`读取回收站失败：${e(r)}`,"error");return}if(!(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.items))){u(`读取回收站失败：${oo(o.json??{},o.status)}`,"error");return}Dr=o.json.items,jp=Dr.length,gb(),nr()}function nr(){if(!Xr)return;if(Xr.replaceChildren(),Dr.length===0)Xr.append(S("bp-trash-empty","回收站是空的"));else for(let o of Dr)Xr.append(ki(o));Rn.disabled=Ao||Dr.length===0,Wr.disabled=Ao}function ki(o){let r=S("bp-trash-item");r.dataset.trashId=o.id;let c=S("bp-trash-item-head"),n=l("bp-trash-item-title",o.title);n.title=o.title,c.append(n);let p=S("bp-trash-item-meta"),t=l("",`删除时间：${Si(o.deletedAt)}`);t.title=String(o.deletedAt);let a=l("",o.sessionId?"已绑定 OpenCode 会话":"未绑定会话");if(o.sessionId)a.title=o.sessionId;p.append(t,a);let i=S("bp-trash-item-actions"),E=D("恢复","bp-btn bp-btn-primary bp-sm");E.disabled=Ao,E.addEventListener("click",()=>void Ai(o.id));let T=D("彻底删除","bp-btn bp-btn-danger bp-sm");return T.disabled=Ao,T.addEventListener("click",()=>void Ri(o.id)),i.append(E,T),r.append(c,p,i),r}async function Ai(o){if(Ao)return;Ao=!0,nr();try{let r=await v("POST",`/trash/${encodeURIComponent(o)}/restore`);if(r.status>=200&&r.status<300)await Sc(),fo();else u(`恢复失败：${oo(r.json??{},r.status)}`,"error")}catch(r){u(`恢复失败：${e(r)}`,"error")}finally{Ao=!1,nr()}}async function Ri(o){if(Ao)return;let r=Wr.checked;Ao=!0,nr();try{let c=await v("DELETE",`/trash/${encodeURIComponent(o)}`,{deleteSession:r});if(c.status>=200&&c.status<300){let n=c.json??{};if(typeof n.sessionDeleteError==="string"&&n.sessionDeleteError)u(`节点已彻底删除，但删除 OpenCode 会话失败：${n.sessionDeleteError}`,"warn",8000);await Sc(),fo()}else u(`彻底删除失败：${oo(c.json??{},c.status)}`,"error")}catch(c){u(`彻底删除失败：${e(c)}`,"error")}finally{Ao=!1,nr()}}async function Ui(){if(Ao||Dr.length===0)return;let o=Wr.checked;Ao=!0,nr();try{let r=await v("POST","/trash/empty",{deleteSession:o});if(r.status>=200&&r.status<300){let c=r.json??{},n=Array.isArray(c.sessionDeleteErrors)?c.sessionDeleteErrors.length:0;if(n>0)u(`回收站已清空：移除 ${c.removed??0} 个节点，删除 ${c.sessionsDeleted??0} 个会话，${n} 个会话删除失败`,"warn",8000);await Sc(),fo()}else u(`清空回收站失败：${oo(r.json??{},r.status)}`,"error")}catch(r){u(`清空回收站失败：${e(r)}`,"error")}finally{Ao=!1,nr()}}function ob(){if(Mb(),Co.value="",or.value="",qc.textContent="新建节点",ib(),hi(),rr.value="",Ya(),Qa(),wo.hidden=!1,window.setTimeout(()=>Co.focus(),0),!yp||ir!==null)bb(!0);if(!Wp||fr!==null)Sb(!0)}function vc(){wo.hidden=!0}function Mb(){Sr.hidden=!0,Sr.textContent=""}function $p(o){Sr.hidden=!1,Sr.textContent=o}function hi(){let o=[...J?.nodes??[]].sort((n,p)=>n.createdAt-p.createdAt);rr.replaceChildren();let r=document.createElement("option");r.value="",r.textContent="无（独立节点）",rr.append(r);let{placed:c}=nb(o);for(let n of o){let p=document.createElement("option");p.value=n.id;let t=c.get(n.id)?.depth??0;p.textContent=`${"  ".repeat(t)}${t>0?"↳ ":""}${n.title}`,rr.append(p)}}async function Lp(){if(G.has("create"))return;let o=Co.value.trim();if(!o){$p("请填写节点名称"),Co.focus();return}Mb(),G.add("create"),Tc.disabled=!0;try{let r={title:o,prompt:or.value.trim(),parentId:rr.value||null,directory:xo.value||so||xc};r.agent=ja();let c=la();if(c)r.model=c;let n=await v("POST","/nodes",r),p=n.json&&n.json.node&&typeof n.json.node.id==="string"?n.json.node.id:null;if(n.status>=200&&n.status<300&&p){vc();let t=n.json.node,a=J?.nodes??[],i=a.some((E)=>E.id===p)?a:[...a,{...t,status:t.status??"idle"}];Rr({nodes:i,liveCount:J?.liveCount??0}),Zp(p),fo()}else $p(`创建失败：${oo(n.json??{},n.status)}`)}catch(r){$p(`创建失败：${e(r)}`)}finally{G.delete("create"),Tc.disabled=!1}}Xa();})();
