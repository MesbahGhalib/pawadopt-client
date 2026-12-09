import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import axiosSecure from "../api/axiosSecure";
import { buttonClass, inputClass, secondaryClass } from "../marketplace/styles";

function CheckInForm({ checkIn, requestId, refresh, bangla }) {
  const [concern, setConcern] = useState(false);
  const response = useMutation({
    mutationFn: (note) => axiosSecure.post(`/adoption-requests/${requestId}/check-in/${checkIn.day}`, { concern, note }),
    onSuccess: refresh,
  });
  if (checkIn.submittedAt || response.isSuccess) return <p role="status">
    {bangla ? `${checkIn.day} দিনের উত্তর পাঠানো হয়েছে।` : `Day ${checkIn.day} check-in sent.`}
  </p>;
  return <form className="space-y-2 border-t border-outline pt-3" onSubmit={(event) => {
    event.preventDefault();
    response.mutate(String(new FormData(event.currentTarget).get("note")));
  }}>
    <h4 className="font-semibold">{bangla ? `${checkIn.day} দিনের খোঁজখবর` : `Day ${checkIn.day} check-in`}</h4>
    <label className="grid gap-1">{bangla ? "আপনার পোষ্য কেমন আছে?" : "How is your pet doing?"}
      <select className={inputClass} value={concern ? "help" : "well"} onChange={(event) => setConcern(event.target.value === "help")}>
        <option value="well">{bangla ? "ভালো আছে" : "Doing well"}</option>
        <option value="help">{bangla ? "সাহায্য চাই" : "I'd like help"}</option>
      </select>
    </label>
    <label className="grid gap-1">{bangla ? "আপডেট লিখুন" : "Share an update"}
      <textarea name="note" className={inputClass} maxLength={1000} required={concern} />
    </label>
    {response.error && <p role="alert">{bangla ? "উত্তর পাঠানো যায়নি। আবার চেষ্টা করুন।" :
      response.error.response?.data?.message || "Could not send your check-in. Try again."}</p>}
    <button className={buttonClass} disabled={response.isPending}>{bangla ? "উত্তর পাঠান" : "Send check-in"}</button>
  </form>;
}

export default function AdoptionCheckIns({ item, refresh }) {
  const [bangla, setBangla] = useState(false);
  const available = item.checkIns?.filter(({ dueAt, submittedAt }) => submittedAt || new Date(dueAt) <= new Date()) ?? [];
  if (!available.length) return null;
  return <section className="space-y-2" lang={bangla ? "bn" : "en"}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-semibold">{bangla ? "দত্তক নেওয়ার পর খোঁজখবর" : "Post-adoption check-ins"}</h3>
      <button className={secondaryClass} type="button" onClick={() => setBangla(!bangla)} lang={bangla ? "en" : "bn"}>{bangla ? "English" : "বাংলা"}</button>
    </div>
    {available.map((checkIn) => <CheckInForm key={checkIn.day} checkIn={checkIn} requestId={item._id} refresh={refresh} bangla={bangla} />)}
  </section>;
}
