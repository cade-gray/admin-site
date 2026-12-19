import { Link } from "react-router-dom";
import { LoginProps } from "../interfaces/LoginPropsInterface";
import { useState, useRef, useEffect } from "react";

type HeaderProps = LoginProps & {
  /** Signs out of this panel and of login.cadegray.dev. */
  onSignOut: () => Promise<void>;
};

const Header: React.FC<HeaderProps> = ({ loggedIn, onSignOut }) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const handleLogout = async () => {
    await onSignOut();
  };

  const closeDropdown = () => {
    setDropdownOpen(false);
  };

  const handleDocumentClick = (event) => {
    if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
      closeDropdown();
    }
  };

  useEffect(() => {
    if (dropdownOpen) {
      document.addEventListener("click", handleDocumentClick);
    } else {
      document.removeEventListener("click", handleDocumentClick);
    }
    return () => {
      document.removeEventListener("click", handleDocumentClick);
    };
  }, [dropdownOpen]);

  if (!loggedIn) {
    return null;
  }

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
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="w-6 h-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
        </button>
        {dropdownOpen && (
          <ul className="absolute top-8 right-1 bg-slate-800 border border-slate-600 w-48 text-center shadow-xl rounded-xl overflow-hidden">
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
            <Link to="/users" onClick={closeDropdown}>
              <li className="text-lg md:text-xl p-3 hover:bg-slate-700 border-b border-slate-700 transition">
                Users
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
