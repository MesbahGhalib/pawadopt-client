import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import axiosSecure from "../api/axiosSecure";
import useAuth from "../hooks/useAuth";
import { buttonClass, secondaryClass } from "../marketplace/styles";
import "./adoptionCarePack.css";

export default function AdoptionCarePack() {
  const { id } = useParams();
  const { user } = useAuth();
  const client = useQueryClient();
  const [bangla, setBangla] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  const path = "/adoption-requests/" + encodeURIComponent(id) + "/care-pack";
  const queryKey = ["adoption-care-pack", user?.uid, id];
  const query = useQuery({ queryKey, queryFn: async ({ signal }) => (await axiosSecure.get(path, { signal })).data, retry: false });
  const acknowledge = useMutation({
    mutationFn: (version) => axiosSecure.post(path + "/acknowledge", { version }),
    onSuccess: () => client.invalidateQueries({ queryKey }),
  });
  if (query.isPending) return <p role="status">Loading your care pack…</p>;
  if (query.error) return <div className="space-y-2">
    <p role="alert">This care pack is unavailable. Sign in with the email used for the adoption.</p>
    <Link className={secondaryClass} to="/dashboard/my-requests">Your adoption requests</Link>
  </div>;
  const { petName, pack, adopter } = query.data;
  const date = new Intl.DateTimeFormat(bangla ? "bn-BD" : "en-BD", { dateStyle: "long", timeZone: "Asia/Dhaka" });
  const label = (english, bengali) => bangla ? bengali : english;
  const brand = label(pack.brand, pack.brandBn || pack.brand);
  const instructions = label(pack.instructions, pack.instructionsBn || pack.instructions);
  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopyStatus("Private care pack link copied.");
    } catch {
      setCopyStatus("Copy the private link from your address bar.");
    }
  };
  return <article className="care-pack-print space-y-4 rounded-xl border border-outline p-5" lang={bangla ? "bn" : "en"}>
    <header>
      {brand && <p className="font-semibold">{brand}</p>}
      <h1 className="text-3xl font-bold">{label("Adoption care pack", "দত্তকের পর যত্নের নির্দেশিকা")} · {petName}</h1>
      <p>{label("Handover date", "হস্তান্তরের তারিখ")} · {date.format(new Date(pack.handedOverAt))}</p>
    </header>
    <section className="space-y-3">
      <h2 className="font-semibold">{label("Feeding and care", "খাবার ও যত্ন")}</h2>
      <p className="whitespace-pre-wrap break-words" lang={bangla && pack.instructionsBn ? "bn" : "en"}>{instructions}</p>
      {pack.vaccinationStatus && <p>{label("Vaccination status", "টিকার অবস্থা")} · {pack.vaccinationStatus}</p>}
      {pack.healthNotes && <><h2 className="font-semibold">{label("Vaccine and deworming history", "টিকা ও কৃমিনাশকের তথ্য")}</h2>
        <p className="whitespace-pre-wrap break-words">{pack.healthNotes}</p></>}
      {pack.contact && <p className="break-words">{label("Shelter contact", "শেল্টারের যোগাযোগ")} · {pack.contact}</p>}
    </section>
    <div className="care-pack-controls flex flex-wrap gap-2">
      <button className={secondaryClass} onClick={() => setBangla(!bangla)} lang={bangla ? "en" : "bn"}>{label("বাংলা", "English")}</button>
      <button className={secondaryClass} onClick={() => window.print()}>{label("Print / save as PDF", "প্রিন্ট / PDF সংরক্ষণ")}</button>
      <button className={secondaryClass} onClick={share}>{label("Copy private link", "ব্যক্তিগত লিংক কপি")}</button>
      {adopter && !pack.receivedAt && <button className={buttonClass} disabled={acknowledge.isPending}
        onClick={() => acknowledge.mutate(pack.version)}>{label("Confirm receipt", "নির্দেশিকা পাওয়া নিশ্চিত করুন")}</button>}
    </div>
    {copyStatus && <p className="care-pack-controls" role="status">{copyStatus}</p>}
    {pack.receivedAt && <p>{label("Adopter confirmed receipt", "দত্তকগ্রহীতা পাওয়া নিশ্চিত করেছেন")} · {date.format(new Date(pack.receivedAt))}</p>}
    {acknowledge.error && <p className="care-pack-controls" role="alert">{label("Could not confirm receipt. Reload and try again.", "নিশ্চিত করা যায়নি। আবার চেষ্টা করুন।")}</p>}
  </article>;
}
