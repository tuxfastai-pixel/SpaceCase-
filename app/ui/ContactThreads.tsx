'use client';
import {useState} from 'react';
import ContactAvatar from './ContactAvatar';
import s from './conversation.module.css';
export type ContactThread={id:string;name:string;context:string;unread:boolean;resolved:boolean;detail?:string;photoUrl?:string};
export default function ContactThreads({contacts,selected,onSelect,heading='Parents & caregivers',searchLabel='Find a parent or learner'}:{heading?:string;searchLabel?:string;contacts:ContactThread[];selected:string;onSelect:(id:string)=>void}){
 const [search,setSearch]=useState('');const needle=search.trim().toLocaleLowerCase();const filtered=contacts.filter(c=>`${c.name} ${c.context} ${c.detail??''}`.toLocaleLowerCase().includes(needle)).sort((a,b)=>Number(b.unread)-Number(a.unread));
 return <aside className={s.contactList} aria-label='Parent conversations'><div className={s.contactListHead}><h3>{heading}</h3><p>{contacts.length} {contacts.length===1?'conversation':'conversations'} · unread first</p><label>{searchLabel}<input type='search' value={search} onChange={e=>setSearch(e.target.value)} placeholder='Search names…'/></label></div><div className={s.contactRows}>{filtered.map(c=><button type='button' key={c.id} className={`${s.contactRow} ${c.id===selected?s.selectedContact:''}`} aria-pressed={c.id===selected} onClick={()=>onSelect(c.id)}><ContactAvatar name={c.name} photoUrl={c.photoUrl}/><span className={s.contactText}><strong>{c.name}</strong><span>{c.context}</span>{c.detail&&<span>{c.detail}</span>}<small>{c.resolved?'Resolved':'Open conversation'}</small></span>{c.unread&&<span className={s.unread} aria-label='Unread reply'>New</span>}</button>)}{!filtered.length&&<p className={s.empty}>No conversations match these names.</p>}</div></aside>;
}
