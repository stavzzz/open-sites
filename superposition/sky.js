const sky=(()=>{
 const canvas=document.getElementById('sky'), frame=document.getElementById('frame')
 const c=canvas.getContext('2d'), tau=2*Math.PI, {sin,cos}=Math
 const gold='#ffc579', blue='#7fbeff', white='#fff5dc'
 const mix=(a,b,u)=>a+(b-a)*u
 const clamp=v=>Math.max(0,Math.min(1,v))
 const ease=v=>clamp(v)**2*(3-2*clamp(v))
 let w,h,x,y,side,dpr,idx=0,still=false,dirty=true
 let age=0,t=0,px=0,py=0,tx=0,ty=0,target=0,value=0,paused=false
 const dust=Array.from({length:1700},()=>[Math.random(),Math.random(),Math.random(),Math.random()])
 function size(){
  w=innerWidth;h=innerHeight;dpr=Math.min(devicePixelRatio,2,2200/w)
  canvas.width=w*dpr;canvas.height=h*dpr
  const rect=frame.getBoundingClientRect()
  side=rect.width;x=rect.left+side/2;y=rect.top+side/2
  c.setTransform(dpr,0,0,dpr,0,0);dirty=true
 }
 window.addEventListener('resize',size)
 window.addEventListener('pointermove',e=>{
  tx=2*e.clientX/w-1;ty=2*e.clientY/h-1
 })
 function glow(a,b,r,color,alpha){
  const g=c.createRadialGradient(a,b,0,a,b,r)
  g.addColorStop(0,color);g.addColorStop(.32,color+'55');g.addColorStop(1,color+'00')
  c.fillStyle=g;c.globalAlpha=alpha;c.fillRect(a-r,b-r,2*r,2*r)
 }
 function line(a,b,u,v,color,alpha,width=1){
  c.beginPath();c.moveTo(a,b);c.lineTo(u,v);stroke(color,alpha,width)
 }
 function stroke(color,alpha,width=1){
  c.strokeStyle=color;c.globalAlpha=alpha;c.lineWidth=width;c.stroke()
 }
 function ring(a,b,r,color,alpha,width=1,ratio=1,angle=0){
  c.beginPath();c.ellipse(a,b,r,r*ratio,angle,0,tau);stroke(color,alpha,width)
 }
 function dot(a,b,r,color,alpha=1){
  c.fillStyle=color;c.globalAlpha=alpha;c.beginPath();c.arc(a,b,r,0,tau);c.fill()
 }
 function spark(a,b,r,color,alpha=1){
  glow(a,b,r*2,color,.55*alpha)
  glow(a,b,r*.58,white,alpha)
  c.fillStyle=white;c.globalAlpha=alpha
  c.beginPath()
  for(let i=0;i<8;i++){
   const angle=tau*i/8, s=r*(i%2?.06:i%4?.8:1.25)
   c.lineTo(a+s*cos(angle),b+s*sin(angle))
  }
  c.closePath();c.fill()
 }
 function label(str,a,b,font,color=white){
  c.globalAlpha=1;c.fillStyle=color;c.textAlign='center';c.font=font;c.fillText(str,a,b)
 }
 function field(zoom){
  c.globalCompositeOperation='lighter'
  for(let i=0;i<dust.length;i++){
   const [u,v,l,q]=dust[i]
   const z=(l+t*.009)%1, scale=.62+.64*z
   const a=(u-.5)*w*2*scale, b=(v-.5)*h*2*scale
   const sx=w/2+a+px*z*16,sy=h/2+b+py*z*16
   const color=i%4===0?gold:i%3===0?blue:white
   const alpha=(.37+.23*sin(2*t*q+i))*sin(Math.PI*z)*(.35+.72*q)
   if(zoom>.02)line(sx,sy,sx+a*zoom*.21,sy+b*zoom*.21,color,alpha*.9,.45+q)
   if(i%51===0)spark(sx,sy,3+6*q,color,alpha)
   else{c.fillStyle=color;c.globalAlpha=alpha;const r=.6+1.5*q*z;c.fillRect(sx,sy,r,r)}
  }
  c.globalAlpha=1
 }
 function orrery(r,turn,n=120){
  ring(0,0,r+28,gold,.3)
  ring(0,0,r+6,gold,.44)
  ring(0,0,r,white,.35)
  for(let i=0;i<n;i++){
   const a=i*tau/n+turn, d=i%10===0?20:i%5===0?11:6
   line(r*cos(a),r*sin(a),(r-d)*cos(a),(r-d)*sin(a),gold,.56,i%10===0?2:1)
   if(i%20===0)spark((r+6)*cos(a),(r+6)*sin(a),i%40?9:16,gold,.85)
  }
 }
 function vortex(a,b,spread,stretch,spin,angle){
  c.save();c.translate(a,b);c.rotate(angle)
  for(let i=0;i<1100;i++){
   const [u,v,l,q]=dust[i], radius=(.06+.94*u)*spread
   const phase=spin/(u+.22)+4*u+Math.PI*(i%2)+q*.6
   const z=sin(phase)*radius, depth=880/(880-z)
   const sx=radius*cos(phase)*depth,sy=(z*stretch+(v-.5)*l*radius*.37)*depth
   const r=(.75+2.4*l*l)*depth
   c.fillStyle=i%2?blue:gold;c.globalAlpha=(1-u*.8)*(.25+.75*v)
   c.fillRect(sx,sy,r,r)
   if(i%91===0)spark(sx,sy,7*l+6,i%2?blue:gold,.9)
  }
  c.restore()
 }
 function divinity(){
  c.save();c.translate(0,-158)
  for(let i=0;i<4;i++){
   const a=t*(i%2?.13:-.08)+i*1.7, r=i%2?333:377
   const ax=r*cos(a),ay=r*sin(a)
   spark(ax,ay,14+5*sin(2*t+i),i%2?blue:gold,.73)
   for(let j=0;j<42;j++){
    const p=a-j*.004*(i%2?1:-1)
    dot(r*cos(p),r*sin(p),1.6,gold,.7-j/60)
   }
  }
  c.restore()
  if(idx===6){
   for(let i=0;i<5;i++){
    const a=t*.21+tau*i/5, r=285+38*sin(t*.27+i)
    const ax=cos(a)*r,ay=sin(a)*r*.81
    glow(ax,ay,110,i%2?gold:blue,.68)
    c.globalCompositeOperation='source-over'
    dot(ax,ay,49,'#040a19')
    c.globalCompositeOperation='lighter'
    ring(ax,ay,50,i%2?gold:blue,.8,2)
    ring(ax,ay,75,white,.7,1.6,.23,-.66+i*.1)
    spark(ax+45*cos(a),ay+45*sin(a),14,gold)
   }
  }
  vortex(0,223,idx===10?339:232,.23+.13*py,t*.42,px*.3)
  spark(0,223,40+12*sin(2*t),gold)
  glow(0,223,142,gold,.22+.07*sin(t*2))
 }
 function calendar(){
  c.save();c.rotate(.015*px)
  orrery(374,t*.024,240)
  for(let i=0;i<12;i++)ring(0,0,352-i*3,i%2?blue:gold,.25,.95,.43+.1*sin(t*.23),tau*i/12+t*.045)
  const places=idx===1?['МОСКВА','КОЛОМБО']:['СТАРЫЙ СТИЛЬ','НОВЫЙ СТИЛЬ']
  const dates=idx===1?['24','25']:['25','07']
  const times=idx===1?['21:48','00:18']:['Юлианский','Григорианский']
  for(let i=0;i<2;i++){
   c.save()
   const s=i?1:-1,k=i?gold:blue
   c.translate(s*166,s*(73+12*sin(t*.46)))
   c.globalCompositeOperation='source-over'
   dot(0,0,172,'#060b15',.98)
   c.globalCompositeOperation='lighter'
   glow(0,0,199,k,.13)
   ring(0,0,175,k,.8,1.4)
   for(let j=0;j<60;j++){
    const a=tau*j/60+s*t*.035
    line(162*cos(a),162*sin(a),168*cos(a),168*sin(a),k,.56,j%5?1:4)
   }
   label(places[i],0,-91,'600 23px Manrope, sans-serif',k)
   label(dates[i],0,1,'500 106px "Cormorant Garamond",serif')
   label(idx===2&&i?'января':'декабря',0,61,'italic 500 41px "Cormorant Garamond",serif')
   label(times[i],0,111,'500 '+(idx===1?36:22)+'px Manrope,sans-serif',k)
   c.restore()
  }
  spark(0,0,29,gold);c.restore()
 }
 function soul(){
  c.save()
  c.translate(0,-22)
  orrery(367,.03*t)
  for(let i=0;i<85;i++){
   const a=t*.21+i*.019+px*.27
   for(const s of [-1,1]){
    c.beginPath()
    for(let j=0;j<=108;j++){
     const u=j*tau/108, v=cos(u)
     const ax=(1+sin(u))*(146+i*.43)+35*sin(2*u+a)
     const ay=v*(175+i*1.06)*cos(a*.8)+78*sin(2*u+a)-ax*.53
     c.lineTo(s*ax,ay)
    }
    stroke(s<0?blue:gold,.16,.94)
   }
  }
  glow(0,-71,130,white,.27)
  for(let i=0;i<1400;i++){
   const [u,v,l]=dust[i], head=i<290, a=v*tau+t*.23
   const r=head?35*sin(u*Math.PI):28+34*Math.exp(-((u-.13)**2)*64)+u**3*86
   const ax=r*cos(a), ay=head?-110-37*cos(u*Math.PI):u*290-65
   dot(ax,ay,1+l,white,.24+.64*l)
  }
  ring(0,-107,60,gold,.6,1.4);spark(0,-18,39,gold)
  vortex(0,220,226,.22,t*.3,-.04)
  c.restore()
 }
 function slits(){
  const gap=94
  glow(0,-185,330,blue,.12)
  for(let j=0;j<6;j++)line(-285,-335+(t*52+j*35)%175,285,-335+(t*52+j*35)%175,blue,.2)
  for(const [a,b] of [[-348,-106],[-82,82],[106,348]])line(a,-160,b,-160,gold,.94,6)
  c.save();c.beginPath();c.rect(-352,-158,704,363);c.clip()
  for(const s of [-1,1]){
   const k=s<0?blue:gold
   for(let j=0;j<20;j++){
    const r=(t*52+j*35)%700
    c.beginPath();c.arc(s*gap,-158,r,0,Math.PI);stroke(k,.38*(1-r/770),2)
   }
   for(let j=0;j<420;j++){
    const [u,v,l]=dust[j], p=(t*.18+u)%1
    dot(mix(s*gap,(v-.5)*730,p),-158+363*p,l*2+.5,k,.78)
   }
  }
  c.restore()
  for(const s of [-1,1]){
   spark(s*gap,-160,23,s<0?blue:gold)
   if(value>0)ring(s*gap,-160,28,white,value,4)
  }
  for(let i=-350;i<350;i+=2){
   const prob=Math.exp(-i*i/57000)*mix(cos(i*.043)**2,.52,value)
   line(i,210,i,292,white,.08+.85*prob,2)
   if(i%8===0)glow(i,251,45,gold,prob*.18)
  }
  label(value>.5?'ПУТИ РАЗЛИЧИМЫ':'ПУТИ НЕРАЗЛИЧИМЫ',0,357,'600 26px Manrope,sans-serif',gold)
 }
 function waves(){
  const phase=value*Math.PI
  for(const [i,k] of [blue,gold,white].entries()){
   const off=(i-1)*225
   line(-355,off,355,off,k,.24)
   for(let j=-15;j<=15;j++){
    c.beginPath()
    for(let ax=-337;ax<=337;ax+=4){
     const a=ax*.024-t*2, offset=j*.036
     const u=sin(a+offset),v=sin(a+offset+phase)
     const wave=[u,v,u+v][i]
     c.lineTo(ax,off+wave*(57+j*.8))
    }
    stroke(k,j?.18:.96,j?1.1:3.5)
   }
   label(['A','Б','A + Б'][i],-380,off+9,'500 26px Manrope,sans-serif',k)
   spark(0,off+57*[sin(-2*t),sin(phase-2*t),sin(-2*t)+sin(phase-2*t)][i],19,k)
  }
  label(value>.5?'ПРОТИВОФАЗА':'В ОДНОЙ ФАЗЕ',0,405,'600 26px Manrope,sans-serif',white)
 }
 function porcelain(){
  spark(0,-415,29+9*sin(4*t),gold)
  vortex(56,25,132+175*value,.32,t*(.66+value*.8),.28)
  for(let i=0;i<36;i++){
   const n=i<6?6:i<18?12:18, r=(n*4+2)*(1-value)
   const a=i*tau/n+t*.28+value*tau
   dot(56+r*cos(a),25+r*sin(a)*.68,9-n*.23,blue,1-value)
  }
  glow(56,25,78,blue,.5)
 }
 const scenes=[divinity,calendar,calendar,soul,slits,waves,divinity,porcelain]
 let lastTick=0
 function draw(){
  const frozen=still||paused
  if(!dirty&&frozen)return
  if(!dirty&&performance.now()-lastTick<24)return
  const dt=dirty?0:Math.min(.12,(performance.now()-lastTick)/1000)
  lastTick=performance.now();dirty=false
  if(!still){age+=dt;t+=dt;px+=.055*(tx-px);py+=.055*(ty-py)}
  value=still?target:mix(value,target,1-Math.exp(-dt*5))
  const shift=idx===9?ease(age/2.5):0
  const burst=still?0:idx===9?Math.exp(-((age-3.55)**2)*3):idx?Math.exp(-age*4):0
  c.clearRect(0,0,w,h);field(burst);c.save()
  c.translate(mix(x,w/2,shift),mix(y,h/2,shift))
  const scale=mix(side,Math.max(side,Math.min(w,h)*1.22),shift)/1000
  c.scale(scale,scale)
  if(idx===8||idx===9)drawCosmos(c,t,idx===9?age:-1,px,py)
  else if(idx===10)divinity()
  else scenes[idx]()
  c.restore()
 }
 return {
  start(i,motionOff){
   idx=i;still=motionOff;age=still?6:0;value=target=0;paused=false;size()
  },
  switch(active){target=+active;paused=false;dirty=true},
  pause(active){paused=active&&idx!==0&&idx!==10},
  get revealed(){return age>4.45},draw
 }
})()
