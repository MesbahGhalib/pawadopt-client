import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Bell, ClipboardList, Heart, House, ListPlus, PawPrint, Receipt, Store, Users } from "lucide-react";
import Navbar from "../components/Navbar";
import ScrollToTop from "../components/ScrollToTop";
import { useQuery } from "@tanstack/react-query";
import axiosSecure from "../api/axiosSecure";
import useAuth from "../hooks/useAuth";

const DashboardLayout = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const notifications = useQuery({
    queryKey: ["adoption-notifications", user?.uid], enabled: Boolean(user?.emailVerified), retry: false,
    refetchInterval: 60000,
    queryFn: async ({ signal }) => (await axiosSecure.get("/notifications", { signal })).data,
  });
  const unread = notifications.data?.filter(({ readAt }) => !readAt).length || 0;
  const menuItems = [
    { name: "Shelter Workspace", path: "/dashboard/workspace", icon: House },
    { name: "Shelter Teams", path: "/dashboard/team", icon: Users },
    { name: unread ? "Notifications (" + unread + " unread)" : "Notifications", path: "/dashboard/notifications", icon: Bell },
    { name: "Pet Services", path: "/dashboard/marketplace", icon: Store },
    { name: "My Requests", path: "/dashboard/my-requests", icon: ClipboardList },
    { name: "My Foster Expenses", path: "/dashboard/foster-expenses", icon: Receipt },
    { name: "Add Pet", path: "/dashboard/add-pet", icon: ListPlus },
    { name: "My Listings", path: "/dashboard/my-listings", icon: PawPrint },
    { name: "My Wishlist", path: "/dashboard/wishlist", icon: Heart },
  ];

  const menuClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold transition ${
      isActive
        ? "bg-primary text-white shadow-soft"
        : "text-slate-700 hover:bg-surface-low dark:text-slate-200 dark:hover:bg-slate-800"
    }`;

  return (
    <div className="min-h-screen bg-surface text-ink dark:bg-slate-950 dark:text-slate-100">
      <ScrollToTop />
      <Navbar />
      <div className="container-width grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 py-5 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-6 lg:py-8">
        <label className="grid min-w-0 gap-1.5 text-sm font-semibold lg:hidden">
          Dashboard section
          <select className="min-h-12 min-w-0 w-full rounded-xl border border-outline bg-white px-3 text-base dark:bg-slate-900" value={pathname}
            onChange={(event) => navigate(event.target.value)}>
            {!menuItems.some(({ path }) => path === pathname) && <option value={pathname} disabled>Select a section</option>}
            {menuItems.map(({ path, name }) => <option key={path} value={path}>{name}</option>)}
          </select>
        </label>
        {unread > 0 && pathname !== "/dashboard/notifications" && <NavLink to="/dashboard/notifications"
          className="inline-flex min-h-11 w-fit items-center gap-2 rounded-xl border border-outline px-3 text-sm font-semibold text-primary lg:hidden">
          <Bell className="h-4 w-4" aria-hidden="true" /> {unread} unread {unread === 1 ? "notification" : "notifications"}
        </NavLink>}
        <aside className="hidden h-fit rounded-3xl border border-outline bg-white p-4 shadow-soft dark:border-slate-800 dark:bg-slate-900 lg:block">
          <div className="mb-5 px-2">
            <p className="text-xs font-bold uppercase text-primary">Dashboard</p>
            <p className="font-heading text-2xl font-extrabold">Adoption Center</p>
          </div>

          <nav aria-label="Dashboard navigation" className="flex flex-col gap-2">
            {menuItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink key={item.name} to={item.path} className={menuClass} end>
                  <Icon className="h-4 w-4" /> {item.name}
                </NavLink>
              );
            })}
          </nav>
        </aside>

        <main id="main-content" tabIndex={-1} className="min-h-[65vh] min-w-0 break-words rounded-3xl border border-outline bg-white p-4 shadow-soft dark:border-slate-800 dark:bg-slate-900 sm:p-6 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
