export const POINT_BUDGET = 3;
export const CPU_LEVELS = {
  easy:{label:'Lett',description:'Roligere tempo og flere bommerter. Ulike førere i samme felt.',
    pace:[.70,.90],reaction:[.22,.42],mistake:1.25,interval:[2.8,7],laneWidth:.52},
  normal:{label:'Normal',description:'Mer fart, varierende førere og noen skikkelige feilvurderinger.',
    pace:[.75,.97],reaction:[.15,.33],mistake:1.05,interval:[3.5,9],laneWidth:.48},
  hard:{label:'Vanskelig',description:'Raske motstandere, men fortsatt stor spredning og førere som bommer.',
    pace:[.82,1],reaction:[.10,.25],mistake:.9,interval:[4,10],laneWidth:.44}
};
export const COLORS = [
  { hex:'#f65b45', name:'Korall' }, { hex:'#46b9ff', name:'Blå' },
  { hex:'#e8f05c', name:'Lime' }, { hex:'#bd8cff', name:'Lilla' },
  { hex:'#ffbc52', name:'Oransje' }, { hex:'#56dbb0', name:'Mint' },
  { hex:'#ff85b6', name:'Rosa' }, { hex:'#e4e8ed', name:'Sølv' }
];
export const STAT_KEYS = ['turn','acceleration','speed'];
export const STAT_LABELS = {turn:'Svinging',acceleration:'Akselerasjon',speed:'Toppfart'};
export const PROFILES = [
  {turn:3,acceleration:0,speed:0}, {turn:0,acceleration:3,speed:0},
  {turn:0,acceleration:0,speed:3}, {turn:1,acceleration:1,speed:1},
  {turn:2,acceleration:0,speed:1}, {turn:0,acceleration:2,speed:1},
  {turn:1,acceleration:2,speed:0}, {turn:1,acceleration:0,speed:2},
  {turn:2,acceleration:1,speed:0}, {turn:0,acceleration:1,speed:2}
];
export function randomStats(random=Math.random) {
  return {...PROFILES[Math.min(PROFILES.length-1,Math.floor(random()*PROFILES.length))]};
}
export function validStats(stats) {
  return stats && STAT_KEYS.every(k=>Number.isInteger(stats[k])&&stats[k]>=0&&stats[k]<=3)
    && STAT_KEYS.reduce((sum,k)=>sum+stats[k],0)===POINT_BUDGET;
}
export function carSpecs(stats) {
  if(!validStats(stats)) throw new Error('Bilen må ha nøyaktig tre poeng.');
  return {maxSpeed:[210,248,290,338][stats.speed], acceleration:[65,100,150,215][stats.acceleration],
    turnRate:[1.45,1.93,2.48,3.12][stats.turn], grip:[4.2,5.5,7.2,9.5][stats.turn]};
}
export function defaultSettings() {
  return {track:'circle',count:6,players:1,laps:5,difficulty:'normal',mode:'race',cars:[
    {color:0,stats:{turn:1,acceleration:1,speed:1}},
    {color:1,stats:{turn:1,acceleration:1,speed:1}}
  ]};
}
export function sanitizeSettings(value) {
  const out=defaultSettings();
  if(!value||typeof value!=='object') return out;
  if(['circle','eight','twist'].includes(value.track)) out.track=value.track;
  if(Number.isInteger(value.count)&&value.count>=2&&value.count<=8) out.count=value.count;
  if([1,2].includes(value.players)) out.players=value.players;
  if([3,5,10].includes(value.laps)) out.laps=value.laps;
  if(Object.hasOwn(CPU_LEVELS,value.difficulty))out.difficulty=value.difficulty;
  if(['race','cup','elimination','time'].includes(value.mode))out.mode=value.mode;
  if(out.mode==='time')out.players=1;
  const used=new Set();
  out.cars=out.cars.map((fallback,i)=>{
    const c=value.cars?.[i];
    let color=Number.isInteger(c?.color)&&c.color>=0&&c.color<COLORS.length?c.color:fallback.color;
    if(used.has(color)) color=COLORS.findIndex((_,j)=>!used.has(j));
    used.add(color);
    return {color,stats:validStats(c?.stats)?Object.fromEntries(STAT_KEYS.map(k=>[k,c.stats[k]])):{...fallback.stats}};
  });
  return out;
}
