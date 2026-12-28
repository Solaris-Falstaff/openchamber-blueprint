(()=>{var N="openchamber.sdk",M=1;var zb=`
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
`;function F0(o){let _=o.documentElement;if(_.hasAttribute("data-oc-scrollbar-activity"))return;_.setAttribute("data-oc-scrollbar-activity","");let c=new WeakMap;o.addEventListener("scroll",(r)=>{let b=r.target===o?_:r.target;if(!(b instanceof Element))return;if(!b.hasAttribute("data-oc-scrolling"))b.setAttribute("data-oc-scrolling","");let p=c.get(b);if(p!==void 0)clearTimeout(p);c.set(b,setTimeout(()=>{c.delete(b),b.removeAttribute("data-oc-scrolling")},1000))},{capture:!0,passive:!0})}var Ln=`(${F0.toString()})(document);`;var yb=128,Kb=65536;var Gr=128;var gr=65536;var u_=1024;var zc=1024;class U extends Error{code;constructor(o,_){super(_);this.name="HostRequestError",this.code=o}}var e=(o,_=1024)=>{if(!o.trim()||o.length>_)throw new U("HOST_REJECTED",`Identity must contain 1 to ${_} characters.`)};var j0=8000,d0=192000,B0=120000;var Vn=(o)=>{let _=[],c=0,r=0;return{push:(b)=>{_.push(b),r+=b.length;while(r-c>o&&_.length>1){let p=_.shift();r-=p?.length??0,c=0}},pull:(b)=>{let p=0;while(p<b.length&&_.length>0){let x=_[0],T=Math.min(b.length-p,x.length-c);if(b.set(x.subarray(c,c+T),p),p+=T,c+=T,c>=x.length)_.shift(),r-=x.length,c=0}b.fill(0,p)},clear:()=>{_.length=0,c=0,r=0}}},m0=({isEnabled:o,envelope:_,nextId:c,send:r,postClose:b})=>{let p=null;return{open:async()=>{if(p)throw new U("HOST_REJECTED","The microphone is already open in this frame.");if(!o())throw new U("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let n=globalThis.AudioContext;if(!(n instanceof Function))throw new U("UNSUPPORTED","This frame has no Web Audio.");let E=new n;if(E.sampleRate<j0||E.sampleRate>d0)throw E.close().catch(()=>{return}),new U("UNSUPPORTED",`Audio at ${E.sampleRate} Hz is not supported.`);let A=E.state==="suspended"?E.resume().catch(()=>{return}):void 0,i=Vn(Math.round(E.sampleRate/4)),h=E.createScriptProcessor(1024,1,1);h.onaudioprocess=(J)=>i.pull(J.outputBuffer.getChannelData(0));let u=E.createMediaStreamDestination();h.connect(u);let $=new Set,t={queue:i,endedListeners:$,release:()=>{h.onaudioprocess=null,h.disconnect(),i.clear();for(let J of u.stream.getTracks())J.stop();E.close().catch(()=>{return})}};p=t;try{let J=await r({..._,type:"microphone-open",id:c(),payload:{sampleRate:E.sampleRate}},B0);if(!J||!("opened"in J)||J.opened!==!0)throw new U("HOST_REJECTED","Host did not open the microphone.");if(await A,p!==t)throw new U("DISCONNECTED","The microphone closed while it was opening.")}catch(J){if(p===t)p=null;throw t.release(),b(),J}return{stream:u.stream,close:()=>{if(p!==t)return;p=null,t.release(),b()},onEnded:(J)=>{return $.add(J),()=>{$.delete(J)}}}},handleMessage:(n)=>{if(n.type==="microphone-audio"){p?.queue.push(n.payload.samples);return}let E=p;if(!E)return;p=null,E.release();for(let A of E.endedListeners)try{A(n.payload.reason)}catch(i){console.error(i)}},release:()=>{if(!p)return;b(),p.release(),p=null}}};var e0=/^[a-z][a-z0-9-]{0,39}$/;var q0=(o)=>Object(o)===o&&!Array.isArray(o),sb=(o,_)=>Object.keys(o).every((c)=>_.includes(c)),v0=(o)=>String(o)===o&&o.length>=1&&o.length<=60,l0=(o)=>String(o)===o&&o.length>=1&&o.length<=80,of=(o)=>{if(!Array.isArray(o)||o.length>4)return!1;let _=new Set;for(let c of o){if(!q0(c)||!e0.test(c.id)||!v0(c.label))return!1;if(c.disabled!==void 0&&c.disabled!==!0&&c.disabled!==!1)return!1;if(_.has(c.id))return!1;if(_.add(c.id),c.kind==="button"){if(!sb(c,["kind","id","label","disabled"]))return!1;continue}if(c.kind!=="select"||!sb(c,["kind","id","label","value","options","disabled"]))return!1;if(!l0(c.value)||!Array.isArray(c.options)||c.options.length<1||c.options.length>16)return!1;let r=new Set;for(let b of c.options){if(!q0(b)||!sb(b,["value","label"])||!l0(b.value)||!v0(b.label)||r.has(b.value))return!1;r.add(b.value)}if(!r.has(c.value))return!1}return!0};var wr=60,_f=(o)=>{if(o===null||o===void 0)return{ok:!0,summary:null};if(typeof o!=="string")return{ok:!1,message:`Status summary must be a string of 1 to ${wr} characters, or null.`};let _=o.trim();if(_.length===0)return{ok:!0,summary:null};if(_.length>wr)return{ok:!1,message:`Status summary must be at most ${wr} characters.`};return{ok:!0,summary:_}},cf=(o,_,c,r)=>({setStatusSummary:(b)=>{let p=r();if(p===void 0)return c("UNSUPPORTED","This host does not support status summaries.");let x=_f(b);if(!x.ok)return c("HOST_REJECTED",x.message);return o({channel:N,v:M,type:"status-summary",id:_(),payload:{summary:x.summary,scope:p}})}});var rf=["{id}","{segment}","{segments+}"];var WO=new Set(rf);var bf=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var sO=new Set(bf);var Nr=20000000,Mr=256;var Jb=(o)=>("bytes"in o)?o.bytes.byteLength:o.content.length,pf=(o,_)=>{if(o.path!==_.path||o.readOnly!==_.readOnly)return!1;if(o.encoding==="text"||_.encoding==="text")return o.encoding==="text"&&_.encoding==="text"&&o.content===_.content;if(o.bytes.byteLength!==_.bytes.byteLength)return!1;for(let c=0;c<o.bytes.byteLength;c+=1)if(o.bytes[c]!==_.bytes[c])return!1;return!0};var xf=128,nf=256,Tf=86400000,ff=(o,_)=>String(o)===o&&o.length>0&&o.length<=_,Yb=(o)=>o!==null&&o!==void 0&&Object(o)===o&&ff(o.providerID,xf)&&ff(o.modelID,nf),Fn=(o)=>Boolean(o&&"model"in o&&(o.model===null||Yb(o.model))),Of=(o,_,c,r)=>({pickModel:async(b={})=>{if(!r())return c("UNSUPPORTED","This OpenChamber cannot show its model picker to extensions.");let p=b.current;if(p!==void 0&&!Yb(p))return c("HOST_REJECTED","current needs a providerID and a modelID.");let x=await o({channel:N,v:M,type:"pick-model",id:_(),payload:p?{current:{providerID:p.providerID,modelID:p.modelID}}:{}},Tf);if(!Fn(x))return c("HOST_REJECTED","Host did not return a model choice.");return x.model}});var Zb=120,Qb=500,Fb=128,kf=(o)=>Boolean(o&&"delivered"in o&&(o.delivered===!0||o.delivered===!1&&("reason"in o)&&o.reason==="extension-disabled")),Ef=(o,_,c,r)=>({notify:async(b)=>{if(!r())return c("UNSUPPORTED","This host does not support extension notifications.");let p=b.title.trim();if(!p||p.length>Zb)return c("HOST_REJECTED",`Notification title must contain 1 to ${Zb} characters.`);let x={title:p};if(b.body!==void 0){let k=b.body.trim();if(!k||k.length>Qb)return c("HOST_REJECTED",`Notification body must contain 1 to ${Qb} characters.`);x.body=k}if(b.tag!==void 0){let k=b.tag.trim();if(!k||k.length>Fb)return c("HOST_REJECTED",`Notification tag must contain 1 to ${Fb} characters.`);x.tag=k}if(b.showWhenFocused!==void 0)x.showWhenFocused=b.showWhenFocused;let T=await o({channel:N,v:M,type:"notify",id:_(),payload:x});if(!kf(T))return c("HOST_REJECTED","Host did not return a notification result.");return T}});var Sf=/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;var jn=new Set(["prototype","constructor"]),$r=(o)=>o!==null&&o!==void 0&&Object(o)!==o&&String(o)===o,jb=(o)=>o===!0||o===!1,dn=(o)=>$r(o)||Number.isFinite(o)||jb(o);var xc=(o)=>$r(o)&&Sf.test(o)&&!jn.has(o);var Af=(o)=>{if(o===null||o===void 0||Array.isArray(o)||Object(o)!==o)return!1;let _=Object.getPrototypeOf(o);return _===null||_===Object.prototype},nc=(o)=>{if(!Af(o))return!1;let _=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,c])=>c.enumerable);if(_.length>32)return!1;if(!_.every(([c,r])=>("value"in r)&&xc(c)&&dn(r.value)))return!1;return new TextEncoder().encode(JSON.stringify(o)).byteLength<=65536},db=(o)=>{if(!Af(o))return!1;let _=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,c])=>c.enumerable);for(let[c,r]of _){if(!("value"in r))return!1;if(c==="options"){if(r.value!==void 0&&!nc(r.value))return!1}else if(c==="unset"){if(r.value!==void 0){if(!Array.isArray(r.value)||r.value.length>32)return!1;if(!r.value.every((b)=>$r(b)&&xc(b)))return!1}}else if(c==="replace"){if(r.value!==void 0&&!jb(r.value))return!1}else return!1}return!0},Bn=(o)=>Array.isArray(o)&&o.length<=32&&o.every((_)=>$r(_)&&xc(_)),Ir=(o)=>Boolean(o&&"kind"in o&&o.kind==="opencode-plugin-options"&&nc(o.options)&&Bn(o.secretsSet)&&(o.applied===void 0||jb(o.applied)));var hf={channel:N,v:M},af=(o)=>o.applied===void 0?{options:o.options,secretsSet:o.secretsSet}:{options:o.options,secretsSet:o.secretsSet,applied:o.applied},mn=(o)=>{if(Array.isArray(o))return!1;let _=Object.getPrototypeOf(o);return _===null||_===Object.prototype},qn=(o)=>Object(o)!==o&&String(o)===o,Uf=({send:o,nextId:_,refuse:c,hostSupportsOptions:r,emit:b})=>{let p=new Set,x=null;return{calls:{getOpenCodePluginOptions:async()=>{if(!r())return c("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");let k=await o({...hf,type:"opencode-plugin-options-get",id:_()});if(!Ir(k))return c("HOST_REJECTED","Host did not return OpenCode plugin options.");return af(k)},setOpenCodePluginOptions:async(k,n)=>{if(!r())return c("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");if(!nc(k))return c("HOST_REJECTED","Plugin options must be a bounded JSON object with safe keys.");let E={options:k};if(n!==void 0){if(n===null||Object(n)!==n||!mn(n))return c("HOST_REJECTED","Plugin options update settings must be a plain object.");let i=Object.entries(Object.getOwnPropertyDescriptors(n)).filter(([,h])=>h.enumerable);for(let[h,u]of i)if(!("value"in u)||h!=="unset"&&h!=="replace")return c("HOST_REJECTED","Plugin options update only supports unset and replace.");if(n.unset!==void 0)E.unset=n.unset;if(n.replace!==void 0)E.replace=n.replace}if(!db(E))return c("HOST_REJECTED","Plugin options update is invalid.");let A=await o({...hf,type:"opencode-plugin-options-set",id:_(),payload:E});if(!Ir(A))return c("HOST_REJECTED","Host did not return updated OpenCode plugin options.");return af(A)},onOpenCodePluginOptions:(k)=>{if(p.add(k),x)k(x);return()=>{p.delete(k)}}},push:({payload:k})=>{if(!nc(k.options)||!Array.isArray(k.secretsSet)||!k.secretsSet.every((E)=>qn(E)&&xc(E)))return;let n=k.applied===void 0?{options:k.options,secretsSet:k.secretsSet}:{options:k.options,secretsSet:k.secretsSet,applied:k.applied};x=n,b(p,n)},dispose:()=>{p.clear(),x=null}}};var Rf=(o,_)=>{let c=(b)=>{o.add(b);let p=_();if(p)b(p);return()=>{o.delete(b)}};return{onReady:c,onLocale:(b)=>{let p=null;return c((x)=>{if(x.locale===p)return;p=x.locale,b(x.locale)})}}};var Cf=/^[A-Za-z0-9_-]{1,80}$/;var Gf=["left","right","top","bottom"];var gf=(o,_=0,c={remaining:16000})=>{if(--c.remaining<0||_>=32)return!1;if(o===null)return!0;let r=Array.isArray(o)?o:Object(o)===o?Object.values(o):[];for(let b of r)if(!gf(b,_+1,c))return!1;return!0},Bb=(o)=>{if(o===null||o===!0||o===!1)return!0;if(Array.isArray(o))return Object.keys(o).every((_)=>/^(0|[1-9]\d*)$/.test(_)&&Number(_)<o.length)&&o.every(Bb);if(Object(o)===o){let _=Object.getPrototypeOf(o);return(_===null||_===Object.prototype)&&Object.values(o).every(Bb)}return String(o)===o||Number.isFinite(o)},mb=(o)=>{try{if(String(o.id)!==o.id||!Cf.test(o.id)||!Number.isFinite(o.anchor.x)||Math.abs(o.anchor.x)>1e5||!Number.isFinite(o.anchor.y)||Math.abs(o.anchor.y)>1e5||!Number.isFinite(o.anchor.width)||!Number.isFinite(o.anchor.height)||o.anchor.width<=0||o.anchor.height<=0||o.anchor.width>1e5||o.anchor.height>1e5||!Number.isInteger(o.width)||o.width<160||o.width>640||!Number.isInteger(o.height)||o.height<48||o.height>480||o.side!==void 0&&!Gf.includes(o.side)||o.focus!==void 0&&o.focus!==!0&&o.focus!==!1||!gf(o.data)||!Bb(o.data))return!1;return JSON.stringify(o.data).length<=16000}catch{return!1}},qb=(o)=>o?.surface==="block"&&o.block?.placement==="popover"?o.block.name:null,wf=(o,_)=>(c)=>{if(!("key"in c)||c.key!=="Escape")return;let r=o(),b=r?.surface==="popover"?r.popover?.id:qb(r);if(!b)return;c.preventDefault(),_(b)};var Nf=/^[0-9a-f]{7,64}$/i,Mf=(o)=>Nf.test(o),vb=255,$f=(o,_,c)=>({openSurface:(r,b)=>o({channel:N,v:M,type:"open-surface",id:_(),payload:b===void 0?{surfaceId:r}:{surfaceId:r,options:b}}),openCommit:(r)=>Mf(r)?o({channel:N,v:M,type:"open-commit",id:_(),payload:{sha:r}}):c("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:r})=>{let b=r.trim();if(!b||b.length>vb)return c(`Base must contain 1 to ${vb} characters.`);return o({channel:N,v:M,type:"open-walkthrough",id:_(),payload:{base:b}})}});var vn=(o)=>o<=31||o>=127&&o<=159||o===1564||o===8206||o===8207||o>=8234&&o<=8238||o>=8294&&o<=8297,If=(o)=>{if(o===void 0||String(o)!==o)return;let _="";for(let r=0;r<o.length;r+=1){let b=o.charCodeAt(r);_+=vn(b)?" ":o[r]}let c=_.replace(/\s+/g," ").trim().slice(0,200).trim();return c.length>0?c:void 0},Pf=(o)=>{if(!o.dirty)return{dirty:!1};let _=If(o.reason);return _?{dirty:!0,reason:_}:{dirty:!0}},uf=(o)=>{let _=null,c=null,r=(b)=>{if(!o.canPost()||!o.isSupported())return;if(c&&c.dirty===b.dirty&&c.reason===b.reason)return;c={dirty:b.dirty,reason:b.reason},o.post({...o.envelope,type:"page-dirty",payload:b})};return{report:(b)=>{if(!o.canPost()||!b||b.dirty!==!0&&b.dirty!==!1)return;let p=Pf(b);if(!o.hasReady()){_=p;return}r(p)},onReady:(b)=>{if(!b){_=null,c=null;return}if(_!==null){let p=_;_=null,r(p)}},dispose:()=>{_=null,c=null}}};var eb=2000;var tf=["file","directory","other","missing"],op=(o)=>Boolean(o&&"sessionId"in o),_p=(o)=>Boolean(o&&"sent"in o&&!("sessionId"in o));var Pr=500,ur=32000,Lf=16000,Vf=128,Wf=200,Xr=2000,Df=16000,Hf=80,zf=200,yf=16000;var Kf=2000;var cp=20000,tr=1024,Lr=2000000;var Vr=64000,Wr=8000,rp=4000;var bp=960000;var sf=999,Jf=1e4,yc=500,Dr=1024,pp=512,Hr=2048,Kc=32,fp=120000,Yf=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","TOO_MANY_NOTIFICATIONS","UNSUPPORTED"],Zf=["stopped","starting","ready","failed"],ln=new Set(Yf),Qf=(o)=>ln.has(o),Ff=(o)=>o&&Qf(o)?o:"HOST_REJECTED",Tc=(o)=>{if(o===void 0)return!1;if(o===null||o===!0||o===!1)return!0;if(String(o)===o)return!0;if(Number(o)===o)return Number.isFinite(o);if(Array.isArray(o))return o.every(Tc);if(Object(o)===o)return Object.values(o).every(Tc);return!1},jf=(o)=>Tc(o)&&JSON.stringify(o).length<=yf,Xf=(o)=>o?.trim().slice(0,zf)??"",K_=(o)=>{let _=o.id.trim().slice(0,Vf),c=o.title.trim().slice(0,Wf),r=o.url.trim().slice(0,Xr),b=o.text?.trim().slice(0,Df),p=o.author?.trim().slice(0,Hf),x=o.kind==="pull"?"pull":"issue",T={providerId:o.providerId.trim(),id:_,title:c||_,url:r,kind:x};if(b)T.text=b;if(p)T.author=p;if(x==="pull"){let k=Xf(o.branches?.head),n=Xf(o.branches?.base);if(k&&n)T.branches={head:k,base:n}}if(jf(o.data))T.data=o.data;return T},xp=(o)=>{let _=K_(o);if(o.projectId)_.projectId=o.projectId;if(o.navigation)_.navigation=o.navigation;if(o.worktree)_.worktree=o.worktree;return _},np=(o)=>{let _={text:o.text.trim().slice(0,Lf)};if(o.send)_.send=!0;return _},Tp=(o)=>{if(o===null||!Number.isFinite(o))return null;return Math.min(sf,Math.max(0,Math.round(o)))},Op=(o)=>{if(!Number.isFinite(o))return 0;return Math.min(Jf,Math.max(0,Math.ceil(o)))};var Oc=(o)=>o.length>0&&o.length<=tr&&!o.includes("\x00")&&!o.includes("\\");var sc=(o)=>{if(!o.startsWith("/")||o.includes("\x00")||o.includes("\\")||o.includes("://"))return!1;if(o.length>Kf)return!1;return!o.split("/").some((c)=>c==="."||c==="..")},en=new Set(Zf),kp=(o)=>Boolean(o&&"status"in o&&en.has(String(o.status))&&!("body"in o)),Ep=(o)=>Boolean(o&&"content"in o&&String(o.content)===o.content),Sp=(o)=>Boolean(o&&"written"in o&&o.written===!0),Ap=(o)=>Boolean(o&&"entries"in o&&Array.isArray(o.entries)),oT=new Set(tf),hp=(o)=>Boolean(o&&"kind"in o&&"size"in o&&oT.has(String(o.kind))&&Number.isFinite(o.size)),ap=(o)=>Boolean(o&&"text"in o&&String(o.text)===o.text&&!("status"in o)),_T=new Set(["workspace","shells","knowledge","workflow-runs","ready","directory","session","connection","settings","opencode-plugin-options","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),cT=(o)=>Object(o)===o?o:null,lb=(o)=>String(o)===o&&o.length>0,rT=(o)=>{if(!lb(o.id))return null;if(o.ok===!0){let _={channel:N,v:M,type:"result",id:o.id,ok:!0};if(Object(o.payload)===o.payload)_.payload=o.payload;return _}if(o.ok===!1&&lb(o.error))return{channel:N,v:M,type:"result",id:o.id,ok:!1,error:o.error,code:Ff(lb(o.code)?o.code:void 0)};return null},Up=(o)=>{let _=cT(o);if(!_||_.channel!==N||_.v!==M)return null;if(_.type==="result")return rT(_);if(!_T.has(String(_.type))||Object(_.payload)!==_.payload)return null;return _};var df=(o,_,c,r)=>{let b={channel:N,v:M},p=(T)=>T!==void 0&&(!T.trim()||T.length>1024),x=()=>c("UNSUPPORTED","This OpenChamber cannot target a session or remove a link.");return{sessionLink:(T)=>{if(p(T.sessionId))return c("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(T.sessionId!==void 0&&!r())return x();return o({...b,type:"session-link",id:_(),payload:{...K_(T),sessionId:T.sessionId}})},sessionUnlink:({url:T,sessionId:k})=>{if(p(k))return c("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(!r())return x();let n=T.trim().slice(0,Xr);if(!n)return c("BAD_PATH","A link URL is required.");return o({...b,type:"session-unlink",id:_(),payload:{url:n,sessionId:k}})}}};var ip=67108864,Bf=300000,zr=(o)=>Boolean(o&&"status"in o&&"body"in o&&Number.isInteger(o.status)),mf=(o)=>Boolean(o&&"status"in o&&"bytes"in o&&Number.isInteger(o.status)&&o.bytes instanceof Uint8Array),qf=(o,_,c,r,b)=>{async function p(x){if(!sc(x.path))return r();let T=x.responseType==="bytes",k=x.bytes!==void 0||T;if(k&&!b())return c("UNSUPPORTED","This OpenChamber cannot move bytes between a panel and its service.");if(x.bytes!==void 0){if(!(x.bytes instanceof Uint8Array)||x.body!==void 0||x.method==="GET")return c("HOST_REJECTED","Send bytes as a Uint8Array, without a body, on a method other than GET.");if(x.bytes.byteLength>ip)return c("FILE_TOO_LARGE",`Bytes are over ${ip}.`)}let n={channel:N,v:M,type:"service-request",id:_(),payload:x},E=await(k?o(n,Bf):o(n));if(T){if(mf(E))return E}else if(zr(E))return E;return c("HOST_REJECTED","Host service request result was empty.")}return p};var vf=(o)=>{if(!o||Object(o)!==o)return!1;let _=o;if(_.kind==="image"){let c=String(_.mime),r=String(_.dataUrl),b=_.background===null?null:String(_.background);return c===_.mime&&c.length>0&&r===_.dataUrl&&r.startsWith("data:")&&(b===null||b===_.background)}if(_.kind==="symbol"){let c=String(_.symbol),r=_.color===null?null:String(_.color);return c===_.symbol&&c.length>0&&(r===null||r===_.color)}return!1};var lf=(o,_,c,r)=>{let b={channel:N,v:M},p=async(x)=>{if(x.kind!=="projects")c(x.projectId);let T=await o({...b,type:"workspace-read",id:_(),payload:x});if(!T||!("kind"in T)||!("state"in T)||T.kind!==x.kind)return r("Host did not return workspace data.");return T};return{listProjects:async()=>{let x=await p({kind:"projects"});if(x.kind!=="projects")return r("Expected projects.");return x},getProjectIcon:async(x)=>{c(x);let T=await o({...b,type:"project-icon",id:_(),payload:{projectId:x}});if(!vf(T))return r("Host did not return a project icon.");return T},listWorktrees:async(x)=>{let T=await p({kind:"worktrees",projectId:x});if(T.kind!=="worktrees")return r("Expected worktrees.");return T},listSessions:async(x)=>{let T=await p({kind:"sessions",projectId:x});if(T.kind!=="sessions")return r("Expected sessions.");return T}}};var kc={channel:N,v:M},Rp=(o)=>Number.isSafeInteger(o)&&o>=0,ef=(o)=>Array.isArray(o.plans)&&Array.isArray(o.todos)&&Rp(o.plansTotal)&&Rp(o.todosTotal)&&(o.complete===!0||o.complete===!1)&&["ready","loading","error"].includes(o.state),ox=({send:o,post:_,nextId:c,isDisposed:r,emit:b})=>{let p=new Map;return{calls:{listKnowledge:async(T,k)=>{e(T,u_);let{plansOffset:n,todosOffset:E}=k??{};if([n,E].some((i)=>i!==void 0&&!Rp(i)))throw new U("HOST_REJECTED","Knowledge offsets must be non-negative safe integers.");let A=await o({...kc,type:"knowledge-list",id:c(),payload:{projectId:T,plansOffset:n,todosOffset:E}});if(!A||!("kind"in A)||A.kind!=="knowledge"||A.projectId!==T||!ef(A))throw new U("HOST_REJECTED","Host did not return project knowledge.");return A},onKnowledge:async(T,k)=>{e(T,u_);let n=c(),E=()=>{if(!p.delete(n)||r())return;_({...kc,type:"knowledge-unsubscribe",id:c(),payload:{subscriptionId:n}})};p.set(n,(A)=>{if(A?.kind==="knowledge"&&A.projectId===T&&ef(A))k(A)});try{await o({...kc,type:"knowledge-subscribe",id:c(),payload:{subscriptionId:n,projectId:T}})}catch(A){throw E(),A}return E},readKnowledgePlan:async(T,k)=>{e(T,u_),e(k,u_);let n=await o({...kc,type:"knowledge-read-plan",id:c(),payload:{projectId:T,planId:k}});if(!n||!("id"in n)||n.id!==k||!("title"in n)||String(n.title)!==n.title||!("body"in n)||String(n.body)!==n.body)throw new U("HOST_REJECTED","Host did not return a project plan.");return{id:n.id,title:n.title,body:n.body}},openKnowledgePlan:async(T,k)=>{e(T,u_),e(k,u_),await o({...kc,type:"knowledge-open-plan",id:c(),payload:{projectId:T,planId:k}})}},push:({payload:T})=>{let k=p.get(T.subscriptionId);if(k)b([k],T.snapshot)},dispose:()=>{for(let T of p.keys())_({...kc,type:"knowledge-unsubscribe",id:c(),payload:{subscriptionId:T}});p.clear()}}};var yr={channel:N,v:M},_x=(o,_)=>Boolean(o&&"kind"in o&&o.kind==="workflow-runs"&&o.sessionId===_&&Array.isArray(o.runs)&&Number.isSafeInteger(o.runsTotal)&&o.runsTotal>=0&&(o.complete===!0||o.complete===!1)&&["loading","ready","error","unavailable"].includes(o.state)),cx=({send:o,post:_,nextId:c,isDisposed:r,emit:b})=>{let p=new Map,x=(k)=>_({...yr,type:"workflow-runs-unsubscribe",id:c(),payload:{subscriptionId:k}});return{calls:{listWorkflowRuns:async(k,n)=>{e(k,zc);let{runsOffset:E}=n??{};if(E!==void 0&&(!Number.isSafeInteger(E)||E<0))throw new U("HOST_REJECTED","Workflow run offset must be a non-negative safe integer.");let A=await o({...yr,type:"workflow-runs-list",id:c(),payload:{sessionId:k,runsOffset:E}});if(!_x(A,k))throw new U("HOST_REJECTED","Host did not return workflow runs for that session.");return A},onWorkflowRuns:async(k,n)=>{e(k,zc);let E=c(),A=()=>{if(p.delete(E)&&!r())x(E)};p.set(E,{sessionId:k,listener:n});try{await o({...yr,type:"workflow-runs-subscribe",id:c(),payload:{subscriptionId:E,sessionId:k}})}catch(i){throw A(),i}return A},openWorkflowRun:async(k,n)=>{e(k,zc),e(n,zc),await o({...yr,type:"workflow-run-open",id:c(),payload:{sessionId:k,runId:n}})}},push:({payload:k})=>{let n=p.get(k.subscriptionId);if(!n||!_x(k.snapshot,n.sessionId))return;if(k.terminal===!0)p.delete(k.subscriptionId);b([n.listener],k.snapshot)},dispose:()=>{for(let k of p.keys())x(k);p.clear()}}};var rx=(o)=>{let _=ox(o),c=cx(o);return{calls:{..._.calls,...c.calls},push:(r)=>{if(r.type==="knowledge")_.push(r);else c.push(r)},dispose:()=>{_.dispose(),c.dispose()}}};var s_=100,bx=20,px=128,fx=1024;var bT=(o)=>o==="any"||o==="me"||o==="created",pT=(o)=>o==="all"||o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",Gp=(o,_,c)=>{let r=o.trim();if(!r||r.length>_)throw new U("HOST_REJECTED",`${c} must contain 1 to ${_} characters.`);return r},Cp=(o,_,c)=>o===void 0?void 0:Gp(o,_,c),fT=(o)=>{let _={},c=Cp(o.query,pp,"Query");if(c!==void 0)_.query=c;let r=Cp(o.cursor,Hr,"Cursor");if(r!==void 0)_.cursor=r;let b=Cp(o.state,Kc,"State filter");if(b!==void 0)_.state=b;if(o.people!==void 0){if(!bT(o.people))throw new U("HOST_REJECTED",`Unknown people filter: ${String(o.people)}`);_.people=o.people}if(o.priority!==void 0){if(!pT(o.priority))throw new U("HOST_REJECTED",`Unknown priority filter: ${String(o.priority)}`);_.priority=o.priority}if(o.containerId===null)_.containerId=null;else if(o.containerId!==void 0)_.containerId=Gp(o.containerId,Dr,"Container id");return _},xT=(o)=>o==="triage"||o==="backlog"||o==="todo"||o==="in-progress"||o==="done"||o==="canceled",nT=(o)=>o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",TT=(o)=>o==="project"||o==="board"||o==="sprint",ho=(o,_)=>String(o)===o&&o.length>=1&&o.length<=_,Jc=(o,_)=>String(o)===o&&o.length<=_,U_=(o,_)=>o===null||o===void 0||Jc(o,_),OT=(o)=>ho(o,2048)&&/^https?:\/\//i.test(o)&&URL.canParse(o),xx=(o)=>Object(o)===o&&!Array.isArray(o)&&U_(o.name,256)&&U_(o.avatarUrl,2048),kT=(o)=>Object(o)===o&&!Array.isArray(o)&&(o.id===null||ho(o.id,1024))&&Jc(o.name,256)&&(o.category===null||xT(o.category)),ET=(o)=>Object(o)===o&&!Array.isArray(o)&&ho(o.id,1024)&&ho(o.name,256)&&U_(o.color,32),ST=(o)=>Object(o)===o&&!Array.isArray(o)&&ho(o.id,1024)&&ho(o.label,px)&&Jc(o.value,fx),AT=(o)=>Object(o)===o&&!Array.isArray(o)&&Number.isInteger(o.total)&&o.total>=0&&Number.isInteger(o.done)&&o.done>=0&&(o.more===!0||o.more===!1),hT=(o)=>Object(o)===o&&!Array.isArray(o)&&ho(o.id,1024)&&U_(o.key,64)&&ho(o.name,256),aT=(o)=>Object(o)===o&&!Array.isArray(o)&&ho(o.id,1024)&&U_(o.key,64)&&ho(o.name,256)&&(o.kind===void 0||TT(o.kind))&&(o.parent===void 0||o.parent===null||hT(o.parent)),Kr=(o)=>Object(o)===o&&!Array.isArray(o)&&ho(o.provider,256)&&ho(o.id,1024)&&ho(o.identifier,128)&&Jc(o.title,4096)&&OT(o.url)&&(o.state===null||kT(o.state))&&(o.priority===void 0||o.priority===null||nT(o.priority))&&(o.labels===void 0||Array.isArray(o.labels)&&o.labels.length<=s_&&o.labels.every(ET))&&(o.fields===void 0||Array.isArray(o.fields)&&o.fields.length<=bx&&o.fields.every(ST))&&(o.assignee===void 0||o.assignee===null||xx(o.assignee))&&(o.container===void 0||o.container===null||aT(o.container))&&(o.progress===void 0||o.progress===null||AT(o.progress))&&U_(o.updatedAt,64)&&(o.parent===void 0||o.parent===null||Kr(o.parent)),UT=(o)=>Object(o)===o&&!Array.isArray(o)&&ho(o.id,1024)&&Jc(o.body,65536)&&U_(o.createdAt,64)&&(o.author===null||xx(o.author)),iT=(o)=>Kr(o)&&U_(o.description,262144)&&(o.comments===void 0||Array.isArray(o.comments)&&o.comments.length<=s_&&o.comments.every(UT))&&(o.children===void 0||Array.isArray(o.children)&&o.children.length<=s_&&o.children.every(Kr))&&(o.childrenMore===void 0||o.childrenMore===!0||o.childrenMore===!1),RT=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&Array.isArray(o.items)&&o.items.length<=s_&&o.items.every(Kr)&&U_(o.cursor,Hr)&&(o.hasMore===!0||o.hasMore===!1)},CT=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&(o.item===null||iT(o.item))},GT=(o)=>Object(o)===o&&!Array.isArray(o)&&ho(o.name,256)&&Array.isArray(o.stateFilters)&&o.stateFilters.length<=Kc&&o.stateFilters.every((_)=>ho(_,Kc))&&(o.people===!0||o.people===!1)&&(o.priority===!0||o.priority===!1),nx=(o,_)=>{if(!o||!("op"in o)||!("result"in o)||_!==void 0&&o.op!==_)return!1;if(o.op==="list")return RT(o.result);if(o.op==="get")return CT(o.result);if(o.op==="filters")return GT(o.result);return!1},gp=({envelope:o,nextId:_,send:c})=>{let r=async(b)=>{let p=await c({...o,type:"tracker",id:_(),payload:b});if(!nx(p,b.op))throw new U("HOST_REJECTED","Host did not return tracker data.");return p};return{list:async(b={})=>{let p=await r({op:"list",options:fT(b)});if(p.op!=="list")throw new U("HOST_REJECTED","Host did not return tracker items.");return p.result},get:async(b)=>{let p=await r({op:"get",id:Gp(b,Dr,"Item id")});if(p.op!=="get")throw new U("HOST_REJECTED","Host did not return the tracker item.");return p.result},filters:async()=>{let b=await r({op:"filters"});if(b.op!=="filters")throw new U("HOST_REJECTED","Host did not return tracker filters.");return b.result}}};var gT=(o)=>("key"in o)&&("metaKey"in o)&&("ctrlKey"in o),wT=(o)=>(o.metaKey||o.ctrlKey)&&!o.altKey&&!o.shiftKey&&o.key.toLowerCase()==="s",Tx=()=>Promise.reject(new U("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),sr=()=>Promise.reject(new U("BAD_PATH",`File path must be 1 to ${tr} characters without NUL or backslash.`)),Jr=(o)=>{if(o===void 0)return;if(Object(o)!==o||Array.isArray(o)||o.scope!==void 0&&o.scope!=="instance"&&o.scope!=="device")throw new U("HOST_REJECTED",'Storage scope must be "instance" or "device".');return o.scope==="device"?"device":void 0},I=(o)=>{return o.value+=1,`oc-${o.value}`},wp=(o={})=>{let _=o.target??("window"in globalThis?window:null);if(!_)throw new U("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let c=o.acceptSource??((f)=>f===_.parent),r=o.requestTimeoutMs??cp,b=o.trackerTimeoutMs??fp,p=new Set,x=new Set,T=new Set,k=new Set,n=new Set,E=new Set,A=new Set,i=new Set,h=new Set,u=new Set,$=new Set,t=new Set,J=[],B=null,z=null,H=new Set,F=new Set,Xo=null,Co=null,Ao=!1,oo=new Map,Go=new Map,D=new Map,y=!1,C={value:0},R=null,Vo=null,I_=!1,P_=!1,fc=null,Hc=(f)=>{if(!f)return null;return{sessionId:f.id,phase:f.busy?"started":"completed"}},go=(f)=>{_.parent.postMessage(f,"*")},D0=()=>{if(y||_.parent===_||t.size===0||R?.features?.lateGenerateResults!==!0)return;go({channel:N,v:M,type:"generate-late-listen"})},m=(f,O)=>{for(let G of f)try{G(O)}catch(w){console.error(w)}},H0=(f)=>{if(!(f instanceof MessageEvent))return;if(!c(f.source))return;let O=Up(f.data);if(!O)return;if(O.type==="workspace"){let w=Go.get(O.payload.subscriptionId);if(w)m([w],O.payload.snapshot);return}if(O.type==="shells"){let w=D.get(O.payload.subscriptionId);if(w)m([w],O.payload.snapshot);return}if(O.type==="knowledge"||O.type==="workflow-runs")return Db.push(O);if(O.type==="opencode-plugin-options")return Hb.push(O);if(O.type==="microphone-audio"||O.type==="microphone-ended"){Vb.handleMessage(O);return}if(O.type==="ready"){if(R=O.payload,Vo=Hc(O.payload.session),Lb.onReady(O.payload.features?.pageDirtyGuard===!0),m(p,O.payload),m(x,O.payload.directory),m(T,O.payload.session),Vo)m(k,Vo);if(m(n,O.payload.connection),m(E,O.payload.settings),m(A,O.payload.item),O.payload.block)m(i,O.payload.block);D0();return}if(O.type==="service-event"){m(h,O.payload);return}if(O.type==="generate-late"){if(t.size===0)J.push(O.payload);else m(t,O.payload);return}if(O.type==="directory"){if(R)R={...R,directory:O.payload.directory};m(x,O.payload.directory);return}if(O.type==="session"){if(R)R={...R,session:O.payload.session};if(!O.payload.session)Vo=null;else if(Vo?.sessionId!==O.payload.session.id)Vo=Hc(O.payload.session);m(T,O.payload.session);return}if(O.type==="session-lifecycle"){Vo=O.payload,m(k,O.payload);return}if(O.type==="connection"){if(R)R={...R,connection:O.payload.connection};m(n,O.payload.connection);return}if(O.type==="settings"){if(R)R={...R,settings:O.payload.settings};m(E,O.payload.settings);return}if(O.type==="item"){if(R)R={...R,item:O.payload.item};m(A,O.payload.item);let w=f.ports[0];w?.postMessage(null),w?.close();return}if(O.type==="status-control-event"){m(u,O.payload);return}if(O.type==="popover-closed"){m($,O.payload);return}if(O.type==="action"){let w=(q)=>{if(!y)go({channel:N,v:M,type:"action-result",id:O.id,payload:q})},l=z;if(!l){w({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>l(O.payload)).then(()=>w({ok:!0}),(q)=>{let fo=(q instanceof Error?q.message:String(q)).trim();w({ok:!1,error:(fo||"Action failed.").slice(0,yc)})});return}if(O.type==="file-open"){let w=O.payload;if(Co&&pf(Co,w))return;Co=w,m(H,O.payload);return}if(O.type==="file-saved"){m(F,O.payload.version);return}if(O.type==="file-snapshot"){let w=(fo)=>{if(!y)go({channel:N,v:M,type:"file-snapshot-result",id:O.id,payload:fo})},l=(fo)=>w({error:(fo.trim()||"Could not read the edited file.").slice(0,yc)}),q=Xo;if(!q){l("This extension does not edit files.");return}Promise.resolve().then(()=>q(O.payload.purpose)).then((fo)=>{if(Jb(fo)>Nr){l(`The file is over ${Nr} ${"bytes"in fo?"bytes":"characters"}.`);return}if(fo.version.length>Mr){l(`The snapshot version is over ${Mr} characters.`);return}w({snapshot:"bytes"in fo?{bytes:fo.bytes,version:fo.version}:{content:fo.content,version:fo.version}})},(fo)=>l(fo instanceof Error?fo.message:String(fo)));return}if(O.type==="resolve"){let w=(q)=>{go({channel:N,v:M,type:"resolve-result",id:O.id,payload:q})},l=B;if(!l){w({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>l(O.payload)).then((q)=>w({item:q?K_(q):null}),(q)=>{let fo=(q instanceof Error?q.message:String(q)).trim();w({error:(fo||"Command failed.").slice(0,yc)})});return}let G=oo.get(O.id);if(!G)return;if(clearTimeout(G.timer),oo.delete(O.id),O.ok){G.resolve(O.payload);return}G.reject(new U(O.code,O.error))},bo=(f,O=r)=>{if(y||_.parent===_)return Promise.reject(new U("HOST_UNAVAILABLE","No host frame. This page is not in an iframe."));return new Promise((G,w)=>{let l=setTimeout(()=>{oo.delete(f.id),w(new U("HOST_TIMEOUT","Host did not answer in time."))},O);oo.set(f.id,{resolve:G,reject:w,timer:l}),go(f)})},po=(f)=>bo(f).then(()=>{return}),v={channel:N,v:M},Ur=(f)=>{if(!y&&_.parent!==_)go(f)},Lb=uf({envelope:v,canPost:()=>!y&&_.parent!==_,hasReady:()=>R!==null,isSupported:()=>R?.features?.pageDirtyGuard===!0,post:Ur}),z0=()=>Ur({...v,type:"file-save"}),Vb=m0({isEnabled:()=>R?.features?.microphone===!0,envelope:v,nextId:()=>I(C),send:bo,postClose:()=>{if(!y&&_.parent!==_)go({...v,type:"microphone-close",id:I(C)})}}),y0=(f)=>{if(!gT(f)||!wT(f))return;f.preventDefault(),z0()},K0=wf(()=>R,(f)=>{Z0(f,"escape").catch(()=>{return})}),ir=()=>{let f=R?.surface==="popover"?R.popover:void 0;if(!f)return;let O=I_||P_;if(fc===O)return;fc=O,Q0(f.id,O).catch(()=>{return})},Rr=()=>{if(R?.surface!=="popover"||I_)return;I_=!0,ir()},s0=(f)=>{if(R?.surface!=="popover"||f.relatedTarget!==null||!I_)return;I_=!1,ir()},J0=()=>{if(R?.surface!=="popover"||P_)return;P_=!0,ir()},Y0=()=>{if(R?.surface!=="popover"||!P_)return;P_=!1,ir()},Wb=async(f,O)=>{if(f.kind!=="projects")e(f.projectId);let G=I(C);Go.set(G,O);try{await po({...v,type:"workspace-subscribe",id:I(C),payload:{subscriptionId:G,query:f}})}catch(w){if(Go.delete(G),!y)go({...v,type:"workspace-unsubscribe",id:I(C),payload:{subscriptionId:G}});throw w}return()=>{if(!Go.delete(G)||y)return;go({...v,type:"workspace-unsubscribe",id:I(C),payload:{subscriptionId:G}})}},tn=async(f,O)=>{if(f.kind==="session")e(f.sessionId);if(f.kind==="project")e(f.projectId);let G=I(C);D.set(G,O);try{await po({...v,type:"shells-subscribe",id:I(C),payload:{subscriptionId:G,scope:f}})}catch(w){if(D.delete(G),!y)go({...v,type:"shells-unsubscribe",id:I(C),payload:{subscriptionId:G}});throw w}return()=>{if(!D.delete(G)||y)return;go({...v,type:"shells-unsubscribe",id:I(C),payload:{subscriptionId:G}})}},Cr=async(f)=>{if("key"in f&&(f.key.length===0||f.key.length>yb))throw new U("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(f.op==="set"&&!Tc(f.value))throw new U("HOST_REJECTED","Storage values must be JSON.");if(f.op==="set"&&new TextEncoder().encode(JSON.stringify(f.value)).length>Kb)throw new U("HOST_REJECTED","Storage value exceeds 64 KiB.");if(f.scope==="device"&&R?.features?.deviceStorage!==!0)throw new U("UNSUPPORTED","This host does not support device storage.");let O=await bo({...v,type:"storage",id:I(C),payload:f});if(!O||!("storage"in O)||O.op!==f.op)throw new U("HOST_REJECTED","Host did not return storage data.");return O},Z0=(f,O)=>R?.features?.popovers!==!0&&!(R?.surface==="popover"&&R.popover?.id===f)&&qb(R)!==f?Promise.reject(new U("UNSUPPORTED","This host does not support popovers.")):po({...v,type:"popover-close",id:I(C),payload:O?{id:f,reason:O}:{id:f}}),Q0=(f,O)=>R?.features?.popovers!==!0&&!(R?.surface==="popover"&&R.popover?.id===f)?Promise.reject(new U("UNSUPPORTED","This host does not support popovers.")):po({...v,type:"popover-anchor",id:I(C),payload:{id:f,active:O}}),Db=rx({send:bo,post:go,emit:m,nextId:()=>I(C),isDisposed:()=>y}),Hb=Uf({send:bo,emit:m,nextId:()=>I(C),refuse:(f,O)=>Promise.reject(new U(f,O)),hostSupportsOptions:()=>R?.features?.opencodePluginOptions===!0});return _.addEventListener("message",H0),go({...v,type:"hello"}),_.addEventListener("keydown",K0,!0),_.addEventListener("pointerover",Rr),_.addEventListener("pointermove",Rr),_.addEventListener("pointerout",s0),_.addEventListener("focus",J0),_.addEventListener("blur",Y0),{onAction:(f)=>{return z=f,()=>{if(z===f)z=null}},...lf(bo,()=>I(C),e,(f)=>Promise.reject(new U("HOST_REJECTED",f))),onProjects:(f)=>Wb({kind:"projects"},(O)=>{if(O.kind==="projects")f(O)}),onWorktrees:(f,O)=>Wb({kind:"worktrees",projectId:f},(G)=>{if(G.kind==="worktrees")O(G)}),onSessions:(f,O)=>Wb({kind:"sessions",projectId:f},(G)=>{if(G.kind==="sessions")O(G)}),onRunningShells:(f,O)=>tn(f,O),...Db.calls,readShellOutput:async(f,O)=>{e(f,Gr);let G=O?.cursor;if(G!==void 0&&(!Number.isInteger(G)||G<0))throw new U("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let w=O?.tailBytes;if(w!==void 0&&(!Number.isInteger(w)||w<1||w>gr))throw new U("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${gr}.`);let q=await bo({...v,type:"shell-output",id:I(C),payload:{shellId:f,cursor:G,tailBytes:w}});if(!q||typeof q.output!=="string"||!Number.isFinite(q.cursor))throw new U("HOST_REJECTED","Host did not return shell output.");return q},stopShell:async(f)=>{if(e(f,Gr),(await bo({...v,type:"shell-stop",id:I(C),payload:{shellId:f}}))?.stopped!==!0)throw new U("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(f,O)=>{e(f),await po({...v,type:"open-session",id:I(C),payload:{sessionId:f,messageId:O?.messageId}})},storage:{get:async(f,O)=>{let G=Jr(O),w={op:"get",key:f};if(G)w.scope=G;let l=await Cr(w);return l.op==="get"&&l.found?l.value:void 0},set:async(f,O,G)=>{let w=Jr(G),l={op:"set",key:f,value:O};if(w)l.scope=w;await Cr(l)},delete:async(f,O)=>{let G=Jr(O),w={op:"delete",key:f};if(G)w.scope=G;await Cr(w)},keys:async(f)=>{let O=Jr(f),G={op:"keys"};if(O)G.scope=O;let w=await Cr(G);if(w.op!=="keys")throw new U("HOST_REJECTED","Expected storage keys.");return w.keys}},...Rf(p,()=>R),onDirectory:(f)=>{if(x.add(f),R)f(R.directory);return()=>{x.delete(f)}},onSession:(f)=>{if(T.add(f),R)f(R.session);return()=>{T.delete(f)}},onSessionLifecycle:(f)=>{if(k.add(f),Vo)f(Vo);return()=>{k.delete(f)}},onConnection:(f)=>{if(n.add(f),R)f(R.connection);return()=>{n.delete(f)}},onSettings:(f)=>{if(E.add(f),R)f(R.settings);return()=>{E.delete(f)}},onItem:(f)=>{if(A.add(f),R)f(R.item);return()=>{A.delete(f)}},onBlock:(f)=>{if(i.add(f),R?.block)f(R.block);return()=>{i.delete(f)}},onServiceEvent:(f)=>{return h.add(f),()=>{h.delete(f)}},onStatusControl:(f)=>{return u.add(f),()=>{u.delete(f)}},onPopoverClosed:(f)=>{return $.add(f),()=>{$.delete(f)}},setStatusControls:(f)=>{if(R?.features?.statusControls!==!0)return Promise.reject(new U("UNSUPPORTED","This host does not support status controls."));if(!of(f))return Promise.reject(new U("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options."));return po({...v,type:"status-controls",id:I(C),payload:{controls:f}})},openPopover:(f)=>{if(R?.features?.popovers!==!0)return Promise.reject(new U("UNSUPPORTED","This host does not support popovers."));if(!mb(f))return Promise.reject(new U("HOST_REJECTED","Popover requests need bounded geometry and JSON data."));return po({...v,type:"popover-open",id:I(C),payload:f})},closePopover:Z0,setPopoverAnchorActive:Q0,onResolve:(f)=>{return B=f,()=>{if(B===f)B=null}},toast:(f)=>{let O=f.message.trim();if(!O||O.length>Pr)return Promise.reject(new U("HOST_REJECTED",`Toast message must contain 1 to ${Pr} characters.`));if(f.copy&&f.copy!==!0&&(!f.copy.text.length||f.copy.text.length>ur))return Promise.reject(new U("HOST_REJECTED",`Toast copy text must contain 1 to ${ur} characters.`));return po({channel:N,v:M,type:"toast",id:I(C),payload:{...f,message:O}})},openUrl:(f)=>po({channel:N,v:M,type:"open-url",id:I(C),payload:{url:f}}),...$f(po,()=>I(C),(f)=>Promise.reject(new U("HOST_REJECTED",f))),answerBlock:(f)=>po({channel:N,v:M,type:"block-answer",id:I(C),payload:{text:f.trim().slice(0,eb)}}),writeClipboard:(f)=>po({channel:N,v:M,type:"clipboard-write",id:I(C),payload:{text:f}}),compose:(f)=>po({channel:N,v:M,type:"compose",id:I(C),payload:f}),attach:(f)=>po({channel:N,v:M,type:"attach",id:I(C),payload:K_(f)}),startSession:async(f)=>{if(f.projectId!==void 0)e(f.projectId);let O=f.worktree;if(O&&O!==!0)if(O.kind==="existing")e(O.directory);else{if(O.name!==void 0)e(O.name,200);if(O.baseBranch!==void 0)e(O.baseBranch,200)}let G=await bo({channel:N,v:M,type:"start-session",id:I(C),payload:xp(f)},o.requestTimeoutMs??180000);if(!op(G))throw new U("HOST_REJECTED","Host did not return a session.");return G},prompt:(f)=>bo({channel:N,v:M,type:"prompt",id:I(C),payload:np(f)}).then((O)=>{if(!_p(O))throw new U("HOST_REJECTED","Host did not return a prompt result.");return O}),...df(po,()=>I(C),(f,O)=>Promise.reject(new U(f,O)),()=>R?.features?.sessionLinks===!0),...Of(bo,()=>I(C),(f,O)=>Promise.reject(new U(f,O)),()=>R?.features?.modelPicker===!0),...Ef(bo,()=>I(C),(f,O)=>Promise.reject(new U(f,O)),()=>R?.features?.notify===!0),...cf(po,()=>I(C),(f,O)=>Promise.reject(new U(f,O)),()=>R?.features?.statusSummary===!0?R.statusScope:void 0),...Hb.calls,close:()=>po({channel:N,v:M,type:"close",id:I(C)}),oauthStart:()=>po({channel:N,v:M,type:"oauth-start",id:I(C)}),oauthDisconnect:()=>po({channel:N,v:M,type:"oauth-disconnect",id:I(C)}),request:(f)=>(sc(f.path)?bo({channel:N,v:M,type:"request",id:I(C),payload:f}):Tx()).then((O)=>{if(!zr(O))throw new U("HOST_REJECTED","Host request result was empty.");return O}),serviceRequest:qf(bo,()=>I(C),(f,O)=>Promise.reject(new U(f,O)),Tx,()=>R?.features?.serviceBytes===!0),serviceStatus:()=>bo({channel:N,v:M,type:"service-status",id:I(C)}).then((f)=>{if(!kp(f))throw new U("HOST_REJECTED","Host did not return service status.");return f}),tracker:gp({envelope:v,nextId:()=>I(C),send:(f)=>bo(f,b)}),readFile:(f)=>(Oc(f)?bo({channel:N,v:M,type:"file-read",id:I(C),payload:{path:f}}):sr()).then((O)=>{if(!Ep(O))throw new U("HOST_REJECTED","Host did not return file content.");return O}),writeFile:(f,O)=>{if(!Oc(f))return sr();if(O.length>Lr)return Promise.reject(new U("FILE_TOO_LARGE",`Content is over ${Lr} characters.`));return bo({channel:N,v:M,type:"file-write",id:I(C),payload:{path:f,content:O}}).then((G)=>{if(!Sp(G))throw new U("HOST_REJECTED","Host did not confirm the write.");return G})},listDir:(f)=>(Oc(f)?bo({channel:N,v:M,type:"file-list",id:I(C),payload:{path:f}}):sr()).then((O)=>{if(!Ap(O))throw new U("HOST_REJECTED","Host did not return directory entries.");return O}),stat:(f)=>(Oc(f)?bo({channel:N,v:M,type:"file-stat",id:I(C),payload:{path:f}}):sr()).then((O)=>{if(!hp(O))throw new U("HOST_REJECTED","Host did not return file status.");return O}),generate:(f)=>{let O=f.prompt.trim(),G=f.system?.trim();if(O.length===0||O.length>Vr)return Promise.reject(new U("HOST_REJECTED",`Prompt must be 1 to ${Vr} characters.`));if(G!==void 0&&(G.length===0||G.length>Wr))return Promise.reject(new U("HOST_REJECTED",`System prompt must be 1 to ${Wr} characters.`));let w=f.maxOutputTokens===void 0?void 0:Math.min(rp,Math.max(1,Math.floor(f.maxOutputTokens)));if(w!==void 0&&!Number.isFinite(w))return Promise.reject(new U("HOST_REJECTED","maxOutputTokens must be a number."));let l={prompt:O};if(G!==void 0)l.system=G;if(w!==void 0)l.maxOutputTokens=w;return bo({channel:N,v:M,type:"generate",id:I(C),payload:l},o.requestTimeoutMs??bp).then((q)=>{if(!ap(q))throw new U("HOST_REJECTED","Host did not return generated text.");return q})},onLateGenerateResult:(f)=>{t.add(f);for(let O of J.splice(0))m([f],O);return D0(),()=>{t.delete(f)}},openMicrophone:Vb.open,setBadge:(f)=>po({channel:N,v:M,type:"badge",id:I(C),payload:{count:Tp(f)}}),setHeight:(f)=>po({channel:N,v:M,type:"resize",id:I(C),payload:{height:Op(f)}}),onFileOpen:(f)=>{if(H.add(f),!Ao)Ao=!0,_.addEventListener("keydown",y0,!0);if(Co)f(Co);return()=>{H.delete(f)}},onFileSnapshot:(f)=>{return Xo=f,()=>{if(Xo===f)Xo=null}},onFileSaved:(f)=>{return F.add(f),()=>{F.delete(f)}},reportFileChange:(f)=>Ur({...v,type:"file-change",payload:{dirty:f.dirty,edited:f.edited}}),requestFileSave:z0,reportFileUnsupported:()=>Ur({...v,type:"file-unsupported"}),reportPageDirty:Lb.report,dispose:()=>{Lb.dispose();for(let f of Go.keys())go({...v,type:"workspace-unsubscribe",id:I(C),payload:{subscriptionId:f}});Go.clear();for(let f of D.keys())go({...v,type:"shells-unsubscribe",id:I(C),payload:{subscriptionId:f}});if(D.clear(),Db.dispose(),Hb.dispose(),Vb.release(),y=!0,B=null,z=null,Xo=null,H.clear(),F.clear(),Ao)_.removeEventListener("keydown",y0,!0);_.removeEventListener("message",H0),_.removeEventListener("keydown",K0,!0),_.removeEventListener("pointerover",Rr),_.removeEventListener("pointermove",Rr),_.removeEventListener("pointerout",s0),_.removeEventListener("focus",J0),_.removeEventListener("blur",Y0);for(let f of oo.values())clearTimeout(f.timer),f.reject(new U("HOST_UNAVAILABLE","Host client was disposed."));oo.clear(),p.clear(),x.clear(),T.clear(),k.clear(),n.clear(),E.clear(),A.clear(),i.clear(),h.clear(),u.clear(),$.clear(),t.clear(),J.length=0}}};var Ox=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var nE=new Set(Ox);var kx=["none","agent","user"];var EE=new Set(kx);var NT=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],MT=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],Ex=(o,_)=>{_.style.colorScheme=o.mode;for(let[c,r]of NT)_.style.setProperty(c,o.tokens[r]);for(let[c,r,b]of MT){let p=o.tokens[b]??"";_.style.setProperty(c,p),_.style.setProperty(r,p)}_.style.setProperty("font-family",o.tokens.font),_.style.setProperty("font-size",o.tokens.fontSize??"0.875rem"),_.style.setProperty("line-height","1.45"),_.style.setProperty("color",o.tokens.foreground)},Np=(o,_)=>{if(Ex(o.theme,_),_.dataset)_.dataset.ocSurface=o.surface,_.dataset.ocTheme=o.theme.mode};var $T={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg",primary:"primary","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},xo=(o,_)=>`var(--${o}, var(--oc-${$T[o]}, ${_}))`,J_=xo("surface-background","transparent"),Yc=xo("surface-elevated","transparent"),up=xo("surface-elevated-foreground","inherit"),V=xo("surface-foreground","inherit"),d=xo("surface-muted-foreground","gray"),Yr=xo("interactive-border","currentColor"),Sx=xo("interactive-hover","transparent"),Mp=xo("interactive-selection","transparent"),$p=xo("interactive-selection-foreground","inherit"),Qr=xo("primary","currentColor"),Ax=xo("primary-text","inherit"),Zc=xo("error-text","inherit"),IT=xo("font-sans","inherit"),Ip=xo("font-mono","monospace"),jc=xo("radius","9px"),i_=`calc(${jc} - 2px)`,hx=`calc(${jc} - 4px)`,ax=(o)=>`calc(${jc} * ${o} / 9)`,Fc=(o,_,c="transparent")=>`color-mix(in srgb, ${o} ${_}, ${c})`,K=(o,_,c)=>Fc(o,`${_}%`,c),Qc="var(--oc-sdk-ink)",Sc=xo("status-error","red"),Pp=(o,_="0.5px")=>`box-shadow: inset 0 0 0 ${_} ${o};`,Ux=`outline: 1.5px solid ${K(V,60)}; outline-offset: -1.5px;`,Ec="border-color: transparent; box-shadow: none;",ix=(o)=>`color(from ${Sc} xyz-d65 calc(clamp(0, (${o}) * 99999, 1) * 0.9505) clamp(0, (${o}) * 99999, 1) calc(clamp(0, (${o}) * 99999, 1) * 1.089))`,PT=`
:where(:root) { accent-color: ${V}; caret-color: ${Qr}; }
:root {
  --oc-sdk-ink: ${J_};
  --oc-sdk-danger-ink: ${J_};
  --oc-sdk-danger-away: ${Sc};
  --oc-sdk-edge: ${K(V,8)};
  --oc-sdk-field-bg: ${Yc};
  --oc-sdk-raised-bg: ${J_};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.07);
  --oc-sdk-trigger: 6%;
  --oc-sdk-trigger-hover: 9%;
  --oc-sdk-trigger-open: 11%;
  --oc-sdk-float-surface: ${J_};
  --oc-sdk-float-fg: ${V};
  --oc-sdk-float-muted: ${K(V,25,d)};
  --oc-sdk-float-opacity: 86%;
  --oc-sdk-float-filter: blur(22px) brightness(1.15) saturate(1.2);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.09);
  --oc-sdk-float: 0 2px 6px -2px rgb(0 0 0 / 0.07), 0 16px 36px -10px rgb(0 0 0 / 0.16);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${K(V,8)};
  --oc-sdk-field-bg: ${K(J_,50,Yc)};
  --oc-sdk-raised-bg: ${Yc};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.2);
  --oc-sdk-trigger: 7%;
  --oc-sdk-trigger-hover: 10%;
  --oc-sdk-trigger-open: 12%;
  --oc-sdk-float-surface: ${Yc};
  --oc-sdk-float-fg: ${up};
  --oc-sdk-float-muted: ${K(up,25,d)};
  --oc-sdk-float-opacity: 78%;
  --oc-sdk-float-filter: blur(26px) brightness(0.56) saturate(1.65);
  --oc-sdk-float-edge: rgb(255 255 255 / 0.07);
  --oc-sdk-float: 0 2px 6px 0 rgb(0 0 0 / 0.18), 0 18px 44px -10px rgb(0 0 0 / 0.5);
}
@supports (color: rgb(from red r g b / 1)) {
  :root { --oc-sdk-ink: rgb(from ${J_} r g b / 1); --oc-sdk-float-surface: rgb(from ${J_} r g b / 1); }
  :root[data-oc-theme="dark"] { --oc-sdk-float-surface: rgb(from ${Yc} r g b / 1); }
}
@supports (color: color(from red xyz-d65 calc(x * 1) y z)) {
  :root { --oc-sdk-danger-ink: ${ix("0.179 - y")}; --oc-sdk-danger-away: ${ix("y - 0.179")}; }
}`,Zr=(o)=>{let _=xo(`status-${o}`,"currentColor");return`
.oc-sdk[data-tone="${o}"], .oc-sdk [data-tone="${o}"] { --oc-sdk-tone: ${_}; --oc-sdk-tone-text: ${xo(`${o}-text`,"inherit")}; }`},a=(o)=>`calc(${o}rem / 14)`,uT=`
.oc-sdk { box-sizing: border-box; font-size: 0.875rem; line-height: 1.45; }
.oc-sdk *, .oc-sdk *::before, .oc-sdk *::after { box-sizing: border-box; }
.oc-sdk [hidden] { display: none; }
/* :where() keeps the reset at zero specificity so every primitive class below overrides it. */
:where(.oc-sdk) :where(button, input, textarea), :where(button.oc-sdk, input.oc-sdk, textarea.oc-sdk) { font: inherit; color: inherit; margin: 0; }
:where(.oc-sdk) :where(button), :where(button.oc-sdk) { cursor: pointer; background: none; border: 0; padding: 0; }
.oc-sdk button:disabled, button.oc-sdk:disabled, .oc-sdk[aria-disabled="true"], .oc-sdk [aria-disabled="true"] { opacity: .5; pointer-events: none; }

