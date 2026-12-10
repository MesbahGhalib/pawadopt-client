import Button from "../components/Button";
import { sendEmailVerification } from "firebase/auth";
import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import axiosSecure from "../api/axiosSecure";
import { auth } from "../firebase/firebase.config";
import { returnLocation } from "../utils/returnLocation";

const field = "mt-2 w-full rounded-xl border border-outline bg-surface px-4 py-3 dark:border-slate-700 dark:bg-slate-950";
const primary = "bg-primary font-bold text-white";

async function shelterRequest(path = "", { forceRefresh = false, ...config } = {}) {
  const token = await auth.currentUser?.getIdToken(forceRefresh);
  return axiosSecure({ ...config, url: `/shelters${path}`, headers: { Authorization: `Bearer ${token}` } });
}

export default function ShelterDashboard() {
  const [search, setSearch] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const tab = search.get("tab") || (search.has("billing") ? "billing" : "overview");
  const changeTab = (value) => {
    const next = new URLSearchParams(search);
    next.set("tab", value);
    setSearch(next);
  };
  const [data, setData] = useState(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState("");
  const [requiresVerification, setRequiresVerification] = useState(false);
  const [questions, setQuestions] = useState(null);

  const load = useCallback(async (forceRefresh = false, signal) => {
    setError("");
    try {
      if (forceRefresh) await auth.currentUser?.reload();
      const response = await shelterRequest("", { forceRefresh, signal });
      if (forceRefresh && location.state?.from) {
        navigate(returnLocation(location.state.from), { replace: true });
        return;
      }
      setRequiresVerification(false);
      setData(response.data);
      setStats(null);
      if (response.data.workspace?.pro) {
        const insights = await shelterRequest("/insights", { signal });
        setStats(insights.data);
      }
    } catch (failure) {
      if (failure.code === "ERR_CANCELED") return;
      if (failure.response?.status === 403 && failure.response.data?.message?.startsWith("Verify your email")) {
        setRequiresVerification(true);
      } else {
        setError(failure.response?.data?.message || "The shelter workspace could not be loaded. Please try again.");
      }
    }
  }, [location.state, navigate]);

  useEffect(() => {
    const controller = new AbortController();
    load(false, controller.signal);
    return () => controller.abort();
  }, [load]);

  const run = async (action, callback) => {
    setBusy(action);
    setError("");
    setNotice("");
    try {
      await callback();
    } catch (failure) {
      setError(failure.response?.data?.message || "This action could not be completed. Please try again.");
    } finally {
      setBusy("");
    }
  };

  const workspace = data?.workspace;
  const subscriptionExists = ["active", "trialing", "past_due", "unpaid", "incomplete", "paused"].includes(workspace?.billingStatus);
  const save = (event) => {
    event.preventDefault();
    const profile = Object.fromEntries(new FormData(event.currentTarget));
    run("save", async () => {
      await shelterRequest("", { method: "put", data: profile });
      await load();
      if (!workspace) changeTab(search.get("plan") === "pro" || tab === "billing" ? "billing" : "overview");
      setNotice("Shelter profile saved.");
    });
  };
  const billing = (path) => run(path, async () => {
    const response = await shelterRequest(path, { method: "post" });
    window.location.assign(response.data.url);
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-extrabold">Shelter workspace</h1>
        <p className="mt-2 text-muted dark:text-slate-300">Manage your shelter profile, adoption activity, and subscription.</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button as={Link} to="/dashboard/team" className={primary}>Shelter teams and adoption inbox</Button>
        {workspace && <Button as={Link} to={"/dashboard/add-pet?workspace=" + encodeURIComponent(workspace.id)} variant="bordered">List a shelter pet</Button>}
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-red-800">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {requiresVerification ? (
        <div className="space-y-3">
          <p>Verify your email address to continue.</p>
          <div className="flex flex-wrap gap-3">
            <Button isDisabled={Boolean(busy)} className={primary} onPress={() => run("verify", async () => {
              await sendEmailVerification(auth.currentUser);
              setNotice("Check your inbox for a verification link.");
            })}>Send verification email</Button>
            <Button isDisabled={Boolean(busy)} variant="bordered" onPress={() => run("refresh", () => load(true))}>I verified my email</Button>
          </div>
        </div>
      ) : data ? (
        <>
          {workspace && <nav aria-label="Shelter workspace sections" className="flex flex-wrap gap-2">
            {["overview", "settings", "billing"].map((value) => <button key={value} type="button" aria-pressed={tab === value}
              onClick={() => changeTab(value)} className={`min-h-11 rounded-xl border px-4 py-2 font-semibold capitalize ${tab === value ? "border-primary bg-primary text-white" : "border-outline"}`}>{value}</button>)}
          </nav>}
          {!workspace && search.get("plan") === "pro" && <p role="status">Create your shelter workspace first. We’ll take you to the Pro payment or pilot options next.</p>}
          {(!workspace || tab === "settings") && <form key={workspace?.id || "new"} className="space-y-4" onSubmit={save}>
            <p className="text-sm text-muted dark:text-slate-300">While Pro is active, your shelter name, description, and available listings are visible on your public profile.</p>
            <label className="block font-semibold">Shelter name<input className={field} name="name" defaultValue={workspace?.name} minLength={2} maxLength={100} required /></label>
            <label className="block font-semibold">Description<textarea className={field} name="description" defaultValue={workspace?.description} maxLength={500} rows={3} /></label>
            <label className="block font-semibold">শেল্টারের নাম (ঐচ্ছিক)<input className={field} name="nameBn" defaultValue={workspace?.nameBn} maxLength={100} /></label>
            <label className="block font-semibold">বাংলা পরিচিতি (ঐচ্ছিক)<textarea className={field} name="descriptionBn" defaultValue={workspace?.descriptionBn} maxLength={500} rows={3} /></label>
            <Button type="submit" className={primary} isLoading={busy === "save"} isDisabled={Boolean(busy)}>{workspace ? "Save profile" : "Create workspace"}</Button>
          </form>}
          {workspace && tab === "settings" && <form key={workspace.agreementTemplate?.version || "no-agreement"} className="space-y-3" onSubmit={(event) => {
            event.preventDefault();
            const text = new FormData(event.currentTarget).get("text");
            run("agreement", async () => {
              await shelterRequest("/agreement-template", { method: "put", data: { text } });
              await load();
              setNotice("Agreement settings saved.");
            });
          }}>
            <label className="block font-semibold">Adoption agreement<textarea className={field} name="text" rows={6} maxLength={8000}
              defaultValue={workspace.agreementTemplate?.text || ""} /></label>
            <p>Each newly approved adopter receives a copy of these terms to accept before handover. Leave blank to turn this off for future approvals.</p>
            <Button type="submit" className={primary} isDisabled={Boolean(busy)}>Save agreement</Button>
          </form>}
          {workspace && tab !== "settings" && (
            <section className="space-y-4 rounded-2xl border border-outline p-5 dark:border-slate-700">
              <h2 className="text-xl font-bold">{workspace.pro ? "Shelter Pro" : "Shelter Starter"}</h2>
              {search.get("billing") === "returned" && !workspace.pro &&
                <p role="status">Payment confirmation is pending. Refresh your plan shortly.</p>}
              {workspace.manualProUntil && workspace.pro && new Date(workspace.manualProUntil) > new Date() &&
                <p>Manual access through {new Date(workspace.manualProUntil).toLocaleDateString()}.</p>}
              {tab === "overview" && workspace.pro ? (
                <>
                  <Link className="font-semibold text-primary underline" to={`/shelter/${workspace.id}`}>Open your public shelter page</Link>
                  {stats && <dl className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:grid-cols-4">
                    {Object.entries({ available: "Available pets", adopted: "Adopted pets", pending: "Pending requests", received: "Total requests",
                      firstResponseHours: "Avg. first response (hours)", oldestPending: "Oldest waiting request (hours)", completedHandovers: "Completed handovers" }).map(([key, label]) =>
                      <div key={key} className="min-w-0 rounded-xl bg-surface p-3 text-ink dark:bg-slate-950 dark:text-slate-100">
                        <dt className="text-sm">{label}</dt>
                        <dd className="text-2xl font-bold">{stats[key] == null ? "—" : Math.round(stats[key] * 10) / 10}</dd>
                      </div>
                    )}
                  </dl>}
                  <Button variant="bordered" isDisabled={Boolean(busy)} onPress={() => run("export", async () => {
                    const token = await auth.currentUser?.getIdToken();
                    const { data: file } = await axiosSecure.get("/shelter-tools/" + workspace.id + "/export", {
                      responseType: "blob", headers: { Authorization: "Bearer " + token },
                    });
                    const url = URL.createObjectURL(file);
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = "pawadopt-applications.csv";
                    link.click();
                    setTimeout(() => URL.revokeObjectURL(url), 1000);
                  })}>Download applications CSV</Button>
                  <Button variant="bordered" onPress={() => setQuestions(questions ? null : workspace.applicationForm?.questions || [])}>{questions ? "Close application editor" : "Edit application questions"}</Button>
                  {questions && <form className="space-y-3" onSubmit={(event) => {
                    event.preventDefault();
                    run("form", async () => {
                      await shelterRequest("/application-form", { method: "put", data: { questions } });
                      await load();
                      setQuestions(null);
                      setNotice("Application questions saved.");
                    });
                  }}>
                    {questions.map((question, index) => <div className="space-y-2 rounded-xl border border-outline p-3 dark:border-slate-700" key={index}>
                      <label className="block">Question {index + 1}<input className={field} value={question.label} required maxLength={200}
                        onChange={(event) => setQuestions(questions.map((item, i) => i === index ? { ...item, label: event.target.value } : item))} /></label>
                      <label className="block"><input type="checkbox" checked={question.required} onChange={(event) =>
                        setQuestions(questions.map((item, i) => i === index ? { ...item, required: event.target.checked } : item))} /> Required answer</label>
                      <Button size="sm" type="button" variant="bordered" onPress={() => setQuestions(questions.filter((_, i) => i !== index))}>Remove</Button>
                    </div>)}
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" variant="bordered" isDisabled={questions.length >= 8} onPress={() => setQuestions([...questions, { label: "", required: true }])}>Add question</Button>
                      <Button type="submit" className={primary} isDisabled={Boolean(busy)}>Save questions</Button>
                    </div>
                  </form>}
                </>
              ) : tab === "overview" ? <p>Pro includes a public shelter page and adoption reports for approximately ৳2,368 BDT ($19 USD) per month.</p> :
                <p>Pro costs approximately ৳2,368 BDT per month and online checkout bills $19 USD. The final BDT amount may vary with the exchange rate. Manage renewal and cancellation from the billing portal when online checkout is enabled. A manual pilot request starts with a conversation before payment.</p>}
              {workspace.pilotRequested && !workspace.pro && <p>Your Pro pilot request has been submitted.</p>}
              {tab === "billing" && <div className="flex flex-wrap gap-3">
                {!workspace.pro && !subscriptionExists && data.checkoutEnabled &&
                  <Button className={primary} isDisabled={Boolean(busy)} onPress={() => billing("/checkout")}>Subscribe with Stripe</Button>}
                {data.checkoutEnabled && workspace.hasBillingAccount &&
                  <Button variant="bordered" isDisabled={Boolean(busy)} onPress={() => billing("/portal")}>Manage billing</Button>}
                {!workspace.pro && !subscriptionExists && !workspace.pilotRequested &&
                  <Button variant="bordered" isDisabled={Boolean(busy)} onPress={() => run("pilot", async () => {
                    await shelterRequest("/pilot", { method: "post" });
                    await load();
                  })}>Request a Pro pilot</Button>}
                <Button variant="light" isDisabled={Boolean(busy)} onPress={() => run("refresh", () => load())}>Refresh plan</Button>
              </div>}
            </section>
          )}
        </>
      ) : error ? <Button variant="bordered" isDisabled={Boolean(busy)} onPress={() => run("retry", () => load())}>Try again</Button>
        : <p role="status">Loading your workspace…</p>}
    </div>
  );
}
