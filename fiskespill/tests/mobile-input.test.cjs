const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const callbacks={},events=()=>({handlers:{},addEventListener(name,fn){this.handlers[name]=fn},setPointerCapture(){}});
const buttons=[events(),events()];buttons.forEach(b=>b.dataset={touchAction:'interact'});
const canvas=events(),classes={add(){},remove(){}};
const game={canvas,refs:{virtualJoystick:{classList:classes},joystickBase:{style:{}},joystickKnob:{style:{}}}};
const context=vm.createContext({window:{addEventListener(name,fn){callbacks[name]=fn}},document:{querySelectorAll(){return buttons}},Math,Date,console,Image:class{},game});
for(const f of ['gameState','spriteData','fishData','maps','worldGeometry','world','shop','player','fishBehavior','fishing','restaurant'])vm.runInContext(fs.readFileSync('src/'+f+'.js','utf8'),context);
const A=context.window.FjordFritert;context.App=A;context.clamp=A.utils.clamp;
const source=fs.readFileSync('src/main.js','utf8');
vm.runInContext(source.slice(source.indexOf('  function createInputState'),source.indexOf('  function updateActionSnapshot'))+'\ngame.input=createInputState();installInput(game);',context);
game.state=A.createInitialState();A.beginCareer(game.state);
const fire=(button,type,pointerId)=>button.handlers[type]({type,pointerId,preventDefault(){}});
function wait(){game.state.fishing=A.createEmptyFishingState();Object.assign(game.state.fishing,{mode:'waiting',castPoint:{x:800,y:2450},waitTime:100});game.input.touchPressed.clear();game.input.touchReleased.clear();}
function frame(){const input={interactPressed:game.input.touchPressed.has('interact'),interactHeld:game.input.touchHeld.has('interact'),interactReleased:game.input.touchReleased.has('interact')};A.handleFishingInput(game.state,A.WORLD,input);A.updateFishing(game.state,input,1/60,A.WORLD);game.input.touchPressed.clear();game.input.touchReleased.clear();}
wait();fire(buttons[0],'pointerdown',1);for(let i=0;i<186;i++)frame();assert.equal(game.state.fishing.mode,'idle','Holding the fisherman touch target retrieves the line after three seconds');fire(buttons[0],'pointerup',1);frame();assert.equal(game.state.fishing.mode,'idle');
wait();fire(buttons[0],'pointerdown',2);for(let i=0;i<60;i++)frame();fire(buttons[0],'pointercancel',2);frame();assert.equal(game.state.fishing.retrieveArmed,false);assert.equal(game.state.fishing.jigCount,0,'A cancelled touch does not make an accidental jig');
fire(buttons[0],'pointerdown',3);fire(buttons[1],'pointerdown',4);fire(buttons[0],'pointerup',3);assert.equal(game.input.touchHeld.has('interact'),true,'Two simultaneous action contacts release independently');fire(buttons[1],'pointerup',4);assert.equal(game.input.touchHeld.has('interact'),false);
fire(buttons[0],'pointerdown',5);callbacks.blur();assert.equal(game.input.touchHeld.size,0,'Backgrounding the browser releases touches');
const rect={width:381,height:835,top:4,bottom:839};canvas.getBoundingClientRect=()=>rect;
context.document.querySelector=sel=>({getBoundingClientRect:()=>sel==='.top-banner'?{bottom:118}:{top:779}});
vm.runInContext(source.slice(source.indexOf('  function resizeGameSurface'),source.indexOf('  function updateCamera'))+'\nresizeGameSurface(game);',context);
assert.ok(Math.abs(canvas.width/rect.width-canvas.height/rect.height)<.002,'Portrait rendering uses equal horizontal and vertical scale');
assert.ok(A.getPlayableViewport().height>600,'The playable viewport excludes the real header and footer');
console.log('Fisherman hold, cancelled touches, multiple contacts, focus loss and undistorted portrait rendering passed');
