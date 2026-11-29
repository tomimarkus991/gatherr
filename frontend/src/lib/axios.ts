import axios from "axios";
import { getToken, setToken } from "./authToken";

const baseURL =
	import.meta.env.VITE_ENABLE_MOCK === "true" ? "/api/v1" : import.meta.env.VITE_API_URL;

export const GatherrApiClient = axios.create({
	baseURL,
	headers: {
		"Content-Type": "application/json",
	},
});

GatherrApiClient.interceptors.request.use(config => {
	const token = getToken();
	// The API rejects a stale token even on public routes, so login never sends one.
	if (token && config.url !== "/auth/google") config.headers.Authorization = `Bearer ${token}`;
	return config;
});

// An expired or foreign token gets 401 everywhere; drop it so the user is signed out, not stuck.
GatherrApiClient.interceptors.response.use(undefined, error => {
	if (
		axios.isAxiosError(error) &&
		error.response?.status === 401 &&
		error.config?.headers.Authorization
	) {
		setToken(null);
	}
	return Promise.reject(error);
});
