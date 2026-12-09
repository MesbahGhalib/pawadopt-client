import { useQuery } from "@tanstack/react-query";
import { Navigate, useLocation } from "react-router-dom";
import axiosSecure from "../api/axiosSecure";
import useAuth from "../hooks/useAuth";
import LoadingSpinner from "../components/LoadingSpinner";

export default function DashboardHome() {
  const { user } = useAuth();
  const { search, hash } = useLocation();
  const billingReturn = new URLSearchParams(search).has("billing");
  const destination = useQuery({
    queryKey: ["dashboard-home", user?.uid],
    enabled: Boolean(user?.emailVerified && !billingReturn),
    retry: false,
    queryFn: async ({ signal }) => {
      const { data } = await axiosSecure.get("/shelters/teams", { signal });
      if (data.some(({ role }) => role === "owner")) return "/dashboard/workspace?tab=overview";
      if (data.length) return "/dashboard/team";
      const { data: market } = await axiosSecure.get("/marketplace/me", { signal });
      return market.ownOffers.length || market.canReview
        ? "/dashboard/marketplace?tab=provider" : "/dashboard/my-requests";
    },
  });
  if (billingReturn) return <Navigate to={"/dashboard/workspace" + search + hash} replace />;
  if (!user?.emailVerified) return <Navigate to="/dashboard/my-requests" replace />;
  if (destination.isPending) return <LoadingSpinner />;
  if (destination.isError) return <div className="space-y-3"><p role="alert">Could not load your dashboard.</p><button className="font-semibold text-primary underline" onClick={() => destination.refetch()}>Try again</button></div>;
  return <Navigate to={destination.data} replace />;
}
