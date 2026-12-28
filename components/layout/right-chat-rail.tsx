"use client";

import { Hint } from "@/components/ui/tooltip";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";


import { FloatingMoments } from "@/modules/member/home/FloatingMoments";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { MessageCircle, ArrowLeft, Pin, PinOff, UsersRound, Sparkles, X } from "lucide-react";

import AiPanel from "@/components/common/ai-agent/AiPanel";
import { Conversation, type useChatHistory } from "@/modules/chat/conversation";
import { type ChatItem } from "@/modules/chat/chat-data";

export type ChatPanel = "group" | "direct" | "conversation" | "ai" | null;

export function RightChatRail({
  store, selectedChat, setSelectedChat,
  expanded,
  onExpandedChange,
}: {
  store: ReturnType<typeof useChatHistory>;
  selectedChat: string | null;
  setSelectedChat: (id: string | null) => void;
  expanded: ChatPanel;
  onExpandedChange: (panel: ChatPanel) => void;
}) {

  const { tr } = store;
  const groupChats = store.items.filter((chat) => chat.type === "class");
  const directChats = store.items.filter((chat) => chat.type === "direct");


  const selected = expanded === "conversation" ? store.items.find(item => item.id === selectedChat) : undefined;
  const groupTitle = tr("Chat nhóm", "Group chat", "グループ");
  const directTitle = tr("Tin nhắn riêng", "Personal chat", "個人チャット");

  function openChat(chatId: string) {
    setSelectedChat(chatId);
    onExpandedChange("conversation");
  }

  function shortcuts(items: typeof store.items) {
    const sorted = [...items].sort((a,b) =>
      b.pinned - a.pinned || b.frequency - a.frequency || (b.recent ?? 0) - (a.recent ?? 0));
    // Seed a new account with available contacts until it has its own history.
    const active = sorted.filter(chat => chat.pinned || chat.frequency);
    return active.length ? active.filter((chat, index) => chat.pinned || index < 5) : sorted.slice(0, 3);
  }

  const rails = [
    { panel: "group", title: groupTitle, items: shortcuts(groupChats) },
    { panel: "direct", title: directTitle, items: shortcuts(directChats) },
  ] as const;

  return (
    <>
      <aside aria-label="Chat rail" className="fixed bottom-4 right-4 top-20 z-40 flex w-14 flex-col items-end gap-3 sm:right-6">
        <div className="mb-auto flex min-h-0 w-full flex-col items-center gap-3 overflow-y-auto overscroll-contain py-2 [scrollbar-width:none]">
          {rails.map(({ panel, title, items }) => items.length > 0 && (
            <section key={panel} aria-label={title} className="flex w-14 shrink-0 flex-col items-center gap-3 rounded-2xl bg-card/90 py-3 shadow-sm backdrop-blur-md">
              {items.map(chat => (
                <Hint key={chat.id} text={chat.name}>
                  <Button variant="custom" type="button" aria-label={chat.name} aria-expanded={selected?.id === chat.id}
                    onClick={() => openChat(chat.id)}
                    className="shrink-0 rounded-full shadow-sm transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-primary">
                    <ChatAvatar chat={chat} />
                  </Button>
                </Hint>
              ))}
            </section>
          ))}
        </div>
        <FloatingMoments hidden={!!expanded} />
        <Hint text="AI Coach"><Button variant="custom" type="button" aria-label="AI Coach" aria-expanded={expanded === "ai"} onClick={() => onExpandedChange(expanded === "ai" ? null : "ai")} className={`flex w-14 shrink-0 items-center justify-center rounded-2xl border border-border material-overlay p-3 shadow-lg hover:bg-accent ${expanded === "ai" ? "text-primary-text" : "text-muted-foreground"}`}>
          <Sparkles size={20} />
        </Button></Hint>
      </aside>

      {selected && (
        <section aria-label={selected.name}
          onKeyDown={e => { if (e.key === "Escape") onExpandedChange(null); }}
          className="fixed bottom-0 right-2 z-40 flex h-[min(30rem,calc(100dvh-5rem))] w-[calc(100vw-1rem)] flex-col overflow-hidden rounded-t-2xl material-overlay text-popover-foreground shadow-xl sm:right-[5.5rem] sm:w-88">
          <div className="flex items-center gap-2 border-b border-border px-3 py-3">
              <button aria-label={tr("Quay lại","Back","戻る")} onClick={() => onExpandedChange(selected.type === "class" ? "group" : "direct")} className="rounded-lg p-1 hover:bg-accent"><ArrowLeft size={18} /></button>
              <ChatAvatar chat={selected} />
            <h2 className="mr-auto truncate text-sm font-semibold">{selected.name}</h2>
            <button aria-label={tr("Đóng","Close","閉じる")} onClick={() => { setSelectedChat(null); onExpandedChange(null); }} className="rounded-lg p-1 hover:bg-accent"><X size={18} /></button>
          </div>
          <Conversation key={store.key + selected.id} chat={selected} store={store} />
        </section>
      )}

      {expanded === "ai" && (
        <div className="fixed bottom-4 right-[5rem] z-40 w-[min(18rem,calc(100vw-6rem))] sm:right-[5.5rem]">
          <AiPanel embedded onClose={() => onExpandedChange(null)} />
        </div>
      )}
    </>
  );
}

