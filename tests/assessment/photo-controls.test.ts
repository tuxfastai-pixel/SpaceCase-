import assert from "node:assert/strict";
import test from "node:test";
import {photoControls,canCollectPhotos,canUploadPhotos} from "../../app/assessments/photoControlState";

const ready={pending:false,loaded:true,blocked:false,open:true,storageReady:true};

test("camera and library remain unavailable when the assessment has not loaded or access is blocked",()=>{
 for(const variant of [{loaded:false},{blocked:true},{pending:true}]){
  const state=photoControls({...ready,...variant});
  assert.equal(canCollectPhotos(state),false);
  assert.equal(canUploadPhotos(state),false);
 }
});

test("local capture is available without storage only after the scoped assessment data has loaded",()=>{
 const noStorage=photoControls({...ready,storageReady:false});
 assert.equal(noStorage,"storage-unavailable");
 assert.equal(canCollectPhotos(noStorage),true);
 assert.equal(canUploadPhotos(noStorage),false);
 const draft=photoControls({...ready,open:false});
 assert.equal(draft,"collect-only");
 assert.equal(canUploadPhotos(draft),false);
 assert.equal(canUploadPhotos(photoControls(ready)),true);
});
