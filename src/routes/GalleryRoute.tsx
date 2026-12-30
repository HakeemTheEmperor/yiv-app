import { useState } from "react";
import {
  Button,
  CorrectionMark,
  EntryRow,
  Field,
  SectionHeader,
  StatusMarker,
  Tag,
} from "../components";
import type { Status } from "../sdk";
import { applyTheme, initialTheme, type Theme } from "../styles/theme";
import styles from "./GalleryRoute.module.css";

const statuses: Status[] = ["planned", "in_progress", "done", "dropped"];

// A review gallery (p-202): every design-system component on one page, with a
// theme toggle so both palettes can be checked. Not part of the product flow.
export default function GalleryRoute() {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  function toggle() {
    const next: Theme = theme === "light" ? "dark" : "light";
    applyTheme(next);
    setTheme(next);
  }

  return (
    <div className={styles.page}>
      <div className={styles.measure}>
        <div className={styles.topbar}>
          <h1 className="t-title">Design system</h1>
          <Button variant="secondary" onClick={toggle}>
            {theme === "light" ? "Dark" : "Light"} theme
          </Button>
        </div>

        <section className={styles.section}>
          <h2 className={`heading ${styles.h}`}>Button</h2>
          <div className={styles.row}>
            <Button variant="primary">Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="primary" disabled>
              Disabled
            </Button>
          </div>
        </section>

        <section className={styles.section}>
          <h2 className={`heading ${styles.h}`}>Status marker &amp; correction mark</h2>
          <div className={styles.row}>
            {statuses.map((s) => (
              <span key={s} className={styles.ringItem}>
                <StatusMarker status={s} />
                <span className="meta">{s}</span>
              </span>
            ))}
          </div>
          <div className={styles.row}>
            <CorrectionMark from="Q1" to="Q3" />
            <CorrectionMark from="Q3" to="Q2" pulledIn />
          </div>
        </section>

        <section className={styles.section}>
          <h2 className={`heading ${styles.h}`}>Tag</h2>
          <div className={styles.row}>
            <Tag>Open source</Tag>
            <Tag variant="secondary">Learning</Tag>
          </div>
        </section>

        <section className={styles.section}>
          <h2 className={`heading ${styles.h}`}>Section header</h2>
          <SectionHeader label="Q1" months="January – March" count="2 entries" />
        </section>

        <section className={styles.section}>
          <h2 className={`heading ${styles.h}`}>Entry row</h2>
          <EntryRow
            title="First merged open-source PR"
            theme="Open source"
            status="done"
            description="Land a real fix in a major project — not a docs typo."
            note={{ date: "Feb 2", text: "Merged upstream after two rounds of review." }}
          />
          <EntryRow
            title="Land a senior backend role"
            theme="Career"
            status="in_progress"
            description="Interviewing; aiming to sign before the half."
            slip={{ from: "Q1", to: "Q3" }}
          />
          <EntryRow title="Learn Rust properly" theme="Learning" status="dropped" />
        </section>

        <section className={styles.section}>
          <h2 className={`heading ${styles.h}`}>Field</h2>
          <div className={styles.fields}>
            <Field label="Title" placeholder="A thing to do this year" defaultValue="" />
            <Field
              label="Target date"
              type="date"
              boxed
              help="Optional — must fall inside the target quarter."
            />
            <Field label="Description" multiline placeholder="What does done look like?" />
          </div>
        </section>
      </div>
    </div>
  );
}
