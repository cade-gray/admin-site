/**
 * What every page behind the session gate receives. Signing in happens at
 * login.cadegray.dev, so there is no logged-in flag to pass around any more:
 * a page only renders once the session is known to be good.
 */
export interface SessionProps {
  username: string;
}
