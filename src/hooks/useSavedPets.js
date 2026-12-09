import { useQuery } from "@tanstack/react-query";
import axiosSecure from "../api/axiosSecure";
import useAuth from "./useAuth";

export const savedKey = (uid) => ["saved-pets", uid];

export default function useSavedPets() {
  const { user } = useAuth();
  return useQuery({
    queryKey: savedKey(user?.uid),
    enabled: Boolean(user?.uid),
    staleTime: 30000,
    queryFn: async ({ signal }) => (await axiosSecure.get("/wishlists", { signal })).data,
  });
}
