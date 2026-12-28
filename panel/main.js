(()=>{var h="openchamber.sdk",g=1;var dp=`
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
`;function T_(o){let r=o.documentElement;if(r.hasAttribute("data-oc-scrollbar-activity"))return;r.setAttribute("data-oc-scrollbar-activity","");let c=new WeakMap;o.addEventListener("scroll",(p)=>{let t=p.target===o?r:p.target;if(!(t instanceof Element))return;if(!t.hasAttribute("data-oc-scrolling"))t.setAttribute("data-oc-scrolling","");let n=c.get(t);if(n!==void 0)clearTimeout(n);c.set(t,setTimeout(()=>{c.delete(t),t.removeAttribute("data-oc-scrolling")},1000))},{capture:!0,passive:!0})}var Gb=`(${T_.toString()})(document);`;var Ip=128,Gp=65536;var Rc=128;var Uc=65536;var Bo=1024;var jr=1024;class x extends Error{code;constructor(o,r){super(r);this.name="HostRequestError",this.code=o}}var z=(o,r=1024)=>{if(!o.trim()||o.length>r)throw new x("HOST_REJECTED",`Identity must contain 1 to ${r} characters.`)};var E_=8000,s_=192000,S_=120000;var Nb=(o)=>{let r=[],c=0,p=0;return{push:(t)=>{r.push(t),p+=t.length;while(p-c>o&&r.length>1){let n=r.shift();p-=n?.length??0,c=0}},pull:(t)=>{let n=0;while(n<t.length&&r.length>0){let a=r[0],i=Math.min(t.length-n,a.length-c);if(t.set(a.subarray(c,c+i),n),n+=i,c+=i,c>=a.length)r.shift(),p-=a.length,c=0}t.fill(0,n)},clear:()=>{r.length=0,c=0,p=0}}},O_=({isEnabled:o,envelope:r,nextId:c,send:p,postClose:t})=>{let n=null;return{open:async()=>{if(n)throw new x("HOST_REJECTED","The microphone is already open in this frame.");if(!o())throw new x("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let f=globalThis.AudioContext;if(!(f instanceof Function))throw new x("UNSUPPORTED","This frame has no Web Audio.");let E=new f;if(E.sampleRate<E_||E.sampleRate>s_)throw E.close().catch(()=>{return}),new x("UNSUPPORTED",`Audio at ${E.sampleRate} Hz is not supported.`);let S=E.state==="suspended"?E.resume().catch(()=>{return}):void 0,R=Nb(Math.round(E.sampleRate/4)),I=E.createScriptProcessor(1024,1,1);I.onaudioprocess=(D)=>R.pull(D.outputBuffer.getChannelData(0));let u=E.createMediaStreamDestination();I.connect(u);let G=new Set,$={queue:R,endedListeners:G,release:()=>{I.onaudioprocess=null,I.disconnect(),R.clear();for(let D of u.stream.getTracks())D.stop();E.close().catch(()=>{return})}};n=$;try{let D=await p({...r,type:"microphone-open",id:c(),payload:{sampleRate:E.sampleRate}},S_);if(!D||!("opened"in D)||D.opened!==!0)throw new x("HOST_REJECTED","Host did not open the microphone.");if(await S,n!==$)throw new x("DISCONNECTED","The microphone closed while it was opening.")}catch(D){if(n===$)n=null;throw $.release(),t(),D}return{stream:u.stream,close:()=>{if(n!==$)return;n=null,$.release(),t()},onEnded:(D)=>{return G.add(D),()=>{G.delete(D)}}}},handleMessage:(f)=>{if(f.type==="microphone-audio"){n?.queue.push(f.payload.samples);return}let E=n;if(!E)return;n=null,E.release();for(let S of E.endedListeners)try{S(f.payload.reason)}catch(R){console.error(R)}},release:()=>{if(!n)return;t(),n.release(),n=null}}};var R_=/^[a-z][a-z0-9-]{0,39}$/;var x_=(o)=>Object(o)===o&&!Array.isArray(o),Np=(o,r)=>Object.keys(o).every((c)=>r.includes(c)),k_=(o)=>String(o)===o&&o.length>=1&&o.length<=60,A_=(o)=>String(o)===o&&o.length>=1&&o.length<=80,U_=(o)=>{if(!Array.isArray(o)||o.length>4)return!1;let r=new Set;for(let c of o){if(!x_(c)||!R_.test(c.id)||!k_(c.label))return!1;if(c.disabled!==void 0&&c.disabled!==!0&&c.disabled!==!1)return!1;if(r.has(c.id))return!1;if(r.add(c.id),c.kind==="button"){if(!Np(c,["kind","id","label","disabled"]))return!1;continue}if(c.kind!=="select"||!Np(c,["kind","id","label","value","options","disabled"]))return!1;if(!A_(c.value)||!Array.isArray(c.options)||c.options.length<1||c.options.length>16)return!1;let p=new Set;for(let t of c.options){if(!x_(t)||!Np(t,["value","label"])||!A_(t.value)||!k_(t.label)||p.has(t.value))return!1;p.add(t.value)}if(!p.has(c.value))return!1}return!0};var hc=60,h_=(o)=>{if(o===null||o===void 0)return{ok:!0,summary:null};if(typeof o!=="string")return{ok:!1,message:`Status summary must be a string of 1 to ${hc} characters, or null.`};let r=o.trim();if(r.length===0)return{ok:!0,summary:null};if(r.length>hc)return{ok:!1,message:`Status summary must be at most ${hc} characters.`};return{ok:!0,summary:r}},g_=(o,r,c,p)=>({setStatusSummary:(t)=>{let n=p();if(n===void 0)return c("UNSUPPORTED","This host does not support status summaries.");let a=h_(t);if(!a.ok)return c("HOST_REJECTED",a.message);return o({channel:h,v:g,type:"status-summary",id:r(),payload:{summary:a.summary,scope:n}})}});var C_=["{id}","{segment}","{segments+}"];var _f=new Set(C_);var M_=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var Ef=new Set(M_);var gc=20000000,Cc=256;var Pp=(o)=>("bytes"in o)?o.bytes.byteLength:o.content.length,d_=(o,r)=>{if(o.path!==r.path||o.readOnly!==r.readOnly)return!1;if(o.encoding==="text"||r.encoding==="text")return o.encoding==="text"&&r.encoding==="text"&&o.content===r.content;if(o.bytes.byteLength!==r.bytes.byteLength)return!1;for(let c=0;c<o.bytes.byteLength;c+=1)if(o.bytes[c]!==r.bytes[c])return!1;return!0};var G_=128,N_=256,P_=86400000,I_=(o,r)=>String(o)===o&&o.length>0&&o.length<=r,up=(o)=>o!==null&&o!==void 0&&Object(o)===o&&I_(o.providerID,G_)&&I_(o.modelID,N_),Hb=(o)=>Boolean(o&&"model"in o&&(o.model===null||up(o.model))),u_=(o,r,c,p)=>({pickModel:async(t={})=>{if(!p())return c("UNSUPPORTED","This OpenChamber cannot show its model picker to extensions.");let n=t.current;if(n!==void 0&&!up(n))return c("HOST_REJECTED","current needs a providerID and a modelID.");let a=await o({channel:h,v:g,type:"pick-model",id:r(),payload:n?{current:{providerID:n.providerID,modelID:n.modelID}}:{}},P_);if(!Hb(a))return c("HOST_REJECTED","Host did not return a model choice.");return a.model}});var wp=120,$p=500,Lp=128,w_=(o)=>Boolean(o&&"delivered"in o&&(o.delivered===!0||o.delivered===!1&&("reason"in o)&&o.reason==="extension-disabled")),$_=(o,r,c,p)=>({notify:async(t)=>{if(!p())return c("UNSUPPORTED","This host does not support extension notifications.");let n=t.title.trim();if(!n||n.length>wp)return c("HOST_REJECTED",`Notification title must contain 1 to ${wp} characters.`);let a={title:n};if(t.body!==void 0){let T=t.body.trim();if(!T||T.length>$p)return c("HOST_REJECTED",`Notification body must contain 1 to ${$p} characters.`);a.body=T}if(t.tag!==void 0){let T=t.tag.trim();if(!T||T.length>Lp)return c("HOST_REJECTED",`Notification tag must contain 1 to ${Lp} characters.`);a.tag=T}if(t.showWhenFocused!==void 0)a.showWhenFocused=t.showWhenFocused;let i=await o({channel:h,v:g,type:"notify",id:r(),payload:a});if(!w_(i))return c("HOST_REJECTED","Host did not return a notification result.");return i}});var L_=/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;var zb=new Set(["prototype","constructor"]),Mc=(o)=>o!==null&&o!==void 0&&Object(o)!==o&&String(o)===o,Xp=(o)=>o===!0||o===!1,Kb=(o)=>Mc(o)||Number.isFinite(o)||Xp(o);var gr=(o)=>Mc(o)&&L_.test(o)&&!zb.has(o);var X_=(o)=>{if(o===null||o===void 0||Array.isArray(o)||Object(o)!==o)return!1;let r=Object.getPrototypeOf(o);return r===null||r===Object.prototype},Cr=(o)=>{if(!X_(o))return!1;let r=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,c])=>c.enumerable);if(r.length>32)return!1;if(!r.every(([c,p])=>("value"in p)&&gr(c)&&Kb(p.value)))return!1;return new TextEncoder().encode(JSON.stringify(o)).byteLength<=65536},Dp=(o)=>{if(!X_(o))return!1;let r=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,c])=>c.enumerable);for(let[c,p]of r){if(!("value"in p))return!1;if(c==="options"){if(p.value!==void 0&&!Cr(p.value))return!1}else if(c==="unset"){if(p.value!==void 0){if(!Array.isArray(p.value)||p.value.length>32)return!1;if(!p.value.every((t)=>Mc(t)&&gr(t)))return!1}}else if(c==="replace"){if(p.value!==void 0&&!Xp(p.value))return!1}else return!1}return!0},lb=(o)=>Array.isArray(o)&&o.length<=32&&o.every((r)=>Mc(r)&&gr(r)),dc=(o)=>Boolean(o&&"kind"in o&&o.kind==="opencode-plugin-options"&&Cr(o.options)&&lb(o.secretsSet)&&(o.applied===void 0||Xp(o.applied)));var D_={channel:h,v:g},V_=(o)=>o.applied===void 0?{options:o.options,secretsSet:o.secretsSet}:{options:o.options,secretsSet:o.secretsSet,applied:o.applied},jb=(o)=>{if(Array.isArray(o))return!1;let r=Object.getPrototypeOf(o);return r===null||r===Object.prototype},Yb=(o)=>Object(o)!==o&&String(o)===o,y_=({send:o,nextId:r,refuse:c,hostSupportsOptions:p,emit:t})=>{let n=new Set,a=null;return{calls:{getOpenCodePluginOptions:async()=>{if(!p())return c("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");let T=await o({...D_,type:"opencode-plugin-options-get",id:r()});if(!dc(T))return c("HOST_REJECTED","Host did not return OpenCode plugin options.");return V_(T)},setOpenCodePluginOptions:async(T,f)=>{if(!p())return c("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");if(!Cr(T))return c("HOST_REJECTED","Plugin options must be a bounded JSON object with safe keys.");let E={options:T};if(f!==void 0){if(f===null||Object(f)!==f||!jb(f))return c("HOST_REJECTED","Plugin options update settings must be a plain object.");let R=Object.entries(Object.getOwnPropertyDescriptors(f)).filter(([,I])=>I.enumerable);for(let[I,u]of R)if(!("value"in u)||I!=="unset"&&I!=="replace")return c("HOST_REJECTED","Plugin options update only supports unset and replace.");if(f.unset!==void 0)E.unset=f.unset;if(f.replace!==void 0)E.replace=f.replace}if(!Dp(E))return c("HOST_REJECTED","Plugin options update is invalid.");let S=await o({...D_,type:"opencode-plugin-options-set",id:r(),payload:E});if(!dc(S))return c("HOST_REJECTED","Host did not return updated OpenCode plugin options.");return V_(S)},onOpenCodePluginOptions:(T)=>{if(n.add(T),a)T(a);return()=>{n.delete(T)}}},push:({payload:T})=>{if(!Cr(T.options)||!Array.isArray(T.secretsSet)||!T.secretsSet.every((E)=>Yb(E)&&gr(E)))return;let f=T.applied===void 0?{options:T.options,secretsSet:T.secretsSet}:{options:T.options,secretsSet:T.secretsSet,applied:T.applied};a=f,t(n,f)},dispose:()=>{n.clear(),a=null}}};var m_=(o,r)=>{let c=(t)=>{o.add(t);let n=r();if(n)t(n);return()=>{o.delete(t)}};return{onReady:c,onLocale:(t)=>{let n=null;return c((a)=>{if(a.locale===n)return;n=a.locale,t(a.locale)})}}};var W_=/^[A-Za-z0-9_-]{1,80}$/;var H_=["left","right","top","bottom"];var z_=(o,r=0,c={remaining:16000})=>{if(--c.remaining<0||r>=32)return!1;if(o===null)return!0;let p=Array.isArray(o)?o:Object(o)===o?Object.values(o):[];for(let t of p)if(!z_(t,r+1,c))return!1;return!0},Vp=(o)=>{if(o===null||o===!0||o===!1)return!0;if(Array.isArray(o))return Object.keys(o).every((r)=>/^(0|[1-9]\d*)$/.test(r)&&Number(r)<o.length)&&o.every(Vp);if(Object(o)===o){let r=Object.getPrototypeOf(o);return(r===null||r===Object.prototype)&&Object.values(o).every(Vp)}return String(o)===o||Number.isFinite(o)},yp=(o)=>{try{if(String(o.id)!==o.id||!W_.test(o.id)||!Number.isFinite(o.anchor.x)||Math.abs(o.anchor.x)>1e5||!Number.isFinite(o.anchor.y)||Math.abs(o.anchor.y)>1e5||!Number.isFinite(o.anchor.width)||!Number.isFinite(o.anchor.height)||o.anchor.width<=0||o.anchor.height<=0||o.anchor.width>1e5||o.anchor.height>1e5||!Number.isInteger(o.width)||o.width<160||o.width>640||!Number.isInteger(o.height)||o.height<48||o.height>480||o.side!==void 0&&!H_.includes(o.side)||o.focus!==void 0&&o.focus!==!0&&o.focus!==!1||!z_(o.data)||!Vp(o.data))return!1;return JSON.stringify(o.data).length<=16000}catch{return!1}},mp=(o)=>o?.surface==="block"&&o.block?.placement==="popover"?o.block.name:null,K_=(o,r)=>(c)=>{if(!("key"in c)||c.key!=="Escape")return;let p=o(),t=p?.surface==="popover"?p.popover?.id:mp(p);if(!t)return;c.preventDefault(),r(t)};var l_=/^[0-9a-f]{7,64}$/i,j_=(o)=>l_.test(o),Wp=255,Y_=(o,r,c)=>({openSurface:(p,t)=>o({channel:h,v:g,type:"open-surface",id:r(),payload:t===void 0?{surfaceId:p}:{surfaceId:p,options:t}}),openCommit:(p)=>j_(p)?o({channel:h,v:g,type:"open-commit",id:r(),payload:{sha:p}}):c("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:p})=>{let t=p.trim();if(!t||t.length>Wp)return c(`Base must contain 1 to ${Wp} characters.`);return o({channel:h,v:g,type:"open-walkthrough",id:r(),payload:{base:t}})}});var Fb=(o)=>o<=31||o>=127&&o<=159||o===1564||o===8206||o===8207||o>=8234&&o<=8238||o>=8294&&o<=8297,F_=(o)=>{if(o===void 0||String(o)!==o)return;let r="";for(let p=0;p<o.length;p+=1){let t=o.charCodeAt(p);r+=Fb(t)?" ":o[p]}let c=r.replace(/\s+/g," ").trim().slice(0,200).trim();return c.length>0?c:void 0},J_=(o)=>{if(!o.dirty)return{dirty:!1};let r=F_(o.reason);return r?{dirty:!0,reason:r}:{dirty:!0}},Z_=(o)=>{let r=null,c=null,p=(t)=>{if(!o.canPost()||!o.isSupported())return;if(c&&c.dirty===t.dirty&&c.reason===t.reason)return;c={dirty:t.dirty,reason:t.reason},o.post({...o.envelope,type:"page-dirty",payload:t})};return{report:(t)=>{if(!o.canPost()||!t||t.dirty!==!0&&t.dirty!==!1)return;let n=J_(t);if(!o.hasReady()){r=n;return}p(n)},onReady:(t)=>{if(!t){r=null,c=null;return}if(r!==null){let n=r;r=null,p(n)}},dispose:()=>{r=null,c=null}}};var zp=2000;var B_=["file","directory","other","missing"],Kp=(o)=>Boolean(o&&"sessionId"in o),lp=(o)=>Boolean(o&&"sent"in o&&!("sessionId"in o));var Ic=500,Gc=32000,q_=16000,v_=128,e_=200,Nc=2000,on=16000,rn=80,cn=200,pn=16000;var tn=2000;var jp=20000,Pc=1024,uc=2000000;var wc=64000,$c=8000,Yp=4000;var Fp=960000;var _n=999,nn=1e4,Yr=500,Lc=1024,Jp=512,Xc=2048,Fr=32,Zp=120000,bn=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","TOO_MANY_NOTIFICATIONS","UNSUPPORTED"],an=["stopped","starting","ready","failed"],Jb=new Set(bn),fn=(o)=>Jb.has(o),Tn=(o)=>o&&fn(o)?o:"HOST_REJECTED",Mr=(o)=>{if(o===void 0)return!1;if(o===null||o===!0||o===!1)return!0;if(String(o)===o)return!0;if(Number(o)===o)return Number.isFinite(o);if(Array.isArray(o))return o.every(Mr);if(Object(o)===o)return Object.values(o).every(Mr);return!1},En=(o)=>Mr(o)&&JSON.stringify(o).length<=pn,Q_=(o)=>o?.trim().slice(0,cn)??"",tr=(o)=>{let r=o.id.trim().slice(0,v_),c=o.title.trim().slice(0,e_),p=o.url.trim().slice(0,Nc),t=o.text?.trim().slice(0,on),n=o.author?.trim().slice(0,rn),a=o.kind==="pull"?"pull":"issue",i={providerId:o.providerId.trim(),id:r,title:c||r,url:p,kind:a};if(t)i.text=t;if(n)i.author=n;if(a==="pull"){let T=Q_(o.branches?.head),f=Q_(o.branches?.base);if(T&&f)i.branches={head:T,base:f}}if(En(o.data))i.data=o.data;return i},Qp=(o)=>{let r=tr(o);if(o.projectId)r.projectId=o.projectId;if(o.navigation)r.navigation=o.navigation;if(o.worktree)r.worktree=o.worktree;return r},Bp=(o)=>{let r={text:o.text.trim().slice(0,q_)};if(o.send)r.send=!0;return r},qp=(o)=>{if(o===null||!Number.isFinite(o))return null;return Math.min(_n,Math.max(0,Math.round(o)))},vp=(o)=>{if(!Number.isFinite(o))return 0;return Math.min(nn,Math.max(0,Math.ceil(o)))};var dr=(o)=>o.length>0&&o.length<=Pc&&!o.includes("\x00")&&!o.includes("\\");var Jr=(o)=>{if(!o.startsWith("/")||o.includes("\x00")||o.includes("\\")||o.includes("://"))return!1;if(o.length>tn)return!1;return!o.split("/").some((c)=>c==="."||c==="..")},Zb=new Set(an),ep=(o)=>Boolean(o&&"status"in o&&Zb.has(String(o.status))&&!("body"in o)),ot=(o)=>Boolean(o&&"content"in o&&String(o.content)===o.content),rt=(o)=>Boolean(o&&"written"in o&&o.written===!0),ct=(o)=>Boolean(o&&"entries"in o&&Array.isArray(o.entries)),Qb=new Set(B_),pt=(o)=>Boolean(o&&"kind"in o&&"size"in o&&Qb.has(String(o.kind))&&Number.isFinite(o.size)),tt=(o)=>Boolean(o&&"text"in o&&String(o.text)===o.text&&!("status"in o)),Bb=new Set(["workspace","shells","knowledge","workflow-runs","ready","directory","session","connection","settings","opencode-plugin-options","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),qb=(o)=>Object(o)===o?o:null,Hp=(o)=>String(o)===o&&o.length>0,vb=(o)=>{if(!Hp(o.id))return null;if(o.ok===!0){let r={channel:h,v:g,type:"result",id:o.id,ok:!0};if(Object(o.payload)===o.payload)r.payload=o.payload;return r}if(o.ok===!1&&Hp(o.error))return{channel:h,v:g,type:"result",id:o.id,ok:!1,error:o.error,code:Tn(Hp(o.code)?o.code:void 0)};return null},_t=(o)=>{let r=qb(o);if(!r||r.channel!==h||r.v!==g)return null;if(r.type==="result")return vb(r);if(!Bb.has(String(r.type))||Object(r.payload)!==r.payload)return null;return r};var sn=(o,r,c,p)=>{let t={channel:h,v:g},n=(i)=>i!==void 0&&(!i.trim()||i.length>1024),a=()=>c("UNSUPPORTED","This OpenChamber cannot target a session or remove a link.");return{sessionLink:(i)=>{if(n(i.sessionId))return c("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(i.sessionId!==void 0&&!p())return a();return o({...t,type:"session-link",id:r(),payload:{...tr(i),sessionId:i.sessionId}})},sessionUnlink:({url:i,sessionId:T})=>{if(n(T))return c("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(!p())return a();let f=i.trim().slice(0,Nc);if(!f)return c("BAD_PATH","A link URL is required.");return o({...t,type:"session-unlink",id:r(),payload:{url:f,sessionId:T}})}}};var nt=67108864,Sn=300000,Dc=(o)=>Boolean(o&&"status"in o&&"body"in o&&Number.isInteger(o.status)),On=(o)=>Boolean(o&&"status"in o&&"bytes"in o&&Number.isInteger(o.status)&&o.bytes instanceof Uint8Array),xn=(o,r,c,p,t)=>{async function n(a){if(!Jr(a.path))return p();let i=a.responseType==="bytes",T=a.bytes!==void 0||i;if(T&&!t())return c("UNSUPPORTED","This OpenChamber cannot move bytes between a panel and its service.");if(a.bytes!==void 0){if(!(a.bytes instanceof Uint8Array)||a.body!==void 0||a.method==="GET")return c("HOST_REJECTED","Send bytes as a Uint8Array, without a body, on a method other than GET.");if(a.bytes.byteLength>nt)return c("FILE_TOO_LARGE",`Bytes are over ${nt}.`)}let f={channel:h,v:g,type:"service-request",id:r(),payload:a},E=await(T?o(f,Sn):o(f));if(i){if(On(E))return E}else if(Dc(E))return E;return c("HOST_REJECTED","Host service request result was empty.")}return n};var kn=(o)=>{if(!o||Object(o)!==o)return!1;let r=o;if(r.kind==="image"){let c=String(r.mime),p=String(r.dataUrl),t=r.background===null?null:String(r.background);return c===r.mime&&c.length>0&&p===r.dataUrl&&p.startsWith("data:")&&(t===null||t===r.background)}if(r.kind==="symbol"){let c=String(r.symbol),p=r.color===null?null:String(r.color);return c===r.symbol&&c.length>0&&(p===null||p===r.color)}return!1};var An=(o,r,c,p)=>{let t={channel:h,v:g},n=async(a)=>{if(a.kind!=="projects")c(a.projectId);let i=await o({...t,type:"workspace-read",id:r(),payload:a});if(!i||!("kind"in i)||!("state"in i)||i.kind!==a.kind)return p("Host did not return workspace data.");return i};return{listProjects:async()=>{let a=await n({kind:"projects"});if(a.kind!=="projects")return p("Expected projects.");return a},getProjectIcon:async(a)=>{c(a);let i=await o({...t,type:"project-icon",id:r(),payload:{projectId:a}});if(!kn(i))return p("Host did not return a project icon.");return i},listWorktrees:async(a)=>{let i=await n({kind:"worktrees",projectId:a});if(i.kind!=="worktrees")return p("Expected worktrees.");return i},listSessions:async(a)=>{let i=await n({kind:"sessions",projectId:a});if(i.kind!=="sessions")return p("Expected sessions.");return i}}};var Ir={channel:h,v:g},bt=(o)=>Number.isSafeInteger(o)&&o>=0,Rn=(o)=>Array.isArray(o.plans)&&Array.isArray(o.todos)&&bt(o.plansTotal)&&bt(o.todosTotal)&&(o.complete===!0||o.complete===!1)&&["ready","loading","error"].includes(o.state),Un=({send:o,post:r,nextId:c,isDisposed:p,emit:t})=>{let n=new Map;return{calls:{listKnowledge:async(i,T)=>{z(i,Bo);let{plansOffset:f,todosOffset:E}=T??{};if([f,E].some((R)=>R!==void 0&&!bt(R)))throw new x("HOST_REJECTED","Knowledge offsets must be non-negative safe integers.");let S=await o({...Ir,type:"knowledge-list",id:c(),payload:{projectId:i,plansOffset:f,todosOffset:E}});if(!S||!("kind"in S)||S.kind!=="knowledge"||S.projectId!==i||!Rn(S))throw new x("HOST_REJECTED","Host did not return project knowledge.");return S},onKnowledge:async(i,T)=>{z(i,Bo);let f=c(),E=()=>{if(!n.delete(f)||p())return;r({...Ir,type:"knowledge-unsubscribe",id:c(),payload:{subscriptionId:f}})};n.set(f,(S)=>{if(S?.kind==="knowledge"&&S.projectId===i&&Rn(S))T(S)});try{await o({...Ir,type:"knowledge-subscribe",id:c(),payload:{subscriptionId:f,projectId:i}})}catch(S){throw E(),S}return E},readKnowledgePlan:async(i,T)=>{z(i,Bo),z(T,Bo);let f=await o({...Ir,type:"knowledge-read-plan",id:c(),payload:{projectId:i,planId:T}});if(!f||!("id"in f)||f.id!==T||!("title"in f)||String(f.title)!==f.title||!("body"in f)||String(f.body)!==f.body)throw new x("HOST_REJECTED","Host did not return a project plan.");return{id:f.id,title:f.title,body:f.body}},openKnowledgePlan:async(i,T)=>{z(i,Bo),z(T,Bo),await o({...Ir,type:"knowledge-open-plan",id:c(),payload:{projectId:i,planId:T}})}},push:({payload:i})=>{let T=n.get(i.subscriptionId);if(T)t([T],i.snapshot)},dispose:()=>{for(let i of n.keys())r({...Ir,type:"knowledge-unsubscribe",id:c(),payload:{subscriptionId:i}});n.clear()}}};var Vc={channel:h,v:g},hn=(o,r)=>Boolean(o&&"kind"in o&&o.kind==="workflow-runs"&&o.sessionId===r&&Array.isArray(o.runs)&&Number.isSafeInteger(o.runsTotal)&&o.runsTotal>=0&&(o.complete===!0||o.complete===!1)&&["loading","ready","error","unavailable"].includes(o.state)),gn=({send:o,post:r,nextId:c,isDisposed:p,emit:t})=>{let n=new Map,a=(T)=>r({...Vc,type:"workflow-runs-unsubscribe",id:c(),payload:{subscriptionId:T}});return{calls:{listWorkflowRuns:async(T,f)=>{z(T,jr);let{runsOffset:E}=f??{};if(E!==void 0&&(!Number.isSafeInteger(E)||E<0))throw new x("HOST_REJECTED","Workflow run offset must be a non-negative safe integer.");let S=await o({...Vc,type:"workflow-runs-list",id:c(),payload:{sessionId:T,runsOffset:E}});if(!hn(S,T))throw new x("HOST_REJECTED","Host did not return workflow runs for that session.");return S},onWorkflowRuns:async(T,f)=>{z(T,jr);let E=c(),S=()=>{if(n.delete(E)&&!p())a(E)};n.set(E,{sessionId:T,listener:f});try{await o({...Vc,type:"workflow-runs-subscribe",id:c(),payload:{subscriptionId:E,sessionId:T}})}catch(R){throw S(),R}return S},openWorkflowRun:async(T,f)=>{z(T,jr),z(f,jr),await o({...Vc,type:"workflow-run-open",id:c(),payload:{sessionId:T,runId:f}})}},push:({payload:T})=>{let f=n.get(T.subscriptionId);if(!f||!hn(T.snapshot,f.sessionId))return;if(T.terminal===!0)n.delete(T.subscriptionId);t([f.listener],T.snapshot)},dispose:()=>{for(let T of n.keys())a(T);n.clear()}}};var Cn=(o)=>{let r=Un(o),c=gn(o);return{calls:{...r.calls,...c.calls},push:(p)=>{if(p.type==="knowledge")r.push(p);else c.push(p)},dispose:()=>{r.dispose(),c.dispose()}}};var _r=100,Mn=20,dn=128,In=1024;var eb=(o)=>o==="any"||o==="me"||o==="created",oa=(o)=>o==="all"||o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",it=(o,r,c)=>{let p=o.trim();if(!p||p.length>r)throw new x("HOST_REJECTED",`${c} must contain 1 to ${r} characters.`);return p},at=(o,r,c)=>o===void 0?void 0:it(o,r,c),ra=(o)=>{let r={},c=at(o.query,Jp,"Query");if(c!==void 0)r.query=c;let p=at(o.cursor,Xc,"Cursor");if(p!==void 0)r.cursor=p;let t=at(o.state,Fr,"State filter");if(t!==void 0)r.state=t;if(o.people!==void 0){if(!eb(o.people))throw new x("HOST_REJECTED",`Unknown people filter: ${String(o.people)}`);r.people=o.people}if(o.priority!==void 0){if(!oa(o.priority))throw new x("HOST_REJECTED",`Unknown priority filter: ${String(o.priority)}`);r.priority=o.priority}if(o.containerId===null)r.containerId=null;else if(o.containerId!==void 0)r.containerId=it(o.containerId,Lc,"Container id");return r},ca=(o)=>o==="triage"||o==="backlog"||o==="todo"||o==="in-progress"||o==="done"||o==="canceled",pa=(o)=>o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",ta=(o)=>o==="project"||o==="board"||o==="sprint",po=(o,r)=>String(o)===o&&o.length>=1&&o.length<=r,Zr=(o,r)=>String(o)===o&&o.length<=r,Yo=(o,r)=>o===null||o===void 0||Zr(o,r),_a=(o)=>po(o,2048)&&/^https?:\/\//i.test(o)&&URL.canParse(o),Gn=(o)=>Object(o)===o&&!Array.isArray(o)&&Yo(o.name,256)&&Yo(o.avatarUrl,2048),na=(o)=>Object(o)===o&&!Array.isArray(o)&&(o.id===null||po(o.id,1024))&&Zr(o.name,256)&&(o.category===null||ca(o.category)),ba=(o)=>Object(o)===o&&!Array.isArray(o)&&po(o.id,1024)&&po(o.name,256)&&Yo(o.color,32),aa=(o)=>Object(o)===o&&!Array.isArray(o)&&po(o.id,1024)&&po(o.label,dn)&&Zr(o.value,In),ia=(o)=>Object(o)===o&&!Array.isArray(o)&&Number.isInteger(o.total)&&o.total>=0&&Number.isInteger(o.done)&&o.done>=0&&(o.more===!0||o.more===!1),fa=(o)=>Object(o)===o&&!Array.isArray(o)&&po(o.id,1024)&&Yo(o.key,64)&&po(o.name,256),Ta=(o)=>Object(o)===o&&!Array.isArray(o)&&po(o.id,1024)&&Yo(o.key,64)&&po(o.name,256)&&(o.kind===void 0||ta(o.kind))&&(o.parent===void 0||o.parent===null||fa(o.parent)),yc=(o)=>Object(o)===o&&!Array.isArray(o)&&po(o.provider,256)&&po(o.id,1024)&&po(o.identifier,128)&&Zr(o.title,4096)&&_a(o.url)&&(o.state===null||na(o.state))&&(o.priority===void 0||o.priority===null||pa(o.priority))&&(o.labels===void 0||Array.isArray(o.labels)&&o.labels.length<=_r&&o.labels.every(ba))&&(o.fields===void 0||Array.isArray(o.fields)&&o.fields.length<=Mn&&o.fields.every(aa))&&(o.assignee===void 0||o.assignee===null||Gn(o.assignee))&&(o.container===void 0||o.container===null||Ta(o.container))&&(o.progress===void 0||o.progress===null||ia(o.progress))&&Yo(o.updatedAt,64)&&(o.parent===void 0||o.parent===null||yc(o.parent)),Ea=(o)=>Object(o)===o&&!Array.isArray(o)&&po(o.id,1024)&&Zr(o.body,65536)&&Yo(o.createdAt,64)&&(o.author===null||Gn(o.author)),sa=(o)=>yc(o)&&Yo(o.description,262144)&&(o.comments===void 0||Array.isArray(o.comments)&&o.comments.length<=_r&&o.comments.every(Ea))&&(o.children===void 0||Array.isArray(o.children)&&o.children.length<=_r&&o.children.every(yc))&&(o.childrenMore===void 0||o.childrenMore===!0||o.childrenMore===!1),Sa=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&Array.isArray(o.items)&&o.items.length<=_r&&o.items.every(yc)&&Yo(o.cursor,Xc)&&(o.hasMore===!0||o.hasMore===!1)},Oa=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&(o.item===null||sa(o.item))},xa=(o)=>Object(o)===o&&!Array.isArray(o)&&po(o.name,256)&&Array.isArray(o.stateFilters)&&o.stateFilters.length<=Fr&&o.stateFilters.every((r)=>po(r,Fr))&&(o.people===!0||o.people===!1)&&(o.priority===!0||o.priority===!1),Nn=(o,r)=>{if(!o||!("op"in o)||!("result"in o)||r!==void 0&&o.op!==r)return!1;if(o.op==="list")return Sa(o.result);if(o.op==="get")return Oa(o.result);if(o.op==="filters")return xa(o.result);return!1},ft=({envelope:o,nextId:r,send:c})=>{let p=async(t)=>{let n=await c({...o,type:"tracker",id:r(),payload:t});if(!Nn(n,t.op))throw new x("HOST_REJECTED","Host did not return tracker data.");return n};return{list:async(t={})=>{let n=await p({op:"list",options:ra(t)});if(n.op!=="list")throw new x("HOST_REJECTED","Host did not return tracker items.");return n.result},get:async(t)=>{let n=await p({op:"get",id:it(t,Lc,"Item id")});if(n.op!=="get")throw new x("HOST_REJECTED","Host did not return the tracker item.");return n.result},filters:async()=>{let t=await p({op:"filters"});if(t.op!=="filters")throw new x("HOST_REJECTED","Host did not return tracker filters.");return t.result}}};var ka=(o)=>("key"in o)&&("metaKey"in o)&&("ctrlKey"in o),Aa=(o)=>(o.metaKey||o.ctrlKey)&&!o.altKey&&!o.shiftKey&&o.key.toLowerCase()==="s",Pn=()=>Promise.reject(new x("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),mc=()=>Promise.reject(new x("BAD_PATH",`File path must be 1 to ${Pc} characters without NUL or backslash.`)),Wc=(o)=>{if(o===void 0)return;if(Object(o)!==o||Array.isArray(o)||o.scope!==void 0&&o.scope!=="instance"&&o.scope!=="device")throw new x("HOST_REJECTED",'Storage scope must be "instance" or "device".');return o.scope==="device"?"device":void 0},M=(o)=>{return o.value+=1,`oc-${o.value}`},Tt=(o={})=>{let r=o.target??("window"in globalThis?window:null);if(!r)throw new x("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let c=o.acceptSource??((_)=>_===r.parent),p=o.requestTimeoutMs??jp,t=o.trackerTimeoutMs??Zp,n=new Set,a=new Set,i=new Set,T=new Set,f=new Set,E=new Set,S=new Set,R=new Set,I=new Set,u=new Set,G=new Set,$=new Set,D=[],Po=null,uo=null,pr=new Set,Ko=new Set,lo=null,Qo=null,hr=!1,wo=new Map,Mo=new Map,$o=new Map,Eo=!1,C={value:0},k=null,jo=null,Kr=!1,lr=!1,et=null,o_=(_)=>{if(!_)return null;return{sessionId:_.id,phase:_.busy?"started":"completed"}},_o=(_)=>{r.parent.postMessage(_,"*")},r_=()=>{if(Eo||r.parent===r||$.size===0||k?.features?.lateGenerateResults!==!0)return;_o({channel:h,v:g,type:"generate-late-listen"})},y=(_,b)=>{for(let A of _)try{A(b)}catch(U){console.error(U)}},c_=(_)=>{if(!(_ instanceof MessageEvent))return;if(!c(_.source))return;let b=_t(_.data);if(!b)return;if(b.type==="workspace"){let U=Mo.get(b.payload.subscriptionId);if(U)y([U],b.payload.snapshot);return}if(b.type==="shells"){let U=$o.get(b.payload.subscriptionId);if(U)y([U],b.payload.snapshot);return}if(b.type==="knowledge"||b.type==="workflow-runs")return Cp.push(b);if(b.type==="opencode-plugin-options")return Mp.push(b);if(b.type==="microphone-audio"||b.type==="microphone-ended"){hp.handleMessage(b);return}if(b.type==="ready"){if(k=b.payload,jo=o_(b.payload.session),Up.onReady(b.payload.features?.pageDirtyGuard===!0),y(n,b.payload),y(a,b.payload.directory),y(i,b.payload.session),jo)y(T,jo);if(y(f,b.payload.connection),y(E,b.payload.settings),y(S,b.payload.item),b.payload.block)y(R,b.payload.block);r_();return}if(b.type==="service-event"){y(I,b.payload);return}if(b.type==="generate-late"){if($.size===0)D.push(b.payload);else y($,b.payload);return}if(b.type==="directory"){if(k)k={...k,directory:b.payload.directory};y(a,b.payload.directory);return}if(b.type==="session"){if(k)k={...k,session:b.payload.session};if(!b.payload.session)jo=null;else if(jo?.sessionId!==b.payload.session.id)jo=o_(b.payload.session);y(i,b.payload.session);return}if(b.type==="session-lifecycle"){jo=b.payload,y(T,b.payload);return}if(b.type==="connection"){if(k)k={...k,connection:b.payload.connection};y(f,b.payload.connection);return}if(b.type==="settings"){if(k)k={...k,settings:b.payload.settings};y(E,b.payload.settings);return}if(b.type==="item"){if(k)k={...k,item:b.payload.item};y(S,b.payload.item);let U=_.ports[0];U?.postMessage(null),U?.close();return}if(b.type==="status-control-event"){y(u,b.payload);return}if(b.type==="popover-closed"){y(G,b.payload);return}if(b.type==="action"){let U=(m)=>{if(!Eo)_o({channel:h,v:g,type:"action-result",id:b.id,payload:m})},H=uo;if(!H){U({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>H(b.payload)).then(()=>U({ok:!0}),(m)=>{let Q=(m instanceof Error?m.message:String(m)).trim();U({ok:!1,error:(Q||"Action failed.").slice(0,Yr)})});return}if(b.type==="file-open"){let U=b.payload;if(Qo&&d_(Qo,U))return;Qo=U,y(pr,b.payload);return}if(b.type==="file-saved"){y(Ko,b.payload.version);return}if(b.type==="file-snapshot"){let U=(Q)=>{if(!Eo)_o({channel:h,v:g,type:"file-snapshot-result",id:b.id,payload:Q})},H=(Q)=>U({error:(Q.trim()||"Could not read the edited file.").slice(0,Yr)}),m=lo;if(!m){H("This extension does not edit files.");return}Promise.resolve().then(()=>m(b.payload.purpose)).then((Q)=>{if(Pp(Q)>gc){H(`The file is over ${gc} ${"bytes"in Q?"bytes":"characters"}.`);return}if(Q.version.length>Cc){H(`The snapshot version is over ${Cc} characters.`);return}U({snapshot:"bytes"in Q?{bytes:Q.bytes,version:Q.version}:{content:Q.content,version:Q.version}})},(Q)=>H(Q instanceof Error?Q.message:String(Q)));return}if(b.type==="resolve"){let U=(m)=>{_o({channel:h,v:g,type:"resolve-result",id:b.id,payload:m})},H=Po;if(!H){U({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>H(b.payload)).then((m)=>U({item:m?tr(m):null}),(m)=>{let Q=(m instanceof Error?m.message:String(m)).trim();U({error:(Q||"Command failed.").slice(0,Yr)})});return}let A=wo.get(b.id);if(!A)return;if(clearTimeout(A.timer),wo.delete(b.id),b.ok){A.resolve(b.payload);return}A.reject(new x(b.code,b.error))},F=(_,b=p)=>{if(Eo||r.parent===r)return Promise.reject(new x("HOST_UNAVAILABLE","No host frame. This page is not in an iframe."));return new Promise((A,U)=>{let H=setTimeout(()=>{wo.delete(_.id),U(new x("HOST_TIMEOUT","Host did not answer in time."))},b);wo.set(_.id,{resolve:A,reject:U,timer:H}),_o(_)})},J=(_)=>F(_).then(()=>{return}),W={channel:h,v:g},Oc=(_)=>{if(!Eo&&r.parent!==r)_o(_)},Up=Z_({envelope:W,canPost:()=>!Eo&&r.parent!==r,hasReady:()=>k!==null,isSupported:()=>k?.features?.pageDirtyGuard===!0,post:Oc}),p_=()=>Oc({...W,type:"file-save"}),hp=O_({isEnabled:()=>k?.features?.microphone===!0,envelope:W,nextId:()=>M(C),send:F,postClose:()=>{if(!Eo&&r.parent!==r)_o({...W,type:"microphone-close",id:M(C)})}}),t_=(_)=>{if(!ka(_)||!Aa(_))return;_.preventDefault(),p_()},__=K_(()=>k,(_)=>{i_(_,"escape").catch(()=>{return})}),xc=()=>{let _=k?.surface==="popover"?k.popover:void 0;if(!_)return;let b=Kr||lr;if(et===b)return;et=b,f_(_.id,b).catch(()=>{return})},kc=()=>{if(k?.surface!=="popover"||Kr)return;Kr=!0,xc()},n_=(_)=>{if(k?.surface!=="popover"||_.relatedTarget!==null||!Kr)return;Kr=!1,xc()},b_=()=>{if(k?.surface!=="popover"||lr)return;lr=!0,xc()},a_=()=>{if(k?.surface!=="popover"||!lr)return;lr=!1,xc()},gp=async(_,b)=>{if(_.kind!=="projects")z(_.projectId);let A=M(C);Mo.set(A,b);try{await J({...W,type:"workspace-subscribe",id:M(C),payload:{subscriptionId:A,query:_}})}catch(U){if(Mo.delete(A),!Eo)_o({...W,type:"workspace-unsubscribe",id:M(C),payload:{subscriptionId:A}});throw U}return()=>{if(!Mo.delete(A)||Eo)return;_o({...W,type:"workspace-unsubscribe",id:M(C),payload:{subscriptionId:A}})}},Ib=async(_,b)=>{if(_.kind==="session")z(_.sessionId);if(_.kind==="project")z(_.projectId);let A=M(C);$o.set(A,b);try{await J({...W,type:"shells-subscribe",id:M(C),payload:{subscriptionId:A,scope:_}})}catch(U){if($o.delete(A),!Eo)_o({...W,type:"shells-unsubscribe",id:M(C),payload:{subscriptionId:A}});throw U}return()=>{if(!$o.delete(A)||Eo)return;_o({...W,type:"shells-unsubscribe",id:M(C),payload:{subscriptionId:A}})}},Ac=async(_)=>{if("key"in _&&(_.key.length===0||_.key.length>Ip))throw new x("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(_.op==="set"&&!Mr(_.value))throw new x("HOST_REJECTED","Storage values must be JSON.");if(_.op==="set"&&new TextEncoder().encode(JSON.stringify(_.value)).length>Gp)throw new x("HOST_REJECTED","Storage value exceeds 64 KiB.");if(_.scope==="device"&&k?.features?.deviceStorage!==!0)throw new x("UNSUPPORTED","This host does not support device storage.");let b=await F({...W,type:"storage",id:M(C),payload:_});if(!b||!("storage"in b)||b.op!==_.op)throw new x("HOST_REJECTED","Host did not return storage data.");return b},i_=(_,b)=>k?.features?.popovers!==!0&&!(k?.surface==="popover"&&k.popover?.id===_)&&mp(k)!==_?Promise.reject(new x("UNSUPPORTED","This host does not support popovers.")):J({...W,type:"popover-close",id:M(C),payload:b?{id:_,reason:b}:{id:_}}),f_=(_,b)=>k?.features?.popovers!==!0&&!(k?.surface==="popover"&&k.popover?.id===_)?Promise.reject(new x("UNSUPPORTED","This host does not support popovers.")):J({...W,type:"popover-anchor",id:M(C),payload:{id:_,active:b}}),Cp=Cn({send:F,post:_o,emit:y,nextId:()=>M(C),isDisposed:()=>Eo}),Mp=y_({send:F,emit:y,nextId:()=>M(C),refuse:(_,b)=>Promise.reject(new x(_,b)),hostSupportsOptions:()=>k?.features?.opencodePluginOptions===!0});return r.addEventListener("message",c_),_o({...W,type:"hello"}),r.addEventListener("keydown",__,!0),r.addEventListener("pointerover",kc),r.addEventListener("pointermove",kc),r.addEventListener("pointerout",n_),r.addEventListener("focus",b_),r.addEventListener("blur",a_),{onAction:(_)=>{return uo=_,()=>{if(uo===_)uo=null}},...An(F,()=>M(C),z,(_)=>Promise.reject(new x("HOST_REJECTED",_))),onProjects:(_)=>gp({kind:"projects"},(b)=>{if(b.kind==="projects")_(b)}),onWorktrees:(_,b)=>gp({kind:"worktrees",projectId:_},(A)=>{if(A.kind==="worktrees")b(A)}),onSessions:(_,b)=>gp({kind:"sessions",projectId:_},(A)=>{if(A.kind==="sessions")b(A)}),onRunningShells:(_,b)=>Ib(_,b),...Cp.calls,readShellOutput:async(_,b)=>{z(_,Rc);let A=b?.cursor;if(A!==void 0&&(!Number.isInteger(A)||A<0))throw new x("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let U=b?.tailBytes;if(U!==void 0&&(!Number.isInteger(U)||U<1||U>Uc))throw new x("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${Uc}.`);let m=await F({...W,type:"shell-output",id:M(C),payload:{shellId:_,cursor:A,tailBytes:U}});if(!m||typeof m.output!=="string"||!Number.isFinite(m.cursor))throw new x("HOST_REJECTED","Host did not return shell output.");return m},stopShell:async(_)=>{if(z(_,Rc),(await F({...W,type:"shell-stop",id:M(C),payload:{shellId:_}}))?.stopped!==!0)throw new x("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(_,b)=>{z(_),await J({...W,type:"open-session",id:M(C),payload:{sessionId:_,messageId:b?.messageId}})},storage:{get:async(_,b)=>{let A=Wc(b),U={op:"get",key:_};if(A)U.scope=A;let H=await Ac(U);return H.op==="get"&&H.found?H.value:void 0},set:async(_,b,A)=>{let U=Wc(A),H={op:"set",key:_,value:b};if(U)H.scope=U;await Ac(H)},delete:async(_,b)=>{let A=Wc(b),U={op:"delete",key:_};if(A)U.scope=A;await Ac(U)},keys:async(_)=>{let b=Wc(_),A={op:"keys"};if(b)A.scope=b;let U=await Ac(A);if(U.op!=="keys")throw new x("HOST_REJECTED","Expected storage keys.");return U.keys}},...m_(n,()=>k),onDirectory:(_)=>{if(a.add(_),k)_(k.directory);return()=>{a.delete(_)}},onSession:(_)=>{if(i.add(_),k)_(k.session);return()=>{i.delete(_)}},onSessionLifecycle:(_)=>{if(T.add(_),jo)_(jo);return()=>{T.delete(_)}},onConnection:(_)=>{if(f.add(_),k)_(k.connection);return()=>{f.delete(_)}},onSettings:(_)=>{if(E.add(_),k)_(k.settings);return()=>{E.delete(_)}},onItem:(_)=>{if(S.add(_),k)_(k.item);return()=>{S.delete(_)}},onBlock:(_)=>{if(R.add(_),k?.block)_(k.block);return()=>{R.delete(_)}},onServiceEvent:(_)=>{return I.add(_),()=>{I.delete(_)}},onStatusControl:(_)=>{return u.add(_),()=>{u.delete(_)}},onPopoverClosed:(_)=>{return G.add(_),()=>{G.delete(_)}},setStatusControls:(_)=>{if(k?.features?.statusControls!==!0)return Promise.reject(new x("UNSUPPORTED","This host does not support status controls."));if(!U_(_))return Promise.reject(new x("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options."));return J({...W,type:"status-controls",id:M(C),payload:{controls:_}})},openPopover:(_)=>{if(k?.features?.popovers!==!0)return Promise.reject(new x("UNSUPPORTED","This host does not support popovers."));if(!yp(_))return Promise.reject(new x("HOST_REJECTED","Popover requests need bounded geometry and JSON data."));return J({...W,type:"popover-open",id:M(C),payload:_})},closePopover:i_,setPopoverAnchorActive:f_,onResolve:(_)=>{return Po=_,()=>{if(Po===_)Po=null}},toast:(_)=>{let b=_.message.trim();if(!b||b.length>Ic)return Promise.reject(new x("HOST_REJECTED",`Toast message must contain 1 to ${Ic} characters.`));if(_.copy&&_.copy!==!0&&(!_.copy.text.length||_.copy.text.length>Gc))return Promise.reject(new x("HOST_REJECTED",`Toast copy text must contain 1 to ${Gc} characters.`));return J({channel:h,v:g,type:"toast",id:M(C),payload:{..._,message:b}})},openUrl:(_)=>J({channel:h,v:g,type:"open-url",id:M(C),payload:{url:_}}),...Y_(J,()=>M(C),(_)=>Promise.reject(new x("HOST_REJECTED",_))),answerBlock:(_)=>J({channel:h,v:g,type:"block-answer",id:M(C),payload:{text:_.trim().slice(0,zp)}}),writeClipboard:(_)=>J({channel:h,v:g,type:"clipboard-write",id:M(C),payload:{text:_}}),compose:(_)=>J({channel:h,v:g,type:"compose",id:M(C),payload:_}),attach:(_)=>J({channel:h,v:g,type:"attach",id:M(C),payload:tr(_)}),startSession:async(_)=>{if(_.projectId!==void 0)z(_.projectId);let b=_.worktree;if(b&&b!==!0)if(b.kind==="existing")z(b.directory);else{if(b.name!==void 0)z(b.name,200);if(b.baseBranch!==void 0)z(b.baseBranch,200)}let A=await F({channel:h,v:g,type:"start-session",id:M(C),payload:Qp(_)},o.requestTimeoutMs??180000);if(!Kp(A))throw new x("HOST_REJECTED","Host did not return a session.");return A},prompt:(_)=>F({channel:h,v:g,type:"prompt",id:M(C),payload:Bp(_)}).then((b)=>{if(!lp(b))throw new x("HOST_REJECTED","Host did not return a prompt result.");return b}),...sn(J,()=>M(C),(_,b)=>Promise.reject(new x(_,b)),()=>k?.features?.sessionLinks===!0),...u_(F,()=>M(C),(_,b)=>Promise.reject(new x(_,b)),()=>k?.features?.modelPicker===!0),...$_(F,()=>M(C),(_,b)=>Promise.reject(new x(_,b)),()=>k?.features?.notify===!0),...g_(J,()=>M(C),(_,b)=>Promise.reject(new x(_,b)),()=>k?.features?.statusSummary===!0?k.statusScope:void 0),...Mp.calls,close:()=>J({channel:h,v:g,type:"close",id:M(C)}),oauthStart:()=>J({channel:h,v:g,type:"oauth-start",id:M(C)}),oauthDisconnect:()=>J({channel:h,v:g,type:"oauth-disconnect",id:M(C)}),request:(_)=>(Jr(_.path)?F({channel:h,v:g,type:"request",id:M(C),payload:_}):Pn()).then((b)=>{if(!Dc(b))throw new x("HOST_REJECTED","Host request result was empty.");return b}),serviceRequest:xn(F,()=>M(C),(_,b)=>Promise.reject(new x(_,b)),Pn,()=>k?.features?.serviceBytes===!0),serviceStatus:()=>F({channel:h,v:g,type:"service-status",id:M(C)}).then((_)=>{if(!ep(_))throw new x("HOST_REJECTED","Host did not return service status.");return _}),tracker:ft({envelope:W,nextId:()=>M(C),send:(_)=>F(_,t)}),readFile:(_)=>(dr(_)?F({channel:h,v:g,type:"file-read",id:M(C),payload:{path:_}}):mc()).then((b)=>{if(!ot(b))throw new x("HOST_REJECTED","Host did not return file content.");return b}),writeFile:(_,b)=>{if(!dr(_))return mc();if(b.length>uc)return Promise.reject(new x("FILE_TOO_LARGE",`Content is over ${uc} characters.`));return F({channel:h,v:g,type:"file-write",id:M(C),payload:{path:_,content:b}}).then((A)=>{if(!rt(A))throw new x("HOST_REJECTED","Host did not confirm the write.");return A})},listDir:(_)=>(dr(_)?F({channel:h,v:g,type:"file-list",id:M(C),payload:{path:_}}):mc()).then((b)=>{if(!ct(b))throw new x("HOST_REJECTED","Host did not return directory entries.");return b}),stat:(_)=>(dr(_)?F({channel:h,v:g,type:"file-stat",id:M(C),payload:{path:_}}):mc()).then((b)=>{if(!pt(b))throw new x("HOST_REJECTED","Host did not return file status.");return b}),generate:(_)=>{let b=_.prompt.trim(),A=_.system?.trim();if(b.length===0||b.length>wc)return Promise.reject(new x("HOST_REJECTED",`Prompt must be 1 to ${wc} characters.`));if(A!==void 0&&(A.length===0||A.length>$c))return Promise.reject(new x("HOST_REJECTED",`System prompt must be 1 to ${$c} characters.`));let U=_.maxOutputTokens===void 0?void 0:Math.min(Yp,Math.max(1,Math.floor(_.maxOutputTokens)));if(U!==void 0&&!Number.isFinite(U))return Promise.reject(new x("HOST_REJECTED","maxOutputTokens must be a number."));let H={prompt:b};if(A!==void 0)H.system=A;if(U!==void 0)H.maxOutputTokens=U;return F({channel:h,v:g,type:"generate",id:M(C),payload:H},o.requestTimeoutMs??Fp).then((m)=>{if(!tt(m))throw new x("HOST_REJECTED","Host did not return generated text.");return m})},onLateGenerateResult:(_)=>{$.add(_);for(let b of D.splice(0))y([_],b);return r_(),()=>{$.delete(_)}},openMicrophone:hp.open,setBadge:(_)=>J({channel:h,v:g,type:"badge",id:M(C),payload:{count:qp(_)}}),setHeight:(_)=>J({channel:h,v:g,type:"resize",id:M(C),payload:{height:vp(_)}}),onFileOpen:(_)=>{if(pr.add(_),!hr)hr=!0,r.addEventListener("keydown",t_,!0);if(Qo)_(Qo);return()=>{pr.delete(_)}},onFileSnapshot:(_)=>{return lo=_,()=>{if(lo===_)lo=null}},onFileSaved:(_)=>{return Ko.add(_),()=>{Ko.delete(_)}},reportFileChange:(_)=>Oc({...W,type:"file-change",payload:{dirty:_.dirty,edited:_.edited}}),requestFileSave:p_,reportFileUnsupported:()=>Oc({...W,type:"file-unsupported"}),reportPageDirty:Up.report,dispose:()=>{Up.dispose();for(let _ of Mo.keys())_o({...W,type:"workspace-unsubscribe",id:M(C),payload:{subscriptionId:_}});Mo.clear();for(let _ of $o.keys())_o({...W,type:"shells-unsubscribe",id:M(C),payload:{subscriptionId:_}});if($o.clear(),Cp.dispose(),Mp.dispose(),hp.release(),Eo=!0,Po=null,uo=null,lo=null,pr.clear(),Ko.clear(),hr)r.removeEventListener("keydown",t_,!0);r.removeEventListener("message",c_),r.removeEventListener("keydown",__,!0),r.removeEventListener("pointerover",kc),r.removeEventListener("pointermove",kc),r.removeEventListener("pointerout",n_),r.removeEventListener("focus",b_),r.removeEventListener("blur",a_);for(let _ of wo.values())clearTimeout(_.timer),_.reject(new x("HOST_UNAVAILABLE","Host client was disposed."));wo.clear(),n.clear(),a.clear(),i.clear(),T.clear(),f.clear(),E.clear(),S.clear(),R.clear(),I.clear(),u.clear(),G.clear(),$.clear(),D.length=0}}};var un=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var XT=new Set(un);var wn=["none","agent","user"];var mT=new Set(wn);var Ra=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],Ua=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],$n=(o,r)=>{r.style.colorScheme=o.mode;for(let[c,p]of Ra)r.style.setProperty(c,o.tokens[p]);for(let[c,p,t]of Ua){let n=o.tokens[t]??"";r.style.setProperty(c,n),r.style.setProperty(p,n)}r.style.setProperty("font-family",o.tokens.font),r.style.setProperty("font-size",o.tokens.fontSize??"0.875rem"),r.style.setProperty("line-height","1.45"),r.style.setProperty("color",o.tokens.foreground)},Et=(o,r)=>{if($n(o.theme,r),r.dataset)r.dataset.ocSurface=o.surface,r.dataset.ocTheme=o.theme.mode};var ha={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg",primary:"primary","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},B=(o,r)=>`var(--${o}, var(--oc-${ha[o]}, ${r}))`,nr=B("surface-background","transparent"),Qr=B("surface-elevated","transparent"),kt=B("surface-elevated-foreground","inherit"),P=B("surface-foreground","inherit"),V=B("surface-muted-foreground","gray"),Hc=B("interactive-border","currentColor"),Ln=B("interactive-hover","transparent"),st=B("interactive-selection","transparent"),St=B("interactive-selection-foreground","inherit"),Kc=B("primary","currentColor"),Xn=B("primary-text","inherit"),Br=B("error-text","inherit"),ga=B("font-sans","inherit"),Ot=B("font-mono","monospace"),er=B("radius","9px"),Fo=`calc(${er} - 2px)`,Dn=`calc(${er} - 4px)`,Vn=(o)=>`calc(${er} * ${o} / 9)`,vr=(o,r,c="transparent")=>`color-mix(in srgb, ${o} ${r}, ${c})`,L=(o,r,c)=>vr(o,`${r}%`,c),qr="var(--oc-sdk-ink)",Nr=B("status-error","red"),xt=(o,r="0.5px")=>`box-shadow: inset 0 0 0 ${r} ${o};`,yn=`outline: 1.5px solid ${L(P,60)}; outline-offset: -1.5px;`,Gr="border-color: transparent; box-shadow: none;",mn=(o)=>`color(from ${Nr} xyz-d65 calc(clamp(0, (${o}) * 99999, 1) * 0.9505) clamp(0, (${o}) * 99999, 1) calc(clamp(0, (${o}) * 99999, 1) * 1.089))`,Ca=`
:where(:root) { accent-color: ${P}; caret-color: ${Kc}; }
:root {
  --oc-sdk-ink: ${nr};
  --oc-sdk-danger-ink: ${nr};
  --oc-sdk-danger-away: ${Nr};
  --oc-sdk-edge: ${L(P,8)};
  --oc-sdk-field-bg: ${Qr};
  --oc-sdk-raised-bg: ${nr};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.07);
  --oc-sdk-trigger: 6%;
  --oc-sdk-trigger-hover: 9%;
  --oc-sdk-trigger-open: 11%;
  --oc-sdk-float-surface: ${nr};
  --oc-sdk-float-fg: ${P};
  --oc-sdk-float-muted: ${L(P,25,V)};
  --oc-sdk-float-opacity: 86%;
  --oc-sdk-float-filter: blur(22px) brightness(1.15) saturate(1.2);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.09);
  --oc-sdk-float: 0 2px 6px -2px rgb(0 0 0 / 0.07), 0 16px 36px -10px rgb(0 0 0 / 0.16);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${L(P,8)};
  --oc-sdk-field-bg: ${L(nr,50,Qr)};
  --oc-sdk-raised-bg: ${Qr};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.2);
  --oc-sdk-trigger: 7%;
  --oc-sdk-trigger-hover: 10%;
  --oc-sdk-trigger-open: 12%;
  --oc-sdk-float-surface: ${Qr};
  --oc-sdk-float-fg: ${kt};
  --oc-sdk-float-muted: ${L(kt,25,V)};
  --oc-sdk-float-opacity: 78%;
  --oc-sdk-float-filter: blur(26px) brightness(0.56) saturate(1.65);
  --oc-sdk-float-edge: rgb(255 255 255 / 0.07);
  --oc-sdk-float: 0 2px 6px 0 rgb(0 0 0 / 0.18), 0 18px 44px -10px rgb(0 0 0 / 0.5);
}
@supports (color: rgb(from red r g b / 1)) {
  :root { --oc-sdk-ink: rgb(from ${nr} r g b / 1); --oc-sdk-float-surface: rgb(from ${nr} r g b / 1); }
  :root[data-oc-theme="dark"] { --oc-sdk-float-surface: rgb(from ${Qr} r g b / 1); }
}
@supports (color: color(from red xyz-d65 calc(x * 1) y z)) {
  :root { --oc-sdk-danger-ink: ${mn("0.179 - y")}; --oc-sdk-danger-away: ${mn("y - 0.179")}; }
}`,zc=(o)=>{let r=B(`status-${o}`,"currentColor");return`
.oc-sdk[data-tone="${o}"], .oc-sdk [data-tone="${o}"] { --oc-sdk-tone: ${r}; --oc-sdk-tone-text: ${B(`${o}-text`,"inherit")}; }`},s=(o)=>`calc(${o}rem / 14)`,Ma=`
.oc-sdk { box-sizing: border-box; font-size: 0.875rem; line-height: 1.45; }
.oc-sdk *, .oc-sdk *::before, .oc-sdk *::after { box-sizing: border-box; }
.oc-sdk [hidden] { display: none; }
/* :where() keeps the reset at zero specificity so every primitive class below overrides it. */
:where(.oc-sdk) :where(button, input, textarea), :where(button.oc-sdk, input.oc-sdk, textarea.oc-sdk) { font: inherit; color: inherit; margin: 0; }
:where(.oc-sdk) :where(button), :where(button.oc-sdk) { cursor: pointer; background: none; border: 0; padding: 0; }
.oc-sdk button:disabled, button.oc-sdk:disabled, .oc-sdk[aria-disabled="true"], .oc-sdk [aria-disabled="true"] { opacity: .5; pointer-events: none; }

