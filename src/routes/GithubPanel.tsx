import { useEffect, useState } from "react";
import { Button } from "../components";
import { useDisconnectGithub, useGithubConnection, useSyncYear } from "../api/hooks";
import { useEdition } from "../app/edition";
import { yiv, YivError } from "../sdk";
import styles from "./GithubPanel.module.css";

// The journal's GitHub-sync control: connect / reconnect / disconnect, the
// connection status with "last synced", and a per-edition "Sync {year}" button.
// Synced records carry a badge on their card (decisions/0017).
export function GithubPanel() {
  const { year } = useEdition();
  const conn = useGithubConnection();
  const sync = useSyncYear();
  const disconnect = useDisconnectGithub();

  const [connecting, setConnecting] = useState(false);
  // The server enforces a ~60s cooldown; mirror it so the button disables and
  // shows a countdown (also set if a sync returns 429 cooldown).
  const [cooldownEnds, setCooldownEnds] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (cooldownEnds <= now) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [cooldownEnds, now]);

  const cooling = cooldownEnds > now;
  const coolingSecs = cooling ? Math.ceil((cooldownEnds - now) / 1000) : 0;

  async function connect() {
    setConnecting(true);
    try {
      const { authorizeUrl } = await yiv.github.connect();
      window.location.href = authorizeUrl; // top-level navigation to GitHub
    } catch {
      setConnecting(false);
    }
  }

  function runSync() {
    sync.mutate(year, {
      onSuccess: () => setCooldownEnds(Date.now() + 60_000),
      onError: (err) => {
        if (err instanceof YivError && err.code === "cooldown") {
          setCooldownEnds(Date.now() + 60_000);
        }
      },
    });
  }

  if (conn.isLoading || !conn.data) return null;
  const c = conn.data;

  const lastSynced = c.lastSyncedAt
    ? `Last synced ${new Date(c.lastSyncedAt).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      })}`
    : "Not synced yet";

  // Disconnected (or never connected): invite connecting.
  if (!c.connected) {
    return (
      <div className={styles.bar}>
        <span className={styles.text}>
          Sync your open-source pull requests from GitHub into the journal.
        </span>
        <Button variant="secondary" onClick={connect} disabled={connecting}>
          {connecting ? "Opening GitHub…" : "Connect GitHub"}
        </Button>
      </div>
    );
  }

  // Connected but GitHub rejected the token: prompt a reconnect.
  if (c.status === "needs_reconnect") {
    return (
      <div className={`${styles.bar} ${styles.warn}`}>
        <span className={styles.text}>
          GitHub needs reconnecting — the stored access was revoked or expired.
        </span>
        <Button variant="secondary" onClick={connect} disabled={connecting}>
          {connecting ? "Opening GitHub…" : "Reconnect GitHub"}
        </Button>
      </div>
    );
  }

  // Connected and healthy.
  return (
    <div className={styles.bar}>
      <span className={styles.text}>
        <strong className={styles.login}>@{c.githubLogin}</strong>
        <span className={styles.meta}>{lastSynced}</span>
        {sync.isSuccess && !sync.isPending && (
          <span className={styles.result}>
            {sync.data.added} added · {sync.data.updated} updated
          </span>
        )}
        {sync.isError && !(sync.error instanceof YivError && sync.error.code === "cooldown") && (
          <span className={styles.error}>{(sync.error as Error).message}</span>
        )}
      </span>
      <span className={styles.actions}>
        <Button variant="primary" onClick={runSync} disabled={sync.isPending || cooling}>
          {sync.isPending ? "Syncing…" : cooling ? `Sync in ${coolingSecs}s` : `Sync ${year} from GitHub`}
        </Button>
        <button
          type="button"
          className={styles.disconnect}
          onClick={() => disconnect.mutate()}
          disabled={disconnect.isPending}
        >
          Disconnect
        </button>
      </span>
    </div>
  );
}
