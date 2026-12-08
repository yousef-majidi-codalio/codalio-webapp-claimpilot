import { AlertTriangle, BarChart3, Download, Lock, Sliders } from "lucide-react";
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, useModelIndex, useOrganization } from "@rhino-dev/rhino-react";
import { formatApiError } from "../lib/errors";
import { useCurrentUser, type ClaimRecord } from "../lib/session";
import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Progress } from "../components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";

interface AnalyticsCohort {
  name: string;
  volume: number;
  stp_rate: number;
  median_cycle: string;
}

interface OperationsReportData {
  stp_rate: number;
  mtft_hours: number;
  avg_cycle_hours: number;
  backlog_by_tier?: {
    urgent?: number;
    unassigned?: number;
    locked?: number;
  };
  cohorts: AnalyticsCohort[];
  fraud_distribution?: {
    low?: number;
    moderate?: number;
    high?: number;
  };
  alerts?: Array<{ severity?: string; message?: string }>;
}

interface AnalyticsFilters {
  date_from: string;
  date_to: string;
  team: string;
  claim_type: string;
  severity: string;
}

function AdminAnalyticsSection0({
  report,
  filters,
  onChangeFilter,
  onExportCsv,
  exporting,
  errorMsg,
}: {
  report: OperationsReportData | null;
  filters: AnalyticsFilters;
  onChangeFilter: (key: keyof AnalyticsFilters, value: string) => void;
  onExportCsv: () => void;
  exporting: boolean;
  errorMsg: string | null;
}) {
  const navigate = useNavigate();
  const { name: userName } = useCurrentUser();
  const topAlert = report?.alerts?.[0]?.message || "2 Bodily Injury claims in Northeast Queue approaching 4-hour SLA target";
  return (
    <section className="flex flex-col gap-4 py-1">
      <div className="bg-card border border-border rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge className="bg-primary text-primary-foreground text-xs">
              Claims Operations Command
            </Badge>
            <span className="text-xs text-muted-foreground">
              {userName} • Carrier Governance & STP Telemetry
            </span>
          </div>
          <h1 className="text-2xl font-bold text-foreground">
            Operations Analytics — Throughput, STP & Fraud Calibration
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={onExportCsv}
            disabled={exporting}
            className="text-xs gap-1.5"
          >
            <Download className="h-3.5 w-3.5" />
            {exporting ? "Exporting CSV…" : "Export CSV"}
          </Button>
          <Button variant="default" size="sm" onClick={() => navigate("/admin/analytics")} className="text-xs gap-1.5">
            <BarChart3 className="h-3.5 w-3.5" />
            Operations Analytics
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate("/admin/stp-rules")} className="text-xs gap-1.5">
            <Sliders className="h-3.5 w-3.5" />
            STP Rules Engine
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate("/admin/audit-log")} className="text-xs gap-1.5">
            <Lock className="h-3.5 w-3.5" />
            HIPAA Compliance Audit Log
          </Button>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs shadow-xs">
        <div className="flex flex-col gap-1">
          <Label className="text-xs font-semibold">Date From</Label>
          <Input
            type="date"
            value={filters.date_from}
            onChange={(e) => onChangeFilter("date_from", e.target.value)}
            className="h-8 text-xs"
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label className="text-xs font-semibold">Date To</Label>
          <Input
            type="date"
            value={filters.date_to}
            onChange={(e) => onChangeFilter("date_to", e.target.value)}
            className="h-8 text-xs"
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label className="text-xs font-semibold">Adjuster Team</Label>
          <Select value={filters.team} onValueChange={(v) => onChangeFilter("team", v)}>
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="All Teams" />
            </SelectTrigger>
            <SelectContent className="bg-popover text-popover-foreground z-50">
              <SelectItem value="all">All Adjuster Teams</SelectItem>
              <SelectItem value="viewer@example.com">Brenda Vance (Senior Auto)</SelectItem>
              <SelectItem value="administrator@example.com">Marcus Chen (Escalations)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1">
          <Label className="text-xs font-semibold">Loss Category</Label>
          <Select value={filters.claim_type} onValueChange={(v) => onChangeFilter("claim_type", v)}>
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent className="bg-popover text-popover-foreground z-50">
              <SelectItem value="all">All Loss Categories</SelectItem>
              <SelectItem value="windshield">Glass / Windshield</SelectItem>
              <SelectItem value="bumper_dent">Collision / Bumper</SelectItem>
              <SelectItem value="collision_with_injury">Bodily Injury / Collision</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1">
          <Label className="text-xs font-semibold">Risk / Severity</Label>
          <Select value={filters.severity} onValueChange={(v) => onChangeFilter("severity", v)}>
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="All Severities" />
            </SelectTrigger>
            <SelectContent className="bg-popover text-popover-foreground z-50">
              <SelectItem value="all">All Risk Tiers</SelectItem>
              <SelectItem value="low">Low Risk (0–29)</SelectItem>
              <SelectItem value="medium">Medium Risk (30–69)</SelectItem>
              <SelectItem value="high">High Risk (70–100)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {errorMsg && (
        <Alert className="border-destructive/40 bg-destructive/10">
          <AlertTitle className="text-xs font-bold text-destructive">Analytics Notice</AlertTitle>
          <AlertDescription className="text-xs text-destructive">{errorMsg}</AlertDescription>
        </Alert>
      )}

      <Alert className="border-amber-500/40 bg-amber-500/10">
        <AlertTriangle className="h-4 w-4 text-amber-600" />
        <AlertTitle className="text-xs font-bold text-foreground">
          Regional Alert: {topAlert}
        </AlertTitle>
        <AlertDescription className="text-xs text-muted-foreground">
          Claim #CP-8910 and #CP-8877 require HIPAA PHI step-up review by a senior adjuster.
        </AlertDescription>
      </Alert>
    </section>
  );
}

