export const applicationLabels = {
  pending: "Submitted", screening: "Screening", interview: "Meet & greet",
  approved: "Approved", adopted: "Adopted", rejected: "Closed", cancelled: "Withdrawn",
};

export const petLabels = {
  available: "Available", reserved: "Reserved", adopted: "Adopted", unavailable: "Unavailable",
};

export function petStatus(status) {
  return typeof status === "string" && Object.hasOwn(petLabels, status) ? status : "unavailable";
}
