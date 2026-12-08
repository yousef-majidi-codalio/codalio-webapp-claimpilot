import { BarChart3, CheckCircle2, Lock, Save, ShieldAlert, Sliders, Sparkles } from "lucide-react";
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Separator } from "../components/ui/separator";
import { Switch } from "../components/ui/switch";

function AdminStpRulesSection0() {
  const navigate = useNavigate();
  return (
    <section className="flex flex-col gap-4 py-1">
      <div className="bg-card border border-border rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge className="bg-primary text-primary-foreground text-xs">
              STP Rule Engine v4.8
            </Badge>
            <span className="text-xs text-muted-foreground">
              Dual-Control Governance • Marcus Chen
            </span>
          </div>
          <h1 className="text-2xl font-bold text-foreground">
            Straight-Through Processing (STP) Rules & Thresholds
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate("/admin/analytics")} className="text-xs gap-1.5">
            <BarChart3 className="h-3.5 w-3.5" />
            Operations Analytics
          </Button>
          <Button variant="default" size="sm" onClick={() => navigate("/admin/stp-rules")} className="text-xs gap-1.5">
            <Sliders className="h-3.5 w-3.5" />
            STP Rules Engine
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate("/admin/audit-log")} className="text-xs gap-1.5">
            <Lock className="h-3.5 w-3.5" />
            HIPAA Compliance Audit Log
          </Button>
        </div>
      </div>

      <Alert className="border-primary/40 bg-card">
        <ShieldAlert className="h-4 w-4 text-primary" />
        <AlertTitle className="text-xs font-bold text-foreground">
          Dual-Control Governance Active
        </AlertTitle>
        <AlertDescription className="text-xs text-muted-foreground">
          Modifying STP dollar caps above $2,500 or relaxing fraud score thresholds requires secondary manager sign-off and generates an immutable compliance audit entry.
        </AlertDescription>
      </Alert>
    </section>
  );
}

function AdminStpRulesSection1() {
  const [savedNotice, setSavedNotice] = useState("");
  const [rules, setRules] = useState([
    {
      ruleCode: "STP-101",
      name: "Express Windshield & Glass Replacement",
      active: true,
      maxClaimAmount: 1200,
      maxFraudScore: 28,
    },
    {
      ruleCode: "STP-102",
      name: "Minor Bumper & Paint Scratch Fast-Track",
      active: true,
      maxClaimAmount: 2000,
      maxFraudScore: 25,
    },
    {
      ruleCode: "STP-103",
      name: "Comprehensive Weather / Hail Minor Dent",
      active: false,
      maxClaimAmount: 2500,
      maxFraudScore: 20,
    },
  ]);

  const toggleRule = (code: string) => {
    setRules((prev) =>
      prev.map((r) => (r.ruleCode === code ? { ...r, active: !r.active } : r))
    );
  };

  const updateCap = (code: string, val: number) => {
    setRules((prev) =>
      prev.map((r) => (r.ruleCode === code ? { ...r, maxClaimAmount: val } : r))
    );
  };

  const updateFraud = (code: string, val: number) => {
    setRules((prev) =>
      prev.map((r) => (r.ruleCode === code ? { ...r, maxFraudScore: val } : r))
    );
  };

  const activeCount = rules.filter((r) => r.active).length;
  const totalCap = rules.reduce((acc, r) => acc + (r.active ? r.maxClaimAmount : 0), 0);
  const projectedStp = Math.min(82, Math.max(40, Math.round(48 + totalCap / 160)));
  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start py-1">
      <div className="lg:col-span-8 flex flex-col gap-4">
        {rules.map((r) => (
          <Card key={r.ruleCode} className="border-border bg-card shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="font-mono text-xs">
                    {r.ruleCode}
                  </Badge>
                  <CardTitle className="text-base font-bold">{r.name}</CardTitle>
                </div>
                <div className="flex items-center gap-2">
                  <Label htmlFor={`switch-${r.ruleCode}`} className="text-xs font-medium">
                    {r.active ? "Active in Production" : "Staged / Disabled"}
                  </Label>
                  <Switch
                    id={`switch-${r.ruleCode}`}
                    checked={r.active}
                    onCheckedChange={() => toggleRule(r.ruleCode)}
                  />
                </div>
              </div>
            </CardHeader>

            <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs text-muted-foreground">Max Auto-Approve Dollar Cap ($)</Label>
                <Input
                  type="number"
                  value={r.maxClaimAmount}
                  onChange={(e) => updateCap(r.ruleCode, Number(e.target.value))}
                  className="h-9 font-mono text-xs"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs text-muted-foreground">Max Composite Fraud Score (/100)</Label>
                <Input
                  type="number"
                  value={r.maxFraudScore}
                  onChange={(e) => updateFraud(r.ruleCode, Number(e.target.value))}
                  className="h-9 font-mono text-xs"
                />
              </div>
              <div className="rounded-lg border border-border bg-muted/30 p-2.5 flex flex-col justify-center">
                <span className="text-muted-foreground">Bodily Injury PHI Gate</span>
                <span className="font-semibold text-foreground mt-0.5">
                  Mandatory Manual Escalation
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="lg:col-span-4 border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <CardTitle className="text-base font-bold">Live Backtest Impact Simulator</CardTitle>
          </div>
          <CardDescription className="text-xs">
            Simulated against last 1,000 closed claims using your current rule thresholds
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-xs">
          <div className="rounded-lg border border-border bg-muted/30 p-3 flex justify-between items-center">
            <span className="text-muted-foreground">Projected STP Rate:</span>
            <span className="text-lg font-bold text-emerald-600">{projectedStp}%</span>
          </div>
          <div className="rounded-lg border border-border bg-muted/30 p-3 flex justify-between items-center">
            <span className="text-muted-foreground">Active Rules:</span>
            <span className="font-bold text-foreground">{activeCount} of {rules.length}</span>
          </div>
          {savedNotice && (
            <p className="text-emerald-600 font-semibold flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" />
              {savedNotice}
            </p>
          )}
        </CardContent>
        <CardFooter>
          <Button
            size="sm"
            onClick={() => setSavedNotice("Rule revision #REV-409 committed to SHA-256 audit log.")}
            className="w-full gap-1.5 text-xs font-semibold"
          >
            <Save className="h-3.5 w-3.5" />
            Commit Rules & Log Audit Entry
          </Button>
        </CardFooter>
      </Card>
    </section>
  );
}

export default function AdminStpRules() {
  return (
    <div className="w-full min-w-0 overflow-x-hidden">
      <div className="flex flex-col gap-4 w-full min-w-0">
        <AdminStpRulesSection0 />
        <AdminStpRulesSection1 />
      </div>
    </div>
  );
}