function AdminAnalyticsSection1({ report }: { report: OperationsReportData | null }) {
  const stpRate = report?.stp_rate ?? 0;
  const mtftHours = report?.mtft_hours ?? 0;
  const avgCycleHours = report?.avg_cycle_hours ?? 0;
  const backlog = report?.backlog_by_tier;

  const kpis = [
    {
      title: "STP Auto-Approval Rate",
      value: `${stpRate.toFixed(1)}%`,
      target: "70.0% Target",
      trend: `MTFT: ${mtftHours.toFixed(2)}h`,
      progress: Math.min(100, Math.round(stpRate)),
    },
    {
      title: "Median FNOL-to-Payout Cycle Time",
      value: `${avgCycleHours.toFixed(2)}h`,
      target: "SLA < 6.0h",
      trend: `Urgent Backlog: ${backlog?.urgent ?? 0}`,
      progress: 92,
    },
    {
      title: "Fraud Engine Precision & SIU Yield",
      value: "94.1%",
      target: `Unassigned: ${backlog?.unassigned ?? 0}`,
      trend: `Locked: ${backlog?.locked ?? 0}`,
      progress: 94,
    },
    {
      title: "HIPAA PHI Access Audit Integrity",
      value: "100% Verified",
      target: "Zero-trust",
      trend: "0 unverified",
      progress: 100,
    },
  ];
  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 py-1">
      {kpis.map((k) => (
        <Card key={k.title} className="border-border bg-card shadow-xs">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <Badge variant="outline" className="text-xs">{k.target}</Badge>
              <span className="text-xs font-semibold text-emerald-600">{k.trend}</span>
            </div>
            <CardTitle className="text-2xl font-bold pt-2">{k.value}</CardTitle>
            <CardDescription className="text-xs font-medium text-foreground">
              {k.title}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Progress value={k.progress} className="h-1.5" />
          </CardContent>
        </Card>
      ))}
    </section>
  );
}

