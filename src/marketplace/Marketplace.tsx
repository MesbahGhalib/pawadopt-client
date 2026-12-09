import { useState, type FormEvent } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, ArrowRight, BedDouble, ChevronDown, ClipboardList, Footprints, HeartHandshake, House, MapPin, Package, PawPrint, Scissors, Search, Stethoscope, Store, Truck, type LucideIcon } from "lucide-react";
import useAuth from "../hooks/useAuth";
import { primaryCardAction, secondaryCardAction } from "../components/cardActions";
import { apiMessage, catalog, formatBdt, requestService, type Offer } from "./api";
import { inputClass } from "./styles";

const categoryIcons: Record<string, LucideIcon> = {
  vet: Stethoscope, diagnostics: Activity, "home-visit": House, grooming: Scissors, boarding: BedDouble,
  foster: HeartHandshake, daycare: PawPrint, walking: Footprints, transport: Truck, supplies: Package,
};
const categoryTones: Record<string, string> = {
  supplies: "bg-[#f8ede1] text-[#78461f] dark:bg-amber-950 dark:text-amber-200",
  boarding: "bg-[#ebeaf9] text-[#4c4786] dark:bg-indigo-950 dark:text-indigo-200",
  vet: "bg-[#e6f3ee] text-[#19634e] dark:bg-teal-950 dark:text-teal-200",
};
const defaultTone = "bg-[#e6f3ee] text-[#19634e] dark:bg-teal-950 dark:text-teal-200";
const filterInput = "min-h-12 w-full rounded-xl border border-[#cfddd8] bg-white px-3.5 text-base text-ink placeholder:text-slate-500 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-slate-600 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-teal-300";

function RequestForm({ offer }: { offer: Offer }) {
  const queryClient = useQueryClient();
  const isOrder = offer.category === "supplies";
  const isStay = offer.category === "boarding" || offer.category === "foster";
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const dates = offer.availableDates?.filter((date) => date >= today) ?? [];
  const mutation = useMutation({
    mutationFn: (data: FormData) => requestService(offer._id, {
      day: isOrder ? undefined : String(data.get("day")),
      endDay: isStay ? String(data.get("endDay")) : undefined,
      quantity: isOrder ? Number(data.get("quantity")) : undefined,
      note: String(data.get("note")),
    }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["marketplace", "account"] }),
  });
  if (mutation.isSuccess) return <Link className={secondaryCardAction + " mt-4 w-full"} to="/dashboard/marketplace">Request sent. View status</Link>;
  return (
    <form className="mt-5 space-y-3 border-t border-[#e4ede8] pt-5 dark:border-slate-700" onSubmit={(event) => {
      event.preventDefault();
      mutation.mutate(new FormData(event.currentTarget));
    }}>
      {isOrder
        ? <label className="grid gap-1">Quantity<input className={inputClass} name="quantity" type="number" min="1" max={Math.min(20, offer.stock ?? 20)} defaultValue="1" required /></label>
        : <label className="grid gap-1">{isStay ? "Start date" : "Preferred date"}{offer.availableDates?.length ?
          <select className={inputClass} name="day" required defaultValue=""><option value="">Choose a date</option>{dates.map((date) => <option key={date}>{date}</option>)}</select> :
          <input className={inputClass} name="day" type="date" min={today} required />}</label>}
      {isStay && <label className="grid gap-1">End date<input className={inputClass} name="endDay" type="date" min={today} required /></label>}
      <label className="grid gap-1">Note for the provider<textarea className={inputClass} name="note" maxLength={1000} rows={2} /></label>
      <p className="text-sm leading-relaxed text-muted dark:text-slate-300">The provider confirms availability and final terms. Sending a request shares your account email with them.</p>
      {mutation.error && <p role="alert">{apiMessage(mutation.error, "Could not send the request.")}</p>}
      <button className={primaryCardAction + " w-full"} disabled={mutation.isPending || Boolean(!isOrder && offer.availableDates?.length && !dates.length)}>{mutation.isPending ? "Sending…" : "Send request"}</button>
    </form>
  );
}

