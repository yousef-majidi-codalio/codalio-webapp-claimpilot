import FnolProgressStepper from "../components/FnolProgressStepper";
import { AlertTriangle, ArrowRight, CheckCircle2, Cpu, CreditCard, FileText, RefreshCw, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useModelIndex } from "@rhino-dev/rhino-react";
import { useResolvedClaim, formatCurrency } from "../lib/session";
import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
import { Progress } from "../components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";

interface FraudAssessmentRow {
  id: number;
  claim_id?: number | null;
  fraud_score?: number | null;
  risk_tier?: string | null;
  anomaly_flags?: Array<{ code?: string; message?: string; severity?: string }> | string[] | null;
  feature_contributions?: {
    photo_metadata_score?: number;
    duplicate_hash_score?: number;
    estimate_heuristic_score?: number;
    policy_history_score?: number;
    narrative_consistency_score?: number;
  } | null;
  stp_recommendation?: string | null;
  recommended_action?: string | null;
  evaluation_summary?: string | null;
  agent_status?: string | null;
}

interface LineItemRow {
  id: number;
  claim_id?: number | null;
  category?: string | null;
  description?: string | null;
  quantity_label?: string | null;
  labor_rate?: number | string | null;
  amount?: number | string | null;
}

function ClaimStatusSection0() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { claim, claimId: numericId, claimNumber } = useResolvedClaim(id);
  const assessmentsQuery = useModelIndex<FraudAssessmentRow>(
    "fraud_assessments",
    numericId ? { filters: { claim_id: numericId } } : undefined
  );
  const lineItemsQuery = useModelIndex<LineItemRow>(
    "claim_line_items",
    numericId ? { filters: { claim_id: numericId } } : undefined
  );
  const assessment = assessmentsQuery.data?.data?.[0];
  const lineItems = lineItemsQuery.data?.data ?? [];

  const [simulatedMode, setSimulatedMode] = useState<"stp" | "fallback">("stp");
  useEffect(() => {
    if (claim?.fraud_agent_failed || assessment?.agent_status === "failed" || claim?.status === "manual_review") {
      setSimulatedMode("fallback");
    } else if (claim) {
      setSimulatedMode("stp");
    }
  }, [claim, assessment?.agent_status]);

  const grossAmount = Number(claim?.total_claimed_amount ?? 1420);
  const deductibleAmount = Number(claim?.deductible_amount ?? 500);
  const netDisbursed = Math.max(0, grossAmount - deductibleAmount);
  const fraudScore = assessment?.fraud_score ?? claim?.fraud_score ?? 12;
  const riskTier = (assessment?.risk_tier ?? claim?.risk_tier ?? "low").toUpperCase();
  const shopName = claim?.repair_shop?.name || "Metro Collision";
  const shopCode = claim?.repair_shop?.partner_code || "RS-104";
  const routeTargetId = numericId || id || "1";

  const stages = [
    {
      id: "intake",
      label: "1. Incident, Photo & Partner Repair Shop Verification",
      detail: `High-res damage photos validated; EXIF timestamp & GPS consistent; ${shopName} selected.`,
      latency: "0.8s",
    },
    {
      id: "ocr",
      label: "2. In-App OCR Estimate & Metadata Extraction",
      detail: `Extracted ${lineItems.length} repair line items totaling ${formatCurrency(grossAmount)} from ${shopName} Estimate; VIN ${claim?.vehicle_vin || "verified"}.`,
      latency: "1.3s",
    },
    {
      id: "fraud",
      label: "3. LangGraph Fraud Risk Scoring Engine (3 Tools Invoked)",
      detail: `LangGraph Agent tools (Photo Duplicate Check, Prior Loss History, Regional Labor Rates) returned Risk Score: ${fraudScore}/100 (${riskTier} Risk Tier).`,
      latency: "1.4s",
    },
    {
      id: "stp",
      label: "4. STP Auto-Approval, Deductible Collection & Direct Shop Disbursement",
      detail:
        simulatedMode === "stp"
          ? `Qualifies under Rule #STP-101 (< $2,000, Risk < 25). Charged ${formatCurrency(deductibleAmount)} deductible & disbursed ${formatCurrency(netDisbursed)} net balance to ${shopName}.`
          : `Disqualified from STP (${claim?.stp_disqualification_reason || "routed to adjuster review"}). Queued with estimated 4-hour SLA.`,
      latency: "0.7s",
    },
  ];
  return (
    <section className="flex flex-col gap-5 w-full">
      <FnolProgressStepper
        currentStep={4}
        totalSteps={4}
        stepTitle="Step 4 of 4: Real-Time LangGraph Fraud Scoring & STP Auto-Disbursement Pipeline"
        autoSaveStatus="Evaluation Complete in 4.2s"
      />

      <Card className="border border-border bg-card rounded-xl shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <Badge className="bg-emerald-600 text-white text-xs gap-1">
                  <Sparkles className="h-3.5 w-3.5" />
                  {claim?.status_label || "Rule #STP-101 Qualified"} ({formatCurrency(grossAmount)} Estimate • Risk Score {fraudScore}/100)
                </Badge>
                <Badge variant="outline" className="text-xs font-mono">
                  Claim #{claimNumber}
                </Badge>
              </div>
              <CardTitle className="text-xl font-bold">
                Live Straight-Through Processing (STP) & Direct Partner Disbursement
              </CardTitle>
              <CardDescription className="text-xs mt-1">
                Automated document parsing, LangGraph 3-tool fraud assessment, deductible collection, and direct repair shop settlement.
              </CardDescription>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSimulatedMode(simulatedMode === "stp" ? "fallback" : "stp")}
                className="gap-1.5 text-xs"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {simulatedMode === "stp" ? "Simulate Agent Fallback Mode" : "Restore STP Auto-Approval"}
              </Button>
              <Button
                size="sm"
                onClick={() => navigate(`/claims/${routeTargetId}/approved`)}
                className="gap-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                View Settlement & Dispatch Receipt
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-foreground">
                {simulatedMode === "stp"
                  ? `All 4 STP Pipeline Gates Passed — ${formatCurrency(netDisbursed)} Disbursed to ${shopName}`
                  : "Fallback Triggered: Claim Routed to Shared Adjuster Triage Queue"}
              </span>
              <span className="font-mono font-semibold text-emerald-600">100%</span>
            </div>
            <Progress value={100} className="h-2.5" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {stages.map((stage) => (
              <div
                key={stage.id}
                className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 text-xs"
              >
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-foreground">{stage.label}</p>
                    <Badge variant="outline" className="text-[11px] font-mono text-emerald-600 border-emerald-500/40">
                      {stage.latency}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground">{stage.detail}</p>
                </div>
              </div>
            ))}
          </div>

          <Alert className="border-primary/30 bg-primary/5">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <AlertTitle className="text-xs font-semibold">
              Resilient LangGraph Fallback Guarantee
            </AlertTitle>
            <AlertDescription className="text-xs text-muted-foreground">
              If the LangGraph fraud scoring agent encounters an error or a claim exceeds the $2,000 / 25-point risk threshold, the claim never blocks—it automatically falls back to the shared adjuster triage queue with full OCR pre-extraction intact.
            </AlertDescription>
          </Alert>
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <CreditCard className="h-4 w-4 text-primary" />
              Deductible Collected: <strong className="text-foreground">{formatCurrency(deductibleAmount)} (Card on File)</strong>
            </span>
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <Wrench className="h-4 w-4 text-emerald-600" />
              Shop Disbursement: <strong className="text-emerald-600 dark:text-emerald-400">{formatCurrency(netDisbursed)} → {shopName} (#{shopCode})</strong>
            </span>
          </div>
          <Button
            onClick={() => navigate(`/claims/${routeTargetId}/approved`)}
            className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            <CheckCircle2 className="h-4 w-4" />
            Open Instant STP Approval & Repair Dispatch Confirmation
            <ArrowRight className="h-4 w-4" />
          </Button>
        </CardFooter>
      </Card>
    </section>
  );
}

