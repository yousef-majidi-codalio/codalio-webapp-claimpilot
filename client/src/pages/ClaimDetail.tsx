import { ArrowRight, Camera, CheckCircle2, Clock, CreditCard, FileText, MapPin, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useModelIndex } from "@rhino-dev/rhino-react";
import { useResolvedClaim, formatCurrency } from "../lib/session";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";

interface LineItemRow {
  id: number;
  claim_id?: number | null;
  category?: string | null;
  description?: string | null;
  part_number?: string | null;
  quantity_label?: string | null;
  labor_hours?: number | string | null;
  labor_rate?: number | string | null;
  amount?: number | string | null;
}

interface DocumentRow {
  id: number;
  claim_id?: number | null;
  document_type?: string | null;
  file_name?: string | null;
  file_url?: string | null;
  mime_type?: string | null;
  extraction_status?: string | null;
}

interface SettlementRow {
  id: number;
  claim_id?: number | null;
  approved_amount?: number | string | null;
  deductible_applied?: number | string | null;
  net_payout?: number | string | null;
  payment_method?: string | null;
  payment_status?: string | null;
  disbursement_reference?: string | null;
}

interface AuditLogRow {
  id: number;
  action?: string | null;
  category?: string | null;
  justification?: string | null;
  severity?: string | null;
  timestamp?: string | null;
}

function ClaimDetailSection0() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { claim, claimId: numericId, claimNumber } = useResolvedClaim(id);
  const routeTargetId = numericId || id || "1";
  const shopName = claim?.repair_shop?.name || "Metro Collision & EV Certified Center";
  const shopCode = claim?.repair_shop?.partner_code || "RS-104";
  const deductible = formatCurrency(claim?.deductible_amount ?? 500);
  return (
    <section className="bg-card border border-border rounded-xl p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 shadow-sm w-full">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="bg-emerald-600 text-white text-xs gap-1">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {claim?.status_label || claim?.status || "STP Auto-Approved & Disbursed"}
          </Badge>
          <Badge variant="outline" className="text-xs font-mono">
            Claim #{claimNumber}
          </Badge>
          <Badge variant="secondary" className="text-xs">
            {claim?.vehicle_description || "2023 Honda CR-V Hybrid"} • VIN {claim?.vehicle_vin || "5J6RW2H89PL019284"}
          </Badge>
        </div>

        <h1 className="text-xl sm:text-2xl font-bold text-foreground">
          {claim?.incident_type || claim?.claim_type || "Rear-End Bumper Impact"} — Extracted Dossier & Repair Dispatch
        </h1>

        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-1">
          <span className="flex items-center gap-1.5">
            <Wrench className="h-3.5 w-3.5 text-primary" />
            Partner Facility: <strong className="text-foreground">{shopName} (#{shopCode})</strong>
          </span>
          <span className="flex items-center gap-1.5">
            <CreditCard className="h-3.5 w-3.5 text-emerald-600" />
            Deductible Status: <strong className="text-foreground">{deductible} Paid (Card on File)</strong>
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
          onClick={() => navigate(`/claims/${routeTargetId}/status`)}
          className="text-xs gap-1.5"
        >
          <Sparkles className="h-3.5 w-3.5" />
          STP Pipeline Log
        </Button>
        <Button
          size="sm"
          onClick={() => navigate(`/claims/${routeTargetId}/approved`)}
          className="text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
        >
          Settlement Receipt
          <ArrowRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </section>
  );
}

const FALLBACK_PHOTO_URLS = [
  "/images/ui-prototype/841465.jpg",
  "/images/ui-prototype/63930.jpg",
  "/images/ui-prototype/2705402.jpg",
  "/images/ui-prototype/1957037.jpg",
];

