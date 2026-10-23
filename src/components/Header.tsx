import { Link } from "react-router-dom";
import { SessionProps } from "../interfaces/SessionPropsInterface";
import { useState, useRef, useEffect } from "react";
import { logout, redirectToLogin } from "../lib/api";

const Header: React.FC<SessionProps> = ({ username }) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLLIElement>(null);

  // Ends the session for every app under cadegray.dev, then shows the login
  // page rather than leaving a signed-out panel on screen.
  const handleLogout = async () => {
    await logout();
    redirectToLogin();
  };

  const closeDropdown = () => {
    setDropdownOpen(false);
  };

  useEffect(() => {
    if (!dropdownOpen) return;

    const handleDocumentClick = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        closeDropdown();
      }
    };

    document.addEventListener("click", handleDocumentClick);
    return () => {
      document.removeEventListener("click", handleDocumentClick);
    };
  }, [dropdownOpen]);

  return (
    <ul className="flex items-center justify-between bg-slate-800/80 border-b border-slate-700 text-neutral-100 p-3 shadow-lg min-w-full font-mono">
      <li>
        <h1 className="text-md md:text-xl">Administration</h1>
        <h2 className="text-md">CADEGRAY.DEV</h2>
      </li>
      <li className="relative text-sm md:text-lg" ref={dropdownRef}>
        <button
          onClick={() => setDropdownOpen(!dropdownOpen)}
          className="focus:outline-none"
          aria-label="Menu"
          aria-expanded={dropdownOpen}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="w-6 h-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
        </button>
        {dropdownOpen && (
          <ul className="absolute top-8 right-1 bg-slate-800 border border-slate-600 w-48 text-center shadow-xl rounded-xl overflow-hidden z-10">
            <li className="text-sm p-3 text-slate-400 border-b border-slate-700 truncate">
              {username}
            </li>
            <Link to="/home" onClick={closeDropdown}>
              <li className="text-lg md:text-xl p-3 hover:bg-slate-700 border-b border-slate-700 transition">
                Home
              </li>
            </Link>
            <Link to="/jokes" onClick={closeDropdown}>
              <li className="text-lg md:text-xl p-3 hover:bg-slate-700 border-b border-slate-700 transition">
                Jokes
              </li>
            </Link>
            <li className="text-lg md:text-xl p-3 hover:bg-slate-700 transition">
              <button
                onClick={() => {
                  handleLogout();
                  closeDropdown();
                }}
              >
                Logout
              </button>
            </li>
            {/* Add other navigation links as needed */}
          </ul>
        )}
      </li>
    </ul>
  );
};

export default Header;
