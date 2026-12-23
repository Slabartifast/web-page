const URL='https://ookfvlkdcblftmmbohhg.supabase.co',KEY='sb_publishable_rpr8RbqhzM7R0t9EtaUA7Q__4GyJlPJ';
let connection;
async function client(){return connection ||= import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/+esm').then(({createClient})=>createClient(URL,KEY)).catch(error=>{connection=null;throw error;});}
export async function readScores(game,mode){
 const c=await client(),{data,error}=await c.from('community_game_leaderboard').select('player_name,score,created_at').eq('game_id',game).eq('mode',mode).order('score',{ascending:false}).order('created_at',{ascending:true}).limit(10);
 if(error)throw error;return data;
}
export async function sendScore(game,mode,name,score){
 name=String(name||'').trim().replace(/\s+/g,' ').slice(0,20);
 if(!name||!Number.isSafeInteger(score)||score<1)throw new Error('Skriv inn et navn og oppnå en rekord først.');
 const c=await client();let {data,error}=await c.auth.getSession();if(error)throw error;
 let user=data.session?.user;if(!user){const result=await c.auth.signInAnonymously();if(result.error)throw result.error;user=result.data.user;}
 const result=await c.from('game_scores').upsert({game_id:game,mode,user_id:user.id,player_name:name,score},{onConflict:'game_id,mode,user_id'});
 if(result.error)throw result.error;
 localStorage.setItem('communityPlayerName',name);
}
