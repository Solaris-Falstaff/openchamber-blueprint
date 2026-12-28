(()=>{var X="openchamber.sdk",I=1;var Cr=`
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
`;function Lx(o){let p=o.documentElement;if(p.hasAttribute("data-oc-scrollbar-activity"))return;p.setAttribute("data-oc-scrollbar-activity","");let b=new WeakMap;o.addEventListener("scroll",(c)=>{let _=c.target===o?p:c.target;if(!(_ instanceof Element))return;if(!_.hasAttribute("data-oc-scrolling"))_.setAttribute("data-oc-scrolling","");let r=b.get(_);if(r!==void 0)clearTimeout(r);b.set(_,setTimeout(()=>{b.delete(_),_.removeAttribute("data-oc-scrolling")},1000))},{capture:!0,passive:!0})}var j1=`(${Lx.toString()})(document);`;var Gr=128,$r=65536;var lc=128;var ec=65536;var qp=1024;var nc=1024;class U extends Error{code;constructor(o,p){super(p);this.name="HostRequestError",this.code=o}}var po=(o,p=1024)=>{if(!o.trim()||o.length>p)throw new U("HOST_REJECTED",`Identity must contain 1 to ${p} characters.`)};var Hx=8000,Vx=192000,Kx=120000;var d1=(o)=>{let p=[],b=0,c=0;return{push:(_)=>{p.push(_),c+=_.length;while(c-b>o&&p.length>1){let r=p.shift();c-=r?.length??0,b=0}},pull:(_)=>{let r=0;while(r<_.length&&p.length>0){let x=p[0],n=Math.min(_.length-r,x.length-b);if(_.set(x.subarray(b,b+n),r),r+=n,b+=n,b>=x.length)p.shift(),c-=x.length,b=0}_.fill(0,r)},clear:()=>{p.length=0,b=0,c=0}}},Dx=({isEnabled:o,envelope:p,nextId:b,send:c,postClose:_})=>{let r=null;return{open:async()=>{if(r)throw new U("HOST_REJECTED","The microphone is already open in this frame.");if(!o())throw new U("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let f=globalThis.AudioContext;if(!(f instanceof Function))throw new U("UNSUPPORTED","This frame has no Web Audio.");let h=new f;if(h.sampleRate<Hx||h.sampleRate>Vx)throw h.close().catch(()=>{return}),new U("UNSUPPORTED",`Audio at ${h.sampleRate} Hz is not supported.`);let i=h.state==="suspended"?h.resume().catch(()=>{return}):void 0,A=d1(Math.round(h.sampleRate/4)),E=h.createScriptProcessor(1024,1,1);E.onaudioprocess=(Q)=>A.pull(Q.outputBuffer.getChannelData(0));let C=h.createMediaStreamDestination();E.connect(C);let M=new Set,z={queue:A,endedListeners:M,release:()=>{E.onaudioprocess=null,E.disconnect(),A.clear();for(let Q of C.stream.getTracks())Q.stop();h.close().catch(()=>{return})}};r=z;try{let Q=await c({...p,type:"microphone-open",id:b(),payload:{sampleRate:h.sampleRate}},Kx);if(!Q||!("opened"in Q)||Q.opened!==!0)throw new U("HOST_REJECTED","Host did not open the microphone.");if(await i,r!==z)throw new U("DISCONNECTED","The microphone closed while it was opening.")}catch(Q){if(r===z)r=null;throw z.release(),_(),Q}return{stream:C.stream,close:()=>{if(r!==z)return;r=null,z.release(),_()},onEnded:(Q)=>{return M.add(Q),()=>{M.delete(Q)}}}},handleMessage:(f)=>{if(f.type==="microphone-audio"){r?.queue.push(f.payload.samples);return}let h=r;if(!h)return;r=null,h.release();for(let i of h.endedListeners)try{i(f.payload.reason)}catch(A){console.error(A)}},release:()=>{if(!r)return;_(),r.release(),r=null}}};var Fx=/^[a-z][a-z0-9-]{0,39}$/;var yx=(o)=>Object(o)===o&&!Array.isArray(o),Nr=(o,p)=>Object.keys(o).every((b)=>p.includes(b)),Jx=(o)=>String(o)===o&&o.length>=1&&o.length<=60,Yx=(o)=>String(o)===o&&o.length>=1&&o.length<=80,tx=(o)=>{if(!Array.isArray(o)||o.length>4)return!1;let p=new Set;for(let b of o){if(!yx(b)||!Fx.test(b.id)||!Jx(b.label))return!1;if(b.disabled!==void 0&&b.disabled!==!0&&b.disabled!==!1)return!1;if(p.has(b.id))return!1;if(p.add(b.id),b.kind==="button"){if(!Nr(b,["kind","id","label","disabled"]))return!1;continue}if(b.kind!=="select"||!Nr(b,["kind","id","label","value","options","disabled"]))return!1;if(!Yx(b.value)||!Array.isArray(b.options)||b.options.length<1||b.options.length>16)return!1;let c=new Set;for(let _ of b.options){if(!yx(_)||!Nr(_,["value","label"])||!Yx(_.value)||!Jx(_.label)||c.has(_.value))return!1;c.add(_.value)}if(!c.has(b.value))return!1}return!0};var o_=60,Zx=(o)=>{if(o===null||o===void 0)return{ok:!0,summary:null};if(typeof o!=="string")return{ok:!1,message:`Status summary must be a string of 1 to ${o_} characters, or null.`};let p=o.trim();if(p.length===0)return{ok:!0,summary:null};if(p.length>o_)return{ok:!1,message:`Status summary must be at most ${o_} characters.`};return{ok:!0,summary:p}},Qx=(o,p,b,c)=>({setStatusSummary:(_)=>{let r=c();if(r===void 0)return b("UNSUPPORTED","This host does not support status summaries.");let x=Zx(_);if(!x.ok)return b("HOST_REJECTED",x.message);return o({channel:X,v:I,type:"status-summary",id:p(),payload:{summary:x.summary,scope:r}})}});var jx=["{id}","{segment}","{segments+}"];var wh=new Set(jx);var dx=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var Mh=new Set(dx);var p_=20000000,b_=256;var Mr=(o)=>("bytes"in o)?o.bytes.byteLength:o.content.length,mx=(o,p)=>{if(o.path!==p.path||o.readOnly!==p.readOnly)return!1;if(o.encoding==="text"||p.encoding==="text")return o.encoding==="text"&&p.encoding==="text"&&o.content===p.content;if(o.bytes.byteLength!==p.bytes.byteLength)return!1;for(let b=0;b<o.bytes.byteLength;b+=1)if(o.bytes[b]!==p.bytes[b])return!1;return!0};var qx=128,Bx=256,vx=86400000,sx=(o,p)=>String(o)===o&&o.length>0&&o.length<=p,Pr=(o)=>o!==null&&o!==void 0&&Object(o)===o&&sx(o.providerID,qx)&&sx(o.modelID,Bx),_a=(o)=>Boolean(o&&"model"in o&&(o.model===null||Pr(o.model))),lx=(o,p,b,c)=>({pickModel:async(_={})=>{if(!c())return b("UNSUPPORTED","This OpenChamber cannot show its model picker to extensions.");let r=_.current;if(r!==void 0&&!Pr(r))return b("HOST_REJECTED","current needs a providerID and a modelID.");let x=await o({channel:X,v:I,type:"pick-model",id:p(),payload:r?{current:{providerID:r.providerID,modelID:r.modelID}}:{}},vx);if(!_a(x))return b("HOST_REJECTED","Host did not return a model choice.");return x.model}});var Xr=120,Ir=500,ur=128,ex=(o)=>Boolean(o&&"delivered"in o&&(o.delivered===!0||o.delivered===!1&&("reason"in o)&&o.reason==="extension-disabled")),on=(o,p,b,c)=>({notify:async(_)=>{if(!c())return b("UNSUPPORTED","This host does not support extension notifications.");let r=_.title.trim();if(!r||r.length>Xr)return b("HOST_REJECTED",`Notification title must contain 1 to ${Xr} characters.`);let x={title:r};if(_.body!==void 0){let k=_.body.trim();if(!k||k.length>Ir)return b("HOST_REJECTED",`Notification body must contain 1 to ${Ir} characters.`);x.body=k}if(_.tag!==void 0){let k=_.tag.trim();if(!k||k.length>ur)return b("HOST_REJECTED",`Notification tag must contain 1 to ${ur} characters.`);x.tag=k}if(_.showWhenFocused!==void 0)x.showWhenFocused=_.showWhenFocused;let n=await o({channel:X,v:I,type:"notify",id:p(),payload:x});if(!ex(n))return b("HOST_REJECTED","Host did not return a notification result.");return n}});var pn=/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;var ra=new Set(["prototype","constructor"]),c_=(o)=>o!==null&&o!==void 0&&Object(o)!==o&&String(o)===o,Wr=(o)=>o===!0||o===!1,xa=(o)=>c_(o)||Number.isFinite(o)||Wr(o);var Ib=(o)=>c_(o)&&pn.test(o)&&!ra.has(o);var bn=(o)=>{if(o===null||o===void 0||Array.isArray(o)||Object(o)!==o)return!1;let p=Object.getPrototypeOf(o);return p===null||p===Object.prototype},ub=(o)=>{if(!bn(o))return!1;let p=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,b])=>b.enumerable);if(p.length>32)return!1;if(!p.every(([b,c])=>("value"in c)&&Ib(b)&&xa(c.value)))return!1;return new TextEncoder().encode(JSON.stringify(o)).byteLength<=65536},zr=(o)=>{if(!bn(o))return!1;let p=Object.entries(Object.getOwnPropertyDescriptors(o)).filter(([,b])=>b.enumerable);for(let[b,c]of p){if(!("value"in c))return!1;if(b==="options"){if(c.value!==void 0&&!ub(c.value))return!1}else if(b==="unset"){if(c.value!==void 0){if(!Array.isArray(c.value)||c.value.length>32)return!1;if(!c.value.every((_)=>c_(_)&&Ib(_)))return!1}}else if(b==="replace"){if(c.value!==void 0&&!Wr(c.value))return!1}else return!1}return!0},na=(o)=>Array.isArray(o)&&o.length<=32&&o.every((p)=>c_(p)&&Ib(p)),__=(o)=>Boolean(o&&"kind"in o&&o.kind==="opencode-plugin-options"&&ub(o.options)&&na(o.secretsSet)&&(o.applied===void 0||Wr(o.applied)));var cn={channel:X,v:I},_n=(o)=>o.applied===void 0?{options:o.options,secretsSet:o.secretsSet}:{options:o.options,secretsSet:o.secretsSet,applied:o.applied},fa=(o)=>{if(Array.isArray(o))return!1;let p=Object.getPrototypeOf(o);return p===null||p===Object.prototype},aa=(o)=>Object(o)!==o&&String(o)===o,rn=({send:o,nextId:p,refuse:b,hostSupportsOptions:c,emit:_})=>{let r=new Set,x=null;return{calls:{getOpenCodePluginOptions:async()=>{if(!c())return b("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");let k=await o({...cn,type:"opencode-plugin-options-get",id:p()});if(!__(k))return b("HOST_REJECTED","Host did not return OpenCode plugin options.");return _n(k)},setOpenCodePluginOptions:async(k,f)=>{if(!c())return b("UNSUPPORTED","This OpenChamber does not support OpenCode plugin options.");if(!ub(k))return b("HOST_REJECTED","Plugin options must be a bounded JSON object with safe keys.");let h={options:k};if(f!==void 0){if(f===null||Object(f)!==f||!fa(f))return b("HOST_REJECTED","Plugin options update settings must be a plain object.");let A=Object.entries(Object.getOwnPropertyDescriptors(f)).filter(([,E])=>E.enumerable);for(let[E,C]of A)if(!("value"in C)||E!=="unset"&&E!=="replace")return b("HOST_REJECTED","Plugin options update only supports unset and replace.");if(f.unset!==void 0)h.unset=f.unset;if(f.replace!==void 0)h.replace=f.replace}if(!zr(h))return b("HOST_REJECTED","Plugin options update is invalid.");let i=await o({...cn,type:"opencode-plugin-options-set",id:p(),payload:h});if(!__(i))return b("HOST_REJECTED","Host did not return updated OpenCode plugin options.");return _n(i)},onOpenCodePluginOptions:(k)=>{if(r.add(k),x)k(x);return()=>{r.delete(k)}}},push:({payload:k})=>{if(!ub(k.options)||!Array.isArray(k.secretsSet)||!k.secretsSet.every((h)=>aa(h)&&Ib(h)))return;let f=k.applied===void 0?{options:k.options,secretsSet:k.secretsSet}:{options:k.options,secretsSet:k.secretsSet,applied:k.applied};x=f,_(r,f)},dispose:()=>{r.clear(),x=null}}};var xn=(o,p)=>{let b=(_)=>{o.add(_);let r=p();if(r)_(r);return()=>{o.delete(_)}};return{onReady:b,onLocale:(_)=>{let r=null;return b((x)=>{if(x.locale===r)return;r=x.locale,_(x.locale)})}}};var nn=/^[A-Za-z0-9_-]{1,80}$/;var fn=["left","right","top","bottom"];var an=(o,p=0,b={remaining:16000})=>{if(--b.remaining<0||p>=32)return!1;if(o===null)return!0;let c=Array.isArray(o)?o:Object(o)===o?Object.values(o):[];for(let _ of c)if(!an(_,p+1,b))return!1;return!0},Lr=(o)=>{if(o===null||o===!0||o===!1)return!0;if(Array.isArray(o))return Object.keys(o).every((p)=>/^(0|[1-9]\d*)$/.test(p)&&Number(p)<o.length)&&o.every(Lr);if(Object(o)===o){let p=Object.getPrototypeOf(o);return(p===null||p===Object.prototype)&&Object.values(o).every(Lr)}return String(o)===o||Number.isFinite(o)},Hr=(o)=>{try{if(String(o.id)!==o.id||!nn.test(o.id)||!Number.isFinite(o.anchor.x)||Math.abs(o.anchor.x)>1e5||!Number.isFinite(o.anchor.y)||Math.abs(o.anchor.y)>1e5||!Number.isFinite(o.anchor.width)||!Number.isFinite(o.anchor.height)||o.anchor.width<=0||o.anchor.height<=0||o.anchor.width>1e5||o.anchor.height>1e5||!Number.isInteger(o.width)||o.width<160||o.width>640||!Number.isInteger(o.height)||o.height<48||o.height>480||o.side!==void 0&&!fn.includes(o.side)||o.focus!==void 0&&o.focus!==!0&&o.focus!==!1||!an(o.data)||!Lr(o.data))return!1;return JSON.stringify(o.data).length<=16000}catch{return!1}},Vr=(o)=>o?.surface==="block"&&o.block?.placement==="popover"?o.block.name:null,kn=(o,p)=>(b)=>{if(!("key"in b)||b.key!=="Escape")return;let c=o(),_=c?.surface==="popover"?c.popover?.id:Vr(c);if(!_)return;b.preventDefault(),p(_)};var Tn=/^[0-9a-f]{7,64}$/i,hn=(o)=>Tn.test(o),Kr=255,On=(o,p,b)=>({openSurface:(c,_)=>o({channel:X,v:I,type:"open-surface",id:p(),payload:_===void 0?{surfaceId:c}:{surfaceId:c,options:_}}),openCommit:(c)=>hn(c)?o({channel:X,v:I,type:"open-commit",id:p(),payload:{sha:c}}):b("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:c})=>{let _=c.trim();if(!_||_.length>Kr)return b(`Base must contain 1 to ${Kr} characters.`);return o({channel:X,v:I,type:"open-walkthrough",id:p(),payload:{base:_}})}});var ka=(o)=>o<=31||o>=127&&o<=159||o===1564||o===8206||o===8207||o>=8234&&o<=8238||o>=8294&&o<=8297,En=(o)=>{if(o===void 0||String(o)!==o)return;let p="";for(let c=0;c<o.length;c+=1){let _=o.charCodeAt(c);p+=ka(_)?" ":o[c]}let b=p.replace(/\s+/g," ").trim().slice(0,200).trim();return b.length>0?b:void 0},Sn=(o)=>{if(!o.dirty)return{dirty:!1};let p=En(o.reason);return p?{dirty:!0,reason:p}:{dirty:!0}},An=(o)=>{let p=null,b=null,c=(_)=>{if(!o.canPost()||!o.isSupported())return;if(b&&b.dirty===_.dirty&&b.reason===_.reason)return;b={dirty:_.dirty,reason:_.reason},o.post({...o.envelope,type:"page-dirty",payload:_})};return{report:(_)=>{if(!o.canPost()||!_||_.dirty!==!0&&_.dirty!==!1)return;let r=Sn(_);if(!o.hasReady()){p=r;return}c(r)},onReady:(_)=>{if(!_){p=null,b=null;return}if(p!==null){let r=p;p=null,c(r)}},dispose:()=>{p=null,b=null}}};var yr=2000;var gn=["file","directory","other","missing"],Jr=(o)=>Boolean(o&&"sessionId"in o),Yr=(o)=>Boolean(o&&"sent"in o&&!("sessionId"in o));var r_=500,x_=32000,wn=16000,Rn=128,Cn=200,n_=2000,Gn=16000,$n=80,Nn=200,Mn=16000;var Pn=2000;var Fr=20000,f_=1024,a_=2000000;var k_=64000,T_=8000,tr=4000;var Zr=960000;var Xn=999,In=1e4,fc=500,h_=1024,Qr=512,O_=2048,ac=32,jr=120000,un=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","TOO_MANY_NOTIFICATIONS","UNSUPPORTED"],Wn=["stopped","starting","ready","failed"],Ta=new Set(un),zn=(o)=>Ta.has(o),Ln=(o)=>o&&zn(o)?o:"HOST_REJECTED",Wb=(o)=>{if(o===void 0)return!1;if(o===null||o===!0||o===!1)return!0;if(String(o)===o)return!0;if(Number(o)===o)return Number.isFinite(o);if(Array.isArray(o))return o.every(Wb);if(Object(o)===o)return Object.values(o).every(Wb);return!1},Hn=(o)=>Wb(o)&&JSON.stringify(o).length<=Mn,Un=(o)=>o?.trim().slice(0,Nn)??"",nb=(o)=>{let p=o.id.trim().slice(0,Rn),b=o.title.trim().slice(0,Cn),c=o.url.trim().slice(0,n_),_=o.text?.trim().slice(0,Gn),r=o.author?.trim().slice(0,$n),x=o.kind==="pull"?"pull":"issue",n={providerId:o.providerId.trim(),id:p,title:b||p,url:c,kind:x};if(_)n.text=_;if(r)n.author=r;if(x==="pull"){let k=Un(o.branches?.head),f=Un(o.branches?.base);if(k&&f)n.branches={head:k,base:f}}if(Hn(o.data))n.data=o.data;return n},dr=(o)=>{let p=nb(o);if(o.projectId)p.projectId=o.projectId;if(o.navigation)p.navigation=o.navigation;if(o.worktree)p.worktree=o.worktree;return p},mr=(o)=>{let p={text:o.text.trim().slice(0,wn)};if(o.send)p.send=!0;return p},sr=(o)=>{if(o===null||!Number.isFinite(o))return null;return Math.min(Xn,Math.max(0,Math.round(o)))},qr=(o)=>{if(!Number.isFinite(o))return 0;return Math.min(In,Math.max(0,Math.ceil(o)))};var zb=(o)=>o.length>0&&o.length<=f_&&!o.includes("\x00")&&!o.includes("\\");var kc=(o)=>{if(!o.startsWith("/")||o.includes("\x00")||o.includes("\\")||o.includes("://"))return!1;if(o.length>Pn)return!1;return!o.split("/").some((b)=>b==="."||b==="..")},ha=new Set(Wn),Br=(o)=>Boolean(o&&"status"in o&&ha.has(String(o.status))&&!("body"in o)),vr=(o)=>Boolean(o&&"content"in o&&String(o.content)===o.content),lr=(o)=>Boolean(o&&"written"in o&&o.written===!0),er=(o)=>Boolean(o&&"entries"in o&&Array.isArray(o.entries)),Oa=new Set(gn),o0=(o)=>Boolean(o&&"kind"in o&&"size"in o&&Oa.has(String(o.kind))&&Number.isFinite(o.size)),p0=(o)=>Boolean(o&&"text"in o&&String(o.text)===o.text&&!("status"in o)),ia=new Set(["workspace","shells","knowledge","workflow-runs","ready","directory","session","connection","settings","opencode-plugin-options","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),Ea=(o)=>Object(o)===o?o:null,Dr=(o)=>String(o)===o&&o.length>0,Sa=(o)=>{if(!Dr(o.id))return null;if(o.ok===!0){let p={channel:X,v:I,type:"result",id:o.id,ok:!0};if(Object(o.payload)===o.payload)p.payload=o.payload;return p}if(o.ok===!1&&Dr(o.error))return{channel:X,v:I,type:"result",id:o.id,ok:!1,error:o.error,code:Ln(Dr(o.code)?o.code:void 0)};return null},b0=(o)=>{let p=Ea(o);if(!p||p.channel!==X||p.v!==I)return null;if(p.type==="result")return Sa(p);if(!ia.has(String(p.type))||Object(p.payload)!==p.payload)return null;return p};var Vn=(o,p,b,c)=>{let _={channel:X,v:I},r=(n)=>n!==void 0&&(!n.trim()||n.length>1024),x=()=>b("UNSUPPORTED","This OpenChamber cannot target a session or remove a link.");return{sessionLink:(n)=>{if(r(n.sessionId))return b("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(n.sessionId!==void 0&&!c())return x();return o({..._,type:"session-link",id:p(),payload:{...nb(n),sessionId:n.sessionId}})},sessionUnlink:({url:n,sessionId:k})=>{if(r(k))return b("HOST_REJECTED","Identity must contain 1 to 1024 characters.");if(!c())return x();let f=n.trim().slice(0,n_);if(!f)return b("BAD_PATH","A link URL is required.");return o({..._,type:"session-unlink",id:p(),payload:{url:f,sessionId:k}})}}};var c0=67108864,Kn=300000,i_=(o)=>Boolean(o&&"status"in o&&"body"in o&&Number.isInteger(o.status)),Dn=(o)=>Boolean(o&&"status"in o&&"bytes"in o&&Number.isInteger(o.status)&&o.bytes instanceof Uint8Array),yn=(o,p,b,c,_)=>{async function r(x){if(!kc(x.path))return c();let n=x.responseType==="bytes",k=x.bytes!==void 0||n;if(k&&!_())return b("UNSUPPORTED","This OpenChamber cannot move bytes between a panel and its service.");if(x.bytes!==void 0){if(!(x.bytes instanceof Uint8Array)||x.body!==void 0||x.method==="GET")return b("HOST_REJECTED","Send bytes as a Uint8Array, without a body, on a method other than GET.");if(x.bytes.byteLength>c0)return b("FILE_TOO_LARGE",`Bytes are over ${c0}.`)}let f={channel:X,v:I,type:"service-request",id:p(),payload:x},h=await(k?o(f,Kn):o(f));if(n){if(Dn(h))return h}else if(i_(h))return h;return b("HOST_REJECTED","Host service request result was empty.")}return r};var Jn=(o)=>{if(!o||Object(o)!==o)return!1;let p=o;if(p.kind==="image"){let b=String(p.mime),c=String(p.dataUrl),_=p.background===null?null:String(p.background);return b===p.mime&&b.length>0&&c===p.dataUrl&&c.startsWith("data:")&&(_===null||_===p.background)}if(p.kind==="symbol"){let b=String(p.symbol),c=p.color===null?null:String(p.color);return b===p.symbol&&b.length>0&&(c===null||c===p.color)}return!1};var Yn=(o,p,b,c)=>{let _={channel:X,v:I},r=async(x)=>{if(x.kind!=="projects")b(x.projectId);let n=await o({..._,type:"workspace-read",id:p(),payload:x});if(!n||!("kind"in n)||!("state"in n)||n.kind!==x.kind)return c("Host did not return workspace data.");return n};return{listProjects:async()=>{let x=await r({kind:"projects"});if(x.kind!=="projects")return c("Expected projects.");return x},getProjectIcon:async(x)=>{b(x);let n=await o({..._,type:"project-icon",id:p(),payload:{projectId:x}});if(!Jn(n))return c("Host did not return a project icon.");return n},listWorktrees:async(x)=>{let n=await r({kind:"worktrees",projectId:x});if(n.kind!=="worktrees")return c("Expected worktrees.");return n},listSessions:async(x)=>{let n=await r({kind:"sessions",projectId:x});if(n.kind!=="sessions")return c("Expected sessions.");return n}}};var Lb={channel:X,v:I},_0=(o)=>Number.isSafeInteger(o)&&o>=0,Fn=(o)=>Array.isArray(o.plans)&&Array.isArray(o.todos)&&_0(o.plansTotal)&&_0(o.todosTotal)&&(o.complete===!0||o.complete===!1)&&["ready","loading","error"].includes(o.state),tn=({send:o,post:p,nextId:b,isDisposed:c,emit:_})=>{let r=new Map;return{calls:{listKnowledge:async(n,k)=>{po(n,qp);let{plansOffset:f,todosOffset:h}=k??{};if([f,h].some((A)=>A!==void 0&&!_0(A)))throw new U("HOST_REJECTED","Knowledge offsets must be non-negative safe integers.");let i=await o({...Lb,type:"knowledge-list",id:b(),payload:{projectId:n,plansOffset:f,todosOffset:h}});if(!i||!("kind"in i)||i.kind!=="knowledge"||i.projectId!==n||!Fn(i))throw new U("HOST_REJECTED","Host did not return project knowledge.");return i},onKnowledge:async(n,k)=>{po(n,qp);let f=b(),h=()=>{if(!r.delete(f)||c())return;p({...Lb,type:"knowledge-unsubscribe",id:b(),payload:{subscriptionId:f}})};r.set(f,(i)=>{if(i?.kind==="knowledge"&&i.projectId===n&&Fn(i))k(i)});try{await o({...Lb,type:"knowledge-subscribe",id:b(),payload:{subscriptionId:f,projectId:n}})}catch(i){throw h(),i}return h},readKnowledgePlan:async(n,k)=>{po(n,qp),po(k,qp);let f=await o({...Lb,type:"knowledge-read-plan",id:b(),payload:{projectId:n,planId:k}});if(!f||!("id"in f)||f.id!==k||!("title"in f)||String(f.title)!==f.title||!("body"in f)||String(f.body)!==f.body)throw new U("HOST_REJECTED","Host did not return a project plan.");return{id:f.id,title:f.title,body:f.body}},openKnowledgePlan:async(n,k)=>{po(n,qp),po(k,qp),await o({...Lb,type:"knowledge-open-plan",id:b(),payload:{projectId:n,planId:k}})}},push:({payload:n})=>{let k=r.get(n.subscriptionId);if(k)_([k],n.snapshot)},dispose:()=>{for(let n of r.keys())p({...Lb,type:"knowledge-unsubscribe",id:b(),payload:{subscriptionId:n}});r.clear()}}};var E_={channel:X,v:I},Zn=(o,p)=>Boolean(o&&"kind"in o&&o.kind==="workflow-runs"&&o.sessionId===p&&Array.isArray(o.runs)&&Number.isSafeInteger(o.runsTotal)&&o.runsTotal>=0&&(o.complete===!0||o.complete===!1)&&["loading","ready","error","unavailable"].includes(o.state)),Qn=({send:o,post:p,nextId:b,isDisposed:c,emit:_})=>{let r=new Map,x=(k)=>p({...E_,type:"workflow-runs-unsubscribe",id:b(),payload:{subscriptionId:k}});return{calls:{listWorkflowRuns:async(k,f)=>{po(k,nc);let{runsOffset:h}=f??{};if(h!==void 0&&(!Number.isSafeInteger(h)||h<0))throw new U("HOST_REJECTED","Workflow run offset must be a non-negative safe integer.");let i=await o({...E_,type:"workflow-runs-list",id:b(),payload:{sessionId:k,runsOffset:h}});if(!Zn(i,k))throw new U("HOST_REJECTED","Host did not return workflow runs for that session.");return i},onWorkflowRuns:async(k,f)=>{po(k,nc);let h=b(),i=()=>{if(r.delete(h)&&!c())x(h)};r.set(h,{sessionId:k,listener:f});try{await o({...E_,type:"workflow-runs-subscribe",id:b(),payload:{subscriptionId:h,sessionId:k}})}catch(A){throw i(),A}return i},openWorkflowRun:async(k,f)=>{po(k,nc),po(f,nc),await o({...E_,type:"workflow-run-open",id:b(),payload:{sessionId:k,runId:f}})}},push:({payload:k})=>{let f=r.get(k.subscriptionId);if(!f||!Zn(k.snapshot,f.sessionId))return;if(k.terminal===!0)r.delete(k.subscriptionId);_([f.listener],k.snapshot)},dispose:()=>{for(let k of r.keys())x(k);r.clear()}}};var jn=(o)=>{let p=tn(o),b=Qn(o);return{calls:{...p.calls,...b.calls},push:(c)=>{if(c.type==="knowledge")p.push(c);else b.push(c)},dispose:()=>{p.dispose(),b.dispose()}}};var fb=100,dn=20,mn=128,sn=1024;var Aa=(o)=>o==="any"||o==="me"||o==="created",Ua=(o)=>o==="all"||o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",x0=(o,p,b)=>{let c=o.trim();if(!c||c.length>p)throw new U("HOST_REJECTED",`${b} must contain 1 to ${p} characters.`);return c},r0=(o,p,b)=>o===void 0?void 0:x0(o,p,b),ga=(o)=>{let p={},b=r0(o.query,Qr,"Query");if(b!==void 0)p.query=b;let c=r0(o.cursor,O_,"Cursor");if(c!==void 0)p.cursor=c;let _=r0(o.state,ac,"State filter");if(_!==void 0)p.state=_;if(o.people!==void 0){if(!Aa(o.people))throw new U("HOST_REJECTED",`Unknown people filter: ${String(o.people)}`);p.people=o.people}if(o.priority!==void 0){if(!Ua(o.priority))throw new U("HOST_REJECTED",`Unknown priority filter: ${String(o.priority)}`);p.priority=o.priority}if(o.containerId===null)p.containerId=null;else if(o.containerId!==void 0)p.containerId=x0(o.containerId,h_,"Container id");return p},wa=(o)=>o==="triage"||o==="backlog"||o==="todo"||o==="in-progress"||o==="done"||o==="canceled",Ra=(o)=>o==="none"||o==="urgent"||o==="high"||o==="medium"||o==="low",Ca=(o)=>o==="project"||o==="board"||o==="sprint",$o=(o,p)=>String(o)===o&&o.length>=1&&o.length<=p,Tc=(o,p)=>String(o)===o&&o.length<=p,Hp=(o,p)=>o===null||o===void 0||Tc(o,p),Ga=(o)=>$o(o,2048)&&/^https?:\/\//i.test(o)&&URL.canParse(o),qn=(o)=>Object(o)===o&&!Array.isArray(o)&&Hp(o.name,256)&&Hp(o.avatarUrl,2048),$a=(o)=>Object(o)===o&&!Array.isArray(o)&&(o.id===null||$o(o.id,1024))&&Tc(o.name,256)&&(o.category===null||wa(o.category)),Na=(o)=>Object(o)===o&&!Array.isArray(o)&&$o(o.id,1024)&&$o(o.name,256)&&Hp(o.color,32),Ma=(o)=>Object(o)===o&&!Array.isArray(o)&&$o(o.id,1024)&&$o(o.label,mn)&&Tc(o.value,sn),Pa=(o)=>Object(o)===o&&!Array.isArray(o)&&Number.isInteger(o.total)&&o.total>=0&&Number.isInteger(o.done)&&o.done>=0&&(o.more===!0||o.more===!1),Xa=(o)=>Object(o)===o&&!Array.isArray(o)&&$o(o.id,1024)&&Hp(o.key,64)&&$o(o.name,256),Ia=(o)=>Object(o)===o&&!Array.isArray(o)&&$o(o.id,1024)&&Hp(o.key,64)&&$o(o.name,256)&&(o.kind===void 0||Ca(o.kind))&&(o.parent===void 0||o.parent===null||Xa(o.parent)),S_=(o)=>Object(o)===o&&!Array.isArray(o)&&$o(o.provider,256)&&$o(o.id,1024)&&$o(o.identifier,128)&&Tc(o.title,4096)&&Ga(o.url)&&(o.state===null||$a(o.state))&&(o.priority===void 0||o.priority===null||Ra(o.priority))&&(o.labels===void 0||Array.isArray(o.labels)&&o.labels.length<=fb&&o.labels.every(Na))&&(o.fields===void 0||Array.isArray(o.fields)&&o.fields.length<=dn&&o.fields.every(Ma))&&(o.assignee===void 0||o.assignee===null||qn(o.assignee))&&(o.container===void 0||o.container===null||Ia(o.container))&&(o.progress===void 0||o.progress===null||Pa(o.progress))&&Hp(o.updatedAt,64)&&(o.parent===void 0||o.parent===null||S_(o.parent)),ua=(o)=>Object(o)===o&&!Array.isArray(o)&&$o(o.id,1024)&&Tc(o.body,65536)&&Hp(o.createdAt,64)&&(o.author===null||qn(o.author)),Wa=(o)=>S_(o)&&Hp(o.description,262144)&&(o.comments===void 0||Array.isArray(o.comments)&&o.comments.length<=fb&&o.comments.every(ua))&&(o.children===void 0||Array.isArray(o.children)&&o.children.length<=fb&&o.children.every(S_))&&(o.childrenMore===void 0||o.childrenMore===!0||o.childrenMore===!1),za=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&Array.isArray(o.items)&&o.items.length<=fb&&o.items.every(S_)&&Hp(o.cursor,O_)&&(o.hasMore===!0||o.hasMore===!1)},La=(o)=>{if(Object(o)!==o||Array.isArray(o))return!1;if(o.connected===!1)return!0;return o.connected===!0&&(o.item===null||Wa(o.item))},Ha=(o)=>Object(o)===o&&!Array.isArray(o)&&$o(o.name,256)&&Array.isArray(o.stateFilters)&&o.stateFilters.length<=ac&&o.stateFilters.every((p)=>$o(p,ac))&&(o.people===!0||o.people===!1)&&(o.priority===!0||o.priority===!1),Bn=(o,p)=>{if(!o||!("op"in o)||!("result"in o)||p!==void 0&&o.op!==p)return!1;if(o.op==="list")return za(o.result);if(o.op==="get")return La(o.result);if(o.op==="filters")return Ha(o.result);return!1},n0=({envelope:o,nextId:p,send:b})=>{let c=async(_)=>{let r=await b({...o,type:"tracker",id:p(),payload:_});if(!Bn(r,_.op))throw new U("HOST_REJECTED","Host did not return tracker data.");return r};return{list:async(_={})=>{let r=await c({op:"list",options:ga(_)});if(r.op!=="list")throw new U("HOST_REJECTED","Host did not return tracker items.");return r.result},get:async(_)=>{let r=await c({op:"get",id:x0(_,h_,"Item id")});if(r.op!=="get")throw new U("HOST_REJECTED","Host did not return the tracker item.");return r.result},filters:async()=>{let _=await c({op:"filters"});if(_.op!=="filters")throw new U("HOST_REJECTED","Host did not return tracker filters.");return _.result}}};var Va=(o)=>("key"in o)&&("metaKey"in o)&&("ctrlKey"in o),Ka=(o)=>(o.metaKey||o.ctrlKey)&&!o.altKey&&!o.shiftKey&&o.key.toLowerCase()==="s",vn=()=>Promise.reject(new U("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),A_=()=>Promise.reject(new U("BAD_PATH",`File path must be 1 to ${f_} characters without NUL or backslash.`)),U_=(o)=>{if(o===void 0)return;if(Object(o)!==o||Array.isArray(o)||o.scope!==void 0&&o.scope!=="instance"&&o.scope!=="device")throw new U("HOST_REJECTED",'Storage scope must be "instance" or "device".');return o.scope==="device"?"device":void 0},W=(o)=>{return o.value+=1,`oc-${o.value}`},f0=(o={})=>{let p=o.target??("window"in globalThis?window:null);if(!p)throw new U("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let b=o.acceptSource??((a)=>a===p.parent),c=o.requestTimeoutMs??Fr,_=o.trackerTimeoutMs??jr,r=new Set,x=new Set,n=new Set,k=new Set,f=new Set,h=new Set,i=new Set,A=new Set,E=new Set,C=new Set,M=new Set,z=new Set,Q=[],l=null,D=null,J=new Set,m=new Set,xo=null,Ro=null,ao=!1,s=new Map,So=new Map,V=new Map,t=!1,w={value:0},g=null,Co=null,Op=!1,ip=!1,Ep=null,sp=(a)=>{if(!a)return null;return{sessionId:a.id,phase:a.busy?"started":"completed"}},bo=(a)=>{p.parent.postMessage(a,"*")},Lp=()=>{if(t||p.parent===p||z.size===0||g?.features?.lateGenerateResults!==!0)return;bo({channel:X,v:I,type:"generate-late-listen"})},j=(a,O)=>{for(let N of a)try{N(O)}catch(P){console.error(P)}},Yo=(a)=>{if(!(a instanceof MessageEvent))return;if(!b(a.source))return;let O=b0(a.data);if(!O)return;if(O.type==="workspace"){let P=So.get(O.payload.subscriptionId);if(P)j([P],O.payload.snapshot);return}if(O.type==="shells"){let P=V.get(O.payload.subscriptionId);if(P)j([P],O.payload.snapshot);return}if(O.type==="knowledge"||O.type==="workflow-runs")return wr.push(O);if(O.type==="opencode-plugin-options")return Rr.push(O);if(O.type==="microphone-audio"||O.type==="microphone-ended"){Ur.handleMessage(O);return}if(O.type==="ready"){if(g=O.payload,Co=sp(O.payload.session),Ar.onReady(O.payload.features?.pageDirtyGuard===!0),j(r,O.payload),j(x,O.payload.directory),j(n,O.payload.session),Co)j(k,Co);if(j(f,O.payload.connection),j(h,O.payload.settings),j(i,O.payload.item),O.payload.block)j(A,O.payload.block);Lp();return}if(O.type==="service-event"){j(E,O.payload);return}if(O.type==="generate-late"){if(z.size===0)Q.push(O.payload);else j(z,O.payload);return}if(O.type==="directory"){if(g)g={...g,directory:O.payload.directory};j(x,O.payload.directory);return}if(O.type==="session"){if(g)g={...g,session:O.payload.session};if(!O.payload.session)Co=null;else if(Co?.sessionId!==O.payload.session.id)Co=sp(O.payload.session);j(n,O.payload.session);return}if(O.type==="session-lifecycle"){Co=O.payload,j(k,O.payload);return}if(O.type==="connection"){if(g)g={...g,connection:O.payload.connection};j(f,O.payload.connection);return}if(O.type==="settings"){if(g)g={...g,settings:O.payload.settings};j(h,O.payload.settings);return}if(O.type==="item"){if(g)g={...g,item:O.payload.item};j(i,O.payload.item);let P=a.ports[0];P?.postMessage(null),P?.close();return}if(O.type==="status-control-event"){j(C,O.payload);return}if(O.type==="popover-closed"){j(M,O.payload);return}if(O.type==="action"){let P=(v)=>{if(!t)bo({channel:X,v:I,type:"action-result",id:O.id,payload:v})},oo=D;if(!oo){P({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>oo(O.payload)).then(()=>P({ok:!0}),(v)=>{let ko=(v instanceof Error?v.message:String(v)).trim();P({ok:!1,error:(ko||"Action failed.").slice(0,fc)})});return}if(O.type==="file-open"){let P=O.payload;if(Ro&&mx(Ro,P))return;Ro=P,j(J,O.payload);return}if(O.type==="file-saved"){j(m,O.payload.version);return}if(O.type==="file-snapshot"){let P=(ko)=>{if(!t)bo({channel:X,v:I,type:"file-snapshot-result",id:O.id,payload:ko})},oo=(ko)=>P({error:(ko.trim()||"Could not read the edited file.").slice(0,fc)}),v=xo;if(!v){oo("This extension does not edit files.");return}Promise.resolve().then(()=>v(O.payload.purpose)).then((ko)=>{if(Mr(ko)>p_){oo(`The file is over ${p_} ${"bytes"in ko?"bytes":"characters"}.`);return}if(ko.version.length>b_){oo(`The snapshot version is over ${b_} characters.`);return}P({snapshot:"bytes"in ko?{bytes:ko.bytes,version:ko.version}:{content:ko.content,version:ko.version}})},(ko)=>oo(ko instanceof Error?ko.message:String(ko)));return}if(O.type==="resolve"){let P=(v)=>{bo({channel:X,v:I,type:"resolve-result",id:O.id,payload:v})},oo=l;if(!oo){P({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>oo(O.payload)).then((v)=>P({item:v?nb(v):null}),(v)=>{let ko=(v instanceof Error?v.message:String(v)).trim();P({error:(ko||"Command failed.").slice(0,fc)})});return}let N=s.get(O.id);if(!N)return;if(clearTimeout(N.timer),s.delete(O.id),O.ok){N.resolve(O.payload);return}N.reject(new U(O.code,O.error))},no=(a,O=c)=>{if(t||p.parent===p)return Promise.reject(new U("HOST_UNAVAILABLE","No host frame. This page is not in an iframe."));return new Promise((N,P)=>{let oo=setTimeout(()=>{s.delete(a.id),P(new U("HOST_TIMEOUT","Host did not answer in time."))},O);s.set(a.id,{resolve:N,reject:P,timer:oo}),bo(a)})},fo=(a)=>no(a).then(()=>{return}),e={channel:X,v:I},sc=(a)=>{if(!t&&p.parent!==p)bo(a)},Ar=An({envelope:e,canPost:()=>!t&&p.parent!==p,hasReady:()=>g!==null,isSupported:()=>g?.features?.pageDirtyGuard===!0,post:sc}),Nx=()=>sc({...e,type:"file-save"}),Ur=Dx({isEnabled:()=>g?.features?.microphone===!0,envelope:e,nextId:()=>W(w),send:no,postClose:()=>{if(!t&&p.parent!==p)bo({...e,type:"microphone-close",id:W(w)})}}),Mx=(a)=>{if(!Va(a)||!Ka(a))return;a.preventDefault(),Nx()},Px=kn(()=>g,(a)=>{Wx(a,"escape").catch(()=>{return})}),qc=()=>{let a=g?.surface==="popover"?g.popover:void 0;if(!a)return;let O=Op||ip;if(Ep===O)return;Ep=O,zx(a.id,O).catch(()=>{return})},Bc=()=>{if(g?.surface!=="popover"||Op)return;Op=!0,qc()},Xx=(a)=>{if(g?.surface!=="popover"||a.relatedTarget!==null||!Op)return;Op=!1,qc()},Ix=()=>{if(g?.surface!=="popover"||ip)return;ip=!0,qc()},ux=()=>{if(g?.surface!=="popover"||!ip)return;ip=!1,qc()},gr=async(a,O)=>{if(a.kind!=="projects")po(a.projectId);let N=W(w);So.set(N,O);try{await fo({...e,type:"workspace-subscribe",id:W(w),payload:{subscriptionId:N,query:a}})}catch(P){if(So.delete(N),!t)bo({...e,type:"workspace-unsubscribe",id:W(w),payload:{subscriptionId:N}});throw P}return()=>{if(!So.delete(N)||t)return;bo({...e,type:"workspace-unsubscribe",id:W(w),payload:{subscriptionId:N}})}},Q1=async(a,O)=>{if(a.kind==="session")po(a.sessionId);if(a.kind==="project")po(a.projectId);let N=W(w);V.set(N,O);try{await fo({...e,type:"shells-subscribe",id:W(w),payload:{subscriptionId:N,scope:a}})}catch(P){if(V.delete(N),!t)bo({...e,type:"shells-unsubscribe",id:W(w),payload:{subscriptionId:N}});throw P}return()=>{if(!V.delete(N)||t)return;bo({...e,type:"shells-unsubscribe",id:W(w),payload:{subscriptionId:N}})}},vc=async(a)=>{if("key"in a&&(a.key.length===0||a.key.length>Gr))throw new U("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(a.op==="set"&&!Wb(a.value))throw new U("HOST_REJECTED","Storage values must be JSON.");if(a.op==="set"&&new TextEncoder().encode(JSON.stringify(a.value)).length>$r)throw new U("HOST_REJECTED","Storage value exceeds 64 KiB.");if(a.scope==="device"&&g?.features?.deviceStorage!==!0)throw new U("UNSUPPORTED","This host does not support device storage.");let O=await no({...e,type:"storage",id:W(w),payload:a});if(!O||!("storage"in O)||O.op!==a.op)throw new U("HOST_REJECTED","Host did not return storage data.");return O},Wx=(a,O)=>g?.features?.popovers!==!0&&!(g?.surface==="popover"&&g.popover?.id===a)&&Vr(g)!==a?Promise.reject(new U("UNSUPPORTED","This host does not support popovers.")):fo({...e,type:"popover-close",id:W(w),payload:O?{id:a,reason:O}:{id:a}}),zx=(a,O)=>g?.features?.popovers!==!0&&!(g?.surface==="popover"&&g.popover?.id===a)?Promise.reject(new U("UNSUPPORTED","This host does not support popovers.")):fo({...e,type:"popover-anchor",id:W(w),payload:{id:a,active:O}}),wr=jn({send:no,post:bo,emit:j,nextId:()=>W(w),isDisposed:()=>t}),Rr=rn({send:no,emit:j,nextId:()=>W(w),refuse:(a,O)=>Promise.reject(new U(a,O)),hostSupportsOptions:()=>g?.features?.opencodePluginOptions===!0});return p.addEventListener("message",Yo),bo({...e,type:"hello"}),p.addEventListener("keydown",Px,!0),p.addEventListener("pointerover",Bc),p.addEventListener("pointermove",Bc),p.addEventListener("pointerout",Xx),p.addEventListener("focus",Ix),p.addEventListener("blur",ux),{onAction:(a)=>{return D=a,()=>{if(D===a)D=null}},...Yn(no,()=>W(w),po,(a)=>Promise.reject(new U("HOST_REJECTED",a))),onProjects:(a)=>gr({kind:"projects"},(O)=>{if(O.kind==="projects")a(O)}),onWorktrees:(a,O)=>gr({kind:"worktrees",projectId:a},(N)=>{if(N.kind==="worktrees")O(N)}),onSessions:(a,O)=>gr({kind:"sessions",projectId:a},(N)=>{if(N.kind==="sessions")O(N)}),onRunningShells:(a,O)=>Q1(a,O),...wr.calls,readShellOutput:async(a,O)=>{po(a,lc);let N=O?.cursor;if(N!==void 0&&(!Number.isInteger(N)||N<0))throw new U("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let P=O?.tailBytes;if(P!==void 0&&(!Number.isInteger(P)||P<1||P>ec))throw new U("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${ec}.`);let v=await no({...e,type:"shell-output",id:W(w),payload:{shellId:a,cursor:N,tailBytes:P}});if(!v||typeof v.output!=="string"||!Number.isFinite(v.cursor))throw new U("HOST_REJECTED","Host did not return shell output.");return v},stopShell:async(a)=>{if(po(a,lc),(await no({...e,type:"shell-stop",id:W(w),payload:{shellId:a}}))?.stopped!==!0)throw new U("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async(a,O)=>{po(a),await fo({...e,type:"open-session",id:W(w),payload:{sessionId:a,messageId:O?.messageId}})},storage:{get:async(a,O)=>{let N=U_(O),P={op:"get",key:a};if(N)P.scope=N;let oo=await vc(P);return oo.op==="get"&&oo.found?oo.value:void 0},set:async(a,O,N)=>{let P=U_(N),oo={op:"set",key:a,value:O};if(P)oo.scope=P;await vc(oo)},delete:async(a,O)=>{let N=U_(O),P={op:"delete",key:a};if(N)P.scope=N;await vc(P)},keys:async(a)=>{let O=U_(a),N={op:"keys"};if(O)N.scope=O;let P=await vc(N);if(P.op!=="keys")throw new U("HOST_REJECTED","Expected storage keys.");return P.keys}},...xn(r,()=>g),onDirectory:(a)=>{if(x.add(a),g)a(g.directory);return()=>{x.delete(a)}},onSession:(a)=>{if(n.add(a),g)a(g.session);return()=>{n.delete(a)}},onSessionLifecycle:(a)=>{if(k.add(a),Co)a(Co);return()=>{k.delete(a)}},onConnection:(a)=>{if(f.add(a),g)a(g.connection);return()=>{f.delete(a)}},onSettings:(a)=>{if(h.add(a),g)a(g.settings);return()=>{h.delete(a)}},onItem:(a)=>{if(i.add(a),g)a(g.item);return()=>{i.delete(a)}},onBlock:(a)=>{if(A.add(a),g?.block)a(g.block);return()=>{A.delete(a)}},onServiceEvent:(a)=>{return E.add(a),()=>{E.delete(a)}},onStatusControl:(a)=>{return C.add(a),()=>{C.delete(a)}},onPopoverClosed:(a)=>{return M.add(a),()=>{M.delete(a)}},setStatusControls:(a)=>{if(g?.features?.statusControls!==!0)return Promise.reject(new U("UNSUPPORTED","This host does not support status controls."));if(!tx(a))return Promise.reject(new U("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options."));return fo({...e,type:"status-controls",id:W(w),payload:{controls:a}})},openPopover:(a)=>{if(g?.features?.popovers!==!0)return Promise.reject(new U("UNSUPPORTED","This host does not support popovers."));if(!Hr(a))return Promise.reject(new U("HOST_REJECTED","Popover requests need bounded geometry and JSON data."));return fo({...e,type:"popover-open",id:W(w),payload:a})},closePopover:Wx,setPopoverAnchorActive:zx,onResolve:(a)=>{return l=a,()=>{if(l===a)l=null}},toast:(a)=>{let O=a.message.trim();if(!O||O.length>r_)return Promise.reject(new U("HOST_REJECTED",`Toast message must contain 1 to ${r_} characters.`));if(a.copy&&a.copy!==!0&&(!a.copy.text.length||a.copy.text.length>x_))return Promise.reject(new U("HOST_REJECTED",`Toast copy text must contain 1 to ${x_} characters.`));return fo({channel:X,v:I,type:"toast",id:W(w),payload:{...a,message:O}})},openUrl:(a)=>fo({channel:X,v:I,type:"open-url",id:W(w),payload:{url:a}}),...On(fo,()=>W(w),(a)=>Promise.reject(new U("HOST_REJECTED",a))),answerBlock:(a)=>fo({channel:X,v:I,type:"block-answer",id:W(w),payload:{text:a.trim().slice(0,yr)}}),writeClipboard:(a)=>fo({channel:X,v:I,type:"clipboard-write",id:W(w),payload:{text:a}}),compose:(a)=>fo({channel:X,v:I,type:"compose",id:W(w),payload:a}),attach:(a)=>fo({channel:X,v:I,type:"attach",id:W(w),payload:nb(a)}),startSession:async(a)=>{if(a.projectId!==void 0)po(a.projectId);let O=a.worktree;if(O&&O!==!0)if(O.kind==="existing")po(O.directory);else{if(O.name!==void 0)po(O.name,200);if(O.baseBranch!==void 0)po(O.baseBranch,200)}let N=await no({channel:X,v:I,type:"start-session",id:W(w),payload:dr(a)},o.requestTimeoutMs??180000);if(!Jr(N))throw new U("HOST_REJECTED","Host did not return a session.");return N},prompt:(a)=>no({channel:X,v:I,type:"prompt",id:W(w),payload:mr(a)}).then((O)=>{if(!Yr(O))throw new U("HOST_REJECTED","Host did not return a prompt result.");return O}),...Vn(fo,()=>W(w),(a,O)=>Promise.reject(new U(a,O)),()=>g?.features?.sessionLinks===!0),...lx(no,()=>W(w),(a,O)=>Promise.reject(new U(a,O)),()=>g?.features?.modelPicker===!0),...on(no,()=>W(w),(a,O)=>Promise.reject(new U(a,O)),()=>g?.features?.notify===!0),...Qx(fo,()=>W(w),(a,O)=>Promise.reject(new U(a,O)),()=>g?.features?.statusSummary===!0?g.statusScope:void 0),...Rr.calls,close:()=>fo({channel:X,v:I,type:"close",id:W(w)}),oauthStart:()=>fo({channel:X,v:I,type:"oauth-start",id:W(w)}),oauthDisconnect:()=>fo({channel:X,v:I,type:"oauth-disconnect",id:W(w)}),request:(a)=>(kc(a.path)?no({channel:X,v:I,type:"request",id:W(w),payload:a}):vn()).then((O)=>{if(!i_(O))throw new U("HOST_REJECTED","Host request result was empty.");return O}),serviceRequest:yn(no,()=>W(w),(a,O)=>Promise.reject(new U(a,O)),vn,()=>g?.features?.serviceBytes===!0),serviceStatus:()=>no({channel:X,v:I,type:"service-status",id:W(w)}).then((a)=>{if(!Br(a))throw new U("HOST_REJECTED","Host did not return service status.");return a}),tracker:n0({envelope:e,nextId:()=>W(w),send:(a)=>no(a,_)}),readFile:(a)=>(zb(a)?no({channel:X,v:I,type:"file-read",id:W(w),payload:{path:a}}):A_()).then((O)=>{if(!vr(O))throw new U("HOST_REJECTED","Host did not return file content.");return O}),writeFile:(a,O)=>{if(!zb(a))return A_();if(O.length>a_)return Promise.reject(new U("FILE_TOO_LARGE",`Content is over ${a_} characters.`));return no({channel:X,v:I,type:"file-write",id:W(w),payload:{path:a,content:O}}).then((N)=>{if(!lr(N))throw new U("HOST_REJECTED","Host did not confirm the write.");return N})},listDir:(a)=>(zb(a)?no({channel:X,v:I,type:"file-list",id:W(w),payload:{path:a}}):A_()).then((O)=>{if(!er(O))throw new U("HOST_REJECTED","Host did not return directory entries.");return O}),stat:(a)=>(zb(a)?no({channel:X,v:I,type:"file-stat",id:W(w),payload:{path:a}}):A_()).then((O)=>{if(!o0(O))throw new U("HOST_REJECTED","Host did not return file status.");return O}),generate:(a)=>{let O=a.prompt.trim(),N=a.system?.trim();if(O.length===0||O.length>k_)return Promise.reject(new U("HOST_REJECTED",`Prompt must be 1 to ${k_} characters.`));if(N!==void 0&&(N.length===0||N.length>T_))return Promise.reject(new U("HOST_REJECTED",`System prompt must be 1 to ${T_} characters.`));let P=a.maxOutputTokens===void 0?void 0:Math.min(tr,Math.max(1,Math.floor(a.maxOutputTokens)));if(P!==void 0&&!Number.isFinite(P))return Promise.reject(new U("HOST_REJECTED","maxOutputTokens must be a number."));let oo={prompt:O};if(N!==void 0)oo.system=N;if(P!==void 0)oo.maxOutputTokens=P;return no({channel:X,v:I,type:"generate",id:W(w),payload:oo},o.requestTimeoutMs??Zr).then((v)=>{if(!p0(v))throw new U("HOST_REJECTED","Host did not return generated text.");return v})},onLateGenerateResult:(a)=>{z.add(a);for(let O of Q.splice(0))j([a],O);return Lp(),()=>{z.delete(a)}},openMicrophone:Ur.open,setBadge:(a)=>fo({channel:X,v:I,type:"badge",id:W(w),payload:{count:sr(a)}}),setHeight:(a)=>fo({channel:X,v:I,type:"resize",id:W(w),payload:{height:qr(a)}}),onFileOpen:(a)=>{if(J.add(a),!ao)ao=!0,p.addEventListener("keydown",Mx,!0);if(Ro)a(Ro);return()=>{J.delete(a)}},onFileSnapshot:(a)=>{return xo=a,()=>{if(xo===a)xo=null}},onFileSaved:(a)=>{return m.add(a),()=>{m.delete(a)}},reportFileChange:(a)=>sc({...e,type:"file-change",payload:{dirty:a.dirty,edited:a.edited}}),requestFileSave:Nx,reportFileUnsupported:()=>sc({...e,type:"file-unsupported"}),reportPageDirty:Ar.report,dispose:()=>{Ar.dispose();for(let a of So.keys())bo({...e,type:"workspace-unsubscribe",id:W(w),payload:{subscriptionId:a}});So.clear();for(let a of V.keys())bo({...e,type:"shells-unsubscribe",id:W(w),payload:{subscriptionId:a}});if(V.clear(),wr.dispose(),Rr.dispose(),Ur.release(),t=!0,l=null,D=null,xo=null,J.clear(),m.clear(),ao)p.removeEventListener("keydown",Mx,!0);p.removeEventListener("message",Yo),p.removeEventListener("keydown",Px,!0),p.removeEventListener("pointerover",Bc),p.removeEventListener("pointermove",Bc),p.removeEventListener("pointerout",Xx),p.removeEventListener("focus",Ix),p.removeEventListener("blur",ux);for(let a of s.values())clearTimeout(a.timer),a.reject(new U("HOST_UNAVAILABLE","Host client was disposed."));s.clear(),r.clear(),x.clear(),n.clear(),k.clear(),f.clear(),h.clear(),i.clear(),A.clear(),E.clear(),C.clear(),M.clear(),z.clear(),Q.length=0}}};var ln=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var sO=new Set(ln);var en=["none","agent","user"];var lO=new Set(en);var Da=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],ya=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],of=(o,p)=>{p.style.colorScheme=o.mode;for(let[b,c]of Da)p.style.setProperty(b,o.tokens[c]);for(let[b,c,_]of ya){let r=o.tokens[_]??"";p.style.setProperty(b,r),p.style.setProperty(c,r)}p.style.setProperty("font-family",o.tokens.font),p.style.setProperty("font-size",o.tokens.fontSize??"0.875rem"),p.style.setProperty("line-height","1.45"),p.style.setProperty("color",o.tokens.foreground)},a0=(o,p)=>{if(of(o.theme,p),p.dataset)p.dataset.ocSurface=o.surface,p.dataset.ocTheme=o.theme.mode};var Ja={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg",primary:"primary","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},To=(o,p)=>`var(--${o}, var(--oc-${Ja[o]}, ${p}))`,ab=To("surface-background","transparent"),hc=To("surface-elevated","transparent"),i0=To("surface-elevated-foreground","inherit"),y=To("surface-foreground","inherit"),q=To("surface-muted-foreground","gray"),g_=To("interactive-border","currentColor"),pf=To("interactive-hover","transparent"),k0=To("interactive-selection","transparent"),T0=To("interactive-selection-foreground","inherit"),R_=To("primary","currentColor"),bf=To("primary-text","inherit"),Oc=To("error-text","inherit"),Ya=To("font-sans","inherit"),h0=To("font-mono","monospace"),Sc=To("radius","9px"),Vp=`calc(${Sc} - 2px)`,cf=`calc(${Sc} - 4px)`,_f=(o)=>`calc(${Sc} * ${o} / 9)`,Ec=(o,p,b="transparent")=>`color-mix(in srgb, ${o} ${p}, ${b})`,d=(o,p,b)=>Ec(o,`${p}%`,b),ic="var(--oc-sdk-ink)",Vb=To("status-error","red"),O0=(o,p="0.5px")=>`box-shadow: inset 0 0 0 ${p} ${o};`,rf=`outline: 1.5px solid ${d(y,60)}; outline-offset: -1.5px;`,Hb="border-color: transparent; box-shadow: none;",xf=(o)=>`color(from ${Vb} xyz-d65 calc(clamp(0, (${o}) * 99999, 1) * 0.9505) clamp(0, (${o}) * 99999, 1) calc(clamp(0, (${o}) * 99999, 1) * 1.089))`,Fa=`
:where(:root) { accent-color: ${y}; caret-color: ${R_}; }
:root {
  --oc-sdk-ink: ${ab};
  --oc-sdk-danger-ink: ${ab};
  --oc-sdk-danger-away: ${Vb};
  --oc-sdk-edge: ${d(y,8)};
  --oc-sdk-field-bg: ${hc};
  --oc-sdk-raised-bg: ${ab};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.07);
  --oc-sdk-trigger: 6%;
  --oc-sdk-trigger-hover: 9%;
  --oc-sdk-trigger-open: 11%;
  --oc-sdk-float-surface: ${ab};
  --oc-sdk-float-fg: ${y};
  --oc-sdk-float-muted: ${d(y,25,q)};
  --oc-sdk-float-opacity: 86%;
  --oc-sdk-float-filter: blur(22px) brightness(1.15) saturate(1.2);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.09);
  --oc-sdk-float: 0 2px 6px -2px rgb(0 0 0 / 0.07), 0 16px 36px -10px rgb(0 0 0 / 0.16);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${d(y,8)};
  --oc-sdk-field-bg: ${d(ab,50,hc)};
  --oc-sdk-raised-bg: ${hc};
  --oc-sdk-raised-lift: 0 1px 2px 0 rgb(0 0 0 / 0.2);
  --oc-sdk-trigger: 7%;
  --oc-sdk-trigger-hover: 10%;
  --oc-sdk-trigger-open: 12%;
  --oc-sdk-float-surface: ${hc};
  --oc-sdk-float-fg: ${i0};
  --oc-sdk-float-muted: ${d(i0,25,q)};
  --oc-sdk-float-opacity: 78%;
  --oc-sdk-float-filter: blur(26px) brightness(0.56) saturate(1.65);
  --oc-sdk-float-edge: rgb(255 255 255 / 0.07);
  --oc-sdk-float: 0 2px 6px 0 rgb(0 0 0 / 0.18), 0 18px 44px -10px rgb(0 0 0 / 0.5);
}
@supports (color: rgb(from red r g b / 1)) {
  :root { --oc-sdk-ink: rgb(from ${ab} r g b / 1); --oc-sdk-float-surface: rgb(from ${ab} r g b / 1); }
  :root[data-oc-theme="dark"] { --oc-sdk-float-surface: rgb(from ${hc} r g b / 1); }
}
@supports (color: color(from red xyz-d65 calc(x * 1) y z)) {
  :root { --oc-sdk-danger-ink: ${xf("0.179 - y")}; --oc-sdk-danger-away: ${xf("y - 0.179")}; }
}`,w_=(o)=>{let p=To(`status-${o}`,"currentColor");return`
.oc-sdk[data-tone="${o}"], .oc-sdk [data-tone="${o}"] { --oc-sdk-tone: ${p}; --oc-sdk-tone-text: ${To(`${o}-text`,"inherit")}; }`},S=(o)=>`calc(${o}rem / 14)`,ta=`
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
`,nf=`${Fa}
.oc-sdk { color: ${y}; font-family: ${Ya}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { background-image: none; ${rf} }
.oc-sdk-mono { font-family: ${h0}; }
.oc-sdk-muted { color: ${q}; }
${w_("success")}${w_("warning")}${w_("error")}${w_("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${R_}; --oc-sdk-tone-text: ${bf}; }

.oc-sdk-btn { border-radius: ${Vp}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${cf}; }
.oc-sdk-btn[data-variant="default"] { color: ${ic}; background: ${y}; ${Hb} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${d(y,90,ic)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${d(y,83,ic)}; }
.oc-sdk-btn[data-variant="secondary"], .oc-sdk-btn[data-variant="outline"] { background: ${d(y,7)}; color: ${y}; ${Hb} }
.oc-sdk-btn[data-variant="outline"] { border-top-color: ${d(y,4)}; }
.oc-sdk-btn[data-variant="secondary"]:hover, .oc-sdk-btn[data-variant="outline"]:hover { background: ${d(y,11)}; }
.oc-sdk-btn[data-variant="secondary"]:active, .oc-sdk-btn[data-variant="outline"]:active, .oc-sdk-btn[data-variant="secondary"][aria-expanded="true"], .oc-sdk-btn[data-variant="outline"][aria-expanded="true"] { background: ${d(y,15)}; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; color: ${q}; }
.oc-sdk-btn[data-variant="ghost"]:hover, .oc-sdk-btn[data-variant="ghost"]:active, .oc-sdk-btn[data-variant="ghost"]:focus-visible, .oc-sdk-btn[data-variant="ghost"][aria-expanded="true"] { background: transparent; color: ${y}; }
.oc-sdk-btn[data-variant="destructive"] { background: transparent; color: ${Oc}; ${Hb} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: transparent; color: ${d(Oc,78,y)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: transparent; color: ${d(Oc,65,y)}; }
.oc-sdk-btn[data-variant="destructive-confirm"] { color: var(--oc-sdk-danger-ink); background: ${Vb}; ${Hb} }
.oc-sdk-btn[data-variant="destructive-confirm"]:hover { background: ${d(Vb,90,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="destructive-confirm"]:active { background: ${d(Vb,80,"var(--oc-sdk-danger-away)")}; }
.oc-sdk-btn[data-variant="default"]:focus-visible, .oc-sdk-btn[data-variant="destructive-confirm"]:focus-visible { outline-offset: 1.5px; }

.oc-sdk-field-note { color: ${q}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${Oc}; }
.oc-sdk-input { border-radius: ${Vp}; background: var(--oc-sdk-field-bg); color: ${i0}; caret-color: ${R_}; ${O0(d(y,16))} }
.oc-sdk-input::placeholder { color: ${q}; }
.oc-sdk-input:hover:not(:focus) { background-image: none; }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${O0(d(y,45),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${O0(Vb,"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${h0}; }

.oc-sdk-search-icon, .oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${q}; }
.oc-sdk-search-clear { border-radius: ${cf}; color: ${q}; transition: color 150ms ease-out; }
.oc-sdk-search-clear:hover { background: transparent; color: ${y}; }

.oc-sdk-trigger { border-radius: ${Vp}; background: ${Ec(y,"var(--oc-sdk-trigger)")}; color: ${y}; ${Hb} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background: ${Ec(y,"var(--oc-sdk-trigger-hover)")}; }
.oc-sdk-trigger[aria-expanded="true"] { background: ${Ec(y,"var(--oc-sdk-trigger-open)")}; }
.oc-sdk-trigger-value[data-empty="true"] { color: ${q}; }
.oc-sdk-trigger-chevron { color: ${q}; }
.oc-sdk-popup { --surface-foreground: var(--oc-sdk-float-fg); --surface-muted-foreground: var(--oc-sdk-float-muted); border-color: var(--oc-sdk-float-edge); border-radius: ${_f(12)}; background: ${Ec("var(--oc-sdk-float-surface)","var(--oc-sdk-float-opacity)")}; -webkit-backdrop-filter: var(--oc-sdk-float-filter); backdrop-filter: var(--oc-sdk-float-filter); color: var(--oc-sdk-float-fg); box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: ${Vp}; }
.oc-sdk-option[data-active="true"], .oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${pf}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${k0}; color: ${T0}; }
.oc-sdk-option-check { color: ${y}; }
.oc-sdk-option[data-destructive="true"] { color: ${Oc}; }
.oc-sdk-option-hint { color: ${q}; }
.oc-sdk-popup-empty { color: ${q}; }

.oc-sdk-check-box { border-color: ${d(y,40,g_)}; border-radius: ${_f(4)}; color: ${ic}; transition: background 150ms ease-out, border-color 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-box { border-color: ${d(y,65,g_)}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { background: ${y}; border-color: transparent; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${d(y,16)}; transition: background 150ms ease-out; }
.oc-sdk-check:hover .oc-sdk-check-thumb { background: ${d(y,22)}; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${q}; transition: transform 160ms ease-out, background 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${y}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { background: ${ic}; transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
button.oc-sdk-check:focus-visible { box-shadow: none; outline: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { background-image: none; outline: 1.5px solid ${d(y,60)}; outline-offset: 1.5px; }
.oc-sdk-check-desc { color: ${q}; }

.oc-sdk-tabs { border-radius: ${Sc}; }
.oc-sdk-tabs[data-track="true"] { background: ${d(y,4)}; box-shadow: none; }
.oc-sdk-tab { border-radius: ${Vp}; color: ${q}; transition: color 150ms ease-out; }
.oc-sdk-tab:hover { color: ${y}; }
.oc-sdk-tab[aria-selected="true"] { color: ${T0}; background: ${k0}; border-color: transparent; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${y}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); }
.oc-sdk-tabs-indicator { border-radius: ${Vp}; background: var(--oc-sdk-raised-bg); border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift); transition: transform 160ms ease-out, width 160ms ease-out; }
.oc-sdk-tabs[data-track="true"] > .oc-sdk-tabs-indicator:not([hidden]) ~ .oc-sdk-tab[aria-selected="true"] { background: transparent; ${Hb} }
.oc-sdk-tab-count { color: ${q}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${d(y,6)}; color: ${q}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${d("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: ${Vp}; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${pf}; }
.oc-sdk-row[aria-selected="true"] { background: ${k0}; color: ${T0}; }
.oc-sdk-list { border-radius: ${Vp}; }
.oc-sdk-list:focus-visible:not(:has(> [data-active="true"])), .oc-sdk-list:focus-visible > .oc-sdk-row[data-active="true"] { ${rf} }
.oc-sdk-row-lead { font-family: ${h0}; color: ${q}; }
.oc-sdk-row-sub { color: ${q}; }
.oc-sdk-row-meta { color: ${q}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${q}; }

.oc-sdk-empty-body { color: ${q}; }

.oc-sdk-spinner { color: ${q}; }
.oc-sdk-spinner-ring { border-color: ${d("currentColor",24)}; border-top-color: currentColor; border-radius: 9999px; }

.oc-sdk-banner { border-color: transparent; border-radius: ${Sc}; background: ${d("var(--oc-sdk-tone)",8)}; }
.oc-sdk-banner-icon { color: var(--oc-sdk-tone); }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-icon ~ .oc-sdk-banner-text > .oc-sdk-banner-title { color: ${y}; }
.oc-sdk-banner-body { color: ${q}; }

.oc-sdk-separator { color: ${q}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${d(g_,40)}; }

.oc-sdk-progress-label { color: ${q}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${d(y,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${R_}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${To("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${To("success-text","inherit")}; }

.oc-sdk-text a { color: ${bf}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: ${Vp}; border: 1px solid ${d(g_,60)}; }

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
${Cr}
${ta}
${nf}`;var ff=`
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
`;var af=`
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
${ff}
`;var ma=1500,sa=800,kf=20000,qa=["可以，继续","先别做","收到"],bb=200,Xb=88,Ba=280,tf=160,Jo=32,va=760,rx=0.4,Zf=1.8,Tf=0.1,Qf="bp-view",hf=4,wo="orchestrator",la=24,dp="C:\\Users\\hspcadmin",Of={running:"运行中",waiting:"待批准",idle:"空闲",error:"失败",unknown:"未知"},t0="节点正在等待批准或表单答复；再次运行会再发一次任务",jf='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M5 3.5 12 8 5 12.5Z" fill="currentColor"/></svg>',df='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="4" y="4" width="8" height="8" fill="currentColor"/></svg>';var Ef='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>',ea='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 8h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>',ok='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 4.5h10M6.5 4.5V2.8h3v1.7M4.5 4.5l.6 8.7h5.8l.6-8.7M7 7v4M9 7v4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square"/></svg>',pk='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2.5 5.5h10M10 3l2.5 2.5L10 8M13.5 10.5h-10M6 8l-2.5 2.5L6 13" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square" stroke-linejoin="miter"/></svg>',bk='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 14V2.5M4 3h8l-2 3 2 3H4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" stroke-linejoin="miter"/></svg>',ck='<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 14V2.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"/><path d="M4 3h8l-2 3 2 3H4Z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="miter"/></svg>',Sf=3,A0=54,Af=8,Uf=8,_k=0.035,rk=0.2,xk=650,nk=document.querySelector("#root"),jb=f0(),L_=!1,Do=null,G=null,H=null,Uo="",up=null,U0=null,g0=!1,Z0="",w0=!1,gf="",H_="",V_=null,R=new Set,K_=null,D_=null,wf=0,xx=15000,ap=null,Q0=0,_p=null,wp=null,nx=0,db=[],so=!1,Wp=0,zp=0,_o=1,j0=new Map,Sp=new Map,Go=null,Bo=null,Tb=!1,Rp=[],nr=null,y_="",J_=new Map,mf=0,mb=[],Rf="",R0=!1,sf=0,hb=[],Cf="",$_=new Map,cb=[],Y_="",C0=!1,mp=new Map,ho=null,yp=!1,G0=!1,Mp=null,Gf="",Z=null,Cp=!1,$0=!1,kp=null,$f="",fr=1500,qf=15000,Fp=null,N_=fr,tp=null,M_=fr,ar=!1,ep="",yc=null,Up=null,Ac=null,op=!1,lp=null,Sb=null,Cb=null,F_="",N0=!1,P_=null,Ho=null,go=null,Uc=null,Nf=0,M0,wc,X_,d0,Dp,m0,rp,t_,Z_,Ab,xp,I_,sb,s0,Q_,Rc,q0,Lc,Hc,j_,Ao,to,d_,Fo,qb,m_,s_,Gb,Cc,Gc,lo,Bp,Zp,q_,B_,Ob,Ub,Ap,zo,B0,Pp,Xp,Gp,$b,vo,pp,v_,ob,Po,Qp,Yp,qo,P0,$c,v0,Nc,u_,Mc,l_,e_,Zo,Vc,ib,eo,Jp,Mo,Ip,io,co,Wo,gb,l0,Jc,Np,Jb,Bb,or,Pc,wb,Eo,Eb,Xc,vb,X0,pr,Yb,Rb,Vo,Fb,lb,Ic,e0,eb,oc,uc,Qo,bp,No,cp,fp,br,Yc,tb,pc,np,Kp,Wc,jo,Lo,yo,vp,Fc,Zb;function T(o,p){let b=document.createElement("div");if(o)b.className=o;if(p!==void 0)b.textContent=p;return b}function u(o,p){let b=document.createElement("span");if(o)b.className=o;if(p!==void 0)b.textContent=p;return b}function $(o,p){let b=document.createElement("button");return b.type="button",b.className=p,b.textContent=o,b}function Oo(o,p){let b=document.createElement("label");b.className="bp-field";let c=document.createElement("span");return c.textContent=o,b.append(c,p),b}function fk(){jb.onDirectory((o)=>{Do=o}),jb.onReady((o)=>{a0(o,document.documentElement);let p=o.surface==="page";if(document.documentElement.classList.toggle("bp-surface-panel",!p),o.directory!==void 0)Do=o.directory;if(L_)return;if(L_=!0,ak(),ik(),jc(),xc(),Or(),$x(),!p)jb.setHeight(va).catch(()=>{return});ro(),window.setInterval(()=>{ro()},ma),window.setInterval(()=>{sk()},sa)})}async function K(o,p,b){let c=await jb.serviceRequest({method:o,path:p,body:b===void 0?void 0:JSON.stringify(b)}),_=null;if(c.body)try{_=JSON.parse(c.body)}catch{_=null}return{status:c.status,json:_}}function F(o){if(o&&typeof o==="object"){let p=o,b=typeof p.code==="string"?p.code:"",c=typeof p.message==="string"?p.message:"";if(b&&c)return`${b}（${c}）`;if(b)return b;if(c)return c}return String(o)}function Y(o,p){if(o&&typeof o.error==="string"&&o.error)return o.detail?`${o.error}：${o.detail}`:o.error;return`HTTP ${p}`}function ak(){let o=document.createElement("style");o.textContent=af,document.head.append(o),M0=T("bp-root");let p=T("bp-top"),b=T("bp-brand");b.append(u("bp-brand-mark"),u("bp-brand-title","Blueprint"));let c=T("bp-actions");rp=document.createElement("select"),rp.className="bp-input bp-project-select",rp.setAttribute("aria-label","按项目筛选画布"),rp.title="按项目筛选画布节点",m0=$("+ 新建独立节点","bp-btn bp-btn-primary"),Wc=$("项目 brief","bp-btn"),Wc.title="编辑项目的目标、成果和规则（写入 .blueprint/项目记忆.md，节点开场会自动带上）",Wc.setAttribute("aria-label","项目 brief"),t_=$("全部启动","bp-btn"),Z_=$("全部停止","bp-btn"),Ab=$("回收站 (0)","bp-btn"),Ab.title="打开回收站",Rb=$("方案 (0)","bp-btn"),Rb.title="打开待确认方案（提案节点提出的新建 / 修改 / 删除）",wb=$("收件箱 (0)","bp-btn"),wb.title="打开收件箱（待处理的权限/表单与节点收件）",uc=$("⚙ 设置","bp-btn"),uc.title="默认节点类型、默认模型与 prompt 模板",uc.setAttribute("aria-label","设置"),wc=u("bp-live"),wc.dataset.live="false",X_=u("bp-dot"),X_.dataset.status="idle",d0=u("bp-live-count","0"),wc.append(X_,u("bp-live-label","LIVE"),d0),c.append(rp,m0,Wc,t_,Z_,Rb,Ab,wb,uc,wc),p.append(b,c),Dp=T("bp-banner"),Dp.hidden=!0;let _=T("bp-body");xp=document.createElement("aside"),xp.className="bp-detail",xp.hidden=!0;let r=T("bp-detail-head"),x=T("bp-detail-titlerow");I_=u("bp-dot"),I_.dataset.status="idle",sb=document.createElement("h2"),sb.className="bp-detail-title",Cc=$("×","bp-icon-btn"),Cc.title="关闭详情",Cc.setAttribute("aria-label","关闭详情"),x.append(I_,sb,Cc),s0=T("bp-detail-status"),e0=T("bp-detail-meta"),eb=T("bp-detail-desc"),eb.hidden=!0,oc=T("bp-detail-lastnote"),oc.hidden=!0,Q_=T("bp-detail-project"),Rc=T("bp-detail-error"),Rc.hidden=!0,q0=T("bp-detail-error-text"),Lc=$("重试","bp-btn bp-btn-primary bp-sm"),Lc.title="清除失败状态并重新发送节点任务",Rc.append(q0,Lc),Hc=T("bp-detail-prompt");let n=T("bp-detail-model");j_=T("bp-detail-model-text","当前模型：默认模型");let k=T("bp-detail-model-row");Ao=document.createElement("select"),Ao.className="bp-input bp-model-select",Ao.setAttribute("aria-label","切换节点模型"),to=document.createElement("select"),to.className="bp-input bp-variant-select",to.setAttribute("aria-label","切换思考强度"),k.append(Ao,to),n.append(j_,k);let f=T("bp-detail-model bp-detail-agent");d_=T("bp-detail-model-text",`当前类型：${wo}`);let h=T("bp-detail-model-row");Fo=document.createElement("select"),Fo.className="bp-input bp-model-select",Fo.setAttribute("aria-label","切换节点类型（OpenCode agent）"),h.append(Fo),f.append(d_,h);let i=T("bp-detail-actions");qb=$("运行","bp-btn bp-btn-primary bp-sm"),m_=$("停止","bp-btn bp-sm"),s_=$("编辑","bp-btn bp-sm"),Gb=$("删除节点","bp-btn bp-btn-danger bp-sm"),i.append(qb,m_,s_,Gb),Gc=T("bp-detail-edit"),Gc.hidden=!0,lo=document.createElement("input"),lo.type="text",lo.className="bp-input",lo.maxLength=120,lo.autocomplete="off",lo.setAttribute("aria-label","节点名称"),Bp=document.createElement("textarea"),Bp.className="bp-textarea",Bp.rows=3,Bp.setAttribute("aria-label","任务描述"),Zp=T("bp-detail-edit-error"),Zp.hidden=!0;let A=T("bp-detail-actions");q_=$("保存","bp-btn bp-btn-primary bp-sm"),B_=$("取消","bp-btn bp-sm"),A.append(q_,B_),Gc.append(Oo("名称",lo),Oo("任务描述",Bp),Zp,A),Ob=T("bp-delete-confirm"),Ob.hidden=!0;let E=document.createElement("label");E.className="bp-check",Ub=document.createElement("input"),Ub.type="checkbox",E.append(Ub,u("","同时删除 OpenCode 会话")),Ob.append(E,T("bp-delete-confirm-hint","节点会进入回收站，可在回收站恢复。")),r.append(x,s0,e0,eb,oc,Q_,Rc,Hc,Gc,n,f,i,Ob),Ap=T("bp-pending"),Ap.hidden=!0,vo=T("bp-messages"),zo=T("bp-liveout"),zo.hidden=!0;let C=T("bp-liveout-head");B0=u("bp-liveout-title","实时输出"),C.append(B0),Pp=T("bp-liveout-tools"),Pp.hidden=!0,Gp=document.createElement("details"),Gp.className="bp-liveout-reason",Gp.hidden=!0;let M=document.createElement("summary");M.textContent="思考过程",$b=T("bp-liveout-reason-body"),Gp.append(M,$b),Xp=T("bp-liveout-text"),zo.append(C,Pp,Gp,Xp);let z=T("bp-composer");pp=document.createElement("textarea"),pp.className="bp-textarea",pp.rows=2,pp.placeholder="给这个节点发消息…（Ctrl+Enter 发送）",pp.setAttribute("aria-label","发送给节点的消息"),v_=$("发送","bp-btn bp-btn-primary"),z.append(pp,v_),xp.append(r,Ap,vo,zo,z),ob=T("bp-canvas-wrap"),Po=T("bp-canvas"),Qp=T("bp-canvas-inner"),Yp=document.createElementNS("http://www.w3.org/2000/svg","svg"),Yp.setAttribute("class","bp-edges"),Yp.style.display="none",qo=T("bp-nodes"),Qp.append(Yp,qo),Po.append(Qp),P0=T("bp-zoom"),$c=$("−","bp-zoom-btn"),$c.title="缩小",$c.setAttribute("aria-label","缩小画布"),v0=u("bp-zoom-label","100%"),Nc=$("+","bp-zoom-btn"),Nc.title="放大",Nc.setAttribute("aria-label","放大画布"),u_=$("适应","bp-zoom-btn bp-zoom-fit"),u_.title="缩放到能看全所有节点（已能看全时重置 100%）",P0.append($c,v0,Nc,u_),Mc=T("bp-empty"),Mc.hidden=!0;let Q=T("bp-empty-card"),l=$("新建独立节点","bp-btn bp-btn-primary");l_=T("bp-empty-title","画布还是空的"),e_=T("bp-empty-sub","新建一个节点，把一句话交给一个 agent，让它开始工作。"),Q.append(l_,e_,l),Mc.append(Q),ob.append(Po,P0,Mc),_.append(xp,ob),Zo=T("bp-modal-backdrop"),Zo.hidden=!0;let D=T("bp-modal");D.setAttribute("role","dialog"),D.setAttribute("aria-modal","true"),Vc=T("bp-modal-title","新建节点"),Vc.id="bp-modal-title",ib=T("bp-modal-parent-hint"),ib.hidden=!0,eo=document.createElement("input"),eo.type="text",eo.className="bp-input",eo.placeholder="例如：调研登录流程",eo.maxLength=120,eo.autocomplete="off",Jp=document.createElement("textarea"),Jp.className="bp-textarea",Jp.rows=4,Jp.placeholder="节点启动时会把这个任务描述发给 agent…",Mo=document.createElement("select"),Mo.className="bp-input",Mo.setAttribute("aria-label","项目目录"),Mo.title="节点所属的项目目录（OpenCode 会话将在此目录打开）",Kp=document.createElement("textarea"),Kp.className="bp-textarea bp-new-brief",Kp.rows=2,Kp.maxLength=kf,Kp.placeholder="可选：项目的目标、要交付的成果和规则。仅当所选目录还没有项目记忆时写入，已有内容不会被覆盖。",Kp.setAttribute("aria-label","项目目标 / 规则（brief，可选）"),Ip=document.createElement("select"),Ip.className="bp-input",np=document.createElement("select"),np.className="bp-input",np.setAttribute("aria-label","prompt 模板"),io=document.createElement("select"),io.className="bp-input",io.setAttribute("aria-label","节点类型（OpenCode agent）"),co=document.createElement("select"),co.className="bp-input",co.setAttribute("aria-label","模型"),Wo=document.createElement("select"),Wo.className="bp-input",Wo.setAttribute("aria-label","思考强度"),Wo.disabled=!0,gb=T("bp-modal-error"),gb.hidden=!0;let J=T("bp-modal-actions");l0=$("取消","bp-btn"),Jc=$("创建","bp-btn bp-btn-primary"),J.append(l0,Jc),D.append(Vc,ib,Oo("名称",eo),Oo("模板",np),Oo("任务描述",Jp),Oo("项目目录",Mo),Oo("项目目标 / 规则（brief，可选）",Kp),Oo("父节点",Ip),Oo("节点类型",io),Oo("模型",co),Oo("思考强度",Wo),gb,J),Zo.append(D),Np=T("bp-modal-backdrop"),Np.hidden=!0;let m=T("bp-modal bp-trash-modal");m.setAttribute("role","dialog"),m.setAttribute("aria-modal","true");let xo=T("bp-trash-head");xo.append(T("bp-modal-title","回收站")),Pc=$("×","bp-icon-btn"),Pc.title="关闭回收站",Pc.setAttribute("aria-label","关闭回收站"),xo.append(Pc),Jb=T("bp-trash-list");let Ro=T("bp-trash-foot"),ao=T("bp-trash-foot-row"),s=document.createElement("label");s.className="bp-check",Bb=document.createElement("input"),Bb.type="checkbox",s.append(Bb,u("","同时删除 OpenCode 会话")),or=$("清空回收站","bp-btn bp-btn-danger bp-sm"),ao.append(s,or),Ro.append(ao,T("bp-delete-confirm-hint","「彻底删除」和「清空回收站」会遵循这个勾选项；「恢复」不受影响。")),m.append(xo,Jb,Ro),Np.append(m),Eo=T("bp-modal-backdrop"),Eo.hidden=!0;let So=T("bp-modal bp-inbox-modal");So.setAttribute("role","dialog"),So.setAttribute("aria-modal","true");let V=T("bp-inbox-head");V.append(T("bp-modal-title","收件箱")),Xc=$("×","bp-icon-btn"),Xc.title="关闭收件箱",Xc.setAttribute("aria-label","关闭收件箱"),V.append(Xc),vb=T("bp-modal-error"),vb.hidden=!0,Eb=T("bp-inbox-list"),X0=T("bp-receipts-section"),pr=T("bp-inbox-section-title","节点收件（0）"),Yb=T("bp-receipts-list"),X0.append(pr,Yb),So.append(V,vb,Eb,X0),Eo.append(So),Vo=T("bp-modal-backdrop"),Vo.hidden=!0;let t=T("bp-modal bp-proposals-modal");t.setAttribute("role","dialog"),t.setAttribute("aria-modal","true");let w=T("bp-inbox-head");w.append(T("bp-modal-title","待确认方案")),Ic=$("×","bp-icon-btn"),Ic.title="关闭待确认方案",Ic.setAttribute("aria-label","关闭待确认方案"),w.append(Ic),lb=T("bp-modal-error"),lb.hidden=!0,Fb=T("bp-proposals-list"),t.append(w,lb,Fb),Vo.append(t),Qo=T("bp-modal-backdrop"),Qo.hidden=!0;let g=T("bp-modal bp-settings-modal");g.setAttribute("role","dialog"),g.setAttribute("aria-modal","true");let Co=T("bp-trash-head");Co.append(T("bp-modal-title","设置")),tb=$("×","bp-icon-btn"),tb.title="关闭设置",tb.setAttribute("aria-label","关闭设置"),Co.append(tb),bp=document.createElement("select"),bp.className="bp-input",bp.setAttribute("aria-label","默认节点类型（OpenCode agent）"),No=document.createElement("select"),No.className="bp-input bp-model-select",No.setAttribute("aria-label","默认模型"),cp=document.createElement("select"),cp.className="bp-input bp-variant-select",cp.setAttribute("aria-label","默认思考强度"),cp.disabled=!0;let Op=T("bp-detail-model-row");Op.append(No,cp);let ip=T("bp-settings-templates"),Ep=T("bp-trash-head");Ep.append(T("bp-modal-title bp-settings-subtitle","Prompt 模板")),br=$("+ 添加模板","bp-btn bp-sm"),Ep.append(br),fp=T("bp-settings-template-list"),ip.append(Ep,T("bp-delete-confirm-hint","新建节点时可选用模板，把内容填入「任务描述」后再修改。名称最多 80 字，最多 20 条。"),fp),pc=T("bp-modal-error"),pc.hidden=!0;let sp=T("bp-modal-actions");Yc=$("保存","bp-btn bp-btn-primary"),sp.append(Yc),g.append(Co,Oo("默认节点类型",bp),Oo("默认模型",Op),ip,pc,sp),Qo.append(g),jo=T("bp-modal-backdrop"),jo.hidden=!0;let bo=T("bp-modal bp-brief-modal");bo.setAttribute("role","dialog"),bo.setAttribute("aria-modal","true");let Lp=T("bp-trash-head");Lp.append(T("bp-modal-title","项目 brief（项目记忆）")),Zb=$("×","bp-icon-btn"),Zb.title="关闭项目 brief",Zb.setAttribute("aria-label","关闭项目 brief"),Lp.append(Zb),Lo=document.createElement("select"),Lo.className="bp-input",Lo.setAttribute("aria-label","选择项目"),yo=document.createElement("textarea"),yo.className="bp-textarea bp-brief-textarea",yo.rows=10,yo.maxLength=kf,yo.placeholder=`写这个项目的目标、要交付的成果、必须遵守的规则…
每个节点第一次启动的【开场】会自动带上这份内容。`,yo.setAttribute("aria-label","项目 brief 内容"),vp=T("bp-brief-status"),vp.hidden=!0;let j=T("bp-modal-actions");Fc=$("保存","bp-btn bp-btn-primary"),j.append(Fc),bo.append(Lp,Oo("项目",Lo),T("bp-delete-confirm-hint","每个节点第一次启动的【开场】会自动带上这份目标、成果和规则；内容保存在所选目录的 .blueprint/项目记忆.md。"),Oo("项目 brief 内容",yo),vp,j),jo.append(bo),M0.append(p,Dp,_,Zo,Np,Eo,Vo,Qo,jo),nk.replaceChildren(M0),kk(l),cc()}function kk(o){m0.addEventListener("click",()=>J0()),o.addEventListener("click",()=>J0()),rp.addEventListener("change",()=>{if(Uo=rp.value,Z0="",G)mo(G)}),t_.addEventListener("click",()=>void Lf("start-all")),Z_.addEventListener("click",()=>void Lf("stop-all")),Cc.addEventListener("click",()=>tc()),qb.addEventListener("click",()=>{if(H)gc(H,"run")}),Lc.addEventListener("click",()=>{if(H)gc(H,"run")}),m_.addEventListener("click",()=>{if(H)gc(H,"stop")}),s_.addEventListener("click",ek),q_.addEventListener("click",()=>void L0()),B_.addEventListener("click",z0),lo.addEventListener("keydown",(p)=>{if(p.key==="Enter")p.preventDefault(),L0();else if(p.key==="Escape")p.preventDefault(),z0()}),Bp.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),L0();else if(p.key==="Escape")p.preventDefault(),z0()}),Gb.addEventListener("click",lk),Ub.addEventListener("change",()=>vk()),Ab.addEventListener("click",pT),Pc.addEventListener("click",H0),or.addEventListener("click",()=>void rT()),Np.addEventListener("mousedown",(p)=>{if(p.target===Np)H0()}),wb.addEventListener("click",nT),Xc.addEventListener("click",V0),Eo.addEventListener("mousedown",(p)=>{if(p.target===Eo)V0()}),Rb.addEventListener("click",Vf),Ic.addEventListener("click",K0),Vo.addEventListener("mousedown",(p)=>{if(p.target===Vo)K0()}),v_.addEventListener("click",()=>void Hf()),pp.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),Hf()}),qo.addEventListener("click",(p)=>{if(Tb){Tb=!1,p.stopPropagation();return}let b=p.target;if(!b)return;if(b.closest("[data-proposal-id]")&&!b.closest("[data-node-id]")){Vf();return}let r=b.closest("[data-node-id]")?.dataset.nodeId;if(!r)return;let x=b.closest("[data-action]");if(x){let n=x.dataset.action,k=G?.nodes.find((f)=>f.id===r);if(n==="run")gc(r,"run");else if(n==="stop")gc(r,"stop");else if(n==="flag")Hk(r);else if(n==="delete")I1(r,!1);else if(n==="switch-agent")O1(r,x);else if(n==="versions")tk(r);else if(n==="add-child")J0({parentId:r,directory:k?.directory??null});return}bx(r)}),qo.addEventListener("keydown",(p)=>{if(p.key!=="Enter"&&p.key!==" ")return;let b=p.target;if(!b||b.closest("[data-action]"))return;let _=b.closest("[data-node-id]")?.dataset.nodeId;if(!_)return;p.preventDefault(),bx(_)}),Po.addEventListener("click",(p)=>{if(Tb){Tb=!1;return}if(p.target===Po||p.target===Qp||p.target===qo)tc()}),Ek(),$c.addEventListener("click",()=>{let p=Po.getBoundingClientRect();I0(_o-Tf,p.width/2,p.height/2)}),Nc.addEventListener("click",()=>{let p=Po.getBoundingClientRect();I0(_o+Tf,p.width/2,p.height/2)}),u_.addEventListener("click",()=>Ok()),Po.addEventListener("wheel",(p)=>{p.preventDefault();let b=Po.getBoundingClientRect();I0(_o*(p.deltaY>0?0.9:1.1),p.clientX-b.left,p.clientY-b.top)},{passive:!1}),Ao.addEventListener("change",()=>{x1(""),Xf()}),to.addEventListener("change",()=>void Xf()),Fo.addEventListener("change",()=>void Lk()),co.addEventListener("change",()=>{Nb={key:co.value,variant:""},r1("")}),Wo.addEventListener("change",()=>{Nb={key:co.value,variant:Wo.value}}),io.addEventListener("change",()=>{Zc=io.value}),np.addEventListener("change",LT),l0.addEventListener("click",z_),Jc.addEventListener("click",()=>void F0()),Zo.addEventListener("mousedown",(p)=>{if(p.target===Zo)z_()}),uc.addEventListener("click",()=>void $T()),tb.addEventListener("click",D0),Yc.addEventListener("click",()=>void MT()),br.addEventListener("click",CT),No.addEventListener("change",()=>y1()),Qo.addEventListener("mousedown",(p)=>{if(p.target===Qo)D0()}),Wc.addEventListener("click",()=>void IT()),Zb.addEventListener("click",y0),Fc.addEventListener("click",()=>void WT()),Lo.addEventListener("change",()=>void uT(Lo.value)),yo.addEventListener("input",()=>{yc=yo.value,$p(null)}),jo.addEventListener("mousedown",(p)=>{if(p.target===jo)y0()}),eo.addEventListener("keydown",(p)=>{if(p.key==="Enter")p.preventDefault(),F0()}),Jp.addEventListener("keydown",(p)=>{if(p.key==="Enter"&&(p.ctrlKey||p.metaKey))p.preventDefault(),F0()}),document.addEventListener("keydown",(p)=>{if(p.key==="Escape"&&!Zo.hidden)p.preventDefault(),z_();else if(p.key==="Escape"&&!Np.hidden)p.preventDefault(),H0();else if(p.key==="Escape"&&!Eo.hidden)p.preventDefault(),V0();else if(p.key==="Escape"&&!Vo.hidden)p.preventDefault(),K0();else if(p.key==="Escape"&&!Qo.hidden)p.preventDefault(),D0();else if(p.key==="Escape"&&!jo.hidden)p.preventDefault(),y0()})}function ox(){let o=K_??D_?.text??null,p=K_?"error":D_?.kind??"error";if(!o){Dp.hidden=!0,Dp.textContent="",delete Dp.dataset.kind;return}Dp.hidden=!1,Dp.textContent=o,Dp.dataset.kind=p}function Kc(o){if(K_===o)return;K_=o,ox()}function L(o,p="error",b=6000){D_={text:o,kind:p},ox(),window.clearTimeout(wf),wf=window.setTimeout(()=>{D_=null,ox()},b)}async function ro(){if(!L_||w0)return;w0=!0;try{let o;try{o=await K("GET","/state")}catch(p){Kc(`服务不可用：${F(p)}`);return}if(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.nodes))Kc(null),mo({nodes:o.json.nodes,liveCount:typeof o.json.liveCount==="number"?o.json.liveCount:0,...typeof o.json.trashCount==="number"?{trashCount:o.json.trashCount}:{},...typeof o.json.inboxCount==="number"?{inboxCount:o.json.inboxCount}:{},...typeof o.json.receiptCount==="number"?{receiptCount:o.json.receiptCount}:{}});else{let p=o.json??{};if(Kc(`读取状态失败：${Y(p,o.status)}`),Array.isArray(p.nodes))mo({nodes:p.nodes,liveCount:typeof p.liveCount==="number"?p.liveCount:0,...typeof(o.json??{}).trashCount==="number"?{trashCount:o.json.trashCount}:{},...typeof(o.json??{}).inboxCount==="number"?{inboxCount:o.json.inboxCount}:{},...typeof(o.json??{}).receiptCount==="number"?{receiptCount:o.json.receiptCount}:{}})}if(H){await Er(H);let p=G?.nodes.find((b)=>b.id===H);if(p&&(p.pendingCount??0)>0)await Qk(H);else Zk()}if(!Eo.hidden)W1();Sr(),Or(!0)}finally{w0=!1}}function mo(o){if(G=o,d0.textContent=String(o.liveCount),wc.dataset.live=o.liveCount>0?"true":"false",X_.dataset.status=o.liveCount>0?"running":"idle",typeof o.trashCount==="number")nx=o.trashCount,u1();if(typeof o.inboxCount==="number")mf=o.inboxCount;if(typeof o.receiptCount==="number")sf=o.receiptCount;xT(),Bf();let p=kr();if(Ho&&!p.some((c)=>c.id===Ho.nodeId))pb();if(go&&!p.some((c)=>c.id===go.nodeId))xr(!0);if(H&&!o.nodes.some((c)=>c.id===H))tc();else if(H&&!p.some((c)=>c.id===H))tc();let b=p.length>0;if(Mc.hidden=b,qo.hidden=!b,Yp.style.display=b?"":"none",Uo)l_.textContent="该项目暂无节点",e_.textContent="当前项目过滤后没有节点；切换到「全部项目」查看全部，或把新节点建到该项目。";else l_.textContent="画布还是空的",e_.textContent="新建一个节点，把一句话交给一个 agent，让它开始工作。";kx(p),hp(),B()}function kr(){let o=G?.nodes??[];if(!Uo)return o;return o.filter((p)=>(p.directory??dp)===Uo)}function Bf(){if(!rp)return;let o=Array.isArray(up)?up:[],p=JSON.stringify([o,Do,Uo]),b=[{value:"",label:"全部项目"}];for(let c of o){let _=Do!==null&&c.directory===Do;b.push({value:c.directory,label:_?`${c.name}（当前）`:`${c.name} (${c.nodeCount})`,title:c.directory})}if(Do&&!o.some((c)=>c.directory===Do))b.push({value:Do,label:`当前项目（${Tr(Do)}）`,title:Do});if(p!==Z0){Z0=p,rp.replaceChildren();for(let c of b){let _=document.createElement("option");if(_.value=c.value,_.textContent=c.label,c.title)_.title=c.title;rp.append(_)}}if(Uo&&!b.some((c)=>c.value===Uo))Uo="";if(rp.value!==Uo)rp.value=Uo}function Tr(o){let p=o.replace(/[\\/]+$/,"");if(!p)return o;let b=Math.max(p.lastIndexOf("\\"),p.lastIndexOf("/"));return(b>=0?p.slice(b+1):p)||p}function fx(o){let p=new Map(o.map((f)=>[f.id,f])),b=[...o].sort((f,h)=>f.createdAt-h.createdAt),c=new Map,_=(f,h)=>{let i=c.get(f.id);if(i!==void 0)return i;let A=0;if(f.parentId&&p.has(f.parentId)&&!h.has(f.id))h.add(f.id),A=1+_(p.get(f.parentId),h);return c.set(f.id,A),A},r=new Map,x=new Map,n=0,k=0;for(let f of b){let h=_(f,new Set),i=r.get(h)??0;r.set(h,i+1);let A=Jo+i*Ba,E=Jo+h*tf;x.set(f.id,{x:A,y:E,depth:h}),n=Math.max(n,A+bb),k=Math.max(k,E+Xb)}return{placed:x,width:n?n+Jo:0,height:k?k+Jo:0}}function vf(o,p){let b=j0.get(o.id);if(b)return b;let c=o.position;if(c&&Number.isFinite(c.x)&&Number.isFinite(c.y))return{x:c.x,y:c.y};let _=p.get(o.id);return _?{x:_.x,y:_.y}:{x:Jo,y:Jo}}function ax(o){let p=/^[Nn]?(\d+)$/.exec(String(o??"").trim());if(!p)return null;let b=Number(p[1]);return Number.isInteger(b)&&b>0?b:null}function Tk(o){let p=[],b=new Map;for(let c of cb){if(Uo&&(c.directory??dp)!==Uo)continue;let _=(c.items??[]).filter((h)=>h.kind==="new");if(_.length===0)continue;let r=new Map(_.map((h)=>[h.key,h])),x=new Map,n=o.find((h)=>h.id===c.proposerNodeId),k=n?`${n.numberLabel??`N${n.number??0}`}「${n.title}」`:"提案节点",f=(h,i)=>{let A=x.get(h.key);if(A)return A;let E=null,C=k,M=(D)=>{let J=D?Sp.get(D.id):void 0;return J?{x:J.x,y:J.y}:null};if(h.after){let D=(c.items??[]).find((J)=>J.key===h.after);if(D&&D.kind==="new"&&r.has(D.key)){if(C=`方案项 ${D.key}${D.name?`「${D.name}」`:""}`,!i.has(h.key)){i.add(h.key);let J=f(r.get(D.key),i);E={x:J.x,y:J.y}}}else if(D){let J=D.nodeId?o.find((m)=>m.id===D.nodeId):void 0;if(E=M(J),J)C=`${J.numberLabel??`N${J.number??0}`}「${J.title}」`}else{let J=ax(h.after),m=J!==null?o.find((xo)=>xo.number===J):o.find((xo)=>xo.id===h.after);if(E=M(m),m)C=`${m.numberLabel??`N${m.number??0}`}「${m.title}」`}}if(!E){if(E=M(n),E)C=k}if(!E)E={x:Jo,y:Jo};let z=`${Math.round(E.x)},${Math.round(E.y)}`,Q=b.get(z)??0;b.set(z,Q+1);let l={x:E.x+Q*(bb+24),y:E.y+tf,parentLabel:C};return x.set(h.key,l),l};for(let h of _){let i=f(h,new Set);p.push({proposal:c,item:h,x:i.x,y:i.y,parentLabel:i.parentLabel})}}return p}function hk(o){let{proposal:p,item:b}=o,c=T("bp-node bp-proposal-ghost");c.dataset.proposalId=p.id,c.style.left=`${o.x}px`,c.style.top=`${o.y}px`,c.title=`方案 ${p.label??`F${p.number}`} 待确认：点击查看或编辑`;let _=T("bp-node-head"),x=`${b.numberLabel??(b.nodeNumber!==void 0?`N${b.nodeNumber}`:"")} ${b.name??b.key}`.trim(),n=u("bp-node-title",x);n.title=x;let k=u("bp-proposal-badge","方案待确认");_.append(n,k);let f=T("bp-node-status");f.append(u("bp-proposal-label",p.label??`F${p.number}`),u("bp-agent-badge",`[${b.type??wo}]`));let h=T("bp-node-prompt",(b.description??"").trim()||"（无描述）"),i=T("bp-proposal-parent",`接在 ${o.parentLabel}`);return c.append(_,f,h,i),c}function kx(o){if(Go)return;let p=(Array.isArray(up)?up.length:0)>1,{placed:b}=fx(o);Sp=new Map(o.map((f)=>[f.id,vf(f,b)]));let c=Tk(o),_=JSON.stringify([p,Array.isArray(Z)?Z.map((f)=>[f.id,f.name]):null,o.map((f)=>{let h=Sp.get(f.id)??{x:Jo,y:Jo};return[f.id,f.numberLabel??null,f.title,f.prompt,f.parentId,f.status,f.pendingCount??0,f.waitingReason??null,f.agent??wo,f.error??null,f.directory??null,f.description??"",f.lastNote??"",f.receiptCount??0,f.receiptKind??null,f.flag??0,f.hasRun===!0,Tx(f),hr(f),Array.isArray(f.versions)?f.versions.map((i)=>[i.number,i.current===!0,i.title??"",i.lastActiveAt??"",i.running===!0]):null,Math.round(h.x),Math.round(h.y)]}),c.map((f)=>[f.proposal.id,f.proposal.label??`F${f.proposal.number}`,f.item.key,f.item.numberLabel??null,f.item.name??"",f.item.type??"",f.item.description??"",f.parentLabel,Math.round(f.x),Math.round(f.y)])]);if(_===gf)return;gf=_;let r=0,x=0;for(let f of[...Sp.values(),...c])r=Math.max(r,f.x+bb),x=Math.max(x,f.y+Xb);let n=Math.max(r+Jo,1),k=Math.max(x+Jo,1);Qp.style.width=`${n}px`,Qp.style.height=`${k}px`,Yp.setAttribute("width",String(n)),Yp.setAttribute("height",String(k)),Yp.setAttribute("viewBox",`0 0 ${n} ${k}`),px(o,Sp),qo.replaceChildren();for(let f of o){let h=Sp.get(f.id);if(!h)continue;qo.append(Rk(f,h.x,h.y,p))}for(let f of c)qo.append(hk(f));Vk()}function px(o,p){let c=new Map(o.map((r)=>[r.id,r])),_=[];for(let r of o){if(!r.parentId)continue;let x=p.get(r.parentId),n=p.get(r.id);if(!x||!n)continue;let k=x.x+bb/2,f=x.y+Xb,h=n.x+bb/2,i=n.y,A=f+(i-f)/2,E=document.createElementNS("http://www.w3.org/2000/svg","path");E.setAttribute("d",`M ${k} ${f} V ${A} H ${h} V ${i}`);let C=r.status==="running"||c.get(r.parentId)?.status==="running";E.setAttribute("class",C?"bp-edge bp-edge-live":"bp-edge"),_.push(E)}Yp.replaceChildren(..._)}function cc(){Qp.style.transform=`translate(${Wp}px, ${zp}px) scale(${_o})`;let o=la*_o;Po.style.backgroundSize=`${o}px ${o}px`,Po.style.backgroundPosition=`${Wp}px ${zp}px`,v0.textContent=`${Math.round(_o*100)}%`}function I0(o,p,b){let c=Math.min(Zf,Math.max(rx,o));if(Math.abs(c-_o)<0.0001)return;let _=(p-Wp)/_o,r=(b-zp)/_o;_o=c,Wp=p-_*_o,zp=b-r*_o,cc(),cr()}function Ok(){let o=kr();if(o.length===0){Wp=0,zp=0,_o=1,cc(),cr();return}let{placed:p}=fx(o),b=1/0,c=1/0,_=-1/0,r=-1/0;for(let i of o){let A=vf(i,p);b=Math.min(b,A.x),c=Math.min(c,A.y),_=Math.max(_,A.x+bb),r=Math.max(r,A.y+Xb)}let x=_-b,n=r-c,k=Po.getBoundingClientRect(),f=Math.max(k.width-Jo*2,50),h=Math.max(k.height-Jo*2,50);if(x<=f&&n<=h)_o=1;else _o=Math.min(1,Math.max(rx,Math.min(f/x,h/n)));Wp=(k.width-x*_o)/2-b*_o,zp=(k.height-n*_o)/2-c*_o,cc(),cr()}async function cr(){try{await jb.storage.set(Qf,{x:Math.round(Wp),y:Math.round(zp),zoom:Math.round(_o*1000)/1000})}catch{}}async function ik(){try{let o=await jb.storage.get(Qf);if(!o||typeof o!=="object")return;let p=typeof o.x==="number"&&Number.isFinite(o.x)?o.x:0,b=typeof o.y==="number"&&Number.isFinite(o.y)?o.y:0,c=typeof o.zoom==="number"&&Number.isFinite(o.zoom)?o.zoom:1;Wp=p,zp=b,_o=Math.min(Zf,Math.max(rx,c)),cc()}catch{}}function lf(){ob.classList.add("bp-interacting")}function Mf(){ob.classList.remove("bp-interacting"),Po.classList.remove("bp-panning")}function Ek(){Po.addEventListener("pointerdown",(p)=>{if(p.button!==0)return;Tb=!1;let b=p.target;if(!b)return;let c=b.closest("[data-node-id]");if(c){if(b.closest(".bp-node-drag")&&c.dataset.nodeId)p.preventDefault(),Sk(c,c.dataset.nodeId,p);return}if(b===Po||b===Qp||b===qo)Bo={pointerId:p.pointerId,startClientX:p.clientX,startClientY:p.clientY,originViewX:Wp,originViewY:zp,moved:!1},Po.classList.add("bp-panning"),lf()}),window.addEventListener("pointermove",(p)=>{if(Go){let b=(p.clientX-Go.startClientX)/_o,c=(p.clientY-Go.startClientY)/_o;if(!Go.moved&&Math.hypot(b,c)<hf)return;Go.moved=!0;let _=Math.round(Go.originX+b),r=Math.round(Go.originY+c),x={x:_,y:r};if(j0.set(Go.id,x),Sp.set(Go.id,x),Go.card.style.left=`${_}px`,Go.card.style.top=`${r}px`,G)px(G.nodes,Sp);return}if(Bo){let b=p.clientX-Bo.startClientX,c=p.clientY-Bo.startClientY;if(!Bo.moved&&Math.hypot(b,c)<hf)return;Bo.moved=!0,Wp=Bo.originViewX+b,zp=Bo.originViewY+c,cc()}});let o=(p)=>{if(Go&&Go.pointerId===p.pointerId){let b=Go;if(Go=null,b.card.classList.remove("bp-dragging"),Mf(),b.moved){Tb=!0;let c=j0.get(b.id);if(c&&G)px(G.nodes,Sp),Ak(b.id,c)}return}if(Bo&&Bo.pointerId===p.pointerId){let b=Bo;if(Bo=null,Mf(),b.moved)Tb=!0,cr()}};window.addEventListener("pointerup",o),window.addEventListener("pointercancel",o)}function Sk(o,p,b){let c=Sp.get(p);if(!c)return;Go={id:p,card:o,pointerId:b.pointerId,startClientX:b.clientX,startClientY:b.clientY,originX:c.x,originY:c.y,moved:!1},o.classList.add("bp-dragging"),lf()}async function Ak(o,p){try{let b=await K("PATCH",`/nodes/${encodeURIComponent(o)}`,{position:p});if(b.status<200||b.status>=300)L(`节点位置保存失败：${Y(b.json,b.status)}（画布上保留新位置）`)}catch(b){L(`节点位置保存失败：${F(b)}（画布上保留新位置）`)}}function _r(o){return o.flag===1||o.flag===2?o.flag:0}function Uk(o){return((Array.isArray(Z)?Z.find((c)=>c.id===o):null)?.name||o||wo).trim().toUpperCase()}function ef(o){if(o.numberLabel)return o.numberLabel;return typeof o.number==="number"&&o.number>0?`N${o.number}`:""}function Tx(o){if(typeof o.versionCount==="number"&&Number.isFinite(o.versionCount)&&o.versionCount>=0)return Math.floor(o.versionCount);if(Array.isArray(o.versions))return o.versions.length;return o.hasRun===!0||o.sessionId?1:1}function hr(o){if(typeof o.currentVersion==="number"&&Number.isFinite(o.currentVersion)&&o.currentVersion>=0)return Math.floor(o.currentVersion);let p=Array.isArray(o.versions)?o.versions.find((b)=>b&&b.current===!0):null;if(p&&typeof p.number==="number")return p.number;return Tx(o)||1}function gk(o){let p=Tx(o),b=hr(o);return p>1||p>0&&b>p}function wk(o){if(o.status==="running")return{state:"run",word:"执行中",glyph:""};if(o.status==="waiting")return{state:"ask",word:"待批准",glyph:"!",title:o.waitingReason?`等待：${o.waitingReason}`:"等待批准或表单答复"};if(o.status==="error")return{state:"ask",word:"失败",glyph:"!",title:o.error??void 0};if(o.status==="idle"){if(o.hasRun!==!0)return{state:"idle",word:"等待指令",glyph:"−"};if(o.receiptKind==="answer")return{state:"ask",word:"待回答",glyph:"?"};if(o.receiptKind==="confirm")return{state:"ask",word:"待确认",glyph:"!",confirm:!0};return{state:"done",word:"交了",glyph:"✓"}}return{state:"idle",word:"空闲",glyph:"−"}}function kb(o,p,b,c){let _=$("",o);return _.innerHTML=p,_.title=b,_.setAttribute("aria-label",c),_}function Rk(o,p,b,c){let _=o.agent||wo,r=wk(o),x=_r(o),n=o.status==="running",k=o.status==="waiting",f=hr(o),h=ef(o),i=T("bp-node");if(i.dataset.nodeId=o.id,i.dataset.status=o.status,i.dataset.tone=r.state,i.dataset.flag=String(x),i.style.left=`${p}px`,i.style.top=`${b}px`,i.tabIndex=0,o.id===H)i.classList.add("bp-selected");let A=["nbrick",`o-${r.state}`,"ncompact","ntree","ndock"];if(r.state==="ask"&&!r.confirm)A.push("live");if(r.confirm)A.push("is-confirm");if(x>0)A.push("is-marked");if(x===2)A.push("is-marked-red");if(o.id===H)A.push("sel");let E=T(A.join(" ")),C=T("bhead"),M=document.createElement("i");M.className="num";let z=u("node-role-kind",Uk(_));z.title=`节点类型：${Ox(_)}`;let Q=u("node-role-number",h);Q.title=h,M.append(z,Q);let l=u("node-tools");l.setAttribute("role","group"),l.setAttribute("aria-label","节点管理");let D=kb("node-switch",pk,"换类型","切换节点类型");D.dataset.action="switch-agent";let J=kb("node-delete",ok,"删除节点","删除节点");J.dataset.action="delete",l.append(D,J);let m=u("bname",o.title);m.title=o.title;let xo=u("node-actions");xo.setAttribute("role","group"),xo.setAttribute("aria-label","节点操作");let Ro=x===0?"标为黄色":x===1?"标为红色":"取消标记",ao=kb("node-mark"+(x>0?" is-on":""),x>0?ck:bk,Ro,"标记节点");if(ao.dataset.action="flag",ao.setAttribute("aria-pressed",x>0?"true":"false"),xo.append(ao),gk(o)){let Yo=$(`v${f}`,"node-versions");Yo.dataset.action="versions",Yo.title="版本",Yo.setAttribute("aria-label","切换节点版本"),xo.append(Yo)}let s=kb("node-toggle",n?df:jf,n?"停止节点":k?t0:o.status==="error"&&o.error?o.error:"启动节点",n?"停止节点":"启动节点");s.dataset.action=n?"stop":"run",xo.append(s),C.append(M,l,m,xo);let So=T(`band s-${r.state}`),V=T("cell rail node-status-mark");if(V.title=r.title||r.word,r.state==="run")V.innerHTML='<i class="ld ld-wave"><b></b><b></b><b></b></i>';else{let Yo=document.createElement("i");Yo.textContent=r.glyph,V.append(Yo)}let t=T("cell txt"),w=(o.description??"").trim(),g=(o.lastNote??"").trim()||w||o.prompt.replace(/\s+/g," ").trim()||"（无任务描述）",Co=T("r1 r1-two");Co.title=g;let Op=u("r1-gap");Op.setAttribute("aria-hidden","true");let ip=u("node-tree-status",r.word);if(r.title)ip.title=r.title;Co.append(Op,ip,document.createTextNode(g)),t.append(Co),So.append(V,t),E.append(C,So);let Ep=$("","bp-node-drag");Ep.title="按住拖动节点",Ep.setAttribute("aria-label","拖动节点");for(let Yo=0;Yo<6;Yo+=1)Ep.append(u("bp-node-drag-dot"));let sp=T("bp-card-side"),bo=kb("bp-card-side-btn",Ef,"在它后面新建子节点","在它后面新建子节点");bo.dataset.action="add-child";let Lp=kb("bp-card-side-btn",ea,"删除节点（移入回收站）","删除节点");Lp.dataset.action="delete",sp.append(bo,Lp);let j=kb("bp-card-bottom-add",Ef,"在它后面新建子节点","在它后面新建子节点");return j.dataset.action="add-child",i.append(Ep,E,sp,j),i}function Ck(o){if(o.status==="waiting"){let p=o.pendingCount??0,b=o.waitingReason?` · ${o.waitingReason}`:"";return`${Of.waiting}${p>0?` (${p})`:""}${b}`}return Of[o.status]??o.status}function B(){let o=new Map((G?.nodes??[]).map((i)=>[i.id,i]));for(let i of qo.querySelectorAll(".bp-node")){let A=i.dataset.nodeId??"",E=o.get(A);if(!E)continue;let C=E.status==="running",M=E.status==="waiting",z=i.querySelector(".bp-card-play, .node-toggle");if(z)z.innerHTML=C?df:jf,z.dataset.action=C?"stop":"run",z.disabled=C?R.has(`stop:${A}`):R.has(`run:${A}`),z.title=C?"停止节点":M?t0:E.status==="error"&&E.error?E.error:"启动节点",z.setAttribute("aria-label",C?"停止节点":"启动节点");let Q=i.querySelector(".node-mark");if(Q){let D=_r(E);Q.disabled=R.has(`flag:${A}`),Q.classList.toggle("is-on",D>0),Q.dataset.flag=String(D),Q.setAttribute("aria-pressed",D>0?"true":"false")}let l=i.querySelector(".node-switch");if(l)l.disabled=R.has(`agent:${A}`);for(let D of i.querySelectorAll('.node-delete, .bp-card-side-btn[data-action="delete"]'))D.disabled=R.has(`del:${A}`)}let p=H?o.get(H):void 0,b=p?.status==="running",c=p?.status==="waiting",_=p?_p===p.id:!1,r=p?R.has(`edit:${p.id}`):!1;qb.textContent=p?.status==="error"?"重试":"运行",qb.disabled=!p||b||R.has(`run:${H}`),qb.title=c?t0:p?.status==="error"?"清除失败状态并重新发送节点任务":"",Lc.disabled=!p||R.has(`run:${H??""}`),m_.disabled=!p||!b||R.has(`stop:${H}`),s_.disabled=!p||_||r,Gb.disabled=!p||R.has(`del:${H}`),q_.disabled=!_||r,B_.disabled=r,v_.disabled=!p||R.has("say");let x=p?R.has(`model:${p.id}`):!1,n=Array.isArray(ho)&&ho.length>0,k=_b(xb(Ao.value));Ao.disabled=!p||x||!n,to.disabled=!p||x||!k||k.variants.length===0;let f=p?R.has(`agent:${p.id}`):!1;Fo.disabled=!p||f||!Array.isArray(Z)||Z.length===0;let h=R.has("start-all")||R.has("stop-all");t_.disabled=h,Z_.disabled=h}function o1(){for(let o of qo.querySelectorAll(".bp-node"))o.classList.toggle("bp-selected",o.dataset.nodeId===H)}function bx(o){if(H===o)return;if(Mb(),wx(),H=o,H_="",V_=null,pp.value="",Ax(),gx(),xp.hidden=!1,vo.replaceChildren(T("bp-msg-empty","加载消息中…")),o1(),hp(),B(),!yp||Mp!==null)jc(!0);if(!Cp||kp!==null)xc(!0);Er(o)}function tc(){if(H===null&&xp.hidden)return;Mb(),wx(),H=null,H_="",V_=null,pp.value="",Ax(),gx(),xp.hidden=!0,vo.replaceChildren(),o1(),B()}function hp(){let o=G?.nodes.find((i)=>i.id===H);if(!o){if(!H)xp.hidden=!0;return}xp.hidden=!1,I_.dataset.status=o.status;let p=o.numberLabel?`${o.numberLabel} ${o.title}`:o.title;sb.textContent=p,sb.title=p,s0.textContent=Ck(o);let b=o.numberLabel??(typeof o.number==="number"?`N${o.number}`:""),c=Ox(o.agent||wo);e0.textContent=[b?`编号 ${b}`:"",`类型 ${c}`].filter(Boolean).join(" · ");let _=(o.description??"").trim();eb.hidden=!_,eb.textContent=_?`简介：${_}`:"",eb.title=_;let r=(o.lastNote??"").trim();oc.hidden=!r,oc.textContent=r?`近况：${r}`:"",oc.title=r;let x=o.directory??null;Q_.textContent=x?`项目：${x}`:"项目：默认目录（未记录）",Q_.title=x??"该节点创建时未记录目录（旧数据），按默认目录处理";let n=o.status==="error";if(Rc.hidden=!n,n)q0.textContent=o.error||"节点执行失败";let k=o.prompt.trim();Hc.textContent=k||"（无任务描述）",Hc.classList.toggle("bp-placeholder",!k);let f=_p===o.id;if(!f&&_p!==null)wx();if(sb.hidden=f,Hc.hidden=f,Gc.hidden=!f,f)zc();if(ap&&ap.nodeId!==o.id)Mb();let h=P1(o.id);if(Gb.textContent=h?"再点一次确认删除":"删除节点",Ob.hidden=!h,ap!==null&&!h)Mb();if(Pk(o),zk(o),N1(o)){if(Cb!==o.id)gx()}else{let i=P_==="running"||P_==="waiting";if(Sb||Cb===o.id){if(M1(),i)Er(o.id)}}P_=o.status,B()}function _c(o){return JSON.stringify([o.providerID,o.id])}function _b(o){if(!o||!Array.isArray(ho))return null;return ho.find((p)=>p.providerID===o.providerID&&p.id===o.id)??null}function hx(o){return`${o.providerID} / ${o.name||o.id}`}function p1(o){if(!o)return"默认模型";let p=_b(o),b=p?p.name||p.id:o.id;return o.variant?`${b} · ${o.variant}`:b}function xb(o){if(!o)return null;try{let p=JSON.parse(o);if(Array.isArray(p)&&typeof p[0]==="string"&&typeof p[1]==="string")return{providerID:p[0],id:p[1]}}catch{}return null}function Gk(){if(Fp!==null)window.clearTimeout(Fp),Fp=null;N_=fr}function u0(){if(Fp!==null)return;let o=N_;Fp=window.setTimeout(()=>{if(Fp=null,yp)return;jc(!0)},o),N_=Math.min(qf,N_*2)}async function jc(o=!1){if(G0)return;if(yp&&!o)return;if(Fp!==null)window.clearTimeout(Fp),Fp=null;G0=!0;try{let p=await K("GET","/models");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.models)){let b=p.json.models;if(ho=b,Mp=null,b.length>0)yp=!0,Gk();else yp=!1,u0()}else ho=null,yp=!1,Mp=Y(p.json??{},p.status),u0()}catch(p){ho=null,yp=!1,Mp=F(p),u0()}finally{if(G0=!1,!Zo.hidden)_1();if(!xp.hidden)hp();if(!Qo.hidden)Y1()}}async function Or(o=!1){if(g0)return;if(!o&&up!==null)return;g0=!0;try{let p=await K("GET","/projects");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.projects))up=p.json.projects,U0=null;else U0=Y(p.json??{},p.status)}catch(p){U0=F(p)}finally{if(g0=!1,Bf(),!Zo.hidden)c1(!0)}}function $k(){let o=[];if(Array.isArray(up)){for(let b of up)if(!o.includes(b.directory))o.push(b.directory)}let p=Do||dp;if(!o.includes(p))o.push(p);return o}function b1(o){if(Uo&&o.includes(Uo))return Uo;let p=Do||dp;if(o.includes(p))return p;return o[0]??p}function c1(o=!1){if(!Mo)return;let p=Mo.value,b=$k();Mo.replaceChildren();for(let _ of b){let r=document.createElement("option");r.value=_,r.textContent=`${Tr(_)} — ${_}`,r.title=_,Mo.append(r)}let c=o&&p&&b.includes(p)?p:b1(b);if(Mo.value=c,Mo.value!==c)Mo.value=b[0]??""}var Nb={key:"",variant:""};function _1(){if(!co)return;let o=Nb.key;co.replaceChildren();let p=document.createElement("option");p.value="";let b=Up?.defaultModel??null;if(Array.isArray(ho)){p.textContent=b?`默认（${p1(b)}）`:"默认（跟随 OpenCode）",p.title=b?"使用设置里的默认模型":"不指定模型，由 OpenCode 决定",co.disabled=!1,co.append(p);for(let c of ho){let _=document.createElement("option");_.value=_c(c),_.textContent=hx(c),_.title=`${c.providerID}/${c.id}`,co.append(_)}if(co.value=o,co.value!==o)co.value=""}else if(Mp!==null)p.textContent="模型列表加载失败（将使用默认模型）",co.disabled=!0,co.append(p),co.value="";else p.textContent="加载模型列表中…",co.disabled=!0,co.append(p),co.value="";r1(Nb.variant)}function r1(o=""){if(!Wo)return;let p=xb(co.value),b=_b(p),c=b&&Array.isArray(b.variants)?b.variants:[];Wo.replaceChildren();let _=document.createElement("option");_.value="",_.textContent="默认",Wo.append(_);for(let r of c){let x=document.createElement("option");x.value=r.id,x.textContent=r.id,Wo.append(x)}if(o&&!c.some((r)=>r.id===o)){let r=document.createElement("option");r.value=o,r.textContent=o,Wo.append(r)}Wo.value=o,Wo.disabled=!p||!b||c.length===0}function Pf(){let o=Up?.defaultModel??null;Nb={key:o?_c(o):"",variant:o?.variant??""},_1()}function Nk(){let o=xb(co.value);if(!o)return null;let p=Wo.value||void 0;return p?{...o,variant:p}:o}function Mk(o){return JSON.stringify([o.id,o.model??null,Array.isArray(ho)?ho.map((p)=>[p.providerID,p.id,p.name,p.variants.map((b)=>b.id).join("|")]):null,Mp])}function x1(o){let p=_b(xb(Ao.value)),b=p&&Array.isArray(p.variants)?p.variants:[];to.replaceChildren();let c=document.createElement("option");c.value="",c.textContent="默认",to.append(c);for(let _ of b){let r=document.createElement("option");r.value=_.id,r.textContent=_.id,to.append(r)}if(o&&!b.some((_)=>_.id===o)){let _=document.createElement("option");_.value=o,_.textContent=o,to.append(_)}to.value=o}function Pk(o){let p=o.model??null;if(j_.textContent=`当前模型：${p1(p)}`,j_.title=p?`${p.providerID}/${p.id}${p.variant?" · "+p.variant:""}`:"跟随 OpenCode 默认模型",R.has(`model:${o.id}`))return;let b=Mk(o),c=p?_c(p):"",_=p?.variant??"";if(b!==Gf){Gf=b,Ao.replaceChildren();let k=document.createElement("option");if(k.value="",k.textContent=Array.isArray(ho)?"默认模型":Mp!==null?"模型列表加载失败":"默认模型（加载中…）",Ao.append(k),Array.isArray(ho))for(let f of ho){let h=document.createElement("option");h.value=_c(f),h.textContent=hx(f),h.title=`${f.providerID}/${f.id}`,Ao.append(h)}if(p&&!_b(p)){let f=document.createElement("option");f.value=c,f.textContent=`${p.providerID} / ${p.id}`,Ao.append(f)}if(Ao.value=c,Ao.value!==c)Ao.value="";x1(_)}let r=R.has(`model:${o.id}`),x=_b(xb(Ao.value)),n=x&&Array.isArray(x.variants)?x.variants:[];Ao.disabled=!Array.isArray(ho)||ho.length===0||r,to.disabled=r||!x||n.length===0}function Xk(){let o=xb(Ao.value);if(!o)return null;let p=to.value||void 0;return p?{...o,variant:p}:o}async function Xf(){let o=H;if(!o)return;let p=`model:${o}`;if(R.has(p))return;if(!Array.isArray(ho)){L("模型列表尚未加载，无法切换模型","error"),hp();return}let b=Xk();R.add(p),B();try{let c=await K("POST",`/nodes/${encodeURIComponent(o)}/model`,{model:b});if(c.status>=200&&c.status<300){let _=c.json?.node;if(_&&_.id===o&&G){let r=G.nodes.map((x)=>x.id===o?{...x,model:_.model??null}:x);mo({nodes:r,liveCount:G.liveCount})}ro()}else L(`切换模型失败：${Y(c.json??{},c.status)}`,"error")}catch(c){L(`切换模型失败：${F(c)}`,"error")}finally{R.delete(p),hp(),B()}}function Ox(o){let p=Array.isArray(Z)?Z.find((b)=>b.id===o):null;if(p&&p.name&&p.name!==o)return`${p.name} (${o})`;return o}function dc(o){return o.name&&o.name!==o.id?`${o.name} (${o.id})`:o.id}function Ik(){if(tp!==null)window.clearTimeout(tp),tp=null;M_=fr}function W0(){if(tp!==null)return;let o=M_;tp=window.setTimeout(()=>{if(tp=null,Cp)return;xc(!0)},o),M_=Math.min(qf,M_*2)}async function xc(o=!1){if($0)return;if(Cp&&!o)return;if(tp!==null)window.clearTimeout(tp),tp=null;$0=!0;try{let p=await K("GET","/agents");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.agents)){let b=p.json.agents;if(Z=b,kp=null,b.length>0)Cp=!0,Ik();else Cp=!1,W0()}else Z=null,Cp=!1,kp=Y(p.json??{},p.status),W0()}catch(p){Z=null,Cp=!1,kp=F(p),W0()}finally{if($0=!1,!Zo.hidden)n1();if(!xp.hidden)hp();if(!Qo.hidden)Y1()}}function ix(){return Up?.defaultAgent?.trim()||wo}var Zc=null;function n1(){if(!io)return;io.replaceChildren();let o=ix(),p=document.createElement("option");if(p.value="",p.textContent=`默认（${o}）`,p.title="使用设置里的默认节点类型",io.append(p),Array.isArray(Z)&&Z.length>0){io.disabled=!1;for(let c of Z){let _=document.createElement("option");_.value=c.id,_.textContent=dc(c),_.title=`节点类型（OpenCode agent）：${c.id}`,io.append(_)}let b=Zc===null?o:Zc;if(io.value=b,io.value!==b)io.value=""}else if(kp!==null)p.textContent=`节点类型列表加载失败（将使用默认 ${o}）`,io.disabled=!0,io.value="";else p.textContent="加载节点类型中…",io.disabled=!0,io.value=""}function If(){Zc=null,n1()}function uk(){return io.value||""}function Wk(o){return JSON.stringify([o.id,o.agent??wo,Array.isArray(Z)?Z.map((p)=>[p.id,p.name]):null,kp])}function zk(o){let p=o.agent||wo;if(d_.textContent=`当前类型：${Ox(p)}`,d_.title=`节点类型（OpenCode agent）：${p}`,R.has(`agent:${o.id}`))return;let b=Wk(o);if(b!==$f){if($f=b,Fo.replaceChildren(),Array.isArray(Z))for(let _ of Z){let r=document.createElement("option");r.value=_.id,r.textContent=dc(_),r.title=`节点类型（OpenCode agent）：${_.id}`,Fo.append(r)}if(!Array.isArray(Z)||!Z.some((_)=>_.id===p)){let _=document.createElement("option");_.value=p,_.textContent=kp!==null&&!Array.isArray(Z)?`${p}（类型列表加载失败）`:p,Fo.append(_)}}if(Fo.value!==p)Fo.value=p;let c=R.has(`agent:${o.id}`);Fo.disabled=c||!Array.isArray(Z)||Z.length===0}async function Lk(){let o=H;if(!o)return;let p=`agent:${o}`;if(R.has(p))return;if(!Array.isArray(Z)){L("节点类型列表尚未加载，无法切换","error"),hp();return}let b=Fo.value;R.add(p),B();try{let c=await K("POST",`/nodes/${encodeURIComponent(o)}/agent`,{agent:b});if(c.status>=200&&c.status<300){let _=c.json?.node;if(_&&_.id===o&&G){let r=G.nodes.map((x)=>x.id===o?{...x,agent:_.agent??b}:x);mo({nodes:r,liveCount:G.liveCount})}ro()}else L(`切换节点类型失败：${Y(c.json??{},c.status)}`,"error")}catch(c){L(`切换节点类型失败：${F(c)}`,"error")}finally{R.delete(p),hp(),B()}}function f1(o){for(let p of qo.querySelectorAll("[data-node-id]"))if(p.dataset.nodeId===o)return p;return null}async function Hk(o){let p=`flag:${o}`;if(R.has(p))return;let b=G?.nodes.find((r)=>r.id===o);if(!b)return;let c=_r(b),_=(c+1)%3;if(R.add(p),G){let r=G.nodes.map((x)=>x.id===o?{...x,flag:_}:x);mo({...G,nodes:r})}B();try{let r=await K("PATCH",`/nodes/${encodeURIComponent(o)}`,{flag:_});if(r.status>=200&&r.status<300){let x=r.json?.node;if(x&&G){let n=G.nodes.map((k)=>k.id===o?{...k,flag:_r(x)}:k);mo({...G,nodes:n})}ro()}else if(L(`标记失败：${Y(r.json??{},r.status)}`,"error"),G){let x=G.nodes.map((n)=>n.id===o?{...n,flag:c}:n);mo({...G,nodes:x})}}catch(r){if(L(`标记失败：${F(r)}`,"error"),G){let x=G.nodes.map((n)=>n.id===o?{...n,flag:c}:n);mo({...G,nodes:x})}}finally{R.delete(p),B()}}function a1(){if(!Ho)return null;return f1(Ho.nodeId)?.querySelector('[data-action="switch-agent"]')??null}function k1(o,p){let b=ob.getBoundingClientRect(),c=p.getBoundingClientRect();o.style.visibility="hidden";let _=o.getBoundingClientRect(),r=c.left-b.left;r=Math.max(4,Math.min(r,Math.max(4,b.width-_.width-4)));let x=c.top-b.top-_.height-4;if(x<4)x=c.bottom-b.top+4;o.style.left=`${r}px`,o.style.top=`${x}px`,o.style.visibility=""}function Vk(){if(!Ho)return;let o=a1();if(!o){pb();return}k1(Ho.el,o)}function T1(o){if(!Ho)return;let p=o.target;if(p&&(Ho.el.contains(p)||a1()?.contains(p)))return;pb()}function h1(o){if(o.key!=="Escape")return;o.preventDefault(),pb()}function pb(){if(!Ho)return;Ho.el.remove(),document.removeEventListener("pointerdown",T1,!0),document.removeEventListener("keydown",h1,!0),Ho=null}function O1(o,p){let b=Ho?.nodeId===o;if(pb(),b)return;let c=G?.nodes.find((x)=>x.id===o);if(!c)return;let _=T("bp-agent-menu");_.setAttribute("role","menu");let r=c.agent||wo;if(!Array.isArray(Z)||Z.length===0){if(_.append(T("bp-agent-menu-empty",kp?"类型列表加载失败":"加载类型列表中…")),!Cp||kp!==null)xc(!0).then(()=>{if(Ho&&Ho.nodeId===o){let x=f1(o)?.querySelector('[data-action="switch-agent"]')??null;if(pb(),x)O1(o,x)}})}else for(let x of Z){let n=$("","bp-agent-menu-item");if(n.setAttribute("role","menuitem"),n.dataset.agent=x.id,n.textContent=dc(x),x.id===r)n.classList.add("bp-active");n.disabled=R.has(`agent:${o}`),n.addEventListener("click",(k)=>{k.stopPropagation(),pb(),Kk(o,x.id)}),_.append(n)}ob.append(_),Ho={nodeId:o,el:_},k1(_,p),document.addEventListener("pointerdown",T1,!0),document.addEventListener("keydown",h1,!0)}async function Kk(o,p){let b=`agent:${o}`;if(R.has(b))return;let c=G?.nodes.find((_)=>_.id===o);if(!c)return;if((c.agent||wo)===p)return;R.add(b),B();try{let _=await K("POST",`/nodes/${encodeURIComponent(o)}/agent`,{agent:p});if(_.status>=200&&_.status<300){let r=_.json?.node;if(r&&r.id===o&&G){let x=G.nodes.map((n)=>n.id===o?{...n,agent:r.agent??p}:n);mo({...G,nodes:x})}ro()}else L(`切换节点类型失败：${Y(_.json??{},_.status)}`,"error")}catch(_){L(`切换节点类型失败：${F(_)}`,"error")}finally{if(R.delete(b),H===o)hp();B()}}function Dk(o){if(!o)return;if(window.clearTimeout(Nf),Uc)Uc.remove();let p=T("bp-soft-note",o);Uc=p,ob.append(p),Nf=window.setTimeout(()=>{if(Uc===p)Uc=null;p.remove()},4300)}function i1(o){if(o===void 0||o===null||o==="")return"";let p=typeof o==="number"?new Date(o):new Date(String(o));if(Number.isNaN(p.getTime()))return"";let b=(_)=>String(_).padStart(2,"0");return`${p.getFullYear()===new Date().getFullYear()?"":`${p.getFullYear()}-`}${b(p.getMonth()+1)}-${b(p.getDate())} ${b(p.getHours())}:${b(p.getMinutes())}`}function yk(o,p=Date.now()){if(o===void 0||o===null||o==="")return"";let b=typeof o==="number"?o:new Date(String(o)).getTime();if(!b||Number.isNaN(b))return"";let c=Math.round((p-b)/60000);if(c<2)return"刚才";if(c<60)return`${c} 分钟前`;if(c<1440)return`${Math.round(c/60)} 小时前`;return i1(b)}function E1(o){if(!o||typeof o!=="object")return null;let p=o,b=Number(p.number);if(!Number.isFinite(b)||b<=0)return null;return{number:Math.floor(b),sessionId:typeof p.sessionId==="string"?p.sessionId:null,createdAt:p.createdAt,lastActiveAt:p.lastActiveAt,title:typeof p.title==="string"?p.title:void 0,current:p.current===!0,running:p.running===!0||p.inBackground===!0}}function S1(o){let b=[...Array.isArray(o.versions)?o.versions.map(E1).filter((c)=>c!==null):[]].sort((c,_)=>c.number-_.number);if(b.length===0)return[{number:1,sessionId:o.sessionId,createdAt:o.createdAt,title:o.title,current:!0}];if(!b.some((c)=>c.current)){let c=hr(o),_=b.find((r)=>r.number===c);if(_)_.current=!0;else{let r=c>b.length?c:b.length+1;b.push({number:r,title:o.title,current:!0,fresh:!0})}}return b}function W_(o,p,b){let c=o.map(E1).filter((_)=>_!==null).sort((_,r)=>_.number-r.number);if(c.length===0)return b?S1(b):[];if(!c.some((_)=>_.current)){let _=typeof p==="number"&&p>0?Math.floor(p):c.length,r=c.find((x)=>x.number===_);if(r)r.current=!0;else{let x=_>c.length?_:c.length+1;c.push({number:x,title:b?.title,current:!0,fresh:!0})}}return c}function Jk(o,p,b){let c=o-p,_=Math.min(Math.abs(c),Sf+1);if(c===0)return{top:0,height:b,scale:1,opacity:1,z:20,at:"mid"};let r=A0-Af,x=1-_*_k,n=Math.abs(c)>Sf?0:1-(_-1)*rk;if(c<0)return{top:-Uf-Af-_*r,height:A0,scale:x,opacity:n,z:20-_,at:"up"};return{top:b+Uf+(_-1)*r,height:A0,scale:x,opacity:n,z:20-_,at:"down"}}function bc(o){if(!o.msg){if(o.msgEl)o.msgEl.remove(),o.msgEl=null;return}if(!o.msgEl)o.msgEl=document.createElement("p"),o.msgEl.className="bp-vs-msg",o.msgEl.setAttribute("role","alert"),o.stack.append(o.msgEl);o.msgEl.textContent=o.msg,o.msgEl.style.top=`${Math.max(84,Xb)+8}px`}function Ex(o){let p=Math.max(84,Xb),b=Math.max(0,Math.min(o.versions.length-1,o.focus));o.focus=b,o.cardEls.forEach(({el:x,card:n,index:k})=>{let f=o.opened&&!o.closing?Jk(k,b,p):{top:0,height:p,scale:1,opacity:k===b?1:0,z:k===b?20:10,at:k===b?"mid":"up"},h=k-b;x.dataset.at=f.at,x.style.top=`${f.top}px`,x.style.height=`${f.height}px`,x.style.transform=`scale(${f.scale})`,x.style.opacity=String(f.opacity),x.style.zIndex=String(f.z),x.style.transitionDelay=o.opened&&!o.closing?"0s":`${Math.min(Math.abs(h),3)*0.03}s`,x.style.pointerEvents=f.opacity?"auto":"none";let i=k===b,A=o.metaEls.get(k);if(A){if(A.hidden=!i,i){let E=n.fresh?"":n.lastActiveAt?`最后动 ${yk(n.lastActiveAt)}`:"",C=n.current?"图上现在用的就是这一版":n.fresh?"":"停在这里一会儿就切到这一版";A.textContent=[E,C].filter(Boolean).join(" · ")}}});let c=o.rail.querySelectorAll("button");if(c[0])c[0].disabled=b<=0;if(c[1])c[1].disabled=b>=o.versions.length-1;let _=o.rail.querySelector("b");if(_)_.textContent=`${b+1} / ${o.versions.length}`;o.rail.querySelectorAll(".bp-vs-dots > i").forEach((x,n)=>{if(n===b)x.setAttribute("data-on","");else x.removeAttribute("data-on")}),bc(o)}function Yk(o){o.rail.replaceChildren();let p=$("↑","");p.type="button",p.title="上一张",p.setAttribute("aria-label","上一张"),p.addEventListener("click",(x)=>{x.stopPropagation(),Qc(o,-1)});let b=document.createElement("b"),c=$("↓","");c.type="button",c.title="下一张",c.setAttribute("aria-label","下一张"),c.addEventListener("click",(x)=>{x.stopPropagation(),Qc(o,1)});let _=u("bp-vs-dots");_.setAttribute("aria-hidden","true"),o.versions.forEach((x,n)=>{let k=document.createElement("i");if(n===o.focus)k.setAttribute("data-on","");k.addEventListener("click",(f)=>{f.stopPropagation(),Sx(o,n)}),_.append(k)});let r=document.createElement("small");r.append(u("","滚轮或 ↑↓ 翻"),u("","Esc 收起")),o.rail.append(p,b,c,_,r)}function ir(o){for(let p of o.cardEls)p.el.remove();o.cardEls=[],o.metaEls.clear(),o.versions.forEach((p,b)=>{let c=T("bp-vs-card"+(p.current?" is-current":"")+(p.fresh?" is-fresh":""));if(c.setAttribute("role","button"),c.setAttribute("aria-label",`第 ${p.number} 版`),p.current)c.setAttribute("aria-current","true");let _=T("bp-vs-head"),r=document.createElement("i");r.textContent=`v${p.number}`;let x=u("",p.fresh?"当前会话尚未开始":i1(p.createdAt??p.lastActiveAt));if(x.title=x.textContent??"",_.append(r,x),p.current){let f=document.createElement("em");f.textContent="正在用",_.append(f)}else if(p.running){let f=document.createElement("em");f.className="is-run",f.textContent="在后台跑",_.append(f)}let n=document.createElement("b");n.className="bp-vs-title",n.textContent=p.fresh?o.nodeTitle||`第 ${p.number} 版`:p.title||`第 ${p.number} 版的对话`,n.title=n.textContent;let k=document.createElement("p");k.className="bp-vs-meta",k.hidden=!0,c.append(_,n,k),c.addEventListener("click",(f)=>{if(f.stopPropagation(),o.focus!==b)Sx(o,b);else if(p.fresh)cx(o)}),o.cardEls.push({el:c,card:p,index:b}),o.metaEls.set(b,k),o.stack.insertBefore(c,o.rail)}),Yk(o),Ex(o)}function rr(o){if(window.clearTimeout(o.switchTimer),!o.opened||o.closing)return;let p=o.versions[o.focus];if(!p||p.fresh)return;if(p.current||o.used===p.number)return;o.switchTimer=window.setTimeout(()=>{if(go!==o||o.closing)return;A1(o,p)},xk)}function Sx(o,p){let b=Math.max(0,Math.min(o.versions.length-1,p));if(b===o.focus){let _=o.versions[o.focus];if(_&&_.fresh)cx(o);else rr(o);return}o.focus=b,Ex(o);let c=o.versions[o.focus];if(c&&c.fresh)cx(o);else rr(o)}function Qc(o,p){Sx(o,o.focus+p)}function A1(o,p){let b=o.switchChain.catch(()=>{return}).then(async()=>{if(go!==o)return;if(o.used===p.number)return;o.msg="",bc(o);try{let c=await K("POST",`/nodes/${encodeURIComponent(o.nodeId)}/versions/switch`,{number:p.number});if(go!==o)return;if(c.status>=200&&c.status<300){o.used=p.number,o.versions=o.versions.map((r)=>({...r,current:r.number===p.number,fresh:r.number===p.number?!1:r.fresh}));let _=o.versions.findIndex((r)=>r.number===p.number);if(_>=0)o.focus=_;if(G){let r=G.nodes.map((x)=>x.id===o.nodeId?{...x,currentVersion:p.number,sessionId:p.sessionId??x.sessionId,versions:o.versions.map((n)=>({...n}))}:x);mo({...G,nodes:r})}Dk(`${o.nodeTitle} 换成了第 ${p.number} 版`),ir(o),ro()}else o.msg=`切换版本失败：${Y(c.json??{},c.status)}`,bc(o)}catch(c){o.msg=`切换版本失败：${F(c)}`,bc(o)}});return o.switchChain=b.catch(()=>{return}),b}async function cx(o){if(o.creating||o.closing)return;let p=o.versions[o.focus];if(!p||!p.fresh)return;o.creating=!0,window.clearTimeout(o.switchTimer);try{let b=await K("POST",`/nodes/${encodeURIComponent(o.nodeId)}/versions`,{});if(go!==o)return;if(b.status>=200&&b.status<300){let c=G?.nodes.find((n)=>n.id===o.nodeId),_=b.json??{},r=null,x;if(Array.isArray(_.versions))x=typeof _.currentVersion==="number"?_.currentVersion:void 0,r=W_(_.versions,x,c);else if(_.node&&Array.isArray(_.node.versions))x=typeof _.node.currentVersion==="number"?_.node.currentVersion:void 0,r=W_(_.node.versions,x,c);if(!r){let n=await K("GET",`/nodes/${encodeURIComponent(o.nodeId)}/versions`);if(n.status>=200&&n.status<300&&n.json&&Array.isArray(n.json.versions))x=typeof n.json.currentVersion==="number"?n.json.currentVersion:x,r=W_(n.json.versions,x,c)}if(r&&r.length>0){o.versions=r;let n=r.find((f)=>f.current);o.used=n?.number??null;let k=r.findIndex((f)=>f.current===!0);o.focus=k>=0?k:Math.max(0,r.findIndex((f)=>f.number===p.number))}else{o.versions=o.versions.map((k)=>k.number===p.number?{...k,fresh:!1,current:!0}:{...k,current:!1,fresh:k.fresh});let n=o.versions.findIndex((k)=>k.number===p.number);o.focus=n>=0?n:o.focus,o.used=p.number}o.msg="",ir(o),ro()}else o.msg=`新建版本失败：${Y(b.json??{},b.status)}`,bc(o)}catch(b){o.msg=`新建版本失败：${F(b)}`,bc(o)}finally{o.creating=!1}}function U1(o){if(window.clearTimeout(o.switchTimer),document.removeEventListener("keydown",g1,!0),o.root.remove(),go===o)go=null}function g1(o){let p=go;if(!p)return;if(o.key==="Escape")o.preventDefault(),o.stopPropagation(),xr();else if(o.key==="ArrowUp")o.preventDefault(),o.stopPropagation(),Qc(p,-1);else if(o.key==="ArrowDown")o.preventDefault(),o.stopPropagation(),Qc(p,1)}function xr(o=!1){let p=go;if(!p)return Promise.resolve();if(p.closing)return p.switchChain.catch(()=>{return});p.closing=!0,window.clearTimeout(p.switchTimer);let b=()=>{p.root.dataset.closing="",delete p.root.dataset.open;let _=typeof window.matchMedia==="function"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;window.setTimeout(()=>{if(go===p)U1(p)},o||_?0:260)};if(o)return b(),Promise.resolve();let c=p.versions[p.focus];if(c&&!c.fresh&&!c.current)return A1(p,c).finally(b);return p.switchChain.catch(()=>{return}).finally(b)}async function Fk(o){try{let p=await K("GET",`/nodes/${encodeURIComponent(o.nodeId)}/versions`);if(go!==o||o.closing)return;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.versions)){let b=G?.nodes.find((r)=>r.id===o.nodeId),c=typeof p.json.currentVersion==="number"?p.json.currentVersion:void 0,_=W_(p.json.versions,c,b);if(_.length>0){o.versions=_;let r=_.find((n)=>n.current);o.used=r&&!r.fresh?r.number:null;let x=_.findIndex((n)=>n.current===!0);if(o.focus=x>=0?x:0,!o.closing)ir(o),rr(o)}}}catch{}}function tk(o){if(go&&go.nodeId===o){xr();return}if(go)U1(go);let p=G?.nodes.find((A)=>A.id===o),b=Sp.get(o);if(!p||!b)return;pb();let c=Math.max(84,Xb),_=T("bp-vs"),r=T("bp-vs-dim");r.addEventListener("pointerdown",(A)=>{A.stopPropagation(),xr()});let x=T("bp-vs-stack");x.tabIndex=-1,x.setAttribute("role","dialog"),x.setAttribute("aria-modal","true"),x.setAttribute("aria-label",`${p.title} 的版本`),x.style.left=`${b.x}px`,x.style.top=`${b.y}px`,x.style.width=`${bb}px`,x.style.height=`${c}px`,x.addEventListener("pointerdown",(A)=>A.stopPropagation()),x.addEventListener("click",(A)=>A.stopPropagation());let n=T("bp-vs-rail");n.style.left=`${bb+12}px`;let k=S1(p),f=Math.max(0,k.findIndex((A)=>A.current===!0)),h={nodeId:o,nodeTitle:p.title,root:_,stack:x,rail:n,msgEl:null,versions:k,focus:f,opened:!1,closing:!1,msg:"",used:k[f]&&!k[f].fresh?k[f].number:null,creating:!1,wheelAcc:0,wheelAt:0,switchTimer:0,switchChain:Promise.resolve(),cardEls:[],metaEls:new Map};go=h,x.addEventListener("wheel",(A)=>{A.preventDefault(),A.stopPropagation();let E=performance.now();if(E-h.wheelAt<140)return;if(h.wheelAcc+=A.deltaY,Math.abs(h.wheelAcc)>=40)Qc(h,h.wheelAcc>0?1:-1),h.wheelAcc=0,h.wheelAt=E},{passive:!1}),_.append(r,x),_.addEventListener("wheel",(A)=>{A.preventDefault(),A.stopPropagation()},{passive:!1}),x.append(n),Qp.append(_),ir(h),document.addEventListener("keydown",g1,!0);try{x.focus({preventScroll:!0})}catch{x.focus()}let i=typeof requestAnimationFrame==="function"?requestAnimationFrame:(A)=>window.setTimeout(()=>A(Date.now()),16);i(()=>i(()=>{if(go!==h)return;h.opened=!0,_.dataset.open="",_.removeAttribute("data-closing"),Ex(h),rr(h)})),Fk(h)}function Ax(){if(Rp=[],nr=null,y_="",Ap)Ap.replaceChildren(),Ap.hidden=!0}function Zk(){if(Rp.length===0&&y_===""&&nr===null)return;Ax()}async function Qk(o){let p;try{p=await K("GET",`/nodes/${encodeURIComponent(o)}/pending`)}catch(b){Kc(`服务不可用：${F(b)}`);return}if(H!==o)return;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.pending))Rp=p.json.pending,nr=o,w1();else if(p.status!==404)L(`读取待办失败：${Y(p.json??{},p.status)}`,"error")}function w1(){let o=JSON.stringify(Rp);if(o===y_)return;if(y_=o,Ap.replaceChildren(),Ap.hidden=Rp.length===0,Rp.length===0)return;Ap.append(T("bp-pending-title",`待处理（${Rp.length}）`));let p=nr;for(let b of Rp)Ap.append(b.kind==="permission"?C1(b,p):$1(b,p))}function R1(o,p){return`${o??""}::${p}`}function C1(o,p){let b=T("bp-pending-card");b.dataset.pendingKind="permission",b.dataset.pendingId=o.id;let c=T("bp-pending-head");if(c.append(u("bp-pending-kind","权限请求"),u("bp-pending-action",o.action||"unknown")),b.append(c),o.message)b.append(T("bp-pending-msg",o.message));let _=Array.isArray(o.resources)?o.resources:[];if(_.length>0){let f=T("bp-pending-resources");for(let h of _)f.append(T("bp-pending-resource",String(h)));b.append(f)}let r=T("bp-pending-actions"),x=$("批准 (once)","bp-btn bp-btn-primary bp-sm");x.addEventListener("click",()=>void Dc(o,{decision:"once"},{nodeId:p}));let n=$("总是允许 (always)","bp-btn bp-sm");n.addEventListener("click",()=>void Dc(o,{decision:"always"},{nodeId:p}));let k=$("拒绝 (reject)","bp-btn bp-btn-danger bp-sm");return k.addEventListener("click",()=>void Dc(o,{decision:"reject"},{nodeId:p})),r.append(x,n,k),b.append(r),b}function uf(o){if(o===void 0||o===null)return"";if(Array.isArray(o))return o.map(String).join(",");return String(o)}function Ux(o,p){if(o.hidden)return!1;if(!Array.isArray(o.when)||o.when.length===0)return!0;for(let b of o.when){if(!b||typeof b.key!=="string")continue;let c=uf(p[b.key])===uf(b.value);if(b.op==="eq"&&!c)return!1;if(b.op==="neq"&&c)return!1}return!0}function G1(o){let p={};for(let b of o)p[b.field.key]=b.read();return p}function jk(o,p){if(o.type==="boolean")return p.checked;if(o.type==="multiselect")return Array.from(p.selectedOptions).map((c)=>c.value);return p.value}function dk(o,p,b,c){let _=T("bp-form-field");_.dataset.fieldKey=p.key;let r=p.title||p.key,x=b[p.key]!==void 0?b[p.key]:p.default;if(p.type==="external"){if(_.append(T("bp-form-label",`${r}（外部内容，无需填写）`)),p.description)_.append(T("bp-form-desc",p.description));if(typeof p.url==="string"&&p.url){let h=document.createElement("a");h.href=p.url,h.target="_blank",h.rel="noreferrer",h.textContent=p.url,h.className="bp-form-link",_.append(h)}return null}let n;if(p.type==="boolean"){let h=document.createElement("label");h.className="bp-form-check";let i=document.createElement("input");if(i.type="checkbox",i.checked=x===!0,h.append(i,u("",r)),_.append(h),p.description)_.append(T("bp-form-desc",p.description));n=i}else{let h=document.createElement("label");if(h.className="bp-form-label",h.textContent=`${r}${p.required?" *":""}`,_.append(h),p.type==="string"&&Array.isArray(p.options)&&p.options.length>0){let i=document.createElement("select");i.className="bp-input";let A=document.createElement("option");A.value="",A.textContent=p.required?"请选择…":"（不填写）",i.append(A);for(let C of p.options){let M=document.createElement("option");if(M.value=String(C.value),M.textContent=C.label||C.value,C.description)M.title=C.description;i.append(M)}let E=typeof x==="string"?x:"";if(i.value=E,i.value!==E)i.value="";n=i}else if(p.type==="multiselect"){let i=document.createElement("select");i.className="bp-input",i.multiple=!0;let A=Array.isArray(p.options)?p.options:[];i.size=Math.min(Math.max(A.length,2),5);let E=new Set(Array.isArray(x)?x.map(String):[]);for(let C of A){let M=document.createElement("option");if(M.value=String(C.value),M.textContent=C.label||C.value,C.description)M.title=C.description;M.selected=E.has(String(C.value)),i.append(M)}n=i}else if(p.type==="number"||p.type==="integer"){let i=document.createElement("input");if(i.type="number",i.className="bp-input",i.step=p.type==="integer"?"1":"any",typeof p.minimum==="number")i.min=String(p.minimum);if(typeof p.maximum==="number")i.max=String(p.maximum);i.value=typeof x==="number"||typeof x==="string"?String(x):"",n=i}else{let i=document.createElement("input");if(i.type=p.format==="email"?"email":p.format==="uri"?"url":p.format==="date"?"date":p.format==="date-time"?"datetime-local":"text",i.className="bp-input",p.placeholder)i.placeholder=p.placeholder;if(typeof p.minLength==="number")i.minLength=p.minLength;if(typeof p.maxLength==="number")i.maxLength=p.maxLength;i.value=typeof x==="string"?x:"",n=i}if(_.append(n),p.description)_.append(T("bp-form-desc",p.description))}let k;k={field:p,wrap:_,read:()=>jk(p,n)};let f=()=>{let h=J_.get(o)??{};h[p.key]=k.read(),J_.set(o,h);let i={};for(let A of c)i[A.field.key]=A.read();i[p.key]=k.read();for(let A of c)A.wrap.hidden=!Ux(A.field,i)};return n.addEventListener("input",f),n.addEventListener("change",f),c.push(k),k}function mk(o){let p={},b=G1(o);for(let c of o){let _=c.field;if(!Ux(_,b))continue;let r=_.title||_.key,x=b[_.key];if(_.type==="string"){let n=typeof x==="string"?x:x===void 0||x===null?"":String(x);if(n===""){if(_.required)return{answer:p,error:`请填写「${r}」`};continue}p[_.key]=n}else if(_.type==="number"||_.type==="integer"){let n=typeof x==="string"?x.trim():x===void 0||x===null?"":String(x);if(n===""){if(_.required)return{answer:p,error:`请填写「${r}」`};continue}let k=Number(n);if(!Number.isFinite(k))return{answer:p,error:`「${r}」必须是数字`};if(_.type==="integer"&&!Number.isInteger(k))return{answer:p,error:`「${r}」必须是整数`};p[_.key]=k}else if(_.type==="boolean")p[_.key]=x===!0;else if(_.type==="multiselect"){let n=Array.isArray(x)?x.map(String):[];if(n.length===0){if(_.required)return{answer:p,error:`请至少选择一项「${r}」`};continue}p[_.key]=n}else if(typeof x==="string"&&x!=="")p[_.key]=x;else if(_.required)return{answer:p,error:`请填写「${r}」`}}return{answer:p}}function $1(o,p){let b=o.form??{id:o.id,title:o.title??"",fields:[]},c=b.title||o.title||o.id,_=T("bp-pending-card");_.dataset.pendingKind="form",_.dataset.pendingId=o.id;let r=T("bp-pending-head");r.append(u("bp-pending-kind","表单"),u("bp-pending-action",c)),_.append(r);let x=R1(p,o.id),n=J_.get(x)??{},k=[],f=T("bp-form-fields"),h=Array.isArray(b.fields)?b.fields:[];for(let M of h){if(!M||typeof M.key!=="string"||M.hidden)continue;let z=dk(x,M,n,k);if(z)f.append(z.wrap)}if(k.length===0)f.append(T("bp-form-desc","这个表单没有可填写的字段，可直接提交。"));let i=G1(k);for(let M of k)M.wrap.hidden=!Ux(M.field,i);_.append(f);let A=T("bp-pending-actions"),E=$("提交","bp-btn bp-btn-primary bp-sm");E.addEventListener("click",()=>{let M=mk(k);if(M.error){let z=`表单「${c}」：${M.error}`;if(p&&!Eo.hidden)Xo(z);else L(z,"error");return}Dc(o,{body:{answer:M.answer}},{nodeId:p})});let C=$("取消表单","bp-btn bp-sm");return C.addEventListener("click",()=>void Dc(o,{cancel:!0},{nodeId:p})),A.append(E,C),_.append(A),_}function Wf(o,p,b){for(let c of[Ap,Eb]){if(!c)continue;for(let _ of c.querySelectorAll(".bp-pending-card")){if(_.dataset.pendingKind!==o||_.dataset.pendingId!==p)continue;for(let r of _.querySelectorAll("button, input, select"))r.disabled=b;_.classList.toggle("bp-pending-busy",b)}}}async function Dc(o,p,b={}){let c=b.nodeId!==void 0?b.nodeId:H;if(!c)return;let _=`reply:${o.kind}:${o.id}`;if(R.has(_))return;R.add(_),Wf(o.kind,o.id,!0);let r={kind:o.kind,id:o.id,...p};try{let x=await K("POST",`/nodes/${encodeURIComponent(c)}/reply`,r);if(x.status>=200&&x.status<300){if(H===c){if(Rp=Rp.filter((k)=>!(k.kind===o.kind&&k.id===o.id)),w1(),G?.nodes.find((k)=>k.id===c))hp()}if(!Eo.hidden)mb=mb.filter((n)=>!(n.nodeId===c&&n.kind===o.kind&&n.id===o.id)),Rx(),Xo(null);J_.delete(R1(c,o.id)),ro()}else{let n=`提交失败：${Y(x.json??{},x.status)}`;if(!Eo.hidden)Xo(n);else L(n,"error")}}catch(x){let n=`提交失败：${F(x)}`;if(!Eo.hidden)Xo(n);else L(n,"error")}finally{R.delete(_),Wf(o.kind,o.id,!1),B()}}function N1(o){return o.status==="running"||o.status==="waiting"||(o.pendingCount??0)>0}function gx(){if(Sb=null,Cb=null,F_="",P_=null,zo)zo.hidden=!0,zo.scrollTop=0;if(Pp)Pp.replaceChildren();if(Xp)Xp.textContent="",Xp.classList.remove("bp-placeholder-text");if($b)$b.textContent="";if(Gp)Gp.hidden=!0}function M1(){if(Sb=null,Cb=null,F_="",zo)zo.hidden=!0;if(Pp)Pp.replaceChildren();if(Xp)Xp.textContent="",Xp.classList.remove("bp-placeholder-text");if($b)$b.textContent="";if(Gp)Gp.hidden=!0}async function sk(){if(!L_||N0)return;let o=H;if(!o)return;let p=G?.nodes.find((b)=>b.id===o);if(!p||!N1(p)){if(Sb||Cb)M1();return}N0=!0;try{let b;try{b=await K("GET",`/nodes/${encodeURIComponent(o)}/live`)}catch{return}if(H!==o)return;if(b.status>=200&&b.status<300&&b.json&&typeof b.json==="object"){if(Sb=b.json,Cb=o,qk(),Sb.status==="idle"&&p.status!=="idle")ro()}}finally{N0=!1}}function qk(){let o=Sb,p=Cb;if(!o||!p||H!==p)return;let b=o.current??{text:"",reasoning:"",tools:[]},c=Array.isArray(b.tools)?b.tools:[],_=typeof b.text==="string"?b.text:"",r=typeof b.reasoning==="string"?b.reasoning:"",x=typeof o.status==="string"?o.status:"";zo.hidden=!1,B0.textContent=x==="waiting"?"实时输出（等待批准/答复）":"实时输出";let n=JSON.stringify([p,x,_,r,c.map((h)=>[h.name,h.state,h.detail??""])]);if(n===F_)return;let k=zo.scrollHeight-zo.scrollTop-zo.clientHeight<48;F_=n,Pp.hidden=c.length===0,Pp.replaceChildren();for(let h of c){let i=T("bp-liveout-tool");i.dataset.state=h.state;let A=h.name||"tool";i.textContent=`[tool] ${A} ${h.state}${h.detail?" · "+h.detail:""}`,i.title=i.textContent,Pp.append(i)}Gp.hidden=r==="",$b.textContent=r;let f=!_&&c.length===0&&!r;if(Xp.textContent=f?"等待模型输出…":_,Xp.classList.toggle("bp-placeholder-text",f),k)zo.scrollTop=zo.scrollHeight}async function Er(o){let p;try{p=await K("GET",`/nodes/${encodeURIComponent(o)}/messages`)}catch(b){Kc(`服务不可用：${F(b)}`);return}if(H!==o)return;if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.messages))zf(o,p.json.messages);else if(p.status===400&&p.json?.error==="no-session")zf(o,[]);else if(p.status!==404)L(`读取消息失败：${Y(p.json??{},p.status)}`,"error")}function zf(o,p){let b=JSON.stringify(p),c=V_===o;if(c&&b===H_)return;let _=!c||vo.scrollHeight-vo.scrollTop-vo.clientHeight<48;if(H_=b,V_=o,vo.replaceChildren(),p.length===0){vo.append(T("bp-msg-empty","还没有消息。点击「运行」让节点开始工作，或在下方发送消息。"));return}for(let r of p)vo.append(Bk(r));if(_)vo.scrollTop=vo.scrollHeight}function Bk(o){let p=o.role==="user"||o.role==="assistant"?o.role:"other",b=T(`bp-msg bp-msg-${p}`),c=T("bp-bubble"),_=typeof o.text==="string"?o.text:"",r=Array.isArray(o.tools)?o.tools:[];if(_)c.append(T("bp-msg-text",_));for(let x of r)c.append(T("bp-tool",`[tool] ${x}`));if(!_&&r.length===0)c.append(T("bp-tool","…"));return b.append(c),b}async function gc(o,p){let b=`${p}:${o}`;if(R.has(b))return;R.add(b),B();let c=G?.nodes.find((n)=>n.id===o),_=p==="run"&&c?.status==="error",r=p==="stop"?"stop":"start",x=p==="stop"?"停止":_?"重试":"启动";try{let n=await K("POST",`/nodes/${encodeURIComponent(o)}/${r}`);if(!(n.status>=200&&n.status<300))L(`${x}失败：${Y(n.json??{},n.status)}`,"error")}catch(n){L(`${x}失败：${F(n)}`,"error")}finally{R.delete(b),B(),ro()}}async function Lf(o){if(R.has("start-all")||R.has("stop-all"))return;R.add(o),B();let p=o==="start-all"?"全部启动":"全部停止";try{let b=await K("POST",`/${o}`);if(b.status>=200&&b.status<300){let _=((b.json??{}).results??[]).filter((r)=>!r.ok);if(_.length>0){let r=_[0],x=`${r.title??r.id}：${r.error??"失败"}${r.detail?" — "+r.detail:""}`;L(`${p}：${_.length} 个节点失败（${x}）`,"warn",8000)}}else L(`${p}失败：${Y(b.json??{},b.status)}`,"error")}catch(b){L(`${p}失败：${F(b)}`,"error")}finally{R.delete(o),B(),ro()}}async function Hf(){let o=H;if(!o)return;let p=pp.value.trim();if(!p){pp.focus();return}if(R.has("say"))return;R.add("say"),B();try{let b=await K("POST",`/nodes/${encodeURIComponent(o)}/say`,{text:p});if(b.status>=200&&b.status<300){if(H===o)pp.value="";await Er(o),ro()}else L(`发送失败：${Y(b.json??{},b.status)}`,"error")}catch(b){L(`发送失败：${F(b)}`,"error")}finally{R.delete("say"),B()}}function Mb(){if(ap===null)return;ap=null,window.clearTimeout(Q0),Gb.textContent="删除节点",Ob.hidden=!0,Ub.checked=!1}function P1(o){return ap!==null&&ap.nodeId===o&&Date.now()<ap.expireAt}function X1(){window.clearTimeout(Q0),Q0=window.setTimeout(()=>{let o=ap;if(!o||Date.now()<o.expireAt)return;Mb()},xx+50)}function vk(){if(!ap)return;ap.expireAt=Date.now()+xx,X1()}function lk(){let o=H;if(!o)return;if(P1(o)){let p=Ub.checked;Mb(),I1(o,p);return}ap={nodeId:o,expireAt:Date.now()+xx},X1(),Ub.checked=!1,Ob.hidden=!1,Gb.textContent="再点一次确认删除"}async function I1(o,p){let b=`del:${o}`;if(R.has(b))return;R.add(b),B();try{let c=await K("DELETE",`/nodes/${encodeURIComponent(o)}`,{deleteSession:p});if(c.status>=200&&c.status<300){let _=c.json??{};if(typeof _.sessionDeleteError==="string"&&_.sessionDeleteError)L(`节点已移入回收站，但删除 OpenCode 会话失败：${_.sessionDeleteError}`,"warn",8000);if(H===o)tc();if(ro(),!Np.hidden)mc()}else L(`删除失败：${Y(c.json??{},c.status)}`,"error")}catch(c){L(`删除失败：${F(c)}`,"error")}finally{R.delete(b),B()}}function wx(){if(_p=null,wp=null,Zp)Zp.hidden=!0,Zp.textContent=""}function zc(){if(!Zp)return;Zp.hidden=!wp,Zp.textContent=wp??""}function ek(){let o=H;if(!o)return;let p=G?.nodes.find((b)=>b.id===o);if(!p)return;Mb(),_p=o,wp=null,lo.value=p.title,Bp.value=p.prompt,hp(),B(),lo.focus()}function z0(){if(_p===null)return;_p=null,wp=null,hp(),B()}async function L0(){let o=_p;if(!o)return;let p=`edit:${o}`;if(R.has(p))return;let b=lo.value.trim();if(!b){wp="节点名称不能为空",zc(),B(),lo.focus();return}R.add(p),wp=null,zc(),B();try{let c=await K("PATCH",`/nodes/${encodeURIComponent(o)}`,{title:b,prompt:Bp.value.trim()}),_=c.json?.node;if(c.status>=200&&c.status<300&&_&&_.id===o){if(_p===o)_p=null,wp=null;if(G){let r=G.nodes.map((x)=>x.id===o?{...x,title:_.title,prompt:_.prompt}:x);mo({...G,nodes:r})}ro()}else if(_p===o)wp=`保存失败：${Y(c.json??{},c.status)}`,zc()}catch(c){if(_p===o)wp=`保存失败：${F(c)}`,zc()}finally{R.delete(p),B()}}function u1(){if(!Ab)return;Ab.textContent=`回收站 (${nx})`,Ab.title="打开回收站"}function oT(o){if(typeof o!=="number"||!Number.isFinite(o))return"";let p=new Date(o),b=(c)=>String(c).padStart(2,"0");return`${p.getFullYear()}-${b(p.getMonth()+1)}-${b(p.getDate())} ${b(p.getHours())}:${b(p.getMinutes())}:${b(p.getSeconds())}`}function pT(){Np.hidden=!1,rb(),mc()}function H0(){Np.hidden=!0}async function mc(){let o;try{o=await K("GET","/trash")}catch(p){L(`读取回收站失败：${F(p)}`,"error");return}if(!(o.status>=200&&o.status<300&&o.json&&Array.isArray(o.json.items))){L(`读取回收站失败：${Y(o.json??{},o.status)}`,"error");return}db=o.json.items,nx=db.length,u1(),rb()}function rb(){if(!Jb)return;if(Jb.replaceChildren(),db.length===0)Jb.append(T("bp-trash-empty","回收站是空的"));else for(let o of db)Jb.append(bT(o));or.disabled=so||db.length===0,Bb.disabled=so}function bT(o){let p=T("bp-trash-item");p.dataset.trashId=o.id;let b=T("bp-trash-item-head"),c=u("bp-trash-item-title",o.title);c.title=o.title,b.append(c);let _=T("bp-trash-item-meta"),r=u("",`删除时间：${oT(o.deletedAt)}`);r.title=String(o.deletedAt);let x=u("",o.sessionId?"已绑定 OpenCode 会话":"未绑定会话");if(o.sessionId)x.title=o.sessionId;_.append(r,x);let n=T("bp-trash-item-actions"),k=$("恢复","bp-btn bp-btn-primary bp-sm");k.disabled=so,k.addEventListener("click",()=>void cT(o.id));let f=$("彻底删除","bp-btn bp-btn-danger bp-sm");return f.disabled=so,f.addEventListener("click",()=>void _T(o.id)),n.append(k,f),p.append(b,_,n),p}async function cT(o){if(so)return;so=!0,rb();try{let p=await K("POST",`/trash/${encodeURIComponent(o)}/restore`);if(p.status>=200&&p.status<300)await mc(),ro();else L(`恢复失败：${Y(p.json??{},p.status)}`,"error")}catch(p){L(`恢复失败：${F(p)}`,"error")}finally{so=!1,rb()}}async function _T(o){if(so)return;let p=Bb.checked;so=!0,rb();try{let b=await K("DELETE",`/trash/${encodeURIComponent(o)}`,{deleteSession:p});if(b.status>=200&&b.status<300){let c=b.json??{};if(typeof c.sessionDeleteError==="string"&&c.sessionDeleteError)L(`节点已彻底删除，但删除 OpenCode 会话失败：${c.sessionDeleteError}`,"warn",8000);await mc(),ro()}else L(`彻底删除失败：${Y(b.json??{},b.status)}`,"error")}catch(b){L(`彻底删除失败：${F(b)}`,"error")}finally{so=!1,rb()}}async function rT(){if(so||db.length===0)return;let o=Bb.checked;so=!0,rb();try{let p=await K("POST","/trash/empty",{deleteSession:o});if(p.status>=200&&p.status<300){let b=p.json??{},c=Array.isArray(b.sessionDeleteErrors)?b.sessionDeleteErrors.length:0;if(c>0)L(`回收站已清空：移除 ${b.removed??0} 个节点，删除 ${b.sessionsDeleted??0} 个会话，${c} 个会话删除失败`,"warn",8000);await mc(),ro()}else L(`清空回收站失败：${Y(p.json??{},p.status)}`,"error")}catch(p){L(`清空回收站失败：${F(p)}`,"error")}finally{so=!1,rb()}}function xT(){if(!wb)return;wb.textContent=`收件箱 (${mf+sf})`,wb.title="打开收件箱（待处理的权限/表单与节点收件）"}function Xo(o){if(!vb)return;vb.textContent=o??"",vb.hidden=!o}function nT(){Xo(null),Eo.hidden=!1,Rx(),Cx(),W1()}function V0(){Eo.hidden=!0,Xo(null)}async function W1(){if(R0)return;R0=!0;try{let[o,p]=await Promise.allSettled([K("GET","/inbox"),K("GET","/receipts")]),b=!1;if(o.status==="rejected"){let c=`读取收件箱失败：${F(o.reason)}`;if(!Eo.hidden)Xo(c);else L(c,"error")}else{let c=o.value;if(c.status>=200&&c.status<300&&c.json&&Array.isArray(c.json.items))mb=c.json.items,Rx(),b=!0;else{let _=`读取收件箱失败：${Y(c.json??{},c.status)}`;if(!Eo.hidden)Xo(_);else L(_,"error")}}if(p.status==="rejected"){let c=`读取节点收件失败：${F(p.reason)}`;if(!Eo.hidden)Xo(c)}else{let c=p.value;if(c.status>=200&&c.status<300&&c.json&&Array.isArray(c.json.receipts))hb=c.json.receipts,Cx();else if(b||!Eo.hidden){let _=`读取节点收件失败：${Y(c.json??{},c.status)}`;if(!Eo.hidden)Xo(_)}}}finally{R0=!1}}function Rx(){if(!Eb)return;let o=JSON.stringify(mb);if(o===Rf)return;if(Rf=o,Eb.replaceChildren(),mb.length===0){Eb.append(T("bp-inbox-empty","收件箱是空的"));return}for(let p of mb)Eb.append(fT(p))}function fT(o){let p=T("bp-inbox-item");p.dataset.inboxNodeId=o.nodeId;let b=T("bp-inbox-item-head"),c=u("bp-inbox-item-title",o.nodeTitle||o.nodeId);return c.title=o.nodeTitle||o.nodeId,b.append(c),p.append(b),p.append(o.kind==="permission"?C1(o,o.nodeId):$1(o,o.nodeId)),p}function aT(o){let p=o.numberLabel??(typeof o.nodeNumber==="number"&&o.nodeNumber>0?`N${o.nodeNumber}`:""),b=o.nodeTitle?`「${o.nodeTitle}」`:"";return`${p}${b}`.trim()||o.nodeId}function Cx(){if(!Yb)return;let o=JSON.stringify(hb);if(o===Cf)return;if(Cf=o,pr)pr.textContent=`节点收件（${hb.length}）`;if(Yb.replaceChildren(),hb.length===0){Yb.append(T("bp-inbox-empty","没有待收件的节点消息"));return}for(let p of hb)Yb.append(kT(p))}function kT(o){let p=T("bp-receipt-item");p.dataset.receiptId=o.id,p.dataset.kind=o.kind;let b=T("bp-inbox-item-head"),c=aT(o),_=u("bp-receipt-tag",o.kind==="answer"?"答":"定");_.title=o.kind==="answer"?"它在问你，等你回复":"它在等你知晓/确认";let r=u("bp-inbox-item-title",c);r.title=c,b.append(_,r);let x=T("bp-receipt-text",o.text||"（没有文本）");if(o.kind==="answer")x.classList.add("bp-receipt-question");x.title=o.text||"",p.append(b,x);let n=R.has(`receipt:${o.id}`);if(o.kind==="answer"){let k=T("bp-receipt-actions"),f=document.createElement("textarea");f.className="bp-textarea bp-receipt-input",f.rows=1,f.placeholder="回复它…（Ctrl+Enter 发送）",f.setAttribute("aria-label",`回复 ${c}`),f.value=$_.get(o.id)??"";let h=$("回复","bp-btn bp-btn-primary bp-sm"),i=()=>{h.disabled=!f.value.trim()||R.has(`receipt:${o.id}`)};f.addEventListener("input",()=>{$_.set(o.id,f.value),i()});let A=()=>{if(h.disabled)return;TT(o,f,h)};h.addEventListener("click",A),f.addEventListener("keydown",(C)=>{if(C.key==="Enter"&&(C.ctrlKey||C.metaKey))C.preventDefault(),A()});let E=T("bp-receipt-quick");for(let C of qa){let M=$(C,"bp-btn bp-sm bp-receipt-quick-btn");M.title=`把「${C}」填入回复框，可修改后再点「回复」`,M.addEventListener("click",()=>{f.value=C,$_.set(o.id,C),f.focus();let z=f.value.length;try{f.setSelectionRange(z,z)}catch{}i()}),E.append(M)}i(),k.append(f,h),p.append(E,k)}else{let k=T("bp-receipt-actions"),f=$("知道了","bp-btn bp-sm");f.disabled=n,f.addEventListener("click",()=>void hT(o,f)),k.append(f),p.append(k)}return p}function z1(o){hb=hb.filter((p)=>p.id!==o),$_.delete(o),Cx()}async function TT(o,p,b){let c=p.value.trim();if(!c)return;let _=`receipt:${o.id}`;if(R.has(_))return;R.add(_),b.disabled=!0;try{let r=await K("POST",`/nodes/${encodeURIComponent(o.nodeId)}/receipts/reply`,{text:c});if(r.status>=200&&r.status<300)z1(o.id),Xo(null),ro();else Xo(`回复失败：${Y(r.json??{},r.status)}`),b.disabled=!1}catch(r){Xo(`回复失败：${F(r)}`),b.disabled=!1}finally{R.delete(_)}}async function hT(o,p){let b=`receipt:${o.id}`;if(R.has(b))return;R.add(b),p.disabled=!0;try{let c=await K("POST",`/nodes/${encodeURIComponent(o.nodeId)}/receipts/ack`);if(c.status>=200&&c.status<300)z1(o.id),Xo(null),ro();else Xo(`确认失败：${Y(c.json??{},c.status)}`),p.disabled=!1}catch(c){Xo(`确认失败：${F(c)}`),p.disabled=!1}finally{R.delete(b)}}function Gx(o){return o.label??`F${o.number}`}function L1(){if(!Rb)return;Rb.textContent=`方案 (${cb.length})`,Rb.title="打开待确认方案（提案节点提出的新建 / 修改 / 删除）"}function jp(o){if(!lb)return;lb.textContent=o??"",lb.hidden=!o}function Vf(){jp(null),Vo.hidden=!1,Tp(),Sr(!0)}function K0(){Vo.hidden=!0,jp(null)}async function Sr(o=!1){if(C0)return;C0=!0;try{let p=await K("GET","/proposals");if(p.status>=200&&p.status<300&&p.json&&Array.isArray(p.json.proposals))H1(p.json.proposals);else if(!Vo.hidden)jp(`读取方案失败：${Y(p.json??{},p.status)}`)}catch(p){if(!Vo.hidden)jp(`读取方案失败：${F(p)}`)}finally{C0=!1}}function H1(o){let p=new Set(o.map((c)=>c.id));for(let c of[...mp.keys()])if(!p.has(c))mp.delete(c);let b=JSON.stringify(o);if(b===Y_)return;if(Y_=b,cb=o,L1(),Vo&&!Vo.hidden)Tp();if(G)kx(kr())}function Tp(){if(!Fb)return;if(Fb.replaceChildren(),cb.length===0){Fb.append(T("bp-inbox-empty","没有待确认的方案"));return}for(let o of cb)Fb.append(iT(o))}function Kf(o,p){if(!p)return"";let b=o.items.find((r)=>r.key===p);if(b)return`${b.kind==="new"?"方案项":"节点"} ${b.key}${b.name?`「${b.name}」`:""}`;let c=ax(p),_=c!==null?(G?.nodes??[]).find((r)=>r.number===c):void 0;return _?`${_.numberLabel??`N${_.number??0}`}「${_.title}」`:p}function Df(o){return`${o.numberLabel??(o.nodeNumber!==void 0?`N${o.nodeNumber}`:"")}「${o.name??o.targetTitle??""}」`.trim()}function OT(o){let p=T("bp-proposal-items");for(let b of o.items??[]){let c=T("bp-proposal-item");c.dataset.kind=b.kind;let _=T("bp-proposal-item-main");if(b.kind==="new"){let r=b.after?` · 接在 ${Kf(o,b.after)}`:" · 接在提案节点下";_.append(u("bp-proposal-kind","新建"),u("bp-proposal-item-name",Df(b)),u("bp-agent-badge",`[${b.type??wo}]`)),c.append(_,T("bp-proposal-item-sub",`${(b.description??"").trim()||"（无描述）"}${r}`))}else if(b.kind==="edit"){let r=b.targetTitle??b.name??"",x=b.after?` · 改接在 ${Kf(o,b.after)}`:"";_.append(u("bp-proposal-kind","修改"),u("bp-proposal-item-name",`${b.numberLabel??""}「${r}」 →「${b.name??""}」`),u("bp-agent-badge",`[${b.type??wo}]`)),c.append(_,T("bp-proposal-item-sub",`${(b.description??"").trim()||"（无描述）"}${x}`))}else _.append(u("bp-proposal-kind","删除"),u("bp-proposal-item-name",Df({...b,name:b.targetTitle??b.name}))),c.append(_);p.append(c)}return p}function iT(o){let p=T("bp-proposal-card");p.dataset.proposalId=o.id;let b=T("bp-proposal-head"),c=o.proposerNumber!==void 0?`N${o.proposerNumber}「${o.proposerTitle??""}」`:o.proposerTitle??o.proposerNodeId,_=T("bp-proposal-title",`方案 ${Gx(o)} · 由 ${c} 提出`);_.title=_.textContent??"",b.append(_),p.append(b);let r=mp.get(o.id);if(r){if(p.append(gT(o,r)),r.error)p.append(T("bp-proposal-error",r.error));return p}let x=T("bp-proposal-actions"),n=R.has(`proposal:${o.id}`),k=$("编辑","bp-btn bp-sm");k.disabled=n,k.title="改名字/简介/类型/接在谁后面，撤掉某项，或添加新节点",k.addEventListener("click",()=>ET(o));let f=$("确认","bp-btn bp-btn-primary bp-sm");f.disabled=n,f.addEventListener("click",()=>void Jf(o,"confirm"));let h=$("拒绝","bp-btn bp-btn-danger bp-sm");return h.disabled=n,h.addEventListener("click",()=>void Jf(o,"reject")),x.append(k,f,h),p.append(x),p.append(OT(o)),p}function ET(o){let p={items:(o.items??[]).map((b)=>({key:b.key,kind:b.kind,...b.nodeId?{nodeId:b.nodeId}:{},...b.nodeNumber!==void 0?{nodeNumber:b.nodeNumber}:{},name:b.kind==="delete"?b.targetTitle??b.name??"":b.name??"",type:b.type??"",description:b.description??"",after:b.after??""})),error:null,busy:!1};mp.set(o.id,p),jp(null),Tp()}function ST(o){mp.delete(o),jp(null),Tp()}function AT(o){let p=new Set(o.map((b)=>b.key));for(let b=1;;b+=1){let c=`n${b}`;if(!p.has(c))return c}}function UT(o){let p=mp.get(o);if(!p||p.busy)return;let b=Array.isArray(Z)&&Z.length>0?Z[0].id:wo;p.items.push({key:AT(p.items),kind:"new",name:"",type:b,description:"",after:""}),p.error=null,Tp()}function yf(o,p){let b=mp.get(o);if(!b||b.busy)return;let[c]=b.items.splice(p,1);if(c&&c.kind==="new"){for(let _ of b.items)if(_.after===c.key)_.after=""}b.error=null,Tp()}function gT(o,p){let b=T("bp-proposal-editor"),c=p.items,_=c.filter((E)=>E.kind==="new").map((E)=>E.key),r=(G?.nodes??[]).filter((E)=>!o.directory||(E.directory??dp)===o.directory),x=p.items.length!==(o.items??[]).length,n=T("bp-proposal-editor-head");n.append(T("bp-proposal-hint","可改名字、简介、类型、接在谁后面；「撤除」删掉这一项；保存后生效（方案仍待确认）。"));let k=T("bp-proposal-actions"),f=$(p.busy?"保存中…":"保存方案","bp-btn bp-btn-primary bp-sm");f.disabled=p.busy,f.addEventListener("click",()=>void RT(o,p));let h=$("取消","bp-btn bp-sm");if(h.disabled=p.busy,h.addEventListener("click",()=>ST(o.id)),k.append(f,h),n.append(k),b.append(n),c.length===0)b.append(T("bp-inbox-empty","方案里没有项了，添加一个或取消编辑"));c.forEach((E,C)=>{let M=T("bp-proposal-edit-item");M.dataset.kind=E.kind;let z=T("bp-proposal-item-main"),Q=E.kind==="new"?"新建":E.kind==="edit"?"修改":"删除";if(z.append(u("bp-proposal-kind",Q)),E.kind==="delete"){z.append(u("bp-proposal-item-name",`${E.nodeNumber!==void 0?`N${E.nodeNumber} `:""}「${E.name}」`));let V=$("撤除","bp-btn bp-btn-danger bp-sm");V.disabled=p.busy,V.addEventListener("click",()=>yf(o.id,C)),z.append(V),M.append(z),b.append(M);return}if(E.kind==="edit"&&E.nodeNumber!==void 0)z.append(u("bp-proposal-item-name",`N${E.nodeNumber}`));else if(E.kind==="new"&&E.key)z.append(u("bp-proposal-item-key",`方案项 ${E.key}`));let l=$("撤除","bp-btn bp-btn-danger bp-sm");l.disabled=p.busy,l.title="从方案里撤掉这一项",l.addEventListener("click",()=>yf(o.id,C)),z.append(l),M.append(z);let D=T("bp-proposal-edit-grid"),J=document.createElement("input");J.type="text",J.className="bp-input",J.placeholder="名字",J.value=E.name,J.disabled=p.busy,J.setAttribute("aria-label","名字"),J.addEventListener("input",()=>{E.name=J.value}),D.append(Oo("名字",J));let m=document.createElement("select");m.className="bp-input",m.disabled=p.busy,m.setAttribute("aria-label","类型");let Ro=[...Array.isArray(Z)?Z:[]];if(E.type&&!Ro.some((V)=>V.id===E.type))Ro.unshift({id:E.type,name:E.type});if(Ro.length===0)Ro.push({id:E.type||wo,name:E.type||wo});for(let V of Ro){let t=document.createElement("option");t.value=V.id,t.textContent=dc(V),m.append(t)}m.value=E.type||Ro[0].id,E.type=m.value,m.addEventListener("change",()=>{E.type=m.value}),D.append(Oo("类型",m));let ao=document.createElement("input");ao.type="text",ao.className="bp-input",ao.placeholder="简介（不超过 25 字）",ao.value=E.description,ao.disabled=p.busy,ao.setAttribute("aria-label","简介"),ao.addEventListener("input",()=>{E.description=ao.value}),D.append(Oo("简介",ao));let s=document.createElement("select");s.className="bp-input",s.disabled=p.busy,s.setAttribute("aria-label","接在谁后面");let So=document.createElement("option");So.value="",So.textContent=E.kind==="edit"?"不改父节点":"接在提案节点下（默认）",s.append(So);for(let V of _){if(V===E.key)continue;let t=c.find((g)=>g.key===V),w=document.createElement("option");w.value=V,w.textContent=`方案项 ${V}${t?.name?`「${t.name}」`:""}`,s.append(w)}for(let V of r){if(E.kind==="edit"&&V.id===E.nodeId)continue;let t=V.numberLabel??(typeof V.number==="number"?`N${V.number}`:V.id),w=document.createElement("option");w.value=t,w.textContent=`${t}「${V.title}」`,s.append(w)}if(E.after&&![...s.options].some((V)=>V.value===E.after)){let V=document.createElement("option");V.value=E.after;let t=ax(E.after),w=t!==null?r.find((g)=>g.number===t):r.find((g)=>g.id===E.after);V.textContent=w?`${w.numberLabel??`N${w.number??0}`}「${w.title}」`:E.after,s.append(V)}s.value=E.after,s.addEventListener("change",()=>{E.after=s.value}),D.append(Oo(E.kind==="edit"?"改接在":"接在",s)),M.append(D),b.append(M)});let i=$("+ 添加节点项","bp-btn bp-sm");i.disabled=p.busy,i.addEventListener("click",()=>UT(o.id));let A=T("bp-proposal-actions");if(A.append(i),x)A.append(u("bp-proposal-dirty","有改动未保存"));return b.append(A),b}function wT(o){return o.items.map((p)=>{let b={key:p.key,kind:p.kind};if(p.nodeId)b.nodeId=p.nodeId;if(p.nodeNumber!==void 0)b.nodeNumber=p.nodeNumber;if(p.kind==="delete")return b;if(b.name=p.name.trim(),b.type=p.type,b.description=p.description.trim(),p.after)b.after=p.after;return b})}async function RT(o,p){if(p.busy)return;p.busy=!0,p.error=null,Tp();try{let b=await K("PATCH",`/proposals/${encodeURIComponent(o.id)}`,{items:wT(p)});if(b.status>=200&&b.status<300&&b.json?.ok===!0&&b.json.proposal){mp.delete(o.id);let c=b.json.proposal;Y_="",H1(cb.map((_)=>_.id===o.id?c:_)),L(`方案 ${Gx(c)} 已保存`,"ok",3000),Sr(!0),ro()}else p.busy=!1,p.error=`保存失败：${Y(b.json??{},b.status)}`,Tp()}catch(b){p.busy=!1,p.error=`保存失败：${F(b)}`,Tp()}}async function Jf(o,p){let b=`proposal:${o.id}`;if(R.has(b))return;R.add(b),mp.delete(o.id),jp(null),Tp();let c=p==="confirm"?"确认":"拒绝";try{let _=await K("POST",`/proposals/${encodeURIComponent(o.id)}/${p}`);if(_.status>=200&&_.status<300&&_.json?.ok===!0){let r=Array.isArray(_.json.created)?_.json.created.length:0,x=Array.isArray(_.json.updated)?_.json.updated.length:0,n=Array.isArray(_.json.deleted)?_.json.deleted.length:0,k=p==="confirm"?`（新建 ${r} · 修改 ${x} · 删除 ${n}）`:"";if(L(`方案 ${Gx(o)} 已${c}${k}`,"ok",5000),cb=cb.filter((f)=>f.id!==o.id),Y_="",L1(),!Vo.hidden)Tp();if(G)kx(kr());Sr(!0),Or(!0),ro()}else jp(`${c}失败：${Y(_.json??{},_.status)}`)}catch(_){jp(`${c}失败：${F(_)}`)}finally{if(R.delete(b),!Vo.hidden)Tp()}}var _x=20;function V1(o){let p=o&&typeof o==="object"?o:{},b=p.defaultModel&&typeof p.defaultModel==="object"?p.defaultModel:null,c=Array.isArray(p.templates)?p.templates:[];return{defaultAgent:typeof p.defaultAgent==="string"&&p.defaultAgent?p.defaultAgent:wo,defaultModel:b&&typeof b.providerID==="string"&&typeof b.id==="string"?{providerID:b.providerID,id:b.id,...b.variant?{variant:b.variant}:{}}:null,templates:c.filter((_)=>_&&typeof _.name==="string"&&typeof _.prompt==="string").map((_)=>({name:_.name,prompt:_.prompt}))}}function $x(o=!1){if(Ac)return Ac;if(Up&&!o)return Promise.resolve();return Ac=(async()=>{try{let p=await K("GET","/settings");if(p.status>=200&&p.status<300&&p.json&&p.json.settings&&typeof p.json.settings==="object")Up=V1(p.json.settings)}catch{}finally{Ac=null}})(),Ac}function Qb(){if(!pc)return;pc.hidden=!lp,pc.textContent=lp??""}function Pb(){if(!fp)return;let o=fp.querySelectorAll(".bp-template-row").length;br.disabled=op||o>=_x,Yc.disabled=op,Yc.textContent=op?"保存中…":"保存",tb.disabled=op;for(let p of fp.querySelectorAll("input, textarea, button"))p.disabled=op;fp.classList.toggle("bp-pending-busy",op)}function K1(o){bp.replaceChildren();let p=Array.isArray(Z)?Z:null;if(p&&p.length>0){bp.disabled=!1;for(let b of p){let c=document.createElement("option");c.value=b.id,c.textContent=dc(b),c.title=`节点类型（OpenCode agent）：${b.id}`,bp.append(c)}}else bp.disabled=!0;if(!p||!p.some((b)=>b.id===o)){let b=document.createElement("option");b.value=o,b.textContent=kp!==null&&!p?`${o}（列表加载失败）`:o,bp.append(b)}bp.value=o}function D1(o){No.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="跟随 OpenCode（不设置）",No.append(p);let b=Array.isArray(ho)?ho:null;if(b){No.disabled=!1;for(let _ of b){let r=document.createElement("option");r.value=_c(_),r.textContent=hx(_),r.title=`${_.providerID}/${_.id}`,No.append(r)}}else No.disabled=!0,p.textContent=Mp!==null?"模型列表加载失败":"加载模型列表中…";let c=o?_c(o):"";if(o&&!_b(o)){let _=document.createElement("option");if(_.value=c,_.textContent=`${o.providerID} / ${o.id}`,Array.isArray(ho))_.title="这个模型不在当前列表里，新建节点时会回落到 OpenCode 默认模型";No.append(_)}if(No.value=c,No.value!==c)No.value="";y1(o?.variant??"")}function y1(o=""){let p=xb(No.value),b=_b(p),c=b&&Array.isArray(b.variants)?b.variants:[];cp.replaceChildren();let _=document.createElement("option");_.value="",_.textContent="默认",cp.append(_);for(let r of c){let x=document.createElement("option");x.value=r.id,x.textContent=r.id,cp.append(x)}if(o&&!c.some((r)=>r.id===o)){let r=document.createElement("option");r.value=o,r.textContent=o,cp.append(r)}cp.value=o,cp.disabled=!p||!b||c.length===0&&!o}function J1(){let o=xb(No.value);if(!o)return null;let p=cp.value||void 0;return p?{...o,variant:p}:o}function Y1(){K1(bp.value||ix()),D1(J1())}function F1(o="",p=""){let b=T("bp-template-row"),c=T("bp-template-row-head"),_=document.createElement("input");_.type="text",_.className="bp-input bp-template-name",_.placeholder="模板名称",_.maxLength=80,_.autocomplete="off",_.value=o,_.setAttribute("aria-label","模板名称");let r=$("删除","bp-btn bp-btn-danger bp-sm");r.title="删除这条模板（保存后生效）",r.addEventListener("click",()=>{b.remove(),Pb()}),c.append(_,r);let x=document.createElement("textarea");return x.className="bp-textarea bp-template-prompt",x.rows=3,x.placeholder="模板内容：选中后原样填入新节点的「任务描述」，仍可修改",x.value=p,x.setAttribute("aria-label","模板内容"),b.append(c,x),b}function CT(){fp.querySelector(".bp-trash-empty")?.remove();let o=F1();fp.append(o),Pb(),o.querySelector(".bp-template-name")?.focus()}function GT(){let o=Up??{defaultAgent:wo,defaultModel:null,templates:[]};if(K1(o.defaultAgent),D1(o.defaultModel),fp.replaceChildren(),o.templates.length===0)fp.append(T("bp-trash-empty","还没有模板。点「添加模板」新建一条。"));else for(let p of o.templates)fp.append(F1(p.name,p.prompt));Pb()}async function $T(){if(lp=null,Qb(),Qo.hidden=!1,op=!0,Pb(),await $x(!0),op=!1,Qo.hidden)return;if(!Up){lp="读取设置失败：服务不可用",Qb(),Pb();return}if(GT(),!yp||Mp!==null)jc(!0);if(!Cp||kp!==null)xc(!0)}function D0(){if(op)return;Qo.hidden=!0}function NT(){let o=[];for(let p of fp.querySelectorAll(".bp-template-row")){let b=(p.querySelector(".bp-template-name")?.value??"").trim(),c=p.querySelector(".bp-template-prompt")?.value??"";o.push({name:b,prompt:c})}return{defaultAgent:bp.value||ix(),defaultModel:J1(),templates:o}}async function MT(){if(op)return;let o=NT(),p=o.templates.filter((b)=>b.name||b.prompt.trim());if(p.length>_x){lp=`模板最多 ${_x} 条（当前 ${p.length} 条）`,Qb();return}op=!0,lp=null,Qb(),Pb();try{let b=await K("PATCH","/settings",{defaultAgent:o.defaultAgent,defaultModel:o.defaultModel,templates:p});if(b.status>=200&&b.status<300&&b.json?.settings&&typeof b.json.settings==="object"){Up=V1(b.json.settings),Qo.hidden=!0,L("设置已保存","ok",3000);return}lp=`保存失败：${Y(b.json??{},b.status)}`,Qb()}catch(b){lp=`保存失败：${F(b)}`,Qb()}finally{op=!1,Pb()}}function PT(){let o=[];for(let b of Array.isArray(up)?up:[])if(b.directory&&!o.includes(b.directory))o.push(b.directory);for(let b of G?.nodes??[]){let c=b.directory??dp;if(c&&!o.includes(c))o.push(c)}let p=Do||dp;if(!o.includes(p))o.push(p);if(Uo&&!o.includes(Uo))o.push(Uo);return o}function XT(){let o=PT();Lo.replaceChildren();for(let b of o){let c=document.createElement("option");c.value=b,c.textContent=`${Tr(b)} — ${b}`,c.title=b,Lo.append(c)}let p=b1(o);if(Lo.value=p,Lo.value!==p)Lo.value=o[0]??"";ep=Lo.value}function $p(o,p="ok"){if(!vp)return;if(vp.hidden=!o,vp.textContent=o??"",o)vp.dataset.kind=p;else delete vp.dataset.kind}function rc(o){ar=o,Lo.disabled=o,yo.disabled=o,Fc.disabled=o,Zb.disabled=o,Fc.textContent=o?"保存中…":"保存"}async function t1(o){ep=o,yc=null,yo.value="",$p(null);let p;try{p=await K("GET",`/project-memory?directory=${encodeURIComponent(o)}`)}catch(b){if(ep===o)$p(`读取失败：${F(b)}`,"error");return}if(jo.hidden||ep!==o||yc!==null)return;if(p.status>=200&&p.status<300&&p.json&&typeof p.json.content==="string"){if(yo.value=p.json.content,p.json.exists!==!0)$p("该项目还没有项目记忆；写好内容后点「保存」即可创建。","ok")}else $p(`读取失败：${Y(p.json??{},p.status)}`,"error")}async function IT(){if(jo.hidden===!1)return;if(jo.hidden=!1,ep="",XT(),rc(!0),await t1(Lo.value),!jo.hidden)rc(!1),window.setTimeout(()=>yo.focus(),0);Or(!0)}async function uT(o){if(!o||o===ep||ar)return;rc(!0);try{await t1(o)}finally{if(!jo.hidden)rc(!1)}}async function WT(){if(ar)return;let o=Lo.value||ep;if(!o){$p("没有可保存的项目目录","error");return}let p=yo.value;rc(!0),$p(null);try{let b=await K("PUT","/project-memory",{directory:o,content:p});if(b.status>=200&&b.status<300&&b.json?.ok===!0)yc=null,ep=o,$p("已保存（节点下次开场会自动带上）","ok");else $p(`保存失败：${Y(b.json??{},b.status)}`,"error")}catch(b){$p(`保存失败：${F(b)}`,"error")}finally{rc(!1)}}function y0(){if(ar)return;jo.hidden=!0,yc=null}async function zT(o,p){try{let b=await K("GET",`/project-memory?directory=${encodeURIComponent(o)}`);if(b.status<200||b.status>=300||!b.json||typeof b.json.content!=="string"){L(`节点已创建；项目 brief 读取失败：${Y(b.json??{},b.status)}`,"warn",6000);return}if(b.json.exists===!0&&String(b.json.content).trim()!==""){L("节点已创建；该项目已有项目记忆，brief 未覆盖（可在「项目 brief」里编辑）","warn",6000);return}let c=await K("PUT","/project-memory",{directory:o,content:p});if(c.status>=200&&c.status<300&&c.json?.ok===!0)L("节点已创建，项目 brief 已写入","ok",4000);else L(`节点已创建；项目 brief 写入失败：${Y(c.json??{},c.status)}`,"warn",6000)}catch(b){L(`节点已创建；项目 brief 写入失败：${F(b)}`,"warn",6000)}}function Yf(){np.replaceChildren();let o=document.createElement("option");o.value="",o.textContent="不使用模板",np.append(o);let p=Up?.templates??[];for(let b=0;b<p.length;b+=1){let c=document.createElement("option");c.value=String(b),c.textContent=p[b].name,c.title=p[b].prompt,np.append(c)}np.disabled=p.length===0,np.value=""}function LT(){let o=Up?.templates?.[Number(np.value)];if(!o)return;Jp.value=o.prompt}function Ff(o){if(!o)return;if(![...Mo.options].some((p)=>p.value===o)){let p=document.createElement("option");p.value=o,p.textContent=`${Tr(o)} — ${o}`,p.title=o,Mo.append(p)}Mo.value=o}function J0(o={}){Z1(),eo.value="",Jp.value="",Kp.value="",Vc.textContent="新建节点",ib.hidden=!0,ib.textContent="",c1();let p=typeof o.parentId==="string"&&o.parentId?o.parentId:"",b=p?G?.nodes.find((c)=>c.id===p):void 0;if(b){let c=b.directory??dp;Ff(c);let _=`${ef(b)}「${b.title}」`;Vc.textContent=`新建节点 · 接在 ${_} 后面`,ib.textContent=`接在 ${_} 后面`,ib.hidden=!1}else if(o.directory)Ff(o.directory);if(HT(),Ip.value=b?b.id:"",Ip.value!==(b?b.id:""))Ip.value="";if(Yf(),Pf(),If(),Zo.hidden=!1,window.setTimeout(()=>eo.focus(),0),!yp||Mp!==null)jc(!0);if(!Cp||kp!==null)xc(!0);if(!Up)$x().then(()=>{if(Zo.hidden)return;if(Zc===null)If();if(Nb.key===""&&Nb.variant==="")Pf();if(np.value==="")Yf()})}function z_(){Zo.hidden=!0}function Z1(){gb.hidden=!0,gb.textContent=""}function Y0(o){gb.hidden=!1,gb.textContent=o}function HT(){let o=[...G?.nodes??[]].sort((c,_)=>c.createdAt-_.createdAt);Ip.replaceChildren();let p=document.createElement("option");p.value="",p.textContent="无（独立节点）",Ip.append(p);let{placed:b}=fx(o);for(let c of o){let _=document.createElement("option");_.value=c.id;let r=b.get(c.id)?.depth??0;_.textContent=`${"  ".repeat(r)}${r>0?"↳ ":""}${c.title}`,Ip.append(_)}}async function F0(){if(R.has("create"))return;let o=eo.value.trim();if(!o){Y0("请填写节点名称"),eo.focus();return}Z1(),R.add("create"),Jc.disabled=!0;try{let p={title:o,prompt:Jp.value.trim(),parentId:Ip.value||null,directory:Mo.value||Do||dp},b=uk();if(b)p.agent=b;let c=Nk();if(c)p.model=c;let _=await K("POST","/nodes",p),r=_.json&&_.json.node&&typeof _.json.node.id==="string"?_.json.node.id:null,x=Kp.value.trim();if(_.status>=200&&_.status<300&&r){z_();let n=_.json.node,k=G?.nodes??[],f=k.some((h)=>h.id===r)?k:[...k,{...n,status:n.status??"idle"}];if(mo({nodes:f,liveCount:G?.liveCount??0}),bx(r),ro(),x)zT(String(p.directory??""),x)}else Y0(`创建失败：${Y(_.json??{},_.status)}`)}catch(p){Y0(`创建失败：${F(p)}`)}finally{R.delete("create"),Jc.disabled=!1}}fk();})();
