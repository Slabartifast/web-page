export class RaceSound {
  constructor(){this.enabled=true;this.ctx=null;}
  unlock(){
    if(!this.enabled)return;
    try {this.ctx ||= new (window.AudioContext||window.webkitAudioContext)();if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});}catch{}
  }
  beep(frequency,duration=.08,volume=.05,type='square') {
    if(!this.enabled||!this.ctx||this.ctx.state!=='running')return;
    const t=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();
    o.type=type;o.frequency.setValueAtTime(frequency,t);g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.001,t+duration);
    o.connect(g);g.connect(this.ctx.destination);o.start(t);o.stop(t+duration);
  }
  collision(power){if(!this.ctx)return;const t=this.ctx.currentTime;if(t-(this.lastHit||0)<.09)return;this.lastHit=t;this.beep(65+Math.min(power,200)*.25,.07,.035,'sawtooth');}
}
