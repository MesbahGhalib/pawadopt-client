import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axiosSecure from "../api/axiosSecure";
import useAuth from "../hooks/useAuth";
import ModalFrame from "../components/ModalFrame";
import { applicationLabels } from "../utils/statusLabels";
import { apiMessage } from "../marketplace/api";
import { buttonClass, inputClass, secondaryClass } from "../marketplace/styles";
import CarePackFields, { carePackInput, type CarePack, type CareTemplate } from "./CarePackFields";
import AdoptionAgreement, { type Agreement } from "./AdoptionAgreement";

const labels: Record<string, string> = applicationLabels;
type Member = { uid: string; email: string };
type Application = {
  _id: string; petId: string; petName: string; requesterName: string; requesterEmail: string;
  status: string; pickupDate: string; requestDate: string; message: string;
  answers?: { label: string; answer: string }[];
  assignee?: Member | null;
  privateNotes?: { text: string; author: string; at: string }[];
  interview?: { at: string; location: string };
  agreement?: Agreement;
  meetingOffer?: { times: string[]; location: string };
  followUpAt?: string;
  rescheduleRequest?: { note: string };
  decisionReason?: string;
  carePack?: CarePack;
  checkIns?: { day: number; concern?: boolean; note?: string; submittedAt?: string; handledAt?: string }[];
};
const readable = (value: string) => new Date(value).toLocaleString("en-BD", { timeZone: "Asia/Dhaka" }) + " Dhaka time";

