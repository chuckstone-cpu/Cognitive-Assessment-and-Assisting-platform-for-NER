import { Camera } from "lucide-react";
import { useState } from "react";
import { useT } from "@/i18n";
import { usePack } from "@/pack";
import { Button } from "./Button";
import { Dialog } from "./controls";

/**
 * "Photo credits" link and its dialog: author, licence and source of every pack photograph
 * (01_BUILD_SPEC section 6.4: a licence requirement). Shown in the footer of / and /g.
 */
export function PhotoCreditsButton() {
  const pack = usePack();
  const { tr } = useT();
  const [open, setOpen] = useState(false);
  const label = tr("ui.photoCredits");
  const head = (key: string) => {
    const h = tr(key);
    return (
      <th lang={h.lang} className="border-b-2 border-ink py-2 pr-4 text-left font-bold">
        {h.text}
      </th>
    );
  };
  const intro = tr("ui.photoCredits.intro");
  const openLink = tr("ui.photoCredits.open");
  const noAuthor = tr("ui.photoCredits.noAuthor");

  return (
    <>
      <Button variant="quiet" size="lg" icon={Camera} onPress={() => setOpen(true)} lang={label.lang}>
        {label.text}
      </Button>
      <Dialog open={open} wide title={<span lang={label.lang}>{label.text}</span>} onClose={() => setOpen(false)}>
        <p lang={intro.lang} className="mb-3 text-ink">
          {intro.text}
        </p>
        <table className="w-full border-collapse text-[14px]" data-credits>
          <thead>
            <tr>
              {head("ui.photoCredits.picture")}
              {head("ui.photoCredits.author")}
              {head("ui.photoCredits.licence")}
              {head("ui.photoCredits.source")}
            </tr>
          </thead>
          <tbody>
            {pack.assetOrder.map((id) => {
              const a = pack.assets[id];
              return (
                <tr key={id} data-credit={id} className="border-b border-line align-top">
                  <td className="py-2 pr-4 text-ink">{a.label_en}</td>
                  <td className="py-2 pr-4 text-ink [overflow-wrap:anywhere]">
                    {a.author.trim() || <span lang={noAuthor.lang} className="font-bold" data-no-author>{noAuthor.text}</span>}
                  </td>
                  <td className="py-2 pr-4">
                    {a.license_url ? (
                      <a href={a.license_url} target="_blank" rel="noreferrer" className="text-info underline">
                        {a.license}
                      </a>
                    ) : (
                      <span className="text-ink">{a.license}</span>
                    )}
                  </td>
                  <td className="py-2">
                    <a href={a.source_page} target="_blank" rel="noreferrer" lang={openLink.lang} className="font-bold text-info underline">
                      {openLink.text}
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Dialog>
    </>
  );
}
