"use client";
import {useEffect,useState} from "react";
import {AdministratorGuide} from "../help/AdministratorHelp";
import {useSectionFocus} from '../ui/useSectionFocus';
import styles from "./admin.module.css";
type Settings={timezone:string|null;academicYearLabel:string|null;autoGenerateLearnerReferences:boolean};
type State={storageReady:boolean;workspace:Settings|null};
export default function WorkspaceSetup({schoolId,onDirty}:{schoolId:string;onDirty?:(dirty:boolean)=>void}){
 const [data,setData]=useState<State|null>(null),[editing,setEditing]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const [autoReferences,setAutoReferences]=useState(false),[timezone,setTimezone]=useState('Africa/Johannesburg'),[year,setYear]=useState(String(new Date().getFullYear()));
 const heading=useSectionFocus(editing);
 const url=`/api/v1/admin/schools/${schoolId}/workspace`;
 function restore(workspace:Settings|null){setAutoReferences(workspace?.autoGenerateLearnerReferences===true);setTimezone(workspace?.timezone??'Africa/Johannesburg');setYear(workspace?.academicYearLabel??String(new Date().getFullYear()));}
 useEffect(()=>{const controller=new AbortController();
  void fetch(url,{cache:'no-store',signal:controller.signal}).then(async r=>{if(!r.ok)throw new Error(r.status===401||r.status===403?'Administrator access is required.':'Learning settings are temporarily unavailable. Check your school access or try again later.');return r.json() as Promise<State>;})
   .then(value=>{if(!controller.signal.aborted){setData(value);restore(value.workspace);}}).catch(e=>{if(!controller.signal.aborted)setError(e.message);});return()=>controller.abort();
 },[url]);
 const unsaved=editing&&Boolean(data)&&(!data!.workspace||timezone!==data!.workspace.timezone||year!==data!.workspace.academicYearLabel||autoReferences!==data!.workspace.autoGenerateLearnerReferences);
 useEffect(()=>{onDirty?.(unsaved||busy);},[unsaved,busy,onDirty]);
 useEffect(()=>{if(!unsaved&&!busy)return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue='';};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[unsaved,busy]);
 async function save(){if(busy)return;setBusy(true);setError('');setNotice('');try{
  const response=await fetch(url,{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({timezone,academicYearLabel:year,autoGenerateLearnerReferences:autoReferences}),signal:AbortSignal.timeout(45000)});
  if(!response.ok)throw Error(response.status===400?'Check the timezone and academic year.':'Workspace settings could not be confirmed. Refresh before retrying.');
  setData({storageReady:true,workspace:{timezone,academicYearLabel:year,autoGenerateLearnerReferences:autoReferences}});setEditing(false);setNotice('Learning settings updated and current classes connected.');
 }catch(e){setError(e instanceof Error?e.message:'The save could not be confirmed. Your edits are still here. Refresh to check before retrying.');}finally{setBusy(false);}}
 return <section className={styles.card}><h2 ref={heading} tabIndex={-1}>Learning workspace settings</h2><AdministratorGuide topic='setup'/><p>These settings belong to your existing school. Learner enrolment and class assignments are managed separately.</p>
  {error&&<p className={styles.error} role='alert'>{error}</p>}{notice&&<p className={styles.notice} role='status'>{notice}</p>}
  {data?editing?<form onSubmit={e=>{e.preventDefault();void save();}}><div className={styles.grid}><label className={styles.field}>Timezone<input required maxLength={80} value={timezone} disabled={busy} onChange={e=>setTimezone(e.target.value)}/></label><label className={styles.field}>Academic year label<input required maxLength={40} value={year} disabled={busy} onChange={e=>setYear(e.target.value)}/></label></div><label><input type='checkbox' checked={autoReferences} disabled={busy} onChange={e=>setAutoReferences(e.target.checked)}/> Automatically generate references for new learners</label><p className={styles.note}>Existing learner references stay unchanged. Saving also connects current classes to the learning workspace.</p><div className={styles.actions}><button className={styles.primary} disabled={busy||!unsaved}>{busy?'Saving…':'Save changes'}</button><button type='button' className={styles.secondary} disabled={busy} onClick={()=>{restore(data.workspace);setEditing(false);setError('');}}>Cancel</button></div></form>:<>{data.workspace?<dl className={styles.profileGrid}><div><dt>Timezone</dt><dd>{data.workspace.timezone||'Not provided'}</dd></div><div><dt>Academic year</dt><dd>{data.workspace.academicYearLabel||'Not provided'}</dd></div><div><dt>Generate missing learner references</dt><dd>{data.workspace.autoGenerateLearnerReferences?'Automatically':'Entered by staff'}</dd></div></dl>:<p>Learning settings have not been configured for this school yet.</p>}<button type='button' className={styles.secondary} onClick={()=>{restore(data.workspace);setNotice('');setEditing(true);}}>{data.workspace?'Edit learning settings':'Configure learning settings'}</button></>:!error?<p role='status'>Loading saved learning settings…</p>:null}
 </section>;
}
