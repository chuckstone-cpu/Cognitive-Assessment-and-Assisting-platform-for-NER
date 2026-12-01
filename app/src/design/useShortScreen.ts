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
