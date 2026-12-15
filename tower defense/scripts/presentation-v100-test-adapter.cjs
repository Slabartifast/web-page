// Explicit requested presentation changes applied only to the retained v95 views.
// Original reference files remain untouched; geometry and all other paint calls compare exactly.
module.exports=function adapt(source){
  return source
    .replaceAll('`${unlockedCount}/${Object.keys(v33Scope.config.researchCatalog).length} unlocked`',"''")
    .replace("const maxed = def.kind === 'gather' && researchLevelV65(def.key) >= 3;","const maxed = (def.kind === 'gather' && researchLevelV65(def.key) >= 3) || (def.key === 'logistics' && cost === null);")
    .replace("if (def.key === 'logistics' && level) label += '  x' + level;","if (def.key === 'logistics') label += '  Lv ' + level + '/5';")
    .replace("def.key === 'logistics' ? def.cost + ' research, repeatable'","def.key === 'logistics' ? (maxed ? 'MAX' : cost + ' research, repeatable')")
    // v103 adds a three-level healing card, with the same presentation as gathering.
    .replaceAll("def.kind === 'gather'","(def.kind === 'gather' || def.kind === 'healing')");
};
