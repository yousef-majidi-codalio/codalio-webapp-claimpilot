import { ArrowRight, Car, CheckCircle2, CreditCard, ShieldCheck, Wrench } from "lucide-react";
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
import { Checkbox } from "../components/ui/checkbox";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";

function RegisterSection0() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("Alex Rivera");
  const [email, setEmail] = useState("alex.rivera@example.com");
  const [policyNum, setPolicyNum] = useState("POL-2025-88419");
  const [vin, setVin] = useState("5J6RW2H89PL019284");
  const [cardOnFile, setCardOnFile] = useState("Visa Signature •••• 4821 (Exp 09/28)");
  const [preferredShop, setPreferredShop] = useState("RS-104");
  const [consent, setConsent] = useState(true);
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
              <Input value={policyNum} onChange={(e) => setPolicyNum(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-semibold">Vehicle VIN (17 Characters)</Label>
              <Input value={vin} onChange={(e) => setVin(e.target.value)} />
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
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <Link to="/login" className="text-xs text-muted-foreground hover:text-foreground">
            Already registered? Sign in here
          </Link>
          <Button onClick={() => navigate("/dashboard")} disabled={!consent} className="gap-2">
            <CheckCircle2 className="h-4 w-4" />
            Complete Registration & Go to Dashboard
            <ArrowRight className="h-4 w-4" />
          </Button>
        </CardFooter>
      </Card>
    </section>
  );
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
