import { ArrowRight, Camera, CheckCircle2, Clock, CreditCard, FileText, MapPin, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";

function ClaimDetailSection0() {
  const navigate = useNavigate();
  const { id } = useParams();
  const claimId = id || "CP-8842";
  return (
    <section className="bg-card border border-border rounded-xl p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 shadow-sm w-full">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="bg-emerald-600 text-white text-xs gap-1">
            <CheckCircle2 className="h-3.5 w-3.5" />
            STP Auto-Approved & Disbursed
          </Badge>
          <Badge variant="outline" className="text-xs font-mono">
            Claim #{claimId}
          </Badge>
          <Badge variant="secondary" className="text-xs">
            2023 Honda CR-V Hybrid • VIN 5J6RW2H89PL019284
          </Badge>
        </div>

        <h1 className="text-xl sm:text-2xl font-bold text-foreground">
          Rear-End Bumper Impact — Extracted Dossier & Repair Dispatch
        </h1>

        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-1">
          <span className="flex items-center gap-1.5">
            <Wrench className="h-3.5 w-3.5 text-primary" />
            Partner Facility: <strong className="text-foreground">Metro Collision & EV Certified Center (#RS-104)</strong>
          </span>
          <span className="flex items-center gap-1.5">
            <CreditCard className="h-3.5 w-3.5 text-emerald-600" />
            Deductible Status: <strong className="text-foreground">$500.00 Paid (Visa •••• 4821)</strong>
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate("/claims/new/repair-shop")}
          className="text-xs gap-1.5"
        >
          <Wrench className="h-3.5 w-3.5" />
          Manage Repair Shop
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate(`/claims/${claimId}/status`)}
          className="text-xs gap-1.5"
        >
          <Sparkles className="h-3.5 w-3.5" />
          STP Pipeline Log
        </Button>
        <Button
          size="sm"
          onClick={() => navigate(`/claims/${claimId}/approved`)}
          className="text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
        >
          Settlement Receipt
          <ArrowRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </section>
  );
}

