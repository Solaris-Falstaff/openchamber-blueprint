(()=>{var h="openchamber.sdk",C=1;var kt=`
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
`;function cp(o){let r=o.documentElement;if(r.hasAttribute("data-oc-scrollbar-activity"))return;r.setAttribute("data-oc-scrollbar-activity","");let c=new WeakMap;o.addEventListener("scroll",(t)=>{let n=t.target===o?r:t.target;if(!(n instanceof Element))return;if(!n.hasAttribute("data-oc-scrolling"))n.setAttribute("data-oc-scrolling","");let _=c.get(n);if(_!==void 0)clearTimeout(_);c.set(n,setTimeout(()=>{c.delete(n),n.removeAttribute("data-oc-scrolling")},1000))},{capture:!0,passive:!0})}var sb=`(${cp.toString()})(document);`;var At=128,Rt=65536;var Tc=128;var Sc=65536;var Jo=1024;var mr=1024;class O extends Error{code;constructor(o,r){super(r);this.name="HostRequestError",this.code=o}}var z=(o,r=1024)=>{if(!o.trim()||o.length>r)throw new O("HOST_REJECTED",`Identity must contain 1 to ${r} characters.`)};var tp=8000,np=192000,pp=120000;var Eb=(o)=>{let r=[],c=0,t=0;return{push:(n)=>{r.push(n),t+=n.length;while(t-c>o&&r.length>1){let _=r.shift();t-=_?.length??0,c=0}},pull:(n)=>{let _=0;while(_<n.length&&r.length>0){let i=r[0],f=Math.min(n.length-_,i.length-c);if(n.set(i.subarray(c,c+f),_),_+=f,c+=f,c>=i.length)r.shift(),t-=i.length,c=0}n.fill(0,_)},clear:()=>{r.length=0,c=0,t=0}}},_p=({isEnabled:o,envelope:r,nextId:c,send:t,postClose:n})=>{let _=null;return{open:async()=>{if(_)throw new O("HOST_REJECTED","The microphone is already open in this frame.");if(!o())throw new O("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let a=globalThis.AudioContext;if(!(a instanceof Function))throw new O("UNSUPPORTED","This frame has no Web Audio.");let E=new a;if(E.sampleRate<tp||E.sampleRate>np)throw E.close().catch(()=>{return}),new O("UNSUPPORTED",`Audio at ${E.sampleRate} Hz is not supported.`);let S=E.state==="suspended"?E.resume().catch(()=>{return}):void 0,R=Eb(Math.round(E.sampleRate/4)),g=E.createScriptProcessor(1024,1,1);g.onaudioprocess=(D)=>R.pull(D.outputBuffer.getChannelData(0));let P=E.createMediaStreamDestination();g.connect(P);let $=new Set,X={queue:R,endedListeners:$,release:()=>{g.onaudioprocess=null,g.disconnect(),R.clear();for(let D of P.stream.getTracks())D.stop();E.close().catch(()=>{return})}};_=X;try{let D=await t({...r,type:"microphone-open",id:c(),payload:{sampleRate:E.sampleRate}},pp);if(!D||!("opened"in D)||D.opened!==!0)throw new O("HOST_REJECTED","Host did not open the microphone.");if(await S,_!==X)throw new O("DISCONNECTED","The microphone closed while it was opening.")}catch(D){if(_===X)_=null;throw X.release(),n(),D}return{stream:P.stream,close:()=>{if(_!==X)return;_=null,X.release(),n()},onEnded:(D)=>{return $.add(D),()=>{$.delete(D)}}}},handleMessage:(a)=>{if(a.type==="microphone-audio"){_?.queue.push(a.payload.samples);return}let E=_;if(!E)return;_=null,E.release();for(let S of E.endedListeners)try{S(a.payload.reason)}catch(R){console.error(R)}},release:()=>{if(!_)return;n(),_.release(),_=null}}};var fp=/^[a-z][a-z0-9-]{0,39}$/;var bp=(o)=>Object(o)===o&&!Array.isArray(o),Ut=(o,r)=>Object.keys(o).every((c)=>r.includes(c)),ip=(o)=>String(o)===o&&o.length>=1&&o.length<=60,ap=(o)=>String(o)===o&&o.length>=1&&o.length<=80,sp=(o)=>{if(!Array.isArray(o)||o.length>4)return!1;let r=new Set;for(let c of o){if(!bp(c)||!fp.test(c.id)||!ip(c.label))return!1;if(c.disabled!==void 0&&c.disabled!==!0&&c.disabled!==!1)return!1;if(r.has(c.id))return!1;if(r.add(c.id),c.kind==="button"){if(!Ut(c,["kind","id","label","disabled"]))return!1;continue}if(c.kind!=="select"||!Ut(c,["kind","id","label","value","options","disabled"]))return!1;if(!ap(c.value)||!Array.isArray(c.options)||c.options.length<1||c.options.length>16)return!1;let t=new Set;for(let n of c.options){if(!bp(n)||!Ut(n,["value","label"])||!ap(n.value)||!ip(n.label)||t.has(n.value))return!1;t.add(n.value)}if(!t.has(c.value))return!1}return!0};var xc=60,Ep=(o)=>{if(o===null||o===void 0)return{ok:!0,summary:null};if(typeof o!=="string")return{ok:!1,message:`Status summary must be a string of 1 to ${xc} characters, or null.`};let r=o.trim();if(r.length===0)return{ok:!0,summary:null};if(r.length>xc)return{ok:!1,message:`Status summary must be at most ${xc} characters.`};return{ok:!0,summary:r}},Tp=(o,r,c,t)=>({setStatusSummary:(n)=>{let _=t();if(_===void 0)return c("UNSUPPORTED","This host does not support status summaries.");let i=Ep(n);if(!i.ok)return c("HOST_REJECTED",i.message);return o({channel:h,v:C,type:"status-summary",id:r(),payload:{summary:i.summary,scope:_}})}});var Sp=["{id}","{segment}","{segments+}"];var la=new Set(Sp);var xp=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var Qa=new Set(xp);var Oc=20000000,kc=256;var ht=(o)=>("bytes"in o)?o.bytes.byteLength:o.content.length,Op=(o,r)=>{if(o.path!==r.path||o.readOnly!==r.readOnly)return!1;if(o.encoding==="text"||r.encoding==="text")return o.encoding==="text"&&r.encoding==="text"&&o.content===r.content;if(o.bytes.byteLength!==r.bytes.byteLength)return!1;for(let c=0;c<o.bytes.byteLength;c+=1)if(o.bytes[c]!==r.bytes[c])return!1;return!0};var Ap=128,Rp=256,Up=86400000,kp=(o,r)=>String(o)===o&&o.length>0&&o.length<=r,Ct=(o)=>o!==null&&o!==void 0&&Object(o)===o&&kp(o.providerID,Ap)&&kp(o.modelID,Rp),Mb=(o)=>Boolean(o&&"model"in o&&(o.model===null||Ct(o.model))),hp=(o,r,c,t)=>({pickModel:async(n={})=>{if(!t())return c("UNSUPPORTED","This OpenChamber cannot show its model picker to extensions.");let _=n.current;if(_!==void 0&&!Ct(_))return c("HOST_REJECTED","current needs a providerID and a modelID.");let i=await o({channel:h,v:C,type:"pick-model",id:r(),payload:_?{current:{providerID:_.providerID,modelID:_.modelID}}:{}},Up);if(!Mb(i))return c("HOST_REJECTED","Host did not return a model choice.");return i.model}});var gt=120,Mt=500,dt=128,Cp=(o)=>Boolean(o&&"delivered"in o&&(o.delivered===!0||o.delivered===!1&&("reason"in o)&&o.reason==="extension-disabled")),gp=(o,r,c,t)=>({notify:async(n)=>{if(!t())return c("UNSUPPORTED","This host does not support extension notifications.");let _=n.title.trim();if(!_||_.length>gt)return c("HOST_REJECTED",`Notification title must contain 1 to ${gt} characters.`);let i={title:_};if(n.body!==void 0){let s=n.body.trim();if(!s||s.length>Mt)return c("HOST_REJECTED",`Notification body must contain 1 to ${Mt} characters.`);i.body=s}if(n.tag!==void 0){let s=n.tag.trim();if(!s||s.length>dt)return c("HOST_REJECTED",`Notification tag must contain 1 to ${dt} characters.`);i.tag=s}if(n.showWhenFocused!==void 0)i.showWhenFocused=n.showWhenFocused;let f=await o({channel:h,v:C,type:"notify",id:r(),payload:i});if(!Cp(f))return c("HOST_REJECTED","Host did not return a notification result.");return f}});var Mp=/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;var db=new Set(["prototype","constructor"]),Ac=(o)=>o!==null&&o!==void 0&&Object(o)!==o&&String(o)===o,It=(o)=>o===!0||o===!1,Ib=(o)=>Ac(o)||Number.isFinite(o)||It(o);var Ar=(o)=>Ac(o)&&Mp.test(o)&&!db.has(o);var dp=(o)=>{if(o===null||o===void 0||Array.isArray(o)||Object(o)!==o)return!1;let r=Object.getPrototypeOf(o);return r===null||r===Object.prototype},Rr=(o)=>{if(!dp(o))return!1;let r=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,c])=>c.enumerable);if(r.length>32)return!1;if(!r.every(([c,t])=>("value"in t)&&Ar(c)&&Ib(t.value)))return!1;return new TextEncoder().encode(JSON.stringify(o)).byteLength<=65536},Gt=(o)=>{if(!dp(o))return!1;let r=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,c])=>c.enumerable);for(let[c,t]of r){if(!("value"in t))return!1;if(c==="options"){if(t.value!==void 0&&!Rr(t.value))return!1}else if(c==="unset"){if(t.value!==void 0){if(!Array.isArray(t.value)||t.value.length>32)return!1;if(!t.value.every((n)=>Ac(n)&&Ar(n)))return!1}}else if(c==="replace"){if(t.value!==void 0&&!It(t.value))return!1}else return!1}return!0},Gb=(o)=>Array.isArray(o)&&o.length<=32&&o.every((r)=>Ac(r)&&Ar(r)),Rc=(o)=>Boolean(o&&"kind"in o&&o.kind==="opencode-plugin-options"&&Rr(o.options)&&Gb(o.secretsSet)&&(o.applied===void 0||It(o.applied)));var Ip={channel:h,v:C},Gp=(o)=>o.applied===void 0?{options:o.options,secretsSet:o.secretsSet}:{options:o.options,secretsSet:o.secretsSet,applied:o.applied},Nb=(o)=>{if(Array.isArray(o))return!1;let r=Object.getPrototypeOf(o);return r===null||r===Object.prototype},Pb=(o)=>Object(o)!==o&&String(o)===o,Np=({send:o,nextId:r,refuse:c,hostSupportsOptions:t,emit:n})=>{let _=new Set,i=null;return{calls:{getOpenCodePluginOptions:async()=>{if(!t())return c("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");let s=await o({...Ip,type:"opencode-plugin-options-get",id:r()});if(!Rc(s))return c("HOST_REJECTED","Host did not return OpenCode plugin options.");return Gp(s)},setOpenCodePluginOptions:async(s,a)=>{if(!t())return c("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");if(!Rr(s))return c("HOST_REJECTED","Plugin options must be a bounded JSON object with safe keys.");let E={options:s};if(a!==void 0){if(a===null||Object(a)!==a||!Nb(a))return c("HOST_REJECTED","Plugin options update settings must be a plain object.");let R=Object.entries(Object.getOwnPropertyDescriptors(a)).filter(([,g])=>g.enumerable);for(let[g,P]of R)if(!("value"in P)||g!=="unset"&&g!=="replace")return c("HOST_REJECTED","Plugin options update only supports unset and replace.");if(a.unset!==void 0)E.unset=a.unset;if(a.replace!==void 0)E.replace=a.replace}if(!Gt(E))return c("HOST_REJECTED","Plugin options update is invalid.");let S=await o({...Ip,type:"opencode-plugin-options-set",id:r(),payload:E});if(!Rc(S))return c("HOST_REJECTED","Host did not return updated OpenCode plugin options.");return Gp(S)},onOpenCodePluginOptions:(s)=>{if(_.add(s),i)s(i);return()=>{_.delete(s)}}},push:({payload:s})=>{if(!Rr(s.options)||!Array.isArray(s.secretsSet)||!s.secretsSet.every((E)=>Pb(E)&&Ar(E)))return;let a=s.applied===void 0?{options:s.options,secretsSet:s.secretsSet}:{options:s.options,secretsSet:s.secretsSet,applied:s.applied};i=a,n(_,a)},dispose:()=>{_.clear(),i=null}}};var Pp=(o,r)=>{let c=(n)=>{o.add(n);let _=r();if(_)n(_);return()=>{o.delete(n)}};return{onReady:c,onLocale:(n)=>{let _=null;return c((i)=>{if(i.locale===_)return;_=i.locale,n(i.locale)})}}};var up=/^[A-Za-z0-9_-]{1,80}$/;var wp=["left","right","top","bottom"];var $p=(o,r=0,c={remaining:16000})=>{if(--c.remaining<0||r>=32)return!1;if(o===null)return!0;let t=Array.isArray(o)?o:Object(o)===o?Object.values(o):[];for(let n of t)if(!$p(n,r+1,c))return!1;return!0},Nt=(o)=>{if(o===null||o===!0||o===!1)return!0;if(Array.isArray(o))return Object.keys(o).every((r)=>/^(0|[1-9]\d*)$/.test(r)&&Number(r)<o.length)&&o.every(Nt);if(Object(o)===o){let r=Object.getPrototypeOf(o);return(r===null||r===Object.prototype)&&Object.values(o).every(Nt)}return String(o)===o||Number.isFinite(o)},Pt=(o)=>{try{if(String(o.id)!==o.id||!up.test(o.id)||!Number.isFinite(o.anchor.x)||Math.abs(o.anchor.x)>1e5||!Number.isFinite(o.anchor.y)||Math.abs(o.anchor.y)>1e5||!Number.isFinite(o.anchor.width)||!Number.isFinite(o.anchor.height)||o.anchor.width<=0||o.anchor.height<=0||o.anchor.width>1e5||o.anchor.height>1e5||!Number.isInteger(o.width)||o.width<160||o.width>640||!Number.isInteger(o.height)||o.height<48||o.height>480||o.side!==void 0&&!wp.includes(o.side)||o.focus!==void 0&&o.focus!==!0&&o.focus!==!1||!$p(o.data)||!Nt(o.data))return!1;return JSON.stringify(o.data).length<=16000}catch{return!1}},ut=(o)=>o?.surface==="block"&&o.block?.placement==="popover"?o.block.name:null,Lp=(o,r)=>(c)=>{if(!("key"in c)||c.key!=="Escape")return;let t=o(),n=t?.surface==="popover"?t.popover?.id:ut(t);if(!n)return;c.preventDefault(),r(n)};var Xp=/^[0-9a-f]{7,64}$/i,Dp=(o)=>Xp.test(o),wt=255,yp=(o,r,c)=>({openSurface:(t,n)=>o({channel:h,v:C,type:"open-surface",id:r(),payload:n===void 0?{surfaceId:t}:{surfaceId:t,options:n}}),openCommit:(t)=>Dp(t)?o({channel:h,v:C,type:"open-commit",id:r(),payload:{sha:t}}):c("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:t})=>{let n=t.trim();if(!n||n.length>wt)return c(`Base must contain 1 to ${wt} characters.`);return o({channel:h,v:C,type:"open-walkthrough",id:r(),payload:{base:n}})}});var ub=(o)=>o<=31||o>=127&&o<=159||o===1564||o===8206||o===8207||o>=8234&&o<=8238||o>=8294&&o<=8297,Vp=(o)=>{if(o===void 0||String(o)!==o)return;let r="";for(let t=0;t<o.length;t+=1){let n=o.charCodeAt(t);r+=ub(n)?" ":o[t]}let c=r.replace(/\s+/g," ").trim().slice(0,200).trim();return c.length>0?c:void 0},mp=(o)=>{if(!o.dirty)return{dirty:!1};let r=Vp(o.reason);return r?{dirty:!0,reason:r}:{dirty:!0}},Wp=(o)=>{let r=null,c=null,t=(n)=>{if(!o.canPost()||!o.isSupported())return;if(c&&c.dirty===n.dirty&&c.reason===n.reason)return;c={dirty:n.dirty,reason:n.reason},o.post({...o.envelope,type:"page-dirty",payload:n})};return{report:(n)=>{if(!o.canPost()||!n||n.dirty!==!0&&n.dirty!==!1)return;let _=mp(n);if(!o.hasReady()){r=_;return}t(_)},onReady:(n)=>{if(!n){r=null,c=null;return}if(r!==null){let _=r;r=null,t(_)}},dispose:()=>{r=null,c=null}}};var Lt=2000;var zp=["file","directory","other","missing"],Xt=(o)=>Boolean(o&&"sessionId"in o),Dt=(o)=>Boolean(o&&"sent"in o&&!("sessionId"in o));var Uc=500,hc=32000,Kp=16000,lp=128,jp=200,Cc=2000,Yp=16000,Fp=80,Jp=200,Zp=16000;var Qp=2000;var yt=20000,gc=1024,Mc=2000000;var dc=64000,Ic=8000,Vt=4000;var mt=960000;var Bp=999,qp=1e4,Wr=500,Gc=1024,Wt=512,Nc=2048,Hr=32,Ht=120000,vp=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","TOO_MANY_NOTIFICATIONS","UNSUPPORTED"],ep=["stopped","starting","ready","failed"],wb=new Set(vp),o_=(o)=>wb.has(o),r_=(o)=>o&&o_(o)?o:"HOST_REJECTED",Ur=(o)=>{if(o===void 0)return!1;if(o===null||o===!0||o===!1)return!0;if(String(o)===o)return!0;if(Number(o)===o)return Number.isFinite(o);if(Array.isArray(o))return o.every(Ur);if(Object(o)===o)return Object.values(o).every(Ur);return!1},c_=(o)=>Ur(o)&&JSON.stringify(o).length<=Zp,Hp=(o)=>o?.trim().slice(0,Jp)??"",or=(o)=>{let r=o.id.trim().slice(0,lp),c=o.title.trim().slice(0,jp),t=o.url.trim().slice(0,Cc),n=o.text?.trim().slice(0,Yp),_=o.author?.trim().slice(0,Fp),i=o.kind==="pull"?"pull":"issue",f={providerId:o.providerId.trim(),id:r,title:c||r,url:t,kind:i};if(n)f.text=n;if(_)f.author=_;if(i==="pull"){let s=Hp(o.branches?.head),a=Hp(o.branches?.base);if(s&&a)f.branches={head:s,base:a}}if(c_(o.data))f.data=o.data;return f},zt=(o)=>{let r=or(o);if(o.projectId)r.projectId=o.projectId;if(o.navigation)r.navigation=o.navigation;if(o.worktree)r.worktree=o.worktree;return r},Kt=(o)=>{let r={text:o.text.trim().slice(0,Kp)};if(o.send)r.send=!0;return r},lt=(o)=>{if(o===null||!Number.isFinite(o))return null;return Math.min(Bp,Math.max(0,Math.round(o)))},jt=(o)=>{if(!Number.isFinite(o))return 0;return Math.min(qp,Math.max(0,Math.ceil(o)))};var hr=(o)=>o.length>0&&o.length<=gc&&!o.includes("\x00")&&!o.includes("\\");var zr=(o)=>{if(!o.startsWith("/")||o.includes("\x00")||o.includes("\\")||o.includes("://"))return!1;if(o.length>Qp)return!1;return!o.split("/").some((c)=>c==="."||c==="..")},$b=new Set(ep),Yt=(o)=>Boolean(o&&"status"in o&&$b.has(String(o.status))&&!("body"in o)),Ft=(o)=>Boolean(o&&"content"in o&&String(o.content)===o.content),Jt=(o)=>Boolean(o&&"written"in o&&o.written===!0),Zt=(o)=>Boolean(o&&"entries"in o&&Array.isArray(o.entries)),Lb=new Set(zp),Qt=(o)=>Boolean(o&&"kind"in o&&"size"in o&&Lb.has(String(o.kind))&&Number.isFinite(o.size)),Bt=(o)=>Boolean(o&&"text"in o&&String(o.text)===o.text&&!("status"in o)),Xb=new Set(["workspace","shells","knowledge","workflow-runs","ready","directory","session","connection","settings","opencode-plugin-options","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),Db=(o)=>Object(o)===o?o:null,$t=(o)=>String(o)===o&&o.length>0,yb=(o)=>{if(!$t(o.id))return null;if(o.ok===!0){let r={channel:h,v:C,type:"result",id:o.id,ok:!0};if(Object(o.payload)===o.payload)r.payload=o.payload;return r}if(o.ok===!1&&$t(o.error))return{channel:h,v:C,type:"result",id:o.id,ok:!1,error:o.error,code:r_($t(o.code)?o.code:void 0)};return null},qt=(o)=>{let r=Db(o);if(!r||r.channel!==h||r.v!==C)return null;if(r.type==="result")return yb(r);if(!Xb.has(String(r.type))||Object(r.payload)!==r.payload)return null;return r};var t_=(o,r,c,t)=>{let n={channel:h,v:C},_=(f)=>f!==void 0&&(!f.trim()||f.length>1024),i=()=>c("UNSUPPORTED","This OpenChamber cannot target a session or remove a link.");return{sessionLink:(f)=>{if(_(f.sessionId))return c("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(f.sessionId!==void 0&&!t())return i();return o({...n,type:"session-link",id:r(),payload:{...or(f),sessionId:f.sessionId}})},sessionUnlink:({url:f,sessionId:s})=>{if(_(s))return c("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(!t())return i();let a=f.trim().slice(0,Cc);if(!a)return c("BAD_PATH","A link URL is required.");return o({...n,type:"session-unlink",id:r(),payload:{url:a,sessionId:s}})}}};var vt=67108864,n_=300000,Pc=(o)=>Boolean(o&&"status"in o&&"body"in o&&Number.isInteger(o.status)),p_=(o)=>Boolean(o&&"status"in o&&"bytes"in o&&Number.isInteger(o.status)&&o.bytes instanceof Uint8Array),__=(o,r,c,t,n)=>{async function _(i){if(!zr(i.path))return t();let f=i.responseType==="bytes",s=i.bytes!==void 0||f;if(s&&!n())return c("UNSUPPORTED","This OpenChamber cannot move bytes between a panel and its service.");if(i.bytes!==void 0){if(!(i.bytes instanceof Uint8Array)||i.body!==void 0||i.method==="GET")return c("HOST_REJECTED","Send bytes as a Uint8Array, without a body, on a method other than GET.");if(i.bytes.byteLength>vt)return c("FILE_TOO_LARGE",`Bytes are over ${vt}.`)}let a={channel:h,v:C,type:"service-request",id:r(),payload:i},E=await(s?o(a,n_):o(a));if(f){if(p_(E))return E}else if(Pc(E))return E;return c("HOST_REJECTED","Host service request result was empty.")}return _};var b_=(o)=>{if(!o||Object(o)!==o)return!1;let r=o;if(r.kind==="image"){let c=String(r.mime),t=String(r.dataUrl),n=r.background===null?null:String(r.background);return c===r.mime&&c.length>0&&t===r.dataUrl&&t.startsWith("data:")&&(n===null||n===r.background)}if(r.kind==="symbol"){let c=String(r.symbol),t=r.color===null?null:String(r.color);return c===r.symbol&&c.length>0&&(t===null||t===r.color)}return!1};var i_=(o,r,c,t)=>{let n={channel:h,v:C},_=async(i)=>{if(i.kind!=="projects")c(i.projectId);let f=await o({...n,type:"workspace-read",id:r(),payload:i});if(!f||!("kind"in f)||!("state"in f)||f.kind!==i.kind)return t("Host did not return workspace data.");return f};return{listProjects:async()=>{let i=await _({kind:"projects"});if(i.kind!=="projects")return t("Expected projects.");return i},getProjectIcon:async(i)=>{c(i);let f=await o({...n,type:"project-icon",id:r(),payload:{projectId:i}});if(!b_(f))return t("Host did not return a project icon.");return f},listWorktrees:async(i)=>{let f=await _({kind:"worktrees",projectId:i});if(f.kind!=="worktrees")return t("Expected worktrees.");return f},listSessions:async(i)=>{let f=await _({kind:"sessions",projectId:i});if(f.kind!=="sessions")return t("Expected sessions.");return f}}};var Cr={channel:h,v:C},et=(o)=>Number.isSafeInteger(o)&&o>=0,a_=(o)=>Array.isArray(o.plans)&&Array.isArray(o.todos)&&et(o.plansTotal)&&et(o.todosTotal)&&(o.complete===!0||o.complete===!1)&&["ready","loading","error"].includes(o.state),f_=({send:o,post:r,nextId:c,isDisposed:t,emit:n})=>{let _=new Map;return{calls:{listKnowledge:async(f,s)=>{z(f,Jo);let{plansOffset:a,todosOffset:E}=s??{};if([a,E].some((R)=>R!==void 0&&!et(R)))throw new O("HOST_REJECTED","Knowledge offsets must be non-negative safe integers.");let S=await o({...Cr,type:"knowledge-list",id:c(),payload:{projectId:f,plansOffset:a,todosOffset:E}});if(!S||!("kind"in S)||S.kind!=="knowledge"||S.projectId!==f||!a_(S))throw new O("HOST_REJECTED","Host did not return project knowledge.");return S},onKnowledge:async(f,s)=>{z(f,Jo);let a=c(),E=()=>{if(!_.delete(a)||t())return;r({...Cr,type:"knowledge-unsubscribe",id:c(),payload:{subscriptionId:a}})};_.set(a,(S)=>{if(S?.kind==="knowledge"&&S.projectId===f&&a_(S))s(S)});try{await o({...Cr,type:"knowledge-subscribe",id:c(),payload:{subscriptionId:a,projectId:f}})}catch(S){throw E(),S}return E},readKnowledgePlan:async(f,s)=>{z(f,Jo),z(s,Jo);let a=await o({...Cr,type:"knowledge-read-plan",id:c(),payload:{projectId:f,planId:s}});if(!a||!("id"in a)||a.id!==s||!("title"in a)||String(a.title)!==a.title||!("body"in a)||String(a.body)!==a.body)throw new O("HOST_REJECTED","Host did not return a project plan.");return{id:a.id,title:a.title,body:a.body}},openKnowledgePlan:async(f,s)=>{z(f,Jo),z(s,Jo),await o({...Cr,type:"knowledge-open-plan",id:c(),payload:{projectId:f,planId:s}})}},push:({payload:f})=>{let s=_.get(f.subscriptionId);if(s)n([s],f.snapshot)},dispose:()=>{for(let f of _.keys())r({...Cr,type:"knowledge-unsubscribe",id:c(),payload:{subscriptionId:f}});_.clear()}}};var uc={channel:h,v:C},s_=(o,r)=>Boolean(o&&"kind"in o&&o.kind==="workflow-runs"&&o.sessionId===r&&Array.isArray(o.runs)&&Number.isSafeInteger(o.runsTotal)&&o.runsTotal>=0&&(o.complete===!0||o.complete===!1)&&["loading","ready","error","unavailable"].includes(o.state)),E_=({send:o,post:r,nextId:c,isDisposed:t,emit:n})=>{let _=new Map,i=(s)=>r({...uc,type:"workflow-runs-unsubscribe",id:c(),payload:{subscriptionId:s}});return{calls:{listWorkflowRuns:async(s,a)=>{z(s,mr);let{runsOffset:E}=a??{};if(E!==void 0&&(!Number.isSafeInteger(E)||E<0))throw new O("HOST_REJECTED","Workflow run offset must be a non-negative safe integer.");let S=await o({...uc,type:"workflow-runs-list",id:c(),payload:{sessionId:s,runsOffset:E}});if(!s_(S,s))throw new O("HOST_REJECTED","Host did not return workflow runs for that session.");return S},onWorkflowRuns:async(s,a)=>{z(s,mr);let E=c(),S=()=>{if(_.delete(E)&&!t())i(E)};_.set(E,{sessionId:s,listener:a});try{await o({...uc,type:"workflow-runs-subscribe",id:c(),payload:{subscriptionId:E,sessionId:s}})}catch(R){throw S(),R}return S},openWorkflowRun:async(s,a)=>{z(s,mr),z(a,mr),await o({...uc,type:"workflow-run-open",id:c(),payload:{sessionId:s,runId:a}})}},push:({payload:s})=>{let a=_.get(s.subscriptionId);if(!a||!s_(s.snapshot,a.sessionId))return;if(s.terminal===!0)_.delete(s.subscriptionId);n([a.listener],s.snapshot)},dispose:()=>{for(let s of _.keys())i(s);_.clear()}}};var T_=(o)=>{let r=f_(o),c=E_(o);return{calls:{...r.calls,...c.calls},push:(t)=>{if(t.type==="knowledge")r.push(t);else c.push(t)},dispose:()=>{r.dispose(),c.dispose()}}};var rr=100,S_=20,x_=128,O_=1024;var Vb=(o)=>o==="any"||o==="me"||o==="created",mb=(o)=>o==="all"||o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",rn=(o,r,c)=>{let t=o.trim();if(!t||t.length>r)throw new O("HOST_REJECTED",`${c} must contain 1 to ${r} characters.`);return t},on=(o,r,c)=>o===void 0?void 0:rn(o,r,c),Wb=(o)=>{let r={},c=on(o.query,Wt,"Query");if(c!==void 0)r.query=c;let t=on(o.cursor,Nc,"Cursor");if(t!==void 0)r.cursor=t;let n=on(o.state,Hr,"State filter");if(n!==void 0)r.state=n;if(o.people!==void 0){if(!Vb(o.people))throw new O("HOST_REJECTED",`Unknown people filter: ${String(o.people)}`);r.people=o.people}if(o.priority!==void 0){if(!mb(o.priority))throw new O("HOST_REJECTED",`Unknown priority filter: ${String(o.priority)}`);r.priority=o.priority}if(o.containerId===null)r.containerId=null;else if(o.containerId!==void 0)r.containerId=rn(o.containerId,Gc,"Container id");return r},Hb=(o)=>o==="triage"||o==="backlog"||o==="todo"||o==="in-progress"||o==="done"||o==="canceled",zb=(o)=>o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",Kb=(o)=>o==="project"||o==="board"||o==="sprint",to=(o,r)=>String(o)===o&&o.length>=1&&o.length<=r,Kr=(o,r)=>String(o)===o&&o.length<=r,Ko=(o,r)=>o===null||o===void 0||Kr(o,r),lb=(o)=>to(o,2048)&&/^https?:\/\//i.test(o)&&URL.canParse(o),k_=(o)=>Object(o)===o&&!Array.isArray(o)&&Ko(o.name,256)&&Ko(o.avatarUrl,2048),jb=(o)=>Object(o)===o&&!Array.isArray(o)&&(o.id===null||to(o.id,1024))&&Kr(o.name,256)&&(o.category===null||Hb(o.category)),Yb=(o)=>Object(o)===o&&!Array.isArray(o)&&to(o.id,1024)&&to(o.name,256)&&Ko(o.color,32),Fb=(o)=>Object(o)===o&&!Array.isArray(o)&&to(o.id,1024)&&to(o.label,x_)&&Kr(o.value,O_),Jb=(o)=>Object(o)===o&&!Array.isArray(o)&&Number.isInteger(o.total)&&o.total>=0&&Number.isInteger(o.done)&&o.done>=0&&(o.more===!0||o.more===!1),Zb=(o)=>Object(o)===o&&!Array.isArray(o)&&to(o.id,1024)&&Ko(o.key,64)&&to(o.name,256),Qb=(o)=>Object(o)===o&&!Array.isArray(o)&&to(o.id,1024)&&Ko(o.key,64)&&to(o.name,256)&&(o.kind===void 0||Kb(o.kind))&&(o.parent===void 0||o.parent===null||Zb(o.parent)),wc=(o)=>Object(o)===o&&!Array.isArray(o)&&to(o.provider,256)&&to(o.id,1024)&&to(o.identifier,128)&&Kr(o.title,4096)&&lb(o.url)&&(o.state===null||jb(o.state))&&(o.priority===void 0||o.priority===null||zb(o.priority))&&(o.labels===void 0||Array.isArray(o.labels)&&o.labels.length<=rr&&o.labels.every(Yb))&&(o.fields===void 0||Array.isArray(o.fields)&&o.fields.length<=S_&&o.fields.every(Fb))&&(o.assignee===void 0||o.assignee===null||k_(o.assignee))&&(o.container===void 0||o.container===null||Qb(o.container))&&(o.progress===void 0||o.progress===null||Jb(o.progress))&&Ko(o.updatedAt,64)&&(o.parent===void 0||o.parent===null||wc(o.parent)),Bb=(o)=>Object(o)===o&&!Array.isArray(o)&&to(o.id,1024)&&Kr(o.body,65536)&&Ko(o.createdAt,64)&&(o.author===null||k_(o.author)),qb=(o)=>wc(o)&&Ko(o.description,262144)&&(o.comments===void 0||Array.isArray(o.comments)&&o.comments.length<=rr&&o.comments.every(Bb))&&(o.children===void 0||Array.isArray(o.children)&&o.children.length<=rr&&o.children.every(wc))&&(o.childrenMore===void 0||o.childrenMore===!0||o.childrenMore===!1),vb=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&Array.isArray(o.items)&&o.items.length<=rr&&o.items.every(wc)&&Ko(o.cursor,Nc)&&(o.hasMore===!0||o.hasMore===!1)},eb=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&(o.item===null||qb(o.item))},oi=(o)=>Object(o)===o&&!Array.isArray(o)&&to(o.name,256)&&Array.isArray(o.stateFilters)&&o.stateFilters.length<=Hr&&o.stateFilters.every((r)=>to(r,Hr))&&(o.people===!0||o.people===!1)&&(o.priority===!0||o.priority===!1),A_=(o,r)=>{if(!o||!("op"in o)||!("result"in o)||r!==void 0&&o.op!==r)return!1;if(o.op==="list")return vb(o.result);if(o.op==="get")return eb(o.result);if(o.op==="filters")return oi(o.result);return!1},cn=({envelope:o,nextId:r,send:c})=>{let t=async(n)=>{let _=await c({...o,type:"tracker",id:r(),payload:n});if(!A_(_,n.op))throw new O("HOST_REJECTED","Host did not return tracker data.");return _};return{list:async(n={})=>{let _=await t({op:"list",options:Wb(n)});if(_.op!=="list")throw new O("HOST_REJECTED","Host did not return tracker items.");return _.result},get:async(n)=>{let _=await t({op:"get",id:rn(n,Gc,"Item id")});if(_.op!=="get")throw new O("HOST_REJECTED","Host did not return the tracker item.");return _.result},filters:async()=>{let n=await t({op:"filters"});if(n.op!=="filters")throw new O("HOST_REJECTED","Host did not return tracker filters.");return n.result}}};var ri=(o)=>("key"in o)&&("metaKey"in o)&&("ctrlKey"in o),ci=(o)=>(o.metaKey||o.ctrlKey)&&!o.altKey&&!o.shiftKey&&o.key.toLowerCase()==="s",R_=()=>Promise.reject(new O("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),$c=()=>Promise.reject(new O("BAD_PATH",`File path must be 1 to ${gc} characters without NUL or backslash.`)),Lc=(o)=>{if(o===void 0)return;if(Object(o)!==o||Array.isArray(o)||o.scope!==void 0&&o.scope!=="instance"&&o.scope!=="device")throw new O("HOST_REJECTED",'Storage scope must be "instance" or "device".');return o.scope==="device"?"device":void 0},d=(o)=>{return o.value+=1,`oc-${o.value}`},tn=(o={})=>{let r=o.target??("window"in globalThis?window:null);if(!r)throw new O("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let c=o.acceptSource??((p)=>p===r.parent),t=o.requestTimeoutMs??yt,n=o.trackerTimeoutMs??Ht,_=new Set,i=new Set,f=new Set,s=new Set,a=new Set,E=new Set,S=new Set,R=new Set,g=new Set,P=new Set,$=new Set,X=new Set,D=[],Go=null,No=null,eo=new Set,Wo=new Set,Ho=null,Fo=null,xr=!1,Po=new Map,Or=new Map,kr=new Map,so=!1,M={value:0},k=null,zo=null,yr=!1,Vr=!1,jn=null,Yn=(p)=>{if(!p)return null;return{sessionId:p.id,phase:p.busy?"started":"completed"}},no=(p)=>{r.parent.postMessage(p,"*")},Fn=()=>{if(so||r.parent===r||X.size===0||k?.features?.lateGenerateResults!==!0)return;no({channel:h,v:C,type:"generate-late-listen"})},V=(p,b)=>{for(let A of p)try{A(b)}catch(U){console.error(U)}},Jn=(p)=>{if(!(p instanceof MessageEvent))return;if(!c(p.source))return;let b=qt(p.data);if(!b)return;if(b.type==="workspace"){let U=Or.get(b.payload.subscriptionId);if(U)V([U],b.payload.snapshot);return}if(b.type==="shells"){let U=kr.get(b.payload.subscriptionId);if(U)V([U],b.payload.snapshot);return}if(b.type==="knowledge"||b.type==="workflow-runs")return xt.push(b);if(b.type==="opencode-plugin-options")return Ot.push(b);if(b.type==="microphone-audio"||b.type==="microphone-ended"){Tt.handleMessage(b);return}if(b.type==="ready"){if(k=b.payload,zo=Yn(b.payload.session),Et.onReady(b.payload.features?.pageDirtyGuard===!0),V(_,b.payload),V(i,b.payload.directory),V(f,b.payload.session),zo)V(s,zo);if(V(a,b.payload.connection),V(E,b.payload.settings),V(S,b.payload.item),b.payload.block)V(R,b.payload.block);Fn();return}if(b.type==="service-event"){V(g,b.payload);return}if(b.type==="generate-late"){if(X.size===0)D.push(b.payload);else V(X,b.payload);return}if(b.type==="directory"){if(k)k={...k,directory:b.payload.directory};V(i,b.payload.directory);return}if(b.type==="session"){if(k)k={...k,session:b.payload.session};if(!b.payload.session)zo=null;else if(zo?.sessionId!==b.payload.session.id)zo=Yn(b.payload.session);V(f,b.payload.session);return}if(b.type==="session-lifecycle"){zo=b.payload,V(s,b.payload);return}if(b.type==="connection"){if(k)k={...k,connection:b.payload.connection};V(a,b.payload.connection);return}if(b.type==="settings"){if(k)k={...k,settings:b.payload.settings};V(E,b.payload.settings);return}if(b.type==="item"){if(k)k={...k,item:b.payload.item};V(S,b.payload.item);let U=p.ports[0];U?.postMessage(null),U?.close();return}if(b.type==="status-control-event"){V(P,b.payload);return}if(b.type==="popover-closed"){V($,b.payload);return}if(b.type==="action"){let U=(m)=>{if(!so)no({channel:h,v:C,type:"action-result",id:b.id,payload:m})},H=No;if(!H){U({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>H(b.payload)).then(()=>U({ok:!0}),(m)=>{let Q=(m instanceof Error?m.message:String(m)).trim();U({ok:!1,error:(Q||"Action failed.").slice(0,Wr)})});return}if(b.type==="file-open"){let U=b.payload;if(Fo&&Op(Fo,U))return;Fo=U,V(eo,b.payload);return}if(b.type==="file-saved"){V(Wo,b.payload.version);return}if(b.type==="file-snapshot"){let U=(Q)=>{if(!so)no({channel:h,v:C,type:"file-snapshot-result",id:b.id,payload:Q})},H=(Q)=>U({error:(Q.trim()||"Could not read the edited file.").slice(0,Wr)}),m=Ho;if(!m){H("This extension does not edit files.");return}Promise.resolve().then(()=>m(b.payload.purpose)).then((Q)=>{if(ht(Q)>Oc){H(`The file is over ${Oc} ${"bytes"in Q?"bytes":"characters"}.`);return}if(Q.version.length>kc){H(`The snapshot version is over ${kc} characters.`);return}U({snapshot:"bytes"in Q?{bytes:Q.bytes,version:Q.version}:{content:Q.content,version:Q.version}})},(Q)=>H(Q instanceof Error?Q.message:String(Q)));return}if(b.type==="resolve"){let U=(m)=>{no({channel:h,v:C,type:"resolve-result",id:b.id,payload:m})},H=Go;if(!H){U({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>H(b.payload)).then((m)=>U({item:m?or(m):null}),(m)=>{let Q=(m instanceof Error?m.message:String(m)).trim();U({error:(Q||"Command failed.").slice(0,Wr)})});return}let A=Po.get(b.id);if(!A)return;if(clearTimeout(A.timer),Po.delete(b.id),b.ok){A.resolve(b.payload);return}A.reject(new O(b.code,b.error))},F=(p,b=t)=>{if(so||r.parent===r)return Promise.reject(new O("HOST_UNAVAILABLE","No host frame. This page is not in an iframe."));return new Promise((A,U)=>{let H=setTimeout(()=>{Po.delete(p.id),U(new O("HOST_TIMEOUT","Host did not answer in time."))},b);Po.set(p.id,{resolve:A,reject:U,timer:H}),no(p)})},J=(p)=>F(p).then(()=>{return}),W={channel:h,v:C},ac=(p)=>{if(!so&&r.parent!==r)no(p)},Et=Wp({envelope:W,canPost:()=>!so&&r.parent!==r,hasReady:()=>k!==null,isSupported:()=>k?.features?.pageDirtyGuard===!0,post:ac}),Zn=()=>ac({...W,type:"file-save"}),Tt=_p({isEnabled:()=>k?.features?.microphone===!0,envelope:W,nextId:()=>d(M),send:F,postClose:()=>{if(!so&&r.parent!==r)no({...W,type:"microphone-close",id:d(M)})}}),Qn=(p)=>{if(!ri(p)||!ci(p))return;p.preventDefault(),Zn()},Bn=Lp(()=>k,(p)=>{op(p,"escape").catch(()=>{return})}),fc=()=>{let p=k?.surface==="popover"?k.popover:void 0;if(!p)return;let b=yr||Vr;if(jn===b)return;jn=b,rp(p.id,b).catch(()=>{return})},sc=()=>{if(k?.surface!=="popover"||yr)return;yr=!0,fc()},qn=(p)=>{if(k?.surface!=="popover"||p.relatedTarget!==null||!yr)return;yr=!1,fc()},vn=()=>{if(k?.surface!=="popover"||Vr)return;Vr=!0,fc()},en=()=>{if(k?.surface!=="popover"||!Vr)return;Vr=!1,fc()},St=async(p,b)=>{if(p.kind!=="projects")z(p.projectId);let A=d(M);Or.set(A,b);try{await J({...W,type:"workspace-subscribe",id:d(M),payload:{subscriptionId:A,query:p}})}catch(U){if(Or.delete(A),!so)no({...W,type:"workspace-unsubscribe",id:d(M),payload:{subscriptionId:A}});throw U}return()=>{if(!Or.delete(A)||so)return;no({...W,type:"workspace-unsubscribe",id:d(M),payload:{subscriptionId:A}})}},fb=async(p,b)=>{if(p.kind==="session")z(p.sessionId);if(p.kind==="project")z(p.projectId);let A=d(M);kr.set(A,b);try{await J({...W,type:"shells-subscribe",id:d(M),payload:{subscriptionId:A,scope:p}})}catch(U){if(kr.delete(A),!so)no({...W,type:"shells-unsubscribe",id:d(M),payload:{subscriptionId:A}});throw U}return()=>{if(!kr.delete(A)||so)return;no({...W,type:"shells-unsubscribe",id:d(M),payload:{subscriptionId:A}})}},Ec=async(p)=>{if("key"in p&&(p.key.length===0||p.key.length>At))throw new O("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(p.op==="set"&&!Ur(p.value))throw new O("HOST_REJECTED","Storage values must be JSON.");if(p.op==="set"&&new TextEncoder().encode(JSON.stringify(p.value)).length>Rt)throw new O("HOST_REJECTED","Storage value exceeds 64 KiB.");if(p.scope==="device"&&k?.features?.deviceStorage!==!0)throw new O("UNSUPPORTED","This host does not support device storage.");let b=await F({...W,type:"storage",id:d(M),payload:p});if(!b||!("storage"in b)||b.op!==p.op)throw new O("HOST_REJECTED","Host did not return storage data.");return b},op=(p,b)=>k?.features?.popovers!==!0&&!(k?.surface==="popover"&&k.popover?.id===p)&&ut(k)!==p?Promise.reject(new O("UNSUPPORTED","This host does not support popovers.")):J({...W,type:"popover-close",id:d(M),payload:b?{id:p,reason:b}:{id:p}}),rp=(p,b)=>k?.features?.popovers!==!0&&!(k?.surface==="popover"&&k.popover?.id===p)?Promise.reject(new O("UNSUPPORTED","This host does not support popovers.")):J({...W,type:"popover-anchor",id:d(M),payload:{id:p,active:b}}),xt=T_({send:F,post:no,emit:V,nextId:()=>d(M),isDisposed:()=>so}),Ot=Np({send:F,emit:V,nextId:()=>d(M),refuse:(p,b)=>Promise.reject(new O(p,b)),hostSupportsOptions:()=>k?.features?.opencodePluginOptions===!0});return r.addEventListener("message",Jn),no({...W,type:"hello"}),r.addEventListener("keydown",Bn,!0),r.addEventListener("pointerover",sc),r.addEventListener("pointermove",sc),r.addEventListener("pointerout",qn),r.addEventListener("focus",vn),r.addEventListener("blur",en),{onAction:(p)=>{return No=p,()=>{if(No===p)No=null}},...i_(F,()=>d(M),z,(p)=>Promise.reject(new O("HOST_REJECTED",p))),onProjects:(p)=>St({kind:"projects"},(b)=>{if(b.kind==="projects")p(b)}),onWorktrees:(p,b)=>St({kind:"worktrees",projectId:p},(A)=>{if(A.kind==="worktrees")b(A)}),onSessions:(p,b)=>St({kind:"sessions",projectId:p},(A)=>{if(A.kind==="sessions")b(A)}),onRunningShells:(p,b)=>fb(p,b),...xt.calls,readShellOutput:async(p,b)=>{z(p,Tc);let A=b?.cursor;if(A!==void 0&&(!Number.isInteger(A)||A<0))throw new O("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let U=b?.tailBytes;if(U!==void 0&&(!Number.isInteger(U)||U<1||U>Sc))throw new O("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${Sc}.`);let m=await F({...W,type:"shell-output",id:d(M),payload:{shellId:p,cursor:A,tailBytes:U}});if(!m||typeof m.output!=="string"||!Number.isFinite(m.cursor))throw new O("HOST_REJECTED","Host did not return shell output.");return m},stopShell:async(p)=>{if(z(p,Tc),(await F({...W,type:"shell-stop",id:d(M),payload:{shellId:p}}))?.stopped!==!0)throw new O("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(p,b)=>{z(p),await J({...W,type:"open-session",id:d(M),payload:{sessionId:p,messageId:b?.messageId}})},storage:{get:async(p,b)=>{let A=Lc(b),U={op:"get",key:p};if(A)U.scope=A;let H=await Ec(U);return H.op==="get"&&H.found?H.value:void 0},set:async(p,b,A)=>{let U=Lc(A),H={op:"set",key:p,value:b};if(U)H.scope=U;await Ec(H)},delete:async(p,b)=>{let A=Lc(b),U={op:"delete",key:p};if(A)U.scope=A;await Ec(U)},keys:async(p)=>{let b=Lc(p),A={op:"keys"};if(b)A.scope=b;let U=await Ec(A);if(U.op!=="keys")throw new O("HOST_REJECTED","Expected storage keys.");return U.keys}},...Pp(_,()=>k),onDirectory:(p)=>{if(i.add(p),k)p(k.directory);return()=>{i.delete(p)}},onSession:(p)=>{if(f.add(p),k)p(k.session);return()=>{f.delete(p)}},onSessionLifecycle:(p)=>{if(s.add(p),zo)p(zo);return()=>{s.delete(p)}},onConnection:(p)=>{if(a.add(p),k)p(k.connection);return()=>{a.delete(p)}},onSettings:(p)=>{if(E.add(p),k)p(k.settings);return()=>{E.delete(p)}},onItem:(p)=>{if(S.add(p),k)p(k.item);return()=>{S.delete(p)}},onBlock:(p)=>{if(R.add(p),k?.block)p(k.block);return()=>{R.delete(p)}},onServiceEvent:(p)=>{return g.add(p),()=>{g.delete(p)}},onStatusControl:(p)=>{return P.add(p),()=>{P.delete(p)}},onPopoverClosed:(p)=>{return $.add(p),()=>{$.delete(p)}},setStatusControls:(p)=>{if(k?.features?.statusControls!==!0)return Promise.reject(new O("UNSUPPORTED","This host does not support status controls."));if(!sp(p))return Promise.reject(new O("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options."));return J({...W,type:"status-controls",id:d(M),payload:{controls:p}})},openPopover:(p)=>{if(k?.features?.popovers!==!0)return Promise.reject(new O("UNSUPPORTED","This host does not support popovers."));if(!Pt(p))return Promise.reject(new O("HOST_REJECTED","Popover requests need bounded geometry and JSON data."));return J({...W,type:"popover-open",id:d(M),payload:p})},closePopover:op,setPopoverAnchorActive:rp,onResolve:(p)=>{return Go=p,()=>{if(Go===p)Go=null}},toast:(p)=>{let b=p.message.trim();if(!b||b.length>Uc)return Promise.reject(new O("HOST_REJECTED",`Toast message must contain 1 to ${Uc} characters.`));if(p.copy&&p.copy!==!0&&(!p.copy.text.length||p.copy.text.length>hc))return Promise.reject(new O("HOST_REJECTED",`Toast copy text must contain 1 to ${hc} characters.`));return J({channel:h,v:C,type:"toast",id:d(M),payload:{...p,message:b}})},openUrl:(p)=>J({channel:h,v:C,type:"open-url",id:d(M),payload:{url:p}}),...yp(J,()=>d(M),(p)=>Promise.reject(new O("HOST_REJECTED",p))),answerBlock:(p)=>J({channel:h,v:C,type:"block-answer",id:d(M),payload:{text:p.trim().slice(0,Lt)}}),writeClipboard:(p)=>J({channel:h,v:C,type:"clipboard-write",id:d(M),payload:{text:p}}),compose:(p)=>J({channel:h,v:C,type:"compose",id:d(M),payload:p}),attach:(p)=>J({channel:h,v:C,type:"attach",id:d(M),payload:or(p)}),startSession:async(p)=>{if(p.projectId!==void 0)z(p.projectId);let b=p.worktree;if(b&&b!==!0)if(b.kind==="existing")z(b.directory);else{if(b.name!==void 0)z(b.name,200);if(b.baseBranch!==void 0)z(b.baseBranch,200)}let A=await F({channel:h,v:C,type:"start-session",id:d(M),payload:zt(p)},o.requestTimeoutMs??180000);if(!Xt(A))throw new O("HOST_REJECTED","Host did not return a session.");return A},prompt:(p)=>F({channel:h,v:C,type:"prompt",id:d(M),payload:Kt(p)}).then((b)=>{if(!Dt(b))throw new O("HOST_REJECTED","Host did not return a prompt result.");return b}),...t_(J,()=>d(M),(p,b)=>Promise.reject(new O(p,b)),()=>k?.features?.sessionLinks===!0),...hp(F,()=>d(M),(p,b)=>Promise.reject(new O(p,b)),()=>k?.features?.modelPicker===!0),...gp(F,()=>d(M),(p,b)=>Promise.reject(new O(p,b)),()=>k?.features?.notify===!0),...Tp(J,()=>d(M),(p,b)=>Promise.reject(new O(p,b)),()=>k?.features?.statusSummary===!0?k.statusScope:void 0),...Ot.calls,close:()=>J({channel:h,v:C,type:"close",id:d(M)}),oauthStart:()=>J({channel:h,v:C,type:"oauth-start",id:d(M)}),oauthDisconnect:()=>J({channel:h,v:C,type:"oauth-disconnect",id:d(M)}),request:(p)=>(zr(p.path)?F({channel:h,v:C,type:"request",id:d(M),payload:p}):R_()).then((b)=>{if(!Pc(b))throw new O("HOST_REJECTED","Host request result was empty.");return b}),serviceRequest:__(F,()=>d(M),(p,b)=>Promise.reject(new O(p,b)),R_,()=>k?.features?.serviceBytes===!0),serviceStatus:()=>F({channel:h,v:C,type:"service-status",id:d(M)}).then((p)=>{if(!Yt(p))throw new O("HOST_REJECTED","Host did not return service status.");return p}),tracker:cn({envelope:W,nextId:()=>d(M),send:(p)=>F(p,n)}),readFile:(p)=>(hr(p)?F({channel:h,v:C,type:"file-read",id:d(M),payload:{path:p}}):$c()).then((b)=>{if(!Ft(b))throw new O("HOST_REJECTED","Host did not return file content.");return b}),writeFile:(p,b)=>{if(!hr(p))return $c();if(b.length>Mc)return Promise.reject(new O("FILE_TOO_LARGE",`Content is over ${Mc} characters.`));return F({channel:h,v:C,type:"file-write",id:d(M),payload:{path:p,content:b}}).then((A)=>{if(!Jt(A))throw new O("HOST_REJECTED","Host did not confirm the write.");return A})},listDir:(p)=>(hr(p)?F({channel:h,v:C,type:"file-list",id:d(M),payload:{path:p}}):$c()).then((b)=>{if(!Zt(b))throw new O("HOST_REJECTED","Host did not return directory entries.");return b}),stat:(p)=>(hr(p)?F({channel:h,v:C,type:"file-stat",id:d(M),payload:{path:p}}):$c()).then((b)=>{if(!Qt(b))throw new O("HOST_REJECTED","Host did not return file status.");return b}),generate:(p)=>{let b=p.prompt.trim(),A=p.system?.trim();if(b.length===0||b.length>dc)return Promise.reject(new O("HOST_REJECTED",`Prompt must be 1 to ${dc} characters.`));if(A!==void 0&&(A.length===0||A.length>Ic))return Promise.reject(new O("HOST_REJECTED",`System prompt must be 1 to ${Ic} characters.`));let U=p.maxOutputTokens===void 0?void 0:Math.min(Vt,Math.max(1,Math.floor(p.maxOutputTokens)));if(U!==void 0&&!Number.isFinite(U))return Promise.reject(new O("HOST_REJECTED","maxOutputTokens must be a number."));let H={prompt:b};if(A!==void 0)H.system=A;if(U!==void 0)H.maxOutputTokens=U;return F({channel:h,v:C,type:"generate",id:d(M),payload:H},o.requestTimeoutMs??mt).then((m)=>{if(!Bt(m))throw new O("HOST_REJECTED","Host did not return generated text.");return m})},onLateGenerateResult:(p)=>{X.add(p);for(let b of D.splice(0))V([p],b);return Fn(),()=>{X.delete(p)}},openMicrophone:Tt.open,setBadge:(p)=>J({channel:h,v:C,type:"badge",id:d(M),payload:{count:lt(p)}}),setHeight:(p)=>J({channel:h,v:C,type:"resize",id:d(M),payload:{height:jt(p)}}),onFileOpen:(p)=>{if(eo.add(p),!xr)xr=!0,r.addEventListener("keydown",Qn,!0);if(Fo)p(Fo);return()=>{eo.delete(p)}},onFileSnapshot:(p)=>{return Ho=p,()=>{if(Ho===p)Ho=null}},onFileSaved:(p)=>{return Wo.add(p),()=>{Wo.delete(p)}},reportFileChange:(p)=>ac({...W,type:"file-change",payload:{dirty:p.dirty,edited:p.edited}}),requestFileSave:Zn,reportFileUnsupported:()=>ac({...W,type:"file-unsupported"}),reportPageDirty:Et.report,dispose:()=>{Et.dispose();for(let p of Or.keys())no({...W,type:"workspace-unsubscribe",id:d(M),payload:{subscriptionId:p}});Or.clear();for(let p of kr.keys())no({...W,type:"shells-unsubscribe",id:d(M),payload:{subscriptionId:p}});if(kr.clear(),xt.dispose(),Ot.dispose(),Tt.release(),so=!0,Go=null,No=null,Ho=null,eo.clear(),Wo.clear(),xr)r.removeEventListener("keydown",Qn,!0);r.removeEventListener("message",Jn),r.removeEventListener("keydown",Bn,!0),r.removeEventListener("pointerover",sc),r.removeEventListener("pointermove",sc),r.removeEventListener("pointerout",qn),r.removeEventListener("focus",vn),r.removeEventListener("blur",en);for(let p of Po.values())clearTimeout(p.timer),p.reject(new O("HOST_UNAVAILABLE","Host client was disposed."));Po.clear(),_.clear(),i.clear(),f.clear(),s.clear(),a.clear(),E.clear(),S.clear(),R.clear(),g.clear(),P.clear(),$.clear(),X.clear(),D.length=0}}};var U_=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var As=new Set(U_);var h_=["none","agent","user"];var Cs=new Set(h_);var ti=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],ni=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],C_=(o,r)=>{r.style.colorScheme=o.mode;for(let[c,t]of ti)r.style.setProperty(c,o.tokens[t]);for(let[c,t,n]of ni){let _=o.tokens[n]??"";r.style.setProperty(c,_),r.style.setProperty(t,_)}r.style.setProperty("font-family",o.tokens.font),r.style.setProperty("font-size",o.tokens.fontSize??"0.875rem"),r.style.setProperty("line-height","1.45"),r.style.setProperty("color",o.tokens.foreground)},nn=(o,r)=>{if(C_(o.theme,r),r.dataset)r.dataset.ocSurface=o.surface,r.dataset.ocTheme=o.theme.mode};var pi={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg",primary:"primary","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},B=(o,r)=>`var(--${o}, var(--oc-${pi[o]}, ${r}))`,cr=B("surface-background","transparent"),lr=B("surface-elevated","transparent"),fn=B("surface-elevated-foreground","inherit"),N=B("surface-foreground","inherit"),y=B("surface-muted-foreground","gray"),Xc=B("interactive-border","currentColor"),g_=B("interactive-hover","transparent"),pn=B("interactive-selection","transparent"),_n=B("interactive-selection-foreground","inherit"),yc=B("primary","currentColor"),M_=B("primary-text","inherit"),jr=B("error-text","inherit"),_i=B("font-sans","inherit"),bn=B("font-mono","monospace"),Jr=B("radius","9px"),lo=`calc(${Jr} - 2px)`,d_=`calc(${Jr} - 4px)`,I_=(o)=>`calc(${Jr} * ${o} / 9)`,Fr=(o,r,c="transparent")=>`color-mix(in srgb, ${o} ${r}, ${c})`,u=(o,r,c)=>Fr(o,`${r}%`,c),Yr="var(--oc-sdk-ink)",Mr=B("status-error","red"),an=(o,r="0.5px")=>`box-shadow: inset 0 0 0 ${r} ${o};`,G_=`outline: 1.5px solid ${u(N,60)}; outline-offset: -1.5px;`,gr="border-color: transparent; box-shadow: none;",N_=(o)=>`color(from ${Mr} xyz-d65 calc(clamp(0, (${o}) * 99999, 1) * 0.9505) clamp(0, (${o}) * 99999, 1) calc(clamp(0, (${o}) * 99999, 1) * 1.089))`,bi=`
:where(:root) { accent-color: ${N}; caret-color: ${yc}; }
:root {
  --oc-sdk-ink: ${cr};
  --oc-sdk-danger-ink: ${cr};
  --oc-sdk-danger-away: ${Mr};
  --oc-sdk-edge: ${u(N,8)};
  --oc-sdk-field-bg: ${lr};
  --oc-sdk-raised-bg: ${cr};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.07);
  --oc-sdk-trigger: 6%;
  --oc-sdk-trigger-hover: 9%;
  --oc-sdk-trigger-open: 11%;
  --oc-sdk-float-surface: ${cr};
  --oc-sdk-float-fg: ${N};
  --oc-sdk-float-muted: ${u(N,25,y)};
  --oc-sdk-float-opacity: 86%;
  --oc-sdk-float-filter: blur(22px) brightness(1.15) saturate(1.2);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.09);
  --oc-sdk-float: 0 2px 6px -2px rgb(0 0 0 / 0.07), 0 16px 36px -10px rgb(0 0 0 / 0.16);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${u(N,8)};
  --oc-sdk-field-bg: ${u(cr,50,lr)};
  --oc-sdk-raised-bg: ${lr};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.2);
  --oc-sdk-trigger: 7%;
  --oc-sdk-trigger-hover: 10%;
  --oc-sdk-trigger-open: 12%;
  --oc-sdk-float-surface: ${lr};
  --oc-sdk-float-fg: ${fn};
  --oc-sdk-float-muted: ${u(fn,25,y)};
  --oc-sdk-float-opacity: 78%;
  --oc-sdk-float-filter: blur(26px) brightness(0.56) saturate(1.65);
  --oc-sdk-float-edge: rgb(255 255 255 / 0.07);
  --oc-sdk-float: 0 2px 6px 0 rgb(0 0 0 / 0.18), 0 18px 44px -10px rgb(0 0 0 / 0.5);
}
@supports (color: rgb(from red r g b / 1)) {
  :root { --oc-sdk-ink: rgb(from ${cr} r g b / 1); --oc-sdk-float-surface: rgb(from ${cr} r g b / 1); }
  :root[data-oc-theme="dark"] { --oc-sdk-float-surface: rgb(from ${lr} r g b / 1); }
}
@supports (color: color(from red xyz-d65 calc(x * 1) y z)) {
  :root { --oc-sdk-danger-ink: ${N_("0.179 - y")}; --oc-sdk-danger-away: ${N_("y - 0.179")}; }
}`,Dc=(o)=>{let r=B(`status-${o}`,"currentColor");return`
.oc-sdk[data-tone="${o}"], .oc-sdk [data-tone="${o}"] { --oc-sdk-tone: ${r}; --oc-sdk-tone-text: ${B(`${o}-text`,"inherit")}; }`},T=(o)=>`calc(${o}rem / 14)`,ii=`
.oc-sdk { box-sizing: border-box; font-size: 0.875rem; line-height: 1.45; }
.oc-sdk *, .oc-sdk *::before, .oc-sdk *::after { box-sizing: border-box; }
.oc-sdk [hidden] { display: none; }
/* :where() keeps the reset at zero specificity so every primitive class below overrides it. */
:where(.oc-sdk) :where(button, input, textarea), :where(button.oc-sdk, input.oc-sdk, textarea.oc-sdk) { font: inherit; color: inherit; margin: 0; }
:where(.oc-sdk) :where(button), :where(button.oc-sdk) { cursor: pointer; background: none; border: 0; padding: 0; }
.oc-sdk button:disabled, button.oc-sdk:disabled, .oc-sdk[aria-disabled="true"], .oc-sdk [aria-disabled="true"] { opacity: .5; pointer-events: none; }

