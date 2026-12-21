'use strict'
// Distances in metres, times in seconds. The referee runs at a fixed 60 Hz.
window.duelRules=(()=>{
 const order=['eduardo','manitas','blind','esteban','paco','jeque','maria','victor','chef','gonzalo','strong']
 const clamp=(n,max=1)=>Math.min(max,Math.max(0,n))
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 function fighter(id,x){
  return {id,x,z:0,hp:100,guard:100,blocking:false,attack:null,stun:0,hurt:0,
   vx:0,vz:0,walk:0,pace:0,last:null,repeat:0,blockAge:0,angle:x<0?Math.PI/2:-Math.PI/2}
 }
 function match(id,round,notify,random=Math.random){
  const rival=order.filter(v=>v!==id)[round]
  const p=fighter(id,-1.05),b=fighter(rival,1.05),level=round/(order.length-2)
  // Same traits whether controlled by the player or the AI.
  const powerBias={paco:1.02,strong:1.18,chef:1.13,jeque:1.08,eduardo:.93,maria:.94,blind:1,esteban:1.04,victor:1,manitas:1,gonzalo:1}
  let reacted=false,wait=.6,defend=0,strafe=1,beat=0,clock=0,finished=false
  function punch(f,hand){
   if(f.attack||f.stun>0||f.blocking||finished)return false
   const power=hand==='right',cpu=f===b
   if(!cpu){
    f.repeat=f.last===hand&&clock-f.lastAt<1.4?Math.min(3,f.repeat+1):0
    f.last=hand;f.lastAt=clock
   }
   const wind=(power?.32:.155)*powerBias[f.id]+(cpu?.26-.19*level:0)
   f.attack={hand,time:0,wind,done:false,power,recovery:power?.48:.245,
    reach:power?1.07:.96,damage:powerBias[f.id]*(power?21:11)*(cpu?.68+.48*level:(1-.235*f.repeat)/(1+.42*level)),angle:f.angle}
   return true
  }
  function move(f,forward,side,guard,dt){
   f.hurt=clamp(f.hurt-dt)
   f.stun=clamp(f.stun-dt)
   f.blocking=guard&&!f.attack&&!f.stun&&f.guard>0
   f.blockAge=f.blocking?f.blockAge+dt:0
   if(!f.blocking&&!f.stun)f.guard=clamp(f.guard+dt*22,100)
   const k=(f.stun?0:f.blocking?.82:f.attack?.46:f===p?2.12:1.04+level*.61)/powerBias[f.id]/Math.max(1,Math.hypot(forward,side))
   const x=k*(forward*Math.sin(f.angle)+side*Math.cos(f.angle))
   const z=k*(forward*Math.cos(f.angle)-side*Math.sin(f.angle))
   f.pace=clamp(Math.hypot(x,z)*.74);f.walk+=dt*f.pace*9
   f.x+=dt*(x+f.vx);f.z+=dt*(z+f.vz)
   f.vx*=Math.exp(-10*dt);f.vz*=Math.exp(-10*dt)
  }
  function resolve(a,d,dt){
   const h=a.attack
   if(!h)return
   h.time+=dt
   if(h.time>h.wind+h.recovery){a.attack=null;return}
   if(h.done||h.time<h.wind)return
   h.done=true
   const dist=distance(a,d),x=(d.x-a.x)/dist,z=(d.z-a.z)/dist
   if(dist>h.reach||x*Math.sin(h.angle)+z*Math.cos(h.angle)<.87){notify('miss',d);return}
   if(d.blocking){
    const parry=d.blockAge<.17
    d.guard=clamp(d.guard-(parry?7:h.power?46:27),100)
    if(d.guard){
     if(parry){a.stun=.54;a.attack=null}
     notify(parry?'parry':'block',d);return
    }
    d.blocking=false;d.stun=.76;notify('break',d)
   }else notify('hit',d)
   d.hp=clamp(d.hp-Math.round(h.damage*(d.stun>.3?1.4:1)),100)
   d.vx=x*(h.power?3.9:1.75);d.vz=z*(h.power?3.9:1.75)
   d.hurt=.25
   if(!d.attack||h.power&&!d.attack.done&&d.attack.time<.14){
    d.stun=Math.max(d.stun,h.power?.23:.12);d.attack=null
   }
   if(!d.hp){finished=true;notify('ko',d)}
  }
  function step(dt,input){
   if(finished)return
   const dist=distance(p,b)
   clock+=dt;wait-=dt;defend-=dt
   // More experienced rivals read predictable punches and counter.
   if(!p.attack)reacted=false
   if(p.attack&&!reacted&&p.attack.time>=.09&&!b.attack&&!b.stun&&dist<1.12){
    reacted=true
    if(random()<level*(.11+.24*p.repeat)){
     defend=p.attack.wind+.05;wait=defend+.02
    }
   }
   if(dist<1.05&&wait<=0&&!b.stun&&!b.attack&&!b.blocking){
    beat++;strafe=random()<.5?-1:1
    if(p.repeat<2&&(beat%3===0||random()<.1+level*.18)){defend=.48+random()*.28;wait=defend+.14}
    else{
     punch(b,dist>.95||random()<.33+level*.2+(powerBias[b.id]-1)?'right':'left')
     wait=1.44-level*.71+random()*.38
    }
   }
   move(p,input.forward,input.side,input.guard,dt)
   move(b,dist>.84?1:dist<.74?-.35:0,dist>1.3?.16*strafe:defend>0?.6*strafe:0,defend>0,dt)
   for(let i=0;i<3;i++){
    const r=distance(p,b),push=Math.max(0,.74-r)*.5
    const x=(p.x-b.x)/r*push,z=(p.z-b.z)/r*push
    p.x+=x;p.z+=z;b.x-=x;b.z-=z
    for(const f of [p,b]){
     const k=Math.max(1,Math.hypot(f.x,f.z)/2.13)
     f.x/=k;f.z/=k
    }
   }
   p.angle=Math.atan2(b.x-p.x,b.z-p.z);b.angle=p.angle+Math.PI
   resolve(p,b,dt);if(!finished)resolve(b,p,dt)
  }
  return {p,b,step,strike:hand=>punch(p,hand),get time(){return clock}}
 }
 return {order,match,clamp,distance}
})()
