import { BarChart3, Lock, Search, ShieldCheck, Sliders } from "lucide-react";
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";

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

  const events = [
    {
      timestamp: "2025-05-12 18:14:09 UTC",
      actor: "Brenda Vance (Senior Adjuster)",
      category: "HIPAA PHI Medical Access",
      target: "Claim #CP-8910 (PHI Vault)",
      justification: "Verify ER ICD-10 S13.4XXA billing against MedPay sub-limit • MFA #849201",
      hash: "0x9f8c...41a2",
    },
    {
      timestamp: "2025-05-12 14:20:00 UTC",
      actor: "STP Engine v4.8 (System)",
      category: "Automated STP Payout",
      target: "Claim #CP-9042 ($920.00 Net)",
      justification: "Rule #STP-101 passed: Estimate $1,420 < $2,000 cap, Fraud 12/100",
      hash: "0x4b21...88e0",
    },
    {
      timestamp: "2025-05-12 11:05:42 UTC",
      actor: "Marcus Chen (Ops Manager)",
      category: "STP Rule Modification",
      target: "Rule #STP-102 (Bumper Cap)",
      justification: "Calibrated max fraud score threshold to 25/100 • Dual-Control Approved",
      hash: "0x7e19...c309",
    },
    {
      timestamp: "2025-05-11 22:41:18 UTC",
      actor: "Brenda Vance (Senior Adjuster)",
      category: "HIPAA PHI Medical Access",
      target: "Claim #CP-8877 (PHI Vault)",
      justification: "Review physical therapy receipt for Subaru Outback collision",
      hash: "0x3a04...11f7",
    },
  ];

  const filteredEvents = events.filter((e) => {
    const matchesCat = category === "all" || e.category === category;
    const matchesSearch =
      e.actor.toLowerCase().includes(search.toLowerCase()) ||
      e.target.toLowerCase().includes(search.toLowerCase()) ||
      e.hash.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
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
              <SelectItem value="HIPAA PHI Medical Access">HIPAA PHI Medical Access</SelectItem>
              <SelectItem value="STP Rule Modification">STP Rule Modification</SelectItem>
              <SelectItem value="Automated STP Payout">Automated STP Payout</SelectItem>
            </SelectContent>
          </Select>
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
            {filteredEvents.map((ev) => (
              <TableRow key={ev.hash}>
                <TableCell className="text-xs font-mono text-muted-foreground">
                  {ev.timestamp}
                </TableCell>
                <TableCell className="text-xs font-semibold">{ev.actor}</TableCell>
                <TableCell className="text-xs">
                  <Badge
                    variant={ev.category.includes("HIPAA") ? "destructive" : "secondary"}
                    className="text-xs"
                  >
                    {ev.category}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs font-mono">{ev.target}</TableCell>
                <TableCell className="text-xs text-muted-foreground max-w-xs">
                  {ev.justification}
                </TableCell>
                <TableCell className="text-xs font-mono text-right text-emerald-600">
                  {ev.hash}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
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
