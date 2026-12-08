import { ArrowRight, CalendarCheck, CheckCircle2, Clock, CreditCard, Download, LayoutDashboard, MapPin, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
import { Separator } from "../components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";

function ClaimApprovedSection0() {
  const navigate = useNavigate();
  const { id } = useParams();
  const claimId = id || "CP-8842";
  const [receiptDownloaded, setReceiptDownloaded] = useState(false);
  return (
    <section className="w-full">
      <Card className="border-2 border-emerald-500/40 bg-card rounded-2xl shadow-md">
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-emerald-600 text-white hover:bg-emerald-700 gap-1.5 text-xs px-3 py-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Straight-Through Processing (STP) Instant Auto-Approval
              </Badge>
              <Badge variant="outline" className="text-xs font-mono">
                Claim #{claimId} • Rule #STP-101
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
                onClick={() => navigate(`/claims/${claimId}`)}
                className="gap-1.5 text-xs"
              >
                Open Full Claim Dossier
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          <CardTitle className="text-2xl font-bold text-foreground mt-3">
            Claim Approved! $920.00 Disbursed Directly to Metro Collision & EV Certified Center
          </CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            Your $500.00 collision deductible was collected from your payment method on file (Visa •••• 4821), and the net repair settlement has been transmitted to your certified repair facility.
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-border bg-muted/30 p-4 flex flex-col gap-1">
              <span className="text-xs text-muted-foreground">Verified OCR Gross Repair Estimate</span>
              <span className="text-2xl font-bold font-mono text-foreground">$1,420.00</span>
              <span className="text-xs text-emerald-600 font-medium mt-1">4 Line Items • 100% OEM Parts</span>
            </div>

            <div className="rounded-xl border border-border bg-muted/30 p-4 flex flex-col gap-1">
              <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                <CreditCard className="h-3.5 w-3.5 text-primary" />
                Deductible Collected (Card on File)
              </span>
              <span className="text-2xl font-bold font-mono text-foreground">- $500.00</span>
              <span className="text-xs text-muted-foreground mt-1">
                Visa Signature •••• 4821 • Receipt #CHG-99281
              </span>
            </div>

            <div className="rounded-xl border-2 border-emerald-500/40 bg-emerald-500/10 p-4 flex flex-col gap-1">
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <Wrench className="h-3.5 w-3.5" />
                Net Direct-to-Shop RTP Disbursement
              </span>
              <span className="text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-300">$920.00</span>
              <span className="text-xs text-emerald-700/90 dark:text-emerald-300/90 mt-1">
                Paid to Metro Collision (#RS-104) • Trace #RTP-44109
              </span>
            </div>
          </div>

          <Alert className="border-primary/30 bg-primary/5">
            <MapPin className="h-4 w-4 text-primary" />
            <AlertTitle className="text-xs font-bold text-foreground">
              Repair Facility Dispatch Confirmed: Metro Collision & EV Certified Center
            </AlertTitle>
            <AlertDescription className="text-xs text-muted-foreground">
              1240 Harrison St, San Francisco, CA 94103 • (415) 555-0192 • <strong>Bay #4 Reserved • OEM Bumper Parts Ordered • Drop-off Ready Tomorrow 8:30 AM</strong>
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    </section>
  );
}

function ClaimApprovedSection1() {
  const navigate = useNavigate();
  const [loanerConfirmed, setLoanerConfirmed] = useState(false);

  const dispatchSteps = [
    {
      label: "Deductible Collected ($500.00) & Net Balance Disbursed ($920.00)",
      status: "completed",
      time: "Just now • Visa •••• 4821 & RTP #44109",
    },
    {
      label: "Digital Work Order & OCR Line Items Transmitted to Metro Collision",
      status: "completed",
      time: "Just now • Partner #RS-104",
    },
    {
      label: "Parts Pre-Order & Repair Bay #4 Dispatch Confirmed",
      status: "active",
      time: "Drop-off Tomorrow 8:30 AM • Est. Ready in 2 Business Days",
    },
    {
      label: "Final Quality Inspection & Lifetime Warranty Activation",
      status: "upcoming",
      time: "Upon Vehicle Pickup",
    },
  ];
  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full">
      <Card className="lg:col-span-5 border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Wrench className="h-4 w-4 text-primary" />
            Real-Time Repair Facility Dispatch Tracker
          </CardTitle>
          <CardDescription className="text-xs">
            Live integration with Metro Collision & EV Certified Center (#RS-104)
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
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

          <div className="flex items-center justify-between pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setLoanerConfirmed(true)}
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
              Work Order #WO-8842-SF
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
                <TableRow>
                  <TableCell className="text-xs font-medium">Rear Bumper Lower Fascia</TableCell>
                  <TableCell className="text-xs text-muted-foreground">Honda OEM #04715-TLA-A00ZZ</TableCell>
                  <TableCell className="text-xs"><Badge variant="secondary" className="text-xs">OEM Ordered</Badge></TableCell>
                  <TableCell className="text-xs text-right font-mono font-semibold">$610.00</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="text-xs font-medium">Bumper Overhaul & Refit</TableCell>
                  <TableCell className="text-xs text-muted-foreground">4.4 hrs @ $75/hr Certified Rate</TableCell>
                  <TableCell className="text-xs"><Badge variant="secondary" className="text-xs">Bay #4 Assigned</Badge></TableCell>
                  <TableCell className="text-xs text-right font-mono font-semibold">$330.00</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="text-xs font-medium">Two-Stage Clear Coat Refinish</TableCell>
                  <TableCell className="text-xs text-muted-foreground">3.6 hrs @ $80/hr Paint Booth</TableCell>
                  <TableCell className="text-xs"><Badge variant="secondary" className="text-xs">Scheduled</Badge></TableCell>
                  <TableCell className="text-xs text-right font-mono font-semibold">$288.00</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="text-xs font-medium">Ultrasonic Sensor Calibration + Tax</TableCell>
                  <TableCell className="text-xs text-muted-foreground">ADAS Pre/Post Scan</TableCell>
                  <TableCell className="text-xs"><Badge variant="secondary" className="text-xs">Included</Badge></TableCell>
                  <TableCell className="text-xs text-right font-mono font-semibold">$192.00</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </section>
  );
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
