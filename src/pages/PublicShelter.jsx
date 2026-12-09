import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axiosPublic from "../api/axiosPublic";
import PetCard from "../components/PetCard";
import WhatsAppShare from "../components/WhatsAppShare";

export default function PublicShelter() {
  const { id } = useParams();
  const [result, setResult] = useState(null);
  const [bangla, setBangla] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    axiosPublic.get(`/shelters/public/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then(({ data }) => setResult({ id, data }))
      .catch((error) => {
        if (error.code !== "ERR_CANCELED") setResult({ id, missing: error.response?.status === 404 });
      });
    return () => controller.abort();
  }, [id]);

  const shelter = result?.id === id ? result : null;
  return (
    <section className="container-width py-12">
      {!shelter ? <p role="status">Loading shelter…</p> : shelter.data ? (
        <>
          <header className="mb-8 max-w-2xl">
            {(shelter.data.nameBn || shelter.data.descriptionBn) && <button className="mb-3 rounded-lg border border-outline px-3 py-2" onClick={() => setBangla(!bangla)}>{bangla ? "English" : "বাংলা"}</button>}
            <h1 lang={bangla && shelter.data.nameBn ? "bn" : "en"} className="font-heading text-4xl font-extrabold">{bangla && shelter.data.nameBn || shelter.data.name}</h1>
            <p lang={bangla && shelter.data.descriptionBn ? "bn" : "en"} className="mt-3 whitespace-pre-wrap">{bangla && shelter.data.descriptionBn || shelter.data.description}</p>
            <div className="mt-4"><WhatsAppShare name={shelter.data.name} banglaName={shelter.data.nameBn}
              path={"/shelter/" + encodeURIComponent(id)} shelter /></div>
          </header>
          <h2 className="mb-4 text-xl font-bold">{bangla ? "দত্তকের জন্য অপেক্ষায়" : "Available pets"}</h2>
          {shelter.data.pets.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {shelter.data.pets.map((pet) => <PetCard key={pet._id} pet={pet} />)}
            </div>
          ) : <p>{bangla ? "এই মুহূর্তে দত্তকের জন্য কোনো প্রাণী তালিকাভুক্ত নেই।" : "This shelter has no available pets listed right now."}</p>}
        </>
      ) : (
        <div className="space-y-3">
          <h1 className="text-2xl font-bold">{shelter.missing ? "Shelter page unavailable" : "Could not load this shelter"}</h1>
          <Link to="/pets" className="font-bold text-primary underline">Browse adoptable pets</Link>
        </div>
      )}
    </section>
  );
}
