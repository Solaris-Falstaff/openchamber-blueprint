(()=>{var M="openchamber.sdk",I=1;var or=`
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
`;function rx(o){let _=o.documentElement;if(_.hasAttribute("data-oc-scrollbar-activity"))return;_.setAttribute("data-oc-scrollbar-activity","");let c=new WeakMap;o.addEventListener("scroll",(p)=>{let b=p.target===o?_:p.target;if(!(b instanceof Element))return;if(!b.hasAttribute("data-oc-scrolling"))b.setAttribute("data-oc-scrolling","");let r=c.get(b);if(r!==void 0)clearTimeout(r);c.set(b,setTimeout(()=>{c.delete(b),b.removeAttribute("data-oc-scrolling")},1000))},{capture:!0,passive:!0})}var mn=`(${rx.toString()})(document);`;var _r=128,cr=65536;var zp=128;var Hp=65536;var D_=1024;var dc=1024;class a extends Error{code;constructor(o,_){super(_);this.name="HostRequestError",this.code=o}}var e=(o,_=1024)=>{if(!o.trim()||o.length>_)throw new a("HOST_REJECTED",`Identity must contain 1 to ${_} characters.`)};var xx=8000,Tx=192000,nx=120000;var qn=(o)=>{let _=[],c=0,p=0;return{push:(b)=>{_.push(b),p+=b.length;while(p-c>o&&_.length>1){let r=_.shift();p-=r?.length??0,c=0}},pull:(b)=>{let r=0;while(r<b.length&&_.length>0){let T=_[0],f=Math.min(b.length-r,T.length-c);if(b.set(T.subarray(c,c+f),r),r+=f,c+=f,c>=T.length)_.shift(),p-=T.length,c=0}b.fill(0,r)},clear:()=>{_.length=0,c=0,p=0}}},fx=({isEnabled:o,envelope:_,nextId:c,send:p,postClose:b})=>{let r=null;return{open:async()=>{if(r)throw new a("HOST_REJECTED","The microphone is already open in this frame.");if(!o())throw new a("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let n=globalThis.AudioContext;if(!(n instanceof Function))throw new a("UNSUPPORTED","This frame has no Web Audio.");let S=new n;if(S.sampleRate<xx||S.sampleRate>Tx)throw S.close().catch(()=>{return}),new a("UNSUPPORTED",`Audio at ${S.sampleRate} Hz is not supported.`);let A=S.state==="suspended"?S.resume().catch(()=>{return}):void 0,R=qn(Math.round(S.sampleRate/4)),U=S.createScriptProcessor(1024,1,1);U.onaudioprocess=(F)=>R.pull(F.outputBuffer.getChannelData(0));let i=S.createMediaStreamDestination();U.connect(i);let N=new Set,u={queue:R,endedListeners:N,release:()=>{U.onaudioprocess=null,U.disconnect(),R.clear();for(let F of i.stream.getTracks())F.stop();S.close().catch(()=>{return})}};r=u;try{let F=await p({..._,type:"microphone-open",id:c(),payload:{sampleRate:S.sampleRate}},nx);if(!F||!("opened"in F)||F.opened!==!0)throw new a("HOST_REJECTED","Host did not open the microphone.");if(await A,r!==u)throw new a("DISCONNECTED","The microphone closed while it was opening.")}catch(F){if(r===u)r=null;throw u.release(),b(),F}return{stream:i.stream,close:()=>{if(r!==u)return;r=null,u.release(),b()},onEnded:(F)=>{return N.add(F),()=>{N.delete(F)}}}},handleMessage:(n)=>{if(n.type==="microphone-audio"){r?.queue.push(n.payload.samples);return}let S=r;if(!S)return;r=null,S.release();for(let A of S.endedListeners)try{A(n.payload.reason)}catch(R){console.error(R)}},release:()=>{if(!r)return;b(),r.release(),r=null}}};var Sx=/^[a-z][a-z0-9-]{0,39}$/;var Ox=(o)=>Object(o)===o&&!Array.isArray(o),pr=(o,_)=>Object.keys(o).every((c)=>_.includes(c)),kx=(o)=>String(o)===o&&o.length>=1&&o.length<=60,Ex=(o)=>String(o)===o&&o.length>=1&&o.length<=80,Ax=(o)=>{if(!Array.isArray(o)||o.length>4)return!1;let _=new Set;for(let c of o){if(!Ox(c)||!Sx.test(c.id)||!kx(c.label))return!1;if(c.disabled!==void 0&&c.disabled!==!0&&c.disabled!==!1)return!1;if(_.has(c.id))return!1;if(_.add(c.id),c.kind==="button"){if(!pr(c,["kind","id","label","disabled"]))return!1;continue}if(c.kind!=="select"||!pr(c,["kind","id","label","value","options","disabled"]))return!1;if(!Ex(c.value)||!Array.isArray(c.options)||c.options.length<1||c.options.length>16)return!1;let p=new Set;for(let b of c.options){if(!Ox(b)||!pr(b,["value","label"])||!Ex(b.value)||!kx(b.label)||p.has(b.value))return!1;p.add(b.value)}if(!p.has(c.value))return!1}return!0};var Dp=60,hx=(o)=>{if(o===null||o===void 0)return{ok:!0,summary:null};if(typeof o!=="string")return{ok:!1,message:`Status summary must be a string of 1 to ${Dp} characters, or null.`};let _=o.trim();if(_.length===0)return{ok:!0,summary:null};if(_.length>Dp)return{ok:!1,message:`Status summary must be at most ${Dp} characters.`};return{ok:!0,summary:_}},Ux=(o,_,c,p)=>({setStatusSummary:(b)=>{let r=p();if(r===void 0)return c("UNSUPPORTED","This host does not support status summaries.");let T=hx(b);if(!T.ok)return c("HOST_REJECTED",T.message);return o({channel:M,v:I,type:"status-summary",id:_(),payload:{summary:T.summary,scope:r}})}});var ax=["{id}","{segment}","{segments+}"];var pk=new Set(ax);var Rx=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var fk=new Set(Rx);var Kp=20000000,yp=256;var br=(o)=>("bytes"in o)?o.bytes.byteLength:o.content.length,Cx=(o,_)=>{if(o.path!==_.path||o.readOnly!==_.readOnly)return!1;if(o.encoding==="text"||_.encoding==="text")return o.encoding==="text"&&_.encoding==="text"&&o.content===_.content;if(o.bytes.byteLength!==_.bytes.byteLength)return!1;for(let c=0;c<o.bytes.byteLength;c+=1)if(o.bytes[c]!==_.bytes[c])return!1;return!0};var ix=128,Gx=256,wx=86400000,gx=(o,_)=>String(o)===o&&o.length>0&&o.length<=_,rr=(o)=>o!==null&&o!==void 0&&Object(o)===o&&gx(o.providerID,ix)&&gx(o.modelID,Gx),Tf=(o)=>Boolean(o&&"model"in o&&(o.model===null||rr(o.model))),Nx=(o,_,c,p)=>({pickModel:async(b={})=>{if(!p())return c("UNSUPPORTED","This OpenChamber cannot show its model picker to extensions.");let r=b.current;if(r!==void 0&&!rr(r))return c("HOST_REJECTED","current needs a providerID and a modelID.");let T=await o({channel:M,v:I,type:"pick-model",id:_(),payload:r?{current:{providerID:r.providerID,modelID:r.modelID}}:{}},wx);if(!Tf(T))return c("HOST_REJECTED","Host did not return a model choice.");return T.model}});var xr=120,Tr=500,nr=128,$x=(o)=>Boolean(o&&"delivered"in o&&(o.delivered===!0||o.delivered===!1&&("reason"in o)&&o.reason==="extension-disabled")),Mx=(o,_,c,p)=>({notify:async(b)=>{if(!p())return c("UNSUPPORTED","This host does not support extension notifications.");let r=b.title.trim();if(!r||r.length>xr)return c("HOST_REJECTED",`Notification title must contain 1 to ${xr} characters.`);let T={title:r};if(b.body!==void 0){let k=b.body.trim();if(!k||k.length>Tr)return c("HOST_REJECTED",`Notification body must contain 1 to ${Tr} characters.`);T.body=k}if(b.tag!==void 0){let k=b.tag.trim();if(!k||k.length>nr)return c("HOST_REJECTED",`Notification tag must contain 1 to ${nr} characters.`);T.tag=k}if(b.showWhenFocused!==void 0)T.showWhenFocused=b.showWhenFocused;let f=await o({channel:M,v:I,type:"notify",id:_(),payload:T});if(!$x(f))return c("HOST_REJECTED","Host did not return a notification result.");return f}});var Ix=/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;var nf=new Set(["prototype","constructor"]),tp=(o)=>o!==null&&o!==void 0&&Object(o)!==o&&String(o)===o,fr=(o)=>o===!0||o===!1,ff=(o)=>tp(o)||Number.isFinite(o)||fr(o);var hc=(o)=>tp(o)&&Ix.test(o)&&!nf.has(o);var Px=(o)=>{if(o===null||o===void 0||Array.isArray(o)||Object(o)!==o)return!1;let _=Object.getPrototypeOf(o);return _===null||_===Object.prototype},Uc=(o)=>{if(!Px(o))return!1;let _=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,c])=>c.enumerable);if(_.length>32)return!1;if(!_.every(([c,p])=>("value"in p)&&hc(c)&&ff(p.value)))return!1;return new TextEncoder().encode(JSON.stringify(o)).byteLength<=65536},Or=(o)=>{if(!Px(o))return!1;let _=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,c])=>c.enumerable);for(let[c,p]of _){if(!("value"in p))return!1;if(c==="options"){if(p.value!==void 0&&!Uc(p.value))return!1}else if(c==="unset"){if(p.value!==void 0){if(!Array.isArray(p.value)||p.value.length>32)return!1;if(!p.value.every((b)=>tp(b)&&hc(b)))return!1}}else if(c==="replace"){if(p.value!==void 0&&!fr(p.value))return!1}else return!1}return!0},Of=(o)=>Array.isArray(o)&&o.length<=32&&o.every((_)=>tp(_)&&hc(_)),Jp=(o)=>Boolean(o&&"kind"in o&&o.kind==="opencode-plugin-options"&&Uc(o.options)&&Of(o.secretsSet)&&(o.applied===void 0||fr(o.applied)));var Xx={channel:M,v:I},ux=(o)=>o.applied===void 0?{options:o.options,secretsSet:o.secretsSet}:{options:o.options,secretsSet:o.secretsSet,applied:o.applied},kf=(o)=>{if(Array.isArray(o))return!1;let _=Object.getPrototypeOf(o);return _===null||_===Object.prototype},Ef=(o)=>Object(o)!==o&&String(o)===o,Vx=({send:o,nextId:_,refuse:c,hostSupportsOptions:p,emit:b})=>{let r=new Set,T=null;return{calls:{getOpenCodePluginOptions:async()=>{if(!p())return c("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");let k=await o({...Xx,type:"opencode-plugin-options-get",id:_()});if(!Jp(k))return c("HOST_REJECTED","Host did not return OpenCode plugin options.");return ux(k)},setOpenCodePluginOptions:async(k,n)=>{if(!p())return c("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");if(!Uc(k))return c("HOST_REJECTED","Plugin options must be a bounded JSON object with safe keys.");let S={options:k};if(n!==void 0){if(n===null||Object(n)!==n||!kf(n))return c("HOST_REJECTED","Plugin options update settings must be a plain object.");let R=Object.entries(Object.getOwnPropertyDescriptors(n)).filter(([,U])=>U.enumerable);for(let[U,i]of R)if(!("value"in i)||U!=="unset"&&U!=="replace")return c("HOST_REJECTED","Plugin options update only supports unset and replace.");if(n.unset!==void 0)S.unset=n.unset;if(n.replace!==void 0)S.replace=n.replace}if(!Or(S))return c("HOST_REJECTED","Plugin options update is invalid.");let A=await o({...Xx,type:"opencode-plugin-options-set",id:_(),payload:S});if(!Jp(A))return c("HOST_REJECTED","Host did not return updated OpenCode plugin options.");return ux(A)},onOpenCodePluginOptions:(k)=>{if(r.add(k),T)k(T);return()=>{r.delete(k)}}},push:({payload:k})=>{if(!Uc(k.options)||!Array.isArray(k.secretsSet)||!k.secretsSet.every((S)=>Ef(S)&&hc(S)))return;let n=k.applied===void 0?{options:k.options,secretsSet:k.secretsSet}:{options:k.options,secretsSet:k.secretsSet,applied:k.applied};T=n,b(r,n)},dispose:()=>{r.clear(),T=null}}};var Lx=(o,_)=>{let c=(b)=>{o.add(b);let r=_();if(r)b(r);return()=>{o.delete(b)}};return{onReady:c,onLocale:(b)=>{let r=null;return c((T)=>{if(T.locale===r)return;r=T.locale,b(T.locale)})}}};var Wx=/^[A-Za-z0-9_-]{1,80}$/;var zx=["left","right","top","bottom"];var Hx=(o,_=0,c={remaining:16000})=>{if(--c.remaining<0||_>=32)return!1;if(o===null)return!0;let p=Array.isArray(o)?o:Object(o)===o?Object.values(o):[];for(let b of p)if(!Hx(b,_+1,c))return!1;return!0},kr=(o)=>{if(o===null||o===!0||o===!1)return!0;if(Array.isArray(o))return Object.keys(o).every((_)=>/^(0|[1-9]\d*)$/.test(_)&&Number(_)<o.length)&&o.every(kr);if(Object(o)===o){let _=Object.getPrototypeOf(o);return(_===null||_===Object.prototype)&&Object.values(o).every(kr)}return String(o)===o||Number.isFinite(o)},Er=(o)=>{try{if(String(o.id)!==o.id||!Wx.test(o.id)||!Number.isFinite(o.anchor.x)||Math.abs(o.anchor.x)>1e5||!Number.isFinite(o.anchor.y)||Math.abs(o.anchor.y)>1e5||!Number.isFinite(o.anchor.width)||!Number.isFinite(o.anchor.height)||o.anchor.width<=0||o.anchor.height<=0||o.anchor.width>1e5||o.anchor.height>1e5||!Number.isInteger(o.width)||o.width<160||o.width>640||!Number.isInteger(o.height)||o.height<48||o.height>480||o.side!==void 0&&!zx.includes(o.side)||o.focus!==void 0&&o.focus!==!0&&o.focus!==!1||!Hx(o.data)||!kr(o.data))return!1;return JSON.stringify(o.data).length<=16000}catch{return!1}},Sr=(o)=>o?.surface==="block"&&o.block?.placement==="popover"?o.block.name:null,Dx=(o,_)=>(c)=>{if(!("key"in c)||c.key!=="Escape")return;let p=o(),b=p?.surface==="popover"?p.popover?.id:Sr(p);if(!b)return;c.preventDefault(),_(b)};var Kx=/^[0-9a-f]{7,64}$/i,yx=(o)=>Kx.test(o),Ar=255,tx=(o,_,c)=>({openSurface:(p,b)=>o({channel:M,v:I,type:"open-surface",id:_(),payload:b===void 0?{surfaceId:p}:{surfaceId:p,options:b}}),openCommit:(p)=>yx(p)?o({channel:M,v:I,type:"open-commit",id:_(),payload:{sha:p}}):c("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:p})=>{let b=p.trim();if(!b||b.length>Ar)return c(`Base must contain 1 to ${Ar} characters.`);return o({channel:M,v:I,type:"open-walkthrough",id:_(),payload:{base:b}})}});var Sf=(o)=>o<=31||o>=127&&o<=159||o===1564||o===8206||o===8207||o>=8234&&o<=8238||o>=8294&&o<=8297,Jx=(o)=>{if(o===void 0||String(o)!==o)return;let _="";for(let p=0;p<o.length;p+=1){let b=o.charCodeAt(p);_+=Sf(b)?" ":o[p]}let c=_.replace(/\s+/g," ").trim().slice(0,200).trim();return c.length>0?c:void 0},Yx=(o)=>{if(!o.dirty)return{dirty:!1};let _=Jx(o.reason);return _?{dirty:!0,reason:_}:{dirty:!0}},Zx=(o)=>{let _=null,c=null,p=(b)=>{if(!o.canPost()||!o.isSupported())return;if(c&&c.dirty===b.dirty&&c.reason===b.reason)return;c={dirty:b.dirty,reason:b.reason},o.post({...o.envelope,type:"page-dirty",payload:b})};return{report:(b)=>{if(!o.canPost()||!b||b.dirty!==!0&&b.dirty!==!1)return;let r=Yx(b);if(!o.hasReady()){_=r;return}p(r)},onReady:(b)=>{if(!b){_=null,c=null;return}if(_!==null){let r=_;_=null,p(r)}},dispose:()=>{_=null,c=null}}};var Ur=2000;var Fx=["file","directory","other","missing"],ar=(o)=>Boolean(o&&"sessionId"in o),Rr=(o)=>Boolean(o&&"sent"in o&&!("sessionId"in o));var Yp=500,Zp=32000,jx=16000,sx=128,dx=200,Qp=2000,mx=16000,qx=80,Bx=200,vx=16000;var lx=2000;var Cr=20000,Fp=1024,jp=2000000;var sp=64000,dp=8000,gr=4000;var ir=960000;var ex=999,oT=1e4,mc=500,mp=1024,Gr=512,qp=2048,qc=32,wr=120000,_T=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","TOO_MANY_NOTIFICATIONS","UNSUPPORTED"],cT=["stopped","starting","ready","failed"],Af=new Set(_T),pT=(o)=>Af.has(o),bT=(o)=>o&&pT(o)?o:"HOST_REJECTED",ac=(o)=>{if(o===void 0)return!1;if(o===null||o===!0||o===!1)return!0;if(String(o)===o)return!0;if(Number(o)===o)return Number.isFinite(o);if(Array.isArray(o))return o.every(ac);if(Object(o)===o)return Object.values(o).every(ac);return!1},rT=(o)=>ac(o)&&JSON.stringify(o).length<=vx,Qx=(o)=>o?.trim().slice(0,Bx)??"",d_=(o)=>{let _=o.id.trim().slice(0,sx),c=o.title.trim().slice(0,dx),p=o.url.trim().slice(0,Qp),b=o.text?.trim().slice(0,mx),r=o.author?.trim().slice(0,qx),T=o.kind==="pull"?"pull":"issue",f={providerId:o.providerId.trim(),id:_,title:c||_,url:p,kind:T};if(b)f.text=b;if(r)f.author=r;if(T==="pull"){let k=Qx(o.branches?.head),n=Qx(o.branches?.base);if(k&&n)f.branches={head:k,base:n}}if(rT(o.data))f.data=o.data;return f},Nr=(o)=>{let _=d_(o);if(o.projectId)_.projectId=o.projectId;if(o.navigation)_.navigation=o.navigation;if(o.worktree)_.worktree=o.worktree;return _},$r=(o)=>{let _={text:o.text.trim().slice(0,jx)};if(o.send)_.send=!0;return _},Mr=(o)=>{if(o===null||!Number.isFinite(o))return null;return Math.min(ex,Math.max(0,Math.round(o)))},Ir=(o)=>{if(!Number.isFinite(o))return 0;return Math.min(oT,Math.max(0,Math.ceil(o)))};var Rc=(o)=>o.length>0&&o.length<=Fp&&!o.includes("\x00")&&!o.includes("\\");var Bc=(o)=>{if(!o.startsWith("/")||o.includes("\x00")||o.includes("\\")||o.includes("://"))return!1;if(o.length>lx)return!1;return!o.split("/").some((c)=>c==="."||c==="..")},hf=new Set(cT),Pr=(o)=>Boolean(o&&"status"in o&&hf.has(String(o.status))&&!("body"in o)),Xr=(o)=>Boolean(o&&"content"in o&&String(o.content)===o.content),ur=(o)=>Boolean(o&&"written"in o&&o.written===!0),Vr=(o)=>Boolean(o&&"entries"in o&&Array.isArray(o.entries)),Uf=new Set(Fx),Lr=(o)=>Boolean(o&&"kind"in o&&"size"in o&&Uf.has(String(o.kind))&&Number.isFinite(o.size)),Wr=(o)=>Boolean(o&&"text"in o&&String(o.text)===o.text&&!("status"in o)),af=new Set(["workspace","shells","knowledge","workflow-runs","ready","directory","session","connection","settings","opencode-plugin-options","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),Rf=(o)=>Object(o)===o?o:null,hr=(o)=>String(o)===o&&o.length>0,Cf=(o)=>{if(!hr(o.id))return null;if(o.ok===!0){let _={channel:M,v:I,type:"result",id:o.id,ok:!0};if(Object(o.payload)===o.payload)_.payload=o.payload;return _}if(o.ok===!1&&hr(o.error))return{channel:M,v:I,type:"result",id:o.id,ok:!1,error:o.error,code:bT(hr(o.code)?o.code:void 0)};return null},zr=(o)=>{let _=Rf(o);if(!_||_.channel!==M||_.v!==I)return null;if(_.type==="result")return Cf(_);if(!af.has(String(_.type))||Object(_.payload)!==_.payload)return null;return _};var xT=(o,_,c,p)=>{let b={channel:M,v:I},r=(f)=>f!==void 0&&(!f.trim()||f.length>1024),T=()=>c("UNSUPPORTED","This OpenChamber cannot target a session or remove a link.");return{sessionLink:(f)=>{if(r(f.sessionId))return c("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(f.sessionId!==void 0&&!p())return T();return o({...b,type:"session-link",id:_(),payload:{...d_(f),sessionId:f.sessionId}})},sessionUnlink:({url:f,sessionId:k})=>{if(r(k))return c("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(!p())return T();let n=f.trim().slice(0,Qp);if(!n)return c("BAD_PATH","A link URL is required.");return o({...b,type:"session-unlink",id:_(),payload:{url:n,sessionId:k}})}}};var Hr=67108864,TT=300000,Bp=(o)=>Boolean(o&&"status"in o&&"body"in o&&Number.isInteger(o.status)),nT=(o)=>Boolean(o&&"status"in o&&"bytes"in o&&Number.isInteger(o.status)&&o.bytes instanceof Uint8Array),fT=(o,_,c,p,b)=>{async function r(T){if(!Bc(T.path))return p();let f=T.responseType==="bytes",k=T.bytes!==void 0||f;if(k&&!b())return c("UNSUPPORTED","This OpenChamber cannot move bytes between a panel and its service.");if(T.bytes!==void 0){if(!(T.bytes instanceof Uint8Array)||T.body!==void 0||T.method==="GET")return c("HOST_REJECTED","Send bytes as a Uint8Array, without a body, on a method other than GET.");if(T.bytes.byteLength>Hr)return c("FILE_TOO_LARGE",`Bytes are over ${Hr}.`)}let n={channel:M,v:I,type:"service-request",id:_(),payload:T},S=await(k?o(n,TT):o(n));if(f){if(nT(S))return S}else if(Bp(S))return S;return c("HOST_REJECTED","Host service request result was empty.")}return r};var OT=(o)=>{if(!o||Object(o)!==o)return!1;let _=o;if(_.kind==="image"){let c=String(_.mime),p=String(_.dataUrl),b=_.background===null?null:String(_.background);return c===_.mime&&c.length>0&&p===_.dataUrl&&p.startsWith("data:")&&(b===null||b===_.background)}if(_.kind==="symbol"){let c=String(_.symbol),p=_.color===null?null:String(_.color);return c===_.symbol&&c.length>0&&(p===null||p===_.color)}return!1};var kT=(o,_,c,p)=>{let b={channel:M,v:I},r=async(T)=>{if(T.kind!=="projects")c(T.projectId);let f=await o({...b,type:"workspace-read",id:_(),payload:T});if(!f||!("kind"in f)||!("state"in f)||f.kind!==T.kind)return p("Host did not return workspace data.");return f};return{listProjects:async()=>{let T=await r({kind:"projects"});if(T.kind!=="projects")return p("Expected projects.");return T},getProjectIcon:async(T)=>{c(T);let f=await o({...b,type:"project-icon",id:_(),payload:{projectId:T}});if(!OT(f))return p("Host did not return a project icon.");return f},listWorktrees:async(T)=>{let f=await r({kind:"worktrees",projectId:T});if(f.kind!=="worktrees")return p("Expected worktrees.");return f},listSessions:async(T)=>{let f=await r({kind:"sessions",projectId:T});if(f.kind!=="sessions")return p("Expected sessions.");return f}}};var Cc={channel:M,v:I},Dr=(o)=>Number.isSafeInteger(o)&&o>=0,ET=(o)=>Array.isArray(o.plans)&&Array.isArray(o.todos)&&Dr(o.plansTotal)&&Dr(o.todosTotal)&&(o.complete===!0||o.complete===!1)&&["ready","loading","error"].includes(o.state),ST=({send:o,post:_,nextId:c,isDisposed:p,emit:b})=>{let r=new Map;return{calls:{listKnowledge:async(f,k)=>{e(f,D_);let{plansOffset:n,todosOffset:S}=k??{};if([n,S].some((R)=>R!==void 0&&!Dr(R)))throw new a("HOST_REJECTED","Knowledge offsets must be non-negative safe integers.");let A=await o({...Cc,type:"knowledge-list",id:c(),payload:{projectId:f,plansOffset:n,todosOffset:S}});if(!A||!("kind"in A)||A.kind!=="knowledge"||A.projectId!==f||!ET(A))throw new a("HOST_REJECTED","Host did not return project knowledge.");return A},onKnowledge:async(f,k)=>{e(f,D_);let n=c(),S=()=>{if(!r.delete(n)||p())return;_({...Cc,type:"knowledge-unsubscribe",id:c(),payload:{subscriptionId:n}})};r.set(n,(A)=>{if(A?.kind==="knowledge"&&A.projectId===f&&ET(A))k(A)});try{await o({...Cc,type:"knowledge-subscribe",id:c(),payload:{subscriptionId:n,projectId:f}})}catch(A){throw S(),A}return S},readKnowledgePlan:async(f,k)=>{e(f,D_),e(k,D_);let n=await o({...Cc,type:"knowledge-read-plan",id:c(),payload:{projectId:f,planId:k}});if(!n||!("id"in n)||n.id!==k||!("title"in n)||String(n.title)!==n.title||!("body"in n)||String(n.body)!==n.body)throw new a("HOST_REJECTED","Host did not return a project plan.");return{id:n.id,title:n.title,body:n.body}},openKnowledgePlan:async(f,k)=>{e(f,D_),e(k,D_),await o({...Cc,type:"knowledge-open-plan",id:c(),payload:{projectId:f,planId:k}})}},push:({payload:f})=>{let k=r.get(f.subscriptionId);if(k)b([k],f.snapshot)},dispose:()=>{for(let f of r.keys())_({...Cc,type:"knowledge-unsubscribe",id:c(),payload:{subscriptionId:f}});r.clear()}}};var vp={channel:M,v:I},AT=(o,_)=>Boolean(o&&"kind"in o&&o.kind==="workflow-runs"&&o.sessionId===_&&Array.isArray(o.runs)&&Number.isSafeInteger(o.runsTotal)&&o.runsTotal>=0&&(o.complete===!0||o.complete===!1)&&["loading","ready","error","unavailable"].includes(o.state)),hT=({send:o,post:_,nextId:c,isDisposed:p,emit:b})=>{let r=new Map,T=(k)=>_({...vp,type:"workflow-runs-unsubscribe",id:c(),payload:{subscriptionId:k}});return{calls:{listWorkflowRuns:async(k,n)=>{e(k,dc);let{runsOffset:S}=n??{};if(S!==void 0&&(!Number.isSafeInteger(S)||S<0))throw new a("HOST_REJECTED","Workflow run offset must be a non-negative safe integer.");let A=await o({...vp,type:"workflow-runs-list",id:c(),payload:{sessionId:k,runsOffset:S}});if(!AT(A,k))throw new a("HOST_REJECTED","Host did not return workflow runs for that session.");return A},onWorkflowRuns:async(k,n)=>{e(k,dc);let S=c(),A=()=>{if(r.delete(S)&&!p())T(S)};r.set(S,{sessionId:k,listener:n});try{await o({...vp,type:"workflow-runs-subscribe",id:c(),payload:{subscriptionId:S,sessionId:k}})}catch(R){throw A(),R}return A},openWorkflowRun:async(k,n)=>{e(k,dc),e(n,dc),await o({...vp,type:"workflow-run-open",id:c(),payload:{sessionId:k,runId:n}})}},push:({payload:k})=>{let n=r.get(k.subscriptionId);if(!n||!AT(k.snapshot,n.sessionId))return;if(k.terminal===!0)r.delete(k.subscriptionId);b([n.listener],k.snapshot)},dispose:()=>{for(let k of r.keys())T(k);r.clear()}}};var UT=(o)=>{let _=ST(o),c=hT(o);return{calls:{..._.calls,...c.calls},push:(p)=>{if(p.type==="knowledge")_.push(p);else c.push(p)},dispose:()=>{_.dispose(),c.dispose()}}};var m_=100,aT=20,RT=128,CT=1024;var gf=(o)=>o==="any"||o==="me"||o==="created",Gf=(o)=>o==="all"||o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",yr=(o,_,c)=>{let p=o.trim();if(!p||p.length>_)throw new a("HOST_REJECTED",`${c} must contain 1 to ${_} characters.`);return p},Kr=(o,_,c)=>o===void 0?void 0:yr(o,_,c),wf=(o)=>{let _={},c=Kr(o.query,Gr,"Query");if(c!==void 0)_.query=c;let p=Kr(o.cursor,qp,"Cursor");if(p!==void 0)_.cursor=p;let b=Kr(o.state,qc,"State filter");if(b!==void 0)_.state=b;if(o.people!==void 0){if(!gf(o.people))throw new a("HOST_REJECTED",`Unknown people filter: ${String(o.people)}`);_.people=o.people}if(o.priority!==void 0){if(!Gf(o.priority))throw new a("HOST_REJECTED",`Unknown priority filter: ${String(o.priority)}`);_.priority=o.priority}if(o.containerId===null)_.containerId=null;else if(o.containerId!==void 0)_.containerId=yr(o.containerId,mp,"Container id");return _},Nf=(o)=>o==="triage"||o==="backlog"||o==="todo"||o==="in-progress"||o==="done"||o==="canceled",$f=(o)=>o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",Mf=(o)=>o==="project"||o==="board"||o==="sprint",Ro=(o,_)=>String(o)===o&&o.length>=1&&o.length<=_,vc=(o,_)=>String(o)===o&&o.length<=_,G_=(o,_)=>o===null||o===void 0||vc(o,_),If=(o)=>Ro(o,2048)&&/^https?:\/\//i.test(o)&&URL.canParse(o),gT=(o)=>Object(o)===o&&!Array.isArray(o)&&G_(o.name,256)&&G_(o.avatarUrl,2048),Pf=(o)=>Object(o)===o&&!Array.isArray(o)&&(o.id===null||Ro(o.id,1024))&&vc(o.name,256)&&(o.category===null||Nf(o.category)),Xf=(o)=>Object(o)===o&&!Array.isArray(o)&&Ro(o.id,1024)&&Ro(o.name,256)&&G_(o.color,32),uf=(o)=>Object(o)===o&&!Array.isArray(o)&&Ro(o.id,1024)&&Ro(o.label,RT)&&vc(o.value,CT),Vf=(o)=>Object(o)===o&&!Array.isArray(o)&&Number.isInteger(o.total)&&o.total>=0&&Number.isInteger(o.done)&&o.done>=0&&(o.more===!0||o.more===!1),Lf=(o)=>Object(o)===o&&!Array.isArray(o)&&Ro(o.id,1024)&&G_(o.key,64)&&Ro(o.name,256),Wf=(o)=>Object(o)===o&&!Array.isArray(o)&&Ro(o.id,1024)&&G_(o.key,64)&&Ro(o.name,256)&&(o.kind===void 0||Mf(o.kind))&&(o.parent===void 0||o.parent===null||Lf(o.parent)),lp=(o)=>Object(o)===o&&!Array.isArray(o)&&Ro(o.provider,256)&&Ro(o.id,1024)&&Ro(o.identifier,128)&&vc(o.title,4096)&&If(o.url)&&(o.state===null||Pf(o.state))&&(o.priority===void 0||o.priority===null||$f(o.priority))&&(o.labels===void 0||Array.isArray(o.labels)&&o.labels.length<=m_&&o.labels.every(Xf))&&(o.fields===void 0||Array.isArray(o.fields)&&o.fields.length<=aT&&o.fields.every(uf))&&(o.assignee===void 0||o.assignee===null||gT(o.assignee))&&(o.container===void 0||o.container===null||Wf(o.container))&&(o.progress===void 0||o.progress===null||Vf(o.progress))&&G_(o.updatedAt,64)&&(o.parent===void 0||o.parent===null||lp(o.parent)),zf=(o)=>Object(o)===o&&!Array.isArray(o)&&Ro(o.id,1024)&&vc(o.body,65536)&&G_(o.createdAt,64)&&(o.author===null||gT(o.author)),Hf=(o)=>lp(o)&&G_(o.description,262144)&&(o.comments===void 0||Array.isArray(o.comments)&&o.comments.length<=m_&&o.comments.every(zf))&&(o.children===void 0||Array.isArray(o.children)&&o.children.length<=m_&&o.children.every(lp))&&(o.childrenMore===void 0||o.childrenMore===!0||o.childrenMore===!1),Df=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&Array.isArray(o.items)&&o.items.length<=m_&&o.items.every(lp)&&G_(o.cursor,qp)&&(o.hasMore===!0||o.hasMore===!1)},Kf=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&(o.item===null||Hf(o.item))},yf=(o)=>Object(o)===o&&!Array.isArray(o)&&Ro(o.name,256)&&Array.isArray(o.stateFilters)&&o.stateFilters.length<=qc&&o.stateFilters.every((_)=>Ro(_,qc))&&(o.people===!0||o.people===!1)&&(o.priority===!0||o.priority===!1),iT=(o,_)=>{if(!o||!("op"in o)||!("result"in o)||_!==void 0&&o.op!==_)return!1;if(o.op==="list")return Df(o.result);if(o.op==="get")return Kf(o.result);if(o.op==="filters")return yf(o.result);return!1},tr=({envelope:o,nextId:_,send:c})=>{let p=async(b)=>{let r=await c({...o,type:"tracker",id:_(),payload:b});if(!iT(r,b.op))throw new a("HOST_REJECTED","Host did not return tracker data.");return r};return{list:async(b={})=>{let r=await p({op:"list",options:wf(b)});if(r.op!=="list")throw new a("HOST_REJECTED","Host did not return tracker items.");return r.result},get:async(b)=>{let r=await p({op:"get",id:yr(b,mp,"Item id")});if(r.op!=="get")throw new a("HOST_REJECTED","Host did not return the tracker item.");return r.result},filters:async()=>{let b=await p({op:"filters"});if(b.op!=="filters")throw new a("HOST_REJECTED","Host did not return tracker filters.");return b.result}}};var tf=(o)=>("key"in o)&&("metaKey"in o)&&("ctrlKey"in o),Jf=(o)=>(o.metaKey||o.ctrlKey)&&!o.altKey&&!o.shiftKey&&o.key.toLowerCase()==="s",GT=()=>Promise.reject(new a("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),ep=()=>Promise.reject(new a("BAD_PATH",`File path must be 1 to ${Fp} characters without NUL or backslash.`)),ob=(o)=>{if(o===void 0)return;if(Object(o)!==o||Array.isArray(o)||o.scope!==void 0&&o.scope!=="instance"&&o.scope!=="device")throw new a("HOST_REJECTED",'Storage scope must be "instance" or "device".');return o.scope==="device"?"device":void 0},X=(o)=>{return o.value+=1,`oc-${o.value}`},Jr=(o={})=>{let _=o.target??("window"in globalThis?window:null);if(!_)throw new a("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let c=o.acceptSource??((x)=>x===_.parent),p=o.requestTimeoutMs??Cr,b=o.trackerTimeoutMs??wr,r=new Set,T=new Set,f=new Set,k=new Set,n=new Set,S=new Set,A=new Set,R=new Set,U=new Set,i=new Set,N=new Set,u=new Set,F=[],q=null,y=null,D=new Set,s=new Set,Vo=null,Go=null,ao=!1,oo=new Map,wo=new Map,H=new Map,Y=!1,g={value:0},C=null,Do=null,z_=!1,H_=!1,Sc=null,sc=(x)=>{if(!x)return null;return{sessionId:x.id,phase:x.busy?"started":"completed"}},xo=(x)=>{_.parent.postMessage(x,"*")},Ac=()=>{if(Y||_.parent===_||u.size===0||C?.features?.lateGenerateResults!==!0)return;xo({channel:M,v:I,type:"generate-late-listen"})},j=(x,O)=>{for(let G of x)try{G(O)}catch($){console.error($)}},B0=(x)=>{if(!(x instanceof MessageEvent))return;if(!c(x.source))return;let O=zr(x.data);if(!O)return;if(O.type==="workspace"){let $=wo.get(O.payload.subscriptionId);if($)j([$],O.payload.snapshot);return}if(O.type==="shells"){let $=H.get(O.payload.subscriptionId);if($)j([$],O.payload.snapshot);return}if(O.type==="knowledge"||O.type==="workflow-runs")return lb.push(O);if(O.type==="opencode-plugin-options")return eb.push(O);if(O.type==="microphone-audio"||O.type==="microphone-ended"){Bb.handleMessage(O);return}if(O.type==="ready"){if(C=O.payload,Do=sc(O.payload.session),qb.onReady(O.payload.features?.pageDirtyGuard===!0),j(r,O.payload),j(T,O.payload.directory),j(f,O.payload.session),Do)j(k,Do);if(j(n,O.payload.connection),j(S,O.payload.settings),j(A,O.payload.item),O.payload.block)j(R,O.payload.block);Ac();return}if(O.type==="service-event"){j(U,O.payload);return}if(O.type==="generate-late"){if(u.size===0)F.push(O.payload);else j(u,O.payload);return}if(O.type==="directory"){if(C)C={...C,directory:O.payload.directory};j(T,O.payload.directory);return}if(O.type==="session"){if(C)C={...C,session:O.payload.session};if(!O.payload.session)Do=null;else if(Do?.sessionId!==O.payload.session.id)Do=sc(O.payload.session);j(f,O.payload.session);return}if(O.type==="session-lifecycle"){Do=O.payload,j(k,O.payload);return}if(O.type==="connection"){if(C)C={...C,connection:O.payload.connection};j(n,O.payload.connection);return}if(O.type==="settings"){if(C)C={...C,settings:O.payload.settings};j(S,O.payload.settings);return}if(O.type==="item"){if(C)C={...C,item:O.payload.item};j(A,O.payload.item);let $=x.ports[0];$?.postMessage(null),$?.close();return}if(O.type==="status-control-event"){j(i,O.payload);return}if(O.type==="popover-closed"){j(N,O.payload);return}if(O.type==="action"){let $=(B)=>{if(!Y)xo({channel:M,v:I,type:"action-result",id:O.id,payload:B})},l=y;if(!l){$({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>l(O.payload)).then(()=>$({ok:!0}),(B)=>{let To=(B instanceof Error?B.message:String(B)).trim();$({ok:!1,error:(To||"Action failed.").slice(0,mc)})});return}if(O.type==="file-open"){let $=O.payload;if(Go&&Cx(Go,$))return;Go=$,j(D,O.payload);return}if(O.type==="file-saved"){j(s,O.payload.version);return}if(O.type==="file-snapshot"){let $=(To)=>{if(!Y)xo({channel:M,v:I,type:"file-snapshot-result",id:O.id,payload:To})},l=(To)=>$({error:(To.trim()||"Could not read the edited file.").slice(0,mc)}),B=Vo;if(!B){l("This extension does not edit files.");return}Promise.resolve().then(()=>B(O.payload.purpose)).then((To)=>{if(br(To)>Kp){l(`The file is over ${Kp} ${"bytes"in To?"bytes":"characters"}.`);return}if(To.version.length>yp){l(`The snapshot version is over ${yp} characters.`);return}$({snapshot:"bytes"in To?{bytes:To.bytes,version:To.version}:{content:To.content,version:To.version}})},(To)=>l(To instanceof Error?To.message:String(To)));return}if(O.type==="resolve"){let $=(B)=>{xo({channel:M,v:I,type:"resolve-result",id:O.id,payload:B})},l=q;if(!l){$({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>l(O.payload)).then((B)=>$({item:B?d_(B):null}),(B)=>{let To=(B instanceof Error?B.message:String(B)).trim();$({error:(To||"Command failed.").slice(0,mc)})});return}let G=oo.get(O.id);if(!G)return;if(clearTimeout(G.timer),oo.delete(O.id),O.ok){G.resolve(O.payload);return}G.reject(new a(O.code,O.error))},bo=(x,O=p)=>{if(Y||_.parent===_)return Promise.reject(new a("HOST_UNAVAILABLE","No host frame. This page is not in an iframe."));return new Promise((G,$)=>{let l=setTimeout(()=>{oo.delete(x.id),$(new a("HOST_TIMEOUT","Host did not answer in time."))},O);oo.set(x.id,{resolve:G,reject:$,timer:l}),xo(x)})},ro=(x)=>bo(x).then(()=>{return}),v={channel:M,v:I},up=(x)=>{if(!Y&&_.parent!==_)xo(x)},qb=Zx({envelope:v,canPost:()=>!Y&&_.parent!==_,hasReady:()=>C!==null,isSupported:()=>C?.features?.pageDirtyGuard===!0,post:up}),v0=()=>up({...v,type:"file-save"}),Bb=fx({isEnabled:()=>C?.features?.microphone===!0,envelope:v,nextId:()=>X(g),send:bo,postClose:()=>{if(!Y&&_.parent!==_)xo({...v,type:"microphone-close",id:X(g)})}}),l0=(x)=>{if(!tf(x)||!Jf(x))return;x.preventDefault(),v0()},e0=Dx(()=>C,(x)=>{px(x,"escape").catch(()=>{return})}),Vp=()=>{let x=C?.surface==="popover"?C.popover:void 0;if(!x)return;let O=z_||H_;if(Sc===O)return;Sc=O,bx(x.id,O).catch(()=>{return})},Lp=()=>{if(C?.surface!=="popover"||z_)return;z_=!0,Vp()},ox=(x)=>{if(C?.surface!=="popover"||x.relatedTarget!==null||!z_)return;z_=!1,Vp()},_x=()=>{if(C?.surface!=="popover"||H_)return;H_=!0,Vp()},cx=()=>{if(C?.surface!=="popover"||!H_)return;H_=!1,Vp()},vb=async(x,O)=>{if(x.kind!=="projects")e(x.projectId);let G=X(g);wo.set(G,O);try{await ro({...v,type:"workspace-subscribe",id:X(g),payload:{subscriptionId:G,query:x}})}catch($){if(wo.delete(G),!Y)xo({...v,type:"workspace-unsubscribe",id:X(g),payload:{subscriptionId:G}});throw $}return()=>{if(!wo.delete(G)||Y)return;xo({...v,type:"workspace-unsubscribe",id:X(g),payload:{subscriptionId:G}})}},dn=async(x,O)=>{if(x.kind==="session")e(x.sessionId);if(x.kind==="project")e(x.projectId);let G=X(g);H.set(G,O);try{await ro({...v,type:"shells-subscribe",id:X(g),payload:{subscriptionId:G,scope:x}})}catch($){if(H.delete(G),!Y)xo({...v,type:"shells-unsubscribe",id:X(g),payload:{subscriptionId:G}});throw $}return()=>{if(!H.delete(G)||Y)return;xo({...v,type:"shells-unsubscribe",id:X(g),payload:{subscriptionId:G}})}},Wp=async(x)=>{if("key"in x&&(x.key.length===0||x.key.length>_r))throw new a("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(x.op==="set"&&!ac(x.value))throw new a("HOST_REJECTED","Storage values must be JSON.");if(x.op==="set"&&new TextEncoder().encode(JSON.stringify(x.value)).length>cr)throw new a("HOST_REJECTED","Storage value exceeds 64 KiB.");if(x.scope==="device"&&C?.features?.deviceStorage!==!0)throw new a("UNSUPPORTED","This host does not support device storage.");let O=await bo({...v,type:"storage",id:X(g),payload:x});if(!O||!("storage"in O)||O.op!==x.op)throw new a("HOST_REJECTED","Host did not return storage data.");return O},px=(x,O)=>C?.features?.popovers!==!0&&!(C?.surface==="popover"&&C.popover?.id===x)&&Sr(C)!==x?Promise.reject(new a("UNSUPPORTED","This host does not support popovers.")):ro({...v,type:"popover-close",id:X(g),payload:O?{id:x,reason:O}:{id:x}}),bx=(x,O)=>C?.features?.popovers!==!0&&!(C?.surface==="popover"&&C.popover?.id===x)?Promise.reject(new a("UNSUPPORTED","This host does not support popovers.")):ro({...v,type:"popover-anchor",id:X(g),payload:{id:x,active:O}}),lb=UT({send:bo,post:xo,emit:j,nextId:()=>X(g),isDisposed:()=>Y}),eb=Vx({send:bo,emit:j,nextId:()=>X(g),refuse:(x,O)=>Promise.reject(new a(x,O)),hostSupportsOptions:()=>C?.features?.opencodePluginOptions===!0});return _.addEventListener("message",B0),xo({...v,type:"hello"}),_.addEventListener("keydown",e0,!0),_.addEventListener("pointerover",Lp),_.addEventListener("pointermove",Lp),_.addEventListener("pointerout",ox),_.addEventListener("focus",_x),_.addEventListener("blur",cx),{onAction:(x)=>{return y=x,()=>{if(y===x)y=null}},...kT(bo,()=>X(g),e,(x)=>Promise.reject(new a("HOST_REJECTED",x))),onProjects:(x)=>vb({kind:"projects"},(O)=>{if(O.kind==="projects")x(O)}),onWorktrees:(x,O)=>vb({kind:"worktrees",projectId:x},(G)=>{if(G.kind==="worktrees")O(G)}),onSessions:(x,O)=>vb({kind:"sessions",projectId:x},(G)=>{if(G.kind==="sessions")O(G)}),onRunningShells:(x,O)=>dn(x,O),...lb.calls,readShellOutput:async(x,O)=>{e(x,zp);let G=O?.cursor;if(G!==void 0&&(!Number.isInteger(G)||G<0))throw new a("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let $=O?.tailBytes;if($!==void 0&&(!Number.isInteger($)||$<1||$>Hp))throw new a("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${Hp}.`);let B=await bo({...v,type:"shell-output",id:X(g),payload:{shellId:x,cursor:G,tailBytes:$}});if(!B||typeof B.output!=="string"||!Number.isFinite(B.cursor))throw new a("HOST_REJECTED","Host did not return shell output.");return B},stopShell:async(x)=>{if(e(x,zp),(await bo({...v,type:"shell-stop",id:X(g),payload:{shellId:x}}))?.stopped!==!0)throw new a("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(x,O)=>{e(x),await ro({...v,type:"open-session",id:X(g),payload:{sessionId:x,messageId:O?.messageId}})},storage:{get:async(x,O)=>{let G=ob(O),$={op:"get",key:x};if(G)$.scope=G;let l=await Wp($);return l.op==="get"&&l.found?l.value:void 0},set:async(x,O,G)=>{let $=ob(G),l={op:"set",key:x,value:O};if($)l.scope=$;await Wp(l)},delete:async(x,O)=>{let G=ob(O),$={op:"delete",key:x};if(G)$.scope=G;await Wp($)},keys:async(x)=>{let O=ob(x),G={op:"keys"};if(O)G.scope=O;let $=await Wp(G);if($.op!=="keys")throw new a("HOST_REJECTED","Expected storage keys.");return $.keys}},...Lx(r,()=>C),onDirectory:(x)=>{if(T.add(x),C)x(C.directory);return()=>{T.delete(x)}},onSession:(x)=>{if(f.add(x),C)x(C.session);return()=>{f.delete(x)}},onSessionLifecycle:(x)=>{if(k.add(x),Do)x(Do);return()=>{k.delete(x)}},onConnection:(x)=>{if(n.add(x),C)x(C.connection);return()=>{n.delete(x)}},onSettings:(x)=>{if(S.add(x),C)x(C.settings);return()=>{S.delete(x)}},onItem:(x)=>{if(A.add(x),C)x(C.item);return()=>{A.delete(x)}},onBlock:(x)=>{if(R.add(x),C?.block)x(C.block);return()=>{R.delete(x)}},onServiceEvent:(x)=>{return U.add(x),()=>{U.delete(x)}},onStatusControl:(x)=>{return i.add(x),()=>{i.delete(x)}},onPopoverClosed:(x)=>{return N.add(x),()=>{N.delete(x)}},setStatusControls:(x)=>{if(C?.features?.statusControls!==!0)return Promise.reject(new a("UNSUPPORTED","This host does not support status controls."));if(!Ax(x))return Promise.reject(new a("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options."));return ro({...v,type:"status-controls",id:X(g),payload:{controls:x}})},openPopover:(x)=>{if(C?.features?.popovers!==!0)return Promise.reject(new a("UNSUPPORTED","This host does not support popovers."));if(!Er(x))return Promise.reject(new a("HOST_REJECTED","Popover requests need bounded geometry and JSON data."));return ro({...v,type:"popover-open",id:X(g),payload:x})},closePopover:px,setPopoverAnchorActive:bx,onResolve:(x)=>{return q=x,()=>{if(q===x)q=null}},toast:(x)=>{let O=x.message.trim();if(!O||O.length>Yp)return Promise.reject(new a("HOST_REJECTED",`Toast message must contain 1 to ${Yp} characters.`));if(x.copy&&x.copy!==!0&&(!x.copy.text.length||x.copy.text.length>Zp))return Promise.reject(new a("HOST_REJECTED",`Toast copy text must contain 1 to ${Zp} characters.`));return ro({channel:M,v:I,type:"toast",id:X(g),payload:{...x,message:O}})},openUrl:(x)=>ro({channel:M,v:I,type:"open-url",id:X(g),payload:{url:x}}),...tx(ro,()=>X(g),(x)=>Promise.reject(new a("HOST_REJECTED",x))),answerBlock:(x)=>ro({channel:M,v:I,type:"block-answer",id:X(g),payload:{text:x.trim().slice(0,Ur)}}),writeClipboard:(x)=>ro({channel:M,v:I,type:"clipboard-write",id:X(g),payload:{text:x}}),compose:(x)=>ro({channel:M,v:I,type:"compose",id:X(g),payload:x}),attach:(x)=>ro({channel:M,v:I,type:"attach",id:X(g),payload:d_(x)}),startSession:async(x)=>{if(x.projectId!==void 0)e(x.projectId);let O=x.worktree;if(O&&O!==!0)if(O.kind==="existing")e(O.directory);else{if(O.name!==void 0)e(O.name,200);if(O.baseBranch!==void 0)e(O.baseBranch,200)}let G=await bo({channel:M,v:I,type:"start-session",id:X(g),payload:Nr(x)},o.requestTimeoutMs??180000);if(!ar(G))throw new a("HOST_REJECTED","Host did not return a session.");return G},prompt:(x)=>bo({channel:M,v:I,type:"prompt",id:X(g),payload:$r(x)}).then((O)=>{if(!Rr(O))throw new a("HOST_REJECTED","Host did not return a prompt result.");return O}),...xT(ro,()=>X(g),(x,O)=>Promise.reject(new a(x,O)),()=>C?.features?.sessionLinks===!0),...Nx(bo,()=>X(g),(x,O)=>Promise.reject(new a(x,O)),()=>C?.features?.modelPicker===!0),...Mx(bo,()=>X(g),(x,O)=>Promise.reject(new a(x,O)),()=>C?.features?.notify===!0),...Ux(ro,()=>X(g),(x,O)=>Promise.reject(new a(x,O)),()=>C?.features?.statusSummary===!0?C.statusScope:void 0),...eb.calls,close:()=>ro({channel:M,v:I,type:"close",id:X(g)}),oauthStart:()=>ro({channel:M,v:I,type:"oauth-start",id:X(g)}),oauthDisconnect:()=>ro({channel:M,v:I,type:"oauth-disconnect",id:X(g)}),request:(x)=>(Bc(x.path)?bo({channel:M,v:I,type:"request",id:X(g),payload:x}):GT()).then((O)=>{if(!Bp(O))throw new a("HOST_REJECTED","Host request result was empty.");return O}),serviceRequest:fT(bo,()=>X(g),(x,O)=>Promise.reject(new a(x,O)),GT,()=>C?.features?.serviceBytes===!0),serviceStatus:()=>bo({channel:M,v:I,type:"service-status",id:X(g)}).then((x)=>{if(!Pr(x))throw new a("HOST_REJECTED","Host did not return service status.");return x}),tracker:tr({envelope:v,nextId:()=>X(g),send:(x)=>bo(x,b)}),readFile:(x)=>(Rc(x)?bo({channel:M,v:I,type:"file-read",id:X(g),payload:{path:x}}):ep()).then((O)=>{if(!Xr(O))throw new a("HOST_REJECTED","Host did not return file content.");return O}),writeFile:(x,O)=>{if(!Rc(x))return ep();if(O.length>jp)return Promise.reject(new a("FILE_TOO_LARGE",`Content is over ${jp} characters.`));return bo({channel:M,v:I,type:"file-write",id:X(g),payload:{path:x,content:O}}).then((G)=>{if(!ur(G))throw new a("HOST_REJECTED","Host did not confirm the write.");return G})},listDir:(x)=>(Rc(x)?bo({channel:M,v:I,type:"file-list",id:X(g),payload:{path:x}}):ep()).then((O)=>{if(!Vr(O))throw new a("HOST_REJECTED","Host did not return directory entries.");return O}),stat:(x)=>(Rc(x)?bo({channel:M,v:I,type:"file-stat",id:X(g),payload:{path:x}}):ep()).then((O)=>{if(!Lr(O))throw new a("HOST_REJECTED","Host did not return file status.");return O}),generate:(x)=>{let O=x.prompt.trim(),G=x.system?.trim();if(O.length===0||O.length>sp)return Promise.reject(new a("HOST_REJECTED",`Prompt must be 1 to ${sp} characters.`));if(G!==void 0&&(G.length===0||G.length>dp))return Promise.reject(new a("HOST_REJECTED",`System prompt must be 1 to ${dp} characters.`));let $=x.maxOutputTokens===void 0?void 0:Math.min(gr,Math.max(1,Math.floor(x.maxOutputTokens)));if($!==void 0&&!Number.isFinite($))return Promise.reject(new a("HOST_REJECTED","maxOutputTokens must be a number."));let l={prompt:O};if(G!==void 0)l.system=G;if($!==void 0)l.maxOutputTokens=$;return bo({channel:M,v:I,type:"generate",id:X(g),payload:l},o.requestTimeoutMs??ir).then((B)=>{if(!Wr(B))throw new a("HOST_REJECTED","Host did not return generated text.");return B})},onLateGenerateResult:(x)=>{u.add(x);for(let O of F.splice(0))j([x],O);return Ac(),()=>{u.delete(x)}},openMicrophone:Bb.open,setBadge:(x)=>ro({channel:M,v:I,type:"badge",id:X(g),payload:{count:Mr(x)}}),setHeight:(x)=>ro({channel:M,v:I,type:"resize",id:X(g),payload:{height:Ir(x)}}),onFileOpen:(x)=>{if(D.add(x),!ao)ao=!0,_.addEventListener("keydown",l0,!0);if(Go)x(Go);return()=>{D.delete(x)}},onFileSnapshot:(x)=>{return Vo=x,()=>{if(Vo===x)Vo=null}},onFileSaved:(x)=>{return s.add(x),()=>{s.delete(x)}},reportFileChange:(x)=>up({...v,type:"file-change",payload:{dirty:x.dirty,edited:x.edited}}),requestFileSave:v0,reportFileUnsupported:()=>up({...v,type:"file-unsupported"}),reportPageDirty:qb.report,dispose:()=>{qb.dispose();for(let x of wo.keys())xo({...v,type:"workspace-unsubscribe",id:X(g),payload:{subscriptionId:x}});wo.clear();for(let x of H.keys())xo({...v,type:"shells-unsubscribe",id:X(g),payload:{subscriptionId:x}});if(H.clear(),lb.dispose(),eb.dispose(),Bb.release(),Y=!0,q=null,y=null,Vo=null,D.clear(),s.clear(),ao)_.removeEventListener("keydown",l0,!0);_.removeEventListener("message",B0),_.removeEventListener("keydown",e0,!0),_.removeEventListener("pointerover",Lp),_.removeEventListener("pointermove",Lp),_.removeEventListener("pointerout",ox),_.removeEventListener("focus",_x),_.removeEventListener("blur",cx);for(let x of oo.values())clearTimeout(x.timer),x.reject(new a("HOST_UNAVAILABLE","Host client was disposed."));oo.clear(),r.clear(),T.clear(),f.clear(),k.clear(),n.clear(),S.clear(),A.clear(),R.clear(),U.clear(),i.clear(),N.clear(),u.clear(),F.length=0}}};var wT=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var VE=new Set(wT);var NT=["none","agent","user"];var HE=new Set(NT);var Yf=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],Zf=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],$T=(o,_)=>{_.style.colorScheme=o.mode;for(let[c,p]of Yf)_.style.setProperty(c,o.tokens[p]);for(let[c,p,b]of Zf){let r=o.tokens[b]??"";_.style.setProperty(c,r),_.style.setProperty(p,r)}_.style.setProperty("font-family",o.tokens.font),_.style.setProperty("font-size",o.tokens.fontSize??"0.875rem"),_.style.setProperty("line-height","1.45"),_.style.setProperty("color",o.tokens.foreground)},Yr=(o,_)=>{if($T(o.theme,_),_.dataset)_.dataset.ocSurface=o.surface,_.dataset.ocTheme=o.theme.mode};var Qf={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg",primary:"primary","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},no=(o,_)=>`var(--${o}, var(--oc-${Qf[o]}, ${_}))`,q_=no("surface-background","transparent"),lc=no("surface-elevated","transparent"),sr=no("surface-elevated-foreground","inherit"),z=no("surface-foreground","inherit"),m=no("surface-muted-foreground","gray"),_b=no("interactive-border","currentColor"),MT=no("interactive-hover","transparent"),Zr=no("interactive-selection","transparent"),Qr=no("interactive-selection-foreground","inherit"),pb=no("primary","currentColor"),IT=no("primary-text","inherit"),ec=no("error-text","inherit"),Ff=no("font-sans","inherit"),Fr=no("font-mono","monospace"),cp=no("radius","9px"),w_=`calc(${cp} - 2px)`,PT=`calc(${cp} - 4px)`,XT=(o)=>`calc(${cp} * ${o} / 9)`,_p=(o,_,c="transparent")=>`color-mix(in srgb, ${o} ${_}, ${c})`,Z=(o,_,c)=>_p(o,`${_}%`,c),op="var(--oc-sdk-ink)",ic=no("status-error","red"),jr=(o,_="0.5px")=>`box-shadow: inset 0 0 0 ${_} ${o};`,uT=`outline: 1.5px solid ${Z(z,60)}; outline-offset: -1.5px;`,gc="border-color: transparent; box-shadow: none;",VT=(o)=>`color(from ${ic} xyz-d65 calc(clamp(0, (${o}) * 99999, 1) * 0.9505) clamp(0, (${o}) * 99999, 1) calc(clamp(0, (${o}) * 99999, 1) * 1.089))`,jf=`
:where(:root) { accent-color: ${z}; caret-color: ${pb}; }
:root {
  --oc-sdk-ink: ${q_};
  --oc-sdk-danger-ink: ${q_};
  --oc-sdk-danger-away: ${ic};
  --oc-sdk-edge: ${Z(z,8)};
  --oc-sdk-field-bg: ${lc};
  --oc-sdk-raised-bg: ${q_};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.07);
  --oc-sdk-trigger: 6%;
  --oc-sdk-trigger-hover: 9%;
  --oc-sdk-trigger-open: 11%;
  --oc-sdk-float-surface: ${q_};
  --oc-sdk-float-fg: ${z};
  --oc-sdk-float-muted: ${Z(z,25,m)};
  --oc-sdk-float-opacity: 86%;
  --oc-sdk-float-filter: blur(22px) brightness(1.15) saturate(1.2);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.09);
  --oc-sdk-float: 0 2px 6px -2px rgb(0 0 0 / 0.07), 0 16px 36px -10px rgb(0 0 0 / 0.16);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${Z(z,8)};
  --oc-sdk-field-bg: ${Z(q_,50,lc)};
  --oc-sdk-raised-bg: ${lc};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.2);
  --oc-sdk-trigger: 7%;
  --oc-sdk-trigger-hover: 10%;
  --oc-sdk-trigger-open: 12%;
  --oc-sdk-float-surface: ${lc};
  --oc-sdk-float-fg: ${sr};
  --oc-sdk-float-muted: ${Z(sr,25,m)};
  --oc-sdk-float-opacity: 78%;
  --oc-sdk-float-filter: blur(26px) brightness(0.56) saturate(1.65);
  --oc-sdk-float-edge: rgb(255 255 255 / 0.07);
  --oc-sdk-float: 0 2px 6px 0 rgb(0 0 0 / 0.18), 0 18px 44px -10px rgb(0 0 0 / 0.5);
}
@supports (color: rgb(from red r g b / 1)) {
  :root { --oc-sdk-ink: rgb(from ${q_} r g b / 1); --oc-sdk-float-surface: rgb(from ${q_} r g b / 1); }
  :root[data-oc-theme="dark"] { --oc-sdk-float-surface: rgb(from ${lc} r g b / 1); }
}
@supports (color: color(from red xyz-d65 calc(x * 1) y z)) {
  :root { --oc-sdk-danger-ink: ${VT("0.179 - y")}; --oc-sdk-danger-away: ${VT("y - 0.179")}; }
}`,cb=(o)=>{let _=no(`status-${o}`,"currentColor");return`
.oc-sdk[data-tone="${o}"], .oc-sdk [data-tone="${o}"] { --oc-sdk-tone: ${_}; --oc-sdk-tone-text: ${no(`${o}-text`,"inherit")}; }`},h=(o)=>`calc(${o}rem / 14)`,sf=`
.oc-sdk { box-sizing: border-box; font-size: 0.875rem; line-height: 1.45; }
.oc-sdk *, .oc-sdk *::before, .oc-sdk *::after { box-sizing: border-box; }
.oc-sdk [hidden] { display: none; }
/* :where() keeps the reset at zero specificity so every primitive class below overrides it. */
:where(.oc-sdk) :where(button, input, textarea), :where(button.oc-sdk, input.oc-sdk, textarea.oc-sdk) { font: inherit; color: inherit; margin: 0; }
:where(.oc-sdk) :where(button), :where(button.oc-sdk) { cursor: pointer; background: none; border: 0; padding: 0; }
.oc-sdk button:disabled, button.oc-sdk:disabled, .oc-sdk[aria-disabled="true"], .oc-sdk [aria-disabled="true"] { opacity: .5; pointer-events: none; }

