import { createBrowserRouter } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import DashboardLayout from "../layouts/DashboardLayout";
import LoadingSpinner from "../components/LoadingSpinner";
import PrivateRoute from "./PrivateRoute";
import Home from "../pages/Home";
import NotFound from "../pages/NotFound";

const page = (load) => async () => ({ Component: (await load()).default });
const productInfo = page(() => import("../pages/ProductInfo"));

const router = createBrowserRouter([
  {
    path: "/",
    element: <MainLayout />,
    errorElement: <NotFound />,
    hydrateFallbackElement: <LoadingSpinner />,
    children: [
      {
        index: true,
        element: <Home />,
      },
      {
        path: "pets",
        lazy: page(() => import("../pages/AllPets")),
      },
      { path: "for-shelters", lazy: page(() => import("../pages/ShelterPricing")) },
      { path: "services", lazy: page(() => import("../marketplace/Marketplace")) },
      { path: "community", lazy: page(() => import("../marketplace/CommunityReports")) },
      { path: "help", lazy: productInfo },
      { path: "privacy", lazy: productInfo },
      { path: "terms", lazy: productInfo },
      { path: "shelter/:id", lazy: page(() => import("../pages/PublicShelter")) },
      {
        path: "pets/:id",
        lazy: page(() => import("../pages/PetDetails")),
      },
      {
        path: "login",
        lazy: page(() => import("../pages/Login")),
      },
      {
        path: "register",
        lazy: page(() => import("../pages/Register")),
      },
    ],
  },
  {
    path: "/dashboard",
    errorElement: <NotFound />,
    hydrateFallbackElement: <LoadingSpinner />,
    element: (
      <PrivateRoute>
        <DashboardLayout />
      </PrivateRoute>
    ),
    children: [
      {
        index: true,
        lazy: page(() => import("../pages/DashboardHome")),
      },
      { path: "workspace", lazy: page(() => import("../pages/ShelterDashboard")) },
      { path: "team", lazy: page(() => import("../pages/ShelterTeam")) },
      { path: "care-pack/:id", lazy: page(() => import("../pages/AdoptionCarePack")) },
      { path: "notifications", lazy: page(() => import("../adoption/Notifications")) },
      { path: "foster-expenses", lazy: page(() => import("../adoption/FosterExpenses")) },
      { path: "marketplace", lazy: page(() => import("../marketplace/MarketplaceDashboard")) },
      {
        path: "my-requests",
        lazy: page(() => import("../pages/MyRequests")),
      },
      {
        path: "add-pet",
        lazy: page(() => import("../pages/AddPet")),
      },
      {
        path: "my-listings",
        lazy: page(() => import("../pages/MyListings")),
      },
      {
        path: "wishlist",
        lazy: page(() => import("../pages/Wishlist")),
      },
    ],
  },
  {
    path: "*",
    element: <NotFound />,
  },
]);

export default router;
