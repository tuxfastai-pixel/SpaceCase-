import test from 'node:test';
import assert from 'node:assert/strict';
import {savePhotoAfterDetails} from '../../app/family/onboarding/photoSave';
test('photo upload waits for details and uses the newly persisted revision',async()=>{
 let finish!:(revision:number)=>void;const saved=new Promise<number>(resolve=>{finish=resolve;});const uploads:number[]=[];
 const result=savePhotoAfterDetails(()=>saved,async revision=>{uploads.push(revision);return revision+1;});
 await Promise.resolve();assert.deepEqual(uploads,[]);finish(8);assert.equal(await result,9);assert.deepEqual(uploads,[8]);
});
test('validation rejection or failed details save cannot upload a photo',async()=>{
 let uploads=0;const upload=async()=>{uploads++;};
 assert.equal(await savePhotoAfterDetails(async()=>null,upload),null);
 await assert.rejects(savePhotoAfterDetails(async()=>{throw Error('DRAFT_CHANGED');},upload),/DRAFT_CHANGED/);
 assert.equal(uploads,0);
});
test('failed photo upload is reported without retrying the saved details',async()=>{
 let saves=0;await assert.rejects(savePhotoAfterDetails(async()=>{saves++;return 2;},async()=>{throw Error('upload failed');}),/upload failed/);assert.equal(saves,1);
});
