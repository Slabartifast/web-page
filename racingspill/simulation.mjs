import {getTrack,pointAt,nearestPoint,wrapDistance,angleDelta,clamp} from './tracks.mjs';
import {COLORS,randomStats,carSpecs,sanitizeSettings,CPU_LEVELS} from './config.mjs?v=3';

export const STEP=1/120, CAR_RADIUS=12;
const GRID_GAP=43;
const mix=(range,t)=>range[0]+(range[1]-range[0])*t;
function createDriver(level,ability,random) {
  const skill=CPU_LEVELS[level],flaw=1-ability;
  return {ability,pace:mix(skill.pace,ability),throttle:1,command:0,nextThink:0,
    reaction:mix(skill.reaction,flaw),lookahead:.84+random()*.42,
    laneTarget:(random()-.5)*38,nextLineChange:1.5+random()*3,
    laneWidth:skill.laneWidth*(.8+random()*.4),wobble:3+random()*6,
    mistakeStrength:skill.mistake*(.7+flaw*.7),mistakeInterval:skill.interval,
    nextMistake:2+random()*5,mistakeUntil:0,mistakeBias:0,phase:random()*Math.PI*2};
}
export function createRace(settings, {allCPU=false,random=Math.random}={}) {
  const config=sanitizeSettings(settings),track=getTrack(config.track),used=new Set();
  if(config.mode==='time'){config.count=1;config.players=1;}
  if(config.mode==='elimination')config.laps=config.count-1;
  const cpuCount=config.count-config.players;
  // Shuffle ability strata so even a hard field contains noticeably different drivers.
  // Their order and exact abilities are sampled again for every race.
  const abilities=Array.from({length:cpuCount},(_,i)=>(i+random())/cpuCount);
  for(let i=abilities.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[abilities[i],abilities[j]]=[abilities[j],abilities[i]];}
  const cars=Array.from({length:config.count},(_,i)=>{
    const human=i<config.players;
    const stats=human?{...config.cars[i].stats}:randomStats(random);
    let color=human?config.cars[i].color:COLORS.findIndex((_,c)=>!used.has(c));
    used.add(color);
    const gridS=-(Math.floor(i/2)+1)*GRID_GAP, p=pointAt(track,gridS),lane=(i%2===0?-1:1)*23;
    return {id:i,player:human&&!allCPU?i:null,name:human?`Spiller ${i+1}`:`CPU ${i-config.players+1}`,
      color:COLORS[color].hex,stats,specs:carSpecs(stats),x:p.x-p.ty*lane,y:p.y+p.tx*lane,
      vx:0,vy:0,angle:p.angle,spin:0,progress:gridS,startProgress:gridS,checkpoint:0,lap:0,
      finished:false,finishTime:null,lastLapTime:0,bestLap:null,eliminated:false,wallCooldown:0,hitCooldown:0,
      progressAnchor:gridS,noProgress:0,aiLane:(random()-.5)*24,
      driver:createDriver(config.difficulty,human ? .65 : abilities[i-config.players],random)};
  });
  return {config,track,cars,random,phase:'countdown',countdown:3,time:0,finishClock:null,events:[],finishOrder:[],eliminationLap:0,ticks:0};
}
export function standings(race) {
  return [...race.cars].sort((a,b)=>{
    if(a.eliminated!==b.eliminated)return a.eliminated?1:-1;
    if(a.eliminated&&b.eliminated)return a.eliminationPosition-b.eliminationPosition;
    if(a.finished&&b.finished) return a.finishTime-b.finishTime||a.id-b.id;
    if(a.finished!==b.finished) return a.finished?-1:1;
    return b.progress-a.progress||a.id-b.id;
  });
}
export function aiSteering(car,track,time=0,random=Math.random) {
  const driver=car.driver;
  if(time<driver.nextThink)return driver.command;
  const elapsed=driver.reaction;
  driver.nextThink=time+driver.reaction;
  if(time>=driver.nextLineChange) {
    driver.laneTarget=(random()-.5)*track.width*driver.laneWidth;
    driver.nextLineChange=time+1.5+random()*4;
  }
  if(time>=driver.nextMistake) {
    driver.mistakeBias=(random()-.5)*driver.mistakeStrength;
    driver.mistakeUntil=time+.35+random()*.65;
    driver.nextMistake=time+mix(driver.mistakeInterval,random());
  }
  car.aiLane+=(driver.laneTarget-car.aiLane)*Math.min(1,elapsed*.8);
  const speed=Math.hypot(car.vx,car.vy);
  // Drivers react at different intervals, change lines and occasionally misjudge a corner.
  // None of these choices changes engine power, grip or the collision rules.
  const aim=pointAt(track,car.progress+clamp(30+speed*.12,38,72)*driver.lookahead);
  const lane=car.aiLane+Math.sin(time*1.4+driver.phase)*driver.wobble;
  const dx=aim.x-aim.ty*lane-car.x,dy=aim.y+aim.tx*lane-car.y;
  const desired=Math.atan2(dy,dx);
  const headingError=angleDelta(desired-car.angle);
  // Lift the automatic throttle while pointing away from the route after a bad hit.
  // This lets a driver steer out naturally instead of circling at full power or teleporting.
  driver.throttle=Math.abs(headingError)>1.05 ? .4 : 1;
  if(Math.abs(headingError)>1.3||car.noProgress>2.8) {
    driver.command=Math.abs(headingError)>.2?Math.sign(headingError):0;
    if(car.noProgress>2.8)driver.throttle=Math.abs(headingError)>.4?0:1;
    return driver.command;
  }
  const angularSpeed=2*Math.max(65,speed)*Math.sin(headingError)/Math.max(25,Math.hypot(dx,dy));
  const error=time<driver.mistakeUntil?driver.mistakeBias:0;
  driver.command=clamp(angularSpeed/(car.specs.turnRate*clamp(speed/75,.28,1))+error,-1,1);
  return driver.command;
}

