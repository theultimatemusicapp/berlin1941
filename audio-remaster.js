// Local playlist, gap-resistant dual-player transitions, and independent volume.
export class LocalPlaylist {
  constructor({volume=.35,enabled=true,onStatus=()=>{}}={}) {
    Object.assign(this,{volume,enabled,onStatus,tracks:[],index:-1,current:null,outgoing:null,started:false,failed:0,deviceTracks:[]});
  }
  async load(){
    try { const r=await fetch('./music/manifest.json',{cache:'no-store'}); const a=await r.json();
      if(Array.isArray(a)&&!this.deviceTracks.length) this.tracks=a.filter(x=>typeof x==='string' && /^\.\/music\/track\d+\.mp3$|^music\/track\d+\.mp3$/.test(x));
      for(let i=this.tracks.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[this.tracks[i],this.tracks[j]]=[this.tracks[j],this.tracks[i]];}
      if(this.started&&this.enabled&&!this.current) this.next();
    }catch(e){this.onStatus('Local music unavailable');}
  }
  useDeviceFiles(files){
    const valid=Array.from(files||[]).filter(f=>f.type.startsWith('audio/')||/\.(mp3|m4a|aac|wav|ogg|flac)$/i.test(f.name));
    if(!valid.length){this.onStatus('Select audio files from your device');return false;}
    this.stop();for(const url of this.deviceTracks)URL.revokeObjectURL(url);
    this.deviceTracks=valid.map(f=>URL.createObjectURL(f));this.tracks=this.deviceTracks.slice();
    for(let i=this.tracks.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[this.tracks[i],this.tracks[j]]=[this.tracks[j],this.tracks[i]];}
    this.enabled=true;this.index=-1;this.failed=0;this.start();this.onStatus(valid.length+' local music tracks selected');return true;
  }
  start(){this.started=true;if(this.enabled&&!this.current&&this.tracks.length)this.next();}
  stop(){this.enabled=false;for(const a of [this.current,this.outgoing])if(a){a.pause();a.removeAttribute('src');a.load();}this.current=this.outgoing=null;this.fade=0;}
  toggle(){if(this.enabled){this.stop();this.onStatus('Music off');}else{this.enabled=true;this.start();}}
  setVolume(v){this.volume=Math.max(0,Math.min(1,v));if(this.current)this.current.volume=this.volume*(this.outgoing?1-this.fade/2:1);if(this.outgoing)this.outgoing.volume=this.volume*this.fade/2;}
  next(crossfade=false){
    if(!this.enabled||!this.tracks.length)return;
    if(this.outgoing){this.outgoing.pause();this.outgoing=null;}
    const old=this.current;
    this.index=(this.index+1)%this.tracks.length;
    const a=new Audio(this.tracks[this.index]);a.preload='auto';a.volume=crossfade?0:this.volume;
    this.current=a;this.outgoing=crossfade?old:null;this.fade=crossfade?2:0;
    if(old&&!crossfade)old.pause();
    a.addEventListener('ended',()=>{if(this.current===a)this.next();});
    a.addEventListener('error',()=>{if(this.current!==a)return;this.current=null;if(++this.failed<this.tracks.length)this.next();else this.onStatus('No playable local tracks');});
    a.play().then(()=>{this.failed=0;}).catch(()=>{if(this.current===a){this.current=null;if(this.outgoing){this.outgoing.pause();this.outgoing=null;}this.onStatus('Click to enable local music');}});
  }
  tick(dt){
    if(!this.current||!this.enabled)return;
    const a=this.current;
    if(this.outgoing){this.fade=Math.max(0,this.fade-dt);this.setVolume(this.volume);if(!this.fade){this.outgoing.pause();this.outgoing=null;}}
    else if(Number.isFinite(a.duration)&&a.duration>5&&a.duration-a.currentTime<2.1&&a.duration-a.currentTime>0.15&&!a.paused)this.next(true);
  }
}
// All effects generated locally, without external sound libraries.
export class WorldSound {
  constructor(){this.ctx=null;this.volume=.7;this.voiceVolume=.85;this.lastVoice=-100;this.engine=null;this.noise=null;}
  init(ctx){if(this.ctx||!ctx)return;this.ctx=ctx;this.bus=ctx.createGain();this.bus.gain.value=this.volume;this.bus.connect(ctx.destination);
    if(ctx.createBuffer){this.noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const a=this.noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;}
  }
  level(v){this.volume=v;if(this.bus)this.bus.gain.value=v;}
  burst(freq=500,duration=.12,level=.13,type='lowpass'){
    const c=this.ctx;if(!c||!this.noise||!c.createBufferSource)return;
    const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.noise;f.type=type;f.frequency.value=freq;
    g.gain.setValueAtTime(level,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+duration);
    s.connect(f).connect(g).connect(this.bus);s.start();s.stop(c.currentTime+duration);
  }
  motor(speed,active){const c=this.ctx;if(!c||!c.createBiquadFilter)return;
    if(!this.engine&&active){const o=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain();o.type='sawtooth';f.type='lowpass';f.frequency.value=110;g.gain.value=0;o.connect(f).connect(g).connect(this.bus);o.start();this.engine={o,f,g};}
    if(!this.engine)return;const {o,f,g}=this.engine;
    o.frequency.setTargetAtTime(34+Math.abs(speed)*2.2,c.currentTime,.15);f.frequency.setTargetAtTime(115+Math.abs(speed)*12,c.currentTime,.2);g.gain.setTargetAtTime(active?.035:0,c.currentTime,.12);
  }
  say(text,{distance=0,pitch=1,rate=1,lang='de-DE'}={}){
    const now=performance.now()/1000;if(now-this.lastVoice<2.8||distance>25||this.voiceVolume<=0)return false;
    try{if(!globalThis.speechSynthesis||speechSynthesis.speaking)return false; const u=new SpeechSynthesisUtterance(text);u.lang=lang;
      const voices=speechSynthesis.getVoices().filter(v=>v.lang?.startsWith('de')&&v.localService!==false);if(voices.length)u.voice=voices[Math.floor(pitch*11)%voices.length];
      u.volume=this.voiceVolume*Math.max(.05,1-distance/27);u.pitch=pitch;u.rate=rate;speechSynthesis.speak(u);this.lastVoice=now;return true;
    }catch{return false;}
  }
}

