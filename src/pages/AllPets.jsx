import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import axiosPublic from "../api/axiosPublic";
import PetCard from "../components/PetCard";
import LoadingSpinner from "../components/LoadingSpinner";
import { primaryCardAction, secondaryCardAction } from "../components/cardActions";

const species = ["Dog", "Cat", "Bird", "Rabbit", "Fish", "Other"];
const statuses = [["available", "Available"], ["reserved", "Reserved"], ["adopted", "Adopted"], ["all", "All statuses"]];
const sorting = [["newest", "Newest"], ["fee-asc", "Lowest fee"], ["fee-desc", "Highest fee"], ["name-asc", "Name A–Z"]];
const field = "min-h-12 min-w-0 w-full rounded-xl border border-outline bg-white px-3 dark:bg-slate-950";
const keys = ["search", "area", "species", "status", "sort"];

export default function AllPets() {
  const [params, setParams] = useSearchParams();
  const filters = Object.fromEntries(keys.map((key) => [key, params.get(key) || (key === "status" ? "available" : "")]));
  const page = Math.max(1, Math.min(10000, Number.parseInt(params.get("page") || "1", 10) || 1));
  const pets = useQuery({
    queryKey: ["pets", filters, page],
    retry: 1,
    queryFn: async ({ signal }) => (await axiosPublic.get("/pets", {
      params: { ...Object.fromEntries(Object.entries(filters).filter(([, value]) => value && value !== "all")), page }, signal,
    })).data,
  });
  const filterKey = JSON.stringify(filters);
  const pills = keys.filter((key) => filters[key] && !(key === "status" && filters.status === "available")).map((key) =>
    [key, key === "status" ? statuses.find(([value]) => value === filters[key])?.[1] || filters[key] :
      key === "sort" ? sorting.find(([value]) => value === filters[key])?.[1] || filters[key] : filters[key]]);
  const changePage = (value) => {
    const next = new URLSearchParams(params);
    if (value === 1) next.delete("page"); else next.set("page", String(value));
    setParams(next);
    document.getElementById("pet-results")?.focus();
  };

  return <section className="container-width space-y-6 py-8 sm:py-12">
    <header>
      <h1 className="font-heading text-4xl font-extrabold tracking-tight">Find an adoptable pet</h1>
      <p className="mt-3 text-muted">Search pet profiles from shelters and individual listings across Bangladesh.</p>
    </header>
    <form key={filterKey} className="grid min-w-0 items-end gap-3 rounded-2xl border border-outline bg-white p-4 dark:bg-slate-900 sm:grid-cols-2 xl:grid-cols-6"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setParams(new URLSearchParams(keys.flatMap((key) => {
          const value = String(data.get(key) || "").trim();
          return !value || (key === "status" && value === "available") || (key === "sort" && value === "newest") ? [] : [[key, value]];
        })));
      }}>
      <label className="grid min-w-0 gap-1 text-sm font-semibold">Pet name<input name="search" defaultValue={filters.search} maxLength={100} className={field} placeholder="e.g. Milo" /></label>
      <label className="grid min-w-0 gap-1 text-sm font-semibold">Area<input name="area" defaultValue={filters.area} maxLength={80} className={field} placeholder="e.g. Mirpur" /></label>
      <label className="grid min-w-0 gap-1 text-sm font-semibold">Species<select name="species" defaultValue={filters.species} className={field}>
        <option value="">All species</option>{species.map((item) => <option key={item}>{item}</option>)}
      </select></label>
      <label className="grid min-w-0 gap-1 text-sm font-semibold">Availability<select name="status" defaultValue={filters.status} className={field}>
        {statuses.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
      </select></label>
      <label className="grid min-w-0 gap-1 text-sm font-semibold">Sort<select name="sort" defaultValue={filters.sort || "newest"} className={field}>
        {sorting.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
      </select></label>
      <button className={primaryCardAction}>Find pets</button>
    </form>
    {!!pills.length && <ul aria-label="Active pet filters" className="flex flex-wrap gap-2">
      {pills.map(([key, label]) => <li key={key}><button className={secondaryCardAction} aria-label={"Remove filter " + label} onClick={() => {
        const next = new URLSearchParams(params); next.delete(key); next.delete("page"); setParams(next);
      }}>{label} <span aria-hidden="true">×</span></button></li>)}
      <li><button className={secondaryCardAction} onClick={() => setParams({})}>Reset filters</button></li>
    </ul>}
    <h2 id="pet-results" tabIndex={-1} className="font-heading text-2xl font-extrabold">Search results</h2>
    {pets.isPending && <LoadingSpinner />}
    {pets.error && <div className="space-y-3"><p role="alert">Could not load pet listings.</p><button className={secondaryCardAction} onClick={() => pets.refetch()}>Try again</button></div>}
    {pets.data?.pets.length === 0 && <div className="space-y-3"><p>No pets matched your search.</p><button className={secondaryCardAction} onClick={() => setParams({})}>Reset filters</button></div>}
    <div className="grid items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {pets.data?.pets.map((pet) => <PetCard key={pet._id} pet={pet} showAdopt />)}
    </div>
    {pets.data && (page > 1 || pets.data.hasMore) && <nav aria-label="Pet search pages" className="flex flex-wrap items-center gap-3">
      <button className={secondaryCardAction} disabled={page === 1} onClick={() => changePage(page - 1)}>Previous</button>
      <span>Page {page}</span>
      <button className={secondaryCardAction} disabled={!pets.data.hasMore} onClick={() => changePage(page + 1)}>Next</button>
    </nav>}
  </section>;
}
