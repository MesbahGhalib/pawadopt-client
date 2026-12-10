import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axiosSecure from "../api/axiosSecure";
import useAuth from "../hooks/useAuth";
import { secondaryClass } from "../marketplace/styles";
import { apiMessage } from "../marketplace/api";

type Subscription = { _id: string; species: string; location: string };
function useAlerts() {
  const { user } = useAuth();
  const queryKey = ["similar-pet-alerts", user?.uid];
  const alerts = useQuery({ queryKey, enabled: Boolean(user?.emailVerified),
    queryFn: async ({ signal }) => (await axiosSecure.get<Subscription[]>("/similar-alerts", { signal })).data });
  const client = useQueryClient();
  return { user, alerts, refresh: () => client.invalidateQueries({ queryKey }) };
}
const normalize = (s: string) => s.normalize("NFKC").trim().toLowerCase().replace(/\s+/gu, " ").replace(/\s*,\s*/gu, ",");
export function FollowSimilarPets({ pet }: { pet: { _id: string; location: string; species: string } }) {
  const { user, alerts, refresh } = useAlerts();
  const subscribe = useMutation({ mutationFn: () => axiosSecure.put("/similar-alerts/from-pet/" + pet._id), onSuccess: refresh });
  const active = alerts.data?.some((item) => normalize(item.location) === normalize(pet.location) && normalize(item.species) === normalize(pet.species));
  const from = { pathname: "/pets/" + pet._id };
  return <div className="mt-3 space-y-2">
    <p>Get alerts for new {pet.species.toLowerCase()} listings in {pet.location}.</p>
    {user?.emailVerified ? active ? <Link to="/dashboard/notifications" className="font-semibold underline">Manage your active alert</Link>
      : <button className={secondaryClass} disabled={subscribe.isPending || alerts.isPending} onClick={() => subscribe.mutate()}>Notify me of similar pets</button>
      : <Link className={secondaryClass} state={{ from }} to={user ? "/dashboard/workspace?verify=1" : "/login"}>
        {user ? "Verify email for alerts" : "Sign in for similar-pet alerts"}</Link>}
    {subscribe.error && <p role="alert">{apiMessage(subscribe.error, "Could not save this alert.")}</p>}
  </div>;
}

export function AlertSubscriptions() {
  const { user, alerts, refresh } = useAlerts();
  const [params] = useSearchParams();
  const unsubscribeId = params.get("unsubscribe");
  const client = useQueryClient();
  const remove = useMutation({
    mutationFn: (id: string) => axiosSecure.delete("/similar-alerts/" + id),
    onSuccess: async () => { await Promise.all([refresh(), client.invalidateQueries({ queryKey: ["adoption-notifications", user?.uid] })]); },
  });
  return <section className="space-y-2 rounded-xl border border-outline p-4">
    <h2 className="text-lg font-bold">Similar-pet alerts</h2>
    {alerts.isPending && <p role="status">Loading saved alerts…</p>}
    {alerts.error && <p role="alert">Could not load saved alerts.</p>}
    {alerts.data && !alerts.data.length && <p>You have no active alerts. You can opt in from an unavailable pet’s listing.</p>}
    {unsubscribeId && alerts.data && !alerts.data.some((item) => item._id === unsubscribeId) && <p role="status">This alert is no longer active for this account.</p>}
    {alerts.data?.map((item) => <div key={item._id} className="flex flex-wrap items-center gap-3">
      <span>{item.species} · {item.location}</span>
      <button className={secondaryClass} disabled={remove.isPending} onClick={() => remove.mutate(item._id)}>
        {unsubscribeId === item._id ? "Confirm unsubscribe" : "Unsubscribe"}</button>
    </div>)}
    {remove.error && <p role="alert">Could not unsubscribe. Please try again.</p>}
  </section>;
}
