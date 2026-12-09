import { applicationLabels, petLabels, petStatus } from "../utils/statusLabels";

const tones = {
  neutral: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
  species: "bg-[#075c51] text-white dark:bg-teal-300 dark:text-teal-950",
  success: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  waiting: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  closed: "bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200",
};
const petTones = { available: "success", reserved: "waiting", adopted: "neutral", unavailable: "closed" };
const applicationTones = {
  pending: "waiting", screening: "waiting", interview: "waiting", approved: "success",
  adopted: "success", rejected: "closed", cancelled: "neutral",
};

export function Badge({ tone = "neutral", children }) {
  return <span className={`inline-flex min-h-6 max-w-full items-center rounded-full px-2.5 py-1 text-xs font-semibold leading-4 ${tones[tone] || tones.neutral}`}>
    <span className="min-w-0 break-words">{children}</span>
  </span>;
}

export function PetStatusBadge({ status, extended = false }) {
  const state = petStatus(status);
  return <Badge tone={petTones[state]}>{state === "reserved" && extended ? "Reserved · Handover pending" : petLabels[state]}</Badge>;
}

export function ApplicationStatusBadge({ status }) {
  const label = Object.hasOwn(applicationLabels, status) ? applicationLabels[status] : status;
  return <Badge tone={Object.hasOwn(applicationTones, status) ? applicationTones[status] : "neutral"}>{label}</Badge>;
}
