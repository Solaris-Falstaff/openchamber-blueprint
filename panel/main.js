(()=>{var I="openchamber.sdk",X=1;var px=`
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
`;function Cf(o){let p=o.documentElement;if(p.hasAttribute("data-oc-scrollbar-activity"))return;p.setAttribute("data-oc-scrollbar-activity","");let r=new WeakMap;o.addEventListener("scroll",(b)=>{let n=b.target===o?p:b.target;if(!(n instanceof Element))return;if(!n.hasAttribute("data-oc-scrolling"))n.setAttribute("data-oc-scrolling","");let c=r.get(n);if(c!==void 0)clearTimeout(c);r.set(n,setTimeout(()=>{r.delete(n),n.removeAttribute("data-oc-scrolling")},1000))},{capture:!0,passive:!0})}var y1=`(${Cf.toString()})(document);`;var rx=128,bx=65536;var Ac=128;var wc=65536;var Gr=1024;var An=1024;class s extends Error{code;constructor(o,p){super(p);this.name="HostRequestError",this.code=o}}var co=(o,p=1024)=>{if(!o.trim()||o.length>p)throw new s("HOST_REJECTED",`Identity must contain 1 to ${p} characters.`)};var Gf=8000,$f=192000,df=120000;var K1=(o)=>{let p=[],r=0,b=0;return{push:(n)=>{p.push(n),b+=n.length;while(b-r>o&&p.length>1){let c=p.shift();b-=c?.length??0,r=0}},pull:(n)=>{let c=0;while(c<n.length&&p.length>0){let a=p[0],x=Math.min(n.length-c,a.length-r);if(n.set(a.subarray(r,r+x),c),c+=x,r+=x,r>=a.length)p.shift(),b-=a.length,r=0}n.fill(0,c)},clear:()=>{p.length=0,r=0,b=0}}},Nf=({isEnabled:o,envelope:p,nextId:r,send:b,postClose:n})=>{let c=null;return{open:async()=>{if(c)throw new s("HOST_REJECTED","The microphone is already open in this frame.");if(!o())throw new s("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let f=globalThis.AudioContext;if(!(f instanceof Function))throw new s("UNSUPPORTED","This frame has no Web Audio.");let h=new f;if(h.sampleRate<Gf||h.sampleRate>$f)throw h.close().catch(()=>{return}),new s("UNSUPPORTED",`Audio at ${h.sampleRate} Hz is not supported.`);let T=h.state==="suspended"?h.resume().catch(()=>{return}):void 0,O=K1(Math.round(h.sampleRate/4)),S=h.createScriptProcessor(1024,1,1);S.onaudioprocess=(d)=>O.pull(d.outputBuffer.getChannelData(0));let t=h.createMediaStreamDestination();S.connect(t);let R=new Set,G={queue:O,endedListeners:R,release:()=>{S.onaudioprocess=null,S.disconnect(),O.clear();for(let d of t.stream.getTracks())d.stop();h.close().catch(()=>{return})}};c=G;try{let d=await b({...p,type:"microphone-open",id:r(),payload:{sampleRate:h.sampleRate}},df);if(!d||!("opened"in d)||d.opened!==!0)throw new s("HOST_REJECTED","Host did not open the microphone.");if(await T,c!==G)throw new s("DISCONNECTED","The microphone closed while it was opening.")}catch(d){if(c===G)c=null;throw G.release(),n(),d}return{stream:t.stream,close:()=>{if(c!==G)return;c=null,G.release(),n()},onEnded:(d)=>{return R.add(d),()=>{R.delete(d)}}}},handleMessage:(f)=>{if(f.type==="microphone-audio"){c?.queue.push(f.payload.samples);return}let h=c;if(!h)return;c=null,h.release();for(let T of h.endedListeners)try{T(f.payload.reason)}catch(O){console.error(O)}},release:()=>{if(!c)return;n(),c.release(),c=null}}};var lf=/^[a-z][a-z0-9-]{0,39}$/;var Mf=(o)=>Object(o)===o&&!Array.isArray(o),nx=(o,p)=>Object.keys(o).every((r)=>p.includes(r)),If=(o)=>String(o)===o&&o.length>=1&&o.length<=60,Xf=(o)=>String(o)===o&&o.length>=1&&o.length<=80,Pf=(o)=>{if(!Array.isArray(o)||o.length>4)return!1;let p=new Set;for(let r of o){if(!Mf(r)||!lf.test(r.id)||!If(r.label))return!1;if(r.disabled!==void 0&&r.disabled!==!0&&r.disabled!==!1)return!1;if(p.has(r.id))return!1;if(p.add(r.id),r.kind==="button"){if(!nx(r,["kind","id","label","disabled"]))return!1;continue}if(r.kind!=="select"||!nx(r,["kind","id","label","value","options","disabled"]))return!1;if(!Xf(r.value)||!Array.isArray(r.options)||r.options.length<1||r.options.length>16)return!1;let b=new Set;for(let n of r.options){if(!Mf(n)||!nx(n,["value","label"])||!Xf(n.value)||!If(n.label)||b.has(n.value))return!1;b.add(n.value)}if(!b.has(r.value))return!1}return!0};var sc=60,zf=(o)=>{if(o===null||o===void 0)return{ok:!0,summary:null};if(typeof o!=="string")return{ok:!1,message:`Status summary must be a string of 1 to ${sc} characters, or null.`};let p=o.trim();if(p.length===0)return{ok:!0,summary:null};if(p.length>sc)return{ok:!1,message:`Status summary must be at most ${sc} characters.`};return{ok:!0,summary:p}},Wf=(o,p,r,b)=>({setStatusSummary:(n)=>{let c=b();if(c===void 0)return r("UNSUPPORTED","This host does not support status summaries.");let a=zf(n);if(!a.ok)return r("HOST_REJECTED",a.message);return o({channel:I,v:X,type:"status-summary",id:p(),payload:{summary:a.summary,scope:c}})}});var Vf=["{id}","{segment}","{segments+}"];var Jg=new Set(Vf);var Lf=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var qg=new Set(Lf);var tc=20000000,Uc=256;var cx=(o)=>("bytes"in o)?o.bytes.byteLength:o.content.length,Df=(o,p)=>{if(o.path!==p.path||o.readOnly!==p.readOnly)return!1;if(o.encoding==="text"||p.encoding==="text")return o.encoding==="text"&&p.encoding==="text"&&o.content===p.content;if(o.bytes.byteLength!==p.bytes.byteLength)return!1;for(let r=0;r<o.bytes.byteLength;r+=1)if(o.bytes[r]!==p.bytes[r])return!1;return!0};var yf=128,Kf=256,Ff=86400000,Hf=(o,p)=>String(o)===o&&o.length>0&&o.length<=p,ax=(o)=>o!==null&&o!==void 0&&Object(o)===o&&Hf(o.providerID,yf)&&Hf(o.modelID,Kf),ok=(o)=>Boolean(o&&"model"in o&&(o.model===null||ax(o.model))),Jf=(o,p,r,b)=>({pickModel:async(n={})=>{if(!b())return r("UNSUPPORTED","This OpenChamber cannot show its model picker to extensions.");let c=n.current;if(c!==void 0&&!ax(c))return r("HOST_REJECTED","current needs a providerID and a modelID.");let a=await o({channel:I,v:X,type:"pick-model",id:p(),payload:c?{current:{providerID:c.providerID,modelID:c.modelID}}:{}},Ff);if(!ok(a))return r("HOST_REJECTED","Host did not return a model choice.");return a.model}});var xx=120,fx=500,_x=128,Yf=(o)=>Boolean(o&&"delivered"in o&&(o.delivered===!0||o.delivered===!1&&("reason"in o)&&o.reason==="extension-disabled")),Zf=(o,p,r,b)=>({notify:async(n)=>{if(!b())return r("UNSUPPORTED","This host does not support extension notifications.");let c=n.title.trim();if(!c||c.length>xx)return r("HOST_REJECTED",`Notification title must contain 1 to ${xx} characters.`);let a={title:c};if(n.body!==void 0){let i=n.body.trim();if(!i||i.length>fx)return r("HOST_REJECTED",`Notification body must contain 1 to ${fx} characters.`);a.body=i}if(n.tag!==void 0){let i=n.tag.trim();if(!i||i.length>_x)return r("HOST_REJECTED",`Notification tag must contain 1 to ${_x} characters.`);a.tag=i}if(n.showWhenFocused!==void 0)a.showWhenFocused=n.showWhenFocused;let x=await o({channel:I,v:X,type:"notify",id:p(),payload:a});if(!Yf(x))return r("HOST_REJECTED","Host did not return a notification result.");return x}});var Qf=/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;var pk=new Set(["prototype","constructor"]),Rc=(o)=>o!==null&&o!==void 0&&Object(o)!==o&&String(o)===o,ix=(o)=>o===!0||o===!1,rk=(o)=>Rc(o)||Number.isFinite(o)||ix(o);var Gb=(o)=>Rc(o)&&Qf.test(o)&&!pk.has(o);var mf=(o)=>{if(o===null||o===void 0||Array.isArray(o)||Object(o)!==o)return!1;let p=Object.getPrototypeOf(o);return p===null||p===Object.prototype},$b=(o)=>{if(!mf(o))return!1;let p=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,r])=>r.enumerable);if(p.length>32)return!1;if(!p.every(([r,b])=>("value"in b)&&Gb(r)&&rk(b.value)))return!1;return new TextEncoder().encode(JSON.stringify(o)).byteLength<=65536},kx=(o)=>{if(!mf(o))return!1;let p=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,r])=>r.enumerable);for(let[r,b]of p){if(!("value"in b))return!1;if(r==="options"){if(b.value!==void 0&&!$b(b.value))return!1}else if(r==="unset"){if(b.value!==void 0){if(!Array.isArray(b.value)||b.value.length>32)return!1;if(!b.value.every((n)=>Rc(n)&&Gb(n)))return!1}}else if(r==="replace"){if(b.value!==void 0&&!ix(b.value))return!1}else return!1}return!0},bk=(o)=>Array.isArray(o)&&o.length<=32&&o.every((p)=>Rc(p)&&Gb(p)),uc=(o)=>Boolean(o&&"kind"in o&&o.kind==="opencode-plugin-options"&&$b(o.options)&&bk(o.secretsSet)&&(o.applied===void 0||ix(o.applied)));var jf={channel:I,v:X},qf=(o)=>o.applied===void 0?{options:o.options,secretsSet:o.secretsSet}:{options:o.options,secretsSet:o.secretsSet,applied:o.applied},nk=(o)=>{if(Array.isArray(o))return!1;let p=Object.getPrototypeOf(o);return p===null||p===Object.prototype},ck=(o)=>Object(o)!==o&&String(o)===o,Bf=({send:o,nextId:p,refuse:r,hostSupportsOptions:b,emit:n})=>{let c=new Set,a=null;return{calls:{getOpenCodePluginOptions:async()=>{if(!b())return r("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");let i=await o({...jf,type:"opencode-plugin-options-get",id:p()});if(!uc(i))return r("HOST_REJECTED","Host did not return OpenCode plugin options.");return qf(i)},setOpenCodePluginOptions:async(i,f)=>{if(!b())return r("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");if(!$b(i))return r("HOST_REJECTED","Plugin options must be a bounded JSON object with safe keys.");let h={options:i};if(f!==void 0){if(f===null||Object(f)!==f||!nk(f))return r("HOST_REJECTED","Plugin options update settings must be a plain object.");let O=Object.entries(Object.getOwnPropertyDescriptors(f)).filter(([,S])=>S.enumerable);for(let[S,t]of O)if(!("value"in t)||S!=="unset"&&S!=="replace")return r("HOST_REJECTED","Plugin options update only supports unset and replace.");if(f.unset!==void 0)h.unset=f.unset;if(f.replace!==void 0)h.replace=f.replace}if(!kx(h))return r("HOST_REJECTED","Plugin options update is invalid.");let T=await o({...jf,type:"opencode-plugin-options-set",id:p(),payload:h});if(!uc(T))return r("HOST_REJECTED","Host did not return updated OpenCode plugin options.");return qf(T)},onOpenCodePluginOptions:(i)=>{if(c.add(i),a)i(a);return()=>{c.delete(i)}}},push:({payload:i})=>{if(!$b(i.options)||!Array.isArray(i.secretsSet)||!i.secretsSet.every((h)=>ck(h)&&Gb(h)))return;let f=i.applied===void 0?{options:i.options,secretsSet:i.secretsSet}:{options:i.options,secretsSet:i.secretsSet,applied:i.applied};a=f,n(c,f)},dispose:()=>{c.clear(),a=null}}};var vf=(o,p)=>{let r=(n)=>{o.add(n);let c=p();if(c)n(c);return()=>{o.delete(n)}};return{onReady:r,onLocale:(n)=>{let c=null;return r((a)=>{if(a.locale===c)return;c=a.locale,n(a.locale)})}}};var ef=/^[A-Za-z0-9_-]{1,80}$/;var o_=["left","right","top","bottom"];var p_=(o,p=0,r={remaining:16000})=>{if(--r.remaining<0||p>=32)return!1;if(o===null)return!0;let b=Array.isArray(o)?o:Object(o)===o?Object.values(o):[];for(let n of b)if(!p_(n,p+1,r))return!1;return!0},hx=(o)=>{if(o===null||o===!0||o===!1)return!0;if(Array.isArray(o))return Object.keys(o).every((p)=>/^(0|[1-9]\d*)$/.test(p)&&Number(p)<o.length)&&o.every(hx);if(Object(o)===o){let p=Object.getPrototypeOf(o);return(p===null||p===Object.prototype)&&Object.values(o).every(hx)}return String(o)===o||Number.isFinite(o)},Tx=(o)=>{try{if(String(o.id)!==o.id||!ef.test(o.id)||!Number.isFinite(o.anchor.x)||Math.abs(o.anchor.x)>1e5||!Number.isFinite(o.anchor.y)||Math.abs(o.anchor.y)>1e5||!Number.isFinite(o.anchor.width)||!Number.isFinite(o.anchor.height)||o.anchor.width<=0||o.anchor.height<=0||o.anchor.width>1e5||o.anchor.height>1e5||!Number.isInteger(o.width)||o.width<160||o.width>640||!Number.isInteger(o.height)||o.height<48||o.height>480||o.side!==void 0&&!o_.includes(o.side)||o.focus!==void 0&&o.focus!==!0&&o.focus!==!1||!p_(o.data)||!hx(o.data))return!1;return JSON.stringify(o.data).length<=16000}catch{return!1}},gx=(o)=>o?.surface==="block"&&o.block?.placement==="popover"?o.block.name:null,r_=(o,p)=>(r)=>{if(!("key"in r)||r.key!=="Escape")return;let b=o(),n=b?.surface==="popover"?b.popover?.id:gx(b);if(!n)return;r.preventDefault(),p(n)};var b_=/^[0-9a-f]{7,64}$/i,n_=(o)=>b_.test(o),Ox=255,c_=(o,p,r)=>({openSurface:(b,n)=>o({channel:I,v:X,type:"open-surface",id:p(),payload:n===void 0?{surfaceId:b}:{surfaceId:b,options:n}}),openCommit:(b)=>n_(b)?o({channel:I,v:X,type:"open-commit",id:p(),payload:{sha:b}}):r("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:b})=>{let n=b.trim();if(!n||n.length>Ox)return r(`Base must contain 1 to ${Ox} characters.`);return o({channel:I,v:X,type:"open-walkthrough",id:p(),payload:{base:n}})}});var ak=(o)=>o<=31||o>=127&&o<=159||o===1564||o===8206||o===8207||o>=8234&&o<=8238||o>=8294&&o<=8297,a_=(o)=>{if(o===void 0||String(o)!==o)return;let p="";for(let b=0;b<o.length;b+=1){let n=o.charCodeAt(b);p+=ak(n)?" ":o[b]}let r=p.replace(/\s+/g," ").trim().slice(0,200).trim();return r.length>0?r:void 0},x_=(o)=>{if(!o.dirty)return{dirty:!1};let p=a_(o.reason);return p?{dirty:!0,reason:p}:{dirty:!0}},f_=(o)=>{let p=null,r=null,b=(n)=>{if(!o.canPost()||!o.isSupported())return;if(r&&r.dirty===n.dirty&&r.reason===n.reason)return;r={dirty:n.dirty,reason:n.reason},o.post({...o.envelope,type:"page-dirty",payload:n})};return{report:(n)=>{if(!o.canPost()||!n||n.dirty!==!0&&n.dirty!==!1)return;let c=x_(n);if(!o.hasReady()){p=c;return}b(c)},onReady:(n)=>{if(!n){p=null,r=null;return}if(p!==null){let c=p;p=null,b(c)}},dispose:()=>{p=null,r=null}}};var Ex=2000;var i_=["file","directory","other","missing"],Ax=(o)=>Boolean(o&&"sessionId"in o),wx=(o)=>Boolean(o&&"sent"in o&&!("sessionId"in o));var Cc=500,Gc=32000,k_=16000,h_=128,T_=200,$c=2000,g_=16000,O_=80,S_=200,E_=16000;var A_=2000;var sx=20000,dc=1024,Nc=2000000;var Mc=64000,Ic=8000,tx=4000;var Ux=960000;var w_=999,s_=1e4,wn=500,Xc=1024,Rx=512,lc=2048,sn=32,ux=120000,t_=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","TOO_MANY_NOTIFICATIONS","UNSUPPORTED"],U_=["stopped","starting","ready","failed"],xk=new Set(t_),R_=(o)=>xk.has(o),u_=(o)=>o&&R_(o)?o:"HOST_REJECTED",db=(o)=>{if(o===void 0)return!1;if(o===null||o===!0||o===!1)return!0;if(String(o)===o)return!0;if(Number(o)===o)return Number.isFinite(o);if(Array.isArray(o))return o.every(db);if(Object(o)===o)return Object.values(o).every(db);return!1},C_=(o)=>db(o)&&JSON.stringify(o).length<=E_,__=(o)=>o?.trim().slice(0,S_)??"",Br=(o)=>{let p=o.id.trim().slice(0,h_),r=o.title.trim().slice(0,T_),b=o.url.trim().slice(0,$c),n=o.text?.trim().slice(0,g_),c=o.author?.trim().slice(0,O_),a=o.kind==="pull"?"pull":"issue",x={providerId:o.providerId.trim(),id:p,title:r||p,url:b,kind:a};if(n)x.text=n;if(c)x.author=c;if(a==="pull"){let i=__(o.branches?.head),f=__(o.branches?.base);if(i&&f)x.branches={head:i,base:f}}if(C_(o.data))x.data=o.data;return x},Cx=(o)=>{let p=Br(o);if(o.projectId)p.projectId=o.projectId;if(o.navigation)p.navigation=o.navigation;if(o.worktree)p.worktree=o.worktree;return p},Gx=(o)=>{let p={text:o.text.trim().slice(0,k_)};if(o.send)p.send=!0;return p},$x=(o)=>{if(o===null||!Number.isFinite(o))return null;return Math.min(w_,Math.max(0,Math.round(o)))},dx=(o)=>{if(!Number.isFinite(o))return 0;return Math.min(s_,Math.max(0,Math.ceil(o)))};var Nb=(o)=>o.length>0&&o.length<=dc&&!o.includes("\x00")&&!o.includes("\\");var tn=(o)=>{if(!o.startsWith("/")||o.includes("\x00")||o.includes("\\")||o.includes("://"))return!1;if(o.length>A_)return!1;return!o.split("/").some((r)=>r==="."||r==="..")},fk=new Set(U_),Nx=(o)=>Boolean(o&&"status"in o&&fk.has(String(o.status))&&!("body"in o)),Mx=(o)=>Boolean(o&&"content"in o&&String(o.content)===o.content),Ix=(o)=>Boolean(o&&"written"in o&&o.written===!0),Xx=(o)=>Boolean(o&&"entries"in o&&Array.isArray(o.entries)),_k=new Set(i_),lx=(o)=>Boolean(o&&"kind"in o&&"size"in o&&_k.has(String(o.kind))&&Number.isFinite(o.size)),Px=(o)=>Boolean(o&&"text"in o&&String(o.text)===o.text&&!("status"in o)),ik=new Set(["workspace","shells","knowledge","workflow-runs","ready","directory","session","connection","settings","opencode-plugin-options","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),kk=(o)=>Object(o)===o?o:null,Sx=(o)=>String(o)===o&&o.length>0,hk=(o)=>{if(!Sx(o.id))return null;if(o.ok===!0){let p={channel:I,v:X,type:"result",id:o.id,ok:!0};if(Object(o.payload)===o.payload)p.payload=o.payload;return p}if(o.ok===!1&&Sx(o.error))return{channel:I,v:X,type:"result",id:o.id,ok:!1,error:o.error,code:u_(Sx(o.code)?o.code:void 0)};return null},zx=(o)=>{let p=kk(o);if(!p||p.channel!==I||p.v!==X)return null;if(p.type==="result")return hk(p);if(!ik.has(String(p.type))||Object(p.payload)!==p.payload)return null;return p};var G_=(o,p,r,b)=>{let n={channel:I,v:X},c=(x)=>x!==void 0&&(!x.trim()||x.length>1024),a=()=>r("UNSUPPORTED","This OpenChamber cannot target a session or remove a link.");return{sessionLink:(x)=>{if(c(x.sessionId))return r("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(x.sessionId!==void 0&&!b())return a();return o({...n,type:"session-link",id:p(),payload:{...Br(x),sessionId:x.sessionId}})},sessionUnlink:({url:x,sessionId:i})=>{if(c(i))return r("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(!b())return a();let f=x.trim().slice(0,$c);if(!f)return r("BAD_PATH","A link URL is required.");return o({...n,type:"session-unlink",id:p(),payload:{url:f,sessionId:i}})}}};var Wx=67108864,$_=300000,Pc=(o)=>Boolean(o&&"status"in o&&"body"in o&&Number.isInteger(o.status)),d_=(o)=>Boolean(o&&"status"in o&&"bytes"in o&&Number.isInteger(o.status)&&o.bytes instanceof Uint8Array),N_=(o,p,r,b,n)=>{async function c(a){if(!tn(a.path))return b();let x=a.responseType==="bytes",i=a.bytes!==void 0||x;if(i&&!n())return r("UNSUPPORTED","This OpenChamber cannot move bytes between a panel and its service.");if(a.bytes!==void 0){if(!(a.bytes instanceof Uint8Array)||a.body!==void 0||a.method==="GET")return r("HOST_REJECTED","Send bytes as a Uint8Array, without a body, on a method other than GET.");if(a.bytes.byteLength>Wx)return r("FILE_TOO_LARGE",`Bytes are over ${Wx}.`)}let f={channel:I,v:X,type:"service-request",id:p(),payload:a},h=await(i?o(f,$_):o(f));if(x){if(d_(h))return h}else if(Pc(h))return h;return r("HOST_REJECTED","Host service request result was empty.")}return c};var M_=(o)=>{if(!o||Object(o)!==o)return!1;let p=o;if(p.kind==="image"){let r=String(p.mime),b=String(p.dataUrl),n=p.background===null?null:String(p.background);return r===p.mime&&r.length>0&&b===p.dataUrl&&b.startsWith("data:")&&(n===null||n===p.background)}if(p.kind==="symbol"){let r=String(p.symbol),b=p.color===null?null:String(p.color);return r===p.symbol&&r.length>0&&(b===null||b===p.color)}return!1};var I_=(o,p,r,b)=>{let n={channel:I,v:X},c=async(a)=>{if(a.kind!=="projects")r(a.projectId);let x=await o({...n,type:"workspace-read",id:p(),payload:a});if(!x||!("kind"in x)||!("state"in x)||x.kind!==a.kind)return b("Host did not return workspace data.");return x};return{listProjects:async()=>{let a=await c({kind:"projects"});if(a.kind!=="projects")return b("Expected projects.");return a},getProjectIcon:async(a)=>{r(a);let x=await o({...n,type:"project-icon",id:p(),payload:{projectId:a}});if(!M_(x))return b("Host did not return a project icon.");return x},listWorktrees:async(a)=>{let x=await c({kind:"worktrees",projectId:a});if(x.kind!=="worktrees")return b("Expected worktrees.");return x},listSessions:async(a)=>{let x=await c({kind:"sessions",projectId:a});if(x.kind!=="sessions")return b("Expected sessions.");return x}}};var Mb={channel:I,v:X},Vx=(o)=>Number.isSafeInteger(o)&&o>=0,X_=(o)=>Array.isArray(o.plans)&&Array.isArray(o.todos)&&Vx(o.plansTotal)&&Vx(o.todosTotal)&&(o.complete===!0||o.complete===!1)&&["ready","loading","error"].includes(o.state),l_=({send:o,post:p,nextId:r,isDisposed:b,emit:n})=>{let c=new Map;return{calls:{listKnowledge:async(x,i)=>{co(x,Gr);let{plansOffset:f,todosOffset:h}=i??{};if([f,h].some((O)=>O!==void 0&&!Vx(O)))throw new s("HOST_REJECTED","Knowledge offsets must be non-negative safe integers.");let T=await o({...Mb,type:"knowledge-list",id:r(),payload:{projectId:x,plansOffset:f,todosOffset:h}});if(!T||!("kind"in T)||T.kind!=="knowledge"||T.projectId!==x||!X_(T))throw new s("HOST_REJECTED","Host did not return project knowledge.");return T},onKnowledge:async(x,i)=>{co(x,Gr);let f=r(),h=()=>{if(!c.delete(f)||b())return;p({...Mb,type:"knowledge-unsubscribe",id:r(),payload:{subscriptionId:f}})};c.set(f,(T)=>{if(T?.kind==="knowledge"&&T.projectId===x&&X_(T))i(T)});try{await o({...Mb,type:"knowledge-subscribe",id:r(),payload:{subscriptionId:f,projectId:x}})}catch(T){throw h(),T}return h},readKnowledgePlan:async(x,i)=>{co(x,Gr),co(i,Gr);let f=await o({...Mb,type:"knowledge-read-plan",id:r(),payload:{projectId:x,planId:i}});if(!f||!("id"in f)||f.id!==i||!("title"in f)||String(f.title)!==f.title||!("body"in f)||String(f.body)!==f.body)throw new s("HOST_REJECTED","Host did not return a project plan.");return{id:f.id,title:f.title,body:f.body}},openKnowledgePlan:async(x,i)=>{co(x,Gr),co(i,Gr),await o({...Mb,type:"knowledge-open-plan",id:r(),payload:{projectId:x,planId:i}})}},push:({payload:x})=>{let i=c.get(x.subscriptionId);if(i)n([i],x.snapshot)},dispose:()=>{for(let x of c.keys())p({...Mb,type:"knowledge-unsubscribe",id:r(),payload:{subscriptionId:x}});c.clear()}}};var zc={channel:I,v:X},P_=(o,p)=>Boolean(o&&"kind"in o&&o.kind==="workflow-runs"&&o.sessionId===p&&Array.isArray(o.runs)&&Number.isSafeInteger(o.runsTotal)&&o.runsTotal>=0&&(o.complete===!0||o.complete===!1)&&["loading","ready","error","unavailable"].includes(o.state)),z_=({send:o,post:p,nextId:r,isDisposed:b,emit:n})=>{let c=new Map,a=(i)=>p({...zc,type:"workflow-runs-unsubscribe",id:r(),payload:{subscriptionId:i}});return{calls:{listWorkflowRuns:async(i,f)=>{co(i,An);let{runsOffset:h}=f??{};if(h!==void 0&&(!Number.isSafeInteger(h)||h<0))throw new s("HOST_REJECTED","Workflow run offset must be a non-negative safe integer.");let T=await o({...zc,type:"workflow-runs-list",id:r(),payload:{sessionId:i,runsOffset:h}});if(!P_(T,i))throw new s("HOST_REJECTED","Host did not return workflow runs for that session.");return T},onWorkflowRuns:async(i,f)=>{co(i,An);let h=r(),T=()=>{if(c.delete(h)&&!b())a(h)};c.set(h,{sessionId:i,listener:f});try{await o({...zc,type:"workflow-runs-subscribe",id:r(),payload:{subscriptionId:h,sessionId:i}})}catch(O){throw T(),O}return T},openWorkflowRun:async(i,f)=>{co(i,An),co(f,An),await o({...zc,type:"workflow-run-open",id:r(),payload:{sessionId:i,runId:f}})}},push:({payload:i})=>{let f=c.get(i.subscriptionId);if(!f||!P_(i.snapshot,f.sessionId))return;if(i.terminal===!0)c.delete(i.subscriptionId);n([f.listener],i.snapshot)},dispose:()=>{for(let i of c.keys())a(i);c.clear()}}};var W_=(o)=>{let p=l_(o),r=z_(o);return{calls:{...p.calls,...r.calls},push:(b)=>{if(b.type==="knowledge")p.push(b);else r.push(b)},dispose:()=>{p.dispose(),r.dispose()}}};var vr=100,V_=20,L_=128,D_=1024;var Tk=(o)=>o==="any"||o==="me"||o==="created",gk=(o)=>o==="all"||o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",Dx=(o,p,r)=>{let b=o.trim();if(!b||b.length>p)throw new s("HOST_REJECTED",`${r} must contain 1 to ${p} characters.`);return b},Lx=(o,p,r)=>o===void 0?void 0:Dx(o,p,r),Ok=(o)=>{let p={},r=Lx(o.query,Rx,"Query");if(r!==void 0)p.query=r;let b=Lx(o.cursor,lc,"Cursor");if(b!==void 0)p.cursor=b;let n=Lx(o.state,sn,"State filter");if(n!==void 0)p.state=n;if(o.people!==void 0){if(!Tk(o.people))throw new s("HOST_REJECTED",`Unknown people filter: ${String(o.people)}`);p.people=o.people}if(o.priority!==void 0){if(!gk(o.priority))throw new s("HOST_REJECTED",`Unknown priority filter: ${String(o.priority)}`);p.priority=o.priority}if(o.containerId===null)p.containerId=null;else if(o.containerId!==void 0)p.containerId=Dx(o.containerId,Xc,"Container id");return p},Sk=(o)=>o==="triage"||o==="backlog"||o==="todo"||o==="in-progress"||o==="done"||o==="canceled",Ek=(o)=>o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",Ak=(o)=>o==="project"||o==="board"||o==="sprint",Mo=(o,p)=>String(o)===o&&o.length>=1&&o.length<=p,Un=(o,p)=>String(o)===o&&o.length<=p,rr=(o,p)=>o===null||o===void 0||Un(o,p),wk=(o)=>Mo(o,2048)&&/^https?:\/\//i.test(o)&&URL.canParse(o),H_=(o)=>Object(o)===o&&!Array.isArray(o)&&rr(o.name,256)&&rr(o.avatarUrl,2048),sk=(o)=>Object(o)===o&&!Array.isArray(o)&&(o.id===null||Mo(o.id,1024))&&Un(o.name,256)&&(o.category===null||Sk(o.category)),tk=(o)=>Object(o)===o&&!Array.isArray(o)&&Mo(o.id,1024)&&Mo(o.name,256)&&rr(o.color,32),Uk=(o)=>Object(o)===o&&!Array.isArray(o)&&Mo(o.id,1024)&&Mo(o.label,L_)&&Un(o.value,D_),Rk=(o)=>Object(o)===o&&!Array.isArray(o)&&Number.isInteger(o.total)&&o.total>=0&&Number.isInteger(o.done)&&o.done>=0&&(o.more===!0||o.more===!1),uk=(o)=>Object(o)===o&&!Array.isArray(o)&&Mo(o.id,1024)&&rr(o.key,64)&&Mo(o.name,256),Ck=(o)=>Object(o)===o&&!Array.isArray(o)&&Mo(o.id,1024)&&rr(o.key,64)&&Mo(o.name,256)&&(o.kind===void 0||Ak(o.kind))&&(o.parent===void 0||o.parent===null||uk(o.parent)),Wc=(o)=>Object(o)===o&&!Array.isArray(o)&&Mo(o.provider,256)&&Mo(o.id,1024)&&Mo(o.identifier,128)&&Un(o.title,4096)&&wk(o.url)&&(o.state===null||sk(o.state))&&(o.priority===void 0||o.priority===null||Ek(o.priority))&&(o.labels===void 0||Array.isArray(o.labels)&&o.labels.length<=vr&&o.labels.every(tk))&&(o.fields===void 0||Array.isArray(o.fields)&&o.fields.length<=V_&&o.fields.every(Uk))&&(o.assignee===void 0||o.assignee===null||H_(o.assignee))&&(o.container===void 0||o.container===null||Ck(o.container))&&(o.progress===void 0||o.progress===null||Rk(o.progress))&&rr(o.updatedAt,64)&&(o.parent===void 0||o.parent===null||Wc(o.parent)),Gk=(o)=>Object(o)===o&&!Array.isArray(o)&&Mo(o.id,1024)&&Un(o.body,65536)&&rr(o.createdAt,64)&&(o.author===null||H_(o.author)),$k=(o)=>Wc(o)&&rr(o.description,262144)&&(o.comments===void 0||Array.isArray(o.comments)&&o.comments.length<=vr&&o.comments.every(Gk))&&(o.children===void 0||Array.isArray(o.children)&&o.children.length<=vr&&o.children.every(Wc))&&(o.childrenMore===void 0||o.childrenMore===!0||o.childrenMore===!1),dk=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&Array.isArray(o.items)&&o.items.length<=vr&&o.items.every(Wc)&&rr(o.cursor,lc)&&(o.hasMore===!0||o.hasMore===!1)},Nk=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&(o.item===null||$k(o.item))},Mk=(o)=>Object(o)===o&&!Array.isArray(o)&&Mo(o.name,256)&&Array.isArray(o.stateFilters)&&o.stateFilters.length<=sn&&o.stateFilters.every((p)=>Mo(p,sn))&&(o.people===!0||o.people===!1)&&(o.priority===!0||o.priority===!1),y_=(o,p)=>{if(!o||!("op"in o)||!("result"in o)||p!==void 0&&o.op!==p)return!1;if(o.op==="list")return dk(o.result);if(o.op==="get")return Nk(o.result);if(o.op==="filters")return Mk(o.result);return!1},Hx=({envelope:o,nextId:p,send:r})=>{let b=async(n)=>{let c=await r({...o,type:"tracker",id:p(),payload:n});if(!y_(c,n.op))throw new s("HOST_REJECTED","Host did not return tracker data.");return c};return{list:async(n={})=>{let c=await b({op:"list",options:Ok(n)});if(c.op!=="list")throw new s("HOST_REJECTED","Host did not return tracker items.");return c.result},get:async(n)=>{let c=await b({op:"get",id:Dx(n,Xc,"Item id")});if(c.op!=="get")throw new s("HOST_REJECTED","Host did not return the tracker item.");return c.result},filters:async()=>{let n=await b({op:"filters"});if(n.op!=="filters")throw new s("HOST_REJECTED","Host did not return tracker filters.");return n.result}}};var Ik=(o)=>("key"in o)&&("metaKey"in o)&&("ctrlKey"in o),Xk=(o)=>(o.metaKey||o.ctrlKey)&&!o.altKey&&!o.shiftKey&&o.key.toLowerCase()==="s",K_=()=>Promise.reject(new s("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),Vc=()=>Promise.reject(new s("BAD_PATH",`File path must be 1 to ${dc} characters without NUL or backslash.`)),Lc=(o)=>{if(o===void 0)return;if(Object(o)!==o||Array.isArray(o)||o.scope!==void 0&&o.scope!=="instance"&&o.scope!=="device")throw new s("HOST_REJECTED",'Storage scope must be "instance" or "device".');return o.scope==="device"?"device":void 0},P=(o)=>{return o.value+=1,`oc-${o.value}`},yx=(o={})=>{let p=o.target??("window"in globalThis?window:null);if(!p)throw new s("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let r=o.acceptSource??((k)=>k===p.parent),b=o.requestTimeoutMs??sx,n=o.trackerTimeoutMs??ux,c=new Set,a=new Set,x=new Set,i=new Set,f=new Set,h=new Set,T=new Set,O=new Set,S=new Set,t=new Set,R=new Set,G=new Set,d=[],F=null,W=null,L=new Set,Z=new Set,io=null,Ro=null,ko=!1,po=new Map,No=new Map,y=new Map,Q=!1,u={value:0},U=null,uo=null,Up=!1,Co=!1,Kr=null,np=(k)=>{if(!k)return null;return{sessionId:k.id,phase:k.busy?"started":"completed"}},_o=(k)=>{p.parent.postMessage(k,"*")},lp=()=>{if(Q||p.parent===p||G.size===0||U?.features?.lateGenerateResults!==!0)return;_o({channel:I,v:X,type:"generate-late-listen"})},j=(k,g)=>{for(let N of k)try{N(g)}catch(M){console.error(M)}},Pp=(k)=>{if(!(k instanceof MessageEvent))return;if(!r(k.source))return;let g=zx(k.data);if(!g)return;if(g.type==="workspace"){let M=No.get(g.payload.subscriptionId);if(M)j([M],g.payload.snapshot);return}if(g.type==="shells"){let M=y.get(g.payload.subscriptionId);if(M)j([M],g.payload.snapshot);return}if(g.type==="knowledge"||g.type==="workflow-runs")return Cb.push(g);if(g.type==="opencode-plugin-options")return ox.push(g);if(g.type==="microphone-audio"||g.type==="microphone-ended"){Jr.handleMessage(g);return}if(g.type==="ready"){if(U=g.payload,uo=np(g.payload.session),Rb.onReady(g.payload.features?.pageDirtyGuard===!0),j(c,g.payload),j(a,g.payload.directory),j(x,g.payload.session),uo)j(i,uo);if(j(f,g.payload.connection),j(h,g.payload.settings),j(T,g.payload.item),g.payload.block)j(O,g.payload.block);lp();return}if(g.type==="service-event"){j(S,g.payload);return}if(g.type==="generate-late"){if(G.size===0)d.push(g.payload);else j(G,g.payload);return}if(g.type==="directory"){if(U)U={...U,directory:g.payload.directory};j(a,g.payload.directory);return}if(g.type==="session"){if(U)U={...U,session:g.payload.session};if(!g.payload.session)uo=null;else if(uo?.sessionId!==g.payload.session.id)uo=np(g.payload.session);j(x,g.payload.session);return}if(g.type==="session-lifecycle"){uo=g.payload,j(i,g.payload);return}if(g.type==="connection"){if(U)U={...U,connection:g.payload.connection};j(f,g.payload.connection);return}if(g.type==="settings"){if(U)U={...U,settings:g.payload.settings};j(h,g.payload.settings);return}if(g.type==="item"){if(U)U={...U,item:g.payload.item};j(T,g.payload.item);let M=k.ports[0];M?.postMessage(null),M?.close();return}if(g.type==="status-control-event"){j(t,g.payload);return}if(g.type==="popover-closed"){j(R,g.payload);return}if(g.type==="action"){let M=(ro)=>{if(!Q)_o({channel:I,v:X,type:"action-result",id:g.id,payload:ro})},no=W;if(!no){M({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>no(g.payload)).then(()=>M({ok:!0}),(ro)=>{let ho=(ro instanceof Error?ro.message:String(ro)).trim();M({ok:!1,error:(ho||"Action failed.").slice(0,wn)})});return}if(g.type==="file-open"){let M=g.payload;if(Ro&&Df(Ro,M))return;Ro=M,j(L,g.payload);return}if(g.type==="file-saved"){j(Z,g.payload.version);return}if(g.type==="file-snapshot"){let M=(ho)=>{if(!Q)_o({channel:I,v:X,type:"file-snapshot-result",id:g.id,payload:ho})},no=(ho)=>M({error:(ho.trim()||"Could not read the edited file.").slice(0,wn)}),ro=io;if(!ro){no("This extension does not edit files.");return}Promise.resolve().then(()=>ro(g.payload.purpose)).then((ho)=>{if(cx(ho)>tc){no(`The file is over ${tc} ${"bytes"in ho?"bytes":"characters"}.`);return}if(ho.version.length>Uc){no(`The snapshot version is over ${Uc} characters.`);return}M({snapshot:"bytes"in ho?{bytes:ho.bytes,version:ho.version}:{content:ho.content,version:ho.version}})},(ho)=>no(ho instanceof Error?ho.message:String(ho)));return}if(g.type==="resolve"){let M=(ro)=>{_o({channel:I,v:X,type:"resolve-result",id:g.id,payload:ro})},no=F;if(!no){M({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>no(g.payload)).then((ro)=>M({item:ro?Br(ro):null}),(ro)=>{let ho=(ro instanceof Error?ro.message:String(ro)).trim();M({error:(ho||"Command failed.").slice(0,wn)})});return}let N=po.get(g.id);if(!N)return;if(clearTimeout(N.timer),po.delete(g.id),g.ok){N.resolve(g.payload);return}N.reject(new s(g.code,g.error))},D=(k,g=b)=>{if(Q||p.parent===p)return Promise.reject(new s("HOST_UNAVAILABLE","No host frame. This page is not in an iframe."));return new Promise((N,M)=>{let no=setTimeout(()=>{po.delete(k.id),M(new s("HOST_TIMEOUT","Host did not answer in time."))},g);po.set(k.id,{resolve:N,reject:M,timer:no}),_o(k)})},bo=(k)=>D(k).then(()=>{return}),v={channel:I,v:X},ur=(k)=>{if(!Q&&p.parent!==p)_o(k)},Rb=f_({envelope:v,canPost:()=>!Q&&p.parent!==p,hasReady:()=>U!==null,isSupported:()=>U?.features?.pageDirtyGuard===!0,post:ur}),Fr=()=>ur({...v,type:"file-save"}),Jr=Nf({isEnabled:()=>U?.features?.microphone===!0,envelope:v,nextId:()=>P(u),send:D,postClose:()=>{if(!Q&&p.parent!==p)_o({...v,type:"microphone-close",id:P(u)})}}),gn=(k)=>{if(!Ik(k)||!Xk(k))return;k.preventDefault(),Fr()},Yr=r_(()=>U,(k)=>{qr(k,"escape").catch(()=>{return})}),Zr=()=>{let k=U?.surface==="popover"?U.popover:void 0;if(!k)return;let g=Up||Co;if(Kr===g)return;Kr=g,En(k.id,g).catch(()=>{return})},Qr=()=>{if(U?.surface!=="popover"||Up)return;Up=!0,Zr()},mr=(k)=>{if(U?.surface!=="popover"||k.relatedTarget!==null||!Up)return;Up=!1,Zr()},ub=()=>{if(U?.surface!=="popover"||Co)return;Co=!0,Zr()},On=()=>{if(U?.surface!=="popover"||!Co)return;Co=!1,Zr()},Cr=async(k,g)=>{if(k.kind!=="projects")co(k.projectId);let N=P(u);No.set(N,g);try{await bo({...v,type:"workspace-subscribe",id:P(u),payload:{subscriptionId:N,query:k}})}catch(M){if(No.delete(N),!Q)_o({...v,type:"workspace-unsubscribe",id:P(u),payload:{subscriptionId:N}});throw M}return()=>{if(!No.delete(N)||Q)return;_o({...v,type:"workspace-unsubscribe",id:P(u),payload:{subscriptionId:N}})}},Sn=async(k,g)=>{if(k.kind==="session")co(k.sessionId);if(k.kind==="project")co(k.projectId);let N=P(u);y.set(N,g);try{await bo({...v,type:"shells-subscribe",id:P(u),payload:{subscriptionId:N,scope:k}})}catch(M){if(y.delete(N),!Q)_o({...v,type:"shells-unsubscribe",id:P(u),payload:{subscriptionId:N}});throw M}return()=>{if(!y.delete(N)||Q)return;_o({...v,type:"shells-unsubscribe",id:P(u),payload:{subscriptionId:N}})}},jr=async(k)=>{if("key"in k&&(k.key.length===0||k.key.length>rx))throw new s("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(k.op==="set"&&!db(k.value))throw new s("HOST_REJECTED","Storage values must be JSON.");if(k.op==="set"&&new TextEncoder().encode(JSON.stringify(k.value)).length>bx)throw new s("HOST_REJECTED","Storage value exceeds 64 KiB.");if(k.scope==="device"&&U?.features?.deviceStorage!==!0)throw new s("UNSUPPORTED","This host does not support device storage.");let g=await D({...v,type:"storage",id:P(u),payload:k});if(!g||!("storage"in g)||g.op!==k.op)throw new s("HOST_REJECTED","Host did not return storage data.");return g},qr=(k,g)=>U?.features?.popovers!==!0&&!(U?.surface==="popover"&&U.popover?.id===k)&&gx(U)!==k?Promise.reject(new s("UNSUPPORTED","This host does not support popovers.")):bo({...v,type:"popover-close",id:P(u),payload:g?{id:k,reason:g}:{id:k}}),En=(k,g)=>U?.features?.popovers!==!0&&!(U?.surface==="popover"&&U.popover?.id===k)?Promise.reject(new s("UNSUPPORTED","This host does not support popovers.")):bo({...v,type:"popover-anchor",id:P(u),payload:{id:k,active:g}}),Cb=W_({send:D,post:_o,emit:j,nextId:()=>P(u),isDisposed:()=>Q}),ox=Bf({send:D,emit:j,nextId:()=>P(u),refuse:(k,g)=>Promise.reject(new s(k,g)),hostSupportsOptions:()=>U?.features?.opencodePluginOptions===!0});return p.addEventListener("message",Pp),_o({...v,type:"hello"}),p.addEventListener("keydown",Yr,!0),p.addEventListener("pointerover",Qr),p.addEventListener("pointermove",Qr),p.addEventListener("pointerout",mr),p.addEventListener("focus",ub),p.addEventListener("blur",On),{onAction:(k)=>{return W=k,()=>{if(W===k)W=null}},...I_(D,()=>P(u),co,(k)=>Promise.reject(new s("HOST_REJECTED",k))),onProjects:(k)=>Cr({kind:"projects"},(g)=>{if(g.kind==="projects")k(g)}),onWorktrees:(k,g)=>Cr({kind:"worktrees",projectId:k},(N)=>{if(N.kind==="worktrees")g(N)}),onSessions:(k,g)=>Cr({kind:"sessions",projectId:k},(N)=>{if(N.kind==="sessions")g(N)}),onRunningShells:(k,g)=>Sn(k,g),...Cb.calls,readShellOutput:async(k,g)=>{co(k,Ac);let N=g?.cursor;if(N!==void 0&&(!Number.isInteger(N)||N<0))throw new s("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let M=g?.tailBytes;if(M!==void 0&&(!Number.isInteger(M)||M<1||M>wc))throw new s("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${wc}.`);let ro=await D({...v,type:"shell-output",id:P(u),payload:{shellId:k,cursor:N,tailBytes:M}});if(!ro||typeof ro.output!=="string"||!Number.isFinite(ro.cursor))throw new s("HOST_REJECTED","Host did not return shell output.");return ro},stopShell:async(k)=>{if(co(k,Ac),(await D({...v,type:"shell-stop",id:P(u),payload:{shellId:k}}))?.stopped!==!0)throw new s("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(k,g)=>{co(k),await bo({...v,type:"open-session",id:P(u),payload:{sessionId:k,messageId:g?.messageId}})},storage:{get:async(k,g)=>{let N=Lc(g),M={op:"get",key:k};if(N)M.scope=N;let no=await jr(M);return no.op==="get"&&no.found?no.value:void 0},set:async(k,g,N)=>{let M=Lc(N),no={op:"set",key:k,value:g};if(M)no.scope=M;await jr(no)},delete:async(k,g)=>{let N=Lc(g),M={op:"delete",key:k};if(N)M.scope=N;await jr(M)},keys:async(k)=>{let g=Lc(k),N={op:"keys"};if(g)N.scope=g;let M=await jr(N);if(M.op!=="keys")throw new s("HOST_REJECTED","Expected storage keys.");return M.keys}},...vf(c,()=>U),onDirectory:(k)=>{if(a.add(k),U)k(U.directory);return()=>{a.delete(k)}},onSession:(k)=>{if(x.add(k),U)k(U.session);return()=>{x.delete(k)}},onSessionLifecycle:(k)=>{if(i.add(k),uo)k(uo);return()=>{i.delete(k)}},onConnection:(k)=>{if(f.add(k),U)k(U.connection);return()=>{f.delete(k)}},onSettings:(k)=>{if(h.add(k),U)k(U.settings);return()=>{h.delete(k)}},onItem:(k)=>{if(T.add(k),U)k(U.item);return()=>{T.delete(k)}},onBlock:(k)=>{if(O.add(k),U?.block)k(U.block);return()=>{O.delete(k)}},onServiceEvent:(k)=>{return S.add(k),()=>{S.delete(k)}},onStatusControl:(k)=>{return t.add(k),()=>{t.delete(k)}},onPopoverClosed:(k)=>{return R.add(k),()=>{R.delete(k)}},setStatusControls:(k)=>{if(U?.features?.statusControls!==!0)return Promise.reject(new s("UNSUPPORTED","This host does not support status controls."));if(!Pf(k))return Promise.reject(new s("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options."));return bo({...v,type:"status-controls",id:P(u),payload:{controls:k}})},openPopover:(k)=>{if(U?.features?.popovers!==!0)return Promise.reject(new s("UNSUPPORTED","This host does not support popovers."));if(!Tx(k))return Promise.reject(new s("HOST_REJECTED","Popover requests need bounded geometry and JSON data."));return bo({...v,type:"popover-open",id:P(u),payload:k})},closePopover:qr,setPopoverAnchorActive:En,onResolve:(k)=>{return F=k,()=>{if(F===k)F=null}},toast:(k)=>{let g=k.message.trim();if(!g||g.length>Cc)return Promise.reject(new s("HOST_REJECTED",`Toast message must contain 1 to ${Cc} characters.`));if(k.copy&&k.copy!==!0&&(!k.copy.text.length||k.copy.text.length>Gc))return Promise.reject(new s("HOST_REJECTED",`Toast copy text must contain 1 to ${Gc} characters.`));return bo({channel:I,v:X,type:"toast",id:P(u),payload:{...k,message:g}})},openUrl:(k)=>bo({channel:I,v:X,type:"open-url",id:P(u),payload:{url:k}}),...c_(bo,()=>P(u),(k)=>Promise.reject(new s("HOST_REJECTED",k))),answerBlock:(k)=>bo({channel:I,v:X,type:"block-answer",id:P(u),payload:{text:k.trim().slice(0,Ex)}}),writeClipboard:(k)=>bo({channel:I,v:X,type:"clipboard-write",id:P(u),payload:{text:k}}),compose:(k)=>bo({channel:I,v:X,type:"compose",id:P(u),payload:k}),attach:(k)=>bo({channel:I,v:X,type:"attach",id:P(u),payload:Br(k)}),startSession:async(k)=>{if(k.projectId!==void 0)co(k.projectId);let g=k.worktree;if(g&&g!==!0)if(g.kind==="existing")co(g.directory);else{if(g.name!==void 0)co(g.name,200);if(g.baseBranch!==void 0)co(g.baseBranch,200)}let N=await D({channel:I,v:X,type:"start-session",id:P(u),payload:Cx(k)},o.requestTimeoutMs??180000);if(!Ax(N))throw new s("HOST_REJECTED","Host did not return a session.");return N},prompt:(k)=>D({channel:I,v:X,type:"prompt",id:P(u),payload:Gx(k)}).then((g)=>{if(!wx(g))throw new s("HOST_REJECTED","Host did not return a prompt result.");return g}),...G_(bo,()=>P(u),(k,g)=>Promise.reject(new s(k,g)),()=>U?.features?.sessionLinks===!0),...Jf(D,()=>P(u),(k,g)=>Promise.reject(new s(k,g)),()=>U?.features?.modelPicker===!0),...Zf(D,()=>P(u),(k,g)=>Promise.reject(new s(k,g)),()=>U?.features?.notify===!0),...Wf(bo,()=>P(u),(k,g)=>Promise.reject(new s(k,g)),()=>U?.features?.statusSummary===!0?U.statusScope:void 0),...ox.calls,close:()=>bo({channel:I,v:X,type:"close",id:P(u)}),oauthStart:()=>bo({channel:I,v:X,type:"oauth-start",id:P(u)}),oauthDisconnect:()=>bo({channel:I,v:X,type:"oauth-disconnect",id:P(u)}),request:(k)=>(tn(k.path)?D({channel:I,v:X,type:"request",id:P(u),payload:k}):K_()).then((g)=>{if(!Pc(g))throw new s("HOST_REJECTED","Host request result was empty.");return g}),serviceRequest:N_(D,()=>P(u),(k,g)=>Promise.reject(new s(k,g)),K_,()=>U?.features?.serviceBytes===!0),serviceStatus:()=>D({channel:I,v:X,type:"service-status",id:P(u)}).then((k)=>{if(!Nx(k))throw new s("HOST_REJECTED","Host did not return service status.");return k}),tracker:Hx({envelope:v,nextId:()=>P(u),send:(k)=>D(k,n)}),readFile:(k)=>(Nb(k)?D({channel:I,v:X,type:"file-read",id:P(u),payload:{path:k}}):Vc()).then((g)=>{if(!Mx(g))throw new s("HOST_REJECTED","Host did not return file content.");return g}),writeFile:(k,g)=>{if(!Nb(k))return Vc();if(g.length>Nc)return Promise.reject(new s("FILE_TOO_LARGE",`Content is over ${Nc} characters.`));return D({channel:I,v:X,type:"file-write",id:P(u),payload:{path:k,content:g}}).then((N)=>{if(!Ix(N))throw new s("HOST_REJECTED","Host did not confirm the write.");return N})},listDir:(k)=>(Nb(k)?D({channel:I,v:X,type:"file-list",id:P(u),payload:{path:k}}):Vc()).then((g)=>{if(!Xx(g))throw new s("HOST_REJECTED","Host did not return directory entries.");return g}),stat:(k)=>(Nb(k)?D({channel:I,v:X,type:"file-stat",id:P(u),payload:{path:k}}):Vc()).then((g)=>{if(!lx(g))throw new s("HOST_REJECTED","Host did not return file status.");return g}),generate:(k)=>{let g=k.prompt.trim(),N=k.system?.trim();if(g.length===0||g.length>Mc)return Promise.reject(new s("HOST_REJECTED",`Prompt must be 1 to ${Mc} characters.`));if(N!==void 0&&(N.length===0||N.length>Ic))return Promise.reject(new s("HOST_REJECTED",`System prompt must be 1 to ${Ic} characters.`));let M=k.maxOutputTokens===void 0?void 0:Math.min(tx,Math.max(1,Math.floor(k.maxOutputTokens)));if(M!==void 0&&!Number.isFinite(M))return Promise.reject(new s("HOST_REJECTED","maxOutputTokens must be a number."));let no={prompt:g};if(N!==void 0)no.system=N;if(M!==void 0)no.maxOutputTokens=M;return D({channel:I,v:X,type:"generate",id:P(u),payload:no},o.requestTimeoutMs??Ux).then((ro)=>{if(!Px(ro))throw new s("HOST_REJECTED","Host did not return generated text.");return ro})},onLateGenerateResult:(k)=>{G.add(k);for(let g of d.splice(0))j([k],g);return lp(),()=>{G.delete(k)}},openMicrophone:Jr.open,setBadge:(k)=>bo({channel:I,v:X,type:"badge",id:P(u),payload:{count:$x(k)}}),setHeight:(k)=>bo({channel:I,v:X,type:"resize",id:P(u),payload:{height:dx(k)}}),onFileOpen:(k)=>{if(L.add(k),!ko)ko=!0,p.addEventListener("keydown",gn,!0);if(Ro)k(Ro);return()=>{L.delete(k)}},onFileSnapshot:(k)=>{return io=k,()=>{if(io===k)io=null}},onFileSaved:(k)=>{return Z.add(k),()=>{Z.delete(k)}},reportFileChange:(k)=>ur({...v,type:"file-change",payload:{dirty:k.dirty,edited:k.edited}}),requestFileSave:Fr,reportFileUnsupported:()=>ur({...v,type:"file-unsupported"}),reportPageDirty:Rb.report,dispose:()=>{Rb.dispose();for(let k of No.keys())_o({...v,type:"workspace-unsubscribe",id:P(u),payload:{subscriptionId:k}});No.clear();for(let k of y.keys())_o({...v,type:"shells-unsubscribe",id:P(u),payload:{subscriptionId:k}});if(y.clear(),Cb.dispose(),ox.dispose(),Jr.release(),Q=!0,F=null,W=null,io=null,L.clear(),Z.clear(),ko)p.removeEventListener("keydown",gn,!0);p.removeEventListener("message",Pp),p.removeEventListener("keydown",Yr,!0),p.removeEventListener("pointerover",Qr),p.removeEventListener("pointermove",Qr),p.removeEventListener("pointerout",mr),p.removeEventListener("focus",ub),p.removeEventListener("blur",On);for(let k of po.values())clearTimeout(k.timer),k.reject(new s("HOST_UNAVAILABLE","Host client was disposed."));po.clear(),c.clear(),a.clear(),x.clear(),i.clear(),f.clear(),h.clear(),T.clear(),O.clear(),S.clear(),t.clear(),R.clear(),G.clear(),d.length=0}}};var F_=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var AO=new Set(F_);var J_=["none","agent","user"];var UO=new Set(J_);var lk=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],Pk=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],Y_=(o,p)=>{p.style.colorScheme=o.mode;for(let[r,b]of lk)p.style.setProperty(r,o.tokens[b]);for(let[r,b,n]of Pk){let c=o.tokens[n]??"";p.style.setProperty(r,c),p.style.setProperty(b,c)}p.style.setProperty("font-family",o.tokens.font),p.style.setProperty("font-size",o.tokens.fontSize??"0.875rem"),p.style.setProperty("line-height","1.45"),p.style.setProperty("color",o.tokens.foreground)},Kx=(o,p)=>{if(Y_(o.theme,p),p.dataset)p.dataset.ocSurface=o.surface,p.dataset.ocTheme=o.theme.mode};var zk={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg",primary:"primary","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},To=(o,p)=>`var(--${o}, var(--oc-${zk[o]}, ${p}))`,er=To("surface-background","transparent"),Rn=To("surface-elevated","transparent"),Qx=To("surface-elevated-foreground","inherit"),J=To("surface-foreground","inherit"),e=To("surface-muted-foreground","gray"),Dc=To("interactive-border","currentColor"),Z_=To("interactive-hover","transparent"),Fx=To("interactive-selection","transparent"),Jx=To("interactive-selection-foreground","inherit"),yc=To("primary","currentColor"),Q_=To("primary-text","inherit"),un=To("error-text","inherit"),Wk=To("font-sans","inherit"),Yx=To("font-mono","monospace"),$n=To("radius","9px"),br=`calc(${$n} - 2px)`,m_=`calc(${$n} - 4px)`,j_=(o)=>`calc(${$n} * ${o} / 9)`,Gn=(o,p,r="transparent")=>`color-mix(in srgb, ${o} ${p}, ${r})`,q=(o,p,r)=>Gn(o,`${p}%`,r),Cn="var(--oc-sdk-ink)",Xb=To("status-error","red"),Zx=(o,p="0.5px")=>`box-shadow: inset 0 0 0 ${p} ${o};`,q_=`outline: 1.5px solid ${q(J,60)}; outline-offset: -1.5px;`,Ib="border-color: transparent; box-shadow: none;",B_=(o)=>`color(from ${Xb} xyz-d65 calc(clamp(0, (${o}) * 99999, 1) * 0.9505) clamp(0, (${o}) * 99999, 1) calc(clamp(0, (${o}) * 99999, 1) * 1.089))`,Vk=`
:where(:root) { accent-color: ${J}; caret-color: ${yc}; }
:root {
  --oc-sdk-ink: ${er};
  --oc-sdk-danger-ink: ${er};
  --oc-sdk-danger-away: ${Xb};
  --oc-sdk-edge: ${q(J,8)};
  --oc-sdk-field-bg: ${Rn};
  --oc-sdk-raised-bg: ${er};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.07);
  --oc-sdk-trigger: 6%;
  --oc-sdk-trigger-hover: 9%;
  --oc-sdk-trigger-open: 11%;
  --oc-sdk-float-surface: ${er};
  --oc-sdk-float-fg: ${J};
  --oc-sdk-float-muted: ${q(J,25,e)};
  --oc-sdk-float-opacity: 86%;
  --oc-sdk-float-filter: blur(22px) brightness(1.15) saturate(1.2);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.09);
  --oc-sdk-float: 0 2px 6px -2px rgb(0 0 0 / 0.07), 0 16px 36px -10px rgb(0 0 0 / 0.16);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${q(J,8)};
  --oc-sdk-field-bg: ${q(er,50,Rn)};
  --oc-sdk-raised-bg: ${Rn};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.2);
  --oc-sdk-trigger: 7%;
  --oc-sdk-trigger-hover: 10%;
  --oc-sdk-trigger-open: 12%;
  --oc-sdk-float-surface: ${Rn};
  --oc-sdk-float-fg: ${Qx};
  --oc-sdk-float-muted: ${q(Qx,25,e)};
  --oc-sdk-float-opacity: 78%;
  --oc-sdk-float-filter: blur(26px) brightness(0.56) saturate(1.65);
  --oc-sdk-float-edge: rgb(255 255 255 / 0.07);
  --oc-sdk-float: 0 2px 6px 0 rgb(0 0 0 / 0.18), 0 18px 44px -10px rgb(0 0 0 / 0.5);
}
@supports (color: rgb(from red r g b / 1)) {
  :root { --oc-sdk-ink: rgb(from ${er} r g b / 1); --oc-sdk-float-surface: rgb(from ${er} r g b / 1); }
  :root[data-oc-theme="dark"] { --oc-sdk-float-surface: rgb(from ${Rn} r g b / 1); }
}
@supports (color: color(from red xyz-d65 calc(x * 1) y z)) {
  :root { --oc-sdk-danger-ink: ${B_("0.179 - y")}; --oc-sdk-danger-away: ${B_("y - 0.179")}; }
}`,Hc=(o)=>{let p=To(`status-${o}`,"currentColor");return`
.oc-sdk[data-tone="${o}"], .oc-sdk [data-tone="${o}"] { --oc-sdk-tone: ${p}; --oc-sdk-tone-text: ${To(`${o}-text`,"inherit")}; }`},E=(o)=>`calc(${o}rem / 14)`,Lk=`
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
`,v_=`${Vk}
.oc-sdk { color: ${J}; font-family: ${Wk}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { background-image: none; ${q_} }
.oc-sdk-mono { font-family: ${Yx}; }
.oc-sdk-muted { color: ${e}; }
${Hc("success")}${Hc("warning")}${Hc("error")}${Hc("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${yc}; --oc-sdk-tone-text: ${Q_}; }

.oc-sdk-btn { border-radius: ${br}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${m_}; }
.oc-sdk-btn[data-variant="default"] { color: ${Cn}; background: ${J}; ${Ib} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${q(J,90,Cn)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${q(J,83,Cn)}; }
.oc-sdk-btn[data-variant="secondary"], .oc-sdk-btn[data-variant="outline"] { background: ${q(J,7)}; color: ${J}; ${Ib} }
.oc-sdk-btn[data-variant="outline"] { border-top-color: ${q(J,4)}; }
.oc-sdk-btn[data-variant="secondary"]:hover, .oc-sdk-btn[data-variant="outline"]:hover { background: ${q(J,11)}; }
.oc-sdk-btn[data-variant="secondary"]:active, .oc-sdk-btn[data-variant="outline"]:active, .oc-sdk-btn[data-variant="secondary"][aria-expanded="true"], .oc-sdk-btn[data-variant="outline"][aria-expanded="true"] { background: ${q(J,15)}; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; color: ${e}; }
.oc-sdk-btn[data-variant="ghost"]:hover, .oc-sdk-btn[data-variant="ghost"]:active, .oc-sdk-btn[data-variant="ghost"]:focus-visible, .oc-sdk-btn[data-variant="ghost"][aria-expanded="true"] { background: transparent; color: ${J}; }
.oc-sdk-btn[data-variant="destructive"] { background: transparent; color: ${un}; ${Ib} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: transparent; color: ${q(un,78,J)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: transparent; color: ${q(un,65,J)}; }
.oc-sdk-btn[data-variant="destructive-confirm"] { color: var(--oc-sdk-danger-ink); background: ${Xb}; ${Ib} }
.oc-sdk-btn[data-variant="destructive-confirm"]:hover { background: ${q(Xb,90,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="destructive-confirm"]:active { background: ${q(Xb,80,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="default"]:focus-visible, .oc-sdk-btn[data-variant="destructive-confirm"]:focus-visible { outline-offset: 1.5px; }

.oc-sdk-field-note { color: ${e}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${un}; }
.oc-sdk-input { border-radius: ${br}; background: var(--oc-sdk-field-bg); color: ${Qx}; caret-color: ${yc}; ${Zx(q(J,16))} }
.oc-sdk-input::placeholder { color: ${e}; }
.oc-sdk-input:hover:not(:focus) { background-image: none; }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${Zx(q(J,45),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${Zx(Xb,"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${Yx}; }

.oc-sdk-search-icon, .oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${e}; }
.oc-sdk-search-clear { border-radius: ${m_}; color: ${e}; transition: color 150ms ease-out; }
.oc-sdk-search-clear:hover { background: transparent; color: ${J}; }

.oc-sdk-trigger { border-radius: ${br}; background: ${Gn(J,"var(--oc-sdk-trigger)")}; color: ${J}; ${Ib} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background: ${Gn(J,"var(--oc-sdk-trigger-hover)")}; }
.oc-sdk-trigger[aria-expanded="true"] { background: ${Gn(J,"var(--oc-sdk-trigger-open)")}; }
.oc-sdk-trigger-value[data-empty="true"] { color: ${e}; }
.oc-sdk-trigger-chevron { color: ${e}; }
.oc-sdk-popup { --surface-foreground: var(--oc-sdk-float-fg); --surface-muted-foreground: var(--oc-sdk-float-muted); border-color: var(--oc-sdk-float-edge); border-radius: ${j_(12)}; background: ${Gn("var(--oc-sdk-float-surface)","var(--oc-sdk-float-opacity)")}; -webkit-backdrop-filter: var(--oc-sdk-float-filter); backdrop-filter: var(--oc-sdk-float-filter); color: var(--oc-sdk-float-fg); box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: ${br}; }
.oc-sdk-option[data-active="true"], .oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${Z_}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${Fx}; color: ${Jx}; }
.oc-sdk-option-check { color: ${J}; }
.oc-sdk-option[data-destructive="true"] { color: ${un}; }
.oc-sdk-option-hint { color: ${e}; }
.oc-sdk-popup-empty { color: ${e}; }

.oc-sdk-check-box { border-color: ${q(J,40,Dc)}; border-radius: ${j_(4)}; color: ${Cn}; transition: background 150ms ease-out, border-color 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-box { border-color: ${q(J,65,Dc)}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { background: ${J}; border-color: transparent; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${q(J,16)}; transition: background 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-thumb { background: ${q(J,22)}; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${e}; transition: transform 160ms ease-out, background 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${J}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { background: ${Cn}; transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
button.oc-sdk-check:focus-visible { box-shadow: none; outline: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { background-image: none; outline: 1.5px solid ${q(J,60)}; outline-offset: 1.5px; }
.oc-sdk-check-desc { color: ${e}; }

.oc-sdk-tabs { border-radius: ${$n}; }
.oc-sdk-tabs[data-track="true"] { background: ${q(J,4)}; box-shadow: none; }
.oc-sdk-tab { border-radius: ${br}; color: ${e}; transition: color 150ms ease-out; }
.oc-sdk-tab:hover { color: ${J}; }
.oc-sdk-tab[aria-selected="true"] { color: ${Jx}; background: ${Fx}; border-color: transparent; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${J}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); }
.oc-sdk-tabs-indicator { border-radius: ${br}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); transition: transform 160ms ease-out, width 160ms ease-out; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tabs-indicator:not([hidden]) ~ .oc-sdk-tab[aria-selected="true"] { background: transparent; ${Ib} }
.oc-sdk-tab-count { color: ${e}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${q(J,6)}; color: ${e}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${q("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: ${br}; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${Z_}; }
.oc-sdk-row[aria-selected="true"] { background: ${Fx}; color: ${Jx}; }
.oc-sdk-list { border-radius: ${br}; }
.oc-sdk-list:focus-visible:not(:has(> [data-active="true"])), .oc-sdk-list:focus-visible > .oc-sdk-row[data-active="true"] { ${q_} }
.oc-sdk-row-lead { font-family: ${Yx}; color: ${e}; }
.oc-sdk-row-sub { color: ${e}; }
.oc-sdk-row-meta { color: ${e}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${e}; }

.oc-sdk-empty-body { color: ${e}; }

.oc-sdk-spinner { color: ${e}; }
.oc-sdk-spinner-ring { border-color: ${q("currentColor",24)}; border-top-color: currentColor; border-radius: 9999px; }

.oc-sdk-banner { border-color: transparent; border-radius: ${$n}; background: ${q("var(--oc-sdk-tone)",8)}; }
.oc-sdk-banner-icon { color: var(--oc-sdk-tone); }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-icon ~ .oc-sdk-banner-text > .oc-sdk-banner-title { color: ${J}; }
.oc-sdk-banner-body { color: ${e}; }

.oc-sdk-separator { color: ${e}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${q(Dc,40)}; }

.oc-sdk-progress-label { color: ${e}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${q(J,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${yc}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${To("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${To("success-text","inherit")}; }

.oc-sdk-text a { color: ${Q_}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: ${br}; border: 1px solid ${q(Dc,60)}; }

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
`,Po=`
${px}
${Lk}
${v_}`;var e_=`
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
`;var oi=`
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
${e_}
`;var Fk=1500,Jk=800,pi=20000,Yk=["可以，继续","先别做","收到"],Qp=200,mp=88,rf=280,na=160,to=32,Zk=760,bf=0.4,Ii=1.8,ri=0.1,Xi="bp-view",bi=4,Uo="orchestrator",Qk=24,Xp="C:\\Users\\hspcadmin",ni={running:"运行中",waiting:"待批准",idle:"空闲",error:"失败",unknown:"未知"},C0="节点正在等待批准或表单答复；再次运行会再发一次任务",nf='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M5 3.5 12 8 5 12.5Z" fill="currentColor"/></svg>',cf='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="4" y="4" width="8" height="8" fill="currentColor"/></svg>';var G0='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>',mk='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 8h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>',ca='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 4.5h10M6.5 4.5V2.8h3v1.7M4.5 4.5l.6 8.7h5.8l.6-8.7M7 7v4M9 7v4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square"/></svg>',jk='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2.5 5.5h10M10 3l2.5 2.5L10 8M13.5 10.5h-10M6 8l-2.5 2.5L6 13" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square" stroke-linejoin="miter"/></svg>',qk='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 14V2.5M4 3h8l-2 3 2 3H4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" stroke-linejoin="miter"/></svg>',Bk='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 14V2.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"/><path d="M4 3h8l-2 3 2 3H4Z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="miter"/></svg>',vk='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 4h4l1.3 1.5H14v7.5H2Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/><path d="M2 6.2h12" fill="none" stroke="currentColor" stroke-width="1.1"/></svg>',li='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M1.5 6.5h4v3h-4zM10.5 2.5h4v3h-4zM10.5 10.5h4v3h-4zM5.5 8H8V4h2.5M8 8v4h2.5" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',ek='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M6 1.5h4v3H6zM1.5 11.5h4v3h-4zM10.5 11.5h4v3h-4zM8 4.5V8H3.5v3.5M8 8h4.5v3.5" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',oh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 9.5 4 3h8l2 6.5V13H2Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/><path d="M2 9.5h3.5l.8 1.7h3.4l.8-1.7H14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/></svg>',ph='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 2.5h9v11h-9Z" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M5.5 5.5h5M5.5 8h5M5.5 10.5h3" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',rh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 2.5h6l2.5 2.5v8.5H4Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/><path d="M10 2.5V5h2.5M6 8h4M6 10.5h4" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',bh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M8 1.8v1.6M8 12.6v1.6M1.8 8h1.6M12.6 8h1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M12.4 3.6l-1.1 1.1M4.7 11.3l-1.1 1.1" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square"/></svg>',$0='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 13l.5-2.7L10.8 3l2.2 2.2-7.3 7.3L3 13ZM9.8 4l2.2 2.2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/></svg>',nh='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 2.2l1.8 3.7 4.1.6-3 2.9.7 4.1L8 11.6l-3.6 1.9.7-4.1-3-2.9 4.1-.6Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="miter"/></svg>',ch='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 2.2l1.8 3.7 4.1.6-3 2.9.7 4.1L8 11.6l-3.6 1.9.7-4.1-3-2.9 4.1-.6Z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="miter"/></svg>',ah='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 13V3M4 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" stroke-linejoin="miter"/></svg>',Wb='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>',ci=3,qx=54,ai=8,xi=8,xh=0.035,fh=0.2,_h=650,ih=document.querySelector("#root"),Qb=yx(),aa=!1,Tp=null,w=null,V=null,Y="",Qo=null,Bx=null,vx=!1,af="",rc=!0,Lb=!1,mo="",kh=5,Pi="bp-sidebar-open",zi="blueprint.canvas.direction";function hh(){try{return localStorage.getItem(zi)==="横"?"横":"竖"}catch{return"竖"}}function Th(o){try{localStorage.setItem(zi,o==="横"?"横":"竖")}catch{}}var _b=hh(),Wi="bp-rail-dismissed",xa=new Set,d0="",N0="",up=null,xf=null,xr=!1,Yn=null,Ir=!1,M0=null,$r=null,ex=!1,I0="",fa="",_a=null,A=new Set,ia=null,ka=null,fi=0,ff=15000,wp=null,X0=0,gp=null,Wp=null,_f=0,mb=[],op=!1,or=0,pr=0,fo=1,l0=new Map,Np=new Map,Go=null,cp=null,rb=!1,Vp=[],Da=null,ha="",Ta=new Map,Vi=0,kr=[],P0="",_i=0,Li=0,Op=[],z0="",Yc=new Map,o0=!1,ga="",Di=null,Lr=[],Oa="",p0=!1,tr=new Map,go=null,fr=!1,r0=!1,jp=null,ii="",m=null,Lp=!1,b0=!1,sp=null,ki="",Ha=1500,Hi=15000,Sr=null,Zc=Ha,Er=null,Qc=Ha,ya=!1,Pr="",bc=null,Eo=null,dn=null,_p=!1,Xr=null,ib=null,Eb=null,Sa="",n0=!1,mc=null,Ho=null,so=null,Nn=null,hi=0,Db,ln,jc,W0,cr,qc,Zn,Qn,$p,kb,Bc,ob,Hb,_r,Vb,vc,hr,V0,Ea,mn,Kp,L0,Cp,ar,Fp,bb,D0,Ep,Wo,jb,Dp,Tr,H0,lr=!1,gh=null,Jp,Gp,dr,zr,gr,hb,Yp,y0,K0,Wr,Mp,an,Sp,ec,Aa,qb,F0,wa,Pn,J0,jn,qn,sa,Ao,qo,ta,jo,c0,Ua,a0,wo,dp,nc="",Bb,Ra,ua,Ab,Y0,zn,xp,Nr,Ar,Ca,Ga,nb,Tb,Ip,cb,Z0,vb,$a,Lo,Q0,qp,Bp,Hp,wb,ap,ip,Bn,vp,lo,wr,Or,pp,x0,Wn,vn,Vn,oa,Ln,da,Na,Bo,en,ab,fp,ir,Xo,ep,Oo,xo,Vo,gb,m0,cc,Zp,yb,eb,Ma,Dn,Ob,Yo,xb,Hn,on,f0,Ia,Kb,Sb,yo,Fb,pn,yn,j0,rn,bn,Kn,vo,kp,Io,hp,Ap,Xa,ac,Jb,nn,Jo,nr,Fn,eo,Do,Fo,Mr,xc,Yb;function _(o,p){let r=document.createElement("div");if(o)r.className=o;if(p!==void 0)r.textContent=p;return r}function C(o,p){let r=document.createElement("span");if(o)r.className=o;if(p!==void 0)r.textContent=p;return r}function $(o,p){let r=document.createElement("button");return r.type="button",r.className=p,r.textContent=o,r}function Rp(o,p,r){let b=$("",r);b.innerHTML=`<span class="bp-ic" aria-hidden="true">${o}</span><span class="bp-btn-label"></span>`;let n=b.querySelector(".bp-btn-label");if(n)n.textContent=p;return b}function Ka(o,p){let r=o.querySelector(".bp-btn-label");if(r)r.textContent=p;else o.textContent=p}function Oh(o,p){let r=o.querySelector(".bp-ic");if(r)r.innerHTML=p}function yi(){if(!$p)return;let o=_b==="横";Ka($p,o?"横排":"竖排"),Oh($p,o?li:ek),$p.title=o?"现在从左往右排，点一下改成从上往下":"现在从上往下排，点一下改成从左往右",$p.setAttribute("aria-label",o?"改成从上往下排":"改成从左往右排"),$p.setAttribute("aria-pressed",o?"true":"false")}function Sh(){if(_b=_b==="横"?"竖":"横",Th(_b),yi(),I0="",w)$o(w);else Fa(hc());v0()}function ao(o,p){let r=document.createElement("label");r.className="bp-field";let b=document.createElement("span");return b.textContent=o,r.append(b,p),r}function Eh(){XT(),Qb.onDirectory((o)=>{Tp=o}),Qb.onReady((o)=>{Kx(o,document.documentElement);let p=o.surface==="page";if(document.documentElement.classList.toggle("bp-surface-panel",!p),o.directory!==void 0)Tp=o.directory;if(aa)return;if(aa=!0,Ah(),Ph(),Tc(),kn(),Rr(),ea(),!p)Qb.setHeight(Zk).catch(()=>{return});oo(),window.setInterval(()=>{oo()},Fk),window.setInterval(()=>{AT()},Jk)})}async function z(o,p,r){let b=await Qb.serviceRequest({method:o,path:p,body:r===void 0?void 0:JSON.stringify(r)}),n=null;if(b.body)try{n=JSON.parse(b.body)}catch{n=null}return{status:b.status,json:n}}function K(o){if(o&&typeof o==="object"){let p=o,r=typeof p.code==="string"?p.code:"",b=typeof p.message==="string"?p.message:"";if(r&&b)return`${r}（${b}）`;if(r)return r;if(b)return b}return String(o)}function H(o,p){if(o&&typeof o.error==="string"&&o.error)return o.detail?`${o.error}：${o.detail}`:o.error;return`HTTP ${p}`}function Ah(){let o=document.createElement("style");o.textContent=oi,document.head.append(o),Db=_("bp-root");let p=_("bp-top bp-float-top");Vb=$("","bp-logo"),Vb.innerHTML='<span class="bp-logo-b">B</span>',Vb.title="展开 / 收起项目侧栏",Vb.setAttribute("aria-label","展开或收起项目侧栏"),vc=Rp(vk,"项目列表","bp-float-btn bp-project-toggle"),vc.title="展开 / 收起项目侧栏";let r=_("bp-actions");qc=Rp(G0,"新建独立节点","bp-btn bp-btn-primary bp-tool"),qc.title="新建独立节点",Fn=Rp(rh,"项目 brief","bp-btn bp-tool"),Fn.title="编辑项目的目标、成果和规则（写入 .blueprint/项目记忆.md，节点开场会自动带上）",Fn.setAttribute("aria-label","项目 brief"),Zn=Rp(nf,"全部启动","bp-btn bp-tool"),Zn.title="启动当前可见的全部节点",Qn=Rp(cf,"全部停止","bp-btn bp-tool"),Qn.title="停止当前可见的全部节点",$p=Rp(li,"横排","bp-btn bp-tool"),yi(),$p.addEventListener("click",Sh),kb=Rp(ca,"回收站 (0)","bp-btn bp-tool"),kb.title="打开回收站",Sb=Rp(ph,"方案 (0)","bp-btn bp-tool"),Sb.title="打开待确认方案（提案节点提出的新建 / 修改 / 删除）",Ob=Rp(oh,"收件箱 (0)","bp-btn bp-tool"),Ob.title="打开收件箱（待处理的权限/表单与节点收件）",Kn=Rp(bh,"设置","bp-btn bp-tool"),Kn.title="默认节点类型、默认模型与 prompt 模板",Kn.setAttribute("aria-label","设置"),ln=C("bp-live"),ln.dataset.live="false",jc=C("bp-dot"),jc.dataset.status="idle",W0=C("bp-live-count","0"),ln.append(jc,C("bp-live-label","LIVE"),W0),r.append(qc,Zn,Qn,$p,Sb,kb,Ob,Fn,Kn,ln),p.append(Vb,vc,r),cr=_("bp-banner"),cr.hidden=!0;let b=_("bp-body");try{if(localStorage.getItem(Pi)==="0")rc=!1}catch{}Db.classList.toggle("bp-sidebar-collapsed",!rc),Bc=_("bp-sidebar");let n=_("bp-sidebar-head");n.append(C("bp-sidebar-title","项目"));let c=So("bp-icon-btn bp-sidebar-close",Wb,"收起项目侧栏","收起项目侧栏");c.addEventListener("click",()=>la(!1)),n.append(c);let a=_("bp-sidebar-section"),x=_("bp-sidebar-section-head");x.append(_("bp-sidebar-section-title","最近"));let i=$("打开已有项目…","bp-sidebar-open-btn");i.title="打开已有项目：输入包含 系统文档\\信息.db 的项目文件夹路径（支持 DSH / 原版 Blueprint 项目）",i.setAttribute("aria-label","打开已有项目"),i.addEventListener("click",Ch),x.append(i),a.append(x),ob=_("bp-sidebar-list"),_r=$("","bp-sidebar-more"),_r.hidden=!0,a.append(ob,_r);let f=_("bp-sidebar-section bp-sidebar-templates-section");f.append(_("bp-sidebar-section-title","模板")),Hb=_("bp-sidebar-list"),f.append(Hb),Bc.append(n,a,f),Sp=document.createElement("aside"),Sp.className="bp-detail",Sp.hidden=!0;let h=_("bp-detail-head"),T=_("bp-detail-titlerow");Aa=C("bp-detail-num","N?"),qb=document.createElement("h2"),qb.className="bp-detail-title",ua=So("bp-icon-btn bp-detail-edit-btn",$0,"编辑节点名称与任务描述","编辑节点"),Y0=So("bp-icon-btn bp-detail-close",Wb,"关闭详情","关闭详情"),T.append(Aa,qb,ua,Y0);let O=_("bp-detail-statusrow");ec=C("bp-dot"),ec.dataset.status="idle",F0=_("bp-detail-status"),j0=_("bp-detail-meta"),O.append(ec,F0,j0),rn=_("bp-detail-desc"),rn.hidden=!0,bn=_("bp-detail-lastnote"),bn.hidden=!0,wa=_("bp-detail-project"),Pn=_("bp-detail-error"),Pn.hidden=!0,J0=_("bp-detail-error-text"),jn=$("重试","bp-btn bp-btn-primary bp-sm"),jn.title="清除失败状态并重新发送节点任务",Pn.append(J0,jn),qn=_("bp-detail-prompt");let S=_("bp-detail-model");sa=_("bp-detail-model-text","当前模型：默认模型");let t=_("bp-detail-model-row");Ao=document.createElement("select"),Ao.className="bp-input bp-model-select",Ao.setAttribute("aria-label","切换节点模型"),qo=document.createElement("select"),qo.className="bp-input bp-variant-select",qo.setAttribute("aria-label","切换思考强度"),t.append(Ao,qo),S.append(sa,t);let R=_("bp-detail-model bp-detail-agent");ta=_("bp-detail-model-text",`当前类型：${Uo}`);let G=_("bp-detail-model-row");jo=document.createElement("select"),jo.className="bp-input bp-model-select",jo.setAttribute("aria-label","切换节点类型（OpenCode agent）"),G.append(jo),R.append(ta,G),c0=_("bp-detail-model bp-detail-parent"),Ua=_("bp-detail-model-text","接在谁后面：无（独立节点）"),a0=_("bp-detail-model-row"),wo=document.createElement("select"),wo.className="bp-input bp-model-select",wo.setAttribute("aria-label","父节点（接在谁后面）"),a0.append(wo),dp=_("bp-detail-edit-error"),dp.hidden=!0,c0.append(Ua,a0,dp),wo.addEventListener("change",()=>{nT()});let d=_("bp-detail-actions");Bb=$("运行","bp-btn bp-btn-primary bp-sm"),Ra=$("停止","bp-btn bp-sm"),Ab=$("删除节点","bp-btn bp-btn-danger bp-sm"),d.append(Bb,Ra,Ab),zn=_("bp-detail-edit"),zn.hidden=!0,xp=document.createElement("input"),xp.type="text",xp.className="bp-input",xp.maxLength=120,xp.autocomplete="off",xp.setAttribute("aria-label","节点名称"),Nr=document.createElement("textarea"),Nr.className="bp-textarea",Nr.rows=3,Nr.setAttribute("aria-label","任务描述"),Ar=_("bp-detail-edit-error"),Ar.hidden=!0;let F=_("bp-detail-actions");Ca=$("保存","bp-btn bp-btn-primary bp-sm"),Ga=$("取消","bp-btn bp-sm"),F.append(Ca,Ga),zn.append(ao("名称",xp),ao("任务描述",Nr),Ar,F),nb=_("bp-delete-confirm"),nb.hidden=!0;let W=document.createElement("label");W.className="bp-check",Tb=document.createElement("input"),Tb.type="checkbox",W.append(Tb,C("","同时删除 OpenCode 会话")),nb.append(W,_("bp-delete-confirm-hint","节点会进入回收站，可在回收站恢复。"));let L=document.createElement("details");L.className="bp-detail-info";let Z=document.createElement("summary");Z.textContent="节点信息（任务描述 / 模型 / 类型 / 父节点）",L.append(Z,qn,S,R,c0),h.append(T,O,rn,bn,wa,d,Pn,zn,nb,L),cb=_("bp-detail-receipts bp-receipts-section"),cb.hidden=!0,Z0=_("bp-inbox-section-title","待它回话 / 待处理"),vb=_("bp-detail-receipts-error"),vb.hidden=!0,$a=_("bp-receipts-list"),cb.append(Z0,vb,$a),Ip=_("bp-pending"),Ip.hidden=!0,ap=_("bp-messages"),Lo=_("bp-liveout"),Lo.hidden=!0;let io=_("bp-liveout-head");Q0=C("bp-liveout-title","实时输出"),io.append(Q0),qp=_("bp-liveout-tools"),qp.hidden=!0,Hp=document.createElement("details"),Hp.className="bp-liveout-reason",Hp.hidden=!0;let Ro=document.createElement("summary");Ro.textContent="思考过程",wb=_("bp-liveout-reason-body"),Hp.append(Ro,wb),Bp=_("bp-liveout-text"),Lo.append(io,qp,Hp,Bp);let ko=_("bp-composer");ip=document.createElement("textarea"),ip.className="bp-textarea",ip.rows=2,ip.placeholder="给这个节点发消息…（Ctrl+Enter 发送）",ip.setAttribute("aria-label","发送给节点的消息"),Bn=Rp(ah,"发送","bp-btn bp-btn-primary bp-send"),Bn.title="发送（Ctrl+Enter）",ko.append(ip,Bn),Sp.append(h,cb,Ip,ap,Lo,ko),vp=_("bp-canvas-wrap"),lo=_("bp-canvas"),wr=_("bp-canvas-inner"),Or=document.createElementNS("http://www.w3.org/2000/svg","svg"),Or.setAttribute("class","bp-edges"),Or.style.display="none",pp=_("bp-nodes"),wr.append(Or,pp),lo.append(wr),hr=_("bp-rail"),hr.hidden=!0;let po=_("bp-rail-head");V0=C("bp-rail-title","待你 0"),Ea=C("bp-rail-title bp-rail-confirm","待确认 0"),po.append(V0,Ea),mn=_("bp-rail-list"),hr.append(po,mn),x0=_("bp-zoom"),Vn=$("+","bp-zoom-btn"),Vn.title="放大",Vn.setAttribute("aria-label","放大画布"),vn=C("bp-zoom-label","100%"),vn.title="双击适应画布",Wn=$("−","bp-zoom-btn"),Wn.title="缩小",Wn.setAttribute("aria-label","缩小画布"),oa=$("适应","bp-zoom-btn bp-zoom-fit"),oa.title="缩放到能看全所有节点（已能看全时重置 100%）",x0.append(Vn,vn,Wn,oa),Ln=_("bp-empty"),Ln.hidden=!0;let No=_("bp-empty-card"),y=$("新建独立节点","bp-btn bp-btn-primary");da=_("bp-empty-title","画布还是空的"),Na=_("bp-empty-sub","新建一个节点，把一句话交给一个 agent，让它开始工作。"),No.append(da,Na,y),Ln.append(No),vp.append(lo,p,hr,x0,Ln),b.append(Bc,Sp,vp),Bo=_("bp-modal-backdrop"),Bo.hidden=!0;let Q=_("bp-modal");Q.setAttribute("role","dialog"),Q.setAttribute("aria-modal","true"),en=_("bp-modal-title","新建节点"),en.id="bp-modal-title",ab=_("bp-modal-parent-hint"),ab.hidden=!0,fp=document.createElement("input"),fp.type="text",fp.className="bp-input",fp.placeholder="例如：调研登录流程",fp.maxLength=120,fp.autocomplete="off",ir=document.createElement("textarea"),ir.className="bp-textarea",ir.rows=4,ir.placeholder="节点启动时会把这个任务描述发给 agent…",Xo=document.createElement("select"),Xo.className="bp-input",Xo.setAttribute("aria-label","项目目录"),Xo.title="节点所属的项目目录（OpenCode 会话将在此目录打开）",nr=document.createElement("textarea"),nr.className="bp-textarea bp-new-brief",nr.rows=2,nr.maxLength=pi,nr.placeholder="可选：项目的目标、要交付的成果和规则。仅当所选目录还没有项目记忆时写入，已有内容不会被覆盖。",nr.setAttribute("aria-label","项目目标 / 规则（brief，可选）"),ep=document.createElement("select"),ep.className="bp-input",Jo=document.createElement("select"),Jo.className="bp-input",Jo.setAttribute("aria-label","prompt 模板"),Oo=document.createElement("select"),Oo.className="bp-input",Oo.setAttribute("aria-label","节点类型（OpenCode agent）"),xo=document.createElement("select"),xo.className="bp-input",xo.setAttribute("aria-label","模型"),Vo=document.createElement("select"),Vo.className="bp-input",Vo.setAttribute("aria-label","思考强度"),Vo.disabled=!0,gb=_("bp-modal-error"),gb.hidden=!0;let u=_("bp-modal-actions");m0=$("取消","bp-btn"),cc=$("创建","bp-btn bp-btn-primary"),u.append(m0,cc),Q.append(en,ab,ao("名称",fp),ao("模板",Jo),ao("任务描述",ir),ao("项目目录",Xo),ao("项目目标 / 规则（brief，可选）",nr),ao("父节点",ep),ao("节点类型",Oo),ao("模型",xo),ao("思考强度",Vo),gb,u),Bo.append(Q),Zp=_("bp-modal-backdrop"),Zp.hidden=!0;let U=_("bp-modal bp-trash-modal");U.setAttribute("role","dialog"),U.setAttribute("aria-modal","true");let uo=_("bp-trash-head");uo.append(_("bp-modal-title","回收站")),Dn=$("×","bp-icon-btn"),Dn.title="关闭回收站",Dn.setAttribute("aria-label","关闭回收站"),uo.append(Dn),yb=_("bp-trash-list");let Up=_("bp-trash-foot"),Co=_("bp-trash-foot-row"),Kr=document.createElement("label");Kr.className="bp-check",eb=document.createElement("input"),eb.type="checkbox",Kr.append(eb,C("","同时删除 OpenCode 会话")),Ma=$("清空回收站","bp-btn bp-btn-danger bp-sm"),Co.append(Kr,Ma),Up.append(Co,_("bp-delete-confirm-hint","「彻底删除」和「清空回收站」会遵循这个勾选项；「恢复」不受影响。")),U.append(uo,yb,Up),Zp.append(U),Yo=_("bp-modal-backdrop"),Yo.hidden=!0;let np=_("bp-modal bp-inbox-modal");np.setAttribute("role","dialog"),np.setAttribute("aria-modal","true");let _o=_("bp-inbox-head");_o.append(_("bp-modal-title","收件箱")),Hn=$("×","bp-icon-btn"),Hn.title="关闭收件箱",Hn.setAttribute("aria-label","关闭收件箱"),_o.append(Hn),on=_("bp-modal-error"),on.hidden=!0,xb=_("bp-inbox-list"),f0=_("bp-receipts-section"),Ia=_("bp-inbox-section-title","节点收件（0）"),Kb=_("bp-receipts-list"),f0.append(Ia,Kb),np.append(_o,on,xb,f0),Yo.append(np),yo=_("bp-modal-backdrop"),yo.hidden=!0;let lp=_("bp-modal bp-proposals-modal");lp.setAttribute("role","dialog"),lp.setAttribute("aria-modal","true");let j=_("bp-inbox-head");j.append(_("bp-modal-title","待确认方案")),yn=$("×","bp-icon-btn"),yn.title="关闭待确认方案",yn.setAttribute("aria-label","关闭待确认方案"),j.append(yn),pn=_("bp-modal-error"),pn.hidden=!0,Fb=_("bp-proposals-list"),lp.append(j,pn,Fb),yo.append(lp),vo=_("bp-modal-backdrop"),vo.hidden=!0;let Pp=_("bp-modal bp-settings-modal");Pp.setAttribute("role","dialog"),Pp.setAttribute("aria-modal","true");let D=_("bp-trash-head");D.append(_("bp-modal-title","设置")),Jb=$("×","bp-icon-btn"),Jb.title="关闭设置",Jb.setAttribute("aria-label","关闭设置"),D.append(Jb),kp=document.createElement("select"),kp.className="bp-input",kp.setAttribute("aria-label","默认节点类型（OpenCode agent）"),Io=document.createElement("select"),Io.className="bp-input bp-model-select",Io.setAttribute("aria-label","默认模型"),hp=document.createElement("select"),hp.className="bp-input bp-variant-select",hp.setAttribute("aria-label","默认思考强度"),hp.disabled=!0;let bo=_("bp-detail-model-row");bo.append(Io,hp);let v=_("bp-settings-templates"),ur=_("bp-trash-head");ur.append(_("bp-modal-title bp-settings-subtitle","Prompt 模板")),Xa=$("+ 添加模板","bp-btn bp-sm"),ur.append(Xa),Ap=_("bp-settings-template-list"),v.append(ur,_("bp-delete-confirm-hint","新建节点时可选用模板，把内容填入「任务描述」后再修改。名称最多 80 字，最多 20 条。"),Ap),nn=_("bp-modal-error"),nn.hidden=!0;let Rb=_("bp-modal-actions");ac=$("保存","bp-btn bp-btn-primary"),Rb.append(ac),Pp.append(D,ao("默认节点类型",kp),ao("默认模型",bo),v,nn,Rb),vo.append(Pp),eo=_("bp-modal-backdrop"),eo.hidden=!0;let Fr=_("bp-modal bp-brief-modal");Fr.setAttribute("role","dialog"),Fr.setAttribute("aria-modal","true");let Jr=_("bp-trash-head");Jr.append(_("bp-modal-title","项目 brief（项目记忆）")),Yb=$("×","bp-icon-btn"),Yb.title="关闭项目 brief",Yb.setAttribute("aria-label","关闭项目 brief"),Jr.append(Yb),Do=document.createElement("select"),Do.className="bp-input",Do.setAttribute("aria-label","选择项目"),Fo=document.createElement("textarea"),Fo.className="bp-textarea bp-brief-textarea",Fo.rows=10,Fo.maxLength=pi,Fo.placeholder=`写这个项目的目标、要交付的成果、必须遵守的规则…
每个节点第一次启动的【开场】会自动带上这份内容。`,Fo.setAttribute("aria-label","项目 brief 内容"),Mr=_("bp-brief-status"),Mr.hidden=!0;let gn=_("bp-modal-actions");xc=$("保存","bp-btn bp-btn-primary"),gn.append(xc),Fr.append(Jr,ao("项目",Do),_("bp-delete-confirm-hint","每个节点第一次启动的【开场】会自动带上这份目标、成果和规则；内容保存在所选目录的 .blueprint/项目记忆.md。"),ao("项目 brief 内容",Fo),Mr,gn),eo.append(Fr),Kp=_("bp-modal-backdrop"),Kp.hidden=!0;let Yr=_("bp-modal bp-project-modal");Yr.setAttribute("role","dialog"),Yr.setAttribute("aria-modal","true");let Zr=_("bp-trash-head");L0=_("bp-modal-title","编辑项目"),D0=So("bp-icon-btn",Wb,"关闭","关闭编辑项目"),Zr.append(L0,D0),Cp=document.createElement("input"),Cp.type="text",Cp.className="bp-input",Cp.maxLength=80,Cp.autocomplete="off",Cp.placeholder="显示名称（留空则用目录名）",ar=document.createElement("textarea"),ar.className="bp-textarea",ar.rows=3,ar.maxLength=200,ar.placeholder="项目简介 / 备注（可选，最多 200 字）",Fp=_("bp-modal-error"),Fp.hidden=!0;let Qr=_("bp-modal-actions");bb=$("保存","bp-btn bp-btn-primary"),Qr.append(bb),Yr.append(Zr,ao("显示名称",Cp),ao("描述",ar),Fp,Qr),Kp.append(Yr),Ep=_("bp-modal-backdrop"),Ep.hidden=!0;let mr=_("bp-modal bp-project-modal");mr.setAttribute("role","dialog"),mr.setAttribute("aria-modal","true");let ub=_("bp-trash-head");ub.append(_("bp-modal-title","打开已有项目")),H0=So("bp-icon-btn",Wb,"关闭","关闭打开项目"),ub.append(H0),Wo=document.createElement("input"),Wo.type="text",Wo.className="bp-input",Wo.maxLength=500,Wo.autocomplete="off",Wo.spellcheck=!1,Wo.placeholder="项目文件夹绝对路径（例如 D:\\…\\projects\\Blueprint Flow V2）",Wo.setAttribute("aria-label","项目文件夹路径"),Dp=_("bp-open-project-candidates"),Dp.hidden=!0,jb=_("bp-modal-error"),jb.hidden=!0;let On=_("bp-modal-actions");Tr=$("打开","bp-btn bp-btn-primary"),On.append(Tr),mr.append(ub,ao("项目文件夹路径",Wo),_("bp-delete-confirm-hint","选择包含 系统文档\\信息.db 的项目根目录（DSH / 原版 Blueprint 项目也可直接打开）。打开只登记项目，不会自动启动会话或改动已有节点数据。"),Dp,jb,On),Ep.append(mr),Jp=_("bp-modal-backdrop"),Jp.hidden=!0;let Cr=_("bp-modal bp-template-modal");Cr.setAttribute("role","dialog"),Cr.setAttribute("aria-modal","true");let Sn=_("bp-trash-head");Sn.append(_("bp-modal-title","新建模板")),hb=So("bp-icon-btn",Wb,"关闭","关闭新建模板"),Sn.append(hb),Gp=document.createElement("input"),Gp.type="text",Gp.className="bp-input",Gp.maxLength=80,Gp.autocomplete="off",Gp.placeholder="模板名称",dr=document.createElement("textarea"),dr.className="bp-textarea",dr.rows=5,dr.placeholder="模板内容：新建节点选中后会原样填入「任务描述」，仍可修改",zr=_("bp-modal-error"),zr.hidden=!0;let jr=_("bp-modal-actions");gr=$("保存","bp-btn bp-btn-primary"),jr.append(gr),Cr.append(Sn,ao("模板名称",Gp),ao("模板内容",dr),zr,jr),Jp.append(Cr),Yp=_("bp-modal-backdrop"),Yp.hidden=!0;let qr=_("bp-modal bp-confirm-modal");qr.setAttribute("role","dialog"),qr.setAttribute("aria-modal","true");let En=_("bp-trash-head");y0=_("bp-modal-title","确认"),an=So("bp-icon-btn",Wb,"关闭","取消"),En.append(y0,an),K0=_("bp-confirm-text"),Wr=_("bp-modal-error"),Wr.hidden=!0;let Cb=_("bp-modal-actions");Mp=$("确认","bp-btn bp-btn-danger"),Cb.append(Mp),qr.append(En,K0,Wr,Cb),Yp.append(qr),Db.append(cr,b,Bo,Zp,Yo,yo,vo,eo,Kp,Ep,Jp,Yp),ih.replaceChildren(Db),wh(y),xn()}function wh(o){qc.addEventListener("click",()=>ra()),o.addEventListener("click",()=>ra()),Vb.addEventListener("click",()=>la(!rc)),vc.addEventListener("click",()=>la(!rc)),_r.addEventListener("click",()=>{Lb=!Lb,mo="",bp()}),Zn.addEventListener("click",()=>void Ui("start-all")),Qn.addEventListener("click",()=>void Ui("stop-all")),D0.addEventListener("click",Mn),bb.addEventListener("click",()=>void _0()),Kp.addEventListener("mousedown",(p)=>{if(p.target===Kp&&!A.has("project-meta"))Mn()}),Cp.addEventListener("keydown",(p)=>{if(p.key==="Enter")p.preventDefault(),_0();else if(p.key==="Escape")p.preventDefault(),Mn()}),ar.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),_0();else if(p.key==="Escape")p.preventDefault(),Mn()}),H0.addEventListener("click",()=>Jc()),Tr.addEventListener("click",()=>void gi()),Ep.addEventListener("mousedown",(p)=>{if(p.target===Ep&&!lr)Jc()}),Wo.addEventListener("keydown",(p)=>{if(p.key==="Enter")p.preventDefault(),gi();else if(p.key==="Escape")p.preventDefault(),Jc()}),hb.addEventListener("click",In),Jp.addEventListener("mousedown",(p)=>{if(p.target===Jp&&!xr)In()}),gr.addEventListener("click",()=>void i0()),Gp.addEventListener("keydown",(p)=>{if(p.key==="Enter")p.preventDefault(),i0();else if(p.key==="Escape")p.preventDefault(),In()}),dr.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),i0();else if(p.key==="Escape")p.preventDefault(),In()}),an.addEventListener("click",k0),Yp.addEventListener("mousedown",(p)=>{if(p.target===Yp&&!Ir)k0()}),Mp.addEventListener("click",()=>void Mh()),Y0.addEventListener("click",()=>fc()),Bb.addEventListener("click",()=>{if(V)Xn(V,"run")}),jn.addEventListener("click",()=>{if(V)Xn(V,"run")}),Ra.addEventListener("click",()=>{if(V)Xn(V,"stop")}),ua.addEventListener("click",RT),Ca.addEventListener("click",()=>void S0()),Ga.addEventListener("click",O0),xp.addEventListener("keydown",(p)=>{if(p.key==="Enter")p.preventDefault(),S0();else if(p.key==="Escape")p.preventDefault(),O0()}),Nr.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),S0();else if(p.key==="Escape")p.preventDefault(),O0()}),Ab.addEventListener("click",UT),Tb.addEventListener("change",()=>tT()),kb.addEventListener("click",CT),Dn.addEventListener("click",E0),Ma.addEventListener("click",()=>void NT()),Zp.addEventListener("mousedown",(p)=>{if(p.target===Zp)E0()}),Ob.addEventListener("click",of),Hn.addEventListener("click",A0),Yo.addEventListener("mousedown",(p)=>{if(p.target===Yo)A0()}),Sb.addEventListener("click",ui),yn.addEventListener("click",s0),yo.addEventListener("mousedown",(p)=>{if(p.target===yo)s0()}),Bn.addEventListener("click",()=>void Ri()),ip.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),Ri()}),pp.addEventListener("click",(p)=>{if(rb){rb=!1,p.stopPropagation();return}let r=p.target;if(!r)return;if(r.closest("[data-proposal-id]")&&!r.closest("[data-node-id]")){ui();return}let c=r.closest("[data-node-id]")?.dataset.nodeId;if(!c)return;let a=r.closest("[data-action]");if(a){let x=a.dataset.action,i=w?.nodes.find((f)=>f.id===c);if(x==="run")Xn(c,"run");else if(x==="stop")Xn(c,"stop");else if(x==="flag")cT(c);else if(x==="delete")t1(c,!1);else if(x==="switch-agent")n1(c,a);else if(x==="versions")TT(c);else if(x==="add-child")ra({parentId:c,directory:i?.directory??null});return}Wa(c)}),pp.addEventListener("keydown",(p)=>{if(p.key!=="Enter"&&p.key!==" ")return;let r=p.target;if(!r||r.closest("[data-action]"))return;let n=r.closest("[data-node-id]")?.dataset.nodeId;if(!n)return;p.preventDefault(),Wa(n)}),lo.addEventListener("click",(p)=>{if(rb){rb=!1;return}if(p.target===lo||p.target===wr||p.target===pp)fc()}),zh(),Wn.addEventListener("click",()=>{let p=lo.getBoundingClientRect();h0(fo-ri,p.width/2,p.height/2)}),Vn.addEventListener("click",()=>{let p=lo.getBoundingClientRect();h0(fo+ri,p.width/2,p.height/2)}),oa.addEventListener("click",()=>v0()),vn.addEventListener("dblclick",()=>v0()),window.addEventListener("resize",()=>u1()),lo.addEventListener("wheel",(p)=>{p.preventDefault();let r=lo.getBoundingClientRect();h0(fo*(p.deltaY>0?0.9:1.1),p.clientX-r.left,p.clientY-r.top)},{passive:!1}),Ao.addEventListener("change",()=>{Bi(""),Ei()}),qo.addEventListener("change",()=>void Ei()),jo.addEventListener("change",()=>void eh()),xo.addEventListener("change",()=>{sb={key:xo.value,variant:""},qi("")}),Vo.addEventListener("change",()=>{sb={key:xo.value,variant:Vo.value}}),Oo.addEventListener("change",()=>{_c=Oo.value}),Jo.addEventListener("change",pf),m0.addEventListener("click",ba),cc.addEventListener("click",()=>void u0()),Bo.addEventListener("mousedown",(p)=>{if(p.target===Bo)ba()}),Kn.addEventListener("click",()=>void L1()),Jb.addEventListener("click",t0),ac.addEventListener("click",()=>void BT()),Xa.addEventListener("click",mT),Io.addEventListener("change",()=>P1()),vo.addEventListener("mousedown",(p)=>{if(p.target===vo)t0()}),Fn.addEventListener("click",()=>void og()),Yb.addEventListener("click",U0),xc.addEventListener("click",()=>void rg()),Do.addEventListener("change",()=>void pg(Do.value)),Fo.addEventListener("input",()=>{bc=Fo.value,yp(null)}),eo.addEventListener("mousedown",(p)=>{if(p.target===eo)U0()}),fp.addEventListener("keydown",(p)=>{if(p.key==="Enter")p.preventDefault(),u0()}),ir.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),u0()}),document.addEventListener("keydown",(p)=>{if(p.key==="Escape"&&!Bo.hidden)p.preventDefault(),ba();else if(p.key==="Escape"&&!Zp.hidden)p.preventDefault(),E0();else if(p.key==="Escape"&&!Yo.hidden)p.preventDefault(),A0();else if(p.key==="Escape"&&!yo.hidden)p.preventDefault(),s0();else if(p.key==="Escape"&&!vo.hidden)p.preventDefault(),t0();else if(p.key==="Escape"&&!eo.hidden)p.preventDefault(),U0();else if(p.key==="Escape"&&!Kp.hidden){if(p.preventDefault(),!A.has("project-meta"))Mn()}else if(p.key==="Escape"&&!Ep.hidden){if(p.preventDefault(),!lr)Jc()}else if(p.key==="Escape"&&!Jp.hidden){if(p.preventDefault(),!xr)In()}else if(p.key==="Escape"&&!Yp.hidden){if(p.preventDefault(),!Ir)k0()}})}function q0(){let o=ia??ka?.text??null,p=ia?"error":ka?.kind??"error";if(!o){cr.hidden=!0,cr.textContent="",delete cr.dataset.kind;return}cr.hidden=!1,cr.textContent=o,cr.dataset.kind=p}function oc(o){if(ia===o)return;ia=o,q0()}function l(o,p="error",r=6000){ka={text:o,kind:p},q0(),window.clearTimeout(fi),fi=window.setTimeout(()=>{ka=null,q0()},r)}async function oo(){if(!aa||ex)return;ex=!0;try{let o;try{o=await z("GET","/state")}catch(p){oc(`服务不可用：${K(p)}`);return}if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.nodes))oc(null),$o({nodes:o.json.nodes,liveCount:typeof o.json.liveCount==="number"?o.json.liveCount:0,...typeof o.json.trashCount==="number"?{trashCount:o.json.trashCount}:{},...typeof o.json.inboxCount==="number"?{inboxCount:o.json.inboxCount}:{},...typeof o.json.receiptCount==="number"?{receiptCount:o.json.receiptCount}:{}});else{let p=o.json??{};if(oc(`读取状态失败：${H(p,o.status)}`),Array.isArray(p.nodes))$o({nodes:p.nodes,liveCount:typeof p.liveCount==="number"?p.liveCount:0,...typeof(o.json??{}).trashCount==="number"?{trashCount:o.json.trashCount}:{},...typeof(o.json??{}).inboxCount==="number"?{inboxCount:o.json.inboxCount}:{},...typeof(o.json??{}).receiptCount==="number"?{receiptCount:o.json.receiptCount}:{}})}if(V){await Za(V);let p=w?.nodes.find((r)=>r.id===V);if(p&&(p.pendingCount??0)>0)await k1(V);else gT();await N1()}hn(),Ba(),Rr(!0)}finally{ex=!1}}function $o(o){if(w=o,W0.textContent=String(o.liveCount),ln.dataset.live=o.liveCount>0?"true":"false",jc.dataset.status=o.liveCount>0?"running":"idle",typeof o.trashCount==="number")_f=o.trashCount,U1();if(typeof o.inboxCount==="number")Vi=o.inboxCount;if(typeof o.receiptCount==="number")Li=o.receiptCount;Qa(),bp();let p=hc();if(Ho&&!p.some((b)=>b.id===Ho.nodeId))Vr();if(so&&!p.some((b)=>b.id===so.nodeId))La(!0);if(V&&!o.nodes.some((b)=>b.id===V))fc();else if(V&&!p.some((b)=>b.id===V))fc();let r=p.length>0;if(Ln.hidden=r,pp.hidden=!r,Or.style.display=r?"":"none",Y)da.textContent="该项目暂无节点",Na.textContent="当前项目过滤后没有节点；切换到「全部项目」查看全部，或把新节点建到该项目。";else da.textContent="画布还是空的",Na.textContent="新建一个节点，把一句话交给一个 agent，让它开始工作。";Fa(p),rp(),B(),Tn()}function hc(){let o=w?.nodes??[];if(!Y)return o;return o.filter((p)=>(p.directory??Xp)===Y)}function la(o){if(rc=o,Db)Db.classList.toggle("bp-sidebar-collapsed",!o);try{localStorage.setItem(Pi,o?"1":"0")}catch{}mo="",bp()}function kf(o){return(o.displayName||o.name||Ur(o.directory)).trim()}function sh(o){let p=(o.description??"").trim();if(p)return p;return o.directory}function th(){let o=Array.isArray(Qo)?[...Qo]:[];if(Tp&&!o.some((p)=>p.directory===Tp))o.push({directory:Tp,name:Ur(Tp),displayName:Ur(Tp),description:"",starred:!1,nodeCount:0});return o}function Ti(o){if(Y=o,af="",mo="",ma(),w)$o(w);else bp();if(hn(),o)z("PATCH","/projects",{directory:o,touch:!0}).then(()=>Rr(!0)).catch(()=>{return});if(typeof window.matchMedia==="function"&&window.matchMedia("(max-width: 760px)").matches)la(!1)}function Uh(o){let p=String(o??"").split(/\r?\n/).map((r)=>r.trim()).find(Boolean)??"";return p.length>48?`${p.slice(0,48)}…`:p||"（空模板）"}function bp(){if(!ob||!Bc)return;let o=th();if(Y&&!o.some((h)=>h.directory===Y))Y="";let p=Eo?.templates??[],r=(w?.nodes??[]).length,b=JSON.stringify([o,Tp,Y,Lb,p,r]);if(b===mo)return;mo=b,ob.replaceChildren();let n=_("bp-sidebar-item bp-sidebar-all"+(Y===""?" is-active":"")),c=$("","bp-sidebar-item-main");c.append(C("bp-sidebar-item-name","全部项目"));let a=(w?.nodes??[]).length;c.append(C("bp-sidebar-item-sub",`${a} 个节点`)),c.addEventListener("click",()=>Ti("")),n.append(c);let x=kh,i=Lb?o:o.slice(0,x);if(o.length>0)ob.append(n);else ob.append(n);for(let h of i){let T=kf(h),O=_("bp-sidebar-item"+(Y===h.directory?" is-active":""));O.title=h.directory;let S=$("","bp-sidebar-item-main"),t=C("bp-sidebar-item-name",T),R=C("bp-sidebar-item-sub",`${sh(h)}${h.nodeCount>0?` · ${h.nodeCount}`:""}`);S.append(t,R),S.addEventListener("click",()=>Ti(h.directory));let G=_("bp-sidebar-item-ops"),d=So("bp-side-op",$0,`编辑项目「${T}」`,`编辑项目 ${T}`);d.addEventListener("click",(Z)=>{Z.stopPropagation(),Rh(h)});let F=h.starred===!0,W=So("bp-side-op bp-side-star"+(F?" is-on":""),F?ch:nh,F?`取消星标「${T}」`:`给「${T}」加星标`,F?"取消星标":"设为星标");W.setAttribute("aria-pressed",F?"true":"false"),W.addEventListener("click",(Z)=>{Z.stopPropagation(),uh(h)});let L=So("bp-side-op bp-side-op-danger",ca,`删除项目「${T}」`,`删除项目 ${T}`);L.addEventListener("click",(Z)=>{Z.stopPropagation(),$h(h)}),G.append(d,W,L),O.append(S,G),ob.append(O)}if(o.length>x)_r.hidden=!1,_r.textContent=Lb?"收起":`还有 ${o.length-x} 个`,_r.title=Lb?"收起项目列表":`展开其余 ${o.length-x} 个项目`;else _r.hidden=!0,_r.textContent="";Hb.replaceChildren();let f=$("","bp-template-card bp-template-add");if(f.innerHTML='<span class="bp-template-add-plus">＋</span><span>新建模板</span>',f.title="新建一个 prompt 模板（保存在设置里）",f.addEventListener("click",dh),Hb.append(f),p.length===0)Hb.append(_("bp-sidebar-empty","还没有模板"));else p.forEach((h,T)=>{let O=_("bp-template-card"),S=$("","bp-template-card-main");S.append(C("bp-template-card-name",h.name),C("bp-template-card-sub",Uh(h.prompt))),S.title=`${h.name}
— 点击用这个模板新建独立节点`,S.addEventListener("click",()=>{ra({directory:Y||null,templateIndex:T})});let t=_("bp-sidebar-item-ops"),R=So("bp-side-op",$0,`编辑模板「${h.name}」（打开设置）`,`编辑模板 ${h.name}`);R.addEventListener("click",(d)=>{d.stopPropagation(),L1()});let G=So("bp-side-op bp-side-op-danger",ca,`删除模板「${h.name}」`,`删除模板 ${h.name}`);G.addEventListener("click",(d)=>{d.stopPropagation(),Nh(T,h.name)}),t.append(R,G),O.append(S,t),Hb.append(O)})}function Rh(o){N0=o.directory,up=null,L0.textContent=`编辑项目 · ${o.name}`,Cp.value=o.displayName&&o.displayName!==o.name?o.displayName:o.displayName||o.name,ar.value=o.description??"",Fp.hidden=!0,Fp.textContent="",Kp.hidden=!1,window.setTimeout(()=>Cp.focus(),0)}function Mn(){if(A.has("project-meta"))return;Kp.hidden=!0,up=null,Fp.hidden=!0}async function _0(){if(A.has("project-meta")||!N0)return;let o=Cp.value.trim(),p=ar.value.trim();if(o.length>80)up="显示名称不能超过 80 字";else if(p.length>200)up="描述不能超过 200 字";else up=null;if(up){Fp.textContent=up,Fp.hidden=!1;return}let r=N0;A.add("project-meta"),bb.disabled=!0,bb.textContent="保存中…";try{let b=await z("PATCH","/projects",{directory:r,displayName:o||null,description:p||null});if(b.status>=200&&b.status<300){A.delete("project-meta"),Kp.hidden=!0,await Rr(!0),mo="",bp(),l("项目信息已保存","ok",3000);return}up=`保存失败：${H(b.json??{},b.status)}`}catch(b){up=`保存失败：${K(b)}`}finally{A.delete("project-meta"),bb.disabled=!1,bb.textContent="保存"}Fp.textContent=up??"",Fp.hidden=!up}async function uh(o){let p=o.starred!==!0;try{let r=await z("PATCH","/projects",{directory:o.directory,starred:p});if(r.status>=200&&r.status<300)await Rr(!0),mo="",bp();else l(`星标失败：${H(r.json??{},r.status)}`,"error")}catch(r){l(`星标失败：${K(r)}`,"error")}}function pb(o){if(gh=o,!jb)return;jb.textContent=o??"",jb.hidden=!o}function Ch(){lr=!1,pb(null),Wo.value="",Dp.hidden=!0,Dp.replaceChildren(),Tr.disabled=!1,Tr.textContent="打开",Ep.hidden=!1,window.setTimeout(()=>Wo.focus(),0),Gh()}function Jc(){if(lr)return;Ep.hidden=!0,pb(null)}async function Gh(){try{let o=await z("GET","/projects/dsh");if(!Ep||Ep.hidden)return;let p=o.status>=200&&o.status<300&&Array.isArray(o.json?.candidates)?o.json.candidates:[];if(Dp.replaceChildren(),p.length===0){Dp.hidden=!0;return}Dp.hidden=!1,Dp.append(_("bp-delete-confirm-hint","在 DSH 项目存储里找到的项目（点击填入路径）："));for(let r of p){let b=typeof r.directory==="string"?r.directory:"";if(!b)continue;let n=typeof r.name==="string"&&r.name?r.name:Ur(b),c=$(`${n} — ${b}`,"bp-open-project-candidate");c.title=r.registered===!0?`已登记的项目：${b}`:`填入路径：${b}`,c.addEventListener("click",()=>{Wo.value=b,Wo.focus()}),Dp.append(c)}}catch{}}async function gi(){if(lr)return;let o=Wo.value.trim();if(!o){pb("请输入项目文件夹路径");return}lr=!0,Tr.disabled=!0,Tr.textContent="打开中…",pb(null);try{let p=await z("POST","/projects/open",{directory:o});if(p.status>=200&&p.status<300&&p.json?.ok===!0&&p.json?.project){let r=p.json.project;if(await Rr(!0),Y=Array.isArray(Qo)&&Qo.some((n)=>n.directory===r.directory)?r.directory:"",af="",mo="",ma(),hn(),lr=!1,Ep.hidden=!0,pb(null),w)$o(w);else bp();oo(),l(`已打开项目「${kf(r)}」`,"ok",3000);return}pb(`打开失败：${H(p.json??{},p.status)}`)}catch(p){pb(`打开失败：${K(p)}`)}finally{lr=!1,Tr.disabled=!1,Tr.textContent="打开"}}function $h(o){let p=kf(o),r=o.directory;Ki({title:"删除项目",text:`删除项目「${p}」会把项目下 ${o.nodeCount} 个节点移入回收站，并同时删除该项目的 OpenCode 会话（节点会话与项目父会话）；不删除磁盘文件。回收站里的节点可恢复，但恢复后需要重新开始会话（会新建项目父会话与节点会话）。`,confirmLabel:"删除项目与会话",danger:!0,action:async()=>{let b=await z("DELETE","/projects",{directory:r});if(!(b.status>=200&&b.status<300))throw Error(H(b.json??{},b.status));if(Y===r)Y="",ma(),hn();await Rr(!0),mo="",bp(),oo(),l(`已移除 ${b.json?.removed??0} 个节点到回收站`,"ok",4000)}})}function dh(){xf=null,xr=!1,Gp.value="",dr.value="",zr.hidden=!0,zr.textContent="",gr.disabled=!1,gr.textContent="保存",hb.disabled=!1,Jp.hidden=!1,window.setTimeout(()=>Gp.focus(),0)}function In(){if(xr)return;Jp.hidden=!0,xf=null}async function i0(){if(xr)return;let o=Gp.value.trim(),p=dr.value.trim(),r=(b)=>{xf=b,zr.textContent=b,zr.hidden=!1};if(!o)return r("模板名称不能为空");if(o.length>80)return r("模板名称不能超过 80 字");if(!p)return r("模板内容不能为空");xr=!0,gr.disabled=!0,hb.disabled=!0,zr.hidden=!0;try{if(!Eo)await ea(!0);let b=Eo?.templates??[];if(b.length>=kc)return xr=!1,gr.disabled=!1,hb.disabled=!1,r(`模板最多 ${kc} 条`);let n=[...b.map((a)=>({...a})),{name:o,prompt:p}],c=await z("PATCH","/settings",{templates:n});if(c.status>=200&&c.status<300&&c.json?.settings&&typeof c.json.settings==="object"){Eo=va(c.json.settings),xr=!1,Jp.hidden=!0,mo="",bp(),l("模板已保存","ok",3000);return}r(`保存失败：${H(c.json??{},c.status)}`)}catch(b){r(`保存失败：${K(b)}`)}finally{xr=!1,gr.disabled=!1,gr.textContent="保存",hb.disabled=!1}}function Nh(o,p){Ki({title:"删除模板",text:`确定删除模板「${p}」吗？删除后新建节点时将不再能选择这个模板。`,confirmLabel:"删除模板",danger:!0,action:async()=>{let b=(Eo?.templates??[]).filter((c,a)=>a!==o).map((c)=>({...c})),n=await z("PATCH","/settings",{templates:b});if(!(n.status>=200&&n.status<300&&n.json?.settings&&typeof n.json.settings==="object"))throw Error(H(n.json??{},n.status));Eo=va(n.json.settings),mo="",bp(),l(`模板「${p}」已删除`,"ok",3000)}})}function Ki(o){Yn=o.action,Ir=!1,M0=null,y0.textContent=o.title,K0.textContent=o.text,Mp.textContent=o.confirmLabel??"确认",Mp.className=o.danger===!1?"bp-btn bp-btn-primary":"bp-btn bp-btn-danger",Mp.disabled=!1,an.disabled=!1,Wr.hidden=!0,Wr.textContent="",Yp.hidden=!1}function k0(){if(Ir)return;Yn=null,Yp.hidden=!0}async function Mh(){if(Ir||!Yn)return;let o=Yn;Ir=!0,Mp.disabled=!0,an.disabled=!0,Wr.hidden=!0;let p=Mp.textContent??"确认";Mp.textContent="处理中…";try{await o(),Ir=!1,Yn=null,Yp.hidden=!0}catch(r){M0=r instanceof Error?r.message:String(r),Wr.textContent=M0,Wr.hidden=!1}finally{Ir=!1,Mp.disabled=!1,an.disabled=!1,Mp.textContent=p}}function Ur(o){let p=o.replace(/[\\/]+$/,"");if(!p)return o;let r=Math.max(p.lastIndexOf("\\"),p.lastIndexOf("/"));return(r>=0?p.slice(r+1):p)||p}function Ih(o,p){let r=new Map,b=[];for(let T of o){let O=T.parentId&&T.parentId!==T.id?p.get(T.parentId):void 0;if(O){let S=r.get(O.id);if(S)S.push(T);else r.set(O.id,[T])}else b.push(T)}let n=new Map,c=new Map,a=new Map,x=0,i=0,f=0,h=(T,O)=>{let S=c.get(T.id);if(S==="visiting"||S==="done")return;c.set(T.id,"visiting");let t=[];for(let d of r.get(T.id)??[]){if(d.id===T.id)continue;let F=c.get(d.id);if(F==="visiting")continue;if(F==="done"){let L=a.get(d.id);if(L!==void 0)t.push(L);continue}h(d,O+1);let W=a.get(d.id);if(W!==void 0)t.push(W)}let R=t.length===0?to+x++*na:(t[0]+t[t.length-1])/2,G=to+O*rf;n.set(T.id,{x:G,y:R,depth:O}),a.set(T.id,R),i=Math.max(i,G+Qp),f=Math.max(f,R+mp),c.set(T.id,"done")};for(let T of b)h(T,0);for(let T of o)h(T,0);return{placed:n,width:i?i+to:0,height:f?f+to:0}}function hf(o){let p=new Map(o.map((f)=>[f.id,f])),r=[...o].sort((f,h)=>f.createdAt-h.createdAt);if(_b==="横")return Ih(r,p);let b=new Map,n=(f,h)=>{let T=b.get(f.id);if(T!==void 0)return T;let O=0;if(f.parentId&&p.has(f.parentId)&&!h.has(f.id))h.add(f.id),O=1+n(p.get(f.parentId),h);return b.set(f.id,O),O},c=new Map,a=new Map,x=0,i=0;for(let f of r){let h=n(f,new Set),T=c.get(h)??0;c.set(h,T+1);let O=to+T*rf,S=to+h*na;a.set(f.id,{x:O,y:S,depth:h}),x=Math.max(x,O+Qp),i=Math.max(i,S+mp)}return{placed:a,width:x?x+to:0,height:i?i+to:0}}function Fi(o,p){let r=l0.get(o.id);if(r)return r;let b=o.position;if(b&&Number.isFinite(b.x)&&Number.isFinite(b.y))return{x:b.x,y:b.y};let n=p.get(o.id);return n?{x:n.x,y:n.y}:{x:to,y:to}}function Tf(o){let p=/^[Nn]?(\d+)$/.exec(String(o??"").trim());if(!p)return null;let r=Number(p[1]);return Number.isInteger(r)&&r>0?r:null}function Xh(o){let p=[],r=new Map;for(let b of Lr){if(Y&&(b.directory??Xp)!==Y)continue;let n=(b.items??[]).filter((h)=>h.kind==="new");if(n.length===0)continue;let c=new Map(n.map((h)=>[h.key,h])),a=new Map,x=o.find((h)=>h.id===b.proposerNodeId),i=x?`${x.numberLabel??`N${x.number??0}`}「${x.title}」`:"提案节点",f=(h,T)=>{let O=a.get(h.key);if(O)return O;let S=null,t=i,R=(W)=>{let L=W?Np.get(W.id):void 0;return L?{x:L.x,y:L.y}:null};if(h.after){let W=(b.items??[]).find((L)=>L.key===h.after);if(W&&W.kind==="new"&&c.has(W.key)){if(t=`方案项 ${W.key}${W.name?`「${W.name}」`:""}`,!T.has(h.key)){T.add(h.key);let L=f(c.get(W.key),T);S={x:L.x,y:L.y}}}else if(W){let L=W.nodeId?o.find((Z)=>Z.id===W.nodeId):void 0;if(S=R(L),L)t=`${L.numberLabel??`N${L.number??0}`}「${L.title}」`}else{let L=Tf(h.after),Z=L!==null?o.find((io)=>io.number===L):o.find((io)=>io.id===h.after);if(S=R(Z),Z)t=`${Z.numberLabel??`N${Z.number??0}`}「${Z.title}」`}}if(!S){if(S=R(x),S)t=i}if(!S)S={x:to,y:to};let G=`${Math.round(S.x)},${Math.round(S.y)}`,d=r.get(G)??0;r.set(G,d+1);let F=_b==="横"?{x:S.x+rf,y:S.y+d*na,parentLabel:t}:{x:S.x+d*(Qp+24),y:S.y+na,parentLabel:t};return a.set(h.key,F),F};for(let h of n){let T=f(h,new Set);p.push({proposal:b,item:h,x:T.x,y:T.y,parentLabel:T.parentLabel})}}return p}function lh(o){let{proposal:p,item:r}=o,b=_("bp-node bp-proposal-ghost");b.dataset.proposalId=p.id,b.style.left=`${o.x}px`,b.style.top=`${o.y}px`,b.title=`方案 ${p.label??`F${p.number}`} 待确认：点击查看或编辑`;let n=_("bp-node-head"),a=`${r.numberLabel??(r.nodeNumber!==void 0?`N${r.nodeNumber}`:"")} ${r.name??r.key}`.trim(),x=C("bp-node-title",a);x.title=a;let i=C("bp-proposal-badge","方案待确认");n.append(x,i);let f=_("bp-node-status");f.append(C("bp-proposal-label",p.label??`F${p.number}`),C("bp-agent-badge",`[${r.type??Uo}]`));let h=_("bp-node-prompt",(r.description??"").trim()||"（无描述）"),T=_("bp-proposal-parent",`接在 ${o.parentLabel}`);return b.append(n,f,h,T),b}function Fa(o){if(Go)return;let p=(Array.isArray(Qo)?Qo.length:0)>1,{placed:r}=hf(o);Np=new Map(o.map((f)=>[f.id,Fi(f,r)]));let b=Xh(o),n=JSON.stringify([p,Array.isArray(m)?m.map((f)=>[f.id,f.name]):null,o.map((f)=>{let h=Np.get(f.id)??{x:to,y:to};return[f.id,f.numberLabel??null,f.title,f.prompt,f.parentId,f.status,f.pendingCount??0,f.waitingReason??null,f.agent??Uo,f.error??null,f.directory??null,f.description??"",f.lastNote??"",f.receiptCount??0,f.receiptKind??null,f.flag??0,f.hasRun===!0,gf(f),Ja(f),Array.isArray(f.versions)?f.versions.map((T)=>[T.number,T.current===!0,T.title??"",T.lastActiveAt??"",T.running===!0]):null,Math.round(h.x),Math.round(h.y)]}),b.map((f)=>[f.proposal.id,f.proposal.label??`F${f.proposal.number}`,f.item.key,f.item.numberLabel??null,f.item.name??"",f.item.type??"",f.item.description??"",f.parentLabel,Math.round(f.x),Math.round(f.y)])]);if(n===I0)return;I0=n;let c=0,a=0;for(let f of[...Np.values(),...b])c=Math.max(c,f.x+Qp),a=Math.max(a,f.y+mp);let x=Math.max(c+to,1),i=Math.max(a+to,1);wr.style.width=`${x}px`,wr.style.height=`${i}px`,Or.setAttribute("width",String(x)),Or.setAttribute("height",String(i)),Or.setAttribute("viewBox",`0 0 ${x} ${i}`),B0(o,Np),pp.replaceChildren();for(let f of o){let h=Np.get(f.id);if(!h)continue;pp.append(yh(f,h.x,h.y,p))}for(let f of b)pp.append(lh(f));aT()}function B0(o,p){let b=new Map(o.map((a)=>[a.id,a])),n=[],c=_b==="横";for(let a of o){if(!a.parentId)continue;let x=p.get(a.parentId),i=p.get(a.id);if(!x||!i)continue;let f;if(c){let O=x.x+Qp,S=x.y+mp/2,t=i.x,R=i.y+mp/2,G=Math.max(40,Math.abs(t-O)),d=O+G*0.5,F=t-G*0.5;f=`M ${O} ${S} C ${d} ${S} ${F} ${R} ${t} ${R}`}else{let O=x.x+Qp/2,S=x.y+mp,t=i.x+Qp/2,R=i.y,G=S+(R-S)/2;f=`M ${O} ${S} V ${G} H ${t} V ${R}`}let h=document.createElementNS("http://www.w3.org/2000/svg","path");h.setAttribute("d",f);let T=a.status==="running"||b.get(a.parentId)?.status==="running";h.setAttribute("class",T?"bp-edge bp-edge-live":"bp-edge"),n.push(h)}Or.replaceChildren(...n)}function xn(){wr.style.transform=`translate(${or}px, ${pr}px) scale(${fo})`;let o=Qk*fo;lo.style.backgroundSize=`${o}px ${o}px`,lo.style.backgroundPosition=`${or}px ${pr}px`,vn.textContent=`${Math.round(fo*100)}%`}function h0(o,p,r){let b=Math.min(Ii,Math.max(bf,o));if(Math.abs(b-fo)<0.0001)return;let n=(p-or)/fo,c=(r-pr)/fo;fo=b,or=p-n*fo,pr=r-c*fo,xn(),Pa()}function v0(){let o=hc();if(o.length===0){or=0,pr=0,fo=1,xn(),Pa();return}let{placed:p}=hf(o),r=1/0,b=1/0,n=-1/0,c=-1/0;for(let T of o){let O=Fi(T,p);r=Math.min(r,O.x),b=Math.min(b,O.y),n=Math.max(n,O.x+Qp),c=Math.max(c,O.y+mp)}let a=n-r,x=c-b,i=lo.getBoundingClientRect(),f=Math.max(i.width-to*2,50),h=Math.max(i.height-to*2,50);if(a<=f&&x<=h)fo=1;else fo=Math.min(1,Math.max(bf,Math.min(f/a,h/x)));or=(i.width-a*fo)/2-r*fo,pr=(i.height-x*fo)/2-b*fo,xn(),Pa()}async function Pa(){try{await Qb.storage.set(Xi,{x:Math.round(or),y:Math.round(pr),zoom:Math.round(fo*1000)/1000})}catch{}}async function Ph(){try{let o=await Qb.storage.get(Xi);if(!o||typeof o!=="object")return;let p=typeof o.x==="number"&&Number.isFinite(o.x)?o.x:0,r=typeof o.y==="number"&&Number.isFinite(o.y)?o.y:0,b=typeof o.zoom==="number"&&Number.isFinite(o.zoom)?o.zoom:1;or=p,pr=r,fo=Math.min(Ii,Math.max(bf,b)),xn()}catch{}}function Ji(){vp.classList.add("bp-interacting")}function Oi(){vp.classList.remove("bp-interacting"),lo.classList.remove("bp-panning")}function zh(){lo.addEventListener("pointerdown",(p)=>{if(p.button!==0)return;rb=!1;let r=p.target;if(!r)return;let b=r.closest("[data-node-id]");if(b){if(r.closest(".bp-node-drag")&&b.dataset.nodeId)p.preventDefault(),Wh(b,b.dataset.nodeId,p);return}if(r===lo||r===wr||r===pp)cp={pointerId:p.pointerId,startClientX:p.clientX,startClientY:p.clientY,originViewX:or,originViewY:pr,moved:!1},lo.classList.add("bp-panning"),Ji()}),window.addEventListener("pointermove",(p)=>{if(Go){let r=(p.clientX-Go.startClientX)/fo,b=(p.clientY-Go.startClientY)/fo;if(!Go.moved&&Math.hypot(r,b)<bi)return;Go.moved=!0;let n=Math.round(Go.originX+r),c=Math.round(Go.originY+b),a={x:n,y:c};if(l0.set(Go.id,a),Np.set(Go.id,a),Go.card.style.left=`${n}px`,Go.card.style.top=`${c}px`,w)B0(w.nodes,Np);return}if(cp){let r=p.clientX-cp.startClientX,b=p.clientY-cp.startClientY;if(!cp.moved&&Math.hypot(r,b)<bi)return;cp.moved=!0,or=cp.originViewX+r,pr=cp.originViewY+b,xn()}});let o=(p)=>{if(Go&&Go.pointerId===p.pointerId){let r=Go;if(Go=null,r.card.classList.remove("bp-dragging"),Oi(),r.moved){rb=!0;let b=l0.get(r.id);if(b&&w)B0(w.nodes,Np),Vh(r.id,b)}return}if(cp&&cp.pointerId===p.pointerId){let r=cp;if(cp=null,Oi(),r.moved)rb=!0,Pa()}};window.addEventListener("pointerup",o),window.addEventListener("pointercancel",o)}function Wh(o,p,r){let b=Np.get(p);if(!b)return;Go={id:p,card:o,pointerId:r.pointerId,startClientX:r.clientX,startClientY:r.clientY,originX:b.x,originY:b.y,moved:!1},o.classList.add("bp-dragging"),Ji()}async function Vh(o,p){try{let r=await z("PATCH",`/nodes/${encodeURIComponent(o)}`,{position:p});if(r.status<200||r.status>=300)l(`节点位置保存失败：${H(r.json,r.status)}（画布上保留新位置）`)}catch(r){l(`节点位置保存失败：${K(r)}（画布上保留新位置）`)}}function za(o){return o.flag===1||o.flag===2?o.flag:0}function Lh(o){return((Array.isArray(m)?m.find((b)=>b.id===o):null)?.name||o||Uo).trim().toUpperCase()}function fb(o){if(o.numberLabel)return o.numberLabel;return typeof o.number==="number"&&o.number>0?`N${o.number}`:""}function gf(o){if(typeof o.versionCount==="number"&&Number.isFinite(o.versionCount)&&o.versionCount>=0)return Math.floor(o.versionCount);if(Array.isArray(o.versions))return o.versions.length;return o.hasRun===!0||o.sessionId?1:1}function Ja(o){if(typeof o.currentVersion==="number"&&Number.isFinite(o.currentVersion)&&o.currentVersion>=0)return Math.floor(o.currentVersion);let p=Array.isArray(o.versions)?o.versions.find((r)=>r&&r.current===!0):null;if(p&&typeof p.number==="number")return p.number;return gf(o)||1}function Dh(o){let p=gf(o),r=Ja(o);return p>1||p>0&&r>p}function Hh(o){if(o.status==="running")return{state:"run",word:"执行中",glyph:""};if(o.status==="waiting")return{state:"ask",word:"待批准",glyph:"!",title:o.waitingReason?`等待：${o.waitingReason}`:"等待批准或表单答复"};if(o.status==="error")return{state:"ask",word:"失败",glyph:"!",title:o.error??void 0};if(o.status==="idle"){if(o.hasRun!==!0)return{state:"idle",word:"等待指令",glyph:"−"};if(o.receiptKind==="answer")return{state:"ask",word:"待回答",glyph:"?"};if(o.receiptKind==="confirm")return{state:"ask",word:"待确认",glyph:"!",confirm:!0};return{state:"done",word:"完成",glyph:"✓"}}return{state:"idle",word:"空闲",glyph:"−"}}function So(o,p,r,b){let n=$("",o);return n.innerHTML=p,n.title=r,n.setAttribute("aria-label",b),n}function yh(o,p,r,b){let n=o.agent||Uo,c=Hh(o),a=za(o),x=o.status==="running",i=o.status==="waiting",f=Ja(o),h=fb(o),T=_("bp-node");if(T.dataset.nodeId=o.id,T.dataset.status=o.status,T.dataset.tone=c.state,T.dataset.flag=String(a),T.style.left=`${p}px`,T.style.top=`${r}px`,T.tabIndex=0,o.id===V)T.classList.add("bp-selected");let O=["nbrick",`o-${c.state}`,"ncompact","ntree","ndock"];if(c.state==="ask"&&!c.confirm)O.push("live");if(c.confirm)O.push("is-confirm");if(a>0)O.push("is-marked");if(a===2)O.push("is-marked-red");if(o.id===V)O.push("sel");let S=_(O.join(" ")),t=_("bhead"),R=document.createElement("i");R.className="num";let G=C("node-role-kind",Lh(n));G.title=`节点类型：${Sf(n)}`;let d=C("node-role-number",h);d.title=h,R.append(G,d);let F=C("node-tools");F.setAttribute("role","group"),F.setAttribute("aria-label","节点管理");let W=So("node-switch",jk,"换类型","切换节点类型");W.dataset.action="switch-agent";let L=So("node-delete",ca,"删除节点","删除节点");L.dataset.action="delete",F.append(W,L);let Z=C("bname",o.title);Z.title=o.title;let io=C("node-actions");io.setAttribute("role","group"),io.setAttribute("aria-label","节点操作");let Ro=a===0?"标为黄色":a===1?"标为红色":"取消标记",ko=So("node-mark"+(a>0?" is-on":""),a>0?Bk:qk,Ro,"标记节点");if(ko.dataset.action="flag",ko.setAttribute("aria-pressed",a>0?"true":"false"),io.append(ko),Dh(o)){let D=$(`v${f}`,"node-versions");D.dataset.action="versions",D.title="版本",D.setAttribute("aria-label","切换节点版本"),io.append(D)}let po=So("node-toggle",x?cf:nf,x?"停止节点":i?C0:o.status==="error"&&o.error?o.error:"启动节点",x?"停止节点":"启动节点");po.dataset.action=x?"stop":"run",io.append(po),t.append(R,F,Z,io);let No=_(`band s-${c.state}`),y=_("cell rail node-status-mark");if(y.title=c.title||c.word,c.state==="run")y.innerHTML='<i class="ld ld-wave"><b></b><b></b><b></b></i>';else{let D=document.createElement("i");D.textContent=c.glyph,y.append(D)}let Q=_("cell txt"),u=(o.description??"").trim(),U=(o.lastNote??"").trim()||u||o.prompt.replace(/\s+/g," ").trim()||"（无任务描述）",uo=_("r1 r1-two");uo.title=U;let Up=C("r1-gap");Up.setAttribute("aria-hidden","true");let Co=C("node-tree-status",c.word);if(o.receiptKind==="answer"||o.receiptKind==="confirm")Co.classList.add("is-clickable"),Co.setAttribute("role","button"),Co.tabIndex=0,Co.title=`${c.title?c.title+"；":""}点击去收件箱处理`,Co.addEventListener("click",(D)=>{D.stopPropagation(),of()}),Co.addEventListener("keydown",(D)=>{if(D.key==="Enter"||D.key===" ")D.preventDefault(),D.stopPropagation(),of()});else if(c.title)Co.title=c.title;uo.append(Up,Co,document.createTextNode(U)),Q.append(uo),No.append(y,Q),S.append(t,No);let np=$("","bp-node-drag");np.title="按住拖动节点",np.setAttribute("aria-label","拖动节点");for(let D=0;D<6;D+=1)np.append(C("bp-node-drag-dot"));let _o=_("bp-card-side"),lp=So("bp-card-side-btn",G0,"在它后面新建子节点","在它后面新建子节点");lp.dataset.action="add-child";let j=So("bp-card-side-btn",mk,"删除节点（移入回收站）","删除节点");j.dataset.action="delete",_o.append(lp,j);let Pp=So("bp-card-bottom-add",G0,"在它后面新建子节点","在它后面新建子节点");return Pp.dataset.action="add-child",T.append(np,S,_o,Pp),T}function Kh(o){if(o.status==="waiting"){let p=o.pendingCount??0,r=o.waitingReason?` · ${o.waitingReason}`:"";return`${ni.waiting}${p>0?` (${p})`:""}${r}`}return ni[o.status]??o.status}function B(){let o=new Map((w?.nodes??[]).map((T)=>[T.id,T]));for(let T of pp.querySelectorAll(".bp-node")){let O=T.dataset.nodeId??"",S=o.get(O);if(!S)continue;let t=S.status==="running",R=S.status==="waiting",G=T.querySelector(".bp-card-play, .node-toggle");if(G)G.innerHTML=t?cf:nf,G.dataset.action=t?"stop":"run",G.disabled=t?A.has(`stop:${O}`):A.has(`run:${O}`),G.title=t?"停止节点":R?C0:S.status==="error"&&S.error?S.error:"启动节点",G.setAttribute("aria-label",t?"停止节点":"启动节点");let d=T.querySelector(".node-mark");if(d){let W=za(S);d.disabled=A.has(`flag:${O}`),d.classList.toggle("is-on",W>0),d.dataset.flag=String(W),d.setAttribute("aria-pressed",W>0?"true":"false")}let F=T.querySelector(".node-switch");if(F)F.disabled=A.has(`agent:${O}`);for(let W of T.querySelectorAll('.node-delete, .bp-card-side-btn[data-action="delete"]'))W.disabled=A.has(`del:${O}`)}let p=V?o.get(V):void 0,r=p?.status==="running",b=p?.status==="waiting",n=p?gp===p.id:!1,c=p?A.has(`edit:${p.id}`):!1;Bb.textContent=p?.status==="error"?"重试":"运行",Bb.disabled=!p||r||A.has(`run:${V}`),Bb.title=b?C0:p?.status==="error"?"清除失败状态并重新发送节点任务":"",jn.disabled=!p||A.has(`run:${V??""}`),Ra.disabled=!p||!r||A.has(`stop:${V}`),ua.disabled=!p||n||c,Ab.disabled=!p||A.has(`del:${V}`),Ca.disabled=!n||c,Ga.disabled=c,Bn.disabled=!p||A.has("say");let a=p?A.has(`model:${p.id}`):!1,x=Array.isArray(go)&&go.length>0,i=Dr(yr(Ao.value));Ao.disabled=!p||a||!x,qo.disabled=!p||a||!i||i.variants.length===0;let f=p?A.has(`agent:${p.id}`):!1;jo.disabled=!p||f||!Array.isArray(m)||m.length===0;let h=A.has("start-all")||A.has("stop-all");if(Zn.disabled=h,Qn.disabled=h,$p)$p.disabled=h}function Yi(){for(let o of pp.querySelectorAll(".bp-node")){let p=o.dataset.nodeId===V;o.classList.toggle("bp-selected",p);let r=o.querySelector(".nbrick");if(r)r.classList.toggle("sel",p)}}function Wa(o){if(V===o)return;if(tb(),Rf(),V=o,fa="",_a=null,ip.value="",sf(),Uf(),nc="",ga="",Di=null,dp.hidden=!0,dp.textContent="",Sp.hidden=!1,ap.replaceChildren(_("bp-msg-empty","加载消息中…")),Yi(),rp(),B(),!fr||jp!==null)Tc(!0);if(!Lp||sp!==null)kn(!0);Za(o),N1()}function fc(){if(V===null&&Sp.hidden)return;tb(),Rf(),V=null,fa="",_a=null,ip.value="",sf(),Uf(),Sp.hidden=!0,ap.replaceChildren(),Yi(),B()}function rp(){let o=w?.nodes.find((h)=>h.id===V);if(!o){if(!V)Sp.hidden=!0;return}Sp.hidden=!1,ec.dataset.status=o.status;let p=o.numberLabel??(typeof o.number==="number"?`N${o.number}`:"");Aa.textContent=p||"N?",Aa.hidden=!p,qb.textContent=o.title,qb.title=p?`${p} ${o.title}`:o.title,F0.textContent=Kh(o);let r=Sf(o.agent||Uo);j0.textContent=[p?`编号 ${p}`:"",`类型 ${r}`].filter(Boolean).join(" · ");let b=(o.description??"").trim();rn.hidden=!b,rn.textContent=b?`简介：${b}`:"",rn.title=b;let n=(o.lastNote??"").trim();bn.hidden=!n,bn.textContent=n?`近况：${n}`:"",bn.title=n;let c=o.directory??null;wa.textContent=c?`项目：${c}`:"项目：默认目录（未记录）",wa.title=c??"该节点创建时未记录目录（旧数据），按默认目录处理";let a=o.status==="error";if(Pn.hidden=!a,a)J0.textContent=o.error||"节点执行失败";let x=o.prompt.trim();qn.textContent=x||"（无任务描述）",qn.classList.toggle("bp-placeholder",!x);let i=gp===o.id;if(!i&&gp!==null)Rf();if(qb.hidden=i,qn.hidden=i,zn.hidden=!i,i)Jn();if(wp&&wp.nodeId!==o.id)tb();let f=w1(o.id);if(Ab.textContent=f?"再点一次确认删除":"删除节点",nb.hidden=!f,wp!==null&&!f)tb();if(Qh(o),vh(o),bT(o),d1(o),E1(o)){if(Eb!==o.id)Uf()}else{let h=mc==="running"||mc==="waiting";if(ib||Eb===o.id){if(A1(),h)Za(o.id)}}mc=o.status,B()}function fn(o){return JSON.stringify([o.providerID,o.id])}function Dr(o){if(!o||!Array.isArray(go))return null;return go.find((p)=>p.providerID===o.providerID&&p.id===o.id)??null}function Of(o){return`${o.providerID} / ${o.name||o.id}`}function Zi(o){if(!o)return"默认模型";let p=Dr(o),r=p?p.name||p.id:o.id;return o.variant?`${r} · ${o.variant}`:r}function yr(o){if(!o)return null;try{let p=JSON.parse(o);if(Array.isArray(p)&&typeof p[0]==="string"&&typeof p[1]==="string")return{providerID:p[0],id:p[1]}}catch{}return null}function Fh(){if(Sr!==null)window.clearTimeout(Sr),Sr=null;Zc=Ha}function T0(){if(Sr!==null)return;let o=Zc;Sr=window.setTimeout(()=>{if(Sr=null,fr)return;Tc(!0)},o),Zc=Math.min(Hi,Zc*2)}async function Tc(o=!1){if(r0)return;if(fr&&!o)return;if(Sr!==null)window.clearTimeout(Sr),Sr=null;r0=!0;try{let p=await z("GET","/models");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.models)){let r=p.json.models;if(go=r,jp=null,r.length>0)fr=!0,Fh();else fr=!1,T0()}else go=null,fr=!1,jp=H(p.json??{},p.status),T0()}catch(p){go=null,fr=!1,jp=K(p),T0()}finally{if(r0=!1,!Bo.hidden)ji();if(!Sp.hidden)rp();if(!vo.hidden)W1()}}async function Rr(o=!1){if(vx)return;if(!o&&Qo!==null)return;vx=!0;try{let p=await z("GET","/projects");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.projects))Qo=p.json.projects,Bx=null;else Bx=H(p.json??{},p.status)}catch(p){Bx=K(p)}finally{if(vx=!1,bp(),!Bo.hidden)mi(!0)}}function Jh(){let o=[];if(Array.isArray(Qo)){for(let r of Qo)if(!o.includes(r.directory))o.push(r.directory)}let p=Tp||Xp;if(!o.includes(p))o.push(p);return o}function Qi(o){if(Y&&o.includes(Y))return Y;let p=Tp||Xp;if(o.includes(p))return p;return o[0]??p}function mi(o=!1){if(!Xo)return;let p=Xo.value,r=Jh();Xo.replaceChildren();for(let n of r){let c=document.createElement("option");c.value=n,c.textContent=`${Ur(n)} — ${n}`,c.title=n,Xo.append(c)}let b=o&&p&&r.includes(p)?p:Qi(r);if(Xo.value=b,Xo.value!==b)Xo.value=r[0]??""}var sb={key:"",variant:""};function ji(){if(!xo)return;let o=sb.key;xo.replaceChildren();let p=document.createElement("option");p.value="";let r=Eo?.defaultModel??null;if(Array.isArray(go)){p.textContent=r?`默认（${Zi(r)}）`:"默认（跟随 OpenCode）",p.title=r?"使用设置里的默认模型":"不指定模型，由 OpenCode 决定",xo.disabled=!1,xo.append(p);for(let b of go){let n=document.createElement("option");n.value=fn(b),n.textContent=Of(b),n.title=`${b.providerID}/${b.id}`,xo.append(n)}if(xo.value=o,xo.value!==o)xo.value=""}else if(jp!==null)p.textContent="模型列表加载失败（将使用默认模型）",xo.disabled=!0,xo.append(p),xo.value="";else p.textContent="加载模型列表中…",xo.disabled=!0,xo.append(p),xo.value="";qi(sb.variant)}function qi(o=""){if(!Vo)return;let p=yr(xo.value),r=Dr(p),b=r&&Array.isArray(r.variants)?r.variants:[];Vo.replaceChildren();let n=document.createElement("option");n.value="",n.textContent="默认",Vo.append(n);for(let c of b){let a=document.createElement("option");a.value=c.id,a.textContent=c.id,Vo.append(a)}if(o&&!b.some((c)=>c.id===o)){let c=document.createElement("option");c.value=o,c.textContent=o,Vo.append(c)}Vo.value=o,Vo.disabled=!p||!r||b.length===0}function Si(){let o=Eo?.defaultModel??null;sb={key:o?fn(o):"",variant:o?.variant??""},ji()}function Yh(){let o=yr(xo.value);if(!o)return null;let p=Vo.value||void 0;return p?{...o,variant:p}:o}function Zh(o){return JSON.stringify([o.id,o.model??null,Array.isArray(go)?go.map((p)=>[p.providerID,p.id,p.name,p.variants.map((r)=>r.id).join("|")]):null,jp])}function Bi(o){let p=Dr(yr(Ao.value)),r=p&&Array.isArray(p.variants)?p.variants:[];qo.replaceChildren();let b=document.createElement("option");b.value="",b.textContent="默认",qo.append(b);for(let n of r){let c=document.createElement("option");c.value=n.id,c.textContent=n.id,qo.append(c)}if(o&&!r.some((n)=>n.id===o)){let n=document.createElement("option");n.value=o,n.textContent=o,qo.append(n)}qo.value=o}function Qh(o){let p=o.model??null;if(sa.textContent=`当前模型：${Zi(p)}`,sa.title=p?`${p.providerID}/${p.id}${p.variant?" · "+p.variant:""}`:"跟随 OpenCode 默认模型",A.has(`model:${o.id}`))return;let r=Zh(o),b=p?fn(p):"",n=p?.variant??"";if(r!==ii){ii=r,Ao.replaceChildren();let i=document.createElement("option");if(i.value="",i.textContent=Array.isArray(go)?"默认模型":jp!==null?"模型列表加载失败":"默认模型（加载中…）",Ao.append(i),Array.isArray(go))for(let f of go){let h=document.createElement("option");h.value=fn(f),h.textContent=Of(f),h.title=`${f.providerID}/${f.id}`,Ao.append(h)}if(p&&!Dr(p)){let f=document.createElement("option");f.value=b,f.textContent=`${p.providerID} / ${p.id}`,Ao.append(f)}if(Ao.value=b,Ao.value!==b)Ao.value="";Bi(n)}let c=A.has(`model:${o.id}`),a=Dr(yr(Ao.value)),x=a&&Array.isArray(a.variants)?a.variants:[];Ao.disabled=!Array.isArray(go)||go.length===0||c,qo.disabled=c||!a||x.length===0}function mh(){let o=yr(Ao.value);if(!o)return null;let p=qo.value||void 0;return p?{...o,variant:p}:o}async function Ei(){let o=V;if(!o)return;let p=`model:${o}`;if(A.has(p))return;if(!Array.isArray(go)){l("模型列表尚未加载，无法切换模型","error"),rp();return}let r=mh();A.add(p),B();try{let b=await z("POST",`/nodes/${encodeURIComponent(o)}/model`,{model:r});if(b.status>=200&&b.status<300){let n=b.json?.node;if(n&&n.id===o&&w){let c=w.nodes.map((a)=>a.id===o?{...a,model:n.model??null}:a);$o({nodes:c,liveCount:w.liveCount})}oo()}else l(`切换模型失败：${H(b.json??{},b.status)}`,"error")}catch(b){l(`切换模型失败：${K(b)}`,"error")}finally{A.delete(p),rp(),B()}}function Sf(o){let p=Array.isArray(m)?m.find((r)=>r.id===o):null;if(p&&p.name&&p.name!==o)return`${p.name} (${o})`;return o}function gc(o){return o.name&&o.name!==o.id?`${o.name} (${o.id})`:o.id}function jh(){if(Er!==null)window.clearTimeout(Er),Er=null;Qc=Ha}function g0(){if(Er!==null)return;let o=Qc;Er=window.setTimeout(()=>{if(Er=null,Lp)return;kn(!0)},o),Qc=Math.min(Hi,Qc*2)}async function kn(o=!1){if(b0)return;if(Lp&&!o)return;if(Er!==null)window.clearTimeout(Er),Er=null;b0=!0;try{let p=await z("GET","/agents");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.agents)){let r=p.json.agents;if(m=r,sp=null,r.length>0)Lp=!0,jh();else Lp=!1,g0()}else m=null,Lp=!1,sp=H(p.json??{},p.status),g0()}catch(p){m=null,Lp=!1,sp=K(p),g0()}finally{if(b0=!1,!Bo.hidden)vi();if(!Sp.hidden)rp();if(!vo.hidden)W1()}}function Ef(){return Eo?.defaultAgent?.trim()||Uo}var _c=null;function vi(){if(!Oo)return;Oo.replaceChildren();let o=Ef(),p=document.createElement("option");if(p.value="",p.textContent=`默认（${o}）`,p.title="使用设置里的默认节点类型",Oo.append(p),Array.isArray(m)&&m.length>0){Oo.disabled=!1;for(let b of m){let n=document.createElement("option");n.value=b.id,n.textContent=gc(b),n.title=`节点类型（OpenCode agent）：${b.id}`,Oo.append(n)}let r=_c===null?o:_c;if(Oo.value=r,Oo.value!==r)Oo.value=""}else if(sp!==null)p.textContent=`节点类型列表加载失败（将使用默认 ${o}）`,Oo.disabled=!0,Oo.value="";else p.textContent="加载节点类型中…",Oo.disabled=!0,Oo.value=""}function Ai(){_c=null,vi()}function qh(){return Oo.value||""}function Bh(o){return JSON.stringify([o.id,o.agent??Uo,Array.isArray(m)?m.map((p)=>[p.id,p.name]):null,sp])}function vh(o){let p=o.agent||Uo;if(ta.textContent=`当前类型：${Sf(p)}`,ta.title=`节点类型（OpenCode agent）：${p}`,A.has(`agent:${o.id}`))return;let r=Bh(o);if(r!==ki){if(ki=r,jo.replaceChildren(),Array.isArray(m))for(let n of m){let c=document.createElement("option");c.value=n.id,c.textContent=gc(n),c.title=`节点类型（OpenCode agent）：${n.id}`,jo.append(c)}if(!Array.isArray(m)||!m.some((n)=>n.id===p)){let n=document.createElement("option");n.value=p,n.textContent=sp!==null&&!Array.isArray(m)?`${p}（类型列表加载失败）`:p,jo.append(n)}}if(jo.value!==p)jo.value=p;let b=A.has(`agent:${o.id}`);jo.disabled=b||!Array.isArray(m)||m.length===0}async function eh(){let o=V;if(!o)return;let p=`agent:${o}`;if(A.has(p))return;if(!Array.isArray(m)){l("节点类型列表尚未加载，无法切换","error"),rp();return}let r=jo.value;A.add(p),B();try{let b=await z("POST",`/nodes/${encodeURIComponent(o)}/agent`,{agent:r});if(b.status>=200&&b.status<300){let n=b.json?.node;if(n&&n.id===o&&w){let c=w.nodes.map((a)=>a.id===o?{...a,agent:n.agent??r}:a);$o({nodes:c,liveCount:w.liveCount})}oo()}else l(`切换节点类型失败：${H(b.json??{},b.status)}`,"error")}catch(b){l(`切换节点类型失败：${K(b)}`,"error")}finally{A.delete(p),rp(),B()}}function oT(o,p){let r=new Set([o]),b=!0;while(b){b=!1;for(let n of p){let c=n.parentId??null;if(c&&r.has(c)&&!r.has(n.id))r.add(n.id),b=!0}}return r}function pT(o){let p=w?.nodes??[],r=oT(o.id,p);return p.filter((b)=>!r.has(b.id)).slice().sort((b,n)=>{let c=typeof b.number==="number"?b.number:Number.MAX_SAFE_INTEGER,a=typeof n.number==="number"?n.number:Number.MAX_SAFE_INTEGER;return c-a||b.createdAt-n.createdAt})}function rT(o,p){return JSON.stringify([o.id,o.parentId??null,p.map((r)=>[r.id,fb(r),r.title,r.directory??null])])}function bT(o){if(!wo)return;let p=o.parentId??"",r=p?w?.nodes.find((a)=>a.id===p)??null:null;Ua.textContent=r?`接在谁后面：${fb(r)}「${r.title}」`:"接在谁后面：无（独立节点）",Ua.title=r?`${fb(r)}「${r.title}」`:"独立根节点";let b=A.has(`parent:${o.id}`);if(wo.disabled=b,b)return;let n=pT(o),c=rT(o,n);if(c!==nc){nc=c,wo.replaceChildren();let a=document.createElement("option");a.value="",a.textContent="无（独立节点）",wo.append(a);for(let x of n){let i=document.createElement("option");i.value=x.id;let f=fb(x);i.textContent=f?`${f}「${x.title}」`:`「${x.title}」`,i.title=`${f?f+" ":""}${x.title}${x.directory?` — ${x.directory}`:""}`,wo.append(i)}if(p&&!n.some((x)=>x.id===p)){let x=document.createElement("option");x.value=p,x.textContent=r?`${fb(r)}「${r.title}」`:p,wo.append(x)}if(wo.value=p,wo.value!==p)wo.value=""}}async function nT(){let o=V;if(!o)return;let p=`parent:${o}`;if(A.has(p))return;let r=w?.nodes.find((n)=>n.id===o);if(!r)return;let b=wo.value||null;if((r.parentId??null)===b)return;A.add(p),dp.hidden=!0,dp.textContent="",wo.disabled=!0,B();try{let n=await z("PATCH",`/nodes/${encodeURIComponent(o)}`,{parentId:b});if(n.status>=200&&n.status<300){let c=n.json?.node;if(c&&c.id===o&&w){let a=w.nodes.map((x)=>x.id===o?{...x,parentId:c.parentId??null}:x);nc="",$o({...w,nodes:a,liveCount:w.liveCount})}oo()}else dp.textContent=`修改父节点失败：${H(n.json??{},n.status)}`,dp.hidden=!1,wo.value=r.parentId??""}catch(n){dp.textContent=`修改父节点失败：${K(n)}`,dp.hidden=!1,wo.value=r.parentId??""}finally{A.delete(p),nc="",rp(),B()}}function ei(o){for(let p of pp.querySelectorAll("[data-node-id]"))if(p.dataset.nodeId===o)return p;return null}async function cT(o){let p=`flag:${o}`;if(A.has(p))return;let r=w?.nodes.find((c)=>c.id===o);if(!r)return;let b=za(r),n=(b+1)%3;if(A.add(p),w){let c=w.nodes.map((a)=>a.id===o?{...a,flag:n}:a);$o({...w,nodes:c})}B();try{let c=await z("PATCH",`/nodes/${encodeURIComponent(o)}`,{flag:n});if(c.status>=200&&c.status<300){let a=c.json?.node;if(a&&w){let x=w.nodes.map((i)=>i.id===o?{...i,flag:za(a)}:i);$o({...w,nodes:x})}oo()}else if(l(`标记失败：${H(c.json??{},c.status)}`,"error"),w){let a=w.nodes.map((x)=>x.id===o?{...x,flag:b}:x);$o({...w,nodes:a})}}catch(c){if(l(`标记失败：${K(c)}`,"error"),w){let a=w.nodes.map((x)=>x.id===o?{...x,flag:b}:x);$o({...w,nodes:a})}}finally{A.delete(p),B()}}function o1(){if(!Ho)return null;return ei(Ho.nodeId)?.querySelector('[data-action="switch-agent"]')??null}function p1(o,p){let r=vp.getBoundingClientRect(),b=p.getBoundingClientRect();o.style.visibility="hidden";let n=o.getBoundingClientRect(),c=b.left-r.left;c=Math.max(4,Math.min(c,Math.max(4,r.width-n.width-4)));let a=b.top-r.top-n.height-4;if(a<4)a=b.bottom-r.top+4;o.style.left=`${c}px`,o.style.top=`${a}px`,o.style.visibility=""}function aT(){if(!Ho)return;let o=o1();if(!o){Vr();return}p1(Ho.el,o)}function r1(o){if(!Ho)return;let p=o.target;if(p&&(Ho.el.contains(p)||o1()?.contains(p)))return;Vr()}function b1(o){if(o.key!=="Escape")return;o.preventDefault(),Vr()}function Vr(){if(!Ho)return;Ho.el.remove(),document.removeEventListener("pointerdown",r1,!0),document.removeEventListener("keydown",b1,!0),Ho=null}function n1(o,p){let r=Ho?.nodeId===o;if(Vr(),r)return;let b=w?.nodes.find((a)=>a.id===o);if(!b)return;let n=_("bp-agent-menu");n.setAttribute("role","menu");let c=b.agent||Uo;if(!Array.isArray(m)||m.length===0){if(n.append(_("bp-agent-menu-empty",sp?"类型列表加载失败":"加载类型列表中…")),!Lp||sp!==null)kn(!0).then(()=>{if(Ho&&Ho.nodeId===o){let a=ei(o)?.querySelector('[data-action="switch-agent"]')??null;if(Vr(),a)n1(o,a)}})}else for(let a of m){let x=$("","bp-agent-menu-item");if(x.setAttribute("role","menuitem"),x.dataset.agent=a.id,x.textContent=gc(a),a.id===c)x.classList.add("bp-active");x.disabled=A.has(`agent:${o}`),x.addEventListener("click",(i)=>{i.stopPropagation(),Vr(),xT(o,a.id)}),n.append(x)}vp.append(n),Ho={nodeId:o,el:n},p1(n,p),document.addEventListener("pointerdown",r1,!0),document.addEventListener("keydown",b1,!0)}async function xT(o,p){let r=`agent:${o}`;if(A.has(r))return;let b=w?.nodes.find((n)=>n.id===o);if(!b)return;if((b.agent||Uo)===p)return;A.add(r),B();try{let n=await z("POST",`/nodes/${encodeURIComponent(o)}/agent`,{agent:p});if(n.status>=200&&n.status<300){let c=n.json?.node;if(c&&c.id===o&&w){let a=w.nodes.map((x)=>x.id===o?{...x,agent:c.agent??p}:x);$o({...w,nodes:a})}oo()}else l(`切换节点类型失败：${H(n.json??{},n.status)}`,"error")}catch(n){l(`切换节点类型失败：${K(n)}`,"error")}finally{if(A.delete(r),V===o)rp();B()}}function fT(o){if(!o)return;if(window.clearTimeout(hi),Nn)Nn.remove();let p=_("bp-soft-note",o);Nn=p,vp.append(p),hi=window.setTimeout(()=>{if(Nn===p)Nn=null;p.remove()},4300)}function c1(o){if(o===void 0||o===null||o==="")return"";let p=typeof o==="number"?new Date(o):new Date(String(o));if(Number.isNaN(p.getTime()))return"";let r=(n)=>String(n).padStart(2,"0");return`${p.getFullYear()===new Date().getFullYear()?"":`${p.getFullYear()}-`}${r(p.getMonth()+1)}-${r(p.getDate())} ${r(p.getHours())}:${r(p.getMinutes())}`}function _T(o,p=Date.now()){if(o===void 0||o===null||o==="")return"";let r=typeof o==="number"?o:new Date(String(o)).getTime();if(!r||Number.isNaN(r))return"";let b=Math.round((p-r)/60000);if(b<2)return"刚才";if(b<60)return`${b} 分钟前`;if(b<1440)return`${Math.round(b/60)} 小时前`;return c1(r)}function a1(o){if(!o||typeof o!=="object")return null;let p=o,r=Number(p.number);if(!Number.isFinite(r)||r<=0)return null;return{number:Math.floor(r),sessionId:typeof p.sessionId==="string"?p.sessionId:null,createdAt:p.createdAt,lastActiveAt:p.lastActiveAt,title:typeof p.title==="string"?p.title:void 0,current:p.current===!0,running:p.running===!0||p.inBackground===!0}}function x1(o){let r=[...Array.isArray(o.versions)?o.versions.map(a1).filter((b)=>b!==null):[]].sort((b,n)=>b.number-n.number);if(r.length===0)return[{number:1,sessionId:o.sessionId,createdAt:o.createdAt,title:o.title,current:!0}];if(!r.some((b)=>b.current)){let b=Ja(o),n=r.find((c)=>c.number===b);if(n)n.current=!0;else{let c=b>r.length?b:r.length+1;r.push({number:c,title:o.title,current:!0,fresh:!0})}}return r}function pa(o,p,r){let b=o.map(a1).filter((n)=>n!==null).sort((n,c)=>n.number-c.number);if(b.length===0)return r?x1(r):[];if(!b.some((n)=>n.current)){let n=typeof p==="number"&&p>0?Math.floor(p):b.length,c=b.find((a)=>a.number===n);if(c)c.current=!0;else{let a=n>b.length?n:b.length+1;b.push({number:a,title:r?.title,current:!0,fresh:!0})}}return b}function iT(o,p,r){let b=o-p,n=Math.min(Math.abs(b),ci+1);if(b===0)return{top:0,height:r,scale:1,opacity:1,z:20,at:"mid"};let c=qx-ai,a=1-n*xh,x=Math.abs(b)>ci?0:1-(n-1)*fh;if(b<0)return{top:-xi-ai-n*c,height:qx,scale:a,opacity:x,z:20-n,at:"up"};return{top:r+xi+(n-1)*c,height:qx,scale:a,opacity:x,z:20-n,at:"down"}}function cn(o){if(!o.msg){if(o.msgEl)o.msgEl.remove(),o.msgEl=null;return}if(!o.msgEl)o.msgEl=document.createElement("p"),o.msgEl.className="bp-vs-msg",o.msgEl.setAttribute("role","alert"),o.stack.append(o.msgEl);o.msgEl.textContent=o.msg,o.msgEl.style.top=`${Math.max(84,mp)+8}px`}function Af(o){let p=Math.max(84,mp),r=Math.max(0,Math.min(o.versions.length-1,o.focus));o.focus=r,o.cardEls.forEach(({el:a,card:x,index:i})=>{let f=o.opened&&!o.closing?iT(i,r,p):{top:0,height:p,scale:1,opacity:i===r?1:0,z:i===r?20:10,at:i===r?"mid":"up"},h=i-r;a.dataset.at=f.at,a.style.top=`${f.top}px`,a.style.height=`${f.height}px`,a.style.transform=`scale(${f.scale})`,a.style.opacity=String(f.opacity),a.style.zIndex=String(f.z),a.style.transitionDelay=o.opened&&!o.closing?"0s":`${Math.min(Math.abs(h),3)*0.03}s`,a.style.pointerEvents=f.opacity?"auto":"none";let T=i===r,O=o.metaEls.get(i);if(O){if(O.hidden=!T,T){let S=x.fresh?"":x.lastActiveAt?`最后动 ${_T(x.lastActiveAt)}`:"",t=x.current?"图上现在用的就是这一版":x.fresh?"":"停在这里一会儿就切到这一版";O.textContent=[S,t].filter(Boolean).join(" · ")}}});let b=o.rail.querySelectorAll("button");if(b[0])b[0].disabled=r<=0;if(b[1])b[1].disabled=r>=o.versions.length-1;let n=o.rail.querySelector("b");if(n)n.textContent=`${r+1} / ${o.versions.length}`;o.rail.querySelectorAll(".bp-vs-dots > i").forEach((a,x)=>{if(x===r)a.setAttribute("data-on","");else a.removeAttribute("data-on")}),cn(o)}function kT(o){o.rail.replaceChildren();let p=$("↑","");p.type="button",p.title="上一张",p.setAttribute("aria-label","上一张"),p.addEventListener("click",(a)=>{a.stopPropagation(),ic(o,-1)});let r=document.createElement("b"),b=$("↓","");b.type="button",b.title="下一张",b.setAttribute("aria-label","下一张"),b.addEventListener("click",(a)=>{a.stopPropagation(),ic(o,1)});let n=C("bp-vs-dots");n.setAttribute("aria-hidden","true"),o.versions.forEach((a,x)=>{let i=document.createElement("i");if(x===o.focus)i.setAttribute("data-on","");i.addEventListener("click",(f)=>{f.stopPropagation(),wf(o,x)}),n.append(i)});let c=document.createElement("small");c.append(C("","滚轮或 ↑↓ 翻"),C("","Esc 收起")),o.rail.append(p,r,b,n,c)}function Ya(o){for(let p of o.cardEls)p.el.remove();o.cardEls=[],o.metaEls.clear(),o.versions.forEach((p,r)=>{let b=_("bp-vs-card"+(p.current?" is-current":"")+(p.fresh?" is-fresh":""));if(b.setAttribute("role","button"),b.setAttribute("aria-label",`第 ${p.number} 版`),p.current)b.setAttribute("aria-current","true");let n=_("bp-vs-head"),c=document.createElement("i");c.textContent=`v${p.number}`;let a=C("",p.fresh?"当前会话尚未开始":c1(p.createdAt??p.lastActiveAt));if(a.title=a.textContent??"",n.append(c,a),p.current){let f=document.createElement("em");f.textContent="正在用",n.append(f)}else if(p.running){let f=document.createElement("em");f.className="is-run",f.textContent="在后台跑",n.append(f)}let x=document.createElement("b");x.className="bp-vs-title",x.textContent=p.fresh?o.nodeTitle||`第 ${p.number} 版`:p.title||`第 ${p.number} 版的对话`,x.title=x.textContent;let i=document.createElement("p");i.className="bp-vs-meta",i.hidden=!0,b.append(n,x,i),b.addEventListener("click",(f)=>{if(f.stopPropagation(),o.focus!==r)wf(o,r);else if(p.fresh)e0(o)}),o.cardEls.push({el:b,card:p,index:r}),o.metaEls.set(r,i),o.stack.insertBefore(b,o.rail)}),kT(o),Af(o)}function Va(o){if(window.clearTimeout(o.switchTimer),!o.opened||o.closing)return;let p=o.versions[o.focus];if(!p||p.fresh)return;if(p.current||o.used===p.number)return;o.switchTimer=window.setTimeout(()=>{if(so!==o||o.closing)return;f1(o,p)},_h)}function wf(o,p){let r=Math.max(0,Math.min(o.versions.length-1,p));if(r===o.focus){let n=o.versions[o.focus];if(n&&n.fresh)e0(o);else Va(o);return}o.focus=r,Af(o);let b=o.versions[o.focus];if(b&&b.fresh)e0(o);else Va(o)}function ic(o,p){wf(o,o.focus+p)}function f1(o,p){let r=o.switchChain.catch(()=>{return}).then(async()=>{if(so!==o)return;if(o.used===p.number)return;o.msg="",cn(o);try{let b=await z("POST",`/nodes/${encodeURIComponent(o.nodeId)}/versions/switch`,{number:p.number});if(so!==o)return;if(b.status>=200&&b.status<300){o.used=p.number,o.versions=o.versions.map((c)=>({...c,current:c.number===p.number,fresh:c.number===p.number?!1:c.fresh}));let n=o.versions.findIndex((c)=>c.number===p.number);if(n>=0)o.focus=n;if(w){let c=w.nodes.map((a)=>a.id===o.nodeId?{...a,currentVersion:p.number,sessionId:p.sessionId??a.sessionId,versions:o.versions.map((x)=>({...x}))}:a);$o({...w,nodes:c})}fT(`${o.nodeTitle} 换成了第 ${p.number} 版`),Ya(o),oo()}else o.msg=`切换版本失败：${H(b.json??{},b.status)}`,cn(o)}catch(b){o.msg=`切换版本失败：${K(b)}`,cn(o)}});return o.switchChain=r.catch(()=>{return}),r}async function e0(o){if(o.creating||o.closing)return;let p=o.versions[o.focus];if(!p||!p.fresh)return;o.creating=!0,window.clearTimeout(o.switchTimer);try{let r=await z("POST",`/nodes/${encodeURIComponent(o.nodeId)}/versions`,{});if(so!==o)return;if(r.status>=200&&r.status<300){let b=w?.nodes.find((x)=>x.id===o.nodeId),n=r.json??{},c=null,a;if(Array.isArray(n.versions))a=typeof n.currentVersion==="number"?n.currentVersion:void 0,c=pa(n.versions,a,b);else if(n.node&&Array.isArray(n.node.versions))a=typeof n.node.currentVersion==="number"?n.node.currentVersion:void 0,c=pa(n.node.versions,a,b);if(!c){let x=await z("GET",`/nodes/${encodeURIComponent(o.nodeId)}/versions`);if(x.status>=200&&x.status<300&&x.json&&Array.isArray(x.json.versions))a=typeof x.json.currentVersion==="number"?x.json.currentVersion:a,c=pa(x.json.versions,a,b)}if(c&&c.length>0){o.versions=c;let x=c.find((f)=>f.current);o.used=x?.number??null;let i=c.findIndex((f)=>f.current===!0);o.focus=i>=0?i:Math.max(0,c.findIndex((f)=>f.number===p.number))}else{o.versions=o.versions.map((i)=>i.number===p.number?{...i,fresh:!1,current:!0}:{...i,current:!1,fresh:i.fresh});let x=o.versions.findIndex((i)=>i.number===p.number);o.focus=x>=0?x:o.focus,o.used=p.number}o.msg="",Ya(o),oo()}else o.msg=`新建版本失败：${H(r.json??{},r.status)}`,cn(o)}catch(r){o.msg=`新建版本失败：${K(r)}`,cn(o)}finally{o.creating=!1}}function _1(o){if(window.clearTimeout(o.switchTimer),document.removeEventListener("keydown",i1,!0),o.root.remove(),so===o)so=null}function i1(o){let p=so;if(!p)return;if(o.key==="Escape")o.preventDefault(),o.stopPropagation(),La();else if(o.key==="ArrowUp")o.preventDefault(),o.stopPropagation(),ic(p,-1);else if(o.key==="ArrowDown")o.preventDefault(),o.stopPropagation(),ic(p,1)}function La(o=!1){let p=so;if(!p)return Promise.resolve();if(p.closing)return p.switchChain.catch(()=>{return});p.closing=!0,window.clearTimeout(p.switchTimer);let r=()=>{p.root.dataset.closing="",delete p.root.dataset.open;let n=typeof window.matchMedia==="function"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;window.setTimeout(()=>{if(so===p)_1(p)},o||n?0:260)};if(o)return r(),Promise.resolve();let b=p.versions[p.focus];if(b&&!b.fresh&&!b.current)return f1(p,b).finally(r);return p.switchChain.catch(()=>{return}).finally(r)}async function hT(o){try{let p=await z("GET",`/nodes/${encodeURIComponent(o.nodeId)}/versions`);if(so!==o||o.closing)return;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.versions)){let r=w?.nodes.find((c)=>c.id===o.nodeId),b=typeof p.json.currentVersion==="number"?p.json.currentVersion:void 0,n=pa(p.json.versions,b,r);if(n.length>0){o.versions=n;let c=n.find((x)=>x.current);o.used=c&&!c.fresh?c.number:null;let a=n.findIndex((x)=>x.current===!0);if(o.focus=a>=0?a:0,!o.closing)Ya(o),Va(o)}}}catch{}}function TT(o){if(so&&so.nodeId===o){La();return}if(so)_1(so);let p=w?.nodes.find((O)=>O.id===o),r=Np.get(o);if(!p||!r)return;Vr();let b=Math.max(84,mp),n=_("bp-vs"),c=_("bp-vs-dim");c.addEventListener("pointerdown",(O)=>{O.stopPropagation(),La()});let a=_("bp-vs-stack");a.tabIndex=-1,a.setAttribute("role","dialog"),a.setAttribute("aria-modal","true"),a.setAttribute("aria-label",`${p.title} 的版本`),a.style.left=`${r.x}px`,a.style.top=`${r.y}px`,a.style.width=`${Qp}px`,a.style.height=`${b}px`,a.addEventListener("pointerdown",(O)=>O.stopPropagation()),a.addEventListener("click",(O)=>O.stopPropagation());let x=_("bp-vs-rail");x.style.left=`${Qp+12}px`;let i=x1(p),f=Math.max(0,i.findIndex((O)=>O.current===!0)),h={nodeId:o,nodeTitle:p.title,root:n,stack:a,rail:x,msgEl:null,versions:i,focus:f,opened:!1,closing:!1,msg:"",used:i[f]&&!i[f].fresh?i[f].number:null,creating:!1,wheelAcc:0,wheelAt:0,switchTimer:0,switchChain:Promise.resolve(),cardEls:[],metaEls:new Map};so=h,a.addEventListener("wheel",(O)=>{O.preventDefault(),O.stopPropagation();let S=performance.now();if(S-h.wheelAt<140)return;if(h.wheelAcc+=O.deltaY,Math.abs(h.wheelAcc)>=40)ic(h,h.wheelAcc>0?1:-1),h.wheelAcc=0,h.wheelAt=S},{passive:!1}),n.append(c,a),n.addEventListener("wheel",(O)=>{O.preventDefault(),O.stopPropagation()},{passive:!1}),a.append(x),wr.append(n),Ya(h),document.addEventListener("keydown",i1,!0);try{a.focus({preventScroll:!0})}catch{a.focus()}let T=typeof requestAnimationFrame==="function"?requestAnimationFrame:(O)=>window.setTimeout(()=>O(Date.now()),16);T(()=>T(()=>{if(so!==h)return;h.opened=!0,n.dataset.open="",n.removeAttribute("data-closing"),Af(h),Va(h)})),hT(h)}function sf(){if(Vp=[],Da=null,ha="",Ip)Ip.replaceChildren(),Ip.hidden=!0}function gT(){if(Vp.length===0&&ha===""&&Da===null)return;sf()}async function k1(o){let p;try{p=await z("GET",`/nodes/${encodeURIComponent(o)}/pending`)}catch(r){oc(`服务不可用：${K(r)}`);return}if(V!==o)return;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.pending))Vp=p.json.pending,Da=o,h1();else if(p.status!==404)l(`读取待办失败：${H(p.json??{},p.status)}`,"error")}function h1(){let o=JSON.stringify(Vp);if(o===ha)return;if(ha=o,Ip.replaceChildren(),Ip.hidden=Vp.length===0,Vp.length===0)return;Ip.append(_("bp-pending-title",`待处理（${Vp.length}）`));let p=Da;for(let r of Vp)Ip.append(r.kind==="permission"?g1(r,p):S1(r,p))}function T1(o,p){return`${o??""}::${p}`}function g1(o,p){let r=_("bp-pending-card");r.dataset.pendingKind="permission",r.dataset.pendingId=o.id;let b=_("bp-pending-head");if(b.append(C("bp-pending-kind","权限请求"),C("bp-pending-action",o.action||"unknown")),r.append(b),o.message)r.append(_("bp-pending-msg",o.message));let n=Array.isArray(o.resources)?o.resources:[];if(n.length>0){let f=_("bp-pending-resources");for(let h of n)f.append(_("bp-pending-resource",String(h)));r.append(f)}let c=_("bp-pending-actions"),a=$("批准 (once)","bp-btn bp-btn-primary bp-sm");a.addEventListener("click",()=>void pc(o,{decision:"once"},{nodeId:p}));let x=$("总是允许 (always)","bp-btn bp-sm");x.addEventListener("click",()=>void pc(o,{decision:"always"},{nodeId:p}));let i=$("拒绝 (reject)","bp-btn bp-btn-danger bp-sm");return i.addEventListener("click",()=>void pc(o,{decision:"reject"},{nodeId:p})),c.append(a,x,i),r.append(c),r}function wi(o){if(o===void 0||o===null)return"";if(Array.isArray(o))return o.map(String).join(",");return String(o)}function tf(o,p){if(o.hidden)return!1;if(!Array.isArray(o.when)||o.when.length===0)return!0;for(let r of o.when){if(!r||typeof r.key!=="string")continue;let b=wi(p[r.key])===wi(r.value);if(r.op==="eq"&&!b)return!1;if(r.op==="neq"&&b)return!1}return!0}function O1(o){let p={};for(let r of o)p[r.field.key]=r.read();return p}function OT(o,p){if(o.type==="boolean")return p.checked;if(o.type==="multiselect")return Array.from(p.selectedOptions).map((b)=>b.value);return p.value}function ST(o,p,r,b){let n=_("bp-form-field");n.dataset.fieldKey=p.key;let c=p.title||p.key,a=r[p.key]!==void 0?r[p.key]:p.default;if(p.type==="external"){if(n.append(_("bp-form-label",`${c}（外部内容，无需填写）`)),p.description)n.append(_("bp-form-desc",p.description));if(typeof p.url==="string"&&p.url){let h=document.createElement("a");h.href=p.url,h.target="_blank",h.rel="noreferrer",h.textContent=p.url,h.className="bp-form-link",n.append(h)}return null}let x;if(p.type==="boolean"){let h=document.createElement("label");h.className="bp-form-check";let T=document.createElement("input");if(T.type="checkbox",T.checked=a===!0,h.append(T,C("",c)),n.append(h),p.description)n.append(_("bp-form-desc",p.description));x=T}else{let h=document.createElement("label");if(h.className="bp-form-label",h.textContent=`${c}${p.required?" *":""}`,n.append(h),p.type==="string"&&Array.isArray(p.options)&&p.options.length>0){let T=document.createElement("select");T.className="bp-input";let O=document.createElement("option");O.value="",O.textContent=p.required?"请选择…":"（不填写）",T.append(O);for(let t of p.options){let R=document.createElement("option");if(R.value=String(t.value),R.textContent=t.label||t.value,t.description)R.title=t.description;T.append(R)}let S=typeof a==="string"?a:"";if(T.value=S,T.value!==S)T.value="";x=T}else if(p.type==="multiselect"){let T=document.createElement("select");T.className="bp-input",T.multiple=!0;let O=Array.isArray(p.options)?p.options:[];T.size=Math.min(Math.max(O.length,2),5);let S=new Set(Array.isArray(a)?a.map(String):[]);for(let t of O){let R=document.createElement("option");if(R.value=String(t.value),R.textContent=t.label||t.value,t.description)R.title=t.description;R.selected=S.has(String(t.value)),T.append(R)}x=T}else if(p.type==="number"||p.type==="integer"){let T=document.createElement("input");if(T.type="number",T.className="bp-input",T.step=p.type==="integer"?"1":"any",typeof p.minimum==="number")T.min=String(p.minimum);if(typeof p.maximum==="number")T.max=String(p.maximum);T.value=typeof a==="number"||typeof a==="string"?String(a):"",x=T}else{let T=document.createElement("input");if(T.type=p.format==="email"?"email":p.format==="uri"?"url":p.format==="date"?"date":p.format==="date-time"?"datetime-local":"text",T.className="bp-input",p.placeholder)T.placeholder=p.placeholder;if(typeof p.minLength==="number")T.minLength=p.minLength;if(typeof p.maxLength==="number")T.maxLength=p.maxLength;T.value=typeof a==="string"?a:"",x=T}if(n.append(x),p.description)n.append(_("bp-form-desc",p.description))}let i;i={field:p,wrap:n,read:()=>OT(p,x)};let f=()=>{let h=Ta.get(o)??{};h[p.key]=i.read(),Ta.set(o,h);let T={};for(let O of b)T[O.field.key]=O.read();T[p.key]=i.read();for(let O of b)O.wrap.hidden=!tf(O.field,T)};return x.addEventListener("input",f),x.addEventListener("change",f),b.push(i),i}function ET(o){let p={},r=O1(o);for(let b of o){let n=b.field;if(!tf(n,r))continue;let c=n.title||n.key,a=r[n.key];if(n.type==="string"){let x=typeof a==="string"?a:a===void 0||a===null?"":String(a);if(x===""){if(n.required)return{answer:p,error:`请填写「${c}」`};continue}p[n.key]=x}else if(n.type==="number"||n.type==="integer"){let x=typeof a==="string"?a.trim():a===void 0||a===null?"":String(a);if(x===""){if(n.required)return{answer:p,error:`请填写「${c}」`};continue}let i=Number(x);if(!Number.isFinite(i))return{answer:p,error:`「${c}」必须是数字`};if(n.type==="integer"&&!Number.isInteger(i))return{answer:p,error:`「${c}」必须是整数`};p[n.key]=i}else if(n.type==="boolean")p[n.key]=a===!0;else if(n.type==="multiselect"){let x=Array.isArray(a)?a.map(String):[];if(x.length===0){if(n.required)return{answer:p,error:`请至少选择一项「${c}」`};continue}p[n.key]=x}else if(typeof a==="string"&&a!=="")p[n.key]=a;else if(n.required)return{answer:p,error:`请填写「${c}」`}}return{answer:p}}function S1(o,p){let r=o.form??{id:o.id,title:o.title??"",fields:[]},b=r.title||o.title||o.id,n=_("bp-pending-card");n.dataset.pendingKind="form",n.dataset.pendingId=o.id;let c=_("bp-pending-head");c.append(C("bp-pending-kind","表单"),C("bp-pending-action",b)),n.append(c);let a=T1(p,o.id),x=Ta.get(a)??{},i=[],f=_("bp-form-fields"),h=Array.isArray(r.fields)?r.fields:[];for(let R of h){if(!R||typeof R.key!=="string"||R.hidden)continue;let G=ST(a,R,x,i);if(G)f.append(G.wrap)}if(i.length===0)f.append(_("bp-form-desc","这个表单没有可填写的字段，可直接提交。"));let T=O1(i);for(let R of i)R.wrap.hidden=!tf(R.field,T);n.append(f);let O=_("bp-pending-actions"),S=$("提交","bp-btn bp-btn-primary bp-sm");S.addEventListener("click",()=>{let R=ET(i);if(R.error){let G=`表单「${b}」：${R.error}`;if(p&&!Yo.hidden)Zo(G);else l(G,"error");return}pc(o,{body:{answer:R.answer}},{nodeId:p})});let t=$("取消表单","bp-btn bp-sm");return t.addEventListener("click",()=>void pc(o,{cancel:!0},{nodeId:p})),O.append(S,t),n.append(O),n}function si(o,p,r){for(let b of[Ip,xb]){if(!b)continue;for(let n of b.querySelectorAll(".bp-pending-card")){if(n.dataset.pendingKind!==o||n.dataset.pendingId!==p)continue;for(let c of n.querySelectorAll("button, input, select"))c.disabled=r;n.classList.toggle("bp-pending-busy",r)}}}async function pc(o,p,r={}){let b=r.nodeId!==void 0?r.nodeId:V;if(!b)return;let n=`reply:${o.kind}:${o.id}`;if(A.has(n))return;A.add(n),si(o.kind,o.id,!0);let c={kind:o.kind,id:o.id,...p};try{let a=await z("POST",`/nodes/${encodeURIComponent(b)}/reply`,c);if(a.status>=200&&a.status<300){if(V===b){if(Vp=Vp.filter((i)=>!(i.kind===o.kind&&i.id===o.id)),h1(),w?.nodes.find((i)=>i.id===b))rp()}if(!Yo.hidden)kr=kr.filter((x)=>!(x.nodeId===b&&x.kind===o.kind&&x.id===o.id)),ja(),Zo(null);Ta.delete(T1(b,o.id)),oo()}else{let x=`提交失败：${H(a.json??{},a.status)}`;if(!Yo.hidden)Zo(x);else l(x,"error")}}catch(a){let x=`提交失败：${K(a)}`;if(!Yo.hidden)Zo(x);else l(x,"error")}finally{A.delete(n),si(o.kind,o.id,!1),B()}}function E1(o){return o.status==="running"||o.status==="waiting"||(o.pendingCount??0)>0}function Uf(){if(ib=null,Eb=null,Sa="",mc=null,Lo)Lo.hidden=!0,Lo.scrollTop=0;if(qp)qp.replaceChildren();if(Bp)Bp.textContent="",Bp.classList.remove("bp-placeholder-text");if(wb)wb.textContent="";if(Hp)Hp.hidden=!0}function A1(){if(ib=null,Eb=null,Sa="",Lo)Lo.hidden=!0;if(qp)qp.replaceChildren();if(Bp)Bp.textContent="",Bp.classList.remove("bp-placeholder-text");if(wb)wb.textContent="";if(Hp)Hp.hidden=!0}async function AT(){if(!aa||n0)return;let o=V;if(!o)return;let p=w?.nodes.find((r)=>r.id===o);if(!p||!E1(p)){if(ib||Eb)A1();return}n0=!0;try{let r;try{r=await z("GET",`/nodes/${encodeURIComponent(o)}/live`)}catch{return}if(V!==o)return;if(r.status>=200&&r.status<300&&r.json&&typeof r.json==="object"){if(ib=r.json,Eb=o,wT(),ib.status==="idle"&&p.status!=="idle")oo()}}finally{n0=!1}}function wT(){let o=ib,p=Eb;if(!o||!p||V!==p)return;let r=o.current??{text:"",reasoning:"",tools:[]},b=Array.isArray(r.tools)?r.tools:[],n=typeof r.text==="string"?r.text:"",c=typeof r.reasoning==="string"?r.reasoning:"",a=typeof o.status==="string"?o.status:"";Lo.hidden=!1,Q0.textContent=a==="waiting"?"实时输出（等待批准/答复）":"实时输出";let x=JSON.stringify([p,a,n,c,b.map((h)=>[h.name,h.state,h.detail??""])]);if(x===Sa)return;let i=Lo.scrollHeight-Lo.scrollTop-Lo.clientHeight<48;Sa=x,qp.hidden=b.length===0,qp.replaceChildren();for(let h of b){let T=_("bp-liveout-tool");T.dataset.state=h.state;let O=h.name||"tool";T.textContent=`[tool] ${O} ${h.state}${h.detail?" · "+h.detail:""}`,T.title=T.textContent,qp.append(T)}Hp.hidden=c==="",wb.textContent=c;let f=!n&&b.length===0&&!c;if(Bp.textContent=f?"等待模型输出…":n,Bp.classList.toggle("bp-placeholder-text",f),i)Lo.scrollTop=Lo.scrollHeight}async function Za(o){let p;try{p=await z("GET",`/nodes/${encodeURIComponent(o)}/messages`)}catch(r){oc(`服务不可用：${K(r)}`);return}if(V!==o)return;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.messages))ti(o,p.json.messages);else if(p.status===400&&p.json?.error==="no-session")ti(o,[]);else if(p.status!==404)l(`读取消息失败：${H(p.json??{},p.status)}`,"error")}function ti(o,p){let r=JSON.stringify(p),b=_a===o;if(b&&r===fa)return;let n=!b||ap.scrollHeight-ap.scrollTop-ap.clientHeight<48;if(fa=r,_a=o,ap.replaceChildren(),p.length===0){ap.append(_("bp-msg-empty","还没有消息。点击「运行」让节点开始工作，或在下方发送消息。"));return}for(let c of p)ap.append(sT(c));if(n)ap.scrollTop=ap.scrollHeight}function sT(o){let p=o.role==="user"||o.role==="assistant"?o.role:"other",r=_(`bp-msg bp-msg-${p}`),b=_("bp-bubble"),n=typeof o.text==="string"?o.text:"",c=Array.isArray(o.tools)?o.tools:[];if(n)b.append(_("bp-msg-text",n));for(let a of c)b.append(_("bp-tool",`[tool] ${a}`));if(!n&&c.length===0)b.append(_("bp-tool","…"));return r.append(b),r}async function Xn(o,p){let r=`${p}:${o}`;if(A.has(r))return;A.add(r),B();let b=w?.nodes.find((x)=>x.id===o),n=p==="run"&&b?.status==="error",c=p==="stop"?"stop":"start",a=p==="stop"?"停止":n?"重试":"启动";try{let x=await z("POST",`/nodes/${encodeURIComponent(o)}/${c}`);if(!(x.status>=200&&x.status<300))l(`${a}失败：${H(x.json??{},x.status)}`,"error")}catch(x){l(`${a}失败：${K(x)}`,"error")}finally{A.delete(r),B(),oo()}}async function Ui(o){if(A.has("start-all")||A.has("stop-all"))return;A.add(o),B();let p=o==="start-all"?"全部启动":"全部停止";try{let r=await z("POST",`/${o}`);if(r.status>=200&&r.status<300){let n=((r.json??{}).results??[]).filter((c)=>!c.ok);if(n.length>0){let c=n[0],a=`${c.title??c.id}：${c.error??"失败"}${c.detail?" — "+c.detail:""}`;l(`${p}：${n.length} 个节点失败（${a}）`,"warn",8000)}}else l(`${p}失败：${H(r.json??{},r.status)}`,"error")}catch(r){l(`${p}失败：${K(r)}`,"error")}finally{A.delete(o),B(),oo()}}async function Ri(){let o=V;if(!o)return;let p=ip.value.trim();if(!p){ip.focus();return}if(A.has("say"))return;A.add("say"),B();try{let r=await z("POST",`/nodes/${encodeURIComponent(o)}/say`,{text:p});if(r.status>=200&&r.status<300){if(V===o)ip.value="";await Za(o),oo()}else l(`发送失败：${H(r.json??{},r.status)}`,"error")}catch(r){l(`发送失败：${K(r)}`,"error")}finally{A.delete("say"),B()}}function tb(){if(wp===null)return;wp=null,window.clearTimeout(X0),Ab.textContent="删除节点",nb.hidden=!0,Tb.checked=!1}function w1(o){return wp!==null&&wp.nodeId===o&&Date.now()<wp.expireAt}function s1(){window.clearTimeout(X0),X0=window.setTimeout(()=>{let o=wp;if(!o||Date.now()<o.expireAt)return;tb()},ff+50)}function tT(){if(!wp)return;wp.expireAt=Date.now()+ff,s1()}function UT(){let o=V;if(!o)return;if(w1(o)){let p=Tb.checked;tb(),t1(o,p);return}wp={nodeId:o,expireAt:Date.now()+ff},s1(),Tb.checked=!1,nb.hidden=!1,Ab.textContent="再点一次确认删除"}async function t1(o,p){let r=`del:${o}`;if(A.has(r))return;A.add(r),B();try{let b=await z("DELETE",`/nodes/${encodeURIComponent(o)}`,{deleteSession:p});if(b.status>=200&&b.status<300){let n=b.json??{};if(typeof n.sessionDeleteError==="string"&&n.sessionDeleteError)l(`节点已移入回收站，但删除 OpenCode 会话失败：${n.sessionDeleteError}`,"warn",8000);if(V===o)fc();if(oo(),!Zp.hidden)Oc()}else l(`删除失败：${H(b.json??{},b.status)}`,"error")}catch(b){l(`删除失败：${K(b)}`,"error")}finally{A.delete(r),B()}}function Rf(){if(gp=null,Wp=null,Ar)Ar.hidden=!0,Ar.textContent=""}function Jn(){if(!Ar)return;Ar.hidden=!Wp,Ar.textContent=Wp??""}function RT(){let o=V;if(!o)return;let p=w?.nodes.find((r)=>r.id===o);if(!p)return;tb(),gp=o,Wp=null,xp.value=p.title,Nr.value=p.prompt,rp(),B(),xp.focus()}function O0(){if(gp===null)return;gp=null,Wp=null,rp(),B()}async function S0(){let o=gp;if(!o)return;let p=`edit:${o}`;if(A.has(p))return;let r=xp.value.trim();if(!r){Wp="节点名称不能为空",Jn(),B(),xp.focus();return}A.add(p),Wp=null,Jn(),B();try{let b=await z("PATCH",`/nodes/${encodeURIComponent(o)}`,{title:r,prompt:Nr.value.trim()}),n=b.json?.node;if(b.status>=200&&b.status<300&&n&&n.id===o){if(gp===o)gp=null,Wp=null;if(w){let c=w.nodes.map((a)=>a.id===o?{...a,title:n.title,prompt:n.prompt}:a);$o({...w,nodes:c})}oo()}else if(gp===o)Wp=`保存失败：${H(b.json??{},b.status)}`,Jn()}catch(b){if(gp===o)Wp=`保存失败：${K(b)}`,Jn()}finally{A.delete(p),B()}}function U1(){if(!kb)return;Ka(kb,`回收站 (${_f})`),kb.title="打开回收站"}function uT(o){if(typeof o!=="number"||!Number.isFinite(o))return"";let p=new Date(o),r=(b)=>String(b).padStart(2,"0");return`${p.getFullYear()}-${r(p.getMonth()+1)}-${r(p.getDate())} ${r(p.getHours())}:${r(p.getMinutes())}:${r(p.getSeconds())}`}function CT(){Zp.hidden=!1,Hr(),Oc()}function E0(){Zp.hidden=!0}async function Oc(){let o;try{o=await z("GET","/trash")}catch(p){l(`读取回收站失败：${K(p)}`,"error");return}if(!(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.items))){l(`读取回收站失败：${H(o.json??{},o.status)}`,"error");return}mb=o.json.items,_f=mb.length,U1(),Hr()}function Hr(){if(!yb)return;if(yb.replaceChildren(),mb.length===0)yb.append(_("bp-trash-empty","回收站是空的"));else for(let o of mb)yb.append(GT(o));Ma.disabled=op||mb.length===0,eb.disabled=op}function GT(o){let p=_("bp-trash-item");p.dataset.trashId=o.id;let r=_("bp-trash-item-head"),b=C("bp-trash-item-title",o.title);b.title=o.title,r.append(b);let n=_("bp-trash-item-meta"),c=C("",`删除时间：${uT(o.deletedAt)}`);c.title=String(o.deletedAt);let a=C("",o.sessionId?"已绑定 OpenCode 会话":"未绑定会话");if(o.sessionId)a.title=o.sessionId;n.append(c,a);let x=_("bp-trash-item-actions"),i=$("恢复","bp-btn bp-btn-primary bp-sm");i.disabled=op,i.addEventListener("click",()=>void $T(o.id));let f=$("彻底删除","bp-btn bp-btn-danger bp-sm");return f.disabled=op,f.addEventListener("click",()=>void dT(o.id)),x.append(i,f),p.append(r,n,x),p}async function $T(o){if(op)return;op=!0,Hr();try{let p=await z("POST",`/trash/${encodeURIComponent(o)}/restore`);if(p.status>=200&&p.status<300)await Oc(),oo();else l(`恢复失败：${H(p.json??{},p.status)}`,"error")}catch(p){l(`恢复失败：${K(p)}`,"error")}finally{op=!1,Hr()}}async function dT(o){if(op)return;let p=eb.checked;op=!0,Hr();try{let r=await z("DELETE",`/trash/${encodeURIComponent(o)}`,{deleteSession:p});if(r.status>=200&&r.status<300){let b=r.json??{};if(typeof b.sessionDeleteError==="string"&&b.sessionDeleteError)l(`节点已彻底删除，但删除 OpenCode 会话失败：${b.sessionDeleteError}`,"warn",8000);await Oc(),oo()}else l(`彻底删除失败：${H(r.json??{},r.status)}`,"error")}catch(r){l(`彻底删除失败：${K(r)}`,"error")}finally{op=!1,Hr()}}async function NT(){if(op||mb.length===0)return;let o=eb.checked;op=!0,Hr();try{let p=await z("POST","/trash/empty",{deleteSession:o});if(p.status>=200&&p.status<300){let r=p.json??{},b=Array.isArray(r.sessionDeleteErrors)?r.sessionDeleteErrors.length:0;if(b>0)l(`回收站已清空：移除 ${r.removed??0} 个节点，删除 ${r.sessionsDeleted??0} 个会话，${b} 个会话删除失败`,"warn",8000);await Oc(),oo()}else l(`清空回收站失败：${H(p.json??{},p.status)}`,"error")}catch(p){l(`清空回收站失败：${K(p)}`,"error")}finally{op=!1,Hr()}}function R1(o){return o?`?directory=${encodeURIComponent(o)}`:""}function MT(o){let p=String(o??"").trim();if(!p)return"";let r=(Array.isArray(Qo)?Qo:[]).find((b)=>b.directory===p);if(r){let b=(r.displayName||r.name||Ur(r.directory)).trim();if(b)return b}return Ur(p)}function Sc(o){if(Y||!o)return"";let p=w?.nodes.find((b)=>b.id===o);if(!p)return"";let r=p.directory??Xp;return MT(r)}function IT(){if(!Y)return{inbox:Vi,receipts:Li};let o=0,p=0;for(let r of w?.nodes??[]){if(r.directory!==Y)continue;o+=Number(r.pendingCount??0),p+=Number(r.receiptCount??0)}return{inbox:o,receipts:p}}function Qa(){if(!Ob)return;let o=IT();Ka(Ob,`收件箱 (${o.inbox+o.receipts})`),Ob.title=Y?"打开收件箱（当前项目的待处理权限/表单与节点收件）":"打开收件箱（待处理的权限/表单与节点收件）"}function ma(){kr=[],Op=[],P0="",z0="",d0="",ga="",ja(),Ec(),qa(),Tn(),Qa()}function Zo(o){if(!on)return;on.textContent=o??"",on.hidden=!o}function of(){Zo(null),Yo.hidden=!1,ja(),Ec(),hn()}function A0(){Yo.hidden=!0,Zo(null)}async function hn(){let o=++_i,p=Y,r=R1(p),[b,n]=await Promise.allSettled([z("GET",`/inbox${r}`),z("GET",`/receipts${r}`)]);if(o!==_i||p!==Y)return;let c=!Yo.hidden,a=!1;if(b.status==="rejected"){if(c)Zo(`读取收件箱失败：${K(b.reason)}`)}else{let x=b.value;if(x.status>=200&&x.status<300&&x.json&&Array.isArray(x.json.items))kr=x.json.items,ja(),a=!0;else if(c)Zo(`读取收件箱失败：${H(x.json??{},x.status)}`)}if(n.status==="rejected"){if(c)Zo(`读取节点收件失败：${K(n.reason)}`)}else{let x=n.value;if(x.status>=200&&x.status<300&&x.json&&Array.isArray(x.json.receipts))Op=x.json.receipts,Ec(),qa();else if(a&&c)Zo(`读取节点收件失败：${H(x.json??{},x.status)}`)}Tn(),Qa()}function XT(){try{let o=sessionStorage.getItem(Wi);if(!o)return;let p=JSON.parse(o);if(Array.isArray(p)){for(let r of p)if(typeof r==="string"&&r)xa.add(r)}}catch{}}function lT(){try{sessionStorage.setItem(Wi,JSON.stringify([...xa]))}catch{}}function PT(){let o=[];for(let p of Op)o.push({key:`r:${p.id}`,label:C1(p),receipt:p});for(let p of kr){let r=typeof p.nodeNumber==="number"&&p.nodeNumber>0?`N${p.nodeNumber}`:"",b=p.nodeTitle||p.nodeId,n=p.kind==="permission"?"待批准":p.kind==="form"?"待填表":"";o.push({key:`p:${p.nodeId}:${p.kind}:${p.id}`,label:`${r?`${r} `:""}${b}${n?` · ${n}`:""}`,entry:p})}return o}function zT(o){let p=o.receipt?.nodeId??o.entry?.nodeId??"";if(!p)return;let r=w?.nodes.find((n)=>n.id===p);if(!r){l("这条提醒对应的节点不存在或已删除","warn",4000);return}let b=r.directory??Xp;if(Y&&Y!==b){if(Y=b,af="",mo="",ma(),w)$o(w);hn()}if(Wa(p),(r.pendingCount??0)>0)k1(p)}function u1(){if(!hr||!vp)return;let o=vp.querySelector(".bp-float-top");if(!o)return;hr.style.top=`${o.offsetTop+o.offsetHeight+10}px`}function Tn(){if(!hr)return;u1();let o=PT(),p=(c)=>Sc(c.receipt?.nodeId??c.entry?.nodeId),r=o.filter((c)=>!xa.has(c.key)),b=JSON.stringify([Y,r.map((c)=>[c.key,c.label,p(c)]),o.map((c)=>c.key)]);if(b===d0)return;if(d0=b,r.length===0){hr.hidden=!0,mn.replaceChildren();return}hr.hidden=!1;let n=r.filter((c)=>c.receipt&&c.receipt.kind==="confirm").length;V0.textContent=`待你 ${r.length}`,Ea.textContent=`待确认 ${n}`,Ea.hidden=n===0,mn.replaceChildren();for(let c of r){let a=_("bp-rail-row");a.dataset.railKey=c.key;let x=C("bp-rail-box");x.setAttribute("aria-hidden","true");let i=$("","bp-rail-main"),f=p(c);if(f){let O=C("bp-project-badge",f);O.title=f,i.append(O)}let h=C("bp-rail-label",c.label);h.title=c.label,i.append(h,C("bp-rail-arrow","→")),i.title=f?`${f} · 打开 ${c.label}`:`打开 ${c.label}`,i.addEventListener("click",()=>zT(c));let T=$("×","bp-rail-x");T.title="忽略这条提醒（收件箱里仍在）",T.setAttribute("aria-label",`忽略提醒 ${c.label}`),T.addEventListener("click",(O)=>{O.stopPropagation(),xa.add(c.key),lT(),Tn()}),a.append(x,i,T),mn.append(a)}}function ja(){if(!xb)return;let o=kr.map((r)=>Sc(r.nodeId)),p=JSON.stringify([Y,kr,o]);if(p===P0)return;if(P0=p,xb.replaceChildren(),kr.length===0){xb.append(_("bp-inbox-empty","收件箱是空的"));return}for(let r of kr)xb.append(WT(r))}function WT(o){let p=_("bp-inbox-item");p.dataset.inboxNodeId=o.nodeId;let r=_("bp-inbox-item-head"),b=Sc(o.nodeId);if(b){let c=C("bp-project-badge",b);c.title=b,r.append(c)}let n=C("bp-inbox-item-title",o.nodeTitle||o.nodeId);return n.title=o.nodeTitle||o.nodeId,r.append(n),p.append(r),p.append(o.kind==="permission"?g1(o,o.nodeId):S1(o,o.nodeId)),p}function C1(o){let p=o.numberLabel??(typeof o.nodeNumber==="number"&&o.nodeNumber>0?`N${o.nodeNumber}`:""),r=o.nodeTitle?`「${o.nodeTitle}」`:"";return`${p}${r}`.trim()||o.nodeId}function Ec(){if(!Kb)return;let o=Op.map((b)=>Sc(b.nodeId)),p=JSON.stringify([Y,Op,o]);if(p===z0)return;if(z0=p,Ia)Ia.textContent=`节点收件（${Op.length}）`;if(Kb.replaceChildren(),Op.length===0){Kb.append(_("bp-inbox-empty","没有待收件的节点消息"));return}let r=Y==="";for(let b of Op)Kb.append(G1(b,Zo,r))}function G1(o,p=Zo,r=!1){let b=_("bp-receipt-item");b.dataset.receiptId=o.id,b.dataset.kind=o.kind;let n=_("bp-inbox-item-head"),c=C1(o),a=C("bp-receipt-tag",o.kind==="answer"?"答":"定");a.title=o.kind==="answer"?"它在问你，等你回复":"它在等你知晓/确认";let x=r?Sc(o.nodeId):"";if(x){let T=C("bp-project-badge",x);T.title=x,n.append(T)}let i=C("bp-inbox-item-title",c);i.title=c,n.append(a,i);let f=_("bp-receipt-text",o.text||"（没有文本）");if(o.kind==="answer")f.classList.add("bp-receipt-question");f.title=o.text||"",b.append(n,f);let h=A.has(`receipt:${o.id}`);if(o.kind==="answer"){let T=_("bp-receipt-actions"),O=document.createElement("textarea");O.className="bp-textarea bp-receipt-input",O.rows=1,O.placeholder="回复它…（Ctrl+Enter 发送）",O.setAttribute("aria-label",`回复 ${c}`),O.value=Yc.get(o.id)??"";let S=$("回复","bp-btn bp-btn-primary bp-sm"),t=()=>{S.disabled=!O.value.trim()||A.has(`receipt:${o.id}`)};O.addEventListener("input",()=>{Yc.set(o.id,O.value),t()});let R=()=>{if(S.disabled)return;VT(o,O,S,p)};S.addEventListener("click",R),O.addEventListener("keydown",(d)=>{if(d.key==="Enter"&&(d.ctrlKey||d.metaKey))d.preventDefault(),R()});let G=_("bp-receipt-quick");for(let d of Yk){let F=$(d,"bp-btn bp-sm bp-receipt-quick-btn");F.title=`把「${d}」填入回复框，可修改后再点「回复」`,F.addEventListener("click",()=>{O.value=d,Yc.set(o.id,d),O.focus();let W=O.value.length;try{O.setSelectionRange(W,W)}catch{}t()}),G.append(F)}t(),T.append(O,S),b.append(G,T)}else{let T=_("bp-receipt-actions"),O=$("知道了","bp-btn bp-sm");O.title="看过即完成（待确认收件）",O.disabled=h,O.addEventListener("click",()=>void LT(o,O,p)),T.append(O),b.append(T)}return b}function $1(o){Op=Op.filter((p)=>p.id!==o),Yc.delete(o),Ec(),qa(),Tn()}async function VT(o,p,r,b=Zo){let n=p.value.trim();if(!n)return;let c=`receipt:${o.id}`;if(A.has(c))return;A.add(c),r.disabled=!0;try{let a=await z("POST",`/nodes/${encodeURIComponent(o.nodeId)}/receipts/reply`,{text:n});if(a.status>=200&&a.status<300)$1(o.id),b(null),oo();else b(`回复失败：${H(a.json??{},a.status)}`),r.disabled=!1}catch(a){b(`回复失败：${K(a)}`),r.disabled=!1}finally{A.delete(c)}}async function LT(o,p,r=Zo){let b=`receipt:${o.id}`;if(A.has(b))return;A.add(b),p.disabled=!0;try{let n=await z("POST",`/nodes/${encodeURIComponent(o.nodeId)}/receipts/ack`);if(n.status>=200&&n.status<300)$1(o.id),r(null),oo();else r(`确认失败：${H(n.json??{},n.status)}`),p.disabled=!1}catch(n){r(`确认失败：${K(n)}`),p.disabled=!1}finally{A.delete(b)}}function w0(o){if(Di=o,!vb)return;vb.textContent=o??"",vb.hidden=!o}function d1(o){if(!cb)return;let p=Op.filter((b)=>b.nodeId===o.id),r=JSON.stringify([o.id,p]);if(r!==ga){ga=r,w0(null),cb.hidden=p.length===0,Z0.textContent=p.length===1?p[0].kind==="answer"?"待它回话（1）":"待确认 / 待处理（1）":`待它回话 / 待处理（${p.length}）`,$a.replaceChildren();for(let b of p)$a.append(G1(b,w0))}else cb.hidden=p.length===0;if(p.length===0)w0(null)}function qa(){if(!V)return;let o=w?.nodes.find((p)=>p.id===V);if(o)d1(o)}async function N1(){if(o0)return;o0=!0;let o=Y;try{let p=await z("GET",`/receipts${R1(o)}`);if(o!==Y)return;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.receipts))Op=p.json.receipts,Ec(),qa(),Tn(),Qa()}catch{}finally{o0=!1}}function uf(o){return o.label??`F${o.number}`}function M1(){if(!Sb)return;Ka(Sb,`方案 (${Lr.length})`),Sb.title="打开待确认方案（提案节点提出的新建 / 修改 / 删除）"}function sr(o){if(!pn)return;pn.textContent=o??"",pn.hidden=!o}function ui(){sr(null),yo.hidden=!1,tp(),Ba(!0)}function s0(){yo.hidden=!0,sr(null)}async function Ba(o=!1){if(p0)return;p0=!0;try{let p=await z("GET","/proposals");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.proposals))I1(p.json.proposals);else if(!yo.hidden)sr(`读取方案失败：${H(p.json??{},p.status)}`)}catch(p){if(!yo.hidden)sr(`读取方案失败：${K(p)}`)}finally{p0=!1}}function I1(o){let p=new Set(o.map((b)=>b.id));for(let b of[...tr.keys()])if(!p.has(b))tr.delete(b);let r=JSON.stringify(o);if(r===Oa)return;if(Oa=r,Lr=o,M1(),yo&&!yo.hidden)tp();if(w)Fa(hc())}function tp(){if(!Fb)return;if(Fb.replaceChildren(),Lr.length===0){Fb.append(_("bp-inbox-empty","没有待确认的方案"));return}for(let o of Lr)Fb.append(HT(o))}function Ci(o,p){if(!p)return"";let r=o.items.find((c)=>c.key===p);if(r)return`${r.kind==="new"?"方案项":"节点"} ${r.key}${r.name?`「${r.name}」`:""}`;let b=Tf(p),n=b!==null?(w?.nodes??[]).find((c)=>c.number===b):void 0;return n?`${n.numberLabel??`N${n.number??0}`}「${n.title}」`:p}function Gi(o){return`${o.numberLabel??(o.nodeNumber!==void 0?`N${o.nodeNumber}`:"")}「${o.name??o.targetTitle??""}」`.trim()}function DT(o){let p=_("bp-proposal-items");for(let r of o.items??[]){let b=_("bp-proposal-item");b.dataset.kind=r.kind;let n=_("bp-proposal-item-main");if(r.kind==="new"){let c=r.after?` · 接在 ${Ci(o,r.after)}`:" · 接在提案节点下";n.append(C("bp-proposal-kind","新建"),C("bp-proposal-item-name",Gi(r)),C("bp-agent-badge",`[${r.type??Uo}]`)),b.append(n,_("bp-proposal-item-sub",`${(r.description??"").trim()||"（无描述）"}${c}`))}else if(r.kind==="edit"){let c=r.targetTitle??r.name??"",a=r.after?` · 改接在 ${Ci(o,r.after)}`:"";n.append(C("bp-proposal-kind","修改"),C("bp-proposal-item-name",`${r.numberLabel??""}「${c}」 →「${r.name??""}」`),C("bp-agent-badge",`[${r.type??Uo}]`)),b.append(n,_("bp-proposal-item-sub",`${(r.description??"").trim()||"（无描述）"}${a}`))}else n.append(C("bp-proposal-kind","删除"),C("bp-proposal-item-name",Gi({...r,name:r.targetTitle??r.name}))),b.append(n);p.append(b)}return p}function HT(o){let p=_("bp-proposal-card");p.dataset.proposalId=o.id;let r=_("bp-proposal-head"),b=o.proposerNumber!==void 0?`N${o.proposerNumber}「${o.proposerTitle??""}」`:o.proposerTitle??o.proposerNodeId,n=_("bp-proposal-title",`方案 ${uf(o)} · 由 ${b} 提出`);n.title=n.textContent??"",r.append(n),p.append(r);let c=tr.get(o.id);if(c){if(p.append(YT(o,c)),c.error)p.append(_("bp-proposal-error",c.error));return p}let a=_("bp-proposal-actions"),x=A.has(`proposal:${o.id}`),i=$("编辑","bp-btn bp-sm");i.disabled=x,i.title="改名字/简介/类型/接在谁后面，撤掉某项，或添加新节点",i.addEventListener("click",()=>yT(o));let f=$("确认","bp-btn bp-btn-primary bp-sm");f.disabled=x,f.addEventListener("click",()=>void di(o,"confirm"));let h=$("拒绝","bp-btn bp-btn-danger bp-sm");return h.disabled=x,h.addEventListener("click",()=>void di(o,"reject")),a.append(i,f,h),p.append(a),p.append(DT(o)),p}function yT(o){let p={items:(o.items??[]).map((r)=>({key:r.key,kind:r.kind,...r.nodeId?{nodeId:r.nodeId}:{},...r.nodeNumber!==void 0?{nodeNumber:r.nodeNumber}:{},name:r.kind==="delete"?r.targetTitle??r.name??"":r.name??"",type:r.type??"",description:r.description??"",after:r.after??""})),error:null,busy:!1};tr.set(o.id,p),sr(null),tp()}function KT(o){tr.delete(o),sr(null),tp()}function FT(o){let p=new Set(o.map((r)=>r.key));for(let r=1;;r+=1){let b=`n${r}`;if(!p.has(b))return b}}function JT(o){let p=tr.get(o);if(!p||p.busy)return;let r=Array.isArray(m)&&m.length>0?m[0].id:Uo;p.items.push({key:FT(p.items),kind:"new",name:"",type:r,description:"",after:""}),p.error=null,tp()}function $i(o,p){let r=tr.get(o);if(!r||r.busy)return;let[b]=r.items.splice(p,1);if(b&&b.kind==="new"){for(let n of r.items)if(n.after===b.key)n.after=""}r.error=null,tp()}function YT(o,p){let r=_("bp-proposal-editor"),b=p.items,n=b.filter((S)=>S.kind==="new").map((S)=>S.key),c=(w?.nodes??[]).filter((S)=>!o.directory||(S.directory??Xp)===o.directory),a=p.items.length!==(o.items??[]).length,x=_("bp-proposal-editor-head");x.append(_("bp-proposal-hint","可改名字、简介、类型、接在谁后面；「撤除」删掉这一项；保存后生效（方案仍待确认）。"));let i=_("bp-proposal-actions"),f=$(p.busy?"保存中…":"保存方案","bp-btn bp-btn-primary bp-sm");f.disabled=p.busy,f.addEventListener("click",()=>void QT(o,p));let h=$("取消","bp-btn bp-sm");if(h.disabled=p.busy,h.addEventListener("click",()=>KT(o.id)),i.append(f,h),x.append(i),r.append(x),b.length===0)r.append(_("bp-inbox-empty","方案里没有项了，添加一个或取消编辑"));b.forEach((S,t)=>{let R=_("bp-proposal-edit-item");R.dataset.kind=S.kind;let G=_("bp-proposal-item-main"),d=S.kind==="new"?"新建":S.kind==="edit"?"修改":"删除";if(G.append(C("bp-proposal-kind",d)),S.kind==="delete"){G.append(C("bp-proposal-item-name",`${S.nodeNumber!==void 0?`N${S.nodeNumber} `:""}「${S.name}」`));let y=$("撤除","bp-btn bp-btn-danger bp-sm");y.disabled=p.busy,y.addEventListener("click",()=>$i(o.id,t)),G.append(y),R.append(G),r.append(R);return}if(S.kind==="edit"&&S.nodeNumber!==void 0)G.append(C("bp-proposal-item-name",`N${S.nodeNumber}`));else if(S.kind==="new"&&S.key)G.append(C("bp-proposal-item-key",`方案项 ${S.key}`));let F=$("撤除","bp-btn bp-btn-danger bp-sm");F.disabled=p.busy,F.title="从方案里撤掉这一项",F.addEventListener("click",()=>$i(o.id,t)),G.append(F),R.append(G);let W=_("bp-proposal-edit-grid"),L=document.createElement("input");L.type="text",L.className="bp-input",L.placeholder="名字",L.value=S.name,L.disabled=p.busy,L.setAttribute("aria-label","名字"),L.addEventListener("input",()=>{S.name=L.value}),W.append(ao("名字",L));let Z=document.createElement("select");Z.className="bp-input",Z.disabled=p.busy,Z.setAttribute("aria-label","类型");let Ro=[...Array.isArray(m)?m:[]];if(S.type&&!Ro.some((y)=>y.id===S.type))Ro.unshift({id:S.type,name:S.type});if(Ro.length===0)Ro.push({id:S.type||Uo,name:S.type||Uo});for(let y of Ro){let Q=document.createElement("option");Q.value=y.id,Q.textContent=gc(y),Z.append(Q)}Z.value=S.type||Ro[0].id,S.type=Z.value,Z.addEventListener("change",()=>{S.type=Z.value}),W.append(ao("类型",Z));let ko=document.createElement("input");ko.type="text",ko.className="bp-input",ko.placeholder="简介（不超过 25 字）",ko.value=S.description,ko.disabled=p.busy,ko.setAttribute("aria-label","简介"),ko.addEventListener("input",()=>{S.description=ko.value}),W.append(ao("简介",ko));let po=document.createElement("select");po.className="bp-input",po.disabled=p.busy,po.setAttribute("aria-label","接在谁后面");let No=document.createElement("option");No.value="",No.textContent=S.kind==="edit"?"不改父节点":"接在提案节点下（默认）",po.append(No);for(let y of n){if(y===S.key)continue;let Q=b.find((U)=>U.key===y),u=document.createElement("option");u.value=y,u.textContent=`方案项 ${y}${Q?.name?`「${Q.name}」`:""}`,po.append(u)}for(let y of c){if(S.kind==="edit"&&y.id===S.nodeId)continue;let Q=y.numberLabel??(typeof y.number==="number"?`N${y.number}`:y.id),u=document.createElement("option");u.value=Q,u.textContent=`${Q}「${y.title}」`,po.append(u)}if(S.after&&![...po.options].some((y)=>y.value===S.after)){let y=document.createElement("option");y.value=S.after;let Q=Tf(S.after),u=Q!==null?c.find((U)=>U.number===Q):c.find((U)=>U.id===S.after);y.textContent=u?`${u.numberLabel??`N${u.number??0}`}「${u.title}」`:S.after,po.append(y)}po.value=S.after,po.addEventListener("change",()=>{S.after=po.value}),W.append(ao(S.kind==="edit"?"改接在":"接在",po)),R.append(W),r.append(R)});let T=$("+ 添加节点项","bp-btn bp-sm");T.disabled=p.busy,T.addEventListener("click",()=>JT(o.id));let O=_("bp-proposal-actions");if(O.append(T),a)O.append(C("bp-proposal-dirty","有改动未保存"));return r.append(O),r}function ZT(o){return o.items.map((p)=>{let r={key:p.key,kind:p.kind};if(p.nodeId)r.nodeId=p.nodeId;if(p.nodeNumber!==void 0)r.nodeNumber=p.nodeNumber;if(p.kind==="delete")return r;if(r.name=p.name.trim(),r.type=p.type,r.description=p.description.trim(),p.after)r.after=p.after;return r})}async function QT(o,p){if(p.busy)return;p.busy=!0,p.error=null,tp();try{let r=await z("PATCH",`/proposals/${encodeURIComponent(o.id)}`,{items:ZT(p)});if(r.status>=200&&r.status<300&&r.json?.ok===!0&&r.json.proposal){tr.delete(o.id);let b=r.json.proposal;Oa="",I1(Lr.map((n)=>n.id===o.id?b:n)),l(`方案 ${uf(b)} 已保存`,"ok",3000),Ba(!0),oo()}else p.busy=!1,p.error=`保存失败：${H(r.json??{},r.status)}`,tp()}catch(r){p.busy=!1,p.error=`保存失败：${K(r)}`,tp()}}async function di(o,p){let r=`proposal:${o.id}`;if(A.has(r))return;A.add(r),tr.delete(o.id),sr(null),tp();let b=p==="confirm"?"确认":"拒绝";try{let n=await z("POST",`/proposals/${encodeURIComponent(o.id)}/${p}`);if(n.status>=200&&n.status<300&&n.json?.ok===!0){let c=Array.isArray(n.json.created)?n.json.created.length:0,a=Array.isArray(n.json.updated)?n.json.updated.length:0,x=Array.isArray(n.json.deleted)?n.json.deleted.length:0,i=p==="confirm"?`（新建 ${c} · 修改 ${a} · 删除 ${x}）`:"";if(l(`方案 ${uf(o)} 已${b}${i}`,"ok",5000),Lr=Lr.filter((f)=>f.id!==o.id),Oa="",M1(),!yo.hidden)tp();if(w)Fa(hc());Ba(!0),Rr(!0),oo()}else sr(`${b}失败：${H(n.json??{},n.status)}`)}catch(n){sr(`${b}失败：${K(n)}`)}finally{if(A.delete(r),!yo.hidden)tp()}}var kc=20;function va(o){let p=o&&typeof o==="object"?o:{},r=p.defaultModel&&typeof p.defaultModel==="object"?p.defaultModel:null,b=Array.isArray(p.templates)?p.templates:[];return{defaultAgent:typeof p.defaultAgent==="string"&&p.defaultAgent?p.defaultAgent:Uo,defaultModel:r&&typeof r.providerID==="string"&&typeof r.id==="string"?{providerID:r.providerID,id:r.id,...r.variant?{variant:r.variant}:{}}:null,templates:b.filter((n)=>n&&typeof n.name==="string"&&typeof n.prompt==="string").map((n)=>({name:n.name,prompt:n.prompt}))}}function ea(o=!1){if(dn)return dn;if(Eo&&!o)return Promise.resolve();return dn=(async()=>{try{let p=await z("GET","/settings");if(p.status>=200&&p.status<300&&p.json&&p.json.settings&&typeof p.json.settings==="object")Eo=va(p.json.settings),mo="",bp()}catch{}finally{dn=null}})(),dn}function Zb(){if(!nn)return;nn.hidden=!Xr,nn.textContent=Xr??""}function Ub(){if(!Ap)return;let o=Ap.querySelectorAll(".bp-template-row").length;Xa.disabled=_p||o>=kc,ac.disabled=_p,ac.textContent=_p?"保存中…":"保存",Jb.disabled=_p;for(let p of Ap.querySelectorAll("input, textarea, button"))p.disabled=_p;Ap.classList.toggle("bp-pending-busy",_p)}function X1(o){kp.replaceChildren();let p=Array.isArray(m)?m:null;if(p&&p.length>0){kp.disabled=!1;for(let r of p){let b=document.createElement("option");b.value=r.id,b.textContent=gc(r),b.title=`节点类型（OpenCode agent）：${r.id}`,kp.append(b)}}else kp.disabled=!0;if(!p||!p.some((r)=>r.id===o)){let r=document.createElement("option");r.value=o,r.textContent=sp!==null&&!p?`${o}（列表加载失败）`:o,kp.append(r)}kp.value=o}function l1(o){Io.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="跟随 OpenCode（不设置）",Io.append(p);let r=Array.isArray(go)?go:null;if(r){Io.disabled=!1;for(let n of r){let c=document.createElement("option");c.value=fn(n),c.textContent=Of(n),c.title=`${n.providerID}/${n.id}`,Io.append(c)}}else Io.disabled=!0,p.textContent=jp!==null?"模型列表加载失败":"加载模型列表中…";let b=o?fn(o):"";if(o&&!Dr(o)){let n=document.createElement("option");if(n.value=b,n.textContent=`${o.providerID} / ${o.id}`,Array.isArray(go))n.title="这个模型不在当前列表里，新建节点时会回落到 OpenCode 默认模型";Io.append(n)}if(Io.value=b,Io.value!==b)Io.value="";P1(o?.variant??"")}function P1(o=""){let p=yr(Io.value),r=Dr(p),b=r&&Array.isArray(r.variants)?r.variants:[];hp.replaceChildren();let n=document.createElement("option");n.value="",n.textContent="默认",hp.append(n);for(let c of b){let a=document.createElement("option");a.value=c.id,a.textContent=c.id,hp.append(a)}if(o&&!b.some((c)=>c.id===o)){let c=document.createElement("option");c.value=o,c.textContent=o,hp.append(c)}hp.value=o,hp.disabled=!p||!r||b.length===0&&!o}function z1(){let o=yr(Io.value);if(!o)return null;let p=hp.value||void 0;return p?{...o,variant:p}:o}function W1(){X1(kp.value||Ef()),l1(z1())}function V1(o="",p=""){let r=_("bp-template-row"),b=_("bp-template-row-head"),n=document.createElement("input");n.type="text",n.className="bp-input bp-template-name",n.placeholder="模板名称",n.maxLength=80,n.autocomplete="off",n.value=o,n.setAttribute("aria-label","模板名称");let c=$("删除","bp-btn bp-btn-danger bp-sm");c.title="删除这条模板（保存后生效）",c.addEventListener("click",()=>{r.remove(),Ub()}),b.append(n,c);let a=document.createElement("textarea");return a.className="bp-textarea bp-template-prompt",a.rows=3,a.placeholder="模板内容：选中后原样填入新节点的「任务描述」，仍可修改",a.value=p,a.setAttribute("aria-label","模板内容"),r.append(b,a),r}function mT(){Ap.querySelector(".bp-trash-empty")?.remove();let o=V1();Ap.append(o),Ub(),o.querySelector(".bp-template-name")?.focus()}function jT(){let o=Eo??{defaultAgent:Uo,defaultModel:null,templates:[]};if(X1(o.defaultAgent),l1(o.defaultModel),Ap.replaceChildren(),o.templates.length===0)Ap.append(_("bp-trash-empty","还没有模板。点「添加模板」新建一条。"));else for(let p of o.templates)Ap.append(V1(p.name,p.prompt));Ub()}async function L1(){if(Xr=null,Zb(),vo.hidden=!1,_p=!0,Ub(),await ea(!0),_p=!1,vo.hidden)return;if(!Eo){Xr="读取设置失败：服务不可用",Zb(),Ub();return}if(jT(),!fr||jp!==null)Tc(!0);if(!Lp||sp!==null)kn(!0)}function t0(){if(_p)return;vo.hidden=!0}function qT(){let o=[];for(let p of Ap.querySelectorAll(".bp-template-row")){let r=(p.querySelector(".bp-template-name")?.value??"").trim(),b=p.querySelector(".bp-template-prompt")?.value??"";o.push({name:r,prompt:b})}return{defaultAgent:kp.value||Ef(),defaultModel:z1(),templates:o}}async function BT(){if(_p)return;let o=qT(),p=o.templates.filter((r)=>r.name||r.prompt.trim());if(p.length>kc){Xr=`模板最多 ${kc} 条（当前 ${p.length} 条）`,Zb();return}_p=!0,Xr=null,Zb(),Ub();try{let r=await z("PATCH","/settings",{defaultAgent:o.defaultAgent,defaultModel:o.defaultModel,templates:p});if(r.status>=200&&r.status<300&&r.json?.settings&&typeof r.json.settings==="object"){Eo=va(r.json.settings),vo.hidden=!0,mo="",bp(),l("设置已保存","ok",3000);return}Xr=`保存失败：${H(r.json??{},r.status)}`,Zb()}catch(r){Xr=`保存失败：${K(r)}`,Zb()}finally{_p=!1,Ub()}}function vT(){let o=[];for(let r of Array.isArray(Qo)?Qo:[])if(r.directory&&!o.includes(r.directory))o.push(r.directory);for(let r of w?.nodes??[]){let b=r.directory??Xp;if(b&&!o.includes(b))o.push(b)}let p=Tp||Xp;if(!o.includes(p))o.push(p);if(Y&&!o.includes(Y))o.push(Y);return o}function eT(){let o=vT();Do.replaceChildren();for(let r of o){let b=document.createElement("option");b.value=r,b.textContent=`${Ur(r)} — ${r}`,b.title=r,Do.append(b)}let p=Qi(o);if(Do.value=p,Do.value!==p)Do.value=o[0]??"";Pr=Do.value}function yp(o,p="ok"){if(!Mr)return;if(Mr.hidden=!o,Mr.textContent=o??"",o)Mr.dataset.kind=p;else delete Mr.dataset.kind}function _n(o){ya=o,Do.disabled=o,Fo.disabled=o,xc.disabled=o,Yb.disabled=o,xc.textContent=o?"保存中…":"保存"}async function D1(o){Pr=o,bc=null,Fo.value="",yp(null);let p;try{p=await z("GET",`/project-memory?directory=${encodeURIComponent(o)}`)}catch(r){if(Pr===o)yp(`读取失败：${K(r)}`,"error");return}if(eo.hidden||Pr!==o||bc!==null)return;if(p.status>=200&&p.status<300&&p.json&&typeof p.json.content==="string"){if(Fo.value=p.json.content,p.json.exists!==!0)yp("该项目还没有项目记忆；写好内容后点「保存」即可创建。","ok")}else yp(`读取失败：${H(p.json??{},p.status)}`,"error")}async function og(){if(eo.hidden===!1)return;if(eo.hidden=!1,Pr="",eT(),_n(!0),await D1(Do.value),!eo.hidden)_n(!1),window.setTimeout(()=>Fo.focus(),0);Rr(!0)}async function pg(o){if(!o||o===Pr||ya)return;_n(!0);try{await D1(o)}finally{if(!eo.hidden)_n(!1)}}async function rg(){if(ya)return;let o=Do.value||Pr;if(!o){yp("没有可保存的项目目录","error");return}let p=Fo.value;_n(!0),yp(null);try{let r=await z("PUT","/project-memory",{directory:o,content:p});if(r.status>=200&&r.status<300&&r.json?.ok===!0)bc=null,Pr=o,yp("已保存（节点下次开场会自动带上）","ok");else yp(`保存失败：${H(r.json??{},r.status)}`,"error")}catch(r){yp(`保存失败：${K(r)}`,"error")}finally{_n(!1)}}function U0(){if(ya)return;eo.hidden=!0,bc=null}async function bg(o,p){try{let r=await z("GET",`/project-memory?directory=${encodeURIComponent(o)}`);if(r.status<200||r.status>=300||!r.json||typeof r.json.content!=="string"){l(`节点已创建；项目 brief 读取失败：${H(r.json??{},r.status)}`,"warn",6000);return}if(r.json.exists===!0&&String(r.json.content).trim()!==""){l("节点已创建；该项目已有项目记忆，brief 未覆盖（可在「项目 brief」里编辑）","warn",6000);return}let b=await z("PUT","/project-memory",{directory:o,content:p});if(b.status>=200&&b.status<300&&b.json?.ok===!0)l("节点已创建，项目 brief 已写入","ok",4000);else l(`节点已创建；项目 brief 写入失败：${H(b.json??{},b.status)}`,"warn",6000)}catch(r){l(`节点已创建；项目 brief 写入失败：${K(r)}`,"warn",6000)}}function Ni(){Jo.replaceChildren();let o=document.createElement("option");o.value="",o.textContent="不使用模板",Jo.append(o);let p=Eo?.templates??[];for(let r=0;r<p.length;r+=1){let b=document.createElement("option");b.value=String(r),b.textContent=p[r].name,b.title=p[r].prompt,Jo.append(b)}Jo.disabled=p.length===0,Jo.value=""}function pf(){let o=Eo?.templates?.[Number(Jo.value)];if(!o)return;ir.value=o.prompt}function Mi(o){if(!o)return;if(![...Xo.options].some((p)=>p.value===o)){let p=document.createElement("option");p.value=o,p.textContent=`${Ur(o)} — ${o}`,p.title=o,Xo.append(p)}Xo.value=o}function ra(o={}){H1(),fp.value="",ir.value="",nr.value="",en.textContent="新建节点",ab.hidden=!0,ab.textContent="",mi();let p=typeof o.parentId==="string"&&o.parentId?o.parentId:"",r=p?w?.nodes.find((b)=>b.id===p):void 0;if(r){let b=r.directory??Xp;Mi(b);let n=`${fb(r)}「${r.title}」`;en.textContent=`新建节点 · 接在 ${n} 后面`,ab.textContent=`接在 ${n} 后面`,ab.hidden=!1}else if(o.directory)Mi(o.directory);if(ng(),ep.value=r?r.id:"",ep.value!==(r?r.id:""))ep.value="";if(Ni(),$r=typeof o.templateIndex==="number"&&o.templateIndex>=0?o.templateIndex:null,$r!==null&&Eo?.templates?.[$r])Jo.value=String($r),pf();if(Si(),Ai(),Bo.hidden=!1,window.setTimeout(()=>fp.focus(),0),!fr||jp!==null)Tc(!0);if(!Lp||sp!==null)kn(!0);if(!Eo)ea().then(()=>{if(Bo.hidden)return;if(_c===null)Ai();if(sb.key===""&&sb.variant==="")Si();if(Jo.value===""){if(Ni(),$r!==null&&Eo?.templates?.[$r])Jo.value=String($r),pf()}})}function ba(){Bo.hidden=!0,$r=null}function H1(){gb.hidden=!0,gb.textContent=""}function R0(o){gb.hidden=!1,gb.textContent=o}function ng(){let o=[...w?.nodes??[]].sort((b,n)=>b.createdAt-n.createdAt);ep.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="无（独立节点）",ep.append(p);let{placed:r}=hf(o);for(let b of o){let n=document.createElement("option");n.value=b.id;let c=r.get(b.id)?.depth??0;n.textContent=`${"  ".repeat(c)}${c>0?"↳ ":""}${b.title}`,ep.append(n)}}async function u0(){if(A.has("create"))return;let o=fp.value.trim();if(!o){R0("请填写节点名称"),fp.focus();return}H1(),A.add("create"),cc.disabled=!0;try{let p={title:o,prompt:ir.value.trim(),parentId:ep.value||null,directory:Xo.value||Tp||Xp},r=qh();if(r)p.agent=r;let b=Yh();if(b)p.model=b;let n=await z("POST","/nodes",p),c=n.json&&n.json.node&&typeof n.json.node.id==="string"?n.json.node.id:null,a=nr.value.trim();if(n.status>=200&&n.status<300&&c){ba();let x=n.json.node,i=w?.nodes??[],f=i.some((h)=>h.id===c)?i:[...i,{...x,status:x.status??"idle"}];if($o({nodes:f,liveCount:w?.liveCount??0}),Wa(c),oo(),a)bg(String(p.directory??""),a)}else R0(`创建失败：${H(n.json??{},n.status)}`)}catch(p){R0(`创建失败：${K(p)}`)}finally{A.delete("create"),cc.disabled=!1}}Eh();})();
