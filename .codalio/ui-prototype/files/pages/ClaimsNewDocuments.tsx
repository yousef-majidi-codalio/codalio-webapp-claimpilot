import FnolProgressStepper from "../components/FnolProgressStepper";
import { ArrowLeft, ArrowRight, Camera, CheckCircle2, FileText, Lock, Plus, RefreshCw, ShieldCheck, Sparkles, Upload } from "lucide-react";
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
import { Label } from "../components/ui/label";
import { Progress } from "../components/ui/progress";
import { Switch } from "../components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";

function ClaimsNewDocumentsSection0() {
  const navigate = useNavigate();
  return (
    <section className="w-full flex flex-col gap-3">
      <FnolProgressStepper
        currentStep={2}
        totalSteps={4}
        stepTitle="Step 2 of 4: Camera-Guided Damage Photos & Repair Estimates"
        autoSaveStatus="Draft #CP-8842 Auto-Saved 1s ago"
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
    setAngles((prev) =>
      prev.map((a) =>
        a.id === id
          ? {
              ...a,
              captured: true,
              validationStatus: "Re-validated just now • 99.4% confidence",
            }
          : a
      )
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
          {capturedCount} of 4 Vehicle Angles Verified
        </Badge>
      </div>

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
  const [policeAttached, setPoliceAttached] = useState(true);
  const [includePhi, setIncludePhi] = useState(false);

  const lineItems = [
    { category: "OEM Parts", description: "Rear Bumper Cover Lower Fascia (Honda OEM #04715-TLA-A00ZZ)", qty: "1.0 pc", amount: "$610.00" },
    { category: "Body Labor", description: "Remove, Overhaul & Refit Rear Bumper Assembly + Sensor Mounts", qty: "4.4 hrs @ $75/hr", amount: "$330.00" },
    { category: "Paint & Refinish", description: "Two-Stage Clear Coat Blend & Bake Booth Calibration", qty: "3.6 hrs @ $80/hr", amount: "$288.00" },
    { category: "Calibration & Tax", description: "Rear Ultrasonic Parking Sensor Recalibration + CA Parts Tax", qty: "1.0 job", amount: "$192.00" },
  ];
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
                <p className="text-muted-foreground">Parsed 4 line items • Total: $1,420.00 (99.2% OCR confidence)</p>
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
              onClick={() => setPoliceAttached(!policeAttached)}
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
            <Switch id="phi-toggle" checked={includePhi} onCheckedChange={setIncludePhi} />
          </div>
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
              Gross Total: $1,420.00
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
                {lineItems.map((item, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="text-xs font-medium">
                      <Badge variant="secondary" className="text-xs">{item.category}</Badge>
                    </TableCell>
                    <TableCell className="text-xs font-medium text-foreground">{item.description}</TableCell>
                    <TableCell className="text-xs text-muted-foreground font-mono">{item.qty}</TableCell>
                    <TableCell className="text-xs text-right font-mono font-semibold">{item.amount}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
        <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <div className="text-xs text-muted-foreground">
            Collision Deductible: <strong className="text-foreground">$500.00</strong> • Net Partner Shop Payout: <strong className="text-emerald-600 dark:text-emerald-400">$920.00</strong>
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
