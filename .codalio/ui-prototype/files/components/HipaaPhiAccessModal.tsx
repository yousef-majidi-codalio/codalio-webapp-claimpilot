import { useState } from "react";
import { Lock, ShieldAlert, CheckCircle2, FileText, Eye, KeyRound } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";

export default function HipaaPhiAccessModal({
  claimId = "CP-8910",
  patientName = "Jordan Mercer",
  isUnlocked = false,
  onUnlockSuccess
}: {
  claimId?: string;
  patientName?: string;
  isUnlocked?: boolean;
  onUnlockSuccess?: (reason: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("Verify bodily injury ER diagnostic codes & MedPay coverage limit");
  const [mfaCode, setMfaCode] = useState("849201");
  const [errorMsg, setErrorMsg] = useState("");

  const handleUnlock = () => {
  if (!reason.trim()) {
  setErrorMsg("Please enter a valid HIPAA audit justification.");
  return;
  }
  setErrorMsg("");
  if (onUnlockSuccess) {
  onUnlockSuccess(reason);
  }
  setOpen(false);
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild>
    <Button variant={isUnlocked ? "outline" : "default"} size="sm" className="gap-2">
    {isUnlocked ? (
    <>
    <Eye className="h-4 w-4 text-emerald-600" />
    PHI Medical Vault Unlocked
    </>
    ) : (
    <>
    <Lock className="h-4 w-4" />
    Unlock HIPAA PHI Records
    </>
    )}
    </Button>
    </DialogTrigger>
    <DialogContent className="sm:max-w-lg">
    <DialogHeader>
    <div className="flex items-center gap-2">
    <Badge variant="destructive" className="gap-1 text-xs">
    <ShieldAlert className="h-3.5 w-3.5" />
    HIPAA §164.312 Audit Gate
    </Badge>
    <Badge variant="outline" className="text-xs">Claim {claimId}</Badge>
    </div>
    <DialogTitle className="text-lg font-bold pt-2">
    Protected Health Information (PHI) Step-Up Authentication
    </DialogTitle>
    <DialogDescription>
    Accessing bodily injury medical bills or ICD-10 diagnostic codes creates an immutable entry in the security audit ledger.
    </DialogDescription>
    </DialogHeader>

    <div className="flex flex-col gap-4 py-2">
    <Alert className="border-amber-500/40 bg-amber-500/10">
    <Lock className="h-4 w-4 text-amber-600" />
    <AlertTitle className="text-xs font-semibold text-foreground">
    Field-Level Encryption Active (AES-256-GCM)
    </AlertTitle>
    <AlertDescription className="text-xs text-muted-foreground">
    Patient: <span className="font-medium text-foreground">{patientName}</span> • Document: Emergency Room Triage & Cervical Spine CT Invoice
    </AlertDescription>
    </Alert>

    <div className="flex flex-col gap-1.5">
    <Label htmlFor="phi-reason" className="text-xs font-semibold">
    Business Justification for PHI Decryption
    </Label>
    <Input
    id="phi-reason"
    value={reason}
    onChange={(e) => setReason(e.target.value)}
    placeholder="e.g., Verify ER billing codes against bodily injury sub-limit"
    />
    </div>

    <div className="flex flex-col gap-1.5">
    <Label htmlFor="phi-pin" className="text-xs font-semibold">
    Adjuster MFA Re-Authentication Token / PIN
    </Label>
    <div className="relative">
    <Input
    id="phi-pin"
    type="password"
    value={mfaCode}
    onChange={(e) => setMfaCode(e.target.value)}
    placeholder="Enter 6-digit token (demo pre-filled)"
    />
    <KeyRound className="h-4 w-4 text-muted-foreground absolute right-3 top-2.5" />
    </div>
    </div>

    {errorMsg && (
    <p className="text-xs font-medium text-destructive">{errorMsg}</p>
    )}
    </div>

    <DialogFooter className="gap-2 sm:justify-between">
    <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
    Cancel
    </Button>
    <Button size="sm" onClick={handleUnlock} className="gap-1.5">
    <CheckCircle2 className="h-4 w-4" />
    Log Access & Decrypt PHI (15m Session)
    </Button>
    </DialogFooter>
    </DialogContent>
    </Dialog>
  );
}

export { HipaaPhiAccessModal };
