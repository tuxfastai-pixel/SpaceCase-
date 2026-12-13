import {cookies,headers} from "next/headers";
import {supportAuthority} from "@/platform/support/authority";
import {PEOS_SESSION_COOKIE} from "@/platform/session/peosAuthorization";
import {redirect} from "next/navigation";
import {z} from "zod";
import {currentSession} from "@/platform/auth/currentSession";
import FounderClient from "./FounderClient";
export const metadata={title:'Founder control centre | SpaceCase'};
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<{school?:string}>}){if(!await currentSession())redirect("/login");
 const token=(await cookies()).get(PEOS_SESSION_COOKIE)?.value;
 if(!token)redirect("/login");
 const deploymentToken=process.env.VERCEL_ENV==="preview"?(await headers()).get("x-vercel-oidc-token"):null;
 let state:"allowed"|"denied"|"unavailable"="unavailable";
 try{const authority=await supportAuthority(new Request("https://spacecase.invalid",{headers:{authorization:`Bearer ${token}`,...(deploymentToken?{"x-vercel-oidc-token":deploymentToken}:{})}}));state=authority.founder?"allowed":"denied";}catch{/* Fail closed. */}
 if(state!=="allowed")return <main><h1>{state==="denied"?"Founder access required":"Founder access could not be checked"}</h1><p>{state==="denied"?"Your signed-in account does not have verified Founder authority.":"Please try again. No authority was inferred."}</p><p><a href="/dashboard">My assigned workspace</a></p><form action="/auth/google?choose_account=1" method="post"><button>Use another Google account</button></form></main>;
const q=await searchParams;const school=z.string().uuid().safeParse(q.school);return <FounderClient initialSchool={school.success?school.data:""}/>;}
