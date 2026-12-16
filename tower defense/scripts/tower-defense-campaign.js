(function(global){
  'use strict';
  const LAST_WAVE=20;
  function createCampaign({getState,setPhase,finalize,onWin,onContinue,markDirty}){
    function progress(){const s=getState();return s.campaign||(s.campaign={completed:false,endless:false});}
    function canLaunch(index){return index<LAST_WAVE||progress().endless;}
    function complete(){
      const s=getState(),p=progress();
      if(p.completed||p.endless||s.nextWave!==LAST_WAVE||!['build','summary','victory'].includes(s.phase))return false;
      p.completed=true;s.menu=null;s.townOpen=false;s.v33ResearchOpen=false;s.v33IdlePrompt=false;
      s.projectiles=[];setPhase(s,'victory',{reason:'campaign-complete'});finalize('victory');onWin(s.difficultyKey);markDirty();return true;
    }
    function continueEndless(){
      const s=getState(),p=progress();if(s.phase!=='victory'||!p.completed||p.endless)return false;
      p.endless=true;s.score.finalized=false;s.score.final=0;s.v41Result=null;
      setPhase(s,'build',{reason:'endless-selected'});onContinue();markDirty();return true;
    }
    return {complete,canLaunch,continueEndless,lastWave:LAST_WAVE};
  }
  global.TowerDefenseCampaign={createCampaign,LAST_WAVE};
})(typeof window!=='undefined'?window:globalThis);
