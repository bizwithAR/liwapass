import { useState } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useSavedDiscoveries, type SavedDiscoveryType } from "@/lib/savedDiscoveries";
import { useVisitorAuth } from "@/lib/visitorAuth";

export function SavedDiscoveryButton({
  type,
  itemId,
  name,
  className = "",
}: {
  type: SavedDiscoveryType;
  itemId: string;
  name: string;
  className?: string;
}) {
  const navigate = useNavigate();
  const { user, checking } = useVisitorAuth();
  const { isSaved, toggle } = useSavedDiscoveries();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const saved = isSaved(type, itemId);

  async function activate() {
    if (!user) {
      navigate("/profile");
      return;
    }
    if (pending) return;
    setPending(true);
    setError("");
    try {
      await toggle(type, itemId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update saved discoveries.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        aria-label={user ? `${saved ? "Remove" : "Save"} ${name}${saved ? " from saved discoveries" : " to saved discoveries"}` : `Sign in to save ${name}`}
        aria-pressed={user ? saved : undefined}
        title={user ? (saved ? "Remove from Saved Discoveries" : "Save to Saved Discoveries") : "Sign in to save discoveries"}
        disabled={checking || pending}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void activate();
        }}
        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/60 bg-white/90 text-primary shadow-md backdrop-blur transition-colors hover:bg-white disabled:cursor-wait disabled:opacity-60 ${className}`}
      >
        {saved ? <BookmarkCheck className="h-5 w-5" aria-hidden="true" /> : <Bookmark className="h-5 w-5" aria-hidden="true" />}
      </button>
      {error ? <span role="status" className="sr-only">{error}</span> : null}
    </>
  );
}
