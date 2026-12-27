// Still Rolling · 胶卷馆 — © 2026 Sia-Archer | https://github.com/Sia-Archer | 仅限个人非商业使用，保留署名、来源和 LICENSE。
// Film Cabinet | Web Component, no network API, persistence or framework.
(() => {
'use strict'
const W=390,H=844, PI=Math.PI, clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x))
const mix=(a,b,t)=>a+(b-a)*t, smooth=x=>x*x*(3-2*x)
const phase=(x,a,b)=>smooth(clamp((x-a)/(b-a)))
const pad=(n,width=2)=>String(n).padStart(width,'0')
const serif='Georgia,"Songti SC","Noto Serif CJK SC",serif'
const mono='Menlo,Consolas,monospace', sans='"Helvetica Neue",Arial,"PingFang SC",sans-serif'
const ivory='#f5f2eb', grey='#aaa8a4'
function surface(w,h,scale=1){
 const canvas=document.createElement('canvas')
 canvas.width=w*scale;canvas.height=h*scale
 const c=canvas.getContext('2d');c.scale(scale,scale);return c
}
function rect(c,x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
function oval(c,x,y,w,h,f){
 c.fillStyle=f;c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI);c.fill()
}
function grad(c,x,y,X,Y,...colors){
 const g=c.createLinearGradient(x,y,X,Y)
 colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g
}
function print(c,t,x,y,size,font=sans,align='center',color=ivory,max=350,weight='',space=0){
 if(t==null||t==='')return
 c.save();c.fillStyle=color;c.font=weight+' '+size+'px '+font
 if('letterSpacing' in c)c.letterSpacing=space+'px'
 c.textAlign=align;c.textBaseline='middle';c.fillText(t,x,y,max);c.restore()
}
function line(c,x,y,X,Y,color='#ffffff55',w=.65){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
}
function glow(c,x,y,r,alpha){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,'rgba(243,235,222,'+alpha+')');g.addColorStop(1,'rgba(215,211,210,0)')
 rect(c,x-r,y-r,2*r,2*r,g)
}
// Label-free original artwork. Only text is typeset by the host.
const baseURL = new URL('.',document.currentScript?.src||document.baseURI)
const skins = ['Lake','Fir','coffee','Trail','forest']
const tones = ['#aecbdb','#b33f36','#e4b555','#f5ebd7','#c4c4b1']
const inks = ['#192932','#ffedd1','#251e18','#24354c','#152921']
const artSources = null
function loadRolls(){
 return Object.fromEntries([...skins.map(n=>'Cassette-'+n),'Leader'].map(key=>{
  const im=new Image();im.src=artSources?.[key]||new URL('assets/'+key+'.png',baseURL).href
  return [key,im]
 }))
}
function cartridge(roll,i,name,art){
 const g=surface(300,300,2)
 const skin=skins.includes(roll.skin)?skins.indexOf(roll.skin):i%skins.length
 const img=art['Cassette-'+skins[skin]]
 if(!img?.naturalWidth||!art.Leader.naturalWidth)return null
 const ink=inks[skin],tint=tones[skin]
 g.drawImage(img,0,0,300,300)
 const title=roll.title||'Cinéma',n=Array.from(title)
 const split=n.length>6?Math.min(8,Math.ceil(n.length/2)):n.length
 const [first,second]=roll.label||[n.slice(0,split).join(''),n.slice(split,split+8).join('')||'Cinéma']
 print(g,name.toUpperCase(),97,94,10,sans,'center',tint,112,'bold',1.2)
 print(g,first,31,129,Math.min(41,168/Math.max(1,first.length)),sans,'left',ink,137,'bold',-.6)
 print(g,second,61,163,35,'Baskerville,Georgia,serif','left',ink,105,'italic',-.6)
 print(g,roll.code||pad(i+1,3),31,225,44,sans,'left',ink,78,'bold',-1.5)
 return [g.canvas,art.Leader]
}
function drawRoll(c,art,x,y,size,angle,open,feed=0){
 if(!art)return
 c.save();c.translate(x,y);c.rotate(angle*PI/180);c.scale(size/300,size/300)
 c.translate(-112-24*open,-150)
 c.save();c.translate(164,0);c.scale(.63+.37*open,1)
 c.globalAlpha*=1-phase(feed,.01,.18);c.drawImage(art[1],-164,0,300,300);c.restore()
 c.shadowColor="#0e090662";c.shadowOffsetY=8+open*12;c.shadowBlur=10+open*17; c.drawImage(art[0],0,0,300,300);c.restore()
}
function photo(c,img,x,y,w,h,contain=false){
 rect(c,x,y,w,h,'#151516')
 if(!img?.naturalWidth){print(c,'—',x+w/2,y+h/2,11,mono,'center',grey);return}
 const k=(contain?Math.min:Math.max)(w/img.naturalWidth,h/img.naturalHeight)
 const iw=img.naturalWidth*k,ih=img.naturalHeight*k
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
 c.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih);c.restore()
}
// GPU feed. One strip, 32 segments per cell, ten windows plus three blank cells at each end.
const common = `#version 300 es
precision highp float;
precision highp int;
uniform vec4 data[4];
uniform bool paper;
uniform vec2 tilt;
`
const vertex = common + `
out vec2 coord;
out vec3 point;
float countSlots(uint x){
 float sum=0.;
 for(int i=0;i<10;i++){sum+=float(x&1u);x>>=1u;}
 return sum;
}
vec2 spin(vec2 v,float a){
  return vec2(v.x*cos(a)-v.y*sin(a),v.x*sin(a)+v.y*cos(a));
}
void main(){
 int id=gl_VertexID;
 if (paper){
   coord=vec2(id%2,id/2);
   vec3 xyz=vec3((coord-.5)*vec2(358.,501.2),0.);
   xyz.xz=spin(xyz.xz,-tilt.x*.001919862);
   xyz.yz=spin(xyz.yz,tilt.y*.002094395);
   float w=1.-xyz.z/501.2;
   gl_Position=vec4(xyz.xy*vec2(2.,-2.)/data[0].y,0.,w);
   point=xyz;
   return;
 }
  float p=data[0].x, frame=data[0].y, side=data[0].z, size=data[0].w;
  // Three extra blank cells peel out beyond either end as leaders.
  float raw=float(id/2)/32.-3.;
  float t=clamp(raw*.10,0.,1.), d=float(id%2)-.5;
  float turn=smoothstep(.10,.84,p), releaseT=smoothstep(.27,.65,p);
  float n=mix(.68,10.86,turn), a=t*n;
  float phase=smoothstep(.28,.99,p)*3.64;
  float b=a-phase;
  float r=1.12+.13*cos(b+.4)+.19*(t-.5);
  float twist=turn*(.14+.37*sin(b*1.19+.68));
  float rr=r+d*sin(twist);
  vec3 v=vec3(rr*sin(b), .208*(a-n*.5)+cos(twist)*d+.10*sin(b), rr*cos(b));
  v.yz=spin(v.yz, -.54*turn+.17*sin(p*6.283)*turn+data[1].y);
  v.xy=spin(v.xy, -.75*turn+.15*sin(p*6.283)*turn+data[1].x);
  float zoom=1.+.48*sin(3.14159*turn);
  v*=size*zoom*(1.+.048*v.z);
  vec2 gate=vec2(side*.095 - data[1].z,side*.03);
  vec3 straight=vec3(gate+vec2(t*side*(.31+.52*turn),side*.52*d),0.);
  v.xy+=vec2(-side*.14,side*.10)*(1.-releaseT);
  v=mix(straight,v,smoothstep(.09,.39,p));
  float pull=clamp(data[2].x,0.,1.);
  float pitch=data[2].z;
  float material=(a-n)*.93;
  if (pull>0.) {
    // The same 10 windows stay attached. Collapse gaps between sparse
    // bookmarks and extend the two blank tails when the film is flat.
    uint occupied=uint(data[3].x);
    int k=int(floor(raw));
    float rank=raw;
    if(occupied!=0u){
      uint prefix=(1u<<uint(clamp(k,0,10)))-1u;
      rank=float(countSlots(occupied & prefix));
      if(k<0) rank+=raw;
      else if(k>=10) rank+=raw-10.;
      else if((occupied & (1u<<uint(k)))!=0u) rank+=fract(raw);
    }
    float unwind=smoothstep(0.,.77,pull);
    float tighten=smoothstep(.18,1.,pull);
    float anchor=data[2].y-data[3].y+.5;
    float pos=mix(raw-5.,rank-anchor,smoothstep(.08,.82,pull));
    float wave=sin(pull*3.14159265);
    vec3 plane=vec3(pos*mix(size*.72,pitch,tighten),
        d*mix(size,pitch*.92,tighten)+wave*size*.47*sin(.96*pos+pull*4.3),
        wave*size*.55*cos(.84*pos+pull*4.3));
    v=mix(v,plane,unwind);
    material=mix(material,raw-10.,unwind);
  }

 point=v;
 gl_Position=vec4(v.xy*vec2(2.,-2.)/frame,-v.z/(frame*.8),1.);
 coord=vec2(material,d+.5);
}
`
const fragment = common + `
in vec2 coord;
in vec3 point;
uniform sampler2D memories;
out vec4 outColor;
void main(){
 if (paper){outColor=texture(memories,coord);return;}
  float u=fract(coord.x), v=coord.y;
  float pull=clamp(data[2].x,0.,1.);
  float limit=data[2].w;
  float dist=abs(point.x);
  float flatMix=smoothstep(.56,.99,pull);
  if(dist>mix(data[0].y*.50,limit,smoothstep(.1,.98,pull))) discard;
  float edge=min(v,1.-v);
  vec2 hole=abs(vec2(fract(4.*u)-.5,edge-.078)*vec2(.25,1.))-vec2(.046,.026);
  if(length(max(hole,0.))+min(max(hole.x,hole.y),0.) < .008) discard;
  vec3 normal=normalize(cross(dFdx(point),dFdy(point)));
  float nd=abs(normal.z);
  float p=data[0].x;
  float light=clamp(.76+point.z/data[0].w*.20,.43,1.13);
  float shade=smoothstep(data[2].z*.47,data[2].z*.59,dist);
  light=mix(light,.89-.38*shade,flatMix);
  vec3 col=vec3(.065,.061,.057);
  if(edge>.135 && u>.042 && u<.958){
    float cell=floor(coord.x)+10.;
    vec2 xy=vec2((u-.042)/.916,(v-.135)/.73);
    vec2 uv=clamp(xy,.003,.997);
    uv.y=(cell+uv.y)*.1;
    vec4 photo=texture(memories,uv);
    // Clear windows stay silver-smoke, not a repeat of the last exposure.
    vec3 base=mix(vec3(.085,.094,.105),vec3(.32,.315,.30),.24+xy.y*.56);
    base+=.048*sin(6.*xy.x+cell*.9);
    if(cell>=0. && cell<10. && photo.a>.5) col=photo.rgb*1.08;
    else col=base;
  }
  if(edge<mix(.014,.005,flatMix)) col=vec3(.87,.83,.76);
  else if(edge<mix(.024,.012,flatMix)) col=vec3(.38,.34,.32);
  float gleam=pow(abs(dot(normal,normalize(vec3(-.63,.25,.82)))),35.);
  float strip=exp(-pow(abs(normal.x+.19)*6.,2.));
  vec3 c=col*light+vec3(.88,.94,1.)*(.35*gleam+.08*strip+.31*pow(1.-nd,3.));
  float sweep=(point.x/limit + 1.5 - 3.*pull + .25*(v-.5));
  c+=vec3(1.,.963,.85)*.19*exp(-sweep*sweep*13.)*sin(pull*3.14159265);
  outColor=vec4(mix(vec3(.48,.255,.19)*light,c,smoothstep(.11,.46,p)),1.);
}
`
const width=358,pitch=width*.424, stage=552
function filmGPU(){
 const screen=document.createElement('canvas')
 screen.width=screen.height=stage*2
 const gl=screen.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:false})
 if(!gl)return null
 const program=gl.createProgram()
 for(const [kind,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(kind)
  gl.shaderSource(shader,src);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(program,shader);gl.deleteShader(shader)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const uniforms=['data[0]','tilt','paper'].map(n=>gl.getUniformLocation(program,n))
 function texture(){
  const t=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,t)
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
  for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR)
  return t
 }
 const ink=texture(),film=texture()
 function upload(t,canvas){
  gl.bindTexture(gl.TEXTURE_2D,t)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas)
 }
 let stamp,mask,prev
 return function(c,page,x,y,p,tilt,pull,cursor,shots){
  const start=clamp(Math.round(cursor)-3,0,Math.max(0,shots.length-10))
  const visible=shots.slice(start,start+10)
  const key=visible.map(pic=>pic.naturalWidth).join(',')+':'+start
  if(stamp!==key||prev!==shots){
   const atlas=surface(336,2460)
   mask=0
   const slots=[3,8,2,9,0,4,1,7,5,6].slice(0,visible.length).sort((a,b)=>a-b)
   visible.forEach((img,i)=>{
    const j=slots[i];mask|=1<<j
    if(!img.naturalWidth)return
    const k=Math.min(336/img.naturalWidth,246/img.naturalHeight)
    const w=img.naturalWidth*k,h=img.naturalHeight*k
    atlas.drawImage(img,(336-w)/2,j*246+(246-h)/2,w,h)
   })
   upload(film,atlas.canvas);stamp=key;prev=shots
  }
  const hero=179.4,feed=hero*.35*phase(p,.06,.49)
  gl.uniform4fv(uniforms[0],[p,stage,hero,width*.142,tilt[0]*.0011,tilt[1]*.0024,feed,0,
   pull,cursor,pitch,width*.444,mask,start,0,0])
  gl.uniform2fv(uniforms[1],tilt)
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  if(page){
   gl.disable(gl.DEPTH_TEST);gl.uniform1i(uniforms[2],1);upload(ink,page)
   gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
   const k=.87+.13*phase(p,.64,.97)
   c.save();c.globalAlpha*=phase(p,.64,.97)
   c.drawImage(screen,195-stage*k/2,366-stage*k/2,stage*k,stage*k);c.restore()
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  }
  gl.enable(gl.DEPTH_TEST);gl.uniform1i(uniforms[2],0)
  gl.bindTexture(gl.TEXTURE_2D,film);gl.drawArrays(gl.TRIANGLE_STRIP,0,1026)
  c.save();c.globalAlpha*=phase(p,.015,.12)
  c.drawImage(screen,x-stage/2,y-stage/2,stage,stage);c.restore()
 }
}
function lettering(name){
 name=name.replace('＆','&');const split=name.lastIndexOf('&')
 if(split>=0)return [name.slice(0,split+1).trim(),name.slice(split+1).trim()]
 const space=name.lastIndexOf(' ')
 if(space>0)return [name.slice(0,space),name.slice(space+1)]
 return name.length>3?[name.slice(0,-2),name.slice(-2)]:[name,'']
}
function arrows(c,x,y,a){
 c.save();c.translate(x,y);c.rotate(a)
 line(c,-4,4,4,-4,ivory,1.2);line(c,4,-4,-3,-4,ivory,1.2);line(c,4,-4,4,3,ivory,1.2);c.restore()
}
class FilmCabinet extends HTMLElement {
 constructor(){
  super()
  const root=this.attachShadow({mode:'open'})
  root.innerHTML=`<style>
  :host{display:block;position:relative;height:100%;background:#060606;color:#efece6;color-scheme:dark;isolation:isolate;overflow:hidden}
  .stage{position:absolute;top:50%;left:50%;width:390px;height:844px;transform-origin:center;touch-action:none;user-select:none;-webkit-user-select:none}
  canvas,.keys{position:absolute;inset:0;width:100%;height:100%}
  .keys button{position:absolute;border:0;border-radius:9px;background:none;cursor:pointer;padding:0;-webkit-tap-highlight-color:transparent}
  .keys button:focus-visible{outline:1px solid #ede9e3;outline-offset:-3px}
  dialog{--edge:clamp(20px,7vw,36px);--dim:#aaa9a6;--line:#ffffff24;box-sizing:border-box;border:none;padding:0;margin:auto;background:#0b0b0c;color:#f2f0ec;width:min(100vw,490px);height:min(100dvh,920px);max-width:100vw;max-height:100dvh;font:14px/1.55 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;overflow:hidden}
  dialog::backdrop{background:#050505db;backdrop-filter:blur(20px)}
  form{height:100%;display:flex;flex-direction:column}
  form *{box-sizing:border-box;min-width:0;-webkit-tap-highlight-color:transparent}
  form [hidden]{display:none!important}
  form button,input,select,textarea{background:none;border:0;padding:0;color:inherit;font:inherit;border-radius:0;appearance:none;-webkit-appearance:none}
  form button,select,summary{cursor:pointer}
  dialog:focus,header:focus,form :is(button,summary,a):focus{outline:none}
  form :is(button,summary,a):focus-visible{text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px;text-decoration-color:#e4dfd7}
  form button{min-height:44px}
  form button:disabled{opacity:.4}
  header,nav,.between{display:flex;align-items:center;justify-content:space-between}
  header,nav{padding-inline:var(--edge);flex:none}
  header{padding-top:calc(12px + env(safe-area-inset-top));padding-bottom:6px;letter-spacing:1.6px;font-size:13px}
  header button{font-size:12px;color:#bdbcb9;letter-spacing:1px;text-align:left;min-width:44px}
  header button:last-child{color:white;text-align:right}
  nav{border-bottom:1px solid var(--line)}
  nav button{color:#969593;letter-spacing:1.5px;position:relative;font-size:12px;width:19%}
  nav button[aria-pressed=true]{color:white}
  /* The four 19% tabs are spaced 27% apart. Move a single half-tab line. */
  nav button:first-child::after{content:"";position:absolute;left:25%;bottom:-1px;width:50%;height:1.5px;background:#eee;pointer-events:none;transform:translateX(calc(var(--tab-index,0) * 27 / 9.5 * 100%))}
  @media(prefers-reduced-motion:no-preference){
   nav button{transition:color .18s ease}
   nav button:first-child::after{transition:transform .28s cubic-bezier(.22,.8,.25,1)}
  }
  main{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:none;padding:0 var(--edge) calc(22px + env(safe-area-inset-bottom))}
  .hero{margin:0 calc(-1 * var(--edge)) 20px;position:relative;background:#050505}
  .hero canvas{display:block;position:static;width:100%;height:auto;aspect-ratio:390/233}
  .hero button{position:absolute;right:var(--edge);bottom:4px;display:flex;gap:7px;align-items:center;font-size:12px;text-shadow:0 1px 4px #000;letter-spacing:1px}
  svg{width:17px;height:17px;stroke:currentColor;fill:none;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}
  label,.sub{display:block;font-size:11px;color:var(--dim);letter-spacing:1.1px}
  label{margin-top:24px}
  input,select{width:100%;height:45px;font-size:13px;outline:none;border-bottom:1px solid var(--line);color:#f5f3ee;caret-color:#f5f3ee;text-overflow:ellipsis}
  input::placeholder{color:#898885;font-size:inherit}
  input:focus,select:focus-visible{border-color:#f0ede8}
  .pair{display:grid;grid-template-columns:1fr 1fr;gap:24px}
  .names{grid-template-columns:1fr 25px 1fr;gap:13px}
  .names i{align-self:end;font:italic 18px/45px Georgia,serif;color:#9b9892;text-align:center}
  .files{margin-top:36px;color:#d5d3cf;font-size:12px;letter-spacing:1px}
  summary{list-style:none;line-height:46px}
  summary::-webkit-details-marker{display:none}
  summary:after{content:'＋';margin-left:10px;color:#aaa}details[open] summary:after{content:'−'}
  .files button,.files summary{color:#c1bfbc}
  .files button:hover,summary:hover{color:white}
  .files details{border-bottom:1px solid var(--line)}
  .files p,.help{font-size:11px;color:var(--dim);line-height:1.8;letter-spacing:.3px;margin:10px 0 0}
  .files a{color:inherit;text-underline-offset:3px}
  .files details[open] .help{margin:0 0 4px}
  output:not(:empty){padding:10px var(--edge);color:#ffd6be;background:#241b16;font-size:13px}
  .rollbar{margin:14px 0 18px;gap:16px}
  .rollbar label{position:relative;flex:1;margin:0}
  .rollbar label:after{content:'';position:absolute;right:4px;top:16px;width:6px;height:6px;border:solid #aaa;border-width:0 1px 1px 0;transform:rotate(45deg);pointer-events:none}
  select{font-size:13px;padding-right:22px;border:0}select:focus-visible{border-bottom:1px solid}
  option{background:#161616;color:#eee}
  .rollbar button,.add{display:flex;align-items:center;gap:6px;font-size:13px;letter-spacing:.7px}
  .mini{position:static;width:100%;height:auto;aspect-ratio:338/142}
  fieldset{display:grid;margin:0;grid-template-columns:25% minmax(0,1fr) minmax(0,1.5fr) 25px;border:none;border-bottom:1px solid #ffffff17;padding:14px 0;gap:0 10px}
  fieldset img{align-self:center;object-fit:cover;grid-row:1/3;width:100%;height:65px}
  fieldset input{height:29px;border:0;font-size:11.5px;color:#bdbbb8}
  fieldset input:first-of-type{font:italic 12px Georgia,serif}
  fieldset textarea{grid-column:2/4;width:100%;min-height:38px;line-height:1.52;font-size:12.5px;color:#eeeae6;resize:none;outline:none;field-sizing:content;overflow-wrap:anywhere;caret-color:ivory}
  fieldset :is(input,textarea):focus-visible{box-shadow:inset 0 -1px #ffffff52}
  fieldset button{grid-column:4;grid-row:1/3;margin-inline:-7px;color:#888;font-size:16px}
  section:empty:after{content:"添加第一张照片，留下一格画面。";display:block;text-align:center;color:#aaa;padding:48px 0;font-size:13px}
  .group{margin:28px 0}
  .group .sub{margin:0 0 8px}
  .group .pair{grid-template-columns:1.45fr 1fr;gap:16px}
  .group input:nth-child(even){text-align:right}
  @supports (-webkit-touch-callout:none){
   form input:not([hidden]),form select{font-size:16px;width:123.0769%;transform-origin:left center;transform:scale(.8125);height:55.385px;margin-block:-5.1925px}
   form fieldset input:not([hidden]){width:137.93%;height:40px;transform:scale(.725);margin-block:-5.5px}
   form fieldset textarea{font-size:16px;transform:scale(.78125);transform-origin:top left;width:128%;min-height:49px;margin-bottom:-10.7px}
  }
  @media(max-height:700px){.hero canvas,.mini{max-height:27dvh;object-fit:contain}label{margin-top:16px}.files{margin-top:22px}}
  </style><div class="stage"><canvas aria-hidden="true"></canvas><div class="keys"></div></div>
  <dialog aria-label="编辑收藏"><form novalidate autocomplete="off">
  <header tabindex="-1" autofocus><button type="button" name="cancel">取消</button>编辑收藏<button name="save">应用</button></header>
  <nav aria-label="编辑内容"><button type="button">影院</button><button type="button">胶卷</button><button type="button">画面</button><button type="button">片尾</button></nav>
  <main>
   <div class="rollbar between" hidden><label><select name="which" aria-label="选择胶卷"></select></label><button type="button" name="more">＋ 新建一卷</button></div>
   <div data-pane>
    <div class="hero"><canvas width="780" height="466" aria-label="影院封面预览"></canvas>
     <button type="button" data-file="wall"><svg viewBox="0 0 24 24"><rect x="2.5" y="4" width="19" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="M3 18l5-5 3 3 5-6 5 6"/></svg>更换背景</button>
    </div>
    <label>影院名称<input name="room" maxlength="30" placeholder="为你的影院命名"></label>
    <div class="pair names"><label>票面署名<input name="cinema" required maxlength="18" placeholder="第一个名字"></label>
    <i>&amp;</i><label>共同署名<input name="partner" maxlength="18" placeholder="选填"></label></div>
    <div class="files">
     <details><summary>保存与迁移</summary><p class="help">导出已应用的整柜内容。导入会替换本页内容。</p>
     <div class="between"><button type="button" name="exportFile">导出收藏 ↓</button><button type="button" data-file="importFile">导入收藏 ↑</button></div>
     <p class="help">Still Rolling · 胶卷馆 — Sia-Archer<br><a href="https://github.com/Sia-Archer" target="_blank" rel="noopener noreferrer">原作者</a>　·　<a href="LICENSE" download="Still-Rolling-LICENSE.txt">个人非商业许可</a></p></details>
     <div class="between"><button type="button" name="fresh">另起空柜</button><span class="help">仅本页有效，刷新前请导出</span></div>
    </div>
   </div>
   <div data-pane hidden>
    <canvas class="mini" width="676" height="284" aria-label="卷筒预览"></canvas>
    <label>卷名<input name="title" required maxlength="30" placeholder="海边来信"></label>
    <label>这一卷想记下什么<input name="purpose" maxlength="64" placeholder="第一次一起看海的那天"></label>
    <div class="pair"><label>日期<input name="date" placeholder="2026.06.14"></label><label>时间段<input name="range" placeholder="16:55 — 19:02"></label></div>
    <div class="group" data-pairs="fields"><div class="sub">票底两栏 · 选填</div></div>
   </div>
   <div data-pane hidden>
    <div class="between"><span class="sub">时间、署名和留言均可留空</span><button class="add" type="button" data-file="pictures">＋ 添加照片</button></div>
    <section></section>
   </div>
   <div data-pane hidden>
    <div class="group" data-pairs="stats"><div class="sub">片尾字幕 · 选填</div></div>
    <p class="help">左边写名称，右边写内容。只放映填完整的行。</p>
   </div>
   <input hidden type="file" name="wall" accept="image/*">
   <input hidden type="file" multiple accept="image/*" name="pictures">
   <input hidden type="file" name="importFile" accept=".json">
  </main>
  <output role="status"></output>
  </form></dialog>`
  this.stage=root.querySelector('.stage');this.keys=root.querySelector('.keys')
  this.canvas=root.querySelector('canvas');this.c=this.canvas.getContext('2d')
  this.dialog=root.querySelector('dialog')
  const form=root.querySelector('form'),f=form.elements
  f.cancel.onclick=()=>this.dialog.close()
  f.exportFile.onclick=()=>{
   const file=new Blob([JSON.stringify(this.data,null,2)],{type:'application/json'})
   const a=document.createElement('a');a.download='still-rolling.json';a.href=URL.createObjectURL(file)
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  f.importFile.onchange=async()=>{
   try{
    const d=JSON.parse(await f.importFile.files[0].text())
    if(d.background&&!/^data:image\/(jpeg|png|webp);base64,/.test(d.background)&&!/^assets\/[^/\\:?#]+\.(png|webp|jpe?g)$/i.test(d.background))throw Error()
    if(!Array.isArray(d.rolls)||typeof d.name!=='string'||d.rolls.some(r=>
     typeof r.title!=='string'||!Array.isArray(r.frames)||r.frames.some(s=>!/^data:image\/(jpeg|png|webp);base64,/.test(s.src)&&!/^assets\/[^/\\:?#]+\.(png|webp|jpe?g)$/i.test(s.src))||
     ['stats','fields'].some(k=>r[k]&&(!Array.isArray(r[k])||r[k].some(a=>!Array.isArray(a)||a.length!==2)))||
     (r.marks&&!Array.isArray(r.marks))||(r.label&&!Array.isArray(r.label))
    ))throw Error()
    this.data=d
   }catch{root.querySelector('output').textContent='请使用从这里导出的本地图片 JSON。'}
   f.importFile.value=''
  }
  this.drawerHeight=388;this.stock=loadRolls()
  Promise.all(Object.values(this.stock).map(img=>img.decode())).then(()=>this.draw()).catch(()=>console.warn('Check the bundled roll images.'))
  this.observer=new ResizeObserver(()=>this.resize())
  this.stage.addEventListener('pointerdown',e=>this.down(e))
  this.stage.addEventListener('pointermove',e=>this.move(e))
  this.stage.addEventListener('pointerup',e=>this.up(e))
  this.stage.addEventListener('pointercancel',e=>this.up(e,true))
  this.stage.addEventListener('keydown',e=>{
   if(this.busy)return
   if(e.key==='Escape')this.back()
   if(this.mode==='inspect'&&['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();this.step(e.key==='ArrowLeft'?-1:1)
   }
  })
  this.keys.addEventListener('click',e=>{
   if(this.suppress&&e.detail>0){this.suppress=false;return}
   if(!this.busy&&e.target.dataset.act)this.act(e.target.dataset.act)
  })
  this.data={name:'',rolls:[]}
 }
 connectedCallback(){this.observer.observe(this);this.resize();this.loop()}
 disconnectedCallback(){this.observer.disconnect();cancelAnimationFrame(this.raf)}
 resize(){
  this.scale=Math.min(this.clientWidth/W,this.clientHeight/H)
  this.stage.style.transform='translate(-50%,-50%) scale('+this.scale+')'
  const k=clamp(this.scale*devicePixelRatio,1,3)
  this.canvas.width=Math.round(W*k);this.canvas.height=Math.round(H*k)
  this.c.setTransform(k,0,0,k,0,0);this.render()
 }
 get data(){return structuredClone(this._data)}
 set data(input){
  const d=structuredClone(input)
  d.rolls=d.rolls||[]
  for(const r of d.rolls){r.frames=r.frames||[];r.stats=r.stats||[]}
  this.keys.inert=false;d.name=(d.name||'Cinema').replace('＆','&');this._data=d;this.page=0
  this.wall=null
  if(d.background){
   const wall=this.wall=new Image()
   wall.onload=()=>{if(this.wall===wall)this.draw()}
   wall.src=d.background
  }
  this.page=0;this.index=-1;this.mode='shelf';this.anim=null
  this.cursor=this.lift=this.feed=this.pull=0;this.tilt=[0,0]
  this.art=[];this.sheet=null;this.tiles=[];this.images=[];this.drag=null;this.dialog.close()
  this.playTime=0;this.paused=false;this.reveal=1;this.render()
 }
 get roll(){return this._data.rolls[this.index]}
 get busy(){return !!this.anim}
 get quiet(){return matchMedia('(prefers-reduced-motion: reduce)').matches}
 get pages(){return Math.max(1,Math.ceil(this._data.rolls.length/6))}
 edit(fresh=false){
  const dialog=this.dialog,form=dialog.querySelector('form'),f=form.elements
  const d=fresh?{name:'',cinema:'',rolls:[]}:this.data
  const selected=!fresh&&!!this.roll
  const notice=form.querySelector('output'),main=form.querySelector('main')
  const fields=form.querySelector('section'),nav=[...form.querySelectorAll('nav button')]
  const panes=form.querySelectorAll('[data-pane]'),bar=form.querySelector('.rollbar')
  const pairs=k=>form.querySelector('[data-pairs="'+k+'"]')
  const val=k=>f[k].value.trim()
  const names=d.name.split(/\s*[&＆]\s*/)
  f.cinema.value=names.shift();f.partner.value=names.join(' & ');f.room.value=d.cinema||''
  let current=selected?this.index:Math.min(this.page*6,Math.max(0,d.rolls.length-1))
  let wall=fresh?null:this.wall
  const name=()=>[val('cinema').replace(/\s*[＆&]$/,''),val('partner').replace(/^[＆&]\s*/,'')].filter(Boolean).join(' & ')
  const draw=()=>{
   if(!panes[0].hidden){
    const c=panes[0].querySelector('canvas').getContext('2d')
    c.setTransform(2,0,0,2,0,0)
    this.shelf(c,0,0,{wall,backgroundOffset:d.backgroundOffset,cinema:val('room'),name:name()})
    rect(c,0,165,W,68,grad(c,0,165,0,233,'#0b0b0c00','#0b0b0c'))
   }else if(!panes[1].hidden){
    const c=panes[1].querySelector('canvas').getContext('2d')
    c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,338,142)
    const roll={...d.rolls[current]}
    if(roll.title!==val('title'))delete roll.label
    roll.title=val('title')
    drawRoll(c,cartridge(roll,current,name(),this.stock),159,71,134,-5,1)
   }
  }
  const tab=i=>{
   nav[0].style.setProperty('--tab-index',i)
   nav.forEach((b,j)=>{b.setAttribute('aria-pressed',String(i===j));panes[j].hidden=j!==i})
   bar.hidden=!i;main.scrollTop=0;notice.textContent='';draw()
  }
  nav.forEach((b,i)=>b.onclick=()=>tab(i))
  form.oninput=draw
  form.querySelectorAll('[data-file]').forEach(b=>b.onclick=()=>f[b.dataset.file].click())
  form.querySelector('details').open=false
  const add=shot=>{
   const row=document.createElement('fieldset')
   row.innerHTML='<img alt=""><input aria-label="这格的时间" placeholder="时间"><input aria-label="署名" placeholder="署名"><textarea rows="2" aria-label="画面旁的话" placeholder="留下这一格的话"></textarea><button type="button" aria-label="删除此格">×</button>'
   row.shot=shot;row.querySelector('img').src=shot.src
   const inputs=row.querySelectorAll('input,textarea')
   ;['time','author','caption'].forEach((k,i)=>inputs[i].value=shot[k]||'')
   row.querySelector('button').onclick=()=>row.remove()
   fields.append(row)
  }
  const read=()=>{
   const r=d.rolls[current]??={}
   if(r.title!==val('title'))delete r.label
   for(const k of ['title','purpose','date','range'])r[k]=val(k)
   for(const k of ['fields','stats']){
    r[k]=Array.from(pairs(k).querySelectorAll('.pair'),row=>Array.from(row.children,v=>v.value.trim()))
   }
   r.frames=Array.from(fields.children,row=>{
    const [time,author,caption]=Array.from(row.querySelectorAll('input,textarea'),v=>v.value.trim())
    return {...row.shot,time,author,caption}
   })
  }
  const load=index=>{
   current=index
   const r=d.rolls[index]??={title:'',frames:[]}
   f.which.replaceChildren(...d.rolls.map((v,i)=>new Option(pad(i+1)+'　'+(v.title||'未命名'),i)))
   f.which.value=String(index)
   for(const k of ['title','purpose','date','range'])f[k].value=r[k]||''
   for(const k of ['fields','stats']){
    const box=pairs(k)
    box.querySelectorAll('.pair').forEach(v=>v.remove())
    for(let i=0;i<(k==='fields'?2:4);i++){
     const row=document.createElement('div');row.className='pair'
     for(const [j,h] of ['名称','内容'].entries()){
      const input=document.createElement('input')
      input.placeholder=i?h:(k==='fields'?['共映时长','2 小时 07 分']:['Kept','4 frames'])[j]
      input.setAttribute('aria-label',(k==='fields'?'票底':'片尾')+(i+1)+h)
      input.value=r[k]?.[i]?.[j]??'';row.append(input)
     }
     box.append(row)
    }
   }
   fields.replaceChildren();(r.frames||[]).forEach(add)
   main.scrollTop=0;draw()
  }
  f.which.disabled=selected;f.more.hidden=selected
  f.which.onchange=()=>{read();load(Number(f.which.value))}
  f.more.onclick=()=>{
   read()
   const blank=d.rolls.findIndex(r=>!r.title)
   load(blank<0?d.rolls.length:blank);tab(1);f.title.focus()
  }
  f.fresh.onclick=()=>{
   if(!confirm('另起空柜？应用后会替换整柜内容。想保留原来的收藏，请先导出。'))return
   this.edit(true)
  }
  const lock=busy=>{
   f.save.disabled=f.fresh.disabled=f.more.disabled=busy;f.which.disabled=busy||selected
   form.querySelectorAll('[data-file]').forEach(b=>b.disabled=busy)
  }
  const session=this.editSession={}
  for(const input of [f.wall,f.pictures]){
   input.value=''
   input.onchange=async()=>{
    lock(true);notice.textContent=''
    try{
     for(const file of input.files){
      const image=await createImageBitmap(file)
      const k=Math.min(1,1920/Math.max(image.width,image.height))
      const ctx=surface(Math.max(1,Math.round(image.width*k)),Math.max(1,Math.round(image.height*k)))
      ctx.drawImage(image,0,0,ctx.canvas.width,ctx.canvas.height);image.close()
      const src=ctx.canvas.toDataURL('image/jpeg',.9)
      if(this.editSession!==session)return
      if(input===f.wall){
       d.background=src;delete d.backgroundOffset
       wall=new Image();wall.src=src;await wall.decode()
       if(this.editSession===session)draw()
      }else add({src})
     }
    }catch{if(this.editSession===session)notice.textContent='图片无法打开，请用 JPEG 或 PNG。'}
    finally{if(this.editSession===session){input.value='';lock(false)}}
   }
  }
  form.onsubmit=e=>{
   e.preventDefault()
   if(f.save.disabled)return
   if(!val('cinema').replace(/[＆&]/g,'').trim()){tab(0);notice.textContent='请填写票面署名。';f.cinema.focus();return}
   read()
   const blank=d.rolls.findIndex(r=>!r.title)
   if(blank>=0){load(blank);tab(1);notice.textContent='请给这一卷取个名字。';f.title.focus();return}
   d.name=name();d.cinema=val('room')
   for(const r of d.rolls)for(const k of ['fields','stats'])r[k]=(r[k]||[]).filter(a=>a[0]&&a[1])
   this.data=d;this.page=Math.floor(current/6);this.render()
   if(selected)this.take(current)
   this.dispatchEvent(new CustomEvent('film-change',{detail:this.data,bubbles:true,composed:true}))
  }
  lock(false);load(current);tab(selected?1:0)
  if(!dialog.open)dialog.showModal()
 }
 down(e){
  if(this.busy||!e.isPrimary||e.button!==0)return
  this.suppress=false
  this.drag={x:e.clientX,y:e.clientY,height:this.drawerHeight,origin:this.cursor,act:e.target.dataset.act,dx:0,dy:0}
  e.target.setPointerCapture(e.pointerId)
 }
 move(e){
  const d=this.drag
  if(!d||!e.isPrimary)return
  d.dx=(e.clientX-d.x)/this.scale;d.dy=(e.clientY-d.y)/this.scale
  if(Math.hypot(d.dx,d.dy)<6&&!d.moved)return
  d.moved=true
  if(this.mode==='shelf'&&d.act==='handle')this.drawerHeight=clamp(d.height-d.dy,318,474)
  if(this.mode==='picked'&&d.act==='open')this.feed=clamp(-d.dy/150)
  if(this.mode==='ticket'&&!this.quiet&&d.act==='inspect')this.tilt=[clamp(d.dx,-120,120),clamp(d.dy,-85,85)]
  if(this.mode==='inspect')this.cursor=clamp(d.origin-d.dx/pitch,0,this.tiles.length-1)
  this.draw()
 }
 up(e,cancel=false){
  const d=this.drag
  if(!d||!e.isPrimary)return
  this.drag=null
  if(!d.moved)return
  this.suppress=true
  if(this.mode==='shelf'&&d.act==='handle'){
   if(cancel)this.drawerHeight=d.height
   this.render();return
  }
  if(this.mode==='picked'){
   if(!cancel&&d.dy>45)this.put()
   else this.unwind(!cancel&&this.feed>.42)
  }else if(this.mode==='ticket'){
   const old=this.tilt
   this.tween(500,(_,t)=>{this.tilt=old.map(a=>t===1?0:a*Math.exp(-7*t)*(Math.cos(10*t)+.7*Math.sin(10*t)))})
  }else if(this.mode==='inspect'){
   const dir=Math.abs(d.dx)>36?Math.sign(-d.dx):0
   const goal=cancel?d.origin:Math.abs(d.dx)<pitch/2?d.origin+dir:Math.round(this.cursor)
   this.step(goal-this.cursor)
  }else if(this.mode==='shelf'&&!cancel&&Math.abs(d.dx)>54)this.turn(Math.sign(-d.dx))
 }
 tween(duration,apply,done=()=>{}){
  this.anim={start:performance.now(),duration:this.quiet?1:duration,apply,done}
  this.keys.inert=true;this.loop()
 }
 loop(){
  cancelAnimationFrame(this.raf)
  if(!this.isConnected)return
  const now=performance.now()
  if(this.anim){
   const {start,duration,apply,done}=this.anim,t=clamp((now-start)/duration)
   apply(smooth(t),t)
   if(t===1){this.anim=null;this.keys.inert=false;done();this.render()}
  }else if(this.mode==='show'&&!this.paused){
   this.playTime=now-this.epoch
   if(this.playTime>=this.length)this.finish()
  }
  this.draw()
  if(this.anim||(this.mode==='show'&&!this.paused))this.raf=requestAnimationFrame(()=>this.loop())
 }
 turn(delta){this.page=clamp(this.page+delta,0,this.pages-1);this.render()}
 take(i){
  this.index=i;this.art[i]??=cartridge(this.roll,i,this._data.name,this.stock);this.cursor=Math.max(0,this.roll.frames.length-1);this.sheet=null
  if(this.gpu===undefined){try{this.gpu=filmGPU()}catch(err){console.error(err);this.gpu=null}}
  const images=this.images=[],tiles=this.tiles=[]
  for(const [n,f] of this.roll.frames.entries()){
   const img=images[n]=new Image()
   tiles[n]=img
   img.onload=()=>{if(images===this.images){this.draw()}}
   if(f.src){if(/^https?:/.test(f.src))img.crossOrigin='anonymous';img.src=f.src}
  }
  this.tween(620,t=>this.lift=t,()=>this.mode='picked')
 }
 put(){
  this.tween(580,t=>this.lift=1-t,()=>{
   this.mode='shelf';this.index=-1;this.images=[];this.tiles=[]
  })
 }
 unwind(open){
  const start=this.feed
  this.tween(open?Math.max(180,1220*(1-start)):320,t=>this.feed=mix(start,+open,t),
    ()=>this.mode=open?'ticket':'picked')
 }
 rewind(){
  this.tween(960,t=>this.feed=1-t,()=>{this.mode='picked';this.put()})
 }
 flatten(on){
  this.tween(850,t=>this.pull=on?t:1-t,()=>this.mode=on?'inspect':'ticket')
 }
 step(delta){
  const a=this.cursor,b=clamp(Math.round(a+delta),0,this.tiles.length-1)
  this.tween(360,t=>this.cursor=mix(a,b,t))
 }
 show(){
  if(!this.tiles.length)return
  this.playTime=0;this.paused=false;this.mode='show'
  this.reelEnd=0
  this.starts=this.roll.frames.map(f=>{const t=this.reelEnd;this.reelEnd+=f.caption?4100:2050;return t})
  this.length=this.reelEnd+5190
  this.epoch=performance.now();this.render();this.loop()
 }
 finish(){
  this.mode='ticket';this.pull=0;this.cursor=Math.max(0,this.tiles.length-1);this.reveal=0
  this.tween(600,t=>this.reveal=t,()=>this.rewind())
 }
 back(){
  switch(this.mode){
   case 'picked':return this.put()
   case 'ticket':return this.rewind()
   case 'inspect':return this.flatten(false)
   case 'show':this.mode='ticket';this.pull=0;this.cursor=0;this.render();break
  }
 }
 act(k){
  if(k.startsWith('take:'))return this.take(Number(k.slice(5)))
  switch(k){
   case 'handle':{
    const h=this.drawerHeight
    return this.tween(280,t=>this.drawerHeight=mix(h,h<430?474:318,t))
   }
   case 'edit':return this.edit()
   case 'open':return this.unwind(true)
   case 'back':return this.back()
   case 'return':return this.tween(650,t=>this.pull=1-t,()=>this.rewind())
   case 'inspect':if(this.tiles.length)this.flatten(true);return
   case 'left':return this.mode==='shelf'?this.turn(-1):this.step(-1)
   case 'right':return this.mode==='shelf'?this.turn(1):this.step(1)
   case 'play':return this.show()
   case 'pause':
    this.paused=!this.paused;this.epoch=performance.now()-this.playTime
    this.render();this.loop()
  }
 }
 render(){
  const focus=this.keys.contains(this.shadowRoot.activeElement)
  this.keys.replaceChildren()
  const key=(act,title,x,y,w,h)=>{
   const b=document.createElement('button');b.dataset.act=act;b.setAttribute('aria-label',title)
   b.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px'
   this.keys.append(b)
  }
  const r=this.roll
  switch(this.mode){
   case 'shelf':
    key('edit','编辑影院与胶卷',36,36,348,109)
    key('handle','拖动调整抽屉高度，点按展开或收起',28,this.drawerY(0)-8,205,55)
    this.keys.lastChild.style.cursor='ns-resize'
    this._data.rolls.slice(6*this.page,6*this.page+6).forEach((v,i)=>{
     key('take:'+(i+this.page*6),'取出 '+v.title,this.slotX(i)-56,this.drawerY(0)+this.slotY(i,0)-55,112,125)
    })
    if(this.page)key('left','上一层',235,this.drawerY(0),46,48)
    if(this.page+1<this.pages)key('right','下一层',329,this.drawerY(0),46,48)
    break
   case 'picked':
    key('open','展开胶卷',64,114,267,255)
    key('open','展开票根',222,422,165,75)
    key('back','放回抽屉',0,500,390,344)
    key('back','放回',10,20,60,60)
    key('edit','编辑影院、卷名和用途',73,23,312,86)
    break
   case 'ticket':
    key('inspect','轻触拉直，拖动倾斜',14,128,362,472)
    key('back','放回抽屉',13,667,113,58)
    if(this.tiles.length){
     key('play','重看片尾',141,667,68,58)
     key('inspect','查看收藏',221,667,150,58)
    }
    break
   case 'inspect':
    key('back','卷起胶片',217,667,154,58)
    key('back','卷起胶片',100,291,190,245)
    key('return','放回抽屉',13,667,113,58)
    if(this.cursor>0)key('left','上一格',0,292,100,246)
    if(this.cursor<this.tiles.length-1)key('right','下一格',290,292,100,246)
    key('play','重看片尾',141,667,68,58)
    break
   case 'show':
    key('back','退出放映',260,748,130,96)
    key('pause',this.paused?'继续播放':'暂停',0,0,390,747)
  }
  if(focus)this.keys.querySelector('button')?.focus({preventScroll:true})
  this.draw()
 }
 draw(){
  const c=this.c
  rect(c,0,0,W,H,'#060606')
  if(this.mode==='show'){
   if(this.playTime<480&&!this.quiet){
    this.scene(c)
    c.save();c.globalAlpha=phase(this.playTime,0,480);this.project(c);c.restore()
   }else this.project(c)
   return
  }
  this.scene(c)
  if(this.reveal<1)rect(c,0,0,W,H,'rgba(0,0,0,'+(1-this.reveal)+')')
 }
 scene(c){
  const p=this.feed,l=this.lift,r=this.roll
  if(p<1)this.shelf(c,l,p)
  if(!r)return
  const arrival=phase(p,.23,.88)
  const y=247+(366+width*.008-247)*arrival-Math.sin(PI*arrival)*14
  if(p<.48){
   const j=this.index%6,k=phase(p,.06,.49)
   const x=mix(this.slotX(j),195,l)-179.4*.35*k
   const y=mix(this.drawerY(l)+this.slotY(j,l),247,l)-26*Math.sin(PI*l)
   c.save();c.globalAlpha=1-phase(p,.21,.48)
   c.translate(x,y);c.scale(Math.cos(k*65*PI/180),1)
   drawRoll(c,this.art[this.index],0,0,(90+89.4*l)*(1-.58*k),mix([-12,8,-5,11,-9,6][j],-4,l),l,p)
   c.restore()
  }
  if(!p)return
  c.save();c.translate(0,42*arrival)
  rect(c,0,-50,W,H+100,'rgba(0,0,0,'+phase(p,.5,.96)+')')
  const f=r.frames[Math.round(this.cursor)],v=this.pull,reading=!!(f?.caption&&v>.5)
  const page=p>.64?this.paper(reading):null
  if(this.gpu){
   try{this.gpu(c,page,195,y,p,this.tilt,v,this.cursor,this.images)}
   catch(e){console.warn('Film Cabinet: using flat image fallback.',e);this.gpu=null}
  }
  if(!this.gpu&&page){
   c.drawImage(page,16,115.4,358,501.2)
   photo(c,this.images[Math.round(this.cursor)],45,285,300,162,true)
  }
  c.save();c.globalAlpha=phase(p,.78,1)
  if(v>0&&f){
   c.save();c.globalAlpha*=v
   print(c,[f.time,pad(Math.round(this.cursor)+1)+' / '+pad(r.frames.length)].filter(Boolean).join('    ·    '),195,461,10,mono,'center',ivory,280,'',1.2)
   if(reading){
    print(c,f.caption,195,507,13,serif,'center',ivory,326,'',.4)
    print(c,f.author,195,528,12,serif,'center',grey,200,'italic')
   }
   c.restore()
  }
  arrows(c,42,653,PI);print(c,'放回抽屉',55,653,12,sans,'left')
  if(r.frames.length){
   const x=175
   rect(c,x-7,647,14,11,ivory);rect(c,x-4,648,8,9,'#070707')
   for(let k=0;k<3;k++)for(const dx of [-6,5])rect(c,x+dx,648+3.2*k,1.3,2,'#070707')
   line(c,x-4,652.5,x+4,652.5,ivory,.85)
   print(c,v>.5?'卷起胶片':'回到收藏的画面',335,653,12,sans,'right')
   arrows(c,349,653,0)
  }
  c.restore();c.restore()
 }
 paper(reading){
  const r=this.roll,d=this._data
  if(this.sheet?.reading===reading&&this.sheet.roll===r)return this.sheet.canvas
  const c=surface(320,448,3)
  const caps=d.name.toUpperCase(),[a,b]=lettering(d.name)
  print(c,'Nº  '+pad(this.index+1,3),18,21,9,mono,'left')
  print(c,caps,160,21,9,mono,'center',ivory,144,'',1.7)
  print(c,r.date,302,21,9,mono,'right',ivory,64)
  line(c,18,34,302,34,ivory,.55)
  print(c,a,13,76,76,sans,'left',ivory,295,'bold',-4.1)
  print(c,b,300,124,55,'Baskerville,"Times New Roman",serif','right',ivory,203,'italic',-2.2)
  oval(c,22.5,129,2.5,2.5,ivory)
  print(c,'35 MM',30,129,9,mono,'left',ivory,55,'500')
  if(!reading){
   for(const m of r.marks||[])oval(c,21+277*clamp(m[0]),m[1]?339.5:333.5,1.5,1.5,ivory)
   line(c,18,346,302,346,ivory,.55)
   print(c,r.title,18,364,15,serif,'left',ivory,r.range?174:284,'',2)
   print(c,r.range,302,364,11,mono,'right',ivory,103)
  }
  line(c,18,382,302,382,'#ffffff83',.45)
  const fields=r.fields||r.stats
  fields.slice(0,2).forEach(([label,value],i)=>{
   const x=i?302:18,anchor=i?'right':'left'
   print(c,value,x,403,17,sans,anchor,ivory,131)
   print(c,label,x,425,10,sans,anchor,ivory,131)
  })
  this.sheet={reading,roll:r,canvas:c.canvas};return c.canvas
 }
 shelf(c,l,p,preview=null){
  const d=preview||this._data,wall=preview?preview.wall:this.wall,y0=this.drawerY(l)
  const offset=clamp(Number(d.backgroundOffset)||0,0,125)
  if(wall?.naturalWidth){
   if(offset)rect(c,0,0,W,offset,'#000')
   photo(c,wall,0,offset,W,H)
   // Shade the title zone, not the rolls. Never draw a shelf or a second light source.
   const veil=c.createLinearGradient(0,0,0,H)
   for(const [stop,alpha] of [[0,.78],[.132,offset?1:.8],[.22,.38],[.55,.29],[1,.24]]){
    veil.addColorStop(stop,'rgba(0,0,0,'+alpha+')')
   }
   rect(c,0,0,W,H,veil)
  }else{
   rect(c,0,0,W,H,grad(c,26,0,330,820,'#383739','#242325','#141416'))
  }
  rect(c,0,0,W,H,'rgba(0,0,0,'+(.48*l+.42*phase(p,0,.66))+')')
  // Optically align the pen to the ink, not the font's em box.
  const axis=mix(78,63,l)
  const heading=(text,style,size,width,spacing=0)=>{
   if(!text)return
   c.save()
   if('letterSpacing' in c)c.letterSpacing=spacing+'px'
   const setFont=px=>{c.font=style+' '+px+'px Baskerville,Georgia,"Songti SC",serif'}
   setFont(size)
   setFont(Math.max(16,Math.min(size,size*width/c.measureText(text).width)))
   c.textAlign='center';c.textBaseline='alphabetic';c.fillStyle=ivory
   const m=c.measureText(text)
   c.fillText(text,(W+spacing)/2,axis+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2,width)
   c.restore()
  }
  c.save();c.globalAlpha=1-l
  const title=d.cinema||'Still Rolling',eastAsian=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(title)
  if(eastAsian)heading(title,'normal',21,245,2)
  else heading(title,'italic',32,264)
  print(c,d.name,195,eastAsian?106:111,10,mono,'center',ivory,275,'',1.65)
  c.restore()
  if(preview)return
  c.save();c.globalAlpha=.81*(1-phase(p,0,.36))
  c.translate(353,axis);c.scale(.86,.86)
  c.strokeStyle=ivory;c.lineWidth=1.35;c.lineJoin='round';c.stroke(new Path2D('M-7.5 7.5 L-6.5 3 L4 -7.5 Q5.5 -9 7.5 -5.5 L-3 5.5 Z M2 -5.5 L5.5 -2'))
  c.restore()
  c.save();c.globalAlpha=l*(1-phase(p,0,.28))
  print(c,'‹',31,axis-1,26,serif)
  heading(this.roll?.title,'normal',21,260)
  print(c,this.roll?.purpose,195,101,13,serif,'center',ivory,340,'',.6)
  const captions=this.roll?.fields||[]
  print(c,captions.map(pair=>pair[1]).filter(Boolean).join('   ·   '),28,461,12,sans,'left',ivory,213)
  print(c,'展开票根',339,461,12,sans,'right',ivory,100,'',1.4)
  arrows(c,354,461,0)
  c.restore()
  const h=mix(this.drawerHeight,318,l),top=y0+350*phase(p,0,.57)
  const glass=this.glass??=surface(130,282)
  glass.drawImage(c.canvas,0,0,130,282)
  c.save();c.translate(0,top);c.globalAlpha=1-phase(p,0,.57)
  const cut=new Path2D();cut.roundRect(12,0,366,h,27)
  c.save();c.clip(cut)
  // Fixed backdrop, soft transmission and a narrow illuminated bevel.
  c.save()
  if('filter' in c)c.filter='blur('+3*c.getTransform().a+'px)'
  c.globalAlpha*=.82
  c.drawImage(glass.canvas,-3,-top-6,W+6,H+12)
  c.restore()
  rect(c,12,0,366,h,'#07070a37')
  const sheen=c.createLinearGradient(12,0,345,h)
  for(const [pos,tint] of [[0,'#ffffff29'],[.28,'#ffffff12'],[.68,'#ffffff0a'],[1,'#ffffff1b']])sheen.addColorStop(pos,tint)
  c.fillStyle=sheen;c.fill(cut)
  c.restore()
  c.strokeStyle=grad(c,12,0,365,h,'#ffffff8a','#ffffff22','#ffffff14','#ffffff5c')
  c.lineWidth=.75;c.stroke(cut)
  c.fillStyle='#ffffff63';c.beginPath();c.roundRect(180,7,30,2.5,2);c.fill()
  print(c,d.drawer||'票根收藏',33,29,12,sans,'left',ivory,160,'',1.8)
  if(this.pages===1){
   print(c,'Film Rolls',327,29,16,'Baskerville,Georgia,serif','right',ivory,122,'italic')
   print(c,pad(d.rolls.length),355,29,10,mono,'right')
  }else{
   print(c,'‹',259,29,22,serif);print(c,pad(this.page+1)+' / '+pad(this.pages),304,29,10,mono)
   print(c,'›',351,29,22,serif)
  }
  line(c,33,48,357,48,'#ffffff36',.55)
  if(!d.rolls.length)print(c,'还没有胶卷',195,153,13,serif)
  for(let j=0;j<6;j++){
   const i=this.page*6+j,r=d.rolls[i]
   if(!r)continue
   const art=this.art[i]??=cartridge(r,i,d.name,this.stock)
   const x=this.slotX(j),y=this.slotY(j,l)
   if(i!==this.index&&art)drawRoll(c,art,x,y,90,[-12,8,-5,11,-9,6][j],0)
   print(c,r.title,x,y+54,11,sans,'center',ivory,103,'',.9)
  }
  c.restore()
 }
 slotX(j){const n=Math.min(3,this._data.rolls.length-this.page*6);return 195+(j%3-(n-1)/2)*115.33}
 drawerY(l){return mix(778-this.drawerHeight,501,l)}
 slotY(j,l){return 103+130*Math.floor(j/3)+(this.drawerHeight-318)*(1-l)*(j<3?.25:.75)}
 project(c){
  const ms=this.playTime,r=this.roll,count=this.tiles.length
  const tail=ms-this.reelEnd
  rect(c,0,0,W,H,'#000')
  if(tail<840){
   const ix=this.starts.findLastIndex(t=>t<=ms),i=Math.max(0,ix),t=ms-this.starts[i],f=r.frames[i]
   const frame=i?i-1+phase(t,0,680):0
   const winding=phase(tail,0,820)
   c.save();c.globalAlpha*=(1-winding)*phase(ms,0,410)
   print(c,r.title,195,291,13,serif,'center','#ebebeb',348,'',3)
   c.restore()
   const film=this.projector??=surface(W,158,2)
   film.clearRect(0,0,W,158)
   const w=W*.72,h=w*.56,pitch=w+6
   const left=(W-w)/2-(this.quiet?i:frame)*pitch-(this.quiet?0:w*1.3*winding)
   for(let j=Math.max(0,i-2);j<=Math.min(i+1,count-1);j++){
    film.save();film.globalAlpha=this.quiet?+(j===i):1-.68*clamp(Math.abs(j-frame))
    photo(film,this.images[j],left+j*pitch,0,w,h,true);film.restore()
   }
   const right=left+count*pitch-6
   film.save();film.beginPath();film.rect(left,0,right-left,h);film.clip()
   for(const y of [0,h-15]){
    rect(film,0,y,W,15,'#141414')
    film.fillStyle='rgba(255,255,255,.55)'
    for(let x=left%15-15;x<W;x+=15){
     film.beginPath();film.roundRect(x,y+5,8,5,1);film.fill()
    }
   }
   film.restore()
   film.save();film.globalCompositeOperation='destination-in'
   rect(film,0,0,W,158,grad(film,195-w*1.2,0,195+w*1.2,0,'#0000','#000','#000','#0000'))
   film.restore()
   c.save();c.globalAlpha*=phase(ms,0,380)
   c.drawImage(film.canvas,0,327,W,158);c.restore()
   c.save();c.globalAlpha*=phase(t,120,550)*(1-winding)
   print(c,f.time,195,520,13,'Georgia,serif','center','#ababab',270,'italic')
   const chars=Array.from(f.caption||''),lines=chars.length>18?[chars.slice(0,18).join(''),chars.slice(18).join('')]:[chars.join('')]
   lines.forEach((txt,j)=>print(c,txt,195,544+j*18,14,serif,'center','#eae9e7',280,'',.5))
   print(c,f.author,195,551+lines.length*18,13,serif,'center','#aeaeae',230,'italic')
   c.restore()
  }else{
   const u=tail-840,stats=r.stats,y0=355-13*Math.min(4,stats.length)
   c.save();c.globalAlpha=phase(u,0,540)*(1-phase(u,3650,4350))
   const center=this.quiet?0:-130+u*.21
   const shine=grad(c,195+center-70,y0,195+center+70,y0,'#b7b6b3','#d0ceca','#ffffff','#c6c4be','#a3a19d')
   print(c,'The End.',195,y0,35,serif,'center',shine,300,'italic',.5)
   const dy=Math.min(29,265/Math.max(1,stats.length))
   stats.forEach(([k,v],j)=>{
    c.save();c.globalAlpha*=phase(u,265+j*850/stats.length,830+j*850/stats.length)
    print(c,k+'  ·  '+v,195,y0+57+j*dy,Math.min(15,dy*.85),serif,'center','#d5d1cb',340)
    c.restore()
   })
   print(c,this._data.name,195,700,14,serif,'center','#c8c3ba',314,'italic',1.6)
   c.restore()
  }
  if(tail<840)print(c,'跳过片尾',367,796,12,sans,'right','#ffffff99')
  if(this.paused)print(c,'▶   继续',195,646,13)
 }
}
customElements.define('film-cabinet',FilmCabinet)
})()
