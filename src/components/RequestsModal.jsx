import ModalFrame from "./ModalFrame";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "./Button";
import { ApplicationStatusBadge } from "./Badge";
import { CalendarDays, Check, Loader2, PawPrint, Users, X, XCircle } from "lucide-react";
import toast from "react-hot-toast";

const RequestsModal = ({ pet, onClose, axiosSecure, onPetAdopted }) => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionId, setActionId] = useState(null); // id currently being approved/rejected


  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await axiosSecure.get(`/pets/${pet._id}/requests`);
      setRequests(data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load adoption requests.");
    } finally {
      setLoading(false);
    }
  }, [axiosSecure, pet._id]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);


  const handleDecision = async (requestId, action, data = {}) => {
    setActionId(requestId);
    try {
      await axiosSecure.patch(`/adoption-requests/${requestId}/${action}`,
        action === "handover" ? { handoffConfirmed: true, careInstructionsShared: true } : data);
      await fetchRequests();
      if (action === "approve") onPetAdopted?.(pet._id, "reserved");
      if (action === "handover") onPetAdopted?.(pet._id, "adopted");
      if (action === "reject" && requests.find(({ _id }) => _id === requestId)?.status === "approved") onPetAdopted?.(pet._id, "available");

      toast.success(action === "approve" ? "Request approved and pet reserved." : action === "handover" ? "Adoption completed." : "Request rejected.");
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${action} request`);
    } finally {
      setActionId(null);
    }
  };




  return (
    <ModalFrame label="Adoption requests" onClose={onClose} busy={Boolean(actionId)} width="max-w-2xl">
          {/* header */}
          <div className="flex items-center justify-between border-b border-outline p-6 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-white">
                <Users className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-heading text-xl font-extrabold text-ink dark:text-white">
                  Adoption Requests
                </h2>
                <p className="text-sm text-muted dark:text-slate-400">
                  {pet.petName}
                </p>
              </div>
            </div>
            <button
              aria-label="Close adoption requests"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition hover:bg-surface-low hover:text-ink dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* body */}
          <div className="overflow-y-auto p-6">
            {/* loading */}
            {loading && (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            )}

            {/* error */}
            {!loading && error && (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                {error}
              </div>
            )}

            {/* empty */}
            {!loading && !error && requests.length === 0 && (
              <div className="py-12 text-center">
                <PawPrint className="mx-auto h-12 w-12 text-primary/40" />
                <p className="mt-3 font-heading text-lg font-bold text-ink dark:text-white">
                  No requests yet
                </p>
                <p className="mt-1 text-sm text-muted dark:text-slate-400">
                  No one has sent an adoption request for {pet.petName} yet.
                </p>
              </div>
            )}

            {/* request list */}
            {!loading && !error && requests.length > 0 && (
              <div className="flex flex-col gap-4">
                {requests.map((req) => (
                  <RequestRow
                    key={req._id}
                    request={req}
                    workspaceId={pet.workspaceId}
                    isActing={actionId === req._id}
                    onDecision={handleDecision}
                  />
                ))}
              </div>
            )}
          </div>
    </ModalFrame>
  );
};


const RequestRow = ({ request, workspaceId, isActing, onDecision }) => {
  const [rejecting, setRejecting] = useState(false);
  const { _id, requesterName, requesterEmail, pickupDate, status } = request;
  const isPending = ["pending", "screening", "interview"].includes(status);

  return (
    <div className="rounded-2xl border border-outline bg-surface p-4 dark:border-slate-800 dark:bg-slate-950">
      {/* requester info */}
      <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold text-ink dark:text-white">
            {requesterName || "—"}
          </p>
          <p className="text-sm text-muted dark:text-slate-400">{requesterEmail}</p>
        </div>
        <ApplicationStatusBadge status={status} />
      </div>

      {/* pickup date */}
      <p className="mb-3 flex items-center gap-1.5 text-sm text-muted dark:text-slate-400">
        <CalendarDays className="h-4 w-4 text-primary" />
        Pickup: {pickupDate ? new Date(pickupDate).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
      </p>

      {/* approve / reject buttons — only for pending */}
      {isPending && (
        <div className="flex gap-2">
          <Button
            size="sm"
            isLoading={isActing}
            onClick={() => onDecision(_id, "approve")}
            className="rounded-xl bg-emerald-500 font-bold text-white hover:bg-emerald-600"
          >
            {!isActing && <Check className="h-4 w-4" />} Approve
          </Button>
          <Button
            size="sm"
            isLoading={isActing}
            onClick={() => setRejecting(true)}
            className="rounded-xl bg-red-50 font-bold text-red-600 hover:bg-red-100 dark:bg-red-950/30 dark:text-red-400"
            variant="flat"
          >
            {!isActing && <XCircle className="h-4 w-4" />} Reject
          </Button>
        </div>
      )}
      {status === "approved" && <div className="flex flex-wrap gap-2">
        {workspaceId ? <Button size="sm" as={Link}
          to={"/dashboard/team?" + new URLSearchParams({ workspace: workspaceId, application: _id })}>Open shelter handover</Button>
          : <Button size="sm" isDisabled={isActing} onPress={() => {
          if (window.confirm("Confirm the pet has been handed over and care instructions have been shared.")) onDecision(_id, "handover");
        }}>Complete handover</Button>}
        <Button size="sm" isDisabled={isActing} onPress={() => setRejecting(true)}>Release reservation</Button>
      </div>}
      {status === "adopted" && workspaceId && <Button size="sm" as={Link}
        to={"/dashboard/team?" + new URLSearchParams({ workspace: workspaceId, application: _id })}>Open care pack and check-ins</Button>}
      {rejecting && <form className="mt-3 space-y-2" onSubmit={(event) => {
        event.preventDefault();
        onDecision(_id, "reject", { reason: new FormData(event.currentTarget).get("reason") });
      }}>
        <label className="grid gap-1">Reason to share with the adopter<textarea name="reason" required maxLength={500} className="w-full rounded-xl border border-outline bg-transparent p-2" /></label>
        <Button type="submit" isDisabled={isActing} className="rounded-xl bg-red-700 text-white">Confirm {status === "approved" ? "release" : "rejection"}</Button>
        <Button type="button" onPress={() => setRejecting(false)}>Go back</Button>
      </form>}
    </div>
  );
};

export default RequestsModal;
