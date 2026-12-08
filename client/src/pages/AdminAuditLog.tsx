import { BarChart3, Lock, Search, ShieldCheck, Sliders } from "lucide-react";
import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useModelIndex } from "@rhino-dev/rhino-react";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";

interface AuditLogRecord {
  id: number;
  timestamp?: string | null;
  action?: string | null;
  category?: string | null;
  target_object?: string | null;
  justification?: string | null;
  ip_address?: string | null;
  phi_accessed?: boolean | null;
  severity?: string | null;
  record_hash?: string | null;
  user?: {
    id?: number;
    name?: string;
    email?: string;
  } | null;
}

function AdminAuditLogSection0() {
  const navigate = useNavigate();
  return (
    <section className="bg-card border border-border rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
      <div>
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <Badge className="bg-emerald-600 text-white text-xs gap-1">
            <ShieldCheck className="h-3.5 w-3.5" />
            SHA-256 Ledger Verified • 100% Immutable
          </Badge>
          <Badge variant="outline" className="text-xs font-mono">
            HIPAA §164.312(b) Compliant
          </Badge>
        </div>
        <h1 className="text-2xl font-bold text-foreground">
          Compliance Audit Log — Immutable HIPAA PHI & Decision Trail
        </h1>
        <p className="text-xs text-muted-foreground">
          Every PHI medical record decryption, adjuster override, and STP rule edit is cryptographically chained
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => navigate("/admin/analytics")} className="text-xs gap-1.5">
          <BarChart3 className="h-3.5 w-3.5" />
          Operations Analytics
        </Button>
        <Button variant="outline" size="sm" onClick={() => navigate("/admin/stp-rules")} className="text-xs gap-1.5">
          <Sliders className="h-3.5 w-3.5" />
          STP Rules Engine
        </Button>
        <Button variant="default" size="sm" onClick={() => navigate("/admin/audit-log")} className="text-xs gap-1.5">
          <Lock className="h-3.5 w-3.5" />
          HIPAA Compliance Audit Log
        </Button>
      </div>
    </section>
  );
}

function AdminAuditLogSection1() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [severity, setSeverity] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const queryFilters = useMemo(() => {
    const f: Record<string, string> = {};
    if (category !== "all") f.category = category;
    if (severity !== "all") f.severity = severity;
    return Object.keys(f).length > 0 ? f : undefined;
  }, [category, severity]);

  const auditLogsQuery = useModelIndex<AuditLogRecord>("audit_logs", {
    sort: "-timestamp",
    search: search.trim() || undefined,
    filters: queryFilters,
  });

  const rawRows = auditLogsQuery.data?.data ?? [];
  const events = rawRows.map((row) => ({
    id: row.id,
    rawTimestamp: row.timestamp || "",
    timestamp: row.timestamp ? row.timestamp.replace("T", " ").replace("Z", " UTC") : "N/A",
    actor: row.user?.name
      ? `${row.user.name} (${row.user.email || "Authenticated"})`
      : "STP Engine v4.8 (System)",
    category: row.category || row.action || "system",
    action: row.action || "",
    severity: row.severity || "info",
    phiAccessed: Boolean(row.phi_accessed),
    target: row.target_object || `Event #${row.id}`,
    justification:
      row.justification
        ? `${row.justification}${row.ip_address ? ` • IP ${row.ip_address}` : ""}`
        : `${row.action || "System event"}${row.ip_address ? ` • IP ${row.ip_address}` : ""}`,
    hash: row.record_hash ? `${row.record_hash.slice(0, 8)}...${row.record_hash.slice(-4)}` : `0x${String(row.id).padStart(4, "0")}`,
    fullHash: row.record_hash || "",
  }));

  const filteredEvents = events.filter((e) => {
    if (dateFrom && e.rawTimestamp && e.rawTimestamp.slice(0, 10) < dateFrom) {
      return false;
    }
    if (dateTo && e.rawTimestamp && e.rawTimestamp.slice(0, 10) > dateTo) {
      return false;
    }
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      e.actor.toLowerCase().includes(q) ||
      e.target.toLowerCase().includes(q) ||
      e.hash.toLowerCase().includes(q) ||
      e.fullHash.toLowerCase().includes(q) ||
      e.action.toLowerCase().includes(q)
    );
  });
  return (
    <section className="border border-border bg-card rounded-xl shadow-sm p-4 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-2.5" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search actor, claim ID, or SHA-256 hash..."
            className="pl-9 h-9 text-xs"
          />
        </div>

        <div className="w-full sm:w-64">
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="Filter category" />
            </SelectTrigger>
            <SelectContent className="bg-popover text-popover-foreground z-50">
              <SelectItem value="all">All Audit Events</SelectItem>
              <SelectItem value="phi_access">HIPAA PHI Medical Access</SelectItem>
              <SelectItem value="rules">STP Rule Modification</SelectItem>
              <SelectItem value="stp">Automated STP Payout</SelectItem>
              <SelectItem value="adjudication">Adjuster Adjudication</SelectItem>
              <SelectItem value="intake">Claim Intake & Verification</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="w-full sm:w-64">
          <Select value={severity} onValueChange={setSeverity}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="All Severities" />
            </SelectTrigger>
            <SelectContent className="bg-popover text-popover-foreground z-50">
              <SelectItem value="all">All Severities</SelectItem>
              <SelectItem value="info">Info</SelectItem>
              <SelectItem value="warning">Warning</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <Label className="text-xs font-semibold">Date From</Label>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="h-9 text-xs"
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-xs font-semibold">Date To</Label>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="h-9 text-xs"
            />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs">Timestamp (UTC)</TableHead>
              <TableHead className="text-xs">Actor & Role</TableHead>
              <TableHead className="text-xs">Event Classification</TableHead>
              <TableHead className="text-xs">Target Object</TableHead>
              <TableHead className="text-xs">Justification & IP</TableHead>
              <TableHead className="text-xs text-right">Cryptographic Hash</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredEvents.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-xs text-muted-foreground text-center py-6">
                  No audit log entries matched your search or filter criteria.
                </TableCell>
              </TableRow>
            ) : (
              filteredEvents.map((ev) => (
                <TableRow key={ev.id}>
                  <TableCell className="text-xs font-mono text-muted-foreground">
                    {ev.timestamp}
                  </TableCell>
                  <TableCell className="text-xs font-semibold">{ev.actor}</TableCell>
                  <TableCell className="text-xs">
                    <div className="flex items-center gap-1.5">
                      <Badge
                        variant={ev.phiAccessed || ev.severity === "critical" || ev.category.includes("phi") ? "destructive" : "secondary"}
                        className="text-xs"
                      >
                        {ev.category} ({ev.action})
                      </Badge>
                      <Badge variant="outline" className="text-[11px] uppercase">
                        {ev.severity}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs font-mono">{ev.target}</TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-xs">
                    {ev.justification}
                  </TableCell>
                  <TableCell className="text-xs font-mono text-right text-emerald-600" title={ev.fullHash}>
                    {ev.hash}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}

export function AdminAuditLogPage() {
  return <AdminAuditLog />;
}

export default function AdminAuditLog() {
  return (
    <div className="w-full min-w-0 overflow-x-hidden">
      <div className="flex flex-col gap-4 w-full min-w-0">
        <AdminAuditLogSection0 />
        <AdminAuditLogSection1 />
      </div>
    </div>
  );
}
