import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { closeServerSession, readStoredSession, SESSION_EXPIRED_EVENT } from "../utils/api.js";
import { recorridoActual, suscribirRecorrido, terminarRecorrido, usuarioDeRecorrido } from "../recorrido/estado.js";

const UserContext = createContext();

// Used only when the server sends no `expira` (should not happen).
const FALLBACK_DURATION = 8 * 60 * 60 * 1000;
// How long before the end of the session people are warned to save their work.
export const SESSION_WARNING_MS = 10 * 60 * 1000;

const NOTICE = {
  ACCOUNT_DISABLED: "Tu cuenta está desactivada. Contacta con el centro.",
  SESSION_STALE: "Tus permisos han cambiado. Inicia sesión de nuevo.",
  EXPIRED: "Tu sesión ha caducado. Inicia sesión de nuevo.",
};

export const User = ({ children }) => {
  // Restore session on app load
  const [user, setUserState] = useState(() => {
    const saved = readStoredSession();
    if (!saved) {
      localStorage.removeItem("user");
      return null;
    }
    return saved.data;
  });
  // Why the session ended, shown once on the login page.
  const [sessionNotice, setSessionNotice] = useState(null);
  // When the session ends, once it is less than SESSION_WARNING_MS away.
  const [expiresSoon, setExpiresSoon] = useState(null);
  const endedRef = useRef(false);

  // Save immediately to avoid auth race conditions after login. The expiry is
  // the one the server gives with the session cookie (`expira`, WF-16), so
  // renewing the stored user never extends a session the server will refuse.
  // The token itself is never here: it lives in an HttpOnly cookie.
  const setUser = useCallback((newUser) => {
    if (newUser) {
      // A `token` field, if any, is dropped: the session lives in the HttpOnly cookie.
      // eslint-disable-next-line no-unused-vars
      const { expira, token, ...data } = newUser;
      const expires = expira || readStoredSession()?.expires || Date.now() + FALLBACK_DURATION;
      localStorage.setItem("user", JSON.stringify({ data, expires }));
      endedRef.current = false;
      setSessionNotice(null);
    } else {
      localStorage.removeItem("user");
    }
    setUserState(newUser);
  }, []);

  const endSession = useCallback((code) => {
    if (endedRef.current) return;
    endedRef.current = true;
    localStorage.removeItem("user");
    closeServerSession();
    setUserState(null);
    setSessionNotice(NOTICE[code] || NOTICE.EXPIRED);
  }, []);

  // A 401 from any API call (see utils/api.js) ends the session once.
  useEffect(() => {
    const onExpired = (event) => {
      if (!readStoredSession() && !user) return;
      endSession(event.detail?.code);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [endSession, user]);

  // The session also ends on its own at the token's expiry, even when idle.
  useEffect(() => {
    if (!user) return undefined;
    const expires = readStoredSession()?.expires;
    if (!expires) return undefined;
    const ms = expires - Date.now();
    if (ms <= 0) {
      endSession("EXPIRED");
      return undefined;
    }
    // setTimeout overflows above ~24.8 days; tokens last hours.
    const timer = setTimeout(() => endSession("EXPIRED"), Math.min(ms, 2 ** 31 - 1));
    const warn = setTimeout(() => setExpiresSoon(expires), Math.max(0, Math.min(ms - SESSION_WARNING_MS, 2 ** 31 - 1)));
    return () => {
      clearTimeout(timer);
      clearTimeout(warn);
      setExpiresSoon(null);
    };
  }, [user, endSession]);

  // Sync login/logout across browser tabs
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== "user") return;
      const saved = readStoredSession();
      setUserState(saved ? saved.data : null);
    };

    window.addEventListener("storage", onStorage);

    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Guided tour: the pages see a sample user of the tour's role; the real
  // session stays as it is underneath and comes back when the tour ends.
  const recorrido = useSyncExternalStore(suscribirRecorrido, recorridoActual);

  const logout = (navigate) => {
    if (recorrido) {
      const volverA = terminarRecorrido();
      if (navigate) navigate(volverA);
      return;
    }
    closeServerSession();
    setUser(null);
    setSessionNotice(null);

    if (navigate) {
      navigate("/login");
    }
  };

  const clearSessionNotice = useCallback(() => setSessionNotice(null), []);

  return (
    <UserContext.Provider
      value={{
        user: recorrido ? usuarioDeRecorrido(recorrido.id) : user,
        usuarioReal: user,
        recorrido,
        setUser,
        logout,
        sessionNotice,
        clearSessionNotice,
        expiresSoon: recorrido ? null : expiresSoon,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => useContext(UserContext);
