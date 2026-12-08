import FraudScoreExplainabilityCard from "../components/FraudScoreExplainabilityCard";
import HipaaPhiAccessModal, { type PhiDocumentPayload } from "../components/HipaaPhiAccessModal";
import { AlertTriangle, ArrowLeft, Camera, CheckCircle2, Clock, Cpu, DollarSign, Eye, FileQuestion, FileText, Lock, ShieldAlert, Unlock, Wrench, ZoomIn } from "lucide-react";
import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, useModelIndex, useModelUpdate, useOrganization } from "@rhino-dev/rhino-react";
import { formatApiError } from "../lib/errors";
import { useCurrentUser, useResolvedClaim, formatCurrency, formatSlaRemaining } from "../lib/session";
import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Textarea } from "../components/ui/textarea";

interface LineItemRow {
  id: number;
  claim_id?: number | null;
  line_number?: number | null;
  category?: string | null;
  description?: string | null;
  part_type?: string | null;
  part_number?: string | null;
  part_cost?: number | string | null;
  labor_hours?: number | string | null;
  labor_rate?: number | string | null;
  labor_cost?: number | string | null;
  amount?: number | string | null;
  benchmark_amount?: number | string | null;
  variance_percent?: number | string | null;
  confidence_score?: number | null;
  verified?: boolean | null;
}

interface FraudAssessmentRow {
  id: number;
  claim_id?: number | null;
  fraud_score?: number | null;
  risk_tier?: string | null;
  anomaly_flags?: Array<{ code?: string; message?: string; evidence?: string; severity?: string }> | string[] | null;
  feature_contributions?: {
    photo_metadata_score?: number;
    duplicate_hash_score?: number;
    estimate_heuristic_score?: number;
    policy_history_score?: number;
    narrative_consistency_score?: number;
  } | null;
  evaluation_summary?: string | null;
}

interface DocumentRow {
  id: number;
  claim_id?: number | null;
  document_type?: string | null;
  file_name?: string | null;
  file_url?: string | null;
  mime_type?: string | null;
  is_phi?: boolean | null;
}

