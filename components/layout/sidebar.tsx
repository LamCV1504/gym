"use client";

import Link from "@/components/layout/member-link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass, CalendarDays, Users, MessagesSquare,
  Dumbbell,
  Home,
  IdCard,
  Menu,
  X,
} from "lucide-react";
import { useSidebar } from "@/context/sidebar-context";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useMember } from "@/stores/demo-member";
import {branchMenu} from "@/modules/portfolio/operations";
import { leaveDemo } from "@/modules/portfolio/exit";
import { GymLogo } from "@/components/layout/logo";
import { CurrentPlanCard } from "@/modules/member/components/current-plan-card";

type Destination = { label: string; href: string; external?: boolean };
type Group = { label: string; icon: typeof Home; links: Destination[] };

const trainerGroups: Group[] = [
  {label:"Coaching",icon:Users,links:[{label:"My Clients",href:"/home?pt=clients"}]},
  {label:"Classes",icon:CalendarDays,links:[
    {label:"My Schedule",href:"/home?pt=schedule"},
    {label:"My Classes",href:"/home?pt=classes"},
    {label:"Attendance",href:"/home?pt=attendance"},
  ]},
  {label:"Connect",icon:MessagesSquare,links:[
    {label:"Community",href:"/feeds"},
    {label:"Messages",href:"/home?pt=messages"},
  ]},
];

const groups: Group[] = [
  {
    label: "Workout",
    icon: Dumbbell,
    links: [
      { label: "Goals & Phases", href: "/workout?tab=overview" },
      { label: "Daily Journal", href: "/workout?tab=history" },
    ],
  },
  {
    label: "Services",
    icon: IdCard,
    links: [
      { label: "Membership", href: "/membership" },
      { label: "Classes", href: "/classes" },
    ],
  },
  {
    label: "Explore",
    icon: Compass,
    links: [
      { label: "Exercise Library", href: "/explore" },
      { label: "Community", href: "/feeds" },
      { label: "About Faliz", href: "/about", external: true },
    ],
  },
];

const heading = "text-[11px] font-semibold uppercase tracking-[0.18em]";
const activeStyle =
  "bg-linear-to-r from-primary/15 to-primary/3 text-primary-text";
const row = cn(
  heading,
  "flex min-h-11 w-full items-center gap-3 rounded-xl text-muted-foreground transition-colors hover:bg-primary/8 hover:text-foreground",
);

function MenuGroup({
  group,
  current,
  prefix,
  collapsed,
}: {
  group: Group;
  current: string;
  prefix: string;
  collapsed: boolean;
}) {
  const active = group.links.some((link) => link.href === current);
  const [expanded, setExpanded] = useState(true);
  const [open, setOpen] = useState(false);
  const [previous, setPrevious] = useState(current);
  if (previous !== current) {
    setPrevious(current);
    if (active) setExpanded(true);
    setOpen(false);
  }

  const links = group.links.map(({ href, label, external }) => (
    <Link
      key={href}
      href={prefix + href}
      aria-current={current === href ? "page" : undefined}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      onClick={() => setOpen(false)}
      className={cn(
        "flex items-center justify-between rounded-lg px-3 py-2 text-[13px] text-muted-foreground hover:bg-primary/8 hover:text-foreground",
        current === href && activeStyle,
      )}
    >
      {label}
      {external && <ArrowUpRight size={14} aria-hidden="true" />}
    </Link>
  ));

  if (collapsed)
    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          openOnHover
          delay={120}
          closeDelay={180}
          aria-label={group.label}
          className={cn(
            row,
            "justify-center data-popup-open:bg-primary/10",
            active && activeStyle,
          )}
        >
          <group.icon size={18} />
        </PopoverTrigger>
        <PopoverContent
          side="right"
          align="start"
          sideOffset={12}
          className="w-48 gap-0 rounded-xl p-2"
        >
          <PopoverTitle
            className={cn(heading, "px-3 py-2 text-muted-foreground")}
          >
            {group.label}
          </PopoverTitle>
          {links}
        </PopoverContent>
      </Popover>
    );

  return (
    <div>
      <Button
        variant="custom"
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
        className={cn(row, "px-3", active && "text-primary-text")}
      >
        <group.icon size={17} />
        {group.label}
        <ChevronDown
          size={14}
          className={cn(
            "ml-auto transition-transform",
            !expanded && "-rotate-90",
          )}
        />
      </Button>
      {expanded && <div className="ml-7 space-y-0.5">{links}</div>}
    </div>
  );
}

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Button variant="ghost" size="icon" className="order-first md:hidden"
        aria-label="Menu" aria-expanded={open} onClick={() => setOpen(true)}>
        <Menu />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="inset-y-0 left-0 pr-4" onClick={event => {
          if (event.target instanceof Element && event.target.closest("a")) close();
        }}>
          <DialogTitle className="sr-only">Menu</DialogTitle>
          <Sidebar onClose={close} />
        </DialogContent>
      </Dialog>
    </>
  );
}

