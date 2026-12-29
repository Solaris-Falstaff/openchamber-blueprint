(()=>{var H="openchamber.sdk",D=1;var Dx=`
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
`;function T_(p){let o=p.documentElement;if(o.hasAttribute("data-oc-scrollbar-activity"))return;o.setAttribute("data-oc-scrollbar-activity","");let b=new WeakMap;p.addEventListener("scroll",(r)=>{let c=r.target===p?o:r.target;if(!(c instanceof Element))return;if(!c.hasAttribute("data-oc-scrolling"))c.setAttribute("data-oc-scrolling","");let n=b.get(c);if(n!==void 0)clearTimeout(n);b.set(c,setTimeout(()=>{b.delete(c),c.removeAttribute("data-oc-scrolling")},1000))},{capture:!0,passive:!0})}var Qh=`(${T_.toString()})(document);`;var Jx=128,yx=65536;var qn=128;var Bn=65536;var Bb=1024;var dc=1024;class M extends Error{code;constructor(p,o){super(o);this.name="HostRequestError",this.code=p}}var hp=(p,o=1024)=>{if(!p.trim()||p.length>o)throw new M("HOST_REJECTED",`Identity must contain 1 to ${o} characters.`)};var O_=8000,S_=192000,g_=120000;var Yh=(p)=>{let o=[],b=0,r=0;return{push:(c)=>{o.push(c),r+=c.length;while(r-b>p&&o.length>1){let n=o.shift();r-=n?.length??0,b=0}},pull:(c)=>{let n=0;while(n<c.length&&o.length>0){let x=o[0],a=Math.min(c.length-n,x.length-b);if(c.set(x.subarray(b,b+a),n),n+=a,b+=a,b>=x.length)o.shift(),r-=x.length,b=0}c.fill(0,n)},clear:()=>{o.length=0,b=0,r=0}}},A_=({isEnabled:p,envelope:o,nextId:b,send:r,postClose:c})=>{let n=null;return{open:async()=>{if(n)throw new M("HOST_REJECTED","The microphone is already open in this frame.");if(!p())throw new M("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let _=globalThis.AudioContext;if(!(_ instanceof Function))throw new M("UNSUPPORTED","This frame has no Web Audio.");let h=new _;if(h.sampleRate<O_||h.sampleRate>S_)throw h.close().catch(()=>{return}),new M("UNSUPPORTED",`Audio at ${h.sampleRate} Hz is not supported.`);let i=h.state==="suspended"?h.resume().catch(()=>{return}):void 0,O=Yh(Math.round(h.sampleRate/4)),g=h.createScriptProcessor(1024,1,1);g.onaudioprocess=(G)=>O.pull(G.outputBuffer.getChannelData(0));let E=h.createMediaStreamDestination();g.connect(E);let w=new Set,U={queue:O,endedListeners:w,release:()=>{g.onaudioprocess=null,g.disconnect(),O.clear();for(let G of E.stream.getTracks())G.stop();h.close().catch(()=>{return})}};n=U;try{let G=await r({...o,type:"microphone-open",id:b(),payload:{sampleRate:h.sampleRate}},g_);if(!G||!("opened"in G)||G.opened!==!0)throw new M("HOST_REJECTED","Host did not open the microphone.");if(await i,n!==U)throw new M("DISCONNECTED","The microphone closed while it was opening.")}catch(G){if(n===U)n=null;throw U.release(),c(),G}return{stream:E.stream,close:()=>{if(n!==U)return;n=null,U.release(),c()},onEnded:(G)=>{return w.add(G),()=>{w.delete(G)}}}},handleMessage:(_)=>{if(_.type==="microphone-audio"){n?.queue.push(_.payload.samples);return}let h=n;if(!h)return;n=null,h.release();for(let i of h.endedListeners)try{i(_.payload.reason)}catch(O){console.error(O)}},release:()=>{if(!n)return;c(),n.release(),n=null}}};var R_=/^[a-z][a-z0-9-]{0,39}$/;var E_=(p)=>Object(p)===p&&!Array.isArray(p),Zx=(p,o)=>Object.keys(p).every((b)=>o.includes(b)),U_=(p)=>String(p)===p&&p.length>=1&&p.length<=60,w_=(p)=>String(p)===p&&p.length>=1&&p.length<=80,G_=(p)=>{if(!Array.isArray(p)||p.length>4)return!1;let o=new Set;for(let b of p){if(!E_(b)||!R_.test(b.id)||!U_(b.label))return!1;if(b.disabled!==void 0&&b.disabled!==!0&&b.disabled!==!1)return!1;if(o.has(b.id))return!1;if(o.add(b.id),b.kind==="button"){if(!Zx(b,["kind","id","label","disabled"]))return!1;continue}if(b.kind!=="select"||!Zx(b,["kind","id","label","value","options","disabled"]))return!1;if(!w_(b.value)||!Array.isArray(b.options)||b.options.length<1||b.options.length>16)return!1;let r=new Set;for(let c of b.options){if(!E_(c)||!Zx(c,["value","label"])||!w_(c.value)||!U_(c.label)||r.has(c.value))return!1;r.add(c.value)}if(!r.has(b.value))return!1}return!0};var vn=60,$_=(p)=>{if(p===null||p===void 0)return{ok:!0,summary:null};if(typeof p!=="string")return{ok:!1,message:`Status summary must be a string of 1 to ${vn} characters, or null.`};let o=p.trim();if(o.length===0)return{ok:!0,summary:null};if(o.length>vn)return{ok:!1,message:`Status summary must be at most ${vn} characters.`};return{ok:!0,summary:o}},N_=(p,o,b,r)=>({setStatusSummary:(c)=>{let n=r();if(n===void 0)return b("UNSUPPORTED","This host does not support status summaries.");let x=$_(c);if(!x.ok)return b("HOST_REJECTED",x.message);return p({channel:H,v:D,type:"status-summary",id:o(),payload:{summary:x.summary,scope:n}})}});var C_=["{id}","{segment}","{segments+}"];var aS=new Set(C_);var u_=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var TS=new Set(u_);var en=20000000,p0=256;var Qx=(p)=>("bytes"in p)?p.bytes.byteLength:p.content.length,s_=(p,o)=>{if(p.path!==o.path||p.readOnly!==o.readOnly)return!1;if(p.encoding==="text"||o.encoding==="text")return p.encoding==="text"&&o.encoding==="text"&&p.content===o.content;if(p.bytes.byteLength!==o.bytes.byteLength)return!1;for(let b=0;b<p.bytes.byteLength;b+=1)if(p.bytes[b]!==o.bytes[b])return!1;return!0};var X_=128,z_=256,I_=86400000,M_=(p,o)=>String(p)===p&&p.length>0&&p.length<=o,Yx=(p)=>p!==null&&p!==void 0&&Object(p)===p&&M_(p.providerID,X_)&&M_(p.modelID,z_),oi=(p)=>Boolean(p&&"model"in p&&(p.model===null||Yx(p.model))),P_=(p,o,b,r)=>({pickModel:async(c={})=>{if(!r())return b("UNSUPPORTED","This OpenChamber cannot show its model picker to extensions.");let n=c.current;if(n!==void 0&&!Yx(n))return b("HOST_REJECTED","current needs a providerID and a modelID.");let x=await p({channel:H,v:D,type:"pick-model",id:o(),payload:n?{current:{providerID:n.providerID,modelID:n.modelID}}:{}},I_);if(!oi(x))return b("HOST_REJECTED","Host did not return a model choice.");return x.model}});var Fx=120,dx=500,lx=128,W_=(p)=>Boolean(p&&"delivered"in p&&(p.delivered===!0||p.delivered===!1&&("reason"in p)&&p.reason==="extension-disabled")),V_=(p,o,b,r)=>({notify:async(c)=>{if(!r())return b("UNSUPPORTED","This host does not support extension notifications.");let n=c.title.trim();if(!n||n.length>Fx)return b("HOST_REJECTED",`Notification title must contain 1 to ${Fx} characters.`);let x={title:n};if(c.body!==void 0){let k=c.body.trim();if(!k||k.length>dx)return b("HOST_REJECTED",`Notification body must contain 1 to ${dx} characters.`);x.body=k}if(c.tag!==void 0){let k=c.tag.trim();if(!k||k.length>lx)return b("HOST_REJECTED",`Notification tag must contain 1 to ${lx} characters.`);x.tag=k}if(c.showWhenFocused!==void 0)x.showWhenFocused=c.showWhenFocused;let a=await p({channel:H,v:D,type:"notify",id:o(),payload:x});if(!W_(a))return b("HOST_REJECTED","Host did not return a notification result.");return a}});var L_=/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;var bi=new Set(["prototype","constructor"]),o0=(p)=>p!==null&&p!==void 0&&Object(p)!==p&&String(p)===p,mx=(p)=>p===!0||p===!1,ri=(p)=>o0(p)||Number.isFinite(p)||mx(p);var er=(p)=>o0(p)&&L_.test(p)&&!bi.has(p);var K_=(p)=>{if(p===null||p===void 0||Array.isArray(p)||Object(p)!==p)return!1;let o=Object.getPrototypeOf(p);return o===null||o===Object.prototype},pc=(p)=>{if(!K_(p))return!1;let o=Object.entries(Object.getOwnPropertyDescriptors(p)).filter(([,b])=>b.enumerable);if(o.length>32)return!1;if(!o.every(([b,r])=>("value"in r)&&er(b)&&ri(r.value)))return!1;return new TextEncoder().encode(JSON.stringify(p)).byteLength<=65536},tx=(p)=>{if(!K_(p))return!1;let o=Object.entries(Object.getOwnPropertyDescriptors(p)).filter(([,b])=>b.enumerable);for(let[b,r]of o){if(!("value"in r))return!1;if(b==="options"){if(r.value!==void 0&&!pc(r.value))return!1}else if(b==="unset"){if(r.value!==void 0){if(!Array.isArray(r.value)||r.value.length>32)return!1;if(!r.value.every((c)=>o0(c)&&er(c)))return!1}}else if(b==="replace"){if(r.value!==void 0&&!mx(r.value))return!1}else return!1}return!0},ci=(p)=>Array.isArray(p)&&p.length<=32&&p.every((o)=>o0(o)&&er(o)),b0=(p)=>Boolean(p&&"kind"in p&&p.kind==="opencode-plugin-options"&&pc(p.options)&&ci(p.secretsSet)&&(p.applied===void 0||mx(p.applied)));var H_={channel:H,v:D},D_=(p)=>p.applied===void 0?{options:p.options,secretsSet:p.secretsSet}:{options:p.options,secretsSet:p.secretsSet,applied:p.applied},ni=(p)=>{if(Array.isArray(p))return!1;let o=Object.getPrototypeOf(p);return o===null||o===Object.prototype},xi=(p)=>Object(p)!==p&&String(p)===p,J_=({send:p,nextId:o,refuse:b,hostSupportsOptions:r,emit:c})=>{let n=new Set,x=null;return{calls:{getOpenCodePluginOptions:async()=>{if(!r())return b("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");let k=await p({...H_,type:"opencode-plugin-options-get",id:o()});if(!b0(k))return b("HOST_REJECTED","Host did not return OpenCode plugin options.");return D_(k)},setOpenCodePluginOptions:async(k,_)=>{if(!r())return b("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");if(!pc(k))return b("HOST_REJECTED","Plugin options must be a bounded JSON object with safe keys.");let h={options:k};if(_!==void 0){if(_===null||Object(_)!==_||!ni(_))return b("HOST_REJECTED","Plugin options update settings must be a plain object.");let O=Object.entries(Object.getOwnPropertyDescriptors(_)).filter(([,g])=>g.enumerable);for(let[g,E]of O)if(!("value"in E)||g!=="unset"&&g!=="replace")return b("HOST_REJECTED","Plugin options update only supports unset and replace.");if(_.unset!==void 0)h.unset=_.unset;if(_.replace!==void 0)h.replace=_.replace}if(!tx(h))return b("HOST_REJECTED","Plugin options update is invalid.");let i=await p({...H_,type:"opencode-plugin-options-set",id:o(),payload:h});if(!b0(i))return b("HOST_REJECTED","Host did not return updated OpenCode plugin options.");return D_(i)},onOpenCodePluginOptions:(k)=>{if(n.add(k),x)k(x);return()=>{n.delete(k)}}},push:({payload:k})=>{if(!pc(k.options)||!Array.isArray(k.secretsSet)||!k.secretsSet.every((h)=>xi(h)&&er(h)))return;let _=k.applied===void 0?{options:k.options,secretsSet:k.secretsSet}:{options:k.options,secretsSet:k.secretsSet,applied:k.applied};x=_,c(n,_)},dispose:()=>{n.clear(),x=null}}};var y_=(p,o)=>{let b=(c)=>{p.add(c);let n=o();if(n)c(n);return()=>{p.delete(c)}};return{onReady:b,onLocale:(c)=>{let n=null;return b((x)=>{if(x.locale===n)return;n=x.locale,c(x.locale)})}}};var Z_=/^[A-Za-z0-9_-]{1,80}$/;var Q_=["left","right","top","bottom"];var Y_=(p,o=0,b={remaining:16000})=>{if(--b.remaining<0||o>=32)return!1;if(p===null)return!0;let r=Array.isArray(p)?p:Object(p)===p?Object.values(p):[];for(let c of r)if(!Y_(c,o+1,b))return!1;return!0},jx=(p)=>{if(p===null||p===!0||p===!1)return!0;if(Array.isArray(p))return Object.keys(p).every((o)=>/^(0|[1-9]\d*)$/.test(o)&&Number(o)<p.length)&&p.every(jx);if(Object(p)===p){let o=Object.getPrototypeOf(p);return(o===null||o===Object.prototype)&&Object.values(p).every(jx)}return String(p)===p||Number.isFinite(p)},qx=(p)=>{try{if(String(p.id)!==p.id||!Z_.test(p.id)||!Number.isFinite(p.anchor.x)||Math.abs(p.anchor.x)>1e5||!Number.isFinite(p.anchor.y)||Math.abs(p.anchor.y)>1e5||!Number.isFinite(p.anchor.width)||!Number.isFinite(p.anchor.height)||p.anchor.width<=0||p.anchor.height<=0||p.anchor.width>1e5||p.anchor.height>1e5||!Number.isInteger(p.width)||p.width<160||p.width>640||!Number.isInteger(p.height)||p.height<48||p.height>480||p.side!==void 0&&!Q_.includes(p.side)||p.focus!==void 0&&p.focus!==!0&&p.focus!==!1||!Y_(p.data)||!jx(p.data))return!1;return JSON.stringify(p.data).length<=16000}catch{return!1}},Bx=(p)=>p?.surface==="block"&&p.block?.placement==="popover"?p.block.name:null,F_=(p,o)=>(b)=>{if(!("key"in b)||b.key!=="Escape")return;let r=p(),c=r?.surface==="popover"?r.popover?.id:Bx(r);if(!c)return;b.preventDefault(),o(c)};var d_=/^[0-9a-f]{7,64}$/i,l_=(p)=>d_.test(p),vx=255,m_=(p,o,b)=>({openSurface:(r,c)=>p({channel:H,v:D,type:"open-surface",id:o(),payload:c===void 0?{surfaceId:r}:{surfaceId:r,options:c}}),openCommit:(r)=>l_(r)?p({channel:H,v:D,type:"open-commit",id:o(),payload:{sha:r}}):b("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:r})=>{let c=r.trim();if(!c||c.length>vx)return b(`Base must contain 1 to ${vx} characters.`);return p({channel:H,v:D,type:"open-walkthrough",id:o(),payload:{base:c}})}});var ai=(p)=>p<=31||p>=127&&p<=159||p===1564||p===8206||p===8207||p>=8234&&p<=8238||p>=8294&&p<=8297,t_=(p)=>{if(p===void 0||String(p)!==p)return;let o="";for(let r=0;r<p.length;r+=1){let c=p.charCodeAt(r);o+=ai(c)?" ":p[r]}let b=o.replace(/\s+/g," ").trim().slice(0,200).trim();return b.length>0?b:void 0},j_=(p)=>{if(!p.dirty)return{dirty:!1};let o=t_(p.reason);return o?{dirty:!0,reason:o}:{dirty:!0}},q_=(p)=>{let o=null,b=null,r=(c)=>{if(!p.canPost()||!p.isSupported())return;if(b&&b.dirty===c.dirty&&b.reason===c.reason)return;b={dirty:c.dirty,reason:c.reason},p.post({...p.envelope,type:"page-dirty",payload:c})};return{report:(c)=>{if(!p.canPost()||!c||c.dirty!==!0&&c.dirty!==!1)return;let n=j_(c);if(!p.hasReady()){o=n;return}r(n)},onReady:(c)=>{if(!c){o=null,b=null;return}if(o!==null){let n=o;o=null,r(n)}},dispose:()=>{o=null,b=null}}};var p1=2000;var v_=["file","directory","other","missing"],o1=(p)=>Boolean(p&&"sessionId"in p),b1=(p)=>Boolean(p&&"sent"in p&&!("sessionId"in p));var r0=500,c0=32000,e_=16000,pf=128,of=200,n0=2000,bf=16000,rf=80,cf=200,nf=16000;var xf=2000;var r1=20000,x0=1024,a0=2000000;var _0=64000,f0=8000,c1=4000;var n1=960000;var af=999,_f=1e4,lc=500,k0=1024,x1=512,h0=2048,mc=32,a1=120000,ff=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","TOO_MANY_NOTIFICATIONS","UNSUPPORTED"],kf=["stopped","starting","ready","failed"],_i=new Set(ff),hf=(p)=>_i.has(p),Tf=(p)=>p&&hf(p)?p:"HOST_REJECTED",oc=(p)=>{if(p===void 0)return!1;if(p===null||p===!0||p===!1)return!0;if(String(p)===p)return!0;if(Number(p)===p)return Number.isFinite(p);if(Array.isArray(p))return p.every(oc);if(Object(p)===p)return Object.values(p).every(oc);return!1},Of=(p)=>oc(p)&&JSON.stringify(p).length<=nf,B_=(p)=>p?.trim().slice(0,cf)??"",Rr=(p)=>{let o=p.id.trim().slice(0,pf),b=p.title.trim().slice(0,of),r=p.url.trim().slice(0,n0),c=p.text?.trim().slice(0,bf),n=p.author?.trim().slice(0,rf),x=p.kind==="pull"?"pull":"issue",a={providerId:p.providerId.trim(),id:o,title:b||o,url:r,kind:x};if(c)a.text=c;if(n)a.author=n;if(x==="pull"){let k=B_(p.branches?.head),_=B_(p.branches?.base);if(k&&_)a.branches={head:k,base:_}}if(Of(p.data))a.data=p.data;return a},_1=(p)=>{let o=Rr(p);if(p.projectId)o.projectId=p.projectId;if(p.navigation)o.navigation=p.navigation;if(p.worktree)o.worktree=p.worktree;return o},f1=(p)=>{let o={text:p.text.trim().slice(0,e_)};if(p.send)o.send=!0;return o},k1=(p)=>{if(p===null||!Number.isFinite(p))return null;return Math.min(af,Math.max(0,Math.round(p)))},h1=(p)=>{if(!Number.isFinite(p))return 0;return Math.min(_f,Math.max(0,Math.ceil(p)))};var bc=(p)=>p.length>0&&p.length<=x0&&!p.includes("\x00")&&!p.includes("\\");var tc=(p)=>{if(!p.startsWith("/")||p.includes("\x00")||p.includes("\\")||p.includes("://"))return!1;if(p.length>xf)return!1;return!p.split("/").some((b)=>b==="."||b==="..")},fi=new Set(kf),i1=(p)=>Boolean(p&&"status"in p&&fi.has(String(p.status))&&!("body"in p)),T1=(p)=>Boolean(p&&"content"in p&&String(p.content)===p.content),O1=(p)=>Boolean(p&&"written"in p&&p.written===!0),S1=(p)=>Boolean(p&&"entries"in p&&Array.isArray(p.entries)),ki=new Set(v_),g1=(p)=>Boolean(p&&"kind"in p&&"size"in p&&ki.has(String(p.kind))&&Number.isFinite(p.size)),A1=(p)=>Boolean(p&&"text"in p&&String(p.text)===p.text&&!("status"in p)),hi=new Set(["workspace","shells","knowledge","workflow-runs","ready","directory","session","connection","settings","opencode-plugin-options","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),ii=(p)=>Object(p)===p?p:null,ex=(p)=>String(p)===p&&p.length>0,Ti=(p)=>{if(!ex(p.id))return null;if(p.ok===!0){let o={channel:H,v:D,type:"result",id:p.id,ok:!0};if(Object(p.payload)===p.payload)o.payload=p.payload;return o}if(p.ok===!1&&ex(p.error))return{channel:H,v:D,type:"result",id:p.id,ok:!1,error:p.error,code:Tf(ex(p.code)?p.code:void 0)};return null},E1=(p)=>{let o=ii(p);if(!o||o.channel!==H||o.v!==D)return null;if(o.type==="result")return Ti(o);if(!hi.has(String(o.type))||Object(o.payload)!==o.payload)return null;return o};var Sf=(p,o,b,r)=>{let c={channel:H,v:D},n=(a)=>a!==void 0&&(!a.trim()||a.length>1024),x=()=>b("UNSUPPORTED","This OpenChamber cannot target a session or remove a link.");return{sessionLink:(a)=>{if(n(a.sessionId))return b("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(a.sessionId!==void 0&&!r())return x();return p({...c,type:"session-link",id:o(),payload:{...Rr(a),sessionId:a.sessionId}})},sessionUnlink:({url:a,sessionId:k})=>{if(n(k))return b("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(!r())return x();let _=a.trim().slice(0,n0);if(!_)return b("BAD_PATH","A link URL is required.");return p({...c,type:"session-unlink",id:o(),payload:{url:_,sessionId:k}})}}};var U1=67108864,gf=300000,i0=(p)=>Boolean(p&&"status"in p&&"body"in p&&Number.isInteger(p.status)),Af=(p)=>Boolean(p&&"status"in p&&"bytes"in p&&Number.isInteger(p.status)&&p.bytes instanceof Uint8Array),Ef=(p,o,b,r,c)=>{async function n(x){if(!tc(x.path))return r();let a=x.responseType==="bytes",k=x.bytes!==void 0||a;if(k&&!c())return b("UNSUPPORTED","This OpenChamber cannot move bytes between a panel and its service.");if(x.bytes!==void 0){if(!(x.bytes instanceof Uint8Array)||x.body!==void 0||x.method==="GET")return b("HOST_REJECTED","Send bytes as a Uint8Array, without a body, on a method other than GET.");if(x.bytes.byteLength>U1)return b("FILE_TOO_LARGE",`Bytes are over ${U1}.`)}let _={channel:H,v:D,type:"service-request",id:o(),payload:x},h=await(k?p(_,gf):p(_));if(a){if(Af(h))return h}else if(i0(h))return h;return b("HOST_REJECTED","Host service request result was empty.")}return n};var Uf=(p)=>{if(!p||Object(p)!==p)return!1;let o=p;if(o.kind==="image"){let b=String(o.mime),r=String(o.dataUrl),c=o.background===null?null:String(o.background);return b===o.mime&&b.length>0&&r===o.dataUrl&&r.startsWith("data:")&&(c===null||c===o.background)}if(o.kind==="symbol"){let b=String(o.symbol),r=o.color===null?null:String(o.color);return b===o.symbol&&b.length>0&&(r===null||r===o.color)}return!1};var wf=(p,o,b,r)=>{let c={channel:H,v:D},n=async(x)=>{if(x.kind!=="projects")b(x.projectId);let a=await p({...c,type:"workspace-read",id:o(),payload:x});if(!a||!("kind"in a)||!("state"in a)||a.kind!==x.kind)return r("Host did not return workspace data.");return a};return{listProjects:async()=>{let x=await n({kind:"projects"});if(x.kind!=="projects")return r("Expected projects.");return x},getProjectIcon:async(x)=>{b(x);let a=await p({...c,type:"project-icon",id:o(),payload:{projectId:x}});if(!Uf(a))return r("Host did not return a project icon.");return a},listWorktrees:async(x)=>{let a=await n({kind:"worktrees",projectId:x});if(a.kind!=="worktrees")return r("Expected worktrees.");return a},listSessions:async(x)=>{let a=await n({kind:"sessions",projectId:x});if(a.kind!=="sessions")return r("Expected sessions.");return a}}};var rc={channel:H,v:D},w1=(p)=>Number.isSafeInteger(p)&&p>=0,Rf=(p)=>Array.isArray(p.plans)&&Array.isArray(p.todos)&&w1(p.plansTotal)&&w1(p.todosTotal)&&(p.complete===!0||p.complete===!1)&&["ready","loading","error"].includes(p.state),Gf=({send:p,post:o,nextId:b,isDisposed:r,emit:c})=>{let n=new Map;return{calls:{listKnowledge:async(a,k)=>{hp(a,Bb);let{plansOffset:_,todosOffset:h}=k??{};if([_,h].some((O)=>O!==void 0&&!w1(O)))throw new M("HOST_REJECTED","Knowledge offsets must be non-negative safe integers.");let i=await p({...rc,type:"knowledge-list",id:b(),payload:{projectId:a,plansOffset:_,todosOffset:h}});if(!i||!("kind"in i)||i.kind!=="knowledge"||i.projectId!==a||!Rf(i))throw new M("HOST_REJECTED","Host did not return project knowledge.");return i},onKnowledge:async(a,k)=>{hp(a,Bb);let _=b(),h=()=>{if(!n.delete(_)||r())return;o({...rc,type:"knowledge-unsubscribe",id:b(),payload:{subscriptionId:_}})};n.set(_,(i)=>{if(i?.kind==="knowledge"&&i.projectId===a&&Rf(i))k(i)});try{await p({...rc,type:"knowledge-subscribe",id:b(),payload:{subscriptionId:_,projectId:a}})}catch(i){throw h(),i}return h},readKnowledgePlan:async(a,k)=>{hp(a,Bb),hp(k,Bb);let _=await p({...rc,type:"knowledge-read-plan",id:b(),payload:{projectId:a,planId:k}});if(!_||!("id"in _)||_.id!==k||!("title"in _)||String(_.title)!==_.title||!("body"in _)||String(_.body)!==_.body)throw new M("HOST_REJECTED","Host did not return a project plan.");return{id:_.id,title:_.title,body:_.body}},openKnowledgePlan:async(a,k)=>{hp(a,Bb),hp(k,Bb),await p({...rc,type:"knowledge-open-plan",id:b(),payload:{projectId:a,planId:k}})}},push:({payload:a})=>{let k=n.get(a.subscriptionId);if(k)c([k],a.snapshot)},dispose:()=>{for(let a of n.keys())o({...rc,type:"knowledge-unsubscribe",id:b(),payload:{subscriptionId:a}});n.clear()}}};var T0={channel:H,v:D},$f=(p,o)=>Boolean(p&&"kind"in p&&p.kind==="workflow-runs"&&p.sessionId===o&&Array.isArray(p.runs)&&Number.isSafeInteger(p.runsTotal)&&p.runsTotal>=0&&(p.complete===!0||p.complete===!1)&&["loading","ready","error","unavailable"].includes(p.state)),Nf=({send:p,post:o,nextId:b,isDisposed:r,emit:c})=>{let n=new Map,x=(k)=>o({...T0,type:"workflow-runs-unsubscribe",id:b(),payload:{subscriptionId:k}});return{calls:{listWorkflowRuns:async(k,_)=>{hp(k,dc);let{runsOffset:h}=_??{};if(h!==void 0&&(!Number.isSafeInteger(h)||h<0))throw new M("HOST_REJECTED","Workflow run offset must be a non-negative safe integer.");let i=await p({...T0,type:"workflow-runs-list",id:b(),payload:{sessionId:k,runsOffset:h}});if(!$f(i,k))throw new M("HOST_REJECTED","Host did not return workflow runs for that session.");return i},onWorkflowRuns:async(k,_)=>{hp(k,dc);let h=b(),i=()=>{if(n.delete(h)&&!r())x(h)};n.set(h,{sessionId:k,listener:_});try{await p({...T0,type:"workflow-runs-subscribe",id:b(),payload:{subscriptionId:h,sessionId:k}})}catch(O){throw i(),O}return i},openWorkflowRun:async(k,_)=>{hp(k,dc),hp(_,dc),await p({...T0,type:"workflow-run-open",id:b(),payload:{sessionId:k,runId:_}})}},push:({payload:k})=>{let _=n.get(k.subscriptionId);if(!_||!$f(k.snapshot,_.sessionId))return;if(k.terminal===!0)n.delete(k.subscriptionId);c([_.listener],k.snapshot)},dispose:()=>{for(let k of n.keys())x(k);n.clear()}}};var Cf=(p)=>{let o=Gf(p),b=Nf(p);return{calls:{...o.calls,...b.calls},push:(r)=>{if(r.type==="knowledge")o.push(r);else b.push(r)},dispose:()=>{o.dispose(),b.dispose()}}};var Gr=100,uf=20,sf=128,Mf=1024;var Oi=(p)=>p==="any"||p==="me"||p==="created",Si=(p)=>p==="all"||p==="none"||p==="urgent"||p==="high"||p==="medium"||p==="low",G1=(p,o,b)=>{let r=p.trim();if(!r||r.length>o)throw new M("HOST_REJECTED",`${b} must contain 1 to ${o} characters.`);return r},R1=(p,o,b)=>p===void 0?void 0:G1(p,o,b),gi=(p)=>{let o={},b=R1(p.query,x1,"Query");if(b!==void 0)o.query=b;let r=R1(p.cursor,h0,"Cursor");if(r!==void 0)o.cursor=r;let c=R1(p.state,mc,"State filter");if(c!==void 0)o.state=c;if(p.people!==void 0){if(!Oi(p.people))throw new M("HOST_REJECTED",`Unknown people filter: ${String(p.people)}`);o.people=p.people}if(p.priority!==void 0){if(!Si(p.priority))throw new M("HOST_REJECTED",`Unknown priority filter: ${String(p.priority)}`);o.priority=p.priority}if(p.containerId===null)o.containerId=null;else if(p.containerId!==void 0)o.containerId=G1(p.containerId,k0,"Container id");return o},Ai=(p)=>p==="triage"||p==="backlog"||p==="todo"||p==="in-progress"||p==="done"||p==="canceled",Ei=(p)=>p==="none"||p==="urgent"||p==="high"||p==="medium"||p==="low",Ui=(p)=>p==="project"||p==="board"||p==="sprint",Kp=(p,o)=>String(p)===p&&p.length>=1&&p.length<=o,jc=(p,o)=>String(p)===p&&p.length<=o,sb=(p,o)=>p===null||p===void 0||jc(p,o),wi=(p)=>Kp(p,2048)&&/^https?:\/\//i.test(p)&&URL.canParse(p),Xf=(p)=>Object(p)===p&&!Array.isArray(p)&&sb(p.name,256)&&sb(p.avatarUrl,2048),Ri=(p)=>Object(p)===p&&!Array.isArray(p)&&(p.id===null||Kp(p.id,1024))&&jc(p.name,256)&&(p.category===null||Ai(p.category)),Gi=(p)=>Object(p)===p&&!Array.isArray(p)&&Kp(p.id,1024)&&Kp(p.name,256)&&sb(p.color,32),$i=(p)=>Object(p)===p&&!Array.isArray(p)&&Kp(p.id,1024)&&Kp(p.label,sf)&&jc(p.value,Mf),Ni=(p)=>Object(p)===p&&!Array.isArray(p)&&Number.isInteger(p.total)&&p.total>=0&&Number.isInteger(p.done)&&p.done>=0&&(p.more===!0||p.more===!1),Ci=(p)=>Object(p)===p&&!Array.isArray(p)&&Kp(p.id,1024)&&sb(p.key,64)&&Kp(p.name,256),ui=(p)=>Object(p)===p&&!Array.isArray(p)&&Kp(p.id,1024)&&sb(p.key,64)&&Kp(p.name,256)&&(p.kind===void 0||Ui(p.kind))&&(p.parent===void 0||p.parent===null||Ci(p.parent)),O0=(p)=>Object(p)===p&&!Array.isArray(p)&&Kp(p.provider,256)&&Kp(p.id,1024)&&Kp(p.identifier,128)&&jc(p.title,4096)&&wi(p.url)&&(p.state===null||Ri(p.state))&&(p.priority===void 0||p.priority===null||Ei(p.priority))&&(p.labels===void 0||Array.isArray(p.labels)&&p.labels.length<=Gr&&p.labels.every(Gi))&&(p.fields===void 0||Array.isArray(p.fields)&&p.fields.length<=uf&&p.fields.every($i))&&(p.assignee===void 0||p.assignee===null||Xf(p.assignee))&&(p.container===void 0||p.container===null||ui(p.container))&&(p.progress===void 0||p.progress===null||Ni(p.progress))&&sb(p.updatedAt,64)&&(p.parent===void 0||p.parent===null||O0(p.parent)),si=(p)=>Object(p)===p&&!Array.isArray(p)&&Kp(p.id,1024)&&jc(p.body,65536)&&sb(p.createdAt,64)&&(p.author===null||Xf(p.author)),Mi=(p)=>O0(p)&&sb(p.description,262144)&&(p.comments===void 0||Array.isArray(p.comments)&&p.comments.length<=Gr&&p.comments.every(si))&&(p.children===void 0||Array.isArray(p.children)&&p.children.length<=Gr&&p.children.every(O0))&&(p.childrenMore===void 0||p.childrenMore===!0||p.childrenMore===!1),Xi=(p)=>{if(Object(p)!==p||Array.isArray(p))return!1;if(p.connected===!1)return!0;return p.connected===!0&&Array.isArray(p.items)&&p.items.length<=Gr&&p.items.every(O0)&&sb(p.cursor,h0)&&(p.hasMore===!0||p.hasMore===!1)},zi=(p)=>{if(Object(p)!==p||Array.isArray(p))return!1;if(p.connected===!1)return!0;return p.connected===!0&&(p.item===null||Mi(p.item))},Ii=(p)=>Object(p)===p&&!Array.isArray(p)&&Kp(p.name,256)&&Array.isArray(p.stateFilters)&&p.stateFilters.length<=mc&&p.stateFilters.every((o)=>Kp(o,mc))&&(p.people===!0||p.people===!1)&&(p.priority===!0||p.priority===!1),zf=(p,o)=>{if(!p||!("op"in p)||!("result"in p)||o!==void 0&&p.op!==o)return!1;if(p.op==="list")return Xi(p.result);if(p.op==="get")return zi(p.result);if(p.op==="filters")return Ii(p.result);return!1},$1=({envelope:p,nextId:o,send:b})=>{let r=async(c)=>{let n=await b({...p,type:"tracker",id:o(),payload:c});if(!zf(n,c.op))throw new M("HOST_REJECTED","Host did not return tracker data.");return n};return{list:async(c={})=>{let n=await r({op:"list",options:gi(c)});if(n.op!=="list")throw new M("HOST_REJECTED","Host did not return tracker items.");return n.result},get:async(c)=>{let n=await r({op:"get",id:G1(c,k0,"Item id")});if(n.op!=="get")throw new M("HOST_REJECTED","Host did not return the tracker item.");return n.result},filters:async()=>{let c=await r({op:"filters"});if(c.op!=="filters")throw new M("HOST_REJECTED","Host did not return tracker filters.");return c.result}}};var Pi=(p)=>("key"in p)&&("metaKey"in p)&&("ctrlKey"in p),Wi=(p)=>(p.metaKey||p.ctrlKey)&&!p.altKey&&!p.shiftKey&&p.key.toLowerCase()==="s",If=()=>Promise.reject(new M("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),S0=()=>Promise.reject(new M("BAD_PATH",`File path must be 1 to ${x0} characters without NUL or backslash.`)),g0=(p)=>{if(p===void 0)return;if(Object(p)!==p||Array.isArray(p)||p.scope!==void 0&&p.scope!=="instance"&&p.scope!=="device")throw new M("HOST_REJECTED",'Storage scope must be "instance" or "device".');return p.scope==="device"?"device":void 0},Z=(p)=>{return p.value+=1,`oc-${p.value}`},N1=(p={})=>{let o=p.target??("window"in globalThis?window:null);if(!o)throw new M("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let b=p.acceptSource??((T)=>T===o.parent),r=p.requestTimeoutMs??r1,c=p.trackerTimeoutMs??a1,n=new Set,x=new Set,a=new Set,k=new Set,_=new Set,h=new Set,i=new Set,O=new Set,g=new Set,E=new Set,w=new Set,U=new Set,G=[],R=null,I=null,z=new Set,m=new Set,pp=null,up=null,Op=!1,np=new Map,wp=new Map,Q=new Map,B=!1,X={value:0},u=null,gp=null,yp=!1,Ap=!1,Jo=null,s=(T)=>{if(!T)return null;return{sessionId:T.id,phase:T.busy?"started":"completed"}},y=(T)=>{o.parent.postMessage(T,"*")},v=()=>{if(B||o.parent===o||U.size===0||u?.features?.lateGenerateResults!==!0)return;y({channel:H,v:D,type:"generate-late-listen"})},d=(T,S)=>{for(let V of T)try{V(S)}catch(K){console.error(K)}},_p=(T)=>{if(!(T instanceof MessageEvent))return;if(!b(T.source))return;let S=E1(T.data);if(!S)return;if(S.type==="workspace"){let K=wp.get(S.payload.subscriptionId);if(K)d([K],S.payload.snapshot);return}if(S.type==="shells"){let K=Q.get(S.payload.subscriptionId);if(K)d([K],S.payload.snapshot);return}if(S.type==="knowledge"||S.type==="workflow-runs")return vr.push(S);if(S.type==="opencode-plugin-options")return qb.push(S);if(S.type==="microphone-audio"||S.type==="microphone-ended"){io.handleMessage(S);return}if(S.type==="ready"){if(u=S.payload,gp=s(S.payload.session),ob.onReady(S.payload.features?.pageDirtyGuard===!0),d(n,S.payload),d(x,S.payload.directory),d(a,S.payload.session),gp)d(k,gp);if(d(_,S.payload.connection),d(h,S.payload.settings),d(i,S.payload.item),S.payload.block)d(O,S.payload.block);v();return}if(S.type==="service-event"){d(g,S.payload);return}if(S.type==="generate-late"){if(U.size===0)G.push(S.payload);else d(U,S.payload);return}if(S.type==="directory"){if(u)u={...u,directory:S.payload.directory};d(x,S.payload.directory);return}if(S.type==="session"){if(u)u={...u,session:S.payload.session};if(!S.payload.session)gp=null;else if(gp?.sessionId!==S.payload.session.id)gp=s(S.payload.session);d(a,S.payload.session);return}if(S.type==="session-lifecycle"){gp=S.payload,d(k,S.payload);return}if(S.type==="connection"){if(u)u={...u,connection:S.payload.connection};d(_,S.payload.connection);return}if(S.type==="settings"){if(u)u={...u,settings:S.payload.settings};d(h,S.payload.settings);return}if(S.type==="item"){if(u)u={...u,item:S.payload.item};d(i,S.payload.item);let K=T.ports[0];K?.postMessage(null),K?.close();return}if(S.type==="status-control-event"){d(E,S.payload);return}if(S.type==="popover-closed"){d(w,S.payload);return}if(S.type==="action"){let K=(fp)=>{if(!B)y({channel:H,v:D,type:"action-result",id:S.id,payload:fp})},kp=I;if(!kp){K({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>kp(S.payload)).then(()=>K({ok:!0}),(fp)=>{let Rp=(fp instanceof Error?fp.message:String(fp)).trim();K({ok:!1,error:(Rp||"Action failed.").slice(0,lc)})});return}if(S.type==="file-open"){let K=S.payload;if(up&&s_(up,K))return;up=K,d(z,S.payload);return}if(S.type==="file-saved"){d(m,S.payload.version);return}if(S.type==="file-snapshot"){let K=(Rp)=>{if(!B)y({channel:H,v:D,type:"file-snapshot-result",id:S.id,payload:Rp})},kp=(Rp)=>K({error:(Rp.trim()||"Could not read the edited file.").slice(0,lc)}),fp=pp;if(!fp){kp("This extension does not edit files.");return}Promise.resolve().then(()=>fp(S.payload.purpose)).then((Rp)=>{if(Qx(Rp)>en){kp(`The file is over ${en} ${"bytes"in Rp?"bytes":"characters"}.`);return}if(Rp.version.length>p0){kp(`The snapshot version is over ${p0} characters.`);return}K({snapshot:"bytes"in Rp?{bytes:Rp.bytes,version:Rp.version}:{content:Rp.content,version:Rp.version}})},(Rp)=>kp(Rp instanceof Error?Rp.message:String(Rp)));return}if(S.type==="resolve"){let K=(fp)=>{y({channel:H,v:D,type:"resolve-result",id:S.id,payload:fp})},kp=R;if(!kp){K({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>kp(S.payload)).then((fp)=>K({item:fp?Rr(fp):null}),(fp)=>{let Rp=(fp instanceof Error?fp.message:String(fp)).trim();K({error:(Rp||"Command failed.").slice(0,lc)})});return}let V=np.get(S.id);if(!V)return;if(clearTimeout(V.timer),np.delete(S.id),S.ok){V.resolve(S.payload);return}V.reject(new M(S.code,S.error))},W=(T,S=r)=>{if(B||o.parent===o)return Promise.reject(new M("HOST_UNAVAILABLE","No host frame. This page is not in an iframe."));return new Promise((V,K)=>{let kp=setTimeout(()=>{np.delete(T.id),K(new M("HOST_TIMEOUT","Host did not answer in time."))},S);np.set(T.id,{resolve:V,reject:K,timer:kp}),y(T)})},e=(T)=>W(T).then(()=>{return}),op={channel:H,v:D},yo=(T)=>{if(!B&&o.parent!==o)y(T)},ob=q_({envelope:op,canPost:()=>!B&&o.parent!==o,hasReady:()=>u!==null,isSupported:()=>u?.features?.pageDirtyGuard===!0,post:yo}),ub=()=>yo({...op,type:"file-save"}),io=A_({isEnabled:()=>u?.features?.microphone===!0,envelope:op,nextId:()=>Z(X),send:W,postClose:()=>{if(!B&&o.parent!==o)y({...op,type:"microphone-close",id:Z(X)})}}),To=(T)=>{if(!Pi(T)||!Wi(T))return;T.preventDefault(),ub()},Sr=F_(()=>u,(T)=>{wr(T,"escape").catch(()=>{return})}),gr=()=>{let T=u?.surface==="popover"?u.popover:void 0;if(!T)return;let S=yp||Ap;if(Jo===S)return;Jo=S,Fc(T.id,S).catch(()=>{return})},Ar=()=>{if(u?.surface!=="popover"||yp)return;yp=!0,gr()},Er=(T)=>{if(u?.surface!=="popover"||T.relatedTarget!==null||!yp)return;yp=!1,gr()},Br=()=>{if(u?.surface!=="popover"||Ap)return;Ap=!0,gr()},Qc=()=>{if(u?.surface!=="popover"||!Ap)return;Ap=!1,gr()},jb=async(T,S)=>{if(T.kind!=="projects")hp(T.projectId);let V=Z(X);wp.set(V,S);try{await e({...op,type:"workspace-subscribe",id:Z(X),payload:{subscriptionId:V,query:T}})}catch(K){if(wp.delete(V),!B)y({...op,type:"workspace-unsubscribe",id:Z(X),payload:{subscriptionId:V}});throw K}return()=>{if(!wp.delete(V)||B)return;y({...op,type:"workspace-unsubscribe",id:Z(X),payload:{subscriptionId:V}})}},Yc=async(T,S)=>{if(T.kind==="session")hp(T.sessionId);if(T.kind==="project")hp(T.projectId);let V=Z(X);Q.set(V,S);try{await e({...op,type:"shells-subscribe",id:Z(X),payload:{subscriptionId:V,scope:T}})}catch(K){if(Q.delete(V),!B)y({...op,type:"shells-unsubscribe",id:Z(X),payload:{subscriptionId:V}});throw K}return()=>{if(!Q.delete(V)||B)return;y({...op,type:"shells-unsubscribe",id:Z(X),payload:{subscriptionId:V}})}},Ur=async(T)=>{if("key"in T&&(T.key.length===0||T.key.length>Jx))throw new M("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(T.op==="set"&&!oc(T.value))throw new M("HOST_REJECTED","Storage values must be JSON.");if(T.op==="set"&&new TextEncoder().encode(JSON.stringify(T.value)).length>yx)throw new M("HOST_REJECTED","Storage value exceeds 64 KiB.");if(T.scope==="device"&&u?.features?.deviceStorage!==!0)throw new M("UNSUPPORTED","This host does not support device storage.");let S=await W({...op,type:"storage",id:Z(X),payload:T});if(!S||!("storage"in S)||S.op!==T.op)throw new M("HOST_REJECTED","Host did not return storage data.");return S},wr=(T,S)=>u?.features?.popovers!==!0&&!(u?.surface==="popover"&&u.popover?.id===T)&&Bx(u)!==T?Promise.reject(new M("UNSUPPORTED","This host does not support popovers.")):e({...op,type:"popover-close",id:Z(X),payload:S?{id:T,reason:S}:{id:T}}),Fc=(T,S)=>u?.features?.popovers!==!0&&!(u?.surface==="popover"&&u.popover?.id===T)?Promise.reject(new M("UNSUPPORTED","This host does not support popovers.")):e({...op,type:"popover-anchor",id:Z(X),payload:{id:T,active:S}}),vr=Cf({send:W,post:y,emit:d,nextId:()=>Z(X),isDisposed:()=>B}),qb=J_({send:W,emit:d,nextId:()=>Z(X),refuse:(T,S)=>Promise.reject(new M(T,S)),hostSupportsOptions:()=>u?.features?.opencodePluginOptions===!0});return o.addEventListener("message",_p),y({...op,type:"hello"}),o.addEventListener("keydown",Sr,!0),o.addEventListener("pointerover",Ar),o.addEventListener("pointermove",Ar),o.addEventListener("pointerout",Er),o.addEventListener("focus",Br),o.addEventListener("blur",Qc),{onAction:(T)=>{return I=T,()=>{if(I===T)I=null}},...wf(W,()=>Z(X),hp,(T)=>Promise.reject(new M("HOST_REJECTED",T))),onProjects:(T)=>jb({kind:"projects"},(S)=>{if(S.kind==="projects")T(S)}),onWorktrees:(T,S)=>jb({kind:"worktrees",projectId:T},(V)=>{if(V.kind==="worktrees")S(V)}),onSessions:(T,S)=>jb({kind:"sessions",projectId:T},(V)=>{if(V.kind==="sessions")S(V)}),onRunningShells:(T,S)=>Yc(T,S),...vr.calls,readShellOutput:async(T,S)=>{hp(T,qn);let V=S?.cursor;if(V!==void 0&&(!Number.isInteger(V)||V<0))throw new M("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let K=S?.tailBytes;if(K!==void 0&&(!Number.isInteger(K)||K<1||K>Bn))throw new M("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${Bn}.`);let fp=await W({...op,type:"shell-output",id:Z(X),payload:{shellId:T,cursor:V,tailBytes:K}});if(!fp||typeof fp.output!=="string"||!Number.isFinite(fp.cursor))throw new M("HOST_REJECTED","Host did not return shell output.");return fp},stopShell:async(T)=>{if(hp(T,qn),(await W({...op,type:"shell-stop",id:Z(X),payload:{shellId:T}}))?.stopped!==!0)throw new M("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(T,S)=>{hp(T),await e({...op,type:"open-session",id:Z(X),payload:{sessionId:T,messageId:S?.messageId}})},storage:{get:async(T,S)=>{let V=g0(S),K={op:"get",key:T};if(V)K.scope=V;let kp=await Ur(K);return kp.op==="get"&&kp.found?kp.value:void 0},set:async(T,S,V)=>{let K=g0(V),kp={op:"set",key:T,value:S};if(K)kp.scope=K;await Ur(kp)},delete:async(T,S)=>{let V=g0(S),K={op:"delete",key:T};if(V)K.scope=V;await Ur(K)},keys:async(T)=>{let S=g0(T),V={op:"keys"};if(S)V.scope=S;let K=await Ur(V);if(K.op!=="keys")throw new M("HOST_REJECTED","Expected storage keys.");return K.keys}},...y_(n,()=>u),onDirectory:(T)=>{if(x.add(T),u)T(u.directory);return()=>{x.delete(T)}},onSession:(T)=>{if(a.add(T),u)T(u.session);return()=>{a.delete(T)}},onSessionLifecycle:(T)=>{if(k.add(T),gp)T(gp);return()=>{k.delete(T)}},onConnection:(T)=>{if(_.add(T),u)T(u.connection);return()=>{_.delete(T)}},onSettings:(T)=>{if(h.add(T),u)T(u.settings);return()=>{h.delete(T)}},onItem:(T)=>{if(i.add(T),u)T(u.item);return()=>{i.delete(T)}},onBlock:(T)=>{if(O.add(T),u?.block)T(u.block);return()=>{O.delete(T)}},onServiceEvent:(T)=>{return g.add(T),()=>{g.delete(T)}},onStatusControl:(T)=>{return E.add(T),()=>{E.delete(T)}},onPopoverClosed:(T)=>{return w.add(T),()=>{w.delete(T)}},setStatusControls:(T)=>{if(u?.features?.statusControls!==!0)return Promise.reject(new M("UNSUPPORTED","This host does not support status controls."));if(!G_(T))return Promise.reject(new M("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options."));return e({...op,type:"status-controls",id:Z(X),payload:{controls:T}})},openPopover:(T)=>{if(u?.features?.popovers!==!0)return Promise.reject(new M("UNSUPPORTED","This host does not support popovers."));if(!qx(T))return Promise.reject(new M("HOST_REJECTED","Popover requests need bounded geometry and JSON data."));return e({...op,type:"popover-open",id:Z(X),payload:T})},closePopover:wr,setPopoverAnchorActive:Fc,onResolve:(T)=>{return R=T,()=>{if(R===T)R=null}},toast:(T)=>{let S=T.message.trim();if(!S||S.length>r0)return Promise.reject(new M("HOST_REJECTED",`Toast message must contain 1 to ${r0} characters.`));if(T.copy&&T.copy!==!0&&(!T.copy.text.length||T.copy.text.length>c0))return Promise.reject(new M("HOST_REJECTED",`Toast copy text must contain 1 to ${c0} characters.`));return e({channel:H,v:D,type:"toast",id:Z(X),payload:{...T,message:S}})},openUrl:(T)=>e({channel:H,v:D,type:"open-url",id:Z(X),payload:{url:T}}),...m_(e,()=>Z(X),(T)=>Promise.reject(new M("HOST_REJECTED",T))),answerBlock:(T)=>e({channel:H,v:D,type:"block-answer",id:Z(X),payload:{text:T.trim().slice(0,p1)}}),writeClipboard:(T)=>e({channel:H,v:D,type:"clipboard-write",id:Z(X),payload:{text:T}}),compose:(T)=>e({channel:H,v:D,type:"compose",id:Z(X),payload:T}),attach:(T)=>e({channel:H,v:D,type:"attach",id:Z(X),payload:Rr(T)}),startSession:async(T)=>{if(T.projectId!==void 0)hp(T.projectId);let S=T.worktree;if(S&&S!==!0)if(S.kind==="existing")hp(S.directory);else{if(S.name!==void 0)hp(S.name,200);if(S.baseBranch!==void 0)hp(S.baseBranch,200)}let V=await W({channel:H,v:D,type:"start-session",id:Z(X),payload:_1(T)},p.requestTimeoutMs??180000);if(!o1(V))throw new M("HOST_REJECTED","Host did not return a session.");return V},prompt:(T)=>W({channel:H,v:D,type:"prompt",id:Z(X),payload:f1(T)}).then((S)=>{if(!b1(S))throw new M("HOST_REJECTED","Host did not return a prompt result.");return S}),...Sf(e,()=>Z(X),(T,S)=>Promise.reject(new M(T,S)),()=>u?.features?.sessionLinks===!0),...P_(W,()=>Z(X),(T,S)=>Promise.reject(new M(T,S)),()=>u?.features?.modelPicker===!0),...V_(W,()=>Z(X),(T,S)=>Promise.reject(new M(T,S)),()=>u?.features?.notify===!0),...N_(e,()=>Z(X),(T,S)=>Promise.reject(new M(T,S)),()=>u?.features?.statusSummary===!0?u.statusScope:void 0),...qb.calls,close:()=>e({channel:H,v:D,type:"close",id:Z(X)}),oauthStart:()=>e({channel:H,v:D,type:"oauth-start",id:Z(X)}),oauthDisconnect:()=>e({channel:H,v:D,type:"oauth-disconnect",id:Z(X)}),request:(T)=>(tc(T.path)?W({channel:H,v:D,type:"request",id:Z(X),payload:T}):If()).then((S)=>{if(!i0(S))throw new M("HOST_REJECTED","Host request result was empty.");return S}),serviceRequest:Ef(W,()=>Z(X),(T,S)=>Promise.reject(new M(T,S)),If,()=>u?.features?.serviceBytes===!0),serviceStatus:()=>W({channel:H,v:D,type:"service-status",id:Z(X)}).then((T)=>{if(!i1(T))throw new M("HOST_REJECTED","Host did not return service status.");return T}),tracker:$1({envelope:op,nextId:()=>Z(X),send:(T)=>W(T,c)}),readFile:(T)=>(bc(T)?W({channel:H,v:D,type:"file-read",id:Z(X),payload:{path:T}}):S0()).then((S)=>{if(!T1(S))throw new M("HOST_REJECTED","Host did not return file content.");return S}),writeFile:(T,S)=>{if(!bc(T))return S0();if(S.length>a0)return Promise.reject(new M("FILE_TOO_LARGE",`Content is over ${a0} characters.`));return W({channel:H,v:D,type:"file-write",id:Z(X),payload:{path:T,content:S}}).then((V)=>{if(!O1(V))throw new M("HOST_REJECTED","Host did not confirm the write.");return V})},listDir:(T)=>(bc(T)?W({channel:H,v:D,type:"file-list",id:Z(X),payload:{path:T}}):S0()).then((S)=>{if(!S1(S))throw new M("HOST_REJECTED","Host did not return directory entries.");return S}),stat:(T)=>(bc(T)?W({channel:H,v:D,type:"file-stat",id:Z(X),payload:{path:T}}):S0()).then((S)=>{if(!g1(S))throw new M("HOST_REJECTED","Host did not return file status.");return S}),generate:(T)=>{let S=T.prompt.trim(),V=T.system?.trim();if(S.length===0||S.length>_0)return Promise.reject(new M("HOST_REJECTED",`Prompt must be 1 to ${_0} characters.`));if(V!==void 0&&(V.length===0||V.length>f0))return Promise.reject(new M("HOST_REJECTED",`System prompt must be 1 to ${f0} characters.`));let K=T.maxOutputTokens===void 0?void 0:Math.min(c1,Math.max(1,Math.floor(T.maxOutputTokens)));if(K!==void 0&&!Number.isFinite(K))return Promise.reject(new M("HOST_REJECTED","maxOutputTokens must be a number."));let kp={prompt:S};if(V!==void 0)kp.system=V;if(K!==void 0)kp.maxOutputTokens=K;return W({channel:H,v:D,type:"generate",id:Z(X),payload:kp},p.requestTimeoutMs??n1).then((fp)=>{if(!A1(fp))throw new M("HOST_REJECTED","Host did not return generated text.");return fp})},onLateGenerateResult:(T)=>{U.add(T);for(let S of G.splice(0))d([T],S);return v(),()=>{U.delete(T)}},openMicrophone:io.open,setBadge:(T)=>e({channel:H,v:D,type:"badge",id:Z(X),payload:{count:k1(T)}}),setHeight:(T)=>e({channel:H,v:D,type:"resize",id:Z(X),payload:{height:h1(T)}}),onFileOpen:(T)=>{if(z.add(T),!Op)Op=!0,o.addEventListener("keydown",To,!0);if(up)T(up);return()=>{z.delete(T)}},onFileSnapshot:(T)=>{return pp=T,()=>{if(pp===T)pp=null}},onFileSaved:(T)=>{return m.add(T),()=>{m.delete(T)}},reportFileChange:(T)=>yo({...op,type:"file-change",payload:{dirty:T.dirty,edited:T.edited}}),requestFileSave:ub,reportFileUnsupported:()=>yo({...op,type:"file-unsupported"}),reportPageDirty:ob.report,dispose:()=>{ob.dispose();for(let T of wp.keys())y({...op,type:"workspace-unsubscribe",id:Z(X),payload:{subscriptionId:T}});wp.clear();for(let T of Q.keys())y({...op,type:"shells-unsubscribe",id:Z(X),payload:{subscriptionId:T}});if(Q.clear(),vr.dispose(),qb.dispose(),io.release(),B=!0,R=null,I=null,pp=null,z.clear(),m.clear(),Op)o.removeEventListener("keydown",To,!0);o.removeEventListener("message",_p),o.removeEventListener("keydown",Sr,!0),o.removeEventListener("pointerover",Ar),o.removeEventListener("pointermove",Ar),o.removeEventListener("pointerout",Er),o.removeEventListener("focus",Br),o.removeEventListener("blur",Qc);for(let T of np.values())clearTimeout(T.timer),T.reject(new M("HOST_UNAVAILABLE","Host client was disposed."));np.clear(),n.clear(),x.clear(),a.clear(),k.clear(),_.clear(),h.clear(),i.clear(),O.clear(),g.clear(),E.clear(),w.clear(),U.clear(),G.length=0}}};var Pf=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var Lg=new Set(Pf);var Wf=["none","agent","user"];var Jg=new Set(Wf);var Vi=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],Li=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],Vf=(p,o)=>{o.style.colorScheme=p.mode;for(let[b,r]of Vi)o.style.setProperty(b,p.tokens[r]);for(let[b,r,c]of Li){let n=p.tokens[c]??"";o.style.setProperty(b,n),o.style.setProperty(r,n)}o.style.setProperty("font-family",p.tokens.font),o.style.setProperty("font-size",p.tokens.fontSize??"0.875rem"),o.style.setProperty("line-height","1.45"),o.style.setProperty("color",p.tokens.foreground)},C1=(p,o)=>{if(Vf(p.theme,o),o.dataset)o.dataset.ocSurface=p.surface,o.dataset.ocTheme=p.theme.mode};var Ki={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg",primary:"primary","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},Gp=(p,o)=>`var(--${p}, var(--oc-${Ki[p]}, ${o}))`,$r=Gp("surface-background","transparent"),qc=Gp("surface-elevated","transparent"),z1=Gp("surface-elevated-foreground","inherit"),j=Gp("surface-foreground","inherit"),xp=Gp("surface-muted-foreground","gray"),A0=Gp("interactive-border","currentColor"),Lf=Gp("interactive-hover","transparent"),u1=Gp("interactive-selection","transparent"),s1=Gp("interactive-selection-foreground","inherit"),U0=Gp("primary","currentColor"),Kf=Gp("primary-text","inherit"),Bc=Gp("error-text","inherit"),Hi=Gp("font-sans","inherit"),M1=Gp("font-mono","monospace"),pn=Gp("radius","9px"),Mb=`calc(${pn} - 2px)`,Hf=`calc(${pn} - 4px)`,Df=(p)=>`calc(${pn} * ${p} / 9)`,ec=(p,o,b="transparent")=>`color-mix(in srgb, ${p} ${o}, ${b})`,bp=(p,o,b)=>ec(p,`${o}%`,b),vc="var(--oc-sdk-ink)",nc=Gp("status-error","red"),X1=(p,o="0.5px")=>`box-shadow: inset 0 0 0 ${o} ${p};`,Jf=`outline: 1.5px solid ${bp(j,60)}; outline-offset: -1.5px;`,cc="border-color: transparent; box-shadow: none;",yf=(p)=>`color(from ${nc} xyz-d65 calc(clamp(0, (${p}) * 99999, 1) * 0.9505) clamp(0, (${p}) * 99999, 1) calc(clamp(0, (${p}) * 99999, 1) * 1.089))`,Di=`
:where(:root) { accent-color: ${j}; caret-color: ${U0}; }
:root {
  --oc-sdk-ink: ${$r};
  --oc-sdk-danger-ink: ${$r};
  --oc-sdk-danger-away: ${nc};
  --oc-sdk-edge: ${bp(j,8)};
  --oc-sdk-field-bg: ${qc};
  --oc-sdk-raised-bg: ${$r};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.07);
  --oc-sdk-trigger: 6%;
  --oc-sdk-trigger-hover: 9%;
  --oc-sdk-trigger-open: 11%;
  --oc-sdk-float-surface: ${$r};
  --oc-sdk-float-fg: ${j};
  --oc-sdk-float-muted: ${bp(j,25,xp)};
  --oc-sdk-float-opacity: 86%;
  --oc-sdk-float-filter: blur(22px) brightness(1.15) saturate(1.2);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.09);
  --oc-sdk-float: 0 2px 6px -2px rgb(0 0 0 / 0.07), 0 16px 36px -10px rgb(0 0 0 / 0.16);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${bp(j,8)};
  --oc-sdk-field-bg: ${bp($r,50,qc)};
  --oc-sdk-raised-bg: ${qc};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.2);
  --oc-sdk-trigger: 7%;
  --oc-sdk-trigger-hover: 10%;
  --oc-sdk-trigger-open: 12%;
  --oc-sdk-float-surface: ${qc};
  --oc-sdk-float-fg: ${z1};
  --oc-sdk-float-muted: ${bp(z1,25,xp)};
  --oc-sdk-float-opacity: 78%;
  --oc-sdk-float-filter: blur(26px) brightness(0.56) saturate(1.65);
  --oc-sdk-float-edge: rgb(255 255 255 / 0.07);
  --oc-sdk-float: 0 2px 6px 0 rgb(0 0 0 / 0.18), 0 18px 44px -10px rgb(0 0 0 / 0.5);
}
@supports (color: rgb(from red r g b / 1)) {
  :root { --oc-sdk-ink: rgb(from ${$r} r g b / 1); --oc-sdk-float-surface: rgb(from ${$r} r g b / 1); }
  :root[data-oc-theme="dark"] { --oc-sdk-float-surface: rgb(from ${qc} r g b / 1); }
}
@supports (color: color(from red xyz-d65 calc(x * 1) y z)) {
  :root { --oc-sdk-danger-ink: ${yf("0.179 - y")}; --oc-sdk-danger-away: ${yf("y - 0.179")}; }
}`,E0=(p)=>{let o=Gp(`status-${p}`,"currentColor");return`
.oc-sdk[data-tone="${p}"], .oc-sdk [data-tone="${p}"] { --oc-sdk-tone: ${o}; --oc-sdk-tone-text: ${Gp(`${p}-text`,"inherit")}; }`},A=(p)=>`calc(${p}rem / 14)`,Ji=`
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
`,Zf=`${Di}
.oc-sdk { color: ${j}; font-family: ${Hi}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { background-image: none; ${Jf} }
.oc-sdk-mono { font-family: ${M1}; }
.oc-sdk-muted { color: ${xp}; }
${E0("success")}${E0("warning")}${E0("error")}${E0("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${U0}; --oc-sdk-tone-text: ${Kf}; }

.oc-sdk-btn { border-radius: ${Mb}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${Hf}; }
.oc-sdk-btn[data-variant="default"] { color: ${vc}; background: ${j}; ${cc} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${bp(j,90,vc)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${bp(j,83,vc)}; }
.oc-sdk-btn[data-variant="secondary"], .oc-sdk-btn[data-variant="outline"] { background: ${bp(j,7)}; color: ${j}; ${cc} }
.oc-sdk-btn[data-variant="outline"] { border-top-color: ${bp(j,4)}; }
.oc-sdk-btn[data-variant="secondary"]:hover, .oc-sdk-btn[data-variant="outline"]:hover { background: ${bp(j,11)}; }
.oc-sdk-btn[data-variant="secondary"]:active, .oc-sdk-btn[data-variant="outline"]:active, .oc-sdk-btn[data-variant="secondary"][aria-expanded="true"], .oc-sdk-btn[data-variant="outline"][aria-expanded="true"] { background: ${bp(j,15)}; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; color: ${xp}; }
.oc-sdk-btn[data-variant="ghost"]:hover, .oc-sdk-btn[data-variant="ghost"]:active, .oc-sdk-btn[data-variant="ghost"]:focus-visible, .oc-sdk-btn[data-variant="ghost"][aria-expanded="true"] { background: transparent; color: ${j}; }
.oc-sdk-btn[data-variant="destructive"] { background: transparent; color: ${Bc}; ${cc} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: transparent; color: ${bp(Bc,78,j)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: transparent; color: ${bp(Bc,65,j)}; }
.oc-sdk-btn[data-variant="destructive-confirm"] { color: var(--oc-sdk-danger-ink); background: ${nc}; ${cc} }
.oc-sdk-btn[data-variant="destructive-confirm"]:hover { background: ${bp(nc,90,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="destructive-confirm"]:active { background: ${bp(nc,80,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="default"]:focus-visible, .oc-sdk-btn[data-variant="destructive-confirm"]:focus-visible { outline-offset: 1.5px; }

.oc-sdk-field-note { color: ${xp}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${Bc}; }
.oc-sdk-input { border-radius: ${Mb}; background: var(--oc-sdk-field-bg); color: ${z1}; caret-color: ${U0}; ${X1(bp(j,16))} }
.oc-sdk-input::placeholder { color: ${xp}; }
.oc-sdk-input:hover:not(:focus) { background-image: none; }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${X1(bp(j,45),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${X1(nc,"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${M1}; }

.oc-sdk-search-icon, .oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${xp}; }
.oc-sdk-search-clear { border-radius: ${Hf}; color: ${xp}; transition: color 150ms ease-out; }
.oc-sdk-search-clear:hover { background: transparent; color: ${j}; }

.oc-sdk-trigger { border-radius: ${Mb}; background: ${ec(j,"var(--oc-sdk-trigger)")}; color: ${j}; ${cc} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background: ${ec(j,"var(--oc-sdk-trigger-hover)")}; }
.oc-sdk-trigger[aria-expanded="true"] { background: ${ec(j,"var(--oc-sdk-trigger-open)")}; }
.oc-sdk-trigger-value[data-empty="true"] { color: ${xp}; }
.oc-sdk-trigger-chevron { color: ${xp}; }
.oc-sdk-popup { --surface-foreground: var(--oc-sdk-float-fg); --surface-muted-foreground: var(--oc-sdk-float-muted); border-color: var(--oc-sdk-float-edge); border-radius: ${Df(12)}; background: ${ec("var(--oc-sdk-float-surface)","var(--oc-sdk-float-opacity)")}; -webkit-backdrop-filter: var(--oc-sdk-float-filter); backdrop-filter: var(--oc-sdk-float-filter); color: var(--oc-sdk-float-fg); box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: ${Mb}; }
.oc-sdk-option[data-active="true"], .oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${Lf}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${u1}; color: ${s1}; }
.oc-sdk-option-check { color: ${j}; }
.oc-sdk-option[data-destructive="true"] { color: ${Bc}; }
.oc-sdk-option-hint { color: ${xp}; }
.oc-sdk-popup-empty { color: ${xp}; }

.oc-sdk-check-box { border-color: ${bp(j,40,A0)}; border-radius: ${Df(4)}; color: ${vc}; transition: background 150ms ease-out, border-color 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-box { border-color: ${bp(j,65,A0)}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { background: ${j}; border-color: transparent; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${bp(j,16)}; transition: background 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-thumb { background: ${bp(j,22)}; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${xp}; transition: transform 160ms ease-out, background 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${j}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { background: ${vc}; transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
button.oc-sdk-check:focus-visible { box-shadow: none; outline: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { background-image: none; outline: 1.5px solid ${bp(j,60)}; outline-offset: 1.5px; }
.oc-sdk-check-desc { color: ${xp}; }

.oc-sdk-tabs { border-radius: ${pn}; }
.oc-sdk-tabs[data-track="true"] { background: ${bp(j,4)}; box-shadow: none; }
.oc-sdk-tab { border-radius: ${Mb}; color: ${xp}; transition: color 150ms ease-out; }
.oc-sdk-tab:hover { color: ${j}; }
.oc-sdk-tab[aria-selected="true"] { color: ${s1}; background: ${u1}; border-color: transparent; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${j}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); }
.oc-sdk-tabs-indicator { border-radius: ${Mb}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); transition: transform 160ms ease-out, width 160ms ease-out; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tabs-indicator:not([hidden]) ~ .oc-sdk-tab[aria-selected="true"] { background: transparent; ${cc} }
.oc-sdk-tab-count { color: ${xp}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${bp(j,6)}; color: ${xp}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${bp("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: ${Mb}; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${Lf}; }
.oc-sdk-row[aria-selected="true"] { background: ${u1}; color: ${s1}; }
.oc-sdk-list { border-radius: ${Mb}; }
.oc-sdk-list:focus-visible:not(:has(> [data-active="true"])), .oc-sdk-list:focus-visible > .oc-sdk-row[data-active="true"] { ${Jf} }
.oc-sdk-row-lead { font-family: ${M1}; color: ${xp}; }
.oc-sdk-row-sub { color: ${xp}; }
.oc-sdk-row-meta { color: ${xp}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${xp}; }

.oc-sdk-empty-body { color: ${xp}; }

.oc-sdk-spinner { color: ${xp}; }
.oc-sdk-spinner-ring { border-color: ${bp("currentColor",24)}; border-top-color: currentColor; border-radius: 9999px; }

.oc-sdk-banner { border-color: transparent; border-radius: ${pn}; background: ${bp("var(--oc-sdk-tone)",8)}; }
.oc-sdk-banner-icon { color: var(--oc-sdk-tone); }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-icon ~ .oc-sdk-banner-text > .oc-sdk-banner-title { color: ${j}; }
.oc-sdk-banner-body { color: ${xp}; }

.oc-sdk-separator { color: ${xp}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${bp(A0,40)}; }

.oc-sdk-progress-label { color: ${xp}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${bp(j,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${U0}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${Gp("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${Gp("success-text","inherit")}; }

.oc-sdk-text a { color: ${Kf}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: ${Mb}; border: 1px solid ${bp(A0,60)}; }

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
`,Zp=`
${Dx}
${Ji}
${Zf}`;var Qf=`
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
`;var Yf=`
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

/* ------------------------------------------------------------ flow view (流程图) */
.bp-float-top .bp-btn.bp-flow-toggle[aria-pressed="true"] {
  background: var(--chip, #f5f5f5);
  border-color: #dadada;
  font-weight: 700;
}
/* Flow view cards can be dragged (in-memory offsets only, never saved as position). */

/* Route switcher bar (bottom-left, mirroring the zoom controls' paper style). */
.bp-flow-bar {
  position: absolute;
  left: 12px;
  bottom: 12px;
  z-index: 12;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px;
  max-width: calc(100% - 220px);
  padding: 3px;
  border-radius: 2px;
  border: 1px solid #dadada;
  background: #fff;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.07);
  color: var(--ink, #171717);
  font: 500 12px/1 var(--font-ui);
}
.bp-flow-bar-title {
  padding: 0 6px;
  color: var(--ink-2, #626262);
  font-size: 11.5px;
  white-space: nowrap;
}
.bp-flow-type {
  appearance: none;
  -webkit-appearance: none;
  height: 24px;
  padding: 0 9px;
  border: 1px solid transparent;
  border-radius: 2px;
  background: transparent;
  color: var(--ink, #171717);
  font: 500 12px/1 var(--font-ui);
  cursor: pointer;
  white-space: nowrap;
}
.bp-flow-type:hover { background: var(--chip, #f5f5f5); border-color: #dadada; }
.bp-flow-type:focus-visible { outline: 1px solid var(--ink, #171717); outline-offset: 1px; }
.bp-flow-type.is-active { background: #171717; border-color: #171717; color: #fff; }
.bp-flow-bar-hint {
  padding: 0 6px;
  color: var(--muted, #8a8a8a);
  font-size: 11px;
  white-space: nowrap;
}

/* Native BFNOMAD control plane status line (second row of the top toolbar). */
.bp-flow-state {
  flex: 1 0 auto;
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  max-width: 100%;
  padding: 4px 8px;
  border: 1px solid #dadada;
  border-radius: 2px;
  background: #fff;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.07);
  color: var(--ink, #171717);
  font: 500 12px/1.2 var(--font-ui);
}
.bp-flow-state-line { white-space: nowrap; }
.bp-flow-state-msg {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--ink-2, #626262);
}

/* Virtual flow elements (column titles, end card, cross-row labels): read-only. */
.bp-flow-virtual {
  position: absolute;
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;
  font-family: var(--font-ui, var(--bp-sans));
}
.bp-flow-end {
  display: grid;
  place-items: center;
  border: 1px dashed var(--line-strong, #cfcfcf);
  border-radius: 2px;
  background: color-mix(in srgb, #fff 62%, transparent);
  color: var(--ink-2, #626262);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
}
.bp-flow-label {
  font-size: 11px;
  font-weight: 600;
  line-height: 16px;
  color: var(--ink-2, #626262);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bp-flow-label.is-skipped { color: var(--muted, #8a8a8a); opacity: 0.75; }
.bp-flow-label-cross-title { color: var(--muted, #8a8a8a); font-weight: 500; letter-spacing: 0.06em; }
.bp-flow-label-cross-label { color: var(--muted, #8a8a8a); font-weight: 500; font-size: 10.5px; }

/* Phases skipped by the current route: grayed, dashed card + corner badge.
   The badge sits under the card's left edge (clear of the centered + button). */
.bp-node.bp-flow-skipped { opacity: 0.48; }
.bp-node.bp-flow-skipped:hover { opacity: 0.72; }
.bp-node.bp-flow-skipped .nbrick { border-style: dashed; }
.bp-node.bp-flow-skipped::after {
  content: '本路线跳过';
  position: absolute;
  left: 0;
  bottom: -17px;
  padding: 1px 5px;
  border: 1px dashed color-mix(in srgb, var(--muted, #8a8a8a) 60%, transparent);
  border-radius: 2px;
  background: #fff;
  color: var(--muted, #8a8a8a);
  font: 500 9.5px/1.35 var(--font-ui, var(--bp-sans));
  white-space: nowrap;
  pointer-events: none;
}

/* Skipped-route edges: light dashed line. */
.bp-edge.bp-flow-edge-skipped {
  stroke-dasharray: 4 4;
  stroke: color-mix(in srgb, var(--bp-line, #a6a6a6) 65%, transparent);
  opacity: 0.6;
}

/* --------------------------------------------- flow config modal (配置流程图) */
.bp-modal.bp-flow-config-modal {
  width: min(760px, 100%);
  max-width: 100%;
}
.bp-flow-config-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-height: 64vh;
  overflow-y: auto;
  padding-right: 4px;
  min-width: 0;
}
.bp-flow-config-loading { color: var(--bp-muted); font-size: 12.5px; padding: 18px 0; text-align: center; }
.bp-flow-config-note {
  font-size: 12px;
  line-height: 1.5;
  padding: 7px 9px;
  border: 1px dashed var(--line-strong, #cfcfcf);
  border-radius: 2px;
  background: var(--bp-elevated, #fafafa);
  color: var(--ink-2, #626262);
}
.bp-flow-config-section { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.bp-flow-config-section-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.bp-flow-config-section-title { font-size: 12.5px; font-weight: 700; color: var(--ink, #171717); }
.bp-flow-config-subhead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  color: var(--ink-2, #626262);
}
.bp-flow-config-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; }
.bp-flow-config-field {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 11.5px;
  color: var(--ink-2, #626262);
  min-width: 0;
}
.bp-flow-config-field .bp-input {
  width: 100%;
  min-width: 0;
  height: 28px;
  padding: 0 7px;
  font-size: 12px;
}
.bp-flow-config-select { overflow: hidden; text-overflow: ellipsis; }
.bp-flow-config-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 9px 10px;
  border: 1px solid var(--hairline, #e6e6e6);
  border-radius: 2px;
  background: var(--bp-panel, #fff);
  min-width: 0;
}
.bp-flow-config-item-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.bp-flow-config-item-order { font-size: 11.5px; font-weight: 700; color: var(--ink-2, #626262); }
.bp-flow-config-item-ops { display: inline-flex; align-items: center; gap: 2px; flex: 0 0 auto; }
.bp-flow-config-mini {
  appearance: none;
  -webkit-appearance: none;
  height: 22px;
  min-width: 22px;
  padding: 0 6px;
  border: 1px solid var(--line-strong, #cfcfcf);
  border-radius: 2px;
  background: #fff;
  color: var(--ink, #171717);
  font: 500 11px/1 var(--font-ui);
  cursor: pointer;
  white-space: nowrap;
}
.bp-flow-config-mini:hover { background: var(--chip, #f5f5f5); border-color: var(--ink, #171717); }
.bp-flow-config-mini:focus-visible { outline: 1px solid var(--ink, #171717); outline-offset: 1px; }
.bp-flow-config-mini.is-danger:hover { color: var(--bp-danger, #d64535); border-color: var(--bp-danger, #d64535); }
.bp-flow-config-extras { display: flex; flex-direction: column; gap: 6px; padding-top: 2px; }
.bp-flow-config-extra-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr) auto;
  align-items: end;
  gap: 8px;
}
.bp-flow-config-extra-row.bp-flow-config-review-row {
  grid-template-columns: minmax(0, 1fr) minmax(0, 0.9fr) minmax(0, 1.3fr) auto;
}
.bp-flow-config-checks { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; min-width: 0; }
.bp-flow-config-checks-title { font-size: 11.5px; font-weight: 600; color: var(--ink-2, #626262); flex: 0 0 auto; }
.bp-flow-config-check {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--ink, #171717);
  white-space: nowrap;
  cursor: pointer;
}
.bp-flow-config-empty { font-size: 12px; color: var(--bp-muted); }
@media (max-width: 560px) {
  .bp-flow-config-extra-row,
  .bp-flow-config-extra-row.bp-flow-config-review-row { grid-template-columns: minmax(0, 1fr); }
  .bp-modal.bp-flow-config-modal { width: 100%; }
}
${Qf}
`;var Fi=1500,di=800,Ff=20000,li=["可以，继续","先别做","收到"],Pp=200,$p=88,Rx=280,H0=160,Tp=32,mi=760,D0=0.4,Gk=1.8,df=0.1,$k="bp-view",lf=4,Wp="orchestrator",ti=24,Do="C:\\Users\\hspcadmin",mf={running:"运行中",waiting:"待批准",idle:"空闲",error:"失败",unknown:"未知"},ia="节点正在等待批准或表单答复；再次运行会再发一次任务",Fa='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M5 3.5 12 8 5 12.5Z" fill="currentColor"/></svg>',da='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="4" y="4" width="8" height="8" fill="currentColor"/></svg>';var Ta='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>',ji='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 8h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>',J0='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 4.5h10M6.5 4.5V2.8h3v1.7M4.5 4.5l.6 8.7h5.8l.6-8.7M7 7v4M9 7v4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square"/></svg>',qi='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2.5 5.5h10M10 3l2.5 2.5L10 8M13.5 10.5h-10M6 8l-2.5 2.5L6 13" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square" stroke-linejoin="miter"/></svg>',Bi='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 14V2.5M4 3h8l-2 3 2 3H4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" stroke-linejoin="miter"/></svg>',vi='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 14V2.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"/><path d="M4 3h8l-2 3 2 3H4Z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="miter"/></svg>',ei='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 4h4l1.3 1.5H14v7.5H2Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/><path d="M2 6.2h12" fill="none" stroke="currentColor" stroke-width="1.1"/></svg>',Nk='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M1.5 6.5h4v3h-4zM10.5 2.5h4v3h-4zM10.5 10.5h4v3h-4zM5.5 8H8V4h2.5M8 8v4h2.5" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',pT='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M6 1.5h4v3H6zM1.5 11.5h4v3h-4zM10.5 11.5h4v3h-4zM8 4.5V8H3.5v3.5M8 8h4.5v3.5" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',Ck='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M1.5 4.5h3v3h-3zM11.5 1.5h3v3h-3zM11.5 8.5h3v3h-3zM4.5 6h2.5V3h4.5M7 6v4h4.5" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',oT='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 9.5 4 3h8l2 6.5V13H2Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/><path d="M2 9.5h3.5l.8 1.7h3.4l.8-1.7H14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/></svg>',bT='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 2.5h9v11h-9Z" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M5.5 5.5h5M5.5 8h5M5.5 10.5h3" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',rT='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 2.5h6l2.5 2.5v8.5H4Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/><path d="M10 2.5V5h2.5M6 8h4M6 10.5h4" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>',cT='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M8 1.8v1.6M8 12.6v1.6M1.8 8h1.6M12.6 8h1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M12.4 3.6l-1.1 1.1M4.7 11.3l-1.1 1.1" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square"/></svg>',Oa='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 13l.5-2.7L10.8 3l2.2 2.2-7.3 7.3L3 13ZM9.8 4l2.2 2.2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/></svg>',nT='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 2.2l1.8 3.7 4.1.6-3 2.9.7 4.1L8 11.6l-3.6 1.9.7-4.1-3-2.9 4.1-.6Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="miter"/></svg>',xT='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 2.2l1.8 3.7 4.1.6-3 2.9.7 4.1L8 11.6l-3.6 1.9.7-4.1-3-2.9 4.1-.6Z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="miter"/></svg>',aT='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 13V3M4 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" stroke-linejoin="miter"/></svg>',Nr='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>',tf=3,W1=54,jf=8,qf=8,_T=0.035,fT=0.2,kT=650,hT=document.querySelector("#root"),Rc=N1(),y0=!1,uo=null,$=null,F=null,Y="",oo=null,V1=null,L1=!1,la="",Vn=!0,hc=!1,bo="",iT=5,uk="bp-sidebar-open",sk="blueprint.canvas.direction";function TT(){try{return localStorage.getItem(sk)==="横"?"横":"竖"}catch{return"竖"}}function OT(p){try{localStorage.setItem(sk,p==="横"?"横":"竖")}catch{}}var Wr=TT(),to=null,Qb="",Z0=!1,qo=!1,Eb="",K1="",_n=null,Gn="",on="",Qr=new Map,Bf=36,Mk="bp-rail-dismissed",Q0=new Set,Sa="",ga="",Qo=null,ma=null,Wb=!1,$n=null,br=!1,Aa=null,vb=null,H1=!1,pb="",Y0="",F0=null,C=new Set,d0=null,l0=null,vf=0,ta=15000,Vo=null,Ea=0,so=null,nb=null,ja=0,Gc=[],fo=!1,zo=0,Io=0,rp=1,Ua=new Map,Lp=new Map,Ep=null,Oo=null,sr=!1,xb=[],Gx=null,m0="",t0=new Map,Xk=0,Hb=[],wa="",ef=0,zk=0,Mo=[],Ra="",$0=new Map,D1=!1,j0="",Ik=null,hr=[],q0="",J1=!1,mb=new Map,Np=null,Vb=!1,y1=!1,Ub=null,pk="",q=null,ab=!1,Z1=!1,Lo=null,ok="",$x=1500,Pk=15000,Yb=null,N0=$x,Fb=null,C0=$x,Nx=!1,ar="",Ln=null,Mp=null,bn=null,Go=!1,rr=null,Vr=null,Yr=null,B0="",Q1=!1,u0=null,mp=null,Ip=null,rn=null,bk=0,ic,fn,s0,Ga,zb,$c,Nn,Cn,ro,lo,cb,Eo,Lr,M0,Cr,Tc,Lb,kc,X0,Db,$a,v0,un,hb,Na,Yo,Ib,ib,Mr,Ca,Po,Yp,Nc,_b,Jb,ua,cr=!1,ST=null,Tb,Fo,eb,_r,yb,Kr,Ob,sa,Ma,fr,jo,Lc,Sb,Xa,Pb,vo,gb,za,e0="",Ia="",Hr=null,nr=!1,Cx=null,z0=0,Xo,I0,px,Cc,Pa,ox,kn,Wa,sn,Mn,bx,Xp,no,rx,co,Y1,cx,F1,zp,mo,Kn="",uc,nx,xx,Fr,Va,hn,wo,pr,db,ax,_x,Xr,Dr,Bo,zr,La,sc,fx,dp,Ka,wb,Rb,fb,dr,Uo,$o,Xn,Ko,Vp,eo,vp,Jp,d1,Tn,zn,On,P0,Sn,kx,hx,xo,In,Ir,Ro,Kb,Dp,Gb,sp,Sp,Fp,Jr,Ha,Hn,Ab,Oc,Mc,ix,gn,yr,ep,Pr,An,Xc,l1,Tx,Sc,Zr,tp,gc,zc,En,Da,Ic,Pc,Un,ao,No,Hp,Co,Wo,Ox,Dn,Ac,Wc,Bp,Xb,wn,_o,lp,qp,or,Jn,Ec;function f(p,o){let b=document.createElement("div");if(p)b.className=p;if(o!==void 0)b.textContent=o;return b}function N(p,o){let b=document.createElement("span");if(p)b.className=p;if(o!==void 0)b.textContent=o;return b}function P(p,o){let b=document.createElement("button");return b.type="button",b.className=o,b.textContent=p,b}function So(p,o,b){let r=P("",b);r.innerHTML=`<span class="bp-ic" aria-hidden="true">${p}</span><span class="bp-btn-label"></span>`;let c=r.querySelector(".bp-btn-label");if(c)c.textContent=o;return r}function ux(p,o){let b=p.querySelector(".bp-btn-label");if(b)b.textContent=o;else p.textContent=o}function gT(p,o){let b=p.querySelector(".bp-ic");if(b)b.innerHTML=o}function Wk(){if(!ro)return;let p=Wr==="横";ux(ro,p?"横排":"竖排"),gT(ro,p?Nk:pT),ro.title=p?"现在从左往右排，点一下改成从上往下":"现在从上往下排，点一下改成从左往右",ro.setAttribute("aria-label",p?"改成从上往下排":"改成从左往右排"),ro.setAttribute("aria-pressed",p?"true":"false")}function AT(){if(Wr=Wr==="横"?"竖":"横",OT(Wr),Wk(),pb="",$)Cp($);else qr($b());lr()}function ip(p,o){let b=document.createElement("label");b.className="bp-field";let r=document.createElement("span");return r.textContent=p,b.append(r,o),b}function ET(){j2(),Rc.onDirectory((p)=>{uo=p}),Rc.onReady((p)=>{C1(p,document.documentElement);let o=p.surface==="page";if(document.documentElement.classList.toggle("bp-surface-panel",!o),p.directory!==void 0)uo=p.directory;if(y0)return;if(y0=!0,UT(),eT(),dn(),Jc(),tb(),Hx(),!o)Rc.setHeight(mi).catch(()=>{return});ap(),window.setInterval(()=>{ap()},Fi),window.setInterval(()=>{L2()},di)})}async function J(p,o,b){let r=await Rc.serviceRequest({method:p,path:o,body:b===void 0?void 0:JSON.stringify(b)}),c=null;if(r.body)try{c=JSON.parse(r.body)}catch{c=null}return{status:r.status,json:c}}function t(p){if(p&&typeof p==="object"){let o=p,b=typeof o.code==="string"?o.code:"",r=typeof o.message==="string"?o.message:"";if(b&&r)return`${b}（${r}）`;if(b)return b;if(r)return r}return String(p)}function l(p,o){if(p&&typeof p.error==="string"&&p.error)return p.detail?`${p.error}：${p.detail}`:p.error;return`HTTP ${o}`}function UT(){let p=document.createElement("style");p.textContent=Yf,document.head.append(p),ic=f("bp-root");let o=f("bp-top bp-float-top");kc=P("","bp-logo"),kc.innerHTML='<span class="bp-logo-b">B</span>',kc.title="展开 / 收起项目侧栏",kc.setAttribute("aria-label","展开或收起项目侧栏"),X0=So(ei,"项目列表","bp-float-btn bp-project-toggle"),X0.title="展开 / 收起项目侧栏";let b=f("bp-actions");$c=So(Ta,"新建独立节点","bp-btn bp-btn-primary bp-tool"),$c.title="新建独立节点",wn=So(rT,"项目 brief","bp-btn bp-tool"),wn.title="编辑项目的目标、成果和规则（写入 .blueprint/项目记忆.md，节点开场会自动带上）",wn.setAttribute("aria-label","项目 brief"),Nn=So(Fa,"全部启动","bp-btn bp-tool"),Nn.title="启动当前可见的全部节点",Cn=So(da,"全部停止","bp-btn bp-tool"),Cn.title="停止当前可见的全部节点",ro=So(Nk,"横排","bp-btn bp-tool"),Wk(),ro.addEventListener("click",AT),lo=So(Ck,"流程图","bp-btn bp-tool bp-flow-toggle"),lo.title="流程图视图：按任务类型与阶段路线查看项目节点（项目有 .blueprint-flow/config.json 流程定义时可用）",lo.hidden=!0,lo.setAttribute("aria-pressed","false"),lo.addEventListener("click",yT),Lr=So(J0,"回收站 (0)","bp-btn bp-tool"),Lr.title="打开回收站",Zr=So(bT,"方案 (0)","bp-btn bp-tool"),Zr.title="打开待确认方案（提案节点提出的新建 / 修改 / 删除）",yr=So(oT,"收件箱 (0)","bp-btn bp-tool"),yr.title="打开收件箱（待处理的权限/表单与节点收件）",Un=So(cT,"设置","bp-btn bp-tool"),Un.title="默认节点类型、默认模型与 prompt 模板",Un.setAttribute("aria-label","设置"),fn=N("bp-live"),fn.dataset.live="false",s0=N("bp-dot"),s0.dataset.status="idle",Ga=N("bp-live-count","0"),fn.append(s0,N("bp-live-label","LIVE"),Ga),b.append($c,Nn,Cn,lo,ro,Zr,Lr,yr,wn,Un,fn),Eo=f("bp-flow-state"),Eo.hidden=!0,o.append(kc,X0,b,Eo),zb=f("bp-banner"),zb.hidden=!0;let r=f("bp-body");try{if(localStorage.getItem(uk)==="0")Vn=!1}catch{}ic.classList.toggle("bp-sidebar-collapsed",!Vn),M0=f("bp-sidebar");let c=f("bp-sidebar-head");c.append(N("bp-sidebar-title","项目"));let n=Up("bp-icon-btn bp-sidebar-close",Nr,"收起项目侧栏","收起项目侧栏");n.addEventListener("click",()=>Sx(!1)),c.append(n);let x=f("bp-sidebar-section"),a=f("bp-sidebar-section-head");a.append(f("bp-sidebar-section-title","最近"));let k=P("打开已有项目…","bp-sidebar-open-btn");k.title="打开已有项目：输入包含 系统文档\\信息.db 的项目文件夹路径（支持 DSH / 原版 Blueprint 项目）",k.setAttribute("aria-label","打开已有项目"),k.addEventListener("click",uT),a.append(k),x.append(a),Cr=f("bp-sidebar-list"),Lb=P("","bp-sidebar-more"),Lb.hidden=!0,x.append(Cr,Lb);let _=f("bp-sidebar-section bp-sidebar-templates-section");_.append(f("bp-sidebar-section-title","模板")),Tc=f("bp-sidebar-list"),_.append(Tc),M0.append(c,x,_),Xo=document.createElement("aside"),Xo.className="bp-detail",Xo.hidden=!0;let h=f("bp-detail-head"),i=f("bp-detail-titlerow");px=N("bp-detail-num","N?"),Cc=document.createElement("h2"),Cc.className="bp-detail-title",xx=Up("bp-icon-btn bp-detail-edit-btn",Oa,"编辑节点名称与任务描述","编辑节点"),Va=Up("bp-icon-btn bp-detail-close",Nr,"关闭详情","关闭详情"),i.append(px,Cc,xx,Va);let O=f("bp-detail-statusrow");I0=N("bp-dot"),I0.dataset.status="idle",Pa=f("bp-detail-status"),Da=f("bp-detail-meta"),O.append(I0,Pa,Da),Ic=f("bp-detail-desc"),Ic.hidden=!0,Pc=f("bp-detail-lastnote"),Pc.hidden=!0,ox=f("bp-detail-project"),kn=f("bp-detail-error"),kn.hidden=!0,Wa=f("bp-detail-error-text"),sn=P("重试","bp-btn bp-btn-primary bp-sm"),sn.title="清除失败状态并重新发送节点任务",kn.append(Wa,sn),Mn=f("bp-detail-prompt");let g=f("bp-detail-model");bx=f("bp-detail-model-text","当前模型：默认模型");let E=f("bp-detail-model-row");Xp=document.createElement("select"),Xp.className="bp-input bp-model-select",Xp.setAttribute("aria-label","切换节点模型"),no=document.createElement("select"),no.className="bp-input bp-variant-select",no.setAttribute("aria-label","切换思考强度"),E.append(Xp,no),g.append(bx,E);let w=f("bp-detail-model bp-detail-agent");rx=f("bp-detail-model-text",`当前类型：${Wp}`);let U=f("bp-detail-model-row");co=document.createElement("select"),co.className="bp-input bp-model-select",co.setAttribute("aria-label","切换节点类型（OpenCode agent）"),U.append(co),w.append(rx,U),Y1=f("bp-detail-model bp-detail-parent"),cx=f("bp-detail-model-text","接在谁后面：无（独立节点）"),F1=f("bp-detail-model-row"),zp=document.createElement("select"),zp.className="bp-input bp-model-select",zp.setAttribute("aria-label","父节点（接在谁后面）"),F1.append(zp),mo=f("bp-detail-edit-error"),mo.hidden=!0,Y1.append(cx,F1,mo),zp.addEventListener("change",()=>{G2()});let G=f("bp-detail-actions");uc=P("运行","bp-btn bp-btn-primary bp-sm"),nx=P("停止","bp-btn bp-sm"),Fr=P("删除节点","bp-btn bp-btn-danger bp-sm"),G.append(uc,nx,Fr),hn=f("bp-detail-edit"),hn.hidden=!0,wo=document.createElement("input"),wo.type="text",wo.className="bp-input",wo.maxLength=120,wo.autocomplete="off",wo.setAttribute("aria-label","节点名称"),pr=document.createElement("textarea"),pr.className="bp-textarea",pr.rows=3,pr.setAttribute("aria-label","任务描述"),db=f("bp-detail-edit-error"),db.hidden=!0;let R=f("bp-detail-actions");ax=P("保存","bp-btn bp-btn-primary bp-sm"),_x=P("取消","bp-btn bp-sm"),R.append(ax,_x),hn.append(ip("名称",wo),ip("任务描述",pr),db,R),Xr=f("bp-delete-confirm"),Xr.hidden=!0;let I=document.createElement("label");I.className="bp-check",Dr=document.createElement("input"),Dr.type="checkbox",I.append(Dr,N("","同时删除 OpenCode 会话")),Xr.append(I,f("bp-delete-confirm-hint","节点会进入回收站，可在回收站恢复。"));let z=document.createElement("details");z.className="bp-detail-info";let m=document.createElement("summary");m.textContent="节点信息（任务描述 / 模型 / 类型 / 父节点）",z.append(m,Mn,g,w,Y1),h.append(i,O,Ic,Pc,ox,G,kn,hn,Xr,z),zr=f("bp-detail-receipts bp-receipts-section"),zr.hidden=!0,La=f("bp-inbox-section-title","待它回话 / 待处理"),sc=f("bp-detail-receipts-error"),sc.hidden=!0,fx=f("bp-receipts-list"),zr.append(La,sc,fx),Bo=f("bp-pending"),Bo.hidden=!0,Uo=f("bp-messages"),dp=f("bp-liveout"),dp.hidden=!0;let pp=f("bp-liveout-head");Ka=N("bp-liveout-title","实时输出"),pp.append(Ka),wb=f("bp-liveout-tools"),wb.hidden=!0,fb=document.createElement("details"),fb.className="bp-liveout-reason",fb.hidden=!0;let up=document.createElement("summary");up.textContent="思考过程",dr=f("bp-liveout-reason-body"),fb.append(up,dr),Rb=f("bp-liveout-text"),dp.append(pp,wb,fb,Rb);let Op=f("bp-composer");$o=document.createElement("textarea"),$o.className="bp-textarea",$o.rows=2,$o.placeholder="给这个节点发消息…（Ctrl+Enter 发送）",$o.setAttribute("aria-label","发送给节点的消息"),Xn=So(aT,"发送","bp-btn bp-btn-primary bp-send"),Xn.title="发送（Ctrl+Enter）",Op.append($o,Xn),Xo.append(h,zr,Bo,Uo,dp,Op),Ko=f("bp-canvas-wrap"),Vp=f("bp-canvas"),eo=f("bp-canvas-inner"),vp=document.createElementNS("http://www.w3.org/2000/svg","svg"),vp.setAttribute("class","bp-edges"),vp.style.display="none",Jp=f("bp-nodes"),eo.append(vp,Jp),Vp.append(eo),Db=f("bp-rail"),Db.hidden=!0;let np=f("bp-rail-head");$a=N("bp-rail-title","待你 0"),v0=N("bp-rail-title bp-rail-confirm","待确认 0"),np.append($a,v0),un=f("bp-rail-list"),Db.append(np,un),d1=f("bp-zoom"),On=P("+","bp-zoom-btn"),On.title="放大",On.setAttribute("aria-label","放大画布"),zn=N("bp-zoom-label","100%"),zn.title="双击适应画布",Tn=P("−","bp-zoom-btn"),Tn.title="缩小",Tn.setAttribute("aria-label","缩小画布"),P0=P("适应","bp-zoom-btn bp-zoom-fit"),P0.title="缩放到能看全所有节点（已能看全时重置 100%）",d1.append(On,zn,Tn,P0),cb=f("bp-flow-bar"),cb.hidden=!0,Sn=f("bp-empty"),Sn.hidden=!0;let wp=f("bp-empty-card"),Q=P("新建独立节点","bp-btn bp-btn-primary");kx=f("bp-empty-title","画布还是空的"),hx=f("bp-empty-sub","新建一个节点，把一句话交给一个 agent，让它开始工作。"),wp.append(kx,hx,Q),Sn.append(wp),Ko.append(Vp,o,Db,cb,d1,Sn),r.append(M0,Xo,Ko),xo=f("bp-modal-backdrop"),xo.hidden=!0;let B=f("bp-modal");B.setAttribute("role","dialog"),B.setAttribute("aria-modal","true"),In=f("bp-modal-title","新建节点"),In.id="bp-modal-title",Ir=f("bp-modal-parent-hint"),Ir.hidden=!0,Ro=document.createElement("input"),Ro.type="text",Ro.className="bp-input",Ro.placeholder="例如：调研登录流程",Ro.maxLength=120,Ro.autocomplete="off",Kb=document.createElement("textarea"),Kb.className="bp-textarea",Kb.rows=4,Kb.placeholder="节点启动时会把这个任务描述发给 agent…",Dp=document.createElement("select"),Dp.className="bp-input",Dp.setAttribute("aria-label","项目目录"),Dp.title="节点所属的项目目录（OpenCode 会话将在此目录打开）",Xb=document.createElement("textarea"),Xb.className="bp-textarea bp-new-brief",Xb.rows=2,Xb.maxLength=Ff,Xb.placeholder="可选：项目的目标、要交付的成果和规则。仅当所选目录还没有项目记忆时写入，已有内容不会被覆盖。",Xb.setAttribute("aria-label","项目目标 / 规则（brief，可选）"),Gb=document.createElement("select"),Gb.className="bp-input",Bp=document.createElement("select"),Bp.className="bp-input",Bp.setAttribute("aria-label","prompt 模板"),sp=document.createElement("select"),sp.className="bp-input",sp.setAttribute("aria-label","节点类型（OpenCode agent）"),Sp=document.createElement("select"),Sp.className="bp-input",Sp.setAttribute("aria-label","模型"),Fp=document.createElement("select"),Fp.className="bp-input",Fp.setAttribute("aria-label","思考强度"),Fp.disabled=!0,Jr=f("bp-modal-error"),Jr.hidden=!0;let X=f("bp-modal-actions");Ha=P("取消","bp-btn"),Hn=P("创建","bp-btn bp-btn-primary"),X.append(Ha,Hn),B.append(In,Ir,ip("名称",Ro),ip("模板",Bp),ip("任务描述",Kb),ip("项目目录",Dp),ip("项目目标 / 规则（brief，可选）",Xb),ip("父节点",Gb),ip("节点类型",sp),ip("模型",Sp),ip("思考强度",Fp),Jr,X),xo.append(B),Ab=f("bp-modal-backdrop"),Ab.hidden=!0;let u=f("bp-modal bp-trash-modal");u.setAttribute("role","dialog"),u.setAttribute("aria-modal","true");let gp=f("bp-trash-head");gp.append(f("bp-modal-title","回收站")),gn=P("×","bp-icon-btn"),gn.title="关闭回收站",gn.setAttribute("aria-label","关闭回收站"),gp.append(gn),Oc=f("bp-trash-list");let yp=f("bp-trash-foot"),Ap=f("bp-trash-foot-row"),Jo=document.createElement("label");Jo.className="bp-check",Mc=document.createElement("input"),Mc.type="checkbox",Jo.append(Mc,N("","同时删除 OpenCode 会话")),ix=P("清空回收站","bp-btn bp-btn-danger bp-sm"),Ap.append(Jo,ix),yp.append(Ap,f("bp-delete-confirm-hint","「彻底删除」和「清空回收站」会遵循这个勾选项；「恢复」不受影响。")),u.append(gp,Oc,yp),Ab.append(u),ep=f("bp-modal-backdrop"),ep.hidden=!0;let s=f("bp-modal bp-inbox-modal");s.setAttribute("role","dialog"),s.setAttribute("aria-modal","true");let y=f("bp-inbox-head");y.append(f("bp-modal-title","收件箱")),An=P("×","bp-icon-btn"),An.title="关闭收件箱",An.setAttribute("aria-label","关闭收件箱"),y.append(An),Xc=f("bp-modal-error"),Xc.hidden=!0,Pr=f("bp-inbox-list"),l1=f("bp-receipts-section"),Tx=f("bp-inbox-section-title","节点收件（0）"),Sc=f("bp-receipts-list"),l1.append(Tx,Sc),s.append(y,Xc,Pr,l1),ep.append(s),tp=f("bp-modal-backdrop"),tp.hidden=!0;let v=f("bp-modal bp-proposals-modal");v.setAttribute("role","dialog"),v.setAttribute("aria-modal","true");let d=f("bp-inbox-head");d.append(f("bp-modal-title","待确认方案")),En=P("×","bp-icon-btn"),En.title="关闭待确认方案",En.setAttribute("aria-label","关闭待确认方案"),d.append(En),zc=f("bp-modal-error"),zc.hidden=!0,gc=f("bp-proposals-list"),v.append(d,zc,gc),tp.append(v),ao=f("bp-modal-backdrop"),ao.hidden=!0;let _p=f("bp-modal bp-settings-modal");_p.setAttribute("role","dialog"),_p.setAttribute("aria-modal","true");let W=f("bp-trash-head");W.append(f("bp-modal-title","设置")),Ac=P("×","bp-icon-btn"),Ac.title="关闭设置",Ac.setAttribute("aria-label","关闭设置"),W.append(Ac),No=document.createElement("select"),No.className="bp-input",No.setAttribute("aria-label","默认节点类型（OpenCode agent）"),Hp=document.createElement("select"),Hp.className="bp-input bp-model-select",Hp.setAttribute("aria-label","默认模型"),Co=document.createElement("select"),Co.className="bp-input bp-variant-select",Co.setAttribute("aria-label","默认思考强度"),Co.disabled=!0;let e=f("bp-detail-model-row");e.append(Hp,Co);let op=f("bp-settings-templates"),yo=f("bp-trash-head");yo.append(f("bp-modal-title bp-settings-subtitle","Prompt 模板")),Ox=P("+ 添加模板","bp-btn bp-sm"),yo.append(Ox),Wo=f("bp-settings-template-list"),op.append(yo,f("bp-delete-confirm-hint","新建节点时可选用模板，把内容填入「任务描述」后再修改。名称最多 80 字，最多 20 条。"),Wo),Wc=f("bp-modal-error"),Wc.hidden=!0;let ob=f("bp-modal-actions");Dn=P("保存","bp-btn bp-btn-primary"),ob.append(Dn),_p.append(W,ip("默认节点类型",No),ip("默认模型",e),op,Wc,ob),ao.append(_p),_o=f("bp-modal-backdrop"),_o.hidden=!0;let ub=f("bp-modal bp-brief-modal");ub.setAttribute("role","dialog"),ub.setAttribute("aria-modal","true");let io=f("bp-trash-head");io.append(f("bp-modal-title","项目 brief（项目记忆）")),Ec=P("×","bp-icon-btn"),Ec.title="关闭项目 brief",Ec.setAttribute("aria-label","关闭项目 brief"),io.append(Ec),lp=document.createElement("select"),lp.className="bp-input",lp.setAttribute("aria-label","选择项目"),qp=document.createElement("textarea"),qp.className="bp-textarea bp-brief-textarea",qp.rows=10,qp.maxLength=Ff,qp.placeholder=`写这个项目的目标、要交付的成果、必须遵守的规则…
每个节点第一次启动的【开场】会自动带上这份内容。`,qp.setAttribute("aria-label","项目 brief 内容"),or=f("bp-brief-status"),or.hidden=!0;let To=f("bp-modal-actions");Jn=P("保存","bp-btn bp-btn-primary"),To.append(Jn),ub.append(io,ip("项目",lp),f("bp-delete-confirm-hint","每个节点第一次启动的【开场】会自动带上这份目标、成果和规则；内容保存在所选目录的 .blueprint/项目记忆.md。"),ip("项目 brief 内容",qp),or,To),_o.append(ub),hb=f("bp-modal-backdrop"),hb.hidden=!0;let Sr=f("bp-modal bp-project-modal");Sr.setAttribute("role","dialog"),Sr.setAttribute("aria-modal","true");let gr=f("bp-trash-head");Na=f("bp-modal-title","编辑项目"),Ca=Up("bp-icon-btn",Nr,"关闭","关闭编辑项目"),gr.append(Na,Ca),Yo=document.createElement("input"),Yo.type="text",Yo.className="bp-input",Yo.maxLength=80,Yo.autocomplete="off",Yo.placeholder="显示名称（留空则用目录名）",Ib=document.createElement("textarea"),Ib.className="bp-textarea",Ib.rows=3,Ib.maxLength=200,Ib.placeholder="项目简介 / 备注（可选，最多 200 字）",ib=f("bp-modal-error"),ib.hidden=!0;let Ar=f("bp-modal-actions");Mr=P("保存","bp-btn bp-btn-primary"),Ar.append(Mr),Sr.append(gr,ip("显示名称",Yo),ip("描述",Ib),ib,Ar),hb.append(Sr),Po=f("bp-modal-backdrop"),Po.hidden=!0;let Er=f("bp-modal bp-project-modal");Er.setAttribute("role","dialog"),Er.setAttribute("aria-modal","true");let Br=f("bp-trash-head");Br.append(f("bp-modal-title","打开已有项目")),ua=Up("bp-icon-btn",Nr,"关闭","关闭打开项目"),Br.append(ua),Yp=document.createElement("input"),Yp.type="text",Yp.className="bp-input",Yp.maxLength=500,Yp.autocomplete="off",Yp.spellcheck=!1,Yp.placeholder="项目文件夹绝对路径（例如 D:\\…\\projects\\Blueprint Flow V2）",Yp.setAttribute("aria-label","项目文件夹路径"),_b=f("bp-open-project-candidates"),_b.hidden=!0,Nc=f("bp-modal-error"),Nc.hidden=!0;let Qc=f("bp-modal-actions");Jb=P("打开","bp-btn bp-btn-primary"),Qc.append(Jb),Er.append(Br,ip("项目文件夹路径",Yp),f("bp-delete-confirm-hint","选择包含 系统文档\\信息.db 的项目根目录（DSH / 原版 Blueprint 项目也可直接打开）。打开只登记项目，不会自动启动会话或改动已有节点数据。"),_b,Nc,Qc),Po.append(Er),Tb=f("bp-modal-backdrop"),Tb.hidden=!0;let jb=f("bp-modal bp-template-modal");jb.setAttribute("role","dialog"),jb.setAttribute("aria-modal","true");let Yc=f("bp-trash-head");Yc.append(f("bp-modal-title","新建模板")),Kr=Up("bp-icon-btn",Nr,"关闭","关闭新建模板"),Yc.append(Kr),Fo=document.createElement("input"),Fo.type="text",Fo.className="bp-input",Fo.maxLength=80,Fo.autocomplete="off",Fo.placeholder="模板名称",eb=document.createElement("textarea"),eb.className="bp-textarea",eb.rows=5,eb.placeholder="模板内容：新建节点选中后会原样填入「任务描述」，仍可修改",_r=f("bp-modal-error"),_r.hidden=!0;let Ur=f("bp-modal-actions");yb=P("保存","bp-btn bp-btn-primary"),Ur.append(yb),jb.append(Yc,ip("模板名称",Fo),ip("模板内容",eb),_r,Ur),Tb.append(jb),Ob=f("bp-modal-backdrop"),Ob.hidden=!0;let wr=f("bp-modal bp-confirm-modal");wr.setAttribute("role","dialog"),wr.setAttribute("aria-modal","true");let Fc=f("bp-trash-head");sa=f("bp-modal-title","确认"),Lc=Up("bp-icon-btn",Nr,"关闭","取消"),Fc.append(sa,Lc),Ma=f("bp-confirm-text"),fr=f("bp-modal-error"),fr.hidden=!0;let vr=f("bp-modal-actions");jo=P("确认","bp-btn bp-btn-danger"),vr.append(jo),wr.append(Fc,Ma,fr,vr),Ob.append(wr),Sb=f("bp-modal-backdrop"),Sb.hidden=!0;let qb=f("bp-modal bp-flow-config-modal");qb.setAttribute("role","dialog"),qb.setAttribute("aria-modal","true");let T=f("bp-trash-head");Xa=f("bp-modal-title","配置流程图"),za=Up("bp-icon-btn",Nr,"关闭","关闭流程图配置"),T.append(Xa,za),Pb=f("bp-flow-config-body"),vo=f("bp-modal-error"),vo.hidden=!0;let S=f("bp-modal-actions");gb=P("保存","bp-btn bp-btn-primary"),S.append(gb),qb.append(T,Pb,vo,S),Sb.append(qb),ic.append(zb,r,xo,Ab,ep,tp,ao,_o,hb,Po,Tb,Ob,Sb),hT.replaceChildren(ic),wT(Q),xr()}function wT(p){$c.addEventListener("click",()=>L0()),p.addEventListener("click",()=>L0()),kc.addEventListener("click",()=>Sx(!Vn)),X0.addEventListener("click",()=>Sx(!Vn)),Lb.addEventListener("click",()=>{hc=!hc,bo="",ho()}),Nn.addEventListener("click",()=>void Tk("start-all")),Cn.addEventListener("click",()=>void Tk("stop-all")),Ca.addEventListener("click",cn),Mr.addEventListener("click",()=>void m1()),hb.addEventListener("mousedown",(o)=>{if(o.target===hb&&!C.has("project-meta"))cn()}),Yo.addEventListener("keydown",(o)=>{if(o.key==="Enter")o.preventDefault(),m1();else if(o.key==="Escape")o.preventDefault(),cn()}),Ib.addEventListener("keydown",(o)=>{if(o.key==="Enter"&&(o.ctrlKey||o.metaKey))o.preventDefault(),m1();else if(o.key==="Escape")o.preventDefault(),cn()}),ua.addEventListener("click",()=>G0()),Jb.addEventListener("click",()=>void ck()),Po.addEventListener("mousedown",(o)=>{if(o.target===Po&&!cr)G0()}),Yp.addEventListener("keydown",(o)=>{if(o.key==="Enter")o.preventDefault(),ck();else if(o.key==="Escape")o.preventDefault(),G0()}),Kr.addEventListener("click",nn),Tb.addEventListener("mousedown",(o)=>{if(o.target===Tb&&!Wb)nn()}),yb.addEventListener("click",()=>void t1()),Fo.addEventListener("keydown",(o)=>{if(o.key==="Enter")o.preventDefault(),t1();else if(o.key==="Escape")o.preventDefault(),nn()}),eb.addEventListener("keydown",(o)=>{if(o.key==="Enter"&&(o.ctrlKey||o.metaKey))o.preventDefault(),t1();else if(o.key==="Escape")o.preventDefault(),nn()}),za.addEventListener("click",v1),gb.addEventListener("click",()=>void lT()),Sb.addEventListener("mousedown",(o)=>{if(o.target===Sb&&!nr)v1()}),Lc.addEventListener("click",j1),Ob.addEventListener("mousedown",(o)=>{if(o.target===Ob&&!br)j1()}),jo.addEventListener("click",()=>void IT()),Va.addEventListener("click",()=>yn()),uc.addEventListener("click",()=>{if(F)an(F,"run")}),sn.addEventListener("click",()=>{if(F)an(F,"run")}),nx.addEventListener("click",()=>{if(F)an(F,"stop")}),xx.addEventListener("click",y2),ax.addEventListener("click",()=>void ra()),_x.addEventListener("click",ba),wo.addEventListener("keydown",(o)=>{if(o.key==="Enter")o.preventDefault(),ra();else if(o.key==="Escape")o.preventDefault(),ba()}),pr.addEventListener("keydown",(o)=>{if(o.key==="Enter"&&(o.ctrlKey||o.metaKey))o.preventDefault(),ra();else if(o.key==="Escape")o.preventDefault(),ba()}),Fr.addEventListener("click",J2),Dr.addEventListener("change",()=>D2()),Lr.addEventListener("click",Q2),gn.addEventListener("click",ca),ix.addEventListener("click",()=>void l2()),Ab.addEventListener("mousedown",(o)=>{if(o.target===Ab)ca()}),yr.addEventListener("click",Qa),An.addEventListener("click",na),ep.addEventListener("mousedown",(o)=>{if(o.target===ep)na()}),Zr.addEventListener("click",Sk),En.addEventListener("click",aa),tp.addEventListener("mousedown",(o)=>{if(o.target===tp)aa()}),Xn.addEventListener("click",()=>void Ok()),$o.addEventListener("keydown",(o)=>{if(o.key==="Enter"&&(o.ctrlKey||o.metaKey))o.preventDefault(),Ok()}),Jp.addEventListener("click",(o)=>{if(sr){sr=!1,o.stopPropagation();return}let b=o.target;if(!b)return;if(b.closest("[data-proposal-id]")&&!b.closest("[data-node-id]")){Sk();return}let n=b.closest("[data-node-id]")?.dataset.nodeId;if(!n)return;let x=b.closest("[data-action]");if(x){let a=x.dataset.action,k=$?.nodes.find((_)=>_.id===n);if(a==="run")an(n,"run");else if(a==="stop")an(n,"stop");else if(a==="flag")$2(n);else if(a==="delete")Gh(n,!1);else if(a==="switch-agent")nh(n,x);else if(a==="versions")z2(n);else if(a==="add-child")L0({parentId:n,directory:k?.directory??null});return}Ex(n)}),Jp.addEventListener("keydown",(o)=>{if(o.key!=="Enter"&&o.key!==" ")return;let b=o.target;if(!b||b.closest("[data-action]"))return;let c=b.closest("[data-node-id]")?.dataset.nodeId;if(!c)return;o.preventDefault(),Ex(c)}),Vp.addEventListener("click",(o)=>{if(sr){sr=!1;return}if(o.target===Vp||o.target===eo||o.target===Jp)yn()}),p2(),Tn.addEventListener("click",()=>{let o=Vp.getBoundingClientRect();e1(rp-df,o.width/2,o.height/2)}),On.addEventListener("click",()=>{let o=Vp.getBoundingClientRect();e1(rp+df,o.width/2,o.height/2)}),P0.addEventListener("click",()=>lr()),zn.addEventListener("dblclick",()=>lr()),window.addEventListener("resize",()=>Ch()),Vp.addEventListener("wheel",(o)=>{o.preventDefault();let b=Vp.getBoundingClientRect();e1(rp*(o.deltaY>0?0.9:1.1),o.clientX-b.left,o.clientY-b.top)},{passive:!1}),Xp.addEventListener("change",()=>{Bk(""),_k()}),no.addEventListener("change",()=>void _k()),co.addEventListener("change",()=>void A2()),Sp.addEventListener("change",()=>{mr={key:Sp.value,variant:""},qk("")}),Fp.addEventListener("change",()=>{mr={key:Sp.value,variant:Fp.value}}),sp.addEventListener("change",()=>{Zn=sp.value}),Bp.addEventListener("change",Ya),Ha.addEventListener("click",K0),Hn.addEventListener("click",()=>void ha()),xo.addEventListener("mousedown",(o)=>{if(o.target===xo)K0()}),Un.addEventListener("click",()=>void Jh()),Ac.addEventListener("click",_a),Dn.addEventListener("click",()=>void OO()),Ox.addEventListener("click",hO),Hp.addEventListener("change",()=>Lh()),ao.addEventListener("mousedown",(o)=>{if(o.target===ao)_a()}),wn.addEventListener("click",()=>void AO()),Ec.addEventListener("click",fa),Jn.addEventListener("click",()=>void UO()),lp.addEventListener("change",()=>void EO(lp.value)),qp.addEventListener("input",()=>{Ln=qp.value,kb(null)}),_o.addEventListener("mousedown",(o)=>{if(o.target===_o)fa()}),Ro.addEventListener("keydown",(o)=>{if(o.key==="Enter")o.preventDefault(),ha()}),Kb.addEventListener("keydown",(o)=>{if(o.key==="Enter"&&(o.ctrlKey||o.metaKey))o.preventDefault(),ha()}),document.addEventListener("keydown",(o)=>{if(o.key==="Escape"&&!xo.hidden)o.preventDefault(),K0();else if(o.key==="Escape"&&!Ab.hidden)o.preventDefault(),ca();else if(o.key==="Escape"&&!ep.hidden)o.preventDefault(),na();else if(o.key==="Escape"&&!tp.hidden)o.preventDefault(),aa();else if(o.key==="Escape"&&!ao.hidden)o.preventDefault(),_a();else if(o.key==="Escape"&&!_o.hidden)o.preventDefault(),fa();else if(o.key==="Escape"&&!hb.hidden){if(o.preventDefault(),!C.has("project-meta"))cn()}else if(o.key==="Escape"&&!Po.hidden){if(o.preventDefault(),!cr)G0()}else if(o.key==="Escape"&&!Tb.hidden){if(o.preventDefault(),!Wb)nn()}else if(o.key==="Escape"&&!Ob.hidden){if(o.preventDefault(),!br)j1()}else if(o.key==="Escape"&&!Sb.hidden){if(o.preventDefault(),!nr)v1()}})}function Ja(){let p=d0??l0?.text??null,o=d0?"error":l0?.kind??"error";if(!p){zb.hidden=!0,zb.textContent="",delete zb.dataset.kind;return}zb.hidden=!1,zb.textContent=p,zb.dataset.kind=o}function Pn(p){if(d0===p)return;d0=p,Ja()}function L(p,o="error",b=6000){l0={text:p,kind:o},Ja(),window.clearTimeout(vf),vf=window.setTimeout(()=>{l0=null,Ja()},b)}async function ap(){if(!y0||H1)return;H1=!0;try{let p;try{p=await J("GET","/state")}catch(o){Pn(`服务不可用：${t(o)}`);return}if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.nodes))Pn(null),Cp({nodes:p.json.nodes,liveCount:typeof p.json.liveCount==="number"?p.json.liveCount:0,...typeof p.json.trashCount==="number"?{trashCount:p.json.trashCount}:{},...typeof p.json.inboxCount==="number"?{inboxCount:p.json.inboxCount}:{},...typeof p.json.receiptCount==="number"?{receiptCount:p.json.receiptCount}:{}});else{let o=p.json??{};if(Pn(`读取状态失败：${l(o,p.status)}`),Array.isArray(o.nodes))Cp({nodes:o.nodes,liveCount:typeof o.liveCount==="number"?o.liveCount:0,...typeof(p.json??{}).trashCount==="number"?{trashCount:p.json.trashCount}:{},...typeof(p.json??{}).inboxCount==="number"?{inboxCount:p.json.inboxCount}:{},...typeof(p.json??{}).receiptCount==="number"?{receiptCount:p.json.receiptCount}:{}})}if(F){await zx(F);let o=$?.nodes.find((b)=>b.id===F);if(o&&(o.pendingCount??0)>0)await ih(F);else I2();await zh()}yc(),Lx(),tb(!0),va()}finally{H1=!1}}function Cp(p){if($=p,Ga.textContent=String(p.liveCount),fn.dataset.live=p.liveCount>0?"true":"false",s0.dataset.status=p.liveCount>0?"running":"idle",typeof p.trashCount==="number")ja=p.trashCount,$h();if(typeof p.inboxCount==="number")Xk=p.inboxCount;if(typeof p.receiptCount==="number")zk=p.receiptCount;Ix(),ho();let o=Dk(),b=$b();if(mp&&!b.some((c)=>c.id===mp.nodeId))kr();if(Ip&&!b.some((c)=>c.id===Ip.nodeId))wx(!0);if(F&&!p.nodes.some((c)=>c.id===F))yn();else if(F&&!b.some((c)=>c.id===F))yn();let r=b.length>0||Cb();if(Sn.hidden=r,Jp.hidden=!r,vp.style.display=r?"":"none",Y)kx.textContent="该项目暂无节点",hx.textContent="当前项目过滤后没有节点；切换到「全部项目」查看全部，或把新节点建到该项目。";else kx.textContent="画布还是空的",hx.textContent="新建一个节点，把一句话交给一个 agent，让它开始工作。";if(qr(b),ko(),cp(),Zc(),o)lr()}function $b(){let p=$?.nodes??[];if(!Y)return p;return p.filter((o)=>(o.directory??Do)===Y)}function Sx(p){if(Vn=p,ic)ic.classList.toggle("bp-sidebar-collapsed",!p);try{localStorage.setItem(uk,p?"1":"0")}catch{}bo="",ho()}function qa(p){return(p.displayName||p.name||Nb(p.directory)).trim()}function RT(p){let o=(p.description??"").trim();if(o)return o;return p.directory}function GT(){let p=Array.isArray(oo)?[...oo]:[];if(uo&&!p.some((o)=>o.directory===uo))p.push({directory:uo,name:Nb(uo),displayName:Nb(uo),description:"",starred:!1,nodeCount:0});return p}function rk(p){if(Y=p,la="",bo="",Px(),$)Cp($);else ho(),Dk();if(yc(),p)J("PATCH","/projects",{directory:p,touch:!0}).then(()=>tb(!0)).catch(()=>{return});if(typeof window.matchMedia==="function"&&window.matchMedia("(max-width: 760px)").matches)Sx(!1)}function $T(p){let o=String(p??"").split(/\r?\n/).map((b)=>b.trim()).find(Boolean)??"";return o.length>48?`${o.slice(0,48)}…`:o||"（空模板）"}function ho(){if(!Cr||!M0)return;let p=GT();if(Y&&!p.some((h)=>h.directory===Y))Y="";let o=Mp?.templates??[],b=($?.nodes??[]).length,r=JSON.stringify([p,uo,Y,hc,o,b]);if(r===bo)return;bo=r,Cr.replaceChildren();let c=f("bp-sidebar-item bp-sidebar-all"+(Y===""?" is-active":"")),n=P("","bp-sidebar-item-main");n.append(N("bp-sidebar-item-name","全部项目"));let x=($?.nodes??[]).length;n.append(N("bp-sidebar-item-sub",`${x} 个节点`)),n.addEventListener("click",()=>rk("")),c.append(n);let a=iT,k=hc?p:p.slice(0,a);if(p.length>0)Cr.append(c);else Cr.append(c);for(let h of k){let i=qa(h),O=f("bp-sidebar-item"+(Y===h.directory?" is-active":""));O.title=h.directory;let g=P("","bp-sidebar-item-main"),E=N("bp-sidebar-item-name",i),w=N("bp-sidebar-item-sub",`${RT(h)}${h.nodeCount>0?` · ${h.nodeCount}`:""}`);g.append(E,w),g.addEventListener("click",()=>rk(h.directory));let U=f("bp-sidebar-item-ops"),G=Up("bp-side-op",Oa,`编辑项目「${i}」`,`编辑项目 ${i}`);G.addEventListener("click",(pp)=>{pp.stopPropagation(),NT(h)});let R=h.starred===!0,I=Up("bp-side-op bp-side-star"+(R?" is-on":""),R?xT:nT,R?`取消星标「${i}」`:`给「${i}」加星标`,R?"取消星标":"设为星标");I.setAttribute("aria-pressed",R?"true":"false"),I.addEventListener("click",(pp)=>{pp.stopPropagation(),CT(h)});let z=Up("bp-side-op bp-side-op-danger",J0,`删除项目「${i}」`,`删除项目 ${i}`);z.addEventListener("click",(pp)=>{pp.stopPropagation(),MT(h)});let m=Up("bp-side-op",Ck,`配置流程图「${i}」`,`配置流程图 ${i}`);m.addEventListener("click",(pp)=>{pp.stopPropagation(),dT(h.directory)}),U.append(m,G,I,z),O.append(g,U),Cr.append(O)}if(p.length>a)Lb.hidden=!1,Lb.textContent=hc?"收起":`还有 ${p.length-a} 个`,Lb.title=hc?"收起项目列表":`展开其余 ${p.length-a} 个项目`;else Lb.hidden=!0,Lb.textContent="";Tc.replaceChildren();let _=P("","bp-template-card bp-template-add");if(_.innerHTML='<span class="bp-template-add-plus">＋</span><span>新建模板</span>',_.title="新建一个 prompt 模板（保存在设置里）",_.addEventListener("click",XT),Tc.append(_),o.length===0)Tc.append(f("bp-sidebar-empty","还没有模板"));else o.forEach((h,i)=>{let O=f("bp-template-card"),g=P("","bp-template-card-main");g.append(N("bp-template-card-name",h.name),N("bp-template-card-sub",$T(h.prompt))),g.title=`${h.name}
— 点击用这个模板新建独立节点`,g.addEventListener("click",()=>{L0({directory:Y||null,templateIndex:i})});let E=f("bp-sidebar-item-ops"),w=Up("bp-side-op",Oa,`编辑模板「${h.name}」（打开设置）`,`编辑模板 ${h.name}`);w.addEventListener("click",(G)=>{G.stopPropagation(),Jh()});let U=Up("bp-side-op bp-side-op-danger",J0,`删除模板「${h.name}」`,`删除模板 ${h.name}`);U.addEventListener("click",(G)=>{G.stopPropagation(),zT(i,h.name)}),E.append(w,U),O.append(g,E),Tc.append(O)})}function NT(p){ga=p.directory,Qo=null,Na.textContent=`编辑项目 · ${p.name}`,Yo.value=p.displayName&&p.displayName!==p.name?p.displayName:p.displayName||p.name,Ib.value=p.description??"",ib.hidden=!0,ib.textContent="",hb.hidden=!1,window.setTimeout(()=>Yo.focus(),0)}function cn(){if(C.has("project-meta"))return;hb.hidden=!0,Qo=null,ib.hidden=!0}async function m1(){if(C.has("project-meta")||!ga)return;let p=Yo.value.trim(),o=Ib.value.trim();if(p.length>80)Qo="显示名称不能超过 80 字";else if(o.length>200)Qo="描述不能超过 200 字";else Qo=null;if(Qo){ib.textContent=Qo,ib.hidden=!1;return}let b=ga;C.add("project-meta"),Mr.disabled=!0,Mr.textContent="保存中…";try{let r=await J("PATCH","/projects",{directory:b,displayName:p||null,description:o||null});if(r.status>=200&&r.status<300){C.delete("project-meta"),hb.hidden=!0,await tb(!0),bo="",ho(),L("项目信息已保存","ok",3000);return}Qo=`保存失败：${l(r.json??{},r.status)}`}catch(r){Qo=`保存失败：${t(r)}`}finally{C.delete("project-meta"),Mr.disabled=!1,Mr.textContent="保存"}ib.textContent=Qo??"",ib.hidden=!Qo}async function CT(p){let o=p.starred!==!0;try{let b=await J("PATCH","/projects",{directory:p.directory,starred:o});if(b.status>=200&&b.status<300)await tb(!0),bo="",ho();else L(`星标失败：${l(b.json??{},b.status)}`,"error")}catch(b){L(`星标失败：${t(b)}`,"error")}}function ur(p){if(ST=p,!Nc)return;Nc.textContent=p??"",Nc.hidden=!p}function uT(){cr=!1,ur(null),Yp.value="",_b.hidden=!0,_b.replaceChildren(),Jb.disabled=!1,Jb.textContent="打开",Po.hidden=!1,window.setTimeout(()=>Yp.focus(),0),sT()}function G0(){if(cr)return;Po.hidden=!0,ur(null)}async function sT(){try{let p=await J("GET","/projects/dsh");if(!Po||Po.hidden)return;let o=p.status>=200&&p.status<300&&Array.isArray(p.json?.candidates)?p.json.candidates:[];if(_b.replaceChildren(),o.length===0){_b.hidden=!0;return}_b.hidden=!1,_b.append(f("bp-delete-confirm-hint","在 DSH 项目存储里找到的项目（点击填入路径）："));for(let b of o){let r=typeof b.directory==="string"?b.directory:"";if(!r)continue;let c=typeof b.name==="string"&&b.name?b.name:Nb(r),n=P(`${c} — ${r}`,"bp-open-project-candidate");n.title=b.registered===!0?`已登记的项目：${r}`:`填入路径：${r}`,n.addEventListener("click",()=>{Yp.value=r,Yp.focus()}),_b.append(n)}}catch{}}async function ck(){if(cr)return;let p=Yp.value.trim();if(!p){ur("请输入项目文件夹路径");return}cr=!0,Jb.disabled=!0,Jb.textContent="打开中…",ur(null);try{let o=await J("POST","/projects/open",{directory:p});if(o.status>=200&&o.status<300&&o.json?.ok===!0&&o.json?.project){let b=o.json.project;if(await tb(!0),Y=Array.isArray(oo)&&oo.some((c)=>c.directory===b.directory)?b.directory:"",la="",bo="",Px(),yc(),cr=!1,Po.hidden=!0,ur(null),$)Cp($);else ho();ap(),L(`已打开项目「${qa(b)}」`,"ok",3000);return}ur(`打开失败：${l(o.json??{},o.status)}`)}catch(o){ur(`打开失败：${t(o)}`)}finally{cr=!1,Jb.disabled=!1,Jb.textContent="打开"}}function MT(p){let o=qa(p),b=p.directory;Vk({title:"删除项目",text:`删除项目「${o}」会把项目下 ${p.nodeCount} 个节点移入回收站，并同时删除该项目的 OpenCode 会话（节点会话与项目父会话）；不删除磁盘文件。回收站里的节点可恢复，但恢复后需要重新开始会话（会新建项目父会话与节点会话）。`,confirmLabel:"删除项目与会话",danger:!0,action:async()=>{let r=await J("DELETE","/projects",{directory:b});if(!(r.status>=200&&r.status<300))throw Error(l(r.json??{},r.status));if(Y===b)Y="",Px(),yc();await tb(!0),bo="",ho(),ap(),L(`已移除 ${r.json?.removed??0} 个节点到回收站`,"ok",4000)}})}function XT(){ma=null,Wb=!1,Fo.value="",eb.value="",_r.hidden=!0,_r.textContent="",yb.disabled=!1,yb.textContent="保存",Kr.disabled=!1,Tb.hidden=!1,window.setTimeout(()=>Fo.focus(),0)}function nn(){if(Wb)return;Tb.hidden=!0,ma=null}async function t1(){if(Wb)return;let p=Fo.value.trim(),o=eb.value.trim(),b=(r)=>{ma=r,_r.textContent=r,_r.hidden=!1};if(!p)return b("模板名称不能为空");if(p.length>80)return b("模板名称不能超过 80 字");if(!o)return b("模板内容不能为空");Wb=!0,yb.disabled=!0,Kr.disabled=!0,_r.hidden=!0;try{if(!Mp)await Hx(!0);let r=Mp?.templates??[];if(r.length>=Yn)return Wb=!1,yb.disabled=!1,Kr.disabled=!1,b(`模板最多 ${Yn} 条`);let c=[...r.map((x)=>({...x})),{name:p,prompt:o}],n=await J("PATCH","/settings",{templates:c});if(n.status>=200&&n.status<300&&n.json?.settings&&typeof n.json.settings==="object"){Mp=Kx(n.json.settings),Wb=!1,Tb.hidden=!0,bo="",ho(),L("模板已保存","ok",3000);return}b(`保存失败：${l(n.json??{},n.status)}`)}catch(r){b(`保存失败：${t(r)}`)}finally{Wb=!1,yb.disabled=!1,yb.textContent="保存",Kr.disabled=!1}}function zT(p,o){Vk({title:"删除模板",text:`确定删除模板「${o}」吗？删除后新建节点时将不再能选择这个模板。`,confirmLabel:"删除模板",danger:!0,action:async()=>{let r=(Mp?.templates??[]).filter((n,x)=>x!==p).map((n)=>({...n})),c=await J("PATCH","/settings",{templates:r});if(!(c.status>=200&&c.status<300&&c.json?.settings&&typeof c.json.settings==="object"))throw Error(l(c.json??{},c.status));Mp=Kx(c.json.settings),bo="",ho(),L(`模板「${o}」已删除`,"ok",3000)}})}function Vk(p){$n=p.action,br=!1,Aa=null,sa.textContent=p.title,Ma.textContent=p.text,jo.textContent=p.confirmLabel??"确认",jo.className=p.danger===!1?"bp-btn bp-btn-primary":"bp-btn bp-btn-danger",jo.disabled=!1,Lc.disabled=!1,fr.hidden=!0,fr.textContent="",Ob.hidden=!1}function j1(){if(br)return;$n=null,Ob.hidden=!0}async function IT(){if(br||!$n)return;let p=$n;br=!0,jo.disabled=!0,Lc.disabled=!0,fr.hidden=!0;let o=jo.textContent??"确认";jo.textContent="处理中…";try{await p(),br=!1,$n=null,Ob.hidden=!0}catch(b){Aa=b instanceof Error?b.message:String(b),fr.textContent=Aa,fr.hidden=!1}finally{br=!1,jo.disabled=!1,Lc.disabled=!1,jo.textContent=o}}function Nb(p){let o=p.replace(/[\\/]+$/,"");if(!o)return p;let b=Math.max(o.lastIndexOf("\\"),o.lastIndexOf("/"));return(b>=0?o.slice(b+1):o)||o}function nk(p){if(typeof p.number==="number"&&Number.isFinite(p.number)&&p.number>=0)return p.number;let o=/^[Nn]?(\d+)$/.exec(String(p.numberLabel??"").trim());if(o){let b=Number(o[1]);if(Number.isInteger(b)&&b>=0)return b}return Number.POSITIVE_INFINITY}function PT(p,o){let b=nk(p),r=nk(o);if(b!==r)return b<r?-1:1;let c=Number.isFinite(p.createdAt)?p.createdAt:0,n=Number.isFinite(o.createdAt)?o.createdAt:0;if(c!==n)return c-n;return p.id<o.id?-1:p.id>o.id?1:0}function WT(p,o){let b=new Map,r=[];for(let i of p){let O=i.parentId&&i.parentId!==i.id?o.get(i.parentId):void 0;if(O){let g=b.get(O.id);if(g)g.push(i);else b.set(O.id,[i])}else r.push(i)}let c=new Map,n=new Map,x=new Map,a=0,k=0,_=0,h=(i,O)=>{let g=n.get(i.id);if(g==="visiting"||g==="done")return;n.set(i.id,"visiting");let E=[];for(let G of b.get(i.id)??[]){if(G.id===i.id)continue;let R=n.get(G.id);if(R==="visiting")continue;if(R==="done"){let z=x.get(G.id);if(z!==void 0)E.push(z);continue}h(G,O+1);let I=x.get(G.id);if(I!==void 0)E.push(I)}let w=E.length===0?Tp+a++*H0:(E[0]+E[E.length-1])/2,U=Tp+O*Rx;c.set(i.id,{x:U,y:w,depth:O}),x.set(i.id,w),k=Math.max(k,U+Pp),_=Math.max(_,w+$p),n.set(i.id,"done")};for(let i of r)h(i,0);for(let i of p)h(i,0);return{placed:c,width:k?k+Tp:0,height:_?_+Tp:0}}function VT(p,o){let b=new Map,r=[];for(let i of p){let O=i.parentId&&i.parentId!==i.id?o.get(i.parentId):void 0;if(O){let g=b.get(O.id);if(g)g.push(i);else b.set(O.id,[i])}else r.push(i)}let c=new Map,n=new Map,x=new Map,a=0,k=0,_=0,h=(i,O)=>{let g=n.get(i.id);if(g==="visiting"||g==="done")return;n.set(i.id,"visiting");let E=[];for(let G of b.get(i.id)??[]){if(G.id===i.id)continue;let R=n.get(G.id);if(R==="visiting")continue;if(R==="done"){let z=x.get(G.id);if(z!==void 0)E.push(z);continue}h(G,O+1);let I=x.get(G.id);if(I!==void 0)E.push(I)}let w=E.length===0?Tp+a++*Rx:(E[0]+E[E.length-1])/2,U=Tp+O*H0;c.set(i.id,{x:w,y:U,depth:O}),x.set(i.id,w),k=Math.max(k,w+Pp),_=Math.max(_,U+$p),n.set(i.id,"done")};for(let i of r)h(i,0);for(let i of p)h(i,0);return{placed:c,width:k?k+Tp:0,height:_?_+Tp:0}}function Dc(){return!!Y&&!!to&&to.available===!0&&Qb===Y&&!!to.flow&&Array.isArray(to.flow.stages)&&to.flow.stages.length>0}function Fn(){return Dc()?to.flow:null}function Cb(){return qo&&Dc()}function sx(p){return p&&Array.isArray(p.routes)?p.routes:[]}function LT(){let p=sx(Fn());if(p.length===0)return null;return p.find((o)=>o.id===Eb)??p[0]??null}function Ba(){let p=sx(Fn());if(p.length===0){Eb="";return}if(!p.some((o)=>o.id===Eb))Eb=p[0].id}function KT(p,o){return p?.stages.find((r)=>r.id===o)?.label||o}function gx(){if(!lo)return;let p=Dc();lo.hidden=!p,lo.disabled=!p;let o=Cb();lo.setAttribute("aria-pressed",o?"true":"false"),lo.title=o?"流程图视图（点击回到画布视图：树 / 横竖排布局）":"流程图视图：按任务类型与阶段路线查看项目节点（项目有 .blueprint/流程图.json 或 .blueprint-flow/config.json 流程定义时可用）",HT(),Lk()}function HT(){let p=Cb();if(ro)ro.hidden=p;if($c)$c.hidden=p;if(Ko)Ko.classList.toggle("bp-flow-mode",p)}function DT(p){if(!p||p.enabled!==!0)return"";let o=p.active;if(o){let b={working:"执行中",awaiting_gate:"等待核验",awaiting_review:"等待评审",awaiting_judge:"等待裁决",done:"已完成",blocked:"已阻塞"},r=[`流程控制面：${o.taskId||o.runId||""}`],c=[o.taskType,o.riskTier].filter(Boolean).join("/");if(c)r.push(c);let n=o.status?b[o.status]||o.status:"",x=o.currentLabel||o.current||"";if(o.status==="awaiting_gate"&&o.gate?.nodeId)r.push(`${n} · ${x} · 核验台 ${o.gate.nodeId}`);else if(n||x)r.push(n&&x?`${n} · ${x}`:n||x);if(Number(o.reworkCount??0)>0)r.push(`返工 ${o.reworkCount}/${o.maxReworks??"?"}`);if(o.archived)r.push("已归档");return r.filter(Boolean).join(" · ")}if(p.triage){let b=String(p.triage.title||p.triage.raw||"").replace(/\s+/g," ").trim().slice(0,40);return`流程控制面：分诊中…${b?`（${b}）`:""}`}return"流程控制面：空闲"}async function va(){let p=Y;if(!p){if(on!==""||_n!==null)on="",_n=null,Gn="",q1();return}if(on!==p)on=p,_n=null,Gn="",q1();let o;try{o=await J("GET",`/flow-state?directory=${encodeURIComponent(p)}`)}catch{return}if(on!==p||Y!==p)return;let b=o.json;_n=o.status>=200&&o.status<300&&b&&typeof b==="object"?b:null,q1()}function q1(){if(!Eo)return;let p=_n,o=DT(p);if(!o){if(!Eo.hidden)Eo.hidden=!0;Gn="";return}let b=p?.lastMessage?.text?String(p.lastMessage.text):"",r=p?.lastError?.message?String(p.lastError.message):"",c=JSON.stringify([o,b,r]);if(c===Gn&&!Eo.hidden)return;Gn=c,Eo.hidden=!1,Eo.replaceChildren(),Eo.append(N("bp-flow-state-line",o));let n=b.split(`
`).map((x)=>x.trim()).filter(Boolean)[0]||"";if(n){let x=N("bp-flow-state-msg",n.length>90?`${n.slice(0,90)}…`:n);x.title=b,Eo.append(x)}Eo.title=[o,b,r?`最近错误：${r}`:""].filter(Boolean).join(`
`)}function Lk(){if(!cb)return;let p=Fn(),o=sx(p);if(!Cb()||o.length===0){cb.hidden=!0,K1="";return}cb.hidden=!1,Ba();let b=JSON.stringify([Qb,Eb,o.map((r)=>[r.id,r.label,r.stages,r.gates??[]]),p?.stages.map((r)=>[r.id,r.label])]);if(b===K1)return;K1=b,cb.replaceChildren(),cb.append(N("bp-flow-bar-title","任务类型"));for(let r of o){let c=P(r.label||r.id,"bp-flow-type"+(r.id===Eb?" is-active":""));c.dataset.flowType=r.id,c.title=`${r.label||r.id} 路线阶段：${r.stages.map((n)=>KT(p,n)).join(" → ")||"（无）"}`,c.setAttribute("aria-pressed",r.id===Eb?"true":"false"),c.addEventListener("click",()=>JT(r.id)),cb.append(c)}cb.append(N("bp-flow-bar-hint","灰显 = 本路线跳过"))}function JT(p){let o=sx(Fn());if(!Cb()||Eb===p)return;if(!o.some((b)=>b.id===p))return;if(Eb=p,Qr.clear(),pb="",Lk(),$)Cp($);else qr($b());lr()}function xk(p){let o=p&&Dc();if(Ep){try{Ep.card.classList.remove("bp-dragging")}catch{}Ep=null,ya()}let b=qo!==o;if(qo=o,Qr.clear(),o)Ba();if(b)pb="";if(gx(),b)if($)Cp($);else qr($b());lr()}function yT(){if(qo)xk(!1);else if(Dc())xk(!0)}function Kk(p){if(!p||typeof p!=="object"||Array.isArray(p))return null;let o=p;if(!Array.isArray(o.stages)||o.stages.length===0)return null;let b=[];for(let _ of o.stages){if(!_||typeof _!=="object")continue;let h=typeof _.id==="string"?_.id.trim():"",i=typeof _.node==="string"?_.node.trim():"";if(!h||!i)continue;let O={id:h,label:typeof _.label==="string"&&_.label.trim()?_.label.trim():h,node:i};if(typeof _.gate==="string"&&_.gate.trim())O.gate=_.gate.trim();if(Array.isArray(_.extraGates)){let g=[];for(let E of _.extraGates){if(!E||typeof E!=="object")continue;let w=typeof E.id==="string"?E.id.trim():"",U=typeof E.node==="string"?E.node.trim():"";if(!w||!U)continue;g.push({id:w,label:typeof E.label==="string"&&E.label.trim()?E.label.trim():w,node:U})}if(g.length>0)O.extraGates=g}b.push(O)}if(b.length===0)return null;let r=[];if(Array.isArray(o.reviews))for(let _ of o.reviews){if(!_||typeof _!=="object")continue;let h=typeof _.node==="string"?_.node.trim():"";if(!h)continue;let i={node:h};if(typeof _.label==="string"&&_.label.trim())i.label=_.label.trim();if(typeof _.hint==="string"&&_.hint.trim())i.hint=_.hint.trim();r.push(i)}let c=new Set(b.map((_)=>_.id)),n=[];if(Array.isArray(o.routes))for(let _ of o.routes){if(!_||typeof _!=="object")continue;let h=typeof _.id==="string"?_.id.trim():"";if(!h)continue;let i={id:h,label:typeof _.label==="string"&&_.label.trim()?_.label.trim():h,stages:Array.isArray(_.stages)?_.stages.filter((O)=>typeof O==="string"&&c.has(O)):[]};if(Array.isArray(_.gates)){let O=_.gates.filter((g)=>typeof g==="string");if(O.length>0)i.gates=O}n.push(i)}let x={version:1,stages:b,reviews:r,routes:n},a=typeof o.start==="string"?o.start.trim():"",k=typeof o.triage==="string"?o.triage.trim():"";if(a)x.start=a;if(k)x.triage=k;return x}async function Hk(p){let o=JSON.stringify(to?.flow??null),b;try{let n=await J("GET",`/flow?directory=${encodeURIComponent(p)}`);if(Qb!==p||Y!==p)return;let x=n.json,a=x&&typeof x.directory==="string"?x.directory:p;if(n.status>=200&&n.status<300&&x&&typeof x==="object"&&x.available===!0){let k=Kk(x.flow);b=k?{available:!0,directory:a,source:x.source==="blueprint-flow"?"blueprint-flow":"file",flow:k}:{available:!1,directory:a}}else b={available:!1,directory:a}}catch{if(Qb!==p||Y!==p)return;b={available:!1,directory:p}}if(Qb!==p||Y!==p)return;to=b,Z0=!1;let r=o!==JSON.stringify(to.flow??null);if(r)Qr.clear(),pb="";Ba();let c=!1;if(qo&&!Dc())qo=!1,pb="",c=!0;if(gx(),$)Cp($);else qr($b());if(c||qo&&r)lr()}function ZT(){let p=Y;if(!p)return;Qb=p,Z0=!0,Hk(p)}function Dk(){let p=Y,o=!1;if(!p){if(qo)o=!0;if(Qb="",Z0=!1,to=null,qo=!1,Qr.clear(),o)pb="";return gx(),o}if(Qb!==p){if(Qb=p,to=null,Z0=!0,Qr.clear(),qo)qo=!1,pb="",o=!0;Hk(p)}return gx(),o}var QT=60;function YT(p){return($?.nodes??[]).filter((o)=>(o.directory??Do)===p).sort((o,b)=>(o.number??0)-(b.number??0)||(o.title<b.title?-1:o.title>b.title?1:0))}function B1(p,o){let b=o.size+1,r=`${p}-${b}`;while(o.has(r))b+=1,r=`${p}-${b}`;return o.add(r),r}function FT(p){if(!p)return{start:"",triage:"",stages:[],reviews:[],routes:[]};return{start:p.start??"",triage:p.triage??"",stages:p.stages.map((o)=>({id:o.id,label:o.label||o.id,node:o.node??"",gate:o.gate??"",extraGates:(o.extraGates??[]).map((b)=>({id:b.id,label:b.label||b.id,node:b.node??""}))})),reviews:(p.reviews??[]).map((o)=>({node:o.node??"",label:o.label??"",hint:o.hint??""})),routes:(p.routes??[]).map((o)=>({id:o.id,label:o.label||o.id,stages:new Set(o.stages),gates:new Set(o.gates??[])}))}}async function dT(p){if(!p)return;let o=++z0;e0=p,Ia="",Hr=null,Cx=null,nr=!1,Xa.textContent=`配置流程图 · ${Nb(p)}`,vo.hidden=!0,vo.textContent="",Pb.replaceChildren(f("bp-flow-config-loading","加载中…")),gb.disabled=!0,gb.textContent="保存",Sb.hidden=!1;let b=null,r="";try{let c=await J("GET",`/flow?directory=${encodeURIComponent(p)}`);if(o!==z0)return;if(c.status>=200&&c.status<300&&c.json&&c.json.available===!0)b=Kk(c.json.flow),r=c.json.source==="blueprint-flow"?"blueprint-flow":"file"}catch{}if(o!==z0)return;Ia=r,Hr=FT(b),gb.disabled=!1,Jk()}function v1(){if(nr)return;z0+=1,Sb.hidden=!0,Hr=null,Cx=null,vo.hidden=!0,vo.textContent=""}function rb(p){Cx=p,vo.textContent=p??"",vo.hidden=!p}function go(){rb(null),Jk()}function fc(p,o,b){let r=document.createElement("select");r.className="bp-input bp-flow-config-select";let c=document.createElement("option");c.value="",c.textContent=o,r.append(c);let n=new Set;for(let x of YT(e0)){let a=Zb(x);if(!a||n.has(a))continue;n.add(a);let k=document.createElement("option");k.value=a,k.textContent=`${a}「${x.title}」`,r.append(k)}if(p&&!n.has(p)){let x=document.createElement("option");x.value=p,x.textContent=`${p}（节点不存在）`,r.append(x)}return r.value=p||"",r.addEventListener("change",()=>b(r.value)),r}function xn(p,o,b){let r=document.createElement("input");return r.type="text",r.className="bp-input bp-flow-config-input",r.value=p,r.placeholder=o,r.maxLength=QT,r.autocomplete="off",r.addEventListener("input",()=>b(r.value)),r}function Ao(p,o,b,r=!1){let c=P(p,"bp-flow-config-mini"+(r?" is-danger":""));return c.title=o,c.setAttribute("aria-label",o),c.addEventListener("click",(n)=>{n.preventDefault(),n.stopPropagation(),b()}),c}function Zo(p,o){let b=document.createElement("label");return b.className="bp-flow-config-field",b.append(N("",p),o),b}function Jk(){let p=Hr;if(!p)return;if(Pb.replaceChildren(),Ia==="blueprint-flow")Pb.append(f("bp-flow-config-note","当前读取的是 .blueprint-flow\\config.json（Blueprint Flow 旧格式，只读）。下面是它的转换结果；保存后会写入 .blueprint\\流程图.json，以后以新文件为准。"));let o=f("bp-flow-config-section");o.append(f("bp-flow-config-section-title","起点与分诊"));let b=f("bp-flow-config-grid");b.append(Zo("开始节点",fc(p.start,"（无）",(h)=>{p.start=h})),Zo("分诊节点",fc(p.triage,"（无）",(h)=>{p.triage=h}))),o.append(b),Pb.append(o);let r=f("bp-flow-config-section"),c=f("bp-flow-config-section-head");if(c.append(f("bp-flow-config-section-title","阶段（按列从左到右）")),c.append(Ao("＋ 添加阶段","在末尾添加一个阶段",()=>{let h=new Set(p.stages.map((i)=>i.id));p.stages.push({id:B1("stage",h),label:"",node:"",gate:"",extraGates:[]}),go()})),r.append(c),p.stages.length===0)r.append(f("bp-flow-config-empty","还没有阶段；至少添加 1 个阶段才能保存。"));p.stages.forEach((h,i)=>{let O=f("bp-flow-config-item"),g=f("bp-flow-config-item-head");g.append(N("bp-flow-config-item-order",`阶段 ${i+1}`));let E=N("bp-flow-config-item-ops");E.append(Ao("↑","上移",()=>{if(i===0)return;let R=p.stages;[R[i-1],R[i]]=[R[i],R[i-1]],go()}),Ao("↓","下移",()=>{if(i===p.stages.length-1)return;let R=p.stages;[R[i+1],R[i]]=[R[i],R[i+1]],go()}),Ao("✕","删除阶段",()=>{let R=p.stages.splice(i,1)[0];if(R)for(let I of p.routes){I.stages.delete(R.id);for(let z of R.extraGates)I.gates.delete(z.id)}go()},!0)),g.append(E);let w=f("bp-flow-config-grid");w.append(Zo("阶段名称",xn(h.label,"例如：需求",(R)=>{h.label=R})),Zo("工程师节点（必填）",fc(h.node,"（未选）",(R)=>{h.node=R})),Zo("核验台节点（可选）",fc(h.gate,"（无）",(R)=>{h.gate=R}))),O.append(g,w);let U=f("bp-flow-config-extras"),G=f("bp-flow-config-subhead");G.append(N("","额外门禁")),G.append(Ao("＋ 添加额外门禁","在此阶段下添加一个额外门禁",()=>{let R=new Set;for(let I of p.stages)for(let z of I.extraGates)R.add(z.id);h.extraGates.push({id:B1("extra",R),label:"",node:""}),go()})),U.append(G),h.extraGates.forEach((R,I)=>{let z=f("bp-flow-config-extra-row");z.append(Zo("门禁名称",xn(R.label,"例如：数据变更核验",(m)=>{R.label=m})),Zo("门禁节点（必填）",fc(R.node,"（未选）",(m)=>{R.node=m})),Ao("✕","删除额外门禁",()=>{h.extraGates.splice(I,1);for(let m of p.routes)m.gates.delete(R.id);go()},!0)),U.append(z)}),O.append(U),r.append(O)}),Pb.append(r);let n=f("bp-flow-config-section"),x=f("bp-flow-config-section-head");if(x.append(f("bp-flow-config-section-title","任务类型路线（可选；不添加则走全部阶段）")),x.append(Ao("＋ 添加路线","添加一条任务类型路线",()=>{let h=new Set(p.routes.map((i)=>i.id));p.routes.push({id:B1("route",h),label:"",stages:new Set(p.stages.map((i)=>i.id)),gates:new Set}),go()})),n.append(x),p.routes.length===0)n.append(f("bp-flow-config-empty","没有路线：只有一条默认路线，全部阶段和额外门禁都激活（流程图视图不显示任务类型切换条）。"));let a=[];for(let h of p.stages)for(let i of h.extraGates)a.push({gate:i,display:`${h.label||h.id} · ${i.label||i.id}`});p.routes.forEach((h,i)=>{let O=f("bp-flow-config-item"),g=f("bp-flow-config-item-head");g.append(N("bp-flow-config-item-order",`路线 ${i+1}`));let E=N("bp-flow-config-item-ops");E.append(Ao("↑","上移",()=>{if(i===0)return;let U=p.routes;[U[i-1],U[i]]=[U[i],U[i-1]],go()}),Ao("↓","下移",()=>{if(i===p.routes.length-1)return;let U=p.routes;[U[i+1],U[i]]=[U[i],U[i+1]],go()}),Ao("✕","删除路线",()=>{p.routes.splice(i,1),go()},!0)),g.append(E),O.append(g,Zo("路线名称",xn(h.label,"例如：需求 / 新功能",(U)=>{h.label=U})));let w=f("bp-flow-config-checks");if(w.append(N("bp-flow-config-checks-title","包含阶段")),p.stages.length===0)w.append(N("bp-flow-config-empty","（先添加阶段）"));for(let U of p.stages){let G=document.createElement("label");G.className="bp-flow-config-check";let R=document.createElement("input");R.type="checkbox",R.checked=h.stages.has(U.id),R.addEventListener("change",()=>{if(R.checked)h.stages.add(U.id);else h.stages.delete(U.id)}),G.append(R,document.createTextNode(U.label||U.id)),w.append(G)}if(O.append(w),a.length>0){let U=f("bp-flow-config-checks");U.append(N("bp-flow-config-checks-title","启用额外门禁"));for(let{gate:G,display:R}of a){let I=document.createElement("label");I.className="bp-flow-config-check";let z=document.createElement("input");z.type="checkbox",z.checked=h.gates.has(G.id),z.addEventListener("change",()=>{if(z.checked)h.gates.add(G.id);else h.gates.delete(G.id)}),I.append(z,document.createTextNode(R)),U.append(I)}O.append(U)}n.append(O)}),Pb.append(n);let k=f("bp-flow-config-section"),_=f("bp-flow-config-section-head");if(_.append(f("bp-flow-config-section-title","横切评审（底部一行，不连主链）")),_.append(Ao("＋ 添加评审","添加一个横切评审节点",()=>{p.reviews.push({node:"",label:"",hint:""}),go()})),k.append(_),p.reviews.length===0)k.append(f("bp-flow-config-empty","没有横切评审。"));p.reviews.forEach((h,i)=>{let O=f("bp-flow-config-extra-row bp-flow-config-review-row");O.append(Zo("评审名称",xn(h.label,"例如：独立评审 · Critic",(g)=>{h.label=g})),Zo("提示（可空）",xn(h.hint,"例如：L1/L2 启用",(g)=>{h.hint=g})),Zo("节点（必填）",fc(h.node,"（未选）",(g)=>{h.node=g})),Ao("✕","删除评审",()=>{p.reviews.splice(i,1),go()},!0)),k.append(O)}),Pb.append(k)}async function lT(){if(nr||!Hr||!e0)return;let p=Hr;if(p.stages.length===0){rb("至少需要 1 个阶段");return}for(let c=0;c<p.stages.length;c+=1){let n=p.stages[c],x=n.label.trim();if(!x){rb(`阶段 ${c+1} 还没填名称`);return}if(!n.node){rb(`阶段「${x}」还没选工程师节点`);return}if(n.extraGates.some((a)=>!a.node)){rb(`阶段「${x}」的额外门禁还没选节点（或删掉它）`);return}}for(let c=0;c<p.routes.length;c+=1)if(!p.routes[c].label.trim()){rb(`路线 ${c+1} 还没填名称`);return}if(p.reviews.some((c)=>!c.node)){rb("横切评审里有一项还没选节点（或删掉它）");return}let o=new Set;for(let c of p.stages)for(let n of c.extraGates)o.add(n.id);let b={version:1,stages:p.stages.map((c)=>{let n={id:c.id,label:c.label.trim(),node:c.node};if(c.gate)n.gate=c.gate;if(c.extraGates.length>0)n.extraGates=c.extraGates.map((x)=>({id:x.id,label:x.label.trim()||x.id,node:x.node}));return n}),reviews:p.reviews.map((c)=>{let n={node:c.node};if(c.label.trim())n.label=c.label.trim();if(c.hint.trim())n.hint=c.hint.trim();return n}),routes:p.routes.map((c)=>{let n={id:c.id,label:c.label.trim()||c.id,stages:p.stages.filter((a)=>c.stages.has(a.id)).map((a)=>a.id)},x=Array.from(c.gates).filter((a)=>o.has(a));if(x.length>0)n.gates=x;return n})};if(p.start)b.start=p.start;if(p.triage)b.triage=p.triage;let r=e0;nr=!0,gb.disabled=!0,gb.textContent="保存中…",rb(null);try{let c=await J("PUT",`/flow?directory=${encodeURIComponent(r)}`,b);if(c.status>=200&&c.status<300&&c.json?.ok===!0){if(nr=!1,Sb.hidden=!0,Hr=null,Cx=null,vo.hidden=!0,vo.textContent="",L("流程图配置已保存（.blueprint\\流程图.json）","ok",4000),Y===r)ZT();return}rb(`保存失败：${l(c.json??{},c.status)}`)}catch(c){rb(`保存失败：${t(c)}`)}finally{nr=!1,gb.disabled=!1,gb.textContent="保存"}}function ea(p){let o=[],b=[],r=new Map,c={minX:0,minY:0,maxX:0,maxY:0},n=Fn();if(!n||n.stages.length===0)return{items:o,placed:r,edges:b,bounds:c};let x=LT(),a=n.stages.map((s)=>s.id),k=[];for(let s of n.stages)for(let y of s.extraGates??[])if(!k.includes(y.id))k.push(y.id);let _=new Set(x?x.stages.filter((s)=>a.includes(s)):a),h=new Set(x?(x.gates??[]).filter((s)=>k.includes(s)):k),i=new Map;for(let s of p){let y=Zb(s).trim();if(y&&!i.has(y))i.set(y,s)}let O=(s)=>{if(typeof s!=="string")return;let y=s.trim();return y?i.get(y):void 0},g=(s)=>Tp+s*Rx,E=Tp,w=E+$p+Bf,U=(s)=>w+(s+1)*($p+Bf),G=0;for(let s of n.stages)G=Math.max(G,(s.extraGates??[]).length);let R=(s,y,v,d,_p)=>{if(!s)return null;let W={kind:"node",node:s,x:g(v),y:d,role:y,skipped:_p};return r.set(s.id,{x:W.x,y:W.y}),o.push(W),W},I=(s)=>({x:s.x,y:s.y}),z=(s,y,v,d)=>{let _p=y.item?I(y.item):y.pos,W=v.item?I(v.item):v.pos;if(!_p||!W)return;let e={kind:s,fromPos:_p,toPos:W};if(y.id)e.fromId=y.id;if(v.id)e.toId=v.id;if(d===!0)e.skipped=!0;b.push(e)},m=R(O(n.start),"start",0,E,!1),pp=R(O(n.triage),"triage",1,E,!1);if(m&&pp)z("h",{item:m,id:m.node.id},{item:pp,id:pp.node.id});let up=pp??m,Op=[];n.stages.forEach((s,y)=>{let v=2+y,d=_.has(s.id),_p=R(O(s.node),`stage:${s.id}`,v,E,!d),W=R(s.gate?O(s.gate):void 0,`gate:${s.id}`,v,w,!d);if(_p&&W)z("v",{item:_p,id:_p.node.id},{item:W,id:W.node.id},!d);let e=W??_p,op=_p??W,yo=W??_p;(s.extraGates??[]).forEach((ob,ub)=>{let io=d&&h.has(ob.id),To=R(O(ob.node),`gate:${ob.id}`,v,U(ub),!io);if(!To)return;if(!op&&io)op=To;if(e)z("v",{item:e,id:e.node.id},{item:To,id:To.node.id},!io);if(e=To,io)yo=To}),Op.push({active:d,entry:op,exit:yo})}),n.stages.forEach((s,y)=>{let v=_.has(s.id);o.push({kind:"virtual",variant:"col-title",text:`${s.label||s.id}${v?"":" · 本路线跳过"}`,x:g(2+y),y:6,w:Pp,h:16,skipped:!v})});let np=2+n.stages.length,wp={kind:"virtual",variant:"end",text:"结束 · 归档",x:g(np),y:E,w:Pp,h:$p};o.push(wp);let Q=up;for(let s of Op){if(!s.active||!s.entry||!s.exit)continue;if(Q)z("h",{item:Q,id:Q.node.id},{item:s.entry,id:s.entry.node.id});Q=s.exit}if(Q)z("h",{item:Q,id:Q.node.id},{pos:{x:wp.x,y:wp.y}});let X=(G>0?U(G-1):w)+$p+56,u=[];if((n.reviews??[]).forEach((s,y)=>{let v=R(O(s.node),`review:${y}`,2+y,X,!1);if(v)u.push({review:s,item:v})}),u.length>0){o.push({kind:"virtual",variant:"cross-title",text:"横切评审",x:g(0),y:X+$p/2-8,w:Pp,h:16});for(let{review:s,item:y}of u){let v=(s.label??"").trim(),d=(s.hint??"").trim(),_p=v&&d?`${v}（${d}）`:v||d;if(!_p)continue;o.push({kind:"virtual",variant:"cross-label",text:_p,x:y.x,y:X+$p+6,w:Pp,h:16})}}if(o.length===0)return{items:o,placed:r,edges:b,bounds:c};let gp=1/0,yp=1/0,Ap=-1/0,Jo=-1/0;for(let s of o){let y=s.kind==="node"?Pp:s.w,v=s.kind==="node"?$p:s.h;gp=Math.min(gp,s.x),yp=Math.min(yp,s.y),Ap=Math.max(Ap,s.x+y),Jo=Math.max(Jo,s.y+v)}return{items:o,placed:r,edges:b,bounds:{minX:gp,minY:yp,maxX:Ap,maxY:Jo}}}function mT(p){let o=new Map;for(let[b,r]of p.placed){let c=Qr.get(b);o.set(b,c?{x:c.x,y:c.y}:r)}return o}function tT(p,o){let b=(p.fromId?o.get(p.fromId):null)??p.fromPos,r=(p.toId?o.get(p.toId):null)??p.toPos;if(p.kind==="v"){let _=b.x+Pp/2,h=b.y+$p,i=r.x+Pp/2,O=r.y,g=(h+O)/2;return`M ${_} ${h} C ${_} ${g} ${i} ${g} ${i} ${O}`}let c=b.x+Pp,n=b.y+$p/2,x=r.x,a=r.y+$p/2,k=Math.max(40,Math.abs(x-c));return`M ${c} ${n} C ${c+k*0.5} ${n} ${x-k*0.5} ${a} ${x} ${a}`}function jT(p){if(p.variant==="end"){let b=f("bp-flow-virtual bp-flow-end",p.text);return b.style.left=`${p.x}px`,b.style.top=`${p.y}px`,b.style.width=`${p.w}px`,b.style.height=`${p.h}px`,b}let o=f(`bp-flow-virtual bp-flow-label bp-flow-label-${p.variant}`+(p.skipped===!0?" is-skipped":""),p.text);return o.title=p.text,o.style.left=`${p.x}px`,o.style.top=`${p.y}px`,o.style.width=`${p.w}px`,o.style.height=`${p.h}px`,o}function yk(p,o){let r=new Map(o.map((x)=>[x.id,x])),c=Lp,n=[];for(let x of p.edges){let a=document.createElementNS("http://www.w3.org/2000/svg","path");a.setAttribute("d",tT(x,c));let k=(x.fromId?r.get(x.fromId)?.status==="running":!1)||(x.toId?r.get(x.toId)?.status==="running":!1),_=["bp-edge"];if(k&&x.skipped!==!0)_.push("bp-edge-live");if(x.skipped===!0)_.push("bp-flow-edge-skipped");a.setAttribute("class",_.join(" ")),n.push(a)}vp.replaceChildren(...n)}function qT(p,o){let b=ea(p);Lp=mT(b);let r=JSON.stringify(["flow",Eb,o,Array.isArray(q)?q.map((a)=>[a.id,a.name]):null,Zk(p,Lp),b.items.map((a)=>{if(a.kind==="node"){let k=Lp.get(a.node.id)??{x:a.x,y:a.y};return["n",a.node.id,a.role,a.skipped,Math.round(k.x),Math.round(k.y)]}return["v",a.variant,a.text,a.skipped===!0,Math.round(a.x),Math.round(a.y)]}),b.edges.map((a)=>[a.kind,a.fromId??"",a.toId??"",Math.round(a.fromPos.x),Math.round(a.fromPos.y),Math.round(a.toPos.x),Math.round(a.toPos.y),a.skipped===!0])]);if(r===pb)return;pb=r;let{bounds:c}=b,n=Math.max(c.maxX+Tp,1),x=Math.max(c.maxY+Tp,1);eo.style.width=`${n}px`,eo.style.height=`${x}px`,vp.setAttribute("width",String(n)),vp.setAttribute("height",String(x)),vp.setAttribute("viewBox",`0 0 ${n} ${x}`),vp.style.display=b.items.length>0?"":"none",yk(b,p),Jp.replaceChildren();for(let a of b.items)if(a.kind==="node"){let k=Lp.get(a.node.id)??{x:a.x,y:a.y},_=Fk(a.node,k.x,k.y,o);if(_.classList.add("bp-flow-card"),_.dataset.flowRole=a.role,_.dataset.flowSkipped=a.skipped?"true":"false",a.skipped)_.classList.add("bp-flow-skipped");Jp.append(_)}else Jp.append(jT(a));bh()}function Zk(p,o){return p.map((b)=>{let r=o.get(b.id)??{x:Tp,y:Tp};return[b.id,b.numberLabel??null,b.title,b.prompt,b.parentId,b.status,b.pendingCount??0,b.waitingReason??null,b.agent??Wp,b.error??null,b.directory??null,b.description??"",b.lastNote??"",b.receiptCount??0,b.receiptKind??null,b.flag??0,b.hasRun===!0,b_(b),Mx(b),Array.isArray(b.versions)?b.versions.map((c)=>[c.number,c.current===!0,c.title??"",c.lastActiveAt??"",c.running===!0]):null,Math.round(r.x),Math.round(r.y)]})}function p_(p){let o=new Map(p.map((r)=>[r.id,r])),b=[...p].sort(PT);if(Wr==="横")return WT(b,o);return VT(b,o)}function Qk(p,o){let b=Ua.get(p.id);if(b)return b;let r=p.position;if(r&&Number.isFinite(r.x)&&Number.isFinite(r.y))return{x:r.x,y:r.y};let c=o.get(p.id);return c?{x:c.x,y:c.y}:{x:Tp,y:Tp}}function o_(p){let o=/^[Nn]?(\d+)$/.exec(String(p??"").trim());if(!o)return null;let b=Number(o[1]);return Number.isInteger(b)&&b>0?b:null}function BT(p){let o=[],b=new Map;for(let r of hr){if(Y&&(r.directory??Do)!==Y)continue;let c=(r.items??[]).filter((h)=>h.kind==="new");if(c.length===0)continue;let n=new Map(c.map((h)=>[h.key,h])),x=new Map,a=p.find((h)=>h.id===r.proposerNodeId),k=a?`${a.numberLabel??`N${a.number??0}`}「${a.title}」`:"提案节点",_=(h,i)=>{let O=x.get(h.key);if(O)return O;let g=null,E=k,w=(I)=>{let z=I?Lp.get(I.id):void 0;return z?{x:z.x,y:z.y}:null};if(h.after){let I=(r.items??[]).find((z)=>z.key===h.after);if(I&&I.kind==="new"&&n.has(I.key)){if(E=`方案项 ${I.key}${I.name?`「${I.name}」`:""}`,!i.has(h.key)){i.add(h.key);let z=_(n.get(I.key),i);g={x:z.x,y:z.y}}}else if(I){let z=I.nodeId?p.find((m)=>m.id===I.nodeId):void 0;if(g=w(z),z)E=`${z.numberLabel??`N${z.number??0}`}「${z.title}」`}else{let z=o_(h.after),m=z!==null?p.find((pp)=>pp.number===z):p.find((pp)=>pp.id===h.after);if(g=w(m),m)E=`${m.numberLabel??`N${m.number??0}`}「${m.title}」`}}if(!g){if(g=w(a),g)E=k}if(!g)g={x:Tp,y:Tp};let U=`${Math.round(g.x)},${Math.round(g.y)}`,G=b.get(U)??0;b.set(U,G+1);let R=Wr==="横"?{x:g.x+Rx,y:g.y+G*H0,parentLabel:E}:{x:g.x+G*(Pp+24),y:g.y+H0,parentLabel:E};return x.set(h.key,R),R};for(let h of c){let i=_(h,new Set);o.push({proposal:r,item:h,x:i.x,y:i.y,parentLabel:i.parentLabel})}}return o}function vT(p){let{proposal:o,item:b}=p,r=f("bp-node bp-proposal-ghost");r.dataset.proposalId=o.id,r.style.left=`${p.x}px`,r.style.top=`${p.y}px`,r.title=`方案 ${o.label??`F${o.number}`} 待确认：点击查看或编辑`;let c=f("bp-node-head"),x=`${b.numberLabel??(b.nodeNumber!==void 0?`N${b.nodeNumber}`:"")} ${b.name??b.key}`.trim(),a=N("bp-node-title",x);a.title=x;let k=N("bp-proposal-badge","方案待确认");c.append(a,k);let _=f("bp-node-status");_.append(N("bp-proposal-label",o.label??`F${o.number}`),N("bp-agent-badge",`[${b.type??Wp}]`));let h=f("bp-node-prompt",(b.description??"").trim()||"（无描述）"),i=f("bp-proposal-parent",`接在 ${p.parentLabel}`);return r.append(c,_,h,i),r}function qr(p){if(Ep)return;let o=(Array.isArray(oo)?oo.length:0)>1;if(Cb()){qT(p,o);return}let{placed:b}=p_(p);Lp=new Map(p.map((_)=>[_.id,Qk(_,b)]));let r=BT(p),c=JSON.stringify([o,Array.isArray(q)?q.map((_)=>[_.id,_.name]):null,Zk(p,Lp),r.map((_)=>[_.proposal.id,_.proposal.label??`F${_.proposal.number}`,_.item.key,_.item.numberLabel??null,_.item.name??"",_.item.type??"",_.item.description??"",_.parentLabel,Math.round(_.x),Math.round(_.y)])]);if(c===pb)return;pb=c;let n=0,x=0;for(let _ of[...Lp.values(),...r])n=Math.max(n,_.x+Pp),x=Math.max(x,_.y+$p);let a=Math.max(n+Tp,1),k=Math.max(x+Tp,1);eo.style.width=`${a}px`,eo.style.height=`${k}px`,vp.setAttribute("width",String(a)),vp.setAttribute("height",String(k)),vp.setAttribute("viewBox",`0 0 ${a} ${k}`),W0(p,Lp),Jp.replaceChildren();for(let _ of p){let h=Lp.get(_.id);if(!h)continue;Jp.append(Fk(_,h.x,h.y,o))}for(let _ of r)Jp.append(vT(_));bh()}function W0(p,o){if(Cb()){let x=$b();yk(ea(x),x);return}let b="http://www.w3.org/2000/svg",r=new Map(p.map((x)=>[x.id,x])),c=[],n=Wr==="横";for(let x of p){if(!x.parentId)continue;let a=o.get(x.parentId),k=o.get(x.id);if(!a||!k)continue;let _;if(n){let O=a.x+Pp,g=a.y+$p/2,E=k.x,w=k.y+$p/2,U=Math.max(40,Math.abs(E-O)),G=O+U*0.5,R=E-U*0.5;_=`M ${O} ${g} C ${G} ${g} ${R} ${w} ${E} ${w}`}else{let O=a.x+Pp/2,g=a.y+$p,E=k.x+Pp/2,w=k.y,U=g+(w-g)/2;_=`M ${O} ${g} V ${U} H ${E} V ${w}`}let h=document.createElementNS(b,"path");h.setAttribute("d",_);let i=x.status==="running"||r.get(x.parentId)?.status==="running";h.setAttribute("class",i?"bp-edge bp-edge-live":"bp-edge"),c.push(h)}vp.replaceChildren(...c)}function xr(){eo.style.transform=`translate(${zo}px, ${Io}px) scale(${rp})`;let p=ti*rp;Vp.style.backgroundSize=`${p}px ${p}px`,Vp.style.backgroundPosition=`${zo}px ${Io}px`,zn.textContent=`${Math.round(rp*100)}%`}function e1(p,o,b){let r=Math.min(Gk,Math.max(D0,p));if(Math.abs(r-rp)<0.0001)return;let c=(o-zo)/rp,n=(b-Io)/rp;rp=r,zo=o-c*rp,Io=b-n*rp,xr(),Uc()}function lr(){if(Cb()){let i=ea($b());if(i.items.length===0){zo=0,Io=0,rp=1,xr(),Uc();return}let{minX:O,minY:g,maxX:E,maxY:w}=i.bounds,U=E-O,G=w-g,R=Vp.getBoundingClientRect(),I=Math.max(R.width-Tp*2,50),z=Math.max(R.height-Tp*2,50);if(U<=I&&G<=z)rp=1;else rp=Math.min(1,Math.max(D0,Math.min(I/U,z/G)));zo=(R.width-U*rp)/2-O*rp,Io=(R.height-G*rp)/2-g*rp,xr(),Uc();return}let p=$b();if(p.length===0){zo=0,Io=0,rp=1,xr(),Uc();return}let{placed:o}=p_(p),b=1/0,r=1/0,c=-1/0,n=-1/0;for(let i of p){let O=Qk(i,o);b=Math.min(b,O.x),r=Math.min(r,O.y),c=Math.max(c,O.x+Pp),n=Math.max(n,O.y+$p)}let x=c-b,a=n-r,k=Vp.getBoundingClientRect(),_=Math.max(k.width-Tp*2,50),h=Math.max(k.height-Tp*2,50);if(x<=_&&a<=h)rp=1;else rp=Math.min(1,Math.max(D0,Math.min(_/x,h/a)));zo=(k.width-x*rp)/2-b*rp,Io=(k.height-a*rp)/2-r*rp,xr(),Uc()}async function Uc(){try{await Rc.storage.set($k,{x:Math.round(zo),y:Math.round(Io),zoom:Math.round(rp*1000)/1000})}catch{}}async function eT(){try{let p=await Rc.storage.get($k);if(!p||typeof p!=="object")return;let o=typeof p.x==="number"&&Number.isFinite(p.x)?p.x:0,b=typeof p.y==="number"&&Number.isFinite(p.y)?p.y:0,r=typeof p.zoom==="number"&&Number.isFinite(p.zoom)?p.zoom:1;zo=o,Io=b,rp=Math.min(Gk,Math.max(D0,r)),xr()}catch{}}function Yk(){Ko.classList.add("bp-interacting")}function ya(){Ko.classList.remove("bp-interacting"),Vp.classList.remove("bp-panning")}function p2(){Vp.addEventListener("pointerdown",(o)=>{if(o.button!==0)return;sr=!1;let b=o.target;if(!b)return;let r=b.closest("[data-node-id]");if(r){if(b.closest(".bp-node-drag")&&r.dataset.nodeId)o.preventDefault(),o2(r,r.dataset.nodeId,o);return}if(b===Vp||b===eo||b===Jp)Oo={pointerId:o.pointerId,startClientX:o.clientX,startClientY:o.clientY,originViewX:zo,originViewY:Io,moved:!1},Vp.classList.add("bp-panning"),Yk()}),window.addEventListener("pointermove",(o)=>{if(Ep){let b=(o.clientX-Ep.startClientX)/rp,r=(o.clientY-Ep.startClientY)/rp;if(!Ep.moved&&Math.hypot(b,r)<lf)return;Ep.moved=!0;let c=Math.round(Ep.originX+b),n=Math.round(Ep.originY+r),x={x:c,y:n};if(Cb())Qr.set(Ep.id,x);else Ua.set(Ep.id,x);if(Lp.set(Ep.id,x),Ep.card.style.left=`${c}px`,Ep.card.style.top=`${n}px`,$)W0($.nodes,Lp);return}if(Oo){let b=o.clientX-Oo.startClientX,r=o.clientY-Oo.startClientY;if(!Oo.moved&&Math.hypot(b,r)<lf)return;Oo.moved=!0,zo=Oo.originViewX+b,Io=Oo.originViewY+r,xr()}});let p=(o)=>{if(Ep&&Ep.pointerId===o.pointerId){let b=Ep;if(Ep=null,b.card.classList.remove("bp-dragging"),ya(),b.moved)if(sr=!0,Cb()){if($)W0($.nodes,Lp)}else{let r=Ua.get(b.id);if(r&&$)W0($.nodes,Lp),b2(b.id,r)}return}if(Oo&&Oo.pointerId===o.pointerId){let b=Oo;if(Oo=null,ya(),b.moved)sr=!0,Uc()}};window.addEventListener("pointerup",p),window.addEventListener("pointercancel",p)}function o2(p,o,b){let r=Lp.get(o);if(!r)return;Ep={id:o,card:p,pointerId:b.pointerId,startClientX:b.clientX,startClientY:b.clientY,originX:r.x,originY:r.y,moved:!1},p.classList.add("bp-dragging"),Yk()}async function b2(p,o){try{let b=await J("PATCH",`/nodes/${encodeURIComponent(p)}`,{position:o});if(b.status<200||b.status>=300)L(`节点位置保存失败：${l(b.json,b.status)}（画布上保留新位置）`)}catch(b){L(`节点位置保存失败：${t(b)}（画布上保留新位置）`)}}function Ax(p){return p.flag===1||p.flag===2?p.flag:0}function r2(p){return((Array.isArray(q)?q.find((r)=>r.id===p):null)?.name||p||Wp).trim().toUpperCase()}function Zb(p){if(p.numberLabel)return p.numberLabel;return typeof p.number==="number"&&p.number>0?`N${p.number}`:""}function b_(p){if(typeof p.versionCount==="number"&&Number.isFinite(p.versionCount)&&p.versionCount>=0)return Math.floor(p.versionCount);if(Array.isArray(p.versions))return p.versions.length;return p.hasRun===!0||p.sessionId?1:1}function Mx(p){if(typeof p.currentVersion==="number"&&Number.isFinite(p.currentVersion)&&p.currentVersion>=0)return Math.floor(p.currentVersion);let o=Array.isArray(p.versions)?p.versions.find((b)=>b&&b.current===!0):null;if(o&&typeof o.number==="number")return o.number;return b_(p)||1}function c2(p){let o=b_(p),b=Mx(p);return o>1||o>0&&b>o}function n2(p){if(p.status==="running")return{state:"run",word:"执行中",glyph:""};if(p.status==="waiting")return{state:"ask",word:"待批准",glyph:"!",title:p.waitingReason?`等待：${p.waitingReason}`:"等待批准或表单答复"};if(p.status==="error")return{state:"ask",word:"失败",glyph:"!",title:p.error??void 0};if(p.status==="idle"){if(p.hasRun!==!0)return{state:"idle",word:"等待指令",glyph:"−"};if(p.receiptKind==="answer")return{state:"ask",word:"待回答",glyph:"?"};if(p.receiptKind==="confirm")return{state:"ask",word:"待确认",glyph:"!",confirm:!0};return{state:"done",word:"完成",glyph:"✓"}}return{state:"idle",word:"空闲",glyph:"−"}}function Up(p,o,b,r){let c=P("",p);return c.innerHTML=o,c.title=b,c.setAttribute("aria-label",r),c}function Fk(p,o,b,r){let c=p.agent||Wp,n=n2(p),x=Ax(p),a=p.status==="running",k=p.status==="waiting",_=Mx(p),h=Zb(p),i=f("bp-node");if(i.dataset.nodeId=p.id,i.dataset.status=p.status,i.dataset.tone=n.state,i.dataset.flag=String(x),i.style.left=`${o}px`,i.style.top=`${b}px`,i.tabIndex=0,p.id===F)i.classList.add("bp-selected");let O=["nbrick",`o-${n.state}`,"ncompact","ntree","ndock"];if(n.state==="ask"&&!n.confirm)O.push("live");if(n.confirm)O.push("is-confirm");if(x>0)O.push("is-marked");if(x===2)O.push("is-marked-red");if(p.id===F)O.push("sel");let g=f(O.join(" ")),E=f("bhead"),w=document.createElement("i");w.className="num";let U=N("node-role-kind",r2(c));U.title=`节点类型：${c_(c)}`;let G=N("node-role-number",h);G.title=h,w.append(U,G);let R=N("node-tools");R.setAttribute("role","group"),R.setAttribute("aria-label","节点管理");let I=Up("node-switch",qi,"换类型","切换节点类型");I.dataset.action="switch-agent";let z=Up("node-delete",J0,"删除节点","删除节点");z.dataset.action="delete",R.append(I,z);let m=N("bname",p.title);m.title=p.title;let pp=N("node-actions");pp.setAttribute("role","group"),pp.setAttribute("aria-label","节点操作");let up=x===0?"标为黄色":x===1?"标为红色":"取消标记",Op=Up("node-mark"+(x>0?" is-on":""),x>0?vi:Bi,up,"标记节点");if(Op.dataset.action="flag",Op.setAttribute("aria-pressed",x>0?"true":"false"),pp.append(Op),c2(p)){let W=P(`v${_}`,"node-versions");W.dataset.action="versions",W.title="版本",W.setAttribute("aria-label","切换节点版本"),pp.append(W)}let np=Up("node-toggle",a?da:Fa,a?"停止节点":k?ia:p.status==="error"&&p.error?p.error:"启动节点",a?"停止节点":"启动节点");np.dataset.action=a?"stop":"run",pp.append(np),E.append(w,R,m,pp);let wp=f(`band s-${n.state}`),Q=f("cell rail node-status-mark");if(Q.title=n.title||n.word,n.state==="run")Q.innerHTML='<i class="ld ld-wave"><b></b><b></b><b></b></i>';else{let W=document.createElement("i");W.textContent=n.glyph,Q.append(W)}let B=f("cell txt"),X=(p.description??"").trim(),u=(p.lastNote??"").trim()||X||p.prompt.replace(/\s+/g," ").trim()||"（无任务描述）",gp=f("r1 r1-two");gp.title=u;let yp=N("r1-gap");yp.setAttribute("aria-hidden","true");let Ap=N("node-tree-status",n.word);if(p.receiptKind==="answer"||p.receiptKind==="confirm")Ap.classList.add("is-clickable"),Ap.setAttribute("role","button"),Ap.tabIndex=0,Ap.title=`${n.title?n.title+"；":""}点击去收件箱处理`,Ap.addEventListener("click",(W)=>{W.stopPropagation(),Qa()}),Ap.addEventListener("keydown",(W)=>{if(W.key==="Enter"||W.key===" ")W.preventDefault(),W.stopPropagation(),Qa()});else if(n.title)Ap.title=n.title;gp.append(yp,Ap,document.createTextNode(u)),B.append(gp),wp.append(Q,B),g.append(E,wp);let s=P("","bp-node-drag");s.title="按住拖动节点",s.setAttribute("aria-label","拖动节点");for(let W=0;W<6;W+=1)s.append(N("bp-node-drag-dot"));let y=f("bp-card-side"),v=Up("bp-card-side-btn",Ta,"在它后面新建子节点","在它后面新建子节点");v.dataset.action="add-child";let d=Up("bp-card-side-btn",ji,"删除节点（移入回收站）","删除节点");d.dataset.action="delete",y.append(v,d);let _p=Up("bp-card-bottom-add",Ta,"在它后面新建子节点","在它后面新建子节点");return _p.dataset.action="add-child",i.append(s,g,y,_p),i}function x2(p){if(p.status==="waiting"){let o=p.pendingCount??0,b=p.waitingReason?` · ${p.waitingReason}`:"";return`${mf.waiting}${o>0?` (${o})`:""}${b}`}return mf[p.status]??p.status}function cp(){let p=new Map(($?.nodes??[]).map((i)=>[i.id,i]));for(let i of Jp.querySelectorAll(".bp-node")){let O=i.dataset.nodeId??"",g=p.get(O);if(!g)continue;let E=g.status==="running",w=g.status==="waiting",U=i.querySelector(".bp-card-play, .node-toggle");if(U)U.innerHTML=E?da:Fa,U.dataset.action=E?"stop":"run",U.disabled=E?C.has(`stop:${O}`):C.has(`run:${O}`),U.title=E?"停止节点":w?ia:g.status==="error"&&g.error?g.error:"启动节点",U.setAttribute("aria-label",E?"停止节点":"启动节点");let G=i.querySelector(".node-mark");if(G){let I=Ax(g);G.disabled=C.has(`flag:${O}`),G.classList.toggle("is-on",I>0),G.dataset.flag=String(I),G.setAttribute("aria-pressed",I>0?"true":"false")}let R=i.querySelector(".node-switch");if(R)R.disabled=C.has(`agent:${O}`);for(let I of i.querySelectorAll('.node-delete, .bp-card-side-btn[data-action="delete"]'))I.disabled=C.has(`del:${O}`)}let o=F?p.get(F):void 0,b=o?.status==="running",r=o?.status==="waiting",c=o?so===o.id:!1,n=o?C.has(`edit:${o.id}`):!1;uc.textContent=o?.status==="error"?"重试":"运行",uc.disabled=!o||b||C.has(`run:${F}`),uc.title=r?ia:o?.status==="error"?"清除失败状态并重新发送节点任务":"",sn.disabled=!o||C.has(`run:${F??""}`),nx.disabled=!o||!b||C.has(`stop:${F}`),xx.disabled=!o||c||n,Fr.disabled=!o||C.has(`del:${F}`),ax.disabled=!c||n,_x.disabled=n,Xn.disabled=!o||C.has("say");let x=o?C.has(`model:${o.id}`):!1,a=Array.isArray(Np)&&Np.length>0,k=ir(Or(Xp.value));Xp.disabled=!o||x||!a,no.disabled=!o||x||!k||k.variants.length===0;let _=o?C.has(`agent:${o.id}`):!1;co.disabled=!o||_||!Array.isArray(q)||q.length===0;let h=C.has("start-all")||C.has("stop-all");if(Nn.disabled=h,Cn.disabled=h,ro)ro.disabled=h}function dk(){for(let p of Jp.querySelectorAll(".bp-node")){let o=p.dataset.nodeId===F;p.classList.toggle("bp-selected",o);let b=p.querySelector(".nbrick");if(b)b.classList.toggle("sel",o)}}function Ex(p){if(F===p)return;if(tr(),h_(),F=p,Y0="",F0=null,$o.value="",__(),k_(),Kn="",j0="",Ik=null,mo.hidden=!0,mo.textContent="",Xo.hidden=!1,Uo.replaceChildren(f("bp-msg-empty","加载消息中…")),dk(),ko(),cp(),!Vb||Ub!==null)dn(!0);if(!ab||Lo!==null)Jc(!0);zx(p),zh()}function yn(){if(F===null&&Xo.hidden)return;tr(),h_(),F=null,Y0="",F0=null,$o.value="",__(),k_(),Xo.hidden=!0,Uo.replaceChildren(),dk(),cp()}function ko(){let p=$?.nodes.find((h)=>h.id===F);if(!p){if(!F)Xo.hidden=!0;return}Xo.hidden=!1,I0.dataset.status=p.status;let o=p.numberLabel??(typeof p.number==="number"?`N${p.number}`:"");px.textContent=o||"N?",px.hidden=!o,Cc.textContent=p.title,Cc.title=o?`${o} ${p.title}`:p.title,Pa.textContent=x2(p);let b=c_(p.agent||Wp);Da.textContent=[o?`编号 ${o}`:"",`类型 ${b}`].filter(Boolean).join(" · ");let r=(p.description??"").trim();Ic.hidden=!r,Ic.textContent=r?`简介：${r}`:"",Ic.title=r;let c=(p.lastNote??"").trim();Pc.hidden=!c,Pc.textContent=c?`近况：${c}`:"",Pc.title=c;let n=p.directory??null;ox.textContent=n?`项目：${n}`:"项目：默认目录（未记录）",ox.title=n??"该节点创建时未记录目录（旧数据），按默认目录处理";let x=p.status==="error";if(kn.hidden=!x,x)Wa.textContent=p.error||"节点执行失败";let a=p.prompt.trim();Mn.textContent=a||"（无任务描述）",Mn.classList.toggle("bp-placeholder",!a);let k=so===p.id;if(!k&&so!==null)h_();if(Cc.hidden=k,Mn.hidden=k,hn.hidden=!k,k)Rn();if(Vo&&Vo.nodeId!==p.id)tr();let _=wh(p.id);if(Fr.textContent=_?"再点一次确认删除":"删除节点",Xr.hidden=!_,Vo!==null&&!_)tr();if(h2(p),g2(p),R2(p),Xh(p),Eh(p)){if(Yr!==p.id)k_()}else{let h=u0==="running"||u0==="waiting";if(Vr||Yr===p.id){if(Uh(),h)zx(p.id)}}u0=p.status,cp()}function Kc(p){return JSON.stringify([p.providerID,p.id])}function ir(p){if(!p||!Array.isArray(Np))return null;return Np.find((o)=>o.providerID===p.providerID&&o.id===p.id)??null}function r_(p){return`${p.providerID} / ${p.name||p.id}`}function lk(p){if(!p)return"默认模型";let o=ir(p),b=o?o.name||o.id:p.id;return p.variant?`${b} · ${p.variant}`:b}function Or(p){if(!p)return null;try{let o=JSON.parse(p);if(Array.isArray(o)&&typeof o[0]==="string"&&typeof o[1]==="string")return{providerID:o[0],id:o[1]}}catch{}return null}function a2(){if(Yb!==null)window.clearTimeout(Yb),Yb=null;N0=$x}function pa(){if(Yb!==null)return;let p=N0;Yb=window.setTimeout(()=>{if(Yb=null,Vb)return;dn(!0)},p),N0=Math.min(Pk,N0*2)}async function dn(p=!1){if(y1)return;if(Vb&&!p)return;if(Yb!==null)window.clearTimeout(Yb),Yb=null;y1=!0;try{let o=await J("GET","/models");if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.models)){let b=o.json.models;if(Np=b,Ub=null,b.length>0)Vb=!0,a2();else Vb=!1,pa()}else Np=null,Vb=!1,Ub=l(o.json??{},o.status),pa()}catch(o){Np=null,Vb=!1,Ub=t(o),pa()}finally{if(y1=!1,!xo.hidden)jk();if(!Xo.hidden)ko();if(!ao.hidden)Hh()}}async function tb(p=!1){if(L1)return;if(!p&&oo!==null)return;L1=!0;try{let o=await J("GET","/projects");if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.projects))oo=o.json.projects,V1=null;else V1=l(o.json??{},o.status)}catch(o){V1=t(o)}finally{if(L1=!1,ho(),!xo.hidden)tk(!0)}}function _2(){let p=[];if(Array.isArray(oo)){for(let b of oo)if(!p.includes(b.directory))p.push(b.directory)}let o=uo||Do;if(!p.includes(o))p.push(o);return p}function mk(p){if(Y&&p.includes(Y))return Y;let o=uo||Do;if(p.includes(o))return o;return p[0]??o}function tk(p=!1){if(!Dp)return;let o=Dp.value,b=_2();Dp.replaceChildren();for(let c of b){let n=document.createElement("option");n.value=c,n.textContent=`${Nb(c)} — ${c}`,n.title=c,Dp.append(n)}let r=p&&o&&b.includes(o)?o:mk(b);if(Dp.value=r,Dp.value!==r)Dp.value=b[0]??""}var mr={key:"",variant:""};function jk(){if(!Sp)return;let p=mr.key;Sp.replaceChildren();let o=document.createElement("option");o.value="";let b=Mp?.defaultModel??null;if(Array.isArray(Np)){o.textContent=b?`默认（${lk(b)}）`:"默认（跟随 OpenCode）",o.title=b?"使用设置里的默认模型":"不指定模型，由 OpenCode 决定",Sp.disabled=!1,Sp.append(o);for(let r of Np){let c=document.createElement("option");c.value=Kc(r),c.textContent=r_(r),c.title=`${r.providerID}/${r.id}`,Sp.append(c)}if(Sp.value=p,Sp.value!==p)Sp.value=""}else if(Ub!==null)o.textContent="模型列表加载失败（将使用默认模型）",Sp.disabled=!0,Sp.append(o),Sp.value="";else o.textContent="加载模型列表中…",Sp.disabled=!0,Sp.append(o),Sp.value="";qk(mr.variant)}function qk(p=""){if(!Fp)return;let o=Or(Sp.value),b=ir(o),r=b&&Array.isArray(b.variants)?b.variants:[];Fp.replaceChildren();let c=document.createElement("option");c.value="",c.textContent="默认",Fp.append(c);for(let n of r){let x=document.createElement("option");x.value=n.id,x.textContent=n.id,Fp.append(x)}if(p&&!r.some((n)=>n.id===p)){let n=document.createElement("option");n.value=p,n.textContent=p,Fp.append(n)}Fp.value=p,Fp.disabled=!o||!b||r.length===0}function ak(){let p=Mp?.defaultModel??null;mr={key:p?Kc(p):"",variant:p?.variant??""},jk()}function f2(){let p=Or(Sp.value);if(!p)return null;let o=Fp.value||void 0;return o?{...p,variant:o}:p}function k2(p){return JSON.stringify([p.id,p.model??null,Array.isArray(Np)?Np.map((o)=>[o.providerID,o.id,o.name,o.variants.map((b)=>b.id).join("|")]):null,Ub])}function Bk(p){let o=ir(Or(Xp.value)),b=o&&Array.isArray(o.variants)?o.variants:[];no.replaceChildren();let r=document.createElement("option");r.value="",r.textContent="默认",no.append(r);for(let c of b){let n=document.createElement("option");n.value=c.id,n.textContent=c.id,no.append(n)}if(p&&!b.some((c)=>c.id===p)){let c=document.createElement("option");c.value=p,c.textContent=p,no.append(c)}no.value=p}function h2(p){let o=p.model??null;if(bx.textContent=`当前模型：${lk(o)}`,bx.title=o?`${o.providerID}/${o.id}${o.variant?" · "+o.variant:""}`:"跟随 OpenCode 默认模型",C.has(`model:${p.id}`))return;let b=k2(p),r=o?Kc(o):"",c=o?.variant??"";if(b!==pk){pk=b,Xp.replaceChildren();let k=document.createElement("option");if(k.value="",k.textContent=Array.isArray(Np)?"默认模型":Ub!==null?"模型列表加载失败":"默认模型（加载中…）",Xp.append(k),Array.isArray(Np))for(let _ of Np){let h=document.createElement("option");h.value=Kc(_),h.textContent=r_(_),h.title=`${_.providerID}/${_.id}`,Xp.append(h)}if(o&&!ir(o)){let _=document.createElement("option");_.value=r,_.textContent=`${o.providerID} / ${o.id}`,Xp.append(_)}if(Xp.value=r,Xp.value!==r)Xp.value="";Bk(c)}let n=C.has(`model:${p.id}`),x=ir(Or(Xp.value)),a=x&&Array.isArray(x.variants)?x.variants:[];Xp.disabled=!Array.isArray(Np)||Np.length===0||n,no.disabled=n||!x||a.length===0}function i2(){let p=Or(Xp.value);if(!p)return null;let o=no.value||void 0;return o?{...p,variant:o}:p}async function _k(){let p=F;if(!p)return;let o=`model:${p}`;if(C.has(o))return;if(!Array.isArray(Np)){L("模型列表尚未加载，无法切换模型","error"),ko();return}let b=i2();C.add(o),cp();try{let r=await J("POST",`/nodes/${encodeURIComponent(p)}/model`,{model:b});if(r.status>=200&&r.status<300){let c=r.json?.node;if(c&&c.id===p&&$){let n=$.nodes.map((x)=>x.id===p?{...x,model:c.model??null}:x);Cp({nodes:n,liveCount:$.liveCount})}ap()}else L(`切换模型失败：${l(r.json??{},r.status)}`,"error")}catch(r){L(`切换模型失败：${t(r)}`,"error")}finally{C.delete(o),ko(),cp()}}function c_(p){let o=Array.isArray(q)?q.find((b)=>b.id===p):null;if(o&&o.name&&o.name!==p)return`${o.name} (${p})`;return p}function ln(p){return p.name&&p.name!==p.id?`${p.name} (${p.id})`:p.id}function T2(){if(Fb!==null)window.clearTimeout(Fb),Fb=null;C0=$x}function oa(){if(Fb!==null)return;let p=C0;Fb=window.setTimeout(()=>{if(Fb=null,ab)return;Jc(!0)},p),C0=Math.min(Pk,C0*2)}async function Jc(p=!1){if(Z1)return;if(ab&&!p)return;if(Fb!==null)window.clearTimeout(Fb),Fb=null;Z1=!0;try{let o=await J("GET","/agents");if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.agents)){let b=o.json.agents;if(q=b,Lo=null,b.length>0)ab=!0,T2();else ab=!1,oa()}else q=null,ab=!1,Lo=l(o.json??{},o.status),oa()}catch(o){q=null,ab=!1,Lo=t(o),oa()}finally{if(Z1=!1,!xo.hidden)vk();if(!Xo.hidden)ko();if(!ao.hidden)Hh()}}function n_(){return Mp?.defaultAgent?.trim()||Wp}var Zn=null;function vk(){if(!sp)return;sp.replaceChildren();let p=n_(),o=document.createElement("option");if(o.value="",o.textContent=`默认（${p}）`,o.title="使用设置里的默认节点类型",sp.append(o),Array.isArray(q)&&q.length>0){sp.disabled=!1;for(let r of q){let c=document.createElement("option");c.value=r.id,c.textContent=ln(r),c.title=`节点类型（OpenCode agent）：${r.id}`,sp.append(c)}let b=Zn===null?p:Zn;if(sp.value=b,sp.value!==b)sp.value=""}else if(Lo!==null)o.textContent=`节点类型列表加载失败（将使用默认 ${p}）`,sp.disabled=!0,sp.value="";else o.textContent="加载节点类型中…",sp.disabled=!0,sp.value=""}function fk(){Zn=null,vk()}function O2(){return sp.value||""}function S2(p){return JSON.stringify([p.id,p.agent??Wp,Array.isArray(q)?q.map((o)=>[o.id,o.name]):null,Lo])}function g2(p){let o=p.agent||Wp;if(rx.textContent=`当前类型：${c_(o)}`,rx.title=`节点类型（OpenCode agent）：${o}`,C.has(`agent:${p.id}`))return;let b=S2(p);if(b!==ok){if(ok=b,co.replaceChildren(),Array.isArray(q))for(let c of q){let n=document.createElement("option");n.value=c.id,n.textContent=ln(c),n.title=`节点类型（OpenCode agent）：${c.id}`,co.append(n)}if(!Array.isArray(q)||!q.some((c)=>c.id===o)){let c=document.createElement("option");c.value=o,c.textContent=Lo!==null&&!Array.isArray(q)?`${o}（类型列表加载失败）`:o,co.append(c)}}if(co.value!==o)co.value=o;let r=C.has(`agent:${p.id}`);co.disabled=r||!Array.isArray(q)||q.length===0}async function A2(){let p=F;if(!p)return;let o=`agent:${p}`;if(C.has(o))return;if(!Array.isArray(q)){L("节点类型列表尚未加载，无法切换","error"),ko();return}let b=co.value;C.add(o),cp();try{let r=await J("POST",`/nodes/${encodeURIComponent(p)}/agent`,{agent:b});if(r.status>=200&&r.status<300){let c=r.json?.node;if(c&&c.id===p&&$){let n=$.nodes.map((x)=>x.id===p?{...x,agent:c.agent??b}:x);Cp({nodes:n,liveCount:$.liveCount})}ap()}else L(`切换节点类型失败：${l(r.json??{},r.status)}`,"error")}catch(r){L(`切换节点类型失败：${t(r)}`,"error")}finally{C.delete(o),ko(),cp()}}function E2(p,o){let b=new Set([p]),r=!0;while(r){r=!1;for(let c of o){let n=c.parentId??null;if(n&&b.has(n)&&!b.has(c.id))b.add(c.id),r=!0}}return b}function U2(p){let o=$?.nodes??[],b=E2(p.id,o);return o.filter((r)=>!b.has(r.id)).slice().sort((r,c)=>{let n=typeof r.number==="number"?r.number:Number.MAX_SAFE_INTEGER,x=typeof c.number==="number"?c.number:Number.MAX_SAFE_INTEGER;return n-x||r.createdAt-c.createdAt})}function w2(p,o){return JSON.stringify([p.id,p.parentId??null,o.map((b)=>[b.id,Zb(b),b.title,b.directory??null])])}function R2(p){if(!zp)return;let o=p.parentId??"",b=o?$?.nodes.find((x)=>x.id===o)??null:null;cx.textContent=b?`接在谁后面：${Zb(b)}「${b.title}」`:"接在谁后面：无（独立节点）",cx.title=b?`${Zb(b)}「${b.title}」`:"独立根节点";let r=C.has(`parent:${p.id}`);if(zp.disabled=r,r)return;let c=U2(p),n=w2(p,c);if(n!==Kn){Kn=n,zp.replaceChildren();let x=document.createElement("option");x.value="",x.textContent="无（独立节点）",zp.append(x);for(let a of c){let k=document.createElement("option");k.value=a.id;let _=Zb(a);k.textContent=_?`${_}「${a.title}」`:`「${a.title}」`,k.title=`${_?_+" ":""}${a.title}${a.directory?` — ${a.directory}`:""}`,zp.append(k)}if(o&&!c.some((a)=>a.id===o)){let a=document.createElement("option");a.value=o,a.textContent=b?`${Zb(b)}「${b.title}」`:o,zp.append(a)}if(zp.value=o,zp.value!==o)zp.value=""}}async function G2(){let p=F;if(!p)return;let o=`parent:${p}`;if(C.has(o))return;let b=$?.nodes.find((c)=>c.id===p);if(!b)return;let r=zp.value||null;if((b.parentId??null)===r)return;C.add(o),mo.hidden=!0,mo.textContent="",zp.disabled=!0,cp();try{let c=await J("PATCH",`/nodes/${encodeURIComponent(p)}`,{parentId:r});if(c.status>=200&&c.status<300){let n=c.json?.node;if(n&&n.id===p&&$){let x=$.nodes.map((a)=>a.id===p?{...a,parentId:n.parentId??null}:a);Kn="",Cp({...$,nodes:x,liveCount:$.liveCount})}ap()}else mo.textContent=`修改父节点失败：${l(c.json??{},c.status)}`,mo.hidden=!1,zp.value=b.parentId??""}catch(c){mo.textContent=`修改父节点失败：${t(c)}`,mo.hidden=!1,zp.value=b.parentId??""}finally{C.delete(o),Kn="",ko(),cp()}}function ek(p){for(let o of Jp.querySelectorAll("[data-node-id]"))if(o.dataset.nodeId===p)return o;return null}async function $2(p){let o=`flag:${p}`;if(C.has(o))return;let b=$?.nodes.find((n)=>n.id===p);if(!b)return;let r=Ax(b),c=(r+1)%3;if(C.add(o),$){let n=$.nodes.map((x)=>x.id===p?{...x,flag:c}:x);Cp({...$,nodes:n})}cp();try{let n=await J("PATCH",`/nodes/${encodeURIComponent(p)}`,{flag:c});if(n.status>=200&&n.status<300){let x=n.json?.node;if(x&&$){let a=$.nodes.map((k)=>k.id===p?{...k,flag:Ax(x)}:k);Cp({...$,nodes:a})}ap()}else if(L(`标记失败：${l(n.json??{},n.status)}`,"error"),$){let x=$.nodes.map((a)=>a.id===p?{...a,flag:r}:a);Cp({...$,nodes:x})}}catch(n){if(L(`标记失败：${t(n)}`,"error"),$){let x=$.nodes.map((a)=>a.id===p?{...a,flag:r}:a);Cp({...$,nodes:x})}}finally{C.delete(o),cp()}}function ph(){if(!mp)return null;return ek(mp.nodeId)?.querySelector('[data-action="switch-agent"]')??null}function oh(p,o){let b=Ko.getBoundingClientRect(),r=o.getBoundingClientRect();p.style.visibility="hidden";let c=p.getBoundingClientRect(),n=r.left-b.left;n=Math.max(4,Math.min(n,Math.max(4,b.width-c.width-4)));let x=r.top-b.top-c.height-4;if(x<4)x=r.bottom-b.top+4;p.style.left=`${n}px`,p.style.top=`${x}px`,p.style.visibility=""}function bh(){if(!mp)return;let p=ph();if(!p){kr();return}oh(mp.el,p)}function rh(p){if(!mp)return;let o=p.target;if(o&&(mp.el.contains(o)||ph()?.contains(o)))return;kr()}function ch(p){if(p.key!=="Escape")return;p.preventDefault(),kr()}function kr(){if(!mp)return;mp.el.remove(),document.removeEventListener("pointerdown",rh,!0),document.removeEventListener("keydown",ch,!0),mp=null}function nh(p,o){let b=mp?.nodeId===p;if(kr(),b)return;let r=$?.nodes.find((x)=>x.id===p);if(!r)return;let c=f("bp-agent-menu");c.setAttribute("role","menu");let n=r.agent||Wp;if(!Array.isArray(q)||q.length===0){if(c.append(f("bp-agent-menu-empty",Lo?"类型列表加载失败":"加载类型列表中…")),!ab||Lo!==null)Jc(!0).then(()=>{if(mp&&mp.nodeId===p){let x=ek(p)?.querySelector('[data-action="switch-agent"]')??null;if(kr(),x)nh(p,x)}})}else for(let x of q){let a=P("","bp-agent-menu-item");if(a.setAttribute("role","menuitem"),a.dataset.agent=x.id,a.textContent=ln(x),x.id===n)a.classList.add("bp-active");a.disabled=C.has(`agent:${p}`),a.addEventListener("click",(k)=>{k.stopPropagation(),kr(),N2(p,x.id)}),c.append(a)}Ko.append(c),mp={nodeId:p,el:c},oh(c,o),document.addEventListener("pointerdown",rh,!0),document.addEventListener("keydown",ch,!0)}async function N2(p,o){let b=`agent:${p}`;if(C.has(b))return;let r=$?.nodes.find((c)=>c.id===p);if(!r)return;if((r.agent||Wp)===o)return;C.add(b),cp();try{let c=await J("POST",`/nodes/${encodeURIComponent(p)}/agent`,{agent:o});if(c.status>=200&&c.status<300){let n=c.json?.node;if(n&&n.id===p&&$){let x=$.nodes.map((a)=>a.id===p?{...a,agent:n.agent??o}:a);Cp({...$,nodes:x})}ap()}else L(`切换节点类型失败：${l(c.json??{},c.status)}`,"error")}catch(c){L(`切换节点类型失败：${t(c)}`,"error")}finally{if(C.delete(b),F===p)ko();cp()}}function C2(p){if(!p)return;if(window.clearTimeout(bk),rn)rn.remove();let o=f("bp-soft-note",p);rn=o,Ko.append(o),bk=window.setTimeout(()=>{if(rn===o)rn=null;o.remove()},4300)}function xh(p){if(p===void 0||p===null||p==="")return"";let o=typeof p==="number"?new Date(p):new Date(String(p));if(Number.isNaN(o.getTime()))return"";let b=(c)=>String(c).padStart(2,"0");return`${o.getFullYear()===new Date().getFullYear()?"":`${o.getFullYear()}-`}${b(o.getMonth()+1)}-${b(o.getDate())} ${b(o.getHours())}:${b(o.getMinutes())}`}function u2(p,o=Date.now()){if(p===void 0||p===null||p==="")return"";let b=typeof p==="number"?p:new Date(String(p)).getTime();if(!b||Number.isNaN(b))return"";let r=Math.round((o-b)/60000);if(r<2)return"刚才";if(r<60)return`${r} 分钟前`;if(r<1440)return`${Math.round(r/60)} 小时前`;return xh(b)}function ah(p){if(!p||typeof p!=="object")return null;let o=p,b=Number(o.number);if(!Number.isFinite(b)||b<=0)return null;return{number:Math.floor(b),sessionId:typeof o.sessionId==="string"?o.sessionId:null,createdAt:o.createdAt,lastActiveAt:o.lastActiveAt,title:typeof o.title==="string"?o.title:void 0,current:o.current===!0,running:o.running===!0||o.inBackground===!0}}function _h(p){let b=[...Array.isArray(p.versions)?p.versions.map(ah).filter((r)=>r!==null):[]].sort((r,c)=>r.number-c.number);if(b.length===0)return[{number:1,sessionId:p.sessionId,createdAt:p.createdAt,title:p.title,current:!0}];if(!b.some((r)=>r.current)){let r=Mx(p),c=b.find((n)=>n.number===r);if(c)c.current=!0;else{let n=r>b.length?r:b.length+1;b.push({number:n,title:p.title,current:!0,fresh:!0})}}return b}function V0(p,o,b){let r=p.map(ah).filter((c)=>c!==null).sort((c,n)=>c.number-n.number);if(r.length===0)return b?_h(b):[];if(!r.some((c)=>c.current)){let c=typeof o==="number"&&o>0?Math.floor(o):r.length,n=r.find((x)=>x.number===c);if(n)n.current=!0;else{let x=c>r.length?c:r.length+1;r.push({number:x,title:b?.title,current:!0,fresh:!0})}}return r}function s2(p,o,b){let r=p-o,c=Math.min(Math.abs(r),tf+1);if(r===0)return{top:0,height:b,scale:1,opacity:1,z:20,at:"mid"};let n=W1-jf,x=1-c*_T,a=Math.abs(r)>tf?0:1-(c-1)*fT;if(r<0)return{top:-qf-jf-c*n,height:W1,scale:x,opacity:a,z:20-c,at:"up"};return{top:b+qf+(c-1)*n,height:W1,scale:x,opacity:a,z:20-c,at:"down"}}function Vc(p){if(!p.msg){if(p.msgEl)p.msgEl.remove(),p.msgEl=null;return}if(!p.msgEl)p.msgEl=document.createElement("p"),p.msgEl.className="bp-vs-msg",p.msgEl.setAttribute("role","alert"),p.stack.append(p.msgEl);p.msgEl.textContent=p.msg,p.msgEl.style.top=`${Math.max(84,$p)+8}px`}function x_(p){let o=Math.max(84,$p),b=Math.max(0,Math.min(p.versions.length-1,p.focus));p.focus=b,p.cardEls.forEach(({el:x,card:a,index:k})=>{let _=p.opened&&!p.closing?s2(k,b,o):{top:0,height:o,scale:1,opacity:k===b?1:0,z:k===b?20:10,at:k===b?"mid":"up"},h=k-b;x.dataset.at=_.at,x.style.top=`${_.top}px`,x.style.height=`${_.height}px`,x.style.transform=`scale(${_.scale})`,x.style.opacity=String(_.opacity),x.style.zIndex=String(_.z),x.style.transitionDelay=p.opened&&!p.closing?"0s":`${Math.min(Math.abs(h),3)*0.03}s`,x.style.pointerEvents=_.opacity?"auto":"none";let i=k===b,O=p.metaEls.get(k);if(O){if(O.hidden=!i,i){let g=a.fresh?"":a.lastActiveAt?`最后动 ${u2(a.lastActiveAt)}`:"",E=a.current?"图上现在用的就是这一版":a.fresh?"":"停在这里一会儿就切到这一版";O.textContent=[g,E].filter(Boolean).join(" · ")}}});let r=p.rail.querySelectorAll("button");if(r[0])r[0].disabled=b<=0;if(r[1])r[1].disabled=b>=p.versions.length-1;let c=p.rail.querySelector("b");if(c)c.textContent=`${b+1} / ${p.versions.length}`;p.rail.querySelectorAll(".bp-vs-dots > i").forEach((x,a)=>{if(a===b)x.setAttribute("data-on","");else x.removeAttribute("data-on")}),Vc(p)}function M2(p){p.rail.replaceChildren();let o=P("↑","");o.type="button",o.title="上一张",o.setAttribute("aria-label","上一张"),o.addEventListener("click",(x)=>{x.stopPropagation(),Qn(p,-1)});let b=document.createElement("b"),r=P("↓","");r.type="button",r.title="下一张",r.setAttribute("aria-label","下一张"),r.addEventListener("click",(x)=>{x.stopPropagation(),Qn(p,1)});let c=N("bp-vs-dots");c.setAttribute("aria-hidden","true"),p.versions.forEach((x,a)=>{let k=document.createElement("i");if(a===p.focus)k.setAttribute("data-on","");k.addEventListener("click",(_)=>{_.stopPropagation(),a_(p,a)}),c.append(k)});let n=document.createElement("small");n.append(N("","滚轮或 ↑↓ 翻"),N("","Esc 收起")),p.rail.append(o,b,r,c,n)}function Xx(p){for(let o of p.cardEls)o.el.remove();p.cardEls=[],p.metaEls.clear(),p.versions.forEach((o,b)=>{let r=f("bp-vs-card"+(o.current?" is-current":"")+(o.fresh?" is-fresh":""));if(r.setAttribute("role","button"),r.setAttribute("aria-label",`第 ${o.number} 版`),o.current)r.setAttribute("aria-current","true");let c=f("bp-vs-head"),n=document.createElement("i");n.textContent=`v${o.number}`;let x=N("",o.fresh?"当前会话尚未开始":xh(o.createdAt??o.lastActiveAt));if(x.title=x.textContent??"",c.append(n,x),o.current){let _=document.createElement("em");_.textContent="正在用",c.append(_)}else if(o.running){let _=document.createElement("em");_.className="is-run",_.textContent="在后台跑",c.append(_)}let a=document.createElement("b");a.className="bp-vs-title",a.textContent=o.fresh?p.nodeTitle||`第 ${o.number} 版`:o.title||`第 ${o.number} 版的对话`,a.title=a.textContent;let k=document.createElement("p");k.className="bp-vs-meta",k.hidden=!0,r.append(c,a,k),r.addEventListener("click",(_)=>{if(_.stopPropagation(),p.focus!==b)a_(p,b);else if(o.fresh)Za(p)}),p.cardEls.push({el:r,card:o,index:b}),p.metaEls.set(b,k),p.stack.insertBefore(r,p.rail)}),M2(p),x_(p)}function Ux(p){if(window.clearTimeout(p.switchTimer),!p.opened||p.closing)return;let o=p.versions[p.focus];if(!o||o.fresh)return;if(o.current||p.used===o.number)return;p.switchTimer=window.setTimeout(()=>{if(Ip!==p||p.closing)return;fh(p,o)},kT)}function a_(p,o){let b=Math.max(0,Math.min(p.versions.length-1,o));if(b===p.focus){let c=p.versions[p.focus];if(c&&c.fresh)Za(p);else Ux(p);return}p.focus=b,x_(p);let r=p.versions[p.focus];if(r&&r.fresh)Za(p);else Ux(p)}function Qn(p,o){a_(p,p.focus+o)}function fh(p,o){let b=p.switchChain.catch(()=>{return}).then(async()=>{if(Ip!==p)return;if(p.used===o.number)return;p.msg="",Vc(p);try{let r=await J("POST",`/nodes/${encodeURIComponent(p.nodeId)}/versions/switch`,{number:o.number});if(Ip!==p)return;if(r.status>=200&&r.status<300){p.used=o.number,p.versions=p.versions.map((n)=>({...n,current:n.number===o.number,fresh:n.number===o.number?!1:n.fresh}));let c=p.versions.findIndex((n)=>n.number===o.number);if(c>=0)p.focus=c;if($){let n=$.nodes.map((x)=>x.id===p.nodeId?{...x,currentVersion:o.number,sessionId:o.sessionId??x.sessionId,versions:p.versions.map((a)=>({...a}))}:x);Cp({...$,nodes:n})}C2(`${p.nodeTitle} 换成了第 ${o.number} 版`),Xx(p),ap()}else p.msg=`切换版本失败：${l(r.json??{},r.status)}`,Vc(p)}catch(r){p.msg=`切换版本失败：${t(r)}`,Vc(p)}});return p.switchChain=b.catch(()=>{return}),b}async function Za(p){if(p.creating||p.closing)return;let o=p.versions[p.focus];if(!o||!o.fresh)return;p.creating=!0,window.clearTimeout(p.switchTimer);try{let b=await J("POST",`/nodes/${encodeURIComponent(p.nodeId)}/versions`,{});if(Ip!==p)return;if(b.status>=200&&b.status<300){let r=$?.nodes.find((a)=>a.id===p.nodeId),c=b.json??{},n=null,x;if(Array.isArray(c.versions))x=typeof c.currentVersion==="number"?c.currentVersion:void 0,n=V0(c.versions,x,r);else if(c.node&&Array.isArray(c.node.versions))x=typeof c.node.currentVersion==="number"?c.node.currentVersion:void 0,n=V0(c.node.versions,x,r);if(!n){let a=await J("GET",`/nodes/${encodeURIComponent(p.nodeId)}/versions`);if(a.status>=200&&a.status<300&&a.json&&Array.isArray(a.json.versions))x=typeof a.json.currentVersion==="number"?a.json.currentVersion:x,n=V0(a.json.versions,x,r)}if(n&&n.length>0){p.versions=n;let a=n.find((_)=>_.current);p.used=a?.number??null;let k=n.findIndex((_)=>_.current===!0);p.focus=k>=0?k:Math.max(0,n.findIndex((_)=>_.number===o.number))}else{p.versions=p.versions.map((k)=>k.number===o.number?{...k,fresh:!1,current:!0}:{...k,current:!1,fresh:k.fresh});let a=p.versions.findIndex((k)=>k.number===o.number);p.focus=a>=0?a:p.focus,p.used=o.number}p.msg="",Xx(p),ap()}else p.msg=`新建版本失败：${l(b.json??{},b.status)}`,Vc(p)}catch(b){p.msg=`新建版本失败：${t(b)}`,Vc(p)}finally{p.creating=!1}}function kh(p){if(window.clearTimeout(p.switchTimer),document.removeEventListener("keydown",hh,!0),p.root.remove(),Ip===p)Ip=null}function hh(p){let o=Ip;if(!o)return;if(p.key==="Escape")p.preventDefault(),p.stopPropagation(),wx();else if(p.key==="ArrowUp")p.preventDefault(),p.stopPropagation(),Qn(o,-1);else if(p.key==="ArrowDown")p.preventDefault(),p.stopPropagation(),Qn(o,1)}function wx(p=!1){let o=Ip;if(!o)return Promise.resolve();if(o.closing)return o.switchChain.catch(()=>{return});o.closing=!0,window.clearTimeout(o.switchTimer);let b=()=>{o.root.dataset.closing="",delete o.root.dataset.open;let c=typeof window.matchMedia==="function"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;window.setTimeout(()=>{if(Ip===o)kh(o)},p||c?0:260)};if(p)return b(),Promise.resolve();let r=o.versions[o.focus];if(r&&!r.fresh&&!r.current)return fh(o,r).finally(b);return o.switchChain.catch(()=>{return}).finally(b)}async function X2(p){try{let o=await J("GET",`/nodes/${encodeURIComponent(p.nodeId)}/versions`);if(Ip!==p||p.closing)return;if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.versions)){let b=$?.nodes.find((n)=>n.id===p.nodeId),r=typeof o.json.currentVersion==="number"?o.json.currentVersion:void 0,c=V0(o.json.versions,r,b);if(c.length>0){p.versions=c;let n=c.find((a)=>a.current);p.used=n&&!n.fresh?n.number:null;let x=c.findIndex((a)=>a.current===!0);if(p.focus=x>=0?x:0,!p.closing)Xx(p),Ux(p)}}}catch{}}function z2(p){if(Ip&&Ip.nodeId===p){wx();return}if(Ip)kh(Ip);let o=$?.nodes.find((O)=>O.id===p),b=Lp.get(p);if(!o||!b)return;kr();let r=Math.max(84,$p),c=f("bp-vs"),n=f("bp-vs-dim");n.addEventListener("pointerdown",(O)=>{O.stopPropagation(),wx()});let x=f("bp-vs-stack");x.tabIndex=-1,x.setAttribute("role","dialog"),x.setAttribute("aria-modal","true"),x.setAttribute("aria-label",`${o.title} 的版本`),x.style.left=`${b.x}px`,x.style.top=`${b.y}px`,x.style.width=`${Pp}px`,x.style.height=`${r}px`,x.addEventListener("pointerdown",(O)=>O.stopPropagation()),x.addEventListener("click",(O)=>O.stopPropagation());let a=f("bp-vs-rail");a.style.left=`${Pp+12}px`;let k=_h(o),_=Math.max(0,k.findIndex((O)=>O.current===!0)),h={nodeId:p,nodeTitle:o.title,root:c,stack:x,rail:a,msgEl:null,versions:k,focus:_,opened:!1,closing:!1,msg:"",used:k[_]&&!k[_].fresh?k[_].number:null,creating:!1,wheelAcc:0,wheelAt:0,switchTimer:0,switchChain:Promise.resolve(),cardEls:[],metaEls:new Map};Ip=h,x.addEventListener("wheel",(O)=>{O.preventDefault(),O.stopPropagation();let g=performance.now();if(g-h.wheelAt<140)return;if(h.wheelAcc+=O.deltaY,Math.abs(h.wheelAcc)>=40)Qn(h,h.wheelAcc>0?1:-1),h.wheelAcc=0,h.wheelAt=g},{passive:!1}),c.append(n,x),c.addEventListener("wheel",(O)=>{O.preventDefault(),O.stopPropagation()},{passive:!1}),x.append(a),eo.append(c),Xx(h),document.addEventListener("keydown",hh,!0);try{x.focus({preventScroll:!0})}catch{x.focus()}let i=typeof requestAnimationFrame==="function"?requestAnimationFrame:(O)=>window.setTimeout(()=>O(Date.now()),16);i(()=>i(()=>{if(Ip!==h)return;h.opened=!0,c.dataset.open="",c.removeAttribute("data-closing"),x_(h),Ux(h)})),X2(h)}function __(){if(xb=[],Gx=null,m0="",Bo)Bo.replaceChildren(),Bo.hidden=!0}function I2(){if(xb.length===0&&m0===""&&Gx===null)return;__()}async function ih(p){let o;try{o=await J("GET",`/nodes/${encodeURIComponent(p)}/pending`)}catch(b){Pn(`服务不可用：${t(b)}`);return}if(F!==p)return;if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.pending))xb=o.json.pending,Gx=p,Th();else if(o.status!==404)L(`读取待办失败：${l(o.json??{},o.status)}`,"error")}function Th(){let p=JSON.stringify(xb);if(p===m0)return;if(m0=p,Bo.replaceChildren(),Bo.hidden=xb.length===0,xb.length===0)return;Bo.append(f("bp-pending-title",`待处理（${xb.length}）`));let o=Gx;for(let b of xb)Bo.append(b.kind==="permission"?Sh(b,o):Ah(b,o))}function Oh(p,o){return`${p??""}::${o}`}function Sh(p,o){let b=f("bp-pending-card");b.dataset.pendingKind="permission",b.dataset.pendingId=p.id;let r=f("bp-pending-head");if(r.append(N("bp-pending-kind","权限请求"),N("bp-pending-action",p.action||"unknown")),b.append(r),p.message)b.append(f("bp-pending-msg",p.message));let c=Array.isArray(p.resources)?p.resources:[];if(c.length>0){let _=f("bp-pending-resources");for(let h of c)_.append(f("bp-pending-resource",String(h)));b.append(_)}let n=f("bp-pending-actions"),x=P("批准 (once)","bp-btn bp-btn-primary bp-sm");x.addEventListener("click",()=>void Wn(p,{decision:"once"},{nodeId:o}));let a=P("总是允许 (always)","bp-btn bp-sm");a.addEventListener("click",()=>void Wn(p,{decision:"always"},{nodeId:o}));let k=P("拒绝 (reject)","bp-btn bp-btn-danger bp-sm");return k.addEventListener("click",()=>void Wn(p,{decision:"reject"},{nodeId:o})),n.append(x,a,k),b.append(n),b}function kk(p){if(p===void 0||p===null)return"";if(Array.isArray(p))return p.map(String).join(",");return String(p)}function f_(p,o){if(p.hidden)return!1;if(!Array.isArray(p.when)||p.when.length===0)return!0;for(let b of p.when){if(!b||typeof b.key!=="string")continue;let r=kk(o[b.key])===kk(b.value);if(b.op==="eq"&&!r)return!1;if(b.op==="neq"&&r)return!1}return!0}function gh(p){let o={};for(let b of p)o[b.field.key]=b.read();return o}function P2(p,o){if(p.type==="boolean")return o.checked;if(p.type==="multiselect")return Array.from(o.selectedOptions).map((r)=>r.value);return o.value}function W2(p,o,b,r){let c=f("bp-form-field");c.dataset.fieldKey=o.key;let n=o.title||o.key,x=b[o.key]!==void 0?b[o.key]:o.default;if(o.type==="external"){if(c.append(f("bp-form-label",`${n}（外部内容，无需填写）`)),o.description)c.append(f("bp-form-desc",o.description));if(typeof o.url==="string"&&o.url){let h=document.createElement("a");h.href=o.url,h.target="_blank",h.rel="noreferrer",h.textContent=o.url,h.className="bp-form-link",c.append(h)}return null}let a;if(o.type==="boolean"){let h=document.createElement("label");h.className="bp-form-check";let i=document.createElement("input");if(i.type="checkbox",i.checked=x===!0,h.append(i,N("",n)),c.append(h),o.description)c.append(f("bp-form-desc",o.description));a=i}else{let h=document.createElement("label");if(h.className="bp-form-label",h.textContent=`${n}${o.required?" *":""}`,c.append(h),o.type==="string"&&Array.isArray(o.options)&&o.options.length>0){let i=document.createElement("select");i.className="bp-input";let O=document.createElement("option");O.value="",O.textContent=o.required?"请选择…":"（不填写）",i.append(O);for(let E of o.options){let w=document.createElement("option");if(w.value=String(E.value),w.textContent=E.label||E.value,E.description)w.title=E.description;i.append(w)}let g=typeof x==="string"?x:"";if(i.value=g,i.value!==g)i.value="";a=i}else if(o.type==="multiselect"){let i=document.createElement("select");i.className="bp-input",i.multiple=!0;let O=Array.isArray(o.options)?o.options:[];i.size=Math.min(Math.max(O.length,2),5);let g=new Set(Array.isArray(x)?x.map(String):[]);for(let E of O){let w=document.createElement("option");if(w.value=String(E.value),w.textContent=E.label||E.value,E.description)w.title=E.description;w.selected=g.has(String(E.value)),i.append(w)}a=i}else if(o.type==="number"||o.type==="integer"){let i=document.createElement("input");if(i.type="number",i.className="bp-input",i.step=o.type==="integer"?"1":"any",typeof o.minimum==="number")i.min=String(o.minimum);if(typeof o.maximum==="number")i.max=String(o.maximum);i.value=typeof x==="number"||typeof x==="string"?String(x):"",a=i}else{let i=document.createElement("input");if(i.type=o.format==="email"?"email":o.format==="uri"?"url":o.format==="date"?"date":o.format==="date-time"?"datetime-local":"text",i.className="bp-input",o.placeholder)i.placeholder=o.placeholder;if(typeof o.minLength==="number")i.minLength=o.minLength;if(typeof o.maxLength==="number")i.maxLength=o.maxLength;i.value=typeof x==="string"?x:"",a=i}if(c.append(a),o.description)c.append(f("bp-form-desc",o.description))}let k;k={field:o,wrap:c,read:()=>P2(o,a)};let _=()=>{let h=t0.get(p)??{};h[o.key]=k.read(),t0.set(p,h);let i={};for(let O of r)i[O.field.key]=O.read();i[o.key]=k.read();for(let O of r)O.wrap.hidden=!f_(O.field,i)};return a.addEventListener("input",_),a.addEventListener("change",_),r.push(k),k}function V2(p){let o={},b=gh(p);for(let r of p){let c=r.field;if(!f_(c,b))continue;let n=c.title||c.key,x=b[c.key];if(c.type==="string"){let a=typeof x==="string"?x:x===void 0||x===null?"":String(x);if(a===""){if(c.required)return{answer:o,error:`请填写「${n}」`};continue}o[c.key]=a}else if(c.type==="number"||c.type==="integer"){let a=typeof x==="string"?x.trim():x===void 0||x===null?"":String(x);if(a===""){if(c.required)return{answer:o,error:`请填写「${n}」`};continue}let k=Number(a);if(!Number.isFinite(k))return{answer:o,error:`「${n}」必须是数字`};if(c.type==="integer"&&!Number.isInteger(k))return{answer:o,error:`「${n}」必须是整数`};o[c.key]=k}else if(c.type==="boolean")o[c.key]=x===!0;else if(c.type==="multiselect"){let a=Array.isArray(x)?x.map(String):[];if(a.length===0){if(c.required)return{answer:o,error:`请至少选择一项「${n}」`};continue}o[c.key]=a}else if(typeof x==="string"&&x!=="")o[c.key]=x;else if(c.required)return{answer:o,error:`请填写「${n}」`}}return{answer:o}}function Ah(p,o){let b=p.form??{id:p.id,title:p.title??"",fields:[]},r=b.title||p.title||p.id,c=f("bp-pending-card");c.dataset.pendingKind="form",c.dataset.pendingId=p.id;let n=f("bp-pending-head");n.append(N("bp-pending-kind","表单"),N("bp-pending-action",r)),c.append(n);let x=Oh(o,p.id),a=t0.get(x)??{},k=[],_=f("bp-form-fields"),h=Array.isArray(b.fields)?b.fields:[];for(let w of h){if(!w||typeof w.key!=="string"||w.hidden)continue;let U=W2(x,w,a,k);if(U)_.append(U.wrap)}if(k.length===0)_.append(f("bp-form-desc","这个表单没有可填写的字段，可直接提交。"));let i=gh(k);for(let w of k)w.wrap.hidden=!f_(w.field,i);c.append(_);let O=f("bp-pending-actions"),g=P("提交","bp-btn bp-btn-primary bp-sm");g.addEventListener("click",()=>{let w=V2(k);if(w.error){let U=`表单「${r}」：${w.error}`;if(o&&!ep.hidden)po(U);else L(U,"error");return}Wn(p,{body:{answer:w.answer}},{nodeId:o})});let E=P("取消表单","bp-btn bp-sm");return E.addEventListener("click",()=>void Wn(p,{cancel:!0},{nodeId:o})),O.append(g,E),c.append(O),c}function hk(p,o,b){for(let r of[Bo,Pr]){if(!r)continue;for(let c of r.querySelectorAll(".bp-pending-card")){if(c.dataset.pendingKind!==p||c.dataset.pendingId!==o)continue;for(let n of c.querySelectorAll("button, input, select"))n.disabled=b;c.classList.toggle("bp-pending-busy",b)}}}async function Wn(p,o,b={}){let r=b.nodeId!==void 0?b.nodeId:F;if(!r)return;let c=`reply:${p.kind}:${p.id}`;if(C.has(c))return;C.add(c),hk(p.kind,p.id,!0);let n={kind:p.kind,id:p.id,...o};try{let x=await J("POST",`/nodes/${encodeURIComponent(r)}/reply`,n);if(x.status>=200&&x.status<300){if(F===r){if(xb=xb.filter((k)=>!(k.kind===p.kind&&k.id===p.id)),Th(),$?.nodes.find((k)=>k.id===r))ko()}if(!ep.hidden)Hb=Hb.filter((a)=>!(a.nodeId===r&&a.kind===p.kind&&a.id===p.id)),Wx(),po(null);t0.delete(Oh(r,p.id)),ap()}else{let a=`提交失败：${l(x.json??{},x.status)}`;if(!ep.hidden)po(a);else L(a,"error")}}catch(x){let a=`提交失败：${t(x)}`;if(!ep.hidden)po(a);else L(a,"error")}finally{C.delete(c),hk(p.kind,p.id,!1),cp()}}function Eh(p){return p.status==="running"||p.status==="waiting"||(p.pendingCount??0)>0}function k_(){if(Vr=null,Yr=null,B0="",u0=null,dp)dp.hidden=!0,dp.scrollTop=0;if(wb)wb.replaceChildren();if(Rb)Rb.textContent="",Rb.classList.remove("bp-placeholder-text");if(dr)dr.textContent="";if(fb)fb.hidden=!0}function Uh(){if(Vr=null,Yr=null,B0="",dp)dp.hidden=!0;if(wb)wb.replaceChildren();if(Rb)Rb.textContent="",Rb.classList.remove("bp-placeholder-text");if(dr)dr.textContent="";if(fb)fb.hidden=!0}async function L2(){if(!y0||Q1)return;let p=F;if(!p)return;let o=$?.nodes.find((b)=>b.id===p);if(!o||!Eh(o)){if(Vr||Yr)Uh();return}Q1=!0;try{let b;try{b=await J("GET",`/nodes/${encodeURIComponent(p)}/live`)}catch{return}if(F!==p)return;if(b.status>=200&&b.status<300&&b.json&&typeof b.json==="object"){if(Vr=b.json,Yr=p,K2(),Vr.status==="idle"&&o.status!=="idle")ap()}}finally{Q1=!1}}function K2(){let p=Vr,o=Yr;if(!p||!o||F!==o)return;let b=p.current??{text:"",reasoning:"",tools:[]},r=Array.isArray(b.tools)?b.tools:[],c=typeof b.text==="string"?b.text:"",n=typeof b.reasoning==="string"?b.reasoning:"",x=typeof p.status==="string"?p.status:"";dp.hidden=!1,Ka.textContent=x==="waiting"?"实时输出（等待批准/答复）":"实时输出";let a=JSON.stringify([o,x,c,n,r.map((h)=>[h.name,h.state,h.detail??""])]);if(a===B0)return;let k=dp.scrollHeight-dp.scrollTop-dp.clientHeight<48;B0=a,wb.hidden=r.length===0,wb.replaceChildren();for(let h of r){let i=f("bp-liveout-tool");i.dataset.state=h.state;let O=h.name||"tool";i.textContent=`[tool] ${O} ${h.state}${h.detail?" · "+h.detail:""}`,i.title=i.textContent,wb.append(i)}fb.hidden=n==="",dr.textContent=n;let _=!c&&r.length===0&&!n;if(Rb.textContent=_?"等待模型输出…":c,Rb.classList.toggle("bp-placeholder-text",_),k)dp.scrollTop=dp.scrollHeight}async function zx(p){let o;try{o=await J("GET",`/nodes/${encodeURIComponent(p)}/messages`)}catch(b){Pn(`服务不可用：${t(b)}`);return}if(F!==p)return;if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.messages))ik(p,o.json.messages);else if(o.status===400&&o.json?.error==="no-session")ik(p,[]);else if(o.status!==404)L(`读取消息失败：${l(o.json??{},o.status)}`,"error")}function ik(p,o){let b=JSON.stringify(o),r=F0===p;if(r&&b===Y0)return;let c=!r||Uo.scrollHeight-Uo.scrollTop-Uo.clientHeight<48;if(Y0=b,F0=p,Uo.replaceChildren(),o.length===0){Uo.append(f("bp-msg-empty","还没有消息。点击「运行」让节点开始工作，或在下方发送消息。"));return}for(let n of o)Uo.append(H2(n));if(c)Uo.scrollTop=Uo.scrollHeight}function H2(p){let o=p.role==="user"||p.role==="assistant"?p.role:"other",b=f(`bp-msg bp-msg-${o}`),r=f("bp-bubble"),c=typeof p.text==="string"?p.text:"",n=Array.isArray(p.tools)?p.tools:[];if(c)r.append(f("bp-msg-text",c));for(let x of n)r.append(f("bp-tool",`[tool] ${x}`));if(!c&&n.length===0)r.append(f("bp-tool","…"));return b.append(r),b}async function an(p,o){let b=`${o}:${p}`;if(C.has(b))return;C.add(b),cp();let r=$?.nodes.find((a)=>a.id===p),c=o==="run"&&r?.status==="error",n=o==="stop"?"stop":"start",x=o==="stop"?"停止":c?"重试":"启动";try{let a=await J("POST",`/nodes/${encodeURIComponent(p)}/${n}`);if(!(a.status>=200&&a.status<300))L(`${x}失败：${l(a.json??{},a.status)}`,"error")}catch(a){L(`${x}失败：${t(a)}`,"error")}finally{C.delete(b),cp(),ap()}}async function Tk(p){if(C.has("start-all")||C.has("stop-all"))return;C.add(p),cp();let o=p==="start-all"?"全部启动":"全部停止";try{let b=await J("POST",`/${p}`);if(b.status>=200&&b.status<300){let c=((b.json??{}).results??[]).filter((n)=>!n.ok);if(c.length>0){let n=c[0],x=`${n.title??n.id}：${n.error??"失败"}${n.detail?" — "+n.detail:""}`;L(`${o}：${c.length} 个节点失败（${x}）`,"warn",8000)}}else L(`${o}失败：${l(b.json??{},b.status)}`,"error")}catch(b){L(`${o}失败：${t(b)}`,"error")}finally{C.delete(p),cp(),ap()}}async function Ok(){let p=F;if(!p)return;let o=$o.value.trim();if(!o){$o.focus();return}if(C.has("say"))return;C.add("say"),cp();try{let b=await J("POST",`/nodes/${encodeURIComponent(p)}/say`,{text:o});if(b.status>=200&&b.status<300){if(F===p)$o.value="";let r=b.json?.flow;if(r&&typeof r.message==="string"&&r.message.trim()){let c=r.kind==="gate"?!(r.decision==="approve"||r.decision==="reject"):["usage","busy","error","triage-busy"].includes(String(r.command??"")),n=r.message.trim();L(n.length>600?`${n.slice(0,600)}…`:n,c?"warn":"ok",8000)}await zx(p),ap(),va()}else L(`发送失败：${l(b.json??{},b.status)}`,"error")}catch(b){L(`发送失败：${t(b)}`,"error")}finally{C.delete("say"),cp()}}function tr(){if(Vo===null)return;Vo=null,window.clearTimeout(Ea),Fr.textContent="删除节点",Xr.hidden=!0,Dr.checked=!1}function wh(p){return Vo!==null&&Vo.nodeId===p&&Date.now()<Vo.expireAt}function Rh(){window.clearTimeout(Ea),Ea=window.setTimeout(()=>{let p=Vo;if(!p||Date.now()<p.expireAt)return;tr()},ta+50)}function D2(){if(!Vo)return;Vo.expireAt=Date.now()+ta,Rh()}function J2(){let p=F;if(!p)return;if(wh(p)){let o=Dr.checked;tr(),Gh(p,o);return}Vo={nodeId:p,expireAt:Date.now()+ta},Rh(),Dr.checked=!1,Xr.hidden=!1,Fr.textContent="再点一次确认删除"}async function Gh(p,o){let b=`del:${p}`;if(C.has(b))return;C.add(b),cp();try{let r=await J("DELETE",`/nodes/${encodeURIComponent(p)}`,{deleteSession:o});if(r.status>=200&&r.status<300){let c=r.json??{};if(typeof c.sessionDeleteError==="string"&&c.sessionDeleteError)L(`节点已移入回收站，但删除 OpenCode 会话失败：${c.sessionDeleteError}`,"warn",8000);if(F===p)yn();if(ap(),!Ab.hidden)mn()}else L(`删除失败：${l(r.json??{},r.status)}`,"error")}catch(r){L(`删除失败：${t(r)}`,"error")}finally{C.delete(b),cp()}}function h_(){if(so=null,nb=null,db)db.hidden=!0,db.textContent=""}function Rn(){if(!db)return;db.hidden=!nb,db.textContent=nb??""}function y2(){let p=F;if(!p)return;let o=$?.nodes.find((b)=>b.id===p);if(!o)return;tr(),so=p,nb=null,wo.value=o.title,pr.value=o.prompt,ko(),cp(),wo.focus()}function ba(){if(so===null)return;so=null,nb=null,ko(),cp()}async function ra(){let p=so;if(!p)return;let o=`edit:${p}`;if(C.has(o))return;let b=wo.value.trim();if(!b){nb="节点名称不能为空",Rn(),cp(),wo.focus();return}C.add(o),nb=null,Rn(),cp();try{let r=await J("PATCH",`/nodes/${encodeURIComponent(p)}`,{title:b,prompt:pr.value.trim()}),c=r.json?.node;if(r.status>=200&&r.status<300&&c&&c.id===p){if(so===p)so=null,nb=null;if($){let n=$.nodes.map((x)=>x.id===p?{...x,title:c.title,prompt:c.prompt}:x);Cp({...$,nodes:n})}ap()}else if(so===p)nb=`保存失败：${l(r.json??{},r.status)}`,Rn()}catch(r){if(so===p)nb=`保存失败：${t(r)}`,Rn()}finally{C.delete(o),cp()}}function $h(){if(!Lr)return;ux(Lr,`回收站 (${ja})`),Lr.title="打开回收站"}function Z2(p){if(typeof p!=="number"||!Number.isFinite(p))return"";let o=new Date(p),b=(r)=>String(r).padStart(2,"0");return`${o.getFullYear()}-${b(o.getMonth()+1)}-${b(o.getDate())} ${b(o.getHours())}:${b(o.getMinutes())}:${b(o.getSeconds())}`}function Q2(){Ab.hidden=!1,Tr(),mn()}function ca(){Ab.hidden=!0}async function mn(){let p;try{p=await J("GET","/trash")}catch(o){L(`读取回收站失败：${t(o)}`,"error");return}if(!(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.items))){L(`读取回收站失败：${l(p.json??{},p.status)}`,"error");return}Gc=p.json.items,ja=Gc.length,$h(),Tr()}function Tr(){if(!Oc)return;if(Oc.replaceChildren(),Gc.length===0)Oc.append(f("bp-trash-empty","回收站是空的"));else for(let p of Gc)Oc.append(Y2(p));ix.disabled=fo||Gc.length===0,Mc.disabled=fo}function Y2(p){let o=f("bp-trash-item");o.dataset.trashId=p.id;let b=f("bp-trash-item-head"),r=N("bp-trash-item-title",p.title);r.title=p.title,b.append(r);let c=f("bp-trash-item-meta"),n=N("",`删除时间：${Z2(p.deletedAt)}`);n.title=String(p.deletedAt);let x=N("",p.sessionId?"已绑定 OpenCode 会话":"未绑定会话");if(p.sessionId)x.title=p.sessionId;c.append(n,x);let a=f("bp-trash-item-actions"),k=P("恢复","bp-btn bp-btn-primary bp-sm");k.disabled=fo,k.addEventListener("click",()=>void F2(p.id));let _=P("彻底删除","bp-btn bp-btn-danger bp-sm");return _.disabled=fo,_.addEventListener("click",()=>void d2(p.id)),a.append(k,_),o.append(b,c,a),o}async function F2(p){if(fo)return;fo=!0,Tr();try{let o=await J("POST",`/trash/${encodeURIComponent(p)}/restore`);if(o.status>=200&&o.status<300)await mn(),ap();else L(`恢复失败：${l(o.json??{},o.status)}`,"error")}catch(o){L(`恢复失败：${t(o)}`,"error")}finally{fo=!1,Tr()}}async function d2(p){if(fo)return;let o=Mc.checked;fo=!0,Tr();try{let b=await J("DELETE",`/trash/${encodeURIComponent(p)}`,{deleteSession:o});if(b.status>=200&&b.status<300){let r=b.json??{};if(typeof r.sessionDeleteError==="string"&&r.sessionDeleteError)L(`节点已彻底删除，但删除 OpenCode 会话失败：${r.sessionDeleteError}`,"warn",8000);await mn(),ap()}else L(`彻底删除失败：${l(b.json??{},b.status)}`,"error")}catch(b){L(`彻底删除失败：${t(b)}`,"error")}finally{fo=!1,Tr()}}async function l2(){if(fo||Gc.length===0)return;let p=Mc.checked;fo=!0,Tr();try{let o=await J("POST","/trash/empty",{deleteSession:p});if(o.status>=200&&o.status<300){let b=o.json??{},r=Array.isArray(b.sessionDeleteErrors)?b.sessionDeleteErrors.length:0;if(r>0)L(`回收站已清空：移除 ${b.removed??0} 个节点，删除 ${b.sessionsDeleted??0} 个会话，${r} 个会话删除失败`,"warn",8000);await mn(),ap()}else L(`清空回收站失败：${l(o.json??{},o.status)}`,"error")}catch(o){L(`清空回收站失败：${t(o)}`,"error")}finally{fo=!1,Tr()}}function Nh(p){return p?`?directory=${encodeURIComponent(p)}`:""}function m2(p){let o=String(p??"").trim();if(!o)return"";let b=(Array.isArray(oo)?oo:[]).find((r)=>r.directory===o);if(b){let r=(b.displayName||b.name||Nb(b.directory)).trim();if(r)return r}return Nb(o)}function tn(p){if(Y||!p)return"";let o=$?.nodes.find((r)=>r.id===p);if(!o)return"";let b=o.directory??Do;return m2(b)}function t2(){if(!Y)return{inbox:Xk,receipts:zk};let p=0,o=0;for(let b of $?.nodes??[]){if(b.directory!==Y)continue;p+=Number(b.pendingCount??0),o+=Number(b.receiptCount??0)}return{inbox:p,receipts:o}}function Ix(){if(!yr)return;let p=t2();ux(yr,`收件箱 (${p.inbox+p.receipts})`),yr.title=Y?"打开收件箱（当前项目的待处理权限/表单与节点收件）":"打开收件箱（待处理的权限/表单与节点收件）"}function Px(){Hb=[],Mo=[],wa="",Ra="",Sa="",j0="",Wx(),jn(),Vx(),Zc(),Ix()}function po(p){if(!Xc)return;Xc.textContent=p??"",Xc.hidden=!p}function Qa(){po(null),ep.hidden=!1,Wx(),jn(),yc()}function na(){ep.hidden=!0,po(null)}async function yc(){let p=++ef,o=Y,b=Nh(o),[r,c]=await Promise.allSettled([J("GET",`/inbox${b}`),J("GET",`/receipts${b}`)]);if(p!==ef||o!==Y)return;let n=!ep.hidden,x=!1;if(r.status==="rejected"){if(n)po(`读取收件箱失败：${t(r.reason)}`)}else{let a=r.value;if(a.status>=200&&a.status<300&&a.json&&Array.isArray(a.json.items))Hb=a.json.items,Wx(),x=!0;else if(n)po(`读取收件箱失败：${l(a.json??{},a.status)}`)}if(c.status==="rejected"){if(n)po(`读取节点收件失败：${t(c.reason)}`)}else{let a=c.value;if(a.status>=200&&a.status<300&&a.json&&Array.isArray(a.json.receipts))Mo=a.json.receipts,jn(),Vx();else if(x&&n)po(`读取节点收件失败：${l(a.json??{},a.status)}`)}Zc(),Ix()}function j2(){try{let p=sessionStorage.getItem(Mk);if(!p)return;let o=JSON.parse(p);if(Array.isArray(o)){for(let b of o)if(typeof b==="string"&&b)Q0.add(b)}}catch{}}function q2(){try{sessionStorage.setItem(Mk,JSON.stringify([...Q0]))}catch{}}function B2(){let p=[];for(let o of Mo)p.push({key:`r:${o.id}`,label:uh(o),receipt:o});for(let o of Hb){let b=typeof o.nodeNumber==="number"&&o.nodeNumber>0?`N${o.nodeNumber}`:"",r=o.nodeTitle||o.nodeId,c=o.kind==="permission"?"待批准":o.kind==="form"?"待填表":"";p.push({key:`p:${o.nodeId}:${o.kind}:${o.id}`,label:`${b?`${b} `:""}${r}${c?` · ${c}`:""}`,entry:o})}return p}function v2(p){let o=p.receipt?.nodeId??p.entry?.nodeId??"";if(!o)return;let b=$?.nodes.find((c)=>c.id===o);if(!b){L("这条提醒对应的节点不存在或已删除","warn",4000);return}let r=b.directory??Do;if(Y&&Y!==r){if(Y=r,la="",bo="",Px(),$)Cp($);yc()}if(Ex(o),(b.pendingCount??0)>0)ih(o)}function Ch(){if(!Db||!Ko)return;let p=Ko.querySelector(".bp-float-top");if(!p)return;Db.style.top=`${p.offsetTop+p.offsetHeight+10}px`}function Zc(){if(!Db)return;Ch();let p=B2(),o=(n)=>tn(n.receipt?.nodeId??n.entry?.nodeId),b=p.filter((n)=>!Q0.has(n.key)),r=JSON.stringify([Y,b.map((n)=>[n.key,n.label,o(n)]),p.map((n)=>n.key)]);if(r===Sa)return;if(Sa=r,b.length===0){Db.hidden=!0,un.replaceChildren();return}Db.hidden=!1;let c=b.filter((n)=>n.receipt&&n.receipt.kind==="confirm").length;$a.textContent=`待你 ${b.length}`,v0.textContent=`待确认 ${c}`,v0.hidden=c===0,un.replaceChildren();for(let n of b){let x=f("bp-rail-row");x.dataset.railKey=n.key;let a=N("bp-rail-box");a.setAttribute("aria-hidden","true");let k=P("","bp-rail-main"),_=o(n);if(_){let O=N("bp-project-badge",_);O.title=_,k.append(O)}let h=N("bp-rail-label",n.label);h.title=n.label,k.append(h,N("bp-rail-arrow","→")),k.title=_?`${_} · 打开 ${n.label}`:`打开 ${n.label}`,k.addEventListener("click",()=>v2(n));let i=P("×","bp-rail-x");i.title="忽略这条提醒（收件箱里仍在）",i.setAttribute("aria-label",`忽略提醒 ${n.label}`),i.addEventListener("click",(O)=>{O.stopPropagation(),Q0.add(n.key),q2(),Zc()}),x.append(a,k,i),un.append(x)}}function Wx(){if(!Pr)return;let p=Hb.map((b)=>tn(b.nodeId)),o=JSON.stringify([Y,Hb,p]);if(o===wa)return;if(wa=o,Pr.replaceChildren(),Hb.length===0){Pr.append(f("bp-inbox-empty","收件箱是空的"));return}for(let b of Hb)Pr.append(e2(b))}function e2(p){let o=f("bp-inbox-item");o.dataset.inboxNodeId=p.nodeId;let b=f("bp-inbox-item-head"),r=tn(p.nodeId);if(r){let n=N("bp-project-badge",r);n.title=r,b.append(n)}let c=N("bp-inbox-item-title",p.nodeTitle||p.nodeId);return c.title=p.nodeTitle||p.nodeId,b.append(c),o.append(b),o.append(p.kind==="permission"?Sh(p,p.nodeId):Ah(p,p.nodeId)),o}function uh(p){let o=p.numberLabel??(typeof p.nodeNumber==="number"&&p.nodeNumber>0?`N${p.nodeNumber}`:""),b=p.nodeTitle?`「${p.nodeTitle}」`:"";return`${o}${b}`.trim()||p.nodeId}function jn(){if(!Sc)return;let p=Mo.map((r)=>tn(r.nodeId)),o=JSON.stringify([Y,Mo,p]);if(o===Ra)return;if(Ra=o,Tx)Tx.textContent=`节点收件（${Mo.length}）`;if(Sc.replaceChildren(),Mo.length===0){Sc.append(f("bp-inbox-empty","没有待收件的节点消息"));return}let b=Y==="";for(let r of Mo)Sc.append(sh(r,po,b))}function sh(p,o=po,b=!1){let r=f("bp-receipt-item");r.dataset.receiptId=p.id,r.dataset.kind=p.kind;let c=f("bp-inbox-item-head"),n=uh(p),x=N("bp-receipt-tag",p.kind==="answer"?"答":"定");x.title=p.kind==="answer"?"它在问你，等你回复":"它在等你知晓/确认";let a=b?tn(p.nodeId):"";if(a){let i=N("bp-project-badge",a);i.title=a,c.append(i)}let k=N("bp-inbox-item-title",n);k.title=n,c.append(x,k);let _=f("bp-receipt-text",p.text||"（没有文本）");if(p.kind==="answer")_.classList.add("bp-receipt-question");_.title=p.text||"",r.append(c,_);let h=C.has(`receipt:${p.id}`);if(p.kind==="answer"){let i=f("bp-receipt-actions"),O=document.createElement("textarea");O.className="bp-textarea bp-receipt-input",O.rows=1,O.placeholder="回复它…（Ctrl+Enter 发送）",O.setAttribute("aria-label",`回复 ${n}`),O.value=$0.get(p.id)??"";let g=P("回复","bp-btn bp-btn-primary bp-sm"),E=()=>{g.disabled=!O.value.trim()||C.has(`receipt:${p.id}`)};O.addEventListener("input",()=>{$0.set(p.id,O.value),E()});let w=()=>{if(g.disabled)return;pO(p,O,g,o)};g.addEventListener("click",w),O.addEventListener("keydown",(G)=>{if(G.key==="Enter"&&(G.ctrlKey||G.metaKey))G.preventDefault(),w()});let U=f("bp-receipt-quick");for(let G of li){let R=P(G,"bp-btn bp-sm bp-receipt-quick-btn");R.title=`把「${G}」填入回复框，可修改后再点「回复」`,R.addEventListener("click",()=>{O.value=G,$0.set(p.id,G),O.focus();let I=O.value.length;try{O.setSelectionRange(I,I)}catch{}E()}),U.append(R)}E(),i.append(O,g),r.append(U,i)}else{let i=f("bp-receipt-actions"),O=P("知道了","bp-btn bp-sm");O.title="看过即完成（待确认收件）",O.disabled=h,O.addEventListener("click",()=>void oO(p,O,o)),i.append(O),r.append(i)}return r}function Mh(p){Mo=Mo.filter((o)=>o.id!==p),$0.delete(p),jn(),Vx(),Zc()}async function pO(p,o,b,r=po){let c=o.value.trim();if(!c)return;let n=`receipt:${p.id}`;if(C.has(n))return;C.add(n),b.disabled=!0;try{let x=await J("POST",`/nodes/${encodeURIComponent(p.nodeId)}/receipts/reply`,{text:c});if(x.status>=200&&x.status<300){Mh(p.id),r(null);let a=x.json?.flow;if(a&&typeof a.message==="string"&&a.message.trim()){let k=a.kind==="gate"?!(a.decision==="approve"||a.decision==="reject"):["usage","busy","error","triage-busy"].includes(String(a.command??"")),_=a.message.trim();L(_.length>600?`${_.slice(0,600)}…`:_,k?"warn":"ok",8000)}ap(),va()}else r(`回复失败：${l(x.json??{},x.status)}`),b.disabled=!1}catch(x){r(`回复失败：${t(x)}`),b.disabled=!1}finally{C.delete(n)}}async function oO(p,o,b=po){let r=`receipt:${p.id}`;if(C.has(r))return;C.add(r),o.disabled=!0;try{let c=await J("POST",`/nodes/${encodeURIComponent(p.nodeId)}/receipts/ack`);if(c.status>=200&&c.status<300)Mh(p.id),b(null),ap();else b(`确认失败：${l(c.json??{},c.status)}`),o.disabled=!1}catch(c){b(`确认失败：${t(c)}`),o.disabled=!1}finally{C.delete(r)}}function xa(p){if(Ik=p,!sc)return;sc.textContent=p??"",sc.hidden=!p}function Xh(p){if(!zr)return;let o=Mo.filter((r)=>r.nodeId===p.id),b=JSON.stringify([p.id,o]);if(b!==j0){j0=b,xa(null),zr.hidden=o.length===0,La.textContent=o.length===1?o[0].kind==="answer"?"待它回话（1）":"待确认 / 待处理（1）":`待它回话 / 待处理（${o.length}）`,fx.replaceChildren();for(let r of o)fx.append(sh(r,xa))}else zr.hidden=o.length===0;if(o.length===0)xa(null)}function Vx(){if(!F)return;let p=$?.nodes.find((o)=>o.id===F);if(p)Xh(p)}async function zh(){if(D1)return;D1=!0;let p=Y;try{let o=await J("GET",`/receipts${Nh(p)}`);if(p!==Y)return;if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.receipts))Mo=o.json.receipts,jn(),Vx(),Zc(),Ix()}catch{}finally{D1=!1}}function i_(p){return p.label??`F${p.number}`}function Ih(){if(!Zr)return;ux(Zr,`方案 (${hr.length})`),Zr.title="打开待确认方案（提案节点提出的新建 / 修改 / 删除）"}function lb(p){if(!zc)return;zc.textContent=p??"",zc.hidden=!p}function Sk(){lb(null),tp.hidden=!1,Ho(),Lx(!0)}function aa(){tp.hidden=!0,lb(null)}async function Lx(p=!1){if(J1)return;J1=!0;try{let o=await J("GET","/proposals");if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.proposals))Ph(o.json.proposals);else if(!tp.hidden)lb(`读取方案失败：${l(o.json??{},o.status)}`)}catch(o){if(!tp.hidden)lb(`读取方案失败：${t(o)}`)}finally{J1=!1}}function Ph(p){let o=new Set(p.map((r)=>r.id));for(let r of[...mb.keys()])if(!o.has(r))mb.delete(r);let b=JSON.stringify(p);if(b===q0)return;if(q0=b,hr=p,Ih(),tp&&!tp.hidden)Ho();if($)qr($b())}function Ho(){if(!gc)return;if(gc.replaceChildren(),hr.length===0){gc.append(f("bp-inbox-empty","没有待确认的方案"));return}for(let p of hr)gc.append(rO(p))}function gk(p,o){if(!o)return"";let b=p.items.find((n)=>n.key===o);if(b)return`${b.kind==="new"?"方案项":"节点"} ${b.key}${b.name?`「${b.name}」`:""}`;let r=o_(o),c=r!==null?($?.nodes??[]).find((n)=>n.number===r):void 0;return c?`${c.numberLabel??`N${c.number??0}`}「${c.title}」`:o}function Ak(p){return`${p.numberLabel??(p.nodeNumber!==void 0?`N${p.nodeNumber}`:"")}「${p.name??p.targetTitle??""}」`.trim()}function bO(p){let o=f("bp-proposal-items");for(let b of p.items??[]){let r=f("bp-proposal-item");r.dataset.kind=b.kind;let c=f("bp-proposal-item-main");if(b.kind==="new"){let n=b.after?` · 接在 ${gk(p,b.after)}`:" · 接在提案节点下";c.append(N("bp-proposal-kind","新建"),N("bp-proposal-item-name",Ak(b)),N("bp-agent-badge",`[${b.type??Wp}]`)),r.append(c,f("bp-proposal-item-sub",`${(b.description??"").trim()||"（无描述）"}${n}`))}else if(b.kind==="edit"){let n=b.targetTitle??b.name??"",x=b.after?` · 改接在 ${gk(p,b.after)}`:"";c.append(N("bp-proposal-kind","修改"),N("bp-proposal-item-name",`${b.numberLabel??""}「${n}」 →「${b.name??""}」`),N("bp-agent-badge",`[${b.type??Wp}]`)),r.append(c,f("bp-proposal-item-sub",`${(b.description??"").trim()||"（无描述）"}${x}`))}else c.append(N("bp-proposal-kind","删除"),N("bp-proposal-item-name",Ak({...b,name:b.targetTitle??b.name}))),r.append(c);o.append(r)}return o}function rO(p){let o=f("bp-proposal-card");o.dataset.proposalId=p.id;let b=f("bp-proposal-head"),r=p.proposerNumber!==void 0?`N${p.proposerNumber}「${p.proposerTitle??""}」`:p.proposerTitle??p.proposerNodeId,c=f("bp-proposal-title",`方案 ${i_(p)} · 由 ${r} 提出`);c.title=c.textContent??"",b.append(c),o.append(b);let n=mb.get(p.id);if(n){if(o.append(_O(p,n)),n.error)o.append(f("bp-proposal-error",n.error));return o}let x=f("bp-proposal-actions"),a=C.has(`proposal:${p.id}`),k=P("编辑","bp-btn bp-sm");k.disabled=a,k.title="改名字/简介/类型/接在谁后面，撤掉某项，或添加新节点",k.addEventListener("click",()=>cO(p));let _=P("确认","bp-btn bp-btn-primary bp-sm");_.disabled=a,_.addEventListener("click",()=>void Uk(p,"confirm"));let h=P("拒绝","bp-btn bp-btn-danger bp-sm");return h.disabled=a,h.addEventListener("click",()=>void Uk(p,"reject")),x.append(k,_,h),o.append(x),o.append(bO(p)),o}function cO(p){let o={items:(p.items??[]).map((b)=>({key:b.key,kind:b.kind,...b.nodeId?{nodeId:b.nodeId}:{},...b.nodeNumber!==void 0?{nodeNumber:b.nodeNumber}:{},name:b.kind==="delete"?b.targetTitle??b.name??"":b.name??"",type:b.type??"",description:b.description??"",after:b.after??""})),error:null,busy:!1};mb.set(p.id,o),lb(null),Ho()}function nO(p){mb.delete(p),lb(null),Ho()}function xO(p){let o=new Set(p.map((b)=>b.key));for(let b=1;;b+=1){let r=`n${b}`;if(!o.has(r))return r}}function aO(p){let o=mb.get(p);if(!o||o.busy)return;let b=Array.isArray(q)&&q.length>0?q[0].id:Wp;o.items.push({key:xO(o.items),kind:"new",name:"",type:b,description:"",after:""}),o.error=null,Ho()}function Ek(p,o){let b=mb.get(p);if(!b||b.busy)return;let[r]=b.items.splice(o,1);if(r&&r.kind==="new"){for(let c of b.items)if(c.after===r.key)c.after=""}b.error=null,Ho()}function _O(p,o){let b=f("bp-proposal-editor"),r=o.items,c=r.filter((g)=>g.kind==="new").map((g)=>g.key),n=($?.nodes??[]).filter((g)=>!p.directory||(g.directory??Do)===p.directory),x=o.items.length!==(p.items??[]).length,a=f("bp-proposal-editor-head");a.append(f("bp-proposal-hint","可改名字、简介、类型、接在谁后面；「撤除」删掉这一项；保存后生效（方案仍待确认）。"));let k=f("bp-proposal-actions"),_=P(o.busy?"保存中…":"保存方案","bp-btn bp-btn-primary bp-sm");_.disabled=o.busy,_.addEventListener("click",()=>void kO(p,o));let h=P("取消","bp-btn bp-sm");if(h.disabled=o.busy,h.addEventListener("click",()=>nO(p.id)),k.append(_,h),a.append(k),b.append(a),r.length===0)b.append(f("bp-inbox-empty","方案里没有项了，添加一个或取消编辑"));r.forEach((g,E)=>{let w=f("bp-proposal-edit-item");w.dataset.kind=g.kind;let U=f("bp-proposal-item-main"),G=g.kind==="new"?"新建":g.kind==="edit"?"修改":"删除";if(U.append(N("bp-proposal-kind",G)),g.kind==="delete"){U.append(N("bp-proposal-item-name",`${g.nodeNumber!==void 0?`N${g.nodeNumber} `:""}「${g.name}」`));let Q=P("撤除","bp-btn bp-btn-danger bp-sm");Q.disabled=o.busy,Q.addEventListener("click",()=>Ek(p.id,E)),U.append(Q),w.append(U),b.append(w);return}if(g.kind==="edit"&&g.nodeNumber!==void 0)U.append(N("bp-proposal-item-name",`N${g.nodeNumber}`));else if(g.kind==="new"&&g.key)U.append(N("bp-proposal-item-key",`方案项 ${g.key}`));let R=P("撤除","bp-btn bp-btn-danger bp-sm");R.disabled=o.busy,R.title="从方案里撤掉这一项",R.addEventListener("click",()=>Ek(p.id,E)),U.append(R),w.append(U);let I=f("bp-proposal-edit-grid"),z=document.createElement("input");z.type="text",z.className="bp-input",z.placeholder="名字",z.value=g.name,z.disabled=o.busy,z.setAttribute("aria-label","名字"),z.addEventListener("input",()=>{g.name=z.value}),I.append(ip("名字",z));let m=document.createElement("select");m.className="bp-input",m.disabled=o.busy,m.setAttribute("aria-label","类型");let up=[...Array.isArray(q)?q:[]];if(g.type&&!up.some((Q)=>Q.id===g.type))up.unshift({id:g.type,name:g.type});if(up.length===0)up.push({id:g.type||Wp,name:g.type||Wp});for(let Q of up){let B=document.createElement("option");B.value=Q.id,B.textContent=ln(Q),m.append(B)}m.value=g.type||up[0].id,g.type=m.value,m.addEventListener("change",()=>{g.type=m.value}),I.append(ip("类型",m));let Op=document.createElement("input");Op.type="text",Op.className="bp-input",Op.placeholder="简介（不超过 25 字）",Op.value=g.description,Op.disabled=o.busy,Op.setAttribute("aria-label","简介"),Op.addEventListener("input",()=>{g.description=Op.value}),I.append(ip("简介",Op));let np=document.createElement("select");np.className="bp-input",np.disabled=o.busy,np.setAttribute("aria-label","接在谁后面");let wp=document.createElement("option");wp.value="",wp.textContent=g.kind==="edit"?"不改父节点":"接在提案节点下（默认）",np.append(wp);for(let Q of c){if(Q===g.key)continue;let B=r.find((u)=>u.key===Q),X=document.createElement("option");X.value=Q,X.textContent=`方案项 ${Q}${B?.name?`「${B.name}」`:""}`,np.append(X)}for(let Q of n){if(g.kind==="edit"&&Q.id===g.nodeId)continue;let B=Q.numberLabel??(typeof Q.number==="number"?`N${Q.number}`:Q.id),X=document.createElement("option");X.value=B,X.textContent=`${B}「${Q.title}」`,np.append(X)}if(g.after&&![...np.options].some((Q)=>Q.value===g.after)){let Q=document.createElement("option");Q.value=g.after;let B=o_(g.after),X=B!==null?n.find((u)=>u.number===B):n.find((u)=>u.id===g.after);Q.textContent=X?`${X.numberLabel??`N${X.number??0}`}「${X.title}」`:g.after,np.append(Q)}np.value=g.after,np.addEventListener("change",()=>{g.after=np.value}),I.append(ip(g.kind==="edit"?"改接在":"接在",np)),w.append(I),b.append(w)});let i=P("+ 添加节点项","bp-btn bp-sm");i.disabled=o.busy,i.addEventListener("click",()=>aO(p.id));let O=f("bp-proposal-actions");if(O.append(i),x)O.append(N("bp-proposal-dirty","有改动未保存"));return b.append(O),b}function fO(p){return p.items.map((o)=>{let b={key:o.key,kind:o.kind};if(o.nodeId)b.nodeId=o.nodeId;if(o.nodeNumber!==void 0)b.nodeNumber=o.nodeNumber;if(o.kind==="delete")return b;if(b.name=o.name.trim(),b.type=o.type,b.description=o.description.trim(),o.after)b.after=o.after;return b})}async function kO(p,o){if(o.busy)return;o.busy=!0,o.error=null,Ho();try{let b=await J("PATCH",`/proposals/${encodeURIComponent(p.id)}`,{items:fO(o)});if(b.status>=200&&b.status<300&&b.json?.ok===!0&&b.json.proposal){mb.delete(p.id);let r=b.json.proposal;q0="",Ph(hr.map((c)=>c.id===p.id?r:c)),L(`方案 ${i_(r)} 已保存`,"ok",3000),Lx(!0),ap()}else o.busy=!1,o.error=`保存失败：${l(b.json??{},b.status)}`,Ho()}catch(b){o.busy=!1,o.error=`保存失败：${t(b)}`,Ho()}}async function Uk(p,o){let b=`proposal:${p.id}`;if(C.has(b))return;C.add(b),mb.delete(p.id),lb(null),Ho();let r=o==="confirm"?"确认":"拒绝";try{let c=await J("POST",`/proposals/${encodeURIComponent(p.id)}/${o}`);if(c.status>=200&&c.status<300&&c.json?.ok===!0){let n=Array.isArray(c.json.created)?c.json.created.length:0,x=Array.isArray(c.json.updated)?c.json.updated.length:0,a=Array.isArray(c.json.deleted)?c.json.deleted.length:0,k=o==="confirm"?`（新建 ${n} · 修改 ${x} · 删除 ${a}）`:"";if(L(`方案 ${i_(p)} 已${r}${k}`,"ok",5000),hr=hr.filter((_)=>_.id!==p.id),q0="",Ih(),!tp.hidden)Ho();if($)qr($b());Lx(!0),tb(!0),ap()}else lb(`${r}失败：${l(c.json??{},c.status)}`)}catch(c){lb(`${r}失败：${t(c)}`)}finally{if(C.delete(b),!tp.hidden)Ho()}}var Yn=20;function Kx(p){let o=p&&typeof p==="object"?p:{},b=o.defaultModel&&typeof o.defaultModel==="object"?o.defaultModel:null,r=Array.isArray(o.templates)?o.templates:[];return{defaultAgent:typeof o.defaultAgent==="string"&&o.defaultAgent?o.defaultAgent:Wp,defaultModel:b&&typeof b.providerID==="string"&&typeof b.id==="string"?{providerID:b.providerID,id:b.id,...b.variant?{variant:b.variant}:{}}:null,templates:r.filter((c)=>c&&typeof c.name==="string"&&typeof c.prompt==="string").map((c)=>({name:c.name,prompt:c.prompt}))}}function Hx(p=!1){if(bn)return bn;if(Mp&&!p)return Promise.resolve();return bn=(async()=>{try{let o=await J("GET","/settings");if(o.status>=200&&o.status<300&&o.json&&o.json.settings&&typeof o.json.settings==="object")Mp=Kx(o.json.settings),bo="",ho()}catch{}finally{bn=null}})(),bn}function wc(){if(!Wc)return;Wc.hidden=!rr,Wc.textContent=rr??""}function jr(){if(!Wo)return;let p=Wo.querySelectorAll(".bp-template-row").length;Ox.disabled=Go||p>=Yn,Dn.disabled=Go,Dn.textContent=Go?"保存中…":"保存",Ac.disabled=Go;for(let o of Wo.querySelectorAll("input, textarea, button"))o.disabled=Go;Wo.classList.toggle("bp-pending-busy",Go)}function Wh(p){No.replaceChildren();let o=Array.isArray(q)?q:null;if(o&&o.length>0){No.disabled=!1;for(let b of o){let r=document.createElement("option");r.value=b.id,r.textContent=ln(b),r.title=`节点类型（OpenCode agent）：${b.id}`,No.append(r)}}else No.disabled=!0;if(!o||!o.some((b)=>b.id===p)){let b=document.createElement("option");b.value=p,b.textContent=Lo!==null&&!o?`${p}（列表加载失败）`:p,No.append(b)}No.value=p}function Vh(p){Hp.replaceChildren();let o=document.createElement("option");o.value="",o.textContent="跟随 OpenCode（不设置）",Hp.append(o);let b=Array.isArray(Np)?Np:null;if(b){Hp.disabled=!1;for(let c of b){let n=document.createElement("option");n.value=Kc(c),n.textContent=r_(c),n.title=`${c.providerID}/${c.id}`,Hp.append(n)}}else Hp.disabled=!0,o.textContent=Ub!==null?"模型列表加载失败":"加载模型列表中…";let r=p?Kc(p):"";if(p&&!ir(p)){let c=document.createElement("option");if(c.value=r,c.textContent=`${p.providerID} / ${p.id}`,Array.isArray(Np))c.title="这个模型不在当前列表里，新建节点时会回落到 OpenCode 默认模型";Hp.append(c)}if(Hp.value=r,Hp.value!==r)Hp.value="";Lh(p?.variant??"")}function Lh(p=""){let o=Or(Hp.value),b=ir(o),r=b&&Array.isArray(b.variants)?b.variants:[];Co.replaceChildren();let c=document.createElement("option");c.value="",c.textContent="默认",Co.append(c);for(let n of r){let x=document.createElement("option");x.value=n.id,x.textContent=n.id,Co.append(x)}if(p&&!r.some((n)=>n.id===p)){let n=document.createElement("option");n.value=p,n.textContent=p,Co.append(n)}Co.value=p,Co.disabled=!o||!b||r.length===0&&!p}function Kh(){let p=Or(Hp.value);if(!p)return null;let o=Co.value||void 0;return o?{...p,variant:o}:p}function Hh(){Wh(No.value||n_()),Vh(Kh())}function Dh(p="",o=""){let b=f("bp-template-row"),r=f("bp-template-row-head"),c=document.createElement("input");c.type="text",c.className="bp-input bp-template-name",c.placeholder="模板名称",c.maxLength=80,c.autocomplete="off",c.value=p,c.setAttribute("aria-label","模板名称");let n=P("删除","bp-btn bp-btn-danger bp-sm");n.title="删除这条模板（保存后生效）",n.addEventListener("click",()=>{b.remove(),jr()}),r.append(c,n);let x=document.createElement("textarea");return x.className="bp-textarea bp-template-prompt",x.rows=3,x.placeholder="模板内容：选中后原样填入新节点的「任务描述」，仍可修改",x.value=o,x.setAttribute("aria-label","模板内容"),b.append(r,x),b}function hO(){Wo.querySelector(".bp-trash-empty")?.remove();let p=Dh();Wo.append(p),jr(),p.querySelector(".bp-template-name")?.focus()}function iO(){let p=Mp??{defaultAgent:Wp,defaultModel:null,templates:[]};if(Wh(p.defaultAgent),Vh(p.defaultModel),Wo.replaceChildren(),p.templates.length===0)Wo.append(f("bp-trash-empty","还没有模板。点「添加模板」新建一条。"));else for(let o of p.templates)Wo.append(Dh(o.name,o.prompt));jr()}async function Jh(){if(rr=null,wc(),ao.hidden=!1,Go=!0,jr(),await Hx(!0),Go=!1,ao.hidden)return;if(!Mp){rr="读取设置失败：服务不可用",wc(),jr();return}if(iO(),!Vb||Ub!==null)dn(!0);if(!ab||Lo!==null)Jc(!0)}function _a(){if(Go)return;ao.hidden=!0}function TO(){let p=[];for(let o of Wo.querySelectorAll(".bp-template-row")){let b=(o.querySelector(".bp-template-name")?.value??"").trim(),r=o.querySelector(".bp-template-prompt")?.value??"";p.push({name:b,prompt:r})}return{defaultAgent:No.value||n_(),defaultModel:Kh(),templates:p}}async function OO(){if(Go)return;let p=TO(),o=p.templates.filter((b)=>b.name||b.prompt.trim());if(o.length>Yn){rr=`模板最多 ${Yn} 条（当前 ${o.length} 条）`,wc();return}Go=!0,rr=null,wc(),jr();try{let b=await J("PATCH","/settings",{defaultAgent:p.defaultAgent,defaultModel:p.defaultModel,templates:o});if(b.status>=200&&b.status<300&&b.json?.settings&&typeof b.json.settings==="object"){Mp=Kx(b.json.settings),ao.hidden=!0,bo="",ho(),L("设置已保存","ok",3000);return}rr=`保存失败：${l(b.json??{},b.status)}`,wc()}catch(b){rr=`保存失败：${t(b)}`,wc()}finally{Go=!1,jr()}}function SO(){let p=[];for(let b of Array.isArray(oo)?oo:[])if(b.directory&&!p.includes(b.directory))p.push(b.directory);for(let b of $?.nodes??[]){let r=b.directory??Do;if(r&&!p.includes(r))p.push(r)}let o=uo||Do;if(!p.includes(o))p.push(o);if(Y&&!p.includes(Y))p.push(Y);return p}function gO(){let p=SO();lp.replaceChildren();for(let b of p){let r=document.createElement("option");r.value=b,r.textContent=`${Nb(b)} — ${b}`,r.title=b,lp.append(r)}let o=mk(p);if(lp.value=o,lp.value!==o)lp.value=p[0]??"";ar=lp.value}function kb(p,o="ok"){if(!or)return;if(or.hidden=!p,or.textContent=p??"",p)or.dataset.kind=o;else delete or.dataset.kind}function Hc(p){Nx=p,lp.disabled=p,qp.disabled=p,Jn.disabled=p,Ec.disabled=p,Jn.textContent=p?"保存中…":"保存"}async function yh(p){ar=p,Ln=null,qp.value="",kb(null);let o;try{o=await J("GET",`/project-memory?directory=${encodeURIComponent(p)}`)}catch(b){if(ar===p)kb(`读取失败：${t(b)}`,"error");return}if(_o.hidden||ar!==p||Ln!==null)return;if(o.status>=200&&o.status<300&&o.json&&typeof o.json.content==="string"){if(qp.value=o.json.content,o.json.exists!==!0)kb("该项目还没有项目记忆；写好内容后点「保存」即可创建。","ok")}else kb(`读取失败：${l(o.json??{},o.status)}`,"error")}async function AO(){if(_o.hidden===!1)return;if(_o.hidden=!1,ar="",gO(),Hc(!0),await yh(lp.value),!_o.hidden)Hc(!1),window.setTimeout(()=>qp.focus(),0);tb(!0)}async function EO(p){if(!p||p===ar||Nx)return;Hc(!0);try{await yh(p)}finally{if(!_o.hidden)Hc(!1)}}async function UO(){if(Nx)return;let p=lp.value||ar;if(!p){kb("没有可保存的项目目录","error");return}let o=qp.value;Hc(!0),kb(null);try{let b=await J("PUT","/project-memory",{directory:p,content:o});if(b.status>=200&&b.status<300&&b.json?.ok===!0)Ln=null,ar=p,kb("已保存（节点下次开场会自动带上）","ok");else kb(`保存失败：${l(b.json??{},b.status)}`,"error")}catch(b){kb(`保存失败：${t(b)}`,"error")}finally{Hc(!1)}}function fa(){if(Nx)return;_o.hidden=!0,Ln=null}async function wO(p,o){try{let b=await J("GET",`/project-memory?directory=${encodeURIComponent(p)}`);if(b.status<200||b.status>=300||!b.json||typeof b.json.content!=="string"){L(`节点已创建；项目 brief 读取失败：${l(b.json??{},b.status)}`,"warn",6000);return}if(b.json.exists===!0&&String(b.json.content).trim()!==""){L("节点已创建；该项目已有项目记忆，brief 未覆盖（可在「项目 brief」里编辑）","warn",6000);return}let r=await J("PUT","/project-memory",{directory:p,content:o});if(r.status>=200&&r.status<300&&r.json?.ok===!0)L("节点已创建，项目 brief 已写入","ok",4000);else L(`节点已创建；项目 brief 写入失败：${l(r.json??{},r.status)}`,"warn",6000)}catch(b){L(`节点已创建；项目 brief 写入失败：${t(b)}`,"warn",6000)}}function wk(){Bp.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="不使用模板",Bp.append(p);let o=Mp?.templates??[];for(let b=0;b<o.length;b+=1){let r=document.createElement("option");r.value=String(b),r.textContent=o[b].name,r.title=o[b].prompt,Bp.append(r)}Bp.disabled=o.length===0,Bp.value=""}function Ya(){let p=Mp?.templates?.[Number(Bp.value)];if(!p)return;Kb.value=p.prompt}function Rk(p){if(!p)return;if(![...Dp.options].some((o)=>o.value===p)){let o=document.createElement("option");o.value=p,o.textContent=`${Nb(p)} — ${p}`,o.title=p,Dp.append(o)}Dp.value=p}function L0(p={}){Zh(),Ro.value="",Kb.value="",Xb.value="",In.textContent="新建节点",Ir.hidden=!0,Ir.textContent="",tk();let o=typeof p.parentId==="string"&&p.parentId?p.parentId:"",b=o?$?.nodes.find((r)=>r.id===o):void 0;if(b){let r=b.directory??Do;Rk(r);let c=`${Zb(b)}「${b.title}」`;In.textContent=`新建节点 · 接在 ${c} 后面`,Ir.textContent=`接在 ${c} 后面`,Ir.hidden=!1}else if(p.directory)Rk(p.directory);if(RO(),Gb.value=b?b.id:"",Gb.value!==(b?b.id:""))Gb.value="";if(wk(),vb=typeof p.templateIndex==="number"&&p.templateIndex>=0?p.templateIndex:null,vb!==null&&Mp?.templates?.[vb])Bp.value=String(vb),Ya();if(ak(),fk(),xo.hidden=!1,window.setTimeout(()=>Ro.focus(),0),!Vb||Ub!==null)dn(!0);if(!ab||Lo!==null)Jc(!0);if(!Mp)Hx().then(()=>{if(xo.hidden)return;if(Zn===null)fk();if(mr.key===""&&mr.variant==="")ak();if(Bp.value===""){if(wk(),vb!==null&&Mp?.templates?.[vb])Bp.value=String(vb),Ya()}})}function K0(){xo.hidden=!0,vb=null}function Zh(){Jr.hidden=!0,Jr.textContent=""}function ka(p){Jr.hidden=!1,Jr.textContent=p}function RO(){let p=[...$?.nodes??[]].sort((r,c)=>r.createdAt-c.createdAt);Gb.replaceChildren();let o=document.createElement("option");o.value="",o.textContent="无（独立节点）",Gb.append(o);let{placed:b}=p_(p);for(let r of p){let c=document.createElement("option");c.value=r.id;let n=b.get(r.id)?.depth??0;c.textContent=`${"  ".repeat(n)}${n>0?"↳ ":""}${r.title}`,Gb.append(c)}}async function ha(){if(C.has("create"))return;let p=Ro.value.trim();if(!p){ka("请填写节点名称"),Ro.focus();return}Zh(),C.add("create"),Hn.disabled=!0;try{let o={title:p,prompt:Kb.value.trim(),parentId:Gb.value||null,directory:Dp.value||uo||Do},b=O2();if(b)o.agent=b;let r=f2();if(r)o.model=r;let c=await J("POST","/nodes",o),n=c.json&&c.json.node&&typeof c.json.node.id==="string"?c.json.node.id:null,x=Xb.value.trim();if(c.status>=200&&c.status<300&&n){K0();let a=c.json.node,k=$?.nodes??[],_=k.some((h)=>h.id===n)?k:[...k,{...a,status:a.status??"idle"}];if(Cp({nodes:_,liveCount:$?.liveCount??0}),Ex(n),ap(),x)wO(String(o.directory??""),x)}else ka(`创建失败：${l(c.json??{},c.status)}`)}catch(o){ka(`创建失败：${t(o)}`)}finally{C.delete("create"),Hn.disabled=!1}}ET();})();
