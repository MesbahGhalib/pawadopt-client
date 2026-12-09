import { useState } from "react";
import Button from "./Button";
import { Badge, PetStatusBadge } from "./Badge";
import { Heart, HeartHandshake, MapPin, PawPrint } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import useAuth from "../hooks/useAuth";
import axiosSecure from "../api/axiosSecure";
import useSavedPets, { savedKey } from "../hooks/useSavedPets";
import { petLabels, petStatus } from "../utils/statusLabels";

const PetCard = ({ pet, showAdopt = false }) => {
  const {
    _id,
    petName,
    species,
    breed,
    age,
    gender,
    imageUrl,
    location,
    adoptionFee,
    status,
  } = pet;

  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const from = useLocation();
  const client = useQueryClient();
  const saved = useSavedPets();
  const wishlisted = saved.data?.some((item) => item.petId === _id) ?? false;
  const petPath = "/pets/" + _id;
  const state = petStatus(status);
  const [wishing, setWishing] = useState(false);

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (authLoading) {
      toast("Checking your session. Please try again in a moment.");
      return;
    }

    if (!user) {
      toast("Login to save to wishlist");
      navigate("/login", { state: { from } });
      return;
    }
    if (wishing) return;
    setWishing(true);
    try {
      if (wishlisted) await axiosSecure.delete("/wishlists/" + _id);
      else await axiosSecure.post("/wishlists", { petId: _id });
      await client.invalidateQueries({ queryKey: savedKey(user.uid) });
      toast.success(wishlisted ? "Removed from wishlist" : `${petName} saved to wishlist`);
    } catch (err) {
      if (err.response?.status === 409) {
        await client.invalidateQueries({ queryKey: savedKey(user.uid) });
      } else {
        toast.error("Could not update your wishlist");
      }
    } finally {
      setWishing(false);
    }
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-outline bg-white shadow-sm transition duration-300 hover:-translate-y-2 hover:shadow-soft dark:border-slate-800 dark:bg-slate-900">
      <div className="relative aspect-[4/3] overflow-hidden bg-surface-low">
        <img
          src={imageUrl || "/images/pet-placeholder.webp"}
          alt={petName}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
        />
        <div className="absolute left-4 right-16 top-4 flex flex-wrap gap-2">
          {species && <Badge tone="species">{species}</Badge>}
          <PetStatusBadge status={state} />
        </div>

        <button
          onClick={handleWishlist}
          disabled={wishing || (Boolean(user) && saved.isPending)}
          aria-label={wishlisted ? "Remove " + petName + " from wishlist" : "Save " + petName + " to wishlist"}
          aria-pressed={wishlisted}
          className={`absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full shadow-md transition-all duration-200 ${
            wishlisted
              ? "bg-red-500 text-white"
              : "bg-white/90 text-slate-400 hover:bg-red-50 hover:text-red-500 dark:bg-slate-900/80 dark:text-slate-300"
          }`}
        >
          <Heart className={`h-4 w-4 ${wishlisted ? "fill-current" : ""}`} />
        </button>
      </div>

      <div className="flex grow flex-col p-5">
        <div className="mb-4">
          <h3 className="font-heading text-xl font-extrabold text-ink transition group-hover:text-primary dark:text-white">
            {petName}
          </h3>
          <p className="mt-1 text-sm font-medium text-muted dark:text-slate-300">
            {breed} {age ? `. ${age}` : ""} {gender ? `. ${gender}` : ""}
          </p>
        </div>

        <div className="mb-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <p className="flex items-center gap-2 text-sm text-muted dark:text-slate-300">
            <MapPin className="h-4 w-4 text-primary" />
            {location || "Bangladesh"}
          </p>
          <p className="font-black text-secondary">Tk {adoptionFee || 0}</p>
        </div>

        <div className={`mt-auto grid gap-3 ${showAdopt ? "sm:grid-cols-2" : ""}`}>
          <Button
            as={Link}
            to={petPath}
            className="rounded-full border border-primary bg-white font-bold text-primary hover:bg-primary hover:text-white dark:bg-slate-900"
            variant="bordered"
          >
            <PawPrint className="h-4 w-4" /> View profile
          </Button>

          {showAdopt && (
            state !== "available" ? (
              <div className="flex items-center justify-center rounded-full bg-amber-100 px-4 py-2 text-sm font-bold text-amber-700 dark:bg-amber-950/30 dark:text-amber-400">
                {state === "reserved" ? "Handover pending" : petLabels[state]}
              </div>
            ) : (
              <Button
                as={Link}
                to={petPath + "?apply=1"}
                className="rounded-full bg-secondary font-bold text-white"
              >
                <HeartHandshake className="h-4 w-4" /> Apply to adopt
              </Button>
            )
          )}
        </div>
      </div>
    </article>
  );
};

export default PetCard;
