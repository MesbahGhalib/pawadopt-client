import { useCallback, useEffect, useMemo, useState } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from "firebase/auth";
import axiosPublic from "../api/axiosPublic";
import { auth, googleProvider } from "../firebase/firebase.config";
import AuthContext from "./authContext";

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const createUser = useCallback((email, password) => {
    return createUserWithEmailAndPassword(auth, email, password);
  }, []);

  const loginUser = useCallback((email, password) => {
    return signInWithEmailAndPassword(auth, email, password);
  }, []);

  const googleLogin = useCallback(() => {
    return signInWithPopup(auth, googleProvider);
  }, []);

  const updateUserProfile = useCallback((profile) => updateProfile(auth.currentUser, profile), []);

  const logOut = useCallback(async () => {
    await signOut(auth);
    await axiosPublic.post("/logout").catch(() => {});
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setLoading(true);

      try {
        if (currentUser?.email) {
          await currentUser.getIdToken()
            .then((idToken) => axiosPublic.post("/jwt", { idToken }))
            .catch(() => {});
          if (auth.currentUser === currentUser) setUser(currentUser);
        } else {
          setUser(null);
        }
      } finally {
        if (auth.currentUser === currentUser) setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const authInfo = useMemo(
    () => ({
      user,
      loading,
      createUser,
      loginUser,
      googleLogin,
      updateUserProfile,
      logOut,
    }),
    [user, loading, createUser, loginUser, googleLogin, updateUserProfile, logOut]
  );

  return <AuthContext.Provider value={authInfo}>{children}</AuthContext.Provider>;
};

export default AuthProvider;
