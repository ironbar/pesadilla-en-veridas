'use strict';
// Navigation grid derived from the same furniture and walls as the player.
// The middle of the U-shaped landing is the only link between floors.
window.makeHunt=function(T,world,floors,rise,actor,impact,sound,lightActor,horde,mission){
 const escort=!!mission?.escort,nav=mission?.nav||horde
 const strong=actor.strong,blind=actor.blind&&!horde,chef=actor.kitchen&&!horde,inside=p=>p.l===-1&&p.x>14&&p.x<28&&p.z>17&&p.z<22.5
 const whip=actor.id==='victor',bag=actor.id==='maria'
 const junior=actor.id==='eduardo',senior=actor.id==='esteban'
 const reachStart=junior?1.35:senior?1.49:whip?2.54:bag?1.19:strong?1.44:1.28
 const reachHit=junior?1.48:senior?1.64:whip?2.75:bag?1.34:strong?1.56:1.43
 const W=175,D=113,N=W*D,L=N*3,R=.27
 // The blind variant cannot anticipate gaps, even when chasing in Survival.
 // Keep its routes separate from the sighted enemies in a mixed horde.
 const gridKey=actor.blind?'blindGrid':'grid'
 const grid=nav?.[gridKey]||new Uint8Array(L),parents=new Int32Array(L),queue=new Int32Array(L)
 const pos=i=>({x:(i%W+.5)/5,z:(Math.floor(i/W)%D+.5)/5,l:Math.floor(i/N)-1})
 const id=(x,z,l)=>(l+1)*N+Math.floor(z*5)*W+Math.floor(x*5)
 const stairs=p=>floors.onStairs(p.x,p.z,p.l)
 const height=p=>stairs(p)?floors.stairHeight(p.x,p.z,p.l):p.l*rise
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 function open(x,z,l,r){
  if(x<r||x>35-r||z<r||z>22.5-r||x>19.19&&x<22&&z>13.32&&z<15.35)return false
  return (actor.blind||!floors.holeAt(l,x,z,r))&&!floors[l].walls.some(([a,b,c,d])=>x>a-r&&x<b+r&&z>c-r&&z<d+r)
 }
 function cell(i){
  const {x,z,l}=pos(i)
  grid[i]=+(open(x,z,l,R)&&(!chef||l===-1&&x>14.35&&x<27.65&&z>17.35&&z<22.15))
  if(stairs({x,z,l})&&(l===1&&x<floors.seam&&z<9.1||l===-1&&x>=floors.seam))grid[i]=0
 }
 if(!nav?.[gridKey]){
  for(let i=0;i<L;i++)cell(i)
  if(nav)nav[gridKey]=grid
  if(!floors.changeLog.length)grid.base=grid.slice()
  grid.epoch=floors.epoch;grid.cursor=floors.changeLog.length
 }
 // Shared zombie grid, separate paths. Recompute just the footprint plus radius.
 let revision=-1,epoch=-1
 function sync(){
  if(grid.epoch!==floors.epoch){
   if(grid.base){grid.set(grid.base);grid.cursor=0}
   else{
    for(let i=0;i<L;i++)cell(i)
    grid.cursor=floors.changeLog.length
    if(!grid.cursor)grid.base=grid.slice()
   }
   grid.epoch=floors.epoch
  }
  while(grid.cursor<floors.changeLog.length){
   const {l,rect:[a,b,c,d]}=floors.changeLog[grid.cursor++]
   for(let u=Math.max(0,Math.floor((a-R)*5));u<=Math.min(W-1,(b+R)*5);u++)
    for(let v=Math.max(0,Math.floor((c-R)*5));v<=Math.min(D-1,(d+R)*5);v++)cell((l+1)*N+v*W+u)
  }
  if(revision!==grid.cursor||epoch!==grid.epoch){
   goal=null;route=[];revision=grid.cursor;epoch=grid.epoch
  }
 }
 function link(i,d){
  const col=i%W,row=Math.floor(i/W)%D
  if(row>=38&&row<45){
   if(col===Math.round(floors.seam*5)-1&&d===1)return i+1+N
   if(col===Math.round(floors.seam*5)&&d===-1)return i-1-N
  }
  return i+d
 }
 function nearest(p){
  // Do not wrap outdoor targets into a different row or storey.
  if(p.l===0&&(p.x<0||p.z>22.5))p={x:2.9,z:21.7,l:0}
  const j=id(p.x,p.z,p.l)
  if(grid[j])return j
  let best=-1,d=Infinity
  for(let u=-11;u<=11;u++)for(let v=-11;v<=11;v++){
   const i=j+u+v*W
   if(grid[i]&&pos(i).l===p.l&&dist(pos(i),p)<d){best=i;d=dist(pos(i),p)}
  }
  return best
 }
 function path(a,b){
  sync()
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
 function line(a,b,r,closed=false,above=false){
  if(a.l!==b.l){
   // The two halves of each landing share the same height.
   if(r>.05||!stairs(a)||!stairs(b)||a.z>8.95||b.z>8.95||Math.abs(height(a)-height(b))>.1)return false
  }
  if(!floors.serverIsOpen&&a.l===1&&(a.x-17.555)*(b.x-17.555)<0){
   const u=a.z+(b.z-a.z)*(17.555-a.x)/(b.x-a.x)
   if(u>11.85&&u<12.97)return false
  }
  if(closed&&a.l===0&&(a.x-floors.stairDoorX)*(b.x-floors.stairDoorX)<0){
   const t=(floors.stairDoorX-a.x)/(b.x-a.x),z=a.z+(b.z-a.z)*t
   if(z>=12&&z<13.34)return false
  }
  const dx=1/(b.x-a.x||1e-9),dz=1/(b.z-a.z||1e-9)
  if(!actor.blind&&r>.05&&!above)for(const h of floors.holes){
   if(h.l!==a.l)continue
   const u=(h.x-h.r-r-a.x)*dx,v=(h.x+h.r+r-a.x)*dx,w=(h.z-h.r-r-a.z)*dz,q=(h.z+h.r+r-a.z)*dz
   if(Math.max(0,Math.min(u,v),Math.min(w,q))<=Math.min(1,Math.max(u,v),Math.max(w,q)))return false
  }
  for(const wall of floors[a.l].walls){
   if(above&&(Number.isFinite(wall.top)||r<.05&&wall.owner?.kind==='Ordenador'))continue
   const [x,X,z,Z]=wall
   const u=(x-r-a.x)*dx,v=(X+r-a.x)*dx,w=(z-r-a.z)*dz,q=(Z+r-a.z)*dz
   if(Math.max(0,Math.min(u,v),Math.min(w,q))<=Math.min(1,Math.max(u,v),Math.max(w,q)))return false
  }
  return true
 }
 const {root,pose}=actor
 const spine=horde&&root.getObjectByName('Columna')
 lightActor(root)
 world.add(root)
 const damage=makeDamage(T,world,actor),health=damage.state
 // Rotate around local shoulders and hips, independent of the facing direction.
 const spread=[]
 for(const r of actor.anatomy){
  if(r.secondary||r.type!=='arm'&&r.type!=='leg')continue
  const arm=r.type==='arm',side=r.side|| (r.node.name.endsWith('derecha')?-1:1)
  const joint=actor.kitchen||actor.blind?r.node:r.node.parent
  const pivot=new T.Group()
  pivot.position.copy(joint.position)
  pivot.position.x+=side*(arm?(actor.kitchen?182:165):99)
  joint.parent.add(pivot)
  joint.position.sub(pivot.position)
  pivot.add(joint)
  spread.push({pivot,arm,side,angle:side*(arm?(side>0?.86:.54):(side>0?.12:.27))})
 }
 const floorRise=window.FloorRise?.track(T,world,actor,spread);
 let fall=0,turn=0,crawl=0,trail=0
 const head=actor.anatomy.find(r=>r.type==='head').node
 // Pose after the character's own animation so picking uses the same joints.
 function injuryPose(dt,step,airborne){
  const swing=Math.sin(phase*2),moving=Math.min(1,speed*2)
  const bend=health.pickup?Math.sin(Math.PI*Math.min(1,health.pickup/1.06)):0
  const size=root.scale.y*1000
  if(health.legs===3){
   crawl=Math.min(1,crawl+dt*2.7)
   const u=crawl*crawl*(3-2*crawl)
   const pitch=1.46*u
   root.rotation.x=pitch
   root.rotation.z=.055*swing*u*moving
   // Keep the chest near the navigation point while tipping forward at the hips.
   const back=1.21*size*Math.sin(pitch)
   root.position.x-=Math.sin(angle)*back
   root.position.z-=Math.cos(angle)*back
   root.position.y+=size*((actor.kitchen?.265:.175)*u-.87*(Math.cos(pitch)-1+u)+.015*moving*swing*u)
   head.rotation.x-=.87*u
   if(crawl===1&&!airborne&&!lift&&!stairs(p)&&(trail-=step)<=0){
    floors.bleed(p,angle);trail=.115
   }
  }else if(health.legs){
   const side=health.legs===1?1:-1
   const hop=Math.max(0,1-(phase%Math.PI/Math.PI*2-1)**2)
   root.rotation.z=side*.067
   root.position.y+=.012+(!airborne?.165*hop*moving:0)
  }
  if(bend&&!crawl&&actor.kneel)actor.kneel(bend)
  else if(bend&&!crawl){
   root.rotation.x+=.68*bend
   root.position.y-=.44*size*bend
   root.position.x-=.49*size*bend*Math.sin(angle)
   root.position.z-=.49*size*bend*Math.cos(angle)
  }
  for(const {pivot,arm,side} of spread){
   const hurt=(arm?health.arms:health.legs)&(side<0?1:2)
   if(arm){
    const holding=health.left===(side>0)&&!health.disarmed
    if(crawl){
     // Reach forward, then pull the body over alternating forearms.
     const stroke=holding&&attack?1:side*swing*moving
     pivot.rotation.x=-.31*crawl
     pivot.rotation.z=side*crawl*(1.55+1.04*stroke)
    }else{
     pivot.rotation.x=side>0?(actor.kneel?-1.07:-.63)*bend:0
     pivot.rotation.z=health.legs&&!holding&&!hurt?side*(.66+.16*swing):0
    }
   }else{
    pivot.rotation.x=crawl?.09*crawl:hurt?1.03:actor.kneel?0:.63*bend
    pivot.rotation.z=crawl?side*.18:0
   }
  }
 }

 function collapse(dt){
  if(fall>=1)return
  if(crawl>.5){
   // A prone character settles forward instead of standing back up to fall.
   fall=Math.min(1,fall+dt*2.7)
   root.rotation.x+=(Math.PI/2-root.rotation.x)*Math.min(1,dt*11)
   root.position.y+=height(p)+.003-damage.lowest(root,true)
   return
  }
  if(!fall){
   for(const s of spread)s.pivot.rotation.x=0
   // Prefer falling backwards, but turn into the aisle when furniture blocks it.
   turn=0
   for(const offset of [horde?(Math.random()-.5)*1.5:0,.52,-.52,1,-1,1.55,-1.55,2.2,-2.2,Math.PI]){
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
  pose(horde&&fall===1?0:time,phase,Math.min(1,speed/1.24)*(1-reach),0,0,2,0)
  actor.rest?.(reach,Math.sin(Math.PI*reach))
  for(const s of spread)s.pivot.rotation.z=s.angle*ease(fall/.91)
  root.rotation.set(tilt,yaw,0,'YXZ')
  const dx=Math.sin(yaw),dz=Math.cos(yaw)
  root.position.set(p.x+.24*land*dx,height(p)+.13*land,p.z+.24*land*dz)
  damage.tick(0)
  if(fall===1){
   // Rest on the back, not the lowest accessory, arm or shoe.
   const back=damage.lowest(root,true)
   root.position.y+=height(p)+.002-(Number.isFinite(back)?back:damage.lowest(root))
  }
  shadow.rotation.order='YXZ';shadow.rotation.y=yaw
  shadow.scale.set(1+.23*land,1+1.7*land,1)
  shadow.position.set(p.x-.52*land*dx,height(p)+.023,p.z-.52*land*dz)
 }
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64
 const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(32,32,1,32,32,32)
 g.addColorStop(0,'#000b');g.addColorStop(1,'#0000');ctx.fillStyle=g;ctx.fillRect(0,0,64,64)
 const shadow=new T.Mesh(new T.PlaneGeometry(1.22,.83),new T.MeshBasicMaterial({transparent:true,map:new T.CanvasTexture(canvas),depthWrite:false}))
 shadow.rotation.x=-Math.PI/2;world.add(shadow)
 const patrol=mission?.route||(actor.id==='paco'?[[9,6.1,1],[4.3,6.1,1],[12,6.1,1],[20.9,6.1,1],[27,6.1,1]]:actor.id==='manitas'?[[23.25,10,0],[17,14,0],[17,16,-1],[29.5,13.8,-1],[17,16,-1],[17,14,0],[23.25,4.9,0]]:actor.id==='jeque'?[[17,16,-1],[17,14,0],[18.4,14,1],[9,6.1,1],[17,14,0],[29.5,13.8,-1]]:junior?[[23.25,10,0],[17,14,0],[18.4,14,1],[9,6.1,1],[17,15,0]]:
  senior?[[18.4,14,1],[17,14,0],[17,16,-1],[29.5,13.8,-1],[17,15,0]]:
  whip?[[9,6.1,1],[18.4,14,1],[17,14,0],[23.25,4.9,0],[17,16,-1],[17,15,0]]:
  bag?[[17,14,0],[23.25,10,0],[18.4,14,1],[25,18,1],[17,15,0]]:
  strong?[[23.3,17.4,0],[23.25,4.9,0],[17,14,0],[18.4,14,1],[9,6.1,1],[18.4,14,1],[17,16,-1],[29.5,13.8,-1],[17,16,-1],[23.25,10,0]]:blind?[[18.4,15,1],[4.1,8,1],[25,18,1],[17,15,0],[23.18,17.73,0],[17,16,-1],[5,16,-1],[17,15,0],[9,14,0]]:chef?[[16,19.67,-1],[22.86,19.68,-1],[26.83,19.72,-1],[16.98,17.84,-1],[20,19.68,-1]]:[[17.2,14.4,0],[17.1,18,0],[23.18,17.73,0],[18.4,14,1],[8.3,6.1,1],[28,17,1],[17,16,-1],[23,19.77,-1],[29.55,19.81,-1],[5,16,-1],[9,14,0]]).map(([x,z,l])=>({x,z,l}))
 const p={x:0,z:0,l:0}
 let swingTurn=0,originAngle=0
 // A sound or body is a fixed lead, never a live reference to the player.
 let lead=null
 const guard=mission&&!escort
 function alert(q,kind){
  if(!guard||health.dead||q.l!==p.l)return
  if(kind==='body'&&(seen||lead))return
  lead={x:q.x,z:q.z,l:q.l,kind,until:time+10,scan:null}
  if(!seen){goal=null;clearPassing()}
 }
 function seesBody(q,door){
  if(p.l!==q.l||Math.abs(height(p)-height(q))>.85||dist(p,q)>10)return false
  const bearing=Math.atan2(q.x-p.x,q.z-p.z)
  return Math.abs(angleDiff(bearing-angle))<1.17&&line(p,q,.015,door<1.28)
 }
 let time,phase,angle,goal,route,index,seen,refresh,attack,cool,speed,run
 let lift=0,flight=null,returnTo=null,ready=0,velocity=0,activeBody=false
 const radius=actor.kitchen?.39:strong?.34:.29
 const body=()=>({x:p.x,z:p.z,y:height(p)+lift,r:radius,active:activeBody&&!health.dead,
  landing:flight&&{...flight.to,y:height(flight.to)+flight.y}})
 function blockedBody(q,y,reserve=false,escape=false){
  for(const other of horde?.live||floors.actors?.()||[]){
   if(other.p===p||!other.body)continue
   const b=other.body()
   if(!b.active)continue
   for(const at of reserve&&b.landing?[b,b.landing]:[b]){
    if(Math.abs(y-at.y)>1.35)continue
    const distance=dist(q,at),limit=radius+b.r
    if(distance<limit&&!(escape&&distance>dist(p,at)+.0001))return true
   }
  }
  return false
 }
 // If the patrol cannot make progress, walk to a clear passing spot.
 // Don't let path smoothing pull us back into the same occupied cell.
 let passing=null,blockedFor=0,anchor=null,attempts=0
 function clearPassing(){
  passing=anchor=null;blockedFor=attempts=0
 }
 function passingSpot(next,door){
  const bearing=Math.atan2(next.z-p.z,next.x-p.x)
  const sign=attempts%2?1:-1
  for(const length of [.96,.68,.44])for(const offset of [1.32*sign,-1.32*sign,1.76*sign,-1.76*sign,2.3,-2.3,Math.PI]){
   const q={x:p.x+length*Math.cos(bearing+offset),z:p.z+length*Math.sin(bearing+offset),l:p.l}
   if(chef&&!inside(q)||!open(q.x,q.z,q.l,R)||!line(p,q,R,door<1.28))continue
   if((p.x-floors.seam)*(q.x-floors.seam)<0&&(stairs(p)||stairs(q)))continue
   if(blockedBody(q,height(q),true))continue
   return q
  }
  return null
 }
 function support(q){
  let top=0
  for(const w of floors[q.l].supports)
   if(w.top>top&&q.x>w[0]-.09&&q.x<w[1]+.09&&q.z>w[2]-.09&&q.z<w[3]+.09)top=w.top
  return top
 }
 function launch(to,y,duration){
  flight={from:{...p},to,start:lift,y,duration,t:0}
  attack=0;speed=0;goal=null;route=[]
 }
 function vertical(dt,player,safe,door){
  const high=health.legs!==3&&player.feet>.1&&player.grounded&&player.l===p.l&&!safe&&(!chef||inside(player))
  const range=dist(p,player)
  if(!flight&&lift===0&&floors.holeAt(p.l,p.x,p.z,-.19)){
   p.l--;lift=rise;velocity=0;goal=returnTo=null;attack=0
  }
  const top=lift?support(p):0
  if(!flight&&lift>top+.001){
   attack=0
   velocity-=20*dt;lift=Math.max(top,lift+dt*velocity)
   if(lift===top){velocity=0;goal=null;ready=time+.7}
   return true
  }
  if(!flight&&lift>0){
   if(!high||range>(horde&&health.disarmed ? .86 : 1.25)||!line(p,player,.025,door<1.28,true)){
    const candidates=[returnTo,pos(nearest(p))]
    for(let i=0;i<12;i++)for(const r of [.9,1.4,1.9]){
     const a=i*Math.PI/6;candidates.push({x:p.x+Math.cos(a)*r,z:p.z+Math.sin(a)*r,l:p.l})
    }
    const home=candidates.find(q=>q&&q.l===p.l&&dist(q,p)<2.5&&open(q.x,q.z,q.l,.19)&&(!chef||inside(q))&&!blockedBody(q,height(q),true)&&line(p,q,.14,door<1.28,true))
    if(home){
     launch(home,0,.4);ready=time+1.6;returnTo=null
    }
   }
  }else if(!flight&&high&&!health.pickup&&(horde||!health.disarmed)&&!stairs(p)&&!health.stun&&!attack&&time>=ready&&
           (seen||blind&&range<1.65)&&range<2.22&&line(p,player,.025,door<1.28,true)){
   // Aim for the near edge, leaving space for the victim. Never vault a wall.
   ready=time+.25
   const bearing=Math.atan2(p.z-player.z,p.x-player.x)
   for(const gap of [.82,.68,.54,.42,.3,.16,0]){
    for(const offset of [0,.55,-.55,1.1,-1.1,1.57,-1.57,2.1,-2.1,3.14]){
     const q={x:player.x+Math.cos(bearing+offset)*gap,z:player.z+Math.sin(bearing+offset)*gap,l:p.l}
     const y=support(q)
     if(!y||Math.abs(y-player.feet)>.08||dist(p,q)>2.24||!line(p,q,.14,door<1.28,true))continue
     if(floors[p.l].lamps.some(([x,z,r,h])=>h<y&&(q.x-x)**2+(q.z-z)**2<r))continue
     if(blockedBody(q,height(q)+y,true))continue
     returnTo={...p};launch(q,y,.55);ready=time+1.8
     break
    }
    if(flight)break
   }
  }
  if(!flight)return false
  const f=flight,t=Math.min(1,(f.t+=dt)/f.duration)
  const q={x:f.from.x+(f.to.x-f.from.x)*t,z:f.from.z+(f.to.z-f.from.z)*t,l:p.l}
  const up=f.start+(f.y-f.start)*t+(f.y?2.45:.86)*t*(1-t)
  if(blockedBody(q,height(q)+up,false,true)){
   f.t-=dt
   f.wait=(f.wait||0)+dt
   if(f.wait>.35){flight=null;ready=time+1.1;velocity=0;goal=null}
   return true
  }
  p.x=q.x;p.z=q.z;lift=up
  if(t===1){flight=null;goal=null;lift=f.y;velocity=0}
  return true
 }
 // Blunt hits share one ballistic controller. Each weapon supplies the impulse
 // and recovery profile for each body region, independently of cutting damage.
 let thrown=null
 const pivotOffset=new T.Vector3()
 function knock(h,weapon,player){
  const k=weapon.impulses[h.region.type]||weapon.impulses.torso
  const side=h.region.side||1
  const direction=Math.atan2(p.x-player.x,p.z-player.z)+side*k.deflect
  flight=returnTo=goal=null;route=[];clearPassing()
  velocity=speed=attack=0
  thrown={vx:Math.sin(direction)*k.speed,vz:Math.cos(direction)*k.speed,
   vy:k.up,spin:side*k.spin,start:angle,tilt:k.tilt,rest:k.rest,t:0,land:null}
  health.stun=0
  return 'impact'
 }
 function flyBack(dt,player,door){
  const f=thrown
  // Substeps keep thin dividers solid even at low frame rates.
  for(let left=dt;left>1e-8;){
   const d=Math.min(left,1/120);left-=d;f.t+=d
   const y=height(p)+lift
   if(f.land===null){
    const q={x:p.x+d*f.vx,z:p.z+d*f.vz,l:p.l}
    const clear=q.x>radius&&q.x<35-radius&&q.z>radius&&q.z<22.5-radius&&
     !(q.x>19.19&&q.x<22&&q.z>13.32&&q.z<15.35)&&
     (!chef||inside(q))&&line(p,q,.19,door<1.28,true)&&
     height(q)+support(q)<=y+.04&&!blockedBody(q,y,false,true)
    if(clear){
     const cross=stairs(p)&&q.z<9.1&&(p.x<floors.seam)!==(q.x<floors.seam)
     if(cross)p.l+=q.x>p.x?1:-1
     p.x=q.x;p.z=q.z
    }else{
     f.vx*=-.16;f.vz*=-.16
    }
   }
   const floor=height(p),base=support(p)
   const gap=!base&&floors.holeAt(p.l,p.x,p.z,-.12)
   if(f.land!==null&&(gap||lift>base+.01)){f.land=null;f.vy=0}
   if(f.land!==null)continue
   f.vy-=17*d
   lift=y-floor+f.vy*d
   let ceiling=stairs(p)?.46:1.13
   for(const [x,z,r,h] of floors[p.l].lamps)if((x-p.x)**2+(z-p.z)**2<r)ceiling=Math.min(ceiling,h)
   for(const [x,X,z,Z] of floors[p.l].lintels)if(p.x>x&&p.x<X&&p.z>z&&p.z<Z)ceiling=.47
   if(f.vy>0&&lift>ceiling){lift=Math.max(base,ceiling,y-floor);f.vy=-.3}
   if(gap&&lift<=0){
    p.l--;lift+=rise;f.vx=f.vz=0
   }else if(!gap&&lift<=base&&f.vy<=0){
    lift=base;f.land=f.t;f.vx=f.vz=f.vy=0
   }
  }
  const grounded=f.land!==null
  const u=grounded?Math.min(1,(f.t-f.land)/f.rest):0
  const recovery=u*u*(3-2*u)
  const flop=Math.sin(Math.min(1,f.t/.32)*Math.PI/2)*(1-recovery)
  const turn=f.spin*Math.min(1,f.t/.55)
  angle=f.start+turn
  pose(time,phase,0,0,0,dist(p,player),0)
  if(grounded)floorRise?.idle();
  actor.rest?.(flop,Math.sin(Math.PI*flop)*.6)
  for(const s of spread)s.pivot.rotation.set(0,0,s.angle*flop)
  root.rotation.set(f.tilt*flop,angle,.24*Math.sin(turn)*flop,'YXZ')
  const y=height(p)+lift,mid=root.scale.y*900
  pivotOffset.set(0,mid,0).applyQuaternion(root.quaternion)
  root.position.set(p.x-pivotOffset.x,y+mid*.99*Math.abs(Math.cos(f.tilt*flop))+.18*flop-pivotOffset.y,p.z-pivotOffset.z)
  root.visible=p.l===player.l||Math.abs(player.l-p.l)===1&&floors.holeAt(Math.max(player.l,p.l),p.x,p.z,.7)
  shadow.visible=root.visible&&grounded&&!stairs(p)
  shadow.position.set(p.x,y+.016,p.z)
  damage.tick(0)
  if(grounded)floorRise?.queue({u,tilt:f.tilt,angle,x:p.x,y,z:p.z});
  if(u===1){
   thrown=null;goal=null;ready=time+.7;cool=.45
   root.position.set(p.x,y,p.z)
  }
 }
 function reset(){
  floorRise?.queue(null);
  thrown=null
  clearPassing()
  lift=ready=velocity=0;flight=returnTo=null;activeBody=false
  lead=null
  damage.reset();fall=crawl=trail=0;root.rotation.set(0,0,0,'YXZ')
  shadow.scale.setScalar(1);shadow.rotation.y=0
  for(const s of spread)s.pivot.rotation.set(0,0,0)
  Object.assign(p,actor.id==='paco'?{x:27,z:6.1,l:1}:actor.id==='manitas'?{x:23.25,z:4.9,l:0}:actor.id==='jeque'?{x:29.5,z:13.8,l:-1}:junior?{x:23.18,z:17.73,l:0}:senior?{x:9,z:6.1,l:1}:whip?{x:18.4,z:14,l:1}:bag?{x:17,z:16,l:-1}:strong?{x:23.3,z:10.4,l:0}:blind?{x:17,z:18,l:1}:chef?{x:21.7,z:19.66,l:-1}:{x:11.7,z:14.5,l:0})
  time=phase=index=refresh=attack=cool=speed=run=0
  angle=strong?0:Math.PI/2;seen=null;goal=null;route=[]
  root.visible=shadow.visible=false
 }
 reset()
 const angleDiff=a=>Math.atan2(Math.sin(a),Math.cos(a))
 function tick(dt,player,safe,door,peaceful=false,adventure=false){
  floorRise?.queue(null);
  if(peaceful){safe=true;seen=null;attack=0}
  activeBody=true;time+=dt;refresh-=dt;cool-=dt
  damage.tick(dt)
  if(health.dead){
   root.visible=true
   collapse(dt)
   root.visible=p.l===player.l||stairs(p)&&Math.abs(height(player)-height(p))<2.4
   shadow.visible=root.visible
   return
  }
  sync()
  if(thrown){flyBack(dt,player,door);return}
  const airborne=vertical(dt,player,safe||escort,door)
  const range=dist(p,player),aim=Math.atan2(player.x-p.x,player.z-p.z)
  if(chef&&!inside(player)){seen=null;attack=0}
  if(lead&&(time>=lead.until||lead.l!==p.l)){lead=null;goal=null}
  const vision=lead?15:player.crouch>.8&&!seen&&!horde?7:12
  const sight=(!chef||inside(player))&&!safe&&range<vision&&Math.abs(height(p)-height(player))<.87&&line(p,player,.025,door<1.28,lift>0||player.feet>.1)
  const clear=sight&&!airborne&&Math.abs((player.feet||0)-lift)<.39
  if(!escort&&!blind&&(chef||lead||time>3.9)&&sight&&(seen||range<3||Math.abs(angleDiff(aim-angle))<(lead?1.63:1.29))){
   seen={...player,until:time+6}
   if(lead){lead.x=player.x;lead.z=player.z;lead.scan=null;lead.until=time+10}
  }
  // In Adventure the blackout alerts pursuers across floors. Keep the
  // blind wanderer's random swings and the chef's kitchen boundary.
  if(adventure&&!peaceful&&!safe&&!blind&&(!chef||inside(player)))seen={...player,until:time+6}
  if(escort)seen=mission.follow?{...player,until:Infinity}:null
  if(horde)seen={...player,until:Infinity}
  if(seen&&time>seen.until)seen=null
  const lunge=horde&&health.disarmed
  const crawling=health.legs===3
  if(!health.pickup&&!escort&&(horde||!health.disarmed)&&!health.stun&&!attack&&cool<=0&&seen&&clear&&range<(crawling?.91:lunge?.87:reachStart)&&Math.abs(angleDiff(aim-angle))<.54)attack=.001
  // Proximity only triggers the swing. The heading is independent of player bearing.
  if(blind&&!health.pickup&&clear&&range<(crawling?.91:1.85)&&!health.disarmed&&!health.stun&&!attack&&cool<=0){
   originAngle=angle;swingTurn=(Math.random()*2-1)*Math.PI;attack=.001
  }
  if(attack){
   const before=attack;attack+=dt
   if(blind){
    const f=Math.min(1,attack/.43)
    angle=originAngle+swingTurn*f*f*(3-2*f)
   }
   if(before<.44&&attack>=.44)sound('swing',range)
   if(before<.60&&attack>=.60){
    if(actor.id&&!health.disarmed)sound(actor.id,range)
    if(clear&&range<(crawling?1.02:blind?1.68:lunge?.96:reachHit)&&Math.abs(angleDiff(aim-angle))<(blind?.91:.57))impact()
    else if(!health.disarmed)floors.miss(p,height(p)+lift,angle,strong?2:1)
   }
   if(attack>1.32){attack=0;cool=whip?1.85:bag?.98:strong?1.55:1.15}
  }
  if(seen||airborne||lift||attack||health.stun)clearPassing()
  if(passing&&(dist(p,passing)<.09||time>passing.until||!line(p,passing,R,door<1.28))){
   passing=null;goal=null;anchor=null;blockedFor=0
  }
  const investigating=!seen&&lead
  const target=seen||lead||patrol[index]
  if(!(escort&&!mission.follow)&&(!goal||target.l!==goal.l||dist(target,goal)>.45&&refresh<=0)){
   route=path(p,target);goal=target;refresh=.25
  }
  while(route.length&&dist(p,route[0])<.065&&p.l===route[0].l)route.shift()
  for(let i=Math.min(route.length-1,15);i>0;i--){
   if(line(p,route[i],R)){route.splice(0,i);break}
  }
  let next=escort&&!mission.follow?null:passing||route[0]
  if(seen&&clear&&line(p,player,.23))next=player
  if(!next&&seen&&clear&&p.l===player.l&&range<1.28)next=player
  if(investigating&&(lead.scan!==null||!next||dist(p,lead)<1.05)){
   if(lead.scan===null){
    lead.scan=time;lead.bearing=angle;lead.until=Math.min(lead.until,time+4)
    clearPassing()
   }
   next=null
  }
  if(!investigating&&!next&&!(escort&&!mission.follow)&&!attack&&!airborne&&!lift&&!(seen&&sight&&player.grounded&&player.feet>.1)){
   if(seen)seen=null
   else {clearPassing();index=(index+1)%patrol.length}
   goal=null
  }
  if(lift&&seen)next=player
  const scanning=investigating&&lead.scan!==null
  const toward=attack||health.pickup?angle:scanning?lead.bearing+(time-lead.scan)*1.75:next?Math.atan2(next.x-p.x,next.z-p.z):angle
  const delta=angleDiff(toward-angle)
  angle+=Math.sign(delta)*Math.min(Math.abs(delta),dt*(seen||lead?7:4))
  const nearDoor=p.l===0&&p.z>12&&p.z<13.35&&Math.abs(p.x-floors.stairDoorX)<.39
  const waiting=p.l===1&&!floors.serverIsOpen&&p.z>11.85&&p.z<12.97&&Math.abs(p.x-17.555)<.34
  const halt=health.pickup||escort&&!mission.follow||airborne||lift>0||waiting||blind&&clear&&range<.79&&Math.abs(delta)<1.35||health.stun||(!attack&&seen&&clear&&range<1.28&&Math.abs(delta)>.54)||!next||attack||nearDoor&&door<1.28||seen&&clear&&range<(crawling||lunge?.72:1.06)
  const sprint=!chef&&!stairs(p)&&(investigating||seen&&(!clear||range>1.65))
  const pace=halt?0:(crawling?.24:health.legs?.52:1)*(blind?1.03:chef?.78:sprint?(escort?3.05:horde?horde.speed:strong?2.73:3.37):stairs(p)?1.04:1.32)*Math.max(0,Math.cos(delta))
  speed+=Math.max(-dt*11,Math.min(dt*6,pace-speed))
  let step=halt?0:Math.min(dt*speed,dist(p,next))
  if(step){
   const k=step/dist(p,next),old=p.x
   const nx=p.x+(next.x-p.x)*k,nz=p.z+(next.z-p.z)*k
   const q={x:nx,z:nz,l:p.l}
   if(!blockedBody(q,height(q)+lift,true,true)){p.x=nx;p.z=nz}
   else{
    const bearing=Math.atan2(nz-p.z,nx-p.x)
    // Same local right for both travellers means opposite world directions.
    let moved=false
    for(const a of [.65,-.65,1.12,-1.12,1.57,-1.57]){
     const q={x:p.x+Math.cos(bearing+a)*step,z:p.z+Math.sin(bearing+a)*step,l:p.l}
     if((!chef||inside(q))&&open(q.x,q.z,q.l,R)&&line(p,q,R,door<1.28)&&!blockedBody(q,height(q),true,true)){
      p.x=q.x;p.z=q.z;moved=true;break
     }
    }
    if(!moved){step=0;speed=0}
    if(!seen&&!passing){
     if(!anchor||dist(anchor,p)>.48||time-anchor.t>2){
      if(!anchor||dist(anchor,p)>1.3)attempts=0
      anchor={...p,t:time};blockedFor=0
     }
     blockedFor+=dt
     if(blockedFor>.35||time-anchor.t>1){
      attempts++;blockedFor=0
      passing=passingSpot(next,door)
      if(passing)passing.until=time+1.65
      if(attempts>=2||!passing){
       index=(index+1)%patrol.length;attempts=0
      }
      goal=null
     }
    }
   }
   if(chef){p.x=Math.max(14.35,Math.min(27.65,p.x));p.z=Math.max(17.35,Math.min(22.15,p.z))}
   if(stairs(p)&&p.z<9.1&&(old<floors.seam)!==(p.x<floors.seam))p.l+=p.x>old?1:-1
  }
  run=Math.min(1,Math.max(0,(speed-1.32)/2.05))
  const last=phase
  phase+=step*Math.PI/(.58+.36*run)
  if(!crawling&&Math.floor(last/Math.PI)!==Math.floor(phase/Math.PI)&&p.l===player.l&&!airborne&&range<9)sound('step',range,p)
  const y=height(p)+lift
  root.position.set(p.x,y,p.z);root.rotation.y=angle
  root.visible=(p.l===player.l||floors.holeAt(Math.max(player.l,p.l),p.x,p.z,.7)&&Math.abs(player.l-p.l)===1||stairs(p)&&Math.abs(height(player)-y)<2.4)
  shadow.visible=root.visible&&!airborne&&!stairs(p);shadow.position.set(p.x,y+.016,p.z)
  if(root.visible){
   pose(time,phase,health.legs||health.pickup?0:Math.min(1,speed/(chef?.78:1.24)),health.legs?0:run,attack,range,seen&&clear?Math.max(-.6,Math.min(.6,angleDiff(aim-angle))):.11*Math.sin(time*1.8))
   // A disarmed zombie has to get close enough to lunge head first.
   if(actor.facePose&&(health.stun||escort||seen&&clear))actor.facePose(time,{effort:Math.min(1,attack*.75+run*.45),alarm:health.stun?.78:escort?.35:.18,look:seen&&clear?Math.max(-1,Math.min(1,angleDiff(aim-angle))):0});
   if(lunge&&attack&&spine)spine.rotation.x+=.59*Math.exp(-((attack-.60)**2)/.033)
   if(lunge&&attack&&!spine)root.rotation.x=.24*Math.exp(-((attack-.60)**2)/.033)
   else if(health.stun)root.rotation.x=-.12*Math.sin(Math.min(1,health.stun/.42)*Math.PI)
   else root.rotation.x=flight ? .15*Math.sin(Math.PI*flight.t/flight.duration) : 0
   if(health.legs||health.arms)injuryPose(dt,step,airborne)
   damage.tick(0)
  }
 }
 function aim(ray,player,door){
  if(chef&&!inside(player))return
  if(!line(p,player,.005,door<1.28,lift>0||player.feet>.1))return
  return damage.pick(ray)
 }
 function hit(h,weapon,player){
  attack=0;cool=1.2;if(!blind)seen={...player,until:time+6}
  if(weapon.impulses)return knock(h,weapon,player)
  thrown=null
  return damage.apply(h,weapon)
 }
 return {tick,reset,sync,p,root,aim,hit,health,path,shadow,body,parts:damage.parts,pick:damage.pick,kill:damage.kill,
  alert,seesBody,
  get alertState(){return health.dead?null:seen?'pursuit':lead?.kind||null},
  closeTo(q,door){return p.l===q.l&&dist(p,q)<1.95&&line(p,q,.02,door<1.28,true)},
  canSpawn:(x,z,l)=>!!grid[(l+1)*N+z*W+x]&&!floors.holeAt(l,(x+.5)/5,(z+.5)/5,R),
  settled:()=>fall===1&&damage.parts.every(o=>o.settled),
  place(at,player){reset();Object.assign(p,at);activeBody=true;angle=Math.atan2(player.x-p.x,player.z-p.z);phase=Math.random()*6.28}
 }
}
