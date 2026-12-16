'use strict';
function renderer(canvas){
const gl=canvas.getContext("webgl2",{powerPreference:"high-performance",antialias:true,alpha:false,preserveDrawingBuffer:true});
if(!gl)throw Error('This walkthrough needs WebGL 2. Try Chrome or Edge with graphics acceleration enabled.');
const pg=gl.createProgram();
function compile(type,s){
 const sh=gl.createShader(type);gl.shaderSource(sh,'#version 300 es\n'+s);gl.compileShader(sh);
 if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(pg,sh)
}
compile(gl.VERTEX_SHADER,`
precision highp float;precision highp int;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 nor;
layout(location=2) in float matType;
layout(location=3) in vec2 uv0;
layout(location=4) in vec3 col;
layout(location=5) in vec3 day;
layout(location=6) in vec3 dusk;
layout(location=7) in float areaId;
out vec3 P,N,lightColor,base;
out vec2 uv;
flat out int m,role,zone;
uniform int theme;
uniform vec3 eye,forward,up,right;
uniform vec2 lens;
uniform float night;
void main(){
 P=pos*.001; N=nor;uv=uv0/900.;int code=int(matType+.5);m=code%16;role=code/16;zone=int(areaId+.5);base=col;
 bool skip=(role==4&&(theme==1||theme==2))||((role==3||role==5||role==6)&&theme!=0)||(role>=7&&role<=9&&theme!=role-6);
 if(skip){gl_Position=vec4(0.,0.,3.,1.);return;}
 lightColor=mix(day,dusk,night)*.01;
 vec3 dp=P-eye;float z=dot(dp,forward);
 gl_Position=vec4(dot(dp,right)*lens.x,dot(dp,up)*lens.y,1.00165*z-.078,z);
}`);
compile(gl.FRAGMENT_SHADER,`
precision highp float;precision highp int;
in vec3 P,N,lightColor,base;
in vec2 uv;
flat in int m,role,zone;
uniform int theme;
uniform float night;
uniform vec3 eye;
uniform vec2 size;
uniform sampler2D grain;
out vec4 fragColor;
float noise(vec2 k){return texture(grain,k/512.).x-.5;}
float fb(vec2 p){return .5*noise(p)+.26*noise(p*2.17)+.14*noise(p*4.21)+.1*noise(p*11.69);}
float edge(vec2 f,float th){
 vec2 w=fwidth(f)+.0001;
 vec2 t=1.-smoothstep(vec2(th)-w*.65,vec2(th)+w*.65,abs(fract(f+.5)-.5));
 return max(t.x,t.y)*clamp(1.-max(w.x,w.y)*1.62,0.,1.);
}
float hash(vec2 p){return fract(sin(dot(p,vec2(35.413,89.147)))*43546.6);}
// A material profile is shared across the same scene and camera.
vec3 tilework(vec2 world, vec3 accent){
 vec2 f=fract(world)-.5;
 vec2 p=abs(f);float r=length(p);
 vec3 ochre=vec3(.836,.533,.197),ivory=vec3(.96,.856,.661),ink=vec3(.116,.323,.31);
 float w=max(.004,fwidth(world.x)+fwidth(world.y))*.62;
 float petals=length(vec2(max(p.x,p.y)-.244,min(p.x,p.y)*1.69));
 vec3 col=mix(ivory,accent,1.-smoothstep(.185-w,.185+w,petals));
 col=mix(col,ink,1.-smoothstep(.03-w,.03+w,abs(p.x+p.y-.41)));
 col=mix(col,ochre,1.-smoothstep(.138-w,.138+w,r));
 col=mix(col,ink,1.-smoothstep(.069-w,.069+w,r));
 col=mix(col,accent,1.-smoothstep(.225-w,.225+w,length(p-.5)));
 col=mix(col,ochre,1.-smoothstep(.131-w,.131+w,length(p-.5)));
 return mix(col,ink,.26*edge(world,.006));
}
vec3 accent(int room){
 if(room==1)return vec3(.772,.345,.195);
 if(room==2)return vec3(.416,.49,.188);
 if(room==3)return vec3(.502,.103,.206);
 if(room==4)return vec3(.232,.457,.526);
 return vec3(.068,.555,.546);
}
vec3 masonry(vec2 q){
 vec2 t=q*vec2(2.075,4.705);
 t.x+=.5*mod(floor(t.y),2.);
 vec3 a=mix(vec3(.481,.397,.32),vec3(.747,.663,.51),hash(floor(t)));
 a+=.175*fb(q*6.6)+.095*noise(q*116.);
 return mix(a,vec3(.353,.313,.26),edge(t,.015));
}
void dress(inout vec3 c,inout float k,inout float sp,vec2 q,vec3 n){
 vec3 ac=accent(zone);
 bool med=theme==1,modern=theme==2,farm=theme==3;
 bool wall=m==1&&base.r>.845&&abs(n.y)<.1;
 bool beam=role==4;
 bool field=role==1&&n.y>.8;
 bool runner=role==2;
 vec3 chalk=vec3(.937,.927,.851);
 vec3 pop=zone==1?vec3(.83,.433,.294):zone==2?vec3(.608,.65,.303):zone==3?vec3(.573,.131,.231):vec3(.106,.576,.547);
 if(role==13&&n.y>.5){
   vec2 dz=P.xz-vec2(-7.21,4.637),dk=P.xz-vec2(-5.54,4.435);
   float v=min(length(dz),length(dk)+.426);
   float r=mix(v,P.z+.052*sin(P.x*4.),smoothstep(1.05,1.81,v));
   k=1.+.071*sin(99.*r)*clamp(1.-fwidth(r)*9.,0.,1.)+.29*noise(q*248.)+.072*noise(q*63.);
   c=vec3(.819,.792,.683);
   return;
 }
 if(role==12)return;
 if(m==4){
   if(distance(base,vec3(.204,.396,.404))<.025)c=zone==0?vec3(.016,.52,.55):ac;
   if(zone==1&&distance(base,vec3(.73,.502,.306))<.036)c=vec3(.786,.342,.191);
   if(zone==2&&(distance(base,vec3(.405,.467,.352))<.03||distance(base,vec3(.207,.386,.393))<.06))c=pop;
   if(zone==3&&base.r>base.g*1.6&&base.b>base.g*.81)c=pop;
   if(zone==0&&distance(base,vec3(.851,.671,.412))<.03)c=vec3(.96,.595,.129);
   if(zone==0&&distance(base,vec3(.51,.388,.29))<.03)c=vec3(.135,.539,.502);
   if(zone==0&&distance(base,vec3(.624,.396,.274))<.045)c=theme==0?base:(farm?vec3(.589,.337,.224):vec3(.871,.535,.168));
 }
 if(theme==0)return;
 if(field||runner){
   k=1.;
   if(med){
    bool patterned=runner||((zone==5||P.x>4.01&&P.z>7.4)&&P.z>7.4);
    bool yellow=!runner&&(zone==1||zone==4||base.r>.55||abs(P.z-5.82)<.325);
    vec2 tile=q*(yellow?vec2(1.613,1.613):vec2(1.145,1.609));
    vec3 kota=vec3(.386,.467,.455),sand=vec3(.853,.667,.369);
    c=yellow?sand:kota;
    if(patterned){
      tile=(q+vec2(1.06,.914))/.404;
      c=tilework(tile,ac);
      if(runner&&abs(P.x+1.06)>.696)c=abs(P.x+1.06)>.75?vec3(.253,.416,.369):sand;
    }
    k+=.123*fb(q*6.4)+.108*noise(q*200.)+.084*(hash(floor(tile))-.5);
    k-=.193*edge(tile,.0035);sp=.112;
   }else if(modern){
    c=runner?vec3(.649,.752,.737):vec3(.784,.775,.743);
    if(zone==1)c=vec3(.825,.745,.654);
    k+=.058*fb(q*4.)+.053*noise(q*183.)-.125*edge(q*.78,.0014);
    sp=.094;
   }else{
    vec2 t=q*vec2(1.558,2.422);t.x+=.51*mod(floor(t.y),2.);
    c=runner?vec3(.68,.389,.247):mix(vec3(.429,.416,.369),vec3(.561,.506,.416),hash(floor(t)));
    k+=.31*fb(q*12.)+.144*noise(q*144.)-.369*edge(t,.008);
    sp=.039;
   }
   return;
 }
 if(m==2||m==5){
  float val=base.r;
  bool dark=(val<.39),isPaint=base.g>base.r*1.02;
  if(med){
   c=dark?vec3(.165,.37,.376):val>.58?vec3(.888,.801,.628):vec3(.447,.671,.629);
   if(isPaint)c=mix(ac,chalk,.213);
   if(m==5)c=vec3(.883,.796,.611);
   if(zone>0&&zone<4)c=dark?mix(ac,vec3(.188,.14,.118),.61):mix(ac,chalk,.52);
   if(role==14)c=vec3(.856,.676,.415);
   k=.994+.089*fb(q*5.5)+.056*noise(q*229.);sp=.046;
  }else if(modern){
   c=dark?vec3(.161,.2,.214):vec3(.785,.823,.811);
   if(val>.559)c=vec3(.914,.909,.874);
   if(m==5||isPaint)c=mix(ac,chalk,m==5?.633:.344);
   if(role==14)c=vec3(.937,.924,.876);
   if(zone==5&&val>.4&&val<.6)c=vec3(.261,.314,.319);
   k=1.+.032*noise(q*348.);sp=.108;
  }else{
   if(beam||role==14){c=mix(base,vec3(.462,.351,.259),.47);k*=.94;sp=.03;}
   else{
    c=dark?vec3(.232,.265,.244):vec3(.742,.727,.625);
    if(val>.572)c=vec3(.612,.637,.531);
    if(isPaint)c=mix(ac,vec3(.236,.276,.231),.614);
    if(m==5)c=vec3(.687,.563,.387);
    k=1.+.176*fb(q*8.)+.093*noise(q*192.);sp=.023;
   }
  }
 }else if(m==1&&base.r>.845){
  c=med?vec3(.947,.94,.862):modern?vec3(.943,.958,.948):vec3(.886,.817,.696);
  if(wall){
   bool feature=(zone==0&&((n.z<-.61&&P.z>5.2&&P.z<5.63)||(n.z<-.61&&P.z>2.19&&P.z<2.63)||(n.x<-.64&&P.x>3.81&&P.z<8.22)))||
   (zone>0&&zone<4&&n.x>.65&&P.z<2.43);
   if(feature)c=mix(c,ac,med?.434:modern?.24:.253);
   if(farm&&zone==0&&n.z<-.64&&((P.z>2.27&&P.z<2.56)||(P.z>5.312&&P.z<5.569&&P.y<.02))){
    c=masonry(q);k=1.;
   }else if(med){k=1.+.105*fb(q*3.)+.106*fb(q*14.)+.05*noise(q*239.);}
   else if(modern)k=1.+.03*noise(q*129.);
   else k+=.117*fb(q*4.3);
  }
 }else if(m==12){
  if(modern){c=vec3(.62,.69,.684);k=.981+.046*noise(q*221.);}
  else if(med){c=vec3(.899,.831,.675);k=1.+.106*fb(q*15.);}
  else{c=masonry(q);k=1.;}
 }else if(m==7){
  if(zone==1)c=mix(c,vec3(.827,.405,.252),.631);
  if(zone==2)c=mix(c,ac,.807);
  if(zone==3)c=mix(c,ac,.58);
  if(modern){k=1.-.16*edge(q*vec2(2.8,1.4),.0029);c=mix(c,chalk,.258);}
 }else if(m==4){
  if(base.r>.655&&base.g>.56&&base.b<.61&&base.r>base.b+.16){
    c=med?mix(pop,chalk,.551):modern?vec3(.634,.684,.687):vec3(.789,.678,.521);
    if(farm)k+=.068*sin(108.*uv.x);
  }
  if(zone==0&&distance(base,vec3(.724,.608,.447))<.037){
   if(farm){vec2 t=floor(q*9.);k*=.812+.173*mod(t.x+t.y,2.);}
   if(med)c=vec3(.884,.809,.596);
  }
 }else if(m==8&&modern&&base.r>base.b+.093)c=vec3(.315,.334,.343);
 if(m==3&&modern){c=vec3(.788,.798,.772);k=1.+.057*noise(q*93.);sp=.098;}
}

vec3 art(vec2 u,int v){
 if(v==13){
 vec2 r=u*vec2(5.,6.);float h=hash(floor(r)+step(fract(r.x),fract(r.y))*.455);
 return h<.18?vec3(.85,.67,.26):h<.4?vec3(.18,.38,.39):h<.62?vec3(.71,.41,.17):h<.8?vec3(.39,.48,.39):vec3(.95,.8,.49);}
 if(v==14){
 vec2 p=(u-.5)*vec2(1.,1.5);float h=fb(p*8.)+fb(p*31.);
 return mix(vec3(.32,.09,.13),vec3(.96,.66,.55),smoothstep(-.14,.29,h+.16*sin(p.x*19.+p.y*8.)));}
 vec3 b=vec3(.89,.77,.56);
 if(length(u-vec2(.68,.63))<.138)b=vec3(.89,.42,.21);
 for(int i=0;i<5;i++){float t=float(i);
 if(u.y<.6-t*.097+.084*sin(u.x*6.+t*1.31)+.043*fb(u*8.))b=mix(vec3(.54,.63,.48),vec3(.077,.21,.199),t*.242);}
 return b;
}
vec3 screen(vec2 u){
 float x=u.x,y=u.y;
 vec3 sky=mix(vec3(.98,.65,.34),vec3(.11,.31,.44),smoothstep(.41,.96,y));
 float glow=length((u-vec2(.624,.51))*vec2(1.77,1.));
 sky+=vec3(.31,.22,.12)*exp(-6.*glow);
 if(glow<.065)sky=vec3(1.24,1.14,.87);
 if(y<.344){sky=mix(vec3(.09,.23,.29),vec3(.79,.65,.49),y*2.09);sky+=vec3(.5,.29,.123)*exp(-18.*abs(x-.626))+.119*noise(u*vec2(18.,120.));}
 for(int i=0;i<4;i++){
 float t=float(i),h=.59-.096*t+.067*sin(x*6.+t*1.82)+fb(vec2(x*12.,t*19.))*.19;
 if(y<h&&y>.387-t*.022)sky=mix(vec3(.36,.42,.44),vec3(.04,.15,.16),t*.32);}
 if(y<.07||y>.93)sky*=.17;
 return sky;
}
void main(){
 vec3 n=normalize(N),v=eye-P;float dist=length(v);v/=max(dist,.0001);
 float facing=abs(dot(n,v));
 vec2 q=abs(n.y)>.67?P.xz:(abs(n.x)>.68?P.zy:P.xy);
 vec3 albedo=base;float k=1.,spec=0.,alpha=1.;
 if(m==1){
 k+=.148*fb(uv*3.)+.128*fb(uv*19.)+.12*noise(uv*446.);
 }else if(m==2){
 vec2 t=uv;
 t.y+=.017*sin(3.41*t.x+t.y*10.)+.023*fb(t*vec2(2.7,5.));
 float gr=fb(t*vec2(4.,121.));
 k+=.401*gr+.109*noise(t*vec2(26.,504.))+.17*fb(t*vec2(2.4,13.));
 k+=.057*sin(t.y*127.+7.*gr)*clamp(1.-120.*fwidth(t.y),0.,1.);
 spec=.055;
 }else if(m==3){
 vec2 t=(q+vec2(.423,.237))*(base.r>.61?2.82:1.324);
 k+=.218*fb(t*4.7)+.11*fb(t*24.)+.125*noise(t*204.)+.077*(hash(floor(t))-.5);
 k-=.23*edge(t,.0023);spec=.083;
 }else if(m==4){
 k+=.127*noise(uv*482.)+.093*fb(uv*21.)+.048*noise(uv*vec2(18.,197.));
 }else if(m==5){
 vec2 b=q*vec2(92.,103.);vec2 a=abs(fract(b)-.5);
 float st=smoothstep(.285,.402,max(a.x,a.y));k+=mix(.119-st*.416,-.027,smoothstep(.12,.57,fwidth(b.x)));
 k+=.13*noise(uv*187.);
 }else if(m==6){
 k+=.22*fb(uv*6.)+.19*n.y+.08*sin(uv.x*35.+abs(uv.y-.5)*9.)*(1.-smoothstep(1.5,3.,dist));
 float line=1.-smoothstep(.009,.039,abs(uv.y-.5));k+=line*.16*(1.-smoothstep(1.5,3.,dist));
 }else if(m==7){
 vec2 t=q*vec2(9.,4.5);
 k+=.202*(hash(floor(t))-.5)+.103*noise(q*171.);
 albedo=mix(albedo,vec3(.71,.67,.58),edge(t,.012)*.69);spec=.141;
 }else if(m==8){
 vec3 r=reflect(-v,n);
 k+=.16*sin(r.y*4.)+.105*fb(q*vec2(71.,7.));
 spec=.298;
 }else if(m==10){
 alpha=.085+.195*pow(1.-facing,2.);spec=.268;
 }else if(m==12){
 vec2 t=q*vec2(2.51,5.86);t.x+=.5*mod(floor(t.y),2.);
 k+=.37*fb(q*10.)+.24*noise(q*110.)+.18*(hash(floor(t))-.5);
 k-=.34*edge(t,.011);
 }else if(m>=11&&m<15){albedo=art(uv,m);k+=.164*noise(uv*227.);
 }else if(m==15){albedo=screen(uv);}
 dress(albedo,k,spec,q,n);
 vec3 light=lightColor;
 if(theme==1||theme==2)light*=mix(vec3(.92,.949,.962),vec3(.967,1.013,1.044),night);
 if(m==6)light*=vec3(.71,.779,.682);
 vec3 color=albedo*k*light;
 if(spec>0.){
 float re=pow(1.-facing,3.);
 vec3 ref=reflect(-v,n);
 float hl=pow(max(0.,dot(ref,normalize(vec3(-.5,.75,-.41)))),12.);
 float sh=pow(max(0.,ref.y),6.);
 color+=spec*(.18+re*1.31+hl+.46*sh)*min(light,vec3(1.2));
 }
 float haze=smoothstep(7.,25.,dist);
 vec3 mist=mix(vec3(.88,.914,.826),vec3(.067,.111,.173),night);
 color=mix(color,mist,haze*(m==6?.45:.33));
 color=1.-exp(-1.13*max(color,vec3(.0)));
 color=pow(color,vec3(1.098))*1.26;
 if(m==9||m==15)color=mix(color,albedo*light,.66);
 color=mix(vec3(dot(color,vec3(.25,.62,.13))),color,1.072);
 vec2 c=gl_FragCoord.xy/size-.5;color*=1.027-.285*dot(c,c);
 fragColor=vec4(color,alpha);
}`);
gl.linkProgram(pg);if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pg));
gl.useProgram(pg);
let loc=n=>gl.getUniformLocation(pg,n);
let u={};for(let k of ['eye','night','theme','lens','size','right','forward','up'])u[k]=loc(k);
let bytes=s=>{if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s);let b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<a.length;i++)a[i]=b.charCodeAt(i);return a};
const vao=gl.createVertexArray();gl.bindVertexArray(vao);
let vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,bytes(mesh),gl.STATIC_DRAW);
let ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,bytes(faces),gl.STATIC_DRAW);
let attr=(i,n,t,norm,off)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,norm,24,off)};
attr(0,3,gl.SHORT,false,0);attr(1,3,gl.BYTE,true,6);attr(2,1,gl.UNSIGNED_BYTE,false,9);attr(3,2,gl.SHORT,false,10);attr(4,3,gl.UNSIGNED_BYTE,true,14);attr(5,3,gl.UNSIGNED_BYTE,false,17);attr(6,3,gl.UNSIGNED_BYTE,false,20);attr(7,1,gl.UNSIGNED_BYTE,false,23);
let tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
let noise=new Uint8Array(512*512),seed=843;for(let i=0;i<noise.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;noise[i]=seed>>>24}
gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,512,512,0,gl.RED,gl.UNSIGNED_BYTE,noise);
gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
const {sin,cos,abs,tan}=Math;
let total=faces.length*3/16;
function render(cam,quality=1){
 let {x,z,yaw:a,pitch:p,night:night,fov}=cam,y=cam.floor+1.536+(cam.eyeAdjust||0);
 if(cam.floor===0){
  if(z>11.53&&x<-.1)y-=.36*Math.min(1,Math.max(0,(z-12.77)/.8,(-x-2.09)/.35));
  if(z>13.48&&x>=-.1)y-=.36*Math.min(1,(z-13.48)/.763);
  if(z>7.41&&z<9.604&&x>5.29)y-=.23*Math.min(1,(x-5.29)/.735);
 }
 if(cam.floor===-3.15&&x<-4.16&&z>2.42)y-=.083;
 if(cam.floor===-6.3&&x<-2.172)y-=.451*Math.min(1,Math.max(0,(.366-z)/.986,(-5.38-x)/.682));
 let mult=Math.min(devicePixelRatio||1,1.65,2130/innerWidth,1360/innerHeight)*quality;
 let w=Math.round(innerWidth*mult),h=Math.round(innerHeight*mult);
 if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}
 let Y=tan(fov/2)*Math.max(1,Math.min(1.35,h/w)),X=w/h*Y;
 let R=[cos(a),0,sin(a)],F=[sin(a)*cos(p),sin(p),-cos(a)*cos(p)],U=[-sin(a)*sin(p),cos(p),cos(a)*sin(p)];
 gl.uniform1i(u.theme,cam.theme||0);gl.uniform3f(u.eye,x,y,z);gl.uniform3fv(u.right,R);gl.uniform3fv(u.forward,F);gl.uniform3fv(u.up,U);gl.uniform1f(u.night,night);gl.uniform2f(u.lens,1/X,1/Y);gl.uniform2f(u.size,w,h);
 gl.clearColor(.777-.74*night,.854-.79*night,.92-.787*night,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 let fr=[F];for(let s of [-1,1]){fr.push(F.map((d,i)=>d*X+s*R[i]));fr.push(F.map((d,i)=>d*Y+s*U[i]))}
 let visible=[];
 for(let cell of clusters){
 let [idx,len,u,v,w,dx,dy,dz]=cell;u-=x;v-=y;w-=z;
 if(fr.some(([a,b,c])=>u*a+v*b+w*c+abs(a)*dx+abs(b)*dy+abs(c)*dz<-.01))continue;
 visible.push([u*u+v*v+w*w,idx,len])}
 visible.sort((a,b)=>a[0]-b[0]);
 for(let [d,idx,len] of visible)gl.drawElements(gl.TRIANGLES,len,gl.UNSIGNED_INT,idx*4);
 gl.enable(gl.BLEND);gl.depthMask(false);gl.drawElements(gl.TRIANGLES,Math.floor(total-triangles),gl.UNSIGNED_INT,triangles*4);gl.depthMask(true);gl.disable(gl.BLEND);
}
return render
}

