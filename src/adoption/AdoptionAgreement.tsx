import { useMutation } from "@tanstack/react-query";
import axiosSecure from "../api/axiosSecure";
import { apiMessage } from "../marketplace/api";
import { buttonClass, secondaryClass } from "../marketplace/styles";

export type Agreement = { text: string; version: string; shelter: string; petName: string; issuedAt: string; acceptedAt?: string; acceptedBy?: string };
const date = (value: string) => new Date(value).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "long", timeStyle: "short" }) + " Dhaka time";

export default function AdoptionAgreement({ agreement, id, canAccept = false, refresh }: {
  agreement: Agreement; id: string; canAccept?: boolean; refresh: () => Promise<unknown>;
}) {
  const accept = useMutation({
    mutationFn: () => axiosSecure.post("/adoption-requests/" + id + "/accept-agreement", { version: agreement.version, accept: true }),
    onSuccess: refresh,
  });
  const byline = agreement.acceptedAt ? "Accepted by " + agreement.acceptedBy + " on " + date(agreement.acceptedAt) : "Awaiting adopter acceptance";
  const download = () => {
    const content = ["Adoption agreement", agreement.shelter, "Pet: " + agreement.petName, "Application: " + id,
      "Version: " + agreement.version, "Issued " + date(agreement.issuedAt), "", agreement.text, "", byline].join("\n");
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "pawadopt-agreement-" + id + ".txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <section className="space-y-2 rounded-xl border border-outline p-4">
    <h3 className="font-semibold">Adoption agreement</h3>
    <p>{agreement.shelter} · Issued {date(agreement.issuedAt)}</p>
    <div className="whitespace-pre-wrap break-words">{agreement.text}</div>
    <p className="break-words">{byline}</p>
    {agreement.acceptedAt && <button className={secondaryClass} type="button" onClick={download}>Download dated agreement</button>}
    {canAccept && !agreement.acceptedAt && <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); accept.mutate(); }}>
      <label className="block"><input type="checkbox" required /> I have read and accept this agreement.</label>
      <button className={buttonClass} disabled={accept.isPending}>Confirm acceptance</button>
      {accept.error && <p role="alert">{apiMessage(accept.error, "Could not record your acceptance.")}</p>}
    </form>}
  </section>;
}
