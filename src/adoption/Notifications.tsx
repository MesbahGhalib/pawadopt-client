import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axiosSecure from "../api/axiosSecure";
import useAuth from "../hooks/useAuth";
import { secondaryClass } from "../marketplace/styles";
import { AlertSubscriptions } from "./SimilarPetAlerts";

type Notice = { _id: string; title: string; message: string; path: string; deliverAt: string; readAt?: string };
export default function Notifications() {
  const { user } = useAuth();
  const client = useQueryClient();
  const queryKey = ["adoption-notifications", user?.uid];
  const notices = useQuery({
    queryKey, retry: false, enabled: Boolean(user?.emailVerified), refetchInterval: 60000,
    queryFn: async ({ signal }) => (await axiosSecure.get<Notice[]>("/notifications", { signal })).data,
  });
  const read = useMutation({
    mutationFn: (id: string) => axiosSecure.patch("/notifications/" + id + "/read"),
    onSuccess: () => client.invalidateQueries({ queryKey }),
  });
  return <section className="space-y-4">
    <h1 className="font-heading text-3xl font-extrabold">Notifications</h1>
    {user?.emailVerified && <AlertSubscriptions />}
    {!user?.emailVerified && <Link className="underline" to="/dashboard/workspace?verify=1" state={{ from: { pathname: "/dashboard/notifications" } }}>Verify your email</Link>}
    {user?.emailVerified && notices.isPending && <p role="status">Loading notifications…</p>}
    {notices.error && <p role="alert">Could not load notifications.</p>}
    {read.error && <p role="alert">Could not mark this notification as read.</p>}
    {notices.data?.length === 0 && <p>No notifications yet.</p>}
    {notices.data?.map((notice) => <article className="space-y-2 rounded-xl border border-outline p-4 dark:border-slate-700" key={notice._id}>
      <Link className="font-bold underline" to={notice.path}>{notice.title}</Link>
      <p>{notice.message}</p>
      <p>{new Date(notice.deliverAt).toLocaleString("en-BD", { timeZone: "Asia/Dhaka" })}</p>
      {!notice.readAt && <button className={secondaryClass} disabled={read.isPending} onClick={() => read.mutate(notice._id)}>Mark as read</button>}
    </article>)}
  </section>;
}