function ApplicationCard({ item, members, refresh, template, canSaveTemplate }: {
  item: Application; members: Member[]; refresh: () => Promise<unknown>; template?: CareTemplate; canSaveTemplate: boolean;
}) {
  const [decision, setDecision] = useState("");
  const action = useMutation({
    mutationFn: ({ type, data }: { type: string; data?: object }) => axiosSecure.patch("/adoption-requests/" + item._id + "/" + type, data ?? {}),
    onSuccess: refresh,
  });
  const isReviewing = ["pending", "screening", "interview"].includes(item.status);
  const button = (type: string, label: string) => <button className={secondaryClass} disabled={action.isPending}
    onClick={() => ["approve", "reject"].includes(type) ? setDecision(type) : action.mutate({ type })}>{label}</button>;
  const utcTime = (value: FormDataEntryValue | null) => new Date(String(value) + ":00+06:00").toISOString();
  return (
    <article className="space-y-3 rounded-xl bg-surface p-4 dark:bg-slate-950">
      <div className="flex flex-wrap justify-between gap-2">
        <Link className="font-bold underline" to={"/pets/" + item.petId}>{item.petName}</Link>
        <span>{labels[item.status] || item.status}</span>
      </div>
      <p className="break-words">{item.requesterName || "Applicant"} · {item.requesterEmail}</p>
      <p>Submitted {readable(item.requestDate)} · Requested pickup {item.pickupDate}</p>
      {item.message && <p className="whitespace-pre-wrap break-words">{item.message}</p>}
      {!!item.answers?.length && <dl className="space-y-2">{item.answers.map(({ label, answer }, index) =>
        <div key={index}><dt className="font-semibold">{label}</dt><dd className="break-words">{answer || "No answer"}</dd></div>)}</dl>}
      {item.interview && <p>Meet &amp; greet {readable(item.interview.at)} · {item.interview.location}</p>}
      {item.meetingOffer && <p>Awaiting a choice for {item.meetingOffer.location} · {item.meetingOffer.times.map(readable).join(" / ")}</p>}
      {item.agreement && <AdoptionAgreement agreement={item.agreement} id={item._id} refresh={refresh} />}
      {item.rescheduleRequest && <p role="status">Reschedule requested: {item.rescheduleRequest.note}</p>}
      {item.decisionReason && <p>Decision shared with adopter: {item.decisionReason}</p>}
      {item.followUpAt && <p>Follow-up scheduled for {readable(item.followUpAt)}</p>}
      {action.error && <p role="alert">{apiMessage(action.error, "Could not update the application.")}</p>}
      <div className="flex flex-wrap gap-2">
        {item.status === "pending" && button("screen", "Start screening")}
        {isReviewing && button("approve", "Approve & reserve")}
        {isReviewing && button("reject", "Reject")}
        {item.status === "approved" && button("reject", "Release reservation")}
      </div>
      <details>
        <summary className="cursor-pointer font-semibold">Assignment & private notes</summary>
        <label className="my-2 grid gap-1">Assigned staff
          <select className={inputClass} value={item.assignee?.uid ?? ""} disabled={action.isPending}
            onChange={(event) => action.mutate({ type: "assign", data: { uid: event.target.value || null } })}>
            <option value="">Unassigned</option>
            {item.assignee && !members.some((member) => member.uid === item.assignee?.uid) && <option value={item.assignee.uid}>Former member · {item.assignee.email}</option>}
            {members.map(({ uid, email }) => <option key={uid} value={uid}>{email}</option>)}
          </select>
        </label>
        <ul className="space-y-2">{item.privateNotes?.map((note, index) => <li className="break-words" key={index}><strong>{note.author}</strong> · {note.text}</li>)}</ul>
        <form className="mt-2 space-y-2" onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          action.mutate({ type: "note", data: { note: new FormData(form).get("note") } }, { onSuccess: () => form.reset() });
        }}>
          <label className="grid gap-1">Private staff note<textarea name="note" required maxLength={1500} className={inputClass} /></label>
          <button className={secondaryClass} disabled={action.isPending}>Save note</button>
        </form>
      </details>
      {isReviewing && <details>
        <summary className="cursor-pointer font-semibold">Schedule a meet &amp; greet</summary>
        <form className="my-3 space-y-2" onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const data = new FormData(form);
          action.mutate({ type: "offer-meeting", data: { times: data.getAll("slot").map(utcTime), location: data.get("location") } },
            { onSuccess: () => form.reset() });
        }}>
          <p>Offer three times and let the adopter book one.</p>
          {[1, 2, 3].map((n) => <label className="grid gap-1" key={n}>Option {n} (Bangladesh time)
            <input className={inputClass} type="datetime-local" name="slot" required /></label>)}
          <label className="grid gap-1">Meeting location or link<input className={inputClass} name="location" maxLength={250} required /></label>
          <button className={buttonClass} disabled={action.isPending}>{item.meetingOffer ? "Replace invitation" : "Invite adopter to book"}</button>
        </form>
        <form className="my-2 space-y-2" onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          action.mutate({ type: "interview", data: { at: utcTime(data.get("at")), location: data.get("location") } });
        }}>
          <label className="grid gap-1">Date and time in Bangladesh<input className={inputClass} name="at" type="datetime-local" required /></label>
          <label className="grid gap-1">Location or meeting link<input className={inputClass} name="location" required maxLength={250} /></label>
          <button className={secondaryClass} disabled={action.isPending}>Schedule interview</button>
        </form>
      </details>}
      {item.status === "approved" && <form className="space-y-2 rounded-xl border border-outline p-3" onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const carePack = carePackInput(data);
        action.mutate({ type: "handover", data: {
          handoffConfirmed: true, careInstructionsShared: true,
          ...(Object.values(carePack).some(Boolean) || data.has("saveTemplate")
            ? { carePack, saveTemplate: data.has("saveTemplate") } : {}),
        } });
      }}>
        <p className="font-semibold">Handover checklist</p>
        <label className="block"><input type="checkbox" required /> Pet handed over to adopter</label>
        <label className="block"><input type="checkbox" required /> Care instructions shared or included below</label>
        <details>
          <summary className="cursor-pointer">Include a digital care pack</summary>
          <CarePackFields template={template} canSaveTemplate={canSaveTemplate} />
        </details>
        {item.agreement && !item.agreement.acceptedAt && <p>The adopter needs to accept the agreement before handover.</p>}
        <button className={buttonClass} disabled={action.isPending || Boolean(item.agreement && !item.agreement.acceptedAt)}>Complete adoption</button>
      </form>}
      {item.status === "adopted" && <section className="space-y-2">
        {item.carePack && <>
          <Link className={secondaryClass} to={"/dashboard/care-pack/" + item._id}>Open private care pack</Link>
          <p>{item.carePack.receivedAt ? "Adopter confirmed receipt " + readable(item.carePack.receivedAt)
            : "Shared " + readable(item.carePack.sentAt) + " · Awaiting confirmation"}</p>
        </>}
        <details>
          <summary className="cursor-pointer">{item.carePack ? "Update and resend care pack" : "Send a care pack"}</summary>
          <form className="mt-2 space-y-2" onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            action.mutate({ type: "care-pack", data: { carePack: carePackInput(data), saveTemplate: data.has("saveTemplate") } });
          }}>
            <CarePackFields key={item.carePack?.sentAt} pack={item.carePack} template={template} canSaveTemplate={canSaveTemplate} required />
            <button className={secondaryClass} disabled={action.isPending}>Share with adopter</button>
          </form>
        </details>
        {item.checkIns?.filter(({ submittedAt }) => submittedAt).map((checkIn) => <div key={checkIn.day} className="rounded-xl border border-outline p-3">
          <p className="font-semibold">Day {checkIn.day} check-in · {checkIn.concern ? "Help requested" : "Doing well"}</p>
          {checkIn.note && <p className="whitespace-pre-wrap break-words">{checkIn.note}</p>}
          {checkIn.concern && (checkIn.handledAt ? <p>Resolved {readable(checkIn.handledAt)}</p>
            : <button className={secondaryClass} disabled={action.isPending}
              onClick={() => action.mutate({ type: "check-in-done", data: { day: checkIn.day } })}>Resolve check-in task</button>)}
        </div>)}
      </section>}
      {item.status === "adopted" && <form className="space-y-2" onSubmit={(event) => {
        event.preventDefault();
        action.mutate({ type: "follow-up", data: { at: utcTime(new FormData(event.currentTarget).get("at")) } });
      }}>
        <label className="grid gap-1">Post-adoption follow-up (Bangladesh time)<input className={inputClass} name="at" type="datetime-local" required /></label>
        <button className={secondaryClass} disabled={action.isPending}>Save follow-up</button>
        {item.followUpAt && <button type="button" className={secondaryClass} disabled={action.isPending}
          onClick={() => action.mutate({ type: "follow-up-done" })}>Mark follow-up complete</button>}
      </form>}
      {decision && <ModalFrame label={decision === "approve" ? "Approve and reserve" : "Confirm rejection"} onClose={() => setDecision("")} busy={action.isPending}>
        <form className="space-y-4 p-6" onSubmit={(event) => {
          event.preventDefault();
          const reason = new FormData(event.currentTarget).get("reason");
          action.mutate({ type: decision, data: { reason } }, { onSuccess: () => setDecision("") });
        }}>
          <h3 className="text-xl font-bold">{decision === "approve" ? "Reserve this pet for the adopter?" : item.status === "approved" ? "Release this reservation?" : "Reject this application?"}</h3>
          {decision === "approve" ? <p>The pet will stay reserved until handover is completed or you release the reservation.</p> :
            <label className="grid gap-1">Reason to share with the adopter<textarea className={inputClass} name="reason" required maxLength={500} /></label>}
          {action.error && <p role="alert">{apiMessage(action.error, "Could not update the application.")}</p>}
          <div className="flex flex-wrap gap-2"><button type="button" className={secondaryClass} onClick={() => setDecision("")} disabled={action.isPending}>Go back</button>
            <button className={buttonClass} disabled={action.isPending}>Confirm</button></div>
        </form>
      </ModalFrame>}
    </article>
  );
}

