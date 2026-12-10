import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axiosSecure from "../api/axiosSecure";
import useAuth from "../hooks/useAuth";
import LoadingSpinner from "../components/LoadingSpinner";
import DeleteConfirmModal from "../components/DeleteConfirmModal";
import { ApplicationStatusBadge } from "../components/Badge";
import { primaryCardAction, secondaryCardAction } from "../components/cardActions";
import { applicationLabels } from "../utils/statusLabels";
import AdoptionCheckIns from "../adoption/AdoptionCheckIns";
import AdoptionAgreement from "../adoption/AdoptionAgreement";

const stages = {
  pending: "The shelter will review your application.",
  screening: "The shelter is reviewing your answers.",
  interview: "Check the meeting time and location below. Request a new time if needed.",
  approved: "The pet is reserved for you. Contact the shelter to confirm handover.",
  adopted: "Handover is complete.",
  rejected: "This application is closed. You can keep browsing pets.",
  cancelled: "You withdrew this application.",
};
const dhakaDate = (value) => new Date(value).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", year: "numeric" });
const dhakaTime = (value) => new Date(value).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" }) + " Dhaka time";

function Application({ item, active, open, onCancel, refresh }) {
  const [formOpen, setFormOpen] = useState(false);
  const booking = useMutation({
    mutationFn: (at) => axiosSecure.post("/adoption-requests/" + item._id + "/book-meeting", { version: item.meetingOffer.version, at }),
    onSuccess: refresh,
    onError: refresh,
  });
  const schedule = useMutation({
    mutationFn: (note) => axiosSecure.post("/adoption-requests/" + item._id + "/reschedule", { note }),
    onSuccess: async () => { setFormOpen(false); await refresh(); },
  });
  const next = Object.hasOwn(stages, item.status) ? stages[item.status] : "";
  const latest = item.timeline?.at(-1)?.at || item.decidedAt || item.requestDate;
  const ongoing = ["pending", "screening", "interview"].includes(item.status);
  return <article className="min-w-0 space-y-4 rounded-2xl border border-outline p-4 dark:border-slate-700 sm:p-5">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <img src={item.petImage || "/images/pet-placeholder.webp"} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
        <div className="min-w-0"><h2 className="break-words font-heading text-xl font-extrabold">{item.petName}</h2>
          <p className="text-sm text-muted">Submitted {dhakaDate(item.requestDate)}</p></div>
      </div>
      <ApplicationStatusBadge status={item.status} />
    </header>
    <div className="space-y-2 rounded-xl bg-surface-low p-3 dark:bg-slate-950">
      <p className="font-semibold">Next step</p>
      <p>{next}</p>
      <p className="text-sm text-muted">Last updated {dhakaDate(latest)}</p>
      {item.status === "interview" && item.interview && <p>{dhakaTime(item.interview.at)} · <span className="break-words">{item.interview.location}</span></p>}
      {item.decisionReason && <p className="break-words">Shelter’s note: {item.decisionReason}</p>}
      {item.rescheduleRequest && item.status === "interview" && <p role="status">Reschedule request sent. The current appointment stays in place until the shelter updates it.</p>}
    </div>
    <div className="flex flex-wrap gap-2">
      <button className={secondaryCardAction} aria-expanded={active} onClick={open}>{active ? "Hide timeline" : "View timeline"}</button>
      <Link className={secondaryCardAction} to={"/pets/" + item.petId}>View pet</Link>
      {item.carePack && <Link className={secondaryCardAction} to={"/dashboard/care-pack/" + item._id}>Open adoption care pack</Link>}
      {item.status === "interview" && !item.rescheduleRequest && <button className={secondaryCardAction} onClick={() => setFormOpen(!formOpen)}>Request a new time</button>}
      {item.ownerEmail && ["interview", "approved"].includes(item.status) && <a className={secondaryCardAction} href={"mailto:" + encodeURIComponent(item.ownerEmail)}>Contact shelter</a>}
      {ongoing && <button className={secondaryCardAction} onClick={() => onCancel(item)}>Withdraw application</button>}
    </div>
    {item.meetingOffer && <form key={item.meetingOffer.version} className="space-y-2" onSubmit={(event) => {
      event.preventDefault();
      booking.mutate(new FormData(event.currentTarget).get("at"));
    }}>
      <fieldset className="space-y-2"><legend className="font-semibold">Choose a meet &amp; greet time</legend>
        <p>{item.meetingOffer.location}</p>
        {item.meetingOffer.times.map((at) => <label key={at} className="block"><input name="at" type="radio" value={at}
          disabled={Date.parse(at) <= Date.now()} required /> {dhakaTime(at)}</label>)}
      </fieldset>
      {item.meetingOffer.times.some((at) => Date.parse(at) > Date.now())
        ? <button className={primaryCardAction} disabled={booking.isPending}>Confirm meeting time</button>
        : <p>These times have passed. Contact the shelter for a new invitation.</p>}
      {booking.error && <p role="alert">{booking.error.response?.data?.message || "Could not confirm this time."}</p>}
    </form>}
    {item.agreement && <AdoptionAgreement agreement={item.agreement} id={item._id} canAccept={item.status === "approved"} refresh={refresh} />}
    {item.status === "adopted" && <AdoptionCheckIns item={item} refresh={refresh} />}
    {formOpen && <form className="space-y-2" onSubmit={(event) => {
      event.preventDefault();
      schedule.mutate(String(new FormData(event.currentTarget).get("note")));
    }}>
      <label className="grid gap-1">Which times work for you?<textarea name="note" maxLength={500} required className="w-full rounded-xl border border-outline bg-transparent p-3" /></label>
      {schedule.error && <p role="alert">{schedule.error.response?.data?.message || "Could not request a new time."}</p>}
      <button className={primaryCardAction} disabled={schedule.isPending}>Send to shelter</button>
    </form>}
    {active && <section className="space-y-2 border-t border-outline pt-3">
      <h3 className="font-semibold">Application timeline</h3>
      <ol className="space-y-2 border-l border-outline pl-4">
        {(item.timeline?.length ? item.timeline : [{ status: "pending", at: item.requestDate }]).map((entry, index) =>
          <li key={index}><strong>{Object.hasOwn(applicationLabels, entry.status) ? applicationLabels[entry.status] : entry.status}</strong> · {dhakaDate(entry.at)}
            {entry.interview && <p className="break-words text-sm text-muted">{dhakaTime(entry.interview.at)} · {entry.interview.location}</p>}</li>)}
      </ol>
    </section>}
  </article>;
}

