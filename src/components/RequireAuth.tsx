import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useMe } from "../api/hooks";
import styles from "./RequireAuth.module.css";

// RequireAuth guards a route: it loads the current user and only renders its
// children once signed in. A 401 (not signed in / expired) sends the user to
// the login route. This is the useMe guard from the step; other SDK 401s are
// caught globally in queryClient.ts.
export function RequireAuth({ children }: { children: ReactNode }) {
  const me = useMe();

  if (me.isLoading) {
    return (
      <div className={styles.center} role="status" aria-busy="true">
        Opening the year…
      </div>
    );
  }
  if (me.isError) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}
