import { Link } from "react-router-dom";
import { ShieldCheck, Lock, FileCheck2, PhoneCall } from "lucide-react";
import { Badge } from "./ui/badge";
import { Separator } from "./ui/separator";

export default function Footer() {
  return (
    <footer className="border-t border-border bg-card text-card-foreground mt-12">
    <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
    <div className="flex flex-col gap-2.5 md:col-span-2">
    <div className="flex items-center gap-2">
    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold">
    CP
    </div>
    <span className="font-heading text-lg font-bold text-foreground">ClaimPilot</span>
    <Badge variant="outline" className="text-xs">Enterprise P&C Core</Badge>
    </div>
    <p className="text-sm text-muted-foreground max-w-md">
    Empathetic roadside FNOL intake paired with straight-through processing (STP), line-item OCR repair diffing, and HIPAA-compliant adjudication.
    </p>
    <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-muted-foreground">
    <span className="inline-flex items-center gap-1.5">
    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
    SOC2 Type II Certified
    </span>
    <span className="inline-flex items-center gap-1.5">
    <Lock className="h-3.5 w-3.5 text-primary" />
    HIPAA Field-Level PHI Vault
    </span>
    <span className="inline-flex items-center gap-1.5">
    <PhoneCall className="h-3.5 w-3.5 text-primary" />
    24/7 Roadside: 1-800-555-ROAD
    </span>
    </div>
    </div>

    <div className="flex flex-col gap-2 text-sm">
    <p className="font-semibold text-foreground">Policyholder Flows</p>
    <Link to="/dashboard" className="text-muted-foreground hover:text-foreground transition-colors">
    Policyholder Dashboard
    </Link>
    <Link to="/claims/new" className="text-muted-foreground hover:text-foreground transition-colors">
    File New Claim (Step 1)
    </Link>
    <Link to="/claims/new/documents" className="text-muted-foreground hover:text-foreground transition-colors">
    Photo & OCR Upload (Step 2)
    </Link>
    <Link to="/claims/CP-9042/approved" className="text-muted-foreground hover:text-foreground transition-colors">
    Instant STP Payout Receipt
    </Link>
    </div>

    <div className="flex flex-col gap-2 text-sm">
    <p className="font-semibold text-foreground">Carrier & Governance</p>
    <Link to="/adjuster/claims" className="text-muted-foreground hover:text-foreground transition-colors">
    Adjuster Triage Queue
    </Link>
    <Link to="/adjuster/claims/CP-8910" className="text-muted-foreground hover:text-foreground transition-colors">
    Split-Screen Workbench
    </Link>
    <Link to="/admin/stp-rules" className="text-muted-foreground hover:text-foreground transition-colors">
    STP Rule Engine Config
    </Link>
    <Link to="/admin/audit-log" className="text-muted-foreground hover:text-foreground transition-colors">
    HIPAA & Security Audit Log
    </Link>
    </div>
    </div>

    <Separator />

    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
    <p>© {new Date().getFullYear()} ClaimPilot Insurance Technologies Inc. All rights reserved.</p>
    <div className="flex items-center gap-4">
    <span className="inline-flex items-center gap-1">
    <FileCheck2 className="h-3.5 w-3.5 text-emerald-600" />
    STP Engine v4.8 Active
    </span>
    <span>NAIC Compliant</span>
    </div>
    </div>
    </div>
    </footer>
  );
}

export { Footer };
