'use client';
import {useEffect,useRef} from 'react';
/** Keep an explicit view/edit transition visible without moving focus on initial load. */
export function useSectionFocus(editing:boolean){
 const heading=useRef<HTMLHeadingElement>(null),previous=useRef(editing);
 useEffect(()=>{if(previous.current===editing)return;previous.current=editing;const frame=requestAnimationFrame(()=>{heading.current?.scrollIntoView({block:'start'});heading.current?.focus({preventScroll:true});});return()=>cancelAnimationFrame(frame);},[editing]);
 return heading;
}
