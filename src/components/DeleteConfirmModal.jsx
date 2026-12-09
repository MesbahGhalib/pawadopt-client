import ModalFrame from "./ModalFrame";
import Button from "./Button";
import { AlertTriangle, Trash2 } from "lucide-react";

const DeleteConfirmModal = ({
  petName,
  deleting,
  onConfirm,
  onCancel,
  title = "Delete listing?",
  message = "Are you sure you want to remove",
  confirmLabel = "Delete",
  error,
}) => {

  return (
    <ModalFrame label={title} onClose={onCancel} busy={deleting} width="max-w-md"><div className="p-6 sm:p-8">
          {/* icon */}
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-950/30">
            <AlertTriangle className="h-7 w-7 text-red-500" />
          </div>

          {/* text */}
          <h2 className="font-heading text-2xl font-extrabold text-ink dark:text-white">
            {title}
          </h2>
          <p className="mt-2 text-muted dark:text-slate-300">
            {message}{" "}
            <span className="font-bold text-ink dark:text-white">{petName}</span>? This action
            cannot be undone.
          </p>

          {error && <p role="alert" className="mt-3 text-red-700 dark:text-red-200">{error}</p>}
          {/* buttons */}
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-end">
            <Button
              variant="bordered"
              isDisabled={deleting}
              onClick={onCancel}
              className="rounded-2xl border-outline font-bold text-muted"
            >
              Cancel
            </Button>
            <Button
              isLoading={deleting}
              onClick={onConfirm}
              className="rounded-2xl bg-red-700 font-bold text-white hover:bg-red-800"
            >
              {!deleting && <Trash2 className="h-4 w-4" />} {confirmLabel}
            </Button>
          </div>
    </div></ModalFrame>
  );
};

export default DeleteConfirmModal;
