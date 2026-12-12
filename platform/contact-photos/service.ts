import {randomUUID} from 'node:crypto';
import type {Pool} from 'pg';
export class ContactPhotoError extends Error{constructor(public code:string,public status=409){super(code);}}
export async function photoStatus(pool:Pool,owner:string){const row=(await pool.query('SELECT revision,jpeg IS NOT NULL AS present FROM school_contacts.photos WHERE owner_person_id=$1',[owner])).rows[0];return row??{revision:0,present:false};}
export async function readContactPhoto(pool:Pool,owner:string){const row=(await pool.query('SELECT jpeg FROM school_contacts.photos WHERE owner_person_id=$1 AND jpeg IS NOT NULL',[owner])).rows[0];if(!row)throw new ContactPhotoError('PHOTO_NOT_FOUND',404);return row.jpeg as Buffer;}
export async function changeContactPhoto(pool:Pool,owner:string,revision:number,jpeg:Buffer|null){
 const db=await pool.connect();try{await db.query('BEGIN');await db.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[`contact-photo:${owner}`]);
 const old=(await db.query('SELECT revision FROM school_contacts.photos WHERE owner_person_id=$1 FOR UPDATE',[owner])).rows[0];if((old?.revision??0)!==revision||revision>=2147483647)throw new ContactPhotoError('PHOTO_CHANGED');
 if(jpeg){const recent=(await db.query("SELECT count(*)::int AS n FROM school_contacts.photo_events WHERE owner_person_id=$1 AND action='SHARE' AND created_at>now()-interval '1 minute'",[owner])).rows[0].n;if(recent>=5)throw new ContactPhotoError('PHOTO_RATE_LIMIT',429);}
 const next=revision+1;await db.query("INSERT INTO school_contacts.photos(owner_person_id,revision,jpeg,consent_version) VALUES($1,$2,$3,$4) ON CONFLICT(owner_person_id) DO UPDATE SET revision=EXCLUDED.revision,jpeg=EXCLUDED.jpeg,consent_version=EXCLUDED.consent_version,updated_at=now()",[owner,next,jpeg,jpeg?'school-contacts-v1':null]);
 await db.query('INSERT INTO school_contacts.photo_events(id,owner_person_id,revision,action) VALUES($1,$2,$3,$4)',[randomUUID(),owner,next,jpeg?'SHARE':'REMOVE']);await db.query('COMMIT');return {revision:next,present:Boolean(jpeg)};
 }catch(e){await db.query('ROLLBACK');throw e;}finally{db.release();}
}
// Revalidate current scoped conversation access after retrieving bytes, before returning them.
export async function authorisedPhoto(authorize:()=>Promise<string>,read:(owner:string)=>Promise<Buffer>){const owner=await authorize();const bytes=await read(owner);if(await authorize()!==owner)throw new ContactPhotoError('PHOTO_FORBIDDEN',403);return bytes;}
