'use client';
import {usePathname} from 'next/navigation';
import {homeDestination} from '../../platform/navigation/homeDestination';
import s from './homeNavigation.module.css';
export default function HomeNavigation(){
 const path=usePathname();
 return <nav className={s.bar} aria-label='Home navigation'><a className={s.link} href={homeDestination(path)}><svg aria-hidden='true' focusable='false' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round'><path d='m3 10 9-7 9 7M5 9v12h5v-7h4v7h5V9'/></svg><span>Home</span></a></nav>;
}
