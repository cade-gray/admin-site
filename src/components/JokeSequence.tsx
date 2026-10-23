import { useEffect, useState } from "react";
import { jokedleFetch, UnauthorizedError } from "../lib/api";

const JokeSequence: React.FC = () => {
  const [sequence, setSequence] = useState(0);

  const updateSequence = async () => {
    try {
      const response = await jokedleFetch("/joke/sequence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sequenceNbr: sequence }),
      });
      alert(response.ok ? "Sequence updated" : "Error updating sequence");
    } catch (error) {
      // An expired session is already redirecting to the login page.
      if (!(error instanceof UnauthorizedError)) alert("Error updating sequence: " + error);
    }
  };

  const getSequence = async () => {
    try {
      const response = await jokedleFetch("/joke/sequence");
      if (!response.ok) return;
      const data = await response.json();
      setSequence(data?.sequenceNbr ?? data?.[0]?.sequenceNbr ?? 0);
    } catch (error) {
      if (!(error instanceof UnauthorizedError)) alert("Error pulling sequence: " + error);
    }
  };

  useEffect(() => {
    getSequence();
  }, []); // Empty array ensures that effect is only run on mount

  return (
    <div className="flex justify-center flex-col bg-slate-800/60 border border-slate-700 m-3 sm:m-5 p-4 sm:p-6 rounded-xl shadow-lg">
      <h1 className="text-lg sm:text-xl font-mono text-center text-neutral-100">
        Joke Sequence
      </h1>
      <div className="flex justify-center gap-2 mt-4 sm:m-5">
        <input
          type="number"
          value={sequence}
          className="bg-slate-900/70 border border-slate-600 rounded-lg p-2 text-neutral-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition w-full min-w-0 max-w-[10rem]"
          onChange={(e) => setSequence(parseInt(e.target.value))}
        />
        <button
          className="bg-sky-500 hover:bg-sky-400 text-white font-medium rounded-lg shadow-md transition px-4 py-2 w-32 shrink-0"
          onClick={() => updateSequence()}
        >
          Update
        </button>
      </div>
    </div>
  );
};

export default JokeSequence;
