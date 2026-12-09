import axios from "axios";
import { auth } from "../firebase/firebase.config";

const axiosSecure = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000",
  withCredentials: true,
});

axiosSecure.interceptors.request.use(async (config) => {
  if (!config.headers.has("Authorization") && auth.currentUser) {
    config.headers.set("Authorization", `Bearer ${await auth.currentUser.getIdToken()}`);
  }
  return config;
});

export default axiosSecure;
