(()=>{var R="openchamber.sdk",g=1;var jp=`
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
`;function Yt(o){let r=o.documentElement;if(r.hasAttribute("data-oc-scrollbar-activity"))return;r.setAttribute("data-oc-scrollbar-activity","");let c=new WeakMap;o.addEventListener("scroll",(p)=>{let _=p.target===o?r:p.target;if(!(_ instanceof Element))return;if(!_.hasAttribute("data-oc-scrolling"))_.setAttribute("data-oc-scrolling","");let n=c.get(_);if(n!==void 0)clearTimeout(n);c.set(_,setTimeout(()=>{c.delete(_),_.removeAttribute("data-oc-scrolling")},1000))},{capture:!0,passive:!0})}var Of=`(${Yt.toString()})(document);`;var Bp=128,qp=65536;var zc=128;var Kc=65536;var ar=1024;var tc=1024;class O extends Error{code;constructor(o,r){super(r);this.name="HostRequestError",this.code=o}}var J=(o,r=1024)=>{if(!o.trim()||o.length>r)throw new O("HOST_REJECTED",`Identity must contain 1 to ${r} characters.`)};var Zt=8000,Qt=192000,Ft=120000;var kf=(o)=>{let r=[],c=0,p=0;return{push:(_)=>{r.push(_),p+=_.length;while(p-c>o&&r.length>1){let n=r.shift();p-=n?.length??0,c=0}},pull:(_)=>{let n=0;while(n<_.length&&r.length>0){let b=r[0],i=Math.min(_.length-n,b.length-c);if(_.set(b.subarray(c,c+i),n),n+=i,c+=i,c>=b.length)r.shift(),p-=b.length,c=0}_.fill(0,n)},clear:()=>{r.length=0,c=0,p=0}}},lt=({isEnabled:o,envelope:r,nextId:c,send:p,postClose:_})=>{let n=null;return{open:async()=>{if(n)throw new O("HOST_REJECTED","The microphone is already open in this frame.");if(!o())throw new O("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let T=globalThis.AudioContext;if(!(T instanceof Function))throw new O("UNSUPPORTED","This frame has no Web Audio.");let E=new T;if(E.sampleRate<Zt||E.sampleRate>Qt)throw E.close().catch(()=>{return}),new O("UNSUPPORTED",`Audio at ${E.sampleRate} Hz is not supported.`);let x=E.state==="suspended"?E.resume().catch(()=>{return}):void 0,k=kf(Math.round(E.sampleRate/4)),I=E.createScriptProcessor(1024,1,1);I.onaudioprocess=(V)=>k.pull(V.outputBuffer.getChannelData(0));let w=E.createMediaStreamDestination();I.connect(w);let u=new Set,X={queue:k,endedListeners:u,release:()=>{I.onaudioprocess=null,I.disconnect(),k.clear();for(let V of w.stream.getTracks())V.stop();E.close().catch(()=>{return})}};n=X;try{let V=await p({...r,type:"microphone-open",id:c(),payload:{sampleRate:E.sampleRate}},Ft);if(!V||!("opened"in V)||V.opened!==!0)throw new O("HOST_REJECTED","Host did not open the microphone.");if(await x,n!==X)throw new O("DISCONNECTED","The microphone closed while it was opening.")}catch(V){if(n===X)n=null;throw X.release(),_(),V}return{stream:w.stream,close:()=>{if(n!==X)return;n=null,X.release(),_()},onEnded:(V)=>{return u.add(V),()=>{u.delete(V)}}}},handleMessage:(T)=>{if(T.type==="microphone-audio"){n?.queue.push(T.payload.samples);return}let E=n;if(!E)return;n=null,E.release();for(let x of E.endedListeners)try{x(T.payload.reason)}catch(k){console.error(k)}},release:()=>{if(!n)return;_(),n.release(),n=null}}};var vt=/^[a-z][a-z0-9-]{0,39}$/;var jt=(o)=>Object(o)===o&&!Array.isArray(o),vp=(o,r)=>Object.keys(o).every((c)=>r.includes(c)),Bt=(o)=>String(o)===o&&o.length>=1&&o.length<=60,qt=(o)=>String(o)===o&&o.length>=1&&o.length<=80,et=(o)=>{if(!Array.isArray(o)||o.length>4)return!1;let r=new Set;for(let c of o){if(!jt(c)||!vt.test(c.id)||!Bt(c.label))return!1;if(c.disabled!==void 0&&c.disabled!==!0&&c.disabled!==!1)return!1;if(r.has(c.id))return!1;if(r.add(c.id),c.kind==="button"){if(!vp(c,["kind","id","label","disabled"]))return!1;continue}if(c.kind!=="select"||!vp(c,["kind","id","label","value","options","disabled"]))return!1;if(!qt(c.value)||!Array.isArray(c.options)||c.options.length<1||c.options.length>16)return!1;let p=new Set;for(let _ of c.options){if(!jt(_)||!vp(_,["value","label"])||!qt(_.value)||!Bt(_.label)||p.has(_.value))return!1;p.add(_.value)}if(!p.has(c.value))return!1}return!0};var Jc=60,on=(o)=>{if(o===null||o===void 0)return{ok:!0,summary:null};if(typeof o!=="string")return{ok:!1,message:`Status summary must be a string of 1 to ${Jc} characters, or null.`};let r=o.trim();if(r.length===0)return{ok:!0,summary:null};if(r.length>Jc)return{ok:!1,message:`Status summary must be at most ${Jc} characters.`};return{ok:!0,summary:r}},rn=(o,r,c,p)=>({setStatusSummary:(_)=>{let n=p();if(n===void 0)return c("UNSUPPORTED","This host does not support status summaries.");let b=on(_);if(!b.ok)return c("HOST_REJECTED",b.message);return o({channel:R,v:g,type:"status-summary",id:r(),payload:{summary:b.summary,scope:n}})}});var cn=["{id}","{segment}","{segments+}"];var rT=new Set(cn);var pn=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var bT=new Set(pn);var Yc=20000000,Zc=256;var ep=(o)=>("bytes"in o)?o.bytes.byteLength:o.content.length,_n=(o,r)=>{if(o.path!==r.path||o.readOnly!==r.readOnly)return!1;if(o.encoding==="text"||r.encoding==="text")return o.encoding==="text"&&r.encoding==="text"&&o.content===r.content;if(o.bytes.byteLength!==r.bytes.byteLength)return!1;for(let c=0;c<o.bytes.byteLength;c+=1)if(o.bytes[c]!==r.bytes[c])return!1;return!0};var nn=128,bn=256,fn=86400000,tn=(o,r)=>String(o)===o&&o.length>0&&o.length<=r,o_=(o)=>o!==null&&o!==void 0&&Object(o)===o&&tn(o.providerID,nn)&&tn(o.modelID,bn),Pf=(o)=>Boolean(o&&"model"in o&&(o.model===null||o_(o.model))),an=(o,r,c,p)=>({pickModel:async(_={})=>{if(!p())return c("UNSUPPORTED","This OpenChamber cannot show its model picker to extensions.");let n=_.current;if(n!==void 0&&!o_(n))return c("HOST_REJECTED","current needs a providerID and a modelID.");let b=await o({channel:R,v:g,type:"pick-model",id:r(),payload:n?{current:{providerID:n.providerID,modelID:n.modelID}}:{}},fn);if(!Pf(b))return c("HOST_REJECTED","Host did not return a model choice.");return b.model}});var r_=120,c_=500,p_=128,Tn=(o)=>Boolean(o&&"delivered"in o&&(o.delivered===!0||o.delivered===!1&&("reason"in o)&&o.reason==="extension-disabled")),En=(o,r,c,p)=>({notify:async(_)=>{if(!p())return c("UNSUPPORTED","This host does not support extension notifications.");let n=_.title.trim();if(!n||n.length>r_)return c("HOST_REJECTED",`Notification title must contain 1 to ${r_} characters.`);let b={title:n};if(_.body!==void 0){let a=_.body.trim();if(!a||a.length>c_)return c("HOST_REJECTED",`Notification body must contain 1 to ${c_} characters.`);b.body=a}if(_.tag!==void 0){let a=_.tag.trim();if(!a||a.length>p_)return c("HOST_REJECTED",`Notification tag must contain 1 to ${p_} characters.`);b.tag=a}if(_.showWhenFocused!==void 0)b.showWhenFocused=_.showWhenFocused;let i=await o({channel:R,v:g,type:"notify",id:r(),payload:b});if(!Tn(i))return c("HOST_REJECTED","Host did not return a notification result.");return i}});var Sn=/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;var wf=new Set(["prototype","constructor"]),Qc=(o)=>o!==null&&o!==void 0&&Object(o)!==o&&String(o)===o,__=(o)=>o===!0||o===!1,$f=(o)=>Qc(o)||Number.isFinite(o)||__(o);var Wr=(o)=>Qc(o)&&Sn.test(o)&&!wf.has(o);var xn=(o)=>{if(o===null||o===void 0||Array.isArray(o)||Object(o)!==o)return!1;let r=Object.getPrototypeOf(o);return r===null||r===Object.prototype},yr=(o)=>{if(!xn(o))return!1;let r=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,c])=>c.enumerable);if(r.length>32)return!1;if(!r.every(([c,p])=>("value"in p)&&Wr(c)&&$f(p.value)))return!1;return new TextEncoder().encode(JSON.stringify(o)).byteLength<=65536},t_=(o)=>{if(!xn(o))return!1;let r=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,c])=>c.enumerable);for(let[c,p]of r){if(!("value"in p))return!1;if(c==="options"){if(p.value!==void 0&&!yr(p.value))return!1}else if(c==="unset"){if(p.value!==void 0){if(!Array.isArray(p.value)||p.value.length>32)return!1;if(!p.value.every((_)=>Qc(_)&&Wr(_)))return!1}}else if(c==="replace"){if(p.value!==void 0&&!__(p.value))return!1}else return!1}return!0},df=(o)=>Array.isArray(o)&&o.length<=32&&o.every((r)=>Qc(r)&&Wr(r)),Fc=(o)=>Boolean(o&&"kind"in o&&o.kind==="opencode-plugin-options"&&yr(o.options)&&df(o.secretsSet)&&(o.applied===void 0||__(o.applied)));var sn={channel:R,v:g},On=(o)=>o.applied===void 0?{options:o.options,secretsSet:o.secretsSet}:{options:o.options,secretsSet:o.secretsSet,applied:o.applied},Lf=(o)=>{if(Array.isArray(o))return!1;let r=Object.getPrototypeOf(o);return r===null||r===Object.prototype},Xf=(o)=>Object(o)!==o&&String(o)===o,kn=({send:o,nextId:r,refuse:c,hostSupportsOptions:p,emit:_})=>{let n=new Set,b=null;return{calls:{getOpenCodePluginOptions:async()=>{if(!p())return c("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");let a=await o({...sn,type:"opencode-plugin-options-get",id:r()});if(!Fc(a))return c("HOST_REJECTED","Host did not return OpenCode plugin options.");return On(a)},setOpenCodePluginOptions:async(a,T)=>{if(!p())return c("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");if(!yr(a))return c("HOST_REJECTED","Plugin options must be a bounded JSON object with safe keys.");let E={options:a};if(T!==void 0){if(T===null||Object(T)!==T||!Lf(T))return c("HOST_REJECTED","Plugin options update settings must be a plain object.");let k=Object.entries(Object.getOwnPropertyDescriptors(T)).filter(([,I])=>I.enumerable);for(let[I,w]of k)if(!("value"in w)||I!=="unset"&&I!=="replace")return c("HOST_REJECTED","Plugin options update only supports unset and replace.");if(T.unset!==void 0)E.unset=T.unset;if(T.replace!==void 0)E.replace=T.replace}if(!t_(E))return c("HOST_REJECTED","Plugin options update is invalid.");let x=await o({...sn,type:"opencode-plugin-options-set",id:r(),payload:E});if(!Fc(x))return c("HOST_REJECTED","Host did not return updated OpenCode plugin options.");return On(x)},onOpenCodePluginOptions:(a)=>{if(n.add(a),b)a(b);return()=>{n.delete(a)}}},push:({payload:a})=>{if(!yr(a.options)||!Array.isArray(a.secretsSet)||!a.secretsSet.every((E)=>Xf(E)&&Wr(E)))return;let T=a.applied===void 0?{options:a.options,secretsSet:a.secretsSet}:{options:a.options,secretsSet:a.secretsSet,applied:a.applied};b=T,_(n,T)},dispose:()=>{n.clear(),b=null}}};var An=(o,r)=>{let c=(_)=>{o.add(_);let n=r();if(n)_(n);return()=>{o.delete(_)}};return{onReady:c,onLocale:(_)=>{let n=null;return c((b)=>{if(b.locale===n)return;n=b.locale,_(b.locale)})}}};var hn=/^[A-Za-z0-9_-]{1,80}$/;var Un=["left","right","top","bottom"];var Rn=(o,r=0,c={remaining:16000})=>{if(--c.remaining<0||r>=32)return!1;if(o===null)return!0;let p=Array.isArray(o)?o:Object(o)===o?Object.values(o):[];for(let _ of p)if(!Rn(_,r+1,c))return!1;return!0},n_=(o)=>{if(o===null||o===!0||o===!1)return!0;if(Array.isArray(o))return Object.keys(o).every((r)=>/^(0|[1-9]\d*)$/.test(r)&&Number(r)<o.length)&&o.every(n_);if(Object(o)===o){let r=Object.getPrototypeOf(o);return(r===null||r===Object.prototype)&&Object.values(o).every(n_)}return String(o)===o||Number.isFinite(o)},b_=(o)=>{try{if(String(o.id)!==o.id||!hn.test(o.id)||!Number.isFinite(o.anchor.x)||Math.abs(o.anchor.x)>1e5||!Number.isFinite(o.anchor.y)||Math.abs(o.anchor.y)>1e5||!Number.isFinite(o.anchor.width)||!Number.isFinite(o.anchor.height)||o.anchor.width<=0||o.anchor.height<=0||o.anchor.width>1e5||o.anchor.height>1e5||!Number.isInteger(o.width)||o.width<160||o.width>640||!Number.isInteger(o.height)||o.height<48||o.height>480||o.side!==void 0&&!Un.includes(o.side)||o.focus!==void 0&&o.focus!==!0&&o.focus!==!1||!Rn(o.data)||!n_(o.data))return!1;return JSON.stringify(o.data).length<=16000}catch{return!1}},f_=(o)=>o?.surface==="block"&&o.block?.placement==="popover"?o.block.name:null,gn=(o,r)=>(c)=>{if(!("key"in c)||c.key!=="Escape")return;let p=o(),_=p?.surface==="popover"?p.popover?.id:f_(p);if(!_)return;c.preventDefault(),r(_)};var Cn=/^[0-9a-f]{7,64}$/i,Mn=(o)=>Cn.test(o),a_=255,Gn=(o,r,c)=>({openSurface:(p,_)=>o({channel:R,v:g,type:"open-surface",id:r(),payload:_===void 0?{surfaceId:p}:{surfaceId:p,options:_}}),openCommit:(p)=>Mn(p)?o({channel:R,v:g,type:"open-commit",id:r(),payload:{sha:p}}):c("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:p})=>{let _=p.trim();if(!_||_.length>a_)return c(`Base must contain 1 to ${a_} characters.`);return o({channel:R,v:g,type:"open-walkthrough",id:r(),payload:{base:_}})}});var Vf=(o)=>o<=31||o>=127&&o<=159||o===1564||o===8206||o===8207||o>=8234&&o<=8238||o>=8294&&o<=8297,In=(o)=>{if(o===void 0||String(o)!==o)return;let r="";for(let p=0;p<o.length;p+=1){let _=o.charCodeAt(p);r+=Vf(_)?" ":o[p]}let c=r.replace(/\s+/g," ").trim().slice(0,200).trim();return c.length>0?c:void 0},Nn=(o)=>{if(!o.dirty)return{dirty:!1};let r=In(o.reason);return r?{dirty:!0,reason:r}:{dirty:!0}},un=(o)=>{let r=null,c=null,p=(_)=>{if(!o.canPost()||!o.isSupported())return;if(c&&c.dirty===_.dirty&&c.reason===_.reason)return;c={dirty:_.dirty,reason:_.reason},o.post({...o.envelope,type:"page-dirty",payload:_})};return{report:(_)=>{if(!o.canPost()||!_||_.dirty!==!0&&_.dirty!==!1)return;let n=Nn(_);if(!o.hasReady()){r=n;return}p(n)},onReady:(_)=>{if(!_){r=null,c=null;return}if(r!==null){let n=r;r=null,p(n)}},dispose:()=>{r=null,c=null}}};var T_=2000;var wn=["file","directory","other","missing"],E_=(o)=>Boolean(o&&"sessionId"in o),S_=(o)=>Boolean(o&&"sent"in o&&!("sessionId"in o));var lc=500,jc=32000,$n=16000,dn=128,Ln=200,Bc=2000,Xn=16000,Vn=80,Dn=200,Wn=16000;var yn=2000;var x_=20000,qc=1024,vc=2000000;var ec=64000,op=8000,s_=4000;var O_=960000;var Hn=999,mn=1e4,nc=500,rp=1024,k_=512,cp=2048,bc=32,A_=120000,zn=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","TOO_MANY_NOTIFICATIONS","UNSUPPORTED"],Kn=["stopped","starting","ready","failed"],Df=new Set(zn),Jn=(o)=>Df.has(o),Yn=(o)=>o&&Jn(o)?o:"HOST_REJECTED",Hr=(o)=>{if(o===void 0)return!1;if(o===null||o===!0||o===!1)return!0;if(String(o)===o)return!0;if(Number(o)===o)return Number.isFinite(o);if(Array.isArray(o))return o.every(Hr);if(Object(o)===o)return Object.values(o).every(Hr);return!1},Zn=(o)=>Hr(o)&&JSON.stringify(o).length<=Wn,Pn=(o)=>o?.trim().slice(0,Dn)??"",Ar=(o)=>{let r=o.id.trim().slice(0,dn),c=o.title.trim().slice(0,Ln),p=o.url.trim().slice(0,Bc),_=o.text?.trim().slice(0,Xn),n=o.author?.trim().slice(0,Vn),b=o.kind==="pull"?"pull":"issue",i={providerId:o.providerId.trim(),id:r,title:c||r,url:p,kind:b};if(_)i.text=_;if(n)i.author=n;if(b==="pull"){let a=Pn(o.branches?.head),T=Pn(o.branches?.base);if(a&&T)i.branches={head:a,base:T}}if(Zn(o.data))i.data=o.data;return i},h_=(o)=>{let r=Ar(o);if(o.projectId)r.projectId=o.projectId;if(o.navigation)r.navigation=o.navigation;if(o.worktree)r.worktree=o.worktree;return r},U_=(o)=>{let r={text:o.text.trim().slice(0,$n)};if(o.send)r.send=!0;return r},R_=(o)=>{if(o===null||!Number.isFinite(o))return null;return Math.min(Hn,Math.max(0,Math.round(o)))},g_=(o)=>{if(!Number.isFinite(o))return 0;return Math.min(mn,Math.max(0,Math.ceil(o)))};var mr=(o)=>o.length>0&&o.length<=qc&&!o.includes("\x00")&&!o.includes("\\");var fc=(o)=>{if(!o.startsWith("/")||o.includes("\x00")||o.includes("\\")||o.includes("://"))return!1;if(o.length>yn)return!1;return!o.split("/").some((c)=>c==="."||c==="..")},Wf=new Set(Kn),C_=(o)=>Boolean(o&&"status"in o&&Wf.has(String(o.status))&&!("body"in o)),M_=(o)=>Boolean(o&&"content"in o&&String(o.content)===o.content),G_=(o)=>Boolean(o&&"written"in o&&o.written===!0),I_=(o)=>Boolean(o&&"entries"in o&&Array.isArray(o.entries)),yf=new Set(wn),N_=(o)=>Boolean(o&&"kind"in o&&"size"in o&&yf.has(String(o.kind))&&Number.isFinite(o.size)),u_=(o)=>Boolean(o&&"text"in o&&String(o.text)===o.text&&!("status"in o)),Hf=new Set(["workspace","shells","knowledge","workflow-runs","ready","directory","session","connection","settings","opencode-plugin-options","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),mf=(o)=>Object(o)===o?o:null,i_=(o)=>String(o)===o&&o.length>0,zf=(o)=>{if(!i_(o.id))return null;if(o.ok===!0){let r={channel:R,v:g,type:"result",id:o.id,ok:!0};if(Object(o.payload)===o.payload)r.payload=o.payload;return r}if(o.ok===!1&&i_(o.error))return{channel:R,v:g,type:"result",id:o.id,ok:!1,error:o.error,code:Yn(i_(o.code)?o.code:void 0)};return null},P_=(o)=>{let r=mf(o);if(!r||r.channel!==R||r.v!==g)return null;if(r.type==="result")return zf(r);if(!Hf.has(String(r.type))||Object(r.payload)!==r.payload)return null;return r};var Qn=(o,r,c,p)=>{let _={channel:R,v:g},n=(i)=>i!==void 0&&(!i.trim()||i.length>1024),b=()=>c("UNSUPPORTED","This OpenChamber cannot target a session or remove a link.");return{sessionLink:(i)=>{if(n(i.sessionId))return c("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(i.sessionId!==void 0&&!p())return b();return o({..._,type:"session-link",id:r(),payload:{...Ar(i),sessionId:i.sessionId}})},sessionUnlink:({url:i,sessionId:a})=>{if(n(a))return c("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(!p())return b();let T=i.trim().slice(0,Bc);if(!T)return c("BAD_PATH","A link URL is required.");return o({..._,type:"session-unlink",id:r(),payload:{url:T,sessionId:a}})}}};var w_=67108864,Fn=300000,pp=(o)=>Boolean(o&&"status"in o&&"body"in o&&Number.isInteger(o.status)),ln=(o)=>Boolean(o&&"status"in o&&"bytes"in o&&Number.isInteger(o.status)&&o.bytes instanceof Uint8Array),jn=(o,r,c,p,_)=>{async function n(b){if(!fc(b.path))return p();let i=b.responseType==="bytes",a=b.bytes!==void 0||i;if(a&&!_())return c("UNSUPPORTED","This OpenChamber cannot move bytes between a panel and its service.");if(b.bytes!==void 0){if(!(b.bytes instanceof Uint8Array)||b.body!==void 0||b.method==="GET")return c("HOST_REJECTED","Send bytes as a Uint8Array, without a body, on a method other than GET.");if(b.bytes.byteLength>w_)return c("FILE_TOO_LARGE",`Bytes are over ${w_}.`)}let T={channel:R,v:g,type:"service-request",id:r(),payload:b},E=await(a?o(T,Fn):o(T));if(i){if(ln(E))return E}else if(pp(E))return E;return c("HOST_REJECTED","Host service request result was empty.")}return n};var Bn=(o)=>{if(!o||Object(o)!==o)return!1;let r=o;if(r.kind==="image"){let c=String(r.mime),p=String(r.dataUrl),_=r.background===null?null:String(r.background);return c===r.mime&&c.length>0&&p===r.dataUrl&&p.startsWith("data:")&&(_===null||_===r.background)}if(r.kind==="symbol"){let c=String(r.symbol),p=r.color===null?null:String(r.color);return c===r.symbol&&c.length>0&&(p===null||p===r.color)}return!1};var qn=(o,r,c,p)=>{let _={channel:R,v:g},n=async(b)=>{if(b.kind!=="projects")c(b.projectId);let i=await o({..._,type:"workspace-read",id:r(),payload:b});if(!i||!("kind"in i)||!("state"in i)||i.kind!==b.kind)return p("Host did not return workspace data.");return i};return{listProjects:async()=>{let b=await n({kind:"projects"});if(b.kind!=="projects")return p("Expected projects.");return b},getProjectIcon:async(b)=>{c(b);let i=await o({..._,type:"project-icon",id:r(),payload:{projectId:b}});if(!Bn(i))return p("Host did not return a project icon.");return i},listWorktrees:async(b)=>{let i=await n({kind:"worktrees",projectId:b});if(i.kind!=="worktrees")return p("Expected worktrees.");return i},listSessions:async(b)=>{let i=await n({kind:"sessions",projectId:b});if(i.kind!=="sessions")return p("Expected sessions.");return i}}};var zr={channel:R,v:g},$_=(o)=>Number.isSafeInteger(o)&&o>=0,vn=(o)=>Array.isArray(o.plans)&&Array.isArray(o.todos)&&$_(o.plansTotal)&&$_(o.todosTotal)&&(o.complete===!0||o.complete===!1)&&["ready","loading","error"].includes(o.state),en=({send:o,post:r,nextId:c,isDisposed:p,emit:_})=>{let n=new Map;return{calls:{listKnowledge:async(i,a)=>{J(i,ar);let{plansOffset:T,todosOffset:E}=a??{};if([T,E].some((k)=>k!==void 0&&!$_(k)))throw new O("HOST_REJECTED","Knowledge offsets must be non-negative safe integers.");let x=await o({...zr,type:"knowledge-list",id:c(),payload:{projectId:i,plansOffset:T,todosOffset:E}});if(!x||!("kind"in x)||x.kind!=="knowledge"||x.projectId!==i||!vn(x))throw new O("HOST_REJECTED","Host did not return project knowledge.");return x},onKnowledge:async(i,a)=>{J(i,ar);let T=c(),E=()=>{if(!n.delete(T)||p())return;r({...zr,type:"knowledge-unsubscribe",id:c(),payload:{subscriptionId:T}})};n.set(T,(x)=>{if(x?.kind==="knowledge"&&x.projectId===i&&vn(x))a(x)});try{await o({...zr,type:"knowledge-subscribe",id:c(),payload:{subscriptionId:T,projectId:i}})}catch(x){throw E(),x}return E},readKnowledgePlan:async(i,a)=>{J(i,ar),J(a,ar);let T=await o({...zr,type:"knowledge-read-plan",id:c(),payload:{projectId:i,planId:a}});if(!T||!("id"in T)||T.id!==a||!("title"in T)||String(T.title)!==T.title||!("body"in T)||String(T.body)!==T.body)throw new O("HOST_REJECTED","Host did not return a project plan.");return{id:T.id,title:T.title,body:T.body}},openKnowledgePlan:async(i,a)=>{J(i,ar),J(a,ar),await o({...zr,type:"knowledge-open-plan",id:c(),payload:{projectId:i,planId:a}})}},push:({payload:i})=>{let a=n.get(i.subscriptionId);if(a)_([a],i.snapshot)},dispose:()=>{for(let i of n.keys())r({...zr,type:"knowledge-unsubscribe",id:c(),payload:{subscriptionId:i}});n.clear()}}};var _p={channel:R,v:g},ob=(o,r)=>Boolean(o&&"kind"in o&&o.kind==="workflow-runs"&&o.sessionId===r&&Array.isArray(o.runs)&&Number.isSafeInteger(o.runsTotal)&&o.runsTotal>=0&&(o.complete===!0||o.complete===!1)&&["loading","ready","error","unavailable"].includes(o.state)),rb=({send:o,post:r,nextId:c,isDisposed:p,emit:_})=>{let n=new Map,b=(a)=>r({..._p,type:"workflow-runs-unsubscribe",id:c(),payload:{subscriptionId:a}});return{calls:{listWorkflowRuns:async(a,T)=>{J(a,tc);let{runsOffset:E}=T??{};if(E!==void 0&&(!Number.isSafeInteger(E)||E<0))throw new O("HOST_REJECTED","Workflow run offset must be a non-negative safe integer.");let x=await o({..._p,type:"workflow-runs-list",id:c(),payload:{sessionId:a,runsOffset:E}});if(!ob(x,a))throw new O("HOST_REJECTED","Host did not return workflow runs for that session.");return x},onWorkflowRuns:async(a,T)=>{J(a,tc);let E=c(),x=()=>{if(n.delete(E)&&!p())b(E)};n.set(E,{sessionId:a,listener:T});try{await o({..._p,type:"workflow-runs-subscribe",id:c(),payload:{subscriptionId:E,sessionId:a}})}catch(k){throw x(),k}return x},openWorkflowRun:async(a,T)=>{J(a,tc),J(T,tc),await o({..._p,type:"workflow-run-open",id:c(),payload:{sessionId:a,runId:T}})}},push:({payload:a})=>{let T=n.get(a.subscriptionId);if(!T||!ob(a.snapshot,T.sessionId))return;if(a.terminal===!0)n.delete(a.subscriptionId);_([T.listener],a.snapshot)},dispose:()=>{for(let a of n.keys())b(a);n.clear()}}};var cb=(o)=>{let r=en(o),c=rb(o);return{calls:{...r.calls,...c.calls},push:(p)=>{if(p.type==="knowledge")r.push(p);else c.push(p)},dispose:()=>{r.dispose(),c.dispose()}}};var hr=100,pb=20,_b=128,tb=1024;var Kf=(o)=>o==="any"||o==="me"||o==="created",Jf=(o)=>o==="all"||o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",L_=(o,r,c)=>{let p=o.trim();if(!p||p.length>r)throw new O("HOST_REJECTED",`${c} must contain 1 to ${r} characters.`);return p},d_=(o,r,c)=>o===void 0?void 0:L_(o,r,c),Yf=(o)=>{let r={},c=d_(o.query,k_,"Query");if(c!==void 0)r.query=c;let p=d_(o.cursor,cp,"Cursor");if(p!==void 0)r.cursor=p;let _=d_(o.state,bc,"State filter");if(_!==void 0)r.state=_;if(o.people!==void 0){if(!Kf(o.people))throw new O("HOST_REJECTED",`Unknown people filter: ${String(o.people)}`);r.people=o.people}if(o.priority!==void 0){if(!Jf(o.priority))throw new O("HOST_REJECTED",`Unknown priority filter: ${String(o.priority)}`);r.priority=o.priority}if(o.containerId===null)r.containerId=null;else if(o.containerId!==void 0)r.containerId=L_(o.containerId,rp,"Container id");return r},Zf=(o)=>o==="triage"||o==="backlog"||o==="todo"||o==="in-progress"||o==="done"||o==="canceled",Qf=(o)=>o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",Ff=(o)=>o==="project"||o==="board"||o==="sprint",to=(o,r)=>String(o)===o&&o.length>=1&&o.length<=r,ac=(o,r)=>String(o)===o&&o.length<=r,eo=(o,r)=>o===null||o===void 0||ac(o,r),lf=(o)=>to(o,2048)&&/^https?:\/\//i.test(o)&&URL.canParse(o),nb=(o)=>Object(o)===o&&!Array.isArray(o)&&eo(o.name,256)&&eo(o.avatarUrl,2048),jf=(o)=>Object(o)===o&&!Array.isArray(o)&&(o.id===null||to(o.id,1024))&&ac(o.name,256)&&(o.category===null||Zf(o.category)),Bf=(o)=>Object(o)===o&&!Array.isArray(o)&&to(o.id,1024)&&to(o.name,256)&&eo(o.color,32),qf=(o)=>Object(o)===o&&!Array.isArray(o)&&to(o.id,1024)&&to(o.label,_b)&&ac(o.value,tb),vf=(o)=>Object(o)===o&&!Array.isArray(o)&&Number.isInteger(o.total)&&o.total>=0&&Number.isInteger(o.done)&&o.done>=0&&(o.more===!0||o.more===!1),ef=(o)=>Object(o)===o&&!Array.isArray(o)&&to(o.id,1024)&&eo(o.key,64)&&to(o.name,256),oa=(o)=>Object(o)===o&&!Array.isArray(o)&&to(o.id,1024)&&eo(o.key,64)&&to(o.name,256)&&(o.kind===void 0||Ff(o.kind))&&(o.parent===void 0||o.parent===null||ef(o.parent)),tp=(o)=>Object(o)===o&&!Array.isArray(o)&&to(o.provider,256)&&to(o.id,1024)&&to(o.identifier,128)&&ac(o.title,4096)&&lf(o.url)&&(o.state===null||jf(o.state))&&(o.priority===void 0||o.priority===null||Qf(o.priority))&&(o.labels===void 0||Array.isArray(o.labels)&&o.labels.length<=hr&&o.labels.every(Bf))&&(o.fields===void 0||Array.isArray(o.fields)&&o.fields.length<=pb&&o.fields.every(qf))&&(o.assignee===void 0||o.assignee===null||nb(o.assignee))&&(o.container===void 0||o.container===null||oa(o.container))&&(o.progress===void 0||o.progress===null||vf(o.progress))&&eo(o.updatedAt,64)&&(o.parent===void 0||o.parent===null||tp(o.parent)),ra=(o)=>Object(o)===o&&!Array.isArray(o)&&to(o.id,1024)&&ac(o.body,65536)&&eo(o.createdAt,64)&&(o.author===null||nb(o.author)),ca=(o)=>tp(o)&&eo(o.description,262144)&&(o.comments===void 0||Array.isArray(o.comments)&&o.comments.length<=hr&&o.comments.every(ra))&&(o.children===void 0||Array.isArray(o.children)&&o.children.length<=hr&&o.children.every(tp))&&(o.childrenMore===void 0||o.childrenMore===!0||o.childrenMore===!1),pa=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&Array.isArray(o.items)&&o.items.length<=hr&&o.items.every(tp)&&eo(o.cursor,cp)&&(o.hasMore===!0||o.hasMore===!1)},_a=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&(o.item===null||ca(o.item))},ta=(o)=>Object(o)===o&&!Array.isArray(o)&&to(o.name,256)&&Array.isArray(o.stateFilters)&&o.stateFilters.length<=bc&&o.stateFilters.every((r)=>to(r,bc))&&(o.people===!0||o.people===!1)&&(o.priority===!0||o.priority===!1),bb=(o,r)=>{if(!o||!("op"in o)||!("result"in o)||r!==void 0&&o.op!==r)return!1;if(o.op==="list")return pa(o.result);if(o.op==="get")return _a(o.result);if(o.op==="filters")return ta(o.result);return!1},X_=({envelope:o,nextId:r,send:c})=>{let p=async(_)=>{let n=await c({...o,type:"tracker",id:r(),payload:_});if(!bb(n,_.op))throw new O("HOST_REJECTED","Host did not return tracker data.");return n};return{list:async(_={})=>{let n=await p({op:"list",options:Yf(_)});if(n.op!=="list")throw new O("HOST_REJECTED","Host did not return tracker items.");return n.result},get:async(_)=>{let n=await p({op:"get",id:L_(_,rp,"Item id")});if(n.op!=="get")throw new O("HOST_REJECTED","Host did not return the tracker item.");return n.result},filters:async()=>{let _=await p({op:"filters"});if(_.op!=="filters")throw new O("HOST_REJECTED","Host did not return tracker filters.");return _.result}}};var na=(o)=>("key"in o)&&("metaKey"in o)&&("ctrlKey"in o),ba=(o)=>(o.metaKey||o.ctrlKey)&&!o.altKey&&!o.shiftKey&&o.key.toLowerCase()==="s",fb=()=>Promise.reject(new O("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),np=()=>Promise.reject(new O("BAD_PATH",`File path must be 1 to ${qc} characters without NUL or backslash.`)),bp=(o)=>{if(o===void 0)return;if(Object(o)!==o||Array.isArray(o)||o.scope!==void 0&&o.scope!=="instance"&&o.scope!=="device")throw new O("HOST_REJECTED",'Storage scope must be "instance" or "device".');return o.scope==="device"?"device":void 0},M=(o)=>{return o.value+=1,`oc-${o.value}`},V_=(o={})=>{let r=o.target??("window"in globalThis?window:null);if(!r)throw new O("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let c=o.acceptSource??((t)=>t===r.parent),p=o.requestTimeoutMs??x_,_=o.trackerTimeoutMs??A_,n=new Set,b=new Set,i=new Set,a=new Set,T=new Set,E=new Set,x=new Set,k=new Set,I=new Set,w=new Set,u=new Set,X=new Set,V=[],Vo=null,mo=null,kr=new Set,Bo=new Set,qo=null,fr=null,Dr=!1,zo=new Map,Do=new Map,Ko=new Map,so=!1,C={value:0},A=null,vo=null,pc=!1,_c=!1,dt=null,Lt=(t)=>{if(!t)return null;return{sessionId:t.id,phase:t.busy?"started":"completed"}},bo=(t)=>{r.parent.postMessage(t,"*")},Xt=()=>{if(so||r.parent===r||X.size===0||A?.features?.lateGenerateResults!==!0)return;bo({channel:R,v:g,type:"generate-late-listen"})},y=(t,f)=>{for(let h of t)try{h(f)}catch(U){console.error(U)}},Vt=(t)=>{if(!(t instanceof MessageEvent))return;if(!c(t.source))return;let f=P_(t.data);if(!f)return;if(f.type==="workspace"){let U=Do.get(f.payload.subscriptionId);if(U)y([U],f.payload.snapshot);return}if(f.type==="shells"){let U=Ko.get(f.payload.subscriptionId);if(U)y([U],f.payload.snapshot);return}if(f.type==="knowledge"||f.type==="workflow-runs")return Fp.push(f);if(f.type==="opencode-plugin-options")return lp.push(f);if(f.type==="microphone-audio"||f.type==="microphone-ended"){Zp.handleMessage(f);return}if(f.type==="ready"){if(A=f.payload,vo=Lt(f.payload.session),Yp.onReady(f.payload.features?.pageDirtyGuard===!0),y(n,f.payload),y(b,f.payload.directory),y(i,f.payload.session),vo)y(a,vo);if(y(T,f.payload.connection),y(E,f.payload.settings),y(x,f.payload.item),f.payload.block)y(k,f.payload.block);Xt();return}if(f.type==="service-event"){y(I,f.payload);return}if(f.type==="generate-late"){if(X.size===0)V.push(f.payload);else y(X,f.payload);return}if(f.type==="directory"){if(A)A={...A,directory:f.payload.directory};y(b,f.payload.directory);return}if(f.type==="session"){if(A)A={...A,session:f.payload.session};if(!f.payload.session)vo=null;else if(vo?.sessionId!==f.payload.session.id)vo=Lt(f.payload.session);y(i,f.payload.session);return}if(f.type==="session-lifecycle"){vo=f.payload,y(a,f.payload);return}if(f.type==="connection"){if(A)A={...A,connection:f.payload.connection};y(T,f.payload.connection);return}if(f.type==="settings"){if(A)A={...A,settings:f.payload.settings};y(E,f.payload.settings);return}if(f.type==="item"){if(A)A={...A,item:f.payload.item};y(x,f.payload.item);let U=t.ports[0];U?.postMessage(null),U?.close();return}if(f.type==="status-control-event"){y(w,f.payload);return}if(f.type==="popover-closed"){y(u,f.payload);return}if(f.type==="action"){let U=(H)=>{if(!so)bo({channel:R,v:g,type:"action-result",id:f.id,payload:H})},K=mo;if(!K){U({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>K(f.payload)).then(()=>U({ok:!0}),(H)=>{let oo=(H instanceof Error?H.message:String(H)).trim();U({ok:!1,error:(oo||"Action failed.").slice(0,nc)})});return}if(f.type==="file-open"){let U=f.payload;if(fr&&_n(fr,U))return;fr=U,y(kr,f.payload);return}if(f.type==="file-saved"){y(Bo,f.payload.version);return}if(f.type==="file-snapshot"){let U=(oo)=>{if(!so)bo({channel:R,v:g,type:"file-snapshot-result",id:f.id,payload:oo})},K=(oo)=>U({error:(oo.trim()||"Could not read the edited file.").slice(0,nc)}),H=qo;if(!H){K("This extension does not edit files.");return}Promise.resolve().then(()=>H(f.payload.purpose)).then((oo)=>{if(ep(oo)>Yc){K(`The file is over ${Yc} ${"bytes"in oo?"bytes":"characters"}.`);return}if(oo.version.length>Zc){K(`The snapshot version is over ${Zc} characters.`);return}U({snapshot:"bytes"in oo?{bytes:oo.bytes,version:oo.version}:{content:oo.content,version:oo.version}})},(oo)=>K(oo instanceof Error?oo.message:String(oo)));return}if(f.type==="resolve"){let U=(H)=>{bo({channel:R,v:g,type:"resolve-result",id:f.id,payload:H})},K=Vo;if(!K){U({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>K(f.payload)).then((H)=>U({item:H?Ar(H):null}),(H)=>{let oo=(H instanceof Error?H.message:String(H)).trim();U({error:(oo||"Command failed.").slice(0,nc)})});return}let h=zo.get(f.id);if(!h)return;if(clearTimeout(h.timer),zo.delete(f.id),f.ok){h.resolve(f.payload);return}h.reject(new O(f.code,f.error))},j=(t,f=p)=>{if(so||r.parent===r)return Promise.reject(new O("HOST_UNAVAILABLE","No host frame. This page is not in an iframe."));return new Promise((h,U)=>{let K=setTimeout(()=>{zo.delete(t.id),U(new O("HOST_TIMEOUT","Host did not answer in time."))},f);zo.set(t.id,{resolve:h,reject:U,timer:K}),bo(t)})},B=(t)=>j(t).then(()=>{return}),z={channel:R,v:g},Wc=(t)=>{if(!so&&r.parent!==r)bo(t)},Yp=un({envelope:z,canPost:()=>!so&&r.parent!==r,hasReady:()=>A!==null,isSupported:()=>A?.features?.pageDirtyGuard===!0,post:Wc}),Dt=()=>Wc({...z,type:"file-save"}),Zp=lt({isEnabled:()=>A?.features?.microphone===!0,envelope:z,nextId:()=>M(C),send:j,postClose:()=>{if(!so&&r.parent!==r)bo({...z,type:"microphone-close",id:M(C)})}}),Wt=(t)=>{if(!na(t)||!ba(t))return;t.preventDefault(),Dt()},yt=gn(()=>A,(t)=>{Kt(t,"escape").catch(()=>{return})}),yc=()=>{let t=A?.surface==="popover"?A.popover:void 0;if(!t)return;let f=pc||_c;if(dt===f)return;dt=f,Jt(t.id,f).catch(()=>{return})},Hc=()=>{if(A?.surface!=="popover"||pc)return;pc=!0,yc()},Ht=(t)=>{if(A?.surface!=="popover"||t.relatedTarget!==null||!pc)return;pc=!1,yc()},mt=()=>{if(A?.surface!=="popover"||_c)return;_c=!0,yc()},zt=()=>{if(A?.surface!=="popover"||!_c)return;_c=!1,yc()},Qp=async(t,f)=>{if(t.kind!=="projects")J(t.projectId);let h=M(C);Do.set(h,f);try{await B({...z,type:"workspace-subscribe",id:M(C),payload:{subscriptionId:h,query:t}})}catch(U){if(Do.delete(h),!so)bo({...z,type:"workspace-unsubscribe",id:M(C),payload:{subscriptionId:h}});throw U}return()=>{if(!Do.delete(h)||so)return;bo({...z,type:"workspace-unsubscribe",id:M(C),payload:{subscriptionId:h}})}},sf=async(t,f)=>{if(t.kind==="session")J(t.sessionId);if(t.kind==="project")J(t.projectId);let h=M(C);Ko.set(h,f);try{await B({...z,type:"shells-subscribe",id:M(C),payload:{subscriptionId:h,scope:t}})}catch(U){if(Ko.delete(h),!so)bo({...z,type:"shells-unsubscribe",id:M(C),payload:{subscriptionId:h}});throw U}return()=>{if(!Ko.delete(h)||so)return;bo({...z,type:"shells-unsubscribe",id:M(C),payload:{subscriptionId:h}})}},mc=async(t)=>{if("key"in t&&(t.key.length===0||t.key.length>Bp))throw new O("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(t.op==="set"&&!Hr(t.value))throw new O("HOST_REJECTED","Storage values must be JSON.");if(t.op==="set"&&new TextEncoder().encode(JSON.stringify(t.value)).length>qp)throw new O("HOST_REJECTED","Storage value exceeds 64 KiB.");if(t.scope==="device"&&A?.features?.deviceStorage!==!0)throw new O("UNSUPPORTED","This host does not support device storage.");let f=await j({...z,type:"storage",id:M(C),payload:t});if(!f||!("storage"in f)||f.op!==t.op)throw new O("HOST_REJECTED","Host did not return storage data.");return f},Kt=(t,f)=>A?.features?.popovers!==!0&&!(A?.surface==="popover"&&A.popover?.id===t)&&f_(A)!==t?Promise.reject(new O("UNSUPPORTED","This host does not support popovers.")):B({...z,type:"popover-close",id:M(C),payload:f?{id:t,reason:f}:{id:t}}),Jt=(t,f)=>A?.features?.popovers!==!0&&!(A?.surface==="popover"&&A.popover?.id===t)?Promise.reject(new O("UNSUPPORTED","This host does not support popovers.")):B({...z,type:"popover-anchor",id:M(C),payload:{id:t,active:f}}),Fp=cb({send:j,post:bo,emit:y,nextId:()=>M(C),isDisposed:()=>so}),lp=kn({send:j,emit:y,nextId:()=>M(C),refuse:(t,f)=>Promise.reject(new O(t,f)),hostSupportsOptions:()=>A?.features?.opencodePluginOptions===!0});return r.addEventListener("message",Vt),bo({...z,type:"hello"}),r.addEventListener("keydown",yt,!0),r.addEventListener("pointerover",Hc),r.addEventListener("pointermove",Hc),r.addEventListener("pointerout",Ht),r.addEventListener("focus",mt),r.addEventListener("blur",zt),{onAction:(t)=>{return mo=t,()=>{if(mo===t)mo=null}},...qn(j,()=>M(C),J,(t)=>Promise.reject(new O("HOST_REJECTED",t))),onProjects:(t)=>Qp({kind:"projects"},(f)=>{if(f.kind==="projects")t(f)}),onWorktrees:(t,f)=>Qp({kind:"worktrees",projectId:t},(h)=>{if(h.kind==="worktrees")f(h)}),onSessions:(t,f)=>Qp({kind:"sessions",projectId:t},(h)=>{if(h.kind==="sessions")f(h)}),onRunningShells:(t,f)=>sf(t,f),...Fp.calls,readShellOutput:async(t,f)=>{J(t,zc);let h=f?.cursor;if(h!==void 0&&(!Number.isInteger(h)||h<0))throw new O("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let U=f?.tailBytes;if(U!==void 0&&(!Number.isInteger(U)||U<1||U>Kc))throw new O("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${Kc}.`);let H=await j({...z,type:"shell-output",id:M(C),payload:{shellId:t,cursor:h,tailBytes:U}});if(!H||typeof H.output!=="string"||!Number.isFinite(H.cursor))throw new O("HOST_REJECTED","Host did not return shell output.");return H},stopShell:async(t)=>{if(J(t,zc),(await j({...z,type:"shell-stop",id:M(C),payload:{shellId:t}}))?.stopped!==!0)throw new O("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(t,f)=>{J(t),await B({...z,type:"open-session",id:M(C),payload:{sessionId:t,messageId:f?.messageId}})},storage:{get:async(t,f)=>{let h=bp(f),U={op:"get",key:t};if(h)U.scope=h;let K=await mc(U);return K.op==="get"&&K.found?K.value:void 0},set:async(t,f,h)=>{let U=bp(h),K={op:"set",key:t,value:f};if(U)K.scope=U;await mc(K)},delete:async(t,f)=>{let h=bp(f),U={op:"delete",key:t};if(h)U.scope=h;await mc(U)},keys:async(t)=>{let f=bp(t),h={op:"keys"};if(f)h.scope=f;let U=await mc(h);if(U.op!=="keys")throw new O("HOST_REJECTED","Expected storage keys.");return U.keys}},...An(n,()=>A),onDirectory:(t)=>{if(b.add(t),A)t(A.directory);return()=>{b.delete(t)}},onSession:(t)=>{if(i.add(t),A)t(A.session);return()=>{i.delete(t)}},onSessionLifecycle:(t)=>{if(a.add(t),vo)t(vo);return()=>{a.delete(t)}},onConnection:(t)=>{if(T.add(t),A)t(A.connection);return()=>{T.delete(t)}},onSettings:(t)=>{if(E.add(t),A)t(A.settings);return()=>{E.delete(t)}},onItem:(t)=>{if(x.add(t),A)t(A.item);return()=>{x.delete(t)}},onBlock:(t)=>{if(k.add(t),A?.block)t(A.block);return()=>{k.delete(t)}},onServiceEvent:(t)=>{return I.add(t),()=>{I.delete(t)}},onStatusControl:(t)=>{return w.add(t),()=>{w.delete(t)}},onPopoverClosed:(t)=>{return u.add(t),()=>{u.delete(t)}},setStatusControls:(t)=>{if(A?.features?.statusControls!==!0)return Promise.reject(new O("UNSUPPORTED","This host does not support status controls."));if(!et(t))return Promise.reject(new O("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options."));return B({...z,type:"status-controls",id:M(C),payload:{controls:t}})},openPopover:(t)=>{if(A?.features?.popovers!==!0)return Promise.reject(new O("UNSUPPORTED","This host does not support popovers."));if(!b_(t))return Promise.reject(new O("HOST_REJECTED","Popover requests need bounded geometry and JSON data."));return B({...z,type:"popover-open",id:M(C),payload:t})},closePopover:Kt,setPopoverAnchorActive:Jt,onResolve:(t)=>{return Vo=t,()=>{if(Vo===t)Vo=null}},toast:(t)=>{let f=t.message.trim();if(!f||f.length>lc)return Promise.reject(new O("HOST_REJECTED",`Toast message must contain 1 to ${lc} characters.`));if(t.copy&&t.copy!==!0&&(!t.copy.text.length||t.copy.text.length>jc))return Promise.reject(new O("HOST_REJECTED",`Toast copy text must contain 1 to ${jc} characters.`));return B({channel:R,v:g,type:"toast",id:M(C),payload:{...t,message:f}})},openUrl:(t)=>B({channel:R,v:g,type:"open-url",id:M(C),payload:{url:t}}),...Gn(B,()=>M(C),(t)=>Promise.reject(new O("HOST_REJECTED",t))),answerBlock:(t)=>B({channel:R,v:g,type:"block-answer",id:M(C),payload:{text:t.trim().slice(0,T_)}}),writeClipboard:(t)=>B({channel:R,v:g,type:"clipboard-write",id:M(C),payload:{text:t}}),compose:(t)=>B({channel:R,v:g,type:"compose",id:M(C),payload:t}),attach:(t)=>B({channel:R,v:g,type:"attach",id:M(C),payload:Ar(t)}),startSession:async(t)=>{if(t.projectId!==void 0)J(t.projectId);let f=t.worktree;if(f&&f!==!0)if(f.kind==="existing")J(f.directory);else{if(f.name!==void 0)J(f.name,200);if(f.baseBranch!==void 0)J(f.baseBranch,200)}let h=await j({channel:R,v:g,type:"start-session",id:M(C),payload:h_(t)},o.requestTimeoutMs??180000);if(!E_(h))throw new O("HOST_REJECTED","Host did not return a session.");return h},prompt:(t)=>j({channel:R,v:g,type:"prompt",id:M(C),payload:U_(t)}).then((f)=>{if(!S_(f))throw new O("HOST_REJECTED","Host did not return a prompt result.");return f}),...Qn(B,()=>M(C),(t,f)=>Promise.reject(new O(t,f)),()=>A?.features?.sessionLinks===!0),...an(j,()=>M(C),(t,f)=>Promise.reject(new O(t,f)),()=>A?.features?.modelPicker===!0),...En(j,()=>M(C),(t,f)=>Promise.reject(new O(t,f)),()=>A?.features?.notify===!0),...rn(B,()=>M(C),(t,f)=>Promise.reject(new O(t,f)),()=>A?.features?.statusSummary===!0?A.statusScope:void 0),...lp.calls,close:()=>B({channel:R,v:g,type:"close",id:M(C)}),oauthStart:()=>B({channel:R,v:g,type:"oauth-start",id:M(C)}),oauthDisconnect:()=>B({channel:R,v:g,type:"oauth-disconnect",id:M(C)}),request:(t)=>(fc(t.path)?j({channel:R,v:g,type:"request",id:M(C),payload:t}):fb()).then((f)=>{if(!pp(f))throw new O("HOST_REJECTED","Host request result was empty.");return f}),serviceRequest:jn(j,()=>M(C),(t,f)=>Promise.reject(new O(t,f)),fb,()=>A?.features?.serviceBytes===!0),serviceStatus:()=>j({channel:R,v:g,type:"service-status",id:M(C)}).then((t)=>{if(!C_(t))throw new O("HOST_REJECTED","Host did not return service status.");return t}),tracker:X_({envelope:z,nextId:()=>M(C),send:(t)=>j(t,_)}),readFile:(t)=>(mr(t)?j({channel:R,v:g,type:"file-read",id:M(C),payload:{path:t}}):np()).then((f)=>{if(!M_(f))throw new O("HOST_REJECTED","Host did not return file content.");return f}),writeFile:(t,f)=>{if(!mr(t))return np();if(f.length>vc)return Promise.reject(new O("FILE_TOO_LARGE",`Content is over ${vc} characters.`));return j({channel:R,v:g,type:"file-write",id:M(C),payload:{path:t,content:f}}).then((h)=>{if(!G_(h))throw new O("HOST_REJECTED","Host did not confirm the write.");return h})},listDir:(t)=>(mr(t)?j({channel:R,v:g,type:"file-list",id:M(C),payload:{path:t}}):np()).then((f)=>{if(!I_(f))throw new O("HOST_REJECTED","Host did not return directory entries.");return f}),stat:(t)=>(mr(t)?j({channel:R,v:g,type:"file-stat",id:M(C),payload:{path:t}}):np()).then((f)=>{if(!N_(f))throw new O("HOST_REJECTED","Host did not return file status.");return f}),generate:(t)=>{let f=t.prompt.trim(),h=t.system?.trim();if(f.length===0||f.length>ec)return Promise.reject(new O("HOST_REJECTED",`Prompt must be 1 to ${ec} characters.`));if(h!==void 0&&(h.length===0||h.length>op))return Promise.reject(new O("HOST_REJECTED",`System prompt must be 1 to ${op} characters.`));let U=t.maxOutputTokens===void 0?void 0:Math.min(s_,Math.max(1,Math.floor(t.maxOutputTokens)));if(U!==void 0&&!Number.isFinite(U))return Promise.reject(new O("HOST_REJECTED","maxOutputTokens must be a number."));let K={prompt:f};if(h!==void 0)K.system=h;if(U!==void 0)K.maxOutputTokens=U;return j({channel:R,v:g,type:"generate",id:M(C),payload:K},o.requestTimeoutMs??O_).then((H)=>{if(!u_(H))throw new O("HOST_REJECTED","Host did not return generated text.");return H})},onLateGenerateResult:(t)=>{X.add(t);for(let f of V.splice(0))y([t],f);return Xt(),()=>{X.delete(t)}},openMicrophone:Zp.open,setBadge:(t)=>B({channel:R,v:g,type:"badge",id:M(C),payload:{count:R_(t)}}),setHeight:(t)=>B({channel:R,v:g,type:"resize",id:M(C),payload:{height:g_(t)}}),onFileOpen:(t)=>{if(kr.add(t),!Dr)Dr=!0,r.addEventListener("keydown",Wt,!0);if(fr)t(fr);return()=>{kr.delete(t)}},onFileSnapshot:(t)=>{return qo=t,()=>{if(qo===t)qo=null}},onFileSaved:(t)=>{return Bo.add(t),()=>{Bo.delete(t)}},reportFileChange:(t)=>Wc({...z,type:"file-change",payload:{dirty:t.dirty,edited:t.edited}}),requestFileSave:Dt,reportFileUnsupported:()=>Wc({...z,type:"file-unsupported"}),reportPageDirty:Yp.report,dispose:()=>{Yp.dispose();for(let t of Do.keys())bo({...z,type:"workspace-unsubscribe",id:M(C),payload:{subscriptionId:t}});Do.clear();for(let t of Ko.keys())bo({...z,type:"shells-unsubscribe",id:M(C),payload:{subscriptionId:t}});if(Ko.clear(),Fp.dispose(),lp.dispose(),Zp.release(),so=!0,Vo=null,mo=null,qo=null,kr.clear(),Bo.clear(),Dr)r.removeEventListener("keydown",Wt,!0);r.removeEventListener("message",Vt),r.removeEventListener("keydown",yt,!0),r.removeEventListener("pointerover",Hc),r.removeEventListener("pointermove",Hc),r.removeEventListener("pointerout",Ht),r.removeEventListener("focus",mt),r.removeEventListener("blur",zt);for(let t of zo.values())clearTimeout(t.timer),t.reject(new O("HOST_UNAVAILABLE","Host client was disposed."));zo.clear(),n.clear(),b.clear(),i.clear(),a.clear(),T.clear(),E.clear(),x.clear(),k.clear(),I.clear(),w.clear(),u.clear(),X.clear(),V.length=0}}};var ab=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var PE=new Set(ab);var ib=["none","agent","user"];var LE=new Set(ib);var fa=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],aa=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],Tb=(o,r)=>{r.style.colorScheme=o.mode;for(let[c,p]of fa)r.style.setProperty(c,o.tokens[p]);for(let[c,p,_]of aa){let n=o.tokens[_]??"";r.style.setProperty(c,n),r.style.setProperty(p,n)}r.style.setProperty("font-family",o.tokens.font),r.style.setProperty("font-size",o.tokens.fontSize??"0.875rem"),r.style.setProperty("line-height","1.45"),r.style.setProperty("color",o.tokens.foreground)},D_=(o,r)=>{if(Tb(o.theme,r),r.dataset)r.dataset.ocSurface=o.surface,r.dataset.ocTheme=o.theme.mode};var ia={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg",primary:"primary","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},ro=(o,r)=>`var(--${o}, var(--oc-${ia[o]}, ${r}))`,Ur=ro("surface-background","transparent"),ic=ro("surface-elevated","transparent"),z_=ro("surface-elevated-foreground","inherit"),P=ro("surface-foreground","inherit"),W=ro("surface-muted-foreground","gray"),fp=ro("interactive-border","currentColor"),Eb=ro("interactive-hover","transparent"),W_=ro("interactive-selection","transparent"),y_=ro("interactive-selection-foreground","inherit"),ip=ro("primary","currentColor"),Sb=ro("primary-text","inherit"),Tc=ro("error-text","inherit"),Ta=ro("font-sans","inherit"),H_=ro("font-mono","monospace"),xc=ro("radius","9px"),or=`calc(${xc} - 2px)`,xb=`calc(${xc} - 4px)`,sb=(o)=>`calc(${xc} * ${o} / 9)`,Sc=(o,r,c="transparent")=>`color-mix(in srgb, ${o} ${r}, ${c})`,L=(o,r,c)=>Sc(o,`${r}%`,c),Ec="var(--oc-sdk-ink)",Jr=ro("status-error","red"),m_=(o,r="0.5px")=>`box-shadow: inset 0 0 0 ${r} ${o};`,Ob=`outline: 1.5px solid ${L(P,60)}; outline-offset: -1.5px;`,Kr="border-color: transparent; box-shadow: none;",kb=(o)=>`color(from ${Jr} xyz-d65 calc(clamp(0, (${o}) * 99999, 1) * 0.9505) clamp(0, (${o}) * 99999, 1) calc(clamp(0, (${o}) * 99999, 1) * 1.089))`,Ea=`
:where(:root) { accent-color: ${P}; caret-color: ${ip}; }
:root {
  --oc-sdk-ink: ${Ur};
  --oc-sdk-danger-ink: ${Ur};
  --oc-sdk-danger-away: ${Jr};
  --oc-sdk-edge: ${L(P,8)};
  --oc-sdk-field-bg: ${ic};
  --oc-sdk-raised-bg: ${Ur};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.07);
  --oc-sdk-trigger: 6%;
  --oc-sdk-trigger-hover: 9%;
  --oc-sdk-trigger-open: 11%;
  --oc-sdk-float-surface: ${Ur};
  --oc-sdk-float-fg: ${P};
  --oc-sdk-float-muted: ${L(P,25,W)};
  --oc-sdk-float-opacity: 86%;
  --oc-sdk-float-filter: blur(22px) brightness(1.15) saturate(1.2);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.09);
  --oc-sdk-float: 0 2px 6px -2px rgb(0 0 0 / 0.07), 0 16px 36px -10px rgb(0 0 0 / 0.16);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${L(P,8)};
  --oc-sdk-field-bg: ${L(Ur,50,ic)};
  --oc-sdk-raised-bg: ${ic};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.2);
  --oc-sdk-trigger: 7%;
  --oc-sdk-trigger-hover: 10%;
  --oc-sdk-trigger-open: 12%;
  --oc-sdk-float-surface: ${ic};
  --oc-sdk-float-fg: ${z_};
  --oc-sdk-float-muted: ${L(z_,25,W)};
  --oc-sdk-float-opacity: 78%;
  --oc-sdk-float-filter: blur(26px) brightness(0.56) saturate(1.65);
  --oc-sdk-float-edge: rgb(255 255 255 / 0.07);
  --oc-sdk-float: 0 2px 6px 0 rgb(0 0 0 / 0.18), 0 18px 44px -10px rgb(0 0 0 / 0.5);
}
@supports (color: rgb(from red r g b / 1)) {
  :root { --oc-sdk-ink: rgb(from ${Ur} r g b / 1); --oc-sdk-float-surface: rgb(from ${Ur} r g b / 1); }
  :root[data-oc-theme="dark"] { --oc-sdk-float-surface: rgb(from ${ic} r g b / 1); }
}
@supports (color: color(from red xyz-d65 calc(x * 1) y z)) {
  :root { --oc-sdk-danger-ink: ${kb("0.179 - y")}; --oc-sdk-danger-away: ${kb("y - 0.179")}; }
}`,ap=(o)=>{let r=ro(`status-${o}`,"currentColor");return`
.oc-sdk[data-tone="${o}"], .oc-sdk [data-tone="${o}"] { --oc-sdk-tone: ${r}; --oc-sdk-tone-text: ${ro(`${o}-text`,"inherit")}; }`},S=(o)=>`calc(${o}rem / 14)`,Sa=`
.oc-sdk { box-sizing: border-box; font-size: 0.875rem; line-height: 1.45; }
.oc-sdk *, .oc-sdk *::before, .oc-sdk *::after { box-sizing: border-box; }
.oc-sdk [hidden] { display: none; }
/* :where() keeps the reset at zero specificity so every primitive class below overrides it. */
:where(.oc-sdk) :where(button, input, textarea), :where(button.oc-sdk, input.oc-sdk, textarea.oc-sdk) { font: inherit; color: inherit; margin: 0; }
:where(.oc-sdk) :where(button), :where(button.oc-sdk) { cursor: pointer; background: none; border: 0; padding: 0; }
.oc-sdk button:disabled, button.oc-sdk:disabled, .oc-sdk[aria-disabled="true"], .oc-sdk [aria-disabled="true"] { opacity: .5; pointer-events: none; }

