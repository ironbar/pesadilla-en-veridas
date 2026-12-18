'use strict';
// Navigation grid derived from the same furniture and walls as the player.
// The middle of the U-shaped landing is the only link between floors.
window.makeHunt=function(T,world,floors,rise,actor,impact,sound,post){
 const blind=actor.blind,chef=actor.kitchen,inside=p=>p.l===-1&&p.x>14&&p.x<28&&p.z>17&&p.z<22.5
 const W=175,D=113,N=W*D,L=N*3,R=.27
 const grid=new Uint8Array(L),parents=new Int32Array(L),queue=new Int32Array(L)
 const pos=i=>({x:(i%W+.5)/5,z:(Math.floor(i/W)%D+.5)/5,l:Math.floor(i/N)-1})
 const id=(x,z,l)=>(l+1)*N+Math.floor(z*5)*W+Math.floor(x*5)
 const stairs=p=>p.x>14&&p.x<22&&p.z>7.5&&p.z<12
 const height=p=>(p.l+(stairs(p)?(p.x<18?1:-1)*.5*Math.max(0,Math.min(1,(11.8-p.z)/2.8)):0))*rise
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 function open(x,z,l,r){
  if(x<r||x>35-r||z<r||z>22.5-r||x>19.19&&x<22&&z>13.32&&z<15.35)return false
  return !floors[l].walls.some(([a,b,c,d])=>x>a-r&&x<b+r&&z>c-r&&z<d+r)
 }
 for(let i=0;i<L;i++){
  const {x,z,l}=pos(i)
  grid[i]=+(open(x,z,l,R)&&(!chef||l===-1&&x>14.35&&x<27.65&&z>17.35&&z<22.15))
  if(stairs({x,z})&&(l===1&&x<18||l===-1&&x>=18))grid[i]=0
 }
 function link(i,d){
  const col=i%W,row=Math.floor(i/W)%D
  if(row>=38&&row<45){
   if(col===89&&d===1)return i+1+N
   if(col===90&&d===-1)return i-1-N
  }
  return i+d
 }
 function nearest(p){
  const j=id(p.x,p.z,p.l)
  if(grid[j])return j
  let best=-1,d=Infinity
  for(let u=-5;u<=5;u++)for(let v=-5;v<=5;v++){
   const i=j+u+v*W
   if(grid[i]&&dist(pos(i),p)<d){best=i;d=dist(pos(i),p)}
  }
  return best
 }
 function path(a,b){
  const from=nearest(a),to=nearest(b)
  if(from<0||to<0)return []
  parents.fill(-1);parents[from]=from;queue[0]=from
  let n=1
  for(let h=0;h<n&&parents[to]<0;h++){
   const i=queue[h]
   for(const d of [-1,1,W,-W]){
    const j=link(i,d)
    if(grid[j]&&parents[j]<0){parents[j]=i;queue[n++]=j}
   }
  }
  if(parents[to]<0)return []
  let result=[]
  for(let i=to;i!==from;i=parents[i])result.push(pos(i))
  return result.reverse()
 }
 // Segment against expanded boxes. Never skip a landing transition when smoothing.
 function line(a,b,r,closed=false){
  if(a.l!==b.l){
   // The two halves of each landing share the same height.
   if(r>.05||!stairs(a)||!stairs(b)||a.z>8.95||b.z>8.95||Math.abs(height(a)-height(b))>.1)return false
  }
  if(closed&&a.l===0&&(a.x-19.44)*(b.x-19.44)<0){
   const t=(19.44-a.x)/(b.x-a.x),z=a.z+(b.z-a.z)*t
   if(z>=12&&z<13.34)return false
  }
  const dx=1/(b.x-a.x||1e-9),dz=1/(b.z-a.z||1e-9)
  for(const [x,X,z,Z] of floors[a.l].walls){
   const u=(x-r-a.x)*dx,v=(X+r-a.x)*dx,w=(z-r-a.z)*dz,q=(Z+r-a.z)*dz
   if(Math.max(0,Math.min(u,v),Math.min(w,q))<=Math.min(1,Math.max(u,v),Math.max(w,q)))return false
  }
  return true
 }
 const {root,pose}=actor
 // The office post pass expects display colors. Three writes linear RGB
 // into intermediate targets, unlike its direct-to-screen output.
 if(post)root.traverse(o=>{
  if(o.material?.isMeshStandardMaterial)o.material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <colorspace_fragment>',
    'gl_FragColor = sRGBTransferOETF(gl_FragColor);')
  }
 })
 world.add(root)
 const damage=makeDamage(T,world,actor),health=damage.state
 // Rotate around local shoulders and hips, independent of the facing direction.
 const spread=[]
 for(const r of actor.anatomy){
  if(r.secondary||r.type!=='arm'&&r.type!=='leg')continue
  const arm=r.type==='arm',side=r.side|| (r.node.name.endsWith('derecha')?-1:1)
  const joint=chef||blind?r.node:r.node.parent
  const pivot=new T.Group()
  pivot.position.copy(joint.position)
  pivot.position.x+=side*(arm?(chef?182:165):99)
  joint.parent.add(pivot)
  joint.position.sub(pivot.position)
  pivot.add(joint)
  spread.push({pivot,angle:side*(arm?(side>0?.86:.54):(side>0?.12:.27))})
 }
 let fall=0,turn=0
 function collapse(dt){
  if(fall>=1)return
  if(!fall){
   // Prefer falling backwards, but turn into the aisle when furniture blocks it.
   turn=0
   for(const offset of [0,.52,-.52,1,-1,1.55,-1.55,2.2,-2.2,Math.PI]){
    const a=angle+offset
    if(line(p,{x:p.x-1.31*Math.sin(a),z:p.z-1.31*Math.cos(a),l:p.l},.23)){
     turn=offset;break
    }
   }
  }
  fall=Math.min(1,fall+dt/1.06)
  const ease=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)}
  const reach=ease(fall/.74),land=ease((fall-.12)/.69)
  const bounce=.064*Math.sin(Math.PI*ease((fall-.81)/.19))
  const yaw=angle+turn*reach,tilt=-Math.PI*.5*land+bounce
  pose(time,phase,Math.min(1,speed/1.24)*(1-reach),0,0,2,0)
  actor.rest?.(reach,Math.sin(Math.PI*reach))
  for(const s of spread)s.pivot.rotation.z=s.angle*ease(fall/.91)
  root.rotation.set(tilt,yaw,0,'YXZ')
  const dx=Math.sin(yaw),dz=Math.cos(yaw)
  root.position.set(p.x+.24*land*dx,height(p)+.13*land,p.z+.24*land*dz)
  damage.tick(0)
  if(fall===1)root.position.y+=height(p)+.021-damage.lowest(root)
  shadow.rotation.order='YXZ';shadow.rotation.y=yaw
  shadow.scale.set(1+.23*land,1+1.7*land,1)
  shadow.position.set(p.x-.52*land*dx,height(p)+.023,p.z-.52*land*dz)
 }
 const fill=new T.HemisphereLight(0xe0ebff,0xb3a59c),key=new T.DirectionalLight(0xffe8ce),rim=new T.DirectionalLight(0xa5ceff)
 key.position.set(-3,5,2);rim.position.set(2,4,-4);if(!chef&&!blind)world.add(fill,key,rim)
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64
 const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(32,32,1,32,32,32)
 g.addColorStop(0,'#000b');g.addColorStop(1,'#0000');ctx.fillStyle=g;ctx.fillRect(0,0,64,64)
 const shadow=new T.Mesh(new T.PlaneGeometry(1.22,.83),new T.MeshBasicMaterial({transparent:true,map:new T.CanvasTexture(canvas),depthWrite:false}))
 shadow.rotation.x=-Math.PI/2;world.add(shadow)
 const patrol=(blind?[[17,15,1],[6,8,1],[25,18,1],[17,15,0],[25,18,0],[17,16,-1],[5,16,-1],[17,15,0],[9,14,0]]:chef?[[16,18,-1],[26.9,18,-1],[27,21,-1],[21.7,21,-1],[21.7,18,-1]]:[[17.2,14.4,0],[17.1,18,0],[25,18,0],[15,14,1],[5,8,1],[28,17,1],[17,16,-1],[23,19,-1],[31,18,-1],[5,16,-1],[9,14,0]]).map(([x,z,l])=>({x,z,l}))
 const p={x:0,z:0,l:0}
 let swingTurn=0,originAngle=0
 let time,phase,angle,goal,route,index,seen,refresh,attack,cool,speed,run
 function reset(){
  damage.reset();fall=0;root.rotation.set(0,0,0,'YXZ')
  shadow.scale.setScalar(1);shadow.rotation.y=0
  for(const s of spread)s.pivot.rotation.z=0
  Object.assign(p,blind?{x:17,z:18,l:1}:chef?{x:21.7,z:19.5,l:-1}:{x:11.7,z:14.5,l:0})
  time=phase=index=refresh=attack=cool=speed=run=0
  angle=Math.PI/2;seen=null;goal=null;route=[]
  root.visible=shadow.visible=false
 }
 reset()
 const angleDiff=a=>Math.atan2(Math.sin(a),Math.cos(a))
 function tick(dt,player,safe,door,night,beam,flash){
  time+=dt;refresh-=dt;cool-=dt
  damage.tick(dt)
  if(health.dead){
   root.visible=true
   collapse(dt)
   root.visible=p.l===player.l||stairs(p)&&Math.abs(height(player)-height(p))<2.4
   shadow.visible=root.visible
   return
  }
  const range=dist(p,player),aim=Math.atan2(player.x-p.x,player.z-p.z)
  if(chef&&!inside(player)){seen=null;attack=0}
  const clear=(!chef||inside(player))&&!safe&&range<12&&Math.abs(height(p)-height(player))<.87&&line(p,player,.025,door<1.28)
  if(!blind&&(chef||time>3.9)&&clear&&(seen||range<3||Math.abs(angleDiff(aim-angle))<1.29)){
   seen={...player,until:time+6}
  }
  if(seen&&time>seen.until)seen=null
  if(!health.disarmed&&!health.stun&&!attack&&cool<=0&&seen&&clear&&range<1.28&&Math.abs(angleDiff(aim-angle))<.54)attack=.001
  // Proximity only triggers the swing. The heading is independent of player bearing.
  if(blind&&clear&&range<1.85&&!health.disarmed&&!health.stun&&!attack&&cool<=0){
   originAngle=angle;swingTurn=(Math.random()*2-1)*Math.PI;attack=.001
  }
  if(attack){
   const before=attack;attack+=dt
   if(blind){
    const f=Math.min(1,attack/.43)
    angle=originAngle+swingTurn*f*f*(3-2*f)
   }
   if(before<.44&&attack>=.44)sound('swing',range)
   if(before<.60&&attack>=.60&&clear&&range<(blind?1.68:1.43)&&Math.abs(angleDiff(aim-angle))<(blind?.91:.57))impact()
   if(attack>1.32){attack=0;cool=1.15}
  }
  const target=seen||patrol[index]
  if(!goal||target.l!==goal.l||dist(target,goal)>.45&&refresh<=0){
   route=path(p,target);goal=target;refresh=.25
  }
  while(route.length&&dist(p,route[0])<.065&&p.l===route[0].l)route.shift()
  for(let i=Math.min(route.length-1,15);i>0;i--){
   if(line(p,route[i],R)){route.splice(0,i);break}
  }
  let next=route[0]
  if(seen&&clear&&line(p,player,.23))next=player
  if(!next&&seen&&clear&&p.l===player.l&&range<1.28)next=player
  if(!next&&!attack){
   if(seen)seen=null
   else index=(index+1)%patrol.length
   goal=null
  }
  const toward=attack?angle:next?Math.atan2(next.x-p.x,next.z-p.z):angle
  const delta=angleDiff(toward-angle)
  angle+=Math.sign(delta)*Math.min(Math.abs(delta),dt*(seen?7:4))
  const nearDoor=p.l===0&&p.z>12&&p.z<13.35&&Math.abs(p.x-19.44)<.39
  const halt=blind&&clear&&range<.79&&Math.abs(delta)<1.35||health.stun||(!attack&&seen&&clear&&range<1.28&&Math.abs(delta)>.54)||!next||attack||nearDoor&&door<1.28||seen&&clear&&range<1.06
  const sprint=!chef&&seen&&!stairs(p)&&(!clear||range>1.65)
  const pace=halt?0:(health.limp?.56:1)*(blind?1.03:chef?.78:sprint?3.37:stairs(p)?1.04:1.32)*Math.max(0,Math.cos(delta))
  speed+=Math.max(-dt*11,Math.min(dt*6,pace-speed))
  let step=halt?0:Math.min(dt*speed,dist(p,next))
  if(step){
   const k=step/dist(p,next),old=p.x
   p.x+=(next.x-p.x)*k;p.z+=(next.z-p.z)*k
   if(chef){p.x=Math.max(14.35,Math.min(27.65,p.x));p.z=Math.max(17.35,Math.min(22.15,p.z))}
   if(stairs(p)&&p.z<9.1&&(old<18)!==(p.x<18))p.l+=p.x>old?1:-1
  }
  run=Math.min(1,Math.max(0,(speed-1.32)/2.05))
  const last=phase
  phase+=step*Math.PI/(.58+.36*run)
  if(Math.floor(last/Math.PI)!==Math.floor(phase/Math.PI)&&p.l===player.l)sound('step',range)
  const y=height(p)
  root.position.set(p.x,y,p.z);root.rotation.y=angle
  root.visible=(p.l===player.l||stairs(p)&&Math.abs(height(player)-y)<2.4)
  shadow.visible=root.visible&&!stairs(p);shadow.position.set(p.x,y+.016,p.z)
  if(root.visible){
   pose(time,phase,Math.min(1,speed/(chef?.78:1.24)),run,attack,range,seen&&clear?Math.max(-.6,Math.min(.6,angleDiff(aim-angle))):.11*Math.sin(time*1.8))
   if(health.stun)root.rotation.x=-.12*Math.sin(Math.min(1,health.stun/.42)*Math.PI)
   else root.rotation.x=0
   damage.tick(0)
  }
  if(!chef&&!blind){
   fill.intensity=(night?.12:1.34)+flash
   key.intensity=(night?.08:1.42)+beam*3
   rim.intensity=(night?.34:1.1)+flash*2
  }
 }
 function aim(ray,player,door){
  if(chef&&!inside(player))return
  if(!line(p,player,.005,door<1.28))return
  return damage.pick(ray)
 }
 function hit(h,weapon,player){
  attack=0;cool=1.2;if(!blind)seen={...player,until:time+6}
  return damage.apply(h,weapon)
 }
 return {tick,reset,p,root,aim,hit,health}
}
