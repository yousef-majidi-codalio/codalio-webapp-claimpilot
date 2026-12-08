import FnolProgressStepper from "../components/FnolProgressStepper";
import { ArrowLeft, ArrowRight, Building2, Car, CheckCircle2, Clock, CreditCard, Lock, MapPin, Plus, Search, ShieldCheck, Sparkles, Star, Wrench, Zap } from "lucide-react";
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
import { Checkbox } from "../components/ui/checkbox";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { RadioGroup, RadioGroupItem } from "../components/ui/radio-group";
import { Separator } from "../components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "../components/ui/tabs";

function ClaimsNewRepairShopSection0() {
  const navigate = useNavigate();
  return (
    <section className="w-full flex flex-col gap-3">
      <FnolProgressStepper
        currentStep={3}
        totalSteps={4}
        stepTitle="Step 3 of 4: Certified Repair Shop Selection & Deductible Payment Method"
        autoSaveStatus="Draft #CP-8842 Auto-Saved 2s ago"
      />
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/claims/new/documents")}
          className="gap-1.5 text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Step 2: Photos & OCR Documents
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate("/claims/CP-8842/status")}
          className="gap-1.5 text-xs"
        >
          Skip to Step 4: STP Evaluation
          <ArrowRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </section>
  );
}

