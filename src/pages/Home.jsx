import Button from "../components/Button";
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  ClipboardCheck,
  HeartHandshake,
  Home as HomeIcon,
  PawPrint,
  Search,
  ShieldCheck,
  Stethoscope,
  X,
} from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosPublic from "../api/axiosPublic";
import LoadingSpinner from "../components/LoadingSpinner";
import PetCard from "../components/PetCard";
import SectionHeader from "../components/SectionHeader";
import ModalFrame from "../components/ModalFrame";

const Cal = lazy(() => import("@calcom/embed-react"));
const meetingEvent = "mesbah-ghalib-5tvod5/15min";

const Home = () => {
  const [bookingOpen, setBookingOpen] = useState(false);
  const [featuredPets, setFeaturedPets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadFeaturedPets = async () => {
      try {
        const { data } = await axiosPublic.get("/pets/featured");
        setFeaturedPets(data);
      } catch (err) {
        setError(err.response?.data?.message || "Featured pets could not be loaded right now.");
      } finally {
        setLoading(false);
      }
    };

    loadFeaturedPets();
  }, []);

  const whyAdopt = [
    {
      icon: HeartHandshake,
      title: "Give a second chance",
      text: "Every adoption opens space for another rescued pet to receive care, food, and safety.",
    },
    {
      icon: ShieldCheck,
      title: "Responsible matching",
      text: "Shelters and owners can review requests before approving the right forever home.",
    },
    {
      icon: HomeIcon,
      title: "Bring warmth home",
      text: "A pet can add steady companionship, daily joy, and a stronger family routine.",
    },
  ];

  const tips = [
    "Prepare a calm room before bringing your pet home.",
    "Keep vaccination records and vet contacts in one place.",
    "Introduce new food slowly over several days.",
    "Use a secure collar, leash, or carrier during pickup.",
  ];

  return (
    <div className="overflow-hidden bg-surface dark:bg-slate-950">
      <section className="relative">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(20,184,166,0.18),_transparent_34%),radial-gradient(circle_at_bottom_right,_rgba(253,118,26,0.14),_transparent_30%)]" />
        <div className="container-width relative grid items-center gap-7 py-8 lg:grid-cols-[1.02fr_0.98fr] lg:py-12">
          <div>
            <h1 className="font-heading text-4xl font-extrabold leading-[1.08] tracking-tight text-ink dark:text-white md:text-6xl">
              Find your next companion.
            </h1>

            <p className="mt-6 max-w-2xl text-lg leading-8 text-muted dark:text-slate-300">
              Browse adoptable pets in Bangladesh, apply to adopt, and track your application in one place.
            </p>

            <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:flex-wrap">
              <Button aria-haspopup="dialog" onPress={() => setBookingOpen(true)}
                className="h-14 rounded-full bg-primary px-8 text-base font-black text-white shadow-soft">
                <CalendarCheck className="h-5 w-5" aria-hidden="true" /> Book a meeting
              </Button>
              <Button as={Link} to="/pets" className="h-14 rounded-full bg-secondary px-8 text-base font-black text-white shadow-soft">
                Browse pets <ArrowRight className="h-5 w-5" />
              </Button>
              <Button
                as={Link}
                to="/for-shelters"
                variant="bordered"
                className="h-14 rounded-full border-primary px-8 text-base font-black text-primary"
              >
                For shelters
              </Button>
            </div>

          </div>

          {bookingOpen && <ModalFrame label="Book a meeting" onClose={() => setBookingOpen(false)} width="max-w-5xl">
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-outline bg-white px-4 py-2 dark:border-slate-700 dark:bg-slate-900">
              <h2 className="font-heading text-lg font-bold">Book a meeting</h2>
              <div className="flex items-center gap-2">
                <a className="text-sm font-semibold underline" href={"https://cal.com/" + meetingEvent} target="_blank" rel="noopener noreferrer">Open on Cal.com</a>
                <Button variant="light" aria-label="Close booking" onPress={() => setBookingOpen(false)}><X aria-hidden="true" size={20} /></Button>
              </div>
            </div>
            <Suspense fallback={<p className="p-4" role="status">Loading calendar…</p>}>
              <Cal namespace="pawadopt" calLink={meetingEvent} className="h-[min(72dvh,46rem)] w-full overflow-auto" />
            </Suspense>
          </ModalFrame>}
          <div className="relative">
            <div className="absolute -inset-3 rounded-[2rem] bg-primary/20 blur-2xl" />
            <div className="relative overflow-hidden rounded-[2rem] border-8 border-white bg-white shadow-soft dark:border-slate-900 dark:bg-slate-900">
              <img
                src="/images/banner-hero.webp"
                alt="Adoptable pets resting with their adopter"
                fetchPriority="high"
                className="h-48 w-full object-cover sm:h-64 lg:h-[360px]"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="container-width py-16">
        <div className="mb-10 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <SectionHeader
            eyebrow="Featured Pets"
            title="Meet pets ready for adoption"
            description="These pets are available now. Choose a profile, review details, and send an adoption request when you are ready."
          />
          <Button as={Link} to="/pets" variant="bordered" className="w-fit rounded-full border-primary px-6 font-bold text-primary">
            View All Pets <ArrowRight className="h-4 w-4" />
          </Button>
        </div>

        {loading && <LoadingSpinner />}

        {!loading && error && (
          <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-red-700">{error}</div>
        )}

        {!loading && !error && featuredPets.length === 0 && (
          <div className="rounded-3xl border border-dashed border-outline bg-white p-10 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <PawPrint className="mx-auto h-12 w-12 text-primary" />
            <h3 className="mt-4 font-heading text-2xl font-extrabold text-ink dark:text-white">No featured pets yet</h3>
            <p className="mx-auto mt-3 max-w-lg text-muted dark:text-slate-300">
              Once owners add available pets, the latest six profiles will appear here.
            </p>
          </div>
        )}

        {!loading && !error && featuredPets.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredPets.slice(0, 6).map((pet) => (
              <PetCard key={pet._id} pet={pet} />
            ))}
          </div>
        )}
      </section>

      <section className="bg-white py-16 dark:bg-slate-900">
        <div className="container-width">
          <SectionHeader
            centered
            eyebrow="Why Adopt"
            title="A kinder way to grow your family"
            description="Adoption is practical, compassionate, and life-changing when the process is transparent."
          />
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {whyAdopt.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-3xl border border-outline bg-surface p-6 motion-safe:transition-transform motion-safe:hover:-translate-y-1.5 dark:border-slate-800 dark:bg-slate-950"
                >
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-white">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-heading text-xl font-extrabold text-ink dark:text-white">{item.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-muted dark:text-slate-300">{item.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-surface-low py-16 dark:bg-slate-900/60">
        <div className="container-width grid gap-10 lg:grid-cols-2 lg:items-center">
          <div className="overflow-hidden rounded-[2rem] border-8 border-white shadow-soft dark:border-slate-900">
            <img
              src="/images/success-story.webp"
              loading="lazy"
              decoding="async"
              alt="Pet care supplies and calm indoor pet setup"
              className="h-[420px] w-full object-cover"
            />
          </div>
          <div>
            <SectionHeader
              eyebrow="Pet Care Tips"
              title="Start adoption day with a simple care plan"
              description="A little preparation keeps the first week calm for both adopter and pet."
            />
            <div className="mt-7 grid gap-3">
              {tips.map((tip) => (
                <div key={tip} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm dark:bg-slate-950">
                  <Stethoscope className="h-5 w-5 text-primary" />
                  <p className="font-semibold text-muted dark:text-slate-300">{tip}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="container-width grid gap-6 py-16 md:grid-cols-2">
        <div className="rounded-[2rem] bg-primary p-8 text-white shadow-soft">
          <CalendarCheck className="h-10 w-10" />
          <h2 className="mt-5 font-heading text-3xl font-extrabold">Adoption request timeline</h2>
          <p className="mt-4 leading-7 text-white/85">
            Send a pickup date and message, then track whether the owner approves or rejects your request.
          </p>
        </div>
        <div className="rounded-[2rem] bg-secondary p-8 text-white shadow-soft">
          <ShieldCheck className="h-10 w-10" />
          <h2 className="mt-5 font-heading text-3xl font-extrabold">Shelter and owner controls</h2>
          <p className="mt-4 leading-7 text-white/90">
            Owners can review all requests, approve one adopter, and keep adopted pets protected from future requests.
          </p>
        </div>
      </section>

      {/* How It Works — extra static section */}
      <section className="bg-white py-16 dark:bg-slate-900">
        <div className="container-width">
          <SectionHeader
            eyebrow="How It Works"
            title="Three steps to a new companion"
            description="Adopting a pet through PawAdopt is straightforward. Browse, request, and welcome your new family member home."
          />
          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {[
              {
                icon: Search,
                title: "Browse available pets",
                body: "Search and filter our listings by name, species, or adoption fee to find a pet that suits your home.",
              },
              {
                icon: ClipboardCheck,
                title: "Submit an adoption request",
                body: "Choose a pickup date, write a short message, and send your request directly to the pet owner or shelter.",
              },
              {
                icon: BadgeCheck,
                title: "Get approved and adopt",
                body: "The owner reviews your request and approves the best match. Once approved, coordinate pickup and bring your pet home.",
              },
            ].map(({ icon: Icon, title, body }) => (
              <div
                key={title}
                className="group relative overflow-hidden rounded-3xl border border-outline bg-surface p-7 shadow-sm transition duration-300 hover:border-primary/30 hover:bg-white hover:shadow-soft motion-safe:hover:-translate-y-1.5 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-primary/40 dark:hover:bg-slate-900"
              >
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-primary-soft to-secondary opacity-80" />
                <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15 transition duration-300 group-hover:bg-primary group-hover:text-white dark:bg-primary/15">
                  <Icon className="h-7 w-7" />
                </div>
                <h3 className="font-heading text-xl font-extrabold text-ink dark:text-white">{title}</h3>
                <p className="mt-3 text-sm leading-7 text-muted dark:text-slate-300">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
