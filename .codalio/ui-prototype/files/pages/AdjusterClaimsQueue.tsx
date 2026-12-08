import { AlertTriangle, ArrowRight, ArrowUpDown, Briefcase, CheckCircle2, Clock, Lock, RefreshCw, Search, ShieldAlert, Unlock, Wrench } from "lucide-react";
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "../components/ui/tabs";

function AdjusterClaimsQueueSection0() {
  const navigate = useNavigate();
  const [shiftReleased, setShiftReleased] = useState(false);
  return (
    <section className="flex flex-col gap-4 w-full">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <Badge className="bg-primary/10 text-primary border-primary/20 text-xs gap-1.5">
              <Briefcase className="h-3.5 w-3.5" />
              Senior Adjuster Workspace • Brenda Vance
            </Badge>
            <Badge variant="outline" className="text-xs gap-1">
              <Clock className="h-3.5 w-3.5 text-amber-600" />
              Shift-End Auto-Release: 18:00 EST
            </Badge>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground">
            Shared Unassigned Triage Queue & Concurrency-Locked Active Docket
          </h1>
          <p className="text-xs text-muted-foreground">
            Self-service on-demand claiming prevents duplicate adjuster touches. Incomplete claims in your active docket automatically release back to the shared queue at shift end (18:00 EST).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShiftReleased(true)}
            className="text-xs gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {shiftReleased ? "Shift-End Lock Release Simulated" : "Simulate 18:00 EST Shift-End Auto-Release"}
          </Button>
          <Button
            size="sm"
            onClick={() => navigate("/adjuster/claims/CP-8910")}
            className="text-xs gap-1.5"
          >
            <Lock className="h-3.5 w-3.5" />
            Resume Active Locked Claim #CP-8910
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="border-border bg-card shadow-xs">
          <CardContent className="p-4 flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">Daily Throughput Target</span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold font-mono text-foreground">31 / 40</span>
              <Badge className="bg-emerald-600 text-white text-[11px]">77.5% Done</Badge>
            </div>
            <span className="text-xs text-muted-foreground">40+ claims/day adjuster benchmark</span>
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-xs">
          <CardContent className="p-4 flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">Avg Adjudication Cycle Time</span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold font-mono text-foreground">6.4 mins</span>
              <Badge variant="secondary" className="text-[11px]">-42% vs Legacy</Badge>
            </div>
            <span className="text-xs text-muted-foreground">Powered by pre-extracted OCR diff</span>
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-xs">
          <CardContent className="p-4 flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">Shared Unassigned Queue</span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold font-mono text-foreground">11 Claims</span>
              <Badge variant="outline" className="text-[11px] text-amber-600 border-amber-500/40">4 Urgent SLA</Badge>
            </div>
            <span className="text-xs text-muted-foreground">Includes LangGraph fallback claims</span>
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-xs">
          <CardContent className="p-4 flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">My Active Docket (Concurrency Locked)</span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold font-mono text-primary">{shiftReleased ? "0 Locked" : "2 Locked"}</span>
              <Badge variant="secondary" className="text-[11px]">Auto-Release 18:00</Badge>
            </div>
            <span className="text-xs text-muted-foreground">Zero collision concurrency locks</span>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

function AdjusterClaimsQueueSection1() {
  const navigate = useNavigate();
  const [activeQueueTab, setActiveQueueTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("urgency");

  const [claims, setClaims] = useState([
    {
      id: "CP-8910",
      lockOwner: "Brenda Vance" as string | null,
      urgencyRank: 1,
      slaText: "01h 18m SLA Left",
      stpEscalationReason: "Estimate > $2k ($3,840) + HIPAA PHI",
      driver: "Jordan Mercer",
      vin: "1HGCV1F34LA009182",
      lossDate: "2025-05-12 09:40",
      category: "Rear Quarter Impact + Bodily Injury PHI",
      repairShop: "Bay Area Precision Auto Body (#RS-208)",
      amount: 3840,
      fraudScore: 64,
      fraudTier: "Elevated Risk",
      agentFallback: false,
    },
    {
      id: "CP-8904",
      lockOwner: null as string | null,
      urgencyRank: 2,
      slaText: "01h 45m SLA Left",
      stpEscalationReason: "LangGraph Tool Timeout Fallback",
      driver: "Elena Rostova",
      vin: "5YJ3E1EA8PF441920",
      lossDate: "2025-05-12 08:15",
      category: "Front Bumper & Radar Sensor Calibration",
      repairShop: "Metro Collision & EV Center (#RS-104)",
      amount: 1940,
      fraudScore: 28,
      fraudTier: "Low-Med Fallback",
      agentFallback: true,
    },
    {
      id: "CP-8897",
      lockOwner: "Brenda Vance" as string | null,
      urgencyRank: 3,
      slaText: "03h 10m SLA Left",
      stpEscalationReason: "Prior VIN Loss Match + Labor Rate Variance",
      driver: "Marcus Vance-Kerr",
      vin: "3MW5R1J04N8C11044",
      lossDate: "2025-05-11 19:20",
      category: "Side-Swipe Door & Mirror Assembly",
      repairShop: "Golden Gate OEM Collision (#RS-312)",
      amount: 4620,
      fraudScore: 78,
      fraudTier: "High Risk SIU Flag",
      agentFallback: false,
    },
    {
      id: "CP-8889",
      lockOwner: null as string | null,
      urgencyRank: 4,
      slaText: "04h 50m SLA Left",
      stpEscalationReason: "Estimate > $2k ($2,750)",
      driver: "Priya Natarajan",
      vin: "5J6RW2H89PL094412",
      lossDate: "2025-05-11 16:05",
      category: "Parking Lot Liftgate & Tail Light",
      repairShop: "SoMa Express Bumper Studio (#RS-405)",
      amount: 2750,
      fraudScore: 16,
      fraudTier: "Low Risk",
      agentFallback: false,
    },
    {
      id: "CP-8875",
      lockOwner: "David Kim (Adj #14)" as string | null,
      urgencyRank: 5,
      slaText: "06h 15m SLA Left",
      stpEscalationReason: "Multi-Vehicle Intersection Collision",
      driver: "Devon Brooks",
      vin: "1FTEW1EP5NFA88210",
      lossDate: "2025-05-11 11:30",
      category: "Front Fender & Headlamp Assembly",
      repairShop: "Metro Collision & EV Center (#RS-104)",
      amount: 5190,
      fraudScore: 41,
      fraudTier: "Moderate Review",
      agentFallback: false,
    },
  ]);

  const claimToMyDocket = (id: string) => {
    setClaims((prev) =>
      prev.map((c) => (c.id === id ? { ...c, lockOwner: "Brenda Vance" } : c))
    );
  };

  const toggleClaimLock = (id: string) => {
    setClaims((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, lockOwner: c.lockOwner ? null : "Brenda Vance" } : c
      )
    );
  };

  const forceReassignToMe = (id: string) => {
    setClaims((prev) =>
      prev.map((c) => (c.id === id ? { ...c, lockOwner: "Brenda Vance" } : c))
    );
  };

  const releaseAllMyLocks = () => {
    setClaims((prev) =>
      prev.map((c) => (c.lockOwner === "Brenda Vance" ? { ...c, lockOwner: null } : c))
    );
  };

  const displayedClaims = claims
    .filter((c) => {
      if (activeQueueTab === "unassigned") return c.lockOwner === null;
      if (activeQueueTab === "my_docket") return c.lockOwner === "Brenda Vance";
      if (activeQueueTab === "fraud_flagged") return c.fraudScore >= 50 || c.agentFallback;
      return true;
    })
    .filter((c) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        c.id.toLowerCase().includes(q) ||
        c.driver.toLowerCase().includes(q) ||
        c.vin.toLowerCase().includes(q) ||
        c.repairShop.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sortBy === "amount_desc") return b.amount - a.amount;
      if (sortBy === "fraud_desc") return b.fraudScore - a.fraudScore;
      if (sortBy === "loss_date") return b.lossDate.localeCompare(a.lossDate);
      return a.urgencyRank - b.urgencyRank;
    });
  return (
    <section className="flex flex-col gap-4 w-full">
      <Card className="border border-border bg-card rounded-xl shadow-sm overflow-hidden">
        <CardContent className="p-4 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs value={activeQueueTab} onValueChange={setActiveQueueTab} className="w-full lg:w-auto">
              <TabsList className="flex flex-wrap h-auto gap-1 bg-muted/60 p-1">
                <TabsTrigger value="all" className="text-xs">All Triage Claims ({claims.length})</TabsTrigger>
                <TabsTrigger value="unassigned" className="text-xs">
                  Shared Unassigned Queue ({claims.filter((c) => c.lockOwner === null).length})
                </TabsTrigger>
                <TabsTrigger value="my_docket" className="text-xs">
                  My Active Docket ({claims.filter((c) => c.lockOwner === "Brenda Vance").length})
                </TabsTrigger>
                <TabsTrigger value="fraud_flagged" className="text-xs">
                  Fraud Flagged / Agent Fallback ({claims.filter((c) => c.fraudScore >= 50 || c.agentFallback).length})
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
              <div className="relative flex-1 sm:w-60">
                <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-2.5" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by Claim ID, Driver, VIN..."
                  className="pl-8 h-8 text-xs"
                />
              </div>

              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-56 h-8 text-xs">
                  <ArrowUpDown className="h-3.5 w-3.5 mr-1.5 text-primary" />
                  <SelectValue placeholder="Sort Queue By" />
                </SelectTrigger>
                <SelectContent className="bg-popover text-popover-foreground z-50">
                  <SelectItem value="urgency">Sort: Urgency / SLA Remaining</SelectItem>
                  <SelectItem value="loss_date">Sort: Loss Date (Newest)</SelectItem>
                  <SelectItem value="amount_desc">Sort: Estimated Damage (High to Low)</SelectItem>
                  <SelectItem value="fraud_desc">Sort: Fraud Risk Score (High to Low)</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                size="sm"
                onClick={releaseAllMyLocks}
                className="h-8 text-xs gap-1"
              >
                <Unlock className="h-3.5 w-3.5" />
                Release My Docket Locks (18:00 Shift End)
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Claim ID & Concurrency Lock</TableHead>
                  <TableHead className="text-xs">Urgency & SLA Countdown</TableHead>
                  <TableHead className="text-xs">Policyholder, VIN & Loss Date</TableHead>
                  <TableHead className="text-xs">Damage & Selected Partner Shop</TableHead>
                  <TableHead className="text-xs text-right">OCR Estimate</TableHead>
                  <TableHead className="text-xs">LangGraph Fraud Score</TableHead>
                  <TableHead className="text-xs text-right">On-Demand Docket Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayedClaims.map((claim) => {
                  const isLockedByMe = claim.lockOwner === "Brenda Vance";
                  const isLockedByOther = claim.lockOwner !== null && !isLockedByMe;
                  return (
                    <TableRow key={claim.id} className={isLockedByMe ? "bg-primary/5" : ""}>
                      <TableCell className="text-xs">
                        <div className="flex flex-col gap-1">
                          <span className="font-mono font-bold text-foreground">{claim.id}</span>
                          {isLockedByMe ? (
                            <Badge className="w-fit bg-primary text-primary-foreground text-[11px] gap-1">
                              <Lock className="h-3 w-3" />
                              Locked: Brenda Vance
                            </Badge>
                          ) : isLockedByOther ? (
                            <Badge variant="secondary" className="w-fit text-[11px] gap-1">
                              <Lock className="h-3 w-3 text-amber-600" />
                              Locked: {claim.lockOwner}
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="w-fit text-[11px] text-emerald-600 border-emerald-500/40">
                              Unassigned Shared Queue
                            </Badge>
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="text-xs">
                        <div className="flex flex-col gap-1">
                          <Badge
                            variant={claim.urgencyRank <= 2 ? "destructive" : "secondary"}
                            className="w-fit text-[11px]"
                          >
                            {claim.slaText}
                          </Badge>
                          <span className="text-[11px] text-muted-foreground">{claim.stpEscalationReason}</span>
                        </div>
                      </TableCell>

                      <TableCell className="text-xs">
                        <div className="flex flex-col">
                          <span className="font-semibold text-foreground">{claim.driver}</span>
                          <span className="text-muted-foreground font-mono text-[11px]">{claim.vin}</span>
                          <span className="text-muted-foreground text-[11px]">Loss: {claim.lossDate}</span>
                        </div>
                      </TableCell>

                      <TableCell className="text-xs">
                        <div className="flex flex-col">
                          <span className="font-medium text-foreground">{claim.category}</span>
                          <span className="text-muted-foreground text-[11px] flex items-center gap-1 mt-0.5">
                            <Wrench className="h-3 w-3 text-primary" />
                            {claim.repairShop}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="text-xs text-right font-mono font-bold text-foreground">
                        ${claim.amount.toLocaleString()}.00
                      </TableCell>

                      <TableCell className="text-xs">
                        <div className="flex flex-col gap-1">
                          <Badge
                            variant={claim.fraudScore >= 60 ? "destructive" : claim.fraudScore >= 35 ? "secondary" : "default"}
                            className="w-fit text-[11px]"
                          >
                            {claim.fraudScore}/100 ({claim.fraudTier})
                          </Badge>
                          {claim.agentFallback && (
                            <span className="text-[11px] text-amber-600 font-medium">
                              LangGraph Agent Fallback
                            </span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="text-xs text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {isLockedByMe ? (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => toggleClaimLock(claim.id)}
                                className="h-7 text-xs gap-1 text-muted-foreground hover:text-foreground"
                              >
                                <Unlock className="h-3 w-3" />
                                Release
                              </Button>
                              <Button
                                size="sm"
                                onClick={() => navigate(`/adjuster/claims/${claim.id}`)}
                                className="h-7 text-xs gap-1"
                              >
                                Adjudicate
                                <ArrowRight className="h-3 w-3" />
                              </Button>
                            </>
                          ) : isLockedByOther ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => forceReassignToMe(claim.id)}
                              className="h-7 text-xs gap-1"
                            >
                              <RefreshCw className="h-3 w-3" />
                              Reassign Lock
                            </Button>
                          ) : (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => claimToMyDocket(claim.id)}
                              className="h-7 text-xs gap-1"
                            >
                              <Lock className="h-3 w-3 text-primary" />
                              Claim to Docket
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

export default function AdjusterClaimsQueue() {
  return (
    <div className="w-full min-w-0 overflow-x-hidden">
      <div className="flex flex-col gap-4 w-full min-w-0">
        <AdjusterClaimsQueueSection0 />
        <AdjusterClaimsQueueSection1 />
      </div>
    </div>
  );
}
