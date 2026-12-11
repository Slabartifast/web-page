(function attachResources(global) {
  const FIELDS = Object.freeze({gold:'gold',wood:'wood',stone:'stone',food:'food',research:'researchResource',researchResource:'researchResource'});

  // Costs use `research`; the balance has always lived in `researchResource`.
  // Resolve the current state for every operation because a new run replaces it.
  function createResources({getState,onChange}) {
    function field(key) {
      if (!Object.hasOwn(FIELDS,key)) throw new TypeError('Unknown resource: '+key);
      return FIELDS[key];
    }
    function balance(key) { return Number(getState()[field(key)]) || 0; }
    function set(key,value) {
      if(!Number.isFinite(value))throw new TypeError('Invalid resource amount: '+key);
      const delta=value-balance(key);
      getState()[field(key)]=value;
      if(delta)onChange?.({[key]:delta});
      return value;
    }
    function entries(values, signed=false) {
      const result=new Map();
      for(const [key,amount] of Object.entries(values||{})) {
        const target=field(key);
        if(!Number.isFinite(amount)||(!signed&&amount<0)) throw new TypeError('Invalid resource amount: '+key);
        result.set(target,(result.get(target)||0)+amount);
      }
      return [...result];
    }
    function missing(costs) {
      const state=getState();
      return entries(costs).flatMap(([key,amount])=>{
        const shortfall=amount-(Number(state[key])||0);
        return shortfall>0?[{key:key==='researchResource'?'research':key,amount:shortfall}]:[];
      });
    }
    function canAfford(costs) { return missing(costs).length===0; }
    function spend(costs) {
      const amounts=entries(costs),state=getState();
      if(amounts.some(([key,amount])=>(Number(state[key])||0)<amount))return false;
      for(const [key,amount] of amounts)if(amount)state[key]=(Number(state[key])||0)-amount;
      onChange?.(Object.fromEntries(amounts.filter(([,amount])=>amount).map(([key,amount])=>[key,-amount])));
      return true;
    }
    // Signed changes preserve existing production/upkeep/refund/reward arithmetic.
    // Purchase callers use spend() so a rejected purchase changes no balances.
    function change(values) {
      const amounts=entries(values,true),state=getState();
      for(const [key,amount] of amounts)if(amount)state[key]=(Number(state[key])||0)+amount;
      onChange?.(Object.fromEntries(amounts.filter(([,amount])=>amount)));
    }
    function gain(values) { entries(values);change(values); }
    return {balance,set,missing,canAfford,spend,change,gain};
  }
  global.TowerDefenseResources={createResources};
})(typeof window!=='undefined'?window:globalThis);
