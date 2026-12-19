import "./App.css";
import { useCallback, useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import Header from "./components/Header";
import Jokes from "./pages/Jokes";
import Users from "./pages/Users";
import { AuthScreen, primaryButton, secondaryButton } from "./components/AuthScreen";
import {
  clearSession,
  finishSignIn,
  isSignedOut,
  readSession,
  signOutEverywhere,
  startSignIn,
  whoAmI,
} from "./lib/auth";

/**
 * Signing in happens at login.cadegray.dev (see lib/auth.ts). The panel
 * renders only for an admin account; everything inside it (Home, Jokes, the
 * sequence editor) reads the same sessionStorage token as before.
 */
type AuthState =
  | { kind: "checking" }
  | { kind: "signed-out" }
  | { kind: "not-admin"; username: string }
  | { kind: "error"; message: string }
  | { kind: "ready" };

function currentPath() {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

function App() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [username, setUsername] = useState("");
  const [auth, setAuth] = useState<AuthState>({ kind: "checking" });

  const authenticate = useCallback(async () => {
    setAuth({ kind: "checking" });
    try {
      await finishSignIn();

      const session = readSession();
      const me = session ? await whoAmI(session) : null;
      if (!me) {
        clearSession();
        if (isSignedOut()) {
          setAuth({ kind: "signed-out" });
          return;
        }
        // Off to login.cadegray.dev; a visitor already signed in there comes
        // straight back without seeing a form.
        await startSignIn(currentPath());
        return;
      }

      setUsername(me.username);
      if (!me.isAdmin) {
        setAuth({ kind: "not-admin", username: me.username });
        return;
      }
      setLoggedIn(true);
      setAuth({ kind: "ready" });
    } catch (err) {
      setAuth({ kind: "error", message: err instanceof Error ? err.message : "Sign-in failed." });
    }
  }, []);

  useEffect(() => {
    authenticate();
  }, [authenticate]);

  // A page found its token refused, or the header signed out: check again,
  // which signs back in or shows the signed-out screen.
  useEffect(() => {
    if (auth.kind === "ready" && !loggedIn) authenticate();
  }, [auth.kind, loggedIn, authenticate]);

  const signOut = async () => {
    await signOutEverywhere();
    setLoggedIn(false);
    setAuth({ kind: "signed-out" });
  };

  const signIn = () => {
    startSignIn("/home").catch((err) =>
      setAuth({ kind: "error", message: err instanceof Error ? err.message : "Sign-in failed." }),
    );
  };

  if (auth.kind === "checking") {
    return (
      <AuthScreen>
        <p className="text-slate-400 text-sm">Signing you in…</p>
      </AuthScreen>
    );
  }

  if (auth.kind === "signed-out") {
    return (
      <AuthScreen>
        <p className="text-slate-300 text-sm mb-5">You're signed out.</p>
        <button className={primaryButton} onClick={signIn}>
          Sign in
        </button>
      </AuthScreen>
    );
  }

  if (auth.kind === "not-admin") {
    return (
      <AuthScreen>
        <p className="text-slate-300 text-sm">
          Signed in as <strong className="text-neutral-100 break-all">{auth.username}</strong>.
        </p>
        <p className="text-slate-400 text-sm mt-2 mb-5">
          This account isn't an admin, so it can't use the administration panel.
        </p>
        <button className={secondaryButton} onClick={signOut}>
          Sign out
        </button>
      </AuthScreen>
    );
  }

  if (auth.kind === "error") {
    return (
      <AuthScreen>
        <p role="alert" className="text-rose-300 text-sm mb-5">
          {auth.message}
        </p>
        <button className={primaryButton} onClick={authenticate}>
          Try again
        </button>
      </AuthScreen>
    );
  }

  return (
    <>
      <BrowserRouter>
        <Header
          loggedIn={loggedIn}
          setLoggedIn={setLoggedIn}
          username={username}
          setUsername={setUsername}
          onSignOut={signOut}
        />
        <Routes>
          <Route path="/" element={<Navigate to="/home" replace />}></Route>
          <Route
            path="/home"
            element={
              <Home
                loggedIn={loggedIn}
                setLoggedIn={setLoggedIn}
                username={username}
                setUsername={setUsername}
              />
            }
          ></Route>
          <Route
            path="/jokes"
            element={
              <Jokes
                loggedIn={loggedIn}
                setLoggedIn={setLoggedIn}
                username={username}
                setUsername={setUsername}
              />
            }
          ></Route>
          <Route
            path="/users"
            element={
              <Users
                loggedIn={loggedIn}
                setLoggedIn={setLoggedIn}
                username={username}
                setUsername={setUsername}
              />
            }
          ></Route>
        </Routes>
      </BrowserRouter>
    </>
  );
}

export default App;
