import { createBrowserRouter, Link } from "react-router-dom";
import { AssetsPage } from "@/features/dev";

// Task A0 only: a setup check page. Task A3 replaces it with the role picker,
// and from then on every Assamese string comes from the pack through t().
function SetupPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <p data-testid="latin-line" className="text-[40px] font-bold">
        Xoworoni setup OK
      </p>
      <p data-testid="as-line" lang="as" className="text-[40px] font-bold">
        সোঁৱৰণী: মনত ৰখাৰ সংগী
      </p>
      <Link to="/dev/assets" className="text-[20px] font-bold text-info underline">
        Asset review gallery
      </Link>
    </main>
  );
}

export const router = createBrowserRouter([
  { path: "/", element: <SetupPage /> },
  { path: "/dev/assets", element: <AssetsPage /> },
]);
