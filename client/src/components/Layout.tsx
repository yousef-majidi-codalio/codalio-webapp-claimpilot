import React, { useState, useEffect } from "react";
import { NavLink, Link, Outlet, Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  UserPlus,
  Sun,
  Moon,
  Menu,
  ShieldCheck,
  Briefcase,
  Sliders,
  BarChart3,
  FilePlus2,
  ClipboardList,
  Lock,
  ChevronDown,
} from "lucide-react";
import { useAuth, useOrganization, useUserRole, storage } from "@rhino-dev/rhino-react";
import { queryClient } from "../lib/api";
import { useCurrentUser, clearSessionUser } from "../lib/session";
import Footer from "./Footer";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { Button } from "./ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "./ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "./ui/sheet";

export interface LayoutProps {
  children?: React.ReactNode;
  roles?: string[];
  requireAuth?: boolean;
}

export function AppLayout({ children, roles = [], requireAuth = true }: LayoutProps) {
  return <Layout roles={roles} requireAuth={requireAuth}>{children}</Layout>;
}

export default function Layout({
  children,
  roles = [],
  requireAuth = false,
}: LayoutProps) {
  const [isDark, setIsDark] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, logout } = useAuth();
  const organizationSlug = useOrganization();
  const { hasRole, isLoading } = useUserRole();
  const { name: userName, email: userEmail, initials: userInitials } = useCurrentUser();

  useEffect(() => {
    const saved = storage.getItem("claimpilot-theme");
    if (saved === "dark") {
      document.documentElement.classList.add("dark");
      setIsDark(true);
    } else {
      document.documentElement.classList.remove("dark");
      setIsDark(false);
    }
  }, []);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    if (nextDark) {
      document.documentElement.classList.add("dark");
      storage.setItem("claimpilot-theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      storage.setItem("claimpilot-theme", "light");
    }
  };

  const handleSignOut = async () => {
    clearSessionUser();
    await logout();
    queryClient.clear();
    navigate("/login", { replace: true });
  };

  const mustAuthenticate = requireAuth || roles.length > 0;
  if (mustAuthenticate && (!isAuthenticated || !organizationSlug)) {
    return <Navigate to="/login" replace />;
  }

  if (roles.length > 0 && isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground p-6">
        <p className="text-sm text-muted-foreground">Checking your access level…</p>
      </div>
    );
  }

  const isManager = !isLoading && hasRole("claims_manager");
  const isAdjuster = !isLoading && hasRole("adjuster");
  const isPolicyholder = !isLoading && hasRole("policyholder");

  const allowed = roles.length === 0 || roles.some((role) => hasRole(role));
  if (mustAuthenticate && !allowed) {
    const fallbackHome = isManager
      ? "/admin/analytics"
      : isAdjuster
      ? "/adjuster/claims"
      : isPolicyholder
      ? "/dashboard"
      : "/login";
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground p-6">
        <div className="max-w-md w-full rounded-xl border border-border bg-card p-6 shadow-sm flex flex-col gap-3">
          <h1 className="text-lg font-bold text-foreground">403 Forbidden — Access Denied</h1>
          <p className="text-xs text-muted-foreground">
            Your role does not permit access to this workspace. Ask a Claims Operations Manager for access or switch accounts.
          </p>
          <div className="flex items-center gap-2 pt-2">
            <Button size="sm" onClick={() => navigate(fallbackHome)} className="text-xs">
              Return to My Workspace
            </Button>
            <Button variant="outline" size="sm" onClick={() => void handleSignOut()} className="text-xs">
              Switch Account
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const allPrimaryNavItems = [
    { to: "/", label: "Overview", icon: Home, show: true },
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, show: !isAuthenticated || isPolicyholder },
    { to: "/adjuster/claims", label: "Claims Queue", icon: ClipboardList, show: isAdjuster || isManager },
    { to: "/admin/analytics", label: "Analytics", icon: BarChart3, show: isManager },
    { to: "/admin/stp-rules", label: "STP Rules", icon: Sliders, show: isManager },
    { to: "/admin/audit-log", label: "Audit Log", icon: Lock, show: isManager },
    { to: "/login", label: "Sign In", icon: LogIn, show: !isAuthenticated },
    { to: "/register", label: "Register", icon: UserPlus, show: !isAuthenticated },
  ];
  const primaryNavItems = allPrimaryNavItems.filter((item) => item.show);

  const currentRoleLabel = isManager
    ? "Role: Claims Ops Admin"
    : isAdjuster
    ? "Role: Senior Adjuster"
    : isPolicyholder
    ? "Role: Policyholder"
    : location.pathname.startsWith("/adjuster")
    ? "Role: Senior Adjuster"
    : location.pathname.startsWith("/admin")
    ? "Role: Claims Ops Admin"
    : "Role: Policyholder";

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold shadow-xs">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <span className="font-heading text-lg font-bold tracking-tight text-foreground whitespace-nowrap">
                ClaimPilot
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-1" aria-label="Primary Navigation">
              {primaryNavItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  className={({ isActive }) =>
                    `flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted"
                    }`
                  }
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="hidden sm:inline-flex gap-2 text-xs">
                  <Briefcase className="h-3.5 w-3.5 text-primary" />
                  <span>{currentRoleLabel}</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64 bg-popover text-popover-foreground z-50">
                <DropdownMenuLabel className="text-xs text-muted-foreground">
                  Policyholder Workspace (Alex Rivera)
                </DropdownMenuLabel>
                <DropdownMenuItem onClick={() => navigate("/dashboard")} className="gap-2 cursor-pointer">
                  <LayoutDashboard className="h-4 w-4 text-primary" />
                  <span>My Policyholder Dashboard</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/claims/new")} className="gap-2 cursor-pointer">
                  <FilePlus2 className="h-4 w-4 text-emerald-600" />
                  <span>File Roadside FNOL Claim</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/claims/new/repair-shop")} className="gap-2 cursor-pointer">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  <span>Partner Repair Shop & Deductible</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="text-xs text-muted-foreground">
                  Adjuster Workspace (Brenda Vance)
                </DropdownMenuLabel>
                <DropdownMenuItem onClick={() => navigate("/adjuster/claims")} className="gap-2 cursor-pointer">
                  <ClipboardList className="h-4 w-4 text-primary" />
                  <span>Adjuster Triage Queue</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/adjuster/claims/CP-8910")} className="gap-2 cursor-pointer">
                  <Briefcase className="h-4 w-4 text-amber-600" />
                  <span>Split-Screen Adjudication Workbench</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="text-xs text-muted-foreground">
                  Claims Ops Admin (Marcus Chen)
                </DropdownMenuLabel>
                <DropdownMenuItem onClick={() => navigate("/admin/stp-rules")} className="gap-2 cursor-pointer">
                  <Sliders className="h-4 w-4 text-primary" />
                  <span>STP Rule Engine (&lt;$2,000 Auto)</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/admin/analytics")} className="gap-2 cursor-pointer">
                  <BarChart3 className="h-4 w-4 text-primary" />
                  <span>Carrier STP & Cycle Analytics</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/admin/audit-log")} className="gap-2 cursor-pointer">
                  <Lock className="h-4 w-4 text-destructive" />
                  <span>HIPAA PHI & Security Audit Log</span>
                </DropdownMenuItem>
                {isAuthenticated && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel className="text-xs text-muted-foreground">
                      Signed in as {userName} {userEmail ? `(${userEmail})` : ""}
                    </DropdownMenuLabel>
                    <DropdownMenuItem onClick={() => void handleSignOut()} className="gap-2 cursor-pointer text-destructive">
                      <LogOut className="h-4 w-4" />
                      <span>Sign Out</span>
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {isAuthenticated && (
              <div className="hidden sm:flex items-center gap-2">
                <Avatar className="h-8 w-8 border border-border">
                  <AvatarFallback className="text-xs font-semibold bg-primary/10 text-primary">
                    {userInitials}
                  </AvatarFallback>
                </Avatar>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleSignOut()}
                  className="gap-1.5 text-xs"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </Button>
              </div>
            )}

            <Button
              variant="default"
              size="sm"
              onClick={() => navigate("/claims/new")}
              className="hidden lg:inline-flex gap-1.5 text-xs"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              File Claim
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="h-9 w-9 text-muted-foreground hover:text-foreground"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden h-9 w-9" aria-label="Open menu">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72 bg-card text-card-foreground">
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-2 text-left">
                    <ShieldCheck className="h-5 w-5 text-primary" />
                    ClaimPilot Navigation
                  </SheetTitle>
                </SheetHeader>
                <div className="flex flex-col gap-1 mt-6">
                  {primaryNavItems.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === "/"}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 whitespace-nowrap rounded-md px-3 py-2.5 text-sm font-medium ${
                          isActive
                            ? "bg-primary/10 text-primary"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted"
                        }`
                      }
                    >
                      <item.icon className="h-4 w-4" />
                      {item.label}
                    </NavLink>
                  ))}
                  <div className="pt-4 mt-2 border-t border-border flex flex-col gap-1">
                    <p className="px-3 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Quick Workspaces
                    </p>
                    <Link
                      to="/claims/new"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted"
                    >
                      <FilePlus2 className="h-4 w-4 text-emerald-600" />
                      Guided FNOL Filing
                    </Link>
                    <Link
                      to="/adjuster/claims"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted"
                    >
                      <ClipboardList className="h-4 w-4 text-primary" />
                      Adjuster Queue
                    </Link>
                    <Link
                      to="/admin/stp-rules"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted"
                    >
                      <Sliders className="h-4 w-4 text-primary" />
                      STP Rules Config
                    </Link>
                    <Link
                      to="/admin/analytics"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted"
                    >
                      <BarChart3 className="h-4 w-4 text-primary" />
                      Carrier Analytics
                    </Link>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full min-w-0 px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        {children ?? <Outlet />}
      </main>

      <Footer />
    </div>
  );
}
