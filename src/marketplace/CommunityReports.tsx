import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axiosPublic from "../api/axiosPublic";
import axiosSecure from "../api/axiosSecure";
import useAuth from "../hooks/useAuth";
import { apiMessage } from "./api";
import { buttonClass, inputClass, secondaryClass } from "./styles";

const labels = { lost: "Lost pet", found: "Found pet", rescue: "Rescue request" };
type Kind = keyof typeof labels;
type Entry = {
  _id: string; kind: Kind; title: string; district: string; area: string; description: string; photo: string;
  state?: "pending" | "published" | "rejected" | "closed"; reviewReason?: string;
};
type Tip = { _id: string; contact: string; message: string };
const panel = "space-y-3 rounded-2xl border border-outline bg-white p-4 dark:border-slate-700 dark:bg-slate-900";

function ReportCard({ entry }: { entry: Entry }) {
  return (
    <>
      {entry.photo && <img className="aspect-[16/9] w-full rounded-xl object-cover" src={entry.photo.startsWith("/") ? new URL(entry.photo, axiosPublic.defaults.baseURL).href : entry.photo} alt={entry.title} loading="lazy" referrerPolicy="no-referrer" />}
      <p className="text-sm font-semibold text-primary">{labels[entry.kind]}</p>
      <h2 className="text-xl font-bold">{entry.title}</h2>
      <p>{entry.area}, {entry.district}</p>
      <p className="whitespace-pre-wrap break-words">{entry.description}</p>
    </>
  );
}

function SendTip({ id }: { id: string }) {
  const send = useMutation({
    mutationFn: (message: string) => axiosSecure.post(`/community-reports/${id}/tips`, { message }),
  });
  if (send.isSuccess) return <p role="status">Tip sent to the report owner.</p>;
  return (
    <form className="space-y-2" onSubmit={(event) => {
      event.preventDefault();
      send.mutate(String(new FormData(event.currentTarget).get("message")));
    }}>
      <label className="grid gap-1">Tip for the reporter<textarea className={inputClass} name="message" required maxLength={1000} rows={2} /></label>
      <p className="text-sm">Only the reporter can see your tip and account email.</p>
      {send.error && <p role="alert">{apiMessage(send.error, "Could not send your tip.")}</p>}
      <button className={buttonClass} disabled={send.isPending}>Send private tip</button>
    </form>
  );
}

function ReportTips({ id, uid }: { id: string; uid: string }) {
  const tips = useQuery({
    queryKey: ["community", "tips", uid, id],
    queryFn: async ({ signal }) => (await axiosSecure.get<Tip[]>(`/community-reports/${id}/tips`, { signal })).data,
  });
  return (
    <div className="space-y-2">
      {tips.isPending && <p role="status">Loading tips…</p>}
      {tips.error && <p role="alert">Could not load tips.</p>}
      {tips.data?.length === 0 && <p>No private tips yet.</p>}
      {tips.data?.map((tip) => (
        <div key={tip._id} className="rounded-xl bg-surface p-3 dark:bg-slate-950">
          <p className="whitespace-pre-wrap break-words">{tip.message}</p>
          <a className="break-all text-primary underline" href={`mailto:${tip.contact}`}>{tip.contact}</a>
        </div>
      ))}
    </div>
  );
}