function ClaimStatusSection1() {
  const { id } = useParams();
  const { claim, claimId: numericId } = useResolvedClaim(id);
  const assessmentsQuery = useModelIndex<FraudAssessmentRow>(
    "fraud_assessments",
    numericId ? { filters: { claim_id: numericId } } : undefined
  );
  const lineItemsQuery = useModelIndex<LineItemRow>(
    "claim_line_items",
    numericId ? { filters: { claim_id: numericId } } : undefined
  );
  const assessment = assessmentsQuery.data?.data?.[0];
  const lineItems = lineItemsQuery.data?.data ?? [];
  const fc = assessment?.feature_contributions;
  const fraudScore = assessment?.fraud_score ?? claim?.fraud_score ?? 12;
  const riskTier = (assessment?.risk_tier ?? claim?.risk_tier ?? "low").toUpperCase();

  const tools = [
    {
      name: "1. Photo Duplicate & Perceptual Hash Check (photo_duplicate_check)",
      result:
        assessment?.evaluation_summary ||
        "0 duplicates found across industry loss images; EXIF GPS and capture metadata verified.",
      status: `Passed (+${fc?.duplicate_hash_score ?? 0} pts)`,
    },
    {
      name: "2. Prior Loss History & VIN Cross-Check (prior_loss_history)",
      result: `No overlapping prior claims on VIN ${claim?.vehicle_vin || "5J6RW2H89PL019284"} in the past 36 months.`,
      status: `Passed (+${fc?.policy_history_score ?? 4} pts)`,
    },
    {
      name: "3. Regional Labor Rate Calibration (regional_labor_rates)",
      result: "Body labor rate matches certified DRP partner regional benchmark.",
      status: `Passed (+${fc?.estimate_heuristic_score ?? 8} pts)`,
    },
  ];
  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full">
      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              Transparent OCR Estimate Breakdown
            </CardTitle>
            <Badge variant="secondary" className="text-xs font-mono">
              {claim?.repair_shop?.name || "Metro Collision"} (#{claim?.repair_shop?.partner_code || "RS-104"})
            </Badge>
          </div>
          <CardDescription className="text-xs">
            Line-by-line verification against San Francisco Bay Area certified DRP rate tables
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Line Item</TableHead>
                  <TableHead className="text-xs">Rate Benchmark</TableHead>
                  <TableHead className="text-xs text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lineItems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-xs text-muted-foreground text-center py-4">
                      No line items recorded for this claim.
                    </TableCell>
                  </TableRow>
                ) : (
                  lineItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="text-xs font-medium">{item.description}</TableCell>
                      <TableCell className="text-xs text-emerald-600">
                        {item.labor_rate ? `$${item.labor_rate}/hr Certified Rate` : item.quantity_label || "Matches OEM Catalog"}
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

      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Cpu className="h-4 w-4 text-primary" />
              LangGraph Fraud Agent Tool Invocation Audit
            </CardTitle>
            <Badge className="bg-emerald-600 text-white text-xs">
              Composite Score: {fraudScore}/100 ({riskTier} Risk)
            </Badge>
          </div>
          <CardDescription className="text-xs">
            Plain-language explanation of all 3 deterministic & AI fraud tools executed during evaluation
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {tools.map((t, idx) => (
            <div
              key={idx}
              className="flex items-start justify-between gap-3 rounded-lg border border-border bg-muted/30 p-3 text-xs"
            >
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-foreground">{t.name}</p>
                  <p className="text-muted-foreground mt-0.5">{t.result}</p>
                </div>
              </div>
              <Badge variant="outline" className="text-xs text-emerald-600 border-emerald-500/40 shrink-0">
                {t.status}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </section>
  );
}

export function ClaimStatusPage() {
  return <ClaimStatus />;
}

export default function ClaimStatus() {
  return (
    <div className="w-full min-w-0 overflow-x-hidden">
      <div className="flex flex-col gap-6 lg:gap-8 w-full min-w-0">
        <ClaimStatusSection0 />
        <ClaimStatusSection1 />
      </div>
    </div>
  );
}
