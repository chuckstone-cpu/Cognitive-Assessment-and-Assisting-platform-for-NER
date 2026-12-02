import { createBrowserRouter } from "react-router-dom";
import { AssetsPage, ComponentsPage, ConsolePage, PatientSamplePage } from "@/features/dev";
import { ConsentPage, FamilyAlbumPage, GuardianHomePage, LessonPage, LessonsPage, OnboardingPage } from "@/features/guardian";
import { AlertDetailPage, AlertsPage, SyncPage } from "@/features/asha";
import { RolePickerPage } from "@/features/landing";
import { AlbumPage, DonePage, HomePage, SessionPage } from "@/features/patient";
import { NotFoundPage, RolePlaceholder } from "@/features/RolePlaceholder";

// Screen map, 01_BUILD_SPEC section 5. Placeholders are replaced task by task (03_TASKS.md).
export const router = createBrowserRouter([
  { path: "/", element: <RolePickerPage /> },

  // Patient
  { path: "/p", element: <HomePage /> },
  { path: "/p/session", element: <SessionPage /> },
  { path: "/p/done", element: <DonePage /> },
  { path: "/p/album", element: <AlbumPage /> },

  // Family (A13, A14)
  { path: "/g/onboarding", element: <OnboardingPage /> },
  { path: "/g", element: <GuardianHomePage /> },
  { path: "/g/album", element: <FamilyAlbumPage /> },
  { path: "/g/learn", element: <LessonsPage /> },
  { path: "/g/learn/:id", element: <LessonPage /> },
  { path: "/g/consent", element: <ConsentPage /> },

  // ASHA worker (A15)
  { path: "/a", element: <AlertsPage /> },
  { path: "/a/patient/:id", element: <AlertDetailPage /> },
  { path: "/a/sync", element: <SyncPage /> },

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
