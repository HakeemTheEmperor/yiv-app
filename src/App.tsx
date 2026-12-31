import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { RequireAuth } from "./components/RequireAuth";
import { EditionProvider } from "./app/edition";
import AppShell from "./routes/AppShell";
import GalleryRoute from "./routes/GalleryRoute";
import Journal from "./routes/Journal";
import LoginRoute from "./routes/LoginRoute";
import Roadmap from "./routes/Roadmap";

// The app's routes. "/login" is the public sign-in landing; everything else
// lives inside the authenticated shell (decisions/0012), which carries the
// navigation and the shared edition (year) and renders the active surface via
// an <Outlet>. Data flows components → hooks → the yiv SDK → the API.
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginRoute />} />
        <Route path="/gallery" element={<GalleryRoute />} />
        <Route
          element={
            <RequireAuth>
              <EditionProvider>
                <AppShell />
              </EditionProvider>
            </RequireAuth>
          }
        >
          <Route path="/" element={<Roadmap />} />
          <Route path="/journal" element={<Journal />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
