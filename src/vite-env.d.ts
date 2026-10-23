/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of admin-site-api, e.g. https://admin-api.cadegray.dev */
  readonly VITE_API_URL: string;
  /** Base URL of jokedle-api, e.g. https://jokedle-api.cadegray.dev */
  readonly VITE_JOKEDLE_API_URL: string;
  /** Where to send visitors to sign in, e.g. https://login.cadegray.dev */
  readonly VITE_LOGIN_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
