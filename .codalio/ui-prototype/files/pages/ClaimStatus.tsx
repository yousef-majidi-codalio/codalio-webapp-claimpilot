import FnolProgressStepper from "../components/FnolProgressStepper";
import { AlertTriangle, ArrowRight, CheckCircle2, Cpu, CreditCard, FileText, RefreshCw, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
import { Progress } from "../components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";

function ClaimStatusSection0() {
  const navigate = useNavigate();
  const { id } = useParams();
  const claimId = id || "CP-8842";
  const [simulatedMode, setSimulatedMode] = useState<"stp" | "fallback">("stp");

  const stages = [
    {
      id: "intake",
      label: "1. Incident, Photo & Partner Repair Shop Verification",
      detail: "3 high-res damage photos validated; EXIF timestamp & GPS consistent; Metro Collision selected.",
      latency: "0.8s",
    },
    {
      id: "ocr",
      label: "2. In-App OCR Estimate & Metadata Extraction",
      detail: "Extracted 4 repair line items totaling $1,420.00 from Metro Collision Estimate; VIN verified.",
      latency: "1.3s",
    },
    {
      id: "fraud",
      label: "3. LangGraph Fraud Risk Scoring Engine (3 Tools Invoked)",
      detail: "LangGraph Agent tools (Photo Duplicate Check, Prior Loss History, Regional Labor Rates) returned Risk Score: 12/100 (Low Risk Tier).",
      latency: "1.4s",
    },
    {
      id: "stp",
      label: "4. STP Auto-Approval, Deductible Collection & Direct Shop Disbursement",
      detail: "Qualifies under Rule #STP-101 (< $2,000, Risk < 25). Charged $500.00 deductible to Visa •••• 4821 & disbursed $920.00 net balance to Metro Collision.",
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
                  Rule #STP-101 Qualified (&lt; $2,000 Estimate • Risk Score 12/100)
                </Badge>
                <Badge variant="outline" className="text-xs font-mono">
                  Claim #{claimId}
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
                onClick={() => navigate(`/claims/${claimId}/approved`)}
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
                  ? "All 4 STP Pipeline Gates Passed — $920.00 Disbursed to Metro Collision"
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
              Deductible Collected: <strong className="text-foreground">$500.00 (Visa •••• 4821)</strong>
            </span>
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <Wrench className="h-4 w-4 text-emerald-600" />
              Shop Disbursement: <strong className="text-emerald-600 dark:text-emerald-400">$920.00 → Metro Collision (#RS-104)</strong>
            </span>
          </div>
          <Button
            onClick={() => navigate(`/claims/${claimId}/approved`)}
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
  const tools = [
    {
      name: "1. Photo Duplicate & Perceptual Hash Check (photo_duplicate_check)",
      result: "0 duplicates found across 4.2M industry loss images; iPhone 15 Pro EXIF GPS verified at Harrison St.",
      status: "Passed (+0 pts)",
    },
    {
      name: "2. Prior Loss History & VIN Cross-Check (prior_loss_history)",
      result: "No overlapping prior rear bumper claims on VIN 5J6RW2H89PL019284 in the past 36 months.",
      status: "Passed (+4 pts)",
    },
    {
      name: "3. Regional Labor Rate Calibration (regional_labor_rates)",
      result: "$75/hr body labor matches San Francisco Bay Area certified DRP partner benchmark.",
      status: "Passed (+8 pts)",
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
              Metro Collision (#RS-104)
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
                <TableRow>
                  <TableCell className="text-xs font-medium">Rear Bumper Lower Fascia (OEM)</TableCell>
                  <TableCell className="text-xs text-emerald-600">Matches OEM Catalog</TableCell>
                  <TableCell className="text-xs text-right font-mono font-semibold">$610.00</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="text-xs font-medium">Body Labor (4.4 hrs)</TableCell>
                  <TableCell className="text-xs text-emerald-600">$75/hr Certified Rate</TableCell>
                  <TableCell className="text-xs text-right font-mono font-semibold">$330.00</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="text-xs font-medium">Two-Stage Paint & Clear Coat (3.6 hrs)</TableCell>
                  <TableCell className="text-xs text-emerald-600">$80/hr Booth Rate</TableCell>
                  <TableCell className="text-xs text-right font-mono font-semibold">$288.00</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="text-xs font-medium">Ultrasonic Sensor Calibration + Tax</TableCell>
                  <TableCell className="text-xs text-emerald-600">Standard DRP Flat Fee</TableCell>
                  <TableCell className="text-xs text-right font-mono font-semibold">$192.00</TableCell>
                </TableRow>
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
              Composite Score: 12/100 (Low Risk)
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
