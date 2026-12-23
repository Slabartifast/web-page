(function(){
 const A=window.FjordFritert;
 A.installAudioUI=function(game){
  const byId=id=>document.getElementById(id),engine=new A.AudioEngine();game.audio=engine;A.audio=engine;
  const refs={dialog:byId('audioSettingsDialog'),mute:byId('audioMuteButton'),settings:byId('audioSettingsButton'),status:byId('audioToolbarStatus'),toggle:byId('audioDialogToggle'),notice:byId('audioNotice'),retry:byId('audioRetry'),credits:byId('audioCredits'),musicNote:byId('audioMusicNote')};game.audioRefs=refs;
  const toggle=()=>{engine.setPreference('muted',!engine.preferences.muted);A.renderAudioUI(game);};
  const open=()=>{for(const key of ['held','pressed','released','touchHeld','touchPressed','touchReleased'])game.input[key]?.clear();game.input.virtualJoystick.active=false;engine.settingsOpen=true;refs.dialog.showModal();engine.unlock();A.renderAudioUI(game);};
  refs.mute.addEventListener('click',toggle);refs.toggle.addEventListener('click',toggle);refs.settings.addEventListener('click',open);refs.dialog.addEventListener('close',()=>{engine.settingsOpen=false;});
  refs.dialog.addEventListener('input',event=>{const input=event.target;if(!input.dataset.audioSetting)return;engine.setPreference(input.dataset.audioSetting,Number(input.value)/100);A.renderAudioUI(game);});
  refs.retry.addEventListener('click',()=>{engine.error='';engine.unlock();});
  const unlock=event=>{if(event.target.closest?.('[data-audio-toggle]'))return;if(event.type==='keydown'&&(event.code==='KeyM'||event.repeat))return;engine.unlock();};
  window.addEventListener('pointerdown',unlock,{capture:true});window.addEventListener('keydown',unlock,{capture:true});
  window.addEventListener('keydown',event=>{if(event.code!=='KeyM'||event.repeat||event.target.matches?.('input:not([type=range]),textarea,select,[contenteditable=true]'))return;event.preventDefault();event.stopImmediatePropagation();toggle();},{capture:true});
  document.addEventListener('visibilitychange',()=>engine.setHidden(document.hidden));window.addEventListener('pagehide',()=>engine.setHidden(true));window.addEventListener('pageshow',()=>engine.setHidden(document.hidden));
  const esc=A.escapeStoryText;refs.credits.innerHTML='<p>Naturlyder og effekter er korte, tilpassede utdrag av CC0-opptak fra Freesound.</p><ul>'+A.AUDIO_CREDITS.map(c=>'<li><a href="'+c.url+'" target="_blank" rel="noopener noreferrer">'+esc(c.title)+'</a> · '+esc(c.author)+' · CC0</li>').join('')+'</ul><p><a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">Creative Commons Zero</a>. Utdragene er klippet, jevnet ut og komprimert.</p>'+(A.MUSIC_TRACK?.src?'<p>Musikk: <a href="'+A.MUSIC_TRACK.source+'" target="_blank" rel="noopener noreferrer">'+esc(A.MUSIC_TRACK.title)+'</a>, levert av spillets skaper. Musikken er ikke del av CC0-opptakene.</p>':'');
  A.renderAudioUI(game);
 };
 A.openAudioSettings=game=>game.audioRefs?.settings.click();
 A.renderAudioUI=function(game){
  const engine=game.audio,refs=game.audioRefs;if(!engine||!refs)return;
  const p=engine.preferences;refs.mute.textContent=p.muted?'Lyd: av':'Lyd: på';refs.mute.setAttribute('aria-pressed',String(p.muted));refs.mute.setAttribute('aria-label',p.muted?'Slå på lyd':'Slå av lyd');refs.toggle.textContent=p.muted?'Slå på all lyd':'Slå av all lyd';
  refs.status.textContent=engine.loading?'Laster lyd …':p.muted?'Stille':engine.music&&!engine.music.paused?A.MUSIC_TRACK.title:'Lydkulisse';
  for(const name of ['master','ambience','effects','music']){const input=document.getElementById('audio-'+name),value=Math.round(p[name]*100);if(input.value!==String(value))input.value=value;document.getElementById('audio-value-'+name).textContent=value+' %';if(name==='music')input.disabled=!A.MUSIC_TRACK?.src;}
  refs.musicNote.textContent=A.MUSIC_TRACK?.src?A.MUSIC_TRACK.title+' · spilles kontinuerlig':'Ingen musikk valgt';refs.notice.textContent=engine.error;refs.retry.classList.toggle('hidden',!engine.error);
 };
})();
