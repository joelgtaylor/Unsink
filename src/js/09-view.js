/* ───────── camera, hands and drawing ───────── */
const cam={r:[1,0,0],u:[0,1,0],f:[0,0,1],tan:.68};let W=0,Hh=0,R=null,frame=0,fade=0,rev=0,time=0,full=true;const BL=5;
function setCam(){const c=Math.cos(me.pitch);cam.f=[Math.sin(me.yaw)*c,Math.sin(me.pitch),Math.cos(me.yaw)*c];const r=norm(cross(cam.f,[0,1,0])),u=cross(r,cam.f),k=me.roll;cam.r=add(r.map(x=>x*Math.cos(k)),u,Math.sin(k));cam.u=add(u.map(x=>x*Math.cos(k)),r,-Math.sin(k))}
/* right hand through one breaststroke: [phase, wrist, finger direction, palm normal, curl]; the left is its mirror */
const KEYS=[[0,[.42,-.62,4.1],[-.10,.42,1],[.15,-1,.05],.08],[.20,[.62,-.60,4.4],[.10,.38,1],[.5,-.85,0],.05],[.42,[2.05,-.62,3.75],[.75,.42,.75],[.55,-.25,-.8],.16],[.60,[2.25,-1.15,2.6],[.95,-.15,.25],[.1,-.35,-.95],.22],[.76,[1.0,-1.45,2.2],[-.45,.25,.85],[-.75,-.6,-.2],.25],[.88,[.45,-1.05,2.9],[-.2,.45,.9],[-.35,-.95,.25],.14],[1,[.42,-.62,4.1],[-.10,.42,1],[.15,-1,.05],.08]];
const mix3=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
function pose(ph){let i=0;while(i<KEYS.length-2&&ph>=KEYS[i+1][0])i++;const A=KEYS[i],B=KEYS[i+1];let t=(ph-A[0])/(B[0]-A[0]);t=t*t*(3-2*t);return[mix3(A[1],B[1],t),mix3(A[2],B[2],t),mix3(A[3],B[3],t),mix(A[4],B[4],t)]}
let hA=new Float32Array(NH*8),hB=new Float32Array(NH*8),hS=[],hw=0,holdT=0,blowT=0,reach=0;
function handPose(dt){hw=mix(hw,me.go,Math.min(1,dt*4));holdT=mix(holdT,held>=0?1:0,Math.min(1,dt*7));blowT=Math.max(0,blowT-dt*1.6);hS=[];
 const sway=time*1.1;[1,-1].forEach((s,h)=>{const st=pose((me.ph+(s<0?.012:0))%1),idle=[[1.55+.16*Math.sin(sway+h),-.98+.10*Math.sin(sway*1.3+h*2),3.15+.14*Math.cos(sway+h)],[.12+.12*Math.sin(sway+h),.55,1],[.25,-1,.1],.24+.05*Math.sin(sway+h)];
  let P=[0,1,2].map(i=>mix3(idle[i],st[i],hw));P.push(mix(idle[3],st[3],hw));
  if(blowT>0){const k=Math.sin(Math.min(1,blowT)*Math.PI);P=[mix3(P[0],[.75,-.35,4.3],k),mix3(P[1],[.25,.75,.7],k),mix3(P[2],[-.2,-.5,.9],k),mix(P[3],.05,k)]}
  if(holdT>.01){const r=held>=0?REACH[obj[held].k]:3;const k=holdT;P=[mix3(P[0],[1.75,-1.35-.02*r,4.6],k),mix3(P[1],[-.12,.05,1],k),mix3(P[2],[-.85,.25,.25],k),mix(P[3],.20,k)]}
  /* knees-free physics: keep the whole thing in portrait too */
  const asp=Math.min(1,W/Hh*1.15);const Wr=[P[0][0]*s*mix(.62,1,asp),P[0][1]*(W<Hh?1.35:1),P[0][2]],Fd=norm([P[1][0]*s,P[1][1],P[1][2]]);let Nn=[P[2][0]*s,P[2][1],P[2][2]];Nn=norm(add(Nn,Fd,-dot(Nn,Fd)));const T=cross(Nn,Fd).map(x=>x*s),c=P[3],o=h*NH*4,Z=1.28,at=(x,y,z)=>add(add(add(Wr,Fd,x*Z),T,y*Z),Nn,z*Z);
  let n=0;const cap=(p,q,r1,r2)=>{const z=n<NH-1?Z:1;hA.set([...p,r1*z],o+n*4);hB.set([...q,r2*z],o+n*4);n++};
  const ln=[.66,.76,.70,.54],kn=[.86,.90,.86,.78];const K=i=>at(kn[i],.30-.195*i,0);
  cap(Wr,K(0),.20,.15);cap(Wr,add(K(1),K(2)).map(x=>x/2),.21,.16);cap(Wr,K(3),.19,.13);
  for(let i=0;i<4;i++){const sp=(1.5-i)*.17,k=c*(1+.18*i),d1=[Math.cos(k),sp,Math.sin(k)],d2=[Math.cos(k*2.4),sp,Math.sin(k*2.4)],m=at(kn[i]+d1[0]*ln[i]*.55,.30-.195*i+d1[1]*ln[i],d1[2]*ln[i]*.55),e=add(add(add(m,Fd,d2[0]*ln[i]*.45*Z),T,d2[1]*ln[i]*.4*Z),Nn,d2[2]*ln[i]*.45*Z);cap(K(i),m,.122,.108);cap(m,e,.108,.082)}
  cap(at(.22,.20,.03),at(.66,.52,.14),.15,.095);
  const sh=[1.7*s,-2.1,-.3],E=add(Wr,norm(add(add(sh,[.7*s,-.5,0]),Wr,-1)),2.5);cap(E,add(Wr,Fd,-.06),.34,.205);
  const mid=add(Wr,Fd,.75);hS.push(...add(mid,E.map((x,i)=>(x-mid[i])*.40)),2.75);
  const w=add(add(add(me.p,cam.r,Wr[0]*1.3),cam.u,Wr[1]*1.3),cam.f,Wr[2]*1.25);me.hands.splice(h*4,4,...w,dir>0?.55*hw:0)})}
