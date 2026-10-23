import "./App.css";
import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import Header from "./components/Header";
import Jokes from "./pages/Jokes";
import { currentUser, redirectToLogin } from "./lib/api";

/*
 * This app has no login page of its own. On load it asks admin-site-api who the
 * current session belongs to; a visitor without one is handed to
 * login.cadegray.dev along with the URL they were trying to reach, and comes
 * back to that same URL signed in.
 */
type Session = { state: "checking" } | { state: "redirecting" } | { state: "ready"; username: string };

function App() {
  const [session, setSession] = useState<Session>({ state: "checking" });

  useEffect(() => {
    let cancelled = false;

    currentUser().then((username) => {
      if (cancelled) return;
      if (!username) {
        setSession({ state: "redirecting" });
        redirectToLogin();
        return;
      }
      setSession({ state: "ready", username });
    });

    return () => {
      cancelled = true;
    };
  }, []);

  if (session.state !== "ready") {
    return (
      <Splash>
        {session.state === "checking" ? "Checking your session…" : "Taking you to sign in…"}
      </Splash>
    );
  }

  return (
    <BrowserRouter>
      <Header username={session.username} />
      <Routes>
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="/home" element={<Home username={session.username} />} />
        <Route path="/jokes" element={<Jokes />} />
        {/* Anything unknown goes home rather than rendering a blank page. */}
        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

function Splash({ children }: { children: React.ReactNode }) {
  return (
    <div className="h-screen flex items-center justify-center p-3">
      <p className="text-slate-400 font-mono">{children}</p>
    </div>
  );
}

export default App;