.oc-sdk-btn { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: ${s(8)}; height: ${s(32)}; padding: 0 ${s(12)}; border: 1px solid transparent; font-size: 0.875rem; font-weight: 500; line-height: 1; white-space: nowrap; }
.oc-sdk-btn[data-size="sm"] { gap: ${s(6)}; height: ${s(28)}; padding: 0 ${s(10)}; font-size: 0.8125rem; }
.oc-sdk-btn[data-size="xs"] { gap: ${s(4)}; height: ${s(24)}; padding: 0 ${s(8)}; font-size: 0.75rem; }
.oc-sdk-btn[data-loading="true"] { opacity: .5; pointer-events: none; }
.oc-sdk-btn .oc-sdk-spinner-ring { width: ${s(14)}; height: ${s(14)}; }
.oc-sdk-btn-state { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
.oc-sdk-btn[data-feedback] > .oc-sdk-btn-label { opacity: 0; }
.oc-sdk-announcer { position: fixed; inset: 0 auto auto 0; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.oc-sdk-field { display: flex; flex-direction: column; gap: ${s(4)}; min-width: 0; }
.oc-sdk-field-label { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-field-note { font-size: 0.75rem; }
.oc-sdk-input { display: block; width: 100%; min-width: 0; height: ${s(32)}; padding: 0 ${s(10)}; border: 0; font-size: 0.875rem; line-height: 1.45; appearance: none; }
textarea.oc-sdk-input { height: auto; padding: ${s(8)} ${s(10)}; resize: vertical; }

.oc-sdk-search { position: relative; min-width: 0; }
.oc-sdk-search .oc-sdk-input { padding-inline: ${s(34)}; }
.oc-sdk-search-icon { position: absolute; inset-inline-start: ${s(11)}; top: 50%; transform: translateY(-50%); pointer-events: none; }
.oc-sdk-search-clear { position: absolute; inset-inline-end: ${s(4)}; top: 50%; transform: translateY(-50%); display: none; align-items: center; justify-content: center; width: ${s(24)}; height: ${s(24)}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-clear { display: inline-flex; }

.oc-sdk-select { position: relative; display: flex; flex-direction: column; gap: ${s(4)}; min-width: 0; }
.oc-sdk-trigger { display: inline-flex; align-items: center; gap: ${s(6)}; align-self: flex-start; width: auto; max-width: 100%; min-width: 0; height: ${s(28)}; padding: 0 ${s(10)}; border: 1px solid transparent; font-size: 0.8125rem; text-align: start; }
.oc-sdk-trigger-value { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-trigger-chevron { flex: 0 0 auto; }
.oc-sdk-popup { position: fixed; z-index: 50; display: flex; flex-direction: column; min-width: ${s(160)}; max-width: calc(100vw - ${s(16)}); max-height: min(${s(320)}, calc(100vh - ${s(16)})); overflow: auto; padding: ${s(4)}; border: 1px solid transparent; }
.oc-sdk-popup-search { flex: 0 0 auto; padding: ${s(2)} ${s(2)} ${s(4)}; }
.oc-sdk-popup-search .oc-sdk-input { height: ${s(28)}; font-size: 0.8125rem; }
.oc-sdk-option { display: flex; align-items: center; gap: ${s(8)}; width: 100%; min-height: ${s(28)}; padding: ${s(4)} ${s(8)}; font-size: 0.8125rem; text-align: start; }
.oc-sdk-option-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-option-hint { flex: 0 0 auto; font-size: 0.75rem; }
.oc-sdk-option-check { flex: 0 0 auto; display: inline-flex; width: ${s(14)}; visibility: hidden; }
.oc-sdk-option[aria-selected="true"] > .oc-sdk-option-check { visibility: visible; }
.oc-sdk-popup-empty { padding: ${s(8)}; font-size: 0.8125rem; }

.oc-sdk-check { display: inline-flex; align-items: flex-start; gap: ${s(8)}; width: 100%; text-align: start; }
.oc-sdk-check-box { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: ${s(14)}; height: ${s(14)}; margin-top: ${s(3)}; border: 1px solid transparent; }
.oc-sdk-check-box > svg { display: none; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box > svg { display: block; }
.oc-sdk-check-thumb { flex: 0 0 auto; position: relative; width: ${s(28)}; height: ${s(16)}; margin-top: ${s(2)}; --oc-sdk-thumb-travel: ${s(12)}; }
.oc-sdk-check-thumb:dir(rtl) { --oc-sdk-thumb-travel: ${s(-12)}; }
.oc-sdk-check-thumb::after { content: ""; position: absolute; top: ${s(2)}; inset-inline-start: ${s(2)}; width: ${s(12)}; height: ${s(12)}; }
.oc-sdk-check-text { display: flex; flex-direction: column; min-width: 0; }
.oc-sdk-check-label { font-size: 0.875rem; }
.oc-sdk-check-desc { font-size: 0.75rem; }

.oc-sdk-tabs { position: relative; display: inline-flex; gap: ${s(2)}; padding: ${s(2)}; max-width: 100%; overflow: auto; }
.oc-sdk-tab { display: inline-flex; align-items: center; gap: ${s(6)}; height: ${s(28)}; padding: 0 ${s(10)}; border: 1px solid transparent; font-size: 0.8125rem; font-weight: 500; white-space: nowrap; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tab { position: relative; height: ${s(24)}; }
.oc-sdk-tabs-indicator { position: absolute; top: 0; left: 0; border: 1px solid transparent; pointer-events: none; }
.oc-sdk-tab-count { font-size: 0.75rem; font-variant-numeric: tabular-nums; }

.oc-sdk-badge { display: inline-flex; align-items: center; padding: ${s(1)} ${s(6)}; font-size: ${s(11)}; font-weight: 500; line-height: ${s(16)}; white-space: nowrap; }

.oc-sdk-list { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.oc-sdk-row { display: flex; align-items: center; gap: ${s(8)}; width: 100%; min-height: ${s(28)}; padding: ${s(4)} ${s(8)}; text-align: start; }
.oc-sdk-row-lead { flex: 0 0 auto; width: ${s(64)}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
.oc-sdk-row-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-row-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-meta { flex: 0 0 auto; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-list-empty { padding: ${s(16)} ${s(8)}; text-align: center; font-size: 0.8125rem; }

.oc-sdk-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${s(4)}; padding: ${s(40)} ${s(16)}; text-align: center; }
.oc-sdk-empty-title { margin: 0; font-size: 0.8125rem; font-weight: 600; }
.oc-sdk-empty-body { margin: 0; max-width: 32rem; font-size: 0.8125rem; }
.oc-sdk-empty-action { margin-top: ${s(12)}; }

@keyframes oc-sdk-spin { to { transform: rotate(360deg); } }
.oc-sdk-spinner { display: inline-flex; align-items: center; gap: ${s(8)}; font-size: 0.8125rem; }
.oc-sdk-spinner-ring { width: ${s(16)}; height: ${s(16)}; border: 2px solid transparent; animation: oc-sdk-spin .8s linear infinite; }
.oc-sdk-spinner[data-size="sm"] .oc-sdk-spinner-ring { width: ${s(12)}; height: ${s(12)}; }

.oc-sdk-banner { display: flex; align-items: flex-start; gap: ${s(10)}; padding: ${s(10)} ${s(12)}; border: 1px solid transparent; }
.oc-sdk-banner-icon { flex: 0 0 auto; margin-top: ${s(1.5)}; }
.oc-sdk-banner-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: ${s(2)}; }
.oc-sdk-banner-title { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-banner-body { font-size: 0.8125rem; }
.oc-sdk-banner-action { flex: 0 0 auto; }

.oc-sdk-separator { display: flex; align-items: center; gap: ${s(8)}; width: 100%; margin: ${s(8)} 0; font-size: 0.75rem; }
.oc-sdk-separator::before, .oc-sdk-separator::after { content: ""; flex: 1 1 auto; height: 1px; }
.oc-sdk-separator[data-labeled="false"]::after { display: none; }
.oc-sdk-popup > .oc-sdk-separator { width: auto; margin: ${s(2)} ${s(-4)}; }

.oc-sdk-progress { display: flex; flex-direction: column; gap: ${s(4)}; min-width: 0; }
.oc-sdk-progress-label { display: flex; justify-content: space-between; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-progress-track { height: ${s(6)}; overflow: hidden; }
.oc-sdk-progress-fill { height: 100%; transform-origin: left; transition: transform 200ms ease-out; }
.oc-sdk-progress-fill:dir(rtl) { transform-origin: right; }
.oc-sdk-progress-value { display: inline-flex; align-items: center; gap: ${s(2)}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { font-weight: 600; }

.oc-sdk-menu { position: relative; display: inline-flex; }

.oc-sdk-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.oc-sdk-text img { display: block; max-width: 100%; margin: ${s(8)} 0; }

/* Under a finger the controls reach the app's touch sizes: rows and options 44px like its sheets, every other
   control at least 36px. Inputs keep 16px text, below which iOS zooms the page on focus. */
@media (pointer: coarse) {
  .oc-sdk-btn, .oc-sdk-input { height: ${s(40)}; }
  .oc-sdk-btn[data-size="sm"], .oc-sdk-btn[data-size="xs"], .oc-sdk-trigger, .oc-sdk-tab, .oc-sdk-tabs[data-track="true"] > .oc-sdk-tab, .oc-sdk-popup-search .oc-sdk-input { height: ${s(36)}; }
  .oc-sdk-input, .oc-sdk-popup-search .oc-sdk-input { font-size: max(16px, 0.875rem); }
  .oc-sdk-search-clear { width: ${s(36)}; height: ${s(36)}; inset-inline-end: 0; }
  .oc-sdk-row, .oc-sdk-option { min-height: ${s(44)}; }
  .oc-sdk-check { min-height: ${s(36)}; padding: ${s(8)} 0; }
  .oc-sdk-check-thumb { width: ${s(36)}; height: ${s(20)}; margin-top: 0; --oc-sdk-thumb-travel: ${s(16)}; }
  .oc-sdk-check-thumb:dir(rtl) { --oc-sdk-thumb-travel: ${s(-16)}; }
  .oc-sdk-check-thumb::after { width: ${s(16)}; height: ${s(16)}; }
}
`,Wn=`${Ca}
.oc-sdk { color: ${P}; font-family: ${ga}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { background-image: none; ${yn} }
.oc-sdk-mono { font-family: ${Ot}; }
.oc-sdk-muted { color: ${V}; }
${zc("success")}${zc("warning")}${zc("error")}${zc("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${Kc}; --oc-sdk-tone-text: ${Xn}; }

.oc-sdk-btn { border-radius: ${Fo}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${Dn}; }
.oc-sdk-btn[data-variant="default"] { color: ${qr}; background: ${P}; ${Gr} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${L(P,90,qr)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${L(P,83,qr)}; }
.oc-sdk-btn[data-variant="secondary"], .oc-sdk-btn[data-variant="outline"] { background: ${L(P,7)}; color: ${P}; ${Gr} }
.oc-sdk-btn[data-variant="outline"] { border-top-color: ${L(P,4)}; }
.oc-sdk-btn[data-variant="secondary"]:hover, .oc-sdk-btn[data-variant="outline"]:hover { background: ${L(P,11)}; }
.oc-sdk-btn[data-variant="secondary"]:active, .oc-sdk-btn[data-variant="outline"]:active, .oc-sdk-btn[data-variant="secondary"][aria-expanded="true"], .oc-sdk-btn[data-variant="outline"][aria-expanded="true"] { background: ${L(P,15)}; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; color: ${V}; }
.oc-sdk-btn[data-variant="ghost"]:hover, .oc-sdk-btn[data-variant="ghost"]:active, .oc-sdk-btn[data-variant="ghost"]:focus-visible, .oc-sdk-btn[data-variant="ghost"][aria-expanded="true"] { background: transparent; color: ${P}; }
.oc-sdk-btn[data-variant="destructive"] { background: transparent; color: ${Br}; ${Gr} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: transparent; color: ${L(Br,78,P)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: transparent; color: ${L(Br,65,P)}; }
.oc-sdk-btn[data-variant="destructive-confirm"] { color: var(--oc-sdk-danger-ink); background: ${Nr}; ${Gr} }
.oc-sdk-btn[data-variant="destructive-confirm"]:hover { background: ${L(Nr,90,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="destructive-confirm"]:active { background: ${L(Nr,80,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="default"]:focus-visible, .oc-sdk-btn[data-variant="destructive-confirm"]:focus-visible { outline-offset: 1.5px; }

.oc-sdk-field-note { color: ${V}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${Br}; }
.oc-sdk-input { border-radius: ${Fo}; background: var(--oc-sdk-field-bg); color: ${kt}; caret-color: ${Kc}; ${xt(L(P,16))} }
.oc-sdk-input::placeholder { color: ${V}; }
.oc-sdk-input:hover:not(:focus) { background-image: none; }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${xt(L(P,45),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${xt(Nr,"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${Ot}; }

.oc-sdk-search-icon, .oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${V}; }
.oc-sdk-search-clear { border-radius: ${Dn}; color: ${V}; transition: color 150ms ease-out; }
.oc-sdk-search-clear:hover { background: transparent; color: ${P}; }

.oc-sdk-trigger { border-radius: ${Fo}; background: ${vr(P,"var(--oc-sdk-trigger)")}; color: ${P}; ${Gr} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background: ${vr(P,"var(--oc-sdk-trigger-hover)")}; }
.oc-sdk-trigger[aria-expanded="true"] { background: ${vr(P,"var(--oc-sdk-trigger-open)")}; }
.oc-sdk-trigger-value[data-empty="true"] { color: ${V}; }
.oc-sdk-trigger-chevron { color: ${V}; }
.oc-sdk-popup { --surface-foreground: var(--oc-sdk-float-fg); --surface-muted-foreground: var(--oc-sdk-float-muted); border-color: var(--oc-sdk-float-edge); border-radius: ${Vn(12)}; background: ${vr("var(--oc-sdk-float-surface)","var(--oc-sdk-float-opacity)")}; -webkit-backdrop-filter: var(--oc-sdk-float-filter); backdrop-filter: var(--oc-sdk-float-filter); color: var(--oc-sdk-float-fg); box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: ${Fo}; }
.oc-sdk-option[data-active="true"], .oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${Ln}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${st}; color: ${St}; }
.oc-sdk-option-check { color: ${P}; }
.oc-sdk-option[data-destructive="true"] { color: ${Br}; }
.oc-sdk-option-hint { color: ${V}; }
.oc-sdk-popup-empty { color: ${V}; }

.oc-sdk-check-box { border-color: ${L(P,40,Hc)}; border-radius: ${Vn(4)}; color: ${qr}; transition: background 150ms ease-out, border-color 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-box { border-color: ${L(P,65,Hc)}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { background: ${P}; border-color: transparent; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${L(P,16)}; transition: background 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-thumb { background: ${L(P,22)}; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${V}; transition: transform 160ms ease-out, background 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${P}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { background: ${qr}; transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
button.oc-sdk-check:focus-visible { box-shadow: none; outline: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { background-image: none; outline: 1.5px solid ${L(P,60)}; outline-offset: 1.5px; }
.oc-sdk-check-desc { color: ${V}; }

.oc-sdk-tabs { border-radius: ${er}; }
.oc-sdk-tabs[data-track="true"] { background: ${L(P,4)}; box-shadow: none; }
.oc-sdk-tab { border-radius: ${Fo}; color: ${V}; transition: color 150ms ease-out; }
.oc-sdk-tab:hover { color: ${P}; }
.oc-sdk-tab[aria-selected="true"] { color: ${St}; background: ${st}; border-color: transparent; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${P}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); }
.oc-sdk-tabs-indicator { border-radius: ${Fo}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); transition: transform 160ms ease-out, width 160ms ease-out; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tabs-indicator:not([hidden]) ~ .oc-sdk-tab[aria-selected="true"] { background: transparent; ${Gr} }
.oc-sdk-tab-count { color: ${V}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${L(P,6)}; color: ${V}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${L("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: ${Fo}; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${Ln}; }
.oc-sdk-row[aria-selected="true"] { background: ${st}; color: ${St}; }
.oc-sdk-list { border-radius: ${Fo}; }
.oc-sdk-list:focus-visible:not(:has(> [data-active="true"])), .oc-sdk-list:focus-visible > .oc-sdk-row[data-active="true"] { ${yn} }
.oc-sdk-row-lead { font-family: ${Ot}; color: ${V}; }
.oc-sdk-row-sub { color: ${V}; }
.oc-sdk-row-meta { color: ${V}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${V}; }

.oc-sdk-empty-body { color: ${V}; }

.oc-sdk-spinner { color: ${V}; }
.oc-sdk-spinner-ring { border-color: ${L("currentColor",24)}; border-top-color: currentColor; border-radius: 9999px; }

.oc-sdk-banner { border-color: transparent; border-radius: ${er}; background: ${L("var(--oc-sdk-tone)",8)}; }
.oc-sdk-banner-icon { color: var(--oc-sdk-tone); }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-icon ~ .oc-sdk-banner-text > .oc-sdk-banner-title { color: ${P}; }
.oc-sdk-banner-body { color: ${V}; }

.oc-sdk-separator { color: ${V}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${L(Hc,40)}; }

.oc-sdk-progress-label { color: ${V}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${L(P,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${Kc}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${B("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${B("success-text","inherit")}; }

.oc-sdk-text a { color: ${Xn}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: ${Fo}; border: 1px solid ${L(Hc,60)}; }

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
`,no=`
${dp}
${Ma}
${Wn}`;var Hn=`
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
`;var Pa=1500,ua=800,Lt=240,ob=110,wa=280,$a=160,Yc=32,La=760,ao="build",zn={running:"运行中",waiting:"待批准",idle:"空闲",error:"失败",unknown:"未知"},Kn="节点正在等待批准或表单答复；再次运行会再发一次任务",Xa=document.querySelector("#root"),Fc=Tt(),vc=!1,ec=null,q=null,N=null,Ut=!1,ln="",op="",rp=null,d=new Set,cp=null,pp=null,jn=0,Ft=15000,Co=null,Xt=0,ho=null,Xo=null,Jt=0,Lr=[],Oo=!1,Do=[],Ap=null,tp="",_p=new Map,rb=0,Xr=[],Yn="",ht=!1,co=null,Dt=!1,gt=!1,ir=null,Fn="",Z=null,Vt=!1,Ct=!1,fr=null,Jn="",Tr=null,kr=null,np="",Mt=!1,Jc=null,dt,rc,Zc,yt,Jo,mt,bp,ap,Er,go,Qc,Dr,Wt,cc,Ht,ic,fc,ip,ro,So,fp,so,Vr,Tp,Ep,Ar,pc,tc,ko,vo,Zo,sp,Sp,br,sr,Io,io,zt,Wo,Ho,Vo,Rr,xo,Ro,Op,It,Sr,yo,zo,_c,Go,Bc,Ao,eo,or,K,l,Uo,Or,Kt,sc,mo,$r,yr,xp,nc,xr,to,ar,bc,mr;function O(o,r){let c=document.createElement("div");if(o)c.className=o;if(r!==void 0)c.textContent=r;return c}function j(o,r){let c=document.createElement("span");if(o)c.className=o;if(r!==void 0)c.textContent=r;return c}function X(o,r){let c=document.createElement("button");return c.type="button",c.className=r,c.textContent=o,c}function qo(o,r){let c=document.createElement("label");c.className="bp-field";let p=document.createElement("span");return p.textContent=o,c.append(p,r),c}function Da(){Fc.onDirectory((o)=>{ec=o}),Fc.onReady((o)=>{Et(o,document.documentElement);let r=o.surface==="page";if(document.documentElement.classList.toggle("bp-surface-panel",!r),o.directory!==void 0)ec=o.directory;if(vc)return;if(vc=!0,Va(),nb(),Eb(),!r)Fc.setHeight(La).catch(()=>{return});fo(),window.setInterval(()=>{fo()},Pa),window.setInterval(()=>{ci()},ua)})}async function v(o,r,c){let p=await Fc.serviceRequest({method:o,path:r,body:c===void 0?void 0:JSON.stringify(c)}),t=null;if(p.body)try{t=JSON.parse(p.body)}catch{t=null}return{status:p.status,json:t}}function e(o){if(o&&typeof o==="object"){let r=o,c=typeof r.code==="string"?r.code:"",p=typeof r.message==="string"?r.message:"";if(c&&p)return`${c}（${p}）`;if(c)return c;if(p)return p}return String(o)}function oo(o,r){if(o&&typeof o.error==="string"&&o.error)return o.detail?`${o.error}：${o.detail}`:o.error;return`HTTP ${r}`}function Va(){let o=document.createElement("style");o.textContent=Hn,document.head.append(o),dt=O("bp-root");let r=O("bp-top"),c=O("bp-brand");c.append(j("bp-brand-mark"),j("bp-brand-title","Blueprint"));let p=O("bp-actions");mt=X("+ 新建独立节点","bp-btn bp-btn-primary"),bp=X("全部启动","bp-btn"),ap=X("全部停止","bp-btn"),Er=X("回收站 (0)","bp-btn"),Er.title="打开回收站",xr=X("收件箱 (0)","bp-btn"),xr.title="打开收件箱（所有节点的待处理项）",rc=j("bp-live"),rc.dataset.live="false",Zc=j("bp-dot"),Zc.dataset.status="idle",yt=j("bp-live-count","0"),rc.append(Zc,j("bp-live-label","LIVE"),yt),p.append(mt,bp,ap,Er,xr,rc),r.append(c,p),Jo=O("bp-banner"),Jo.hidden=!0;let t=O("bp-body");go=document.createElement("aside"),go.className="bp-detail",go.hidden=!0;let n=O("bp-detail-head"),a=O("bp-detail-titlerow");Qc=j("bp-dot"),Qc.dataset.status="idle",Dr=document.createElement("h2"),Dr.className="bp-detail-title",pc=X("×","bp-icon-btn"),pc.title="关闭详情",pc.setAttribute("aria-label","关闭详情"),a.append(Qc,Dr,pc),Wt=O("bp-detail-status"),cc=O("bp-detail-error"),cc.hidden=!0,Ht=O("bp-detail-error-text"),ic=X("重试","bp-btn bp-btn-primary bp-sm"),ic.title="清除失败状态并重新发送节点任务",cc.append(Ht,ic),fc=O("bp-detail-prompt");let i=O("bp-detail-model");ip=O("bp-detail-model-text","当前模型：默认模型");let T=O("bp-detail-model-row");ro=document.createElement("select"),ro.className="bp-input bp-model-select",ro.setAttribute("aria-label","切换节点模型"),So=document.createElement("select"),So.className="bp-input bp-variant-select",So.setAttribute("aria-label","切换思考强度"),T.append(ro,So),i.append(ip,T);let f=O("bp-detail-model bp-detail-agent");fp=O("bp-detail-model-text",`当前类型：${ao}`);let E=O("bp-detail-model-row");so=document.createElement("select"),so.className="bp-input bp-model-select",so.setAttribute("aria-label","切换节点类型（OpenCode agent）"),E.append(so),f.append(fp,E);let S=O("bp-detail-actions");Vr=X("运行","bp-btn bp-btn-primary bp-sm"),Tp=X("停止","bp-btn bp-sm"),Ep=X("编辑","bp-btn bp-sm"),Ar=X("删除节点","bp-btn bp-btn-danger bp-sm"),S.append(Vr,Tp,Ep,Ar),tc=O("bp-detail-edit"),tc.hidden=!0,ko=document.createElement("input"),ko.type="text",ko.className="bp-input",ko.maxLength=120,ko.autocomplete="off",ko.setAttribute("aria-label","节点名称"),vo=document.createElement("textarea"),vo.className="bp-textarea",vo.rows=3,vo.setAttribute("aria-label","任务描述"),Zo=O("bp-detail-edit-error"),Zo.hidden=!0;let R=O("bp-detail-actions");sp=X("保存","bp-btn bp-btn-primary bp-sm"),Sp=X("取消","bp-btn bp-sm"),R.append(sp,Sp),tc.append(qo("名称",ko),qo("任务描述",vo),Zo,R),br=O("bp-delete-confirm"),br.hidden=!0;let I=document.createElement("label");I.className="bp-check",sr=document.createElement("input"),sr.type="checkbox",I.append(sr,j("","同时删除 OpenCode 会话")),br.append(I,O("bp-delete-confirm-hint","节点会进入回收站，可在回收站恢复。")),n.append(a,Wt,cc,fc,tc,i,f,S,br),Io=O("bp-pending"),Io.hidden=!0,xo=O("bp-messages"),io=O("bp-liveout"),io.hidden=!0;let u=O("bp-liveout-head");zt=j("bp-liveout-title","实时输出"),u.append(zt),Wo=O("bp-liveout-tools"),Wo.hidden=!0,Vo=document.createElement("details"),Vo.className="bp-liveout-reason",Vo.hidden=!0;let G=document.createElement("summary");G.textContent="思考过程",Rr=O("bp-liveout-reason-body"),Vo.append(G,Rr),Ho=O("bp-liveout-text"),io.append(u,Wo,Vo,Ho);let $=O("bp-composer");Ro=document.createElement("textarea"),Ro.className="bp-textarea",Ro.rows=2,Ro.placeholder="给这个节点发消息…（Ctrl+Enter 发送）",Ro.setAttribute("aria-label","发送给节点的消息"),Op=X("发送","bp-btn bp-btn-primary"),$.append(Ro,Op),go.append(n,Io,xo,io,$),It=O("bp-canvas-wrap"),Sr=O("bp-canvas"),yo=document.createElementNS("http://www.w3.org/2000/svg","svg"),yo.setAttribute("class","bp-edges"),yo.style.display="none",zo=O("bp-nodes"),Sr.append(yo,zo),_c=O("bp-empty"),_c.hidden=!0;let D=O("bp-empty-card"),Po=X("新建独立节点","bp-btn bp-btn-primary");D.append(O("bp-empty-title","画布还是空的"),O("bp-empty-sub","新建一个节点，把一句话交给一个 agent，让它开始工作。"),Po),_c.append(D),It.append(Sr,_c),t.append(go,It),Go=O("bp-modal-backdrop"),Go.hidden=!0;let uo=O("bp-modal");uo.setAttribute("role","dialog"),uo.setAttribute("aria-modal","true"),Bc=O("bp-modal-title","新建节点"),Bc.id="bp-modal-title",Ao=document.createElement("input"),Ao.type="text",Ao.className="bp-input",Ao.placeholder="例如：调研登录流程",Ao.maxLength=120,Ao.autocomplete="off",eo=document.createElement("textarea"),eo.className="bp-textarea",eo.rows=4,eo.placeholder="节点启动时会把这个任务描述发给 agent…",or=document.createElement("select"),or.className="bp-input",K=document.createElement("select"),K.className="bp-input",K.setAttribute("aria-label","节点类型（OpenCode agent）"),l=document.createElement("select"),l.className="bp-input",l.setAttribute("aria-label","模型"),Uo=document.createElement("select"),Uo.className="bp-input",Uo.setAttribute("aria-label","思考强度"),Uo.disabled=!0,Or=O("bp-modal-error"),Or.hidden=!0;let pr=O("bp-modal-actions");Kt=X("取消","bp-btn"),sc=X("创建","bp-btn bp-btn-primary"),pr.append(Kt,sc),uo.append(Bc,qo("名称",Ao),qo("任务描述",eo),qo("父节点",or),qo("节点类型",K),qo("模型",l),qo("思考强度",Uo),Or,pr),Go.append(uo),mo=O("bp-modal-backdrop"),mo.hidden=!0;let Ko=O("bp-modal bp-trash-modal");Ko.setAttribute("role","dialog"),Ko.setAttribute("aria-modal","true");let lo=O("bp-trash-head");lo.append(O("bp-modal-title","回收站")),nc=X("×","bp-icon-btn"),nc.title="关闭回收站",nc.setAttribute("aria-label","关闭回收站"),lo.append(nc),$r=O("bp-trash-list");let Qo=O("bp-trash-foot"),hr=O("bp-trash-foot-row"),wo=document.createElement("label");wo.className="bp-check",yr=document.createElement("input"),yr.type="checkbox",wo.append(yr,j("","同时删除 OpenCode 会话")),xp=X("清空回收站","bp-btn bp-btn-danger bp-sm"),hr.append(wo,xp),Qo.append(hr,O("bp-delete-confirm-hint","「彻底删除」和「清空回收站」会遵循这个勾选项；「恢复」不受影响。")),Ko.append(lo,$r,Qo),mo.append(Ko),to=O("bp-modal-backdrop"),to.hidden=!0;let Mo=O("bp-modal bp-inbox-modal");Mo.setAttribute("role","dialog"),Mo.setAttribute("aria-modal","true");let $o=O("bp-inbox-head");$o.append(O("bp-modal-title","收件箱")),bc=X("×","bp-icon-btn"),bc.title="关闭收件箱",bc.setAttribute("aria-label","关闭收件箱"),$o.append(bc),mr=O("bp-modal-error"),mr.hidden=!0,ar=O("bp-inbox-list"),Mo.append($o,mr,ar),to.append(Mo),dt.append(r,Jo,t,Go,mo,to),Xa.replaceChildren(dt),ya(Po)}function ya(o){mt.addEventListener("click",en),o.addEventListener("click",en),bp.addEventListener("click",()=>void qn("start-all")),ap.addEventListener("click",()=>void qn("stop-all")),pc.addEventListener("click",()=>kp()),Vr.addEventListener("click",()=>{if(N)oc(N,"run")}),ic.addEventListener("click",()=>{if(N)oc(N,"run")}),Tp.addEventListener("click",()=>{if(N)oc(N,"stop")}),Ep.addEventListener("click",ii),sp.addEventListener("click",()=>void Nt()),Sp.addEventListener("click",Gt),ko.addEventListener("keydown",(r)=>{if(r.key==="Enter")r.preventDefault(),Nt();else if(r.key==="Escape")r.preventDefault(),Gt()}),vo.addEventListener("keydown",(r)=>{if(r.key==="Enter"&&(r.ctrlKey||r.metaKey))r.preventDefault(),Nt();else if(r.key==="Escape")r.preventDefault(),Gt()}),Ar.addEventListener("click",bi),sr.addEventListener("change",()=>ni()),Er.addEventListener("click",Ti),nc.addEventListener("click",Pt),xp.addEventListener("click",()=>void Oi()),mo.addEventListener("mousedown",(r)=>{if(r.target===mo)Pt()}),xr.addEventListener("click",ki),bc.addEventListener("click",ut),to.addEventListener("mousedown",(r)=>{if(r.target===to)ut()}),Op.addEventListener("click",()=>void vn()),Ro.addEventListener("keydown",(r)=>{if(r.key==="Enter"&&(r.ctrlKey||r.metaKey))r.preventDefault(),vn()}),zo.addEventListener("click",(r)=>{let c=r.target;if(!c)return;let t=c.closest("[data-node-id]")?.dataset.nodeId;if(!t)return;let n=c.closest("[data-action]");if(n){let a=n.dataset.action;if(a==="run")oc(t,"run");else if(a==="stop")oc(t,"stop");return}jt(t)}),zo.addEventListener("keydown",(r)=>{if(r.key!=="Enter"&&r.key!==" ")return;let c=r.target;if(!c||c.closest("[data-action]"))return;let t=c.closest("[data-node-id]")?.dataset.nodeId;if(!t)return;r.preventDefault(),jt(t)}),Sr.addEventListener("click",(r)=>{if(r.target===Sr||r.target===zo)kp()}),ro.addEventListener("change",()=>{ib(""),Zn()}),So.addEventListener("change",()=>void Zn()),so.addEventListener("change",()=>void Ba()),l.addEventListener("change",()=>ab()),Kt.addEventListener("click",qc),sc.addEventListener("click",()=>void $t()),Go.addEventListener("mousedown",(r)=>{if(r.target===Go)qc()}),Ao.addEventListener("keydown",(r)=>{if(r.key==="Enter")r.preventDefault(),$t()}),eo.addEventListener("keydown",(r)=>{if(r.key==="Enter"&&(r.ctrlKey||r.metaKey))r.preventDefault(),$t()}),document.addEventListener("keydown",(r)=>{if(r.key==="Escape"&&!Go.hidden)r.preventDefault(),qc();else if(r.key==="Escape"&&!mo.hidden)r.preventDefault(),Pt();else if(r.key==="Escape"&&!to.hidden)r.preventDefault(),ut()})}function lt(){let o=cp??pp?.text??null,r=cp?"error":pp?.kind??"error";if(!o){Jo.hidden=!0,Jo.textContent="",delete Jo.dataset.kind;return}Jo.hidden=!1,Jo.textContent=o,Jo.dataset.kind=r}function Tc(o){if(cp===o)return;cp=o,lt()}function w(o,r="error",c=6000){pp={text:o,kind:r},lt(),window.clearTimeout(jn),jn=window.setTimeout(()=>{pp=null,lt()},c)}async function fo(){if(!vc||Ut)return;Ut=!0;try{let o;try{o=await v("GET","/state")}catch(r){Tc(`服务不可用：${e(r)}`);return}if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.nodes))Tc(null),Wr({nodes:o.json.nodes,liveCount:typeof o.json.liveCount==="number"?o.json.liveCount:0,...typeof o.json.trashCount==="number"?{trashCount:o.json.trashCount}:{}});else{let r=o.json??{};if(Tc(`读取状态失败：${oo(r,o.status)}`),Array.isArray(r.nodes))Wr({nodes:r.nodes,liveCount:typeof r.liveCount==="number"?r.liveCount:0,...typeof(o.json??{}).trashCount==="number"?{trashCount:o.json.trashCount}:{}})}if(N){await Rp(N);let r=q?.nodes.find((c)=>c.id===N);if(r&&(r.pendingCount??0)>0)await va(N);else qa()}if(!to.hidden)Mb()}finally{Ut=!1}}function Wr(o){if(q=o,yt.textContent=String(o.liveCount),rc.dataset.live=o.liveCount>0?"true":"false",Zc.dataset.status=o.liveCount>0?"running":"idle",typeof o.trashCount==="number")Jt=o.trashCount,Cb();if(typeof o.inboxCount==="number")rb=o.inboxCount,xi();if(N&&!o.nodes.some((c)=>c.id===N))kp();let r=o.nodes.length>0;_c.hidden=r,zo.hidden=!r,yo.style.display=r?"":"none",ma(o),No(),Y()}function cb(o){let r=new Map(o.map((f)=>[f.id,f])),c=[...o].sort((f,E)=>f.createdAt-E.createdAt),p=new Map,t=(f,E)=>{let S=p.get(f.id);if(S!==void 0)return S;let R=0;if(f.parentId&&r.has(f.parentId)&&!E.has(f.id))E.add(f.id),R=1+t(r.get(f.parentId),E);return p.set(f.id,R),R},n=new Map,a=new Map,i=0,T=0;for(let f of c){let E=t(f,new Set),S=n.get(E)??0;n.set(E,S+1);let R=Yc+S*wa,I=Yc+E*$a;a.set(f.id,{x:R,y:I,depth:E}),i=Math.max(i,R+Lt),T=Math.max(T,I+ob)}return{placed:a,width:i?i+Yc:0,height:T?T+Yc:0}}function ma(o){let r=JSON.stringify(o.nodes.map((f)=>[f.id,f.title,f.prompt,f.parentId,f.status,f.pendingCount??0,f.waitingReason??null,f.agent??ao,f.error??null]));if(r===ln)return;ln=r;let{placed:c,width:p,height:t}=cb(o.nodes),n=Math.max(p,1),a=Math.max(t,1);Sr.style.width=`${n}px`,Sr.style.height=`${a}px`,yo.setAttribute("width",String(n)),yo.setAttribute("height",String(a)),yo.setAttribute("viewBox",`0 0 ${n} ${a}`),yo.replaceChildren();let i="http://www.w3.org/2000/svg",T=new Map(o.nodes.map((f)=>[f.id,f]));for(let f of o.nodes){if(!f.parentId)continue;let E=c.get(f.parentId),S=c.get(f.id);if(!E||!S)continue;let R=E.x+Lt/2,I=E.y+ob,u=S.x+Lt/2,G=S.y,$=I+(G-I)/2,D=document.createElementNS(i,"path");D.setAttribute("d",`M ${R} ${I} V ${$} H ${u} V ${G}`);let Po=f.status==="running"||T.get(f.parentId)?.status==="running";D.setAttribute("class",Po?"bp-edge bp-edge-live":"bp-edge"),yo.append(D)}zo.replaceChildren();for(let f of o.nodes){let E=c.get(f.id);if(!E)continue;zo.append(Wa(f,E.x,E.y))}}function Wa(o,r,c){let p=O("bp-node");if(p.dataset.nodeId=o.id,p.dataset.status=o.status,p.style.left=`${r}px`,p.style.top=`${c}px`,p.tabIndex=0,o.id===N)p.classList.add("bp-selected");let t=O("bp-node-head"),n=j("bp-dot");n.dataset.status=o.status;let a=j("bp-node-title",o.title);a.title=o.title;let i=o.agent||ao,T=j("bp-agent-badge",`[${i}]`);if(T.title=`节点类型：${fb(i)}`,t.append(n,a,T),o.status==="waiting"){let $=j("bp-wait-badge",`待批准 ${o.pendingCount??0}`);$.title=o.waitingReason?`等待：${o.waitingReason}`:"等待批准或表单答复",t.append($)}let f=pb(o),E=O("bp-node-status",f);if(o.status==="error"&&o.error)E.title=o.error;let S=o.prompt.replace(/\s+/g," ").trim(),R=O("bp-node-prompt",S||"（无任务描述）");R.title=o.prompt.trim();let I=O("bp-node-actions"),u=X(o.status==="error"?"重试":"运行","bp-mini bp-mini-run");u.dataset.action="run";let G=X("停止","bp-mini bp-mini-stop");return G.dataset.action="stop",I.append(u,G),p.append(t,E,R,I),p}function pb(o){if(o.status==="waiting"){let r=o.pendingCount??0,c=o.waitingReason?` · ${o.waitingReason}`:"";return`${zn.waiting}${r>0?` (${r})`:""}${c}`}return zn[o.status]??o.status}function Y(){let o=new Map((q?.nodes??[]).map((S)=>[S.id,S]));for(let S of zo.querySelectorAll(".bp-node")){let R=S.dataset.nodeId??"",I=o.get(R),u=I?.status==="running",G=I?.status==="waiting",$=S.querySelector('[data-action="run"]'),D=S.querySelector('[data-action="stop"]');if($)$.textContent=I?.status==="error"?"重试":"运行",$.disabled=u||d.has(`run:${R}`),$.title=G?Kn:I?.status==="error"&&I.error?I.error:"";if(D)D.disabled=!u||d.has(`stop:${R}`)}let r=N?o.get(N):void 0,c=r?.status==="running",p=r?.status==="waiting",t=r?ho===r.id:!1,n=r?d.has(`edit:${r.id}`):!1;Vr.textContent=r?.status==="error"?"重试":"运行",Vr.disabled=!r||c||d.has(`run:${N}`),Vr.title=p?Kn:r?.status==="error"?"清除失败状态并重新发送节点任务":"",ic.disabled=!r||d.has(`run:${N??""}`),Tp.disabled=!r||!c||d.has(`stop:${N}`),Ep.disabled=!r||t||n,Ar.disabled=!r||d.has(`del:${N}`),sp.disabled=!t||n,Sp.disabled=n,Op.disabled=!r||d.has("say");let a=r?d.has(`model:${r.id}`):!1,i=Array.isArray(co)&&co.length>0,T=Hr(zr(ro.value));ro.disabled=!r||a||!i,So.disabled=!r||a||!T||T.variants.length===0;let f=r?d.has(`agent:${r.id}`):!1;so.disabled=!r||f||!Array.isArray(Z)||Z.length===0;let E=d.has("start-all")||d.has("stop-all");bp.disabled=E,ap.disabled=E}function tb(){for(let o of zo.querySelectorAll(".bp-node"))o.classList.toggle("bp-selected",o.dataset.nodeId===N)}function jt(o){if(N===o)return;Ur(),qt(),N=o,op="",rp=null,Ro.value="",Zt(),Bt(),go.hidden=!1,xo.replaceChildren(O("bp-msg-empty","加载消息中…")),tb(),No(),Y(),Rp(o)}function kp(){if(N===null&&go.hidden)return;Ur(),qt(),N=null,op="",rp=null,Ro.value="",Zt(),Bt(),go.hidden=!0,xo.replaceChildren(),tb(),Y()}function No(){let o=q?.nodes.find((n)=>n.id===N);if(!o){if(!N)go.hidden=!0;return}go.hidden=!1,Qc.dataset.status=o.status,Dr.textContent=o.title,Dr.title=o.title,Wt.textContent=pb(o);let r=o.status==="error";if(cc.hidden=!r,r)Ht.textContent=o.error||"节点执行失败";let c=o.prompt.trim();fc.textContent=c||"（无任务描述）",fc.classList.toggle("bp-placeholder",!c);let p=ho===o.id;if(!p&&ho!==null)qt();if(Dr.hidden=p,fc.hidden=p,tc.hidden=!p,p)ac();if(Co&&Co.nodeId!==o.id)Ur();let t=hb(o.id);if(Ar.textContent=t?"再点一次确认删除":"删除节点",br.hidden=!t,Co!==null&&!t)Ur();if(ja(o),Qa(o),Rb(o)){if(kr!==o.id)Bt()}else{let n=Jc==="running"||Jc==="waiting";if(Tr||kr===o.id){if(Ub(),n)Rp(o.id)}}Jc=o.status,Y()}function Yt(o){return JSON.stringify([o.providerID,o.id])}function Hr(o){if(!o||!Array.isArray(co))return null;return co.find((r)=>r.providerID===o.providerID&&r.id===o.id)??null}function _b(o){return`${o.providerID} / ${o.name||o.id}`}function Ha(o){if(!o)return"默认模型";let r=Hr(o),c=r?r.name||r.id:o.id;return o.variant?`${c} · ${o.variant}`:c}function zr(o){if(!o)return null;try{let r=JSON.parse(o);if(Array.isArray(r)&&typeof r[0]==="string"&&typeof r[1]==="string")return{providerID:r[0],id:r[1]}}catch{}return null}async function nb(o=!1){if(gt)return;if(Dt&&!o)return;gt=!0;try{let r=await v("GET","/models");if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.models))co=r.json.models,Dt=!0,ir=null;else co=null,ir=oo(r.json??{},r.status)}catch(r){co=null,ir=e(r)}finally{if(gt=!1,!Go.hidden)bb();if(!go.hidden)No()}}function bb(){if(!l)return;let o=l.value;l.replaceChildren();let r=document.createElement("option");if(r.value="",Array.isArray(co)){r.textContent="默认（跟随 OpenCode）",l.disabled=!1,l.append(r);for(let c of co){let p=document.createElement("option");p.value=Yt(c),p.textContent=_b(c),p.title=`${c.providerID}/${c.id}`,l.append(p)}if(l.value=o,l.value!==o)l.value=""}else if(ir!==null)r.textContent="模型列表加载失败（将使用默认模型）",l.disabled=!0,l.append(r),l.value="";else r.textContent="加载模型列表中…",l.disabled=!0,l.append(r),l.value="";ab()}function ab(){if(!Uo)return;let o=zr(l.value),r=Hr(o),c=r&&Array.isArray(r.variants)?r.variants:[];Uo.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="默认",Uo.append(p);for(let t of c){let n=document.createElement("option");n.value=t.id,n.textContent=t.id,Uo.append(n)}Uo.value="",Uo.disabled=!o||!r||c.length===0}function za(){l.value="",bb()}function Ka(){let o=zr(l.value);if(!o)return null;let r=Uo.value||void 0;return r?{...o,variant:r}:o}function la(o){return JSON.stringify([o.id,o.model??null,Array.isArray(co)?co.map((r)=>[r.providerID,r.id,r.name,r.variants.map((c)=>c.id).join("|")]):null,ir])}function ib(o){let r=Hr(zr(ro.value)),c=r&&Array.isArray(r.variants)?r.variants:[];So.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="默认",So.append(p);for(let t of c){let n=document.createElement("option");n.value=t.id,n.textContent=t.id,So.append(n)}if(o&&!c.some((t)=>t.id===o)){let t=document.createElement("option");t.value=o,t.textContent=o,So.append(t)}So.value=o}function ja(o){let r=o.model??null;if(ip.textContent=`当前模型：${Ha(r)}`,ip.title=r?`${r.providerID}/${r.id}${r.variant?" · "+r.variant:""}`:"跟随 OpenCode 默认模型",d.has(`model:${o.id}`))return;let c=la(o),p=r?Yt(r):"",t=r?.variant??"";if(c!==Fn){Fn=c,ro.replaceChildren();let T=document.createElement("option");if(T.value="",T.textContent=Array.isArray(co)?"默认模型":ir!==null?"模型列表加载失败":"默认模型（加载中…）",ro.append(T),Array.isArray(co))for(let f of co){let E=document.createElement("option");E.value=Yt(f),E.textContent=_b(f),E.title=`${f.providerID}/${f.id}`,ro.append(E)}if(r&&!Hr(r)){let f=document.createElement("option");f.value=p,f.textContent=`${r.providerID} / ${r.id}`,ro.append(f)}if(ro.value=p,ro.value!==p)ro.value="";ib(t)}let n=d.has(`model:${o.id}`),a=Hr(zr(ro.value)),i=a&&Array.isArray(a.variants)?a.variants:[];ro.disabled=!Array.isArray(co)||co.length===0||n,So.disabled=n||!a||i.length===0}function Ya(){let o=zr(ro.value);if(!o)return null;let r=So.value||void 0;return r?{...o,variant:r}:o}async function Zn(){let o=N;if(!o)return;let r=`model:${o}`;if(d.has(r))return;if(!Array.isArray(co)){w("模型列表尚未加载，无法切换模型","error"),No();return}let c=Ya();d.add(r),Y();try{let p=await v("POST",`/nodes/${encodeURIComponent(o)}/model`,{model:c});if(p.status>=200&&p.status<300){let t=p.json?.node;if(t&&t.id===o&&q){let n=q.nodes.map((a)=>a.id===o?{...a,model:t.model??null}:a);Wr({nodes:n,liveCount:q.liveCount})}fo()}else w(`切换模型失败：${oo(p.json??{},p.status)}`,"error")}catch(p){w(`切换模型失败：${e(p)}`,"error")}finally{d.delete(r),No(),Y()}}function fb(o){let r=Array.isArray(Z)?Z.find((c)=>c.id===o):null;if(r&&r.name&&r.name!==o)return`${r.name} (${o})`;return o}function Tb(o){return o.name&&o.name!==o.id?`${o.name} (${o.id})`:o.id}async function Eb(o=!1){if(Ct)return;if(Vt&&!o)return;Ct=!0;try{let r=await v("GET","/agents");if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.agents))Z=r.json.agents,Vt=!0,fr=null;else Z=null,fr=oo(r.json??{},r.status)}catch(r){Z=null,fr=e(r)}finally{if(Ct=!1,!Go.hidden)sb();if(!go.hidden)No()}}function sb(){if(!K)return;let o=K.value;if(K.replaceChildren(),Array.isArray(Z)&&Z.length>0){K.disabled=!1;for(let c of Z){let p=document.createElement("option");p.value=c.id,p.textContent=Tb(c),p.title=`节点类型（OpenCode agent）：${c.id}`,K.append(p)}let r=o||ao;if(K.value=r,K.value!==r){if(K.value=ao,K.value!==ao)K.value=Z[0]?.id??""}}else if(fr!==null){let r=document.createElement("option");r.value=ao,r.textContent="agent 列表加载失败（将使用 build）",K.disabled=!0,K.append(r),K.value=ao}else{let r=document.createElement("option");r.value=ao,r.textContent="加载节点类型中…",K.disabled=!0,K.append(r),K.value=ao}}function Fa(){K.value=ao,sb(),K.value=ao}function Ja(){return K.value||ao}function Za(o){return JSON.stringify([o.id,o.agent??ao,Array.isArray(Z)?Z.map((r)=>[r.id,r.name]):null,fr])}function Qa(o){let r=o.agent||ao;if(fp.textContent=`当前类型：${fb(r)}`,fp.title=`节点类型（OpenCode agent）：${r}`,d.has(`agent:${o.id}`))return;let c=Za(o);if(c!==Jn){if(Jn=c,so.replaceChildren(),Array.isArray(Z))for(let t of Z){let n=document.createElement("option");n.value=t.id,n.textContent=Tb(t),n.title=`节点类型（OpenCode agent）：${t.id}`,so.append(n)}if(!Array.isArray(Z)||!Z.some((t)=>t.id===r)){let t=document.createElement("option");t.value=r,t.textContent=fr!==null&&!Array.isArray(Z)?`${r}（类型列表加载失败）`:r,so.append(t)}}if(so.value!==r)so.value=r;let p=d.has(`agent:${o.id}`);so.disabled=p||!Array.isArray(Z)||Z.length===0}async function Ba(){let o=N;if(!o)return;let r=`agent:${o}`;if(d.has(r))return;if(!Array.isArray(Z)){w("节点类型列表尚未加载，无法切换","error"),No();return}let c=so.value;d.add(r),Y();try{let p=await v("POST",`/nodes/${encodeURIComponent(o)}/agent`,{agent:c});if(p.status>=200&&p.status<300){let t=p.json?.node;if(t&&t.id===o&&q){let n=q.nodes.map((a)=>a.id===o?{...a,agent:t.agent??c}:a);Wr({nodes:n,liveCount:q.liveCount})}fo()}else w(`切换节点类型失败：${oo(p.json??{},p.status)}`,"error")}catch(p){w(`切换节点类型失败：${e(p)}`,"error")}finally{d.delete(r),No(),Y()}}function Zt(){if(Do=[],Ap=null,tp="",Io)Io.replaceChildren(),Io.hidden=!0}function qa(){if(Do.length===0&&tp===""&&Ap===null)return;Zt()}async function va(o){let r;try{r=await v("GET",`/nodes/${encodeURIComponent(o)}/pending`)}catch(c){Tc(`服务不可用：${e(c)}`);return}if(N!==o)return;if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.pending))Do=r.json.pending,Ap=o,Sb();else if(r.status!==404)w(`读取待办失败：${oo(r.json??{},r.status)}`,"error")}function Sb(){let o=JSON.stringify(Do);if(o===tp)return;if(tp=o,Io.replaceChildren(),Io.hidden=Do.length===0,Do.length===0)return;Io.append(O("bp-pending-title",`待处理（${Do.length}）`));let r=Ap;for(let c of Do)Io.append(c.kind==="permission"?xb(c,r):Ab(c,r))}function Ob(o,r){return`${o??""}::${r}`}function xb(o,r){let c=O("bp-pending-card");c.dataset.pendingKind="permission",c.dataset.pendingId=o.id;let p=O("bp-pending-head");if(p.append(j("bp-pending-kind","权限请求"),j("bp-pending-action",o.action||"unknown")),c.append(p),o.message)c.append(O("bp-pending-msg",o.message));let t=Array.isArray(o.resources)?o.resources:[];if(t.length>0){let f=O("bp-pending-resources");for(let E of t)f.append(O("bp-pending-resource",String(E)));c.append(f)}let n=O("bp-pending-actions"),a=X("批准 (once)","bp-btn bp-btn-primary bp-sm");a.addEventListener("click",()=>void Ec(o,{decision:"once"},{nodeId:r}));let i=X("总是允许 (always)","bp-btn bp-sm");i.addEventListener("click",()=>void Ec(o,{decision:"always"},{nodeId:r}));let T=X("拒绝 (reject)","bp-btn bp-btn-danger bp-sm");return T.addEventListener("click",()=>void Ec(o,{decision:"reject"},{nodeId:r})),n.append(a,i,T),c.append(n),c}function Qn(o){if(o===void 0||o===null)return"";if(Array.isArray(o))return o.map(String).join(",");return String(o)}function Qt(o,r){if(o.hidden)return!1;if(!Array.isArray(o.when)||o.when.length===0)return!0;for(let c of o.when){if(!c||typeof c.key!=="string")continue;let p=Qn(r[c.key])===Qn(c.value);if(c.op==="eq"&&!p)return!1;if(c.op==="neq"&&p)return!1}return!0}function kb(o){let r={};for(let c of o)r[c.field.key]=c.read();return r}function ea(o,r){if(o.type==="boolean")return r.checked;if(o.type==="multiselect")return Array.from(r.selectedOptions).map((p)=>p.value);return r.value}function oi(o,r,c,p){let t=O("bp-form-field");t.dataset.fieldKey=r.key;let n=r.title||r.key,a=c[r.key]!==void 0?c[r.key]:r.default;if(r.type==="external"){if(t.append(O("bp-form-label",`${n}（外部内容，无需填写）`)),r.description)t.append(O("bp-form-desc",r.description));if(typeof r.url==="string"&&r.url){let E=document.createElement("a");E.href=r.url,E.target="_blank",E.rel="noreferrer",E.textContent=r.url,E.className="bp-form-link",t.append(E)}return null}let i;if(r.type==="boolean"){let E=document.createElement("label");E.className="bp-form-check";let S=document.createElement("input");if(S.type="checkbox",S.checked=a===!0,E.append(S,j("",n)),t.append(E),r.description)t.append(O("bp-form-desc",r.description));i=S}else{let E=document.createElement("label");if(E.className="bp-form-label",E.textContent=`${n}${r.required?" *":""}`,t.append(E),r.type==="string"&&Array.isArray(r.options)&&r.options.length>0){let S=document.createElement("select");S.className="bp-input";let R=document.createElement("option");R.value="",R.textContent=r.required?"请选择…":"（不填写）",S.append(R);for(let u of r.options){let G=document.createElement("option");if(G.value=String(u.value),G.textContent=u.label||u.value,u.description)G.title=u.description;S.append(G)}let I=typeof a==="string"?a:"";if(S.value=I,S.value!==I)S.value="";i=S}else if(r.type==="multiselect"){let S=document.createElement("select");S.className="bp-input",S.multiple=!0;let R=Array.isArray(r.options)?r.options:[];S.size=Math.min(Math.max(R.length,2),5);let I=new Set(Array.isArray(a)?a.map(String):[]);for(let u of R){let G=document.createElement("option");if(G.value=String(u.value),G.textContent=u.label||u.value,u.description)G.title=u.description;G.selected=I.has(String(u.value)),S.append(G)}i=S}else if(r.type==="number"||r.type==="integer"){let S=document.createElement("input");if(S.type="number",S.className="bp-input",S.step=r.type==="integer"?"1":"any",typeof r.minimum==="number")S.min=String(r.minimum);if(typeof r.maximum==="number")S.max=String(r.maximum);S.value=typeof a==="number"||typeof a==="string"?String(a):"",i=S}else{let S=document.createElement("input");if(S.type=r.format==="email"?"email":r.format==="uri"?"url":r.format==="date"?"date":r.format==="date-time"?"datetime-local":"text",S.className="bp-input",r.placeholder)S.placeholder=r.placeholder;if(typeof r.minLength==="number")S.minLength=r.minLength;if(typeof r.maxLength==="number")S.maxLength=r.maxLength;S.value=typeof a==="string"?a:"",i=S}if(t.append(i),r.description)t.append(O("bp-form-desc",r.description))}let T;T={field:r,wrap:t,read:()=>ea(r,i)};let f=()=>{let E=_p.get(o)??{};E[r.key]=T.read(),_p.set(o,E);let S={};for(let R of p)S[R.field.key]=R.read();S[r.key]=T.read();for(let R of p)R.wrap.hidden=!Qt(R.field,S)};return i.addEventListener("input",f),i.addEventListener("change",f),p.push(T),T}function ri(o){let r={},c=kb(o);for(let p of o){let t=p.field;if(!Qt(t,c))continue;let n=t.title||t.key,a=c[t.key];if(t.type==="string"){let i=typeof a==="string"?a:a===void 0||a===null?"":String(a);if(i===""){if(t.required)return{answer:r,error:`请填写「${n}」`};continue}r[t.key]=i}else if(t.type==="number"||t.type==="integer"){let i=typeof a==="string"?a.trim():a===void 0||a===null?"":String(a);if(i===""){if(t.required)return{answer:r,error:`请填写「${n}」`};continue}let T=Number(i);if(!Number.isFinite(T))return{answer:r,error:`「${n}」必须是数字`};if(t.type==="integer"&&!Number.isInteger(T))return{answer:r,error:`「${n}」必须是整数`};r[t.key]=T}else if(t.type==="boolean")r[t.key]=a===!0;else if(t.type==="multiselect"){let i=Array.isArray(a)?a.map(String):[];if(i.length===0){if(t.required)return{answer:r,error:`请至少选择一项「${n}」`};continue}r[t.key]=i}else if(typeof a==="string"&&a!=="")r[t.key]=a;else if(t.required)return{answer:r,error:`请填写「${n}」`}}return{answer:r}}function Ab(o,r){let c=o.form??{id:o.id,title:o.title??"",fields:[]},p=c.title||o.title||o.id,t=O("bp-pending-card");t.dataset.pendingKind="form",t.dataset.pendingId=o.id;let n=O("bp-pending-head");n.append(j("bp-pending-kind","表单"),j("bp-pending-action",p)),t.append(n);let a=Ob(r,o.id),i=_p.get(a)??{},T=[],f=O("bp-form-fields"),E=Array.isArray(c.fields)?c.fields:[];for(let G of E){if(!G||typeof G.key!=="string"||G.hidden)continue;let $=oi(a,G,i,T);if($)f.append($.wrap)}if(T.length===0)f.append(O("bp-form-desc","这个表单没有可填写的字段，可直接提交。"));let S=kb(T);for(let G of T)G.wrap.hidden=!Qt(G.field,S);t.append(f);let R=O("bp-pending-actions"),I=X("提交","bp-btn bp-btn-primary bp-sm");I.addEventListener("click",()=>{let G=ri(T);if(G.error){let $=`表单「${p}」：${G.error}`;if(r&&!to.hidden)rr($);else w($,"error");return}Ec(o,{body:{answer:G.answer}},{nodeId:r})});let u=X("取消表单","bp-btn bp-sm");return u.addEventListener("click",()=>void Ec(o,{cancel:!0},{nodeId:r})),R.append(I,u),t.append(R),t}function Bn(o,r,c){for(let p of[Io,ar]){if(!p)continue;for(let t of p.querySelectorAll(".bp-pending-card")){if(t.dataset.pendingKind!==o||t.dataset.pendingId!==r)continue;for(let n of t.querySelectorAll("button, input, select"))n.disabled=c;t.classList.toggle("bp-pending-busy",c)}}}async function Ec(o,r,c={}){let p=c.nodeId!==void 0?c.nodeId:N;if(!p)return;let t=`reply:${o.kind}:${o.id}`;if(d.has(t))return;d.add(t),Bn(o.kind,o.id,!0);let n={kind:o.kind,id:o.id,...r};try{let a=await v("POST",`/nodes/${encodeURIComponent(p)}/reply`,n);if(a.status>=200&&a.status<300){if(N===p){if(Do=Do.filter((T)=>!(T.kind===o.kind&&T.id===o.id)),Sb(),q?.nodes.find((T)=>T.id===p))No()}if(!to.hidden)Xr=Xr.filter((i)=>!(i.nodeId===p&&i.kind===o.kind&&i.id===o.id)),vt(),rr(null);_p.delete(Ob(p,o.id)),fo()}else{let i=`提交失败：${oo(a.json??{},a.status)}`;if(!to.hidden)rr(i);else w(i,"error")}}catch(a){let i=`提交失败：${e(a)}`;if(!to.hidden)rr(i);else w(i,"error")}finally{d.delete(t),Bn(o.kind,o.id,!1),Y()}}function Rb(o){return o.status==="running"||o.status==="waiting"||(o.pendingCount??0)>0}function Bt(){if(Tr=null,kr=null,np="",Jc=null,io)io.hidden=!0,io.scrollTop=0;if(Wo)Wo.replaceChildren();if(Ho)Ho.textContent="",Ho.classList.remove("bp-placeholder-text");if(Rr)Rr.textContent="";if(Vo)Vo.hidden=!0}function Ub(){if(Tr=null,kr=null,np="",io)io.hidden=!0;if(Wo)Wo.replaceChildren();if(Ho)Ho.textContent="",Ho.classList.remove("bp-placeholder-text");if(Rr)Rr.textContent="";if(Vo)Vo.hidden=!0}async function ci(){if(!vc||Mt)return;let o=N;if(!o)return;let r=q?.nodes.find((c)=>c.id===o);if(!r||!Rb(r)){if(Tr||kr)Ub();return}Mt=!0;try{let c;try{c=await v("GET",`/nodes/${encodeURIComponent(o)}/live`)}catch{return}if(N!==o)return;if(c.status>=200&&c.status<300&&c.json&&typeof c.json==="object"){if(Tr=c.json,kr=o,pi(),Tr.status==="idle"&&r.status!=="idle")fo()}}finally{Mt=!1}}function pi(){let o=Tr,r=kr;if(!o||!r||N!==r)return;let c=o.current??{text:"",reasoning:"",tools:[]},p=Array.isArray(c.tools)?c.tools:[],t=typeof c.text==="string"?c.text:"",n=typeof c.reasoning==="string"?c.reasoning:"",a=typeof o.status==="string"?o.status:"";io.hidden=!1,zt.textContent=a==="waiting"?"实时输出（等待批准/答复）":"实时输出";let i=JSON.stringify([r,a,t,n,p.map((E)=>[E.name,E.state,E.detail??""])]);if(i===np)return;let T=io.scrollHeight-io.scrollTop-io.clientHeight<48;np=i,Wo.hidden=p.length===0,Wo.replaceChildren();for(let E of p){let S=O("bp-liveout-tool");S.dataset.state=E.state;let R=E.name||"tool";S.textContent=`[tool] ${R} ${E.state}${E.detail?" · "+E.detail:""}`,S.title=S.textContent,Wo.append(S)}Vo.hidden=n==="",Rr.textContent=n;let f=!t&&p.length===0&&!n;if(Ho.textContent=f?"等待模型输出…":t,Ho.classList.toggle("bp-placeholder-text",f),T)io.scrollTop=io.scrollHeight}async function Rp(o){let r;try{r=await v("GET",`/nodes/${encodeURIComponent(o)}/messages`)}catch(c){Tc(`服务不可用：${e(c)}`);return}if(N!==o)return;if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.messages))ti(o,r.json.messages);else if(r.status!==404)w(`读取消息失败：${oo(r.json??{},r.status)}`,"error")}function ti(o,r){let c=JSON.stringify(r),p=rp===o;if(p&&c===op)return;let t=!p||xo.scrollHeight-xo.scrollTop-xo.clientHeight<48;if(op=c,rp=o,xo.replaceChildren(),r.length===0){xo.append(O("bp-msg-empty","还没有消息。点击「运行」让节点开始工作，或在下方发送消息。"));return}for(let n of r)xo.append(_i(n));if(t)xo.scrollTop=xo.scrollHeight}function _i(o){let r=o.role==="user"||o.role==="assistant"?o.role:"other",c=O(`bp-msg bp-msg-${r}`),p=O("bp-bubble"),t=typeof o.text==="string"?o.text:"",n=Array.isArray(o.tools)?o.tools:[];if(t)p.append(O("bp-msg-text",t));for(let a of n)p.append(O("bp-tool",`[tool] ${a}`));if(!t&&n.length===0)p.append(O("bp-tool","…"));return c.append(p),c}async function oc(o,r){let c=`${r}:${o}`;if(d.has(c))return;d.add(c),Y();let p=q?.nodes.find((i)=>i.id===o),t=r==="run"&&p?.status==="error",n=r==="stop"?"stop":t?"retry":"start",a=r==="stop"?"停止":t?"重试":"启动";try{let i=await v("POST",`/nodes/${encodeURIComponent(o)}/${n}`);if(!(i.status>=200&&i.status<300))w(`${a}失败：${oo(i.json??{},i.status)}`,"error")}catch(i){w(`${a}失败：${e(i)}`,"error")}finally{d.delete(c),Y(),fo()}}async function qn(o){if(d.has("start-all")||d.has("stop-all"))return;d.add(o),Y();let r=o==="start-all"?"全部启动":"全部停止";try{let c=await v("POST",`/${o}`);if(c.status>=200&&c.status<300){let t=((c.json??{}).results??[]).filter((n)=>!n.ok);if(t.length>0){let n=t[0],a=`${n.title??n.id}：${n.error??"失败"}${n.detail?" — "+n.detail:""}`;w(`${r}：${t.length} 个节点失败（${a}）`,"warn",8000)}}else w(`${r}失败：${oo(c.json??{},c.status)}`,"error")}catch(c){w(`${r}失败：${e(c)}`,"error")}finally{d.delete(o),Y(),fo()}}async function vn(){let o=N;if(!o)return;let r=Ro.value.trim();if(!r){Ro.focus();return}if(d.has("say"))return;d.add("say"),Y();try{let c=await v("POST",`/nodes/${encodeURIComponent(o)}/say`,{text:r});if(c.status>=200&&c.status<300){if(N===o)Ro.value="";await Rp(o),fo()}else w(`发送失败：${oo(c.json??{},c.status)}`,"error")}catch(c){w(`发送失败：${e(c)}`,"error")}finally{d.delete("say"),Y()}}function Ur(){if(Co===null)return;Co=null,window.clearTimeout(Xt),Ar.textContent="删除节点",br.hidden=!0,sr.checked=!1}function hb(o){return Co!==null&&Co.nodeId===o&&Date.now()<Co.expireAt}function gb(){window.clearTimeout(Xt),Xt=window.setTimeout(()=>{let o=Co;if(!o||Date.now()<o.expireAt)return;Ur()},Ft+50)}function ni(){if(!Co)return;Co.expireAt=Date.now()+Ft,gb()}function bi(){let o=N;if(!o)return;if(hb(o)){let r=sr.checked;Ur(),ai(o,r);return}Co={nodeId:o,expireAt:Date.now()+Ft},gb(),sr.checked=!1,br.hidden=!1,Ar.textContent="再点一次确认删除"}async function ai(o,r){let c=`del:${o}`;if(d.has(c))return;d.add(c),Y();try{let p=await v("DELETE",`/nodes/${encodeURIComponent(o)}`,{deleteSession:r});if(p.status>=200&&p.status<300){let t=p.json??{};if(typeof t.sessionDeleteError==="string"&&t.sessionDeleteError)w(`节点已移入回收站，但删除 OpenCode 会话失败：${t.sessionDeleteError}`,"warn",8000);if(N===o)kp();if(fo(),!mo.hidden)Sc()}else w(`删除失败：${oo(p.json??{},p.status)}`,"error")}catch(p){w(`删除失败：${e(p)}`,"error")}finally{d.delete(c),Y()}}function qt(){if(ho=null,Xo=null,Zo)Zo.hidden=!0,Zo.textContent=""}function ac(){if(!Zo)return;Zo.hidden=!Xo,Zo.textContent=Xo??""}function ii(){let o=N;if(!o)return;let r=q?.nodes.find((c)=>c.id===o);if(!r)return;Ur(),ho=o,Xo=null,ko.value=r.title,vo.value=r.prompt,No(),Y(),ko.focus()}function Gt(){if(ho===null)return;ho=null,Xo=null,No(),Y()}async function Nt(){let o=ho;if(!o)return;let r=`edit:${o}`;if(d.has(r))return;let c=ko.value.trim();if(!c){Xo="节点名称不能为空",ac(),Y(),ko.focus();return}d.add(r),Xo=null,ac(),Y();try{let p=await v("PATCH",`/nodes/${encodeURIComponent(o)}`,{title:c,prompt:vo.value.trim()}),t=p.json?.node;if(p.status>=200&&p.status<300&&t&&t.id===o){if(ho===o)ho=null,Xo=null;if(q){let n=q.nodes.map((a)=>a.id===o?{...a,title:t.title,prompt:t.prompt}:a);Wr({...q,nodes:n})}fo()}else if(ho===o)Xo=`保存失败：${oo(p.json??{},p.status)}`,ac()}catch(p){if(ho===o)Xo=`保存失败：${e(p)}`,ac()}finally{d.delete(r),Y()}}function Cb(){if(!Er)return;Er.textContent=`回收站 (${Jt})`,Er.title="打开回收站"}function fi(o){if(typeof o!=="number"||!Number.isFinite(o))return"";let r=new Date(o),c=(p)=>String(p).padStart(2,"0");return`${r.getFullYear()}-${c(r.getMonth()+1)}-${c(r.getDate())} ${c(r.getHours())}:${c(r.getMinutes())}:${c(r.getSeconds())}`}function Ti(){mo.hidden=!1,cr(),Sc()}function Pt(){mo.hidden=!0}async function Sc(){let o;try{o=await v("GET","/trash")}catch(r){w(`读取回收站失败：${e(r)}`,"error");return}if(!(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.items))){w(`读取回收站失败：${oo(o.json??{},o.status)}`,"error");return}Lr=o.json.items,Jt=Lr.length,Cb(),cr()}function cr(){if(!$r)return;if($r.replaceChildren(),Lr.length===0)$r.append(O("bp-trash-empty","回收站是空的"));else for(let o of Lr)$r.append(Ei(o));xp.disabled=Oo||Lr.length===0,yr.disabled=Oo}function Ei(o){let r=O("bp-trash-item");r.dataset.trashId=o.id;let c=O("bp-trash-item-head"),p=j("bp-trash-item-title",o.title);p.title=o.title,c.append(p);let t=O("bp-trash-item-meta"),n=j("",`删除时间：${fi(o.deletedAt)}`);n.title=String(o.deletedAt);let a=j("",o.sessionId?"已绑定 OpenCode 会话":"未绑定会话");if(o.sessionId)a.title=o.sessionId;t.append(n,a);let i=O("bp-trash-item-actions"),T=X("恢复","bp-btn bp-btn-primary bp-sm");T.disabled=Oo,T.addEventListener("click",()=>void si(o.id));let f=X("彻底删除","bp-btn bp-btn-danger bp-sm");return f.disabled=Oo,f.addEventListener("click",()=>void Si(o.id)),i.append(T,f),r.append(c,t,i),r}async function si(o){if(Oo)return;Oo=!0,cr();try{let r=await v("POST",`/trash/${encodeURIComponent(o)}/restore`);if(r.status>=200&&r.status<300)await Sc(),fo();else w(`恢复失败：${oo(r.json??{},r.status)}`,"error")}catch(r){w(`恢复失败：${e(r)}`,"error")}finally{Oo=!1,cr()}}async function Si(o){if(Oo)return;let r=yr.checked;Oo=!0,cr();try{let c=await v("DELETE",`/trash/${encodeURIComponent(o)}`,{deleteSession:r});if(c.status>=200&&c.status<300){let p=c.json??{};if(typeof p.sessionDeleteError==="string"&&p.sessionDeleteError)w(`节点已彻底删除，但删除 OpenCode 会话失败：${p.sessionDeleteError}`,"warn",8000);await Sc(),fo()}else w(`彻底删除失败：${oo(c.json??{},c.status)}`,"error")}catch(c){w(`彻底删除失败：${e(c)}`,"error")}finally{Oo=!1,cr()}}async function Oi(){if(Oo||Lr.length===0)return;let o=yr.checked;Oo=!0,cr();try{let r=await v("POST","/trash/empty",{deleteSession:o});if(r.status>=200&&r.status<300){let c=r.json??{},p=Array.isArray(c.sessionDeleteErrors)?c.sessionDeleteErrors.length:0;if(p>0)w(`回收站已清空：移除 ${c.removed??0} 个节点，删除 ${c.sessionsDeleted??0} 个会话，${p} 个会话删除失败`,"warn",8000);await Sc(),fo()}else w(`清空回收站失败：${oo(r.json??{},r.status)}`,"error")}catch(r){w(`清空回收站失败：${e(r)}`,"error")}finally{Oo=!1,cr()}}function xi(){if(!xr)return;xr.textContent=`收件箱 (${rb})`,xr.title="打开收件箱（所有节点的待处理项）"}function rr(o){if(!mr)return;mr.textContent=o??"",mr.hidden=!o}function ki(){rr(null),to.hidden=!1,vt(),Mb()}function ut(){to.hidden=!0,rr(null)}async function Mb(){if(ht)return;ht=!0;try{let o;try{o=await v("GET","/inbox")}catch(r){let c=`读取收件箱失败：${e(r)}`;if(!to.hidden)rr(c);else w(c,"error");return}if(!(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.items))){let r=`读取收件箱失败：${oo(o.json??{},o.status)}`;if(!to.hidden)rr(r);else w(r,"error");return}Xr=o.json.items,vt()}finally{ht=!1}}function vt(){if(!ar)return;let o=JSON.stringify(Xr);if(o===Yn)return;if(Yn=o,ar.replaceChildren(),Xr.length===0){ar.append(O("bp-inbox-empty","收件箱是空的"));return}for(let r of Xr)ar.append(Ai(r))}function Ai(o){let r=O("bp-inbox-item");r.dataset.inboxNodeId=o.nodeId;let c=O("bp-inbox-item-head"),p=j("bp-inbox-item-title",o.nodeTitle||o.nodeId);return p.title=o.nodeTitle||o.nodeId,c.append(p),r.append(c),r.append(o.kind==="permission"?xb(o,o.nodeId):Ab(o,o.nodeId)),r}function en(){if(db(),Ao.value="",eo.value="",Bc.textContent="新建节点",Ri(),or.value="",za(),Fa(),Go.hidden=!1,window.setTimeout(()=>Ao.focus(),0),!Dt||ir!==null)nb(!0);if(!Vt||fr!==null)Eb(!0)}function qc(){Go.hidden=!0}function db(){Or.hidden=!0,Or.textContent=""}function wt(o){Or.hidden=!1,Or.textContent=o}function Ri(){let o=[...q?.nodes??[]].sort((p,t)=>p.createdAt-t.createdAt);or.replaceChildren();let r=document.createElement("option");r.value="",r.textContent="无（独立节点）",or.append(r);let{placed:c}=cb(o);for(let p of o){let t=document.createElement("option");t.value=p.id;let n=c.get(p.id)?.depth??0;t.textContent=`${"  ".repeat(n)}${n>0?"↳ ":""}${p.title}`,or.append(t)}}async function $t(){if(d.has("create"))return;let o=Ao.value.trim();if(!o){wt("请填写节点名称"),Ao.focus();return}db(),d.add("create"),sc.disabled=!0;try{let r={title:o,prompt:eo.value.trim(),parentId:or.value||null};if(ec)r.directory=ec;r.agent=Ja();let c=Ka();if(c)r.model=c;let p=await v("POST","/nodes",r),t=p.json&&p.json.node&&typeof p.json.node.id==="string"?p.json.node.id:null;if(p.status>=200&&p.status<300&&t){qc();let n=p.json.node,a=q?.nodes??[],i=a.some((T)=>T.id===t)?a:[...a,{...n,status:n.status??"idle"}];Wr({nodes:i,liveCount:q?.liveCount??0}),jt(t),fo()}else wt(`创建失败：${oo(p.json??{},p.status)}`)}catch(r){wt(`创建失败：${e(r)}`)}finally{d.delete("create"),sc.disabled=!1}}Da();})();
