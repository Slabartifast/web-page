(function(){
 const A=window.FjordFritert,KEY='fjord-og-fritert-audio-v1';
 const DEFAULTS={muted:false,master:.65,ambience:.65,effects:.7,music:.4};
 const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
 A.normalizeAudioPreferences=function(raw={}){const p={muted:raw.muted===true};for(const name of ['master','ambience','effects','music'])p[name]=Number.isFinite(Number(raw[name]))?clamp(Number(raw[name])):DEFAULTS[name];return p;};
 A.getSoundscape=function(s){
  const scene={lake:0,river:0,sea:0,birds:0,kitchen:0};
  if(s.phase==='restaurant'||s.phase==='evening'){scene.kitchen=s.phase==='evening'?.42:.15;return scene;}
  if(['summary','dayReport','afterShop','afterSkills'].includes(s.phase)){scene.kitchen=.055;return scene;}
  if(s.phase!=='day'){scene.lake=.12;scene.birds=.2;return scene;}
  let best=null;
  for(const radius of [0,55,120,200,300]){for(let i=0;i<(radius?8:1);i++){const angle=i*Math.PI/4,body=A.getWaterBody?.(s.player.x+Math.cos(angle)*radius,s.player.y+Math.sin(angle)*radius);if(!body)continue;
   const strength=1-radius/370;if(!best||strength>best.strength)best={zone:body.zone,strength};
  }if(best)break;}
  if(best){const id=best.zone==='fjordkanten'?'sea':best.zone==='elvebredden'?'river':'lake';scene[id]=best.strength*(id==='river'?.65:.75);scene.birds=id==='sea'?.12:best.zone==='fjellvann'?.18:.34;}
  else scene.birds=.3;
  if(s.ui.activePanel)for(const id of Object.keys(scene))scene[id]*=.72;
  return scene;
 };
 A.AudioEngine=class AudioEngine{
  constructor(options={}){
   this.options=options;try{this.storage=options.storage||window.localStorage;this.preferences=A.normalizeAudioPreferences(JSON.parse(this.storage?.getItem(KEY)||'{}'));}catch{this.preferences=A.normalizeAudioPreferences();}
   this.fetcher=options.fetcher||((url)=>window.fetch(url));this.context=null;this.activated=false;this.hidden=false;this.ready=false;this.settingsOpen=false;
   this.buffers=new Map();this.loops=new Map();this.effects=new Set();this.lastEffect=new Map();this.started={};this.loads=0;this.musicStarts=0;this.failed=[];this.lastPhase=null;this.lastSceneAt=-Infinity;this.error='';
  }
  save(){try{this.storage?.setItem(KEY,JSON.stringify(this.preferences));}catch{}}
  gain(destination){const node=this.context.createGain();node.gain.value=0;node.connect(destination);return node;}
  ensureContext(){
   if(this.context)return true;
   const Context=window.AudioContext||window.webkitAudioContext;if(!Context&&!this.options.createContext){this.error='Denne nettleseren støtter ikke spillets lyd.';return false;}
   try{this.context=this.options.createContext?this.options.createContext():new Context({latencyHint:'interactive'});this.master=this.gain(this.context.destination);this.ambience=this.gain(this.master);this.fx=this.gain(this.master);this.musicBus=this.gain(this.master);
    if(A.MUSIC_TRACK?.src){this.music=this.options.createMusic?this.options.createMusic(A.MUSIC_TRACK.src):new window.Audio(A.MUSIC_TRACK.src);this.music.loop=true;this.music.preload='none';this.music.crossOrigin='anonymous';this.music.setAttribute?.('playsinline','');this.music.addEventListener?.('error',()=>{this.error='Musikken kunne ikke lastes.';});this.musicSource=this.context.createMediaElementSource(this.music);this.musicSource.connect(this.musicBus);}
    return true;
   }catch{this.error='Lyden kunne ikke startes. Prøv lydknappen igjen.';return false;}
  }
  smooth(node,value,tau=.08,instantZero=false){if(!node)return;const p=node.gain,now=this.context.currentTime;if(Math.abs((node.target??-1)-value)<.0005)return;node.target=value;if(value===0&&instantZero){p.cancelScheduledValues(0);p.value=0;p.setValueAtTime(0,now);}else{p.cancelScheduledValues(now);p.setTargetAtTime(value,now,tau);}}
  applyVolumes(){if(!this.context)return;const p=this.preferences;this.smooth(this.master,p.muted||this.hidden?0:p.master,.08,true);this.smooth(this.ambience,p.ambience,.08,true);this.smooth(this.fx,p.effects,.08,true);this.smooth(this.musicBus,p.music,.08,true);}
  async loadClips(){
   if(this.loading)return this.loading;
   this.loading=(async()=>{this.failed=[];
    await Promise.all(Object.entries(A.AUDIO_ASSETS).map(async([id,asset])=>{if(this.buffers.has(id))return;try{this.loads++;const res=await this.fetcher(asset.src);if(!res.ok)throw Error('audio download');const bytes=await res.arrayBuffer(),buffer=await this.context.decodeAudioData(bytes);if(!buffer.length||!Number.isFinite(buffer.duration))throw Error('empty audio');this.buffers.set(id,buffer);}catch{this.failed.push(id);}}));
    this.ready=this.buffers.size>0;if(this.failed.length)this.error='Noen lyder kunne ikke lastes. Trykk lydknappen for å prøve igjen.';
   })().finally(()=>{this.loading=null;});return this.loading;
  }
  startMusic(){
   if(!this.music||this.musicPending||!this.music.paused||this.hidden||this.preferences.muted)return;
   this.musicStarts++;this.musicPending=true;try{const promise=this.music.play();Promise.resolve(promise).catch(()=>{this.error='Trykk en knapp for å starte musikken.';}).finally(()=>{this.musicPending=false;});}catch{this.musicPending=false;}
  }
  async unlock(){
   if(this.preferences.muted||this.hidden)return false;this.activated=true;if(!this.ensureContext())return false;
   this.applyVolumes();let resume;try{resume=this.context.resume();this.startMusic();}catch{return false;}
   await Promise.allSettled([resume,this.ready&&!this.failed.length?Promise.resolve():this.loadClips()]);return this.context.state==='running';
  }
  setPreference(name,value){
   if(!Object.hasOwn(DEFAULTS,name))return false;this.preferences=A.normalizeAudioPreferences({...this.preferences,[name]:value});this.save();this.applyVolumes();
   if(name==='muted'){if(this.preferences.muted){this.music?.pause();this.context?.suspend().catch(()=>{});}else this.unlock();}return true;
  }
  setHidden(hidden){this.hidden=!!hidden;this.applyVolumes();if(hidden){this.music?.pause();this.context?.suspend().catch(()=>{});}else if(this.activated&&!this.preferences.muted)this.unlock();}
  setLoop(id,amount,category='ambience'){
   let voice=this.loops.get(id);if(!voice&&amount>.001&&this.buffers.has(id)){const source=this.context.createBufferSource(),gain=this.gain(category==='effects'?this.fx:this.ambience);source.buffer=this.buffers.get(id);source.loop=true;source.connect(gain);source.start(0,id==='birds'?Math.random()*source.buffer.duration:0);voice={source,gain};this.loops.set(id,voice);}
   // Loops are bounded to six cached voices. Quiet scene changes fade rather than restart recordings.
   if(voice)this.smooth(voice.gain,amount,amount===0?.12:.45);
  }
  playEffect(name,options={}){
   if(!this.ready||this.preferences.muted||this.hidden||this.context?.state!=='running'||this.preferences.effects===0||this.preferences.master===0)return false;
   const definitions={cast:{clip:'cast',gain:.7},splash:{clip:'splash',gain:.5},bite:{clip:'splash',gain:.35,rate:1.35},catch:{clip:'splash',gain:.75,rate:.85},jig:{clip:'reel',gain:.4,duration:.24},plate:{clip:'plate',gain:.48}};
   const def=definitions[name];if(!def)return false;const buffer=this.buffers.get(def.clip),now=this.context.currentTime;if(!buffer||now-(this.lastEffect.get(name)??-Infinity)<(name==='plate'?.55:.12)||this.effects.size>=4)return false;
   const source=this.context.createBufferSource(),gain=this.context.createGain();source.buffer=buffer;source.playbackRate.value=clamp(options.rate||def.rate||1,.65,1.5);gain.gain.value=clamp((def.gain||1)*(options.gain??1));source.connect(gain);gain.connect(this.fx);this.effects.add(source);this.lastEffect.set(name,now);this.started[name]=(this.started[name]||0)+1;
   source.onended=()=>{this.effects.delete(source);source.disconnect();gain.disconnect();};source.start(now,0,Math.min(buffer.duration,def.duration||buffer.duration));return true;
  }
  update(s,input={}){
   if(!this.activated||this.preferences.muted||this.hidden||this.context?.state!=='running'){this.lastPhase=s.phase;return;}
   this.applyVolumes();if(!this.ready){this.lastPhase=s.phase;return;}
   const now=this.context.currentTime;
   if(now-this.lastSceneAt>.25||this.lastPhase!==s.phase){this.scene=A.getSoundscape(s);this.lastSceneAt=now;for(const [id,amount]of Object.entries(this.scene))this.setLoop(id,amount);}
   const working=s.phase==='day'&&!s.ui.activePanel&&!s.ui.endingOpen&&!s.pendingCatch&&!this.settingsOpen;
   this.setLoop('reel',working&&((s.fishing.mode==='reeling'&&input.interactHeld)||(s.fishing.mode==='waiting'&&s.fishing.retrieveHold>0))?.5:0,'effects');
   if(s.phase==='evening'&&this.lastPhase!=='evening'){this.platesLeft=Math.min(3,Number(s.lastDaySummary?.served)||0);this.nextPlate=now+.25;}
   if(s.phase==='evening'&&this.platesLeft>0&&now>=this.nextPlate){this.playEffect('plate');this.platesLeft--;this.nextPlate=now+1.35+Math.random()*.35;}
   this.lastPhase=s.phase;
  }
  diagnostics(){return {activated:this.activated,ready:this.ready,contextState:this.context?.state||'uninitialized',loopVoices:this.loops.size,effectVoices:this.effects.size,loads:this.loads,failed:[...this.failed],effectsStarted:{...this.started},musicPlaying:!!this.music&&!this.music.paused,musicTime:this.music?.currentTime||0,musicStarts:this.musicStarts,scene:{...this.scene},preferences:{...this.preferences},settingsOpen:this.settingsOpen};}
  async close(){this.music?.pause();for(const {source}of this.loops.values())try{source.stop();}catch{}for(const source of this.effects)try{source.stop();}catch{}this.loops.clear();this.effects.clear();await this.context?.close();}
 };
})();
