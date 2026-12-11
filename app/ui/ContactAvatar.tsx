import s from './conversation.module.css';
export default function ContactAvatar({name}:{name:string}){
 const parts=name.trim().split(/\s+/).filter(Boolean),initials=(parts.length>1?[parts[0],parts.at(-1)!]:parts).map(p=>Array.from(p)[0]).join('').toLocaleUpperCase()||'?';
 return <span className={s.avatar} role='img' aria-label={`${name} · initials avatar`}>{initials}</span>;
}
