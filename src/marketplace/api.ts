import axios from "axios";
import axiosPublic from "../api/axiosPublic";
import axiosSecure from "../api/axiosSecure";

export interface Offer {
  _id: string;
  title: string;
  business: string;
  category: string;
  district: string;
  area: string;
  description: string;
  priceBdt: number;
  stock?: number;
  availableDates?: string[];
}

export interface OwnedOffer extends Offer {
  revision: number;
  state: "pending" | "published" | "rejected" | "paused";
  reviewNote?: string;
}

export interface ServiceRequest {
  _id: string;
  offerTitle: string;
  business: string;
  category: string;
  status: "requested" | "confirmed" | "declined" | "completed" | "cancelled";
  day?: string;
  endDay?: string;
  quantity?: number;
  note?: string;
  priceBdt: number;
  customerEmail?: string;
  providerEmail?: string;
  confirmation?: { quoteBdt: number; time?: string; day?: string; nextStep: string };
  proposedDay?: string;
  fulfilmentReference?: string;
}

type Draft = Omit<Offer, "_id">;
type RequestDraft = Pick<ServiceRequest, "day" | "endDay" | "quantity" | "note">;

export const catalog = async (filters: { category: string; district: string; page: number }, signal: AbortSignal) =>
  (await axiosPublic.get<{ categories: Record<string, string>; offers: Offer[]; hasMore: boolean }>("/marketplace/catalog", {
    params: { ...filters, category: filters.category || undefined }, signal,
  })).data;

export const marketplaceAccount = async (signal: AbortSignal) =>
  (await axiosSecure.get<{ ownOffers: OwnedOffer[]; sent: ServiceRequest[]; incoming: ServiceRequest[]; canReview: boolean }>(
    "/marketplace/me", { signal },
  )).data;

export const pendingReviews = async (signal: AbortSignal) =>
  (await axiosSecure.get<(Offer & { revision: number; providerEmail: string })[]>("/marketplace/review", { signal })).data;

export const requestService = (id: string, draft: RequestDraft) =>
  axiosSecure.post(`/marketplace/offers/${id}/requests`, draft);

export const saveOffer = (draft: Draft, id?: string) => id
  ? axiosSecure.put(`/marketplace/offers/${id}`, draft)
  : axiosSecure.post("/marketplace/offers", draft);

export const pauseOffer = (id: string) => axiosSecure.post(`/marketplace/offers/${id}/pause`);

export const decideRequest = (id: string, action: string, data?: object) => axiosSecure.patch(`/marketplace/requests/${id}/${action}`, data ?? {});

export const reviewOffer = (id: string, revision: number, decision: "publish" | "reject", note: string) =>
  axiosSecure.patch(`/marketplace/review/${id}`, { revision, decision, note });

export function apiMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<{ message?: string }>(error)) return error.response?.data?.message || fallback;
  return fallback;
}

export const formatBdt = (amount: number) => new Intl.NumberFormat("en-BD", {
  style: "currency", currency: "BDT", maximumFractionDigits: 0,
}).format(amount);
