"use client";

import { Hint } from "@/components/ui/tooltip";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";


import { usePathname } from "next/navigation";
import { FloatingMoments } from "@/modules/member/home/FloatingMoments";
import { MessageCircle, MessagesSquare, Sparkles, X } from "lucide-react";
import { useState } from "react";
import AiPanel from "@/components/common/ai-agent/AiPanel";
import { chats, type ChatItem } from "@/modules/chat/chat-data";

export type ChatPanel = "group" | "direct" | "ai" | null;

const groupChats = chats.filter((chat) => chat.type === "class");
const directChats = chats.filter((chat) => chat.type === "direct");

export function RightChatRail({
  expanded,
  onExpandedChange,
}: {
  expanded: ChatPanel;
  onExpandedChange: (panel: ChatPanel) => void;
}) {
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const home = usePathname().endsWith("/home");
  const selectedItems = expanded === "group" ? groupChats : directChats;

  function openChat(panel: "group" | "direct", chatId?: string) {
    setSelectedChat(chatId ?? null);
    onExpandedChange(expanded === panel && !chatId ? null : panel);
  }

  return (
    <>
      <aside aria-label="Chat rail" className="fixed bottom-4 right-4 top-20 z-40 flex w-14 flex-col gap-3 sm:right-6">
        <div className={`flex flex-col gap-3 overflow-y-auto [scrollbar-width:none] ${home && !expanded ? "mb-[min(26dvh,190px)]" : ""}`}>
        <RailBlock title="Group chat" icon={<MessagesSquare size={18} />} items={groupChats} active={expanded === "group"} onOpen={(id) => openChat("group", id)} />
        <RailBlock title="Personal chat" icon={<MessageCircle size={18} />} items={directChats} active={expanded === "direct"} onOpen={(id) => openChat("direct", id)} />
        </div>
        {home && <FloatingMoments hidden={!!expanded} />}
        <Hint text="AI Coach"><Button variant="custom" type="button" aria-label="AI Coach" aria-expanded={expanded === "ai"} onClick={() => onExpandedChange(expanded === "ai" ? null : "ai")} className={`mt-auto flex w-14 items-center justify-center rounded-2xl border border-border bg-popover/95 p-3 shadow-lg backdrop-blur-xl hover:bg-accent ${expanded === "ai" ? "text-primary-text" : "text-muted-foreground"}`}>
          <Sparkles size={20} />
        </Button></Hint>
      </aside>

      {(expanded === "group" || expanded === "direct") && (
        <section aria-label={expanded === "group" ? "Group chats" : "Personal chats"} className="fixed right-[5rem] top-20 z-40 w-[min(18rem,calc(100vw-6rem))] overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-xl sm:right-[5.5rem]">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold">{expanded === "group" ? "Group chat" : "Personal chat"}</h2>
            <Button variant="custom" type="button" aria-label="Close chat list" onClick={() => onExpandedChange(null)} className="rounded-lg p-1 text-muted-foreground hover:bg-accent hover:text-foreground"><X size={16} /></Button>
          </div>
          <div className="max-h-[calc(100dvh-10rem)] space-y-1 overflow-y-auto p-2">
            {selectedItems.map((chat) => (
              <Button variant="custom" key={chat.id} type="button" onClick={() => setSelectedChat(chat.id)} className={`flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left text-sm hover:bg-accent ${selectedChat === chat.id ? "bg-accent" : ""}`}>
                <ChatAvatar chat={chat} />
                <span className="flex-1 truncate">{chat.name}</span>
                {!!chat.unread && <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs text-primary-text">{chat.unread}</span>}
              </Button>
            ))}
          </div>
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

function RailBlock({
  title,
  icon,
  items,
  active,
  onOpen,
}: {
  title: string;
  icon: React.ReactNode;
  items: ChatItem[];
  active: boolean;
  onOpen: (chatId?: string) => void;
}) {
  return (
    <section aria-label={title} className="flex w-14 shrink-0 flex-col items-center gap-2 rounded-2xl border border-border bg-popover/95 p-2 shadow-lg backdrop-blur-xl">
      <Hint text={title}><Button variant="custom" type="button" aria-label={title} aria-expanded={active} onClick={() => onOpen()} className={`flex size-9 items-center justify-center rounded-xl hover:bg-accent ${active ? "bg-accent text-primary-text" : "text-muted-foreground"}`}>
        {icon}
      </Button></Hint>
      <span className="h-px w-7 bg-border" aria-hidden />
      {items.map((chat) => (
        <Hint key={chat.id} text={chat.name}><Button variant="custom" type="button" aria-label={`Open ${chat.name}`} onClick={() => onOpen(chat.id)} className="rounded-full transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-primary">
          <ChatAvatar chat={chat} />
        </Button></Hint>
      ))}
    </section>
  );
}

function ChatAvatar({ chat }: { chat: ChatItem }) {

  return (
    <span className="relative flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
      <Avatar src={chat.avatar} name={chat.name} className="size-9" />
      {!!chat.unread && <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-popover bg-primary" aria-label={`${chat.unread} unread`} />}
      {chat.online && <span className="absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-popover bg-success" aria-label="Online" />}
    </span>
  );
}