export default function AdoptionInbox({ team }: { team: { id: string } }) {
  const client = useQueryClient();
  const { user } = useAuth();
  const [status, setStatus] = useState("active");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useSearchParams();
  const application = search.get("application");
  const [filters, setFilters] = useState({ q: "", assigned: "", due: search.get("due") || "" });
  const open = (id: string | null) => {
    const next = new URLSearchParams(search);
    if (id) next.set("application", id); else next.delete("application");
    setSearch(next);
  };
  const queryKey = ["adoption-inbox", user?.uid, team.id, status, page, application, filters];
  const inbox = useQuery({
    queryKey,
    queryFn: async ({ signal }) => (await axiosSecure.get<{ requests: Application[]; hasMore: boolean; members: Member[]; pro: boolean; handoverTemplate?: CareTemplate }>(
      "/shelters/teams/" + team.id + "/inbox", { signal, params: { status, page, application, ...filters } },
    )).data,
  });
  const refresh = () => client.invalidateQueries({ queryKey: ["adoption-inbox", user?.uid, team.id] });
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold">Adoption inbox</h2>
      {application && <button className={secondaryClass} onClick={() => open(null)}>Back to applications</button>}
      {!application && <form className="grid min-w-0 gap-3 sm:grid-cols-2" onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setFilters({ q: String(data.get("q") || "").trim(), assigned: String(data.get("assigned") || ""), due: String(data.get("due") || "") });
        setPage(1);
      }}>
      <label className="grid min-w-0 gap-1">Search by pet or applicant<input className={inputClass} name="q" maxLength={100} /></label>
      <label className="grid min-w-0 gap-1">Stage<select className={inputClass} value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
        <option value="active">Active applications</option>
        {Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        <option value="all">All applications</option>
      </select></label>
      <label className="grid min-w-0 gap-1">Assigned staff<select className={inputClass} name="assigned"><option value="">Anyone</option><option value="unassigned">Unassigned</option>
        {inbox.data?.members.map(({ uid, email }) => <option key={uid} value={uid}>{email}</option>)}</select></label>
      <label className="grid min-w-0 gap-1">Follow-up<select className={inputClass} name="due" defaultValue={filters.due}>
        <option value="">All applications</option><option value="today">Due today</option><option value="overdue">Overdue</option>
        <option value="unanswered">Unanswered for 48 hours</option><option value="check-in">Check-ins needing help</option>
      </select></label>
      <button className={secondaryClass}>Apply inbox filters</button>
      </form>}
      {inbox.isPending && <p role="status">Loading applications…</p>}
      {inbox.error && <p role="alert">{apiMessage(inbox.error, "Could not load applications.")}</p>}
      {inbox.data?.requests.length === 0 && <p>No applications on this page.</p>}
      {inbox.data?.requests.map((item) => application ? <ApplicationCard key={item._id} item={item} members={inbox.data.members}
        refresh={refresh} template={inbox.data.handoverTemplate}
        canSaveTemplate={inbox.data.pro && inbox.data.members[0]?.uid === user?.uid} /> :
        <article key={item._id} className="min-w-0 rounded-xl border border-outline p-4 dark:border-slate-700">
          <div className="flex flex-wrap justify-between gap-2"><h3 className="font-bold">{item.petName}</h3><span>{labels[item.status] || item.status}</span></div>
          <p className="mt-1 break-words">{item.requesterName || item.requesterEmail}</p>
          <p className="mt-1 text-sm text-muted">{item.assignee?.email || "Unassigned"} · {readable(item.requestDate)}</p>
          <button className={secondaryClass + " mt-3"} onClick={() => open(item._id)}>Open application for {item.petName}</button>
        </article>)}
      {!application && (page > 1 || inbox.data?.hasMore) && <div className="flex gap-2">
        <button className={secondaryClass} disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
        <button className={secondaryClass} disabled={!inbox.data?.hasMore} onClick={() => setPage(page + 1)}>Next</button>
      </div>}
    </section>
  );
}