export default function CommunityReports() {
  const { user, loading } = useAuth();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const kind = params.get("kind") || "";
  const area = params.get("area") || "";
  const report = params.get("report") || "";
  const [pages, setPages] = useState<string[]>([]);
  const [tipOpen, setTipOpen] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [showMine, setShowMine] = useState(false);
  const [tipsId, setTipsId] = useState("");
  const uid = user?.uid ?? "";
  const before = pages.at(-1);
  const publicReports = useQuery({
    queryKey: ["community", "public", kind, area, before, report],
    queryFn: async ({ signal }) => (await axiosPublic.get<{ reports: Entry[]; next: string | null; responder: string | null }>("/community-reports", {
      params: { kind: report ? undefined : kind || undefined, area: report ? undefined : area || undefined, before: report ? undefined : before, report: report || undefined }, signal,
    })).data,
  });
  const account = useQuery({
    queryKey: ["community", "mine", uid],
    queryFn: async ({ signal }) => (await axiosSecure.get<{ mine: Entry[]; queue: Entry[] }>("/community-reports/mine", { signal })).data,
    enabled: Boolean(user?.emailVerified && showMine),
  });
  const update = useMutation({
    mutationFn: async ({ id, state, reason }: { id: string; state: "closed" | "published" | "rejected"; reason?: string }) =>
      axiosSecure.patch(`/community-reports/${id}/${state === "closed" ? "close" : "review"}`, { state, reason }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["community"] }),
  });
  const submit = useMutation({
    mutationFn: async (form: FormData) => {
      const file = form.get("file");
      if (file instanceof File && file.size > 0) {
        if (file.size > 2097152) throw new Error("Choose an image under 2 MB.");
        const { data } = await axiosSecure.post<{ path: string }>("/pet-photos", file, { headers: { "Content-Type": file.type } });
        form.set("photo", data.path);
      }
      form.delete("file");
      return axiosSecure.post("/community-reports", Object.fromEntries(form.entries()));
    },
    onSuccess: async () => {
      setFormOpen(false);
      setShowMine(true);
      await queryClient.invalidateQueries({ queryKey: ["community", "mine", uid] });
    },
  });

  return (
    <section className="container-width space-y-6 py-12">
      <header className="space-y-3">
        <h1 className="font-heading text-4xl font-extrabold">Lost, found & rescue reports</h1>
        <p>Post a report for review or send a private tip to someone looking for help. Reports are reviewed before publication and do not dispatch emergency help.</p>
        {publicReports.data?.responder && <a className="inline-flex min-h-11 items-center font-semibold text-primary underline" href={publicReports.data.responder}>Contact local rescue support</a>}
        {user?.emailVerified ? (
          <div className="flex flex-wrap gap-3">
            <button className={buttonClass} onClick={() => { setFormOpen(!formOpen); submit.reset(); }}>{formOpen ? "Close form" : "Post a report"}</button>
            <button className={secondaryClass} onClick={() => setShowMine(!showMine)}>{showMine ? "Hide my reports" : "My reports"}</button>
          </div>
        ) : user
          ? <Link className={secondaryClass} to="/dashboard/marketplace">Verify email to post or send tips</Link>
          : !loading && <Link className={buttonClass} to="/login" state={{ from: { pathname: "/community" } }}>Sign in to post or send tips</Link>}
      </header>

      {submit.isSuccess && user && <p role="status">Your report was submitted for review.</p>}
      {formOpen && user?.emailVerified && (
        <form className={panel} onSubmit={(event) => { event.preventDefault(); submit.mutate(new FormData(event.currentTarget)); }}>
          <label className="grid gap-1">Report type<select className={inputClass} name="kind" defaultValue="lost">
            {Object.entries(labels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select></label>
          <label className="grid gap-1">Title<input className={inputClass} name="title" required minLength={2} maxLength={120} /></label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1">District<input className={inputClass} name="district" required minLength={2} maxLength={60} /></label>
            <label className="grid gap-1">Area or landmark<input className={inputClass} name="area" required minLength={2} maxLength={100} /></label>
          </div>
          <label className="grid gap-1">What happened?<textarea className={inputClass} name="description" required minLength={2} maxLength={1200} /></label>
          <label className="grid gap-1">Public HTTPS photo link<input className={inputClass} name="photo" type="url" maxLength={2048} /></label>
          <label className="grid gap-1">Or upload a photo (up to 2 MB)<input className="min-w-0 w-full" name="file" type="file" accept="image/jpeg,image/png,image/webp" /></label>
          <p className="text-sm">Keep home addresses, phone numbers and other private details out of the public report.</p>
          {submit.error && <p role="alert">{apiMessage(submit.error, submit.error.message || "Could not submit your report.")}</p>}
          <button className={buttonClass} disabled={submit.isPending}>Submit for review</button>
        </form>
      )}

      {showMine && user?.emailVerified && <section className="space-y-3">
        <h2 className="text-xl font-bold">My reports</h2>
        {account.isPending && <p role="status">Loading your reports…</p>}
        {account.error && <p role="alert">Could not load your reports.</p>}
        {update.error && <p role="alert">{apiMessage(update.error, "Could not update the report.")}</p>}
        {account.data?.mine.length === 0 && <p>You have no reports yet.</p>}
        {account.data?.mine.map((entry) => <article className={panel} key={entry._id}>
          <h3 className="font-bold">{entry.title}</h3>
          <p className="capitalize">{entry.state}</p>
          {entry.reviewReason && <p>Review note: {entry.reviewReason}</p>}
          <div className="flex flex-wrap gap-2">
            <button className={secondaryClass} onClick={() => setTipsId(tipsId === entry._id ? "" : entry._id)}>{tipsId === entry._id ? "Hide tips" : "View private tips"}</button>
            {["published", "pending"].includes(entry.state ?? "") && <button className={secondaryClass} disabled={update.isPending} onClick={() => update.mutate({ id: entry._id, state: "closed" })}>Close report</button>}
          </div>
          {tipsId === entry._id && <ReportTips id={entry._id} uid={uid} />}
        </article>)}
        {!!account.data?.queue.length && <h2 className="text-xl font-bold">Reports awaiting review</h2>}
        {account.data?.queue.map((entry) => <article className={panel} key={entry._id}>
          <ReportCard entry={entry} />
          <div className="flex gap-2">
            <button className={buttonClass} disabled={update.isPending} onClick={() => update.mutate({ id: entry._id, state: "published" })}>Publish report</button>
          </div>
          <form className="space-y-2" onSubmit={(event) => { event.preventDefault();
            update.mutate({ id: entry._id, state: "rejected", reason: String(new FormData(event.currentTarget).get("reason")) });
          }}>
            <label className="grid gap-1">Reason for rejection<textarea className={inputClass} name="reason" required minLength={2} maxLength={500} /></label>
            <button className={secondaryClass} disabled={update.isPending}>Reject report</button>
          </form>
        </article>)}
      </section>}

      {report ? <button className={secondaryClass} onClick={() => setParams({})}>Back to all reports</button> :
      <form key={kind + "|" + area} className="grid max-w-2xl items-end gap-3 sm:grid-cols-[1fr_1fr_auto]" onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setPages([]); setTipOpen("");
        setParams(new URLSearchParams([...data.entries()].flatMap(([key, value]) => String(value).trim() ? [[key, String(value).trim()]] : [])));
      }}>
      <label className="grid gap-1">Report type
        <select className={inputClass} name="kind" defaultValue={kind}>
          <option value="">All reports</option>
          {Object.entries(labels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <label className="grid gap-1">District or area<input className={inputClass} name="area" defaultValue={area} maxLength={80} /></label>
      <button className={buttonClass}>Find reports</button>
      </form>}
      {publicReports.isPending && <p role="status">Loading community reports…</p>}
      {publicReports.error && <p role="alert">Could not load public reports.</p>}
      {publicReports.data?.reports.length === 0 && <p>No public reports in this category.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {publicReports.data?.reports.map((entry) => <article className={panel} key={entry._id}>
          <ReportCard entry={entry} />
          {!report && <Link className="inline-flex min-h-11 items-center font-semibold text-primary underline" to={"/community?report=" + entry._id}>Open shareable report</Link>}
          {user?.emailVerified && <>
            <button className={secondaryClass} onClick={() => setTipOpen(tipOpen === entry._id ? "" : entry._id)}>{tipOpen === entry._id ? "Close tip form" : "I have a tip"}</button>
            {tipOpen === entry._id && <SendTip key={uid} id={entry._id} />}
          </>}
        </article>)}
      </div>
      {(pages.length > 0 || publicReports.data?.next) && <nav className="flex gap-3" aria-label="Community report pages">
        <button className={secondaryClass} disabled={!pages.length} onClick={() => { setTipOpen(""); setPages(pages.slice(0, -1)); }}>Previous</button>
        <button className={secondaryClass} disabled={!publicReports.data?.next} onClick={() => {
          const next = publicReports.data?.next;
          if (next) { setTipOpen(""); setPages([...pages, next]); }
        }}>Next</button>
      </nav>}
    </section>
  );
}
