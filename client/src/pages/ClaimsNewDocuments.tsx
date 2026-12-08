import FnolProgressStepper from "../components/FnolProgressStepper";
import { ArrowLeft, ArrowRight, Camera, CheckCircle2, FileText, Lock, Plus, RefreshCw, ShieldCheck, Sparkles, Upload } from "lucide-react";
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useModelIndex, useModelStore } from "@rhino-dev/rhino-react";
import { formatApiError } from "../lib/errors";
import { getActiveDraftClaimId, formatCurrency, type ClaimRecord } from "../lib/session";
import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
import { Label } from "../components/ui/label";
import { Progress } from "../components/ui/progress";
import { Switch } from "../components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";

interface ClaimDocumentRow {
  id: number;
  claim_id?: number | null;
  document_type?: string | null;
  file_name?: string | null;
  file_url?: string | null;
  file_size?: number | null;
  mime_type?: string | null;
  is_phi?: boolean | null;
  extraction_status?: string | null;
  exif_captured_at?: string | null;
  uploaded_at?: string | null;
}

interface LineItemRow {
  id: number;
  claim_id?: number | null;
  line_number?: number | null;
  category?: string | null;
  description?: string | null;
  quantity_label?: string | null;
  part_cost?: number | string | null;
  labor_hours?: number | string | null;
  labor_rate?: number | string | null;
  amount?: number | string | null;
  confidence_score?: number | null;
}

function useActiveClaim() {
  const claimsQuery = useModelIndex<ClaimRecord>("claims");
  const claims = claimsQuery.data?.data ?? [];
  const storedId = getActiveDraftClaimId();
  const activeClaim =
    (storedId ? claims.find((c) => c.id === storedId) : undefined) ??
    claims.find((c) => c.status === "draft") ??
    claims[0];
  return { activeClaim, claimId: activeClaim?.id ?? storedId ?? undefined };
}

function ClaimsNewDocumentsSection0() {
  const navigate = useNavigate();
  const { activeClaim } = useActiveClaim();
  return (
    <section className="w-full flex flex-col gap-3">
      <FnolProgressStepper
        currentStep={2}
        totalSteps={4}
        stepTitle="Step 2 of 4: Camera-Guided Damage Photos & Repair Estimates"
        autoSaveStatus={`Draft #${activeClaim?.claim_number || "CP-00001"} Auto-Saved 1s ago`}
      />
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/claims/new")}
          className="gap-1.5 text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Step 1: Incident Specifics
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate("/claims/new/repair-shop")}
          className="gap-1.5 text-xs"
        >
          Continue to Step 3: Select Certified Repair Shop
          <ArrowRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </section>
  );
}

