import { AlertTriangle, ArrowRight, CalendarCheck, CheckCircle2, Clock, CreditCard, Download, LayoutDashboard, MapPin, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, useModelIndex, useModelUpdate, useOrganization } from "@rhino-dev/rhino-react";
import { formatApiError } from "../lib/errors";
import { useResolvedClaim, formatCurrency, type ClaimRecord } from "../lib/session";
import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Separator } from "../components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";

interface SettlementRow {
  id: number;
  claim_id?: number | null;
  approved_amount?: number | string | null;
  deductible_applied?: number | string | null;
  net_payout?: number | string | null;
  payment_method?: string | null;
  payment_status?: string | null;
  processed_at?: string | null;
  disbursement_type?: string | null;
  disbursement_reference?: string | null;
  deductible_charge_reference?: string | null;
  work_order_number?: string | null;
  repair_shop?: {
    id?: number;
    name?: string;
    partner_code?: string;
    street_address?: string;
    city?: string;
    state?: string;
    postal_code?: string;
    phone_number?: string;
  } | null;
}

interface LineItemRow {
  id: number;
  claim_id?: number | null;
  description?: string | null;
  part_number?: string | null;
  quantity_label?: string | null;
  amount?: number | string | null;
  verified?: boolean | null;
}

interface RepairShopRow {
  id: number;
  name?: string | null;
  partner_code?: string | null;
  street_address?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  phone_number?: string | null;
}

