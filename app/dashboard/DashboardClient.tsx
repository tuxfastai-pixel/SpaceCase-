"use client";
import ParentPhotoSettings from "../ui/ParentPhotoSettings";
import SchoolNoticeLink from "../ui/SchoolNoticeLink";

import { useEffect, useState } from "react";

import {SchoolWatermark,SchoolLogo} from "../ui/appearance/Appearance";
import styles from "./dashboard.module.css";
import WorkspaceIcon from "../ui/WorkspaceIcon";

import {SearchMatch,SearchResults} from "../ui/search/SearchResults";
import ClassTools from "./ClassTools";
import UnassignedWorkspace from "./UnassignedWorkspace";
import DayOverview from "./DayOverview";
import {schoolContextSchema,orderedClasses,classPath,type SchoolContext} from "./workspaceModel";

type DashboardState =
  | { status: "loading" }
  | { status: "ready"; context: SchoolContext }
  | { status: "unauthenticated" }
  | { status: "onboarding" }
  | { status: "unavailable" };

export default function DashboardClient({teacherIntent=false}:{teacherIntent?:boolean}) {
  const [state, setState] = useState<DashboardState>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();

    const timeout=setTimeout(()=>controller.abort(),20000);
    async function load() {
      try {
        const response = await fetch("/api/v1/school/context", {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
          signal: controller.signal,
        });

        if (response.status === 401) {
          setState({ status: "unauthenticated" });
          return;
        }

        if (!response.ok) {
          if (response.status === 403) {
            setState({ status: "onboarding" });
            return;
          }
          setState({ status: "unavailable" });
          return;
        }

        const body = await response.json();
        const parsed=schoolContextSchema.safeParse(body.schoolContext);
        if (!parsed.success) {
          setState({ status: "unavailable" });
          return;
        }

        setState({ status: "ready", context: parsed.data });
      } catch {
        if (controller.signal.aborted && stopped) return;
        setState({ status: "unavailable" });
      } finally {clearTimeout(timeout);}
    }

    let stopped=false;
    void load();
    return () => {stopped=true;clearTimeout(timeout);controller.abort();};
  }, []);

  if (state.status === "loading") {
    return <DashboardShell teacherIntent={teacherIntent}><StatusPanel title="Checking your workspace" body="Checking your school and current class access…" /></DashboardShell>;
  }

  if (state.status === "unauthenticated") {
    return (
      <DashboardShell teacherIntent={teacherIntent}>
        <StatusPanel
          title="Sign in required"
          body="Your session has ended. Sign in again to continue."
        />
        <a href={teacherIntent?"/login?onboarding=teacher":"/login"}>Continue to sign in</a>
      </DashboardShell>
    );
  }

  if (state.status === "onboarding") {
    return teacherIntent?<DashboardShell teacherIntent><section className={styles.statusPanel}><p className={styles.eyebrow}>Teacher workspace</p><h1>Teacher access is not connected yet</h1><p>This signed-in account has no current teaching workspace. Use the Google email your school invited as Teacher. Accept that invitation, then ask the school administrator to assign your class.</p><p><a href='/join'>Accept a staff invitation</a> · <a href='/teacher'>Check teacher access again</a> · <a href='/dashboard'>Open my assigned workspace</a></p><p>Choosing Teacher does not change your school role or grant access to learner records.</p></section></DashboardShell>:<UnassignedWorkspace/>;
  }

  if (state.status === "unavailable") {
    return (
      <DashboardShell teacherIntent={teacherIntent}>
        <StatusPanel
          title="Workspace temporarily unavailable"
          body="We couldn’t load your school workspace. Please refresh and try again. No learner records have been shown."
        />
      </DashboardShell>
    );
  }

  const { context } = state;
  if (context.setupStatus === "CLASS_ASSIGNMENT_REQUIRED") {
    return <DashboardShell teacherIntent={teacherIntent}><StatusPanel title="Your class assignment needs to be completed" body="Ask your school administrator to assign your class, then refresh your Teacher workspace. You don’t need to accept the invitation again." /><p><button type="button" onClick={() => window.location.reload()}>Refresh workspace</button></p></DashboardShell>;
  }
  return <WorkspaceHome context={context}/>;
}

