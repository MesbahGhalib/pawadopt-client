import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axiosSecure from "../api/axiosSecure";
import useAuth from "../hooks/useAuth";
import { apiMessage } from "../marketplace/api";
import { buttonClass, inputClass, secondaryClass } from "../marketplace/styles";

type Claim = { _id: string; pet: string; shelter: string; caregiver: string; amountMinor: number; status: string;
  createdAt: string; approvedAt?: string; approvedBy?: string; reimbursedAt?: string; reimbursedBy?: string };
type Placement = { _id: string; pet: string; shelter: string };
const amount = new Intl.NumberFormat("en-BD", { style: "currency", currency: "BDT" });
const date = (value: string) => new Date(value).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium" });

function Receipt({ id }: { id: string }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const file = useQuery({ queryKey: ["foster-receipt", user?.uid, id], enabled: open, gcTime: 0, retry: false,
    queryFn: async ({ signal }) => (await axiosSecure.get<Blob>("/foster-expenses/" + id + "/receipt", { signal, responseType: "blob" })).data });
  useEffect(() => {
    if (!open || !file.data) return;
    const objectUrl = URL.createObjectURL(file.data);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file.data, open]);
  return <div className="space-y-2">
    <button type="button" className={secondaryClass} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Hide receipt" : "View receipt"}</button>
    {open && file.isPending && <p role="status">Loading receipt…</p>}
    {open && file.error && <p role="alert">Could not open this receipt.</p>}
    {open && file.data && url && <img className="max-h-96 max-w-full object-contain" alt="Submitted expense receipt" src={url} />}
  </div>;
}

function ClaimRow({ claim, update, busy }: { claim: Claim; update?: (status: string) => void; busy?: boolean }) {
  return <article className="space-y-2 rounded-xl border border-outline p-3">
    <h3 className="font-semibold">{claim.pet} · {amount.format(claim.amountMinor / 100)}</h3>
    <p className="break-words">{claim.shelter} · {claim.caregiver} · Submitted {date(claim.createdAt)}</p>
    <p className="capitalize">{claim.status}</p>
    {claim.approvedAt && <p>Approved {date(claim.approvedAt)} by {claim.approvedBy}</p>}
    {claim.reimbursedAt && <p>Reimbursed {date(claim.reimbursedAt)} by {claim.reimbursedBy}</p>}
    <Receipt id={claim._id} />
    {update && claim.status === "submitted" && <button className={buttonClass} disabled={busy} onClick={() => update("approved")}>Approve expense</button>}
    {update && claim.status === "approved" && <button className={buttonClass} disabled={busy} onClick={() => update("reimbursed")}>Mark reimbursed</button>}
  </article>;
}

export function TeamExpenses({ workspaceId, pro }: { workspaceId: string; pro: boolean }) {
  const { user } = useAuth();
  const client = useQueryClient();
  const queryKey = ["team-expenses", user?.uid, workspaceId];
  const path = "/shelter-tools/" + workspaceId + "/expenses";
  const claims = useQuery({ queryKey, queryFn: async ({ signal }) => (await axiosSecure.get<Claim[]>(path, { signal })).data });
  const review = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => axiosSecure.patch(path + "/" + id, { status }),
    onSuccess: () => client.invalidateQueries({ queryKey }),
  });
  if (!pro && !claims.data?.length) return null;
  return <section className="space-y-2">
    <h3 className="font-bold">Foster expense claims</h3>
    {claims.isPending && <p role="status">Loading claims…</p>}
    {claims.error && <p role="alert">Could not load expense claims.</p>}
    {review.error && <p role="alert">{apiMessage(review.error, "Could not update this claim.")}</p>}
    {claims.data?.length === 0 && <p>No receipts have been submitted.</p>}
    {claims.data?.map((claim) => <ClaimRow key={claim._id} claim={claim} busy={review.isPending}
      update={pro ? (status) => review.mutate({ id: claim._id, status }) : undefined} />)}
  </section>;
}

export default function FosterExpenses() {
  const { user } = useAuth();
  const client = useQueryClient();
  const queryKey = ["my-foster-expenses", user?.uid];
  const portal = useQuery({ queryKey, enabled: Boolean(user?.emailVerified),
    queryFn: async ({ signal }) => (await axiosSecure.get<{ placements: Placement[]; claims: Claim[] }>("/foster-expenses", { signal })).data });
  const submissionId = useRef("");
  const submit = useMutation({
    mutationFn: async (form: HTMLFormElement) => {
      const data = new FormData(form);
      const receipt = data.get("receipt");
      if (!(receipt instanceof File) || receipt.size > 2 * 1024 * 1024 || !["image/png", "image/jpeg", "image/webp"].includes(receipt.type)) {
        throw new Error("Choose a JPEG, PNG or WebP receipt up to 2 MB.");
      }
      submissionId.current ||= crypto.randomUUID();
      await axiosSecure.post("/foster-expenses/" + data.get("placement"), receipt, {
        params: { amountMinor: Math.round(Number(data.get("amount")) * 100) },
        headers: { "Content-Type": receipt.type, "Idempotency-Key": submissionId.current },
      });
      form.reset();
      submissionId.current = "";
    },
    onSuccess: () => client.invalidateQueries({ queryKey }),
  });
  return <section className="space-y-4">
    <h1 className="font-heading text-3xl font-extrabold">My foster expenses</h1>
    {!user?.emailVerified && <Link to="/dashboard/workspace?verify=1" state={{ from: { pathname: "/dashboard/foster-expenses" } }} className={secondaryClass}>Verify email to access placements</Link>}
    {portal.isLoading && <p role="status">Loading placements and claims…</p>}
    {portal.error && <p role="alert">Could not load foster expenses.</p>}
    {portal.data?.placements.length === 0 && <p>Ask your shelter to add your verified email to an active Pro foster placement to submit receipts.</p>}
    {!!portal.data?.placements.length && <form className="space-y-3" onChange={() => { submissionId.current = ""; submit.reset(); }}
      onSubmit={(event) => { event.preventDefault(); submit.mutate(event.currentTarget); }}>
      <fieldset disabled={submit.isPending} className="grid gap-3">
        <label className="grid gap-1">Foster placement<select name="placement" className={inputClass} required>
          {portal.data.placements.map((item) => <option key={item._id} value={item._id}>{item.pet} · {item.shelter}</option>)}
        </select></label>
        <label className="grid gap-1">Amount (BDT)<input name="amount" className={inputClass} type="number" inputMode="decimal" min="0.01" max="1000000" step="0.01" required /></label>
        <label className="grid gap-1">Private receipt photo (up to 2 MB)<input name="receipt" type="file" accept="image/jpeg,image/png,image/webp" required /></label>
        <button className={buttonClass}>Submit expense</button>
      </fieldset>
      {submit.error && <p role="alert">{apiMessage(submit.error, submit.error.message || "Could not submit your expense.")}</p>}
      {submit.isSuccess && <p role="status">Expense submitted for review.</p>}
    </form>}
    {portal.data && <h2 className="text-lg font-bold">Claim history</h2>}
    {portal.data?.claims.length === 0 && <p>No claims yet.</p>}
    {portal.data?.claims.map((claim) => <ClaimRow key={claim._id} claim={claim} />)}
  </section>;
}
