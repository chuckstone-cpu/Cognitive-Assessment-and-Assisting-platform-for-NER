import { Images } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button, FlowerRow, PackImage, PatientScreen } from "@/design";
import { useT } from "@/i18n";
import { usePack } from "@/pack";

/** Session finished (01_BUILD_SPEC section 7.4). The same six flowers every day (rule F2); no score. */
export function DonePage() {
  const pack = usePack();
  const navigate = useNavigate();
  const { tr } = useT();
  const body = tr("p.finished.body");
  const album = tr("p.album");
  return (
    <PatientScreen
      screenKey="done"
      instruction="p.finished.title"
      onHome={() => navigate("/p")}
      action={
        <Button size="xl" icon={Images} lang={album.lang} onPress={() => navigate("/p/album")}>
          {album.text}
        </Button>
      }
    >
      <div data-screen="done" className="flex flex-col items-center gap-4">
        <div style={{ height: "clamp(110px, calc(100vh - 480px), 320px)", aspectRatio: "16 / 9" }}>
          <PackImage id={pack.donePicture} size="hero" eager />
        </div>
        <FlowerRow count={6} size={64} />
        <p lang={body.lang} className="p-body text-ink">
          {body.text}
        </p>
      </div>
    </PatientScreen>
  );
}
