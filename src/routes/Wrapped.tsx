// The wrapped reveal (v2, decisions/0021). A full-screen overlay opened from
// the edition view. It reads GET /api/wrapped for the viewed year and renders
// whichever container the server's `contentState` calls for: the future / warm
// "nothing" cards, or the stories-style reveal of the server's visible scenes.
//
// It holds NO threshold logic — the server decides visibility and content
// state. This step (p-902) is the plumbing + the controller; the scene visuals
// and motion engine land in p-903, so the scene bodies here are intentionally
// plain placeholders that consume the typed data.

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useWrapped } from "../api/hooks";
import { Button, StateNote } from "../components";
import type { WrappedContentState, WrappedScene } from "../sdk";
import styles from "./Wrapped.module.css";

/** How long each scene dwells before auto-advancing (disabled under reduced
 *  motion). A constant here; p-903 may tune per scene. */
const DWELL_MS = 5000;

/** Tracks the OS "reduce motion" setting, live. */
function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

export function Wrapped({ year, onClose }: { year: number; onClose: () => void }) {
  const { data, isLoading, isError, error, refetch } = useWrapped(year);
  const reduced = usePrefersReducedMotion();

  // Escape closes the overlay from any content state.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label={`Your ${year} wrapped`}>
      <button type="button" className={styles.close} onClick={onClose} aria-label="Close wrapped">
        ✕
      </button>

      {isLoading && (
        <div className={styles.center}>
          <StateNote kind="loading" title="Gathering your year…" />
        </div>
      )}

      {isError && (
        <div className={styles.center}>
          <StateNote
            kind="error"
            title="The wrapped didn't load."
            action={
              <Button variant="secondary" onClick={() => refetch()}>
                Try again
              </Button>
            }
          >
            {(error as Error).message}
          </StateNote>
        </div>
      )}

      {data && data.contentState === "future" && (
        <div className={styles.center}>
          <FallbackCard kicker="Not yet" title={data.message ?? `${year} hasn't happened yet.`}>
            Come back as the year fills — your wrapped builds live.
          </FallbackCard>
        </div>
      )}

      {data && data.contentState === "nothing" && (
        <div className={styles.center}>
          <FallbackCard
            kicker="A blank page"
            title={data.message ?? `Nothing logged for ${year} yet.`}
            action={
              <Button variant="primary" onClick={onClose}>
                Start logging
              </Button>
            }
          >
            Record a job, a project, or an open-source contribution, and your wrapped takes shape.
          </FallbackCard>
        </div>
      )}

      {data && (data.contentState === "quieter" || data.contentState === "full") && (
        <Reveal
          scenes={(data.scenes ?? []).filter((s) => s.visible)}
          contentState={data.contentState}
          reduced={reduced}
          onClose={onClose}
        />
      )}
    </div>
  );
}

// --- the stories controller -------------------------------------------------

