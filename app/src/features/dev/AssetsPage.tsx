import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { IconTile, LangToggle, PackImage, iconByName } from "@/design";
import { assetUrl, usePack, type PackAsset } from "@/pack";

// Asset review gallery (01_BUILD_SPEC section 7.15). This page is how the human checks pictures.

const MIN_BYTES = 20_000;

type FileInfo =
  | { state: "loading" }
  | { state: "missing" }
  | { state: "ok"; bytes: number; width: number; height: number };

/** Reads the downloaded file itself: its size on disk and its pixel size. */
function useFileInfo(url: string): FileInfo {
  const [info, setInfo] = useState<FileInfo>({ state: "loading" });
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const res = await fetch(url);
        const blob = await res.blob();
        if (!res.ok || !blob.type.startsWith("image/")) throw new Error("not an image");
        const bitmap = await createImageBitmap(blob);
        if (live) setInfo({ state: "ok", bytes: blob.size, width: bitmap.width, height: bitmap.height });
        bitmap.close();
      } catch {
        if (live) setInfo({ state: "missing" });
      }
    })();
    return () => {
      live = false;
    };
  }, [url]);
  return info;
}

function Badge({ tone, children }: { tone: "bad" | "warn" | "plain"; children: React.ReactNode }) {
  const tones = {
    bad: "bg-primary text-primary-ink border-primary",
    warn: "bg-warn-soft text-ink border-warn",
    plain: "bg-card text-ink-soft border-line",
  };
  return (
    <span className={`inline-block rounded-small border px-2 py-0.5 text-[13px] font-bold ${tones[tone]}`}>{children}</span>
  );
}

function AssetCell({ asset }: { asset: PackAsset }) {
  const pack = usePack();
  const info = useFileInfo(assetUrl(pack, asset));
  const tooSmall = info.state === "ok" && info.bytes < MIN_BYTES;
  const bad = info.state === "missing" || tooSmall;

  return (
    <article
      data-asset={asset.id}
      data-file-state={info.state}
      data-bad={bad || undefined}
      className={`flex flex-col gap-2 rounded-large border bg-card p-3 [overflow-wrap:anywhere] ${bad ? "border-[3px] border-primary" : "border-line"}`}
    >
      <PackImage id={asset.id} size="tile" eager />
      {info.state === "missing" && <Badge tone="bad">FILE MISSING</Badge>}
      {tooSmall && <Badge tone="bad">UNDER 20 kB</Badge>}
      <code className="text-[14px] font-bold text-ink">{asset.id}</code>
      <div>
        <div lang="as" className="text-[22px] font-semibold text-ink">
          {asset.label_as}
        </div>
        <div className="text-[14px] text-ink-soft">{asset.label_roman}</div>
        <div className="text-[16px] text-ink">{asset.label_en}</div>
      </div>
      <p className="text-[13px] text-ink">
        <span className="font-bold">Must show: </span>
        {asset.must_show}
      </p>
      <div className="flex flex-wrap gap-1">
        {asset.uses.map((u) => (
          <Badge key={u} tone="plain">
            {u}
          </Badge>
        ))}
        {asset.focus !== "center" && <Badge tone="plain">focus: {asset.focus}</Badge>}
      </div>
      {asset.quality_note && <Badge tone="warn">Tile or thumb only: {asset.quality_note}</Badge>}
      <p className="mt-auto text-[13px] text-ink-soft">
        {asset.license} · {asset.author}
        <br />
        <span data-file-size>
          {info.state === "ok" && `${info.width} x ${info.height} px · ${Math.round(info.bytes / 1000)} kB`}
          {info.state === "loading" && "reading file"}
          {info.state === "missing" && "no file"}
        </span>
        <br />
        <a href={asset.source_page} target="_blank" rel="noreferrer" className="font-bold text-info underline">
          Source page
        </a>
      </p>
    </article>
  );
}

function FilterSelect(props: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center gap-2 text-[16px] font-bold">
      {props.label}
      <select
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        className="h-12 rounded-small border-2 border-ink bg-card px-3 font-normal"
      >
        <option value="">All</option>
        {props.options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}

export function AssetsPage() {
  const pack = usePack();
  const [params, setParams] = useSearchParams();
  const category = params.get("category") ?? "";
  const use = params.get("use") ?? "";
  const sheet = params.get("view") === "sheet";

  const all = pack.assetOrder.map((id) => pack.assets[id]);
  const categories = [...new Set(all.map((a) => a.category))];
  const uses = [...new Set(all.flatMap((a) => a.uses))].sort();
  const shown = all.filter((a) => (!category || a.category === category) && (!use || a.uses.includes(use)));

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  // Contact sheet: pictures and ids only, in manifest order, for a quick visual pass.
  if (sheet) {
    return (
      <main data-sheet className="grid grid-cols-6 gap-x-2 bg-surface px-2">
        {shown.map((a) => (
          <div key={a.id} className="h-[230px]">
            <PackImage id={a.id} size="tile" eager className="!w-[200px]" />
            <code className="block text-[14px] font-bold">{a.id}</code>
          </div>
        ))}
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1280px] p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[28px] font-bold">Asset review gallery</h1>
        <LangToggle />
      </div>
      <p className="mt-1 text-[16px] text-ink-soft">
        Pack: {pack.name.en}. Showing <span data-shown-count>{shown.length}</span> of {all.length} pictures. Compare each
        picture with its "Must show" sentence.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-6">
        <FilterSelect label="Category" value={category} options={categories} onChange={(v) => setParam("category", v)} />
        <FilterSelect label="Used for" value={use} options={uses} onChange={(v) => setParam("use", v)} />
        <button
          type="button"
          onClick={() => setParam("view", "sheet")}
          className="h-12 rounded-small border-2 border-ink bg-card px-4 text-[16px] font-bold"
        >
          Contact sheet
        </button>
      </div>

      {categories
        .filter((c) => shown.some((a) => a.category === c))
        .map((c) => {
          const items = shown.filter((a) => a.category === c);
          return (
            <section key={c} data-category={c} className="mt-8">
              <h2 className="text-[20px] font-semibold">
                {c} ({items.length})
              </h2>
              <div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
                {items.map((a) => (
                  <AssetCell key={a.id} asset={a} />
                ))}
              </div>
            </section>
          );
        })}

      <section data-self-test className="mt-12 border-t-2 border-line pt-6">
        <h2 className="text-[20px] font-semibold">Self-test</h2>
        <p className="mt-1 text-[16px] text-ink-soft">
          A picture id that is not in the manifest must show a red MISSING box. Things with no photograph use an icon
          tile.
        </p>
        <div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
          <div className="rounded-large border border-line bg-card p-3">
            <PackImage id="does_not_exist" size="tile" />
            <code className="mt-2 block text-[14px]">PackImage id="does_not_exist"</code>
          </div>
          <div className="rounded-large border border-line bg-card p-3">
            <PackImage id={pack.assetOrder[0]} size="tile" showLabel showRoman />
            <code className="mt-2 block text-[14px]">PackImage showLabel showRoman</code>
          </div>
          {pack.iconItems.map((item) => (
            <div key={item.id} className="rounded-large border border-line bg-card p-3">
              <IconTile icon={iconByName(item.icon)} label={<span lang="as">{item.label_as}</span>} />
              <p className="text-center text-[14px] text-ink-soft">
                {item.label_en} · icon {item.icon}
              </p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
