import { ArrowRight, Car, CheckCircle2, Clock, CreditCard, FilePlus2, PhoneCall, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import React from "react";
import { useNavigate } from "react-router-dom";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
import { Progress } from "../components/ui/progress";
import { Separator } from "../components/ui/separator";

function DashboardSection0() {
  const navigate = useNavigate();
  return (
    <section className="bg-card border border-border rounded-xl p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 shadow-sm w-full">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="bg-emerald-600 text-white text-xs gap-1">
            <ShieldCheck className="h-3.5 w-3.5" />
            Active Policy #POL-2025-88419
          </Badge>
          <Badge variant="secondary" className="text-xs gap-1">
            <Car className="h-3.5 w-3.5 text-primary" />
            2023 Honda CR-V Hybrid (VIN: 5J6RW2H89PL019284)
          </Badge>
          <Badge variant="outline" className="text-xs gap-1">
            <Wrench className="h-3.5 w-3.5 text-emerald-600" />
            Latest Claim: Approved — Disbursed to Metro Collision
          </Badge>
        </div>
        <h1 className="text-2xl font-bold text-foreground">
          Welcome back, Alex Rivera
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Manage your active claims, track certified partner repair bay dispatch, or file a new roadside claim in under 4 minutes.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate("/claims/new/repair-shop")}
          className="gap-1.5 text-xs"
        >
          <Wrench className="h-3.5 w-3.5 text-primary" />
          Certified Partner Repair Shops
        </Button>
        <Button
          size="sm"
          onClick={() => navigate("/claims/new")}
          className="gap-1.5 text-xs"
        >
          <FilePlus2 className="h-4 w-4" />
          File Roadside FNOL Claim
        </Button>
      </div>
    </section>
  );
}