export function WorkspaceHome({context}:{context:SchoolContext}){
  const [selectedId,setSelectedId]=useState(()=>typeof window!=="undefined"?new URL(window.location.href).searchParams.get("class")??"":"");
  function chooseClass(id:string){setSelectedId(id);const url=new URL(window.location.href);url.searchParams.set("class",id);window.history.replaceState(null,"",url);}
  const [classSearch,setClassSearch]=useState("");
  const classes=orderedClasses(context.classes);
  const selected=classes.find(c=>c.classId===selectedId)??classes[0];
  const matches=orderedClasses(context.classes,classSearch);
  const operational=context.setupStatus!=="CLASSROOM_SETUP_REQUIRED"&&context.schoolWorkspace.configured===true;
  return <DashboardShell teacherIntent><SchoolWatermark school={context.schoolId} view="teacher"/>
    <section className={styles.hero} aria-labelledby="dashboard-heading"><div><SchoolLogo school={context.schoolId} view="teacher"/><p className={styles.eyebrow}>Teacher workspace</p><h1 id="dashboard-heading">Your teaching day</h1><p className={styles.lead}>A little less admin. More space to teach. Pick up your class work below.</p></div><div className={styles.authorityBadge}><span>Academic year</span><strong>{context.schoolWorkspace.academicYearLabel??"School year not set"}</strong></div></section>
    <ParentPhotoSettings teacher/><SchoolNoticeLink schoolId={context.schoolId} variant="tile"/><nav className={styles.workspaceNav} aria-label="Workspace sections">{operational&&selected?.workspaceConfigured?<a href="#day-heading">Today</a>:null}<a href="#classes-heading">Classes</a>{operational&&selected?.workspaceConfigured?<a href={classPath(context.schoolId,selected.classId,"assessments")}>Assessments</a>:null}<a href="#tools-heading">All tools</a><a href="#teacher-examples">Help & examples</a></nav>
    {operational&&selected?.workspaceConfigured?<section className={styles.quickStart} aria-label="Quick actions for current class"><div><p className={styles.eyebrow}>Let’s get started</p><h2>{selected.name??"Your class"}</h2><p>Choose what you’d like to do next.</p></div><div className={styles.quickActions}><a href={classPath(context.schoolId,selected.classId,"attendance")}><WorkspaceIcon name="attendance"/>Take attendance <span aria-hidden="true">↗</span></a><a href={`${classPath(context.schoolId,selected.classId,"assessments")}?scan=1`}><WorkspaceIcon name="camera"/>Scan / upload work <span aria-hidden="true">↗</span></a><a href={classPath(context.schoolId,selected.classId,"planner")}><WorkspaceIcon name="planner"/>Plan a lesson <span aria-hidden="true">↗</span></a></div></section>:null}
    <section className={styles.classPicker} aria-labelledby="classes-heading"><div className={styles.sectionHeader}><div><p className={styles.eyebrow}>{classes.length} assigned {classes.length===1?"class":"classes"}</p><h2 id="classes-heading">Choose your class</h2></div><button className={styles.secondaryButton} type="button" onClick={()=>window.location.reload()}>Refresh class access</button></div>
      <div className={styles.pickerFields}><label>Find a class<input type="search" value={classSearch} onChange={e=>setClassSearch(e.target.value)} placeholder="Search by class name"/></label><label>Current class<select value={selected?.classId??""} onChange={e=>chooseClass(e.target.value)}>{classes.map((c,i)=><option key={c.classId} value={c.classId}>{c.name??`Assigned class ${i+1}`}{c.academicYear?` · ${c.academicYear}`:""}</option>)}</select></label></div>
      {classSearch?<SearchResults active><div className={styles.classChips} aria-label="Class search results">{matches.length?matches.map(c=><button type="button" key={c.classId} aria-pressed={selected?.classId===c.classId} onClick={()=>chooseClass(c.classId)}><SearchMatch text={c.name??"Assigned class"} query={classSearch}/></button>):<p>No assigned classes match this search.</p>}</div></SearchResults>:null}
      <p className={styles.subtle}>Only your current assigned classes appear here. Contact your school administrator if a class is missing.</p>
    </section>
    {selected?<>{operational&&selected.workspaceConfigured?<DayOverview key={`${context.schoolId}:${selected.classId}`} schoolId={context.schoolId} classId={selected.classId}/>:null}<ClassTools schoolId={context.schoolId} classroom={selected} schoolConfigured={operational}/></>:<p className={styles.emptyState}>No current class assignments are available. Ask your school administrator to assign your classes.</p>}
    <p><a href="/family/onboarding">Family setup: start or continue your private draft</a> · <a href="/family/connections">My school connections</a></p>
    <section className={styles.roadmap} aria-labelledby="next-heading"><p className={styles.eyebrow}>Still to come</p><h2 id="next-heading">More support for your working day</h2><p><a href="/pilot">School pilot guide & testing checklist</a></p><p>Official term reports, reviewed family communication, teaching resources and the SpaceCase Teacher Assistant are planned. These capabilities will appear as tools once they are available.</p><p className={styles.subtle}>Your planning, homework and observation notes remain private to your teacher workspace. Automatic email delivery and live AI execution are not enabled.</p></section>
  </DashboardShell>;
}

function DashboardShell({ children,teacherIntent=false }: Readonly<{ children: React.ReactNode;teacherIntent?:boolean }>) {
  return (
    <main className={styles.page}>
      <header className={styles.topbar}>
        <div className={styles.brand}>
          <span className={styles.brandMark}>S</span>
          <div>
            <strong>SpaceCase</strong>
            <span>A little room to grow</span>
          </div>
        </div>
        <div><form action="/auth/google?choose_account=1" method="post">{teacherIntent&&<input type="hidden" name="onboarding" value="teacher"/>}<button type="submit">Use another Google account</button></form><form action="/auth/logout" method="post"><button type="submit">Sign out</button></form></div>
      </header>
      <div className={styles.content}>{children}</div>
    </main>
  );
}

function StatusPanel({ title, body }: Readonly<{ title: string; body: string }>) {
  return (
    <section className={styles.statusPanel}>
      <p className={styles.eyebrow}>Secure workspace</p>
      <h1>{title}</h1>
      <p>{body}</p>
      <p><a href="/teacher">Check teacher workspace again</a> · <a href="/support?area=DASHBOARD">Get help with this workspace</a></p>
    </section>
  );
}
