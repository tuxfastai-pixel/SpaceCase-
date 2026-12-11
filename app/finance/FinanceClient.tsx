"use client";
import SchoolNoticeLink from "../ui/SchoolNoticeLink";
import InboxBadge from '../ui/InboxBadge';
import ParentConversations from './ParentConversations';
import {SchoolWatermark,SchoolLogo} from "../ui/appearance/Appearance";
import { useEffect, useState, useRef, type FormEvent } from "react";
import { z } from "zod";
import { expenseCategories, formatZar, randToMinor } from "./forms";
import type { FinanceAction } from "../../platform/finance/peosAuthorization";
import s from "./finance.module.css";
import ActivityOffers from "./ActivityOffers";
import ActivityChargeLinks from "./ActivityChargeLinks";
import PaymentProofReview from "./PaymentProofReview";
import FamilyBillingAccess from "./FamilyBillingAccess";
import ActivityRegister from "./ActivityRegister";
import type {ActivityDetails} from "../../domains/school-activities/registerContracts";
import ActivityPlanning from "./ActivityPlanning";
import FinanceOverview from "./FinanceOverview";
import InvoiceForm from "./InvoiceForm";
import FinanceStaff from "./FinanceStaff";
import PaymentIntake from "./PaymentIntake";
import {FinanceIcon,FinanceStatus} from "./FinanceUi";
import {financeSections,financeWords,financeDateLabel} from "./presentation";
import AuditHistory from "./AuditHistory";
import {submissionNotice,submissionRecordId,type SubmissionNotice} from "./submissionNotice";
import {csvDownloadName} from "../../platform/downloads/filename";
import ReportDateInput from "../reports/ReportDateInput";
type School = { id: string; displayName: string; actions: FinanceAction[] };
const amount = z.string().regex(/^\d+$/),
  record = z.object({ id: z.string().uuid(), amountMinor: amount });
