import { ArrowRight, Check, House, Layers3 } from "lucide-react";
import { Link } from "react-router-dom";
import { cardAction, secondaryCardAction } from "../components/cardActions";

const plans = [
  {
    name: "Starter", priceBdt: "৳0", priceUsd: "$0 USD", action: "Create a workspace", icon: House,
    description: "Get your team set up and start accepting adoption applications.",
    features: ["Shelter workspace", "Pet listings with bilingual WhatsApp sharing and similar-pet alerts", "Adoption request management and meet & greet booking", "Adoption agreements, digital care packs and post-adoption check-ins"],
  },
  {
    name: "Pro", priceBdt: "≈ ৳2,368", priceUsd: "$19 USD", action: "Open Pro setup", icon: Layers3,
    description: "Tailor your application process and track how your rescue is doing.",
    features: ["Everything in Starter", "Shareable English and Bengali shelter profile", "Custom adoption questions", "Response-time reports and CSV export", "Unanswered application alerts and daily summaries", "Foster care reminders and branded care pack templates", "Private foster receipts and reimbursement tracking"],
  },
];

export default function ShelterPricing() {
  return (
    <section className="container-width pb-16 pt-10 sm:pb-20 sm:pt-14">
      <header className="mx-auto max-w-2xl text-center">
        <h1 className="font-heading text-[2.5rem] font-extrabold leading-[1.08] tracking-[-0.055em] sm:text-6xl">PawAdopt for shelters</h1>
        <p className="mx-auto mt-4 max-w-[34rem] text-base leading-relaxed text-muted dark:text-slate-300 sm:text-lg">
          Publish adoptable pets and manage every application from one shared workspace.
        </p>
      </header>
      <div className="mx-auto mt-8 grid max-w-[56rem] gap-5 sm:mt-11 sm:grid-cols-2 sm:gap-6">
        {plans.map(({ name, priceBdt, priceUsd, action, icon: Icon, description, features }) => {
          const pro = name === "Pro";
          const tagline = pro ? "text-[#c4e0d8]" : "text-muted dark:text-slate-300";
          return (
            <article key={name} className={`flex min-w-0 flex-col rounded-[1.75rem] border p-6 sm:p-8 ${pro
              ? "border-[#24685a] bg-[#103e36] bg-[radial-gradient(ellipse_at_top_right,_#226656_0%,_transparent_62%)] text-white shadow-[0_16px_40px_-20px_#124b42]"
              : "border-[#dce8e3] bg-white shadow-[0_12px_32px_-24px_#12382e4d] dark:border-slate-700 dark:bg-slate-900"}`}>
              <div className="flex items-center gap-3">
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${pro ? "bg-white/15 text-teal-100" : "bg-[#e7f3ee] text-primary dark:bg-teal-950 dark:text-teal-300"}`}>
                  <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <h2 className="font-heading text-xl font-extrabold tracking-tight">{name}</h2>
              </div>
              <p className={`mt-4 text-sm leading-relaxed ${tagline}`}>{description}</p>
              <p className="mb-6 mt-6 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <strong className="font-heading text-[3.25rem] font-extrabold leading-none tracking-[-0.065em] sm:text-6xl">{priceBdt}</strong>
                <span className={`text-sm font-medium ${tagline}`}>BDT / month</span>
                <span className={`basis-full text-sm ${tagline}`}>{priceUsd} / month</span>
              </p>
              <ul className={`space-y-3 border-t pt-6 text-sm leading-5 ${pro ? "border-white/20" : "border-[#e6ede8] dark:border-slate-700"}`}>
                {features.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${pro ? "bg-white/15 text-teal-100" : "bg-[#e7f3ee] text-primary dark:bg-teal-950 dark:text-teal-300"}`}>
                      <Check className="h-3 w-3" strokeWidth={2.7} aria-hidden="true" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-8">
                <Link to={pro ? "/dashboard/workspace?tab=billing&plan=pro" : "/dashboard/workspace?tab=settings&plan=starter"} className={`w-full ${pro
                  ? cardAction + " border-transparent bg-[#e1f5e8] text-[#103e36] hover:bg-white active:bg-[#c5e8d3] focus-visible:outline-white"
                  : secondaryCardAction}`}>
                  {action}<ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
      <p className="mx-auto mt-6 max-w-2xl text-center text-sm leading-relaxed text-muted">Starter is free. The Pro BDT amount is an estimate based on the Bangladesh Bank weighted rate of ৳124.61 per USD on 9 December 2026; online checkout bills $19 USD monthly, so the final BDT amount may vary. Manage renewal or cancellation from Billing. If checkout is unavailable, request a Pro pilot and the team will contact you before any payment.</p>
    </section>
  );
}