.oc-sdk-btn { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: ${a(8)}; height: ${a(32)}; padding: 0 ${a(12)}; border: 1px solid transparent; font-size: 0.875rem; font-weight: 500; line-height: 1; white-space: nowrap; }
.oc-sdk-btn[data-size="sm"] { gap: ${a(6)}; height: ${a(28)}; padding: 0 ${a(10)}; font-size: 0.8125rem; }
.oc-sdk-btn[data-size="xs"] { gap: ${a(4)}; height: ${a(24)}; padding: 0 ${a(8)}; font-size: 0.75rem; }
.oc-sdk-btn[data-loading="true"] { opacity: .5; pointer-events: none; }
.oc-sdk-btn .oc-sdk-spinner-ring { width: ${a(14)}; height: ${a(14)}; }
.oc-sdk-btn-state { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
.oc-sdk-btn[data-feedback] > .oc-sdk-btn-label { opacity: 0; }
.oc-sdk-announcer { position: fixed; inset: 0 auto auto 0; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.oc-sdk-field { display: flex; flex-direction: column; gap: ${a(4)}; min-width: 0; }
.oc-sdk-field-label { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-field-note { font-size: 0.75rem; }
.oc-sdk-input { display: block; width: 100%; min-width: 0; height: ${a(32)}; padding: 0 ${a(10)}; border: 0; font-size: 0.875rem; line-height: 1.45; appearance: none; }
textarea.oc-sdk-input { height: auto; padding: ${a(8)} ${a(10)}; resize: vertical; }

.oc-sdk-search { position: relative; min-width: 0; }
.oc-sdk-search .oc-sdk-input { padding-inline: ${a(34)}; }
.oc-sdk-search-icon { position: absolute; inset-inline-start: ${a(11)}; top: 50%; transform: translateY(-50%); pointer-events: none; }
.oc-sdk-search-clear { position: absolute; inset-inline-end: ${a(4)}; top: 50%; transform: translateY(-50%); display: none; align-items: center; justify-content: center; width: ${a(24)}; height: ${a(24)}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-clear { display: inline-flex; }

.oc-sdk-select { position: relative; display: flex; flex-direction: column; gap: ${a(4)}; min-width: 0; }
.oc-sdk-trigger { display: inline-flex; align-items: center; gap: ${a(6)}; align-self: flex-start; width: auto; max-width: 100%; min-width: 0; height: ${a(28)}; padding: 0 ${a(10)}; border: 1px solid transparent; font-size: 0.8125rem; text-align: start; }
.oc-sdk-trigger-value { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-trigger-chevron { flex: 0 0 auto; }
.oc-sdk-popup { position: fixed; z-index: 50; display: flex; flex-direction: column; min-width: ${a(160)}; max-width: calc(100vw - ${a(16)}); max-height: min(${a(320)}, calc(100vh - ${a(16)})); overflow: auto; padding: ${a(4)}; border: 1px solid transparent; }
.oc-sdk-popup-search { flex: 0 0 auto; padding: ${a(2)} ${a(2)} ${a(4)}; }
.oc-sdk-popup-search .oc-sdk-input { height: ${a(28)}; font-size: 0.8125rem; }
.oc-sdk-option { display: flex; align-items: center; gap: ${a(8)}; width: 100%; min-height: ${a(28)}; padding: ${a(4)} ${a(8)}; font-size: 0.8125rem; text-align: start; }
.oc-sdk-option-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-option-hint { flex: 0 0 auto; font-size: 0.75rem; }
.oc-sdk-option-check { flex: 0 0 auto; display: inline-flex; width: ${a(14)}; visibility: hidden; }
.oc-sdk-option[aria-selected="true"] > .oc-sdk-option-check { visibility: visible; }
.oc-sdk-popup-empty { padding: ${a(8)}; font-size: 0.8125rem; }

.oc-sdk-check { display: inline-flex; align-items: flex-start; gap: ${a(8)}; width: 100%; text-align: start; }
.oc-sdk-check-box { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: ${a(14)}; height: ${a(14)}; margin-top: ${a(3)}; border: 1px solid transparent; }
.oc-sdk-check-box > svg { display: none; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box > svg { display: block; }
.oc-sdk-check-thumb { flex: 0 0 auto; position: relative; width: ${a(28)}; height: ${a(16)}; margin-top: ${a(2)}; --oc-sdk-thumb-travel: ${a(12)}; }
.oc-sdk-check-thumb:dir(rtl) { --oc-sdk-thumb-travel: ${a(-12)}; }
.oc-sdk-check-thumb::after { content: ""; position: absolute; top: ${a(2)}; inset-inline-start: ${a(2)}; width: ${a(12)}; height: ${a(12)}; }
.oc-sdk-check-text { display: flex; flex-direction: column; min-width: 0; }
.oc-sdk-check-label { font-size: 0.875rem; }
.oc-sdk-check-desc { font-size: 0.75rem; }

.oc-sdk-tabs { position: relative; display: inline-flex; gap: ${a(2)}; padding: ${a(2)}; max-width: 100%; overflow: auto; }
.oc-sdk-tab { display: inline-flex; align-items: center; gap: ${a(6)}; height: ${a(28)}; padding: 0 ${a(10)}; border: 1px solid transparent; font-size: 0.8125rem; font-weight: 500; white-space: nowrap; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tab { position: relative; height: ${a(24)}; }
.oc-sdk-tabs-indicator { position: absolute; top: 0; left: 0; border: 1px solid transparent; pointer-events: none; }
.oc-sdk-tab-count { font-size: 0.75rem; font-variant-numeric: tabular-nums; }

.oc-sdk-badge { display: inline-flex; align-items: center; padding: ${a(1)} ${a(6)}; font-size: ${a(11)}; font-weight: 500; line-height: ${a(16)}; white-space: nowrap; }

.oc-sdk-list { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.oc-sdk-row { display: flex; align-items: center; gap: ${a(8)}; width: 100%; min-height: ${a(28)}; padding: ${a(4)} ${a(8)}; text-align: start; }
.oc-sdk-row-lead { flex: 0 0 auto; width: ${a(64)}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
.oc-sdk-row-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-row-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-meta { flex: 0 0 auto; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-list-empty { padding: ${a(16)} ${a(8)}; text-align: center; font-size: 0.8125rem; }

.oc-sdk-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${a(4)}; padding: ${a(40)} ${a(16)}; text-align: center; }
.oc-sdk-empty-title { margin: 0; font-size: 0.8125rem; font-weight: 600; }
.oc-sdk-empty-body { margin: 0; max-width: 32rem; font-size: 0.8125rem; }
.oc-sdk-empty-action { margin-top: ${a(12)}; }

@keyframes oc-sdk-spin { to { transform: rotate(360deg); } }
.oc-sdk-spinner { display: inline-flex; align-items: center; gap: ${a(8)}; font-size: 0.8125rem; }
.oc-sdk-spinner-ring { width: ${a(16)}; height: ${a(16)}; border: 2px solid transparent; animation: oc-sdk-spin .8s linear infinite; }
.oc-sdk-spinner[data-size="sm"] .oc-sdk-spinner-ring { width: ${a(12)}; height: ${a(12)}; }

.oc-sdk-banner { display: flex; align-items: flex-start; gap: ${a(10)}; padding: ${a(10)} ${a(12)}; border: 1px solid transparent; }
.oc-sdk-banner-icon { flex: 0 0 auto; margin-top: ${a(1.5)}; }
.oc-sdk-banner-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: ${a(2)}; }
.oc-sdk-banner-title { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-banner-body { font-size: 0.8125rem; }
.oc-sdk-banner-action { flex: 0 0 auto; }

.oc-sdk-separator { display: flex; align-items: center; gap: ${a(8)}; width: 100%; margin: ${a(8)} 0; font-size: 0.75rem; }
.oc-sdk-separator::before, .oc-sdk-separator::after { content: ""; flex: 1 1 auto; height: 1px; }
.oc-sdk-separator[data-labeled="false"]::after { display: none; }
.oc-sdk-popup > .oc-sdk-separator { width: auto; margin: ${a(2)} ${a(-4)}; }

.oc-sdk-progress { display: flex; flex-direction: column; gap: ${a(4)}; min-width: 0; }
.oc-sdk-progress-label { display: flex; justify-content: space-between; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-progress-track { height: ${a(6)}; overflow: hidden; }
.oc-sdk-progress-fill { height: 100%; transform-origin: left; transition: transform 200ms ease-out; }
.oc-sdk-progress-fill:dir(rtl) { transform-origin: right; }
.oc-sdk-progress-value { display: inline-flex; align-items: center; gap: ${a(2)}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { font-weight: 600; }

.oc-sdk-menu { position: relative; display: inline-flex; }

.oc-sdk-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.oc-sdk-text img { display: block; max-width: 100%; margin: ${a(8)} 0; }

/* Under a finger the controls reach the app's touch sizes: rows and options 44px like its sheets, every other
   control at least 36px. Inputs keep 16px text, below which iOS zooms the page on focus. */
@media (pointer: coarse) {
  .oc-sdk-btn, .oc-sdk-input { height: ${a(40)}; }
  .oc-sdk-btn[data-size="sm"], .oc-sdk-btn[data-size="xs"], .oc-sdk-trigger, .oc-sdk-tab, .oc-sdk-tabs[data-track="true"] > .oc-sdk-tab, .oc-sdk-popup-search .oc-sdk-input { height: ${a(36)}; }
  .oc-sdk-input, .oc-sdk-popup-search .oc-sdk-input { font-size: max(16px, 0.875rem); }
  .oc-sdk-search-clear { width: ${a(36)}; height: ${a(36)}; inset-inline-end: 0; }
  .oc-sdk-row, .oc-sdk-option { min-height: ${a(44)}; }
  .oc-sdk-check { min-height: ${a(36)}; padding: ${a(8)} 0; }
  .oc-sdk-check-thumb { width: ${a(36)}; height: ${a(20)}; margin-top: 0; --oc-sdk-thumb-travel: ${a(16)}; }
  .oc-sdk-check-thumb:dir(rtl) { --oc-sdk-thumb-travel: ${a(-16)}; }
  .oc-sdk-check-thumb::after { width: ${a(16)}; height: ${a(16)}; }
}
`,Rx=`${PT}
.oc-sdk { color: ${V}; font-family: ${IT}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { background-image: none; ${Ux} }
.oc-sdk-mono { font-family: ${Ip}; }
.oc-sdk-muted { color: ${d}; }
${Zr("success")}${Zr("warning")}${Zr("error")}${Zr("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${Qr}; --oc-sdk-tone-text: ${Ax}; }

.oc-sdk-btn { border-radius: ${i_}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${hx}; }
.oc-sdk-btn[data-variant="default"] { color: ${Qc}; background: ${V}; ${Ec} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${K(V,90,Qc)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${K(V,83,Qc)}; }
.oc-sdk-btn[data-variant="secondary"], .oc-sdk-btn[data-variant="outline"] { background: ${K(V,7)}; color: ${V}; ${Ec} }
.oc-sdk-btn[data-variant="outline"] { border-top-color: ${K(V,4)}; }
.oc-sdk-btn[data-variant="secondary"]:hover, .oc-sdk-btn[data-variant="outline"]:hover { background: ${K(V,11)}; }
.oc-sdk-btn[data-variant="secondary"]:active, .oc-sdk-btn[data-variant="outline"]:active, .oc-sdk-btn[data-variant="secondary"][aria-expanded="true"], .oc-sdk-btn[data-variant="outline"][aria-expanded="true"] { background: ${K(V,15)}; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; color: ${d}; }
.oc-sdk-btn[data-variant="ghost"]:hover, .oc-sdk-btn[data-variant="ghost"]:active, .oc-sdk-btn[data-variant="ghost"]:focus-visible, .oc-sdk-btn[data-variant="ghost"][aria-expanded="true"] { background: transparent; color: ${V}; }
.oc-sdk-btn[data-variant="destructive"] { background: transparent; color: ${Zc}; ${Ec} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: transparent; color: ${K(Zc,78,V)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: transparent; color: ${K(Zc,65,V)}; }
.oc-sdk-btn[data-variant="destructive-confirm"] { color: var(--oc-sdk-danger-ink); background: ${Sc}; ${Ec} }
.oc-sdk-btn[data-variant="destructive-confirm"]:hover { background: ${K(Sc,90,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="destructive-confirm"]:active { background: ${K(Sc,80,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="default"]:focus-visible, .oc-sdk-btn[data-variant="destructive-confirm"]:focus-visible { outline-offset: 1.5px; }

.oc-sdk-field-note { color: ${d}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${Zc}; }
.oc-sdk-input { border-radius: ${i_}; background: var(--oc-sdk-field-bg); color: ${up}; caret-color: ${Qr}; ${Pp(K(V,16))} }
.oc-sdk-input::placeholder { color: ${d}; }
.oc-sdk-input:hover:not(:focus) { background-image: none; }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${Pp(K(V,45),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${Pp(Sc,"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${Ip}; }

.oc-sdk-search-icon, .oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${d}; }
.oc-sdk-search-clear { border-radius: ${hx}; color: ${d}; transition: color 150ms ease-out; }
.oc-sdk-search-clear:hover { background: transparent; color: ${V}; }

.oc-sdk-trigger { border-radius: ${i_}; background: ${Fc(V,"var(--oc-sdk-trigger)")}; color: ${V}; ${Ec} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background: ${Fc(V,"var(--oc-sdk-trigger-hover)")}; }
.oc-sdk-trigger[aria-expanded="true"] { background: ${Fc(V,"var(--oc-sdk-trigger-open)")}; }
.oc-sdk-trigger-value[data-empty="true"] { color: ${d}; }
.oc-sdk-trigger-chevron { color: ${d}; }
.oc-sdk-popup { --surface-foreground: var(--oc-sdk-float-fg); --surface-muted-foreground: var(--oc-sdk-float-muted); border-color: var(--oc-sdk-float-edge); border-radius: ${ax(12)}; background: ${Fc("var(--oc-sdk-float-surface)","var(--oc-sdk-float-opacity)")}; -webkit-backdrop-filter: var(--oc-sdk-float-filter); backdrop-filter: var(--oc-sdk-float-filter); color: var(--oc-sdk-float-fg); box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: ${i_}; }
.oc-sdk-option[data-active="true"], .oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${Sx}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${Mp}; color: ${$p}; }
.oc-sdk-option-check { color: ${V}; }
.oc-sdk-option[data-destructive="true"] { color: ${Zc}; }
.oc-sdk-option-hint { color: ${d}; }
.oc-sdk-popup-empty { color: ${d}; }

.oc-sdk-check-box { border-color: ${K(V,40,Yr)}; border-radius: ${ax(4)}; color: ${Qc}; transition: background 150ms ease-out, border-color 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-box { border-color: ${K(V,65,Yr)}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { background: ${V}; border-color: transparent; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${K(V,16)}; transition: background 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-thumb { background: ${K(V,22)}; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${d}; transition: transform 160ms ease-out, background 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${V}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { background: ${Qc}; transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
button.oc-sdk-check:focus-visible { box-shadow: none; outline: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { background-image: none; outline: 1.5px solid ${K(V,60)}; outline-offset: 1.5px; }
.oc-sdk-check-desc { color: ${d}; }

.oc-sdk-tabs { border-radius: ${jc}; }
.oc-sdk-tabs[data-track="true"] { background: ${K(V,4)}; box-shadow: none; }
.oc-sdk-tab { border-radius: ${i_}; color: ${d}; transition: color 150ms ease-out; }
.oc-sdk-tab:hover { color: ${V}; }
.oc-sdk-tab[aria-selected="true"] { color: ${$p}; background: ${Mp}; border-color: transparent; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${V}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); }
.oc-sdk-tabs-indicator { border-radius: ${i_}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); transition: transform 160ms ease-out, width 160ms ease-out; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tabs-indicator:not([hidden]) ~ .oc-sdk-tab[aria-selected="true"] { background: transparent; ${Ec} }
.oc-sdk-tab-count { color: ${d}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${K(V,6)}; color: ${d}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${K("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: ${i_}; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${Sx}; }
.oc-sdk-row[aria-selected="true"] { background: ${Mp}; color: ${$p}; }
.oc-sdk-list { border-radius: ${i_}; }
.oc-sdk-list:focus-visible:not(:has(> [data-active="true"])), .oc-sdk-list:focus-visible > .oc-sdk-row[data-active="true"] { ${Ux} }
.oc-sdk-row-lead { font-family: ${Ip}; color: ${d}; }
.oc-sdk-row-sub { color: ${d}; }
.oc-sdk-row-meta { color: ${d}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${d}; }

.oc-sdk-empty-body { color: ${d}; }

.oc-sdk-spinner { color: ${d}; }
.oc-sdk-spinner-ring { border-color: ${K("currentColor",24)}; border-top-color: currentColor; border-radius: 9999px; }

.oc-sdk-banner { border-color: transparent; border-radius: ${jc}; background: ${K("var(--oc-sdk-tone)",8)}; }
.oc-sdk-banner-icon { color: var(--oc-sdk-tone); }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-icon ~ .oc-sdk-banner-text > .oc-sdk-banner-title { color: ${V}; }
.oc-sdk-banner-body { color: ${d}; }

.oc-sdk-separator { color: ${d}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${K(Yr,40)}; }

.oc-sdk-progress-label { color: ${d}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${K(V,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${Qr}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${xo("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${xo("success-text","inherit")}; }

.oc-sdk-text a { color: ${Ax}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: ${i_}; border: 1px solid ${K(Yr,60)}; }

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
`,wo=`
${zb}
${uT}
${Rx}`;var Cx=`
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
`;var WT=1500,DT=800,Vc=240,$b=110,HT=280,jx=160,Lo=32,zT=760,A0=0.4,dx=1.8,Gx=0.1,Bx="bp-view",gx=4,uo="orchestrator",yT=24,pc="C:\\Users\\hspcadmin",wx={running:"运行中",waiting:"待批准",idle:"空闲",error:"失败",unknown:"未知"},Nx="节点正在等待批准或表单答复；再次运行会再发一次任务",KT=document.querySelector("#root"),gc=wp(),er=!1,Wo=null,s=null,L=null,$o="",W_=null,Lp=null,Vp=!1,lp="",Wp=!1,Mx="",ob="",_b=null,g=new Set,cb=null,rb=null,$x=0,h0=15000,__=null,ep=0,qo=null,n_=null,a0=0,wc=[],so=!1,h_=0,a_=0,co=1,o0=new Map,T_=new Map,So=null,Jo=null,Y_=!1,O_=[],Ib=null,bb="",pb=new Map,mx=0,Nc=[],Ix="",Dp=!1,qx=0,Z_=[],Px="",_0=new Map,D_=[],fb="",Hp=!1,$_=new Map,no=null,xb=!1,zp=!1,g_=null,ux="",j=null,nb=!1,yp=!1,w_=null,Xx="",p_=null,dc=null,Fo=!1,t_=null,j_=null,l_=null,Tb="",Kp=!1,dr=null,sp,mc,Br,c0,R_,r0,vo,Ob,kb,d_,lo,mr,Mc,b0,Eb,qc,p0,xr,nr,Sb,Eo,zo,Ab,Ho,$c,hb,ab,e_,vc,lc,Zo,X_,N_,Ub,ib,Q_,B_,b_,Io,f0,S_,A_,k_,oc,Yo,jo,Rb,Tr,io,L_,G_,c_,Jp,ec,x0,or,qr,_r,Cb,Gb,yo,vr,Qo,C_,Do,V_,To,_o,Mo,m_,n0,Er,E_,Uc,Ic,gb,cr,q_,Oo,F_,rr,Pc,Yp,wb,ic,v_,Po,Rc,uc,br,T0,Xc,tc,pr,Ko,Bo,Uo,mo,o_,Nb,Sr,Cc,Lc,eo;function S(o,_){let c=document.createElement("div");if(o)c.className=o;if(_!==void 0)c.textContent=_;return c}function X(o,_){let c=document.createElement("span");if(o)c.className=o;if(_!==void 0)c.textContent=_;return c}function P(o,_){let c=document.createElement("button");return c.type="button",c.className=_,c.textContent=o,c}function ao(o,_){let c=document.createElement("label");c.className="bp-field";let r=document.createElement("span");return r.textContent=o,c.append(r,_),c}function sT(){gc.onDirectory((o)=>{Wo=o}),gc.onReady((o)=>{Np(o,document.documentElement);let _=o.surface==="page";if(document.documentElement.classList.toggle("bp-surface-panel",!_),o.directory!==void 0)Wo=o.directory;if(er)return;if(er=!0,JT(),jT(),g0(),M0(),w0(),W0(),!_)gc.setHeight(zT).catch(()=>{return});ko(),window.setInterval(()=>{ko()},WT),window.setInterval(()=>{E1()},DT)})}async function Y(o,_,c){let r=await gc.serviceRequest({method:o,path:_,body:c===void 0?void 0:JSON.stringify(c)}),b=null;if(r.body)try{b=JSON.parse(r.body)}catch{b=null}return{status:r.status,json:b}}function Z(o){if(o&&typeof o==="object"){let _=o,c=typeof _.code==="string"?_.code:"",r=typeof _.message==="string"?_.message:"";if(c&&r)return`${c}（${r}）`;if(c)return c;if(r)return r}return String(o)}function Q(o,_){if(o&&typeof o.error==="string"&&o.error)return o.detail?`${o.error}：${o.detail}`:o.error;return`HTTP ${_}`}function JT(){let o=document.createElement("style");o.textContent=Cx,document.head.append(o),sp=S("bp-root");let _=S("bp-top"),c=S("bp-brand");c.append(X("bp-brand-mark"),X("bp-brand-title","Blueprint"));let r=S("bp-actions");vo=document.createElement("select"),vo.className="bp-input bp-project-select",vo.setAttribute("aria-label","按项目筛选画布"),vo.title="按项目筛选画布节点",r0=P("+ 新建独立节点","bp-btn bp-btn-primary"),Ob=P("全部启动","bp-btn"),kb=P("全部停止","bp-btn"),d_=P("回收站 (0)","bp-btn"),d_.title="打开回收站",v_=P("方案 (0)","bp-btn"),v_.title="打开待确认方案（提案节点提出的新建 / 修改 / 删除）",q_=P("收件箱 (0)","bp-btn"),q_.title="打开收件箱（待处理的权限/表单与节点收件）",pr=P("⚙ 设置","bp-btn"),pr.title="默认节点类型、默认模型与 prompt 模板",pr.setAttribute("aria-label","设置"),mc=X("bp-live"),mc.dataset.live="false",Br=X("bp-dot"),Br.dataset.status="idle",c0=X("bp-live-count","0"),mc.append(Br,X("bp-live-label","LIVE"),c0),r.append(vo,r0,Ob,kb,v_,d_,q_,pr,mc),_.append(c,r),R_=S("bp-banner"),R_.hidden=!0;let b=S("bp-body");lo=document.createElement("aside"),lo.className="bp-detail",lo.hidden=!0;let p=S("bp-detail-head"),x=S("bp-detail-titlerow");mr=X("bp-dot"),mr.dataset.status="idle",Mc=document.createElement("h2"),Mc.className="bp-detail-title",vc=P("×","bp-icon-btn"),vc.title="关闭详情",vc.setAttribute("aria-label","关闭详情"),x.append(mr,Mc,vc),b0=S("bp-detail-status"),T0=S("bp-detail-meta"),Xc=S("bp-detail-desc"),Xc.hidden=!0,tc=S("bp-detail-lastnote"),tc.hidden=!0,Eb=S("bp-detail-project"),qc=S("bp-detail-error"),qc.hidden=!0,p0=S("bp-detail-error-text"),xr=P("重试","bp-btn bp-btn-primary bp-sm"),xr.title="清除失败状态并重新发送节点任务",qc.append(p0,xr),nr=S("bp-detail-prompt");let T=S("bp-detail-model");Sb=S("bp-detail-model-text","当前模型：默认模型");let k=S("bp-detail-model-row");Eo=document.createElement("select"),Eo.className="bp-input bp-model-select",Eo.setAttribute("aria-label","切换节点模型"),zo=document.createElement("select"),zo.className="bp-input bp-variant-select",zo.setAttribute("aria-label","切换思考强度"),k.append(Eo,zo),T.append(Sb,k);let n=S("bp-detail-model bp-detail-agent");Ab=S("bp-detail-model-text",`当前类型：${uo}`);let E=S("bp-detail-model-row");Ho=document.createElement("select"),Ho.className="bp-input bp-model-select",Ho.setAttribute("aria-label","切换节点类型（OpenCode agent）"),E.append(Ho),n.append(Ab,E);let A=S("bp-detail-actions");$c=P("运行","bp-btn bp-btn-primary bp-sm"),hb=P("停止","bp-btn bp-sm"),ab=P("编辑","bp-btn bp-sm"),e_=P("删除节点","bp-btn bp-btn-danger bp-sm"),A.append($c,hb,ab,e_),lc=S("bp-detail-edit"),lc.hidden=!0,Zo=document.createElement("input"),Zo.type="text",Zo.className="bp-input",Zo.maxLength=120,Zo.autocomplete="off",Zo.setAttribute("aria-label","节点名称"),X_=document.createElement("textarea"),X_.className="bp-textarea",X_.rows=3,X_.setAttribute("aria-label","任务描述"),N_=S("bp-detail-edit-error"),N_.hidden=!0;let i=S("bp-detail-actions");Ub=P("保存","bp-btn bp-btn-primary bp-sm"),ib=P("取消","bp-btn bp-sm"),i.append(Ub,ib),lc.append(ao("名称",Zo),ao("任务描述",X_),N_,i),Q_=S("bp-delete-confirm"),Q_.hidden=!0;let h=document.createElement("label");h.className="bp-check",B_=document.createElement("input"),B_.type="checkbox",h.append(B_,X("","同时删除 OpenCode 会话")),Q_.append(h,S("bp-delete-confirm-hint","节点会进入回收站，可在回收站恢复。")),p.append(x,b0,T0,Xc,tc,Eb,qc,nr,lc,T,n,A,Q_),b_=S("bp-pending"),b_.hidden=!0,Yo=S("bp-messages"),Io=S("bp-liveout"),Io.hidden=!0;let u=S("bp-liveout-head");f0=X("bp-liveout-title","实时输出"),u.append(f0),S_=S("bp-liveout-tools"),S_.hidden=!0,k_=document.createElement("details"),k_.className="bp-liveout-reason",k_.hidden=!0;let $=document.createElement("summary");$.textContent="思考过程",oc=S("bp-liveout-reason-body"),k_.append($,oc),A_=S("bp-liveout-text"),Io.append(u,S_,k_,A_);let t=S("bp-composer");jo=document.createElement("textarea"),jo.className="bp-textarea",jo.rows=2,jo.placeholder="给这个节点发消息…（Ctrl+Enter 发送）",jo.setAttribute("aria-label","发送给节点的消息"),Rb=P("发送","bp-btn bp-btn-primary"),t.append(jo,Rb),lo.append(p,b_,Yo,Io,t),Tr=S("bp-canvas-wrap"),io=S("bp-canvas"),L_=S("bp-canvas-inner"),G_=document.createElementNS("http://www.w3.org/2000/svg","svg"),G_.setAttribute("class","bp-edges"),G_.style.display="none",c_=S("bp-nodes"),L_.append(G_,c_),io.append(L_),Jp=S("bp-zoom"),ec=P("−","bp-zoom-btn"),ec.title="缩小",ec.setAttribute("aria-label","缩小画布"),x0=X("bp-zoom-label","100%"),or=P("+","bp-zoom-btn"),or.title="放大",or.setAttribute("aria-label","放大画布"),qr=P("适应","bp-zoom-btn bp-zoom-fit"),qr.title="缩放到能看全所有节点（已能看全时重置 100%）",Jp.append(ec,x0,or,qr),_r=S("bp-empty"),_r.hidden=!0;let J=S("bp-empty-card"),B=P("新建独立节点","bp-btn bp-btn-primary");Cb=S("bp-empty-title","画布还是空的"),Gb=S("bp-empty-sub","新建一个节点，把一句话交给一个 agent，让它开始工作。"),J.append(Cb,Gb,B),_r.append(J),Tr.append(io,Jp,_r),b.append(lo,Tr),yo=S("bp-modal-backdrop"),yo.hidden=!0;let z=S("bp-modal");z.setAttribute("role","dialog"),z.setAttribute("aria-modal","true"),vr=S("bp-modal-title","新建节点"),vr.id="bp-modal-title",Qo=document.createElement("input"),Qo.type="text",Qo.className="bp-input",Qo.placeholder="例如：调研登录流程",Qo.maxLength=120,Qo.autocomplete="off",C_=document.createElement("textarea"),C_.className="bp-textarea",C_.rows=4,C_.placeholder="节点启动时会把这个任务描述发给 agent…",Do=document.createElement("select"),Do.className="bp-input",Do.setAttribute("aria-label","项目目录"),Do.title="节点所属的项目目录（OpenCode 会话将在此目录打开）",V_=document.createElement("select"),V_.className="bp-input",eo=document.createElement("select"),eo.className="bp-input",eo.setAttribute("aria-label","prompt 模板"),To=document.createElement("select"),To.className="bp-input",To.setAttribute("aria-label","节点类型（OpenCode agent）"),_o=document.createElement("select"),_o.className="bp-input",_o.setAttribute("aria-label","模型"),Mo=document.createElement("select"),Mo.className="bp-input",Mo.setAttribute("aria-label","思考强度"),Mo.disabled=!0,m_=S("bp-modal-error"),m_.hidden=!0;let H=S("bp-modal-actions");n0=P("取消","bp-btn"),Er=P("创建","bp-btn bp-btn-primary"),H.append(n0,Er),z.append(vr,ao("名称",Qo),ao("模板",eo),ao("任务描述",C_),ao("项目目录",Do),ao("父节点",V_),ao("节点类型",To),ao("模型",_o),ao("思考强度",Mo),m_,H),yo.append(z),E_=S("bp-modal-backdrop"),E_.hidden=!0;let F=S("bp-modal bp-trash-modal");F.setAttribute("role","dialog"),F.setAttribute("aria-modal","true");let Xo=S("bp-trash-head");Xo.append(S("bp-modal-title","回收站")),cr=P("×","bp-icon-btn"),cr.title="关闭回收站",cr.setAttribute("aria-label","关闭回收站"),Xo.append(cr),Uc=S("bp-trash-list");let Co=S("bp-trash-foot"),Ao=S("bp-trash-foot-row"),oo=document.createElement("label");oo.className="bp-check",Ic=document.createElement("input"),Ic.type="checkbox",oo.append(Ic,X("","同时删除 OpenCode 会话")),gb=P("清空回收站","bp-btn bp-btn-danger bp-sm"),Ao.append(oo,gb),Co.append(Ao,S("bp-delete-confirm-hint","「彻底删除」和「清空回收站」会遵循这个勾选项；「恢复」不受影响。")),F.append(Xo,Uc,Co),E_.append(F),Oo=S("bp-modal-backdrop"),Oo.hidden=!0;let Go=S("bp-modal bp-inbox-modal");Go.setAttribute("role","dialog"),Go.setAttribute("aria-modal","true");let D=S("bp-inbox-head");D.append(S("bp-modal-title","收件箱")),rr=P("×","bp-icon-btn"),rr.title="关闭收件箱",rr.setAttribute("aria-label","关闭收件箱"),D.append(rr),Pc=S("bp-modal-error"),Pc.hidden=!0,F_=S("bp-inbox-list"),Yp=S("bp-receipts-section"),wb=S("bp-inbox-section-title","节点收件（0）"),ic=S("bp-receipts-list"),Yp.append(wb,ic),Go.append(D,Pc,F_,Yp),Oo.append(Go),Po=S("bp-modal-backdrop"),Po.hidden=!0;let y=S("bp-modal bp-proposals-modal");y.setAttribute("role","dialog"),y.setAttribute("aria-modal","true");let C=S("bp-inbox-head");C.append(S("bp-modal-title","待确认方案")),br=P("×","bp-icon-btn"),br.title="关闭待确认方案",br.setAttribute("aria-label","关闭待确认方案"),C.append(br),uc=S("bp-modal-error"),uc.hidden=!0,Rc=S("bp-proposals-list"),y.append(C,uc,Rc),Po.append(y),Ko=S("bp-modal-backdrop"),Ko.hidden=!0;let R=S("bp-modal bp-settings-modal");R.setAttribute("role","dialog"),R.setAttribute("aria-modal","true");let Vo=S("bp-trash-head");Vo.append(S("bp-modal-title","设置")),Cc=P("×","bp-icon-btn"),Cc.title="关闭设置",Cc.setAttribute("aria-label","关闭设置"),Vo.append(Cc),Bo=document.createElement("select"),Bo.className="bp-input",Bo.setAttribute("aria-label","默认节点类型（OpenCode agent）"),Uo=document.createElement("select"),Uo.className="bp-input bp-model-select",Uo.setAttribute("aria-label","默认模型"),mo=document.createElement("select"),mo.className="bp-input bp-variant-select",mo.setAttribute("aria-label","默认思考强度"),mo.disabled=!0;let I_=S("bp-detail-model-row");I_.append(Uo,mo);let P_=S("bp-settings-templates"),fc=S("bp-trash-head");fc.append(S("bp-modal-title bp-settings-subtitle","Prompt 模板")),Nb=P("+ 添加模板","bp-btn bp-sm"),fc.append(Nb),o_=S("bp-settings-template-list"),P_.append(fc,S("bp-delete-confirm-hint","新建节点时可选用模板，把内容填入「任务描述」后再修改。名称最多 80 字，最多 20 条。"),o_),Lc=S("bp-modal-error"),Lc.hidden=!0;let Hc=S("bp-modal-actions");Sr=P("保存","bp-btn bp-btn-primary"),Hc.append(Sr),R.append(Vo,ao("默认节点类型",Bo),ao("默认模型",I_),P_,Lc,Hc),Ko.append(R),sp.append(_,R_,b,yo,E_,Oo,Po,Ko),KT.replaceChildren(sp),YT(B),Wc()}function YT(o){r0.addEventListener("click",Fx),o.addEventListener("click",Fx),vo.addEventListener("change",()=>{if($o=vo.value,lp="",s)_c(s)}),Ob.addEventListener("click",()=>void zx("start-all")),kb.addEventListener("click",()=>void zx("stop-all")),vc.addEventListener("click",()=>Ar()),$c.addEventListener("click",()=>{if(L)Bc(L,"run")}),xr.addEventListener("click",()=>{if(L)Bc(L,"run")}),hb.addEventListener("click",()=>{if(L)Bc(L,"stop")}),ab.addEventListener("click",R1),Ub.addEventListener("click",()=>void Fp()),ib.addEventListener("click",Qp),Zo.addEventListener("keydown",(_)=>{if(_.key==="Enter")_.preventDefault(),Fp();else if(_.key==="Escape")_.preventDefault(),Qp()}),X_.addEventListener("keydown",(_)=>{if(_.key==="Enter"&&(_.ctrlKey||_.metaKey))_.preventDefault(),Fp();else if(_.key==="Escape")_.preventDefault(),Qp()}),e_.addEventListener("click",U1),B_.addEventListener("change",()=>a1()),d_.addEventListener("click",G1),cr.addEventListener("click",jp),gb.addEventListener("click",()=>void M1()),E_.addEventListener("mousedown",(_)=>{if(_.target===E_)jp()}),q_.addEventListener("click",I1),rr.addEventListener("click",dp),Oo.addEventListener("mousedown",(_)=>{if(_.target===Oo)dp()}),v_.addEventListener("click",Kx),br.addEventListener("click",Bp),Po.addEventListener("mousedown",(_)=>{if(_.target===Po)Bp()}),Rb.addEventListener("click",()=>void yx()),jo.addEventListener("keydown",(_)=>{if(_.key==="Enter"&&(_.ctrlKey||_.metaKey))_.preventDefault(),yx()}),c_.addEventListener("click",(_)=>{if(Y_){Y_=!1,_.stopPropagation();return}let c=_.target;if(!c)return;if(c.closest("[data-proposal-id]")&&!c.closest("[data-node-id]")){Kx();return}let p=c.closest("[data-node-id]")?.dataset.nodeId;if(!p)return;let x=c.closest("[data-action]");if(x){let T=x.dataset.action;if(T==="run")Bc(p,"run");else if(T==="stop")Bc(p,"stop");return}E0(p)}),c_.addEventListener("keydown",(_)=>{if(_.key!=="Enter"&&_.key!==" ")return;let c=_.target;if(!c||c.closest("[data-action]"))return;let b=c.closest("[data-node-id]")?.dataset.nodeId;if(!b)return;_.preventDefault(),E0(b)}),io.addEventListener("click",(_)=>{if(Y_){Y_=!1;return}if(_.target===io||_.target===L_||_.target===c_)Ar()}),dT(),ec.addEventListener("click",()=>{let _=io.getBoundingClientRect();Zp(co-Gx,_.width/2,_.height/2)}),or.addEventListener("click",()=>{let _=io.getBoundingClientRect();Zp(co+Gx,_.width/2,_.height/2)}),qr.addEventListener("click",()=>FT()),io.addEventListener("wheel",(_)=>{_.preventDefault();let c=io.getBoundingClientRect();Zp(co*(_.deltaY>0?0.9:1.1),_.clientX-c.left,_.clientY-c.top)},{passive:!1}),Eo.addEventListener("change",()=>{fn(""),Vx()}),zo.addEventListener("change",()=>void Vx()),Ho.addEventListener("change",()=>void f1()),_o.addEventListener("change",()=>{cc={key:_o.value,variant:""},pn("")}),Mo.addEventListener("change",()=>{cc={key:_o.value,variant:Mo.value}}),To.addEventListener("change",()=>{hr=To.value}),eo.addEventListener("change",d1),n0.addEventListener("click",lr),Er.addEventListener("click",()=>void vp()),yo.addEventListener("mousedown",(_)=>{if(_.target===yo)lr()}),pr.addEventListener("click",()=>void Q1()),Cc.addEventListener("click",mp),Sr.addEventListener("click",()=>void j1()),Nb.addEventListener("click",Y1),Uo.addEventListener("change",()=>$n()),Ko.addEventListener("mousedown",(_)=>{if(_.target===Ko)mp()}),Qo.addEventListener("keydown",(_)=>{if(_.key==="Enter")_.preventDefault(),vp()}),C_.addEventListener("keydown",(_)=>{if(_.key==="Enter"&&(_.ctrlKey||_.metaKey))_.preventDefault(),vp()}),document.addEventListener("keydown",(_)=>{if(_.key==="Escape"&&!yo.hidden)_.preventDefault(),lr();else if(_.key==="Escape"&&!E_.hidden)_.preventDefault(),jp();else if(_.key==="Escape"&&!Oo.hidden)_.preventDefault(),dp();else if(_.key==="Escape"&&!Po.hidden)_.preventDefault(),Bp();else if(_.key==="Escape"&&!Ko.hidden)_.preventDefault(),mp()})}function O0(){let o=cb??rb?.text??null,_=cb?"error":rb?.kind??"error";if(!o){R_.hidden=!0,R_.textContent="",delete R_.dataset.kind;return}R_.hidden=!1,R_.textContent=o,R_.dataset.kind=_}function Or(o){if(cb===o)return;cb=o,O0()}function W(o,_="error",c=6000){rb={text:o,kind:_},O0(),window.clearTimeout($x),$x=window.setTimeout(()=>{rb=null,O0()},c)}async function ko(){if(!er||Wp)return;Wp=!0;try{let o;try{o=await Y("GET","/state")}catch(_){Or(`服务不可用：${Z(_)}`);return}if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.nodes))Or(null),_c({nodes:o.json.nodes,liveCount:typeof o.json.liveCount==="number"?o.json.liveCount:0,...typeof o.json.trashCount==="number"?{trashCount:o.json.trashCount}:{},...typeof o.json.inboxCount==="number"?{inboxCount:o.json.inboxCount}:{},...typeof o.json.receiptCount==="number"?{receiptCount:o.json.receiptCount}:{}});else{let _=o.json??{};if(Or(`读取状态失败：${Q(_,o.status)}`),Array.isArray(_.nodes))_c({nodes:_.nodes,liveCount:typeof _.liveCount==="number"?_.liveCount:0,...typeof(o.json??{}).trashCount==="number"?{trashCount:o.json.trashCount}:{},...typeof(o.json??{}).inboxCount==="number"?{inboxCount:o.json.inboxCount}:{},...typeof(o.json??{}).receiptCount==="number"?{receiptCount:o.json.receiptCount}:{}})}if(L){await Xb(L);let _=s?.nodes.find((c)=>c.id===L);if(_&&(_.pendingCount??0)>0)await n1(L);else x1()}if(!Oo.hidden)Rn();tb(),w0(!0)}finally{Wp=!1}}function _c(o){if(s=o,c0.textContent=String(o.liveCount),mc.dataset.live=o.liveCount>0?"true":"false",Br.dataset.status=o.liveCount>0?"running":"idle",typeof o.trashCount==="number")a0=o.trashCount,Un();if(typeof o.inboxCount==="number")mx=o.inboxCount;if(typeof o.receiptCount==="number")qx=o.receiptCount;$1(),vx();let _=Pb();if(L&&!o.nodes.some((r)=>r.id===L))Ar();else if(L&&!_.some((r)=>r.id===L))Ar();let c=_.length>0;if(_r.hidden=c,c_.hidden=!c,G_.style.display=c?"":"none",$o)Cb.textContent="该项目暂无节点",Gb.textContent="当前项目过滤后没有节点；切换到「全部项目」查看全部，或把新节点建到该项目。";else Cb.textContent="画布还是空的",Gb.textContent="新建一个节点，把一句话交给一个 agent，让它开始工作。";C0(_),f_(),ro()}function Pb(){let o=s?.nodes??[];if(!$o)return o;return o.filter((_)=>(_.directory??pc)===$o)}function vx(){if(!vo)return;let o=Array.isArray(W_)?W_:[],_=JSON.stringify([o,Wo,$o]),c=[{value:"",label:"全部项目"}];for(let r of o){let b=Wo!==null&&r.directory===Wo;c.push({value:r.directory,label:b?`${r.name}（当前）`:`${r.name} (${r.nodeCount})`,title:r.directory})}if(Wo&&!o.some((r)=>r.directory===Wo))c.push({value:Wo,label:`当前项目（${U0(Wo)}）`,title:Wo});if(_!==lp){lp=_,vo.replaceChildren();for(let r of c){let b=document.createElement("option");if(b.value=r.value,b.textContent=r.label,r.title)b.title=r.title;vo.append(b)}}if($o&&!c.some((r)=>r.value===$o))$o="";if(vo.value!==$o)vo.value=$o}function U0(o){let _=o.replace(/[\\/]+$/,"");if(!_)return o;let c=Math.max(_.lastIndexOf("\\"),_.lastIndexOf("/"));return(c>=0?_.slice(c+1):_)||_}function i0(o){let _=new Map(o.map((n)=>[n.id,n])),c=[...o].sort((n,E)=>n.createdAt-E.createdAt),r=new Map,b=(n,E)=>{let A=r.get(n.id);if(A!==void 0)return A;let i=0;if(n.parentId&&_.has(n.parentId)&&!E.has(n.id))E.add(n.id),i=1+b(_.get(n.parentId),E);return r.set(n.id,i),i},p=new Map,x=new Map,T=0,k=0;for(let n of c){let E=b(n,new Set),A=p.get(E)??0;p.set(E,A+1);let i=Lo+A*HT,h=Lo+E*jx;x.set(n.id,{x:i,y:h,depth:E}),T=Math.max(T,i+Vc),k=Math.max(k,h+$b)}return{placed:x,width:T?T+Lo:0,height:k?k+Lo:0}}function lx(o,_){let c=o0.get(o.id);if(c)return c;let r=o.position;if(r&&Number.isFinite(r.x)&&Number.isFinite(r.y))return{x:r.x,y:r.y};let b=_.get(o.id);return b?{x:b.x,y:b.y}:{x:Lo,y:Lo}}function R0(o){let _=/^[Nn]?(\d+)$/.exec(String(o??"").trim());if(!_)return null;let c=Number(_[1]);return Number.isInteger(c)&&c>0?c:null}function ZT(o){let _=[],c=new Map;for(let r of D_){if($o&&(r.directory??pc)!==$o)continue;let b=(r.items??[]).filter((E)=>E.kind==="new");if(b.length===0)continue;let p=new Map(b.map((E)=>[E.key,E])),x=new Map,T=o.find((E)=>E.id===r.proposerNodeId),k=T?`${T.numberLabel??`N${T.number??0}`}「${T.title}」`:"提案节点",n=(E,A)=>{let i=x.get(E.key);if(i)return i;let h=null,u=k,$=(z)=>{let H=z?T_.get(z.id):void 0;return H?{x:H.x,y:H.y}:null};if(E.after){let z=(r.items??[]).find((H)=>H.key===E.after);if(z&&z.kind==="new"&&p.has(z.key)){if(u=`方案项 ${z.key}${z.name?`「${z.name}」`:""}`,!A.has(E.key)){A.add(E.key);let H=n(p.get(z.key),A);h={x:H.x,y:H.y}}}else if(z){let H=z.nodeId?o.find((F)=>F.id===z.nodeId):void 0;if(h=$(H),H)u=`${H.numberLabel??`N${H.number??0}`}「${H.title}」`}else{let H=R0(E.after),F=H!==null?o.find((Xo)=>Xo.number===H):o.find((Xo)=>Xo.id===E.after);if(h=$(F),F)u=`${F.numberLabel??`N${F.number??0}`}「${F.title}」`}}if(!h){if(h=$(T),h)u=k}if(!h)h={x:Lo,y:Lo};let t=`${Math.round(h.x)},${Math.round(h.y)}`,J=c.get(t)??0;c.set(t,J+1);let B={x:h.x+J*(Vc+24),y:h.y+jx,parentLabel:u};return x.set(E.key,B),B};for(let E of b){let A=n(E,new Set);_.push({proposal:r,item:E,x:A.x,y:A.y,parentLabel:A.parentLabel})}}return _}function QT(o){let{proposal:_,item:c}=o,r=S("bp-node bp-proposal-ghost");r.dataset.proposalId=_.id,r.style.left=`${o.x}px`,r.style.top=`${o.y}px`,r.title=`方案 ${_.label??`F${_.number}`} 待确认：点击查看或编辑`;let b=S("bp-node-head"),x=`${c.numberLabel??(c.nodeNumber!==void 0?`N${c.nodeNumber}`:"")} ${c.name??c.key}`.trim(),T=X("bp-node-title",x);T.title=x;let k=X("bp-proposal-badge","方案待确认");b.append(T,k);let n=S("bp-node-status");n.append(X("bp-proposal-label",_.label??`F${_.number}`),X("bp-agent-badge",`[${c.type??uo}]`));let E=S("bp-node-prompt",(c.description??"").trim()||"（无描述）"),A=S("bp-proposal-parent",`接在 ${o.parentLabel}`);return r.append(b,n,E,A),r}function C0(o){if(So)return;let _=(Array.isArray(W_)?W_.length:0)>1,{placed:c}=i0(o);T_=new Map(o.map((n)=>[n.id,lx(n,c)]));let r=ZT(o),b=JSON.stringify([_,o.map((n)=>{let E=T_.get(n.id)??{x:Lo,y:Lo};return[n.id,n.numberLabel??null,n.title,n.prompt,n.parentId,n.status,n.pendingCount??0,n.waitingReason??null,n.agent??uo,n.error??null,n.directory??null,n.description??"",n.lastNote??"",n.receiptCount??0,Math.round(E.x),Math.round(E.y)]}),r.map((n)=>[n.proposal.id,n.proposal.label??`F${n.proposal.number}`,n.item.key,n.item.numberLabel??null,n.item.name??"",n.item.type??"",n.item.description??"",n.parentLabel,Math.round(n.x),Math.round(n.y)])]);if(b===Mx)return;Mx=b;let p=0,x=0;for(let n of[...T_.values(),...r])p=Math.max(p,n.x+Vc),x=Math.max(x,n.y+$b);let T=Math.max(p+Lo,1),k=Math.max(x+Lo,1);L_.style.width=`${T}px`,L_.style.height=`${k}px`,G_.setAttribute("width",String(T)),G_.setAttribute("height",String(k)),G_.setAttribute("viewBox",`0 0 ${T} ${k}`),k0(o,T_),c_.replaceChildren();for(let n of o){let E=T_.get(n.id);if(!E)continue;c_.append(qT(n,E.x,E.y,_))}for(let n of r)c_.append(QT(n))}function k0(o,_){let r=new Map(o.map((p)=>[p.id,p])),b=[];for(let p of o){if(!p.parentId)continue;let x=_.get(p.parentId),T=_.get(p.id);if(!x||!T)continue;let k=x.x+Vc/2,n=x.y+$b,E=T.x+Vc/2,A=T.y,i=n+(A-n)/2,h=document.createElementNS("http://www.w3.org/2000/svg","path");h.setAttribute("d",`M ${k} ${n} V ${i} H ${E} V ${A}`);let u=p.status==="running"||r.get(p.parentId)?.status==="running";h.setAttribute("class",u?"bp-edge bp-edge-live":"bp-edge"),b.push(h)}G_.replaceChildren(...b)}function Wc(){L_.style.transform=`translate(${h_}px, ${a_}px) scale(${co})`;let o=yT*co;io.style.backgroundSize=`${o}px ${o}px`,io.style.backgroundPosition=`${h_}px ${a_}px`,x0.textContent=`${Math.round(co*100)}%`}function Zp(o,_,c){let r=Math.min(dx,Math.max(A0,o));if(Math.abs(r-co)<0.0001)return;let b=(_-h_)/co,p=(c-a_)/co;co=r,h_=_-b*co,a_=c-p*co,Wc(),Mb()}function FT(){let o=Pb();if(o.length===0){h_=0,a_=0,co=1,Wc(),Mb();return}let{placed:_}=i0(o),c=1/0,r=1/0,b=-1/0,p=-1/0;for(let A of o){let i=lx(A,_);c=Math.min(c,i.x),r=Math.min(r,i.y),b=Math.max(b,i.x+Vc),p=Math.max(p,i.y+$b)}let x=b-c,T=p-r,k=io.getBoundingClientRect(),n=Math.max(k.width-Lo*2,50),E=Math.max(k.height-Lo*2,50);if(x<=n&&T<=E)co=1;else co=Math.min(1,Math.max(A0,Math.min(n/x,E/T)));h_=(k.width-x*co)/2-c*co,a_=(k.height-T*co)/2-r*co,Wc(),Mb()}async function Mb(){try{await gc.storage.set(Bx,{x:Math.round(h_),y:Math.round(a_),zoom:Math.round(co*1000)/1000})}catch{}}async function jT(){try{let o=await gc.storage.get(Bx);if(!o||typeof o!=="object")return;let _=typeof o.x==="number"&&Number.isFinite(o.x)?o.x:0,c=typeof o.y==="number"&&Number.isFinite(o.y)?o.y:0,r=typeof o.zoom==="number"&&Number.isFinite(o.zoom)?o.zoom:1;h_=_,a_=c,co=Math.min(dx,Math.max(A0,r)),Wc()}catch{}}function ex(){Tr.classList.add("bp-interacting")}function tx(){Tr.classList.remove("bp-interacting"),io.classList.remove("bp-panning")}function dT(){io.addEventListener("pointerdown",(_)=>{if(_.button!==0)return;Y_=!1;let c=_.target;if(!c)return;let r=c.closest("[data-node-id]");if(r){if(c.closest(".bp-node-head")&&r.dataset.nodeId)BT(r,r.dataset.nodeId,_);return}if(c===io||c===L_||c===c_)Jo={pointerId:_.pointerId,startClientX:_.clientX,startClientY:_.clientY,originViewX:h_,originViewY:a_,moved:!1},io.classList.add("bp-panning"),ex()}),window.addEventListener("pointermove",(_)=>{if(So){let c=(_.clientX-So.startClientX)/co,r=(_.clientY-So.startClientY)/co;if(!So.moved&&Math.hypot(c,r)<gx)return;So.moved=!0;let b=Math.round(So.originX+c),p=Math.round(So.originY+r),x={x:b,y:p};if(o0.set(So.id,x),T_.set(So.id,x),So.card.style.left=`${b}px`,So.card.style.top=`${p}px`,s)k0(s.nodes,T_);return}if(Jo){let c=_.clientX-Jo.startClientX,r=_.clientY-Jo.startClientY;if(!Jo.moved&&Math.hypot(c,r)<gx)return;Jo.moved=!0,h_=Jo.originViewX+c,a_=Jo.originViewY+r,Wc()}});let o=(_)=>{if(So&&So.pointerId===_.pointerId){let c=So;if(So=null,c.card.classList.remove("bp-dragging"),tx(),c.moved){Y_=!0;let r=o0.get(c.id);if(r&&s)k0(s.nodes,T_),mT(c.id,r)}return}if(Jo&&Jo.pointerId===_.pointerId){let c=Jo;if(Jo=null,tx(),c.moved)Y_=!0,Mb()}};window.addEventListener("pointerup",o),window.addEventListener("pointercancel",o)}function BT(o,_,c){let r=T_.get(_);if(!r)return;So={id:_,card:o,pointerId:c.pointerId,startClientX:c.clientX,startClientY:c.clientY,originX:r.x,originY:r.y,moved:!1},o.classList.add("bp-dragging"),ex()}async function mT(o,_){try{let c=await Y("PATCH",`/nodes/${encodeURIComponent(o)}`,{position:_});if(c.status<200||c.status>=300)W(`节点位置保存失败：${Q(c.json,c.status)}（画布上保留新位置）`)}catch(c){W(`节点位置保存失败：${Z(c)}（画布上保留新位置）`)}}function qT(o,_,c,r){let b=S("bp-node");if(b.dataset.nodeId=o.id,b.dataset.status=o.status,b.style.left=`${_}px`,b.style.top=`${c}px`,b.tabIndex=0,o.id===L)b.classList.add("bp-selected");let p=S("bp-node-head"),x=X("bp-dot");x.dataset.status=o.status;let T=o.numberLabel?`${o.numberLabel} ${o.title}`:o.title,k=X("bp-node-title",T);k.title=T;let n=o.agent||uo,E=X("bp-agent-badge",`[${n}]`);if(E.title=`节点类型：${N0(n)}`,p.append(x,k,E),o.status==="waiting"){let B=X("bp-wait-badge",`待批准 ${o.pendingCount??0}`);B.title=o.waitingReason?`等待：${o.waitingReason}`:"等待批准或表单答复",p.append(B)}if((o.receiptCount??0)>0){let B=X("bp-receipt-badge",`待收 ${o.receiptCount??0}`);B.title=`${o.receiptCount??0} 条节点收件（答/定），在收件箱里处理`,p.append(B)}let A=on(o),i=S("bp-node-status",A);if(o.status==="error"&&o.error)i.title=o.error;if(r){let B=o.directory??pc,z=X("bp-proj-badge",U0(B));z.title=`项目：${B}`,i.append(z)}let h=o.prompt.replace(/\s+/g," ").trim(),u=S("bp-node-prompt",h||"（无任务描述）");u.title=o.prompt.trim();let $=S("bp-node-actions"),t=P(o.status==="error"?"重试":"运行","bp-mini bp-mini-run");t.dataset.action="run";let J=P("停止","bp-mini bp-mini-stop");return J.dataset.action="stop",$.append(t,J),b.append(p,i,u,$),b}function on(o){if(o.status==="waiting"){let _=o.pendingCount??0,c=o.waitingReason?` · ${o.waitingReason}`:"";return`${wx.waiting}${_>0?` (${_})`:""}${c}`}return wx[o.status]??o.status}function ro(){let o=new Map((s?.nodes??[]).map((A)=>[A.id,A]));for(let A of c_.querySelectorAll(".bp-node")){let i=A.dataset.nodeId??"",h=o.get(i),u=h?.status==="running",$=h?.status==="waiting",t=A.querySelector('[data-action="run"]'),J=A.querySelector('[data-action="stop"]');if(t)t.textContent=h?.status==="error"?"重试":"运行",t.disabled=u||g.has(`run:${i}`),t.title=$?Nx:h?.status==="error"&&h.error?h.error:"";if(J)J.disabled=!u||g.has(`stop:${i}`)}let _=L?o.get(L):void 0,c=_?.status==="running",r=_?.status==="waiting",b=_?qo===_.id:!1,p=_?g.has(`edit:${_.id}`):!1;$c.textContent=_?.status==="error"?"重试":"运行",$c.disabled=!_||c||g.has(`run:${L}`),$c.title=r?Nx:_?.status==="error"?"清除失败状态并重新发送节点任务":"",xr.disabled=!_||g.has(`run:${L??""}`),hb.disabled=!_||!c||g.has(`stop:${L}`),ab.disabled=!_||b||p,e_.disabled=!_||g.has(`del:${L}`),Ub.disabled=!b||p,ib.disabled=p,Rb.disabled=!_||g.has("say");let x=_?g.has(`model:${_.id}`):!1,T=Array.isArray(no)&&no.length>0,k=H_(y_(Eo.value));Eo.disabled=!_||x||!T,zo.disabled=!_||x||!k||k.variants.length===0;let n=_?g.has(`agent:${_.id}`):!1;Ho.disabled=!_||n||!Array.isArray(j)||j.length===0;let E=g.has("start-all")||g.has("stop-all");Ob.disabled=E,kb.disabled=E}function _n(){for(let o of c_.querySelectorAll(".bp-node"))o.classList.toggle("bp-selected",o.dataset.nodeId===L)}function E0(o){if(L===o)return;rc(),X0(),L=o,ob="",_b=null,jo.value="",I0(),u0(),lo.hidden=!1,Yo.replaceChildren(S("bp-msg-empty","加载消息中…")),_n(),f_(),ro(),Xb(o)}function Ar(){if(L===null&&lo.hidden)return;rc(),X0(),L=null,ob="",_b=null,jo.value="",I0(),u0(),lo.hidden=!0,Yo.replaceChildren(),_n(),ro()}function f_(){let o=s?.nodes.find((A)=>A.id===L);if(!o){if(!L)lo.hidden=!0;return}lo.hidden=!1,mr.dataset.status=o.status;let _=o.numberLabel?`${o.numberLabel} ${o.title}`:o.title;Mc.textContent=_,Mc.title=_,b0.textContent=on(o);let c=o.numberLabel??(typeof o.number==="number"?`N${o.number}`:""),r=N0(o.agent||uo);T0.textContent=[c?`编号 ${c}`:"",`类型 ${r}`].filter(Boolean).join(" · ");let b=(o.description??"").trim();Xc.hidden=!b,Xc.textContent=b?`简介：${b}`:"",Xc.title=b;let p=(o.lastNote??"").trim();tc.hidden=!p,tc.textContent=p?`近况：${p}`:"",tc.title=p;let x=o.directory??null;Eb.textContent=x?`项目：${x}`:"项目：默认目录（未记录）",Eb.title=x??"该节点创建时未记录目录（旧数据），按默认目录处理";let T=o.status==="error";if(qc.hidden=!T,T)p0.textContent=o.error||"节点执行失败";let k=o.prompt.trim();nr.textContent=k||"（无任务描述）",nr.classList.toggle("bp-placeholder",!k);let n=qo===o.id;if(!n&&qo!==null)X0();if(Mc.hidden=n,nr.hidden=n,lc.hidden=!n,n)fr();if(__&&__.nodeId!==o.id)rc();let E=hn(o.id);if(e_.textContent=E?"再点一次确认删除":"删除节点",Q_.hidden=!E,__!==null&&!E)rc();if(_1(o),p1(o),Sn(o)){if(l_!==o.id)u0()}else{let A=dr==="running"||dr==="waiting";if(j_||l_===o.id){if(An(),A)Xb(o.id)}}dr=o.status,ro()}function Dc(o){return JSON.stringify([o.providerID,o.id])}function H_(o){if(!o||!Array.isArray(no))return null;return no.find((_)=>_.providerID===o.providerID&&_.id===o.id)??null}function G0(o){return`${o.providerID} / ${o.name||o.id}`}function cn(o){if(!o)return"默认模型";let _=H_(o),c=_?_.name||_.id:o.id;return o.variant?`${c} · ${o.variant}`:c}function y_(o){if(!o)return null;try{let _=JSON.parse(o);if(Array.isArray(_)&&typeof _[0]==="string"&&typeof _[1]==="string")return{providerID:_[0],id:_[1]}}catch{}return null}async function g0(o=!1){if(zp)return;if(xb&&!o)return;zp=!0;try{let _=await Y("GET","/models");if(_.status>=200&&_.status<300&&_.json&&Array.isArray(_.json.models))no=_.json.models,xb=!0,g_=null;else no=null,g_=Q(_.json??{},_.status)}catch(_){no=null,g_=Z(_)}finally{if(zp=!1,!yo.hidden)bn();if(!lo.hidden)f_();if(!Ko.hidden)Pn()}}async function w0(o=!1){if(Vp)return;if(!o&&W_!==null)return;Vp=!0;try{let _=await Y("GET","/projects");if(_.status>=200&&_.status<300&&_.json&&Array.isArray(_.json.projects))W_=_.json.projects,Lp=null;else Lp=Q(_.json??{},_.status)}catch(_){Lp=Z(_)}finally{if(Vp=!1,vx(),!yo.hidden)rn(!0)}}function vT(){let o=[];if(Array.isArray(W_)){for(let c of W_)if(!o.includes(c.directory))o.push(c.directory)}let _=Wo||pc;if(!o.includes(_))o.push(_);return o}function lT(o){if($o&&o.includes($o))return $o;let _=Wo||pc;if(o.includes(_))return _;return o[0]??_}function rn(o=!1){if(!Do)return;let _=Do.value,c=vT();Do.replaceChildren();for(let b of c){let p=document.createElement("option");p.value=b,p.textContent=`${U0(b)} — ${b}`,p.title=b,Do.append(p)}let r=o&&_&&c.includes(_)?_:lT(c);if(Do.value=r,Do.value!==r)Do.value=c[0]??""}var cc={key:"",variant:""};function bn(){if(!_o)return;let o=cc.key;_o.replaceChildren();let _=document.createElement("option");_.value="";let c=p_?.defaultModel??null;if(Array.isArray(no)){_.textContent=c?`默认（${cn(c)}）`:"默认（跟随 OpenCode）",_.title=c?"使用设置里的默认模型":"不指定模型，由 OpenCode 决定",_o.disabled=!1,_o.append(_);for(let r of no){let b=document.createElement("option");b.value=Dc(r),b.textContent=G0(r),b.title=`${r.providerID}/${r.id}`,_o.append(b)}if(_o.value=o,_o.value!==o)_o.value=""}else if(g_!==null)_.textContent="模型列表加载失败（将使用默认模型）",_o.disabled=!0,_o.append(_),_o.value="";else _.textContent="加载模型列表中…",_o.disabled=!0,_o.append(_),_o.value="";pn(cc.variant)}function pn(o=""){if(!Mo)return;let _=y_(_o.value),c=H_(_),r=c&&Array.isArray(c.variants)?c.variants:[];Mo.replaceChildren();let b=document.createElement("option");b.value="",b.textContent="默认",Mo.append(b);for(let p of r){let x=document.createElement("option");x.value=p.id,x.textContent=p.id,Mo.append(x)}if(o&&!r.some((p)=>p.id===o)){let p=document.createElement("option");p.value=o,p.textContent=o,Mo.append(p)}Mo.value=o,Mo.disabled=!_||!c||r.length===0}function Lx(){let o=p_?.defaultModel??null;cc={key:o?Dc(o):"",variant:o?.variant??""},bn()}function eT(){let o=y_(_o.value);if(!o)return null;let _=Mo.value||void 0;return _?{...o,variant:_}:o}function o1(o){return JSON.stringify([o.id,o.model??null,Array.isArray(no)?no.map((_)=>[_.providerID,_.id,_.name,_.variants.map((c)=>c.id).join("|")]):null,g_])}function fn(o){let _=H_(y_(Eo.value)),c=_&&Array.isArray(_.variants)?_.variants:[];zo.replaceChildren();let r=document.createElement("option");r.value="",r.textContent="默认",zo.append(r);for(let b of c){let p=document.createElement("option");p.value=b.id,p.textContent=b.id,zo.append(p)}if(o&&!c.some((b)=>b.id===o)){let b=document.createElement("option");b.value=o,b.textContent=o,zo.append(b)}zo.value=o}function _1(o){let _=o.model??null;if(Sb.textContent=`当前模型：${cn(_)}`,Sb.title=_?`${_.providerID}/${_.id}${_.variant?" · "+_.variant:""}`:"跟随 OpenCode 默认模型",g.has(`model:${o.id}`))return;let c=o1(o),r=_?Dc(_):"",b=_?.variant??"";if(c!==ux){ux=c,Eo.replaceChildren();let k=document.createElement("option");if(k.value="",k.textContent=Array.isArray(no)?"默认模型":g_!==null?"模型列表加载失败":"默认模型（加载中…）",Eo.append(k),Array.isArray(no))for(let n of no){let E=document.createElement("option");E.value=Dc(n),E.textContent=G0(n),E.title=`${n.providerID}/${n.id}`,Eo.append(E)}if(_&&!H_(_)){let n=document.createElement("option");n.value=r,n.textContent=`${_.providerID} / ${_.id}`,Eo.append(n)}if(Eo.value=r,Eo.value!==r)Eo.value="";fn(b)}let p=g.has(`model:${o.id}`),x=H_(y_(Eo.value)),T=x&&Array.isArray(x.variants)?x.variants:[];Eo.disabled=!Array.isArray(no)||no.length===0||p,zo.disabled=p||!x||T.length===0}function c1(){let o=y_(Eo.value);if(!o)return null;let _=zo.value||void 0;return _?{...o,variant:_}:o}async function Vx(){let o=L;if(!o)return;let _=`model:${o}`;if(g.has(_))return;if(!Array.isArray(no)){W("模型列表尚未加载，无法切换模型","error"),f_();return}let c=c1();g.add(_),ro();try{let r=await Y("POST",`/nodes/${encodeURIComponent(o)}/model`,{model:c});if(r.status>=200&&r.status<300){let b=r.json?.node;if(b&&b.id===o&&s){let p=s.nodes.map((x)=>x.id===o?{...x,model:b.model??null}:x);_c({nodes:p,liveCount:s.liveCount})}ko()}else W(`切换模型失败：${Q(r.json??{},r.status)}`,"error")}catch(r){W(`切换模型失败：${Z(r)}`,"error")}finally{g.delete(_),f_(),ro()}}function N0(o){let _=Array.isArray(j)?j.find((c)=>c.id===o):null;if(_&&_.name&&_.name!==o)return`${_.name} (${o})`;return o}function ub(o){return o.name&&o.name!==o.id?`${o.name} (${o.id})`:o.id}async function M0(o=!1){if(yp)return;if(nb&&!o)return;yp=!0;try{let _=await Y("GET","/agents");if(_.status>=200&&_.status<300&&_.json&&Array.isArray(_.json.agents))j=_.json.agents,nb=!0,w_=null;else j=null,w_=Q(_.json??{},_.status)}catch(_){j=null,w_=Z(_)}finally{if(yp=!1,!yo.hidden)xn();if(!lo.hidden)f_();if(!Ko.hidden)Pn()}}function $0(){return p_?.defaultAgent?.trim()||uo}var hr=null;function xn(){if(!To)return;To.replaceChildren();let o=$0(),_=document.createElement("option");if(_.value="",_.textContent=`默认（${o}）`,_.title="使用设置里的默认节点类型",To.append(_),Array.isArray(j)&&j.length>0){To.disabled=!1;for(let r of j){let b=document.createElement("option");b.value=r.id,b.textContent=ub(r),b.title=`节点类型（OpenCode agent）：${r.id}`,To.append(b)}let c=hr===null?o:hr;if(To.value=c,To.value!==c)To.value=""}else if(w_!==null)_.textContent=`节点类型列表加载失败（将使用默认 ${o}）`,To.disabled=!0,To.value="";else _.textContent="加载节点类型中…",To.disabled=!0,To.value=""}function Wx(){hr=null,xn()}function r1(){return To.value||""}function b1(o){return JSON.stringify([o.id,o.agent??uo,Array.isArray(j)?j.map((_)=>[_.id,_.name]):null,w_])}function p1(o){let _=o.agent||uo;if(Ab.textContent=`当前类型：${N0(_)}`,Ab.title=`节点类型（OpenCode agent）：${_}`,g.has(`agent:${o.id}`))return;let c=b1(o);if(c!==Xx){if(Xx=c,Ho.replaceChildren(),Array.isArray(j))for(let b of j){let p=document.createElement("option");p.value=b.id,p.textContent=ub(b),p.title=`节点类型（OpenCode agent）：${b.id}`,Ho.append(p)}if(!Array.isArray(j)||!j.some((b)=>b.id===_)){let b=document.createElement("option");b.value=_,b.textContent=w_!==null&&!Array.isArray(j)?`${_}（类型列表加载失败）`:_,Ho.append(b)}}if(Ho.value!==_)Ho.value=_;let r=g.has(`agent:${o.id}`);Ho.disabled=r||!Array.isArray(j)||j.length===0}async function f1(){let o=L;if(!o)return;let _=`agent:${o}`;if(g.has(_))return;if(!Array.isArray(j)){W("节点类型列表尚未加载，无法切换","error"),f_();return}let c=Ho.value;g.add(_),ro();try{let r=await Y("POST",`/nodes/${encodeURIComponent(o)}/agent`,{agent:c});if(r.status>=200&&r.status<300){let b=r.json?.node;if(b&&b.id===o&&s){let p=s.nodes.map((x)=>x.id===o?{...x,agent:b.agent??c}:x);_c({nodes:p,liveCount:s.liveCount})}ko()}else W(`切换节点类型失败：${Q(r.json??{},r.status)}`,"error")}catch(r){W(`切换节点类型失败：${Z(r)}`,"error")}finally{g.delete(_),f_(),ro()}}function I0(){if(O_=[],Ib=null,bb="",b_)b_.replaceChildren(),b_.hidden=!0}function x1(){if(O_.length===0&&bb===""&&Ib===null)return;I0()}async function n1(o){let _;try{_=await Y("GET",`/nodes/${encodeURIComponent(o)}/pending`)}catch(c){Or(`服务不可用：${Z(c)}`);return}if(L!==o)return;if(_.status>=200&&_.status<300&&_.json&&Array.isArray(_.json.pending))O_=_.json.pending,Ib=o,nn();else if(_.status!==404)W(`读取待办失败：${Q(_.json??{},_.status)}`,"error")}function nn(){let o=JSON.stringify(O_);if(o===bb)return;if(bb=o,b_.replaceChildren(),b_.hidden=O_.length===0,O_.length===0)return;b_.append(S("bp-pending-title",`待处理（${O_.length}）`));let _=Ib;for(let c of O_)b_.append(c.kind==="permission"?On(c,_):En(c,_))}function Tn(o,_){return`${o??""}::${_}`}function On(o,_){let c=S("bp-pending-card");c.dataset.pendingKind="permission",c.dataset.pendingId=o.id;let r=S("bp-pending-head");if(r.append(X("bp-pending-kind","权限请求"),X("bp-pending-action",o.action||"unknown")),c.append(r),o.message)c.append(S("bp-pending-msg",o.message));let b=Array.isArray(o.resources)?o.resources:[];if(b.length>0){let n=S("bp-pending-resources");for(let E of b)n.append(S("bp-pending-resource",String(E)));c.append(n)}let p=S("bp-pending-actions"),x=P("批准 (once)","bp-btn bp-btn-primary bp-sm");x.addEventListener("click",()=>void kr(o,{decision:"once"},{nodeId:_}));let T=P("总是允许 (always)","bp-btn bp-sm");T.addEventListener("click",()=>void kr(o,{decision:"always"},{nodeId:_}));let k=P("拒绝 (reject)","bp-btn bp-btn-danger bp-sm");return k.addEventListener("click",()=>void kr(o,{decision:"reject"},{nodeId:_})),p.append(x,T,k),c.append(p),c}function Dx(o){if(o===void 0||o===null)return"";if(Array.isArray(o))return o.map(String).join(",");return String(o)}function P0(o,_){if(o.hidden)return!1;if(!Array.isArray(o.when)||o.when.length===0)return!0;for(let c of o.when){if(!c||typeof c.key!=="string")continue;let r=Dx(_[c.key])===Dx(c.value);if(c.op==="eq"&&!r)return!1;if(c.op==="neq"&&r)return!1}return!0}function kn(o){let _={};for(let c of o)_[c.field.key]=c.read();return _}function T1(o,_){if(o.type==="boolean")return _.checked;if(o.type==="multiselect")return Array.from(_.selectedOptions).map((r)=>r.value);return _.value}function O1(o,_,c,r){let b=S("bp-form-field");b.dataset.fieldKey=_.key;let p=_.title||_.key,x=c[_.key]!==void 0?c[_.key]:_.default;if(_.type==="external"){if(b.append(S("bp-form-label",`${p}（外部内容，无需填写）`)),_.description)b.append(S("bp-form-desc",_.description));if(typeof _.url==="string"&&_.url){let E=document.createElement("a");E.href=_.url,E.target="_blank",E.rel="noreferrer",E.textContent=_.url,E.className="bp-form-link",b.append(E)}return null}let T;if(_.type==="boolean"){let E=document.createElement("label");E.className="bp-form-check";let A=document.createElement("input");if(A.type="checkbox",A.checked=x===!0,E.append(A,X("",p)),b.append(E),_.description)b.append(S("bp-form-desc",_.description));T=A}else{let E=document.createElement("label");if(E.className="bp-form-label",E.textContent=`${p}${_.required?" *":""}`,b.append(E),_.type==="string"&&Array.isArray(_.options)&&_.options.length>0){let A=document.createElement("select");A.className="bp-input";let i=document.createElement("option");i.value="",i.textContent=_.required?"请选择…":"（不填写）",A.append(i);for(let u of _.options){let $=document.createElement("option");if($.value=String(u.value),$.textContent=u.label||u.value,u.description)$.title=u.description;A.append($)}let h=typeof x==="string"?x:"";if(A.value=h,A.value!==h)A.value="";T=A}else if(_.type==="multiselect"){let A=document.createElement("select");A.className="bp-input",A.multiple=!0;let i=Array.isArray(_.options)?_.options:[];A.size=Math.min(Math.max(i.length,2),5);let h=new Set(Array.isArray(x)?x.map(String):[]);for(let u of i){let $=document.createElement("option");if($.value=String(u.value),$.textContent=u.label||u.value,u.description)$.title=u.description;$.selected=h.has(String(u.value)),A.append($)}T=A}else if(_.type==="number"||_.type==="integer"){let A=document.createElement("input");if(A.type="number",A.className="bp-input",A.step=_.type==="integer"?"1":"any",typeof _.minimum==="number")A.min=String(_.minimum);if(typeof _.maximum==="number")A.max=String(_.maximum);A.value=typeof x==="number"||typeof x==="string"?String(x):"",T=A}else{let A=document.createElement("input");if(A.type=_.format==="email"?"email":_.format==="uri"?"url":_.format==="date"?"date":_.format==="date-time"?"datetime-local":"text",A.className="bp-input",_.placeholder)A.placeholder=_.placeholder;if(typeof _.minLength==="number")A.minLength=_.minLength;if(typeof _.maxLength==="number")A.maxLength=_.maxLength;A.value=typeof x==="string"?x:"",T=A}if(b.append(T),_.description)b.append(S("bp-form-desc",_.description))}let k;k={field:_,wrap:b,read:()=>T1(_,T)};let n=()=>{let E=pb.get(o)??{};E[_.key]=k.read(),pb.set(o,E);let A={};for(let i of r)A[i.field.key]=i.read();A[_.key]=k.read();for(let i of r)i.wrap.hidden=!P0(i.field,A)};return T.addEventListener("input",n),T.addEventListener("change",n),r.push(k),k}function k1(o){let _={},c=kn(o);for(let r of o){let b=r.field;if(!P0(b,c))continue;let p=b.title||b.key,x=c[b.key];if(b.type==="string"){let T=typeof x==="string"?x:x===void 0||x===null?"":String(x);if(T===""){if(b.required)return{answer:_,error:`请填写「${p}」`};continue}_[b.key]=T}else if(b.type==="number"||b.type==="integer"){let T=typeof x==="string"?x.trim():x===void 0||x===null?"":String(x);if(T===""){if(b.required)return{answer:_,error:`请填写「${p}」`};continue}let k=Number(T);if(!Number.isFinite(k))return{answer:_,error:`「${p}」必须是数字`};if(b.type==="integer"&&!Number.isInteger(k))return{answer:_,error:`「${p}」必须是整数`};_[b.key]=k}else if(b.type==="boolean")_[b.key]=x===!0;else if(b.type==="multiselect"){let T=Array.isArray(x)?x.map(String):[];if(T.length===0){if(b.required)return{answer:_,error:`请至少选择一项「${p}」`};continue}_[b.key]=T}else if(typeof x==="string"&&x!=="")_[b.key]=x;else if(b.required)return{answer:_,error:`请填写「${p}」`}}return{answer:_}}function En(o,_){let c=o.form??{id:o.id,title:o.title??"",fields:[]},r=c.title||o.title||o.id,b=S("bp-pending-card");b.dataset.pendingKind="form",b.dataset.pendingId=o.id;let p=S("bp-pending-head");p.append(X("bp-pending-kind","表单"),X("bp-pending-action",r)),b.append(p);let x=Tn(_,o.id),T=pb.get(x)??{},k=[],n=S("bp-form-fields"),E=Array.isArray(c.fields)?c.fields:[];for(let $ of E){if(!$||typeof $.key!=="string"||$.hidden)continue;let t=O1(x,$,T,k);if(t)n.append(t.wrap)}if(k.length===0)n.append(S("bp-form-desc","这个表单没有可填写的字段，可直接提交。"));let A=kn(k);for(let $ of k)$.wrap.hidden=!P0($.field,A);b.append(n);let i=S("bp-pending-actions"),h=P("提交","bp-btn bp-btn-primary bp-sm");h.addEventListener("click",()=>{let $=k1(k);if($.error){let t=`表单「${r}」：${$.error}`;if(_&&!Oo.hidden)Ro(t);else W(t,"error");return}kr(o,{body:{answer:$.answer}},{nodeId:_})});let u=P("取消表单","bp-btn bp-sm");return u.addEventListener("click",()=>void kr(o,{cancel:!0},{nodeId:_})),i.append(h,u),b.append(i),b}function Hx(o,_,c){for(let r of[b_,F_]){if(!r)continue;for(let b of r.querySelectorAll(".bp-pending-card")){if(b.dataset.pendingKind!==o||b.dataset.pendingId!==_)continue;for(let p of b.querySelectorAll("button, input, select"))p.disabled=c;b.classList.toggle("bp-pending-busy",c)}}}async function kr(o,_,c={}){let r=c.nodeId!==void 0?c.nodeId:L;if(!r)return;let b=`reply:${o.kind}:${o.id}`;if(g.has(b))return;g.add(b),Hx(o.kind,o.id,!0);let p={kind:o.kind,id:o.id,..._};try{let x=await Y("POST",`/nodes/${encodeURIComponent(r)}/reply`,p);if(x.status>=200&&x.status<300){if(L===r){if(O_=O_.filter((k)=>!(k.kind===o.kind&&k.id===o.id)),nn(),s?.nodes.find((k)=>k.id===r))f_()}if(!Oo.hidden)Nc=Nc.filter((T)=>!(T.nodeId===r&&T.kind===o.kind&&T.id===o.id)),t0(),Ro(null);pb.delete(Tn(r,o.id)),ko()}else{let T=`提交失败：${Q(x.json??{},x.status)}`;if(!Oo.hidden)Ro(T);else W(T,"error")}}catch(x){let T=`提交失败：${Z(x)}`;if(!Oo.hidden)Ro(T);else W(T,"error")}finally{g.delete(b),Hx(o.kind,o.id,!1),ro()}}function Sn(o){return o.status==="running"||o.status==="waiting"||(o.pendingCount??0)>0}function u0(){if(j_=null,l_=null,Tb="",dr=null,Io)Io.hidden=!0,Io.scrollTop=0;if(S_)S_.replaceChildren();if(A_)A_.textContent="",A_.classList.remove("bp-placeholder-text");if(oc)oc.textContent="";if(k_)k_.hidden=!0}function An(){if(j_=null,l_=null,Tb="",Io)Io.hidden=!0;if(S_)S_.replaceChildren();if(A_)A_.textContent="",A_.classList.remove("bp-placeholder-text");if(oc)oc.textContent="";if(k_)k_.hidden=!0}async function E1(){if(!er||Kp)return;let o=L;if(!o)return;let _=s?.nodes.find((c)=>c.id===o);if(!_||!Sn(_)){if(j_||l_)An();return}Kp=!0;try{let c;try{c=await Y("GET",`/nodes/${encodeURIComponent(o)}/live`)}catch{return}if(L!==o)return;if(c.status>=200&&c.status<300&&c.json&&typeof c.json==="object"){if(j_=c.json,l_=o,S1(),j_.status==="idle"&&_.status!=="idle")ko()}}finally{Kp=!1}}function S1(){let o=j_,_=l_;if(!o||!_||L!==_)return;let c=o.current??{text:"",reasoning:"",tools:[]},r=Array.isArray(c.tools)?c.tools:[],b=typeof c.text==="string"?c.text:"",p=typeof c.reasoning==="string"?c.reasoning:"",x=typeof o.status==="string"?o.status:"";Io.hidden=!1,f0.textContent=x==="waiting"?"实时输出（等待批准/答复）":"实时输出";let T=JSON.stringify([_,x,b,p,r.map((E)=>[E.name,E.state,E.detail??""])]);if(T===Tb)return;let k=Io.scrollHeight-Io.scrollTop-Io.clientHeight<48;Tb=T,S_.hidden=r.length===0,S_.replaceChildren();for(let E of r){let A=S("bp-liveout-tool");A.dataset.state=E.state;let i=E.name||"tool";A.textContent=`[tool] ${i} ${E.state}${E.detail?" · "+E.detail:""}`,A.title=A.textContent,S_.append(A)}k_.hidden=p==="",oc.textContent=p;let n=!b&&r.length===0&&!p;if(A_.textContent=n?"等待模型输出…":b,A_.classList.toggle("bp-placeholder-text",n),k)Io.scrollTop=Io.scrollHeight}async function Xb(o){let _;try{_=await Y("GET",`/nodes/${encodeURIComponent(o)}/messages`)}catch(c){Or(`服务不可用：${Z(c)}`);return}if(L!==o)return;if(_.status>=200&&_.status<300&&_.json&&Array.isArray(_.json.messages))A1(o,_.json.messages);else if(_.status!==404)W(`读取消息失败：${Q(_.json??{},_.status)}`,"error")}function A1(o,_){let c=JSON.stringify(_),r=_b===o;if(r&&c===ob)return;let b=!r||Yo.scrollHeight-Yo.scrollTop-Yo.clientHeight<48;if(ob=c,_b=o,Yo.replaceChildren(),_.length===0){Yo.append(S("bp-msg-empty","还没有消息。点击「运行」让节点开始工作，或在下方发送消息。"));return}for(let p of _)Yo.append(h1(p));if(b)Yo.scrollTop=Yo.scrollHeight}function h1(o){let _=o.role==="user"||o.role==="assistant"?o.role:"other",c=S(`bp-msg bp-msg-${_}`),r=S("bp-bubble"),b=typeof o.text==="string"?o.text:"",p=Array.isArray(o.tools)?o.tools:[];if(b)r.append(S("bp-msg-text",b));for(let x of p)r.append(S("bp-tool",`[tool] ${x}`));if(!b&&p.length===0)r.append(S("bp-tool","…"));return c.append(r),c}async function Bc(o,_){let c=`${_}:${o}`;if(g.has(c))return;g.add(c),ro();let r=s?.nodes.find((T)=>T.id===o),b=_==="run"&&r?.status==="error",p=_==="stop"?"stop":b?"retry":"start",x=_==="stop"?"停止":b?"重试":"启动";try{let T=await Y("POST",`/nodes/${encodeURIComponent(o)}/${p}`);if(!(T.status>=200&&T.status<300))W(`${x}失败：${Q(T.json??{},T.status)}`,"error")}catch(T){W(`${x}失败：${Z(T)}`,"error")}finally{g.delete(c),ro(),ko()}}async function zx(o){if(g.has("start-all")||g.has("stop-all"))return;g.add(o),ro();let _=o==="start-all"?"全部启动":"全部停止";try{let c=await Y("POST",`/${o}`);if(c.status>=200&&c.status<300){let b=((c.json??{}).results??[]).filter((p)=>!p.ok);if(b.length>0){let p=b[0],x=`${p.title??p.id}：${p.error??"失败"}${p.detail?" — "+p.detail:""}`;W(`${_}：${b.length} 个节点失败（${x}）`,"warn",8000)}}else W(`${_}失败：${Q(c.json??{},c.status)}`,"error")}catch(c){W(`${_}失败：${Z(c)}`,"error")}finally{g.delete(o),ro(),ko()}}async function yx(){let o=L;if(!o)return;let _=jo.value.trim();if(!_){jo.focus();return}if(g.has("say"))return;g.add("say"),ro();try{let c=await Y("POST",`/nodes/${encodeURIComponent(o)}/say`,{text:_});if(c.status>=200&&c.status<300){if(L===o)jo.value="";await Xb(o),ko()}else W(`发送失败：${Q(c.json??{},c.status)}`,"error")}catch(c){W(`发送失败：${Z(c)}`,"error")}finally{g.delete("say"),ro()}}function rc(){if(__===null)return;__=null,window.clearTimeout(ep),e_.textContent="删除节点",Q_.hidden=!0,B_.checked=!1}function hn(o){return __!==null&&__.nodeId===o&&Date.now()<__.expireAt}function an(){window.clearTimeout(ep),ep=window.setTimeout(()=>{let o=__;if(!o||Date.now()<o.expireAt)return;rc()},h0+50)}function a1(){if(!__)return;__.expireAt=Date.now()+h0,an()}function U1(){let o=L;if(!o)return;if(hn(o)){let _=B_.checked;rc(),i1(o,_);return}__={nodeId:o,expireAt:Date.now()+h0},an(),B_.checked=!1,Q_.hidden=!1,e_.textContent="再点一次确认删除"}async function i1(o,_){let c=`del:${o}`;if(g.has(c))return;g.add(c),ro();try{let r=await Y("DELETE",`/nodes/${encodeURIComponent(o)}`,{deleteSession:_});if(r.status>=200&&r.status<300){let b=r.json??{};if(typeof b.sessionDeleteError==="string"&&b.sessionDeleteError)W(`节点已移入回收站，但删除 OpenCode 会话失败：${b.sessionDeleteError}`,"warn",8000);if(L===o)Ar();if(ko(),!E_.hidden)ar()}else W(`删除失败：${Q(r.json??{},r.status)}`,"error")}catch(r){W(`删除失败：${Z(r)}`,"error")}finally{g.delete(c),ro()}}function X0(){if(qo=null,n_=null,N_)N_.hidden=!0,N_.textContent=""}function fr(){if(!N_)return;N_.hidden=!n_,N_.textContent=n_??""}function R1(){let o=L;if(!o)return;let _=s?.nodes.find((c)=>c.id===o);if(!_)return;rc(),qo=o,n_=null,Zo.value=_.title,X_.value=_.prompt,f_(),ro(),Zo.focus()}function Qp(){if(qo===null)return;qo=null,n_=null,f_(),ro()}async function Fp(){let o=qo;if(!o)return;let _=`edit:${o}`;if(g.has(_))return;let c=Zo.value.trim();if(!c){n_="节点名称不能为空",fr(),ro(),Zo.focus();return}g.add(_),n_=null,fr(),ro();try{let r=await Y("PATCH",`/nodes/${encodeURIComponent(o)}`,{title:c,prompt:X_.value.trim()}),b=r.json?.node;if(r.status>=200&&r.status<300&&b&&b.id===o){if(qo===o)qo=null,n_=null;if(s){let p=s.nodes.map((x)=>x.id===o?{...x,title:b.title,prompt:b.prompt}:x);_c({...s,nodes:p})}ko()}else if(qo===o)n_=`保存失败：${Q(r.json??{},r.status)}`,fr()}catch(r){if(qo===o)n_=`保存失败：${Z(r)}`,fr()}finally{g.delete(_),ro()}}function Un(){if(!d_)return;d_.textContent=`回收站 (${a0})`,d_.title="打开回收站"}function C1(o){if(typeof o!=="number"||!Number.isFinite(o))return"";let _=new Date(o),c=(r)=>String(r).padStart(2,"0");return`${_.getFullYear()}-${c(_.getMonth()+1)}-${c(_.getDate())} ${c(_.getHours())}:${c(_.getMinutes())}:${c(_.getSeconds())}`}function G1(){E_.hidden=!1,z_(),ar()}function jp(){E_.hidden=!0}async function ar(){let o;try{o=await Y("GET","/trash")}catch(_){W(`读取回收站失败：${Z(_)}`,"error");return}if(!(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.items))){W(`读取回收站失败：${Q(o.json??{},o.status)}`,"error");return}wc=o.json.items,a0=wc.length,Un(),z_()}function z_(){if(!Uc)return;if(Uc.replaceChildren(),wc.length===0)Uc.append(S("bp-trash-empty","回收站是空的"));else for(let o of wc)Uc.append(g1(o));gb.disabled=so||wc.length===0,Ic.disabled=so}function g1(o){let _=S("bp-trash-item");_.dataset.trashId=o.id;let c=S("bp-trash-item-head"),r=X("bp-trash-item-title",o.title);r.title=o.title,c.append(r);let b=S("bp-trash-item-meta"),p=X("",`删除时间：${C1(o.deletedAt)}`);p.title=String(o.deletedAt);let x=X("",o.sessionId?"已绑定 OpenCode 会话":"未绑定会话");if(o.sessionId)x.title=o.sessionId;b.append(p,x);let T=S("bp-trash-item-actions"),k=P("恢复","bp-btn bp-btn-primary bp-sm");k.disabled=so,k.addEventListener("click",()=>void w1(o.id));let n=P("彻底删除","bp-btn bp-btn-danger bp-sm");return n.disabled=so,n.addEventListener("click",()=>void N1(o.id)),T.append(k,n),_.append(c,b,T),_}async function w1(o){if(so)return;so=!0,z_();try{let _=await Y("POST",`/trash/${encodeURIComponent(o)}/restore`);if(_.status>=200&&_.status<300)await ar(),ko();else W(`恢复失败：${Q(_.json??{},_.status)}`,"error")}catch(_){W(`恢复失败：${Z(_)}`,"error")}finally{so=!1,z_()}}async function N1(o){if(so)return;let _=Ic.checked;so=!0,z_();try{let c=await Y("DELETE",`/trash/${encodeURIComponent(o)}`,{deleteSession:_});if(c.status>=200&&c.status<300){let r=c.json??{};if(typeof r.sessionDeleteError==="string"&&r.sessionDeleteError)W(`节点已彻底删除，但删除 OpenCode 会话失败：${r.sessionDeleteError}`,"warn",8000);await ar(),ko()}else W(`彻底删除失败：${Q(c.json??{},c.status)}`,"error")}catch(c){W(`彻底删除失败：${Z(c)}`,"error")}finally{so=!1,z_()}}async function M1(){if(so||wc.length===0)return;let o=Ic.checked;so=!0,z_();try{let _=await Y("POST","/trash/empty",{deleteSession:o});if(_.status>=200&&_.status<300){let c=_.json??{},r=Array.isArray(c.sessionDeleteErrors)?c.sessionDeleteErrors.length:0;if(r>0)W(`回收站已清空：移除 ${c.removed??0} 个节点，删除 ${c.sessionsDeleted??0} 个会话，${r} 个会话删除失败`,"warn",8000);await ar(),ko()}else W(`清空回收站失败：${Q(_.json??{},_.status)}`,"error")}catch(_){W(`清空回收站失败：${Z(_)}`,"error")}finally{so=!1,z_()}}function $1(){if(!q_)return;q_.textContent=`收件箱 (${mx+qx})`,q_.title="打开收件箱（待处理的权限/表单与节点收件）"}function Ro(o){if(!Pc)return;Pc.textContent=o??"",Pc.hidden=!o}function I1(){Ro(null),Oo.hidden=!1,t0(),L0(),Rn()}function dp(){Oo.hidden=!0,Ro(null)}async function Rn(){if(Dp)return;Dp=!0;try{let[o,_]=await Promise.allSettled([Y("GET","/inbox"),Y("GET","/receipts")]),c=!1;if(o.status==="rejected"){let r=`读取收件箱失败：${Z(o.reason)}`;if(!Oo.hidden)Ro(r);else W(r,"error")}else{let r=o.value;if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.items))Nc=r.json.items,t0(),c=!0;else{let b=`读取收件箱失败：${Q(r.json??{},r.status)}`;if(!Oo.hidden)Ro(b);else W(b,"error")}}if(_.status==="rejected"){let r=`读取节点收件失败：${Z(_.reason)}`;if(!Oo.hidden)Ro(r)}else{let r=_.value;if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.receipts))Z_=r.json.receipts,L0();else if(c||!Oo.hidden){let b=`读取节点收件失败：${Q(r.json??{},r.status)}`;if(!Oo.hidden)Ro(b)}}}finally{Dp=!1}}function t0(){if(!F_)return;let o=JSON.stringify(Nc);if(o===Ix)return;if(Ix=o,F_.replaceChildren(),Nc.length===0){F_.append(S("bp-inbox-empty","收件箱是空的"));return}for(let _ of Nc)F_.append(P1(_))}function P1(o){let _=S("bp-inbox-item");_.dataset.inboxNodeId=o.nodeId;let c=S("bp-inbox-item-head"),r=X("bp-inbox-item-title",o.nodeTitle||o.nodeId);return r.title=o.nodeTitle||o.nodeId,c.append(r),_.append(c),_.append(o.kind==="permission"?On(o,o.nodeId):En(o,o.nodeId)),_}function u1(o){let _=o.numberLabel??(typeof o.nodeNumber==="number"&&o.nodeNumber>0?`N${o.nodeNumber}`:""),c=o.nodeTitle?`「${o.nodeTitle}」`:"";return`${_}${c}`.trim()||o.nodeId}function L0(){if(!ic)return;let o=JSON.stringify(Z_);if(o===Px)return;if(Px=o,wb)wb.textContent=`节点收件（${Z_.length}）`;if(ic.replaceChildren(),Z_.length===0){ic.append(S("bp-inbox-empty","没有待收件的节点消息"));return}for(let _ of Z_)ic.append(X1(_))}function X1(o){let _=S("bp-receipt-item");_.dataset.receiptId=o.id,_.dataset.kind=o.kind;let c=S("bp-inbox-item-head"),r=u1(o),b=X("bp-receipt-tag",o.kind==="answer"?"答":"定");b.title=o.kind==="answer"?"它在问你，等你回复":"它在等你知晓/确认";let p=X("bp-inbox-item-title",r);p.title=r,c.append(b,p);let x=S("bp-receipt-text",o.text||"（没有文本）");x.title=o.text||"",_.append(c,x);let T=g.has(`receipt:${o.id}`);if(o.kind==="answer"){let k=S("bp-receipt-actions"),n=document.createElement("textarea");n.className="bp-textarea bp-receipt-input",n.rows=1,n.placeholder="回复它…（Ctrl+Enter 发送）",n.setAttribute("aria-label",`回复 ${r}`),n.value=_0.get(o.id)??"";let E=P("回复","bp-btn bp-btn-primary bp-sm"),A=()=>{E.disabled=!n.value.trim()||g.has(`receipt:${o.id}`)};n.addEventListener("input",()=>{_0.set(o.id,n.value),A()});let i=()=>{if(E.disabled)return;t1(o,n,E)};E.addEventListener("click",i),n.addEventListener("keydown",(h)=>{if(h.key==="Enter"&&(h.ctrlKey||h.metaKey))h.preventDefault(),i()}),A(),k.append(n,E),_.append(k)}else{let k=S("bp-receipt-actions"),n=P("知道了","bp-btn bp-sm");n.disabled=T,n.addEventListener("click",()=>void L1(o,n)),k.append(n),_.append(k)}return _}function Cn(o){Z_=Z_.filter((_)=>_.id!==o),_0.delete(o),L0()}async function t1(o,_,c){let r=_.value.trim();if(!r)return;let b=`receipt:${o.id}`;if(g.has(b))return;g.add(b),c.disabled=!0;try{let p=await Y("POST",`/nodes/${encodeURIComponent(o.nodeId)}/receipts/reply`,{text:r});if(p.status>=200&&p.status<300)Cn(o.id),Ro(null),ko();else Ro(`回复失败：${Q(p.json??{},p.status)}`),c.disabled=!1}catch(p){Ro(`回复失败：${Z(p)}`),c.disabled=!1}finally{g.delete(b)}}async function L1(o,_){let c=`receipt:${o.id}`;if(g.has(c))return;g.add(c),_.disabled=!0;try{let r=await Y("POST",`/nodes/${encodeURIComponent(o.nodeId)}/receipts/ack`);if(r.status>=200&&r.status<300)Cn(o.id),Ro(null),ko();else Ro(`确认失败：${Q(r.json??{},r.status)}`),_.disabled=!1}catch(r){Ro(`确认失败：${Z(r)}`),_.disabled=!1}finally{g.delete(c)}}function V0(o){return o.label??`F${o.number}`}function Gn(){if(!v_)return;v_.textContent=`方案 (${D_.length})`,v_.title="打开待确认方案（提案节点提出的新建 / 修改 / 删除）"}function M_(o){if(!uc)return;uc.textContent=o??"",uc.hidden=!o}function Kx(){M_(null),Po.hidden=!1,r_(),tb(!0)}function Bp(){Po.hidden=!0,M_(null)}async function tb(o=!1){if(Hp)return;Hp=!0;try{let _=await Y("GET","/proposals");if(_.status>=200&&_.status<300&&_.json&&Array.isArray(_.json.proposals))gn(_.json.proposals);else if(!Po.hidden)M_(`读取方案失败：${Q(_.json??{},_.status)}`)}catch(_){if(!Po.hidden)M_(`读取方案失败：${Z(_)}`)}finally{Hp=!1}}function gn(o){let _=new Set(o.map((r)=>r.id));for(let r of[...$_.keys()])if(!_.has(r))$_.delete(r);let c=JSON.stringify(o);if(c===fb)return;if(fb=c,D_=o,Gn(),Po&&!Po.hidden)r_();if(s)C0(Pb())}function r_(){if(!Rc)return;if(Rc.replaceChildren(),D_.length===0){Rc.append(S("bp-inbox-empty","没有待确认的方案"));return}for(let o of D_)Rc.append(W1(o))}function sx(o,_){if(!_)return"";let c=o.items.find((p)=>p.key===_);if(c)return`${c.kind==="new"?"方案项":"节点"} ${c.key}${c.name?`「${c.name}」`:""}`;let r=R0(_),b=r!==null?(s?.nodes??[]).find((p)=>p.number===r):void 0;return b?`${b.numberLabel??`N${b.number??0}`}「${b.title}」`:_}function Jx(o){return`${o.numberLabel??(o.nodeNumber!==void 0?`N${o.nodeNumber}`:"")}「${o.name??o.targetTitle??""}」`.trim()}function V1(o){let _=S("bp-proposal-items");for(let c of o.items??[]){let r=S("bp-proposal-item");r.dataset.kind=c.kind;let b=S("bp-proposal-item-main");if(c.kind==="new"){let p=c.after?` · 接在 ${sx(o,c.after)}`:" · 接在提案节点下";b.append(X("bp-proposal-kind","新建"),X("bp-proposal-item-name",Jx(c)),X("bp-agent-badge",`[${c.type??uo}]`)),r.append(b,S("bp-proposal-item-sub",`${(c.description??"").trim()||"（无描述）"}${p}`))}else if(c.kind==="edit"){let p=c.targetTitle??c.name??"",x=c.after?` · 改接在 ${sx(o,c.after)}`:"";b.append(X("bp-proposal-kind","修改"),X("bp-proposal-item-name",`${c.numberLabel??""}「${p}」 →「${c.name??""}」`),X("bp-agent-badge",`[${c.type??uo}]`)),r.append(b,S("bp-proposal-item-sub",`${(c.description??"").trim()||"（无描述）"}${x}`))}else b.append(X("bp-proposal-kind","删除"),X("bp-proposal-item-name",Jx({...c,name:c.targetTitle??c.name}))),r.append(b);_.append(r)}return _}function W1(o){let _=S("bp-proposal-card");_.dataset.proposalId=o.id;let c=S("bp-proposal-head"),r=o.proposerNumber!==void 0?`N${o.proposerNumber}「${o.proposerTitle??""}」`:o.proposerTitle??o.proposerNodeId,b=S("bp-proposal-title",`方案 ${V0(o)} · 由 ${r} 提出`);b.title=b.textContent??"",c.append(b),_.append(c);let p=$_.get(o.id);if(p){if(_.append(K1(o,p)),p.error)_.append(S("bp-proposal-error",p.error));return _}let x=S("bp-proposal-actions"),T=g.has(`proposal:${o.id}`),k=P("编辑","bp-btn bp-sm");k.disabled=T,k.title="改名字/简介/类型/接在谁后面，撤掉某项，或添加新节点",k.addEventListener("click",()=>D1(o));let n=P("确认","bp-btn bp-btn-primary bp-sm");n.disabled=T,n.addEventListener("click",()=>void Zx(o,"confirm"));let E=P("拒绝","bp-btn bp-btn-danger bp-sm");return E.disabled=T,E.addEventListener("click",()=>void Zx(o,"reject")),x.append(k,n,E),_.append(x),_.append(V1(o)),_}function D1(o){let _={items:(o.items??[]).map((c)=>({key:c.key,kind:c.kind,...c.nodeId?{nodeId:c.nodeId}:{},...c.nodeNumber!==void 0?{nodeNumber:c.nodeNumber}:{},name:c.kind==="delete"?c.targetTitle??c.name??"":c.name??"",type:c.type??"",description:c.description??"",after:c.after??""})),error:null,busy:!1};$_.set(o.id,_),M_(null),r_()}function H1(o){$_.delete(o),M_(null),r_()}function z1(o){let _=new Set(o.map((c)=>c.key));for(let c=1;;c+=1){let r=`n${c}`;if(!_.has(r))return r}}function y1(o){let _=$_.get(o);if(!_||_.busy)return;let c=Array.isArray(j)&&j.length>0?j[0].id:uo;_.items.push({key:z1(_.items),kind:"new",name:"",type:c,description:"",after:""}),_.error=null,r_()}function Yx(o,_){let c=$_.get(o);if(!c||c.busy)return;let[r]=c.items.splice(_,1);if(r&&r.kind==="new"){for(let b of c.items)if(b.after===r.key)b.after=""}c.error=null,r_()}function K1(o,_){let c=S("bp-proposal-editor"),r=_.items,b=r.filter((h)=>h.kind==="new").map((h)=>h.key),p=(s?.nodes??[]).filter((h)=>!o.directory||(h.directory??pc)===o.directory),x=_.items.length!==(o.items??[]).length,T=S("bp-proposal-editor-head");T.append(S("bp-proposal-hint","可改名字、简介、类型、接在谁后面；「撤除」删掉这一项；保存后生效（方案仍待确认）。"));let k=S("bp-proposal-actions"),n=P(_.busy?"保存中…":"保存方案","bp-btn bp-btn-primary bp-sm");n.disabled=_.busy,n.addEventListener("click",()=>void J1(o,_));let E=P("取消","bp-btn bp-sm");if(E.disabled=_.busy,E.addEventListener("click",()=>H1(o.id)),k.append(n,E),T.append(k),c.append(T),r.length===0)c.append(S("bp-inbox-empty","方案里没有项了，添加一个或取消编辑"));r.forEach((h,u)=>{let $=S("bp-proposal-edit-item");$.dataset.kind=h.kind;let t=S("bp-proposal-item-main"),J=h.kind==="new"?"新建":h.kind==="edit"?"修改":"删除";if(t.append(X("bp-proposal-kind",J)),h.kind==="delete"){t.append(X("bp-proposal-item-name",`${h.nodeNumber!==void 0?`N${h.nodeNumber} `:""}「${h.name}」`));let D=P("撤除","bp-btn bp-btn-danger bp-sm");D.disabled=_.busy,D.addEventListener("click",()=>Yx(o.id,u)),t.append(D),$.append(t),c.append($);return}if(h.kind==="edit"&&h.nodeNumber!==void 0)t.append(X("bp-proposal-item-name",`N${h.nodeNumber}`));else if(h.kind==="new"&&h.key)t.append(X("bp-proposal-item-key",`方案项 ${h.key}`));let B=P("撤除","bp-btn bp-btn-danger bp-sm");B.disabled=_.busy,B.title="从方案里撤掉这一项",B.addEventListener("click",()=>Yx(o.id,u)),t.append(B),$.append(t);let z=S("bp-proposal-edit-grid"),H=document.createElement("input");H.type="text",H.className="bp-input",H.placeholder="名字",H.value=h.name,H.disabled=_.busy,H.setAttribute("aria-label","名字"),H.addEventListener("input",()=>{h.name=H.value}),z.append(ao("名字",H));let F=document.createElement("select");F.className="bp-input",F.disabled=_.busy,F.setAttribute("aria-label","类型");let Co=[...Array.isArray(j)?j:[]];if(h.type&&!Co.some((D)=>D.id===h.type))Co.unshift({id:h.type,name:h.type});if(Co.length===0)Co.push({id:h.type||uo,name:h.type||uo});for(let D of Co){let y=document.createElement("option");y.value=D.id,y.textContent=ub(D),F.append(y)}F.value=h.type||Co[0].id,h.type=F.value,F.addEventListener("change",()=>{h.type=F.value}),z.append(ao("类型",F));let Ao=document.createElement("input");Ao.type="text",Ao.className="bp-input",Ao.placeholder="简介（不超过 25 字）",Ao.value=h.description,Ao.disabled=_.busy,Ao.setAttribute("aria-label","简介"),Ao.addEventListener("input",()=>{h.description=Ao.value}),z.append(ao("简介",Ao));let oo=document.createElement("select");oo.className="bp-input",oo.disabled=_.busy,oo.setAttribute("aria-label","接在谁后面");let Go=document.createElement("option");Go.value="",Go.textContent=h.kind==="edit"?"不改父节点":"接在提案节点下（默认）",oo.append(Go);for(let D of b){if(D===h.key)continue;let y=r.find((R)=>R.key===D),C=document.createElement("option");C.value=D,C.textContent=`方案项 ${D}${y?.name?`「${y.name}」`:""}`,oo.append(C)}for(let D of p){if(h.kind==="edit"&&D.id===h.nodeId)continue;let y=D.numberLabel??(typeof D.number==="number"?`N${D.number}`:D.id),C=document.createElement("option");C.value=y,C.textContent=`${y}「${D.title}」`,oo.append(C)}if(h.after&&![...oo.options].some((D)=>D.value===h.after)){let D=document.createElement("option");D.value=h.after;let y=R0(h.after),C=y!==null?p.find((R)=>R.number===y):p.find((R)=>R.id===h.after);D.textContent=C?`${C.numberLabel??`N${C.number??0}`}「${C.title}」`:h.after,oo.append(D)}oo.value=h.after,oo.addEventListener("change",()=>{h.after=oo.value}),z.append(ao(h.kind==="edit"?"改接在":"接在",oo)),$.append(z),c.append($)});let A=P("+ 添加节点项","bp-btn bp-sm");A.disabled=_.busy,A.addEventListener("click",()=>y1(o.id));let i=S("bp-proposal-actions");if(i.append(A),x)i.append(X("bp-proposal-dirty","有改动未保存"));return c.append(i),c}function s1(o){return o.items.map((_)=>{let c={key:_.key,kind:_.kind};if(_.nodeId)c.nodeId=_.nodeId;if(_.nodeNumber!==void 0)c.nodeNumber=_.nodeNumber;if(_.kind==="delete")return c;if(c.name=_.name.trim(),c.type=_.type,c.description=_.description.trim(),_.after)c.after=_.after;return c})}async function J1(o,_){if(_.busy)return;_.busy=!0,_.error=null,r_();try{let c=await Y("PATCH",`/proposals/${encodeURIComponent(o.id)}`,{items:s1(_)});if(c.status>=200&&c.status<300&&c.json?.ok===!0&&c.json.proposal){$_.delete(o.id);let r=c.json.proposal;fb="",gn(D_.map((b)=>b.id===o.id?r:b)),W(`方案 ${V0(r)} 已保存`,"ok",3000),tb(!0),ko()}else _.busy=!1,_.error=`保存失败：${Q(c.json??{},c.status)}`,r_()}catch(c){_.busy=!1,_.error=`保存失败：${Z(c)}`,r_()}}async function Zx(o,_){let c=`proposal:${o.id}`;if(g.has(c))return;g.add(c),$_.delete(o.id),M_(null),r_();let r=_==="confirm"?"确认":"拒绝";try{let b=await Y("POST",`/proposals/${encodeURIComponent(o.id)}/${_}`);if(b.status>=200&&b.status<300&&b.json?.ok===!0){let p=Array.isArray(b.json.created)?b.json.created.length:0,x=Array.isArray(b.json.updated)?b.json.updated.length:0,T=Array.isArray(b.json.deleted)?b.json.deleted.length:0,k=_==="confirm"?`（新建 ${p} · 修改 ${x} · 删除 ${T}）`:"";if(W(`方案 ${V0(o)} 已${r}${k}`,"ok",5000),D_=D_.filter((n)=>n.id!==o.id),fb="",Gn(),!Po.hidden)r_();if(s)C0(Pb());tb(!0),w0(!0),ko()}else M_(`${r}失败：${Q(b.json??{},b.status)}`)}catch(b){M_(`${r}失败：${Z(b)}`)}finally{if(g.delete(c),!Po.hidden)r_()}}var S0=20;function wn(o){let _=o&&typeof o==="object"?o:{},c=_.defaultModel&&typeof _.defaultModel==="object"?_.defaultModel:null,r=Array.isArray(_.templates)?_.templates:[];return{defaultAgent:typeof _.defaultAgent==="string"&&_.defaultAgent?_.defaultAgent:uo,defaultModel:c&&typeof c.providerID==="string"&&typeof c.id==="string"?{providerID:c.providerID,id:c.id,...c.variant?{variant:c.variant}:{}}:null,templates:r.filter((b)=>b&&typeof b.name==="string"&&typeof b.prompt==="string").map((b)=>({name:b.name,prompt:b.prompt}))}}function W0(o=!1){if(dc)return dc;if(p_&&!o)return Promise.resolve();return dc=(async()=>{try{let _=await Y("GET","/settings");if(_.status>=200&&_.status<300&&_.json&&_.json.settings&&typeof _.json.settings==="object")p_=wn(_.json.settings)}catch{}finally{dc=null}})(),dc}function Gc(){if(!Lc)return;Lc.hidden=!t_,Lc.textContent=t_??""}function bc(){if(!o_)return;let o=o_.querySelectorAll(".bp-template-row").length;Nb.disabled=Fo||o>=S0,Sr.disabled=Fo,Sr.textContent=Fo?"保存中…":"保存",Cc.disabled=Fo;for(let _ of o_.querySelectorAll("input, textarea, button"))_.disabled=Fo;o_.classList.toggle("bp-pending-busy",Fo)}function Nn(o){Bo.replaceChildren();let _=Array.isArray(j)?j:null;if(_&&_.length>0){Bo.disabled=!1;for(let c of _){let r=document.createElement("option");r.value=c.id,r.textContent=ub(c),r.title=`节点类型（OpenCode agent）：${c.id}`,Bo.append(r)}}else Bo.disabled=!0;if(!_||!_.some((c)=>c.id===o)){let c=document.createElement("option");c.value=o,c.textContent=w_!==null&&!_?`${o}（列表加载失败）`:o,Bo.append(c)}Bo.value=o}function Mn(o){Uo.replaceChildren();let _=document.createElement("option");_.value="",_.textContent="跟随 OpenCode（不设置）",Uo.append(_);let c=Array.isArray(no)?no:null;if(c){Uo.disabled=!1;for(let b of c){let p=document.createElement("option");p.value=Dc(b),p.textContent=G0(b),p.title=`${b.providerID}/${b.id}`,Uo.append(p)}}else Uo.disabled=!0,_.textContent=g_!==null?"模型列表加载失败":"加载模型列表中…";let r=o?Dc(o):"";if(o&&!H_(o)){let b=document.createElement("option");if(b.value=r,b.textContent=`${o.providerID} / ${o.id}`,Array.isArray(no))b.title="这个模型不在当前列表里，新建节点时会回落到 OpenCode 默认模型";Uo.append(b)}if(Uo.value=r,Uo.value!==r)Uo.value="";$n(o?.variant??"")}function $n(o=""){let _=y_(Uo.value),c=H_(_),r=c&&Array.isArray(c.variants)?c.variants:[];mo.replaceChildren();let b=document.createElement("option");b.value="",b.textContent="默认",mo.append(b);for(let p of r){let x=document.createElement("option");x.value=p.id,x.textContent=p.id,mo.append(x)}if(o&&!r.some((p)=>p.id===o)){let p=document.createElement("option");p.value=o,p.textContent=o,mo.append(p)}mo.value=o,mo.disabled=!_||!c||r.length===0&&!o}function In(){let o=y_(Uo.value);if(!o)return null;let _=mo.value||void 0;return _?{...o,variant:_}:o}function Pn(){Nn(Bo.value||$0()),Mn(In())}function un(o="",_=""){let c=S("bp-template-row"),r=S("bp-template-row-head"),b=document.createElement("input");b.type="text",b.className="bp-input bp-template-name",b.placeholder="模板名称",b.maxLength=80,b.autocomplete="off",b.value=o,b.setAttribute("aria-label","模板名称");let p=P("删除","bp-btn bp-btn-danger bp-sm");p.title="删除这条模板（保存后生效）",p.addEventListener("click",()=>{c.remove(),bc()}),r.append(b,p);let x=document.createElement("textarea");return x.className="bp-textarea bp-template-prompt",x.rows=3,x.placeholder="模板内容：选中后原样填入新节点的「任务描述」，仍可修改",x.value=_,x.setAttribute("aria-label","模板内容"),c.append(r,x),c}function Y1(){o_.querySelector(".bp-trash-empty")?.remove();let o=un();o_.append(o),bc(),o.querySelector(".bp-template-name")?.focus()}function Z1(){let o=p_??{defaultAgent:uo,defaultModel:null,templates:[]};if(Nn(o.defaultAgent),Mn(o.defaultModel),o_.replaceChildren(),o.templates.length===0)o_.append(S("bp-trash-empty","还没有模板。点「添加模板」新建一条。"));else for(let _ of o.templates)o_.append(un(_.name,_.prompt));bc()}async function Q1(){if(t_=null,Gc(),Ko.hidden=!1,Fo=!0,bc(),await W0(!0),Fo=!1,Ko.hidden)return;if(!p_){t_="读取设置失败：服务不可用",Gc(),bc();return}if(Z1(),!xb||g_!==null)g0(!0);if(!nb||w_!==null)M0(!0)}function mp(){if(Fo)return;Ko.hidden=!0}function F1(){let o=[];for(let _ of o_.querySelectorAll(".bp-template-row")){let c=(_.querySelector(".bp-template-name")?.value??"").trim(),r=_.querySelector(".bp-template-prompt")?.value??"";o.push({name:c,prompt:r})}return{defaultAgent:Bo.value||$0(),defaultModel:In(),templates:o}}async function j1(){if(Fo)return;let o=F1(),_=o.templates.filter((c)=>c.name||c.prompt.trim());if(_.length>S0){t_=`模板最多 ${S0} 条（当前 ${_.length} 条）`,Gc();return}Fo=!0,t_=null,Gc(),bc();try{let c=await Y("PATCH","/settings",{defaultAgent:o.defaultAgent,defaultModel:o.defaultModel,templates:_});if(c.status>=200&&c.status<300&&c.json?.settings&&typeof c.json.settings==="object"){p_=wn(c.json.settings),Ko.hidden=!0,W("设置已保存","ok",3000);return}t_=`保存失败：${Q(c.json??{},c.status)}`,Gc()}catch(c){t_=`保存失败：${Z(c)}`,Gc()}finally{Fo=!1,bc()}}function Qx(){eo.replaceChildren();let o=document.createElement("option");o.value="",o.textContent="不使用模板",eo.append(o);let _=p_?.templates??[];for(let c=0;c<_.length;c+=1){let r=document.createElement("option");r.value=String(c),r.textContent=_[c].name,r.title=_[c].prompt,eo.append(r)}eo.disabled=_.length===0,eo.value=""}function d1(){let o=p_?.templates?.[Number(eo.value)];if(!o)return;C_.value=o.prompt}function Fx(){if(Xn(),Qo.value="",C_.value="",vr.textContent="新建节点",rn(),B1(),V_.value="",Qx(),Lx(),Wx(),yo.hidden=!1,window.setTimeout(()=>Qo.focus(),0),!xb||g_!==null)g0(!0);if(!nb||w_!==null)M0(!0);if(!p_)W0().then(()=>{if(yo.hidden)return;if(hr===null)Wx();if(cc.key===""&&cc.variant==="")Lx();if(eo.value==="")Qx()})}function lr(){yo.hidden=!0}function Xn(){m_.hidden=!0,m_.textContent=""}function qp(o){m_.hidden=!1,m_.textContent=o}function B1(){let o=[...s?.nodes??[]].sort((r,b)=>r.createdAt-b.createdAt);V_.replaceChildren();let _=document.createElement("option");_.value="",_.textContent="无（独立节点）",V_.append(_);let{placed:c}=i0(o);for(let r of o){let b=document.createElement("option");b.value=r.id;let p=c.get(r.id)?.depth??0;b.textContent=`${"  ".repeat(p)}${p>0?"↳ ":""}${r.title}`,V_.append(b)}}async function vp(){if(g.has("create"))return;let o=Qo.value.trim();if(!o){qp("请填写节点名称"),Qo.focus();return}Xn(),g.add("create"),Er.disabled=!0;try{let _={title:o,prompt:C_.value.trim(),parentId:V_.value||null,directory:Do.value||Wo||pc},c=r1();if(c)_.agent=c;let r=eT();if(r)_.model=r;let b=await Y("POST","/nodes",_),p=b.json&&b.json.node&&typeof b.json.node.id==="string"?b.json.node.id:null;if(b.status>=200&&b.status<300&&p){lr();let x=b.json.node,T=s?.nodes??[],k=T.some((n)=>n.id===p)?T:[...T,{...x,status:x.status??"idle"}];_c({nodes:k,liveCount:s?.liveCount??0}),E0(p),ko()}else qp(`创建失败：${Q(b.json??{},b.status)}`)}catch(_){qp(`创建失败：${Z(_)}`)}finally{g.delete("create"),Er.disabled=!1}}sT();})();
