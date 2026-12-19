/*
 * Users.tsx
 * Who can sign in through login.cadegray.dev, and which of them are admins.
 *
 * Admin rights are users.is_admin in auth_db, read live by every API that
 * checks them (admin-site-api, jokedle-api, wishlist-api through GET /me), so
 * a change here applies on the account's next request. Anyone who signs up
 * with Google starts as a regular user; promote them here. The API refuses to
 * let an admin remove their own rights, so there is always at least one.
 */
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LoginProps } from "../interfaces/LoginPropsInterface";
import { AUTH_API_URL, readSession } from "../lib/auth";

interface User {
  id: number;
  username: string;
  is_admin: boolean;
  has_password: boolean;
  google_email: string | null;
}

const inputStyles =
  "bg-slate-900/70 border border-slate-600 rounded-lg p-2 text-neutral-200 placeholder-slate-500 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition";

const cardStyles =
  "bg-slate-800/60 border border-slate-700 rounded-xl shadow-lg m-3 sm:m-5";

// Same reflowing table as the Jokes page: stacked cards below md.
const tableStyles = "w-full text-left text-sm";
const theadStyles =
  "hidden md:table-header-group bg-slate-900/60 text-slate-400 text-xs uppercase tracking-wider";
const tbodyStyles = "block md:table-row-group divide-y divide-slate-700";
const rowStyles = "block md:table-row py-2 md:py-0 hover:bg-slate-700/40 transition";
const cellStyles =
  "block md:table-cell align-middle px-4 py-1.5 md:py-3 before:block before:text-xs before:uppercase before:tracking-wider before:text-slate-500 before:content-[attr(data-label)] md:before:content-none";

const badge = "inline-block text-xs font-medium px-2 py-0.5 rounded-full border";

