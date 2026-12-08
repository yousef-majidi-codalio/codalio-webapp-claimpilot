import { KeyRound, Lock, ShieldCheck } from "lucide-react";
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { usePasswordRecover, useResetPassword } from "@rhino-dev/rhino-react";
import { formatApiError } from "../lib/errors";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Separator } from "../components/ui/separator";

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const recover = usePasswordRecover();
  const reset = useResetPassword();
  const [email, setEmail] = useState("alex.rivera@example.com");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRequestRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await recover.mutateAsync({ email: email.trim() });
      setMessage(`Password reset instructions sent to ${email.trim()}.`);
    } catch (err) {
      setError(formatApiError(err, "Unable to send password recovery email."));
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== passwordConfirmation) {
      setError("Password confirmation does not match.");
      return;
    }
    try {
      await reset.mutateAsync({
        token: token.trim(),
        email: email.trim(),
        password,
        password_confirmation: passwordConfirmation,
      });
      setMessage("Password reset complete. Redirecting to sign in…");
      setTimeout(() => navigate("/login"), 1000);
    } catch (err) {
      setError(formatApiError(err, "Unable to reset password."));
    }
  };

  return (
    <div className="w-full min-w-0 overflow-x-hidden">
      <Card className="max-w-xl mx-auto my-6 border border-border bg-card shadow-md">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <Badge className="bg-primary/10 text-primary border-primary/20 text-xs gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" />
              Account Security & Recovery
            </Badge>
            <Badge variant="outline" className="text-xs gap-1">
              <Lock className="h-3 w-3 text-emerald-600" />
              SOC2 + HIPAA Compliant
            </Badge>
          </div>
          <CardTitle className="text-2xl font-bold mt-2">
            Reset Your ClaimPilot Password
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Request a password recovery token or enter your reset token to set a new password.
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-5">
          <form onSubmit={(e) => void handleRequestRecovery(e)} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="recover-email" className="text-xs font-semibold">
                Registered Email Address
              </Label>
              <Input
                id="recover-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex.rivera@example.com"
              />
            </div>
            <Button type="submit" variant="outline" size="sm" disabled={recover.isPending} className="w-fit text-xs gap-1.5">
              <KeyRound className="h-3.5 w-3.5" />
              {recover.isPending ? "Sending Recovery Link…" : "Send Password Recovery Token"}
            </Button>
          </form>

          <Separator />

          <form onSubmit={(e) => void handleResetPassword(e)} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="reset-token" className="text-xs font-semibold">
                Recovery Token
              </Label>
              <Input
                id="reset-token"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste reset token"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="new-password" className="text-xs font-semibold">
                  New Password
                </Label>
                <Input
                  id="new-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 characters"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="confirm-password" className="text-xs font-semibold">
                  Confirm New Password
                </Label>
                <Input
                  id="confirm-password"
                  type="password"
                  value={passwordConfirmation}
                  onChange={(e) => setPasswordConfirmation(e.target.value)}
                  placeholder="Repeat password"
                />
              </div>
            </div>

            {message && <p className="text-xs font-medium text-emerald-600">{message}</p>}
            {error && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {error}
              </p>
            )}

            <Button type="submit" disabled={reset.isPending || !token.trim()} className="w-full text-xs">
              {reset.isPending ? "Updating Password…" : "Reset Password"}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="flex items-center justify-between border-t border-border pt-4 text-xs">
          <Link to="/login" className="text-primary font-medium hover:underline">
            Return to Sign In
          </Link>
          <Link to="/register" className="text-muted-foreground hover:text-foreground">
            Activate a Policyholder Account
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}

export default ResetPasswordPage;
