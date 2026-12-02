import { useEffect, useState } from "react";

/**
 * True on short screens (height 700px or less, such as 1024x600). Inside the fixed patient zones they have
 * about 250px of content height, so some games switch to a more compact layout.
 */
export function useShortScreen(): boolean {
  const query = "(max-height: 700px)";
  const [short, setShort] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setShort(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return short;
}

/** The content height available inside the patient zones under a one-line instruction. */
export function useContentHeight(): number {
  const read = () => (typeof window === "undefined" ? 449 : window.innerHeight - 268 - 24 - 59);
  const [h, setH] = useState(read);
  useEffect(() => {
    const on = () => setH(read());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return h;
}

/**
 * True on narrow screens (width 1000px or less, such as a tablet held upright at 800x1280). Rule L10: the
 * same zones are kept and the content rows simply stack.
 */
export function useNarrowScreen(): boolean {
  const query = "(max-width: 1000px)";
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setNarrow(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return narrow;
}

/** The viewport width, kept up to date. */
export function useViewportWidth(): number {
  const [w, setW] = useState(() => (typeof window === "undefined" ? 1280 : window.innerWidth));
  useEffect(() => {
    const on = () => setW(window.innerWidth);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return w;
}
