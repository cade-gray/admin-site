/** The card shown while signing in, when signed out, or when the account isn't an admin. */
export function AuthScreen({ children }: { children: React.ReactNode }) {
  return (
    <div className="h-screen90 flex flex-col items-center justify-center p-3">
      <div className="flex flex-col items-center justify-center bg-slate-800/60 border border-slate-700 rounded-xl p-8 shadow-lg text-neutral-100 w-full max-w-sm text-center">
        <h1 className="mx-auto text-2xl font-mono">CADEGRAY.dev</h1>
        <h1 className="mx-auto text-xl font-mono text-slate-400 mb-5">Administration Panel</h1>
        {children}
      </div>
    </div>
  );
}

export const primaryButton =
  "bg-sky-500 hover:bg-sky-400 text-white font-medium px-4 py-2 rounded-lg shadow-md transition";
export const secondaryButton =
  "border border-slate-600 hover:border-slate-400 text-slate-200 text-sm px-3 py-1.5 rounded-lg transition";
