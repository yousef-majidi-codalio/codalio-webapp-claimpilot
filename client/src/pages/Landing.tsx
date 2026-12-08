import { ArrowRight, Camera, CheckCircle2, Clock, FileCheck, FileSpreadsheet, ShieldAlert, ShieldCheck, Sliders, Sparkles, SplitSquareVertical, Timer, Zap } from "lucide-react";
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, useModelIndex, useOrganization } from "@rhino-dev/rhino-react";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
import { Progress } from "../components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Separator } from "../components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";

function LandingSection0() {
  const navigate = useNavigate();
  const [roleTab, setRoleTab] = useState("driver");
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);

  const previewPhotos = [
    {
      url: "/images/ui-prototype/0ff906701192.jpg",
      label: "Rear Bumper Impact — STP Auto-Approved ($1,420)",
      tag: "Claim #CP-9042 • Instant Payout",
      caption: "OCR matched OEM bumper fascia + 3.5 hrs paint labor; Fraud Score 12/100.",
    },
    {
      url: "/images/ui-prototype/61bf27499e94.jpg",
      label: "Highway Traffic Verification & Geolocation",
      tag: "Claim #CP-8842 • Metadata Verified",
      caption: "EXIF timestamp and GPS corridor matched state patrol incident feed.",
    },
    {
      url: "/images/ui-prototype/64f0f5593c50.jpg",
      label: "Front Quarter Panel Inspection — Senior Adjuster Queue",
      tag: "Claim #CP-8910 • Manual Review",
      caption: "Estimate ($3,840) exceeds $2,000 STP threshold; routed to split-screen workbench.",
    },
    {
      url: "/images/ui-prototype/c770635d0272.jpg",
      label: "Multi-Angle Vehicle Verification",
      tag: "Policy POL-2025-88419",
      caption: "Pre-loss VIN profile compared against submitted roadside angles.",
    },
  ];
  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center py-4">
      <div className="lg:col-span-7 flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="bg-emerald-600 text-white hover:bg-emerald-700 gap-1.5 px-3 py-1 text-xs">
            <Zap className="h-3.5 w-3.5" />
            68.4% Straight-Through Auto-Approved
          </Badge>
          <Badge variant="secondary" className="gap-1.5 px-3 py-1 text-xs">
            <Clock className="h-3.5 w-3.5 text-primary" />
            Avg Payout: 4 mins 12 secs
          </Badge>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-foreground leading-tight">
          From Roadside Collision to Instant Settlement in Under 3 Minutes
        </h1>

        <p className="text-base sm:text-lg text-muted-foreground max-w-2xl">
          Empathetic, jargon-free accident filing for drivers paired with AI-assisted document extraction, transparent fraud scoring, and high-density adjudication for adjusters.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button size="lg" onClick={() => navigate("/claims/new")} className="gap-2 font-semibold">
            File a Claim Now
            <ArrowRight className="h-4 w-4" />
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={() => navigate("/adjuster/claims")}
            className="gap-2"
          >
            Open Adjuster Workbench
          </Button>
          <Button
            size="lg"
            variant="ghost"
            onClick={() => navigate("/admin/stp-rules")}
            className="text-muted-foreground hover:text-foreground"
          >
            Configure STP Rules
          </Button>
        </div>

        <div className="grid grid-cols-3 gap-3 pt-2 border-t border-border">
          {previewPhotos.slice(0, 3).map((photo, index) => (
            <button
              key={photo.url}
              type="button"
              onClick={() => setSelectedPhotoIndex(index)}
              className={`group relative aspect-[16/10] overflow-hidden rounded-lg border text-left transition-all ${
                selectedPhotoIndex === index
                  ? "border-primary ring-2 ring-primary/30"
                  : "border-border opacity-85 hover:opacity-100"
              }`}
            >
              <img
                src={photo.url}
                alt={photo.label}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-2">
                <p className="text-xs font-medium text-white truncate">{photo.label}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="lg:col-span-5">
        <Card className="border-border bg-card shadow-md overflow-hidden">
          <div className="relative aspect-[16/10] w-full overflow-hidden">
            <img
              src={previewPhotos[selectedPhotoIndex].url}
              alt={previewPhotos[selectedPhotoIndex].label}
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />
            <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
              <Badge className="bg-black/70 text-white border-white/20 text-xs">
                Live AI Vision Inspection
              </Badge>
              <Badge className="bg-emerald-600 text-white text-xs">
                EXIF & VIN Verified
              </Badge>
            </div>
            <div className="absolute inset-x-0 bottom-0 p-4">
              <p className="text-xs uppercase tracking-wider font-semibold text-white/80">
                {previewPhotos[selectedPhotoIndex].tag}
              </p>
              <h3 className="text-lg font-bold text-white">
                {previewPhotos[selectedPhotoIndex].label}
              </h3>
              <p className="text-xs text-white/85 mt-0.5">
                {previewPhotos[selectedPhotoIndex].caption}
              </p>
            </div>
          </div>

          <CardContent className="p-4">
            <Tabs value={roleTab} onValueChange={setRoleTab} className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="driver" className="text-xs">Policyholder</TabsTrigger>
                <TabsTrigger value="adjuster" className="text-xs">Adjuster</TabsTrigger>
                <TabsTrigger value="admin" className="text-xs">Ops Admin</TabsTrigger>
              </TabsList>

              <TabsContent value="driver" className="pt-3 flex flex-col gap-3">
                <div className="flex items-start gap-2.5 text-xs">
                  <Camera className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-foreground">Alex Rivera • Guided Roadside FNOL</p>
                    <p className="text-muted-foreground">
                      Upload 2 vehicle photos + body shop PDF. Eligible repairs under $2,000 trigger instant ACH disbursement.
                    </p>
                  </div>
                </div>
                <Button size="sm" onClick={() => navigate("/claims/new")} className="w-full gap-1.5">
                  Launch 3-Step Guided Claim
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </TabsContent>

              <TabsContent value="adjuster" className="pt-3 flex flex-col gap-3">
                <div className="flex items-start gap-2.5 text-xs">
                  <SplitSquareVertical className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-foreground">Brenda Vance • Split-Screen Workbench</p>
                    <p className="text-muted-foreground">
                      Compare tear-down photos alongside OCR repair line-items and HIPAA-gated medical records.
                    </p>
                  </div>
                </div>
                <Button size="sm" variant="secondary" onClick={() => navigate("/adjuster/claims/CP-8910")} className="w-full gap-1.5">
                  Inspect Flagged Claim #CP-8910
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </TabsContent>

              <TabsContent value="admin" className="pt-3 flex flex-col gap-3">
                <div className="flex items-start gap-2.5 text-xs">
                  <Sliders className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-foreground">Marcus Chen • STP Governance</p>
                    <p className="text-muted-foreground">
                      Calibrate auto-approval dollar caps, fraud score thresholds, and audit PHI access events.
                    </p>
                  </div>
                </div>
                <Button size="sm" variant="outline" onClick={() => navigate("/admin/stp-rules")} className="w-full gap-1.5">
                  Open STP Rules Engine
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

function LandingSection1() {
  const metrics = [
    {
      label: "Straight-Through Processing (STP)",
      value: "68.4%",
      detail: "Eligible claims under $2,000 settled automatically",
      tag: "+14.2% YoY",
      icon: Zap,
    },
    {
      label: "OCR Line-Item Accuracy",
      value: "99.2%",
      detail: "Repair estimates, VINs, and police reports parsed",
      tag: "Vision v4.8",
      icon: FileSpreadsheet,
    },
    {
      label: "Adjuster Cycle Time Reduction",
      value: "-64%",
      detail: "Split-screen photo & estimate comparison",
      tag: "Avg 4.1m review",
      icon: Timer,
    },
    {
      label: "HIPAA & SOC2 Compliance",
      value: "100%",
      detail: "Field-level PHI encryption & immutable audit trail",
      tag: "AES-256-GCM",
      icon: ShieldCheck,
    },
  ];
  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 py-2">
      {metrics.map((metric) => (
        <Card key={metric.label} className="border-border bg-card shadow-xs">
          <CardContent className="p-5 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <metric.icon className="h-4 w-4" />
              </div>
              <Badge variant="outline" className="text-xs font-medium">
                {metric.tag}
              </Badge>
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight pt-1">
              {metric.value}
            </p>
            <p className="text-sm font-semibold text-foreground">{metric.label}</p>
            <p className="text-xs text-muted-foreground">{metric.detail}</p>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}

function LandingSection2() {
  const navigate = useNavigate();

  const pillars = [
    {
      title: "Empathetic Guided FNOL",
      persona: "Alex Rivera (Policyholder)",
      description:
        "Camera-guided vehicle photo capture, instant file validation, and clear step-by-step progress with zero insurance jargon.",
      route: "/claims/new",
      icon: Camera,
      metricLabel: "Form Completion Rate",
      metricValue: "96.8% Mobile",
      progress: 97,
      highlights: [
        "Safety check & plain-language damage picker",
        "Real-time OCR preview of shop repair estimates",
        "Instant ACH settlement under $2,000",
      ],
    },
    {
      title: "High-Density Adjuster Workbench",
      persona: "Brenda Vance (Senior Adjuster)",
      description:
        "Synchronized side-by-side damage photo comparison, line-item OCR repair estimate diffing, and one-click disposition controls.",
      route: "/adjuster/claims/CP-8910",
      icon: SplitSquareVertical,
      metricLabel: "Adjudication Speedup",
      metricValue: "2.8x Faster",
      progress: 84,
      highlights: [
        "Side-by-side zoom & bounding-box damage overlay",
        "Prevailing labor rate variance detection",
        "HIPAA step-up modal for bodily injury PHI",
      ],
    },
    {
      title: "Explainable Fraud & STP Rules",
      persona: "Marcus Chen (Claims Ops Manager)",
      description:
        "Plain-language risk factor breakdowns, configurable dollar caps, and HIPAA-gated bodily injury medical record auditing.",
      route: "/admin/stp-rules",
      icon: Sliders,
      metricLabel: "False-Positive Reduction",
      metricValue: "-41% Escalations",
      progress: 89,
      highlights: [
        "Interactive STP dollar cap & fraud score sliders",
        "Historical backtest against 10,000 closed claims",
        "Immutable HIPAA & SOC2 security audit ledger",
      ],
    },
  ];
  return (
    <section className="flex flex-col gap-6 py-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Badge variant="secondary" className="mb-2 text-xs">
            Three Purpose-Built Experiences
          </Badge>
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
            Role-Optimized Claims Architecture
          </h2>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            Every stakeholder gets an interface tailored to their cognitive state—calm reassurance for roadside drivers, high-density split-screen verification for adjusters, and transparent rule governance for ops leaders.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {pillars.map((pillar) => (
          <Card key={pillar.title} className="border-border bg-card shadow-sm flex flex-col justify-between">
            <div>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <pillar.icon className="h-5 w-5" />
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {pillar.persona}
                  </Badge>
                </div>
                <CardTitle className="text-lg font-bold">{pillar.title}</CardTitle>
                <CardDescription className="text-xs leading-relaxed">
                  {pillar.description}
                </CardDescription>
              </CardHeader>

              <CardContent className="flex flex-col gap-3">
                <div className="rounded-lg bg-muted/40 border border-border p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-muted-foreground">{pillar.metricLabel}</span>
                    <span className="font-bold text-foreground">{pillar.metricValue}</span>
                  </div>
                  <Progress value={pillar.progress} className="h-1.5" />
                </div>

                <ul className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                  {pillar.highlights.map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </div>

            <CardFooter className="pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(pillar.route)}
                className="w-full justify-between"
              >
                <span>Explore {pillar.title}</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </section>
  );
}

function LandingSection3() {
  const navigate = useNavigate();
  const [estimateBracket, setEstimateBracket] = useState("1420");
  const [damageCategory, setDamageCategory] = useState("property_only");
  const [fraudLevel, setFraudLevel] = useState("12");
  const [deductible, setDeductible] = useState("500");

  const setScenario = (type: "minor" | "complex") => {
    if (type === "minor") {
      setEstimateBracket("1420");
      setDamageCategory("property_only");
      setFraudLevel("12");
      setDeductible("500");
    } else {
      setEstimateBracket("3840");
      setDamageCategory("bodily_injury");
      setFraudLevel("64");
      setDeductible("500");
    }
  };

  const amountNum = Number(estimateBracket);
  const fraudNum = Number(fraudLevel);
  const deductibleNum = Number(deductible);
  const netPayout = Math.max(0, amountNum - deductibleNum);

  const isStpApproved =
    amountNum <= 2000 &&
    fraudNum < 35 &&
    damageCategory !== "bodily_injury";

  const rejectionReason =
    amountNum > 2000
      ? `Estimate ($${amountNum.toLocaleString()}) exceeds $2,000 STP threshold.`
      : damageCategory === "bodily_injury"
      ? "Bodily injury PHI requires HIPAA-authenticated adjuster review."
      : `Fraud score (${fraudNum}/100) exceeds maximum auto-approval threshold of 35.`;
  return (
    <section className="bg-card border border-border rounded-xl p-6 shadow-sm flex flex-col gap-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <Badge className="bg-primary text-primary-foreground text-xs">Interactive Sandbox</Badge>
            <span className="text-xs text-muted-foreground font-mono">Engine Rule: STP-AUTO-2000</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-foreground">
            Live Straight-Through Processing (STP) Eligibility Simulator
          </h2>
          <p className="text-sm text-muted-foreground">
            Test how ClaimPilot evaluates claim amount, damage category, OCR estimate verification, and composite fraud score to trigger instant payout.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setScenario("minor")} className="text-xs">
            Load $1,420 Bumper Scenario
          </Button>
          <Button variant="outline" size="sm" onClick={() => setScenario("complex")} className="text-xs">
            Load $3,840 Bodily Injury Scenario
          </Button>
        </div>
      </div>

      <Separator />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-foreground">
              1. OCR Extracted Repair Estimate
            </label>
            <Select value={estimateBracket} onValueChange={setEstimateBracket}>
              <SelectTrigger>
                <SelectValue placeholder="Select repair amount" />
              </SelectTrigger>
              <SelectContent className="bg-popover text-popover-foreground z-50">
                <SelectItem value="850">$850.00 (Windshield / Minor Scrape)</SelectItem>
                <SelectItem value="1420">$1,420.00 (Rear Bumper Fascia + Paint)</SelectItem>
                <SelectItem value="1950">$1,950.00 (Quarter Panel Dent)</SelectItem>
                <SelectItem value="3840">$3,840.00 (Multi-Panel Structural)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-foreground">
              2. Damage Category & Bodily Injury
            </label>
            <Select value={damageCategory} onValueChange={setDamageCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Select damage category" />
              </SelectTrigger>
              <SelectContent className="bg-popover text-popover-foreground z-50">
                <SelectItem value="property_only">Property Damage Only (No Injury)</SelectItem>
                <SelectItem value="glass_only">Comprehensive Glass / Hail</SelectItem>
                <SelectItem value="bodily_injury">Includes Bodily Injury Medical PHI</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-foreground">
              3. AI Composite Fraud & EXIF Score
            </label>
            <Select value={fraudLevel} onValueChange={setFraudLevel}>
              <SelectTrigger>
                <SelectValue placeholder="Select fraud score" />
              </SelectTrigger>
              <SelectContent className="bg-popover text-popover-foreground z-50">
                <SelectItem value="12">12 / 100 — Low Risk (EXIF & VIN Verified)</SelectItem>
                <SelectItem value="28">28 / 100 — Normal Risk (Minor Labor Variance)</SelectItem>
                <SelectItem value="64">64 / 100 — Elevated Risk (Prior Panel Claim Match)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-foreground">
              4. Policy Deductible
            </label>
            <Select value={deductible} onValueChange={setDeductible}>
              <SelectTrigger>
                <SelectValue placeholder="Select deductible" />
              </SelectTrigger>
              <SelectContent className="bg-popover text-popover-foreground z-50">
                <SelectItem value="250">$250.00 Deductible</SelectItem>
                <SelectItem value="500">$500.00 Deductible</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="lg:col-span-5">
          <Card
            className={`border-2 ${
              isStpApproved
                ? "border-emerald-500/40 bg-emerald-500/5"
                : "border-amber-500/40 bg-amber-500/5"
            }`}
          >
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <Badge
                  className={
                    isStpApproved
                      ? "bg-emerald-600 text-white"
                      : "bg-amber-600 text-white"
                  }
                >
                  {isStpApproved ? "INSTANT STP AUTO-APPROVAL" : "ROUTED TO SENIOR ADJUSTER"}
                </Badge>
                <span className="text-xs font-mono text-muted-foreground">
                  Eval: 140ms
                </span>
              </div>
              <CardTitle className="text-lg font-bold pt-2">
                {isStpApproved
                  ? `Instant ACH Payout: $${netPayout.toLocaleString()}.00`
                  : "Manual Workbench Triage Required"}
              </CardTitle>
              <CardDescription className="text-xs">
                {isStpApproved
                  ? `Gross Estimate $${amountNum.toLocaleString()} minus $${deductibleNum} deductible passes all 4 STP gates.`
                  : rejectionReason}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex flex-col gap-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Rule Cap ($2,000 max):</span>
                  <span className={amountNum <= 2000 ? "text-emerald-600 font-semibold" : "text-destructive font-semibold"}>
                    ${amountNum.toLocaleString()} {amountNum <= 2000 ? "✓ Pass" : "✕ Exceeds"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Fraud Threshold (&lt;35):</span>
                  <span className={fraudNum < 35 ? "text-emerald-600 font-semibold" : "text-destructive font-semibold"}>
                    {fraudNum}/100 {fraudNum < 35 ? "✓ Pass" : "✕ Flagged"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">HIPAA Bodily Injury Check:</span>
                  <span className={damageCategory !== "bodily_injury" ? "text-emerald-600 font-semibold" : "text-amber-600 font-semibold"}>
                    {damageCategory !== "bodily_injury" ? "✓ Clear" : "Requires Adjuster PHI Auth"}
                  </span>
                </div>
              </div>

              <Button
                size="sm"
                onClick={() =>
                  navigate(isStpApproved ? "/claims/CP-9042/approved" : "/adjuster/claims/CP-8910")
                }
                className="w-full gap-1.5"
              >
                {isStpApproved ? "View Instant STP Approval Screen" : "Inspect in Adjuster Split-Screen Workbench"}
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}

function LandingSection4() {
  const navigate = useNavigate();
  return (
    <section className="bg-primary text-primary-foreground rounded-2xl p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-md">
      <div className="flex flex-col gap-2 max-w-2xl">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5 mr-1" />
            Production-Ready Prototype
          </Badge>
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-primary-foreground">
          Experience Frictionless Claims Resolution Today
        </h2>
        <p className="text-sm sm:text-base text-primary-foreground/90">
          Jump directly into a roadside FNOL filing, inspect a flagged claim in the adjuster workbench, or calibrate STP rules.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 shrink-0">
        <Button
          size="lg"
          variant="secondary"
          onClick={() => navigate("/claims/new")}
          className="font-semibold gap-2"
        >
          Start Guided FNOL Claim
          <ArrowRight className="h-4 w-4" />
        </Button>
        <Button
          size="lg"
          variant="outline"
          onClick={() => navigate("/dashboard")}
          className="bg-transparent border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10"
        >
          Policyholder Portal
        </Button>
        <Button
          size="lg"
          variant="outline"
          onClick={() => navigate("/login")}
          className="bg-transparent border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10"
        >
          Sign In to Carrier Portal
        </Button>
      </div>
    </section>
  );
}

export function LandingPage() {
  return <Landing />;
}

export default function Landing() {
  const { isAuthenticated } = useAuth();
  const orgSlug = useOrganization();
  useModelIndex(
    "stp_policy_rules",
    {},
    { enabled: isAuthenticated && Boolean(orgSlug), retry: false }
  );
  return (
    <div className="w-full min-w-0 overflow-x-hidden">
      <div className="flex flex-col gap-6 lg:gap-8 w-full min-w-0">
        <LandingSection0 />
        <LandingSection1 />
        <LandingSection2 />
        <LandingSection3 />
        <LandingSection4 />
      </div>
    </div>
  );
}