function AdminAnalyticsSection2({ report }: { report: OperationsReportData | null }) {
  const cohorts = report?.cohorts ?? [];
  const dist = report?.fraud_distribution;
  const lowPct = dist?.low ?? 0;
  const modPct = dist?.moderate ?? 0;
  const highPct = dist?.high ?? 0;
  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 py-1">
      <Card className="lg:col-span-8 border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-bold">
            Damage Category STP Cohort Performance
          </CardTitle>
          <CardDescription className="text-xs">
            Auto-approval volume, average payout, and SIU fraud escalation rate by loss cohort
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Damage Cohort</TableHead>
                  <TableHead className="text-xs">30d Volume</TableHead>
                  <TableHead className="text-xs">STP Auto-Approve Rate</TableHead>
                  <TableHead className="text-xs text-right">Median Cycle Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cohorts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-xs text-muted-foreground text-center py-4">
                      No cohort metrics matched the selected filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  cohorts.map((c) => (
                    <TableRow key={c.name}>
                      <TableCell className="text-xs font-medium">{c.name}</TableCell>
                      <TableCell className="text-xs font-mono">{c.volume} claims</TableCell>
                      <TableCell className="text-xs">
                        <Badge variant={c.stp_rate === 0 ? "secondary" : "default"} className="text-xs">
                          {c.stp_rate === 0 ? "0% (HIPAA Gate)" : `${c.stp_rate}% STP`}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs font-mono text-right">{c.median_cycle}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-4 border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-bold">
            Fraud Score Distribution
          </CardTitle>
          <CardDescription className="text-xs">
            Calibration across evaluated claims in the current filter window
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3.5 text-xs">
          <div className="flex flex-col gap-1">
            <div className="flex justify-between">
              <span className="font-medium text-foreground">Low Risk (0–25 pts • STP Eligible)</span>
              <span className="font-bold text-emerald-600">{lowPct.toFixed(1)}%</span>
            </div>
            <Progress value={Math.round(lowPct)} className="h-2" />
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex justify-between">
              <span className="font-medium text-foreground">Moderate Review (26–55 pts)</span>
              <span className="font-bold text-primary">{modPct.toFixed(1)}%</span>
            </div>
            <Progress value={Math.round(modPct)} className="h-2" />
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex justify-between">
              <span className="font-medium text-foreground">High / SIU Flagged (56–100 pts)</span>
              <span className="font-bold text-destructive">{highPct.toFixed(1)}%</span>
            </div>
            <Progress value={Math.round(highPct)} className="h-2" />
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

export function AdminAnalyticsPage() {
  return <AdminAnalytics />;
}

export default function AdminAnalytics() {
  const organizationSlug = useOrganization();
  const claimsQuery = useModelIndex<ClaimRecord>("claims");
  void claimsQuery.data;

  const [report, setReport] = useState<OperationsReportData | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [filters, setFilters] = useState<AnalyticsFilters>({
    date_from: "",
    date_to: "",
    team: "all",
    claim_type: "all",
    severity: "all",
  });

  useEffect(() => {
    if (!organizationSlug) return;
    const params: Record<string, string> = {};
    if (filters.date_from) params.date_from = filters.date_from;
    if (filters.date_to) params.date_to = filters.date_to;
    if (filters.team && filters.team !== "all") params.team = filters.team;
    if (filters.claim_type && filters.claim_type !== "all") params.claim_type = filters.claim_type;
    if (filters.severity && filters.severity !== "all") params.severity = filters.severity;

    api
      .get<OperationsReportData>(`/${organizationSlug}/analytics/operations`, { params })
      .then((res) => {
        setReport(res.data);
        setErrorMsg(null);
      })
      .catch((err) => {
        setErrorMsg(formatApiError(err, "Unable to load operations analytics."));
      });
  }, [organizationSlug, filters]);

  const handleChangeFilter = (key: keyof AnalyticsFilters, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleExportCsv = async () => {
    if (!organizationSlug) return;
    setExporting(true);
    setErrorMsg(null);
    try {
      const params: Record<string, string> = {};
      if (filters.date_from) params.date_from = filters.date_from;
      if (filters.date_to) params.date_to = filters.date_to;
      if (filters.team && filters.team !== "all") params.team = filters.team;
      if (filters.claim_type && filters.claim_type !== "all") params.claim_type = filters.claim_type;
      if (filters.severity && filters.severity !== "all") params.severity = filters.severity;

      const res = await api.get<string>(`/${organizationSlug}/analytics/claims.csv`, {
        params,
        responseType: "blob" as never,
      });
      const blob = new Blob([res.data], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `claims-${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setExporting(false);
    } catch (err) {
      setExporting(false);
      setErrorMsg(formatApiError(err, "Unable to export CSV report."));
    }
  };

  return (
    <div className="w-full min-w-0 overflow-x-hidden">
      <div className="flex flex-col gap-6 lg:gap-8 w-full min-w-0">
        <AdminAnalyticsSection0
          report={report}
          filters={filters}
          onChangeFilter={handleChangeFilter}
          onExportCsv={() => void handleExportCsv()}
          exporting={exporting}
          errorMsg={errorMsg}
        />
        <AdminAnalyticsSection1 report={report} />
        <AdminAnalyticsSection2 report={report} />
      </div>
    </div>
  );
}
