import type {ReactNode} from 'react';
export type MessageTopic='notices'|'groups'|'private';
const shapes:Record<MessageTopic,ReactNode>={notices:<><path d='m4 10 12-5v14L4 14v-4Zm12-2 4 2v4l-4 2M6 15l1 5h4l-2-4'/></>,groups:<><circle cx='9' cy='8' r='3'/><path d='M3 20v-2a6 6 0 0 1 12 0v2M17 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 4v2'/></>,private:<><path d='M20 14V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12l4-3h4'/><rect x='13' y='14' width='8' height='7' rx='1.5'/><path d='M15 14v-2a2 2 0 0 1 4 0v2'/></>};
export default function MessageTopicIcon({kind}:{kind:MessageTopic}){return <svg aria-hidden='true' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.7' strokeLinecap='round' strokeLinejoin='round'>{shapes[kind]}</svg>;}