// Synthetic aircraft engine layers and distant siren. Gain is routed through the game's existing SFX slider.
export class AerialSound {
 constructor(world){this.world=world;this.layers={};}
 layer(name,freq){const c=this.world.ctx;if(!c?.createBiquadFilter||!this.world.bus)return null;if(this.layers[name])return this.layers[name];
  const a=c.createOscillator(),b=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain();
  a.type='sawtooth';b.type='triangle';a.frequency.value=freq;b.frequency.value=freq*1.93;f.type='lowpass';f.frequency.value=180;g.gain.value=0;
  a.connect(f);b.connect(f);f.connect(g).connect(this.world.bus);a.start();b.start();return this.layers[name]={a,b,f,g};
 }
 update(plane,ship,listener,paused){const c=this.world.ctx;if(!c)return;
  for(const [name,p,freq,max] of [['plane',plane,56,.048],['ship',ship,31,.012]]){
   const l=p?this.layer(name,freq):this.layers[name];if(!l)continue;
   const d=p?Math.hypot(p.x-listener.x,p.y-listener.y,p.z-listener.z):1000,amp=paused||!p?0:max*Math.max(0,1-d/420)**1.3;
   l.g.gain.setTargetAtTime(amp,c.currentTime,.3);l.f.frequency.setTargetAtTime(100+Math.max(0,1-d/400)*120,c.currentTime,.3);
  }
 }
 siren(){const c=this.world.ctx;if(!c?.createBiquadFilter||!this.world.bus)return;const o=c.createOscillator(),g=c.createGain(),t=c.currentTime;o.type='sine';o.frequency.setValueAtTime(270,t);o.frequency.linearRampToValueAtTime(480,t+2);o.frequency.linearRampToValueAtTime(280,t+5);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.022,t+1);g.gain.exponentialRampToValueAtTime(.001,t+5.4);o.connect(g).connect(this.world.bus);o.start();o.stop(t+5.5);}
}

// Continuous filtered local noise; no external recordings or new music.
export class WeatherSound {
 constructor(world){this.world=world;this.layer=null;}
 update(rain,cloud,paused){const c=this.world.ctx;if(!c?.createBufferSource||!c.createBiquadFilter||!this.world.noise||!this.world.bus)return;
  if(!this.layer){const source=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();source.buffer=this.world.noise;source.loop=true;filter.type='lowpass';filter.frequency.value=650;gain.gain.value=0;source.connect(filter).connect(gain).connect(this.world.bus);source.start();this.layer={source,filter,gain};}
  const {filter,gain}=this.layer;filter.frequency.setTargetAtTime(280+rain*1300,c.currentTime,.5);gain.gain.setTargetAtTime(paused?0:.009+cloud*.014+rain*.045,c.currentTime,.5);
 }
 thunder(){this.world.burst(70,2.2,.20);}
}
