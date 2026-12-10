import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axiosSecure from "../api/axiosSecure";
import useAuth from "../hooks/useAuth";
import { apiMessage } from "../marketplace/api";
import { buttonClass, inputClass, secondaryClass } from "../marketplace/styles";
import { TeamExpenses } from "./FosterExpenses";

type Home = { _id: string; caregiver: string; available: boolean; notes: string };
type Placement = {
  _id: string; petId: string; pet: string; caregiver: string; active: boolean; startedAt: string; endedAt?: string;
  vaccineDue?: string; vetVisit?: string; caregiverUpdate?: string; careUpdatedAt?: string;
  caregiverEmail?: string;
};
type Pet = { _id: string; petName: string };

export default function ShelterTools({ workspaceId, openFoster = false }: { workspaceId: string; openFoster?: boolean }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(openFoster);
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState<{ csv: string; total: number; valid: number; errors: { row: number; message: string }[];
    sample: { petName: string; species: string }[] } | null>(null);
  const client = useQueryClient();
  const path = "/shelter-tools/" + workspaceId;
  const queryKey = ["foster-tools", user?.uid, workspaceId];
  const foster = useQuery({
    queryKey, enabled: open,
    queryFn: async ({ signal }) => (await axiosSecure.get<{ homes: Home[]; history: Placement[]; availablePets: Pet[]; pro: boolean }>(path + "/foster", { signal })).data,
  });
  const mutation = useMutation({
    mutationFn: ({ route, data, method = "post" }: { route: string; data?: object; method?: string }) =>
      axiosSecure({ method, url: path + route, data }),
    onSuccess: async ({ data }) => {
      setNotice(data?.imported ? `${data.imported} pet listings imported.` : "Changes saved.");
      await client.invalidateQueries({ queryKey });
    },
  });
  const canPlace = foster.data?.availablePets.filter((pet) => !foster.data.history.some((item) => item.active && item.petId === pet._id)) || [];
  const inspectCsv = useMutation({
    mutationFn: async (csv: string) => ({ ...(await axiosSecure.post(path + "/import", { csv, preview: true })).data, csv }),
    onSuccess: setPreview,
  });
  return (
    <section className="space-y-3 rounded-xl border border-outline p-4 dark:border-slate-700">
      <h2 className="text-lg font-bold">Import pets &amp; manage fosters</h2>
      <form className="space-y-2" onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const file = new FormData(form).get("file");
        if (!(file instanceof File) || file.size > 80000) { setNotice("Choose a CSV file under 80 KB."); return; }
        setPreview(null);
        inspectCsv.mutate(await file.text());
      }}>
        <p>Import up to 100 pets. Include pet name, species and image URL.</p>
        <a className="inline-block font-semibold text-primary underline" href={"data:text/csv;charset=utf-8," + encodeURIComponent("petName,species,imageUrl,breed,location,adoptionFee,description\n")} download="pawadopt-pet-import.csv">Download CSV template</a>
        <label className="grid min-w-0 gap-1">Pet listing CSV<input className="w-full min-w-0" name="file" type="file" accept=".csv,text/csv" required onChange={() => setPreview(null)} disabled={inspectCsv.isPending} /></label>
        <button className={secondaryClass} disabled={inspectCsv.isPending || mutation.isPending}>Preview import</button>
      </form>
      {inspectCsv.error && <p role="alert">{apiMessage(inspectCsv.error, "Could not preview this file.")}</p>}
      {preview && <section className="space-y-2 rounded-xl border border-outline p-3">
        <h3 className="font-semibold">{preview.valid} of {preview.total} rows ready</h3>
        {preview.errors.length > 0 && <ul className="max-h-48 space-y-1 overflow-y-auto">{preview.errors.map(({ row, message }) => <li key={row}>Row {row}: {message}</li>)}</ul>}
        {preview.sample.length > 0 && <ul>{preview.sample.map(({ petName, species }, index) => <li key={index}>{petName} · {species}</li>)}</ul>}
        <button className={buttonClass} disabled={Boolean(preview.errors.length) || mutation.isPending}
          onClick={() => mutation.mutate({ route: "/import", data: { csv: preview.csv } }, { onSuccess: () => setPreview(null) })}>Import {preview.valid} pets</button>
      </section>}
      <button className={secondaryClass} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Hide foster tools" : "Open foster tools"}</button>
      {notice && <p role="status">{notice}</p>}
      {mutation.error && <p role="alert">{apiMessage(mutation.error, "Could not save the changes.")}</p>}
      {open && <>
        {foster.isPending && <p role="status">Loading foster homes…</p>}
        {foster.error && <p role="alert">Could not load foster homes.</p>}
        <form className="space-y-2" onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const data = new FormData(form);
          mutation.mutate({ route: "/foster", data: { caregiver: data.get("caregiver"), notes: data.get("notes"), available: true } }, { onSuccess: () => form.reset() });
        }}>
          <label className="grid gap-1">Foster caregiver name<input className={inputClass} name="caregiver" required minLength={2} maxLength={100} /></label>
          <label className="grid gap-1">Private notes<input className={inputClass} name="notes" maxLength={500} /></label>
          <button className={buttonClass} disabled={mutation.isPending}>Add foster home</button>
        </form>
        <ul className="space-y-2">{foster.data?.homes.map((home) => <li key={home._id}>
          <p>{home.caregiver} · {home.available ? "Available" : "Unavailable"} {home.notes && `· ${home.notes}`}</p>
          <button className={secondaryClass} disabled={mutation.isPending} onClick={() => mutation.mutate({
            route: "/foster/" + home._id, method: "patch", data: { available: !home.available },
          })}>{home.available ? "Mark unavailable" : "Mark available"}</button>
        </li>)}</ul>
        <form className="space-y-2" onSubmit={(event) => {
          event.preventDefault();
          mutation.mutate({ route: "/placements", data: Object.fromEntries(new FormData(event.currentTarget)) });
        }}>
          <label className="grid gap-1">Pet<select name="petId" className={inputClass} required><option value="">Choose a pet</option>
            {canPlace.map((pet) => <option key={pet._id} value={pet._id}>{pet.petName}</option>)}</select></label>
          <label className="grid gap-1">Available foster home<select name="homeId" className={inputClass} required><option value="">Choose a caregiver</option>
            {foster.data?.homes.filter(({ available }) => available).map((home) => <option key={home._id} value={home._id}>{home.caregiver}</option>)}</select></label>
          <button className={buttonClass} disabled={mutation.isPending}>Record placement</button>
        </form>
        <h3 className="font-bold">Placement history</h3>
        {foster.data?.pro && <p className="text-sm text-muted">The shelter owner gets a reminder for vaccine and vet dates due today or tomorrow in Bangladesh.</p>}
        <ul className="space-y-2">{foster.data?.history.map((item) => <li key={item._id}>
          <p>{item.pet} · {item.caregiver} · {new Date(item.startedAt).toLocaleDateString("en-BD")} to {item.endedAt ? new Date(item.endedAt).toLocaleDateString("en-BD") : "present"}</p>
          {item.vaccineDue && <p>Vaccine due · {item.vaccineDue}</p>}
          {item.vetVisit && <p>Next vet visit · {item.vetVisit}</p>}
          {item.caregiverUpdate && <p className="whitespace-pre-wrap break-words">Caregiver update · {item.caregiverUpdate}</p>}
          {item.active && foster.data?.pro && <details>
            <summary className="cursor-pointer font-semibold">Update foster care</summary>
            <form className="my-2 space-y-2" onSubmit={(event) => {
              event.preventDefault();
              mutation.mutate({ route: "/placements/" + item._id + "/expense-contact", method: "patch",
                data: { email: new FormData(event.currentTarget).get("email") } });
            }}>
              <label className="grid gap-1">Caregiver account email for expense claims<input name="email" type="email" className={inputClass} defaultValue={item.caregiverEmail} /></label>
              <p>The caregiver can submit receipts in My Foster Expenses using this verified email. Clear the field to remove access.</p>
              <button className={secondaryClass} disabled={mutation.isPending}>Save expense access</button>
            </form>
            <form key={item.careUpdatedAt} className="my-2 space-y-2" onSubmit={(event) => {
              event.preventDefault();
              mutation.mutate({ route: "/placements/" + item._id + "/care", method: "patch",
                data: Object.fromEntries(new FormData(event.currentTarget)) });
            }}>
              <label className="grid gap-1">Vaccine due (Bangladesh date)<input className={inputClass} name="vaccineDue" type="date" defaultValue={item.vaccineDue} /></label>
              <label className="grid gap-1">Next vet visit (Bangladesh date)<input className={inputClass} name="vetVisit" type="date" defaultValue={item.vetVisit} /></label>
              <label className="grid gap-1">Caregiver update<textarea className={inputClass} name="caregiverUpdate" maxLength={1000} defaultValue={item.caregiverUpdate} /></label>
              <button className={secondaryClass} disabled={mutation.isPending}>Save foster care</button>
            </form>
          </details>}
          {item.active && <button className={secondaryClass} disabled={mutation.isPending} onClick={() => mutation.mutate({
            route: "/placements/" + item._id + "/end", method: "patch",
          })}>End placement</button>}
        </li>)}</ul>
        {foster.data && <TeamExpenses workspaceId={workspaceId} pro={foster.data.pro} />}
      </>}
    </section>
  );
}
