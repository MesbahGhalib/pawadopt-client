import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { sendEmailVerification } from "firebase/auth";
import useAuth from "../hooks/useAuth";
import { auth } from "../firebase/firebase.config";
import ModalFrame from "../components/ModalFrame";
import { buttonClass, inputClass, secondaryClass } from "./styles";
import { apiMessage, catalog, decideRequest, formatBdt, marketplaceAccount, pauseOffer, pendingReviews, reviewOffer, saveOffer,
  type OwnedOffer, type ServiceRequest } from "./api";

type Refresh = () => Promise<unknown>;
const panel = "space-y-3 rounded-2xl border border-outline p-4 dark:border-slate-700";

function OfferForm({ categories, offer, refresh, close }: {
  categories: Record<string, string>; offer?: OwnedOffer; refresh: Refresh; close: () => void;
}) {
  const mutation = useMutation({
    mutationFn: (data: FormData) => saveOffer({
      title: String(data.get("title")), business: String(data.get("business")), category: String(data.get("category")),
      district: String(data.get("district")), area: String(data.get("area")), description: String(data.get("description")),
      priceBdt: Number(data.get("priceBdt")),
      stock: String(data.get("stock") || "").trim() ? Number(data.get("stock")) : undefined,
      availableDates: String(data.get("availableDates") || "").split(/[\s,]+/).filter(Boolean),
    }, offer?._id),
    onSuccess: async () => { await refresh(); close(); },
  });
  return (
    <form className={panel} onSubmit={(event) => {
      event.preventDefault();
      mutation.mutate(new FormData(event.currentTarget));
    }}>
      <h2 className="text-xl font-bold">{offer ? "Edit listing" : "List a service or product"}</h2>
      <p>Use a business email you can share with customers. Edits go back into the review queue.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1">Listing title<input className={inputClass} name="title" minLength={2} maxLength={100} defaultValue={offer?.title} required /></label>
        <label className="grid gap-1">Business name<input className={inputClass} name="business" minLength={2} maxLength={100} defaultValue={offer?.business} required /></label>
        <label className="grid gap-1">Category
          <select className={inputClass} name="category" defaultValue={offer?.category ?? ""} required>
            <option value="" disabled>Choose a category</option>
            {Object.entries(categories).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <label className="grid gap-1">Listed price in BDT (0 for quote)<input className={inputClass} name="priceBdt" type="number" min="0" max="1000000" defaultValue={offer?.priceBdt ?? 0} required /></label>
        <label className="grid gap-1">District<input className={inputClass} name="district" minLength={2} maxLength={60} defaultValue={offer?.district} required /></label>
        <label className="grid gap-1">Area<input className={inputClass} name="area" minLength={2} maxLength={100} defaultValue={offer?.area} required /></label>
        <label className="grid gap-1">Units available for product orders (optional)<input className={inputClass} name="stock" type="number" min={0} max={1000000} defaultValue={offer?.stock} /></label>
        <label className="grid gap-1">Bookable start dates (optional, YYYY-MM-DD)<input className={inputClass} name="availableDates" defaultValue={offer?.availableDates?.join(", ")} placeholder="Separate dates with commas" /></label>
      </div>
      <label className="grid gap-1">Description<textarea className={inputClass} name="description" minLength={2} maxLength={1000} defaultValue={offer?.description} required /></label>
      {mutation.error && <p role="alert">{apiMessage(mutation.error, "Could not save the listing.")}</p>}
      <div className="flex flex-wrap gap-2">
        <button className={buttonClass} disabled={mutation.isPending}>Submit for review</button>
        <button className={secondaryClass} type="button" onClick={close}>Close</button>
      </div>
    </form>
  );
}

function Requests({ items, incoming, refresh }: { items: ServiceRequest[]; incoming?: boolean; refresh: Refresh }) {
  const [selected, setSelected] = useState<{ item: ServiceRequest; action: string; label: string } | null>(null);
  const change = useMutation({
    mutationFn: ({ id, action, data }: { id: string; action: string; data?: object }) => decideRequest(id, action, data),
    onSuccess: async () => { setSelected(null); await refresh(); },
  });
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold">{incoming ? "Incoming requests" : "My requests"}</h2>
      {!items.length && <p>{incoming ? "New customer requests will appear here." : "You have no service or product requests yet."}</p>}
      {change.error && <p role="alert">{apiMessage(change.error, "Could not update the request.")}</p>}
      {items.map((item) => {
        const email = incoming ? item.customerEmail : item.providerEmail;
        const actions = incoming
          ? item.status === "requested" ? [["confirm", "Confirm"], ["decline", "Decline"]]
            : item.status === "confirmed" ? [["complete", "Mark complete"], ["cancel-confirmed", "Cancel booking"],
              ...(item.proposedDay ? [["confirm", "Confirm new date"]] : [])] : []
          : item.status === "requested" ? [["cancel", "Cancel request"]] : item.status === "confirmed" ?
            [["withdraw-confirmed", "Cancel booking"], ...(item.day && !item.proposedDay ? [["reschedule", "Request new date"]] : [])] : [];
        return (
          <article className={panel} key={item._id}>
            <div className="flex flex-wrap justify-between gap-2">
              <h3 className="font-bold">{item.offerTitle} · {item.business}</h3>
              <span className="capitalize">{item.status}</span>
            </div>
            <p>{item.quantity ? `Quantity ${item.quantity}` : [item.day, item.endDay].filter(Boolean).join(" – ")}</p>
            {item.priceBdt > 0 && <p>Listed price {formatBdt(item.priceBdt)}{item.quantity ? " per unit" : ""}</p>}
            {item.note && <p className="whitespace-pre-wrap break-words">{item.note}</p>}
            {item.confirmation && <div className="space-y-1 rounded-xl bg-surface p-3 dark:bg-slate-950">
              <p className="font-semibold">Provider’s confirmed quote: {formatBdt(item.confirmation.quoteBdt)}</p>
              {item.confirmation.time && <p>{item.confirmation.day} at {item.confirmation.time} Dhaka time</p>}
              <p>Next step: {item.confirmation.nextStep}</p>
            </div>}
            {item.proposedDay && item.status === "confirmed" && <p>New date requested: {item.proposedDay}. The existing booking stays in place until the provider confirms.</p>}
            {item.fulfilmentReference && <p>Pickup, handover or delivery reference: {item.fulfilmentReference}</p>}
            {email && <a className="break-all font-semibold text-primary underline" href={`mailto:${email}`}>{email}</a>}
            <div className="flex flex-wrap gap-2">{actions.map(([key, label]) => (
              <button className={secondaryClass} key={key} disabled={change.isPending} onClick={() => {
                change.reset(); setSelected({ item, action: key, label });
              }}>{label}</button>
            ))}</div>
          </article>
        );
      })}
      {selected && <ModalFrame label={selected.label} busy={change.isPending} onClose={() => setSelected(null)}>
        <form className="space-y-4 p-5" onSubmit={(event) => {
          event.preventDefault();
          const values = new FormData(event.currentTarget);
          const data = selected.action === "confirm" ? { quoteBdt: Number(values.get("quote")), time: values.get("time") || undefined, nextStep: values.get("nextStep") }
            : selected.action === "reschedule" ? { day: values.get("day") }
              : selected.action === "complete" ? { reference: values.get("reference") } : undefined;
          change.mutate({ id: selected.item._id, action: selected.action, data });
        }}>
          <h3 className="text-xl font-bold">{selected.label}</h3>
          <p>{selected.item.offerTitle}</p>
          {selected.action === "confirm" && <>
            <label className="grid gap-1">Final total (BDT)<input name="quote" type="number" className={inputClass} min={0} max={20000000} step={1} required /></label>
            {selected.item.day && <label className="grid gap-1">Time on {selected.item.proposedDay || selected.item.day} (Dhaka)<input type="time" name="time" className={inputClass} required /></label>}
            <label className="grid gap-1">Next step for the customer<textarea name="nextStep" maxLength={300} minLength={2} className={inputClass} required placeholder="Where to arrive, how to collect, or how to pay" /></label>
          </>}
          {selected.action === "reschedule" && <label className="grid gap-1">Preferred new date<input type="date" name="day" className={inputClass} required /></label>}
          {selected.action === "complete" && <label className="grid gap-1">Collection or delivery reference (optional)<input name="reference" maxLength={150} className={inputClass} /></label>}
          {change.error && <p role="alert">{apiMessage(change.error, "Could not update the request.")}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={secondaryClass} disabled={change.isPending} onClick={() => setSelected(null)}>Go back</button>
            <button className={buttonClass} disabled={change.isPending}>Save</button>
          </div>
        </form>
      </ModalFrame>}
    </section>
  );
}

function Reviews({ uid, refresh }: { uid: string; refresh: Refresh }) {
  const reviews = useQuery({ queryKey: ["marketplace", "reviews", uid], queryFn: ({ signal }) => pendingReviews(signal) });
  const mutation = useMutation({
    mutationFn: ({ id, revision, decision, note }: { id: string; revision: number; decision: "publish" | "reject"; note: string }) =>
      reviewOffer(id, revision, decision, note),
    onSuccess: refresh,
    onError: () => reviews.refetch(),
  });
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold">Listing review queue</h2>
      <p>Verify the provider, business contact and service claims before publishing.</p>
      {reviews.isPending && <p role="status">Loading reviews…</p>}
      {reviews.error && <p role="alert">{apiMessage(reviews.error, "Could not load the review queue.")}</p>}
      {reviews.data?.length === 0 && <p>No listings awaiting review.</p>}
      {mutation.error && <p role="alert">{apiMessage(mutation.error, "Could not review this listing.")}</p>}
      {reviews.data?.map((offer) => (
        <form className={panel} key={offer._id} onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const decision = data.get("decision");
          if (decision === "publish" || decision === "reject") mutation.mutate({
            id: offer._id, revision: offer.revision, decision, note: String(data.get("note")),
          });
        }}>
          <h3 className="font-bold">{offer.business} · {offer.title}</h3>
          <p>{offer.category} · {offer.area}, {offer.district} · {formatBdt(offer.priceBdt)}</p>
          <p className="whitespace-pre-wrap break-words">{offer.description}</p>
          <p className="break-all">{offer.providerEmail}</p>
          <label className="grid gap-1">Decision<select className={inputClass} name="decision" defaultValue="" required>
            <option value="" disabled>Select action</option><option value="publish">Publish</option><option value="reject">Reject</option>
          </select></label>
          <label className="grid gap-1">Note to provider<input name="note" maxLength={500} className={inputClass} /></label>
          <button className={buttonClass} disabled={mutation.isPending}>Save review</button>
        </form>
      ))}
    </section>
  );
}