export default function Marketplace() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const filters = { category: params.get("category") || "", district: params.get("district") || "",
    page: Math.max(1, Math.min(999, Number.parseInt(params.get("page") || "1", 10) || 1)) };
  const [active, setActive] = useState("");
  const { data, isPending, isPlaceholderData, isError, refetch } = useQuery({
    queryKey: ["marketplace", "catalog", filters],
    queryFn: ({ signal }) => catalog(filters, signal),
    staleTime: 15000,
    placeholderData: keepPreviousData,
  });
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setActive("");
    setParams(new URLSearchParams([...form.entries()].flatMap(([key, value]) =>
      String(value).trim() ? [[key, String(value).trim()]] : [])));
  }
  const changePage = (page: number) => {
    const next = new URLSearchParams(params);
    if (page === 1) next.delete("page"); else next.set("page", String(page));
    setActive("");
    setParams(next);
  };

  return (
    <section className="container-width max-w-[72rem] space-y-7 pb-16 pt-8 sm:space-y-9 sm:pt-11">
      <header className="rounded-[1.75rem] border border-[#dbe9e3] bg-[#ecf5f0] bg-[radial-gradient(ellipse_at_top_right,_#d6ebe0_0%,_transparent_65%)] px-5 py-7 dark:border-slate-700 dark:bg-slate-900 dark:bg-[radial-gradient(ellipse_at_top_right,_#153c36_0%,_transparent_65%)] sm:px-8 sm:py-9 lg:px-10">
        <h1 className="max-w-3xl font-heading text-[2.25rem] font-extrabold leading-[1.1] tracking-[-0.05em] sm:text-5xl">Pet services in Bangladesh</h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted dark:text-slate-300">Find local pet care and supplies, then send a request directly to a provider.</p>
        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-1">
          <Link className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary dark:text-teal-200" to="/dashboard/marketplace?tab=provider">
            <Store className="h-4 w-4 shrink-0" aria-hidden="true" /> List a service
          </Link>
          <Link className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-semibold text-primary underline-offset-4 hover:underline" to="/dashboard/marketplace?tab=sent">My service requests</Link>
          <Link className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary dark:text-teal-200" to="/community">
            <ClipboardList className="h-4 w-4 shrink-0" aria-hidden="true" /> Lost, found &amp; rescue reports
          </Link>
        </div>
      </header>
      <form key={filters.category + "|" + filters.district} onSubmit={search} className="grid items-end gap-4 rounded-2xl border border-[#dce8e3] bg-white p-4 dark:border-slate-700 dark:bg-slate-900 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:p-5">
        <label className="grid min-w-0 gap-1.5 text-sm font-semibold">Service
          <span className="relative min-w-0">
            <select name="category" className={filterInput + " appearance-none pr-9 font-normal"} defaultValue={filters.category}>
              <option value="">All services</option>
              {filters.category && !data?.categories[filters.category] && <option value={filters.category}>{filters.category}</option>}
              {Object.entries(data?.categories || {}).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2" aria-hidden="true" />
          </span>
        </label>
        <label className="grid min-w-0 gap-1.5 text-sm font-semibold">District<input name="district" defaultValue={filters.district} maxLength={60} className={filterInput + " font-normal"} placeholder="e.g. Dhaka" /></label>
        <button className={primaryCardAction + " whitespace-nowrap sm:px-5"}><Search className="h-4 w-4" aria-hidden="true" /> Find services</button>
      </form>
      {(filters.category || filters.district) && <button className={secondaryCardAction} onClick={() => { setActive(""); setParams({}); }}>Clear service filters</button>}
      {(isPending || isPlaceholderData) && <p role="status">Loading services…</p>}
      {isError && <div role="alert" className="space-y-3"><p>Services could not be loaded.</p><button className={secondaryCardAction} onClick={() => refetch()}>Try again</button></div>}
      {data && !isPlaceholderData && !data.offers.length && <p>No published services match this search. If you offer pet care locally, you can submit a listing for review.</p>}
      <div className={`grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 ${active ? "items-start" : ""}`}>
        {!isPlaceholderData && data?.offers.map((offer) => {
          const Icon = categoryIcons[offer.category] || PawPrint;
          const expanded = active === offer._id;
          const actionClass = expanded ? secondaryCardAction : primaryCardAction;
          return (
            <article key={offer._id} className="flex min-w-0 flex-col rounded-3xl border border-[#dce8e3] bg-white p-5 shadow-[0_12px_32px_-24px_#12382e4d] transition-[border-color,box-shadow] hover:border-[#b3cec2] hover:shadow-[0_18px_38px_-26px_#12382e59] motion-reduce:transition-none dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-500 sm:p-6">
              <div className="flex min-w-0 items-center gap-3">
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${categoryTones[offer.category] || defaultTone}`}>
                  <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <p className="text-sm font-semibold leading-snug text-muted dark:text-slate-300">{data.categories[offer.category] || "Pet services"}</p>
              </div>
              <h2 className="mt-4 break-words font-heading text-[1.3rem] font-extrabold leading-tight tracking-[-0.025em]">{offer.title}</h2>
              <p className="mt-2 break-words text-sm font-semibold">{offer.business}</p>
              <p className="mt-1 flex items-start gap-1.5 text-sm leading-5 text-muted dark:text-slate-300">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /><span className="min-w-0 break-words">{offer.area}, {offer.district}</span>
              </p>
              <p className="mb-5 mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted dark:text-slate-300">{offer.description}</p>
              <div className="mt-auto border-t border-[#e4ede8] pt-4 dark:border-slate-700">
                {offer.priceBdt > 0 ? (
                  <>
                    <p className="text-sm font-medium text-muted dark:text-slate-300">Listed price</p>
                    <p className="mt-1 font-heading text-2xl font-extrabold leading-tight tracking-tight tabular-nums">{formatBdt(offer.priceBdt)}</p>
                  </>
                ) : <p className="pt-2 font-heading text-lg font-bold">Ask provider for pricing</p>}
                {offer.stock != null && <p className="mt-1 text-sm text-muted">{offer.stock ? offer.stock + " in stock" : "Out of stock"}</p>}
                <div className="mt-4 min-h-12">
                  {offer.stock === 0 ? <p className="rounded-xl border border-outline p-3 text-center text-sm">Order requests closed</p> : user?.emailVerified ? (
                    <>
                      <button className={actionClass + " w-full"} aria-expanded={expanded} onClick={() => setActive(expanded ? "" : offer._id)}>
                        {expanded ? "Close request form" : offer.category === "supplies" ? "Request an order" : "Request booking"}
                        {!expanded && <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />}
                      </button>
                      {expanded && <RequestForm key={user.uid} offer={offer} />}
                    </>
                  ) : user ? <Link className={secondaryCardAction + " w-full"} to="/dashboard/marketplace">Verify email to request</Link>
                    : !loading && <Link className={primaryCardAction + " w-full"} to="/login" state={{ from: location }}>
                      Sign in to request <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </Link>}
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {data && !isPlaceholderData && (filters.page > 1 || data.hasMore) && <nav aria-label="Service result pages" className="flex items-center gap-3">
        <button className={secondaryCardAction} disabled={filters.page === 1} onClick={() => changePage(filters.page - 1)}>Previous</button>
        <span>Page {filters.page}</span>
        <button className={secondaryCardAction} disabled={!data.hasMore} onClick={() => changePage(filters.page + 1)}>Next</button>
      </nav>}
    </section>
  );
}
