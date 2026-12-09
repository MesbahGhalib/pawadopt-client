import { useEffect, useRef, useState } from "react";
import Button from "./Button";
import { LayoutDashboard, LogOut, Menu, PawPrint, X } from "lucide-react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import ThemeToggle from "./ThemeToggle";
import useAuth from "../hooks/useAuth";

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const account = useRef(null);
  const accountButton = useRef(null);
  const mobileButton = useRef(null);
  const { user, logOut, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const publicNavItems = [
    { name: "Home", path: "/" },
    { name: "All Pets", path: "/pets" },
    { name: "Pet Services", path: "/services" },
    { name: "Lost & Found", path: "/community" },
    { name: "For Shelters", path: "/for-shelters" },
  ];

  const navItems = publicNavItems;

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setIsMenuOpen(false);
    setAccountOpen(false);
  }, [location.key]);

  useEffect(() => {
    const closeOutside = (event) => {
      if (!account.current?.contains(event.target)) setAccountOpen(false);
    };
    const closeWithEscape = (event) => {
      if (event.key !== "Escape") return;
      if (accountOpen) {
        setAccountOpen(false);
        accountButton.current?.focus();
      } else if (isMenuOpen) {
        setIsMenuOpen(false);
        mobileButton.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeWithEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeWithEscape);
    };
  }, [accountOpen, isMenuOpen]);

  const handleLogOut = async () => {
    try {
      setIsMenuOpen(false);
      await logOut();
      toast.success("Logged out successfully");
      navigate("/");
    } catch (error) {
      toast.error(error.message || "Logout failed");
    }
  };

  const linkClass = ({ isActive }) =>
    `text-sm font-semibold transition-colors ${
      isActive
        ? "text-primary"
        : "text-slate-700 hover:text-primary dark:text-slate-200 dark:hover:text-primary-soft"
    }`;

  return (
    <nav aria-label="Main navigation"
      className={`sticky top-0 z-50 border-b transition-all duration-300 ${
        scrolled
          ? "border-white/60 bg-white/75 py-2 shadow-sm backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/80"
          : "border-transparent bg-surface py-3 dark:bg-slate-950"
      }`}
    >
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:p-3 focus:text-ink">Skip to content</a>
      <div className="container-width flex min-h-16 items-center justify-between gap-4">
        <Link to="/" onClick={() => setIsMenuOpen(false)} className="flex items-center gap-2 group">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-white transition-transform group-hover:rotate-6">
            <PawPrint className="h-5 w-5" />
          </span>
          <span className="font-heading text-2xl font-extrabold text-ink dark:text-white">PawAdopt</span>
        </Link>

        <div className="hidden items-center gap-6 lg:flex">
          {navItems.map((item) => (
            <NavLink key={item.name} to={item.path} className={linkClass}>
              {item.name}
            </NavLink>
          ))}
        </div>

        <div className="hidden items-center gap-3 lg:flex">
          <ThemeToggle />

          {!loading && !user && (
            <Button as={Link} to="/login" className="rounded-full bg-primary px-7 font-bold text-white">
              Login
            </Button>
          )}

          {!loading && user && (
            <div ref={account} className="relative" onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setAccountOpen(false);
            }}>
              <button ref={accountButton} type="button" aria-label="Account menu" aria-expanded={accountOpen} aria-controls="account-navigation"
                onClick={() => setAccountOpen(!accountOpen)}
                className="flex min-h-11 items-center gap-3 rounded-full border border-transparent px-2 transition hover:border-outline hover:bg-white dark:hover:border-slate-700 dark:hover:bg-slate-900">
                <span aria-hidden="true" className="relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-primary text-xs font-extrabold text-white ring-2 ring-primary/10">
                  {(user.displayName || user.email || "P").charAt(0).toUpperCase()}
                  {user.photoURL && <img src={user.photoURL} alt="" className="absolute inset-0 size-full object-cover" onError={(event) => { event.currentTarget.hidden = true; }} />}
                </span>
                <div className="hidden max-w-32 text-left lg:block">
                  <p className="truncate text-sm font-bold text-ink dark:text-white">
                    {user.displayName || "PawAdopt User"}
                  </p>
                  <p className="truncate text-xs text-muted dark:text-slate-400">{user.email}</p>
                </div>
              </button>

              <div id="account-navigation" hidden={!accountOpen} className="absolute right-0 top-full mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900">
                <Link
                  to="/dashboard"
                  className="flex items-center gap-3 px-4 py-3 text-sm font-semibold hover:bg-surface-low dark:hover:bg-slate-800"
                >
                  <LayoutDashboard className="h-4 w-4" /> Dashboard
                </Link>
                <Link to="/dashboard/notifications" className="block px-4 py-3 text-sm font-semibold hover:bg-surface-low dark:hover:bg-slate-800">Notifications</Link>
                <button
                  onClick={handleLogOut}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/30"
                >
                  <LogOut className="h-4 w-4" /> Logout
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle />
          <button
            ref={mobileButton}
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-outline bg-white dark:border-slate-700 dark:bg-slate-900"
            aria-label="Toggle menu"
            aria-expanded={isMenuOpen}
            aria-controls="mobile-navigation"
          >
            {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

        <div id="mobile-navigation" hidden={!isMenuOpen} className="max-h-[calc(100dvh-90px)] overflow-y-auto border-t border-outline bg-white px-5 py-4 lg:hidden dark:border-slate-800 dark:bg-slate-950">
          <div className="flex flex-col gap-2">
            {navItems.map((item) => (
              <NavLink
                key={item.name}
                to={item.path}
                onClick={() => setIsMenuOpen(false)}
                className="rounded-xl px-4 py-3 text-sm font-semibold hover:bg-surface-low dark:hover:bg-slate-900"
              >
                {item.name}
              </NavLink>
            ))}

            {!loading && !user && (
              <Button
                as={Link}
                to="/login"
                onClick={() => setIsMenuOpen(false)}
                className="mt-2 rounded-xl bg-primary font-bold text-white"
              >
                Login
              </Button>
            )}

            {!loading && user && (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setIsMenuOpen(false)}
                  className="mt-2 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold hover:bg-surface-low dark:hover:bg-slate-900"
                >
                  <LayoutDashboard className="h-4 w-4" /> Dashboard
                </Link>
                <button
                  onClick={handleLogOut}
                  className="rounded-xl px-4 py-3 text-left text-sm font-semibold text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/30"
                >
                  Logout
                </button>
              </>
            )}

            {loading && (
              <div className="rounded-xl px-4 py-3 text-sm font-semibold text-muted dark:text-slate-300">
                Checking session...
              </div>
            )}
          </div>
        </div>
    </nav>
  );
};

export default Navbar;
