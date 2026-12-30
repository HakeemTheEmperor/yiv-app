import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { RequireAuth } from "./components/RequireAuth";
import GalleryRoute from "./routes/GalleryRoute";
import LoginRoute from "./routes/LoginRoute";
import RoadmapRoute from "./routes/RoadmapRoute";

// The app's routes. "/" is the roadmap, guarded by RequireAuth; "/login" is the
// public sign-in landing. Data flows components → hooks → the yiv SDK → the API.
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginRoute />} />
        <Route path="/gallery" element={<GalleryRoute />} />
        <Route
          path="/"
          element={
            <RequireAuth>
              <RoadmapRoute />
            </RequireAuth>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
