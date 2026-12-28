(()=>{var X="openchamber.sdk",I=1;var A_=`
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
`;function Mx(o){let p=o.documentElement;if(p.hasAttribute("data-oc-scrollbar-activity"))return;p.setAttribute("data-oc-scrollbar-activity","");let b=new WeakMap;o.addEventListener("scroll",(c)=>{let r=c.target===o?p:c.target;if(!(r instanceof Element))return;if(!r.hasAttribute("data-oc-scrolling"))r.setAttribute("data-oc-scrolling","");let _=b.get(r);if(_!==void 0)clearTimeout(_);b.set(r,setTimeout(()=>{b.delete(r),r.removeAttribute("data-oc-scrolling")},1000))},{capture:!0,passive:!0})}var K1=`(${Mx.toString()})(document);`;var S_=128,U_=65536;var sc=128;var mc=65536;var dp=1024;var bc=1024;class U extends Error{code;constructor(o,p){super(p);this.name="HostRequestError",this.code=o}}var po=(o,p=1024)=>{if(!o.trim()||o.length>p)throw new U("HOST_REJECTED",`Identity must contain 1 to ${p} characters.`)};var Px=8000,Xx=192000,Ix=120000;var D1=(o)=>{let p=[],b=0,c=0;return{push:(r)=>{p.push(r),c+=r.length;while(c-b>o&&p.length>1){let _=p.shift();c-=_?.length??0,b=0}},pull:(r)=>{let _=0;while(_<r.length&&p.length>0){let x=p[0],n=Math.min(r.length-_,x.length-b);if(r.set(x.subarray(b,b+n),_),_+=n,b+=n,b>=x.length)p.shift(),c-=x.length,b=0}r.fill(0,_)},clear:()=>{p.length=0,b=0,c=0}}},ux=({isEnabled:o,envelope:p,nextId:b,send:c,postClose:r})=>{let _=null;return{open:async()=>{if(_)throw new U("HOST_REJECTED","The microphone is already open in this frame.");if(!o())throw new U("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let f=globalThis.AudioContext;if(!(f instanceof Function))throw new U("UNSUPPORTED","This frame has no Web Audio.");let h=new f;if(h.sampleRate<Px||h.sampleRate>Xx)throw h.close().catch(()=>{return}),new U("UNSUPPORTED",`Audio at ${h.sampleRate} Hz is not supported.`);let O=h.state==="suspended"?h.resume().catch(()=>{return}):void 0,S=D1(Math.round(h.sampleRate/4)),E=h.createScriptProcessor(1024,1,1);E.onaudioprocess=(Q)=>S.pull(Q.outputBuffer.getChannelData(0));let C=h.createMediaStreamDestination();E.connect(C);let M=new Set,W={queue:S,endedListeners:M,release:()=>{E.onaudioprocess=null,E.disconnect(),S.clear();for(let Q of C.stream.getTracks())Q.stop();h.close().catch(()=>{return})}};_=W;try{let Q=await c({...p,type:"microphone-open",id:b(),payload:{sampleRate:h.sampleRate}},Ix);if(!Q||!("opened"in Q)||Q.opened!==!0)throw new U("HOST_REJECTED","Host did not open the microphone.");if(await O,_!==W)throw new U("DISCONNECTED","The microphone closed while it was opening.")}catch(Q){if(_===W)_=null;throw W.release(),r(),Q}return{stream:C.stream,close:()=>{if(_!==W)return;_=null,W.release(),r()},onEnded:(Q)=>{return M.add(Q),()=>{M.delete(Q)}}}},handleMessage:(f)=>{if(f.type==="microphone-audio"){_?.queue.push(f.payload.samples);return}let h=_;if(!h)return;_=null,h.release();for(let O of h.endedListeners)try{O(f.payload.reason)}catch(S){console.error(S)}},release:()=>{if(!_)return;r(),_.release(),_=null}}};var Hx=/^[a-z][a-z0-9-]{0,39}$/;var Lx=(o)=>Object(o)===o&&!Array.isArray(o),g_=(o,p)=>Object.keys(o).every((b)=>p.includes(b)),Wx=(o)=>String(o)===o&&o.length>=1&&o.length<=60,zx=(o)=>String(o)===o&&o.length>=1&&o.length<=80,Vx=(o)=>{if(!Array.isArray(o)||o.length>4)return!1;let p=new Set;for(let b of o){if(!Lx(b)||!Hx.test(b.id)||!Wx(b.label))return!1;if(b.disabled!==void 0&&b.disabled!==!0&&b.disabled!==!1)return!1;if(p.has(b.id))return!1;if(p.add(b.id),b.kind==="button"){if(!g_(b,["kind","id","label","disabled"]))return!1;continue}if(b.kind!=="select"||!g_(b,["kind","id","label","value","options","disabled"]))return!1;if(!zx(b.value)||!Array.isArray(b.options)||b.options.length<1||b.options.length>16)return!1;let c=new Set;for(let r of b.options){if(!Lx(r)||!g_(r,["value","label"])||!zx(r.value)||!Wx(r.label)||c.has(r.value))return!1;c.add(r.value)}if(!c.has(b.value))return!1}return!0};var qc=60,Kx=(o)=>{if(o===null||o===void 0)return{ok:!0,summary:null};if(typeof o!=="string")return{ok:!1,message:`Status summary must be a string of 1 to ${qc} characters, or null.`};let p=o.trim();if(p.length===0)return{ok:!0,summary:null};if(p.length>qc)return{ok:!1,message:`Status summary must be at most ${qc} characters.`};return{ok:!0,summary:p}},Dx=(o,p,b,c)=>({setStatusSummary:(r)=>{let _=c();if(_===void 0)return b("UNSUPPORTED","This host does not support status summaries.");let x=Kx(r);if(!x.ok)return b("HOST_REJECTED",x.message);return o({channel:X,v:I,type:"status-summary",id:p(),payload:{summary:x.summary,scope:_}})}});var tx=["{id}","{segment}","{segments+}"];var kh=new Set(tx);var yx=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var Ah=new Set(yx);var Bc=20000000,lc=256;var R_=(o)=>("bytes"in o)?o.bytes.byteLength:o.content.length,Yx=(o,p)=>{if(o.path!==p.path||o.readOnly!==p.readOnly)return!1;if(o.encoding==="text"||p.encoding==="text")return o.encoding==="text"&&p.encoding==="text"&&o.content===p.content;if(o.bytes.byteLength!==p.bytes.byteLength)return!1;for(let b=0;b<o.bytes.byteLength;b+=1)if(o.bytes[b]!==p.bytes[b])return!1;return!0};var Fx=128,Zx=256,Qx=86400000,Jx=(o,p)=>String(o)===o&&o.length>0&&o.length<=p,w_=(o)=>o!==null&&o!==void 0&&Object(o)===o&&Jx(o.providerID,Fx)&&Jx(o.modelID,Zx),q1=(o)=>Boolean(o&&"model"in o&&(o.model===null||w_(o.model))),dx=(o,p,b,c)=>({pickModel:async(r={})=>{if(!c())return b("UNSUPPORTED","This OpenChamber cannot show its model picker to extensions.");let _=r.current;if(_!==void 0&&!w_(_))return b("HOST_REJECTED","current needs a providerID and a modelID.");let x=await o({channel:X,v:I,type:"pick-model",id:p(),payload:_?{current:{providerID:_.providerID,modelID:_.modelID}}:{}},Qx);if(!q1(x))return b("HOST_REJECTED","Host did not return a model choice.");return x.model}});var C_=120,G_=500,$_=128,jx=(o)=>Boolean(o&&"delivered"in o&&(o.delivered===!0||o.delivered===!1&&("reason"in o)&&o.reason==="extension-disabled")),sx=(o,p,b,c)=>({notify:async(r)=>{if(!c())return b("UNSUPPORTED","This host does not support extension notifications.");let _=r.title.trim();if(!_||_.length>C_)return b("HOST_REJECTED",`Notification title must contain 1 to ${C_} characters.`);let x={title:_};if(r.body!==void 0){let k=r.body.trim();if(!k||k.length>G_)return b("HOST_REJECTED",`Notification body must contain 1 to ${G_} characters.`);x.body=k}if(r.tag!==void 0){let k=r.tag.trim();if(!k||k.length>$_)return b("HOST_REJECTED",`Notification tag must contain 1 to ${$_} characters.`);x.tag=k}if(r.showWhenFocused!==void 0)x.showWhenFocused=r.showWhenFocused;let n=await o({channel:X,v:I,type:"notify",id:p(),payload:x});if(!jx(n))return b("HOST_REJECTED","Host did not return a notification result.");return n}});var mx=/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;var B1=new Set(["prototype","constructor"]),vc=(o)=>o!==null&&o!==void 0&&Object(o)!==o&&String(o)===o,N_=(o)=>o===!0||o===!1,l1=(o)=>vc(o)||Number.isFinite(o)||N_(o);var Nb=(o)=>vc(o)&&mx.test(o)&&!B1.has(o);var qx=(o)=>{if(o===null||o===void 0||Array.isArray(o)||Object(o)!==o)return!1;let p=Object.getPrototypeOf(o);return p===null||p===Object.prototype},Mb=(o)=>{if(!qx(o))return!1;let p=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,b])=>b.enumerable);if(p.length>32)return!1;if(!p.every(([b,c])=>("value"in c)&&Nb(b)&&l1(c.value)))return!1;return new TextEncoder().encode(JSON.stringify(o)).byteLength<=65536},M_=(o)=>{if(!qx(o))return!1;let p=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,b])=>b.enumerable);for(let[b,c]of p){if(!("value"in c))return!1;if(b==="options"){if(c.value!==void 0&&!Mb(c.value))return!1}else if(b==="unset"){if(c.value!==void 0){if(!Array.isArray(c.value)||c.value.length>32)return!1;if(!c.value.every((r)=>vc(r)&&Nb(r)))return!1}}else if(b==="replace"){if(c.value!==void 0&&!N_(c.value))return!1}else return!1}return!0},v1=(o)=>Array.isArray(o)&&o.length<=32&&o.every((p)=>vc(p)&&Nb(p)),ec=(o)=>Boolean(o&&"kind"in o&&o.kind==="opencode-plugin-options"&&Mb(o.options)&&v1(o.secretsSet)&&(o.applied===void 0||N_(o.applied)));var Bx={channel:X,v:I},lx=(o)=>o.applied===void 0?{options:o.options,secretsSet:o.secretsSet}:{options:o.options,secretsSet:o.secretsSet,applied:o.applied},e1=(o)=>{if(Array.isArray(o))return!1;let p=Object.getPrototypeOf(o);return p===null||p===Object.prototype},oa=(o)=>Object(o)!==o&&String(o)===o,vx=({send:o,nextId:p,refuse:b,hostSupportsOptions:c,emit:r})=>{let _=new Set,x=null;return{calls:{getOpenCodePluginOptions:async()=>{if(!c())return b("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");let k=await o({...Bx,type:"opencode-plugin-options-get",id:p()});if(!ec(k))return b("HOST_REJECTED","Host did not return OpenCode plugin options.");return lx(k)},setOpenCodePluginOptions:async(k,f)=>{if(!c())return b("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");if(!Mb(k))return b("HOST_REJECTED","Plugin options must be a bounded JSON object with safe keys.");let h={options:k};if(f!==void 0){if(f===null||Object(f)!==f||!e1(f))return b("HOST_REJECTED","Plugin options update settings must be a plain object.");let S=Object.entries(Object.getOwnPropertyDescriptors(f)).filter(([,E])=>E.enumerable);for(let[E,C]of S)if(!("value"in C)||E!=="unset"&&E!=="replace")return b("HOST_REJECTED","Plugin options update only supports unset and replace.");if(f.unset!==void 0)h.unset=f.unset;if(f.replace!==void 0)h.replace=f.replace}if(!M_(h))return b("HOST_REJECTED","Plugin options update is invalid.");let O=await o({...Bx,type:"opencode-plugin-options-set",id:p(),payload:h});if(!ec(O))return b("HOST_REJECTED","Host did not return updated OpenCode plugin options.");return lx(O)},onOpenCodePluginOptions:(k)=>{if(_.add(k),x)k(x);return()=>{_.delete(k)}}},push:({payload:k})=>{if(!Mb(k.options)||!Array.isArray(k.secretsSet)||!k.secretsSet.every((h)=>oa(h)&&Nb(h)))return;let f=k.applied===void 0?{options:k.options,secretsSet:k.secretsSet}:{options:k.options,secretsSet:k.secretsSet,applied:k.applied};x=f,r(_,f)},dispose:()=>{_.clear(),x=null}}};var ex=(o,p)=>{let b=(r)=>{o.add(r);let _=p();if(_)r(_);return()=>{o.delete(r)}};return{onReady:b,onLocale:(r)=>{let _=null;return b((x)=>{if(x.locale===_)return;_=x.locale,r(x.locale)})}}};var on=/^[A-Za-z0-9_-]{1,80}$/;var pn=["left","right","top","bottom"];var bn=(o,p=0,b={remaining:16000})=>{if(--b.remaining<0||p>=32)return!1;if(o===null)return!0;let c=Array.isArray(o)?o:Object(o)===o?Object.values(o):[];for(let r of c)if(!bn(r,p+1,b))return!1;return!0},P_=(o)=>{if(o===null||o===!0||o===!1)return!0;if(Array.isArray(o))return Object.keys(o).every((p)=>/^(0|[1-9]\d*)$/.test(p)&&Number(p)<o.length)&&o.every(P_);if(Object(o)===o){let p=Object.getPrototypeOf(o);return(p===null||p===Object.prototype)&&Object.values(o).every(P_)}return String(o)===o||Number.isFinite(o)},X_=(o)=>{try{if(String(o.id)!==o.id||!on.test(o.id)||!Number.isFinite(o.anchor.x)||Math.abs(o.anchor.x)>1e5||!Number.isFinite(o.anchor.y)||Math.abs(o.anchor.y)>1e5||!Number.isFinite(o.anchor.width)||!Number.isFinite(o.anchor.height)||o.anchor.width<=0||o.anchor.height<=0||o.anchor.width>1e5||o.anchor.height>1e5||!Number.isInteger(o.width)||o.width<160||o.width>640||!Number.isInteger(o.height)||o.height<48||o.height>480||o.side!==void 0&&!pn.includes(o.side)||o.focus!==void 0&&o.focus!==!0&&o.focus!==!1||!bn(o.data)||!P_(o.data))return!1;return JSON.stringify(o.data).length<=16000}catch{return!1}},I_=(o)=>o?.surface==="block"&&o.block?.placement==="popover"?o.block.name:null,cn=(o,p)=>(b)=>{if(!("key"in b)||b.key!=="Escape")return;let c=o(),r=c?.surface==="popover"?c.popover?.id:I_(c);if(!r)return;b.preventDefault(),p(r)};var rn=/^[0-9a-f]{7,64}$/i,_n=(o)=>rn.test(o),u_=255,xn=(o,p,b)=>({openSurface:(c,r)=>o({channel:X,v:I,type:"open-surface",id:p(),payload:r===void 0?{surfaceId:c}:{surfaceId:c,options:r}}),openCommit:(c)=>_n(c)?o({channel:X,v:I,type:"open-commit",id:p(),payload:{sha:c}}):b("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:c})=>{let r=c.trim();if(!r||r.length>u_)return b(`Base must contain 1 to ${u_} characters.`);return o({channel:X,v:I,type:"open-walkthrough",id:p(),payload:{base:r}})}});var pa=(o)=>o<=31||o>=127&&o<=159||o===1564||o===8206||o===8207||o>=8234&&o<=8238||o>=8294&&o<=8297,nn=(o)=>{if(o===void 0||String(o)!==o)return;let p="";for(let c=0;c<o.length;c+=1){let r=o.charCodeAt(c);p+=pa(r)?" ":o[c]}let b=p.replace(/\s+/g," ").trim().slice(0,200).trim();return b.length>0?b:void 0},fn=(o)=>{if(!o.dirty)return{dirty:!1};let p=nn(o.reason);return p?{dirty:!0,reason:p}:{dirty:!0}},an=(o)=>{let p=null,b=null,c=(r)=>{if(!o.canPost()||!o.isSupported())return;if(b&&b.dirty===r.dirty&&b.reason===r.reason)return;b={dirty:r.dirty,reason:r.reason},o.post({...o.envelope,type:"page-dirty",payload:r})};return{report:(r)=>{if(!o.canPost()||!r||r.dirty!==!0&&r.dirty!==!1)return;let _=fn(r);if(!o.hasReady()){p=_;return}c(_)},onReady:(r)=>{if(!r){p=null,b=null;return}if(p!==null){let _=p;p=null,c(_)}},dispose:()=>{p=null,b=null}}};var W_=2000;var Tn=["file","directory","other","missing"],z_=(o)=>Boolean(o&&"sessionId"in o),H_=(o)=>Boolean(o&&"sent"in o&&!("sessionId"in o));var or=500,pr=32000,hn=16000,On=128,En=200,br=2000,An=16000,Sn=80,Un=200,gn=16000;var Rn=2000;var V_=20000,cr=1024,rr=2000000;var _r=64000,xr=8000,K_=4000;var D_=960000;var wn=999,Cn=1e4,cc=500,nr=1024,t_=512,fr=2048,rc=32,y_=120000,Gn=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","TOO_MANY_NOTIFICATIONS","UNSUPPORTED"],$n=["stopped","starting","ready","failed"],ba=new Set(Gn),Nn=(o)=>ba.has(o),Mn=(o)=>o&&Nn(o)?o:"HOST_REJECTED",Pb=(o)=>{if(o===void 0)return!1;if(o===null||o===!0||o===!1)return!0;if(String(o)===o)return!0;if(Number(o)===o)return Number.isFinite(o);if(Array.isArray(o))return o.every(Pb);if(Object(o)===o)return Object.values(o).every(Pb);return!1},Pn=(o)=>Pb(o)&&JSON.stringify(o).length<=gn,kn=(o)=>o?.trim().slice(0,Un)??"",cb=(o)=>{let p=o.id.trim().slice(0,On),b=o.title.trim().slice(0,En),c=o.url.trim().slice(0,br),r=o.text?.trim().slice(0,An),_=o.author?.trim().slice(0,Sn),x=o.kind==="pull"?"pull":"issue",n={providerId:o.providerId.trim(),id:p,title:b||p,url:c,kind:x};if(r)n.text=r;if(_)n.author=_;if(x==="pull"){let k=kn(o.branches?.head),f=kn(o.branches?.base);if(k&&f)n.branches={head:k,base:f}}if(Pn(o.data))n.data=o.data;return n},Y_=(o)=>{let p=cb(o);if(o.projectId)p.projectId=o.projectId;if(o.navigation)p.navigation=o.navigation;if(o.worktree)p.worktree=o.worktree;return p},J_=(o)=>{let p={text:o.text.trim().slice(0,hn)};if(o.send)p.send=!0;return p},F_=(o)=>{if(o===null||!Number.isFinite(o))return null;return Math.min(wn,Math.max(0,Math.round(o)))},Z_=(o)=>{if(!Number.isFinite(o))return 0;return Math.min(Cn,Math.max(0,Math.ceil(o)))};var Xb=(o)=>o.length>0&&o.length<=cr&&!o.includes("\x00")&&!o.includes("\\");var _c=(o)=>{if(!o.startsWith("/")||o.includes("\x00")||o.includes("\\")||o.includes("://"))return!1;if(o.length>Rn)return!1;return!o.split("/").some((b)=>b==="."||b==="..")},ca=new Set($n),Q_=(o)=>Boolean(o&&"status"in o&&ca.has(String(o.status))&&!("body"in o)),d_=(o)=>Boolean(o&&"content"in o&&String(o.content)===o.content),j_=(o)=>Boolean(o&&"written"in o&&o.written===!0),s_=(o)=>Boolean(o&&"entries"in o&&Array.isArray(o.entries)),ra=new Set(Tn),m_=(o)=>Boolean(o&&"kind"in o&&"size"in o&&ra.has(String(o.kind))&&Number.isFinite(o.size)),q_=(o)=>Boolean(o&&"text"in o&&String(o.text)===o.text&&!("status"in o)),_a=new Set(["workspace","shells","knowledge","workflow-runs","ready","directory","session","connection","settings","opencode-plugin-options","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),xa=(o)=>Object(o)===o?o:null,L_=(o)=>String(o)===o&&o.length>0,na=(o)=>{if(!L_(o.id))return null;if(o.ok===!0){let p={channel:X,v:I,type:"result",id:o.id,ok:!0};if(Object(o.payload)===o.payload)p.payload=o.payload;return p}if(o.ok===!1&&L_(o.error))return{channel:X,v:I,type:"result",id:o.id,ok:!1,error:o.error,code:Mn(L_(o.code)?o.code:void 0)};return null},B_=(o)=>{let p=xa(o);if(!p||p.channel!==X||p.v!==I)return null;if(p.type==="result")return na(p);if(!_a.has(String(p.type))||Object(p.payload)!==p.payload)return null;return p};var Xn=(o,p,b,c)=>{let r={channel:X,v:I},_=(n)=>n!==void 0&&(!n.trim()||n.length>1024),x=()=>b("UNSUPPORTED","This OpenChamber cannot target a session or remove a link.");return{sessionLink:(n)=>{if(_(n.sessionId))return b("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(n.sessionId!==void 0&&!c())return x();return o({...r,type:"session-link",id:p(),payload:{...cb(n),sessionId:n.sessionId}})},sessionUnlink:({url:n,sessionId:k})=>{if(_(k))return b("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(!c())return x();let f=n.trim().slice(0,br);if(!f)return b("BAD_PATH","A link URL is required.");return o({...r,type:"session-unlink",id:p(),payload:{url:f,sessionId:k}})}}};var l_=67108864,In=300000,ar=(o)=>Boolean(o&&"status"in o&&"body"in o&&Number.isInteger(o.status)),un=(o)=>Boolean(o&&"status"in o&&"bytes"in o&&Number.isInteger(o.status)&&o.bytes instanceof Uint8Array),Ln=(o,p,b,c,r)=>{async function _(x){if(!_c(x.path))return c();let n=x.responseType==="bytes",k=x.bytes!==void 0||n;if(k&&!r())return b("UNSUPPORTED","This OpenChamber cannot move bytes between a panel and its service.");if(x.bytes!==void 0){if(!(x.bytes instanceof Uint8Array)||x.body!==void 0||x.method==="GET")return b("HOST_REJECTED","Send bytes as a Uint8Array, without a body, on a method other than GET.");if(x.bytes.byteLength>l_)return b("FILE_TOO_LARGE",`Bytes are over ${l_}.`)}let f={channel:X,v:I,type:"service-request",id:p(),payload:x},h=await(k?o(f,In):o(f));if(n){if(un(h))return h}else if(ar(h))return h;return b("HOST_REJECTED","Host service request result was empty.")}return _};var Wn=(o)=>{if(!o||Object(o)!==o)return!1;let p=o;if(p.kind==="image"){let b=String(p.mime),c=String(p.dataUrl),r=p.background===null?null:String(p.background);return b===p.mime&&b.length>0&&c===p.dataUrl&&c.startsWith("data:")&&(r===null||r===p.background)}if(p.kind==="symbol"){let b=String(p.symbol),c=p.color===null?null:String(p.color);return b===p.symbol&&b.length>0&&(c===null||c===p.color)}return!1};var zn=(o,p,b,c)=>{let r={channel:X,v:I},_=async(x)=>{if(x.kind!=="projects")b(x.projectId);let n=await o({...r,type:"workspace-read",id:p(),payload:x});if(!n||!("kind"in n)||!("state"in n)||n.kind!==x.kind)return c("Host did not return workspace data.");return n};return{listProjects:async()=>{let x=await _({kind:"projects"});if(x.kind!=="projects")return c("Expected projects.");return x},getProjectIcon:async(x)=>{b(x);let n=await o({...r,type:"project-icon",id:p(),payload:{projectId:x}});if(!Wn(n))return c("Host did not return a project icon.");return n},listWorktrees:async(x)=>{let n=await _({kind:"worktrees",projectId:x});if(n.kind!=="worktrees")return c("Expected worktrees.");return n},listSessions:async(x)=>{let n=await _({kind:"sessions",projectId:x});if(n.kind!=="sessions")return c("Expected sessions.");return n}}};var Ib={channel:X,v:I},v_=(o)=>Number.isSafeInteger(o)&&o>=0,Hn=(o)=>Array.isArray(o.plans)&&Array.isArray(o.todos)&&v_(o.plansTotal)&&v_(o.todosTotal)&&(o.complete===!0||o.complete===!1)&&["ready","loading","error"].includes(o.state),Vn=({send:o,post:p,nextId:b,isDisposed:c,emit:r})=>{let _=new Map;return{calls:{listKnowledge:async(n,k)=>{po(n,dp);let{plansOffset:f,todosOffset:h}=k??{};if([f,h].some((S)=>S!==void 0&&!v_(S)))throw new U("HOST_REJECTED","Knowledge offsets must be non-negative safe integers.");let O=await o({...Ib,type:"knowledge-list",id:b(),payload:{projectId:n,plansOffset:f,todosOffset:h}});if(!O||!("kind"in O)||O.kind!=="knowledge"||O.projectId!==n||!Hn(O))throw new U("HOST_REJECTED","Host did not return project knowledge.");return O},onKnowledge:async(n,k)=>{po(n,dp);let f=b(),h=()=>{if(!_.delete(f)||c())return;p({...Ib,type:"knowledge-unsubscribe",id:b(),payload:{subscriptionId:f}})};_.set(f,(O)=>{if(O?.kind==="knowledge"&&O.projectId===n&&Hn(O))k(O)});try{await o({...Ib,type:"knowledge-subscribe",id:b(),payload:{subscriptionId:f,projectId:n}})}catch(O){throw h(),O}return h},readKnowledgePlan:async(n,k)=>{po(n,dp),po(k,dp);let f=await o({...Ib,type:"knowledge-read-plan",id:b(),payload:{projectId:n,planId:k}});if(!f||!("id"in f)||f.id!==k||!("title"in f)||String(f.title)!==f.title||!("body"in f)||String(f.body)!==f.body)throw new U("HOST_REJECTED","Host did not return a project plan.");return{id:f.id,title:f.title,body:f.body}},openKnowledgePlan:async(n,k)=>{po(n,dp),po(k,dp),await o({...Ib,type:"knowledge-open-plan",id:b(),payload:{projectId:n,planId:k}})}},push:({payload:n})=>{let k=_.get(n.subscriptionId);if(k)r([k],n.snapshot)},dispose:()=>{for(let n of _.keys())p({...Ib,type:"knowledge-unsubscribe",id:b(),payload:{subscriptionId:n}});_.clear()}}};var kr={channel:X,v:I},Kn=(o,p)=>Boolean(o&&"kind"in o&&o.kind==="workflow-runs"&&o.sessionId===p&&Array.isArray(o.runs)&&Number.isSafeInteger(o.runsTotal)&&o.runsTotal>=0&&(o.complete===!0||o.complete===!1)&&["loading","ready","error","unavailable"].includes(o.state)),Dn=({send:o,post:p,nextId:b,isDisposed:c,emit:r})=>{let _=new Map,x=(k)=>p({...kr,type:"workflow-runs-unsubscribe",id:b(),payload:{subscriptionId:k}});return{calls:{listWorkflowRuns:async(k,f)=>{po(k,bc);let{runsOffset:h}=f??{};if(h!==void 0&&(!Number.isSafeInteger(h)||h<0))throw new U("HOST_REJECTED","Workflow run offset must be a non-negative safe integer.");let O=await o({...kr,type:"workflow-runs-list",id:b(),payload:{sessionId:k,runsOffset:h}});if(!Kn(O,k))throw new U("HOST_REJECTED","Host did not return workflow runs for that session.");return O},onWorkflowRuns:async(k,f)=>{po(k,bc);let h=b(),O=()=>{if(_.delete(h)&&!c())x(h)};_.set(h,{sessionId:k,listener:f});try{await o({...kr,type:"workflow-runs-subscribe",id:b(),payload:{subscriptionId:h,sessionId:k}})}catch(S){throw O(),S}return O},openWorkflowRun:async(k,f)=>{po(k,bc),po(f,bc),await o({...kr,type:"workflow-run-open",id:b(),payload:{sessionId:k,runId:f}})}},push:({payload:k})=>{let f=_.get(k.subscriptionId);if(!f||!Kn(k.snapshot,f.sessionId))return;if(k.terminal===!0)_.delete(k.subscriptionId);r([f.listener],k.snapshot)},dispose:()=>{for(let k of _.keys())x(k);_.clear()}}};var tn=(o)=>{let p=Vn(o),b=Dn(o);return{calls:{...p.calls,...b.calls},push:(c)=>{if(c.type==="knowledge")p.push(c);else b.push(c)},dispose:()=>{p.dispose(),b.dispose()}}};var rb=100,yn=20,Yn=128,Jn=1024;var fa=(o)=>o==="any"||o==="me"||o==="created",aa=(o)=>o==="all"||o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",o0=(o,p,b)=>{let c=o.trim();if(!c||c.length>p)throw new U("HOST_REJECTED",`${b} must contain 1 to ${p} characters.`);return c},e_=(o,p,b)=>o===void 0?void 0:o0(o,p,b),ka=(o)=>{let p={},b=e_(o.query,t_,"Query");if(b!==void 0)p.query=b;let c=e_(o.cursor,fr,"Cursor");if(c!==void 0)p.cursor=c;let r=e_(o.state,rc,"State filter");if(r!==void 0)p.state=r;if(o.people!==void 0){if(!fa(o.people))throw new U("HOST_REJECTED",`Unknown people filter: ${String(o.people)}`);p.people=o.people}if(o.priority!==void 0){if(!aa(o.priority))throw new U("HOST_REJECTED",`Unknown priority filter: ${String(o.priority)}`);p.priority=o.priority}if(o.containerId===null)p.containerId=null;else if(o.containerId!==void 0)p.containerId=o0(o.containerId,nr,"Container id");return p},Ta=(o)=>o==="triage"||o==="backlog"||o==="todo"||o==="in-progress"||o==="done"||o==="canceled",ha=(o)=>o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",ia=(o)=>o==="project"||o==="board"||o==="sprint",$o=(o,p)=>String(o)===o&&o.length>=1&&o.length<=p,xc=(o,p)=>String(o)===o&&o.length<=p,Wp=(o,p)=>o===null||o===void 0||xc(o,p),Oa=(o)=>$o(o,2048)&&/^https?:\/\//i.test(o)&&URL.canParse(o),Fn=(o)=>Object(o)===o&&!Array.isArray(o)&&Wp(o.name,256)&&Wp(o.avatarUrl,2048),Ea=(o)=>Object(o)===o&&!Array.isArray(o)&&(o.id===null||$o(o.id,1024))&&xc(o.name,256)&&(o.category===null||Ta(o.category)),Aa=(o)=>Object(o)===o&&!Array.isArray(o)&&$o(o.id,1024)&&$o(o.name,256)&&Wp(o.color,32),Sa=(o)=>Object(o)===o&&!Array.isArray(o)&&$o(o.id,1024)&&$o(o.label,Yn)&&xc(o.value,Jn),Ua=(o)=>Object(o)===o&&!Array.isArray(o)&&Number.isInteger(o.total)&&o.total>=0&&Number.isInteger(o.done)&&o.done>=0&&(o.more===!0||o.more===!1),ga=(o)=>Object(o)===o&&!Array.isArray(o)&&$o(o.id,1024)&&Wp(o.key,64)&&$o(o.name,256),Ra=(o)=>Object(o)===o&&!Array.isArray(o)&&$o(o.id,1024)&&Wp(o.key,64)&&$o(o.name,256)&&(o.kind===void 0||ia(o.kind))&&(o.parent===void 0||o.parent===null||ga(o.parent)),Tr=(o)=>Object(o)===o&&!Array.isArray(o)&&$o(o.provider,256)&&$o(o.id,1024)&&$o(o.identifier,128)&&xc(o.title,4096)&&Oa(o.url)&&(o.state===null||Ea(o.state))&&(o.priority===void 0||o.priority===null||ha(o.priority))&&(o.labels===void 0||Array.isArray(o.labels)&&o.labels.length<=rb&&o.labels.every(Aa))&&(o.fields===void 0||Array.isArray(o.fields)&&o.fields.length<=yn&&o.fields.every(Sa))&&(o.assignee===void 0||o.assignee===null||Fn(o.assignee))&&(o.container===void 0||o.container===null||Ra(o.container))&&(o.progress===void 0||o.progress===null||Ua(o.progress))&&Wp(o.updatedAt,64)&&(o.parent===void 0||o.parent===null||Tr(o.parent)),wa=(o)=>Object(o)===o&&!Array.isArray(o)&&$o(o.id,1024)&&xc(o.body,65536)&&Wp(o.createdAt,64)&&(o.author===null||Fn(o.author)),Ca=(o)=>Tr(o)&&Wp(o.description,262144)&&(o.comments===void 0||Array.isArray(o.comments)&&o.comments.length<=rb&&o.comments.every(wa))&&(o.children===void 0||Array.isArray(o.children)&&o.children.length<=rb&&o.children.every(Tr))&&(o.childrenMore===void 0||o.childrenMore===!0||o.childrenMore===!1),Ga=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&Array.isArray(o.items)&&o.items.length<=rb&&o.items.every(Tr)&&Wp(o.cursor,fr)&&(o.hasMore===!0||o.hasMore===!1)},$a=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&(o.item===null||Ca(o.item))},Na=(o)=>Object(o)===o&&!Array.isArray(o)&&$o(o.name,256)&&Array.isArray(o.stateFilters)&&o.stateFilters.length<=rc&&o.stateFilters.every((p)=>$o(p,rc))&&(o.people===!0||o.people===!1)&&(o.priority===!0||o.priority===!1),Zn=(o,p)=>{if(!o||!("op"in o)||!("result"in o)||p!==void 0&&o.op!==p)return!1;if(o.op==="list")return Ga(o.result);if(o.op==="get")return $a(o.result);if(o.op==="filters")return Na(o.result);return!1},p0=({envelope:o,nextId:p,send:b})=>{let c=async(r)=>{let _=await b({...o,type:"tracker",id:p(),payload:r});if(!Zn(_,r.op))throw new U("HOST_REJECTED","Host did not return tracker data.");return _};return{list:async(r={})=>{let _=await c({op:"list",options:ka(r)});if(_.op!=="list")throw new U("HOST_REJECTED","Host did not return tracker items.");return _.result},get:async(r)=>{let _=await c({op:"get",id:o0(r,nr,"Item id")});if(_.op!=="get")throw new U("HOST_REJECTED","Host did not return the tracker item.");return _.result},filters:async()=>{let r=await c({op:"filters"});if(r.op!=="filters")throw new U("HOST_REJECTED","Host did not return tracker filters.");return r.result}}};var Ma=(o)=>("key"in o)&&("metaKey"in o)&&("ctrlKey"in o),Pa=(o)=>(o.metaKey||o.ctrlKey)&&!o.altKey&&!o.shiftKey&&o.key.toLowerCase()==="s",Qn=()=>Promise.reject(new U("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),hr=()=>Promise.reject(new U("BAD_PATH",`File path must be 1 to ${cr} characters without NUL or backslash.`)),ir=(o)=>{if(o===void 0)return;if(Object(o)!==o||Array.isArray(o)||o.scope!==void 0&&o.scope!=="instance"&&o.scope!=="device")throw new U("HOST_REJECTED",'Storage scope must be "instance" or "device".');return o.scope==="device"?"device":void 0},L=(o)=>{return o.value+=1,`oc-${o.value}`},b0=(o={})=>{let p=o.target??("window"in globalThis?window:null);if(!p)throw new U("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let b=o.acceptSource??((a)=>a===p.parent),c=o.requestTimeoutMs??V_,r=o.trackerTimeoutMs??y_,_=new Set,x=new Set,n=new Set,k=new Set,f=new Set,h=new Set,O=new Set,S=new Set,E=new Set,C=new Set,M=new Set,W=new Set,Q=[],v=null,D=null,y=new Set,s=new Set,xo=null,wo=null,ao=!1,m=new Map,Ao=new Map,V=new Map,F=!1,R={value:0},g=null,Co=null,hp=!1,ip=!1,Op=null,Qp=(a)=>{if(!a)return null;return{sessionId:a.id,phase:a.busy?"started":"completed"}},bo=(a)=>{p.parent.postMessage(a,"*")},Lp=()=>{if(F||p.parent===p||W.size===0||g?.features?.lateGenerateResults!==!0)return;bo({channel:X,v:I,type:"generate-late-listen"})},d=(a,i)=>{for(let N of a)try{N(i)}catch(P){console.error(P)}},Yo=(a)=>{if(!(a instanceof MessageEvent))return;if(!b(a.source))return;let i=B_(a.data);if(!i)return;if(i.type==="workspace"){let P=Ao.get(i.payload.subscriptionId);if(P)d([P],i.payload.snapshot);return}if(i.type==="shells"){let P=V.get(i.payload.subscriptionId);if(P)d([P],i.payload.snapshot);return}if(i.type==="knowledge"||i.type==="workflow-runs")return O_.push(i);if(i.type==="opencode-plugin-options")return E_.push(i);if(i.type==="microphone-audio"||i.type==="microphone-ended"){h_.handleMessage(i);return}if(i.type==="ready"){if(g=i.payload,Co=Qp(i.payload.session),T_.onReady(i.payload.features?.pageDirtyGuard===!0),d(_,i.payload),d(x,i.payload.directory),d(n,i.payload.session),Co)d(k,Co);if(d(f,i.payload.connection),d(h,i.payload.settings),d(O,i.payload.item),i.payload.block)d(S,i.payload.block);Lp();return}if(i.type==="service-event"){d(E,i.payload);return}if(i.type==="generate-late"){if(W.size===0)Q.push(i.payload);else d(W,i.payload);return}if(i.type==="directory"){if(g)g={...g,directory:i.payload.directory};d(x,i.payload.directory);return}if(i.type==="session"){if(g)g={...g,session:i.payload.session};if(!i.payload.session)Co=null;else if(Co?.sessionId!==i.payload.session.id)Co=Qp(i.payload.session);d(n,i.payload.session);return}if(i.type==="session-lifecycle"){Co=i.payload,d(k,i.payload);return}if(i.type==="connection"){if(g)g={...g,connection:i.payload.connection};d(f,i.payload.connection);return}if(i.type==="settings"){if(g)g={...g,settings:i.payload.settings};d(h,i.payload.settings);return}if(i.type==="item"){if(g)g={...g,item:i.payload.item};d(O,i.payload.item);let P=a.ports[0];P?.postMessage(null),P?.close();return}if(i.type==="status-control-event"){d(C,i.payload);return}if(i.type==="popover-closed"){d(M,i.payload);return}if(i.type==="action"){let P=(l)=>{if(!F)bo({channel:X,v:I,type:"action-result",id:i.id,payload:l})},oo=D;if(!oo){P({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>oo(i.payload)).then(()=>P({ok:!0}),(l)=>{let ko=(l instanceof Error?l.message:String(l)).trim();P({ok:!1,error:(ko||"Action failed.").slice(0,cc)})});return}if(i.type==="file-open"){let P=i.payload;if(wo&&Yx(wo,P))return;wo=P,d(y,i.payload);return}if(i.type==="file-saved"){d(s,i.payload.version);return}if(i.type==="file-snapshot"){let P=(ko)=>{if(!F)bo({channel:X,v:I,type:"file-snapshot-result",id:i.id,payload:ko})},oo=(ko)=>P({error:(ko.trim()||"Could not read the edited file.").slice(0,cc)}),l=xo;if(!l){oo("This extension does not edit files.");return}Promise.resolve().then(()=>l(i.payload.purpose)).then((ko)=>{if(R_(ko)>Bc){oo(`The file is over ${Bc} ${"bytes"in ko?"bytes":"characters"}.`);return}if(ko.version.length>lc){oo(`The snapshot version is over ${lc} characters.`);return}P({snapshot:"bytes"in ko?{bytes:ko.bytes,version:ko.version}:{content:ko.content,version:ko.version}})},(ko)=>oo(ko instanceof Error?ko.message:String(ko)));return}if(i.type==="resolve"){let P=(l)=>{bo({channel:X,v:I,type:"resolve-result",id:i.id,payload:l})},oo=v;if(!oo){P({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>oo(i.payload)).then((l)=>P({item:l?cb(l):null}),(l)=>{let ko=(l instanceof Error?l.message:String(l)).trim();P({error:(ko||"Command failed.").slice(0,cc)})});return}let N=m.get(i.id);if(!N)return;if(clearTimeout(N.timer),m.delete(i.id),i.ok){N.resolve(i.payload);return}N.reject(new U(i.code,i.error))},no=(a,i=c)=>{if(F||p.parent===p)return Promise.reject(new U("HOST_UNAVAILABLE","No host frame. This page is not in an iframe."));return new Promise((N,P)=>{let oo=setTimeout(()=>{m.delete(a.id),P(new U("HOST_TIMEOUT","Host did not answer in time."))},i);m.set(a.id,{resolve:N,reject:P,timer:oo}),bo(a)})},fo=(a)=>no(a).then(()=>{return}),e={channel:X,v:I},Zc=(a)=>{if(!F&&p.parent!==p)bo(a)},T_=an({envelope:e,canPost:()=>!F&&p.parent!==p,hasReady:()=>g!==null,isSupported:()=>g?.features?.pageDirtyGuard===!0,post:Zc}),Ux=()=>Zc({...e,type:"file-save"}),h_=ux({isEnabled:()=>g?.features?.microphone===!0,envelope:e,nextId:()=>L(R),send:no,postClose:()=>{if(!F&&p.parent!==p)bo({...e,type:"microphone-close",id:L(R)})}}),gx=(a)=>{if(!Ma(a)||!Pa(a))return;a.preventDefault(),Ux()},Rx=cn(()=>g,(a)=>{$x(a,"escape").catch(()=>{return})}),Qc=()=>{let a=g?.surface==="popover"?g.popover:void 0;if(!a)return;let i=hp||ip;if(Op===i)return;Op=i,Nx(a.id,i).catch(()=>{return})},dc=()=>{if(g?.surface!=="popover"||hp)return;hp=!0,Qc()},wx=(a)=>{if(g?.surface!=="popover"||a.relatedTarget!==null||!hp)return;hp=!1,Qc()},Cx=()=>{if(g?.surface!=="popover"||ip)return;ip=!0,Qc()},Gx=()=>{if(g?.surface!=="popover"||!ip)return;ip=!1,Qc()},i_=async(a,i)=>{if(a.kind!=="projects")po(a.projectId);let N=L(R);Ao.set(N,i);try{await fo({...e,type:"workspace-subscribe",id:L(R),payload:{subscriptionId:N,query:a}})}catch(P){if(Ao.delete(N),!F)bo({...e,type:"workspace-unsubscribe",id:L(R),payload:{subscriptionId:N}});throw P}return()=>{if(!Ao.delete(N)||F)return;bo({...e,type:"workspace-unsubscribe",id:L(R),payload:{subscriptionId:N}})}},V1=async(a,i)=>{if(a.kind==="session")po(a.sessionId);if(a.kind==="project")po(a.projectId);let N=L(R);V.set(N,i);try{await fo({...e,type:"shells-subscribe",id:L(R),payload:{subscriptionId:N,scope:a}})}catch(P){if(V.delete(N),!F)bo({...e,type:"shells-unsubscribe",id:L(R),payload:{subscriptionId:N}});throw P}return()=>{if(!V.delete(N)||F)return;bo({...e,type:"shells-unsubscribe",id:L(R),payload:{subscriptionId:N}})}},jc=async(a)=>{if("key"in a&&(a.key.length===0||a.key.length>S_))throw new U("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(a.op==="set"&&!Pb(a.value))throw new U("HOST_REJECTED","Storage values must be JSON.");if(a.op==="set"&&new TextEncoder().encode(JSON.stringify(a.value)).length>U_)throw new U("HOST_REJECTED","Storage value exceeds 64 KiB.");if(a.scope==="device"&&g?.features?.deviceStorage!==!0)throw new U("UNSUPPORTED","This host does not support device storage.");let i=await no({...e,type:"storage",id:L(R),payload:a});if(!i||!("storage"in i)||i.op!==a.op)throw new U("HOST_REJECTED","Host did not return storage data.");return i},$x=(a,i)=>g?.features?.popovers!==!0&&!(g?.surface==="popover"&&g.popover?.id===a)&&I_(g)!==a?Promise.reject(new U("UNSUPPORTED","This host does not support popovers.")):fo({...e,type:"popover-close",id:L(R),payload:i?{id:a,reason:i}:{id:a}}),Nx=(a,i)=>g?.features?.popovers!==!0&&!(g?.surface==="popover"&&g.popover?.id===a)?Promise.reject(new U("UNSUPPORTED","This host does not support popovers.")):fo({...e,type:"popover-anchor",id:L(R),payload:{id:a,active:i}}),O_=tn({send:no,post:bo,emit:d,nextId:()=>L(R),isDisposed:()=>F}),E_=vx({send:no,emit:d,nextId:()=>L(R),refuse:(a,i)=>Promise.reject(new U(a,i)),hostSupportsOptions:()=>g?.features?.opencodePluginOptions===!0});return p.addEventListener("message",Yo),bo({...e,type:"hello"}),p.addEventListener("keydown",Rx,!0),p.addEventListener("pointerover",dc),p.addEventListener("pointermove",dc),p.addEventListener("pointerout",wx),p.addEventListener("focus",Cx),p.addEventListener("blur",Gx),{onAction:(a)=>{return D=a,()=>{if(D===a)D=null}},...zn(no,()=>L(R),po,(a)=>Promise.reject(new U("HOST_REJECTED",a))),onProjects:(a)=>i_({kind:"projects"},(i)=>{if(i.kind==="projects")a(i)}),onWorktrees:(a,i)=>i_({kind:"worktrees",projectId:a},(N)=>{if(N.kind==="worktrees")i(N)}),onSessions:(a,i)=>i_({kind:"sessions",projectId:a},(N)=>{if(N.kind==="sessions")i(N)}),onRunningShells:(a,i)=>V1(a,i),...O_.calls,readShellOutput:async(a,i)=>{po(a,sc);let N=i?.cursor;if(N!==void 0&&(!Number.isInteger(N)||N<0))throw new U("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let P=i?.tailBytes;if(P!==void 0&&(!Number.isInteger(P)||P<1||P>mc))throw new U("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${mc}.`);let l=await no({...e,type:"shell-output",id:L(R),payload:{shellId:a,cursor:N,tailBytes:P}});if(!l||typeof l.output!=="string"||!Number.isFinite(l.cursor))throw new U("HOST_REJECTED","Host did not return shell output.");return l},stopShell:async(a)=>{if(po(a,sc),(await no({...e,type:"shell-stop",id:L(R),payload:{shellId:a}}))?.stopped!==!0)throw new U("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(a,i)=>{po(a),await fo({...e,type:"open-session",id:L(R),payload:{sessionId:a,messageId:i?.messageId}})},storage:{get:async(a,i)=>{let N=ir(i),P={op:"get",key:a};if(N)P.scope=N;let oo=await jc(P);return oo.op==="get"&&oo.found?oo.value:void 0},set:async(a,i,N)=>{let P=ir(N),oo={op:"set",key:a,value:i};if(P)oo.scope=P;await jc(oo)},delete:async(a,i)=>{let N=ir(i),P={op:"delete",key:a};if(N)P.scope=N;await jc(P)},keys:async(a)=>{let i=ir(a),N={op:"keys"};if(i)N.scope=i;let P=await jc(N);if(P.op!=="keys")throw new U("HOST_REJECTED","Expected storage keys.");return P.keys}},...ex(_,()=>g),onDirectory:(a)=>{if(x.add(a),g)a(g.directory);return()=>{x.delete(a)}},onSession:(a)=>{if(n.add(a),g)a(g.session);return()=>{n.delete(a)}},onSessionLifecycle:(a)=>{if(k.add(a),Co)a(Co);return()=>{k.delete(a)}},onConnection:(a)=>{if(f.add(a),g)a(g.connection);return()=>{f.delete(a)}},onSettings:(a)=>{if(h.add(a),g)a(g.settings);return()=>{h.delete(a)}},onItem:(a)=>{if(O.add(a),g)a(g.item);return()=>{O.delete(a)}},onBlock:(a)=>{if(S.add(a),g?.block)a(g.block);return()=>{S.delete(a)}},onServiceEvent:(a)=>{return E.add(a),()=>{E.delete(a)}},onStatusControl:(a)=>{return C.add(a),()=>{C.delete(a)}},onPopoverClosed:(a)=>{return M.add(a),()=>{M.delete(a)}},setStatusControls:(a)=>{if(g?.features?.statusControls!==!0)return Promise.reject(new U("UNSUPPORTED","This host does not support status controls."));if(!Vx(a))return Promise.reject(new U("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options."));return fo({...e,type:"status-controls",id:L(R),payload:{controls:a}})},openPopover:(a)=>{if(g?.features?.popovers!==!0)return Promise.reject(new U("UNSUPPORTED","This host does not support popovers."));if(!X_(a))return Promise.reject(new U("HOST_REJECTED","Popover requests need bounded geometry and JSON data."));return fo({...e,type:"popover-open",id:L(R),payload:a})},closePopover:$x,setPopoverAnchorActive:Nx,onResolve:(a)=>{return v=a,()=>{if(v===a)v=null}},toast:(a)=>{let i=a.message.trim();if(!i||i.length>or)return Promise.reject(new U("HOST_REJECTED",`Toast message must contain 1 to ${or} characters.`));if(a.copy&&a.copy!==!0&&(!a.copy.text.length||a.copy.text.length>pr))return Promise.reject(new U("HOST_REJECTED",`Toast copy text must contain 1 to ${pr} characters.`));return fo({channel:X,v:I,type:"toast",id:L(R),payload:{...a,message:i}})},openUrl:(a)=>fo({channel:X,v:I,type:"open-url",id:L(R),payload:{url:a}}),...xn(fo,()=>L(R),(a)=>Promise.reject(new U("HOST_REJECTED",a))),answerBlock:(a)=>fo({channel:X,v:I,type:"block-answer",id:L(R),payload:{text:a.trim().slice(0,W_)}}),writeClipboard:(a)=>fo({channel:X,v:I,type:"clipboard-write",id:L(R),payload:{text:a}}),compose:(a)=>fo({channel:X,v:I,type:"compose",id:L(R),payload:a}),attach:(a)=>fo({channel:X,v:I,type:"attach",id:L(R),payload:cb(a)}),startSession:async(a)=>{if(a.projectId!==void 0)po(a.projectId);let i=a.worktree;if(i&&i!==!0)if(i.kind==="existing")po(i.directory);else{if(i.name!==void 0)po(i.name,200);if(i.baseBranch!==void 0)po(i.baseBranch,200)}let N=await no({channel:X,v:I,type:"start-session",id:L(R),payload:Y_(a)},o.requestTimeoutMs??180000);if(!z_(N))throw new U("HOST_REJECTED","Host did not return a session.");return N},prompt:(a)=>no({channel:X,v:I,type:"prompt",id:L(R),payload:J_(a)}).then((i)=>{if(!H_(i))throw new U("HOST_REJECTED","Host did not return a prompt result.");return i}),...Xn(fo,()=>L(R),(a,i)=>Promise.reject(new U(a,i)),()=>g?.features?.sessionLinks===!0),...dx(no,()=>L(R),(a,i)=>Promise.reject(new U(a,i)),()=>g?.features?.modelPicker===!0),...sx(no,()=>L(R),(a,i)=>Promise.reject(new U(a,i)),()=>g?.features?.notify===!0),...Dx(fo,()=>L(R),(a,i)=>Promise.reject(new U(a,i)),()=>g?.features?.statusSummary===!0?g.statusScope:void 0),...E_.calls,close:()=>fo({channel:X,v:I,type:"close",id:L(R)}),oauthStart:()=>fo({channel:X,v:I,type:"oauth-start",id:L(R)}),oauthDisconnect:()=>fo({channel:X,v:I,type:"oauth-disconnect",id:L(R)}),request:(a)=>(_c(a.path)?no({channel:X,v:I,type:"request",id:L(R),payload:a}):Qn()).then((i)=>{if(!ar(i))throw new U("HOST_REJECTED","Host request result was empty.");return i}),serviceRequest:Ln(no,()=>L(R),(a,i)=>Promise.reject(new U(a,i)),Qn,()=>g?.features?.serviceBytes===!0),serviceStatus:()=>no({channel:X,v:I,type:"service-status",id:L(R)}).then((a)=>{if(!Q_(a))throw new U("HOST_REJECTED","Host did not return service status.");return a}),tracker:p0({envelope:e,nextId:()=>L(R),send:(a)=>no(a,r)}),readFile:(a)=>(Xb(a)?no({channel:X,v:I,type:"file-read",id:L(R),payload:{path:a}}):hr()).then((i)=>{if(!d_(i))throw new U("HOST_REJECTED","Host did not return file content.");return i}),writeFile:(a,i)=>{if(!Xb(a))return hr();if(i.length>rr)return Promise.reject(new U("FILE_TOO_LARGE",`Content is over ${rr} characters.`));return no({channel:X,v:I,type:"file-write",id:L(R),payload:{path:a,content:i}}).then((N)=>{if(!j_(N))throw new U("HOST_REJECTED","Host did not confirm the write.");return N})},listDir:(a)=>(Xb(a)?no({channel:X,v:I,type:"file-list",id:L(R),payload:{path:a}}):hr()).then((i)=>{if(!s_(i))throw new U("HOST_REJECTED","Host did not return directory entries.");return i}),stat:(a)=>(Xb(a)?no({channel:X,v:I,type:"file-stat",id:L(R),payload:{path:a}}):hr()).then((i)=>{if(!m_(i))throw new U("HOST_REJECTED","Host did not return file status.");return i}),generate:(a)=>{let i=a.prompt.trim(),N=a.system?.trim();if(i.length===0||i.length>_r)return Promise.reject(new U("HOST_REJECTED",`Prompt must be 1 to ${_r} characters.`));if(N!==void 0&&(N.length===0||N.length>xr))return Promise.reject(new U("HOST_REJECTED",`System prompt must be 1 to ${xr} characters.`));let P=a.maxOutputTokens===void 0?void 0:Math.min(K_,Math.max(1,Math.floor(a.maxOutputTokens)));if(P!==void 0&&!Number.isFinite(P))return Promise.reject(new U("HOST_REJECTED","maxOutputTokens must be a number."));let oo={prompt:i};if(N!==void 0)oo.system=N;if(P!==void 0)oo.maxOutputTokens=P;return no({channel:X,v:I,type:"generate",id:L(R),payload:oo},o.requestTimeoutMs??D_).then((l)=>{if(!q_(l))throw new U("HOST_REJECTED","Host did not return generated text.");return l})},onLateGenerateResult:(a)=>{W.add(a);for(let i of Q.splice(0))d([a],i);return Lp(),()=>{W.delete(a)}},openMicrophone:h_.open,setBadge:(a)=>fo({channel:X,v:I,type:"badge",id:L(R),payload:{count:F_(a)}}),setHeight:(a)=>fo({channel:X,v:I,type:"resize",id:L(R),payload:{height:Z_(a)}}),onFileOpen:(a)=>{if(y.add(a),!ao)ao=!0,p.addEventListener("keydown",gx,!0);if(wo)a(wo);return()=>{y.delete(a)}},onFileSnapshot:(a)=>{return xo=a,()=>{if(xo===a)xo=null}},onFileSaved:(a)=>{return s.add(a),()=>{s.delete(a)}},reportFileChange:(a)=>Zc({...e,type:"file-change",payload:{dirty:a.dirty,edited:a.edited}}),requestFileSave:Ux,reportFileUnsupported:()=>Zc({...e,type:"file-unsupported"}),reportPageDirty:T_.report,dispose:()=>{T_.dispose();for(let a of Ao.keys())bo({...e,type:"workspace-unsubscribe",id:L(R),payload:{subscriptionId:a}});Ao.clear();for(let a of V.keys())bo({...e,type:"shells-unsubscribe",id:L(R),payload:{subscriptionId:a}});if(V.clear(),O_.dispose(),E_.dispose(),h_.release(),F=!0,v=null,D=null,xo=null,y.clear(),s.clear(),ao)p.removeEventListener("keydown",gx,!0);p.removeEventListener("message",Yo),p.removeEventListener("keydown",Rx,!0),p.removeEventListener("pointerover",dc),p.removeEventListener("pointermove",dc),p.removeEventListener("pointerout",wx),p.removeEventListener("focus",Cx),p.removeEventListener("blur",Gx);for(let a of m.values())clearTimeout(a.timer),a.reject(new U("HOST_UNAVAILABLE","Host client was disposed."));m.clear(),_.clear(),x.clear(),n.clear(),k.clear(),f.clear(),h.clear(),O.clear(),S.clear(),E.clear(),C.clear(),M.clear(),W.clear(),Q.length=0}}};var dn=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var ti=new Set(dn);var jn=["none","agent","user"];var Fi=new Set(jn);var Xa=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],Ia=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],sn=(o,p)=>{p.style.colorScheme=o.mode;for(let[b,c]of Xa)p.style.setProperty(b,o.tokens[c]);for(let[b,c,r]of Ia){let _=o.tokens[r]??"";p.style.setProperty(b,_),p.style.setProperty(c,_)}p.style.setProperty("font-family",o.tokens.font),p.style.setProperty("font-size",o.tokens.fontSize??"0.875rem"),p.style.setProperty("line-height","1.45"),p.style.setProperty("color",o.tokens.foreground)},c0=(o,p)=>{if(sn(o.theme,p),p.dataset)p.dataset.ocSurface=o.surface,p.dataset.ocTheme=o.theme.mode};var ua={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg",primary:"primary","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},To=(o,p)=>`var(--${o}, var(--oc-${ua[o]}, ${p}))`,_b=To("surface-background","transparent"),nc=To("surface-elevated","transparent"),f0=To("surface-elevated-foreground","inherit"),t=To("surface-foreground","inherit"),q=To("surface-muted-foreground","gray"),Or=To("interactive-border","currentColor"),mn=To("interactive-hover","transparent"),r0=To("interactive-selection","transparent"),_0=To("interactive-selection-foreground","inherit"),Ar=To("primary","currentColor"),qn=To("primary-text","inherit"),fc=To("error-text","inherit"),La=To("font-sans","inherit"),x0=To("font-mono","monospace"),Tc=To("radius","9px"),zp=`calc(${Tc} - 2px)`,Bn=`calc(${Tc} - 4px)`,ln=(o)=>`calc(${Tc} * ${o} / 9)`,kc=(o,p,b="transparent")=>`color-mix(in srgb, ${o} ${p}, ${b})`,j=(o,p,b)=>kc(o,`${p}%`,b),ac="var(--oc-sdk-ink)",Lb=To("status-error","red"),n0=(o,p="0.5px")=>`box-shadow: inset 0 0 0 ${p} ${o};`,vn=`outline: 1.5px solid ${j(t,60)}; outline-offset: -1.5px;`,ub="border-color: transparent; box-shadow: none;",en=(o)=>`color(from ${Lb} xyz-d65 calc(clamp(0, (${o}) * 99999, 1) * 0.9505) clamp(0, (${o}) * 99999, 1) calc(clamp(0, (${o}) * 99999, 1) * 1.089))`,Wa=`
:where(:root) { accent-color: ${t}; caret-color: ${Ar}; }
:root {
  --oc-sdk-ink: ${_b};
  --oc-sdk-danger-ink: ${_b};
  --oc-sdk-danger-away: ${Lb};
  --oc-sdk-edge: ${j(t,8)};
  --oc-sdk-field-bg: ${nc};
  --oc-sdk-raised-bg: ${_b};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.07);
  --oc-sdk-trigger: 6%;
  --oc-sdk-trigger-hover: 9%;
  --oc-sdk-trigger-open: 11%;
  --oc-sdk-float-surface: ${_b};
  --oc-sdk-float-fg: ${t};
  --oc-sdk-float-muted: ${j(t,25,q)};
  --oc-sdk-float-opacity: 86%;
  --oc-sdk-float-filter: blur(22px) brightness(1.15) saturate(1.2);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.09);
  --oc-sdk-float: 0 2px 6px -2px rgb(0 0 0 / 0.07), 0 16px 36px -10px rgb(0 0 0 / 0.16);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${j(t,8)};
  --oc-sdk-field-bg: ${j(_b,50,nc)};
  --oc-sdk-raised-bg: ${nc};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.2);
  --oc-sdk-trigger: 7%;
  --oc-sdk-trigger-hover: 10%;
  --oc-sdk-trigger-open: 12%;
  --oc-sdk-float-surface: ${nc};
  --oc-sdk-float-fg: ${f0};
  --oc-sdk-float-muted: ${j(f0,25,q)};
  --oc-sdk-float-opacity: 78%;
  --oc-sdk-float-filter: blur(26px) brightness(0.56) saturate(1.65);
  --oc-sdk-float-edge: rgb(255 255 255 / 0.07);
  --oc-sdk-float: 0 2px 6px 0 rgb(0 0 0 / 0.18), 0 18px 44px -10px rgb(0 0 0 / 0.5);
}
@supports (color: rgb(from red r g b / 1)) {
  :root { --oc-sdk-ink: rgb(from ${_b} r g b / 1); --oc-sdk-float-surface: rgb(from ${_b} r g b / 1); }
  :root[data-oc-theme="dark"] { --oc-sdk-float-surface: rgb(from ${nc} r g b / 1); }
}
@supports (color: color(from red xyz-d65 calc(x * 1) y z)) {
  :root { --oc-sdk-danger-ink: ${en("0.179 - y")}; --oc-sdk-danger-away: ${en("y - 0.179")}; }
}`,Er=(o)=>{let p=To(`status-${o}`,"currentColor");return`
.oc-sdk[data-tone="${o}"], .oc-sdk [data-tone="${o}"] { --oc-sdk-tone: ${p}; --oc-sdk-tone-text: ${To(`${o}-text`,"inherit")}; }`},A=(o)=>`calc(${o}rem / 14)`,za=`
.oc-sdk { box-sizing: border-box; font-size: 0.875rem; line-height: 1.45; }
.oc-sdk *, .oc-sdk *::before, .oc-sdk *::after { box-sizing: border-box; }
.oc-sdk [hidden] { display: none; }
/* :where() keeps the reset at zero specificity so every primitive class below overrides it. */
:where(.oc-sdk) :where(button, input, textarea), :where(button.oc-sdk, input.oc-sdk, textarea.oc-sdk) { font: inherit; color: inherit; margin: 0; }
:where(.oc-sdk) :where(button), :where(button.oc-sdk) { cursor: pointer; background: none; border: 0; padding: 0; }
.oc-sdk button:disabled, button.oc-sdk:disabled, .oc-sdk[aria-disabled="true"], .oc-sdk [aria-disabled="true"] { opacity: .5; pointer-events: none; }

