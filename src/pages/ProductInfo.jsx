import { Link, useLocation } from "react-router-dom";

const content = {
  "/help": {
    title: "PawAdopt help",
    items: [
      ["Adoption", "Open My Requests to see your application status, meeting details and the shelter contact when available.", "/dashboard/my-requests"],
      ["Pet services", "A service request asks the provider to confirm availability, cost and the next step. Check your request dashboard for the details.", "/dashboard/marketplace?tab=sent"],
      ["Shelter plans", "Open your workspace billing section to see the available upgrade, pilot or cancellation options.", "/dashboard/workspace?tab=billing"],
      ["Lost, found & rescue", "Use the community board to post a report or send a private tip. Community reports are reviewed before publication and do not dispatch emergency assistance.", "/community"],
    ],
  },
  "/privacy": {
    title: "Privacy information",
    items: [
      ["Adoption applications", "The shelter or listing owner handling your application can see your answers and contact information. Staff notes stay in the team's workspace."],
      ["Service requests", "Your account email is shared with the provider when you send a request. The public service catalog does not display customer emails."],
      ["AI assistant", "When you send a question, PawAdopt sends it and recent chat messages to Google Gemini. Google may use free-tier requests to improve its products. Leave out passwords, personal contact details and private application information. Start a new chat to clear the conversation from this page."],
      ["Community reports", "Approved report details are public. Tips and their senders' email addresses are shown to the report owner. Keep home addresses and private contact details out of public descriptions."],
    ],
  },
  "/terms": {
    title: "Platform rules",
    items: [
      ["Listings and reports", "Publish accurate information and photos you have permission to use. Service listings and community reports are subject to review."],
      ["Adoption decisions", "Approval reserves the pet. The shelter or listing owner coordinates the handover separately."],
      ["Service and supply requests", "Providers confirm the timing, price and fulfilment. Requests through the services marketplace do not take payment."],
      ["Shelter Pro", "Review the plan price and terms at checkout, or confirm the terms with the team before accepting a manual pilot.", "/for-shelters"],
    ],
  },
};

export default function ProductInfo() {
  const { pathname } = useLocation();
  const { title, items } = content[pathname];
  return <article className="container-width max-w-3xl space-y-6 py-10">
    <h1 className="font-heading text-4xl font-extrabold">{title}</h1>
    {items.map(([heading, copy, path]) => <section key={heading} className="space-y-2 rounded-2xl border border-outline bg-white p-5 dark:bg-slate-900">
      <h2 className="text-xl font-bold">{heading}</h2><p>{copy}</p>
      {path && <Link className="inline-flex min-h-11 items-center font-semibold text-primary underline" to={path}>Open {heading.toLowerCase()}</Link>}
    </section>)}
    <p>Need help with an account or listing? <a className="font-semibold text-primary underline" href="mailto:mesbah.ghalib@gmail.com">Contact PawAdopt support</a>.</p>
  </article>;
}
