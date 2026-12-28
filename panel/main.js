(()=>{var C="openchamber.sdk",G=1;var A_=`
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
`;function hn(o){let r=o.documentElement;if(r.hasAttribute("data-oc-scrollbar-activity"))return;r.setAttribute("data-oc-scrollbar-activity","");let c=new WeakMap;o.addEventListener("scroll",(_)=>{let p=_.target===o?r:_.target;if(!(p instanceof Element))return;if(!p.hasAttribute("data-oc-scrolling"))p.setAttribute("data-oc-scrolling","");let b=c.get(p);if(b!==void 0)clearTimeout(b);c.set(p,setTimeout(()=>{c.delete(p),p.removeAttribute("data-oc-scrolling")},1000))},{capture:!0,passive:!0})}var qT=`(${hn.toString()})(document);`;var h_=128,U_=65536;var np=128;var fp=65536;var sr=1024;var sc=1024;class S extends Error{code;constructor(o,r){super(r);this.name="HostRequestError",this.code=o}}var Y=(o,r=1024)=>{if(!o.trim()||o.length>r)throw new S("HOST_REJECTED",`Identity must contain 1 to ${r} characters.`)};var Un=8000,Rn=192000,sn=120000;var lT=(o)=>{let r=[],c=0,_=0;return{push:(p)=>{r.push(p),_+=p.length;while(_-c>o&&r.length>1){let b=r.shift();_-=b?.length??0,c=0}},pull:(p)=>{let b=0;while(b<p.length&&r.length>0){let f=r[0],a=Math.min(p.length-b,f.length-c);if(p.set(f.subarray(c,c+a),b),b+=a,c+=a,c>=f.length)r.shift(),_-=f.length,c=0}p.fill(0,b)},clear:()=>{r.length=0,c=0,_=0}}},Cn=({isEnabled:o,envelope:r,nextId:c,send:_,postClose:p})=>{let b=null;return{open:async()=>{if(b)throw new S("HOST_REJECTED","The microphone is already open in this frame.");if(!o())throw new S("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let x=globalThis.AudioContext;if(!(x instanceof Function))throw new S("UNSUPPORTED","This frame has no Web Audio.");let O=new x;if(O.sampleRate<Un||O.sampleRate>Rn)throw O.close().catch(()=>{return}),new S("UNSUPPORTED",`Audio at ${O.sampleRate} Hz is not supported.`);let k=O.state==="suspended"?O.resume().catch(()=>{return}):void 0,h=lT(Math.round(O.sampleRate/4)),N=O.createScriptProcessor(1024,1,1);N.onaudioprocess=(D)=>h.pull(D.outputBuffer.getChannelData(0));let $=O.createMediaStreamDestination();N.connect($);let w=new Set,V={queue:h,endedListeners:w,release:()=>{N.onaudioprocess=null,N.disconnect(),h.clear();for(let D of $.stream.getTracks())D.stop();O.close().catch(()=>{return})}};b=V;try{let D=await _({...r,type:"microphone-open",id:c(),payload:{sampleRate:O.sampleRate}},sn);if(!D||!("opened"in D)||D.opened!==!0)throw new S("HOST_REJECTED","Host did not open the microphone.");if(await k,b!==V)throw new S("DISCONNECTED","The microphone closed while it was opening.")}catch(D){if(b===V)b=null;throw V.release(),p(),D}return{stream:$.stream,close:()=>{if(b!==V)return;b=null,V.release(),p()},onEnded:(D)=>{return w.add(D),()=>{w.delete(D)}}}},handleMessage:(x)=>{if(x.type==="microphone-audio"){b?.queue.push(x.payload.samples);return}let O=b;if(!O)return;b=null,O.release();for(let k of O.endedListeners)try{k(x.payload.reason)}catch(h){console.error(h)}},release:()=>{if(!b)return;p(),b.release(),b=null}}};var Nn=/^[a-z][a-z0-9-]{0,39}$/;var Gn=(o)=>Object(o)===o&&!Array.isArray(o),R_=(o,r)=>Object.keys(o).every((c)=>r.includes(c)),gn=(o)=>String(o)===o&&o.length>=1&&o.length<=60,In=(o)=>String(o)===o&&o.length>=1&&o.length<=80,Mn=(o)=>{if(!Array.isArray(o)||o.length>4)return!1;let r=new Set;for(let c of o){if(!Gn(c)||!Nn.test(c.id)||!gn(c.label))return!1;if(c.disabled!==void 0&&c.disabled!==!0&&c.disabled!==!1)return!1;if(r.has(c.id))return!1;if(r.add(c.id),c.kind==="button"){if(!R_(c,["kind","id","label","disabled"]))return!1;continue}if(c.kind!=="select"||!R_(c,["kind","id","label","value","options","disabled"]))return!1;if(!In(c.value)||!Array.isArray(c.options)||c.options.length<1||c.options.length>16)return!1;let _=new Set;for(let p of c.options){if(!Gn(p)||!R_(p,["value","label"])||!In(p.value)||!gn(p.label)||_.has(p.value))return!1;_.add(p.value)}if(!_.has(c.value))return!1}return!0};var Tp=60,wn=(o)=>{if(o===null||o===void 0)return{ok:!0,summary:null};if(typeof o!=="string")return{ok:!1,message:`Status summary must be a string of 1 to ${Tp} characters, or null.`};let r=o.trim();if(r.length===0)return{ok:!0,summary:null};if(r.length>Tp)return{ok:!1,message:`Status summary must be at most ${Tp} characters.`};return{ok:!0,summary:r}},Pn=(o,r,c,_)=>({setStatusSummary:(p)=>{let b=_();if(b===void 0)return c("UNSUPPORTED","This host does not support status summaries.");let f=wn(p);if(!f.ok)return c("HOST_REJECTED",f.message);return o({channel:C,v:G,type:"status-summary",id:r(),payload:{summary:f.summary,scope:b}})}});var $n=["{id}","{segment}","{segments+}"];var za=new Set($n);var un=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var Qa=new Set(un);var Ep=20000000,ap=256;var s_=(o)=>("bytes"in o)?o.bytes.byteLength:o.content.length,Ln=(o,r)=>{if(o.path!==r.path||o.readOnly!==r.readOnly)return!1;if(o.encoding==="text"||r.encoding==="text")return o.encoding==="text"&&r.encoding==="text"&&o.content===r.content;if(o.bytes.byteLength!==r.bytes.byteLength)return!1;for(let c=0;c<o.bytes.byteLength;c+=1)if(o.bytes[c]!==r.bytes[c])return!1;return!0};var Vn=128,Dn=256,Wn=86400000,Xn=(o,r)=>String(o)===o&&o.length>0&&o.length<=r,C_=(o)=>o!==null&&o!==void 0&&Object(o)===o&&Xn(o.providerID,Vn)&&Xn(o.modelID,Dn),E0=(o)=>Boolean(o&&"model"in o&&(o.model===null||C_(o.model))),yn=(o,r,c,_)=>({pickModel:async(p={})=>{if(!_())return c("UNSUPPORTED","This OpenChamber cannot show its model picker to extensions.");let b=p.current;if(b!==void 0&&!C_(b))return c("HOST_REJECTED","current needs a providerID and a modelID.");let f=await o({channel:C,v:G,type:"pick-model",id:r(),payload:b?{current:{providerID:b.providerID,modelID:b.modelID}}:{}},Wn);if(!E0(f))return c("HOST_REJECTED","Host did not return a model choice.");return f.model}});var G_=120,g_=500,I_=128,Hn=(o)=>Boolean(o&&"delivered"in o&&(o.delivered===!0||o.delivered===!1&&("reason"in o)&&o.reason==="extension-disabled")),zn=(o,r,c,_)=>({notify:async(p)=>{if(!_())return c("UNSUPPORTED","This host does not support extension notifications.");let b=p.title.trim();if(!b||b.length>G_)return c("HOST_REJECTED",`Notification title must contain 1 to ${G_} characters.`);let f={title:b};if(p.body!==void 0){let E=p.body.trim();if(!E||E.length>g_)return c("HOST_REJECTED",`Notification body must contain 1 to ${g_} characters.`);f.body=E}if(p.tag!==void 0){let E=p.tag.trim();if(!E||E.length>I_)return c("HOST_REJECTED",`Notification tag must contain 1 to ${I_} characters.`);f.tag=E}if(p.showWhenFocused!==void 0)f.showWhenFocused=p.showWhenFocused;let a=await o({channel:C,v:G,type:"notify",id:r(),payload:f});if(!Hn(a))return c("HOST_REJECTED","Host did not return a notification result.");return a}});var Kn=/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;var a0=new Set(["prototype","constructor"]),xp=(o)=>o!==null&&o!==void 0&&Object(o)!==o&&String(o)===o,N_=(o)=>o===!0||o===!1,x0=(o)=>xp(o)||Number.isFinite(o)||N_(o);var vr=(o)=>xp(o)&&Kn.test(o)&&!a0.has(o);var dn=(o)=>{if(o===null||o===void 0||Array.isArray(o)||Object(o)!==o)return!1;let r=Object.getPrototypeOf(o);return r===null||r===Object.prototype},er=(o)=>{if(!dn(o))return!1;let r=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,c])=>c.enumerable);if(r.length>32)return!1;if(!r.every(([c,_])=>("value"in _)&&vr(c)&&x0(_.value)))return!1;return new TextEncoder().encode(JSON.stringify(o)).byteLength<=65536},M_=(o)=>{if(!dn(o))return!1;let r=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,c])=>c.enumerable);for(let[c,_]of r){if(!("value"in _))return!1;if(c==="options"){if(_.value!==void 0&&!er(_.value))return!1}else if(c==="unset"){if(_.value!==void 0){if(!Array.isArray(_.value)||_.value.length>32)return!1;if(!_.value.every((p)=>xp(p)&&vr(p)))return!1}}else if(c==="replace"){if(_.value!==void 0&&!N_(_.value))return!1}else return!1}return!0},t0=(o)=>Array.isArray(o)&&o.length<=32&&o.every((r)=>xp(r)&&vr(r)),tp=(o)=>Boolean(o&&"kind"in o&&o.kind==="opencode-plugin-options"&&er(o.options)&&t0(o.secretsSet)&&(o.applied===void 0||N_(o.applied)));var Jn={channel:C,v:G},Yn=(o)=>o.applied===void 0?{options:o.options,secretsSet:o.secretsSet}:{options:o.options,secretsSet:o.secretsSet,applied:o.applied},O0=(o)=>{if(Array.isArray(o))return!1;let r=Object.getPrototypeOf(o);return r===null||r===Object.prototype},i0=(o)=>Object(o)!==o&&String(o)===o,Zn=({send:o,nextId:r,refuse:c,hostSupportsOptions:_,emit:p})=>{let b=new Set,f=null;return{calls:{getOpenCodePluginOptions:async()=>{if(!_())return c("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");let E=await o({...Jn,type:"opencode-plugin-options-get",id:r()});if(!tp(E))return c("HOST_REJECTED","Host did not return OpenCode plugin options.");return Yn(E)},setOpenCodePluginOptions:async(E,x)=>{if(!_())return c("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");if(!er(E))return c("HOST_REJECTED","Plugin options must be a bounded JSON object with safe keys.");let O={options:E};if(x!==void 0){if(x===null||Object(x)!==x||!O0(x))return c("HOST_REJECTED","Plugin options update settings must be a plain object.");let h=Object.entries(Object.getOwnPropertyDescriptors(x)).filter(([,N])=>N.enumerable);for(let[N,$]of h)if(!("value"in $)||N!=="unset"&&N!=="replace")return c("HOST_REJECTED","Plugin options update only supports unset and replace.");if(x.unset!==void 0)O.unset=x.unset;if(x.replace!==void 0)O.replace=x.replace}if(!M_(O))return c("HOST_REJECTED","Plugin options update is invalid.");let k=await o({...Jn,type:"opencode-plugin-options-set",id:r(),payload:O});if(!tp(k))return c("HOST_REJECTED","Host did not return updated OpenCode plugin options.");return Yn(k)},onOpenCodePluginOptions:(E)=>{if(b.add(E),f)E(f);return()=>{b.delete(E)}}},push:({payload:E})=>{if(!er(E.options)||!Array.isArray(E.secretsSet)||!E.secretsSet.every((O)=>i0(O)&&vr(O)))return;let x=E.applied===void 0?{options:E.options,secretsSet:E.secretsSet}:{options:E.options,secretsSet:E.secretsSet,applied:E.applied};f=x,p(b,x)},dispose:()=>{b.clear(),f=null}}};var Qn=(o,r)=>{let c=(p)=>{o.add(p);let b=r();if(b)p(b);return()=>{o.delete(p)}};return{onReady:c,onLocale:(p)=>{let b=null;return c((f)=>{if(f.locale===b)return;b=f.locale,p(f.locale)})}}};var Fn=/^[A-Za-z0-9_-]{1,80}$/;var mn=["left","right","top","bottom"];var jn=(o,r=0,c={remaining:16000})=>{if(--c.remaining<0||r>=32)return!1;if(o===null)return!0;let _=Array.isArray(o)?o:Object(o)===o?Object.values(o):[];for(let p of _)if(!jn(p,r+1,c))return!1;return!0},w_=(o)=>{if(o===null||o===!0||o===!1)return!0;if(Array.isArray(o))return Object.keys(o).every((r)=>/^(0|[1-9]\d*)$/.test(r)&&Number(r)<o.length)&&o.every(w_);if(Object(o)===o){let r=Object.getPrototypeOf(o);return(r===null||r===Object.prototype)&&Object.values(o).every(w_)}return String(o)===o||Number.isFinite(o)},P_=(o)=>{try{if(String(o.id)!==o.id||!Fn.test(o.id)||!Number.isFinite(o.anchor.x)||Math.abs(o.anchor.x)>1e5||!Number.isFinite(o.anchor.y)||Math.abs(o.anchor.y)>1e5||!Number.isFinite(o.anchor.width)||!Number.isFinite(o.anchor.height)||o.anchor.width<=0||o.anchor.height<=0||o.anchor.width>1e5||o.anchor.height>1e5||!Number.isInteger(o.width)||o.width<160||o.width>640||!Number.isInteger(o.height)||o.height<48||o.height>480||o.side!==void 0&&!mn.includes(o.side)||o.focus!==void 0&&o.focus!==!0&&o.focus!==!1||!jn(o.data)||!w_(o.data))return!1;return JSON.stringify(o.data).length<=16000}catch{return!1}},$_=(o)=>o?.surface==="block"&&o.block?.placement==="popover"?o.block.name:null,Bn=(o,r)=>(c)=>{if(!("key"in c)||c.key!=="Escape")return;let _=o(),p=_?.surface==="popover"?_.popover?.id:$_(_);if(!p)return;c.preventDefault(),r(p)};var qn=/^[0-9a-f]{7,64}$/i,ln=(o)=>qn.test(o),u_=255,vn=(o,r,c)=>({openSurface:(_,p)=>o({channel:C,v:G,type:"open-surface",id:r(),payload:p===void 0?{surfaceId:_}:{surfaceId:_,options:p}}),openCommit:(_)=>ln(_)?o({channel:C,v:G,type:"open-commit",id:r(),payload:{sha:_}}):c("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:_})=>{let p=_.trim();if(!p||p.length>u_)return c(`Base must contain 1 to ${u_} characters.`);return o({channel:C,v:G,type:"open-walkthrough",id:r(),payload:{base:p}})}});var k0=(o)=>o<=31||o>=127&&o<=159||o===1564||o===8206||o===8207||o>=8234&&o<=8238||o>=8294&&o<=8297,en=(o)=>{if(o===void 0||String(o)!==o)return;let r="";for(let _=0;_<o.length;_+=1){let p=o.charCodeAt(_);r+=k0(p)?" ":o[_]}let c=r.replace(/\s+/g," ").trim().slice(0,200).trim();return c.length>0?c:void 0},of=(o)=>{if(!o.dirty)return{dirty:!1};let r=en(o.reason);return r?{dirty:!0,reason:r}:{dirty:!0}},rf=(o)=>{let r=null,c=null,_=(p)=>{if(!o.canPost()||!o.isSupported())return;if(c&&c.dirty===p.dirty&&c.reason===p.reason)return;c={dirty:p.dirty,reason:p.reason},o.post({...o.envelope,type:"page-dirty",payload:p})};return{report:(p)=>{if(!o.canPost()||!p||p.dirty!==!0&&p.dirty!==!1)return;let b=of(p);if(!o.hasReady()){r=b;return}_(b)},onReady:(p)=>{if(!p){r=null,c=null;return}if(r!==null){let b=r;r=null,_(b)}},dispose:()=>{r=null,c=null}}};var X_=2000;var pf=["file","directory","other","missing"],V_=(o)=>Boolean(o&&"sessionId"in o),D_=(o)=>Boolean(o&&"sent"in o&&!("sessionId"in o));var Op=500,ip=32000,_f=16000,bf=128,nf=200,kp=2000,ff=16000,Tf=80,Ef=200,af=16000;var xf=2000;var W_=20000,Sp=1024,Ap=2000000;var hp=64000,Up=8000,y_=4000;var H_=960000;var tf=999,Of=1e4,Cc=500,Rp=1024,z_=512,sp=2048,Gc=32,K_=120000,kf=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","TOO_MANY_NOTIFICATIONS","UNSUPPORTED"],Sf=["stopped","starting","ready","failed"],S0=new Set(kf),Af=(o)=>S0.has(o),hf=(o)=>o&&Af(o)?o:"HOST_REJECTED",oc=(o)=>{if(o===void 0)return!1;if(o===null||o===!0||o===!1)return!0;if(String(o)===o)return!0;if(Number(o)===o)return Number.isFinite(o);if(Array.isArray(o))return o.every(oc);if(Object(o)===o)return Object.values(o).every(oc);return!1},Uf=(o)=>oc(o)&&JSON.stringify(o).length<=af,cf=(o)=>o?.trim().slice(0,Ef)??"",Xr=(o)=>{let r=o.id.trim().slice(0,bf),c=o.title.trim().slice(0,nf),_=o.url.trim().slice(0,kp),p=o.text?.trim().slice(0,ff),b=o.author?.trim().slice(0,Tf),f=o.kind==="pull"?"pull":"issue",a={providerId:o.providerId.trim(),id:r,title:c||r,url:_,kind:f};if(p)a.text=p;if(b)a.author=b;if(f==="pull"){let E=cf(o.branches?.head),x=cf(o.branches?.base);if(E&&x)a.branches={head:E,base:x}}if(Uf(o.data))a.data=o.data;return a},d_=(o)=>{let r=Xr(o);if(o.projectId)r.projectId=o.projectId;if(o.navigation)r.navigation=o.navigation;if(o.worktree)r.worktree=o.worktree;return r},J_=(o)=>{let r={text:o.text.trim().slice(0,_f)};if(o.send)r.send=!0;return r},Y_=(o)=>{if(o===null||!Number.isFinite(o))return null;return Math.min(tf,Math.max(0,Math.round(o)))},Z_=(o)=>{if(!Number.isFinite(o))return 0;return Math.min(Of,Math.max(0,Math.ceil(o)))};var rc=(o)=>o.length>0&&o.length<=Sp&&!o.includes("\x00")&&!o.includes("\\");var gc=(o)=>{if(!o.startsWith("/")||o.includes("\x00")||o.includes("\\")||o.includes("://"))return!1;if(o.length>xf)return!1;return!o.split("/").some((c)=>c==="."||c==="..")},A0=new Set(Sf),Q_=(o)=>Boolean(o&&"status"in o&&A0.has(String(o.status))&&!("body"in o)),F_=(o)=>Boolean(o&&"content"in o&&String(o.content)===o.content),m_=(o)=>Boolean(o&&"written"in o&&o.written===!0),j_=(o)=>Boolean(o&&"entries"in o&&Array.isArray(o.entries)),h0=new Set(pf),B_=(o)=>Boolean(o&&"kind"in o&&"size"in o&&h0.has(String(o.kind))&&Number.isFinite(o.size)),q_=(o)=>Boolean(o&&"text"in o&&String(o.text)===o.text&&!("status"in o)),U0=new Set(["workspace","shells","knowledge","workflow-runs","ready","directory","session","connection","settings","opencode-plugin-options","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),R0=(o)=>Object(o)===o?o:null,L_=(o)=>String(o)===o&&o.length>0,s0=(o)=>{if(!L_(o.id))return null;if(o.ok===!0){let r={channel:C,v:G,type:"result",id:o.id,ok:!0};if(Object(o.payload)===o.payload)r.payload=o.payload;return r}if(o.ok===!1&&L_(o.error))return{channel:C,v:G,type:"result",id:o.id,ok:!1,error:o.error,code:hf(L_(o.code)?o.code:void 0)};return null},l_=(o)=>{let r=R0(o);if(!r||r.channel!==C||r.v!==G)return null;if(r.type==="result")return s0(r);if(!U0.has(String(r.type))||Object(r.payload)!==r.payload)return null;return r};var Rf=(o,r,c,_)=>{let p={channel:C,v:G},b=(a)=>a!==void 0&&(!a.trim()||a.length>1024),f=()=>c("UNSUPPORTED","This OpenChamber cannot target a session or remove a link.");return{sessionLink:(a)=>{if(b(a.sessionId))return c("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(a.sessionId!==void 0&&!_())return f();return o({...p,type:"session-link",id:r(),payload:{...Xr(a),sessionId:a.sessionId}})},sessionUnlink:({url:a,sessionId:E})=>{if(b(E))return c("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(!_())return f();let x=a.trim().slice(0,kp);if(!x)return c("BAD_PATH","A link URL is required.");return o({...p,type:"session-unlink",id:r(),payload:{url:x,sessionId:E}})}}};var v_=67108864,sf=300000,Cp=(o)=>Boolean(o&&"status"in o&&"body"in o&&Number.isInteger(o.status)),Cf=(o)=>Boolean(o&&"status"in o&&"bytes"in o&&Number.isInteger(o.status)&&o.bytes instanceof Uint8Array),Gf=(o,r,c,_,p)=>{async function b(f){if(!gc(f.path))return _();let a=f.responseType==="bytes",E=f.bytes!==void 0||a;if(E&&!p())return c("UNSUPPORTED","This OpenChamber cannot move bytes between a panel and its service.");if(f.bytes!==void 0){if(!(f.bytes instanceof Uint8Array)||f.body!==void 0||f.method==="GET")return c("HOST_REJECTED","Send bytes as a Uint8Array, without a body, on a method other than GET.");if(f.bytes.byteLength>v_)return c("FILE_TOO_LARGE",`Bytes are over ${v_}.`)}let x={channel:C,v:G,type:"service-request",id:r(),payload:f},O=await(E?o(x,sf):o(x));if(a){if(Cf(O))return O}else if(Cp(O))return O;return c("HOST_REJECTED","Host service request result was empty.")}return b};var gf=(o)=>{if(!o||Object(o)!==o)return!1;let r=o;if(r.kind==="image"){let c=String(r.mime),_=String(r.dataUrl),p=r.background===null?null:String(r.background);return c===r.mime&&c.length>0&&_===r.dataUrl&&_.startsWith("data:")&&(p===null||p===r.background)}if(r.kind==="symbol"){let c=String(r.symbol),_=r.color===null?null:String(r.color);return c===r.symbol&&c.length>0&&(_===null||_===r.color)}return!1};var If=(o,r,c,_)=>{let p={channel:C,v:G},b=async(f)=>{if(f.kind!=="projects")c(f.projectId);let a=await o({...p,type:"workspace-read",id:r(),payload:f});if(!a||!("kind"in a)||!("state"in a)||a.kind!==f.kind)return _("Host did not return workspace data.");return a};return{listProjects:async()=>{let f=await b({kind:"projects"});if(f.kind!=="projects")return _("Expected projects.");return f},getProjectIcon:async(f)=>{c(f);let a=await o({...p,type:"project-icon",id:r(),payload:{projectId:f}});if(!gf(a))return _("Host did not return a project icon.");return a},listWorktrees:async(f)=>{let a=await b({kind:"worktrees",projectId:f});if(a.kind!=="worktrees")return _("Expected worktrees.");return a},listSessions:async(f)=>{let a=await b({kind:"sessions",projectId:f});if(a.kind!=="sessions")return _("Expected sessions.");return a}}};var cc={channel:C,v:G},e_=(o)=>Number.isSafeInteger(o)&&o>=0,Nf=(o)=>Array.isArray(o.plans)&&Array.isArray(o.todos)&&e_(o.plansTotal)&&e_(o.todosTotal)&&(o.complete===!0||o.complete===!1)&&["ready","loading","error"].includes(o.state),Mf=({send:o,post:r,nextId:c,isDisposed:_,emit:p})=>{let b=new Map;return{calls:{listKnowledge:async(a,E)=>{Y(a,sr);let{plansOffset:x,todosOffset:O}=E??{};if([x,O].some((h)=>h!==void 0&&!e_(h)))throw new S("HOST_REJECTED","Knowledge offsets must be non-negative safe integers.");let k=await o({...cc,type:"knowledge-list",id:c(),payload:{projectId:a,plansOffset:x,todosOffset:O}});if(!k||!("kind"in k)||k.kind!=="knowledge"||k.projectId!==a||!Nf(k))throw new S("HOST_REJECTED","Host did not return project knowledge.");return k},onKnowledge:async(a,E)=>{Y(a,sr);let x=c(),O=()=>{if(!b.delete(x)||_())return;r({...cc,type:"knowledge-unsubscribe",id:c(),payload:{subscriptionId:x}})};b.set(x,(k)=>{if(k?.kind==="knowledge"&&k.projectId===a&&Nf(k))E(k)});try{await o({...cc,type:"knowledge-subscribe",id:c(),payload:{subscriptionId:x,projectId:a}})}catch(k){throw O(),k}return O},readKnowledgePlan:async(a,E)=>{Y(a,sr),Y(E,sr);let x=await o({...cc,type:"knowledge-read-plan",id:c(),payload:{projectId:a,planId:E}});if(!x||!("id"in x)||x.id!==E||!("title"in x)||String(x.title)!==x.title||!("body"in x)||String(x.body)!==x.body)throw new S("HOST_REJECTED","Host did not return a project plan.");return{id:x.id,title:x.title,body:x.body}},openKnowledgePlan:async(a,E)=>{Y(a,sr),Y(E,sr),await o({...cc,type:"knowledge-open-plan",id:c(),payload:{projectId:a,planId:E}})}},push:({payload:a})=>{let E=b.get(a.subscriptionId);if(E)p([E],a.snapshot)},dispose:()=>{for(let a of b.keys())r({...cc,type:"knowledge-unsubscribe",id:c(),payload:{subscriptionId:a}});b.clear()}}};var Gp={channel:C,v:G},wf=(o,r)=>Boolean(o&&"kind"in o&&o.kind==="workflow-runs"&&o.sessionId===r&&Array.isArray(o.runs)&&Number.isSafeInteger(o.runsTotal)&&o.runsTotal>=0&&(o.complete===!0||o.complete===!1)&&["loading","ready","error","unavailable"].includes(o.state)),Pf=({send:o,post:r,nextId:c,isDisposed:_,emit:p})=>{let b=new Map,f=(E)=>r({...Gp,type:"workflow-runs-unsubscribe",id:c(),payload:{subscriptionId:E}});return{calls:{listWorkflowRuns:async(E,x)=>{Y(E,sc);let{runsOffset:O}=x??{};if(O!==void 0&&(!Number.isSafeInteger(O)||O<0))throw new S("HOST_REJECTED","Workflow run offset must be a non-negative safe integer.");let k=await o({...Gp,type:"workflow-runs-list",id:c(),payload:{sessionId:E,runsOffset:O}});if(!wf(k,E))throw new S("HOST_REJECTED","Host did not return workflow runs for that session.");return k},onWorkflowRuns:async(E,x)=>{Y(E,sc);let O=c(),k=()=>{if(b.delete(O)&&!_())f(O)};b.set(O,{sessionId:E,listener:x});try{await o({...Gp,type:"workflow-runs-subscribe",id:c(),payload:{subscriptionId:O,sessionId:E}})}catch(h){throw k(),h}return k},openWorkflowRun:async(E,x)=>{Y(E,sc),Y(x,sc),await o({...Gp,type:"workflow-run-open",id:c(),payload:{sessionId:E,runId:x}})}},push:({payload:E})=>{let x=b.get(E.subscriptionId);if(!x||!wf(E.snapshot,x.sessionId))return;if(E.terminal===!0)b.delete(E.subscriptionId);p([x.listener],E.snapshot)},dispose:()=>{for(let E of b.keys())f(E);b.clear()}}};var $f=(o)=>{let r=Mf(o),c=Pf(o);return{calls:{...r.calls,...c.calls},push:(_)=>{if(_.type==="knowledge")r.push(_);else c.push(_)},dispose:()=>{r.dispose(),c.dispose()}}};var Vr=100,uf=20,Lf=128,Xf=1024;var C0=(o)=>o==="any"||o==="me"||o==="created",G0=(o)=>o==="all"||o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",rb=(o,r,c)=>{let _=o.trim();if(!_||_.length>r)throw new S("HOST_REJECTED",`${c} must contain 1 to ${r} characters.`);return _},ob=(o,r,c)=>o===void 0?void 0:rb(o,r,c),g0=(o)=>{let r={},c=ob(o.query,z_,"Query");if(c!==void 0)r.query=c;let _=ob(o.cursor,sp,"Cursor");if(_!==void 0)r.cursor=_;let p=ob(o.state,Gc,"State filter");if(p!==void 0)r.state=p;if(o.people!==void 0){if(!C0(o.people))throw new S("HOST_REJECTED",`Unknown people filter: ${String(o.people)}`);r.people=o.people}if(o.priority!==void 0){if(!G0(o.priority))throw new S("HOST_REJECTED",`Unknown priority filter: ${String(o.priority)}`);r.priority=o.priority}if(o.containerId===null)r.containerId=null;else if(o.containerId!==void 0)r.containerId=rb(o.containerId,Rp,"Container id");return r},I0=(o)=>o==="triage"||o==="backlog"||o==="todo"||o==="in-progress"||o==="done"||o==="canceled",N0=(o)=>o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",M0=(o)=>o==="project"||o==="board"||o==="sprint",no=(o,r)=>String(o)===o&&o.length>=1&&o.length<=r,Ic=(o,r)=>String(o)===o&&o.length<=r,ar=(o,r)=>o===null||o===void 0||Ic(o,r),w0=(o)=>no(o,2048)&&/^https?:\/\//i.test(o)&&URL.canParse(o),Vf=(o)=>Object(o)===o&&!Array.isArray(o)&&ar(o.name,256)&&ar(o.avatarUrl,2048),P0=(o)=>Object(o)===o&&!Array.isArray(o)&&(o.id===null||no(o.id,1024))&&Ic(o.name,256)&&(o.category===null||I0(o.category)),$0=(o)=>Object(o)===o&&!Array.isArray(o)&&no(o.id,1024)&&no(o.name,256)&&ar(o.color,32),u0=(o)=>Object(o)===o&&!Array.isArray(o)&&no(o.id,1024)&&no(o.label,Lf)&&Ic(o.value,Xf),L0=(o)=>Object(o)===o&&!Array.isArray(o)&&Number.isInteger(o.total)&&o.total>=0&&Number.isInteger(o.done)&&o.done>=0&&(o.more===!0||o.more===!1),X0=(o)=>Object(o)===o&&!Array.isArray(o)&&no(o.id,1024)&&ar(o.key,64)&&no(o.name,256),V0=(o)=>Object(o)===o&&!Array.isArray(o)&&no(o.id,1024)&&ar(o.key,64)&&no(o.name,256)&&(o.kind===void 0||M0(o.kind))&&(o.parent===void 0||o.parent===null||X0(o.parent)),gp=(o)=>Object(o)===o&&!Array.isArray(o)&&no(o.provider,256)&&no(o.id,1024)&&no(o.identifier,128)&&Ic(o.title,4096)&&w0(o.url)&&(o.state===null||P0(o.state))&&(o.priority===void 0||o.priority===null||N0(o.priority))&&(o.labels===void 0||Array.isArray(o.labels)&&o.labels.length<=Vr&&o.labels.every($0))&&(o.fields===void 0||Array.isArray(o.fields)&&o.fields.length<=uf&&o.fields.every(u0))&&(o.assignee===void 0||o.assignee===null||Vf(o.assignee))&&(o.container===void 0||o.container===null||V0(o.container))&&(o.progress===void 0||o.progress===null||L0(o.progress))&&ar(o.updatedAt,64)&&(o.parent===void 0||o.parent===null||gp(o.parent)),D0=(o)=>Object(o)===o&&!Array.isArray(o)&&no(o.id,1024)&&Ic(o.body,65536)&&ar(o.createdAt,64)&&(o.author===null||Vf(o.author)),W0=(o)=>gp(o)&&ar(o.description,262144)&&(o.comments===void 0||Array.isArray(o.comments)&&o.comments.length<=Vr&&o.comments.every(D0))&&(o.children===void 0||Array.isArray(o.children)&&o.children.length<=Vr&&o.children.every(gp))&&(o.childrenMore===void 0||o.childrenMore===!0||o.childrenMore===!1),y0=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&Array.isArray(o.items)&&o.items.length<=Vr&&o.items.every(gp)&&ar(o.cursor,sp)&&(o.hasMore===!0||o.hasMore===!1)},H0=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&(o.item===null||W0(o.item))},z0=(o)=>Object(o)===o&&!Array.isArray(o)&&no(o.name,256)&&Array.isArray(o.stateFilters)&&o.stateFilters.length<=Gc&&o.stateFilters.every((r)=>no(r,Gc))&&(o.people===!0||o.people===!1)&&(o.priority===!0||o.priority===!1),Df=(o,r)=>{if(!o||!("op"in o)||!("result"in o)||r!==void 0&&o.op!==r)return!1;if(o.op==="list")return y0(o.result);if(o.op==="get")return H0(o.result);if(o.op==="filters")return z0(o.result);return!1},cb=({envelope:o,nextId:r,send:c})=>{let _=async(p)=>{let b=await c({...o,type:"tracker",id:r(),payload:p});if(!Df(b,p.op))throw new S("HOST_REJECTED","Host did not return tracker data.");return b};return{list:async(p={})=>{let b=await _({op:"list",options:g0(p)});if(b.op!=="list")throw new S("HOST_REJECTED","Host did not return tracker items.");return b.result},get:async(p)=>{let b=await _({op:"get",id:rb(p,Rp,"Item id")});if(b.op!=="get")throw new S("HOST_REJECTED","Host did not return the tracker item.");return b.result},filters:async()=>{let p=await _({op:"filters"});if(p.op!=="filters")throw new S("HOST_REJECTED","Host did not return tracker filters.");return p.result}}};var K0=(o)=>("key"in o)&&("metaKey"in o)&&("ctrlKey"in o),d0=(o)=>(o.metaKey||o.ctrlKey)&&!o.altKey&&!o.shiftKey&&o.key.toLowerCase()==="s",Wf=()=>Promise.reject(new S("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),Ip=()=>Promise.reject(new S("BAD_PATH",`File path must be 1 to ${Sp} characters without NUL or backslash.`)),Np=(o)=>{if(o===void 0)return;if(Object(o)!==o||Array.isArray(o)||o.scope!==void 0&&o.scope!=="instance"&&o.scope!=="device")throw new S("HOST_REJECTED",'Storage scope must be "instance" or "device".');return o.scope==="device"?"device":void 0},g=(o)=>{return o.value+=1,`oc-${o.value}`},pb=(o={})=>{let r=o.target??("window"in globalThis?window:null);if(!r)throw new S("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let c=o.acceptSource??((n)=>n===r.parent),_=o.requestTimeoutMs??W_,p=o.trackerTimeoutMs??K_,b=new Set,f=new Set,a=new Set,E=new Set,x=new Set,O=new Set,k=new Set,h=new Set,N=new Set,$=new Set,w=new Set,V=new Set,D=[],Yo=null,Bo=null,Lr=new Set,fr=new Set,Tr=null,Ur=null,lr=!1,qo=new Map,Zo=new Map,lo=new Map,po=!1,R={value:0},A=null,Io=null,Er=!1,Rr=!1,bn=null,nn=(n)=>{if(!n)return null;return{sessionId:n.id,phase:n.busy?"started":"completed"}},ao=(n)=>{r.parent.postMessage(n,"*")},fn=()=>{if(po||r.parent===r||V.size===0||A?.features?.lateGenerateResults!==!0)return;ao({channel:C,v:G,type:"generate-late-listen"})},H=(n,T)=>{for(let U of n)try{U(T)}catch(s){console.error(s)}},Tn=(n)=>{if(!(n instanceof MessageEvent))return;if(!c(n.source))return;let T=l_(n.data);if(!T)return;if(T.type==="workspace"){let s=Zo.get(T.payload.subscriptionId);if(s)H([s],T.payload.snapshot);return}if(T.type==="shells"){let s=lo.get(T.payload.subscriptionId);if(s)H([s],T.payload.snapshot);return}if(T.type==="knowledge"||T.type==="workflow-runs")return k_.push(T);if(T.type==="opencode-plugin-options")return S_.push(T);if(T.type==="microphone-audio"||T.type==="microphone-ended"){O_.handleMessage(T);return}if(T.type==="ready"){if(A=T.payload,Io=nn(T.payload.session),t_.onReady(T.payload.features?.pageDirtyGuard===!0),H(b,T.payload),H(f,T.payload.directory),H(a,T.payload.session),Io)H(E,Io);if(H(x,T.payload.connection),H(O,T.payload.settings),H(k,T.payload.item),T.payload.block)H(h,T.payload.block);fn();return}if(T.type==="service-event"){H(N,T.payload);return}if(T.type==="generate-late"){if(V.size===0)D.push(T.payload);else H(V,T.payload);return}if(T.type==="directory"){if(A)A={...A,directory:T.payload.directory};H(f,T.payload.directory);return}if(T.type==="session"){if(A)A={...A,session:T.payload.session};if(!T.payload.session)Io=null;else if(Io?.sessionId!==T.payload.session.id)Io=nn(T.payload.session);H(a,T.payload.session);return}if(T.type==="session-lifecycle"){Io=T.payload,H(E,T.payload);return}if(T.type==="connection"){if(A)A={...A,connection:T.payload.connection};H(x,T.payload.connection);return}if(T.type==="settings"){if(A)A={...A,settings:T.payload.settings};H(O,T.payload.settings);return}if(T.type==="item"){if(A)A={...A,item:T.payload.item};H(k,T.payload.item);let s=n.ports[0];s?.postMessage(null),s?.close();return}if(T.type==="status-control-event"){H($,T.payload);return}if(T.type==="popover-closed"){H(w,T.payload);return}if(T.type==="action"){let s=(z)=>{if(!po)ao({channel:C,v:G,type:"action-result",id:T.id,payload:z})},J=Bo;if(!J){s({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>J(T.payload)).then(()=>s({ok:!0}),(z)=>{let e=(z instanceof Error?z.message:String(z)).trim();s({ok:!1,error:(e||"Action failed.").slice(0,Cc)})});return}if(T.type==="file-open"){let s=T.payload;if(Ur&&Ln(Ur,s))return;Ur=s,H(Lr,T.payload);return}if(T.type==="file-saved"){H(fr,T.payload.version);return}if(T.type==="file-snapshot"){let s=(e)=>{if(!po)ao({channel:C,v:G,type:"file-snapshot-result",id:T.id,payload:e})},J=(e)=>s({error:(e.trim()||"Could not read the edited file.").slice(0,Cc)}),z=Tr;if(!z){J("This extension does not edit files.");return}Promise.resolve().then(()=>z(T.payload.purpose)).then((e)=>{if(s_(e)>Ep){J(`The file is over ${Ep} ${"bytes"in e?"bytes":"characters"}.`);return}if(e.version.length>ap){J(`The snapshot version is over ${ap} characters.`);return}s({snapshot:"bytes"in e?{bytes:e.bytes,version:e.version}:{content:e.content,version:e.version}})},(e)=>J(e instanceof Error?e.message:String(e)));return}if(T.type==="resolve"){let s=(z)=>{ao({channel:C,v:G,type:"resolve-result",id:T.id,payload:z})},J=Yo;if(!J){s({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>J(T.payload)).then((z)=>s({item:z?Xr(z):null}),(z)=>{let e=(z instanceof Error?z.message:String(z)).trim();s({error:(e||"Command failed.").slice(0,Cc)})});return}let U=qo.get(T.id);if(!U)return;if(clearTimeout(U.timer),qo.delete(T.id),T.ok){U.resolve(T.payload);return}U.reject(new S(T.code,T.error))},l=(n,T=_)=>{if(po||r.parent===r)return Promise.reject(new S("HOST_UNAVAILABLE","No host frame. This page is not in an iframe."));return new Promise((U,s)=>{let J=setTimeout(()=>{qo.delete(n.id),s(new S("HOST_TIMEOUT","Host did not answer in time."))},T);qo.set(n.id,{resolve:U,reject:s,timer:J}),ao(n)})},v=(n)=>l(n).then(()=>{return}),d={channel:C,v:G},cp=(n)=>{if(!po&&r.parent!==r)ao(n)},t_=rf({envelope:d,canPost:()=>!po&&r.parent!==r,hasReady:()=>A!==null,isSupported:()=>A?.features?.pageDirtyGuard===!0,post:cp}),En=()=>cp({...d,type:"file-save"}),O_=Cn({isEnabled:()=>A?.features?.microphone===!0,envelope:d,nextId:()=>g(R),send:l,postClose:()=>{if(!po&&r.parent!==r)ao({...d,type:"microphone-close",id:g(R)})}}),an=(n)=>{if(!K0(n)||!d0(n))return;n.preventDefault(),En()},xn=Bn(()=>A,(n)=>{Sn(n,"escape").catch(()=>{return})}),pp=()=>{let n=A?.surface==="popover"?A.popover:void 0;if(!n)return;let T=Er||Rr;if(bn===T)return;bn=T,An(n.id,T).catch(()=>{return})},_p=()=>{if(A?.surface!=="popover"||Er)return;Er=!0,pp()},tn=(n)=>{if(A?.surface!=="popover"||n.relatedTarget!==null||!Er)return;Er=!1,pp()},On=()=>{if(A?.surface!=="popover"||Rr)return;Rr=!0,pp()},kn=()=>{if(A?.surface!=="popover"||!Rr)return;Rr=!1,pp()},i_=async(n,T)=>{if(n.kind!=="projects")Y(n.projectId);let U=g(R);Zo.set(U,T);try{await v({...d,type:"workspace-subscribe",id:g(R),payload:{subscriptionId:U,query:n}})}catch(s){if(Zo.delete(U),!po)ao({...d,type:"workspace-unsubscribe",id:g(R),payload:{subscriptionId:U}});throw s}return()=>{if(!Zo.delete(U)||po)return;ao({...d,type:"workspace-unsubscribe",id:g(R),payload:{subscriptionId:U}})}},BT=async(n,T)=>{if(n.kind==="session")Y(n.sessionId);if(n.kind==="project")Y(n.projectId);let U=g(R);lo.set(U,T);try{await v({...d,type:"shells-subscribe",id:g(R),payload:{subscriptionId:U,scope:n}})}catch(s){if(lo.delete(U),!po)ao({...d,type:"shells-unsubscribe",id:g(R),payload:{subscriptionId:U}});throw s}return()=>{if(!lo.delete(U)||po)return;ao({...d,type:"shells-unsubscribe",id:g(R),payload:{subscriptionId:U}})}},bp=async(n)=>{if("key"in n&&(n.key.length===0||n.key.length>h_))throw new S("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(n.op==="set"&&!oc(n.value))throw new S("HOST_REJECTED","Storage values must be JSON.");if(n.op==="set"&&new TextEncoder().encode(JSON.stringify(n.value)).length>U_)throw new S("HOST_REJECTED","Storage value exceeds 64 KiB.");if(n.scope==="device"&&A?.features?.deviceStorage!==!0)throw new S("UNSUPPORTED","This host does not support device storage.");let T=await l({...d,type:"storage",id:g(R),payload:n});if(!T||!("storage"in T)||T.op!==n.op)throw new S("HOST_REJECTED","Host did not return storage data.");return T},Sn=(n,T)=>A?.features?.popovers!==!0&&!(A?.surface==="popover"&&A.popover?.id===n)&&$_(A)!==n?Promise.reject(new S("UNSUPPORTED","This host does not support popovers.")):v({...d,type:"popover-close",id:g(R),payload:T?{id:n,reason:T}:{id:n}}),An=(n,T)=>A?.features?.popovers!==!0&&!(A?.surface==="popover"&&A.popover?.id===n)?Promise.reject(new S("UNSUPPORTED","This host does not support popovers.")):v({...d,type:"popover-anchor",id:g(R),payload:{id:n,active:T}}),k_=$f({send:l,post:ao,emit:H,nextId:()=>g(R),isDisposed:()=>po}),S_=Zn({send:l,emit:H,nextId:()=>g(R),refuse:(n,T)=>Promise.reject(new S(n,T)),hostSupportsOptions:()=>A?.features?.opencodePluginOptions===!0});return r.addEventListener("message",Tn),ao({...d,type:"hello"}),r.addEventListener("keydown",xn,!0),r.addEventListener("pointerover",_p),r.addEventListener("pointermove",_p),r.addEventListener("pointerout",tn),r.addEventListener("focus",On),r.addEventListener("blur",kn),{onAction:(n)=>{return Bo=n,()=>{if(Bo===n)Bo=null}},...If(l,()=>g(R),Y,(n)=>Promise.reject(new S("HOST_REJECTED",n))),onProjects:(n)=>i_({kind:"projects"},(T)=>{if(T.kind==="projects")n(T)}),onWorktrees:(n,T)=>i_({kind:"worktrees",projectId:n},(U)=>{if(U.kind==="worktrees")T(U)}),onSessions:(n,T)=>i_({kind:"sessions",projectId:n},(U)=>{if(U.kind==="sessions")T(U)}),onRunningShells:(n,T)=>BT(n,T),...k_.calls,readShellOutput:async(n,T)=>{Y(n,np);let U=T?.cursor;if(U!==void 0&&(!Number.isInteger(U)||U<0))throw new S("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let s=T?.tailBytes;if(s!==void 0&&(!Number.isInteger(s)||s<1||s>fp))throw new S("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${fp}.`);let z=await l({...d,type:"shell-output",id:g(R),payload:{shellId:n,cursor:U,tailBytes:s}});if(!z||typeof z.output!=="string"||!Number.isFinite(z.cursor))throw new S("HOST_REJECTED","Host did not return shell output.");return z},stopShell:async(n)=>{if(Y(n,np),(await l({...d,type:"shell-stop",id:g(R),payload:{shellId:n}}))?.stopped!==!0)throw new S("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(n,T)=>{Y(n),await v({...d,type:"open-session",id:g(R),payload:{sessionId:n,messageId:T?.messageId}})},storage:{get:async(n,T)=>{let U=Np(T),s={op:"get",key:n};if(U)s.scope=U;let J=await bp(s);return J.op==="get"&&J.found?J.value:void 0},set:async(n,T,U)=>{let s=Np(U),J={op:"set",key:n,value:T};if(s)J.scope=s;await bp(J)},delete:async(n,T)=>{let U=Np(T),s={op:"delete",key:n};if(U)s.scope=U;await bp(s)},keys:async(n)=>{let T=Np(n),U={op:"keys"};if(T)U.scope=T;let s=await bp(U);if(s.op!=="keys")throw new S("HOST_REJECTED","Expected storage keys.");return s.keys}},...Qn(b,()=>A),onDirectory:(n)=>{if(f.add(n),A)n(A.directory);return()=>{f.delete(n)}},onSession:(n)=>{if(a.add(n),A)n(A.session);return()=>{a.delete(n)}},onSessionLifecycle:(n)=>{if(E.add(n),Io)n(Io);return()=>{E.delete(n)}},onConnection:(n)=>{if(x.add(n),A)n(A.connection);return()=>{x.delete(n)}},onSettings:(n)=>{if(O.add(n),A)n(A.settings);return()=>{O.delete(n)}},onItem:(n)=>{if(k.add(n),A)n(A.item);return()=>{k.delete(n)}},onBlock:(n)=>{if(h.add(n),A?.block)n(A.block);return()=>{h.delete(n)}},onServiceEvent:(n)=>{return N.add(n),()=>{N.delete(n)}},onStatusControl:(n)=>{return $.add(n),()=>{$.delete(n)}},onPopoverClosed:(n)=>{return w.add(n),()=>{w.delete(n)}},setStatusControls:(n)=>{if(A?.features?.statusControls!==!0)return Promise.reject(new S("UNSUPPORTED","This host does not support status controls."));if(!Mn(n))return Promise.reject(new S("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options."));return v({...d,type:"status-controls",id:g(R),payload:{controls:n}})},openPopover:(n)=>{if(A?.features?.popovers!==!0)return Promise.reject(new S("UNSUPPORTED","This host does not support popovers."));if(!P_(n))return Promise.reject(new S("HOST_REJECTED","Popover requests need bounded geometry and JSON data."));return v({...d,type:"popover-open",id:g(R),payload:n})},closePopover:Sn,setPopoverAnchorActive:An,onResolve:(n)=>{return Yo=n,()=>{if(Yo===n)Yo=null}},toast:(n)=>{let T=n.message.trim();if(!T||T.length>Op)return Promise.reject(new S("HOST_REJECTED",`Toast message must contain 1 to ${Op} characters.`));if(n.copy&&n.copy!==!0&&(!n.copy.text.length||n.copy.text.length>ip))return Promise.reject(new S("HOST_REJECTED",`Toast copy text must contain 1 to ${ip} characters.`));return v({channel:C,v:G,type:"toast",id:g(R),payload:{...n,message:T}})},openUrl:(n)=>v({channel:C,v:G,type:"open-url",id:g(R),payload:{url:n}}),...vn(v,()=>g(R),(n)=>Promise.reject(new S("HOST_REJECTED",n))),answerBlock:(n)=>v({channel:C,v:G,type:"block-answer",id:g(R),payload:{text:n.trim().slice(0,X_)}}),writeClipboard:(n)=>v({channel:C,v:G,type:"clipboard-write",id:g(R),payload:{text:n}}),compose:(n)=>v({channel:C,v:G,type:"compose",id:g(R),payload:n}),attach:(n)=>v({channel:C,v:G,type:"attach",id:g(R),payload:Xr(n)}),startSession:async(n)=>{if(n.projectId!==void 0)Y(n.projectId);let T=n.worktree;if(T&&T!==!0)if(T.kind==="existing")Y(T.directory);else{if(T.name!==void 0)Y(T.name,200);if(T.baseBranch!==void 0)Y(T.baseBranch,200)}let U=await l({channel:C,v:G,type:"start-session",id:g(R),payload:d_(n)},o.requestTimeoutMs??180000);if(!V_(U))throw new S("HOST_REJECTED","Host did not return a session.");return U},prompt:(n)=>l({channel:C,v:G,type:"prompt",id:g(R),payload:J_(n)}).then((T)=>{if(!D_(T))throw new S("HOST_REJECTED","Host did not return a prompt result.");return T}),...Rf(v,()=>g(R),(n,T)=>Promise.reject(new S(n,T)),()=>A?.features?.sessionLinks===!0),...yn(l,()=>g(R),(n,T)=>Promise.reject(new S(n,T)),()=>A?.features?.modelPicker===!0),...zn(l,()=>g(R),(n,T)=>Promise.reject(new S(n,T)),()=>A?.features?.notify===!0),...Pn(v,()=>g(R),(n,T)=>Promise.reject(new S(n,T)),()=>A?.features?.statusSummary===!0?A.statusScope:void 0),...S_.calls,close:()=>v({channel:C,v:G,type:"close",id:g(R)}),oauthStart:()=>v({channel:C,v:G,type:"oauth-start",id:g(R)}),oauthDisconnect:()=>v({channel:C,v:G,type:"oauth-disconnect",id:g(R)}),request:(n)=>(gc(n.path)?l({channel:C,v:G,type:"request",id:g(R),payload:n}):Wf()).then((T)=>{if(!Cp(T))throw new S("HOST_REJECTED","Host request result was empty.");return T}),serviceRequest:Gf(l,()=>g(R),(n,T)=>Promise.reject(new S(n,T)),Wf,()=>A?.features?.serviceBytes===!0),serviceStatus:()=>l({channel:C,v:G,type:"service-status",id:g(R)}).then((n)=>{if(!Q_(n))throw new S("HOST_REJECTED","Host did not return service status.");return n}),tracker:cb({envelope:d,nextId:()=>g(R),send:(n)=>l(n,p)}),readFile:(n)=>(rc(n)?l({channel:C,v:G,type:"file-read",id:g(R),payload:{path:n}}):Ip()).then((T)=>{if(!F_(T))throw new S("HOST_REJECTED","Host did not return file content.");return T}),writeFile:(n,T)=>{if(!rc(n))return Ip();if(T.length>Ap)return Promise.reject(new S("FILE_TOO_LARGE",`Content is over ${Ap} characters.`));return l({channel:C,v:G,type:"file-write",id:g(R),payload:{path:n,content:T}}).then((U)=>{if(!m_(U))throw new S("HOST_REJECTED","Host did not confirm the write.");return U})},listDir:(n)=>(rc(n)?l({channel:C,v:G,type:"file-list",id:g(R),payload:{path:n}}):Ip()).then((T)=>{if(!j_(T))throw new S("HOST_REJECTED","Host did not return directory entries.");return T}),stat:(n)=>(rc(n)?l({channel:C,v:G,type:"file-stat",id:g(R),payload:{path:n}}):Ip()).then((T)=>{if(!B_(T))throw new S("HOST_REJECTED","Host did not return file status.");return T}),generate:(n)=>{let T=n.prompt.trim(),U=n.system?.trim();if(T.length===0||T.length>hp)return Promise.reject(new S("HOST_REJECTED",`Prompt must be 1 to ${hp} characters.`));if(U!==void 0&&(U.length===0||U.length>Up))return Promise.reject(new S("HOST_REJECTED",`System prompt must be 1 to ${Up} characters.`));let s=n.maxOutputTokens===void 0?void 0:Math.min(y_,Math.max(1,Math.floor(n.maxOutputTokens)));if(s!==void 0&&!Number.isFinite(s))return Promise.reject(new S("HOST_REJECTED","maxOutputTokens must be a number."));let J={prompt:T};if(U!==void 0)J.system=U;if(s!==void 0)J.maxOutputTokens=s;return l({channel:C,v:G,type:"generate",id:g(R),payload:J},o.requestTimeoutMs??H_).then((z)=>{if(!q_(z))throw new S("HOST_REJECTED","Host did not return generated text.");return z})},onLateGenerateResult:(n)=>{V.add(n);for(let T of D.splice(0))H([n],T);return fn(),()=>{V.delete(n)}},openMicrophone:O_.open,setBadge:(n)=>v({channel:C,v:G,type:"badge",id:g(R),payload:{count:Y_(n)}}),setHeight:(n)=>v({channel:C,v:G,type:"resize",id:g(R),payload:{height:Z_(n)}}),onFileOpen:(n)=>{if(Lr.add(n),!lr)lr=!0,r.addEventListener("keydown",an,!0);if(Ur)n(Ur);return()=>{Lr.delete(n)}},onFileSnapshot:(n)=>{return Tr=n,()=>{if(Tr===n)Tr=null}},onFileSaved:(n)=>{return fr.add(n),()=>{fr.delete(n)}},reportFileChange:(n)=>cp({...d,type:"file-change",payload:{dirty:n.dirty,edited:n.edited}}),requestFileSave:En,reportFileUnsupported:()=>cp({...d,type:"file-unsupported"}),reportPageDirty:t_.report,dispose:()=>{t_.dispose();for(let n of Zo.keys())ao({...d,type:"workspace-unsubscribe",id:g(R),payload:{subscriptionId:n}});Zo.clear();for(let n of lo.keys())ao({...d,type:"shells-unsubscribe",id:g(R),payload:{subscriptionId:n}});if(lo.clear(),k_.dispose(),S_.dispose(),O_.release(),po=!0,Yo=null,Bo=null,Tr=null,Lr.clear(),fr.clear(),lr)r.removeEventListener("keydown",an,!0);r.removeEventListener("message",Tn),r.removeEventListener("keydown",xn,!0),r.removeEventListener("pointerover",_p),r.removeEventListener("pointermove",_p),r.removeEventListener("pointerout",tn),r.removeEventListener("focus",On),r.removeEventListener("blur",kn);for(let n of qo.values())clearTimeout(n.timer),n.reject(new S("HOST_UNAVAILABLE","Host client was disposed."));qo.clear(),b.clear(),f.clear(),a.clear(),E.clear(),x.clear(),O.clear(),k.clear(),h.clear(),N.clear(),$.clear(),w.clear(),V.clear(),D.length=0}}};var yf=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var Ot=new Set(yf);var Hf=["none","agent","user"];var At=new Set(Hf);var J0=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],Y0=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],zf=(o,r)=>{r.style.colorScheme=o.mode;for(let[c,_]of J0)r.style.setProperty(c,o.tokens[_]);for(let[c,_,p]of Y0){let b=o.tokens[p]??"";r.style.setProperty(c,b),r.style.setProperty(_,b)}r.style.setProperty("font-family",o.tokens.font),r.style.setProperty("font-size",o.tokens.fontSize??"0.875rem"),r.style.setProperty("line-height","1.45"),r.style.setProperty("color",o.tokens.foreground)},_b=(o,r)=>{if(zf(o.theme,r),r.dataset)r.dataset.ocSurface=o.surface,r.dataset.ocTheme=o.theme.mode};var Z0={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg",primary:"primary","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},oo=(o,r)=>`var(--${o}, var(--oc-${Z0[o]}, ${r}))`,Dr=oo("surface-background","transparent"),Nc=oo("surface-elevated","transparent"),Eb=oo("surface-elevated-foreground","inherit"),P=oo("surface-foreground","inherit"),y=oo("surface-muted-foreground","gray"),Mp=oo("interactive-border","currentColor"),Kf=oo("interactive-hover","transparent"),bb=oo("interactive-selection","transparent"),nb=oo("interactive-selection-foreground","inherit"),Pp=oo("primary","currentColor"),df=oo("primary-text","inherit"),Mc=oo("error-text","inherit"),Q0=oo("font-sans","inherit"),fb=oo("font-mono","monospace"),$c=oo("radius","9px"),xr=`calc(${$c} - 2px)`,Jf=`calc(${$c} - 4px)`,Yf=(o)=>`calc(${$c} * ${o} / 9)`,Pc=(o,r,c="transparent")=>`color-mix(in srgb, ${o} ${r}, ${c})`,X=(o,r,c)=>Pc(o,`${r}%`,c),wc="var(--oc-sdk-ink)",_c=oo("status-error","red"),Tb=(o,r="0.5px")=>`box-shadow: inset 0 0 0 ${r} ${o};`,Zf=`outline: 1.5px solid ${X(P,60)}; outline-offset: -1.5px;`,pc="border-color: transparent; box-shadow: none;",Qf=(o)=>`color(from ${_c} xyz-d65 calc(clamp(0, (${o}) * 99999, 1) * 0.9505) clamp(0, (${o}) * 99999, 1) calc(clamp(0, (${o}) * 99999, 1) * 1.089))`,F0=`
:where(:root) { accent-color: ${P}; caret-color: ${Pp}; }
:root {
  --oc-sdk-ink: ${Dr};
  --oc-sdk-danger-ink: ${Dr};
  --oc-sdk-danger-away: ${_c};
  --oc-sdk-edge: ${X(P,8)};
  --oc-sdk-field-bg: ${Nc};
  --oc-sdk-raised-bg: ${Dr};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.07);
  --oc-sdk-trigger: 6%;
  --oc-sdk-trigger-hover: 9%;
  --oc-sdk-trigger-open: 11%;
  --oc-sdk-float-surface: ${Dr};
  --oc-sdk-float-fg: ${P};
  --oc-sdk-float-muted: ${X(P,25,y)};
  --oc-sdk-float-opacity: 86%;
  --oc-sdk-float-filter: blur(22px) brightness(1.15) saturate(1.2);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.09);
  --oc-sdk-float: 0 2px 6px -2px rgb(0 0 0 / 0.07), 0 16px 36px -10px rgb(0 0 0 / 0.16);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${X(P,8)};
  --oc-sdk-field-bg: ${X(Dr,50,Nc)};
  --oc-sdk-raised-bg: ${Nc};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.2);
  --oc-sdk-trigger: 7%;
  --oc-sdk-trigger-hover: 10%;
  --oc-sdk-trigger-open: 12%;
  --oc-sdk-float-surface: ${Nc};
  --oc-sdk-float-fg: ${Eb};
  --oc-sdk-float-muted: ${X(Eb,25,y)};
  --oc-sdk-float-opacity: 78%;
  --oc-sdk-float-filter: blur(26px) brightness(0.56) saturate(1.65);
  --oc-sdk-float-edge: rgb(255 255 255 / 0.07);
  --oc-sdk-float: 0 2px 6px 0 rgb(0 0 0 / 0.18), 0 18px 44px -10px rgb(0 0 0 / 0.5);
}
@supports (color: rgb(from red r g b / 1)) {
  :root { --oc-sdk-ink: rgb(from ${Dr} r g b / 1); --oc-sdk-float-surface: rgb(from ${Dr} r g b / 1); }
  :root[data-oc-theme="dark"] { --oc-sdk-float-surface: rgb(from ${Nc} r g b / 1); }
}
@supports (color: color(from red xyz-d65 calc(x * 1) y z)) {
  :root { --oc-sdk-danger-ink: ${Qf("0.179 - y")}; --oc-sdk-danger-away: ${Qf("y - 0.179")}; }
}`,wp=(o)=>{let r=oo(`status-${o}`,"currentColor");return`
.oc-sdk[data-tone="${o}"], .oc-sdk [data-tone="${o}"] { --oc-sdk-tone: ${r}; --oc-sdk-tone-text: ${oo(`${o}-text`,"inherit")}; }`},i=(o)=>`calc(${o}rem / 14)`,m0=`
.oc-sdk { box-sizing: border-box; font-size: 0.875rem; line-height: 1.45; }
.oc-sdk *, .oc-sdk *::before, .oc-sdk *::after { box-sizing: border-box; }
.oc-sdk [hidden] { display: none; }
/* :where() keeps the reset at zero specificity so every primitive class below overrides it. */
:where(.oc-sdk) :where(button, input, textarea), :where(button.oc-sdk, input.oc-sdk, textarea.oc-sdk) { font: inherit; color: inherit; margin: 0; }
:where(.oc-sdk) :where(button), :where(button.oc-sdk) { cursor: pointer; background: none; border: 0; padding: 0; }
.oc-sdk button:disabled, button.oc-sdk:disabled, .oc-sdk[aria-disabled="true"], .oc-sdk [aria-disabled="true"] { opacity: .5; pointer-events: none; }

