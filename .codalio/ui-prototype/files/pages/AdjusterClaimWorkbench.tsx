import FraudScoreExplainabilityCard from "../components/FraudScoreExplainabilityCard";
import HipaaPhiAccessModal from "../components/HipaaPhiAccessModal";
import { AlertTriangle, ArrowLeft, Camera, CheckCircle2, Clock, Cpu, DollarSign, Eye, FileQuestion, FileText, Lock, ShieldAlert, Unlock, Wrench, ZoomIn } from "lucide-react";
import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";

function AdjusterClaimWorkbenchSection0() {
  const navigate = useNavigate();
  const { id } = useParams();
  const claimId = id || "CP-8910";
  const [isLocked, setIsLocked] = useState(true);
  return (
    <section className="sticky top-16 z-20 bg-card/95 backdrop-blur border border-border rounded-xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-4 w-full">
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/adjuster/claims")}
            className="h-7 px-2 text-xs gap-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Queue
          </Button>
          <Badge variant="outline" className="text-xs font-mono font-bold">
            Claim #{claimId}
          </Badge>
          <Badge
            variant={isLocked ? "default" : "outline"}
            className="text-xs gap-1"
          >
            {isLocked ? (
              <>
                <Lock className="h-3 w-3" />
                Locked by Brenda Vance (Active Docket • Auto-releases 18:00 EST)
              </>
            ) : (
              <>
                <Unlock className="h-3 w-3 text-amber-600" />
                Released to Shared Unassigned Queue
              </>
            )}
          </Badge>
          <Badge variant="destructive" className="text-xs gap-1">
            <Clock className="h-3 w-3" />
            SLA: 01h 18m remaining
          </Badge>
          <Badge variant="secondary" className="text-xs gap-1">
            <ShieldAlert className="h-3 w-3 text-amber-600" />
            LangGraph Risk: 64/100 (Elevated Tier)
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <span>
            Claimant: <strong className="text-foreground">Jordan Mercer</strong> (Policy #POL-2025-44102)
          </span>
          <span className="flex items-center gap-1">
            <Wrench className="h-3.5 w-3.5 text-primary" />
            Partner Shop: <strong className="text-foreground">Bay Area Precision Auto Body (#RS-208)</strong>
          </span>
          <span>
            STP Escalation: <strong className="text-amber-600 dark:text-amber-400">Exceeds $2,000 threshold ($3,840) + Bodily Injury PHI</strong>
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsLocked(!isLocked)}
          className="h-8 text-xs gap-1.5"
        >
          {isLocked ? (
            <>
              <Unlock className="h-3.5 w-3.5" />
              Release Lock to Shared Queue
            </>
          ) : (
            <>
              <Lock className="h-3.5 w-3.5 text-primary" />
              Re-Lock to My Active Docket
            </>
          )}
        </Button>
      </div>
    </section>
  );
}

function AdjusterClaimWorkbenchSection1() {
  const [showBoundingBoxes, setShowBoundingBoxes] = useState(true);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [inspectorTab, setInspectorTab] = useState("estimate");
  const [phiUnlocked, setPhiUnlocked] = useState(false);
  const [auditReason, setAuditReason] = useState("");

  const photos = [
    {
      id: "photo-1",
      label: "Rear Quarter Impact (Roadside HEIC)",
      resolution: "4032x3024",
      detectedZones: ["Rear Bumper Fascia", "Tail Light Assembly", "Quarter Panel Dent"],
      url: "/images/ui-prototype/5190050.jpg",
    },
    {
      id: "photo-2",
      label: "Partner Shop Tear-Down Photo #2",
      resolution: "3840x2160",
      detectedZones: ["Impact Bar Deformation", "Parking Sensor Harness"],
      url: "/images/ui-prototype/8177051.jpg",
    },
  ];
  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start w-full">
      <Card className="lg:col-span-6 border-border bg-card shadow-sm flex flex-col gap-3">
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Camera className="h-4 w-4 text-primary" />
                Synchronized Damage Photo Comparison Pane
              </CardTitle>
              <CardDescription className="text-xs">
                Compare policyholder roadside HEIC vs. shop tear-down imagery & bounding boxes
              </CardDescription>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                variant={showBoundingBoxes ? "default" : "outline"}
                size="sm"
                onClick={() => setShowBoundingBoxes(!showBoundingBoxes)}
                className="h-7 text-xs"
              >
                {showBoundingBoxes ? "AI Bounding Boxes: ON" : "AI Bounding Boxes: OFF"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setZoomLevel(zoomLevel === 1 ? 1.25 : 1)}
                className="h-7 text-xs gap-1"
              >
                <ZoomIn className="h-3.5 w-3.5" />
                {zoomLevel === 1 ? "100%" : "125%"}
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {photos.map((photo) => (
            <div key={photo.id} className="rounded-xl border border-border overflow-hidden bg-muted/20 flex flex-col">
              <div className="relative aspect-[4/3] overflow-hidden">
                <img
                  src={photo.url}
                  alt={photo.label}
                  style={{ transform: `scale(${zoomLevel})` }}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-200"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                {showBoundingBoxes && (
                  <div className="absolute inset-4 border-2 border-dashed border-amber-400 rounded-lg pointer-events-none flex items-start justify-end p-1.5">
                    <span className="bg-black/80 text-amber-300 text-[11px] font-mono px-1.5 py-0.5 rounded">
                      Prior 2023 Loss Zone Diff
                    </span>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 p-3">
                  <p className="text-xs font-bold text-white">{photo.label}</p>
                  <p className="text-[11px] text-white/80 font-mono">{photo.resolution} • EXIF GPS Verified</p>
                </div>
              </div>
              <div className="p-2.5 flex flex-wrap gap-1">
                {photo.detectedZones.map((z, i) => (
                  <Badge key={i} variant="secondary" className="text-[11px]">
                    {z}
                  </Badge>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="lg:col-span-6 border-border bg-card shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-bold">
            Tabbed Adjudication Inspector (OCR Diff, LangGraph Tools & HIPAA PHI Vault)
          </CardTitle>
          <CardDescription className="text-xs">
            Zero context-switching: inspect line items, 3-tool fraud breakdown, and gated medical records side by side
          </CardDescription>
        </CardHeader>

        <CardContent>
          <Tabs value={inspectorTab} onValueChange={setInspectorTab} className="w-full flex flex-col gap-3">
            <TabsList className="flex flex-wrap h-auto gap-1 bg-muted/60 p-1 justify-start">
              <TabsTrigger value="estimate" className="text-xs">Extracted Estimate Diff (4)</TabsTrigger>
              <TabsTrigger value="fraud" className="text-xs">LangGraph Fraud Agent (64/100)</TabsTrigger>
              <TabsTrigger value="police" className="text-xs">Police Report OCR</TabsTrigger>
              <TabsTrigger value="phi" className="text-xs gap-1">
                <Lock className="h-3 w-3 text-amber-600" />
                PHI Medical Records
              </TabsTrigger>
            </TabsList>

            <TabsContent value="estimate">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Line Item</TableHead>
                      <TableHead className="text-xs">Submitted</TableHead>
                      <TableHead className="text-xs">DRP Benchmark</TableHead>
                      <TableHead className="text-xs">Variance</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell className="text-xs font-medium">Rear Quarter Panel & Bumper Assembly</TableCell>
                      <TableCell className="text-xs font-mono">$1,680.00</TableCell>
                      <TableCell className="text-xs font-mono">$1,680.00</TableCell>
                      <TableCell className="text-xs"><Badge variant="outline" className="text-emerald-600">0% Match</Badge></TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="text-xs font-medium">Body & Structural Labor (12 hrs)</TableCell>
                      <TableCell className="text-xs font-mono">$1,380.00 ($115/hr)</TableCell>
                      <TableCell className="text-xs font-mono">$936.00 ($78/hr)</TableCell>
                      <TableCell className="text-xs"><Badge variant="destructive">+47% Rate Flag</Badge></TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="text-xs font-medium">Paint Booth & Clear Coat Blend</TableCell>
                      <TableCell className="text-xs font-mono">$490.00</TableCell>
                      <TableCell className="text-xs font-mono">$490.00</TableCell>
                      <TableCell className="text-xs"><Badge variant="outline" className="text-emerald-600">0% Match</Badge></TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="text-xs font-medium">Blind-Spot Radar Calibration</TableCell>
                      <TableCell className="text-xs font-mono">$290.00</TableCell>
                      <TableCell className="text-xs font-mono">$290.00</TableCell>
                      <TableCell className="text-xs"><Badge variant="outline" className="text-emerald-600">0% Match</Badge></TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="fraud">
              <FraudScoreExplainabilityCard
                score={64}
                riskLevel="Elevated Review"
                customFactors={[
                  {
                    label: "Tool 1: prior_loss_history (NICB VIN Cross-Check)",
                    explanation: "1 prior rear bumper claim in 2023 on same VIN; requires adjuster tear-down photo diff verification.",
                    weight: "+38 pts",
                    impact: "high",
                  },
                  {
                    label: "Tool 2: regional_labor_rates (DRP Rate Benchmark)",
                    explanation: "Body labor rate billed at $115/hr vs $78/hr regional certified average (+47% variance).",
                    weight: "+26 pts",
                    impact: "high",
                  },
                  {
                    label: "Tool 3: photo_duplicate_check (Perceptual Hash)",
                    explanation: "No perceptual hash match found in 4.2M industry claim database; EXIF GPS verified.",
                    weight: "0 pts (Passed)",
                    impact: "clear",
                  },
                ]}
              />
            </TabsContent>

            <TabsContent value="police">
              <div className="rounded-lg border border-border bg-muted/30 p-3.5 text-xs flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-foreground">SFPD Incident Report #2025-0511-8910</span>
                  <Badge variant="secondary">98.7% OCR Confidence</Badge>
                </div>
                <p className="text-muted-foreground">
                  Officer Narrative: Vehicle #1 (Mercer) stopped at red signal northbound on Townsend St when struck at ~18 mph by uninsured third-party sedan. Driver reported mild cervical neck stiffness at scene.
                </p>
              </div>
            </TabsContent>

            <TabsContent value="phi">
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 p-3">
                  <div className="text-xs">
                    <p className="font-bold text-foreground">HIPAA Protected Health Information (PHI) Vault</p>
                    <p className="text-muted-foreground">
                      Every access requires step-up MFA re-authentication and logs to the immutable security audit ledger.
                    </p>
                  </div>
                  <HipaaPhiAccessModal
                    claimId="CP-8910"
                    patientName="Jordan Mercer"
                    isUnlocked={phiUnlocked}
                    onUnlockSuccess={(reason) => {
                      setPhiUnlocked(true);
                      setAuditReason(reason);
                    }}
                  />
                </div>

                {phiUnlocked ? (
                  <Alert className="border-emerald-500/40 bg-emerald-500/10">
                    <Eye className="h-4 w-4 text-emerald-600" />
                    <AlertTitle className="text-xs font-bold">
                      Decrypted Medical Record — UCSF Urgent Care Invoice #MED-9012
                    </AlertTitle>
                    <AlertDescription className="text-xs text-muted-foreground mt-1">
                      ICD-10 Code: S13.4XXA (Cervical Sprain) • Cervical CT Scan Negative for Fracture • Billed MedPay Amount: <strong>$640.00</strong> (Within $10,000 policy sub-limit). Audit Reason Logged: "{auditReason}"
                    </AlertDescription>
                  </Alert>
                ) : (
                  <Alert className="border-amber-500/40 bg-amber-500/10">
                    <Lock className="h-4 w-4 text-amber-600" />
                    <AlertTitle className="text-xs font-bold">
                      Encrypted Medical Payload (AES-256-GCM)
                    </AlertTitle>
                    <AlertDescription className="text-xs text-muted-foreground">
                      Click "Unlock HIPAA PHI Records" above to authenticate and decrypt ICD-10 diagnostic codes and ER billing line items.
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </section>
  );
}

function AdjusterClaimWorkbenchSection2() {
  const navigate = useNavigate();
  const [dispositionStatus, setDispositionStatus] = useState("");
  return (
    <section className="sticky bottom-4 z-20 bg-card/95 backdrop-blur border-2 border-primary/20 rounded-xl p-4 shadow-lg flex flex-wrap items-center justify-between gap-4 w-full">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <Badge className="bg-emerald-600 text-white text-xs">
            One-Click Adjudication Dock
          </Badge>
          {dispositionStatus && (
            <Badge variant="outline" className="text-xs border-primary text-primary font-semibold">
              {dispositionStatus}
            </Badge>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Gross Estimate: <strong>$3,840.00</strong> • Deductible Auto-Charge (Card on File): <strong>$500.00</strong> • Net Partner Shop RTP Payout: <strong>$3,340.00</strong>
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          onClick={() =>
            setDispositionStatus("Approved! $500 Deductible Charged & $3,340.00 Disbursed to Bay Area Precision Auto Body (#RS-208)")
          }
          className="gap-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Approve Settlement ($3,340 Net to Partner Shop)
        </Button>

        <Button
          variant="secondary"
          size="sm"
          onClick={() =>
            setDispositionStatus("Counter-Estimate ($2,690 Net @ $78/hr Certified Labor Rate) Transmitted to Partner Shop")
          }
          className="gap-1.5 text-xs"
        >
          <DollarSign className="h-3.5 w-3.5" />
          Counter Estimate ($2,690 Net)
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setDispositionStatus("Supplement Photo Request Sent to Policyholder & Shop")}
          className="gap-1.5 text-xs"
        >
          <FileQuestion className="h-3.5 w-3.5" />
          Request Docs
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate("/adjuster/claims")}
          className="gap-1.5 text-xs"
        >
          <Unlock className="h-3.5 w-3.5" />
          Release Lock to Shared Queue
        </Button>

        <Button
          variant="destructive"
          size="sm"
          onClick={() => setDispositionStatus("Claim Escalated to SIU Special Investigations Unit")}
          className="gap-1.5 text-xs"
        >
          <ShieldAlert className="h-3.5 w-3.5" />
          Escalate to SIU
        </Button>
      </div>
    </section>
  );
}

export default function AdjusterClaimWorkbench() {
  return (
    <div className="w-full min-w-0 overflow-x-hidden">
      <div className="flex flex-col gap-4 w-full min-w-0">
        <AdjusterClaimWorkbenchSection0 />
        <AdjusterClaimWorkbenchSection1 />
        <AdjusterClaimWorkbenchSection2 />
      </div>
    </div>
  );
}
