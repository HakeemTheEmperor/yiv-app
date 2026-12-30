import { yiv } from "../sdk";
import styles from "./LoginRoute.module.css";

// The login landing: an editorial title and a single action — sign in with
// GitHub (yiv.auth.login() is a browser redirect, decisions/0007). The GitHub
// callback returns the user to "/", where RequireAuth lets them through.
export default function LoginRoute() {
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <span className={styles.wordmark}>YIV</span>
        <h1 className="t-title">A year in view</h1>
        <p className={`t-lead ${styles.dek}`}>
          Plan the year, then keep it honest — planned, revised, recorded.
        </p>
        <button type="button" className={styles.signin} onClick={() => yiv.auth.login()}>
          Sign in with GitHub
        </button>
      </div>
    </main>
  );
}