.oc-sdk-btn { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: ${i(8)}; height: ${i(32)}; padding: 0 ${i(12)}; border: 1px solid transparent; font-size: 0.875rem; font-weight: 500; line-height: 1; white-space: nowrap; }
.oc-sdk-btn[data-size="sm"] { gap: ${i(6)}; height: ${i(28)}; padding: 0 ${i(10)}; font-size: 0.8125rem; }
.oc-sdk-btn[data-size="xs"] { gap: ${i(4)}; height: ${i(24)}; padding: 0 ${i(8)}; font-size: 0.75rem; }
.oc-sdk-btn[data-loading="true"] { opacity: .5; pointer-events: none; }
.oc-sdk-btn .oc-sdk-spinner-ring { width: ${i(14)}; height: ${i(14)}; }
.oc-sdk-btn-state { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
.oc-sdk-btn[data-feedback] > .oc-sdk-btn-label { opacity: 0; }
.oc-sdk-announcer { position: fixed; inset: 0 auto auto 0; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.oc-sdk-field { display: flex; flex-direction: column; gap: ${i(4)}; min-width: 0; }
.oc-sdk-field-label { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-field-note { font-size: 0.75rem; }
.oc-sdk-input { display: block; width: 100%; min-width: 0; height: ${i(32)}; padding: 0 ${i(10)}; border: 0; font-size: 0.875rem; line-height: 1.45; appearance: none; }
textarea.oc-sdk-input { height: auto; padding: ${i(8)} ${i(10)}; resize: vertical; }

.oc-sdk-search { position: relative; min-width: 0; }
.oc-sdk-search .oc-sdk-input { padding-inline: ${i(34)}; }
.oc-sdk-search-icon { position: absolute; inset-inline-start: ${i(11)}; top: 50%; transform: translateY(-50%); pointer-events: none; }
.oc-sdk-search-clear { position: absolute; inset-inline-end: ${i(4)}; top: 50%; transform: translateY(-50%); display: none; align-items: center; justify-content: center; width: ${i(24)}; height: ${i(24)}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-clear { display: inline-flex; }

.oc-sdk-select { position: relative; display: flex; flex-direction: column; gap: ${i(4)}; min-width: 0; }
.oc-sdk-trigger { display: inline-flex; align-items: center; gap: ${i(6)}; align-self: flex-start; width: auto; max-width: 100%; min-width: 0; height: ${i(28)}; padding: 0 ${i(10)}; border: 1px solid transparent; font-size: 0.8125rem; text-align: start; }
.oc-sdk-trigger-value { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-trigger-chevron { flex: 0 0 auto; }
.oc-sdk-popup { position: fixed; z-index: 50; display: flex; flex-direction: column; min-width: ${i(160)}; max-width: calc(100vw - ${i(16)}); max-height: min(${i(320)}, calc(100vh - ${i(16)})); overflow: auto; padding: ${i(4)}; border: 1px solid transparent; }
.oc-sdk-popup-search { flex: 0 0 auto; padding: ${i(2)} ${i(2)} ${i(4)}; }
.oc-sdk-popup-search .oc-sdk-input { height: ${i(28)}; font-size: 0.8125rem; }
.oc-sdk-option { display: flex; align-items: center; gap: ${i(8)}; width: 100%; min-height: ${i(28)}; padding: ${i(4)} ${i(8)}; font-size: 0.8125rem; text-align: start; }
.oc-sdk-option-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-option-hint { flex: 0 0 auto; font-size: 0.75rem; }
.oc-sdk-option-check { flex: 0 0 auto; display: inline-flex; width: ${i(14)}; visibility: hidden; }
.oc-sdk-option[aria-selected="true"] > .oc-sdk-option-check { visibility: visible; }
.oc-sdk-popup-empty { padding: ${i(8)}; font-size: 0.8125rem; }

.oc-sdk-check { display: inline-flex; align-items: flex-start; gap: ${i(8)}; width: 100%; text-align: start; }
.oc-sdk-check-box { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: ${i(14)}; height: ${i(14)}; margin-top: ${i(3)}; border: 1px solid transparent; }
.oc-sdk-check-box > svg { display: none; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box > svg { display: block; }
.oc-sdk-check-thumb { flex: 0 0 auto; position: relative; width: ${i(28)}; height: ${i(16)}; margin-top: ${i(2)}; --oc-sdk-thumb-travel: ${i(12)}; }
.oc-sdk-check-thumb:dir(rtl) { --oc-sdk-thumb-travel: ${i(-12)}; }
.oc-sdk-check-thumb::after { content: ""; position: absolute; top: ${i(2)}; inset-inline-start: ${i(2)}; width: ${i(12)}; height: ${i(12)}; }
.oc-sdk-check-text { display: flex; flex-direction: column; min-width: 0; }
.oc-sdk-check-label { font-size: 0.875rem; }
.oc-sdk-check-desc { font-size: 0.75rem; }

.oc-sdk-tabs { position: relative; display: inline-flex; gap: ${i(2)}; padding: ${i(2)}; max-width: 100%; overflow: auto; }
.oc-sdk-tab { display: inline-flex; align-items: center; gap: ${i(6)}; height: ${i(28)}; padding: 0 ${i(10)}; border: 1px solid transparent; font-size: 0.8125rem; font-weight: 500; white-space: nowrap; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tab { position: relative; height: ${i(24)}; }
.oc-sdk-tabs-indicator { position: absolute; top: 0; left: 0; border: 1px solid transparent; pointer-events: none; }
.oc-sdk-tab-count { font-size: 0.75rem; font-variant-numeric: tabular-nums; }

.oc-sdk-badge { display: inline-flex; align-items: center; padding: ${i(1)} ${i(6)}; font-size: ${i(11)}; font-weight: 500; line-height: ${i(16)}; white-space: nowrap; }

.oc-sdk-list { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.oc-sdk-row { display: flex; align-items: center; gap: ${i(8)}; width: 100%; min-height: ${i(28)}; padding: ${i(4)} ${i(8)}; text-align: start; }
.oc-sdk-row-lead { flex: 0 0 auto; width: ${i(64)}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
.oc-sdk-row-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-row-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-meta { flex: 0 0 auto; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-list-empty { padding: ${i(16)} ${i(8)}; text-align: center; font-size: 0.8125rem; }

.oc-sdk-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${i(4)}; padding: ${i(40)} ${i(16)}; text-align: center; }
.oc-sdk-empty-title { margin: 0; font-size: 0.8125rem; font-weight: 600; }
.oc-sdk-empty-body { margin: 0; max-width: 32rem; font-size: 0.8125rem; }
.oc-sdk-empty-action { margin-top: ${i(12)}; }

@keyframes oc-sdk-spin { to { transform: rotate(360deg); } }
.oc-sdk-spinner { display: inline-flex; align-items: center; gap: ${i(8)}; font-size: 0.8125rem; }
.oc-sdk-spinner-ring { width: ${i(16)}; height: ${i(16)}; border: 2px solid transparent; animation: oc-sdk-spin .8s linear infinite; }
.oc-sdk-spinner[data-size="sm"] .oc-sdk-spinner-ring { width: ${i(12)}; height: ${i(12)}; }

.oc-sdk-banner { display: flex; align-items: flex-start; gap: ${i(10)}; padding: ${i(10)} ${i(12)}; border: 1px solid transparent; }
.oc-sdk-banner-icon { flex: 0 0 auto; margin-top: ${i(1.5)}; }
.oc-sdk-banner-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: ${i(2)}; }
.oc-sdk-banner-title { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-banner-body { font-size: 0.8125rem; }
.oc-sdk-banner-action { flex: 0 0 auto; }

.oc-sdk-separator { display: flex; align-items: center; gap: ${i(8)}; width: 100%; margin: ${i(8)} 0; font-size: 0.75rem; }
.oc-sdk-separator::before, .oc-sdk-separator::after { content: ""; flex: 1 1 auto; height: 1px; }
.oc-sdk-separator[data-labeled="false"]::after { display: none; }
.oc-sdk-popup > .oc-sdk-separator { width: auto; margin: ${i(2)} ${i(-4)}; }

.oc-sdk-progress { display: flex; flex-direction: column; gap: ${i(4)}; min-width: 0; }
.oc-sdk-progress-label { display: flex; justify-content: space-between; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-progress-track { height: ${i(6)}; overflow: hidden; }
.oc-sdk-progress-fill { height: 100%; transform-origin: left; transition: transform 200ms ease-out; }
.oc-sdk-progress-fill:dir(rtl) { transform-origin: right; }
.oc-sdk-progress-value { display: inline-flex; align-items: center; gap: ${i(2)}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { font-weight: 600; }

.oc-sdk-menu { position: relative; display: inline-flex; }

.oc-sdk-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.oc-sdk-text img { display: block; max-width: 100%; margin: ${i(8)} 0; }

/* Under a finger the controls reach the app's touch sizes: rows and options 44px like its sheets, every other
   control at least 36px. Inputs keep 16px text, below which iOS zooms the page on focus. */
@media (pointer: coarse) {
  .oc-sdk-btn, .oc-sdk-input { height: ${i(40)}; }
  .oc-sdk-btn[data-size="sm"], .oc-sdk-btn[data-size="xs"], .oc-sdk-trigger, .oc-sdk-tab, .oc-sdk-tabs[data-track="true"] > .oc-sdk-tab, .oc-sdk-popup-search .oc-sdk-input { height: ${i(36)}; }
  .oc-sdk-input, .oc-sdk-popup-search .oc-sdk-input { font-size: max(16px, 0.875rem); }
  .oc-sdk-search-clear { width: ${i(36)}; height: ${i(36)}; inset-inline-end: 0; }
  .oc-sdk-row, .oc-sdk-option { min-height: ${i(44)}; }
  .oc-sdk-check { min-height: ${i(36)}; padding: ${i(8)} 0; }
  .oc-sdk-check-thumb { width: ${i(36)}; height: ${i(20)}; margin-top: 0; --oc-sdk-thumb-travel: ${i(16)}; }
  .oc-sdk-check-thumb:dir(rtl) { --oc-sdk-thumb-travel: ${i(-16)}; }
  .oc-sdk-check-thumb::after { width: ${i(16)}; height: ${i(16)}; }
}
`,Ff=`${F0}
.oc-sdk { color: ${P}; font-family: ${Q0}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { background-image: none; ${Zf} }
.oc-sdk-mono { font-family: ${fb}; }
.oc-sdk-muted { color: ${y}; }
${wp("success")}${wp("warning")}${wp("error")}${wp("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${Pp}; --oc-sdk-tone-text: ${df}; }

.oc-sdk-btn { border-radius: ${xr}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${Jf}; }
.oc-sdk-btn[data-variant="default"] { color: ${wc}; background: ${P}; ${pc} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${X(P,90,wc)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${X(P,83,wc)}; }
.oc-sdk-btn[data-variant="secondary"], .oc-sdk-btn[data-variant="outline"] { background: ${X(P,7)}; color: ${P}; ${pc} }
.oc-sdk-btn[data-variant="outline"] { border-top-color: ${X(P,4)}; }
.oc-sdk-btn[data-variant="secondary"]:hover, .oc-sdk-btn[data-variant="outline"]:hover { background: ${X(P,11)}; }
.oc-sdk-btn[data-variant="secondary"]:active, .oc-sdk-btn[data-variant="outline"]:active, .oc-sdk-btn[data-variant="secondary"][aria-expanded="true"], .oc-sdk-btn[data-variant="outline"][aria-expanded="true"] { background: ${X(P,15)}; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; color: ${y}; }
.oc-sdk-btn[data-variant="ghost"]:hover, .oc-sdk-btn[data-variant="ghost"]:active, .oc-sdk-btn[data-variant="ghost"]:focus-visible, .oc-sdk-btn[data-variant="ghost"][aria-expanded="true"] { background: transparent; color: ${P}; }
.oc-sdk-btn[data-variant="destructive"] { background: transparent; color: ${Mc}; ${pc} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: transparent; color: ${X(Mc,78,P)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: transparent; color: ${X(Mc,65,P)}; }
.oc-sdk-btn[data-variant="destructive-confirm"] { color: var(--oc-sdk-danger-ink); background: ${_c}; ${pc} }
.oc-sdk-btn[data-variant="destructive-confirm"]:hover { background: ${X(_c,90,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="destructive-confirm"]:active { background: ${X(_c,80,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="default"]:focus-visible, .oc-sdk-btn[data-variant="destructive-confirm"]:focus-visible { outline-offset: 1.5px; }

.oc-sdk-field-note { color: ${y}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${Mc}; }
.oc-sdk-input { border-radius: ${xr}; background: var(--oc-sdk-field-bg); color: ${Eb}; caret-color: ${Pp}; ${Tb(X(P,16))} }
.oc-sdk-input::placeholder { color: ${y}; }
.oc-sdk-input:hover:not(:focus) { background-image: none; }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${Tb(X(P,45),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${Tb(_c,"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${fb}; }

.oc-sdk-search-icon, .oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${y}; }
.oc-sdk-search-clear { border-radius: ${Jf}; color: ${y}; transition: color 150ms ease-out; }
.oc-sdk-search-clear:hover { background: transparent; color: ${P}; }

.oc-sdk-trigger { border-radius: ${xr}; background: ${Pc(P,"var(--oc-sdk-trigger)")}; color: ${P}; ${pc} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background: ${Pc(P,"var(--oc-sdk-trigger-hover)")}; }
.oc-sdk-trigger[aria-expanded="true"] { background: ${Pc(P,"var(--oc-sdk-trigger-open)")}; }
.oc-sdk-trigger-value[data-empty="true"] { color: ${y}; }
.oc-sdk-trigger-chevron { color: ${y}; }
.oc-sdk-popup { --surface-foreground: var(--oc-sdk-float-fg); --surface-muted-foreground: var(--oc-sdk-float-muted); border-color: var(--oc-sdk-float-edge); border-radius: ${Yf(12)}; background: ${Pc("var(--oc-sdk-float-surface)","var(--oc-sdk-float-opacity)")}; -webkit-backdrop-filter: var(--oc-sdk-float-filter); backdrop-filter: var(--oc-sdk-float-filter); color: var(--oc-sdk-float-fg); box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: ${xr}; }
.oc-sdk-option[data-active="true"], .oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${Kf}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${bb}; color: ${nb}; }
.oc-sdk-option-check { color: ${P}; }
.oc-sdk-option[data-destructive="true"] { color: ${Mc}; }
.oc-sdk-option-hint { color: ${y}; }
.oc-sdk-popup-empty { color: ${y}; }

.oc-sdk-check-box { border-color: ${X(P,40,Mp)}; border-radius: ${Yf(4)}; color: ${wc}; transition: background 150ms ease-out, border-color 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-box { border-color: ${X(P,65,Mp)}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { background: ${P}; border-color: transparent; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${X(P,16)}; transition: background 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-thumb { background: ${X(P,22)}; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${y}; transition: transform 160ms ease-out, background 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${P}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { background: ${wc}; transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
button.oc-sdk-check:focus-visible { box-shadow: none; outline: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { background-image: none; outline: 1.5px solid ${X(P,60)}; outline-offset: 1.5px; }
.oc-sdk-check-desc { color: ${y}; }

.oc-sdk-tabs { border-radius: ${$c}; }
.oc-sdk-tabs[data-track="true"] { background: ${X(P,4)}; box-shadow: none; }
.oc-sdk-tab { border-radius: ${xr}; color: ${y}; transition: color 150ms ease-out; }
.oc-sdk-tab:hover { color: ${P}; }
.oc-sdk-tab[aria-selected="true"] { color: ${nb}; background: ${bb}; border-color: transparent; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${P}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); }
.oc-sdk-tabs-indicator { border-radius: ${xr}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); transition: transform 160ms ease-out, width 160ms ease-out; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tabs-indicator:not([hidden]) ~ .oc-sdk-tab[aria-selected="true"] { background: transparent; ${pc} }
.oc-sdk-tab-count { color: ${y}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${X(P,6)}; color: ${y}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${X("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: ${xr}; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${Kf}; }
.oc-sdk-row[aria-selected="true"] { background: ${bb}; color: ${nb}; }
.oc-sdk-list { border-radius: ${xr}; }
.oc-sdk-list:focus-visible:not(:has(> [data-active="true"])), .oc-sdk-list:focus-visible > .oc-sdk-row[data-active="true"] { ${Zf} }
.oc-sdk-row-lead { font-family: ${fb}; color: ${y}; }
.oc-sdk-row-sub { color: ${y}; }
.oc-sdk-row-meta { color: ${y}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${y}; }

.oc-sdk-empty-body { color: ${y}; }

.oc-sdk-spinner { color: ${y}; }
.oc-sdk-spinner-ring { border-color: ${X("currentColor",24)}; border-top-color: currentColor; border-radius: 9999px; }

.oc-sdk-banner { border-color: transparent; border-radius: ${$c}; background: ${X("var(--oc-sdk-tone)",8)}; }
.oc-sdk-banner-icon { color: var(--oc-sdk-tone); }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-icon ~ .oc-sdk-banner-text > .oc-sdk-banner-title { color: ${P}; }
.oc-sdk-banner-body { color: ${y}; }

.oc-sdk-separator { color: ${y}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${X(Mp,40)}; }

.oc-sdk-progress-label { color: ${y}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${X(P,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${Pp}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${oo("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${oo("success-text","inherit")}; }

.oc-sdk-text a { color: ${df}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: ${xr}; border: 1px solid ${X(Mp,60)}; }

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
`,xo=`
${A_}
${m0}
${Ff}`;var mf=`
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
  cursor: grab;
}

/* Active node drag: raised above siblings so it stays visible over edges. */
.bp-node.bp-dragging {
  cursor: grabbing;
  z-index: 6;
  border-color: color-mix(in srgb, var(--bp-primary) 60%, var(--bp-border));
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--bp-primary) 30%, transparent), 0 14px 30px -16px rgba(0, 0, 0, 0.7);
  transition: none;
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
`;var v0=1500,e0=800,Bc=240,E_=110,oE=280,rE=160,zo=32,cE=760,Yb=0.4,OT=1.8,jf=0.1,iT="bp-view",Bf=4,$r="orchestrator",pE=24,op="C:\\Users\\hspcadmin",qf={running:"运行中",waiting:"待批准",idle:"空闲",error:"失败",unknown:"未知"},lf="节点正在等待批准或表单答复；再次运行会再发一次任务",_E=document.querySelector("#root"),xc=pb(),Hp=!1,Ao=null,W=null,M=null,Uo="",Mr=null,tb=null,Ob=!1,Pb="",ib=!1,vf="",zp="",Kp=null,I=new Set,dp=null,Jp=null,ef=0,Zb=15000,Jo=null,$b=0,Do=null,eo=null,Qb=0,tc=[],go=!1,br=0,nr=0,F=1,ub=new Map,Or=new Map,bo=null,No=null,Wr=!1,or=[],a_=null,Yp="",Zp=new Map,kT=0,Oc=[],oT="",kb=!1,ro=null,Qp=!1,Sb=!1,Sr=null,rT="",m=null,Fp=!1,Ab=!1,Ar=null,cT="",mo=null,uc=null,uo=!1,Gr=null,zr=null,Zr=null,mp="",hb=!1,Lp=null,Ub,Xc,Xp,Lb,tr,Xb,Wo,jp,Bp,Kr,yo,Vp,ic,Vb,qp,Vc,Db,Zc,Qc,lp,_o,so,vp,Ro,kc,ep,o_,Qr,Dc,Wc,Po,Cr,hr,r_,c_,yr,dr,Qo,io,Wb,pr,_r,rr,Fr,wo,Lo,p_,Fc,To,gr,kr,Fo,Rb,yc,yb,Hc,Dp,zc,__,b_,Co,Wp,$o,ir,ho,Ir,co,Q,Oo,Jr,Hb,qc,cr,Tc,Sc,n_,Kc,Yr,Eo,Hr,dc,Ac,Jc,Go,Xo,fo,Vo,Ko,f_,lc,Ec,hc,Ho;function t(o,r){let c=document.createElement("div");if(o)c.className=o;if(r!==void 0)c.textContent=r;return c}function K(o,r){let c=document.createElement("span");if(o)c.className=o;if(r!==void 0)c.textContent=r;return c}function u(o,r){let c=document.createElement("button");return c.type="button",c.className=r,c.textContent=o,c}function Mo(o,r){let c=document.createElement("label");c.className="bp-field";let _=document.createElement("span");return _.textContent=o,c.append(_,r),c}function bE(){xc.onDirectory((o)=>{Ao=o}),xc.onReady((o)=>{_b(o,document.documentElement);let r=o.surface==="page";if(document.documentElement.classList.toggle("bp-surface-panel",!r),o.directory!==void 0)Ao=o.directory;if(Hp)return;if(Hp=!0,nE(),aE(),Bb(),lb(),GT(),_n(),!r)xc.setHeight(cE).catch(()=>{return});ko(),window.setInterval(()=>{ko()},v0),window.setInterval(()=>{$E()},e0)})}async function Z(o,r,c){let _=await xc.serviceRequest({method:o,path:r,body:c===void 0?void 0:JSON.stringify(c)}),p=null;if(_.body)try{p=JSON.parse(_.body)}catch{p=null}return{status:_.status,json:p}}function B(o){if(o&&typeof o==="object"){let r=o,c=typeof r.code==="string"?r.code:"",_=typeof r.message==="string"?r.message:"";if(c&&_)return`${c}（${_}）`;if(c)return c;if(_)return _}return String(o)}function q(o,r){if(o&&typeof o.error==="string"&&o.error)return o.detail?`${o.error}：${o.detail}`:o.error;return`HTTP ${r}`}function nE(){let o=document.createElement("style");o.textContent=mf,document.head.append(o),Ub=t("bp-root");let r=t("bp-top"),c=t("bp-brand");c.append(K("bp-brand-mark"),K("bp-brand-title","Blueprint"));let _=t("bp-actions");Wo=document.createElement("select"),Wo.className="bp-input bp-project-select",Wo.setAttribute("aria-label","按项目筛选画布"),Wo.title="按项目筛选画布节点",Xb=u("+ 新建独立节点","bp-btn bp-btn-primary"),jp=u("全部启动","bp-btn"),Bp=u("全部停止","bp-btn"),Kr=u("回收站 (0)","bp-btn"),Kr.title="打开回收站",Yr=u("收件箱 (0)","bp-btn"),Yr.title="打开收件箱（所有节点的待处理项）",Jc=u("⚙ 设置","bp-btn"),Jc.title="默认节点类型、默认模型与 prompt 模板",Jc.setAttribute("aria-label","设置"),Xc=K("bp-live"),Xc.dataset.live="false",Xp=K("bp-dot"),Xp.dataset.status="idle",Lb=K("bp-live-count","0"),Xc.append(Xp,K("bp-live-label","LIVE"),Lb),_.append(Wo,Xb,jp,Bp,Kr,Yr,Jc,Xc),r.append(c,_),tr=t("bp-banner"),tr.hidden=!0;let p=t("bp-body");yo=document.createElement("aside"),yo.className="bp-detail",yo.hidden=!0;let b=t("bp-detail-head"),f=t("bp-detail-titlerow");Vp=K("bp-dot"),Vp.dataset.status="idle",ic=document.createElement("h2"),ic.className="bp-detail-title",Dc=u("×","bp-icon-btn"),Dc.title="关闭详情",Dc.setAttribute("aria-label","关闭详情"),f.append(Vp,ic,Dc),Vb=t("bp-detail-status"),qp=t("bp-detail-project"),Vc=t("bp-detail-error"),Vc.hidden=!0,Db=t("bp-detail-error-text"),Zc=u("重试","bp-btn bp-btn-primary bp-sm"),Zc.title="清除失败状态并重新发送节点任务",Vc.append(Db,Zc),Qc=t("bp-detail-prompt");let a=t("bp-detail-model");lp=t("bp-detail-model-text","当前模型：默认模型");let E=t("bp-detail-model-row");_o=document.createElement("select"),_o.className="bp-input bp-model-select",_o.setAttribute("aria-label","切换节点模型"),so=document.createElement("select"),so.className="bp-input bp-variant-select",so.setAttribute("aria-label","切换思考强度"),E.append(_o,so),a.append(lp,E);let x=t("bp-detail-model bp-detail-agent");vp=t("bp-detail-model-text",`当前类型：${$r}`);let O=t("bp-detail-model-row");Ro=document.createElement("select"),Ro.className="bp-input bp-model-select",Ro.setAttribute("aria-label","切换节点类型（OpenCode agent）"),O.append(Ro),x.append(vp,O);let k=t("bp-detail-actions");kc=u("运行","bp-btn bp-btn-primary bp-sm"),ep=u("停止","bp-btn bp-sm"),o_=u("编辑","bp-btn bp-sm"),Qr=u("删除节点","bp-btn bp-btn-danger bp-sm"),k.append(kc,ep,o_,Qr),Wc=t("bp-detail-edit"),Wc.hidden=!0,Po=document.createElement("input"),Po.type="text",Po.className="bp-input",Po.maxLength=120,Po.autocomplete="off",Po.setAttribute("aria-label","节点名称"),Cr=document.createElement("textarea"),Cr.className="bp-textarea",Cr.rows=3,Cr.setAttribute("aria-label","任务描述"),hr=t("bp-detail-edit-error"),hr.hidden=!0;let h=t("bp-detail-actions");r_=u("保存","bp-btn bp-btn-primary bp-sm"),c_=u("取消","bp-btn bp-sm"),h.append(r_,c_),Wc.append(Mo("名称",Po),Mo("任务描述",Cr),hr,h),yr=t("bp-delete-confirm"),yr.hidden=!0;let N=document.createElement("label");N.className="bp-check",dr=document.createElement("input"),dr.type="checkbox",N.append(dr,K("","同时删除 OpenCode 会话")),yr.append(N,t("bp-delete-confirm-hint","节点会进入回收站，可在回收站恢复。")),b.append(f,Vb,qp,Vc,Qc,Wc,a,x,k,yr),Qo=t("bp-pending"),Qo.hidden=!0,wo=t("bp-messages"),io=t("bp-liveout"),io.hidden=!0;let $=t("bp-liveout-head");Wb=K("bp-liveout-title","实时输出"),$.append(Wb),pr=t("bp-liveout-tools"),pr.hidden=!0,rr=document.createElement("details"),rr.className="bp-liveout-reason",rr.hidden=!0;let w=document.createElement("summary");w.textContent="思考过程",Fr=t("bp-liveout-reason-body"),rr.append(w,Fr),_r=t("bp-liveout-text"),io.append($,pr,rr,_r);let V=t("bp-composer");Lo=document.createElement("textarea"),Lo.className="bp-textarea",Lo.rows=2,Lo.placeholder="给这个节点发消息…（Ctrl+Enter 发送）",Lo.setAttribute("aria-label","发送给节点的消息"),p_=u("发送","bp-btn bp-btn-primary"),V.append(Lo,p_),yo.append(b,Qo,wo,io,V),Fc=t("bp-canvas-wrap"),To=t("bp-canvas"),gr=t("bp-canvas-inner"),kr=document.createElementNS("http://www.w3.org/2000/svg","svg"),kr.setAttribute("class","bp-edges"),kr.style.display="none",Fo=t("bp-nodes"),gr.append(kr,Fo),To.append(gr),Rb=t("bp-zoom"),yc=u("−","bp-zoom-btn"),yc.title="缩小",yc.setAttribute("aria-label","缩小画布"),yb=K("bp-zoom-label","100%"),Hc=u("+","bp-zoom-btn"),Hc.title="放大",Hc.setAttribute("aria-label","放大画布"),Dp=u("适应","bp-zoom-btn bp-zoom-fit"),Dp.title="缩放到能看全所有节点（已能看全时重置 100%）",Rb.append(yc,yb,Hc,Dp),zc=t("bp-empty"),zc.hidden=!0;let D=t("bp-empty-card"),Yo=u("新建独立节点","bp-btn bp-btn-primary");__=t("bp-empty-title","画布还是空的"),b_=t("bp-empty-sub","新建一个节点，把一句话交给一个 agent，让它开始工作。"),D.append(__,b_,Yo),zc.append(D),Fc.append(To,Rb,zc),p.append(yo,Fc),Co=t("bp-modal-backdrop"),Co.hidden=!0;let Bo=t("bp-modal");Bo.setAttribute("role","dialog"),Bo.setAttribute("aria-modal","true"),Wp=t("bp-modal-title","新建节点"),Wp.id="bp-modal-title",$o=document.createElement("input"),$o.type="text",$o.className="bp-input",$o.placeholder="例如：调研登录流程",$o.maxLength=120,$o.autocomplete="off",ir=document.createElement("textarea"),ir.className="bp-textarea",ir.rows=4,ir.placeholder="节点启动时会把这个任务描述发给 agent…",ho=document.createElement("select"),ho.className="bp-input",ho.setAttribute("aria-label","项目目录"),ho.title="节点所属的项目目录（OpenCode 会话将在此目录打开）",Ir=document.createElement("select"),Ir.className="bp-input",Ho=document.createElement("select"),Ho.className="bp-input",Ho.setAttribute("aria-label","prompt 模板"),co=document.createElement("select"),co.className="bp-input",co.setAttribute("aria-label","节点类型（OpenCode agent）"),Q=document.createElement("select"),Q.className="bp-input",Q.setAttribute("aria-label","模型"),Oo=document.createElement("select"),Oo.className="bp-input",Oo.setAttribute("aria-label","思考强度"),Oo.disabled=!0,Jr=t("bp-modal-error"),Jr.hidden=!0;let Lr=t("bp-modal-actions");Hb=u("取消","bp-btn"),qc=u("创建","bp-btn bp-btn-primary"),Lr.append(Hb,qc),Bo.append(Wp,Mo("名称",$o),Mo("模板",Ho),Mo("任务描述",ir),Mo("项目目录",ho),Mo("父节点",Ir),Mo("节点类型",co),Mo("模型",Q),Mo("思考强度",Oo),Jr,Lr),Co.append(Bo),cr=t("bp-modal-backdrop"),cr.hidden=!0;let fr=t("bp-modal bp-trash-modal");fr.setAttribute("role","dialog"),fr.setAttribute("aria-modal","true");let Tr=t("bp-trash-head");Tr.append(t("bp-modal-title","回收站")),Kc=u("×","bp-icon-btn"),Kc.title="关闭回收站",Kc.setAttribute("aria-label","关闭回收站"),Tr.append(Kc),Tc=t("bp-trash-list");let Ur=t("bp-trash-foot"),lr=t("bp-trash-foot-row"),qo=document.createElement("label");qo.className="bp-check",Sc=document.createElement("input"),Sc.type="checkbox",qo.append(Sc,K("","同时删除 OpenCode 会话")),n_=u("清空回收站","bp-btn bp-btn-danger bp-sm"),lr.append(qo,n_),Ur.append(lr,t("bp-delete-confirm-hint","「彻底删除」和「清空回收站」会遵循这个勾选项；「恢复」不受影响。")),fr.append(Tr,Tc,Ur),cr.append(fr),Eo=t("bp-modal-backdrop"),Eo.hidden=!0;let Zo=t("bp-modal bp-inbox-modal");Zo.setAttribute("role","dialog"),Zo.setAttribute("aria-modal","true");let lo=t("bp-inbox-head");lo.append(t("bp-modal-title","收件箱")),dc=u("×","bp-icon-btn"),dc.title="关闭收件箱",dc.setAttribute("aria-label","关闭收件箱"),lo.append(dc),Ac=t("bp-modal-error"),Ac.hidden=!0,Hr=t("bp-inbox-list"),Zo.append(lo,Ac,Hr),Eo.append(Zo),Go=t("bp-modal-backdrop"),Go.hidden=!0;let po=t("bp-modal bp-settings-modal");po.setAttribute("role","dialog"),po.setAttribute("aria-modal","true");let R=t("bp-trash-head");R.append(t("bp-modal-title","设置")),Ec=u("×","bp-icon-btn"),Ec.title="关闭设置",Ec.setAttribute("aria-label","关闭设置"),R.append(Ec),Xo=document.createElement("select"),Xo.className="bp-input",Xo.setAttribute("aria-label","默认节点类型（OpenCode agent）"),fo=document.createElement("select"),fo.className="bp-input bp-model-select",fo.setAttribute("aria-label","默认模型"),Vo=document.createElement("select"),Vo.className="bp-input bp-variant-select",Vo.setAttribute("aria-label","默认思考强度"),Vo.disabled=!0;let A=t("bp-detail-model-row");A.append(fo,Vo);let Io=t("bp-settings-templates"),Er=t("bp-trash-head");Er.append(t("bp-modal-title bp-settings-subtitle","Prompt 模板")),f_=u("+ 添加模板","bp-btn bp-sm"),Er.append(f_),Ko=t("bp-settings-template-list"),Io.append(Er,t("bp-delete-confirm-hint","新建节点时可选用模板，把内容填入「任务描述」后再修改。名称最多 80 字，最多 20 条。"),Ko),hc=t("bp-modal-error"),hc.hidden=!0;let Rr=t("bp-modal-actions");lc=u("保存","bp-btn bp-btn-primary"),Rr.append(lc),po.append(R,Mo("默认节点类型",Xo),Mo("默认模型",A),Io,hc,Rr),Go.append(po),Ub.append(r,tr,p,Co,cr,Eo,Go),_E.replaceChildren(Ub),fE(Yo),Uc()}function fE(o){Xb.addEventListener("click",tT),o.addEventListener("click",tT),Wo.addEventListener("change",()=>{if(Uo=Wo.value,Pb="",W)mr(W)}),jp.addEventListener("click",()=>void ET("start-all")),Bp.addEventListener("click",()=>void ET("stop-all")),Dc.addEventListener("click",()=>vc()),kc.addEventListener("click",()=>{if(M)Lc(M,"run")}),Zc.addEventListener("click",()=>{if(M)Lc(M,"run")}),ep.addEventListener("click",()=>{if(M)Lc(M,"stop")}),o_.addEventListener("click",yE),r_.addEventListener("click",()=>void Gb()),c_.addEventListener("click",Cb),Po.addEventListener("keydown",(r)=>{if(r.key==="Enter")r.preventDefault(),Gb();else if(r.key==="Escape")r.preventDefault(),Cb()}),Cr.addEventListener("keydown",(r)=>{if(r.key==="Enter"&&(r.ctrlKey||r.metaKey))r.preventDefault(),Gb();else if(r.key==="Escape")r.preventDefault(),Cb()}),Qr.addEventListener("click",DE),dr.addEventListener("change",()=>VE()),Kr.addEventListener("click",zE),Kc.addEventListener("click",gb),n_.addEventListener("click",()=>void YE()),cr.addEventListener("mousedown",(r)=>{if(r.target===cr)gb()}),Yr.addEventListener("click",QE),dc.addEventListener("click",Ib),Eo.addEventListener("mousedown",(r)=>{if(r.target===Eo)Ib()}),p_.addEventListener("click",()=>void aT()),Lo.addEventListener("keydown",(r)=>{if(r.key==="Enter"&&(r.ctrlKey||r.metaKey))r.preventDefault(),aT()}),Fo.addEventListener("click",(r)=>{if(Wr){Wr=!1,r.stopPropagation();return}let c=r.target;if(!c)return;let p=c.closest("[data-node-id]")?.dataset.nodeId;if(!p)return;let b=c.closest("[data-action]");if(b){let f=b.dataset.action;if(f==="run")Lc(p,"run");else if(f==="stop")Lc(p,"stop");return}db(p)}),Fo.addEventListener("keydown",(r)=>{if(r.key!=="Enter"&&r.key!==" ")return;let c=r.target;if(!c||c.closest("[data-action]"))return;let p=c.closest("[data-node-id]")?.dataset.nodeId;if(!p)return;r.preventDefault(),db(p)}),To.addEventListener("click",(r)=>{if(Wr){Wr=!1;return}if(r.target===To||r.target===gr||r.target===Fo)vc()}),xE(),yc.addEventListener("click",()=>{let r=To.getBoundingClientRect();sb(F-jf,r.width/2,r.height/2)}),Hc.addEventListener("click",()=>{let r=To.getBoundingClientRect();sb(F+jf,r.width/2,r.height/2)}),Dp.addEventListener("click",()=>EE()),To.addEventListener("wheel",(r)=>{r.preventDefault();let c=To.getBoundingClientRect();sb(F*(r.deltaY>0?0.9:1.1),r.clientX-c.left,r.clientY-c.top)},{passive:!1}),_o.addEventListener("change",()=>{MT(""),bT()}),so.addEventListener("change",()=>void bT()),Ro.addEventListener("change",()=>void gE()),Q.addEventListener("change",()=>{jr={key:Q.value,variant:""},NT("")}),Oo.addEventListener("change",()=>{jr={key:Q.value,variant:Oo.value}}),co.addEventListener("change",()=>{ec=co.value}),Ho.addEventListener("change",vE),Hb.addEventListener("click",yp),qc.addEventListener("click",()=>void wb()),Co.addEventListener("mousedown",(r)=>{if(r.target===Co)yp()}),Jc.addEventListener("click",()=>void BE()),Ec.addEventListener("click",Nb),lc.addEventListener("click",()=>void lE()),f_.addEventListener("click",mE),fo.addEventListener("change",()=>ZT()),Go.addEventListener("mousedown",(r)=>{if(r.target===Go)Nb()}),$o.addEventListener("keydown",(r)=>{if(r.key==="Enter")r.preventDefault(),wb()}),ir.addEventListener("keydown",(r)=>{if(r.key==="Enter"&&(r.ctrlKey||r.metaKey))r.preventDefault(),wb()}),document.addEventListener("keydown",(r)=>{if(r.key==="Escape"&&!Co.hidden)r.preventDefault(),yp();else if(r.key==="Escape"&&!cr.hidden)r.preventDefault(),gb();else if(r.key==="Escape"&&!Eo.hidden)r.preventDefault(),Ib();else if(r.key==="Escape"&&!Go.hidden)r.preventDefault(),Nb()})}function zb(){let o=dp??Jp?.text??null,r=dp?"error":Jp?.kind??"error";if(!o){tr.hidden=!0,tr.textContent="",delete tr.dataset.kind;return}tr.hidden=!1,tr.textContent=o,tr.dataset.kind=r}function mc(o){if(dp===o)return;dp=o,zb()}function L(o,r="error",c=6000){Jp={text:o,kind:r},zb(),window.clearTimeout(ef),ef=window.setTimeout(()=>{Jp=null,zb()},c)}async function ko(){if(!Hp||ib)return;ib=!0;try{let o;try{o=await Z("GET","/state")}catch(r){mc(`服务不可用：${B(r)}`);return}if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.nodes))mc(null),mr({nodes:o.json.nodes,liveCount:typeof o.json.liveCount==="number"?o.json.liveCount:0,...typeof o.json.trashCount==="number"?{trashCount:o.json.trashCount}:{}});else{let r=o.json??{};if(mc(`读取状态失败：${q(r,o.status)}`),Array.isArray(r.nodes))mr({nodes:r.nodes,liveCount:typeof r.liveCount==="number"?r.liveCount:0,...typeof(o.json??{}).trashCount==="number"?{trashCount:o.json.trashCount}:{}})}if(M){await x_(M);let r=W?.nodes.find((c)=>c.id===M);if(r&&(r.pendingCount??0)>0)await NE(M);else IE()}if(!Eo.hidden)KT();GT(!0)}finally{ib=!1}}function mr(o){if(W=o,Lb.textContent=String(o.liveCount),Xc.dataset.live=o.liveCount>0?"true":"false",Xp.dataset.status=o.liveCount>0?"running":"idle",typeof o.trashCount==="number")Qb=o.trashCount,zT();if(typeof o.inboxCount==="number")kT=o.inboxCount,ZE();AT();let r=ST();if(M&&!o.nodes.some((_)=>_.id===M))vc();else if(M&&!r.some((_)=>_.id===M))vc();let c=r.length>0;if(zc.hidden=c,Fo.hidden=!c,kr.style.display=c?"":"none",Uo)__.textContent="该项目暂无节点",b_.textContent="当前项目过滤后没有节点；切换到「全部项目」查看全部，或把新节点建到该项目。";else __.textContent="画布还是空的",b_.textContent="新建一个节点，把一句话交给一个 agent，让它开始工作。";TE(r),jo(),j()}function ST(){let o=W?.nodes??[];if(!Uo)return o;return o.filter((r)=>(r.directory??op)===Uo)}function AT(){if(!Wo)return;let o=Array.isArray(Mr)?Mr:[],r=JSON.stringify([o,Ao,Uo]),c=[{value:"",label:"全部项目"}];for(let _ of o){let p=Ao!==null&&_.directory===Ao;c.push({value:_.directory,label:p?`${_.name}（当前）`:`${_.name} (${_.nodeCount})`,title:_.directory})}if(Ao&&!o.some((_)=>_.directory===Ao))c.push({value:Ao,label:`当前项目（${Fb(Ao)}）`,title:Ao});if(r!==Pb){Pb=r,Wo.replaceChildren();for(let _ of c){let p=document.createElement("option");if(p.value=_.value,p.textContent=_.label,_.title)p.title=_.title;Wo.append(p)}}if(Uo&&!c.some((_)=>_.value===Uo))Uo="";if(Wo.value!==Uo)Wo.value=Uo}function Fb(o){let r=o.replace(/[\\/]+$/,"");if(!r)return o;let c=Math.max(r.lastIndexOf("\\"),r.lastIndexOf("/"));return(c>=0?r.slice(c+1):r)||r}function mb(o){let r=new Map(o.map((x)=>[x.id,x])),c=[...o].sort((x,O)=>x.createdAt-O.createdAt),_=new Map,p=(x,O)=>{let k=_.get(x.id);if(k!==void 0)return k;let h=0;if(x.parentId&&r.has(x.parentId)&&!O.has(x.id))O.add(x.id),h=1+p(r.get(x.parentId),O);return _.set(x.id,h),h},b=new Map,f=new Map,a=0,E=0;for(let x of c){let O=p(x,new Set),k=b.get(O)??0;b.set(O,k+1);let h=zo+k*oE,N=zo+O*rE;f.set(x.id,{x:h,y:N,depth:O}),a=Math.max(a,h+Bc),E=Math.max(E,N+E_)}return{placed:f,width:a?a+zo:0,height:E?E+zo:0}}function hT(o,r){let c=ub.get(o.id);if(c)return c;let _=o.position;if(_&&Number.isFinite(_.x)&&Number.isFinite(_.y))return{x:_.x,y:_.y};let p=r.get(o.id);return p?{x:p.x,y:p.y}:{x:zo,y:zo}}function TE(o){if(bo)return;let r=(Array.isArray(Mr)?Mr.length:0)>1,{placed:c}=mb(o);Or=new Map(o.map((E)=>[E.id,hT(E,c)]));let _=JSON.stringify([r,o.map((E)=>{let x=Or.get(E.id)??{x:zo,y:zo};return[E.id,E.title,E.prompt,E.parentId,E.status,E.pendingCount??0,E.waitingReason??null,E.agent??$r,E.error??null,E.directory??null,Math.round(x.x),Math.round(x.y)]})]);if(_===vf)return;vf=_;let p=0,b=0;for(let E of Or.values())p=Math.max(p,E.x+Bc),b=Math.max(b,E.y+E_);let f=Math.max(p+zo,1),a=Math.max(b+zo,1);gr.style.width=`${f}px`,gr.style.height=`${a}px`,kr.setAttribute("width",String(f)),kr.setAttribute("height",String(a)),kr.setAttribute("viewBox",`0 0 ${f} ${a}`),Kb(o,Or),Fo.replaceChildren();for(let E of o){let x=Or.get(E.id);if(!x)continue;Fo.append(iE(E,x.x,x.y,r))}}function Kb(o,r){let _=new Map(o.map((b)=>[b.id,b])),p=[];for(let b of o){if(!b.parentId)continue;let f=r.get(b.parentId),a=r.get(b.id);if(!f||!a)continue;let E=f.x+Bc/2,x=f.y+E_,O=a.x+Bc/2,k=a.y,h=x+(k-x)/2,N=document.createElementNS("http://www.w3.org/2000/svg","path");N.setAttribute("d",`M ${E} ${x} V ${h} H ${O} V ${k}`);let $=b.status==="running"||_.get(b.parentId)?.status==="running";N.setAttribute("class",$?"bp-edge bp-edge-live":"bp-edge"),p.push(N)}kr.replaceChildren(...p)}function Uc(){gr.style.transform=`translate(${br}px, ${nr}px) scale(${F})`;let o=pE*F;To.style.backgroundSize=`${o}px ${o}px`,To.style.backgroundPosition=`${br}px ${nr}px`,yb.textContent=`${Math.round(F*100)}%`}function sb(o,r,c){let _=Math.min(OT,Math.max(Yb,o));if(Math.abs(_-F)<0.0001)return;let p=(r-br)/F,b=(c-nr)/F;F=_,br=r-p*F,nr=c-b*F,Uc(),T_()}function EE(){let o=ST();if(o.length===0){br=0,nr=0,F=1,Uc(),T_();return}let{placed:r}=mb(o),c=1/0,_=1/0,p=-1/0,b=-1/0;for(let k of o){let h=hT(k,r);c=Math.min(c,h.x),_=Math.min(_,h.y),p=Math.max(p,h.x+Bc),b=Math.max(b,h.y+E_)}let f=p-c,a=b-_,E=To.getBoundingClientRect(),x=Math.max(E.width-zo*2,50),O=Math.max(E.height-zo*2,50);if(f<=x&&a<=O)F=1;else F=Math.min(1,Math.max(Yb,Math.min(x/f,O/a)));br=(E.width-f*F)/2-c*F,nr=(E.height-a*F)/2-_*F,Uc(),T_()}async function T_(){try{await xc.storage.set(iT,{x:Math.round(br),y:Math.round(nr),zoom:Math.round(F*1000)/1000})}catch{}}async function aE(){try{let o=await xc.storage.get(iT);if(!o||typeof o!=="object")return;let r=typeof o.x==="number"&&Number.isFinite(o.x)?o.x:0,c=typeof o.y==="number"&&Number.isFinite(o.y)?o.y:0,_=typeof o.zoom==="number"&&Number.isFinite(o.zoom)?o.zoom:1;br=r,nr=c,F=Math.min(OT,Math.max(Yb,_)),Uc()}catch{}}function UT(){Fc.classList.add("bp-interacting")}function pT(){Fc.classList.remove("bp-interacting"),To.classList.remove("bp-panning")}function xE(){To.addEventListener("pointerdown",(r)=>{if(r.button!==0)return;Wr=!1;let c=r.target;if(!c)return;let _=c.closest("[data-node-id]");if(_){if(c.closest(".bp-node-head")&&_.dataset.nodeId)tE(_,_.dataset.nodeId,r);return}if(c===To||c===gr||c===Fo)No={pointerId:r.pointerId,startClientX:r.clientX,startClientY:r.clientY,originViewX:br,originViewY:nr,moved:!1},To.classList.add("bp-panning"),UT()}),window.addEventListener("pointermove",(r)=>{if(bo){let c=(r.clientX-bo.startClientX)/F,_=(r.clientY-bo.startClientY)/F;if(!bo.moved&&Math.hypot(c,_)<Bf)return;bo.moved=!0;let p=Math.round(bo.originX+c),b=Math.round(bo.originY+_),f={x:p,y:b};if(ub.set(bo.id,f),Or.set(bo.id,f),bo.card.style.left=`${p}px`,bo.card.style.top=`${b}px`,W)Kb(W.nodes,Or);return}if(No){let c=r.clientX-No.startClientX,_=r.clientY-No.startClientY;if(!No.moved&&Math.hypot(c,_)<Bf)return;No.moved=!0,br=No.originViewX+c,nr=No.originViewY+_,Uc()}});let o=(r)=>{if(bo&&bo.pointerId===r.pointerId){let c=bo;if(bo=null,c.card.classList.remove("bp-dragging"),pT(),c.moved){Wr=!0;let _=ub.get(c.id);if(_&&W)Kb(W.nodes,Or),OE(c.id,_)}return}if(No&&No.pointerId===r.pointerId){let c=No;if(No=null,pT(),c.moved)Wr=!0,T_()}};window.addEventListener("pointerup",o),window.addEventListener("pointercancel",o)}function tE(o,r,c){let _=Or.get(r);if(!_)return;bo={id:r,card:o,pointerId:c.pointerId,startClientX:c.clientX,startClientY:c.clientY,originX:_.x,originY:_.y,moved:!1},o.classList.add("bp-dragging"),UT()}async function OE(o,r){try{let c=await Z("PATCH",`/nodes/${encodeURIComponent(o)}`,{position:r});if(c.status<200||c.status>=300)L(`节点位置保存失败：${q(c.json,c.status)}（画布上保留新位置）`)}catch(c){L(`节点位置保存失败：${B(c)}（画布上保留新位置）`)}}function iE(o,r,c,_){let p=t("bp-node");if(p.dataset.nodeId=o.id,p.dataset.status=o.status,p.style.left=`${r}px`,p.style.top=`${c}px`,p.tabIndex=0,o.id===M)p.classList.add("bp-selected");let b=t("bp-node-head"),f=K("bp-dot");f.dataset.status=o.status;let a=K("bp-node-title",o.title);a.title=o.title;let E=o.agent||$r,x=K("bp-agent-badge",`[${E}]`);if(x.title=`节点类型：${wT(E)}`,b.append(f,a,x),o.status==="waiting"){let D=K("bp-wait-badge",`待批准 ${o.pendingCount??0}`);D.title=o.waitingReason?`等待：${o.waitingReason}`:"等待批准或表单答复",b.append(D)}let O=RT(o),k=t("bp-node-status",O);if(o.status==="error"&&o.error)k.title=o.error;if(_){let D=o.directory??op,Yo=K("bp-proj-badge",Fb(D));Yo.title=`项目：${D}`,k.append(Yo)}let h=o.prompt.replace(/\s+/g," ").trim(),N=t("bp-node-prompt",h||"（无任务描述）");N.title=o.prompt.trim();let $=t("bp-node-actions"),w=u(o.status==="error"?"重试":"运行","bp-mini bp-mini-run");w.dataset.action="run";let V=u("停止","bp-mini bp-mini-stop");return V.dataset.action="stop",$.append(w,V),p.append(b,k,N,$),p}function RT(o){if(o.status==="waiting"){let r=o.pendingCount??0,c=o.waitingReason?` · ${o.waitingReason}`:"";return`${qf.waiting}${r>0?` (${r})`:""}${c}`}return qf[o.status]??o.status}function j(){let o=new Map((W?.nodes??[]).map((k)=>[k.id,k]));for(let k of Fo.querySelectorAll(".bp-node")){let h=k.dataset.nodeId??"",N=o.get(h),$=N?.status==="running",w=N?.status==="waiting",V=k.querySelector('[data-action="run"]'),D=k.querySelector('[data-action="stop"]');if(V)V.textContent=N?.status==="error"?"重试":"运行",V.disabled=$||I.has(`run:${h}`),V.title=w?lf:N?.status==="error"&&N.error?N.error:"";if(D)D.disabled=!$||I.has(`stop:${h}`)}let r=M?o.get(M):void 0,c=r?.status==="running",_=r?.status==="waiting",p=r?Do===r.id:!1,b=r?I.has(`edit:${r.id}`):!1;kc.textContent=r?.status==="error"?"重试":"运行",kc.disabled=!r||c||I.has(`run:${M}`),kc.title=_?lf:r?.status==="error"?"清除失败状态并重新发送节点任务":"",Zc.disabled=!r||I.has(`run:${M??""}`),ep.disabled=!r||!c||I.has(`stop:${M}`),o_.disabled=!r||p||b,Qr.disabled=!r||I.has(`del:${M}`),r_.disabled=!p||b,c_.disabled=b,p_.disabled=!r||I.has("say");let f=r?I.has(`model:${r.id}`):!1,a=Array.isArray(ro)&&ro.length>0,E=wr(ur(_o.value));_o.disabled=!r||f||!a,so.disabled=!r||f||!E||E.variants.length===0;let x=r?I.has(`agent:${r.id}`):!1;Ro.disabled=!r||x||!Array.isArray(m)||m.length===0;let O=I.has("start-all")||I.has("stop-all");jp.disabled=O,Bp.disabled=O}function sT(){for(let o of Fo.querySelectorAll(".bp-node"))o.classList.toggle("bp-selected",o.dataset.nodeId===M)}function db(o){if(M===o)return;Br(),cn(),M=o,zp="",Kp=null,Lo.value="",eb(),rn(),yo.hidden=!1,wo.replaceChildren(t("bp-msg-empty","加载消息中…")),sT(),jo(),j(),x_(o)}function vc(){if(M===null&&yo.hidden)return;Br(),cn(),M=null,zp="",Kp=null,Lo.value="",eb(),rn(),yo.hidden=!0,wo.replaceChildren(),sT(),j()}function jo(){let o=W?.nodes.find((f)=>f.id===M);if(!o){if(!M)yo.hidden=!0;return}yo.hidden=!1,Vp.dataset.status=o.status,ic.textContent=o.title,ic.title=o.title,Vb.textContent=RT(o);let r=o.directory??null;qp.textContent=r?`项目：${r}`:"项目：默认目录（未记录）",qp.title=r??"该节点创建时未记录目录（旧数据），按默认目录处理";let c=o.status==="error";if(Vc.hidden=!c,c)Db.textContent=o.error||"节点执行失败";let _=o.prompt.trim();Qc.textContent=_||"（无任务描述）",Qc.classList.toggle("bp-placeholder",!_);let p=Do===o.id;if(!p&&Do!==null)cn();if(ic.hidden=p,Qc.hidden=p,Wc.hidden=!p,p)Yc();if(Jo&&Jo.nodeId!==o.id)Br();let b=yT(o.id);if(Qr.textContent=b?"再点一次确认删除":"删除节点",yr.hidden=!b,Jo!==null&&!b)Br();if(UE(o),GE(o),DT(o)){if(Zr!==o.id)rn()}else{let f=Lp==="running"||Lp==="waiting";if(zr||Zr===o.id){if(WT(),f)x_(o.id)}}Lp=o.status,j()}function Rc(o){return JSON.stringify([o.providerID,o.id])}function wr(o){if(!o||!Array.isArray(ro))return null;return ro.find((r)=>r.providerID===o.providerID&&r.id===o.id)??null}function jb(o){return`${o.providerID} / ${o.name||o.id}`}function CT(o){if(!o)return"默认模型";let r=wr(o),c=r?r.name||r.id:o.id;return o.variant?`${c} · ${o.variant}`:c}function ur(o){if(!o)return null;try{let r=JSON.parse(o);if(Array.isArray(r)&&typeof r[0]==="string"&&typeof r[1]==="string")return{providerID:r[0],id:r[1]}}catch{}return null}async function Bb(o=!1){if(Sb)return;if(Qp&&!o)return;Sb=!0;try{let r=await Z("GET","/models");if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.models))ro=r.json.models,Qp=!0,Sr=null;else ro=null,Sr=q(r.json??{},r.status)}catch(r){ro=null,Sr=B(r)}finally{if(Sb=!1,!Co.hidden)IT();if(!yo.hidden)jo();if(!Go.hidden)FT()}}async function GT(o=!1){if(Ob)return;if(!o&&Mr!==null)return;Ob=!0;try{let r=await Z("GET","/projects");if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.projects))Mr=r.json.projects,tb=null;else tb=q(r.json??{},r.status)}catch(r){tb=B(r)}finally{if(Ob=!1,AT(),!Co.hidden)gT(!0)}}function kE(){let o=[];if(Array.isArray(Mr)){for(let c of Mr)if(!o.includes(c.directory))o.push(c.directory)}let r=Ao||op;if(!o.includes(r))o.push(r);return o}function SE(o){if(Uo&&o.includes(Uo))return Uo;let r=Ao||op;if(o.includes(r))return r;return o[0]??r}function gT(o=!1){if(!ho)return;let r=ho.value,c=kE();ho.replaceChildren();for(let p of c){let b=document.createElement("option");b.value=p,b.textContent=`${Fb(p)} — ${p}`,b.title=p,ho.append(b)}let _=o&&r&&c.includes(r)?r:SE(c);if(ho.value=_,ho.value!==_)ho.value=c[0]??""}var jr={key:"",variant:""};function IT(){if(!Q)return;let o=jr.key;Q.replaceChildren();let r=document.createElement("option");r.value="";let c=mo?.defaultModel??null;if(Array.isArray(ro)){r.textContent=c?`默认（${CT(c)}）`:"默认（跟随 OpenCode）",r.title=c?"使用设置里的默认模型":"不指定模型，由 OpenCode 决定",Q.disabled=!1,Q.append(r);for(let _ of ro){let p=document.createElement("option");p.value=Rc(_),p.textContent=jb(_),p.title=`${_.providerID}/${_.id}`,Q.append(p)}if(Q.value=o,Q.value!==o)Q.value=""}else if(Sr!==null)r.textContent="模型列表加载失败（将使用默认模型）",Q.disabled=!0,Q.append(r),Q.value="";else r.textContent="加载模型列表中…",Q.disabled=!0,Q.append(r),Q.value="";NT(jr.variant)}function NT(o=""){if(!Oo)return;let r=ur(Q.value),c=wr(r),_=c&&Array.isArray(c.variants)?c.variants:[];Oo.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="默认",Oo.append(p);for(let b of _){let f=document.createElement("option");f.value=b.id,f.textContent=b.id,Oo.append(f)}if(o&&!_.some((b)=>b.id===o)){let b=document.createElement("option");b.value=o,b.textContent=o,Oo.append(b)}Oo.value=o,Oo.disabled=!r||!c||_.length===0}function _T(){let o=mo?.defaultModel??null;jr={key:o?Rc(o):"",variant:o?.variant??""},IT()}function AE(){let o=ur(Q.value);if(!o)return null;let r=Oo.value||void 0;return r?{...o,variant:r}:o}function hE(o){return JSON.stringify([o.id,o.model??null,Array.isArray(ro)?ro.map((r)=>[r.providerID,r.id,r.name,r.variants.map((c)=>c.id).join("|")]):null,Sr])}function MT(o){let r=wr(ur(_o.value)),c=r&&Array.isArray(r.variants)?r.variants:[];so.replaceChildren();let _=document.createElement("option");_.value="",_.textContent="默认",so.append(_);for(let p of c){let b=document.createElement("option");b.value=p.id,b.textContent=p.id,so.append(b)}if(o&&!c.some((p)=>p.id===o)){let p=document.createElement("option");p.value=o,p.textContent=o,so.append(p)}so.value=o}function UE(o){let r=o.model??null;if(lp.textContent=`当前模型：${CT(r)}`,lp.title=r?`${r.providerID}/${r.id}${r.variant?" · "+r.variant:""}`:"跟随 OpenCode 默认模型",I.has(`model:${o.id}`))return;let c=hE(o),_=r?Rc(r):"",p=r?.variant??"";if(c!==rT){rT=c,_o.replaceChildren();let E=document.createElement("option");if(E.value="",E.textContent=Array.isArray(ro)?"默认模型":Sr!==null?"模型列表加载失败":"默认模型（加载中…）",_o.append(E),Array.isArray(ro))for(let x of ro){let O=document.createElement("option");O.value=Rc(x),O.textContent=jb(x),O.title=`${x.providerID}/${x.id}`,_o.append(O)}if(r&&!wr(r)){let x=document.createElement("option");x.value=_,x.textContent=`${r.providerID} / ${r.id}`,_o.append(x)}if(_o.value=_,_o.value!==_)_o.value="";MT(p)}let b=I.has(`model:${o.id}`),f=wr(ur(_o.value)),a=f&&Array.isArray(f.variants)?f.variants:[];_o.disabled=!Array.isArray(ro)||ro.length===0||b,so.disabled=b||!f||a.length===0}function RE(){let o=ur(_o.value);if(!o)return null;let r=so.value||void 0;return r?{...o,variant:r}:o}async function bT(){let o=M;if(!o)return;let r=`model:${o}`;if(I.has(r))return;if(!Array.isArray(ro)){L("模型列表尚未加载，无法切换模型","error"),jo();return}let c=RE();I.add(r),j();try{let _=await Z("POST",`/nodes/${encodeURIComponent(o)}/model`,{model:c});if(_.status>=200&&_.status<300){let p=_.json?.node;if(p&&p.id===o&&W){let b=W.nodes.map((f)=>f.id===o?{...f,model:p.model??null}:f);mr({nodes:b,liveCount:W.liveCount})}ko()}else L(`切换模型失败：${q(_.json??{},_.status)}`,"error")}catch(_){L(`切换模型失败：${B(_)}`,"error")}finally{I.delete(r),jo(),j()}}function wT(o){let r=Array.isArray(m)?m.find((c)=>c.id===o):null;if(r&&r.name&&r.name!==o)return`${r.name} (${o})`;return o}function qb(o){return o.name&&o.name!==o.id?`${o.name} (${o.id})`:o.id}async function lb(o=!1){if(Ab)return;if(Fp&&!o)return;Ab=!0;try{let r=await Z("GET","/agents");if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.agents))m=r.json.agents,Fp=!0,Ar=null;else m=null,Ar=q(r.json??{},r.status)}catch(r){m=null,Ar=B(r)}finally{if(Ab=!1,!Co.hidden)PT();if(!yo.hidden)jo();if(!Go.hidden)FT()}}function vb(){return mo?.defaultAgent?.trim()||$r}var ec=null;function PT(){if(!co)return;co.replaceChildren();let o=vb(),r=document.createElement("option");if(r.value="",r.textContent=`默认（${o}）`,r.title="使用设置里的默认节点类型",co.append(r),Array.isArray(m)&&m.length>0){co.disabled=!1;for(let _ of m){let p=document.createElement("option");p.value=_.id,p.textContent=qb(_),p.title=`节点类型（OpenCode agent）：${_.id}`,co.append(p)}let c=ec===null?o:ec;if(co.value=c,co.value!==c)co.value=""}else if(Ar!==null)r.textContent=`节点类型列表加载失败（将使用默认 ${o}）`,co.disabled=!0,co.value="";else r.textContent="加载节点类型中…",co.disabled=!0,co.value=""}function nT(){ec=null,PT()}function sE(){return co.value||""}function CE(o){return JSON.stringify([o.id,o.agent??$r,Array.isArray(m)?m.map((r)=>[r.id,r.name]):null,Ar])}function GE(o){let r=o.agent||$r;if(vp.textContent=`当前类型：${wT(r)}`,vp.title=`节点类型（OpenCode agent）：${r}`,I.has(`agent:${o.id}`))return;let c=CE(o);if(c!==cT){if(cT=c,Ro.replaceChildren(),Array.isArray(m))for(let p of m){let b=document.createElement("option");b.value=p.id,b.textContent=qb(p),b.title=`节点类型（OpenCode agent）：${p.id}`,Ro.append(b)}if(!Array.isArray(m)||!m.some((p)=>p.id===r)){let p=document.createElement("option");p.value=r,p.textContent=Ar!==null&&!Array.isArray(m)?`${r}（类型列表加载失败）`:r,Ro.append(p)}}if(Ro.value!==r)Ro.value=r;let _=I.has(`agent:${o.id}`);Ro.disabled=_||!Array.isArray(m)||m.length===0}async function gE(){let o=M;if(!o)return;let r=`agent:${o}`;if(I.has(r))return;if(!Array.isArray(m)){L("节点类型列表尚未加载，无法切换","error"),jo();return}let c=Ro.value;I.add(r),j();try{let _=await Z("POST",`/nodes/${encodeURIComponent(o)}/agent`,{agent:c});if(_.status>=200&&_.status<300){let p=_.json?.node;if(p&&p.id===o&&W){let b=W.nodes.map((f)=>f.id===o?{...f,agent:p.agent??c}:f);mr({nodes:b,liveCount:W.liveCount})}ko()}else L(`切换节点类型失败：${q(_.json??{},_.status)}`,"error")}catch(_){L(`切换节点类型失败：${B(_)}`,"error")}finally{I.delete(r),jo(),j()}}function eb(){if(or=[],a_=null,Yp="",Qo)Qo.replaceChildren(),Qo.hidden=!0}function IE(){if(or.length===0&&Yp===""&&a_===null)return;eb()}async function NE(o){let r;try{r=await Z("GET",`/nodes/${encodeURIComponent(o)}/pending`)}catch(c){mc(`服务不可用：${B(c)}`);return}if(M!==o)return;if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.pending))or=r.json.pending,a_=o,$T();else if(r.status!==404)L(`读取待办失败：${q(r.json??{},r.status)}`,"error")}function $T(){let o=JSON.stringify(or);if(o===Yp)return;if(Yp=o,Qo.replaceChildren(),Qo.hidden=or.length===0,or.length===0)return;Qo.append(t("bp-pending-title",`待处理（${or.length}）`));let r=a_;for(let c of or)Qo.append(c.kind==="permission"?LT(c,r):VT(c,r))}function uT(o,r){return`${o??""}::${r}`}function LT(o,r){let c=t("bp-pending-card");c.dataset.pendingKind="permission",c.dataset.pendingId=o.id;let _=t("bp-pending-head");if(_.append(K("bp-pending-kind","权限请求"),K("bp-pending-action",o.action||"unknown")),c.append(_),o.message)c.append(t("bp-pending-msg",o.message));let p=Array.isArray(o.resources)?o.resources:[];if(p.length>0){let x=t("bp-pending-resources");for(let O of p)x.append(t("bp-pending-resource",String(O)));c.append(x)}let b=t("bp-pending-actions"),f=u("批准 (once)","bp-btn bp-btn-primary bp-sm");f.addEventListener("click",()=>void jc(o,{decision:"once"},{nodeId:r}));let a=u("总是允许 (always)","bp-btn bp-sm");a.addEventListener("click",()=>void jc(o,{decision:"always"},{nodeId:r}));let E=u("拒绝 (reject)","bp-btn bp-btn-danger bp-sm");return E.addEventListener("click",()=>void jc(o,{decision:"reject"},{nodeId:r})),b.append(f,a,E),c.append(b),c}function fT(o){if(o===void 0||o===null)return"";if(Array.isArray(o))return o.map(String).join(",");return String(o)}function on(o,r){if(o.hidden)return!1;if(!Array.isArray(o.when)||o.when.length===0)return!0;for(let c of o.when){if(!c||typeof c.key!=="string")continue;let _=fT(r[c.key])===fT(c.value);if(c.op==="eq"&&!_)return!1;if(c.op==="neq"&&_)return!1}return!0}function XT(o){let r={};for(let c of o)r[c.field.key]=c.read();return r}function ME(o,r){if(o.type==="boolean")return r.checked;if(o.type==="multiselect")return Array.from(r.selectedOptions).map((_)=>_.value);return r.value}function wE(o,r,c,_){let p=t("bp-form-field");p.dataset.fieldKey=r.key;let b=r.title||r.key,f=c[r.key]!==void 0?c[r.key]:r.default;if(r.type==="external"){if(p.append(t("bp-form-label",`${b}（外部内容，无需填写）`)),r.description)p.append(t("bp-form-desc",r.description));if(typeof r.url==="string"&&r.url){let O=document.createElement("a");O.href=r.url,O.target="_blank",O.rel="noreferrer",O.textContent=r.url,O.className="bp-form-link",p.append(O)}return null}let a;if(r.type==="boolean"){let O=document.createElement("label");O.className="bp-form-check";let k=document.createElement("input");if(k.type="checkbox",k.checked=f===!0,O.append(k,K("",b)),p.append(O),r.description)p.append(t("bp-form-desc",r.description));a=k}else{let O=document.createElement("label");if(O.className="bp-form-label",O.textContent=`${b}${r.required?" *":""}`,p.append(O),r.type==="string"&&Array.isArray(r.options)&&r.options.length>0){let k=document.createElement("select");k.className="bp-input";let h=document.createElement("option");h.value="",h.textContent=r.required?"请选择…":"（不填写）",k.append(h);for(let $ of r.options){let w=document.createElement("option");if(w.value=String($.value),w.textContent=$.label||$.value,$.description)w.title=$.description;k.append(w)}let N=typeof f==="string"?f:"";if(k.value=N,k.value!==N)k.value="";a=k}else if(r.type==="multiselect"){let k=document.createElement("select");k.className="bp-input",k.multiple=!0;let h=Array.isArray(r.options)?r.options:[];k.size=Math.min(Math.max(h.length,2),5);let N=new Set(Array.isArray(f)?f.map(String):[]);for(let $ of h){let w=document.createElement("option");if(w.value=String($.value),w.textContent=$.label||$.value,$.description)w.title=$.description;w.selected=N.has(String($.value)),k.append(w)}a=k}else if(r.type==="number"||r.type==="integer"){let k=document.createElement("input");if(k.type="number",k.className="bp-input",k.step=r.type==="integer"?"1":"any",typeof r.minimum==="number")k.min=String(r.minimum);if(typeof r.maximum==="number")k.max=String(r.maximum);k.value=typeof f==="number"||typeof f==="string"?String(f):"",a=k}else{let k=document.createElement("input");if(k.type=r.format==="email"?"email":r.format==="uri"?"url":r.format==="date"?"date":r.format==="date-time"?"datetime-local":"text",k.className="bp-input",r.placeholder)k.placeholder=r.placeholder;if(typeof r.minLength==="number")k.minLength=r.minLength;if(typeof r.maxLength==="number")k.maxLength=r.maxLength;k.value=typeof f==="string"?f:"",a=k}if(p.append(a),r.description)p.append(t("bp-form-desc",r.description))}let E;E={field:r,wrap:p,read:()=>ME(r,a)};let x=()=>{let O=Zp.get(o)??{};O[r.key]=E.read(),Zp.set(o,O);let k={};for(let h of _)k[h.field.key]=h.read();k[r.key]=E.read();for(let h of _)h.wrap.hidden=!on(h.field,k)};return a.addEventListener("input",x),a.addEventListener("change",x),_.push(E),E}function PE(o){let r={},c=XT(o);for(let _ of o){let p=_.field;if(!on(p,c))continue;let b=p.title||p.key,f=c[p.key];if(p.type==="string"){let a=typeof f==="string"?f:f===void 0||f===null?"":String(f);if(a===""){if(p.required)return{answer:r,error:`请填写「${b}」`};continue}r[p.key]=a}else if(p.type==="number"||p.type==="integer"){let a=typeof f==="string"?f.trim():f===void 0||f===null?"":String(f);if(a===""){if(p.required)return{answer:r,error:`请填写「${b}」`};continue}let E=Number(a);if(!Number.isFinite(E))return{answer:r,error:`「${b}」必须是数字`};if(p.type==="integer"&&!Number.isInteger(E))return{answer:r,error:`「${b}」必须是整数`};r[p.key]=E}else if(p.type==="boolean")r[p.key]=f===!0;else if(p.type==="multiselect"){let a=Array.isArray(f)?f.map(String):[];if(a.length===0){if(p.required)return{answer:r,error:`请至少选择一项「${b}」`};continue}r[p.key]=a}else if(typeof f==="string"&&f!=="")r[p.key]=f;else if(p.required)return{answer:r,error:`请填写「${b}」`}}return{answer:r}}function VT(o,r){let c=o.form??{id:o.id,title:o.title??"",fields:[]},_=c.title||o.title||o.id,p=t("bp-pending-card");p.dataset.pendingKind="form",p.dataset.pendingId=o.id;let b=t("bp-pending-head");b.append(K("bp-pending-kind","表单"),K("bp-pending-action",_)),p.append(b);let f=uT(r,o.id),a=Zp.get(f)??{},E=[],x=t("bp-form-fields"),O=Array.isArray(c.fields)?c.fields:[];for(let w of O){if(!w||typeof w.key!=="string"||w.hidden)continue;let V=wE(f,w,a,E);if(V)x.append(V.wrap)}if(E.length===0)x.append(t("bp-form-desc","这个表单没有可填写的字段，可直接提交。"));let k=XT(E);for(let w of E)w.wrap.hidden=!on(w.field,k);p.append(x);let h=t("bp-pending-actions"),N=u("提交","bp-btn bp-btn-primary bp-sm");N.addEventListener("click",()=>{let w=PE(E);if(w.error){let V=`表单「${_}」：${w.error}`;if(r&&!Eo.hidden)Nr(V);else L(V,"error");return}jc(o,{body:{answer:w.answer}},{nodeId:r})});let $=u("取消表单","bp-btn bp-sm");return $.addEventListener("click",()=>void jc(o,{cancel:!0},{nodeId:r})),h.append(N,$),p.append(h),p}function TT(o,r,c){for(let _ of[Qo,Hr]){if(!_)continue;for(let p of _.querySelectorAll(".bp-pending-card")){if(p.dataset.pendingKind!==o||p.dataset.pendingId!==r)continue;for(let b of p.querySelectorAll("button, input, select"))b.disabled=c;p.classList.toggle("bp-pending-busy",c)}}}async function jc(o,r,c={}){let _=c.nodeId!==void 0?c.nodeId:M;if(!_)return;let p=`reply:${o.kind}:${o.id}`;if(I.has(p))return;I.add(p),TT(o.kind,o.id,!0);let b={kind:o.kind,id:o.id,...r};try{let f=await Z("POST",`/nodes/${encodeURIComponent(_)}/reply`,b);if(f.status>=200&&f.status<300){if(M===_){if(or=or.filter((E)=>!(E.kind===o.kind&&E.id===o.id)),$T(),W?.nodes.find((E)=>E.id===_))jo()}if(!Eo.hidden)Oc=Oc.filter((a)=>!(a.nodeId===_&&a.kind===o.kind&&a.id===o.id)),pn(),Nr(null);Zp.delete(uT(_,o.id)),ko()}else{let a=`提交失败：${q(f.json??{},f.status)}`;if(!Eo.hidden)Nr(a);else L(a,"error")}}catch(f){let a=`提交失败：${B(f)}`;if(!Eo.hidden)Nr(a);else L(a,"error")}finally{I.delete(p),TT(o.kind,o.id,!1),j()}}function DT(o){return o.status==="running"||o.status==="waiting"||(o.pendingCount??0)>0}function rn(){if(zr=null,Zr=null,mp="",Lp=null,io)io.hidden=!0,io.scrollTop=0;if(pr)pr.replaceChildren();if(_r)_r.textContent="",_r.classList.remove("bp-placeholder-text");if(Fr)Fr.textContent="";if(rr)rr.hidden=!0}function WT(){if(zr=null,Zr=null,mp="",io)io.hidden=!0;if(pr)pr.replaceChildren();if(_r)_r.textContent="",_r.classList.remove("bp-placeholder-text");if(Fr)Fr.textContent="";if(rr)rr.hidden=!0}async function $E(){if(!Hp||hb)return;let o=M;if(!o)return;let r=W?.nodes.find((c)=>c.id===o);if(!r||!DT(r)){if(zr||Zr)WT();return}hb=!0;try{let c;try{c=await Z("GET",`/nodes/${encodeURIComponent(o)}/live`)}catch{return}if(M!==o)return;if(c.status>=200&&c.status<300&&c.json&&typeof c.json==="object"){if(zr=c.json,Zr=o,uE(),zr.status==="idle"&&r.status!=="idle")ko()}}finally{hb=!1}}function uE(){let o=zr,r=Zr;if(!o||!r||M!==r)return;let c=o.current??{text:"",reasoning:"",tools:[]},_=Array.isArray(c.tools)?c.tools:[],p=typeof c.text==="string"?c.text:"",b=typeof c.reasoning==="string"?c.reasoning:"",f=typeof o.status==="string"?o.status:"";io.hidden=!1,Wb.textContent=f==="waiting"?"实时输出（等待批准/答复）":"实时输出";let a=JSON.stringify([r,f,p,b,_.map((O)=>[O.name,O.state,O.detail??""])]);if(a===mp)return;let E=io.scrollHeight-io.scrollTop-io.clientHeight<48;mp=a,pr.hidden=_.length===0,pr.replaceChildren();for(let O of _){let k=t("bp-liveout-tool");k.dataset.state=O.state;let h=O.name||"tool";k.textContent=`[tool] ${h} ${O.state}${O.detail?" · "+O.detail:""}`,k.title=k.textContent,pr.append(k)}rr.hidden=b==="",Fr.textContent=b;let x=!p&&_.length===0&&!b;if(_r.textContent=x?"等待模型输出…":p,_r.classList.toggle("bp-placeholder-text",x),E)io.scrollTop=io.scrollHeight}async function x_(o){let r;try{r=await Z("GET",`/nodes/${encodeURIComponent(o)}/messages`)}catch(c){mc(`服务不可用：${B(c)}`);return}if(M!==o)return;if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.messages))LE(o,r.json.messages);else if(r.status!==404)L(`读取消息失败：${q(r.json??{},r.status)}`,"error")}function LE(o,r){let c=JSON.stringify(r),_=Kp===o;if(_&&c===zp)return;let p=!_||wo.scrollHeight-wo.scrollTop-wo.clientHeight<48;if(zp=c,Kp=o,wo.replaceChildren(),r.length===0){wo.append(t("bp-msg-empty","还没有消息。点击「运行」让节点开始工作，或在下方发送消息。"));return}for(let b of r)wo.append(XE(b));if(p)wo.scrollTop=wo.scrollHeight}function XE(o){let r=o.role==="user"||o.role==="assistant"?o.role:"other",c=t(`bp-msg bp-msg-${r}`),_=t("bp-bubble"),p=typeof o.text==="string"?o.text:"",b=Array.isArray(o.tools)?o.tools:[];if(p)_.append(t("bp-msg-text",p));for(let f of b)_.append(t("bp-tool",`[tool] ${f}`));if(!p&&b.length===0)_.append(t("bp-tool","…"));return c.append(_),c}async function Lc(o,r){let c=`${r}:${o}`;if(I.has(c))return;I.add(c),j();let _=W?.nodes.find((a)=>a.id===o),p=r==="run"&&_?.status==="error",b=r==="stop"?"stop":p?"retry":"start",f=r==="stop"?"停止":p?"重试":"启动";try{let a=await Z("POST",`/nodes/${encodeURIComponent(o)}/${b}`);if(!(a.status>=200&&a.status<300))L(`${f}失败：${q(a.json??{},a.status)}`,"error")}catch(a){L(`${f}失败：${B(a)}`,"error")}finally{I.delete(c),j(),ko()}}async function ET(o){if(I.has("start-all")||I.has("stop-all"))return;I.add(o),j();let r=o==="start-all"?"全部启动":"全部停止";try{let c=await Z("POST",`/${o}`);if(c.status>=200&&c.status<300){let p=((c.json??{}).results??[]).filter((b)=>!b.ok);if(p.length>0){let b=p[0],f=`${b.title??b.id}：${b.error??"失败"}${b.detail?" — "+b.detail:""}`;L(`${r}：${p.length} 个节点失败（${f}）`,"warn",8000)}}else L(`${r}失败：${q(c.json??{},c.status)}`,"error")}catch(c){L(`${r}失败：${B(c)}`,"error")}finally{I.delete(o),j(),ko()}}async function aT(){let o=M;if(!o)return;let r=Lo.value.trim();if(!r){Lo.focus();return}if(I.has("say"))return;I.add("say"),j();try{let c=await Z("POST",`/nodes/${encodeURIComponent(o)}/say`,{text:r});if(c.status>=200&&c.status<300){if(M===o)Lo.value="";await x_(o),ko()}else L(`发送失败：${q(c.json??{},c.status)}`,"error")}catch(c){L(`发送失败：${B(c)}`,"error")}finally{I.delete("say"),j()}}function Br(){if(Jo===null)return;Jo=null,window.clearTimeout($b),Qr.textContent="删除节点",yr.hidden=!0,dr.checked=!1}function yT(o){return Jo!==null&&Jo.nodeId===o&&Date.now()<Jo.expireAt}function HT(){window.clearTimeout($b),$b=window.setTimeout(()=>{let o=Jo;if(!o||Date.now()<o.expireAt)return;Br()},Zb+50)}function VE(){if(!Jo)return;Jo.expireAt=Date.now()+Zb,HT()}function DE(){let o=M;if(!o)return;if(yT(o)){let r=dr.checked;Br(),WE(o,r);return}Jo={nodeId:o,expireAt:Date.now()+Zb},HT(),dr.checked=!1,yr.hidden=!1,Qr.textContent="再点一次确认删除"}async function WE(o,r){let c=`del:${o}`;if(I.has(c))return;I.add(c),j();try{let _=await Z("DELETE",`/nodes/${encodeURIComponent(o)}`,{deleteSession:r});if(_.status>=200&&_.status<300){let p=_.json??{};if(typeof p.sessionDeleteError==="string"&&p.sessionDeleteError)L(`节点已移入回收站，但删除 OpenCode 会话失败：${p.sessionDeleteError}`,"warn",8000);if(M===o)vc();if(ko(),!cr.hidden)rp()}else L(`删除失败：${q(_.json??{},_.status)}`,"error")}catch(_){L(`删除失败：${B(_)}`,"error")}finally{I.delete(c),j()}}function cn(){if(Do=null,eo=null,hr)hr.hidden=!0,hr.textContent=""}function Yc(){if(!hr)return;hr.hidden=!eo,hr.textContent=eo??""}function yE(){let o=M;if(!o)return;let r=W?.nodes.find((c)=>c.id===o);if(!r)return;Br(),Do=o,eo=null,Po.value=r.title,Cr.value=r.prompt,jo(),j(),Po.focus()}function Cb(){if(Do===null)return;Do=null,eo=null,jo(),j()}async function Gb(){let o=Do;if(!o)return;let r=`edit:${o}`;if(I.has(r))return;let c=Po.value.trim();if(!c){eo="节点名称不能为空",Yc(),j(),Po.focus();return}I.add(r),eo=null,Yc(),j();try{let _=await Z("PATCH",`/nodes/${encodeURIComponent(o)}`,{title:c,prompt:Cr.value.trim()}),p=_.json?.node;if(_.status>=200&&_.status<300&&p&&p.id===o){if(Do===o)Do=null,eo=null;if(W){let b=W.nodes.map((f)=>f.id===o?{...f,title:p.title,prompt:p.prompt}:f);mr({...W,nodes:b})}ko()}else if(Do===o)eo=`保存失败：${q(_.json??{},_.status)}`,Yc()}catch(_){if(Do===o)eo=`保存失败：${B(_)}`,Yc()}finally{I.delete(r),j()}}function zT(){if(!Kr)return;Kr.textContent=`回收站 (${Qb})`,Kr.title="打开回收站"}function HE(o){if(typeof o!=="number"||!Number.isFinite(o))return"";let r=new Date(o),c=(_)=>String(_).padStart(2,"0");return`${r.getFullYear()}-${c(r.getMonth()+1)}-${c(r.getDate())} ${c(r.getHours())}:${c(r.getMinutes())}:${c(r.getSeconds())}`}function zE(){cr.hidden=!1,Pr(),rp()}function gb(){cr.hidden=!0}async function rp(){let o;try{o=await Z("GET","/trash")}catch(r){L(`读取回收站失败：${B(r)}`,"error");return}if(!(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.items))){L(`读取回收站失败：${q(o.json??{},o.status)}`,"error");return}tc=o.json.items,Qb=tc.length,zT(),Pr()}function Pr(){if(!Tc)return;if(Tc.replaceChildren(),tc.length===0)Tc.append(t("bp-trash-empty","回收站是空的"));else for(let o of tc)Tc.append(KE(o));n_.disabled=go||tc.length===0,Sc.disabled=go}function KE(o){let r=t("bp-trash-item");r.dataset.trashId=o.id;let c=t("bp-trash-item-head"),_=K("bp-trash-item-title",o.title);_.title=o.title,c.append(_);let p=t("bp-trash-item-meta"),b=K("",`删除时间：${HE(o.deletedAt)}`);b.title=String(o.deletedAt);let f=K("",o.sessionId?"已绑定 OpenCode 会话":"未绑定会话");if(o.sessionId)f.title=o.sessionId;p.append(b,f);let a=t("bp-trash-item-actions"),E=u("恢复","bp-btn bp-btn-primary bp-sm");E.disabled=go,E.addEventListener("click",()=>void dE(o.id));let x=u("彻底删除","bp-btn bp-btn-danger bp-sm");return x.disabled=go,x.addEventListener("click",()=>void JE(o.id)),a.append(E,x),r.append(c,p,a),r}async function dE(o){if(go)return;go=!0,Pr();try{let r=await Z("POST",`/trash/${encodeURIComponent(o)}/restore`);if(r.status>=200&&r.status<300)await rp(),ko();else L(`恢复失败：${q(r.json??{},r.status)}`,"error")}catch(r){L(`恢复失败：${B(r)}`,"error")}finally{go=!1,Pr()}}async function JE(o){if(go)return;let r=Sc.checked;go=!0,Pr();try{let c=await Z("DELETE",`/trash/${encodeURIComponent(o)}`,{deleteSession:r});if(c.status>=200&&c.status<300){let _=c.json??{};if(typeof _.sessionDeleteError==="string"&&_.sessionDeleteError)L(`节点已彻底删除，但删除 OpenCode 会话失败：${_.sessionDeleteError}`,"warn",8000);await rp(),ko()}else L(`彻底删除失败：${q(c.json??{},c.status)}`,"error")}catch(c){L(`彻底删除失败：${B(c)}`,"error")}finally{go=!1,Pr()}}async function YE(){if(go||tc.length===0)return;let o=Sc.checked;go=!0,Pr();try{let r=await Z("POST","/trash/empty",{deleteSession:o});if(r.status>=200&&r.status<300){let c=r.json??{},_=Array.isArray(c.sessionDeleteErrors)?c.sessionDeleteErrors.length:0;if(_>0)L(`回收站已清空：移除 ${c.removed??0} 个节点，删除 ${c.sessionsDeleted??0} 个会话，${_} 个会话删除失败`,"warn",8000);await rp(),ko()}else L(`清空回收站失败：${q(r.json??{},r.status)}`,"error")}catch(r){L(`清空回收站失败：${B(r)}`,"error")}finally{go=!1,Pr()}}function ZE(){if(!Yr)return;Yr.textContent=`收件箱 (${kT})`,Yr.title="打开收件箱（所有节点的待处理项）"}function Nr(o){if(!Ac)return;Ac.textContent=o??"",Ac.hidden=!o}function QE(){Nr(null),Eo.hidden=!1,pn(),KT()}function Ib(){Eo.hidden=!0,Nr(null)}async function KT(){if(kb)return;kb=!0;try{let o;try{o=await Z("GET","/inbox")}catch(r){let c=`读取收件箱失败：${B(r)}`;if(!Eo.hidden)Nr(c);else L(c,"error");return}if(!(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.items))){let r=`读取收件箱失败：${q(o.json??{},o.status)}`;if(!Eo.hidden)Nr(r);else L(r,"error");return}Oc=o.json.items,pn()}finally{kb=!1}}function pn(){if(!Hr)return;let o=JSON.stringify(Oc);if(o===oT)return;if(oT=o,Hr.replaceChildren(),Oc.length===0){Hr.append(t("bp-inbox-empty","收件箱是空的"));return}for(let r of Oc)Hr.append(FE(r))}function FE(o){let r=t("bp-inbox-item");r.dataset.inboxNodeId=o.nodeId;let c=t("bp-inbox-item-head"),_=K("bp-inbox-item-title",o.nodeTitle||o.nodeId);return _.title=o.nodeTitle||o.nodeId,c.append(_),r.append(c),r.append(o.kind==="permission"?LT(o,o.nodeId):VT(o,o.nodeId)),r}var Jb=20;function dT(o){let r=o&&typeof o==="object"?o:{},c=r.defaultModel&&typeof r.defaultModel==="object"?r.defaultModel:null,_=Array.isArray(r.templates)?r.templates:[];return{defaultAgent:typeof r.defaultAgent==="string"&&r.defaultAgent?r.defaultAgent:$r,defaultModel:c&&typeof c.providerID==="string"&&typeof c.id==="string"?{providerID:c.providerID,id:c.id,...c.variant?{variant:c.variant}:{}}:null,templates:_.filter((p)=>p&&typeof p.name==="string"&&typeof p.prompt==="string").map((p)=>({name:p.name,prompt:p.prompt}))}}function _n(o=!1){if(uc)return uc;if(mo&&!o)return Promise.resolve();return uc=(async()=>{try{let r=await Z("GET","/settings");if(r.status>=200&&r.status<300&&r.json&&r.json.settings&&typeof r.json.settings==="object")mo=dT(r.json.settings)}catch{}finally{uc=null}})(),uc}function ac(){if(!hc)return;hc.hidden=!Gr,hc.textContent=Gr??""}function qr(){if(!Ko)return;let o=Ko.querySelectorAll(".bp-template-row").length;f_.disabled=uo||o>=Jb,lc.disabled=uo,lc.textContent=uo?"保存中…":"保存",Ec.disabled=uo;for(let r of Ko.querySelectorAll("input, textarea, button"))r.disabled=uo;Ko.classList.toggle("bp-pending-busy",uo)}function JT(o){Xo.replaceChildren();let r=Array.isArray(m)?m:null;if(r&&r.length>0){Xo.disabled=!1;for(let c of r){let _=document.createElement("option");_.value=c.id,_.textContent=qb(c),_.title=`节点类型（OpenCode agent）：${c.id}`,Xo.append(_)}}else Xo.disabled=!0;if(!r||!r.some((c)=>c.id===o)){let c=document.createElement("option");c.value=o,c.textContent=Ar!==null&&!r?`${o}（列表加载失败）`:o,Xo.append(c)}Xo.value=o}function YT(o){fo.replaceChildren();let r=document.createElement("option");r.value="",r.textContent="跟随 OpenCode（不设置）",fo.append(r);let c=Array.isArray(ro)?ro:null;if(c){fo.disabled=!1;for(let p of c){let b=document.createElement("option");b.value=Rc(p),b.textContent=jb(p),b.title=`${p.providerID}/${p.id}`,fo.append(b)}}else fo.disabled=!0,r.textContent=Sr!==null?"模型列表加载失败":"加载模型列表中…";let _=o?Rc(o):"";if(o&&!wr(o)){let p=document.createElement("option");if(p.value=_,p.textContent=`${o.providerID} / ${o.id}`,Array.isArray(ro))p.title="这个模型不在当前列表里，新建节点时会回落到 OpenCode 默认模型";fo.append(p)}if(fo.value=_,fo.value!==_)fo.value="";ZT(o?.variant??"")}function ZT(o=""){let r=ur(fo.value),c=wr(r),_=c&&Array.isArray(c.variants)?c.variants:[];Vo.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="默认",Vo.append(p);for(let b of _){let f=document.createElement("option");f.value=b.id,f.textContent=b.id,Vo.append(f)}if(o&&!_.some((b)=>b.id===o)){let b=document.createElement("option");b.value=o,b.textContent=o,Vo.append(b)}Vo.value=o,Vo.disabled=!r||!c||_.length===0&&!o}function QT(){let o=ur(fo.value);if(!o)return null;let r=Vo.value||void 0;return r?{...o,variant:r}:o}function FT(){JT(Xo.value||vb()),YT(QT())}function mT(o="",r=""){let c=t("bp-template-row"),_=t("bp-template-row-head"),p=document.createElement("input");p.type="text",p.className="bp-input bp-template-name",p.placeholder="模板名称",p.maxLength=80,p.autocomplete="off",p.value=o,p.setAttribute("aria-label","模板名称");let b=u("删除","bp-btn bp-btn-danger bp-sm");b.title="删除这条模板（保存后生效）",b.addEventListener("click",()=>{c.remove(),qr()}),_.append(p,b);let f=document.createElement("textarea");return f.className="bp-textarea bp-template-prompt",f.rows=3,f.placeholder="模板内容：选中后原样填入新节点的「任务描述」，仍可修改",f.value=r,f.setAttribute("aria-label","模板内容"),c.append(_,f),c}function mE(){Ko.querySelector(".bp-trash-empty")?.remove();let o=mT();Ko.append(o),qr(),o.querySelector(".bp-template-name")?.focus()}function jE(){let o=mo??{defaultAgent:$r,defaultModel:null,templates:[]};if(JT(o.defaultAgent),YT(o.defaultModel),Ko.replaceChildren(),o.templates.length===0)Ko.append(t("bp-trash-empty","还没有模板。点「添加模板」新建一条。"));else for(let r of o.templates)Ko.append(mT(r.name,r.prompt));qr()}async function BE(){if(Gr=null,ac(),Go.hidden=!1,uo=!0,qr(),await _n(!0),uo=!1,Go.hidden)return;if(!mo){Gr="读取设置失败：服务不可用",ac(),qr();return}if(jE(),!Qp||Sr!==null)Bb(!0);if(!Fp||Ar!==null)lb(!0)}function Nb(){if(uo)return;Go.hidden=!0}function qE(){let o=[];for(let r of Ko.querySelectorAll(".bp-template-row")){let c=(r.querySelector(".bp-template-name")?.value??"").trim(),_=r.querySelector(".bp-template-prompt")?.value??"";o.push({name:c,prompt:_})}return{defaultAgent:Xo.value||vb(),defaultModel:QT(),templates:o}}async function lE(){if(uo)return;let o=qE(),r=o.templates.filter((c)=>c.name||c.prompt.trim());if(r.length>Jb){Gr=`模板最多 ${Jb} 条（当前 ${r.length} 条）`,ac();return}uo=!0,Gr=null,ac(),qr();try{let c=await Z("PATCH","/settings",{defaultAgent:o.defaultAgent,defaultModel:o.defaultModel,templates:r});if(c.status>=200&&c.status<300&&c.json?.settings&&typeof c.json.settings==="object"){mo=dT(c.json.settings),Go.hidden=!0,L("设置已保存","ok",3000);return}Gr=`保存失败：${q(c.json??{},c.status)}`,ac()}catch(c){Gr=`保存失败：${B(c)}`,ac()}finally{uo=!1,qr()}}function xT(){Ho.replaceChildren();let o=document.createElement("option");o.value="",o.textContent="不使用模板",Ho.append(o);let r=mo?.templates??[];for(let c=0;c<r.length;c+=1){let _=document.createElement("option");_.value=String(c),_.textContent=r[c].name,_.title=r[c].prompt,Ho.append(_)}Ho.disabled=r.length===0,Ho.value=""}function vE(){let o=mo?.templates?.[Number(Ho.value)];if(!o)return;ir.value=o.prompt}function tT(){if(jT(),$o.value="",ir.value="",Wp.textContent="新建节点",gT(),eE(),Ir.value="",xT(),_T(),nT(),Co.hidden=!1,window.setTimeout(()=>$o.focus(),0),!Qp||Sr!==null)Bb(!0);if(!Fp||Ar!==null)lb(!0);if(!mo)_n().then(()=>{if(Co.hidden)return;if(ec===null)nT();if(jr.key===""&&jr.variant==="")_T();if(Ho.value==="")xT()})}function yp(){Co.hidden=!0}function jT(){Jr.hidden=!0,Jr.textContent=""}function Mb(o){Jr.hidden=!1,Jr.textContent=o}function eE(){let o=[...W?.nodes??[]].sort((_,p)=>_.createdAt-p.createdAt);Ir.replaceChildren();let r=document.createElement("option");r.value="",r.textContent="无（独立节点）",Ir.append(r);let{placed:c}=mb(o);for(let _ of o){let p=document.createElement("option");p.value=_.id;let b=c.get(_.id)?.depth??0;p.textContent=`${"  ".repeat(b)}${b>0?"↳ ":""}${_.title}`,Ir.append(p)}}async function wb(){if(I.has("create"))return;let o=$o.value.trim();if(!o){Mb("请填写节点名称"),$o.focus();return}jT(),I.add("create"),qc.disabled=!0;try{let r={title:o,prompt:ir.value.trim(),parentId:Ir.value||null,directory:ho.value||Ao||op},c=sE();if(c)r.agent=c;let _=AE();if(_)r.model=_;let p=await Z("POST","/nodes",r),b=p.json&&p.json.node&&typeof p.json.node.id==="string"?p.json.node.id:null;if(p.status>=200&&p.status<300&&b){yp();let f=p.json.node,a=W?.nodes??[],E=a.some((x)=>x.id===b)?a:[...a,{...f,status:f.status??"idle"}];mr({nodes:E,liveCount:W?.liveCount??0}),db(b),ko()}else Mb(`创建失败：${q(p.json??{},p.status)}`)}catch(r){Mb(`创建失败：${B(r)}`)}finally{I.delete("create"),qc.disabled=!1}}bE();})();