export function updateProgress(car,track,time,targetLaps) {
  const projectionWindow=Math.max(240,track.width*2.5);
  const near=nearestPoint(track,car.x,car.y,wrapDistance(car.progress,track.length),projectionWindow);
  if(!near) return;
  const old=wrapDistance(car.progress,track.length);
  const delta=wrapDistance(near.s-old+track.length/2,track.length)-track.length/2;
  // A continuous drive across a hairpin apex can jump between centreline projections.
  // Bound by the local route neighbourhood, not by per-frame vehicle displacement.
  // The window remains well below the distance to the other figure-eight branch.
  if(Math.abs(delta)>projectionWindow) return;
  const next=car.progress+delta;
  car.progress=next;
  const gateDistance=track.length/4;
  while(next >= (car.checkpoint+1)*gateDistance) car.checkpoint++;
  const completed=Math.floor(car.checkpoint/4);
  car.lap=Math.min(completed,targetLaps);
  if(completed>=targetLaps&&!car.finished) {car.finished=true;car.finishTime=time;}
}

export function resolveWallCollision(car,track,events=[]) {
  const near=nearestPoint(track,car.x,car.y);
  const limit=track.width/2-CAR_RADIUS;
  if(near.distance<=limit) return false;
  // The rendered road is the UNION of wide, round strokes. Shrinking each stroke
  // separately creates phantom barriers at overlapping hairpin corners.
  // Test the car perimeter against that same road union instead.
  let contact=null,penetration=0;
  for(let i=0;i<32;i++) {
    const angle=i*Math.PI/16,x=car.x+Math.cos(angle)*CAR_RADIUS,y=car.y+Math.sin(angle)*CAR_RADIUS;
    const road=nearestPoint(track,x,y),depth=road.distance-track.width/2;
    if(depth>penetration){penetration=depth;contact={nx:(x-road.x)/road.distance,ny:(y-road.y)/road.distance};}
  }
  if(!contact)return false;
  const {nx,ny}=contact;
  const impact=car.vx*nx+car.vy*ny;
  car.x-=nx*(penetration+.02);car.y-=ny*(penetration+.02);
  if(impact>0) {
    // Bounce only the component into the barrier. The along-wall speed is preserved,
    // including during repeated constraint passes, so brushing a wall does not glue a car down.
    car.vx-=nx*impact*1.55;car.vy-=ny*impact*1.55;
    car.spin=clamp(car.spin+(nx*Math.sin(car.angle)-ny*Math.cos(car.angle))*impact*.007,-2.5,2.5);
    if(impact>45&&car.wallCooldown<=0) {events.push({type:'wall',x:car.x+nx*12,y:car.y+ny*12,power:impact});car.wallCooldown=.18;}
  }
  return true;
}
export function resolveCarCollision(a,b,events=[]) {
  let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),sum=CAR_RADIUS*2;
  if(d>=sum) return false;
  if(d<.001) {dx=1;dy=0;d=1;}
  const nx=dx/d,ny=dy/d,overlap=(sum-d)*.5+.01;
  a.x-=nx*overlap;a.y-=ny*overlap;b.x+=nx*overlap;b.y+=ny*overlap;
  const relative=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
  if(relative<0) {
    const impulse=-relative*.79;
    a.vx-=impulse*nx;a.vy-=impulse*ny;b.vx+=impulse*nx;b.vy+=impulse*ny;
    const sideA=nx*Math.sin(a.angle)-ny*Math.cos(a.angle), sideB=nx*Math.sin(b.angle)-ny*Math.cos(b.angle);
    a.spin=clamp(a.spin+sideA*impulse*.009,-3,3);b.spin=clamp(b.spin-sideB*impulse*.009,-3,3);
    if(impulse>35&&a.hitCooldown<=0&&b.hitCooldown<=0) {
      events.push({type:'car',x:(a.x+b.x)/2,y:(a.y+b.y)/2,power:impulse});a.hitCooldown=b.hitCooldown=.15;
    }
  }
  return true;
}