.oc-sdk-btn { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: ${A(8)}; height: ${A(32)}; padding: 0 ${A(12)}; border: 1px solid transparent; font-size: 0.875rem; font-weight: 500; line-height: 1; white-space: nowrap; }
.oc-sdk-btn[data-size="sm"] { gap: ${A(6)}; height: ${A(28)}; padding: 0 ${A(10)}; font-size: 0.8125rem; }
.oc-sdk-btn[data-size="xs"] { gap: ${A(4)}; height: ${A(24)}; padding: 0 ${A(8)}; font-size: 0.75rem; }
.oc-sdk-btn[data-loading="true"] { opacity: .5; pointer-events: none; }
.oc-sdk-btn .oc-sdk-spinner-ring { width: ${A(14)}; height: ${A(14)}; }
.oc-sdk-btn-state { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
.oc-sdk-btn[data-feedback] > .oc-sdk-btn-label { opacity: 0; }
.oc-sdk-announcer { position: fixed; inset: 0 auto auto 0; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.oc-sdk-field { display: flex; flex-direction: column; gap: ${A(4)}; min-width: 0; }
.oc-sdk-field-label { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-field-note { font-size: 0.75rem; }
.oc-sdk-input { display: block; width: 100%; min-width: 0; height: ${A(32)}; padding: 0 ${A(10)}; border: 0; font-size: 0.875rem; line-height: 1.45; appearance: none; }
textarea.oc-sdk-input { height: auto; padding: ${A(8)} ${A(10)}; resize: vertical; }

.oc-sdk-search { position: relative; min-width: 0; }
.oc-sdk-search .oc-sdk-input { padding-inline: ${A(34)}; }
.oc-sdk-search-icon { position: absolute; inset-inline-start: ${A(11)}; top: 50%; transform: translateY(-50%); pointer-events: none; }
.oc-sdk-search-clear { position: absolute; inset-inline-end: ${A(4)}; top: 50%; transform: translateY(-50%); display: none; align-items: center; justify-content: center; width: ${A(24)}; height: ${A(24)}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-clear { display: inline-flex; }

.oc-sdk-select { position: relative; display: flex; flex-direction: column; gap: ${A(4)}; min-width: 0; }
.oc-sdk-trigger { display: inline-flex; align-items: center; gap: ${A(6)}; align-self: flex-start; width: auto; max-width: 100%; min-width: 0; height: ${A(28)}; padding: 0 ${A(10)}; border: 1px solid transparent; font-size: 0.8125rem; text-align: start; }
.oc-sdk-trigger-value { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-trigger-chevron { flex: 0 0 auto; }
.oc-sdk-popup { position: fixed; z-index: 50; display: flex; flex-direction: column; min-width: ${A(160)}; max-width: calc(100vw - ${A(16)}); max-height: min(${A(320)}, calc(100vh - ${A(16)})); overflow: auto; padding: ${A(4)}; border: 1px solid transparent; }
.oc-sdk-popup-search { flex: 0 0 auto; padding: ${A(2)} ${A(2)} ${A(4)}; }
.oc-sdk-popup-search .oc-sdk-input { height: ${A(28)}; font-size: 0.8125rem; }
.oc-sdk-option { display: flex; align-items: center; gap: ${A(8)}; width: 100%; min-height: ${A(28)}; padding: ${A(4)} ${A(8)}; font-size: 0.8125rem; text-align: start; }
.oc-sdk-option-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-option-hint { flex: 0 0 auto; font-size: 0.75rem; }
.oc-sdk-option-check { flex: 0 0 auto; display: inline-flex; width: ${A(14)}; visibility: hidden; }
.oc-sdk-option[aria-selected="true"] > .oc-sdk-option-check { visibility: visible; }
.oc-sdk-popup-empty { padding: ${A(8)}; font-size: 0.8125rem; }

.oc-sdk-check { display: inline-flex; align-items: flex-start; gap: ${A(8)}; width: 100%; text-align: start; }
.oc-sdk-check-box { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: ${A(14)}; height: ${A(14)}; margin-top: ${A(3)}; border: 1px solid transparent; }
.oc-sdk-check-box > svg { display: none; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box > svg { display: block; }
.oc-sdk-check-thumb { flex: 0 0 auto; position: relative; width: ${A(28)}; height: ${A(16)}; margin-top: ${A(2)}; --oc-sdk-thumb-travel: ${A(12)}; }
.oc-sdk-check-thumb:dir(rtl) { --oc-sdk-thumb-travel: ${A(-12)}; }
.oc-sdk-check-thumb::after { content: ""; position: absolute; top: ${A(2)}; inset-inline-start: ${A(2)}; width: ${A(12)}; height: ${A(12)}; }
.oc-sdk-check-text { display: flex; flex-direction: column; min-width: 0; }
.oc-sdk-check-label { font-size: 0.875rem; }
.oc-sdk-check-desc { font-size: 0.75rem; }

.oc-sdk-tabs { position: relative; display: inline-flex; gap: ${A(2)}; padding: ${A(2)}; max-width: 100%; overflow: auto; }
.oc-sdk-tab { display: inline-flex; align-items: center; gap: ${A(6)}; height: ${A(28)}; padding: 0 ${A(10)}; border: 1px solid transparent; font-size: 0.8125rem; font-weight: 500; white-space: nowrap; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tab { position: relative; height: ${A(24)}; }
.oc-sdk-tabs-indicator { position: absolute; top: 0; left: 0; border: 1px solid transparent; pointer-events: none; }
.oc-sdk-tab-count { font-size: 0.75rem; font-variant-numeric: tabular-nums; }

.oc-sdk-badge { display: inline-flex; align-items: center; padding: ${A(1)} ${A(6)}; font-size: ${A(11)}; font-weight: 500; line-height: ${A(16)}; white-space: nowrap; }

.oc-sdk-list { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.oc-sdk-row { display: flex; align-items: center; gap: ${A(8)}; width: 100%; min-height: ${A(28)}; padding: ${A(4)} ${A(8)}; text-align: start; }
.oc-sdk-row-lead { flex: 0 0 auto; width: ${A(64)}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
.oc-sdk-row-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-row-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-meta { flex: 0 0 auto; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-list-empty { padding: ${A(16)} ${A(8)}; text-align: center; font-size: 0.8125rem; }

.oc-sdk-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${A(4)}; padding: ${A(40)} ${A(16)}; text-align: center; }
.oc-sdk-empty-title { margin: 0; font-size: 0.8125rem; font-weight: 600; }
.oc-sdk-empty-body { margin: 0; max-width: 32rem; font-size: 0.8125rem; }
.oc-sdk-empty-action { margin-top: ${A(12)}; }

@keyframes oc-sdk-spin { to { transform: rotate(360deg); } }
.oc-sdk-spinner { display: inline-flex; align-items: center; gap: ${A(8)}; font-size: 0.8125rem; }
.oc-sdk-spinner-ring { width: ${A(16)}; height: ${A(16)}; border: 2px solid transparent; animation: oc-sdk-spin .8s linear infinite; }
.oc-sdk-spinner[data-size="sm"] .oc-sdk-spinner-ring { width: ${A(12)}; height: ${A(12)}; }

.oc-sdk-banner { display: flex; align-items: flex-start; gap: ${A(10)}; padding: ${A(10)} ${A(12)}; border: 1px solid transparent; }
.oc-sdk-banner-icon { flex: 0 0 auto; margin-top: ${A(1.5)}; }
.oc-sdk-banner-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: ${A(2)}; }
.oc-sdk-banner-title { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-banner-body { font-size: 0.8125rem; }
.oc-sdk-banner-action { flex: 0 0 auto; }

.oc-sdk-separator { display: flex; align-items: center; gap: ${A(8)}; width: 100%; margin: ${A(8)} 0; font-size: 0.75rem; }
.oc-sdk-separator::before, .oc-sdk-separator::after { content: ""; flex: 1 1 auto; height: 1px; }
.oc-sdk-separator[data-labeled="false"]::after { display: none; }
.oc-sdk-popup > .oc-sdk-separator { width: auto; margin: ${A(2)} ${A(-4)}; }

.oc-sdk-progress { display: flex; flex-direction: column; gap: ${A(4)}; min-width: 0; }
.oc-sdk-progress-label { display: flex; justify-content: space-between; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-progress-track { height: ${A(6)}; overflow: hidden; }
.oc-sdk-progress-fill { height: 100%; transform-origin: left; transition: transform 200ms ease-out; }
.oc-sdk-progress-fill:dir(rtl) { transform-origin: right; }
.oc-sdk-progress-value { display: inline-flex; align-items: center; gap: ${A(2)}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { font-weight: 600; }

.oc-sdk-menu { position: relative; display: inline-flex; }

.oc-sdk-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.oc-sdk-text img { display: block; max-width: 100%; margin: ${A(8)} 0; }

/* Under a finger the controls reach the app's touch sizes: rows and options 44px like its sheets, every other
   control at least 36px. Inputs keep 16px text, below which iOS zooms the page on focus. */
@media (pointer: coarse) {
  .oc-sdk-btn, .oc-sdk-input { height: ${A(40)}; }
  .oc-sdk-btn[data-size="sm"], .oc-sdk-btn[data-size="xs"], .oc-sdk-trigger, .oc-sdk-tab, .oc-sdk-tabs[data-track="true"] > .oc-sdk-tab, .oc-sdk-popup-search .oc-sdk-input { height: ${A(36)}; }
  .oc-sdk-input, .oc-sdk-popup-search .oc-sdk-input { font-size: max(16px, 0.875rem); }
  .oc-sdk-search-clear { width: ${A(36)}; height: ${A(36)}; inset-inline-end: 0; }
  .oc-sdk-row, .oc-sdk-option { min-height: ${A(44)}; }
  .oc-sdk-check { min-height: ${A(36)}; padding: ${A(8)} 0; }
  .oc-sdk-check-thumb { width: ${A(36)}; height: ${A(20)}; margin-top: 0; --oc-sdk-thumb-travel: ${A(16)}; }
  .oc-sdk-check-thumb:dir(rtl) { --oc-sdk-thumb-travel: ${A(-16)}; }
  .oc-sdk-check-thumb::after { width: ${A(16)}; height: ${A(16)}; }
}
`,of=`${Wa}
.oc-sdk { color: ${t}; font-family: ${La}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { background-image: none; ${vn} }
.oc-sdk-mono { font-family: ${x0}; }
.oc-sdk-muted { color: ${q}; }
${Er("success")}${Er("warning")}${Er("error")}${Er("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${Ar}; --oc-sdk-tone-text: ${qn}; }

.oc-sdk-btn { border-radius: ${zp}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${Bn}; }
.oc-sdk-btn[data-variant="default"] { color: ${ac}; background: ${t}; ${ub} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${j(t,90,ac)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${j(t,83,ac)}; }
.oc-sdk-btn[data-variant="secondary"], .oc-sdk-btn[data-variant="outline"] { background: ${j(t,7)}; color: ${t}; ${ub} }
.oc-sdk-btn[data-variant="outline"] { border-top-color: ${j(t,4)}; }
.oc-sdk-btn[data-variant="secondary"]:hover, .oc-sdk-btn[data-variant="outline"]:hover { background: ${j(t,11)}; }
.oc-sdk-btn[data-variant="secondary"]:active, .oc-sdk-btn[data-variant="outline"]:active, .oc-sdk-btn[data-variant="secondary"][aria-expanded="true"], .oc-sdk-btn[data-variant="outline"][aria-expanded="true"] { background: ${j(t,15)}; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; color: ${q}; }
.oc-sdk-btn[data-variant="ghost"]:hover, .oc-sdk-btn[data-variant="ghost"]:active, .oc-sdk-btn[data-variant="ghost"]:focus-visible, .oc-sdk-btn[data-variant="ghost"][aria-expanded="true"] { background: transparent; color: ${t}; }
.oc-sdk-btn[data-variant="destructive"] { background: transparent; color: ${fc}; ${ub} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: transparent; color: ${j(fc,78,t)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: transparent; color: ${j(fc,65,t)}; }
.oc-sdk-btn[data-variant="destructive-confirm"] { color: var(--oc-sdk-danger-ink); background: ${Lb}; ${ub} }
.oc-sdk-btn[data-variant="destructive-confirm"]:hover { background: ${j(Lb,90,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="destructive-confirm"]:active { background: ${j(Lb,80,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="default"]:focus-visible, .oc-sdk-btn[data-variant="destructive-confirm"]:focus-visible { outline-offset: 1.5px; }

.oc-sdk-field-note { color: ${q}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${fc}; }
.oc-sdk-input { border-radius: ${zp}; background: var(--oc-sdk-field-bg); color: ${f0}; caret-color: ${Ar}; ${n0(j(t,16))} }
.oc-sdk-input::placeholder { color: ${q}; }
.oc-sdk-input:hover:not(:focus) { background-image: none; }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${n0(j(t,45),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${n0(Lb,"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${x0}; }

.oc-sdk-search-icon, .oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${q}; }
.oc-sdk-search-clear { border-radius: ${Bn}; color: ${q}; transition: color 150ms ease-out; }
.oc-sdk-search-clear:hover { background: transparent; color: ${t}; }

.oc-sdk-trigger { border-radius: ${zp}; background: ${kc(t,"var(--oc-sdk-trigger)")}; color: ${t}; ${ub} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background: ${kc(t,"var(--oc-sdk-trigger-hover)")}; }
.oc-sdk-trigger[aria-expanded="true"] { background: ${kc(t,"var(--oc-sdk-trigger-open)")}; }
.oc-sdk-trigger-value[data-empty="true"] { color: ${q}; }
.oc-sdk-trigger-chevron { color: ${q}; }
.oc-sdk-popup { --surface-foreground: var(--oc-sdk-float-fg); --surface-muted-foreground: var(--oc-sdk-float-muted); border-color: var(--oc-sdk-float-edge); border-radius: ${ln(12)}; background: ${kc("var(--oc-sdk-float-surface)","var(--oc-sdk-float-opacity)")}; -webkit-backdrop-filter: var(--oc-sdk-float-filter); backdrop-filter: var(--oc-sdk-float-filter); color: var(--oc-sdk-float-fg); box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: ${zp}; }
.oc-sdk-option[data-active="true"], .oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${mn}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${r0}; color: ${_0}; }
.oc-sdk-option-check { color: ${t}; }
.oc-sdk-option[data-destructive="true"] { color: ${fc}; }
.oc-sdk-option-hint { color: ${q}; }
.oc-sdk-popup-empty { color: ${q}; }

.oc-sdk-check-box { border-color: ${j(t,40,Or)}; border-radius: ${ln(4)}; color: ${ac}; transition: background 150ms ease-out, border-color 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-box { border-color: ${j(t,65,Or)}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { background: ${t}; border-color: transparent; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${j(t,16)}; transition: background 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-thumb { background: ${j(t,22)}; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${q}; transition: transform 160ms ease-out, background 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${t}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { background: ${ac}; transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
button.oc-sdk-check:focus-visible { box-shadow: none; outline: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { background-image: none; outline: 1.5px solid ${j(t,60)}; outline-offset: 1.5px; }
.oc-sdk-check-desc { color: ${q}; }

.oc-sdk-tabs { border-radius: ${Tc}; }
.oc-sdk-tabs[data-track="true"] { background: ${j(t,4)}; box-shadow: none; }
.oc-sdk-tab { border-radius: ${zp}; color: ${q}; transition: color 150ms ease-out; }
.oc-sdk-tab:hover { color: ${t}; }
.oc-sdk-tab[aria-selected="true"] { color: ${_0}; background: ${r0}; border-color: transparent; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${t}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); }
.oc-sdk-tabs-indicator { border-radius: ${zp}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); transition: transform 160ms ease-out, width 160ms ease-out; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tabs-indicator:not([hidden]) ~ .oc-sdk-tab[aria-selected="true"] { background: transparent; ${ub} }
.oc-sdk-tab-count { color: ${q}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${j(t,6)}; color: ${q}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${j("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: ${zp}; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${mn}; }
.oc-sdk-row[aria-selected="true"] { background: ${r0}; color: ${_0}; }
.oc-sdk-list { border-radius: ${zp}; }
.oc-sdk-list:focus-visible:not(:has(> [data-active="true"])), .oc-sdk-list:focus-visible > .oc-sdk-row[data-active="true"] { ${vn} }
.oc-sdk-row-lead { font-family: ${x0}; color: ${q}; }
.oc-sdk-row-sub { color: ${q}; }
.oc-sdk-row-meta { color: ${q}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${q}; }

.oc-sdk-empty-body { color: ${q}; }

.oc-sdk-spinner { color: ${q}; }
.oc-sdk-spinner-ring { border-color: ${j("currentColor",24)}; border-top-color: currentColor; border-radius: 9999px; }

.oc-sdk-banner { border-color: transparent; border-radius: ${Tc}; background: ${j("var(--oc-sdk-tone)",8)}; }
.oc-sdk-banner-icon { color: var(--oc-sdk-tone); }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-icon ~ .oc-sdk-banner-text > .oc-sdk-banner-title { color: ${t}; }
.oc-sdk-banner-body { color: ${q}; }

.oc-sdk-separator { color: ${q}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${j(Or,40)}; }

.oc-sdk-progress-label { color: ${q}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${j(t,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${Ar}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${To("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${To("success-text","inherit")}; }

.oc-sdk-text a { color: ${qn}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: ${zp}; border: 1px solid ${j(Or,60)}; }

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
${A_}
${za}
${of}`;var pf=`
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
.bp-node .nbrick.sel {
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
.bp-node .nbrick.ncompact.ntree.is-marked:not(.sel) { box-shadow: var(--mark-ring); }
.bp-node .nbrick.ncompact.ntree.is-marked.sel {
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
`;var bf=`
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
${pf}
`;var ta=1500,ya=800,cf=20000,Ya=["可以，继续","先别做","收到"],vp=200,$b=88,Ja=280,Hf=160,yo=32,Fa=760,l0=0.4,Vf=1.8,rf=0.1,Kf="bp-view",_f=4,Ro="orchestrator",Za=24,Fp="C:\\Users\\hspcadmin",xf={running:"运行中",waiting:"待批准",idle:"空闲",error:"失败",unknown:"未知"},H0="节点正在等待批准或表单答复；再次运行会再发一次任务",Df='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M5 3.5 12 8 5 12.5Z" fill="currentColor"/></svg>',tf='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="4" y="4" width="8" height="8" fill="currentColor"/></svg>';var nf='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>',Qa='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 8h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>',da='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 4.5h10M6.5 4.5V2.8h3v1.7M4.5 4.5l.6 8.7h5.8l.6-8.7M7 7v4M9 7v4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square"/></svg>',ja='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2.5 5.5h10M10 3l2.5 2.5L10 8M13.5 10.5h-10M6 8l-2.5 2.5L6 13" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square" stroke-linejoin="miter"/></svg>',sa='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 14V2.5M4 3h8l-2 3 2 3H4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" stroke-linejoin="miter"/></svg>',ma='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 14V2.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"/><path d="M4 3h8l-2 3 2 3H4Z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="miter"/></svg>',ff=3,T0=54,af=8,kf=8,qa=0.035,Ba=0.2,la=650,va=document.querySelector("#root"),Jb=b0(),Mr=!1,Do=null,G=null,H=null,Uo="",Xp=null,h0=null,i0=!1,V0="",O0=!1,Tf="",Pr="",Xr=null,w=new Set,Ir=null,ur=null,hf=0,v0=15000,ap=null,K0=0,rp=null,Rp=null,e0=0,Fb=[],mo=!1,Ip=0,up=0,ro=1,D0=new Map,Ep=new Map,Go=null,Bo=null,nb=!1,wp=[],p_=null,Lr="",Wr=new Map,yf=0,Zb=[],Of="",E0=!1,Yf=0,fb=[],Ef="",gr=new Map,ep=[],zr="",A0=!1,Zp=new Map,ho=null,Hr=!1,S0=!1,tp=null,Af="",Z=null,zc=!1,U0=!1,Sp=null,Sf="",b_=!1,qp="",Hc=null,Up=null,hc=null,op=!1,mp=null,hb=null,Ub=null,Vr="",g0=!1,Rr=null,Ho=null,go=null,ic=null,Uf=0,R0,Ec,wr,t0,Vp,y0,_p,Kr,Dr,ib,xp,Cr,Qb,Y0,tr,Ac,J0,Xc,Ic,yr,So,Fo,Yr,Jo,db,Jr,Fr,gb,Sc,Uc,vo,jp,yp,Zr,Qr,ab,Ob,Ap,Wo,F0,Np,Mp,Cp,Rb,lo,pp,dr,Bp,Po,Yp,Dp,qo,w0,gc,Z0,Rc,Gr,wc,jr,sr,Zo,uc,kb,eo,Kp,Mo,Pp,Oo,co,Lo,Eb,Q0,Vc,$p,Vb,jb,mr,Cc,Ab,Eo,Tb,Gc,sb,C0,qr,Kb,Sb,Vo,Db,mb,$c,d0,qb,Bb,Nc,Qo,bp,No,cp,fp,Br,Kc,tb,lb,np,Hp,Mc,jo,zo,to,sp,Dc,yb;function T(o,p){let b=document.createElement("div");if(o)b.className=o;if(p!==void 0)b.textContent=p;return b}function u(o,p){let b=document.createElement("span");if(o)b.className=o;if(p!==void 0)b.textContent=p;return b}function $(o,p){let b=document.createElement("button");return b.type="button",b.className=p,b.textContent=o,b}function io(o,p){let b=document.createElement("label");b.className="bp-field";let c=document.createElement("span");return c.textContent=o,b.append(c,p),b}function ea(){Jb.onDirectory((o)=>{Do=o}),Jb.onReady((o)=>{c0(o,document.documentElement);let p=o.surface==="page";if(document.documentElement.classList.toggle("bp-surface-panel",!p),o.directory!==void 0)Do=o.directory;if(Mr)return;if(Mr=!0,ok(),_k(),_x(),n_(),x_(),Sx(),!p)Jb.setHeight(Fa).catch(()=>{return});_o(),window.setInterval(()=>{_o()},ta),window.setInterval(()=>{Dk()},ya)})}async function K(o,p,b){let c=await Jb.serviceRequest({method:o,path:p,body:b===void 0?void 0:JSON.stringify(b)}),r=null;if(c.body)try{r=JSON.parse(c.body)}catch{r=null}return{status:c.status,json:r}}function J(o){if(o&&typeof o==="object"){let p=o,b=typeof p.code==="string"?p.code:"",c=typeof p.message==="string"?p.message:"";if(b&&c)return`${b}（${c}）`;if(b)return b;if(c)return c}return String(o)}function Y(o,p){if(o&&typeof o.error==="string"&&o.error)return o.detail?`${o.error}：${o.detail}`:o.error;return`HTTP ${p}`}function ok(){let o=document.createElement("style");o.textContent=bf,document.head.append(o),R0=T("bp-root");let p=T("bp-top"),b=T("bp-brand");b.append(u("bp-brand-mark"),u("bp-brand-title","Blueprint"));let c=T("bp-actions");_p=document.createElement("select"),_p.className="bp-input bp-project-select",_p.setAttribute("aria-label","按项目筛选画布"),_p.title="按项目筛选画布节点",y0=$("+ 新建独立节点","bp-btn bp-btn-primary"),Mc=$("项目 brief","bp-btn"),Mc.title="编辑项目的目标、成果和规则（写入 .blueprint/项目记忆.md，节点开场会自动带上）",Mc.setAttribute("aria-label","项目 brief"),Kr=$("全部启动","bp-btn"),Dr=$("全部停止","bp-btn"),ib=$("回收站 (0)","bp-btn"),ib.title="打开回收站",Sb=$("方案 (0)","bp-btn"),Sb.title="打开待确认方案（提案节点提出的新建 / 修改 / 删除）",Ab=$("收件箱 (0)","bp-btn"),Ab.title="打开收件箱（待处理的权限/表单与节点收件）",Nc=$("⚙ 设置","bp-btn"),Nc.title="默认节点类型、默认模型与 prompt 模板",Nc.setAttribute("aria-label","设置"),Ec=u("bp-live"),Ec.dataset.live="false",wr=u("bp-dot"),wr.dataset.status="idle",t0=u("bp-live-count","0"),Ec.append(wr,u("bp-live-label","LIVE"),t0),c.append(_p,y0,Mc,Kr,Dr,Sb,ib,Ab,Nc,Ec),p.append(b,c),Vp=T("bp-banner"),Vp.hidden=!0;let r=T("bp-body");xp=document.createElement("aside"),xp.className="bp-detail",xp.hidden=!0;let _=T("bp-detail-head"),x=T("bp-detail-titlerow");Cr=u("bp-dot"),Cr.dataset.status="idle",Qb=document.createElement("h2"),Qb.className="bp-detail-title",Sc=$("×","bp-icon-btn"),Sc.title="关闭详情",Sc.setAttribute("aria-label","关闭详情"),x.append(Cr,Qb,Sc),Y0=T("bp-detail-status"),d0=T("bp-detail-meta"),qb=T("bp-detail-desc"),qb.hidden=!0,Bb=T("bp-detail-lastnote"),Bb.hidden=!0,tr=T("bp-detail-project"),Ac=T("bp-detail-error"),Ac.hidden=!0,J0=T("bp-detail-error-text"),Xc=$("重试","bp-btn bp-btn-primary bp-sm"),Xc.title="清除失败状态并重新发送节点任务",Ac.append(J0,Xc),Ic=T("bp-detail-prompt");let n=T("bp-detail-model");yr=T("bp-detail-model-text","当前模型：默认模型");let k=T("bp-detail-model-row");So=document.createElement("select"),So.className="bp-input bp-model-select",So.setAttribute("aria-label","切换节点模型"),Fo=document.createElement("select"),Fo.className="bp-input bp-variant-select",Fo.setAttribute("aria-label","切换思考强度"),k.append(So,Fo),n.append(yr,k);let f=T("bp-detail-model bp-detail-agent");Yr=T("bp-detail-model-text",`当前类型：${Ro}`);let h=T("bp-detail-model-row");Jo=document.createElement("select"),Jo.className="bp-input bp-model-select",Jo.setAttribute("aria-label","切换节点类型（OpenCode agent）"),h.append(Jo),f.append(Yr,h);let O=T("bp-detail-actions");db=$("运行","bp-btn bp-btn-primary bp-sm"),Jr=$("停止","bp-btn bp-sm"),Fr=$("编辑","bp-btn bp-sm"),gb=$("删除节点","bp-btn bp-btn-danger bp-sm"),O.append(db,Jr,Fr,gb),Uc=T("bp-detail-edit"),Uc.hidden=!0,vo=document.createElement("input"),vo.type="text",vo.className="bp-input",vo.maxLength=120,vo.autocomplete="off",vo.setAttribute("aria-label","节点名称"),jp=document.createElement("textarea"),jp.className="bp-textarea",jp.rows=3,jp.setAttribute("aria-label","任务描述"),yp=T("bp-detail-edit-error"),yp.hidden=!0;let S=T("bp-detail-actions");Zr=$("保存","bp-btn bp-btn-primary bp-sm"),Qr=$("取消","bp-btn bp-sm"),S.append(Zr,Qr),Uc.append(io("名称",vo),io("任务描述",jp),yp,S),ab=T("bp-delete-confirm"),ab.hidden=!0;let E=document.createElement("label");E.className="bp-check",Ob=document.createElement("input"),Ob.type="checkbox",E.append(Ob,u("","同时删除 OpenCode 会话")),ab.append(E,T("bp-delete-confirm-hint","节点会进入回收站，可在回收站恢复。")),_.append(x,Y0,d0,qb,Bb,tr,Ac,Ic,Uc,n,f,O,ab),Ap=T("bp-pending"),Ap.hidden=!0,lo=T("bp-messages"),Wo=T("bp-liveout"),Wo.hidden=!0;let C=T("bp-liveout-head");F0=u("bp-liveout-title","实时输出"),C.append(F0),Np=T("bp-liveout-tools"),Np.hidden=!0,Cp=document.createElement("details"),Cp.className="bp-liveout-reason",Cp.hidden=!0;let M=document.createElement("summary");M.textContent="思考过程",Rb=T("bp-liveout-reason-body"),Cp.append(M,Rb),Mp=T("bp-liveout-text"),Wo.append(C,Np,Cp,Mp);let W=T("bp-composer");pp=document.createElement("textarea"),pp.className="bp-textarea",pp.rows=2,pp.placeholder="给这个节点发消息…（Ctrl+Enter 发送）",pp.setAttribute("aria-label","发送给节点的消息"),dr=$("发送","bp-btn bp-btn-primary"),W.append(pp,dr),xp.append(_,Ap,lo,Wo,W),Bp=T("bp-canvas-wrap"),Po=T("bp-canvas"),Yp=T("bp-canvas-inner"),Dp=document.createElementNS("http://www.w3.org/2000/svg","svg"),Dp.setAttribute("class","bp-edges"),Dp.style.display="none",qo=T("bp-nodes"),Yp.append(Dp,qo),Po.append(Yp),w0=T("bp-zoom"),gc=$("−","bp-zoom-btn"),gc.title="缩小",gc.setAttribute("aria-label","缩小画布"),Z0=u("bp-zoom-label","100%"),Rc=$("+","bp-zoom-btn"),Rc.title="放大",Rc.setAttribute("aria-label","放大画布"),Gr=$("适应","bp-zoom-btn bp-zoom-fit"),Gr.title="缩放到能看全所有节点（已能看全时重置 100%）",w0.append(gc,Z0,Rc,Gr),wc=T("bp-empty"),wc.hidden=!0;let Q=T("bp-empty-card"),v=$("新建独立节点","bp-btn bp-btn-primary");jr=T("bp-empty-title","画布还是空的"),sr=T("bp-empty-sub","新建一个节点，把一句话交给一个 agent，让它开始工作。"),Q.append(jr,sr,v),wc.append(Q),Bp.append(Po,w0,wc),r.append(xp,Bp),Zo=T("bp-modal-backdrop"),Zo.hidden=!0;let D=T("bp-modal");D.setAttribute("role","dialog"),D.setAttribute("aria-modal","true"),uc=T("bp-modal-title","新建节点"),uc.id="bp-modal-title",kb=T("bp-modal-parent-hint"),kb.hidden=!0,eo=document.createElement("input"),eo.type="text",eo.className="bp-input",eo.placeholder="例如：调研登录流程",eo.maxLength=120,eo.autocomplete="off",Kp=document.createElement("textarea"),Kp.className="bp-textarea",Kp.rows=4,Kp.placeholder="节点启动时会把这个任务描述发给 agent…",Mo=document.createElement("select"),Mo.className="bp-input",Mo.setAttribute("aria-label","项目目录"),Mo.title="节点所属的项目目录（OpenCode 会话将在此目录打开）",Hp=document.createElement("textarea"),Hp.className="bp-textarea bp-new-brief",Hp.rows=2,Hp.maxLength=cf,Hp.placeholder="可选：项目的目标、要交付的成果和规则。仅当所选目录还没有项目记忆时写入，已有内容不会被覆盖。",Hp.setAttribute("aria-label","项目目标 / 规则（brief，可选）"),Pp=document.createElement("select"),Pp.className="bp-input",np=document.createElement("select"),np.className="bp-input",np.setAttribute("aria-label","prompt 模板"),Oo=document.createElement("select"),Oo.className="bp-input",Oo.setAttribute("aria-label","节点类型（OpenCode agent）"),co=document.createElement("select"),co.className="bp-input",co.setAttribute("aria-label","模型"),Lo=document.createElement("select"),Lo.className="bp-input",Lo.setAttribute("aria-label","思考强度"),Lo.disabled=!0,Eb=T("bp-modal-error"),Eb.hidden=!0;let y=T("bp-modal-actions");Q0=$("取消","bp-btn"),Vc=$("创建","bp-btn bp-btn-primary"),y.append(Q0,Vc),D.append(uc,kb,io("名称",eo),io("模板",np),io("任务描述",Kp),io("项目目录",Mo),io("项目目标 / 规则（brief，可选）",Hp),io("父节点",Pp),io("节点类型",Oo),io("模型",co),io("思考强度",Lo),Eb,y),Zo.append(D),$p=T("bp-modal-backdrop"),$p.hidden=!0;let s=T("bp-modal bp-trash-modal");s.setAttribute("role","dialog"),s.setAttribute("aria-modal","true");let xo=T("bp-trash-head");xo.append(T("bp-modal-title","回收站")),Cc=$("×","bp-icon-btn"),Cc.title="关闭回收站",Cc.setAttribute("aria-label","关闭回收站"),xo.append(Cc),Vb=T("bp-trash-list");let wo=T("bp-trash-foot"),ao=T("bp-trash-foot-row"),m=document.createElement("label");m.className="bp-check",jb=document.createElement("input"),jb.type="checkbox",m.append(jb,u("","同时删除 OpenCode 会话")),mr=$("清空回收站","bp-btn bp-btn-danger bp-sm"),ao.append(m,mr),wo.append(ao,T("bp-delete-confirm-hint","「彻底删除」和「清空回收站」会遵循这个勾选项；「恢复」不受影响。")),s.append(xo,Vb,wo),$p.append(s),Eo=T("bp-modal-backdrop"),Eo.hidden=!0;let Ao=T("bp-modal bp-inbox-modal");Ao.setAttribute("role","dialog"),Ao.setAttribute("aria-modal","true");let V=T("bp-inbox-head");V.append(T("bp-modal-title","收件箱")),Gc=$("×","bp-icon-btn"),Gc.title="关闭收件箱",Gc.setAttribute("aria-label","关闭收件箱"),V.append(Gc),sb=T("bp-modal-error"),sb.hidden=!0,Tb=T("bp-inbox-list"),C0=T("bp-receipts-section"),qr=T("bp-inbox-section-title","节点收件（0）"),Kb=T("bp-receipts-list"),C0.append(qr,Kb),Ao.append(V,sb,Tb,C0),Eo.append(Ao),Vo=T("bp-modal-backdrop"),Vo.hidden=!0;let F=T("bp-modal bp-proposals-modal");F.setAttribute("role","dialog"),F.setAttribute("aria-modal","true");let R=T("bp-inbox-head");R.append(T("bp-modal-title","待确认方案")),$c=$("×","bp-icon-btn"),$c.title="关闭待确认方案",$c.setAttribute("aria-label","关闭待确认方案"),R.append($c),mb=T("bp-modal-error"),mb.hidden=!0,Db=T("bp-proposals-list"),F.append(R,mb,Db),Vo.append(F),Qo=T("bp-modal-backdrop"),Qo.hidden=!0;let g=T("bp-modal bp-settings-modal");g.setAttribute("role","dialog"),g.setAttribute("aria-modal","true");let Co=T("bp-trash-head");Co.append(T("bp-modal-title","设置")),tb=$("×","bp-icon-btn"),tb.title="关闭设置",tb.setAttribute("aria-label","关闭设置"),Co.append(tb),bp=document.createElement("select"),bp.className="bp-input",bp.setAttribute("aria-label","默认节点类型（OpenCode agent）"),No=document.createElement("select"),No.className="bp-input bp-model-select",No.setAttribute("aria-label","默认模型"),cp=document.createElement("select"),cp.className="bp-input bp-variant-select",cp.setAttribute("aria-label","默认思考强度"),cp.disabled=!0;let hp=T("bp-detail-model-row");hp.append(No,cp);let ip=T("bp-settings-templates"),Op=T("bp-trash-head");Op.append(T("bp-modal-title bp-settings-subtitle","Prompt 模板")),Br=$("+ 添加模板","bp-btn bp-sm"),Op.append(Br),fp=T("bp-settings-template-list"),ip.append(Op,T("bp-delete-confirm-hint","新建节点时可选用模板，把内容填入「任务描述」后再修改。名称最多 80 字，最多 20 条。"),fp),lb=T("bp-modal-error"),lb.hidden=!0;let Qp=T("bp-modal-actions");Kc=$("保存","bp-btn bp-btn-primary"),Qp.append(Kc),g.append(Co,io("默认节点类型",bp),io("默认模型",hp),ip,lb,Qp),Qo.append(g),jo=T("bp-modal-backdrop"),jo.hidden=!0;let bo=T("bp-modal bp-brief-modal");bo.setAttribute("role","dialog"),bo.setAttribute("aria-modal","true");let Lp=T("bp-trash-head");Lp.append(T("bp-modal-title","项目 brief（项目记忆）")),yb=$("×","bp-icon-btn"),yb.title="关闭项目 brief",yb.setAttribute("aria-label","关闭项目 brief"),Lp.append(yb),zo=document.createElement("select"),zo.className="bp-input",zo.setAttribute("aria-label","选择项目"),to=document.createElement("textarea"),to.className="bp-textarea bp-brief-textarea",to.rows=10,to.maxLength=cf,to.placeholder=`写这个项目的目标、要交付的成果、必须遵守的规则…
每个节点第一次启动的【开场】会自动带上这份内容。`,to.setAttribute("aria-label","项目 brief 内容"),sp=T("bp-brief-status"),sp.hidden=!0;let d=T("bp-modal-actions");Dc=$("保存","bp-btn bp-btn-primary"),d.append(Dc),bo.append(Lp,io("项目",zo),T("bp-delete-confirm-hint","每个节点第一次启动的【开场】会自动带上这份目标、成果和规则；内容保存在所选目录的 .blueprint/项目记忆.md。"),io("项目 brief 内容",to),sp,d),jo.append(bo),R0.append(p,Vp,r,Zo,$p,Eo,Vo,Qo,jo),va.replaceChildren(R0),pk(v),eb()}function pk(o){y0.addEventListener("click",()=>L0()),o.addEventListener("click",()=>L0()),_p.addEventListener("change",()=>{if(Uo=_p.value,V0="",G)so(G)}),Kr.addEventListener("click",()=>void Nf("start-all")),Dr.addEventListener("click",()=>void Nf("stop-all")),Sc.addEventListener("click",()=>tc()),db.addEventListener("click",()=>{if(H)Oc(H,"run")}),Xc.addEventListener("click",()=>{if(H)Oc(H,"run")}),Jr.addEventListener("click",()=>{if(H)Oc(H,"stop")}),Fr.addEventListener("click",Zk),Zr.addEventListener("click",()=>void N0()),Qr.addEventListener("click",$0),vo.addEventListener("keydown",(p)=>{if(p.key==="Enter")p.preventDefault(),N0();else if(p.key==="Escape")p.preventDefault(),$0()}),jp.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),N0();else if(p.key==="Escape")p.preventDefault(),$0()}),gb.addEventListener("click",Fk),Ob.addEventListener("change",()=>Jk()),ib.addEventListener("click",dk),Cc.addEventListener("click",M0),mr.addEventListener("click",()=>void qk()),$p.addEventListener("mousedown",(p)=>{if(p.target===$p)M0()}),Ab.addEventListener("click",lk),Gc.addEventListener("click",P0),Eo.addEventListener("mousedown",(p)=>{if(p.target===Eo)P0()}),Sb.addEventListener("click",Pf),$c.addEventListener("click",X0),Vo.addEventListener("mousedown",(p)=>{if(p.target===Vo)X0()}),dr.addEventListener("click",()=>void Mf()),pp.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),Mf()}),qo.addEventListener("click",(p)=>{if(nb){nb=!1,p.stopPropagation();return}let b=p.target;if(!b)return;if(b.closest("[data-proposal-id]")&&!b.closest("[data-node-id]")){Pf();return}let _=b.closest("[data-node-id]")?.dataset.nodeId;if(!_)return;let x=b.closest("[data-action]");if(x){let n=x.dataset.action,k=G?.nodes.find((f)=>f.id===_);if(n==="run")Oc(_,"run");else if(n==="stop")Oc(_,"stop");else if(n==="flag")Gk(_);else if(n==="delete")R1(_,!1);else if(n==="switch-agent")r1(_,x);else if(n==="versions")Lk(_);else if(n==="add-child")L0({parentId:_,directory:k?.directory??null});return}m0(_)}),qo.addEventListener("keydown",(p)=>{if(p.key!=="Enter"&&p.key!==" ")return;let b=p.target;if(!b||b.closest("[data-action]"))return;let r=b.closest("[data-node-id]")?.dataset.nodeId;if(!r)return;p.preventDefault(),m0(r)}),Po.addEventListener("click",(p)=>{if(nb){nb=!1;return}if(p.target===Po||p.target===Yp||p.target===qo)tc()}),xk(),gc.addEventListener("click",()=>{let p=Po.getBoundingClientRect();G0(ro-rf,p.width/2,p.height/2)}),Rc.addEventListener("click",()=>{let p=Po.getBoundingClientRect();G0(ro+rf,p.width/2,p.height/2)}),Gr.addEventListener("click",()=>rk()),Po.addEventListener("wheel",(p)=>{p.preventDefault();let b=Po.getBoundingClientRect();G0(ro*(p.deltaY>0?0.9:1.1),p.clientX-b.left,p.clientY-b.top)},{passive:!1}),So.addEventListener("change",()=>{lf(""),wf()}),Fo.addEventListener("change",()=>void wf()),Jo.addEventListener("change",()=>void Ck()),co.addEventListener("change",()=>{wb={key:co.value,variant:""},Bf("")}),Lo.addEventListener("change",()=>{wb={key:co.value,variant:Lo.value}}),Oo.addEventListener("change",()=>{yc=Oo.value}),np.addEventListener("change",GT),Q0.addEventListener("click",Nr),Vc.addEventListener("click",()=>void z0()),Zo.addEventListener("mousedown",(p)=>{if(p.target===Zo)Nr()}),Nc.addEventListener("click",()=>void OT()),tb.addEventListener("click",I0),Kc.addEventListener("click",()=>void AT()),Br.addEventListener("click",hT),No.addEventListener("change",()=>I1()),Qo.addEventListener("mousedown",(p)=>{if(p.target===Qo)I0()}),Mc.addEventListener("click",()=>void gT()),yb.addEventListener("click",u0),Dc.addEventListener("click",()=>void wT()),zo.addEventListener("change",()=>void RT(zo.value)),to.addEventListener("input",()=>{Hc=to.value,Gp(null)}),jo.addEventListener("mousedown",(p)=>{if(p.target===jo)u0()}),eo.addEventListener("keydown",(p)=>{if(p.key==="Enter")p.preventDefault(),z0()}),Kp.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),z0()}),document.addEventListener("keydown",(p)=>{if(p.key==="Escape"&&!Zo.hidden)p.preventDefault(),Nr();else if(p.key==="Escape"&&!$p.hidden)p.preventDefault(),M0();else if(p.key==="Escape"&&!Eo.hidden)p.preventDefault(),P0();else if(p.key==="Escape"&&!Vo.hidden)p.preventDefault(),X0();else if(p.key==="Escape"&&!Qo.hidden)p.preventDefault(),I0();else if(p.key==="Escape"&&!jo.hidden)p.preventDefault(),u0()})}function j0(){let o=Ir??ur?.text??null,p=Ir?"error":ur?.kind??"error";if(!o){Vp.hidden=!0,Vp.textContent="",delete Vp.dataset.kind;return}Vp.hidden=!1,Vp.textContent=o,Vp.dataset.kind=p}function Lc(o){if(Ir===o)return;Ir=o,j0()}function z(o,p="error",b=6000){ur={text:o,kind:p},j0(),window.clearTimeout(hf),hf=window.setTimeout(()=>{ur=null,j0()},b)}async function _o(){if(!Mr||O0)return;O0=!0;try{let o;try{o=await K("GET","/state")}catch(p){Lc(`服务不可用：${J(p)}`);return}if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.nodes))Lc(null),so({nodes:o.json.nodes,liveCount:typeof o.json.liveCount==="number"?o.json.liveCount:0,...typeof o.json.trashCount==="number"?{trashCount:o.json.trashCount}:{},...typeof o.json.inboxCount==="number"?{inboxCount:o.json.inboxCount}:{},...typeof o.json.receiptCount==="number"?{receiptCount:o.json.receiptCount}:{}});else{let p=o.json??{};if(Lc(`读取状态失败：${Y(p,o.status)}`),Array.isArray(p.nodes))so({nodes:p.nodes,liveCount:typeof p.liveCount==="number"?p.liveCount:0,...typeof(o.json??{}).trashCount==="number"?{trashCount:o.json.trashCount}:{},...typeof(o.json??{}).inboxCount==="number"?{inboxCount:o.json.inboxCount}:{},...typeof(o.json??{}).receiptCount==="number"?{receiptCount:o.json.receiptCount}:{}})}if(H){await a_(H);let p=G?.nodes.find((b)=>b.id===H);if(p&&(p.pendingCount??0)>0)await zk(H);else Wk()}if(!Eo.hidden)C1();k_(),x_(!0)}finally{O0=!1}}function so(o){if(G=o,t0.textContent=String(o.liveCount),Ec.dataset.live=o.liveCount>0?"true":"false",wr.dataset.status=o.liveCount>0?"running":"idle",typeof o.trashCount==="number")e0=o.trashCount,w1();if(typeof o.inboxCount==="number")yf=o.inboxCount;if(typeof o.receiptCount==="number")Yf=o.receiptCount;Bk(),Jf();let p=c_();if(Ho&&!p.some((c)=>c.id===Ho.nodeId))lp();if(go&&!p.some((c)=>c.id===go.nodeId))o_(!0);if(H&&!o.nodes.some((c)=>c.id===H))tc();else if(H&&!p.some((c)=>c.id===H))tc();let b=p.length>0;if(wc.hidden=b,qo.hidden=!b,Dp.style.display=b?"":"none",Uo)jr.textContent="该项目暂无节点",sr.textContent="当前项目过滤后没有节点；切换到「全部项目」查看全部，或把新节点建到该项目。";else jr.textContent="画布还是空的",sr.textContent="新建一个节点，把一句话交给一个 agent，让它开始工作。";bx(p),Tp(),B()}function c_(){let o=G?.nodes??[];if(!Uo)return o;return o.filter((p)=>(p.directory??Fp)===Uo)}function Jf(){if(!_p)return;let o=Array.isArray(Xp)?Xp:[],p=JSON.stringify([o,Do,Uo]),b=[{value:"",label:"全部项目"}];for(let c of o){let r=Do!==null&&c.directory===Do;b.push({value:c.directory,label:r?`${c.name}（当前）`:`${c.name} (${c.nodeCount})`,title:c.directory})}if(Do&&!o.some((c)=>c.directory===Do))b.push({value:Do,label:`当前项目（${r_(Do)}）`,title:Do});if(p!==V0){V0=p,_p.replaceChildren();for(let c of b){let r=document.createElement("option");if(r.value=c.value,r.textContent=c.label,c.title)r.title=c.title;_p.append(r)}}if(Uo&&!b.some((c)=>c.value===Uo))Uo="";if(_p.value!==Uo)_p.value=Uo}function r_(o){let p=o.replace(/[\\/]+$/,"");if(!p)return o;let b=Math.max(p.lastIndexOf("\\"),p.lastIndexOf("/"));return(b>=0?p.slice(b+1):p)||p}function ox(o){let p=new Map(o.map((f)=>[f.id,f])),b=[...o].sort((f,h)=>f.createdAt-h.createdAt),c=new Map,r=(f,h)=>{let O=c.get(f.id);if(O!==void 0)return O;let S=0;if(f.parentId&&p.has(f.parentId)&&!h.has(f.id))h.add(f.id),S=1+r(p.get(f.parentId),h);return c.set(f.id,S),S},_=new Map,x=new Map,n=0,k=0;for(let f of b){let h=r(f,new Set),O=_.get(h)??0;_.set(h,O+1);let S=yo+O*Ja,E=yo+h*Hf;x.set(f.id,{x:S,y:E,depth:h}),n=Math.max(n,S+vp),k=Math.max(k,E+$b)}return{placed:x,width:n?n+yo:0,height:k?k+yo:0}}function Ff(o,p){let b=D0.get(o.id);if(b)return b;let c=o.position;if(c&&Number.isFinite(c.x)&&Number.isFinite(c.y))return{x:c.x,y:c.y};let r=p.get(o.id);return r?{x:r.x,y:r.y}:{x:yo,y:yo}}function px(o){let p=/^[Nn]?(\d+)$/.exec(String(o??"").trim());if(!p)return null;let b=Number(p[1]);return Number.isInteger(b)&&b>0?b:null}function bk(o){let p=[],b=new Map;for(let c of ep){if(Uo&&(c.directory??Fp)!==Uo)continue;let r=(c.items??[]).filter((h)=>h.kind==="new");if(r.length===0)continue;let _=new Map(r.map((h)=>[h.key,h])),x=new Map,n=o.find((h)=>h.id===c.proposerNodeId),k=n?`${n.numberLabel??`N${n.number??0}`}「${n.title}」`:"提案节点",f=(h,O)=>{let S=x.get(h.key);if(S)return S;let E=null,C=k,M=(D)=>{let y=D?Ep.get(D.id):void 0;return y?{x:y.x,y:y.y}:null};if(h.after){let D=(c.items??[]).find((y)=>y.key===h.after);if(D&&D.kind==="new"&&_.has(D.key)){if(C=`方案项 ${D.key}${D.name?`「${D.name}」`:""}`,!O.has(h.key)){O.add(h.key);let y=f(_.get(D.key),O);E={x:y.x,y:y.y}}}else if(D){let y=D.nodeId?o.find((s)=>s.id===D.nodeId):void 0;if(E=M(y),y)C=`${y.numberLabel??`N${y.number??0}`}「${y.title}」`}else{let y=px(h.after),s=y!==null?o.find((xo)=>xo.number===y):o.find((xo)=>xo.id===h.after);if(E=M(s),s)C=`${s.numberLabel??`N${s.number??0}`}「${s.title}」`}}if(!E){if(E=M(n),E)C=k}if(!E)E={x:yo,y:yo};let W=`${Math.round(E.x)},${Math.round(E.y)}`,Q=b.get(W)??0;b.set(W,Q+1);let v={x:E.x+Q*(vp+24),y:E.y+Hf,parentLabel:C};return x.set(h.key,v),v};for(let h of r){let O=f(h,new Set);p.push({proposal:c,item:h,x:O.x,y:O.y,parentLabel:O.parentLabel})}}return p}function ck(o){let{proposal:p,item:b}=o,c=T("bp-node bp-proposal-ghost");c.dataset.proposalId=p.id,c.style.left=`${o.x}px`,c.style.top=`${o.y}px`,c.title=`方案 ${p.label??`F${p.number}`} 待确认：点击查看或编辑`;let r=T("bp-node-head"),x=`${b.numberLabel??(b.nodeNumber!==void 0?`N${b.nodeNumber}`:"")} ${b.name??b.key}`.trim(),n=u("bp-node-title",x);n.title=x;let k=u("bp-proposal-badge","方案待确认");r.append(n,k);let f=T("bp-node-status");f.append(u("bp-proposal-label",p.label??`F${p.number}`),u("bp-agent-badge",`[${b.type??Ro}]`));let h=T("bp-node-prompt",(b.description??"").trim()||"（无描述）"),O=T("bp-proposal-parent",`接在 ${o.parentLabel}`);return c.append(r,f,h,O),c}function bx(o){if(Go)return;let p=(Array.isArray(Xp)?Xp.length:0)>1,{placed:b}=ox(o);Ep=new Map(o.map((f)=>[f.id,Ff(f,b)]));let c=bk(o),r=JSON.stringify([p,Array.isArray(Z)?Z.map((f)=>[f.id,f.name]):null,o.map((f)=>{let h=Ep.get(f.id)??{x:yo,y:yo};return[f.id,f.numberLabel??null,f.title,f.prompt,f.parentId,f.status,f.pendingCount??0,f.waitingReason??null,f.agent??Ro,f.error??null,f.directory??null,f.description??"",f.lastNote??"",f.receiptCount??0,f.receiptKind??null,f.flag??0,f.hasRun===!0,cx(f),__(f),Array.isArray(f.versions)?f.versions.map((O)=>[O.number,O.current===!0,O.title??"",O.lastActiveAt??"",O.running===!0]):null,Math.round(h.x),Math.round(h.y)]}),c.map((f)=>[f.proposal.id,f.proposal.label??`F${f.proposal.number}`,f.item.key,f.item.numberLabel??null,f.item.name??"",f.item.type??"",f.item.description??"",f.parentLabel,Math.round(f.x),Math.round(f.y)])]);if(r===Tf)return;Tf=r;let _=0,x=0;for(let f of[...Ep.values(),...c])_=Math.max(_,f.x+vp),x=Math.max(x,f.y+$b);let n=Math.max(_+yo,1),k=Math.max(x+yo,1);Yp.style.width=`${n}px`,Yp.style.height=`${k}px`,Dp.setAttribute("width",String(n)),Dp.setAttribute("height",String(k)),Dp.setAttribute("viewBox",`0 0 ${n} ${k}`),s0(o,Ep),qo.replaceChildren();for(let f of o){let h=Ep.get(f.id);if(!h)continue;qo.append(hk(f,h.x,h.y,p))}for(let f of c)qo.append(ck(f));$k()}function s0(o,p){let c=new Map(o.map((_)=>[_.id,_])),r=[];for(let _ of o){if(!_.parentId)continue;let x=p.get(_.parentId),n=p.get(_.id);if(!x||!n)continue;let k=x.x+vp/2,f=x.y+$b,h=n.x+vp/2,O=n.y,S=f+(O-f)/2,E=document.createElementNS("http://www.w3.org/2000/svg","path");E.setAttribute("d",`M ${k} ${f} V ${S} H ${h} V ${O}`);let C=_.status==="running"||c.get(_.parentId)?.status==="running";E.setAttribute("class",C?"bp-edge bp-edge-live":"bp-edge"),r.push(E)}Dp.replaceChildren(...r)}function eb(){Yp.style.transform=`translate(${Ip}px, ${up}px) scale(${ro})`;let o=Za*ro;Po.style.backgroundSize=`${o}px ${o}px`,Po.style.backgroundPosition=`${Ip}px ${up}px`,Z0.textContent=`${Math.round(ro*100)}%`}function G0(o,p,b){let c=Math.min(Vf,Math.max(l0,o));if(Math.abs(c-ro)<0.0001)return;let r=(p-Ip)/ro,_=(b-up)/ro;ro=c,Ip=p-r*ro,up=b-_*ro,eb(),lr()}function rk(){let o=c_();if(o.length===0){Ip=0,up=0,ro=1,eb(),lr();return}let{placed:p}=ox(o),b=1/0,c=1/0,r=-1/0,_=-1/0;for(let O of o){let S=Ff(O,p);b=Math.min(b,S.x),c=Math.min(c,S.y),r=Math.max(r,S.x+vp),_=Math.max(_,S.y+$b)}let x=r-b,n=_-c,k=Po.getBoundingClientRect(),f=Math.max(k.width-yo*2,50),h=Math.max(k.height-yo*2,50);if(x<=f&&n<=h)ro=1;else ro=Math.min(1,Math.max(l0,Math.min(f/x,h/n)));Ip=(k.width-x*ro)/2-b*ro,up=(k.height-n*ro)/2-c*ro,eb(),lr()}async function lr(){try{await Jb.storage.set(Kf,{x:Math.round(Ip),y:Math.round(up),zoom:Math.round(ro*1000)/1000})}catch{}}async function _k(){try{let o=await Jb.storage.get(Kf);if(!o||typeof o!=="object")return;let p=typeof o.x==="number"&&Number.isFinite(o.x)?o.x:0,b=typeof o.y==="number"&&Number.isFinite(o.y)?o.y:0,c=typeof o.zoom==="number"&&Number.isFinite(o.zoom)?o.zoom:1;Ip=p,up=b,ro=Math.min(Vf,Math.max(l0,c)),eb()}catch{}}function Zf(){Bp.classList.add("bp-interacting")}function gf(){Bp.classList.remove("bp-interacting"),Po.classList.remove("bp-panning")}function xk(){Po.addEventListener("pointerdown",(p)=>{if(p.button!==0)return;nb=!1;let b=p.target;if(!b)return;let c=b.closest("[data-node-id]");if(c){if(b.closest(".bp-node-drag")&&c.dataset.nodeId)p.preventDefault(),nk(c,c.dataset.nodeId,p);return}if(b===Po||b===Yp||b===qo)Bo={pointerId:p.pointerId,startClientX:p.clientX,startClientY:p.clientY,originViewX:Ip,originViewY:up,moved:!1},Po.classList.add("bp-panning"),Zf()}),window.addEventListener("pointermove",(p)=>{if(Go){let b=(p.clientX-Go.startClientX)/ro,c=(p.clientY-Go.startClientY)/ro;if(!Go.moved&&Math.hypot(b,c)<_f)return;Go.moved=!0;let r=Math.round(Go.originX+b),_=Math.round(Go.originY+c),x={x:r,y:_};if(D0.set(Go.id,x),Ep.set(Go.id,x),Go.card.style.left=`${r}px`,Go.card.style.top=`${_}px`,G)s0(G.nodes,Ep);return}if(Bo){let b=p.clientX-Bo.startClientX,c=p.clientY-Bo.startClientY;if(!Bo.moved&&Math.hypot(b,c)<_f)return;Bo.moved=!0,Ip=Bo.originViewX+b,up=Bo.originViewY+c,eb()}});let o=(p)=>{if(Go&&Go.pointerId===p.pointerId){let b=Go;if(Go=null,b.card.classList.remove("bp-dragging"),gf(),b.moved){nb=!0;let c=D0.get(b.id);if(c&&G)s0(G.nodes,Ep),fk(b.id,c)}return}if(Bo&&Bo.pointerId===p.pointerId){let b=Bo;if(Bo=null,gf(),b.moved)nb=!0,lr()}};window.addEventListener("pointerup",o),window.addEventListener("pointercancel",o)}function nk(o,p,b){let c=Ep.get(p);if(!c)return;Go={id:p,card:o,pointerId:b.pointerId,startClientX:b.clientX,startClientY:b.clientY,originX:c.x,originY:c.y,moved:!1},o.classList.add("bp-dragging"),Zf()}async function fk(o,p){try{let b=await K("PATCH",`/nodes/${encodeURIComponent(o)}`,{position:p});if(b.status<200||b.status>=300)z(`节点位置保存失败：${Y(b.json,b.status)}（画布上保留新位置）`)}catch(b){z(`节点位置保存失败：${J(b)}（画布上保留新位置）`)}}function vr(o){return o.flag===1||o.flag===2?o.flag:0}function ak(o){return((Array.isArray(Z)?Z.find((c)=>c.id===o):null)?.name||o||Ro).trim().toUpperCase()}function Qf(o){if(o.numberLabel)return o.numberLabel;return typeof o.number==="number"&&o.number>0?`N${o.number}`:""}function cx(o){if(typeof o.versionCount==="number"&&Number.isFinite(o.versionCount)&&o.versionCount>=0)return Math.floor(o.versionCount);if(Array.isArray(o.versions))return o.versions.length;return o.hasRun===!0||o.sessionId?1:1}function __(o){if(typeof o.currentVersion==="number"&&Number.isFinite(o.currentVersion)&&o.currentVersion>=0)return Math.floor(o.currentVersion);let p=Array.isArray(o.versions)?o.versions.find((b)=>b&&b.current===!0):null;if(p&&typeof p.number==="number")return p.number;return cx(o)||1}function kk(o){let p=cx(o),b=__(o);return p>1||p>0&&b>p}function Tk(o){if(o.status==="running")return{state:"run",word:"执行中",glyph:""};if(o.status==="waiting")return{state:"ask",word:"待批准",glyph:"!",title:o.waitingReason?`等待：${o.waitingReason}`:"等待批准或表单答复"};if(o.status==="error")return{state:"ask",word:"失败",glyph:"!",title:o.error??void 0};if(o.status==="idle"){if(o.hasRun!==!0)return{state:"idle",word:"等待指令",glyph:"−"};if(o.receiptKind==="answer")return{state:"ask",word:"待回答",glyph:"?"};if(o.receiptKind==="confirm")return{state:"ask",word:"待确认",glyph:"!",confirm:!0};return{state:"done",word:"交了",glyph:"✓"}}return{state:"idle",word:"空闲",glyph:"−"}}function xb(o,p,b,c){let r=$("",o);return r.innerHTML=p,r.title=b,r.setAttribute("aria-label",c),r}function hk(o,p,b,c){let r=o.agent||Ro,_=Tk(o),x=vr(o),n=o.status==="running",k=o.status==="waiting",f=__(o),h=Qf(o),O=T("bp-node");if(O.dataset.nodeId=o.id,O.dataset.status=o.status,O.dataset.tone=_.state,O.dataset.flag=String(x),O.style.left=`${p}px`,O.style.top=`${b}px`,O.tabIndex=0,o.id===H)O.classList.add("bp-selected");let S=["nbrick",`o-${_.state}`,"ncompact","ntree","ndock"];if(_.state==="ask"&&!_.confirm)S.push("live");if(_.confirm)S.push("is-confirm");if(x>0)S.push("is-marked");if(x===2)S.push("is-marked-red");if(o.id===H)S.push("sel");let E=T(S.join(" ")),C=T("bhead"),M=document.createElement("i");M.className="num";let W=u("node-role-kind",ak(r));W.title=`节点类型：${xx(r)}`;let Q=u("node-role-number",h);Q.title=h,M.append(W,Q);let v=u("node-tools");v.setAttribute("role","group"),v.setAttribute("aria-label","节点管理");let D=xb("node-switch",ja,"换类型","切换节点类型");D.dataset.action="switch-agent";let y=xb("node-delete",da,"删除节点","删除节点");y.dataset.action="delete",v.append(D,y);let s=u("bname",o.title);s.title=o.title;let xo=u("node-actions");xo.setAttribute("role","group"),xo.setAttribute("aria-label","节点操作");let wo=x===0?"标为黄色":x===1?"标为红色":"取消标记",ao=xb("node-mark"+(x>0?" is-on":""),x>0?ma:sa,wo,"标记节点");if(ao.dataset.action="flag",ao.setAttribute("aria-pressed",x>0?"true":"false"),xo.append(ao),kk(o)){let Yo=$(`v${f}`,"node-versions");Yo.dataset.action="versions",Yo.title="版本",Yo.setAttribute("aria-label","切换节点版本"),xo.append(Yo)}let m=xb("node-toggle",n?tf:Df,n?"停止节点":k?H0:o.status==="error"&&o.error?o.error:"启动节点",n?"停止节点":"启动节点");m.dataset.action=n?"stop":"run",xo.append(m),C.append(M,v,s,xo);let Ao=T(`band s-${_.state}`),V=T("cell rail node-status-mark");if(V.title=_.title||_.word,_.state==="run")V.innerHTML='<i class="ld ld-wave"><b></b><b></b><b></b></i>';else{let Yo=document.createElement("i");Yo.textContent=_.glyph,V.append(Yo)}let F=T("cell txt"),R=(o.description??"").trim(),g=(o.lastNote??"").trim()||R||o.prompt.replace(/\s+/g," ").trim()||"（无任务描述）",Co=T("r1 r1-two");Co.title=g;let hp=u("r1-gap");hp.setAttribute("aria-hidden","true");let ip=u("node-tree-status",_.word);if(_.title)ip.title=_.title;Co.append(hp,ip,document.createTextNode(g)),F.append(Co),Ao.append(V,F),E.append(C,Ao);let Op=$("","bp-node-drag");Op.title="按住拖动节点",Op.setAttribute("aria-label","拖动节点");for(let Yo=0;Yo<6;Yo+=1)Op.append(u("bp-node-drag-dot"));let Qp=T("bp-card-side"),bo=xb("bp-card-side-btn",nf,"在它后面新建子节点","在它后面新建子节点");bo.dataset.action="add-child";let Lp=xb("bp-card-side-btn",Qa,"删除节点（移入回收站）","删除节点");Lp.dataset.action="delete",Qp.append(bo,Lp);let d=xb("bp-card-bottom-add",nf,"在它后面新建子节点","在它后面新建子节点");return d.dataset.action="add-child",O.append(Op,E,Qp,d),O}function ik(o){if(o.status==="waiting"){let p=o.pendingCount??0,b=o.waitingReason?` · ${o.waitingReason}`:"";return`${xf.waiting}${p>0?` (${p})`:""}${b}`}return xf[o.status]??o.status}function B(){let o=new Map((G?.nodes??[]).map((O)=>[O.id,O]));for(let O of qo.querySelectorAll(".bp-node")){let S=O.dataset.nodeId??"",E=o.get(S);if(!E)continue;let C=E.status==="running",M=E.status==="waiting",W=O.querySelector(".bp-card-play, .node-toggle");if(W)W.innerHTML=C?tf:Df,W.dataset.action=C?"stop":"run",W.disabled=C?w.has(`stop:${S}`):w.has(`run:${S}`),W.title=C?"停止节点":M?H0:E.status==="error"&&E.error?E.error:"启动节点",W.setAttribute("aria-label",C?"停止节点":"启动节点");let Q=O.querySelector(".node-mark");if(Q){let D=vr(E);Q.disabled=w.has(`flag:${S}`),Q.classList.toggle("is-on",D>0),Q.dataset.flag=String(D),Q.setAttribute("aria-pressed",D>0?"true":"false")}let v=O.querySelector(".node-switch");if(v)v.disabled=w.has(`agent:${S}`);for(let D of O.querySelectorAll('.node-delete, .bp-card-side-btn[data-action="delete"]'))D.disabled=w.has(`del:${S}`)}let p=H?o.get(H):void 0,b=p?.status==="running",c=p?.status==="waiting",r=p?rp===p.id:!1,_=p?w.has(`edit:${p.id}`):!1;db.textContent=p?.status==="error"?"重试":"运行",db.disabled=!p||b||w.has(`run:${H}`),db.title=c?H0:p?.status==="error"?"清除失败状态并重新发送节点任务":"",Xc.disabled=!p||w.has(`run:${H??""}`),Jr.disabled=!p||!b||w.has(`stop:${H}`),Fr.disabled=!p||r||_,gb.disabled=!p||w.has(`del:${H}`),Zr.disabled=!r||_,Qr.disabled=_,dr.disabled=!p||w.has("say");let x=p?w.has(`model:${p.id}`):!1,n=Array.isArray(ho)&&ho.length>0,k=ob(bb(So.value));So.disabled=!p||x||!n,Fo.disabled=!p||x||!k||k.variants.length===0;let f=p?w.has(`agent:${p.id}`):!1;Jo.disabled=!p||f||!Array.isArray(Z)||Z.length===0;let h=w.has("start-all")||w.has("stop-all");Kr.disabled=h,Dr.disabled=h}function df(){for(let o of qo.querySelectorAll(".bp-node"))o.classList.toggle("bp-selected",o.dataset.nodeId===H)}function m0(o){if(H===o)return;Cb(),ix(),H=o,Pr="",Xr=null,pp.value="",kx(),hx(),xp.hidden=!1,lo.replaceChildren(T("bp-msg-empty","加载消息中…")),df(),Tp(),B(),a_(o)}function tc(){if(H===null&&xp.hidden)return;Cb(),ix(),H=null,Pr="",Xr=null,pp.value="",kx(),hx(),xp.hidden=!0,lo.replaceChildren(),df(),B()}function Tp(){let o=G?.nodes.find((O)=>O.id===H);if(!o){if(!H)xp.hidden=!0;return}xp.hidden=!1,Cr.dataset.status=o.status;let p=o.numberLabel?`${o.numberLabel} ${o.title}`:o.title;Qb.textContent=p,Qb.title=p,Y0.textContent=ik(o);let b=o.numberLabel??(typeof o.number==="number"?`N${o.number}`:""),c=xx(o.agent||Ro);d0.textContent=[b?`编号 ${b}`:"",`类型 ${c}`].filter(Boolean).join(" · ");let r=(o.description??"").trim();qb.hidden=!r,qb.textContent=r?`简介：${r}`:"",qb.title=r;let _=(o.lastNote??"").trim();Bb.hidden=!_,Bb.textContent=_?`近况：${_}`:"",Bb.title=_;let x=o.directory??null;tr.textContent=x?`项目：${x}`:"项目：默认目录（未记录）",tr.title=x??"该节点创建时未记录目录（旧数据），按默认目录处理";let n=o.status==="error";if(Ac.hidden=!n,n)J0.textContent=o.error||"节点执行失败";let k=o.prompt.trim();Ic.textContent=k||"（无任务描述）",Ic.classList.toggle("bp-placeholder",!k);let f=rp===o.id;if(!f&&rp!==null)ix();if(Qb.hidden=f,Ic.hidden=f,Uc.hidden=!f,f)Pc();if(ap&&ap.nodeId!==o.id)Cb();let h=U1(o.id);if(gb.textContent=h?"再点一次确认删除":"删除节点",ab.hidden=!h,ap!==null&&!h)Cb();if(Sk(o),wk(o),A1(o)){if(Ub!==o.id)hx()}else{let O=Rr==="running"||Rr==="waiting";if(hb||Ub===o.id){if(S1(),O)a_(o.id)}}Rr=o.status,B()}function oc(o){return JSON.stringify([o.providerID,o.id])}function ob(o){if(!o||!Array.isArray(ho))return null;return ho.find((p)=>p.providerID===o.providerID&&p.id===o.id)??null}function rx(o){return`${o.providerID} / ${o.name||o.id}`}function jf(o){if(!o)return"默认模型";let p=ob(o),b=p?p.name||p.id:o.id;return o.variant?`${b} · ${o.variant}`:b}function bb(o){if(!o)return null;try{let p=JSON.parse(o);if(Array.isArray(p)&&typeof p[0]==="string"&&typeof p[1]==="string")return{providerID:p[0],id:p[1]}}catch{}return null}async function _x(o=!1){if(S0)return;if(Hr&&!o)return;S0=!0;try{let p=await K("GET","/models");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.models))ho=p.json.models,Hr=!0,tp=null;else ho=null,tp=Y(p.json??{},p.status)}catch(p){ho=null,tp=J(p)}finally{if(S0=!1,!Zo.hidden)qf();if(!xp.hidden)Tp();if(!Qo.hidden)L1()}}async function x_(o=!1){if(i0)return;if(!o&&Xp!==null)return;i0=!0;try{let p=await K("GET","/projects");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.projects))Xp=p.json.projects,h0=null;else h0=Y(p.json??{},p.status)}catch(p){h0=J(p)}finally{if(i0=!1,Jf(),!Zo.hidden)mf(!0)}}function Ok(){let o=[];if(Array.isArray(Xp)){for(let b of Xp)if(!o.includes(b.directory))o.push(b.directory)}let p=Do||Fp;if(!o.includes(p))o.push(p);return o}function sf(o){if(Uo&&o.includes(Uo))return Uo;let p=Do||Fp;if(o.includes(p))return p;return o[0]??p}function mf(o=!1){if(!Mo)return;let p=Mo.value,b=Ok();Mo.replaceChildren();for(let r of b){let _=document.createElement("option");_.value=r,_.textContent=`${r_(r)} — ${r}`,_.title=r,Mo.append(_)}let c=o&&p&&b.includes(p)?p:sf(b);if(Mo.value=c,Mo.value!==c)Mo.value=b[0]??""}var wb={key:"",variant:""};function qf(){if(!co)return;let o=wb.key;co.replaceChildren();let p=document.createElement("option");p.value="";let b=Up?.defaultModel??null;if(Array.isArray(ho)){p.textContent=b?`默认（${jf(b)}）`:"默认（跟随 OpenCode）",p.title=b?"使用设置里的默认模型":"不指定模型，由 OpenCode 决定",co.disabled=!1,co.append(p);for(let c of ho){let r=document.createElement("option");r.value=oc(c),r.textContent=rx(c),r.title=`${c.providerID}/${c.id}`,co.append(r)}if(co.value=o,co.value!==o)co.value=""}else if(tp!==null)p.textContent="模型列表加载失败（将使用默认模型）",co.disabled=!0,co.append(p),co.value="";else p.textContent="加载模型列表中…",co.disabled=!0,co.append(p),co.value="";Bf(wb.variant)}function Bf(o=""){if(!Lo)return;let p=bb(co.value),b=ob(p),c=b&&Array.isArray(b.variants)?b.variants:[];Lo.replaceChildren();let r=document.createElement("option");r.value="",r.textContent="默认",Lo.append(r);for(let _ of c){let x=document.createElement("option");x.value=_.id,x.textContent=_.id,Lo.append(x)}if(o&&!c.some((_)=>_.id===o)){let _=document.createElement("option");_.value=o,_.textContent=o,Lo.append(_)}Lo.value=o,Lo.disabled=!p||!b||c.length===0}function Rf(){let o=Up?.defaultModel??null;wb={key:o?oc(o):"",variant:o?.variant??""},qf()}function Ek(){let o=bb(co.value);if(!o)return null;let p=Lo.value||void 0;return p?{...o,variant:p}:o}function Ak(o){return JSON.stringify([o.id,o.model??null,Array.isArray(ho)?ho.map((p)=>[p.providerID,p.id,p.name,p.variants.map((b)=>b.id).join("|")]):null,tp])}function lf(o){let p=ob(bb(So.value)),b=p&&Array.isArray(p.variants)?p.variants:[];Fo.replaceChildren();let c=document.createElement("option");c.value="",c.textContent="默认",Fo.append(c);for(let r of b){let _=document.createElement("option");_.value=r.id,_.textContent=r.id,Fo.append(_)}if(o&&!b.some((r)=>r.id===o)){let r=document.createElement("option");r.value=o,r.textContent=o,Fo.append(r)}Fo.value=o}function Sk(o){let p=o.model??null;if(yr.textContent=`当前模型：${jf(p)}`,yr.title=p?`${p.providerID}/${p.id}${p.variant?" · "+p.variant:""}`:"跟随 OpenCode 默认模型",w.has(`model:${o.id}`))return;let b=Ak(o),c=p?oc(p):"",r=p?.variant??"";if(b!==Af){Af=b,So.replaceChildren();let k=document.createElement("option");if(k.value="",k.textContent=Array.isArray(ho)?"默认模型":tp!==null?"模型列表加载失败":"默认模型（加载中…）",So.append(k),Array.isArray(ho))for(let f of ho){let h=document.createElement("option");h.value=oc(f),h.textContent=rx(f),h.title=`${f.providerID}/${f.id}`,So.append(h)}if(p&&!ob(p)){let f=document.createElement("option");f.value=c,f.textContent=`${p.providerID} / ${p.id}`,So.append(f)}if(So.value=c,So.value!==c)So.value="";lf(r)}let _=w.has(`model:${o.id}`),x=ob(bb(So.value)),n=x&&Array.isArray(x.variants)?x.variants:[];So.disabled=!Array.isArray(ho)||ho.length===0||_,Fo.disabled=_||!x||n.length===0}function Uk(){let o=bb(So.value);if(!o)return null;let p=Fo.value||void 0;return p?{...o,variant:p}:o}async function wf(){let o=H;if(!o)return;let p=`model:${o}`;if(w.has(p))return;if(!Array.isArray(ho)){z("模型列表尚未加载，无法切换模型","error"),Tp();return}let b=Uk();w.add(p),B();try{let c=await K("POST",`/nodes/${encodeURIComponent(o)}/model`,{model:b});if(c.status>=200&&c.status<300){let r=c.json?.node;if(r&&r.id===o&&G){let _=G.nodes.map((x)=>x.id===o?{...x,model:r.model??null}:x);so({nodes:_,liveCount:G.liveCount})}_o()}else z(`切换模型失败：${Y(c.json??{},c.status)}`,"error")}catch(c){z(`切换模型失败：${J(c)}`,"error")}finally{w.delete(p),Tp(),B()}}function xx(o){let p=Array.isArray(Z)?Z.find((b)=>b.id===o):null;if(p&&p.name&&p.name!==o)return`${p.name} (${o})`;return o}function Jc(o){return o.name&&o.name!==o.id?`${o.name} (${o.id})`:o.id}async function n_(o=!1){if(U0)return;if(zc&&!o)return;U0=!0;try{let p=await K("GET","/agents");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.agents))Z=p.json.agents,zc=!0,Sp=null;else Z=null,Sp=Y(p.json??{},p.status)}catch(p){Z=null,Sp=J(p)}finally{if(U0=!1,!Zo.hidden)vf();if(!xp.hidden)Tp();if(!Qo.hidden)L1()}}function nx(){return Up?.defaultAgent?.trim()||Ro}var yc=null;function vf(){if(!Oo)return;Oo.replaceChildren();let o=nx(),p=document.createElement("option");if(p.value="",p.textContent=`默认（${o}）`,p.title="使用设置里的默认节点类型",Oo.append(p),Array.isArray(Z)&&Z.length>0){Oo.disabled=!1;for(let c of Z){let r=document.createElement("option");r.value=c.id,r.textContent=Jc(c),r.title=`节点类型（OpenCode agent）：${c.id}`,Oo.append(r)}let b=yc===null?o:yc;if(Oo.value=b,Oo.value!==b)Oo.value=""}else if(Sp!==null)p.textContent=`节点类型列表加载失败（将使用默认 ${o}）`,Oo.disabled=!0,Oo.value="";else p.textContent="加载节点类型中…",Oo.disabled=!0,Oo.value=""}function Cf(){yc=null,vf()}function gk(){return Oo.value||""}function Rk(o){return JSON.stringify([o.id,o.agent??Ro,Array.isArray(Z)?Z.map((p)=>[p.id,p.name]):null,Sp])}function wk(o){let p=o.agent||Ro;if(Yr.textContent=`当前类型：${xx(p)}`,Yr.title=`节点类型（OpenCode agent）：${p}`,w.has(`agent:${o.id}`))return;let b=Rk(o);if(b!==Sf){if(Sf=b,Jo.replaceChildren(),Array.isArray(Z))for(let r of Z){let _=document.createElement("option");_.value=r.id,_.textContent=Jc(r),_.title=`节点类型（OpenCode agent）：${r.id}`,Jo.append(_)}if(!Array.isArray(Z)||!Z.some((r)=>r.id===p)){let r=document.createElement("option");r.value=p,r.textContent=Sp!==null&&!Array.isArray(Z)?`${p}（类型列表加载失败）`:p,Jo.append(r)}}if(Jo.value!==p)Jo.value=p;let c=w.has(`agent:${o.id}`);Jo.disabled=c||!Array.isArray(Z)||Z.length===0}async function Ck(){let o=H;if(!o)return;let p=`agent:${o}`;if(w.has(p))return;if(!Array.isArray(Z)){z("节点类型列表尚未加载，无法切换","error"),Tp();return}let b=Jo.value;w.add(p),B();try{let c=await K("POST",`/nodes/${encodeURIComponent(o)}/agent`,{agent:b});if(c.status>=200&&c.status<300){let r=c.json?.node;if(r&&r.id===o&&G){let _=G.nodes.map((x)=>x.id===o?{...x,agent:r.agent??b}:x);so({nodes:_,liveCount:G.liveCount})}_o()}else z(`切换节点类型失败：${Y(c.json??{},c.status)}`,"error")}catch(c){z(`切换节点类型失败：${J(c)}`,"error")}finally{w.delete(p),Tp(),B()}}function ef(o){for(let p of qo.querySelectorAll("[data-node-id]"))if(p.dataset.nodeId===o)return p;return null}async function Gk(o){let p=`flag:${o}`;if(w.has(p))return;let b=G?.nodes.find((_)=>_.id===o);if(!b)return;let c=vr(b),r=(c+1)%3;if(w.add(p),G){let _=G.nodes.map((x)=>x.id===o?{...x,flag:r}:x);so({...G,nodes:_})}B();try{let _=await K("PATCH",`/nodes/${encodeURIComponent(o)}`,{flag:r});if(_.status>=200&&_.status<300){let x=_.json?.node;if(x&&G){let n=G.nodes.map((k)=>k.id===o?{...k,flag:vr(x)}:k);so({...G,nodes:n})}_o()}else if(z(`标记失败：${Y(_.json??{},_.status)}`,"error"),G){let x=G.nodes.map((n)=>n.id===o?{...n,flag:c}:n);so({...G,nodes:x})}}catch(_){if(z(`标记失败：${J(_)}`,"error"),G){let x=G.nodes.map((n)=>n.id===o?{...n,flag:c}:n);so({...G,nodes:x})}}finally{w.delete(p),B()}}function o1(){if(!Ho)return null;return ef(Ho.nodeId)?.querySelector('[data-action="switch-agent"]')??null}function p1(o,p){let b=Bp.getBoundingClientRect(),c=p.getBoundingClientRect();o.style.visibility="hidden";let r=o.getBoundingClientRect(),_=c.left-b.left;_=Math.max(4,Math.min(_,Math.max(4,b.width-r.width-4)));let x=c.top-b.top-r.height-4;if(x<4)x=c.bottom-b.top+4;o.style.left=`${_}px`,o.style.top=`${x}px`,o.style.visibility=""}function $k(){if(!Ho)return;let o=o1();if(!o){lp();return}p1(Ho.el,o)}function b1(o){if(!Ho)return;let p=o.target;if(p&&(Ho.el.contains(p)||o1()?.contains(p)))return;lp()}function c1(o){if(o.key!=="Escape")return;o.preventDefault(),lp()}function lp(){if(!Ho)return;Ho.el.remove(),document.removeEventListener("pointerdown",b1,!0),document.removeEventListener("keydown",c1,!0),Ho=null}function r1(o,p){let b=Ho?.nodeId===o;if(lp(),b)return;let c=G?.nodes.find((x)=>x.id===o);if(!c)return;let r=T("bp-agent-menu");r.setAttribute("role","menu");let _=c.agent||Ro;if(!Array.isArray(Z)||Z.length===0){if(r.append(T("bp-agent-menu-empty",Sp?"类型列表加载失败":"加载类型列表中…")),!zc||Sp!==null)n_(!0).then(()=>{if(Ho&&Ho.nodeId===o){let x=ef(o)?.querySelector('[data-action="switch-agent"]')??null;if(lp(),x)r1(o,x)}})}else for(let x of Z){let n=$("","bp-agent-menu-item");if(n.setAttribute("role","menuitem"),n.dataset.agent=x.id,n.textContent=Jc(x),x.id===_)n.classList.add("bp-active");n.disabled=w.has(`agent:${o}`),n.addEventListener("click",(k)=>{k.stopPropagation(),lp(),Nk(o,x.id)}),r.append(n)}Bp.append(r),Ho={nodeId:o,el:r},p1(r,p),document.addEventListener("pointerdown",b1,!0),document.addEventListener("keydown",c1,!0)}async function Nk(o,p){let b=`agent:${o}`;if(w.has(b))return;let c=G?.nodes.find((r)=>r.id===o);if(!c)return;if((c.agent||Ro)===p)return;w.add(b),B();try{let r=await K("POST",`/nodes/${encodeURIComponent(o)}/agent`,{agent:p});if(r.status>=200&&r.status<300){let _=r.json?.node;if(_&&_.id===o&&G){let x=G.nodes.map((n)=>n.id===o?{...n,agent:_.agent??p}:n);so({...G,nodes:x})}_o()}else z(`切换节点类型失败：${Y(r.json??{},r.status)}`,"error")}catch(r){z(`切换节点类型失败：${J(r)}`,"error")}finally{if(w.delete(b),H===o)Tp();B()}}function Mk(o){if(!o)return;if(window.clearTimeout(Uf),ic)ic.remove();let p=T("bp-soft-note",o);ic=p,Bp.append(p),Uf=window.setTimeout(()=>{if(ic===p)ic=null;p.remove()},4300)}function _1(o){if(o===void 0||o===null||o==="")return"";let p=typeof o==="number"?new Date(o):new Date(String(o));if(Number.isNaN(p.getTime()))return"";let b=(r)=>String(r).padStart(2,"0");return`${p.getFullYear()===new Date().getFullYear()?"":`${p.getFullYear()}-`}${b(p.getMonth()+1)}-${b(p.getDate())} ${b(p.getHours())}:${b(p.getMinutes())}`}function Pk(o,p=Date.now()){if(o===void 0||o===null||o==="")return"";let b=typeof o==="number"?o:new Date(String(o)).getTime();if(!b||Number.isNaN(b))return"";let c=Math.round((p-b)/60000);if(c<2)return"刚才";if(c<60)return`${c} 分钟前`;if(c<1440)return`${Math.round(c/60)} 小时前`;return _1(b)}function x1(o){if(!o||typeof o!=="object")return null;let p=o,b=Number(p.number);if(!Number.isFinite(b)||b<=0)return null;return{number:Math.floor(b),sessionId:typeof p.sessionId==="string"?p.sessionId:null,createdAt:p.createdAt,lastActiveAt:p.lastActiveAt,title:typeof p.title==="string"?p.title:void 0,current:p.current===!0,running:p.running===!0||p.inBackground===!0}}function n1(o){let b=[...Array.isArray(o.versions)?o.versions.map(x1).filter((c)=>c!==null):[]].sort((c,r)=>c.number-r.number);if(b.length===0)return[{number:1,sessionId:o.sessionId,createdAt:o.createdAt,title:o.title,current:!0}];if(!b.some((c)=>c.current)){let c=__(o),r=b.find((_)=>_.number===c);if(r)r.current=!0;else{let _=c>b.length?c:b.length+1;b.push({number:_,title:o.title,current:!0,fresh:!0})}}return b}function $r(o,p,b){let c=o.map(x1).filter((r)=>r!==null).sort((r,_)=>r.number-_.number);if(c.length===0)return b?n1(b):[];if(!c.some((r)=>r.current)){let r=typeof p==="number"&&p>0?Math.floor(p):c.length,_=c.find((x)=>x.number===r);if(_)_.current=!0;else{let x=r>c.length?r:c.length+1;c.push({number:x,title:b?.title,current:!0,fresh:!0})}}return c}function Xk(o,p,b){let c=o-p,r=Math.min(Math.abs(c),ff+1);if(c===0)return{top:0,height:b,scale:1,opacity:1,z:20,at:"mid"};let _=T0-af,x=1-r*qa,n=Math.abs(c)>ff?0:1-(r-1)*Ba;if(c<0)return{top:-kf-af-r*_,height:T0,scale:x,opacity:n,z:20-r,at:"up"};return{top:b+kf+(r-1)*_,height:T0,scale:x,opacity:n,z:20-r,at:"down"}}function vb(o){if(!o.msg){if(o.msgEl)o.msgEl.remove(),o.msgEl=null;return}if(!o.msgEl)o.msgEl=document.createElement("p"),o.msgEl.className="bp-vs-msg",o.msgEl.setAttribute("role","alert"),o.stack.append(o.msgEl);o.msgEl.textContent=o.msg,o.msgEl.style.top=`${Math.max(84,$b)+8}px`}function fx(o){let p=Math.max(84,$b),b=Math.max(0,Math.min(o.versions.length-1,o.focus));o.focus=b,o.cardEls.forEach(({el:x,card:n,index:k})=>{let f=o.opened&&!o.closing?Xk(k,b,p):{top:0,height:p,scale:1,opacity:k===b?1:0,z:k===b?20:10,at:k===b?"mid":"up"},h=k-b;x.dataset.at=f.at,x.style.top=`${f.top}px`,x.style.height=`${f.height}px`,x.style.transform=`scale(${f.scale})`,x.style.opacity=String(f.opacity),x.style.zIndex=String(f.z),x.style.transitionDelay=o.opened&&!o.closing?"0s":`${Math.min(Math.abs(h),3)*0.03}s`,x.style.pointerEvents=f.opacity?"auto":"none";let O=k===b,S=o.metaEls.get(k);if(S){if(S.hidden=!O,O){let E=n.fresh?"":n.lastActiveAt?`最后动 ${Pk(n.lastActiveAt)}`:"",C=n.current?"图上现在用的就是这一版":n.fresh?"":"停在这里一会儿就切到这一版";S.textContent=[E,C].filter(Boolean).join(" · ")}}});let c=o.rail.querySelectorAll("button");if(c[0])c[0].disabled=b<=0;if(c[1])c[1].disabled=b>=o.versions.length-1;let r=o.rail.querySelector("b");if(r)r.textContent=`${b+1} / ${o.versions.length}`;o.rail.querySelectorAll(".bp-vs-dots > i").forEach((x,n)=>{if(n===b)x.setAttribute("data-on","");else x.removeAttribute("data-on")}),vb(o)}function Ik(o){o.rail.replaceChildren();let p=$("↑","");p.type="button",p.title="上一张",p.setAttribute("aria-label","上一张"),p.addEventListener("click",(x)=>{x.stopPropagation(),Yc(o,-1)});let b=document.createElement("b"),c=$("↓","");c.type="button",c.title="下一张",c.setAttribute("aria-label","下一张"),c.addEventListener("click",(x)=>{x.stopPropagation(),Yc(o,1)});let r=u("bp-vs-dots");r.setAttribute("aria-hidden","true"),o.versions.forEach((x,n)=>{let k=document.createElement("i");if(n===o.focus)k.setAttribute("data-on","");k.addEventListener("click",(f)=>{f.stopPropagation(),ax(o,n)}),r.append(k)});let _=document.createElement("small");_.append(u("","滚轮或 ↑↓ 翻"),u("","Esc 收起")),o.rail.append(p,b,c,r,_)}function f_(o){for(let p of o.cardEls)p.el.remove();o.cardEls=[],o.metaEls.clear(),o.versions.forEach((p,b)=>{let c=T("bp-vs-card"+(p.current?" is-current":"")+(p.fresh?" is-fresh":""));if(c.setAttribute("role","button"),c.setAttribute("aria-label",`第 ${p.number} 版`),p.current)c.setAttribute("aria-current","true");let r=T("bp-vs-head"),_=document.createElement("i");_.textContent=`v${p.number}`;let x=u("",p.fresh?"当前会话尚未开始":_1(p.createdAt??p.lastActiveAt));if(x.title=x.textContent??"",r.append(_,x),p.current){let f=document.createElement("em");f.textContent="正在用",r.append(f)}else if(p.running){let f=document.createElement("em");f.className="is-run",f.textContent="在后台跑",r.append(f)}let n=document.createElement("b");n.className="bp-vs-title",n.textContent=p.fresh?o.nodeTitle||`第 ${p.number} 版`:p.title||`第 ${p.number} 版的对话`,n.title=n.textContent;let k=document.createElement("p");k.className="bp-vs-meta",k.hidden=!0,c.append(r,n,k),c.addEventListener("click",(f)=>{if(f.stopPropagation(),o.focus!==b)ax(o,b);else if(p.fresh)q0(o)}),o.cardEls.push({el:c,card:p,index:b}),o.metaEls.set(b,k),o.stack.insertBefore(c,o.rail)}),Ik(o),fx(o)}function er(o){if(window.clearTimeout(o.switchTimer),!o.opened||o.closing)return;let p=o.versions[o.focus];if(!p||p.fresh)return;if(p.current||o.used===p.number)return;o.switchTimer=window.setTimeout(()=>{if(go!==o||o.closing)return;f1(o,p)},la)}function ax(o,p){let b=Math.max(0,Math.min(o.versions.length-1,p));if(b===o.focus){let r=o.versions[o.focus];if(r&&r.fresh)q0(o);else er(o);return}o.focus=b,fx(o);let c=o.versions[o.focus];if(c&&c.fresh)q0(o);else er(o)}function Yc(o,p){ax(o,o.focus+p)}function f1(o,p){let b=o.switchChain.catch(()=>{return}).then(async()=>{if(go!==o)return;if(o.used===p.number)return;o.msg="",vb(o);try{let c=await K("POST",`/nodes/${encodeURIComponent(o.nodeId)}/versions/switch`,{number:p.number});if(go!==o)return;if(c.status>=200&&c.status<300){o.used=p.number,o.versions=o.versions.map((_)=>({..._,current:_.number===p.number,fresh:_.number===p.number?!1:_.fresh}));let r=o.versions.findIndex((_)=>_.number===p.number);if(r>=0)o.focus=r;if(G){let _=G.nodes.map((x)=>x.id===o.nodeId?{...x,currentVersion:p.number,sessionId:p.sessionId??x.sessionId,versions:o.versions.map((n)=>({...n}))}:x);so({...G,nodes:_})}Mk(`${o.nodeTitle} 换成了第 ${p.number} 版`),f_(o),_o()}else o.msg=`切换版本失败：${Y(c.json??{},c.status)}`,vb(o)}catch(c){o.msg=`切换版本失败：${J(c)}`,vb(o)}});return o.switchChain=b.catch(()=>{return}),b}async function q0(o){if(o.creating||o.closing)return;let p=o.versions[o.focus];if(!p||!p.fresh)return;o.creating=!0,window.clearTimeout(o.switchTimer);try{let b=await K("POST",`/nodes/${encodeURIComponent(o.nodeId)}/versions`,{});if(go!==o)return;if(b.status>=200&&b.status<300){let c=G?.nodes.find((n)=>n.id===o.nodeId),r=b.json??{},_=null,x;if(Array.isArray(r.versions))x=typeof r.currentVersion==="number"?r.currentVersion:void 0,_=$r(r.versions,x,c);else if(r.node&&Array.isArray(r.node.versions))x=typeof r.node.currentVersion==="number"?r.node.currentVersion:void 0,_=$r(r.node.versions,x,c);if(!_){let n=await K("GET",`/nodes/${encodeURIComponent(o.nodeId)}/versions`);if(n.status>=200&&n.status<300&&n.json&&Array.isArray(n.json.versions))x=typeof n.json.currentVersion==="number"?n.json.currentVersion:x,_=$r(n.json.versions,x,c)}if(_&&_.length>0){o.versions=_;let n=_.find((f)=>f.current);o.used=n?.number??null;let k=_.findIndex((f)=>f.current===!0);o.focus=k>=0?k:Math.max(0,_.findIndex((f)=>f.number===p.number))}else{o.versions=o.versions.map((k)=>k.number===p.number?{...k,fresh:!1,current:!0}:{...k,current:!1,fresh:k.fresh});let n=o.versions.findIndex((k)=>k.number===p.number);o.focus=n>=0?n:o.focus,o.used=p.number}o.msg="",f_(o),_o()}else o.msg=`新建版本失败：${Y(b.json??{},b.status)}`,vb(o)}catch(b){o.msg=`新建版本失败：${J(b)}`,vb(o)}finally{o.creating=!1}}function a1(o){if(window.clearTimeout(o.switchTimer),document.removeEventListener("keydown",k1,!0),o.root.remove(),go===o)go=null}function k1(o){let p=go;if(!p)return;if(o.key==="Escape")o.preventDefault(),o.stopPropagation(),o_();else if(o.key==="ArrowUp")o.preventDefault(),o.stopPropagation(),Yc(p,-1);else if(o.key==="ArrowDown")o.preventDefault(),o.stopPropagation(),Yc(p,1)}function o_(o=!1){let p=go;if(!p)return Promise.resolve();if(p.closing)return p.switchChain.catch(()=>{return});p.closing=!0,window.clearTimeout(p.switchTimer);let b=()=>{p.root.dataset.closing="",delete p.root.dataset.open;let r=typeof window.matchMedia==="function"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;window.setTimeout(()=>{if(go===p)a1(p)},o||r?0:260)};if(o)return b(),Promise.resolve();let c=p.versions[p.focus];if(c&&!c.fresh&&!c.current)return f1(p,c).finally(b);return p.switchChain.catch(()=>{return}).finally(b)}async function uk(o){try{let p=await K("GET",`/nodes/${encodeURIComponent(o.nodeId)}/versions`);if(go!==o||o.closing)return;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.versions)){let b=G?.nodes.find((_)=>_.id===o.nodeId),c=typeof p.json.currentVersion==="number"?p.json.currentVersion:void 0,r=$r(p.json.versions,c,b);if(r.length>0){o.versions=r;let _=r.find((n)=>n.current);o.used=_&&!_.fresh?_.number:null;let x=r.findIndex((n)=>n.current===!0);if(o.focus=x>=0?x:0,!o.closing)f_(o),er(o)}}}catch{}}function Lk(o){if(go&&go.nodeId===o){o_();return}if(go)a1(go);let p=G?.nodes.find((S)=>S.id===o),b=Ep.get(o);if(!p||!b)return;lp();let c=Math.max(84,$b),r=T("bp-vs"),_=T("bp-vs-dim");_.addEventListener("pointerdown",(S)=>{S.stopPropagation(),o_()});let x=T("bp-vs-stack");x.tabIndex=-1,x.setAttribute("role","dialog"),x.setAttribute("aria-modal","true"),x.setAttribute("aria-label",`${p.title} 的版本`),x.style.left=`${b.x}px`,x.style.top=`${b.y}px`,x.style.width=`${vp}px`,x.style.height=`${c}px`,x.addEventListener("pointerdown",(S)=>S.stopPropagation()),x.addEventListener("click",(S)=>S.stopPropagation());let n=T("bp-vs-rail");n.style.left=`${vp+12}px`;let k=n1(p),f=Math.max(0,k.findIndex((S)=>S.current===!0)),h={nodeId:o,nodeTitle:p.title,root:r,stack:x,rail:n,msgEl:null,versions:k,focus:f,opened:!1,closing:!1,msg:"",used:k[f]&&!k[f].fresh?k[f].number:null,creating:!1,wheelAcc:0,wheelAt:0,switchTimer:0,switchChain:Promise.resolve(),cardEls:[],metaEls:new Map};go=h,x.addEventListener("wheel",(S)=>{S.preventDefault(),S.stopPropagation();let E=performance.now();if(E-h.wheelAt<140)return;if(h.wheelAcc+=S.deltaY,Math.abs(h.wheelAcc)>=40)Yc(h,h.wheelAcc>0?1:-1),h.wheelAcc=0,h.wheelAt=E},{passive:!1}),r.append(_,x),r.addEventListener("wheel",(S)=>{S.preventDefault(),S.stopPropagation()},{passive:!1}),x.append(n),Yp.append(r),f_(h),document.addEventListener("keydown",k1,!0);try{x.focus({preventScroll:!0})}catch{x.focus()}let O=typeof requestAnimationFrame==="function"?requestAnimationFrame:(S)=>window.setTimeout(()=>S(Date.now()),16);O(()=>O(()=>{if(go!==h)return;h.opened=!0,r.dataset.open="",r.removeAttribute("data-closing"),fx(h),er(h)})),uk(h)}function kx(){if(wp=[],p_=null,Lr="",Ap)Ap.replaceChildren(),Ap.hidden=!0}function Wk(){if(wp.length===0&&Lr===""&&p_===null)return;kx()}async function zk(o){let p;try{p=await K("GET",`/nodes/${encodeURIComponent(o)}/pending`)}catch(b){Lc(`服务不可用：${J(b)}`);return}if(H!==o)return;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.pending))wp=p.json.pending,p_=o,T1();else if(p.status!==404)z(`读取待办失败：${Y(p.json??{},p.status)}`,"error")}function T1(){let o=JSON.stringify(wp);if(o===Lr)return;if(Lr=o,Ap.replaceChildren(),Ap.hidden=wp.length===0,wp.length===0)return;Ap.append(T("bp-pending-title",`待处理（${wp.length}）`));let p=p_;for(let b of wp)Ap.append(b.kind==="permission"?i1(b,p):E1(b,p))}function h1(o,p){return`${o??""}::${p}`}function i1(o,p){let b=T("bp-pending-card");b.dataset.pendingKind="permission",b.dataset.pendingId=o.id;let c=T("bp-pending-head");if(c.append(u("bp-pending-kind","权限请求"),u("bp-pending-action",o.action||"unknown")),b.append(c),o.message)b.append(T("bp-pending-msg",o.message));let r=Array.isArray(o.resources)?o.resources:[];if(r.length>0){let f=T("bp-pending-resources");for(let h of r)f.append(T("bp-pending-resource",String(h)));b.append(f)}let _=T("bp-pending-actions"),x=$("批准 (once)","bp-btn bp-btn-primary bp-sm");x.addEventListener("click",()=>void Wc(o,{decision:"once"},{nodeId:p}));let n=$("总是允许 (always)","bp-btn bp-sm");n.addEventListener("click",()=>void Wc(o,{decision:"always"},{nodeId:p}));let k=$("拒绝 (reject)","bp-btn bp-btn-danger bp-sm");return k.addEventListener("click",()=>void Wc(o,{decision:"reject"},{nodeId:p})),_.append(x,n,k),b.append(_),b}function Gf(o){if(o===void 0||o===null)return"";if(Array.isArray(o))return o.map(String).join(",");return String(o)}function Tx(o,p){if(o.hidden)return!1;if(!Array.isArray(o.when)||o.when.length===0)return!0;for(let b of o.when){if(!b||typeof b.key!=="string")continue;let c=Gf(p[b.key])===Gf(b.value);if(b.op==="eq"&&!c)return!1;if(b.op==="neq"&&c)return!1}return!0}function O1(o){let p={};for(let b of o)p[b.field.key]=b.read();return p}function Hk(o,p){if(o.type==="boolean")return p.checked;if(o.type==="multiselect")return Array.from(p.selectedOptions).map((c)=>c.value);return p.value}function Vk(o,p,b,c){let r=T("bp-form-field");r.dataset.fieldKey=p.key;let _=p.title||p.key,x=b[p.key]!==void 0?b[p.key]:p.default;if(p.type==="external"){if(r.append(T("bp-form-label",`${_}（外部内容，无需填写）`)),p.description)r.append(T("bp-form-desc",p.description));if(typeof p.url==="string"&&p.url){let h=document.createElement("a");h.href=p.url,h.target="_blank",h.rel="noreferrer",h.textContent=p.url,h.className="bp-form-link",r.append(h)}return null}let n;if(p.type==="boolean"){let h=document.createElement("label");h.className="bp-form-check";let O=document.createElement("input");if(O.type="checkbox",O.checked=x===!0,h.append(O,u("",_)),r.append(h),p.description)r.append(T("bp-form-desc",p.description));n=O}else{let h=document.createElement("label");if(h.className="bp-form-label",h.textContent=`${_}${p.required?" *":""}`,r.append(h),p.type==="string"&&Array.isArray(p.options)&&p.options.length>0){let O=document.createElement("select");O.className="bp-input";let S=document.createElement("option");S.value="",S.textContent=p.required?"请选择…":"（不填写）",O.append(S);for(let C of p.options){let M=document.createElement("option");if(M.value=String(C.value),M.textContent=C.label||C.value,C.description)M.title=C.description;O.append(M)}let E=typeof x==="string"?x:"";if(O.value=E,O.value!==E)O.value="";n=O}else if(p.type==="multiselect"){let O=document.createElement("select");O.className="bp-input",O.multiple=!0;let S=Array.isArray(p.options)?p.options:[];O.size=Math.min(Math.max(S.length,2),5);let E=new Set(Array.isArray(x)?x.map(String):[]);for(let C of S){let M=document.createElement("option");if(M.value=String(C.value),M.textContent=C.label||C.value,C.description)M.title=C.description;M.selected=E.has(String(C.value)),O.append(M)}n=O}else if(p.type==="number"||p.type==="integer"){let O=document.createElement("input");if(O.type="number",O.className="bp-input",O.step=p.type==="integer"?"1":"any",typeof p.minimum==="number")O.min=String(p.minimum);if(typeof p.maximum==="number")O.max=String(p.maximum);O.value=typeof x==="number"||typeof x==="string"?String(x):"",n=O}else{let O=document.createElement("input");if(O.type=p.format==="email"?"email":p.format==="uri"?"url":p.format==="date"?"date":p.format==="date-time"?"datetime-local":"text",O.className="bp-input",p.placeholder)O.placeholder=p.placeholder;if(typeof p.minLength==="number")O.minLength=p.minLength;if(typeof p.maxLength==="number")O.maxLength=p.maxLength;O.value=typeof x==="string"?x:"",n=O}if(r.append(n),p.description)r.append(T("bp-form-desc",p.description))}let k;k={field:p,wrap:r,read:()=>Hk(p,n)};let f=()=>{let h=Wr.get(o)??{};h[p.key]=k.read(),Wr.set(o,h);let O={};for(let S of c)O[S.field.key]=S.read();O[p.key]=k.read();for(let S of c)S.wrap.hidden=!Tx(S.field,O)};return n.addEventListener("input",f),n.addEventListener("change",f),c.push(k),k}function Kk(o){let p={},b=O1(o);for(let c of o){let r=c.field;if(!Tx(r,b))continue;let _=r.title||r.key,x=b[r.key];if(r.type==="string"){let n=typeof x==="string"?x:x===void 0||x===null?"":String(x);if(n===""){if(r.required)return{answer:p,error:`请填写「${_}」`};continue}p[r.key]=n}else if(r.type==="number"||r.type==="integer"){let n=typeof x==="string"?x.trim():x===void 0||x===null?"":String(x);if(n===""){if(r.required)return{answer:p,error:`请填写「${_}」`};continue}let k=Number(n);if(!Number.isFinite(k))return{answer:p,error:`「${_}」必须是数字`};if(r.type==="integer"&&!Number.isInteger(k))return{answer:p,error:`「${_}」必须是整数`};p[r.key]=k}else if(r.type==="boolean")p[r.key]=x===!0;else if(r.type==="multiselect"){let n=Array.isArray(x)?x.map(String):[];if(n.length===0){if(r.required)return{answer:p,error:`请至少选择一项「${_}」`};continue}p[r.key]=n}else if(typeof x==="string"&&x!=="")p[r.key]=x;else if(r.required)return{answer:p,error:`请填写「${_}」`}}return{answer:p}}function E1(o,p){let b=o.form??{id:o.id,title:o.title??"",fields:[]},c=b.title||o.title||o.id,r=T("bp-pending-card");r.dataset.pendingKind="form",r.dataset.pendingId=o.id;let _=T("bp-pending-head");_.append(u("bp-pending-kind","表单"),u("bp-pending-action",c)),r.append(_);let x=h1(p,o.id),n=Wr.get(x)??{},k=[],f=T("bp-form-fields"),h=Array.isArray(b.fields)?b.fields:[];for(let M of h){if(!M||typeof M.key!=="string"||M.hidden)continue;let W=Vk(x,M,n,k);if(W)f.append(W.wrap)}if(k.length===0)f.append(T("bp-form-desc","这个表单没有可填写的字段，可直接提交。"));let O=O1(k);for(let M of k)M.wrap.hidden=!Tx(M.field,O);r.append(f);let S=T("bp-pending-actions"),E=$("提交","bp-btn bp-btn-primary bp-sm");E.addEventListener("click",()=>{let M=Kk(k);if(M.error){let W=`表单「${c}」：${M.error}`;if(p&&!Eo.hidden)Xo(W);else z(W,"error");return}Wc(o,{body:{answer:M.answer}},{nodeId:p})});let C=$("取消表单","bp-btn bp-sm");return C.addEventListener("click",()=>void Wc(o,{cancel:!0},{nodeId:p})),S.append(E,C),r.append(S),r}function $f(o,p,b){for(let c of[Ap,Tb]){if(!c)continue;for(let r of c.querySelectorAll(".bp-pending-card")){if(r.dataset.pendingKind!==o||r.dataset.pendingId!==p)continue;for(let _ of r.querySelectorAll("button, input, select"))_.disabled=b;r.classList.toggle("bp-pending-busy",b)}}}async function Wc(o,p,b={}){let c=b.nodeId!==void 0?b.nodeId:H;if(!c)return;let r=`reply:${o.kind}:${o.id}`;if(w.has(r))return;w.add(r),$f(o.kind,o.id,!0);let _={kind:o.kind,id:o.id,...p};try{let x=await K("POST",`/nodes/${encodeURIComponent(c)}/reply`,_);if(x.status>=200&&x.status<300){if(H===c){if(wp=wp.filter((k)=>!(k.kind===o.kind&&k.id===o.id)),T1(),G?.nodes.find((k)=>k.id===c))Tp()}if(!Eo.hidden)Zb=Zb.filter((n)=>!(n.nodeId===c&&n.kind===o.kind&&n.id===o.id)),Ox(),Xo(null);Wr.delete(h1(c,o.id)),_o()}else{let n=`提交失败：${Y(x.json??{},x.status)}`;if(!Eo.hidden)Xo(n);else z(n,"error")}}catch(x){let n=`提交失败：${J(x)}`;if(!Eo.hidden)Xo(n);else z(n,"error")}finally{w.delete(r),$f(o.kind,o.id,!1),B()}}function A1(o){return o.status==="running"||o.status==="waiting"||(o.pendingCount??0)>0}function hx(){if(hb=null,Ub=null,Vr="",Rr=null,Wo)Wo.hidden=!0,Wo.scrollTop=0;if(Np)Np.replaceChildren();if(Mp)Mp.textContent="",Mp.classList.remove("bp-placeholder-text");if(Rb)Rb.textContent="";if(Cp)Cp.hidden=!0}function S1(){if(hb=null,Ub=null,Vr="",Wo)Wo.hidden=!0;if(Np)Np.replaceChildren();if(Mp)Mp.textContent="",Mp.classList.remove("bp-placeholder-text");if(Rb)Rb.textContent="";if(Cp)Cp.hidden=!0}async function Dk(){if(!Mr||g0)return;let o=H;if(!o)return;let p=G?.nodes.find((b)=>b.id===o);if(!p||!A1(p)){if(hb||Ub)S1();return}g0=!0;try{let b;try{b=await K("GET",`/nodes/${encodeURIComponent(o)}/live`)}catch{return}if(H!==o)return;if(b.status>=200&&b.status<300&&b.json&&typeof b.json==="object"){if(hb=b.json,Ub=o,tk(),hb.status==="idle"&&p.status!=="idle")_o()}}finally{g0=!1}}function tk(){let o=hb,p=Ub;if(!o||!p||H!==p)return;let b=o.current??{text:"",reasoning:"",tools:[]},c=Array.isArray(b.tools)?b.tools:[],r=typeof b.text==="string"?b.text:"",_=typeof b.reasoning==="string"?b.reasoning:"",x=typeof o.status==="string"?o.status:"";Wo.hidden=!1,F0.textContent=x==="waiting"?"实时输出（等待批准/答复）":"实时输出";let n=JSON.stringify([p,x,r,_,c.map((h)=>[h.name,h.state,h.detail??""])]);if(n===Vr)return;let k=Wo.scrollHeight-Wo.scrollTop-Wo.clientHeight<48;Vr=n,Np.hidden=c.length===0,Np.replaceChildren();for(let h of c){let O=T("bp-liveout-tool");O.dataset.state=h.state;let S=h.name||"tool";O.textContent=`[tool] ${S} ${h.state}${h.detail?" · "+h.detail:""}`,O.title=O.textContent,Np.append(O)}Cp.hidden=_==="",Rb.textContent=_;let f=!r&&c.length===0&&!_;if(Mp.textContent=f?"等待模型输出…":r,Mp.classList.toggle("bp-placeholder-text",f),k)Wo.scrollTop=Wo.scrollHeight}async function a_(o){let p;try{p=await K("GET",`/nodes/${encodeURIComponent(o)}/messages`)}catch(b){Lc(`服务不可用：${J(b)}`);return}if(H!==o)return;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.messages))yk(o,p.json.messages);else if(p.status!==404)z(`读取消息失败：${Y(p.json??{},p.status)}`,"error")}function yk(o,p){let b=JSON.stringify(p),c=Xr===o;if(c&&b===Pr)return;let r=!c||lo.scrollHeight-lo.scrollTop-lo.clientHeight<48;if(Pr=b,Xr=o,lo.replaceChildren(),p.length===0){lo.append(T("bp-msg-empty","还没有消息。点击「运行」让节点开始工作，或在下方发送消息。"));return}for(let _ of p)lo.append(Yk(_));if(r)lo.scrollTop=lo.scrollHeight}function Yk(o){let p=o.role==="user"||o.role==="assistant"?o.role:"other",b=T(`bp-msg bp-msg-${p}`),c=T("bp-bubble"),r=typeof o.text==="string"?o.text:"",_=Array.isArray(o.tools)?o.tools:[];if(r)c.append(T("bp-msg-text",r));for(let x of _)c.append(T("bp-tool",`[tool] ${x}`));if(!r&&_.length===0)c.append(T("bp-tool","…"));return b.append(c),b}async function Oc(o,p){let b=`${p}:${o}`;if(w.has(b))return;w.add(b),B();let c=G?.nodes.find((n)=>n.id===o),r=p==="run"&&c?.status==="error",_=p==="stop"?"stop":"start",x=p==="stop"?"停止":r?"重试":"启动";try{let n=await K("POST",`/nodes/${encodeURIComponent(o)}/${_}`);if(!(n.status>=200&&n.status<300))z(`${x}失败：${Y(n.json??{},n.status)}`,"error")}catch(n){z(`${x}失败：${J(n)}`,"error")}finally{w.delete(b),B(),_o()}}async function Nf(o){if(w.has("start-all")||w.has("stop-all"))return;w.add(o),B();let p=o==="start-all"?"全部启动":"全部停止";try{let b=await K("POST",`/${o}`);if(b.status>=200&&b.status<300){let r=((b.json??{}).results??[]).filter((_)=>!_.ok);if(r.length>0){let _=r[0],x=`${_.title??_.id}：${_.error??"失败"}${_.detail?" — "+_.detail:""}`;z(`${p}：${r.length} 个节点失败（${x}）`,"warn",8000)}}else z(`${p}失败：${Y(b.json??{},b.status)}`,"error")}catch(b){z(`${p}失败：${J(b)}`,"error")}finally{w.delete(o),B(),_o()}}async function Mf(){let o=H;if(!o)return;let p=pp.value.trim();if(!p){pp.focus();return}if(w.has("say"))return;w.add("say"),B();try{let b=await K("POST",`/nodes/${encodeURIComponent(o)}/say`,{text:p});if(b.status>=200&&b.status<300){if(H===o)pp.value="";await a_(o),_o()}else z(`发送失败：${Y(b.json??{},b.status)}`,"error")}catch(b){z(`发送失败：${J(b)}`,"error")}finally{w.delete("say"),B()}}function Cb(){if(ap===null)return;ap=null,window.clearTimeout(K0),gb.textContent="删除节点",ab.hidden=!0,Ob.checked=!1}function U1(o){return ap!==null&&ap.nodeId===o&&Date.now()<ap.expireAt}function g1(){window.clearTimeout(K0),K0=window.setTimeout(()=>{let o=ap;if(!o||Date.now()<o.expireAt)return;Cb()},v0+50)}function Jk(){if(!ap)return;ap.expireAt=Date.now()+v0,g1()}function Fk(){let o=H;if(!o)return;if(U1(o)){let p=Ob.checked;Cb(),R1(o,p);return}ap={nodeId:o,expireAt:Date.now()+v0},g1(),Ob.checked=!1,ab.hidden=!1,gb.textContent="再点一次确认删除"}async function R1(o,p){let b=`del:${o}`;if(w.has(b))return;w.add(b),B();try{let c=await K("DELETE",`/nodes/${encodeURIComponent(o)}`,{deleteSession:p});if(c.status>=200&&c.status<300){let r=c.json??{};if(typeof r.sessionDeleteError==="string"&&r.sessionDeleteError)z(`节点已移入回收站，但删除 OpenCode 会话失败：${r.sessionDeleteError}`,"warn",8000);if(H===o)tc();if(_o(),!$p.hidden)Fc()}else z(`删除失败：${Y(c.json??{},c.status)}`,"error")}catch(c){z(`删除失败：${J(c)}`,"error")}finally{w.delete(b),B()}}function ix(){if(rp=null,Rp=null,yp)yp.hidden=!0,yp.textContent=""}function Pc(){if(!yp)return;yp.hidden=!Rp,yp.textContent=Rp??""}function Zk(){let o=H;if(!o)return;let p=G?.nodes.find((b)=>b.id===o);if(!p)return;Cb(),rp=o,Rp=null,vo.value=p.title,jp.value=p.prompt,Tp(),B(),vo.focus()}function $0(){if(rp===null)return;rp=null,Rp=null,Tp(),B()}async function N0(){let o=rp;if(!o)return;let p=`edit:${o}`;if(w.has(p))return;let b=vo.value.trim();if(!b){Rp="节点名称不能为空",Pc(),B(),vo.focus();return}w.add(p),Rp=null,Pc(),B();try{let c=await K("PATCH",`/nodes/${encodeURIComponent(o)}`,{title:b,prompt:jp.value.trim()}),r=c.json?.node;if(c.status>=200&&c.status<300&&r&&r.id===o){if(rp===o)rp=null,Rp=null;if(G){let _=G.nodes.map((x)=>x.id===o?{...x,title:r.title,prompt:r.prompt}:x);so({...G,nodes:_})}_o()}else if(rp===o)Rp=`保存失败：${Y(c.json??{},c.status)}`,Pc()}catch(c){if(rp===o)Rp=`保存失败：${J(c)}`,Pc()}finally{w.delete(p),B()}}function w1(){if(!ib)return;ib.textContent=`回收站 (${e0})`,ib.title="打开回收站"}function Qk(o){if(typeof o!=="number"||!Number.isFinite(o))return"";let p=new Date(o),b=(c)=>String(c).padStart(2,"0");return`${p.getFullYear()}-${b(p.getMonth()+1)}-${b(p.getDate())} ${b(p.getHours())}:${b(p.getMinutes())}:${b(p.getSeconds())}`}function dk(){$p.hidden=!1,pb(),Fc()}function M0(){$p.hidden=!0}async function Fc(){let o;try{o=await K("GET","/trash")}catch(p){z(`读取回收站失败：${J(p)}`,"error");return}if(!(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.items))){z(`读取回收站失败：${Y(o.json??{},o.status)}`,"error");return}Fb=o.json.items,e0=Fb.length,w1(),pb()}function pb(){if(!Vb)return;if(Vb.replaceChildren(),Fb.length===0)Vb.append(T("bp-trash-empty","回收站是空的"));else for(let o of Fb)Vb.append(jk(o));mr.disabled=mo||Fb.length===0,jb.disabled=mo}function jk(o){let p=T("bp-trash-item");p.dataset.trashId=o.id;let b=T("bp-trash-item-head"),c=u("bp-trash-item-title",o.title);c.title=o.title,b.append(c);let r=T("bp-trash-item-meta"),_=u("",`删除时间：${Qk(o.deletedAt)}`);_.title=String(o.deletedAt);let x=u("",o.sessionId?"已绑定 OpenCode 会话":"未绑定会话");if(o.sessionId)x.title=o.sessionId;r.append(_,x);let n=T("bp-trash-item-actions"),k=$("恢复","bp-btn bp-btn-primary bp-sm");k.disabled=mo,k.addEventListener("click",()=>void sk(o.id));let f=$("彻底删除","bp-btn bp-btn-danger bp-sm");return f.disabled=mo,f.addEventListener("click",()=>void mk(o.id)),n.append(k,f),p.append(b,r,n),p}async function sk(o){if(mo)return;mo=!0,pb();try{let p=await K("POST",`/trash/${encodeURIComponent(o)}/restore`);if(p.status>=200&&p.status<300)await Fc(),_o();else z(`恢复失败：${Y(p.json??{},p.status)}`,"error")}catch(p){z(`恢复失败：${J(p)}`,"error")}finally{mo=!1,pb()}}async function mk(o){if(mo)return;let p=jb.checked;mo=!0,pb();try{let b=await K("DELETE",`/trash/${encodeURIComponent(o)}`,{deleteSession:p});if(b.status>=200&&b.status<300){let c=b.json??{};if(typeof c.sessionDeleteError==="string"&&c.sessionDeleteError)z(`节点已彻底删除，但删除 OpenCode 会话失败：${c.sessionDeleteError}`,"warn",8000);await Fc(),_o()}else z(`彻底删除失败：${Y(b.json??{},b.status)}`,"error")}catch(b){z(`彻底删除失败：${J(b)}`,"error")}finally{mo=!1,pb()}}async function qk(){if(mo||Fb.length===0)return;let o=jb.checked;mo=!0,pb();try{let p=await K("POST","/trash/empty",{deleteSession:o});if(p.status>=200&&p.status<300){let b=p.json??{},c=Array.isArray(b.sessionDeleteErrors)?b.sessionDeleteErrors.length:0;if(c>0)z(`回收站已清空：移除 ${b.removed??0} 个节点，删除 ${b.sessionsDeleted??0} 个会话，${c} 个会话删除失败`,"warn",8000);await Fc(),_o()}else z(`清空回收站失败：${Y(p.json??{},p.status)}`,"error")}catch(p){z(`清空回收站失败：${J(p)}`,"error")}finally{mo=!1,pb()}}function Bk(){if(!Ab)return;Ab.textContent=`收件箱 (${yf+Yf})`,Ab.title="打开收件箱（待处理的权限/表单与节点收件）"}function Xo(o){if(!sb)return;sb.textContent=o??"",sb.hidden=!o}function lk(){Xo(null),Eo.hidden=!1,Ox(),Ex(),C1()}function P0(){Eo.hidden=!0,Xo(null)}async function C1(){if(E0)return;E0=!0;try{let[o,p]=await Promise.allSettled([K("GET","/inbox"),K("GET","/receipts")]),b=!1;if(o.status==="rejected"){let c=`读取收件箱失败：${J(o.reason)}`;if(!Eo.hidden)Xo(c);else z(c,"error")}else{let c=o.value;if(c.status>=200&&c.status<300&&c.json&&Array.isArray(c.json.items))Zb=c.json.items,Ox(),b=!0;else{let r=`读取收件箱失败：${Y(c.json??{},c.status)}`;if(!Eo.hidden)Xo(r);else z(r,"error")}}if(p.status==="rejected"){let c=`读取节点收件失败：${J(p.reason)}`;if(!Eo.hidden)Xo(c)}else{let c=p.value;if(c.status>=200&&c.status<300&&c.json&&Array.isArray(c.json.receipts))fb=c.json.receipts,Ex();else if(b||!Eo.hidden){let r=`读取节点收件失败：${Y(c.json??{},c.status)}`;if(!Eo.hidden)Xo(r)}}}finally{E0=!1}}function Ox(){if(!Tb)return;let o=JSON.stringify(Zb);if(o===Of)return;if(Of=o,Tb.replaceChildren(),Zb.length===0){Tb.append(T("bp-inbox-empty","收件箱是空的"));return}for(let p of Zb)Tb.append(vk(p))}function vk(o){let p=T("bp-inbox-item");p.dataset.inboxNodeId=o.nodeId;let b=T("bp-inbox-item-head"),c=u("bp-inbox-item-title",o.nodeTitle||o.nodeId);return c.title=o.nodeTitle||o.nodeId,b.append(c),p.append(b),p.append(o.kind==="permission"?i1(o,o.nodeId):E1(o,o.nodeId)),p}function ek(o){let p=o.numberLabel??(typeof o.nodeNumber==="number"&&o.nodeNumber>0?`N${o.nodeNumber}`:""),b=o.nodeTitle?`「${o.nodeTitle}」`:"";return`${p}${b}`.trim()||o.nodeId}function Ex(){if(!Kb)return;let o=JSON.stringify(fb);if(o===Ef)return;if(Ef=o,qr)qr.textContent=`节点收件（${fb.length}）`;if(Kb.replaceChildren(),fb.length===0){Kb.append(T("bp-inbox-empty","没有待收件的节点消息"));return}for(let p of fb)Kb.append(oT(p))}function oT(o){let p=T("bp-receipt-item");p.dataset.receiptId=o.id,p.dataset.kind=o.kind;let b=T("bp-inbox-item-head"),c=ek(o),r=u("bp-receipt-tag",o.kind==="answer"?"答":"定");r.title=o.kind==="answer"?"它在问你，等你回复":"它在等你知晓/确认";let _=u("bp-inbox-item-title",c);_.title=c,b.append(r,_);let x=T("bp-receipt-text",o.text||"（没有文本）");if(o.kind==="answer")x.classList.add("bp-receipt-question");x.title=o.text||"",p.append(b,x);let n=w.has(`receipt:${o.id}`);if(o.kind==="answer"){let k=T("bp-receipt-actions"),f=document.createElement("textarea");f.className="bp-textarea bp-receipt-input",f.rows=1,f.placeholder="回复它…（Ctrl+Enter 发送）",f.setAttribute("aria-label",`回复 ${c}`),f.value=gr.get(o.id)??"";let h=$("回复","bp-btn bp-btn-primary bp-sm"),O=()=>{h.disabled=!f.value.trim()||w.has(`receipt:${o.id}`)};f.addEventListener("input",()=>{gr.set(o.id,f.value),O()});let S=()=>{if(h.disabled)return;pT(o,f,h)};h.addEventListener("click",S),f.addEventListener("keydown",(C)=>{if(C.key==="Enter"&&(C.ctrlKey||C.metaKey))C.preventDefault(),S()});let E=T("bp-receipt-quick");for(let C of Ya){let M=$(C,"bp-btn bp-sm bp-receipt-quick-btn");M.title=`把「${C}」填入回复框，可修改后再点「回复」`,M.addEventListener("click",()=>{f.value=C,gr.set(o.id,C),f.focus();let W=f.value.length;try{f.setSelectionRange(W,W)}catch{}O()}),E.append(M)}O(),k.append(f,h),p.append(E,k)}else{let k=T("bp-receipt-actions"),f=$("知道了","bp-btn bp-sm");f.disabled=n,f.addEventListener("click",()=>void bT(o,f)),k.append(f),p.append(k)}return p}function G1(o){fb=fb.filter((p)=>p.id!==o),gr.delete(o),Ex()}async function pT(o,p,b){let c=p.value.trim();if(!c)return;let r=`receipt:${o.id}`;if(w.has(r))return;w.add(r),b.disabled=!0;try{let _=await K("POST",`/nodes/${encodeURIComponent(o.nodeId)}/receipts/reply`,{text:c});if(_.status>=200&&_.status<300)G1(o.id),Xo(null),_o();else Xo(`回复失败：${Y(_.json??{},_.status)}`),b.disabled=!1}catch(_){Xo(`回复失败：${J(_)}`),b.disabled=!1}finally{w.delete(r)}}async function bT(o,p){let b=`receipt:${o.id}`;if(w.has(b))return;w.add(b),p.disabled=!0;try{let c=await K("POST",`/nodes/${encodeURIComponent(o.nodeId)}/receipts/ack`);if(c.status>=200&&c.status<300)G1(o.id),Xo(null),_o();else Xo(`确认失败：${Y(c.json??{},c.status)}`),p.disabled=!1}catch(c){Xo(`确认失败：${J(c)}`),p.disabled=!1}finally{w.delete(b)}}function Ax(o){return o.label??`F${o.number}`}function $1(){if(!Sb)return;Sb.textContent=`方案 (${ep.length})`,Sb.title="打开待确认方案（提案节点提出的新建 / 修改 / 删除）"}function Jp(o){if(!mb)return;mb.textContent=o??"",mb.hidden=!o}function Pf(){Jp(null),Vo.hidden=!1,kp(),k_(!0)}function X0(){Vo.hidden=!0,Jp(null)}async function k_(o=!1){if(A0)return;A0=!0;try{let p=await K("GET","/proposals");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.proposals))N1(p.json.proposals);else if(!Vo.hidden)Jp(`读取方案失败：${Y(p.json??{},p.status)}`)}catch(p){if(!Vo.hidden)Jp(`读取方案失败：${J(p)}`)}finally{A0=!1}}function N1(o){let p=new Set(o.map((c)=>c.id));for(let c of[...Zp.keys()])if(!p.has(c))Zp.delete(c);let b=JSON.stringify(o);if(b===zr)return;if(zr=b,ep=o,$1(),Vo&&!Vo.hidden)kp();if(G)bx(c_())}function kp(){if(!Db)return;if(Db.replaceChildren(),ep.length===0){Db.append(T("bp-inbox-empty","没有待确认的方案"));return}for(let o of ep)Db.append(rT(o))}function Xf(o,p){if(!p)return"";let b=o.items.find((_)=>_.key===p);if(b)return`${b.kind==="new"?"方案项":"节点"} ${b.key}${b.name?`「${b.name}」`:""}`;let c=px(p),r=c!==null?(G?.nodes??[]).find((_)=>_.number===c):void 0;return r?`${r.numberLabel??`N${r.number??0}`}「${r.title}」`:p}function If(o){return`${o.numberLabel??(o.nodeNumber!==void 0?`N${o.nodeNumber}`:"")}「${o.name??o.targetTitle??""}」`.trim()}function cT(o){let p=T("bp-proposal-items");for(let b of o.items??[]){let c=T("bp-proposal-item");c.dataset.kind=b.kind;let r=T("bp-proposal-item-main");if(b.kind==="new"){let _=b.after?` · 接在 ${Xf(o,b.after)}`:" · 接在提案节点下";r.append(u("bp-proposal-kind","新建"),u("bp-proposal-item-name",If(b)),u("bp-agent-badge",`[${b.type??Ro}]`)),c.append(r,T("bp-proposal-item-sub",`${(b.description??"").trim()||"（无描述）"}${_}`))}else if(b.kind==="edit"){let _=b.targetTitle??b.name??"",x=b.after?` · 改接在 ${Xf(o,b.after)}`:"";r.append(u("bp-proposal-kind","修改"),u("bp-proposal-item-name",`${b.numberLabel??""}「${_}」 →「${b.name??""}」`),u("bp-agent-badge",`[${b.type??Ro}]`)),c.append(r,T("bp-proposal-item-sub",`${(b.description??"").trim()||"（无描述）"}${x}`))}else r.append(u("bp-proposal-kind","删除"),u("bp-proposal-item-name",If({...b,name:b.targetTitle??b.name}))),c.append(r);p.append(c)}return p}function rT(o){let p=T("bp-proposal-card");p.dataset.proposalId=o.id;let b=T("bp-proposal-head"),c=o.proposerNumber!==void 0?`N${o.proposerNumber}「${o.proposerTitle??""}」`:o.proposerTitle??o.proposerNodeId,r=T("bp-proposal-title",`方案 ${Ax(o)} · 由 ${c} 提出`);r.title=r.textContent??"",b.append(r),p.append(b);let _=Zp.get(o.id);if(_){if(p.append(aT(o,_)),_.error)p.append(T("bp-proposal-error",_.error));return p}let x=T("bp-proposal-actions"),n=w.has(`proposal:${o.id}`),k=$("编辑","bp-btn bp-sm");k.disabled=n,k.title="改名字/简介/类型/接在谁后面，撤掉某项，或添加新节点",k.addEventListener("click",()=>_T(o));let f=$("确认","bp-btn bp-btn-primary bp-sm");f.disabled=n,f.addEventListener("click",()=>void Lf(o,"confirm"));let h=$("拒绝","bp-btn bp-btn-danger bp-sm");return h.disabled=n,h.addEventListener("click",()=>void Lf(o,"reject")),x.append(k,f,h),p.append(x),p.append(cT(o)),p}function _T(o){let p={items:(o.items??[]).map((b)=>({key:b.key,kind:b.kind,...b.nodeId?{nodeId:b.nodeId}:{},...b.nodeNumber!==void 0?{nodeNumber:b.nodeNumber}:{},name:b.kind==="delete"?b.targetTitle??b.name??"":b.name??"",type:b.type??"",description:b.description??"",after:b.after??""})),error:null,busy:!1};Zp.set(o.id,p),Jp(null),kp()}function xT(o){Zp.delete(o),Jp(null),kp()}function nT(o){let p=new Set(o.map((b)=>b.key));for(let b=1;;b+=1){let c=`n${b}`;if(!p.has(c))return c}}function fT(o){let p=Zp.get(o);if(!p||p.busy)return;let b=Array.isArray(Z)&&Z.length>0?Z[0].id:Ro;p.items.push({key:nT(p.items),kind:"new",name:"",type:b,description:"",after:""}),p.error=null,kp()}function uf(o,p){let b=Zp.get(o);if(!b||b.busy)return;let[c]=b.items.splice(p,1);if(c&&c.kind==="new"){for(let r of b.items)if(r.after===c.key)r.after=""}b.error=null,kp()}function aT(o,p){let b=T("bp-proposal-editor"),c=p.items,r=c.filter((E)=>E.kind==="new").map((E)=>E.key),_=(G?.nodes??[]).filter((E)=>!o.directory||(E.directory??Fp)===o.directory),x=p.items.length!==(o.items??[]).length,n=T("bp-proposal-editor-head");n.append(T("bp-proposal-hint","可改名字、简介、类型、接在谁后面；「撤除」删掉这一项；保存后生效（方案仍待确认）。"));let k=T("bp-proposal-actions"),f=$(p.busy?"保存中…":"保存方案","bp-btn bp-btn-primary bp-sm");f.disabled=p.busy,f.addEventListener("click",()=>void TT(o,p));let h=$("取消","bp-btn bp-sm");if(h.disabled=p.busy,h.addEventListener("click",()=>xT(o.id)),k.append(f,h),n.append(k),b.append(n),c.length===0)b.append(T("bp-inbox-empty","方案里没有项了，添加一个或取消编辑"));c.forEach((E,C)=>{let M=T("bp-proposal-edit-item");M.dataset.kind=E.kind;let W=T("bp-proposal-item-main"),Q=E.kind==="new"?"新建":E.kind==="edit"?"修改":"删除";if(W.append(u("bp-proposal-kind",Q)),E.kind==="delete"){W.append(u("bp-proposal-item-name",`${E.nodeNumber!==void 0?`N${E.nodeNumber} `:""}「${E.name}」`));let V=$("撤除","bp-btn bp-btn-danger bp-sm");V.disabled=p.busy,V.addEventListener("click",()=>uf(o.id,C)),W.append(V),M.append(W),b.append(M);return}if(E.kind==="edit"&&E.nodeNumber!==void 0)W.append(u("bp-proposal-item-name",`N${E.nodeNumber}`));else if(E.kind==="new"&&E.key)W.append(u("bp-proposal-item-key",`方案项 ${E.key}`));let v=$("撤除","bp-btn bp-btn-danger bp-sm");v.disabled=p.busy,v.title="从方案里撤掉这一项",v.addEventListener("click",()=>uf(o.id,C)),W.append(v),M.append(W);let D=T("bp-proposal-edit-grid"),y=document.createElement("input");y.type="text",y.className="bp-input",y.placeholder="名字",y.value=E.name,y.disabled=p.busy,y.setAttribute("aria-label","名字"),y.addEventListener("input",()=>{E.name=y.value}),D.append(io("名字",y));let s=document.createElement("select");s.className="bp-input",s.disabled=p.busy,s.setAttribute("aria-label","类型");let wo=[...Array.isArray(Z)?Z:[]];if(E.type&&!wo.some((V)=>V.id===E.type))wo.unshift({id:E.type,name:E.type});if(wo.length===0)wo.push({id:E.type||Ro,name:E.type||Ro});for(let V of wo){let F=document.createElement("option");F.value=V.id,F.textContent=Jc(V),s.append(F)}s.value=E.type||wo[0].id,E.type=s.value,s.addEventListener("change",()=>{E.type=s.value}),D.append(io("类型",s));let ao=document.createElement("input");ao.type="text",ao.className="bp-input",ao.placeholder="简介（不超过 25 字）",ao.value=E.description,ao.disabled=p.busy,ao.setAttribute("aria-label","简介"),ao.addEventListener("input",()=>{E.description=ao.value}),D.append(io("简介",ao));let m=document.createElement("select");m.className="bp-input",m.disabled=p.busy,m.setAttribute("aria-label","接在谁后面");let Ao=document.createElement("option");Ao.value="",Ao.textContent=E.kind==="edit"?"不改父节点":"接在提案节点下（默认）",m.append(Ao);for(let V of r){if(V===E.key)continue;let F=c.find((g)=>g.key===V),R=document.createElement("option");R.value=V,R.textContent=`方案项 ${V}${F?.name?`「${F.name}」`:""}`,m.append(R)}for(let V of _){if(E.kind==="edit"&&V.id===E.nodeId)continue;let F=V.numberLabel??(typeof V.number==="number"?`N${V.number}`:V.id),R=document.createElement("option");R.value=F,R.textContent=`${F}「${V.title}」`,m.append(R)}if(E.after&&![...m.options].some((V)=>V.value===E.after)){let V=document.createElement("option");V.value=E.after;let F=px(E.after),R=F!==null?_.find((g)=>g.number===F):_.find((g)=>g.id===E.after);V.textContent=R?`${R.numberLabel??`N${R.number??0}`}「${R.title}」`:E.after,m.append(V)}m.value=E.after,m.addEventListener("change",()=>{E.after=m.value}),D.append(io(E.kind==="edit"?"改接在":"接在",m)),M.append(D),b.append(M)});let O=$("+ 添加节点项","bp-btn bp-sm");O.disabled=p.busy,O.addEventListener("click",()=>fT(o.id));let S=T("bp-proposal-actions");if(S.append(O),x)S.append(u("bp-proposal-dirty","有改动未保存"));return b.append(S),b}function kT(o){return o.items.map((p)=>{let b={key:p.key,kind:p.kind};if(p.nodeId)b.nodeId=p.nodeId;if(p.nodeNumber!==void 0)b.nodeNumber=p.nodeNumber;if(p.kind==="delete")return b;if(b.name=p.name.trim(),b.type=p.type,b.description=p.description.trim(),p.after)b.after=p.after;return b})}async function TT(o,p){if(p.busy)return;p.busy=!0,p.error=null,kp();try{let b=await K("PATCH",`/proposals/${encodeURIComponent(o.id)}`,{items:kT(p)});if(b.status>=200&&b.status<300&&b.json?.ok===!0&&b.json.proposal){Zp.delete(o.id);let c=b.json.proposal;zr="",N1(ep.map((r)=>r.id===o.id?c:r)),z(`方案 ${Ax(c)} 已保存`,"ok",3000),k_(!0),_o()}else p.busy=!1,p.error=`保存失败：${Y(b.json??{},b.status)}`,kp()}catch(b){p.busy=!1,p.error=`保存失败：${J(b)}`,kp()}}async function Lf(o,p){let b=`proposal:${o.id}`;if(w.has(b))return;w.add(b),Zp.delete(o.id),Jp(null),kp();let c=p==="confirm"?"确认":"拒绝";try{let r=await K("POST",`/proposals/${encodeURIComponent(o.id)}/${p}`);if(r.status>=200&&r.status<300&&r.json?.ok===!0){let _=Array.isArray(r.json.created)?r.json.created.length:0,x=Array.isArray(r.json.updated)?r.json.updated.length:0,n=Array.isArray(r.json.deleted)?r.json.deleted.length:0,k=p==="confirm"?`（新建 ${_} · 修改 ${x} · 删除 ${n}）`:"";if(z(`方案 ${Ax(o)} 已${c}${k}`,"ok",5000),ep=ep.filter((f)=>f.id!==o.id),zr="",$1(),!Vo.hidden)kp();if(G)bx(c_());k_(!0),x_(!0),_o()}else Jp(`${c}失败：${Y(r.json??{},r.status)}`)}catch(r){Jp(`${c}失败：${J(r)}`)}finally{if(w.delete(b),!Vo.hidden)kp()}}var B0=20;function M1(o){let p=o&&typeof o==="object"?o:{},b=p.defaultModel&&typeof p.defaultModel==="object"?p.defaultModel:null,c=Array.isArray(p.templates)?p.templates:[];return{defaultAgent:typeof p.defaultAgent==="string"&&p.defaultAgent?p.defaultAgent:Ro,defaultModel:b&&typeof b.providerID==="string"&&typeof b.id==="string"?{providerID:b.providerID,id:b.id,...b.variant?{variant:b.variant}:{}}:null,templates:c.filter((r)=>r&&typeof r.name==="string"&&typeof r.prompt==="string").map((r)=>({name:r.name,prompt:r.prompt}))}}function Sx(o=!1){if(hc)return hc;if(Up&&!o)return Promise.resolve();return hc=(async()=>{try{let p=await K("GET","/settings");if(p.status>=200&&p.status<300&&p.json&&p.json.settings&&typeof p.json.settings==="object")Up=M1(p.json.settings)}catch{}finally{hc=null}})(),hc}function Yb(){if(!lb)return;lb.hidden=!mp,lb.textContent=mp??""}function Gb(){if(!fp)return;let o=fp.querySelectorAll(".bp-template-row").length;Br.disabled=op||o>=B0,Kc.disabled=op,Kc.textContent=op?"保存中…":"保存",tb.disabled=op;for(let p of fp.querySelectorAll("input, textarea, button"))p.disabled=op;fp.classList.toggle("bp-pending-busy",op)}function P1(o){bp.replaceChildren();let p=Array.isArray(Z)?Z:null;if(p&&p.length>0){bp.disabled=!1;for(let b of p){let c=document.createElement("option");c.value=b.id,c.textContent=Jc(b),c.title=`节点类型（OpenCode agent）：${b.id}`,bp.append(c)}}else bp.disabled=!0;if(!p||!p.some((b)=>b.id===o)){let b=document.createElement("option");b.value=o,b.textContent=Sp!==null&&!p?`${o}（列表加载失败）`:o,bp.append(b)}bp.value=o}function X1(o){No.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="跟随 OpenCode（不设置）",No.append(p);let b=Array.isArray(ho)?ho:null;if(b){No.disabled=!1;for(let r of b){let _=document.createElement("option");_.value=oc(r),_.textContent=rx(r),_.title=`${r.providerID}/${r.id}`,No.append(_)}}else No.disabled=!0,p.textContent=tp!==null?"模型列表加载失败":"加载模型列表中…";let c=o?oc(o):"";if(o&&!ob(o)){let r=document.createElement("option");if(r.value=c,r.textContent=`${o.providerID} / ${o.id}`,Array.isArray(ho))r.title="这个模型不在当前列表里，新建节点时会回落到 OpenCode 默认模型";No.append(r)}if(No.value=c,No.value!==c)No.value="";I1(o?.variant??"")}function I1(o=""){let p=bb(No.value),b=ob(p),c=b&&Array.isArray(b.variants)?b.variants:[];cp.replaceChildren();let r=document.createElement("option");r.value="",r.textContent="默认",cp.append(r);for(let _ of c){let x=document.createElement("option");x.value=_.id,x.textContent=_.id,cp.append(x)}if(o&&!c.some((_)=>_.id===o)){let _=document.createElement("option");_.value=o,_.textContent=o,cp.append(_)}cp.value=o,cp.disabled=!p||!b||c.length===0&&!o}function u1(){let o=bb(No.value);if(!o)return null;let p=cp.value||void 0;return p?{...o,variant:p}:o}function L1(){P1(bp.value||nx()),X1(u1())}function W1(o="",p=""){let b=T("bp-template-row"),c=T("bp-template-row-head"),r=document.createElement("input");r.type="text",r.className="bp-input bp-template-name",r.placeholder="模板名称",r.maxLength=80,r.autocomplete="off",r.value=o,r.setAttribute("aria-label","模板名称");let _=$("删除","bp-btn bp-btn-danger bp-sm");_.title="删除这条模板（保存后生效）",_.addEventListener("click",()=>{b.remove(),Gb()}),c.append(r,_);let x=document.createElement("textarea");return x.className="bp-textarea bp-template-prompt",x.rows=3,x.placeholder="模板内容：选中后原样填入新节点的「任务描述」，仍可修改",x.value=p,x.setAttribute("aria-label","模板内容"),b.append(c,x),b}function hT(){fp.querySelector(".bp-trash-empty")?.remove();let o=W1();fp.append(o),Gb(),o.querySelector(".bp-template-name")?.focus()}function iT(){let o=Up??{defaultAgent:Ro,defaultModel:null,templates:[]};if(P1(o.defaultAgent),X1(o.defaultModel),fp.replaceChildren(),o.templates.length===0)fp.append(T("bp-trash-empty","还没有模板。点「添加模板」新建一条。"));else for(let p of o.templates)fp.append(W1(p.name,p.prompt));Gb()}async function OT(){if(mp=null,Yb(),Qo.hidden=!1,op=!0,Gb(),await Sx(!0),op=!1,Qo.hidden)return;if(!Up){mp="读取设置失败：服务不可用",Yb(),Gb();return}if(iT(),!Hr||tp!==null)_x(!0);if(!zc||Sp!==null)n_(!0)}function I0(){if(op)return;Qo.hidden=!0}function ET(){let o=[];for(let p of fp.querySelectorAll(".bp-template-row")){let b=(p.querySelector(".bp-template-name")?.value??"").trim(),c=p.querySelector(".bp-template-prompt")?.value??"";o.push({name:b,prompt:c})}return{defaultAgent:bp.value||nx(),defaultModel:u1(),templates:o}}async function AT(){if(op)return;let o=ET(),p=o.templates.filter((b)=>b.name||b.prompt.trim());if(p.length>B0){mp=`模板最多 ${B0} 条（当前 ${p.length} 条）`,Yb();return}op=!0,mp=null,Yb(),Gb();try{let b=await K("PATCH","/settings",{defaultAgent:o.defaultAgent,defaultModel:o.defaultModel,templates:p});if(b.status>=200&&b.status<300&&b.json?.settings&&typeof b.json.settings==="object"){Up=M1(b.json.settings),Qo.hidden=!0,z("设置已保存","ok",3000);return}mp=`保存失败：${Y(b.json??{},b.status)}`,Yb()}catch(b){mp=`保存失败：${J(b)}`,Yb()}finally{op=!1,Gb()}}function ST(){let o=[];for(let b of Array.isArray(Xp)?Xp:[])if(b.directory&&!o.includes(b.directory))o.push(b.directory);for(let b of G?.nodes??[]){let c=b.directory??Fp;if(c&&!o.includes(c))o.push(c)}let p=Do||Fp;if(!o.includes(p))o.push(p);if(Uo&&!o.includes(Uo))o.push(Uo);return o}function UT(){let o=ST();zo.replaceChildren();for(let b of o){let c=document.createElement("option");c.value=b,c.textContent=`${r_(b)} — ${b}`,c.title=b,zo.append(c)}let p=sf(o);if(zo.value=p,zo.value!==p)zo.value=o[0]??"";qp=zo.value}function Gp(o,p="ok"){if(!sp)return;if(sp.hidden=!o,sp.textContent=o??"",o)sp.dataset.kind=p;else delete sp.dataset.kind}function pc(o){b_=o,zo.disabled=o,to.disabled=o,Dc.disabled=o,yb.disabled=o,Dc.textContent=o?"保存中…":"保存"}async function z1(o){qp=o,Hc=null,to.value="",Gp(null);let p;try{p=await K("GET",`/project-memory?directory=${encodeURIComponent(o)}`)}catch(b){if(qp===o)Gp(`读取失败：${J(b)}`,"error");return}if(jo.hidden||qp!==o||Hc!==null)return;if(p.status>=200&&p.status<300&&p.json&&typeof p.json.content==="string"){if(to.value=p.json.content,p.json.exists!==!0)Gp("该项目还没有项目记忆；写好内容后点「保存」即可创建。","ok")}else Gp(`读取失败：${Y(p.json??{},p.status)}`,"error")}async function gT(){if(jo.hidden===!1)return;if(jo.hidden=!1,qp="",UT(),pc(!0),await z1(zo.value),!jo.hidden)pc(!1),window.setTimeout(()=>to.focus(),0);x_(!0)}async function RT(o){if(!o||o===qp||b_)return;pc(!0);try{await z1(o)}finally{if(!jo.hidden)pc(!1)}}async function wT(){if(b_)return;let o=zo.value||qp;if(!o){Gp("没有可保存的项目目录","error");return}let p=to.value;pc(!0),Gp(null);try{let b=await K("PUT","/project-memory",{directory:o,content:p});if(b.status>=200&&b.status<300&&b.json?.ok===!0)Hc=null,qp=o,Gp("已保存（节点下次开场会自动带上）","ok");else Gp(`保存失败：${Y(b.json??{},b.status)}`,"error")}catch(b){Gp(`保存失败：${J(b)}`,"error")}finally{pc(!1)}}function u0(){if(b_)return;jo.hidden=!0,Hc=null}async function CT(o,p){try{let b=await K("GET",`/project-memory?directory=${encodeURIComponent(o)}`);if(b.status<200||b.status>=300||!b.json||typeof b.json.content!=="string"){z(`节点已创建；项目 brief 读取失败：${Y(b.json??{},b.status)}`,"warn",6000);return}if(b.json.exists===!0&&String(b.json.content).trim()!==""){z("节点已创建；该项目已有项目记忆，brief 未覆盖（可在「项目 brief」里编辑）","warn",6000);return}let c=await K("PUT","/project-memory",{directory:o,content:p});if(c.status>=200&&c.status<300&&c.json?.ok===!0)z("节点已创建，项目 brief 已写入","ok",4000);else z(`节点已创建；项目 brief 写入失败：${Y(c.json??{},c.status)}`,"warn",6000)}catch(b){z(`节点已创建；项目 brief 写入失败：${J(b)}`,"warn",6000)}}function Wf(){np.replaceChildren();let o=document.createElement("option");o.value="",o.textContent="不使用模板",np.append(o);let p=Up?.templates??[];for(let b=0;b<p.length;b+=1){let c=document.createElement("option");c.value=String(b),c.textContent=p[b].name,c.title=p[b].prompt,np.append(c)}np.disabled=p.length===0,np.value=""}function GT(){let o=Up?.templates?.[Number(np.value)];if(!o)return;Kp.value=o.prompt}function zf(o){if(!o)return;if(![...Mo.options].some((p)=>p.value===o)){let p=document.createElement("option");p.value=o,p.textContent=`${r_(o)} — ${o}`,p.title=o,Mo.append(p)}Mo.value=o}function L0(o={}){H1(),eo.value="",Kp.value="",Hp.value="",uc.textContent="新建节点",kb.hidden=!0,kb.textContent="",mf();let p=typeof o.parentId==="string"&&o.parentId?o.parentId:"",b=p?G?.nodes.find((c)=>c.id===p):void 0;if(b){let c=b.directory??Fp;zf(c);let r=`${Qf(b)}「${b.title}」`;uc.textContent=`新建节点 · 接在 ${r} 后面`,kb.textContent=`接在 ${r} 后面`,kb.hidden=!1}else if(o.directory)zf(o.directory);if($T(),Pp.value=b?b.id:"",Pp.value!==(b?b.id:""))Pp.value="";if(Wf(),Rf(),Cf(),Zo.hidden=!1,window.setTimeout(()=>eo.focus(),0),!Hr||tp!==null)_x(!0);if(!zc||Sp!==null)n_(!0);if(!Up)Sx().then(()=>{if(Zo.hidden)return;if(yc===null)Cf();if(wb.key===""&&wb.variant==="")Rf();if(np.value==="")Wf()})}function Nr(){Zo.hidden=!0}function H1(){Eb.hidden=!0,Eb.textContent=""}function W0(o){Eb.hidden=!1,Eb.textContent=o}function $T(){let o=[...G?.nodes??[]].sort((c,r)=>c.createdAt-r.createdAt);Pp.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="无（独立节点）",Pp.append(p);let{placed:b}=ox(o);for(let c of o){let r=document.createElement("option");r.value=c.id;let _=b.get(c.id)?.depth??0;r.textContent=`${"  ".repeat(_)}${_>0?"↳ ":""}${c.title}`,Pp.append(r)}}async function z0(){if(w.has("create"))return;let o=eo.value.trim();if(!o){W0("请填写节点名称"),eo.focus();return}H1(),w.add("create"),Vc.disabled=!0;try{let p={title:o,prompt:Kp.value.trim(),parentId:Pp.value||null,directory:Mo.value||Do||Fp},b=gk();if(b)p.agent=b;let c=Ek();if(c)p.model=c;let r=await K("POST","/nodes",p),_=r.json&&r.json.node&&typeof r.json.node.id==="string"?r.json.node.id:null,x=Hp.value.trim();if(r.status>=200&&r.status<300&&_){Nr();let n=r.json.node,k=G?.nodes??[],f=k.some((h)=>h.id===_)?k:[...k,{...n,status:n.status??"idle"}];if(so({nodes:f,liveCount:G?.liveCount??0}),m0(_),_o(),x)CT(String(p.directory??""),x)}else W0(`创建失败：${Y(r.json??{},r.status)}`)}catch(p){W0(`创建失败：${J(p)}`)}finally{w.delete("create"),Vc.disabled=!1}}ea();})();