function ClaimDetailSection1() {
  const [activeTab, setActiveTab] = useState("line_items");

  const evidencePhotos = [
    {
      title: "Rear Bumper Impact Zone",
      meta: "EXIF Verified • 4032x3024",
      url: "/images/ui-prototype/841465.jpg",
    },
    {
      title: "Driver Door VIN Tag",
      meta: "VIN 5J6RW2H89PL019284",
      url: "/images/ui-prototype/63930.jpg",
    },
    {
      title: "Full Vehicle 45° Profile",
      meta: "GPS: Harrison St, SF",
      url: "/images/ui-prototype/2705402.jpg",
    },
    {
      title: "Metro Collision Estimating Bay",
      meta: "Partner #RS-104 Verified",
      url: "/images/ui-prototype/1957037.jpg",
    },
  ];
  return (
    <section className="w-full">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full flex flex-col gap-4">
        <TabsList className="flex flex-wrap h-auto gap-1 bg-muted/60 p-1 justify-start">
          <TabsTrigger value="line_items" className="text-xs gap-1.5">
            <FileText className="h-3.5 w-3.5" />
            Extracted Repair Line Items (4)
          </TabsTrigger>
          <TabsTrigger value="dispatch" className="text-xs gap-1.5">
            <Wrench className="h-3.5 w-3.5" />
            Certified Repair Shop & Dispatch Tracking
          </TabsTrigger>
          <TabsTrigger value="photos" className="text-xs gap-1.5">
            <Camera className="h-3.5 w-3.5" />
            Uploaded Damage Photos (4)
          </TabsTrigger>
          <TabsTrigger value="settlement" className="text-xs gap-1.5">
            <CreditCard className="h-3.5 w-3.5" />
            Deductible & Settlement Disbursement Math
          </TabsTrigger>
          <TabsTrigger value="audit" className="text-xs gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" />
            LangGraph Fraud Audit & Activity Log
          </TabsTrigger>
        </TabsList>

        <TabsContent value="line_items">
          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-bold">
                    OCR Extracted Repair Line Items (Metro_Collision_Prelim_Est_8842.pdf)
                  </CardTitle>
                  <CardDescription className="text-xs">
                    99.2% extraction confidence • Verified against DRP rate schedule
                  </CardDescription>
                </div>
                <Badge className="bg-emerald-600 text-white text-xs">Total Estimate: $1,420.00</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Category</TableHead>
                      <TableHead className="text-xs">Operation & OEM Part Number</TableHead>
                      <TableHead className="text-xs">Labor / Qty</TableHead>
                      <TableHead className="text-xs text-right">Verified Cost</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell className="text-xs"><Badge variant="secondary">OEM Parts</Badge></TableCell>
                      <TableCell className="text-xs font-medium">Rear Bumper Lower Fascia (#04715-TLA-A00ZZ)</TableCell>
                      <TableCell className="text-xs font-mono">1.0 unit</TableCell>
                      <TableCell className="text-xs text-right font-mono font-semibold">$610.00</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="text-xs"><Badge variant="secondary">Body Labor</Badge></TableCell>
                      <TableCell className="text-xs font-medium">Remove & Replace Rear Bumper Assembly</TableCell>
                      <TableCell className="text-xs font-mono">4.4 hrs @ $75/hr</TableCell>
                      <TableCell className="text-xs text-right font-mono font-semibold">$330.00</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="text-xs"><Badge variant="secondary">Refinish</Badge></TableCell>
                      <TableCell className="text-xs font-medium">Two-Stage Base/Clear Coat Paint Blend</TableCell>
                      <TableCell className="text-xs font-mono">3.6 hrs @ $80/hr</TableCell>
                      <TableCell className="text-xs text-right font-mono font-semibold">$288.00</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="text-xs"><Badge variant="secondary">ADAS & Tax</Badge></TableCell>
                      <TableCell className="text-xs font-medium">Ultrasonic Parking Sensor Calibration + Sales Tax</TableCell>
                      <TableCell className="text-xs font-mono">1.0 job</TableCell>
                      <TableCell className="text-xs text-right font-mono font-semibold">$192.00</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="dispatch">
          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold">
                Certified Partner Repair Facility & Live Dispatch Status
              </CardTitle>
              <CardDescription className="text-xs">
                Metro Collision & EV Certified Center • 1240 Harrison St, San Francisco, CA 94103 • (415) 555-0192
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 flex flex-col gap-1.5">
                <span className="font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" />
                  1. RTP Settlement Received
                </span>
                <p className="text-muted-foreground">
                  $920.00 net carrier disbursement cleared via RTP (#RTP-44109).
                </p>
              </div>
              <div className="rounded-xl border border-primary bg-primary/5 p-4 flex flex-col gap-1.5">
                <span className="font-semibold text-foreground flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-primary" />
                  2. Bay #4 & OEM Parts Reserved
                </span>
                <p className="text-muted-foreground">
                  Honda OEM bumper fascia allocated. Vehicle drop-off scheduled for Tomorrow 8:30 AM.
                </p>
              </div>
              <div className="rounded-xl border border-border bg-muted/30 p-4 flex flex-col gap-1.5">
                <span className="font-semibold text-foreground flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-primary" />
                  3. Lifetime Warranty Certificate
                </span>
                <p className="text-muted-foreground">
                  Activates automatically upon final ADAS calibration and customer sign-off.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="photos">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {evidencePhotos.map((p, idx) => (
              <Card key={idx} className="overflow-hidden border-border bg-card shadow-sm">
                <div className="relative aspect-[4/3]">
                  <img src={p.url} alt={p.title} className="absolute inset-0 h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-3">
                    <p className="text-xs font-semibold text-white">{p.title}</p>
                    <p className="text-[11px] text-white/80">{p.meta}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="settlement">
          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold">
                Deductible Collection & Direct Repair Shop Disbursement Ledger
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="rounded-lg border border-border p-4">
                <p className="text-muted-foreground">Gross Approved Repair Estimate</p>
                <p className="text-xl font-bold font-mono mt-1">$1,420.00</p>
              </div>
              <div className="rounded-lg border border-border p-4">
                <p className="text-muted-foreground">Policyholder Deductible Charged (Visa •••• 4821)</p>
                <p className="text-xl font-bold font-mono text-amber-600 mt-1">- $500.00</p>
              </div>
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4">
                <p className="text-emerald-700 dark:text-emerald-300 font-semibold">Net Disbursed to Metro Collision</p>
                <p className="text-xl font-bold font-mono text-emerald-700 dark:text-emerald-300 mt-1">$920.00</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="audit">
          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold">
                LangGraph Fraud Scoring & Immutable Event Timeline
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2.5 text-xs">
              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <span><strong>LangGraph Fraud Agent</strong> executed 3 tools (photo_duplicate_check, prior_loss_history, regional_labor_rates)</span>
                <Badge className="bg-emerald-600 text-white">Score: 12/100 (Low Risk)</Badge>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <span><strong>STP Rule Engine (#STP-101)</strong> verified estimate ($1,420.00 &lt; $2,000.00) & auto-approved claim</span>
                <Badge variant="outline">4.2s Total Cycle Time</Badge>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </section>
  );
}

export default function ClaimDetail() {
  return (
    <div className="w-full min-w-0 overflow-x-hidden">
      <div className="flex flex-col gap-6 lg:gap-8 w-full min-w-0">
        <ClaimDetailSection0 />
        <ClaimDetailSection1 />
      </div>
    </div>
  );
}
