import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUp, MessageCircle, PawPrint, RotateCcw, X } from "lucide-react";
import axiosPublic from "../api/axiosPublic";
import useAuth from "../hooks/useAuth";
import ModalFrame from "./ModalFrame";

const pages = {
  pets: ["/pets", "Browse pets"], services: ["/services", "Explore pet services"],
  community: ["/community", "Open community board"], plans: ["/for-shelters", "Compare shelter plans"],
  applications: ["/dashboard/my-requests", "My adoption requests"], workspace: ["/dashboard/workspace", "Shelter workspace"],
  help: ["/help", "Help center"], meeting: ["/", "Visit the homepage to book a meeting"],
};
const starters = ["How do I adopt a pet?", "What services does PawAdopt offer?", "নতুন বিড়ালের যত্ন কীভাবে নেব?"];
const iconButton = "grid size-10 shrink-0 place-items-center rounded-full hover:bg-white/15 focus-visible:outline focus-visible:outline-2";

function AssistantPanel() {
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState([]);
  const [question, setQuestion] = useState("");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const request = useRef(null);
  const log = useRef(null);
  const input = useRef(null);

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (open && log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [turns, question, open, error]);

  function clearChat() {
    request.current?.abort();
    request.current = null;
    setTurns([]); setQuestion(""); setDraft(""); setError(""); setBusy(false);
    input.current?.focus();
  }

  async function send(value) {
    const text = value.trim();
    if (!text || text.length > 1200 || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    const userTurn = { role: "user", text };
    const messages = [...turns.slice(-8).map(({ role, text }) => ({ role, text })), userTurn];
    setBusy(true); setQuestion(text); setError("");
    if (draft.trim() === text) setDraft("");
    try {
      const { data } = await axiosPublic.post("/assistant/chat", { messages }, { signal: controller.signal, timeout: 30000, withCredentials: false });
      if (typeof data?.reply !== "string" || !data.reply.trim()) throw new Error("Empty reply");
      if (request.current === controller) {
        setTurns((previous) => [...previous, userTurn, { role: "assistant", text: data.reply, destination: data.destination }]);
        setQuestion("");
      }
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure.response?.data?.message || "Couldn’t reach the assistant. Check your connection and try again.");
    } finally {
      if (request.current === controller) { request.current = null; setBusy(false); }
    }
  }

  const displayed = question ? [...turns, { role: "user", text: question }] : turns;
  return <>
    <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}
      className="fixed bottom-4 right-4 z-40 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#075849] px-4 font-semibold text-white shadow-lg ring-1 ring-white/30 hover:bg-[#064638] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 sm:bottom-6 sm:right-6">
      <MessageCircle size={19} aria-hidden="true" /> Ask PawAdopt
    </button>
    {open && <ModalFrame label="PawAdopt AI assistant" onClose={() => setOpen(false)} width="max-w-md" placement="assistant">
      <section className="flex h-[min(38rem,calc(100dvh-3rem))] min-h-0 flex-col">
        <header className="flex shrink-0 items-center gap-3 bg-[#104e42] px-4 py-3 text-white">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10"><PawPrint size={21} aria-hidden="true" /></span>
          <div className="min-w-0 flex-1"><h2 className="font-heading text-lg font-bold">PawAdopt assistant</h2><p className="text-xs text-teal-100">Pet care &amp; adoption support</p></div>
          {!!displayed.length && <button type="button" aria-label="Start a new chat" title="Start a new chat" onClick={clearChat} className={iconButton}><RotateCcw size={17} /></button>}
          <button type="button" aria-label="Close chat" onClick={() => setOpen(false)} className={iconButton}><X size={21} /></button>
        </header>
        <div ref={log} className="min-h-0 flex-1 overflow-auto overscroll-contain px-4 py-5">
          {!displayed.length && <div className="space-y-4">
            <h3 className="font-heading text-xl font-bold">What can I help you with?</h3>
            <p className="text-sm text-muted dark:text-slate-300">Ask in English, বাংলা or Banglish.</p>
            <div className="grid gap-2">{starters.map((text) => <button type="button" key={text} onClick={() => send(text)}
              className="flex items-center justify-between gap-2 rounded-xl border border-outline px-3 py-3 text-left text-sm font-semibold hover:bg-surface-low dark:border-slate-700 dark:hover:bg-slate-800">{text}<ArrowRight size={16} className="shrink-0" /></button>)}</div>
          </div>}
          <div role="log" aria-label="Conversation" aria-live="polite" className="space-y-4">
            {displayed.map((turn, i) => {
              const mine = turn.role === "user";
              const link = Object.hasOwn(pages, turn.destination) && pages[turn.destination];
              return <div key={i} className={mine ? "ml-auto w-fit max-w-[90%]" : "mr-auto max-w-[96%]"}>
                <p className={"mb-1 text-xs font-semibold text-muted dark:text-slate-300 " + (mine ? "text-right" : "")}>{mine ? "You" : "PawAdopt AI"}</p>
                <p dir="auto" className={"whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed " +
                  (mine ? "bg-[#075849] text-white" : "bg-surface-low dark:bg-slate-800")}>{turn.text}</p>
                {link && <a href={link[0]} className="mt-1 inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-primary underline dark:text-teal-300">{link[1]} <ArrowRight size={14} /></a>}
              </div>;
            })}
          </div>
          {busy && <p role="status" className="mt-3 text-sm text-muted">Writing a reply…</p>}
          {error && <div className="mt-3 text-sm"><p role="alert">{error}</p><button type="button" onClick={() => send(question)} className="mt-1 min-h-10 font-semibold underline">Try again</button></div>}
        </div>
        <form className="shrink-0 border-t border-outline px-3 py-3 dark:border-slate-700" onSubmit={(event) => { event.preventDefault(); send(draft); }}>
          <div className="flex items-end gap-2 rounded-2xl border border-outline bg-surface-low p-2 focus-within:ring-2 focus-within:ring-primary dark:border-slate-700 dark:bg-slate-950">
            <textarea ref={input} aria-label="Your question" placeholder="Ask about pets or PawAdopt…" rows={2} maxLength={1200} value={draft}
              onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); send(draft); }
              }} className="min-w-0 flex-1 resize-none bg-transparent px-2 py-1 text-base outline-none" />
            <button type="submit" disabled={busy || !draft.trim()} aria-label="Send question" className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#075849] text-white disabled:opacity-45"><ArrowUp size={20} /></button>
          </div>
          <p className="mt-2 text-xs text-muted dark:text-slate-300">AI replies via Google Gemini. Leave out personal details.</p>
        </form>
      </section>
    </ModalFrame>}
  </>;
}

export default function PetAssistant() {
  const { user } = useAuth();
  return <AssistantPanel key={user?.uid || "visitor"} />;
}
