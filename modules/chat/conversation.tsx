"use client";

import {demoChat} from "@/modules/portfolio/chat";
import { useMemo, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { Send } from "lucide-react";
import { io } from "socket.io-client";
import { useQuery, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/auth-store";
import type { ChatItem } from "./chat-data";

type Message = { id: number; sender: string; name: string; text: string; time: number };
type Contact = ChatItem & { latest: number | null; preview?: string; pinned: number; frequency: number; recent: number | null };

export function useChatHistory() {
  const key = useAuthStore(s => s.user?.id);
  const client = useQueryClient();
  const demo=useMemo(()=>key?.startsWith("showcase-") ? demoChat(key,()=>{void client.invalidateQueries({queryKey:["chat",key]})}) : null,[key,client]);
  const [onlineState, setConnected] = useState(false);
  const [socket] = useState(() => io(process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:3001", {
    autoConnect: false, withCredentials: true, forceNew: true,
  }));
  const { locale } = useParams<{ locale: string }>();
  const tr = (vi: string, en: string, ja: string) => locale === "vi" ? vi : locale === "ja" ? ja : en;
  useEffect(() => {
    if (!key || demo) return;
    function refresh() { void client.invalidateQueries({ queryKey: ["chat", key] }); }
    function list() { void client.invalidateQueries({ queryKey: ["chat", key, "list"] }); }
    function moments() { void client.invalidateQueries({ queryKey: ["moments", key] }); }
    function online() { setConnected(true); refresh(); moments(); }
    socket.on("moment:refresh", moments);
    function offline() { setConnected(false); }
    socket.on("connect", online);
    socket.on("disconnect", offline);
    socket.on("chat:refresh", list);
    socket.on("message:new", refresh);
    socket.connect();
    return () => {
      socket.off("moment:refresh", moments);
      socket.disconnect();
      socket.off("connect", online);
      socket.off("disconnect", offline);
      socket.off("chat:refresh", list);
      socket.off("message:new", refresh);
      client.removeQueries({ queryKey: ["chat", key] });
    };
  }, [socket, client, key, demo]);
  const connected=!!demo || onlineState;
  const transport=demo ?? socket;
  const list = useQuery<Contact[]>({
    queryKey: ["chat", key, "list"], enabled: connected && !!key,
    queryFn: async () => await transport.timeout(5000).emitWithAck("chat:list") as Contact[],
  });
  return { key, ready: list.isSuccess, items: list.data ?? [], connected, socket:transport, tr, locale };
}

export function Conversation({ chat, store }: { chat: ChatItem; store: ReturnType<typeof useChatHistory> }) {
  const { key, socket, connected, tr, locale } = store;
  const history = useInfiniteQuery({
    queryKey: ["chat", key, "history", chat.id], enabled: connected,
    initialPageParam: Number.MAX_SAFE_INTEGER,
    queryFn: async ({ pageParam }): Promise<Message[]> => {
      const rows = await socket.timeout(5000).emitWithAck("chat:history", { id: chat.id, before: pageParam });
      if (!Array.isArray(rows)) throw new Error("Unavailable");
      return rows;
    },
    getNextPageParam: rows => rows.length === 50 ? rows[0].id : undefined,
  });
  const messages = history.data?.pages.slice().reverse().flat() ?? [];
  const last = messages.at(-1)?.id;
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(false);
  const pending = useRef<{ text: string; nonce: string } | null>(null);
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
    if (last && connected) socket.emit("chat:read", { id: chat.id, last });
  }, [last, chat.id, connected, socket]);
  async function send() {
    const text = draft.trim();
    if (!text || !connected || sending) return;
    if (pending.current?.text !== text) pending.current = { text, nonce: crypto.randomUUID() };
    setSending(true);
    const ok = await socket.timeout(7000).emitWithAck("message:send", { id: chat.id, ...pending.current }).catch(() => false);
    setSending(false);
    setError(!ok);
    if (ok) {
      pending.current = null;
      setDraft("");
    }
  }
  return <>
    <p role="status" className="border-b px-3 py-2 text-center text-xs text-muted-foreground">
      {chat.id.startsWith("demo:") && tr("Dữ liệu mẫu · ", "Demo · ", "デモ · ")}
      {!connected ? tr("Mất kết nối","Disconnected","切断中") : chat.id.startsWith("demo:") && chat.type === "class"
        ? tr("Nhóm riêng để thử chat","Private test group","テストグループ") : chat.type === "class"
        ? tr("Nhóm chung cho mọi tài khoản","Open to all accounts","全員参加のグループ")
        : chat.online ? tr("Đang hoạt động","Online","オンライン") : tr("Ngoại tuyến","Offline","オフライン")}
    </p>
    <div ref={log} role="log" aria-label={chat.name} className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-3 text-sm">
      {history.isPending && <p>…</p>}
      {history.isError && <button onClick={() => history.refetch()}>{tr("Thử lại","Retry","再試行")}</button>}
      {history.hasNextPage && <button disabled={history.isFetching} onClick={() => history.fetchNextPage()}>{tr("Tin cũ hơn","Older messages","過去のメッセージ")}</button>}
      {history.isSuccess && !last && <p className="text-center text-muted-foreground">{tr("Chưa có tin nhắn","No messages yet","メッセージはありません")}</p>}
      {messages.map(({ id, sender, name, text, time }) => (
        <div key={id} className={`w-fit max-w-[85%] ${sender === key ? "ml-auto" : ""}`}>
          {sender !== key && <span className="text-xs text-muted-foreground">{name}</span>}
          <p className={`whitespace-pre-wrap rounded-2xl px-3 py-2 [overflow-wrap:anywhere] ${sender === key ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-muted"}`}>{text}</p>
          <time className="mt-1 block text-right text-[10px] text-muted-foreground">{new Date(time).toLocaleString(locale, { dateStyle: "short", timeStyle: "short" })}</time>
        </div>
      ))}
    </div>
    {error && <p role="alert" className="px-3 text-xs text-destructive">{tr("Không thể lưu tin nhắn.", "Unable to save message.", "保存できません。")}</p>}
    <form onSubmit={e => { e.preventDefault(); send(); }} className="flex items-end gap-2 border-t p-3">
      <textarea readOnly={sending} rows={2} maxLength={4000} value={draft} onChange={e => setDraft(e.target.value)}
        placeholder={tr("Nhập tin nhắn…", "Message…", "メッセージ…")} aria-label={tr("Tin nhắn", "Message", "メッセージ")}
        className="min-w-0 flex-1 resize-none rounded-xl border bg-background px-3 py-2 text-sm focus-visible:outline-primary"
        onKeyDown={e => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            send();
          }
        }} />
      <button disabled={!draft.trim() || sending || !connected} aria-label={tr("Gửi", "Send", "送信")} className="rounded-full bg-primary p-3 text-primary-foreground disabled:opacity-40"><Send size={17} /></button>
    </form>
  </>;
}
