// Shared pointer, touch and gamepad input adapters.
export function installControls({keys, look, action, fire, isPaused, setPaused, isTouch}) {
  const root=document.getElementById('mobileControls'), stick=document.getElementById('stick'), knob=document.getElementById('knob'), aim=document.getElementById('aimZone');
  const movement=['KeyW','KeyS','KeyA','KeyD']; const gamepadKeys={}; let joy=null, aimId=null, ax=0,ay=0, previous=[], padFiring=false;
  const reset=()=>{joy=null;aimId=null;knob.style.transform='translate(-50%,-50%)';for(const k of movement) keys[k]=false;keys.ShiftLeft=false;keys.Space=false;fire(false);padFiring=false;previous=[];};
  const joystick=e=>{const r=stick.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;const max=r.width*.32,d=Math.hypot(dx,dy), f=Math.min(1,max/Math.max(1,d));knob.style.transform=`translate(calc(-50% + ${dx*f}px),calc(-50% + ${dy*f}px))`;keys.KeyW=dy<-max*.2;keys.KeyS=dy>max*.2;keys.KeyA=dx<-max*.2;keys.KeyD=dx>max*.2;};
  stick.addEventListener('pointerdown',e=>{if(isPaused()||joy!==null)return; e.preventDefault();joy=e.pointerId;stick.setPointerCapture(e.pointerId);joystick(e);});
  stick.addEventListener('pointermove',e=>{if(e.pointerId===joy)joystick(e);});
  const endJoy=e=>{if(e.pointerId!==joy)return;joy=null;for(const k of movement)keys[k]=false;knob.style.transform='translate(-50%,-50%)';};
  for(const type of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(type,endJoy);
  aim.addEventListener('pointerdown',e=>{if(isPaused()||aimId!==null)return; e.preventDefault();aimId=e.pointerId;ax=e.clientX;ay=e.clientY;aim.setPointerCapture(e.pointerId);});
  aim.addEventListener('pointermove',e=>{if(e.pointerId!==aimId)return;look((e.clientX-ax)*1.8,(e.clientY-ay)*1.8);ax=e.clientX;ay=e.clientY;});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])aim.addEventListener(type,e=>{if(e.pointerId===aimId)aimId=null;});
  root.querySelectorAll('[data-action]').forEach(b=>{
    const name=b.dataset.action;
    if(name==='fire'||name==='sprint'){
      b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(name==='fire')fire(true);else keys.ShiftLeft=true;});
      for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,()=>{if(name==='fire')fire(false);else keys.ShiftLeft=false;});
    }else b.addEventListener('click',e=>{e.preventDefault();if(!isPaused())action(name);});
  });
  document.getElementById('mobileWeapon').addEventListener('change',e=>action('Digit'+e.target.value));
  window.addEventListener('blur',reset);document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
  function poll(dt){
    root.classList.toggle('active',isTouch&&!isPaused());
    const pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected&&p.mapping==='standard');
    if(!pad){for(const k of Object.keys(gamepadKeys)){if(gamepadKeys[k])keys[k]=false;delete gamepadKeys[k];}if(padFiring){fire(false);padFiring=false;}return;}
    const down=i=>!!pad.buttons[i]?.pressed;
    if(down(9)&&!previous[9])setPaused(!isPaused());
    if(!isPaused()){
      const vals={KeyW:pad.axes[1]<-.2,KeyS:pad.axes[1]>.2,KeyA:pad.axes[0]<-.2,KeyD:pad.axes[0]>.2,ShiftLeft:down(10)};
      for(const [k,v] of Object.entries(vals)){if(v||gamepadKeys[k])keys[k]=v;gamepadKeys[k]=v;}
      const dead=n=>Math.abs(n)>.18?n:0;look(dead(pad.axes[2]||0)*dt*550,dead(pad.axes[3]||0)*dt*550);
      const firing=down(7);if(firing!==padFiring){fire(firing);padFiring=firing;}
      for(const [idx,name] of [[0,'KeyF'],[1,'KeyE'],[2,'KeyR'],[3,'KeyV'],[4,'prevWeapon'],[5,'nextWeapon']])if(down(idx)&&!previous[idx])action(name);
    }
    previous=pad.buttons.map(b=>b.pressed);
  }
  return {poll,reset};
}
