(()=>{var I="openchamber.sdk",P=1;var u0=`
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
`;function Bx(o){let p=o.documentElement;if(p.hasAttribute("data-oc-scrollbar-activity"))return;p.setAttribute("data-oc-scrollbar-activity","");let b=new WeakMap;o.addEventListener("scroll",(c)=>{let _=c.target===o?p:c.target;if(!(_ instanceof Element))return;if(!_.hasAttribute("data-oc-scrolling"))_.setAttribute("data-oc-scrolling","");let r=b.get(_);if(r!==void 0)clearTimeout(r);b.set(_,setTimeout(()=>{b.delete(_),_.removeAttribute("data-oc-scrolling")},1000))},{capture:!0,passive:!0})}var ak=`(${Bx.toString()})(document);`;var W0=128,L0=65536;var __=128;var r_=65536;var tp=1024;var hc=1024;class U extends Error{code;constructor(o,p){super(p);this.name="HostRequestError",this.code=o}}var bo=(o,p=1024)=>{if(!o.trim()||o.length>p)throw new U("HOST_REJECTED",`Identity must contain 1 to ${p} characters.`)};var tx=8000,vx=192000,lx=120000;var Tk=(o)=>{let p=[],b=0,c=0;return{push:(_)=>{p.push(_),c+=_.length;while(c-b>o&&p.length>1){let r=p.shift();c-=r?.length??0,b=0}},pull:(_)=>{let r=0;while(r<_.length&&p.length>0){let x=p[0],f=Math.min(_.length-r,x.length-b);if(_.set(x.subarray(b,b+f),r),r+=f,b+=f,b>=x.length)p.shift(),c-=x.length,b=0}_.fill(0,r)},clear:()=>{p.length=0,b=0,c=0}}},ex=({isEnabled:o,envelope:p,nextId:b,send:c,postClose:_})=>{let r=null;return{open:async()=>{if(r)throw new U("HOST_REJECTED","The microphone is already open in this frame.");if(!o())throw new U("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let n=globalThis.AudioContext;if(!(n instanceof Function))throw new U("UNSUPPORTED","This frame has no Web Audio.");let T=new n;if(T.sampleRate<tx||T.sampleRate>vx)throw T.close().catch(()=>{return}),new U("UNSUPPORTED",`Audio at ${T.sampleRate} Hz is not supported.`);let E=T.state==="suspended"?T.resume().catch(()=>{return}):void 0,S=Tk(Math.round(T.sampleRate/4)),A=T.createScriptProcessor(1024,1,1);A.onaudioprocess=(Z)=>S.pull(Z.outputBuffer.getChannelData(0));let M=T.createMediaStreamDestination();A.connect(M);let G=new Set,W={queue:S,endedListeners:G,release:()=>{A.onaudioprocess=null,A.disconnect(),S.clear();for(let Z of M.stream.getTracks())Z.stop();T.close().catch(()=>{return})}};r=W;try{let Z=await c({...p,type:"microphone-open",id:b(),payload:{sampleRate:T.sampleRate}},lx);if(!Z||!("opened"in Z)||Z.opened!==!0)throw new U("HOST_REJECTED","Host did not open the microphone.");if(await E,r!==W)throw new U("DISCONNECTED","The microphone closed while it was opening.")}catch(Z){if(r===W)r=null;throw W.release(),_(),Z}return{stream:M.stream,close:()=>{if(r!==W)return;r=null,W.release(),_()},onEnded:(Z)=>{return G.add(Z),()=>{G.delete(Z)}}}},handleMessage:(n)=>{if(n.type==="microphone-audio"){r?.queue.push(n.payload.samples);return}let T=r;if(!T)return;r=null,T.release();for(let E of T.endedListeners)try{E(n.payload.reason)}catch(S){console.error(S)}},release:()=>{if(!r)return;_(),r.release(),r=null}}};var cf=/^[a-z][a-z0-9-]{0,39}$/;var of=(o)=>Object(o)===o&&!Array.isArray(o),H0=(o,p)=>Object.keys(o).every((b)=>p.includes(b)),pf=(o)=>String(o)===o&&o.length>=1&&o.length<=60,bf=(o)=>String(o)===o&&o.length>=1&&o.length<=80,_f=(o)=>{if(!Array.isArray(o)||o.length>4)return!1;let p=new Set;for(let b of o){if(!of(b)||!cf.test(b.id)||!pf(b.label))return!1;if(b.disabled!==void 0&&b.disabled!==!0&&b.disabled!==!1)return!1;if(p.has(b.id))return!1;if(p.add(b.id),b.kind==="button"){if(!H0(b,["kind","id","label","disabled"]))return!1;continue}if(b.kind!=="select"||!H0(b,["kind","id","label","value","options","disabled"]))return!1;if(!bf(b.value)||!Array.isArray(b.options)||b.options.length<1||b.options.length>16)return!1;let c=new Set;for(let _ of b.options){if(!of(_)||!H0(_,["value","label"])||!bf(_.value)||!pf(_.label)||c.has(_.value))return!1;c.add(_.value)}if(!c.has(b.value))return!1}return!0};var x_=60,rf=(o)=>{if(o===null||o===void 0)return{ok:!0,summary:null};if(typeof o!=="string")return{ok:!1,message:`Status summary must be a string of 1 to ${x_} characters, or null.`};let p=o.trim();if(p.length===0)return{ok:!0,summary:null};if(p.length>x_)return{ok:!1,message:`Status summary must be at most ${x_} characters.`};return{ok:!0,summary:p}},xf=(o,p,b,c)=>({setStatusSummary:(_)=>{let r=c();if(r===void 0)return b("UNSUPPORTED","This host does not support status summaries.");let x=rf(_);if(!x.ok)return b("HOST_REJECTED",x.message);return o({channel:I,v:P,type:"status-summary",id:p(),payload:{summary:x.summary,scope:r}})}});var ff=["{id}","{segment}","{segments+}"];var Zh=new Set(ff);var nf=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var dh=new Set(nf);var f_=20000000,n_=256;var V0=(o)=>("bytes"in o)?o.bytes.byteLength:o.content.length,kf=(o,p)=>{if(o.path!==p.path||o.readOnly!==p.readOnly)return!1;if(o.encoding==="text"||p.encoding==="text")return o.encoding==="text"&&p.encoding==="text"&&o.content===p.content;if(o.bytes.byteLength!==p.bytes.byteLength)return!1;for(let b=0;b<o.bytes.byteLength;b+=1)if(o.bytes[b]!==p.bytes[b])return!1;return!0};var Tf=128,hf=256,Of=86400000,af=(o,p)=>String(o)===o&&o.length>0&&o.length<=p,K0=(o)=>o!==null&&o!==void 0&&Object(o)===o&&af(o.providerID,Tf)&&af(o.modelID,hf),Gk=(o)=>Boolean(o&&"model"in o&&(o.model===null||K0(o.model))),Ef=(o,p,b,c)=>({pickModel:async(_={})=>{if(!c())return b("UNSUPPORTED","This OpenChamber cannot show its model picker to extensions.");let r=_.current;if(r!==void 0&&!K0(r))return b("HOST_REJECTED","current needs a providerID and a modelID.");let x=await o({channel:I,v:P,type:"pick-model",id:p(),payload:r?{current:{providerID:r.providerID,modelID:r.modelID}}:{}},Of);if(!Gk(x))return b("HOST_REJECTED","Host did not return a model choice.");return x.model}});var D0=120,y0=500,J0=128,Af=(o)=>Boolean(o&&"delivered"in o&&(o.delivered===!0||o.delivered===!1&&("reason"in o)&&o.reason==="extension-disabled")),Sf=(o,p,b,c)=>({notify:async(_)=>{if(!c())return b("UNSUPPORTED","This host does not support extension notifications.");let r=_.title.trim();if(!r||r.length>D0)return b("HOST_REJECTED",`Notification title must contain 1 to ${D0} characters.`);let x={title:r};if(_.body!==void 0){let a=_.body.trim();if(!a||a.length>y0)return b("HOST_REJECTED",`Notification body must contain 1 to ${y0} characters.`);x.body=a}if(_.tag!==void 0){let a=_.tag.trim();if(!a||a.length>J0)return b("HOST_REJECTED",`Notification tag must contain 1 to ${J0} characters.`);x.tag=a}if(_.showWhenFocused!==void 0)x.showWhenFocused=_.showWhenFocused;let f=await o({channel:I,v:P,type:"notify",id:p(),payload:x});if(!Af(f))return b("HOST_REJECTED","Host did not return a notification result.");return f}});var Uf=/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;var $k=new Set(["prototype","constructor"]),k_=(o)=>o!==null&&o!==void 0&&Object(o)!==o&&String(o)===o,Y0=(o)=>o===!0||o===!1,Nk=(o)=>k_(o)||Number.isFinite(o)||Y0(o);var Wb=(o)=>k_(o)&&Uf.test(o)&&!$k.has(o);var gf=(o)=>{if(o===null||o===void 0||Array.isArray(o)||Object(o)!==o)return!1;let p=Object.getPrototypeOf(o);return p===null||p===Object.prototype},Lb=(o)=>{if(!gf(o))return!1;let p=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,b])=>b.enumerable);if(p.length>32)return!1;if(!p.every(([b,c])=>("value"in c)&&Wb(b)&&Nk(c.value)))return!1;return new TextEncoder().encode(JSON.stringify(o)).byteLength<=65536},F0=(o)=>{if(!gf(o))return!1;let p=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,b])=>b.enumerable);for(let[b,c]of p){if(!("value"in c))return!1;if(b==="options"){if(c.value!==void 0&&!Lb(c.value))return!1}else if(b==="unset"){if(c.value!==void 0){if(!Array.isArray(c.value)||c.value.length>32)return!1;if(!c.value.every((_)=>k_(_)&&Wb(_)))return!1}}else if(b==="replace"){if(c.value!==void 0&&!Y0(c.value))return!1}else return!1}return!0},Mk=(o)=>Array.isArray(o)&&o.length<=32&&o.every((p)=>k_(p)&&Wb(p)),a_=(o)=>Boolean(o&&"kind"in o&&o.kind==="opencode-plugin-options"&&Lb(o.options)&&Mk(o.secretsSet)&&(o.applied===void 0||Y0(o.applied)));var wf={channel:I,v:P},Rf=(o)=>o.applied===void 0?{options:o.options,secretsSet:o.secretsSet}:{options:o.options,secretsSet:o.secretsSet,applied:o.applied},Xk=(o)=>{if(Array.isArray(o))return!1;let p=Object.getPrototypeOf(o);return p===null||p===Object.prototype},Ik=(o)=>Object(o)!==o&&String(o)===o,Cf=({send:o,nextId:p,refuse:b,hostSupportsOptions:c,emit:_})=>{let r=new Set,x=null;return{calls:{getOpenCodePluginOptions:async()=>{if(!c())return b("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");let a=await o({...wf,type:"opencode-plugin-options-get",id:p()});if(!a_(a))return b("HOST_REJECTED","Host did not return OpenCode plugin options.");return Rf(a)},setOpenCodePluginOptions:async(a,n)=>{if(!c())return b("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");if(!Lb(a))return b("HOST_REJECTED","Plugin options must be a bounded JSON object with safe keys.");let T={options:a};if(n!==void 0){if(n===null||Object(n)!==n||!Xk(n))return b("HOST_REJECTED","Plugin options update settings must be a plain object.");let S=Object.entries(Object.getOwnPropertyDescriptors(n)).filter(([,A])=>A.enumerable);for(let[A,M]of S)if(!("value"in M)||A!=="unset"&&A!=="replace")return b("HOST_REJECTED","Plugin options update only supports unset and replace.");if(n.unset!==void 0)T.unset=n.unset;if(n.replace!==void 0)T.replace=n.replace}if(!F0(T))return b("HOST_REJECTED","Plugin options update is invalid.");let E=await o({...wf,type:"opencode-plugin-options-set",id:p(),payload:T});if(!a_(E))return b("HOST_REJECTED","Host did not return updated OpenCode plugin options.");return Rf(E)},onOpenCodePluginOptions:(a)=>{if(r.add(a),x)a(x);return()=>{r.delete(a)}}},push:({payload:a})=>{if(!Lb(a.options)||!Array.isArray(a.secretsSet)||!a.secretsSet.every((T)=>Ik(T)&&Wb(T)))return;let n=a.applied===void 0?{options:a.options,secretsSet:a.secretsSet}:{options:a.options,secretsSet:a.secretsSet,applied:a.applied};x=n,_(r,n)},dispose:()=>{r.clear(),x=null}}};var Gf=(o,p)=>{let b=(_)=>{o.add(_);let r=p();if(r)_(r);return()=>{o.delete(_)}};return{onReady:b,onLocale:(_)=>{let r=null;return b((x)=>{if(x.locale===r)return;r=x.locale,_(x.locale)})}}};var $f=/^[A-Za-z0-9_-]{1,80}$/;var Nf=["left","right","top","bottom"];var Mf=(o,p=0,b={remaining:16000})=>{if(--b.remaining<0||p>=32)return!1;if(o===null)return!0;let c=Array.isArray(o)?o:Object(o)===o?Object.values(o):[];for(let _ of c)if(!Mf(_,p+1,b))return!1;return!0},Z0=(o)=>{if(o===null||o===!0||o===!1)return!0;if(Array.isArray(o))return Object.keys(o).every((p)=>/^(0|[1-9]\d*)$/.test(p)&&Number(p)<o.length)&&o.every(Z0);if(Object(o)===o){let p=Object.getPrototypeOf(o);return(p===null||p===Object.prototype)&&Object.values(o).every(Z0)}return String(o)===o||Number.isFinite(o)},Q0=(o)=>{try{if(String(o.id)!==o.id||!$f.test(o.id)||!Number.isFinite(o.anchor.x)||Math.abs(o.anchor.x)>1e5||!Number.isFinite(o.anchor.y)||Math.abs(o.anchor.y)>1e5||!Number.isFinite(o.anchor.width)||!Number.isFinite(o.anchor.height)||o.anchor.width<=0||o.anchor.height<=0||o.anchor.width>1e5||o.anchor.height>1e5||!Number.isInteger(o.width)||o.width<160||o.width>640||!Number.isInteger(o.height)||o.height<48||o.height>480||o.side!==void 0&&!Nf.includes(o.side)||o.focus!==void 0&&o.focus!==!0&&o.focus!==!1||!Mf(o.data)||!Z0(o.data))return!1;return JSON.stringify(o.data).length<=16000}catch{return!1}},j0=(o)=>o?.surface==="block"&&o.block?.placement==="popover"?o.block.name:null,Xf=(o,p)=>(b)=>{if(!("key"in b)||b.key!=="Escape")return;let c=o(),_=c?.surface==="popover"?c.popover?.id:j0(c);if(!_)return;b.preventDefault(),p(_)};var If=/^[0-9a-f]{7,64}$/i,Pf=(o)=>If.test(o),m0=255,zf=(o,p,b)=>({openSurface:(c,_)=>o({channel:I,v:P,type:"open-surface",id:p(),payload:_===void 0?{surfaceId:c}:{surfaceId:c,options:_}}),openCommit:(c)=>Pf(c)?o({channel:I,v:P,type:"open-commit",id:p(),payload:{sha:c}}):b("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:c})=>{let _=c.trim();if(!_||_.length>m0)return b(`Base must contain 1 to ${m0} characters.`);return o({channel:I,v:P,type:"open-walkthrough",id:p(),payload:{base:_}})}});var Pk=(o)=>o<=31||o>=127&&o<=159||o===1564||o===8206||o===8207||o>=8234&&o<=8238||o>=8294&&o<=8297,uf=(o)=>{if(o===void 0||String(o)!==o)return;let p="";for(let c=0;c<o.length;c+=1){let _=o.charCodeAt(c);p+=Pk(_)?" ":o[c]}let b=p.replace(/\s+/g," ").trim().slice(0,200).trim();return b.length>0?b:void 0},Wf=(o)=>{if(!o.dirty)return{dirty:!1};let p=uf(o.reason);return p?{dirty:!0,reason:p}:{dirty:!0}},Lf=(o)=>{let p=null,b=null,c=(_)=>{if(!o.canPost()||!o.isSupported())return;if(b&&b.dirty===_.dirty&&b.reason===_.reason)return;b={dirty:_.dirty,reason:_.reason},o.post({...o.envelope,type:"page-dirty",payload:_})};return{report:(_)=>{if(!o.canPost()||!_||_.dirty!==!0&&_.dirty!==!1)return;let r=Wf(_);if(!o.hasReady()){p=r;return}c(r)},onReady:(_)=>{if(!_){p=null,b=null;return}if(p!==null){let r=p;p=null,c(r)}},dispose:()=>{p=null,b=null}}};var q0=2000;var Vf=["file","directory","other","missing"],d0=(o)=>Boolean(o&&"sessionId"in o),B0=(o)=>Boolean(o&&"sent"in o&&!("sessionId"in o));var T_=500,h_=32000,Kf=16000,Df=128,yf=200,O_=2000,Jf=16000,Yf=80,Ff=200,Zf=16000;var Qf=2000;var t0=20000,E_=1024,A_=2000000;var i_=64000,S_=8000,v0=4000;var l0=960000;var jf=999,mf=1e4,Oc=500,U_=1024,e0=512,g_=2048,Ec=32,or=120000,sf=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","TOO_MANY_NOTIFICATIONS","UNSUPPORTED"],qf=["stopped","starting","ready","failed"],zk=new Set(sf),df=(o)=>zk.has(o),Bf=(o)=>o&&df(o)?o:"HOST_REJECTED",Hb=(o)=>{if(o===void 0)return!1;if(o===null||o===!0||o===!1)return!0;if(String(o)===o)return!0;if(Number(o)===o)return Number.isFinite(o);if(Array.isArray(o))return o.every(Hb);if(Object(o)===o)return Object.values(o).every(Hb);return!1},tf=(o)=>Hb(o)&&JSON.stringify(o).length<=Zf,Hf=(o)=>o?.trim().slice(0,Ff)??"",kb=(o)=>{let p=o.id.trim().slice(0,Df),b=o.title.trim().slice(0,yf),c=o.url.trim().slice(0,O_),_=o.text?.trim().slice(0,Jf),r=o.author?.trim().slice(0,Yf),x=o.kind==="pull"?"pull":"issue",f={providerId:o.providerId.trim(),id:p,title:b||p,url:c,kind:x};if(_)f.text=_;if(r)f.author=r;if(x==="pull"){let a=Hf(o.branches?.head),n=Hf(o.branches?.base);if(a&&n)f.branches={head:a,base:n}}if(tf(o.data))f.data=o.data;return f},pr=(o)=>{let p=kb(o);if(o.projectId)p.projectId=o.projectId;if(o.navigation)p.navigation=o.navigation;if(o.worktree)p.worktree=o.worktree;return p},br=(o)=>{let p={text:o.text.trim().slice(0,Kf)};if(o.send)p.send=!0;return p},cr=(o)=>{if(o===null||!Number.isFinite(o))return null;return Math.min(jf,Math.max(0,Math.round(o)))},_r=(o)=>{if(!Number.isFinite(o))return 0;return Math.min(mf,Math.max(0,Math.ceil(o)))};var Vb=(o)=>o.length>0&&o.length<=E_&&!o.includes("\x00")&&!o.includes("\\");var Ac=(o)=>{if(!o.startsWith("/")||o.includes("\x00")||o.includes("\\")||o.includes("://"))return!1;if(o.length>Qf)return!1;return!o.split("/").some((b)=>b==="."||b==="..")},uk=new Set(qf),rr=(o)=>Boolean(o&&"status"in o&&uk.has(String(o.status))&&!("body"in o)),xr=(o)=>Boolean(o&&"content"in o&&String(o.content)===o.content),fr=(o)=>Boolean(o&&"written"in o&&o.written===!0),nr=(o)=>Boolean(o&&"entries"in o&&Array.isArray(o.entries)),Wk=new Set(Vf),kr=(o)=>Boolean(o&&"kind"in o&&"size"in o&&Wk.has(String(o.kind))&&Number.isFinite(o.size)),ar=(o)=>Boolean(o&&"text"in o&&String(o.text)===o.text&&!("status"in o)),Lk=new Set(["workspace","shells","knowledge","workflow-runs","ready","directory","session","connection","settings","opencode-plugin-options","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),Hk=(o)=>Object(o)===o?o:null,s0=(o)=>String(o)===o&&o.length>0,Vk=(o)=>{if(!s0(o.id))return null;if(o.ok===!0){let p={channel:I,v:P,type:"result",id:o.id,ok:!0};if(Object(o.payload)===o.payload)p.payload=o.payload;return p}if(o.ok===!1&&s0(o.error))return{channel:I,v:P,type:"result",id:o.id,ok:!1,error:o.error,code:Bf(s0(o.code)?o.code:void 0)};return null},Tr=(o)=>{let p=Hk(o);if(!p||p.channel!==I||p.v!==P)return null;if(p.type==="result")return Vk(p);if(!Lk.has(String(p.type))||Object(p.payload)!==p.payload)return null;return p};var vf=(o,p,b,c)=>{let _={channel:I,v:P},r=(f)=>f!==void 0&&(!f.trim()||f.length>1024),x=()=>b("UNSUPPORTED","This OpenChamber cannot target a session or remove a link.");return{sessionLink:(f)=>{if(r(f.sessionId))return b("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(f.sessionId!==void 0&&!c())return x();return o({..._,type:"session-link",id:p(),payload:{...kb(f),sessionId:f.sessionId}})},sessionUnlink:({url:f,sessionId:a})=>{if(r(a))return b("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(!c())return x();let n=f.trim().slice(0,O_);if(!n)return b("BAD_PATH","A link URL is required.");return o({..._,type:"session-unlink",id:p(),payload:{url:n,sessionId:a}})}}};var hr=67108864,lf=300000,w_=(o)=>Boolean(o&&"status"in o&&"body"in o&&Number.isInteger(o.status)),ef=(o)=>Boolean(o&&"status"in o&&"bytes"in o&&Number.isInteger(o.status)&&o.bytes instanceof Uint8Array),o1=(o,p,b,c,_)=>{async function r(x){if(!Ac(x.path))return c();let f=x.responseType==="bytes",a=x.bytes!==void 0||f;if(a&&!_())return b("UNSUPPORTED","This OpenChamber cannot move bytes between a panel and its service.");if(x.bytes!==void 0){if(!(x.bytes instanceof Uint8Array)||x.body!==void 0||x.method==="GET")return b("HOST_REJECTED","Send bytes as a Uint8Array, without a body, on a method other than GET.");if(x.bytes.byteLength>hr)return b("FILE_TOO_LARGE",`Bytes are over ${hr}.`)}let n={channel:I,v:P,type:"service-request",id:p(),payload:x},T=await(a?o(n,lf):o(n));if(f){if(ef(T))return T}else if(w_(T))return T;return b("HOST_REJECTED","Host service request result was empty.")}return r};var p1=(o)=>{if(!o||Object(o)!==o)return!1;let p=o;if(p.kind==="image"){let b=String(p.mime),c=String(p.dataUrl),_=p.background===null?null:String(p.background);return b===p.mime&&b.length>0&&c===p.dataUrl&&c.startsWith("data:")&&(_===null||_===p.background)}if(p.kind==="symbol"){let b=String(p.symbol),c=p.color===null?null:String(p.color);return b===p.symbol&&b.length>0&&(c===null||c===p.color)}return!1};var b1=(o,p,b,c)=>{let _={channel:I,v:P},r=async(x)=>{if(x.kind!=="projects")b(x.projectId);let f=await o({..._,type:"workspace-read",id:p(),payload:x});if(!f||!("kind"in f)||!("state"in f)||f.kind!==x.kind)return c("Host did not return workspace data.");return f};return{listProjects:async()=>{let x=await r({kind:"projects"});if(x.kind!=="projects")return c("Expected projects.");return x},getProjectIcon:async(x)=>{b(x);let f=await o({..._,type:"project-icon",id:p(),payload:{projectId:x}});if(!p1(f))return c("Host did not return a project icon.");return f},listWorktrees:async(x)=>{let f=await r({kind:"worktrees",projectId:x});if(f.kind!=="worktrees")return c("Expected worktrees.");return f},listSessions:async(x)=>{let f=await r({kind:"sessions",projectId:x});if(f.kind!=="sessions")return c("Expected sessions.");return f}}};var Kb={channel:I,v:P},Or=(o)=>Number.isSafeInteger(o)&&o>=0,c1=(o)=>Array.isArray(o.plans)&&Array.isArray(o.todos)&&Or(o.plansTotal)&&Or(o.todosTotal)&&(o.complete===!0||o.complete===!1)&&["ready","loading","error"].includes(o.state),_1=({send:o,post:p,nextId:b,isDisposed:c,emit:_})=>{let r=new Map;return{calls:{listKnowledge:async(f,a)=>{bo(f,tp);let{plansOffset:n,todosOffset:T}=a??{};if([n,T].some((S)=>S!==void 0&&!Or(S)))throw new U("HOST_REJECTED","Knowledge offsets must be non-negative safe integers.");let E=await o({...Kb,type:"knowledge-list",id:b(),payload:{projectId:f,plansOffset:n,todosOffset:T}});if(!E||!("kind"in E)||E.kind!=="knowledge"||E.projectId!==f||!c1(E))throw new U("HOST_REJECTED","Host did not return project knowledge.");return E},onKnowledge:async(f,a)=>{bo(f,tp);let n=b(),T=()=>{if(!r.delete(n)||c())return;p({...Kb,type:"knowledge-unsubscribe",id:b(),payload:{subscriptionId:n}})};r.set(n,(E)=>{if(E?.kind==="knowledge"&&E.projectId===f&&c1(E))a(E)});try{await o({...Kb,type:"knowledge-subscribe",id:b(),payload:{subscriptionId:n,projectId:f}})}catch(E){throw T(),E}return T},readKnowledgePlan:async(f,a)=>{bo(f,tp),bo(a,tp);let n=await o({...Kb,type:"knowledge-read-plan",id:b(),payload:{projectId:f,planId:a}});if(!n||!("id"in n)||n.id!==a||!("title"in n)||String(n.title)!==n.title||!("body"in n)||String(n.body)!==n.body)throw new U("HOST_REJECTED","Host did not return a project plan.");return{id:n.id,title:n.title,body:n.body}},openKnowledgePlan:async(f,a)=>{bo(f,tp),bo(a,tp),await o({...Kb,type:"knowledge-open-plan",id:b(),payload:{projectId:f,planId:a}})}},push:({payload:f})=>{let a=r.get(f.subscriptionId);if(a)_([a],f.snapshot)},dispose:()=>{for(let f of r.keys())p({...Kb,type:"knowledge-unsubscribe",id:b(),payload:{subscriptionId:f}});r.clear()}}};var R_={channel:I,v:P},r1=(o,p)=>Boolean(o&&"kind"in o&&o.kind==="workflow-runs"&&o.sessionId===p&&Array.isArray(o.runs)&&Number.isSafeInteger(o.runsTotal)&&o.runsTotal>=0&&(o.complete===!0||o.complete===!1)&&["loading","ready","error","unavailable"].includes(o.state)),x1=({send:o,post:p,nextId:b,isDisposed:c,emit:_})=>{let r=new Map,x=(a)=>p({...R_,type:"workflow-runs-unsubscribe",id:b(),payload:{subscriptionId:a}});return{calls:{listWorkflowRuns:async(a,n)=>{bo(a,hc);let{runsOffset:T}=n??{};if(T!==void 0&&(!Number.isSafeInteger(T)||T<0))throw new U("HOST_REJECTED","Workflow run offset must be a non-negative safe integer.");let E=await o({...R_,type:"workflow-runs-list",id:b(),payload:{sessionId:a,runsOffset:T}});if(!r1(E,a))throw new U("HOST_REJECTED","Host did not return workflow runs for that session.");return E},onWorkflowRuns:async(a,n)=>{bo(a,hc);let T=b(),E=()=>{if(r.delete(T)&&!c())x(T)};r.set(T,{sessionId:a,listener:n});try{await o({...R_,type:"workflow-runs-subscribe",id:b(),payload:{subscriptionId:T,sessionId:a}})}catch(S){throw E(),S}return E},openWorkflowRun:async(a,n)=>{bo(a,hc),bo(n,hc),await o({...R_,type:"workflow-run-open",id:b(),payload:{sessionId:a,runId:n}})}},push:({payload:a})=>{let n=r.get(a.subscriptionId);if(!n||!r1(a.snapshot,n.sessionId))return;if(a.terminal===!0)r.delete(a.subscriptionId);_([n.listener],a.snapshot)},dispose:()=>{for(let a of r.keys())x(a);r.clear()}}};var f1=(o)=>{let p=_1(o),b=x1(o);return{calls:{...p.calls,...b.calls},push:(c)=>{if(c.type==="knowledge")p.push(c);else b.push(c)},dispose:()=>{p.dispose(),b.dispose()}}};var ab=100,n1=20,k1=128,a1=1024;var Kk=(o)=>o==="any"||o==="me"||o==="created",Dk=(o)=>o==="all"||o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",Ar=(o,p,b)=>{let c=o.trim();if(!c||c.length>p)throw new U("HOST_REJECTED",`${b} must contain 1 to ${p} characters.`);return c},Er=(o,p,b)=>o===void 0?void 0:Ar(o,p,b),yk=(o)=>{let p={},b=Er(o.query,e0,"Query");if(b!==void 0)p.query=b;let c=Er(o.cursor,g_,"Cursor");if(c!==void 0)p.cursor=c;let _=Er(o.state,Ec,"State filter");if(_!==void 0)p.state=_;if(o.people!==void 0){if(!Kk(o.people))throw new U("HOST_REJECTED",`Unknown people filter: ${String(o.people)}`);p.people=o.people}if(o.priority!==void 0){if(!Dk(o.priority))throw new U("HOST_REJECTED",`Unknown priority filter: ${String(o.priority)}`);p.priority=o.priority}if(o.containerId===null)p.containerId=null;else if(o.containerId!==void 0)p.containerId=Ar(o.containerId,U_,"Container id");return p},Jk=(o)=>o==="triage"||o==="backlog"||o==="todo"||o==="in-progress"||o==="done"||o==="canceled",Yk=(o)=>o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",Fk=(o)=>o==="project"||o==="board"||o==="sprint",Mo=(o,p)=>String(o)===o&&o.length>=1&&o.length<=p,ic=(o,p)=>String(o)===o&&o.length<=p,Vp=(o,p)=>o===null||o===void 0||ic(o,p),Zk=(o)=>Mo(o,2048)&&/^https?:\/\//i.test(o)&&URL.canParse(o),T1=(o)=>Object(o)===o&&!Array.isArray(o)&&Vp(o.name,256)&&Vp(o.avatarUrl,2048),Qk=(o)=>Object(o)===o&&!Array.isArray(o)&&(o.id===null||Mo(o.id,1024))&&ic(o.name,256)&&(o.category===null||Jk(o.category)),jk=(o)=>Object(o)===o&&!Array.isArray(o)&&Mo(o.id,1024)&&Mo(o.name,256)&&Vp(o.color,32),mk=(o)=>Object(o)===o&&!Array.isArray(o)&&Mo(o.id,1024)&&Mo(o.label,k1)&&ic(o.value,a1),sk=(o)=>Object(o)===o&&!Array.isArray(o)&&Number.isInteger(o.total)&&o.total>=0&&Number.isInteger(o.done)&&o.done>=0&&(o.more===!0||o.more===!1),qk=(o)=>Object(o)===o&&!Array.isArray(o)&&Mo(o.id,1024)&&Vp(o.key,64)&&Mo(o.name,256),dk=(o)=>Object(o)===o&&!Array.isArray(o)&&Mo(o.id,1024)&&Vp(o.key,64)&&Mo(o.name,256)&&(o.kind===void 0||Fk(o.kind))&&(o.parent===void 0||o.parent===null||qk(o.parent)),C_=(o)=>Object(o)===o&&!Array.isArray(o)&&Mo(o.provider,256)&&Mo(o.id,1024)&&Mo(o.identifier,128)&&ic(o.title,4096)&&Zk(o.url)&&(o.state===null||Qk(o.state))&&(o.priority===void 0||o.priority===null||Yk(o.priority))&&(o.labels===void 0||Array.isArray(o.labels)&&o.labels.length<=ab&&o.labels.every(jk))&&(o.fields===void 0||Array.isArray(o.fields)&&o.fields.length<=n1&&o.fields.every(mk))&&(o.assignee===void 0||o.assignee===null||T1(o.assignee))&&(o.container===void 0||o.container===null||dk(o.container))&&(o.progress===void 0||o.progress===null||sk(o.progress))&&Vp(o.updatedAt,64)&&(o.parent===void 0||o.parent===null||C_(o.parent)),Bk=(o)=>Object(o)===o&&!Array.isArray(o)&&Mo(o.id,1024)&&ic(o.body,65536)&&Vp(o.createdAt,64)&&(o.author===null||T1(o.author)),tk=(o)=>C_(o)&&Vp(o.description,262144)&&(o.comments===void 0||Array.isArray(o.comments)&&o.comments.length<=ab&&o.comments.every(Bk))&&(o.children===void 0||Array.isArray(o.children)&&o.children.length<=ab&&o.children.every(C_))&&(o.childrenMore===void 0||o.childrenMore===!0||o.childrenMore===!1),vk=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&Array.isArray(o.items)&&o.items.length<=ab&&o.items.every(C_)&&Vp(o.cursor,g_)&&(o.hasMore===!0||o.hasMore===!1)},lk=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&(o.item===null||tk(o.item))},ek=(o)=>Object(o)===o&&!Array.isArray(o)&&Mo(o.name,256)&&Array.isArray(o.stateFilters)&&o.stateFilters.length<=Ec&&o.stateFilters.every((p)=>Mo(p,Ec))&&(o.people===!0||o.people===!1)&&(o.priority===!0||o.priority===!1),h1=(o,p)=>{if(!o||!("op"in o)||!("result"in o)||p!==void 0&&o.op!==p)return!1;if(o.op==="list")return vk(o.result);if(o.op==="get")return lk(o.result);if(o.op==="filters")return ek(o.result);return!1},ir=({envelope:o,nextId:p,send:b})=>{let c=async(_)=>{let r=await b({...o,type:"tracker",id:p(),payload:_});if(!h1(r,_.op))throw new U("HOST_REJECTED","Host did not return tracker data.");return r};return{list:async(_={})=>{let r=await c({op:"list",options:yk(_)});if(r.op!=="list")throw new U("HOST_REJECTED","Host did not return tracker items.");return r.result},get:async(_)=>{let r=await c({op:"get",id:Ar(_,U_,"Item id")});if(r.op!=="get")throw new U("HOST_REJECTED","Host did not return the tracker item.");return r.result},filters:async()=>{let _=await c({op:"filters"});if(_.op!=="filters")throw new U("HOST_REJECTED","Host did not return tracker filters.");return _.result}}};var oa=(o)=>("key"in o)&&("metaKey"in o)&&("ctrlKey"in o),pa=(o)=>(o.metaKey||o.ctrlKey)&&!o.altKey&&!o.shiftKey&&o.key.toLowerCase()==="s",O1=()=>Promise.reject(new U("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),G_=()=>Promise.reject(new U("BAD_PATH",`File path must be 1 to ${E_} characters without NUL or backslash.`)),$_=(o)=>{if(o===void 0)return;if(Object(o)!==o||Array.isArray(o)||o.scope!==void 0&&o.scope!=="instance"&&o.scope!=="device")throw new U("HOST_REJECTED",'Storage scope must be "instance" or "device".');return o.scope==="device"?"device":void 0},u=(o)=>{return o.value+=1,`oc-${o.value}`},Sr=(o={})=>{let p=o.target??("window"in globalThis?window:null);if(!p)throw new U("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let b=o.acceptSource??((k)=>k===p.parent),c=o.requestTimeoutMs??t0,_=o.trackerTimeoutMs??or,r=new Set,x=new Set,f=new Set,a=new Set,n=new Set,T=new Set,E=new Set,S=new Set,A=new Set,M=new Set,G=new Set,W=new Set,Z=[],e=null,D=null,Y=new Set,d=new Set,fo=null,Co=null,ko=!1,t=new Map,io=new Map,V=new Map,j=!1,R={value:0},g=null,Go=null,Ep=!1,$o=!1,nb=null,gp=(k)=>{if(!k)return null;return{sessionId:k.id,phase:k.busy?"started":"completed"}},_o=(k)=>{p.parent.postMessage(k,"*")},Hp=()=>{if(j||p.parent===p||W.size===0||g?.features?.lateGenerateResults!==!0)return;_o({channel:I,v:P,type:"generate-late-listen"})},s=(k,O)=>{for(let N of k)try{N(O)}catch(X){console.error(X)}},Tc=(k)=>{if(!(k instanceof MessageEvent))return;if(!b(k.source))return;let O=Tr(k.data);if(!O)return;if(O.type==="workspace"){let X=io.get(O.payload.subscriptionId);if(X)s([X],O.payload.snapshot);return}if(O.type==="shells"){let X=V.get(O.payload.subscriptionId);if(X)s([X],O.payload.snapshot);return}if(O.type==="knowledge"||O.type==="workflow-runs")return P0.push(O);if(O.type==="opencode-plugin-options")return z0.push(O);if(O.type==="microphone-audio"||O.type==="microphone-ended"){X0.handleMessage(O);return}if(O.type==="ready"){if(g=O.payload,Go=gp(O.payload.session),M0.onReady(O.payload.features?.pageDirtyGuard===!0),s(r,O.payload),s(x,O.payload.directory),s(f,O.payload.session),Go)s(a,Go);if(s(n,O.payload.connection),s(T,O.payload.settings),s(E,O.payload.item),O.payload.block)s(S,O.payload.block);Hp();return}if(O.type==="service-event"){s(A,O.payload);return}if(O.type==="generate-late"){if(W.size===0)Z.push(O.payload);else s(W,O.payload);return}if(O.type==="directory"){if(g)g={...g,directory:O.payload.directory};s(x,O.payload.directory);return}if(O.type==="session"){if(g)g={...g,session:O.payload.session};if(!O.payload.session)Go=null;else if(Go?.sessionId!==O.payload.session.id)Go=gp(O.payload.session);s(f,O.payload.session);return}if(O.type==="session-lifecycle"){Go=O.payload,s(a,O.payload);return}if(O.type==="connection"){if(g)g={...g,connection:O.payload.connection};s(n,O.payload.connection);return}if(O.type==="settings"){if(g)g={...g,settings:O.payload.settings};s(T,O.payload.settings);return}if(O.type==="item"){if(g)g={...g,item:O.payload.item};s(E,O.payload.item);let X=k.ports[0];X?.postMessage(null),X?.close();return}if(O.type==="status-control-event"){s(M,O.payload);return}if(O.type==="popover-closed"){s(G,O.payload);return}if(O.type==="action"){let X=(l)=>{if(!j)_o({channel:I,v:P,type:"action-result",id:O.id,payload:l})},po=D;if(!po){X({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>po(O.payload)).then(()=>X({ok:!0}),(l)=>{let ao=(l instanceof Error?l.message:String(l)).trim();X({ok:!1,error:(ao||"Action failed.").slice(0,Oc)})});return}if(O.type==="file-open"){let X=O.payload;if(Co&&kf(Co,X))return;Co=X,s(Y,O.payload);return}if(O.type==="file-saved"){s(d,O.payload.version);return}if(O.type==="file-snapshot"){let X=(ao)=>{if(!j)_o({channel:I,v:P,type:"file-snapshot-result",id:O.id,payload:ao})},po=(ao)=>X({error:(ao.trim()||"Could not read the edited file.").slice(0,Oc)}),l=fo;if(!l){po("This extension does not edit files.");return}Promise.resolve().then(()=>l(O.payload.purpose)).then((ao)=>{if(V0(ao)>f_){po(`The file is over ${f_} ${"bytes"in ao?"bytes":"characters"}.`);return}if(ao.version.length>n_){po(`The snapshot version is over ${n_} characters.`);return}X({snapshot:"bytes"in ao?{bytes:ao.bytes,version:ao.version}:{content:ao.content,version:ao.version}})},(ao)=>po(ao instanceof Error?ao.message:String(ao)));return}if(O.type==="resolve"){let X=(l)=>{_o({channel:I,v:P,type:"resolve-result",id:O.id,payload:l})},po=e;if(!po){X({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>po(O.payload)).then((l)=>X({item:l?kb(l):null}),(l)=>{let ao=(l instanceof Error?l.message:String(l)).trim();X({error:(ao||"Command failed.").slice(0,Oc)})});return}let N=t.get(O.id);if(!N)return;if(clearTimeout(N.timer),t.delete(O.id),O.ok){N.resolve(O.payload);return}N.reject(new U(O.code,O.error))},y=(k,O=c)=>{if(j||p.parent===p)return Promise.reject(new U("HOST_UNAVAILABLE","No host frame. This page is not in an iframe."));return new Promise((N,X)=>{let po=setTimeout(()=>{t.delete(k.id),X(new U("HOST_TIMEOUT","Host did not answer in time."))},O);t.set(k.id,{resolve:N,reject:X,timer:po}),_o(k)})},no=(k)=>y(k).then(()=>{return}),oo={channel:I,v:P},o_=(k)=>{if(!j&&p.parent!==p)_o(k)},M0=Lf({envelope:oo,canPost:()=>!j&&p.parent!==p,hasReady:()=>g!==null,isSupported:()=>g?.features?.pageDirtyGuard===!0,post:o_}),Fx=()=>o_({...oo,type:"file-save"}),X0=ex({isEnabled:()=>g?.features?.microphone===!0,envelope:oo,nextId:()=>u(R),send:y,postClose:()=>{if(!j&&p.parent!==p)_o({...oo,type:"microphone-close",id:u(R)})}}),Zx=(k)=>{if(!oa(k)||!pa(k))return;k.preventDefault(),Fx()},Qx=Xf(()=>g,(k)=>{qx(k,"escape").catch(()=>{return})}),p_=()=>{let k=g?.surface==="popover"?g.popover:void 0;if(!k)return;let O=Ep||$o;if(nb===O)return;nb=O,dx(k.id,O).catch(()=>{return})},b_=()=>{if(g?.surface!=="popover"||Ep)return;Ep=!0,p_()},jx=(k)=>{if(g?.surface!=="popover"||k.relatedTarget!==null||!Ep)return;Ep=!1,p_()},mx=()=>{if(g?.surface!=="popover"||$o)return;$o=!0,p_()},sx=()=>{if(g?.surface!=="popover"||!$o)return;$o=!1,p_()},I0=async(k,O)=>{if(k.kind!=="projects")bo(k.projectId);let N=u(R);io.set(N,O);try{await no({...oo,type:"workspace-subscribe",id:u(R),payload:{subscriptionId:N,query:k}})}catch(X){if(io.delete(N),!j)_o({...oo,type:"workspace-unsubscribe",id:u(R),payload:{subscriptionId:N}});throw X}return()=>{if(!io.delete(N)||j)return;_o({...oo,type:"workspace-unsubscribe",id:u(R),payload:{subscriptionId:N}})}},kk=async(k,O)=>{if(k.kind==="session")bo(k.sessionId);if(k.kind==="project")bo(k.projectId);let N=u(R);V.set(N,O);try{await no({...oo,type:"shells-subscribe",id:u(R),payload:{subscriptionId:N,scope:k}})}catch(X){if(V.delete(N),!j)_o({...oo,type:"shells-unsubscribe",id:u(R),payload:{subscriptionId:N}});throw X}return()=>{if(!V.delete(N)||j)return;_o({...oo,type:"shells-unsubscribe",id:u(R),payload:{subscriptionId:N}})}},c_=async(k)=>{if("key"in k&&(k.key.length===0||k.key.length>W0))throw new U("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(k.op==="set"&&!Hb(k.value))throw new U("HOST_REJECTED","Storage values must be JSON.");if(k.op==="set"&&new TextEncoder().encode(JSON.stringify(k.value)).length>L0)throw new U("HOST_REJECTED","Storage value exceeds 64 KiB.");if(k.scope==="device"&&g?.features?.deviceStorage!==!0)throw new U("UNSUPPORTED","This host does not support device storage.");let O=await y({...oo,type:"storage",id:u(R),payload:k});if(!O||!("storage"in O)||O.op!==k.op)throw new U("HOST_REJECTED","Host did not return storage data.");return O},qx=(k,O)=>g?.features?.popovers!==!0&&!(g?.surface==="popover"&&g.popover?.id===k)&&j0(g)!==k?Promise.reject(new U("UNSUPPORTED","This host does not support popovers.")):no({...oo,type:"popover-close",id:u(R),payload:O?{id:k,reason:O}:{id:k}}),dx=(k,O)=>g?.features?.popovers!==!0&&!(g?.surface==="popover"&&g.popover?.id===k)?Promise.reject(new U("UNSUPPORTED","This host does not support popovers.")):no({...oo,type:"popover-anchor",id:u(R),payload:{id:k,active:O}}),P0=f1({send:y,post:_o,emit:s,nextId:()=>u(R),isDisposed:()=>j}),z0=Cf({send:y,emit:s,nextId:()=>u(R),refuse:(k,O)=>Promise.reject(new U(k,O)),hostSupportsOptions:()=>g?.features?.opencodePluginOptions===!0});return p.addEventListener("message",Tc),_o({...oo,type:"hello"}),p.addEventListener("keydown",Qx,!0),p.addEventListener("pointerover",b_),p.addEventListener("pointermove",b_),p.addEventListener("pointerout",jx),p.addEventListener("focus",mx),p.addEventListener("blur",sx),{onAction:(k)=>{return D=k,()=>{if(D===k)D=null}},...b1(y,()=>u(R),bo,(k)=>Promise.reject(new U("HOST_REJECTED",k))),onProjects:(k)=>I0({kind:"projects"},(O)=>{if(O.kind==="projects")k(O)}),onWorktrees:(k,O)=>I0({kind:"worktrees",projectId:k},(N)=>{if(N.kind==="worktrees")O(N)}),onSessions:(k,O)=>I0({kind:"sessions",projectId:k},(N)=>{if(N.kind==="sessions")O(N)}),onRunningShells:(k,O)=>kk(k,O),...P0.calls,readShellOutput:async(k,O)=>{bo(k,__);let N=O?.cursor;if(N!==void 0&&(!Number.isInteger(N)||N<0))throw new U("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let X=O?.tailBytes;if(X!==void 0&&(!Number.isInteger(X)||X<1||X>r_))throw new U("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${r_}.`);let l=await y({...oo,type:"shell-output",id:u(R),payload:{shellId:k,cursor:N,tailBytes:X}});if(!l||typeof l.output!=="string"||!Number.isFinite(l.cursor))throw new U("HOST_REJECTED","Host did not return shell output.");return l},stopShell:async(k)=>{if(bo(k,__),(await y({...oo,type:"shell-stop",id:u(R),payload:{shellId:k}}))?.stopped!==!0)throw new U("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(k,O)=>{bo(k),await no({...oo,type:"open-session",id:u(R),payload:{sessionId:k,messageId:O?.messageId}})},storage:{get:async(k,O)=>{let N=$_(O),X={op:"get",key:k};if(N)X.scope=N;let po=await c_(X);return po.op==="get"&&po.found?po.value:void 0},set:async(k,O,N)=>{let X=$_(N),po={op:"set",key:k,value:O};if(X)po.scope=X;await c_(po)},delete:async(k,O)=>{let N=$_(O),X={op:"delete",key:k};if(N)X.scope=N;await c_(X)},keys:async(k)=>{let O=$_(k),N={op:"keys"};if(O)N.scope=O;let X=await c_(N);if(X.op!=="keys")throw new U("HOST_REJECTED","Expected storage keys.");return X.keys}},...Gf(r,()=>g),onDirectory:(k)=>{if(x.add(k),g)k(g.directory);return()=>{x.delete(k)}},onSession:(k)=>{if(f.add(k),g)k(g.session);return()=>{f.delete(k)}},onSessionLifecycle:(k)=>{if(a.add(k),Go)k(Go);return()=>{a.delete(k)}},onConnection:(k)=>{if(n.add(k),g)k(g.connection);return()=>{n.delete(k)}},onSettings:(k)=>{if(T.add(k),g)k(g.settings);return()=>{T.delete(k)}},onItem:(k)=>{if(E.add(k),g)k(g.item);return()=>{E.delete(k)}},onBlock:(k)=>{if(S.add(k),g?.block)k(g.block);return()=>{S.delete(k)}},onServiceEvent:(k)=>{return A.add(k),()=>{A.delete(k)}},onStatusControl:(k)=>{return M.add(k),()=>{M.delete(k)}},onPopoverClosed:(k)=>{return G.add(k),()=>{G.delete(k)}},setStatusControls:(k)=>{if(g?.features?.statusControls!==!0)return Promise.reject(new U("UNSUPPORTED","This host does not support status controls."));if(!_f(k))return Promise.reject(new U("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options."));return no({...oo,type:"status-controls",id:u(R),payload:{controls:k}})},openPopover:(k)=>{if(g?.features?.popovers!==!0)return Promise.reject(new U("UNSUPPORTED","This host does not support popovers."));if(!Q0(k))return Promise.reject(new U("HOST_REJECTED","Popover requests need bounded geometry and JSON data."));return no({...oo,type:"popover-open",id:u(R),payload:k})},closePopover:qx,setPopoverAnchorActive:dx,onResolve:(k)=>{return e=k,()=>{if(e===k)e=null}},toast:(k)=>{let O=k.message.trim();if(!O||O.length>T_)return Promise.reject(new U("HOST_REJECTED",`Toast message must contain 1 to ${T_} characters.`));if(k.copy&&k.copy!==!0&&(!k.copy.text.length||k.copy.text.length>h_))return Promise.reject(new U("HOST_REJECTED",`Toast copy text must contain 1 to ${h_} characters.`));return no({channel:I,v:P,type:"toast",id:u(R),payload:{...k,message:O}})},openUrl:(k)=>no({channel:I,v:P,type:"open-url",id:u(R),payload:{url:k}}),...zf(no,()=>u(R),(k)=>Promise.reject(new U("HOST_REJECTED",k))),answerBlock:(k)=>no({channel:I,v:P,type:"block-answer",id:u(R),payload:{text:k.trim().slice(0,q0)}}),writeClipboard:(k)=>no({channel:I,v:P,type:"clipboard-write",id:u(R),payload:{text:k}}),compose:(k)=>no({channel:I,v:P,type:"compose",id:u(R),payload:k}),attach:(k)=>no({channel:I,v:P,type:"attach",id:u(R),payload:kb(k)}),startSession:async(k)=>{if(k.projectId!==void 0)bo(k.projectId);let O=k.worktree;if(O&&O!==!0)if(O.kind==="existing")bo(O.directory);else{if(O.name!==void 0)bo(O.name,200);if(O.baseBranch!==void 0)bo(O.baseBranch,200)}let N=await y({channel:I,v:P,type:"start-session",id:u(R),payload:pr(k)},o.requestTimeoutMs??180000);if(!d0(N))throw new U("HOST_REJECTED","Host did not return a session.");return N},prompt:(k)=>y({channel:I,v:P,type:"prompt",id:u(R),payload:br(k)}).then((O)=>{if(!B0(O))throw new U("HOST_REJECTED","Host did not return a prompt result.");return O}),...vf(no,()=>u(R),(k,O)=>Promise.reject(new U(k,O)),()=>g?.features?.sessionLinks===!0),...Ef(y,()=>u(R),(k,O)=>Promise.reject(new U(k,O)),()=>g?.features?.modelPicker===!0),...Sf(y,()=>u(R),(k,O)=>Promise.reject(new U(k,O)),()=>g?.features?.notify===!0),...xf(no,()=>u(R),(k,O)=>Promise.reject(new U(k,O)),()=>g?.features?.statusSummary===!0?g.statusScope:void 0),...z0.calls,close:()=>no({channel:I,v:P,type:"close",id:u(R)}),oauthStart:()=>no({channel:I,v:P,type:"oauth-start",id:u(R)}),oauthDisconnect:()=>no({channel:I,v:P,type:"oauth-disconnect",id:u(R)}),request:(k)=>(Ac(k.path)?y({channel:I,v:P,type:"request",id:u(R),payload:k}):O1()).then((O)=>{if(!w_(O))throw new U("HOST_REJECTED","Host request result was empty.");return O}),serviceRequest:o1(y,()=>u(R),(k,O)=>Promise.reject(new U(k,O)),O1,()=>g?.features?.serviceBytes===!0),serviceStatus:()=>y({channel:I,v:P,type:"service-status",id:u(R)}).then((k)=>{if(!rr(k))throw new U("HOST_REJECTED","Host did not return service status.");return k}),tracker:ir({envelope:oo,nextId:()=>u(R),send:(k)=>y(k,_)}),readFile:(k)=>(Vb(k)?y({channel:I,v:P,type:"file-read",id:u(R),payload:{path:k}}):G_()).then((O)=>{if(!xr(O))throw new U("HOST_REJECTED","Host did not return file content.");return O}),writeFile:(k,O)=>{if(!Vb(k))return G_();if(O.length>A_)return Promise.reject(new U("FILE_TOO_LARGE",`Content is over ${A_} characters.`));return y({channel:I,v:P,type:"file-write",id:u(R),payload:{path:k,content:O}}).then((N)=>{if(!fr(N))throw new U("HOST_REJECTED","Host did not confirm the write.");return N})},listDir:(k)=>(Vb(k)?y({channel:I,v:P,type:"file-list",id:u(R),payload:{path:k}}):G_()).then((O)=>{if(!nr(O))throw new U("HOST_REJECTED","Host did not return directory entries.");return O}),stat:(k)=>(Vb(k)?y({channel:I,v:P,type:"file-stat",id:u(R),payload:{path:k}}):G_()).then((O)=>{if(!kr(O))throw new U("HOST_REJECTED","Host did not return file status.");return O}),generate:(k)=>{let O=k.prompt.trim(),N=k.system?.trim();if(O.length===0||O.length>i_)return Promise.reject(new U("HOST_REJECTED",`Prompt must be 1 to ${i_} characters.`));if(N!==void 0&&(N.length===0||N.length>S_))return Promise.reject(new U("HOST_REJECTED",`System prompt must be 1 to ${S_} characters.`));let X=k.maxOutputTokens===void 0?void 0:Math.min(v0,Math.max(1,Math.floor(k.maxOutputTokens)));if(X!==void 0&&!Number.isFinite(X))return Promise.reject(new U("HOST_REJECTED","maxOutputTokens must be a number."));let po={prompt:O};if(N!==void 0)po.system=N;if(X!==void 0)po.maxOutputTokens=X;return y({channel:I,v:P,type:"generate",id:u(R),payload:po},o.requestTimeoutMs??l0).then((l)=>{if(!ar(l))throw new U("HOST_REJECTED","Host did not return generated text.");return l})},onLateGenerateResult:(k)=>{W.add(k);for(let O of Z.splice(0))s([k],O);return Hp(),()=>{W.delete(k)}},openMicrophone:X0.open,setBadge:(k)=>no({channel:I,v:P,type:"badge",id:u(R),payload:{count:cr(k)}}),setHeight:(k)=>no({channel:I,v:P,type:"resize",id:u(R),payload:{height:_r(k)}}),onFileOpen:(k)=>{if(Y.add(k),!ko)ko=!0,p.addEventListener("keydown",Zx,!0);if(Co)k(Co);return()=>{Y.delete(k)}},onFileSnapshot:(k)=>{return fo=k,()=>{if(fo===k)fo=null}},onFileSaved:(k)=>{return d.add(k),()=>{d.delete(k)}},reportFileChange:(k)=>o_({...oo,type:"file-change",payload:{dirty:k.dirty,edited:k.edited}}),requestFileSave:Fx,reportFileUnsupported:()=>o_({...oo,type:"file-unsupported"}),reportPageDirty:M0.report,dispose:()=>{M0.dispose();for(let k of io.keys())_o({...oo,type:"workspace-unsubscribe",id:u(R),payload:{subscriptionId:k}});io.clear();for(let k of V.keys())_o({...oo,type:"shells-unsubscribe",id:u(R),payload:{subscriptionId:k}});if(V.clear(),P0.dispose(),z0.dispose(),X0.release(),j=!0,e=null,D=null,fo=null,Y.clear(),d.clear(),ko)p.removeEventListener("keydown",Zx,!0);p.removeEventListener("message",Tc),p.removeEventListener("keydown",Qx,!0),p.removeEventListener("pointerover",b_),p.removeEventListener("pointermove",b_),p.removeEventListener("pointerout",jx),p.removeEventListener("focus",mx),p.removeEventListener("blur",sx);for(let k of t.values())clearTimeout(k.timer),k.reject(new U("HOST_UNAVAILABLE","Host client was disposed."));t.clear(),r.clear(),x.clear(),f.clear(),a.clear(),n.clear(),T.clear(),E.clear(),S.clear(),A.clear(),M.clear(),G.clear(),W.clear(),Z.length=0}}};var E1=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var i2=new Set(E1);var A1=["none","agent","user"];var w2=new Set(A1);var ba=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],ca=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],i1=(o,p)=>{p.style.colorScheme=o.mode;for(let[b,c]of ba)p.style.setProperty(b,o.tokens[c]);for(let[b,c,_]of ca){let r=o.tokens[_]??"";p.style.setProperty(b,r),p.style.setProperty(c,r)}p.style.setProperty("font-family",o.tokens.font),p.style.setProperty("font-size",o.tokens.fontSize??"0.875rem"),p.style.setProperty("line-height","1.45"),p.style.setProperty("color",o.tokens.foreground)},Ur=(o,p)=>{if(i1(o.theme,p),p.dataset)p.dataset.ocSurface=o.surface,p.dataset.ocTheme=o.theme.mode};var _a={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg",primary:"primary","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},To=(o,p)=>`var(--${o}, var(--oc-${_a[o]}, ${p}))`,Tb=To("surface-background","transparent"),Sc=To("surface-elevated","transparent"),Gr=To("surface-elevated-foreground","inherit"),J=To("surface-foreground","inherit"),v=To("surface-muted-foreground","gray"),N_=To("interactive-border","currentColor"),S1=To("interactive-hover","transparent"),gr=To("interactive-selection","transparent"),wr=To("interactive-selection-foreground","inherit"),X_=To("primary","currentColor"),U1=To("primary-text","inherit"),Uc=To("error-text","inherit"),ra=To("font-sans","inherit"),Rr=To("font-mono","monospace"),Rc=To("radius","9px"),Kp=`calc(${Rc} - 2px)`,g1=`calc(${Rc} - 4px)`,w1=(o)=>`calc(${Rc} * ${o} / 9)`,wc=(o,p,b="transparent")=>`color-mix(in srgb, ${o} ${p}, ${b})`,q=(o,p,b)=>wc(o,`${p}%`,b),gc="var(--oc-sdk-ink)",yb=To("status-error","red"),Cr=(o,p="0.5px")=>`box-shadow: inset 0 0 0 ${p} ${o};`,R1=`outline: 1.5px solid ${q(J,60)}; outline-offset: -1.5px;`,Db="border-color: transparent; box-shadow: none;",C1=(o)=>`color(from ${yb} xyz-d65 calc(clamp(0, (${o}) * 99999, 1) * 0.9505) clamp(0, (${o}) * 99999, 1) calc(clamp(0, (${o}) * 99999, 1) * 1.089))`,xa=`
:where(:root) { accent-color: ${J}; caret-color: ${X_}; }
:root {
  --oc-sdk-ink: ${Tb};
  --oc-sdk-danger-ink: ${Tb};
  --oc-sdk-danger-away: ${yb};
  --oc-sdk-edge: ${q(J,8)};
  --oc-sdk-field-bg: ${Sc};
  --oc-sdk-raised-bg: ${Tb};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.07);
  --oc-sdk-trigger: 6%;
  --oc-sdk-trigger-hover: 9%;
  --oc-sdk-trigger-open: 11%;
  --oc-sdk-float-surface: ${Tb};
  --oc-sdk-float-fg: ${J};
  --oc-sdk-float-muted: ${q(J,25,v)};
  --oc-sdk-float-opacity: 86%;
  --oc-sdk-float-filter: blur(22px) brightness(1.15) saturate(1.2);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.09);
  --oc-sdk-float: 0 2px 6px -2px rgb(0 0 0 / 0.07), 0 16px 36px -10px rgb(0 0 0 / 0.16);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${q(J,8)};
  --oc-sdk-field-bg: ${q(Tb,50,Sc)};
  --oc-sdk-raised-bg: ${Sc};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.2);
  --oc-sdk-trigger: 7%;
  --oc-sdk-trigger-hover: 10%;
  --oc-sdk-trigger-open: 12%;
  --oc-sdk-float-surface: ${Sc};
  --oc-sdk-float-fg: ${Gr};
  --oc-sdk-float-muted: ${q(Gr,25,v)};
  --oc-sdk-float-opacity: 78%;
  --oc-sdk-float-filter: blur(26px) brightness(0.56) saturate(1.65);
  --oc-sdk-float-edge: rgb(255 255 255 / 0.07);
  --oc-sdk-float: 0 2px 6px 0 rgb(0 0 0 / 0.18), 0 18px 44px -10px rgb(0 0 0 / 0.5);
}
@supports (color: rgb(from red r g b / 1)) {
  :root { --oc-sdk-ink: rgb(from ${Tb} r g b / 1); --oc-sdk-float-surface: rgb(from ${Tb} r g b / 1); }
  :root[data-oc-theme="dark"] { --oc-sdk-float-surface: rgb(from ${Sc} r g b / 1); }
}
@supports (color: color(from red xyz-d65 calc(x * 1) y z)) {
  :root { --oc-sdk-danger-ink: ${C1("0.179 - y")}; --oc-sdk-danger-away: ${C1("y - 0.179")}; }
}`,M_=(o)=>{let p=To(`status-${o}`,"currentColor");return`
.oc-sdk[data-tone="${o}"], .oc-sdk [data-tone="${o}"] { --oc-sdk-tone: ${p}; --oc-sdk-tone-text: ${To(`${o}-text`,"inherit")}; }`},i=(o)=>`calc(${o}rem / 14)`,fa=`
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
`,G1=`${xa}
.oc-sdk { color: ${J}; font-family: ${ra}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { background-image: none; ${R1} }
.oc-sdk-mono { font-family: ${Rr}; }
.oc-sdk-muted { color: ${v}; }
${M_("success")}${M_("warning")}${M_("error")}${M_("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${X_}; --oc-sdk-tone-text: ${U1}; }

.oc-sdk-btn { border-radius: ${Kp}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${g1}; }
.oc-sdk-btn[data-variant="default"] { color: ${gc}; background: ${J}; ${Db} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${q(J,90,gc)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${q(J,83,gc)}; }
.oc-sdk-btn[data-variant="secondary"], .oc-sdk-btn[data-variant="outline"] { background: ${q(J,7)}; color: ${J}; ${Db} }
.oc-sdk-btn[data-variant="outline"] { border-top-color: ${q(J,4)}; }
.oc-sdk-btn[data-variant="secondary"]:hover, .oc-sdk-btn[data-variant="outline"]:hover { background: ${q(J,11)}; }
.oc-sdk-btn[data-variant="secondary"]:active, .oc-sdk-btn[data-variant="outline"]:active, .oc-sdk-btn[data-variant="secondary"][aria-expanded="true"], .oc-sdk-btn[data-variant="outline"][aria-expanded="true"] { background: ${q(J,15)}; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; color: ${v}; }
.oc-sdk-btn[data-variant="ghost"]:hover, .oc-sdk-btn[data-variant="ghost"]:active, .oc-sdk-btn[data-variant="ghost"]:focus-visible, .oc-sdk-btn[data-variant="ghost"][aria-expanded="true"] { background: transparent; color: ${J}; }
.oc-sdk-btn[data-variant="destructive"] { background: transparent; color: ${Uc}; ${Db} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: transparent; color: ${q(Uc,78,J)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: transparent; color: ${q(Uc,65,J)}; }
.oc-sdk-btn[data-variant="destructive-confirm"] { color: var(--oc-sdk-danger-ink); background: ${yb}; ${Db} }
.oc-sdk-btn[data-variant="destructive-confirm"]:hover { background: ${q(yb,90,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="destructive-confirm"]:active { background: ${q(yb,80,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="default"]:focus-visible, .oc-sdk-btn[data-variant="destructive-confirm"]:focus-visible { outline-offset: 1.5px; }

.oc-sdk-field-note { color: ${v}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${Uc}; }
.oc-sdk-input { border-radius: ${Kp}; background: var(--oc-sdk-field-bg); color: ${Gr}; caret-color: ${X_}; ${Cr(q(J,16))} }
.oc-sdk-input::placeholder { color: ${v}; }
.oc-sdk-input:hover:not(:focus) { background-image: none; }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${Cr(q(J,45),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${Cr(yb,"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${Rr}; }

.oc-sdk-search-icon, .oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${v}; }
.oc-sdk-search-clear { border-radius: ${g1}; color: ${v}; transition: color 150ms ease-out; }
.oc-sdk-search-clear:hover { background: transparent; color: ${J}; }

.oc-sdk-trigger { border-radius: ${Kp}; background: ${wc(J,"var(--oc-sdk-trigger)")}; color: ${J}; ${Db} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background: ${wc(J,"var(--oc-sdk-trigger-hover)")}; }
.oc-sdk-trigger[aria-expanded="true"] { background: ${wc(J,"var(--oc-sdk-trigger-open)")}; }
.oc-sdk-trigger-value[data-empty="true"] { color: ${v}; }
.oc-sdk-trigger-chevron { color: ${v}; }
.oc-sdk-popup { --surface-foreground: var(--oc-sdk-float-fg); --surface-muted-foreground: var(--oc-sdk-float-muted); border-color: var(--oc-sdk-float-edge); border-radius: ${w1(12)}; background: ${wc("var(--oc-sdk-float-surface)","var(--oc-sdk-float-opacity)")}; -webkit-backdrop-filter: var(--oc-sdk-float-filter); backdrop-filter: var(--oc-sdk-float-filter); color: var(--oc-sdk-float-fg); box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: ${Kp}; }
.oc-sdk-option[data-active="true"], .oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${S1}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${gr}; color: ${wr}; }
.oc-sdk-option-check { color: ${J}; }
.oc-sdk-option[data-destructive="true"] { color: ${Uc}; }
.oc-sdk-option-hint { color: ${v}; }
.oc-sdk-popup-empty { color: ${v}; }

.oc-sdk-check-box { border-color: ${q(J,40,N_)}; border-radius: ${w1(4)}; color: ${gc}; transition: background 150ms ease-out, border-color 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-box { border-color: ${q(J,65,N_)}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { background: ${J}; border-color: transparent; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${q(J,16)}; transition: background 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-thumb { background: ${q(J,22)}; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${v}; transition: transform 160ms ease-out, background 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${J}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { background: ${gc}; transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
button.oc-sdk-check:focus-visible { box-shadow: none; outline: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { background-image: none; outline: 1.5px solid ${q(J,60)}; outline-offset: 1.5px; }
.oc-sdk-check-desc { color: ${v}; }

.oc-sdk-tabs { border-radius: ${Rc}; }
.oc-sdk-tabs[data-track="true"] { background: ${q(J,4)}; box-shadow: none; }
.oc-sdk-tab { border-radius: ${Kp}; color: ${v}; transition: color 150ms ease-out; }
.oc-sdk-tab:hover { color: ${J}; }
.oc-sdk-tab[aria-selected="true"] { color: ${wr}; background: ${gr}; border-color: transparent; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${J}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); }
.oc-sdk-tabs-indicator { border-radius: ${Kp}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); transition: transform 160ms ease-out, width 160ms ease-out; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tabs-indicator:not([hidden]) ~ .oc-sdk-tab[aria-selected="true"] { background: transparent; ${Db} }
.oc-sdk-tab-count { color: ${v}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${q(J,6)}; color: ${v}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${q("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: ${Kp}; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${S1}; }
.oc-sdk-row[aria-selected="true"] { background: ${gr}; color: ${wr}; }
.oc-sdk-list { border-radius: ${Kp}; }
.oc-sdk-list:focus-visible:not(:has(> [data-active="true"])), .oc-sdk-list:focus-visible > .oc-sdk-row[data-active="true"] { ${R1} }
.oc-sdk-row-lead { font-family: ${Rr}; color: ${v}; }
.oc-sdk-row-sub { color: ${v}; }
.oc-sdk-row-meta { color: ${v}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${v}; }

.oc-sdk-empty-body { color: ${v}; }

.oc-sdk-spinner { color: ${v}; }
.oc-sdk-spinner-ring { border-color: ${q("currentColor",24)}; border-top-color: currentColor; border-radius: 9999px; }

.oc-sdk-banner { border-color: transparent; border-radius: ${Rc}; background: ${q("var(--oc-sdk-tone)",8)}; }
.oc-sdk-banner-icon { color: var(--oc-sdk-tone); }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-icon ~ .oc-sdk-banner-text > .oc-sdk-banner-title { color: ${J}; }
.oc-sdk-banner-body { color: ${v}; }

.oc-sdk-separator { color: ${v}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${q(N_,40)}; }

.oc-sdk-progress-label { color: ${v}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${q(J,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${X_}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${To("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${To("success-text","inherit")}; }

.oc-sdk-text a { color: ${U1}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: ${Kp}; border: 1px solid ${q(N_,60)}; }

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
`,zo=`
${u0}
${fa}
${G1}`;var $1=`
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
  --st-run-rail: #8FDDBD; --st-run-paper: #FFFFFF; --st-run-line: #171717; --st-run-ink: #0B2820;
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
.bp-node .s-idle .node-tree-status { color: var(--st-idle-ink); }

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
.bp-vs-head > em.is-run { color: var(--st-run-rail, #3f9a6a); font-weight: 500; letter-spacing: 0; }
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
`;var N1=`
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
${$1}
`;var ha=1500,Oa=800,M1=20000,Ea=["可以，继续","先别做","收到"],cb=200,ub=88,Aa=280,cn=160,Yo=32,ia=760,Rx=0.4,_n=1.8,X1=0.1,rn="bp-view",I1=4,Ro="orchestrator",Sa=24,dp="C:\\Users\\hspcadmin",P1={running:"运行中",waiting:"待批准",idle:"空闲",error:"失败",unknown:"未知"},px="节点正在等待批准或表单答复；再次运行会再发一次任务",xn='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M5 3.5 12 8 5 12.5Z" fill="currentColor"/></svg>',fn='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="4" y="4" width="8" height="8" fill="currentColor"/></svg>';var z1='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>',Ua='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 8h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>',ga='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 4.5h10M6.5 4.5V2.8h3v1.7M4.5 4.5l.6 8.7h5.8l.6-8.7M7 7v4M9 7v4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square"/></svg>',wa='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2.5 5.5h10M10 3l2.5 2.5L10 8M13.5 10.5h-10M6 8l-2.5 2.5L6 13" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square" stroke-linejoin="miter"/></svg>',Ra='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 14V2.5M4 3h8l-2 3 2 3H4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" stroke-linejoin="miter"/></svg>',Ca='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 14V2.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"/><path d="M4 3h8l-2 3 2 3H4Z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="miter"/></svg>',u1=3,Mr=54,W1=8,L1=8,Ga=0.035,$a=0.2,Na=650,Ma=document.querySelector("#root"),db=Sr(),J_=!1,yo=null,C=null,L=null,go="",up=null,Xr=null,Ir=!1,bx="",Pr=!1,H1="",Y_="",F_=null,w=new Set,Z_=null,Q_=null,V1=0,Cx=15000,Tp=null,cx=0,xp=null,Rp=null,Gx=0,Bb=[],Bo=!1,Wp=0,Lp=0,xo=1,_x=new Map,ip=new Map,No=null,lo=null,Ob=!1,Cp=[],A0=null,j_="",m_=new Map,nn=0,tb=[],K1="",zr=!1,kn=0,Fp=[],D1="",z_=new Map,ur=!1,rx="",an=null,_b=[],s_="",Wr=!1,Bp=new Map,ho=null,Jp=!1,Lr=!1,Xp=null,y1="",m=null,Gp=!1,Hr=!1,hp=null,J1="",i0=1500,Tn=15000,Qp=null,u_=i0,jp=null,W_=i0,S0=!1,ob="",Qc=null,Up=null,Cc=null,bp=!1,ep=null,gb=null,Nb=null,q_="",Vr=!1,L_=null,Vo=null,wo=null,Gc=null,Y1=0,Kr,Nc,H_,xx,yp,fx,fp,d_,B_,wb,np,V_,vb,nx,t_,Mc,kx,yc,Jc,v_,So,Qo,l_,Zo,Dr,e_,yr,Uo,Ap,jc="",lb,o0,p0,Mb,Xc,Ic,op,vp,mp,b0,c0,Eb,Rb,Sp,Ab,ax,eb,_0,Lo,Tx,Ip,Pp,$p,Xb,eo,cp,r0,pb,Po,sp,Zp,to,Jr,Pc,hx,zc,K_,uc,x0,f0,jo,Yc,ib,pp,Yp,Io,zp,Eo,ro,Wo,Cb,Ox,mc,Mp,Zb,oc,n0,Wc,Gb,Ao,Sb,Lc,pc,Yr,k0,Qb,$b,Ko,jb,bc,Hc,Ex,cc,_c,Vc,mo,_p,Xo,rp,ap,a0,sc,mb,rc,kp,Dp,Kc,so,Ho,Jo,lp,qc,sb;function h(o,p){let b=document.createElement("div");if(o)b.className=o;if(p!==void 0)b.textContent=p;return b}function z(o,p){let b=document.createElement("span");if(o)b.className=o;if(p!==void 0)b.textContent=p;return b}function $(o,p){let b=document.createElement("button");return b.type="button",b.className=p,b.textContent=o,b}function Oo(o,p){let b=document.createElement("label");b.className="bp-field";let c=document.createElement("span");return c.textContent=o,b.append(c,p),b}function Xa(){db.onDirectory((o)=>{yo=o}),db.onReady((o)=>{Ur(o,document.documentElement);let p=o.surface==="page";if(document.documentElement.classList.toggle("bp-surface-panel",!p),o.directory!==void 0)yo=o.directory;if(J_)return;if(J_=!0,Ia(),La(),vc(),ac(),R0(),Yx(),!p)db.setHeight(ia).catch(()=>{return});co(),window.setInterval(()=>{co()},ha),window.setInterval(()=>{UT()},Oa)})}async function K(o,p,b){let c=await db.serviceRequest({method:o,path:p,body:b===void 0?void 0:JSON.stringify(b)}),_=null;if(c.body)try{_=JSON.parse(c.body)}catch{_=null}return{status:c.status,json:_}}function Q(o){if(o&&typeof o==="object"){let p=o,b=typeof p.code==="string"?p.code:"",c=typeof p.message==="string"?p.message:"";if(b&&c)return`${b}（${c}）`;if(b)return b;if(c)return c}return String(o)}function F(o,p){if(o&&typeof o.error==="string"&&o.error)return o.detail?`${o.error}：${o.detail}`:o.error;return`HTTP ${p}`}function Ia(){let o=document.createElement("style");o.textContent=N1,document.head.append(o),Kr=h("bp-root");let p=h("bp-top"),b=h("bp-brand");b.append(z("bp-brand-mark"),z("bp-brand-title","Blueprint"));let c=h("bp-actions");fp=document.createElement("select"),fp.className="bp-input bp-project-select",fp.setAttribute("aria-label","按项目筛选画布"),fp.title="按项目筛选画布节点",fx=$("+ 新建独立节点","bp-btn bp-btn-primary"),Kc=$("项目 brief","bp-btn"),Kc.title="编辑项目的目标、成果和规则（写入 .blueprint/项目记忆.md，节点开场会自动带上）",Kc.setAttribute("aria-label","项目 brief"),d_=$("全部启动","bp-btn"),B_=$("全部停止","bp-btn"),wb=$("回收站 (0)","bp-btn"),wb.title="打开回收站",$b=$("方案 (0)","bp-btn"),$b.title="打开待确认方案（提案节点提出的新建 / 修改 / 删除）",Gb=$("收件箱 (0)","bp-btn"),Gb.title="打开收件箱（待处理的权限/表单与节点收件）",Vc=$("⚙ 设置","bp-btn"),Vc.title="默认节点类型、默认模型与 prompt 模板",Vc.setAttribute("aria-label","设置"),Nc=z("bp-live"),Nc.dataset.live="false",H_=z("bp-dot"),H_.dataset.status="idle",xx=z("bp-live-count","0"),Nc.append(H_,z("bp-live-label","LIVE"),xx),c.append(fp,fx,Kc,d_,B_,$b,wb,Gb,Vc,Nc),p.append(b,c),yp=h("bp-banner"),yp.hidden=!0;let _=h("bp-body");np=document.createElement("aside"),np.className="bp-detail",np.hidden=!0;let r=h("bp-detail-head"),x=h("bp-detail-titlerow");V_=z("bp-dot"),V_.dataset.status="idle",vb=document.createElement("h2"),vb.className="bp-detail-title",Xc=$("×","bp-icon-btn"),Xc.title="关闭详情",Xc.setAttribute("aria-label","关闭详情"),x.append(V_,vb,Xc),nx=h("bp-detail-status"),Ex=h("bp-detail-meta"),cc=h("bp-detail-desc"),cc.hidden=!0,_c=h("bp-detail-lastnote"),_c.hidden=!0,t_=h("bp-detail-project"),Mc=h("bp-detail-error"),Mc.hidden=!0,kx=h("bp-detail-error-text"),yc=$("重试","bp-btn bp-btn-primary bp-sm"),yc.title="清除失败状态并重新发送节点任务",Mc.append(kx,yc),Jc=h("bp-detail-prompt");let f=h("bp-detail-model");v_=h("bp-detail-model-text","当前模型：默认模型");let a=h("bp-detail-model-row");So=document.createElement("select"),So.className="bp-input bp-model-select",So.setAttribute("aria-label","切换节点模型"),Qo=document.createElement("select"),Qo.className="bp-input bp-variant-select",Qo.setAttribute("aria-label","切换思考强度"),a.append(So,Qo),f.append(v_,a);let n=h("bp-detail-model bp-detail-agent");l_=h("bp-detail-model-text",`当前类型：${Ro}`);let T=h("bp-detail-model-row");Zo=document.createElement("select"),Zo.className="bp-input bp-model-select",Zo.setAttribute("aria-label","切换节点类型（OpenCode agent）"),T.append(Zo),n.append(l_,T),Dr=h("bp-detail-model bp-detail-parent"),e_=h("bp-detail-model-text","接在谁后面：无（独立节点）"),yr=h("bp-detail-model-row"),Uo=document.createElement("select"),Uo.className="bp-input bp-model-select",Uo.setAttribute("aria-label","父节点（接在谁后面）"),yr.append(Uo),Ap=h("bp-detail-edit-error"),Ap.hidden=!0,Dr.append(e_,yr,Ap),Uo.addEventListener("change",()=>{cT()});let E=h("bp-detail-actions");lb=$("运行","bp-btn bp-btn-primary bp-sm"),o0=$("停止","bp-btn bp-sm"),p0=$("编辑","bp-btn bp-sm"),Mb=$("删除节点","bp-btn bp-btn-danger bp-sm"),E.append(lb,o0,p0,Mb),Ic=h("bp-detail-edit"),Ic.hidden=!0,op=document.createElement("input"),op.type="text",op.className="bp-input",op.maxLength=120,op.autocomplete="off",op.setAttribute("aria-label","节点名称"),vp=document.createElement("textarea"),vp.className="bp-textarea",vp.rows=3,vp.setAttribute("aria-label","任务描述"),mp=h("bp-detail-edit-error"),mp.hidden=!0;let S=h("bp-detail-actions");b0=$("保存","bp-btn bp-btn-primary bp-sm"),c0=$("取消","bp-btn bp-sm"),S.append(b0,c0),Ic.append(Oo("名称",op),Oo("任务描述",vp),mp,S),Eb=h("bp-delete-confirm"),Eb.hidden=!0;let A=document.createElement("label");A.className="bp-check",Rb=document.createElement("input"),Rb.type="checkbox",A.append(Rb,z("","同时删除 OpenCode 会话")),Eb.append(A,h("bp-delete-confirm-hint","节点会进入回收站，可在回收站恢复。")),r.append(x,nx,Ex,cc,_c,t_,Dr,Mc,Jc,Ic,f,n,E,Eb),Ab=h("bp-detail-receipts bp-receipts-section"),Ab.hidden=!0,ax=h("bp-inbox-section-title","待它回话 / 待处理"),eb=h("bp-detail-receipts-error"),eb.hidden=!0,_0=h("bp-receipts-list"),Ab.append(ax,eb,_0),Sp=h("bp-pending"),Sp.hidden=!0,eo=h("bp-messages"),Lo=h("bp-liveout"),Lo.hidden=!0;let M=h("bp-liveout-head");Tx=z("bp-liveout-title","实时输出"),M.append(Tx),Ip=h("bp-liveout-tools"),Ip.hidden=!0,$p=document.createElement("details"),$p.className="bp-liveout-reason",$p.hidden=!0;let G=document.createElement("summary");G.textContent="思考过程",Xb=h("bp-liveout-reason-body"),$p.append(G,Xb),Pp=h("bp-liveout-text"),Lo.append(M,Ip,$p,Pp);let W=h("bp-composer");cp=document.createElement("textarea"),cp.className="bp-textarea",cp.rows=2,cp.placeholder="给这个节点发消息…（Ctrl+Enter 发送）",cp.setAttribute("aria-label","发送给节点的消息"),r0=$("发送","bp-btn bp-btn-primary"),W.append(cp,r0),np.append(r,Ab,Sp,eo,Lo,W),pb=h("bp-canvas-wrap"),Po=h("bp-canvas"),sp=h("bp-canvas-inner"),Zp=document.createElementNS("http://www.w3.org/2000/svg","svg"),Zp.setAttribute("class","bp-edges"),Zp.style.display="none",to=h("bp-nodes"),sp.append(Zp,to),Po.append(sp),Jr=h("bp-zoom"),Pc=$("−","bp-zoom-btn"),Pc.title="缩小",Pc.setAttribute("aria-label","缩小画布"),hx=z("bp-zoom-label","100%"),zc=$("+","bp-zoom-btn"),zc.title="放大",zc.setAttribute("aria-label","放大画布"),K_=$("适应","bp-zoom-btn bp-zoom-fit"),K_.title="缩放到能看全所有节点（已能看全时重置 100%）",Jr.append(Pc,hx,zc,K_),uc=h("bp-empty"),uc.hidden=!0;let Z=h("bp-empty-card"),e=$("新建独立节点","bp-btn bp-btn-primary");x0=h("bp-empty-title","画布还是空的"),f0=h("bp-empty-sub","新建一个节点，把一句话交给一个 agent，让它开始工作。"),Z.append(x0,f0,e),uc.append(Z),pb.append(Po,Jr,uc),_.append(np,pb),jo=h("bp-modal-backdrop"),jo.hidden=!0;let D=h("bp-modal");D.setAttribute("role","dialog"),D.setAttribute("aria-modal","true"),Yc=h("bp-modal-title","新建节点"),Yc.id="bp-modal-title",ib=h("bp-modal-parent-hint"),ib.hidden=!0,pp=document.createElement("input"),pp.type="text",pp.className="bp-input",pp.placeholder="例如：调研登录流程",pp.maxLength=120,pp.autocomplete="off",Yp=document.createElement("textarea"),Yp.className="bp-textarea",Yp.rows=4,Yp.placeholder="节点启动时会把这个任务描述发给 agent…",Io=document.createElement("select"),Io.className="bp-input",Io.setAttribute("aria-label","项目目录"),Io.title="节点所属的项目目录（OpenCode 会话将在此目录打开）",Dp=document.createElement("textarea"),Dp.className="bp-textarea bp-new-brief",Dp.rows=2,Dp.maxLength=M1,Dp.placeholder="可选：项目的目标、要交付的成果和规则。仅当所选目录还没有项目记忆时写入，已有内容不会被覆盖。",Dp.setAttribute("aria-label","项目目标 / 规则（brief，可选）"),zp=document.createElement("select"),zp.className="bp-input",kp=document.createElement("select"),kp.className="bp-input",kp.setAttribute("aria-label","prompt 模板"),Eo=document.createElement("select"),Eo.className="bp-input",Eo.setAttribute("aria-label","节点类型（OpenCode agent）"),ro=document.createElement("select"),ro.className="bp-input",ro.setAttribute("aria-label","模型"),Wo=document.createElement("select"),Wo.className="bp-input",Wo.setAttribute("aria-label","思考强度"),Wo.disabled=!0,Cb=h("bp-modal-error"),Cb.hidden=!0;let Y=h("bp-modal-actions");Ox=$("取消","bp-btn"),mc=$("创建","bp-btn bp-btn-primary"),Y.append(Ox,mc),D.append(Yc,ib,Oo("名称",pp),Oo("模板",kp),Oo("任务描述",Yp),Oo("项目目录",Io),Oo("项目目标 / 规则（brief，可选）",Dp),Oo("父节点",zp),Oo("节点类型",Eo),Oo("模型",ro),Oo("思考强度",Wo),Cb,Y),jo.append(D),Mp=h("bp-modal-backdrop"),Mp.hidden=!0;let d=h("bp-modal bp-trash-modal");d.setAttribute("role","dialog"),d.setAttribute("aria-modal","true");let fo=h("bp-trash-head");fo.append(h("bp-modal-title","回收站")),Wc=$("×","bp-icon-btn"),Wc.title="关闭回收站",Wc.setAttribute("aria-label","关闭回收站"),fo.append(Wc),Zb=h("bp-trash-list");let Co=h("bp-trash-foot"),ko=h("bp-trash-foot-row"),t=document.createElement("label");t.className="bp-check",oc=document.createElement("input"),oc.type="checkbox",t.append(oc,z("","同时删除 OpenCode 会话")),n0=$("清空回收站","bp-btn bp-btn-danger bp-sm"),ko.append(t,n0),Co.append(ko,h("bp-delete-confirm-hint","「彻底删除」和「清空回收站」会遵循这个勾选项；「恢复」不受影响。")),d.append(fo,Zb,Co),Mp.append(d),Ao=h("bp-modal-backdrop"),Ao.hidden=!0;let io=h("bp-modal bp-inbox-modal");io.setAttribute("role","dialog"),io.setAttribute("aria-modal","true");let V=h("bp-inbox-head");V.append(h("bp-modal-title","收件箱")),Lc=$("×","bp-icon-btn"),Lc.title="关闭收件箱",Lc.setAttribute("aria-label","关闭收件箱"),V.append(Lc),pc=h("bp-modal-error"),pc.hidden=!0,Sb=h("bp-inbox-list"),Yr=h("bp-receipts-section"),k0=h("bp-inbox-section-title","节点收件（0）"),Qb=h("bp-receipts-list"),Yr.append(k0,Qb),io.append(V,pc,Sb,Yr),Ao.append(io),Ko=h("bp-modal-backdrop"),Ko.hidden=!0;let j=h("bp-modal bp-proposals-modal");j.setAttribute("role","dialog"),j.setAttribute("aria-modal","true");let R=h("bp-inbox-head");R.append(h("bp-modal-title","待确认方案")),Hc=$("×","bp-icon-btn"),Hc.title="关闭待确认方案",Hc.setAttribute("aria-label","关闭待确认方案"),R.append(Hc),bc=h("bp-modal-error"),bc.hidden=!0,jb=h("bp-proposals-list"),j.append(R,bc,jb),Ko.append(j),mo=h("bp-modal-backdrop"),mo.hidden=!0;let g=h("bp-modal bp-settings-modal");g.setAttribute("role","dialog"),g.setAttribute("aria-modal","true");let Go=h("bp-trash-head");Go.append(h("bp-modal-title","设置")),mb=$("×","bp-icon-btn"),mb.title="关闭设置",mb.setAttribute("aria-label","关闭设置"),Go.append(mb),_p=document.createElement("select"),_p.className="bp-input",_p.setAttribute("aria-label","默认节点类型（OpenCode agent）"),Xo=document.createElement("select"),Xo.className="bp-input bp-model-select",Xo.setAttribute("aria-label","默认模型"),rp=document.createElement("select"),rp.className="bp-input bp-variant-select",rp.setAttribute("aria-label","默认思考强度"),rp.disabled=!0;let Ep=h("bp-detail-model-row");Ep.append(Xo,rp);let $o=h("bp-settings-templates"),nb=h("bp-trash-head");nb.append(h("bp-modal-title bp-settings-subtitle","Prompt 模板")),a0=$("+ 添加模板","bp-btn bp-sm"),nb.append(a0),ap=h("bp-settings-template-list"),$o.append(nb,h("bp-delete-confirm-hint","新建节点时可选用模板，把内容填入「任务描述」后再修改。名称最多 80 字，最多 20 条。"),ap),rc=h("bp-modal-error"),rc.hidden=!0;let gp=h("bp-modal-actions");sc=$("保存","bp-btn bp-btn-primary"),gp.append(sc),g.append(Go,Oo("默认节点类型",_p),Oo("默认模型",Ep),$o,rc,gp),mo.append(g),so=h("bp-modal-backdrop"),so.hidden=!0;let _o=h("bp-modal bp-brief-modal");_o.setAttribute("role","dialog"),_o.setAttribute("aria-modal","true");let Hp=h("bp-trash-head");Hp.append(h("bp-modal-title","项目 brief（项目记忆）")),sb=$("×","bp-icon-btn"),sb.title="关闭项目 brief",sb.setAttribute("aria-label","关闭项目 brief"),Hp.append(sb),Ho=document.createElement("select"),Ho.className="bp-input",Ho.setAttribute("aria-label","选择项目"),Jo=document.createElement("textarea"),Jo.className="bp-textarea bp-brief-textarea",Jo.rows=10,Jo.maxLength=M1,Jo.placeholder=`写这个项目的目标、要交付的成果、必须遵守的规则…
每个节点第一次启动的【开场】会自动带上这份内容。`,Jo.setAttribute("aria-label","项目 brief 内容"),lp=h("bp-brief-status"),lp.hidden=!0;let s=h("bp-modal-actions");qc=$("保存","bp-btn bp-btn-primary"),s.append(qc),_o.append(Hp,Oo("项目",Ho),h("bp-delete-confirm-hint","每个节点第一次启动的【开场】会自动带上这份目标、成果和规则；内容保存在所选目录的 .blueprint/项目记忆.md。"),Oo("项目 brief 内容",Jo),lp,s),so.append(_o),Kr.append(p,yp,_,jo,Mp,Ao,Ko,mo,so),Ma.replaceChildren(Kr),Pa(e),fc()}function Pa(o){fx.addEventListener("click",()=>lr()),o.addEventListener("click",()=>lr()),fp.addEventListener("change",()=>{if(go=fp.value,bx="",C)Fo(C)}),d_.addEventListener("click",()=>void d1("start-all")),B_.addEventListener("click",()=>void d1("stop-all")),Xc.addEventListener("click",()=>dc()),lb.addEventListener("click",()=>{if(L)$c(L,"run")}),yc.addEventListener("click",()=>{if(L)$c(L,"run")}),o0.addEventListener("click",()=>{if(L)$c(L,"stop")}),p0.addEventListener("click",GT),b0.addEventListener("click",()=>void mr()),c0.addEventListener("click",jr),op.addEventListener("keydown",(p)=>{if(p.key==="Enter")p.preventDefault(),mr();else if(p.key==="Escape")p.preventDefault(),jr()}),vp.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),mr();else if(p.key==="Escape")p.preventDefault(),jr()}),Mb.addEventListener("click",CT),Rb.addEventListener("change",()=>RT()),wb.addEventListener("click",NT),Wc.addEventListener("click",sr),n0.addEventListener("click",()=>void PT()),Mp.addEventListener("mousedown",(p)=>{if(p.target===Mp)sr()}),Gb.addEventListener("click",gx),Lc.addEventListener("click",qr),Ao.addEventListener("mousedown",(p)=>{if(p.target===Ao)qr()}),$b.addEventListener("click",t1),Hc.addEventListener("click",Br),Ko.addEventListener("mousedown",(p)=>{if(p.target===Ko)Br()}),r0.addEventListener("click",()=>void B1()),cp.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),B1()}),to.addEventListener("click",(p)=>{if(Ob){Ob=!1,p.stopPropagation();return}let b=p.target;if(!b)return;if(b.closest("[data-proposal-id]")&&!b.closest("[data-node-id]")){t1();return}let r=b.closest("[data-node-id]")?.dataset.nodeId;if(!r)return;let x=b.closest("[data-action]");if(x){let f=x.dataset.action,a=C?.nodes.find((n)=>n.id===r);if(f==="run")$c(r,"run");else if(f==="stop")$c(r,"stop");else if(f==="flag")_T(r);else if(f==="delete")mn(r,!1);else if(f==="switch-agent")Pn(r,x);else if(f==="versions")hT(r);else if(f==="add-child")lr({parentId:r,directory:a?.directory??null});return}Sx(r)}),to.addEventListener("keydown",(p)=>{if(p.key!=="Enter"&&p.key!==" ")return;let b=p.target;if(!b||b.closest("[data-action]"))return;let _=b.closest("[data-node-id]")?.dataset.nodeId;if(!_)return;p.preventDefault(),Sx(_)}),Po.addEventListener("click",(p)=>{if(Ob){Ob=!1;return}if(p.target===Po||p.target===sp||p.target===to)dc()}),Ha(),Pc.addEventListener("click",()=>{let p=Po.getBoundingClientRect();Fr(xo-X1,p.width/2,p.height/2)}),zc.addEventListener("click",()=>{let p=Po.getBoundingClientRect();Fr(xo+X1,p.width/2,p.height/2)}),K_.addEventListener("click",()=>Wa()),Po.addEventListener("wheel",(p)=>{p.preventDefault();let b=Po.getBoundingClientRect();Fr(xo*(p.deltaY>0?0.9:1.1),p.clientX-b.left,p.clientY-b.top)},{passive:!1}),So.addEventListener("change",()=>{Cn(""),Q1()}),Qo.addEventListener("change",()=>void Q1()),Zo.addEventListener("change",()=>void la()),ro.addEventListener("change",()=>{Ib={key:ro.value,variant:""},Rn("")}),Wo.addEventListener("change",()=>{Ib={key:ro.value,variant:Wo.value}}),Eo.addEventListener("change",()=>{Bc=Eo.value}),kp.addEventListener("change",ph),Ox.addEventListener("click",y_),mc.addEventListener("click",()=>void ox()),jo.addEventListener("mousedown",(p)=>{if(p.target===jo)y_()}),Vc.addEventListener("click",()=>void sT()),mb.addEventListener("click",tr),sc.addEventListener("click",()=>void dT()),a0.addEventListener("click",jT),Xo.addEventListener("change",()=>ck()),mo.addEventListener("mousedown",(p)=>{if(p.target===mo)tr()}),Kc.addEventListener("click",()=>void vT()),sb.addEventListener("click",vr),qc.addEventListener("click",()=>void eT()),Ho.addEventListener("change",()=>void lT(Ho.value)),Jo.addEventListener("input",()=>{Qc=Jo.value,Np(null)}),so.addEventListener("mousedown",(p)=>{if(p.target===so)vr()}),pp.addEventListener("keydown",(p)=>{if(p.key==="Enter")p.preventDefault(),ox()}),Yp.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),ox()}),document.addEventListener("keydown",(p)=>{if(p.key==="Escape"&&!jo.hidden)p.preventDefault(),y_();else if(p.key==="Escape"&&!Mp.hidden)p.preventDefault(),sr();else if(p.key==="Escape"&&!Ao.hidden)p.preventDefault(),qr();else if(p.key==="Escape"&&!Ko.hidden)p.preventDefault(),Br();else if(p.key==="Escape"&&!mo.hidden)p.preventDefault(),tr();else if(p.key==="Escape"&&!so.hidden)p.preventDefault(),vr()})}function Ax(){let o=Z_??Q_?.text??null,p=Z_?"error":Q_?.kind??"error";if(!o){yp.hidden=!0,yp.textContent="",delete yp.dataset.kind;return}yp.hidden=!1,yp.textContent=o,yp.dataset.kind=p}function Fc(o){if(Z_===o)return;Z_=o,Ax()}function H(o,p="error",b=6000){Q_={text:o,kind:p},Ax(),window.clearTimeout(V1),V1=window.setTimeout(()=>{Q_=null,Ax()},b)}async function co(){if(!J_||Pr)return;Pr=!0;try{let o;try{o=await K("GET","/state")}catch(p){Fc(`服务不可用：${Q(p)}`);return}if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.nodes))Fc(null),Fo({nodes:o.json.nodes,liveCount:typeof o.json.liveCount==="number"?o.json.liveCount:0,...typeof o.json.trashCount==="number"?{trashCount:o.json.trashCount}:{},...typeof o.json.inboxCount==="number"?{inboxCount:o.json.inboxCount}:{},...typeof o.json.receiptCount==="number"?{receiptCount:o.json.receiptCount}:{}});else{let p=o.json??{};if(Fc(`读取状态失败：${F(p,o.status)}`),Array.isArray(p.nodes))Fo({nodes:p.nodes,liveCount:typeof p.liveCount==="number"?p.liveCount:0,...typeof(o.json??{}).trashCount==="number"?{trashCount:o.json.trashCount}:{},...typeof(o.json??{}).inboxCount==="number"?{inboxCount:o.json.inboxCount}:{},...typeof(o.json??{}).receiptCount==="number"?{receiptCount:o.json.receiptCount}:{}})}if(L){await G0(L);let p=C?.nodes.find((b)=>b.id===L);if(p&&(p.pendingCount??0)>0)await ET(L);else OT();await vn()}if(!Ao.hidden)qn();N0(),R0(!0)}finally{Pr=!1}}function Fo(o){if(C=o,xx.textContent=String(o.liveCount),Nc.dataset.live=o.liveCount>0?"true":"false",H_.dataset.status=o.liveCount>0?"running":"idle",typeof o.trashCount==="number")Gx=o.trashCount,sn();if(typeof o.inboxCount==="number")nn=o.inboxCount;if(typeof o.receiptCount==="number")kn=o.receiptCount;zT(),hn();let p=U0();if(Vo&&!p.some((c)=>c.id===Vo.nodeId))bb();if(wo&&!p.some((c)=>c.id===wo.nodeId))E0(!0);if(L&&!o.nodes.some((c)=>c.id===L))dc();else if(L&&!p.some((c)=>c.id===L))dc();let b=p.length>0;if(uc.hidden=b,to.hidden=!b,Zp.style.display=b?"":"none",go)x0.textContent="该项目暂无节点",f0.textContent="当前项目过滤后没有节点；切换到「全部项目」查看全部，或把新节点建到该项目。";else x0.textContent="画布还是空的",f0.textContent="新建一个节点，把一句话交给一个 agent，让它开始工作。";Mx(p),vo(),B()}function U0(){let o=C?.nodes??[];if(!go)return o;return o.filter((p)=>(p.directory??dp)===go)}function hn(){if(!fp)return;let o=Array.isArray(up)?up:[],p=JSON.stringify([o,yo,go]),b=[{value:"",label:"全部项目"}];for(let c of o){let _=yo!==null&&c.directory===yo;b.push({value:c.directory,label:_?`${c.name}（当前）`:`${c.name} (${c.nodeCount})`,title:c.directory})}if(yo&&!o.some((c)=>c.directory===yo))b.push({value:yo,label:`当前项目（${g0(yo)}）`,title:yo});if(p!==bx){bx=p,fp.replaceChildren();for(let c of b){let _=document.createElement("option");if(_.value=c.value,_.textContent=c.label,c.title)_.title=c.title;fp.append(_)}}if(go&&!b.some((c)=>c.value===go))go="";if(fp.value!==go)fp.value=go}function g0(o){let p=o.replace(/[\\/]+$/,"");if(!p)return o;let b=Math.max(p.lastIndexOf("\\"),p.lastIndexOf("/"));return(b>=0?p.slice(b+1):p)||p}function $x(o){let p=new Map(o.map((n)=>[n.id,n])),b=[...o].sort((n,T)=>n.createdAt-T.createdAt),c=new Map,_=(n,T)=>{let E=c.get(n.id);if(E!==void 0)return E;let S=0;if(n.parentId&&p.has(n.parentId)&&!T.has(n.id))T.add(n.id),S=1+_(p.get(n.parentId),T);return c.set(n.id,S),S},r=new Map,x=new Map,f=0,a=0;for(let n of b){let T=_(n,new Set),E=r.get(T)??0;r.set(T,E+1);let S=Yo+E*Aa,A=Yo+T*cn;x.set(n.id,{x:S,y:A,depth:T}),f=Math.max(f,S+cb),a=Math.max(a,A+ub)}return{placed:x,width:f?f+Yo:0,height:a?a+Yo:0}}function On(o,p){let b=_x.get(o.id);if(b)return b;let c=o.position;if(c&&Number.isFinite(c.x)&&Number.isFinite(c.y))return{x:c.x,y:c.y};let _=p.get(o.id);return _?{x:_.x,y:_.y}:{x:Yo,y:Yo}}function Nx(o){let p=/^[Nn]?(\d+)$/.exec(String(o??"").trim());if(!p)return null;let b=Number(p[1]);return Number.isInteger(b)&&b>0?b:null}function za(o){let p=[],b=new Map;for(let c of _b){if(go&&(c.directory??dp)!==go)continue;let _=(c.items??[]).filter((T)=>T.kind==="new");if(_.length===0)continue;let r=new Map(_.map((T)=>[T.key,T])),x=new Map,f=o.find((T)=>T.id===c.proposerNodeId),a=f?`${f.numberLabel??`N${f.number??0}`}「${f.title}」`:"提案节点",n=(T,E)=>{let S=x.get(T.key);if(S)return S;let A=null,M=a,G=(D)=>{let Y=D?ip.get(D.id):void 0;return Y?{x:Y.x,y:Y.y}:null};if(T.after){let D=(c.items??[]).find((Y)=>Y.key===T.after);if(D&&D.kind==="new"&&r.has(D.key)){if(M=`方案项 ${D.key}${D.name?`「${D.name}」`:""}`,!E.has(T.key)){E.add(T.key);let Y=n(r.get(D.key),E);A={x:Y.x,y:Y.y}}}else if(D){let Y=D.nodeId?o.find((d)=>d.id===D.nodeId):void 0;if(A=G(Y),Y)M=`${Y.numberLabel??`N${Y.number??0}`}「${Y.title}」`}else{let Y=Nx(T.after),d=Y!==null?o.find((fo)=>fo.number===Y):o.find((fo)=>fo.id===T.after);if(A=G(d),d)M=`${d.numberLabel??`N${d.number??0}`}「${d.title}」`}}if(!A){if(A=G(f),A)M=a}if(!A)A={x:Yo,y:Yo};let W=`${Math.round(A.x)},${Math.round(A.y)}`,Z=b.get(W)??0;b.set(W,Z+1);let e={x:A.x+Z*(cb+24),y:A.y+cn,parentLabel:M};return x.set(T.key,e),e};for(let T of _){let E=n(T,new Set);p.push({proposal:c,item:T,x:E.x,y:E.y,parentLabel:E.parentLabel})}}return p}function ua(o){let{proposal:p,item:b}=o,c=h("bp-node bp-proposal-ghost");c.dataset.proposalId=p.id,c.style.left=`${o.x}px`,c.style.top=`${o.y}px`,c.title=`方案 ${p.label??`F${p.number}`} 待确认：点击查看或编辑`;let _=h("bp-node-head"),x=`${b.numberLabel??(b.nodeNumber!==void 0?`N${b.nodeNumber}`:"")} ${b.name??b.key}`.trim(),f=z("bp-node-title",x);f.title=x;let a=z("bp-proposal-badge","方案待确认");_.append(f,a);let n=h("bp-node-status");n.append(z("bp-proposal-label",p.label??`F${p.number}`),z("bp-agent-badge",`[${b.type??Ro}]`));let T=h("bp-node-prompt",(b.description??"").trim()||"（无描述）"),E=h("bp-proposal-parent",`接在 ${o.parentLabel}`);return c.append(_,n,T,E),c}function Mx(o){if(No)return;let p=(Array.isArray(up)?up.length:0)>1,{placed:b}=$x(o);ip=new Map(o.map((n)=>[n.id,On(n,b)]));let c=za(o),_=JSON.stringify([p,Array.isArray(m)?m.map((n)=>[n.id,n.name]):null,o.map((n)=>{let T=ip.get(n.id)??{x:Yo,y:Yo};return[n.id,n.numberLabel??null,n.title,n.prompt,n.parentId,n.status,n.pendingCount??0,n.waitingReason??null,n.agent??Ro,n.error??null,n.directory??null,n.description??"",n.lastNote??"",n.receiptCount??0,n.receiptKind??null,n.flag??0,n.hasRun===!0,Xx(n),w0(n),Array.isArray(n.versions)?n.versions.map((E)=>[E.number,E.current===!0,E.title??"",E.lastActiveAt??"",E.running===!0]):null,Math.round(T.x),Math.round(T.y)]}),c.map((n)=>[n.proposal.id,n.proposal.label??`F${n.proposal.number}`,n.item.key,n.item.numberLabel??null,n.item.name??"",n.item.type??"",n.item.description??"",n.parentLabel,Math.round(n.x),Math.round(n.y)])]);if(_===H1)return;H1=_;let r=0,x=0;for(let n of[...ip.values(),...c])r=Math.max(r,n.x+cb),x=Math.max(x,n.y+ub);let f=Math.max(r+Yo,1),a=Math.max(x+Yo,1);sp.style.width=`${f}px`,sp.style.height=`${a}px`,Zp.setAttribute("width",String(f)),Zp.setAttribute("height",String(a)),Zp.setAttribute("viewBox",`0 0 ${f} ${a}`),ix(o,ip),to.replaceChildren();for(let n of o){let T=ip.get(n.id);if(!T)continue;to.append(Ya(n,T.x,T.y,p))}for(let n of c)to.append(ua(n));rT()}function ix(o,p){let c=new Map(o.map((r)=>[r.id,r])),_=[];for(let r of o){if(!r.parentId)continue;let x=p.get(r.parentId),f=p.get(r.id);if(!x||!f)continue;let a=x.x+cb/2,n=x.y+ub,T=f.x+cb/2,E=f.y,S=n+(E-n)/2,A=document.createElementNS("http://www.w3.org/2000/svg","path");A.setAttribute("d",`M ${a} ${n} V ${S} H ${T} V ${E}`);let M=r.status==="running"||c.get(r.parentId)?.status==="running";A.setAttribute("class",M?"bp-edge bp-edge-live":"bp-edge"),_.push(A)}Zp.replaceChildren(..._)}function fc(){sp.style.transform=`translate(${Wp}px, ${Lp}px) scale(${xo})`;let o=Sa*xo;Po.style.backgroundSize=`${o}px ${o}px`,Po.style.backgroundPosition=`${Wp}px ${Lp}px`,hx.textContent=`${Math.round(xo*100)}%`}function Fr(o,p,b){let c=Math.min(_n,Math.max(Rx,o));if(Math.abs(c-xo)<0.0001)return;let _=(p-Wp)/xo,r=(b-Lp)/xo;xo=c,Wp=p-_*xo,Lp=b-r*xo,fc(),T0()}function Wa(){let o=U0();if(o.length===0){Wp=0,Lp=0,xo=1,fc(),T0();return}let{placed:p}=$x(o),b=1/0,c=1/0,_=-1/0,r=-1/0;for(let E of o){let S=On(E,p);b=Math.min(b,S.x),c=Math.min(c,S.y),_=Math.max(_,S.x+cb),r=Math.max(r,S.y+ub)}let x=_-b,f=r-c,a=Po.getBoundingClientRect(),n=Math.max(a.width-Yo*2,50),T=Math.max(a.height-Yo*2,50);if(x<=n&&f<=T)xo=1;else xo=Math.min(1,Math.max(Rx,Math.min(n/x,T/f)));Wp=(a.width-x*xo)/2-b*xo,Lp=(a.height-f*xo)/2-c*xo,fc(),T0()}async function T0(){try{await db.storage.set(rn,{x:Math.round(Wp),y:Math.round(Lp),zoom:Math.round(xo*1000)/1000})}catch{}}async function La(){try{let o=await db.storage.get(rn);if(!o||typeof o!=="object")return;let p=typeof o.x==="number"&&Number.isFinite(o.x)?o.x:0,b=typeof o.y==="number"&&Number.isFinite(o.y)?o.y:0,c=typeof o.zoom==="number"&&Number.isFinite(o.zoom)?o.zoom:1;Wp=p,Lp=b,xo=Math.min(_n,Math.max(Rx,c)),fc()}catch{}}function En(){pb.classList.add("bp-interacting")}function F1(){pb.classList.remove("bp-interacting"),Po.classList.remove("bp-panning")}function Ha(){Po.addEventListener("pointerdown",(p)=>{if(p.button!==0)return;Ob=!1;let b=p.target;if(!b)return;let c=b.closest("[data-node-id]");if(c){if(b.closest(".bp-node-drag")&&c.dataset.nodeId)p.preventDefault(),Va(c,c.dataset.nodeId,p);return}if(b===Po||b===sp||b===to)lo={pointerId:p.pointerId,startClientX:p.clientX,startClientY:p.clientY,originViewX:Wp,originViewY:Lp,moved:!1},Po.classList.add("bp-panning"),En()}),window.addEventListener("pointermove",(p)=>{if(No){let b=(p.clientX-No.startClientX)/xo,c=(p.clientY-No.startClientY)/xo;if(!No.moved&&Math.hypot(b,c)<I1)return;No.moved=!0;let _=Math.round(No.originX+b),r=Math.round(No.originY+c),x={x:_,y:r};if(_x.set(No.id,x),ip.set(No.id,x),No.card.style.left=`${_}px`,No.card.style.top=`${r}px`,C)ix(C.nodes,ip);return}if(lo){let b=p.clientX-lo.startClientX,c=p.clientY-lo.startClientY;if(!lo.moved&&Math.hypot(b,c)<I1)return;lo.moved=!0,Wp=lo.originViewX+b,Lp=lo.originViewY+c,fc()}});let o=(p)=>{if(No&&No.pointerId===p.pointerId){let b=No;if(No=null,b.card.classList.remove("bp-dragging"),F1(),b.moved){Ob=!0;let c=_x.get(b.id);if(c&&C)ix(C.nodes,ip),Ka(b.id,c)}return}if(lo&&lo.pointerId===p.pointerId){let b=lo;if(lo=null,F1(),b.moved)Ob=!0,T0()}};window.addEventListener("pointerup",o),window.addEventListener("pointercancel",o)}function Va(o,p,b){let c=ip.get(p);if(!c)return;No={id:p,card:o,pointerId:b.pointerId,startClientX:b.clientX,startClientY:b.clientY,originX:c.x,originY:c.y,moved:!1},o.classList.add("bp-dragging"),En()}async function Ka(o,p){try{let b=await K("PATCH",`/nodes/${encodeURIComponent(o)}`,{position:p});if(b.status<200||b.status>=300)H(`节点位置保存失败：${F(b.json,b.status)}（画布上保留新位置）`)}catch(b){H(`节点位置保存失败：${Q(b)}（画布上保留新位置）`)}}function h0(o){return o.flag===1||o.flag===2?o.flag:0}function Da(o){return((Array.isArray(m)?m.find((c)=>c.id===o):null)?.name||o||Ro).trim().toUpperCase()}function Ub(o){if(o.numberLabel)return o.numberLabel;return typeof o.number==="number"&&o.number>0?`N${o.number}`:""}function Xx(o){if(typeof o.versionCount==="number"&&Number.isFinite(o.versionCount)&&o.versionCount>=0)return Math.floor(o.versionCount);if(Array.isArray(o.versions))return o.versions.length;return o.hasRun===!0||o.sessionId?1:1}function w0(o){if(typeof o.currentVersion==="number"&&Number.isFinite(o.currentVersion)&&o.currentVersion>=0)return Math.floor(o.currentVersion);let p=Array.isArray(o.versions)?o.versions.find((b)=>b&&b.current===!0):null;if(p&&typeof p.number==="number")return p.number;return Xx(o)||1}function ya(o){let p=Xx(o),b=w0(o);return p>1||p>0&&b>p}function Ja(o){if(o.status==="running")return{state:"run",word:"执行中",glyph:""};if(o.status==="waiting")return{state:"ask",word:"待批准",glyph:"!",title:o.waitingReason?`等待：${o.waitingReason}`:"等待批准或表单答复"};if(o.status==="error")return{state:"ask",word:"失败",glyph:"!",title:o.error??void 0};if(o.status==="idle"){if(o.hasRun!==!0)return{state:"idle",word:"等待指令",glyph:"−"};if(o.receiptKind==="answer")return{state:"ask",word:"待回答",glyph:"?"};if(o.receiptKind==="confirm")return{state:"ask",word:"待确认",glyph:"!",confirm:!0};return{state:"done",word:"交了",glyph:"✓"}}return{state:"idle",word:"空闲",glyph:"−"}}function hb(o,p,b,c){let _=$("",o);return _.innerHTML=p,_.title=b,_.setAttribute("aria-label",c),_}function Ya(o,p,b,c){let _=o.agent||Ro,r=Ja(o),x=h0(o),f=o.status==="running",a=o.status==="waiting",n=w0(o),T=Ub(o),E=h("bp-node");if(E.dataset.nodeId=o.id,E.dataset.status=o.status,E.dataset.tone=r.state,E.dataset.flag=String(x),E.style.left=`${p}px`,E.style.top=`${b}px`,E.tabIndex=0,o.id===L)E.classList.add("bp-selected");let S=["nbrick",`o-${r.state}`,"ncompact","ntree","ndock"];if(r.state==="ask"&&!r.confirm)S.push("live");if(r.confirm)S.push("is-confirm");if(x>0)S.push("is-marked");if(x===2)S.push("is-marked-red");if(o.id===L)S.push("sel");let A=h(S.join(" ")),M=h("bhead"),G=document.createElement("i");G.className="num";let W=z("node-role-kind",Da(_));W.title=`节点类型：${Px(_)}`;let Z=z("node-role-number",T);Z.title=T,G.append(W,Z);let e=z("node-tools");e.setAttribute("role","group"),e.setAttribute("aria-label","节点管理");let D=hb("node-switch",wa,"换类型","切换节点类型");D.dataset.action="switch-agent";let Y=hb("node-delete",ga,"删除节点","删除节点");Y.dataset.action="delete",e.append(D,Y);let d=z("bname",o.title);d.title=o.title;let fo=z("node-actions");fo.setAttribute("role","group"),fo.setAttribute("aria-label","节点操作");let Co=x===0?"标为黄色":x===1?"标为红色":"取消标记",ko=hb("node-mark"+(x>0?" is-on":""),x>0?Ca:Ra,Co,"标记节点");if(ko.dataset.action="flag",ko.setAttribute("aria-pressed",x>0?"true":"false"),fo.append(ko),ya(o)){let y=$(`v${n}`,"node-versions");y.dataset.action="versions",y.title="版本",y.setAttribute("aria-label","切换节点版本"),fo.append(y)}let t=hb("node-toggle",f?fn:xn,f?"停止节点":a?px:o.status==="error"&&o.error?o.error:"启动节点",f?"停止节点":"启动节点");t.dataset.action=f?"stop":"run",fo.append(t),M.append(G,e,d,fo);let io=h(`band s-${r.state}`),V=h("cell rail node-status-mark");if(V.title=r.title||r.word,r.state==="run")V.innerHTML='<i class="ld ld-wave"><b></b><b></b><b></b></i>';else{let y=document.createElement("i");y.textContent=r.glyph,V.append(y)}let j=h("cell txt"),R=(o.description??"").trim(),g=(o.lastNote??"").trim()||R||o.prompt.replace(/\s+/g," ").trim()||"（无任务描述）",Go=h("r1 r1-two");Go.title=g;let Ep=z("r1-gap");Ep.setAttribute("aria-hidden","true");let $o=z("node-tree-status",r.word);if(o.receiptKind==="answer"||o.receiptKind==="confirm")$o.classList.add("is-clickable"),$o.setAttribute("role","button"),$o.tabIndex=0,$o.title=`${r.title?r.title+"；":""}点击去收件箱处理`,$o.addEventListener("click",(y)=>{y.stopPropagation(),gx()}),$o.addEventListener("keydown",(y)=>{if(y.key==="Enter"||y.key===" ")y.preventDefault(),y.stopPropagation(),gx()});else if(r.title)$o.title=r.title;Go.append(Ep,$o,document.createTextNode(g)),j.append(Go),io.append(V,j),A.append(M,io);let gp=$("","bp-node-drag");gp.title="按住拖动节点",gp.setAttribute("aria-label","拖动节点");for(let y=0;y<6;y+=1)gp.append(z("bp-node-drag-dot"));let _o=h("bp-card-side"),Hp=hb("bp-card-side-btn",z1,"在它后面新建子节点","在它后面新建子节点");Hp.dataset.action="add-child";let s=hb("bp-card-side-btn",Ua,"删除节点（移入回收站）","删除节点");s.dataset.action="delete",_o.append(Hp,s);let Tc=hb("bp-card-bottom-add",z1,"在它后面新建子节点","在它后面新建子节点");return Tc.dataset.action="add-child",E.append(gp,A,_o,Tc),E}function Fa(o){if(o.status==="waiting"){let p=o.pendingCount??0,b=o.waitingReason?` · ${o.waitingReason}`:"";return`${P1.waiting}${p>0?` (${p})`:""}${b}`}return P1[o.status]??o.status}function B(){let o=new Map((C?.nodes??[]).map((E)=>[E.id,E]));for(let E of to.querySelectorAll(".bp-node")){let S=E.dataset.nodeId??"",A=o.get(S);if(!A)continue;let M=A.status==="running",G=A.status==="waiting",W=E.querySelector(".bp-card-play, .node-toggle");if(W)W.innerHTML=M?fn:xn,W.dataset.action=M?"stop":"run",W.disabled=M?w.has(`stop:${S}`):w.has(`run:${S}`),W.title=M?"停止节点":G?px:A.status==="error"&&A.error?A.error:"启动节点",W.setAttribute("aria-label",M?"停止节点":"启动节点");let Z=E.querySelector(".node-mark");if(Z){let D=h0(A);Z.disabled=w.has(`flag:${S}`),Z.classList.toggle("is-on",D>0),Z.dataset.flag=String(D),Z.setAttribute("aria-pressed",D>0?"true":"false")}let e=E.querySelector(".node-switch");if(e)e.disabled=w.has(`agent:${S}`);for(let D of E.querySelectorAll('.node-delete, .bp-card-side-btn[data-action="delete"]'))D.disabled=w.has(`del:${S}`)}let p=L?o.get(L):void 0,b=p?.status==="running",c=p?.status==="waiting",_=p?xp===p.id:!1,r=p?w.has(`edit:${p.id}`):!1;lb.textContent=p?.status==="error"?"重试":"运行",lb.disabled=!p||b||w.has(`run:${L}`),lb.title=c?px:p?.status==="error"?"清除失败状态并重新发送节点任务":"",yc.disabled=!p||w.has(`run:${L??""}`),o0.disabled=!p||!b||w.has(`stop:${L}`),p0.disabled=!p||_||r,Mb.disabled=!p||w.has(`del:${L}`),b0.disabled=!_||r,c0.disabled=r,r0.disabled=!p||w.has("say");let x=p?w.has(`model:${p.id}`):!1,f=Array.isArray(ho)&&ho.length>0,a=rb(fb(So.value));So.disabled=!p||x||!f,Qo.disabled=!p||x||!a||a.variants.length===0;let n=p?w.has(`agent:${p.id}`):!1;Zo.disabled=!p||n||!Array.isArray(m)||m.length===0;let T=w.has("start-all")||w.has("stop-all");d_.disabled=T,B_.disabled=T}function An(){for(let o of to.querySelectorAll(".bp-node")){let p=o.dataset.nodeId===L;o.classList.toggle("bp-selected",p);let b=o.querySelector(".nbrick");if(b)b.classList.toggle("sel",p)}}function Sx(o){if(L===o)return;if(Pb(),Kx(),L=o,Y_="",F_=null,cp.value="",Lx(),Vx(),jc="",rx="",an=null,Ap.hidden=!0,Ap.textContent="",np.hidden=!1,eo.replaceChildren(h("bp-msg-empty","加载消息中…")),An(),vo(),B(),!Jp||Xp!==null)vc(!0);if(!Gp||hp!==null)ac(!0);G0(o),vn()}function dc(){if(L===null&&np.hidden)return;Pb(),Kx(),L=null,Y_="",F_=null,cp.value="",Lx(),Vx(),np.hidden=!0,eo.replaceChildren(),An(),B()}function vo(){let o=C?.nodes.find((E)=>E.id===L);if(!o){if(!L)np.hidden=!0;return}np.hidden=!1,V_.dataset.status=o.status;let p=o.numberLabel?`${o.numberLabel} ${o.title}`:o.title;vb.textContent=p,vb.title=p,nx.textContent=Fa(o);let b=o.numberLabel??(typeof o.number==="number"?`N${o.number}`:""),c=Px(o.agent||Ro);Ex.textContent=[b?`编号 ${b}`:"",`类型 ${c}`].filter(Boolean).join(" · ");let _=(o.description??"").trim();cc.hidden=!_,cc.textContent=_?`简介：${_}`:"",cc.title=_;let r=(o.lastNote??"").trim();_c.hidden=!r,_c.textContent=r?`近况：${r}`:"",_c.title=r;let x=o.directory??null;t_.textContent=x?`项目：${x}`:"项目：默认目录（未记录）",t_.title=x??"该节点创建时未记录目录（旧数据），按默认目录处理";let f=o.status==="error";if(Mc.hidden=!f,f)kx.textContent=o.error||"节点执行失败";let a=o.prompt.trim();Jc.textContent=a||"（无任务描述）",Jc.classList.toggle("bp-placeholder",!a);let n=xp===o.id;if(!n&&xp!==null)Kx();if(vb.hidden=n,Jc.hidden=n,Ic.hidden=!n,n)Dc();if(Tp&&Tp.nodeId!==o.id)Pb();let T=Qn(o.id);if(Mb.textContent=T?"再点一次确认删除":"删除节点",Eb.hidden=!T,Tp!==null&&!T)Pb();if(sa(o),va(o),bT(o),tn(o),Fn(o)){if(Nb!==o.id)Vx()}else{let E=L_==="running"||L_==="waiting";if(gb||Nb===o.id){if(Zn(),E)G0(o.id)}}L_=o.status,B()}function nc(o){return JSON.stringify([o.providerID,o.id])}function rb(o){if(!o||!Array.isArray(ho))return null;return ho.find((p)=>p.providerID===o.providerID&&p.id===o.id)??null}function Ix(o){return`${o.providerID} / ${o.name||o.id}`}function Sn(o){if(!o)return"默认模型";let p=rb(o),b=p?p.name||p.id:o.id;return o.variant?`${b} · ${o.variant}`:b}function fb(o){if(!o)return null;try{let p=JSON.parse(o);if(Array.isArray(p)&&typeof p[0]==="string"&&typeof p[1]==="string")return{providerID:p[0],id:p[1]}}catch{}return null}function Za(){if(Qp!==null)window.clearTimeout(Qp),Qp=null;u_=i0}function Zr(){if(Qp!==null)return;let o=u_;Qp=window.setTimeout(()=>{if(Qp=null,Jp)return;vc(!0)},o),u_=Math.min(Tn,u_*2)}async function vc(o=!1){if(Lr)return;if(Jp&&!o)return;if(Qp!==null)window.clearTimeout(Qp),Qp=null;Lr=!0;try{let p=await K("GET","/models");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.models)){let b=p.json.models;if(ho=b,Xp=null,b.length>0)Jp=!0,Za();else Jp=!1,Zr()}else ho=null,Jp=!1,Xp=F(p.json??{},p.status),Zr()}catch(p){ho=null,Jp=!1,Xp=Q(p),Zr()}finally{if(Lr=!1,!jo.hidden)wn();if(!np.hidden)vo();if(!mo.hidden)rk()}}async function R0(o=!1){if(Ir)return;if(!o&&up!==null)return;Ir=!0;try{let p=await K("GET","/projects");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.projects))up=p.json.projects,Xr=null;else Xr=F(p.json??{},p.status)}catch(p){Xr=Q(p)}finally{if(Ir=!1,hn(),!jo.hidden)gn(!0)}}function Qa(){let o=[];if(Array.isArray(up)){for(let b of up)if(!o.includes(b.directory))o.push(b.directory)}let p=yo||dp;if(!o.includes(p))o.push(p);return o}function Un(o){if(go&&o.includes(go))return go;let p=yo||dp;if(o.includes(p))return p;return o[0]??p}function gn(o=!1){if(!Io)return;let p=Io.value,b=Qa();Io.replaceChildren();for(let _ of b){let r=document.createElement("option");r.value=_,r.textContent=`${g0(_)} — ${_}`,r.title=_,Io.append(r)}let c=o&&p&&b.includes(p)?p:Un(b);if(Io.value=c,Io.value!==c)Io.value=b[0]??""}var Ib={key:"",variant:""};function wn(){if(!ro)return;let o=Ib.key;ro.replaceChildren();let p=document.createElement("option");p.value="";let b=Up?.defaultModel??null;if(Array.isArray(ho)){p.textContent=b?`默认（${Sn(b)}）`:"默认（跟随 OpenCode）",p.title=b?"使用设置里的默认模型":"不指定模型，由 OpenCode 决定",ro.disabled=!1,ro.append(p);for(let c of ho){let _=document.createElement("option");_.value=nc(c),_.textContent=Ix(c),_.title=`${c.providerID}/${c.id}`,ro.append(_)}if(ro.value=o,ro.value!==o)ro.value=""}else if(Xp!==null)p.textContent="模型列表加载失败（将使用默认模型）",ro.disabled=!0,ro.append(p),ro.value="";else p.textContent="加载模型列表中…",ro.disabled=!0,ro.append(p),ro.value="";Rn(Ib.variant)}function Rn(o=""){if(!Wo)return;let p=fb(ro.value),b=rb(p),c=b&&Array.isArray(b.variants)?b.variants:[];Wo.replaceChildren();let _=document.createElement("option");_.value="",_.textContent="默认",Wo.append(_);for(let r of c){let x=document.createElement("option");x.value=r.id,x.textContent=r.id,Wo.append(x)}if(o&&!c.some((r)=>r.id===o)){let r=document.createElement("option");r.value=o,r.textContent=o,Wo.append(r)}Wo.value=o,Wo.disabled=!p||!b||c.length===0}function Z1(){let o=Up?.defaultModel??null;Ib={key:o?nc(o):"",variant:o?.variant??""},wn()}function ja(){let o=fb(ro.value);if(!o)return null;let p=Wo.value||void 0;return p?{...o,variant:p}:o}function ma(o){return JSON.stringify([o.id,o.model??null,Array.isArray(ho)?ho.map((p)=>[p.providerID,p.id,p.name,p.variants.map((b)=>b.id).join("|")]):null,Xp])}function Cn(o){let p=rb(fb(So.value)),b=p&&Array.isArray(p.variants)?p.variants:[];Qo.replaceChildren();let c=document.createElement("option");c.value="",c.textContent="默认",Qo.append(c);for(let _ of b){let r=document.createElement("option");r.value=_.id,r.textContent=_.id,Qo.append(r)}if(o&&!b.some((_)=>_.id===o)){let _=document.createElement("option");_.value=o,_.textContent=o,Qo.append(_)}Qo.value=o}function sa(o){let p=o.model??null;if(v_.textContent=`当前模型：${Sn(p)}`,v_.title=p?`${p.providerID}/${p.id}${p.variant?" · "+p.variant:""}`:"跟随 OpenCode 默认模型",w.has(`model:${o.id}`))return;let b=ma(o),c=p?nc(p):"",_=p?.variant??"";if(b!==y1){y1=b,So.replaceChildren();let a=document.createElement("option");if(a.value="",a.textContent=Array.isArray(ho)?"默认模型":Xp!==null?"模型列表加载失败":"默认模型（加载中…）",So.append(a),Array.isArray(ho))for(let n of ho){let T=document.createElement("option");T.value=nc(n),T.textContent=Ix(n),T.title=`${n.providerID}/${n.id}`,So.append(T)}if(p&&!rb(p)){let n=document.createElement("option");n.value=c,n.textContent=`${p.providerID} / ${p.id}`,So.append(n)}if(So.value=c,So.value!==c)So.value="";Cn(_)}let r=w.has(`model:${o.id}`),x=rb(fb(So.value)),f=x&&Array.isArray(x.variants)?x.variants:[];So.disabled=!Array.isArray(ho)||ho.length===0||r,Qo.disabled=r||!x||f.length===0}function qa(){let o=fb(So.value);if(!o)return null;let p=Qo.value||void 0;return p?{...o,variant:p}:o}async function Q1(){let o=L;if(!o)return;let p=`model:${o}`;if(w.has(p))return;if(!Array.isArray(ho)){H("模型列表尚未加载，无法切换模型","error"),vo();return}let b=qa();w.add(p),B();try{let c=await K("POST",`/nodes/${encodeURIComponent(o)}/model`,{model:b});if(c.status>=200&&c.status<300){let _=c.json?.node;if(_&&_.id===o&&C){let r=C.nodes.map((x)=>x.id===o?{...x,model:_.model??null}:x);Fo({nodes:r,liveCount:C.liveCount})}co()}else H(`切换模型失败：${F(c.json??{},c.status)}`,"error")}catch(c){H(`切换模型失败：${Q(c)}`,"error")}finally{w.delete(p),vo(),B()}}function Px(o){let p=Array.isArray(m)?m.find((b)=>b.id===o):null;if(p&&p.name&&p.name!==o)return`${p.name} (${o})`;return o}function lc(o){return o.name&&o.name!==o.id?`${o.name} (${o.id})`:o.id}function da(){if(jp!==null)window.clearTimeout(jp),jp=null;W_=i0}function Qr(){if(jp!==null)return;let o=W_;jp=window.setTimeout(()=>{if(jp=null,Gp)return;ac(!0)},o),W_=Math.min(Tn,W_*2)}async function ac(o=!1){if(Hr)return;if(Gp&&!o)return;if(jp!==null)window.clearTimeout(jp),jp=null;Hr=!0;try{let p=await K("GET","/agents");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.agents)){let b=p.json.agents;if(m=b,hp=null,b.length>0)Gp=!0,da();else Gp=!1,Qr()}else m=null,Gp=!1,hp=F(p.json??{},p.status),Qr()}catch(p){m=null,Gp=!1,hp=Q(p),Qr()}finally{if(Hr=!1,!jo.hidden)Gn();if(!np.hidden)vo();if(!mo.hidden)rk()}}function zx(){return Up?.defaultAgent?.trim()||Ro}var Bc=null;function Gn(){if(!Eo)return;Eo.replaceChildren();let o=zx(),p=document.createElement("option");if(p.value="",p.textContent=`默认（${o}）`,p.title="使用设置里的默认节点类型",Eo.append(p),Array.isArray(m)&&m.length>0){Eo.disabled=!1;for(let c of m){let _=document.createElement("option");_.value=c.id,_.textContent=lc(c),_.title=`节点类型（OpenCode agent）：${c.id}`,Eo.append(_)}let b=Bc===null?o:Bc;if(Eo.value=b,Eo.value!==b)Eo.value=""}else if(hp!==null)p.textContent=`节点类型列表加载失败（将使用默认 ${o}）`,Eo.disabled=!0,Eo.value="";else p.textContent="加载节点类型中…",Eo.disabled=!0,Eo.value=""}function j1(){Bc=null,Gn()}function Ba(){return Eo.value||""}function ta(o){return JSON.stringify([o.id,o.agent??Ro,Array.isArray(m)?m.map((p)=>[p.id,p.name]):null,hp])}function va(o){let p=o.agent||Ro;if(l_.textContent=`当前类型：${Px(p)}`,l_.title=`节点类型（OpenCode agent）：${p}`,w.has(`agent:${o.id}`))return;let b=ta(o);if(b!==J1){if(J1=b,Zo.replaceChildren(),Array.isArray(m))for(let _ of m){let r=document.createElement("option");r.value=_.id,r.textContent=lc(_),r.title=`节点类型（OpenCode agent）：${_.id}`,Zo.append(r)}if(!Array.isArray(m)||!m.some((_)=>_.id===p)){let _=document.createElement("option");_.value=p,_.textContent=hp!==null&&!Array.isArray(m)?`${p}（类型列表加载失败）`:p,Zo.append(_)}}if(Zo.value!==p)Zo.value=p;let c=w.has(`agent:${o.id}`);Zo.disabled=c||!Array.isArray(m)||m.length===0}async function la(){let o=L;if(!o)return;let p=`agent:${o}`;if(w.has(p))return;if(!Array.isArray(m)){H("节点类型列表尚未加载，无法切换","error"),vo();return}let b=Zo.value;w.add(p),B();try{let c=await K("POST",`/nodes/${encodeURIComponent(o)}/agent`,{agent:b});if(c.status>=200&&c.status<300){let _=c.json?.node;if(_&&_.id===o&&C){let r=C.nodes.map((x)=>x.id===o?{...x,agent:_.agent??b}:x);Fo({nodes:r,liveCount:C.liveCount})}co()}else H(`切换节点类型失败：${F(c.json??{},c.status)}`,"error")}catch(c){H(`切换节点类型失败：${Q(c)}`,"error")}finally{w.delete(p),vo(),B()}}function ea(o,p){let b=new Set([o]),c=!0;while(c){c=!1;for(let _ of p){let r=_.parentId??null;if(r&&b.has(r)&&!b.has(_.id))b.add(_.id),c=!0}}return b}function oT(o){let p=C?.nodes??[],b=ea(o.id,p);return p.filter((c)=>!b.has(c.id)).slice().sort((c,_)=>{let r=typeof c.number==="number"?c.number:Number.MAX_SAFE_INTEGER,x=typeof _.number==="number"?_.number:Number.MAX_SAFE_INTEGER;return r-x||c.createdAt-_.createdAt})}function pT(o,p){return JSON.stringify([o.id,o.parentId??null,p.map((b)=>[b.id,Ub(b),b.title,b.directory??null])])}function bT(o){if(!Uo)return;let p=o.parentId??"",b=p?C?.nodes.find((x)=>x.id===p)??null:null;e_.textContent=b?`接在谁后面：${Ub(b)}「${b.title}」`:"接在谁后面：无（独立节点）",e_.title=b?`${Ub(b)}「${b.title}」`:"独立根节点";let c=w.has(`parent:${o.id}`);if(Uo.disabled=c,c)return;let _=oT(o),r=pT(o,_);if(r!==jc){jc=r,Uo.replaceChildren();let x=document.createElement("option");x.value="",x.textContent="无（独立节点）",Uo.append(x);for(let f of _){let a=document.createElement("option");a.value=f.id;let n=Ub(f);a.textContent=n?`${n}「${f.title}」`:`「${f.title}」`,a.title=`${n?n+" ":""}${f.title}${f.directory?` — ${f.directory}`:""}`,Uo.append(a)}if(p&&!_.some((f)=>f.id===p)){let f=document.createElement("option");f.value=p,f.textContent=b?`${Ub(b)}「${b.title}」`:p,Uo.append(f)}if(Uo.value=p,Uo.value!==p)Uo.value=""}}async function cT(){let o=L;if(!o)return;let p=`parent:${o}`;if(w.has(p))return;let b=C?.nodes.find((_)=>_.id===o);if(!b)return;let c=Uo.value||null;if((b.parentId??null)===c)return;w.add(p),Ap.hidden=!0,Ap.textContent="",Uo.disabled=!0,B();try{let _=await K("PATCH",`/nodes/${encodeURIComponent(o)}`,{parentId:c});if(_.status>=200&&_.status<300){let r=_.json?.node;if(r&&r.id===o&&C){let x=C.nodes.map((f)=>f.id===o?{...f,parentId:r.parentId??null}:f);jc="",Fo({...C,nodes:x,liveCount:C.liveCount})}co()}else Ap.textContent=`修改父节点失败：${F(_.json??{},_.status)}`,Ap.hidden=!1,Uo.value=b.parentId??""}catch(_){Ap.textContent=`修改父节点失败：${Q(_)}`,Ap.hidden=!1,Uo.value=b.parentId??""}finally{w.delete(p),jc="",vo(),B()}}function $n(o){for(let p of to.querySelectorAll("[data-node-id]"))if(p.dataset.nodeId===o)return p;return null}async function _T(o){let p=`flag:${o}`;if(w.has(p))return;let b=C?.nodes.find((r)=>r.id===o);if(!b)return;let c=h0(b),_=(c+1)%3;if(w.add(p),C){let r=C.nodes.map((x)=>x.id===o?{...x,flag:_}:x);Fo({...C,nodes:r})}B();try{let r=await K("PATCH",`/nodes/${encodeURIComponent(o)}`,{flag:_});if(r.status>=200&&r.status<300){let x=r.json?.node;if(x&&C){let f=C.nodes.map((a)=>a.id===o?{...a,flag:h0(x)}:a);Fo({...C,nodes:f})}co()}else if(H(`标记失败：${F(r.json??{},r.status)}`,"error"),C){let x=C.nodes.map((f)=>f.id===o?{...f,flag:c}:f);Fo({...C,nodes:x})}}catch(r){if(H(`标记失败：${Q(r)}`,"error"),C){let x=C.nodes.map((f)=>f.id===o?{...f,flag:c}:f);Fo({...C,nodes:x})}}finally{w.delete(p),B()}}function Nn(){if(!Vo)return null;return $n(Vo.nodeId)?.querySelector('[data-action="switch-agent"]')??null}function Mn(o,p){let b=pb.getBoundingClientRect(),c=p.getBoundingClientRect();o.style.visibility="hidden";let _=o.getBoundingClientRect(),r=c.left-b.left;r=Math.max(4,Math.min(r,Math.max(4,b.width-_.width-4)));let x=c.top-b.top-_.height-4;if(x<4)x=c.bottom-b.top+4;o.style.left=`${r}px`,o.style.top=`${x}px`,o.style.visibility=""}function rT(){if(!Vo)return;let o=Nn();if(!o){bb();return}Mn(Vo.el,o)}function Xn(o){if(!Vo)return;let p=o.target;if(p&&(Vo.el.contains(p)||Nn()?.contains(p)))return;bb()}function In(o){if(o.key!=="Escape")return;o.preventDefault(),bb()}function bb(){if(!Vo)return;Vo.el.remove(),document.removeEventListener("pointerdown",Xn,!0),document.removeEventListener("keydown",In,!0),Vo=null}function Pn(o,p){let b=Vo?.nodeId===o;if(bb(),b)return;let c=C?.nodes.find((x)=>x.id===o);if(!c)return;let _=h("bp-agent-menu");_.setAttribute("role","menu");let r=c.agent||Ro;if(!Array.isArray(m)||m.length===0){if(_.append(h("bp-agent-menu-empty",hp?"类型列表加载失败":"加载类型列表中…")),!Gp||hp!==null)ac(!0).then(()=>{if(Vo&&Vo.nodeId===o){let x=$n(o)?.querySelector('[data-action="switch-agent"]')??null;if(bb(),x)Pn(o,x)}})}else for(let x of m){let f=$("","bp-agent-menu-item");if(f.setAttribute("role","menuitem"),f.dataset.agent=x.id,f.textContent=lc(x),x.id===r)f.classList.add("bp-active");f.disabled=w.has(`agent:${o}`),f.addEventListener("click",(a)=>{a.stopPropagation(),bb(),xT(o,x.id)}),_.append(f)}pb.append(_),Vo={nodeId:o,el:_},Mn(_,p),document.addEventListener("pointerdown",Xn,!0),document.addEventListener("keydown",In,!0)}async function xT(o,p){let b=`agent:${o}`;if(w.has(b))return;let c=C?.nodes.find((_)=>_.id===o);if(!c)return;if((c.agent||Ro)===p)return;w.add(b),B();try{let _=await K("POST",`/nodes/${encodeURIComponent(o)}/agent`,{agent:p});if(_.status>=200&&_.status<300){let r=_.json?.node;if(r&&r.id===o&&C){let x=C.nodes.map((f)=>f.id===o?{...f,agent:r.agent??p}:f);Fo({...C,nodes:x})}co()}else H(`切换节点类型失败：${F(_.json??{},_.status)}`,"error")}catch(_){H(`切换节点类型失败：${Q(_)}`,"error")}finally{if(w.delete(b),L===o)vo();B()}}function fT(o){if(!o)return;if(window.clearTimeout(Y1),Gc)Gc.remove();let p=h("bp-soft-note",o);Gc=p,pb.append(p),Y1=window.setTimeout(()=>{if(Gc===p)Gc=null;p.remove()},4300)}function zn(o){if(o===void 0||o===null||o==="")return"";let p=typeof o==="number"?new Date(o):new Date(String(o));if(Number.isNaN(p.getTime()))return"";let b=(_)=>String(_).padStart(2,"0");return`${p.getFullYear()===new Date().getFullYear()?"":`${p.getFullYear()}-`}${b(p.getMonth()+1)}-${b(p.getDate())} ${b(p.getHours())}:${b(p.getMinutes())}`}function nT(o,p=Date.now()){if(o===void 0||o===null||o==="")return"";let b=typeof o==="number"?o:new Date(String(o)).getTime();if(!b||Number.isNaN(b))return"";let c=Math.round((p-b)/60000);if(c<2)return"刚才";if(c<60)return`${c} 分钟前`;if(c<1440)return`${Math.round(c/60)} 小时前`;return zn(b)}function un(o){if(!o||typeof o!=="object")return null;let p=o,b=Number(p.number);if(!Number.isFinite(b)||b<=0)return null;return{number:Math.floor(b),sessionId:typeof p.sessionId==="string"?p.sessionId:null,createdAt:p.createdAt,lastActiveAt:p.lastActiveAt,title:typeof p.title==="string"?p.title:void 0,current:p.current===!0,running:p.running===!0||p.inBackground===!0}}function Wn(o){let b=[...Array.isArray(o.versions)?o.versions.map(un).filter((c)=>c!==null):[]].sort((c,_)=>c.number-_.number);if(b.length===0)return[{number:1,sessionId:o.sessionId,createdAt:o.createdAt,title:o.title,current:!0}];if(!b.some((c)=>c.current)){let c=w0(o),_=b.find((r)=>r.number===c);if(_)_.current=!0;else{let r=c>b.length?c:b.length+1;b.push({number:r,title:o.title,current:!0,fresh:!0})}}return b}function D_(o,p,b){let c=o.map(un).filter((_)=>_!==null).sort((_,r)=>_.number-r.number);if(c.length===0)return b?Wn(b):[];if(!c.some((_)=>_.current)){let _=typeof p==="number"&&p>0?Math.floor(p):c.length,r=c.find((x)=>x.number===_);if(r)r.current=!0;else{let x=_>c.length?_:c.length+1;c.push({number:x,title:b?.title,current:!0,fresh:!0})}}return c}function kT(o,p,b){let c=o-p,_=Math.min(Math.abs(c),u1+1);if(c===0)return{top:0,height:b,scale:1,opacity:1,z:20,at:"mid"};let r=Mr-W1,x=1-_*Ga,f=Math.abs(c)>u1?0:1-(_-1)*$a;if(c<0)return{top:-L1-W1-_*r,height:Mr,scale:x,opacity:f,z:20-_,at:"up"};return{top:b+L1+(_-1)*r,height:Mr,scale:x,opacity:f,z:20-_,at:"down"}}function xc(o){if(!o.msg){if(o.msgEl)o.msgEl.remove(),o.msgEl=null;return}if(!o.msgEl)o.msgEl=document.createElement("p"),o.msgEl.className="bp-vs-msg",o.msgEl.setAttribute("role","alert"),o.stack.append(o.msgEl);o.msgEl.textContent=o.msg,o.msgEl.style.top=`${Math.max(84,ub)+8}px`}function ux(o){let p=Math.max(84,ub),b=Math.max(0,Math.min(o.versions.length-1,o.focus));o.focus=b,o.cardEls.forEach(({el:x,card:f,index:a})=>{let n=o.opened&&!o.closing?kT(a,b,p):{top:0,height:p,scale:1,opacity:a===b?1:0,z:a===b?20:10,at:a===b?"mid":"up"},T=a-b;x.dataset.at=n.at,x.style.top=`${n.top}px`,x.style.height=`${n.height}px`,x.style.transform=`scale(${n.scale})`,x.style.opacity=String(n.opacity),x.style.zIndex=String(n.z),x.style.transitionDelay=o.opened&&!o.closing?"0s":`${Math.min(Math.abs(T),3)*0.03}s`,x.style.pointerEvents=n.opacity?"auto":"none";let E=a===b,S=o.metaEls.get(a);if(S){if(S.hidden=!E,E){let A=f.fresh?"":f.lastActiveAt?`最后动 ${nT(f.lastActiveAt)}`:"",M=f.current?"图上现在用的就是这一版":f.fresh?"":"停在这里一会儿就切到这一版";S.textContent=[A,M].filter(Boolean).join(" · ")}}});let c=o.rail.querySelectorAll("button");if(c[0])c[0].disabled=b<=0;if(c[1])c[1].disabled=b>=o.versions.length-1;let _=o.rail.querySelector("b");if(_)_.textContent=`${b+1} / ${o.versions.length}`;o.rail.querySelectorAll(".bp-vs-dots > i").forEach((x,f)=>{if(f===b)x.setAttribute("data-on","");else x.removeAttribute("data-on")}),xc(o)}function aT(o){o.rail.replaceChildren();let p=$("↑","");p.type="button",p.title="上一张",p.setAttribute("aria-label","上一张"),p.addEventListener("click",(x)=>{x.stopPropagation(),tc(o,-1)});let b=document.createElement("b"),c=$("↓","");c.type="button",c.title="下一张",c.setAttribute("aria-label","下一张"),c.addEventListener("click",(x)=>{x.stopPropagation(),tc(o,1)});let _=z("bp-vs-dots");_.setAttribute("aria-hidden","true"),o.versions.forEach((x,f)=>{let a=document.createElement("i");if(f===o.focus)a.setAttribute("data-on","");a.addEventListener("click",(n)=>{n.stopPropagation(),Wx(o,f)}),_.append(a)});let r=document.createElement("small");r.append(z("","滚轮或 ↑↓ 翻"),z("","Esc 收起")),o.rail.append(p,b,c,_,r)}function C0(o){for(let p of o.cardEls)p.el.remove();o.cardEls=[],o.metaEls.clear(),o.versions.forEach((p,b)=>{let c=h("bp-vs-card"+(p.current?" is-current":"")+(p.fresh?" is-fresh":""));if(c.setAttribute("role","button"),c.setAttribute("aria-label",`第 ${p.number} 版`),p.current)c.setAttribute("aria-current","true");let _=h("bp-vs-head"),r=document.createElement("i");r.textContent=`v${p.number}`;let x=z("",p.fresh?"当前会话尚未开始":zn(p.createdAt??p.lastActiveAt));if(x.title=x.textContent??"",_.append(r,x),p.current){let n=document.createElement("em");n.textContent="正在用",_.append(n)}else if(p.running){let n=document.createElement("em");n.className="is-run",n.textContent="在后台跑",_.append(n)}let f=document.createElement("b");f.className="bp-vs-title",f.textContent=p.fresh?o.nodeTitle||`第 ${p.number} 版`:p.title||`第 ${p.number} 版的对话`,f.title=f.textContent;let a=document.createElement("p");a.className="bp-vs-meta",a.hidden=!0,c.append(_,f,a),c.addEventListener("click",(n)=>{if(n.stopPropagation(),o.focus!==b)Wx(o,b);else if(p.fresh)Ux(o)}),o.cardEls.push({el:c,card:p,index:b}),o.metaEls.set(b,a),o.stack.insertBefore(c,o.rail)}),aT(o),ux(o)}function O0(o){if(window.clearTimeout(o.switchTimer),!o.opened||o.closing)return;let p=o.versions[o.focus];if(!p||p.fresh)return;if(p.current||o.used===p.number)return;o.switchTimer=window.setTimeout(()=>{if(wo!==o||o.closing)return;Ln(o,p)},Na)}function Wx(o,p){let b=Math.max(0,Math.min(o.versions.length-1,p));if(b===o.focus){let _=o.versions[o.focus];if(_&&_.fresh)Ux(o);else O0(o);return}o.focus=b,ux(o);let c=o.versions[o.focus];if(c&&c.fresh)Ux(o);else O0(o)}function tc(o,p){Wx(o,o.focus+p)}function Ln(o,p){let b=o.switchChain.catch(()=>{return}).then(async()=>{if(wo!==o)return;if(o.used===p.number)return;o.msg="",xc(o);try{let c=await K("POST",`/nodes/${encodeURIComponent(o.nodeId)}/versions/switch`,{number:p.number});if(wo!==o)return;if(c.status>=200&&c.status<300){o.used=p.number,o.versions=o.versions.map((r)=>({...r,current:r.number===p.number,fresh:r.number===p.number?!1:r.fresh}));let _=o.versions.findIndex((r)=>r.number===p.number);if(_>=0)o.focus=_;if(C){let r=C.nodes.map((x)=>x.id===o.nodeId?{...x,currentVersion:p.number,sessionId:p.sessionId??x.sessionId,versions:o.versions.map((f)=>({...f}))}:x);Fo({...C,nodes:r})}fT(`${o.nodeTitle} 换成了第 ${p.number} 版`),C0(o),co()}else o.msg=`切换版本失败：${F(c.json??{},c.status)}`,xc(o)}catch(c){o.msg=`切换版本失败：${Q(c)}`,xc(o)}});return o.switchChain=b.catch(()=>{return}),b}async function Ux(o){if(o.creating||o.closing)return;let p=o.versions[o.focus];if(!p||!p.fresh)return;o.creating=!0,window.clearTimeout(o.switchTimer);try{let b=await K("POST",`/nodes/${encodeURIComponent(o.nodeId)}/versions`,{});if(wo!==o)return;if(b.status>=200&&b.status<300){let c=C?.nodes.find((f)=>f.id===o.nodeId),_=b.json??{},r=null,x;if(Array.isArray(_.versions))x=typeof _.currentVersion==="number"?_.currentVersion:void 0,r=D_(_.versions,x,c);else if(_.node&&Array.isArray(_.node.versions))x=typeof _.node.currentVersion==="number"?_.node.currentVersion:void 0,r=D_(_.node.versions,x,c);if(!r){let f=await K("GET",`/nodes/${encodeURIComponent(o.nodeId)}/versions`);if(f.status>=200&&f.status<300&&f.json&&Array.isArray(f.json.versions))x=typeof f.json.currentVersion==="number"?f.json.currentVersion:x,r=D_(f.json.versions,x,c)}if(r&&r.length>0){o.versions=r;let f=r.find((n)=>n.current);o.used=f?.number??null;let a=r.findIndex((n)=>n.current===!0);o.focus=a>=0?a:Math.max(0,r.findIndex((n)=>n.number===p.number))}else{o.versions=o.versions.map((a)=>a.number===p.number?{...a,fresh:!1,current:!0}:{...a,current:!1,fresh:a.fresh});let f=o.versions.findIndex((a)=>a.number===p.number);o.focus=f>=0?f:o.focus,o.used=p.number}o.msg="",C0(o),co()}else o.msg=`新建版本失败：${F(b.json??{},b.status)}`,xc(o)}catch(b){o.msg=`新建版本失败：${Q(b)}`,xc(o)}finally{o.creating=!1}}function Hn(o){if(window.clearTimeout(o.switchTimer),document.removeEventListener("keydown",Vn,!0),o.root.remove(),wo===o)wo=null}function Vn(o){let p=wo;if(!p)return;if(o.key==="Escape")o.preventDefault(),o.stopPropagation(),E0();else if(o.key==="ArrowUp")o.preventDefault(),o.stopPropagation(),tc(p,-1);else if(o.key==="ArrowDown")o.preventDefault(),o.stopPropagation(),tc(p,1)}function E0(o=!1){let p=wo;if(!p)return Promise.resolve();if(p.closing)return p.switchChain.catch(()=>{return});p.closing=!0,window.clearTimeout(p.switchTimer);let b=()=>{p.root.dataset.closing="",delete p.root.dataset.open;let _=typeof window.matchMedia==="function"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;window.setTimeout(()=>{if(wo===p)Hn(p)},o||_?0:260)};if(o)return b(),Promise.resolve();let c=p.versions[p.focus];if(c&&!c.fresh&&!c.current)return Ln(p,c).finally(b);return p.switchChain.catch(()=>{return}).finally(b)}async function TT(o){try{let p=await K("GET",`/nodes/${encodeURIComponent(o.nodeId)}/versions`);if(wo!==o||o.closing)return;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.versions)){let b=C?.nodes.find((r)=>r.id===o.nodeId),c=typeof p.json.currentVersion==="number"?p.json.currentVersion:void 0,_=D_(p.json.versions,c,b);if(_.length>0){o.versions=_;let r=_.find((f)=>f.current);o.used=r&&!r.fresh?r.number:null;let x=_.findIndex((f)=>f.current===!0);if(o.focus=x>=0?x:0,!o.closing)C0(o),O0(o)}}}catch{}}function hT(o){if(wo&&wo.nodeId===o){E0();return}if(wo)Hn(wo);let p=C?.nodes.find((S)=>S.id===o),b=ip.get(o);if(!p||!b)return;bb();let c=Math.max(84,ub),_=h("bp-vs"),r=h("bp-vs-dim");r.addEventListener("pointerdown",(S)=>{S.stopPropagation(),E0()});let x=h("bp-vs-stack");x.tabIndex=-1,x.setAttribute("role","dialog"),x.setAttribute("aria-modal","true"),x.setAttribute("aria-label",`${p.title} 的版本`),x.style.left=`${b.x}px`,x.style.top=`${b.y}px`,x.style.width=`${cb}px`,x.style.height=`${c}px`,x.addEventListener("pointerdown",(S)=>S.stopPropagation()),x.addEventListener("click",(S)=>S.stopPropagation());let f=h("bp-vs-rail");f.style.left=`${cb+12}px`;let a=Wn(p),n=Math.max(0,a.findIndex((S)=>S.current===!0)),T={nodeId:o,nodeTitle:p.title,root:_,stack:x,rail:f,msgEl:null,versions:a,focus:n,opened:!1,closing:!1,msg:"",used:a[n]&&!a[n].fresh?a[n].number:null,creating:!1,wheelAcc:0,wheelAt:0,switchTimer:0,switchChain:Promise.resolve(),cardEls:[],metaEls:new Map};wo=T,x.addEventListener("wheel",(S)=>{S.preventDefault(),S.stopPropagation();let A=performance.now();if(A-T.wheelAt<140)return;if(T.wheelAcc+=S.deltaY,Math.abs(T.wheelAcc)>=40)tc(T,T.wheelAcc>0?1:-1),T.wheelAcc=0,T.wheelAt=A},{passive:!1}),_.append(r,x),_.addEventListener("wheel",(S)=>{S.preventDefault(),S.stopPropagation()},{passive:!1}),x.append(f),sp.append(_),C0(T),document.addEventListener("keydown",Vn,!0);try{x.focus({preventScroll:!0})}catch{x.focus()}let E=typeof requestAnimationFrame==="function"?requestAnimationFrame:(S)=>window.setTimeout(()=>S(Date.now()),16);E(()=>E(()=>{if(wo!==T)return;T.opened=!0,_.dataset.open="",_.removeAttribute("data-closing"),ux(T),O0(T)})),TT(T)}function Lx(){if(Cp=[],A0=null,j_="",Sp)Sp.replaceChildren(),Sp.hidden=!0}function OT(){if(Cp.length===0&&j_===""&&A0===null)return;Lx()}async function ET(o){let p;try{p=await K("GET",`/nodes/${encodeURIComponent(o)}/pending`)}catch(b){Fc(`服务不可用：${Q(b)}`);return}if(L!==o)return;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.pending))Cp=p.json.pending,A0=o,Kn();else if(p.status!==404)H(`读取待办失败：${F(p.json??{},p.status)}`,"error")}function Kn(){let o=JSON.stringify(Cp);if(o===j_)return;if(j_=o,Sp.replaceChildren(),Sp.hidden=Cp.length===0,Cp.length===0)return;Sp.append(h("bp-pending-title",`待处理（${Cp.length}）`));let p=A0;for(let b of Cp)Sp.append(b.kind==="permission"?yn(b,p):Yn(b,p))}function Dn(o,p){return`${o??""}::${p}`}function yn(o,p){let b=h("bp-pending-card");b.dataset.pendingKind="permission",b.dataset.pendingId=o.id;let c=h("bp-pending-head");if(c.append(z("bp-pending-kind","权限请求"),z("bp-pending-action",o.action||"unknown")),b.append(c),o.message)b.append(h("bp-pending-msg",o.message));let _=Array.isArray(o.resources)?o.resources:[];if(_.length>0){let n=h("bp-pending-resources");for(let T of _)n.append(h("bp-pending-resource",String(T)));b.append(n)}let r=h("bp-pending-actions"),x=$("批准 (once)","bp-btn bp-btn-primary bp-sm");x.addEventListener("click",()=>void Zc(o,{decision:"once"},{nodeId:p}));let f=$("总是允许 (always)","bp-btn bp-sm");f.addEventListener("click",()=>void Zc(o,{decision:"always"},{nodeId:p}));let a=$("拒绝 (reject)","bp-btn bp-btn-danger bp-sm");return a.addEventListener("click",()=>void Zc(o,{decision:"reject"},{nodeId:p})),r.append(x,f,a),b.append(r),b}function m1(o){if(o===void 0||o===null)return"";if(Array.isArray(o))return o.map(String).join(",");return String(o)}function Hx(o,p){if(o.hidden)return!1;if(!Array.isArray(o.when)||o.when.length===0)return!0;for(let b of o.when){if(!b||typeof b.key!=="string")continue;let c=m1(p[b.key])===m1(b.value);if(b.op==="eq"&&!c)return!1;if(b.op==="neq"&&c)return!1}return!0}function Jn(o){let p={};for(let b of o)p[b.field.key]=b.read();return p}function AT(o,p){if(o.type==="boolean")return p.checked;if(o.type==="multiselect")return Array.from(p.selectedOptions).map((c)=>c.value);return p.value}function iT(o,p,b,c){let _=h("bp-form-field");_.dataset.fieldKey=p.key;let r=p.title||p.key,x=b[p.key]!==void 0?b[p.key]:p.default;if(p.type==="external"){if(_.append(h("bp-form-label",`${r}（外部内容，无需填写）`)),p.description)_.append(h("bp-form-desc",p.description));if(typeof p.url==="string"&&p.url){let T=document.createElement("a");T.href=p.url,T.target="_blank",T.rel="noreferrer",T.textContent=p.url,T.className="bp-form-link",_.append(T)}return null}let f;if(p.type==="boolean"){let T=document.createElement("label");T.className="bp-form-check";let E=document.createElement("input");if(E.type="checkbox",E.checked=x===!0,T.append(E,z("",r)),_.append(T),p.description)_.append(h("bp-form-desc",p.description));f=E}else{let T=document.createElement("label");if(T.className="bp-form-label",T.textContent=`${r}${p.required?" *":""}`,_.append(T),p.type==="string"&&Array.isArray(p.options)&&p.options.length>0){let E=document.createElement("select");E.className="bp-input";let S=document.createElement("option");S.value="",S.textContent=p.required?"请选择…":"（不填写）",E.append(S);for(let M of p.options){let G=document.createElement("option");if(G.value=String(M.value),G.textContent=M.label||M.value,M.description)G.title=M.description;E.append(G)}let A=typeof x==="string"?x:"";if(E.value=A,E.value!==A)E.value="";f=E}else if(p.type==="multiselect"){let E=document.createElement("select");E.className="bp-input",E.multiple=!0;let S=Array.isArray(p.options)?p.options:[];E.size=Math.min(Math.max(S.length,2),5);let A=new Set(Array.isArray(x)?x.map(String):[]);for(let M of S){let G=document.createElement("option");if(G.value=String(M.value),G.textContent=M.label||M.value,M.description)G.title=M.description;G.selected=A.has(String(M.value)),E.append(G)}f=E}else if(p.type==="number"||p.type==="integer"){let E=document.createElement("input");if(E.type="number",E.className="bp-input",E.step=p.type==="integer"?"1":"any",typeof p.minimum==="number")E.min=String(p.minimum);if(typeof p.maximum==="number")E.max=String(p.maximum);E.value=typeof x==="number"||typeof x==="string"?String(x):"",f=E}else{let E=document.createElement("input");if(E.type=p.format==="email"?"email":p.format==="uri"?"url":p.format==="date"?"date":p.format==="date-time"?"datetime-local":"text",E.className="bp-input",p.placeholder)E.placeholder=p.placeholder;if(typeof p.minLength==="number")E.minLength=p.minLength;if(typeof p.maxLength==="number")E.maxLength=p.maxLength;E.value=typeof x==="string"?x:"",f=E}if(_.append(f),p.description)_.append(h("bp-form-desc",p.description))}let a;a={field:p,wrap:_,read:()=>AT(p,f)};let n=()=>{let T=m_.get(o)??{};T[p.key]=a.read(),m_.set(o,T);let E={};for(let S of c)E[S.field.key]=S.read();E[p.key]=a.read();for(let S of c)S.wrap.hidden=!Hx(S.field,E)};return f.addEventListener("input",n),f.addEventListener("change",n),c.push(a),a}function ST(o){let p={},b=Jn(o);for(let c of o){let _=c.field;if(!Hx(_,b))continue;let r=_.title||_.key,x=b[_.key];if(_.type==="string"){let f=typeof x==="string"?x:x===void 0||x===null?"":String(x);if(f===""){if(_.required)return{answer:p,error:`请填写「${r}」`};continue}p[_.key]=f}else if(_.type==="number"||_.type==="integer"){let f=typeof x==="string"?x.trim():x===void 0||x===null?"":String(x);if(f===""){if(_.required)return{answer:p,error:`请填写「${r}」`};continue}let a=Number(f);if(!Number.isFinite(a))return{answer:p,error:`「${r}」必须是数字`};if(_.type==="integer"&&!Number.isInteger(a))return{answer:p,error:`「${r}」必须是整数`};p[_.key]=a}else if(_.type==="boolean")p[_.key]=x===!0;else if(_.type==="multiselect"){let f=Array.isArray(x)?x.map(String):[];if(f.length===0){if(_.required)return{answer:p,error:`请至少选择一项「${r}」`};continue}p[_.key]=f}else if(typeof x==="string"&&x!=="")p[_.key]=x;else if(_.required)return{answer:p,error:`请填写「${r}」`}}return{answer:p}}function Yn(o,p){let b=o.form??{id:o.id,title:o.title??"",fields:[]},c=b.title||o.title||o.id,_=h("bp-pending-card");_.dataset.pendingKind="form",_.dataset.pendingId=o.id;let r=h("bp-pending-head");r.append(z("bp-pending-kind","表单"),z("bp-pending-action",c)),_.append(r);let x=Dn(p,o.id),f=m_.get(x)??{},a=[],n=h("bp-form-fields"),T=Array.isArray(b.fields)?b.fields:[];for(let G of T){if(!G||typeof G.key!=="string"||G.hidden)continue;let W=iT(x,G,f,a);if(W)n.append(W.wrap)}if(a.length===0)n.append(h("bp-form-desc","这个表单没有可填写的字段，可直接提交。"));let E=Jn(a);for(let G of a)G.wrap.hidden=!Hx(G.field,E);_.append(n);let S=h("bp-pending-actions"),A=$("提交","bp-btn bp-btn-primary bp-sm");A.addEventListener("click",()=>{let G=ST(a);if(G.error){let W=`表单「${c}」：${G.error}`;if(p&&!Ao.hidden)qo(W);else H(W,"error");return}Zc(o,{body:{answer:G.answer}},{nodeId:p})});let M=$("取消表单","bp-btn bp-sm");return M.addEventListener("click",()=>void Zc(o,{cancel:!0},{nodeId:p})),S.append(A,M),_.append(S),_}function s1(o,p,b){for(let c of[Sp,Sb]){if(!c)continue;for(let _ of c.querySelectorAll(".bp-pending-card")){if(_.dataset.pendingKind!==o||_.dataset.pendingId!==p)continue;for(let r of _.querySelectorAll("button, input, select"))r.disabled=b;_.classList.toggle("bp-pending-busy",b)}}}async function Zc(o,p,b={}){let c=b.nodeId!==void 0?b.nodeId:L;if(!c)return;let _=`reply:${o.kind}:${o.id}`;if(w.has(_))return;w.add(_),s1(o.kind,o.id,!0);let r={kind:o.kind,id:o.id,...p};try{let x=await K("POST",`/nodes/${encodeURIComponent(c)}/reply`,r);if(x.status>=200&&x.status<300){if(L===c){if(Cp=Cp.filter((a)=>!(a.kind===o.kind&&a.id===o.id)),Kn(),C?.nodes.find((a)=>a.id===c))vo()}if(!Ao.hidden)tb=tb.filter((f)=>!(f.nodeId===c&&f.kind===o.kind&&f.id===o.id)),Dx(),qo(null);m_.delete(Dn(c,o.id)),co()}else{let f=`提交失败：${F(x.json??{},x.status)}`;if(!Ao.hidden)qo(f);else H(f,"error")}}catch(x){let f=`提交失败：${Q(x)}`;if(!Ao.hidden)qo(f);else H(f,"error")}finally{w.delete(_),s1(o.kind,o.id,!1),B()}}function Fn(o){return o.status==="running"||o.status==="waiting"||(o.pendingCount??0)>0}function Vx(){if(gb=null,Nb=null,q_="",L_=null,Lo)Lo.hidden=!0,Lo.scrollTop=0;if(Ip)Ip.replaceChildren();if(Pp)Pp.textContent="",Pp.classList.remove("bp-placeholder-text");if(Xb)Xb.textContent="";if($p)$p.hidden=!0}function Zn(){if(gb=null,Nb=null,q_="",Lo)Lo.hidden=!0;if(Ip)Ip.replaceChildren();if(Pp)Pp.textContent="",Pp.classList.remove("bp-placeholder-text");if(Xb)Xb.textContent="";if($p)$p.hidden=!0}async function UT(){if(!J_||Vr)return;let o=L;if(!o)return;let p=C?.nodes.find((b)=>b.id===o);if(!p||!Fn(p)){if(gb||Nb)Zn();return}Vr=!0;try{let b;try{b=await K("GET",`/nodes/${encodeURIComponent(o)}/live`)}catch{return}if(L!==o)return;if(b.status>=200&&b.status<300&&b.json&&typeof b.json==="object"){if(gb=b.json,Nb=o,gT(),gb.status==="idle"&&p.status!=="idle")co()}}finally{Vr=!1}}function gT(){let o=gb,p=Nb;if(!o||!p||L!==p)return;let b=o.current??{text:"",reasoning:"",tools:[]},c=Array.isArray(b.tools)?b.tools:[],_=typeof b.text==="string"?b.text:"",r=typeof b.reasoning==="string"?b.reasoning:"",x=typeof o.status==="string"?o.status:"";Lo.hidden=!1,Tx.textContent=x==="waiting"?"实时输出（等待批准/答复）":"实时输出";let f=JSON.stringify([p,x,_,r,c.map((T)=>[T.name,T.state,T.detail??""])]);if(f===q_)return;let a=Lo.scrollHeight-Lo.scrollTop-Lo.clientHeight<48;q_=f,Ip.hidden=c.length===0,Ip.replaceChildren();for(let T of c){let E=h("bp-liveout-tool");E.dataset.state=T.state;let S=T.name||"tool";E.textContent=`[tool] ${S} ${T.state}${T.detail?" · "+T.detail:""}`,E.title=E.textContent,Ip.append(E)}$p.hidden=r==="",Xb.textContent=r;let n=!_&&c.length===0&&!r;if(Pp.textContent=n?"等待模型输出…":_,Pp.classList.toggle("bp-placeholder-text",n),a)Lo.scrollTop=Lo.scrollHeight}async function G0(o){let p;try{p=await K("GET",`/nodes/${encodeURIComponent(o)}/messages`)}catch(b){Fc(`服务不可用：${Q(b)}`);return}if(L!==o)return;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.messages))q1(o,p.json.messages);else if(p.status===400&&p.json?.error==="no-session")q1(o,[]);else if(p.status!==404)H(`读取消息失败：${F(p.json??{},p.status)}`,"error")}function q1(o,p){let b=JSON.stringify(p),c=F_===o;if(c&&b===Y_)return;let _=!c||eo.scrollHeight-eo.scrollTop-eo.clientHeight<48;if(Y_=b,F_=o,eo.replaceChildren(),p.length===0){eo.append(h("bp-msg-empty","还没有消息。点击「运行」让节点开始工作，或在下方发送消息。"));return}for(let r of p)eo.append(wT(r));if(_)eo.scrollTop=eo.scrollHeight}function wT(o){let p=o.role==="user"||o.role==="assistant"?o.role:"other",b=h(`bp-msg bp-msg-${p}`),c=h("bp-bubble"),_=typeof o.text==="string"?o.text:"",r=Array.isArray(o.tools)?o.tools:[];if(_)c.append(h("bp-msg-text",_));for(let x of r)c.append(h("bp-tool",`[tool] ${x}`));if(!_&&r.length===0)c.append(h("bp-tool","…"));return b.append(c),b}async function $c(o,p){let b=`${p}:${o}`;if(w.has(b))return;w.add(b),B();let c=C?.nodes.find((f)=>f.id===o),_=p==="run"&&c?.status==="error",r=p==="stop"?"stop":"start",x=p==="stop"?"停止":_?"重试":"启动";try{let f=await K("POST",`/nodes/${encodeURIComponent(o)}/${r}`);if(!(f.status>=200&&f.status<300))H(`${x}失败：${F(f.json??{},f.status)}`,"error")}catch(f){H(`${x}失败：${Q(f)}`,"error")}finally{w.delete(b),B(),co()}}async function d1(o){if(w.has("start-all")||w.has("stop-all"))return;w.add(o),B();let p=o==="start-all"?"全部启动":"全部停止";try{let b=await K("POST",`/${o}`);if(b.status>=200&&b.status<300){let _=((b.json??{}).results??[]).filter((r)=>!r.ok);if(_.length>0){let r=_[0],x=`${r.title??r.id}：${r.error??"失败"}${r.detail?" — "+r.detail:""}`;H(`${p}：${_.length} 个节点失败（${x}）`,"warn",8000)}}else H(`${p}失败：${F(b.json??{},b.status)}`,"error")}catch(b){H(`${p}失败：${Q(b)}`,"error")}finally{w.delete(o),B(),co()}}async function B1(){let o=L;if(!o)return;let p=cp.value.trim();if(!p){cp.focus();return}if(w.has("say"))return;w.add("say"),B();try{let b=await K("POST",`/nodes/${encodeURIComponent(o)}/say`,{text:p});if(b.status>=200&&b.status<300){if(L===o)cp.value="";await G0(o),co()}else H(`发送失败：${F(b.json??{},b.status)}`,"error")}catch(b){H(`发送失败：${Q(b)}`,"error")}finally{w.delete("say"),B()}}function Pb(){if(Tp===null)return;Tp=null,window.clearTimeout(cx),Mb.textContent="删除节点",Eb.hidden=!0,Rb.checked=!1}function Qn(o){return Tp!==null&&Tp.nodeId===o&&Date.now()<Tp.expireAt}function jn(){window.clearTimeout(cx),cx=window.setTimeout(()=>{let o=Tp;if(!o||Date.now()<o.expireAt)return;Pb()},Cx+50)}function RT(){if(!Tp)return;Tp.expireAt=Date.now()+Cx,jn()}function CT(){let o=L;if(!o)return;if(Qn(o)){let p=Rb.checked;Pb(),mn(o,p);return}Tp={nodeId:o,expireAt:Date.now()+Cx},jn(),Rb.checked=!1,Eb.hidden=!1,Mb.textContent="再点一次确认删除"}async function mn(o,p){let b=`del:${o}`;if(w.has(b))return;w.add(b),B();try{let c=await K("DELETE",`/nodes/${encodeURIComponent(o)}`,{deleteSession:p});if(c.status>=200&&c.status<300){let _=c.json??{};if(typeof _.sessionDeleteError==="string"&&_.sessionDeleteError)H(`节点已移入回收站，但删除 OpenCode 会话失败：${_.sessionDeleteError}`,"warn",8000);if(L===o)dc();if(co(),!Mp.hidden)ec()}else H(`删除失败：${F(c.json??{},c.status)}`,"error")}catch(c){H(`删除失败：${Q(c)}`,"error")}finally{w.delete(b),B()}}function Kx(){if(xp=null,Rp=null,mp)mp.hidden=!0,mp.textContent=""}function Dc(){if(!mp)return;mp.hidden=!Rp,mp.textContent=Rp??""}function GT(){let o=L;if(!o)return;let p=C?.nodes.find((b)=>b.id===o);if(!p)return;Pb(),xp=o,Rp=null,op.value=p.title,vp.value=p.prompt,vo(),B(),op.focus()}function jr(){if(xp===null)return;xp=null,Rp=null,vo(),B()}async function mr(){let o=xp;if(!o)return;let p=`edit:${o}`;if(w.has(p))return;let b=op.value.trim();if(!b){Rp="节点名称不能为空",Dc(),B(),op.focus();return}w.add(p),Rp=null,Dc(),B();try{let c=await K("PATCH",`/nodes/${encodeURIComponent(o)}`,{title:b,prompt:vp.value.trim()}),_=c.json?.node;if(c.status>=200&&c.status<300&&_&&_.id===o){if(xp===o)xp=null,Rp=null;if(C){let r=C.nodes.map((x)=>x.id===o?{...x,title:_.title,prompt:_.prompt}:x);Fo({...C,nodes:r})}co()}else if(xp===o)Rp=`保存失败：${F(c.json??{},c.status)}`,Dc()}catch(c){if(xp===o)Rp=`保存失败：${Q(c)}`,Dc()}finally{w.delete(p),B()}}function sn(){if(!wb)return;wb.textContent=`回收站 (${Gx})`,wb.title="打开回收站"}function $T(o){if(typeof o!=="number"||!Number.isFinite(o))return"";let p=new Date(o),b=(c)=>String(c).padStart(2,"0");return`${p.getFullYear()}-${b(p.getMonth()+1)}-${b(p.getDate())} ${b(p.getHours())}:${b(p.getMinutes())}:${b(p.getSeconds())}`}function NT(){Mp.hidden=!1,xb(),ec()}function sr(){Mp.hidden=!0}async function ec(){let o;try{o=await K("GET","/trash")}catch(p){H(`读取回收站失败：${Q(p)}`,"error");return}if(!(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.items))){H(`读取回收站失败：${F(o.json??{},o.status)}`,"error");return}Bb=o.json.items,Gx=Bb.length,sn(),xb()}function xb(){if(!Zb)return;if(Zb.replaceChildren(),Bb.length===0)Zb.append(h("bp-trash-empty","回收站是空的"));else for(let o of Bb)Zb.append(MT(o));n0.disabled=Bo||Bb.length===0,oc.disabled=Bo}function MT(o){let p=h("bp-trash-item");p.dataset.trashId=o.id;let b=h("bp-trash-item-head"),c=z("bp-trash-item-title",o.title);c.title=o.title,b.append(c);let _=h("bp-trash-item-meta"),r=z("",`删除时间：${$T(o.deletedAt)}`);r.title=String(o.deletedAt);let x=z("",o.sessionId?"已绑定 OpenCode 会话":"未绑定会话");if(o.sessionId)x.title=o.sessionId;_.append(r,x);let f=h("bp-trash-item-actions"),a=$("恢复","bp-btn bp-btn-primary bp-sm");a.disabled=Bo,a.addEventListener("click",()=>void XT(o.id));let n=$("彻底删除","bp-btn bp-btn-danger bp-sm");return n.disabled=Bo,n.addEventListener("click",()=>void IT(o.id)),f.append(a,n),p.append(b,_,f),p}async function XT(o){if(Bo)return;Bo=!0,xb();try{let p=await K("POST",`/trash/${encodeURIComponent(o)}/restore`);if(p.status>=200&&p.status<300)await ec(),co();else H(`恢复失败：${F(p.json??{},p.status)}`,"error")}catch(p){H(`恢复失败：${Q(p)}`,"error")}finally{Bo=!1,xb()}}async function IT(o){if(Bo)return;let p=oc.checked;Bo=!0,xb();try{let b=await K("DELETE",`/trash/${encodeURIComponent(o)}`,{deleteSession:p});if(b.status>=200&&b.status<300){let c=b.json??{};if(typeof c.sessionDeleteError==="string"&&c.sessionDeleteError)H(`节点已彻底删除，但删除 OpenCode 会话失败：${c.sessionDeleteError}`,"warn",8000);await ec(),co()}else H(`彻底删除失败：${F(b.json??{},b.status)}`,"error")}catch(b){H(`彻底删除失败：${Q(b)}`,"error")}finally{Bo=!1,xb()}}async function PT(){if(Bo||Bb.length===0)return;let o=oc.checked;Bo=!0,xb();try{let p=await K("POST","/trash/empty",{deleteSession:o});if(p.status>=200&&p.status<300){let b=p.json??{},c=Array.isArray(b.sessionDeleteErrors)?b.sessionDeleteErrors.length:0;if(c>0)H(`回收站已清空：移除 ${b.removed??0} 个节点，删除 ${b.sessionsDeleted??0} 个会话，${c} 个会话删除失败`,"warn",8000);await ec(),co()}else H(`清空回收站失败：${F(p.json??{},p.status)}`,"error")}catch(p){H(`清空回收站失败：${Q(p)}`,"error")}finally{Bo=!1,xb()}}function zT(){if(!Gb)return;Gb.textContent=`收件箱 (${nn+kn})`,Gb.title="打开收件箱（待处理的权限/表单与节点收件）"}function qo(o){if(!pc)return;pc.textContent=o??"",pc.hidden=!o}function gx(){qo(null),Ao.hidden=!1,Dx(),$0(),qn()}function qr(){Ao.hidden=!0,qo(null)}async function qn(){if(zr)return;zr=!0;try{let[o,p]=await Promise.allSettled([K("GET","/inbox"),K("GET","/receipts")]),b=!1;if(o.status==="rejected"){let c=`读取收件箱失败：${Q(o.reason)}`;if(!Ao.hidden)qo(c);else H(c,"error")}else{let c=o.value;if(c.status>=200&&c.status<300&&c.json&&Array.isArray(c.json.items))tb=c.json.items,Dx(),b=!0;else{let _=`读取收件箱失败：${F(c.json??{},c.status)}`;if(!Ao.hidden)qo(_);else H(_,"error")}}if(p.status==="rejected"){let c=`读取节点收件失败：${Q(p.reason)}`;if(!Ao.hidden)qo(c)}else{let c=p.value;if(c.status>=200&&c.status<300&&c.json&&Array.isArray(c.json.receipts))Fp=c.json.receipts,$0(),yx();else if(b||!Ao.hidden){let _=`读取节点收件失败：${F(c.json??{},c.status)}`;if(!Ao.hidden)qo(_)}}}finally{zr=!1}}function Dx(){if(!Sb)return;let o=JSON.stringify(tb);if(o===K1)return;if(K1=o,Sb.replaceChildren(),tb.length===0){Sb.append(h("bp-inbox-empty","收件箱是空的"));return}for(let p of tb)Sb.append(uT(p))}function uT(o){let p=h("bp-inbox-item");p.dataset.inboxNodeId=o.nodeId;let b=h("bp-inbox-item-head"),c=z("bp-inbox-item-title",o.nodeTitle||o.nodeId);return c.title=o.nodeTitle||o.nodeId,b.append(c),p.append(b),p.append(o.kind==="permission"?yn(o,o.nodeId):Yn(o,o.nodeId)),p}function WT(o){let p=o.numberLabel??(typeof o.nodeNumber==="number"&&o.nodeNumber>0?`N${o.nodeNumber}`:""),b=o.nodeTitle?`「${o.nodeTitle}」`:"";return`${p}${b}`.trim()||o.nodeId}function $0(){if(!Qb)return;let o=JSON.stringify(Fp);if(o===D1)return;if(D1=o,k0)k0.textContent=`节点收件（${Fp.length}）`;if(Qb.replaceChildren(),Fp.length===0){Qb.append(h("bp-inbox-empty","没有待收件的节点消息"));return}for(let p of Fp)Qb.append(dn(p))}function dn(o,p=qo){let b=h("bp-receipt-item");b.dataset.receiptId=o.id,b.dataset.kind=o.kind;let c=h("bp-inbox-item-head"),_=WT(o),r=z("bp-receipt-tag",o.kind==="answer"?"答":"定");r.title=o.kind==="answer"?"它在问你，等你回复":"它在等你知晓/确认";let x=z("bp-inbox-item-title",_);x.title=_,c.append(r,x);let f=h("bp-receipt-text",o.text||"（没有文本）");if(o.kind==="answer")f.classList.add("bp-receipt-question");f.title=o.text||"",b.append(c,f);let a=w.has(`receipt:${o.id}`);if(o.kind==="answer"){let n=h("bp-receipt-actions"),T=document.createElement("textarea");T.className="bp-textarea bp-receipt-input",T.rows=1,T.placeholder="回复它…（Ctrl+Enter 发送）",T.setAttribute("aria-label",`回复 ${_}`),T.value=z_.get(o.id)??"";let E=$("回复","bp-btn bp-btn-primary bp-sm"),S=()=>{E.disabled=!T.value.trim()||w.has(`receipt:${o.id}`)};T.addEventListener("input",()=>{z_.set(o.id,T.value),S()});let A=()=>{if(E.disabled)return;LT(o,T,E,p)};E.addEventListener("click",A),T.addEventListener("keydown",(G)=>{if(G.key==="Enter"&&(G.ctrlKey||G.metaKey))G.preventDefault(),A()});let M=h("bp-receipt-quick");for(let G of Ea){let W=$(G,"bp-btn bp-sm bp-receipt-quick-btn");W.title=`把「${G}」填入回复框，可修改后再点「回复」`,W.addEventListener("click",()=>{T.value=G,z_.set(o.id,G),T.focus();let Z=T.value.length;try{T.setSelectionRange(Z,Z)}catch{}S()}),M.append(W)}S(),n.append(T,E),b.append(M,n)}else{let n=h("bp-receipt-actions"),T=$("知道了","bp-btn bp-sm");T.title="看过即完成（待确认收件）",T.disabled=a,T.addEventListener("click",()=>void HT(o,T,p)),n.append(T),b.append(n)}return b}function Bn(o){Fp=Fp.filter((p)=>p.id!==o),z_.delete(o),$0(),yx()}async function LT(o,p,b,c=qo){let _=p.value.trim();if(!_)return;let r=`receipt:${o.id}`;if(w.has(r))return;w.add(r),b.disabled=!0;try{let x=await K("POST",`/nodes/${encodeURIComponent(o.nodeId)}/receipts/reply`,{text:_});if(x.status>=200&&x.status<300)Bn(o.id),c(null),co();else c(`回复失败：${F(x.json??{},x.status)}`),b.disabled=!1}catch(x){c(`回复失败：${Q(x)}`),b.disabled=!1}finally{w.delete(r)}}async function HT(o,p,b=qo){let c=`receipt:${o.id}`;if(w.has(c))return;w.add(c),p.disabled=!0;try{let _=await K("POST",`/nodes/${encodeURIComponent(o.nodeId)}/receipts/ack`);if(_.status>=200&&_.status<300)Bn(o.id),b(null),co();else b(`确认失败：${F(_.json??{},_.status)}`),p.disabled=!1}catch(_){b(`确认失败：${Q(_)}`),p.disabled=!1}finally{w.delete(c)}}function dr(o){if(an=o,!eb)return;eb.textContent=o??"",eb.hidden=!o}function tn(o){if(!Ab)return;let p=Fp.filter((c)=>c.nodeId===o.id),b=JSON.stringify([o.id,p]);if(b!==rx){rx=b,dr(null),Ab.hidden=p.length===0,ax.textContent=p.length===1?p[0].kind==="answer"?"待它回话（1）":"待确认 / 待处理（1）":`待它回话 / 待处理（${p.length}）`,_0.replaceChildren();for(let c of p)_0.append(dn(c,dr))}else Ab.hidden=p.length===0;if(p.length===0)dr(null)}function yx(){if(!L)return;let o=C?.nodes.find((p)=>p.id===L);if(o)tn(o)}async function vn(){if(ur)return;ur=!0;try{let o=await K("GET","/receipts");if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.receipts))Fp=o.json.receipts,$0(),yx()}catch{}finally{ur=!1}}function Jx(o){return o.label??`F${o.number}`}function ln(){if(!$b)return;$b.textContent=`方案 (${_b.length})`,$b.title="打开待确认方案（提案节点提出的新建 / 修改 / 删除）"}function qp(o){if(!bc)return;bc.textContent=o??"",bc.hidden=!o}function t1(){qp(null),Ko.hidden=!1,Op(),N0(!0)}function Br(){Ko.hidden=!0,qp(null)}async function N0(o=!1){if(Wr)return;Wr=!0;try{let p=await K("GET","/proposals");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.proposals))en(p.json.proposals);else if(!Ko.hidden)qp(`读取方案失败：${F(p.json??{},p.status)}`)}catch(p){if(!Ko.hidden)qp(`读取方案失败：${Q(p)}`)}finally{Wr=!1}}function en(o){let p=new Set(o.map((c)=>c.id));for(let c of[...Bp.keys()])if(!p.has(c))Bp.delete(c);let b=JSON.stringify(o);if(b===s_)return;if(s_=b,_b=o,ln(),Ko&&!Ko.hidden)Op();if(C)Mx(U0())}function Op(){if(!jb)return;if(jb.replaceChildren(),_b.length===0){jb.append(h("bp-inbox-empty","没有待确认的方案"));return}for(let o of _b)jb.append(KT(o))}function v1(o,p){if(!p)return"";let b=o.items.find((r)=>r.key===p);if(b)return`${b.kind==="new"?"方案项":"节点"} ${b.key}${b.name?`「${b.name}」`:""}`;let c=Nx(p),_=c!==null?(C?.nodes??[]).find((r)=>r.number===c):void 0;return _?`${_.numberLabel??`N${_.number??0}`}「${_.title}」`:p}function l1(o){return`${o.numberLabel??(o.nodeNumber!==void 0?`N${o.nodeNumber}`:"")}「${o.name??o.targetTitle??""}」`.trim()}function VT(o){let p=h("bp-proposal-items");for(let b of o.items??[]){let c=h("bp-proposal-item");c.dataset.kind=b.kind;let _=h("bp-proposal-item-main");if(b.kind==="new"){let r=b.after?` · 接在 ${v1(o,b.after)}`:" · 接在提案节点下";_.append(z("bp-proposal-kind","新建"),z("bp-proposal-item-name",l1(b)),z("bp-agent-badge",`[${b.type??Ro}]`)),c.append(_,h("bp-proposal-item-sub",`${(b.description??"").trim()||"（无描述）"}${r}`))}else if(b.kind==="edit"){let r=b.targetTitle??b.name??"",x=b.after?` · 改接在 ${v1(o,b.after)}`:"";_.append(z("bp-proposal-kind","修改"),z("bp-proposal-item-name",`${b.numberLabel??""}「${r}」 →「${b.name??""}」`),z("bp-agent-badge",`[${b.type??Ro}]`)),c.append(_,h("bp-proposal-item-sub",`${(b.description??"").trim()||"（无描述）"}${x}`))}else _.append(z("bp-proposal-kind","删除"),z("bp-proposal-item-name",l1({...b,name:b.targetTitle??b.name}))),c.append(_);p.append(c)}return p}function KT(o){let p=h("bp-proposal-card");p.dataset.proposalId=o.id;let b=h("bp-proposal-head"),c=o.proposerNumber!==void 0?`N${o.proposerNumber}「${o.proposerTitle??""}」`:o.proposerTitle??o.proposerNodeId,_=h("bp-proposal-title",`方案 ${Jx(o)} · 由 ${c} 提出`);_.title=_.textContent??"",b.append(_),p.append(b);let r=Bp.get(o.id);if(r){if(p.append(FT(o,r)),r.error)p.append(h("bp-proposal-error",r.error));return p}let x=h("bp-proposal-actions"),f=w.has(`proposal:${o.id}`),a=$("编辑","bp-btn bp-sm");a.disabled=f,a.title="改名字/简介/类型/接在谁后面，撤掉某项，或添加新节点",a.addEventListener("click",()=>DT(o));let n=$("确认","bp-btn bp-btn-primary bp-sm");n.disabled=f,n.addEventListener("click",()=>void on(o,"confirm"));let T=$("拒绝","bp-btn bp-btn-danger bp-sm");return T.disabled=f,T.addEventListener("click",()=>void on(o,"reject")),x.append(a,n,T),p.append(x),p.append(VT(o)),p}function DT(o){let p={items:(o.items??[]).map((b)=>({key:b.key,kind:b.kind,...b.nodeId?{nodeId:b.nodeId}:{},...b.nodeNumber!==void 0?{nodeNumber:b.nodeNumber}:{},name:b.kind==="delete"?b.targetTitle??b.name??"":b.name??"",type:b.type??"",description:b.description??"",after:b.after??""})),error:null,busy:!1};Bp.set(o.id,p),qp(null),Op()}function yT(o){Bp.delete(o),qp(null),Op()}function JT(o){let p=new Set(o.map((b)=>b.key));for(let b=1;;b+=1){let c=`n${b}`;if(!p.has(c))return c}}function YT(o){let p=Bp.get(o);if(!p||p.busy)return;let b=Array.isArray(m)&&m.length>0?m[0].id:Ro;p.items.push({key:JT(p.items),kind:"new",name:"",type:b,description:"",after:""}),p.error=null,Op()}function e1(o,p){let b=Bp.get(o);if(!b||b.busy)return;let[c]=b.items.splice(p,1);if(c&&c.kind==="new"){for(let _ of b.items)if(_.after===c.key)_.after=""}b.error=null,Op()}function FT(o,p){let b=h("bp-proposal-editor"),c=p.items,_=c.filter((A)=>A.kind==="new").map((A)=>A.key),r=(C?.nodes??[]).filter((A)=>!o.directory||(A.directory??dp)===o.directory),x=p.items.length!==(o.items??[]).length,f=h("bp-proposal-editor-head");f.append(h("bp-proposal-hint","可改名字、简介、类型、接在谁后面；「撤除」删掉这一项；保存后生效（方案仍待确认）。"));let a=h("bp-proposal-actions"),n=$(p.busy?"保存中…":"保存方案","bp-btn bp-btn-primary bp-sm");n.disabled=p.busy,n.addEventListener("click",()=>void QT(o,p));let T=$("取消","bp-btn bp-sm");if(T.disabled=p.busy,T.addEventListener("click",()=>yT(o.id)),a.append(n,T),f.append(a),b.append(f),c.length===0)b.append(h("bp-inbox-empty","方案里没有项了，添加一个或取消编辑"));c.forEach((A,M)=>{let G=h("bp-proposal-edit-item");G.dataset.kind=A.kind;let W=h("bp-proposal-item-main"),Z=A.kind==="new"?"新建":A.kind==="edit"?"修改":"删除";if(W.append(z("bp-proposal-kind",Z)),A.kind==="delete"){W.append(z("bp-proposal-item-name",`${A.nodeNumber!==void 0?`N${A.nodeNumber} `:""}「${A.name}」`));let V=$("撤除","bp-btn bp-btn-danger bp-sm");V.disabled=p.busy,V.addEventListener("click",()=>e1(o.id,M)),W.append(V),G.append(W),b.append(G);return}if(A.kind==="edit"&&A.nodeNumber!==void 0)W.append(z("bp-proposal-item-name",`N${A.nodeNumber}`));else if(A.kind==="new"&&A.key)W.append(z("bp-proposal-item-key",`方案项 ${A.key}`));let e=$("撤除","bp-btn bp-btn-danger bp-sm");e.disabled=p.busy,e.title="从方案里撤掉这一项",e.addEventListener("click",()=>e1(o.id,M)),W.append(e),G.append(W);let D=h("bp-proposal-edit-grid"),Y=document.createElement("input");Y.type="text",Y.className="bp-input",Y.placeholder="名字",Y.value=A.name,Y.disabled=p.busy,Y.setAttribute("aria-label","名字"),Y.addEventListener("input",()=>{A.name=Y.value}),D.append(Oo("名字",Y));let d=document.createElement("select");d.className="bp-input",d.disabled=p.busy,d.setAttribute("aria-label","类型");let Co=[...Array.isArray(m)?m:[]];if(A.type&&!Co.some((V)=>V.id===A.type))Co.unshift({id:A.type,name:A.type});if(Co.length===0)Co.push({id:A.type||Ro,name:A.type||Ro});for(let V of Co){let j=document.createElement("option");j.value=V.id,j.textContent=lc(V),d.append(j)}d.value=A.type||Co[0].id,A.type=d.value,d.addEventListener("change",()=>{A.type=d.value}),D.append(Oo("类型",d));let ko=document.createElement("input");ko.type="text",ko.className="bp-input",ko.placeholder="简介（不超过 25 字）",ko.value=A.description,ko.disabled=p.busy,ko.setAttribute("aria-label","简介"),ko.addEventListener("input",()=>{A.description=ko.value}),D.append(Oo("简介",ko));let t=document.createElement("select");t.className="bp-input",t.disabled=p.busy,t.setAttribute("aria-label","接在谁后面");let io=document.createElement("option");io.value="",io.textContent=A.kind==="edit"?"不改父节点":"接在提案节点下（默认）",t.append(io);for(let V of _){if(V===A.key)continue;let j=c.find((g)=>g.key===V),R=document.createElement("option");R.value=V,R.textContent=`方案项 ${V}${j?.name?`「${j.name}」`:""}`,t.append(R)}for(let V of r){if(A.kind==="edit"&&V.id===A.nodeId)continue;let j=V.numberLabel??(typeof V.number==="number"?`N${V.number}`:V.id),R=document.createElement("option");R.value=j,R.textContent=`${j}「${V.title}」`,t.append(R)}if(A.after&&![...t.options].some((V)=>V.value===A.after)){let V=document.createElement("option");V.value=A.after;let j=Nx(A.after),R=j!==null?r.find((g)=>g.number===j):r.find((g)=>g.id===A.after);V.textContent=R?`${R.numberLabel??`N${R.number??0}`}「${R.title}」`:A.after,t.append(V)}t.value=A.after,t.addEventListener("change",()=>{A.after=t.value}),D.append(Oo(A.kind==="edit"?"改接在":"接在",t)),G.append(D),b.append(G)});let E=$("+ 添加节点项","bp-btn bp-sm");E.disabled=p.busy,E.addEventListener("click",()=>YT(o.id));let S=h("bp-proposal-actions");if(S.append(E),x)S.append(z("bp-proposal-dirty","有改动未保存"));return b.append(S),b}function ZT(o){return o.items.map((p)=>{let b={key:p.key,kind:p.kind};if(p.nodeId)b.nodeId=p.nodeId;if(p.nodeNumber!==void 0)b.nodeNumber=p.nodeNumber;if(p.kind==="delete")return b;if(b.name=p.name.trim(),b.type=p.type,b.description=p.description.trim(),p.after)b.after=p.after;return b})}async function QT(o,p){if(p.busy)return;p.busy=!0,p.error=null,Op();try{let b=await K("PATCH",`/proposals/${encodeURIComponent(o.id)}`,{items:ZT(p)});if(b.status>=200&&b.status<300&&b.json?.ok===!0&&b.json.proposal){Bp.delete(o.id);let c=b.json.proposal;s_="",en(_b.map((_)=>_.id===o.id?c:_)),H(`方案 ${Jx(c)} 已保存`,"ok",3000),N0(!0),co()}else p.busy=!1,p.error=`保存失败：${F(b.json??{},b.status)}`,Op()}catch(b){p.busy=!1,p.error=`保存失败：${Q(b)}`,Op()}}async function on(o,p){let b=`proposal:${o.id}`;if(w.has(b))return;w.add(b),Bp.delete(o.id),qp(null),Op();let c=p==="confirm"?"确认":"拒绝";try{let _=await K("POST",`/proposals/${encodeURIComponent(o.id)}/${p}`);if(_.status>=200&&_.status<300&&_.json?.ok===!0){let r=Array.isArray(_.json.created)?_.json.created.length:0,x=Array.isArray(_.json.updated)?_.json.updated.length:0,f=Array.isArray(_.json.deleted)?_.json.deleted.length:0,a=p==="confirm"?`（新建 ${r} · 修改 ${x} · 删除 ${f}）`:"";if(H(`方案 ${Jx(o)} 已${c}${a}`,"ok",5000),_b=_b.filter((n)=>n.id!==o.id),s_="",ln(),!Ko.hidden)Op();if(C)Mx(U0());N0(!0),R0(!0),co()}else qp(`${c}失败：${F(_.json??{},_.status)}`)}catch(_){qp(`${c}失败：${Q(_)}`)}finally{if(w.delete(b),!Ko.hidden)Op()}}var wx=20;function ok(o){let p=o&&typeof o==="object"?o:{},b=p.defaultModel&&typeof p.defaultModel==="object"?p.defaultModel:null,c=Array.isArray(p.templates)?p.templates:[];return{defaultAgent:typeof p.defaultAgent==="string"&&p.defaultAgent?p.defaultAgent:Ro,defaultModel:b&&typeof b.providerID==="string"&&typeof b.id==="string"?{providerID:b.providerID,id:b.id,...b.variant?{variant:b.variant}:{}}:null,templates:c.filter((_)=>_&&typeof _.name==="string"&&typeof _.prompt==="string").map((_)=>({name:_.name,prompt:_.prompt}))}}function Yx(o=!1){if(Cc)return Cc;if(Up&&!o)return Promise.resolve();return Cc=(async()=>{try{let p=await K("GET","/settings");if(p.status>=200&&p.status<300&&p.json&&p.json.settings&&typeof p.json.settings==="object")Up=ok(p.json.settings)}catch{}finally{Cc=null}})(),Cc}function qb(){if(!rc)return;rc.hidden=!ep,rc.textContent=ep??""}function zb(){if(!ap)return;let o=ap.querySelectorAll(".bp-template-row").length;a0.disabled=bp||o>=wx,sc.disabled=bp,sc.textContent=bp?"保存中…":"保存",mb.disabled=bp;for(let p of ap.querySelectorAll("input, textarea, button"))p.disabled=bp;ap.classList.toggle("bp-pending-busy",bp)}function pk(o){_p.replaceChildren();let p=Array.isArray(m)?m:null;if(p&&p.length>0){_p.disabled=!1;for(let b of p){let c=document.createElement("option");c.value=b.id,c.textContent=lc(b),c.title=`节点类型（OpenCode agent）：${b.id}`,_p.append(c)}}else _p.disabled=!0;if(!p||!p.some((b)=>b.id===o)){let b=document.createElement("option");b.value=o,b.textContent=hp!==null&&!p?`${o}（列表加载失败）`:o,_p.append(b)}_p.value=o}function bk(o){Xo.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="跟随 OpenCode（不设置）",Xo.append(p);let b=Array.isArray(ho)?ho:null;if(b){Xo.disabled=!1;for(let _ of b){let r=document.createElement("option");r.value=nc(_),r.textContent=Ix(_),r.title=`${_.providerID}/${_.id}`,Xo.append(r)}}else Xo.disabled=!0,p.textContent=Xp!==null?"模型列表加载失败":"加载模型列表中…";let c=o?nc(o):"";if(o&&!rb(o)){let _=document.createElement("option");if(_.value=c,_.textContent=`${o.providerID} / ${o.id}`,Array.isArray(ho))_.title="这个模型不在当前列表里，新建节点时会回落到 OpenCode 默认模型";Xo.append(_)}if(Xo.value=c,Xo.value!==c)Xo.value="";ck(o?.variant??"")}function ck(o=""){let p=fb(Xo.value),b=rb(p),c=b&&Array.isArray(b.variants)?b.variants:[];rp.replaceChildren();let _=document.createElement("option");_.value="",_.textContent="默认",rp.append(_);for(let r of c){let x=document.createElement("option");x.value=r.id,x.textContent=r.id,rp.append(x)}if(o&&!c.some((r)=>r.id===o)){let r=document.createElement("option");r.value=o,r.textContent=o,rp.append(r)}rp.value=o,rp.disabled=!p||!b||c.length===0&&!o}function _k(){let o=fb(Xo.value);if(!o)return null;let p=rp.value||void 0;return p?{...o,variant:p}:o}function rk(){pk(_p.value||zx()),bk(_k())}function xk(o="",p=""){let b=h("bp-template-row"),c=h("bp-template-row-head"),_=document.createElement("input");_.type="text",_.className="bp-input bp-template-name",_.placeholder="模板名称",_.maxLength=80,_.autocomplete="off",_.value=o,_.setAttribute("aria-label","模板名称");let r=$("删除","bp-btn bp-btn-danger bp-sm");r.title="删除这条模板（保存后生效）",r.addEventListener("click",()=>{b.remove(),zb()}),c.append(_,r);let x=document.createElement("textarea");return x.className="bp-textarea bp-template-prompt",x.rows=3,x.placeholder="模板内容：选中后原样填入新节点的「任务描述」，仍可修改",x.value=p,x.setAttribute("aria-label","模板内容"),b.append(c,x),b}function jT(){ap.querySelector(".bp-trash-empty")?.remove();let o=xk();ap.append(o),zb(),o.querySelector(".bp-template-name")?.focus()}function mT(){let o=Up??{defaultAgent:Ro,defaultModel:null,templates:[]};if(pk(o.defaultAgent),bk(o.defaultModel),ap.replaceChildren(),o.templates.length===0)ap.append(h("bp-trash-empty","还没有模板。点「添加模板」新建一条。"));else for(let p of o.templates)ap.append(xk(p.name,p.prompt));zb()}async function sT(){if(ep=null,qb(),mo.hidden=!1,bp=!0,zb(),await Yx(!0),bp=!1,mo.hidden)return;if(!Up){ep="读取设置失败：服务不可用",qb(),zb();return}if(mT(),!Jp||Xp!==null)vc(!0);if(!Gp||hp!==null)ac(!0)}function tr(){if(bp)return;mo.hidden=!0}function qT(){let o=[];for(let p of ap.querySelectorAll(".bp-template-row")){let b=(p.querySelector(".bp-template-name")?.value??"").trim(),c=p.querySelector(".bp-template-prompt")?.value??"";o.push({name:b,prompt:c})}return{defaultAgent:_p.value||zx(),defaultModel:_k(),templates:o}}async function dT(){if(bp)return;let o=qT(),p=o.templates.filter((b)=>b.name||b.prompt.trim());if(p.length>wx){ep=`模板最多 ${wx} 条（当前 ${p.length} 条）`,qb();return}bp=!0,ep=null,qb(),zb();try{let b=await K("PATCH","/settings",{defaultAgent:o.defaultAgent,defaultModel:o.defaultModel,templates:p});if(b.status>=200&&b.status<300&&b.json?.settings&&typeof b.json.settings==="object"){Up=ok(b.json.settings),mo.hidden=!0,H("设置已保存","ok",3000);return}ep=`保存失败：${F(b.json??{},b.status)}`,qb()}catch(b){ep=`保存失败：${Q(b)}`,qb()}finally{bp=!1,zb()}}function BT(){let o=[];for(let b of Array.isArray(up)?up:[])if(b.directory&&!o.includes(b.directory))o.push(b.directory);for(let b of C?.nodes??[]){let c=b.directory??dp;if(c&&!o.includes(c))o.push(c)}let p=yo||dp;if(!o.includes(p))o.push(p);if(go&&!o.includes(go))o.push(go);return o}function tT(){let o=BT();Ho.replaceChildren();for(let b of o){let c=document.createElement("option");c.value=b,c.textContent=`${g0(b)} — ${b}`,c.title=b,Ho.append(c)}let p=Un(o);if(Ho.value=p,Ho.value!==p)Ho.value=o[0]??"";ob=Ho.value}function Np(o,p="ok"){if(!lp)return;if(lp.hidden=!o,lp.textContent=o??"",o)lp.dataset.kind=p;else delete lp.dataset.kind}function kc(o){S0=o,Ho.disabled=o,Jo.disabled=o,qc.disabled=o,sb.disabled=o,qc.textContent=o?"保存中…":"保存"}async function fk(o){ob=o,Qc=null,Jo.value="",Np(null);let p;try{p=await K("GET",`/project-memory?directory=${encodeURIComponent(o)}`)}catch(b){if(ob===o)Np(`读取失败：${Q(b)}`,"error");return}if(so.hidden||ob!==o||Qc!==null)return;if(p.status>=200&&p.status<300&&p.json&&typeof p.json.content==="string"){if(Jo.value=p.json.content,p.json.exists!==!0)Np("该项目还没有项目记忆；写好内容后点「保存」即可创建。","ok")}else Np(`读取失败：${F(p.json??{},p.status)}`,"error")}async function vT(){if(so.hidden===!1)return;if(so.hidden=!1,ob="",tT(),kc(!0),await fk(Ho.value),!so.hidden)kc(!1),window.setTimeout(()=>Jo.focus(),0);R0(!0)}async function lT(o){if(!o||o===ob||S0)return;kc(!0);try{await fk(o)}finally{if(!so.hidden)kc(!1)}}async function eT(){if(S0)return;let o=Ho.value||ob;if(!o){Np("没有可保存的项目目录","error");return}let p=Jo.value;kc(!0),Np(null);try{let b=await K("PUT","/project-memory",{directory:o,content:p});if(b.status>=200&&b.status<300&&b.json?.ok===!0)Qc=null,ob=o,Np("已保存（节点下次开场会自动带上）","ok");else Np(`保存失败：${F(b.json??{},b.status)}`,"error")}catch(b){Np(`保存失败：${Q(b)}`,"error")}finally{kc(!1)}}function vr(){if(S0)return;so.hidden=!0,Qc=null}async function oh(o,p){try{let b=await K("GET",`/project-memory?directory=${encodeURIComponent(o)}`);if(b.status<200||b.status>=300||!b.json||typeof b.json.content!=="string"){H(`节点已创建；项目 brief 读取失败：${F(b.json??{},b.status)}`,"warn",6000);return}if(b.json.exists===!0&&String(b.json.content).trim()!==""){H("节点已创建；该项目已有项目记忆，brief 未覆盖（可在「项目 brief」里编辑）","warn",6000);return}let c=await K("PUT","/project-memory",{directory:o,content:p});if(c.status>=200&&c.status<300&&c.json?.ok===!0)H("节点已创建，项目 brief 已写入","ok",4000);else H(`节点已创建；项目 brief 写入失败：${F(c.json??{},c.status)}`,"warn",6000)}catch(b){H(`节点已创建；项目 brief 写入失败：${Q(b)}`,"warn",6000)}}function pn(){kp.replaceChildren();let o=document.createElement("option");o.value="",o.textContent="不使用模板",kp.append(o);let p=Up?.templates??[];for(let b=0;b<p.length;b+=1){let c=document.createElement("option");c.value=String(b),c.textContent=p[b].name,c.title=p[b].prompt,kp.append(c)}kp.disabled=p.length===0,kp.value=""}function ph(){let o=Up?.templates?.[Number(kp.value)];if(!o)return;Yp.value=o.prompt}function bn(o){if(!o)return;if(![...Io.options].some((p)=>p.value===o)){let p=document.createElement("option");p.value=o,p.textContent=`${g0(o)} — ${o}`,p.title=o,Io.append(p)}Io.value=o}function lr(o={}){nk(),pp.value="",Yp.value="",Dp.value="",Yc.textContent="新建节点",ib.hidden=!0,ib.textContent="",gn();let p=typeof o.parentId==="string"&&o.parentId?o.parentId:"",b=p?C?.nodes.find((c)=>c.id===p):void 0;if(b){let c=b.directory??dp;bn(c);let _=`${Ub(b)}「${b.title}」`;Yc.textContent=`新建节点 · 接在 ${_} 后面`,ib.textContent=`接在 ${_} 后面`,ib.hidden=!1}else if(o.directory)bn(o.directory);if(bh(),zp.value=b?b.id:"",zp.value!==(b?b.id:""))zp.value="";if(pn(),Z1(),j1(),jo.hidden=!1,window.setTimeout(()=>pp.focus(),0),!Jp||Xp!==null)vc(!0);if(!Gp||hp!==null)ac(!0);if(!Up)Yx().then(()=>{if(jo.hidden)return;if(Bc===null)j1();if(Ib.key===""&&Ib.variant==="")Z1();if(kp.value==="")pn()})}function y_(){jo.hidden=!0}function nk(){Cb.hidden=!0,Cb.textContent=""}function er(o){Cb.hidden=!1,Cb.textContent=o}function bh(){let o=[...C?.nodes??[]].sort((c,_)=>c.createdAt-_.createdAt);zp.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="无（独立节点）",zp.append(p);let{placed:b}=$x(o);for(let c of o){let _=document.createElement("option");_.value=c.id;let r=b.get(c.id)?.depth??0;_.textContent=`${"  ".repeat(r)}${r>0?"↳ ":""}${c.title}`,zp.append(_)}}async function ox(){if(w.has("create"))return;let o=pp.value.trim();if(!o){er("请填写节点名称"),pp.focus();return}nk(),w.add("create"),mc.disabled=!0;try{let p={title:o,prompt:Yp.value.trim(),parentId:zp.value||null,directory:Io.value||yo||dp},b=Ba();if(b)p.agent=b;let c=ja();if(c)p.model=c;let _=await K("POST","/nodes",p),r=_.json&&_.json.node&&typeof _.json.node.id==="string"?_.json.node.id:null,x=Dp.value.trim();if(_.status>=200&&_.status<300&&r){y_();let f=_.json.node,a=C?.nodes??[],n=a.some((T)=>T.id===r)?a:[...a,{...f,status:f.status??"idle"}];if(Fo({nodes:n,liveCount:C?.liveCount??0}),Sx(r),co(),x)oh(String(p.directory??""),x)}else er(`创建失败：${F(_.json??{},_.status)}`)}catch(p){er(`创建失败：${Q(p)}`)}finally{w.delete("create"),mc.disabled=!1}}Xa();})();
