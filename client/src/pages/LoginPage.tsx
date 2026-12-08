import { ArrowRight, BarChart3, Briefcase, Lock, LogIn, ShieldCheck, UserCheck } from "lucide-react";
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@rhino-dev/rhino-react";
import { queryClient } from "../lib/api";
import { setSessionUser } from "../lib/session";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
import { Checkbox } from "../components/ui/checkbox";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Separator } from "../components/ui/separator";

const DEMO_EMAIL_ALIASES: Record<string, string> = {
  "b.vance@claimpilot-ins.com": "viewer@example.com",
  "m.chen@claimpilot-ins.com": "administrator@example.com",
};

function LoginSection0() {
  const navigate = useNavigate();
  const { login, setOrganization } = useAuth();
  const [selectedEmail, setSelectedEmail] = useState("alex.rivera@example.com");
  const [password, setPassword] = useState("••••••••••••");
  const [remember, setRemember] = useState(true);
  const [targetRoute, setTargetRoute] = useState("/dashboard");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const personas = [
    {
      name: "Alex Rivera",
      email: "alex.rivera@example.com",
      role: "Policyholder (FNOL & Partner Repair Shop STP)",
      badge: "Active Policy #POL-2025-88419",
      targetRoute: "/dashboard",
      icon: UserCheck,
    },
    {
      name: "Brenda Vance",
      email: "b.vance@claimpilot-ins.com",
      role: "Senior Claims Adjuster (Concurrency Workbench)",
      badge: "Shared Queue & Active Docket",
      targetRoute: "/adjuster/claims",
      icon: Briefcase,
    },
    {
      name: "Marcus Chen",
      email: "m.chen@claimpilot-ins.com",
      role: "Claims Operations Manager",
      badge: "STP Rules & HIPAA Audit",
      targetRoute: "/admin/analytics",
      icon: BarChart3,
    },
  ];

  const handleSignIn = async (
    rawEmail: string,
    rawPassword: string,
    explicitRoute?: string
  ) => {
    setError(null);
    setBusy(true);
    const cleanEmail = rawEmail.trim();
    const resolvedPassword =
      rawPassword === "••••••••••••" ? "password" : rawPassword;
    const isDemoPw = resolvedPassword === "password";
    const authEmail =
      isDemoPw && DEMO_EMAIL_ALIASES[cleanEmail]
        ? DEMO_EMAIL_ALIASES[cleanEmail]
        : cleanEmail;

    const result = await login(authEmail, resolvedPassword);
    setBusy(false);

    if (!result.success) {
      setError(result.error ?? "Login failed. Please check your credentials.");
      return;
    }

    if (result.organization_slug) {
      setOrganization(result.organization_slug);
    }

    const matchedPersona = personas.find((p) => p.email === cleanEmail);
    setSessionUser(
      result.user ?? {
        name: matchedPersona?.name || authEmail.split("@")[0],
        email: cleanEmail,
      }
    );

    queryClient.clear();
    navigate(explicitRoute ?? "/post-login", { replace: true });
  };
  return (
    <section className="w-full">
      <Card className="max-w-xl mx-auto my-6 border border-border bg-card shadow-md">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <Badge className="bg-primary/10 text-primary border-primary/20 text-xs gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" />
              SSO & Multi-Role Enterprise Access
            </Badge>
            <Badge variant="outline" className="text-xs gap-1">
              <Lock className="h-3 w-3 text-emerald-600" />
              SOC2 + HIPAA Compliant
            </Badge>
          </div>
          <CardTitle className="text-2xl font-bold mt-2">
            Sign In to ClaimPilot
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Select a quick-demo persona below or enter your policy / enterprise credentials.
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-col gap-2.5">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              One-Click Demo Personas
            </Label>
            {personas.map((p) => {
              const isSelected = selectedEmail === p.email;
              return (
                <div
                  key={p.email}
                  onClick={() => {
                    setSelectedEmail(p.email);
                    setTargetRoute(p.targetRoute);
                  }}
                  className={`flex items-center justify-between rounded-xl border p-3.5 cursor-pointer transition-all ${
                    isSelected
                      ? "border-primary bg-primary/5 shadow-xs"
                      : "border-border bg-card hover:bg-muted/40"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <p.icon className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-foreground">{p.name}</span>
                        <Badge variant="secondary" className="text-[11px]">{p.badge}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{p.role} • {p.email}</p>
                    </div>
                  </div>
                  <Button
                    variant={isSelected ? "default" : "outline"}
                    size="sm"
                    disabled={busy}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedEmail(p.email);
                      setTargetRoute(p.targetRoute);
                      void handleSignIn(p.email, "password", p.targetRoute);
                    }}
                    className="h-8 text-xs gap-1 shrink-0"
                  >
                    Launch
                    <ArrowRight className="h-3 w-3" />
                  </Button>
                </div>
              );
            })}
          </div>

          <Separator />

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="login-email" className="text-xs font-semibold">
                Email or Policy Number
              </Label>
              <Input
                id="login-email"
                value={selectedEmail}
                onChange={(e) => setSelectedEmail(e.target.value)}
                placeholder="alex.rivera@example.com"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="login-password" className="text-xs font-semibold">
                Password / Passkey
              </Label>
              <Input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <div className="flex items-center gap-2">
                <Checkbox id="remember-me" checked={remember} onCheckedChange={(v) => setRemember(Boolean(v))} />
                <Label htmlFor="remember-me" className="text-xs cursor-pointer">
                  Keep my roadside session signed in
                </Label>
              </div>
              <div className="flex items-center gap-3">
                <Link to="/auth/reset-password" className="text-muted-foreground hover:text-foreground">
                  Forgot password?
                </Link>
                <Link to="/register" className="text-primary font-medium hover:underline">
                  Need to link a new policy?
                </Link>
              </div>
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3 border-t border-border pt-4">
          {error && (
            <p role="alert" className="text-xs font-medium text-destructive w-full text-center">
              {error}
            </p>
          )}
          <Button
            disabled={busy}
            onClick={() => {
              const isPersona = personas.some((p) => p.email === selectedEmail.trim());
              void handleSignIn(
                selectedEmail,
                password,
                isPersona ? targetRoute : "/post-login"
              );
            }}
            className="w-full gap-2"
          >
            <LogIn className="h-4 w-4" />
            {busy ? "Signing in…" : "Sign In & Open Selected Workspace"}
          </Button>
        </CardFooter>
      </Card>
    </section>
  );
}

export function LoginPage() {
  return <Login />;
}

export default function Login() {
  return (
    <div className="w-full min-w-0 overflow-x-hidden">
      <div className="flex flex-col gap-6 lg:gap-8 w-full min-w-0">
        <LoginSection0 />
      </div>
    </div>
  );
}