function targets(w,h){if(R&&R.w===w&&R.h===h)return;R?.del();const m=tex(w,h,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,true),bl=[];let p=w,q=h;for(let i=0;i<BL;i++){p=Math.max(2,Math.ceil(p/2));q=Math.max(2,Math.ceil(q/2));bl.push(tex(p,q,gl.R11F_G11F_B10F,gl.RGB,gl.HALF_FLOAT,true))}R={w,h,m,bl,del(){m.del();bl.forEach(x=>x.del())}}}
function view(){to(vw);use('view');bind('uP',0,a.t);bind('uW',2,ws.t);tri()}
function render(q){const sc=Math.round(mix(.3,1,q)*20)/20;targets(Math.max(8,Math.round(W*sc)),Math.max(8,Math.round(Hh*sc)));
 view();
 to(R.m);use('draw');bind('uS',0,vw.t);solidU(pack());boxU(1);F('uRes',R.w,R.h);F('uCam',...me.p);gl.uniformMatrix3fv(L('uBasis'),false,[...cam.r,...cam.u,...cam.f]);F('uTan',cam.tan);F('uF',frame%64);F('uT',time);I('uSteps',Math.round(mix(52,104,q)));
 const rm=L_.room||[[0,-9,0],[0,-9,0]];F('uI0',rm[0][0],rm[0][1]+FL-1,rm[0][2]);F('uI1',rm[1][0],rm[1][1]+FL,rm[1][2]);const orb=obj.find(o=>o.k===2&&o.live),pl=L_.pearl;F('uG',...(orb?orb.p:pl?[pl[0],FL+pl[1]+.5*Math.sin(time*1.1),pl[2]]:[0,0,0]),won?0:orb||pl?1:0);
 gl.uniform4fv(L('uHa'),hA);gl.uniform4fv(L('uHb'),hB);gl.uniform4fv(L('uHs'),hS);tri();
 use('down');for(let i=0;i<BL;i++){const s=i?R.bl[i-1]:R.m;to(R.bl[i]);bind('uS',0,s.t);F('uPx',1/s.w,1/s.h);F('uTh',i?0:.75);tri()}
 use('up');gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.SRC_ALPHA);for(let i=BL-1;i>0;i--){const s=R.bl[i],d=R.bl[i-1];gl.bindFramebuffer(gl.FRAMEBUFFER,d.f);gl.viewport(0,0,d.w,d.h);bind('uS',0,s.t);F('uPx',1/s.w,1/s.h);F('uOut',1/d.w,1/d.h);tri()}gl.disable(gl.BLEND);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,Hh);use('post');bind('uS',0,R.m.t);bind('uBl',1,R.bl[0].t);F('uRes',W,Hh);F('uE',1.6*fade*fade*(3-2*fade));F('uF',frame%64);F('uRev',rev);tri()}