function DashboardSection1() {
  const navigate = useNavigate();
  return (
    <section className="flex flex-col gap-4 w-full">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-foreground">
          Active & Recent Claims with Certified Repair Shop Dispatch Tracking
        </h2>
        <Badge variant="outline" className="text-xs">2 Claims on Policy #POL-2025-88419</Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-2 border-emerald-500/30 bg-card shadow-sm flex flex-col justify-between">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge className="bg-emerald-600 text-white text-xs gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                STP Auto-Approved & Disbursed
              </Badge>
              <span className="text-xs font-mono text-muted-foreground">Claim #CP-8842 • Filed May 12, 2025</span>
            </div>
            <CardTitle className="text-lg font-bold mt-2">
              Rear-End Bumper Impact — 2023 Honda CR-V Hybrid
            </CardTitle>
            <CardDescription className="text-xs">
              Qualified under Rule #STP-101 (&lt;$2,000, LangGraph Fraud Score 12/100)
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-3 text-xs">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="font-medium text-foreground">Repair Dispatch Progress: Bay #4 Reserved & OEM Parts Ordered</span>
                <span className="font-mono font-semibold text-emerald-600">75%</span>
              </div>
              <Progress value={75} className="h-2" />
            </div>

            <div className="rounded-lg border border-border bg-muted/30 p-3 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Wrench className="h-3.5 w-3.5 text-primary" />
                  Selected DRP Shop:
                </span>
                <span className="font-semibold text-foreground">Metro Collision & EV Center (#RS-104)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <CreditCard className="h-3.5 w-3.5 text-primary" />
                  Deductible Charged:
                </span>
                <span className="font-semibold text-foreground">$500.00 (Visa •••• 4821)</span>
              </div>
              <Separator className="my-1" />
              <div className="flex items-center justify-between">
                <span className="font-semibold text-foreground">Net Disbursed Directly to Shop:</span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">$920.00 (of $1,420.00 Gross)</span>
              </div>
            </div>
          </CardContent>

          <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/claims/CP-8842/status")}
              className="text-xs gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5" />
              STP Pipeline Log
            </Button>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate("/claims/CP-8842")}
                className="text-xs"
              >
                Claim Dossier
              </Button>
              <Button
                size="sm"
                onClick={() => navigate("/claims/CP-8842/approved")}
                className="text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                Dispatch & Receipt
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </CardFooter>
        </Card>

        <Card className="border-border bg-card shadow-sm flex flex-col justify-between">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="secondary" className="text-xs gap-1">
                <Clock className="h-3.5 w-3.5 text-primary" />
                Completed & Closed Archive
              </Badge>
              <span className="text-xs font-mono text-muted-foreground">Claim #CP-7419 • Oct 18, 2024</span>
            </div>
            <CardTitle className="text-lg font-bold mt-2">
              Front Windshield Rock Chip & Acoustic Glass Replacement
            </CardTitle>
            <CardDescription className="text-xs">
              Comprehensive Glass STP Auto-Approved • Lifetime Calibration Warranty Active
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-3 text-xs">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="font-medium text-foreground">Repair Completed & Final Quality Sign-Off</span>
                <span className="font-mono font-semibold text-emerald-600">100%</span>
              </div>
              <Progress value={100} className="h-2" />
            </div>

            <div className="rounded-lg border border-border bg-muted/30 p-3 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Certified Facility:</span>
                <span className="font-semibold text-foreground">Bay Area Precision Auto Body & Glass (#RS-208)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Comprehensive Deductible Paid:</span>
                <span className="font-semibold text-foreground">$250.00 (Visa •••• 4821)</span>
              </div>
              <Separator className="my-1" />
              <div className="flex items-center justify-between">
                <span className="font-semibold text-foreground">Net Disbursed Directly to Shop:</span>
                <span className="font-mono font-bold text-foreground">$640.00 (of $890.00 Gross)</span>
              </div>
            </div>
          </CardContent>

          <CardFooter className="flex items-center justify-between border-t border-border pt-3">
            <span className="text-xs text-muted-foreground">Warranty Certificate #WC-2024-7419</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/claims/CP-8842")}
              className="text-xs gap-1"
            >
              View Dossier
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardFooter>
        </Card>
      </div>
    </section>
  );
}

function DashboardSection2() {
  const navigate = useNavigate();
  return (
    <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full">
      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Plain-Language Coverage & Deductibles
          </CardTitle>
          <CardDescription className="text-xs">
            Policy #POL-2025-88419 • Effective through 12/31/2025
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2.5 text-xs">
          <div className="flex items-center justify-between rounded-lg border border-border p-2.5">
            <span className="text-muted-foreground">Collision Deductible</span>
            <span className="font-semibold text-foreground">$500.00 (Auto-collected on STP)</span>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border p-2.5">
            <span className="text-muted-foreground">Comprehensive / Glass Deductible</span>
            <span className="font-semibold text-foreground">$250.00</span>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border p-2.5">
            <span className="text-muted-foreground">Medical Payments (MedPay PHI)</span>
            <span className="font-semibold text-foreground">$10,000 / person</span>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border p-2.5">
            <span className="text-muted-foreground">Rental & Courtesy Loaner</span>
            <span className="font-semibold text-foreground">$50/day up to $1,500</span>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-primary" />
              Payment Method on File
            </CardTitle>
            <Badge className="bg-emerald-600 text-white text-[11px]">Verified</Badge>
          </div>
          <CardDescription className="text-xs">
            Used for seamless deductible collection upon STP claim approval
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col justify-between gap-4 text-xs">
          <div className="rounded-lg border border-border bg-muted/30 p-3 flex flex-col gap-1">
            <p className="font-semibold text-foreground">Visa Signature •••• 4821</p>
            <p className="text-muted-foreground">Cardholder: Alex Rivera • Exp 09/2028</p>
            <p className="text-emerald-600 font-medium mt-1 flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Authorized for instant STP deductible collection
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/claims/new/repair-shop")}
            className="w-full text-xs"
          >
            Update Deductible Payment Card
          </Button>
        </CardContent>
      </Card>

      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Wrench className="h-4 w-4 text-primary" />
              Preferred Certified Repair Shop
            </CardTitle>
            <Badge variant="secondary" className="text-[11px]">Partner #RS-104</Badge>
          </div>
          <CardDescription className="text-xs">
            Receives direct RTP net settlement payouts & automated work orders
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col justify-between gap-4 text-xs">
          <div className="rounded-lg border border-border bg-muted/30 p-3 flex flex-col gap-1">
            <p className="font-semibold text-foreground">Metro Collision & EV Certified Center</p>
            <p className="text-muted-foreground">1240 Harrison St, San Francisco, CA 94103</p>
            <p className="text-emerald-600 font-medium mt-1">
              Lifetime Workmanship Warranty + Free Loaner Vehicle
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/claims/new/repair-shop")}
            className="w-full text-xs"
          >
            Browse Certified Repair Directory
          </Button>
        </CardContent>
      </Card>
    </section>
  );
}

export default function Dashboard() {
  return (
    <div className="w-full min-w-0 overflow-x-hidden">
      <div className="flex flex-col gap-6 lg:gap-8 w-full min-w-0">
        <DashboardSection0 />
        <DashboardSection1 />
        <DashboardSection2 />
      </div>
    </div>
  );
}
