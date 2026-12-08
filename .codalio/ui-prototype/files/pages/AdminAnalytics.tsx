import { AlertTriangle, BarChart3, Lock, Sliders } from "lucide-react";
import React from "react";
import { useNavigate } from "react-router-dom";
import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Progress } from "../components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";

function AdminAnalyticsSection0() {
  const navigate = useNavigate();
  return (
    <section className="flex flex-col gap-4 py-1">
      <div className="bg-card border border-border rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge className="bg-primary text-primary-foreground text-xs">
              Claims Operations Command
            </Badge>
            <span className="text-xs text-muted-foreground">
              Marcus Chen • Carrier Governance & STP Telemetry
            </span>
          </div>
          <h1 className="text-2xl font-bold text-foreground">
            Operations Analytics — Throughput, STP & Fraud Calibration
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

      <Alert className="border-amber-500/40 bg-amber-500/10">
        <AlertTriangle className="h-4 w-4 text-amber-600" />
        <AlertTitle className="text-xs font-bold text-foreground">
          Regional Alert: 2 Bodily Injury claims in Northeast Queue approaching 4-hour SLA target
        </AlertTitle>
        <AlertDescription className="text-xs text-muted-foreground">
          Claim #CP-8910 and #CP-8877 require HIPAA PHI step-up review by a senior adjuster.
        </AlertDescription>
      </Alert>
    </section>
  );
}

function AdminAnalyticsSection1() {
  const kpis = [
    {
      title: "STP Auto-Approval Rate",
      value: "68.4%",
      target: "70.0% Target",
      trend: "+5.2% vs 30d",
      progress: 68,
    },
    {
      title: "Median FNOL-to-Payout Cycle Time",
      value: "4m 12s (STP)",
      target: "SLA < 6.0h",
      trend: "-41% cycle time",
      progress: 92,
    },
    {
      title: "Fraud Engine Precision & SIU Yield",
      value: "94.1%",
      target: "False pos < 4%",
      trend: "$412K saved MTD",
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

function AdminAnalyticsSection2() {
  const cohorts = [
    {
      name: "Windshield & Glass (< $1,000)",
      volume: "1,480 claims",
      stpRate: "91.4% STP",
      cycle: "2m 08s",
    },
    {
      name: "Rear/Front Bumper Fascia (< $2,000)",
      volume: "1,890 claims",
      stpRate: "76.8% STP",
      cycle: "3m 44s",
    },
    {
      name: "Multi-Panel Collision ($2,000 - $7,500)",
      volume: "620 claims",
      stpRate: "12.0% Supplement STP",
      cycle: "2h 14m",
    },
    {
      name: "Bodily Injury & Medical PHI (Manual Mandatory)",
      volume: "220 claims",
      stpRate: "0% (HIPAA Gate)",
      cycle: "3h 48m",
    },
  ];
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
                {cohorts.map((c) => (
                  <TableRow key={c.name}>
                    <TableCell className="text-xs font-medium">{c.name}</TableCell>
                    <TableCell className="text-xs font-mono">{c.volume}</TableCell>
                    <TableCell className="text-xs">
                      <Badge variant={c.stpRate === "0% (HIPAA Gate)" ? "secondary" : "default"} className="text-xs">
                        {c.stpRate}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs font-mono text-right">{c.cycle}</TableCell>
                  </TableRow>
                ))}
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
            Calibration across 4,210 evaluated claims this month
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3.5 text-xs">
          <div className="flex flex-col gap-1">
            <div className="flex justify-between">
              <span className="font-medium text-foreground">Low Risk (0–25 pts • STP Eligible)</span>
              <span className="font-bold text-emerald-600">71.2%</span>
            </div>
            <Progress value={71} className="h-2" />
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex justify-between">
              <span className="font-medium text-foreground">Moderate Review (26–55 pts)</span>
              <span className="font-bold text-primary">21.4%</span>
            </div>
            <Progress value={21} className="h-2" />
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex justify-between">
              <span className="font-medium text-foreground">High / SIU Flagged (56–100 pts)</span>
              <span className="font-bold text-destructive">7.4%</span>
            </div>
            <Progress value={8} className="h-2" />
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

export default function AdminAnalytics() {
  return (
    <div className="w-full min-w-0 overflow-x-hidden">
      <div className="flex flex-col gap-6 lg:gap-8 w-full min-w-0">
        <AdminAnalyticsSection0 />
        <AdminAnalyticsSection1 />
        <AdminAnalyticsSection2 />
      </div>
    </div>
  );
}