const invoice = record.extend({
  invoiceNumber: z.string(),
  learnerId: z.string(),
  description: z.string(),
  category: z.string(),
  dueDate: z.string(),
  instalments: z.array(
    z.object({
      sequence: z.number(),
      dueDate: z.string(),
      amountMinor: amount,
    }),
  ),
  status: z.string(),
  allocatedMinor: amount,
});
const payment = record.extend({
  reference: z.string(),
  verification: z.string(),
  method: z.string(),
  preparedBy: z.string(),
  allocatedMinor: amount,
  evidenceReference: z.string().nullable(),
});
const budget = record.extend({
  year: z.number(),
  category: z.string(),
  status: z.string(),
  preparedBy: z.string(),
  approvedMinor: amount,
});
const expense = record.extend({
  budgetId: z.string(),
  reference: z.string(),
  description: z.string(),
  status: z.string(),
  preparedBy: z.string(),
  evidenceReference: z.string(),
});
const reconciliation = z.object({
  id: z.string(),
  periodStart: z.string(),
  periodEnd: z.string(),
  status: z.string(),
  preparedBy: z.string(),
  evidenceReference: z.string().nullable(),
  snapshot: z
    .object({
      recordCount: z.string(),
      invoicedMinor: amount,
      verifiedMinor: amount,
      allocatedMinor: amount,
      approvedExpensesMinor: amount,
    })
    .passthrough()
    .nullable(),
  reviewReason: z.string().nullable(),
  revision: z.number(),
});
const workspace = z.object({
  account: z.object({ id: z.string(), status: z.string() }).nullable(),
  personId: z.string(),
  totals: z
    .object({
      invoicedMinor: amount,
      verifiedMinor: amount,
      reportedMinor: amount,
      allocatedMinor: amount,
      approvedExpensesMinor: amount,
    })
    .nullable()
    .optional(),
  invoices: z.array(invoice).optional(),
  payments: z.array(payment).optional(),
  budgets: z.array(budget).optional(),
  expenses: z.array(expense).optional(),
  reconciliations: z.array(reconciliation).optional(),
  audit: z
    .array(
      z.object({
        action: z.string(),
        resourceType: z.string(),
        resourceId: z.string(),
        occurredAt: z.string(),
        actorPersonId: z.string(),
        decision: z.string().nullable(),
        reason: z.string().nullable(),
      }),
    )
    .nullable()
    .optional(),
  truncated: z.boolean().optional(),
});
type Workspace = z.infer<typeof workspace>;
const errorMessages: Record<string, string> = {
  PAYMENT_LEARNER_MISMATCH:"This receipt is connected to another learner’s payment proof. Check the learner and invoice before allocating.",
  FINANCE_SERVICE_UNAVAILABLE: "Finance records are temporarily unavailable. Wait a moment, then select Refresh records to check the latest state before trying again.",
  PEOS_UNAVAILABLE: "School access checks are temporarily unavailable. Wait a moment, then select Refresh records.",
  FINANCE_NOT_ENABLED:
    "School finance is awaiting activation. No records were changed.",
  FINANCE_FORBIDDEN: "Your current school permission could not be confirmed.",
  FINANCE_DUPLICATE_REFERENCE:
    "That reference already exists. Check the existing record before retrying.",
  PAYMENT_NOT_REVIEWABLE:
    "This payment needs a different authorized reviewer and must still be awaiting review.",
  FINANCE_REVIEW_REASON_REQUIRED: "Enter a review reason of up to 500 characters.",
  BUDGET_EXCEEDED: "This expense exceeds the remaining approved budget.",
  FINANCE_RECORD_NOT_REVIEWABLE:
    "This record needs a different authorized reviewer and must still be awaiting review.",
  RECONCILIATION_LEDGER_CHANGED:
    "The period records changed after submission. Reject this version, then ask the preparer to create and submit a new revision.",
  FINANCE_LEARNER_UNAVAILABLE:
    "Check the learner reference. Only a currently enrolled learner in this school can be invoiced.",
  RECONCILIATION_ALREADY_EXISTS:
    "This period already has a draft, submitted or approved reconciliation.",
  RECONCILIATION_NOT_REVIEWABLE:
    "This reconciliation needs a different authorized reviewer and must be submitted first.",
};
function Field({
  label,
  name,
  type = "text",
  required = true,
  defaultValue,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  defaultValue?: string;
}) {
  if(type === "date") return <FinanceDateField label={label} name={name} required={required} defaultValue={defaultValue}/>;
  return (
    <label>
      {label}
      <input
        name={name}
        type={type}
        required={required}
        defaultValue={defaultValue}
        maxLength={type === "text" ? 200 : undefined}
      />
    </label>
  );
}
function FinanceDateField({label,name,required,defaultValue=""}:{label:string;name:string;required:boolean;defaultValue?:string}) {
  const [value,setValue]=useState(defaultValue);
  return <ReportDateInput label={label} name={name} value={value} onChange={setValue} required={required}/>;
}
function money(form: FormData, key = "amount") {
  return randToMinor(String(form.get(key) ?? ""));
}
export default function FinanceClient({
  schools,
  initialSchool,
  enabled,
  directoryTruncated,
  intakeEnabled = false,
  activityRegisterEnabled = false,
  familyFinanceEnabled = false,
  familyActivityPlansEnabled = false,
  participationEnabled = false,
  parentInboxEnabled = false,
  paymentProofsEnabled = false,
}: {
  schools: School[];
  initialSchool: string;
  enabled: boolean;
  directoryTruncated: boolean;
  intakeEnabled?: boolean;
  activityRegisterEnabled?: boolean;
  familyFinanceEnabled?: boolean;
  familyActivityPlansEnabled?: boolean;
  participationEnabled?: boolean;
  parentInboxEnabled?: boolean;
  paymentProofsEnabled?: boolean;
}) {
  const [schoolId, setSchoolId] = useState(initialSchool),
    [storedData, setData] = useState<Workspace | null>(null),
    [error, setError] = useState(""),
    [notice, setNotice] = useState<SubmissionNotice|null>(null),
    [busy, setBusy] = useState(false),
    [refresh, setRefresh] = useState(0),
    [tab, setTab] = useState("home");
  const [activityLinkSeed,setActivityLinkSeed]=useState({id:'',visit:0});
  const [activitySeed,setActivitySeed]=useState<ActivityDetails[]>([]),[activitySeedVisit,setActivitySeedVisit]=useState(0);
  const [noticeJump,setNoticeJump]=useState(0);
  useEffect(()=>{if(!noticeJump||!notice)return;const id=requestAnimationFrame(()=>{const target=(notice.recordId?document.getElementById(`finance-record-${notice.recordId}`):null)??document.getElementById(notice.anchor);target?.scrollIntoView({block:"start",behavior:"auto"});target?.focus({preventScroll:true});setNoticeJump(0);});return()=>cancelAnimationFrame(id);},[noticeJump,notice,tab]);
  const [destination,setDestination]=useState<string|null>(null);
  function openSection(section:string,anchor?:string){setTab(section);if(section==='audit')setAuditRecord('');setDestination(anchor??`finance-panel-${section}`);}
  useEffect(()=>{if(!destination)return;const frame=requestAnimationFrame(()=>{const target=document.getElementById(destination);if(target instanceof HTMLDetailsElement)target.open=true;if(destination==='finance-create-invoice'){const details=target?.querySelector('details');if(details)details.open=true;}target?.scrollIntoView({block:'start',behavior:'auto'});target?.focus({preventScroll:true});setDestination(null);});return()=>cancelAnimationFrame(frame);},[destination,tab]);
  const pending = useRef(false);
  const loadedSchool = useRef(initialSchool);
  const data = loadedSchool.current === schoolId ? storedData : null;
  const [reloading,setReloading] = useState(false);
  const [auditRecord,setAuditRecord] = useState("");
  const [highlightVisit,setHighlightVisit]=useState(0);
  useEffect(()=>{
    if(!notice?.recordId||reloading||busy||!data)return;
    const target=document.getElementById(`finance-record-${notice.recordId}`);
    if(!target)return;
    const frame=requestAnimationFrame(()=>{target.scrollIntoView({block:"center",behavior:"auto"});target.classList.add(s.recordHighlight);});
    const timer=setTimeout(()=>target.classList.remove(s.recordHighlight),4500);
    return()=>{cancelAnimationFrame(frame);clearTimeout(timer);target.classList.remove(s.recordHighlight);};
  },[notice,reloading,busy,data,tab,highlightVisit]);
  const school = schools.find((row) => row.id === schoolId)!,
    can = (action: FinanceAction) => school.actions.includes(action);
  const teamAllowed=can("finance.policy.manage"),financeReady=Boolean(data?.account);
  useEffect(()=>{
    if(!financeReady)return;
    const followTeamLink=()=>{if(parentInboxEnabled&&window.location.hash==='#parent-messages'){setTab('messages');setDestination('finance-panel-messages');}if(teamAllowed&&window.location.hash==='#finance-team'){setTab('team');setDestination('finance-panel-team');}};
    followTeamLink();window.addEventListener('hashchange',followTeamLink);
    return()=>window.removeEventListener('hashchange',followTeamLink);
  },[schoolId,financeReady,teamAllowed,parentInboxEnabled]);
  useEffect(() => {
    if(loadedSchool.current !== schoolId) setData(null);
    setError("");
    setReloading(true);
    if (!enabled) {setReloading(false);return;}
    const controller = new AbortController();
    void fetch(`/api/finance/workspace?schoolId=${schoolId}`, {
      cache: "no-store",
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(45000)]),
    })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok)
          throw Error(
            errorMessages[body.error] ??
              "Finance records could not be loaded. Refresh or check your school access.",
          );
        return workspace.parse(body);
      })
      .then((result) => {
        if (!controller.signal.aborted) {loadedSchool.current=schoolId;setData(result);}
      })
      .catch((reason) => {
        if (!controller.signal.aborted) {setData(null);
          setError(reason instanceof Error ? reason.message : "Finance records could not be loaded.");
        }
      }).finally(()=>{if(!controller.signal.aborted)setReloading(false);});
    return () => controller.abort();
  }, [schoolId, enabled, refresh]);
  async function save(input: Record<string, unknown>) {
    if (pending.current) return false;
    pending.current = true;
    setBusy(true);
    setError("");
    setNotice(null);
    try {
      const response = await fetch("/api/finance/workspace", {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          schoolId,
          accountId: data?.account?.id,
          ...input,
        }),
      });
      const body = await response.json();
      if (!response.ok)
        throw Error(
          errorMessages[body.error] ??
            "The record could not be saved. Check the entries and current access, then try again.",
        );
      setNotice({...submissionNotice(input),recordId:submissionRecordId(input,body)});
      setRefresh((v) => v + 1);
      return true;
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "The record could not be saved.",
      );
      return false;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  async function submit(
    event: FormEvent<HTMLFormElement>,
    build: (form: FormData) => Record<string, unknown>,
  ) {
    event.preventDefault();
    const form = event.currentTarget;
    try {
      if (await save(build(new FormData(form)))) {
        form.reset();

      }
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Check the form entries.",
      );
    }
  }
  function download() {
    if (!data) return;
    const rows = [
      [
        "School fee records — latest 100 invoices",
        "Learner ID",
        "Category",
        "Description",
        "Due date",
        "Invoiced cents",
        "Allocated cents",
        "Outstanding cents",
      ],
      ...(data.invoices ?? []).map((row) => [
        row.invoiceNumber,
        row.learnerId,
        row.category,
        row.description,
        row.dueDate,
        row.amountMinor,
        row.allocatedMinor,
        (BigInt(row.amountMinor) - BigInt(row.allocatedMinor)).toString(),
      ]),
    ];
    const escape = (value: string) =>
      '"' +
      (/^[=+\-@\t\r]/.test(value) ? "'" + value : value).replaceAll('"', '""') +
      '"';
    const url = URL.createObjectURL(
      new Blob([rows.map((row) => row.map(escape).join(",")).join("\r\n")], {
        type: "text/csv;charset=utf-8",
      }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = csvDownloadName({topic:"school-fee-records",school:school.displayName});
    link.click();
    URL.revokeObjectURL(url);
  }
  const formsDisabled = busy || reloading || !data?.account;
  return (
    <main className={s.page}><SchoolWatermark school={schoolId} view="finance"/>
      <header className={s.header}>
        <a href="/dashboard">SpaceCase</a>
        <nav aria-label="Workspace">{can("finance.policy.manage")&&<SchoolNoticeLink schoolId={schoolId}/>}{parentInboxEnabled&&can("finance.transactions.read")&&<InboxBadge schoolId={schoolId}/>}
          {can("finance.policy.manage")&&<a href={`/principal?school=${schoolId}`}><FinanceIcon name="review"/>Principal overview</a>}
          {can("finance.policy.manage")&&<a href={`/admin?school=${schoolId}`}><FinanceIcon name="team"/>School administration</a>}
          <a href="/support"><FinanceIcon name="help"/>Need help?</a>
        </nav>
        <form action="/auth/logout" method="post">
          <button><FinanceIcon name="exit"/>Sign out</button>
        </form>
      </header>
      <div className={s.content}>
        <p className={s.eyebrow}>School operations</p>
        <SchoolLogo school={schoolId} view="finance"/><h1>School finance</h1>
        <p>
          Invoices, receipts, budgets and approvals — one clear place for your school’s finances.
        </p>
        <div className={s.toolbar}>
          {schools.length>1?<label>
            School
            <select
              value={schoolId}
              disabled={busy}
              onChange={(e) => {
                setData(null);
                setError("");
                setNotice(null);
                setTab("home");
                setActivitySeed([]);
                setDestination(null);
                setSchoolId(e.target.value);
              }}
            >
              {schools.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.displayName}
                </option>
              ))}
            </select>
          </label>:schools.length===1?<p>School: <strong>{school.displayName}</strong></p>:null}
          <button
            disabled={busy || reloading || !enabled}
            onClick={() => setRefresh((v) => v + 1)}
          >
            <FinanceIcon name="refresh"/>{reloading?"Refreshing…":"Refresh records"}
          </button>
        </div>
        {directoryTruncated && <p>Showing the first 100 authorized schools.</p>}
        {!enabled ? (
          <section className={s.card}>
            <h2>Finance is being prepared</h2>
            <p>
              Recording and approval are awaiting activation after school
              authority and integration checks.
            </p>
          </section>
        ) : (
          <>
            {error && (
              <p role="alert" className={s.error}>
                {error}
              </p>
            )}
            {notice && <aside className={s.submissionNotice} aria-label="Submission confirmation"><p role="status"><FinanceIcon name="check"/> {notice.message}</p><div className={s.actions}><button type="button" disabled={reloading||!data?.account} onClick={()=>{setTab(notice.tab);setNoticeJump(v=>v+1);setHighlightVisit(v=>v+1);}}>View {notice.location}<FinanceIcon name="next"/></button><button type="button" className={s.secondary} onClick={()=>setNotice(null)}>Dismiss</button></div>{reloading&&<small>Refreshing the latest records…</small>}</aside>}
            {!data && !error && (
              <p role="status">Checking current access and loading records…</p>
            )}
            {data && !data.account && (
              <section className={s.card}>
                <h2>No school finance account yet</h2>
                <p>No totals or transactions have been created.</p>
                {can("finance.policy.manage") ? (
                  <button
                    disabled={busy}
                    onClick={() =>
                      void save({ command: "INITIALIZE", accountId: undefined })
                    }
                  >
                    Set up school finance account
                  </button>
                ) : (
                  <p>The school principal must set up the account first.</p>
                )}
              </section>
            )}
            {data?.account && (
              <>
                <p className={s.note}>
                  Amounts are in rand. Captured receipts need independent verification before allocation.
                  Keep supporting documents in your approved records; document references here do not upload or validate them.
                </p>
                <div className={s.workspaceLayout}>
                <nav id="finance-sections" className={s.tabs} aria-label="Finance sections">{can("finance.policy.manage")&&<SchoolNoticeLink schoolId={schoolId} className={s.noticeNavLink}/>}
                  {financeSections.filter(section=>section.key!=="intake"||intakeEnabled).filter(section=>section.key!=="messages"||parentInboxEnabled).filter(section=>section.key!=="team"||teamAllowed).filter(section=>section.key!=="audit"||Boolean(data.audit)).map(({key,label,hint,icon})=>(
                    <button key={key} aria-pressed={tab===key} aria-controls={tab===key?`finance-panel-${key}`:undefined} onClick={()=>openSection(key)}>
                      <>{key==='messages'?<InboxBadge schoolId={schoolId} iconOnly/>:<FinanceIcon name={icon}/>}</><span>{label}<small>{hint}</small></span>
                    </button>
                  ))}
                </nav>
                <div className={s.workspaceBody}>
                {tab==='home'&&<FinanceOverview actions={school.actions} personId={data.personId} intakeEnabled={intakeEnabled} truncated={data.truncated} invoices={data.invoices} payments={data.payments} audit={data.audit} open={openSection}/>}
                {tab==='home'&&data.totals&&<details className={s.card}><summary>School totals</summary>                {data.totals && (
                  <section className={s.metrics} aria-label="School totals">
                    {Object.entries({
                      Invoiced: data.totals.invoicedMinor,
                      "Verified receipts": data.totals.verifiedMinor,
                      "Awaiting verification": data.totals.reportedMinor,
                      "Allocated to invoices": data.totals.allocatedMinor,
                      "Approved expenses": data.totals.approvedExpensesMinor,
                    }).map(([label, value]) => (
                      <div key={label}>
                        <span>{label}</span>
                        <strong>{formatZar(value)}</strong>
                      </div>
                    ))}
                  </section>
                )}
</details>}
                {data.truncated && (
                  <p className={s.note}>
                    Lists show the latest 100 records per category. School
                    totals cover the full account. Exports contain the displayed
                    invoices only.
                  </p>
                )}
                <div id="finance-panel-intake" tabIndex={-1} hidden={tab !== "intake"}>{intakeEnabled&&<PaymentIntake key={`${schoolId}-${data.account.id}`} schoolId={schoolId} accountId={data.account.id} canRecord={can("finance.transactions.record")} enabled={intakeEnabled} active={tab === "intake"} onReported={()=>setRefresh(v=>v+1)}/>}</div>
                {tab === "activities" && <div id="finance-panel-activities" tabIndex={-1}>{participationEnabled&&can("finance.transactions.record")&&<ActivityOffers inboxEnabled={parentInboxEnabled} key={`${schoolId}-offers-${activityLinkSeed.visit}`} schoolId={schoolId} accountId={data.account.id} initialActivityId={activityLinkSeed.id}/>}{activityRegisterEnabled&&<ActivityRegister key={schoolId} schoolId={schoolId} accountId={data.account.id} personId={data.personId} actions={school.actions} onAddToLearner={familyActivityPlansEnabled&&can("finance.transactions.record")?id=>setActivityLinkSeed(seed=>({id,visit:seed.visit+1})):undefined} onExplore={rows=>{setActivitySeed(rows);setActivitySeedVisit(n=>n+1);}}/>}{familyActivityPlansEnabled&&can("finance.transactions.read")&&<details><summary>More options · connect an existing invoice</summary><ActivityChargeLinks key={`${schoolId}-links-${activityLinkSeed.visit}`} participationEnabled={participationEnabled} initialActivityId={activityLinkSeed.id} schoolId={schoolId} accountId={data.account.id} invoices={data.invoices??[]} canRecord={can("finance.transactions.record")}/></details>}<ActivityPlanning key={`${schoolId}-${activitySeedVisit}`} initialActivities={activitySeed}/></div>}
                {tab === "accounts" && (
                  <div id="finance-panel-accounts" tabIndex={-1}>
                    <section className={s.card}>
                      <h2 id="finance-fee-invoices" tabIndex={-1} className={s.sectionTitle}><FinanceIcon name="receipts"/>Fee invoices</h2>
                      <div className={s.toolbar}>
                        <button onClick={download}>
                          <FinanceIcon name="download"/>Download fee records (CSV)
                        </button>
                        <button onClick={() => window.print()}>
                          <FinanceIcon name="print"/>Print fee records
                        </button>
                      </div>
                      <div className={s.tableWrap}>
                        <table>
                          <caption>Latest fee invoices</caption>
                          <thead>
                            <tr>
                              <th>Invoice / learner</th>
                              <th>Category / description</th>
                              <th>Due</th>
                              <th>Invoiced</th>
                              <th>Allocated</th>
                              <th>Outstanding</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.invoices?.map((row) => (
                              <tr key={row.id} id={`finance-record-${row.id}`} tabIndex={-1}>
                                <td>
                                  {row.invoiceNumber}
                                  <small>{row.learnerId}</small>
                                </td>
                                <td>
                                  {financeWords(row.category)}
                                  <small>{row.description}</small>
                                </td>
                                <td>
                                  {financeDateLabel(row.dueDate)}
                                  <details>
                                    <summary>Instalments</summary>
                                    {row.instalments.map((part) => (
                                      <small key={part.sequence}>
                                        {financeDateLabel(part.dueDate)} ·{" "}
                                        {formatZar(part.amountMinor)}
                                      </small>
                                    ))}
                                  </details>
                                </td>
                                <td>{formatZar(row.amountMinor)}</td>
                                <td>{formatZar(row.allocatedMinor)}</td>
                                <td>
                                  {formatZar(
                                    (
                                      BigInt(row.amountMinor) -
                                      BigInt(row.allocatedMinor)
                                    ).toString(),
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        {!data.invoices?.length && <p>No invoices recorded.</p>}
                      </div>
                    </section>
                    {can("finance.transactions.record") && (
                      <div id="finance-create-invoice" tabIndex={-1}><InvoiceForm
                        key={schoolId}
                        schoolId={schoolId}
                        disabled={Boolean(formsDisabled)}
                        save={save}
                        onError={setError}
                      /></div>
                    )}
                    <section className={s.card}>
                      <h2 id="finance-receipt-register" tabIndex={-1} className={s.sectionTitle}><FinanceIcon name="receipts"/>Receipt register</h2>
                      <p>
                        Receipt references below are internal records. This
                        workspace does not collect money or issue tax invoices.
                      </p>
                      <div className={s.tableWrap}>
                        <table>
                          <caption>Latest captured receipts</caption>
                          <thead>
                            <tr>
                              <th>Reference</th>
                              <th>Method</th>
                              <th>Amount</th>
                              <th>Status</th>
                              <th>Available to allocate</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.payments?.map((row) => (
                              <tr key={row.id} id={`finance-record-${row.id}`} tabIndex={-1}>
                                <td>
                                  {row.reference}
                                  <small>{row.evidenceReference}</small>
                                </td>
                                <td>{row.method === "OTHER" ? "Other / not specified" : row.method}</td>
                                <td>{formatZar(row.amountMinor)}</td>
                                <td><FinanceStatus value={row.verification}/></td>
                                <td>
                                  {row.verification === "VERIFIED"
                                    ? formatZar(
                                        (
                                          BigInt(row.amountMinor) -
                                          BigInt(row.allocatedMinor)
                                        ).toString(),
                                      )
                                    : row.verification === "REJECTED" ? "Cannot allocate — rejected" : "Await independent verification"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        {!data.payments?.length && <p>No receipts captured yet.</p>}
                      </div>
                    </section>
                    {can("finance.transactions.record") && (
                      <div className={s.grid}>
                        <details className={s.card}>
                          <summary><FinanceIcon name="receipts"/> Capture a receipt manually</summary>
                          <form
                            className={s.form}
                            onSubmit={(e) =>
                              void submit(e, (f) => ({
                                command: "PAYMENT",
                                reference: f.get("reference"),
                                amountMinor: money(f),
                                method: f.get("method"),
                              }))
                            }
                          >
                            <fieldset disabled={formsDisabled}>
                              <Field
                                label="Receipt / payment reference"
                                name="reference"
                              />
                              <Field label="Amount (R)" name="amount" />
                              <label>
                                Method
                                <select name="method">
                                  {["EFT", "CASH", "CARD", "OTHER"].map(
                                    (value) => (
                                      <option key={value} value={value}>{value === "OTHER"?"Other / not specified":financeWords(value)}</option>
                                    ),
                                  )}
                                </select>
                              </label>
                              <button>
                                Capture for independent verification
                              </button>
                            </fieldset>
                          </form>
                        </details>
                        <details className={s.card} id="finance-allocate-receipt" tabIndex={-1}>
                          <summary>
                            <FinanceIcon name="check"/> Allocate a verified receipt
                          </summary>
                          <form
                            className={s.form}
                            onSubmit={(e) =>
                              void submit(e, (f) => ({
                                command: "ALLOCATE",
                                paymentId: f.get("paymentId"),
                                invoiceId: f.get("invoiceId"),
                                amountMinor: money(f),
                              }))
                            }
                          >
                            <fieldset disabled={formsDisabled}>
                              <label>
                                Verified receipt
                                <select name="paymentId" required>
                                  <option value="">Choose a verified receipt</option>
                                  {data.payments
                                    ?.filter(
                                      (p) =>
                                        p.verification === "VERIFIED" &&
                                        BigInt(p.amountMinor) >
                                          BigInt(p.allocatedMinor),
                                    )
                                    .map((p) => (
                                      <option key={p.id} value={p.id}>
                                        {p.reference} ·{" "}
                                        {formatZar(
                                          (
                                            BigInt(p.amountMinor) -
                                            BigInt(p.allocatedMinor)
                                          ).toString(),
                                        )}{" "}
                                        available
                                      </option>
                                    ))}
                                </select>
                              </label>
                              <label>
                                Invoice
                                <select name="invoiceId" required>
                                  <option value="">Choose invoice</option>
                                  {data.invoices
                                    ?.filter(
                                      (i) =>
                                        i.status === "ISSUED" &&
                                        BigInt(i.amountMinor) >
                                          BigInt(i.allocatedMinor),
                                    )
                                    .map((i) => (
                                      <option key={i.id} value={i.id}>
                                        {i.invoiceNumber} · {i.description}
                                      </option>
                                    ))}
                                </select>
                              </label>
                              <Field
                                label="Amount to allocate (R)"
                                name="amount"
                              />
                              <p>
                                Check the learner and payment evidence. Each
                                payment/invoice pairing can be allocated once.
                              </p>
                              <button><FinanceIcon name="check"/>Save allocation</button>
                            </fieldset>
                          </form>
                        </details>
                      </div>
                    )}
                  </div>
                )}
                {tab === "budgets" && (
                  <div id="finance-panel-budgets" tabIndex={-1}>
                    <section className={s.card}>
                      <h2 id="finance-budgets" tabIndex={-1} className={s.sectionTitle}><FinanceIcon name="budget"/>Budgets &amp; expenditure</h2>
                      <p>
                        Approved expenditure records are commitments recorded
                        here; approval does not execute a bank payment. Salary
                        expenditure is a category, not a payroll service.
                      </p>
                      {data.budgets?.map((row) => (
                        <article className={s.row} key={row.id} id={`finance-record-${row.id}`} tabIndex={-1}>
                          <strong>
                            {row.year} · {financeWords(row.category)}
                          </strong>
                          <span>
                            {formatZar(row.amountMinor)} budget ·{" "}
                            {formatZar(row.approvedMinor)} approved expenditure
                            · <FinanceStatus value={row.status}/>
                          </span>
                        </article>
                      ))}
                      {!data.budgets?.length && <p>No budgets recorded.</p>}
                      {data.expenses?.map((row) => (
                        <article className={s.row} key={row.id} id={`finance-record-${row.id}`} tabIndex={-1}>
                          <strong>
                            {row.reference} · {row.description}
                          </strong>
                          <span>
                            {formatZar(row.amountMinor)} · <FinanceStatus value={row.status}/> ·
                            Supporting reference: {row.evidenceReference}
                          </span>
                        </article>
                      ))}
                    </section>
                    {can("finance.transactions.record") && (
                      <div className={s.grid}>
                        <details className={s.card}>
                          <summary><FinanceIcon name="budget"/> Prepare a budget</summary>
                          <form
                            className={s.form}
                            onSubmit={(e) =>
                              void submit(e, (f) => ({
                                command: "BUDGET",
                                academicYear: Number(f.get("year")),
                                category: f.get("category"),
                                amountMinor: money(f),
                              }))
                            }
                          >
                            <fieldset disabled={formsDisabled}>
                              <Field
                                label="Academic year"
                                name="year"
                                type="number"
                              />
                              <label>
                                Category
                                <select name="category">
                                  {expenseCategories.map((value) => (
                                    <option key={value} value={value}>{value === "OTHER"?"Other / not specified":financeWords(value)}</option>
                                  ))}
                                </select>
                              </label>
                              <Field label="Budget amount (R)" name="amount" />
                              <button>Submit budget for review</button>
                            </fieldset>
                          </form>
                        </details>
                        <details className={s.card}>
                          <summary><FinanceIcon name="file"/> Submit an expense</summary>
                          <form
                            className={s.form}
                            onSubmit={(e) =>
                              void submit(e, (f) => ({
                                command: "EXPENSE",
                                budgetId: f.get("budgetId"),
                                reference: f.get("reference"),
                                description: f.get("description"),
                                amountMinor: money(f),
                                evidenceReference: f.get("evidence"),
                              }))
                            }
                          >
                            <fieldset disabled={formsDisabled}>
                              <label>
                                Approved budget
                                <select name="budgetId" required>
                                  <option value="">Choose budget</option>
                                  {data.budgets
                                    ?.filter((b) => b.status === "APPROVED")
                                    .map((b) => (
                                      <option key={b.id} value={b.id}>
                                        {b.year} · {financeWords(b.category)}
                                      </option>
                                    ))}
                                </select>
                              </label>
                              <Field
                                label="Unique expense reference"
                                name="reference"
                              />
                              <Field label="Description" name="description" />
                              <Field label="Amount (R)" name="amount" />
                              <Field
                                label="Private supporting-document reference"
                                name="evidence"
                              />
                              <button>Submit expense for review</button>
                            </fieldset>
                          </form>
                        </details>
                      </div>
                    )}
                  </div>
                )}
                {tab === "messages" && parentInboxEnabled && <div id="finance-panel-messages" tabIndex={-1}><ParentConversations key={schoolId} schoolId={schoolId}/></div>}
                {tab === "team" && teamAllowed && <div id="finance-panel-team" tabIndex={-1}><FinanceStaff key={schoolId} schoolId={schoolId} schoolName={school.displayName}/></div>}
                {tab === "review" && (
                  <div id="finance-panel-review" tabIndex={-1}>
                    {paymentProofsEnabled&&can("finance.transactions.read")&&<PaymentProofReview key={`${schoolId}-proofs`} schoolId={schoolId} accountId={data.account.id} payments={data.payments??[]} canRecord={can("finance.transactions.record")} onReceipts={()=>openSection("accounts","finance-receipt-register")}/>}
                    {familyFinanceEnabled&&can("finance.policy.manage")&&<FamilyBillingAccess key={schoolId} schoolId={schoolId} plansEnabled={familyActivityPlansEnabled} participationEnabled={participationEnabled} proofsEnabled={paymentProofsEnabled}/>}
                    <section className={s.card}>
                      <h2 id="finance-independent-review" tabIndex={-1} className={s.sectionTitle}><FinanceIcon name="review"/>Independent checks &amp; approvals</h2>
                      <p>
                        You cannot verify or approve records you prepared.
                        Confirm the independently held evidence before making a
                        decision.
                      </p>
                      {can("finance.payments.verify") &&
                        data.payments
                          ?.filter(
                            (p) =>
                              p.verification === "REPORTED" &&
                              p.preparedBy !== data.personId,
                          )
                          .map((row) => (
                            <form
                              key={row.id}
                              className={s.review}
                              onSubmit={(e) =>
                                void submit(e, (f) => ({
                                  command: "VERIFY_PAYMENT",
                                  paymentId: row.id,
                                  decision: f.get("decision"),
                                  evidenceReference: f.get("evidence"),
                                  reason: f.get("reason"),
                                }))
                              }
                            >
                              <fieldset disabled={busy}>
                                <legend>
                                  Payment {row.reference} ·{" "}
                                  {formatZar(row.amountMinor)}
                                </legend>
                                <Field
                                  label="Supporting document checked"
                                  name="evidence"
                                />
                                <Field label="Reason for decision" name="reason" />
                                <label>
                                  Decision
                                  <select name="decision">
                                    <option value="REJECTED">Reject</option>
                                    <option value="VERIFIED">
                                      Verify against evidence
                                    </option>
                                  </select>
                                </label>
                                <button>Save receipt verification</button>
                              </fieldset>
                            </form>
                          ))}
                      {can("finance.expenditure.approve") &&
                        [
                          ...(data.budgets ?? [])
                            .filter((b) => b.status === "DRAFT")
                            .map((b) => ({
                              ...b,
                              command: "REVIEW_BUDGET",
                              label: `Budget ${b.year} · ${financeWords(b.category)}`,
                            })),
                          ...(data.expenses ?? [])
                            .filter((e) => e.status === "SUBMITTED")
                            .map((e) => ({
                              ...e,
                              command: "REVIEW_EXPENSE",
                              label: `Expense ${e.reference} · ${e.description}`,
                            })),
                        ]
                          .filter((r) => r.preparedBy !== data.personId)
                          .map((row) => (
                            <div className={s.review} key={row.id}>
                              <strong>
                                {row.label} · {formatZar(row.amountMinor)}
                              </strong>
                              {"evidenceReference" in row && (
                                <p>Supporting evidence: {row.evidenceReference}</p>
                              )}
                              <form className={s.form} onSubmit={(e) =>
                                void submit(e, (f) => ({
                                  command: row.command,
                                  resourceId: row.id,
                                  decision: f.get("decision"),
                                  reason: f.get("reason"),
                                }))
                              }>
                                <fieldset disabled={busy}>
                                  <label>
                                    Reason for decision
                                    <input name="reason" required maxLength={500} />
                                  </label>
                                  <label>
                                    Decision
                                    <select name="decision">
                                      <option value="REJECTED">Reject</option>
                                      <option value="APPROVED">Approve</option>
                                    </select>
                                  </label>
                                  <button>Save independent review</button>
                                </fieldset>
                              </form>
                            </div>
                          ))}
                    </section>
                    <section className={s.card}>
                      <h2 id="finance-reconciliation" tabIndex={-1} className={s.sectionTitle}><FinanceIcon name="audit"/>Ledger reconciliation</h2>
                      <p>
                        Check invoices, verified receipts, allocations and approved expenses for a period.
                        A different authorised person reviews each submission. Bank statement reconciliation is separate.
                      </p>
                      <details className={s.details}><summary>What does this reconciliation cover?</summary><p>Periods use UTC record timestamps. Submission saves the period totals and a record fingerprint. Approval requires unchanged records. This checks the SpaceCase ledger; it does not close a bank period or confirm bank settlement.</p></details>
                      {data.reconciliations?.map((row) => (
                        <article className={s.review} key={row.id} id={`finance-record-${row.id}`} tabIndex={-1}>
                          <h3>
                            {financeDateLabel(row.periodStart)} – {financeDateLabel(row.periodEnd)}
                          </h3>
                          <p>
                            <FinanceStatus value={row.status}/> · Revision {row.revision}
                            {row.evidenceReference
                              ? ` · Evidence: ${row.evidenceReference}`
                              : ""}
                          </p>
                          {row.snapshot && (
                            <p>
                              {row.snapshot.recordCount} records · invoiced{" "}
                              {formatZar(row.snapshot.invoicedMinor)} · verified
                              payments {formatZar(row.snapshot.verifiedMinor)} ·
                              allocated {formatZar(row.snapshot.allocatedMinor)}{" "}
                              · approved expenses{" "}
                              {formatZar(row.snapshot.approvedExpensesMinor)}
                            </p>
                          )}
                          {row.reviewReason && <p><strong>Review note:</strong> {row.reviewReason}</p>}
                          {row.revision>1&&data.audit&&<button className={s.secondary} onClick={()=>{setAuditRecord(row.id);setTab("audit");document.getElementById("finance-sections")?.scrollIntoView({block:"start"});}}><FinanceIcon name="audit"/>Earlier revisions &amp; decisions</button>}
                          {row.status === "DRAFT" &&
                            row.preparedBy === data.personId &&
                            can("finance.reconciliation.prepare") && (
                              <form
                                className={s.form}
                                onSubmit={(e) =>
                                  void submit(e, (f) => ({
                                    command: "SUBMIT_RECONCILIATION",
                                    reconciliationId: row.id,
                                    evidenceReference: f.get("evidence"),
                                  }))
                                }
                              >
                                <fieldset disabled={busy}>
                                  <Field
                                    label="Supporting reconciliation reference"
                                    name="evidence"
                                  />
                                  <button>
                                    Submit reconciliation for review
                                  </button>
                                </fieldset>
                              </form>
                            )}
                          {row.status === "SUBMITTED" &&
                            row.preparedBy !== data.personId &&
                            can("finance.reconciliation.approve") && (
                              <form
                                className={s.form}
                                onSubmit={(e) =>
                                  void submit(e, (f) => ({
                                    command: "REVIEW_RECONCILIATION",
                                    reconciliationId: row.id,
                                    decision: f.get("decision"),
                                    reason: f.get("reason"),
                                  }))
                                }
                              >
                                <fieldset disabled={busy}>
                                  <Field label="Reason for decision" name="reason" />
                                  <label>
                                    Decision
                                    <select name="decision">
                                      <option value="REJECTED">Reject</option>
                                      <option value="APPROVED">
                                        Approve checked reconciliation
                                      </option>
                                    </select>
                                  </label>
                                  <button>Save reconciliation review</button>
                                </fieldset>
                              </form>
                            )}
                        </article>
                      ))}
                      {!data.reconciliations?.length && (
                        <p>No reconciliation periods recorded.</p>
                      )}
                    </section>
                    {can("finance.reconciliation.prepare") && (
                      <details className={s.card}>
                        <summary><FinanceIcon name="audit"/> Prepare a reconciliation period</summary>
                        <form
                          className={s.form}
                          onSubmit={(e) =>
                            void submit(e, (f) => ({
                              command: "RECONCILIATION",
                              periodStart: f.get("start"),
                              periodEnd: f.get("end"),
                            }))
                          }
                        >
                          <fieldset disabled={formsDisabled}>
                            <Field
                              label="Period start"
                              name="start"
                              type="date"
                            />
                            <Field label="Period end" name="end" type="date" />
                            <p>
                              For a rejected period, its original preparer can
                              create a new revision using the same dates. Its
                              earlier decisions remain in the audit trail.
                            </p>
                            <button>Create draft</button>
                          </fieldset>
                        </form>
                      </details>
                    )}
                  </div>
                )}
                {tab === "audit" && data.audit && (
                  <div id="finance-panel-audit" tabIndex={-1}><AuditHistory key={`${schoolId}-${data.account.id}-${auditRecord}`} schoolId={schoolId} accountId={data.account.id} schoolName={school.displayName} initialRecordId={auditRecord}/></div>
                )}
                </div></div>
              </>
            )}
          </>
        )}
      </div>
    </main>
  );
}