function ClaimsNewDocumentsSection1() {
  const { claimId } = useActiveClaim();
  const createDocument = useModelStore<ClaimDocumentRow>("claim_documents");
  const docsQuery = useModelIndex<ClaimDocumentRow>(
    "claim_documents",
    claimId ? { filters: { claim_id: claimId } } : undefined
  );
  const uploadedDocs = docsQuery.data?.data ?? [];
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [angles, setAngles] = useState([
    {
      id: "rear_bumper",
      label: "Rear Bumper & Impact Zone",
      required: true,
      captured: true,
      resolution: "4032x3024 HEIC",
      validationStatus: "Verified: Clear lighting, VIN tag matched",
      image: "/images/ui-prototype/5190050.jpg",
    },
    {
      id: "vin_plate",
      label: "Driver Door VIN Barcode / Odometer",
      required: true,
      captured: true,
      resolution: "3840x2160 HEIC",
      validationStatus: "Verified: VIN 5J6RW2H89PL019284",
      image: "/images/ui-prototype/8177051.jpg",
    },
    {
      id: "wide_angle",
      label: "Full Vehicle 45° Angle",
      required: true,
      captured: true,
      resolution: "4032x3024 HEIC",
      validationStatus: "Verified: License plate visible",
      image: "/images/ui-prototype/1400243.jpg",
    },
    {
      id: "optional_detail",
      label: "Close-Up Paint / Sensor Detail",
      required: false,
      captured: true,
      resolution: "3840x2160 HEIC",
      validationStatus: "Verified: Ultrasonic parking sensor intact",
      image: "/images/ui-prototype/63930.jpg",
    },
  ]);

  const toggleCapture = (id: string) => {
    setUploadError(null);
    const angle = angles.find((a) => a.id === id);
    if (!claimId) {
      setUploadError("Please complete Step 1 to create a claim draft before uploading photos.");
      return;
    }
    createDocument.mutate(
      {
        claim_id: claimId,
        document_type: "damage_photo",
        file_name: `${id}.jpg`,
        file_url: angle?.image || `/images/ui-prototype/5190050.jpg`,
        file_size: 2450000,
        mime_type: "image/jpeg",
        is_phi: false,
        uploaded_at: new Date().toISOString(),
      },
      {
        onSuccess: (doc) => {
          setAngles((prev) =>
            prev.map((a) =>
              a.id === id
                ? {
                    ...a,
                    captured: true,
                    validationStatus: `Uploaded ${doc.file_name || id} • status: ${doc.extraction_status || "queued"}`,
                  }
                : a
            )
          );
          void docsQuery.refetch();
        },
        onError: (err) => {
          setUploadError(
            formatApiError(err, "File format not supported. Please upload JPG, PNG, or PDF files.")
          );
        },
      }
    );
  };

  const capturedCount = angles.filter((a) => a.captured).length;
  return (
    <section className="flex flex-col gap-4 w-full">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Camera className="h-5 w-5 text-primary" />
            Camera-Guided Vehicle Angle Capture (Instant EXIF & Lighting Validation)
          </h2>
          <p className="text-xs text-muted-foreground">
            Our computer vision pre-validates lighting, focus, and EXIF GPS metadata so your claim never stalls for blurry photos.
          </p>
        </div>
        <Badge className="bg-emerald-600 text-white text-xs gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {capturedCount} of 4 Vehicle Angles Verified ({uploadedDocs.length} Saved)
        </Badge>
      </div>

      {uploadError && (
        <Alert className="border-destructive/40 bg-destructive/10">
          <AlertTitle className="text-xs font-bold text-destructive">Upload Validation Error</AlertTitle>
          <AlertDescription className="text-xs text-destructive">{uploadError}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {angles.map((angle) => (
          <Card key={angle.id} className="overflow-hidden border-border bg-card shadow-sm">
            <div className="relative aspect-[16/9]">
              <img
                src={angle.image}
                alt={angle.label}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
              <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                <Badge variant={angle.required ? "default" : "secondary"} className="text-xs">
                  {angle.required ? "Required Angle" : "Optional Detail"}
                </Badge>
                <Badge className="bg-emerald-600/95 text-white text-xs gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  {angle.captured ? "EXIF & Blur Check Passed" : "Ready"}
                </Badge>
              </div>
              <div className="absolute inset-x-0 bottom-0 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-white/80">
                  Guided Frame Overlay • {angle.resolution}
                </p>
                <h3 className="text-base font-bold text-white">{angle.label}</h3>
              </div>
            </div>
            <CardContent className="p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  {angle.validationStatus}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => toggleCapture(angle.id)}
                  className="h-7 text-xs gap-1"
                >
                  <RefreshCw className="h-3 w-3" />
                  {angle.captured ? "Retake Photo" : "Simulate Capture"}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}

function ClaimsNewDocumentsSection2() {
  const navigate = useNavigate();
  const { activeClaim, claimId } = useActiveClaim();
  const createDocument = useModelStore<ClaimDocumentRow>("claim_documents");
  const lineItemsQuery = useModelIndex<LineItemRow>(
    "claim_line_items",
    claimId ? { filters: { claim_id: claimId } } : undefined
  );
  const lineItems = lineItemsQuery.data?.data ?? [];
  const [policeAttached, setPoliceAttached] = useState(false);
  const [includePhi, setIncludePhi] = useState(Boolean(activeClaim?.phi_present));
  const [docError, setDocError] = useState<string | null>(null);

  const grossTotal = lineItems.reduce((sum, item) => sum + Number(item.amount ?? item.part_cost ?? 0), 0) || Number(activeClaim?.total_claimed_amount ?? 0);
  const deductible = Number(activeClaim?.deductible_amount ?? 500);
  const netPayout = Math.max(0, grossTotal - deductible);

  const handleAttachPoliceReport = () => {
    setDocError(null);
    if (!claimId) {
      setDocError("Save Step 1 first to attach a police report.");
      return;
    }
    createDocument.mutate(
      {
        claim_id: claimId,
        document_type: "police_report",
        file_name: "SFPD_Exchange_Report_SF_2025_119.pdf",
        file_url: "https://storage.claimpilot.io/claims/police_report.pdf",
        file_size: 512000,
        mime_type: "application/pdf",
        is_phi: false,
        uploaded_at: new Date().toISOString(),
      },
      {
        onSuccess: () => {
          setPoliceAttached(true);
          void lineItemsQuery.refetch();
        },
        onError: (err) => {
          setDocError(formatApiError(err, "File format not supported. Please upload JPG, PNG, or PDF files."));
        },
      }
    );
  };

  const handleTogglePhi = (checked: boolean) => {
    setDocError(null);
    setIncludePhi(checked);
    if (!checked || !claimId) return;
    createDocument.mutate(
      {
        claim_id: claimId,
        document_type: "medical_bill",
        file_name: "Metro_ER_Cervical_Triage_PHI.pdf",
        file_url: "https://vault-phi.claimpilot.io/claims/medical_bill.pdf",
        file_size: 1024000,
        mime_type: "application/pdf",
        is_phi: true,
        uploaded_at: new Date().toISOString(),
      },
      {
        onSuccess: () => {
          void lineItemsQuery.refetch();
        },
        onError: (err) => {
          setDocError(formatApiError(err, "Unable to store PHI document."));
        },
      }
    );
  };
  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full">
      <Card className="lg:col-span-5 border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" />
            Upload Repair Estimate & Supporting Docs
          </CardTitle>
          <CardDescription className="text-xs">
            In-app OCR extracts repair line items, labor hours, and OEM part codes in real time.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-xs">
          <div className="flex items-center justify-between rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <div>
                <p className="font-semibold text-foreground">Metro_Collision_Prelim_Est_8842.pdf</p>
                <p className="text-muted-foreground">Parsed {lineItems.length} line items • Total: {formatCurrency(grossTotal)} (99.2% OCR confidence)</p>
              </div>
            </div>
            <Badge variant="outline" className="text-xs">Parsed</Badge>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 p-3">
            <div>
              <p className="font-semibold text-foreground">Police Incident / Exchange Report (Optional for &lt;$2k)</p>
              <p className="text-muted-foreground">SFPD Traffic Info Exchange Slip #SF-2025-119</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleAttachPoliceReport}
              disabled={createDocument.isPending}
              className="h-7 text-xs gap-1"
            >
              <Upload className="h-3 w-3" />
              {policeAttached ? "Attached" : "Attach PDF"}
            </Button>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 p-3">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-amber-600 shrink-0" />
              <div>
                <Label htmlFor="phi-toggle" className="text-xs font-semibold cursor-pointer">
                  Include Bodily Injury / Medical Bill (HIPAA Encrypted Vault)
                </Label>
                <p className="text-muted-foreground">AES-256 field encryption + step-up adjuster audit log</p>
              </div>
            </div>
            <Switch id="phi-toggle" checked={includePhi} onCheckedChange={handleTogglePhi} />
          </div>
          {docError && (
            <p className="text-xs font-medium text-destructive">{docError}</p>
          )}
        </CardContent>
      </Card>

      <Card className="lg:col-span-7 border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                Real-Time OCR Line-Item Extraction Preview
              </CardTitle>
              <CardDescription className="text-xs">
                Extracted from Metro_Collision_Prelim_Est_8842.pdf • Eligible for STP Rule #STP-101 (&lt; $2,000)
              </CardDescription>
            </div>
            <Badge className="bg-emerald-600 text-white text-xs">
              Gross Total: {formatCurrency(grossTotal)}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Category</TableHead>
                  <TableHead className="text-xs">Extracted Line Item Description</TableHead>
                  <TableHead className="text-xs">Qty / Hrs</TableHead>
                  <TableHead className="text-xs text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lineItems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-xs text-muted-foreground text-center py-4">
                      No line items extracted yet for this claim. Upload an estimate or capture photos above.
                    </TableCell>
                  </TableRow>
                ) : (
                  lineItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="text-xs font-medium">
                        <Badge variant="secondary" className="text-xs">{item.category}</Badge>
                      </TableCell>
                      <TableCell className="text-xs font-medium text-foreground">{item.description}</TableCell>
                      <TableCell className="text-xs text-muted-foreground font-mono">
                        {item.quantity_label || (item.labor_hours ? `${item.labor_hours} hrs @ $${item.labor_rate ?? 0}/hr` : "1.0 pc")}
                      </TableCell>
                      <TableCell className="text-xs text-right font-mono font-semibold">{formatCurrency(item.amount)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
        <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <div className="text-xs text-muted-foreground">
            Collision Deductible: <strong className="text-foreground">{formatCurrency(deductible)}</strong> • Net Partner Shop Payout: <strong className="text-emerald-600 dark:text-emerald-400">{formatCurrency(netPayout)}</strong>
          </div>
          <Button onClick={() => navigate("/claims/new/repair-shop")} className="gap-2">
            Continue to Step 3: Select Certified Repair Shop
            <ArrowRight className="h-4 w-4" />
          </Button>
        </CardFooter>
      </Card>
    </section>
  );
}

export function ClaimDocumentsPage() {
  return <ClaimsNewDocuments />;
}

export default function ClaimsNewDocuments() {
  return (
    <div className="w-full min-w-0 overflow-x-hidden">
      <div className="flex flex-col gap-6 lg:gap-8 w-full min-w-0">
        <ClaimsNewDocumentsSection0 />
        <ClaimsNewDocumentsSection1 />
        <ClaimsNewDocumentsSection2 />
      </div>
    </div>
  );
}
