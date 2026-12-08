import { ArrowRight, Car, CheckCircle2, Clock, CreditCard, FilePlus2, PhoneCall, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import React from "react";
import { useNavigate } from "react-router-dom";
import { useModelIndex } from "@rhino-dev/rhino-react";
import { useCurrentUser, formatCurrency, type ClaimRecord } from "../lib/session";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
import { Progress } from "../components/ui/progress";
import { Separator } from "../components/ui/separator";

interface PolicyRow {
  id: number;
  policy_number?: string | null;
  vehicle_vin?: string | null;
  vehicle_make_model_year?: string | null;
  deductible?: number | string | null;
  comprehensive_deductible?: number | string | null;
  medpay_limit?: number | string | null;
  rental_coverage?: string | null;
  expiration_date?: string | null;
  payment_method_label?: string | null;
  payment_method_expires?: string | null;
  payment_method_verified?: boolean | null;
  repair_shop_id?: number | null;
}

interface ShopRow {
  id: number;
  name?: string | null;
  partner_code?: string | null;
  street_address?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
}

function DashboardSection0() {
  const navigate = useNavigate();
  const { name: userName } = useCurrentUser();
  const claimsQuery = useModelIndex<ClaimRecord>("claims");
  const policiesQuery = useModelIndex<PolicyRow>("insurance_policies");
  const primaryPolicy = policiesQuery.data?.data?.[0];
  const latestClaim = claimsQuery.data?.data?.[0];
  return (
    <section className="bg-card border border-border rounded-xl p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 shadow-sm w-full">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="bg-emerald-600 text-white text-xs gap-1">
            <ShieldCheck className="h-3.5 w-3.5" />
            Active Policy #{primaryPolicy?.policy_number || "POL-2025-88419"}
          </Badge>
          <Badge variant="secondary" className="text-xs gap-1">
            <Car className="h-3.5 w-3.5 text-primary" />
            {primaryPolicy?.vehicle_make_model_year || "2023 Honda CR-V Hybrid"} (VIN: {primaryPolicy?.vehicle_vin || "5J6RW2H89PL019284"})
          </Badge>
          <Badge variant="outline" className="text-xs gap-1">
            <Wrench className="h-3.5 w-3.5 text-emerald-600" />
            Latest Claim: {latestClaim?.status_label || latestClaim?.status || "Approved"}{latestClaim?.repair_shop?.name ? ` — ${latestClaim.repair_shop.name}` : ""}
          </Badge>
        </div>
        <h1 className="text-2xl font-bold text-foreground">
          Welcome back, {userName}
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
  const claimsQuery = useModelIndex<ClaimRecord>("claims");
  const policiesQuery = useModelIndex<PolicyRow>("insurance_policies");
  const claims = claimsQuery.data?.data ?? [];
  const primaryPolicy = policiesQuery.data?.data?.[0];
  const primaryClaim = claims[0];
  const secondaryClaim = claims[1];
  const pGross = Number(primaryClaim?.approved_settlement_amount ?? primaryClaim?.total_claimed_amount ?? 0);
  const pDed = Number(primaryClaim?.deductible_amount ?? primaryPolicy?.deductible ?? 0);
  const pNet = Math.max(0, pGross - pDed);
  const sGross = Number(secondaryClaim?.approved_settlement_amount ?? secondaryClaim?.total_claimed_amount ?? 0);
  const sDed = Number(secondaryClaim?.deductible_amount ?? primaryPolicy?.comprehensive_deductible ?? 0);
  const sNet = Math.max(0, sGross - sDed);
  return (
    <section className="flex flex-col gap-4 w-full">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-foreground">
          Active & Recent Claims with Certified Repair Shop Dispatch Tracking
        </h2>
        <Badge variant="outline" className="text-xs">{claims.length} Claims on Policy #{primaryPolicy?.policy_number || "POL-2025-88419"}</Badge>
      </div>

      {claims.length === 0 ? (
        <Card className="border-border bg-card shadow-sm flex flex-col justify-between">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-bold mt-2">No active claims found</CardTitle>
            <CardDescription className="text-xs">
              File a new roadside FNOL claim to initiate straight-through processing.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {primaryClaim && (
        <Card className="border-2 border-emerald-500/30 bg-card shadow-sm flex flex-col justify-between">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge className="bg-emerald-600 text-white text-xs gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {primaryClaim.status_label || primaryClaim.status}
              </Badge>
              <span className="text-xs font-mono text-muted-foreground">Claim #{primaryClaim.claim_number || primaryClaim.id} • Filed {primaryClaim.incident_date}</span>
            </div>
            <CardTitle className="text-lg font-bold mt-2">
              {primaryClaim.incident_type || primaryClaim.claim_type} — {primaryClaim.vehicle_description || primaryPolicy?.vehicle_make_model_year}
            </CardTitle>
            <CardDescription className="text-xs">
              LangGraph Fraud Score {primaryClaim.fraud_score ?? 0}/100 ({primaryClaim.risk_tier || "low"} tier)
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-3 text-xs">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="font-medium text-foreground">Repair Dispatch Progress: Bay Reserved & OEM Parts Ordered</span>
                <span className="font-mono font-semibold text-emerald-600">{primaryClaim.status === "auto_approved" ? "75%" : "50%"}</span>
              </div>
              <Progress value={primaryClaim.status === "auto_approved" ? 75 : 50} className="h-2" />
            </div>

            <div className="rounded-lg border border-border bg-muted/30 p-3 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Wrench className="h-3.5 w-3.5 text-primary" />
                  Selected DRP Shop:
                </span>
                <span className="font-semibold text-foreground">{primaryClaim.repair_shop?.name || "Unassigned"} ({primaryClaim.repair_shop?.partner_code ? `#${primaryClaim.repair_shop.partner_code}` : "DRP"})</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <CreditCard className="h-3.5 w-3.5 text-primary" />
                  Deductible Charged:
                </span>
                <span className="font-semibold text-foreground">{formatCurrency(pDed)} ({primaryPolicy?.payment_method_label || "Card on File"})</span>
              </div>
              <Separator className="my-1" />
              <div className="flex items-center justify-between">
                <span className="font-semibold text-foreground">Net Disbursed Directly to Shop:</span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(pNet)} (of {formatCurrency(pGross)} Gross)</span>
              </div>
            </div>
          </CardContent>

          <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`/claims/${primaryClaim.id}/status`)}
              className="text-xs gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5" />
              STP Pipeline Log
            </Button>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate(`/claims/${primaryClaim.id}`)}
                className="text-xs"
              >
                Claim Dossier
              </Button>
              <Button
                size="sm"
                onClick={() => navigate(`/claims/${primaryClaim.id}/approved`)}
                className="text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                Dispatch & Receipt
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </CardFooter>
        </Card>
        )}

        {secondaryClaim && (
        <Card className="border-border bg-card shadow-sm flex flex-col justify-between">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="secondary" className="text-xs gap-1">
                <Clock className="h-3.5 w-3.5 text-primary" />
                {secondaryClaim.status_label || secondaryClaim.status}
              </Badge>
              <span className="text-xs font-mono text-muted-foreground">Claim #{secondaryClaim.claim_number || secondaryClaim.id} • {secondaryClaim.incident_date}</span>
            </div>
            <CardTitle className="text-lg font-bold mt-2">
              {secondaryClaim.incident_type || secondaryClaim.claim_type} — {secondaryClaim.vehicle_description || primaryPolicy?.vehicle_make_model_year}
            </CardTitle>
            <CardDescription className="text-xs">
              {secondaryClaim.stp_disqualification_reason || `LangGraph Fraud Score ${secondaryClaim.fraud_score ?? 0}/100`}
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-3 text-xs">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="font-medium text-foreground">Repair & Adjudication Progress</span>
                <span className="font-mono font-semibold text-emerald-600">{secondaryClaim.status === "closed" ? "100%" : "60%"}</span>
              </div>
              <Progress value={secondaryClaim.status === "closed" ? 100 : 60} className="h-2" />
            </div>

            <div className="rounded-lg border border-border bg-muted/30 p-3 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Certified Facility:</span>
                <span className="font-semibold text-foreground">{secondaryClaim.repair_shop?.name || "Unassigned"} ({secondaryClaim.repair_shop?.partner_code ? `#${secondaryClaim.repair_shop.partner_code}` : "DRP"})</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Comprehensive Deductible Paid:</span>
                <span className="font-semibold text-foreground">{formatCurrency(sDed)} ({primaryPolicy?.payment_method_label || "Card on File"})</span>
              </div>
              <Separator className="my-1" />
              <div className="flex items-center justify-between">
                <span className="font-semibold text-foreground">Net Disbursed Directly to Shop:</span>
                <span className="font-mono font-bold text-foreground">{formatCurrency(sNet)} (of {formatCurrency(sGross)} Gross)</span>
              </div>
            </div>
          </CardContent>

          <CardFooter className="flex items-center justify-between border-t border-border pt-3">
            <span className="text-xs text-muted-foreground">Claim #{secondaryClaim.claim_number || secondaryClaim.id}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`/claims/${secondaryClaim.id}`)}
              className="text-xs gap-1"
            >
              View Dossier
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardFooter>
        </Card>
        )}
      </div>
      )}
    </section>
  );
}