export default function MyRequests() {
  const { user } = useAuth();
  const client = useQueryClient();
  const [search, setSearch] = useSearchParams();
  const selectedId = search.get("application");
  const [cancel, setCancel] = useState(null);
  const queryKey = ["my-adoption-requests", user?.uid];
  const query = useQuery({ queryKey, queryFn: async ({ signal }) => (await axiosSecure.get("/my-requests", { signal })).data });
  const refresh = () => client.invalidateQueries({ queryKey });
  const withdraw = useMutation({
    mutationFn: (id) => axiosSecure.delete("/adoption-requests/" + id),
    onSuccess: async () => { setCancel(null); await refresh(); },
  });
  const requests = query.data || [];
  const ordered = selectedId ? [...requests].sort((a, b) => Number(b._id === selectedId) - Number(a._id === selectedId)) : requests;
  return <section className="space-y-5">
    <header><h1 className="font-heading text-3xl font-extrabold">Your adoption requests</h1><p className="mt-2 text-muted">See the latest updates and what to do next.</p></header>
    {!user?.emailVerified && <Link className={secondaryCardAction} to="/dashboard/workspace?verify=1" state={{ from: { pathname: "/dashboard/my-requests" } }}>Verify your email to apply</Link>}
    {query.isPending && <LoadingSpinner />}
    {query.error && <div className="space-y-2"><p role="alert">Could not load your applications.</p><button className={secondaryCardAction} onClick={() => query.refetch()}>Try again</button></div>}
    {query.isSuccess && !requests.length && <div className="space-y-3 rounded-xl border border-outline p-5"><h2 className="font-bold">No applications yet</h2>
      <Link className={primaryCardAction} to="/pets">Browse pets</Link></div>}
    {selectedId && query.isSuccess && !requests.some(({ _id }) => _id === selectedId) && <p role="status">This application could not be found.</p>}
    {ordered.map((item) => <Application key={item._id} item={item} active={item._id === selectedId} open={() => {
      const next = new URLSearchParams(search);
      if (item._id === selectedId) next.delete("application"); else next.set("application", item._id);
      setSearch(next);
    }} onCancel={(request) => { withdraw.reset(); setCancel(request); }} refresh={refresh} />)}
    {cancel && <DeleteConfirmModal petName={cancel.petName} deleting={withdraw.isPending} title="Withdraw application?"
      message="Withdraw your adoption application for" confirmLabel="Withdraw" onConfirm={() => withdraw.mutate(cancel._id)}
      error={withdraw.error ? "Could not withdraw this application. It may have changed stage." : ""}
      onCancel={() => setCancel(null)} />}
  </section>;
}
