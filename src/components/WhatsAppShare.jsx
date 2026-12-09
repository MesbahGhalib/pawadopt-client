import { secondaryCardAction } from "./cardActions";

export default function WhatsAppShare({ name, banglaName, path, shelter = false }) {
  const url = new URL(path, window.location.origin).href;
  const english = shelter ? `See adoptable pets from ${name} on PawAdopt:\n${url}`
    : `Meet ${name} on PawAdopt. View the pet and apply to adopt:\n${url}`;
  const bangla = shelter ? `PawAdopt-এ ${banglaName || name}-এর দত্তকযোগ্য পোষ্যদের দেখুন:\n${url}`
    : `PawAdopt-এ ${name}-কে দেখুন এবং দত্তক নিতে আবেদন করুন:\n${url}`;
  return <div className="flex flex-wrap gap-2">
    {[[english, "WhatsApp · English", "en"], [bangla, "WhatsApp · বাংলা", "bn"]].map(([message, label, lang]) =>
      <a key={lang} className={secondaryCardAction} lang={lang}
        href={"https://wa.me/?text=" + encodeURIComponent(message)} target="_blank" rel="noopener noreferrer">{label}</a>)}
  </div>;
}