function DashboardSection2() {
  const navigate = useNavigate();
  const { name: userName } = useCurrentUser();
  const policiesQuery = useModelIndex<PolicyRow>("insurance_policies");
  const shopsQuery = useModelIndex<ShopRow>("repair_shops");
  const primaryPolicy = policiesQuery.data?.data?.[0];
  const shops = shopsQuery.data?.data ?? [];
  const preferredShop = shops.find((s) => s.id === primaryPolicy?.repair_shop_id) ?? shops[0];
  return (
    <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full">
      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Plain-Language Coverage & Deductibles
          </CardTitle>
          <CardDescription className="text-xs">
            Policy #{primaryPolicy?.policy_number || "POL-2025-88419"} • Effective through {primaryPolicy?.expiration_date || "12/31/2025"}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2.5 text-xs">
          <div className="flex items-center justify-between rounded-lg border border-border p-2.5">
            <span className="text-muted-foreground">Collision Deductible</span>
            <span className="font-semibold text-foreground">{formatCurrency(primaryPolicy?.deductible ?? 500)} (Auto-collected on STP)</span>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border p-2.5">
            <span className="text-muted-foreground">Comprehensive / Glass Deductible</span>
            <span className="font-semibold text-foreground">{formatCurrency(primaryPolicy?.comprehensive_deductible ?? 250)}</span>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border p-2.5">
            <span className="text-muted-foreground">Medical Payments (MedPay PHI)</span>
            <span className="font-semibold text-foreground">{formatCurrency(primaryPolicy?.medpay_limit ?? 10000)} / person</span>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border p-2.5">
            <span className="text-muted-foreground">Rental & Courtesy Loaner</span>
            <span className="font-semibold text-foreground">{primaryPolicy?.rental_coverage || "$50/day up to $1,500"}</span>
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
            <Badge className="bg-emerald-600 text-white text-[11px]">{primaryPolicy?.payment_method_verified === false ? "Action Required" : "Verified"}</Badge>
          </div>
          <CardDescription className="text-xs">
            Used for seamless deductible collection upon STP claim approval
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col justify-between gap-4 text-xs">
          <div className="rounded-lg border border-border bg-muted/30 p-3 flex flex-col gap-1">
            <p className="font-semibold text-foreground">{primaryPolicy?.payment_method_label || "Visa Signature •••• 4821"}</p>
            <p className="text-muted-foreground">Cardholder: {userName} • Exp {primaryPolicy?.payment_method_expires || "09/2028"}</p>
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
            <Badge variant="secondary" className="text-[11px]">Partner #{preferredShop?.partner_code || "RS-104"}</Badge>
          </div>
          <CardDescription className="text-xs">
            Receives direct RTP net settlement payouts & automated work orders
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col justify-between gap-4 text-xs">
          <div className="rounded-lg border border-border bg-muted/30 p-3 flex flex-col gap-1">
            <p className="font-semibold text-foreground">{preferredShop?.name || "Metro Collision & EV Certified Center"}</p>
            <p className="text-muted-foreground">{preferredShop?.street_address ? `${preferredShop.street_address}, ${preferredShop.city}, ${preferredShop.state} ${preferredShop.postal_code}` : "1240 Harrison St, San Francisco, CA 94103"}</p>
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

export function DashboardPage() {
  return <Dashboard />;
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
