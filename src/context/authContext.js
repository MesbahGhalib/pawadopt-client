import { createContext } from "react";

/** @type {import("react").Context<{ user: import("firebase/auth").User | null, loading: boolean } | null>} */
const AuthContext = createContext(null);

export default AuthContext;