export default function MarketplaceDashboard() {
  const { user } = useAuth();
  const uid: string = user?.uid ?? "";
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<OwnedOffer | "new" | null>(null);
  const [params, setParams] = useSearchParams();
  const view = params.get("tab") || "sent";
  const setView = (tab: string) => setParams({ tab });
  const account = useQuery({
    queryKey: ["marketplace", "account", uid], queryFn: ({ signal }) => marketplaceAccount(signal), enabled: Boolean(uid), retry: false,
  });
  const { data: lookup } = useQuery({
    queryKey: ["marketplace", "categories"], queryFn: ({ signal }) => catalog({ category: "", district: "", page: 1 }, signal),
    staleTime: 60000, enabled: Boolean(editing),
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["marketplace"] });
  const pause = useMutation({ mutationFn: pauseOffer, onSuccess: refresh });
  const emailVerification = useMutation({
    mutationFn: async (action: "send" | "check") => {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error("No account");
      if (action === "send") await sendEmailVerification(currentUser);
      else {
        await currentUser.reload();
        await currentUser.getIdToken(true);
      }
      return action;
    },
    onSuccess: (action) => action === "check" ? account.refetch().then(() => undefined) : undefined,
  });

  return (
    <div className="space-y-5">
      <h1 className="font-heading text-3xl font-extrabold">Pet services dashboard</h1>
      <Link to="/services" className="font-bold text-primary underline">Browse pet services</Link>
      {account.isPending && <p role="status">Loading your dashboard…</p>}
      {account.error && (
        <div className="space-y-3">
          <p role="alert">{apiMessage(account.error, "Could not load your marketplace dashboard.")}</p>
          {!user?.emailVerified && <button className={secondaryClass} disabled={emailVerification.isPending} onClick={() => emailVerification.mutate("send")}>Send verification email</button>}
          <button className={secondaryClass} disabled={emailVerification.isPending} onClick={() => emailVerification.mutate("check")}>Refresh account</button>
          {emailVerification.data === "send" && <p role="status">Check your inbox, then refresh your account.</p>}
          {emailVerification.error && <p role="alert">Could not verify your account. Try again shortly.</p>}
        </div>
      )}
      {account.data && (
        <>
          <nav aria-label="Marketplace dashboard sections" className="flex flex-wrap gap-2">
            <button aria-pressed={view === "sent"} className={view === "sent" ? buttonClass : secondaryClass} onClick={() => setView("sent")}>My requests</button>
            <button aria-pressed={view === "provider"} className={view === "provider" ? buttonClass : secondaryClass} onClick={() => setView("provider")}>Provider tools</button>
            {account.data.canReview && <button aria-pressed={view === "review"} className={view === "review" ? buttonClass : secondaryClass} onClick={() => setView("review")}>Review listings</button>}
          </nav>
          {view === "sent" && <Requests items={account.data.sent} refresh={refresh} />}
          {view === "provider" && (
            <>
              <section className="space-y-3">
                <div className="flex flex-wrap justify-between gap-2">
                  <h2 className="text-xl font-bold">My listings</h2>
                  <button className={buttonClass} onClick={() => setEditing("new")}>List a service</button>
                </div>
                {editing && lookup && <OfferForm key={editing === "new" ? "new" : editing._id} categories={lookup.categories}
                  offer={editing === "new" ? undefined : editing} refresh={refresh} close={() => setEditing(null)} />}
                {editing && !lookup && <p role="status">Loading service categories…</p>}
                {!account.data.ownOffers.length && <p>You have no marketplace listings yet.</p>}
                {pause.error && <p role="alert">{apiMessage(pause.error, "Could not pause the listing.")}</p>}
                {account.data.ownOffers.map((offer) => (
                  <article className={panel} key={offer._id}>
                    <h3 className="font-bold">{offer.title}</h3>
                    <p className="capitalize">{offer.state === "pending" ? "Awaiting review" : offer.state}</p>
                    {offer.stock != null && <p>{offer.stock} units available</p>}
                    {offer.reviewNote && <p>{offer.reviewNote}</p>}
                    <div className="flex gap-2">
                      <button className={secondaryClass} onClick={() => setEditing(offer)}>Edit or resubmit</button>
                      {["pending", "published"].includes(offer.state) && <button className={secondaryClass} disabled={pause.isPending} onClick={() => pause.mutate(offer._id)}>Pause</button>}
                    </div>
                  </article>
                ))}
              </section>
              <Requests items={account.data.incoming} incoming refresh={refresh} />
            </>
          )}
          {view === "review" && account.data.canReview && <Reviews uid={uid} refresh={refresh} />}
        </>
      )}
    </div>
  );
}
