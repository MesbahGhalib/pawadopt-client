export const cardAction =
  "inline-flex min-h-12 items-center justify-center gap-2.5 rounded-xl border px-4 py-3 text-center text-sm font-semibold leading-5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none";

export const primaryCardAction =
  cardAction + " border-primary bg-primary text-white hover:border-[#00594f] hover:bg-[#00594f] active:bg-[#00483f] dark:border-teal-300 dark:bg-teal-300 dark:text-teal-950 dark:hover:bg-teal-200 dark:focus-visible:outline-teal-300";

export const secondaryCardAction =
  cardAction + " border-[#cbdcd7] bg-white text-[#164a41] hover:border-primary hover:bg-[#edf7f3] active:bg-[#dff0e9] dark:border-slate-600 dark:bg-slate-900 dark:text-teal-200 dark:hover:border-teal-300 dark:hover:bg-slate-800 dark:focus-visible:outline-teal-300";