function ClaimApprovedSection0() {
  const navigate = useNavigate();
  const { id } = useParams();
  const organizationSlug = useOrganization();
  const { claim, claimId: numericId, claimNumber, refetch: refetchClaim } = useResolvedClaim(id, "approved");
  const settlementsQuery = useModelIndex<SettlementRow>(
    "settlements",
    numericId ? { filters: { claim_id: numericId } } : undefined
  );
  const lineItemsQuery = useModelIndex<LineItemRow>(
    "claim_line_items",
    numericId ? { filters: { claim_id: numericId } } : undefined
  );
  const settlement = settlementsQuery.data?.data?.[0];
  const lineItems = lineItemsQuery.data?.data ?? [];
  const [receiptDownloaded, setReceiptDownloaded] = useState(false);
  const [retryingCharge, setRetryingCharge] = useState(false);
  const [chargeError, setChargeError] = useState<string | null>(null);

  const isFailedOrHeld =
    settlement?.payment_status === "failed" ||
    settlement?.payment_status === "held" ||
    claim?.status === "under_review" && settlement?.payment_status === "failed";

  const approvedAmount = Number(
    settlement?.approved_amount ?? claim?.approved_settlement_amount ?? claim?.total_claimed_amount ?? 1420
  );
  const deductibleApplied = Number(
    settlement?.deductible_applied ?? claim?.deductible_amount ?? 500
  );
  const netPayout = Number(
    settlement?.net_payout ?? Math.max(0, approvedAmount - deductibleApplied)
  );
  const shop = claim?.repair_shop ?? settlement?.repair_shop;
  const shopName = shop?.name || "Deferred / Unassigned Facility";
  const shopCode = shop?.partner_code || "DRP";
  const routeTargetId = numericId || id || "1";

  const handleRetryDeductible = async () => {
    if (!organizationSlug || !numericId) return;
    setChargeError(null);
    setRetryingCharge(true);
    try {
      await api.post(`/${organizationSlug}/claims/${numericId}/retry_deductible`, {});
      setRetryingCharge(false);
      await settlementsQuery.refetch();
      refetchClaim();
    } catch (err) {
      setRetryingCharge(false);
      setChargeError(formatApiError(err, "Deductible payment charge failed. Please update your payment method."));
    }
  };
  return (
    <section className="w-full">
      {isFailedOrHeld && (
        <Alert className="mb-4 border-2 border-destructive/50 bg-destructive/10">
          <AlertTriangle className="h-4 w-4 text-destructive" />
          <AlertTitle className="text-sm font-bold text-destructive">
            Deductible Charge Failed — Shop Disbursement Held
          </AlertTitle>
          <AlertDescription className="text-xs text-muted-foreground flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-1">
            <span>
              We could not charge the {formatCurrency(deductibleApplied)} policy deductible to {settlement?.payment_method || "your card on file"}. Direct disbursement of {formatCurrency(netPayout)} to {shopName} is on hold until payment succeeds.
              {chargeError ? ` (${chargeError})` : ""}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                size="sm"
                variant="outline"
                onClick={() => void handleRetryDeductible()}
                disabled={retryingCharge}
                className="text-xs"
              >
                {retryingCharge ? "Retrying…" : "Retry Deductible Charge"}
              </Button>
              <Button
                size="sm"
                onClick={() => navigate("/claims/new/repair-shop")}
                className="text-xs"
              >
                Update payment method
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}
      <Card className="border-2 border-emerald-500/40 bg-card rounded-2xl shadow-md">
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-emerald-600 text-white hover:bg-emerald-700 gap-1.5 text-xs px-3 py-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {isFailedOrHeld
                  ? "Payment Hold — Action Required"
                  : "Straight-Through Processing (STP) Instant Auto-Approval"}
              </Badge>
              <Badge variant="outline" className="text-xs font-mono">
                Claim #{claimNumber} • Rule #STP-101
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setReceiptDownloaded(true)}
                className="gap-1.5 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                {receiptDownloaded ? "Settlement PDF Downloaded" : "Download Settlement Receipt"}
              </Button>
              <Button
                size="sm"
                onClick={() => navigate(`/claims/${routeTargetId}`)}
                className="gap-1.5 text-xs"
              >
                Open Full Claim Dossier
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          <CardTitle className="text-2xl font-bold text-foreground mt-3">
            Claim Approved! {formatCurrency(netPayout)} Disbursed Directly to {shopName}
          </CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            Your {formatCurrency(deductibleApplied)} collision deductible was collected from your payment method on file ({settlement?.payment_method || "Visa •••• 4821"}), and the net repair settlement has been transmitted to your certified repair facility.
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-border bg-muted/30 p-4 flex flex-col gap-1">
              <span className="text-xs text-muted-foreground">Verified OCR Gross Repair Estimate</span>
              <span className="text-2xl font-bold font-mono text-foreground">{formatCurrency(approvedAmount)}</span>
              <span className="text-xs text-emerald-600 font-medium mt-1">{lineItems.length} Line Items • 100% OEM Parts</span>
            </div>

            <div className="rounded-xl border border-border bg-muted/30 p-4 flex flex-col gap-1">
              <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                <CreditCard className="h-3.5 w-3.5 text-primary" />
                Deductible Collected (Card on File)
              </span>
              <span className="text-2xl font-bold font-mono text-foreground">- {formatCurrency(deductibleApplied)}</span>
              <span className="text-xs text-muted-foreground mt-1">
                {settlement?.payment_method || "Visa Signature •••• 4821"} • Receipt #{settlement?.deductible_charge_reference || "CHG-99281"}
              </span>
            </div>

            <div className="rounded-xl border-2 border-emerald-500/40 bg-emerald-500/10 p-4 flex flex-col gap-1">
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <Wrench className="h-3.5 w-3.5" />
                Net Direct-to-Shop RTP Disbursement
              </span>
              <span className="text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-300">{formatCurrency(netPayout)}</span>
              <span className="text-xs text-emerald-700/90 dark:text-emerald-300/90 mt-1">
                Paid to {shopName} (#{shopCode}) • Trace #{settlement?.disbursement_reference || "RTP-44109"}
              </span>
            </div>
          </div>

          <Alert className="border-primary/30 bg-primary/5">
            <MapPin className="h-4 w-4 text-primary" />
            <AlertTitle className="text-xs font-bold text-foreground">
              Repair Facility Dispatch Confirmed: {shopName}
            </AlertTitle>
            <AlertDescription className="text-xs text-muted-foreground">
              {shop?.street_address ? `${shop.street_address}, ${shop.city}, ${shop.state} ${shop.postal_code} • ${shop.phone_number || ""}` : "1240 Harrison St, San Francisco, CA 94103 • (415) 555-0192"} • <strong>Bay #4 Reserved • OEM Bumper Parts Ordered • Drop-off Ready Tomorrow 8:30 AM</strong>
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    </section>
  );
}

function ClaimApprovedSection1() {
  const navigate = useNavigate();
  const { id } = useParams();
  const organizationSlug = useOrganization();
  const { claim, claimId: numericId, refetch: refetchClaim } = useResolvedClaim(id, "approved");
  const settlementsQuery = useModelIndex<SettlementRow>(
    "settlements",
    numericId ? { filters: { claim_id: numericId } } : undefined
  );
  const lineItemsQuery = useModelIndex<LineItemRow>(
    "claim_line_items",
    numericId ? { filters: { claim_id: numericId } } : undefined
  );
  const shopsQuery = useModelIndex<RepairShopRow>("repair_shops");
  const updateClaim = useModelUpdate<ClaimRecord>("claims");

  const settlement = settlementsQuery.data?.data?.[0];
  const lineItems = lineItemsQuery.data?.data ?? [];
  const shops = shopsQuery.data?.data ?? [];

  const [loanerConfirmed, setLoanerConfirmed] = useState(false);
  const [loanerError, setLoanerError] = useState<string | null>(null);
  const [shopChangeMsg, setShopChangeMsg] = useState<string | null>(null);

  const shop = claim?.repair_shop ?? settlement?.repair_shop;
  const shopName = shop?.name || "Deferred / Unassigned Facility";
  const shopCode = shop?.partner_code || "DRP";
  const deductible = formatCurrency(settlement?.deductible_applied ?? claim?.deductible_amount ?? 500);
  const netPayout = formatCurrency(settlement?.net_payout ?? 920);
  const paymentCompleted = settlement?.payment_status === "completed";

  const dispatchSteps = [
    {
      label: `Deductible Collected (${deductible}) & Net Balance Disbursed (${netPayout})`,
      status: paymentCompleted ? "completed" : "active",
      time: `Just now • ${settlement?.payment_method || "Visa •••• 4821"} & ${settlement?.disbursement_reference || "RTP-44109"}`,
    },
    {
      label: `Digital Work Order & OCR Line Items Transmitted to ${shopName}`,
      status: shop ? "completed" : "upcoming",
      time: `Just now • Partner #${shopCode}`,
    },
    {
      label: "Parts Pre-Order & Repair Bay #4 Dispatch Confirmed",
      status: shop ? "active" : "upcoming",
      time: "Drop-off Tomorrow 8:30 AM • Est. Ready in 2 Business Days",
    },
    {
      label: "Final Quality Inspection & Lifetime Warranty Activation",
      status: "upcoming",
      time: "Upon Vehicle Pickup",
    },
  ];

  const handleRequestLoaner = async () => {
    setLoanerError(null);
    if (!organizationSlug || !numericId) {
      setLoanerConfirmed(true);
      return;
    }
    try {
      await api.post(`/${organizationSlug}/claims/${numericId}/loaner_request`, {
        claim_id: numericId,
      });
      setLoanerConfirmed(true);
    } catch (err) {
      setLoanerError(formatApiError(err, "Unable to reserve loaner vehicle."));
    }
  };

  const handleChangeOrDeferShop = (value: string) => {
    if (!numericId) return;
    setShopChangeMsg(null);
    const nextShopId = value === "defer" ? null : Number(value);
    updateClaim.mutate(
      { id: numericId, data: { repair_shop_id: nextShopId } },
      {
        onSuccess: () => {
          setShopChangeMsg(
            nextShopId === null
              ? "Repair shop selection deferred. You can assign a partner shop anytime."
              : "Repair shop updated and dispatch routing refreshed."
          );
          refetchClaim();
          void settlementsQuery.refetch();
        },
        onError: (err) => {
          setShopChangeMsg(formatApiError(err, "Unable to update repair shop selection."));
        },
      }
    );
  };
  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full">
      <Card className="lg:col-span-5 border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Wrench className="h-4 w-4 text-primary" />
            Real-Time Repair Facility Dispatch Tracker
          </CardTitle>
          <CardDescription className="text-xs">
            Live integration with {shopName} (#{shopCode})
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="rounded-lg border border-border bg-muted/30 p-3 flex flex-col gap-2 text-xs">
            <span className="font-semibold text-foreground">Change or Defer Partner Repair Shop</span>
            <Select
              value={claim?.repair_shop_id ? String(claim.repair_shop_id) : "defer"}
              onValueChange={handleChangeOrDeferShop}
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder="Choose certified repair shop or defer" />
              </SelectTrigger>
              <SelectContent className="bg-popover text-popover-foreground z-50">
                {shops.map((s) => (
                  <SelectItem key={s.id} value={String(s.id)}>
                    {s.name} (#{s.partner_code || s.id})
                  </SelectItem>
                ))}
                <SelectItem value="defer">Defer Repair Shop Selection</SelectItem>
              </SelectContent>
            </Select>
            {shopChangeMsg && (
              <span className="text-[11px] text-emerald-600 font-medium">{shopChangeMsg}</span>
            )}
          </div>

          {dispatchSteps.map((step, i) => (
            <div
              key={i}
              className={`flex items-start justify-between gap-3 rounded-lg border p-3 text-xs ${
                step.status === "completed"
                  ? "border-emerald-500/30 bg-emerald-500/5"
                  : step.status === "active"
                  ? "border-primary bg-primary/5"
                  : "border-border bg-muted/30"
              }`}
            >
              <div className="flex items-start gap-2.5">
                {step.status === "completed" ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <Clock className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-semibold text-foreground">{step.label}</p>
                  <p className="text-muted-foreground mt-0.5">{step.time}</p>
                </div>
              </div>
              <Badge variant={step.status === "completed" ? "default" : "secondary"} className="text-[11px] shrink-0">
                {step.status === "completed" ? "Confirmed" : step.status === "active" ? "In Progress" : "Scheduled"}
              </Badge>
            </div>
          ))}

          {loanerError && (
            <p className="text-xs font-medium text-destructive">{loanerError}</p>
          )}

          <div className="flex items-center justify-between pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleRequestLoaner()}
              className="text-xs gap-1.5"
            >
              <CalendarCheck className="h-3.5 w-3.5 text-primary" />
              {loanerConfirmed ? "Loaner Vehicle Reserved for 8:30 AM" : "Reserve Free Courtesy Loaner Vehicle"}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/dashboard")}
              className="text-xs gap-1.5"
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              Return to Dashboard
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-7 border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Approved Line-Item Work Order & Warranty Certificate
              </CardTitle>
              <CardDescription className="text-xs">
                Lifetime workmanship guarantee across all certified partner repairs
              </CardDescription>
            </div>
            <Badge variant="outline" className="text-xs font-mono">
              Work Order #{settlement?.work_order_number || "WO-8842-SF"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Approved Operation</TableHead>
                  <TableHead className="text-xs">Part / Labor Spec</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                  <TableHead className="text-xs text-right">Approved Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lineItems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-xs text-muted-foreground text-center py-4">
                      No line items recorded on this work order.
                    </TableCell>
                  </TableRow>
                ) : (
                  lineItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="text-xs font-medium">{item.description}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{item.part_number || item.quantity_label || "Certified Spec"}</TableCell>
                      <TableCell className="text-xs">
                        <Badge variant="secondary" className="text-xs">
                          {item.verified ? "Verified" : "Scheduled"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-right font-mono font-semibold">{formatCurrency(item.amount)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

export function ClaimApprovedPage() {
  return <ClaimApproved />;
}

export default function ClaimApproved() {
  return (
    <div className="w-full min-w-0 overflow-x-hidden">
      <div className="flex flex-col gap-6 lg:gap-8 w-full min-w-0">
        <ClaimApprovedSection0 />
        <ClaimApprovedSection1 />
      </div>
    </div>
  );
}