export function stepRace(race,inputs=[],dt=STEP) {
  race.events.length=0;
  if(race.phase==='finished'||race.phase==='paused') return;
  if(race.phase==='countdown') {race.countdown-=dt;if(race.countdown<=0) {race.phase='racing';race.events.push({type:'go'});}return;}
  race.time+=dt;race.ticks++;
  const track=race.track,active=race.cars.filter(c=>!c.eliminated);
  for(const car of active) {
    car.wallCooldown=Math.max(0,car.wallCooldown-dt);car.hitCooldown=Math.max(0,car.hitCooldown-dt);
    const steer=car.finished||car.player===null?aiSteering(car,track,race.time,race.random):clamp(inputs[car.player]||0,-1,1);
    const speed=Math.hypot(car.vx,car.vy);
    const speedFactor=clamp(speed/75,.28,1);
    car.angle=angleDelta(car.angle+(steer*car.specs.turnRate*speedFactor+car.spin)*dt);
    car.spin*=Math.exp(-4.5*dt);
    const fx=Math.cos(car.angle),fy=Math.sin(car.angle),rx=-fy,ry=fx;
    let forward=car.vx*fx+car.vy*fy,lateral=car.vx*rx+car.vy*ry;
    const throttle=car.player===null||car.finished?car.driver.pace*car.driver.throttle:1;
    forward+=car.specs.acceleration*(throttle-Math.max(0,forward)/car.specs.maxSpeed)*dt;
    // Steering scrubs speed. This is automatic, so only left/right input is needed.
    // A car with good handling needs less steering lock and keeps more corner speed.
    forward*=Math.exp(-steer*steer*.65*dt);
    lateral*=Math.exp(-car.specs.grip*dt);
    car.vx=fx*forward+rx*lateral;car.vy=fy*forward+ry*lateral;
    // Equal cap and friction for AI and humans. Impacts may briefly exceed engine speed.
    const velocity=Math.hypot(car.vx,car.vy),cap=car.specs.maxSpeed*1.12;
    if(velocity>cap) {car.vx*=cap/velocity;car.vy*=cap/velocity;}
    car.x+=car.vx*dt;car.y+=car.vy*dt;
    resolveWallCollision(car,track,race.events);
  }
  // Two constraint passes avoid cars pushing one another through a wall.
  for(let pass=0;pass<2;pass++) {
    for(let i=0;i<active.length;i++) for(let j=i+1;j<active.length;j++) resolveCarCollision(active[i],active[j],race.events);
    for(const car of active) resolveWallCollision(car,track,race.events);
  }
  for(const car of active) {
    const previousLap=car.lap;
    if(car.finished) {updateProgress(car,track,race.time,race.config.mode==='elimination'?100000:race.config.laps);continue;}
    updateProgress(car,track,race.time,race.config.mode==='elimination'?100000:race.config.laps);
    if(car.lap>previousLap){const lapTime=race.time-car.lastLapTime;car.lastLapTime=race.time;car.bestLap=car.bestLap===null?lapTime:Math.min(car.bestLap,lapTime);race.events.push({type:'lap',id:car.id,time:lapTime});}
    // Moving back and forth in a small circle is not forward progress.
    if(car.progress-car.progressAnchor>18) {car.noProgress=0;car.progressAnchor=car.progress;}
    else car.noProgress+=dt;
    if(car.finished) {race.finishOrder.push(car.id);race.events.push({type:'finish',id:car.id});}
  }
  if(race.config.mode==='elimination'){
    const order=standings(race).filter(c=>!c.eliminated),lap=Math.max(...order.map(c=>c.lap));
    if(lap>race.eliminationLap&&order.length>1){const out=order.at(-1);out.eliminated=true;out.eliminationPosition=order.length;race.eliminationLap++;race.events.push({type:'eliminated',id:out.id});}
    const remaining=race.cars.filter(c=>!c.eliminated);
    if(remaining.length===1){remaining[0].finished=true;remaining[0].finishTime=race.time;race.phase='finished';}
    return;
  }
  const humans=race.cars.filter(c=>c.player!==null);
  if(race.cars.some(c=>c.finished)&&race.finishClock===null) race.finishClock=race.time;
  const allHumansFinished=humans.length>0&&humans.every(c=>c.finished);
  const allFinished=race.cars.every(c=>c.finished);
  // A player still racing gets up to 60 seconds after the winner.
  if(allFinished||(race.finishClock!==null&&race.time-race.finishClock>(allHumansFinished?8:60))) race.phase='finished';
}
