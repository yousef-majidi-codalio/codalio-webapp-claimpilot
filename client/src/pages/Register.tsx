import { ArrowRight, Car, CheckCircle2, CreditCard, KeyRound, ShieldCheck, Wrench } from "lucide-react";
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, useAuth, useRegister } from "@rhino-dev/rhino-react";
import { formatApiError } from "../lib/errors";
import { setSessionUser } from "../lib/session";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
import { Checkbox } from "../components/ui/checkbox";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";

interface VerifiedPolicySummary {
  id: number;
  policy_number: string;
  vehicle_vin: string;
  vehicle_make_model_year: string;
  deductible: number;
  status: string;
  effective_date: string;
  expiration_date: string;
}

function RegisterSection0() {
  const navigate = useNavigate();
  const register = useRegister();
  const { login, setOrganization } = useAuth();
  const [fullName, setFullName] = useState("Alex Rivera");
  const [email, setEmail] = useState("new.claimant@example.com");
  const [policyNum, setPolicyNum] = useState("POL-2026-66004");
  const [vin, setVin] = useState("5J6RW2H89PL019284");
  const [dateOfBirth, setDateOfBirth] = useState("1991-04-12");
  const [password, setPassword] = useState("ClaimPilot2025!");
  const [otpCode, setOtpCode] = useState("");
  const [cardOnFile, setCardOnFile] = useState("Visa Signature •••• 4821 (Exp 09/28)");
  const [preferredShop, setPreferredShop] = useState("RS-104");
  const [consent, setConsent] = useState(true);
  const [verifiedPolicy, setVerifiedPolicy] = useState<VerifiedPolicySummary | null>(null);
  const [orgSlug, setOrgSlug] = useState<string | null>(null);
  const [invitationToken, setInvitationToken] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleRequestOtp = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      const res = await api.post("/policy_verifications", {
        full_name: fullName.trim(),
        policy_number: policyNum.trim(),
        date_of_birth: dateOfBirth.trim(),
        email: email.trim(),
      });
      setBusy(false);
      if (res.data?.policy) {
        setVerifiedPolicy(res.data.policy as VerifiedPolicySummary);
        if (res.data.policy.vehicle_vin) {
          setVin(res.data.policy.vehicle_vin);
        }
      }
      if (res.data?.organization_slug) {
        setOrgSlug(res.data.organization_slug);
      }
      setInfoMsg(
        res.data?.message ??
          `We sent a 6-digit verification code to ${email.trim()}.`
      );
      return true;
    } catch (err) {
      setBusy(false);
      setErrorMsg(formatApiError(err, "Policy number not found in active records."));
      return false;
    }
  };

  const handleVerifyOtp = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      const res = await api.post("/policy_verifications/verify", {
        email: email.trim(),
        code: otpCode.trim(),
      });
      setBusy(false);
      const token = res.data?.invitation_token ?? null;
      setInvitationToken(token);
      if (res.data?.organization_slug) {
        setOrgSlug(res.data.organization_slug);
      }
      setInfoMsg(
        res.data?.message ??
          "Policy verified. Finish creating your account to continue."
      );
      return token as string | null;
    } catch (err) {
      setBusy(false);
      setErrorMsg(formatApiError(err, "That verification code is not correct."));
      return null;
    }
  };

  const handleCompleteRegistration = async () => {
    setErrorMsg(null);
    if (password.length < 8) {
      setErrorMsg("Password must be at least 8 characters.");
      return;
    }

    let tokenToUse = invitationToken;
    if (!tokenToUse) {
      if (!verifiedPolicy) {
        const sent = await handleRequestOtp();
        if (!sent) return;
      }
      if (otpCode.trim().length > 0) {
        tokenToUse = await handleVerifyOtp();
        if (!tokenToUse) return;
      } else {
        setInfoMsg("Enter the 6-digit verification code dispatched to your email/SMS to finish registration.");
        return;
      }
    }

    setBusy(true);
    try {
      const regRes = await register.mutateAsync({
        token: tokenToUse,
        name: fullName.trim(),
        email: email.trim(),
        password,
        password_confirmation: password,
      });
      const resolvedOrg =
        (regRes as { organization_slug?: string } | undefined)?.organization_slug ||
        orgSlug ||
        "demo-org";
      setOrganization(resolvedOrg);

      const loginResult = await login(email.trim(), password);
      setBusy(false);
      if (loginResult.success) {
        if (loginResult.organization_slug) {
          setOrganization(loginResult.organization_slug);
        }
        setSessionUser(
          loginResult.user ?? { name: fullName.trim(), email: email.trim() }
        );
      }
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setBusy(false);
      setErrorMsg(formatApiError(err, "Registration could not be completed."));
    }
  };
  return (
    <section className="w-full">
      <Card className="max-w-2xl mx-auto my-6 border border-border bg-card shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge className="bg-emerald-600 text-white text-xs gap-1">
              <ShieldCheck className="h-3.5 w-3.5" />
              60-Second Roadside Onboarding
            </Badge>
            <Badge variant="outline" className="text-xs">
              Direct DRP Partner Payouts Enabled
            </Badge>
          </div>
          <CardTitle className="text-2xl font-bold mt-2">
            Activate Your Policyholder Account
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Link your auto policy number, VIN, and deductible payment card for instant roadside claim filing and direct certified repair shop payouts.
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-lg border border-border bg-muted/30 p-3 flex flex-col gap-1">
              <span className="font-semibold text-foreground flex items-center gap-1.5">
                <Car className="h-3.5 w-3.5 text-primary" />
                Instant VIN Match
              </span>
              <span className="text-muted-foreground">Auto-verifies your active policy & collision limits</span>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-3 flex flex-col gap-1">
              <span className="font-semibold text-foreground flex items-center gap-1.5">
                <CreditCard className="h-3.5 w-3.5 text-primary" />
                Deductible Card on File
              </span>
              <span className="text-muted-foreground">Seamless deductible collection upon STP approval</span>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-3 flex flex-col gap-1">
              <span className="font-semibold text-foreground flex items-center gap-1.5">
                <Wrench className="h-3.5 w-3.5 text-emerald-600" />
                Direct Shop Payout
              </span>
              <span className="text-muted-foreground">Net balance disbursed straight to certified shops</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-semibold">Full Legal Name</Label>
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-semibold">Email Address</Label>
              <Input value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-semibold">Auto Policy Number</Label>
              <Input aria-label="Policy number" value={policyNum} onChange={(e) => setPolicyNum(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-semibold">Vehicle VIN (17 Characters)</Label>
              <Input value={vin} onChange={(e) => setVin(e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-semibold">Policyholder Date of Birth</Label>
              <Input
                type="date"
                aria-label="Date of birth"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-semibold">Account Password (Min 8 Characters)</Label>
              <Input
                type="password"
                aria-label="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <div className="rounded-lg border border-border bg-muted/30 p-3 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5 text-primary" />
                Two-Factor Policy Verification (6-Digit OTP)
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => void handleRequestOtp()}
                className="h-7 text-xs"
              >
                Send Verification Code
              </Button>
            </div>

            {verifiedPolicy && (
              <div className="text-xs text-muted-foreground flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2">
                <span>
                  Verified Policy: <strong className="text-foreground">{verifiedPolicy.policy_number}</strong> •{" "}
                  {verifiedPolicy.vehicle_make_model_year} ({verifiedPolicy.vehicle_vin})
                </span>
                <Badge variant="secondary" className="text-[11px]">
                  Deductible ${verifiedPolicy.deductible} • {verifiedPolicy.status}
                </Badge>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <Input
                aria-label="Verification code"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="Enter 6-digit OTP code..."
                className="h-8 text-xs font-mono"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={busy || !otpCode.trim()}
                onClick={() => void handleVerifyOtp()}
                className="h-8 text-xs shrink-0"
              >
                {invitationToken ? "OTP Verified ✓" : "Verify OTP Code"}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-semibold">Deductible Payment Card on File</Label>
              <Input value={cardOnFile} onChange={(e) => setCardOnFile(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-semibold">Preferred Certified Partner Repair Shop</Label>
              <Select value={preferredShop} onValueChange={setPreferredShop}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose certified partner shop" />
                </SelectTrigger>
                <SelectContent className="bg-popover text-popover-foreground z-50">
                  <SelectItem value="RS-104">Metro Collision & EV Certified Center (#RS-104)</SelectItem>
                  <SelectItem value="RS-208">Bay Area Precision Auto Body & Glass (#RS-208)</SelectItem>
                  <SelectItem value="RS-312">Golden Gate OEM Collision Specialists (#RS-312)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <Checkbox id="stp-consent" checked={consent} onCheckedChange={(v) => setConsent(Boolean(v))} />
            <Label htmlFor="stp-consent" className="text-xs cursor-pointer">
              Enable Straight-Through Processing (STP) auto-disbursement to my selected partner repair shop and store my deductible card on file.
            </Label>
          </div>
          {infoMsg && (
            <p className="text-xs font-medium text-emerald-600">{infoMsg}</p>
          )}
          {errorMsg && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {errorMsg}
            </p>
          )}
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <Link to="/login" className="text-xs text-muted-foreground hover:text-foreground">
            Already registered? Sign in here
          </Link>
          <Button
            onClick={() => void handleCompleteRegistration()}
            disabled={!consent || busy || register.isPending}
            className="gap-2"
          >
            <CheckCircle2 className="h-4 w-4" />
            {busy || register.isPending
              ? "Verifying Policy…"
              : "Complete Registration & Go to Dashboard"}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </CardFooter>
      </Card>
    </section>
  );
}

export function RegisterPage() {
  return <Register />;
}

export default function Register() {
  return (
    <div className="w-full min-w-0 overflow-x-hidden">
      <div className="flex flex-col gap-6 lg:gap-8 w-full min-w-0">
        <RegisterSection0 />
      </div>
    </div>
  );
}