.oc-sdk-btn { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: ${T(8)}; height: ${T(32)}; padding: 0 ${T(12)}; border: 1px solid transparent; font-size: 0.875rem; font-weight: 500; line-height: 1; white-space: nowrap; }
.oc-sdk-btn[data-size="sm"] { gap: ${T(6)}; height: ${T(28)}; padding: 0 ${T(10)}; font-size: 0.8125rem; }
.oc-sdk-btn[data-size="xs"] { gap: ${T(4)}; height: ${T(24)}; padding: 0 ${T(8)}; font-size: 0.75rem; }
.oc-sdk-btn[data-loading="true"] { opacity: .5; pointer-events: none; }
.oc-sdk-btn .oc-sdk-spinner-ring { width: ${T(14)}; height: ${T(14)}; }
.oc-sdk-btn-state { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
.oc-sdk-btn[data-feedback] > .oc-sdk-btn-label { opacity: 0; }
.oc-sdk-announcer { position: fixed; inset: 0 auto auto 0; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.oc-sdk-field { display: flex; flex-direction: column; gap: ${T(4)}; min-width: 0; }
.oc-sdk-field-label { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-field-note { font-size: 0.75rem; }
.oc-sdk-input { display: block; width: 100%; min-width: 0; height: ${T(32)}; padding: 0 ${T(10)}; border: 0; font-size: 0.875rem; line-height: 1.45; appearance: none; }
textarea.oc-sdk-input { height: auto; padding: ${T(8)} ${T(10)}; resize: vertical; }

.oc-sdk-search { position: relative; min-width: 0; }
.oc-sdk-search .oc-sdk-input { padding-inline: ${T(34)}; }
.oc-sdk-search-icon { position: absolute; inset-inline-start: ${T(11)}; top: 50%; transform: translateY(-50%); pointer-events: none; }
.oc-sdk-search-clear { position: absolute; inset-inline-end: ${T(4)}; top: 50%; transform: translateY(-50%); display: none; align-items: center; justify-content: center; width: ${T(24)}; height: ${T(24)}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-clear { display: inline-flex; }

.oc-sdk-select { position: relative; display: flex; flex-direction: column; gap: ${T(4)}; min-width: 0; }
.oc-sdk-trigger { display: inline-flex; align-items: center; gap: ${T(6)}; align-self: flex-start; width: auto; max-width: 100%; min-width: 0; height: ${T(28)}; padding: 0 ${T(10)}; border: 1px solid transparent; font-size: 0.8125rem; text-align: start; }
.oc-sdk-trigger-value { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-trigger-chevron { flex: 0 0 auto; }
.oc-sdk-popup { position: fixed; z-index: 50; display: flex; flex-direction: column; min-width: ${T(160)}; max-width: calc(100vw - ${T(16)}); max-height: min(${T(320)}, calc(100vh - ${T(16)})); overflow: auto; padding: ${T(4)}; border: 1px solid transparent; }
.oc-sdk-popup-search { flex: 0 0 auto; padding: ${T(2)} ${T(2)} ${T(4)}; }
.oc-sdk-popup-search .oc-sdk-input { height: ${T(28)}; font-size: 0.8125rem; }
.oc-sdk-option { display: flex; align-items: center; gap: ${T(8)}; width: 100%; min-height: ${T(28)}; padding: ${T(4)} ${T(8)}; font-size: 0.8125rem; text-align: start; }
.oc-sdk-option-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-option-hint { flex: 0 0 auto; font-size: 0.75rem; }
.oc-sdk-option-check { flex: 0 0 auto; display: inline-flex; width: ${T(14)}; visibility: hidden; }
.oc-sdk-option[aria-selected="true"] > .oc-sdk-option-check { visibility: visible; }
.oc-sdk-popup-empty { padding: ${T(8)}; font-size: 0.8125rem; }

.oc-sdk-check { display: inline-flex; align-items: flex-start; gap: ${T(8)}; width: 100%; text-align: start; }
.oc-sdk-check-box { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: ${T(14)}; height: ${T(14)}; margin-top: ${T(3)}; border: 1px solid transparent; }
.oc-sdk-check-box > svg { display: none; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box > svg { display: block; }
.oc-sdk-check-thumb { flex: 0 0 auto; position: relative; width: ${T(28)}; height: ${T(16)}; margin-top: ${T(2)}; --oc-sdk-thumb-travel: ${T(12)}; }
.oc-sdk-check-thumb:dir(rtl) { --oc-sdk-thumb-travel: ${T(-12)}; }
.oc-sdk-check-thumb::after { content: ""; position: absolute; top: ${T(2)}; inset-inline-start: ${T(2)}; width: ${T(12)}; height: ${T(12)}; }
.oc-sdk-check-text { display: flex; flex-direction: column; min-width: 0; }
.oc-sdk-check-label { font-size: 0.875rem; }
.oc-sdk-check-desc { font-size: 0.75rem; }

.oc-sdk-tabs { position: relative; display: inline-flex; gap: ${T(2)}; padding: ${T(2)}; max-width: 100%; overflow: auto; }
.oc-sdk-tab { display: inline-flex; align-items: center; gap: ${T(6)}; height: ${T(28)}; padding: 0 ${T(10)}; border: 1px solid transparent; font-size: 0.8125rem; font-weight: 500; white-space: nowrap; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tab { position: relative; height: ${T(24)}; }
.oc-sdk-tabs-indicator { position: absolute; top: 0; left: 0; border: 1px solid transparent; pointer-events: none; }
.oc-sdk-tab-count { font-size: 0.75rem; font-variant-numeric: tabular-nums; }

.oc-sdk-badge { display: inline-flex; align-items: center; padding: ${T(1)} ${T(6)}; font-size: ${T(11)}; font-weight: 500; line-height: ${T(16)}; white-space: nowrap; }

.oc-sdk-list { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.oc-sdk-row { display: flex; align-items: center; gap: ${T(8)}; width: 100%; min-height: ${T(28)}; padding: ${T(4)} ${T(8)}; text-align: start; }
.oc-sdk-row-lead { flex: 0 0 auto; width: ${T(64)}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
.oc-sdk-row-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-row-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-meta { flex: 0 0 auto; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-list-empty { padding: ${T(16)} ${T(8)}; text-align: center; font-size: 0.8125rem; }

.oc-sdk-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${T(4)}; padding: ${T(40)} ${T(16)}; text-align: center; }
.oc-sdk-empty-title { margin: 0; font-size: 0.8125rem; font-weight: 600; }
.oc-sdk-empty-body { margin: 0; max-width: 32rem; font-size: 0.8125rem; }
.oc-sdk-empty-action { margin-top: ${T(12)}; }

@keyframes oc-sdk-spin { to { transform: rotate(360deg); } }
.oc-sdk-spinner { display: inline-flex; align-items: center; gap: ${T(8)}; font-size: 0.8125rem; }
.oc-sdk-spinner-ring { width: ${T(16)}; height: ${T(16)}; border: 2px solid transparent; animation: oc-sdk-spin .8s linear infinite; }
.oc-sdk-spinner[data-size="sm"] .oc-sdk-spinner-ring { width: ${T(12)}; height: ${T(12)}; }

.oc-sdk-banner { display: flex; align-items: flex-start; gap: ${T(10)}; padding: ${T(10)} ${T(12)}; border: 1px solid transparent; }
.oc-sdk-banner-icon { flex: 0 0 auto; margin-top: ${T(1.5)}; }
.oc-sdk-banner-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: ${T(2)}; }
.oc-sdk-banner-title { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-banner-body { font-size: 0.8125rem; }
.oc-sdk-banner-action { flex: 0 0 auto; }

.oc-sdk-separator { display: flex; align-items: center; gap: ${T(8)}; width: 100%; margin: ${T(8)} 0; font-size: 0.75rem; }
.oc-sdk-separator::before, .oc-sdk-separator::after { content: ""; flex: 1 1 auto; height: 1px; }
.oc-sdk-separator[data-labeled="false"]::after { display: none; }
.oc-sdk-popup > .oc-sdk-separator { width: auto; margin: ${T(2)} ${T(-4)}; }

.oc-sdk-progress { display: flex; flex-direction: column; gap: ${T(4)}; min-width: 0; }
.oc-sdk-progress-label { display: flex; justify-content: space-between; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-progress-track { height: ${T(6)}; overflow: hidden; }
.oc-sdk-progress-fill { height: 100%; transform-origin: left; transition: transform 200ms ease-out; }
.oc-sdk-progress-fill:dir(rtl) { transform-origin: right; }
.oc-sdk-progress-value { display: inline-flex; align-items: center; gap: ${T(2)}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { font-weight: 600; }

.oc-sdk-menu { position: relative; display: inline-flex; }

.oc-sdk-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.oc-sdk-text img { display: block; max-width: 100%; margin: ${T(8)} 0; }

/* Under a finger the controls reach the app's touch sizes: rows and options 44px like its sheets, every other
   control at least 36px. Inputs keep 16px text, below which iOS zooms the page on focus. */
@media (pointer: coarse) {
  .oc-sdk-btn, .oc-sdk-input { height: ${T(40)}; }
  .oc-sdk-btn[data-size="sm"], .oc-sdk-btn[data-size="xs"], .oc-sdk-trigger, .oc-sdk-tab, .oc-sdk-tabs[data-track="true"] > .oc-sdk-tab, .oc-sdk-popup-search .oc-sdk-input { height: ${T(36)}; }
  .oc-sdk-input, .oc-sdk-popup-search .oc-sdk-input { font-size: max(16px, 0.875rem); }
  .oc-sdk-search-clear { width: ${T(36)}; height: ${T(36)}; inset-inline-end: 0; }
  .oc-sdk-row, .oc-sdk-option { min-height: ${T(44)}; }
  .oc-sdk-check { min-height: ${T(36)}; padding: ${T(8)} 0; }
  .oc-sdk-check-thumb { width: ${T(36)}; height: ${T(20)}; margin-top: 0; --oc-sdk-thumb-travel: ${T(16)}; }
  .oc-sdk-check-thumb:dir(rtl) { --oc-sdk-thumb-travel: ${T(-16)}; }
  .oc-sdk-check-thumb::after { width: ${T(16)}; height: ${T(16)}; }
}
`,P_=`${bi}
.oc-sdk { color: ${N}; font-family: ${_i}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { background-image: none; ${G_} }
.oc-sdk-mono { font-family: ${bn}; }
.oc-sdk-muted { color: ${y}; }
${Dc("success")}${Dc("warning")}${Dc("error")}${Dc("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${yc}; --oc-sdk-tone-text: ${M_}; }

.oc-sdk-btn { border-radius: ${lo}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${d_}; }
.oc-sdk-btn[data-variant="default"] { color: ${Yr}; background: ${N}; ${gr} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${u(N,90,Yr)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${u(N,83,Yr)}; }
.oc-sdk-btn[data-variant="secondary"], .oc-sdk-btn[data-variant="outline"] { background: ${u(N,7)}; color: ${N}; ${gr} }
.oc-sdk-btn[data-variant="outline"] { border-top-color: ${u(N,4)}; }
.oc-sdk-btn[data-variant="secondary"]:hover, .oc-sdk-btn[data-variant="outline"]:hover { background: ${u(N,11)}; }
.oc-sdk-btn[data-variant="secondary"]:active, .oc-sdk-btn[data-variant="outline"]:active, .oc-sdk-btn[data-variant="secondary"][aria-expanded="true"], .oc-sdk-btn[data-variant="outline"][aria-expanded="true"] { background: ${u(N,15)}; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; color: ${y}; }
.oc-sdk-btn[data-variant="ghost"]:hover, .oc-sdk-btn[data-variant="ghost"]:active, .oc-sdk-btn[data-variant="ghost"]:focus-visible, .oc-sdk-btn[data-variant="ghost"][aria-expanded="true"] { background: transparent; color: ${N}; }
.oc-sdk-btn[data-variant="destructive"] { background: transparent; color: ${jr}; ${gr} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: transparent; color: ${u(jr,78,N)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: transparent; color: ${u(jr,65,N)}; }
.oc-sdk-btn[data-variant="destructive-confirm"] { color: var(--oc-sdk-danger-ink); background: ${Mr}; ${gr} }
.oc-sdk-btn[data-variant="destructive-confirm"]:hover { background: ${u(Mr,90,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="destructive-confirm"]:active { background: ${u(Mr,80,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="default"]:focus-visible, .oc-sdk-btn[data-variant="destructive-confirm"]:focus-visible { outline-offset: 1.5px; }

.oc-sdk-field-note { color: ${y}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${jr}; }
.oc-sdk-input { border-radius: ${lo}; background: var(--oc-sdk-field-bg); color: ${fn}; caret-color: ${yc}; ${an(u(N,16))} }
.oc-sdk-input::placeholder { color: ${y}; }
.oc-sdk-input:hover:not(:focus) { background-image: none; }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${an(u(N,45),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${an(Mr,"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${bn}; }

.oc-sdk-search-icon, .oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${y}; }
.oc-sdk-search-clear { border-radius: ${d_}; color: ${y}; transition: color 150ms ease-out; }
.oc-sdk-search-clear:hover { background: transparent; color: ${N}; }

.oc-sdk-trigger { border-radius: ${lo}; background: ${Fr(N,"var(--oc-sdk-trigger)")}; color: ${N}; ${gr} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background: ${Fr(N,"var(--oc-sdk-trigger-hover)")}; }
.oc-sdk-trigger[aria-expanded="true"] { background: ${Fr(N,"var(--oc-sdk-trigger-open)")}; }
.oc-sdk-trigger-value[data-empty="true"] { color: ${y}; }
.oc-sdk-trigger-chevron { color: ${y}; }
.oc-sdk-popup { --surface-foreground: var(--oc-sdk-float-fg); --surface-muted-foreground: var(--oc-sdk-float-muted); border-color: var(--oc-sdk-float-edge); border-radius: ${I_(12)}; background: ${Fr("var(--oc-sdk-float-surface)","var(--oc-sdk-float-opacity)")}; -webkit-backdrop-filter: var(--oc-sdk-float-filter); backdrop-filter: var(--oc-sdk-float-filter); color: var(--oc-sdk-float-fg); box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: ${lo}; }
.oc-sdk-option[data-active="true"], .oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${g_}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${pn}; color: ${_n}; }
.oc-sdk-option-check { color: ${N}; }
.oc-sdk-option[data-destructive="true"] { color: ${jr}; }
.oc-sdk-option-hint { color: ${y}; }
.oc-sdk-popup-empty { color: ${y}; }

.oc-sdk-check-box { border-color: ${u(N,40,Xc)}; border-radius: ${I_(4)}; color: ${Yr}; transition: background 150ms ease-out, border-color 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-box { border-color: ${u(N,65,Xc)}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { background: ${N}; border-color: transparent; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${u(N,16)}; transition: background 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-thumb { background: ${u(N,22)}; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${y}; transition: transform 160ms ease-out, background 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${N}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { background: ${Yr}; transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
button.oc-sdk-check:focus-visible { box-shadow: none; outline: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { background-image: none; outline: 1.5px solid ${u(N,60)}; outline-offset: 1.5px; }
.oc-sdk-check-desc { color: ${y}; }

.oc-sdk-tabs { border-radius: ${Jr}; }
.oc-sdk-tabs[data-track="true"] { background: ${u(N,4)}; box-shadow: none; }
.oc-sdk-tab { border-radius: ${lo}; color: ${y}; transition: color 150ms ease-out; }
.oc-sdk-tab:hover { color: ${N}; }
.oc-sdk-tab[aria-selected="true"] { color: ${_n}; background: ${pn}; border-color: transparent; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${N}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); }
.oc-sdk-tabs-indicator { border-radius: ${lo}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); transition: transform 160ms ease-out, width 160ms ease-out; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tabs-indicator:not([hidden]) ~ .oc-sdk-tab[aria-selected="true"] { background: transparent; ${gr} }
.oc-sdk-tab-count { color: ${y}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${u(N,6)}; color: ${y}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${u("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: ${lo}; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${g_}; }
.oc-sdk-row[aria-selected="true"] { background: ${pn}; color: ${_n}; }
.oc-sdk-list { border-radius: ${lo}; }
.oc-sdk-list:focus-visible:not(:has(> [data-active="true"])), .oc-sdk-list:focus-visible > .oc-sdk-row[data-active="true"] { ${G_} }
.oc-sdk-row-lead { font-family: ${bn}; color: ${y}; }
.oc-sdk-row-sub { color: ${y}; }
.oc-sdk-row-meta { color: ${y}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${y}; }

.oc-sdk-empty-body { color: ${y}; }

.oc-sdk-spinner { color: ${y}; }
.oc-sdk-spinner-ring { border-color: ${u("currentColor",24)}; border-top-color: currentColor; border-radius: 9999px; }

.oc-sdk-banner { border-color: transparent; border-radius: ${Jr}; background: ${u("var(--oc-sdk-tone)",8)}; }
.oc-sdk-banner-icon { color: var(--oc-sdk-tone); }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-icon ~ .oc-sdk-banner-text > .oc-sdk-banner-title { color: ${N}; }
.oc-sdk-banner-body { color: ${y}; }

.oc-sdk-separator { color: ${y}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${u(Xc,40)}; }

.oc-sdk-progress-label { color: ${y}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${u(N,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${yc}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${B("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${B("success-text","inherit")}; }

.oc-sdk-text a { color: ${M_}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: ${lo}; border: 1px solid ${u(Xc,60)}; }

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
`,po=`
${kt}
${ii}
${P_}`;var u_=`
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
`;var Ti=1500,Si=800,Mn=240,l_=110,xi=280,Oi=160,Wc=32,ki=760,bo="build",w_={running:"运行中",waiting:"待批准",idle:"空闲",error:"失败",unknown:"未知"},$_="节点正在等待批准或表单答复；再次运行会再发一次任务",Ai=document.querySelector("#root"),Hc=tn(),Fc=!1,Jc=null,q=null,G=null,Tn=!1,L_="",Zc="",Qc=null,I=new Set,Bc=null,qc=null,X_=0,Vn=15000,Co=null,dn=0,Uo=null,wo=null,mn=0,Pr=[],So=!1,$o=[],Wn=null,vc="",_c=new Map,co=null,In=!1,Sn=!1,nr=null,D_="",Z=null,Gn=!1,xn=!1,pr=null,y_="",_r=null,sr=null,ec="",On=!1,zc=null,kn,Qr,Kc,Nn,jo,Pn,ot,rt,br,ho,lc,ur,un,Br,wn,cc,tc,ct,e,To,tt,Eo,wr,nt,pt,Er,qr,vr,Oo,Qo,Yo,_t,bt,tr,ir,go,io,$n,yo,Vo,Lo,Tr,xo,Ao,it,An,ar,Xo,mo,er,Mo,jc,ko,Bo,qo,K,l,Ro,fr,Ln,bc,Do,Nr,$r,at,oc;function x(o,r){let c=document.createElement("div");if(o)c.className=o;if(r!==void 0)c.textContent=r;return c}function j(o,r){let c=document.createElement("span");if(o)c.className=o;if(r!==void 0)c.textContent=r;return c}function L(o,r){let c=document.createElement("button");return c.type="button",c.className=r,c.textContent=o,c}function Zo(o,r){let c=document.createElement("label");c.className="bp-field";let t=document.createElement("span");return t.textContent=o,c.append(t,r),c}function Ri(){Hc.onDirectory((o)=>{Jc=o}),Hc.onReady((o)=>{nn(o,document.documentElement);let r=o.surface==="page";if(document.documentElement.classList.toggle("bp-surface-panel",!r),o.directory!==void 0)Jc=o.directory;if(Fc)return;if(Fc=!0,Ui(),Z_(),ob(),!r)Hc.setHeight(ki).catch(()=>{return});ao(),window.setInterval(()=>{ao()},Ti),window.setInterval(()=>{li()},Si)})}async function v(o,r,c){let t=await Hc.serviceRequest({method:o,path:r,body:c===void 0?void 0:JSON.stringify(c)}),n=null;if(t.body)try{n=JSON.parse(t.body)}catch{n=null}return{status:t.status,json:n}}function oo(o){if(o&&typeof o==="object"){let r=o,c=typeof r.code==="string"?r.code:"",t=typeof r.message==="string"?r.message:"";if(c&&t)return`${c}（${t}）`;if(c)return c;if(t)return t}return String(o)}function ro(o,r){if(o&&typeof o.error==="string"&&o.error)return o.detail?`${o.error}：${o.detail}`:o.error;return`HTTP ${r}`}function Ui(){let o=document.createElement("style");o.textContent=u_,document.head.append(o),kn=x("bp-root");let r=x("bp-top"),c=x("bp-brand");c.append(j("bp-brand-mark"),j("bp-brand-title","Blueprint"));let t=x("bp-actions");Pn=L("+ 新建独立节点","bp-btn bp-btn-primary"),ot=L("全部启动","bp-btn"),rt=L("全部停止","bp-btn"),br=L("回收站 (0)","bp-btn"),br.title="打开回收站",Qr=j("bp-live"),Qr.dataset.live="false",Kc=j("bp-dot"),Kc.dataset.status="idle",Nn=j("bp-live-count","0"),Qr.append(Kc,j("bp-live-label","LIVE"),Nn),t.append(Pn,ot,rt,br,Qr),r.append(c,t),jo=x("bp-banner"),jo.hidden=!0;let n=x("bp-body");ho=document.createElement("aside"),ho.className="bp-detail",ho.hidden=!0;let _=x("bp-detail-head"),i=x("bp-detail-titlerow");lc=j("bp-dot"),lc.dataset.status="idle",ur=document.createElement("h2"),ur.className="bp-detail-title",qr=L("×","bp-icon-btn"),qr.title="关闭详情",qr.setAttribute("aria-label","关闭详情"),i.append(lc,ur,qr),un=x("bp-detail-status"),Br=x("bp-detail-error"),Br.hidden=!0,wn=x("bp-detail-error-text"),cc=L("重试","bp-btn bp-btn-primary bp-sm"),cc.title="清除失败状态并重新发送节点任务",Br.append(wn,cc),tc=x("bp-detail-prompt");let f=x("bp-detail-model");ct=x("bp-detail-model-text","当前模型：默认模型");let s=x("bp-detail-model-row");e=document.createElement("select"),e.className="bp-input bp-model-select",e.setAttribute("aria-label","切换节点模型"),To=document.createElement("select"),To.className="bp-input bp-variant-select",To.setAttribute("aria-label","切换思考强度"),s.append(e,To),f.append(ct,s);let a=x("bp-detail-model bp-detail-agent");tt=x("bp-detail-model-text",`当前类型：${bo}`);let E=x("bp-detail-model-row");Eo=document.createElement("select"),Eo.className="bp-input bp-model-select",Eo.setAttribute("aria-label","切换节点类型（OpenCode agent）"),E.append(Eo),a.append(tt,E);let S=x("bp-detail-actions");wr=L("运行","bp-btn bp-btn-primary bp-sm"),nt=L("停止","bp-btn bp-sm"),pt=L("编辑","bp-btn bp-sm"),Er=L("删除节点","bp-btn bp-btn-danger bp-sm"),S.append(wr,nt,pt,Er),vr=x("bp-detail-edit"),vr.hidden=!0,Oo=document.createElement("input"),Oo.type="text",Oo.className="bp-input",Oo.maxLength=120,Oo.autocomplete="off",Oo.setAttribute("aria-label","节点名称"),Qo=document.createElement("textarea"),Qo.className="bp-textarea",Qo.rows=3,Qo.setAttribute("aria-label","任务描述"),Yo=x("bp-detail-edit-error"),Yo.hidden=!0;let R=x("bp-detail-actions");_t=L("保存","bp-btn bp-btn-primary bp-sm"),bt=L("取消","bp-btn bp-sm"),R.append(_t,bt),vr.append(Zo("名称",Oo),Zo("任务描述",Qo),Yo,R),tr=x("bp-delete-confirm"),tr.hidden=!0;let g=document.createElement("label");g.className="bp-check",ir=document.createElement("input"),ir.type="checkbox",g.append(ir,j("","同时删除 OpenCode 会话")),tr.append(g,x("bp-delete-confirm-hint","节点会进入回收站，可在回收站恢复。")),_.append(i,un,Br,tc,vr,f,a,S,tr),go=x("bp-pending"),go.hidden=!0,xo=x("bp-messages"),io=x("bp-liveout"),io.hidden=!0;let P=x("bp-liveout-head");$n=j("bp-liveout-title","实时输出"),P.append($n),yo=x("bp-liveout-tools"),yo.hidden=!0,Lo=document.createElement("details"),Lo.className="bp-liveout-reason",Lo.hidden=!0;let $=document.createElement("summary");$.textContent="思考过程",Tr=x("bp-liveout-reason-body"),Lo.append($,Tr),Vo=x("bp-liveout-text"),io.append(P,yo,Lo,Vo);let X=x("bp-composer");Ao=document.createElement("textarea"),Ao.className="bp-textarea",Ao.rows=2,Ao.placeholder="给这个节点发消息…（Ctrl+Enter 发送）",Ao.setAttribute("aria-label","发送给节点的消息"),it=L("发送","bp-btn bp-btn-primary"),X.append(Ao,it),ho.append(_,go,xo,io,X),An=x("bp-canvas-wrap"),ar=x("bp-canvas"),Xo=document.createElementNS("http://www.w3.org/2000/svg","svg"),Xo.setAttribute("class","bp-edges"),Xo.style.display="none",mo=x("bp-nodes"),ar.append(Xo,mo),er=x("bp-empty"),er.hidden=!0;let D=x("bp-empty-card"),Go=L("新建独立节点","bp-btn bp-btn-primary");D.append(x("bp-empty-title","画布还是空的"),x("bp-empty-sub","新建一个节点，把一句话交给一个 agent，让它开始工作。"),Go),er.append(D),An.append(ar,er),n.append(ho,An),Mo=x("bp-modal-backdrop"),Mo.hidden=!0;let No=x("bp-modal");No.setAttribute("role","dialog"),No.setAttribute("aria-modal","true"),jc=x("bp-modal-title","新建节点"),jc.id="bp-modal-title",ko=document.createElement("input"),ko.type="text",ko.className="bp-input",ko.placeholder="例如：调研登录流程",ko.maxLength=120,ko.autocomplete="off",Bo=document.createElement("textarea"),Bo.className="bp-textarea",Bo.rows=4,Bo.placeholder="节点启动时会把这个任务描述发给 agent…",qo=document.createElement("select"),qo.className="bp-input",K=document.createElement("select"),K.className="bp-input",K.setAttribute("aria-label","节点类型（OpenCode agent）"),l=document.createElement("select"),l.className="bp-input",l.setAttribute("aria-label","模型"),Ro=document.createElement("select"),Ro.className="bp-input",Ro.setAttribute("aria-label","思考强度"),Ro.disabled=!0,fr=x("bp-modal-error"),fr.hidden=!0;let eo=x("bp-modal-actions");Ln=L("取消","bp-btn"),bc=L("创建","bp-btn bp-btn-primary"),eo.append(Ln,bc),No.append(jc,Zo("名称",ko),Zo("任务描述",Bo),Zo("父节点",qo),Zo("节点类型",K),Zo("模型",l),Zo("思考强度",Ro),fr,eo),Mo.append(No),Do=x("bp-modal-backdrop"),Do.hidden=!0;let Wo=x("bp-modal bp-trash-modal");Wo.setAttribute("role","dialog"),Wo.setAttribute("aria-modal","true");let Ho=x("bp-trash-head");Ho.append(x("bp-modal-title","回收站")),oc=L("×","bp-icon-btn"),oc.title="关闭回收站",oc.setAttribute("aria-label","关闭回收站"),Ho.append(oc),Nr=x("bp-trash-list");let Fo=x("bp-trash-foot"),xr=x("bp-trash-foot-row"),Po=document.createElement("label");Po.className="bp-check",$r=document.createElement("input"),$r.type="checkbox",Po.append($r,j("","同时删除 OpenCode 会话")),at=L("清空回收站","bp-btn bp-btn-danger bp-sm"),xr.append(Po,at),Fo.append(xr,x("bp-delete-confirm-hint","「彻底删除」和「清空回收站」会遵循这个勾选项；「恢复」不受影响。")),Wo.append(Ho,Nr,Fo),Do.append(Wo),kn.append(r,jo,n,Mo,Do),Ai.replaceChildren(kn),hi(Go)}function hi(o){Pn.addEventListener("click",K_),o.addEventListener("click",K_),ot.addEventListener("click",()=>void H_("start-all")),rt.addEventListener("click",()=>void H_("stop-all")),qr.addEventListener("click",()=>ft()),wr.addEventListener("click",()=>{if(G)Zr(G,"run")}),cc.addEventListener("click",()=>{if(G)Zr(G,"run")}),nt.addEventListener("click",()=>{if(G)Zr(G,"stop")}),pt.addEventListener("click",Bi),_t.addEventListener("click",()=>void Un()),bt.addEventListener("click",Rn),Oo.addEventListener("keydown",(r)=>{if(r.key==="Enter")r.preventDefault(),Un();else if(r.key==="Escape")r.preventDefault(),Rn()}),Qo.addEventListener("keydown",(r)=>{if(r.key==="Enter"&&(r.ctrlKey||r.metaKey))r.preventDefault(),Un();else if(r.key==="Escape")r.preventDefault(),Rn()}),Er.addEventListener("click",Zi),ir.addEventListener("change",()=>Ji()),br.addEventListener("click",vi),oc.addEventListener("click",hn),at.addEventListener("click",()=>void ca()),Do.addEventListener("mousedown",(r)=>{if(r.target===Do)hn()}),it.addEventListener("click",()=>void z_()),Ao.addEventListener("keydown",(r)=>{if(r.key==="Enter"&&(r.ctrlKey||r.metaKey))r.preventDefault(),z_()}),mo.addEventListener("click",(r)=>{let c=r.target;if(!c)return;let n=c.closest("[data-node-id]")?.dataset.nodeId;if(!n)return;let _=c.closest("[data-action]");if(_){let i=_.dataset.action;if(i==="run")Zr(n,"run");else if(i==="stop")Zr(n,"stop");return}Dn(n)}),mo.addEventListener("keydown",(r)=>{if(r.key!=="Enter"&&r.key!==" ")return;let c=r.target;if(!c||c.closest("[data-action]"))return;let n=c.closest("[data-node-id]")?.dataset.nodeId;if(!n)return;r.preventDefault(),Dn(n)}),ar.addEventListener("click",(r)=>{if(r.target===ar||r.target===mo)ft()}),e.addEventListener("change",()=>{q_(""),V_()}),To.addEventListener("change",()=>void V_()),Eo.addEventListener("change",()=>void Xi()),l.addEventListener("change",()=>B_()),Ln.addEventListener("click",Yc),bc.addEventListener("click",()=>void gn()),Mo.addEventListener("mousedown",(r)=>{if(r.target===Mo)Yc()}),ko.addEventListener("keydown",(r)=>{if(r.key==="Enter")r.preventDefault(),gn()}),Bo.addEventListener("keydown",(r)=>{if(r.key==="Enter"&&(r.ctrlKey||r.metaKey))r.preventDefault(),gn()}),document.addEventListener("keydown",(r)=>{if(r.key==="Escape"&&!Mo.hidden)r.preventDefault(),Yc();else if(r.key==="Escape"&&!Do.hidden)r.preventDefault(),hn()})}function Xn(){let o=Bc??qc?.text??null,r=Bc?"error":qc?.kind??"error";if(!o){jo.hidden=!0,jo.textContent="",delete jo.dataset.kind;return}jo.hidden=!1,jo.textContent=o,jo.dataset.kind=r}function nc(o){if(Bc===o)return;Bc=o,Xn()}function w(o,r="error",c=6000){qc={text:o,kind:r},Xn(),window.clearTimeout(X_),X_=window.setTimeout(()=>{qc=null,Xn()},c)}async function ao(){if(!Fc||Tn)return;Tn=!0;try{let o;try{o=await v("GET","/state")}catch(r){nc(`服务不可用：${oo(r)}`);return}if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.nodes))nc(null),Lr({nodes:o.json.nodes,liveCount:typeof o.json.liveCount==="number"?o.json.liveCount:0,...typeof o.json.trashCount==="number"?{trashCount:o.json.trashCount}:{}});else{let r=o.json??{};if(nc(`读取状态失败：${ro(r,o.status)}`),Array.isArray(r.nodes))Lr({nodes:r.nodes,liveCount:typeof r.liveCount==="number"?r.liveCount:0,...typeof(o.json??{}).trashCount==="number"?{trashCount:o.json.trashCount}:{}})}if(G){await st(G);let r=q?.nodes.find((c)=>c.id===G);if(r&&(r.pendingCount??0)>0)await yi(G);else Di()}}finally{Tn=!1}}function Lr(o){if(q=o,Nn.textContent=String(o.liveCount),Qr.dataset.live=o.liveCount>0?"true":"false",Kc.dataset.status=o.liveCount>0?"running":"idle",typeof o.trashCount==="number")mn=o.trashCount,ib();if(G&&!o.nodes.some((c)=>c.id===G))ft();let r=o.nodes.length>0;er.hidden=r,mo.hidden=!r,Xo.style.display=r?"":"none",Ci(o),Io(),Y()}function j_(o){let r=new Map(o.map((a)=>[a.id,a])),c=[...o].sort((a,E)=>a.createdAt-E.createdAt),t=new Map,n=(a,E)=>{let S=t.get(a.id);if(S!==void 0)return S;let R=0;if(a.parentId&&r.has(a.parentId)&&!E.has(a.id))E.add(a.id),R=1+n(r.get(a.parentId),E);return t.set(a.id,R),R},_=new Map,i=new Map,f=0,s=0;for(let a of c){let E=n(a,new Set),S=_.get(E)??0;_.set(E,S+1);let R=Wc+S*xi,g=Wc+E*Oi;i.set(a.id,{x:R,y:g,depth:E}),f=Math.max(f,R+Mn),s=Math.max(s,g+l_)}return{placed:i,width:f?f+Wc:0,height:s?s+Wc:0}}function Ci(o){let r=JSON.stringify(o.nodes.map((a)=>[a.id,a.title,a.prompt,a.parentId,a.status,a.pendingCount??0,a.waitingReason??null,a.agent??bo,a.error??null]));if(r===L_)return;L_=r;let{placed:c,width:t,height:n}=j_(o.nodes),_=Math.max(t,1),i=Math.max(n,1);ar.style.width=`${_}px`,ar.style.height=`${i}px`,Xo.setAttribute("width",String(_)),Xo.setAttribute("height",String(i)),Xo.setAttribute("viewBox",`0 0 ${_} ${i}`),Xo.replaceChildren();let f="http://www.w3.org/2000/svg",s=new Map(o.nodes.map((a)=>[a.id,a]));for(let a of o.nodes){if(!a.parentId)continue;let E=c.get(a.parentId),S=c.get(a.id);if(!E||!S)continue;let R=E.x+Mn/2,g=E.y+l_,P=S.x+Mn/2,$=S.y,X=g+($-g)/2,D=document.createElementNS(f,"path");D.setAttribute("d",`M ${R} ${g} V ${X} H ${P} V ${$}`);let Go=a.status==="running"||s.get(a.parentId)?.status==="running";D.setAttribute("class",Go?"bp-edge bp-edge-live":"bp-edge"),Xo.append(D)}mo.replaceChildren();for(let a of o.nodes){let E=c.get(a.id);if(!E)continue;mo.append(gi(a,E.x,E.y))}}function gi(o,r,c){let t=x("bp-node");if(t.dataset.nodeId=o.id,t.dataset.status=o.status,t.style.left=`${r}px`,t.style.top=`${c}px`,t.tabIndex=0,o.id===G)t.classList.add("bp-selected");let n=x("bp-node-head"),_=j("bp-dot");_.dataset.status=o.status;let i=j("bp-node-title",o.title);i.title=o.title;let f=o.agent||bo,s=j("bp-agent-badge",`[${f}]`);if(s.title=`节点类型：${v_(f)}`,n.append(_,i,s),o.status==="waiting"){let X=j("bp-wait-badge",`待批准 ${o.pendingCount??0}`);X.title=o.waitingReason?`等待：${o.waitingReason}`:"等待批准或表单答复",n.append(X)}let a=Y_(o),E=x("bp-node-status",a);if(o.status==="error"&&o.error)E.title=o.error;let S=o.prompt.replace(/\s+/g," ").trim(),R=x("bp-node-prompt",S||"（无任务描述）");R.title=o.prompt.trim();let g=x("bp-node-actions"),P=L(o.status==="error"?"重试":"运行","bp-mini bp-mini-run");P.dataset.action="run";let $=L("停止","bp-mini bp-mini-stop");return $.dataset.action="stop",g.append(P,$),t.append(n,E,R,g),t}function Y_(o){if(o.status==="waiting"){let r=o.pendingCount??0,c=o.waitingReason?` · ${o.waitingReason}`:"";return`${w_.waiting}${r>0?` (${r})`:""}${c}`}return w_[o.status]??o.status}function Y(){let o=new Map((q?.nodes??[]).map((S)=>[S.id,S]));for(let S of mo.querySelectorAll(".bp-node")){let R=S.dataset.nodeId??"",g=o.get(R),P=g?.status==="running",$=g?.status==="waiting",X=S.querySelector('[data-action="run"]'),D=S.querySelector('[data-action="stop"]');if(X)X.textContent=g?.status==="error"?"重试":"运行",X.disabled=P||I.has(`run:${R}`),X.title=$?$_:g?.status==="error"&&g.error?g.error:"";if(D)D.disabled=!P||I.has(`stop:${R}`)}let r=G?o.get(G):void 0,c=r?.status==="running",t=r?.status==="waiting",n=r?Uo===r.id:!1,_=r?I.has(`edit:${r.id}`):!1;wr.textContent=r?.status==="error"?"重试":"运行",wr.disabled=!r||c||I.has(`run:${G}`),wr.title=t?$_:r?.status==="error"?"清除失败状态并重新发送节点任务":"",cc.disabled=!r||I.has(`run:${G??""}`),nt.disabled=!r||!c||I.has(`stop:${G}`),pt.disabled=!r||n||_,Er.disabled=!r||I.has(`del:${G}`),_t.disabled=!n||_,bt.disabled=_,it.disabled=!r||I.has("say");let i=r?I.has(`model:${r.id}`):!1,f=Array.isArray(co)&&co.length>0,s=Xr(Dr(e.value));e.disabled=!r||i||!f,To.disabled=!r||i||!s||s.variants.length===0;let a=r?I.has(`agent:${r.id}`):!1;Eo.disabled=!r||a||!Array.isArray(Z)||Z.length===0;let E=I.has("start-all")||I.has("stop-all");ot.disabled=E,rt.disabled=E}function F_(){for(let o of mo.querySelectorAll(".bp-node"))o.classList.toggle("bp-selected",o.dataset.nodeId===G)}function Dn(o){if(G===o)return;Sr(),ln(),G=o,Zc="",Qc=null,Ao.value="",Hn(),Kn(),ho.hidden=!1,xo.replaceChildren(x("bp-msg-empty","加载消息中…")),F_(),Io(),Y(),st(o)}function ft(){if(G===null&&ho.hidden)return;Sr(),ln(),G=null,Zc="",Qc=null,Ao.value="",Hn(),Kn(),ho.hidden=!0,xo.replaceChildren(),F_(),Y()}function Io(){let o=q?.nodes.find((_)=>_.id===G);if(!o){if(!G)ho.hidden=!0;return}ho.hidden=!1,lc.dataset.status=o.status,ur.textContent=o.title,ur.title=o.title,un.textContent=Y_(o);let r=o.status==="error";if(Br.hidden=!r,r)wn.textContent=o.error||"节点执行失败";let c=o.prompt.trim();tc.textContent=c||"（无任务描述）",tc.classList.toggle("bp-placeholder",!c);let t=Uo===o.id;if(!t&&Uo!==null)ln();if(ur.hidden=t,tc.hidden=t,vr.hidden=!t,t)rc();if(Co&&Co.nodeId!==o.id)Sr();let n=_b(o.id);if(Er.textContent=n?"再点一次确认删除":"删除节点",tr.hidden=!n,Co!==null&&!n)Sr();if(Ni(o),Li(o),nb(o)){if(sr!==o.id)Kn()}else{let _=zc==="running"||zc==="waiting";if(_r||sr===o.id){if(pb(),_)st(o.id)}}zc=o.status,Y()}function yn(o){return JSON.stringify([o.providerID,o.id])}function Xr(o){if(!o||!Array.isArray(co))return null;return co.find((r)=>r.providerID===o.providerID&&r.id===o.id)??null}function J_(o){return`${o.providerID} / ${o.name||o.id}`}function Mi(o){if(!o)return"默认模型";let r=Xr(o),c=r?r.name||r.id:o.id;return o.variant?`${c} · ${o.variant}`:c}function Dr(o){if(!o)return null;try{let r=JSON.parse(o);if(Array.isArray(r)&&typeof r[0]==="string"&&typeof r[1]==="string")return{providerID:r[0],id:r[1]}}catch{}return null}async function Z_(o=!1){if(Sn)return;if(In&&!o)return;Sn=!0;try{let r=await v("GET","/models");if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.models))co=r.json.models,In=!0,nr=null;else co=null,nr=ro(r.json??{},r.status)}catch(r){co=null,nr=oo(r)}finally{if(Sn=!1,!Mo.hidden)Q_();if(!ho.hidden)Io()}}function Q_(){if(!l)return;let o=l.value;l.replaceChildren();let r=document.createElement("option");if(r.value="",Array.isArray(co)){r.textContent="默认（跟随 OpenCode）",l.disabled=!1,l.append(r);for(let c of co){let t=document.createElement("option");t.value=yn(c),t.textContent=J_(c),t.title=`${c.providerID}/${c.id}`,l.append(t)}if(l.value=o,l.value!==o)l.value=""}else if(nr!==null)r.textContent="模型列表加载失败（将使用默认模型）",l.disabled=!0,l.append(r),l.value="";else r.textContent="加载模型列表中…",l.disabled=!0,l.append(r),l.value="";B_()}function B_(){if(!Ro)return;let o=Dr(l.value),r=Xr(o),c=r&&Array.isArray(r.variants)?r.variants:[];Ro.replaceChildren();let t=document.createElement("option");t.value="",t.textContent="默认",Ro.append(t);for(let n of c){let _=document.createElement("option");_.value=n.id,_.textContent=n.id,Ro.append(_)}Ro.value="",Ro.disabled=!o||!r||c.length===0}function di(){l.value="",Q_()}function Ii(){let o=Dr(l.value);if(!o)return null;let r=Ro.value||void 0;return r?{...o,variant:r}:o}function Gi(o){return JSON.stringify([o.id,o.model??null,Array.isArray(co)?co.map((r)=>[r.providerID,r.id,r.name,r.variants.map((c)=>c.id).join("|")]):null,nr])}function q_(o){let r=Xr(Dr(e.value)),c=r&&Array.isArray(r.variants)?r.variants:[];To.replaceChildren();let t=document.createElement("option");t.value="",t.textContent="默认",To.append(t);for(let n of c){let _=document.createElement("option");_.value=n.id,_.textContent=n.id,To.append(_)}if(o&&!c.some((n)=>n.id===o)){let n=document.createElement("option");n.value=o,n.textContent=o,To.append(n)}To.value=o}function Ni(o){let r=o.model??null;if(ct.textContent=`当前模型：${Mi(r)}`,ct.title=r?`${r.providerID}/${r.id}${r.variant?" · "+r.variant:""}`:"跟随 OpenCode 默认模型",I.has(`model:${o.id}`))return;let c=Gi(o),t=r?yn(r):"",n=r?.variant??"";if(c!==D_){D_=c,e.replaceChildren();let s=document.createElement("option");if(s.value="",s.textContent=Array.isArray(co)?"默认模型":nr!==null?"模型列表加载失败":"默认模型（加载中…）",e.append(s),Array.isArray(co))for(let a of co){let E=document.createElement("option");E.value=yn(a),E.textContent=J_(a),E.title=`${a.providerID}/${a.id}`,e.append(E)}if(r&&!Xr(r)){let a=document.createElement("option");a.value=t,a.textContent=`${r.providerID} / ${r.id}`,e.append(a)}if(e.value=t,e.value!==t)e.value="";q_(n)}let _=I.has(`model:${o.id}`),i=Xr(Dr(e.value)),f=i&&Array.isArray(i.variants)?i.variants:[];e.disabled=!Array.isArray(co)||co.length===0||_,To.disabled=_||!i||f.length===0}function Pi(){let o=Dr(e.value);if(!o)return null;let r=To.value||void 0;return r?{...o,variant:r}:o}async function V_(){let o=G;if(!o)return;let r=`model:${o}`;if(I.has(r))return;if(!Array.isArray(co)){w("模型列表尚未加载，无法切换模型","error"),Io();return}let c=Pi();I.add(r),Y();try{let t=await v("POST",`/nodes/${encodeURIComponent(o)}/model`,{model:c});if(t.status>=200&&t.status<300){let n=t.json?.node;if(n&&n.id===o&&q){let _=q.nodes.map((i)=>i.id===o?{...i,model:n.model??null}:i);Lr({nodes:_,liveCount:q.liveCount})}ao()}else w(`切换模型失败：${ro(t.json??{},t.status)}`,"error")}catch(t){w(`切换模型失败：${oo(t)}`,"error")}finally{I.delete(r),Io(),Y()}}function v_(o){let r=Array.isArray(Z)?Z.find((c)=>c.id===o):null;if(r&&r.name&&r.name!==o)return`${r.name} (${o})`;return o}function e_(o){return o.name&&o.name!==o.id?`${o.name} (${o.id})`:o.id}async function ob(o=!1){if(xn)return;if(Gn&&!o)return;xn=!0;try{let r=await v("GET","/agents");if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.agents))Z=r.json.agents,Gn=!0,pr=null;else Z=null,pr=ro(r.json??{},r.status)}catch(r){Z=null,pr=oo(r)}finally{if(xn=!1,!Mo.hidden)rb();if(!ho.hidden)Io()}}function rb(){if(!K)return;let o=K.value;if(K.replaceChildren(),Array.isArray(Z)&&Z.length>0){K.disabled=!1;for(let c of Z){let t=document.createElement("option");t.value=c.id,t.textContent=e_(c),t.title=`节点类型（OpenCode agent）：${c.id}`,K.append(t)}let r=o||bo;if(K.value=r,K.value!==r){if(K.value=bo,K.value!==bo)K.value=Z[0]?.id??""}}else if(pr!==null){let r=document.createElement("option");r.value=bo,r.textContent="agent 列表加载失败（将使用 build）",K.disabled=!0,K.append(r),K.value=bo}else{let r=document.createElement("option");r.value=bo,r.textContent="加载节点类型中…",K.disabled=!0,K.append(r),K.value=bo}}function ui(){K.value=bo,rb(),K.value=bo}function wi(){return K.value||bo}function $i(o){return JSON.stringify([o.id,o.agent??bo,Array.isArray(Z)?Z.map((r)=>[r.id,r.name]):null,pr])}function Li(o){let r=o.agent||bo;if(tt.textContent=`当前类型：${v_(r)}`,tt.title=`节点类型（OpenCode agent）：${r}`,I.has(`agent:${o.id}`))return;let c=$i(o);if(c!==y_){if(y_=c,Eo.replaceChildren(),Array.isArray(Z))for(let n of Z){let _=document.createElement("option");_.value=n.id,_.textContent=e_(n),_.title=`节点类型（OpenCode agent）：${n.id}`,Eo.append(_)}if(!Array.isArray(Z)||!Z.some((n)=>n.id===r)){let n=document.createElement("option");n.value=r,n.textContent=pr!==null&&!Array.isArray(Z)?`${r}（类型列表加载失败）`:r,Eo.append(n)}}if(Eo.value!==r)Eo.value=r;let t=I.has(`agent:${o.id}`);Eo.disabled=t||!Array.isArray(Z)||Z.length===0}async function Xi(){let o=G;if(!o)return;let r=`agent:${o}`;if(I.has(r))return;if(!Array.isArray(Z)){w("节点类型列表尚未加载，无法切换","error"),Io();return}let c=Eo.value;I.add(r),Y();try{let t=await v("POST",`/nodes/${encodeURIComponent(o)}/agent`,{agent:c});if(t.status>=200&&t.status<300){let n=t.json?.node;if(n&&n.id===o&&q){let _=q.nodes.map((i)=>i.id===o?{...i,agent:n.agent??c}:i);Lr({nodes:_,liveCount:q.liveCount})}ao()}else w(`切换节点类型失败：${ro(t.json??{},t.status)}`,"error")}catch(t){w(`切换节点类型失败：${oo(t)}`,"error")}finally{I.delete(r),Io(),Y()}}function Hn(){if($o=[],Wn=null,vc="",_c.clear(),go)go.replaceChildren(),go.hidden=!0}function Di(){if($o.length===0&&vc===""&&Wn===null)return;Hn()}async function yi(o){let r;try{r=await v("GET",`/nodes/${encodeURIComponent(o)}/pending`)}catch(c){nc(`服务不可用：${oo(c)}`);return}if(G!==o)return;if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.pending))$o=r.json.pending,Wn=o,cb();else if(r.status!==404)w(`读取待办失败：${ro(r.json??{},r.status)}`,"error")}function cb(){let o=JSON.stringify($o);if(o===vc)return;if(vc=o,go.replaceChildren(),go.hidden=$o.length===0,$o.length===0)return;go.append(x("bp-pending-title",`待处理（${$o.length}）`));for(let r of $o)go.append(r.kind==="permission"?Vi(r):zi(r))}function Vi(o){let r=x("bp-pending-card");r.dataset.pendingKind="permission",r.dataset.pendingId=o.id;let c=x("bp-pending-head");if(c.append(j("bp-pending-kind","权限请求"),j("bp-pending-action",o.action||"unknown")),r.append(c),o.message)r.append(x("bp-pending-msg",o.message));let t=Array.isArray(o.resources)?o.resources:[];if(t.length>0){let s=x("bp-pending-resources");for(let a of t)s.append(x("bp-pending-resource",String(a)));r.append(s)}let n=x("bp-pending-actions"),_=L("批准 (once)","bp-btn bp-btn-primary bp-sm");_.addEventListener("click",()=>void pc(o,{decision:"once"}));let i=L("总是允许 (always)","bp-btn bp-sm");i.addEventListener("click",()=>void pc(o,{decision:"always"}));let f=L("拒绝 (reject)","bp-btn bp-btn-danger bp-sm");return f.addEventListener("click",()=>void pc(o,{decision:"reject"})),n.append(_,i,f),r.append(n),r}function m_(o){if(o===void 0||o===null)return"";if(Array.isArray(o))return o.map(String).join(",");return String(o)}function zn(o,r){if(o.hidden)return!1;if(!Array.isArray(o.when)||o.when.length===0)return!0;for(let c of o.when){if(!c||typeof c.key!=="string")continue;let t=m_(r[c.key])===m_(c.value);if(c.op==="eq"&&!t)return!1;if(c.op==="neq"&&t)return!1}return!0}function tb(o){let r={};for(let c of o)r[c.field.key]=c.read();return r}function mi(o,r){if(o.type==="boolean")return r.checked;if(o.type==="multiselect")return Array.from(r.selectedOptions).map((t)=>t.value);return r.value}function Wi(o,r,c,t){let n=x("bp-form-field");n.dataset.fieldKey=r.key;let _=r.title||r.key,i=c[r.key]!==void 0?c[r.key]:r.default;if(r.type==="external"){if(n.append(x("bp-form-label",`${_}（外部内容，无需填写）`)),r.description)n.append(x("bp-form-desc",r.description));if(typeof r.url==="string"&&r.url){let E=document.createElement("a");E.href=r.url,E.target="_blank",E.rel="noreferrer",E.textContent=r.url,E.className="bp-form-link",n.append(E)}return null}let f;if(r.type==="boolean"){let E=document.createElement("label");E.className="bp-form-check";let S=document.createElement("input");if(S.type="checkbox",S.checked=i===!0,E.append(S,j("",_)),n.append(E),r.description)n.append(x("bp-form-desc",r.description));f=S}else{let E=document.createElement("label");if(E.className="bp-form-label",E.textContent=`${_}${r.required?" *":""}`,n.append(E),r.type==="string"&&Array.isArray(r.options)&&r.options.length>0){let S=document.createElement("select");S.className="bp-input";let R=document.createElement("option");R.value="",R.textContent=r.required?"请选择…":"（不填写）",S.append(R);for(let P of r.options){let $=document.createElement("option");if($.value=String(P.value),$.textContent=P.label||P.value,P.description)$.title=P.description;S.append($)}let g=typeof i==="string"?i:"";if(S.value=g,S.value!==g)S.value="";f=S}else if(r.type==="multiselect"){let S=document.createElement("select");S.className="bp-input",S.multiple=!0;let R=Array.isArray(r.options)?r.options:[];S.size=Math.min(Math.max(R.length,2),5);let g=new Set(Array.isArray(i)?i.map(String):[]);for(let P of R){let $=document.createElement("option");if($.value=String(P.value),$.textContent=P.label||P.value,P.description)$.title=P.description;$.selected=g.has(String(P.value)),S.append($)}f=S}else if(r.type==="number"||r.type==="integer"){let S=document.createElement("input");if(S.type="number",S.className="bp-input",S.step=r.type==="integer"?"1":"any",typeof r.minimum==="number")S.min=String(r.minimum);if(typeof r.maximum==="number")S.max=String(r.maximum);S.value=typeof i==="number"||typeof i==="string"?String(i):"",f=S}else{let S=document.createElement("input");if(S.type=r.format==="email"?"email":r.format==="uri"?"url":r.format==="date"?"date":r.format==="date-time"?"datetime-local":"text",S.className="bp-input",r.placeholder)S.placeholder=r.placeholder;if(typeof r.minLength==="number")S.minLength=r.minLength;if(typeof r.maxLength==="number")S.maxLength=r.maxLength;S.value=typeof i==="string"?i:"",f=S}if(n.append(f),r.description)n.append(x("bp-form-desc",r.description))}let s;s={field:r,wrap:n,read:()=>mi(r,f)};let a=()=>{let E=_c.get(o)??{};E[r.key]=s.read(),_c.set(o,E);let S={};for(let R of t)S[R.field.key]=R.read();S[r.key]=s.read();for(let R of t)R.wrap.hidden=!zn(R.field,S)};return f.addEventListener("input",a),f.addEventListener("change",a),t.push(s),s}function Hi(o){let r={},c=tb(o);for(let t of o){let n=t.field;if(!zn(n,c))continue;let _=n.title||n.key,i=c[n.key];if(n.type==="string"){let f=typeof i==="string"?i:i===void 0||i===null?"":String(i);if(f===""){if(n.required)return{answer:r,error:`请填写「${_}」`};continue}r[n.key]=f}else if(n.type==="number"||n.type==="integer"){let f=typeof i==="string"?i.trim():i===void 0||i===null?"":String(i);if(f===""){if(n.required)return{answer:r,error:`请填写「${_}」`};continue}let s=Number(f);if(!Number.isFinite(s))return{answer:r,error:`「${_}」必须是数字`};if(n.type==="integer"&&!Number.isInteger(s))return{answer:r,error:`「${_}」必须是整数`};r[n.key]=s}else if(n.type==="boolean")r[n.key]=i===!0;else if(n.type==="multiselect"){let f=Array.isArray(i)?i.map(String):[];if(f.length===0){if(n.required)return{answer:r,error:`请至少选择一项「${_}」`};continue}r[n.key]=f}else if(typeof i==="string"&&i!=="")r[n.key]=i;else if(n.required)return{answer:r,error:`请填写「${_}」`}}return{answer:r}}function zi(o){let r=o.form??{id:o.id,title:o.title??"",fields:[]},c=r.title||o.title||o.id,t=x("bp-pending-card");t.dataset.pendingKind="form",t.dataset.pendingId=o.id;let n=x("bp-pending-head");n.append(j("bp-pending-kind","表单"),j("bp-pending-action",c)),t.append(n);let _=_c.get(o.id)??{},i=[],f=x("bp-form-fields"),s=Array.isArray(r.fields)?r.fields:[];for(let g of s){if(!g||typeof g.key!=="string"||g.hidden)continue;let P=Wi(o.id,g,_,i);if(P)f.append(P.wrap)}if(i.length===0)f.append(x("bp-form-desc","这个表单没有可填写的字段，可直接提交。"));let a=tb(i);for(let g of i)g.wrap.hidden=!zn(g.field,a);t.append(f);let E=x("bp-pending-actions"),S=L("提交","bp-btn bp-btn-primary bp-sm");S.addEventListener("click",()=>{let g=Hi(i);if(g.error){w(`表单「${c}」：${g.error}`,"error");return}pc(o,{body:{answer:g.answer}})});let R=L("取消表单","bp-btn bp-sm");return R.addEventListener("click",()=>void pc(o,{cancel:!0})),E.append(S,R),t.append(E),t}function Ki(o,r){for(let c of go.querySelectorAll(".bp-pending-card"))if(c.dataset.pendingKind===o&&c.dataset.pendingId===r)return c;return null}function W_(o,r,c){let t=Ki(o,r);if(!t)return;for(let n of t.querySelectorAll("button, input, select"))n.disabled=c;t.classList.toggle("bp-pending-busy",c)}async function pc(o,r){let c=G;if(!c)return;let t=`reply:${o.kind}:${o.id}`;if(I.has(t))return;I.add(t),W_(o.kind,o.id,!0);let n={kind:o.kind,id:o.id,...r};try{let _=await v("POST",`/nodes/${encodeURIComponent(c)}/reply`,n);if(_.status>=200&&_.status<300){if(G===c){if($o=$o.filter((f)=>!(f.kind===o.kind&&f.id===o.id)),_c.delete(o.id),cb(),q?.nodes.find((f)=>f.id===c))Io()}ao()}else w(`提交失败：${ro(_.json??{},_.status)}`,"error")}catch(_){w(`提交失败：${oo(_)}`,"error")}finally{I.delete(t),W_(o.kind,o.id,!1),Y()}}function nb(o){return o.status==="running"||o.status==="waiting"||(o.pendingCount??0)>0}function Kn(){if(_r=null,sr=null,ec="",zc=null,io)io.hidden=!0,io.scrollTop=0;if(yo)yo.replaceChildren();if(Vo)Vo.textContent="",Vo.classList.remove("bp-placeholder-text");if(Tr)Tr.textContent="";if(Lo)Lo.hidden=!0}function pb(){if(_r=null,sr=null,ec="",io)io.hidden=!0;if(yo)yo.replaceChildren();if(Vo)Vo.textContent="",Vo.classList.remove("bp-placeholder-text");if(Tr)Tr.textContent="";if(Lo)Lo.hidden=!0}async function li(){if(!Fc||On)return;let o=G;if(!o)return;let r=q?.nodes.find((c)=>c.id===o);if(!r||!nb(r)){if(_r||sr)pb();return}On=!0;try{let c;try{c=await v("GET",`/nodes/${encodeURIComponent(o)}/live`)}catch{return}if(G!==o)return;if(c.status>=200&&c.status<300&&c.json&&typeof c.json==="object"){if(_r=c.json,sr=o,ji(),_r.status==="idle"&&r.status!=="idle")ao()}}finally{On=!1}}function ji(){let o=_r,r=sr;if(!o||!r||G!==r)return;let c=o.current??{text:"",reasoning:"",tools:[]},t=Array.isArray(c.tools)?c.tools:[],n=typeof c.text==="string"?c.text:"",_=typeof c.reasoning==="string"?c.reasoning:"",i=typeof o.status==="string"?o.status:"";io.hidden=!1,$n.textContent=i==="waiting"?"实时输出（等待批准/答复）":"实时输出";let f=JSON.stringify([r,i,n,_,t.map((E)=>[E.name,E.state,E.detail??""])]);if(f===ec)return;let s=io.scrollHeight-io.scrollTop-io.clientHeight<48;ec=f,yo.hidden=t.length===0,yo.replaceChildren();for(let E of t){let S=x("bp-liveout-tool");S.dataset.state=E.state;let R=E.name||"tool";S.textContent=`[tool] ${R} ${E.state}${E.detail?" · "+E.detail:""}`,S.title=S.textContent,yo.append(S)}Lo.hidden=_==="",Tr.textContent=_;let a=!n&&t.length===0&&!_;if(Vo.textContent=a?"等待模型输出…":n,Vo.classList.toggle("bp-placeholder-text",a),s)io.scrollTop=io.scrollHeight}async function st(o){let r;try{r=await v("GET",`/nodes/${encodeURIComponent(o)}/messages`)}catch(c){nc(`服务不可用：${oo(c)}`);return}if(G!==o)return;if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.messages))Yi(o,r.json.messages);else if(r.status!==404)w(`读取消息失败：${ro(r.json??{},r.status)}`,"error")}function Yi(o,r){let c=JSON.stringify(r),t=Qc===o;if(t&&c===Zc)return;let n=!t||xo.scrollHeight-xo.scrollTop-xo.clientHeight<48;if(Zc=c,Qc=o,xo.replaceChildren(),r.length===0){xo.append(x("bp-msg-empty","还没有消息。点击「运行」让节点开始工作，或在下方发送消息。"));return}for(let _ of r)xo.append(Fi(_));if(n)xo.scrollTop=xo.scrollHeight}function Fi(o){let r=o.role==="user"||o.role==="assistant"?o.role:"other",c=x(`bp-msg bp-msg-${r}`),t=x("bp-bubble"),n=typeof o.text==="string"?o.text:"",_=Array.isArray(o.tools)?o.tools:[];if(n)t.append(x("bp-msg-text",n));for(let i of _)t.append(x("bp-tool",`[tool] ${i}`));if(!n&&_.length===0)t.append(x("bp-tool","…"));return c.append(t),c}async function Zr(o,r){let c=`${r}:${o}`;if(I.has(c))return;I.add(c),Y();let t=q?.nodes.find((f)=>f.id===o),n=r==="run"&&t?.status==="error",_=r==="stop"?"stop":n?"retry":"start",i=r==="stop"?"停止":n?"重试":"启动";try{let f=await v("POST",`/nodes/${encodeURIComponent(o)}/${_}`);if(!(f.status>=200&&f.status<300))w(`${i}失败：${ro(f.json??{},f.status)}`,"error")}catch(f){w(`${i}失败：${oo(f)}`,"error")}finally{I.delete(c),Y(),ao()}}async function H_(o){if(I.has("start-all")||I.has("stop-all"))return;I.add(o),Y();let r=o==="start-all"?"全部启动":"全部停止";try{let c=await v("POST",`/${o}`);if(c.status>=200&&c.status<300){let n=((c.json??{}).results??[]).filter((_)=>!_.ok);if(n.length>0){let _=n[0],i=`${_.title??_.id}：${_.error??"失败"}${_.detail?" — "+_.detail:""}`;w(`${r}：${n.length} 个节点失败（${i}）`,"warn",8000)}}else w(`${r}失败：${ro(c.json??{},c.status)}`,"error")}catch(c){w(`${r}失败：${oo(c)}`,"error")}finally{I.delete(o),Y(),ao()}}async function z_(){let o=G;if(!o)return;let r=Ao.value.trim();if(!r){Ao.focus();return}if(I.has("say"))return;I.add("say"),Y();try{let c=await v("POST",`/nodes/${encodeURIComponent(o)}/say`,{text:r});if(c.status>=200&&c.status<300){if(G===o)Ao.value="";await st(o),ao()}else w(`发送失败：${ro(c.json??{},c.status)}`,"error")}catch(c){w(`发送失败：${oo(c)}`,"error")}finally{I.delete("say"),Y()}}function Sr(){if(Co===null)return;Co=null,window.clearTimeout(dn),Er.textContent="删除节点",tr.hidden=!0,ir.checked=!1}function _b(o){return Co!==null&&Co.nodeId===o&&Date.now()<Co.expireAt}function bb(){window.clearTimeout(dn),dn=window.setTimeout(()=>{let o=Co;if(!o||Date.now()<o.expireAt)return;Sr()},Vn+50)}function Ji(){if(!Co)return;Co.expireAt=Date.now()+Vn,bb()}function Zi(){let o=G;if(!o)return;if(_b(o)){let r=ir.checked;Sr(),Qi(o,r);return}Co={nodeId:o,expireAt:Date.now()+Vn},bb(),ir.checked=!1,tr.hidden=!1,Er.textContent="再点一次确认删除"}async function Qi(o,r){let c=`del:${o}`;if(I.has(c))return;I.add(c),Y();try{let t=await v("DELETE",`/nodes/${encodeURIComponent(o)}`,{deleteSession:r});if(t.status>=200&&t.status<300){let n=t.json??{};if(typeof n.sessionDeleteError==="string"&&n.sessionDeleteError)w(`节点已移入回收站，但删除 OpenCode 会话失败：${n.sessionDeleteError}`,"warn",8000);if(G===o)ft();if(ao(),!Do.hidden)ic()}else w(`删除失败：${ro(t.json??{},t.status)}`,"error")}catch(t){w(`删除失败：${oo(t)}`,"error")}finally{I.delete(c),Y()}}function ln(){if(Uo=null,wo=null,Yo)Yo.hidden=!0,Yo.textContent=""}function rc(){if(!Yo)return;Yo.hidden=!wo,Yo.textContent=wo??""}function Bi(){let o=G;if(!o)return;let r=q?.nodes.find((c)=>c.id===o);if(!r)return;Sr(),Uo=o,wo=null,Oo.value=r.title,Qo.value=r.prompt,Io(),Y(),Oo.focus()}function Rn(){if(Uo===null)return;Uo=null,wo=null,Io(),Y()}async function Un(){let o=Uo;if(!o)return;let r=`edit:${o}`;if(I.has(r))return;let c=Oo.value.trim();if(!c){wo="节点名称不能为空",rc(),Y(),Oo.focus();return}I.add(r),wo=null,rc(),Y();try{let t=await v("PATCH",`/nodes/${encodeURIComponent(o)}`,{title:c,prompt:Qo.value.trim()}),n=t.json?.node;if(t.status>=200&&t.status<300&&n&&n.id===o){if(Uo===o)Uo=null,wo=null;if(q){let _=q.nodes.map((i)=>i.id===o?{...i,title:n.title,prompt:n.prompt}:i);Lr({...q,nodes:_})}ao()}else if(Uo===o)wo=`保存失败：${ro(t.json??{},t.status)}`,rc()}catch(t){if(Uo===o)wo=`保存失败：${oo(t)}`,rc()}finally{I.delete(r),Y()}}function ib(){if(!br)return;br.textContent=`回收站 (${mn})`,br.title="打开回收站"}function qi(o){if(typeof o!=="number"||!Number.isFinite(o))return"";let r=new Date(o),c=(t)=>String(t).padStart(2,"0");return`${r.getFullYear()}-${c(r.getMonth()+1)}-${c(r.getDate())} ${c(r.getHours())}:${c(r.getMinutes())}:${c(r.getSeconds())}`}function vi(){Do.hidden=!1,vo(),ic()}function hn(){Do.hidden=!0}async function ic(){let o;try{o=await v("GET","/trash")}catch(r){w(`读取回收站失败：${oo(r)}`,"error");return}if(!(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.items))){w(`读取回收站失败：${ro(o.json??{},o.status)}`,"error");return}Pr=o.json.items,mn=Pr.length,ib(),vo()}function vo(){if(!Nr)return;if(Nr.replaceChildren(),Pr.length===0)Nr.append(x("bp-trash-empty","回收站是空的"));else for(let o of Pr)Nr.append(ei(o));at.disabled=So||Pr.length===0,$r.disabled=So}function ei(o){let r=x("bp-trash-item");r.dataset.trashId=o.id;let c=x("bp-trash-item-head"),t=j("bp-trash-item-title",o.title);t.title=o.title,c.append(t);let n=x("bp-trash-item-meta"),_=j("",`删除时间：${qi(o.deletedAt)}`);_.title=String(o.deletedAt);let i=j("",o.sessionId?"已绑定 OpenCode 会话":"未绑定会话");if(o.sessionId)i.title=o.sessionId;n.append(_,i);let f=x("bp-trash-item-actions"),s=L("恢复","bp-btn bp-btn-primary bp-sm");s.disabled=So,s.addEventListener("click",()=>void oa(o.id));let a=L("彻底删除","bp-btn bp-btn-danger bp-sm");return a.disabled=So,a.addEventListener("click",()=>void ra(o.id)),f.append(s,a),r.append(c,n,f),r}async function oa(o){if(So)return;So=!0,vo();try{let r=await v("POST",`/trash/${encodeURIComponent(o)}/restore`);if(r.status>=200&&r.status<300)await ic(),ao();else w(`恢复失败：${ro(r.json??{},r.status)}`,"error")}catch(r){w(`恢复失败：${oo(r)}`,"error")}finally{So=!1,vo()}}async function ra(o){if(So)return;let r=$r.checked;So=!0,vo();try{let c=await v("DELETE",`/trash/${encodeURIComponent(o)}`,{deleteSession:r});if(c.status>=200&&c.status<300){let t=c.json??{};if(typeof t.sessionDeleteError==="string"&&t.sessionDeleteError)w(`节点已彻底删除，但删除 OpenCode 会话失败：${t.sessionDeleteError}`,"warn",8000);await ic(),ao()}else w(`彻底删除失败：${ro(c.json??{},c.status)}`,"error")}catch(c){w(`彻底删除失败：${oo(c)}`,"error")}finally{So=!1,vo()}}async function ca(){if(So||Pr.length===0)return;let o=$r.checked;So=!0,vo();try{let r=await v("POST","/trash/empty",{deleteSession:o});if(r.status>=200&&r.status<300){let c=r.json??{},t=Array.isArray(c.sessionDeleteErrors)?c.sessionDeleteErrors.length:0;if(t>0)w(`回收站已清空：移除 ${c.removed??0} 个节点，删除 ${c.sessionsDeleted??0} 个会话，${t} 个会话删除失败`,"warn",8000);await ic(),ao()}else w(`清空回收站失败：${ro(r.json??{},r.status)}`,"error")}catch(r){w(`清空回收站失败：${oo(r)}`,"error")}finally{So=!1,vo()}}function K_(){if(ab(),ko.value="",Bo.value="",jc.textContent="新建节点",ta(),qo.value="",di(),ui(),Mo.hidden=!1,window.setTimeout(()=>ko.focus(),0),!In||nr!==null)Z_(!0);if(!Gn||pr!==null)ob(!0)}function Yc(){Mo.hidden=!0}function ab(){fr.hidden=!0,fr.textContent=""}function Cn(o){fr.hidden=!1,fr.textContent=o}function ta(){let o=[...q?.nodes??[]].sort((t,n)=>t.createdAt-n.createdAt);qo.replaceChildren();let r=document.createElement("option");r.value="",r.textContent="无（独立节点）",qo.append(r);let{placed:c}=j_(o);for(let t of o){let n=document.createElement("option");n.value=t.id;let _=c.get(t.id)?.depth??0;n.textContent=`${"  ".repeat(_)}${_>0?"↳ ":""}${t.title}`,qo.append(n)}}async function gn(){if(I.has("create"))return;let o=ko.value.trim();if(!o){Cn("请填写节点名称"),ko.focus();return}ab(),I.add("create"),bc.disabled=!0;try{let r={title:o,prompt:Bo.value.trim(),parentId:qo.value||null};if(Jc)r.directory=Jc;r.agent=wi();let c=Ii();if(c)r.model=c;let t=await v("POST","/nodes",r),n=t.json&&t.json.node&&typeof t.json.node.id==="string"?t.json.node.id:null;if(t.status>=200&&t.status<300&&n){Yc();let _=t.json.node,i=q?.nodes??[],f=i.some((s)=>s.id===n)?i:[...i,{..._,status:_.status??"idle"}];Lr({nodes:f,liveCount:q?.liveCount??0}),Dn(n),ao()}else Cn(`创建失败：${ro(t.json??{},t.status)}`)}catch(r){Cn(`创建失败：${oo(r)}`)}finally{I.delete("create"),bc.disabled=!1}}Ri();})();
