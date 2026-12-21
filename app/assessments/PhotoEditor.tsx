"use client";
import {useEffect,useId,useRef,useState,type CSSProperties,type PointerEvent} from 'react';
import {cropKeyDelta,cropScreenBounds,moveCropHandle,type CropHandle,type CropSize} from './cropGeometry';
import {drawPhoto,fullPhoto,preparePhoto,type PhotoEdits} from './photoPreparation';
import styles from './assessment.module.css';
let previewWork:Promise<void>=Promise.resolve();
export function LocalPhoto({file,edits=fullPhoto}:{file:File;edits?:PhotoEdits}){
 const canvas=useRef<HTMLCanvasElement>(null);const [error,setError]=useState('');
 useEffect(()=>{let active=true;setError('');previewWork=previewWork.catch(()=>{}).then(async()=>{if(!active)return;const target=document.createElement('canvas');try{await drawPhoto(file,target,edits);if(active&&canvas.current){const ratio=Math.min(1,600/target.width,800/target.height);canvas.current.width=Math.round(target.width*ratio);canvas.current.height=Math.round(target.height*ratio);canvas.current.getContext('2d')?.drawImage(target,0,0,canvas.current.width,canvas.current.height);}}catch{if(active)setError('Preview unavailable. Reset the crop or choose another photo.');}finally{target.width=0;target.height=0;}});return()=>{active=false;};},[file,edits]);
 return <>{error?<p role='alert' className={styles.error}>{error}</p>:null}<canvas ref={canvas} className={styles.localPhoto} role='img' aria-label='Local page preview. Check that all writing is clear and included.'/></>;
}

const handles=[
 ['topLeft','Top-left corner',styles.cropTopLeft],
 ['top','Top edge',styles.cropTop],
 ['topRight','Top-right corner',styles.cropTopRight],
 ['left','Left edge',styles.cropLeft],
 ['right','Right edge',styles.cropRight],
 ['bottomLeft','Bottom-left corner',styles.cropBottomLeft],
 ['bottom','Bottom edge',styles.cropBottom],
 ['bottomRight','Bottom-right corner',styles.cropBottomRight],
] as const;

