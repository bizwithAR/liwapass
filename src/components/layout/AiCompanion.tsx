import { Link, useLocation } from "react-router-dom";
import "./ai-companion.css";

export default function AiCompanion() {
  const { pathname } = useLocation();
  if (pathname === "/liwa-ai" || pathname === "/scan" || pathname.startsWith("/admin") || pathname.startsWith("/business")) return null;

  return (
    <Link to="/liwa-ai" className="ai-companion" aria-label="Chat with Liwa AI">
      <img src="/liwa-ai/fennec-companion-512.png" alt="" loading="lazy" decoding="async" />
      <span className="ai-companion__tooltip" role="tooltip">Chat with Liwa AI</span>
    </Link>
  );
}