/** A readable random password: 20 characters from an alphabet without look-alikes. */
function generatePassword() {
  const alphabet = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  // 256 % 56 leaves a slight bias toward the first characters; irrelevant at
  // this length, and simpler than rejection sampling.
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

const Users: React.FC<LoginProps> = ({ loggedIn, setLoggedIn, username }) => {
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [filter, setFilter] = useState("");
  const [savingId, setSavingId] = useState<number | null>(null);

  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newIsAdmin, setNewIsAdmin] = useState(true);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [created, setCreated] = useState<{ username: string; password: string } | null>(null);

  /** Calls admin-site-api with the panel's token. Returns null after sending a refused session back to sign in. */
  const call = async (path: string, init: RequestInit = {}): Promise<Response | null> => {
    const session = readSession();
    if (!session) {
      setLoggedIn(false);
      return null;
    }
    const response = await fetch(`${AUTH_API_URL}${path}`, {
      ...init,
      headers: {
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        Authorization: `Bearer ${session.token}`,
        "X-User": session.user,
      },
    });
    if (response.status === 401) {
      setLoggedIn(false);
      return null;
    }
    return response;
  };

  const errorFrom = async (response: Response, fallback: string) => {
    try {
      const body = await response.json();
      return typeof body?.error === "string" ? body.error : fallback;
    } catch {
      return fallback;
    }
  };

  const fetchUsers = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const response = await call("/users");
      if (!response) return;
      if (!response.ok) {
        setLoadError(await errorFrom(response, `Couldn't load users (${response.status}).`));
        return;
      }
      setUsers(await response.json());
    } catch {
      setLoadError("Couldn't reach admin-api. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const setAdmin = async (user: User, isAdmin: boolean) => {
    const question = isAdmin
      ? `Make ${user.username} an admin? They'll be able to use this panel, edit jokes, see the wishlist and manage other admins.`
      : `Remove admin rights from ${user.username}? They'll keep their account but lose access to the admin tools.`;
    if (!window.confirm(question)) return;

    setSavingId(user.id);
    try {
      const response = await call(`/users/${user.id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_admin: isAdmin }),
      });
      if (!response) return;
      if (!response.ok) {
        alert(await errorFrom(response, `Couldn't update ${user.username} (${response.status}).`));
        return;
      }
      const updated: User = await response.json();
      setUsers((current) => current.map((u) => (u.id === updated.id ? updated : u)));
    } catch {
      alert("Couldn't reach admin-api. Check your connection and try again.");
    } finally {
      setSavingId(null);
    }
  };

  const createUser = async (event: FormEvent) => {
    event.preventDefault();
    setCreateError("");
    setCreated(null);
    setCreating(true);
    try {
      const response = await call("/users", {
        method: "POST",
        body: JSON.stringify({ username: newUsername, password: newPassword, is_admin: newIsAdmin }),
      });
      if (!response) return;
      if (!response.ok) {
        setCreateError(await errorFrom(response, `Couldn't create the account (${response.status}).`));
        return;
      }
      const user: User = await response.json();
      setUsers((current) => [...current, user]);
      setCreated({ username: user.username, password: newPassword });
      setNewUsername("");
      setNewPassword("");
      setNewIsAdmin(true);
    } catch {
      setCreateError("Couldn't reach admin-api. Check your connection and try again.");
    } finally {
      setCreating(false);
    }
  };

  useEffect(() => {
    if (!loggedIn) navigate("/");
  }, [loggedIn, navigate]);
  useEffect(() => {
    fetchUsers();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const matches = q
      ? users.filter((u) => u.username.toLowerCase().includes(q) || (u.google_email ?? "").toLowerCase().includes(q))
      : users;
    return [...matches].sort(
      (a, b) => Number(b.is_admin) - Number(a.is_admin) || a.username.localeCompare(b.username),
    );
  }, [users, filter]);
  const adminCount = users.filter((u) => u.is_admin).length;

  return (
    <div className="text-neutral-200 max-w-5xl mx-auto pb-10">
      <h1 className="text-2xl sm:text-3xl font-mono m-3 text-neutral-100">Users &amp; Admins</h1>
      <p className="mx-3 sm:mx-5 text-sm text-slate-400">
        Everyone here signs in at login.cadegray.dev. Admins can use this panel, edit Jokedle and open the wishlist.
        People who sign up with Google start as regular users: find them below and choose <em>Make admin</em>.
      </p>

      <div className={`${cardStyles} overflow-hidden`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-5 pt-4 pb-3">
          <h2 className="text-lg sm:text-xl font-mono text-neutral-100">
            Accounts{" "}
            <span className="text-sm text-slate-400">
              {users.length} total, {adminCount} admin{adminCount === 1 ? "" : "s"}
            </span>
          </h2>
          <div className="flex gap-2">
            <input
              type="search"
              className={`${inputStyles} text-sm py-1.5 w-full sm:w-56`}
              placeholder="Search username or email"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              aria-label="Search users"
            />
            <button
              className="bg-slate-600 hover:bg-slate-500 disabled:opacity-50 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition"
              onClick={fetchUsers}
              disabled={loading}
            >
              {loading ? "Loading…" : "Refresh"}
            </button>
          </div>
        </div>

        {loadError ? (
          <p role="alert" className="px-4 sm:px-5 pb-4 text-sm text-rose-300">
            {loadError}
          </p>
        ) : shown.length === 0 ? (
          <p className="px-4 sm:px-5 pb-4 text-sm text-slate-400">
            {loading ? "Loading users…" : filter ? "No accounts match that search." : "No accounts yet."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className={tableStyles}>
              <thead className={theadStyles}>
                <tr>
                  <th className="px-4 py-3">Username</th>
                  <th className="px-4 py-3">Signs in with</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className={tbodyStyles}>
                {shown.map((user) => {
                  const isMe = user.username === username;
                  return (
                    <tr key={user.id} className={rowStyles}>
                      <td data-label="Username" className={`${cellStyles} font-mono break-all`}>
                        {user.username}
                        {isMe && <span className="ml-2 text-xs text-slate-400">(you)</span>}
                      </td>
                      <td data-label="Signs in with" className={`${cellStyles} text-slate-400`}>
                        {[user.has_password && "Password", user.google_email && `Google (${user.google_email})`]
                          .filter(Boolean)
                          .join(" · ") || "Nothing linked"}
                      </td>
                      <td data-label="Role" className={cellStyles}>
                        {user.is_admin ? (
                          <span className={`${badge} border-emerald-500/50 text-emerald-300 bg-emerald-500/10`}>Admin</span>
                        ) : (
                          <span className={`${badge} border-slate-600 text-slate-300`}>User</span>
                        )}
                      </td>
                      <td className={`${cellStyles} pt-2 md:pt-3`}>
                        <div className="flex md:justify-end">
                          {user.is_admin ? (
                            <button
                              className="bg-rose-500 hover:bg-rose-400 disabled:opacity-40 disabled:hover:bg-rose-500 text-white text-xs font-medium px-3 py-2 md:py-1.5 rounded-lg transition w-full md:w-32"
                              onClick={() => setAdmin(user, false)}
                              disabled={isMe || savingId === user.id}
                              title={isMe ? "Another admin has to remove your admin rights" : undefined}
                            >
                              {savingId === user.id ? "Saving…" : "Remove admin"}
                            </button>
                          ) : (
                            <button
                              className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white text-xs font-medium px-3 py-2 md:py-1.5 rounded-lg transition w-full md:w-32"
                              onClick={() => setAdmin(user, true)}
                              disabled={savingId === user.id}
                            >
                              {savingId === user.id ? "Saving…" : "Make admin"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <form className={`${cardStyles} p-4 sm:p-6 flex flex-col gap-4`} onSubmit={createUser}>
        <div>
          <h2 className="text-lg sm:text-xl font-mono text-neutral-100">Create a password account</h2>
          <p className="text-sm text-slate-400 mt-1">
            For someone who won't use Google. Give them the password yourself; they sign in at login.cadegray.dev.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1 text-sm text-slate-400">
            Username
            <input
              className={inputStyles}
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={45}
              required
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-slate-400">
            Password
            <div className="flex gap-2">
              <input
                className={`${inputStyles} flex-1 font-mono min-w-0`}
                type="text"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 12 characters"
                autoComplete="new-password"
                autoCapitalize="none"
                spellCheck={false}
                minLength={12}
                maxLength={72}
                required
              />
              <button
                type="button"
                className="bg-slate-600 hover:bg-slate-500 text-white text-xs font-medium px-3 rounded-lg transition"
                onClick={() => setNewPassword(generatePassword())}
              >
                Generate
              </button>
            </div>
          </label>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-300">
          <input
            type="checkbox"
            className="h-4 w-4 accent-sky-500"
            checked={newIsAdmin}
            onChange={(e) => setNewIsAdmin(e.target.checked)}
          />
          Make this account an admin
        </label>
        {createError && (
          <p role="alert" className="text-sm text-rose-300">
            {createError}
          </p>
        )}
        {created && (
          <div role="status" className="text-sm bg-emerald-500/10 border border-emerald-500/40 rounded-lg p-3">
            <p className="text-emerald-300">
              Created <strong className="font-mono">{created.username}</strong>. Copy the password now; it isn't shown
              again.
            </p>
            <p className="font-mono text-neutral-100 mt-1 break-all select-all">{created.password}</p>
          </div>
        )}
        <button
          type="submit"
          className="bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-white font-medium p-2 rounded-lg shadow-md transition w-full sm:w-64 self-center"
          disabled={creating}
        >
          {creating ? "Creating…" : "Create account"}
        </button>
      </form>
    </div>
  );
};

export default Users;