type Preview={file:File;turns:number;scan:boolean;size:CropSize}|{file:File;turns:number;scan:boolean;error:string};
type Drag={pointer:number;handle:CropHandle;x:number;y:number;width:number;height:number;initial:PhotoEdits};
export default function PhotoEditor({file,onApply,onCancel,allowScan=false}:{file:File;allowScan?:boolean;onApply:(file:File)=>void;onCancel:()=>void}){
 const [edits,setEdits]=useState<PhotoEdits>(fullPhoto);const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 const [preview,setPreview]=useState<Preview|null>(null);
 const canvas=useRef<HTMLCanvasElement>(null),stage=useRef<HTMLDivElement>(null),drag=useRef<Drag|null>(null);
 const instructions=useId(),heading=useId();
 const {turns}=edits,scan=Boolean(edits.scan);
 const current=preview?.file===file&&preview.turns===turns&&preview.scan===scan?preview:null;
 const size=current&&'size' in current?current.size:null;
 const bounds=cropScreenBounds(edits);

 useEffect(()=>{
  let active=true;
  previewWork=previewWork.catch(()=>{}).then(async()=>{
   if(!active)return;
   const target=document.createElement('canvas');
   try{
    // Decode only when loading or changing orientation/clean scan, never while dragging.
    const original=await drawPhoto(file,target,{...fullPhoto,turns,scan});
    if(active&&canvas.current){
     const ratio=Math.min(1,900/target.width,1100/target.height);
     canvas.current.width=Math.max(1,Math.round(target.width*ratio));
     canvas.current.height=Math.max(1,Math.round(target.height*ratio));
     const context=canvas.current.getContext('2d');
     if(!context)throw Error('Preview unavailable.');
     context.drawImage(target,0,0,canvas.current.width,canvas.current.height);
     setPreview({file,turns,scan,size:original});
    }
   }catch{if(active)setPreview({file,turns,scan,error:'Could not open this photo for editing. Cancel and choose another image.'});}
   finally{target.width=0;target.height=0;}
  });
  return()=>{active=false;};
 },[file,turns,scan]);

 function startDrag(event:PointerEvent<HTMLButtonElement>,handle:CropHandle){
  if(!size||event.button!==0||drag.current||busy)return;
  const rect=stage.current?.getBoundingClientRect();
  if(!rect?.width||!rect.height)return;
  event.currentTarget.setPointerCapture(event.pointerId);
  drag.current={pointer:event.pointerId,handle,x:event.clientX,y:event.clientY,width:rect.width,height:rect.height,initial:edits};
 }
 function reposition(event:PointerEvent<HTMLButtonElement>){
  const started=drag.current;
  if(!started||started.pointer!==event.pointerId||!size)return;
  setEdits(moveCropHandle(started.initial,started.handle,(event.clientX-started.x)*100/started.width,(event.clientY-started.y)*100/started.height,size));
 }
 function finishDrag(event:PointerEvent<HTMLButtonElement>){
  if(drag.current?.pointer===event.pointerId)drag.current=null;
 }
 async function apply(){
  if(!size||busy)return;
  setBusy(true);setError('');
  try{onApply(await preparePhoto(file,edits));}
  catch(e){setError(e instanceof Error?e.message:'Could not prepare this page.');}
  finally{setBusy(false);}
 }
 const aspect=size?(turns%2?size.height/size.width:size.width/size.height):1;
 const frameStyle={left:bounds.left+'%',right:bounds.right+'%',top:bounds.top+'%',bottom:bounds.bottom+'%'};
 return <section className={styles.editor} aria-labelledby={heading}>
  <h3 id={heading}>{allowScan?'Crop, rotate & clean scan':'Crop and rotate'}</h3>
  <p id={instructions}>Drag the corners or edges around the page. Keep every word and page number inside the frame. With a keyboard, Tab to a handle and use the arrow keys; hold Shift for larger steps.</p>
  <fieldset disabled={busy} className={styles.fieldset}>
   {!current?<p role='status'>Loading crop preview…</p>:null}
   {current&&'error' in current?<p role='alert' className={styles.error}>{current.error}</p>:null}
   <div className={styles.cropWrap} hidden={!size}>
    <div className={styles.cropStage} ref={stage} style={{'--crop-aspect':aspect} as CSSProperties} role='group' aria-label='Photo crop frame' aria-describedby={instructions}>
     <canvas ref={canvas} className={styles.cropImage} role='img' aria-label='Original photo with your crop frame'/>
     {size?<><div className={styles.cropShade} aria-hidden='true'><div className={styles.cropFrame} style={frameStyle}/></div>
      <div className={styles.cropControls} style={frameStyle}>
       {handles.map(([name,label,style])=><button key={name} type='button' className={styles.cropHandle+' '+style} aria-label={'Move '+label.toLowerCase()}
        onPointerDown={e=>startDrag(e,name)} onPointerMove={reposition} onPointerUp={e=>{reposition(e);finishDrag(e);}} onPointerCancel={finishDrag} onLostPointerCapture={finishDrag}
        onKeyDown={e=>{if(drag.current)return;const delta=cropKeyDelta(e.key,e.shiftKey);if(!delta||(name==='left'||name==='right')&&!delta.x||(name==='top'||name==='bottom')&&!delta.y)return;e.preventDefault();setEdits(value=>moveCropHandle(value,name,delta.x,delta.y,size));}}>
        <span aria-hidden='true'/>
       </button>)}
      </div>
     </>:null}
    </div>
   </div>
   {allowScan?<label className={styles.check}><input type='checkbox' checked={scan} onChange={e=>{drag.current=null;const checked=e.target.checked;setEdits(x=>({...x,scan:checked}));}}/>Clean scan: greyscale and gentle contrast. Compare thin writing with the original.</label>:null}
   <div className={styles.cropActions}>
    <button type='button' disabled={!size} onClick={()=>{drag.current=null;setEdits(x=>({...x,turns:(x.turns+1)%4}));}}>Rotate 90°</button>
    <button type='button' onClick={()=>{drag.current=null;setEdits(fullPhoto);setError('');}}>Reset edits</button>
    <button type='button' onClick={onCancel}>Cancel</button>
    <button type='button' className={styles.primary} disabled={!size} onClick={()=>void apply()}>Use this page</button>
   </div>
  </fieldset>
  {busy?<p role='status'>Preparing page…</p>:null}{error?<p role='alert' className={styles.error}>{error}</p>:null}
 </section>;
}
