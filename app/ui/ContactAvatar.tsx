'use client';
import Image from 'next/image';import {useEffect,useRef,useState} from 'react';import s from './conversation.module.css';
export default function ContactAvatar({name,photoUrl}:{name:string;photoUrl?:string}){
 const [url,setUrl]=useState('');const node=useRef<HTMLSpanElement>(null);
 useEffect(()=>{setUrl('');if(!photoUrl)return;let active=true,visible=false,objectUrl='';let controller:AbortController|null=null;
 const load=async()=>{if(!active||!visible||document.visibilityState!=='visible')return;controller?.abort();const c=new AbortController();controller=c;try{const r=await fetch(photoUrl,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.any([c.signal,AbortSignal.timeout(15000)])});if(!r.ok||!r.headers.get('content-type')?.startsWith('image/jpeg'))throw Error();const blob=await r.blob();if(!active||c.signal.aborted)return;const next=URL.createObjectURL(blob);if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=next;setUrl(next);}catch{if(active&&!c.signal.aborted){if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl='';setUrl('');}}};
 const refresh=()=>void load();const observer=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);if(visible)refresh();}):null;if(observer&&node.current)observer.observe(node.current);else{visible=true;refresh();}const timer=setInterval(refresh,60000);window.addEventListener('focus',refresh);window.addEventListener('school-contact-photo-updated',refresh);
 return()=>{active=false;controller?.abort();observer?.disconnect();clearInterval(timer);window.removeEventListener('focus',refresh);window.removeEventListener('school-contact-photo-updated',refresh);if(objectUrl)URL.revokeObjectURL(objectUrl);};},[photoUrl]);
 const parts=name.trim().split(/\s+/).filter(Boolean),initials=(parts.length>1?[parts[0],parts.at(-1)!]:parts).map(p=>Array.from(p)[0]).join('').toLocaleUpperCase()||'?';
 return <span ref={node} className={s.avatar} role='img' aria-label={`${name} · ${url?'profile photo':'initials avatar'}`}>{url?<Image unoptimized src={url} alt='' width={48} height={48}/>:initials}</span>;
}