function Reveal({
  scenes,
  contentState,
  reduced,
  onClose,
}: {
  scenes: WrappedScene[];
  contentState: WrappedContentState;
  reduced: boolean;
  onClose: () => void;
}) {
  const count = scenes.length;
  const [index, setIndex] = useState(0);
  const [ended, setEnded] = useState(false);

  const next = useCallback(() => {
    setIndex((i) => {
      if (i >= count - 1) {
        setEnded(true);
        return i;
      }
      return i + 1;
    });
  }, [count]);

  const prev = useCallback(() => {
    setEnded(false);
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  const replay = useCallback(() => {
    setEnded(false);
    setIndex(0);
  }, []);

  // Auto-advance per-scene dwell — off under reduced motion and once ended.
  useEffect(() => {
    if (reduced || ended) return;
    const t = window.setTimeout(next, DWELL_MS);
    return () => window.clearTimeout(t);
  }, [index, reduced, ended, next]);

  // Keyboard: → / space advance, ← back.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft") {
        prev();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev]);

  if (count === 0) return null; // defensive; a reveal always has cover + card
  const scene = scenes[index];

  return (
    <div className={styles.reveal}>
      <div className={styles.progress} aria-hidden="true">
        {scenes.map((s, i) => {
          const fill = i < index || ended ? "full" : i === index ? "active" : "empty";
          return (
            <span key={s.id} className={styles.seg}>
              <span
                // Re-key the active fill on index/ended change so its CSS
                // animation restarts from zero each scene.
                key={`${i}-${index}-${ended}-${reduced}`}
                className={`${styles.segFill} ${styles[fill]}`}
                style={fill === "active" && !reduced ? { animationDuration: `${DWELL_MS}ms` } : undefined}
              />
            </span>
          );
        })}
      </div>

      <div className={styles.stage}>
        <SceneView scene={scene} contentState={contentState} />

        {/* Tap zones: left edge goes back, the rest advances. */}
        <button type="button" className={styles.tapPrev} onClick={prev} aria-label="Previous" />
        <button type="button" className={styles.tapNext} onClick={next} aria-label="Next" />

        {ended && (
          <div className={styles.endCard} role="group" aria-label="End of your wrapped">
            <p className={styles.endKicker}>That's your year.</p>
            <div className={styles.endActions}>
              <Button variant="secondary" onClick={replay}>
                Replay
              </Button>
              <Button variant="primary" onClick={onClose}>
                Done
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// --- placeholder scene bodies (visuals land in p-903) -----------------------

function SceneView({ scene, contentState }: { scene: WrappedScene; contentState: WrappedContentState }) {
  switch (scene.id) {
    case "cover": {
      const sub = contentState === "quieter" ? "a quieter year" : scene.data.label;
      return (
        <Scene kicker="YIV wrapped">
          <h1 className={styles.coverYear}>{scene.data.year}</h1>
          {sub && <p className={styles.coverSub}>{sub}</p>}
        </Scene>
      );
    }
    case "headline":
      return (
        <Scene kicker="The year in work">
          <p className={styles.bigNum}>{scene.data.moments}</p>
          <p className={styles.caption}>moments of work</p>
        </Scene>
      );
    case "themes":
      return (
        <Scene kicker="Where it went">
          <ul className={styles.list}>
            {scene.data.top.map((t) => (
              <li key={t.slug} className={styles.listRow}>
                <span>{t.name}</span>
                <span className={styles.accent}>{t.pct}%</span>
              </li>
            ))}
          </ul>
        </Scene>
      );
    case "plan":
      return (
        <Scene kicker="Plan vs reality">
          <p className={styles.bigNum}>
            {scene.data.done}
            <span className={styles.ofNum}>/{scene.data.planned}</span>
          </p>
          <p className={styles.caption}>planned, done</p>
          <p className={styles.detail}>
            {scene.data.slipped} slipped · {scene.data.pulledIn} pulled in · net drift{" "}
            {scene.data.netDrift}
            {scene.data.dropped > 0 ? ` · ${scene.data.dropped} dropped` : ""}
          </p>
        </Scene>
      );
    case "oss":
      return (
        <Scene kicker="Open-source trail">
          <p className={styles.bigNum}>{scene.data.prs}</p>
          <p className={styles.caption}>pull requests merged</p>
          <p className={styles.detail}>
            across {scene.data.repos} repos{scene.data.topRepo ? ` · most in ${scene.data.topRepo}` : ""}
          </p>
        </Scene>
      );
    case "built":
      return (
        <Scene kicker="What you built">
          <p className={styles.bigNum}>{scene.data.projects}</p>
          <p className={styles.caption}>projects built</p>
          {scene.data.roles > 0 && (
            <p className={styles.detail}>
              {scene.data.roles} {scene.data.roles === 1 ? "role" : "roles"}
            </p>
          )}
          {scene.data.chips.length > 0 && (
            <div className={styles.chips}>
              {scene.data.chips.map((c) => (
                <span key={c} className={styles.chip}>
                  {c}
                </span>
              ))}
            </div>
          )}
        </Scene>
      );
    case "rhythm":
      return (
        <Scene kicker="Your rhythm">
          <div className={styles.histogram} aria-hidden="true">
            {scene.data.months.map((n, i) => {
              const peak = Math.max(1, ...scene.data.months);
              return (
                <span
                  key={i}
                  className={styles.bar}
                  style={{ height: `${Math.round((n / peak) * 100)}%` }}
                />
              );
            })}
          </div>
          <p className={styles.caption}>
            loudest in {scene.data.loudest || "—"}, busiest in Q{scene.data.quarter}
          </p>
        </Scene>
      );
    case "card":
      return (
        <Scene kicker="The card">
          <dl className={styles.cardGrid}>
            <Stat label="Items done" value={scene.data.done} />
            <Stat label="PRs merged" value={scene.data.prs} />
            <Stat label="Projects" value={scene.data.projects} />
            <Stat label="Moments" value={scene.data.moments} />
          </dl>
          {scene.data.topTheme && <p className={styles.detail}>Mostly {scene.data.topTheme}</p>}
        </Scene>
      );
    default:
      return null;
  }
}

function Scene({ kicker, children }: { kicker: string; children: ReactNode }) {
  return (
    <div className={styles.scene}>
      <p className={styles.kicker}>{kicker}</p>
      {children}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className={styles.stat}>
      <dt className={styles.statLabel}>{label}</dt>
      <dd className={styles.statValue}>{value}</dd>
    </div>
  );
}

function FallbackCard({
  kicker,
  title,
  children,
  action,
}: {
  kicker: string;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className={styles.fallback}>
      <p className={styles.kicker}>{kicker}</p>
      <h1 className={styles.fallbackTitle}>{title}</h1>
      {children && <p className={styles.fallbackBody}>{children}</p>}
      {action && <div className={styles.fallbackAction}>{action}</div>}
    </div>
  );
}
