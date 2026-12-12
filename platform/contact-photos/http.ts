import {z} from 'zod';
import {noticeFresh} from '../../domains/school-notices/storage';
import {sameOrigin} from '../admin/peosProxy';import {resolvePeosAuthorization} from '../session/peosAuthorization';import {PeosSessionResolver} from '../session/peosSessionResolver';import {readServerEnvironment} from '../config/env';import {getDatabasePool} from '../db/pool';
import {avatar} from '../family/photos';import {FamilyDraftError} from '../../domains/family/contracts';
import {authorisedPhoto,changeContactPhoto,ContactPhotoError,photoStatus,readContactPhoto} from './service';
import {noticePhotoOwner,NoticeError} from '../../domains/school-notices/service';
import {schoolNoticesEnabled,noticeStaffDirectory,noticeAudience,NoticeAuthorityError} from '../notices/authority';
import {parentInboxEnabled,requireConversation} from '../communications/authority';import {conversation} from '../../domains/school-communications/service';
export const photoHeaders={'cache-control':'private, no-store, max-age=0','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'",vary:'Cookie, Authorization','cross-origin-resource-policy':'same-origin'};
const fail=(error:string,status:number)=>Response.json({error},{status,headers:photoHeaders});
const image=(bytes:Buffer)=>new Response(new Uint8Array(bytes),{headers:{...photoHeaders,'content-type':'image/jpeg','content-disposition':'inline'}});
const revision=z.coerce.number().int().min(0).max(2147483646);
type OwnerDeps={session:(r:Request)=>Promise<{personId:string}|null>;status:(owner:string)=>Promise<unknown>;read:(owner:string)=>Promise<Buffer>;change:(owner:string,v:number,b:Buffer|null)=>Promise<unknown>};
export function ownPhotoHandler(deps:OwnerDeps){return async(r:Request)=>{try{
 if(!['GET','PUT','DELETE'].includes(r.method))return fail('METHOD_NOT_ALLOWED',405);
 if(r.method!=='GET'&&!sameOrigin(r))return fail('FORBIDDEN',403);
 if(!resolvePeosAuthorization(r))return fail('UNAUTHENTICATED',401);const session=await deps.session(r);if(!session)return fail('UNAUTHENTICATED',401);
 const q=new URL(r.url).searchParams;if([...q.keys()].some(k=>q.getAll(k).length!==1))return fail('INVALID_INPUT',400);const input=z.object({mode:z.literal('status').optional(),v:z.string().regex(/^\d+$/).optional()}).strict().parse(Object.fromEntries(q));
 if(r.method==='GET')return input.mode?Response.json(await deps.status(session.personId),{headers:photoHeaders}):image(await deps.read(session.personId));
 if(input.mode||input.v)return fail('INVALID_INPUT',400);if(r.headers.get('x-photo-revision')===null)return fail('INVALID_INPUT',400);const v=revision.parse(r.headers.get('x-photo-revision'));let bytes:Buffer|null=null;
 if(r.method==='PUT'){
 if(r.headers.get('x-photo-consent')!=='school-contacts-v1')return fail('PHOTO_CONSENT_REQUIRED',400);
 const reader=r.body?.getReader();if(!reader)return fail('INVALID_PHOTO',400);const chunks:Uint8Array[]=[];let size=0;try{for(;;){const p=await reader.read();if(p.done)break;size+=p.value.length;if(size>2097152){await reader.cancel();return fail('PHOTO_TOO_LARGE',413);}chunks.push(p.value);}}finally{reader.releaseLock();}bytes=await avatar(Buffer.concat(chunks));
 }
 return Response.json(await deps.change(session.personId,v,bytes),{headers:photoHeaders});
 }catch(e){return photoFailure(e);}};}
function photoFailure(e:unknown){if(e instanceof ContactPhotoError||e instanceof FamilyDraftError||e instanceof NoticeError)return fail(e.code,e.status);if(e instanceof NoticeAuthorityError)return fail('PHOTO_FORBIDDEN',e.status);if(e instanceof z.ZodError)return fail('INVALID_INPUT',400);return fail('PHOTO_UNAVAILABLE',503);}
export async function ownPhotoRequest(r:Request){const env=readServerEnvironment();if(!env.PEOS_BASE_URL||env.SPACECASE_WORKSPACE_MODE!=='operational')return fail('PHOTO_UNAVAILABLE',503);return ownPhotoHandler({session:r=>new PeosSessionResolver(env.PEOS_BASE_URL!).resolve(r),status:o=>photoStatus(getDatabasePool(),o),read:o=>readContactPhoto(getDatabasePool(),o),change:(o,v,b)=>changeContactPhoto(getDatabasePool(),o,v,b)})(r);}
export async function staffPhotoRequest(r:Request){try{
 if(r.method!=='GET')return fail('METHOD_NOT_ALLOWED',405);if(!resolvePeosAuthorization(r))return fail('UNAUTHENTICATED',401);
 const q=new URL(r.url).searchParams;if([...q.keys()].some(k=>q.getAll(k).length!==1))return fail('INVALID_INPUT',400);const input=z.object({threadId:z.string().uuid(),kind:z.enum(['NOTICE','FINANCE']),schoolId:z.string().uuid().optional()}).strict().parse(Object.fromEntries(q));
 if(!schoolNoticesEnabled())return fail('PHOTO_UNAVAILABLE',503);await noticeStaffDirectory(r);const pool=getDatabasePool();
 const authorize=async()=>{if(input.kind==='NOTICE'){if(input.schoolId)throw new ContactPhotoError('INVALID_INPUT',400);return noticePhotoOwner(pool,input.threadId,{staff:(s,c)=>noticeAudience(r,s,c)});}
 if(!input.schoolId||!parentInboxEnabled())throw new ContactPhotoError('PHOTO_FORBIDDEN',403);
 await conversation(pool,{threadId:input.threadId},()=>requireConversation(r,'STAFF',input.schoolId!));
 const row=(await pool.query('SELECT parent_person_id FROM school_comms.threads WHERE id=$1',[input.threadId])).rows[0];const audience=await noticeAudience(r,input.schoolId,null);noticeFresh(audience);
 if(!row||!audience.recipients.some(p=>p.parentPersonId===row.parent_person_id))throw new ContactPhotoError('PHOTO_FORBIDDEN',403);return row.parent_person_id as string;};
 return image(await authorisedPhoto(authorize,o=>readContactPhoto(pool,o)));
 }catch(e){return photoFailure(e);}}
