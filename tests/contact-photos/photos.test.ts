import test from 'node:test';import assert from 'node:assert/strict';import sharp from 'sharp';
import {ownPhotoHandler,photoHeaders} from '../../platform/contact-photos/http';import {authorisedPhoto,ContactPhotoError} from '../../platform/contact-photos/service';
test('contact photo sharing requires authenticated owner, same origin, explicit consent and revision',async()=>{
 const old=process.env.SPACECASE_PUBLIC_URL;process.env.SPACECASE_PUBLIC_URL='https://school.example';let calls=0;let logged=true;
 const handler=ownPhotoHandler({session:async()=>logged?{personId:'owner'}:null,status:async o=>{assert.equal(o,'owner');return {revision:0,present:false};},read:async o=>{assert.equal(o,'owner');return Buffer.from('jpeg');},change:async(o,v,b)=>{assert.equal(o,'owner');assert.equal(v,0);assert.ok(b);const m=await sharp(b!).metadata();assert.equal(m.width,256);assert.equal(m.exif,undefined);calls++;return {revision:1,present:true};}});
 const bytes=await sharp({create:{width:200,height:200,channels:3,background:'blue'}}).withMetadata().png().toBuffer();
 const req=(method='PUT',extra:Record<string,string>={},body?:Buffer)=>new Request('https://school.example/api/v1/family/contact-photo',{method,headers:{authorization:'Bearer synthetic',origin:'https://school.example','x-photo-revision':'0',...extra},body:body?new Uint8Array(body):method==='PUT'?new Uint8Array(bytes):undefined});
 try{
 assert.equal((await handler(req('PUT'))).status,400);assert.equal(calls,0);
 assert.equal((await handler(req('PUT',{'x-photo-consent':'school-contacts-v1',origin:'https://other.example'}))).status,403);
 logged=false;assert.equal((await handler(req('GET'))).status,401);logged=true;
 const saved=await handler(req('PUT',{'x-photo-consent':'school-contacts-v1'}));assert.equal(saved.status,200);assert.deepEqual(await saved.json(),{revision:1,present:true});assert.equal(calls,1);
 assert.equal((await handler(new Request('https://school.example/api/v1/family/contact-photo?owner=someone',{headers:{authorization:'Bearer synthetic'}}))).status,400);
 assert.equal((await handler(req('PUT',{'x-photo-consent':'school-contacts-v1'},Buffer.alloc(2097153)))).status,413);assert.equal(calls,1);
 const image=await handler(req('GET'));assert.equal(image.headers.get('content-type'),'image/jpeg');assert.equal(image.headers.get('cache-control'),photoHeaders['cache-control']);
 }finally{if(old===undefined)delete process.env.SPACECASE_PUBLIC_URL;else process.env.SPACECASE_PUBLIC_URL=old;}
});
test('photo retrieval stops on revoked or changed conversation authority',async()=>{
 let read=0;await assert.rejects(authorisedPhoto(async()=>{throw new ContactPhotoError('PHOTO_FORBIDDEN',403);},async()=>{read++;return Buffer.from('private');}));assert.equal(read,0);
 let count=0;await assert.rejects(authorisedPhoto(async()=>++count===1?'owner':'different',async()=>Buffer.from('private')),/PHOTO_FORBIDDEN/);
 count=0;await assert.rejects(authorisedPhoto(async()=>{if(++count===2)throw Error('revoked');return 'owner';},async()=>Buffer.from('private')),/revoked/);
 assert.equal((await authorisedPhoto(async()=>'owner',async()=>Buffer.from('private'))).toString(),'private');
});
