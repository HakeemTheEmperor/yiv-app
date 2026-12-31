// The wrapped reveal (v2, decisions/0021). A full-screen overlay opened from
// the edition view. It reads GET /api/wrapped for the viewed year and renders
// whichever container the server's `contentState` calls for: the future / warm
// "nothing" cards, or the stories-style reveal of the server's visible scenes.
//
// It holds NO threshold logic — the server decides visibility and content
// state. This step (p-902) is the plumbing + the controller; the scene visuals
// and motion engine land in p-903, so the scene bodies here are intentionally
// plain placeholders that consume the typed data.

import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { useWrapped } from "../api/hooks";
import { Button, StateNote, YivWordmark } from "../components";
import type {
  WrappedContentState,
  WrappedScene,
  WrappedThemeShare,
} from "../sdk";
import { useCountUp } from "./useCountUp";
import { downloadWrappedCard } from "./shareCard";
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
          year={year}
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
  year,
  contentState,
  reduced,
  onClose,
}: {
  scenes: WrappedScene[];
  year: number;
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

  // The card scene's data, for the Share action — reachable both on the card
  // and from the end card (the end-state overlay covers the on-card button).
  const cardScene = scenes.find((s) => s.id === "card");
  const cardData = cardScene?.id === "card" ? cardScene.data : undefined;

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
        {/* Keyed by index so each scene remounts on entry — that mount is the
            active-scene signal the motion engine (count-ups) keys off, and it
            replays the entrance transition. */}
        <div key={index} className={styles.sceneEnter}>
          <SceneView scene={scene} year={year} contentState={contentState} reduced={reduced} />
        </div>

        {/* Tap zones: left edge goes back, the rest advances. */}
        <button type="button" className={styles.tapPrev} onClick={prev} aria-label="Previous" />
        <button type="button" className={styles.tapNext} onClick={next} aria-label="Next" />

        {/* Share sits above the tap zones so it stays clickable, only on the
            card. Client-side PNG export — no upload, no public URL (p-904). */}
        {scene.id === "card" && (
          <div className={styles.shareBar}>
            <Button variant="secondary" onClick={() => void downloadWrappedCard(scene.data, year)}>
              Share
            </Button>
          </div>
        )}

        {ended && (
          <div className={styles.endCard} role="group" aria-label="End of your wrapped">
            <p className={styles.endKicker}>That's your year.</p>
            <div className={styles.endActions}>
              {cardData && (
                <Button variant="secondary" onClick={() => void downloadWrappedCard(cardData, year)}>
                  Share
                </Button>
              )}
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

// --- scenes + motion (p-903) ------------------------------------------------
// One component per scene, each reading its typed server `data`. Count-ups run
// via useCountUp (on mount = on becoming active); bar/chip/sparkline reveals are
// CSS animations that play on the fresh mount; reduced motion lands on
// end-states (snapped counts, no wipes — see the media query in the CSS).

const MONTH_ABBR = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

function SceneView({
  scene,
  year,
  contentState,
  reduced,
}: {
  scene: WrappedScene;
  year: number;
  contentState: WrappedContentState;
  reduced: boolean;
}) {
  switch (scene.id) {
    case "cover": {
      const sub = contentState === "quieter" ? "a quieter year" : scene.data.label;
      return (
        <Scene brand={<YivWordmark cap={22} sublabel />}>
          <h1 className={styles.coverYear}>{scene.data.year}</h1>
          {sub && <p className={styles.coverSub}>{sub}</p>}
          <p className={styles.hint}>Tap to begin</p>
        </Scene>
      );
    }
    case "headline":
      return (
        <Scene kicker="The year in work" panel="dark">
          <CountNum value={scene.data.moments} reduced={reduced} />
          <p className={styles.caption}>moments of work</p>
        </Scene>
      );
    case "themes":
      return (
        <Scene kicker="Where it went">
          <p className={styles.lead}>Mostly {scene.data.top[0]?.name ?? "—"}</p>
          <div className={styles.bars}>
            {scene.data.top.map((t, i) => (
              <ThemeBar key={t.slug} share={t} top={i === 0} delayMs={i * 120} reduced={reduced} />
            ))}
          </div>
        </Scene>
      );
    case "plan": {
      const d = scene.data;
      const honest = d.slipped === 0 && d.pulledIn === 0 && d.dropped === 0;
      return (
        <Scene kicker="Plan vs reality · the record">
          <p className={styles.lead}>
            You planned {d.planned}. You did {d.done}.
          </p>
          <CompletionBar completion={d.completion} reduced={reduced} />
          <ul className={styles.slips}>
            {d.slipped > 0 && (
              <li>
                <span className={styles.correction}>{d.slipped}</span> slipped
              </li>
            )}
            {d.pulledIn > 0 && (
              <li>
                <span className={styles.accent}>{d.pulledIn}</span> pulled in
              </li>
            )}
            {d.netDrift !== 0 && (
              <li>
                net drift {d.netDrift > 0 ? `+${d.netDrift}` : d.netDrift}{" "}
                {Math.abs(d.netDrift) === 1 ? "quarter" : "quarters"}
              </li>
            )}
            {d.dropped > 0 && (
              <li>
                {d.dropped} dropped
              </li>
            )}
          </ul>
          <p className={styles.hint}>{honest ? "Kept it honest." : "The corrections, in the open."}</p>
        </Scene>
      );
    }
    case "oss":
      return (
        <Scene kicker="Open-source trail" panel="accent">
          <CountNum value={scene.data.prs} reduced={reduced} />
          <p className={styles.caption}>pull requests merged</p>
          <p className={styles.detailOnAccent}>
            across {scene.data.repos} {scene.data.repos === 1 ? "repo" : "repos"}
            {scene.data.topRepo ? ` · most in ${scene.data.topRepo}` : ""}
          </p>
        </Scene>
      );
    case "built":
      return (
        <Scene kicker="What you built">
          <CountNum value={scene.data.projects} reduced={reduced} />
          <p className={styles.caption}>{scene.data.projects === 1 ? "project built" : "projects built"}</p>
          {scene.data.roles > 0 && (
            <p className={styles.detail}>
              and {scene.data.roles} {scene.data.roles === 1 ? "role" : "roles"}
            </p>
          )}
          {scene.data.chips.length > 0 && (
            <div className={styles.chips}>
              {scene.data.chips.map((c, i) => (
                <span
                  key={c}
                  className={styles.chip}
                  style={reduced ? undefined : { animationDelay: `${200 + i * 90}ms` }}
                >
                  {c}
                </span>
              ))}
            </div>
          )}
        </Scene>
      );
    case "rhythm": {
      const peak = Math.max(1, ...scene.data.months);
      const loudestIdx = scene.data.months.indexOf(peak);
      return (
        <Scene kicker="Your rhythm" panel="dark">
          <div className={styles.histogram} role="img" aria-label={`Records by month; busiest in Q${scene.data.quarter}`}>
            {scene.data.months.map((n, i) => (
              <span key={i} className={styles.barCol}>
                <span
                  className={`${styles.barGrow} ${i === loudestIdx && n > 0 ? styles.barLoud : ""}`}
                  style={
                    reduced
                      ? { height: `${Math.round((n / peak) * 100)}%` }
                      : { "--h": `${Math.round((n / peak) * 100)}%`, animationDelay: `${i * 55}ms` } as CSSProperties
                  }
                />
                <span className={styles.barLabel}>{MONTH_ABBR[i]}</span>
              </span>
            ))}
          </div>
          <p className={styles.caption}>
            {scene.data.loudest ? `Loudest in ${scene.data.loudest}` : "A steady year"} · busiest in Q
            {scene.data.quarter}
          </p>
        </Scene>
      );
    }
    case "card": {
      const d = scene.data;
      const cells = [
        { label: "Items done", value: d.done },
        { label: "PRs merged", value: d.prs },
        { label: "Projects", value: d.projects },
        { label: "Moments", value: d.moments },
      ].filter((c) => c.value > 0);
      return (
        <Scene
          brand={
            <div className={styles.cardBrand}>
              <YivWordmark cap={15} />
              <span className={styles.cardBrandYear}>{year}</span>
            </div>
          }
        >
          <dl className={styles.cardGrid}>
            {cells.map((c) => (
              <div key={c.label} className={styles.stat}>
                <dt className={styles.statLabel}>{c.label}</dt>
                <dd className={styles.statValue}>
                  <CountUpText value={c.value} reduced={reduced} />
                </dd>
              </div>
            ))}
          </dl>
          {d.topTheme && <p className={styles.detail}>Mostly {d.topTheme}</p>}
          <p className={styles.hint}>See you in {year + 1}</p>
        </Scene>
      );
    }
    default:
      return null;
  }
}

function Scene({
  kicker,
  brand,
  panel,
  children,
}: {
  kicker?: string;
  brand?: ReactNode;
  panel?: "dark" | "accent";
  children: ReactNode;
}) {
  const panelClass = panel === "dark" ? styles.panelDark : panel === "accent" ? styles.panelAccent : "";
  return (
    <div className={`${styles.scene} ${panelClass}`}>
      {brand ? (
        <div className={styles.sceneBrand}>{brand}</div>
      ) : kicker ? (
        <p className={styles.kicker}>{kicker}</p>
      ) : null}
      {children}
    </div>
  );
}

/** A big display numeral that counts up from zero. */
function CountNum({ value, reduced }: { value: number; reduced: boolean }) {
  const n = useCountUp(value, { reduced });
  return <p className={styles.bigNum}>{n}</p>;
}

/** Inline count-up text (for the share-card stat cells). */
function CountUpText({ value, reduced }: { value: number; reduced: boolean }) {
  const n = useCountUp(value, { reduced, durationMs: 700 });
  return <>{n}</>;
}

/** One theme row: a bar wiping to its share, with a count-up percent. */
function ThemeBar({
  share,
  top,
  delayMs,
  reduced,
}: {
  share: WrappedThemeShare;
  top: boolean;
  delayMs: number;
  reduced: boolean;
}) {
  const pct = useCountUp(share.pct, { reduced, durationMs: 700, delayMs });
  return (
    <div className={styles.barRow}>
      <span className={styles.barName}>{share.name}</span>
      <span className={styles.barTrack}>
        <span
          className={`${styles.barFill} ${top ? styles.barFillTop : ""}`}
          style={
            reduced
              ? { width: `${share.pct}%` }
              : { "--w": `${share.pct}%`, animationDelay: `${delayMs}ms` } as CSSProperties
          }
        />
      </span>
      <span className={`${styles.barPct} ${top ? styles.accent : ""}`}>{pct}%</span>
    </div>
  );
}

/** The plan completion bar, wiping to `completion` (0–1), with a percent. */
function CompletionBar({ completion, reduced }: { completion: number; reduced: boolean }) {
  const pct = useCountUp(Math.round(completion * 100), { reduced, durationMs: 800, delayMs: 150 });
  return (
    <div className={styles.completion}>
      <span className={styles.completionTrack}>
        <span
          className={styles.completionFill}
          style={
            reduced
              ? { width: `${Math.round(completion * 100)}%` }
              : { "--w": `${Math.round(completion * 100)}%` } as CSSProperties
          }
        />
      </span>
      <span className={styles.completionPct}>{pct}% done</span>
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
