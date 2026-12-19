import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Bot, Compass, LoaderCircle, Menu, MessageSquare, Plus, Send, Sparkles, Trash2, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import { getSupabase } from "@/lib/supabase";
import { useVisitorAuth } from "@/lib/visitorAuth";
import "./liwa-ai.css";

type Conversation = { id: string; title: string; updated_at: string };
type Message = { id: string; role: "user" | "assistant"; content: string; created_at: string };

const STARTERS = [
  "What should I know before visiting Liwa?",
  "Suggest a relaxed day around Al Dhafra.",
  "What are some family-friendly UAE travel ideas?",
  "How can I prepare for a desert drive?",
];

function shortTitle(text: string) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > 58 ? `${clean.slice(0, 57).trimEnd()}…` : clean;
}

export default function LiwaAI() {
  const { user, checking, enabled } = useVisitorAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [loadingChats, setLoadingChats] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const refreshConversations = useCallback(async () => {
    if (!user) return;
    setLoadingChats(true);
    try {
      const sb = await getSupabase();
      const { data, error: queryError } = await sb
        .from("liwa_ai_conversations")
        .select("id,title,updated_at")
        .order("updated_at", { ascending: false })
        .limit(60);
      if (queryError) throw queryError;
      setConversations((data ?? []) as Conversation[]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load saved conversations.");
    } finally {
      setLoadingChats(false);
    }
  }, [user?.id]);

  useEffect(() => {
    setConversations([]);
    setMessages([]);
    setConversationId(null);
    setError("");
    if (user) void refreshConversations();
  }, [user?.id, refreshConversations]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: sending ? "auto" : "smooth", block: "end" });
  }, [messages, sending]);

  useEffect(() => {
    if (mobileOpen) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  const startNewChat = useCallback(() => {
    if (sending) return;
    setConversationId(null);
    setMessages([]);
    setDraft("");
    setError("");
    setMobileOpen(false);
    window.setTimeout(() => textareaRef.current?.focus(), 40);
  }, [sending]);

  async function openConversation(id: string) {
    if (sending) return;
    setConversationId(id);
    setMessages([]);
    setError("");
    setMobileOpen(false);
    setLoadingMessages(true);
    try {
      const sb = await getSupabase();
      const { data, error: queryError } = await sb
        .from("liwa_ai_messages")
        .select("id,role,content,created_at")
        .eq("conversation_id", id)
        .order("created_at", { ascending: true });
      if (queryError) throw queryError;
      setMessages((data ?? []) as Message[]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not open this conversation.");
    } finally {
      setLoadingMessages(false);
    }
  }

  async function deleteConversation(event: MouseEvent<HTMLButtonElement>, conversation: Conversation) {
    event.stopPropagation();
    if (sending || !window.confirm(`Delete “${conversation.title}”? This also removes its messages.`)) return;
    setError("");
    try {
      const sb = await getSupabase();
      const { error: deleteError } = await sb.from("liwa_ai_conversations").delete().eq("id", conversation.id);
      if (deleteError) throw deleteError;
      setConversations((current) => current.filter((item) => item.id !== conversation.id));
      if (conversationId === conversation.id) {
        setConversationId(null);
        setMessages([]);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete this conversation.");
    }
  }

  async function sendMessage(text = draft) {
    const content = text.trim();
    if (!content || sending || !user) return;
    setDraft("");
    setError("");
    setSending(true);
    let activeId = conversationId;
    let placeholderId = "";
    let completedText = "";

    try {
      const sb = await getSupabase();
      if (!activeId) {
        const { data: created, error: createError } = await sb
          .from("liwa_ai_conversations")
          .insert({ owner_id: user.id, title: shortTitle(content) || "New conversation" })
          .select("id,title,updated_at")
          .single();
        if (createError) throw createError;
        activeId = created.id;
        setConversationId(activeId);
        setConversations((current) => [created as Conversation, ...current.filter((item) => item.id !== created.id)]);
      }

      const { data: savedUserMessage, error: insertError } = await sb
        .from("liwa_ai_messages")
        .insert({ conversation_id: activeId, role: "user", content })
        .select("id,role,content,created_at")
        .single();
      if (insertError) throw insertError;

      const contextMessages = [...messages, savedUserMessage as Message].slice(-20).map(({ role, content: messageContent }) => ({ role, content: messageContent }));
      placeholderId = `stream-${crypto.randomUUID()}`;
      setMessages((current) => [...current, savedUserMessage as Message, { id: placeholderId, role: "assistant", content: "", created_at: new Date().toISOString() }]);

      const { data: sessionData, error: sessionError } = await sb.auth.getSession();
      if (sessionError || !sessionData.session?.access_token) throw new Error("Sign in again to continue your chat.");
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionData.session.access_token}` },
        body: JSON.stringify({ messages: contextMessages }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || "Liwa AI could not reply. Please try again.");
      }
      if (!response.body) throw new Error("The streaming response was unavailable. Please try again.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let assistantText = "";
      let finished = false;
      const consumeLine = (line: string) => {
        if (!line.startsWith("data:")) return;
        const payload = line.slice(5).trim();
        if (!payload) return;
        if (payload === "[DONE]") { finished = true; return; }
        try {
          const event = JSON.parse(payload);
          const delta = event.choices?.[0]?.delta?.content;
          if (typeof delta === "string" && delta) {
            assistantText += delta;
            setMessages((current) => current.map((message) => message.id === placeholderId ? { ...message, content: assistantText } : message));
          }
          if (event.error) throw new Error("Groq reported a streaming error.");
        } catch (parseError) {
          if (parseError instanceof SyntaxError) return;
          throw parseError;
        }
      };
      while (!finished) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          consumeLine(line);
          if (finished) break;
        }
      }
      buffer += decoder.decode();
      if (buffer.trim()) consumeLine(buffer);
      if (!assistantText.trim()) throw new Error("Liwa AI returned an empty response. Please try again.");
      completedText = assistantText;

      const { data: savedAssistant, error: saveAssistantError } = await sb
        .from("liwa_ai_messages")
        .insert({ conversation_id: activeId, role: "assistant", content: assistantText })
        .select("id,role,content,created_at")
        .single();
      if (saveAssistantError) {
        setMessages((current) => current.map((message) => message.id === placeholderId ? { ...message, content: assistantText } : message));
        throw new Error("The answer arrived, but could not be saved. Check your connection and try again.");
      }
      setMessages((current) => current.map((message) => message.id === placeholderId ? savedAssistant as Message : message));
      await sb.from("liwa_ai_conversations").update({ updated_at: new Date().toISOString() }).eq("id", activeId);
      await refreshConversations();
    } catch (reason) {
      if (placeholderId) setMessages((current) => completedText
        ? current.map((message) => message.id === placeholderId ? { ...message, content: completedText } : message)
        : current.filter((message) => message.id !== placeholderId));
      setError(reason instanceof Error ? reason.message : "Something went wrong. Please try again.");
    } finally {
      setSending(false);
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage();
  }

  function onComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  }

  if (checking) return <main className="liwa-ai liwa-ai--loading" aria-busy="true"><LoaderCircle className="liwa-ai__spinner" />Loading your Liwa AI account…</main>;
  if (!enabled || !user) {
    return (
      <main className="liwa-ai liwa-ai--gate">
        <Link to="/" className="liwa-ai__back"><ArrowLeft /> Back to Liwa Pass</Link>
        <section className="liwa-ai__gate-card">
          <span className="liwa-ai__brand-mark"><Compass /></span>
          <p className="liwa-ai__eyebrow">YOUR LIWA PASS TRAVEL GUIDE</p>
          <h1>Meet Liwa AI</h1>
          <p>{!enabled ? "Liwa AI needs the existing Supabase service to be configured." : "Sign in to start chatting. Your conversations are private to your Liwa Pass account and stay available when you return."}</p>
          {enabled ? <Link to="/profile" className="liwa-ai__gate-button">Continue to sign in <ArrowLeft className="liwa-ai__gate-arrow" /></Link> : null}
          <Link to="/" className="liwa-ai__quiet-link">Explore Liwa Pass</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="liwa-ai" aria-label="Liwa AI travel assistant">
      {mobileOpen ? <button className="liwa-ai__scrim" type="button" aria-label="Close conversation history" onClick={() => setMobileOpen(false)} /> : null}
      <aside className={`liwa-ai__sidebar${mobileOpen ? " is-open" : ""}`} aria-label="Conversation history">
        <div className="liwa-ai__sidebar-top">
          <Link to="/" className="liwa-ai__brand" aria-label="Liwa Pass home">
            <span className="liwa-ai__brand-mark"><Compass /></span>
            <span><strong>Liwa AI</strong><small>Your travel guide</small></span>
          </Link>
          <button type="button" className="liwa-ai__icon-button liwa-ai__mobile-close" aria-label="Close history" onClick={() => setMobileOpen(false)}><X /></button>
        </div>
        <button type="button" className="liwa-ai__new-chat" onClick={startNewChat} disabled={sending}><Plus /> New chat</button>
        <div className="liwa-ai__history-heading">RECENT CONVERSATIONS</div>
        <div className="liwa-ai__history-list">
          {loadingChats ? <p className="liwa-ai__history-note">Loading conversations…</p> : conversations.length ? conversations.map((conversation) => (
            <div key={conversation.id} className={`liwa-ai__history-item${conversationId === conversation.id ? " is-current" : ""}`}>
              <button type="button" className="liwa-ai__history-open" onClick={() => { void openConversation(conversation.id); }} disabled={sending}>
                <MessageSquare /><span>{conversation.title}</span>
              </button>
              <button type="button" className="liwa-ai__delete-chat" title={`Delete ${conversation.title}`} aria-label={`Delete ${conversation.title}`} onClick={(event) => { void deleteConversation(event, conversation); }} disabled={sending}><Trash2 /></button>
            </div>
          )) : <p className="liwa-ai__history-note">Your saved chats will appear here.</p>}
        </div>
        <div className="liwa-ai__sidebar-bottom"><span className="liwa-ai__online-dot" /> Private to your Liwa Pass account</div>
      </aside>

      <section className="liwa-ai__main">
        <header className="liwa-ai__topbar">
          <button type="button" className="liwa-ai__icon-button liwa-ai__mobile-menu" aria-label="Open conversation history" onClick={() => setMobileOpen(true)}><Menu /></button>
          <div className="liwa-ai__mobile-title"><span className="liwa-ai__brand-mark"><Compass /></span><span>Liwa AI</span></div>
          <Link to="/liwa-ai" className="liwa-ai__active-guide" aria-current="page" aria-label="AI Guide, current page"><Sparkles /><span>AI Guide</span></Link>
          <button type="button" className="liwa-ai__top-new" onClick={startNewChat} disabled={sending}><Plus /><span>New chat</span></button>
        </header>

        <div className="liwa-ai__messages" data-lenis-prevent>
          {loadingMessages ? <div className="liwa-ai__loading-thread"><LoaderCircle className="liwa-ai__spinner" />Opening conversation…</div> : messages.length === 0 ? (
            <div className="liwa-ai__welcome">
              <span className="liwa-ai__welcome-icon"><Sparkles /></span>
              <p className="liwa-ai__eyebrow">YOUR AI TRAVEL GUIDE</p>
              <h1>Where would you like<br className="hidden sm:block" /> to wander?</h1>
              <p className="liwa-ai__welcome-copy">Ask about Liwa, Al Dhafra or anywhere your journey takes you. I’ll help you explore thoughtfully and tell you when something needs checking.</p>
              <div className="liwa-ai__prompts">
                {STARTERS.map((prompt) => <button key={prompt} type="button" onClick={() => { void sendMessage(prompt); }} disabled={sending}><span>{prompt}</span><ArrowLeft /></button>)}
              </div>
            </div>
          ) : (
            <div className="liwa-ai__thread">
              {messages.map((message) => (
                <article key={message.id} className={`liwa-ai__message liwa-ai__message--${message.role}`}>
                  {message.role === "assistant" ? <span className="liwa-ai__assistant-avatar"><Bot /></span> : null}
                  <div className="liwa-ai__message-body">
                    {message.role === "assistant" ? <span className="liwa-ai__message-label">Liwa AI</span> : null}
                    {message.role === "assistant" ? (
                      <div className="liwa-ai__markdown">
                        {message.content ? <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]} rehypePlugins={[rehypeSanitize]} components={{ a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a> }}>{message.content}</ReactMarkdown> : sending ? <span className="liwa-ai__typing" aria-label="Liwa AI is typing"><i /><i /><i /></span> : null}
                      </div>
                    ) : <p>{message.content}</p>}
                  </div>
                </article>
              ))}
              <div ref={endRef} />
            </div>
          )}
        </div>

        <div className="liwa-ai__composer-wrap">
          {error ? <div className="liwa-ai__error" role="alert"><span>{error}</span><button type="button" onClick={() => setError("")} aria-label="Dismiss error"><X /></button></div> : null}
          <form className="liwa-ai__composer" onSubmit={onSubmit}>
            <textarea ref={textareaRef} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={onComposerKeyDown} placeholder="Ask Liwa AI about your next adventure…" rows={1} maxLength={6000} disabled={sending} aria-label="Message Liwa AI" />
            <button type="submit" className="liwa-ai__send" disabled={sending || !draft.trim()} aria-label="Send message">{sending ? <LoaderCircle className="liwa-ai__spinner" /> : <Send />}</button>
          </form>
          <p className="liwa-ai__disclaimer">Liwa AI can make mistakes. Check time-sensitive details directly before you travel.</p>
        </div>
      </section>
    </main>
  );
}
