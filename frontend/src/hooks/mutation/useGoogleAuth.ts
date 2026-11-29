import { useGoogleLogin } from "@react-oauth/google";
import toast from "react-hot-toast";
import { env } from "../../env";
import { m } from "../../paraglide/messages";
import { useLogin } from "./useLogin";

const useGoogleSignIn = () => {
	const { mutate: login } = useLogin();
	const googleLogin = useGoogleLogin({
		onSuccess: ({ access_token }) => login(access_token),
		onError: () => toast.error(m.google_sign_in_failed()),
	});
	return () => googleLogin();
};

// Without a client ID (local dev) the API signs in its dev user, so Google is never loaded.
const useDevSignIn = () => {
	const { mutate: login } = useLogin();
	return () => login(undefined);
};

// The client ID is fixed at build time, so the same hook runs on every render.
export const useGoogleAuth = env.VITE_GOOGLE_CLIENT_ID ? useGoogleSignIn : useDevSignIn;
