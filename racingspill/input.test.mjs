import test from 'node:test';
import assert from 'node:assert/strict';
import {RaceInput} from './input.mjs';

class Button extends EventTarget {
  constructor(player,direction){super();this.dataset={player:String(player),steer:String(direction)};this.held=false;this.classList={toggle:(_,v)=>{this.held=v;}};}
  setPointerCapture(){}
}
function event(type,props={}) {const e=new Event(type,{cancelable:true});for(const [key,value] of Object.entries(props))Object.defineProperty(e,key,{value});return e;}
function setup() {
  const doc=new EventTarget(),win=new EventTarget(),buttons=[new Button(0,-1),new Button(0,1),new Button(1,-1),new Button(1,1)];
  globalThis.document=doc;globalThis.window=win;
  let pauses=0;const input=new RaceInput({querySelectorAll:()=>buttons},{onPause:()=>pauses++});input.setActive(true,2);
  return {input,buttons,doc,win,pauses:()=>pauses};
}
test('four simultaneous pointers stay independent and release correctly',()=>{
  const {input,buttons}=setup();
  buttons.forEach((b,i)=>b.dispatchEvent(event('pointerdown',{pointerId:i+10})));
  assert.deepEqual(input.values(),[0,0]);assert.ok(buttons.every(b=>b.held));
  buttons[0].dispatchEvent(event('pointerup',{pointerId:10}));buttons[3].dispatchEvent(event('pointerup',{pointerId:13}));
  assert.deepEqual(input.values(),[1,-1]);
  buttons[1].dispatchEvent(event('pointercancel',{pointerId:11}));
  assert.deepEqual(input.values(),[0,-1]);
  buttons[2].dispatchEvent(event('lostpointercapture',{pointerId:12}));
  assert.deepEqual(input.values(),[0,0]);
});
test('lifting one finger does not release a second finger on the same button',()=>{
  const {input,buttons}=setup();
  buttons[0].dispatchEvent(event('pointerdown',{pointerId:1}));buttons[0].dispatchEvent(event('pointerdown',{pointerId:2}));
  buttons[0].dispatchEvent(event('pointerup',{pointerId:1}));assert.deepEqual(input.values(),[-1,0]);
  buttons[0].dispatchEvent(event('pointerup',{pointerId:2}));assert.deepEqual(input.values(),[0,0]);
});
test('keyboard players steer separately, and the arrow keys also work in solo mode',()=>{
  const {input,doc}=setup();
  doc.dispatchEvent(event('keydown',{code:'KeyA'}));doc.dispatchEvent(event('keydown',{code:'ArrowRight'}));
  assert.deepEqual(input.values(),[-1,1]);
  doc.dispatchEvent(event('keyup',{code:'KeyA'}));assert.deepEqual(input.values(),[0,1]);
  input.clear();input.setActive(true,1);doc.dispatchEvent(event('keydown',{code:'ArrowLeft'}));assert.deepEqual(input.values(),[-1,0]);
});
test('blur and pause clear held controls, and inactive menus ignore steering',()=>{
  const {input,buttons,doc,win,pauses}=setup();
  buttons[1].dispatchEvent(event('pointerdown',{pointerId:3}));doc.dispatchEvent(event('keydown',{code:'ArrowLeft'}));
  win.dispatchEvent(event('blur'));assert.deepEqual(input.values(),[0,0]);
  doc.dispatchEvent(event('keydown',{code:'Space',repeat:false}));assert.equal(pauses(),1);
  doc.dispatchEvent(event('keydown',{code:'Space',repeat:true}));assert.equal(pauses(),1);
  input.setActive(false);doc.dispatchEvent(event('keydown',{code:'KeyD'}));buttons[3].dispatchEvent(event('pointerdown',{pointerId:4}));assert.deepEqual(input.values(),[0,0]);
});