function ClaimsNewRepairShopSection1() {
  const [zipCode, setZipCode] = useState("94107");
  const [activeFilter, setActiveFilter] = useState("all");
  const [selectedShopId, setSelectedShopId] = useState("RS-104");

  const shops = [
    {
      id: "RS-104",
      partnerCode: "Partner #RS-104",
      name: "Metro Collision & EV Certified Center",
      address: "1240 Harrison St, San Francisco, CA 94103 • (415) 555-0192",
      distance: "1.2 mi away",
      rating: "4.9",
      reviews: 418,
      nextBaySlot: "Tomorrow 8:30 AM (Bay #4 Reserved)",
      tags: ["all", "ev", "express", "loaner"],
      badges: ["Honda & EV Certified", "Express Bumper STP", "Free Loaner Car", "Lifetime Warranty"],
      image: "/images/ui-prototype/1868726.jpg",
    },
    {
      id: "RS-208",
      partnerCode: "Partner #RS-208",
      name: "Bay Area Precision Auto Body & Glass",
      address: "680 Townsend St, San Francisco, CA 94107 • (415) 555-0144",
      distance: "1.8 mi away",
      rating: "4.8",
      reviews: 289,
      nextBaySlot: "Thursday 10:00 AM",
      tags: ["all", "express", "loaner"],
      badges: ["ADAS Radar Calibration", "Express Bumper STP", "Enterprise Rental On-Site"],
      image: "/images/ui-prototype/3691962.jpg",
    },
    {
      id: "RS-312",
      partnerCode: "Partner #RS-312",
      name: "Golden Gate OEM Collision Specialists",
      address: "2150 Market St, San Francisco, CA 94114 • (415) 555-0178",
      distance: "2.9 mi away",
      rating: "4.9",
      reviews: 194,
      nextBaySlot: "Friday 8:00 AM",
      tags: ["all", "ev"],
      badges: ["Hybrid & Battery Certified", "OEM Factory Paint Booth"],
      image: "/images/ui-prototype/346231.jpg",
    },
    {
      id: "RS-405",
      partnerCode: "Partner #RS-405",
      name: "SoMa Express Bumper & Paint Studio",
      address: "410 Brannan St, San Francisco, CA 94107 • (415) 555-0160",
      distance: "0.7 mi away",
      rating: "4.7",
      reviews: 156,
      nextBaySlot: "Tomorrow 1:30 PM",
      tags: ["all", "express"],
      badges: ["Same-Day Bumper Fascia", "Direct RTP Settlement"],
      image: "/images/ui-prototype/3691963.jpg",
    },
  ];

  const filteredShops = shops.filter((s) => activeFilter === "all" || s.tags.includes(activeFilter));
  const activeShop = shops.find((s) => s.id === selectedShopId) || shops[0];
  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full">
      <div className="lg:col-span-8 flex flex-col gap-4">
        <Card className="border-border bg-card shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <Badge className="mb-2 bg-primary/10 text-primary hover:bg-primary/15 border-primary/20 gap-1.5 text-xs">
                  <Wrench className="h-3.5 w-3.5" />
                  In-Network Certified Direct Repair Program (DRP)
                </Badge>
                <CardTitle className="text-xl font-bold text-foreground">
                  Select Certified Partner Repair Shop for Direct STP Disbursement
                </CardTitle>
                <CardDescription className="text-sm text-muted-foreground mt-1">
                  Upon Straight-Through Processing (STP) approval, ClaimPilot disburses the net repair settlement directly to your chosen facility and reserves your repair bay immediately.
                </CardDescription>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-3">
              <div className="relative flex-1">
                <MapPin className="h-4 w-4 text-muted-foreground absolute left-3 top-2.5" />
                <Input
                  value={zipCode}
                  onChange={(e) => setZipCode(e.target.value)}
                  placeholder="Search by ZIP code or city..."
                  className="pl-9 text-sm"
                />
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setActiveFilter("all")}
                className="gap-1.5 text-xs h-9"
              >
                <Search className="h-3.5 w-3.5" />
                Search Near {zipCode || "94107"}
              </Button>
            </div>

            <Tabs value={activeFilter} onValueChange={setActiveFilter} className="w-full pt-2">
              <TabsList className="flex flex-wrap h-auto gap-1 bg-muted/60 p-1">
                <TabsTrigger value="all" className="text-xs">All Certified Partners (4)</TabsTrigger>
                <TabsTrigger value="ev" className="text-xs">EV & Hybrid Certified</TabsTrigger>
                <TabsTrigger value="express" className="text-xs">Express Bumper & Glass STP</TabsTrigger>
                <TabsTrigger value="loaner" className="text-xs">Loaner Vehicle Available</TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>

          <CardContent className="flex flex-col gap-4">
            <RadioGroup value={selectedShopId} onValueChange={setSelectedShopId} className="grid grid-cols-1 gap-4">
              {filteredShops.map((shop) => {
                const isSelected = selectedShopId === shop.id;
                return (
                  <div
                    key={shop.id}
                    onClick={() => setSelectedShopId(shop.id)}
                    className={`cursor-pointer rounded-xl border p-4 transition-all ${
                      isSelected
                        ? "border-2 border-primary bg-primary/5 shadow-sm"
                        : "border-border bg-card hover:bg-muted/30"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row gap-4">
                      <div className="relative w-full sm:w-44 aspect-[4/3] rounded-lg overflow-hidden shrink-0 border border-border">
                        <img
                          src={shop.image}
                          alt={shop.name}
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-white text-xs font-medium">
                          <span className="flex items-center gap-1">
                            <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />
                            {shop.rating} ({shop.reviews})
                          </span>
                          <span>{shop.distance}</span>
                        </div>
                      </div>

                      <div className="flex-1 flex flex-col justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <RadioGroupItem value={shop.id} id={shop.id} />
                              <Label htmlFor={shop.id} className="text-base font-bold text-foreground cursor-pointer">
                                {shop.name}
                              </Label>
                            </div>
                            <Badge
                              variant={isSelected ? "default" : "secondary"}
                              className="text-xs gap-1"
                            >
                              <Zap className="h-3 w-3" />
                              {shop.partnerCode} • RTP Instant Payout
                            </Badge>
                          </div>

                          <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
                            {shop.address}
                          </p>

                          <div className="flex flex-wrap gap-1.5 mt-2.5">
                            {shop.badges.map((b, i) => (
                              <Badge key={i} variant="outline" className="text-xs font-normal">
                                {b}
                              </Badge>
                            ))}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60 text-xs">
                          <span className="flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400">
                            <Clock className="h-3.5 w-3.5" />
                            Next Express Bay Slot: {shop.nextBaySlot}
                          </span>
                          <span className="text-muted-foreground">
                            Matched OCR Estimate: <strong className="text-foreground">$1,420.00</strong>
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </RadioGroup>
          </CardContent>
        </Card>
      </div>

      <div className="lg:col-span-4 flex flex-col gap-4">
        <Card className="border-border bg-card shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Certified Partner Guarantees
            </CardTitle>
            <CardDescription className="text-xs">
              Why 92% of ClaimPilot drivers select an in-network DRP facility
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-xs">
            <div className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/30 p-3">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-foreground">Direct Digital Settlement Disbursement</p>
                <p className="text-muted-foreground mt-0.5">
                  No waiting for paper checks. We disburse the $920.00 net balance straight to {activeShop.name} via Real-Time Payments (RTP).
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/30 p-3">
              <Sparkles className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-foreground">Lifetime Workmanship Warranty</p>
                <p className="text-muted-foreground mt-0.5">
                  OEM-calibrated paint, bumper sensors, and structural repairs are backed for as long as you own your 2023 Honda CR-V Hybrid.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/30 p-3">
              <Car className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-foreground">Automated Bay & Parts Pre-Order</p>
                <p className="text-muted-foreground mt-0.5">
                  Your 4 OCR-extracted repair line items are transmitted to the shop's estimating bay immediately upon approval.
                </p>
              </div>
            </div>

            <Alert className="border-emerald-500/30 bg-emerald-500/10 mt-1">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <AlertTitle className="text-xs font-semibold text-foreground">
                Selected: {activeShop.name}
              </AlertTitle>
              <AlertDescription className="text-xs text-muted-foreground">
                {activeShop.nextBaySlot} • Pre-negotiated labor rate ($75/hr) verified for STP auto-approval.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

function ClaimsNewRepairShopSection2() {
  const navigate = useNavigate();
  const [paymentMethod, setPaymentMethod] = useState("visa_4821");
  const [authorized, setAuthorized] = useState(true);
  const [newCardNumber, setNewCardNumber] = useState("4532 •••• •••• 8819");
  const [newCardExpiry, setNewCardExpiry] = useState("08/29 • 412");
  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full">
      <Card className="lg:col-span-7 border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-primary" />
                Deductible Collection & Payment Method on File
              </CardTitle>
              <CardDescription className="text-xs mt-1">
                To enable 60-second Straight-Through Processing (STP) and direct repair shop disbursement, confirm the payment method for your $500.00 policy collision deductible.
              </CardDescription>
            </div>
            <Badge variant="outline" className="gap-1 text-xs">
              <Lock className="h-3 w-3 text-emerald-600" />
              PCI-DSS Level 1 Tokenized
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod} className="flex flex-col gap-3">
            <div
              onClick={() => setPaymentMethod("visa_4821")}
              className={`flex items-center justify-between rounded-xl border p-4 cursor-pointer transition-colors ${
                paymentMethod === "visa_4821"
                  ? "border-primary bg-primary/5"
                  : "border-border bg-card hover:bg-muted/30"
              }`}
            >
              <div className="flex items-center gap-3">
                <RadioGroupItem value="visa_4821" id="visa_4821" />
                <div>
                  <Label htmlFor="visa_4821" className="text-sm font-semibold text-foreground cursor-pointer flex items-center gap-2">
                    Visa Signature •••• 4821 (Default Policy Card on File)
                    <Badge className="bg-emerald-600 text-white text-[11px]">Verified</Badge>
                  </Label>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Cardholder: Alex Rivera • Expires 09/2028 • Billing ZIP: 94107
                  </p>
                </div>
              </div>
              <CreditCard className="h-5 w-5 text-primary shrink-0" />
            </div>

            <div
              onClick={() => setPaymentMethod("ach_chase")}
              className={`flex items-center justify-between rounded-xl border p-4 cursor-pointer transition-colors ${
                paymentMethod === "ach_chase"
                  ? "border-primary bg-primary/5"
                  : "border-border bg-card hover:bg-muted/30"
              }`}
            >
              <div className="flex items-center gap-3">
                <RadioGroupItem value="ach_chase" id="ach_chase" />
                <div>
                  <Label htmlFor="ach_chase" className="text-sm font-semibold text-foreground cursor-pointer">
                    JPMorgan Chase Checking •••• 9014 (ACH Direct Debit)
                  </Label>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Linked via Plaid Instant Auth • Routing ••••0210
                  </p>
                </div>
              </div>
              <Building2 className="h-5 w-5 text-muted-foreground shrink-0" />
            </div>

            <div
              onClick={() => setPaymentMethod("new_card")}
              className={`flex flex-col gap-3 rounded-xl border p-4 cursor-pointer transition-colors ${
                paymentMethod === "new_card"
                  ? "border-primary bg-primary/5"
                  : "border-border bg-card hover:bg-muted/30"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <RadioGroupItem value="new_card" id="new_card" />
                  <Label htmlFor="new_card" className="text-sm font-semibold text-foreground cursor-pointer">
                    Add New Debit / Credit Card for Deductible
                  </Label>
                </div>
                <Plus className="h-4 w-4 text-muted-foreground" />
              </div>

              {paymentMethod === "new_card" && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2" onClick={(e) => e.stopPropagation()}>
                  <div className="sm:col-span-2 flex flex-col gap-1">
                    <Label className="text-xs">Card Number</Label>
                    <Input
                      value={newCardNumber}
                      onChange={(e) => setNewCardNumber(e.target.value)}
                      placeholder="4532 •••• •••• 8819"
                      className="text-xs"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <Label className="text-xs">Exp / CVV</Label>
                    <Input
                      value={newCardExpiry}
                      onChange={(e) => setNewCardExpiry(e.target.value)}
                      placeholder="08/29 • 412"
                      className="text-xs"
                    />
                  </div>
                </div>
              )}
            </div>
          </RadioGroup>

          <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/40 p-3.5 mt-1">
            <Checkbox
              id="auth-deductible"
              checked={authorized}
              onCheckedChange={(checked) => setAuthorized(Boolean(checked))}
              className="mt-0.5"
            />
            <div className="text-xs">
              <Label htmlFor="auth-deductible" className="font-semibold text-foreground cursor-pointer">
                Authorize $500.00 Collision Deductible Charge Upon STP Auto-Approval
              </Label>
              <p className="text-muted-foreground mt-1">
                I authorize ClaimPilot Insurance to charge my $500.00 deductible to the selected payment method on file only if my claim is approved, and to disburse the remaining $920.00 settlement directly to Metro Collision & EV Certified Center.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-5 border-2 border-primary/25 bg-card shadow-sm">
        <CardHeader className="pb-3">
          <Badge className="w-fit bg-emerald-600 text-white text-xs mb-1">
            Rule #STP-101 Pre-Check: Eligible (&lt; $2,000)
          </Badge>
          <CardTitle className="text-base font-bold">
            Settlement & Deductible Disbursement Summary
          </CardTitle>
          <CardDescription className="text-xs">
            Claim #CP-8842 • Policy #POL-2025-88419
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-3 text-xs">
          <div className="flex items-center justify-between py-1">
            <span className="text-muted-foreground">OCR Verified Repair Estimate (4 Line Items)</span>
            <span className="font-mono font-semibold text-foreground">$1,420.00</span>
          </div>
          <div className="flex items-center justify-between py-1">
            <span className="text-muted-foreground">Less Collision Deductible (Charged to Card on File)</span>
            <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">- $500.00</span>
          </div>
          <Separator />
          <div className="flex items-center justify-between py-1.5 text-sm">
            <span className="font-bold text-foreground">Net Direct Disbursement to Repair Shop</span>
            <span className="font-mono text-base font-bold text-emerald-600 dark:text-emerald-400">$920.00</span>
          </div>

          <Alert className="border-primary/25 bg-primary/5 mt-1">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <AlertTitle className="text-xs font-semibold">
              Recipient Facility: Metro Collision & EV Center (#RS-104)
            </AlertTitle>
            <AlertDescription className="text-xs text-muted-foreground">
              Deductible Payor: {paymentMethod === "visa_4821" ? "Visa Signature •••• 4821" : paymentMethod === "ach_chase" ? "Chase ACH •••• 9014" : "New Card on File"}
            </AlertDescription>
          </Alert>
        </CardContent>

        <CardFooter className="flex flex-col gap-2 pt-2">
          <Button
            className="w-full gap-2 font-semibold"
            disabled={!authorized}
            onClick={() => navigate("/claims/CP-8842/status")}
          >
            <CheckCircle2 className="h-4 w-4" />
            Submit Claim for Instant STP Evaluation
            <ArrowRight className="h-4 w-4" />
          </Button>
          <p className="text-xs text-center text-muted-foreground">
            Next: Live LangGraph Fraud Scoring & Instant Auto-Disbursement
          </p>
        </CardFooter>
      </Card>
    </section>
  );
}

export default function ClaimsNewRepairShop() {
  return (
    <div className="w-full min-w-0 overflow-x-hidden">
      <div className="flex flex-col gap-6 lg:gap-8 w-full min-w-0">
        <ClaimsNewRepairShopSection0 />
        <ClaimsNewRepairShopSection1 />
        <ClaimsNewRepairShopSection2 />
      </div>
    </div>
  );
}
