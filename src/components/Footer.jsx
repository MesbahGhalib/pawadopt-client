import { ArrowRight, Facebook, Instagram, Mail, MapPin, PawPrint, Phone } from "lucide-react";
import { Link } from "react-router-dom";

const navigationGroups = [
  {
    title: "Explore",
    links: [
      { label: "All Pets", to: "/pets" },
      { label: "Pet Services", to: "/services" },
      { label: "Lost & Found", to: "/community" },
      { label: "For Shelters", to: "/for-shelters" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Help Center", to: "/help" },
      { label: "Privacy Information", to: "/privacy" },
      { label: "Platform Rules", to: "/terms" },
    ],
  },
];

const phone = "+880 1717 136 140";
const email = "mesbah.ghalib@gmail.com";
const socialLinks = [
  { label: "Facebook", href: "https://www.facebook.com/FreelancerMesbahGhalib/", icon: Facebook },
  { label: "Instagram", href: "https://www.instagram.com/mesbahghalib/", icon: Instagram },
];
const contactLink = "flex min-h-11 items-center gap-3 rounded-lg text-sm font-semibold text-white transition-colors hover:text-teal-200 focus-visible:outline-teal-200";
const contactIcon = "h-[18px] w-[18px] shrink-0 text-teal-300";

export default function Footer() {
  return (
    <footer className="border-t border-[#21383c] bg-[#101c25] text-slate-300">
      <div className="container-width">
        <div className="flex flex-col items-start gap-6 border-b border-white/15 py-8 sm:flex-row sm:items-center sm:justify-between sm:py-10">
          <div>
            <Link to="/" className="inline-flex items-center gap-3 rounded-xl text-white focus-visible:outline-teal-200" aria-label="PawAdopt home">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#22453f] text-teal-200 ring-1 ring-inset ring-white/15">
                <PawPrint className="h-[22px] w-[22px]" aria-hidden="true" />
              </span>
              <span className="font-heading text-[1.65rem] font-extrabold tracking-tight">PawAdopt</span>
            </Link>
            <p className="mt-3 max-w-md text-sm leading-6">
              Find a pet to adopt, connect with shelters, and discover pet care services across Bangladesh.
            </p>
          </div>
          <Link to="/pets" className="inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-3 rounded-xl bg-[#a9edd6] px-5 py-3 text-sm font-bold text-[#13332b] transition-colors hover:bg-[#caf7e7] focus-visible:outline-teal-200 sm:w-auto">
            Browse adoptable pets <ArrowRight className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-6 py-7 sm:py-9 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.55fr)] lg:gap-8">
          <nav className="grid grid-cols-2 gap-4 sm:gap-8" aria-label="Footer navigation">
            {navigationGroups.map(({ title, links }) => (
              <div key={title} className="min-w-0">
                <h2 className="font-heading text-sm font-bold text-white">{title}</h2>
                <ul className="mt-2">
                  {links.map(({ label, to }) => (
                    <li key={to}>
                      <Link to={to} className="inline-flex min-h-11 items-center rounded-sm py-2 text-sm leading-5 transition-colors hover:text-teal-200 hover:underline hover:underline-offset-4 focus-visible:outline-teal-200">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          <div className="min-w-0 rounded-2xl border border-white/15 bg-[#192933] px-4 py-4 sm:px-6">
            <h2 className="font-heading text-sm font-bold text-white">Contact</h2>
            <address className="mt-2 divide-y divide-white/10 not-italic">
              <a href={"tel:" + phone.replaceAll(" ", "")} className={contactLink}>
                <Phone className={contactIcon} aria-hidden="true" />
                <span className="tabular-nums">{phone}</span>
              </a>
              <a href={"mailto:" + email} className={contactLink}>
                <Mail className={contactIcon} aria-hidden="true" />
                <span className="min-w-0 [overflow-wrap:anywhere]">{email}</span>
              </a>
              <p className="flex min-h-11 items-center gap-3 text-sm">
                <MapPin className={contactIcon} aria-hidden="true" />
                Dhaka, Bangladesh
              </p>
            </address>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-white/15 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1 text-xs leading-5 text-slate-400">
            <p>&copy; {new Date().getFullYear()} PawAdopt. All rights reserved.</p>
            <p>Designed &amp; built by <span className="font-semibold text-slate-200">Mesbah Ghalib</span></p>
          </div>
          <div className="flex flex-wrap gap-2">
            {socialLinks.map(({ label, href, icon: Icon }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/15 px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-teal-300/60 hover:bg-white/5 hover:text-teal-200 focus-visible:outline-teal-200">
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