export function Sidebar({onClose}: {onClose?: () => void}) {
  const user = useMember();
  const { collapsed: compact, toggle } = useSidebar();
  const collapsed = !onClose && compact;
  const pathname = usePathname();
  const params = useSearchParams();
  if (!user) return null;

  const staff=user.id==="showcase-staff";
  const branch=staff||user.id==="showcase-branch-manager";
  const menu:Group[]=branch?[{label:"Operations",icon:IdCard,links:branchMenu(!staff)}]:user.role==="trainer"?trainerGroups:groups;
  const prefix = "/" + pathname.split("/")[1];
  const path = pathname.slice(prefix.length);
  const current =
    branch && path==="/home" && params.get("branch")?path+"?branch="+params.get("branch"):path === "/workout"
      ? params.has("history") ||
        ["history", "nutrition", "habits"].includes(params.get("tab") ?? "")
        ? "/workout?tab=history"
        : "/workout?tab=overview"
      : user.role === "trainer" && path === "/home" && params.get("pt") ? path+"?pt="+params.get("pt") : path;
  return (
    <aside className={cn("sticky top-0 self-start py-4 pl-4", !onClose && "hidden md:block")}>
      <div
        data-surface="glass"
        className={cn(
          "h-[calc(100dvh-2rem)] rounded-2xl flex flex-col relative transition-all duration-300",
          collapsed ? "w-16" : "w-56",
          "border border-transparent",
        )}
      >
        <div className="pointer-events-none absolute left-0 top-0 h-full w-px">
          <div className="w-full h-full bg-linear-to-b from-primary via-primary/60 to-transparent opacity-80 blur-sm" />
        </div>

        <div className="pointer-events-none absolute -left-10 top-0 h-full w-32 bg-[radial-gradient(circle_at_left,color-mix(in_oklab,var(--primary)_10%,transparent),transparent_70%)] blur-xl" />

        <Button
          aria-label={onClose ? "Close menu" : collapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={onClose ?? toggle}
          variant="ghost"
          className="text-primary-text absolute -right-3 top-6 z-20 w-7 h-7 rounded-full bg-card backdrop-blur-md shadow-lg flex items-center justify-center hover:scale-110 transition"
        >
          {onClose ? <X size={14} /> : collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </Button>

        <div
          className={cn(
            "px-4 pt-6 pb-4 flex items-center",
            collapsed ? "justify-center" : "justify-start",
          )}
        >
          <GymLogo collapsed={collapsed} />
        </div>

        <nav
          aria-label="Main"
          className="min-h-0 flex-1 space-y-2 overflow-y-auto px-2 [scrollbar-width:thin]"
        >
          {user.id.startsWith("showcase-") && (
            <Button
              variant="outline"
              className="w-full"
              title="Switch demo role"
              onClick={() => leaveDemo(prefix.slice(1),true)}
            >
              {collapsed
                ? "Demo"
                : "Demo / " +
                  (staff?"Staff":user.role === "admin"
                    ? "Branch Manager"
                    : user.role === "trainer"
                      ? "PT"
                      : "Member")}
            </Button>
          )}
          <Link
            href={prefix + "/home"}
            aria-label="Home"
            title={collapsed ? "Home" : undefined}
            aria-current={current === "/home" ? "page" : undefined}
            className={cn(
              row,
              collapsed ? "justify-center" : "px-3",
              current === "/home" && activeStyle,
            )}
          >
            <Home size={17} />
            {!collapsed && (staff?"Front Desk":branch||user.role==="trainer"?"Dashboard":"Home")}
          </Link>
          {menu.map((group) => (
            <MenuGroup
              key={group.label}
              group={group}
              prefix={prefix}
              current={current}
              collapsed={collapsed}
            />
          ))}
        </nav>
        {!collapsed && user.role === "member" && <CurrentPlanCard />}
      </div>
    </aside>
  );
}
