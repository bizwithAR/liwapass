import { useEffect, useState, type ImgHTMLAttributes } from "react";
import { ImageOff } from "lucide-react";

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & { src?: string; tone?: string; quiet?: boolean };

/** An <img> that degrades to a soft tinted block if the URL is empty or broken. */
export function SafeImage({ src, tone, quiet, alt = "", className, style, ...rest }: Props) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);

  if (!src || failed) {
    return (
      <div
        role={alt ? "img" : undefined}
        aria-label={alt || undefined}
        className={className}
        style={{ ...style, background: tone || "var(--secondary)", display: "flex", alignItems: "center", justifyContent: "center" }}
      >
        {quiet ? null : <ImageOff className="h-6 w-6 opacity-40" style={{ color: "var(--foreground)" }} aria-hidden="true" />}
      </div>
    );
  }
  return <img src={src} alt={alt} className={className} style={style} onError={() => setFailed(true)} loading={rest.loading ?? "lazy"} decoding="async" {...rest} />;
}
