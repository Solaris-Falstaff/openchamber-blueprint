(()=>{var h="openchamber.sdk",C=1;var Hp=`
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
`;function wn(o){let r=o.documentElement;if(r.hasAttribute("data-oc-scrollbar-activity"))return;r.setAttribute("data-oc-scrollbar-activity","");let c=new WeakMap;o.addEventListener("scroll",(_)=>{let p=_.target===o?r:_.target;if(!(p instanceof Element))return;if(!p.hasAttribute("data-oc-scrolling"))p.setAttribute("data-oc-scrolling","");let b=c.get(p);if(b!==void 0)clearTimeout(b);c.set(p,setTimeout(()=>{c.delete(p),p.removeAttribute("data-oc-scrolling")},1000))},{capture:!0,passive:!0})}var Ft=`(${wn.toString()})(document);`;var zp=128,Kp=65536;var Lc=128;var dc=65536;var br=1024;var er=1024;class k extends Error{code;constructor(o,r){super(r);this.name="HostRequestError",this.code=o}}var K=(o,r=1024)=>{if(!o.trim()||o.length>r)throw new k("HOST_REJECTED",`Identity must contain 1 to ${r} characters.`)};var $n=8000,un=192000,Ln=120000;var Jt=(o)=>{let r=[],c=0,_=0;return{push:(p)=>{r.push(p),_+=p.length;while(_-c>o&&r.length>1){let b=r.shift();_-=b?.length??0,c=0}},pull:(p)=>{let b=0;while(b<p.length&&r.length>0){let t=r[0],a=Math.min(p.length-b,t.length-c);if(p.set(t.subarray(c,c+a),b),b+=a,c+=a,c>=t.length)r.shift(),_-=t.length,c=0}p.fill(0,b)},clear:()=>{r.length=0,c=0,_=0}}},dn=({isEnabled:o,envelope:r,nextId:c,send:_,postClose:p})=>{let b=null;return{open:async()=>{if(b)throw new k("HOST_REJECTED","The microphone is already open in this frame.");if(!o())throw new k("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let i=globalThis.AudioContext;if(!(i instanceof Function))throw new k("UNSUPPORTED","This frame has no Web Audio.");let E=new i;if(E.sampleRate<$n||E.sampleRate>un)throw E.close().catch(()=>{return}),new k("UNSUPPORTED",`Audio at ${E.sampleRate} Hz is not supported.`);let O=E.state==="suspended"?E.resume().catch(()=>{return}):void 0,U=Jt(Math.round(E.sampleRate/4)),g=E.createScriptProcessor(1024,1,1);g.onaudioprocess=(D)=>U.pull(D.outputBuffer.getChannelData(0));let w=E.createMediaStreamDestination();g.connect(w);let d=new Set,X={queue:U,endedListeners:d,release:()=>{g.onaudioprocess=null,g.disconnect(),U.clear();for(let D of w.stream.getTracks())D.stop();E.close().catch(()=>{return})}};b=X;try{let D=await _({...r,type:"microphone-open",id:c(),payload:{sampleRate:E.sampleRate}},Ln);if(!D||!("opened"in D)||D.opened!==!0)throw new k("HOST_REJECTED","Host did not open the microphone.");if(await O,b!==X)throw new k("DISCONNECTED","The microphone closed while it was opening.")}catch(D){if(b===X)b=null;throw X.release(),p(),D}return{stream:w.stream,close:()=>{if(b!==X)return;b=null,X.release(),p()},onEnded:(D)=>{return d.add(D),()=>{d.delete(D)}}}},handleMessage:(i)=>{if(i.type==="microphone-audio"){b?.queue.push(i.payload.samples);return}let E=b;if(!E)return;b=null,E.release();for(let O of E.endedListeners)try{O(i.payload.reason)}catch(U){console.error(U)}},release:()=>{if(!b)return;p(),b.release(),b=null}}};var Vn=/^[a-z][a-z0-9-]{0,39}$/;var Xn=(o)=>Object(o)===o&&!Array.isArray(o),mp=(o,r)=>Object.keys(o).every((c)=>r.includes(c)),Dn=(o)=>String(o)===o&&o.length>=1&&o.length<=60,yn=(o)=>String(o)===o&&o.length>=1&&o.length<=80,Wn=(o)=>{if(!Array.isArray(o)||o.length>4)return!1;let r=new Set;for(let c of o){if(!Xn(c)||!Vn.test(c.id)||!Dn(c.label))return!1;if(c.disabled!==void 0&&c.disabled!==!0&&c.disabled!==!1)return!1;if(r.has(c.id))return!1;if(r.add(c.id),c.kind==="button"){if(!mp(c,["kind","id","label","disabled"]))return!1;continue}if(c.kind!=="select"||!mp(c,["kind","id","label","value","options","disabled"]))return!1;if(!yn(c.value)||!Array.isArray(c.options)||c.options.length<1||c.options.length>16)return!1;let _=new Set;for(let p of c.options){if(!Xn(p)||!mp(p,["value","label"])||!yn(p.value)||!Dn(p.label)||_.has(p.value))return!1;_.add(p.value)}if(!_.has(c.value))return!1}return!0};var Xc=60,Hn=(o)=>{if(o===null||o===void 0)return{ok:!0,summary:null};if(typeof o!=="string")return{ok:!1,message:`Status summary must be a string of 1 to ${Xc} characters, or null.`};let r=o.trim();if(r.length===0)return{ok:!0,summary:null};if(r.length>Xc)return{ok:!1,message:`Status summary must be at most ${Xc} characters.`};return{ok:!0,summary:r}},zn=(o,r,c,_)=>({setStatusSummary:(p)=>{let b=_();if(b===void 0)return c("UNSUPPORTED","This host does not support status summaries.");let t=Hn(p);if(!t.ok)return c("HOST_REJECTED",t.message);return o({channel:h,v:C,type:"status-summary",id:r(),payload:{summary:t.summary,scope:b}})}});var Kn=["{id}","{segment}","{segments+}"];var Na=new Set(Kn);var mn=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var da=new Set(mn);var Dc=20000000,yc=256;var jp=(o)=>("bytes"in o)?o.bytes.byteLength:o.content.length,jn=(o,r)=>{if(o.path!==r.path||o.readOnly!==r.readOnly)return!1;if(o.encoding==="text"||r.encoding==="text")return o.encoding==="text"&&r.encoding==="text"&&o.content===r.content;if(o.bytes.byteLength!==r.bytes.byteLength)return!1;for(let c=0;c<o.bytes.byteLength;c+=1)if(o.bytes[c]!==r.bytes[c])return!1;return!0};var Fn=128,Jn=256,Zn=86400000,Yn=(o,r)=>String(o)===o&&o.length>0&&o.length<=r,Yp=(o)=>o!==null&&o!==void 0&&Object(o)===o&&Yn(o.providerID,Fn)&&Yn(o.modelID,Jn),_f=(o)=>Boolean(o&&"model"in o&&(o.model===null||Yp(o.model))),Qn=(o,r,c,_)=>({pickModel:async(p={})=>{if(!_())return c("UNSUPPORTED","This OpenChamber cannot show its model picker to extensions.");let b=p.current;if(b!==void 0&&!Yp(b))return c("HOST_REJECTED","current needs a providerID and a modelID.");let t=await o({channel:h,v:C,type:"pick-model",id:r(),payload:b?{current:{providerID:b.providerID,modelID:b.modelID}}:{}},Zn);if(!_f(t))return c("HOST_REJECTED","Host did not return a model choice.");return t.model}});var Fp=120,Jp=500,Zp=128,Bn=(o)=>Boolean(o&&"delivered"in o&&(o.delivered===!0||o.delivered===!1&&("reason"in o)&&o.reason==="extension-disabled")),qn=(o,r,c,_)=>({notify:async(p)=>{if(!_())return c("UNSUPPORTED","This host does not support extension notifications.");let b=p.title.trim();if(!b||b.length>Fp)return c("HOST_REJECTED",`Notification title must contain 1 to ${Fp} characters.`);let t={title:b};if(p.body!==void 0){let T=p.body.trim();if(!T||T.length>Jp)return c("HOST_REJECTED",`Notification body must contain 1 to ${Jp} characters.`);t.body=T}if(p.tag!==void 0){let T=p.tag.trim();if(!T||T.length>Zp)return c("HOST_REJECTED",`Notification tag must contain 1 to ${Zp} characters.`);t.tag=T}if(p.showWhenFocused!==void 0)t.showWhenFocused=p.showWhenFocused;let a=await o({channel:h,v:C,type:"notify",id:r(),payload:t});if(!Bn(a))return c("HOST_REJECTED","Host did not return a notification result.");return a}});var ln=/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;var nf=new Set(["prototype","constructor"]),Vc=(o)=>o!==null&&o!==void 0&&Object(o)!==o&&String(o)===o,Qp=(o)=>o===!0||o===!1,bf=(o)=>Vc(o)||Number.isFinite(o)||Qp(o);var ur=(o)=>Vc(o)&&ln.test(o)&&!nf.has(o);var vn=(o)=>{if(o===null||o===void 0||Array.isArray(o)||Object(o)!==o)return!1;let r=Object.getPrototypeOf(o);return r===null||r===Object.prototype},Lr=(o)=>{if(!vn(o))return!1;let r=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,c])=>c.enumerable);if(r.length>32)return!1;if(!r.every(([c,_])=>("value"in _)&&ur(c)&&bf(_.value)))return!1;return new TextEncoder().encode(JSON.stringify(o)).byteLength<=65536},Bp=(o)=>{if(!vn(o))return!1;let r=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,c])=>c.enumerable);for(let[c,_]of r){if(!("value"in _))return!1;if(c==="options"){if(_.value!==void 0&&!Lr(_.value))return!1}else if(c==="unset"){if(_.value!==void 0){if(!Array.isArray(_.value)||_.value.length>32)return!1;if(!_.value.every((p)=>Vc(p)&&ur(p)))return!1}}else if(c==="replace"){if(_.value!==void 0&&!Qp(_.value))return!1}else return!1}return!0},tf=(o)=>Array.isArray(o)&&o.length<=32&&o.every((r)=>Vc(r)&&ur(r)),Wc=(o)=>Boolean(o&&"kind"in o&&o.kind==="opencode-plugin-options"&&Lr(o.options)&&tf(o.secretsSet)&&(o.applied===void 0||Qp(o.applied)));var en={channel:h,v:C},ob=(o)=>o.applied===void 0?{options:o.options,secretsSet:o.secretsSet}:{options:o.options,secretsSet:o.secretsSet,applied:o.applied},ff=(o)=>{if(Array.isArray(o))return!1;let r=Object.getPrototypeOf(o);return r===null||r===Object.prototype},af=(o)=>Object(o)!==o&&String(o)===o,rb=({send:o,nextId:r,refuse:c,hostSupportsOptions:_,emit:p})=>{let b=new Set,t=null;return{calls:{getOpenCodePluginOptions:async()=>{if(!_())return c("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");let T=await o({...en,type:"opencode-plugin-options-get",id:r()});if(!Wc(T))return c("HOST_REJECTED","Host did not return OpenCode plugin options.");return ob(T)},setOpenCodePluginOptions:async(T,i)=>{if(!_())return c("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");if(!Lr(T))return c("HOST_REJECTED","Plugin options must be a bounded JSON object with safe keys.");let E={options:T};if(i!==void 0){if(i===null||Object(i)!==i||!ff(i))return c("HOST_REJECTED","Plugin options update settings must be a plain object.");let U=Object.entries(Object.getOwnPropertyDescriptors(i)).filter(([,g])=>g.enumerable);for(let[g,w]of U)if(!("value"in w)||g!=="unset"&&g!=="replace")return c("HOST_REJECTED","Plugin options update only supports unset and replace.");if(i.unset!==void 0)E.unset=i.unset;if(i.replace!==void 0)E.replace=i.replace}if(!Bp(E))return c("HOST_REJECTED","Plugin options update is invalid.");let O=await o({...en,type:"opencode-plugin-options-set",id:r(),payload:E});if(!Wc(O))return c("HOST_REJECTED","Host did not return updated OpenCode plugin options.");return ob(O)},onOpenCodePluginOptions:(T)=>{if(b.add(T),t)T(t);return()=>{b.delete(T)}}},push:({payload:T})=>{if(!Lr(T.options)||!Array.isArray(T.secretsSet)||!T.secretsSet.every((E)=>af(E)&&ur(E)))return;let i=T.applied===void 0?{options:T.options,secretsSet:T.secretsSet}:{options:T.options,secretsSet:T.secretsSet,applied:T.applied};t=i,p(b,i)},dispose:()=>{b.clear(),t=null}}};var cb=(o,r)=>{let c=(p)=>{o.add(p);let b=r();if(b)p(b);return()=>{o.delete(p)}};return{onReady:c,onLocale:(p)=>{let b=null;return c((t)=>{if(t.locale===b)return;b=t.locale,p(t.locale)})}}};var pb=/^[A-Za-z0-9_-]{1,80}$/;var _b=["left","right","top","bottom"];var nb=(o,r=0,c={remaining:16000})=>{if(--c.remaining<0||r>=32)return!1;if(o===null)return!0;let _=Array.isArray(o)?o:Object(o)===o?Object.values(o):[];for(let p of _)if(!nb(p,r+1,c))return!1;return!0},qp=(o)=>{if(o===null||o===!0||o===!1)return!0;if(Array.isArray(o))return Object.keys(o).every((r)=>/^(0|[1-9]\d*)$/.test(r)&&Number(r)<o.length)&&o.every(qp);if(Object(o)===o){let r=Object.getPrototypeOf(o);return(r===null||r===Object.prototype)&&Object.values(o).every(qp)}return String(o)===o||Number.isFinite(o)},lp=(o)=>{try{if(String(o.id)!==o.id||!pb.test(o.id)||!Number.isFinite(o.anchor.x)||Math.abs(o.anchor.x)>1e5||!Number.isFinite(o.anchor.y)||Math.abs(o.anchor.y)>1e5||!Number.isFinite(o.anchor.width)||!Number.isFinite(o.anchor.height)||o.anchor.width<=0||o.anchor.height<=0||o.anchor.width>1e5||o.anchor.height>1e5||!Number.isInteger(o.width)||o.width<160||o.width>640||!Number.isInteger(o.height)||o.height<48||o.height>480||o.side!==void 0&&!_b.includes(o.side)||o.focus!==void 0&&o.focus!==!0&&o.focus!==!1||!nb(o.data)||!qp(o.data))return!1;return JSON.stringify(o.data).length<=16000}catch{return!1}},vp=(o)=>o?.surface==="block"&&o.block?.placement==="popover"?o.block.name:null,bb=(o,r)=>(c)=>{if(!("key"in c)||c.key!=="Escape")return;let _=o(),p=_?.surface==="popover"?_.popover?.id:vp(_);if(!p)return;c.preventDefault(),r(p)};var tb=/^[0-9a-f]{7,64}$/i,fb=(o)=>tb.test(o),ep=255,ib=(o,r,c)=>({openSurface:(_,p)=>o({channel:h,v:C,type:"open-surface",id:r(),payload:p===void 0?{surfaceId:_}:{surfaceId:_,options:p}}),openCommit:(_)=>fb(_)?o({channel:h,v:C,type:"open-commit",id:r(),payload:{sha:_}}):c("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:_})=>{let p=_.trim();if(!p||p.length>ep)return c(`Base must contain 1 to ${ep} characters.`);return o({channel:h,v:C,type:"open-walkthrough",id:r(),payload:{base:p}})}});var Tf=(o)=>o<=31||o>=127&&o<=159||o===1564||o===8206||o===8207||o>=8234&&o<=8238||o>=8294&&o<=8297,ab=(o)=>{if(o===void 0||String(o)!==o)return;let r="";for(let _=0;_<o.length;_+=1){let p=o.charCodeAt(_);r+=Tf(p)?" ":o[_]}let c=r.replace(/\s+/g," ").trim().slice(0,200).trim();return c.length>0?c:void 0},Tb=(o)=>{if(!o.dirty)return{dirty:!1};let r=ab(o.reason);return r?{dirty:!0,reason:r}:{dirty:!0}},Eb=(o)=>{let r=null,c=null,_=(p)=>{if(!o.canPost()||!o.isSupported())return;if(c&&c.dirty===p.dirty&&c.reason===p.reason)return;c={dirty:p.dirty,reason:p.reason},o.post({...o.envelope,type:"page-dirty",payload:p})};return{report:(p)=>{if(!o.canPost()||!p||p.dirty!==!0&&p.dirty!==!1)return;let b=Tb(p);if(!o.hasReady()){r=b;return}_(b)},onReady:(p)=>{if(!p){r=null,c=null;return}if(r!==null){let b=r;r=null,_(b)}},dispose:()=>{r=null,c=null}}};var r_=2000;var Ob=["file","directory","other","missing"],c_=(o)=>Boolean(o&&"sessionId"in o),p_=(o)=>Boolean(o&&"sent"in o&&!("sessionId"in o));var Hc=500,zc=32000,Sb=16000,kb=128,Ab=200,Kc=2000,sb=16000,Ub=80,Rb=200,hb=16000;var Cb=2000;var __=20000,mc=1024,jc=2000000;var Yc=64000,Fc=8000,n_=4000;var b_=960000;var Ib=999,gb=1e4,oc=500,Jc=1024,t_=512,Zc=2048,rc=32,f_=120000,Gb=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","TOO_MANY_NOTIFICATIONS","UNSUPPORTED"],Mb=["stopped","starting","ready","failed"],Ef=new Set(Gb),Nb=(o)=>Ef.has(o),Pb=(o)=>o&&Nb(o)?o:"HOST_REJECTED",dr=(o)=>{if(o===void 0)return!1;if(o===null||o===!0||o===!1)return!0;if(String(o)===o)return!0;if(Number(o)===o)return Number.isFinite(o);if(Array.isArray(o))return o.every(dr);if(Object(o)===o)return Object.values(o).every(dr);return!1},wb=(o)=>dr(o)&&JSON.stringify(o).length<=hb,xb=(o)=>o?.trim().slice(0,Rb)??"",Sr=(o)=>{let r=o.id.trim().slice(0,kb),c=o.title.trim().slice(0,Ab),_=o.url.trim().slice(0,Kc),p=o.text?.trim().slice(0,sb),b=o.author?.trim().slice(0,Ub),t=o.kind==="pull"?"pull":"issue",a={providerId:o.providerId.trim(),id:r,title:c||r,url:_,kind:t};if(p)a.text=p;if(b)a.author=b;if(t==="pull"){let T=xb(o.branches?.head),i=xb(o.branches?.base);if(T&&i)a.branches={head:T,base:i}}if(wb(o.data))a.data=o.data;return a},i_=(o)=>{let r=Sr(o);if(o.projectId)r.projectId=o.projectId;if(o.navigation)r.navigation=o.navigation;if(o.worktree)r.worktree=o.worktree;return r},a_=(o)=>{let r={text:o.text.trim().slice(0,Sb)};if(o.send)r.send=!0;return r},T_=(o)=>{if(o===null||!Number.isFinite(o))return null;return Math.min(Ib,Math.max(0,Math.round(o)))},E_=(o)=>{if(!Number.isFinite(o))return 0;return Math.min(gb,Math.max(0,Math.ceil(o)))};var Xr=(o)=>o.length>0&&o.length<=mc&&!o.includes("\x00")&&!o.includes("\\");var cc=(o)=>{if(!o.startsWith("/")||o.includes("\x00")||o.includes("\\")||o.includes("://"))return!1;if(o.length>Cb)return!1;return!o.split("/").some((c)=>c==="."||c==="..")},xf=new Set(Mb),x_=(o)=>Boolean(o&&"status"in o&&xf.has(String(o.status))&&!("body"in o)),O_=(o)=>Boolean(o&&"content"in o&&String(o.content)===o.content),S_=(o)=>Boolean(o&&"written"in o&&o.written===!0),k_=(o)=>Boolean(o&&"entries"in o&&Array.isArray(o.entries)),Of=new Set(Ob),A_=(o)=>Boolean(o&&"kind"in o&&"size"in o&&Of.has(String(o.kind))&&Number.isFinite(o.size)),s_=(o)=>Boolean(o&&"text"in o&&String(o.text)===o.text&&!("status"in o)),Sf=new Set(["workspace","shells","knowledge","workflow-runs","ready","directory","session","connection","settings","opencode-plugin-options","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),kf=(o)=>Object(o)===o?o:null,o_=(o)=>String(o)===o&&o.length>0,Af=(o)=>{if(!o_(o.id))return null;if(o.ok===!0){let r={channel:h,v:C,type:"result",id:o.id,ok:!0};if(Object(o.payload)===o.payload)r.payload=o.payload;return r}if(o.ok===!1&&o_(o.error))return{channel:h,v:C,type:"result",id:o.id,ok:!1,error:o.error,code:Pb(o_(o.code)?o.code:void 0)};return null},U_=(o)=>{let r=kf(o);if(!r||r.channel!==h||r.v!==C)return null;if(r.type==="result")return Af(r);if(!Sf.has(String(r.type))||Object(r.payload)!==r.payload)return null;return r};var $b=(o,r,c,_)=>{let p={channel:h,v:C},b=(a)=>a!==void 0&&(!a.trim()||a.length>1024),t=()=>c("UNSUPPORTED","This OpenChamber cannot target a session or remove a link.");return{sessionLink:(a)=>{if(b(a.sessionId))return c("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(a.sessionId!==void 0&&!_())return t();return o({...p,type:"session-link",id:r(),payload:{...Sr(a),sessionId:a.sessionId}})},sessionUnlink:({url:a,sessionId:T})=>{if(b(T))return c("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(!_())return t();let i=a.trim().slice(0,Kc);if(!i)return c("BAD_PATH","A link URL is required.");return o({...p,type:"session-unlink",id:r(),payload:{url:i,sessionId:T}})}}};var R_=67108864,ub=300000,Qc=(o)=>Boolean(o&&"status"in o&&"body"in o&&Number.isInteger(o.status)),Lb=(o)=>Boolean(o&&"status"in o&&"bytes"in o&&Number.isInteger(o.status)&&o.bytes instanceof Uint8Array),db=(o,r,c,_,p)=>{async function b(t){if(!cc(t.path))return _();let a=t.responseType==="bytes",T=t.bytes!==void 0||a;if(T&&!p())return c("UNSUPPORTED","This OpenChamber cannot move bytes between a panel and its service.");if(t.bytes!==void 0){if(!(t.bytes instanceof Uint8Array)||t.body!==void 0||t.method==="GET")return c("HOST_REJECTED","Send bytes as a Uint8Array, without a body, on a method other than GET.");if(t.bytes.byteLength>R_)return c("FILE_TOO_LARGE",`Bytes are over ${R_}.`)}let i={channel:h,v:C,type:"service-request",id:r(),payload:t},E=await(T?o(i,ub):o(i));if(a){if(Lb(E))return E}else if(Qc(E))return E;return c("HOST_REJECTED","Host service request result was empty.")}return b};var Xb=(o)=>{if(!o||Object(o)!==o)return!1;let r=o;if(r.kind==="image"){let c=String(r.mime),_=String(r.dataUrl),p=r.background===null?null:String(r.background);return c===r.mime&&c.length>0&&_===r.dataUrl&&_.startsWith("data:")&&(p===null||p===r.background)}if(r.kind==="symbol"){let c=String(r.symbol),_=r.color===null?null:String(r.color);return c===r.symbol&&c.length>0&&(_===null||_===r.color)}return!1};var Db=(o,r,c,_)=>{let p={channel:h,v:C},b=async(t)=>{if(t.kind!=="projects")c(t.projectId);let a=await o({...p,type:"workspace-read",id:r(),payload:t});if(!a||!("kind"in a)||!("state"in a)||a.kind!==t.kind)return _("Host did not return workspace data.");return a};return{listProjects:async()=>{let t=await b({kind:"projects"});if(t.kind!=="projects")return _("Expected projects.");return t},getProjectIcon:async(t)=>{c(t);let a=await o({...p,type:"project-icon",id:r(),payload:{projectId:t}});if(!Xb(a))return _("Host did not return a project icon.");return a},listWorktrees:async(t)=>{let a=await b({kind:"worktrees",projectId:t});if(a.kind!=="worktrees")return _("Expected worktrees.");return a},listSessions:async(t)=>{let a=await b({kind:"sessions",projectId:t});if(a.kind!=="sessions")return _("Expected sessions.");return a}}};var Dr={channel:h,v:C},h_=(o)=>Number.isSafeInteger(o)&&o>=0,yb=(o)=>Array.isArray(o.plans)&&Array.isArray(o.todos)&&h_(o.plansTotal)&&h_(o.todosTotal)&&(o.complete===!0||o.complete===!1)&&["ready","loading","error"].includes(o.state),Vb=({send:o,post:r,nextId:c,isDisposed:_,emit:p})=>{let b=new Map;return{calls:{listKnowledge:async(a,T)=>{K(a,br);let{plansOffset:i,todosOffset:E}=T??{};if([i,E].some((U)=>U!==void 0&&!h_(U)))throw new k("HOST_REJECTED","Knowledge offsets must be non-negative safe integers.");let O=await o({...Dr,type:"knowledge-list",id:c(),payload:{projectId:a,plansOffset:i,todosOffset:E}});if(!O||!("kind"in O)||O.kind!=="knowledge"||O.projectId!==a||!yb(O))throw new k("HOST_REJECTED","Host did not return project knowledge.");return O},onKnowledge:async(a,T)=>{K(a,br);let i=c(),E=()=>{if(!b.delete(i)||_())return;r({...Dr,type:"knowledge-unsubscribe",id:c(),payload:{subscriptionId:i}})};b.set(i,(O)=>{if(O?.kind==="knowledge"&&O.projectId===a&&yb(O))T(O)});try{await o({...Dr,type:"knowledge-subscribe",id:c(),payload:{subscriptionId:i,projectId:a}})}catch(O){throw E(),O}return E},readKnowledgePlan:async(a,T)=>{K(a,br),K(T,br);let i=await o({...Dr,type:"knowledge-read-plan",id:c(),payload:{projectId:a,planId:T}});if(!i||!("id"in i)||i.id!==T||!("title"in i)||String(i.title)!==i.title||!("body"in i)||String(i.body)!==i.body)throw new k("HOST_REJECTED","Host did not return a project plan.");return{id:i.id,title:i.title,body:i.body}},openKnowledgePlan:async(a,T)=>{K(a,br),K(T,br),await o({...Dr,type:"knowledge-open-plan",id:c(),payload:{projectId:a,planId:T}})}},push:({payload:a})=>{let T=b.get(a.subscriptionId);if(T)p([T],a.snapshot)},dispose:()=>{for(let a of b.keys())r({...Dr,type:"knowledge-unsubscribe",id:c(),payload:{subscriptionId:a}});b.clear()}}};var Bc={channel:h,v:C},Wb=(o,r)=>Boolean(o&&"kind"in o&&o.kind==="workflow-runs"&&o.sessionId===r&&Array.isArray(o.runs)&&Number.isSafeInteger(o.runsTotal)&&o.runsTotal>=0&&(o.complete===!0||o.complete===!1)&&["loading","ready","error","unavailable"].includes(o.state)),Hb=({send:o,post:r,nextId:c,isDisposed:_,emit:p})=>{let b=new Map,t=(T)=>r({...Bc,type:"workflow-runs-unsubscribe",id:c(),payload:{subscriptionId:T}});return{calls:{listWorkflowRuns:async(T,i)=>{K(T,er);let{runsOffset:E}=i??{};if(E!==void 0&&(!Number.isSafeInteger(E)||E<0))throw new k("HOST_REJECTED","Workflow run offset must be a non-negative safe integer.");let O=await o({...Bc,type:"workflow-runs-list",id:c(),payload:{sessionId:T,runsOffset:E}});if(!Wb(O,T))throw new k("HOST_REJECTED","Host did not return workflow runs for that session.");return O},onWorkflowRuns:async(T,i)=>{K(T,er);let E=c(),O=()=>{if(b.delete(E)&&!_())t(E)};b.set(E,{sessionId:T,listener:i});try{await o({...Bc,type:"workflow-runs-subscribe",id:c(),payload:{subscriptionId:E,sessionId:T}})}catch(U){throw O(),U}return O},openWorkflowRun:async(T,i)=>{K(T,er),K(i,er),await o({...Bc,type:"workflow-run-open",id:c(),payload:{sessionId:T,runId:i}})}},push:({payload:T})=>{let i=b.get(T.subscriptionId);if(!i||!Wb(T.snapshot,i.sessionId))return;if(T.terminal===!0)b.delete(T.subscriptionId);p([i.listener],T.snapshot)},dispose:()=>{for(let T of b.keys())t(T);b.clear()}}};var zb=(o)=>{let r=Vb(o),c=Hb(o);return{calls:{...r.calls,...c.calls},push:(_)=>{if(_.type==="knowledge")r.push(_);else c.push(_)},dispose:()=>{r.dispose(),c.dispose()}}};var kr=100,Kb=20,mb=128,jb=1024;var sf=(o)=>o==="any"||o==="me"||o==="created",Uf=(o)=>o==="all"||o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",I_=(o,r,c)=>{let _=o.trim();if(!_||_.length>r)throw new k("HOST_REJECTED",`${c} must contain 1 to ${r} characters.`);return _},C_=(o,r,c)=>o===void 0?void 0:I_(o,r,c),Rf=(o)=>{let r={},c=C_(o.query,t_,"Query");if(c!==void 0)r.query=c;let _=C_(o.cursor,Zc,"Cursor");if(_!==void 0)r.cursor=_;let p=C_(o.state,rc,"State filter");if(p!==void 0)r.state=p;if(o.people!==void 0){if(!sf(o.people))throw new k("HOST_REJECTED",`Unknown people filter: ${String(o.people)}`);r.people=o.people}if(o.priority!==void 0){if(!Uf(o.priority))throw new k("HOST_REJECTED",`Unknown priority filter: ${String(o.priority)}`);r.priority=o.priority}if(o.containerId===null)r.containerId=null;else if(o.containerId!==void 0)r.containerId=I_(o.containerId,Jc,"Container id");return r},hf=(o)=>o==="triage"||o==="backlog"||o==="todo"||o==="in-progress"||o==="done"||o==="canceled",Cf=(o)=>o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",If=(o)=>o==="project"||o==="board"||o==="sprint",_o=(o,r)=>String(o)===o&&o.length>=1&&o.length<=r,pc=(o,r)=>String(o)===o&&o.length<=r,vo=(o,r)=>o===null||o===void 0||pc(o,r),gf=(o)=>_o(o,2048)&&/^https?:\/\//i.test(o)&&URL.canParse(o),Yb=(o)=>Object(o)===o&&!Array.isArray(o)&&vo(o.name,256)&&vo(o.avatarUrl,2048),Gf=(o)=>Object(o)===o&&!Array.isArray(o)&&(o.id===null||_o(o.id,1024))&&pc(o.name,256)&&(o.category===null||hf(o.category)),Mf=(o)=>Object(o)===o&&!Array.isArray(o)&&_o(o.id,1024)&&_o(o.name,256)&&vo(o.color,32),Nf=(o)=>Object(o)===o&&!Array.isArray(o)&&_o(o.id,1024)&&_o(o.label,mb)&&pc(o.value,jb),Pf=(o)=>Object(o)===o&&!Array.isArray(o)&&Number.isInteger(o.total)&&o.total>=0&&Number.isInteger(o.done)&&o.done>=0&&(o.more===!0||o.more===!1),wf=(o)=>Object(o)===o&&!Array.isArray(o)&&_o(o.id,1024)&&vo(o.key,64)&&_o(o.name,256),$f=(o)=>Object(o)===o&&!Array.isArray(o)&&_o(o.id,1024)&&vo(o.key,64)&&_o(o.name,256)&&(o.kind===void 0||If(o.kind))&&(o.parent===void 0||o.parent===null||wf(o.parent)),qc=(o)=>Object(o)===o&&!Array.isArray(o)&&_o(o.provider,256)&&_o(o.id,1024)&&_o(o.identifier,128)&&pc(o.title,4096)&&gf(o.url)&&(o.state===null||Gf(o.state))&&(o.priority===void 0||o.priority===null||Cf(o.priority))&&(o.labels===void 0||Array.isArray(o.labels)&&o.labels.length<=kr&&o.labels.every(Mf))&&(o.fields===void 0||Array.isArray(o.fields)&&o.fields.length<=Kb&&o.fields.every(Nf))&&(o.assignee===void 0||o.assignee===null||Yb(o.assignee))&&(o.container===void 0||o.container===null||$f(o.container))&&(o.progress===void 0||o.progress===null||Pf(o.progress))&&vo(o.updatedAt,64)&&(o.parent===void 0||o.parent===null||qc(o.parent)),uf=(o)=>Object(o)===o&&!Array.isArray(o)&&_o(o.id,1024)&&pc(o.body,65536)&&vo(o.createdAt,64)&&(o.author===null||Yb(o.author)),Lf=(o)=>qc(o)&&vo(o.description,262144)&&(o.comments===void 0||Array.isArray(o.comments)&&o.comments.length<=kr&&o.comments.every(uf))&&(o.children===void 0||Array.isArray(o.children)&&o.children.length<=kr&&o.children.every(qc))&&(o.childrenMore===void 0||o.childrenMore===!0||o.childrenMore===!1),df=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&Array.isArray(o.items)&&o.items.length<=kr&&o.items.every(qc)&&vo(o.cursor,Zc)&&(o.hasMore===!0||o.hasMore===!1)},Xf=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&(o.item===null||Lf(o.item))},Df=(o)=>Object(o)===o&&!Array.isArray(o)&&_o(o.name,256)&&Array.isArray(o.stateFilters)&&o.stateFilters.length<=rc&&o.stateFilters.every((r)=>_o(r,rc))&&(o.people===!0||o.people===!1)&&(o.priority===!0||o.priority===!1),Fb=(o,r)=>{if(!o||!("op"in o)||!("result"in o)||r!==void 0&&o.op!==r)return!1;if(o.op==="list")return df(o.result);if(o.op==="get")return Xf(o.result);if(o.op==="filters")return Df(o.result);return!1},g_=({envelope:o,nextId:r,send:c})=>{let _=async(p)=>{let b=await c({...o,type:"tracker",id:r(),payload:p});if(!Fb(b,p.op))throw new k("HOST_REJECTED","Host did not return tracker data.");return b};return{list:async(p={})=>{let b=await _({op:"list",options:Rf(p)});if(b.op!=="list")throw new k("HOST_REJECTED","Host did not return tracker items.");return b.result},get:async(p)=>{let b=await _({op:"get",id:I_(p,Jc,"Item id")});if(b.op!=="get")throw new k("HOST_REJECTED","Host did not return the tracker item.");return b.result},filters:async()=>{let p=await _({op:"filters"});if(p.op!=="filters")throw new k("HOST_REJECTED","Host did not return tracker filters.");return p.result}}};var yf=(o)=>("key"in o)&&("metaKey"in o)&&("ctrlKey"in o),Vf=(o)=>(o.metaKey||o.ctrlKey)&&!o.altKey&&!o.shiftKey&&o.key.toLowerCase()==="s",Jb=()=>Promise.reject(new k("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),lc=()=>Promise.reject(new k("BAD_PATH",`File path must be 1 to ${mc} characters without NUL or backslash.`)),vc=(o)=>{if(o===void 0)return;if(Object(o)!==o||Array.isArray(o)||o.scope!==void 0&&o.scope!=="instance"&&o.scope!=="device")throw new k("HOST_REJECTED",'Storage scope must be "instance" or "device".');return o.scope==="device"?"device":void 0},G=(o)=>{return o.value+=1,`oc-${o.value}`},G_=(o={})=>{let r=o.target??("window"in globalThis?window:null);if(!r)throw new k("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let c=o.acceptSource??((n)=>n===r.parent),_=o.requestTimeoutMs??__,p=o.trackerTimeoutMs??f_,b=new Set,t=new Set,a=new Set,T=new Set,i=new Set,E=new Set,O=new Set,U=new Set,g=new Set,w=new Set,d=new Set,X=new Set,D=[],Vo=null,Wo=null,Or=new Set,qo=new Set,lo=null,nr=null,$r=!1,Ho=new Map,uo=new Map,zo=new Map,po=!1,I={value:0},A=null,Ao=null,lr=!1,vr=!1,An=null,sn=(n)=>{if(!n)return null;return{sessionId:n.id,phase:n.busy?"started":"completed"}},bo=(n)=>{r.parent.postMessage(n,"*")},Un=()=>{if(po||r.parent===r||X.size===0||A?.features?.lateGenerateResults!==!0)return;bo({channel:h,v:C,type:"generate-late-listen"})},V=(n,f)=>{for(let s of n)try{s(f)}catch(R){console.error(R)}},Rn=(n)=>{if(!(n instanceof MessageEvent))return;if(!c(n.source))return;let f=U_(n.data);if(!f)return;if(f.type==="workspace"){let R=uo.get(f.payload.subscriptionId);if(R)V([R],f.payload.snapshot);return}if(f.type==="shells"){let R=zo.get(f.payload.subscriptionId);if(R)V([R],f.payload.snapshot);return}if(f.type==="knowledge"||f.type==="workflow-runs")return Vp.push(f);if(f.type==="opencode-plugin-options")return Wp.push(f);if(f.type==="microphone-audio"||f.type==="microphone-ended"){Dp.handleMessage(f);return}if(f.type==="ready"){if(A=f.payload,Ao=sn(f.payload.session),Xp.onReady(f.payload.features?.pageDirtyGuard===!0),V(b,f.payload),V(t,f.payload.directory),V(a,f.payload.session),Ao)V(T,Ao);if(V(i,f.payload.connection),V(E,f.payload.settings),V(O,f.payload.item),f.payload.block)V(U,f.payload.block);Un();return}if(f.type==="service-event"){V(g,f.payload);return}if(f.type==="generate-late"){if(X.size===0)D.push(f.payload);else V(X,f.payload);return}if(f.type==="directory"){if(A)A={...A,directory:f.payload.directory};V(t,f.payload.directory);return}if(f.type==="session"){if(A)A={...A,session:f.payload.session};if(!f.payload.session)Ao=null;else if(Ao?.sessionId!==f.payload.session.id)Ao=sn(f.payload.session);V(a,f.payload.session);return}if(f.type==="session-lifecycle"){Ao=f.payload,V(T,f.payload);return}if(f.type==="connection"){if(A)A={...A,connection:f.payload.connection};V(i,f.payload.connection);return}if(f.type==="settings"){if(A)A={...A,settings:f.payload.settings};V(E,f.payload.settings);return}if(f.type==="item"){if(A)A={...A,item:f.payload.item};V(O,f.payload.item);let R=n.ports[0];R?.postMessage(null),R?.close();return}if(f.type==="status-control-event"){V(w,f.payload);return}if(f.type==="popover-closed"){V(d,f.payload);return}if(f.type==="action"){let R=(W)=>{if(!po)bo({channel:h,v:C,type:"action-result",id:f.id,payload:W})},z=Wo;if(!z){R({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>z(f.payload)).then(()=>R({ok:!0}),(W)=>{let B=(W instanceof Error?W.message:String(W)).trim();R({ok:!1,error:(B||"Action failed.").slice(0,oc)})});return}if(f.type==="file-open"){let R=f.payload;if(nr&&jn(nr,R))return;nr=R,V(Or,f.payload);return}if(f.type==="file-saved"){V(qo,f.payload.version);return}if(f.type==="file-snapshot"){let R=(B)=>{if(!po)bo({channel:h,v:C,type:"file-snapshot-result",id:f.id,payload:B})},z=(B)=>R({error:(B.trim()||"Could not read the edited file.").slice(0,oc)}),W=lo;if(!W){z("This extension does not edit files.");return}Promise.resolve().then(()=>W(f.payload.purpose)).then((B)=>{if(jp(B)>Dc){z(`The file is over ${Dc} ${"bytes"in B?"bytes":"characters"}.`);return}if(B.version.length>yc){z(`The snapshot version is over ${yc} characters.`);return}R({snapshot:"bytes"in B?{bytes:B.bytes,version:B.version}:{content:B.content,version:B.version}})},(B)=>z(B instanceof Error?B.message:String(B)));return}if(f.type==="resolve"){let R=(W)=>{bo({channel:h,v:C,type:"resolve-result",id:f.id,payload:W})},z=Vo;if(!z){R({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>z(f.payload)).then((W)=>R({item:W?Sr(W):null}),(W)=>{let B=(W instanceof Error?W.message:String(W)).trim();R({error:(B||"Command failed.").slice(0,oc)})});return}let s=Ho.get(f.id);if(!s)return;if(clearTimeout(s.timer),Ho.delete(f.id),f.ok){s.resolve(f.payload);return}s.reject(new k(f.code,f.error))},J=(n,f=_)=>{if(po||r.parent===r)return Promise.reject(new k("HOST_UNAVAILABLE","No host frame. This page is not in an iframe."));return new Promise((s,R)=>{let z=setTimeout(()=>{Ho.delete(n.id),R(new k("HOST_TIMEOUT","Host did not answer in time."))},f);Ho.set(n.id,{resolve:s,reject:R,timer:z}),bo(n)})},Z=(n)=>J(n).then(()=>{return}),H={channel:h,v:C},Pc=(n)=>{if(!po&&r.parent!==r)bo(n)},Xp=Eb({envelope:H,canPost:()=>!po&&r.parent!==r,hasReady:()=>A!==null,isSupported:()=>A?.features?.pageDirtyGuard===!0,post:Pc}),hn=()=>Pc({...H,type:"file-save"}),Dp=dn({isEnabled:()=>A?.features?.microphone===!0,envelope:H,nextId:()=>G(I),send:J,postClose:()=>{if(!po&&r.parent!==r)bo({...H,type:"microphone-close",id:G(I)})}}),Cn=(n)=>{if(!yf(n)||!Vf(n))return;n.preventDefault(),hn()},In=bb(()=>A,(n)=>{Nn(n,"escape").catch(()=>{return})}),wc=()=>{let n=A?.surface==="popover"?A.popover:void 0;if(!n)return;let f=lr||vr;if(An===f)return;An=f,Pn(n.id,f).catch(()=>{return})},$c=()=>{if(A?.surface!=="popover"||lr)return;lr=!0,wc()},gn=(n)=>{if(A?.surface!=="popover"||n.relatedTarget!==null||!lr)return;lr=!1,wc()},Gn=()=>{if(A?.surface!=="popover"||vr)return;vr=!0,wc()},Mn=()=>{if(A?.surface!=="popover"||!vr)return;vr=!1,wc()},yp=async(n,f)=>{if(n.kind!=="projects")K(n.projectId);let s=G(I);uo.set(s,f);try{await Z({...H,type:"workspace-subscribe",id:G(I),payload:{subscriptionId:s,query:n}})}catch(R){if(uo.delete(s),!po)bo({...H,type:"workspace-unsubscribe",id:G(I),payload:{subscriptionId:s}});throw R}return()=>{if(!uo.delete(s)||po)return;bo({...H,type:"workspace-unsubscribe",id:G(I),payload:{subscriptionId:s}})}},Yt=async(n,f)=>{if(n.kind==="session")K(n.sessionId);if(n.kind==="project")K(n.projectId);let s=G(I);zo.set(s,f);try{await Z({...H,type:"shells-subscribe",id:G(I),payload:{subscriptionId:s,scope:n}})}catch(R){if(zo.delete(s),!po)bo({...H,type:"shells-unsubscribe",id:G(I),payload:{subscriptionId:s}});throw R}return()=>{if(!zo.delete(s)||po)return;bo({...H,type:"shells-unsubscribe",id:G(I),payload:{subscriptionId:s}})}},uc=async(n)=>{if("key"in n&&(n.key.length===0||n.key.length>zp))throw new k("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(n.op==="set"&&!dr(n.value))throw new k("HOST_REJECTED","Storage values must be JSON.");if(n.op==="set"&&new TextEncoder().encode(JSON.stringify(n.value)).length>Kp)throw new k("HOST_REJECTED","Storage value exceeds 64 KiB.");if(n.scope==="device"&&A?.features?.deviceStorage!==!0)throw new k("UNSUPPORTED","This host does not support device storage.");let f=await J({...H,type:"storage",id:G(I),payload:n});if(!f||!("storage"in f)||f.op!==n.op)throw new k("HOST_REJECTED","Host did not return storage data.");return f},Nn=(n,f)=>A?.features?.popovers!==!0&&!(A?.surface==="popover"&&A.popover?.id===n)&&vp(A)!==n?Promise.reject(new k("UNSUPPORTED","This host does not support popovers.")):Z({...H,type:"popover-close",id:G(I),payload:f?{id:n,reason:f}:{id:n}}),Pn=(n,f)=>A?.features?.popovers!==!0&&!(A?.surface==="popover"&&A.popover?.id===n)?Promise.reject(new k("UNSUPPORTED","This host does not support popovers.")):Z({...H,type:"popover-anchor",id:G(I),payload:{id:n,active:f}}),Vp=zb({send:J,post:bo,emit:V,nextId:()=>G(I),isDisposed:()=>po}),Wp=rb({send:J,emit:V,nextId:()=>G(I),refuse:(n,f)=>Promise.reject(new k(n,f)),hostSupportsOptions:()=>A?.features?.opencodePluginOptions===!0});return r.addEventListener("message",Rn),bo({...H,type:"hello"}),r.addEventListener("keydown",In,!0),r.addEventListener("pointerover",$c),r.addEventListener("pointermove",$c),r.addEventListener("pointerout",gn),r.addEventListener("focus",Gn),r.addEventListener("blur",Mn),{onAction:(n)=>{return Wo=n,()=>{if(Wo===n)Wo=null}},...Db(J,()=>G(I),K,(n)=>Promise.reject(new k("HOST_REJECTED",n))),onProjects:(n)=>yp({kind:"projects"},(f)=>{if(f.kind==="projects")n(f)}),onWorktrees:(n,f)=>yp({kind:"worktrees",projectId:n},(s)=>{if(s.kind==="worktrees")f(s)}),onSessions:(n,f)=>yp({kind:"sessions",projectId:n},(s)=>{if(s.kind==="sessions")f(s)}),onRunningShells:(n,f)=>Yt(n,f),...Vp.calls,readShellOutput:async(n,f)=>{K(n,Lc);let s=f?.cursor;if(s!==void 0&&(!Number.isInteger(s)||s<0))throw new k("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let R=f?.tailBytes;if(R!==void 0&&(!Number.isInteger(R)||R<1||R>dc))throw new k("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${dc}.`);let W=await J({...H,type:"shell-output",id:G(I),payload:{shellId:n,cursor:s,tailBytes:R}});if(!W||typeof W.output!=="string"||!Number.isFinite(W.cursor))throw new k("HOST_REJECTED","Host did not return shell output.");return W},stopShell:async(n)=>{if(K(n,Lc),(await J({...H,type:"shell-stop",id:G(I),payload:{shellId:n}}))?.stopped!==!0)throw new k("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(n,f)=>{K(n),await Z({...H,type:"open-session",id:G(I),payload:{sessionId:n,messageId:f?.messageId}})},storage:{get:async(n,f)=>{let s=vc(f),R={op:"get",key:n};if(s)R.scope=s;let z=await uc(R);return z.op==="get"&&z.found?z.value:void 0},set:async(n,f,s)=>{let R=vc(s),z={op:"set",key:n,value:f};if(R)z.scope=R;await uc(z)},delete:async(n,f)=>{let s=vc(f),R={op:"delete",key:n};if(s)R.scope=s;await uc(R)},keys:async(n)=>{let f=vc(n),s={op:"keys"};if(f)s.scope=f;let R=await uc(s);if(R.op!=="keys")throw new k("HOST_REJECTED","Expected storage keys.");return R.keys}},...cb(b,()=>A),onDirectory:(n)=>{if(t.add(n),A)n(A.directory);return()=>{t.delete(n)}},onSession:(n)=>{if(a.add(n),A)n(A.session);return()=>{a.delete(n)}},onSessionLifecycle:(n)=>{if(T.add(n),Ao)n(Ao);return()=>{T.delete(n)}},onConnection:(n)=>{if(i.add(n),A)n(A.connection);return()=>{i.delete(n)}},onSettings:(n)=>{if(E.add(n),A)n(A.settings);return()=>{E.delete(n)}},onItem:(n)=>{if(O.add(n),A)n(A.item);return()=>{O.delete(n)}},onBlock:(n)=>{if(U.add(n),A?.block)n(A.block);return()=>{U.delete(n)}},onServiceEvent:(n)=>{return g.add(n),()=>{g.delete(n)}},onStatusControl:(n)=>{return w.add(n),()=>{w.delete(n)}},onPopoverClosed:(n)=>{return d.add(n),()=>{d.delete(n)}},setStatusControls:(n)=>{if(A?.features?.statusControls!==!0)return Promise.reject(new k("UNSUPPORTED","This host does not support status controls."));if(!Wn(n))return Promise.reject(new k("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options."));return Z({...H,type:"status-controls",id:G(I),payload:{controls:n}})},openPopover:(n)=>{if(A?.features?.popovers!==!0)return Promise.reject(new k("UNSUPPORTED","This host does not support popovers."));if(!lp(n))return Promise.reject(new k("HOST_REJECTED","Popover requests need bounded geometry and JSON data."));return Z({...H,type:"popover-open",id:G(I),payload:n})},closePopover:Nn,setPopoverAnchorActive:Pn,onResolve:(n)=>{return Vo=n,()=>{if(Vo===n)Vo=null}},toast:(n)=>{let f=n.message.trim();if(!f||f.length>Hc)return Promise.reject(new k("HOST_REJECTED",`Toast message must contain 1 to ${Hc} characters.`));if(n.copy&&n.copy!==!0&&(!n.copy.text.length||n.copy.text.length>zc))return Promise.reject(new k("HOST_REJECTED",`Toast copy text must contain 1 to ${zc} characters.`));return Z({channel:h,v:C,type:"toast",id:G(I),payload:{...n,message:f}})},openUrl:(n)=>Z({channel:h,v:C,type:"open-url",id:G(I),payload:{url:n}}),...ib(Z,()=>G(I),(n)=>Promise.reject(new k("HOST_REJECTED",n))),answerBlock:(n)=>Z({channel:h,v:C,type:"block-answer",id:G(I),payload:{text:n.trim().slice(0,r_)}}),writeClipboard:(n)=>Z({channel:h,v:C,type:"clipboard-write",id:G(I),payload:{text:n}}),compose:(n)=>Z({channel:h,v:C,type:"compose",id:G(I),payload:n}),attach:(n)=>Z({channel:h,v:C,type:"attach",id:G(I),payload:Sr(n)}),startSession:async(n)=>{if(n.projectId!==void 0)K(n.projectId);let f=n.worktree;if(f&&f!==!0)if(f.kind==="existing")K(f.directory);else{if(f.name!==void 0)K(f.name,200);if(f.baseBranch!==void 0)K(f.baseBranch,200)}let s=await J({channel:h,v:C,type:"start-session",id:G(I),payload:i_(n)},o.requestTimeoutMs??180000);if(!c_(s))throw new k("HOST_REJECTED","Host did not return a session.");return s},prompt:(n)=>J({channel:h,v:C,type:"prompt",id:G(I),payload:a_(n)}).then((f)=>{if(!p_(f))throw new k("HOST_REJECTED","Host did not return a prompt result.");return f}),...$b(Z,()=>G(I),(n,f)=>Promise.reject(new k(n,f)),()=>A?.features?.sessionLinks===!0),...Qn(J,()=>G(I),(n,f)=>Promise.reject(new k(n,f)),()=>A?.features?.modelPicker===!0),...qn(J,()=>G(I),(n,f)=>Promise.reject(new k(n,f)),()=>A?.features?.notify===!0),...zn(Z,()=>G(I),(n,f)=>Promise.reject(new k(n,f)),()=>A?.features?.statusSummary===!0?A.statusScope:void 0),...Wp.calls,close:()=>Z({channel:h,v:C,type:"close",id:G(I)}),oauthStart:()=>Z({channel:h,v:C,type:"oauth-start",id:G(I)}),oauthDisconnect:()=>Z({channel:h,v:C,type:"oauth-disconnect",id:G(I)}),request:(n)=>(cc(n.path)?J({channel:h,v:C,type:"request",id:G(I),payload:n}):Jb()).then((f)=>{if(!Qc(f))throw new k("HOST_REJECTED","Host request result was empty.");return f}),serviceRequest:db(J,()=>G(I),(n,f)=>Promise.reject(new k(n,f)),Jb,()=>A?.features?.serviceBytes===!0),serviceStatus:()=>J({channel:h,v:C,type:"service-status",id:G(I)}).then((n)=>{if(!x_(n))throw new k("HOST_REJECTED","Host did not return service status.");return n}),tracker:g_({envelope:H,nextId:()=>G(I),send:(n)=>J(n,p)}),readFile:(n)=>(Xr(n)?J({channel:h,v:C,type:"file-read",id:G(I),payload:{path:n}}):lc()).then((f)=>{if(!O_(f))throw new k("HOST_REJECTED","Host did not return file content.");return f}),writeFile:(n,f)=>{if(!Xr(n))return lc();if(f.length>jc)return Promise.reject(new k("FILE_TOO_LARGE",`Content is over ${jc} characters.`));return J({channel:h,v:C,type:"file-write",id:G(I),payload:{path:n,content:f}}).then((s)=>{if(!S_(s))throw new k("HOST_REJECTED","Host did not confirm the write.");return s})},listDir:(n)=>(Xr(n)?J({channel:h,v:C,type:"file-list",id:G(I),payload:{path:n}}):lc()).then((f)=>{if(!k_(f))throw new k("HOST_REJECTED","Host did not return directory entries.");return f}),stat:(n)=>(Xr(n)?J({channel:h,v:C,type:"file-stat",id:G(I),payload:{path:n}}):lc()).then((f)=>{if(!A_(f))throw new k("HOST_REJECTED","Host did not return file status.");return f}),generate:(n)=>{let f=n.prompt.trim(),s=n.system?.trim();if(f.length===0||f.length>Yc)return Promise.reject(new k("HOST_REJECTED",`Prompt must be 1 to ${Yc} characters.`));if(s!==void 0&&(s.length===0||s.length>Fc))return Promise.reject(new k("HOST_REJECTED",`System prompt must be 1 to ${Fc} characters.`));let R=n.maxOutputTokens===void 0?void 0:Math.min(n_,Math.max(1,Math.floor(n.maxOutputTokens)));if(R!==void 0&&!Number.isFinite(R))return Promise.reject(new k("HOST_REJECTED","maxOutputTokens must be a number."));let z={prompt:f};if(s!==void 0)z.system=s;if(R!==void 0)z.maxOutputTokens=R;return J({channel:h,v:C,type:"generate",id:G(I),payload:z},o.requestTimeoutMs??b_).then((W)=>{if(!s_(W))throw new k("HOST_REJECTED","Host did not return generated text.");return W})},onLateGenerateResult:(n)=>{X.add(n);for(let f of D.splice(0))V([n],f);return Un(),()=>{X.delete(n)}},openMicrophone:Dp.open,setBadge:(n)=>Z({channel:h,v:C,type:"badge",id:G(I),payload:{count:T_(n)}}),setHeight:(n)=>Z({channel:h,v:C,type:"resize",id:G(I),payload:{height:E_(n)}}),onFileOpen:(n)=>{if(Or.add(n),!$r)$r=!0,r.addEventListener("keydown",Cn,!0);if(nr)n(nr);return()=>{Or.delete(n)}},onFileSnapshot:(n)=>{return lo=n,()=>{if(lo===n)lo=null}},onFileSaved:(n)=>{return qo.add(n),()=>{qo.delete(n)}},reportFileChange:(n)=>Pc({...H,type:"file-change",payload:{dirty:n.dirty,edited:n.edited}}),requestFileSave:hn,reportFileUnsupported:()=>Pc({...H,type:"file-unsupported"}),reportPageDirty:Xp.report,dispose:()=>{Xp.dispose();for(let n of uo.keys())bo({...H,type:"workspace-unsubscribe",id:G(I),payload:{subscriptionId:n}});uo.clear();for(let n of zo.keys())bo({...H,type:"shells-unsubscribe",id:G(I),payload:{subscriptionId:n}});if(zo.clear(),Vp.dispose(),Wp.dispose(),Dp.release(),po=!0,Vo=null,Wo=null,lo=null,Or.clear(),qo.clear(),$r)r.removeEventListener("keydown",Cn,!0);r.removeEventListener("message",Rn),r.removeEventListener("keydown",In,!0),r.removeEventListener("pointerover",$c),r.removeEventListener("pointermove",$c),r.removeEventListener("pointerout",gn),r.removeEventListener("focus",Gn),r.removeEventListener("blur",Mn);for(let n of Ho.values())clearTimeout(n.timer),n.reject(new k("HOST_UNAVAILABLE","Host client was disposed."));Ho.clear(),b.clear(),t.clear(),a.clear(),T.clear(),i.clear(),E.clear(),O.clear(),U.clear(),g.clear(),w.clear(),d.clear(),X.clear(),D.length=0}}};var Zb=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var rE=new Set(Zb);var Qb=["none","agent","user"];var nE=new Set(Qb);var Wf=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],Hf=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],Bb=(o,r)=>{r.style.colorScheme=o.mode;for(let[c,_]of Wf)r.style.setProperty(c,o.tokens[_]);for(let[c,_,p]of Hf){let b=o.tokens[p]??"";r.style.setProperty(c,b),r.style.setProperty(_,b)}r.style.setProperty("font-family",o.tokens.font),r.style.setProperty("font-size",o.tokens.fontSize??"0.875rem"),r.style.setProperty("line-height","1.45"),r.style.setProperty("color",o.tokens.foreground)},M_=(o,r)=>{if(Bb(o.theme,r),r.dataset)r.dataset.ocSurface=o.surface,r.dataset.ocTheme=o.theme.mode};var zf={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg",primary:"primary","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},q=(o,r)=>`var(--${o}, var(--oc-${zf[o]}, ${r}))`,Ar=q("surface-background","transparent"),_c=q("surface-elevated","transparent"),u_=q("surface-elevated-foreground","inherit"),P=q("surface-foreground","inherit"),y=q("surface-muted-foreground","gray"),ec=q("interactive-border","currentColor"),qb=q("interactive-hover","transparent"),N_=q("interactive-selection","transparent"),P_=q("interactive-selection-foreground","inherit"),rp=q("primary","currentColor"),lb=q("primary-text","inherit"),nc=q("error-text","inherit"),Kf=q("font-sans","inherit"),w_=q("font-mono","monospace"),fc=q("radius","9px"),eo=`calc(${fc} - 2px)`,vb=`calc(${fc} - 4px)`,eb=(o)=>`calc(${fc} * ${o} / 9)`,tc=(o,r,c="transparent")=>`color-mix(in srgb, ${o} ${r}, ${c})`,L=(o,r,c)=>tc(o,`${r}%`,c),bc="var(--oc-sdk-ink)",Vr=q("status-error","red"),$_=(o,r="0.5px")=>`box-shadow: inset 0 0 0 ${r} ${o};`,ot=`outline: 1.5px solid ${L(P,60)}; outline-offset: -1.5px;`,yr="border-color: transparent; box-shadow: none;",rt=(o)=>`color(from ${Vr} xyz-d65 calc(clamp(0, (${o}) * 99999, 1) * 0.9505) clamp(0, (${o}) * 99999, 1) calc(clamp(0, (${o}) * 99999, 1) * 1.089))`,mf=`
:where(:root) { accent-color: ${P}; caret-color: ${rp}; }
:root {
  --oc-sdk-ink: ${Ar};
  --oc-sdk-danger-ink: ${Ar};
  --oc-sdk-danger-away: ${Vr};
  --oc-sdk-edge: ${L(P,8)};
  --oc-sdk-field-bg: ${_c};
  --oc-sdk-raised-bg: ${Ar};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.07);
  --oc-sdk-trigger: 6%;
  --oc-sdk-trigger-hover: 9%;
  --oc-sdk-trigger-open: 11%;
  --oc-sdk-float-surface: ${Ar};
  --oc-sdk-float-fg: ${P};
  --oc-sdk-float-muted: ${L(P,25,y)};
  --oc-sdk-float-opacity: 86%;
  --oc-sdk-float-filter: blur(22px) brightness(1.15) saturate(1.2);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.09);
  --oc-sdk-float: 0 2px 6px -2px rgb(0 0 0 / 0.07), 0 16px 36px -10px rgb(0 0 0 / 0.16);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${L(P,8)};
  --oc-sdk-field-bg: ${L(Ar,50,_c)};
  --oc-sdk-raised-bg: ${_c};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.2);
  --oc-sdk-trigger: 7%;
  --oc-sdk-trigger-hover: 10%;
  --oc-sdk-trigger-open: 12%;
  --oc-sdk-float-surface: ${_c};
  --oc-sdk-float-fg: ${u_};
  --oc-sdk-float-muted: ${L(u_,25,y)};
  --oc-sdk-float-opacity: 78%;
  --oc-sdk-float-filter: blur(26px) brightness(0.56) saturate(1.65);
  --oc-sdk-float-edge: rgb(255 255 255 / 0.07);
  --oc-sdk-float: 0 2px 6px 0 rgb(0 0 0 / 0.18), 0 18px 44px -10px rgb(0 0 0 / 0.5);
}
@supports (color: rgb(from red r g b / 1)) {
  :root { --oc-sdk-ink: rgb(from ${Ar} r g b / 1); --oc-sdk-float-surface: rgb(from ${Ar} r g b / 1); }
  :root[data-oc-theme="dark"] { --oc-sdk-float-surface: rgb(from ${_c} r g b / 1); }
}
@supports (color: color(from red xyz-d65 calc(x * 1) y z)) {
  :root { --oc-sdk-danger-ink: ${rt("0.179 - y")}; --oc-sdk-danger-away: ${rt("y - 0.179")}; }
}`,op=(o)=>{let r=q(`status-${o}`,"currentColor");return`
.oc-sdk[data-tone="${o}"], .oc-sdk [data-tone="${o}"] { --oc-sdk-tone: ${r}; --oc-sdk-tone-text: ${q(`${o}-text`,"inherit")}; }`},x=(o)=>`calc(${o}rem / 14)`,jf=`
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
`,ct=`${mf}
.oc-sdk { color: ${P}; font-family: ${Kf}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { background-image: none; ${ot} }
.oc-sdk-mono { font-family: ${w_}; }
.oc-sdk-muted { color: ${y}; }
${op("success")}${op("warning")}${op("error")}${op("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${rp}; --oc-sdk-tone-text: ${lb}; }

.oc-sdk-btn { border-radius: ${eo}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${vb}; }
.oc-sdk-btn[data-variant="default"] { color: ${bc}; background: ${P}; ${yr} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${L(P,90,bc)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${L(P,83,bc)}; }
.oc-sdk-btn[data-variant="secondary"], .oc-sdk-btn[data-variant="outline"] { background: ${L(P,7)}; color: ${P}; ${yr} }
.oc-sdk-btn[data-variant="outline"] { border-top-color: ${L(P,4)}; }
.oc-sdk-btn[data-variant="secondary"]:hover, .oc-sdk-btn[data-variant="outline"]:hover { background: ${L(P,11)}; }
.oc-sdk-btn[data-variant="secondary"]:active, .oc-sdk-btn[data-variant="outline"]:active, .oc-sdk-btn[data-variant="secondary"][aria-expanded="true"], .oc-sdk-btn[data-variant="outline"][aria-expanded="true"] { background: ${L(P,15)}; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; color: ${y}; }
.oc-sdk-btn[data-variant="ghost"]:hover, .oc-sdk-btn[data-variant="ghost"]:active, .oc-sdk-btn[data-variant="ghost"]:focus-visible, .oc-sdk-btn[data-variant="ghost"][aria-expanded="true"] { background: transparent; color: ${P}; }
.oc-sdk-btn[data-variant="destructive"] { background: transparent; color: ${nc}; ${yr} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: transparent; color: ${L(nc,78,P)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: transparent; color: ${L(nc,65,P)}; }
.oc-sdk-btn[data-variant="destructive-confirm"] { color: var(--oc-sdk-danger-ink); background: ${Vr}; ${yr} }
.oc-sdk-btn[data-variant="destructive-confirm"]:hover { background: ${L(Vr,90,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="destructive-confirm"]:active { background: ${L(Vr,80,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="default"]:focus-visible, .oc-sdk-btn[data-variant="destructive-confirm"]:focus-visible { outline-offset: 1.5px; }

.oc-sdk-field-note { color: ${y}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${nc}; }
.oc-sdk-input { border-radius: ${eo}; background: var(--oc-sdk-field-bg); color: ${u_}; caret-color: ${rp}; ${$_(L(P,16))} }
.oc-sdk-input::placeholder { color: ${y}; }
.oc-sdk-input:hover:not(:focus) { background-image: none; }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${$_(L(P,45),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${$_(Vr,"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${w_}; }

.oc-sdk-search-icon, .oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${y}; }
.oc-sdk-search-clear { border-radius: ${vb}; color: ${y}; transition: color 150ms ease-out; }
.oc-sdk-search-clear:hover { background: transparent; color: ${P}; }

.oc-sdk-trigger { border-radius: ${eo}; background: ${tc(P,"var(--oc-sdk-trigger)")}; color: ${P}; ${yr} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background: ${tc(P,"var(--oc-sdk-trigger-hover)")}; }
.oc-sdk-trigger[aria-expanded="true"] { background: ${tc(P,"var(--oc-sdk-trigger-open)")}; }
.oc-sdk-trigger-value[data-empty="true"] { color: ${y}; }
.oc-sdk-trigger-chevron { color: ${y}; }
.oc-sdk-popup { --surface-foreground: var(--oc-sdk-float-fg); --surface-muted-foreground: var(--oc-sdk-float-muted); border-color: var(--oc-sdk-float-edge); border-radius: ${eb(12)}; background: ${tc("var(--oc-sdk-float-surface)","var(--oc-sdk-float-opacity)")}; -webkit-backdrop-filter: var(--oc-sdk-float-filter); backdrop-filter: var(--oc-sdk-float-filter); color: var(--oc-sdk-float-fg); box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: ${eo}; }
.oc-sdk-option[data-active="true"], .oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${qb}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${N_}; color: ${P_}; }
.oc-sdk-option-check { color: ${P}; }
.oc-sdk-option[data-destructive="true"] { color: ${nc}; }
.oc-sdk-option-hint { color: ${y}; }
.oc-sdk-popup-empty { color: ${y}; }

.oc-sdk-check-box { border-color: ${L(P,40,ec)}; border-radius: ${eb(4)}; color: ${bc}; transition: background 150ms ease-out, border-color 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-box { border-color: ${L(P,65,ec)}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { background: ${P}; border-color: transparent; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${L(P,16)}; transition: background 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-thumb { background: ${L(P,22)}; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${y}; transition: transform 160ms ease-out, background 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${P}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { background: ${bc}; transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
button.oc-sdk-check:focus-visible { box-shadow: none; outline: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { background-image: none; outline: 1.5px solid ${L(P,60)}; outline-offset: 1.5px; }
.oc-sdk-check-desc { color: ${y}; }

.oc-sdk-tabs { border-radius: ${fc}; }
.oc-sdk-tabs[data-track="true"] { background: ${L(P,4)}; box-shadow: none; }
.oc-sdk-tab { border-radius: ${eo}; color: ${y}; transition: color 150ms ease-out; }
.oc-sdk-tab:hover { color: ${P}; }
.oc-sdk-tab[aria-selected="true"] { color: ${P_}; background: ${N_}; border-color: transparent; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${P}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); }
.oc-sdk-tabs-indicator { border-radius: ${eo}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); transition: transform 160ms ease-out, width 160ms ease-out; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tabs-indicator:not([hidden]) ~ .oc-sdk-tab[aria-selected="true"] { background: transparent; ${yr} }
.oc-sdk-tab-count { color: ${y}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${L(P,6)}; color: ${y}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${L("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: ${eo}; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${qb}; }
.oc-sdk-row[aria-selected="true"] { background: ${N_}; color: ${P_}; }
.oc-sdk-list { border-radius: ${eo}; }
.oc-sdk-list:focus-visible:not(:has(> [data-active="true"])), .oc-sdk-list:focus-visible > .oc-sdk-row[data-active="true"] { ${ot} }
.oc-sdk-row-lead { font-family: ${w_}; color: ${y}; }
.oc-sdk-row-sub { color: ${y}; }
.oc-sdk-row-meta { color: ${y}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${y}; }

.oc-sdk-empty-body { color: ${y}; }

.oc-sdk-spinner { color: ${y}; }
.oc-sdk-spinner-ring { border-color: ${L("currentColor",24)}; border-top-color: currentColor; border-radius: 9999px; }

.oc-sdk-banner { border-color: transparent; border-radius: ${fc}; background: ${L("var(--oc-sdk-tone)",8)}; }
.oc-sdk-banner-icon { color: var(--oc-sdk-tone); }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-icon ~ .oc-sdk-banner-text > .oc-sdk-banner-title { color: ${P}; }
.oc-sdk-banner-body { color: ${y}; }

.oc-sdk-separator { color: ${y}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${L(ec,40)}; }

.oc-sdk-progress-label { color: ${y}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${L(P,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${rp}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${q("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${q("success-text","inherit")}; }

.oc-sdk-text a { color: ${lb}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: ${eo}; border: 1px solid ${L(ec,60)}; }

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
${Hp}
${jf}
${ct}`;var pt=`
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
`;var Qf=1500,Bf=800,J_=240,Ut=110,qf=280,lf=160,_p=32,vf=760,Er="build",_t={running:"运行中",waiting:"待批准",idle:"空闲",error:"失败",unknown:"未知"},nt="节点正在等待批准或表单答复；再次运行会再发一次任务",ef=document.querySelector("#root"),np=G_(),Tp=!1,Ep=null,v=null,N=null,X_=!1,bt="",xp="",Op=null,M=new Set,Sp=null,kp=null,tt=0,pn=15000,$o=null,Z_=0,Go=null,mo=null,_n=0,Yr=[],ko=!1,jo=[],nn=null,Ap="",Ic=new Map,l=null,sp=!1,D_=!1,cr=null,ft="",Y=null,Up=!1,y_=!1,pr=null,it="",Do=null,ic=null,ho=!1,fr=null,Ur=null,gr=null,Rp="",V_=!1,bp=null,W_,Tc,tp,Q_,or,B_,hp,Cp,Rr,Mo,fp,Fr,q_,Ec,l_,Uc,Rc,Ip,co,Oo,gp,xo,Jr,Gp,Mp,Gr,xc,Oc,Uo,tr,_r,Np,Pp,sr,hr,Xo,ao,v_,Zo,Qo,Yo,Mr,so,Co,wp,H_,Cr,Fo,Bo,Sc,Po,ip,Ro,rr,ir,e,m,io,Ir,e_,gc,Jo,Kr,Zr,$p,kc,Ac,So,Io,no,go,wo,up,Gc,mr,Qr,No;function S(o,r){let c=document.createElement("div");if(o)c.className=o;if(r!==void 0)c.textContent=r;return c}function j(o,r){let c=document.createElement("span");if(o)c.className=o;if(r!==void 0)c.textContent=r;return c}function $(o,r){let c=document.createElement("button");return c.type="button",c.className=r,c.textContent=o,c}function Lo(o,r){let c=document.createElement("label");c.className="bp-field";let _=document.createElement("span");return _.textContent=o,c.append(_,r),c}function oi(){np.onDirectory((o)=>{Ep=o}),np.onReady((o)=>{M_(o,document.documentElement);let r=o.surface==="page";if(document.documentElement.classList.toggle("bp-surface-panel",!r),o.directory!==void 0)Ep=o.directory;if(Tp)return;if(Tp=!0,ri(),tn(),an(),kn(),!r)np.setHeight(vf).catch(()=>{return});To(),window.setInterval(()=>{To()},Qf),window.setInterval(()=>{hi()},Bf)})}async function Q(o,r,c){let _=await np.serviceRequest({method:o,path:r,body:c===void 0?void 0:JSON.stringify(c)}),p=null;if(_.body)try{p=JSON.parse(_.body)}catch{p=null}return{status:_.status,json:p}}function oo(o){if(o&&typeof o==="object"){let r=o,c=typeof r.code==="string"?r.code:"",_=typeof r.message==="string"?r.message:"";if(c&&_)return`${c}（${_}）`;if(c)return c;if(_)return _}return String(o)}function ro(o,r){if(o&&typeof o.error==="string"&&o.error)return o.detail?`${o.error}：${o.detail}`:o.error;return`HTTP ${r}`}function ri(){let o=document.createElement("style");o.textContent=pt,document.head.append(o),W_=S("bp-root");let r=S("bp-top"),c=S("bp-brand");c.append(j("bp-brand-mark"),j("bp-brand-title","Blueprint"));let _=S("bp-actions");B_=$("+ 新建独立节点","bp-btn bp-btn-primary"),hp=$("全部启动","bp-btn"),Cp=$("全部停止","bp-btn"),Rr=$("回收站 (0)","bp-btn"),Rr.title="打开回收站",Ac=$("⚙ 设置","bp-btn"),Ac.title="默认节点类型、默认模型与 prompt 模板",Ac.setAttribute("aria-label","设置"),Tc=j("bp-live"),Tc.dataset.live="false",tp=j("bp-dot"),tp.dataset.status="idle",Q_=j("bp-live-count","0"),Tc.append(tp,j("bp-live-label","LIVE"),Q_),_.append(B_,hp,Cp,Rr,Ac,Tc),r.append(c,_),or=S("bp-banner"),or.hidden=!0;let p=S("bp-body");Mo=document.createElement("aside"),Mo.className="bp-detail",Mo.hidden=!0;let b=S("bp-detail-head"),t=S("bp-detail-titlerow");fp=j("bp-dot"),fp.dataset.status="idle",Fr=document.createElement("h2"),Fr.className="bp-detail-title",xc=$("×","bp-icon-btn"),xc.title="关闭详情",xc.setAttribute("aria-label","关闭详情"),t.append(fp,Fr,xc),q_=S("bp-detail-status"),Ec=S("bp-detail-error"),Ec.hidden=!0,l_=S("bp-detail-error-text"),Uc=$("重试","bp-btn bp-btn-primary bp-sm"),Uc.title="清除失败状态并重新发送节点任务",Ec.append(l_,Uc),Rc=S("bp-detail-prompt");let a=S("bp-detail-model");Ip=S("bp-detail-model-text","当前模型：默认模型");let T=S("bp-detail-model-row");co=document.createElement("select"),co.className="bp-input bp-model-select",co.setAttribute("aria-label","切换节点模型"),Oo=document.createElement("select"),Oo.className="bp-input bp-variant-select",Oo.setAttribute("aria-label","切换思考强度"),T.append(co,Oo),a.append(Ip,T);let i=S("bp-detail-model bp-detail-agent");gp=S("bp-detail-model-text",`当前类型：${Er}`);let E=S("bp-detail-model-row");xo=document.createElement("select"),xo.className="bp-input bp-model-select",xo.setAttribute("aria-label","切换节点类型（OpenCode agent）"),E.append(xo),i.append(gp,E);let O=S("bp-detail-actions");Jr=$("运行","bp-btn bp-btn-primary bp-sm"),Gp=$("停止","bp-btn bp-sm"),Mp=$("编辑","bp-btn bp-sm"),Gr=$("删除节点","bp-btn bp-btn-danger bp-sm"),O.append(Jr,Gp,Mp,Gr),Oc=S("bp-detail-edit"),Oc.hidden=!0,Uo=document.createElement("input"),Uo.type="text",Uo.className="bp-input",Uo.maxLength=120,Uo.autocomplete="off",Uo.setAttribute("aria-label","节点名称"),tr=document.createElement("textarea"),tr.className="bp-textarea",tr.rows=3,tr.setAttribute("aria-label","任务描述"),_r=S("bp-detail-edit-error"),_r.hidden=!0;let U=S("bp-detail-actions");Np=$("保存","bp-btn bp-btn-primary bp-sm"),Pp=$("取消","bp-btn bp-sm"),U.append(Np,Pp),Oc.append(Lo("名称",Uo),Lo("任务描述",tr),_r,U),sr=S("bp-delete-confirm"),sr.hidden=!0;let g=document.createElement("label");g.className="bp-check",hr=document.createElement("input"),hr.type="checkbox",g.append(hr,j("","同时删除 OpenCode 会话")),sr.append(g,S("bp-delete-confirm-hint","节点会进入回收站，可在回收站恢复。")),b.append(t,q_,Ec,Rc,Oc,a,i,O,sr),Xo=S("bp-pending"),Xo.hidden=!0,so=S("bp-messages"),ao=S("bp-liveout"),ao.hidden=!0;let w=S("bp-liveout-head");v_=j("bp-liveout-title","实时输出"),w.append(v_),Zo=S("bp-liveout-tools"),Zo.hidden=!0,Yo=document.createElement("details"),Yo.className="bp-liveout-reason",Yo.hidden=!0;let d=document.createElement("summary");d.textContent="思考过程",Mr=S("bp-liveout-reason-body"),Yo.append(d,Mr),Qo=S("bp-liveout-text"),ao.append(w,Zo,Yo,Qo);let X=S("bp-composer");Co=document.createElement("textarea"),Co.className="bp-textarea",Co.rows=2,Co.placeholder="给这个节点发消息…（Ctrl+Enter 发送）",Co.setAttribute("aria-label","发送给节点的消息"),wp=$("发送","bp-btn bp-btn-primary"),X.append(Co,wp),Mo.append(b,Xo,so,ao,X),H_=S("bp-canvas-wrap"),Cr=S("bp-canvas"),Fo=document.createElementNS("http://www.w3.org/2000/svg","svg"),Fo.setAttribute("class","bp-edges"),Fo.style.display="none",Bo=S("bp-nodes"),Cr.append(Fo,Bo),Sc=S("bp-empty"),Sc.hidden=!0;let D=S("bp-empty-card"),Vo=$("新建独立节点","bp-btn bp-btn-primary");D.append(S("bp-empty-title","画布还是空的"),S("bp-empty-sub","新建一个节点，把一句话交给一个 agent，让它开始工作。"),Vo),Sc.append(D),H_.append(Cr,Sc),p.append(Mo,H_),Po=S("bp-modal-backdrop"),Po.hidden=!0;let Wo=S("bp-modal");Wo.setAttribute("role","dialog"),Wo.setAttribute("aria-modal","true"),ip=S("bp-modal-title","新建节点"),ip.id="bp-modal-title",Ro=document.createElement("input"),Ro.type="text",Ro.className="bp-input",Ro.placeholder="例如：调研登录流程",Ro.maxLength=120,Ro.autocomplete="off",rr=document.createElement("textarea"),rr.className="bp-textarea",rr.rows=4,rr.placeholder="节点启动时会把这个任务描述发给 agent…",ir=document.createElement("select"),ir.className="bp-input",No=document.createElement("select"),No.className="bp-input",No.setAttribute("aria-label","prompt 模板"),e=document.createElement("select"),e.className="bp-input",e.setAttribute("aria-label","节点类型（OpenCode agent）"),m=document.createElement("select"),m.className="bp-input",m.setAttribute("aria-label","模型"),io=document.createElement("select"),io.className="bp-input",io.setAttribute("aria-label","思考强度"),io.disabled=!0,Ir=S("bp-modal-error"),Ir.hidden=!0;let Or=S("bp-modal-actions");e_=$("取消","bp-btn"),gc=$("创建","bp-btn bp-btn-primary"),Or.append(e_,gc),Wo.append(ip,Lo("名称",Ro),Lo("模板",No),Lo("任务描述",rr),Lo("父节点",ir),Lo("节点类型",e),Lo("模型",m),Lo("思考强度",io),Ir,Or),Po.append(Wo),Jo=S("bp-modal-backdrop"),Jo.hidden=!0;let qo=S("bp-modal bp-trash-modal");qo.setAttribute("role","dialog"),qo.setAttribute("aria-modal","true");let lo=S("bp-trash-head");lo.append(S("bp-modal-title","回收站")),kc=$("×","bp-icon-btn"),kc.title="关闭回收站",kc.setAttribute("aria-label","关闭回收站"),lo.append(kc),Kr=S("bp-trash-list");let nr=S("bp-trash-foot"),$r=S("bp-trash-foot-row"),Ho=document.createElement("label");Ho.className="bp-check",Zr=document.createElement("input"),Zr.type="checkbox",Ho.append(Zr,j("","同时删除 OpenCode 会话")),$p=$("清空回收站","bp-btn bp-btn-danger bp-sm"),$r.append(Ho,$p),nr.append($r,S("bp-delete-confirm-hint","「彻底删除」和「清空回收站」会遵循这个勾选项；「恢复」不受影响。")),qo.append(lo,Kr,nr),Jo.append(qo),So=S("bp-modal-backdrop"),So.hidden=!0;let uo=S("bp-modal bp-settings-modal");uo.setAttribute("role","dialog"),uo.setAttribute("aria-modal","true");let zo=S("bp-trash-head");zo.append(S("bp-modal-title","设置")),mr=$("×","bp-icon-btn"),mr.title="关闭设置",mr.setAttribute("aria-label","关闭设置"),zo.append(mr),Io=document.createElement("select"),Io.className="bp-input",Io.setAttribute("aria-label","默认节点类型（OpenCode agent）"),no=document.createElement("select"),no.className="bp-input bp-model-select",no.setAttribute("aria-label","默认模型"),go=document.createElement("select"),go.className="bp-input bp-variant-select",go.setAttribute("aria-label","默认思考强度"),go.disabled=!0;let po=S("bp-detail-model-row");po.append(no,go);let I=S("bp-settings-templates"),A=S("bp-trash-head");A.append(S("bp-modal-title bp-settings-subtitle","Prompt 模板")),up=$("+ 添加模板","bp-btn bp-sm"),A.append(up),wo=S("bp-settings-template-list"),I.append(A,S("bp-delete-confirm-hint","新建节点时可选用模板，把内容填入「任务描述」后再修改。名称最多 80 字，最多 20 条。"),wo),Qr=S("bp-modal-error"),Qr.hidden=!0;let Ao=S("bp-modal-actions");Gc=$("保存","bp-btn bp-btn-primary"),Ao.append(Gc),uo.append(zo,Lo("默认节点类型",Io),Lo("默认模型",po),I,Qr,Ao),So.append(uo),W_.append(r,or,p,Po,Jo,So),ef.replaceChildren(W_),ci(Vo)}function ci(o){B_.addEventListener("click",st),o.addEventListener("click",st),hp.addEventListener("click",()=>void St("start-all")),Cp.addEventListener("click",()=>void St("stop-all")),xc.addEventListener("click",()=>Lp()),Jr.addEventListener("click",()=>{if(N)ac(N,"run")}),Uc.addEventListener("click",()=>{if(N)ac(N,"run")}),Gp.addEventListener("click",()=>{if(N)ac(N,"stop")}),Mp.addEventListener("click",Pi),Np.addEventListener("click",()=>void K_()),Pp.addEventListener("click",z_),Uo.addEventListener("keydown",(r)=>{if(r.key==="Enter")r.preventDefault(),K_();else if(r.key==="Escape")r.preventDefault(),z_()}),tr.addEventListener("keydown",(r)=>{if(r.key==="Enter"&&(r.ctrlKey||r.metaKey))r.preventDefault(),K_();else if(r.key==="Escape")r.preventDefault(),z_()}),Gr.addEventListener("click",Mi),hr.addEventListener("change",()=>Gi()),Rr.addEventListener("click",$i),kc.addEventListener("click",m_),$p.addEventListener("click",()=>void Xi()),Jo.addEventListener("mousedown",(r)=>{if(r.target===Jo)m_()}),wp.addEventListener("click",()=>void kt()),Co.addEventListener("keydown",(r)=>{if(r.key==="Enter"&&(r.ctrlKey||r.metaKey))r.preventDefault(),kt()}),Bo.addEventListener("click",(r)=>{let c=r.target;if(!c)return;let p=c.closest("[data-node-id]")?.dataset.nodeId;if(!p)return;let b=c.closest("[data-action]");if(b){let t=b.dataset.action;if(t==="run")ac(p,"run");else if(t==="stop")ac(p,"stop");return}rn(p)}),Bo.addEventListener("keydown",(r)=>{if(r.key!=="Enter"&&r.key!==" ")return;let c=r.target;if(!c||c.closest("[data-action]"))return;let p=c.closest("[data-node-id]")?.dataset.nodeId;if(!p)return;r.preventDefault(),rn(p)}),Cr.addEventListener("click",(r)=>{if(r.target===Cr||r.target===Bo)Lp()}),co.addEventListener("change",()=>{Mt(""),Tt()}),Oo.addEventListener("change",()=>void Tt()),xo.addEventListener("change",()=>void Ei()),m.addEventListener("change",()=>{Nr={key:m.value,variant:""},Gt("")}),io.addEventListener("change",()=>{Nr={key:m.value,variant:io.value}}),e.addEventListener("change",()=>{Mc=e.value}),No.addEventListener("change",zi),e_.addEventListener("click",ap),gc.addEventListener("click",()=>void F_()),Po.addEventListener("mousedown",(r)=>{if(r.target===Po)ap()}),Ac.addEventListener("click",()=>void Vi()),mr.addEventListener("click",j_),Gc.addEventListener("click",()=>void Hi()),up.addEventListener("click",Di),no.addEventListener("change",()=>Ht()),So.addEventListener("mousedown",(r)=>{if(r.target===So)j_()}),Ro.addEventListener("keydown",(r)=>{if(r.key==="Enter")r.preventDefault(),F_()}),rr.addEventListener("keydown",(r)=>{if(r.key==="Enter"&&(r.ctrlKey||r.metaKey))r.preventDefault(),F_()}),document.addEventListener("keydown",(r)=>{if(r.key==="Escape"&&!Po.hidden)r.preventDefault(),ap();else if(r.key==="Escape"&&!Jo.hidden)r.preventDefault(),m_();else if(r.key==="Escape"&&!So.hidden)r.preventDefault(),j_()})}function on(){let o=Sp??kp?.text??null,r=Sp?"error":kp?.kind??"error";if(!o){or.hidden=!0,or.textContent="",delete or.dataset.kind;return}or.hidden=!1,or.textContent=o,or.dataset.kind=r}function hc(o){if(Sp===o)return;Sp=o,on()}function u(o,r="error",c=6000){kp={text:o,kind:r},on(),window.clearTimeout(tt),tt=window.setTimeout(()=>{kp=null,on()},c)}async function To(){if(!Tp||X_)return;X_=!0;try{let o;try{o=await Q("GET","/state")}catch(r){hc(`服务不可用：${oo(r)}`);return}if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.nodes))hc(null),Br({nodes:o.json.nodes,liveCount:typeof o.json.liveCount==="number"?o.json.liveCount:0,...typeof o.json.trashCount==="number"?{trashCount:o.json.trashCount}:{}});else{let r=o.json??{};if(hc(`读取状态失败：${ro(r,o.status)}`),Array.isArray(r.nodes))Br({nodes:r.nodes,liveCount:typeof r.liveCount==="number"?r.liveCount:0,...typeof(o.json??{}).trashCount==="number"?{trashCount:o.json.trashCount}:{}})}if(N){await dp(N);let r=v?.nodes.find((c)=>c.id===N);if(r&&(r.pendingCount??0)>0)await Oi(N);else xi()}}finally{X_=!1}}function Br(o){if(v=o,Q_.textContent=String(o.liveCount),Tc.dataset.live=o.liveCount>0?"true":"false",tp.dataset.status=o.liveCount>0?"running":"idle",typeof o.trashCount==="number")_n=o.trashCount,Dt();if(N&&!o.nodes.some((c)=>c.id===N))Lp();let r=o.nodes.length>0;Sc.hidden=r,Bo.hidden=!r,Fo.style.display=r?"":"none",pi(o),yo(),F()}function Rt(o){let r=new Map(o.map((i)=>[i.id,i])),c=[...o].sort((i,E)=>i.createdAt-E.createdAt),_=new Map,p=(i,E)=>{let O=_.get(i.id);if(O!==void 0)return O;let U=0;if(i.parentId&&r.has(i.parentId)&&!E.has(i.id))E.add(i.id),U=1+p(r.get(i.parentId),E);return _.set(i.id,U),U},b=new Map,t=new Map,a=0,T=0;for(let i of c){let E=p(i,new Set),O=b.get(E)??0;b.set(E,O+1);let U=_p+O*qf,g=_p+E*lf;t.set(i.id,{x:U,y:g,depth:E}),a=Math.max(a,U+J_),T=Math.max(T,g+Ut)}return{placed:t,width:a?a+_p:0,height:T?T+_p:0}}function pi(o){let r=JSON.stringify(o.nodes.map((i)=>[i.id,i.title,i.prompt,i.parentId,i.status,i.pendingCount??0,i.waitingReason??null,i.agent??Er,i.error??null]));if(r===bt)return;bt=r;let{placed:c,width:_,height:p}=Rt(o.nodes),b=Math.max(_,1),t=Math.max(p,1);Cr.style.width=`${b}px`,Cr.style.height=`${t}px`,Fo.setAttribute("width",String(b)),Fo.setAttribute("height",String(t)),Fo.setAttribute("viewBox",`0 0 ${b} ${t}`),Fo.replaceChildren();let a="http://www.w3.org/2000/svg",T=new Map(o.nodes.map((i)=>[i.id,i]));for(let i of o.nodes){if(!i.parentId)continue;let E=c.get(i.parentId),O=c.get(i.id);if(!E||!O)continue;let U=E.x+J_/2,g=E.y+Ut,w=O.x+J_/2,d=O.y,X=g+(d-g)/2,D=document.createElementNS(a,"path");D.setAttribute("d",`M ${U} ${g} V ${X} H ${w} V ${d}`);let Vo=i.status==="running"||T.get(i.parentId)?.status==="running";D.setAttribute("class",Vo?"bp-edge bp-edge-live":"bp-edge"),Fo.append(D)}Bo.replaceChildren();for(let i of o.nodes){let E=c.get(i.id);if(!E)continue;Bo.append(_i(i,E.x,E.y))}}function _i(o,r,c){let _=S("bp-node");if(_.dataset.nodeId=o.id,_.dataset.status=o.status,_.style.left=`${r}px`,_.style.top=`${c}px`,_.tabIndex=0,o.id===N)_.classList.add("bp-selected");let p=S("bp-node-head"),b=j("bp-dot");b.dataset.status=o.status;let t=j("bp-node-title",o.title);t.title=o.title;let a=o.agent||Er,T=j("bp-agent-badge",`[${a}]`);if(T.title=`节点类型：${Nt(a)}`,p.append(b,t,T),o.status==="waiting"){let X=j("bp-wait-badge",`待批准 ${o.pendingCount??0}`);X.title=o.waitingReason?`等待：${o.waitingReason}`:"等待批准或表单答复",p.append(X)}let i=ht(o),E=S("bp-node-status",i);if(o.status==="error"&&o.error)E.title=o.error;let O=o.prompt.replace(/\s+/g," ").trim(),U=S("bp-node-prompt",O||"（无任务描述）");U.title=o.prompt.trim();let g=S("bp-node-actions"),w=$(o.status==="error"?"重试":"运行","bp-mini bp-mini-run");w.dataset.action="run";let d=$("停止","bp-mini bp-mini-stop");return d.dataset.action="stop",g.append(w,d),_.append(p,E,U,g),_}function ht(o){if(o.status==="waiting"){let r=o.pendingCount??0,c=o.waitingReason?` · ${o.waitingReason}`:"";return`${_t.waiting}${r>0?` (${r})`:""}${c}`}return _t[o.status]??o.status}function F(){let o=new Map((v?.nodes??[]).map((O)=>[O.id,O]));for(let O of Bo.querySelectorAll(".bp-node")){let U=O.dataset.nodeId??"",g=o.get(U),w=g?.status==="running",d=g?.status==="waiting",X=O.querySelector('[data-action="run"]'),D=O.querySelector('[data-action="stop"]');if(X)X.textContent=g?.status==="error"?"重试":"运行",X.disabled=w||M.has(`run:${U}`),X.title=d?nt:g?.status==="error"&&g.error?g.error:"";if(D)D.disabled=!w||M.has(`stop:${U}`)}let r=N?o.get(N):void 0,c=r?.status==="running",_=r?.status==="waiting",p=r?Go===r.id:!1,b=r?M.has(`edit:${r.id}`):!1;Jr.textContent=r?.status==="error"?"重试":"运行",Jr.disabled=!r||c||M.has(`run:${N}`),Jr.title=_?nt:r?.status==="error"?"清除失败状态并重新发送节点任务":"",Uc.disabled=!r||M.has(`run:${N??""}`),Gp.disabled=!r||!c||M.has(`stop:${N}`),Mp.disabled=!r||p||b,Gr.disabled=!r||M.has(`del:${N}`),Np.disabled=!p||b,Pp.disabled=b,wp.disabled=!r||M.has("say");let t=r?M.has(`model:${r.id}`):!1,a=Array.isArray(l)&&l.length>0,T=ar(xr(co.value));co.disabled=!r||t||!a,Oo.disabled=!r||t||!T||T.variants.length===0;let i=r?M.has(`agent:${r.id}`):!1;xo.disabled=!r||i||!Array.isArray(Y)||Y.length===0;let E=M.has("start-all")||M.has("stop-all");hp.disabled=E,Cp.disabled=E}function Ct(){for(let o of Bo.querySelectorAll(".bp-node"))o.classList.toggle("bp-selected",o.dataset.nodeId===N)}function rn(o){if(N===o)return;Pr(),Sn(),N=o,xp="",Op=null,Co.value="",En(),On(),Mo.hidden=!1,so.replaceChildren(S("bp-msg-empty","加载消息中…")),Ct(),yo(),F(),dp(o)}function Lp(){if(N===null&&Mo.hidden)return;Pr(),Sn(),N=null,xp="",Op=null,Co.value="",En(),On(),Mo.hidden=!0,so.replaceChildren(),Ct(),F()}function yo(){let o=v?.nodes.find((b)=>b.id===N);if(!o){if(!N)Mo.hidden=!0;return}Mo.hidden=!1,fp.dataset.status=o.status,Fr.textContent=o.title,Fr.title=o.title,q_.textContent=ht(o);let r=o.status==="error";if(Ec.hidden=!r,r)l_.textContent=o.error||"节点执行失败";let c=o.prompt.trim();Rc.textContent=c||"（无任务描述）",Rc.classList.toggle("bp-placeholder",!c);let _=Go===o.id;if(!_&&Go!==null)Sn();if(Fr.hidden=_,Rc.hidden=_,Oc.hidden=!_,_)sc();if($o&&$o.nodeId!==o.id)Pr();let p=dt(o.id);if(Gr.textContent=p?"再点一次确认删除":"删除节点",sr.hidden=!p,$o!==null&&!p)Pr();if(ti(o),Ti(o),ut(o)){if(gr!==o.id)On()}else{let b=bp==="running"||bp==="waiting";if(Ur||gr===o.id){if(Lt(),b)dp(o.id)}}bp=o.status,F()}function qr(o){return JSON.stringify([o.providerID,o.id])}function ar(o){if(!o||!Array.isArray(l))return null;return l.find((r)=>r.providerID===o.providerID&&r.id===o.id)??null}function bn(o){return`${o.providerID} / ${o.name||o.id}`}function It(o){if(!o)return"默认模型";let r=ar(o),c=r?r.name||r.id:o.id;return o.variant?`${c} · ${o.variant}`:c}function xr(o){if(!o)return null;try{let r=JSON.parse(o);if(Array.isArray(r)&&typeof r[0]==="string"&&typeof r[1]==="string")return{providerID:r[0],id:r[1]}}catch{}return null}async function tn(o=!1){if(D_)return;if(sp&&!o)return;D_=!0;try{let r=await Q("GET","/models");if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.models))l=r.json.models,sp=!0,cr=null;else l=null,cr=ro(r.json??{},r.status)}catch(r){l=null,cr=oo(r)}finally{if(D_=!1,!Po.hidden)gt();if(!Mo.hidden)yo();if(!So.hidden)Kt()}}var Nr={key:"",variant:""};function gt(){if(!m)return;let o=Nr.key;m.replaceChildren();let r=document.createElement("option");r.value="";let c=Do?.defaultModel??null;if(Array.isArray(l)){r.textContent=c?`默认（${It(c)}）`:"默认（跟随 OpenCode）",r.title=c?"使用设置里的默认模型":"不指定模型，由 OpenCode 决定",m.disabled=!1,m.append(r);for(let _ of l){let p=document.createElement("option");p.value=qr(_),p.textContent=bn(_),p.title=`${_.providerID}/${_.id}`,m.append(p)}if(m.value=o,m.value!==o)m.value=""}else if(cr!==null)r.textContent="模型列表加载失败（将使用默认模型）",m.disabled=!0,m.append(r),m.value="";else r.textContent="加载模型列表中…",m.disabled=!0,m.append(r),m.value="";Gt(Nr.variant)}function Gt(o=""){if(!io)return;let r=xr(m.value),c=ar(r),_=c&&Array.isArray(c.variants)?c.variants:[];io.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="默认",io.append(p);for(let b of _){let t=document.createElement("option");t.value=b.id,t.textContent=b.id,io.append(t)}if(o&&!_.some((b)=>b.id===o)){let b=document.createElement("option");b.value=o,b.textContent=o,io.append(b)}io.value=o,io.disabled=!r||!c||_.length===0}function at(){let o=Do?.defaultModel??null;Nr={key:o?qr(o):"",variant:o?.variant??""},gt()}function ni(){let o=xr(m.value);if(!o)return null;let r=io.value||void 0;return r?{...o,variant:r}:o}function bi(o){return JSON.stringify([o.id,o.model??null,Array.isArray(l)?l.map((r)=>[r.providerID,r.id,r.name,r.variants.map((c)=>c.id).join("|")]):null,cr])}function Mt(o){let r=ar(xr(co.value)),c=r&&Array.isArray(r.variants)?r.variants:[];Oo.replaceChildren();let _=document.createElement("option");_.value="",_.textContent="默认",Oo.append(_);for(let p of c){let b=document.createElement("option");b.value=p.id,b.textContent=p.id,Oo.append(b)}if(o&&!c.some((p)=>p.id===o)){let p=document.createElement("option");p.value=o,p.textContent=o,Oo.append(p)}Oo.value=o}function ti(o){let r=o.model??null;if(Ip.textContent=`当前模型：${It(r)}`,Ip.title=r?`${r.providerID}/${r.id}${r.variant?" · "+r.variant:""}`:"跟随 OpenCode 默认模型",M.has(`model:${o.id}`))return;let c=bi(o),_=r?qr(r):"",p=r?.variant??"";if(c!==ft){ft=c,co.replaceChildren();let T=document.createElement("option");if(T.value="",T.textContent=Array.isArray(l)?"默认模型":cr!==null?"模型列表加载失败":"默认模型（加载中…）",co.append(T),Array.isArray(l))for(let i of l){let E=document.createElement("option");E.value=qr(i),E.textContent=bn(i),E.title=`${i.providerID}/${i.id}`,co.append(E)}if(r&&!ar(r)){let i=document.createElement("option");i.value=_,i.textContent=`${r.providerID} / ${r.id}`,co.append(i)}if(co.value=_,co.value!==_)co.value="";Mt(p)}let b=M.has(`model:${o.id}`),t=ar(xr(co.value)),a=t&&Array.isArray(t.variants)?t.variants:[];co.disabled=!Array.isArray(l)||l.length===0||b,Oo.disabled=b||!t||a.length===0}function fi(){let o=xr(co.value);if(!o)return null;let r=Oo.value||void 0;return r?{...o,variant:r}:o}async function Tt(){let o=N;if(!o)return;let r=`model:${o}`;if(M.has(r))return;if(!Array.isArray(l)){u("模型列表尚未加载，无法切换模型","error"),yo();return}let c=fi();M.add(r),F();try{let _=await Q("POST",`/nodes/${encodeURIComponent(o)}/model`,{model:c});if(_.status>=200&&_.status<300){let p=_.json?.node;if(p&&p.id===o&&v){let b=v.nodes.map((t)=>t.id===o?{...t,model:p.model??null}:t);Br({nodes:b,liveCount:v.liveCount})}To()}else u(`切换模型失败：${ro(_.json??{},_.status)}`,"error")}catch(_){u(`切换模型失败：${oo(_)}`,"error")}finally{M.delete(r),yo(),F()}}function Nt(o){let r=Array.isArray(Y)?Y.find((c)=>c.id===o):null;if(r&&r.name&&r.name!==o)return`${r.name} (${o})`;return o}function fn(o){return o.name&&o.name!==o.id?`${o.name} (${o.id})`:o.id}async function an(o=!1){if(y_)return;if(Up&&!o)return;y_=!0;try{let r=await Q("GET","/agents");if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.agents))Y=r.json.agents,Up=!0,pr=null;else Y=null,pr=ro(r.json??{},r.status)}catch(r){Y=null,pr=oo(r)}finally{if(y_=!1,!Po.hidden)Pt();if(!Mo.hidden)yo();if(!So.hidden)Kt()}}function Tn(){return Do?.defaultAgent?.trim()||Er}var Mc=null;function Pt(){if(!e)return;e.replaceChildren();let o=Tn(),r=document.createElement("option");if(r.value="",r.textContent=`默认（${o}）`,r.title="使用设置里的默认节点类型",e.append(r),Array.isArray(Y)&&Y.length>0){e.disabled=!1;for(let _ of Y){let p=document.createElement("option");p.value=_.id,p.textContent=fn(_),p.title=`节点类型（OpenCode agent）：${_.id}`,e.append(p)}let c=Mc===null?o:Mc;if(e.value=c,e.value!==c)e.value=""}else if(pr!==null)r.textContent=`节点类型列表加载失败（将使用默认 ${o}）`,e.disabled=!0,e.value="";else r.textContent="加载节点类型中…",e.disabled=!0,e.value=""}function Et(){Mc=null,Pt()}function ii(){return e.value||""}function ai(o){return JSON.stringify([o.id,o.agent??Er,Array.isArray(Y)?Y.map((r)=>[r.id,r.name]):null,pr])}function Ti(o){let r=o.agent||Er;if(gp.textContent=`当前类型：${Nt(r)}`,gp.title=`节点类型（OpenCode agent）：${r}`,M.has(`agent:${o.id}`))return;let c=ai(o);if(c!==it){if(it=c,xo.replaceChildren(),Array.isArray(Y))for(let p of Y){let b=document.createElement("option");b.value=p.id,b.textContent=fn(p),b.title=`节点类型（OpenCode agent）：${p.id}`,xo.append(b)}if(!Array.isArray(Y)||!Y.some((p)=>p.id===r)){let p=document.createElement("option");p.value=r,p.textContent=pr!==null&&!Array.isArray(Y)?`${r}（类型列表加载失败）`:r,xo.append(p)}}if(xo.value!==r)xo.value=r;let _=M.has(`agent:${o.id}`);xo.disabled=_||!Array.isArray(Y)||Y.length===0}async function Ei(){let o=N;if(!o)return;let r=`agent:${o}`;if(M.has(r))return;if(!Array.isArray(Y)){u("节点类型列表尚未加载，无法切换","error"),yo();return}let c=xo.value;M.add(r),F();try{let _=await Q("POST",`/nodes/${encodeURIComponent(o)}/agent`,{agent:c});if(_.status>=200&&_.status<300){let p=_.json?.node;if(p&&p.id===o&&v){let b=v.nodes.map((t)=>t.id===o?{...t,agent:p.agent??c}:t);Br({nodes:b,liveCount:v.liveCount})}To()}else u(`切换节点类型失败：${ro(_.json??{},_.status)}`,"error")}catch(_){u(`切换节点类型失败：${oo(_)}`,"error")}finally{M.delete(r),yo(),F()}}function En(){if(jo=[],nn=null,Ap="",Ic.clear(),Xo)Xo.replaceChildren(),Xo.hidden=!0}function xi(){if(jo.length===0&&Ap===""&&nn===null)return;En()}async function Oi(o){let r;try{r=await Q("GET",`/nodes/${encodeURIComponent(o)}/pending`)}catch(c){hc(`服务不可用：${oo(c)}`);return}if(N!==o)return;if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.pending))jo=r.json.pending,nn=o,wt();else if(r.status!==404)u(`读取待办失败：${ro(r.json??{},r.status)}`,"error")}function wt(){let o=JSON.stringify(jo);if(o===Ap)return;if(Ap=o,Xo.replaceChildren(),Xo.hidden=jo.length===0,jo.length===0)return;Xo.append(S("bp-pending-title",`待处理（${jo.length}）`));for(let r of jo)Xo.append(r.kind==="permission"?Si(r):Ui(r))}function Si(o){let r=S("bp-pending-card");r.dataset.pendingKind="permission",r.dataset.pendingId=o.id;let c=S("bp-pending-head");if(c.append(j("bp-pending-kind","权限请求"),j("bp-pending-action",o.action||"unknown")),r.append(c),o.message)r.append(S("bp-pending-msg",o.message));let _=Array.isArray(o.resources)?o.resources:[];if(_.length>0){let T=S("bp-pending-resources");for(let i of _)T.append(S("bp-pending-resource",String(i)));r.append(T)}let p=S("bp-pending-actions"),b=$("批准 (once)","bp-btn bp-btn-primary bp-sm");b.addEventListener("click",()=>void Cc(o,{decision:"once"}));let t=$("总是允许 (always)","bp-btn bp-sm");t.addEventListener("click",()=>void Cc(o,{decision:"always"}));let a=$("拒绝 (reject)","bp-btn bp-btn-danger bp-sm");return a.addEventListener("click",()=>void Cc(o,{decision:"reject"})),p.append(b,t,a),r.append(p),r}function xt(o){if(o===void 0||o===null)return"";if(Array.isArray(o))return o.map(String).join(",");return String(o)}function xn(o,r){if(o.hidden)return!1;if(!Array.isArray(o.when)||o.when.length===0)return!0;for(let c of o.when){if(!c||typeof c.key!=="string")continue;let _=xt(r[c.key])===xt(c.value);if(c.op==="eq"&&!_)return!1;if(c.op==="neq"&&_)return!1}return!0}function $t(o){let r={};for(let c of o)r[c.field.key]=c.read();return r}function ki(o,r){if(o.type==="boolean")return r.checked;if(o.type==="multiselect")return Array.from(r.selectedOptions).map((_)=>_.value);return r.value}function Ai(o,r,c,_){let p=S("bp-form-field");p.dataset.fieldKey=r.key;let b=r.title||r.key,t=c[r.key]!==void 0?c[r.key]:r.default;if(r.type==="external"){if(p.append(S("bp-form-label",`${b}（外部内容，无需填写）`)),r.description)p.append(S("bp-form-desc",r.description));if(typeof r.url==="string"&&r.url){let E=document.createElement("a");E.href=r.url,E.target="_blank",E.rel="noreferrer",E.textContent=r.url,E.className="bp-form-link",p.append(E)}return null}let a;if(r.type==="boolean"){let E=document.createElement("label");E.className="bp-form-check";let O=document.createElement("input");if(O.type="checkbox",O.checked=t===!0,E.append(O,j("",b)),p.append(E),r.description)p.append(S("bp-form-desc",r.description));a=O}else{let E=document.createElement("label");if(E.className="bp-form-label",E.textContent=`${b}${r.required?" *":""}`,p.append(E),r.type==="string"&&Array.isArray(r.options)&&r.options.length>0){let O=document.createElement("select");O.className="bp-input";let U=document.createElement("option");U.value="",U.textContent=r.required?"请选择…":"（不填写）",O.append(U);for(let w of r.options){let d=document.createElement("option");if(d.value=String(w.value),d.textContent=w.label||w.value,w.description)d.title=w.description;O.append(d)}let g=typeof t==="string"?t:"";if(O.value=g,O.value!==g)O.value="";a=O}else if(r.type==="multiselect"){let O=document.createElement("select");O.className="bp-input",O.multiple=!0;let U=Array.isArray(r.options)?r.options:[];O.size=Math.min(Math.max(U.length,2),5);let g=new Set(Array.isArray(t)?t.map(String):[]);for(let w of U){let d=document.createElement("option");if(d.value=String(w.value),d.textContent=w.label||w.value,w.description)d.title=w.description;d.selected=g.has(String(w.value)),O.append(d)}a=O}else if(r.type==="number"||r.type==="integer"){let O=document.createElement("input");if(O.type="number",O.className="bp-input",O.step=r.type==="integer"?"1":"any",typeof r.minimum==="number")O.min=String(r.minimum);if(typeof r.maximum==="number")O.max=String(r.maximum);O.value=typeof t==="number"||typeof t==="string"?String(t):"",a=O}else{let O=document.createElement("input");if(O.type=r.format==="email"?"email":r.format==="uri"?"url":r.format==="date"?"date":r.format==="date-time"?"datetime-local":"text",O.className="bp-input",r.placeholder)O.placeholder=r.placeholder;if(typeof r.minLength==="number")O.minLength=r.minLength;if(typeof r.maxLength==="number")O.maxLength=r.maxLength;O.value=typeof t==="string"?t:"",a=O}if(p.append(a),r.description)p.append(S("bp-form-desc",r.description))}let T;T={field:r,wrap:p,read:()=>ki(r,a)};let i=()=>{let E=Ic.get(o)??{};E[r.key]=T.read(),Ic.set(o,E);let O={};for(let U of _)O[U.field.key]=U.read();O[r.key]=T.read();for(let U of _)U.wrap.hidden=!xn(U.field,O)};return a.addEventListener("input",i),a.addEventListener("change",i),_.push(T),T}function si(o){let r={},c=$t(o);for(let _ of o){let p=_.field;if(!xn(p,c))continue;let b=p.title||p.key,t=c[p.key];if(p.type==="string"){let a=typeof t==="string"?t:t===void 0||t===null?"":String(t);if(a===""){if(p.required)return{answer:r,error:`请填写「${b}」`};continue}r[p.key]=a}else if(p.type==="number"||p.type==="integer"){let a=typeof t==="string"?t.trim():t===void 0||t===null?"":String(t);if(a===""){if(p.required)return{answer:r,error:`请填写「${b}」`};continue}let T=Number(a);if(!Number.isFinite(T))return{answer:r,error:`「${b}」必须是数字`};if(p.type==="integer"&&!Number.isInteger(T))return{answer:r,error:`「${b}」必须是整数`};r[p.key]=T}else if(p.type==="boolean")r[p.key]=t===!0;else if(p.type==="multiselect"){let a=Array.isArray(t)?t.map(String):[];if(a.length===0){if(p.required)return{answer:r,error:`请至少选择一项「${b}」`};continue}r[p.key]=a}else if(typeof t==="string"&&t!=="")r[p.key]=t;else if(p.required)return{answer:r,error:`请填写「${b}」`}}return{answer:r}}function Ui(o){let r=o.form??{id:o.id,title:o.title??"",fields:[]},c=r.title||o.title||o.id,_=S("bp-pending-card");_.dataset.pendingKind="form",_.dataset.pendingId=o.id;let p=S("bp-pending-head");p.append(j("bp-pending-kind","表单"),j("bp-pending-action",c)),_.append(p);let b=Ic.get(o.id)??{},t=[],a=S("bp-form-fields"),T=Array.isArray(r.fields)?r.fields:[];for(let g of T){if(!g||typeof g.key!=="string"||g.hidden)continue;let w=Ai(o.id,g,b,t);if(w)a.append(w.wrap)}if(t.length===0)a.append(S("bp-form-desc","这个表单没有可填写的字段，可直接提交。"));let i=$t(t);for(let g of t)g.wrap.hidden=!xn(g.field,i);_.append(a);let E=S("bp-pending-actions"),O=$("提交","bp-btn bp-btn-primary bp-sm");O.addEventListener("click",()=>{let g=si(t);if(g.error){u(`表单「${c}」：${g.error}`,"error");return}Cc(o,{body:{answer:g.answer}})});let U=$("取消表单","bp-btn bp-sm");return U.addEventListener("click",()=>void Cc(o,{cancel:!0})),E.append(O,U),_.append(E),_}function Ri(o,r){for(let c of Xo.querySelectorAll(".bp-pending-card"))if(c.dataset.pendingKind===o&&c.dataset.pendingId===r)return c;return null}function Ot(o,r,c){let _=Ri(o,r);if(!_)return;for(let p of _.querySelectorAll("button, input, select"))p.disabled=c;_.classList.toggle("bp-pending-busy",c)}async function Cc(o,r){let c=N;if(!c)return;let _=`reply:${o.kind}:${o.id}`;if(M.has(_))return;M.add(_),Ot(o.kind,o.id,!0);let p={kind:o.kind,id:o.id,...r};try{let b=await Q("POST",`/nodes/${encodeURIComponent(c)}/reply`,p);if(b.status>=200&&b.status<300){if(N===c){if(jo=jo.filter((a)=>!(a.kind===o.kind&&a.id===o.id)),Ic.delete(o.id),wt(),v?.nodes.find((a)=>a.id===c))yo()}To()}else u(`提交失败：${ro(b.json??{},b.status)}`,"error")}catch(b){u(`提交失败：${oo(b)}`,"error")}finally{M.delete(_),Ot(o.kind,o.id,!1),F()}}function ut(o){return o.status==="running"||o.status==="waiting"||(o.pendingCount??0)>0}function On(){if(Ur=null,gr=null,Rp="",bp=null,ao)ao.hidden=!0,ao.scrollTop=0;if(Zo)Zo.replaceChildren();if(Qo)Qo.textContent="",Qo.classList.remove("bp-placeholder-text");if(Mr)Mr.textContent="";if(Yo)Yo.hidden=!0}function Lt(){if(Ur=null,gr=null,Rp="",ao)ao.hidden=!0;if(Zo)Zo.replaceChildren();if(Qo)Qo.textContent="",Qo.classList.remove("bp-placeholder-text");if(Mr)Mr.textContent="";if(Yo)Yo.hidden=!0}async function hi(){if(!Tp||V_)return;let o=N;if(!o)return;let r=v?.nodes.find((c)=>c.id===o);if(!r||!ut(r)){if(Ur||gr)Lt();return}V_=!0;try{let c;try{c=await Q("GET",`/nodes/${encodeURIComponent(o)}/live`)}catch{return}if(N!==o)return;if(c.status>=200&&c.status<300&&c.json&&typeof c.json==="object"){if(Ur=c.json,gr=o,Ci(),Ur.status==="idle"&&r.status!=="idle")To()}}finally{V_=!1}}function Ci(){let o=Ur,r=gr;if(!o||!r||N!==r)return;let c=o.current??{text:"",reasoning:"",tools:[]},_=Array.isArray(c.tools)?c.tools:[],p=typeof c.text==="string"?c.text:"",b=typeof c.reasoning==="string"?c.reasoning:"",t=typeof o.status==="string"?o.status:"";ao.hidden=!1,v_.textContent=t==="waiting"?"实时输出（等待批准/答复）":"实时输出";let a=JSON.stringify([r,t,p,b,_.map((E)=>[E.name,E.state,E.detail??""])]);if(a===Rp)return;let T=ao.scrollHeight-ao.scrollTop-ao.clientHeight<48;Rp=a,Zo.hidden=_.length===0,Zo.replaceChildren();for(let E of _){let O=S("bp-liveout-tool");O.dataset.state=E.state;let U=E.name||"tool";O.textContent=`[tool] ${U} ${E.state}${E.detail?" · "+E.detail:""}`,O.title=O.textContent,Zo.append(O)}Yo.hidden=b==="",Mr.textContent=b;let i=!p&&_.length===0&&!b;if(Qo.textContent=i?"等待模型输出…":p,Qo.classList.toggle("bp-placeholder-text",i),T)ao.scrollTop=ao.scrollHeight}async function dp(o){let r;try{r=await Q("GET",`/nodes/${encodeURIComponent(o)}/messages`)}catch(c){hc(`服务不可用：${oo(c)}`);return}if(N!==o)return;if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.messages))Ii(o,r.json.messages);else if(r.status!==404)u(`读取消息失败：${ro(r.json??{},r.status)}`,"error")}function Ii(o,r){let c=JSON.stringify(r),_=Op===o;if(_&&c===xp)return;let p=!_||so.scrollHeight-so.scrollTop-so.clientHeight<48;if(xp=c,Op=o,so.replaceChildren(),r.length===0){so.append(S("bp-msg-empty","还没有消息。点击「运行」让节点开始工作，或在下方发送消息。"));return}for(let b of r)so.append(gi(b));if(p)so.scrollTop=so.scrollHeight}function gi(o){let r=o.role==="user"||o.role==="assistant"?o.role:"other",c=S(`bp-msg bp-msg-${r}`),_=S("bp-bubble"),p=typeof o.text==="string"?o.text:"",b=Array.isArray(o.tools)?o.tools:[];if(p)_.append(S("bp-msg-text",p));for(let t of b)_.append(S("bp-tool",`[tool] ${t}`));if(!p&&b.length===0)_.append(S("bp-tool","…"));return c.append(_),c}async function ac(o,r){let c=`${r}:${o}`;if(M.has(c))return;M.add(c),F();let _=v?.nodes.find((a)=>a.id===o),p=r==="run"&&_?.status==="error",b=r==="stop"?"stop":p?"retry":"start",t=r==="stop"?"停止":p?"重试":"启动";try{let a=await Q("POST",`/nodes/${encodeURIComponent(o)}/${b}`);if(!(a.status>=200&&a.status<300))u(`${t}失败：${ro(a.json??{},a.status)}`,"error")}catch(a){u(`${t}失败：${oo(a)}`,"error")}finally{M.delete(c),F(),To()}}async function St(o){if(M.has("start-all")||M.has("stop-all"))return;M.add(o),F();let r=o==="start-all"?"全部启动":"全部停止";try{let c=await Q("POST",`/${o}`);if(c.status>=200&&c.status<300){let p=((c.json??{}).results??[]).filter((b)=>!b.ok);if(p.length>0){let b=p[0],t=`${b.title??b.id}：${b.error??"失败"}${b.detail?" — "+b.detail:""}`;u(`${r}：${p.length} 个节点失败（${t}）`,"warn",8000)}}else u(`${r}失败：${ro(c.json??{},c.status)}`,"error")}catch(c){u(`${r}失败：${oo(c)}`,"error")}finally{M.delete(o),F(),To()}}async function kt(){let o=N;if(!o)return;let r=Co.value.trim();if(!r){Co.focus();return}if(M.has("say"))return;M.add("say"),F();try{let c=await Q("POST",`/nodes/${encodeURIComponent(o)}/say`,{text:r});if(c.status>=200&&c.status<300){if(N===o)Co.value="";await dp(o),To()}else u(`发送失败：${ro(c.json??{},c.status)}`,"error")}catch(c){u(`发送失败：${oo(c)}`,"error")}finally{M.delete("say"),F()}}function Pr(){if($o===null)return;$o=null,window.clearTimeout(Z_),Gr.textContent="删除节点",sr.hidden=!0,hr.checked=!1}function dt(o){return $o!==null&&$o.nodeId===o&&Date.now()<$o.expireAt}function Xt(){window.clearTimeout(Z_),Z_=window.setTimeout(()=>{let o=$o;if(!o||Date.now()<o.expireAt)return;Pr()},pn+50)}function Gi(){if(!$o)return;$o.expireAt=Date.now()+pn,Xt()}function Mi(){let o=N;if(!o)return;if(dt(o)){let r=hr.checked;Pr(),Ni(o,r);return}$o={nodeId:o,expireAt:Date.now()+pn},Xt(),hr.checked=!1,sr.hidden=!1,Gr.textContent="再点一次确认删除"}async function Ni(o,r){let c=`del:${o}`;if(M.has(c))return;M.add(c),F();try{let _=await Q("DELETE",`/nodes/${encodeURIComponent(o)}`,{deleteSession:r});if(_.status>=200&&_.status<300){let p=_.json??{};if(typeof p.sessionDeleteError==="string"&&p.sessionDeleteError)u(`节点已移入回收站，但删除 OpenCode 会话失败：${p.sessionDeleteError}`,"warn",8000);if(N===o)Lp();if(To(),!Jo.hidden)Nc()}else u(`删除失败：${ro(_.json??{},_.status)}`,"error")}catch(_){u(`删除失败：${oo(_)}`,"error")}finally{M.delete(c),F()}}function Sn(){if(Go=null,mo=null,_r)_r.hidden=!0,_r.textContent=""}function sc(){if(!_r)return;_r.hidden=!mo,_r.textContent=mo??""}function Pi(){let o=N;if(!o)return;let r=v?.nodes.find((c)=>c.id===o);if(!r)return;Pr(),Go=o,mo=null,Uo.value=r.title,tr.value=r.prompt,yo(),F(),Uo.focus()}function z_(){if(Go===null)return;Go=null,mo=null,yo(),F()}async function K_(){let o=Go;if(!o)return;let r=`edit:${o}`;if(M.has(r))return;let c=Uo.value.trim();if(!c){mo="节点名称不能为空",sc(),F(),Uo.focus();return}M.add(r),mo=null,sc(),F();try{let _=await Q("PATCH",`/nodes/${encodeURIComponent(o)}`,{title:c,prompt:tr.value.trim()}),p=_.json?.node;if(_.status>=200&&_.status<300&&p&&p.id===o){if(Go===o)Go=null,mo=null;if(v){let b=v.nodes.map((t)=>t.id===o?{...t,title:p.title,prompt:p.prompt}:t);Br({...v,nodes:b})}To()}else if(Go===o)mo=`保存失败：${ro(_.json??{},_.status)}`,sc()}catch(_){if(Go===o)mo=`保存失败：${oo(_)}`,sc()}finally{M.delete(r),F()}}function Dt(){if(!Rr)return;Rr.textContent=`回收站 (${_n})`,Rr.title="打开回收站"}function wi(o){if(typeof o!=="number"||!Number.isFinite(o))return"";let r=new Date(o),c=(_)=>String(_).padStart(2,"0");return`${r.getFullYear()}-${c(r.getMonth()+1)}-${c(r.getDate())} ${c(r.getHours())}:${c(r.getMinutes())}:${c(r.getSeconds())}`}function $i(){Jo.hidden=!1,Tr(),Nc()}function m_(){Jo.hidden=!0}async function Nc(){let o;try{o=await Q("GET","/trash")}catch(r){u(`读取回收站失败：${oo(r)}`,"error");return}if(!(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.items))){u(`读取回收站失败：${ro(o.json??{},o.status)}`,"error");return}Yr=o.json.items,_n=Yr.length,Dt(),Tr()}function Tr(){if(!Kr)return;if(Kr.replaceChildren(),Yr.length===0)Kr.append(S("bp-trash-empty","回收站是空的"));else for(let o of Yr)Kr.append(ui(o));$p.disabled=ko||Yr.length===0,Zr.disabled=ko}function ui(o){let r=S("bp-trash-item");r.dataset.trashId=o.id;let c=S("bp-trash-item-head"),_=j("bp-trash-item-title",o.title);_.title=o.title,c.append(_);let p=S("bp-trash-item-meta"),b=j("",`删除时间：${wi(o.deletedAt)}`);b.title=String(o.deletedAt);let t=j("",o.sessionId?"已绑定 OpenCode 会话":"未绑定会话");if(o.sessionId)t.title=o.sessionId;p.append(b,t);let a=S("bp-trash-item-actions"),T=$("恢复","bp-btn bp-btn-primary bp-sm");T.disabled=ko,T.addEventListener("click",()=>void Li(o.id));let i=$("彻底删除","bp-btn bp-btn-danger bp-sm");return i.disabled=ko,i.addEventListener("click",()=>void di(o.id)),a.append(T,i),r.append(c,p,a),r}async function Li(o){if(ko)return;ko=!0,Tr();try{let r=await Q("POST",`/trash/${encodeURIComponent(o)}/restore`);if(r.status>=200&&r.status<300)await Nc(),To();else u(`恢复失败：${ro(r.json??{},r.status)}`,"error")}catch(r){u(`恢复失败：${oo(r)}`,"error")}finally{ko=!1,Tr()}}async function di(o){if(ko)return;let r=Zr.checked;ko=!0,Tr();try{let c=await Q("DELETE",`/trash/${encodeURIComponent(o)}`,{deleteSession:r});if(c.status>=200&&c.status<300){let _=c.json??{};if(typeof _.sessionDeleteError==="string"&&_.sessionDeleteError)u(`节点已彻底删除，但删除 OpenCode 会话失败：${_.sessionDeleteError}`,"warn",8000);await Nc(),To()}else u(`彻底删除失败：${ro(c.json??{},c.status)}`,"error")}catch(c){u(`彻底删除失败：${oo(c)}`,"error")}finally{ko=!1,Tr()}}async function Xi(){if(ko||Yr.length===0)return;let o=Zr.checked;ko=!0,Tr();try{let r=await Q("POST","/trash/empty",{deleteSession:o});if(r.status>=200&&r.status<300){let c=r.json??{},_=Array.isArray(c.sessionDeleteErrors)?c.sessionDeleteErrors.length:0;if(_>0)u(`回收站已清空：移除 ${c.removed??0} 个节点，删除 ${c.sessionsDeleted??0} 个会话，${_} 个会话删除失败`,"warn",8000);await Nc(),To()}else u(`清空回收站失败：${ro(r.json??{},r.status)}`,"error")}catch(r){u(`清空回收站失败：${oo(r)}`,"error")}finally{ko=!1,Tr()}}var cn=20;function yt(o){let r=o&&typeof o==="object"?o:{},c=r.defaultModel&&typeof r.defaultModel==="object"?r.defaultModel:null,_=Array.isArray(r.templates)?r.templates:[];return{defaultAgent:typeof r.defaultAgent==="string"&&r.defaultAgent?r.defaultAgent:Er,defaultModel:c&&typeof c.providerID==="string"&&typeof c.id==="string"?{providerID:c.providerID,id:c.id,...c.variant?{variant:c.variant}:{}}:null,templates:_.filter((p)=>p&&typeof p.name==="string"&&typeof p.prompt==="string").map((p)=>({name:p.name,prompt:p.prompt}))}}function kn(o=!1){if(ic)return ic;if(Do&&!o)return Promise.resolve();return ic=(async()=>{try{let r=await Q("GET","/settings");if(r.status>=200&&r.status<300&&r.json&&r.json.settings&&typeof r.json.settings==="object")Do=yt(r.json.settings)}catch{}finally{ic=null}})(),ic}function jr(){if(!Qr)return;Qr.hidden=!fr,Qr.textContent=fr??""}function wr(){if(!wo)return;let o=wo.querySelectorAll(".bp-template-row").length;up.disabled=ho||o>=cn,Gc.disabled=ho,Gc.textContent=ho?"保存中…":"保存",mr.disabled=ho;for(let r of wo.querySelectorAll("input, textarea, button"))r.disabled=ho;wo.classList.toggle("bp-pending-busy",ho)}function Vt(o){Io.replaceChildren();let r=Array.isArray(Y)?Y:null;if(r&&r.length>0){Io.disabled=!1;for(let c of r){let _=document.createElement("option");_.value=c.id,_.textContent=fn(c),_.title=`节点类型（OpenCode agent）：${c.id}`,Io.append(_)}}else Io.disabled=!0;if(!r||!r.some((c)=>c.id===o)){let c=document.createElement("option");c.value=o,c.textContent=pr!==null&&!r?`${o}（列表加载失败）`:o,Io.append(c)}Io.value=o}function Wt(o){no.replaceChildren();let r=document.createElement("option");r.value="",r.textContent="跟随 OpenCode（不设置）",no.append(r);let c=Array.isArray(l)?l:null;if(c){no.disabled=!1;for(let p of c){let b=document.createElement("option");b.value=qr(p),b.textContent=bn(p),b.title=`${p.providerID}/${p.id}`,no.append(b)}}else no.disabled=!0,r.textContent=cr!==null?"模型列表加载失败":"加载模型列表中…";let _=o?qr(o):"";if(o&&!ar(o)){let p=document.createElement("option");if(p.value=_,p.textContent=`${o.providerID} / ${o.id}`,Array.isArray(l))p.title="这个模型不在当前列表里，新建节点时会回落到 OpenCode 默认模型";no.append(p)}if(no.value=_,no.value!==_)no.value="";Ht(o?.variant??"")}function Ht(o=""){let r=xr(no.value),c=ar(r),_=c&&Array.isArray(c.variants)?c.variants:[];go.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="默认",go.append(p);for(let b of _){let t=document.createElement("option");t.value=b.id,t.textContent=b.id,go.append(t)}if(o&&!_.some((b)=>b.id===o)){let b=document.createElement("option");b.value=o,b.textContent=o,go.append(b)}go.value=o,go.disabled=!r||!c||_.length===0&&!o}function zt(){let o=xr(no.value);if(!o)return null;let r=go.value||void 0;return r?{...o,variant:r}:o}function Kt(){Vt(Io.value||Tn()),Wt(zt())}function mt(o="",r=""){let c=S("bp-template-row"),_=S("bp-template-row-head"),p=document.createElement("input");p.type="text",p.className="bp-input bp-template-name",p.placeholder="模板名称",p.maxLength=80,p.autocomplete="off",p.value=o,p.setAttribute("aria-label","模板名称");let b=$("删除","bp-btn bp-btn-danger bp-sm");b.title="删除这条模板（保存后生效）",b.addEventListener("click",()=>{c.remove(),wr()}),_.append(p,b);let t=document.createElement("textarea");return t.className="bp-textarea bp-template-prompt",t.rows=3,t.placeholder="模板内容：选中后原样填入新节点的「任务描述」，仍可修改",t.value=r,t.setAttribute("aria-label","模板内容"),c.append(_,t),c}function Di(){wo.querySelector(".bp-trash-empty")?.remove();let o=mt();wo.append(o),wr(),o.querySelector(".bp-template-name")?.focus()}function yi(){let o=Do??{defaultAgent:Er,defaultModel:null,templates:[]};if(Vt(o.defaultAgent),Wt(o.defaultModel),wo.replaceChildren(),o.templates.length===0)wo.append(S("bp-trash-empty","还没有模板。点「添加模板」新建一条。"));else for(let r of o.templates)wo.append(mt(r.name,r.prompt));wr()}async function Vi(){if(fr=null,jr(),So.hidden=!1,ho=!0,wr(),await kn(!0),ho=!1,So.hidden)return;if(!Do){fr="读取设置失败：服务不可用",jr(),wr();return}if(yi(),!sp||cr!==null)tn(!0);if(!Up||pr!==null)an(!0)}function j_(){if(ho)return;So.hidden=!0}function Wi(){let o=[];for(let r of wo.querySelectorAll(".bp-template-row")){let c=(r.querySelector(".bp-template-name")?.value??"").trim(),_=r.querySelector(".bp-template-prompt")?.value??"";o.push({name:c,prompt:_})}return{defaultAgent:Io.value||Tn(),defaultModel:zt(),templates:o}}async function Hi(){if(ho)return;let o=Wi(),r=o.templates.filter((c)=>c.name||c.prompt.trim());if(r.length>cn){fr=`模板最多 ${cn} 条（当前 ${r.length} 条）`,jr();return}ho=!0,fr=null,jr(),wr();try{let c=await Q("PATCH","/settings",{defaultAgent:o.defaultAgent,defaultModel:o.defaultModel,templates:r});if(c.status>=200&&c.status<300&&c.json?.settings&&typeof c.json.settings==="object"){Do=yt(c.json.settings),So.hidden=!0,u("设置已保存","ok",3000);return}fr=`保存失败：${ro(c.json??{},c.status)}`,jr()}catch(c){fr=`保存失败：${oo(c)}`,jr()}finally{ho=!1,wr()}}function At(){No.replaceChildren();let o=document.createElement("option");o.value="",o.textContent="不使用模板",No.append(o);let r=Do?.templates??[];for(let c=0;c<r.length;c+=1){let _=document.createElement("option");_.value=String(c),_.textContent=r[c].name,_.title=r[c].prompt,No.append(_)}No.disabled=r.length===0,No.value=""}function zi(){let o=Do?.templates?.[Number(No.value)];if(!o)return;rr.value=o.prompt}function st(){if(jt(),Ro.value="",rr.value="",ip.textContent="新建节点",Ki(),ir.value="",At(),at(),Et(),Po.hidden=!1,window.setTimeout(()=>Ro.focus(),0),!sp||cr!==null)tn(!0);if(!Up||pr!==null)an(!0);if(!Do)kn().then(()=>{if(Po.hidden)return;if(Mc===null)Et();if(Nr.key===""&&Nr.variant==="")at();if(No.value==="")At()})}function ap(){Po.hidden=!0}function jt(){Ir.hidden=!0,Ir.textContent=""}function Y_(o){Ir.hidden=!1,Ir.textContent=o}function Ki(){let o=[...v?.nodes??[]].sort((_,p)=>_.createdAt-p.createdAt);ir.replaceChildren();let r=document.createElement("option");r.value="",r.textContent="无（独立节点）",ir.append(r);let{placed:c}=Rt(o);for(let _ of o){let p=document.createElement("option");p.value=_.id;let b=c.get(_.id)?.depth??0;p.textContent=`${"  ".repeat(b)}${b>0?"↳ ":""}${_.title}`,ir.append(p)}}async function F_(){if(M.has("create"))return;let o=Ro.value.trim();if(!o){Y_("请填写节点名称"),Ro.focus();return}jt(),M.add("create"),gc.disabled=!0;try{let r={title:o,prompt:rr.value.trim(),parentId:ir.value||null};if(Ep)r.directory=Ep;let c=ii();if(c)r.agent=c;let _=ni();if(_)r.model=_;let p=await Q("POST","/nodes",r),b=p.json&&p.json.node&&typeof p.json.node.id==="string"?p.json.node.id:null;if(p.status>=200&&p.status<300&&b){ap();let t=p.json.node,a=v?.nodes??[],T=a.some((i)=>i.id===b)?a:[...a,{...t,status:t.status??"idle"}];Br({nodes:T,liveCount:v?.liveCount??0}),rn(b),To()}else Y_(`创建失败：${ro(p.json??{},p.status)}`)}catch(r){Y_(`创建失败：${oo(r)}`)}finally{M.delete("create"),gc.disabled=!1}}oi();})();