.oc-sdk-btn { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: ${S(8)}; height: ${S(32)}; padding: 0 ${S(12)}; border: 1px solid transparent; font-size: 0.875rem; font-weight: 500; line-height: 1; white-space: nowrap; }
.oc-sdk-btn[data-size="sm"] { gap: ${S(6)}; height: ${S(28)}; padding: 0 ${S(10)}; font-size: 0.8125rem; }
.oc-sdk-btn[data-size="xs"] { gap: ${S(4)}; height: ${S(24)}; padding: 0 ${S(8)}; font-size: 0.75rem; }
.oc-sdk-btn[data-loading="true"] { opacity: .5; pointer-events: none; }
.oc-sdk-btn .oc-sdk-spinner-ring { width: ${S(14)}; height: ${S(14)}; }
.oc-sdk-btn-state { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
.oc-sdk-btn[data-feedback] > .oc-sdk-btn-label { opacity: 0; }
.oc-sdk-announcer { position: fixed; inset: 0 auto auto 0; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.oc-sdk-field { display: flex; flex-direction: column; gap: ${S(4)}; min-width: 0; }
.oc-sdk-field-label { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-field-note { font-size: 0.75rem; }
.oc-sdk-input { display: block; width: 100%; min-width: 0; height: ${S(32)}; padding: 0 ${S(10)}; border: 0; font-size: 0.875rem; line-height: 1.45; appearance: none; }
textarea.oc-sdk-input { height: auto; padding: ${S(8)} ${S(10)}; resize: vertical; }

.oc-sdk-search { position: relative; min-width: 0; }
.oc-sdk-search .oc-sdk-input { padding-inline: ${S(34)}; }
.oc-sdk-search-icon { position: absolute; inset-inline-start: ${S(11)}; top: 50%; transform: translateY(-50%); pointer-events: none; }
.oc-sdk-search-clear { position: absolute; inset-inline-end: ${S(4)}; top: 50%; transform: translateY(-50%); display: none; align-items: center; justify-content: center; width: ${S(24)}; height: ${S(24)}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-clear { display: inline-flex; }

.oc-sdk-select { position: relative; display: flex; flex-direction: column; gap: ${S(4)}; min-width: 0; }
.oc-sdk-trigger { display: inline-flex; align-items: center; gap: ${S(6)}; align-self: flex-start; width: auto; max-width: 100%; min-width: 0; height: ${S(28)}; padding: 0 ${S(10)}; border: 1px solid transparent; font-size: 0.8125rem; text-align: start; }
.oc-sdk-trigger-value { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-trigger-chevron { flex: 0 0 auto; }
.oc-sdk-popup { position: fixed; z-index: 50; display: flex; flex-direction: column; min-width: ${S(160)}; max-width: calc(100vw - ${S(16)}); max-height: min(${S(320)}, calc(100vh - ${S(16)})); overflow: auto; padding: ${S(4)}; border: 1px solid transparent; }
.oc-sdk-popup-search { flex: 0 0 auto; padding: ${S(2)} ${S(2)} ${S(4)}; }
.oc-sdk-popup-search .oc-sdk-input { height: ${S(28)}; font-size: 0.8125rem; }
.oc-sdk-option { display: flex; align-items: center; gap: ${S(8)}; width: 100%; min-height: ${S(28)}; padding: ${S(4)} ${S(8)}; font-size: 0.8125rem; text-align: start; }
.oc-sdk-option-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-option-hint { flex: 0 0 auto; font-size: 0.75rem; }
.oc-sdk-option-check { flex: 0 0 auto; display: inline-flex; width: ${S(14)}; visibility: hidden; }
.oc-sdk-option[aria-selected="true"] > .oc-sdk-option-check { visibility: visible; }
.oc-sdk-popup-empty { padding: ${S(8)}; font-size: 0.8125rem; }

.oc-sdk-check { display: inline-flex; align-items: flex-start; gap: ${S(8)}; width: 100%; text-align: start; }
.oc-sdk-check-box { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: ${S(14)}; height: ${S(14)}; margin-top: ${S(3)}; border: 1px solid transparent; }
.oc-sdk-check-box > svg { display: none; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box > svg { display: block; }
.oc-sdk-check-thumb { flex: 0 0 auto; position: relative; width: ${S(28)}; height: ${S(16)}; margin-top: ${S(2)}; --oc-sdk-thumb-travel: ${S(12)}; }
.oc-sdk-check-thumb:dir(rtl) { --oc-sdk-thumb-travel: ${S(-12)}; }
.oc-sdk-check-thumb::after { content: ""; position: absolute; top: ${S(2)}; inset-inline-start: ${S(2)}; width: ${S(12)}; height: ${S(12)}; }
.oc-sdk-check-text { display: flex; flex-direction: column; min-width: 0; }
.oc-sdk-check-label { font-size: 0.875rem; }
.oc-sdk-check-desc { font-size: 0.75rem; }

.oc-sdk-tabs { position: relative; display: inline-flex; gap: ${S(2)}; padding: ${S(2)}; max-width: 100%; overflow: auto; }
.oc-sdk-tab { display: inline-flex; align-items: center; gap: ${S(6)}; height: ${S(28)}; padding: 0 ${S(10)}; border: 1px solid transparent; font-size: 0.8125rem; font-weight: 500; white-space: nowrap; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tab { position: relative; height: ${S(24)}; }
.oc-sdk-tabs-indicator { position: absolute; top: 0; left: 0; border: 1px solid transparent; pointer-events: none; }
.oc-sdk-tab-count { font-size: 0.75rem; font-variant-numeric: tabular-nums; }

.oc-sdk-badge { display: inline-flex; align-items: center; padding: ${S(1)} ${S(6)}; font-size: ${S(11)}; font-weight: 500; line-height: ${S(16)}; white-space: nowrap; }

.oc-sdk-list { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.oc-sdk-row { display: flex; align-items: center; gap: ${S(8)}; width: 100%; min-height: ${S(28)}; padding: ${S(4)} ${S(8)}; text-align: start; }
.oc-sdk-row-lead { flex: 0 0 auto; width: ${S(64)}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
.oc-sdk-row-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-row-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-meta { flex: 0 0 auto; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-list-empty { padding: ${S(16)} ${S(8)}; text-align: center; font-size: 0.8125rem; }

.oc-sdk-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${S(4)}; padding: ${S(40)} ${S(16)}; text-align: center; }
.oc-sdk-empty-title { margin: 0; font-size: 0.8125rem; font-weight: 600; }
.oc-sdk-empty-body { margin: 0; max-width: 32rem; font-size: 0.8125rem; }
.oc-sdk-empty-action { margin-top: ${S(12)}; }

@keyframes oc-sdk-spin { to { transform: rotate(360deg); } }
.oc-sdk-spinner { display: inline-flex; align-items: center; gap: ${S(8)}; font-size: 0.8125rem; }
.oc-sdk-spinner-ring { width: ${S(16)}; height: ${S(16)}; border: 2px solid transparent; animation: oc-sdk-spin .8s linear infinite; }
.oc-sdk-spinner[data-size="sm"] .oc-sdk-spinner-ring { width: ${S(12)}; height: ${S(12)}; }

.oc-sdk-banner { display: flex; align-items: flex-start; gap: ${S(10)}; padding: ${S(10)} ${S(12)}; border: 1px solid transparent; }
.oc-sdk-banner-icon { flex: 0 0 auto; margin-top: ${S(1.5)}; }
.oc-sdk-banner-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: ${S(2)}; }
.oc-sdk-banner-title { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-banner-body { font-size: 0.8125rem; }
.oc-sdk-banner-action { flex: 0 0 auto; }

.oc-sdk-separator { display: flex; align-items: center; gap: ${S(8)}; width: 100%; margin: ${S(8)} 0; font-size: 0.75rem; }
.oc-sdk-separator::before, .oc-sdk-separator::after { content: ""; flex: 1 1 auto; height: 1px; }
.oc-sdk-separator[data-labeled="false"]::after { display: none; }
.oc-sdk-popup > .oc-sdk-separator { width: auto; margin: ${S(2)} ${S(-4)}; }

.oc-sdk-progress { display: flex; flex-direction: column; gap: ${S(4)}; min-width: 0; }
.oc-sdk-progress-label { display: flex; justify-content: space-between; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-progress-track { height: ${S(6)}; overflow: hidden; }
.oc-sdk-progress-fill { height: 100%; transform-origin: left; transition: transform 200ms ease-out; }
.oc-sdk-progress-fill:dir(rtl) { transform-origin: right; }
.oc-sdk-progress-value { display: inline-flex; align-items: center; gap: ${S(2)}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { font-weight: 600; }

.oc-sdk-menu { position: relative; display: inline-flex; }

.oc-sdk-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.oc-sdk-text img { display: block; max-width: 100%; margin: ${S(8)} 0; }

/* Under a finger the controls reach the app's touch sizes: rows and options 44px like its sheets, every other
   control at least 36px. Inputs keep 16px text, below which iOS zooms the page on focus. */
@media (pointer: coarse) {
  .oc-sdk-btn, .oc-sdk-input { height: ${S(40)}; }
  .oc-sdk-btn[data-size="sm"], .oc-sdk-btn[data-size="xs"], .oc-sdk-trigger, .oc-sdk-tab, .oc-sdk-tabs[data-track="true"] > .oc-sdk-tab, .oc-sdk-popup-search .oc-sdk-input { height: ${S(36)}; }
  .oc-sdk-input, .oc-sdk-popup-search .oc-sdk-input { font-size: max(16px, 0.875rem); }
  .oc-sdk-search-clear { width: ${S(36)}; height: ${S(36)}; inset-inline-end: 0; }
  .oc-sdk-row, .oc-sdk-option { min-height: ${S(44)}; }
  .oc-sdk-check { min-height: ${S(36)}; padding: ${S(8)} 0; }
  .oc-sdk-check-thumb { width: ${S(36)}; height: ${S(20)}; margin-top: 0; --oc-sdk-thumb-travel: ${S(16)}; }
  .oc-sdk-check-thumb:dir(rtl) { --oc-sdk-thumb-travel: ${S(-16)}; }
  .oc-sdk-check-thumb::after { width: ${S(16)}; height: ${S(16)}; }
}
`,Ab=`${Ea}
.oc-sdk { color: ${P}; font-family: ${Ta}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { background-image: none; ${Ob} }
.oc-sdk-mono { font-family: ${H_}; }
.oc-sdk-muted { color: ${W}; }
${ap("success")}${ap("warning")}${ap("error")}${ap("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${ip}; --oc-sdk-tone-text: ${Sb}; }

.oc-sdk-btn { border-radius: ${or}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${xb}; }
.oc-sdk-btn[data-variant="default"] { color: ${Ec}; background: ${P}; ${Kr} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${L(P,90,Ec)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${L(P,83,Ec)}; }
.oc-sdk-btn[data-variant="secondary"], .oc-sdk-btn[data-variant="outline"] { background: ${L(P,7)}; color: ${P}; ${Kr} }
.oc-sdk-btn[data-variant="outline"] { border-top-color: ${L(P,4)}; }
.oc-sdk-btn[data-variant="secondary"]:hover, .oc-sdk-btn[data-variant="outline"]:hover { background: ${L(P,11)}; }
.oc-sdk-btn[data-variant="secondary"]:active, .oc-sdk-btn[data-variant="outline"]:active, .oc-sdk-btn[data-variant="secondary"][aria-expanded="true"], .oc-sdk-btn[data-variant="outline"][aria-expanded="true"] { background: ${L(P,15)}; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; color: ${W}; }
.oc-sdk-btn[data-variant="ghost"]:hover, .oc-sdk-btn[data-variant="ghost"]:active, .oc-sdk-btn[data-variant="ghost"]:focus-visible, .oc-sdk-btn[data-variant="ghost"][aria-expanded="true"] { background: transparent; color: ${P}; }
.oc-sdk-btn[data-variant="destructive"] { background: transparent; color: ${Tc}; ${Kr} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: transparent; color: ${L(Tc,78,P)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: transparent; color: ${L(Tc,65,P)}; }
.oc-sdk-btn[data-variant="destructive-confirm"] { color: var(--oc-sdk-danger-ink); background: ${Jr}; ${Kr} }
.oc-sdk-btn[data-variant="destructive-confirm"]:hover { background: ${L(Jr,90,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="destructive-confirm"]:active { background: ${L(Jr,80,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="default"]:focus-visible, .oc-sdk-btn[data-variant="destructive-confirm"]:focus-visible { outline-offset: 1.5px; }

.oc-sdk-field-note { color: ${W}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${Tc}; }
.oc-sdk-input { border-radius: ${or}; background: var(--oc-sdk-field-bg); color: ${z_}; caret-color: ${ip}; ${m_(L(P,16))} }
.oc-sdk-input::placeholder { color: ${W}; }
.oc-sdk-input:hover:not(:focus) { background-image: none; }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${m_(L(P,45),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${m_(Jr,"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${H_}; }

.oc-sdk-search-icon, .oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${W}; }
.oc-sdk-search-clear { border-radius: ${xb}; color: ${W}; transition: color 150ms ease-out; }
.oc-sdk-search-clear:hover { background: transparent; color: ${P}; }

.oc-sdk-trigger { border-radius: ${or}; background: ${Sc(P,"var(--oc-sdk-trigger)")}; color: ${P}; ${Kr} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background: ${Sc(P,"var(--oc-sdk-trigger-hover)")}; }
.oc-sdk-trigger[aria-expanded="true"] { background: ${Sc(P,"var(--oc-sdk-trigger-open)")}; }
.oc-sdk-trigger-value[data-empty="true"] { color: ${W}; }
.oc-sdk-trigger-chevron { color: ${W}; }
.oc-sdk-popup { --surface-foreground: var(--oc-sdk-float-fg); --surface-muted-foreground: var(--oc-sdk-float-muted); border-color: var(--oc-sdk-float-edge); border-radius: ${sb(12)}; background: ${Sc("var(--oc-sdk-float-surface)","var(--oc-sdk-float-opacity)")}; -webkit-backdrop-filter: var(--oc-sdk-float-filter); backdrop-filter: var(--oc-sdk-float-filter); color: var(--oc-sdk-float-fg); box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: ${or}; }
.oc-sdk-option[data-active="true"], .oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${Eb}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${W_}; color: ${y_}; }
.oc-sdk-option-check { color: ${P}; }
.oc-sdk-option[data-destructive="true"] { color: ${Tc}; }
.oc-sdk-option-hint { color: ${W}; }
.oc-sdk-popup-empty { color: ${W}; }

.oc-sdk-check-box { border-color: ${L(P,40,fp)}; border-radius: ${sb(4)}; color: ${Ec}; transition: background 150ms ease-out, border-color 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-box { border-color: ${L(P,65,fp)}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { background: ${P}; border-color: transparent; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${L(P,16)}; transition: background 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-thumb { background: ${L(P,22)}; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${W}; transition: transform 160ms ease-out, background 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${P}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { background: ${Ec}; transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
button.oc-sdk-check:focus-visible { box-shadow: none; outline: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { background-image: none; outline: 1.5px solid ${L(P,60)}; outline-offset: 1.5px; }
.oc-sdk-check-desc { color: ${W}; }

.oc-sdk-tabs { border-radius: ${xc}; }
.oc-sdk-tabs[data-track="true"] { background: ${L(P,4)}; box-shadow: none; }
.oc-sdk-tab { border-radius: ${or}; color: ${W}; transition: color 150ms ease-out; }
.oc-sdk-tab:hover { color: ${P}; }
.oc-sdk-tab[aria-selected="true"] { color: ${y_}; background: ${W_}; border-color: transparent; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${P}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); }
.oc-sdk-tabs-indicator { border-radius: ${or}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); transition: transform 160ms ease-out, width 160ms ease-out; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tabs-indicator:not([hidden]) ~ .oc-sdk-tab[aria-selected="true"] { background: transparent; ${Kr} }
.oc-sdk-tab-count { color: ${W}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${L(P,6)}; color: ${W}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${L("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: ${or}; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${Eb}; }
.oc-sdk-row[aria-selected="true"] { background: ${W_}; color: ${y_}; }
.oc-sdk-list { border-radius: ${or}; }
.oc-sdk-list:focus-visible:not(:has(> [data-active="true"])), .oc-sdk-list:focus-visible > .oc-sdk-row[data-active="true"] { ${Ob} }
.oc-sdk-row-lead { font-family: ${H_}; color: ${W}; }
.oc-sdk-row-sub { color: ${W}; }
.oc-sdk-row-meta { color: ${W}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${W}; }

.oc-sdk-empty-body { color: ${W}; }

.oc-sdk-spinner { color: ${W}; }
.oc-sdk-spinner-ring { border-color: ${L("currentColor",24)}; border-top-color: currentColor; border-radius: 9999px; }

.oc-sdk-banner { border-color: transparent; border-radius: ${xc}; background: ${L("var(--oc-sdk-tone)",8)}; }
.oc-sdk-banner-icon { color: var(--oc-sdk-tone); }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-icon ~ .oc-sdk-banner-text > .oc-sdk-banner-title { color: ${P}; }
.oc-sdk-banner-body { color: ${W}; }

.oc-sdk-separator { color: ${W}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${L(fp,40)}; }

.oc-sdk-progress-label { color: ${W}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${L(P,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${ip}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${ro("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${ro("success-text","inherit")}; }

.oc-sdk-text a { color: ${Sb}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: ${or}; border: 1px solid ${L(fp,60)}; }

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
`,fo=`
${jp}
${Sa}
${Ab}`;var hb=`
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
`;var Aa=1500,ha=800,$c=240,zp=110,Ua=280,Ra=160,$o=32,ga=760,gt=0.4,Db=1.8,Ub=0.1,Wb="bp-view",Rb=4,io="build",Vc="C:\\Users\\hspcadmin",gb={running:"运行中",waiting:"待批准",idle:"空闲",error:"失败",unknown:"未知"},Cb="节点正在等待批准或表单答复；再次运行会再发一次任务",Ca=document.querySelector("#root"),lr=V_(),hp=!1,Oo=null,D=null,N=null,Ao="",sr=null,Y_=null,Z_=!1,nt="",Q_=!1,Mb="",Up="",Rp=null,G=new Set,gp=null,Cp=null,Gb=0,Ct=15000,Xo=null,bt=0,uo=null,Yo=null,Mt=0,jr=[],Ro=!1,nr=0,br=0,Q=1,ft=new Map,pr=new Map,po=null,go=null,Rr=!1,Zo=[],Kp=null,Mp="",Gp=new Map,yb=0,Br=[],Ib="",F_=!1,_o=null,at=!1,l_=!1,Mr=null,Nb="",q=null,it=!1,j_=!1,Gr=null,ub="",Ir=null,$r=null,Ip="",B_=!1,Sp=null,q_,Oc,xp,Tt,cr,Et,Po,Np,up,Nr,wo,sp,qr,St,Pp,kc,xt,Ic,Nc,wp,co,Uo,$p,ho,vr,dp,Lp,dr,Ac,hc,Mo,ir,tr,Xp,Vp,gr,ur,Wo,To,st,lo,jo,Qo,Lr,Co,Io,Dp,uc,xo,Er,_r,yo,v_,Uc,Ot,Rc,Op,gc,Wp,yp,Lo,kp,Go,Tr,ko,Sr,Y,Z,No,Pr,kt,dc,Fo,Fr,er,Hp,Cc,wr,no,Cr,Mc,oc;function s(o,r){let c=document.createElement("div");if(o)c.className=o;if(r!==void 0)c.textContent=r;return c}function m(o,r){let c=document.createElement("span");if(o)c.className=o;if(r!==void 0)c.textContent=r;return c}function d(o,r){let c=document.createElement("button");return c.type="button",c.className=r,c.textContent=o,c}function rr(o,r){let c=document.createElement("label");c.className="bp-field";let p=document.createElement("span");return p.textContent=o,c.append(p,r),c}function Ma(){lr.onDirectory((o)=>{Oo=o}),lr.onReady((o)=>{D_(o,document.documentElement);let r=o.surface==="page";if(document.documentElement.classList.toggle("bp-surface-panel",!r),o.directory!==void 0)Oo=o.directory;if(hp)return;if(hp=!0,Ga(),Pa(),Qb(),of(),Fb(),!r)lr.setHeight(ga).catch(()=>{return});Eo(),window.setInterval(()=>{Eo()},Aa),window.setInterval(()=>{va()},ha)})}async function l(o,r,c){let p=await lr.serviceRequest({method:o,path:r,body:c===void 0?void 0:JSON.stringify(c)}),_=null;if(p.body)try{_=JSON.parse(p.body)}catch{_=null}return{status:p.status,json:_}}function v(o){if(o&&typeof o==="object"){let r=o,c=typeof r.code==="string"?r.code:"",p=typeof r.message==="string"?r.message:"";if(c&&p)return`${c}（${p}）`;if(c)return c;if(p)return p}return String(o)}function e(o,r){if(o&&typeof o.error==="string"&&o.error)return o.detail?`${o.error}：${o.detail}`:o.error;return`HTTP ${r}`}function Ga(){let o=document.createElement("style");o.textContent=hb,document.head.append(o),q_=s("bp-root");let r=s("bp-top"),c=s("bp-brand");c.append(m("bp-brand-mark"),m("bp-brand-title","Blueprint"));let p=s("bp-actions");Po=document.createElement("select"),Po.className="bp-input bp-project-select",Po.setAttribute("aria-label","按项目筛选画布"),Po.title="按项目筛选画布节点",Et=d("+ 新建独立节点","bp-btn bp-btn-primary"),Np=d("全部启动","bp-btn"),up=d("全部停止","bp-btn"),Nr=d("回收站 (0)","bp-btn"),Nr.title="打开回收站",wr=d("收件箱 (0)","bp-btn"),wr.title="打开收件箱（所有节点的待处理项）",Oc=m("bp-live"),Oc.dataset.live="false",xp=m("bp-dot"),xp.dataset.status="idle",Tt=m("bp-live-count","0"),Oc.append(xp,m("bp-live-label","LIVE"),Tt),p.append(Po,Et,Np,up,Nr,wr,Oc),r.append(c,p),cr=s("bp-banner"),cr.hidden=!0;let _=s("bp-body");wo=document.createElement("aside"),wo.className="bp-detail",wo.hidden=!0;let n=s("bp-detail-head"),b=s("bp-detail-titlerow");sp=m("bp-dot"),sp.dataset.status="idle",qr=document.createElement("h2"),qr.className="bp-detail-title",Ac=d("×","bp-icon-btn"),Ac.title="关闭详情",Ac.setAttribute("aria-label","关闭详情"),b.append(sp,qr,Ac),St=s("bp-detail-status"),Pp=s("bp-detail-project"),kc=s("bp-detail-error"),kc.hidden=!0,xt=s("bp-detail-error-text"),Ic=d("重试","bp-btn bp-btn-primary bp-sm"),Ic.title="清除失败状态并重新发送节点任务",kc.append(xt,Ic),Nc=s("bp-detail-prompt");let i=s("bp-detail-model");wp=s("bp-detail-model-text","当前模型：默认模型");let a=s("bp-detail-model-row");co=document.createElement("select"),co.className="bp-input bp-model-select",co.setAttribute("aria-label","切换节点模型"),Uo=document.createElement("select"),Uo.className="bp-input bp-variant-select",Uo.setAttribute("aria-label","切换思考强度"),a.append(co,Uo),i.append(wp,a);let T=s("bp-detail-model bp-detail-agent");$p=s("bp-detail-model-text",`当前类型：${io}`);let E=s("bp-detail-model-row");ho=document.createElement("select"),ho.className="bp-input bp-model-select",ho.setAttribute("aria-label","切换节点类型（OpenCode agent）"),E.append(ho),T.append($p,E);let x=s("bp-detail-actions");vr=d("运行","bp-btn bp-btn-primary bp-sm"),dp=d("停止","bp-btn bp-sm"),Lp=d("编辑","bp-btn bp-sm"),dr=d("删除节点","bp-btn bp-btn-danger bp-sm"),x.append(vr,dp,Lp,dr),hc=s("bp-detail-edit"),hc.hidden=!0,Mo=document.createElement("input"),Mo.type="text",Mo.className="bp-input",Mo.maxLength=120,Mo.autocomplete="off",Mo.setAttribute("aria-label","节点名称"),ir=document.createElement("textarea"),ir.className="bp-textarea",ir.rows=3,ir.setAttribute("aria-label","任务描述"),tr=s("bp-detail-edit-error"),tr.hidden=!0;let k=s("bp-detail-actions");Xp=d("保存","bp-btn bp-btn-primary bp-sm"),Vp=d("取消","bp-btn bp-sm"),k.append(Xp,Vp),hc.append(rr("名称",Mo),rr("任务描述",ir),tr,k),gr=s("bp-delete-confirm"),gr.hidden=!0;let I=document.createElement("label");I.className="bp-check",ur=document.createElement("input"),ur.type="checkbox",I.append(ur,m("","同时删除 OpenCode 会话")),gr.append(I,s("bp-delete-confirm-hint","节点会进入回收站，可在回收站恢复。")),n.append(b,St,Pp,kc,Nc,hc,i,T,x,gr),Wo=s("bp-pending"),Wo.hidden=!0,Co=s("bp-messages"),To=s("bp-liveout"),To.hidden=!0;let w=s("bp-liveout-head");st=m("bp-liveout-title","实时输出"),w.append(st),lo=s("bp-liveout-tools"),lo.hidden=!0,Qo=document.createElement("details"),Qo.className="bp-liveout-reason",Qo.hidden=!0;let u=document.createElement("summary");u.textContent="思考过程",Lr=s("bp-liveout-reason-body"),Qo.append(u,Lr),jo=s("bp-liveout-text"),To.append(w,lo,Qo,jo);let X=s("bp-composer");Io=document.createElement("textarea"),Io.className="bp-textarea",Io.rows=2,Io.placeholder="给这个节点发消息…（Ctrl+Enter 发送）",Io.setAttribute("aria-label","发送给节点的消息"),Dp=d("发送","bp-btn bp-btn-primary"),X.append(Io,Dp),wo.append(n,Wo,Co,To,X),uc=s("bp-canvas-wrap"),xo=s("bp-canvas"),Er=s("bp-canvas-inner"),_r=document.createElementNS("http://www.w3.org/2000/svg","svg"),_r.setAttribute("class","bp-edges"),_r.style.display="none",yo=s("bp-nodes"),Er.append(_r,yo),xo.append(Er),v_=s("bp-zoom"),Uc=d("−","bp-zoom-btn"),Uc.title="缩小",Uc.setAttribute("aria-label","缩小画布"),Ot=m("bp-zoom-label","100%"),Rc=d("+","bp-zoom-btn"),Rc.title="放大",Rc.setAttribute("aria-label","放大画布"),Op=d("适应","bp-zoom-btn bp-zoom-fit"),Op.title="缩放到能看全所有节点（已能看全时重置 100%）",v_.append(Uc,Ot,Rc,Op),gc=s("bp-empty"),gc.hidden=!0;let V=s("bp-empty-card"),Vo=d("新建独立节点","bp-btn bp-btn-primary");Wp=s("bp-empty-title","画布还是空的"),yp=s("bp-empty-sub","新建一个节点，把一句话交给一个 agent，让它开始工作。"),V.append(Wp,yp,Vo),gc.append(V),uc.append(xo,v_,gc),_.append(wo,uc),Lo=s("bp-modal-backdrop"),Lo.hidden=!0;let mo=s("bp-modal");mo.setAttribute("role","dialog"),mo.setAttribute("aria-modal","true"),kp=s("bp-modal-title","新建节点"),kp.id="bp-modal-title",Go=document.createElement("input"),Go.type="text",Go.className="bp-input",Go.placeholder="例如：调研登录流程",Go.maxLength=120,Go.autocomplete="off",Tr=document.createElement("textarea"),Tr.className="bp-textarea",Tr.rows=4,Tr.placeholder="节点启动时会把这个任务描述发给 agent…",ko=document.createElement("select"),ko.className="bp-input",ko.setAttribute("aria-label","项目目录"),ko.title="节点所属的项目目录（OpenCode 会话将在此目录打开）",Sr=document.createElement("select"),Sr.className="bp-input",Y=document.createElement("select"),Y.className="bp-input",Y.setAttribute("aria-label","节点类型（OpenCode agent）"),Z=document.createElement("select"),Z.className="bp-input",Z.setAttribute("aria-label","模型"),No=document.createElement("select"),No.className="bp-input",No.setAttribute("aria-label","思考强度"),No.disabled=!0,Pr=s("bp-modal-error"),Pr.hidden=!0;let kr=s("bp-modal-actions");kt=d("取消","bp-btn"),dc=d("创建","bp-btn bp-btn-primary"),kr.append(kt,dc),mo.append(kp,rr("名称",Go),rr("任务描述",Tr),rr("项目目录",ko),rr("父节点",Sr),rr("节点类型",Y),rr("模型",Z),rr("思考强度",No),Pr,kr),Lo.append(mo),Fo=s("bp-modal-backdrop"),Fo.hidden=!0;let Bo=s("bp-modal bp-trash-modal");Bo.setAttribute("role","dialog"),Bo.setAttribute("aria-modal","true");let qo=s("bp-trash-head");qo.append(s("bp-modal-title","回收站")),Cc=d("×","bp-icon-btn"),Cc.title="关闭回收站",Cc.setAttribute("aria-label","关闭回收站"),qo.append(Cc),Fr=s("bp-trash-list");let fr=s("bp-trash-foot"),Dr=s("bp-trash-foot-row"),zo=document.createElement("label");zo.className="bp-check",er=document.createElement("input"),er.type="checkbox",zo.append(er,m("","同时删除 OpenCode 会话")),Hp=d("清空回收站","bp-btn bp-btn-danger bp-sm"),Dr.append(zo,Hp),fr.append(Dr,s("bp-delete-confirm-hint","「彻底删除」和「清空回收站」会遵循这个勾选项；「恢复」不受影响。")),Bo.append(qo,Fr,fr),Fo.append(Bo),no=s("bp-modal-backdrop"),no.hidden=!0;let Do=s("bp-modal bp-inbox-modal");Do.setAttribute("role","dialog"),Do.setAttribute("aria-modal","true");let Ko=s("bp-inbox-head");Ko.append(s("bp-modal-title","收件箱")),Mc=d("×","bp-icon-btn"),Mc.title="关闭收件箱",Mc.setAttribute("aria-label","关闭收件箱"),Ko.append(Mc),oc=s("bp-modal-error"),oc.hidden=!0,Cr=s("bp-inbox-list"),Do.append(Ko,oc,Cr),no.append(Do),q_.append(r,cr,_,Lo,Fo,no),Ca.replaceChildren(q_),Ia(Vo)}function Ia(o){Et.addEventListener("click",Vb),o.addEventListener("click",Vb),Po.addEventListener("change",()=>{if(Ao=Po.value,nt="",D)Xr(D)}),Np.addEventListener("click",()=>void Lb("start-all")),up.addEventListener("click",()=>void Lb("stop-all")),Ac.addEventListener("click",()=>Xc()),vr.addEventListener("click",()=>{if(N)sc(N,"run")}),Ic.addEventListener("click",()=>{if(N)sc(N,"run")}),dp.addEventListener("click",()=>{if(N)sc(N,"stop")}),Lp.addEventListener("click",ti),Xp.addEventListener("click",()=>void rt()),Vp.addEventListener("click",ot),Mo.addEventListener("keydown",(r)=>{if(r.key==="Enter")r.preventDefault(),rt();else if(r.key==="Escape")r.preventDefault(),ot()}),ir.addEventListener("keydown",(r)=>{if(r.key==="Enter"&&(r.ctrlKey||r.metaKey))r.preventDefault(),rt();else if(r.key==="Escape")r.preventDefault(),ot()}),dr.addEventListener("click",pi),ur.addEventListener("change",()=>ci()),Nr.addEventListener("click",bi),Cc.addEventListener("click",ct),Hp.addEventListener("click",()=>void Ti()),Fo.addEventListener("mousedown",(r)=>{if(r.target===Fo)ct()}),wr.addEventListener("click",Si),Mc.addEventListener("click",pt),no.addEventListener("mousedown",(r)=>{if(r.target===no)pt()}),Dp.addEventListener("click",()=>void Xb()),Io.addEventListener("keydown",(r)=>{if(r.key==="Enter"&&(r.ctrlKey||r.metaKey))r.preventDefault(),Xb()}),yo.addEventListener("click",(r)=>{if(Rr){Rr=!1,r.stopPropagation();return}let c=r.target;if(!c)return;let _=c.closest("[data-node-id]")?.dataset.nodeId;if(!_)return;let n=c.closest("[data-action]");if(n){let b=n.dataset.action;if(b==="run")sc(_,"run");else if(b==="stop")sc(_,"stop");return}Ut(_)}),yo.addEventListener("keydown",(r)=>{if(r.key!=="Enter"&&r.key!==" ")return;let c=r.target;if(!c||c.closest("[data-action]"))return;let _=c.closest("[data-node-id]")?.dataset.nodeId;if(!_)return;r.preventDefault(),Ut(_)}),xo.addEventListener("click",(r)=>{if(Rr){Rr=!1;return}if(r.target===xo||r.target===Er||r.target===yo)Xc()}),wa(),Uc.addEventListener("click",()=>{let r=xo.getBoundingClientRect();e_(Q-Ub,r.width/2,r.height/2)}),Rc.addEventListener("click",()=>{let r=xo.getBoundingClientRect();e_(Q+Ub,r.width/2,r.height/2)}),Op.addEventListener("click",()=>ua()),xo.addEventListener("wheel",(r)=>{r.preventDefault();let c=xo.getBoundingClientRect();e_(Q*(r.deltaY>0?0.9:1.1),r.clientX-c.left,r.clientY-c.top)},{passive:!1}),co.addEventListener("change",()=>{qb(""),wb()}),Uo.addEventListener("change",()=>void wb()),ho.addEventListener("change",()=>void Qa()),Z.addEventListener("change",()=>Bb()),kt.addEventListener("click",Ap),dc.addEventListener("click",()=>void tt()),Lo.addEventListener("mousedown",(r)=>{if(r.target===Lo)Ap()}),Go.addEventListener("keydown",(r)=>{if(r.key==="Enter")r.preventDefault(),tt()}),Tr.addEventListener("keydown",(r)=>{if(r.key==="Enter"&&(r.ctrlKey||r.metaKey))r.preventDefault(),tt()}),document.addEventListener("keydown",(r)=>{if(r.key==="Escape"&&!Lo.hidden)r.preventDefault(),Ap();else if(r.key==="Escape"&&!Fo.hidden)r.preventDefault(),ct();else if(r.key==="Escape"&&!no.hidden)r.preventDefault(),pt()})}function At(){let o=gp??Cp?.text??null,r=gp?"error":Cp?.kind??"error";if(!o){cr.hidden=!0,cr.textContent="",delete cr.dataset.kind;return}cr.hidden=!1,cr.textContent=o,cr.dataset.kind=r}function Pc(o){if(gp===o)return;gp=o,At()}function $(o,r="error",c=6000){Cp={text:o,kind:r},At(),window.clearTimeout(Gb),Gb=window.setTimeout(()=>{Cp=null,At()},c)}async function Eo(){if(!hp||Q_)return;Q_=!0;try{let o;try{o=await l("GET","/state")}catch(r){Pc(`服务不可用：${v(r)}`);return}if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.nodes))Pc(null),Xr({nodes:o.json.nodes,liveCount:typeof o.json.liveCount==="number"?o.json.liveCount:0,...typeof o.json.trashCount==="number"?{trashCount:o.json.trashCount}:{}});else{let r=o.json??{};if(Pc(`读取状态失败：${e(r,o.status)}`),Array.isArray(r.nodes))Xr({nodes:r.nodes,liveCount:typeof r.liveCount==="number"?r.liveCount:0,...typeof(o.json??{}).trashCount==="number"?{trashCount:o.json.trashCount}:{}})}if(N){await Jp(N);let r=D?.nodes.find((c)=>c.id===N);if(r&&(r.pendingCount??0)>0)await la(N);else Fa()}if(!no.hidden)Sf();Fb(!0)}finally{Q_=!1}}function Xr(o){if(D=o,Tt.textContent=String(o.liveCount),Oc.dataset.live=o.liveCount>0?"true":"false",xp.dataset.status=o.liveCount>0?"running":"idle",typeof o.trashCount==="number")Mt=o.trashCount,Ef();if(typeof o.inboxCount==="number")yb=o.inboxCount,Ei();mb();let r=Hb();if(N&&!o.nodes.some((p)=>p.id===N))Xc();else if(N&&!r.some((p)=>p.id===N))Xc();let c=r.length>0;if(gc.hidden=c,yo.hidden=!c,_r.style.display=c?"":"none",Ao)Wp.textContent="该项目暂无节点",yp.textContent="当前项目过滤后没有节点；切换到「全部项目」查看全部，或把新节点建到该项目。";else Wp.textContent="画布还是空的",yp.textContent="新建一个节点，把一句话交给一个 agent，让它开始工作。";Na(r),Ho(),F()}function Hb(){let o=D?.nodes??[];if(!Ao)return o;return o.filter((r)=>(r.directory??Vc)===Ao)}function mb(){if(!Po)return;let o=Array.isArray(sr)?sr:[],r=JSON.stringify([o,Oo,Ao]),c=[{value:"",label:"全部项目"}];for(let p of o){let _=Oo!==null&&p.directory===Oo;c.push({value:p.directory,label:_?`${p.name}（当前）`:`${p.name} (${p.nodeCount})`,title:p.directory})}if(Oo&&!o.some((p)=>p.directory===Oo))c.push({value:Oo,label:`当前项目（${Gt(Oo)}）`,title:Oo});if(r!==nt){nt=r,Po.replaceChildren();for(let p of c){let _=document.createElement("option");if(_.value=p.value,_.textContent=p.label,p.title)_.title=p.title;Po.append(_)}}if(Ao&&!c.some((p)=>p.value===Ao))Ao="";if(Po.value!==Ao)Po.value=Ao}function Gt(o){let r=o.replace(/[\\/]+$/,"");if(!r)return o;let c=Math.max(r.lastIndexOf("\\"),r.lastIndexOf("/"));return(c>=0?r.slice(c+1):r)||r}function It(o){let r=new Map(o.map((T)=>[T.id,T])),c=[...o].sort((T,E)=>T.createdAt-E.createdAt),p=new Map,_=(T,E)=>{let x=p.get(T.id);if(x!==void 0)return x;let k=0;if(T.parentId&&r.has(T.parentId)&&!E.has(T.id))E.add(T.id),k=1+_(r.get(T.parentId),E);return p.set(T.id,k),k},n=new Map,b=new Map,i=0,a=0;for(let T of c){let E=_(T,new Set),x=n.get(E)??0;n.set(E,x+1);let k=$o+x*Ua,I=$o+E*Ra;b.set(T.id,{x:k,y:I,depth:E}),i=Math.max(i,k+$c),a=Math.max(a,I+zp)}return{placed:b,width:i?i+$o:0,height:a?a+$o:0}}function zb(o,r){let c=ft.get(o.id);if(c)return c;let p=o.position;if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y))return{x:p.x,y:p.y};let _=r.get(o.id);return _?{x:_.x,y:_.y}:{x:$o,y:$o}}function Na(o){if(po)return;let r=(Array.isArray(sr)?sr.length:0)>1,{placed:c}=It(o);pr=new Map(o.map((a)=>[a.id,zb(a,c)]));let p=JSON.stringify([r,o.map((a)=>{let T=pr.get(a.id)??{x:$o,y:$o};return[a.id,a.title,a.prompt,a.parentId,a.status,a.pendingCount??0,a.waitingReason??null,a.agent??io,a.error??null,a.directory??null,Math.round(T.x),Math.round(T.y)]})]);if(p===Mb)return;Mb=p;let _=0,n=0;for(let a of pr.values())_=Math.max(_,a.x+$c),n=Math.max(n,a.y+zp);let b=Math.max(_+$o,1),i=Math.max(n+$o,1);Er.style.width=`${b}px`,Er.style.height=`${i}px`,_r.setAttribute("width",String(b)),_r.setAttribute("height",String(i)),_r.setAttribute("viewBox",`0 0 ${b} ${i}`),ht(o,pr),yo.replaceChildren();for(let a of o){let T=pr.get(a.id);if(!T)continue;yo.append(La(a,T.x,T.y,r))}}function ht(o,r){let p=new Map(o.map((n)=>[n.id,n])),_=[];for(let n of o){if(!n.parentId)continue;let b=r.get(n.parentId),i=r.get(n.id);if(!b||!i)continue;let a=b.x+$c/2,T=b.y+zp,E=i.x+$c/2,x=i.y,k=T+(x-T)/2,I=document.createElementNS("http://www.w3.org/2000/svg","path");I.setAttribute("d",`M ${a} ${T} V ${k} H ${E} V ${x}`);let w=n.status==="running"||p.get(n.parentId)?.status==="running";I.setAttribute("class",w?"bp-edge bp-edge-live":"bp-edge"),_.push(I)}_r.replaceChildren(..._)}function Lc(){Er.style.transform=`translate(${nr}px, ${br}px) scale(${Q})`,Ot.textContent=`${Math.round(Q*100)}%`}function e_(o,r,c){let p=Math.min(Db,Math.max(gt,o));if(Math.abs(p-Q)<0.0001)return;let _=(r-nr)/Q,n=(c-br)/Q;Q=p,nr=r-_*Q,br=c-n*Q,Lc(),mp()}function ua(){let o=Hb();if(o.length===0){nr=0,br=0,Q=1,Lc(),mp();return}let{placed:r}=It(o),c=1/0,p=1/0,_=-1/0,n=-1/0;for(let x of o){let k=zb(x,r);c=Math.min(c,k.x),p=Math.min(p,k.y),_=Math.max(_,k.x+$c),n=Math.max(n,k.y+zp)}let b=_-c,i=n-p,a=xo.getBoundingClientRect(),T=Math.max(a.width-$o*2,50),E=Math.max(a.height-$o*2,50);if(b<=T&&i<=E)Q=1;else Q=Math.min(1,Math.max(gt,Math.min(T/b,E/i)));nr=(a.width-b*Q)/2-c*Q,br=(a.height-i*Q)/2-p*Q,Lc(),mp()}async function mp(){try{await lr.storage.set(Wb,{x:Math.round(nr),y:Math.round(br),zoom:Math.round(Q*1000)/1000})}catch{}}async function Pa(){try{let o=await lr.storage.get(Wb);if(!o||typeof o!=="object")return;let r=typeof o.x==="number"&&Number.isFinite(o.x)?o.x:0,c=typeof o.y==="number"&&Number.isFinite(o.y)?o.y:0,p=typeof o.zoom==="number"&&Number.isFinite(o.zoom)?o.zoom:1;nr=r,br=c,Q=Math.min(Db,Math.max(gt,p)),Lc()}catch{}}function Kb(){uc.classList.add("bp-interacting")}function Pb(){uc.classList.remove("bp-interacting"),xo.classList.remove("bp-panning")}function wa(){xo.addEventListener("pointerdown",(r)=>{if(r.button!==0)return;Rr=!1;let c=r.target;if(!c)return;let p=c.closest("[data-node-id]");if(p){if(c.closest(".bp-node-head")&&p.dataset.nodeId)$a(p,p.dataset.nodeId,r);return}if(c===xo||c===Er||c===yo)go={pointerId:r.pointerId,startClientX:r.clientX,startClientY:r.clientY,originViewX:nr,originViewY:br,moved:!1},xo.classList.add("bp-panning"),Kb()}),window.addEventListener("pointermove",(r)=>{if(po){let c=(r.clientX-po.startClientX)/Q,p=(r.clientY-po.startClientY)/Q;if(!po.moved&&Math.hypot(c,p)<Rb)return;po.moved=!0;let _=Math.round(po.originX+c),n=Math.round(po.originY+p),b={x:_,y:n};if(ft.set(po.id,b),pr.set(po.id,b),po.card.style.left=`${_}px`,po.card.style.top=`${n}px`,D)ht(D.nodes,pr);return}if(go){let c=r.clientX-go.startClientX,p=r.clientY-go.startClientY;if(!go.moved&&Math.hypot(c,p)<Rb)return;go.moved=!0,nr=go.originViewX+c,br=go.originViewY+p,Lc()}});let o=(r)=>{if(po&&po.pointerId===r.pointerId){let c=po;if(po=null,c.card.classList.remove("bp-dragging"),Pb(),c.moved){Rr=!0;let p=ft.get(c.id);if(p&&D)ht(D.nodes,pr),da(c.id,p)}return}if(go&&go.pointerId===r.pointerId){let c=go;if(go=null,Pb(),c.moved)Rr=!0,mp()}};window.addEventListener("pointerup",o),window.addEventListener("pointercancel",o)}function $a(o,r,c){let p=pr.get(r);if(!p)return;po={id:r,card:o,pointerId:c.pointerId,startClientX:c.clientX,startClientY:c.clientY,originX:p.x,originY:p.y,moved:!1},o.classList.add("bp-dragging"),Kb()}async function da(o,r){try{let c=await l("PATCH",`/nodes/${encodeURIComponent(o)}`,{position:r});if(c.status<200||c.status>=300)$(`节点位置保存失败：${e(c.json,c.status)}（画布上保留新位置）`)}catch(c){$(`节点位置保存失败：${v(c)}（画布上保留新位置）`)}}function La(o,r,c,p){let _=s("bp-node");if(_.dataset.nodeId=o.id,_.dataset.status=o.status,_.style.left=`${r}px`,_.style.top=`${c}px`,_.tabIndex=0,o.id===N)_.classList.add("bp-selected");let n=s("bp-node-head"),b=m("bp-dot");b.dataset.status=o.status;let i=m("bp-node-title",o.title);i.title=o.title;let a=o.agent||io,T=m("bp-agent-badge",`[${a}]`);if(T.title=`节点类型：${vb(a)}`,n.append(b,i,T),o.status==="waiting"){let V=m("bp-wait-badge",`待批准 ${o.pendingCount??0}`);V.title=o.waitingReason?`等待：${o.waitingReason}`:"等待批准或表单答复",n.append(V)}let E=Jb(o),x=s("bp-node-status",E);if(o.status==="error"&&o.error)x.title=o.error;if(p){let V=o.directory??Vc,Vo=m("bp-proj-badge",Gt(V));Vo.title=`项目：${V}`,x.append(Vo)}let k=o.prompt.replace(/\s+/g," ").trim(),I=s("bp-node-prompt",k||"（无任务描述）");I.title=o.prompt.trim();let w=s("bp-node-actions"),u=d(o.status==="error"?"重试":"运行","bp-mini bp-mini-run");u.dataset.action="run";let X=d("停止","bp-mini bp-mini-stop");return X.dataset.action="stop",w.append(u,X),_.append(n,x,I,w),_}function Jb(o){if(o.status==="waiting"){let r=o.pendingCount??0,c=o.waitingReason?` · ${o.waitingReason}`:"";return`${gb.waiting}${r>0?` (${r})`:""}${c}`}return gb[o.status]??o.status}function F(){let o=new Map((D?.nodes??[]).map((x)=>[x.id,x]));for(let x of yo.querySelectorAll(".bp-node")){let k=x.dataset.nodeId??"",I=o.get(k),w=I?.status==="running",u=I?.status==="waiting",X=x.querySelector('[data-action="run"]'),V=x.querySelector('[data-action="stop"]');if(X)X.textContent=I?.status==="error"?"重试":"运行",X.disabled=w||G.has(`run:${k}`),X.title=u?Cb:I?.status==="error"&&I.error?I.error:"";if(V)V.disabled=!w||G.has(`stop:${k}`)}let r=N?o.get(N):void 0,c=r?.status==="running",p=r?.status==="waiting",_=r?uo===r.id:!1,n=r?G.has(`edit:${r.id}`):!1;vr.textContent=r?.status==="error"?"重试":"运行",vr.disabled=!r||c||G.has(`run:${N}`),vr.title=p?Cb:r?.status==="error"?"清除失败状态并重新发送节点任务":"",Ic.disabled=!r||G.has(`run:${N??""}`),dp.disabled=!r||!c||G.has(`stop:${N}`),Lp.disabled=!r||_||n,dr.disabled=!r||G.has(`del:${N}`),Xp.disabled=!_||n,Vp.disabled=n,Dp.disabled=!r||G.has("say");let b=r?G.has(`model:${r.id}`):!1,i=Array.isArray(_o)&&_o.length>0,a=rc(cc(co.value));co.disabled=!r||b||!i,Uo.disabled=!r||b||!a||a.variants.length===0;let T=r?G.has(`agent:${r.id}`):!1;ho.disabled=!r||T||!Array.isArray(q)||q.length===0;let E=G.has("start-all")||G.has("stop-all");Np.disabled=E,up.disabled=E}function Yb(){for(let o of yo.querySelectorAll(".bp-node"))o.classList.toggle("bp-selected",o.dataset.nodeId===N)}function Ut(o){if(N===o)return;Vr(),wt(),N=o,Up="",Rp=null,Io.value="",Nt(),Pt(),wo.hidden=!1,Co.replaceChildren(s("bp-msg-empty","加载消息中…")),Yb(),Ho(),F(),Jp(o)}function Xc(){if(N===null&&wo.hidden)return;Vr(),wt(),N=null,Up="",Rp=null,Io.value="",Nt(),Pt(),wo.hidden=!0,Co.replaceChildren(),Yb(),F()}function Ho(){let o=D?.nodes.find((b)=>b.id===N);if(!o){if(!N)wo.hidden=!0;return}wo.hidden=!1,sp.dataset.status=o.status,qr.textContent=o.title,qr.title=o.title,St.textContent=Jb(o);let r=o.directory??null;Pp.textContent=r?`项目：${r}`:"项目：默认目录（未记录）",Pp.title=r??"该节点创建时未记录目录（旧数据），按默认目录处理";let c=o.status==="error";if(kc.hidden=!c,c)xt.textContent=o.error||"节点执行失败";let p=o.prompt.trim();Nc.textContent=p||"（无任务描述）",Nc.classList.toggle("bp-placeholder",!p);let _=uo===o.id;if(!_&&uo!==null)wt();if(qr.hidden=_,Nc.hidden=_,hc.hidden=!_,_)Gc();if(Xo&&Xo.nodeId!==o.id)Vr();let n=af(o.id);if(dr.textContent=n?"再点一次确认删除":"删除节点",gr.hidden=!n,Xo!==null&&!n)Vr();if(ma(o),Za(o),bf(o)){if($r!==o.id)Pt()}else{let b=Sp==="running"||Sp==="waiting";if(Ir||$r===o.id){if(ff(),b)Jp(o.id)}}Sp=o.status,F()}function Rt(o){return JSON.stringify([o.providerID,o.id])}function rc(o){if(!o||!Array.isArray(_o))return null;return _o.find((r)=>r.providerID===o.providerID&&r.id===o.id)??null}function Zb(o){return`${o.providerID} / ${o.name||o.id}`}function Xa(o){if(!o)return"默认模型";let r=rc(o),c=r?r.name||r.id:o.id;return o.variant?`${c} · ${o.variant}`:c}function cc(o){if(!o)return null;try{let r=JSON.parse(o);if(Array.isArray(r)&&typeof r[0]==="string"&&typeof r[1]==="string")return{providerID:r[0],id:r[1]}}catch{}return null}async function Qb(o=!1){if(l_)return;if(at&&!o)return;l_=!0;try{let r=await l("GET","/models");if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.models))_o=r.json.models,at=!0,Mr=null;else _o=null,Mr=e(r.json??{},r.status)}catch(r){_o=null,Mr=v(r)}finally{if(l_=!1,!Lo.hidden)jb();if(!wo.hidden)Ho()}}async function Fb(o=!1){if(Z_)return;if(!o&&sr!==null)return;Z_=!0;try{let r=await l("GET","/projects");if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.projects))sr=r.json.projects,Y_=null;else Y_=e(r.json??{},r.status)}catch(r){Y_=v(r)}finally{if(Z_=!1,mb(),!Lo.hidden)lb(!0)}}function Va(){let o=[];if(Array.isArray(sr)){for(let c of sr)if(!o.includes(c.directory))o.push(c.directory)}let r=Oo||Vc;if(!o.includes(r))o.push(r);return o}function Da(o){if(Ao&&o.includes(Ao))return Ao;let r=Oo||Vc;if(o.includes(r))return r;return o[0]??r}function lb(o=!1){if(!ko)return;let r=ko.value,c=Va();ko.replaceChildren();for(let _ of c){let n=document.createElement("option");n.value=_,n.textContent=`${Gt(_)} — ${_}`,n.title=_,ko.append(n)}let p=o&&r&&c.includes(r)?r:Da(c);if(ko.value=p,ko.value!==p)ko.value=c[0]??""}function jb(){if(!Z)return;let o=Z.value;Z.replaceChildren();let r=document.createElement("option");if(r.value="",Array.isArray(_o)){r.textContent="默认（跟随 OpenCode）",Z.disabled=!1,Z.append(r);for(let c of _o){let p=document.createElement("option");p.value=Rt(c),p.textContent=Zb(c),p.title=`${c.providerID}/${c.id}`,Z.append(p)}if(Z.value=o,Z.value!==o)Z.value=""}else if(Mr!==null)r.textContent="模型列表加载失败（将使用默认模型）",Z.disabled=!0,Z.append(r),Z.value="";else r.textContent="加载模型列表中…",Z.disabled=!0,Z.append(r),Z.value="";Bb()}function Bb(){if(!No)return;let o=cc(Z.value),r=rc(o),c=r&&Array.isArray(r.variants)?r.variants:[];No.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="默认",No.append(p);for(let _ of c){let n=document.createElement("option");n.value=_.id,n.textContent=_.id,No.append(n)}No.value="",No.disabled=!o||!r||c.length===0}function Wa(){Z.value="",jb()}function ya(){let o=cc(Z.value);if(!o)return null;let r=No.value||void 0;return r?{...o,variant:r}:o}function Ha(o){return JSON.stringify([o.id,o.model??null,Array.isArray(_o)?_o.map((r)=>[r.providerID,r.id,r.name,r.variants.map((c)=>c.id).join("|")]):null,Mr])}function qb(o){let r=rc(cc(co.value)),c=r&&Array.isArray(r.variants)?r.variants:[];Uo.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="默认",Uo.append(p);for(let _ of c){let n=document.createElement("option");n.value=_.id,n.textContent=_.id,Uo.append(n)}if(o&&!c.some((_)=>_.id===o)){let _=document.createElement("option");_.value=o,_.textContent=o,Uo.append(_)}Uo.value=o}function ma(o){let r=o.model??null;if(wp.textContent=`当前模型：${Xa(r)}`,wp.title=r?`${r.providerID}/${r.id}${r.variant?" · "+r.variant:""}`:"跟随 OpenCode 默认模型",G.has(`model:${o.id}`))return;let c=Ha(o),p=r?Rt(r):"",_=r?.variant??"";if(c!==Nb){Nb=c,co.replaceChildren();let a=document.createElement("option");if(a.value="",a.textContent=Array.isArray(_o)?"默认模型":Mr!==null?"模型列表加载失败":"默认模型（加载中…）",co.append(a),Array.isArray(_o))for(let T of _o){let E=document.createElement("option");E.value=Rt(T),E.textContent=Zb(T),E.title=`${T.providerID}/${T.id}`,co.append(E)}if(r&&!rc(r)){let T=document.createElement("option");T.value=p,T.textContent=`${r.providerID} / ${r.id}`,co.append(T)}if(co.value=p,co.value!==p)co.value="";qb(_)}let n=G.has(`model:${o.id}`),b=rc(cc(co.value)),i=b&&Array.isArray(b.variants)?b.variants:[];co.disabled=!Array.isArray(_o)||_o.length===0||n,Uo.disabled=n||!b||i.length===0}function za(){let o=cc(co.value);if(!o)return null;let r=Uo.value||void 0;return r?{...o,variant:r}:o}async function wb(){let o=N;if(!o)return;let r=`model:${o}`;if(G.has(r))return;if(!Array.isArray(_o)){$("模型列表尚未加载，无法切换模型","error"),Ho();return}let c=za();G.add(r),F();try{let p=await l("POST",`/nodes/${encodeURIComponent(o)}/model`,{model:c});if(p.status>=200&&p.status<300){let _=p.json?.node;if(_&&_.id===o&&D){let n=D.nodes.map((b)=>b.id===o?{...b,model:_.model??null}:b);Xr({nodes:n,liveCount:D.liveCount})}Eo()}else $(`切换模型失败：${e(p.json??{},p.status)}`,"error")}catch(p){$(`切换模型失败：${v(p)}`,"error")}finally{G.delete(r),Ho(),F()}}function vb(o){let r=Array.isArray(q)?q.find((c)=>c.id===o):null;if(r&&r.name&&r.name!==o)return`${r.name} (${o})`;return o}function eb(o){return o.name&&o.name!==o.id?`${o.name} (${o.id})`:o.id}async function of(o=!1){if(j_)return;if(it&&!o)return;j_=!0;try{let r=await l("GET","/agents");if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.agents))q=r.json.agents,it=!0,Gr=null;else q=null,Gr=e(r.json??{},r.status)}catch(r){q=null,Gr=v(r)}finally{if(j_=!1,!Lo.hidden)rf();if(!wo.hidden)Ho()}}function rf(){if(!Y)return;let o=Y.value;if(Y.replaceChildren(),Array.isArray(q)&&q.length>0){Y.disabled=!1;for(let c of q){let p=document.createElement("option");p.value=c.id,p.textContent=eb(c),p.title=`节点类型（OpenCode agent）：${c.id}`,Y.append(p)}let r=o||io;if(Y.value=r,Y.value!==r){if(Y.value=io,Y.value!==io)Y.value=q[0]?.id??""}}else if(Gr!==null){let r=document.createElement("option");r.value=io,r.textContent="agent 列表加载失败（将使用 build）",Y.disabled=!0,Y.append(r),Y.value=io}else{let r=document.createElement("option");r.value=io,r.textContent="加载节点类型中…",Y.disabled=!0,Y.append(r),Y.value=io}}function Ka(){Y.value=io,rf(),Y.value=io}function Ja(){return Y.value||io}function Ya(o){return JSON.stringify([o.id,o.agent??io,Array.isArray(q)?q.map((r)=>[r.id,r.name]):null,Gr])}function Za(o){let r=o.agent||io;if($p.textContent=`当前类型：${vb(r)}`,$p.title=`节点类型（OpenCode agent）：${r}`,G.has(`agent:${o.id}`))return;let c=Ya(o);if(c!==ub){if(ub=c,ho.replaceChildren(),Array.isArray(q))for(let _ of q){let n=document.createElement("option");n.value=_.id,n.textContent=eb(_),n.title=`节点类型（OpenCode agent）：${_.id}`,ho.append(n)}if(!Array.isArray(q)||!q.some((_)=>_.id===r)){let _=document.createElement("option");_.value=r,_.textContent=Gr!==null&&!Array.isArray(q)?`${r}（类型列表加载失败）`:r,ho.append(_)}}if(ho.value!==r)ho.value=r;let p=G.has(`agent:${o.id}`);ho.disabled=p||!Array.isArray(q)||q.length===0}async function Qa(){let o=N;if(!o)return;let r=`agent:${o}`;if(G.has(r))return;if(!Array.isArray(q)){$("节点类型列表尚未加载，无法切换","error"),Ho();return}let c=ho.value;G.add(r),F();try{let p=await l("POST",`/nodes/${encodeURIComponent(o)}/agent`,{agent:c});if(p.status>=200&&p.status<300){let _=p.json?.node;if(_&&_.id===o&&D){let n=D.nodes.map((b)=>b.id===o?{...b,agent:_.agent??c}:b);Xr({nodes:n,liveCount:D.liveCount})}Eo()}else $(`切换节点类型失败：${e(p.json??{},p.status)}`,"error")}catch(p){$(`切换节点类型失败：${v(p)}`,"error")}finally{G.delete(r),Ho(),F()}}function Nt(){if(Zo=[],Kp=null,Mp="",Wo)Wo.replaceChildren(),Wo.hidden=!0}function Fa(){if(Zo.length===0&&Mp===""&&Kp===null)return;Nt()}async function la(o){let r;try{r=await l("GET",`/nodes/${encodeURIComponent(o)}/pending`)}catch(c){Pc(`服务不可用：${v(c)}`);return}if(N!==o)return;if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.pending))Zo=r.json.pending,Kp=o,cf();else if(r.status!==404)$(`读取待办失败：${e(r.json??{},r.status)}`,"error")}function cf(){let o=JSON.stringify(Zo);if(o===Mp)return;if(Mp=o,Wo.replaceChildren(),Wo.hidden=Zo.length===0,Zo.length===0)return;Wo.append(s("bp-pending-title",`待处理（${Zo.length}）`));let r=Kp;for(let c of Zo)Wo.append(c.kind==="permission"?_f(c,r):nf(c,r))}function pf(o,r){return`${o??""}::${r}`}function _f(o,r){let c=s("bp-pending-card");c.dataset.pendingKind="permission",c.dataset.pendingId=o.id;let p=s("bp-pending-head");if(p.append(m("bp-pending-kind","权限请求"),m("bp-pending-action",o.action||"unknown")),c.append(p),o.message)c.append(s("bp-pending-msg",o.message));let _=Array.isArray(o.resources)?o.resources:[];if(_.length>0){let T=s("bp-pending-resources");for(let E of _)T.append(s("bp-pending-resource",String(E)));c.append(T)}let n=s("bp-pending-actions"),b=d("批准 (once)","bp-btn bp-btn-primary bp-sm");b.addEventListener("click",()=>void wc(o,{decision:"once"},{nodeId:r}));let i=d("总是允许 (always)","bp-btn bp-sm");i.addEventListener("click",()=>void wc(o,{decision:"always"},{nodeId:r}));let a=d("拒绝 (reject)","bp-btn bp-btn-danger bp-sm");return a.addEventListener("click",()=>void wc(o,{decision:"reject"},{nodeId:r})),n.append(b,i,a),c.append(n),c}function $b(o){if(o===void 0||o===null)return"";if(Array.isArray(o))return o.map(String).join(",");return String(o)}function ut(o,r){if(o.hidden)return!1;if(!Array.isArray(o.when)||o.when.length===0)return!0;for(let c of o.when){if(!c||typeof c.key!=="string")continue;let p=$b(r[c.key])===$b(c.value);if(c.op==="eq"&&!p)return!1;if(c.op==="neq"&&p)return!1}return!0}function tf(o){let r={};for(let c of o)r[c.field.key]=c.read();return r}function ja(o,r){if(o.type==="boolean")return r.checked;if(o.type==="multiselect")return Array.from(r.selectedOptions).map((p)=>p.value);return r.value}function Ba(o,r,c,p){let _=s("bp-form-field");_.dataset.fieldKey=r.key;let n=r.title||r.key,b=c[r.key]!==void 0?c[r.key]:r.default;if(r.type==="external"){if(_.append(s("bp-form-label",`${n}（外部内容，无需填写）`)),r.description)_.append(s("bp-form-desc",r.description));if(typeof r.url==="string"&&r.url){let E=document.createElement("a");E.href=r.url,E.target="_blank",E.rel="noreferrer",E.textContent=r.url,E.className="bp-form-link",_.append(E)}return null}let i;if(r.type==="boolean"){let E=document.createElement("label");E.className="bp-form-check";let x=document.createElement("input");if(x.type="checkbox",x.checked=b===!0,E.append(x,m("",n)),_.append(E),r.description)_.append(s("bp-form-desc",r.description));i=x}else{let E=document.createElement("label");if(E.className="bp-form-label",E.textContent=`${n}${r.required?" *":""}`,_.append(E),r.type==="string"&&Array.isArray(r.options)&&r.options.length>0){let x=document.createElement("select");x.className="bp-input";let k=document.createElement("option");k.value="",k.textContent=r.required?"请选择…":"（不填写）",x.append(k);for(let w of r.options){let u=document.createElement("option");if(u.value=String(w.value),u.textContent=w.label||w.value,w.description)u.title=w.description;x.append(u)}let I=typeof b==="string"?b:"";if(x.value=I,x.value!==I)x.value="";i=x}else if(r.type==="multiselect"){let x=document.createElement("select");x.className="bp-input",x.multiple=!0;let k=Array.isArray(r.options)?r.options:[];x.size=Math.min(Math.max(k.length,2),5);let I=new Set(Array.isArray(b)?b.map(String):[]);for(let w of k){let u=document.createElement("option");if(u.value=String(w.value),u.textContent=w.label||w.value,w.description)u.title=w.description;u.selected=I.has(String(w.value)),x.append(u)}i=x}else if(r.type==="number"||r.type==="integer"){let x=document.createElement("input");if(x.type="number",x.className="bp-input",x.step=r.type==="integer"?"1":"any",typeof r.minimum==="number")x.min=String(r.minimum);if(typeof r.maximum==="number")x.max=String(r.maximum);x.value=typeof b==="number"||typeof b==="string"?String(b):"",i=x}else{let x=document.createElement("input");if(x.type=r.format==="email"?"email":r.format==="uri"?"url":r.format==="date"?"date":r.format==="date-time"?"datetime-local":"text",x.className="bp-input",r.placeholder)x.placeholder=r.placeholder;if(typeof r.minLength==="number")x.minLength=r.minLength;if(typeof r.maxLength==="number")x.maxLength=r.maxLength;x.value=typeof b==="string"?b:"",i=x}if(_.append(i),r.description)_.append(s("bp-form-desc",r.description))}let a;a={field:r,wrap:_,read:()=>ja(r,i)};let T=()=>{let E=Gp.get(o)??{};E[r.key]=a.read(),Gp.set(o,E);let x={};for(let k of p)x[k.field.key]=k.read();x[r.key]=a.read();for(let k of p)k.wrap.hidden=!ut(k.field,x)};return i.addEventListener("input",T),i.addEventListener("change",T),p.push(a),a}function qa(o){let r={},c=tf(o);for(let p of o){let _=p.field;if(!ut(_,c))continue;let n=_.title||_.key,b=c[_.key];if(_.type==="string"){let i=typeof b==="string"?b:b===void 0||b===null?"":String(b);if(i===""){if(_.required)return{answer:r,error:`请填写「${n}」`};continue}r[_.key]=i}else if(_.type==="number"||_.type==="integer"){let i=typeof b==="string"?b.trim():b===void 0||b===null?"":String(b);if(i===""){if(_.required)return{answer:r,error:`请填写「${n}」`};continue}let a=Number(i);if(!Number.isFinite(a))return{answer:r,error:`「${n}」必须是数字`};if(_.type==="integer"&&!Number.isInteger(a))return{answer:r,error:`「${n}」必须是整数`};r[_.key]=a}else if(_.type==="boolean")r[_.key]=b===!0;else if(_.type==="multiselect"){let i=Array.isArray(b)?b.map(String):[];if(i.length===0){if(_.required)return{answer:r,error:`请至少选择一项「${n}」`};continue}r[_.key]=i}else if(typeof b==="string"&&b!=="")r[_.key]=b;else if(_.required)return{answer:r,error:`请填写「${n}」`}}return{answer:r}}function nf(o,r){let c=o.form??{id:o.id,title:o.title??"",fields:[]},p=c.title||o.title||o.id,_=s("bp-pending-card");_.dataset.pendingKind="form",_.dataset.pendingId=o.id;let n=s("bp-pending-head");n.append(m("bp-pending-kind","表单"),m("bp-pending-action",p)),_.append(n);let b=pf(r,o.id),i=Gp.get(b)??{},a=[],T=s("bp-form-fields"),E=Array.isArray(c.fields)?c.fields:[];for(let u of E){if(!u||typeof u.key!=="string"||u.hidden)continue;let X=Ba(b,u,i,a);if(X)T.append(X.wrap)}if(a.length===0)T.append(s("bp-form-desc","这个表单没有可填写的字段，可直接提交。"));let x=tf(a);for(let u of a)u.wrap.hidden=!ut(u.field,x);_.append(T);let k=s("bp-pending-actions"),I=d("提交","bp-btn bp-btn-primary bp-sm");I.addEventListener("click",()=>{let u=qa(a);if(u.error){let X=`表单「${p}」：${u.error}`;if(r&&!no.hidden)xr(X);else $(X,"error");return}wc(o,{body:{answer:u.answer}},{nodeId:r})});let w=d("取消表单","bp-btn bp-sm");return w.addEventListener("click",()=>void wc(o,{cancel:!0},{nodeId:r})),k.append(I,w),_.append(k),_}function db(o,r,c){for(let p of[Wo,Cr]){if(!p)continue;for(let _ of p.querySelectorAll(".bp-pending-card")){if(_.dataset.pendingKind!==o||_.dataset.pendingId!==r)continue;for(let n of _.querySelectorAll("button, input, select"))n.disabled=c;_.classList.toggle("bp-pending-busy",c)}}}async function wc(o,r,c={}){let p=c.nodeId!==void 0?c.nodeId:N;if(!p)return;let _=`reply:${o.kind}:${o.id}`;if(G.has(_))return;G.add(_),db(o.kind,o.id,!0);let n={kind:o.kind,id:o.id,...r};try{let b=await l("POST",`/nodes/${encodeURIComponent(p)}/reply`,n);if(b.status>=200&&b.status<300){if(N===p){if(Zo=Zo.filter((a)=>!(a.kind===o.kind&&a.id===o.id)),cf(),D?.nodes.find((a)=>a.id===p))Ho()}if(!no.hidden)Br=Br.filter((i)=>!(i.nodeId===p&&i.kind===o.kind&&i.id===o.id)),$t(),xr(null);Gp.delete(pf(p,o.id)),Eo()}else{let i=`提交失败：${e(b.json??{},b.status)}`;if(!no.hidden)xr(i);else $(i,"error")}}catch(b){let i=`提交失败：${v(b)}`;if(!no.hidden)xr(i);else $(i,"error")}finally{G.delete(_),db(o.kind,o.id,!1),F()}}function bf(o){return o.status==="running"||o.status==="waiting"||(o.pendingCount??0)>0}function Pt(){if(Ir=null,$r=null,Ip="",Sp=null,To)To.hidden=!0,To.scrollTop=0;if(lo)lo.replaceChildren();if(jo)jo.textContent="",jo.classList.remove("bp-placeholder-text");if(Lr)Lr.textContent="";if(Qo)Qo.hidden=!0}function ff(){if(Ir=null,$r=null,Ip="",To)To.hidden=!0;if(lo)lo.replaceChildren();if(jo)jo.textContent="",jo.classList.remove("bp-placeholder-text");if(Lr)Lr.textContent="";if(Qo)Qo.hidden=!0}async function va(){if(!hp||B_)return;let o=N;if(!o)return;let r=D?.nodes.find((c)=>c.id===o);if(!r||!bf(r)){if(Ir||$r)ff();return}B_=!0;try{let c;try{c=await l("GET",`/nodes/${encodeURIComponent(o)}/live`)}catch{return}if(N!==o)return;if(c.status>=200&&c.status<300&&c.json&&typeof c.json==="object"){if(Ir=c.json,$r=o,ea(),Ir.status==="idle"&&r.status!=="idle")Eo()}}finally{B_=!1}}function ea(){let o=Ir,r=$r;if(!o||!r||N!==r)return;let c=o.current??{text:"",reasoning:"",tools:[]},p=Array.isArray(c.tools)?c.tools:[],_=typeof c.text==="string"?c.text:"",n=typeof c.reasoning==="string"?c.reasoning:"",b=typeof o.status==="string"?o.status:"";To.hidden=!1,st.textContent=b==="waiting"?"实时输出（等待批准/答复）":"实时输出";let i=JSON.stringify([r,b,_,n,p.map((E)=>[E.name,E.state,E.detail??""])]);if(i===Ip)return;let a=To.scrollHeight-To.scrollTop-To.clientHeight<48;Ip=i,lo.hidden=p.length===0,lo.replaceChildren();for(let E of p){let x=s("bp-liveout-tool");x.dataset.state=E.state;let k=E.name||"tool";x.textContent=`[tool] ${k} ${E.state}${E.detail?" · "+E.detail:""}`,x.title=x.textContent,lo.append(x)}Qo.hidden=n==="",Lr.textContent=n;let T=!_&&p.length===0&&!n;if(jo.textContent=T?"等待模型输出…":_,jo.classList.toggle("bp-placeholder-text",T),a)To.scrollTop=To.scrollHeight}async function Jp(o){let r;try{r=await l("GET",`/nodes/${encodeURIComponent(o)}/messages`)}catch(c){Pc(`服务不可用：${v(c)}`);return}if(N!==o)return;if(r.status>=200&&r.status<300&&r.json&&Array.isArray(r.json.messages))oi(o,r.json.messages);else if(r.status!==404)$(`读取消息失败：${e(r.json??{},r.status)}`,"error")}function oi(o,r){let c=JSON.stringify(r),p=Rp===o;if(p&&c===Up)return;let _=!p||Co.scrollHeight-Co.scrollTop-Co.clientHeight<48;if(Up=c,Rp=o,Co.replaceChildren(),r.length===0){Co.append(s("bp-msg-empty","还没有消息。点击「运行」让节点开始工作，或在下方发送消息。"));return}for(let n of r)Co.append(ri(n));if(_)Co.scrollTop=Co.scrollHeight}function ri(o){let r=o.role==="user"||o.role==="assistant"?o.role:"other",c=s(`bp-msg bp-msg-${r}`),p=s("bp-bubble"),_=typeof o.text==="string"?o.text:"",n=Array.isArray(o.tools)?o.tools:[];if(_)p.append(s("bp-msg-text",_));for(let b of n)p.append(s("bp-tool",`[tool] ${b}`));if(!_&&n.length===0)p.append(s("bp-tool","…"));return c.append(p),c}async function sc(o,r){let c=`${r}:${o}`;if(G.has(c))return;G.add(c),F();let p=D?.nodes.find((i)=>i.id===o),_=r==="run"&&p?.status==="error",n=r==="stop"?"stop":_?"retry":"start",b=r==="stop"?"停止":_?"重试":"启动";try{let i=await l("POST",`/nodes/${encodeURIComponent(o)}/${n}`);if(!(i.status>=200&&i.status<300))$(`${b}失败：${e(i.json??{},i.status)}`,"error")}catch(i){$(`${b}失败：${v(i)}`,"error")}finally{G.delete(c),F(),Eo()}}async function Lb(o){if(G.has("start-all")||G.has("stop-all"))return;G.add(o),F();let r=o==="start-all"?"全部启动":"全部停止";try{let c=await l("POST",`/${o}`);if(c.status>=200&&c.status<300){let _=((c.json??{}).results??[]).filter((n)=>!n.ok);if(_.length>0){let n=_[0],b=`${n.title??n.id}：${n.error??"失败"}${n.detail?" — "+n.detail:""}`;$(`${r}：${_.length} 个节点失败（${b}）`,"warn",8000)}}else $(`${r}失败：${e(c.json??{},c.status)}`,"error")}catch(c){$(`${r}失败：${v(c)}`,"error")}finally{G.delete(o),F(),Eo()}}async function Xb(){let o=N;if(!o)return;let r=Io.value.trim();if(!r){Io.focus();return}if(G.has("say"))return;G.add("say"),F();try{let c=await l("POST",`/nodes/${encodeURIComponent(o)}/say`,{text:r});if(c.status>=200&&c.status<300){if(N===o)Io.value="";await Jp(o),Eo()}else $(`发送失败：${e(c.json??{},c.status)}`,"error")}catch(c){$(`发送失败：${v(c)}`,"error")}finally{G.delete("say"),F()}}function Vr(){if(Xo===null)return;Xo=null,window.clearTimeout(bt),dr.textContent="删除节点",gr.hidden=!0,ur.checked=!1}function af(o){return Xo!==null&&Xo.nodeId===o&&Date.now()<Xo.expireAt}function Tf(){window.clearTimeout(bt),bt=window.setTimeout(()=>{let o=Xo;if(!o||Date.now()<o.expireAt)return;Vr()},Ct+50)}function ci(){if(!Xo)return;Xo.expireAt=Date.now()+Ct,Tf()}function pi(){let o=N;if(!o)return;if(af(o)){let r=ur.checked;Vr(),_i(o,r);return}Xo={nodeId:o,expireAt:Date.now()+Ct},Tf(),ur.checked=!1,gr.hidden=!1,dr.textContent="再点一次确认删除"}async function _i(o,r){let c=`del:${o}`;if(G.has(c))return;G.add(c),F();try{let p=await l("DELETE",`/nodes/${encodeURIComponent(o)}`,{deleteSession:r});if(p.status>=200&&p.status<300){let _=p.json??{};if(typeof _.sessionDeleteError==="string"&&_.sessionDeleteError)$(`节点已移入回收站，但删除 OpenCode 会话失败：${_.sessionDeleteError}`,"warn",8000);if(N===o)Xc();if(Eo(),!Fo.hidden)Dc()}else $(`删除失败：${e(p.json??{},p.status)}`,"error")}catch(p){$(`删除失败：${v(p)}`,"error")}finally{G.delete(c),F()}}function wt(){if(uo=null,Yo=null,tr)tr.hidden=!0,tr.textContent=""}function Gc(){if(!tr)return;tr.hidden=!Yo,tr.textContent=Yo??""}function ti(){let o=N;if(!o)return;let r=D?.nodes.find((c)=>c.id===o);if(!r)return;Vr(),uo=o,Yo=null,Mo.value=r.title,ir.value=r.prompt,Ho(),F(),Mo.focus()}function ot(){if(uo===null)return;uo=null,Yo=null,Ho(),F()}async function rt(){let o=uo;if(!o)return;let r=`edit:${o}`;if(G.has(r))return;let c=Mo.value.trim();if(!c){Yo="节点名称不能为空",Gc(),F(),Mo.focus();return}G.add(r),Yo=null,Gc(),F();try{let p=await l("PATCH",`/nodes/${encodeURIComponent(o)}`,{title:c,prompt:ir.value.trim()}),_=p.json?.node;if(p.status>=200&&p.status<300&&_&&_.id===o){if(uo===o)uo=null,Yo=null;if(D){let n=D.nodes.map((b)=>b.id===o?{...b,title:_.title,prompt:_.prompt}:b);Xr({...D,nodes:n})}Eo()}else if(uo===o)Yo=`保存失败：${e(p.json??{},p.status)}`,Gc()}catch(p){if(uo===o)Yo=`保存失败：${v(p)}`,Gc()}finally{G.delete(r),F()}}function Ef(){if(!Nr)return;Nr.textContent=`回收站 (${Mt})`,Nr.title="打开回收站"}function ni(o){if(typeof o!=="number"||!Number.isFinite(o))return"";let r=new Date(o),c=(p)=>String(p).padStart(2,"0");return`${r.getFullYear()}-${c(r.getMonth()+1)}-${c(r.getDate())} ${c(r.getHours())}:${c(r.getMinutes())}:${c(r.getSeconds())}`}function bi(){Fo.hidden=!1,Or(),Dc()}function ct(){Fo.hidden=!0}async function Dc(){let o;try{o=await l("GET","/trash")}catch(r){$(`读取回收站失败：${v(r)}`,"error");return}if(!(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.items))){$(`读取回收站失败：${e(o.json??{},o.status)}`,"error");return}jr=o.json.items,Mt=jr.length,Ef(),Or()}function Or(){if(!Fr)return;if(Fr.replaceChildren(),jr.length===0)Fr.append(s("bp-trash-empty","回收站是空的"));else for(let o of jr)Fr.append(fi(o));Hp.disabled=Ro||jr.length===0,er.disabled=Ro}function fi(o){let r=s("bp-trash-item");r.dataset.trashId=o.id;let c=s("bp-trash-item-head"),p=m("bp-trash-item-title",o.title);p.title=o.title,c.append(p);let _=s("bp-trash-item-meta"),n=m("",`删除时间：${ni(o.deletedAt)}`);n.title=String(o.deletedAt);let b=m("",o.sessionId?"已绑定 OpenCode 会话":"未绑定会话");if(o.sessionId)b.title=o.sessionId;_.append(n,b);let i=s("bp-trash-item-actions"),a=d("恢复","bp-btn bp-btn-primary bp-sm");a.disabled=Ro,a.addEventListener("click",()=>void ai(o.id));let T=d("彻底删除","bp-btn bp-btn-danger bp-sm");return T.disabled=Ro,T.addEventListener("click",()=>void ii(o.id)),i.append(a,T),r.append(c,_,i),r}async function ai(o){if(Ro)return;Ro=!0,Or();try{let r=await l("POST",`/trash/${encodeURIComponent(o)}/restore`);if(r.status>=200&&r.status<300)await Dc(),Eo();else $(`恢复失败：${e(r.json??{},r.status)}`,"error")}catch(r){$(`恢复失败：${v(r)}`,"error")}finally{Ro=!1,Or()}}async function ii(o){if(Ro)return;let r=er.checked;Ro=!0,Or();try{let c=await l("DELETE",`/trash/${encodeURIComponent(o)}`,{deleteSession:r});if(c.status>=200&&c.status<300){let p=c.json??{};if(typeof p.sessionDeleteError==="string"&&p.sessionDeleteError)$(`节点已彻底删除，但删除 OpenCode 会话失败：${p.sessionDeleteError}`,"warn",8000);await Dc(),Eo()}else $(`彻底删除失败：${e(c.json??{},c.status)}`,"error")}catch(c){$(`彻底删除失败：${v(c)}`,"error")}finally{Ro=!1,Or()}}async function Ti(){if(Ro||jr.length===0)return;let o=er.checked;Ro=!0,Or();try{let r=await l("POST","/trash/empty",{deleteSession:o});if(r.status>=200&&r.status<300){let c=r.json??{},p=Array.isArray(c.sessionDeleteErrors)?c.sessionDeleteErrors.length:0;if(p>0)$(`回收站已清空：移除 ${c.removed??0} 个节点，删除 ${c.sessionsDeleted??0} 个会话，${p} 个会话删除失败`,"warn",8000);await Dc(),Eo()}else $(`清空回收站失败：${e(r.json??{},r.status)}`,"error")}catch(r){$(`清空回收站失败：${v(r)}`,"error")}finally{Ro=!1,Or()}}function Ei(){if(!wr)return;wr.textContent=`收件箱 (${yb})`,wr.title="打开收件箱（所有节点的待处理项）"}function xr(o){if(!oc)return;oc.textContent=o??"",oc.hidden=!o}function Si(){xr(null),no.hidden=!1,$t(),Sf()}function pt(){no.hidden=!0,xr(null)}async function Sf(){if(F_)return;F_=!0;try{let o;try{o=await l("GET","/inbox")}catch(r){let c=`读取收件箱失败：${v(r)}`;if(!no.hidden)xr(c);else $(c,"error");return}if(!(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.items))){let r=`读取收件箱失败：${e(o.json??{},o.status)}`;if(!no.hidden)xr(r);else $(r,"error");return}Br=o.json.items,$t()}finally{F_=!1}}function $t(){if(!Cr)return;let o=JSON.stringify(Br);if(o===Ib)return;if(Ib=o,Cr.replaceChildren(),Br.length===0){Cr.append(s("bp-inbox-empty","收件箱是空的"));return}for(let r of Br)Cr.append(xi(r))}function xi(o){let r=s("bp-inbox-item");r.dataset.inboxNodeId=o.nodeId;let c=s("bp-inbox-item-head"),p=m("bp-inbox-item-title",o.nodeTitle||o.nodeId);return p.title=o.nodeTitle||o.nodeId,c.append(p),r.append(c),r.append(o.kind==="permission"?_f(o,o.nodeId):nf(o,o.nodeId)),r}function Vb(){if(xf(),Go.value="",Tr.value="",kp.textContent="新建节点",lb(),si(),Sr.value="",Wa(),Ka(),Lo.hidden=!1,window.setTimeout(()=>Go.focus(),0),!at||Mr!==null)Qb(!0);if(!it||Gr!==null)of(!0)}function Ap(){Lo.hidden=!0}function xf(){Pr.hidden=!0,Pr.textContent=""}function _t(o){Pr.hidden=!1,Pr.textContent=o}function si(){let o=[...D?.nodes??[]].sort((p,_)=>p.createdAt-_.createdAt);Sr.replaceChildren();let r=document.createElement("option");r.value="",r.textContent="无（独立节点）",Sr.append(r);let{placed:c}=It(o);for(let p of o){let _=document.createElement("option");_.value=p.id;let n=c.get(p.id)?.depth??0;_.textContent=`${"  ".repeat(n)}${n>0?"↳ ":""}${p.title}`,Sr.append(_)}}async function tt(){if(G.has("create"))return;let o=Go.value.trim();if(!o){_t("请填写节点名称"),Go.focus();return}xf(),G.add("create"),dc.disabled=!0;try{let r={title:o,prompt:Tr.value.trim(),parentId:Sr.value||null,directory:ko.value||Oo||Vc};r.agent=Ja();let c=ya();if(c)r.model=c;let p=await l("POST","/nodes",r),_=p.json&&p.json.node&&typeof p.json.node.id==="string"?p.json.node.id:null;if(p.status>=200&&p.status<300&&_){Ap();let n=p.json.node,b=D?.nodes??[],i=b.some((a)=>a.id===_)?b:[...b,{...n,status:n.status??"idle"}];Xr({nodes:i,liveCount:D?.liveCount??0}),Ut(_),Eo()}else _t(`创建失败：${e(p.json??{},p.status)}`)}catch(r){_t(`创建失败：${v(r)}`)}finally{G.delete("create"),dc.disabled=!1}}Ma();})();