function ChatAvatar({ chat }: { chat: ChatItem }) {

  return (
    <span className="relative flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
      <Avatar src={chat.avatar} name={chat.name} className="size-9" />
      {chat.type === "class" && (
        <span className="absolute -right-1 -bottom-1 grid size-[18px] place-items-center rounded-full bg-primary text-primary-foreground shadow-sm">
          <UsersRound size={12} strokeWidth={2.5} aria-hidden="true" />
        </span>
      )}
      {!!chat.unread && <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-popover bg-primary" aria-label={`${chat.unread} unread`} />}
      {chat.type === "direct" && <span className={`absolute bottom-0 right-0 size-3 rounded-full border-2 border-popover ${chat.online ? "bg-success" : "bg-zinc-400"}`} aria-label={chat.online ? "Online" : "Offline"} />}
    </span>
  );
}

export function ChatMenu({store, expanded, onExpandedChange, setSelectedChat}: {
  store: ReturnType<typeof useChatHistory>;
  expanded: ChatPanel;
  onExpandedChange: (panel: ChatPanel) => void;
  setSelectedChat: (id: string | null) => void;
}) {
  const {tr} = store;
  const open = expanded === "group" || expanded === "direct";
  const selectedItems = store.items.filter(chat => chat.type === (expanded === "group" ? "class" : "direct"));
  const groupTitle = tr("Chat nhóm", "Group chat", "グループ");
  const directTitle = tr("Tin nhắn riêng", "Personal chat", "個人チャット");

  function openChat(chatId: string) {
    setSelectedChat(chatId);
    onExpandedChange("conversation");
  }

  return (
    <Popover open={open} onOpenChange={next => onExpandedChange(next ? "group" : null)}>
      <PopoverTrigger render={<Button variant="outline" size="icon" />}
        aria-label={tr("Tin nhắn","Messages","メッセージ")}
        className="size-9 rounded-xl bg-card shadow-md sm:size-10">
        <MessageCircle size={18} />
      </PopoverTrigger>
      <PopoverContent align="end" className="max-h-[70dvh] w-[min(23rem,90vw)] overflow-auto p-4">
        <div className="mb-2 flex rounded-xl bg-muted p-1">
          {(["group", "direct"] as const).map(panel => (
            <button type="button" key={panel} aria-pressed={expanded === panel}
              onClick={() => { setSelectedChat(null); onExpandedChange(panel); }}
              className="flex-1 rounded-lg px-2 py-1.5 text-xs font-medium aria-pressed:bg-background aria-pressed:shadow-sm">
              {panel === "group" ? groupTitle : directTitle}
            </button>
          ))}
        </div>
        {!store.connected && <p role="status" className="py-2 text-xs text-muted-foreground">{tr("Đang kết nối…","Connecting…","接続中…")}</p>}
        {store.connected && !selectedItems.length && <p className="py-2 text-xs text-muted-foreground">{tr("Chưa có người khác tham gia chat.","No other chat users yet.","他のユーザーはいません。")}</p>}
        {selectedItems.map(chat => (
          <div key={chat.id} className="flex items-center rounded-xl hover:bg-accent">
          <button type="button" onClick={() => openChat(chat.id)}
            className="flex min-w-0 flex-1 items-center gap-3 px-2 py-2 text-left text-sm">
            <ChatAvatar chat={chat} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{chat.name}</span>
              {chat.preview && <span className="block truncate text-xs text-muted-foreground">{chat.preview}</span>}
            </span>
            {!!chat.unread && <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs text-primary-text">{chat.unread}</span>}
          </button>
          <button type="button" disabled={!store.connected}
            aria-label={(chat.pinned ? tr("Bỏ ghim", "Unpin", "固定解除") : tr("Ghim", "Pin", "固定")) + " " + chat.name}
            onClick={() => store.socket.emit("chat:pin", { id: chat.id, pinned: !chat.pinned })}
            className="rounded-full p-2 text-muted-foreground hover:text-primary-text">
            {chat.pinned ? <PinOff size={16} className="text-primary-text" /> : <Pin size={16} />}
          </button>
          </div>
        ))}
      </PopoverContent>
    </Popover>
  );
}
