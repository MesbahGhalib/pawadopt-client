import Button from "../components/Button";
import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import axiosSecure from "../api/axiosSecure";
import AdoptionInbox from "../adoption/AdoptionInbox";
import ShelterTools from "../adoption/ShelterTools";

const field = "rounded-xl border border-outline bg-surface px-3 py-2 dark:border-slate-700 dark:bg-slate-950";
const primary = "bg-primary font-bold text-white";


export default function ShelterTeam() {
  const [teams, setTeams] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState("");
  const [search, setSearch] = useSearchParams();

  const load = useCallback(async (signal) => {
    const { data } = await axiosSecure.get("/shelters/teams", { signal });
    setTeams(data);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).catch((failure) => {
      if (failure.code !== "ERR_CANCELED") setError(failure.response?.data?.message || "Could not load teams.");
    });
    return () => controller.abort();
  }, [load]);

  const run = async (action) => {
    setError("");
    setBusy(true);
    try {
      await action();
      await load();
    } catch (failure) {
      setError(failure.response?.data?.message || "Could not complete this team action.");
    } finally {
      setBusy(false);
    }
  };

  const memberships = teams?.filter(({ role }) => role !== "invited") || [];
  const team = memberships.find(({ id }) => id === (search.get("workspace") || selected)) || memberships[0];
  const invites = teams?.filter(({ role }) => role === "invited") || [];
  const teamPath = team ? "/shelters/teams/" + team.id : "";
  const scope = team ? "?workspace=" + encodeURIComponent(team.id) : "";

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-3xl font-extrabold">Shelter teams</h1>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-800">{error}</p>}
      {!teams && (error
        ? <div className="flex flex-wrap gap-2"><Button variant="bordered" isDisabled={busy} onPress={() => run(async () => {})}>Retry</Button><Button as={Link} to="/dashboard/workspace" variant="light">Workspace settings</Button></div>
        : <p role="status">Loading shelter teams…</p>)}
      {invites.map((invite) => (
        <div key={invite.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface p-4 dark:bg-slate-950">
          <p>Invitation to join <strong>{invite.name}</strong></p>
          <Button className={primary} isDisabled={busy} onPress={() => run(async () => {
            await axiosSecure.post("/shelters/teams/" + invite.id + "/accept");
            setSelected(invite.id);
          })}>Accept invite</Button>
        </div>
      ))}
      {teams && !team && <p>Create a shelter from <Link to="/dashboard/workspace" className="font-bold underline">workspace settings</Link> or accept an invitation to get started.</p>}
      {team && <>
        <label className="flex flex-wrap items-center gap-2 font-semibold">
          Shelter
          <select className={field + " min-w-0 max-w-full"} value={team.id} onChange={(event) => {
            setSelected(event.target.value);
            setSearch({ workspace: event.target.value });
          }}>
            {memberships.map((membership) => <option key={membership.id} value={membership.id}>{membership.name}</option>)}
          </select>
        </label>
        <div className="flex flex-wrap gap-2">
          <Button as={Link} to={"/dashboard/add-pet" + scope} className={primary}>List a shelter pet</Button>
          <Button as={Link} to={"/dashboard/my-listings" + scope} variant="bordered">Manage shelter listings</Button>
          {team.role === "owner" && <Button as={Link} to={"/dashboard/my-listings?moveTo=" + encodeURIComponent(team.id)} variant="bordered">Move personal listings</Button>}
        </div>
        <AdoptionInbox key={team.id} team={team} />
        {team.role === "owner" && (
          <section className="space-y-3 rounded-xl border border-outline p-4 dark:border-slate-700">
            <h2 className="text-lg font-bold">Staff access</h2>
            <p>Invite by email, then share the PawAdopt link. Staff sign in with that verified email and accept here.</p>
            <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
              event.preventDefault();
              const form = event.currentTarget;
              const email = new FormData(form).get("email");
              run(async () => {
                await axiosSecure.post(teamPath + "/invite", { email });
                form.reset();
              });
            }}>
              <label className="grid gap-1">Staff email<input className={field} name="email" type="email" maxLength={254} required /></label>
              <Button type="submit" className={primary} isDisabled={busy}>Invite staff</Button>
            </form>
            <ul className="space-y-2">
              {team.staff?.map((member) => <li key={member.email} className="flex flex-wrap items-center justify-between gap-2">
                <span className="break-all">{member.email} · {member.active ? "Active" : "Invited"}</span>
                <Button variant="light" color="danger" isDisabled={busy} onPress={() => run(() =>
                  axiosSecure.delete(teamPath + "/staff", { data: { email: member.email } })
                )}>{member.active ? "Remove access" : "Revoke invite"}</Button>
              </li>)}
            </ul>
          </section>
        )}
        <ShelterTools key={team.id + "-tools-" + search.has("foster")} workspaceId={team.id} openFoster={search.has("foster")} />
      </>}
    </div>
  );
}
