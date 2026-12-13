export type ChatItem = {
  id: string;
  name: string;
  type: "class" | "direct";
  unread?: number;
  online?: boolean;
  avatar?: string;
};

export const chats: ChatItem[] = [
  { id: "yoga", name: "Yoga Class", type: "class", unread: 2, avatar: "/gym1.jpg" },
  { id: "hiit", name: "HIIT Team", type: "class", avatar: "/inboy.jpg" },
  { id: "john", name: "John Doe", type: "direct", online: true, avatar: "/avatar1.jpg" },
  { id: "jane", name: "Jane Smith", type: "direct", avatar: "/avatar2.jpg" },
];
