const KEY_MAP={KeyA:[0,-1],KeyD:[0,1],ArrowLeft:[1,-1],ArrowRight:[1,1]};

export class RaceInput {
  constructor(root,{onPause=()=>{}}={}) {
    this.root=root;this.keys=new Set();this.pointers=new Map();this.players=1;this.active=false;
    this.keydown=e=>{
      if(!this.active||e.ctrlKey||e.metaKey||e.altKey) return;
      if(KEY_MAP[e.code]) {e.preventDefault();this.keys.add(e.code);}
      if((e.code==='Space'||e.code==='Escape')&&!e.repeat) {e.preventDefault();onPause();}
    };
    this.keyup=e=>{this.keys.delete(e.code);};
    document.addEventListener('keydown',this.keydown);
    document.addEventListener('keyup',this.keyup);
    root.querySelectorAll('[data-steer]').forEach(button=>{
      button.addEventListener('pointerdown',e=>{
        if(!this.active) return;
        e.preventDefault();button.setPointerCapture?.(e.pointerId);
        this.pointers.set(e.pointerId,{player:Number(button.dataset.player),direction:Number(button.dataset.steer),button});
        this.paint();
      });
      const release=e=>{this.pointers.delete(e.pointerId);this.paint();};
      button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('lostpointercapture',release);
      button.addEventListener('contextmenu',e=>e.preventDefault());
    });
    window.addEventListener('blur',()=>this.clear());
  }
  clear() {this.keys.clear();this.pointers.clear();this.paint();}
  setActive(active,players=this.players) {this.active=active;this.players=players;if(!active)this.clear();}
  values() {
    const sides=[new Set(),new Set()];
    for(const key of this.keys) {
      let [player,direction]=KEY_MAP[key];
      if(this.players===1&&player===1) player=0;
      sides[player].add(direction);
    }
    for(const p of this.pointers.values()) if(p.player<this.players)sides[p.player].add(p.direction);
    this.paint();
    return sides.map(set=>(set.has(1)?1:0)-(set.has(-1)?1:0));
  }
  paint() {
    this.root.querySelectorAll('[data-steer]').forEach(button=>{
      const player=Number(button.dataset.player),direction=Number(button.dataset.steer);
      const pointer=[...this.pointers.values()].some(p=>p.player===player&&p.direction===direction);
      const key=[...this.keys].some(k=>{let [p,d]=KEY_MAP[k];if(this.players===1&&p===1)p=0;return p===player&&d===direction;});
      button.classList.toggle('held',pointer||key);
    });
  }
}
