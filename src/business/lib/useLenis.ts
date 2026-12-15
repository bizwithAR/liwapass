import { useEffect } from "react";
import Lenis from "lenis";

export default function useLenis() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ duration: 1.1, lerp: 0.1, smoothWheel: true, syncTouch: false, autoRaf: true });
    return () => lenis.destroy();
  }, []);
}
