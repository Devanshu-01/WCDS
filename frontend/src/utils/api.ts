import axios from "axios";

const AUTH_BASE = import.meta.env.VITE_AUTH_API_URL as string;

/** Pre-configured axios instance for the Auth API Gateway */
const api = axios.create({
  baseURL: AUTH_BASE,
  headers: { "Content-Type": "application/json" },
  timeout: 15_000,
});

export default api;
