"use client";

import { useState } from "react";
import { Bell, MessageCircle, Globe, Moon, Sun } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { useTheme } from "@/theme/use-theme";

export function TopActions() {
  const [active, setActive] = useState<"message" | "notification" | null>(null);

  const { user } = useAuthStore();
  const { mode, setMode } = useTheme();

  return (
    <div className="absolute top-4 max-w-full z-999 flex items-center gap-3">
      <div className="flex flex-col items-start">
        <span className="text-sm font-semibold text-foreground">
          Hey, {user?.name} 👋
        </span>

        <p className="text-xs text-muted-foreground">{user?.role}</p>
      </div>
      <div className="flex items-center gap-2">
        <SmallButton icon={<Globe size={16} />} />
        <SmallButton
          icon={
            <>
              <Moon size={16} className="dark:hidden" />
              <Sun size={16} className="hidden dark:block" />
            </>
          }
          label="Toggle light/dark mode"
          onClick={() => setMode(mode === "dark" ? "light" : "dark")}
        />
      </div>

      {/* DIVIDER */}
      <div className="w-px h-6 bg-border" />

      {/* USER CONTROLS */}
      <div className="flex items-center gap-2">
        <IconButton
          icon={<MessageCircle size={18} />}
          // color="primary"
          active={active === "message"}
          onClick={() => setActive(active === "message" ? null : "message")}
        ></IconButton>

        <IconButton
          icon={<Bell size={18} />}
          active={active === "notification"}
          onClick={() =>
            setActive(active === "notification" ? null : "notification")
          }
          badge
        />

        {/* ACCOUNT */}
        <div
          className="flex items-center gap-2 px-2 py-1 rounded-xl 
          bg-accent backdrop-blur-xl border border-border"
        >
          {/* <Image
            // src={user?.avatar}
            alt="avatar"
            width={28}
            height={28}
            className="rounded-full object-cover"
          /> */}

          <div className="text-left leading-tight">
            <p className="text-sm text-foreground font-medium">{user?.name}</p>
            <p className="text-[11px] text-muted-foreground">{user?.role}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function IconButton({
  icon,
  active,
  onClick,
  badge,
}: {
  icon: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
  badge?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`
        relative w-9 h-9 flex items-center justify-center rounded-xl transition
        ${
          active
            ? "bg-primary/25 text-foreground shadow-md"
            : "text-muted-foreground hover:bg-primary/15"
        }
      `}
    >
      {icon}

      {badge && (
        <span className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full" />
      )}
    </button>
  );
}

function SmallButton({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label?: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="w-8 h-8 flex items-center justify-center rounded-lg
      bg-accent text-muted-foreground hover:bg-accent/80 transition"
    >
      {icon}
    </button>
  );
}
