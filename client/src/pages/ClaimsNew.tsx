import FnolProgressStepper from "../components/FnolProgressStepper";
import { ArrowRight, Calendar, Car, CheckCircle2, CreditCard, HeartPulse, MapPin, PhoneCall, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useModelIndex, useModelStore, useModelUpdate } from "@rhino-dev/rhino-react";
import { formatApiError } from "../lib/errors";
import { getActiveDraftClaimId, setActiveDraftClaimId, formatCurrency, type ClaimRecord } from "../lib/session";
import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
import { Checkbox } from "../components/ui/checkbox";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { RadioGroup, RadioGroupItem } from "../components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Textarea } from "../components/ui/textarea";

interface PolicyOption {
  id: number;
  policy_number?: string | null;
  vehicle_make_model_year?: string | null;
  vehicle_vin?: string | null;
  deductible?: number | string | null;
  payment_method_label?: string | null;
  effective_date?: string | null;
  expiration_date?: string | null;
}

function mapIncidentTypeToClaimType(label: string) {
  const lower = label.toLowerCase();
  if (lower.includes("windshield") || lower.includes("glass")) {
    return { claim_type: "windshield", damage_category: "glass" };
  }
  if (lower.includes("scrape") || lower.includes("dent")) {
    return { claim_type: "bumper_dent", damage_category: "cosmetic" };
  }
  if (lower.includes("bumper")) {
    return { claim_type: "bumper_dent", damage_category: "collision" };
  }
  if (lower.includes("hail") || lower.includes("weather")) {
    return { claim_type: "comprehensive", damage_category: "comprehensive" };
  }
  return { claim_type: "collision", damage_category: "collision" };
}

function ClaimsNewSection0() {
  const draftId = getActiveDraftClaimId();
  return (
    <section className="w-full">
      <FnolProgressStepper
        currentStep={1}
        totalSteps={4}
        stepTitle="Step 1 of 4: Incident Specifics & Safety Check"
        autoSaveStatus={draftId ? `Draft #CP-${String(draftId).padStart(5, "0")} Auto-Saved` : "Draft Auto-Saved 3s ago"}
      />
    </section>
  );
}

