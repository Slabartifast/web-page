// The frozen gameplay scenarios start from the old smoke helper's unplaced town.
// Preserve that setup (and its random sequence) while comparing unchanged rules.
// Real v98 startup/placement is independently exercised by interface-v98 tests.
module.exports=function frozenGameplaySetup(html){
  html=html.replace(/\r\n/g,'\n');
  const automaticStart="if (state.phase === 'mapselect') {\n            selectedMapKeyV22 = 'forest';";
  if(!html.includes(automaticStart))throw Error('Frozen startup adapter needs review');
  return html.replace(automaticStart,"if (false) {\n            selectedMapKeyV22 = 'forest';");
};
