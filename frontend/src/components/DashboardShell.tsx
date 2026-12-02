import React from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  SidebarHeader,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  LayoutDashboard,
  Images,
  Smile,
  Wind,
  Puzzle,
  CalendarDays,
  MessageSquare,
  ClipboardList,
  Map as MapIcon,
  BarChart3,
  Users,
  Sparkles,
  Wand2,
  LogOut,
  User as UserIcon,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { NotificationsProvider, useNotifications } from "@/contexts/NotificationsContext";
import { NotificationBell } from "@/components/NotificationBell";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface NavItem {
  to: string;
  labelEn: string;
  labelKn: string;
  icon: React.ComponentType<{ className?: string }>;
}

const patientNav: { labelEn: string; labelKn: string; items: NavItem[] }[] = [
  {
    labelEn: "Overview",
    labelKn: "ಸಾರಾಂಶ",
    items: [
      { to: "/patient", labelEn: "Dashboard", labelKn: "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್", icon: LayoutDashboard },
      { to: "/progress", labelEn: "Progress", labelKn: "ಪ್ರಗತಿ", icon: BarChart3 },
      { to: "/roadmap", labelEn: "Roadmap", labelKn: "ಮಾರ್ಗಸೂಚಿ", icon: MapIcon },
      { to: "/profile", labelEn: "Profile", labelKn: "ಪ್ರೊಫೈಲ್", icon: UserIcon },
      { to: "/messages", labelEn: "Messages", labelKn: "ಸಂದೇಶಗಳು", icon: MessageSquare },
    ],
  },
  {
    labelEn: "Practice",
    labelKn: "ಅಭ್ಯಾಸ",
    items: [
      { to: "/picture-naming", labelEn: "Picture Naming", labelKn: "ಚಿತ್ರ ಸಂವಹನ", icon: Images },
      { to: "/oral-motor", labelEn: "Oral-Motor", labelKn: "ಮುಖ ವ್ಯಾಯಾಮ", icon: Smile },
      { to: "/breathing", labelEn: "Breathing", labelKn: "ಉಸಿರಾಟ", icon: Wind },
      { to: "/matching", labelEn: "Matching", labelKn: "ಜೋಡಿ ಆಟ", icon: Puzzle },
    ],
  },
];

const therapistNav: { labelEn: string; labelKn: string; items: NavItem[] }[] = [
  {
    labelEn: "Overview",
    labelKn: "ಸಾರಾಂಶ",
    items: [
      { to: "/therapist", labelEn: "Dashboard", labelKn: "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್", icon: LayoutDashboard },
    ],
  },
  {
    labelEn: "Care",
    labelKn: "ಆರೈಕೆ",
    items: [
      { to: "/appointments", labelEn: "Schedule", labelKn: "ವೇಳಾಪಟ್ಟಿ", icon: CalendarDays },
      { to: "/messages", labelEn: "Messages", labelKn: "ಸಂದೇಶಗಳು", icon: MessageSquare },
      { to: "/therapist/templates", labelEn: "Templates", labelKn: "ಟೆಂಪ್ಲೇಟ್‌ಗಳು", icon: Wand2 },
    ],
  },
];

