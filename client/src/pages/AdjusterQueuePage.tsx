import { AlertTriangle, ArrowRight, ArrowUpDown, Briefcase, CheckCircle2, Clock, Lock, RefreshCw, Search, ShieldAlert, Unlock, Wrench } from "lucide-react";
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, useModelIndex, useOrganization } from "@rhino-dev/rhino-react";
import { formatApiError } from "../lib/errors";
import { useCurrentUser, formatCurrency, formatSlaRemaining, type ClaimRecord } from "../lib/session";
import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Textarea } from "../components/ui/textarea";

function AdjusterClaimsQueueSection0() {
  const navigate = useNavigate();
  const organizationSlug = useOrganization();
  const { name: userName, email: userEmail } = useCurrentUser();
  const claimsQuery = useModelIndex<ClaimRecord>("claims");
  const allClaims = claimsQuery.data?.data ?? [];
  const unassignedCount = allClaims.filter((c) => !c.locked_by_email).length;
  const myLockedClaims = allClaims.filter(
    (c) =>
      (userEmail && c.locked_by_email === userEmail) ||
      (c.locked_by_name && c.locked_by_name.toLowerCase() === userName.toLowerCase())
  );
  const firstActiveClaim = myLockedClaims[0] ?? allClaims[0];
  const [shiftReleased, setShiftReleased] = useState(false);

  const handleShiftRelease = async () => {
    setShiftReleased(true);
    if (!organizationSlug) return;
    try {
      await api.post(`/${organizationSlug}/claims/release_stale_locks`, {});
    } catch {
      for (const locked of myLockedClaims) {
        await api
          .post(`/${organizationSlug}/claims/${locked.id}/unlock`, {
            handoff_notes: "Shift-end auto-release at 18:00 EST",
          })
          .catch(() => {});
      }
    }
    await claimsQuery.refetch();
  };
  return (
    <section className="flex flex-col gap-4 w-full">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <Badge className="bg-primary/10 text-primary border-primary/20 text-xs gap-1.5">
              <Briefcase className="h-3.5 w-3.5" />
              Senior Adjuster Workspace • {userName}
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
            onClick={() => void handleShiftRelease()}
            className="text-xs gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {shiftReleased ? "Shift-End Lock Release Simulated" : "Simulate 18:00 EST Shift-End Auto-Release"}
          </Button>
          <Button
            size="sm"
            onClick={() =>
              navigate(`/adjuster/claims/${firstActiveClaim?.id || "1"}`)
            }
            className="text-xs gap-1.5"
          >
            <Lock className="h-3.5 w-3.5" />
            Resume Active Locked Claim #{firstActiveClaim?.claim_number || "CP-8910"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="border-border bg-card shadow-xs">
          <CardContent className="p-4 flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">Daily Throughput Target</span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold font-mono text-foreground">{allClaims.length} / 40</span>
              <Badge className="bg-emerald-600 text-white text-[11px]">Active Queue</Badge>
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
              <span className="text-2xl font-bold font-mono text-foreground">{unassignedCount} Claims</span>
              <Badge variant="outline" className="text-[11px] text-amber-600 border-amber-500/40">SLA Monitored</Badge>
            </div>
            <span className="text-xs text-muted-foreground">Includes LangGraph fallback claims</span>
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-xs">
          <CardContent className="p-4 flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">My Active Docket (Concurrency Locked)</span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold font-mono text-primary">{myLockedClaims.length} Locked</span>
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
  const organizationSlug = useOrganization();
  const { name: userName, email: userEmail } = useCurrentUser();
  const claimsQuery = useModelIndex<ClaimRecord>("claims", { sort: "-fraud_score" });
  const unassignedQuery = useModelIndex<ClaimRecord>("claims", {
    filters: { locked_by_email: null },
  });
  void unassignedQuery.data;

  const [activeQueueTab, setActiveQueueTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("urgency");
  const [queueError, setQueueError] = useState<string | null>(null);
  const [releaseTarget, setReleaseTarget] = useState<{ numericId: number; claimNumber: string } | null>(null);
  const [handoffNotesInput, setHandoffNotesInput] = useState("");
  const [releaseError, setReleaseError] = useState<string | null>(null);
  const [releasing, setReleasing] = useState(false);

  const rawClaims = claimsQuery.data?.data ?? [];
  const claims = rawClaims.map((c, idx) => {
    const score = Number(c.fraud_score ?? 0);
    const isMine =
      Boolean(c.locked_by_email && userEmail && c.locked_by_email === userEmail) ||
      Boolean(c.locked_by_name && c.locked_by_name.toLowerCase() === userName.toLowerCase());
    return {
      numericId: c.id,
      id: c.claim_number || `CP-${String(c.id).padStart(5, "0")}`,
      lockOwner: c.locked_by_name || c.locked_by_email || null,
      lockEmail: c.locked_by_email || null,
      isLockedByMe: isMine,
      urgencyRank: idx + 1,
      slaText: formatSlaRemaining(c.sla_due_at),
      stpEscalationReason:
        c.stp_disqualification_reason ||
        (c.phi_present ? "Bodily Injury HIPAA PHI" : `Manual Review (${c.status})`),
      driver: c.claimant_name || "Policyholder",
      vin: c.vehicle_vin || "N/A",
      lossDate: c.incident_date || "",
      category: c.incident_type || c.claim_type || "Collision",
      repairShop: c.repair_shop?.name
        ? `${c.repair_shop.name} (#${c.repair_shop.partner_code || "DRP"})`
        : "Unassigned Partner Shop",
      amount: Number(c.total_claimed_amount ?? 0),
      fraudScore: score,
      fraudTier: score >= 60 ? "High Risk" : score >= 30 ? "Elevated Risk" : "Low Risk",
      agentFallback: Boolean(c.fraud_agent_failed),
      handoffNotes: c.handoff_notes || null,
    };
  });

  const claimToMyDocket = async (numericId: number) => {
    if (!organizationSlug) return;
    setQueueError(null);
    try {
      await api.post(`/${organizationSlug}/claims/${numericId}/lock`, {
        locked_by_email: userEmail,
        locked_by_name: userName,
      });
      await claimsQuery.refetch();
    } catch (err) {
      setQueueError(formatApiError(err, "Claim is already locked by another adjuster."));
      await claimsQuery.refetch();
    }
  };

  const openReleaseDialog = (numericId: number, claimNumber: string) => {
    setReleaseError(null);
    setHandoffNotesInput("");
    setReleaseTarget({ numericId, claimNumber });
  };

  const confirmReleaseWithNotes = async () => {
    if (!releaseTarget || !organizationSlug) return;
    if (!handoffNotesInput.trim()) {
      setReleaseError("Handoff notes are required to release a file.");
      return;
    }
    setReleaseError(null);
    setReleasing(true);
    try {
      await api.post(`/${organizationSlug}/claims/${releaseTarget.numericId}/unlock`, {
        handoff_notes: handoffNotesInput.trim(),
      });
      setReleasing(false);
      setReleaseTarget(null);
      await claimsQuery.refetch();
    } catch (err) {
      setReleasing(false);
      setReleaseError(formatApiError(err, "Unable to release claim lock."));
    }
  };

  const forceReassignToMe = async (numericId: number) => {
    if (!organizationSlug) return;
    setQueueError(null);
    try {
      await api.post(`/${organizationSlug}/claims/${numericId}/assign`, {
        adjuster_email: userEmail || "viewer@example.com",
        locked_by_email: userEmail,
        locked_by_name: userName,
      });
      await claimsQuery.refetch();
    } catch (err) {
      setQueueError(formatApiError(err, "Only a Claims Operations Manager can reassign locks held by another adjuster."));
    }
  };

  const releaseAllMyLocks = async () => {
    if (!organizationSlug) return;
    setQueueError(null);
    try {
      await api.post(`/${organizationSlug}/claims/release_stale_locks`, {});
    } catch {
      const mine = claims.filter((c) => c.isLockedByMe);
      for (const item of mine) {
        await api
          .post(`/${organizationSlug}/claims/${item.numericId}/unlock`, {
            handoff_notes: "Released at 18:00 shift end",
          })
          .catch(() => {});
      }
    }
    await claimsQuery.refetch();
  };

  const displayedClaims = claims
    .filter((c) => {
      if (activeQueueTab === "unassigned") return c.lockOwner === null;
      if (activeQueueTab === "my_docket") return c.isLockedByMe;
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
                  My Active Docket ({claims.filter((c) => c.isLockedByMe).length})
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
                onClick={() => void releaseAllMyLocks()}
                className="h-8 text-xs gap-1"
              >
                <Unlock className="h-3.5 w-3.5" />
                Release My Docket Locks (18:00 Shift End)
              </Button>
            </div>
          </div>

          {queueError && (
            <Alert className="border-destructive/40 bg-destructive/10">
              <AlertTriangle className="h-4 w-4 text-destructive" />
              <AlertTitle className="text-xs font-bold text-destructive">Concurrency Lock Notice</AlertTitle>
              <AlertDescription className="text-xs text-destructive">{queueError}</AlertDescription>
            </Alert>
          )}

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
                {displayedClaims.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-xs text-muted-foreground text-center py-6">
                      No claims found matching the current queue filter.
                    </TableCell>
                  </TableRow>
                ) : (
                displayedClaims.map((claim) => {
                  const isLockedByMe = claim.isLockedByMe;
                  const isLockedByOther = claim.lockOwner !== null && !isLockedByMe;
                  return (
                    <TableRow key={claim.numericId} className={isLockedByMe ? "bg-primary/5" : ""}>
                      <TableCell className="text-xs">
                        <div className="flex flex-col gap-1">
                          <span className="font-mono font-bold text-foreground">{claim.id}</span>
                          {isLockedByMe ? (
                            <Badge className="w-fit bg-primary text-primary-foreground text-[11px] gap-1">
                              <Lock className="h-3 w-3" />
                              Locked: {claim.lockOwner || userName}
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
                          {claim.handoffNotes && (
                            <span className="text-[11px] text-muted-foreground italic">
                              Handoff: {claim.handoffNotes}
                            </span>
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
                        {formatCurrency(claim.amount)}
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
                                onClick={() => openReleaseDialog(claim.numericId, claim.id)}
                                className="h-7 text-xs gap-1 text-muted-foreground hover:text-foreground"
                              >
                                <Unlock className="h-3 w-3" />
                                Release
                              </Button>
                              <Button
                                size="sm"
                                onClick={() => navigate(`/adjuster/claims/${claim.numericId}`)}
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
                              onClick={() => void forceReassignToMe(claim.numericId)}
                              className="h-7 text-xs gap-1"
                            >
                              <RefreshCw className="h-3 w-3" />
                              Reassign Lock
                            </Button>
                          ) : (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => void claimToMyDocket(claim.numericId)}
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
                })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={Boolean(releaseTarget)} onOpenChange={(open) => !open && setReleaseTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              Release Claim #{releaseTarget?.claimNumber} to Shared Queue
            </DialogTitle>
            <DialogDescription className="text-xs">
              Enter mandatory handoff notes so the next adjuster in the shared queue can pick up where you left off.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 py-2">
            <Label htmlFor="handoff-notes" className="text-xs font-semibold">
              Handoff Notes (Required)
            </Label>
            <Textarea
              id="handoff-notes"
              rows={3}
              value={handoffNotesInput}
              onChange={(e) => setHandoffNotesInput(e.target.value)}
              placeholder="Summarize completed review steps or pending verification items..."
              className="text-xs"
            />
            {releaseError && (
              <p className="text-xs font-medium text-destructive">{releaseError}</p>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" size="sm" onClick={() => setReleaseTarget(null)}>
              Cancel
            </Button>
            <Button size="sm" onClick={() => void confirmReleaseWithNotes()} disabled={releasing}>
              {releasing ? "Releasing…" : "Save Handoff Notes & Release Lock"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

export function AdjusterQueuePage() {
  return <AdjusterClaimsQueue />;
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
