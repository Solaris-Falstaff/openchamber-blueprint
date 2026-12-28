(()=>{var W="openchamber.sdk",I=1;var L_=`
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
`;function bf(o){let p=o.documentElement;if(p.hasAttribute("data-oc-scrollbar-activity"))return;p.setAttribute("data-oc-scrollbar-activity","");let b=new WeakMap;o.addEventListener("scroll",(c)=>{let x=c.target===o?p:c.target;if(!(x instanceof Element))return;if(!x.hasAttribute("data-oc-scrolling"))x.setAttribute("data-oc-scrolling","");let _=b.get(x);if(_!==void 0)clearTimeout(_);b.set(x,setTimeout(()=>{b.delete(x),x.removeAttribute("data-oc-scrolling")},1000))},{capture:!0,passive:!0})}var Ga=`(${bf.toString()})(document);`;var K_=128,D_=65536;var xc=128;var cc=65536;var wb=1024;var bx=1024;class S extends Error{code;constructor(o,p){super(p);this.name="HostRequestError",this.code=o}}var co=(o,p=1024)=>{if(!o.trim()||o.length>p)throw new S("HOST_REJECTED",`Identity must contain 1 to ${p} characters.`)};var xf=8000,cf=192000,_f=120000;var Ca=(o)=>{let p=[],b=0,c=0;return{push:(x)=>{p.push(x),c+=x.length;while(c-b>o&&p.length>1){let _=p.shift();c-=_?.length??0,b=0}},pull:(x)=>{let _=0;while(_<x.length&&p.length>0){let r=p[0],f=Math.min(x.length-_,r.length-b);if(x.set(r.subarray(b,b+f),_),_+=f,b+=f,b>=r.length)p.shift(),c-=r.length,b=0}x.fill(0,_)},clear:()=>{p.length=0,b=0,c=0}}},rf=({isEnabled:o,envelope:p,nextId:b,send:c,postClose:x})=>{let _=null;return{open:async()=>{if(_)throw new S("HOST_REJECTED","The microphone is already open in this frame.");if(!o())throw new S("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let k=globalThis.AudioContext;if(!(k instanceof Function))throw new S("UNSUPPORTED","This frame has no Web Audio.");let h=new k;if(h.sampleRate<xf||h.sampleRate>cf)throw h.close().catch(()=>{return}),new S("UNSUPPORTED",`Audio at ${h.sampleRate} Hz is not supported.`);let O=h.state==="suspended"?h.resume().catch(()=>{return}):void 0,A=Ca(Math.round(h.sampleRate/4)),g=h.createScriptProcessor(1024,1,1);g.onaudioprocess=(K)=>A.pull(K.outputBuffer.getChannelData(0));let X=h.createMediaStreamDestination();g.connect(X);let C=new Set,z={queue:A,endedListeners:C,release:()=>{g.onaudioprocess=null,g.disconnect(),A.clear();for(let K of X.stream.getTracks())K.stop();h.close().catch(()=>{return})}};_=z;try{let K=await c({...p,type:"microphone-open",id:b(),payload:{sampleRate:h.sampleRate}},_f);if(!K||!("opened"in K)||K.opened!==!0)throw new S("HOST_REJECTED","Host did not open the microphone.");if(await O,_!==z)throw new S("DISCONNECTED","The microphone closed while it was opening.")}catch(K){if(_===z)_=null;throw z.release(),x(),K}return{stream:X.stream,close:()=>{if(_!==z)return;_=null,z.release(),x()},onEnded:(K)=>{return C.add(K),()=>{C.delete(K)}}}},handleMessage:(k)=>{if(k.type==="microphone-audio"){_?.queue.push(k.payload.samples);return}let h=_;if(!h)return;_=null,h.release();for(let O of h.endedListeners)try{O(k.payload.reason)}catch(A){console.error(A)}},release:()=>{if(!_)return;x(),_.release(),_=null}}};var af=/^[a-z][a-z0-9-]{0,39}$/;var ff=(o)=>Object(o)===o&&!Array.isArray(o),y_=(o,p)=>Object.keys(o).every((b)=>p.includes(b)),kf=(o)=>String(o)===o&&o.length>=1&&o.length<=60,nf=(o)=>String(o)===o&&o.length>=1&&o.length<=80,hf=(o)=>{if(!Array.isArray(o)||o.length>4)return!1;let p=new Set;for(let b of o){if(!ff(b)||!af.test(b.id)||!kf(b.label))return!1;if(b.disabled!==void 0&&b.disabled!==!0&&b.disabled!==!1)return!1;if(p.has(b.id))return!1;if(p.add(b.id),b.kind==="button"){if(!y_(b,["kind","id","label","disabled"]))return!1;continue}if(b.kind!=="select"||!y_(b,["kind","id","label","value","options","disabled"]))return!1;if(!nf(b.value)||!Array.isArray(b.options)||b.options.length<1||b.options.length>16)return!1;let c=new Set;for(let x of b.options){if(!ff(x)||!y_(x,["value","label"])||!nf(x.value)||!kf(x.label)||c.has(x.value))return!1;c.add(x.value)}if(!c.has(b.value))return!1}return!0};var _c=60,Tf=(o)=>{if(o===null||o===void 0)return{ok:!0,summary:null};if(typeof o!=="string")return{ok:!1,message:`Status summary must be a string of 1 to ${_c} characters, or null.`};let p=o.trim();if(p.length===0)return{ok:!0,summary:null};if(p.length>_c)return{ok:!1,message:`Status summary must be at most ${_c} characters.`};return{ok:!0,summary:p}},Of=(o,p,b,c)=>({setStatusSummary:(x)=>{let _=c();if(_===void 0)return b("UNSUPPORTED","This host does not support status summaries.");let r=Tf(x);if(!r.ok)return b("HOST_REJECTED",r.message);return o({channel:W,v:I,type:"status-summary",id:p(),payload:{summary:r.summary,scope:_}})}});var gf=["{id}","{segment}","{segments+}"];var wi=new Set(gf);var Af=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var $i=new Set(Af);var rc=20000000,fc=256;var J_=(o)=>("bytes"in o)?o.bytes.byteLength:o.content.length,Uf=(o,p)=>{if(o.path!==p.path||o.readOnly!==p.readOnly)return!1;if(o.encoding==="text"||p.encoding==="text")return o.encoding==="text"&&p.encoding==="text"&&o.content===p.content;if(o.bytes.byteLength!==p.bytes.byteLength)return!1;for(let b=0;b<o.bytes.byteLength;b+=1)if(o.bytes[b]!==p.bytes[b])return!1;return!0};var Sf=128,Ef=256,Rf=86400000,wf=(o,p)=>String(o)===o&&o.length>0&&o.length<=p,F_=(o)=>o!==null&&o!==void 0&&Object(o)===o&&wf(o.providerID,Sf)&&wf(o.modelID,Ef),La=(o)=>Boolean(o&&"model"in o&&(o.model===null||F_(o.model))),Gf=(o,p,b,c)=>({pickModel:async(x={})=>{if(!c())return b("UNSUPPORTED","This OpenChamber cannot show its model picker to extensions.");let _=x.current;if(_!==void 0&&!F_(_))return b("HOST_REJECTED","current needs a providerID and a modelID.");let r=await o({channel:W,v:I,type:"pick-model",id:p(),payload:_?{current:{providerID:_.providerID,modelID:_.modelID}}:{}},Rf);if(!La(r))return b("HOST_REJECTED","Host did not return a model choice.");return r.model}});var Z_=120,Y_=500,Q_=128,Cf=(o)=>Boolean(o&&"delivered"in o&&(o.delivered===!0||o.delivered===!1&&("reason"in o)&&o.reason==="extension-disabled")),$f=(o,p,b,c)=>({notify:async(x)=>{if(!c())return b("UNSUPPORTED","This host does not support extension notifications.");let _=x.title.trim();if(!_||_.length>Z_)return b("HOST_REJECTED",`Notification title must contain 1 to ${Z_} characters.`);let r={title:_};if(x.body!==void 0){let T=x.body.trim();if(!T||T.length>Y_)return b("HOST_REJECTED",`Notification body must contain 1 to ${Y_} characters.`);r.body=T}if(x.tag!==void 0){let T=x.tag.trim();if(!T||T.length>Q_)return b("HOST_REJECTED",`Notification tag must contain 1 to ${Q_} characters.`);r.tag=T}if(x.showWhenFocused!==void 0)r.showWhenFocused=x.showWhenFocused;let f=await o({channel:W,v:I,type:"notify",id:p(),payload:r});if(!Cf(f))return b("HOST_REJECTED","Host did not return a notification result.");return f}});var Xf=/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;var Ka=new Set(["prototype","constructor"]),kc=(o)=>o!==null&&o!==void 0&&Object(o)!==o&&String(o)===o,d_=(o)=>o===!0||o===!1,Da=(o)=>kc(o)||Number.isFinite(o)||d_(o);var T0=(o)=>kc(o)&&Xf.test(o)&&!Ka.has(o);var Nf=(o)=>{if(o===null||o===void 0||Array.isArray(o)||Object(o)!==o)return!1;let p=Object.getPrototypeOf(o);return p===null||p===Object.prototype},i0=(o)=>{if(!Nf(o))return!1;let p=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,b])=>b.enumerable);if(p.length>32)return!1;if(!p.every(([b,c])=>("value"in c)&&T0(b)&&Da(c.value)))return!1;return new TextEncoder().encode(JSON.stringify(o)).byteLength<=65536},j_=(o)=>{if(!Nf(o))return!1;let p=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,b])=>b.enumerable);for(let[b,c]of p){if(!("value"in c))return!1;if(b==="options"){if(c.value!==void 0&&!i0(c.value))return!1}else if(b==="unset"){if(c.value!==void 0){if(!Array.isArray(c.value)||c.value.length>32)return!1;if(!c.value.every((x)=>kc(x)&&T0(x)))return!1}}else if(b==="replace"){if(c.value!==void 0&&!d_(c.value))return!1}else return!1}return!0},ya=(o)=>Array.isArray(o)&&o.length<=32&&o.every((p)=>kc(p)&&T0(p)),nc=(o)=>Boolean(o&&"kind"in o&&o.kind==="opencode-plugin-options"&&i0(o.options)&&ya(o.secretsSet)&&(o.applied===void 0||d_(o.applied)));var uf={channel:W,v:I},Mf=(o)=>o.applied===void 0?{options:o.options,secretsSet:o.secretsSet}:{options:o.options,secretsSet:o.secretsSet,applied:o.applied},Ja=(o)=>{if(Array.isArray(o))return!1;let p=Object.getPrototypeOf(o);return p===null||p===Object.prototype},Fa=(o)=>Object(o)!==o&&String(o)===o,zf=({send:o,nextId:p,refuse:b,hostSupportsOptions:c,emit:x})=>{let _=new Set,r=null;return{calls:{getOpenCodePluginOptions:async()=>{if(!c())return b("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");let T=await o({...uf,type:"opencode-plugin-options-get",id:p()});if(!nc(T))return b("HOST_REJECTED","Host did not return OpenCode plugin options.");return Mf(T)},setOpenCodePluginOptions:async(T,k)=>{if(!c())return b("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");if(!i0(T))return b("HOST_REJECTED","Plugin options must be a bounded JSON object with safe keys.");let h={options:T};if(k!==void 0){if(k===null||Object(k)!==k||!Ja(k))return b("HOST_REJECTED","Plugin options update settings must be a plain object.");let A=Object.entries(Object.getOwnPropertyDescriptors(k)).filter(([,g])=>g.enumerable);for(let[g,X]of A)if(!("value"in X)||g!=="unset"&&g!=="replace")return b("HOST_REJECTED","Plugin options update only supports unset and replace.");if(k.unset!==void 0)h.unset=k.unset;if(k.replace!==void 0)h.replace=k.replace}if(!j_(h))return b("HOST_REJECTED","Plugin options update is invalid.");let O=await o({...uf,type:"opencode-plugin-options-set",id:p(),payload:h});if(!nc(O))return b("HOST_REJECTED","Host did not return updated OpenCode plugin options.");return Mf(O)},onOpenCodePluginOptions:(T)=>{if(_.add(T),r)T(r);return()=>{_.delete(T)}}},push:({payload:T})=>{if(!i0(T.options)||!Array.isArray(T.secretsSet)||!T.secretsSet.every((h)=>Fa(h)&&T0(h)))return;let k=T.applied===void 0?{options:T.options,secretsSet:T.secretsSet}:{options:T.options,secretsSet:T.secretsSet,applied:T.applied};r=k,x(_,k)},dispose:()=>{_.clear(),r=null}}};var Pf=(o,p)=>{let b=(x)=>{o.add(x);let _=p();if(_)x(_);return()=>{o.delete(x)}};return{onReady:b,onLocale:(x)=>{let _=null;return b((r)=>{if(r.locale===_)return;_=r.locale,x(r.locale)})}}};var Wf=/^[A-Za-z0-9_-]{1,80}$/;var If=["left","right","top","bottom"];var Hf=(o,p=0,b={remaining:16000})=>{if(--b.remaining<0||p>=32)return!1;if(o===null)return!0;let c=Array.isArray(o)?o:Object(o)===o?Object.values(o):[];for(let x of c)if(!Hf(x,p+1,b))return!1;return!0},s_=(o)=>{if(o===null||o===!0||o===!1)return!0;if(Array.isArray(o))return Object.keys(o).every((p)=>/^(0|[1-9]\d*)$/.test(p)&&Number(p)<o.length)&&o.every(s_);if(Object(o)===o){let p=Object.getPrototypeOf(o);return(p===null||p===Object.prototype)&&Object.values(o).every(s_)}return String(o)===o||Number.isFinite(o)},q_=(o)=>{try{if(String(o.id)!==o.id||!Wf.test(o.id)||!Number.isFinite(o.anchor.x)||Math.abs(o.anchor.x)>1e5||!Number.isFinite(o.anchor.y)||Math.abs(o.anchor.y)>1e5||!Number.isFinite(o.anchor.width)||!Number.isFinite(o.anchor.height)||o.anchor.width<=0||o.anchor.height<=0||o.anchor.width>1e5||o.anchor.height>1e5||!Number.isInteger(o.width)||o.width<160||o.width>640||!Number.isInteger(o.height)||o.height<48||o.height>480||o.side!==void 0&&!If.includes(o.side)||o.focus!==void 0&&o.focus!==!0&&o.focus!==!1||!Hf(o.data)||!s_(o.data))return!1;return JSON.stringify(o.data).length<=16000}catch{return!1}},m_=(o)=>o?.surface==="block"&&o.block?.placement==="popover"?o.block.name:null,Vf=(o,p)=>(b)=>{if(!("key"in b)||b.key!=="Escape")return;let c=o(),x=c?.surface==="popover"?c.popover?.id:m_(c);if(!x)return;b.preventDefault(),p(x)};var Lf=/^[0-9a-f]{7,64}$/i,Kf=(o)=>Lf.test(o),B_=255,Df=(o,p,b)=>({openSurface:(c,x)=>o({channel:W,v:I,type:"open-surface",id:p(),payload:x===void 0?{surfaceId:c}:{surfaceId:c,options:x}}),openCommit:(c)=>Kf(c)?o({channel:W,v:I,type:"open-commit",id:p(),payload:{sha:c}}):b("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:c})=>{let x=c.trim();if(!x||x.length>B_)return b(`Base must contain 1 to ${B_} characters.`);return o({channel:W,v:I,type:"open-walkthrough",id:p(),payload:{base:x}})}});var Za=(o)=>o<=31||o>=127&&o<=159||o===1564||o===8206||o===8207||o>=8234&&o<=8238||o>=8294&&o<=8297,yf=(o)=>{if(o===void 0||String(o)!==o)return;let p="";for(let c=0;c<o.length;c+=1){let x=o.charCodeAt(c);p+=Za(x)?" ":o[c]}let b=p.replace(/\s+/g," ").trim().slice(0,200).trim();return b.length>0?b:void 0},Jf=(o)=>{if(!o.dirty)return{dirty:!1};let p=yf(o.reason);return p?{dirty:!0,reason:p}:{dirty:!0}},Ff=(o)=>{let p=null,b=null,c=(x)=>{if(!o.canPost()||!o.isSupported())return;if(b&&b.dirty===x.dirty&&b.reason===x.reason)return;b={dirty:x.dirty,reason:x.reason},o.post({...o.envelope,type:"page-dirty",payload:x})};return{report:(x)=>{if(!o.canPost()||!x||x.dirty!==!0&&x.dirty!==!1)return;let _=Jf(x);if(!o.hasReady()){p=_;return}c(_)},onReady:(x)=>{if(!x){p=null,b=null;return}if(p!==null){let _=p;p=null,c(_)}},dispose:()=>{p=null,b=null}}};var t_=2000;var Yf=["file","directory","other","missing"],l_=(o)=>Boolean(o&&"sessionId"in o),e_=(o)=>Boolean(o&&"sent"in o&&!("sessionId"in o));var ac=500,hc=32000,Qf=16000,df=128,jf=200,Tc=2000,sf=16000,qf=80,mf=200,Bf=16000;var vf=2000;var o1=20000,ic=1024,Oc=2000000;var gc=64000,Ac=8000,p1=4000;var b1=960000;var tf=999,lf=1e4,xx=500,Uc=1024,x1=512,wc=2048,cx=32,c1=120000,ef=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","TOO_MANY_NOTIFICATIONS","UNSUPPORTED"],ok=["stopped","starting","ready","failed"],Ya=new Set(ef),pk=(o)=>Ya.has(o),bk=(o)=>o&&pk(o)?o:"HOST_REJECTED",O0=(o)=>{if(o===void 0)return!1;if(o===null||o===!0||o===!1)return!0;if(String(o)===o)return!0;if(Number(o)===o)return Number.isFinite(o);if(Array.isArray(o))return o.every(O0);if(Object(o)===o)return Object.values(o).every(O0);return!1},xk=(o)=>O0(o)&&JSON.stringify(o).length<=Bf,Zf=(o)=>o?.trim().slice(0,mf)??"",yb=(o)=>{let p=o.id.trim().slice(0,df),b=o.title.trim().slice(0,jf),c=o.url.trim().slice(0,Tc),x=o.text?.trim().slice(0,sf),_=o.author?.trim().slice(0,qf),r=o.kind==="pull"?"pull":"issue",f={providerId:o.providerId.trim(),id:p,title:b||p,url:c,kind:r};if(x)f.text=x;if(_)f.author=_;if(r==="pull"){let T=Zf(o.branches?.head),k=Zf(o.branches?.base);if(T&&k)f.branches={head:T,base:k}}if(xk(o.data))f.data=o.data;return f},_1=(o)=>{let p=yb(o);if(o.projectId)p.projectId=o.projectId;if(o.navigation)p.navigation=o.navigation;if(o.worktree)p.worktree=o.worktree;return p},r1=(o)=>{let p={text:o.text.trim().slice(0,Qf)};if(o.send)p.send=!0;return p},f1=(o)=>{if(o===null||!Number.isFinite(o))return null;return Math.min(tf,Math.max(0,Math.round(o)))},k1=(o)=>{if(!Number.isFinite(o))return 0;return Math.min(lf,Math.max(0,Math.ceil(o)))};var g0=(o)=>o.length>0&&o.length<=ic&&!o.includes("\x00")&&!o.includes("\\");var _x=(o)=>{if(!o.startsWith("/")||o.includes("\x00")||o.includes("\\")||o.includes("://"))return!1;if(o.length>vf)return!1;return!o.split("/").some((b)=>b==="."||b==="..")},Qa=new Set(ok),n1=(o)=>Boolean(o&&"status"in o&&Qa.has(String(o.status))&&!("body"in o)),a1=(o)=>Boolean(o&&"content"in o&&String(o.content)===o.content),h1=(o)=>Boolean(o&&"written"in o&&o.written===!0),T1=(o)=>Boolean(o&&"entries"in o&&Array.isArray(o.entries)),da=new Set(Yf),i1=(o)=>Boolean(o&&"kind"in o&&"size"in o&&da.has(String(o.kind))&&Number.isFinite(o.size)),O1=(o)=>Boolean(o&&"text"in o&&String(o.text)===o.text&&!("status"in o)),ja=new Set(["workspace","shells","knowledge","workflow-runs","ready","directory","session","connection","settings","opencode-plugin-options","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),sa=(o)=>Object(o)===o?o:null,v_=(o)=>String(o)===o&&o.length>0,qa=(o)=>{if(!v_(o.id))return null;if(o.ok===!0){let p={channel:W,v:I,type:"result",id:o.id,ok:!0};if(Object(o.payload)===o.payload)p.payload=o.payload;return p}if(o.ok===!1&&v_(o.error))return{channel:W,v:I,type:"result",id:o.id,ok:!1,error:o.error,code:bk(v_(o.code)?o.code:void 0)};return null},g1=(o)=>{let p=sa(o);if(!p||p.channel!==W||p.v!==I)return null;if(p.type==="result")return qa(p);if(!ja.has(String(p.type))||Object(p.payload)!==p.payload)return null;return p};var ck=(o,p,b,c)=>{let x={channel:W,v:I},_=(f)=>f!==void 0&&(!f.trim()||f.length>1024),r=()=>b("UNSUPPORTED","This OpenChamber cannot target a session or remove a link.");return{sessionLink:(f)=>{if(_(f.sessionId))return b("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(f.sessionId!==void 0&&!c())return r();return o({...x,type:"session-link",id:p(),payload:{...yb(f),sessionId:f.sessionId}})},sessionUnlink:({url:f,sessionId:T})=>{if(_(T))return b("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(!c())return r();let k=f.trim().slice(0,Tc);if(!k)return b("BAD_PATH","A link URL is required.");return o({...x,type:"session-unlink",id:p(),payload:{url:k,sessionId:T}})}}};var A1=67108864,_k=300000,Sc=(o)=>Boolean(o&&"status"in o&&"body"in o&&Number.isInteger(o.status)),rk=(o)=>Boolean(o&&"status"in o&&"bytes"in o&&Number.isInteger(o.status)&&o.bytes instanceof Uint8Array),fk=(o,p,b,c,x)=>{async function _(r){if(!_x(r.path))return c();let f=r.responseType==="bytes",T=r.bytes!==void 0||f;if(T&&!x())return b("UNSUPPORTED","This OpenChamber cannot move bytes between a panel and its service.");if(r.bytes!==void 0){if(!(r.bytes instanceof Uint8Array)||r.body!==void 0||r.method==="GET")return b("HOST_REJECTED","Send bytes as a Uint8Array, without a body, on a method other than GET.");if(r.bytes.byteLength>A1)return b("FILE_TOO_LARGE",`Bytes are over ${A1}.`)}let k={channel:W,v:I,type:"service-request",id:p(),payload:r},h=await(T?o(k,_k):o(k));if(f){if(rk(h))return h}else if(Sc(h))return h;return b("HOST_REJECTED","Host service request result was empty.")}return _};var kk=(o)=>{if(!o||Object(o)!==o)return!1;let p=o;if(p.kind==="image"){let b=String(p.mime),c=String(p.dataUrl),x=p.background===null?null:String(p.background);return b===p.mime&&b.length>0&&c===p.dataUrl&&c.startsWith("data:")&&(x===null||x===p.background)}if(p.kind==="symbol"){let b=String(p.symbol),c=p.color===null?null:String(p.color);return b===p.symbol&&b.length>0&&(c===null||c===p.color)}return!1};var nk=(o,p,b,c)=>{let x={channel:W,v:I},_=async(r)=>{if(r.kind!=="projects")b(r.projectId);let f=await o({...x,type:"workspace-read",id:p(),payload:r});if(!f||!("kind"in f)||!("state"in f)||f.kind!==r.kind)return c("Host did not return workspace data.");return f};return{listProjects:async()=>{let r=await _({kind:"projects"});if(r.kind!=="projects")return c("Expected projects.");return r},getProjectIcon:async(r)=>{b(r);let f=await o({...x,type:"project-icon",id:p(),payload:{projectId:r}});if(!kk(f))return c("Host did not return a project icon.");return f},listWorktrees:async(r)=>{let f=await _({kind:"worktrees",projectId:r});if(f.kind!=="worktrees")return c("Expected worktrees.");return f},listSessions:async(r)=>{let f=await _({kind:"sessions",projectId:r});if(f.kind!=="sessions")return c("Expected sessions.");return f}}};var A0={channel:W,v:I},U1=(o)=>Number.isSafeInteger(o)&&o>=0,ak=(o)=>Array.isArray(o.plans)&&Array.isArray(o.todos)&&U1(o.plansTotal)&&U1(o.todosTotal)&&(o.complete===!0||o.complete===!1)&&["ready","loading","error"].includes(o.state),hk=({send:o,post:p,nextId:b,isDisposed:c,emit:x})=>{let _=new Map;return{calls:{listKnowledge:async(f,T)=>{co(f,wb);let{plansOffset:k,todosOffset:h}=T??{};if([k,h].some((A)=>A!==void 0&&!U1(A)))throw new S("HOST_REJECTED","Knowledge offsets must be non-negative safe integers.");let O=await o({...A0,type:"knowledge-list",id:b(),payload:{projectId:f,plansOffset:k,todosOffset:h}});if(!O||!("kind"in O)||O.kind!=="knowledge"||O.projectId!==f||!ak(O))throw new S("HOST_REJECTED","Host did not return project knowledge.");return O},onKnowledge:async(f,T)=>{co(f,wb);let k=b(),h=()=>{if(!_.delete(k)||c())return;p({...A0,type:"knowledge-unsubscribe",id:b(),payload:{subscriptionId:k}})};_.set(k,(O)=>{if(O?.kind==="knowledge"&&O.projectId===f&&ak(O))T(O)});try{await o({...A0,type:"knowledge-subscribe",id:b(),payload:{subscriptionId:k,projectId:f}})}catch(O){throw h(),O}return h},readKnowledgePlan:async(f,T)=>{co(f,wb),co(T,wb);let k=await o({...A0,type:"knowledge-read-plan",id:b(),payload:{projectId:f,planId:T}});if(!k||!("id"in k)||k.id!==T||!("title"in k)||String(k.title)!==k.title||!("body"in k)||String(k.body)!==k.body)throw new S("HOST_REJECTED","Host did not return a project plan.");return{id:k.id,title:k.title,body:k.body}},openKnowledgePlan:async(f,T)=>{co(f,wb),co(T,wb),await o({...A0,type:"knowledge-open-plan",id:b(),payload:{projectId:f,planId:T}})}},push:({payload:f})=>{let T=_.get(f.subscriptionId);if(T)x([T],f.snapshot)},dispose:()=>{for(let f of _.keys())p({...A0,type:"knowledge-unsubscribe",id:b(),payload:{subscriptionId:f}});_.clear()}}};var Ec={channel:W,v:I},Tk=(o,p)=>Boolean(o&&"kind"in o&&o.kind==="workflow-runs"&&o.sessionId===p&&Array.isArray(o.runs)&&Number.isSafeInteger(o.runsTotal)&&o.runsTotal>=0&&(o.complete===!0||o.complete===!1)&&["loading","ready","error","unavailable"].includes(o.state)),ik=({send:o,post:p,nextId:b,isDisposed:c,emit:x})=>{let _=new Map,r=(T)=>p({...Ec,type:"workflow-runs-unsubscribe",id:b(),payload:{subscriptionId:T}});return{calls:{listWorkflowRuns:async(T,k)=>{co(T,bx);let{runsOffset:h}=k??{};if(h!==void 0&&(!Number.isSafeInteger(h)||h<0))throw new S("HOST_REJECTED","Workflow run offset must be a non-negative safe integer.");let O=await o({...Ec,type:"workflow-runs-list",id:b(),payload:{sessionId:T,runsOffset:h}});if(!Tk(O,T))throw new S("HOST_REJECTED","Host did not return workflow runs for that session.");return O},onWorkflowRuns:async(T,k)=>{co(T,bx);let h=b(),O=()=>{if(_.delete(h)&&!c())r(h)};_.set(h,{sessionId:T,listener:k});try{await o({...Ec,type:"workflow-runs-subscribe",id:b(),payload:{subscriptionId:h,sessionId:T}})}catch(A){throw O(),A}return O},openWorkflowRun:async(T,k)=>{co(T,bx),co(k,bx),await o({...Ec,type:"workflow-run-open",id:b(),payload:{sessionId:T,runId:k}})}},push:({payload:T})=>{let k=_.get(T.subscriptionId);if(!k||!Tk(T.snapshot,k.sessionId))return;if(T.terminal===!0)_.delete(T.subscriptionId);x([k.listener],T.snapshot)},dispose:()=>{for(let T of _.keys())r(T);_.clear()}}};var Ok=(o)=>{let p=hk(o),b=ik(o);return{calls:{...p.calls,...b.calls},push:(c)=>{if(c.type==="knowledge")p.push(c);else b.push(c)},dispose:()=>{p.dispose(),b.dispose()}}};var Jb=100,gk=20,Ak=128,Uk=1024;var ma=(o)=>o==="any"||o==="me"||o==="created",Ba=(o)=>o==="all"||o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",S1=(o,p,b)=>{let c=o.trim();if(!c||c.length>p)throw new S("HOST_REJECTED",`${b} must contain 1 to ${p} characters.`);return c},w1=(o,p,b)=>o===void 0?void 0:S1(o,p,b),va=(o)=>{let p={},b=w1(o.query,x1,"Query");if(b!==void 0)p.query=b;let c=w1(o.cursor,wc,"Cursor");if(c!==void 0)p.cursor=c;let x=w1(o.state,cx,"State filter");if(x!==void 0)p.state=x;if(o.people!==void 0){if(!ma(o.people))throw new S("HOST_REJECTED",`Unknown people filter: ${String(o.people)}`);p.people=o.people}if(o.priority!==void 0){if(!Ba(o.priority))throw new S("HOST_REJECTED",`Unknown priority filter: ${String(o.priority)}`);p.priority=o.priority}if(o.containerId===null)p.containerId=null;else if(o.containerId!==void 0)p.containerId=S1(o.containerId,Uc,"Container id");return p},ta=(o)=>o==="triage"||o==="backlog"||o==="todo"||o==="in-progress"||o==="done"||o==="canceled",la=(o)=>o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",ea=(o)=>o==="project"||o==="board"||o==="sprint",uo=(o,p)=>String(o)===o&&o.length>=1&&o.length<=p,rx=(o,p)=>String(o)===o&&o.length<=p,tp=(o,p)=>o===null||o===void 0||rx(o,p),oh=(o)=>uo(o,2048)&&/^https?:\/\//i.test(o)&&URL.canParse(o),wk=(o)=>Object(o)===o&&!Array.isArray(o)&&tp(o.name,256)&&tp(o.avatarUrl,2048),ph=(o)=>Object(o)===o&&!Array.isArray(o)&&(o.id===null||uo(o.id,1024))&&rx(o.name,256)&&(o.category===null||ta(o.category)),bh=(o)=>Object(o)===o&&!Array.isArray(o)&&uo(o.id,1024)&&uo(o.name,256)&&tp(o.color,32),xh=(o)=>Object(o)===o&&!Array.isArray(o)&&uo(o.id,1024)&&uo(o.label,Ak)&&rx(o.value,Uk),ch=(o)=>Object(o)===o&&!Array.isArray(o)&&Number.isInteger(o.total)&&o.total>=0&&Number.isInteger(o.done)&&o.done>=0&&(o.more===!0||o.more===!1),_h=(o)=>Object(o)===o&&!Array.isArray(o)&&uo(o.id,1024)&&tp(o.key,64)&&uo(o.name,256),rh=(o)=>Object(o)===o&&!Array.isArray(o)&&uo(o.id,1024)&&tp(o.key,64)&&uo(o.name,256)&&(o.kind===void 0||ea(o.kind))&&(o.parent===void 0||o.parent===null||_h(o.parent)),Rc=(o)=>Object(o)===o&&!Array.isArray(o)&&uo(o.provider,256)&&uo(o.id,1024)&&uo(o.identifier,128)&&rx(o.title,4096)&&oh(o.url)&&(o.state===null||ph(o.state))&&(o.priority===void 0||o.priority===null||la(o.priority))&&(o.labels===void 0||Array.isArray(o.labels)&&o.labels.length<=Jb&&o.labels.every(bh))&&(o.fields===void 0||Array.isArray(o.fields)&&o.fields.length<=gk&&o.fields.every(xh))&&(o.assignee===void 0||o.assignee===null||wk(o.assignee))&&(o.container===void 0||o.container===null||rh(o.container))&&(o.progress===void 0||o.progress===null||ch(o.progress))&&tp(o.updatedAt,64)&&(o.parent===void 0||o.parent===null||Rc(o.parent)),fh=(o)=>Object(o)===o&&!Array.isArray(o)&&uo(o.id,1024)&&rx(o.body,65536)&&tp(o.createdAt,64)&&(o.author===null||wk(o.author)),kh=(o)=>Rc(o)&&tp(o.description,262144)&&(o.comments===void 0||Array.isArray(o.comments)&&o.comments.length<=Jb&&o.comments.every(fh))&&(o.children===void 0||Array.isArray(o.children)&&o.children.length<=Jb&&o.children.every(Rc))&&(o.childrenMore===void 0||o.childrenMore===!0||o.childrenMore===!1),nh=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&Array.isArray(o.items)&&o.items.length<=Jb&&o.items.every(Rc)&&tp(o.cursor,wc)&&(o.hasMore===!0||o.hasMore===!1)},ah=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&(o.item===null||kh(o.item))},hh=(o)=>Object(o)===o&&!Array.isArray(o)&&uo(o.name,256)&&Array.isArray(o.stateFilters)&&o.stateFilters.length<=cx&&o.stateFilters.every((p)=>uo(p,cx))&&(o.people===!0||o.people===!1)&&(o.priority===!0||o.priority===!1),Sk=(o,p)=>{if(!o||!("op"in o)||!("result"in o)||p!==void 0&&o.op!==p)return!1;if(o.op==="list")return nh(o.result);if(o.op==="get")return ah(o.result);if(o.op==="filters")return hh(o.result);return!1},E1=({envelope:o,nextId:p,send:b})=>{let c=async(x)=>{let _=await b({...o,type:"tracker",id:p(),payload:x});if(!Sk(_,x.op))throw new S("HOST_REJECTED","Host did not return tracker data.");return _};return{list:async(x={})=>{let _=await c({op:"list",options:va(x)});if(_.op!=="list")throw new S("HOST_REJECTED","Host did not return tracker items.");return _.result},get:async(x)=>{let _=await c({op:"get",id:S1(x,Uc,"Item id")});if(_.op!=="get")throw new S("HOST_REJECTED","Host did not return the tracker item.");return _.result},filters:async()=>{let x=await c({op:"filters"});if(x.op!=="filters")throw new S("HOST_REJECTED","Host did not return tracker filters.");return x.result}}};var Th=(o)=>("key"in o)&&("metaKey"in o)&&("ctrlKey"in o),ih=(o)=>(o.metaKey||o.ctrlKey)&&!o.altKey&&!o.shiftKey&&o.key.toLowerCase()==="s",Ek=()=>Promise.reject(new S("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),Gc=()=>Promise.reject(new S("BAD_PATH",`File path must be 1 to ${ic} characters without NUL or backslash.`)),Cc=(o)=>{if(o===void 0)return;if(Object(o)!==o||Array.isArray(o)||o.scope!==void 0&&o.scope!=="instance"&&o.scope!=="device")throw new S("HOST_REJECTED",'Storage scope must be "instance" or "device".');return o.scope==="device"?"device":void 0},H=(o)=>{return o.value+=1,`oc-${o.value}`},R1=(o={})=>{let p=o.target??("window"in globalThis?window:null);if(!p)throw new S("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let b=o.acceptSource??((n)=>n===p.parent),c=o.requestTimeoutMs??o1,x=o.trackerTimeoutMs??c1,_=new Set,r=new Set,f=new Set,T=new Set,k=new Set,h=new Set,O=new Set,A=new Set,g=new Set,X=new Set,C=new Set,z=new Set,K=[],m=null,J=null,F=new Set,d=new Set,ao=null,$o=null,ho=!1,oo=new Map,wo=new Map,Z=new Map,j=!1,R={value:0},G=null,No=null,pp=!1,go=!1,Lb=null,bp=(n)=>{if(!n)return null;return{sessionId:n.id,phase:n.busy?"started":"completed"}},no=(n)=>{p.parent.postMessage(n,"*")},up=()=>{if(j||p.parent===p||z.size===0||G?.features?.lateGenerateResults!==!0)return;no({channel:W,v:I,type:"generate-late-listen"})},q=(n,i)=>{for(let u of n)try{u(i)}catch(P){console.error(P)}},gb=(n)=>{if(!(n instanceof MessageEvent))return;if(!b(n.source))return;let i=g1(n.data);if(!i)return;if(i.type==="workspace"){let P=wo.get(i.payload.subscriptionId);if(P)q([P],i.payload.snapshot);return}if(i.type==="shells"){let P=Z.get(i.payload.subscriptionId);if(P)q([P],i.payload.snapshot);return}if(i.type==="knowledge"||i.type==="workflow-runs")return H_.push(i);if(i.type==="opencode-plugin-options")return V_.push(i);if(i.type==="microphone-audio"||i.type==="microphone-ended"){Ab.handleMessage(i);return}if(i.type==="ready"){if(G=i.payload,No=bp(i.payload.session),Kb.onReady(i.payload.features?.pageDirtyGuard===!0),q(_,i.payload),q(r,i.payload.directory),q(f,i.payload.session),No)q(T,No);if(q(k,i.payload.connection),q(h,i.payload.settings),q(O,i.payload.item),i.payload.block)q(A,i.payload.block);up();return}if(i.type==="service-event"){q(g,i.payload);return}if(i.type==="generate-late"){if(z.size===0)K.push(i.payload);else q(z,i.payload);return}if(i.type==="directory"){if(G)G={...G,directory:i.payload.directory};q(r,i.payload.directory);return}if(i.type==="session"){if(G)G={...G,session:i.payload.session};if(!i.payload.session)No=null;else if(No?.sessionId!==i.payload.session.id)No=bp(i.payload.session);q(f,i.payload.session);return}if(i.type==="session-lifecycle"){No=i.payload,q(T,i.payload);return}if(i.type==="connection"){if(G)G={...G,connection:i.payload.connection};q(k,i.payload.connection);return}if(i.type==="settings"){if(G)G={...G,settings:i.payload.settings};q(h,i.payload.settings);return}if(i.type==="item"){if(G)G={...G,item:i.payload.item};q(O,i.payload.item);let P=n.ports[0];P?.postMessage(null),P?.close();return}if(i.type==="status-control-event"){q(X,i.payload);return}if(i.type==="popover-closed"){q(C,i.payload);return}if(i.type==="action"){let P=(bo)=>{if(!j)no({channel:W,v:I,type:"action-result",id:i.id,payload:bo})},xo=J;if(!xo){P({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>xo(i.payload)).then(()=>P({ok:!0}),(bo)=>{let To=(bo instanceof Error?bo.message:String(bo)).trim();P({ok:!1,error:(To||"Action failed.").slice(0,xx)})});return}if(i.type==="file-open"){let P=i.payload;if($o&&Uf($o,P))return;$o=P,q(F,i.payload);return}if(i.type==="file-saved"){q(d,i.payload.version);return}if(i.type==="file-snapshot"){let P=(To)=>{if(!j)no({channel:W,v:I,type:"file-snapshot-result",id:i.id,payload:To})},xo=(To)=>P({error:(To.trim()||"Could not read the edited file.").slice(0,xx)}),bo=ao;if(!bo){xo("This extension does not edit files.");return}Promise.resolve().then(()=>bo(i.payload.purpose)).then((To)=>{if(J_(To)>rc){xo(`The file is over ${rc} ${"bytes"in To?"bytes":"characters"}.`);return}if(To.version.length>fc){xo(`The snapshot version is over ${fc} characters.`);return}P({snapshot:"bytes"in To?{bytes:To.bytes,version:To.version}:{content:To.content,version:To.version}})},(To)=>xo(To instanceof Error?To.message:String(To)));return}if(i.type==="resolve"){let P=(bo)=>{no({channel:W,v:I,type:"resolve-result",id:i.id,payload:bo})},xo=m;if(!xo){P({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>xo(i.payload)).then((bo)=>P({item:bo?yb(bo):null}),(bo)=>{let To=(bo instanceof Error?bo.message:String(bo)).trim();P({error:(To||"Command failed.").slice(0,xx)})});return}let u=oo.get(i.id);if(!u)return;if(clearTimeout(u.timer),oo.delete(i.id),i.ok){u.resolve(i.payload);return}u.reject(new S(i.code,i.error))},D=(n,i=c)=>{if(j||p.parent===p)return Promise.reject(new S("HOST_UNAVAILABLE","No host frame. This page is not in an iframe."));return new Promise((u,P)=>{let xo=setTimeout(()=>{oo.delete(n.id),P(new S("HOST_TIMEOUT","Host did not answer in time."))},i);oo.set(n.id,{resolve:u,reject:P,timer:xo}),no(n)})},po=(n)=>D(n).then(()=>{return}),t={channel:W,v:I},Bp=(n)=>{if(!j&&p.parent!==p)no(n)},Kb=Ff({envelope:t,canPost:()=>!j&&p.parent!==p,hasReady:()=>G!==null,isSupported:()=>G?.features?.pageDirtyGuard===!0,post:Bp}),t0=()=>Bp({...t,type:"file-save"}),Ab=rf({isEnabled:()=>G?.features?.microphone===!0,envelope:t,nextId:()=>H(R),send:D,postClose:()=>{if(!j&&p.parent!==p)no({...t,type:"microphone-close",id:H(R)})}}),l0=(n)=>{if(!Th(n)||!ih(n))return;n.preventDefault(),t0()},e0=Vf(()=>G,(n)=>{of(n,"escape").catch(()=>{return})}),vp=()=>{let n=G?.surface==="popover"?G.popover:void 0;if(!n)return;let i=pp||go;if(Lb===i)return;Lb=i,pf(n.id,i).catch(()=>{return})},Ub=()=>{if(G?.surface!=="popover"||pp)return;pp=!0,vp()},ox=(n)=>{if(G?.surface!=="popover"||n.relatedTarget!==null||!pp)return;pp=!1,vp()},Db=()=>{if(G?.surface!=="popover"||go)return;go=!0,vp()},px=()=>{if(G?.surface!=="popover"||!go)return;go=!1,vp()},h0=async(n,i)=>{if(n.kind!=="projects")co(n.projectId);let u=H(R);wo.set(u,i);try{await po({...t,type:"workspace-subscribe",id:H(R),payload:{subscriptionId:u,query:n}})}catch(P){if(wo.delete(u),!j)no({...t,type:"workspace-unsubscribe",id:H(R),payload:{subscriptionId:u}});throw P}return()=>{if(!wo.delete(u)||j)return;no({...t,type:"workspace-unsubscribe",id:H(R),payload:{subscriptionId:u}})}},Ra=async(n,i)=>{if(n.kind==="session")co(n.sessionId);if(n.kind==="project")co(n.projectId);let u=H(R);Z.set(u,i);try{await po({...t,type:"shells-subscribe",id:H(R),payload:{subscriptionId:u,scope:n}})}catch(P){if(Z.delete(u),!j)no({...t,type:"shells-unsubscribe",id:H(R),payload:{subscriptionId:u}});throw P}return()=>{if(!Z.delete(u)||j)return;no({...t,type:"shells-unsubscribe",id:H(R),payload:{subscriptionId:u}})}},bc=async(n)=>{if("key"in n&&(n.key.length===0||n.key.length>K_))throw new S("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(n.op==="set"&&!O0(n.value))throw new S("HOST_REJECTED","Storage values must be JSON.");if(n.op==="set"&&new TextEncoder().encode(JSON.stringify(n.value)).length>D_)throw new S("HOST_REJECTED","Storage value exceeds 64 KiB.");if(n.scope==="device"&&G?.features?.deviceStorage!==!0)throw new S("UNSUPPORTED","This host does not support device storage.");let i=await D({...t,type:"storage",id:H(R),payload:n});if(!i||!("storage"in i)||i.op!==n.op)throw new S("HOST_REJECTED","Host did not return storage data.");return i},of=(n,i)=>G?.features?.popovers!==!0&&!(G?.surface==="popover"&&G.popover?.id===n)&&m_(G)!==n?Promise.reject(new S("UNSUPPORTED","This host does not support popovers.")):po({...t,type:"popover-close",id:H(R),payload:i?{id:n,reason:i}:{id:n}}),pf=(n,i)=>G?.features?.popovers!==!0&&!(G?.surface==="popover"&&G.popover?.id===n)?Promise.reject(new S("UNSUPPORTED","This host does not support popovers.")):po({...t,type:"popover-anchor",id:H(R),payload:{id:n,active:i}}),H_=Ok({send:D,post:no,emit:q,nextId:()=>H(R),isDisposed:()=>j}),V_=zf({send:D,emit:q,nextId:()=>H(R),refuse:(n,i)=>Promise.reject(new S(n,i)),hostSupportsOptions:()=>G?.features?.opencodePluginOptions===!0});return p.addEventListener("message",gb),no({...t,type:"hello"}),p.addEventListener("keydown",e0,!0),p.addEventListener("pointerover",Ub),p.addEventListener("pointermove",Ub),p.addEventListener("pointerout",ox),p.addEventListener("focus",Db),p.addEventListener("blur",px),{onAction:(n)=>{return J=n,()=>{if(J===n)J=null}},...nk(D,()=>H(R),co,(n)=>Promise.reject(new S("HOST_REJECTED",n))),onProjects:(n)=>h0({kind:"projects"},(i)=>{if(i.kind==="projects")n(i)}),onWorktrees:(n,i)=>h0({kind:"worktrees",projectId:n},(u)=>{if(u.kind==="worktrees")i(u)}),onSessions:(n,i)=>h0({kind:"sessions",projectId:n},(u)=>{if(u.kind==="sessions")i(u)}),onRunningShells:(n,i)=>Ra(n,i),...H_.calls,readShellOutput:async(n,i)=>{co(n,xc);let u=i?.cursor;if(u!==void 0&&(!Number.isInteger(u)||u<0))throw new S("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let P=i?.tailBytes;if(P!==void 0&&(!Number.isInteger(P)||P<1||P>cc))throw new S("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${cc}.`);let bo=await D({...t,type:"shell-output",id:H(R),payload:{shellId:n,cursor:u,tailBytes:P}});if(!bo||typeof bo.output!=="string"||!Number.isFinite(bo.cursor))throw new S("HOST_REJECTED","Host did not return shell output.");return bo},stopShell:async(n)=>{if(co(n,xc),(await D({...t,type:"shell-stop",id:H(R),payload:{shellId:n}}))?.stopped!==!0)throw new S("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(n,i)=>{co(n),await po({...t,type:"open-session",id:H(R),payload:{sessionId:n,messageId:i?.messageId}})},storage:{get:async(n,i)=>{let u=Cc(i),P={op:"get",key:n};if(u)P.scope=u;let xo=await bc(P);return xo.op==="get"&&xo.found?xo.value:void 0},set:async(n,i,u)=>{let P=Cc(u),xo={op:"set",key:n,value:i};if(P)xo.scope=P;await bc(xo)},delete:async(n,i)=>{let u=Cc(i),P={op:"delete",key:n};if(u)P.scope=u;await bc(P)},keys:async(n)=>{let i=Cc(n),u={op:"keys"};if(i)u.scope=i;let P=await bc(u);if(P.op!=="keys")throw new S("HOST_REJECTED","Expected storage keys.");return P.keys}},...Pf(_,()=>G),onDirectory:(n)=>{if(r.add(n),G)n(G.directory);return()=>{r.delete(n)}},onSession:(n)=>{if(f.add(n),G)n(G.session);return()=>{f.delete(n)}},onSessionLifecycle:(n)=>{if(T.add(n),No)n(No);return()=>{T.delete(n)}},onConnection:(n)=>{if(k.add(n),G)n(G.connection);return()=>{k.delete(n)}},onSettings:(n)=>{if(h.add(n),G)n(G.settings);return()=>{h.delete(n)}},onItem:(n)=>{if(O.add(n),G)n(G.item);return()=>{O.delete(n)}},onBlock:(n)=>{if(A.add(n),G?.block)n(G.block);return()=>{A.delete(n)}},onServiceEvent:(n)=>{return g.add(n),()=>{g.delete(n)}},onStatusControl:(n)=>{return X.add(n),()=>{X.delete(n)}},onPopoverClosed:(n)=>{return C.add(n),()=>{C.delete(n)}},setStatusControls:(n)=>{if(G?.features?.statusControls!==!0)return Promise.reject(new S("UNSUPPORTED","This host does not support status controls."));if(!hf(n))return Promise.reject(new S("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options."));return po({...t,type:"status-controls",id:H(R),payload:{controls:n}})},openPopover:(n)=>{if(G?.features?.popovers!==!0)return Promise.reject(new S("UNSUPPORTED","This host does not support popovers."));if(!q_(n))return Promise.reject(new S("HOST_REJECTED","Popover requests need bounded geometry and JSON data."));return po({...t,type:"popover-open",id:H(R),payload:n})},closePopover:of,setPopoverAnchorActive:pf,onResolve:(n)=>{return m=n,()=>{if(m===n)m=null}},toast:(n)=>{let i=n.message.trim();if(!i||i.length>ac)return Promise.reject(new S("HOST_REJECTED",`Toast message must contain 1 to ${ac} characters.`));if(n.copy&&n.copy!==!0&&(!n.copy.text.length||n.copy.text.length>hc))return Promise.reject(new S("HOST_REJECTED",`Toast copy text must contain 1 to ${hc} characters.`));return po({channel:W,v:I,type:"toast",id:H(R),payload:{...n,message:i}})},openUrl:(n)=>po({channel:W,v:I,type:"open-url",id:H(R),payload:{url:n}}),...Df(po,()=>H(R),(n)=>Promise.reject(new S("HOST_REJECTED",n))),answerBlock:(n)=>po({channel:W,v:I,type:"block-answer",id:H(R),payload:{text:n.trim().slice(0,t_)}}),writeClipboard:(n)=>po({channel:W,v:I,type:"clipboard-write",id:H(R),payload:{text:n}}),compose:(n)=>po({channel:W,v:I,type:"compose",id:H(R),payload:n}),attach:(n)=>po({channel:W,v:I,type:"attach",id:H(R),payload:yb(n)}),startSession:async(n)=>{if(n.projectId!==void 0)co(n.projectId);let i=n.worktree;if(i&&i!==!0)if(i.kind==="existing")co(i.directory);else{if(i.name!==void 0)co(i.name,200);if(i.baseBranch!==void 0)co(i.baseBranch,200)}let u=await D({channel:W,v:I,type:"start-session",id:H(R),payload:_1(n)},o.requestTimeoutMs??180000);if(!l_(u))throw new S("HOST_REJECTED","Host did not return a session.");return u},prompt:(n)=>D({channel:W,v:I,type:"prompt",id:H(R),payload:r1(n)}).then((i)=>{if(!e_(i))throw new S("HOST_REJECTED","Host did not return a prompt result.");return i}),...ck(po,()=>H(R),(n,i)=>Promise.reject(new S(n,i)),()=>G?.features?.sessionLinks===!0),...Gf(D,()=>H(R),(n,i)=>Promise.reject(new S(n,i)),()=>G?.features?.modelPicker===!0),...$f(D,()=>H(R),(n,i)=>Promise.reject(new S(n,i)),()=>G?.features?.notify===!0),...Of(po,()=>H(R),(n,i)=>Promise.reject(new S(n,i)),()=>G?.features?.statusSummary===!0?G.statusScope:void 0),...V_.calls,close:()=>po({channel:W,v:I,type:"close",id:H(R)}),oauthStart:()=>po({channel:W,v:I,type:"oauth-start",id:H(R)}),oauthDisconnect:()=>po({channel:W,v:I,type:"oauth-disconnect",id:H(R)}),request:(n)=>(_x(n.path)?D({channel:W,v:I,type:"request",id:H(R),payload:n}):Ek()).then((i)=>{if(!Sc(i))throw new S("HOST_REJECTED","Host request result was empty.");return i}),serviceRequest:fk(D,()=>H(R),(n,i)=>Promise.reject(new S(n,i)),Ek,()=>G?.features?.serviceBytes===!0),serviceStatus:()=>D({channel:W,v:I,type:"service-status",id:H(R)}).then((n)=>{if(!n1(n))throw new S("HOST_REJECTED","Host did not return service status.");return n}),tracker:E1({envelope:t,nextId:()=>H(R),send:(n)=>D(n,x)}),readFile:(n)=>(g0(n)?D({channel:W,v:I,type:"file-read",id:H(R),payload:{path:n}}):Gc()).then((i)=>{if(!a1(i))throw new S("HOST_REJECTED","Host did not return file content.");return i}),writeFile:(n,i)=>{if(!g0(n))return Gc();if(i.length>Oc)return Promise.reject(new S("FILE_TOO_LARGE",`Content is over ${Oc} characters.`));return D({channel:W,v:I,type:"file-write",id:H(R),payload:{path:n,content:i}}).then((u)=>{if(!h1(u))throw new S("HOST_REJECTED","Host did not confirm the write.");return u})},listDir:(n)=>(g0(n)?D({channel:W,v:I,type:"file-list",id:H(R),payload:{path:n}}):Gc()).then((i)=>{if(!T1(i))throw new S("HOST_REJECTED","Host did not return directory entries.");return i}),stat:(n)=>(g0(n)?D({channel:W,v:I,type:"file-stat",id:H(R),payload:{path:n}}):Gc()).then((i)=>{if(!i1(i))throw new S("HOST_REJECTED","Host did not return file status.");return i}),generate:(n)=>{let i=n.prompt.trim(),u=n.system?.trim();if(i.length===0||i.length>gc)return Promise.reject(new S("HOST_REJECTED",`Prompt must be 1 to ${gc} characters.`));if(u!==void 0&&(u.length===0||u.length>Ac))return Promise.reject(new S("HOST_REJECTED",`System prompt must be 1 to ${Ac} characters.`));let P=n.maxOutputTokens===void 0?void 0:Math.min(p1,Math.max(1,Math.floor(n.maxOutputTokens)));if(P!==void 0&&!Number.isFinite(P))return Promise.reject(new S("HOST_REJECTED","maxOutputTokens must be a number."));let xo={prompt:i};if(u!==void 0)xo.system=u;if(P!==void 0)xo.maxOutputTokens=P;return D({channel:W,v:I,type:"generate",id:H(R),payload:xo},o.requestTimeoutMs??b1).then((bo)=>{if(!O1(bo))throw new S("HOST_REJECTED","Host did not return generated text.");return bo})},onLateGenerateResult:(n)=>{z.add(n);for(let i of K.splice(0))q([n],i);return up(),()=>{z.delete(n)}},openMicrophone:Ab.open,setBadge:(n)=>po({channel:W,v:I,type:"badge",id:H(R),payload:{count:f1(n)}}),setHeight:(n)=>po({channel:W,v:I,type:"resize",id:H(R),payload:{height:k1(n)}}),onFileOpen:(n)=>{if(F.add(n),!ho)ho=!0,p.addEventListener("keydown",l0,!0);if($o)n($o);return()=>{F.delete(n)}},onFileSnapshot:(n)=>{return ao=n,()=>{if(ao===n)ao=null}},onFileSaved:(n)=>{return d.add(n),()=>{d.delete(n)}},reportFileChange:(n)=>Bp({...t,type:"file-change",payload:{dirty:n.dirty,edited:n.edited}}),requestFileSave:t0,reportFileUnsupported:()=>Bp({...t,type:"file-unsupported"}),reportPageDirty:Kb.report,dispose:()=>{Kb.dispose();for(let n of wo.keys())no({...t,type:"workspace-unsubscribe",id:H(R),payload:{subscriptionId:n}});wo.clear();for(let n of Z.keys())no({...t,type:"shells-unsubscribe",id:H(R),payload:{subscriptionId:n}});if(Z.clear(),H_.dispose(),V_.dispose(),Ab.release(),j=!0,m=null,J=null,ao=null,F.clear(),d.clear(),ho)p.removeEventListener("keydown",l0,!0);p.removeEventListener("message",gb),p.removeEventListener("keydown",e0,!0),p.removeEventListener("pointerover",Ub),p.removeEventListener("pointermove",Ub),p.removeEventListener("pointerout",ox),p.removeEventListener("focus",Db),p.removeEventListener("blur",px);for(let n of oo.values())clearTimeout(n.timer),n.reject(new S("HOST_UNAVAILABLE","Host client was disposed."));oo.clear(),_.clear(),r.clear(),f.clear(),T.clear(),k.clear(),h.clear(),O.clear(),A.clear(),g.clear(),X.clear(),C.clear(),z.clear(),K.length=0}}};var Rk=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var sO=new Set(Rk);var Gk=["none","agent","user"];var vO=new Set(Gk);var Oh=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],gh=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],Ck=(o,p)=>{p.style.colorScheme=o.mode;for(let[b,c]of Oh)p.style.setProperty(b,o.tokens[c]);for(let[b,c,x]of gh){let _=o.tokens[x]??"";p.style.setProperty(b,_),p.style.setProperty(c,_)}p.style.setProperty("font-family",o.tokens.font),p.style.setProperty("font-size",o.tokens.fontSize??"0.875rem"),p.style.setProperty("line-height","1.45"),p.style.setProperty("color",o.tokens.foreground)},G1=(o,p)=>{if(Ck(o.theme,p),p.dataset)p.dataset.ocSurface=o.surface,p.dataset.ocTheme=o.theme.mode};var Ah={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg",primary:"primary","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},io=(o,p)=>`var(--${o}, var(--oc-${Ah[o]}, ${p}))`,Fb=io("surface-background","transparent"),fx=io("surface-elevated","transparent"),u1=io("surface-elevated-foreground","inherit"),Y=io("surface-foreground","inherit"),l=io("surface-muted-foreground","gray"),$c=io("interactive-border","currentColor"),$k=io("interactive-hover","transparent"),C1=io("interactive-selection","transparent"),$1=io("interactive-selection-foreground","inherit"),Nc=io("primary","currentColor"),Xk=io("primary-text","inherit"),kx=io("error-text","inherit"),Uh=io("font-sans","inherit"),X1=io("font-mono","monospace"),hx=io("radius","9px"),lp=`calc(${hx} - 2px)`,Nk=`calc(${hx} - 4px)`,uk=(o)=>`calc(${hx} * ${o} / 9)`,ax=(o,p,b="transparent")=>`color-mix(in srgb, ${o} ${p}, ${b})`,B=(o,p,b)=>ax(o,`${p}%`,b),nx="var(--oc-sdk-ink)",w0=io("status-error","red"),N1=(o,p="0.5px")=>`box-shadow: inset 0 0 0 ${p} ${o};`,Mk=`outline: 1.5px solid ${B(Y,60)}; outline-offset: -1.5px;`,U0="border-color: transparent; box-shadow: none;",zk=(o)=>`color(from ${w0} xyz-d65 calc(clamp(0, (${o}) * 99999, 1) * 0.9505) clamp(0, (${o}) * 99999, 1) calc(clamp(0, (${o}) * 99999, 1) * 1.089))`,wh=`
:where(:root) { accent-color: ${Y}; caret-color: ${Nc}; }
:root {
  --oc-sdk-ink: ${Fb};
  --oc-sdk-danger-ink: ${Fb};
  --oc-sdk-danger-away: ${w0};
  --oc-sdk-edge: ${B(Y,8)};
  --oc-sdk-field-bg: ${fx};
  --oc-sdk-raised-bg: ${Fb};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.07);
  --oc-sdk-trigger: 6%;
  --oc-sdk-trigger-hover: 9%;
  --oc-sdk-trigger-open: 11%;
  --oc-sdk-float-surface: ${Fb};
  --oc-sdk-float-fg: ${Y};
  --oc-sdk-float-muted: ${B(Y,25,l)};
  --oc-sdk-float-opacity: 86%;
  --oc-sdk-float-filter: blur(22px) brightness(1.15) saturate(1.2);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.09);
  --oc-sdk-float: 0 2px 6px -2px rgb(0 0 0 / 0.07), 0 16px 36px -10px rgb(0 0 0 / 0.16);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${B(Y,8)};
  --oc-sdk-field-bg: ${B(Fb,50,fx)};
  --oc-sdk-raised-bg: ${fx};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.2);
  --oc-sdk-trigger: 7%;
  --oc-sdk-trigger-hover: 10%;
  --oc-sdk-trigger-open: 12%;
  --oc-sdk-float-surface: ${fx};
  --oc-sdk-float-fg: ${u1};
  --oc-sdk-float-muted: ${B(u1,25,l)};
  --oc-sdk-float-opacity: 78%;
  --oc-sdk-float-filter: blur(26px) brightness(0.56) saturate(1.65);
  --oc-sdk-float-edge: rgb(255 255 255 / 0.07);
  --oc-sdk-float: 0 2px 6px 0 rgb(0 0 0 / 0.18), 0 18px 44px -10px rgb(0 0 0 / 0.5);
}
@supports (color: rgb(from red r g b / 1)) {
  :root { --oc-sdk-ink: rgb(from ${Fb} r g b / 1); --oc-sdk-float-surface: rgb(from ${Fb} r g b / 1); }
  :root[data-oc-theme="dark"] { --oc-sdk-float-surface: rgb(from ${fx} r g b / 1); }
}
@supports (color: color(from red xyz-d65 calc(x * 1) y z)) {
  :root { --oc-sdk-danger-ink: ${zk("0.179 - y")}; --oc-sdk-danger-away: ${zk("y - 0.179")}; }
}`,Xc=(o)=>{let p=io(`status-${o}`,"currentColor");return`
.oc-sdk[data-tone="${o}"], .oc-sdk [data-tone="${o}"] { --oc-sdk-tone: ${p}; --oc-sdk-tone-text: ${io(`${o}-text`,"inherit")}; }`},U=(o)=>`calc(${o}rem / 14)`,Sh=`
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
`,Pk=`${wh}
.oc-sdk { color: ${Y}; font-family: ${Uh}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { background-image: none; ${Mk} }
.oc-sdk-mono { font-family: ${X1}; }
.oc-sdk-muted { color: ${l}; }
${Xc("success")}${Xc("warning")}${Xc("error")}${Xc("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${Nc}; --oc-sdk-tone-text: ${Xk}; }

.oc-sdk-btn { border-radius: ${lp}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${Nk}; }
.oc-sdk-btn[data-variant="default"] { color: ${nx}; background: ${Y}; ${U0} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${B(Y,90,nx)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${B(Y,83,nx)}; }
.oc-sdk-btn[data-variant="secondary"], .oc-sdk-btn[data-variant="outline"] { background: ${B(Y,7)}; color: ${Y}; ${U0} }
.oc-sdk-btn[data-variant="outline"] { border-top-color: ${B(Y,4)}; }
.oc-sdk-btn[data-variant="secondary"]:hover, .oc-sdk-btn[data-variant="outline"]:hover { background: ${B(Y,11)}; }
.oc-sdk-btn[data-variant="secondary"]:active, .oc-sdk-btn[data-variant="outline"]:active, .oc-sdk-btn[data-variant="secondary"][aria-expanded="true"], .oc-sdk-btn[data-variant="outline"][aria-expanded="true"] { background: ${B(Y,15)}; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; color: ${l}; }
.oc-sdk-btn[data-variant="ghost"]:hover, .oc-sdk-btn[data-variant="ghost"]:active, .oc-sdk-btn[data-variant="ghost"]:focus-visible, .oc-sdk-btn[data-variant="ghost"][aria-expanded="true"] { background: transparent; color: ${Y}; }
.oc-sdk-btn[data-variant="destructive"] { background: transparent; color: ${kx}; ${U0} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: transparent; color: ${B(kx,78,Y)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: transparent; color: ${B(kx,65,Y)}; }
.oc-sdk-btn[data-variant="destructive-confirm"] { color: var(--oc-sdk-danger-ink); background: ${w0}; ${U0} }
.oc-sdk-btn[data-variant="destructive-confirm"]:hover { background: ${B(w0,90,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="destructive-confirm"]:active { background: ${B(w0,80,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="default"]:focus-visible, .oc-sdk-btn[data-variant="destructive-confirm"]:focus-visible { outline-offset: 1.5px; }

.oc-sdk-field-note { color: ${l}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${kx}; }
.oc-sdk-input { border-radius: ${lp}; background: var(--oc-sdk-field-bg); color: ${u1}; caret-color: ${Nc}; ${N1(B(Y,16))} }
.oc-sdk-input::placeholder { color: ${l}; }
.oc-sdk-input:hover:not(:focus) { background-image: none; }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${N1(B(Y,45),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${N1(w0,"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${X1}; }

.oc-sdk-search-icon, .oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${l}; }
.oc-sdk-search-clear { border-radius: ${Nk}; color: ${l}; transition: color 150ms ease-out; }
.oc-sdk-search-clear:hover { background: transparent; color: ${Y}; }

.oc-sdk-trigger { border-radius: ${lp}; background: ${ax(Y,"var(--oc-sdk-trigger)")}; color: ${Y}; ${U0} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background: ${ax(Y,"var(--oc-sdk-trigger-hover)")}; }
.oc-sdk-trigger[aria-expanded="true"] { background: ${ax(Y,"var(--oc-sdk-trigger-open)")}; }
.oc-sdk-trigger-value[data-empty="true"] { color: ${l}; }
.oc-sdk-trigger-chevron { color: ${l}; }
.oc-sdk-popup { --surface-foreground: var(--oc-sdk-float-fg); --surface-muted-foreground: var(--oc-sdk-float-muted); border-color: var(--oc-sdk-float-edge); border-radius: ${uk(12)}; background: ${ax("var(--oc-sdk-float-surface)","var(--oc-sdk-float-opacity)")}; -webkit-backdrop-filter: var(--oc-sdk-float-filter); backdrop-filter: var(--oc-sdk-float-filter); color: var(--oc-sdk-float-fg); box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: ${lp}; }
.oc-sdk-option[data-active="true"], .oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${$k}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${C1}; color: ${$1}; }
.oc-sdk-option-check { color: ${Y}; }
.oc-sdk-option[data-destructive="true"] { color: ${kx}; }
.oc-sdk-option-hint { color: ${l}; }
.oc-sdk-popup-empty { color: ${l}; }

.oc-sdk-check-box { border-color: ${B(Y,40,$c)}; border-radius: ${uk(4)}; color: ${nx}; transition: background 150ms ease-out, border-color 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-box { border-color: ${B(Y,65,$c)}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { background: ${Y}; border-color: transparent; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${B(Y,16)}; transition: background 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-thumb { background: ${B(Y,22)}; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${l}; transition: transform 160ms ease-out, background 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${Y}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { background: ${nx}; transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
button.oc-sdk-check:focus-visible { box-shadow: none; outline: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { background-image: none; outline: 1.5px solid ${B(Y,60)}; outline-offset: 1.5px; }
.oc-sdk-check-desc { color: ${l}; }

.oc-sdk-tabs { border-radius: ${hx}; }
.oc-sdk-tabs[data-track="true"] { background: ${B(Y,4)}; box-shadow: none; }
.oc-sdk-tab { border-radius: ${lp}; color: ${l}; transition: color 150ms ease-out; }
.oc-sdk-tab:hover { color: ${Y}; }
.oc-sdk-tab[aria-selected="true"] { color: ${$1}; background: ${C1}; border-color: transparent; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${Y}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); }
.oc-sdk-tabs-indicator { border-radius: ${lp}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); transition: transform 160ms ease-out, width 160ms ease-out; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tabs-indicator:not([hidden]) ~ .oc-sdk-tab[aria-selected="true"] { background: transparent; ${U0} }
.oc-sdk-tab-count { color: ${l}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${B(Y,6)}; color: ${l}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${B("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: ${lp}; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${$k}; }
.oc-sdk-row[aria-selected="true"] { background: ${C1}; color: ${$1}; }
.oc-sdk-list { border-radius: ${lp}; }
.oc-sdk-list:focus-visible:not(:has(> [data-active="true"])), .oc-sdk-list:focus-visible > .oc-sdk-row[data-active="true"] { ${Mk} }
.oc-sdk-row-lead { font-family: ${X1}; color: ${l}; }
.oc-sdk-row-sub { color: ${l}; }
.oc-sdk-row-meta { color: ${l}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${l}; }

.oc-sdk-empty-body { color: ${l}; }

.oc-sdk-spinner { color: ${l}; }
.oc-sdk-spinner-ring { border-color: ${B("currentColor",24)}; border-top-color: currentColor; border-radius: 9999px; }

.oc-sdk-banner { border-color: transparent; border-radius: ${hx}; background: ${B("var(--oc-sdk-tone)",8)}; }
.oc-sdk-banner-icon { color: var(--oc-sdk-tone); }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-icon ~ .oc-sdk-banner-text > .oc-sdk-banner-title { color: ${Y}; }
.oc-sdk-banner-body { color: ${l}; }

.oc-sdk-separator { color: ${l}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${B($c,40)}; }

.oc-sdk-progress-label { color: ${l}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${B(Y,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${Nc}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${io("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${io("success-text","inherit")}; }

.oc-sdk-text a { color: ${Xk}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: ${lp}; border: 1px solid ${B($c,60)}; }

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
`,Io=`
${L_}
${Sh}
${Pk}`;var Wk=`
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
`;var Ik=`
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
${Wk}
`;var $h=1500,Xh=800,Hk=20000,Nh=["可以，继续","先别做","收到"],zb=200,a0=88,uh=280,an=160,Yo=32,Mh=760,Wr=0.4,hn=1.8,Vk=0.1,Tn="bp-view",Lk=4,Co="orchestrator",zh=24,jp="C:\\Users\\hspcadmin",Kk={running:"运行中",waiting:"待批准",idle:"空闲",error:"失败",unknown:"未知"},rr="节点正在等待批准或表单答复；再次运行会再发一次任务",Ir='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M5 3.5 12 8 5 12.5Z" fill="currentColor"/></svg>',Hr='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="4" y="4" width="8" height="8" fill="currentColor"/></svg>';var fr='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>',Ph='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 8h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>',Yc='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 4.5h10M6.5 4.5V2.8h3v1.7M4.5 4.5l.6 8.7h5.8l.6-8.7M7 7v4M9 7v4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square"/></svg>',Wh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2.5 5.5h10M10 3l2.5 2.5L10 8M13.5 10.5h-10M6 8l-2.5 2.5L6 13" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square" stroke-linejoin="miter"/></svg>',Ih='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 14V2.5M4 3h8l-2 3 2 3H4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" stroke-linejoin="miter"/></svg>',Hh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 14V2.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"/><path d="M4 3h8l-2 3 2 3H4Z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="miter"/></svg>',Vh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 4h4l1.3 1.5H14v7.5H2Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/><path d="M2 6.2h12" fill="none" stroke="currentColor" stroke-width="1.1"/></svg>',Lh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="2" y="2.5" width="4" height="11" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="9" y="2.5" width="5" height="4.5" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="9" y="9" width="5" height="4.5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',Kh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 9.5 4 3h8l2 6.5V13H2Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/><path d="M2 9.5h3.5l.8 1.7h3.4l.8-1.7H14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/></svg>',Dh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 2.5h9v11h-9Z" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M5.5 5.5h5M5.5 8h5M5.5 10.5h3" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',yh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 2.5h6l2.5 2.5v8.5H4Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/><path d="M10 2.5V5h2.5M6 8h4M6 10.5h4" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',Jh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M8 1.8v1.6M8 12.6v1.6M1.8 8h1.6M12.6 8h1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M12.4 3.6l-1.1 1.1M4.7 11.3l-1.1 1.1" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square"/></svg>',kr='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 13l.5-2.7L10.8 3l2.2 2.2-7.3 7.3L3 13ZM9.8 4l2.2 2.2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/></svg>',Fh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 2.2l1.8 3.7 4.1.6-3 2.9.7 4.1L8 11.6l-3.6 1.9.7-4.1-3-2.9 4.1-.6Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="miter"/></svg>',Zh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 2.2l1.8 3.7 4.1.6-3 2.9.7 4.1L8 11.6l-3.6 1.9.7-4.1-3-2.9 4.1-.6Z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="miter"/></svg>',Yh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 13V3M4 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" stroke-linejoin="miter"/></svg>',Tx='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>',Dk=3,P1=54,yk=8,Jk=8,Qh=0.035,dh=0.2,jh=650,sh=document.querySelector("#root"),I0=R1(),Qc=!1,hp=null,E=null,L=null,_o="",sp=null,W1=null,I1=!1,On="",Zx=!0,C0=!1,eo="",qh=5,gn="bp-sidebar-open",An="bp-rail-dismissed",dc=new Set,Fk="",nr="",Ep=null,Vr=null,bb=!1,Px=null,Cb=!1,ar=null,Sb=null,H1=!1,jc="",sc="",qc=null,w=new Set,mc=null,Bc=null,Zk=0,Lr=15000,gp=null,hr=0,Tp=null,zp=null,Kr=0,H0=[],to=!1,qp=0,mp=0,ko=1,V0=new Map,$p=new Map,Xo=null,xp=null,Yb=!1,Pp=[],C_=null,vc="",tc=new Map,Un=0,vb=[],Yk="",V1=!1,wn=0,Vp=[],Qk="",zc=new Map,L1=!1,Tr="",Sn=null,Pb=[],lc="",K1=!1,Ob=new Map,Oo=null,xb=!1,D1=!1,Fp=null,dk="",s=null,Wp=!1,y1=!1,Ap=null,jk="",$_=1500,En=15000,nb=null,Pc=$_,ab=null,Wc=$_,X_=!1,Xb="",Yx=null,Uo=null,ix=null,fp=!1,$b=null,tb=null,c0=null,ec="",J1=!1,Ic=null,Do=null,Go=null,Ox=null,sk=0,$0,wx,Hc,ir,ob,Vc,Wx,Ix,Qb,lb,Lc,Zb,X0,cb,G0,Kc,rb,Or,o_,Hx,Lp,gr,Rp,pb,Kp,db,Ar,Dp,Gp,Eb,Nb,fb,eb,yp,Ur,wr,ub,Xp,j0,ip,Dc,p_,L0,Sr,b_,Sx,Er,Vx,Lx,x_,So,so,c_,jo,F1,__,Z1,Eo,Cp,Qx="",K0,r_,f_,_0,Rr,Ex,_p,Rb,hb,k_,n_,jb,o0,Np,sb,Gr,D0,a_,Lo,Cr,Zp,Yp,Ip,r0,cp,kp,Kx,Qp,Po,Tb,kb,lo,Y1,Rx,Dx,Gx,yc,Cx,h_,T_,qo,yx,qb,rp,_b,zo,dp,Ao,fo,Vo,p0,$r,dx,Jp,N0,y0,i_,$x,b0,Qo,mb,Xx,J0,Q1,O_,u0,x0,yo,M0,F0,Nx,Xr,Z0,Y0,ux,mo,np,Mo,ap,Op,g_,jx,z0,Q0,Zo,ep,Mx,Bo,Ko,Fo,Gb,sx,P0;function a(o,p){let b=document.createElement("div");if(o)b.className=o;if(p!==void 0)b.textContent=p;return b}function $(o,p){let b=document.createElement("span");if(o)b.className=o;if(p!==void 0)b.textContent=p;return b}function N(o,p){let b=document.createElement("button");return b.type="button",b.className=p,b.textContent=o,b}function Sp(o,p,b){let c=N("",b);c.innerHTML=`<span class="bp-ic" aria-hidden="true">${o}</span><span class="bp-btn-label"></span>`;let x=c.querySelector(".bp-btn-label");if(x)x.textContent=p;return c}function Dr(o,p){let b=o.querySelector(".bp-btn-label");if(b)b.textContent=p;else o.textContent=p}function ro(o,p){let b=document.createElement("label");b.className="bp-field";let c=document.createElement("span");return c.textContent=o,b.append(c,p),b}function mh(){rT(),I0.onDirectory((o)=>{hp=o}),I0.onReady((o)=>{G1(o,document.documentElement);let p=o.surface==="page";if(document.documentElement.classList.toggle("bp-surface-panel",!p),o.directory!==void 0)hp=o.directory;if(Qc)return;if(Qc=!0,Bh(),k2(),lx(),v0(),Vb(),I_(),!p)I0.setHeight(Mh).catch(()=>{return});e(),window.setInterval(()=>{e()},$h),window.setInterval(()=>{s2()},Xh)})}async function V(o,p,b){let c=await I0.serviceRequest({method:o,path:p,body:b===void 0?void 0:JSON.stringify(b)}),x=null;if(c.body)try{x=JSON.parse(c.body)}catch{x=null}return{status:c.status,json:x}}function Q(o){if(o&&typeof o==="object"){let p=o,b=typeof p.code==="string"?p.code:"",c=typeof p.message==="string"?p.message:"";if(b&&c)return`${b}（${c}）`;if(b)return b;if(c)return c}return String(o)}function y(o,p){if(o&&typeof o.error==="string"&&o.error)return o.detail?`${o.error}：${o.detail}`:o.error;return`HTTP ${p}`}function Bh(){let o=document.createElement("style");o.textContent=Ik,document.head.append(o),$0=a("bp-root");let p=a("bp-top bp-float-top");G0=N("","bp-logo"),G0.innerHTML='<span class="bp-logo-b">B</span>',G0.title="展开 / 收起项目侧栏",G0.setAttribute("aria-label","展开或收起项目侧栏"),Kc=Sp(Vh,"项目列表","bp-float-btn bp-project-toggle"),Kc.title="展开 / 收起项目侧栏";let b=a("bp-actions");Vc=Sp(fr,"新建独立节点","bp-btn bp-btn-primary bp-tool"),Vc.title="新建独立节点",Mx=Sp(yh,"项目 brief","bp-btn bp-tool"),Mx.title="编辑项目的目标、成果和规则（写入 .blueprint/项目记忆.md，节点开场会自动带上）",Mx.setAttribute("aria-label","项目 brief"),Wx=Sp(Ir,"全部启动","bp-btn bp-tool"),Wx.title="启动当前可见的全部节点",Ix=Sp(Hr,"全部停止","bp-btn bp-tool"),Ix.title="停止当前可见的全部节点",Qb=Sp(Lh,"横排","bp-btn bp-tool"),Qb.title="清除手动拖动的位置，恢复自动树形横排布局",Qb.setAttribute("aria-label","自动横排布局"),lb=Sp(Yc,"回收站 (0)","bp-btn bp-tool"),lb.title="打开回收站",x0=Sp(Dh,"方案 (0)","bp-btn bp-tool"),x0.title="打开待确认方案（提案节点提出的新建 / 修改 / 删除）",b0=Sp(Kh,"收件箱 (0)","bp-btn bp-tool"),b0.title="打开收件箱（待处理的权限/表单与节点收件）",ux=Sp(Jh,"设置","bp-btn bp-tool"),ux.title="默认节点类型、默认模型与 prompt 模板",ux.setAttribute("aria-label","设置"),wx=$("bp-live"),wx.dataset.live="false",Hc=$("bp-dot"),Hc.dataset.status="idle",ir=$("bp-live-count","0"),wx.append(Hc,$("bp-live-label","LIVE"),ir),b.append(Vc,Wx,Ix,Qb,x0,lb,b0,Mx,ux,wx),p.append(G0,Kc,b),ob=a("bp-banner"),ob.hidden=!0;let c=a("bp-body");try{if(localStorage.getItem(gn)==="0")Zx=!1}catch{}$0.classList.toggle("bp-sidebar-collapsed",!Zx),Lc=a("bp-sidebar");let x=a("bp-sidebar-head");x.append($("bp-sidebar-title","项目"));let _=Ro("bp-icon-btn bp-sidebar-close",Tx,"收起项目侧栏","收起项目侧栏");_.addEventListener("click",()=>A_(!1)),x.append(_);let r=a("bp-sidebar-section");r.append(a("bp-sidebar-section-title","最近")),Zb=a("bp-sidebar-list"),cb=N("","bp-sidebar-more"),cb.hidden=!0,r.append(Zb,cb);let f=a("bp-sidebar-section bp-sidebar-templates-section");f.append(a("bp-sidebar-section-title","模板")),X0=a("bp-sidebar-list"),f.append(X0),Lc.append(x,r,f),ip=document.createElement("aside"),ip.className="bp-detail",ip.hidden=!0;let T=a("bp-detail-head"),k=a("bp-detail-titlerow");p_=$("bp-detail-num","N?"),L0=document.createElement("h2"),L0.className="bp-detail-title",f_=Ro("bp-icon-btn bp-detail-edit-btn",kr,"编辑节点名称与任务描述","编辑节点"),Rr=Ro("bp-icon-btn bp-detail-close",Tx,"关闭详情","关闭详情"),k.append(p_,L0,f_,Rr);let h=a("bp-detail-statusrow");Dc=$("bp-dot"),Dc.dataset.status="idle",Sr=a("bp-detail-status"),Xr=a("bp-detail-meta"),h.append(Dc,Sr,Xr),Z0=a("bp-detail-desc"),Z0.hidden=!0,Y0=a("bp-detail-lastnote"),Y0.hidden=!0,b_=a("bp-detail-project"),Sx=a("bp-detail-error"),Sx.hidden=!0,Er=a("bp-detail-error-text"),Vx=N("重试","bp-btn bp-btn-primary bp-sm"),Vx.title="清除失败状态并重新发送节点任务",Sx.append(Er,Vx),Lx=a("bp-detail-prompt");let O=a("bp-detail-model");x_=a("bp-detail-model-text","当前模型：默认模型");let A=a("bp-detail-model-row");So=document.createElement("select"),So.className="bp-input bp-model-select",So.setAttribute("aria-label","切换节点模型"),so=document.createElement("select"),so.className="bp-input bp-variant-select",so.setAttribute("aria-label","切换思考强度"),A.append(So,so),O.append(x_,A);let g=a("bp-detail-model bp-detail-agent");c_=a("bp-detail-model-text",`当前类型：${Co}`);let X=a("bp-detail-model-row");jo=document.createElement("select"),jo.className="bp-input bp-model-select",jo.setAttribute("aria-label","切换节点类型（OpenCode agent）"),X.append(jo),g.append(c_,X),F1=a("bp-detail-model bp-detail-parent"),__=a("bp-detail-model-text","接在谁后面：无（独立节点）"),Z1=a("bp-detail-model-row"),Eo=document.createElement("select"),Eo.className="bp-input bp-model-select",Eo.setAttribute("aria-label","父节点（接在谁后面）"),Z1.append(Eo),Cp=a("bp-detail-edit-error"),Cp.hidden=!0,F1.append(__,Z1,Cp),Eo.addEventListener("change",()=>{I2()});let C=a("bp-detail-actions");K0=N("运行","bp-btn bp-btn-primary bp-sm"),r_=N("停止","bp-btn bp-sm"),_0=N("删除节点","bp-btn bp-btn-danger bp-sm"),C.append(K0,r_,_0),Ex=a("bp-detail-edit"),Ex.hidden=!0,_p=document.createElement("input"),_p.type="text",_p.className="bp-input",_p.maxLength=120,_p.autocomplete="off",_p.setAttribute("aria-label","节点名称"),Rb=document.createElement("textarea"),Rb.className="bp-textarea",Rb.rows=3,Rb.setAttribute("aria-label","任务描述"),hb=a("bp-detail-edit-error"),hb.hidden=!0;let z=a("bp-detail-actions");k_=N("保存","bp-btn bp-btn-primary bp-sm"),n_=N("取消","bp-btn bp-sm"),z.append(k_,n_),Ex.append(ro("名称",_p),ro("任务描述",Rb),hb,z),jb=a("bp-delete-confirm"),jb.hidden=!0;let K=document.createElement("label");K.className="bp-check",o0=document.createElement("input"),o0.type="checkbox",K.append(o0,$("","同时删除 OpenCode 会话")),jb.append(K,a("bp-delete-confirm-hint","节点会进入回收站，可在回收站恢复。"));let m=document.createElement("details");m.className="bp-detail-info";let J=document.createElement("summary");J.textContent="节点信息（任务描述 / 模型 / 类型 / 父节点）",m.append(J,Lx,O,g,F1),T.append(k,h,Z0,Y0,b_,C,Sx,Ex,jb,m),sb=a("bp-detail-receipts bp-receipts-section"),sb.hidden=!0,Gr=a("bp-inbox-section-title","待它回话 / 待处理"),D0=a("bp-detail-receipts-error"),D0.hidden=!0,a_=a("bp-receipts-list"),sb.append(Gr,D0,a_),Np=a("bp-pending"),Np.hidden=!0,cp=a("bp-messages"),Lo=a("bp-liveout"),Lo.hidden=!0;let F=a("bp-liveout-head");Cr=$("bp-liveout-title","实时输出"),F.append(Cr),Zp=a("bp-liveout-tools"),Zp.hidden=!0,Ip=document.createElement("details"),Ip.className="bp-liveout-reason",Ip.hidden=!0;let d=document.createElement("summary");d.textContent="思考过程",r0=a("bp-liveout-reason-body"),Ip.append(d,r0),Yp=a("bp-liveout-text"),Lo.append(F,Zp,Ip,Yp);let ao=a("bp-composer");kp=document.createElement("textarea"),kp.className="bp-textarea",kp.rows=2,kp.placeholder="给这个节点发消息…（Ctrl+Enter 发送）",kp.setAttribute("aria-label","发送给节点的消息"),Kx=Sp(Yh,"发送","bp-btn bp-btn-primary bp-send"),Kx.title="发送（Ctrl+Enter）",ao.append(kp,Kx),ip.append(T,sb,Np,cp,Lo,ao),Qp=a("bp-canvas-wrap"),Po=a("bp-canvas"),Tb=a("bp-canvas-inner"),kb=document.createElementNS("http://www.w3.org/2000/svg","svg"),kb.setAttribute("class","bp-edges"),kb.style.display="none",lo=a("bp-nodes"),Tb.append(kb,lo),Po.append(Tb),rb=a("bp-rail"),rb.hidden=!0;let $o=a("bp-rail-head");Or=$("bp-rail-title","待你 0"),o_=$("bp-rail-title bp-rail-confirm","待确认 0"),$o.append(Or,o_),Hx=a("bp-rail-list"),rb.append($o,Hx),Y1=a("bp-zoom"),Gx=N("+","bp-zoom-btn"),Gx.title="放大",Gx.setAttribute("aria-label","放大画布"),Dx=$("bp-zoom-label","100%"),Dx.title="双击适应画布",Rx=N("−","bp-zoom-btn"),Rx.title="缩小",Rx.setAttribute("aria-label","缩小画布"),yc=N("适应","bp-zoom-btn bp-zoom-fit"),yc.title="缩放到能看全所有节点（已能看全时重置 100%）",Y1.append(Gx,Dx,Rx,yc),Cx=a("bp-empty"),Cx.hidden=!0;let ho=a("bp-empty-card"),oo=N("新建独立节点","bp-btn bp-btn-primary");h_=a("bp-empty-title","画布还是空的"),T_=a("bp-empty-sub","新建一个节点，把一句话交给一个 agent，让它开始工作。"),ho.append(h_,T_,oo),Cx.append(ho),Qp.append(Po,p,rb,Y1,Cx),c.append(Lc,ip,Qp),qo=a("bp-modal-backdrop"),qo.hidden=!0;let wo=a("bp-modal");wo.setAttribute("role","dialog"),wo.setAttribute("aria-modal","true"),yx=a("bp-modal-title","新建节点"),yx.id="bp-modal-title",qb=a("bp-modal-parent-hint"),qb.hidden=!0,rp=document.createElement("input"),rp.type="text",rp.className="bp-input",rp.placeholder="例如：调研登录流程",rp.maxLength=120,rp.autocomplete="off",_b=document.createElement("textarea"),_b.className="bp-textarea",_b.rows=4,_b.placeholder="节点启动时会把这个任务描述发给 agent…",zo=document.createElement("select"),zo.className="bp-input",zo.setAttribute("aria-label","项目目录"),zo.title="节点所属的项目目录（OpenCode 会话将在此目录打开）",ep=document.createElement("textarea"),ep.className="bp-textarea bp-new-brief",ep.rows=2,ep.maxLength=Hk,ep.placeholder="可选：项目的目标、要交付的成果和规则。仅当所选目录还没有项目记忆时写入，已有内容不会被覆盖。",ep.setAttribute("aria-label","项目目标 / 规则（brief，可选）"),dp=document.createElement("select"),dp.className="bp-input",Zo=document.createElement("select"),Zo.className="bp-input",Zo.setAttribute("aria-label","prompt 模板"),Ao=document.createElement("select"),Ao.className="bp-input",Ao.setAttribute("aria-label","节点类型（OpenCode agent）"),fo=document.createElement("select"),fo.className="bp-input",fo.setAttribute("aria-label","模型"),Vo=document.createElement("select"),Vo.className="bp-input",Vo.setAttribute("aria-label","思考强度"),Vo.disabled=!0,p0=a("bp-modal-error"),p0.hidden=!0;let Z=a("bp-modal-actions");$r=N("取消","bp-btn"),dx=N("创建","bp-btn bp-btn-primary"),Z.append($r,dx),wo.append(yx,qb,ro("名称",rp),ro("模板",Zo),ro("任务描述",_b),ro("项目目录",zo),ro("项目目标 / 规则（brief，可选）",ep),ro("父节点",dp),ro("节点类型",Ao),ro("模型",fo),ro("思考强度",Vo),p0,Z),qo.append(wo),Jp=a("bp-modal-backdrop"),Jp.hidden=!0;let j=a("bp-modal bp-trash-modal");j.setAttribute("role","dialog"),j.setAttribute("aria-modal","true");let R=a("bp-trash-head");R.append(a("bp-modal-title","回收站")),$x=N("×","bp-icon-btn"),$x.title="关闭回收站",$x.setAttribute("aria-label","关闭回收站"),R.append($x),N0=a("bp-trash-list");let G=a("bp-trash-foot"),No=a("bp-trash-foot-row"),pp=document.createElement("label");pp.className="bp-check",y0=document.createElement("input"),y0.type="checkbox",pp.append(y0,$("","同时删除 OpenCode 会话")),i_=N("清空回收站","bp-btn bp-btn-danger bp-sm"),No.append(pp,i_),G.append(No,a("bp-delete-confirm-hint","「彻底删除」和「清空回收站」会遵循这个勾选项；「恢复」不受影响。")),j.append(R,N0,G),Jp.append(j),Qo=a("bp-modal-backdrop"),Qo.hidden=!0;let go=a("bp-modal bp-inbox-modal");go.setAttribute("role","dialog"),go.setAttribute("aria-modal","true");let Lb=a("bp-inbox-head");Lb.append(a("bp-modal-title","收件箱")),Xx=N("×","bp-icon-btn"),Xx.title="关闭收件箱",Xx.setAttribute("aria-label","关闭收件箱"),Lb.append(Xx),J0=a("bp-modal-error"),J0.hidden=!0,mb=a("bp-inbox-list"),Q1=a("bp-receipts-section"),O_=a("bp-inbox-section-title","节点收件（0）"),u0=a("bp-receipts-list"),Q1.append(O_,u0),go.append(Lb,J0,mb,Q1),Qo.append(go),yo=a("bp-modal-backdrop"),yo.hidden=!0;let bp=a("bp-modal bp-proposals-modal");bp.setAttribute("role","dialog"),bp.setAttribute("aria-modal","true");let no=a("bp-inbox-head");no.append(a("bp-modal-title","待确认方案")),Nx=N("×","bp-icon-btn"),Nx.title="关闭待确认方案",Nx.setAttribute("aria-label","关闭待确认方案"),no.append(Nx),F0=a("bp-modal-error"),F0.hidden=!0,M0=a("bp-proposals-list"),bp.append(no,F0,M0),yo.append(bp),mo=a("bp-modal-backdrop"),mo.hidden=!0;let up=a("bp-modal bp-settings-modal");up.setAttribute("role","dialog"),up.setAttribute("aria-modal","true");let q=a("bp-trash-head");q.append(a("bp-modal-title","设置")),z0=N("×","bp-icon-btn"),z0.title="关闭设置",z0.setAttribute("aria-label","关闭设置"),q.append(z0),np=document.createElement("select"),np.className="bp-input",np.setAttribute("aria-label","默认节点类型（OpenCode agent）"),Mo=document.createElement("select"),Mo.className="bp-input bp-model-select",Mo.setAttribute("aria-label","默认模型"),ap=document.createElement("select"),ap.className="bp-input bp-variant-select",ap.setAttribute("aria-label","默认思考强度"),ap.disabled=!0;let gb=a("bp-detail-model-row");gb.append(Mo,ap);let D=a("bp-settings-templates"),po=a("bp-trash-head");po.append(a("bp-modal-title bp-settings-subtitle","Prompt 模板")),g_=N("+ 添加模板","bp-btn bp-sm"),po.append(g_),Op=a("bp-settings-template-list"),D.append(po,a("bp-delete-confirm-hint","新建节点时可选用模板，把内容填入「任务描述」后再修改。名称最多 80 字，最多 20 条。"),Op),Q0=a("bp-modal-error"),Q0.hidden=!0;let t=a("bp-modal-actions");jx=N("保存","bp-btn bp-btn-primary"),t.append(jx),up.append(q,ro("默认节点类型",np),ro("默认模型",gb),D,Q0,t),mo.append(up),Bo=a("bp-modal-backdrop"),Bo.hidden=!0;let Bp=a("bp-modal bp-brief-modal");Bp.setAttribute("role","dialog"),Bp.setAttribute("aria-modal","true");let Kb=a("bp-trash-head");Kb.append(a("bp-modal-title","项目 brief（项目记忆）")),P0=N("×","bp-icon-btn"),P0.title="关闭项目 brief",P0.setAttribute("aria-label","关闭项目 brief"),Kb.append(P0),Ko=document.createElement("select"),Ko.className="bp-input",Ko.setAttribute("aria-label","选择项目"),Fo=document.createElement("textarea"),Fo.className="bp-textarea bp-brief-textarea",Fo.rows=10,Fo.maxLength=Hk,Fo.placeholder=`写这个项目的目标、要交付的成果、必须遵守的规则…
每个节点第一次启动的【开场】会自动带上这份内容。`,Fo.setAttribute("aria-label","项目 brief 内容"),Gb=a("bp-brief-status"),Gb.hidden=!0;let t0=a("bp-modal-actions");sx=N("保存","bp-btn bp-btn-primary"),t0.append(sx),Bp.append(Kb,ro("项目",Ko),a("bp-delete-confirm-hint","每个节点第一次启动的【开场】会自动带上这份目标、成果和规则；内容保存在所选目录的 .blueprint/项目记忆.md。"),ro("项目 brief 内容",Fo),Gb,t0),Bo.append(Bp),Lp=a("bp-modal-backdrop"),Lp.hidden=!0;let Ab=a("bp-modal bp-project-modal");Ab.setAttribute("role","dialog"),Ab.setAttribute("aria-modal","true");let l0=a("bp-trash-head");gr=a("bp-modal-title","编辑项目"),Ar=Ro("bp-icon-btn",Tx,"关闭","关闭编辑项目"),l0.append(gr,Ar),Rp=document.createElement("input"),Rp.type="text",Rp.className="bp-input",Rp.maxLength=80,Rp.autocomplete="off",Rp.placeholder="显示名称（留空则用目录名）",pb=document.createElement("textarea"),pb.className="bp-textarea",pb.rows=3,pb.maxLength=200,pb.placeholder="项目简介 / 备注（可选，最多 200 字）",Kp=a("bp-modal-error"),Kp.hidden=!0;let e0=a("bp-modal-actions");db=N("保存","bp-btn bp-btn-primary"),e0.append(db),Ab.append(l0,ro("显示名称",Rp),ro("描述",pb),Kp,e0),Lp.append(Ab),Dp=a("bp-modal-backdrop"),Dp.hidden=!0;let vp=a("bp-modal bp-template-modal");vp.setAttribute("role","dialog"),vp.setAttribute("aria-modal","true");let Ub=a("bp-trash-head");Ub.append(a("bp-modal-title","新建模板")),eb=Ro("bp-icon-btn",Tx,"关闭","关闭新建模板"),Ub.append(eb),Gp=document.createElement("input"),Gp.type="text",Gp.className="bp-input",Gp.maxLength=80,Gp.autocomplete="off",Gp.placeholder="模板名称",Eb=document.createElement("textarea"),Eb.className="bp-textarea",Eb.rows=5,Eb.placeholder="模板内容：新建节点选中后会原样填入「任务描述」，仍可修改",Nb=a("bp-modal-error"),Nb.hidden=!0;let ox=a("bp-modal-actions");fb=N("保存","bp-btn bp-btn-primary"),ox.append(fb),vp.append(Ub,ro("模板名称",Gp),ro("模板内容",Eb),Nb,ox),Dp.append(vp),yp=a("bp-modal-backdrop"),yp.hidden=!0;let Db=a("bp-modal bp-confirm-modal");Db.setAttribute("role","dialog"),Db.setAttribute("aria-modal","true");let px=a("bp-trash-head");Ur=a("bp-modal-title","确认"),j0=Ro("bp-icon-btn",Tx,"关闭","取消"),px.append(Ur,j0),wr=a("bp-confirm-text"),ub=a("bp-modal-error"),ub.hidden=!0;let h0=a("bp-modal-actions");Xp=N("确认","bp-btn bp-btn-danger"),h0.append(Xp),Db.append(px,wr,ub,h0),yp.append(Db),$0.append(ob,c,qo,Jp,Qo,yo,mo,Bo,Lp,Dp,yp),sh.replaceChildren($0),vh(oo),q0()}function vh(o){Vc.addEventListener("click",()=>Fc()),o.addEventListener("click",()=>Fc()),G0.addEventListener("click",()=>A_(!Zx)),Kc.addEventListener("click",()=>A_(!Zx)),cb.addEventListener("click",()=>{C0=!C0,eo="",wp()}),Wx.addEventListener("click",()=>void pn("start-all")),Ix.addEventListener("click",()=>void pn("stop-all")),Qb.addEventListener("click",()=>void B2()),Ar.addEventListener("click",gx),db.addEventListener("click",()=>void d1()),Lp.addEventListener("mousedown",(p)=>{if(p.target===Lp&&!w.has("project-meta"))gx()}),Rp.addEventListener("keydown",(p)=>{if(p.key==="Enter")p.preventDefault(),d1();else if(p.key==="Escape")p.preventDefault(),gx()}),pb.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),d1();else if(p.key==="Escape")p.preventDefault(),gx()}),eb.addEventListener("click",Ax),Dp.addEventListener("mousedown",(p)=>{if(p.target===Dp&&!bb)Ax()}),fb.addEventListener("click",()=>void j1()),Gp.addEventListener("keydown",(p)=>{if(p.key==="Enter")p.preventDefault(),j1();else if(p.key==="Escape")p.preventDefault(),Ax()}),Eb.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),j1();else if(p.key==="Escape")p.preventDefault(),Ax()}),j0.addEventListener("click",s1),yp.addEventListener("mousedown",(p)=>{if(p.target===yp&&!Cb)s1()}),Xp.addEventListener("click",()=>void _2()),Rr.addEventListener("click",()=>qx()),K0.addEventListener("click",()=>{if(L)Ux(L,"run")}),Vx.addEventListener("click",()=>{if(L)Ux(L,"run")}),r_.addEventListener("click",()=>{if(L)Ux(L,"stop")}),f_.addEventListener("click",l2),k_.addEventListener("click",()=>void t1()),n_.addEventListener("click",v1),_p.addEventListener("keydown",(p)=>{if(p.key==="Enter")p.preventDefault(),t1();else if(p.key==="Escape")p.preventDefault(),v1()}),Rb.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),t1();else if(p.key==="Escape")p.preventDefault(),v1()}),_0.addEventListener("click",t2),o0.addEventListener("change",()=>v2()),lb.addEventListener("click",oT),$x.addEventListener("click",l1),i_.addEventListener("click",()=>void cT()),Jp.addEventListener("mousedown",(p)=>{if(p.target===Jp)l1()}),b0.addEventListener("click",zr),Xx.addEventListener("click",e1),Qo.addEventListener("mousedown",(p)=>{if(p.target===Qo)e1()}),x0.addEventListener("click",xn),Nx.addEventListener("click",pr),yo.addEventListener("mousedown",(p)=>{if(p.target===yo)pr()}),Kx.addEventListener("click",()=>void bn()),kp.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),bn()}),lo.addEventListener("click",(p)=>{if(Yb){Yb=!1,p.stopPropagation();return}let b=p.target;if(!b)return;if(b.closest("[data-proposal-id]")&&!b.closest("[data-node-id]")){xn();return}let _=b.closest("[data-node-id]")?.dataset.nodeId;if(!_)return;let r=b.closest("[data-action]");if(r){let f=r.dataset.action,T=E?.nodes.find((k)=>k.id===_);if(f==="run")Ux(_,"run");else if(f==="stop")Ux(_,"stop");else if(f==="flag")H2(_);else if(f==="delete")pa(_,!1);else if(f==="switch-agent")yn(_,r);else if(f==="versions")Z2(_);else if(f==="add-child")Fc({parentId:_,directory:T?.directory??null});return}E_(_)}),lo.addEventListener("keydown",(p)=>{if(p.key!=="Enter"&&p.key!==" ")return;let b=p.target;if(!b||b.closest("[data-action]"))return;let x=b.closest("[data-node-id]")?.dataset.nodeId;if(!x)return;p.preventDefault(),E_(x)}),Po.addEventListener("click",(p)=>{if(Yb){Yb=!1;return}if(p.target===Po||p.target===Tb||p.target===lo)qx()}),n2(),Rx.addEventListener("click",()=>{let p=Po.getBoundingClientRect();q1(ko-Vk,p.width/2,p.height/2)}),Gx.addEventListener("click",()=>{let p=Po.getBoundingClientRect();q1(ko+Vk,p.width/2,p.height/2)}),yc.addEventListener("click",()=>U_()),Dx.addEventListener("dblclick",()=>U_()),window.addEventListener("resize",()=>ca()),Po.addEventListener("wheel",(p)=>{p.preventDefault();let b=Po.getBoundingClientRect();q1(ko*(p.deltaY>0?0.9:1.1),p.clientX-b.left,p.clientY-b.top)},{passive:!1}),So.addEventListener("change",()=>{Wn(""),vk()}),so.addEventListener("change",()=>void vk()),jo.addEventListener("change",()=>void u2()),fo.addEventListener("change",()=>{f0={key:fo.value,variant:""},Pn("")}),Vo.addEventListener("change",()=>{f0={key:fo.value,variant:Vo.value}}),Ao.addEventListener("change",()=>{mx=Ao.value}),Zo.addEventListener("change",Pr),$r.addEventListener("click",Zc),dx.addEventListener("click",()=>void _r()),qo.addEventListener("mousedown",(p)=>{if(p.target===qo)Zc()}),ux.addEventListener("click",()=>void wa()),z0.addEventListener("click",br),jx.addEventListener("click",()=>void XT()),g_.addEventListener("click",GT),Mo.addEventListener("change",()=>Oa()),mo.addEventListener("mousedown",(p)=>{if(p.target===mo)br()}),Mx.addEventListener("click",()=>void MT()),P0.addEventListener("click",xr),sx.addEventListener("click",()=>void PT()),Ko.addEventListener("change",()=>void zT(Ko.value)),Fo.addEventListener("input",()=>{Yx=Fo.value,Hp(null)}),Bo.addEventListener("mousedown",(p)=>{if(p.target===Bo)xr()}),rp.addEventListener("keydown",(p)=>{if(p.key==="Enter")p.preventDefault(),_r()}),_b.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),_r()}),document.addEventListener("keydown",(p)=>{if(p.key==="Escape"&&!qo.hidden)p.preventDefault(),Zc();else if(p.key==="Escape"&&!Jp.hidden)p.preventDefault(),l1();else if(p.key==="Escape"&&!Qo.hidden)p.preventDefault(),e1();else if(p.key==="Escape"&&!yo.hidden)p.preventDefault(),pr();else if(p.key==="Escape"&&!mo.hidden)p.preventDefault(),br();else if(p.key==="Escape"&&!Bo.hidden)p.preventDefault(),xr();else if(p.key==="Escape"&&!Lp.hidden){if(p.preventDefault(),!w.has("project-meta"))gx()}else if(p.key==="Escape"&&!Dp.hidden){if(p.preventDefault(),!bb)Ax()}else if(p.key==="Escape"&&!yp.hidden){if(p.preventDefault(),!Cb)s1()}})}function Nr(){let o=mc??Bc?.text??null,p=mc?"error":Bc?.kind??"error";if(!o){ob.hidden=!0,ob.textContent="",delete ob.dataset.kind;return}ob.hidden=!1,ob.textContent=o,ob.dataset.kind=p}function Jx(o){if(mc===o)return;mc=o,Nr()}function M(o,p="error",b=6000){Bc={text:o,kind:p},Nr(),window.clearTimeout(Zk),Zk=window.setTimeout(()=>{Bc=null,Nr()},b)}async function e(){if(!Qc||H1)return;H1=!0;try{let o;try{o=await V("GET","/state")}catch(p){Jx(`服务不可用：${Q(p)}`);return}if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.nodes))Jx(null),Wo({nodes:o.json.nodes,liveCount:typeof o.json.liveCount==="number"?o.json.liveCount:0,...typeof o.json.trashCount==="number"?{trashCount:o.json.trashCount}:{},...typeof o.json.inboxCount==="number"?{inboxCount:o.json.inboxCount}:{},...typeof o.json.receiptCount==="number"?{receiptCount:o.json.receiptCount}:{}});else{let p=o.json??{};if(Jx(`读取状态失败：${y(p,o.status)}`),Array.isArray(p.nodes))Wo({nodes:p.nodes,liveCount:typeof p.liveCount==="number"?p.liveCount:0,...typeof(o.json??{}).trashCount==="number"?{trashCount:o.json.trashCount}:{},...typeof(o.json??{}).inboxCount==="number"?{inboxCount:o.json.inboxCount}:{},...typeof(o.json??{}).receiptCount==="number"?{receiptCount:o.json.receiptCount}:{}})}if(L){await M_(L);let p=E?.nodes.find((b)=>b.id===L);if(p&&(p.pendingCount??0)>0)await jn(L);else Y2();await na()}xa(),P_(),Vb(!0)}finally{H1=!1}}function Wo(o){if(E=o,ir.textContent=String(o.liveCount),wx.dataset.live=o.liveCount>0?"true":"false",Hc.dataset.status=o.liveCount>0?"running":"idle",typeof o.trashCount==="number")Kr=o.trashCount,ba();if(typeof o.inboxCount==="number")Un=o.inboxCount;if(typeof o.receiptCount==="number")wn=o.receiptCount;_T(),wp();let p=tx();if(Do&&!p.some((c)=>c.id===Do.nodeId))Mb();if(Go&&!p.some((c)=>c.id===Go.nodeId))G_(!0);if(L&&!o.nodes.some((c)=>c.id===L))qx();else if(L&&!p.some((c)=>c.id===L))qx();let b=p.length>0;if(Cx.hidden=b,lo.hidden=!b,kb.style.display=b?"":"none",_o)h_.textContent="该项目暂无节点",T_.textContent="当前项目过滤后没有节点；切换到「全部项目」查看全部，或把新节点建到该项目。";else h_.textContent="画布还是空的",T_.textContent="新建一个节点，把一句话交给一个 agent，让它开始工作。";Fr(p),op(),v(),pc()}function tx(){let o=E?.nodes??[];if(!_o)return o;return o.filter((p)=>(p.directory??jp)===_o)}function A_(o){if(Zx=o,$0)$0.classList.toggle("bp-sidebar-collapsed",!o);try{localStorage.setItem(gn,o?"1":"0")}catch{}eo="",wp()}function Rn(o){return(o.displayName||o.name||s0(o.directory)).trim()}function th(o){let p=(o.description??"").trim();if(p)return p;return o.directory}function lh(){let o=Array.isArray(sp)?[...sp]:[];if(hp&&!o.some((p)=>p.directory===hp))o.push({directory:hp,name:s0(hp),displayName:s0(hp),description:"",starred:!1,nodeCount:0});return o}function qk(o){if(_o=o,On="",eo="",E)Wo(E);else wp();if(o)V("PATCH","/projects",{directory:o,touch:!0}).then(()=>Vb(!0)).catch(()=>{return});if(typeof window.matchMedia==="function"&&window.matchMedia("(max-width: 760px)").matches)A_(!1)}function eh(o){let p=String(o??"").split(/\r?\n/).map((b)=>b.trim()).find(Boolean)??"";return p.length>48?`${p.slice(0,48)}…`:p||"（空模板）"}function wp(){if(!Zb||!Lc)return;let o=lh();if(_o&&!o.some((h)=>h.directory===_o))_o="";let p=Uo?.templates??[],b=(E?.nodes??[]).length,c=JSON.stringify([o,hp,_o,C0,p,b]);if(c===eo)return;eo=c,Zb.replaceChildren();let x=a("bp-sidebar-item bp-sidebar-all"+(_o===""?" is-active":"")),_=N("","bp-sidebar-item-main");_.append($("bp-sidebar-item-name","全部项目"));let r=(E?.nodes??[]).length;_.append($("bp-sidebar-item-sub",`${r} 个节点`)),_.addEventListener("click",()=>qk("")),x.append(_);let f=qh,T=C0?o:o.slice(0,f);if(o.length>0)Zb.append(x);else Zb.append(x);for(let h of T){let O=Rn(h),A=a("bp-sidebar-item"+(_o===h.directory?" is-active":""));A.title=h.directory;let g=N("","bp-sidebar-item-main"),X=$("bp-sidebar-item-name",O),C=$("bp-sidebar-item-sub",`${th(h)}${h.nodeCount>0?` · ${h.nodeCount}`:""}`);g.append(X,C),g.addEventListener("click",()=>qk(h.directory));let z=a("bp-sidebar-item-ops"),K=Ro("bp-side-op",kr,`编辑项目「${O}」`,`编辑项目 ${O}`);K.addEventListener("click",(d)=>{d.stopPropagation(),o2(h)});let m=h.starred===!0,J=Ro("bp-side-op bp-side-star"+(m?" is-on":""),m?Zh:Fh,m?`取消星标「${O}」`:`给「${O}」加星标`,m?"取消星标":"设为星标");J.setAttribute("aria-pressed",m?"true":"false"),J.addEventListener("click",(d)=>{d.stopPropagation(),p2(h)});let F=Ro("bp-side-op bp-side-op-danger",Yc,`删除项目「${O}」`,`删除项目 ${O}`);F.addEventListener("click",(d)=>{d.stopPropagation(),b2(h)}),z.append(K,J,F),A.append(g,z),Zb.append(A)}if(o.length>f)cb.hidden=!1,cb.textContent=C0?"收起":`还有 ${o.length-f} 个`,cb.title=C0?"收起项目列表":`展开其余 ${o.length-f} 个项目`;else cb.hidden=!0,cb.textContent="";X0.replaceChildren();let k=N("","bp-template-card bp-template-add");if(k.innerHTML='<span class="bp-template-add-plus">＋</span><span>新建模板</span>',k.title="新建一个 prompt 模板（保存在设置里）",k.addEventListener("click",x2),X0.append(k),p.length===0)X0.append(a("bp-sidebar-empty","还没有模板"));else p.forEach((h,O)=>{let A=a("bp-template-card"),g=N("","bp-template-card-main");g.append($("bp-template-card-name",h.name),$("bp-template-card-sub",eh(h.prompt))),g.title=`${h.name}
— 点击用这个模板新建独立节点`,g.addEventListener("click",()=>{Fc({directory:_o||null,templateIndex:O})});let X=a("bp-sidebar-item-ops"),C=Ro("bp-side-op",kr,`编辑模板「${h.name}」（打开设置）`,`编辑模板 ${h.name}`);C.addEventListener("click",(K)=>{K.stopPropagation(),wa()});let z=Ro("bp-side-op bp-side-op-danger",Yc,`删除模板「${h.name}」`,`删除模板 ${h.name}`);z.addEventListener("click",(K)=>{K.stopPropagation(),c2(O,h.name)}),X.append(C,z),A.append(g,X),X0.append(A)})}function o2(o){nr=o.directory,Ep=null,gr.textContent=`编辑项目 · ${o.name}`,Rp.value=o.displayName&&o.displayName!==o.name?o.displayName:o.displayName||o.name,pb.value=o.description??"",Kp.hidden=!0,Kp.textContent="",Lp.hidden=!1,window.setTimeout(()=>Rp.focus(),0)}function gx(){if(w.has("project-meta"))return;Lp.hidden=!0,Ep=null,Kp.hidden=!0}async function d1(){if(w.has("project-meta")||!nr)return;let o=Rp.value.trim(),p=pb.value.trim();if(o.length>80)Ep="显示名称不能超过 80 字";else if(p.length>200)Ep="描述不能超过 200 字";else Ep=null;if(Ep){Kp.textContent=Ep,Kp.hidden=!1;return}let b=nr;w.add("project-meta"),db.disabled=!0,db.textContent="保存中…";try{let c=await V("PATCH","/projects",{directory:b,displayName:o||null,description:p||null});if(c.status>=200&&c.status<300){w.delete("project-meta"),Lp.hidden=!0,await Vb(!0),eo="",wp(),M("项目信息已保存","ok",3000);return}Ep=`保存失败：${y(c.json??{},c.status)}`}catch(c){Ep=`保存失败：${Q(c)}`}finally{w.delete("project-meta"),db.disabled=!1,db.textContent="保存"}Kp.textContent=Ep??"",Kp.hidden=!Ep}async function p2(o){let p=o.starred!==!0;try{let b=await V("PATCH","/projects",{directory:o.directory,starred:p});if(b.status>=200&&b.status<300)await Vb(!0),eo="",wp();else M(`星标失败：${y(b.json??{},b.status)}`,"error")}catch(b){M(`星标失败：${Q(b)}`,"error")}}function b2(o){let p=Rn(o),b=o.directory;Gn({title:"删除项目",text:`删除项目「${p}」会把项目下 ${o.nodeCount} 个节点移入回收站，并同时删除该项目的 OpenCode 会话（节点会话与项目父会话）；不删除磁盘文件。回收站里的节点可恢复，但恢复后需要重新开始会话（会新建项目父会话与节点会话）。`,confirmLabel:"删除项目与会话",danger:!0,action:async()=>{let c=await V("DELETE","/projects",{directory:b});if(!(c.status>=200&&c.status<300))throw Error(y(c.json??{},c.status));if(_o===b)_o="";await Vb(!0),eo="",wp(),e(),M(`已移除 ${c.json?.removed??0} 个节点到回收站`,"ok",4000)}})}function x2(){Vr=null,bb=!1,Gp.value="",Eb.value="",Nb.hidden=!0,Nb.textContent="",fb.disabled=!1,fb.textContent="保存",eb.disabled=!1,Dp.hidden=!1,window.setTimeout(()=>Gp.focus(),0)}function Ax(){if(bb)return;Dp.hidden=!0,Vr=null}async function j1(){if(bb)return;let o=Gp.value.trim(),p=Eb.value.trim(),b=(c)=>{Vr=c,Nb.textContent=c,Nb.hidden=!1};if(!o)return b("模板名称不能为空");if(o.length>80)return b("模板名称不能超过 80 字");if(!p)return b("模板内容不能为空");bb=!0,fb.disabled=!0,eb.disabled=!0,Nb.hidden=!0;try{if(!Uo)await I_(!0);let c=Uo?.templates??[];if(c.length>=vx)return bb=!1,fb.disabled=!1,eb.disabled=!1,b(`模板最多 ${vx} 条`);let x=[...c.map((r)=>({...r})),{name:o,prompt:p}],_=await V("PATCH","/settings",{templates:x});if(_.status>=200&&_.status<300&&_.json?.settings&&typeof _.json.settings==="object"){Uo=W_(_.json.settings),bb=!1,Dp.hidden=!0,eo="",wp(),M("模板已保存","ok",3000);return}b(`保存失败：${y(_.json??{},_.status)}`)}catch(c){b(`保存失败：${Q(c)}`)}finally{bb=!1,fb.disabled=!1,fb.textContent="保存",eb.disabled=!1}}function c2(o,p){Gn({title:"删除模板",text:`确定删除模板「${p}」吗？删除后新建节点时将不再能选择这个模板。`,confirmLabel:"删除模板",danger:!0,action:async()=>{let c=(Uo?.templates??[]).filter((_,r)=>r!==o).map((_)=>({..._})),x=await V("PATCH","/settings",{templates:c});if(!(x.status>=200&&x.status<300&&x.json?.settings&&typeof x.json.settings==="object"))throw Error(y(x.json??{},x.status));Uo=W_(x.json.settings),eo="",wp(),M(`模板「${p}」已删除`,"ok",3000)}})}function Gn(o){Px=o.action,Cb=!1,ar=null,Ur.textContent=o.title,wr.textContent=o.text,Xp.textContent=o.confirmLabel??"确认",Xp.className=o.danger===!1?"bp-btn bp-btn-primary":"bp-btn bp-btn-danger",Xp.disabled=!1,j0.disabled=!1,ub.hidden=!0,ub.textContent="",yp.hidden=!1}function s1(){if(Cb)return;Px=null,yp.hidden=!0}async function _2(){if(Cb||!Px)return;let o=Px;Cb=!0,Xp.disabled=!0,j0.disabled=!0,ub.hidden=!0;let p=Xp.textContent??"确认";Xp.textContent="处理中…";try{await o(),Cb=!1,Px=null,yp.hidden=!0}catch(b){ar=b instanceof Error?b.message:String(b),ub.textContent=ar,ub.hidden=!1}finally{Cb=!1,Xp.disabled=!1,j0.disabled=!1,Xp.textContent=p}}function s0(o){let p=o.replace(/[\\/]+$/,"");if(!p)return o;let b=Math.max(p.lastIndexOf("\\"),p.lastIndexOf("/"));return(b>=0?p.slice(b+1):p)||p}function yr(o){let p=new Map(o.map((k)=>[k.id,k])),b=[...o].sort((k,h)=>k.createdAt-h.createdAt),c=new Map,x=(k,h)=>{let O=c.get(k.id);if(O!==void 0)return O;let A=0;if(k.parentId&&p.has(k.parentId)&&!h.has(k.id))h.add(k.id),A=1+x(p.get(k.parentId),h);return c.set(k.id,A),A},_=new Map,r=new Map,f=0,T=0;for(let k of b){let h=x(k,new Set),O=_.get(h)??0;_.set(h,O+1);let A=Yo+O*uh,g=Yo+h*an;r.set(k.id,{x:A,y:g,depth:h}),f=Math.max(f,A+zb),T=Math.max(T,g+a0)}return{placed:r,width:f?f+Yo:0,height:T?T+Yo:0}}function Cn(o,p){let b=V0.get(o.id);if(b)return b;let c=o.position;if(c&&Number.isFinite(c.x)&&Number.isFinite(c.y))return{x:c.x,y:c.y};let x=p.get(o.id);return x?{x:x.x,y:x.y}:{x:Yo,y:Yo}}function Jr(o){let p=/^[Nn]?(\d+)$/.exec(String(o??"").trim());if(!p)return null;let b=Number(p[1]);return Number.isInteger(b)&&b>0?b:null}function r2(o){let p=[],b=new Map;for(let c of Pb){if(_o&&(c.directory??jp)!==_o)continue;let x=(c.items??[]).filter((h)=>h.kind==="new");if(x.length===0)continue;let _=new Map(x.map((h)=>[h.key,h])),r=new Map,f=o.find((h)=>h.id===c.proposerNodeId),T=f?`${f.numberLabel??`N${f.number??0}`}「${f.title}」`:"提案节点",k=(h,O)=>{let A=r.get(h.key);if(A)return A;let g=null,X=T,C=(J)=>{let F=J?$p.get(J.id):void 0;return F?{x:F.x,y:F.y}:null};if(h.after){let J=(c.items??[]).find((F)=>F.key===h.after);if(J&&J.kind==="new"&&_.has(J.key)){if(X=`方案项 ${J.key}${J.name?`「${J.name}」`:""}`,!O.has(h.key)){O.add(h.key);let F=k(_.get(J.key),O);g={x:F.x,y:F.y}}}else if(J){let F=J.nodeId?o.find((d)=>d.id===J.nodeId):void 0;if(g=C(F),F)X=`${F.numberLabel??`N${F.number??0}`}「${F.title}」`}else{let F=Jr(h.after),d=F!==null?o.find((ao)=>ao.number===F):o.find((ao)=>ao.id===h.after);if(g=C(d),d)X=`${d.numberLabel??`N${d.number??0}`}「${d.title}」`}}if(!g){if(g=C(f),g)X=T}if(!g)g={x:Yo,y:Yo};let z=`${Math.round(g.x)},${Math.round(g.y)}`,K=b.get(z)??0;b.set(z,K+1);let m={x:g.x+K*(zb+24),y:g.y+an,parentLabel:X};return r.set(h.key,m),m};for(let h of x){let O=k(h,new Set);p.push({proposal:c,item:h,x:O.x,y:O.y,parentLabel:O.parentLabel})}}return p}function f2(o){let{proposal:p,item:b}=o,c=a("bp-node bp-proposal-ghost");c.dataset.proposalId=p.id,c.style.left=`${o.x}px`,c.style.top=`${o.y}px`,c.title=`方案 ${p.label??`F${p.number}`} 待确认：点击查看或编辑`;let x=a("bp-node-head"),r=`${b.numberLabel??(b.nodeNumber!==void 0?`N${b.nodeNumber}`:"")} ${b.name??b.key}`.trim(),f=$("bp-node-title",r);f.title=r;let T=$("bp-proposal-badge","方案待确认");x.append(f,T);let k=a("bp-node-status");k.append($("bp-proposal-label",p.label??`F${p.number}`),$("bp-agent-badge",`[${b.type??Co}]`));let h=a("bp-node-prompt",(b.description??"").trim()||"（无描述）"),O=a("bp-proposal-parent",`接在 ${o.parentLabel}`);return c.append(x,k,h,O),c}function Fr(o){if(Xo)return;let p=(Array.isArray(sp)?sp.length:0)>1,{placed:b}=yr(o);$p=new Map(o.map((k)=>[k.id,Cn(k,b)]));let c=r2(o),x=JSON.stringify([p,Array.isArray(s)?s.map((k)=>[k.id,k.name]):null,o.map((k)=>{let h=$p.get(k.id)??{x:Yo,y:Yo};return[k.id,k.numberLabel??null,k.title,k.prompt,k.parentId,k.status,k.pendingCount??0,k.waitingReason??null,k.agent??Co,k.error??null,k.directory??null,k.description??"",k.lastNote??"",k.receiptCount??0,k.receiptKind??null,k.flag??0,k.hasRun===!0,Zr(k),N_(k),Array.isArray(k.versions)?k.versions.map((O)=>[O.number,O.current===!0,O.title??"",O.lastActiveAt??"",O.running===!0]):null,Math.round(h.x),Math.round(h.y)]}),c.map((k)=>[k.proposal.id,k.proposal.label??`F${k.proposal.number}`,k.item.key,k.item.numberLabel??null,k.item.name??"",k.item.type??"",k.item.description??"",k.parentLabel,Math.round(k.x),Math.round(k.y)])]);if(x===jc)return;jc=x;let _=0,r=0;for(let k of[...$p.values(),...c])_=Math.max(_,k.x+zb),r=Math.max(r,k.y+a0);let f=Math.max(_+Yo,1),T=Math.max(r+Yo,1);Tb.style.width=`${f}px`,Tb.style.height=`${T}px`,kb.setAttribute("width",String(f)),kb.setAttribute("height",String(T)),kb.setAttribute("viewBox",`0 0 ${f} ${T}`),ur(o,$p),lo.replaceChildren();for(let k of o){let h=$p.get(k.id);if(!h)continue;lo.append(g2(k,h.x,h.y,p))}for(let k of c)lo.append(f2(k));V2()}function ur(o,p){let c=new Map(o.map((_)=>[_.id,_])),x=[];for(let _ of o){if(!_.parentId)continue;let r=p.get(_.parentId),f=p.get(_.id);if(!r||!f)continue;let T=r.x+zb/2,k=r.y+a0,h=f.x+zb/2,O=f.y,A=k+(O-k)/2,g=document.createElementNS("http://www.w3.org/2000/svg","path");g.setAttribute("d",`M ${T} ${k} V ${A} H ${h} V ${O}`);let X=_.status==="running"||c.get(_.parentId)?.status==="running";g.setAttribute("class",X?"bp-edge bp-edge-live":"bp-edge"),x.push(g)}kb.replaceChildren(...x)}function q0(){Tb.style.transform=`translate(${qp}px, ${mp}px) scale(${ko})`;let o=zh*ko;Po.style.backgroundSize=`${o}px ${o}px`,Po.style.backgroundPosition=`${qp}px ${mp}px`,Dx.textContent=`${Math.round(ko*100)}%`}function q1(o,p,b){let c=Math.min(hn,Math.max(Wr,o));if(Math.abs(c-ko)<0.0001)return;let x=(p-qp)/ko,_=(b-mp)/ko;ko=c,qp=p-x*ko,mp=b-_*ko,q0(),w_()}function U_(){let o=tx();if(o.length===0){qp=0,mp=0,ko=1,q0(),w_();return}let{placed:p}=yr(o),b=1/0,c=1/0,x=-1/0,_=-1/0;for(let O of o){let A=Cn(O,p);b=Math.min(b,A.x),c=Math.min(c,A.y),x=Math.max(x,A.x+zb),_=Math.max(_,A.y+a0)}let r=x-b,f=_-c,T=Po.getBoundingClientRect(),k=Math.max(T.width-Yo*2,50),h=Math.max(T.height-Yo*2,50);if(r<=k&&f<=h)ko=1;else ko=Math.min(1,Math.max(Wr,Math.min(k/r,h/f)));qp=(T.width-r*ko)/2-b*ko,mp=(T.height-f*ko)/2-c*ko,q0(),w_()}async function w_(){try{await I0.storage.set(Tn,{x:Math.round(qp),y:Math.round(mp),zoom:Math.round(ko*1000)/1000})}catch{}}async function k2(){try{let o=await I0.storage.get(Tn);if(!o||typeof o!=="object")return;let p=typeof o.x==="number"&&Number.isFinite(o.x)?o.x:0,b=typeof o.y==="number"&&Number.isFinite(o.y)?o.y:0,c=typeof o.zoom==="number"&&Number.isFinite(o.zoom)?o.zoom:1;qp=p,mp=b,ko=Math.min(hn,Math.max(Wr,c)),q0()}catch{}}function $n(){Qp.classList.add("bp-interacting")}function mk(){Qp.classList.remove("bp-interacting"),Po.classList.remove("bp-panning")}function n2(){Po.addEventListener("pointerdown",(p)=>{if(p.button!==0)return;Yb=!1;let b=p.target;if(!b)return;let c=b.closest("[data-node-id]");if(c){if(b.closest(".bp-node-drag")&&c.dataset.nodeId)p.preventDefault(),a2(c,c.dataset.nodeId,p);return}if(b===Po||b===Tb||b===lo)xp={pointerId:p.pointerId,startClientX:p.clientX,startClientY:p.clientY,originViewX:qp,originViewY:mp,moved:!1},Po.classList.add("bp-panning"),$n()}),window.addEventListener("pointermove",(p)=>{if(Xo){let b=(p.clientX-Xo.startClientX)/ko,c=(p.clientY-Xo.startClientY)/ko;if(!Xo.moved&&Math.hypot(b,c)<Lk)return;Xo.moved=!0;let x=Math.round(Xo.originX+b),_=Math.round(Xo.originY+c),r={x,y:_};if(V0.set(Xo.id,r),$p.set(Xo.id,r),Xo.card.style.left=`${x}px`,Xo.card.style.top=`${_}px`,E)ur(E.nodes,$p);return}if(xp){let b=p.clientX-xp.startClientX,c=p.clientY-xp.startClientY;if(!xp.moved&&Math.hypot(b,c)<Lk)return;xp.moved=!0,qp=xp.originViewX+b,mp=xp.originViewY+c,q0()}});let o=(p)=>{if(Xo&&Xo.pointerId===p.pointerId){let b=Xo;if(Xo=null,b.card.classList.remove("bp-dragging"),mk(),b.moved){Yb=!0;let c=V0.get(b.id);if(c&&E)ur(E.nodes,$p),h2(b.id,c)}return}if(xp&&xp.pointerId===p.pointerId){let b=xp;if(xp=null,mk(),b.moved)Yb=!0,w_()}};window.addEventListener("pointerup",o),window.addEventListener("pointercancel",o)}function a2(o,p,b){let c=$p.get(p);if(!c)return;Xo={id:p,card:o,pointerId:b.pointerId,startClientX:b.clientX,startClientY:b.clientY,originX:c.x,originY:c.y,moved:!1},o.classList.add("bp-dragging"),$n()}async function h2(o,p){try{let b=await V("PATCH",`/nodes/${encodeURIComponent(o)}`,{position:p});if(b.status<200||b.status>=300)M(`节点位置保存失败：${y(b.json,b.status)}（画布上保留新位置）`)}catch(b){M(`节点位置保存失败：${Q(b)}（画布上保留新位置）`)}}function S_(o){return o.flag===1||o.flag===2?o.flag:0}function T2(o){return((Array.isArray(s)?s.find((c)=>c.id===o):null)?.name||o||Co).trim().toUpperCase()}function Bb(o){if(o.numberLabel)return o.numberLabel;return typeof o.number==="number"&&o.number>0?`N${o.number}`:""}function Zr(o){if(typeof o.versionCount==="number"&&Number.isFinite(o.versionCount)&&o.versionCount>=0)return Math.floor(o.versionCount);if(Array.isArray(o.versions))return o.versions.length;return o.hasRun===!0||o.sessionId?1:1}function N_(o){if(typeof o.currentVersion==="number"&&Number.isFinite(o.currentVersion)&&o.currentVersion>=0)return Math.floor(o.currentVersion);let p=Array.isArray(o.versions)?o.versions.find((b)=>b&&b.current===!0):null;if(p&&typeof p.number==="number")return p.number;return Zr(o)||1}function i2(o){let p=Zr(o),b=N_(o);return p>1||p>0&&b>p}function O2(o){if(o.status==="running")return{state:"run",word:"执行中",glyph:""};if(o.status==="waiting")return{state:"ask",word:"待批准",glyph:"!",title:o.waitingReason?`等待：${o.waitingReason}`:"等待批准或表单答复"};if(o.status==="error")return{state:"ask",word:"失败",glyph:"!",title:o.error??void 0};if(o.status==="idle"){if(o.hasRun!==!0)return{state:"idle",word:"等待指令",glyph:"−"};if(o.receiptKind==="answer")return{state:"ask",word:"待回答",glyph:"?"};if(o.receiptKind==="confirm")return{state:"ask",word:"待确认",glyph:"!",confirm:!0};return{state:"done",word:"完成",glyph:"✓"}}return{state:"idle",word:"空闲",glyph:"−"}}function Ro(o,p,b,c){let x=N("",o);return x.innerHTML=p,x.title=b,x.setAttribute("aria-label",c),x}function g2(o,p,b,c){let x=o.agent||Co,_=O2(o),r=S_(o),f=o.status==="running",T=o.status==="waiting",k=N_(o),h=Bb(o),O=a("bp-node");if(O.dataset.nodeId=o.id,O.dataset.status=o.status,O.dataset.tone=_.state,O.dataset.flag=String(r),O.style.left=`${p}px`,O.style.top=`${b}px`,O.tabIndex=0,o.id===L)O.classList.add("bp-selected");let A=["nbrick",`o-${_.state}`,"ncompact","ntree","ndock"];if(_.state==="ask"&&!_.confirm)A.push("live");if(_.confirm)A.push("is-confirm");if(r>0)A.push("is-marked");if(r===2)A.push("is-marked-red");if(o.id===L)A.push("sel");let g=a(A.join(" ")),X=a("bhead"),C=document.createElement("i");C.className="num";let z=$("node-role-kind",T2(x));z.title=`节点类型：${Qr(x)}`;let K=$("node-role-number",h);K.title=h,C.append(z,K);let m=$("node-tools");m.setAttribute("role","group"),m.setAttribute("aria-label","节点管理");let J=Ro("node-switch",Wh,"换类型","切换节点类型");J.dataset.action="switch-agent";let F=Ro("node-delete",Yc,"删除节点","删除节点");F.dataset.action="delete",m.append(J,F);let d=$("bname",o.title);d.title=o.title;let ao=$("node-actions");ao.setAttribute("role","group"),ao.setAttribute("aria-label","节点操作");let $o=r===0?"标为黄色":r===1?"标为红色":"取消标记",ho=Ro("node-mark"+(r>0?" is-on":""),r>0?Hh:Ih,$o,"标记节点");if(ho.dataset.action="flag",ho.setAttribute("aria-pressed",r>0?"true":"false"),ao.append(ho),i2(o)){let D=N(`v${k}`,"node-versions");D.dataset.action="versions",D.title="版本",D.setAttribute("aria-label","切换节点版本"),ao.append(D)}let oo=Ro("node-toggle",f?Hr:Ir,f?"停止节点":T?rr:o.status==="error"&&o.error?o.error:"启动节点",f?"停止节点":"启动节点");oo.dataset.action=f?"stop":"run",ao.append(oo),X.append(C,m,d,ao);let wo=a(`band s-${_.state}`),Z=a("cell rail node-status-mark");if(Z.title=_.title||_.word,_.state==="run")Z.innerHTML='<i class="ld ld-wave"><b></b><b></b><b></b></i>';else{let D=document.createElement("i");D.textContent=_.glyph,Z.append(D)}let j=a("cell txt"),R=(o.description??"").trim(),G=(o.lastNote??"").trim()||R||o.prompt.replace(/\s+/g," ").trim()||"（无任务描述）",No=a("r1 r1-two");No.title=G;let pp=$("r1-gap");pp.setAttribute("aria-hidden","true");let go=$("node-tree-status",_.word);if(o.receiptKind==="answer"||o.receiptKind==="confirm")go.classList.add("is-clickable"),go.setAttribute("role","button"),go.tabIndex=0,go.title=`${_.title?_.title+"；":""}点击去收件箱处理`,go.addEventListener("click",(D)=>{D.stopPropagation(),zr()}),go.addEventListener("keydown",(D)=>{if(D.key==="Enter"||D.key===" ")D.preventDefault(),D.stopPropagation(),zr()});else if(_.title)go.title=_.title;No.append(pp,go,document.createTextNode(G)),j.append(No),wo.append(Z,j),g.append(X,wo);let bp=N("","bp-node-drag");bp.title="按住拖动节点",bp.setAttribute("aria-label","拖动节点");for(let D=0;D<6;D+=1)bp.append($("bp-node-drag-dot"));let no=a("bp-card-side"),up=Ro("bp-card-side-btn",fr,"在它后面新建子节点","在它后面新建子节点");up.dataset.action="add-child";let q=Ro("bp-card-side-btn",Ph,"删除节点（移入回收站）","删除节点");q.dataset.action="delete",no.append(up,q);let gb=Ro("bp-card-bottom-add",fr,"在它后面新建子节点","在它后面新建子节点");return gb.dataset.action="add-child",O.append(bp,g,no,gb),O}function A2(o){if(o.status==="waiting"){let p=o.pendingCount??0,b=o.waitingReason?` · ${o.waitingReason}`:"";return`${Kk.waiting}${p>0?` (${p})`:""}${b}`}return Kk[o.status]??o.status}function v(){let o=new Map((E?.nodes??[]).map((O)=>[O.id,O]));for(let O of lo.querySelectorAll(".bp-node")){let A=O.dataset.nodeId??"",g=o.get(A);if(!g)continue;let X=g.status==="running",C=g.status==="waiting",z=O.querySelector(".bp-card-play, .node-toggle");if(z)z.innerHTML=X?Hr:Ir,z.dataset.action=X?"stop":"run",z.disabled=X?w.has(`stop:${A}`):w.has(`run:${A}`),z.title=X?"停止节点":C?rr:g.status==="error"&&g.error?g.error:"启动节点",z.setAttribute("aria-label",X?"停止节点":"启动节点");let K=O.querySelector(".node-mark");if(K){let J=S_(g);K.disabled=w.has(`flag:${A}`),K.classList.toggle("is-on",J>0),K.dataset.flag=String(J),K.setAttribute("aria-pressed",J>0?"true":"false")}let m=O.querySelector(".node-switch");if(m)m.disabled=w.has(`agent:${A}`);for(let J of O.querySelectorAll('.node-delete, .bp-card-side-btn[data-action="delete"]'))J.disabled=w.has(`del:${A}`)}let p=L?o.get(L):void 0,b=p?.status==="running",c=p?.status==="waiting",x=p?Tp===p.id:!1,_=p?w.has(`edit:${p.id}`):!1;K0.textContent=p?.status==="error"?"重试":"运行",K0.disabled=!p||b||w.has(`run:${L}`),K0.title=c?rr:p?.status==="error"?"清除失败状态并重新发送节点任务":"",Vx.disabled=!p||w.has(`run:${L??""}`),r_.disabled=!p||!b||w.has(`stop:${L}`),f_.disabled=!p||x||_,_0.disabled=!p||w.has(`del:${L}`),k_.disabled=!x||_,n_.disabled=_,Kx.disabled=!p||w.has("say");let r=p?w.has(`model:${p.id}`):!1,f=Array.isArray(Oo)&&Oo.length>0,T=Wb(Hb(So.value));So.disabled=!p||r||!f,so.disabled=!p||r||!T||T.variants.length===0;let k=p?w.has(`agent:${p.id}`):!1;jo.disabled=!p||k||!Array.isArray(s)||s.length===0;let h=w.has("start-all")||w.has("stop-all");if(Wx.disabled=h,Ix.disabled=h,Qb)Qb.disabled=h||w.has("layout")}function Xn(){for(let o of lo.querySelectorAll(".bp-node")){let p=o.dataset.nodeId===L;o.classList.toggle("bp-selected",p);let b=o.querySelector(".nbrick");if(b)b.classList.toggle("sel",p)}}function E_(o){if(L===o)return;if(k0(),vr(),L=o,sc="",qc=null,kp.value="",qr(),Br(),Qx="",Tr="",Sn=null,Cp.hidden=!0,Cp.textContent="",ip.hidden=!1,cp.replaceChildren(a("bp-msg-empty","加载消息中…")),Xn(),op(),v(),!xb||Fp!==null)lx(!0);if(!Wp||Ap!==null)v0(!0);M_(o),na()}function qx(){if(L===null&&ip.hidden)return;k0(),vr(),L=null,sc="",qc=null,kp.value="",qr(),Br(),ip.hidden=!0,cp.replaceChildren(),Xn(),v()}function op(){let o=E?.nodes.find((h)=>h.id===L);if(!o){if(!L)ip.hidden=!0;return}ip.hidden=!1,Dc.dataset.status=o.status;let p=o.numberLabel??(typeof o.number==="number"?`N${o.number}`:"");p_.textContent=p||"N?",p_.hidden=!p,L0.textContent=o.title,L0.title=p?`${p} ${o.title}`:o.title,Sr.textContent=A2(o);let b=Qr(o.agent||Co);Xr.textContent=[p?`编号 ${p}`:"",`类型 ${b}`].filter(Boolean).join(" · ");let c=(o.description??"").trim();Z0.hidden=!c,Z0.textContent=c?`简介：${c}`:"",Z0.title=c;let x=(o.lastNote??"").trim();Y0.hidden=!x,Y0.textContent=x?`近况：${x}`:"",Y0.title=x;let _=o.directory??null;b_.textContent=_?`项目：${_}`:"项目：默认目录（未记录）",b_.title=_??"该节点创建时未记录目录（旧数据），按默认目录处理";let r=o.status==="error";if(Sx.hidden=!r,r)Er.textContent=o.error||"节点执行失败";let f=o.prompt.trim();Lx.textContent=f||"（无任务描述）",Lx.classList.toggle("bp-placeholder",!f);let T=Tp===o.id;if(!T&&Tp!==null)vr();if(L0.hidden=T,Lx.hidden=T,Ex.hidden=!T,T)zx();if(gp&&gp.nodeId!==o.id)k0();let k=en(o.id);if(_0.textContent=k?"再点一次确认删除":"删除节点",jb.hidden=!k,gp!==null&&!k)k0();if(R2(o),N2(o),W2(o),ka(o),tn(o)){if(c0!==o.id)Br()}else{let h=Ic==="running"||Ic==="waiting";if(tb||c0===o.id){if(ln(),h)M_(o.id)}}Ic=o.status,v()}function m0(o){return JSON.stringify([o.providerID,o.id])}function Wb(o){if(!o||!Array.isArray(Oo))return null;return Oo.find((p)=>p.providerID===o.providerID&&p.id===o.id)??null}function Yr(o){return`${o.providerID} / ${o.name||o.id}`}function Nn(o){if(!o)return"默认模型";let p=Wb(o),b=p?p.name||p.id:o.id;return o.variant?`${b} · ${o.variant}`:b}function Hb(o){if(!o)return null;try{let p=JSON.parse(o);if(Array.isArray(p)&&typeof p[0]==="string"&&typeof p[1]==="string")return{providerID:p[0],id:p[1]}}catch{}return null}function U2(){if(nb!==null)window.clearTimeout(nb),nb=null;Pc=$_}function m1(){if(nb!==null)return;let o=Pc;nb=window.setTimeout(()=>{if(nb=null,xb)return;lx(!0)},o),Pc=Math.min(En,Pc*2)}async function lx(o=!1){if(D1)return;if(xb&&!o)return;if(nb!==null)window.clearTimeout(nb),nb=null;D1=!0;try{let p=await V("GET","/models");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.models)){let b=p.json.models;if(Oo=b,Fp=null,b.length>0)xb=!0,U2();else xb=!1,m1()}else Oo=null,xb=!1,Fp=y(p.json??{},p.status),m1()}catch(p){Oo=null,xb=!1,Fp=Q(p),m1()}finally{if(D1=!1,!qo.hidden)zn();if(!ip.hidden)op();if(!mo.hidden)Aa()}}async function Vb(o=!1){if(I1)return;if(!o&&sp!==null)return;I1=!0;try{let p=await V("GET","/projects");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.projects))sp=p.json.projects,W1=null;else W1=y(p.json??{},p.status)}catch(p){W1=Q(p)}finally{if(I1=!1,wp(),!qo.hidden)Mn(!0)}}function w2(){let o=[];if(Array.isArray(sp)){for(let b of sp)if(!o.includes(b.directory))o.push(b.directory)}let p=hp||jp;if(!o.includes(p))o.push(p);return o}function un(o){if(_o&&o.includes(_o))return _o;let p=hp||jp;if(o.includes(p))return p;return o[0]??p}function Mn(o=!1){if(!zo)return;let p=zo.value,b=w2();zo.replaceChildren();for(let x of b){let _=document.createElement("option");_.value=x,_.textContent=`${s0(x)} — ${x}`,_.title=x,zo.append(_)}let c=o&&p&&b.includes(p)?p:un(b);if(zo.value=c,zo.value!==c)zo.value=b[0]??""}var f0={key:"",variant:""};function zn(){if(!fo)return;let o=f0.key;fo.replaceChildren();let p=document.createElement("option");p.value="";let b=Uo?.defaultModel??null;if(Array.isArray(Oo)){p.textContent=b?`默认（${Nn(b)}）`:"默认（跟随 OpenCode）",p.title=b?"使用设置里的默认模型":"不指定模型，由 OpenCode 决定",fo.disabled=!1,fo.append(p);for(let c of Oo){let x=document.createElement("option");x.value=m0(c),x.textContent=Yr(c),x.title=`${c.providerID}/${c.id}`,fo.append(x)}if(fo.value=o,fo.value!==o)fo.value=""}else if(Fp!==null)p.textContent="模型列表加载失败（将使用默认模型）",fo.disabled=!0,fo.append(p),fo.value="";else p.textContent="加载模型列表中…",fo.disabled=!0,fo.append(p),fo.value="";Pn(f0.variant)}function Pn(o=""){if(!Vo)return;let p=Hb(fo.value),b=Wb(p),c=b&&Array.isArray(b.variants)?b.variants:[];Vo.replaceChildren();let x=document.createElement("option");x.value="",x.textContent="默认",Vo.append(x);for(let _ of c){let r=document.createElement("option");r.value=_.id,r.textContent=_.id,Vo.append(r)}if(o&&!c.some((_)=>_.id===o)){let _=document.createElement("option");_.value=o,_.textContent=o,Vo.append(_)}Vo.value=o,Vo.disabled=!p||!b||c.length===0}function Bk(){let o=Uo?.defaultModel??null;f0={key:o?m0(o):"",variant:o?.variant??""},zn()}function S2(){let o=Hb(fo.value);if(!o)return null;let p=Vo.value||void 0;return p?{...o,variant:p}:o}function E2(o){return JSON.stringify([o.id,o.model??null,Array.isArray(Oo)?Oo.map((p)=>[p.providerID,p.id,p.name,p.variants.map((b)=>b.id).join("|")]):null,Fp])}function Wn(o){let p=Wb(Hb(So.value)),b=p&&Array.isArray(p.variants)?p.variants:[];so.replaceChildren();let c=document.createElement("option");c.value="",c.textContent="默认",so.append(c);for(let x of b){let _=document.createElement("option");_.value=x.id,_.textContent=x.id,so.append(_)}if(o&&!b.some((x)=>x.id===o)){let x=document.createElement("option");x.value=o,x.textContent=o,so.append(x)}so.value=o}function R2(o){let p=o.model??null;if(x_.textContent=`当前模型：${Nn(p)}`,x_.title=p?`${p.providerID}/${p.id}${p.variant?" · "+p.variant:""}`:"跟随 OpenCode 默认模型",w.has(`model:${o.id}`))return;let b=E2(o),c=p?m0(p):"",x=p?.variant??"";if(b!==dk){dk=b,So.replaceChildren();let T=document.createElement("option");if(T.value="",T.textContent=Array.isArray(Oo)?"默认模型":Fp!==null?"模型列表加载失败":"默认模型（加载中…）",So.append(T),Array.isArray(Oo))for(let k of Oo){let h=document.createElement("option");h.value=m0(k),h.textContent=Yr(k),h.title=`${k.providerID}/${k.id}`,So.append(h)}if(p&&!Wb(p)){let k=document.createElement("option");k.value=c,k.textContent=`${p.providerID} / ${p.id}`,So.append(k)}if(So.value=c,So.value!==c)So.value="";Wn(x)}let _=w.has(`model:${o.id}`),r=Wb(Hb(So.value)),f=r&&Array.isArray(r.variants)?r.variants:[];So.disabled=!Array.isArray(Oo)||Oo.length===0||_,so.disabled=_||!r||f.length===0}function G2(){let o=Hb(So.value);if(!o)return null;let p=so.value||void 0;return p?{...o,variant:p}:o}async function vk(){let o=L;if(!o)return;let p=`model:${o}`;if(w.has(p))return;if(!Array.isArray(Oo)){M("模型列表尚未加载，无法切换模型","error"),op();return}let b=G2();w.add(p),v();try{let c=await V("POST",`/nodes/${encodeURIComponent(o)}/model`,{model:b});if(c.status>=200&&c.status<300){let x=c.json?.node;if(x&&x.id===o&&E){let _=E.nodes.map((r)=>r.id===o?{...r,model:x.model??null}:r);Wo({nodes:_,liveCount:E.liveCount})}e()}else M(`切换模型失败：${y(c.json??{},c.status)}`,"error")}catch(c){M(`切换模型失败：${Q(c)}`,"error")}finally{w.delete(p),op(),v()}}function Qr(o){let p=Array.isArray(s)?s.find((b)=>b.id===o):null;if(p&&p.name&&p.name!==o)return`${p.name} (${o})`;return o}function ex(o){return o.name&&o.name!==o.id?`${o.name} (${o.id})`:o.id}function C2(){if(ab!==null)window.clearTimeout(ab),ab=null;Wc=$_}function B1(){if(ab!==null)return;let o=Wc;ab=window.setTimeout(()=>{if(ab=null,Wp)return;v0(!0)},o),Wc=Math.min(En,Wc*2)}async function v0(o=!1){if(y1)return;if(Wp&&!o)return;if(ab!==null)window.clearTimeout(ab),ab=null;y1=!0;try{let p=await V("GET","/agents");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.agents)){let b=p.json.agents;if(s=b,Ap=null,b.length>0)Wp=!0,C2();else Wp=!1,B1()}else s=null,Wp=!1,Ap=y(p.json??{},p.status),B1()}catch(p){s=null,Wp=!1,Ap=Q(p),B1()}finally{if(y1=!1,!qo.hidden)In();if(!ip.hidden)op();if(!mo.hidden)Aa()}}function dr(){return Uo?.defaultAgent?.trim()||Co}var mx=null;function In(){if(!Ao)return;Ao.replaceChildren();let o=dr(),p=document.createElement("option");if(p.value="",p.textContent=`默认（${o}）`,p.title="使用设置里的默认节点类型",Ao.append(p),Array.isArray(s)&&s.length>0){Ao.disabled=!1;for(let c of s){let x=document.createElement("option");x.value=c.id,x.textContent=ex(c),x.title=`节点类型（OpenCode agent）：${c.id}`,Ao.append(x)}let b=mx===null?o:mx;if(Ao.value=b,Ao.value!==b)Ao.value=""}else if(Ap!==null)p.textContent=`节点类型列表加载失败（将使用默认 ${o}）`,Ao.disabled=!0,Ao.value="";else p.textContent="加载节点类型中…",Ao.disabled=!0,Ao.value=""}function tk(){mx=null,In()}function $2(){return Ao.value||""}function X2(o){return JSON.stringify([o.id,o.agent??Co,Array.isArray(s)?s.map((p)=>[p.id,p.name]):null,Ap])}function N2(o){let p=o.agent||Co;if(c_.textContent=`当前类型：${Qr(p)}`,c_.title=`节点类型（OpenCode agent）：${p}`,w.has(`agent:${o.id}`))return;let b=X2(o);if(b!==jk){if(jk=b,jo.replaceChildren(),Array.isArray(s))for(let x of s){let _=document.createElement("option");_.value=x.id,_.textContent=ex(x),_.title=`节点类型（OpenCode agent）：${x.id}`,jo.append(_)}if(!Array.isArray(s)||!s.some((x)=>x.id===p)){let x=document.createElement("option");x.value=p,x.textContent=Ap!==null&&!Array.isArray(s)?`${p}（类型列表加载失败）`:p,jo.append(x)}}if(jo.value!==p)jo.value=p;let c=w.has(`agent:${o.id}`);jo.disabled=c||!Array.isArray(s)||s.length===0}async function u2(){let o=L;if(!o)return;let p=`agent:${o}`;if(w.has(p))return;if(!Array.isArray(s)){M("节点类型列表尚未加载，无法切换","error"),op();return}let b=jo.value;w.add(p),v();try{let c=await V("POST",`/nodes/${encodeURIComponent(o)}/agent`,{agent:b});if(c.status>=200&&c.status<300){let x=c.json?.node;if(x&&x.id===o&&E){let _=E.nodes.map((r)=>r.id===o?{...r,agent:x.agent??b}:r);Wo({nodes:_,liveCount:E.liveCount})}e()}else M(`切换节点类型失败：${y(c.json??{},c.status)}`,"error")}catch(c){M(`切换节点类型失败：${Q(c)}`,"error")}finally{w.delete(p),op(),v()}}function M2(o,p){let b=new Set([o]),c=!0;while(c){c=!1;for(let x of p){let _=x.parentId??null;if(_&&b.has(_)&&!b.has(x.id))b.add(x.id),c=!0}}return b}function z2(o){let p=E?.nodes??[],b=M2(o.id,p);return p.filter((c)=>!b.has(c.id)).slice().sort((c,x)=>{let _=typeof c.number==="number"?c.number:Number.MAX_SAFE_INTEGER,r=typeof x.number==="number"?x.number:Number.MAX_SAFE_INTEGER;return _-r||c.createdAt-x.createdAt})}function P2(o,p){return JSON.stringify([o.id,o.parentId??null,p.map((b)=>[b.id,Bb(b),b.title,b.directory??null])])}function W2(o){if(!Eo)return;let p=o.parentId??"",b=p?E?.nodes.find((r)=>r.id===p)??null:null;__.textContent=b?`接在谁后面：${Bb(b)}「${b.title}」`:"接在谁后面：无（独立节点）",__.title=b?`${Bb(b)}「${b.title}」`:"独立根节点";let c=w.has(`parent:${o.id}`);if(Eo.disabled=c,c)return;let x=z2(o),_=P2(o,x);if(_!==Qx){Qx=_,Eo.replaceChildren();let r=document.createElement("option");r.value="",r.textContent="无（独立节点）",Eo.append(r);for(let f of x){let T=document.createElement("option");T.value=f.id;let k=Bb(f);T.textContent=k?`${k}「${f.title}」`:`「${f.title}」`,T.title=`${k?k+" ":""}${f.title}${f.directory?` — ${f.directory}`:""}`,Eo.append(T)}if(p&&!x.some((f)=>f.id===p)){let f=document.createElement("option");f.value=p,f.textContent=b?`${Bb(b)}「${b.title}」`:p,Eo.append(f)}if(Eo.value=p,Eo.value!==p)Eo.value=""}}async function I2(){let o=L;if(!o)return;let p=`parent:${o}`;if(w.has(p))return;let b=E?.nodes.find((x)=>x.id===o);if(!b)return;let c=Eo.value||null;if((b.parentId??null)===c)return;w.add(p),Cp.hidden=!0,Cp.textContent="",Eo.disabled=!0,v();try{let x=await V("PATCH",`/nodes/${encodeURIComponent(o)}`,{parentId:c});if(x.status>=200&&x.status<300){let _=x.json?.node;if(_&&_.id===o&&E){let r=E.nodes.map((f)=>f.id===o?{...f,parentId:_.parentId??null}:f);Qx="",Wo({...E,nodes:r,liveCount:E.liveCount})}e()}else Cp.textContent=`修改父节点失败：${y(x.json??{},x.status)}`,Cp.hidden=!1,Eo.value=b.parentId??""}catch(x){Cp.textContent=`修改父节点失败：${Q(x)}`,Cp.hidden=!1,Eo.value=b.parentId??""}finally{w.delete(p),Qx="",op(),v()}}function Hn(o){for(let p of lo.querySelectorAll("[data-node-id]"))if(p.dataset.nodeId===o)return p;return null}async function H2(o){let p=`flag:${o}`;if(w.has(p))return;let b=E?.nodes.find((_)=>_.id===o);if(!b)return;let c=S_(b),x=(c+1)%3;if(w.add(p),E){let _=E.nodes.map((r)=>r.id===o?{...r,flag:x}:r);Wo({...E,nodes:_})}v();try{let _=await V("PATCH",`/nodes/${encodeURIComponent(o)}`,{flag:x});if(_.status>=200&&_.status<300){let r=_.json?.node;if(r&&E){let f=E.nodes.map((T)=>T.id===o?{...T,flag:S_(r)}:T);Wo({...E,nodes:f})}e()}else if(M(`标记失败：${y(_.json??{},_.status)}`,"error"),E){let r=E.nodes.map((f)=>f.id===o?{...f,flag:c}:f);Wo({...E,nodes:r})}}catch(_){if(M(`标记失败：${Q(_)}`,"error"),E){let r=E.nodes.map((f)=>f.id===o?{...f,flag:c}:f);Wo({...E,nodes:r})}}finally{w.delete(p),v()}}function Vn(){if(!Do)return null;return Hn(Do.nodeId)?.querySelector('[data-action="switch-agent"]')??null}function Ln(o,p){let b=Qp.getBoundingClientRect(),c=p.getBoundingClientRect();o.style.visibility="hidden";let x=o.getBoundingClientRect(),_=c.left-b.left;_=Math.max(4,Math.min(_,Math.max(4,b.width-x.width-4)));let r=c.top-b.top-x.height-4;if(r<4)r=c.bottom-b.top+4;o.style.left=`${_}px`,o.style.top=`${r}px`,o.style.visibility=""}function V2(){if(!Do)return;let o=Vn();if(!o){Mb();return}Ln(Do.el,o)}function Kn(o){if(!Do)return;let p=o.target;if(p&&(Do.el.contains(p)||Vn()?.contains(p)))return;Mb()}function Dn(o){if(o.key!=="Escape")return;o.preventDefault(),Mb()}function Mb(){if(!Do)return;Do.el.remove(),document.removeEventListener("pointerdown",Kn,!0),document.removeEventListener("keydown",Dn,!0),Do=null}function yn(o,p){let b=Do?.nodeId===o;if(Mb(),b)return;let c=E?.nodes.find((r)=>r.id===o);if(!c)return;let x=a("bp-agent-menu");x.setAttribute("role","menu");let _=c.agent||Co;if(!Array.isArray(s)||s.length===0){if(x.append(a("bp-agent-menu-empty",Ap?"类型列表加载失败":"加载类型列表中…")),!Wp||Ap!==null)v0(!0).then(()=>{if(Do&&Do.nodeId===o){let r=Hn(o)?.querySelector('[data-action="switch-agent"]')??null;if(Mb(),r)yn(o,r)}})}else for(let r of s){let f=N("","bp-agent-menu-item");if(f.setAttribute("role","menuitem"),f.dataset.agent=r.id,f.textContent=ex(r),r.id===_)f.classList.add("bp-active");f.disabled=w.has(`agent:${o}`),f.addEventListener("click",(T)=>{T.stopPropagation(),Mb(),L2(o,r.id)}),x.append(f)}Qp.append(x),Do={nodeId:o,el:x},Ln(x,p),document.addEventListener("pointerdown",Kn,!0),document.addEventListener("keydown",Dn,!0)}async function L2(o,p){let b=`agent:${o}`;if(w.has(b))return;let c=E?.nodes.find((x)=>x.id===o);if(!c)return;if((c.agent||Co)===p)return;w.add(b),v();try{let x=await V("POST",`/nodes/${encodeURIComponent(o)}/agent`,{agent:p});if(x.status>=200&&x.status<300){let _=x.json?.node;if(_&&_.id===o&&E){let r=E.nodes.map((f)=>f.id===o?{...f,agent:_.agent??p}:f);Wo({...E,nodes:r})}e()}else M(`切换节点类型失败：${y(x.json??{},x.status)}`,"error")}catch(x){M(`切换节点类型失败：${Q(x)}`,"error")}finally{if(w.delete(b),L===o)op();v()}}function K2(o){if(!o)return;if(window.clearTimeout(sk),Ox)Ox.remove();let p=a("bp-soft-note",o);Ox=p,Qp.append(p),sk=window.setTimeout(()=>{if(Ox===p)Ox=null;p.remove()},4300)}function Jn(o){if(o===void 0||o===null||o==="")return"";let p=typeof o==="number"?new Date(o):new Date(String(o));if(Number.isNaN(p.getTime()))return"";let b=(x)=>String(x).padStart(2,"0");return`${p.getFullYear()===new Date().getFullYear()?"":`${p.getFullYear()}-`}${b(p.getMonth()+1)}-${b(p.getDate())} ${b(p.getHours())}:${b(p.getMinutes())}`}function D2(o,p=Date.now()){if(o===void 0||o===null||o==="")return"";let b=typeof o==="number"?o:new Date(String(o)).getTime();if(!b||Number.isNaN(b))return"";let c=Math.round((p-b)/60000);if(c<2)return"刚才";if(c<60)return`${c} 分钟前`;if(c<1440)return`${Math.round(c/60)} 小时前`;return Jn(b)}function Fn(o){if(!o||typeof o!=="object")return null;let p=o,b=Number(p.number);if(!Number.isFinite(b)||b<=0)return null;return{number:Math.floor(b),sessionId:typeof p.sessionId==="string"?p.sessionId:null,createdAt:p.createdAt,lastActiveAt:p.lastActiveAt,title:typeof p.title==="string"?p.title:void 0,current:p.current===!0,running:p.running===!0||p.inBackground===!0}}function Zn(o){let b=[...Array.isArray(o.versions)?o.versions.map(Fn).filter((c)=>c!==null):[]].sort((c,x)=>c.number-x.number);if(b.length===0)return[{number:1,sessionId:o.sessionId,createdAt:o.createdAt,title:o.title,current:!0}];if(!b.some((c)=>c.current)){let c=N_(o),x=b.find((_)=>_.number===c);if(x)x.current=!0;else{let _=c>b.length?c:b.length+1;b.push({number:_,title:o.title,current:!0,fresh:!0})}}return b}function Jc(o,p,b){let c=o.map(Fn).filter((x)=>x!==null).sort((x,_)=>x.number-_.number);if(c.length===0)return b?Zn(b):[];if(!c.some((x)=>x.current)){let x=typeof p==="number"&&p>0?Math.floor(p):c.length,_=c.find((r)=>r.number===x);if(_)_.current=!0;else{let r=x>c.length?x:c.length+1;c.push({number:r,title:b?.title,current:!0,fresh:!0})}}return c}function y2(o,p,b){let c=o-p,x=Math.min(Math.abs(c),Dk+1);if(c===0)return{top:0,height:b,scale:1,opacity:1,z:20,at:"mid"};let _=P1-yk,r=1-x*Qh,f=Math.abs(c)>Dk?0:1-(x-1)*dh;if(c<0)return{top:-Jk-yk-x*_,height:P1,scale:r,opacity:f,z:20-x,at:"up"};return{top:b+Jk+(x-1)*_,height:P1,scale:r,opacity:f,z:20-x,at:"down"}}function d0(o){if(!o.msg){if(o.msgEl)o.msgEl.remove(),o.msgEl=null;return}if(!o.msgEl)o.msgEl=document.createElement("p"),o.msgEl.className="bp-vs-msg",o.msgEl.setAttribute("role","alert"),o.stack.append(o.msgEl);o.msgEl.textContent=o.msg,o.msgEl.style.top=`${Math.max(84,a0)+8}px`}function jr(o){let p=Math.max(84,a0),b=Math.max(0,Math.min(o.versions.length-1,o.focus));o.focus=b,o.cardEls.forEach(({el:r,card:f,index:T})=>{let k=o.opened&&!o.closing?y2(T,b,p):{top:0,height:p,scale:1,opacity:T===b?1:0,z:T===b?20:10,at:T===b?"mid":"up"},h=T-b;r.dataset.at=k.at,r.style.top=`${k.top}px`,r.style.height=`${k.height}px`,r.style.transform=`scale(${k.scale})`,r.style.opacity=String(k.opacity),r.style.zIndex=String(k.z),r.style.transitionDelay=o.opened&&!o.closing?"0s":`${Math.min(Math.abs(h),3)*0.03}s`,r.style.pointerEvents=k.opacity?"auto":"none";let O=T===b,A=o.metaEls.get(T);if(A){if(A.hidden=!O,O){let g=f.fresh?"":f.lastActiveAt?`最后动 ${D2(f.lastActiveAt)}`:"",X=f.current?"图上现在用的就是这一版":f.fresh?"":"停在这里一会儿就切到这一版";A.textContent=[g,X].filter(Boolean).join(" · ")}}});let c=o.rail.querySelectorAll("button");if(c[0])c[0].disabled=b<=0;if(c[1])c[1].disabled=b>=o.versions.length-1;let x=o.rail.querySelector("b");if(x)x.textContent=`${b+1} / ${o.versions.length}`;o.rail.querySelectorAll(".bp-vs-dots > i").forEach((r,f)=>{if(f===b)r.setAttribute("data-on","");else r.removeAttribute("data-on")}),d0(o)}function J2(o){o.rail.replaceChildren();let p=N("↑","");p.type="button",p.title="上一张",p.setAttribute("aria-label","上一张"),p.addEventListener("click",(r)=>{r.stopPropagation(),Bx(o,-1)});let b=document.createElement("b"),c=N("↓","");c.type="button",c.title="下一张",c.setAttribute("aria-label","下一张"),c.addEventListener("click",(r)=>{r.stopPropagation(),Bx(o,1)});let x=$("bp-vs-dots");x.setAttribute("aria-hidden","true"),o.versions.forEach((r,f)=>{let T=document.createElement("i");if(f===o.focus)T.setAttribute("data-on","");T.addEventListener("click",(k)=>{k.stopPropagation(),sr(o,f)}),x.append(T)});let _=document.createElement("small");_.append($("","滚轮或 ↑↓ 翻"),$("","Esc 收起")),o.rail.append(p,b,c,x,_)}function u_(o){for(let p of o.cardEls)p.el.remove();o.cardEls=[],o.metaEls.clear(),o.versions.forEach((p,b)=>{let c=a("bp-vs-card"+(p.current?" is-current":"")+(p.fresh?" is-fresh":""));if(c.setAttribute("role","button"),c.setAttribute("aria-label",`第 ${p.number} 版`),p.current)c.setAttribute("aria-current","true");let x=a("bp-vs-head"),_=document.createElement("i");_.textContent=`v${p.number}`;let r=$("",p.fresh?"当前会话尚未开始":Jn(p.createdAt??p.lastActiveAt));if(r.title=r.textContent??"",x.append(_,r),p.current){let k=document.createElement("em");k.textContent="正在用",x.append(k)}else if(p.running){let k=document.createElement("em");k.className="is-run",k.textContent="在后台跑",x.append(k)}let f=document.createElement("b");f.className="bp-vs-title",f.textContent=p.fresh?o.nodeTitle||`第 ${p.number} 版`:p.title||`第 ${p.number} 版的对话`,f.title=f.textContent;let T=document.createElement("p");T.className="bp-vs-meta",T.hidden=!0,c.append(x,f,T),c.addEventListener("click",(k)=>{if(k.stopPropagation(),o.focus!==b)sr(o,b);else if(p.fresh)Mr(o)}),o.cardEls.push({el:c,card:p,index:b}),o.metaEls.set(b,T),o.stack.insertBefore(c,o.rail)}),J2(o),jr(o)}function R_(o){if(window.clearTimeout(o.switchTimer),!o.opened||o.closing)return;let p=o.versions[o.focus];if(!p||p.fresh)return;if(p.current||o.used===p.number)return;o.switchTimer=window.setTimeout(()=>{if(Go!==o||o.closing)return;Yn(o,p)},jh)}function sr(o,p){let b=Math.max(0,Math.min(o.versions.length-1,p));if(b===o.focus){let x=o.versions[o.focus];if(x&&x.fresh)Mr(o);else R_(o);return}o.focus=b,jr(o);let c=o.versions[o.focus];if(c&&c.fresh)Mr(o);else R_(o)}function Bx(o,p){sr(o,o.focus+p)}function Yn(o,p){let b=o.switchChain.catch(()=>{return}).then(async()=>{if(Go!==o)return;if(o.used===p.number)return;o.msg="",d0(o);try{let c=await V("POST",`/nodes/${encodeURIComponent(o.nodeId)}/versions/switch`,{number:p.number});if(Go!==o)return;if(c.status>=200&&c.status<300){o.used=p.number,o.versions=o.versions.map((_)=>({..._,current:_.number===p.number,fresh:_.number===p.number?!1:_.fresh}));let x=o.versions.findIndex((_)=>_.number===p.number);if(x>=0)o.focus=x;if(E){let _=E.nodes.map((r)=>r.id===o.nodeId?{...r,currentVersion:p.number,sessionId:p.sessionId??r.sessionId,versions:o.versions.map((f)=>({...f}))}:r);Wo({...E,nodes:_})}K2(`${o.nodeTitle} 换成了第 ${p.number} 版`),u_(o),e()}else o.msg=`切换版本失败：${y(c.json??{},c.status)}`,d0(o)}catch(c){o.msg=`切换版本失败：${Q(c)}`,d0(o)}});return o.switchChain=b.catch(()=>{return}),b}async function Mr(o){if(o.creating||o.closing)return;let p=o.versions[o.focus];if(!p||!p.fresh)return;o.creating=!0,window.clearTimeout(o.switchTimer);try{let b=await V("POST",`/nodes/${encodeURIComponent(o.nodeId)}/versions`,{});if(Go!==o)return;if(b.status>=200&&b.status<300){let c=E?.nodes.find((f)=>f.id===o.nodeId),x=b.json??{},_=null,r;if(Array.isArray(x.versions))r=typeof x.currentVersion==="number"?x.currentVersion:void 0,_=Jc(x.versions,r,c);else if(x.node&&Array.isArray(x.node.versions))r=typeof x.node.currentVersion==="number"?x.node.currentVersion:void 0,_=Jc(x.node.versions,r,c);if(!_){let f=await V("GET",`/nodes/${encodeURIComponent(o.nodeId)}/versions`);if(f.status>=200&&f.status<300&&f.json&&Array.isArray(f.json.versions))r=typeof f.json.currentVersion==="number"?f.json.currentVersion:r,_=Jc(f.json.versions,r,c)}if(_&&_.length>0){o.versions=_;let f=_.find((k)=>k.current);o.used=f?.number??null;let T=_.findIndex((k)=>k.current===!0);o.focus=T>=0?T:Math.max(0,_.findIndex((k)=>k.number===p.number))}else{o.versions=o.versions.map((T)=>T.number===p.number?{...T,fresh:!1,current:!0}:{...T,current:!1,fresh:T.fresh});let f=o.versions.findIndex((T)=>T.number===p.number);o.focus=f>=0?f:o.focus,o.used=p.number}o.msg="",u_(o),e()}else o.msg=`新建版本失败：${y(b.json??{},b.status)}`,d0(o)}catch(b){o.msg=`新建版本失败：${Q(b)}`,d0(o)}finally{o.creating=!1}}function Qn(o){if(window.clearTimeout(o.switchTimer),document.removeEventListener("keydown",dn,!0),o.root.remove(),Go===o)Go=null}function dn(o){let p=Go;if(!p)return;if(o.key==="Escape")o.preventDefault(),o.stopPropagation(),G_();else if(o.key==="ArrowUp")o.preventDefault(),o.stopPropagation(),Bx(p,-1);else if(o.key==="ArrowDown")o.preventDefault(),o.stopPropagation(),Bx(p,1)}function G_(o=!1){let p=Go;if(!p)return Promise.resolve();if(p.closing)return p.switchChain.catch(()=>{return});p.closing=!0,window.clearTimeout(p.switchTimer);let b=()=>{p.root.dataset.closing="",delete p.root.dataset.open;let x=typeof window.matchMedia==="function"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;window.setTimeout(()=>{if(Go===p)Qn(p)},o||x?0:260)};if(o)return b(),Promise.resolve();let c=p.versions[p.focus];if(c&&!c.fresh&&!c.current)return Yn(p,c).finally(b);return p.switchChain.catch(()=>{return}).finally(b)}async function F2(o){try{let p=await V("GET",`/nodes/${encodeURIComponent(o.nodeId)}/versions`);if(Go!==o||o.closing)return;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.versions)){let b=E?.nodes.find((_)=>_.id===o.nodeId),c=typeof p.json.currentVersion==="number"?p.json.currentVersion:void 0,x=Jc(p.json.versions,c,b);if(x.length>0){o.versions=x;let _=x.find((f)=>f.current);o.used=_&&!_.fresh?_.number:null;let r=x.findIndex((f)=>f.current===!0);if(o.focus=r>=0?r:0,!o.closing)u_(o),R_(o)}}}catch{}}function Z2(o){if(Go&&Go.nodeId===o){G_();return}if(Go)Qn(Go);let p=E?.nodes.find((A)=>A.id===o),b=$p.get(o);if(!p||!b)return;Mb();let c=Math.max(84,a0),x=a("bp-vs"),_=a("bp-vs-dim");_.addEventListener("pointerdown",(A)=>{A.stopPropagation(),G_()});let r=a("bp-vs-stack");r.tabIndex=-1,r.setAttribute("role","dialog"),r.setAttribute("aria-modal","true"),r.setAttribute("aria-label",`${p.title} 的版本`),r.style.left=`${b.x}px`,r.style.top=`${b.y}px`,r.style.width=`${zb}px`,r.style.height=`${c}px`,r.addEventListener("pointerdown",(A)=>A.stopPropagation()),r.addEventListener("click",(A)=>A.stopPropagation());let f=a("bp-vs-rail");f.style.left=`${zb+12}px`;let T=Zn(p),k=Math.max(0,T.findIndex((A)=>A.current===!0)),h={nodeId:o,nodeTitle:p.title,root:x,stack:r,rail:f,msgEl:null,versions:T,focus:k,opened:!1,closing:!1,msg:"",used:T[k]&&!T[k].fresh?T[k].number:null,creating:!1,wheelAcc:0,wheelAt:0,switchTimer:0,switchChain:Promise.resolve(),cardEls:[],metaEls:new Map};Go=h,r.addEventListener("wheel",(A)=>{A.preventDefault(),A.stopPropagation();let g=performance.now();if(g-h.wheelAt<140)return;if(h.wheelAcc+=A.deltaY,Math.abs(h.wheelAcc)>=40)Bx(h,h.wheelAcc>0?1:-1),h.wheelAcc=0,h.wheelAt=g},{passive:!1}),x.append(_,r),x.addEventListener("wheel",(A)=>{A.preventDefault(),A.stopPropagation()},{passive:!1}),r.append(f),Tb.append(x),u_(h),document.addEventListener("keydown",dn,!0);try{r.focus({preventScroll:!0})}catch{r.focus()}let O=typeof requestAnimationFrame==="function"?requestAnimationFrame:(A)=>window.setTimeout(()=>A(Date.now()),16);O(()=>O(()=>{if(Go!==h)return;h.opened=!0,x.dataset.open="",x.removeAttribute("data-closing"),jr(h),R_(h)})),F2(h)}function qr(){if(Pp=[],C_=null,vc="",Np)Np.replaceChildren(),Np.hidden=!0}function Y2(){if(Pp.length===0&&vc===""&&C_===null)return;qr()}async function jn(o){let p;try{p=await V("GET",`/nodes/${encodeURIComponent(o)}/pending`)}catch(b){Jx(`服务不可用：${Q(b)}`);return}if(L!==o)return;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.pending))Pp=p.json.pending,C_=o,sn();else if(p.status!==404)M(`读取待办失败：${y(p.json??{},p.status)}`,"error")}function sn(){let o=JSON.stringify(Pp);if(o===vc)return;if(vc=o,Np.replaceChildren(),Np.hidden=Pp.length===0,Pp.length===0)return;Np.append(a("bp-pending-title",`待处理（${Pp.length}）`));let p=C_;for(let b of Pp)Np.append(b.kind==="permission"?mn(b,p):vn(b,p))}function qn(o,p){return`${o??""}::${p}`}function mn(o,p){let b=a("bp-pending-card");b.dataset.pendingKind="permission",b.dataset.pendingId=o.id;let c=a("bp-pending-head");if(c.append($("bp-pending-kind","权限请求"),$("bp-pending-action",o.action||"unknown")),b.append(c),o.message)b.append(a("bp-pending-msg",o.message));let x=Array.isArray(o.resources)?o.resources:[];if(x.length>0){let k=a("bp-pending-resources");for(let h of x)k.append(a("bp-pending-resource",String(h)));b.append(k)}let _=a("bp-pending-actions"),r=N("批准 (once)","bp-btn bp-btn-primary bp-sm");r.addEventListener("click",()=>void Fx(o,{decision:"once"},{nodeId:p}));let f=N("总是允许 (always)","bp-btn bp-sm");f.addEventListener("click",()=>void Fx(o,{decision:"always"},{nodeId:p}));let T=N("拒绝 (reject)","bp-btn bp-btn-danger bp-sm");return T.addEventListener("click",()=>void Fx(o,{decision:"reject"},{nodeId:p})),_.append(r,f,T),b.append(_),b}function lk(o){if(o===void 0||o===null)return"";if(Array.isArray(o))return o.map(String).join(",");return String(o)}function mr(o,p){if(o.hidden)return!1;if(!Array.isArray(o.when)||o.when.length===0)return!0;for(let b of o.when){if(!b||typeof b.key!=="string")continue;let c=lk(p[b.key])===lk(b.value);if(b.op==="eq"&&!c)return!1;if(b.op==="neq"&&c)return!1}return!0}function Bn(o){let p={};for(let b of o)p[b.field.key]=b.read();return p}function Q2(o,p){if(o.type==="boolean")return p.checked;if(o.type==="multiselect")return Array.from(p.selectedOptions).map((c)=>c.value);return p.value}function d2(o,p,b,c){let x=a("bp-form-field");x.dataset.fieldKey=p.key;let _=p.title||p.key,r=b[p.key]!==void 0?b[p.key]:p.default;if(p.type==="external"){if(x.append(a("bp-form-label",`${_}（外部内容，无需填写）`)),p.description)x.append(a("bp-form-desc",p.description));if(typeof p.url==="string"&&p.url){let h=document.createElement("a");h.href=p.url,h.target="_blank",h.rel="noreferrer",h.textContent=p.url,h.className="bp-form-link",x.append(h)}return null}let f;if(p.type==="boolean"){let h=document.createElement("label");h.className="bp-form-check";let O=document.createElement("input");if(O.type="checkbox",O.checked=r===!0,h.append(O,$("",_)),x.append(h),p.description)x.append(a("bp-form-desc",p.description));f=O}else{let h=document.createElement("label");if(h.className="bp-form-label",h.textContent=`${_}${p.required?" *":""}`,x.append(h),p.type==="string"&&Array.isArray(p.options)&&p.options.length>0){let O=document.createElement("select");O.className="bp-input";let A=document.createElement("option");A.value="",A.textContent=p.required?"请选择…":"（不填写）",O.append(A);for(let X of p.options){let C=document.createElement("option");if(C.value=String(X.value),C.textContent=X.label||X.value,X.description)C.title=X.description;O.append(C)}let g=typeof r==="string"?r:"";if(O.value=g,O.value!==g)O.value="";f=O}else if(p.type==="multiselect"){let O=document.createElement("select");O.className="bp-input",O.multiple=!0;let A=Array.isArray(p.options)?p.options:[];O.size=Math.min(Math.max(A.length,2),5);let g=new Set(Array.isArray(r)?r.map(String):[]);for(let X of A){let C=document.createElement("option");if(C.value=String(X.value),C.textContent=X.label||X.value,X.description)C.title=X.description;C.selected=g.has(String(X.value)),O.append(C)}f=O}else if(p.type==="number"||p.type==="integer"){let O=document.createElement("input");if(O.type="number",O.className="bp-input",O.step=p.type==="integer"?"1":"any",typeof p.minimum==="number")O.min=String(p.minimum);if(typeof p.maximum==="number")O.max=String(p.maximum);O.value=typeof r==="number"||typeof r==="string"?String(r):"",f=O}else{let O=document.createElement("input");if(O.type=p.format==="email"?"email":p.format==="uri"?"url":p.format==="date"?"date":p.format==="date-time"?"datetime-local":"text",O.className="bp-input",p.placeholder)O.placeholder=p.placeholder;if(typeof p.minLength==="number")O.minLength=p.minLength;if(typeof p.maxLength==="number")O.maxLength=p.maxLength;O.value=typeof r==="string"?r:"",f=O}if(x.append(f),p.description)x.append(a("bp-form-desc",p.description))}let T;T={field:p,wrap:x,read:()=>Q2(p,f)};let k=()=>{let h=tc.get(o)??{};h[p.key]=T.read(),tc.set(o,h);let O={};for(let A of c)O[A.field.key]=A.read();O[p.key]=T.read();for(let A of c)A.wrap.hidden=!mr(A.field,O)};return f.addEventListener("input",k),f.addEventListener("change",k),c.push(T),T}function j2(o){let p={},b=Bn(o);for(let c of o){let x=c.field;if(!mr(x,b))continue;let _=x.title||x.key,r=b[x.key];if(x.type==="string"){let f=typeof r==="string"?r:r===void 0||r===null?"":String(r);if(f===""){if(x.required)return{answer:p,error:`请填写「${_}」`};continue}p[x.key]=f}else if(x.type==="number"||x.type==="integer"){let f=typeof r==="string"?r.trim():r===void 0||r===null?"":String(r);if(f===""){if(x.required)return{answer:p,error:`请填写「${_}」`};continue}let T=Number(f);if(!Number.isFinite(T))return{answer:p,error:`「${_}」必须是数字`};if(x.type==="integer"&&!Number.isInteger(T))return{answer:p,error:`「${_}」必须是整数`};p[x.key]=T}else if(x.type==="boolean")p[x.key]=r===!0;else if(x.type==="multiselect"){let f=Array.isArray(r)?r.map(String):[];if(f.length===0){if(x.required)return{answer:p,error:`请至少选择一项「${_}」`};continue}p[x.key]=f}else if(typeof r==="string"&&r!=="")p[x.key]=r;else if(x.required)return{answer:p,error:`请填写「${_}」`}}return{answer:p}}function vn(o,p){let b=o.form??{id:o.id,title:o.title??"",fields:[]},c=b.title||o.title||o.id,x=a("bp-pending-card");x.dataset.pendingKind="form",x.dataset.pendingId=o.id;let _=a("bp-pending-head");_.append($("bp-pending-kind","表单"),$("bp-pending-action",c)),x.append(_);let r=qn(p,o.id),f=tc.get(r)??{},T=[],k=a("bp-form-fields"),h=Array.isArray(b.fields)?b.fields:[];for(let C of h){if(!C||typeof C.key!=="string"||C.hidden)continue;let z=d2(r,C,f,T);if(z)k.append(z.wrap)}if(T.length===0)k.append(a("bp-form-desc","这个表单没有可填写的字段，可直接提交。"));let O=Bn(T);for(let C of T)C.wrap.hidden=!mr(C.field,O);x.append(k);let A=a("bp-pending-actions"),g=N("提交","bp-btn bp-btn-primary bp-sm");g.addEventListener("click",()=>{let C=j2(T);if(C.error){let z=`表单「${c}」：${C.error}`;if(p&&!Qo.hidden)vo(z);else M(z,"error");return}Fx(o,{body:{answer:C.answer}},{nodeId:p})});let X=N("取消表单","bp-btn bp-sm");return X.addEventListener("click",()=>void Fx(o,{cancel:!0},{nodeId:p})),A.append(g,X),x.append(A),x}function ek(o,p,b){for(let c of[Np,mb]){if(!c)continue;for(let x of c.querySelectorAll(".bp-pending-card")){if(x.dataset.pendingKind!==o||x.dataset.pendingId!==p)continue;for(let _ of x.querySelectorAll("button, input, select"))_.disabled=b;x.classList.toggle("bp-pending-busy",b)}}}async function Fx(o,p,b={}){let c=b.nodeId!==void 0?b.nodeId:L;if(!c)return;let x=`reply:${o.kind}:${o.id}`;if(w.has(x))return;w.add(x),ek(o.kind,o.id,!0);let _={kind:o.kind,id:o.id,...p};try{let r=await V("POST",`/nodes/${encodeURIComponent(c)}/reply`,_);if(r.status>=200&&r.status<300){if(L===c){if(Pp=Pp.filter((T)=>!(T.kind===o.kind&&T.id===o.id)),sn(),E?.nodes.find((T)=>T.id===c))op()}if(!Qo.hidden)vb=vb.filter((f)=>!(f.nodeId===c&&f.kind===o.kind&&f.id===o.id)),tr(),vo(null);tc.delete(qn(c,o.id)),e()}else{let f=`提交失败：${y(r.json??{},r.status)}`;if(!Qo.hidden)vo(f);else M(f,"error")}}catch(r){let f=`提交失败：${Q(r)}`;if(!Qo.hidden)vo(f);else M(f,"error")}finally{w.delete(x),ek(o.kind,o.id,!1),v()}}function tn(o){return o.status==="running"||o.status==="waiting"||(o.pendingCount??0)>0}function Br(){if(tb=null,c0=null,ec="",Ic=null,Lo)Lo.hidden=!0,Lo.scrollTop=0;if(Zp)Zp.replaceChildren();if(Yp)Yp.textContent="",Yp.classList.remove("bp-placeholder-text");if(r0)r0.textContent="";if(Ip)Ip.hidden=!0}function ln(){if(tb=null,c0=null,ec="",Lo)Lo.hidden=!0;if(Zp)Zp.replaceChildren();if(Yp)Yp.textContent="",Yp.classList.remove("bp-placeholder-text");if(r0)r0.textContent="";if(Ip)Ip.hidden=!0}async function s2(){if(!Qc||J1)return;let o=L;if(!o)return;let p=E?.nodes.find((b)=>b.id===o);if(!p||!tn(p)){if(tb||c0)ln();return}J1=!0;try{let b;try{b=await V("GET",`/nodes/${encodeURIComponent(o)}/live`)}catch{return}if(L!==o)return;if(b.status>=200&&b.status<300&&b.json&&typeof b.json==="object"){if(tb=b.json,c0=o,q2(),tb.status==="idle"&&p.status!=="idle")e()}}finally{J1=!1}}function q2(){let o=tb,p=c0;if(!o||!p||L!==p)return;let b=o.current??{text:"",reasoning:"",tools:[]},c=Array.isArray(b.tools)?b.tools:[],x=typeof b.text==="string"?b.text:"",_=typeof b.reasoning==="string"?b.reasoning:"",r=typeof o.status==="string"?o.status:"";Lo.hidden=!1,Cr.textContent=r==="waiting"?"实时输出（等待批准/答复）":"实时输出";let f=JSON.stringify([p,r,x,_,c.map((h)=>[h.name,h.state,h.detail??""])]);if(f===ec)return;let T=Lo.scrollHeight-Lo.scrollTop-Lo.clientHeight<48;ec=f,Zp.hidden=c.length===0,Zp.replaceChildren();for(let h of c){let O=a("bp-liveout-tool");O.dataset.state=h.state;let A=h.name||"tool";O.textContent=`[tool] ${A} ${h.state}${h.detail?" · "+h.detail:""}`,O.title=O.textContent,Zp.append(O)}Ip.hidden=_==="",r0.textContent=_;let k=!x&&c.length===0&&!_;if(Yp.textContent=k?"等待模型输出…":x,Yp.classList.toggle("bp-placeholder-text",k),T)Lo.scrollTop=Lo.scrollHeight}async function M_(o){let p;try{p=await V("GET",`/nodes/${encodeURIComponent(o)}/messages`)}catch(b){Jx(`服务不可用：${Q(b)}`);return}if(L!==o)return;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.messages))on(o,p.json.messages);else if(p.status===400&&p.json?.error==="no-session")on(o,[]);else if(p.status!==404)M(`读取消息失败：${y(p.json??{},p.status)}`,"error")}function on(o,p){let b=JSON.stringify(p),c=qc===o;if(c&&b===sc)return;let x=!c||cp.scrollHeight-cp.scrollTop-cp.clientHeight<48;if(sc=b,qc=o,cp.replaceChildren(),p.length===0){cp.append(a("bp-msg-empty","还没有消息。点击「运行」让节点开始工作，或在下方发送消息。"));return}for(let _ of p)cp.append(m2(_));if(x)cp.scrollTop=cp.scrollHeight}function m2(o){let p=o.role==="user"||o.role==="assistant"?o.role:"other",b=a(`bp-msg bp-msg-${p}`),c=a("bp-bubble"),x=typeof o.text==="string"?o.text:"",_=Array.isArray(o.tools)?o.tools:[];if(x)c.append(a("bp-msg-text",x));for(let r of _)c.append(a("bp-tool",`[tool] ${r}`));if(!x&&_.length===0)c.append(a("bp-tool","…"));return b.append(c),b}async function Ux(o,p){let b=`${p}:${o}`;if(w.has(b))return;w.add(b),v();let c=E?.nodes.find((f)=>f.id===o),x=p==="run"&&c?.status==="error",_=p==="stop"?"stop":"start",r=p==="stop"?"停止":x?"重试":"启动";try{let f=await V("POST",`/nodes/${encodeURIComponent(o)}/${_}`);if(!(f.status>=200&&f.status<300))M(`${r}失败：${y(f.json??{},f.status)}`,"error")}catch(f){M(`${r}失败：${Q(f)}`,"error")}finally{w.delete(b),v(),e()}}async function pn(o){if(w.has("start-all")||w.has("stop-all"))return;w.add(o),v();let p=o==="start-all"?"全部启动":"全部停止";try{let b=await V("POST",`/${o}`);if(b.status>=200&&b.status<300){let x=((b.json??{}).results??[]).filter((_)=>!_.ok);if(x.length>0){let _=x[0],r=`${_.title??_.id}：${_.error??"失败"}${_.detail?" — "+_.detail:""}`;M(`${p}：${x.length} 个节点失败（${r}）`,"warn",8000)}}else M(`${p}失败：${y(b.json??{},b.status)}`,"error")}catch(b){M(`${p}失败：${Q(b)}`,"error")}finally{w.delete(o),v(),e()}}async function B2(){if(w.has("layout"))return;let p=tx().filter((c)=>{if(V0.has(c.id))return!0;let x=c.position;return!!x&&Number.isFinite(x.x)&&Number.isFinite(x.y)});if(p.length===0){if(V0.clear(),jc="",E)Wo(E);U_(),M("所有节点已经在自动横排布局","ok",2500);return}w.add("layout"),v();let b=0;try{for(let c of p)try{let x=await V("PATCH",`/nodes/${encodeURIComponent(c.id)}`,{position:null});if(x.status>=200&&x.status<300)V0.delete(c.id);else b+=1}catch{b+=1}}finally{if(w.delete("layout"),jc="",v(),b>0)M(`横排：${b} 个节点的位置没能重置（保留原位置）`,"error",6000);else M("已清除手动位置，恢复自动横排布局","ok",3000);await e(),window.setTimeout(()=>U_(),30)}}async function bn(){let o=L;if(!o)return;let p=kp.value.trim();if(!p){kp.focus();return}if(w.has("say"))return;w.add("say"),v();try{let b=await V("POST",`/nodes/${encodeURIComponent(o)}/say`,{text:p});if(b.status>=200&&b.status<300){if(L===o)kp.value="";await M_(o),e()}else M(`发送失败：${y(b.json??{},b.status)}`,"error")}catch(b){M(`发送失败：${Q(b)}`,"error")}finally{w.delete("say"),v()}}function k0(){if(gp===null)return;gp=null,window.clearTimeout(hr),_0.textContent="删除节点",jb.hidden=!0,o0.checked=!1}function en(o){return gp!==null&&gp.nodeId===o&&Date.now()<gp.expireAt}function oa(){window.clearTimeout(hr),hr=window.setTimeout(()=>{let o=gp;if(!o||Date.now()<o.expireAt)return;k0()},Lr+50)}function v2(){if(!gp)return;gp.expireAt=Date.now()+Lr,oa()}function t2(){let o=L;if(!o)return;if(en(o)){let p=o0.checked;k0(),pa(o,p);return}gp={nodeId:o,expireAt:Date.now()+Lr},oa(),o0.checked=!1,jb.hidden=!1,_0.textContent="再点一次确认删除"}async function pa(o,p){let b=`del:${o}`;if(w.has(b))return;w.add(b),v();try{let c=await V("DELETE",`/nodes/${encodeURIComponent(o)}`,{deleteSession:p});if(c.status>=200&&c.status<300){let x=c.json??{};if(typeof x.sessionDeleteError==="string"&&x.sessionDeleteError)M(`节点已移入回收站，但删除 OpenCode 会话失败：${x.sessionDeleteError}`,"warn",8000);if(L===o)qx();if(e(),!Jp.hidden)oc()}else M(`删除失败：${y(c.json??{},c.status)}`,"error")}catch(c){M(`删除失败：${Q(c)}`,"error")}finally{w.delete(b),v()}}function vr(){if(Tp=null,zp=null,hb)hb.hidden=!0,hb.textContent=""}function zx(){if(!hb)return;hb.hidden=!zp,hb.textContent=zp??""}function l2(){let o=L;if(!o)return;let p=E?.nodes.find((b)=>b.id===o);if(!p)return;k0(),Tp=o,zp=null,_p.value=p.title,Rb.value=p.prompt,op(),v(),_p.focus()}function v1(){if(Tp===null)return;Tp=null,zp=null,op(),v()}async function t1(){let o=Tp;if(!o)return;let p=`edit:${o}`;if(w.has(p))return;let b=_p.value.trim();if(!b){zp="节点名称不能为空",zx(),v(),_p.focus();return}w.add(p),zp=null,zx(),v();try{let c=await V("PATCH",`/nodes/${encodeURIComponent(o)}`,{title:b,prompt:Rb.value.trim()}),x=c.json?.node;if(c.status>=200&&c.status<300&&x&&x.id===o){if(Tp===o)Tp=null,zp=null;if(E){let _=E.nodes.map((r)=>r.id===o?{...r,title:x.title,prompt:x.prompt}:r);Wo({...E,nodes:_})}e()}else if(Tp===o)zp=`保存失败：${y(c.json??{},c.status)}`,zx()}catch(c){if(Tp===o)zp=`保存失败：${Q(c)}`,zx()}finally{w.delete(p),v()}}function ba(){if(!lb)return;Dr(lb,`回收站 (${Kr})`),lb.title="打开回收站"}function e2(o){if(typeof o!=="number"||!Number.isFinite(o))return"";let p=new Date(o),b=(c)=>String(c).padStart(2,"0");return`${p.getFullYear()}-${b(p.getMonth()+1)}-${b(p.getDate())} ${b(p.getHours())}:${b(p.getMinutes())}:${b(p.getSeconds())}`}function oT(){Jp.hidden=!1,Ib(),oc()}function l1(){Jp.hidden=!0}async function oc(){let o;try{o=await V("GET","/trash")}catch(p){M(`读取回收站失败：${Q(p)}`,"error");return}if(!(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.items))){M(`读取回收站失败：${y(o.json??{},o.status)}`,"error");return}H0=o.json.items,Kr=H0.length,ba(),Ib()}function Ib(){if(!N0)return;if(N0.replaceChildren(),H0.length===0)N0.append(a("bp-trash-empty","回收站是空的"));else for(let o of H0)N0.append(pT(o));i_.disabled=to||H0.length===0,y0.disabled=to}function pT(o){let p=a("bp-trash-item");p.dataset.trashId=o.id;let b=a("bp-trash-item-head"),c=$("bp-trash-item-title",o.title);c.title=o.title,b.append(c);let x=a("bp-trash-item-meta"),_=$("",`删除时间：${e2(o.deletedAt)}`);_.title=String(o.deletedAt);let r=$("",o.sessionId?"已绑定 OpenCode 会话":"未绑定会话");if(o.sessionId)r.title=o.sessionId;x.append(_,r);let f=a("bp-trash-item-actions"),T=N("恢复","bp-btn bp-btn-primary bp-sm");T.disabled=to,T.addEventListener("click",()=>void bT(o.id));let k=N("彻底删除","bp-btn bp-btn-danger bp-sm");return k.disabled=to,k.addEventListener("click",()=>void xT(o.id)),f.append(T,k),p.append(b,x,f),p}async function bT(o){if(to)return;to=!0,Ib();try{let p=await V("POST",`/trash/${encodeURIComponent(o)}/restore`);if(p.status>=200&&p.status<300)await oc(),e();else M(`恢复失败：${y(p.json??{},p.status)}`,"error")}catch(p){M(`恢复失败：${Q(p)}`,"error")}finally{to=!1,Ib()}}async function xT(o){if(to)return;let p=y0.checked;to=!0,Ib();try{let b=await V("DELETE",`/trash/${encodeURIComponent(o)}`,{deleteSession:p});if(b.status>=200&&b.status<300){let c=b.json??{};if(typeof c.sessionDeleteError==="string"&&c.sessionDeleteError)M(`节点已彻底删除，但删除 OpenCode 会话失败：${c.sessionDeleteError}`,"warn",8000);await oc(),e()}else M(`彻底删除失败：${y(b.json??{},b.status)}`,"error")}catch(b){M(`彻底删除失败：${Q(b)}`,"error")}finally{to=!1,Ib()}}async function cT(){if(to||H0.length===0)return;let o=y0.checked;to=!0,Ib();try{let p=await V("POST","/trash/empty",{deleteSession:o});if(p.status>=200&&p.status<300){let b=p.json??{},c=Array.isArray(b.sessionDeleteErrors)?b.sessionDeleteErrors.length:0;if(c>0)M(`回收站已清空：移除 ${b.removed??0} 个节点，删除 ${b.sessionsDeleted??0} 个会话，${c} 个会话删除失败`,"warn",8000);await oc(),e()}else M(`清空回收站失败：${y(p.json??{},p.status)}`,"error")}catch(p){M(`清空回收站失败：${Q(p)}`,"error")}finally{to=!1,Ib()}}function _T(){if(!b0)return;Dr(b0,`收件箱 (${Un+wn})`),b0.title="打开收件箱（待处理的权限/表单与节点收件）"}function vo(o){if(!J0)return;J0.textContent=o??"",J0.hidden=!o}function zr(){vo(null),Qo.hidden=!1,tr(),z_(),xa()}function e1(){Qo.hidden=!0,vo(null)}async function xa(){if(V1)return;V1=!0;try{let[o,p]=await Promise.allSettled([V("GET","/inbox"),V("GET","/receipts")]),b=!Qo.hidden,c=!1;if(o.status==="rejected"){if(b)vo(`读取收件箱失败：${Q(o.reason)}`)}else{let x=o.value;if(x.status>=200&&x.status<300&&x.json&&Array.isArray(x.json.items))vb=x.json.items,tr(),c=!0;else if(b)vo(`读取收件箱失败：${y(x.json??{},x.status)}`)}if(p.status==="rejected"){if(b)vo(`读取节点收件失败：${Q(p.reason)}`)}else{let x=p.value;if(x.status>=200&&x.status<300&&x.json&&Array.isArray(x.json.receipts))Vp=x.json.receipts,z_(),lr();else if(c&&b)vo(`读取节点收件失败：${y(x.json??{},x.status)}`)}pc()}finally{V1=!1}}function rT(){try{let o=sessionStorage.getItem(An);if(!o)return;let p=JSON.parse(o);if(Array.isArray(p)){for(let b of p)if(typeof b==="string"&&b)dc.add(b)}}catch{}}function fT(){try{sessionStorage.setItem(An,JSON.stringify([...dc]))}catch{}}function kT(){let o=[];for(let p of Vp)o.push({key:`r:${p.id}`,label:_a(p),receipt:p});for(let p of vb){let b=typeof p.nodeNumber==="number"&&p.nodeNumber>0?`N${p.nodeNumber}`:"",c=p.nodeTitle||p.nodeId,x=p.kind==="permission"?"待批准":p.kind==="form"?"待填表":"";o.push({key:`p:${p.nodeId}:${p.kind}:${p.id}`,label:`${b?`${b} `:""}${c}${x?` · ${x}`:""}`,entry:p})}return o}function nT(o){let p=o.receipt?.nodeId??o.entry?.nodeId??"";if(!p)return;let b=E?.nodes.find((x)=>x.id===p);if(!b){M("这条提醒对应的节点不存在或已删除","warn",4000);return}let c=b.directory??jp;if(_o&&_o!==c){if(_o=c,On="",eo="",E)Wo(E)}if(E_(p),(b.pendingCount??0)>0)jn(p)}function ca(){if(!rb||!Qp)return;let o=Qp.querySelector(".bp-float-top");if(!o)return;rb.style.top=`${o.offsetTop+o.offsetHeight+10}px`}function pc(){if(!rb)return;ca();let o=kT(),p=o.filter((x)=>!dc.has(x.key)),b=JSON.stringify([p.map((x)=>[x.key,x.label]),o.map((x)=>x.key)]);if(b===Fk)return;if(Fk=b,p.length===0){rb.hidden=!0,Hx.replaceChildren();return}rb.hidden=!1;let c=p.filter((x)=>x.receipt&&x.receipt.kind==="confirm").length;Or.textContent=`待你 ${p.length}`,o_.textContent=`待确认 ${c}`,o_.hidden=c===0,Hx.replaceChildren();for(let x of p){let _=a("bp-rail-row");_.dataset.railKey=x.key;let r=$("bp-rail-box");r.setAttribute("aria-hidden","true");let f=N("","bp-rail-main"),T=$("bp-rail-label",x.label);T.title=x.label,f.append(T,$("bp-rail-arrow","→")),f.title=`打开 ${x.label}`,f.addEventListener("click",()=>nT(x));let k=N("×","bp-rail-x");k.title="忽略这条提醒（收件箱里仍在）",k.setAttribute("aria-label",`忽略提醒 ${x.label}`),k.addEventListener("click",(h)=>{h.stopPropagation(),dc.add(x.key),fT(),pc()}),_.append(r,f,k),Hx.append(_)}}function tr(){if(!mb)return;let o=JSON.stringify(vb);if(o===Yk)return;if(Yk=o,mb.replaceChildren(),vb.length===0){mb.append(a("bp-inbox-empty","收件箱是空的"));return}for(let p of vb)mb.append(aT(p))}function aT(o){let p=a("bp-inbox-item");p.dataset.inboxNodeId=o.nodeId;let b=a("bp-inbox-item-head"),c=$("bp-inbox-item-title",o.nodeTitle||o.nodeId);return c.title=o.nodeTitle||o.nodeId,b.append(c),p.append(b),p.append(o.kind==="permission"?mn(o,o.nodeId):vn(o,o.nodeId)),p}function _a(o){let p=o.numberLabel??(typeof o.nodeNumber==="number"&&o.nodeNumber>0?`N${o.nodeNumber}`:""),b=o.nodeTitle?`「${o.nodeTitle}」`:"";return`${p}${b}`.trim()||o.nodeId}function z_(){if(!u0)return;let o=JSON.stringify(Vp);if(o===Qk)return;if(Qk=o,O_)O_.textContent=`节点收件（${Vp.length}）`;if(u0.replaceChildren(),Vp.length===0){u0.append(a("bp-inbox-empty","没有待收件的节点消息"));return}for(let p of Vp)u0.append(ra(p))}function ra(o,p=vo){let b=a("bp-receipt-item");b.dataset.receiptId=o.id,b.dataset.kind=o.kind;let c=a("bp-inbox-item-head"),x=_a(o),_=$("bp-receipt-tag",o.kind==="answer"?"答":"定");_.title=o.kind==="answer"?"它在问你，等你回复":"它在等你知晓/确认";let r=$("bp-inbox-item-title",x);r.title=x,c.append(_,r);let f=a("bp-receipt-text",o.text||"（没有文本）");if(o.kind==="answer")f.classList.add("bp-receipt-question");f.title=o.text||"",b.append(c,f);let T=w.has(`receipt:${o.id}`);if(o.kind==="answer"){let k=a("bp-receipt-actions"),h=document.createElement("textarea");h.className="bp-textarea bp-receipt-input",h.rows=1,h.placeholder="回复它…（Ctrl+Enter 发送）",h.setAttribute("aria-label",`回复 ${x}`),h.value=zc.get(o.id)??"";let O=N("回复","bp-btn bp-btn-primary bp-sm"),A=()=>{O.disabled=!h.value.trim()||w.has(`receipt:${o.id}`)};h.addEventListener("input",()=>{zc.set(o.id,h.value),A()});let g=()=>{if(O.disabled)return;hT(o,h,O,p)};O.addEventListener("click",g),h.addEventListener("keydown",(C)=>{if(C.key==="Enter"&&(C.ctrlKey||C.metaKey))C.preventDefault(),g()});let X=a("bp-receipt-quick");for(let C of Nh){let z=N(C,"bp-btn bp-sm bp-receipt-quick-btn");z.title=`把「${C}」填入回复框，可修改后再点「回复」`,z.addEventListener("click",()=>{h.value=C,zc.set(o.id,C),h.focus();let K=h.value.length;try{h.setSelectionRange(K,K)}catch{}A()}),X.append(z)}A(),k.append(h,O),b.append(X,k)}else{let k=a("bp-receipt-actions"),h=N("知道了","bp-btn bp-sm");h.title="看过即完成（待确认收件）",h.disabled=T,h.addEventListener("click",()=>void TT(o,h,p)),k.append(h),b.append(k)}return b}function fa(o){Vp=Vp.filter((p)=>p.id!==o),zc.delete(o),z_(),lr(),pc()}async function hT(o,p,b,c=vo){let x=p.value.trim();if(!x)return;let _=`receipt:${o.id}`;if(w.has(_))return;w.add(_),b.disabled=!0;try{let r=await V("POST",`/nodes/${encodeURIComponent(o.nodeId)}/receipts/reply`,{text:x});if(r.status>=200&&r.status<300)fa(o.id),c(null),e();else c(`回复失败：${y(r.json??{},r.status)}`),b.disabled=!1}catch(r){c(`回复失败：${Q(r)}`),b.disabled=!1}finally{w.delete(_)}}async function TT(o,p,b=vo){let c=`receipt:${o.id}`;if(w.has(c))return;w.add(c),p.disabled=!0;try{let x=await V("POST",`/nodes/${encodeURIComponent(o.nodeId)}/receipts/ack`);if(x.status>=200&&x.status<300)fa(o.id),b(null),e();else b(`确认失败：${y(x.json??{},x.status)}`),p.disabled=!1}catch(x){b(`确认失败：${Q(x)}`),p.disabled=!1}finally{w.delete(c)}}function or(o){if(Sn=o,!D0)return;D0.textContent=o??"",D0.hidden=!o}function ka(o){if(!sb)return;let p=Vp.filter((c)=>c.nodeId===o.id),b=JSON.stringify([o.id,p]);if(b!==Tr){Tr=b,or(null),sb.hidden=p.length===0,Gr.textContent=p.length===1?p[0].kind==="answer"?"待它回话（1）":"待确认 / 待处理（1）":`待它回话 / 待处理（${p.length}）`,a_.replaceChildren();for(let c of p)a_.append(ra(c,or))}else sb.hidden=p.length===0;if(p.length===0)or(null)}function lr(){if(!L)return;let o=E?.nodes.find((p)=>p.id===L);if(o)ka(o)}async function na(){if(L1)return;L1=!0;try{let o=await V("GET","/receipts");if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.receipts))Vp=o.json.receipts,z_(),lr(),pc()}catch{}finally{L1=!1}}function er(o){return o.label??`F${o.number}`}function aa(){if(!x0)return;Dr(x0,`方案 (${Pb.length})`),x0.title="打开待确认方案（提案节点提出的新建 / 修改 / 删除）"}function ib(o){if(!F0)return;F0.textContent=o??"",F0.hidden=!o}function xn(){ib(null),yo.hidden=!1,Up(),P_(!0)}function pr(){yo.hidden=!0,ib(null)}async function P_(o=!1){if(K1)return;K1=!0;try{let p=await V("GET","/proposals");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.proposals))ha(p.json.proposals);else if(!yo.hidden)ib(`读取方案失败：${y(p.json??{},p.status)}`)}catch(p){if(!yo.hidden)ib(`读取方案失败：${Q(p)}`)}finally{K1=!1}}function ha(o){let p=new Set(o.map((c)=>c.id));for(let c of[...Ob.keys()])if(!p.has(c))Ob.delete(c);let b=JSON.stringify(o);if(b===lc)return;if(lc=b,Pb=o,aa(),yo&&!yo.hidden)Up();if(E)Fr(tx())}function Up(){if(!M0)return;if(M0.replaceChildren(),Pb.length===0){M0.append(a("bp-inbox-empty","没有待确认的方案"));return}for(let o of Pb)M0.append(OT(o))}function cn(o,p){if(!p)return"";let b=o.items.find((_)=>_.key===p);if(b)return`${b.kind==="new"?"方案项":"节点"} ${b.key}${b.name?`「${b.name}」`:""}`;let c=Jr(p),x=c!==null?(E?.nodes??[]).find((_)=>_.number===c):void 0;return x?`${x.numberLabel??`N${x.number??0}`}「${x.title}」`:p}function _n(o){return`${o.numberLabel??(o.nodeNumber!==void 0?`N${o.nodeNumber}`:"")}「${o.name??o.targetTitle??""}」`.trim()}function iT(o){let p=a("bp-proposal-items");for(let b of o.items??[]){let c=a("bp-proposal-item");c.dataset.kind=b.kind;let x=a("bp-proposal-item-main");if(b.kind==="new"){let _=b.after?` · 接在 ${cn(o,b.after)}`:" · 接在提案节点下";x.append($("bp-proposal-kind","新建"),$("bp-proposal-item-name",_n(b)),$("bp-agent-badge",`[${b.type??Co}]`)),c.append(x,a("bp-proposal-item-sub",`${(b.description??"").trim()||"（无描述）"}${_}`))}else if(b.kind==="edit"){let _=b.targetTitle??b.name??"",r=b.after?` · 改接在 ${cn(o,b.after)}`:"";x.append($("bp-proposal-kind","修改"),$("bp-proposal-item-name",`${b.numberLabel??""}「${_}」 →「${b.name??""}」`),$("bp-agent-badge",`[${b.type??Co}]`)),c.append(x,a("bp-proposal-item-sub",`${(b.description??"").trim()||"（无描述）"}${r}`))}else x.append($("bp-proposal-kind","删除"),$("bp-proposal-item-name",_n({...b,name:b.targetTitle??b.name}))),c.append(x);p.append(c)}return p}function OT(o){let p=a("bp-proposal-card");p.dataset.proposalId=o.id;let b=a("bp-proposal-head"),c=o.proposerNumber!==void 0?`N${o.proposerNumber}「${o.proposerTitle??""}」`:o.proposerTitle??o.proposerNodeId,x=a("bp-proposal-title",`方案 ${er(o)} · 由 ${c} 提出`);x.title=x.textContent??"",b.append(x),p.append(b);let _=Ob.get(o.id);if(_){if(p.append(ST(o,_)),_.error)p.append(a("bp-proposal-error",_.error));return p}let r=a("bp-proposal-actions"),f=w.has(`proposal:${o.id}`),T=N("编辑","bp-btn bp-sm");T.disabled=f,T.title="改名字/简介/类型/接在谁后面，撤掉某项，或添加新节点",T.addEventListener("click",()=>gT(o));let k=N("确认","bp-btn bp-btn-primary bp-sm");k.disabled=f,k.addEventListener("click",()=>void fn(o,"confirm"));let h=N("拒绝","bp-btn bp-btn-danger bp-sm");return h.disabled=f,h.addEventListener("click",()=>void fn(o,"reject")),r.append(T,k,h),p.append(r),p.append(iT(o)),p}function gT(o){let p={items:(o.items??[]).map((b)=>({key:b.key,kind:b.kind,...b.nodeId?{nodeId:b.nodeId}:{},...b.nodeNumber!==void 0?{nodeNumber:b.nodeNumber}:{},name:b.kind==="delete"?b.targetTitle??b.name??"":b.name??"",type:b.type??"",description:b.description??"",after:b.after??""})),error:null,busy:!1};Ob.set(o.id,p),ib(null),Up()}function AT(o){Ob.delete(o),ib(null),Up()}function UT(o){let p=new Set(o.map((b)=>b.key));for(let b=1;;b+=1){let c=`n${b}`;if(!p.has(c))return c}}function wT(o){let p=Ob.get(o);if(!p||p.busy)return;let b=Array.isArray(s)&&s.length>0?s[0].id:Co;p.items.push({key:UT(p.items),kind:"new",name:"",type:b,description:"",after:""}),p.error=null,Up()}function rn(o,p){let b=Ob.get(o);if(!b||b.busy)return;let[c]=b.items.splice(p,1);if(c&&c.kind==="new"){for(let x of b.items)if(x.after===c.key)x.after=""}b.error=null,Up()}function ST(o,p){let b=a("bp-proposal-editor"),c=p.items,x=c.filter((g)=>g.kind==="new").map((g)=>g.key),_=(E?.nodes??[]).filter((g)=>!o.directory||(g.directory??jp)===o.directory),r=p.items.length!==(o.items??[]).length,f=a("bp-proposal-editor-head");f.append(a("bp-proposal-hint","可改名字、简介、类型、接在谁后面；「撤除」删掉这一项；保存后生效（方案仍待确认）。"));let T=a("bp-proposal-actions"),k=N(p.busy?"保存中…":"保存方案","bp-btn bp-btn-primary bp-sm");k.disabled=p.busy,k.addEventListener("click",()=>void RT(o,p));let h=N("取消","bp-btn bp-sm");if(h.disabled=p.busy,h.addEventListener("click",()=>AT(o.id)),T.append(k,h),f.append(T),b.append(f),c.length===0)b.append(a("bp-inbox-empty","方案里没有项了，添加一个或取消编辑"));c.forEach((g,X)=>{let C=a("bp-proposal-edit-item");C.dataset.kind=g.kind;let z=a("bp-proposal-item-main"),K=g.kind==="new"?"新建":g.kind==="edit"?"修改":"删除";if(z.append($("bp-proposal-kind",K)),g.kind==="delete"){z.append($("bp-proposal-item-name",`${g.nodeNumber!==void 0?`N${g.nodeNumber} `:""}「${g.name}」`));let Z=N("撤除","bp-btn bp-btn-danger bp-sm");Z.disabled=p.busy,Z.addEventListener("click",()=>rn(o.id,X)),z.append(Z),C.append(z),b.append(C);return}if(g.kind==="edit"&&g.nodeNumber!==void 0)z.append($("bp-proposal-item-name",`N${g.nodeNumber}`));else if(g.kind==="new"&&g.key)z.append($("bp-proposal-item-key",`方案项 ${g.key}`));let m=N("撤除","bp-btn bp-btn-danger bp-sm");m.disabled=p.busy,m.title="从方案里撤掉这一项",m.addEventListener("click",()=>rn(o.id,X)),z.append(m),C.append(z);let J=a("bp-proposal-edit-grid"),F=document.createElement("input");F.type="text",F.className="bp-input",F.placeholder="名字",F.value=g.name,F.disabled=p.busy,F.setAttribute("aria-label","名字"),F.addEventListener("input",()=>{g.name=F.value}),J.append(ro("名字",F));let d=document.createElement("select");d.className="bp-input",d.disabled=p.busy,d.setAttribute("aria-label","类型");let $o=[...Array.isArray(s)?s:[]];if(g.type&&!$o.some((Z)=>Z.id===g.type))$o.unshift({id:g.type,name:g.type});if($o.length===0)$o.push({id:g.type||Co,name:g.type||Co});for(let Z of $o){let j=document.createElement("option");j.value=Z.id,j.textContent=ex(Z),d.append(j)}d.value=g.type||$o[0].id,g.type=d.value,d.addEventListener("change",()=>{g.type=d.value}),J.append(ro("类型",d));let ho=document.createElement("input");ho.type="text",ho.className="bp-input",ho.placeholder="简介（不超过 25 字）",ho.value=g.description,ho.disabled=p.busy,ho.setAttribute("aria-label","简介"),ho.addEventListener("input",()=>{g.description=ho.value}),J.append(ro("简介",ho));let oo=document.createElement("select");oo.className="bp-input",oo.disabled=p.busy,oo.setAttribute("aria-label","接在谁后面");let wo=document.createElement("option");wo.value="",wo.textContent=g.kind==="edit"?"不改父节点":"接在提案节点下（默认）",oo.append(wo);for(let Z of x){if(Z===g.key)continue;let j=c.find((G)=>G.key===Z),R=document.createElement("option");R.value=Z,R.textContent=`方案项 ${Z}${j?.name?`「${j.name}」`:""}`,oo.append(R)}for(let Z of _){if(g.kind==="edit"&&Z.id===g.nodeId)continue;let j=Z.numberLabel??(typeof Z.number==="number"?`N${Z.number}`:Z.id),R=document.createElement("option");R.value=j,R.textContent=`${j}「${Z.title}」`,oo.append(R)}if(g.after&&![...oo.options].some((Z)=>Z.value===g.after)){let Z=document.createElement("option");Z.value=g.after;let j=Jr(g.after),R=j!==null?_.find((G)=>G.number===j):_.find((G)=>G.id===g.after);Z.textContent=R?`${R.numberLabel??`N${R.number??0}`}「${R.title}」`:g.after,oo.append(Z)}oo.value=g.after,oo.addEventListener("change",()=>{g.after=oo.value}),J.append(ro(g.kind==="edit"?"改接在":"接在",oo)),C.append(J),b.append(C)});let O=N("+ 添加节点项","bp-btn bp-sm");O.disabled=p.busy,O.addEventListener("click",()=>wT(o.id));let A=a("bp-proposal-actions");if(A.append(O),r)A.append($("bp-proposal-dirty","有改动未保存"));return b.append(A),b}function ET(o){return o.items.map((p)=>{let b={key:p.key,kind:p.kind};if(p.nodeId)b.nodeId=p.nodeId;if(p.nodeNumber!==void 0)b.nodeNumber=p.nodeNumber;if(p.kind==="delete")return b;if(b.name=p.name.trim(),b.type=p.type,b.description=p.description.trim(),p.after)b.after=p.after;return b})}async function RT(o,p){if(p.busy)return;p.busy=!0,p.error=null,Up();try{let b=await V("PATCH",`/proposals/${encodeURIComponent(o.id)}`,{items:ET(p)});if(b.status>=200&&b.status<300&&b.json?.ok===!0&&b.json.proposal){Ob.delete(o.id);let c=b.json.proposal;lc="",ha(Pb.map((x)=>x.id===o.id?c:x)),M(`方案 ${er(c)} 已保存`,"ok",3000),P_(!0),e()}else p.busy=!1,p.error=`保存失败：${y(b.json??{},b.status)}`,Up()}catch(b){p.busy=!1,p.error=`保存失败：${Q(b)}`,Up()}}async function fn(o,p){let b=`proposal:${o.id}`;if(w.has(b))return;w.add(b),Ob.delete(o.id),ib(null),Up();let c=p==="confirm"?"确认":"拒绝";try{let x=await V("POST",`/proposals/${encodeURIComponent(o.id)}/${p}`);if(x.status>=200&&x.status<300&&x.json?.ok===!0){let _=Array.isArray(x.json.created)?x.json.created.length:0,r=Array.isArray(x.json.updated)?x.json.updated.length:0,f=Array.isArray(x.json.deleted)?x.json.deleted.length:0,T=p==="confirm"?`（新建 ${_} · 修改 ${r} · 删除 ${f}）`:"";if(M(`方案 ${er(o)} 已${c}${T}`,"ok",5000),Pb=Pb.filter((k)=>k.id!==o.id),lc="",aa(),!yo.hidden)Up();if(E)Fr(tx());P_(!0),Vb(!0),e()}else ib(`${c}失败：${y(x.json??{},x.status)}`)}catch(x){ib(`${c}失败：${Q(x)}`)}finally{if(w.delete(b),!yo.hidden)Up()}}var vx=20;function W_(o){let p=o&&typeof o==="object"?o:{},b=p.defaultModel&&typeof p.defaultModel==="object"?p.defaultModel:null,c=Array.isArray(p.templates)?p.templates:[];return{defaultAgent:typeof p.defaultAgent==="string"&&p.defaultAgent?p.defaultAgent:Co,defaultModel:b&&typeof b.providerID==="string"&&typeof b.id==="string"?{providerID:b.providerID,id:b.id,...b.variant?{variant:b.variant}:{}}:null,templates:c.filter((x)=>x&&typeof x.name==="string"&&typeof x.prompt==="string").map((x)=>({name:x.name,prompt:x.prompt}))}}function I_(o=!1){if(ix)return ix;if(Uo&&!o)return Promise.resolve();return ix=(async()=>{try{let p=await V("GET","/settings");if(p.status>=200&&p.status<300&&p.json&&p.json.settings&&typeof p.json.settings==="object")Uo=W_(p.json.settings),eo="",wp()}catch{}finally{ix=null}})(),ix}function W0(){if(!Q0)return;Q0.hidden=!$b,Q0.textContent=$b??""}function n0(){if(!Op)return;let o=Op.querySelectorAll(".bp-template-row").length;g_.disabled=fp||o>=vx,jx.disabled=fp,jx.textContent=fp?"保存中…":"保存",z0.disabled=fp;for(let p of Op.querySelectorAll("input, textarea, button"))p.disabled=fp;Op.classList.toggle("bp-pending-busy",fp)}function Ta(o){np.replaceChildren();let p=Array.isArray(s)?s:null;if(p&&p.length>0){np.disabled=!1;for(let b of p){let c=document.createElement("option");c.value=b.id,c.textContent=ex(b),c.title=`节点类型（OpenCode agent）：${b.id}`,np.append(c)}}else np.disabled=!0;if(!p||!p.some((b)=>b.id===o)){let b=document.createElement("option");b.value=o,b.textContent=Ap!==null&&!p?`${o}（列表加载失败）`:o,np.append(b)}np.value=o}function ia(o){Mo.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="跟随 OpenCode（不设置）",Mo.append(p);let b=Array.isArray(Oo)?Oo:null;if(b){Mo.disabled=!1;for(let x of b){let _=document.createElement("option");_.value=m0(x),_.textContent=Yr(x),_.title=`${x.providerID}/${x.id}`,Mo.append(_)}}else Mo.disabled=!0,p.textContent=Fp!==null?"模型列表加载失败":"加载模型列表中…";let c=o?m0(o):"";if(o&&!Wb(o)){let x=document.createElement("option");if(x.value=c,x.textContent=`${o.providerID} / ${o.id}`,Array.isArray(Oo))x.title="这个模型不在当前列表里，新建节点时会回落到 OpenCode 默认模型";Mo.append(x)}if(Mo.value=c,Mo.value!==c)Mo.value="";Oa(o?.variant??"")}function Oa(o=""){let p=Hb(Mo.value),b=Wb(p),c=b&&Array.isArray(b.variants)?b.variants:[];ap.replaceChildren();let x=document.createElement("option");x.value="",x.textContent="默认",ap.append(x);for(let _ of c){let r=document.createElement("option");r.value=_.id,r.textContent=_.id,ap.append(r)}if(o&&!c.some((_)=>_.id===o)){let _=document.createElement("option");_.value=o,_.textContent=o,ap.append(_)}ap.value=o,ap.disabled=!p||!b||c.length===0&&!o}function ga(){let o=Hb(Mo.value);if(!o)return null;let p=ap.value||void 0;return p?{...o,variant:p}:o}function Aa(){Ta(np.value||dr()),ia(ga())}function Ua(o="",p=""){let b=a("bp-template-row"),c=a("bp-template-row-head"),x=document.createElement("input");x.type="text",x.className="bp-input bp-template-name",x.placeholder="模板名称",x.maxLength=80,x.autocomplete="off",x.value=o,x.setAttribute("aria-label","模板名称");let _=N("删除","bp-btn bp-btn-danger bp-sm");_.title="删除这条模板（保存后生效）",_.addEventListener("click",()=>{b.remove(),n0()}),c.append(x,_);let r=document.createElement("textarea");return r.className="bp-textarea bp-template-prompt",r.rows=3,r.placeholder="模板内容：选中后原样填入新节点的「任务描述」，仍可修改",r.value=p,r.setAttribute("aria-label","模板内容"),b.append(c,r),b}function GT(){Op.querySelector(".bp-trash-empty")?.remove();let o=Ua();Op.append(o),n0(),o.querySelector(".bp-template-name")?.focus()}function CT(){let o=Uo??{defaultAgent:Co,defaultModel:null,templates:[]};if(Ta(o.defaultAgent),ia(o.defaultModel),Op.replaceChildren(),o.templates.length===0)Op.append(a("bp-trash-empty","还没有模板。点「添加模板」新建一条。"));else for(let p of o.templates)Op.append(Ua(p.name,p.prompt));n0()}async function wa(){if($b=null,W0(),mo.hidden=!1,fp=!0,n0(),await I_(!0),fp=!1,mo.hidden)return;if(!Uo){$b="读取设置失败：服务不可用",W0(),n0();return}if(CT(),!xb||Fp!==null)lx(!0);if(!Wp||Ap!==null)v0(!0)}function br(){if(fp)return;mo.hidden=!0}function $T(){let o=[];for(let p of Op.querySelectorAll(".bp-template-row")){let b=(p.querySelector(".bp-template-name")?.value??"").trim(),c=p.querySelector(".bp-template-prompt")?.value??"";o.push({name:b,prompt:c})}return{defaultAgent:np.value||dr(),defaultModel:ga(),templates:o}}async function XT(){if(fp)return;let o=$T(),p=o.templates.filter((b)=>b.name||b.prompt.trim());if(p.length>vx){$b=`模板最多 ${vx} 条（当前 ${p.length} 条）`,W0();return}fp=!0,$b=null,W0(),n0();try{let b=await V("PATCH","/settings",{defaultAgent:o.defaultAgent,defaultModel:o.defaultModel,templates:p});if(b.status>=200&&b.status<300&&b.json?.settings&&typeof b.json.settings==="object"){Uo=W_(b.json.settings),mo.hidden=!0,eo="",wp(),M("设置已保存","ok",3000);return}$b=`保存失败：${y(b.json??{},b.status)}`,W0()}catch(b){$b=`保存失败：${Q(b)}`,W0()}finally{fp=!1,n0()}}function NT(){let o=[];for(let b of Array.isArray(sp)?sp:[])if(b.directory&&!o.includes(b.directory))o.push(b.directory);for(let b of E?.nodes??[]){let c=b.directory??jp;if(c&&!o.includes(c))o.push(c)}let p=hp||jp;if(!o.includes(p))o.push(p);if(_o&&!o.includes(_o))o.push(_o);return o}function uT(){let o=NT();Ko.replaceChildren();for(let b of o){let c=document.createElement("option");c.value=b,c.textContent=`${s0(b)} — ${b}`,c.title=b,Ko.append(c)}let p=un(o);if(Ko.value=p,Ko.value!==p)Ko.value=o[0]??"";Xb=Ko.value}function Hp(o,p="ok"){if(!Gb)return;if(Gb.hidden=!o,Gb.textContent=o??"",o)Gb.dataset.kind=p;else delete Gb.dataset.kind}function B0(o){X_=o,Ko.disabled=o,Fo.disabled=o,sx.disabled=o,P0.disabled=o,sx.textContent=o?"保存中…":"保存"}async function Sa(o){Xb=o,Yx=null,Fo.value="",Hp(null);let p;try{p=await V("GET",`/project-memory?directory=${encodeURIComponent(o)}`)}catch(b){if(Xb===o)Hp(`读取失败：${Q(b)}`,"error");return}if(Bo.hidden||Xb!==o||Yx!==null)return;if(p.status>=200&&p.status<300&&p.json&&typeof p.json.content==="string"){if(Fo.value=p.json.content,p.json.exists!==!0)Hp("该项目还没有项目记忆；写好内容后点「保存」即可创建。","ok")}else Hp(`读取失败：${y(p.json??{},p.status)}`,"error")}async function MT(){if(Bo.hidden===!1)return;if(Bo.hidden=!1,Xb="",uT(),B0(!0),await Sa(Ko.value),!Bo.hidden)B0(!1),window.setTimeout(()=>Fo.focus(),0);Vb(!0)}async function zT(o){if(!o||o===Xb||X_)return;B0(!0);try{await Sa(o)}finally{if(!Bo.hidden)B0(!1)}}async function PT(){if(X_)return;let o=Ko.value||Xb;if(!o){Hp("没有可保存的项目目录","error");return}let p=Fo.value;B0(!0),Hp(null);try{let b=await V("PUT","/project-memory",{directory:o,content:p});if(b.status>=200&&b.status<300&&b.json?.ok===!0)Yx=null,Xb=o,Hp("已保存（节点下次开场会自动带上）","ok");else Hp(`保存失败：${y(b.json??{},b.status)}`,"error")}catch(b){Hp(`保存失败：${Q(b)}`,"error")}finally{B0(!1)}}function xr(){if(X_)return;Bo.hidden=!0,Yx=null}async function WT(o,p){try{let b=await V("GET",`/project-memory?directory=${encodeURIComponent(o)}`);if(b.status<200||b.status>=300||!b.json||typeof b.json.content!=="string"){M(`节点已创建；项目 brief 读取失败：${y(b.json??{},b.status)}`,"warn",6000);return}if(b.json.exists===!0&&String(b.json.content).trim()!==""){M("节点已创建；该项目已有项目记忆，brief 未覆盖（可在「项目 brief」里编辑）","warn",6000);return}let c=await V("PUT","/project-memory",{directory:o,content:p});if(c.status>=200&&c.status<300&&c.json?.ok===!0)M("节点已创建，项目 brief 已写入","ok",4000);else M(`节点已创建；项目 brief 写入失败：${y(c.json??{},c.status)}`,"warn",6000)}catch(b){M(`节点已创建；项目 brief 写入失败：${Q(b)}`,"warn",6000)}}function kn(){Zo.replaceChildren();let o=document.createElement("option");o.value="",o.textContent="不使用模板",Zo.append(o);let p=Uo?.templates??[];for(let b=0;b<p.length;b+=1){let c=document.createElement("option");c.value=String(b),c.textContent=p[b].name,c.title=p[b].prompt,Zo.append(c)}Zo.disabled=p.length===0,Zo.value=""}function Pr(){let o=Uo?.templates?.[Number(Zo.value)];if(!o)return;_b.value=o.prompt}function nn(o){if(!o)return;if(![...zo.options].some((p)=>p.value===o)){let p=document.createElement("option");p.value=o,p.textContent=`${s0(o)} — ${o}`,p.title=o,zo.append(p)}zo.value=o}function Fc(o={}){Ea(),rp.value="",_b.value="",ep.value="",yx.textContent="新建节点",qb.hidden=!0,qb.textContent="",Mn();let p=typeof o.parentId==="string"&&o.parentId?o.parentId:"",b=p?E?.nodes.find((c)=>c.id===p):void 0;if(b){let c=b.directory??jp;nn(c);let x=`${Bb(b)}「${b.title}」`;yx.textContent=`新建节点 · 接在 ${x} 后面`,qb.textContent=`接在 ${x} 后面`,qb.hidden=!1}else if(o.directory)nn(o.directory);if(IT(),dp.value=b?b.id:"",dp.value!==(b?b.id:""))dp.value="";if(kn(),Sb=typeof o.templateIndex==="number"&&o.templateIndex>=0?o.templateIndex:null,Sb!==null&&Uo?.templates?.[Sb])Zo.value=String(Sb),Pr();if(Bk(),tk(),qo.hidden=!1,window.setTimeout(()=>rp.focus(),0),!xb||Fp!==null)lx(!0);if(!Wp||Ap!==null)v0(!0);if(!Uo)I_().then(()=>{if(qo.hidden)return;if(mx===null)tk();if(f0.key===""&&f0.variant==="")Bk();if(Zo.value===""){if(kn(),Sb!==null&&Uo?.templates?.[Sb])Zo.value=String(Sb),Pr()}})}function Zc(){qo.hidden=!0,Sb=null}function Ea(){p0.hidden=!0,p0.textContent=""}function cr(o){p0.hidden=!1,p0.textContent=o}function IT(){let o=[...E?.nodes??[]].sort((c,x)=>c.createdAt-x.createdAt);dp.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="无（独立节点）",dp.append(p);let{placed:b}=yr(o);for(let c of o){let x=document.createElement("option");x.value=c.id;let _=b.get(c.id)?.depth??0;x.textContent=`${"  ".repeat(_)}${_>0?"↳ ":""}${c.title}`,dp.append(x)}}async function _r(){if(w.has("create"))return;let o=rp.value.trim();if(!o){cr("请填写节点名称"),rp.focus();return}Ea(),w.add("create"),dx.disabled=!0;try{let p={title:o,prompt:_b.value.trim(),parentId:dp.value||null,directory:zo.value||hp||jp},b=$2();if(b)p.agent=b;let c=S2();if(c)p.model=c;let x=await V("POST","/nodes",p),_=x.json&&x.json.node&&typeof x.json.node.id==="string"?x.json.node.id:null,r=ep.value.trim();if(x.status>=200&&x.status<300&&_){Zc();let f=x.json.node,T=E?.nodes??[],k=T.some((h)=>h.id===_)?T:[...T,{...f,status:f.status??"idle"}];if(Wo({nodes:k,liveCount:E?.liveCount??0}),E_(_),e(),r)WT(String(p.directory??""),r)}else cr(`创建失败：${y(x.json??{},x.status)}`)}catch(p){cr(`创建失败：${Q(p)}`)}finally{w.delete("create"),dx.disabled=!1}}mh();})();