function ClaimDetailSection1() {
  const { id } = useParams();
  const { claim, claimId: numericId } = useResolvedClaim(id);
  const [activeTab, setActiveTab] = useState("line_items");

  const lineItemsQuery = useModelIndex<LineItemRow>(
    "claim_line_items",
    numericId ? { filters: { claim_id: numericId } } : undefined
  );
  const documentsQuery = useModelIndex<DocumentRow>(
    "claim_documents",
    numericId ? { filters: { claim_id: numericId } } : undefined
  );
  const settlementsQuery = useModelIndex<SettlementRow>(
    "settlements",
    numericId ? { filters: { claim_id: numericId } } : undefined
  );
  const auditLogsQuery = useModelIndex<AuditLogRow>(
    "audit_logs",
    numericId ? { filters: { claim_id: numericId } } : undefined
  );

  const lineItems = lineItemsQuery.data?.data ?? [];
  const documents = documentsQuery.data?.data ?? [];
  const settlement = settlementsQuery.data?.data?.[0];
  const auditLogs = auditLogsQuery.data?.data ?? [];

  const grossEstimate = Number(
    settlement?.approved_amount ?? claim?.approved_settlement_amount ?? claim?.total_claimed_amount ?? 1420
  );
  const deductible = Number(
    settlement?.deductible_applied ?? claim?.deductible_amount ?? 500
  );
  const netDisbursed = Number(
    settlement?.net_payout ?? Math.max(0, grossEstimate - deductible)
  );
  const shopName = claim?.repair_shop?.name || "Metro Collision & EV Certified Center";
  const fraudScore = claim?.fraud_score ?? 12;

  const evidencePhotos = documents.map((doc, idx) => ({
    id: doc.id,
    title: doc.file_name || doc.document_type || `Evidence Document #${doc.id}`,
    meta: `${doc.document_type || "document"} • ${doc.extraction_status || "verified"}`,
    url:
      doc.file_url && doc.file_url.startsWith("/images/")
        ? doc.file_url
        : FALLBACK_PHOTO_URLS[idx % FALLBACK_PHOTO_URLS.length],
  }));
  return (
    <section className="w-full">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full flex flex-col gap-4">
        <TabsList className="flex flex-wrap h-auto gap-1 bg-muted/60 p-1 justify-start">
          <TabsTrigger value="line_items" className="text-xs gap-1.5">
            <FileText className="h-3.5 w-3.5" />
            Extracted Repair Line Items ({lineItems.length})
          </TabsTrigger>
          <TabsTrigger value="dispatch" className="text-xs gap-1.5">
            <Wrench className="h-3.5 w-3.5" />
            Certified Repair Shop & Dispatch Tracking
          </TabsTrigger>
          <TabsTrigger value="photos" className="text-xs gap-1.5">
            <Camera className="h-3.5 w-3.5" />
            Uploaded Damage Photos ({evidencePhotos.length})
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
                <Badge className="bg-emerald-600 text-white text-xs">Total Estimate: {formatCurrency(grossEstimate)}</Badge>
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
                    {lineItems.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-xs text-muted-foreground text-center py-4">
                          No repair line items found for this claim.
                        </TableCell>
                      </TableRow>
                    ) : (
                      lineItems.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="text-xs"><Badge variant="secondary">{item.category}</Badge></TableCell>
                          <TableCell className="text-xs font-medium">
                            {item.description}{item.part_number ? ` (#${item.part_number})` : ""}
                          </TableCell>
                          <TableCell className="text-xs font-mono">
                            {item.quantity_label || (item.labor_hours ? `${item.labor_hours} hrs @ $${item.labor_rate ?? 0}/hr` : "1.0 unit")}
                          </TableCell>
                          <TableCell className="text-xs text-right font-mono font-semibold">{formatCurrency(item.amount)}</TableCell>
                        </TableRow>
                      ))
                    )}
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
                {shopName} • 1240 Harrison St, San Francisco, CA 94103 • (415) 555-0192
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 flex flex-col gap-1.5">
                <span className="font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" />
                  1. RTP Settlement Received
                </span>
                <p className="text-muted-foreground">
                  {formatCurrency(netDisbursed)} net carrier disbursement cleared via RTP (#{settlement?.disbursement_reference || "RTP-44109"}).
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
          {evidencePhotos.length === 0 ? (
            <Card className="border-border bg-card shadow-sm p-6 text-center text-xs text-muted-foreground">
              No uploaded documents or photos found for this claim.
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {evidencePhotos.map((p) => (
                <Card key={p.id} className="overflow-hidden border-border bg-card shadow-sm">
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
          )}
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
                <p className="text-xl font-bold font-mono mt-1">{formatCurrency(grossEstimate)}</p>
              </div>
              <div className="rounded-lg border border-border p-4">
                <p className="text-muted-foreground">Policyholder Deductible Charged ({settlement?.payment_method || "Visa •••• 4821"})</p>
                <p className="text-xl font-bold font-mono text-amber-600 mt-1">- {formatCurrency(deductible)}</p>
              </div>
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4">
                <p className="text-emerald-700 dark:text-emerald-300 font-semibold">Net Disbursed to {shopName}</p>
                <p className="text-xl font-bold font-mono text-emerald-700 dark:text-emerald-300 mt-1">{formatCurrency(netDisbursed)}</p>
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
                <Badge className="bg-emerald-600 text-white">Score: {fraudScore}/100 ({(claim?.risk_tier || "low").toUpperCase()} Risk)</Badge>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <span><strong>STP Rule Engine (#STP-101)</strong> verified estimate ({formatCurrency(grossEstimate)} &lt; $2,000.00) & evaluated claim</span>
                <Badge variant="outline">4.2s Total Cycle Time</Badge>
              </div>
              {auditLogs.map((log) => (
                <div key={log.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                  <span><strong>{log.action}</strong> — {log.justification || log.category}</span>
                  <Badge variant="outline">{log.timestamp}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </section>
  );
}

export function ClaimDetailPage() {
  return <ClaimDetail />;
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