function AdjusterClaimWorkbenchSection0() {
  const navigate = useNavigate();
  const { id } = useParams();
  const organizationSlug = useOrganization();
  const { name: userName, email: userEmail } = useCurrentUser();
  const { claim, claimId: numericId, claimNumber, refetch: refetchClaim } = useResolvedClaim(id, "adjuster");
  const [lockError, setLockError] = useState<string | null>(null);

  const isLocked = Boolean(claim?.locked_by_email);
  const lockHolder = claim?.locked_by_name || claim?.locked_by_email || userName;
  const fraudScore = claim?.fraud_score ?? 64;
  const riskTier = (claim?.risk_tier || "medium").toUpperCase();

  const handleToggleLock = async () => {
    if (!organizationSlug || !numericId) return;
    setLockError(null);
    try {
      if (isLocked) {
        await api.post(`/${organizationSlug}/claims/${numericId}/unlock`, {
          handoff_notes: "Released from workbench header",
        });
      } else {
        await api.post(`/${organizationSlug}/claims/${numericId}/lock`, {
          locked_by_email: userEmail,
          locked_by_name: userName,
        });
      }
      refetchClaim();
    } catch (err) {
      setLockError(formatApiError(err, "Unable to change lock state."));
    }
  };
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
            Claim #{claimNumber}
          </Badge>
          <Badge
            variant={isLocked ? "default" : "outline"}
            className="text-xs gap-1"
          >
            {isLocked ? (
              <>
                <Lock className="h-3 w-3" />
                Locked by {lockHolder} (Active Docket • Auto-releases 18:00 EST)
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
            SLA: {formatSlaRemaining(claim?.sla_due_at)}
          </Badge>
          <Badge variant="secondary" className="text-xs gap-1">
            <ShieldAlert className="h-3 w-3 text-amber-600" />
            LangGraph Risk: {fraudScore}/100 ({riskTier} Tier)
          </Badge>
          {claim?.status && (
            <Badge variant="outline" className="text-xs">
              Status: {claim.status_label || claim.status}
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <span>
            Claimant: <strong className="text-foreground">{claim?.claimant_name || "Jordan Mercer"}</strong> (VIN {claim?.vehicle_vin || "1HGCV1F34LA009182"})
          </span>
          <span className="flex items-center gap-1">
            <Wrench className="h-3.5 w-3.5 text-primary" />
            Partner Shop: <strong className="text-foreground">{claim?.repair_shop?.name || "Bay Area Precision Auto Body"} (#{claim?.repair_shop?.partner_code || "RS-208"})</strong>
          </span>
          <span>
            STP Escalation: <strong className="text-amber-600 dark:text-amber-400">{claim?.stp_disqualification_reason || "Exceeds $2,000 threshold + Bodily Injury PHI"}</strong>
          </span>
          {lockError && (
            <span className="text-destructive font-semibold">{lockError}</span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => void handleToggleLock()}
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

const WORKBENCH_PHOTO_URLS = [
  "/images/ui-prototype/5190050.jpg",
  "/images/ui-prototype/8177051.jpg",
];

function AdjusterClaimWorkbenchSection1() {
  const { id } = useParams();
  const organizationSlug = useOrganization();
  const { claim, claimId: numericId, claimNumber, refetch: refetchClaim } = useResolvedClaim(id, "adjuster");

  const lineItemsQuery = useModelIndex<LineItemRow>(
    "claim_line_items",
    numericId ? { filters: { claim_id: numericId } } : undefined
  );
  const updateLineItem = useModelUpdate<LineItemRow>("claim_line_items");
  const assessmentsQuery = useModelIndex<FraudAssessmentRow>(
    "fraud_assessments",
    numericId ? { filters: { claim_id: numericId } } : undefined
  );
  const documentsQuery = useModelIndex<DocumentRow>(
    "claim_documents",
    numericId ? { filters: { claim_id: numericId } } : undefined
  );

  const lineItems = lineItemsQuery.data?.data ?? [];
  const assessment = assessmentsQuery.data?.data?.[0];
  const documents = documentsQuery.data?.data ?? [];

  const [showBoundingBoxes, setShowBoundingBoxes] = useState(true);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [inspectorTab, setInspectorTab] = useState("estimate");
  const [phiUnlocked, setPhiUnlocked] = useState(false);
  const [phiAutoLocked, setPhiAutoLocked] = useState(false);
  const [phiPayloads, setPhiPayloads] = useState<PhiDocumentPayload[]>([]);
  const [auditReason, setAuditReason] = useState("");

  const [editingItem, setEditingItem] = useState<LineItemRow | null>(null);
  const [editDesc, setEditDesc] = useState("");
  const [editPartType, setEditPartType] = useState("oem");
  const [editPartCost, setEditPartCost] = useState("0");
  const [editLaborHours, setEditLaborHours] = useState("0");
  const [editLaborRate, setEditLaborRate] = useState("78");
  const [lineItemError, setLineItemError] = useState<string | null>(null);

  const [clearRiskOpen, setClearRiskOpen] = useState(false);
  const [clearRiskNote, setClearRiskNote] = useState("");
  const [clearRiskError, setClearRiskError] = useState<string | null>(null);
  const [clearingRisk, setClearingRisk] = useState(false);

  const photoDocs = documents.filter((d) => !d.is_phi);
  const photos = (photoDocs.length > 0 ? photoDocs.slice(0, 2) : documents.slice(0, 2)).map((doc, idx) => ({
    id: `photo-${doc.id}`,
    label: doc.file_name || doc.document_type || `Damage Photo #${idx + 1}`,
    resolution: idx === 0 ? "4032x3024" : "3840x2160",
    detectedZones:
      idx === 0
        ? ["Rear Bumper Fascia", "Tail Light Assembly", "Quarter Panel Dent"]
        : ["Impact Bar Deformation", "Parking Sensor Harness"],
    url:
      doc.file_url && doc.file_url.startsWith("/images/")
        ? doc.file_url
        : WORKBENCH_PHOTO_URLS[idx % WORKBENCH_PHOTO_URLS.length],
  }));

  const openEditLineItem = (item: LineItemRow) => {
    setLineItemError(null);
    setEditingItem(item);
    setEditDesc(item.description || "");
    setEditPartType(item.part_type || "oem");
    setEditPartCost(String(item.part_cost ?? item.amount ?? 0));
    setEditLaborHours(String(item.labor_hours ?? 0));
    setEditLaborRate(String(item.labor_rate ?? 78));
  };

  const computedLineTotal =
    Number(editPartCost || 0) + Number(editLaborHours || 0) * Number(editLaborRate || 0);

  const handleSaveLineItem = () => {
    if (!editingItem) return;
    setLineItemError(null);
    const partCost = Number(editPartCost || 0);
    const laborHours = Number(editLaborHours || 0);
    const laborRate = Number(editLaborRate || 0);
    const newAmount = laborHours > 0 ? partCost + laborHours * laborRate : partCost;

    updateLineItem.mutate(
      {
        id: editingItem.id,
        data: {
          description: editDesc.trim(),
          part_type: editPartType,
          part_cost: partCost,
          labor_hours: laborHours,
          labor_rate: laborRate,
          amount: newAmount,
          verified: true,
        },
      },
      {
        onSuccess: () => {
          setEditingItem(null);
          void lineItemsQuery.refetch();
          refetchClaim();
        },
        onError: (err) => {
          setLineItemError(formatApiError(err, "Unable to update line item."));
        },
      }
    );
  };

  const handleConfirmClearRisk = async () => {
    if (!organizationSlug || !numericId) return;
    if (clearRiskNote.trim().length < 10) {
      setClearRiskError("A justification note of at least 10 characters is required.");
      return;
    }
    setClearRiskError(null);
    setClearingRisk(true);
    try {
      await api.post(`/${organizationSlug}/claims/${numericId}/disposition`, {
        disposition: "risk_cleared",
        adjuster_notes: clearRiskNote.trim(),
      });
      setClearingRisk(false);
      setClearRiskOpen(false);
      refetchClaim();
      void assessmentsQuery.refetch();
    } catch (err) {
      setClearingRisk(false);
      setClearRiskError(formatApiError(err, "Unable to clear risk flag."));
    }
  };

  const fraudScore = assessment?.fraud_score ?? claim?.fraud_score ?? 64;
  const fc = assessment?.feature_contributions;
  const customFactors = [
    {
      label: "Tool 1: prior_loss_history (NICB VIN Cross-Check)",
      explanation:
        assessment?.evaluation_summary ||
        `Prior loss history evaluated on VIN ${claim?.vehicle_vin || "1HGCV1F34LA009182"}.`,
      weight: `+${fc?.policy_history_score ?? 24} pts`,
      impact: (fc?.policy_history_score ?? 24) >= 20 ? ("high" as const) : ("medium" as const),
    },
    {
      label: "Tool 2: regional_labor_rates (DRP Rate Benchmark)",
      explanation: "Body labor rates compared against regional certified average.",
      weight: `+${fc?.estimate_heuristic_score ?? 26} pts`,
      impact: (fc?.estimate_heuristic_score ?? 26) >= 20 ? ("high" as const) : ("medium" as const),
    },
    {
      label: "Tool 3: photo_duplicate_check (Perceptual Hash)",
      explanation: "Perceptual hash match and EXIF GPS metadata evaluated across claim database.",
      weight: (fc?.duplicate_hash_score ?? 0) === 0 ? "0 pts (Passed)" : `+${fc?.duplicate_hash_score} pts`,
      impact: (fc?.duplicate_hash_score ?? 0) === 0 ? ("clear" as const) : ("high" as const),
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
          {photos.length === 0 ? (
            <div className="sm:col-span-2 rounded-xl border border-border p-6 text-center text-xs text-muted-foreground">
              No damage photos uploaded for this claim yet.
            </div>
          ) : (
          photos.map((photo) => (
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
          ))
          )}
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
              <TabsTrigger value="estimate" className="text-xs">Extracted Estimate Diff ({lineItems.length})</TabsTrigger>
              <TabsTrigger value="fraud" className="text-xs">LangGraph Fraud Agent ({fraudScore}/100)</TabsTrigger>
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
                      <TableHead className="text-xs">Variance / Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lineItems.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-xs text-muted-foreground text-center py-4">
                          No line items found for this claim.
                        </TableCell>
                      </TableRow>
                    ) : (
                      lineItems.map((item) => {
                        const variance = Number(item.variance_percent ?? 0);
                        return (
                          <TableRow key={item.id}>
                            <TableCell className="text-xs font-medium">
                              {item.description}
                              <span className="block text-[11px] text-muted-foreground uppercase">
                                {item.part_type || "oem"}
                              </span>
                            </TableCell>
                            <TableCell className="text-xs font-mono">
                              {formatCurrency(item.amount)}
                              {item.labor_rate ? ` ($${item.labor_rate}/hr)` : ""}
                            </TableCell>
                            <TableCell className="text-xs font-mono">
                              {formatCurrency(item.benchmark_amount ?? item.amount)}
                            </TableCell>
                            <TableCell className="text-xs">
                              <div className="flex items-center gap-1.5">
                                {variance > 5 ? (
                                  <Badge variant="destructive">+{Math.round(variance)}% Rate Flag</Badge>
                                ) : (
                                  <Badge variant="outline" className="text-emerald-600">0% Match</Badge>
                                )}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => openEditLineItem(item)}
                                  className="h-6 px-2 text-[11px]"
                                >
                                  Edit
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="fraud">
              <div className="flex flex-col gap-3">
                <FraudScoreExplainabilityCard
                  score={fraudScore}
                  riskLevel={claim?.status === "risk_cleared" ? "Risk Cleared" : "Elevated Review"}
                  customFactors={customFactors}
                />
                <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 p-3 text-xs">
                  <div>
                    <p className="font-semibold text-foreground">False-Positive Anomaly Override</p>
                    <p className="text-muted-foreground">
                      Dismiss non-fraudulent flags with a mandatory justification note to mark claim status as Risk Cleared.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (!organizationSlug || !numericId) return;
                        void api
                          .post(`/${organizationSlug}/claims/${numericId}/fraud-assessment`)
                          .then(() => {
                            refetchClaim();
                            void assessmentsQuery.refetch();
                          });
                      }}
                      className="text-xs shrink-0"
                    >
                      Re-Run LangGraph Agent
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setClearRiskError(null);
                        setClearRiskNote("");
                        setClearRiskOpen(true);
                      }}
                      className="text-xs shrink-0"
                    >
                      Clear Risk
                    </Button>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="police">
              <div className="rounded-lg border border-border bg-muted/30 p-3.5 text-xs flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-foreground">SFPD Incident Report #2025-0511-8910</span>
                  <Badge variant="secondary">98.7% OCR Confidence</Badge>
                </div>
                <p className="text-muted-foreground">
                  {claim?.incident_description ||
                    "Officer Narrative: Vehicle #1 stopped at red signal northbound on Townsend St when struck at ~18 mph by uninsured third-party sedan. Driver reported mild cervical neck stiffness at scene."}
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
                    claimId={claimNumber}
                    numericClaimId={numericId}
                    patientName={claim?.claimant_name || "Jordan Mercer"}
                    isUnlocked={phiUnlocked}
                    onUnlockSuccess={(reason, payload) => {
                      setPhiUnlocked(true);
                      setPhiAutoLocked(false);
                      setAuditReason(reason);
                      if (payload?.phi_documents) {
                        setPhiPayloads(payload.phi_documents);
                      }
                    }}
                    onAutoLock={() => {
                      setPhiUnlocked(false);
                      setPhiAutoLocked(true);
                    }}
                  />
                </div>

                {phiAutoLocked && (
                  <Alert className="border-amber-500/40 bg-amber-500/10">
                    <Clock className="h-4 w-4 text-amber-600" />
                    <AlertTitle className="text-xs font-bold">
                      HIPAA Session Auto-Locked After 15 Minutes of Inactivity
                    </AlertTitle>
                    <AlertDescription className="text-xs text-muted-foreground">
                      Medical records were automatically re-masked. Re-authenticate via "Unlock HIPAA PHI Records" to resume viewing.
                    </AlertDescription>
                  </Alert>
                )}

                {phiUnlocked ? (
                  <Alert className="border-emerald-500/40 bg-emerald-500/10">
                    <Eye className="h-4 w-4 text-emerald-600" />
                    <AlertTitle className="text-xs font-bold">
                      Decrypted Medical Record — UCSF Urgent Care Invoice #MED-9012
                    </AlertTitle>
                    <AlertDescription className="text-xs text-muted-foreground mt-1">
                      {phiPayloads[0]?.decrypted_payload ||
                        "ICD-10 Code: S13.4XXA (Cervical Sprain) • Cervical CT Scan Negative for Fracture • Billed MedPay Amount: $640.00 (Within $10,000 policy sub-limit)."}{" "}
                      Audit Reason Logged: "{auditReason}"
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

      <Dialog open={Boolean(editingItem)} onOpenChange={(open) => !open && setEditingItem(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              Edit OCR Line Item #{editingItem?.line_number || editingItem?.id}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Adjuster overrides recalculate line and claim totals in real time and write an audit log entry.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3 py-2 text-xs">
            <div className="flex flex-col gap-1">
              <Label className="text-xs font-semibold">Part / Operation Description</Label>
              <Input value={editDesc} onChange={(e) => setEditDesc(e.target.value)} className="text-xs" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <Label className="text-xs font-semibold">Part Type (OEM vs Aftermarket)</Label>
                <Select value={editPartType} onValueChange={setEditPartType}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-popover text-popover-foreground z-50">
                    <SelectItem value="oem">OEM</SelectItem>
                    <SelectItem value="aftermarket">Aftermarket</SelectItem>
                    <SelectItem value="reconditioned">Reconditioned</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1">
                <Label className="text-xs font-semibold">Part / Base Cost ($)</Label>
                <Input type="number" value={editPartCost} onChange={(e) => setEditPartCost(e.target.value)} className="text-xs" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <Label className="text-xs font-semibold">Labor Hours</Label>
                <Input type="number" step="0.1" value={editLaborHours} onChange={(e) => setEditLaborHours(e.target.value)} className="text-xs" />
              </div>
              <div className="flex flex-col gap-1">
                <Label className="text-xs font-semibold">Labor Rate ($/hr)</Label>
                <Input type="number" value={editLaborRate} onChange={(e) => setEditLaborRate(e.target.value)} className="text-xs" />
              </div>
            </div>
            <div className="rounded-lg border border-border bg-muted/40 p-2.5 flex items-center justify-between">
              <span className="text-muted-foreground">Recalculated Line Total:</span>
              <span className="font-mono font-bold text-foreground">{formatCurrency(computedLineTotal)}</span>
            </div>
            {lineItemError && <p className="text-xs font-medium text-destructive">{lineItemError}</p>}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" size="sm" onClick={() => setEditingItem(null)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleSaveLineItem} disabled={updateLineItem.isPending}>
              {updateLineItem.isPending ? "Saving…" : "Save Override & Log Audit"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={clearRiskOpen} onOpenChange={setClearRiskOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              Dismiss False-Positive Fraud Flag (Clear Risk)
            </DialogTitle>
            <DialogDescription className="text-xs">
              Enter a justification note explaining why the fraud anomaly is cleared. Status will transition to Risk Cleared.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 py-2">
            <Label htmlFor="clear-risk-note" className="text-xs font-semibold">
              Adjuster Justification Note (Min 10 characters)
            </Label>
            <Textarea
              id="clear-risk-note"
              rows={3}
              value={clearRiskNote}
              onChange={(e) => setClearRiskNote(e.target.value)}
              placeholder="e.g., Verified tear-down photos confirm new impact damage unrelated to 2023 claim..."
              className="text-xs"
            />
            {clearRiskError && <p className="text-xs font-medium text-destructive">{clearRiskError}</p>}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" size="sm" onClick={() => setClearRiskOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={() => void handleConfirmClearRisk()} disabled={clearingRisk}>
              {clearingRisk ? "Saving…" : "Confirm Risk Cleared"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function AdjusterClaimWorkbenchSection2() {
  const navigate = useNavigate();
  const { id } = useParams();
  const organizationSlug = useOrganization();
  const { claim, claimId: numericId, refetch: refetchClaim } = useResolvedClaim(id, "adjuster");
  const lineItemsQuery = useModelIndex<LineItemRow>(
    "claim_line_items",
    numericId ? { filters: { claim_id: numericId } } : undefined
  );
  const lineItems = lineItemsQuery.data?.data ?? [];
  const computedGross =
    lineItems.reduce((sum, item) => sum + Number(item.amount ?? 0), 0) ||
    Number(claim?.total_claimed_amount ?? 3840);
  const deductible = Number(claim?.deductible_amount ?? 500);
  const netPayout = Math.max(0, computedGross - deductible);
  const counterNet = Math.max(0, Math.round(computedGross * 0.82) - deductible);
  const shopName = claim?.repair_shop?.name || "Bay Area Precision Auto Body";
  const shopCode = claim?.repair_shop?.partner_code || "RS-208";

  const [dispositionStatus, setDispositionStatus] = useState("");
  const [submittingDisposition, setSubmittingDisposition] = useState(false);

  const [siuOpen, setSiuOpen] = useState(false);
  const [siuRationale, setSiuRationale] = useState("");
  const [siuError, setSiuError] = useState<string | null>(null);

  const [reasonDialogMode, setReasonDialogMode] = useState<"counter_offered" | "denied" | null>(null);
  const [policyReasonCode, setPolicyReasonCode] = useState("RATE_BENCHMARK_VARIANCE");
  const [reasonNarrative, setReasonNarrative] = useState("");
  const [counterAmountInput, setCounterAmountInput] = useState(String(counterNet + deductible));
  const [reasonError, setReasonError] = useState<string | null>(null);

  const handleApproveSettlement = async () => {
    if (!organizationSlug || !numericId) return;
    setSubmittingDisposition(true);
    try {
      const res = await api.post(`/${organizationSlug}/claims/${numericId}/disposition`, {
        disposition: "approved",
        approved_amount: computedGross,
        deductible_applied: deductible,
        net_payout: netPayout,
        disbursement_type: "rtp",
        adjuster_notes: "Approved after split-screen line-item and photo verification.",
      });
      setSubmittingDisposition(false);
      const ref = res.data?.settlement?.disbursement_reference || "RTP-LIVE";
      setDispositionStatus(
        `Approved! ${formatCurrency(deductible)} Deductible Charged & ${formatCurrency(netPayout)} Disbursed to ${shopName} (#${shopCode} • Ref ${ref})`
      );
      refetchClaim();
    } catch (err) {
      setSubmittingDisposition(false);
      setDispositionStatus(formatApiError(err, "Unable to approve settlement."));
    }
  };

  const handleRequestDocs = async () => {
    if (!organizationSlug || !numericId) return;
    setSubmittingDisposition(true);
    try {
      await api.post(`/${organizationSlug}/claims/${numericId}/disposition`, {
        disposition: "docs_requested",
        adjuster_notes: "Requested supplemental tear-down photos and updated sub-limit invoice.",
      });
      setSubmittingDisposition(false);
      setDispositionStatus("Supplement Photo Request Sent to Policyholder & Shop");
      refetchClaim();
    } catch (err) {
      setSubmittingDisposition(false);
      setDispositionStatus(formatApiError(err, "Unable to request documents."));
    }
  };

  const handleConfirmSiu = async () => {
    if (!organizationSlug || !numericId) return;
    if (siuRationale.trim().length < 10) {
      setSiuError("A narrative rationale of at least 10 characters is required for SIU referral.");
      return;
    }
    setSiuError(null);
    setSubmittingDisposition(true);
    try {
      await api.post(`/${organizationSlug}/claims/${numericId}/disposition`, {
        disposition: "siu_referral",
        adjuster_notes: siuRationale.trim(),
      });
      setSubmittingDisposition(false);
      setSiuOpen(false);
      setDispositionStatus("Claim Escalated to SIU Special Investigations Unit (STP Frozen)");
      refetchClaim();
    } catch (err) {
      setSubmittingDisposition(false);
      setSiuError(formatApiError(err, "Unable to escalate claim to SIU."));
    }
  };

  const handleConfirmCounterOrDeny = async () => {
    if (!organizationSlug || !numericId || !reasonDialogMode) return;
    if (!policyReasonCode.trim()) {
      setReasonError("A standard policy reason code is required.");
      return;
    }
    if (reasonNarrative.trim().length < 10) {
      setReasonError("An adjuster narrative explanation of at least 10 characters is required.");
      return;
    }
    setReasonError(null);
    setSubmittingDisposition(true);
    try {
      const approvedAmt = Number(counterAmountInput || 0);
      await api.post(`/${organizationSlug}/claims/${numericId}/disposition`, {
        disposition: reasonDialogMode,
        approved_amount: reasonDialogMode === "counter_offered" ? approvedAmt : 0,
        denial_reason_code: policyReasonCode,
        adjuster_notes: reasonNarrative.trim(),
      });
      setSubmittingDisposition(false);
      const mode = reasonDialogMode;
      setReasonDialogMode(null);
      setDispositionStatus(
        mode === "counter_offered"
          ? `Counter-Estimate (${formatCurrency(approvedAmt)} Gross) Transmitted to Partner Shop`
          : `Claim Denied (${policyReasonCode}) & Decision Recorded in Audit Ledger`
      );
      refetchClaim();
    } catch (err) {
      setSubmittingDisposition(false);
      setReasonError(formatApiError(err, "Unable to submit disposition."));
    }
  };

  const handleReleaseToQueue = async () => {
    if (organizationSlug && numericId) {
      await api
        .post(`/${organizationSlug}/claims/${numericId}/unlock`, {
          handoff_notes: "Released from adjudication dock back to shared queue.",
        })
        .catch(() => {});
    }
    navigate("/adjuster/claims");
  };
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
          Gross Estimate: <strong>{formatCurrency(computedGross)}</strong> • Deductible Auto-Charge (Card on File): <strong>{formatCurrency(deductible)}</strong> • Net Partner Shop RTP Payout: <strong>{formatCurrency(netPayout)}</strong>
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          disabled={submittingDisposition}
          onClick={() => void handleApproveSettlement()}
          className="gap-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Approve Settlement ({formatCurrency(netPayout)} Net to Partner Shop)
        </Button>

        <Button
          variant="secondary"
          size="sm"
          disabled={submittingDisposition}
          onClick={() => {
            setReasonError(null);
            setPolicyReasonCode("RATE_BENCHMARK_VARIANCE");
            setReasonNarrative("Counter-offer calibrated to regional DRP certified labor rate ($78/hr).");
            setCounterAmountInput(String(counterNet + deductible));
            setReasonDialogMode("counter_offered");
          }}
          className="gap-1.5 text-xs"
        >
          <DollarSign className="h-3.5 w-3.5" />
          Counter Estimate ({formatCurrency(counterNet)} Net)
        </Button>

        <Button
          variant="outline"
          size="sm"
          disabled={submittingDisposition}
          onClick={() => {
            setReasonError(null);
            setPolicyReasonCode("PRIOR_DAMAGE_EXCLUSION");
            setReasonNarrative("");
            setReasonDialogMode("denied");
          }}
          className="gap-1.5 text-xs"
        >
          Deny Claim
        </Button>

        <Button
          variant="outline"
          size="sm"
          disabled={submittingDisposition}
          onClick={() => void handleRequestDocs()}
          className="gap-1.5 text-xs"
        >
          <FileQuestion className="h-3.5 w-3.5" />
          Request Docs
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void handleReleaseToQueue()}
          className="gap-1.5 text-xs"
        >
          <Unlock className="h-3.5 w-3.5" />
          Release Lock to Shared Queue
        </Button>

        <Button
          variant="destructive"
          size="sm"
          disabled={submittingDisposition}
          onClick={() => {
            setSiuError(null);
            setSiuRationale("");
            setSiuOpen(true);
          }}
          className="gap-1.5 text-xs"
        >
          <ShieldAlert className="h-3.5 w-3.5" />
          Escalate to SIU
        </Button>
      </div>

      <Dialog open={siuOpen} onOpenChange={setSiuOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              Escalate Claim to Special Investigative Unit (SIU)
            </DialogTitle>
            <DialogDescription className="text-xs">
              Referring to SIU freezes straight-through payouts and notifies the fraud unit. A narrative rationale is mandatory.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 py-2">
            <Label htmlFor="siu-rationale" className="text-xs font-semibold">
              Mandatory SIU Referral Rationale (Min 10 characters)
            </Label>
            <Textarea
              id="siu-rationale"
              rows={3}
              value={siuRationale}
              onChange={(e) => setSiuRationale(e.target.value)}
              placeholder="Detail the fraud indicators, prior loss overlap, or metadata discrepancy..."
              className="text-xs"
            />
            {siuError && <p className="text-xs font-medium text-destructive">{siuError}</p>}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" size="sm" onClick={() => setSiuOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" onClick={() => void handleConfirmSiu()} disabled={submittingDisposition}>
              {submittingDisposition ? "Referring…" : "Confirm SIU Referral"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(reasonDialogMode)} onOpenChange={(open) => !open && setReasonDialogMode(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              {reasonDialogMode === "denied" ? "Deny Claim Settlement" : "Counter-Offer Repair Estimate"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Reducing or denying a claim requires selecting a standard policy reason code and entering an adjuster narrative explanation.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3 py-2 text-xs">
            <div className="flex flex-col gap-1">
              <Label className="text-xs font-semibold">Standard Policy Reason Code</Label>
              <Select value={policyReasonCode} onValueChange={setPolicyReasonCode}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover text-popover-foreground z-50">
                  <SelectItem value="RATE_BENCHMARK_VARIANCE">RATE_BENCHMARK_VARIANCE — Labor Rate Exceeds Regional DRP Cap</SelectItem>
                  <SelectItem value="OEM_PART_ALLOWANCE">OEM_PART_ALLOWANCE — Aftermarket / Reconditioned Part Allowance Applied</SelectItem>
                  <SelectItem value="PRIOR_DAMAGE_EXCLUSION">PRIOR_DAMAGE_EXCLUSION — Pre-Existing / Prior Unrepaired Damage</SelectItem>
                  <SelectItem value="COVERAGE_LAPSE">COVERAGE_LAPSE — Loss Outside Active Policy Coverage Terms</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {reasonDialogMode === "counter_offered" && (
              <div className="flex flex-col gap-1">
                <Label className="text-xs font-semibold">Counter-Offered Gross Settlement Amount ($)</Label>
                <Input
                  type="number"
                  value={counterAmountInput}
                  onChange={(e) => setCounterAmountInput(e.target.value)}
                  className="text-xs"
                />
              </div>
            )}
            <div className="flex flex-col gap-1">
              <Label htmlFor="disposition-narrative" className="text-xs font-semibold">
                Adjuster Narrative Explanation (Required, min 10 chars)
              </Label>
              <Textarea
                id="disposition-narrative"
                rows={3}
                value={reasonNarrative}
                onChange={(e) => setReasonNarrative(e.target.value)}
                placeholder="Provide policy rationale for the claimant and audit log..."
                className="text-xs"
              />
            </div>
            {reasonError && <p className="text-xs font-medium text-destructive">{reasonError}</p>}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" size="sm" onClick={() => setReasonDialogMode(null)}>
              Cancel
            </Button>
            <Button size="sm" onClick={() => void handleConfirmCounterOrDeny()} disabled={submittingDisposition}>
              {submittingDisposition ? "Submitting…" : "Record Decision & Notify Claimant"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

export function AdjusterClaimWorkbenchPage() {
  return <AdjusterClaimWorkbench />;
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
