import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    const titles = {
      "/": "Pet adoption in Bangladesh", "/pets": "Find a pet", "/services": "Pet services",
      "/community": "Lost, found & rescue", "/for-shelters": "Shelter plans",
      "/login": "Sign in", "/register": "Create account", "/help": "Help",
      "/privacy": "Privacy information", "/terms": "Platform rules",
      "/dashboard": "Dashboard", "/dashboard/workspace": "Shelter workspace", "/dashboard/team": "Shelter teams",
      "/dashboard/my-requests": "My adoption requests", "/dashboard/my-listings": "My listings",
      "/dashboard/add-pet": "Add a pet", "/dashboard/wishlist": "Saved pets",
      "/dashboard/marketplace": "Service requests", "/dashboard/notifications": "Notifications",
    };
    document.title = (titles[pathname] || (pathname.startsWith("/pets/") ? "Pet profile"
      : pathname.startsWith("/shelter/") ? "Shelter profile" : "Page not found")) + " | PawAdopt";
    document.getElementById("main-content")?.focus({ preventScroll: true });
  }, [pathname]);

  return null;
};

export default ScrollToTop;