function AppSidebar() {
  const { user, logout } = useAuth();
  const { language } = useLanguage();
  const { unreadMessages } = useNotifications();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const isKn = language === "kn";

  const groups = user?.role === "therapist" ? therapistNav : patientNav;


  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border bg-sidebar/95 backdrop-blur-xl">
      <SidebarHeader className="px-3.5 py-4 border-b border-sidebar-border/50">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 shrink-0 rounded-2xl bg-gradient-to-br from-primary via-primary/80 to-accent flex items-center justify-center shadow-lg shadow-primary/30 text-primary-foreground">
            <Sparkles className="h-5 w-5" />
          </div>
          {!collapsed && (
            <div className="flex flex-col min-w-0">
              <span className="font-heading font-extrabold text-sm tracking-tight truncate text-sidebar-foreground">
                AIISH Mysuru
              </span>
              <span className="text-[10px] text-primary font-bold uppercase tracking-wider truncate">
                Speech Therapy Suite
              </span>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        {groups.map((group) => (
          <SidebarGroup key={group.labelEn}>
            {!collapsed && (
              <SidebarGroupLabel className="text-[10px] uppercase tracking-widest text-sidebar-foreground/80 font-semibold">
                {isKn ? group.labelKn : group.labelEn}
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const active = pathname === item.to;
                  return (
                    <SidebarMenuItem key={item.to}>
                      <SidebarMenuButton asChild isActive={active}>
                        <NavLink
                          to={item.to}
                          className={({ isActive }) =>
                            `flex items-center gap-2.5 rounded-lg text-sidebar-foreground ${isActive
                              ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                              : "hover:bg-sidebar-accent/60"
                            }`
                          }
                        >
                          <item.icon className="h-4 w-4 shrink-0" />
                          {!collapsed && <span className="text-sm">{isKn ? item.labelKn : item.labelEn}</span>}
                          {item.to === "/messages" && unreadMessages > 0 && (
                            <Badge className="ml-auto h-4 min-w-4 px-1 bg-primary text-primary-foreground text-[10px]">
                              {unreadMessages}
                            </Badge>
                          )}
                        </NavLink>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="p-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 rounded-lg p-2 hover:bg-sidebar-accent/60 transition w-full text-left">
              <Avatar className="h-8 w-8 shrink-0">
                <AvatarFallback className="bg-gradient-to-br from-primary to-accent text-primary-foreground text-xs font-bold">
                  {user?.name?.[0]?.toUpperCase() ?? "U"}
                </AvatarFallback>
              </Avatar>
              {!collapsed && (
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="text-xs font-semibold truncate">{user?.name ?? "User"}</span>
                  <span className="text-[10px] text-sidebar-foreground/60 capitalize">{user?.role}</span>
                </div>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="right" className="w-48">
            <DropdownMenuLabel>{user?.name}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate("/profile")}>
              <UserIcon className="h-4 w-4 mr-2" /> {isKn ? "ಪ್ರೊಫೈಲ್ ನವೀಕರಿಸಿ" : "Update profile"}
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-destructive"
              onClick={async () => {
                const loginPath = user?.role ? `/login?role=${user.role}` : "/login";
                await logout();
                navigate(loginPath);
              }}
            >
              <LogOut className="h-4 w-4 mr-2" /> {isKn ? "ಲಾಗ್ ಔಟ್" : "Log out"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

interface DashboardShellProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function DashboardShell({ title, subtitle, actions, children }: DashboardShellProps) {
  return (
    <NotificationsProvider>
      <SidebarProvider>
        <div className="min-h-screen flex w-full ambient-bg">
          <AppSidebar />
          <div className="flex-1 flex flex-col min-w-0">
            <div className="sticky top-3 left-3 z-30 self-start px-3 pt-3">
              <SidebarTrigger className="rounded-lg bg-background/70 backdrop-blur-xl border border-border/50 shadow-sm" />
            </div>
            <motion.main
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="flex-1 px-4 sm:px-8 lg:px-10 py-6 w-full max-w-none"
            >
              {title && (
                <div className="mb-6 flex items-center justify-between gap-4 flex-wrap border-b border-border/40 pb-4">
                  <div className="min-w-0">
                    <h1 className="font-heading font-extrabold text-2xl sm:text-3xl tracking-tight truncate">{title}</h1>
                    {subtitle && <p className="text-xs sm:text-sm text-muted-foreground truncate mt-0.5">{subtitle}</p>}
                  </div>
                  <div className="flex items-center gap-2">{actions}<NotificationBell /><ThemeSwitcher /></div>
                </div>
              )}
              {children}
            </motion.main>
          </div>
        </div>
      </SidebarProvider>
    </NotificationsProvider>

  );
}
