import test from 'node:test';
import assert from 'node:assert/strict';
import {cropKeyDelta,cropScreenBounds,moveCropHandle} from '../../app/assessments/cropGeometry';
import {fullPhoto,photoGeometry} from '../../app/assessments/photoPreparation';

test('crop handles on the displayed image hit the same sides in the final export at all four rotations',()=>{
 const size={width:1200,height:1600};
 const expected=[
  {x:120,y:320,w:1080,h:1280},
  {x:240,y:0,w:960,h:1440},
  {x:0,y:0,w:1080,h:1280},
  {x:0,y:160,w:960,h:1440},
 ];
 for(const turns of [0,1,2,3]){
  const edits=moveCropHandle({...fullPhoto,turns},'topLeft',10,20,size);
  assert.deepEqual(cropScreenBounds(edits),{left:10,right:0,top:20,bottom:0});
  const {x,y,w,h}=photoGeometry(size.width,size.height,edits);
  assert.deepEqual({x,y,w,h},expected[turns]);
 }
});

test('crop can remove most of one side while keeping a valid 100px image at the exact boundary',()=>{
 const size={width:1401,height:507};
 const lower=moveCropHandle(fullPhoto,'bottom',0,-62,size);
 assert.equal(lower.bottom,62);
 assert.equal(photoGeometry(size.width,size.height,lower).h,193);
 const opposite=moveCropHandle(lower,'top',0,500,size);
 assert.equal(photoGeometry(size.width,size.height,opposite).h,100);
 assert.equal(opposite.bottom,62);
 assert.equal(moveCropHandle(opposite,'top',0,-500,size).top,0);
 assert.equal(moveCropHandle(fullPhoto,'left',100,0,{width:100,height:200}).left,0);
});

test('turning the photo preserves original crop pixels and keyboard nudges the visible edges',()=>{
 const size={width:1000,height:1600};
 const initial=moveCropHandle(fullPhoto,'bottomRight',-22,-35,size);
 const rotated={...initial,turns:1};
 assert.deepEqual(cropScreenBounds(rotated),{left:35,right:0,top:0,bottom:22});
 const delta=cropKeyDelta('ArrowRight',true);
 assert.ok(delta);
 const nudged=moveCropHandle(rotated,'left',delta.x,delta.y,size);
 assert.deepEqual(cropScreenBounds(nudged),{left:40,right:0,top:0,bottom:22});
 assert.equal(initial.bottom,35);
 assert.equal(nudged.bottom,40);
 assert.equal(cropKeyDelta('Tab',false),null);
 assert.deepEqual(cropKeyDelta('ArrowDown',false),{x:0,y:1});
});
