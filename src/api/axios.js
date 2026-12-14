import axios from "axios";
import { readSessionToken } from "../context/session.js";

export function isSessionEndpoint(url = "") {
    return url === "/shorten" || url === "/links" || url.startsWith("/links/");
}

const api = axios.create({
    // Set in .env.development (dev) or the hosting dashboard (prod); see vite.config.js.
    timeout: 60000,
    baseURL: import.meta.env.VITE_API_BASE_URL,
});

api.interceptors.request.use((config) => {
    const token = readSessionToken();
    // Never silently create a guest link while an expired session is present.
    if (!token && localStorage.getItem("jwt_token") && isSessionEndpoint(config.url)) {
        throw new axios.AxiosError("session expired", "ERR_SESSION_EXPIRED", config);
    }
    if (token && isSessionEndpoint(config.url)) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export default api;
