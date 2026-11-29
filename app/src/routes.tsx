import { createBrowserRouter } from "react-router-dom";
import { AssetsPage, ComponentsPage, ConsolePage, PatientSamplePage } from "@/features/dev";
import { RolePickerPage } from "@/features/landing";
import { PatientPlaceholder } from "@/features/patient";
import { NotFoundPage, RolePlaceholder } from "@/features/RolePlaceholder";

// Screen map, 01_BUILD_SPEC section 5. Placeholders are replaced task by task (03_TASKS.md).
export const router = createBrowserRouter([
  { path: "/", element: <RolePickerPage /> },

  // Patient (A5, A11, A12)
  { path: "/p", element: <PatientPlaceholder screen="home" /> },
  { path: "/p/session", element: <PatientPlaceholder screen="session" /> },
  { path: "/p/done", element: <PatientPlaceholder screen="done" /> },
  { path: "/p/album", element: <PatientPlaceholder screen="album" /> },

  // Family (A13, A14)
  { path: "/g/onboarding", element: <RolePlaceholder role="guardian" title="consent.title" task="A13" /> },
  { path: "/g", element: <RolePlaceholder role="guardian" title="role.guardian" task="A14" guardianHome /> },
  { path: "/g/album", element: <RolePlaceholder role="guardian" title="g.album.title" task="A14" /> },
  { path: "/g/learn", element: <RolePlaceholder role="guardian" title="g.learn.title" task="A14" /> },
  { path: "/g/learn/:id", element: <RolePlaceholder role="guardian" title="g.learn.title" task="A14" /> },
  { path: "/g/consent", element: <RolePlaceholder role="guardian" title="consent.title" task="A13" /> },

  // ASHA worker (A15)
  { path: "/a", element: <RolePlaceholder role="asha" title="role.asha" task="A15" /> },
  { path: "/a/patient/:id", element: <RolePlaceholder role="asha" title="a.detail.title" task="A15" /> },
  { path: "/a/sync", element: <RolePlaceholder role="asha" title="a.sync" task="A15" /> },

  // Clinic (A16)
  { path: "/c", element: <RolePlaceholder role="clinic" title="role.clinic" task="A16" /> },
  { path: "/c/patient/:id", element: <RolePlaceholder role="clinic" title="c.record.title" task="A16" /> },

  // Presenter tools
  { path: "/dev/assets", element: <AssetsPage /> },
  { path: "/dev/components", element: <ComponentsPage /> },
  { path: "/dev/components/patient-sample", element: <PatientSamplePage /> },
  { path: "/dev/console", element: <ConsolePage /> },

  { path: "*", element: <NotFoundPage /> },
]);