.oc-sdk-btn { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: ${h(8)}; height: ${h(32)}; padding: 0 ${h(12)}; border: 1px solid transparent; font-size: 0.875rem; font-weight: 500; line-height: 1; white-space: nowrap; }
.oc-sdk-btn[data-size="sm"] { gap: ${h(6)}; height: ${h(28)}; padding: 0 ${h(10)}; font-size: 0.8125rem; }
.oc-sdk-btn[data-size="xs"] { gap: ${h(4)}; height: ${h(24)}; padding: 0 ${h(8)}; font-size: 0.75rem; }
.oc-sdk-btn[data-loading="true"] { opacity: .5; pointer-events: none; }
.oc-sdk-btn .oc-sdk-spinner-ring { width: ${h(14)}; height: ${h(14)}; }
.oc-sdk-btn-state { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
.oc-sdk-btn[data-feedback] > .oc-sdk-btn-label { opacity: 0; }
.oc-sdk-announcer { position: fixed; inset: 0 auto auto 0; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.oc-sdk-field { display: flex; flex-direction: column; gap: ${h(4)}; min-width: 0; }
.oc-sdk-field-label { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-field-note { font-size: 0.75rem; }
.oc-sdk-input { display: block; width: 100%; min-width: 0; height: ${h(32)}; padding: 0 ${h(10)}; border: 0; font-size: 0.875rem; line-height: 1.45; appearance: none; }
textarea.oc-sdk-input { height: auto; padding: ${h(8)} ${h(10)}; resize: vertical; }

.oc-sdk-search { position: relative; min-width: 0; }
.oc-sdk-search .oc-sdk-input { padding-inline: ${h(34)}; }
.oc-sdk-search-icon { position: absolute; inset-inline-start: ${h(11)}; top: 50%; transform: translateY(-50%); pointer-events: none; }
.oc-sdk-search-clear { position: absolute; inset-inline-end: ${h(4)}; top: 50%; transform: translateY(-50%); display: none; align-items: center; justify-content: center; width: ${h(24)}; height: ${h(24)}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-clear { display: inline-flex; }

.oc-sdk-select { position: relative; display: flex; flex-direction: column; gap: ${h(4)}; min-width: 0; }
.oc-sdk-trigger { display: inline-flex; align-items: center; gap: ${h(6)}; align-self: flex-start; width: auto; max-width: 100%; min-width: 0; height: ${h(28)}; padding: 0 ${h(10)}; border: 1px solid transparent; font-size: 0.8125rem; text-align: start; }
.oc-sdk-trigger-value { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-trigger-chevron { flex: 0 0 auto; }
.oc-sdk-popup { position: fixed; z-index: 50; display: flex; flex-direction: column; min-width: ${h(160)}; max-width: calc(100vw - ${h(16)}); max-height: min(${h(320)}, calc(100vh - ${h(16)})); overflow: auto; padding: ${h(4)}; border: 1px solid transparent; }
.oc-sdk-popup-search { flex: 0 0 auto; padding: ${h(2)} ${h(2)} ${h(4)}; }
.oc-sdk-popup-search .oc-sdk-input { height: ${h(28)}; font-size: 0.8125rem; }
.oc-sdk-option { display: flex; align-items: center; gap: ${h(8)}; width: 100%; min-height: ${h(28)}; padding: ${h(4)} ${h(8)}; font-size: 0.8125rem; text-align: start; }
.oc-sdk-option-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-option-hint { flex: 0 0 auto; font-size: 0.75rem; }
.oc-sdk-option-check { flex: 0 0 auto; display: inline-flex; width: ${h(14)}; visibility: hidden; }
.oc-sdk-option[aria-selected="true"] > .oc-sdk-option-check { visibility: visible; }
.oc-sdk-popup-empty { padding: ${h(8)}; font-size: 0.8125rem; }

.oc-sdk-check { display: inline-flex; align-items: flex-start; gap: ${h(8)}; width: 100%; text-align: start; }
.oc-sdk-check-box { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: ${h(14)}; height: ${h(14)}; margin-top: ${h(3)}; border: 1px solid transparent; }
.oc-sdk-check-box > svg { display: none; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box > svg { display: block; }
.oc-sdk-check-thumb { flex: 0 0 auto; position: relative; width: ${h(28)}; height: ${h(16)}; margin-top: ${h(2)}; --oc-sdk-thumb-travel: ${h(12)}; }
.oc-sdk-check-thumb:dir(rtl) { --oc-sdk-thumb-travel: ${h(-12)}; }
.oc-sdk-check-thumb::after { content: ""; position: absolute; top: ${h(2)}; inset-inline-start: ${h(2)}; width: ${h(12)}; height: ${h(12)}; }
.oc-sdk-check-text { display: flex; flex-direction: column; min-width: 0; }
.oc-sdk-check-label { font-size: 0.875rem; }
.oc-sdk-check-desc { font-size: 0.75rem; }

.oc-sdk-tabs { position: relative; display: inline-flex; gap: ${h(2)}; padding: ${h(2)}; max-width: 100%; overflow: auto; }
.oc-sdk-tab { display: inline-flex; align-items: center; gap: ${h(6)}; height: ${h(28)}; padding: 0 ${h(10)}; border: 1px solid transparent; font-size: 0.8125rem; font-weight: 500; white-space: nowrap; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tab { position: relative; height: ${h(24)}; }
.oc-sdk-tabs-indicator { position: absolute; top: 0; left: 0; border: 1px solid transparent; pointer-events: none; }
.oc-sdk-tab-count { font-size: 0.75rem; font-variant-numeric: tabular-nums; }

.oc-sdk-badge { display: inline-flex; align-items: center; padding: ${h(1)} ${h(6)}; font-size: ${h(11)}; font-weight: 500; line-height: ${h(16)}; white-space: nowrap; }

.oc-sdk-list { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.oc-sdk-row { display: flex; align-items: center; gap: ${h(8)}; width: 100%; min-height: ${h(28)}; padding: ${h(4)} ${h(8)}; text-align: start; }
.oc-sdk-row-lead { flex: 0 0 auto; width: ${h(64)}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
.oc-sdk-row-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-row-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-meta { flex: 0 0 auto; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-list-empty { padding: ${h(16)} ${h(8)}; text-align: center; font-size: 0.8125rem; }

.oc-sdk-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${h(4)}; padding: ${h(40)} ${h(16)}; text-align: center; }
.oc-sdk-empty-title { margin: 0; font-size: 0.8125rem; font-weight: 600; }
.oc-sdk-empty-body { margin: 0; max-width: 32rem; font-size: 0.8125rem; }
.oc-sdk-empty-action { margin-top: ${h(12)}; }

@keyframes oc-sdk-spin { to { transform: rotate(360deg); } }
.oc-sdk-spinner { display: inline-flex; align-items: center; gap: ${h(8)}; font-size: 0.8125rem; }
.oc-sdk-spinner-ring { width: ${h(16)}; height: ${h(16)}; border: 2px solid transparent; animation: oc-sdk-spin .8s linear infinite; }
.oc-sdk-spinner[data-size="sm"] .oc-sdk-spinner-ring { width: ${h(12)}; height: ${h(12)}; }

.oc-sdk-banner { display: flex; align-items: flex-start; gap: ${h(10)}; padding: ${h(10)} ${h(12)}; border: 1px solid transparent; }
.oc-sdk-banner-icon { flex: 0 0 auto; margin-top: ${h(1.5)}; }
.oc-sdk-banner-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: ${h(2)}; }
.oc-sdk-banner-title { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-banner-body { font-size: 0.8125rem; }
.oc-sdk-banner-action { flex: 0 0 auto; }

.oc-sdk-separator { display: flex; align-items: center; gap: ${h(8)}; width: 100%; margin: ${h(8)} 0; font-size: 0.75rem; }
.oc-sdk-separator::before, .oc-sdk-separator::after { content: ""; flex: 1 1 auto; height: 1px; }
.oc-sdk-separator[data-labeled="false"]::after { display: none; }
.oc-sdk-popup > .oc-sdk-separator { width: auto; margin: ${h(2)} ${h(-4)}; }

.oc-sdk-progress { display: flex; flex-direction: column; gap: ${h(4)}; min-width: 0; }
.oc-sdk-progress-label { display: flex; justify-content: space-between; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-progress-track { height: ${h(6)}; overflow: hidden; }
.oc-sdk-progress-fill { height: 100%; transform-origin: left; transition: transform 200ms ease-out; }
.oc-sdk-progress-fill:dir(rtl) { transform-origin: right; }
.oc-sdk-progress-value { display: inline-flex; align-items: center; gap: ${h(2)}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { font-weight: 600; }

.oc-sdk-menu { position: relative; display: inline-flex; }

.oc-sdk-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.oc-sdk-text img { display: block; max-width: 100%; margin: ${h(8)} 0; }

/* Under a finger the controls reach the app's touch sizes: rows and options 44px like its sheets, every other
   control at least 36px. Inputs keep 16px text, below which iOS zooms the page on focus. */
@media (pointer: coarse) {
  .oc-sdk-btn, .oc-sdk-input { height: ${h(40)}; }
  .oc-sdk-btn[data-size="sm"], .oc-sdk-btn[data-size="xs"], .oc-sdk-trigger, .oc-sdk-tab, .oc-sdk-tabs[data-track="true"] > .oc-sdk-tab, .oc-sdk-popup-search .oc-sdk-input { height: ${h(36)}; }
  .oc-sdk-input, .oc-sdk-popup-search .oc-sdk-input { font-size: max(16px, 0.875rem); }
  .oc-sdk-search-clear { width: ${h(36)}; height: ${h(36)}; inset-inline-end: 0; }
  .oc-sdk-row, .oc-sdk-option { min-height: ${h(44)}; }
  .oc-sdk-check { min-height: ${h(36)}; padding: ${h(8)} 0; }
  .oc-sdk-check-thumb { width: ${h(36)}; height: ${h(20)}; margin-top: 0; --oc-sdk-thumb-travel: ${h(16)}; }
  .oc-sdk-check-thumb:dir(rtl) { --oc-sdk-thumb-travel: ${h(-16)}; }
  .oc-sdk-check-thumb::after { width: ${h(16)}; height: ${h(16)}; }
}
`,LT=`${jf}
.oc-sdk { color: ${z}; font-family: ${Ff}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { background-image: none; ${uT} }
.oc-sdk-mono { font-family: ${Fr}; }
.oc-sdk-muted { color: ${m}; }
${cb("success")}${cb("warning")}${cb("error")}${cb("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${pb}; --oc-sdk-tone-text: ${IT}; }

.oc-sdk-btn { border-radius: ${w_}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${PT}; }
.oc-sdk-btn[data-variant="default"] { color: ${op}; background: ${z}; ${gc} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${Z(z,90,op)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${Z(z,83,op)}; }
.oc-sdk-btn[data-variant="secondary"], .oc-sdk-btn[data-variant="outline"] { background: ${Z(z,7)}; color: ${z}; ${gc} }
.oc-sdk-btn[data-variant="outline"] { border-top-color: ${Z(z,4)}; }
.oc-sdk-btn[data-variant="secondary"]:hover, .oc-sdk-btn[data-variant="outline"]:hover { background: ${Z(z,11)}; }
.oc-sdk-btn[data-variant="secondary"]:active, .oc-sdk-btn[data-variant="outline"]:active, .oc-sdk-btn[data-variant="secondary"][aria-expanded="true"], .oc-sdk-btn[data-variant="outline"][aria-expanded="true"] { background: ${Z(z,15)}; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; color: ${m}; }
.oc-sdk-btn[data-variant="ghost"]:hover, .oc-sdk-btn[data-variant="ghost"]:active, .oc-sdk-btn[data-variant="ghost"]:focus-visible, .oc-sdk-btn[data-variant="ghost"][aria-expanded="true"] { background: transparent; color: ${z}; }
.oc-sdk-btn[data-variant="destructive"] { background: transparent; color: ${ec}; ${gc} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: transparent; color: ${Z(ec,78,z)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: transparent; color: ${Z(ec,65,z)}; }
.oc-sdk-btn[data-variant="destructive-confirm"] { color: var(--oc-sdk-danger-ink); background: ${ic}; ${gc} }
.oc-sdk-btn[data-variant="destructive-confirm"]:hover { background: ${Z(ic,90,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="destructive-confirm"]:active { background: ${Z(ic,80,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="default"]:focus-visible, .oc-sdk-btn[data-variant="destructive-confirm"]:focus-visible { outline-offset: 1.5px; }

.oc-sdk-field-note { color: ${m}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${ec}; }
.oc-sdk-input { border-radius: ${w_}; background: var(--oc-sdk-field-bg); color: ${sr}; caret-color: ${pb}; ${jr(Z(z,16))} }
.oc-sdk-input::placeholder { color: ${m}; }
.oc-sdk-input:hover:not(:focus) { background-image: none; }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${jr(Z(z,45),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${jr(ic,"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${Fr}; }

.oc-sdk-search-icon, .oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${m}; }
.oc-sdk-search-clear { border-radius: ${PT}; color: ${m}; transition: color 150ms ease-out; }
.oc-sdk-search-clear:hover { background: transparent; color: ${z}; }

.oc-sdk-trigger { border-radius: ${w_}; background: ${_p(z,"var(--oc-sdk-trigger)")}; color: ${z}; ${gc} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background: ${_p(z,"var(--oc-sdk-trigger-hover)")}; }
.oc-sdk-trigger[aria-expanded="true"] { background: ${_p(z,"var(--oc-sdk-trigger-open)")}; }
.oc-sdk-trigger-value[data-empty="true"] { color: ${m}; }
.oc-sdk-trigger-chevron { color: ${m}; }
.oc-sdk-popup { --surface-foreground: var(--oc-sdk-float-fg); --surface-muted-foreground: var(--oc-sdk-float-muted); border-color: var(--oc-sdk-float-edge); border-radius: ${XT(12)}; background: ${_p("var(--oc-sdk-float-surface)","var(--oc-sdk-float-opacity)")}; -webkit-backdrop-filter: var(--oc-sdk-float-filter); backdrop-filter: var(--oc-sdk-float-filter); color: var(--oc-sdk-float-fg); box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: ${w_}; }
.oc-sdk-option[data-active="true"], .oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${MT}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${Zr}; color: ${Qr}; }
.oc-sdk-option-check { color: ${z}; }
.oc-sdk-option[data-destructive="true"] { color: ${ec}; }
.oc-sdk-option-hint { color: ${m}; }
.oc-sdk-popup-empty { color: ${m}; }

.oc-sdk-check-box { border-color: ${Z(z,40,_b)}; border-radius: ${XT(4)}; color: ${op}; transition: background 150ms ease-out, border-color 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-box { border-color: ${Z(z,65,_b)}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { background: ${z}; border-color: transparent; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${Z(z,16)}; transition: background 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-thumb { background: ${Z(z,22)}; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${m}; transition: transform 160ms ease-out, background 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${z}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { background: ${op}; transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
button.oc-sdk-check:focus-visible { box-shadow: none; outline: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { background-image: none; outline: 1.5px solid ${Z(z,60)}; outline-offset: 1.5px; }
.oc-sdk-check-desc { color: ${m}; }

.oc-sdk-tabs { border-radius: ${cp}; }
.oc-sdk-tabs[data-track="true"] { background: ${Z(z,4)}; box-shadow: none; }
.oc-sdk-tab { border-radius: ${w_}; color: ${m}; transition: color 150ms ease-out; }
.oc-sdk-tab:hover { color: ${z}; }
.oc-sdk-tab[aria-selected="true"] { color: ${Qr}; background: ${Zr}; border-color: transparent; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${z}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); }
.oc-sdk-tabs-indicator { border-radius: ${w_}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); transition: transform 160ms ease-out, width 160ms ease-out; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tabs-indicator:not([hidden]) ~ .oc-sdk-tab[aria-selected="true"] { background: transparent; ${gc} }
.oc-sdk-tab-count { color: ${m}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${Z(z,6)}; color: ${m}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${Z("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: ${w_}; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${MT}; }
.oc-sdk-row[aria-selected="true"] { background: ${Zr}; color: ${Qr}; }
.oc-sdk-list { border-radius: ${w_}; }
.oc-sdk-list:focus-visible:not(:has(> [data-active="true"])), .oc-sdk-list:focus-visible > .oc-sdk-row[data-active="true"] { ${uT} }
.oc-sdk-row-lead { font-family: ${Fr}; color: ${m}; }
.oc-sdk-row-sub { color: ${m}; }
.oc-sdk-row-meta { color: ${m}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${m}; }

.oc-sdk-empty-body { color: ${m}; }

.oc-sdk-spinner { color: ${m}; }
.oc-sdk-spinner-ring { border-color: ${Z("currentColor",24)}; border-top-color: currentColor; border-radius: 9999px; }

.oc-sdk-banner { border-color: transparent; border-radius: ${cp}; background: ${Z("var(--oc-sdk-tone)",8)}; }
.oc-sdk-banner-icon { color: var(--oc-sdk-tone); }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-icon ~ .oc-sdk-banner-text > .oc-sdk-banner-title { color: ${z}; }
.oc-sdk-banner-body { color: ${m}; }

.oc-sdk-separator { color: ${m}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${Z(_b,40)}; }

.oc-sdk-progress-label { color: ${m}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${Z(z,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${pb}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${no("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${no("success-text","inherit")}; }

.oc-sdk-text a { color: ${IT}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: ${w_}; border: 1px solid ${Z(_b,60)}; }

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
`,No=`
${or}
${sf}
${LT}`;var WT=`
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
`;var vf=1500,lf=800,zT=20000,ef=["可以，继续","先别做","收到"],Zc=240,Jb=110,o1=280,xn=160,Ho=32,_1=760,V0=0.4,Tn=1.8,HT=0.1,nn="bp-view",DT=4,uo="orchestrator",c1=24,L_="C:\\Users\\hspcadmin",KT={running:"运行中",waiting:"待批准",idle:"空闲",error:"失败",unknown:"未知"},yT="节点正在等待批准或表单答复；再次运行会再发一次任务",p1=document.querySelector("#root"),Vc=Jr(),Sb=!1,Wo=null,t=null,W=null,ho="",C_=null,qr=null,Br=!1,U0="",vr=!1,tT="",Ab="",hb=null,w=new Set,Ub=null,ab=null,JT=0,L0=15000,b_=null,a0=0,eo=null,k_=null,W0=0,Lc=[],Qo=!1,g_=0,i_=0,co=1,R0=new Map,E_=new Map,Uo=null,Fo=null,B_=!1,S_=[],Yb=null,Rb="",Cb=new Map,fn=0,Wc=[],YT="",lr=!1,On=0,v_=[],ZT="",xb=new Map,Q_=[],gb="",er=!1,W_=new Map,fo=null,ib=!1,o0=!1,P_=null,QT="",d=null,Gb=!1,_0=!1,X_=null,FT="",Zb=!1,J_="",wp=null,n_=null,pp=null,qo=!1,t_=null,oc=null,xc=null,wb="",c0=!1,Tb=null,p0,rp,nb,C0,$_,g0,o_,Nb,$b,_c,__,fb,zc,i0,Mb,xp,G0,Rp,Cp,Ib,Ao,to,Pb,yo,Hc,Xb,ub,Tc,Tp,np,so,K_,u_,Vb,Lb,l_,cc,T_,Io,w0,a_,R_,A_,nc,jo,Bo,Wb,gp,go,Y_,I_,r_,b0,fp,N0,Op,Ob,kp,zb,Hb,Jo,kb,mo,M_,Ko,Z_,ko,_o,Mo,pc,$0,Np,U_,$c,Dc,Db,Ep,bc,Eo,e_,Sp,Kc,r0,Kb,Mc,rc,Xo,Ic,yc,Ap,M0,tc,Jc,hp,Yo,vo,Co,lo,p_,yb,$p,Pc,Yc,c_,N_,Up,Zo,Po,zo,y_,Mp,Xc;function E(o,_){let c=document.createElement("div");if(o)c.className=o;if(_!==void 0)c.textContent=_;return c}function V(o,_){let c=document.createElement("span");if(o)c.className=o;if(_!==void 0)c.textContent=_;return c}function P(o,_){let c=document.createElement("button");return c.type="button",c.className=_,c.textContent=o,c}function Oo(o,_){let c=document.createElement("label");c.className="bp-field";let p=document.createElement("span");return p.textContent=o,c.append(p,_),c}function b1(){Vc.onDirectory((o)=>{Wo=o}),Vc.onReady((o)=>{Yr(o,document.documentElement);let _=o.surface==="page";if(document.documentElement.classList.toggle("bp-surface-panel",!_),o.directory!==void 0)Wo=o.directory;if(Sb)return;if(Sb=!0,r1(),O1(),y0(),J0(),jb(),q0(),!_)Vc.setHeight(_1).catch(()=>{return});So(),window.setInterval(()=>{So()},vf),window.setInterval(()=>{X1()},lf)})}async function K(o,_,c){let p=await Vc.serviceRequest({method:o,path:_,body:c===void 0?void 0:JSON.stringify(c)}),b=null;if(p.body)try{b=JSON.parse(p.body)}catch{b=null}return{status:p.status,json:b}}function Q(o){if(o&&typeof o==="object"){let _=o,c=typeof _.code==="string"?_.code:"",p=typeof _.message==="string"?_.message:"";if(c&&p)return`${c}（${p}）`;if(c)return c;if(p)return p}return String(o)}function J(o,_){if(o&&typeof o.error==="string"&&o.error)return o.detail?`${o.error}：${o.detail}`:o.error;return`HTTP ${_}`}function r1(){let o=document.createElement("style");o.textContent=WT,document.head.append(o),p0=E("bp-root");let _=E("bp-top"),c=E("bp-brand");c.append(V("bp-brand-mark"),V("bp-brand-title","Blueprint"));let p=E("bp-actions");o_=document.createElement("select"),o_.className="bp-input bp-project-select",o_.setAttribute("aria-label","按项目筛选画布"),o_.title="按项目筛选画布节点",g0=P("+ 新建独立节点","bp-btn bp-btn-primary"),Up=P("项目 brief","bp-btn"),Up.title="编辑项目的目标、成果和规则（写入 .blueprint/项目记忆.md，节点开场会自动带上）",Up.setAttribute("aria-label","项目 brief"),Nb=P("全部启动","bp-btn"),$b=P("全部停止","bp-btn"),_c=P("回收站 (0)","bp-btn"),_c.title="打开回收站",rc=P("方案 (0)","bp-btn"),rc.title="打开待确认方案（提案节点提出的新建 / 修改 / 删除）",bc=P("收件箱 (0)","bp-btn"),bc.title="打开收件箱（待处理的权限/表单与节点收件）",hp=P("⚙ 设置","bp-btn"),hp.title="默认节点类型、默认模型与 prompt 模板",hp.setAttribute("aria-label","设置"),rp=V("bp-live"),rp.dataset.live="false",nb=V("bp-dot"),nb.dataset.status="idle",C0=V("bp-live-count","0"),rp.append(nb,V("bp-live-label","LIVE"),C0),p.append(o_,g0,Up,Nb,$b,rc,_c,bc,hp,rp),_.append(c,p),$_=E("bp-banner"),$_.hidden=!0;let b=E("bp-body");__=document.createElement("aside"),__.className="bp-detail",__.hidden=!0;let r=E("bp-detail-head"),T=E("bp-detail-titlerow");fb=V("bp-dot"),fb.dataset.status="idle",zc=document.createElement("h2"),zc.className="bp-detail-title",Tp=P("×","bp-icon-btn"),Tp.title="关闭详情",Tp.setAttribute("aria-label","关闭详情"),T.append(fb,zc,Tp),i0=E("bp-detail-status"),M0=E("bp-detail-meta"),tc=E("bp-detail-desc"),tc.hidden=!0,Jc=E("bp-detail-lastnote"),Jc.hidden=!0,Mb=E("bp-detail-project"),xp=E("bp-detail-error"),xp.hidden=!0,G0=E("bp-detail-error-text"),Rp=P("重试","bp-btn bp-btn-primary bp-sm"),Rp.title="清除失败状态并重新发送节点任务",xp.append(G0,Rp),Cp=E("bp-detail-prompt");let f=E("bp-detail-model");Ib=E("bp-detail-model-text","当前模型：默认模型");let k=E("bp-detail-model-row");Ao=document.createElement("select"),Ao.className="bp-input bp-model-select",Ao.setAttribute("aria-label","切换节点模型"),to=document.createElement("select"),to.className="bp-input bp-variant-select",to.setAttribute("aria-label","切换思考强度"),k.append(Ao,to),f.append(Ib,k);let n=E("bp-detail-model bp-detail-agent");Pb=E("bp-detail-model-text",`当前类型：${uo}`);let S=E("bp-detail-model-row");yo=document.createElement("select"),yo.className="bp-input bp-model-select",yo.setAttribute("aria-label","切换节点类型（OpenCode agent）"),S.append(yo),n.append(Pb,S);let A=E("bp-detail-actions");Hc=P("运行","bp-btn bp-btn-primary bp-sm"),Xb=P("停止","bp-btn bp-sm"),ub=P("编辑","bp-btn bp-sm"),Tc=P("删除节点","bp-btn bp-btn-danger bp-sm"),A.append(Hc,Xb,ub,Tc),np=E("bp-detail-edit"),np.hidden=!0,so=document.createElement("input"),so.type="text",so.className="bp-input",so.maxLength=120,so.autocomplete="off",so.setAttribute("aria-label","节点名称"),K_=document.createElement("textarea"),K_.className="bp-textarea",K_.rows=3,K_.setAttribute("aria-label","任务描述"),u_=E("bp-detail-edit-error"),u_.hidden=!0;let R=E("bp-detail-actions");Vb=P("保存","bp-btn bp-btn-primary bp-sm"),Lb=P("取消","bp-btn bp-sm"),R.append(Vb,Lb),np.append(Oo("名称",so),Oo("任务描述",K_),u_,R),l_=E("bp-delete-confirm"),l_.hidden=!0;let U=document.createElement("label");U.className="bp-check",cc=document.createElement("input"),cc.type="checkbox",U.append(cc,V("","同时删除 OpenCode 会话")),l_.append(U,E("bp-delete-confirm-hint","节点会进入回收站，可在回收站恢复。")),r.append(T,i0,M0,tc,Jc,Mb,xp,Cp,np,f,n,A,l_),T_=E("bp-pending"),T_.hidden=!0,jo=E("bp-messages"),Io=E("bp-liveout"),Io.hidden=!0;let i=E("bp-liveout-head");w0=V("bp-liveout-title","实时输出"),i.append(w0),a_=E("bp-liveout-tools"),a_.hidden=!0,A_=document.createElement("details"),A_.className="bp-liveout-reason",A_.hidden=!0;let N=document.createElement("summary");N.textContent="思考过程",nc=E("bp-liveout-reason-body"),A_.append(N,nc),R_=E("bp-liveout-text"),Io.append(i,a_,A_,R_);let u=E("bp-composer");Bo=document.createElement("textarea"),Bo.className="bp-textarea",Bo.rows=2,Bo.placeholder="给这个节点发消息…（Ctrl+Enter 发送）",Bo.setAttribute("aria-label","发送给节点的消息"),Wb=P("发送","bp-btn bp-btn-primary"),u.append(Bo,Wb),__.append(r,T_,jo,Io,u),gp=E("bp-canvas-wrap"),go=E("bp-canvas"),Y_=E("bp-canvas-inner"),I_=document.createElementNS("http://www.w3.org/2000/svg","svg"),I_.setAttribute("class","bp-edges"),I_.style.display="none",r_=E("bp-nodes"),Y_.append(I_,r_),go.append(Y_),b0=E("bp-zoom"),fp=P("−","bp-zoom-btn"),fp.title="缩小",fp.setAttribute("aria-label","缩小画布"),N0=V("bp-zoom-label","100%"),Op=P("+","bp-zoom-btn"),Op.title="放大",Op.setAttribute("aria-label","放大画布"),Ob=P("适应","bp-zoom-btn bp-zoom-fit"),Ob.title="缩放到能看全所有节点（已能看全时重置 100%）",b0.append(fp,N0,Op,Ob),kp=E("bp-empty"),kp.hidden=!0;let F=E("bp-empty-card"),q=P("新建独立节点","bp-btn bp-btn-primary");zb=E("bp-empty-title","画布还是空的"),Hb=E("bp-empty-sub","新建一个节点，把一句话交给一个 agent，让它开始工作。"),F.append(zb,Hb,q),kp.append(F),gp.append(go,b0,kp),b.append(__,gp),Jo=E("bp-modal-backdrop"),Jo.hidden=!0;let y=E("bp-modal");y.setAttribute("role","dialog"),y.setAttribute("aria-modal","true"),kb=E("bp-modal-title","新建节点"),kb.id="bp-modal-title",mo=document.createElement("input"),mo.type="text",mo.className="bp-input",mo.placeholder="例如：调研登录流程",mo.maxLength=120,mo.autocomplete="off",M_=document.createElement("textarea"),M_.className="bp-textarea",M_.rows=4,M_.placeholder="节点启动时会把这个任务描述发给 agent…",Ko=document.createElement("select"),Ko.className="bp-input",Ko.setAttribute("aria-label","项目目录"),Ko.title="节点所属的项目目录（OpenCode 会话将在此目录打开）",N_=document.createElement("textarea"),N_.className="bp-textarea bp-new-brief",N_.rows=2,N_.maxLength=zT,N_.placeholder="可选：项目的目标、要交付的成果和规则。仅当所选目录还没有项目记忆时写入，已有内容不会被覆盖。",N_.setAttribute("aria-label","项目目标 / 规则（brief，可选）"),Z_=document.createElement("select"),Z_.className="bp-input",c_=document.createElement("select"),c_.className="bp-input",c_.setAttribute("aria-label","prompt 模板"),ko=document.createElement("select"),ko.className="bp-input",ko.setAttribute("aria-label","节点类型（OpenCode agent）"),_o=document.createElement("select"),_o.className="bp-input",_o.setAttribute("aria-label","模型"),Mo=document.createElement("select"),Mo.className="bp-input",Mo.setAttribute("aria-label","思考强度"),Mo.disabled=!0,pc=E("bp-modal-error"),pc.hidden=!0;let D=E("bp-modal-actions");$0=P("取消","bp-btn"),Np=P("创建","bp-btn bp-btn-primary"),D.append($0,Np),y.append(kb,Oo("名称",mo),Oo("模板",c_),Oo("任务描述",M_),Oo("项目目录",Ko),Oo("项目目标 / 规则（brief，可选）",N_),Oo("父节点",Z_),Oo("节点类型",ko),Oo("模型",_o),Oo("思考强度",Mo),pc,D),Jo.append(y),U_=E("bp-modal-backdrop"),U_.hidden=!0;let s=E("bp-modal bp-trash-modal");s.setAttribute("role","dialog"),s.setAttribute("aria-modal","true");let Vo=E("bp-trash-head");Vo.append(E("bp-modal-title","回收站")),Ep=P("×","bp-icon-btn"),Ep.title="关闭回收站",Ep.setAttribute("aria-label","关闭回收站"),Vo.append(Ep),$c=E("bp-trash-list");let Go=E("bp-trash-foot"),ao=E("bp-trash-foot-row"),oo=document.createElement("label");oo.className="bp-check",Dc=document.createElement("input"),Dc.type="checkbox",oo.append(Dc,V("","同时删除 OpenCode 会话")),Db=P("清空回收站","bp-btn bp-btn-danger bp-sm"),ao.append(oo,Db),Go.append(ao,E("bp-delete-confirm-hint","「彻底删除」和「清空回收站」会遵循这个勾选项；「恢复」不受影响。")),s.append(Vo,$c,Go),U_.append(s),Eo=E("bp-modal-backdrop"),Eo.hidden=!0;let wo=E("bp-modal bp-inbox-modal");wo.setAttribute("role","dialog"),wo.setAttribute("aria-modal","true");let H=E("bp-inbox-head");H.append(E("bp-modal-title","收件箱")),Sp=P("×","bp-icon-btn"),Sp.title="关闭收件箱",Sp.setAttribute("aria-label","关闭收件箱"),H.append(Sp),Kc=E("bp-modal-error"),Kc.hidden=!0,e_=E("bp-inbox-list"),r0=E("bp-receipts-section"),Kb=E("bp-inbox-section-title","节点收件（0）"),Mc=E("bp-receipts-list"),r0.append(Kb,Mc),wo.append(H,Kc,e_,r0),Eo.append(wo),Xo=E("bp-modal-backdrop"),Xo.hidden=!0;let Y=E("bp-modal bp-proposals-modal");Y.setAttribute("role","dialog"),Y.setAttribute("aria-modal","true");let g=E("bp-inbox-head");g.append(E("bp-modal-title","待确认方案")),Ap=P("×","bp-icon-btn"),Ap.title="关闭待确认方案",Ap.setAttribute("aria-label","关闭待确认方案"),g.append(Ap),yc=E("bp-modal-error"),yc.hidden=!0,Ic=E("bp-proposals-list"),Y.append(g,yc,Ic),Xo.append(Y),Yo=E("bp-modal-backdrop"),Yo.hidden=!0;let C=E("bp-modal bp-settings-modal");C.setAttribute("role","dialog"),C.setAttribute("aria-modal","true");let Do=E("bp-trash-head");Do.append(E("bp-modal-title","设置")),Pc=P("×","bp-icon-btn"),Pc.title="关闭设置",Pc.setAttribute("aria-label","关闭设置"),Do.append(Pc),vo=document.createElement("select"),vo.className="bp-input",vo.setAttribute("aria-label","默认节点类型（OpenCode agent）"),Co=document.createElement("select"),Co.className="bp-input bp-model-select",Co.setAttribute("aria-label","默认模型"),lo=document.createElement("select"),lo.className="bp-input bp-variant-select",lo.setAttribute("aria-label","默认思考强度"),lo.disabled=!0;let z_=E("bp-detail-model-row");z_.append(Co,lo);let H_=E("bp-settings-templates"),Sc=E("bp-trash-head");Sc.append(E("bp-modal-title bp-settings-subtitle","Prompt 模板")),yb=P("+ 添加模板","bp-btn bp-sm"),Sc.append(yb),p_=E("bp-settings-template-list"),H_.append(Sc,E("bp-delete-confirm-hint","新建节点时可选用模板，把内容填入「任务描述」后再修改。名称最多 80 字，最多 20 条。"),p_),Yc=E("bp-modal-error"),Yc.hidden=!0;let sc=E("bp-modal-actions");$p=P("保存","bp-btn bp-btn-primary"),sc.append($p),C.append(Do,Oo("默认节点类型",vo),Oo("默认模型",z_),H_,Yc,sc),Yo.append(C),Zo=E("bp-modal-backdrop"),Zo.hidden=!0;let xo=E("bp-modal bp-brief-modal");xo.setAttribute("role","dialog"),xo.setAttribute("aria-modal","true");let Ac=E("bp-trash-head");Ac.append(E("bp-modal-title","项目 brief（项目记忆）")),Xc=P("×","bp-icon-btn"),Xc.title="关闭项目 brief",Xc.setAttribute("aria-label","关闭项目 brief"),Ac.append(Xc),Po=document.createElement("select"),Po.className="bp-input",Po.setAttribute("aria-label","选择项目"),zo=document.createElement("textarea"),zo.className="bp-textarea bp-brief-textarea",zo.rows=10,zo.maxLength=zT,zo.placeholder=`写这个项目的目标、要交付的成果、必须遵守的规则…
每个节点第一次启动的【开场】会自动带上这份内容。`,zo.setAttribute("aria-label","项目 brief 内容"),y_=E("bp-brief-status"),y_.hidden=!0;let j=E("bp-modal-actions");Mp=P("保存","bp-btn bp-btn-primary"),j.append(Mp),xo.append(Ac,Oo("项目",Po),E("bp-delete-confirm-hint","每个节点第一次启动的【开场】会自动带上这份目标、成果和规则；内容保存在所选目录的 .blueprint/项目记忆.md。"),Oo("项目 brief 内容",zo),y_,j),Zo.append(xo),p0.append(_,$_,b,Jo,U_,Eo,Xo,Yo,Zo),p1.replaceChildren(p0),x1(q),Qc()}function x1(o){g0.addEventListener("click",rn),o.addEventListener("click",rn),o_.addEventListener("change",()=>{if(ho=o_.value,U0="",t)fc(t)}),Nb.addEventListener("click",()=>void vT("start-all")),$b.addEventListener("click",()=>void vT("stop-all")),Tp.addEventListener("click",()=>Ip()),Hc.addEventListener("click",()=>{if(W)bp(W,"run")}),Rp.addEventListener("click",()=>{if(W)bp(W,"run")}),Xb.addEventListener("click",()=>{if(W)bp(W,"stop")}),ub.addEventListener("click",D1),Vb.addEventListener("click",()=>void n0()),Lb.addEventListener("click",T0),so.addEventListener("keydown",(_)=>{if(_.key==="Enter")_.preventDefault(),n0();else if(_.key==="Escape")_.preventDefault(),T0()}),K_.addEventListener("keydown",(_)=>{if(_.key==="Enter"&&(_.ctrlKey||_.metaKey))_.preventDefault(),n0();else if(_.key==="Escape")_.preventDefault(),T0()}),Tc.addEventListener("click",z1),cc.addEventListener("change",()=>W1()),_c.addEventListener("click",y1),Ep.addEventListener("click",f0),Db.addEventListener("click",()=>void Z1()),U_.addEventListener("mousedown",(_)=>{if(_.target===U_)f0()}),bc.addEventListener("click",F1),Sp.addEventListener("click",O0),Eo.addEventListener("mousedown",(_)=>{if(_.target===Eo)O0()}),rc.addEventListener("click",eT),Ap.addEventListener("click",k0),Xo.addEventListener("mousedown",(_)=>{if(_.target===Xo)k0()}),Wb.addEventListener("click",()=>void lT()),Bo.addEventListener("keydown",(_)=>{if(_.key==="Enter"&&(_.ctrlKey||_.metaKey))_.preventDefault(),lT()}),r_.addEventListener("click",(_)=>{if(B_){B_=!1,_.stopPropagation();return}let c=_.target;if(!c)return;if(c.closest("[data-proposal-id]")&&!c.closest("[data-node-id]")){eT();return}let r=c.closest("[data-node-id]")?.dataset.nodeId;if(!r)return;let T=c.closest("[data-action]");if(T){let f=T.dataset.action;if(f==="run")bp(r,"run");else if(f==="stop")bp(r,"stop");return}X0(r)}),r_.addEventListener("keydown",(_)=>{if(_.key!=="Enter"&&_.key!==" ")return;let c=_.target;if(!c||c.closest("[data-action]"))return;let b=c.closest("[data-node-id]")?.dataset.nodeId;if(!b)return;_.preventDefault(),X0(b)}),go.addEventListener("click",(_)=>{if(B_){B_=!1;return}if(_.target===go||_.target===Y_||_.target===r_)Ip()}),k1(),fp.addEventListener("click",()=>{let _=go.getBoundingClientRect();x0(co-HT,_.width/2,_.height/2)}),Op.addEventListener("click",()=>{let _=go.getBoundingClientRect();x0(co+HT,_.width/2,_.height/2)}),Ob.addEventListener("click",()=>f1()),go.addEventListener("wheel",(_)=>{_.preventDefault();let c=go.getBoundingClientRect();x0(co*(_.deltaY>0?0.9:1.1),_.clientX-c.left,_.clientY-c.top)},{passive:!1}),Ao.addEventListener("change",()=>{Gn(""),dT()}),to.addEventListener("change",()=>void dT()),yo.addEventListener("change",()=>void w1()),_o.addEventListener("change",()=>{Oc={key:_o.value,variant:""},gn("")}),Mo.addEventListener("change",()=>{Oc={key:_o.value,variant:Mo.value}}),ko.addEventListener("change",()=>{Pp=ko.value}),c_.addEventListener("change",UO),$0.addEventListener("click",Eb),Np.addEventListener("click",()=>void h0()),Jo.addEventListener("mousedown",(_)=>{if(_.target===Jo)Eb()}),hp.addEventListener("click",()=>void TO()),Pc.addEventListener("click",E0),$p.addEventListener("click",()=>void fO()),yb.addEventListener("click",rO),Co.addEventListener("change",()=>Yn()),Yo.addEventListener("mousedown",(_)=>{if(_.target===Yo)E0()}),Up.addEventListener("click",()=>void EO()),Xc.addEventListener("click",S0),Mp.addEventListener("click",()=>void AO()),Po.addEventListener("change",()=>void SO(Po.value)),zo.addEventListener("input",()=>{wp=zo.value,h_(null)}),Zo.addEventListener("mousedown",(_)=>{if(_.target===Zo)S0()}),mo.addEventListener("keydown",(_)=>{if(_.key==="Enter")_.preventDefault(),h0()}),M_.addEventListener("keydown",(_)=>{if(_.key==="Enter"&&(_.ctrlKey||_.metaKey))_.preventDefault(),h0()}),document.addEventListener("keydown",(_)=>{if(_.key==="Escape"&&!Jo.hidden)_.preventDefault(),Eb();else if(_.key==="Escape"&&!U_.hidden)_.preventDefault(),f0();else if(_.key==="Escape"&&!Eo.hidden)_.preventDefault(),O0();else if(_.key==="Escape"&&!Xo.hidden)_.preventDefault(),k0();else if(_.key==="Escape"&&!Yo.hidden)_.preventDefault(),E0();else if(_.key==="Escape"&&!Zo.hidden)_.preventDefault(),S0()})}function I0(){let o=Ub??ab?.text??null,_=Ub?"error":ab?.kind??"error";if(!o){$_.hidden=!0,$_.textContent="",delete $_.dataset.kind;return}$_.hidden=!1,$_.textContent=o,$_.dataset.kind=_}function ip(o){if(Ub===o)return;Ub=o,I0()}function L(o,_="error",c=6000){ab={text:o,kind:_},I0(),window.clearTimeout(JT),JT=window.setTimeout(()=>{ab=null,I0()},c)}async function So(){if(!Sb||vr)return;vr=!0;try{let o;try{o=await K("GET","/state")}catch(_){ip(`服务不可用：${Q(_)}`);return}if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.nodes))ip(null),fc({nodes:o.json.nodes,liveCount:typeof o.json.liveCount==="number"?o.json.liveCount:0,...typeof o.json.trashCount==="number"?{trashCount:o.json.trashCount}:{},...typeof o.json.inboxCount==="number"?{inboxCount:o.json.inboxCount}:{},...typeof o.json.receiptCount==="number"?{receiptCount:o.json.receiptCount}:{}});else{let _=o.json??{};if(ip(`读取状态失败：${J(_,o.status)}`),Array.isArray(_.nodes))fc({nodes:_.nodes,liveCount:typeof _.liveCount==="number"?_.liveCount:0,...typeof(o.json??{}).trashCount==="number"?{trashCount:o.json.trashCount}:{},...typeof(o.json??{}).inboxCount==="number"?{inboxCount:o.json.inboxCount}:{},...typeof(o.json??{}).receiptCount==="number"?{receiptCount:o.json.receiptCount}:{}})}if(W){await db(W);let _=t?.nodes.find((c)=>c.id===W);if(_&&(_.pendingCount??0)>0)await $1(W);else N1()}if(!Eo.hidden)zn();mb(),jb(!0)}finally{vr=!1}}function fc(o){if(t=o,C0.textContent=String(o.liveCount),rp.dataset.live=o.liveCount>0?"true":"false",nb.dataset.status=o.liveCount>0?"running":"idle",typeof o.trashCount==="number")W0=o.trashCount,Wn();if(typeof o.inboxCount==="number")fn=o.inboxCount;if(typeof o.receiptCount==="number")On=o.receiptCount;Q1(),kn();let _=Qb();if(W&&!o.nodes.some((p)=>p.id===W))Ip();else if(W&&!_.some((p)=>p.id===W))Ip();let c=_.length>0;if(kp.hidden=c,r_.hidden=!c,I_.style.display=c?"":"none",ho)zb.textContent="该项目暂无节点",Hb.textContent="当前项目过滤后没有节点；切换到「全部项目」查看全部，或把新节点建到该项目。";else zb.textContent="画布还是空的",Hb.textContent="新建一个节点，把一句话交给一个 agent，让它开始工作。";D0(_),f_(),po()}function Qb(){let o=t?.nodes??[];if(!ho)return o;return o.filter((_)=>(_.directory??L_)===ho)}function kn(){if(!o_)return;let o=Array.isArray(C_)?C_:[],_=JSON.stringify([o,Wo,ho]),c=[{value:"",label:"全部项目"}];for(let p of o){let b=Wo!==null&&p.directory===Wo;c.push({value:p.directory,label:b?`${p.name}（当前）`:`${p.name} (${p.nodeCount})`,title:p.directory})}if(Wo&&!o.some((p)=>p.directory===Wo))c.push({value:Wo,label:`当前项目（${Fb(Wo)}）`,title:Wo});if(_!==U0){U0=_,o_.replaceChildren();for(let p of c){let b=document.createElement("option");if(b.value=p.value,b.textContent=p.label,p.title)b.title=p.title;o_.append(b)}}if(ho&&!c.some((p)=>p.value===ho))ho="";if(o_.value!==ho)o_.value=ho}function Fb(o){let _=o.replace(/[\\/]+$/,"");if(!_)return o;let c=Math.max(_.lastIndexOf("\\"),_.lastIndexOf("/"));return(c>=0?_.slice(c+1):_)||_}function z0(o){let _=new Map(o.map((n)=>[n.id,n])),c=[...o].sort((n,S)=>n.createdAt-S.createdAt),p=new Map,b=(n,S)=>{let A=p.get(n.id);if(A!==void 0)return A;let R=0;if(n.parentId&&_.has(n.parentId)&&!S.has(n.id))S.add(n.id),R=1+b(_.get(n.parentId),S);return p.set(n.id,R),R},r=new Map,T=new Map,f=0,k=0;for(let n of c){let S=b(n,new Set),A=r.get(S)??0;r.set(S,A+1);let R=Ho+A*o1,U=Ho+S*xn;T.set(n.id,{x:R,y:U,depth:S}),f=Math.max(f,R+Zc),k=Math.max(k,U+Jb)}return{placed:T,width:f?f+Ho:0,height:k?k+Ho:0}}function En(o,_){let c=R0.get(o.id);if(c)return c;let p=o.position;if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y))return{x:p.x,y:p.y};let b=_.get(o.id);return b?{x:b.x,y:b.y}:{x:Ho,y:Ho}}function H0(o){let _=/^[Nn]?(\d+)$/.exec(String(o??"").trim());if(!_)return null;let c=Number(_[1]);return Number.isInteger(c)&&c>0?c:null}function T1(o){let _=[],c=new Map;for(let p of Q_){if(ho&&(p.directory??L_)!==ho)continue;let b=(p.items??[]).filter((S)=>S.kind==="new");if(b.length===0)continue;let r=new Map(b.map((S)=>[S.key,S])),T=new Map,f=o.find((S)=>S.id===p.proposerNodeId),k=f?`${f.numberLabel??`N${f.number??0}`}「${f.title}」`:"提案节点",n=(S,A)=>{let R=T.get(S.key);if(R)return R;let U=null,i=k,N=(y)=>{let D=y?E_.get(y.id):void 0;return D?{x:D.x,y:D.y}:null};if(S.after){let y=(p.items??[]).find((D)=>D.key===S.after);if(y&&y.kind==="new"&&r.has(y.key)){if(i=`方案项 ${y.key}${y.name?`「${y.name}」`:""}`,!A.has(S.key)){A.add(S.key);let D=n(r.get(y.key),A);U={x:D.x,y:D.y}}}else if(y){let D=y.nodeId?o.find((s)=>s.id===y.nodeId):void 0;if(U=N(D),D)i=`${D.numberLabel??`N${D.number??0}`}「${D.title}」`}else{let D=H0(S.after),s=D!==null?o.find((Vo)=>Vo.number===D):o.find((Vo)=>Vo.id===S.after);if(U=N(s),s)i=`${s.numberLabel??`N${s.number??0}`}「${s.title}」`}}if(!U){if(U=N(f),U)i=k}if(!U)U={x:Ho,y:Ho};let u=`${Math.round(U.x)},${Math.round(U.y)}`,F=c.get(u)??0;c.set(u,F+1);let q={x:U.x+F*(Zc+24),y:U.y+xn,parentLabel:i};return T.set(S.key,q),q};for(let S of b){let A=n(S,new Set);_.push({proposal:p,item:S,x:A.x,y:A.y,parentLabel:A.parentLabel})}}return _}function n1(o){let{proposal:_,item:c}=o,p=E("bp-node bp-proposal-ghost");p.dataset.proposalId=_.id,p.style.left=`${o.x}px`,p.style.top=`${o.y}px`,p.title=`方案 ${_.label??`F${_.number}`} 待确认：点击查看或编辑`;let b=E("bp-node-head"),T=`${c.numberLabel??(c.nodeNumber!==void 0?`N${c.nodeNumber}`:"")} ${c.name??c.key}`.trim(),f=V("bp-node-title",T);f.title=T;let k=V("bp-proposal-badge","方案待确认");b.append(f,k);let n=E("bp-node-status");n.append(V("bp-proposal-label",_.label??`F${_.number}`),V("bp-agent-badge",`[${c.type??uo}]`));let S=E("bp-node-prompt",(c.description??"").trim()||"（无描述）"),A=E("bp-proposal-parent",`接在 ${o.parentLabel}`);return p.append(b,n,S,A),p}function D0(o){if(Uo)return;let _=(Array.isArray(C_)?C_.length:0)>1,{placed:c}=z0(o);E_=new Map(o.map((n)=>[n.id,En(n,c)]));let p=T1(o),b=JSON.stringify([_,o.map((n)=>{let S=E_.get(n.id)??{x:Ho,y:Ho};return[n.id,n.numberLabel??null,n.title,n.prompt,n.parentId,n.status,n.pendingCount??0,n.waitingReason??null,n.agent??uo,n.error??null,n.directory??null,n.description??"",n.lastNote??"",n.receiptCount??0,Math.round(S.x),Math.round(S.y)]}),p.map((n)=>[n.proposal.id,n.proposal.label??`F${n.proposal.number}`,n.item.key,n.item.numberLabel??null,n.item.name??"",n.item.type??"",n.item.description??"",n.parentLabel,Math.round(n.x),Math.round(n.y)])]);if(b===tT)return;tT=b;let r=0,T=0;for(let n of[...E_.values(),...p])r=Math.max(r,n.x+Zc),T=Math.max(T,n.y+Jb);let f=Math.max(r+Ho,1),k=Math.max(T+Ho,1);Y_.style.width=`${f}px`,Y_.style.height=`${k}px`,I_.setAttribute("width",String(f)),I_.setAttribute("height",String(k)),I_.setAttribute("viewBox",`0 0 ${f} ${k}`),P0(o,E_),r_.replaceChildren();for(let n of o){let S=E_.get(n.id);if(!S)continue;r_.append(A1(n,S.x,S.y,_))}for(let n of p)r_.append(n1(n))}function P0(o,_){let p=new Map(o.map((r)=>[r.id,r])),b=[];for(let r of o){if(!r.parentId)continue;let T=_.get(r.parentId),f=_.get(r.id);if(!T||!f)continue;let k=T.x+Zc/2,n=T.y+Jb,S=f.x+Zc/2,A=f.y,R=n+(A-n)/2,U=document.createElementNS("http://www.w3.org/2000/svg","path");U.setAttribute("d",`M ${k} ${n} V ${R} H ${S} V ${A}`);let i=r.status==="running"||p.get(r.parentId)?.status==="running";U.setAttribute("class",i?"bp-edge bp-edge-live":"bp-edge"),b.push(U)}I_.replaceChildren(...b)}function Qc(){Y_.style.transform=`translate(${g_}px, ${i_}px) scale(${co})`;let o=c1*co;go.style.backgroundSize=`${o}px ${o}px`,go.style.backgroundPosition=`${g_}px ${i_}px`,N0.textContent=`${Math.round(co*100)}%`}function x0(o,_,c){let p=Math.min(Tn,Math.max(V0,o));if(Math.abs(p-co)<0.0001)return;let b=(_-g_)/co,r=(c-i_)/co;co=p,g_=_-b*co,i_=c-r*co,Qc(),tb()}function f1(){let o=Qb();if(o.length===0){g_=0,i_=0,co=1,Qc(),tb();return}let{placed:_}=z0(o),c=1/0,p=1/0,b=-1/0,r=-1/0;for(let A of o){let R=En(A,_);c=Math.min(c,R.x),p=Math.min(p,R.y),b=Math.max(b,R.x+Zc),r=Math.max(r,R.y+Jb)}let T=b-c,f=r-p,k=go.getBoundingClientRect(),n=Math.max(k.width-Ho*2,50),S=Math.max(k.height-Ho*2,50);if(T<=n&&f<=S)co=1;else co=Math.min(1,Math.max(V0,Math.min(n/T,S/f)));g_=(k.width-T*co)/2-c*co,i_=(k.height-f*co)/2-p*co,Qc(),tb()}async function tb(){try{await Vc.storage.set(nn,{x:Math.round(g_),y:Math.round(i_),zoom:Math.round(co*1000)/1000})}catch{}}async function O1(){try{let o=await Vc.storage.get(nn);if(!o||typeof o!=="object")return;let _=typeof o.x==="number"&&Number.isFinite(o.x)?o.x:0,c=typeof o.y==="number"&&Number.isFinite(o.y)?o.y:0,p=typeof o.zoom==="number"&&Number.isFinite(o.zoom)?o.zoom:1;g_=_,i_=c,co=Math.min(Tn,Math.max(V0,p)),Qc()}catch{}}function Sn(){gp.classList.add("bp-interacting")}function jT(){gp.classList.remove("bp-interacting"),go.classList.remove("bp-panning")}function k1(){go.addEventListener("pointerdown",(_)=>{if(_.button!==0)return;B_=!1;let c=_.target;if(!c)return;let p=c.closest("[data-node-id]");if(p){if(c.closest(".bp-node-head")&&p.dataset.nodeId)E1(p,p.dataset.nodeId,_);return}if(c===go||c===Y_||c===r_)Fo={pointerId:_.pointerId,startClientX:_.clientX,startClientY:_.clientY,originViewX:g_,originViewY:i_,moved:!1},go.classList.add("bp-panning"),Sn()}),window.addEventListener("pointermove",(_)=>{if(Uo){let c=(_.clientX-Uo.startClientX)/co,p=(_.clientY-Uo.startClientY)/co;if(!Uo.moved&&Math.hypot(c,p)<DT)return;Uo.moved=!0;let b=Math.round(Uo.originX+c),r=Math.round(Uo.originY+p),T={x:b,y:r};if(R0.set(Uo.id,T),E_.set(Uo.id,T),Uo.card.style.left=`${b}px`,Uo.card.style.top=`${r}px`,t)P0(t.nodes,E_);return}if(Fo){let c=_.clientX-Fo.startClientX,p=_.clientY-Fo.startClientY;if(!Fo.moved&&Math.hypot(c,p)<DT)return;Fo.moved=!0,g_=Fo.originViewX+c,i_=Fo.originViewY+p,Qc()}});let o=(_)=>{if(Uo&&Uo.pointerId===_.pointerId){let c=Uo;if(Uo=null,c.card.classList.remove("bp-dragging"),jT(),c.moved){B_=!0;let p=R0.get(c.id);if(p&&t)P0(t.nodes,E_),S1(c.id,p)}return}if(Fo&&Fo.pointerId===_.pointerId){let c=Fo;if(Fo=null,jT(),c.moved)B_=!0,tb()}};window.addEventListener("pointerup",o),window.addEventListener("pointercancel",o)}function E1(o,_,c){let p=E_.get(_);if(!p)return;Uo={id:_,card:o,pointerId:c.pointerId,startClientX:c.clientX,startClientY:c.clientY,originX:p.x,originY:p.y,moved:!1},o.classList.add("bp-dragging"),Sn()}async function S1(o,_){try{let c=await K("PATCH",`/nodes/${encodeURIComponent(o)}`,{position:_});if(c.status<200||c.status>=300)L(`节点位置保存失败：${J(c.json,c.status)}（画布上保留新位置）`)}catch(c){L(`节点位置保存失败：${Q(c)}（画布上保留新位置）`)}}function A1(o,_,c,p){let b=E("bp-node");if(b.dataset.nodeId=o.id,b.dataset.status=o.status,b.style.left=`${_}px`,b.style.top=`${c}px`,b.tabIndex=0,o.id===W)b.classList.add("bp-selected");let r=E("bp-node-head"),T=V("bp-dot");T.dataset.status=o.status;let f=o.numberLabel?`${o.numberLabel} ${o.title}`:o.title,k=V("bp-node-title",f);k.title=f;let n=o.agent||uo,S=V("bp-agent-badge",`[${n}]`);if(S.title=`节点类型：${t0(n)}`,r.append(T,k,S),o.status==="waiting"){let q=V("bp-wait-badge",`待批准 ${o.pendingCount??0}`);q.title=o.waitingReason?`等待：${o.waitingReason}`:"等待批准或表单答复",r.append(q)}if((o.receiptCount??0)>0){let q=V("bp-receipt-badge",`待收 ${o.receiptCount??0}`);q.title=`${o.receiptCount??0} 条节点收件（答/定），在收件箱里处理`,r.append(q)}let A=An(o),R=E("bp-node-status",A);if(o.status==="error"&&o.error)R.title=o.error;if(p){let q=o.directory??L_,y=V("bp-proj-badge",Fb(q));y.title=`项目：${q}`,R.append(y)}let U=o.prompt.replace(/\s+/g," ").trim(),i=E("bp-node-prompt",U||"（无任务描述）");i.title=o.prompt.trim();let N=E("bp-node-actions"),u=P(o.status==="error"?"重试":"运行","bp-mini bp-mini-run");u.dataset.action="run";let F=P("停止","bp-mini bp-mini-stop");return F.dataset.action="stop",N.append(u,F),b.append(r,R,i,N),b}function An(o){if(o.status==="waiting"){let _=o.pendingCount??0,c=o.waitingReason?` · ${o.waitingReason}`:"";return`${KT.waiting}${_>0?` (${_})`:""}${c}`}return KT[o.status]??o.status}function po(){let o=new Map((t?.nodes??[]).map((A)=>[A.id,A]));for(let A of r_.querySelectorAll(".bp-node")){let R=A.dataset.nodeId??"",U=o.get(R),i=U?.status==="running",N=U?.status==="waiting",u=A.querySelector('[data-action="run"]'),F=A.querySelector('[data-action="stop"]');if(u)u.textContent=U?.status==="error"?"重试":"运行",u.disabled=i||w.has(`run:${R}`),u.title=N?yT:U?.status==="error"&&U.error?U.error:"";if(F)F.disabled=!i||w.has(`stop:${R}`)}let _=W?o.get(W):void 0,c=_?.status==="running",p=_?.status==="waiting",b=_?eo===_.id:!1,r=_?w.has(`edit:${_.id}`):!1;Hc.textContent=_?.status==="error"?"重试":"运行",Hc.disabled=!_||c||w.has(`run:${W}`),Hc.title=p?yT:_?.status==="error"?"清除失败状态并重新发送节点任务":"",Rp.disabled=!_||w.has(`run:${W??""}`),Xb.disabled=!_||!c||w.has(`stop:${W}`),ub.disabled=!_||b||r,Tc.disabled=!_||w.has(`del:${W}`),Vb.disabled=!b||r,Lb.disabled=r,Wb.disabled=!_||w.has("say");let T=_?w.has(`model:${_.id}`):!1,f=Array.isArray(fo)&&fo.length>0,k=F_(s_(Ao.value));Ao.disabled=!_||T||!f,to.disabled=!_||T||!k||k.variants.length===0;let n=_?w.has(`agent:${_.id}`):!1;yo.disabled=!_||n||!Array.isArray(d)||d.length===0;let S=w.has("start-all")||w.has("stop-all");Nb.disabled=S,$b.disabled=S}function hn(){for(let o of r_.querySelectorAll(".bp-node"))o.classList.toggle("bp-selected",o.dataset.nodeId===W)}function X0(o){if(W===o)return;kc(),j0(),W=o,Ab="",hb=null,Bo.value="",Z0(),F0(),__.hidden=!1,jo.replaceChildren(E("bp-msg-empty","加载消息中…")),hn(),f_(),po(),db(o)}function Ip(){if(W===null&&__.hidden)return;kc(),j0(),W=null,Ab="",hb=null,Bo.value="",Z0(),F0(),__.hidden=!0,jo.replaceChildren(),hn(),po()}function f_(){let o=t?.nodes.find((A)=>A.id===W);if(!o){if(!W)__.hidden=!0;return}__.hidden=!1,fb.dataset.status=o.status;let _=o.numberLabel?`${o.numberLabel} ${o.title}`:o.title;zc.textContent=_,zc.title=_,i0.textContent=An(o);let c=o.numberLabel??(typeof o.number==="number"?`N${o.number}`:""),p=t0(o.agent||uo);M0.textContent=[c?`编号 ${c}`:"",`类型 ${p}`].filter(Boolean).join(" · ");let b=(o.description??"").trim();tc.hidden=!b,tc.textContent=b?`简介：${b}`:"",tc.title=b;let r=(o.lastNote??"").trim();Jc.hidden=!r,Jc.textContent=r?`近况：${r}`:"",Jc.title=r;let T=o.directory??null;Mb.textContent=T?`项目：${T}`:"项目：默认目录（未记录）",Mb.title=T??"该节点创建时未记录目录（旧数据），按默认目录处理";let f=o.status==="error";if(xp.hidden=!f,f)G0.textContent=o.error||"节点执行失败";let k=o.prompt.trim();Cp.textContent=k||"（无任务描述）",Cp.classList.toggle("bp-placeholder",!k);let n=eo===o.id;if(!n&&eo!==null)j0();if(zc.hidden=n,Cp.hidden=n,np.hidden=!n,n)ap();if(b_&&b_.nodeId!==o.id)kc();let S=Vn(o.id);if(Tc.textContent=S?"再点一次确认删除":"删除节点",l_.hidden=!S,b_!==null&&!S)kc();if(R1(o),G1(o),Xn(o)){if(xc!==o.id)F0()}else{let A=Tb==="running"||Tb==="waiting";if(oc||xc===o.id){if(un(),A)db(o.id)}}Tb=o.status,po()}function Fc(o){return JSON.stringify([o.providerID,o.id])}function F_(o){if(!o||!Array.isArray(fo))return null;return fo.find((_)=>_.providerID===o.providerID&&_.id===o.id)??null}function K0(o){return`${o.providerID} / ${o.name||o.id}`}function Un(o){if(!o)return"默认模型";let _=F_(o),c=_?_.name||_.id:o.id;return o.variant?`${c} · ${o.variant}`:c}function s_(o){if(!o)return null;try{let _=JSON.parse(o);if(Array.isArray(_)&&typeof _[0]==="string"&&typeof _[1]==="string")return{providerID:_[0],id:_[1]}}catch{}return null}async function y0(o=!1){if(o0)return;if(ib&&!o)return;o0=!0;try{let _=await K("GET","/models");if(_.status>=200&&_.status<300&&_.json&&Array.isArray(_.json.models))fo=_.json.models,ib=!0,P_=null;else fo=null,P_=J(_.json??{},_.status)}catch(_){fo=null,P_=Q(_)}finally{if(o0=!1,!Jo.hidden)Cn();if(!__.hidden)f_();if(!Yo.hidden)Qn()}}async function jb(o=!1){if(Br)return;if(!o&&C_!==null)return;Br=!0;try{let _=await K("GET","/projects");if(_.status>=200&&_.status<300&&_.json&&Array.isArray(_.json.projects))C_=_.json.projects,qr=null;else qr=J(_.json??{},_.status)}catch(_){qr=Q(_)}finally{if(Br=!1,kn(),!Jo.hidden)Rn(!0)}}function h1(){let o=[];if(Array.isArray(C_)){for(let c of C_)if(!o.includes(c.directory))o.push(c.directory)}let _=Wo||L_;if(!o.includes(_))o.push(_);return o}function an(o){if(ho&&o.includes(ho))return ho;let _=Wo||L_;if(o.includes(_))return _;return o[0]??_}function Rn(o=!1){if(!Ko)return;let _=Ko.value,c=h1();Ko.replaceChildren();for(let b of c){let r=document.createElement("option");r.value=b,r.textContent=`${Fb(b)} — ${b}`,r.title=b,Ko.append(r)}let p=o&&_&&c.includes(_)?_:an(c);if(Ko.value=p,Ko.value!==p)Ko.value=c[0]??""}var Oc={key:"",variant:""};function Cn(){if(!_o)return;let o=Oc.key;_o.replaceChildren();let _=document.createElement("option");_.value="";let c=n_?.defaultModel??null;if(Array.isArray(fo)){_.textContent=c?`默认（${Un(c)}）`:"默认（跟随 OpenCode）",_.title=c?"使用设置里的默认模型":"不指定模型，由 OpenCode 决定",_o.disabled=!1,_o.append(_);for(let p of fo){let b=document.createElement("option");b.value=Fc(p),b.textContent=K0(p),b.title=`${p.providerID}/${p.id}`,_o.append(b)}if(_o.value=o,_o.value!==o)_o.value=""}else if(P_!==null)_.textContent="模型列表加载失败（将使用默认模型）",_o.disabled=!0,_o.append(_),_o.value="";else _.textContent="加载模型列表中…",_o.disabled=!0,_o.append(_),_o.value="";gn(Oc.variant)}function gn(o=""){if(!Mo)return;let _=s_(_o.value),c=F_(_),p=c&&Array.isArray(c.variants)?c.variants:[];Mo.replaceChildren();let b=document.createElement("option");b.value="",b.textContent="默认",Mo.append(b);for(let r of p){let T=document.createElement("option");T.value=r.id,T.textContent=r.id,Mo.append(T)}if(o&&!p.some((r)=>r.id===o)){let r=document.createElement("option");r.value=o,r.textContent=o,Mo.append(r)}Mo.value=o,Mo.disabled=!_||!c||p.length===0}function sT(){let o=n_?.defaultModel??null;Oc={key:o?Fc(o):"",variant:o?.variant??""},Cn()}function U1(){let o=s_(_o.value);if(!o)return null;let _=Mo.value||void 0;return _?{...o,variant:_}:o}function a1(o){return JSON.stringify([o.id,o.model??null,Array.isArray(fo)?fo.map((_)=>[_.providerID,_.id,_.name,_.variants.map((c)=>c.id).join("|")]):null,P_])}function Gn(o){let _=F_(s_(Ao.value)),c=_&&Array.isArray(_.variants)?_.variants:[];to.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="默认",to.append(p);for(let b of c){let r=document.createElement("option");r.value=b.id,r.textContent=b.id,to.append(r)}if(o&&!c.some((b)=>b.id===o)){let b=document.createElement("option");b.value=o,b.textContent=o,to.append(b)}to.value=o}function R1(o){let _=o.model??null;if(Ib.textContent=`当前模型：${Un(_)}`,Ib.title=_?`${_.providerID}/${_.id}${_.variant?" · "+_.variant:""}`:"跟随 OpenCode 默认模型",w.has(`model:${o.id}`))return;let c=a1(o),p=_?Fc(_):"",b=_?.variant??"";if(c!==QT){QT=c,Ao.replaceChildren();let k=document.createElement("option");if(k.value="",k.textContent=Array.isArray(fo)?"默认模型":P_!==null?"模型列表加载失败":"默认模型（加载中…）",Ao.append(k),Array.isArray(fo))for(let n of fo){let S=document.createElement("option");S.value=Fc(n),S.textContent=K0(n),S.title=`${n.providerID}/${n.id}`,Ao.append(S)}if(_&&!F_(_)){let n=document.createElement("option");n.value=p,n.textContent=`${_.providerID} / ${_.id}`,Ao.append(n)}if(Ao.value=p,Ao.value!==p)Ao.value="";Gn(b)}let r=w.has(`model:${o.id}`),T=F_(s_(Ao.value)),f=T&&Array.isArray(T.variants)?T.variants:[];Ao.disabled=!Array.isArray(fo)||fo.length===0||r,to.disabled=r||!T||f.length===0}function C1(){let o=s_(Ao.value);if(!o)return null;let _=to.value||void 0;return _?{...o,variant:_}:o}async function dT(){let o=W;if(!o)return;let _=`model:${o}`;if(w.has(_))return;if(!Array.isArray(fo)){L("模型列表尚未加载，无法切换模型","error"),f_();return}let c=C1();w.add(_),po();try{let p=await K("POST",`/nodes/${encodeURIComponent(o)}/model`,{model:c});if(p.status>=200&&p.status<300){let b=p.json?.node;if(b&&b.id===o&&t){let r=t.nodes.map((T)=>T.id===o?{...T,model:b.model??null}:T);fc({nodes:r,liveCount:t.liveCount})}So()}else L(`切换模型失败：${J(p.json??{},p.status)}`,"error")}catch(p){L(`切换模型失败：${Q(p)}`,"error")}finally{w.delete(_),f_(),po()}}function t0(o){let _=Array.isArray(d)?d.find((c)=>c.id===o):null;if(_&&_.name&&_.name!==o)return`${_.name} (${o})`;return o}function sb(o){return o.name&&o.name!==o.id?`${o.name} (${o.id})`:o.id}async function J0(o=!1){if(_0)return;if(Gb&&!o)return;_0=!0;try{let _=await K("GET","/agents");if(_.status>=200&&_.status<300&&_.json&&Array.isArray(_.json.agents))d=_.json.agents,Gb=!0,X_=null;else d=null,X_=J(_.json??{},_.status)}catch(_){d=null,X_=Q(_)}finally{if(_0=!1,!Jo.hidden)wn();if(!__.hidden)f_();if(!Yo.hidden)Qn()}}function Y0(){return n_?.defaultAgent?.trim()||uo}var Pp=null;function wn(){if(!ko)return;ko.replaceChildren();let o=Y0(),_=document.createElement("option");if(_.value="",_.textContent=`默认（${o}）`,_.title="使用设置里的默认节点类型",ko.append(_),Array.isArray(d)&&d.length>0){ko.disabled=!1;for(let p of d){let b=document.createElement("option");b.value=p.id,b.textContent=sb(p),b.title=`节点类型（OpenCode agent）：${p.id}`,ko.append(b)}let c=Pp===null?o:Pp;if(ko.value=c,ko.value!==c)ko.value=""}else if(X_!==null)_.textContent=`节点类型列表加载失败（将使用默认 ${o}）`,ko.disabled=!0,ko.value="";else _.textContent="加载节点类型中…",ko.disabled=!0,ko.value=""}function mT(){Pp=null,wn()}function g1(){return ko.value||""}function i1(o){return JSON.stringify([o.id,o.agent??uo,Array.isArray(d)?d.map((_)=>[_.id,_.name]):null,X_])}function G1(o){let _=o.agent||uo;if(Pb.textContent=`当前类型：${t0(_)}`,Pb.title=`节点类型（OpenCode agent）：${_}`,w.has(`agent:${o.id}`))return;let c=i1(o);if(c!==FT){if(FT=c,yo.replaceChildren(),Array.isArray(d))for(let b of d){let r=document.createElement("option");r.value=b.id,r.textContent=sb(b),r.title=`节点类型（OpenCode agent）：${b.id}`,yo.append(r)}if(!Array.isArray(d)||!d.some((b)=>b.id===_)){let b=document.createElement("option");b.value=_,b.textContent=X_!==null&&!Array.isArray(d)?`${_}（类型列表加载失败）`:_,yo.append(b)}}if(yo.value!==_)yo.value=_;let p=w.has(`agent:${o.id}`);yo.disabled=p||!Array.isArray(d)||d.length===0}async function w1(){let o=W;if(!o)return;let _=`agent:${o}`;if(w.has(_))return;if(!Array.isArray(d)){L("节点类型列表尚未加载，无法切换","error"),f_();return}let c=yo.value;w.add(_),po();try{let p=await K("POST",`/nodes/${encodeURIComponent(o)}/agent`,{agent:c});if(p.status>=200&&p.status<300){let b=p.json?.node;if(b&&b.id===o&&t){let r=t.nodes.map((T)=>T.id===o?{...T,agent:b.agent??c}:T);fc({nodes:r,liveCount:t.liveCount})}So()}else L(`切换节点类型失败：${J(p.json??{},p.status)}`,"error")}catch(p){L(`切换节点类型失败：${Q(p)}`,"error")}finally{w.delete(_),f_(),po()}}function Z0(){if(S_=[],Yb=null,Rb="",T_)T_.replaceChildren(),T_.hidden=!0}function N1(){if(S_.length===0&&Rb===""&&Yb===null)return;Z0()}async function $1(o){let _;try{_=await K("GET",`/nodes/${encodeURIComponent(o)}/pending`)}catch(c){ip(`服务不可用：${Q(c)}`);return}if(W!==o)return;if(_.status>=200&&_.status<300&&_.json&&Array.isArray(_.json.pending))S_=_.json.pending,Yb=o,Nn();else if(_.status!==404)L(`读取待办失败：${J(_.json??{},_.status)}`,"error")}function Nn(){let o=JSON.stringify(S_);if(o===Rb)return;if(Rb=o,T_.replaceChildren(),T_.hidden=S_.length===0,S_.length===0)return;T_.append(E("bp-pending-title",`待处理（${S_.length}）`));let _=Yb;for(let c of S_)T_.append(c.kind==="permission"?Mn(c,_):Pn(c,_))}function $n(o,_){return`${o??""}::${_}`}function Mn(o,_){let c=E("bp-pending-card");c.dataset.pendingKind="permission",c.dataset.pendingId=o.id;let p=E("bp-pending-head");if(p.append(V("bp-pending-kind","权限请求"),V("bp-pending-action",o.action||"unknown")),c.append(p),o.message)c.append(E("bp-pending-msg",o.message));let b=Array.isArray(o.resources)?o.resources:[];if(b.length>0){let n=E("bp-pending-resources");for(let S of b)n.append(E("bp-pending-resource",String(S)));c.append(n)}let r=E("bp-pending-actions"),T=P("批准 (once)","bp-btn bp-btn-primary bp-sm");T.addEventListener("click",()=>void Gp(o,{decision:"once"},{nodeId:_}));let f=P("总是允许 (always)","bp-btn bp-sm");f.addEventListener("click",()=>void Gp(o,{decision:"always"},{nodeId:_}));let k=P("拒绝 (reject)","bp-btn bp-btn-danger bp-sm");return k.addEventListener("click",()=>void Gp(o,{decision:"reject"},{nodeId:_})),r.append(T,f,k),c.append(r),c}function qT(o){if(o===void 0||o===null)return"";if(Array.isArray(o))return o.map(String).join(",");return String(o)}function Q0(o,_){if(o.hidden)return!1;if(!Array.isArray(o.when)||o.when.length===0)return!0;for(let c of o.when){if(!c||typeof c.key!=="string")continue;let p=qT(_[c.key])===qT(c.value);if(c.op==="eq"&&!p)return!1;if(c.op==="neq"&&p)return!1}return!0}function In(o){let _={};for(let c of o)_[c.field.key]=c.read();return _}function M1(o,_){if(o.type==="boolean")return _.checked;if(o.type==="multiselect")return Array.from(_.selectedOptions).map((p)=>p.value);return _.value}function I1(o,_,c,p){let b=E("bp-form-field");b.dataset.fieldKey=_.key;let r=_.title||_.key,T=c[_.key]!==void 0?c[_.key]:_.default;if(_.type==="external"){if(b.append(E("bp-form-label",`${r}（外部内容，无需填写）`)),_.description)b.append(E("bp-form-desc",_.description));if(typeof _.url==="string"&&_.url){let S=document.createElement("a");S.href=_.url,S.target="_blank",S.rel="noreferrer",S.textContent=_.url,S.className="bp-form-link",b.append(S)}return null}let f;if(_.type==="boolean"){let S=document.createElement("label");S.className="bp-form-check";let A=document.createElement("input");if(A.type="checkbox",A.checked=T===!0,S.append(A,V("",r)),b.append(S),_.description)b.append(E("bp-form-desc",_.description));f=A}else{let S=document.createElement("label");if(S.className="bp-form-label",S.textContent=`${r}${_.required?" *":""}`,b.append(S),_.type==="string"&&Array.isArray(_.options)&&_.options.length>0){let A=document.createElement("select");A.className="bp-input";let R=document.createElement("option");R.value="",R.textContent=_.required?"请选择…":"（不填写）",A.append(R);for(let i of _.options){let N=document.createElement("option");if(N.value=String(i.value),N.textContent=i.label||i.value,i.description)N.title=i.description;A.append(N)}let U=typeof T==="string"?T:"";if(A.value=U,A.value!==U)A.value="";f=A}else if(_.type==="multiselect"){let A=document.createElement("select");A.className="bp-input",A.multiple=!0;let R=Array.isArray(_.options)?_.options:[];A.size=Math.min(Math.max(R.length,2),5);let U=new Set(Array.isArray(T)?T.map(String):[]);for(let i of R){let N=document.createElement("option");if(N.value=String(i.value),N.textContent=i.label||i.value,i.description)N.title=i.description;N.selected=U.has(String(i.value)),A.append(N)}f=A}else if(_.type==="number"||_.type==="integer"){let A=document.createElement("input");if(A.type="number",A.className="bp-input",A.step=_.type==="integer"?"1":"any",typeof _.minimum==="number")A.min=String(_.minimum);if(typeof _.maximum==="number")A.max=String(_.maximum);A.value=typeof T==="number"||typeof T==="string"?String(T):"",f=A}else{let A=document.createElement("input");if(A.type=_.format==="email"?"email":_.format==="uri"?"url":_.format==="date"?"date":_.format==="date-time"?"datetime-local":"text",A.className="bp-input",_.placeholder)A.placeholder=_.placeholder;if(typeof _.minLength==="number")A.minLength=_.minLength;if(typeof _.maxLength==="number")A.maxLength=_.maxLength;A.value=typeof T==="string"?T:"",f=A}if(b.append(f),_.description)b.append(E("bp-form-desc",_.description))}let k;k={field:_,wrap:b,read:()=>M1(_,f)};let n=()=>{let S=Cb.get(o)??{};S[_.key]=k.read(),Cb.set(o,S);let A={};for(let R of p)A[R.field.key]=R.read();A[_.key]=k.read();for(let R of p)R.wrap.hidden=!Q0(R.field,A)};return f.addEventListener("input",n),f.addEventListener("change",n),p.push(k),k}function P1(o){let _={},c=In(o);for(let p of o){let b=p.field;if(!Q0(b,c))continue;let r=b.title||b.key,T=c[b.key];if(b.type==="string"){let f=typeof T==="string"?T:T===void 0||T===null?"":String(T);if(f===""){if(b.required)return{answer:_,error:`请填写「${r}」`};continue}_[b.key]=f}else if(b.type==="number"||b.type==="integer"){let f=typeof T==="string"?T.trim():T===void 0||T===null?"":String(T);if(f===""){if(b.required)return{answer:_,error:`请填写「${r}」`};continue}let k=Number(f);if(!Number.isFinite(k))return{answer:_,error:`「${r}」必须是数字`};if(b.type==="integer"&&!Number.isInteger(k))return{answer:_,error:`「${r}」必须是整数`};_[b.key]=k}else if(b.type==="boolean")_[b.key]=T===!0;else if(b.type==="multiselect"){let f=Array.isArray(T)?T.map(String):[];if(f.length===0){if(b.required)return{answer:_,error:`请至少选择一项「${r}」`};continue}_[b.key]=f}else if(typeof T==="string"&&T!=="")_[b.key]=T;else if(b.required)return{answer:_,error:`请填写「${r}」`}}return{answer:_}}function Pn(o,_){let c=o.form??{id:o.id,title:o.title??"",fields:[]},p=c.title||o.title||o.id,b=E("bp-pending-card");b.dataset.pendingKind="form",b.dataset.pendingId=o.id;let r=E("bp-pending-head");r.append(V("bp-pending-kind","表单"),V("bp-pending-action",p)),b.append(r);let T=$n(_,o.id),f=Cb.get(T)??{},k=[],n=E("bp-form-fields"),S=Array.isArray(c.fields)?c.fields:[];for(let N of S){if(!N||typeof N.key!=="string"||N.hidden)continue;let u=I1(T,N,f,k);if(u)n.append(u.wrap)}if(k.length===0)n.append(E("bp-form-desc","这个表单没有可填写的字段，可直接提交。"));let A=In(k);for(let N of k)N.wrap.hidden=!Q0(N.field,A);b.append(n);let R=E("bp-pending-actions"),U=P("提交","bp-btn bp-btn-primary bp-sm");U.addEventListener("click",()=>{let N=P1(k);if(N.error){let u=`表单「${p}」：${N.error}`;if(_&&!Eo.hidden)io(u);else L(u,"error");return}Gp(o,{body:{answer:N.answer}},{nodeId:_})});let i=P("取消表单","bp-btn bp-sm");return i.addEventListener("click",()=>void Gp(o,{cancel:!0},{nodeId:_})),R.append(U,i),b.append(R),b}function BT(o,_,c){for(let p of[T_,e_]){if(!p)continue;for(let b of p.querySelectorAll(".bp-pending-card")){if(b.dataset.pendingKind!==o||b.dataset.pendingId!==_)continue;for(let r of b.querySelectorAll("button, input, select"))r.disabled=c;b.classList.toggle("bp-pending-busy",c)}}}async function Gp(o,_,c={}){let p=c.nodeId!==void 0?c.nodeId:W;if(!p)return;let b=`reply:${o.kind}:${o.id}`;if(w.has(b))return;w.add(b),BT(o.kind,o.id,!0);let r={kind:o.kind,id:o.id,..._};try{let T=await K("POST",`/nodes/${encodeURIComponent(p)}/reply`,r);if(T.status>=200&&T.status<300){if(W===p){if(S_=S_.filter((k)=>!(k.kind===o.kind&&k.id===o.id)),Nn(),t?.nodes.find((k)=>k.id===p))f_()}if(!Eo.hidden)Wc=Wc.filter((f)=>!(f.nodeId===p&&f.kind===o.kind&&f.id===o.id)),s0(),io(null);Cb.delete($n(p,o.id)),So()}else{let f=`提交失败：${J(T.json??{},T.status)}`;if(!Eo.hidden)io(f);else L(f,"error")}}catch(T){let f=`提交失败：${Q(T)}`;if(!Eo.hidden)io(f);else L(f,"error")}finally{w.delete(b),BT(o.kind,o.id,!1),po()}}function Xn(o){return o.status==="running"||o.status==="waiting"||(o.pendingCount??0)>0}function F0(){if(oc=null,xc=null,wb="",Tb=null,Io)Io.hidden=!0,Io.scrollTop=0;if(a_)a_.replaceChildren();if(R_)R_.textContent="",R_.classList.remove("bp-placeholder-text");if(nc)nc.textContent="";if(A_)A_.hidden=!0}function un(){if(oc=null,xc=null,wb="",Io)Io.hidden=!0;if(a_)a_.replaceChildren();if(R_)R_.textContent="",R_.classList.remove("bp-placeholder-text");if(nc)nc.textContent="";if(A_)A_.hidden=!0}async function X1(){if(!Sb||c0)return;let o=W;if(!o)return;let _=t?.nodes.find((c)=>c.id===o);if(!_||!Xn(_)){if(oc||xc)un();return}c0=!0;try{let c;try{c=await K("GET",`/nodes/${encodeURIComponent(o)}/live`)}catch{return}if(W!==o)return;if(c.status>=200&&c.status<300&&c.json&&typeof c.json==="object"){if(oc=c.json,xc=o,u1(),oc.status==="idle"&&_.status!=="idle")So()}}finally{c0=!1}}function u1(){let o=oc,_=xc;if(!o||!_||W!==_)return;let c=o.current??{text:"",reasoning:"",tools:[]},p=Array.isArray(c.tools)?c.tools:[],b=typeof c.text==="string"?c.text:"",r=typeof c.reasoning==="string"?c.reasoning:"",T=typeof o.status==="string"?o.status:"";Io.hidden=!1,w0.textContent=T==="waiting"?"实时输出（等待批准/答复）":"实时输出";let f=JSON.stringify([_,T,b,r,p.map((S)=>[S.name,S.state,S.detail??""])]);if(f===wb)return;let k=Io.scrollHeight-Io.scrollTop-Io.clientHeight<48;wb=f,a_.hidden=p.length===0,a_.replaceChildren();for(let S of p){let A=E("bp-liveout-tool");A.dataset.state=S.state;let R=S.name||"tool";A.textContent=`[tool] ${R} ${S.state}${S.detail?" · "+S.detail:""}`,A.title=A.textContent,a_.append(A)}A_.hidden=r==="",nc.textContent=r;let n=!b&&p.length===0&&!r;if(R_.textContent=n?"等待模型输出…":b,R_.classList.toggle("bp-placeholder-text",n),k)Io.scrollTop=Io.scrollHeight}async function db(o){let _;try{_=await K("GET",`/nodes/${encodeURIComponent(o)}/messages`)}catch(c){ip(`服务不可用：${Q(c)}`);return}if(W!==o)return;if(_.status>=200&&_.status<300&&_.json&&Array.isArray(_.json.messages))V1(o,_.json.messages);else if(_.status!==404)L(`读取消息失败：${J(_.json??{},_.status)}`,"error")}function V1(o,_){let c=JSON.stringify(_),p=hb===o;if(p&&c===Ab)return;let b=!p||jo.scrollHeight-jo.scrollTop-jo.clientHeight<48;if(Ab=c,hb=o,jo.replaceChildren(),_.length===0){jo.append(E("bp-msg-empty","还没有消息。点击「运行」让节点开始工作，或在下方发送消息。"));return}for(let r of _)jo.append(L1(r));if(b)jo.scrollTop=jo.scrollHeight}function L1(o){let _=o.role==="user"||o.role==="assistant"?o.role:"other",c=E(`bp-msg bp-msg-${_}`),p=E("bp-bubble"),b=typeof o.text==="string"?o.text:"",r=Array.isArray(o.tools)?o.tools:[];if(b)p.append(E("bp-msg-text",b));for(let T of r)p.append(E("bp-tool",`[tool] ${T}`));if(!b&&r.length===0)p.append(E("bp-tool","…"));return c.append(p),c}async function bp(o,_){let c=`${_}:${o}`;if(w.has(c))return;w.add(c),po();let p=t?.nodes.find((f)=>f.id===o),b=_==="run"&&p?.status==="error",r=_==="stop"?"stop":b?"retry":"start",T=_==="stop"?"停止":b?"重试":"启动";try{let f=await K("POST",`/nodes/${encodeURIComponent(o)}/${r}`);if(!(f.status>=200&&f.status<300))L(`${T}失败：${J(f.json??{},f.status)}`,"error")}catch(f){L(`${T}失败：${Q(f)}`,"error")}finally{w.delete(c),po(),So()}}async function vT(o){if(w.has("start-all")||w.has("stop-all"))return;w.add(o),po();let _=o==="start-all"?"全部启动":"全部停止";try{let c=await K("POST",`/${o}`);if(c.status>=200&&c.status<300){let b=((c.json??{}).results??[]).filter((r)=>!r.ok);if(b.length>0){let r=b[0],T=`${r.title??r.id}：${r.error??"失败"}${r.detail?" — "+r.detail:""}`;L(`${_}：${b.length} 个节点失败（${T}）`,"warn",8000)}}else L(`${_}失败：${J(c.json??{},c.status)}`,"error")}catch(c){L(`${_}失败：${Q(c)}`,"error")}finally{w.delete(o),po(),So()}}async function lT(){let o=W;if(!o)return;let _=Bo.value.trim();if(!_){Bo.focus();return}if(w.has("say"))return;w.add("say"),po();try{let c=await K("POST",`/nodes/${encodeURIComponent(o)}/say`,{text:_});if(c.status>=200&&c.status<300){if(W===o)Bo.value="";await db(o),So()}else L(`发送失败：${J(c.json??{},c.status)}`,"error")}catch(c){L(`发送失败：${Q(c)}`,"error")}finally{w.delete("say"),po()}}function kc(){if(b_===null)return;b_=null,window.clearTimeout(a0),Tc.textContent="删除节点",l_.hidden=!0,cc.checked=!1}function Vn(o){return b_!==null&&b_.nodeId===o&&Date.now()<b_.expireAt}function Ln(){window.clearTimeout(a0),a0=window.setTimeout(()=>{let o=b_;if(!o||Date.now()<o.expireAt)return;kc()},L0+50)}function W1(){if(!b_)return;b_.expireAt=Date.now()+L0,Ln()}function z1(){let o=W;if(!o)return;if(Vn(o)){let _=cc.checked;kc(),H1(o,_);return}b_={nodeId:o,expireAt:Date.now()+L0},Ln(),cc.checked=!1,l_.hidden=!1,Tc.textContent="再点一次确认删除"}async function H1(o,_){let c=`del:${o}`;if(w.has(c))return;w.add(c),po();try{let p=await K("DELETE",`/nodes/${encodeURIComponent(o)}`,{deleteSession:_});if(p.status>=200&&p.status<300){let b=p.json??{};if(typeof b.sessionDeleteError==="string"&&b.sessionDeleteError)L(`节点已移入回收站，但删除 OpenCode 会话失败：${b.sessionDeleteError}`,"warn",8000);if(W===o)Ip();if(So(),!U_.hidden)Xp()}else L(`删除失败：${J(p.json??{},p.status)}`,"error")}catch(p){L(`删除失败：${Q(p)}`,"error")}finally{w.delete(c),po()}}function j0(){if(eo=null,k_=null,u_)u_.hidden=!0,u_.textContent=""}function ap(){if(!u_)return;u_.hidden=!k_,u_.textContent=k_??""}function D1(){let o=W;if(!o)return;let _=t?.nodes.find((c)=>c.id===o);if(!_)return;kc(),eo=o,k_=null,so.value=_.title,K_.value=_.prompt,f_(),po(),so.focus()}function T0(){if(eo===null)return;eo=null,k_=null,f_(),po()}async function n0(){let o=eo;if(!o)return;let _=`edit:${o}`;if(w.has(_))return;let c=so.value.trim();if(!c){k_="节点名称不能为空",ap(),po(),so.focus();return}w.add(_),k_=null,ap(),po();try{let p=await K("PATCH",`/nodes/${encodeURIComponent(o)}`,{title:c,prompt:K_.value.trim()}),b=p.json?.node;if(p.status>=200&&p.status<300&&b&&b.id===o){if(eo===o)eo=null,k_=null;if(t){let r=t.nodes.map((T)=>T.id===o?{...T,title:b.title,prompt:b.prompt}:T);fc({...t,nodes:r})}So()}else if(eo===o)k_=`保存失败：${J(p.json??{},p.status)}`,ap()}catch(p){if(eo===o)k_=`保存失败：${Q(p)}`,ap()}finally{w.delete(_),po()}}function Wn(){if(!_c)return;_c.textContent=`回收站 (${W0})`,_c.title="打开回收站"}function K1(o){if(typeof o!=="number"||!Number.isFinite(o))return"";let _=new Date(o),c=(p)=>String(p).padStart(2,"0");return`${_.getFullYear()}-${c(_.getMonth()+1)}-${c(_.getDate())} ${c(_.getHours())}:${c(_.getMinutes())}:${c(_.getSeconds())}`}function y1(){U_.hidden=!1,j_(),Xp()}function f0(){U_.hidden=!0}async function Xp(){let o;try{o=await K("GET","/trash")}catch(_){L(`读取回收站失败：${Q(_)}`,"error");return}if(!(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.items))){L(`读取回收站失败：${J(o.json??{},o.status)}`,"error");return}Lc=o.json.items,W0=Lc.length,Wn(),j_()}function j_(){if(!$c)return;if($c.replaceChildren(),Lc.length===0)$c.append(E("bp-trash-empty","回收站是空的"));else for(let o of Lc)$c.append(t1(o));Db.disabled=Qo||Lc.length===0,Dc.disabled=Qo}function t1(o){let _=E("bp-trash-item");_.dataset.trashId=o.id;let c=E("bp-trash-item-head"),p=V("bp-trash-item-title",o.title);p.title=o.title,c.append(p);let b=E("bp-trash-item-meta"),r=V("",`删除时间：${K1(o.deletedAt)}`);r.title=String(o.deletedAt);let T=V("",o.sessionId?"已绑定 OpenCode 会话":"未绑定会话");if(o.sessionId)T.title=o.sessionId;b.append(r,T);let f=E("bp-trash-item-actions"),k=P("恢复","bp-btn bp-btn-primary bp-sm");k.disabled=Qo,k.addEventListener("click",()=>void J1(o.id));let n=P("彻底删除","bp-btn bp-btn-danger bp-sm");return n.disabled=Qo,n.addEventListener("click",()=>void Y1(o.id)),f.append(k,n),_.append(c,b,f),_}async function J1(o){if(Qo)return;Qo=!0,j_();try{let _=await K("POST",`/trash/${encodeURIComponent(o)}/restore`);if(_.status>=200&&_.status<300)await Xp(),So();else L(`恢复失败：${J(_.json??{},_.status)}`,"error")}catch(_){L(`恢复失败：${Q(_)}`,"error")}finally{Qo=!1,j_()}}async function Y1(o){if(Qo)return;let _=Dc.checked;Qo=!0,j_();try{let c=await K("DELETE",`/trash/${encodeURIComponent(o)}`,{deleteSession:_});if(c.status>=200&&c.status<300){let p=c.json??{};if(typeof p.sessionDeleteError==="string"&&p.sessionDeleteError)L(`节点已彻底删除，但删除 OpenCode 会话失败：${p.sessionDeleteError}`,"warn",8000);await Xp(),So()}else L(`彻底删除失败：${J(c.json??{},c.status)}`,"error")}catch(c){L(`彻底删除失败：${Q(c)}`,"error")}finally{Qo=!1,j_()}}async function Z1(){if(Qo||Lc.length===0)return;let o=Dc.checked;Qo=!0,j_();try{let _=await K("POST","/trash/empty",{deleteSession:o});if(_.status>=200&&_.status<300){let c=_.json??{},p=Array.isArray(c.sessionDeleteErrors)?c.sessionDeleteErrors.length:0;if(p>0)L(`回收站已清空：移除 ${c.removed??0} 个节点，删除 ${c.sessionsDeleted??0} 个会话，${p} 个会话删除失败`,"warn",8000);await Xp(),So()}else L(`清空回收站失败：${J(_.json??{},_.status)}`,"error")}catch(_){L(`清空回收站失败：${Q(_)}`,"error")}finally{Qo=!1,j_()}}function Q1(){if(!bc)return;bc.textContent=`收件箱 (${fn+On})`,bc.title="打开收件箱（待处理的权限/表单与节点收件）"}function io(o){if(!Kc)return;Kc.textContent=o??"",Kc.hidden=!o}function F1(){io(null),Eo.hidden=!1,s0(),d0(),zn()}function O0(){Eo.hidden=!0,io(null)}async function zn(){if(lr)return;lr=!0;try{let[o,_]=await Promise.allSettled([K("GET","/inbox"),K("GET","/receipts")]),c=!1;if(o.status==="rejected"){let p=`读取收件箱失败：${Q(o.reason)}`;if(!Eo.hidden)io(p);else L(p,"error")}else{let p=o.value;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.items))Wc=p.json.items,s0(),c=!0;else{let b=`读取收件箱失败：${J(p.json??{},p.status)}`;if(!Eo.hidden)io(b);else L(b,"error")}}if(_.status==="rejected"){let p=`读取节点收件失败：${Q(_.reason)}`;if(!Eo.hidden)io(p)}else{let p=_.value;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.receipts))v_=p.json.receipts,d0();else if(c||!Eo.hidden){let b=`读取节点收件失败：${J(p.json??{},p.status)}`;if(!Eo.hidden)io(b)}}}finally{lr=!1}}function s0(){if(!e_)return;let o=JSON.stringify(Wc);if(o===YT)return;if(YT=o,e_.replaceChildren(),Wc.length===0){e_.append(E("bp-inbox-empty","收件箱是空的"));return}for(let _ of Wc)e_.append(j1(_))}function j1(o){let _=E("bp-inbox-item");_.dataset.inboxNodeId=o.nodeId;let c=E("bp-inbox-item-head"),p=V("bp-inbox-item-title",o.nodeTitle||o.nodeId);return p.title=o.nodeTitle||o.nodeId,c.append(p),_.append(c),_.append(o.kind==="permission"?Mn(o,o.nodeId):Pn(o,o.nodeId)),_}function s1(o){let _=o.numberLabel??(typeof o.nodeNumber==="number"&&o.nodeNumber>0?`N${o.nodeNumber}`:""),c=o.nodeTitle?`「${o.nodeTitle}」`:"";return`${_}${c}`.trim()||o.nodeId}function d0(){if(!Mc)return;let o=JSON.stringify(v_);if(o===ZT)return;if(ZT=o,Kb)Kb.textContent=`节点收件（${v_.length}）`;if(Mc.replaceChildren(),v_.length===0){Mc.append(E("bp-inbox-empty","没有待收件的节点消息"));return}for(let _ of v_)Mc.append(d1(_))}function d1(o){let _=E("bp-receipt-item");_.dataset.receiptId=o.id,_.dataset.kind=o.kind;let c=E("bp-inbox-item-head"),p=s1(o),b=V("bp-receipt-tag",o.kind==="answer"?"答":"定");b.title=o.kind==="answer"?"它在问你，等你回复":"它在等你知晓/确认";let r=V("bp-inbox-item-title",p);r.title=p,c.append(b,r);let T=E("bp-receipt-text",o.text||"（没有文本）");if(o.kind==="answer")T.classList.add("bp-receipt-question");T.title=o.text||"",_.append(c,T);let f=w.has(`receipt:${o.id}`);if(o.kind==="answer"){let k=E("bp-receipt-actions"),n=document.createElement("textarea");n.className="bp-textarea bp-receipt-input",n.rows=1,n.placeholder="回复它…（Ctrl+Enter 发送）",n.setAttribute("aria-label",`回复 ${p}`),n.value=xb.get(o.id)??"";let S=P("回复","bp-btn bp-btn-primary bp-sm"),A=()=>{S.disabled=!n.value.trim()||w.has(`receipt:${o.id}`)};n.addEventListener("input",()=>{xb.set(o.id,n.value),A()});let R=()=>{if(S.disabled)return;m1(o,n,S)};S.addEventListener("click",R),n.addEventListener("keydown",(i)=>{if(i.key==="Enter"&&(i.ctrlKey||i.metaKey))i.preventDefault(),R()});let U=E("bp-receipt-quick");for(let i of ef){let N=P(i,"bp-btn bp-sm bp-receipt-quick-btn");N.title=`把「${i}」填入回复框，可修改后再点「回复」`,N.addEventListener("click",()=>{n.value=i,xb.set(o.id,i),n.focus();let u=n.value.length;try{n.setSelectionRange(u,u)}catch{}A()}),U.append(N)}A(),k.append(n,S),_.append(U,k)}else{let k=E("bp-receipt-actions"),n=P("知道了","bp-btn bp-sm");n.disabled=f,n.addEventListener("click",()=>void q1(o,n)),k.append(n),_.append(k)}return _}function Hn(o){v_=v_.filter((_)=>_.id!==o),xb.delete(o),d0()}async function m1(o,_,c){let p=_.value.trim();if(!p)return;let b=`receipt:${o.id}`;if(w.has(b))return;w.add(b),c.disabled=!0;try{let r=await K("POST",`/nodes/${encodeURIComponent(o.nodeId)}/receipts/reply`,{text:p});if(r.status>=200&&r.status<300)Hn(o.id),io(null),So();else io(`回复失败：${J(r.json??{},r.status)}`),c.disabled=!1}catch(r){io(`回复失败：${Q(r)}`),c.disabled=!1}finally{w.delete(b)}}async function q1(o,_){let c=`receipt:${o.id}`;if(w.has(c))return;w.add(c),_.disabled=!0;try{let p=await K("POST",`/nodes/${encodeURIComponent(o.nodeId)}/receipts/ack`);if(p.status>=200&&p.status<300)Hn(o.id),io(null),So();else io(`确认失败：${J(p.json??{},p.status)}`),_.disabled=!1}catch(p){io(`确认失败：${Q(p)}`),_.disabled=!1}finally{w.delete(c)}}function m0(o){return o.label??`F${o.number}`}function Dn(){if(!rc)return;rc.textContent=`方案 (${Q_.length})`,rc.title="打开待确认方案（提案节点提出的新建 / 修改 / 删除）"}function V_(o){if(!yc)return;yc.textContent=o??"",yc.hidden=!o}function eT(){V_(null),Xo.hidden=!1,x_(),mb(!0)}function k0(){Xo.hidden=!0,V_(null)}async function mb(o=!1){if(er)return;er=!0;try{let _=await K("GET","/proposals");if(_.status>=200&&_.status<300&&_.json&&Array.isArray(_.json.proposals))Kn(_.json.proposals);else if(!Xo.hidden)V_(`读取方案失败：${J(_.json??{},_.status)}`)}catch(_){if(!Xo.hidden)V_(`读取方案失败：${Q(_)}`)}finally{er=!1}}function Kn(o){let _=new Set(o.map((p)=>p.id));for(let p of[...W_.keys()])if(!_.has(p))W_.delete(p);let c=JSON.stringify(o);if(c===gb)return;if(gb=c,Q_=o,Dn(),Xo&&!Xo.hidden)x_();if(t)D0(Qb())}function x_(){if(!Ic)return;if(Ic.replaceChildren(),Q_.length===0){Ic.append(E("bp-inbox-empty","没有待确认的方案"));return}for(let o of Q_)Ic.append(v1(o))}function on(o,_){if(!_)return"";let c=o.items.find((r)=>r.key===_);if(c)return`${c.kind==="new"?"方案项":"节点"} ${c.key}${c.name?`「${c.name}」`:""}`;let p=H0(_),b=p!==null?(t?.nodes??[]).find((r)=>r.number===p):void 0;return b?`${b.numberLabel??`N${b.number??0}`}「${b.title}」`:_}function _n(o){return`${o.numberLabel??(o.nodeNumber!==void 0?`N${o.nodeNumber}`:"")}「${o.name??o.targetTitle??""}」`.trim()}function B1(o){let _=E("bp-proposal-items");for(let c of o.items??[]){let p=E("bp-proposal-item");p.dataset.kind=c.kind;let b=E("bp-proposal-item-main");if(c.kind==="new"){let r=c.after?` · 接在 ${on(o,c.after)}`:" · 接在提案节点下";b.append(V("bp-proposal-kind","新建"),V("bp-proposal-item-name",_n(c)),V("bp-agent-badge",`[${c.type??uo}]`)),p.append(b,E("bp-proposal-item-sub",`${(c.description??"").trim()||"（无描述）"}${r}`))}else if(c.kind==="edit"){let r=c.targetTitle??c.name??"",T=c.after?` · 改接在 ${on(o,c.after)}`:"";b.append(V("bp-proposal-kind","修改"),V("bp-proposal-item-name",`${c.numberLabel??""}「${r}」 →「${c.name??""}」`),V("bp-agent-badge",`[${c.type??uo}]`)),p.append(b,E("bp-proposal-item-sub",`${(c.description??"").trim()||"（无描述）"}${T}`))}else b.append(V("bp-proposal-kind","删除"),V("bp-proposal-item-name",_n({...c,name:c.targetTitle??c.name}))),p.append(b);_.append(p)}return _}function v1(o){let _=E("bp-proposal-card");_.dataset.proposalId=o.id;let c=E("bp-proposal-head"),p=o.proposerNumber!==void 0?`N${o.proposerNumber}「${o.proposerTitle??""}」`:o.proposerTitle??o.proposerNodeId,b=E("bp-proposal-title",`方案 ${m0(o)} · 由 ${p} 提出`);b.title=b.textContent??"",c.append(b),_.append(c);let r=W_.get(o.id);if(r){if(_.append(cO(o,r)),r.error)_.append(E("bp-proposal-error",r.error));return _}let T=E("bp-proposal-actions"),f=w.has(`proposal:${o.id}`),k=P("编辑","bp-btn bp-sm");k.disabled=f,k.title="改名字/简介/类型/接在谁后面，撤掉某项，或添加新节点",k.addEventListener("click",()=>l1(o));let n=P("确认","bp-btn bp-btn-primary bp-sm");n.disabled=f,n.addEventListener("click",()=>void pn(o,"confirm"));let S=P("拒绝","bp-btn bp-btn-danger bp-sm");return S.disabled=f,S.addEventListener("click",()=>void pn(o,"reject")),T.append(k,n,S),_.append(T),_.append(B1(o)),_}function l1(o){let _={items:(o.items??[]).map((c)=>({key:c.key,kind:c.kind,...c.nodeId?{nodeId:c.nodeId}:{},...c.nodeNumber!==void 0?{nodeNumber:c.nodeNumber}:{},name:c.kind==="delete"?c.targetTitle??c.name??"":c.name??"",type:c.type??"",description:c.description??"",after:c.after??""})),error:null,busy:!1};W_.set(o.id,_),V_(null),x_()}function e1(o){W_.delete(o),V_(null),x_()}function oO(o){let _=new Set(o.map((c)=>c.key));for(let c=1;;c+=1){let p=`n${c}`;if(!_.has(p))return p}}function _O(o){let _=W_.get(o);if(!_||_.busy)return;let c=Array.isArray(d)&&d.length>0?d[0].id:uo;_.items.push({key:oO(_.items),kind:"new",name:"",type:c,description:"",after:""}),_.error=null,x_()}function cn(o,_){let c=W_.get(o);if(!c||c.busy)return;let[p]=c.items.splice(_,1);if(p&&p.kind==="new"){for(let b of c.items)if(b.after===p.key)b.after=""}c.error=null,x_()}function cO(o,_){let c=E("bp-proposal-editor"),p=_.items,b=p.filter((U)=>U.kind==="new").map((U)=>U.key),r=(t?.nodes??[]).filter((U)=>!o.directory||(U.directory??L_)===o.directory),T=_.items.length!==(o.items??[]).length,f=E("bp-proposal-editor-head");f.append(E("bp-proposal-hint","可改名字、简介、类型、接在谁后面；「撤除」删掉这一项；保存后生效（方案仍待确认）。"));let k=E("bp-proposal-actions"),n=P(_.busy?"保存中…":"保存方案","bp-btn bp-btn-primary bp-sm");n.disabled=_.busy,n.addEventListener("click",()=>void bO(o,_));let S=P("取消","bp-btn bp-sm");if(S.disabled=_.busy,S.addEventListener("click",()=>e1(o.id)),k.append(n,S),f.append(k),c.append(f),p.length===0)c.append(E("bp-inbox-empty","方案里没有项了，添加一个或取消编辑"));p.forEach((U,i)=>{let N=E("bp-proposal-edit-item");N.dataset.kind=U.kind;let u=E("bp-proposal-item-main"),F=U.kind==="new"?"新建":U.kind==="edit"?"修改":"删除";if(u.append(V("bp-proposal-kind",F)),U.kind==="delete"){u.append(V("bp-proposal-item-name",`${U.nodeNumber!==void 0?`N${U.nodeNumber} `:""}「${U.name}」`));let H=P("撤除","bp-btn bp-btn-danger bp-sm");H.disabled=_.busy,H.addEventListener("click",()=>cn(o.id,i)),u.append(H),N.append(u),c.append(N);return}if(U.kind==="edit"&&U.nodeNumber!==void 0)u.append(V("bp-proposal-item-name",`N${U.nodeNumber}`));else if(U.kind==="new"&&U.key)u.append(V("bp-proposal-item-key",`方案项 ${U.key}`));let q=P("撤除","bp-btn bp-btn-danger bp-sm");q.disabled=_.busy,q.title="从方案里撤掉这一项",q.addEventListener("click",()=>cn(o.id,i)),u.append(q),N.append(u);let y=E("bp-proposal-edit-grid"),D=document.createElement("input");D.type="text",D.className="bp-input",D.placeholder="名字",D.value=U.name,D.disabled=_.busy,D.setAttribute("aria-label","名字"),D.addEventListener("input",()=>{U.name=D.value}),y.append(Oo("名字",D));let s=document.createElement("select");s.className="bp-input",s.disabled=_.busy,s.setAttribute("aria-label","类型");let Go=[...Array.isArray(d)?d:[]];if(U.type&&!Go.some((H)=>H.id===U.type))Go.unshift({id:U.type,name:U.type});if(Go.length===0)Go.push({id:U.type||uo,name:U.type||uo});for(let H of Go){let Y=document.createElement("option");Y.value=H.id,Y.textContent=sb(H),s.append(Y)}s.value=U.type||Go[0].id,U.type=s.value,s.addEventListener("change",()=>{U.type=s.value}),y.append(Oo("类型",s));let ao=document.createElement("input");ao.type="text",ao.className="bp-input",ao.placeholder="简介（不超过 25 字）",ao.value=U.description,ao.disabled=_.busy,ao.setAttribute("aria-label","简介"),ao.addEventListener("input",()=>{U.description=ao.value}),y.append(Oo("简介",ao));let oo=document.createElement("select");oo.className="bp-input",oo.disabled=_.busy,oo.setAttribute("aria-label","接在谁后面");let wo=document.createElement("option");wo.value="",wo.textContent=U.kind==="edit"?"不改父节点":"接在提案节点下（默认）",oo.append(wo);for(let H of b){if(H===U.key)continue;let Y=p.find((C)=>C.key===H),g=document.createElement("option");g.value=H,g.textContent=`方案项 ${H}${Y?.name?`「${Y.name}」`:""}`,oo.append(g)}for(let H of r){if(U.kind==="edit"&&H.id===U.nodeId)continue;let Y=H.numberLabel??(typeof H.number==="number"?`N${H.number}`:H.id),g=document.createElement("option");g.value=Y,g.textContent=`${Y}「${H.title}」`,oo.append(g)}if(U.after&&![...oo.options].some((H)=>H.value===U.after)){let H=document.createElement("option");H.value=U.after;let Y=H0(U.after),g=Y!==null?r.find((C)=>C.number===Y):r.find((C)=>C.id===U.after);H.textContent=g?`${g.numberLabel??`N${g.number??0}`}「${g.title}」`:U.after,oo.append(H)}oo.value=U.after,oo.addEventListener("change",()=>{U.after=oo.value}),y.append(Oo(U.kind==="edit"?"改接在":"接在",oo)),N.append(y),c.append(N)});let A=P("+ 添加节点项","bp-btn bp-sm");A.disabled=_.busy,A.addEventListener("click",()=>_O(o.id));let R=E("bp-proposal-actions");if(R.append(A),T)R.append(V("bp-proposal-dirty","有改动未保存"));return c.append(R),c}function pO(o){return o.items.map((_)=>{let c={key:_.key,kind:_.kind};if(_.nodeId)c.nodeId=_.nodeId;if(_.nodeNumber!==void 0)c.nodeNumber=_.nodeNumber;if(_.kind==="delete")return c;if(c.name=_.name.trim(),c.type=_.type,c.description=_.description.trim(),_.after)c.after=_.after;return c})}async function bO(o,_){if(_.busy)return;_.busy=!0,_.error=null,x_();try{let c=await K("PATCH",`/proposals/${encodeURIComponent(o.id)}`,{items:pO(_)});if(c.status>=200&&c.status<300&&c.json?.ok===!0&&c.json.proposal){W_.delete(o.id);let p=c.json.proposal;gb="",Kn(Q_.map((b)=>b.id===o.id?p:b)),L(`方案 ${m0(p)} 已保存`,"ok",3000),mb(!0),So()}else _.busy=!1,_.error=`保存失败：${J(c.json??{},c.status)}`,x_()}catch(c){_.busy=!1,_.error=`保存失败：${Q(c)}`,x_()}}async function pn(o,_){let c=`proposal:${o.id}`;if(w.has(c))return;w.add(c),W_.delete(o.id),V_(null),x_();let p=_==="confirm"?"确认":"拒绝";try{let b=await K("POST",`/proposals/${encodeURIComponent(o.id)}/${_}`);if(b.status>=200&&b.status<300&&b.json?.ok===!0){let r=Array.isArray(b.json.created)?b.json.created.length:0,T=Array.isArray(b.json.updated)?b.json.updated.length:0,f=Array.isArray(b.json.deleted)?b.json.deleted.length:0,k=_==="confirm"?`（新建 ${r} · 修改 ${T} · 删除 ${f}）`:"";if(L(`方案 ${m0(o)} 已${p}${k}`,"ok",5000),Q_=Q_.filter((n)=>n.id!==o.id),gb="",Dn(),!Xo.hidden)x_();if(t)D0(Qb());mb(!0),jb(!0),So()}else V_(`${p}失败：${J(b.json??{},b.status)}`)}catch(b){V_(`${p}失败：${Q(b)}`)}finally{if(w.delete(c),!Xo.hidden)x_()}}var u0=20;function yn(o){let _=o&&typeof o==="object"?o:{},c=_.defaultModel&&typeof _.defaultModel==="object"?_.defaultModel:null,p=Array.isArray(_.templates)?_.templates:[];return{defaultAgent:typeof _.defaultAgent==="string"&&_.defaultAgent?_.defaultAgent:uo,defaultModel:c&&typeof c.providerID==="string"&&typeof c.id==="string"?{providerID:c.providerID,id:c.id,...c.variant?{variant:c.variant}:{}}:null,templates:p.filter((b)=>b&&typeof b.name==="string"&&typeof b.prompt==="string").map((b)=>({name:b.name,prompt:b.prompt}))}}function q0(o=!1){if(pp)return pp;if(n_&&!o)return Promise.resolve();return pp=(async()=>{try{let _=await K("GET","/settings");if(_.status>=200&&_.status<300&&_.json&&_.json.settings&&typeof _.json.settings==="object")n_=yn(_.json.settings)}catch{}finally{pp=null}})(),pp}function uc(){if(!Yc)return;Yc.hidden=!t_,Yc.textContent=t_??""}function Ec(){if(!p_)return;let o=p_.querySelectorAll(".bp-template-row").length;yb.disabled=qo||o>=u0,$p.disabled=qo,$p.textContent=qo?"保存中…":"保存",Pc.disabled=qo;for(let _ of p_.querySelectorAll("input, textarea, button"))_.disabled=qo;p_.classList.toggle("bp-pending-busy",qo)}function tn(o){vo.replaceChildren();let _=Array.isArray(d)?d:null;if(_&&_.length>0){vo.disabled=!1;for(let c of _){let p=document.createElement("option");p.value=c.id,p.textContent=sb(c),p.title=`节点类型（OpenCode agent）：${c.id}`,vo.append(p)}}else vo.disabled=!0;if(!_||!_.some((c)=>c.id===o)){let c=document.createElement("option");c.value=o,c.textContent=X_!==null&&!_?`${o}（列表加载失败）`:o,vo.append(c)}vo.value=o}function Jn(o){Co.replaceChildren();let _=document.createElement("option");_.value="",_.textContent="跟随 OpenCode（不设置）",Co.append(_);let c=Array.isArray(fo)?fo:null;if(c){Co.disabled=!1;for(let b of c){let r=document.createElement("option");r.value=Fc(b),r.textContent=K0(b),r.title=`${b.providerID}/${b.id}`,Co.append(r)}}else Co.disabled=!0,_.textContent=P_!==null?"模型列表加载失败":"加载模型列表中…";let p=o?Fc(o):"";if(o&&!F_(o)){let b=document.createElement("option");if(b.value=p,b.textContent=`${o.providerID} / ${o.id}`,Array.isArray(fo))b.title="这个模型不在当前列表里，新建节点时会回落到 OpenCode 默认模型";Co.append(b)}if(Co.value=p,Co.value!==p)Co.value="";Yn(o?.variant??"")}function Yn(o=""){let _=s_(Co.value),c=F_(_),p=c&&Array.isArray(c.variants)?c.variants:[];lo.replaceChildren();let b=document.createElement("option");b.value="",b.textContent="默认",lo.append(b);for(let r of p){let T=document.createElement("option");T.value=r.id,T.textContent=r.id,lo.append(T)}if(o&&!p.some((r)=>r.id===o)){let r=document.createElement("option");r.value=o,r.textContent=o,lo.append(r)}lo.value=o,lo.disabled=!_||!c||p.length===0&&!o}function Zn(){let o=s_(Co.value);if(!o)return null;let _=lo.value||void 0;return _?{...o,variant:_}:o}function Qn(){tn(vo.value||Y0()),Jn(Zn())}function Fn(o="",_=""){let c=E("bp-template-row"),p=E("bp-template-row-head"),b=document.createElement("input");b.type="text",b.className="bp-input bp-template-name",b.placeholder="模板名称",b.maxLength=80,b.autocomplete="off",b.value=o,b.setAttribute("aria-label","模板名称");let r=P("删除","bp-btn bp-btn-danger bp-sm");r.title="删除这条模板（保存后生效）",r.addEventListener("click",()=>{c.remove(),Ec()}),p.append(b,r);let T=document.createElement("textarea");return T.className="bp-textarea bp-template-prompt",T.rows=3,T.placeholder="模板内容：选中后原样填入新节点的「任务描述」，仍可修改",T.value=_,T.setAttribute("aria-label","模板内容"),c.append(p,T),c}function rO(){p_.querySelector(".bp-trash-empty")?.remove();let o=Fn();p_.append(o),Ec(),o.querySelector(".bp-template-name")?.focus()}function xO(){let o=n_??{defaultAgent:uo,defaultModel:null,templates:[]};if(tn(o.defaultAgent),Jn(o.defaultModel),p_.replaceChildren(),o.templates.length===0)p_.append(E("bp-trash-empty","还没有模板。点「添加模板」新建一条。"));else for(let _ of o.templates)p_.append(Fn(_.name,_.prompt));Ec()}async function TO(){if(t_=null,uc(),Yo.hidden=!1,qo=!0,Ec(),await q0(!0),qo=!1,Yo.hidden)return;if(!n_){t_="读取设置失败：服务不可用",uc(),Ec();return}if(xO(),!ib||P_!==null)y0(!0);if(!Gb||X_!==null)J0(!0)}function E0(){if(qo)return;Yo.hidden=!0}function nO(){let o=[];for(let _ of p_.querySelectorAll(".bp-template-row")){let c=(_.querySelector(".bp-template-name")?.value??"").trim(),p=_.querySelector(".bp-template-prompt")?.value??"";o.push({name:c,prompt:p})}return{defaultAgent:vo.value||Y0(),defaultModel:Zn(),templates:o}}async function fO(){if(qo)return;let o=nO(),_=o.templates.filter((c)=>c.name||c.prompt.trim());if(_.length>u0){t_=`模板最多 ${u0} 条（当前 ${_.length} 条）`,uc();return}qo=!0,t_=null,uc(),Ec();try{let c=await K("PATCH","/settings",{defaultAgent:o.defaultAgent,defaultModel:o.defaultModel,templates:_});if(c.status>=200&&c.status<300&&c.json?.settings&&typeof c.json.settings==="object"){n_=yn(c.json.settings),Yo.hidden=!0,L("设置已保存","ok",3000);return}t_=`保存失败：${J(c.json??{},c.status)}`,uc()}catch(c){t_=`保存失败：${Q(c)}`,uc()}finally{qo=!1,Ec()}}function OO(){let o=[];for(let c of Array.isArray(C_)?C_:[])if(c.directory&&!o.includes(c.directory))o.push(c.directory);for(let c of t?.nodes??[]){let p=c.directory??L_;if(p&&!o.includes(p))o.push(p)}let _=Wo||L_;if(!o.includes(_))o.push(_);if(ho&&!o.includes(ho))o.push(ho);return o}function kO(){let o=OO();Po.replaceChildren();for(let c of o){let p=document.createElement("option");p.value=c,p.textContent=`${Fb(c)} — ${c}`,p.title=c,Po.append(p)}let _=an(o);if(Po.value=_,Po.value!==_)Po.value=o[0]??"";J_=Po.value}function h_(o,_="ok"){if(!y_)return;if(y_.hidden=!o,y_.textContent=o??"",o)y_.dataset.kind=_;else delete y_.dataset.kind}function jc(o){Zb=o,Po.disabled=o,zo.disabled=o,Mp.disabled=o,Xc.disabled=o,Mp.textContent=o?"保存中…":"保存"}async function jn(o){J_=o,wp=null,zo.value="",h_(null);let _;try{_=await K("GET",`/project-memory?directory=${encodeURIComponent(o)}`)}catch(c){if(J_===o)h_(`读取失败：${Q(c)}`,"error");return}if(Zo.hidden||J_!==o||wp!==null)return;if(_.status>=200&&_.status<300&&_.json&&typeof _.json.content==="string"){if(zo.value=_.json.content,_.json.exists!==!0)h_("该项目还没有项目记忆；写好内容后点「保存」即可创建。","ok")}else h_(`读取失败：${J(_.json??{},_.status)}`,"error")}async function EO(){if(Zo.hidden===!1)return;if(Zo.hidden=!1,J_="",kO(),jc(!0),await jn(Po.value),!Zo.hidden)jc(!1),window.setTimeout(()=>zo.focus(),0);jb(!0)}async function SO(o){if(!o||o===J_||Zb)return;jc(!0);try{await jn(o)}finally{if(!Zo.hidden)jc(!1)}}async function AO(){if(Zb)return;let o=Po.value||J_;if(!o){h_("没有可保存的项目目录","error");return}let _=zo.value;jc(!0),h_(null);try{let c=await K("PUT","/project-memory",{directory:o,content:_});if(c.status>=200&&c.status<300&&c.json?.ok===!0)wp=null,J_=o,h_("已保存（节点下次开场会自动带上）","ok");else h_(`保存失败：${J(c.json??{},c.status)}`,"error")}catch(c){h_(`保存失败：${Q(c)}`,"error")}finally{jc(!1)}}function S0(){if(Zb)return;Zo.hidden=!0,wp=null}async function hO(o,_){try{let c=await K("GET",`/project-memory?directory=${encodeURIComponent(o)}`);if(c.status<200||c.status>=300||!c.json||typeof c.json.content!=="string"){L(`节点已创建；项目 brief 读取失败：${J(c.json??{},c.status)}`,"warn",6000);return}if(c.json.exists===!0&&String(c.json.content).trim()!==""){L("节点已创建；该项目已有项目记忆，brief 未覆盖（可在「项目 brief」里编辑）","warn",6000);return}let p=await K("PUT","/project-memory",{directory:o,content:_});if(p.status>=200&&p.status<300&&p.json?.ok===!0)L("节点已创建，项目 brief 已写入","ok",4000);else L(`节点已创建；项目 brief 写入失败：${J(p.json??{},p.status)}`,"warn",6000)}catch(c){L(`节点已创建；项目 brief 写入失败：${Q(c)}`,"warn",6000)}}function bn(){c_.replaceChildren();let o=document.createElement("option");o.value="",o.textContent="不使用模板",c_.append(o);let _=n_?.templates??[];for(let c=0;c<_.length;c+=1){let p=document.createElement("option");p.value=String(c),p.textContent=_[c].name,p.title=_[c].prompt,c_.append(p)}c_.disabled=_.length===0,c_.value=""}function UO(){let o=n_?.templates?.[Number(c_.value)];if(!o)return;M_.value=o.prompt}function rn(){if(sn(),mo.value="",M_.value="",N_.value="",kb.textContent="新建节点",Rn(),aO(),Z_.value="",bn(),sT(),mT(),Jo.hidden=!1,window.setTimeout(()=>mo.focus(),0),!ib||P_!==null)y0(!0);if(!Gb||X_!==null)J0(!0);if(!n_)q0().then(()=>{if(Jo.hidden)return;if(Pp===null)mT();if(Oc.key===""&&Oc.variant==="")sT();if(c_.value==="")bn()})}function Eb(){Jo.hidden=!0}function sn(){pc.hidden=!0,pc.textContent=""}function A0(o){pc.hidden=!1,pc.textContent=o}function aO(){let o=[...t?.nodes??[]].sort((p,b)=>p.createdAt-b.createdAt);Z_.replaceChildren();let _=document.createElement("option");_.value="",_.textContent="无（独立节点）",Z_.append(_);let{placed:c}=z0(o);for(let p of o){let b=document.createElement("option");b.value=p.id;let r=c.get(p.id)?.depth??0;b.textContent=`${"  ".repeat(r)}${r>0?"↳ ":""}${p.title}`,Z_.append(b)}}async function h0(){if(w.has("create"))return;let o=mo.value.trim();if(!o){A0("请填写节点名称"),mo.focus();return}sn(),w.add("create"),Np.disabled=!0;try{let _={title:o,prompt:M_.value.trim(),parentId:Z_.value||null,directory:Ko.value||Wo||L_},c=g1();if(c)_.agent=c;let p=U1();if(p)_.model=p;let b=await K("POST","/nodes",_),r=b.json&&b.json.node&&typeof b.json.node.id==="string"?b.json.node.id:null,T=N_.value.trim();if(b.status>=200&&b.status<300&&r){Eb();let f=b.json.node,k=t?.nodes??[],n=k.some((S)=>S.id===r)?k:[...k,{...f,status:f.status??"idle"}];if(fc({nodes:n,liveCount:t?.liveCount??0}),X0(r),So(),T)hO(String(_.directory??""),T)}else A0(`创建失败：${J(b.json??{},b.status)}`)}catch(_){A0(`创建失败：${Q(_)}`)}finally{w.delete("create"),Np.disabled=!1}}b1();})();
