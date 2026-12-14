// Heat is an illustrative game field, not degrees Celsius. Thick solids take
// longer to warm because energy must diffuse through every layer.
const solid=new Uint8Array(22);for(const m of [1,2,3,4,6,8,9,12,16,17,18,19,20,21])solid[m]=1;
export function transferHeat(world,W,H){
 const {cells,heat,nextHeat:next}=world;next.fill(0);
 for(let i=0;i<heat.length;i++){
  if(cells[i]===7)heat[i]=Math.max(heat[i],200);
  if(cells[i]===11)heat[i]=260;
  if(cells[i]===18)heat[i]=Math.max(heat[i],90);
  world.wx[i]*=.91;world.wy[i]*=.91;
 }
 for(let i=0;i<heat.length;i++){
  const t=heat[i],x=i%W,y=Math.floor(i/W);
  if(solid[cells[i]]){next[i]+=t*.998;continue;}
  // Warm air rises; blocked airflow stays at the surface and heats it.
  next[i]+=t*.35;
  for(const [j,weight,inside] of [[i-W,.52,y>0],[i-1,.045,x>0],[i+1,.045,x<W-1],[i+W,.015,y<H-1]]){
   if(!inside)continue;
   if(solid[cells[j]])next[i]+=t*weight;else next[j]+=t*weight;
  }
 }
 // Pairwise exchange conserves heat. Four neighbours at <= .20 keeps this
 // explicit diffusion stable. Wood/soil insulate more than a stone wall.
 const conductivity=m=>m===6?.035:[4,9,17].includes(m)?.07:.20;
 for(let i=0;i<heat.length;i++)for(const j of [i%W<W-1?i+1:-1,i+W<heat.length?i+W:-1]){
  if(j<0||!solid[cells[i]]&&!solid[cells[j]])continue;
  const k=Math.min(conductivity(cells[i]),conductivity(cells[j]),solid[cells[i]]&&solid[cells[j]]?.20:.08);
  const flux=(heat[i]-heat[j])*k;next[i]-=flux;next[j]+=flux;
 }
 world.nextHeat=heat;world.heat=next;
}