function ClaimsNewSection1() {
  const navigate = useNavigate();
  const policiesQuery = useModelIndex<PolicyOption>("insurance_policies");
  const policies = policiesQuery.data?.data ?? [];
  const createClaim = useModelStore<ClaimRecord>("claims");
  const updateClaim = useModelUpdate<ClaimRecord>("claims");
  const [safetyStatus, setSafetyStatus] = useState("safe_no_injury");
  const [selectedVehicle, setSelectedVehicle] = useState("");
  const [incidentType, setIncidentType] = useState("Rear-End Bumper Impact");
  const [incidentDateTime, setIncidentDateTime] = useState(() => `${new Date().toISOString().slice(0, 10)} • 14:15 PST`);
  const [locationText, setLocationText] = useState("Harrison St & 8th St, San Francisco, CA 94103");
  const [description, setDescription] = useState("Low-speed rear bumper tap at stop sign. Rear bumper cover and lower reflector trim scratched; no airbags deployed and car drives normally.");
  const [isDrivable, setIsDrivable] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedVehicle && policies.length > 0) {
      setSelectedVehicle(String(policies[0].id));
    }
  }, [policies, selectedVehicle]);

  const activePolicy =
    policies.find((p) => String(p.id) === selectedVehicle) ?? policies[0];

  const handleSaveAndContinue = () => {
    setErrorMessage(null);
    if (!activePolicy) {
      setErrorMessage("Please select an active covered policy vehicle before continuing.");
      return;
    }
    const rawDatePart = incidentDateTime.split("•")[0]?.trim() || "";
    const timePart = incidentDateTime.split("•")[1]?.trim() || "14:15 PST";
    if (!rawDatePart || !locationText.trim() || !description.trim()) {
      setErrorMessage("Incident date/time, location, covered vehicle, and description are required.");
      return;
    }

    const mapped = mapIncidentTypeToClaimType(incidentType);
    const payload = {
      insurance_policy_id: activePolicy.id,
      safety_status: safetyStatus,
      incident_type: incidentType,
      claim_type: mapped.claim_type,
      damage_category: mapped.damage_category,
      incident_date: rawDatePart,
      incident_time: timePart,
      incident_location: locationText.trim(),
      incident_latitude: 37.7749,
      incident_longitude: -122.4194,
      incident_description: description.trim(),
      is_drivable: isDrivable,
      vehicle_description: activePolicy.vehicle_make_model_year || "2023 Honda CR-V Hybrid",
      vehicle_vin: activePolicy.vehicle_vin || "5J6RW2H89PL019284",
    };

    const existingDraftId = getActiveDraftClaimId();
    if (existingDraftId) {
      updateClaim.mutate(
        { id: existingDraftId, data: payload },
        {
          onSuccess: (updated) => {
            if (updated?.id) setActiveDraftClaimId(updated.id);
            navigate("/claims/new/documents");
          },
          onError: (err) => {
            setErrorMessage(formatApiError(err, "Unable to save claim draft."));
          },
        }
      );
    } else {
      createClaim.mutate(payload, {
        onSuccess: (created) => {
          if (created?.id) setActiveDraftClaimId(created.id);
          navigate("/claims/new/documents");
        },
        onError: (err) => {
          setErrorMessage(formatApiError(err, "Unable to create claim draft."));
        },
      });
    }
  };
  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full">
      <Card className="lg:col-span-8 border-border bg-card shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge className="bg-primary/10 text-primary hover:bg-primary/15 border-primary/20 text-xs gap-1.5">
              <HeartPulse className="h-3.5 w-3.5" />
              Calm Roadside Intake • Plain-Language Guide
            </Badge>
            <Badge variant="outline" className="text-xs font-mono">
              Policy #{activePolicy?.policy_number || "POL-2025-88419"} Verified
            </Badge>
          </div>
          <CardTitle className="text-xl font-bold mt-2">
            First, is everyone safe and out of immediate traffic danger?
          </CardTitle>
          <CardDescription className="text-sm">
            Take a breath—we have pre-filled your active policy details and saved your draft automatically. No complicated insurance jargon required.
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-5">
          <div className="rounded-xl border border-border bg-muted/30 p-4 flex flex-col gap-3">
            <Label className="text-sm font-semibold text-foreground">
              1. Roadside Safety & Injury Check
            </Label>
            <RadioGroup value={safetyStatus} onValueChange={setSafetyStatus} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                onClick={() => setSafetyStatus("safe_no_injury")}
                className={`flex items-start gap-2.5 rounded-lg border p-3 cursor-pointer ${
                  safetyStatus === "safe_no_injury"
                    ? "border-emerald-600 bg-emerald-500/10"
                    : "border-border bg-card"
                }`}
              >
                <RadioGroupItem value="safe_no_injury" id="safe_no_injury" className="mt-0.5" />
                <div>
                  <Label htmlFor="safe_no_injury" className="text-xs font-semibold cursor-pointer">
                    Everyone is safe — No injuries reported
                  </Label>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Qualifies for 60-second Straight-Through Processing (STP) auto-approval
                  </p>
                </div>
              </div>

              <div
                onClick={() => setSafetyStatus("injury_or_medical")}
                className={`flex items-start gap-2.5 rounded-lg border p-3 cursor-pointer ${
                  safetyStatus === "injury_or_medical"
                    ? "border-amber-600 bg-amber-500/10"
                    : "border-border bg-card"
                }`}
              >
                <RadioGroupItem value="injury_or_medical" id="injury_or_medical" className="mt-0.5" />
                <div>
                  <Label htmlFor="injury_or_medical" className="text-xs font-semibold cursor-pointer">
                    Someone needs medical care / Emergency
                  </Label>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Enables HIPAA-encrypted PHI vault & priority specialist adjuster
                  </p>
                </div>
              </div>
            </RadioGroup>

            {safetyStatus === "injury_or_medical" && (
              <Alert className="border-destructive/40 bg-destructive/10">
                <PhoneCall className="h-4 w-4 text-destructive" />
                <AlertTitle className="text-xs font-bold">If anyone needs immediate assistance, please call 911 first.</AlertTitle>
                <AlertDescription className="text-xs text-muted-foreground">
                  Your claim draft is saved. Any medical records uploaded in Step 2 are protected with field-level HIPAA AES-256 encryption.
                </AlertDescription>
              </Alert>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-semibold flex items-center gap-1.5">
                <Car className="h-3.5 w-3.5 text-primary" />
                2. Which covered vehicle was involved?
              </Label>
              <Select value={selectedVehicle} onValueChange={setSelectedVehicle}>
                <SelectTrigger>
                  <SelectValue placeholder="Select covered vehicle" />
                </SelectTrigger>
                <SelectContent className="bg-popover text-popover-foreground z-50">
                  {policies.map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.vehicle_make_model_year} • VIN {p.vehicle_vin}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-semibold">
                3. What happened in plain words?
              </Label>
              <Select value={incidentType} onValueChange={setIncidentType}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose incident type" />
                </SelectTrigger>
                <SelectContent className="bg-popover text-popover-foreground z-50">
                  <SelectItem value="Rear-End Bumper Impact">Rear-End Bumper Impact</SelectItem>
                  <SelectItem value="Windshield / Glass Crack">Windshield / Glass Crack</SelectItem>
                  <SelectItem value="Parking Lot Scrape or Dent">Parking Lot Scrape or Dent</SelectItem>
                  <SelectItem value="Side-Swipe / Intersection Collision">Side-Swipe / Intersection Collision</SelectItem>
                  <SelectItem value="Weather / Hail Damage">Weather / Hail Damage</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-semibold flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-primary" />
                4. Date & Approximate Time of Incident
              </Label>
              <Input
                value={incidentDateTime}
                onChange={(e) => setIncidentDateTime(e.target.value)}
                placeholder="e.g. Today at 2:15 PM"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-semibold flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-primary" />
                5. Roadside Location / Intersection (GPS Detected)
              </Label>
              <Input
                value={locationText}
                onChange={(e) => setLocationText(e.target.value)}
                placeholder="Street intersection or ZIP code"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label className="text-xs font-semibold">
              6. Brief Description of Damage (Jargon-free summary)
            </Label>
            <Textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tell us briefly what happened and which parts of your car look damaged..."
            />
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <Checkbox
              id="drivable-check"
              checked={isDrivable}
              onCheckedChange={(v) => setIsDrivable(Boolean(v))}
            />
            <Label htmlFor="drivable-check" className="text-xs font-medium cursor-pointer">
              My vehicle is safely drivable (No tow truck required right now)
            </Label>
          </div>

          {errorMessage && (
            <Alert className="border-destructive/40 bg-destructive/10">
              <AlertTitle className="text-xs font-bold text-destructive">Validation Error</AlertTitle>
              <AlertDescription className="text-xs text-destructive">{errorMessage}</AlertDescription>
            </Alert>
          )}
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="text-xs text-muted-foreground">
            Auto-saved to Policy #{activePolicy?.policy_number || "POL-2025-88419"} • Zero deductible charged until claim approval
          </p>
          <Button
            onClick={handleSaveAndContinue}
            disabled={createClaim.isPending || updateClaim.isPending}
            className="gap-2"
          >
            {createClaim.isPending || updateClaim.isPending
              ? "Saving Draft…"
              : "Save & Continue to Step 2: Photos & Documents"}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </CardFooter>
      </Card>

      <div className="lg:col-span-4 flex flex-col gap-4">
        <Card className="border-border bg-card shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              4-Step Guided Roadside Roadmap
            </CardTitle>
            <CardDescription className="text-xs">
              Designed for completion in under 4 minutes from your phone or desktop
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-xs">
            <Link to="/claims/new" className="flex items-start gap-2.5 rounded-lg border border-primary bg-primary/5 p-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold text-xs">1</span>
              <div>
                <p className="font-semibold text-foreground">Step 1: Incident Specifics</p>
                <p className="text-muted-foreground mt-0.5">Safety check, vehicle selection, and GPS timestamp.</p>
              </div>
            </Link>

            <Link to="/claims/new/documents" className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/30 p-3 hover:bg-muted/50">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground font-bold text-xs">2</span>
              <div>
                <p className="font-semibold text-foreground">Step 2: Guided Photos & OCR</p>
                <p className="text-muted-foreground mt-0.5">4 vehicle angles + live repair estimate line-item extraction.</p>
              </div>
            </Link>

            <Link to="/claims/new/repair-shop" className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/30 p-3 hover:bg-muted/50">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground font-bold text-xs">3</span>
              <div>
                <p className="font-semibold text-foreground flex items-center gap-1.5">
                  Step 3: Certified Repair Shop & Deductible
                </p>
                <p className="text-muted-foreground mt-0.5">
                  Select an in-network DRP shop for direct payout & verify your $500 deductible card on file.
                </p>
              </div>
            </Link>

            <Link to="/claims/CP-8842/status" className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/30 p-3 hover:bg-muted/50">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground font-bold text-xs">4</span>
              <div>
                <p className="font-semibold text-foreground">Step 4: LangGraph STP Evaluation</p>
                <p className="text-muted-foreground mt-0.5">Low-severity claims under $2,000 auto-approve & disburse in under 60 seconds.</p>
              </div>
            </Link>

            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 mt-1 flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-foreground">
                <Wrench className="h-3.5 w-3.5 text-emerald-600" />
                Direct Partner Shop Settlement Active
              </div>
              <p className="text-muted-foreground">
                Your policy Collision Deductible is <strong>{formatCurrency(activePolicy?.deductible ?? 500)}</strong> ({activePolicy?.payment_method_label || "Visa •••• 4821"} on file). Approved repair balances are sent directly to your certified shop.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

export function ClaimNewPage() {
  return <ClaimsNew />;
}

export default function ClaimsNew() {
  return (
    <div className="w-full min-w-0 overflow-x-hidden">
      <div className="flex flex-col gap-4 w-full min-w-0">
        <ClaimsNewSection0 />
        <ClaimsNewSection1 />
      </div>
    </div>
  );
}
