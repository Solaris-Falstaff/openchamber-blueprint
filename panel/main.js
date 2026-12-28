(()=>{var h="openchamber.sdk",g=1;var Lp=`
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
`;function g_(o){let r=o.documentElement;if(r.hasAttribute("data-oc-scrollbar-activity"))return;r.setAttribute("data-oc-scrollbar-activity","");let c=new WeakMap;o.addEventListener("scroll",(p)=>{let t=p.target===o?r:p.target;if(!(t instanceof Element))return;if(!t.hasAttribute("data-oc-scrolling"))t.setAttribute("data-oc-scrolling","");let n=c.get(t);if(n!==void 0)clearTimeout(n);c.set(t,setTimeout(()=>{c.delete(t),t.removeAttribute("data-oc-scrolling")},1000))},{capture:!0,passive:!0})}var Db=`(${g_.toString()})(document);`;var Xp=128,yp=65536;var Nc=128;var uc=65536;var rr=1024;var Zr=1024;class O extends Error{code;constructor(o,r){super(r);this.name="HostRequestError",this.code=o}}var K=(o,r=1024)=>{if(!o.trim()||o.length>r)throw new O("HOST_REJECTED",`Identity must contain 1 to ${r} characters.`)};var C_=8000,M_=192000,I_=120000;var Wb=(o)=>{let r=[],c=0,p=0;return{push:(t)=>{r.push(t),p+=t.length;while(p-c>o&&r.length>1){let n=r.shift();p-=n?.length??0,c=0}},pull:(t)=>{let n=0;while(n<t.length&&r.length>0){let i=r[0],a=Math.min(t.length-n,i.length-c);if(t.set(i.subarray(c,c+a),n),n+=a,c+=a,c>=i.length)r.shift(),p-=i.length,c=0}t.fill(0,n)},clear:()=>{r.length=0,c=0,p=0}}},d_=({isEnabled:o,envelope:r,nextId:c,send:p,postClose:t})=>{let n=null;return{open:async()=>{if(n)throw new O("HOST_REJECTED","The microphone is already open in this frame.");if(!o())throw new O("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let E=globalThis.AudioContext;if(!(E instanceof Function))throw new O("UNSUPPORTED","This frame has no Web Audio.");let T=new E;if(T.sampleRate<C_||T.sampleRate>M_)throw T.close().catch(()=>{return}),new O("UNSUPPORTED",`Audio at ${T.sampleRate} Hz is not supported.`);let S=T.state==="suspended"?T.resume().catch(()=>{return}):void 0,k=Wb(Math.round(T.sampleRate/4)),C=T.createScriptProcessor(1024,1,1);C.onaudioprocess=(F)=>k.pull(F.outputBuffer.getChannelData(0));let u=T.createMediaStreamDestination();C.connect(u);let L=new Set,W={queue:k,endedListeners:L,release:()=>{C.onaudioprocess=null,C.disconnect(),k.clear();for(let F of u.stream.getTracks())F.stop();T.close().catch(()=>{return})}};n=W;try{let F=await p({...r,type:"microphone-open",id:c(),payload:{sampleRate:T.sampleRate}},I_);if(!F||!("opened"in F)||F.opened!==!0)throw new O("HOST_REJECTED","Host did not open the microphone.");if(await S,n!==W)throw new O("DISCONNECTED","The microphone closed while it was opening.")}catch(F){if(n===W)n=null;throw W.release(),t(),F}return{stream:u.stream,close:()=>{if(n!==W)return;n=null,W.release(),t()},onEnded:(F)=>{return L.add(F),()=>{L.delete(F)}}}},handleMessage:(E)=>{if(E.type==="microphone-audio"){n?.queue.push(E.payload.samples);return}let T=n;if(!T)return;n=null,T.release();for(let S of T.endedListeners)try{S(E.payload.reason)}catch(k){console.error(k)}},release:()=>{if(!n)return;t(),n.release(),n=null}}};var P_=/^[a-z][a-z0-9-]{0,39}$/;var G_=(o)=>Object(o)===o&&!Array.isArray(o),Vp=(o,r)=>Object.keys(o).every((c)=>r.includes(c)),N_=(o)=>String(o)===o&&o.length>=1&&o.length<=60,u_=(o)=>String(o)===o&&o.length>=1&&o.length<=80,$_=(o)=>{if(!Array.isArray(o)||o.length>4)return!1;let r=new Set;for(let c of o){if(!G_(c)||!P_.test(c.id)||!N_(c.label))return!1;if(c.disabled!==void 0&&c.disabled!==!0&&c.disabled!==!1)return!1;if(r.has(c.id))return!1;if(r.add(c.id),c.kind==="button"){if(!Vp(c,["kind","id","label","disabled"]))return!1;continue}if(c.kind!=="select"||!Vp(c,["kind","id","label","value","options","disabled"]))return!1;if(!u_(c.value)||!Array.isArray(c.options)||c.options.length<1||c.options.length>16)return!1;let p=new Set;for(let t of c.options){if(!G_(t)||!Vp(t,["value","label"])||!u_(t.value)||!N_(t.label)||p.has(t.value))return!1;p.add(t.value)}if(!p.has(c.value))return!1}return!0};var Pc=60,w_=(o)=>{if(o===null||o===void 0)return{ok:!0,summary:null};if(typeof o!=="string")return{ok:!1,message:`Status summary must be a string of 1 to ${Pc} characters, or null.`};let r=o.trim();if(r.length===0)return{ok:!0,summary:null};if(r.length>Pc)return{ok:!1,message:`Status summary must be at most ${Pc} characters.`};return{ok:!0,summary:r}},L_=(o,r,c,p)=>({setStatusSummary:(t)=>{let n=p();if(n===void 0)return c("UNSUPPORTED","This host does not support status summaries.");let i=w_(t);if(!i.ok)return c("HOST_REJECTED",i.message);return o({channel:h,v:g,type:"status-summary",id:r(),payload:{summary:i.summary,scope:n}})}});var X_=["{id}","{segment}","{segments+}"];var hf=new Set(X_);var y_=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var Gf=new Set(y_);var $c=20000000,wc=256;var Dp=(o)=>("bytes"in o)?o.bytes.byteLength:o.content.length,V_=(o,r)=>{if(o.path!==r.path||o.readOnly!==r.readOnly)return!1;if(o.encoding==="text"||r.encoding==="text")return o.encoding==="text"&&r.encoding==="text"&&o.content===r.content;if(o.bytes.byteLength!==r.bytes.byteLength)return!1;for(let c=0;c<o.bytes.byteLength;c+=1)if(o.bytes[c]!==r.bytes[c])return!1;return!0};var W_=128,H_=256,m_=86400000,D_=(o,r)=>String(o)===o&&o.length>0&&o.length<=r,Wp=(o)=>o!==null&&o!==void 0&&Object(o)===o&&D_(o.providerID,W_)&&D_(o.modelID,H_),Bb=(o)=>Boolean(o&&"model"in o&&(o.model===null||Wp(o.model))),K_=(o,r,c,p)=>({pickModel:async(t={})=>{if(!p())return c("UNSUPPORTED","This OpenChamber cannot show its model picker to extensions.");let n=t.current;if(n!==void 0&&!Wp(n))return c("HOST_REJECTED","current needs a providerID and a modelID.");let i=await o({channel:h,v:g,type:"pick-model",id:r(),payload:n?{current:{providerID:n.providerID,modelID:n.modelID}}:{}},m_);if(!Bb(i))return c("HOST_REJECTED","Host did not return a model choice.");return i.model}});var Hp=120,mp=500,Kp=128,z_=(o)=>Boolean(o&&"delivered"in o&&(o.delivered===!0||o.delivered===!1&&("reason"in o)&&o.reason==="extension-disabled")),l_=(o,r,c,p)=>({notify:async(t)=>{if(!p())return c("UNSUPPORTED","This host does not support extension notifications.");let n=t.title.trim();if(!n||n.length>Hp)return c("HOST_REJECTED",`Notification title must contain 1 to ${Hp} characters.`);let i={title:n};if(t.body!==void 0){let f=t.body.trim();if(!f||f.length>mp)return c("HOST_REJECTED",`Notification body must contain 1 to ${mp} characters.`);i.body=f}if(t.tag!==void 0){let f=t.tag.trim();if(!f||f.length>Kp)return c("HOST_REJECTED",`Notification tag must contain 1 to ${Kp} characters.`);i.tag=f}if(t.showWhenFocused!==void 0)i.showWhenFocused=t.showWhenFocused;let a=await o({channel:h,v:g,type:"notify",id:r(),payload:i});if(!z_(a))return c("HOST_REJECTED","Host did not return a notification result.");return a}});var j_=/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;var qb=new Set(["prototype","constructor"]),Lc=(o)=>o!==null&&o!==void 0&&Object(o)!==o&&String(o)===o,zp=(o)=>o===!0||o===!1,vb=(o)=>Lc(o)||Number.isFinite(o)||zp(o);var Gr=(o)=>Lc(o)&&j_.test(o)&&!qb.has(o);var F_=(o)=>{if(o===null||o===void 0||Array.isArray(o)||Object(o)!==o)return!1;let r=Object.getPrototypeOf(o);return r===null||r===Object.prototype},Nr=(o)=>{if(!F_(o))return!1;let r=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,c])=>c.enumerable);if(r.length>32)return!1;if(!r.every(([c,p])=>("value"in p)&&Gr(c)&&vb(p.value)))return!1;return new TextEncoder().encode(JSON.stringify(o)).byteLength<=65536},lp=(o)=>{if(!F_(o))return!1;let r=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,c])=>c.enumerable);for(let[c,p]of r){if(!("value"in p))return!1;if(c==="options"){if(p.value!==void 0&&!Nr(p.value))return!1}else if(c==="unset"){if(p.value!==void 0){if(!Array.isArray(p.value)||p.value.length>32)return!1;if(!p.value.every((t)=>Lc(t)&&Gr(t)))return!1}}else if(c==="replace"){if(p.value!==void 0&&!zp(p.value))return!1}else return!1}return!0},eb=(o)=>Array.isArray(o)&&o.length<=32&&o.every((r)=>Lc(r)&&Gr(r)),Xc=(o)=>Boolean(o&&"kind"in o&&o.kind==="opencode-plugin-options"&&Nr(o.options)&&eb(o.secretsSet)&&(o.applied===void 0||zp(o.applied)));var J_={channel:h,v:g},Y_=(o)=>o.applied===void 0?{options:o.options,secretsSet:o.secretsSet}:{options:o.options,secretsSet:o.secretsSet,applied:o.applied},oi=(o)=>{if(Array.isArray(o))return!1;let r=Object.getPrototypeOf(o);return r===null||r===Object.prototype},ri=(o)=>Object(o)!==o&&String(o)===o,Z_=({send:o,nextId:r,refuse:c,hostSupportsOptions:p,emit:t})=>{let n=new Set,i=null;return{calls:{getOpenCodePluginOptions:async()=>{if(!p())return c("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");let f=await o({...J_,type:"opencode-plugin-options-get",id:r()});if(!Xc(f))return c("HOST_REJECTED","Host did not return OpenCode plugin options.");return Y_(f)},setOpenCodePluginOptions:async(f,E)=>{if(!p())return c("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");if(!Nr(f))return c("HOST_REJECTED","Plugin options must be a bounded JSON object with safe keys.");let T={options:f};if(E!==void 0){if(E===null||Object(E)!==E||!oi(E))return c("HOST_REJECTED","Plugin options update settings must be a plain object.");let k=Object.entries(Object.getOwnPropertyDescriptors(E)).filter(([,C])=>C.enumerable);for(let[C,u]of k)if(!("value"in u)||C!=="unset"&&C!=="replace")return c("HOST_REJECTED","Plugin options update only supports unset and replace.");if(E.unset!==void 0)T.unset=E.unset;if(E.replace!==void 0)T.replace=E.replace}if(!lp(T))return c("HOST_REJECTED","Plugin options update is invalid.");let S=await o({...J_,type:"opencode-plugin-options-set",id:r(),payload:T});if(!Xc(S))return c("HOST_REJECTED","Host did not return updated OpenCode plugin options.");return Y_(S)},onOpenCodePluginOptions:(f)=>{if(n.add(f),i)f(i);return()=>{n.delete(f)}}},push:({payload:f})=>{if(!Nr(f.options)||!Array.isArray(f.secretsSet)||!f.secretsSet.every((T)=>ri(T)&&Gr(T)))return;let E=f.applied===void 0?{options:f.options,secretsSet:f.secretsSet}:{options:f.options,secretsSet:f.secretsSet,applied:f.applied};i=E,t(n,E)},dispose:()=>{n.clear(),i=null}}};var Q_=(o,r)=>{let c=(t)=>{o.add(t);let n=r();if(n)t(n);return()=>{o.delete(t)}};return{onReady:c,onLocale:(t)=>{let n=null;return c((i)=>{if(i.locale===n)return;n=i.locale,t(i.locale)})}}};var B_=/^[A-Za-z0-9_-]{1,80}$/;var q_=["left","right","top","bottom"];var v_=(o,r=0,c={remaining:16000})=>{if(--c.remaining<0||r>=32)return!1;if(o===null)return!0;let p=Array.isArray(o)?o:Object(o)===o?Object.values(o):[];for(let t of p)if(!v_(t,r+1,c))return!1;return!0},jp=(o)=>{if(o===null||o===!0||o===!1)return!0;if(Array.isArray(o))return Object.keys(o).every((r)=>/^(0|[1-9]\d*)$/.test(r)&&Number(r)<o.length)&&o.every(jp);if(Object(o)===o){let r=Object.getPrototypeOf(o);return(r===null||r===Object.prototype)&&Object.values(o).every(jp)}return String(o)===o||Number.isFinite(o)},Fp=(o)=>{try{if(String(o.id)!==o.id||!B_.test(o.id)||!Number.isFinite(o.anchor.x)||Math.abs(o.anchor.x)>1e5||!Number.isFinite(o.anchor.y)||Math.abs(o.anchor.y)>1e5||!Number.isFinite(o.anchor.width)||!Number.isFinite(o.anchor.height)||o.anchor.width<=0||o.anchor.height<=0||o.anchor.width>1e5||o.anchor.height>1e5||!Number.isInteger(o.width)||o.width<160||o.width>640||!Number.isInteger(o.height)||o.height<48||o.height>480||o.side!==void 0&&!q_.includes(o.side)||o.focus!==void 0&&o.focus!==!0&&o.focus!==!1||!v_(o.data)||!jp(o.data))return!1;return JSON.stringify(o.data).length<=16000}catch{return!1}},Jp=(o)=>o?.surface==="block"&&o.block?.placement==="popover"?o.block.name:null,e_=(o,r)=>(c)=>{if(!("key"in c)||c.key!=="Escape")return;let p=o(),t=p?.surface==="popover"?p.popover?.id:Jp(p);if(!t)return;c.preventDefault(),r(t)};var on=/^[0-9a-f]{7,64}$/i,rn=(o)=>on.test(o),Yp=255,cn=(o,r,c)=>({openSurface:(p,t)=>o({channel:h,v:g,type:"open-surface",id:r(),payload:t===void 0?{surfaceId:p}:{surfaceId:p,options:t}}),openCommit:(p)=>rn(p)?o({channel:h,v:g,type:"open-commit",id:r(),payload:{sha:p}}):c("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:p})=>{let t=p.trim();if(!t||t.length>Yp)return c(`Base must contain 1 to ${Yp} characters.`);return o({channel:h,v:g,type:"open-walkthrough",id:r(),payload:{base:t}})}});var ci=(o)=>o<=31||o>=127&&o<=159||o===1564||o===8206||o===8207||o>=8234&&o<=8238||o>=8294&&o<=8297,pn=(o)=>{if(o===void 0||String(o)!==o)return;let r="";for(let p=0;p<o.length;p+=1){let t=o.charCodeAt(p);r+=ci(t)?" ":o[p]}let c=r.replace(/\s+/g," ").trim().slice(0,200).trim();return c.length>0?c:void 0},tn=(o)=>{if(!o.dirty)return{dirty:!1};let r=pn(o.reason);return r?{dirty:!0,reason:r}:{dirty:!0}},_n=(o)=>{let r=null,c=null,p=(t)=>{if(!o.canPost()||!o.isSupported())return;if(c&&c.dirty===t.dirty&&c.reason===t.reason)return;c={dirty:t.dirty,reason:t.reason},o.post({...o.envelope,type:"page-dirty",payload:t})};return{report:(t)=>{if(!o.canPost()||!t||t.dirty!==!0&&t.dirty!==!1)return;let n=tn(t);if(!o.hasReady()){r=n;return}p(n)},onReady:(t)=>{if(!t){r=null,c=null;return}if(r!==null){let n=r;r=null,p(n)}},dispose:()=>{r=null,c=null}}};var Qp=2000;var bn=["file","directory","other","missing"],Bp=(o)=>Boolean(o&&"sessionId"in o),qp=(o)=>Boolean(o&&"sent"in o&&!("sessionId"in o));var yc=500,Vc=32000,an=16000,fn=128,En=200,Dc=2000,Tn=16000,sn=80,Sn=200,xn=16000;var On=2000;var vp=20000,Wc=1024,Hc=2000000;var mc=64000,Kc=8000,ep=4000;var ot=960000;var kn=999,An=1e4,Qr=500,zc=1024,rt=512,lc=2048,Br=32,ct=120000,Un=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","TOO_MANY_NOTIFICATIONS","UNSUPPORTED"],Rn=["stopped","starting","ready","failed"],pi=new Set(Un),hn=(o)=>pi.has(o),gn=(o)=>o&&hn(o)?o:"HOST_REJECTED",ur=(o)=>{if(o===void 0)return!1;if(o===null||o===!0||o===!1)return!0;if(String(o)===o)return!0;if(Number(o)===o)return Number.isFinite(o);if(Array.isArray(o))return o.every(ur);if(Object(o)===o)return Object.values(o).every(ur);return!1},Cn=(o)=>ur(o)&&JSON.stringify(o).length<=xn,nn=(o)=>o?.trim().slice(0,Sn)??"",ar=(o)=>{let r=o.id.trim().slice(0,fn),c=o.title.trim().slice(0,En),p=o.url.trim().slice(0,Dc),t=o.text?.trim().slice(0,Tn),n=o.author?.trim().slice(0,sn),i=o.kind==="pull"?"pull":"issue",a={providerId:o.providerId.trim(),id:r,title:c||r,url:p,kind:i};if(t)a.text=t;if(n)a.author=n;if(i==="pull"){let f=nn(o.branches?.head),E=nn(o.branches?.base);if(f&&E)a.branches={head:f,base:E}}if(Cn(o.data))a.data=o.data;return a},pt=(o)=>{let r=ar(o);if(o.projectId)r.projectId=o.projectId;if(o.navigation)r.navigation=o.navigation;if(o.worktree)r.worktree=o.worktree;return r},tt=(o)=>{let r={text:o.text.trim().slice(0,an)};if(o.send)r.send=!0;return r},_t=(o)=>{if(o===null||!Number.isFinite(o))return null;return Math.min(kn,Math.max(0,Math.round(o)))},nt=(o)=>{if(!Number.isFinite(o))return 0;return Math.min(An,Math.max(0,Math.ceil(o)))};var Pr=(o)=>o.length>0&&o.length<=Wc&&!o.includes("\x00")&&!o.includes("\\");var qr=(o)=>{if(!o.startsWith("/")||o.includes("\x00")||o.includes("\\")||o.includes("://"))return!1;if(o.length>On)return!1;return!o.split("/").some((c)=>c==="."||c==="..")},ti=new Set(Rn),bt=(o)=>Boolean(o&&"status"in o&&ti.has(String(o.status))&&!("body"in o)),it=(o)=>Boolean(o&&"content"in o&&String(o.content)===o.content),at=(o)=>Boolean(o&&"written"in o&&o.written===!0),ft=(o)=>Boolean(o&&"entries"in o&&Array.isArray(o.entries)),_i=new Set(bn),Et=(o)=>Boolean(o&&"kind"in o&&"size"in o&&_i.has(String(o.kind))&&Number.isFinite(o.size)),Tt=(o)=>Boolean(o&&"text"in o&&String(o.text)===o.text&&!("status"in o)),ni=new Set(["workspace","shells","knowledge","workflow-runs","ready","directory","session","connection","settings","opencode-plugin-options","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),bi=(o)=>Object(o)===o?o:null,Zp=(o)=>String(o)===o&&o.length>0,ii=(o)=>{if(!Zp(o.id))return null;if(o.ok===!0){let r={channel:h,v:g,type:"result",id:o.id,ok:!0};if(Object(o.payload)===o.payload)r.payload=o.payload;return r}if(o.ok===!1&&Zp(o.error))return{channel:h,v:g,type:"result",id:o.id,ok:!1,error:o.error,code:gn(Zp(o.code)?o.code:void 0)};return null},st=(o)=>{let r=bi(o);if(!r||r.channel!==h||r.v!==g)return null;if(r.type==="result")return ii(r);if(!ni.has(String(r.type))||Object(r.payload)!==r.payload)return null;return r};var Mn=(o,r,c,p)=>{let t={channel:h,v:g},n=(a)=>a!==void 0&&(!a.trim()||a.length>1024),i=()=>c("UNSUPPORTED","This OpenChamber cannot target a session or remove a link.");return{sessionLink:(a)=>{if(n(a.sessionId))return c("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(a.sessionId!==void 0&&!p())return i();return o({...t,type:"session-link",id:r(),payload:{...ar(a),sessionId:a.sessionId}})},sessionUnlink:({url:a,sessionId:f})=>{if(n(f))return c("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(!p())return i();let E=a.trim().slice(0,Dc);if(!E)return c("BAD_PATH","A link URL is required.");return o({...t,type:"session-unlink",id:r(),payload:{url:E,sessionId:f}})}}};var St=67108864,In=300000,jc=(o)=>Boolean(o&&"status"in o&&"body"in o&&Number.isInteger(o.status)),dn=(o)=>Boolean(o&&"status"in o&&"bytes"in o&&Number.isInteger(o.status)&&o.bytes instanceof Uint8Array),Gn=(o,r,c,p,t)=>{async function n(i){if(!qr(i.path))return p();let a=i.responseType==="bytes",f=i.bytes!==void 0||a;if(f&&!t())return c("UNSUPPORTED","This OpenChamber cannot move bytes between a panel and its service.");if(i.bytes!==void 0){if(!(i.bytes instanceof Uint8Array)||i.body!==void 0||i.method==="GET")return c("HOST_REJECTED","Send bytes as a Uint8Array, without a body, on a method other than GET.");if(i.bytes.byteLength>St)return c("FILE_TOO_LARGE",`Bytes are over ${St}.`)}let E={channel:h,v:g,type:"service-request",id:r(),payload:i},T=await(f?o(E,In):o(E));if(a){if(dn(T))return T}else if(jc(T))return T;return c("HOST_REJECTED","Host service request result was empty.")}return n};var Nn=(o)=>{if(!o||Object(o)!==o)return!1;let r=o;if(r.kind==="image"){let c=String(r.mime),p=String(r.dataUrl),t=r.background===null?null:String(r.background);return c===r.mime&&c.length>0&&p===r.dataUrl&&p.startsWith("data:")&&(t===null||t===r.background)}if(r.kind==="symbol"){let c=String(r.symbol),p=r.color===null?null:String(r.color);return c===r.symbol&&c.length>0&&(p===null||p===r.color)}return!1};var un=(o,r,c,p)=>{let t={channel:h,v:g},n=async(i)=>{if(i.kind!=="projects")c(i.projectId);let a=await o({...t,type:"workspace-read",id:r(),payload:i});if(!a||!("kind"in a)||!("state"in a)||a.kind!==i.kind)return p("Host did not return workspace data.");return a};return{listProjects:async()=>{let i=await n({kind:"projects"});if(i.kind!=="projects")return p("Expected projects.");return i},getProjectIcon:async(i)=>{c(i);let a=await o({...t,type:"project-icon",id:r(),payload:{projectId:i}});if(!Nn(a))return p("Host did not return a project icon.");return a},listWorktrees:async(i)=>{let a=await n({kind:"worktrees",projectId:i});if(a.kind!=="worktrees")return p("Expected worktrees.");return a},listSessions:async(i)=>{let a=await n({kind:"sessions",projectId:i});if(a.kind!=="sessions")return p("Expected sessions.");return a}}};var $r={channel:h,v:g},xt=(o)=>Number.isSafeInteger(o)&&o>=0,Pn=(o)=>Array.isArray(o.plans)&&Array.isArray(o.todos)&&xt(o.plansTotal)&&xt(o.todosTotal)&&(o.complete===!0||o.complete===!1)&&["ready","loading","error"].includes(o.state),$n=({send:o,post:r,nextId:c,isDisposed:p,emit:t})=>{let n=new Map;return{calls:{listKnowledge:async(a,f)=>{K(a,rr);let{plansOffset:E,todosOffset:T}=f??{};if([E,T].some((k)=>k!==void 0&&!xt(k)))throw new O("HOST_REJECTED","Knowledge offsets must be non-negative safe integers.");let S=await o({...$r,type:"knowledge-list",id:c(),payload:{projectId:a,plansOffset:E,todosOffset:T}});if(!S||!("kind"in S)||S.kind!=="knowledge"||S.projectId!==a||!Pn(S))throw new O("HOST_REJECTED","Host did not return project knowledge.");return S},onKnowledge:async(a,f)=>{K(a,rr);let E=c(),T=()=>{if(!n.delete(E)||p())return;r({...$r,type:"knowledge-unsubscribe",id:c(),payload:{subscriptionId:E}})};n.set(E,(S)=>{if(S?.kind==="knowledge"&&S.projectId===a&&Pn(S))f(S)});try{await o({...$r,type:"knowledge-subscribe",id:c(),payload:{subscriptionId:E,projectId:a}})}catch(S){throw T(),S}return T},readKnowledgePlan:async(a,f)=>{K(a,rr),K(f,rr);let E=await o({...$r,type:"knowledge-read-plan",id:c(),payload:{projectId:a,planId:f}});if(!E||!("id"in E)||E.id!==f||!("title"in E)||String(E.title)!==E.title||!("body"in E)||String(E.body)!==E.body)throw new O("HOST_REJECTED","Host did not return a project plan.");return{id:E.id,title:E.title,body:E.body}},openKnowledgePlan:async(a,f)=>{K(a,rr),K(f,rr),await o({...$r,type:"knowledge-open-plan",id:c(),payload:{projectId:a,planId:f}})}},push:({payload:a})=>{let f=n.get(a.subscriptionId);if(f)t([f],a.snapshot)},dispose:()=>{for(let a of n.keys())r({...$r,type:"knowledge-unsubscribe",id:c(),payload:{subscriptionId:a}});n.clear()}}};var Fc={channel:h,v:g},wn=(o,r)=>Boolean(o&&"kind"in o&&o.kind==="workflow-runs"&&o.sessionId===r&&Array.isArray(o.runs)&&Number.isSafeInteger(o.runsTotal)&&o.runsTotal>=0&&(o.complete===!0||o.complete===!1)&&["loading","ready","error","unavailable"].includes(o.state)),Ln=({send:o,post:r,nextId:c,isDisposed:p,emit:t})=>{let n=new Map,i=(f)=>r({...Fc,type:"workflow-runs-unsubscribe",id:c(),payload:{subscriptionId:f}});return{calls:{listWorkflowRuns:async(f,E)=>{K(f,Zr);let{runsOffset:T}=E??{};if(T!==void 0&&(!Number.isSafeInteger(T)||T<0))throw new O("HOST_REJECTED","Workflow run offset must be a non-negative safe integer.");let S=await o({...Fc,type:"workflow-runs-list",id:c(),payload:{sessionId:f,runsOffset:T}});if(!wn(S,f))throw new O("HOST_REJECTED","Host did not return workflow runs for that session.");return S},onWorkflowRuns:async(f,E)=>{K(f,Zr);let T=c(),S=()=>{if(n.delete(T)&&!p())i(T)};n.set(T,{sessionId:f,listener:E});try{await o({...Fc,type:"workflow-runs-subscribe",id:c(),payload:{subscriptionId:T,sessionId:f}})}catch(k){throw S(),k}return S},openWorkflowRun:async(f,E)=>{K(f,Zr),K(E,Zr),await o({...Fc,type:"workflow-run-open",id:c(),payload:{sessionId:f,runId:E}})}},push:({payload:f})=>{let E=n.get(f.subscriptionId);if(!E||!wn(f.snapshot,E.sessionId))return;if(f.terminal===!0)n.delete(f.subscriptionId);t([E.listener],f.snapshot)},dispose:()=>{for(let f of n.keys())i(f);n.clear()}}};var Xn=(o)=>{let r=$n(o),c=Ln(o);return{calls:{...r.calls,...c.calls},push:(p)=>{if(p.type==="knowledge")r.push(p);else c.push(p)},dispose:()=>{r.dispose(),c.dispose()}}};var fr=100,yn=20,Vn=128,Dn=1024;var ai=(o)=>o==="any"||o==="me"||o==="created",fi=(o)=>o==="all"||o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",kt=(o,r,c)=>{let p=o.trim();if(!p||p.length>r)throw new O("HOST_REJECTED",`${c} must contain 1 to ${r} characters.`);return p},Ot=(o,r,c)=>o===void 0?void 0:kt(o,r,c),Ei=(o)=>{let r={},c=Ot(o.query,rt,"Query");if(c!==void 0)r.query=c;let p=Ot(o.cursor,lc,"Cursor");if(p!==void 0)r.cursor=p;let t=Ot(o.state,Br,"State filter");if(t!==void 0)r.state=t;if(o.people!==void 0){if(!ai(o.people))throw new O("HOST_REJECTED",`Unknown people filter: ${String(o.people)}`);r.people=o.people}if(o.priority!==void 0){if(!fi(o.priority))throw new O("HOST_REJECTED",`Unknown priority filter: ${String(o.priority)}`);r.priority=o.priority}if(o.containerId===null)r.containerId=null;else if(o.containerId!==void 0)r.containerId=kt(o.containerId,zc,"Container id");return r},Ti=(o)=>o==="triage"||o==="backlog"||o==="todo"||o==="in-progress"||o==="done"||o==="canceled",si=(o)=>o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",Si=(o)=>o==="project"||o==="board"||o==="sprint",_o=(o,r)=>String(o)===o&&o.length>=1&&o.length<=r,vr=(o,r)=>String(o)===o&&o.length<=r,Fo=(o,r)=>o===null||o===void 0||vr(o,r),xi=(o)=>_o(o,2048)&&/^https?:\/\//i.test(o)&&URL.canParse(o),Wn=(o)=>Object(o)===o&&!Array.isArray(o)&&Fo(o.name,256)&&Fo(o.avatarUrl,2048),Oi=(o)=>Object(o)===o&&!Array.isArray(o)&&(o.id===null||_o(o.id,1024))&&vr(o.name,256)&&(o.category===null||Ti(o.category)),ki=(o)=>Object(o)===o&&!Array.isArray(o)&&_o(o.id,1024)&&_o(o.name,256)&&Fo(o.color,32),Ai=(o)=>Object(o)===o&&!Array.isArray(o)&&_o(o.id,1024)&&_o(o.label,Vn)&&vr(o.value,Dn),Ui=(o)=>Object(o)===o&&!Array.isArray(o)&&Number.isInteger(o.total)&&o.total>=0&&Number.isInteger(o.done)&&o.done>=0&&(o.more===!0||o.more===!1),Ri=(o)=>Object(o)===o&&!Array.isArray(o)&&_o(o.id,1024)&&Fo(o.key,64)&&_o(o.name,256),hi=(o)=>Object(o)===o&&!Array.isArray(o)&&_o(o.id,1024)&&Fo(o.key,64)&&_o(o.name,256)&&(o.kind===void 0||Si(o.kind))&&(o.parent===void 0||o.parent===null||Ri(o.parent)),Jc=(o)=>Object(o)===o&&!Array.isArray(o)&&_o(o.provider,256)&&_o(o.id,1024)&&_o(o.identifier,128)&&vr(o.title,4096)&&xi(o.url)&&(o.state===null||Oi(o.state))&&(o.priority===void 0||o.priority===null||si(o.priority))&&(o.labels===void 0||Array.isArray(o.labels)&&o.labels.length<=fr&&o.labels.every(ki))&&(o.fields===void 0||Array.isArray(o.fields)&&o.fields.length<=yn&&o.fields.every(Ai))&&(o.assignee===void 0||o.assignee===null||Wn(o.assignee))&&(o.container===void 0||o.container===null||hi(o.container))&&(o.progress===void 0||o.progress===null||Ui(o.progress))&&Fo(o.updatedAt,64)&&(o.parent===void 0||o.parent===null||Jc(o.parent)),gi=(o)=>Object(o)===o&&!Array.isArray(o)&&_o(o.id,1024)&&vr(o.body,65536)&&Fo(o.createdAt,64)&&(o.author===null||Wn(o.author)),Ci=(o)=>Jc(o)&&Fo(o.description,262144)&&(o.comments===void 0||Array.isArray(o.comments)&&o.comments.length<=fr&&o.comments.every(gi))&&(o.children===void 0||Array.isArray(o.children)&&o.children.length<=fr&&o.children.every(Jc))&&(o.childrenMore===void 0||o.childrenMore===!0||o.childrenMore===!1),Mi=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&Array.isArray(o.items)&&o.items.length<=fr&&o.items.every(Jc)&&Fo(o.cursor,lc)&&(o.hasMore===!0||o.hasMore===!1)},Ii=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&(o.item===null||Ci(o.item))},di=(o)=>Object(o)===o&&!Array.isArray(o)&&_o(o.name,256)&&Array.isArray(o.stateFilters)&&o.stateFilters.length<=Br&&o.stateFilters.every((r)=>_o(r,Br))&&(o.people===!0||o.people===!1)&&(o.priority===!0||o.priority===!1),Hn=(o,r)=>{if(!o||!("op"in o)||!("result"in o)||r!==void 0&&o.op!==r)return!1;if(o.op==="list")return Mi(o.result);if(o.op==="get")return Ii(o.result);if(o.op==="filters")return di(o.result);return!1},At=({envelope:o,nextId:r,send:c})=>{let p=async(t)=>{let n=await c({...o,type:"tracker",id:r(),payload:t});if(!Hn(n,t.op))throw new O("HOST_REJECTED","Host did not return tracker data.");return n};return{list:async(t={})=>{let n=await p({op:"list",options:Ei(t)});if(n.op!=="list")throw new O("HOST_REJECTED","Host did not return tracker items.");return n.result},get:async(t)=>{let n=await p({op:"get",id:kt(t,zc,"Item id")});if(n.op!=="get")throw new O("HOST_REJECTED","Host did not return the tracker item.");return n.result},filters:async()=>{let t=await p({op:"filters"});if(t.op!=="filters")throw new O("HOST_REJECTED","Host did not return tracker filters.");return t.result}}};var Gi=(o)=>("key"in o)&&("metaKey"in o)&&("ctrlKey"in o),Ni=(o)=>(o.metaKey||o.ctrlKey)&&!o.altKey&&!o.shiftKey&&o.key.toLowerCase()==="s",mn=()=>Promise.reject(new O("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),Yc=()=>Promise.reject(new O("BAD_PATH",`File path must be 1 to ${Wc} characters without NUL or backslash.`)),Zc=(o)=>{if(o===void 0)return;if(Object(o)!==o||Array.isArray(o)||o.scope!==void 0&&o.scope!=="instance"&&o.scope!=="device")throw new O("HOST_REJECTED",'Storage scope must be "instance" or "device".');return o.scope==="device"?"device":void 0},I=(o)=>{return o.value+=1,`oc-${o.value}`},Ut=(o={})=>{let r=o.target??("window"in globalThis?window:null);if(!r)throw new O("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let c=o.acceptSource??((_)=>_===r.parent),p=o.requestTimeoutMs??vp,t=o.trackerTimeoutMs??ct,n=new Set,i=new Set,a=new Set,f=new Set,E=new Set,T=new Set,S=new Set,k=new Set,C=new Set,u=new Set,L=new Set,W=new Set,F=[],eo=null,Lo=null,ir=new Set,zo=new Set,lo=null,or=null,Mr=!1,Xo=new Map,Ir=new Map,dr=new Map,So=!1,M={value:0},A=null,jo=null,Jr=!1,Yr=!1,f_=null,E_=(_)=>{if(!_)return null;return{sessionId:_.id,phase:_.busy?"started":"completed"}},no=(_)=>{r.parent.postMessage(_,"*")},T_=()=>{if(So||r.parent===r||W.size===0||A?.features?.lateGenerateResults!==!0)return;no({channel:h,v:g,type:"generate-late-listen"})},y=(_,b)=>{for(let U of _)try{U(b)}catch(R){console.error(R)}},s_=(_)=>{if(!(_ instanceof MessageEvent))return;if(!c(_.source))return;let b=st(_.data);if(!b)return;if(b.type==="workspace"){let R=Ir.get(b.payload.subscriptionId);if(R)y([R],b.payload.snapshot);return}if(b.type==="shells"){let R=dr.get(b.payload.subscriptionId);if(R)y([R],b.payload.snapshot);return}if(b.type==="knowledge"||b.type==="workflow-runs")return $p.push(b);if(b.type==="opencode-plugin-options")return wp.push(b);if(b.type==="microphone-audio"||b.type==="microphone-ended"){up.handleMessage(b);return}if(b.type==="ready"){if(A=b.payload,jo=E_(b.payload.session),Np.onReady(b.payload.features?.pageDirtyGuard===!0),y(n,b.payload),y(i,b.payload.directory),y(a,b.payload.session),jo)y(f,jo);if(y(E,b.payload.connection),y(T,b.payload.settings),y(S,b.payload.item),b.payload.block)y(k,b.payload.block);T_();return}if(b.type==="service-event"){y(C,b.payload);return}if(b.type==="generate-late"){if(W.size===0)F.push(b.payload);else y(W,b.payload);return}if(b.type==="directory"){if(A)A={...A,directory:b.payload.directory};y(i,b.payload.directory);return}if(b.type==="session"){if(A)A={...A,session:b.payload.session};if(!b.payload.session)jo=null;else if(jo?.sessionId!==b.payload.session.id)jo=E_(b.payload.session);y(a,b.payload.session);return}if(b.type==="session-lifecycle"){jo=b.payload,y(f,b.payload);return}if(b.type==="connection"){if(A)A={...A,connection:b.payload.connection};y(E,b.payload.connection);return}if(b.type==="settings"){if(A)A={...A,settings:b.payload.settings};y(T,b.payload.settings);return}if(b.type==="item"){if(A)A={...A,item:b.payload.item};y(S,b.payload.item);let R=_.ports[0];R?.postMessage(null),R?.close();return}if(b.type==="status-control-event"){y(u,b.payload);return}if(b.type==="popover-closed"){y(L,b.payload);return}if(b.type==="action"){let R=(V)=>{if(!So)no({channel:h,v:g,type:"action-result",id:b.id,payload:V})},m=Lo;if(!m){R({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>m(b.payload)).then(()=>R({ok:!0}),(V)=>{let q=(V instanceof Error?V.message:String(V)).trim();R({ok:!1,error:(q||"Action failed.").slice(0,Qr)})});return}if(b.type==="file-open"){let R=b.payload;if(or&&V_(or,R))return;or=R,y(ir,b.payload);return}if(b.type==="file-saved"){y(zo,b.payload.version);return}if(b.type==="file-snapshot"){let R=(q)=>{if(!So)no({channel:h,v:g,type:"file-snapshot-result",id:b.id,payload:q})},m=(q)=>R({error:(q.trim()||"Could not read the edited file.").slice(0,Qr)}),V=lo;if(!V){m("This extension does not edit files.");return}Promise.resolve().then(()=>V(b.payload.purpose)).then((q)=>{if(Dp(q)>$c){m(`The file is over ${$c} ${"bytes"in q?"bytes":"characters"}.`);return}if(q.version.length>wc){m(`The snapshot version is over ${wc} characters.`);return}R({snapshot:"bytes"in q?{bytes:q.bytes,version:q.version}:{content:q.content,version:q.version}})},(q)=>m(q instanceof Error?q.message:String(q)));return}if(b.type==="resolve"){let R=(V)=>{no({channel:h,v:g,type:"resolve-result",id:b.id,payload:V})},m=eo;if(!m){R({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>m(b.payload)).then((V)=>R({item:V?ar(V):null}),(V)=>{let q=(V instanceof Error?V.message:String(V)).trim();R({error:(q||"Command failed.").slice(0,Qr)})});return}let U=Xo.get(b.id);if(!U)return;if(clearTimeout(U.timer),Xo.delete(b.id),b.ok){U.resolve(b.payload);return}U.reject(new O(b.code,b.error))},Z=(_,b=p)=>{if(So||r.parent===r)return Promise.reject(new O("HOST_UNAVAILABLE","No host frame. This page is not in an iframe."));return new Promise((U,R)=>{let m=setTimeout(()=>{Xo.delete(_.id),R(new O("HOST_TIMEOUT","Host did not answer in time."))},b);Xo.set(_.id,{resolve:U,reject:R,timer:m}),no(_)})},Q=(_)=>Z(_).then(()=>{return}),H={channel:h,v:g},Mc=(_)=>{if(!So&&r.parent!==r)no(_)},Np=_n({envelope:H,canPost:()=>!So&&r.parent!==r,hasReady:()=>A!==null,isSupported:()=>A?.features?.pageDirtyGuard===!0,post:Mc}),S_=()=>Mc({...H,type:"file-save"}),up=d_({isEnabled:()=>A?.features?.microphone===!0,envelope:H,nextId:()=>I(M),send:Z,postClose:()=>{if(!So&&r.parent!==r)no({...H,type:"microphone-close",id:I(M)})}}),x_=(_)=>{if(!Gi(_)||!Ni(_))return;_.preventDefault(),S_()},O_=e_(()=>A,(_)=>{R_(_,"escape").catch(()=>{return})}),Ic=()=>{let _=A?.surface==="popover"?A.popover:void 0;if(!_)return;let b=Jr||Yr;if(f_===b)return;f_=b,h_(_.id,b).catch(()=>{return})},dc=()=>{if(A?.surface!=="popover"||Jr)return;Jr=!0,Ic()},k_=(_)=>{if(A?.surface!=="popover"||_.relatedTarget!==null||!Jr)return;Jr=!1,Ic()},A_=()=>{if(A?.surface!=="popover"||Yr)return;Yr=!0,Ic()},U_=()=>{if(A?.surface!=="popover"||!Yr)return;Yr=!1,Ic()},Pp=async(_,b)=>{if(_.kind!=="projects")K(_.projectId);let U=I(M);Ir.set(U,b);try{await Q({...H,type:"workspace-subscribe",id:I(M),payload:{subscriptionId:U,query:_}})}catch(R){if(Ir.delete(U),!So)no({...H,type:"workspace-unsubscribe",id:I(M),payload:{subscriptionId:U}});throw R}return()=>{if(!Ir.delete(U)||So)return;no({...H,type:"workspace-unsubscribe",id:I(M),payload:{subscriptionId:U}})}},Vb=async(_,b)=>{if(_.kind==="session")K(_.sessionId);if(_.kind==="project")K(_.projectId);let U=I(M);dr.set(U,b);try{await Q({...H,type:"shells-subscribe",id:I(M),payload:{subscriptionId:U,scope:_}})}catch(R){if(dr.delete(U),!So)no({...H,type:"shells-unsubscribe",id:I(M),payload:{subscriptionId:U}});throw R}return()=>{if(!dr.delete(U)||So)return;no({...H,type:"shells-unsubscribe",id:I(M),payload:{subscriptionId:U}})}},Gc=async(_)=>{if("key"in _&&(_.key.length===0||_.key.length>Xp))throw new O("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(_.op==="set"&&!ur(_.value))throw new O("HOST_REJECTED","Storage values must be JSON.");if(_.op==="set"&&new TextEncoder().encode(JSON.stringify(_.value)).length>yp)throw new O("HOST_REJECTED","Storage value exceeds 64 KiB.");if(_.scope==="device"&&A?.features?.deviceStorage!==!0)throw new O("UNSUPPORTED","This host does not support device storage.");let b=await Z({...H,type:"storage",id:I(M),payload:_});if(!b||!("storage"in b)||b.op!==_.op)throw new O("HOST_REJECTED","Host did not return storage data.");return b},R_=(_,b)=>A?.features?.popovers!==!0&&!(A?.surface==="popover"&&A.popover?.id===_)&&Jp(A)!==_?Promise.reject(new O("UNSUPPORTED","This host does not support popovers.")):Q({...H,type:"popover-close",id:I(M),payload:b?{id:_,reason:b}:{id:_}}),h_=(_,b)=>A?.features?.popovers!==!0&&!(A?.surface==="popover"&&A.popover?.id===_)?Promise.reject(new O("UNSUPPORTED","This host does not support popovers.")):Q({...H,type:"popover-anchor",id:I(M),payload:{id:_,active:b}}),$p=Xn({send:Z,post:no,emit:y,nextId:()=>I(M),isDisposed:()=>So}),wp=Z_({send:Z,emit:y,nextId:()=>I(M),refuse:(_,b)=>Promise.reject(new O(_,b)),hostSupportsOptions:()=>A?.features?.opencodePluginOptions===!0});return r.addEventListener("message",s_),no({...H,type:"hello"}),r.addEventListener("keydown",O_,!0),r.addEventListener("pointerover",dc),r.addEventListener("pointermove",dc),r.addEventListener("pointerout",k_),r.addEventListener("focus",A_),r.addEventListener("blur",U_),{onAction:(_)=>{return Lo=_,()=>{if(Lo===_)Lo=null}},...un(Z,()=>I(M),K,(_)=>Promise.reject(new O("HOST_REJECTED",_))),onProjects:(_)=>Pp({kind:"projects"},(b)=>{if(b.kind==="projects")_(b)}),onWorktrees:(_,b)=>Pp({kind:"worktrees",projectId:_},(U)=>{if(U.kind==="worktrees")b(U)}),onSessions:(_,b)=>Pp({kind:"sessions",projectId:_},(U)=>{if(U.kind==="sessions")b(U)}),onRunningShells:(_,b)=>Vb(_,b),...$p.calls,readShellOutput:async(_,b)=>{K(_,Nc);let U=b?.cursor;if(U!==void 0&&(!Number.isInteger(U)||U<0))throw new O("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let R=b?.tailBytes;if(R!==void 0&&(!Number.isInteger(R)||R<1||R>uc))throw new O("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${uc}.`);let V=await Z({...H,type:"shell-output",id:I(M),payload:{shellId:_,cursor:U,tailBytes:R}});if(!V||typeof V.output!=="string"||!Number.isFinite(V.cursor))throw new O("HOST_REJECTED","Host did not return shell output.");return V},stopShell:async(_)=>{if(K(_,Nc),(await Z({...H,type:"shell-stop",id:I(M),payload:{shellId:_}}))?.stopped!==!0)throw new O("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(_,b)=>{K(_),await Q({...H,type:"open-session",id:I(M),payload:{sessionId:_,messageId:b?.messageId}})},storage:{get:async(_,b)=>{let U=Zc(b),R={op:"get",key:_};if(U)R.scope=U;let m=await Gc(R);return m.op==="get"&&m.found?m.value:void 0},set:async(_,b,U)=>{let R=Zc(U),m={op:"set",key:_,value:b};if(R)m.scope=R;await Gc(m)},delete:async(_,b)=>{let U=Zc(b),R={op:"delete",key:_};if(U)R.scope=U;await Gc(R)},keys:async(_)=>{let b=Zc(_),U={op:"keys"};if(b)U.scope=b;let R=await Gc(U);if(R.op!=="keys")throw new O("HOST_REJECTED","Expected storage keys.");return R.keys}},...Q_(n,()=>A),onDirectory:(_)=>{if(i.add(_),A)_(A.directory);return()=>{i.delete(_)}},onSession:(_)=>{if(a.add(_),A)_(A.session);return()=>{a.delete(_)}},onSessionLifecycle:(_)=>{if(f.add(_),jo)_(jo);return()=>{f.delete(_)}},onConnection:(_)=>{if(E.add(_),A)_(A.connection);return()=>{E.delete(_)}},onSettings:(_)=>{if(T.add(_),A)_(A.settings);return()=>{T.delete(_)}},onItem:(_)=>{if(S.add(_),A)_(A.item);return()=>{S.delete(_)}},onBlock:(_)=>{if(k.add(_),A?.block)_(A.block);return()=>{k.delete(_)}},onServiceEvent:(_)=>{return C.add(_),()=>{C.delete(_)}},onStatusControl:(_)=>{return u.add(_),()=>{u.delete(_)}},onPopoverClosed:(_)=>{return L.add(_),()=>{L.delete(_)}},setStatusControls:(_)=>{if(A?.features?.statusControls!==!0)return Promise.reject(new O("UNSUPPORTED","This host does not support status controls."));if(!$_(_))return Promise.reject(new O("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options."));return Q({...H,type:"status-controls",id:I(M),payload:{controls:_}})},openPopover:(_)=>{if(A?.features?.popovers!==!0)return Promise.reject(new O("UNSUPPORTED","This host does not support popovers."));if(!Fp(_))return Promise.reject(new O("HOST_REJECTED","Popover requests need bounded geometry and JSON data."));return Q({...H,type:"popover-open",id:I(M),payload:_})},closePopover:R_,setPopoverAnchorActive:h_,onResolve:(_)=>{return eo=_,()=>{if(eo===_)eo=null}},toast:(_)=>{let b=_.message.trim();if(!b||b.length>yc)return Promise.reject(new O("HOST_REJECTED",`Toast message must contain 1 to ${yc} characters.`));if(_.copy&&_.copy!==!0&&(!_.copy.text.length||_.copy.text.length>Vc))return Promise.reject(new O("HOST_REJECTED",`Toast copy text must contain 1 to ${Vc} characters.`));return Q({channel:h,v:g,type:"toast",id:I(M),payload:{..._,message:b}})},openUrl:(_)=>Q({channel:h,v:g,type:"open-url",id:I(M),payload:{url:_}}),...cn(Q,()=>I(M),(_)=>Promise.reject(new O("HOST_REJECTED",_))),answerBlock:(_)=>Q({channel:h,v:g,type:"block-answer",id:I(M),payload:{text:_.trim().slice(0,Qp)}}),writeClipboard:(_)=>Q({channel:h,v:g,type:"clipboard-write",id:I(M),payload:{text:_}}),compose:(_)=>Q({channel:h,v:g,type:"compose",id:I(M),payload:_}),attach:(_)=>Q({channel:h,v:g,type:"attach",id:I(M),payload:ar(_)}),startSession:async(_)=>{if(_.projectId!==void 0)K(_.projectId);let b=_.worktree;if(b&&b!==!0)if(b.kind==="existing")K(b.directory);else{if(b.name!==void 0)K(b.name,200);if(b.baseBranch!==void 0)K(b.baseBranch,200)}let U=await Z({channel:h,v:g,type:"start-session",id:I(M),payload:pt(_)},o.requestTimeoutMs??180000);if(!Bp(U))throw new O("HOST_REJECTED","Host did not return a session.");return U},prompt:(_)=>Z({channel:h,v:g,type:"prompt",id:I(M),payload:tt(_)}).then((b)=>{if(!qp(b))throw new O("HOST_REJECTED","Host did not return a prompt result.");return b}),...Mn(Q,()=>I(M),(_,b)=>Promise.reject(new O(_,b)),()=>A?.features?.sessionLinks===!0),...K_(Z,()=>I(M),(_,b)=>Promise.reject(new O(_,b)),()=>A?.features?.modelPicker===!0),...l_(Z,()=>I(M),(_,b)=>Promise.reject(new O(_,b)),()=>A?.features?.notify===!0),...L_(Q,()=>I(M),(_,b)=>Promise.reject(new O(_,b)),()=>A?.features?.statusSummary===!0?A.statusScope:void 0),...wp.calls,close:()=>Q({channel:h,v:g,type:"close",id:I(M)}),oauthStart:()=>Q({channel:h,v:g,type:"oauth-start",id:I(M)}),oauthDisconnect:()=>Q({channel:h,v:g,type:"oauth-disconnect",id:I(M)}),request:(_)=>(qr(_.path)?Z({channel:h,v:g,type:"request",id:I(M),payload:_}):mn()).then((b)=>{if(!jc(b))throw new O("HOST_REJECTED","Host request result was empty.");return b}),serviceRequest:Gn(Z,()=>I(M),(_,b)=>Promise.reject(new O(_,b)),mn,()=>A?.features?.serviceBytes===!0),serviceStatus:()=>Z({channel:h,v:g,type:"service-status",id:I(M)}).then((_)=>{if(!bt(_))throw new O("HOST_REJECTED","Host did not return service status.");return _}),tracker:At({envelope:H,nextId:()=>I(M),send:(_)=>Z(_,t)}),readFile:(_)=>(Pr(_)?Z({channel:h,v:g,type:"file-read",id:I(M),payload:{path:_}}):Yc()).then((b)=>{if(!it(b))throw new O("HOST_REJECTED","Host did not return file content.");return b}),writeFile:(_,b)=>{if(!Pr(_))return Yc();if(b.length>Hc)return Promise.reject(new O("FILE_TOO_LARGE",`Content is over ${Hc} characters.`));return Z({channel:h,v:g,type:"file-write",id:I(M),payload:{path:_,content:b}}).then((U)=>{if(!at(U))throw new O("HOST_REJECTED","Host did not confirm the write.");return U})},listDir:(_)=>(Pr(_)?Z({channel:h,v:g,type:"file-list",id:I(M),payload:{path:_}}):Yc()).then((b)=>{if(!ft(b))throw new O("HOST_REJECTED","Host did not return directory entries.");return b}),stat:(_)=>(Pr(_)?Z({channel:h,v:g,type:"file-stat",id:I(M),payload:{path:_}}):Yc()).then((b)=>{if(!Et(b))throw new O("HOST_REJECTED","Host did not return file status.");return b}),generate:(_)=>{let b=_.prompt.trim(),U=_.system?.trim();if(b.length===0||b.length>mc)return Promise.reject(new O("HOST_REJECTED",`Prompt must be 1 to ${mc} characters.`));if(U!==void 0&&(U.length===0||U.length>Kc))return Promise.reject(new O("HOST_REJECTED",`System prompt must be 1 to ${Kc} characters.`));let R=_.maxOutputTokens===void 0?void 0:Math.min(ep,Math.max(1,Math.floor(_.maxOutputTokens)));if(R!==void 0&&!Number.isFinite(R))return Promise.reject(new O("HOST_REJECTED","maxOutputTokens must be a number."));let m={prompt:b};if(U!==void 0)m.system=U;if(R!==void 0)m.maxOutputTokens=R;return Z({channel:h,v:g,type:"generate",id:I(M),payload:m},o.requestTimeoutMs??ot).then((V)=>{if(!Tt(V))throw new O("HOST_REJECTED","Host did not return generated text.");return V})},onLateGenerateResult:(_)=>{W.add(_);for(let b of F.splice(0))y([_],b);return T_(),()=>{W.delete(_)}},openMicrophone:up.open,setBadge:(_)=>Q({channel:h,v:g,type:"badge",id:I(M),payload:{count:_t(_)}}),setHeight:(_)=>Q({channel:h,v:g,type:"resize",id:I(M),payload:{height:nt(_)}}),onFileOpen:(_)=>{if(ir.add(_),!Mr)Mr=!0,r.addEventListener("keydown",x_,!0);if(or)_(or);return()=>{ir.delete(_)}},onFileSnapshot:(_)=>{return lo=_,()=>{if(lo===_)lo=null}},onFileSaved:(_)=>{return zo.add(_),()=>{zo.delete(_)}},reportFileChange:(_)=>Mc({...H,type:"file-change",payload:{dirty:_.dirty,edited:_.edited}}),requestFileSave:S_,reportFileUnsupported:()=>Mc({...H,type:"file-unsupported"}),reportPageDirty:Np.report,dispose:()=>{Np.dispose();for(let _ of Ir.keys())no({...H,type:"workspace-unsubscribe",id:I(M),payload:{subscriptionId:_}});Ir.clear();for(let _ of dr.keys())no({...H,type:"shells-unsubscribe",id:I(M),payload:{subscriptionId:_}});if(dr.clear(),$p.dispose(),wp.dispose(),up.release(),So=!0,eo=null,Lo=null,lo=null,ir.clear(),zo.clear(),Mr)r.removeEventListener("keydown",x_,!0);r.removeEventListener("message",s_),r.removeEventListener("keydown",O_,!0),r.removeEventListener("pointerover",dc),r.removeEventListener("pointermove",dc),r.removeEventListener("pointerout",k_),r.removeEventListener("focus",A_),r.removeEventListener("blur",U_);for(let _ of Xo.values())clearTimeout(_.timer),_.reject(new O("HOST_UNAVAILABLE","Host client was disposed."));Xo.clear(),n.clear(),i.clear(),a.clear(),f.clear(),E.clear(),T.clear(),S.clear(),k.clear(),C.clear(),u.clear(),L.clear(),W.clear(),F.length=0}}};var Kn=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var QE=new Set(Kn);var zn=["none","agent","user"];var eE=new Set(zn);var ui=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],Pi=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],ln=(o,r)=>{r.style.colorScheme=o.mode;for(let[c,p]of ui)r.style.setProperty(c,o.tokens[p]);for(let[c,p,t]of Pi){let n=o.tokens[t]??"";r.style.setProperty(c,n),r.style.setProperty(p,n)}r.style.setProperty("font-family",o.tokens.font),r.style.setProperty("font-size",o.tokens.fontSize??"0.875rem"),r.style.setProperty("line-height","1.45"),r.style.setProperty("color",o.tokens.foreground)},Rt=(o,r)=>{if(ln(o.theme,r),r.dataset)r.dataset.ocSurface=o.surface,r.dataset.ocTheme=o.theme.mode};var $i={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg",primary:"primary","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},v=(o,r)=>`var(--${o}, var(--oc-${$i[o]}, ${r}))`,Er=v("surface-background","transparent"),er=v("surface-elevated","transparent"),It=v("surface-elevated-foreground","inherit"),N=v("surface-foreground","inherit"),X=v("surface-muted-foreground","gray"),Qc=v("interactive-border","currentColor"),jn=v("interactive-hover","transparent"),ht=v("interactive-selection","transparent"),gt=v("interactive-selection-foreground","inherit"),qc=v("primary","currentColor"),Fn=v("primary-text","inherit"),oc=v("error-text","inherit"),wi=v("font-sans","inherit"),Ct=v("font-mono","monospace"),pc=v("radius","9px"),Jo=`calc(${pc} - 2px)`,Jn=`calc(${pc} - 4px)`,Yn=(o)=>`calc(${pc} * ${o} / 9)`,cc=(o,r,c="transparent")=>`color-mix(in srgb, ${o} ${r}, ${c})`,$=(o,r,c)=>cc(o,`${r}%`,c),rc="var(--oc-sdk-ink)",Lr=v("status-error","red"),Mt=(o,r="0.5px")=>`box-shadow: inset 0 0 0 ${r} ${o};`,Zn=`outline: 1.5px solid ${$(N,60)}; outline-offset: -1.5px;`,wr="border-color: transparent; box-shadow: none;",Qn=(o)=>`color(from ${Lr} xyz-d65 calc(clamp(0, (${o}) * 99999, 1) * 0.9505) clamp(0, (${o}) * 99999, 1) calc(clamp(0, (${o}) * 99999, 1) * 1.089))`,Li=`
:where(:root) { accent-color: ${N}; caret-color: ${qc}; }
:root {
  --oc-sdk-ink: ${Er};
  --oc-sdk-danger-ink: ${Er};
  --oc-sdk-danger-away: ${Lr};
  --oc-sdk-edge: ${$(N,8)};
  --oc-sdk-field-bg: ${er};
  --oc-sdk-raised-bg: ${Er};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.07);
  --oc-sdk-trigger: 6%;
  --oc-sdk-trigger-hover: 9%;
  --oc-sdk-trigger-open: 11%;
  --oc-sdk-float-surface: ${Er};
  --oc-sdk-float-fg: ${N};
  --oc-sdk-float-muted: ${$(N,25,X)};
  --oc-sdk-float-opacity: 86%;
  --oc-sdk-float-filter: blur(22px) brightness(1.15) saturate(1.2);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.09);
  --oc-sdk-float: 0 2px 6px -2px rgb(0 0 0 / 0.07), 0 16px 36px -10px rgb(0 0 0 / 0.16);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${$(N,8)};
  --oc-sdk-field-bg: ${$(Er,50,er)};
  --oc-sdk-raised-bg: ${er};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.2);
  --oc-sdk-trigger: 7%;
  --oc-sdk-trigger-hover: 10%;
  --oc-sdk-trigger-open: 12%;
  --oc-sdk-float-surface: ${er};
  --oc-sdk-float-fg: ${It};
  --oc-sdk-float-muted: ${$(It,25,X)};
  --oc-sdk-float-opacity: 78%;
  --oc-sdk-float-filter: blur(26px) brightness(0.56) saturate(1.65);
  --oc-sdk-float-edge: rgb(255 255 255 / 0.07);
  --oc-sdk-float: 0 2px 6px 0 rgb(0 0 0 / 0.18), 0 18px 44px -10px rgb(0 0 0 / 0.5);
}
@supports (color: rgb(from red r g b / 1)) {
  :root { --oc-sdk-ink: rgb(from ${Er} r g b / 1); --oc-sdk-float-surface: rgb(from ${Er} r g b / 1); }
  :root[data-oc-theme="dark"] { --oc-sdk-float-surface: rgb(from ${er} r g b / 1); }
}
@supports (color: color(from red xyz-d65 calc(x * 1) y z)) {
  :root { --oc-sdk-danger-ink: ${Qn("0.179 - y")}; --oc-sdk-danger-away: ${Qn("y - 0.179")}; }
}`,Bc=(o)=>{let r=v(`status-${o}`,"currentColor");return`
.oc-sdk[data-tone="${o}"], .oc-sdk [data-tone="${o}"] { --oc-sdk-tone: ${r}; --oc-sdk-tone-text: ${v(`${o}-text`,"inherit")}; }`},s=(o)=>`calc(${o}rem / 14)`,Xi=`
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
`,Bn=`${Li}
.oc-sdk { color: ${N}; font-family: ${wi}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { background-image: none; ${Zn} }
.oc-sdk-mono { font-family: ${Ct}; }
.oc-sdk-muted { color: ${X}; }
${Bc("success")}${Bc("warning")}${Bc("error")}${Bc("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${qc}; --oc-sdk-tone-text: ${Fn}; }

.oc-sdk-btn { border-radius: ${Jo}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${Jn}; }
.oc-sdk-btn[data-variant="default"] { color: ${rc}; background: ${N}; ${wr} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${$(N,90,rc)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${$(N,83,rc)}; }
.oc-sdk-btn[data-variant="secondary"], .oc-sdk-btn[data-variant="outline"] { background: ${$(N,7)}; color: ${N}; ${wr} }
.oc-sdk-btn[data-variant="outline"] { border-top-color: ${$(N,4)}; }
.oc-sdk-btn[data-variant="secondary"]:hover, .oc-sdk-btn[data-variant="outline"]:hover { background: ${$(N,11)}; }
.oc-sdk-btn[data-variant="secondary"]:active, .oc-sdk-btn[data-variant="outline"]:active, .oc-sdk-btn[data-variant="secondary"][aria-expanded="true"], .oc-sdk-btn[data-variant="outline"][aria-expanded="true"] { background: ${$(N,15)}; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; color: ${X}; }
.oc-sdk-btn[data-variant="ghost"]:hover, .oc-sdk-btn[data-variant="ghost"]:active, .oc-sdk-btn[data-variant="ghost"]:focus-visible, .oc-sdk-btn[data-variant="ghost"][aria-expanded="true"] { background: transparent; color: ${N}; }
.oc-sdk-btn[data-variant="destructive"] { background: transparent; color: ${oc}; ${wr} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: transparent; color: ${$(oc,78,N)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: transparent; color: ${$(oc,65,N)}; }
.oc-sdk-btn[data-variant="destructive-confirm"] { color: var(--oc-sdk-danger-ink); background: ${Lr}; ${wr} }
.oc-sdk-btn[data-variant="destructive-confirm"]:hover { background: ${$(Lr,90,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="destructive-confirm"]:active { background: ${$(Lr,80,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="default"]:focus-visible, .oc-sdk-btn[data-variant="destructive-confirm"]:focus-visible { outline-offset: 1.5px; }

.oc-sdk-field-note { color: ${X}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${oc}; }
.oc-sdk-input { border-radius: ${Jo}; background: var(--oc-sdk-field-bg); color: ${It}; caret-color: ${qc}; ${Mt($(N,16))} }
.oc-sdk-input::placeholder { color: ${X}; }
.oc-sdk-input:hover:not(:focus) { background-image: none; }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${Mt($(N,45),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${Mt(Lr,"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${Ct}; }

.oc-sdk-search-icon, .oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${X}; }
.oc-sdk-search-clear { border-radius: ${Jn}; color: ${X}; transition: color 150ms ease-out; }
.oc-sdk-search-clear:hover { background: transparent; color: ${N}; }

.oc-sdk-trigger { border-radius: ${Jo}; background: ${cc(N,"var(--oc-sdk-trigger)")}; color: ${N}; ${wr} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background: ${cc(N,"var(--oc-sdk-trigger-hover)")}; }
.oc-sdk-trigger[aria-expanded="true"] { background: ${cc(N,"var(--oc-sdk-trigger-open)")}; }
.oc-sdk-trigger-value[data-empty="true"] { color: ${X}; }
.oc-sdk-trigger-chevron { color: ${X}; }
.oc-sdk-popup { --surface-foreground: var(--oc-sdk-float-fg); --surface-muted-foreground: var(--oc-sdk-float-muted); border-color: var(--oc-sdk-float-edge); border-radius: ${Yn(12)}; background: ${cc("var(--oc-sdk-float-surface)","var(--oc-sdk-float-opacity)")}; -webkit-backdrop-filter: var(--oc-sdk-float-filter); backdrop-filter: var(--oc-sdk-float-filter); color: var(--oc-sdk-float-fg); box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: ${Jo}; }
.oc-sdk-option[data-active="true"], .oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${jn}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${ht}; color: ${gt}; }
.oc-sdk-option-check { color: ${N}; }
.oc-sdk-option[data-destructive="true"] { color: ${oc}; }
.oc-sdk-option-hint { color: ${X}; }
.oc-sdk-popup-empty { color: ${X}; }

.oc-sdk-check-box { border-color: ${$(N,40,Qc)}; border-radius: ${Yn(4)}; color: ${rc}; transition: background 150ms ease-out, border-color 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-box { border-color: ${$(N,65,Qc)}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { background: ${N}; border-color: transparent; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${$(N,16)}; transition: background 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-thumb { background: ${$(N,22)}; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${X}; transition: transform 160ms ease-out, background 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${N}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { background: ${rc}; transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
button.oc-sdk-check:focus-visible { box-shadow: none; outline: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { background-image: none; outline: 1.5px solid ${$(N,60)}; outline-offset: 1.5px; }
.oc-sdk-check-desc { color: ${X}; }

.oc-sdk-tabs { border-radius: ${pc}; }
.oc-sdk-tabs[data-track="true"] { background: ${$(N,4)}; box-shadow: none; }
.oc-sdk-tab { border-radius: ${Jo}; color: ${X}; transition: color 150ms ease-out; }
.oc-sdk-tab:hover { color: ${N}; }
.oc-sdk-tab[aria-selected="true"] { color: ${gt}; background: ${ht}; border-color: transparent; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${N}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); }
.oc-sdk-tabs-indicator { border-radius: ${Jo}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); transition: transform 160ms ease-out, width 160ms ease-out; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tabs-indicator:not([hidden]) ~ .oc-sdk-tab[aria-selected="true"] { background: transparent; ${wr} }
.oc-sdk-tab-count { color: ${X}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${$(N,6)}; color: ${X}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${$("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: ${Jo}; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${jn}; }
.oc-sdk-row[aria-selected="true"] { background: ${ht}; color: ${gt}; }
.oc-sdk-list { border-radius: ${Jo}; }
.oc-sdk-list:focus-visible:not(:has(> [data-active="true"])), .oc-sdk-list:focus-visible > .oc-sdk-row[data-active="true"] { ${Zn} }
.oc-sdk-row-lead { font-family: ${Ct}; color: ${X}; }
.oc-sdk-row-sub { color: ${X}; }
.oc-sdk-row-meta { color: ${X}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${X}; }

.oc-sdk-empty-body { color: ${X}; }

.oc-sdk-spinner { color: ${X}; }
.oc-sdk-spinner-ring { border-color: ${$("currentColor",24)}; border-top-color: currentColor; border-radius: 9999px; }

.oc-sdk-banner { border-color: transparent; border-radius: ${pc}; background: ${$("var(--oc-sdk-tone)",8)}; }
.oc-sdk-banner-icon { color: var(--oc-sdk-tone); }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-icon ~ .oc-sdk-banner-text > .oc-sdk-banner-title { color: ${N}; }
.oc-sdk-banner-body { color: ${X}; }

.oc-sdk-separator { color: ${X}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${$(Qc,40)}; }

.oc-sdk-progress-label { color: ${X}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${$(N,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${qc}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${v("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${v("success-text","inherit")}; }

.oc-sdk-text a { color: ${Fn}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: ${Jo}; border: 1px solid ${$(Qc,60)}; }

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
`,bo=`
${Lp}
${Xi}
${Bn}`;var qn=`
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
}

.bp-canvas.bp-panning { cursor: grabbing; }

.bp-canvas-inner {
  position: absolute;
  left: 0;
  top: 0;
  transform-origin: 0 0;
  will-change: transform;
  background-color: var(--bp-bg);
  background-image:
    linear-gradient(var(--bp-grid) 1px, transparent 1px),
    linear-gradient(90deg, var(--bp-grid) 1px, transparent 1px);
  background-size: 24px 24px;
  background-position: 0 0;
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
`;var Hi=1500,mi=800,Uc=240,dp=110,Ki=280,zi=160,Go=32,li=760,r_=0.4,sb=1.8,vn=0.1,Sb="bp-view",en=4,ao="build",ob={running:"运行中",waiting:"待批准",idle:"空闲",error:"失败",unknown:"未知"},rb="节点正在等待批准或表单答复；再次运行会再发一次任务",ji=document.querySelector("#root"),Wr=Ut(),np=!1,bp=null,D=null,G=null,Nt=!1,cb="",ip="",ap=null,d=new Set,fp=null,Ep=null,pb=0,c_=15000,No=null,mt=0,Mo=null,Vo=null,p_=0,Hr=[],ko=!1,qo=0,vo=0,J=1,Kt=new Map,Zo=new Map,po=null,Ao=null,Tr=!1,Do=[],t_=null,Tp="",Rc=new Map,to=null,zt=!1,ut=!1,Sr=null,tb="",B=null,lt=!1,Pt=!1,xr=null,_b="",Or=null,Rr=null,sp="",$t=!1,op=null,wt,_c,rp,jt,Yo,Ft,Sp,xp,kr,Io,cp,mr,Jt,nc,Yt,Sc,xc,Op,co,Oo,kp,xo,Kr,Ap,Up,hr,bc,ic,Ro,pr,Bo,Rp,hp,sr,Ar,uo,fo,Zt,mo,Ko,Wo,gr,Uo,go,gp,Oc,so,_r,Qo,$o,Lt,ac,Qt,fc,pp,Ec,Po,tp,ho,tr,nr,z,l,Co,Ur,Bt,hc,Ho,Dr,zr,Cp,Tc;function x(o,r){let c=document.createElement("div");if(o)c.className=o;if(r!==void 0)c.textContent=r;return c}function j(o,r){let c=document.createElement("span");if(o)c.className=o;if(r!==void 0)c.textContent=r;return c}function w(o,r){let c=document.createElement("button");return c.type="button",c.className=r,c.textContent=o,c}function cr(o,r){let c=document.createElement("label");c.className="bp-field";let p=document.createElement("span");return p.textContent=o,c.append(p,r),c}function Fi(){Wr.onDirectory((o)=>{bp=o}),Wr.onReady((o)=>{Rt(o,document.documentElement);let r=o.surface==="page";if(document.documentElement.classList.toggle("bp-surface-panel",!r),o.directory!==void 0)bp=o.directory;if(np)return;if(np=!0,Ji(),Bi(),Rb(),db(),!r)Wr.setHeight(li).catch(()=>{return});Eo(),window.setInterval(()=>{Eo()},Hi),window.setInterval(()=>{Ra()},mi)})}async function e(o,r,c){let p=await Wr.serviceRequest({method:o,path:r,body:c===void 0?void 0:JSON.stringify(c)}),t=null;if(p.body)try{t=JSON.parse(p.body)}catch{t=null}return{status:p.status,json:t}}function oo(o){if(o&&typeof o==="object"){let r=o,c=typeof r.code==="string"?r.code:"",p=typeof r.message==="string"?r.message:"";if(c&&p)return`${c}（${p}）`;if(c)return c;if(p)return p}return String(o)}function ro(o,r){if(o&&typeof o.error==="string"&&o.error)return o.detail?`${o.error}：${o.detail}`:o.error;return`HTTP ${r}`}function Ji(){let o=document.createElement("style");o.textContent=qn,document.head.append(o),wt=x("bp-root");let r=x("bp-top"),c=x("bp-brand");c.append(j("bp-brand-mark"),j("bp-brand-title","Blueprint"));let p=x("bp-actions");Ft=w("+ 新建独立节点","bp-btn bp-btn-primary"),Sp=w("全部启动","bp-btn"),xp=w("全部停止","bp-btn"),kr=w("回收站 (0)","bp-btn"),kr.title="打开回收站",_c=j("bp-live"),_c.dataset.live="false",rp=j("bp-dot"),rp.dataset.status="idle",jt=j("bp-live-count","0"),_c.append(rp,j("bp-live-label","LIVE"),jt),p.append(Ft,Sp,xp,kr,_c),r.append(c,p),Yo=x("bp-banner"),Yo.hidden=!0;let t=x("bp-body");Io=document.createElement("aside"),Io.className="bp-detail",Io.hidden=!0;let n=x("bp-detail-head"),i=x("bp-detail-titlerow");cp=j("bp-dot"),cp.dataset.status="idle",mr=document.createElement("h2"),mr.className="bp-detail-title",bc=w("×","bp-icon-btn"),bc.title="关闭详情",bc.setAttribute("aria-label","关闭详情"),i.append(cp,mr,bc),Jt=x("bp-detail-status"),nc=x("bp-detail-error"),nc.hidden=!0,Yt=x("bp-detail-error-text"),Sc=w("重试","bp-btn bp-btn-primary bp-sm"),Sc.title="清除失败状态并重新发送节点任务",nc.append(Yt,Sc),xc=x("bp-detail-prompt");let a=x("bp-detail-model");Op=x("bp-detail-model-text","当前模型：默认模型");let f=x("bp-detail-model-row");co=document.createElement("select"),co.className="bp-input bp-model-select",co.setAttribute("aria-label","切换节点模型"),Oo=document.createElement("select"),Oo.className="bp-input bp-variant-select",Oo.setAttribute("aria-label","切换思考强度"),f.append(co,Oo),a.append(Op,f);let E=x("bp-detail-model bp-detail-agent");kp=x("bp-detail-model-text",`当前类型：${ao}`);let T=x("bp-detail-model-row");xo=document.createElement("select"),xo.className="bp-input bp-model-select",xo.setAttribute("aria-label","切换节点类型（OpenCode agent）"),T.append(xo),E.append(kp,T);let S=x("bp-detail-actions");Kr=w("运行","bp-btn bp-btn-primary bp-sm"),Ap=w("停止","bp-btn bp-sm"),Up=w("编辑","bp-btn bp-sm"),hr=w("删除节点","bp-btn bp-btn-danger bp-sm"),S.append(Kr,Ap,Up,hr),ic=x("bp-detail-edit"),ic.hidden=!0,Ro=document.createElement("input"),Ro.type="text",Ro.className="bp-input",Ro.maxLength=120,Ro.autocomplete="off",Ro.setAttribute("aria-label","节点名称"),pr=document.createElement("textarea"),pr.className="bp-textarea",pr.rows=3,pr.setAttribute("aria-label","任务描述"),Bo=x("bp-detail-edit-error"),Bo.hidden=!0;let k=x("bp-detail-actions");Rp=w("保存","bp-btn bp-btn-primary bp-sm"),hp=w("取消","bp-btn bp-sm"),k.append(Rp,hp),ic.append(cr("名称",Ro),cr("任务描述",pr),Bo,k),sr=x("bp-delete-confirm"),sr.hidden=!0;let C=document.createElement("label");C.className="bp-check",Ar=document.createElement("input"),Ar.type="checkbox",C.append(Ar,j("","同时删除 OpenCode 会话")),sr.append(C,x("bp-delete-confirm-hint","节点会进入回收站，可在回收站恢复。")),n.append(i,Jt,nc,xc,ic,a,E,S,sr),uo=x("bp-pending"),uo.hidden=!0,Uo=x("bp-messages"),fo=x("bp-liveout"),fo.hidden=!0;let u=x("bp-liveout-head");Zt=j("bp-liveout-title","实时输出"),u.append(Zt),mo=x("bp-liveout-tools"),mo.hidden=!0,Wo=document.createElement("details"),Wo.className="bp-liveout-reason",Wo.hidden=!0;let L=document.createElement("summary");L.textContent="思考过程",gr=x("bp-liveout-reason-body"),Wo.append(L,gr),Ko=x("bp-liveout-text"),fo.append(u,mo,Wo,Ko);let W=x("bp-composer");go=document.createElement("textarea"),go.className="bp-textarea",go.rows=2,go.placeholder="给这个节点发消息…（Ctrl+Enter 发送）",go.setAttribute("aria-label","发送给节点的消息"),gp=w("发送","bp-btn bp-btn-primary"),W.append(go,gp),Io.append(n,uo,Uo,fo,W),Oc=x("bp-canvas-wrap"),so=x("bp-canvas"),_r=x("bp-canvas-inner"),Qo=document.createElementNS("http://www.w3.org/2000/svg","svg"),Qo.setAttribute("class","bp-edges"),Qo.style.display="none",$o=x("bp-nodes"),_r.append(Qo,$o),so.append(_r),Lt=x("bp-zoom"),ac=w("−","bp-zoom-btn"),ac.title="缩小",ac.setAttribute("aria-label","缩小画布"),Qt=j("bp-zoom-label","100%"),fc=w("+","bp-zoom-btn"),fc.title="放大",fc.setAttribute("aria-label","放大画布"),pp=w("适应","bp-zoom-btn bp-zoom-fit"),pp.title="缩放到能看全所有节点（已能看全时重置 100%）",Lt.append(ac,Qt,fc,pp),Ec=x("bp-empty"),Ec.hidden=!0;let F=x("bp-empty-card"),eo=w("新建独立节点","bp-btn bp-btn-primary");F.append(x("bp-empty-title","画布还是空的"),x("bp-empty-sub","新建一个节点，把一句话交给一个 agent，让它开始工作。"),eo),Ec.append(F),Oc.append(so,Lt,Ec),t.append(Io,Oc),Po=x("bp-modal-backdrop"),Po.hidden=!0;let Lo=x("bp-modal");Lo.setAttribute("role","dialog"),Lo.setAttribute("aria-modal","true"),tp=x("bp-modal-title","新建节点"),tp.id="bp-modal-title",ho=document.createElement("input"),ho.type="text",ho.className="bp-input",ho.placeholder="例如：调研登录流程",ho.maxLength=120,ho.autocomplete="off",tr=document.createElement("textarea"),tr.className="bp-textarea",tr.rows=4,tr.placeholder="节点启动时会把这个任务描述发给 agent…",nr=document.createElement("select"),nr.className="bp-input",z=document.createElement("select"),z.className="bp-input",z.setAttribute("aria-label","节点类型（OpenCode agent）"),l=document.createElement("select"),l.className="bp-input",l.setAttribute("aria-label","模型"),Co=document.createElement("select"),Co.className="bp-input",Co.setAttribute("aria-label","思考强度"),Co.disabled=!0,Ur=x("bp-modal-error"),Ur.hidden=!0;let ir=x("bp-modal-actions");Bt=w("取消","bp-btn"),hc=w("创建","bp-btn bp-btn-primary"),ir.append(Bt,hc),Lo.append(tp,cr("名称",ho),cr("任务描述",tr),cr("父节点",nr),cr("节点类型",z),cr("模型",l),cr("思考强度",Co),Ur,ir),Po.append(Lo),Ho=x("bp-modal-backdrop"),Ho.hidden=!0;let zo=x("bp-modal bp-trash-modal");zo.setAttribute("role","dialog"),zo.setAttribute("aria-modal","true");let lo=x("bp-trash-head");lo.append(x("bp-modal-title","回收站")),Tc=w("×","bp-icon-btn"),Tc.title="关闭回收站",Tc.setAttribute("aria-label","关闭回收站"),lo.append(Tc),Dr=x("bp-trash-list");let or=x("bp-trash-foot"),Mr=x("bp-trash-foot-row"),Xo=document.createElement("label");Xo.className="bp-check",zr=document.createElement("input"),zr.type="checkbox",Xo.append(zr,j("","同时删除 OpenCode 会话")),Cp=w("清空回收站","bp-btn bp-btn-danger bp-sm"),Mr.append(Xo,Cp),or.append(Mr,x("bp-delete-confirm-hint","「彻底删除」和「清空回收站」会遵循这个勾选项；「恢复」不受影响。")),zo.append(lo,Dr,or),Ho.append(zo),wt.append(r,Yo,t,Po,Ho),ji.replaceChildren(wt),Yi(eo)}function Yi(o){Ft.addEventListener("click",Tb),o.addEventListener("click",Tb),Sp.addEventListener("click",()=>void fb("start-all")),xp.addEventListener("click",()=>void fb("stop-all")),bc.addEventListener("click",()=>Ip()),Kr.addEventListener("click",()=>{if(G)tc(G,"run")}),Sc.addEventListener("click",()=>{if(G)tc(G,"run")}),Ap.addEventListener("click",()=>{if(G)tc(G,"stop")}),Up.addEventListener("click",Ga),Rp.addEventListener("click",()=>void Vt()),hp.addEventListener("click",yt),Ro.addEventListener("keydown",(r)=>{if(r.key==="Enter")r.preventDefault(),Vt();else if(r.key==="Escape")r.preventDefault(),yt()}),pr.addEventListener("keydown",(r)=>{if(r.key==="Enter"&&(r.ctrlKey||r.metaKey))r.preventDefault(),Vt();else if(r.key==="Escape")r.preventDefault(),yt()}),hr.addEventListener("click",Ia),Ar.addEventListener("change",()=>Ma()),kr.addEventListener("click",ua),Tc.addEventListener("click",Dt),Cp.addEventListener("click",()=>void La()),Ho.addEventListener("mousedown",(r)=>{if(r.target===Ho)Dt()}),gp.addEventListener("click",()=>void Eb()),go.addEventListener("keydown",(r)=>{if(r.key==="Enter"&&(r.ctrlKey||r.metaKey))r.preventDefault(),Eb()}),$o.addEventListener("click",(r)=>{if(Tr){Tr=!1,r.stopPropagation();return}let c=r.target;if(!c)return;let t=c.closest("[data-node-id]")?.dataset.nodeId;if(!t)return;let n=c.closest("[data-action]");if(n){let i=n.dataset.action;if(i==="run")tc(t,"run");else if(i==="stop")tc(t,"stop");return}et(t)}),$o.addEventListener("keydown",(r)=>{if(r.key!=="Enter"&&r.key!==" ")return;let c=r.target;if(!c||c.closest("[data-action]"))return;let t=c.closest("[data-node-id]")?.dataset.nodeId;if(!t)return;r.preventDefault(),et(t)}),so.addEventListener("click",(r)=>{if(Tr){Tr=!1;return}if(r.target===so||r.target===_r||r.target===$o)Ip()}),qi(),ac.addEventListener("click",()=>{let r=so.getBoundingClientRect();Xt(J-vn,r.width/2,r.height/2)}),fc.addEventListener("click",()=>{let r=so.getBoundingClientRect();Xt(J+vn,r.width/2,r.height/2)}),pp.addEventListener("click",()=>Qi()),so.addEventListener("wheel",(r)=>{r.preventDefault();let c=so.getBoundingClientRect();Xt(J*(r.deltaY>0?0.9:1.1),r.clientX-c.left,r.clientY-c.top)},{passive:!1}),co.addEventListener("change",()=>{Cb(""),bb()}),Oo.addEventListener("change",()=>void bb()),xo.addEventListener("change",()=>void Ea()),l.addEventListener("change",()=>gb()),Bt.addEventListener("click",_p),hc.addEventListener("click",()=>void Ht()),Po.addEventListener("mousedown",(r)=>{if(r.target===Po)_p()}),ho.addEventListener("keydown",(r)=>{if(r.key==="Enter")r.preventDefault(),Ht()}),tr.addEventListener("keydown",(r)=>{if(r.key==="Enter"&&(r.ctrlKey||r.metaKey))r.preventDefault(),Ht()}),document.addEventListener("keydown",(r)=>{if(r.key==="Escape"&&!Po.hidden)r.preventDefault(),_p();else if(r.key==="Escape"&&!Ho.hidden)r.preventDefault(),Dt()})}function qt(){let o=fp??Ep?.text??null,r=fp?"error":Ep?.kind??"error";if(!o){Yo.hidden=!0,Yo.textContent="",delete Yo.dataset.kind;return}Yo.hidden=!1,Yo.textContent=o,Yo.dataset.kind=r}function kc(o){if(fp===o)return;fp=o,qt()}function P(o,r="error",c=6000){Ep={text:o,kind:r},qt(),window.clearTimeout(pb),pb=window.setTimeout(()=>{Ep=null,qt()},c)}async function Eo(){if(!np||Nt)return;Nt=!0;try{let o;try{o=await e("GET","/state")}catch(r){kc(`服务不可用：${oo(r)}`);return}if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.nodes))kc(null),lr({nodes:o.json.nodes,liveCount:typeof o.json.liveCount==="number"?o.json.liveCount:0,...typeof o.json.trashCount==="number"?{trashCount:o.json.trashCount}:{}});else{let r=o.json??{};if(kc(`读取状态失败：${ro(r,o.status)}`),Array.isArray(r.nodes))lr({nodes:r.nodes,liveCount:typeof r.liveCount==="number"?r.liveCount:0,...typeof(o.json??{}).trashCount==="number"?{trashCount:o.json.trashCount}:{}})}if(G){await Gp(G);let r=D?.nodes.find((c)=>c.id===G);if(r&&(r.pendingCount??0)>0)await sa(G);else Ta()}}finally{Nt=!1}}function lr(o){if(D=o,jt.textContent=String(o.liveCount),_c.dataset.live=o.liveCount>0?"true":"false",rp.dataset.status=o.liveCount>0?"running":"idle",typeof o.trashCount==="number")p_=o.trashCount,Xb();if(G&&!o.nodes.some((c)=>c.id===G))Ip();let r=o.nodes.length>0;Ec.hidden=r,$o.hidden=!r,Qo.style.display=r?"":"none",Zi(o),wo(),Y()}function __(o){let r=new Map(o.map((E)=>[E.id,E])),c=[...o].sort((E,T)=>E.createdAt-T.createdAt),p=new Map,t=(E,T)=>{let S=p.get(E.id);if(S!==void 0)return S;let k=0;if(E.parentId&&r.has(E.parentId)&&!T.has(E.id))T.add(E.id),k=1+t(r.get(E.parentId),T);return p.set(E.id,k),k},n=new Map,i=new Map,a=0,f=0;for(let E of c){let T=t(E,new Set),S=n.get(T)??0;n.set(T,S+1);let k=Go+S*Ki,C=Go+T*zi;i.set(E.id,{x:k,y:C,depth:T}),a=Math.max(a,k+Uc),f=Math.max(f,C+dp)}return{placed:i,width:a?a+Go:0,height:f?f+Go:0}}function xb(o,r){let c=Kt.get(o.id);if(c)return c;let p=o.position;if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y))return{x:p.x,y:p.y};let t=r.get(o.id);return t?{x:t.x,y:t.y}:{x:Go,y:Go}}function Zi(o){if(po)return;let{placed:r}=__(o.nodes);Zo=new Map(o.nodes.map((a)=>[a.id,xb(a,r)]));let c=JSON.stringify(o.nodes.map((a)=>{let f=Zo.get(a.id)??{x:Go,y:Go};return[a.id,a.title,a.prompt,a.parentId,a.status,a.pendingCount??0,a.waitingReason??null,a.agent??ao,a.error??null,Math.round(f.x),Math.round(f.y)]}));if(c===cb)return;cb=c;let p=0,t=0;for(let a of Zo.values())p=Math.max(p,a.x+Uc),t=Math.max(t,a.y+dp);let n=Math.max(p+Go,1),i=Math.max(t+Go,1);_r.style.width=`${n}px`,_r.style.height=`${i}px`,Qo.setAttribute("width",String(n)),Qo.setAttribute("height",String(i)),Qo.setAttribute("viewBox",`0 0 ${n} ${i}`),vt(o,Zo),$o.replaceChildren();for(let a of o.nodes){let f=Zo.get(a.id);if(!f)continue;$o.append(oa(a,f.x,f.y))}}function vt(o,r){let p=new Map(o.nodes.map((n)=>[n.id,n])),t=[];for(let n of o.nodes){if(!n.parentId)continue;let i=r.get(n.parentId),a=r.get(n.id);if(!i||!a)continue;let f=i.x+Uc/2,E=i.y+dp,T=a.x+Uc/2,S=a.y,k=E+(S-E)/2,C=document.createElementNS("http://www.w3.org/2000/svg","path");C.setAttribute("d",`M ${f} ${E} V ${k} H ${T} V ${S}`);let u=n.status==="running"||p.get(n.parentId)?.status==="running";C.setAttribute("class",u?"bp-edge bp-edge-live":"bp-edge"),t.push(C)}Qo.replaceChildren(...t)}function gc(){_r.style.transform=`translate(${qo}px, ${vo}px) scale(${J})`,Qt.textContent=`${Math.round(J*100)}%`}function Xt(o,r,c){let p=Math.min(sb,Math.max(r_,o));if(Math.abs(p-J)<0.0001)return;let t=(r-qo)/J,n=(c-vo)/J;J=p,qo=r-t*J,vo=c-n*J,gc(),Mp()}function Qi(){let o=D?.nodes??[];if(o.length===0){qo=0,vo=0,J=1,gc(),Mp();return}let{placed:r}=__(o),c=1/0,p=1/0,t=-1/0,n=-1/0;for(let S of o){let k=xb(S,r);c=Math.min(c,k.x),p=Math.min(p,k.y),t=Math.max(t,k.x+Uc),n=Math.max(n,k.y+dp)}let i=t-c,a=n-p,f=so.getBoundingClientRect(),E=Math.max(f.width-Go*2,50),T=Math.max(f.height-Go*2,50);if(i<=E&&a<=T)J=1;else J=Math.min(1,Math.max(r_,Math.min(E/i,T/a)));qo=(f.width-i*J)/2-c*J,vo=(f.height-a*J)/2-p*J,gc(),Mp()}async function Mp(){try{await Wr.storage.set(Sb,{x:Math.round(qo),y:Math.round(vo),zoom:Math.round(J*1000)/1000})}catch{}}async function Bi(){try{let o=await Wr.storage.get(Sb);if(!o||typeof o!=="object")return;let r=typeof o.x==="number"&&Number.isFinite(o.x)?o.x:0,c=typeof o.y==="number"&&Number.isFinite(o.y)?o.y:0,p=typeof o.zoom==="number"&&Number.isFinite(o.zoom)?o.zoom:1;qo=r,vo=c,J=Math.min(sb,Math.max(r_,p)),gc()}catch{}}function Ob(){Oc.classList.add("bp-interacting")}function nb(){Oc.classList.remove("bp-interacting"),so.classList.remove("bp-panning")}function qi(){so.addEventListener("pointerdown",(r)=>{if(r.button!==0)return;Tr=!1;let c=r.target;if(!c)return;let p=c.closest("[data-node-id]");if(p){if(c.closest(".bp-node-head")&&p.dataset.nodeId)vi(p,p.dataset.nodeId,r);return}if(c===so||c===_r||c===$o)Ao={pointerId:r.pointerId,startClientX:r.clientX,startClientY:r.clientY,originViewX:qo,originViewY:vo,moved:!1},so.classList.add("bp-panning"),Ob()}),window.addEventListener("pointermove",(r)=>{if(po){let c=(r.clientX-po.startClientX)/J,p=(r.clientY-po.startClientY)/J;if(!po.moved&&Math.hypot(c,p)<en)return;po.moved=!0;let t=Math.round(po.originX+c),n=Math.round(po.originY+p),i={x:t,y:n};if(Kt.set(po.id,i),Zo.set(po.id,i),po.card.style.left=`${t}px`,po.card.style.top=`${n}px`,D)vt(D,Zo);return}if(Ao){let c=r.clientX-Ao.startClientX,p=r.clientY-Ao.startClientY;if(!Ao.moved&&Math.hypot(c,p)<en)return;Ao.moved=!0,qo=Ao.originViewX+c,vo=Ao.originViewY+p,gc()}});let o=(r)=>{if(po&&po.pointerId===r.pointerId){let c=po;if(po=null,c.card.classList.remove("bp-dragging"),nb(),c.moved){Tr=!0;let p=Kt.get(c.id);if(p&&D)vt(D,Zo),ei(c.id,p)}return}if(Ao&&Ao.pointerId===r.pointerId){let c=Ao;if(Ao=null,nb(),c.moved)Tr=!0,Mp()}};window.addEventListener("pointerup",o),window.addEventListener("pointercancel",o)}function vi(o,r,c){let p=Zo.get(r);if(!p)return;po={id:r,card:o,pointerId:c.pointerId,startClientX:c.clientX,startClientY:c.clientY,originX:p.x,originY:p.y,moved:!1},o.classList.add("bp-dragging"),Ob()}async function ei(o,r){try{let c=await e("PATCH",`/nodes/${encodeURIComponent(o)}`,{position:r});if(c.status<200||c.status>=300)P(`节点位置保存失败：${ro(c.json,c.status)}（画布上保留新位置）`)}catch(c){P(`节点位置保存失败：${oo(c)}（画布上保留新位置）`)}}function oa(o,r,c){let p=x("bp-node");if(p.dataset.nodeId=o.id,p.dataset.status=o.status,p.style.left=`${r}px`,p.style.top=`${c}px`,p.tabIndex=0,o.id===G)p.classList.add("bp-selected");let t=x("bp-node-head"),n=j("bp-dot");n.dataset.status=o.status;let i=j("bp-node-title",o.title);i.title=o.title;let a=o.agent||ao,f=j("bp-agent-badge",`[${a}]`);if(f.title=`节点类型：${Mb(a)}`,t.append(n,i,f),o.status==="waiting"){let W=j("bp-wait-badge",`待批准 ${o.pendingCount??0}`);W.title=o.waitingReason?`等待：${o.waitingReason}`:"等待批准或表单答复",t.append(W)}let E=kb(o),T=x("bp-node-status",E);if(o.status==="error"&&o.error)T.title=o.error;let S=o.prompt.replace(/\s+/g," ").trim(),k=x("bp-node-prompt",S||"（无任务描述）");k.title=o.prompt.trim();let C=x("bp-node-actions"),u=w(o.status==="error"?"重试":"运行","bp-mini bp-mini-run");u.dataset.action="run";let L=w("停止","bp-mini bp-mini-stop");return L.dataset.action="stop",C.append(u,L),p.append(t,T,k,C),p}function kb(o){if(o.status==="waiting"){let r=o.pendingCount??0,c=o.waitingReason?` · ${o.waitingReason}`:"";return`${ob.waiting}${r>0?` (${r})`:""}${c}`}return ob[o.status]??o.status}function Y(){let o=new Map((D?.nodes??[]).map((S)=>[S.id,S]));for(let S of $o.querySelectorAll(".bp-node")){let k=S.dataset.nodeId??"",C=o.get(k),u=C?.status==="running",L=C?.status==="waiting",W=S.querySelector('[data-action="run"]'),F=S.querySelector('[data-action="stop"]');if(W)W.textContent=C?.status==="error"?"重试":"运行",W.disabled=u||d.has(`run:${k}`),W.title=L?rb:C?.status==="error"&&C.error?C.error:"";if(F)F.disabled=!u||d.has(`stop:${k}`)}let r=G?o.get(G):void 0,c=r?.status==="running",p=r?.status==="waiting",t=r?Mo===r.id:!1,n=r?d.has(`edit:${r.id}`):!1;Kr.textContent=r?.status==="error"?"重试":"运行",Kr.disabled=!r||c||d.has(`run:${G}`),Kr.title=p?rb:r?.status==="error"?"清除失败状态并重新发送节点任务":"",Sc.disabled=!r||d.has(`run:${G??""}`),Ap.disabled=!r||!c||d.has(`stop:${G}`),Up.disabled=!r||t||n,hr.disabled=!r||d.has(`del:${G}`),Rp.disabled=!t||n,hp.disabled=n,gp.disabled=!r||d.has("say");let i=r?d.has(`model:${r.id}`):!1,a=Array.isArray(to)&&to.length>0,f=jr(Fr(co.value));co.disabled=!r||i||!a,Oo.disabled=!r||i||!f||f.variants.length===0;let E=r?d.has(`agent:${r.id}`):!1;xo.disabled=!r||E||!Array.isArray(B)||B.length===0;let T=d.has("start-all")||d.has("stop-all");Sp.disabled=T,xp.disabled=T}function Ab(){for(let o of $o.querySelectorAll(".bp-node"))o.classList.toggle("bp-selected",o.dataset.nodeId===G)}function et(o){if(G===o)return;Cr(),a_(),G=o,ip="",ap=null,go.value="",n_(),i_(),Io.hidden=!1,Uo.replaceChildren(x("bp-msg-empty","加载消息中…")),Ab(),wo(),Y(),Gp(o)}function Ip(){if(G===null&&Io.hidden)return;Cr(),a_(),G=null,ip="",ap=null,go.value="",n_(),i_(),Io.hidden=!0,Uo.replaceChildren(),Ab(),Y()}function wo(){let o=D?.nodes.find((n)=>n.id===G);if(!o){if(!G)Io.hidden=!0;return}Io.hidden=!1,cp.dataset.status=o.status,mr.textContent=o.title,mr.title=o.title,Jt.textContent=kb(o);let r=o.status==="error";if(nc.hidden=!r,r)Yt.textContent=o.error||"节点执行失败";let c=o.prompt.trim();xc.textContent=c||"（无任务描述）",xc.classList.toggle("bp-placeholder",!c);let p=Mo===o.id;if(!p&&Mo!==null)a_();if(mr.hidden=p,xc.hidden=p,ic.hidden=!p,p)sc();if(No&&No.nodeId!==o.id)Cr();let t=wb(o.id);if(hr.textContent=t?"再点一次确认删除":"删除节点",sr.hidden=!t,No!==null&&!t)Cr();if(_a(o),fa(o),Pb(o)){if(Rr!==o.id)i_()}else{let n=op==="running"||op==="waiting";if(Or||Rr===o.id){if($b(),n)Gp(o.id)}}op=o.status,Y()}function o_(o){return JSON.stringify([o.providerID,o.id])}function jr(o){if(!o||!Array.isArray(to))return null;return to.find((r)=>r.providerID===o.providerID&&r.id===o.id)??null}function Ub(o){return`${o.providerID} / ${o.name||o.id}`}function ra(o){if(!o)return"默认模型";let r=jr(o),c=r?r.name||r.id:o.id;return o.variant?`${c} · ${o.variant}`:c}function Fr(o){if(!o)return null;try{let r=JSON.parse(o);if(Array.isArray(r)&&typeof r[0]==="string"&&typeof r[1]==="string")return{providerID:r[0],id:r[1]}}catch{}return null}async function Rb(o=!1){if(ut)return;if(zt&&!o)return;ut=!0;try{let r=await e("GET","/models");if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.models))to=r.json.models,zt=!0,Sr=null;else to=null,Sr=ro(r.json??{},r.status)}catch(r){to=null,Sr=oo(r)}finally{if(ut=!1,!Po.hidden)hb();if(!Io.hidden)wo()}}function hb(){if(!l)return;let o=l.value;l.replaceChildren();let r=document.createElement("option");if(r.value="",Array.isArray(to)){r.textContent="默认（跟随 OpenCode）",l.disabled=!1,l.append(r);for(let c of to){let p=document.createElement("option");p.value=o_(c),p.textContent=Ub(c),p.title=`${c.providerID}/${c.id}`,l.append(p)}if(l.value=o,l.value!==o)l.value=""}else if(Sr!==null)r.textContent="模型列表加载失败（将使用默认模型）",l.disabled=!0,l.append(r),l.value="";else r.textContent="加载模型列表中…",l.disabled=!0,l.append(r),l.value="";gb()}function gb(){if(!Co)return;let o=Fr(l.value),r=jr(o),c=r&&Array.isArray(r.variants)?r.variants:[];Co.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="默认",Co.append(p);for(let t of c){let n=document.createElement("option");n.value=t.id,n.textContent=t.id,Co.append(n)}Co.value="",Co.disabled=!o||!r||c.length===0}function ca(){l.value="",hb()}function pa(){let o=Fr(l.value);if(!o)return null;let r=Co.value||void 0;return r?{...o,variant:r}:o}function ta(o){return JSON.stringify([o.id,o.model??null,Array.isArray(to)?to.map((r)=>[r.providerID,r.id,r.name,r.variants.map((c)=>c.id).join("|")]):null,Sr])}function Cb(o){let r=jr(Fr(co.value)),c=r&&Array.isArray(r.variants)?r.variants:[];Oo.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="默认",Oo.append(p);for(let t of c){let n=document.createElement("option");n.value=t.id,n.textContent=t.id,Oo.append(n)}if(o&&!c.some((t)=>t.id===o)){let t=document.createElement("option");t.value=o,t.textContent=o,Oo.append(t)}Oo.value=o}function _a(o){let r=o.model??null;if(Op.textContent=`当前模型：${ra(r)}`,Op.title=r?`${r.providerID}/${r.id}${r.variant?" · "+r.variant:""}`:"跟随 OpenCode 默认模型",d.has(`model:${o.id}`))return;let c=ta(o),p=r?o_(r):"",t=r?.variant??"";if(c!==tb){tb=c,co.replaceChildren();let f=document.createElement("option");if(f.value="",f.textContent=Array.isArray(to)?"默认模型":Sr!==null?"模型列表加载失败":"默认模型（加载中…）",co.append(f),Array.isArray(to))for(let E of to){let T=document.createElement("option");T.value=o_(E),T.textContent=Ub(E),T.title=`${E.providerID}/${E.id}`,co.append(T)}if(r&&!jr(r)){let E=document.createElement("option");E.value=p,E.textContent=`${r.providerID} / ${r.id}`,co.append(E)}if(co.value=p,co.value!==p)co.value="";Cb(t)}let n=d.has(`model:${o.id}`),i=jr(Fr(co.value)),a=i&&Array.isArray(i.variants)?i.variants:[];co.disabled=!Array.isArray(to)||to.length===0||n,Oo.disabled=n||!i||a.length===0}function na(){let o=Fr(co.value);if(!o)return null;let r=Oo.value||void 0;return r?{...o,variant:r}:o}async function bb(){let o=G;if(!o)return;let r=`model:${o}`;if(d.has(r))return;if(!Array.isArray(to)){P("模型列表尚未加载，无法切换模型","error"),wo();return}let c=na();d.add(r),Y();try{let p=await e("POST",`/nodes/${encodeURIComponent(o)}/model`,{model:c});if(p.status>=200&&p.status<300){let t=p.json?.node;if(t&&t.id===o&&D){let n=D.nodes.map((i)=>i.id===o?{...i,model:t.model??null}:i);lr({nodes:n,liveCount:D.liveCount})}Eo()}else P(`切换模型失败：${ro(p.json??{},p.status)}`,"error")}catch(p){P(`切换模型失败：${oo(p)}`,"error")}finally{d.delete(r),wo(),Y()}}function Mb(o){let r=Array.isArray(B)?B.find((c)=>c.id===o):null;if(r&&r.name&&r.name!==o)return`${r.name} (${o})`;return o}function Ib(o){return o.name&&o.name!==o.id?`${o.name} (${o.id})`:o.id}async function db(o=!1){if(Pt)return;if(lt&&!o)return;Pt=!0;try{let r=await e("GET","/agents");if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.agents))B=r.json.agents,lt=!0,xr=null;else B=null,xr=ro(r.json??{},r.status)}catch(r){B=null,xr=oo(r)}finally{if(Pt=!1,!Po.hidden)Gb();if(!Io.hidden)wo()}}function Gb(){if(!z)return;let o=z.value;if(z.replaceChildren(),Array.isArray(B)&&B.length>0){z.disabled=!1;for(let c of B){let p=document.createElement("option");p.value=c.id,p.textContent=Ib(c),p.title=`节点类型（OpenCode agent）：${c.id}`,z.append(p)}let r=o||ao;if(z.value=r,z.value!==r){if(z.value=ao,z.value!==ao)z.value=B[0]?.id??""}}else if(xr!==null){let r=document.createElement("option");r.value=ao,r.textContent="agent 列表加载失败（将使用 build）",z.disabled=!0,z.append(r),z.value=ao}else{let r=document.createElement("option");r.value=ao,r.textContent="加载节点类型中…",z.disabled=!0,z.append(r),z.value=ao}}function ba(){z.value=ao,Gb(),z.value=ao}function ia(){return z.value||ao}function aa(o){return JSON.stringify([o.id,o.agent??ao,Array.isArray(B)?B.map((r)=>[r.id,r.name]):null,xr])}function fa(o){let r=o.agent||ao;if(kp.textContent=`当前类型：${Mb(r)}`,kp.title=`节点类型（OpenCode agent）：${r}`,d.has(`agent:${o.id}`))return;let c=aa(o);if(c!==_b){if(_b=c,xo.replaceChildren(),Array.isArray(B))for(let t of B){let n=document.createElement("option");n.value=t.id,n.textContent=Ib(t),n.title=`节点类型（OpenCode agent）：${t.id}`,xo.append(n)}if(!Array.isArray(B)||!B.some((t)=>t.id===r)){let t=document.createElement("option");t.value=r,t.textContent=xr!==null&&!Array.isArray(B)?`${r}（类型列表加载失败）`:r,xo.append(t)}}if(xo.value!==r)xo.value=r;let p=d.has(`agent:${o.id}`);xo.disabled=p||!Array.isArray(B)||B.length===0}async function Ea(){let o=G;if(!o)return;let r=`agent:${o}`;if(d.has(r))return;if(!Array.isArray(B)){P("节点类型列表尚未加载，无法切换","error"),wo();return}let c=xo.value;d.add(r),Y();try{let p=await e("POST",`/nodes/${encodeURIComponent(o)}/agent`,{agent:c});if(p.status>=200&&p.status<300){let t=p.json?.node;if(t&&t.id===o&&D){let n=D.nodes.map((i)=>i.id===o?{...i,agent:t.agent??c}:i);lr({nodes:n,liveCount:D.liveCount})}Eo()}else P(`切换节点类型失败：${ro(p.json??{},p.status)}`,"error")}catch(p){P(`切换节点类型失败：${oo(p)}`,"error")}finally{d.delete(r),wo(),Y()}}function n_(){if(Do=[],t_=null,Tp="",Rc.clear(),uo)uo.replaceChildren(),uo.hidden=!0}function Ta(){if(Do.length===0&&Tp===""&&t_===null)return;n_()}async function sa(o){let r;try{r=await e("GET",`/nodes/${encodeURIComponent(o)}/pending`)}catch(c){kc(`服务不可用：${oo(c)}`);return}if(G!==o)return;if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.pending))Do=r.json.pending,t_=o,Nb();else if(r.status!==404)P(`读取待办失败：${ro(r.json??{},r.status)}`,"error")}function Nb(){let o=JSON.stringify(Do);if(o===Tp)return;if(Tp=o,uo.replaceChildren(),uo.hidden=Do.length===0,Do.length===0)return;uo.append(x("bp-pending-title",`待处理（${Do.length}）`));for(let r of Do)uo.append(r.kind==="permission"?Sa(r):Aa(r))}function Sa(o){let r=x("bp-pending-card");r.dataset.pendingKind="permission",r.dataset.pendingId=o.id;let c=x("bp-pending-head");if(c.append(j("bp-pending-kind","权限请求"),j("bp-pending-action",o.action||"unknown")),r.append(c),o.message)r.append(x("bp-pending-msg",o.message));let p=Array.isArray(o.resources)?o.resources:[];if(p.length>0){let f=x("bp-pending-resources");for(let E of p)f.append(x("bp-pending-resource",String(E)));r.append(f)}let t=x("bp-pending-actions"),n=w("批准 (once)","bp-btn bp-btn-primary bp-sm");n.addEventListener("click",()=>void Ac(o,{decision:"once"}));let i=w("总是允许 (always)","bp-btn bp-sm");i.addEventListener("click",()=>void Ac(o,{decision:"always"}));let a=w("拒绝 (reject)","bp-btn bp-btn-danger bp-sm");return a.addEventListener("click",()=>void Ac(o,{decision:"reject"})),t.append(n,i,a),r.append(t),r}function ib(o){if(o===void 0||o===null)return"";if(Array.isArray(o))return o.map(String).join(",");return String(o)}function b_(o,r){if(o.hidden)return!1;if(!Array.isArray(o.when)||o.when.length===0)return!0;for(let c of o.when){if(!c||typeof c.key!=="string")continue;let p=ib(r[c.key])===ib(c.value);if(c.op==="eq"&&!p)return!1;if(c.op==="neq"&&p)return!1}return!0}function ub(o){let r={};for(let c of o)r[c.field.key]=c.read();return r}function xa(o,r){if(o.type==="boolean")return r.checked;if(o.type==="multiselect")return Array.from(r.selectedOptions).map((p)=>p.value);return r.value}function Oa(o,r,c,p){let t=x("bp-form-field");t.dataset.fieldKey=r.key;let n=r.title||r.key,i=c[r.key]!==void 0?c[r.key]:r.default;if(r.type==="external"){if(t.append(x("bp-form-label",`${n}（外部内容，无需填写）`)),r.description)t.append(x("bp-form-desc",r.description));if(typeof r.url==="string"&&r.url){let T=document.createElement("a");T.href=r.url,T.target="_blank",T.rel="noreferrer",T.textContent=r.url,T.className="bp-form-link",t.append(T)}return null}let a;if(r.type==="boolean"){let T=document.createElement("label");T.className="bp-form-check";let S=document.createElement("input");if(S.type="checkbox",S.checked=i===!0,T.append(S,j("",n)),t.append(T),r.description)t.append(x("bp-form-desc",r.description));a=S}else{let T=document.createElement("label");if(T.className="bp-form-label",T.textContent=`${n}${r.required?" *":""}`,t.append(T),r.type==="string"&&Array.isArray(r.options)&&r.options.length>0){let S=document.createElement("select");S.className="bp-input";let k=document.createElement("option");k.value="",k.textContent=r.required?"请选择…":"（不填写）",S.append(k);for(let u of r.options){let L=document.createElement("option");if(L.value=String(u.value),L.textContent=u.label||u.value,u.description)L.title=u.description;S.append(L)}let C=typeof i==="string"?i:"";if(S.value=C,S.value!==C)S.value="";a=S}else if(r.type==="multiselect"){let S=document.createElement("select");S.className="bp-input",S.multiple=!0;let k=Array.isArray(r.options)?r.options:[];S.size=Math.min(Math.max(k.length,2),5);let C=new Set(Array.isArray(i)?i.map(String):[]);for(let u of k){let L=document.createElement("option");if(L.value=String(u.value),L.textContent=u.label||u.value,u.description)L.title=u.description;L.selected=C.has(String(u.value)),S.append(L)}a=S}else if(r.type==="number"||r.type==="integer"){let S=document.createElement("input");if(S.type="number",S.className="bp-input",S.step=r.type==="integer"?"1":"any",typeof r.minimum==="number")S.min=String(r.minimum);if(typeof r.maximum==="number")S.max=String(r.maximum);S.value=typeof i==="number"||typeof i==="string"?String(i):"",a=S}else{let S=document.createElement("input");if(S.type=r.format==="email"?"email":r.format==="uri"?"url":r.format==="date"?"date":r.format==="date-time"?"datetime-local":"text",S.className="bp-input",r.placeholder)S.placeholder=r.placeholder;if(typeof r.minLength==="number")S.minLength=r.minLength;if(typeof r.maxLength==="number")S.maxLength=r.maxLength;S.value=typeof i==="string"?i:"",a=S}if(t.append(a),r.description)t.append(x("bp-form-desc",r.description))}let f;f={field:r,wrap:t,read:()=>xa(r,a)};let E=()=>{let T=Rc.get(o)??{};T[r.key]=f.read(),Rc.set(o,T);let S={};for(let k of p)S[k.field.key]=k.read();S[r.key]=f.read();for(let k of p)k.wrap.hidden=!b_(k.field,S)};return a.addEventListener("input",E),a.addEventListener("change",E),p.push(f),f}function ka(o){let r={},c=ub(o);for(let p of o){let t=p.field;if(!b_(t,c))continue;let n=t.title||t.key,i=c[t.key];if(t.type==="string"){let a=typeof i==="string"?i:i===void 0||i===null?"":String(i);if(a===""){if(t.required)return{answer:r,error:`请填写「${n}」`};continue}r[t.key]=a}else if(t.type==="number"||t.type==="integer"){let a=typeof i==="string"?i.trim():i===void 0||i===null?"":String(i);if(a===""){if(t.required)return{answer:r,error:`请填写「${n}」`};continue}let f=Number(a);if(!Number.isFinite(f))return{answer:r,error:`「${n}」必须是数字`};if(t.type==="integer"&&!Number.isInteger(f))return{answer:r,error:`「${n}」必须是整数`};r[t.key]=f}else if(t.type==="boolean")r[t.key]=i===!0;else if(t.type==="multiselect"){let a=Array.isArray(i)?i.map(String):[];if(a.length===0){if(t.required)return{answer:r,error:`请至少选择一项「${n}」`};continue}r[t.key]=a}else if(typeof i==="string"&&i!=="")r[t.key]=i;else if(t.required)return{answer:r,error:`请填写「${n}」`}}return{answer:r}}function Aa(o){let r=o.form??{id:o.id,title:o.title??"",fields:[]},c=r.title||o.title||o.id,p=x("bp-pending-card");p.dataset.pendingKind="form",p.dataset.pendingId=o.id;let t=x("bp-pending-head");t.append(j("bp-pending-kind","表单"),j("bp-pending-action",c)),p.append(t);let n=Rc.get(o.id)??{},i=[],a=x("bp-form-fields"),f=Array.isArray(r.fields)?r.fields:[];for(let C of f){if(!C||typeof C.key!=="string"||C.hidden)continue;let u=Oa(o.id,C,n,i);if(u)a.append(u.wrap)}if(i.length===0)a.append(x("bp-form-desc","这个表单没有可填写的字段，可直接提交。"));let E=ub(i);for(let C of i)C.wrap.hidden=!b_(C.field,E);p.append(a);let T=x("bp-pending-actions"),S=w("提交","bp-btn bp-btn-primary bp-sm");S.addEventListener("click",()=>{let C=ka(i);if(C.error){P(`表单「${c}」：${C.error}`,"error");return}Ac(o,{body:{answer:C.answer}})});let k=w("取消表单","bp-btn bp-sm");return k.addEventListener("click",()=>void Ac(o,{cancel:!0})),T.append(S,k),p.append(T),p}function Ua(o,r){for(let c of uo.querySelectorAll(".bp-pending-card"))if(c.dataset.pendingKind===o&&c.dataset.pendingId===r)return c;return null}function ab(o,r,c){let p=Ua(o,r);if(!p)return;for(let t of p.querySelectorAll("button, input, select"))t.disabled=c;p.classList.toggle("bp-pending-busy",c)}async function Ac(o,r){let c=G;if(!c)return;let p=`reply:${o.kind}:${o.id}`;if(d.has(p))return;d.add(p),ab(o.kind,o.id,!0);let t={kind:o.kind,id:o.id,...r};try{let n=await e("POST",`/nodes/${encodeURIComponent(c)}/reply`,t);if(n.status>=200&&n.status<300){if(G===c){if(Do=Do.filter((a)=>!(a.kind===o.kind&&a.id===o.id)),Rc.delete(o.id),Nb(),D?.nodes.find((a)=>a.id===c))wo()}Eo()}else P(`提交失败：${ro(n.json??{},n.status)}`,"error")}catch(n){P(`提交失败：${oo(n)}`,"error")}finally{d.delete(p),ab(o.kind,o.id,!1),Y()}}function Pb(o){return o.status==="running"||o.status==="waiting"||(o.pendingCount??0)>0}function i_(){if(Or=null,Rr=null,sp="",op=null,fo)fo.hidden=!0,fo.scrollTop=0;if(mo)mo.replaceChildren();if(Ko)Ko.textContent="",Ko.classList.remove("bp-placeholder-text");if(gr)gr.textContent="";if(Wo)Wo.hidden=!0}function $b(){if(Or=null,Rr=null,sp="",fo)fo.hidden=!0;if(mo)mo.replaceChildren();if(Ko)Ko.textContent="",Ko.classList.remove("bp-placeholder-text");if(gr)gr.textContent="";if(Wo)Wo.hidden=!0}async function Ra(){if(!np||$t)return;let o=G;if(!o)return;let r=D?.nodes.find((c)=>c.id===o);if(!r||!Pb(r)){if(Or||Rr)$b();return}$t=!0;try{let c;try{c=await e("GET",`/nodes/${encodeURIComponent(o)}/live`)}catch{return}if(G!==o)return;if(c.status>=200&&c.status<300&&c.json&&typeof c.json==="object"){if(Or=c.json,Rr=o,ha(),Or.status==="idle"&&r.status!=="idle")Eo()}}finally{$t=!1}}function ha(){let o=Or,r=Rr;if(!o||!r||G!==r)return;let c=o.current??{text:"",reasoning:"",tools:[]},p=Array.isArray(c.tools)?c.tools:[],t=typeof c.text==="string"?c.text:"",n=typeof c.reasoning==="string"?c.reasoning:"",i=typeof o.status==="string"?o.status:"";fo.hidden=!1,Zt.textContent=i==="waiting"?"实时输出（等待批准/答复）":"实时输出";let a=JSON.stringify([r,i,t,n,p.map((T)=>[T.name,T.state,T.detail??""])]);if(a===sp)return;let f=fo.scrollHeight-fo.scrollTop-fo.clientHeight<48;sp=a,mo.hidden=p.length===0,mo.replaceChildren();for(let T of p){let S=x("bp-liveout-tool");S.dataset.state=T.state;let k=T.name||"tool";S.textContent=`[tool] ${k} ${T.state}${T.detail?" · "+T.detail:""}`,S.title=S.textContent,mo.append(S)}Wo.hidden=n==="",gr.textContent=n;let E=!t&&p.length===0&&!n;if(Ko.textContent=E?"等待模型输出…":t,Ko.classList.toggle("bp-placeholder-text",E),f)fo.scrollTop=fo.scrollHeight}async function Gp(o){let r;try{r=await e("GET",`/nodes/${encodeURIComponent(o)}/messages`)}catch(c){kc(`服务不可用：${oo(c)}`);return}if(G!==o)return;if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.messages))ga(o,r.json.messages);else if(r.status!==404)P(`读取消息失败：${ro(r.json??{},r.status)}`,"error")}function ga(o,r){let c=JSON.stringify(r),p=ap===o;if(p&&c===ip)return;let t=!p||Uo.scrollHeight-Uo.scrollTop-Uo.clientHeight<48;if(ip=c,ap=o,Uo.replaceChildren(),r.length===0){Uo.append(x("bp-msg-empty","还没有消息。点击「运行」让节点开始工作，或在下方发送消息。"));return}for(let n of r)Uo.append(Ca(n));if(t)Uo.scrollTop=Uo.scrollHeight}function Ca(o){let r=o.role==="user"||o.role==="assistant"?o.role:"other",c=x(`bp-msg bp-msg-${r}`),p=x("bp-bubble"),t=typeof o.text==="string"?o.text:"",n=Array.isArray(o.tools)?o.tools:[];if(t)p.append(x("bp-msg-text",t));for(let i of n)p.append(x("bp-tool",`[tool] ${i}`));if(!t&&n.length===0)p.append(x("bp-tool","…"));return c.append(p),c}async function tc(o,r){let c=`${r}:${o}`;if(d.has(c))return;d.add(c),Y();let p=D?.nodes.find((a)=>a.id===o),t=r==="run"&&p?.status==="error",n=r==="stop"?"stop":t?"retry":"start",i=r==="stop"?"停止":t?"重试":"启动";try{let a=await e("POST",`/nodes/${encodeURIComponent(o)}/${n}`);if(!(a.status>=200&&a.status<300))P(`${i}失败：${ro(a.json??{},a.status)}`,"error")}catch(a){P(`${i}失败：${oo(a)}`,"error")}finally{d.delete(c),Y(),Eo()}}async function fb(o){if(d.has("start-all")||d.has("stop-all"))return;d.add(o),Y();let r=o==="start-all"?"全部启动":"全部停止";try{let c=await e("POST",`/${o}`);if(c.status>=200&&c.status<300){let t=((c.json??{}).results??[]).filter((n)=>!n.ok);if(t.length>0){let n=t[0],i=`${n.title??n.id}：${n.error??"失败"}${n.detail?" — "+n.detail:""}`;P(`${r}：${t.length} 个节点失败（${i}）`,"warn",8000)}}else P(`${r}失败：${ro(c.json??{},c.status)}`,"error")}catch(c){P(`${r}失败：${oo(c)}`,"error")}finally{d.delete(o),Y(),Eo()}}async function Eb(){let o=G;if(!o)return;let r=go.value.trim();if(!r){go.focus();return}if(d.has("say"))return;d.add("say"),Y();try{let c=await e("POST",`/nodes/${encodeURIComponent(o)}/say`,{text:r});if(c.status>=200&&c.status<300){if(G===o)go.value="";await Gp(o),Eo()}else P(`发送失败：${ro(c.json??{},c.status)}`,"error")}catch(c){P(`发送失败：${oo(c)}`,"error")}finally{d.delete("say"),Y()}}function Cr(){if(No===null)return;No=null,window.clearTimeout(mt),hr.textContent="删除节点",sr.hidden=!0,Ar.checked=!1}function wb(o){return No!==null&&No.nodeId===o&&Date.now()<No.expireAt}function Lb(){window.clearTimeout(mt),mt=window.setTimeout(()=>{let o=No;if(!o||Date.now()<o.expireAt)return;Cr()},c_+50)}function Ma(){if(!No)return;No.expireAt=Date.now()+c_,Lb()}function Ia(){let o=G;if(!o)return;if(wb(o)){let r=Ar.checked;Cr(),da(o,r);return}No={nodeId:o,expireAt:Date.now()+c_},Lb(),Ar.checked=!1,sr.hidden=!1,hr.textContent="再点一次确认删除"}async function da(o,r){let c=`del:${o}`;if(d.has(c))return;d.add(c),Y();try{let p=await e("DELETE",`/nodes/${encodeURIComponent(o)}`,{deleteSession:r});if(p.status>=200&&p.status<300){let t=p.json??{};if(typeof t.sessionDeleteError==="string"&&t.sessionDeleteError)P(`节点已移入回收站，但删除 OpenCode 会话失败：${t.sessionDeleteError}`,"warn",8000);if(G===o)Ip();if(Eo(),!Ho.hidden)Cc()}else P(`删除失败：${ro(p.json??{},p.status)}`,"error")}catch(p){P(`删除失败：${oo(p)}`,"error")}finally{d.delete(c),Y()}}function a_(){if(Mo=null,Vo=null,Bo)Bo.hidden=!0,Bo.textContent=""}function sc(){if(!Bo)return;Bo.hidden=!Vo,Bo.textContent=Vo??""}function Ga(){let o=G;if(!o)return;let r=D?.nodes.find((c)=>c.id===o);if(!r)return;Cr(),Mo=o,Vo=null,Ro.value=r.title,pr.value=r.prompt,wo(),Y(),Ro.focus()}function yt(){if(Mo===null)return;Mo=null,Vo=null,wo(),Y()}async function Vt(){let o=Mo;if(!o)return;let r=`edit:${o}`;if(d.has(r))return;let c=Ro.value.trim();if(!c){Vo="节点名称不能为空",sc(),Y(),Ro.focus();return}d.add(r),Vo=null,sc(),Y();try{let p=await e("PATCH",`/nodes/${encodeURIComponent(o)}`,{title:c,prompt:pr.value.trim()}),t=p.json?.node;if(p.status>=200&&p.status<300&&t&&t.id===o){if(Mo===o)Mo=null,Vo=null;if(D){let n=D.nodes.map((i)=>i.id===o?{...i,title:t.title,prompt:t.prompt}:i);lr({...D,nodes:n})}Eo()}else if(Mo===o)Vo=`保存失败：${ro(p.json??{},p.status)}`,sc()}catch(p){if(Mo===o)Vo=`保存失败：${oo(p)}`,sc()}finally{d.delete(r),Y()}}function Xb(){if(!kr)return;kr.textContent=`回收站 (${p_})`,kr.title="打开回收站"}function Na(o){if(typeof o!=="number"||!Number.isFinite(o))return"";let r=new Date(o),c=(p)=>String(p).padStart(2,"0");return`${r.getFullYear()}-${c(r.getMonth()+1)}-${c(r.getDate())} ${c(r.getHours())}:${c(r.getMinutes())}:${c(r.getSeconds())}`}function ua(){Ho.hidden=!1,br(),Cc()}function Dt(){Ho.hidden=!0}async function Cc(){let o;try{o=await e("GET","/trash")}catch(r){P(`读取回收站失败：${oo(r)}`,"error");return}if(!(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.items))){P(`读取回收站失败：${ro(o.json??{},o.status)}`,"error");return}Hr=o.json.items,p_=Hr.length,Xb(),br()}function br(){if(!Dr)return;if(Dr.replaceChildren(),Hr.length===0)Dr.append(x("bp-trash-empty","回收站是空的"));else for(let o of Hr)Dr.append(Pa(o));Cp.disabled=ko||Hr.length===0,zr.disabled=ko}function Pa(o){let r=x("bp-trash-item");r.dataset.trashId=o.id;let c=x("bp-trash-item-head"),p=j("bp-trash-item-title",o.title);p.title=o.title,c.append(p);let t=x("bp-trash-item-meta"),n=j("",`删除时间：${Na(o.deletedAt)}`);n.title=String(o.deletedAt);let i=j("",o.sessionId?"已绑定 OpenCode 会话":"未绑定会话");if(o.sessionId)i.title=o.sessionId;t.append(n,i);let a=x("bp-trash-item-actions"),f=w("恢复","bp-btn bp-btn-primary bp-sm");f.disabled=ko,f.addEventListener("click",()=>void $a(o.id));let E=w("彻底删除","bp-btn bp-btn-danger bp-sm");return E.disabled=ko,E.addEventListener("click",()=>void wa(o.id)),a.append(f,E),r.append(c,t,a),r}async function $a(o){if(ko)return;ko=!0,br();try{let r=await e("POST",`/trash/${encodeURIComponent(o)}/restore`);if(r.status>=200&&r.status<300)await Cc(),Eo();else P(`恢复失败：${ro(r.json??{},r.status)}`,"error")}catch(r){P(`恢复失败：${oo(r)}`,"error")}finally{ko=!1,br()}}async function wa(o){if(ko)return;let r=zr.checked;ko=!0,br();try{let c=await e("DELETE",`/trash/${encodeURIComponent(o)}`,{deleteSession:r});if(c.status>=200&&c.status<300){let p=c.json??{};if(typeof p.sessionDeleteError==="string"&&p.sessionDeleteError)P(`节点已彻底删除，但删除 OpenCode 会话失败：${p.sessionDeleteError}`,"warn",8000);await Cc(),Eo()}else P(`彻底删除失败：${ro(c.json??{},c.status)}`,"error")}catch(c){P(`彻底删除失败：${oo(c)}`,"error")}finally{ko=!1,br()}}async function La(){if(ko||Hr.length===0)return;let o=zr.checked;ko=!0,br();try{let r=await e("POST","/trash/empty",{deleteSession:o});if(r.status>=200&&r.status<300){let c=r.json??{},p=Array.isArray(c.sessionDeleteErrors)?c.sessionDeleteErrors.length:0;if(p>0)P(`回收站已清空：移除 ${c.removed??0} 个节点，删除 ${c.sessionsDeleted??0} 个会话，${p} 个会话删除失败`,"warn",8000);await Cc(),Eo()}else P(`清空回收站失败：${ro(r.json??{},r.status)}`,"error")}catch(r){P(`清空回收站失败：${oo(r)}`,"error")}finally{ko=!1,br()}}function Tb(){if(yb(),ho.value="",tr.value="",tp.textContent="新建节点",Xa(),nr.value="",ca(),ba(),Po.hidden=!1,window.setTimeout(()=>ho.focus(),0),!zt||Sr!==null)Rb(!0);if(!lt||xr!==null)db(!0)}function _p(){Po.hidden=!0}function yb(){Ur.hidden=!0,Ur.textContent=""}function Wt(o){Ur.hidden=!1,Ur.textContent=o}function Xa(){let o=[...D?.nodes??[]].sort((p,t)=>p.createdAt-t.createdAt);nr.replaceChildren();let r=document.createElement("option");r.value="",r.textContent="无（独立节点）",nr.append(r);let{placed:c}=__(o);for(let p of o){let t=document.createElement("option");t.value=p.id;let n=c.get(p.id)?.depth??0;t.textContent=`${"  ".repeat(n)}${n>0?"↳ ":""}${p.title}`,nr.append(t)}}async function Ht(){if(d.has("create"))return;let o=ho.value.trim();if(!o){Wt("请填写节点名称"),ho.focus();return}yb(),d.add("create"),hc.disabled=!0;try{let r={title:o,prompt:tr.value.trim(),parentId:nr.value||null};if(bp)r.directory=bp;r.agent=ia();let c=pa();if(c)r.model=c;let p=await e("POST","/nodes",r),t=p.json&&p.json.node&&typeof p.json.node.id==="string"?p.json.node.id:null;if(p.status>=200&&p.status<300&&t){_p();let n=p.json.node,i=D?.nodes??[],a=i.some((f)=>f.id===t)?i:[...i,{...n,status:n.status??"idle"}];lr({nodes:a,liveCount:D?.liveCount??0}),et(t),Eo()}else Wt(`创建失败：${ro(p.json??{},p.status)}`)}catch(r){Wt(`创建失败：${oo(r)}`)}finally{d.delete("create"),hc.disabled=!1}}Fi();})();
