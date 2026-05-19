// Updated index.js with router
import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App";
import reportWebVitals from "./reportWebVitals";

import { createBrowserRouter, RouterProvider, Navigate } from "react-router-dom";

// Public pages
import LoginPage from "./pages/Login";
import AboutUsPage from "./pages/Aboutus";
import ContactPage from "./pages/Contact";
import ProductPage from "./pages/Products";
import RegisterPage from "./pages/Register";
import ForgotPasswordPage from "./pages/ForgotPassword";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import CheckoutPage from "./pages/Checkout";
import PurchaseConfirmation from "./pages/PurchaseConfirmation";
import Purchased from "./pages/Purchased";

// User-facing agents page
import AgentsPage from "./pages/View_agents";

// Admin
import Admin from "./pages/Admin";
import ManageProducts from "./pages/Admin/Manage-products";
import ManageAgents from "./pages/Admin/Manage-agents";
import ManageUsers from "./pages/Admin/Manage-users";
import ManageFinances from "./pages/Admin/ManageFinances";
import AdminProfile from "./pages/Admin/AdminProfile";
import Profile from "./pages/Profile";
import ApproveProperties from "./pages/Admin/ApproveProperties"; // New import

// Agent
import AgentDashboard from "./pages/Agents/index";
import ProfilePage from "./pages/Agents/Profile";
import Leads from "./pages/Agents/leads";
import MyListings from "./pages/Agents/MyListings";
import AgentRequests from "./pages/Agents/AgentRequests";
import AddProperty from "./pages/Agents/AddProperty"; 

// Cart page
import Cart from "./pages/Cart";

// New pages
import FeedbackPage from "./pages/Admin/ViewFeedbackPage"; 
import PropertyViewPage from "./pages/Admin/PropertyView"; 
import ManagePayments from "./pages/Admin/ManagePayments"; 


// Define routes
const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
  },
  {
    path: "/purchase-confirmation",
    element: <PurchaseConfirmation />,
  },
  {
    path: "/forgot-password",
    element: <ForgotPasswordPage />,
  },
  {
    path: "/admin-profile",
    element: <AdminProfile />,
  },
  {
    path: "/manage-products",
    element: <ManageProducts />,
  },
  {
    path: "/manage-finances",
    element: <ManageFinances />,
  },
  {
    path: "/manage-agents",
    element: <ManageAgents />,
  },
  {
    path: "/manage-users",
    element: <ManageUsers />,
  },
  {
    path: "/profile",
    element: <Profile />,
  },
  {
    path: "/reset-password",
    element: <ResetPasswordPage />,
  },
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/agents",
    element: <AgentsPage />,
  },
  {
    path: "/admin",
    element: <Admin />,
  },
  {
    path: "/aboutus",
    element: <AboutUsPage />,
  },
  {
    path: "/contact",
    element: <ContactPage />,
  },
  {
    path: "/products",
    element: <ProductPage />,
  },
  {
    path: "/register",
    element: <RegisterPage />,
  },
  {
    path: "/cart",
    element: <Cart />,
  },
  {
    path: "/checkout",
    element: <CheckoutPage />, 
  },
  // Agent routes (with nested pages)
  {
    path: "/agent",
    element: <AgentDashboard />,
    children: [
      {
        index: true,
        element: <Navigate to="dashboard" replace />,
      },
      {
        path: "dashboard",
        element: null, 
      },
      { path: "my-listings", element: <MyListings /> },
      { path: "add-property", element: <AddProperty /> }, 
      { path: "requests", element: <AgentRequests /> },
      {
        path: "leads",
        element: <Leads />,
      },
      {
        path: "profile",
        element: <ProfilePage />,
      },
    ],
  },
  // New Admin pages
  {
    path: "/property-view",
    element: <PropertyViewPage />,
  },
  {
    path: "/feedback",
    element: <FeedbackPage />,
  },
  {
    path: "/purchased",
    element: <Purchased />, 
  },
  {
    path: "/manage-payments",
    element: <ManagePayments />,
  },
  {
    path: "/approve-properties",
    element: <ApproveProperties />,
  },
]);

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
);

reportWebVitals();