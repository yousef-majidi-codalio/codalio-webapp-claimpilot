import { ShieldAlert, CheckCircle2, AlertTriangle, Info } from "lucide-react";
import { Badge } from "./ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Progress } from "./ui/progress";

export default function FraudScoreExplainabilityCard({
  score = 64,
  riskLevel = "Elevated Review",
  customFactors
}: {
  score?: number;
  riskLevel?: string;
  customFactors?: Array<{
    label: string;
    explanation: string;
    weight: string;
    impact: "high" | "medium" | "clear";
  }>;
}) {
  const defaultFactors = [
  {
  label: "OEM Part Labor Rate Variance (+28%)",
  explanation: "Submitted body shop labor ($142/hr) exceeds regional prevailing rate ($110/hr) for ZIP 60614.",
  weight: "+32 pts",
  impact: "high" as const,
  },
  {
  label: "Prior Claim on Same Rear Quarter Panel (14 mos ago)",
  explanation: "NICB index matched a 2024 parking lot scrape claim on rear bumper fascia; requires tear-down photo diff.",
  weight: "+24 pts",
  impact: "high" as const,
  },
  {
  label: "Weekend Evening Loss Timestamp",
  explanation: "Incident reported Sunday 17:42 EST; minor statistical correlation with delayed police report.",
  weight: "+8 pts",
  impact: "medium" as const,
  },
  {
  label: "Camera EXIF & GPS Geolocation Verified",
  explanation: "Original iPhone 15 Pro HEIC metadata matches intersection of N Halsted St within 4 minutes of loss.",
  weight: "0 pts (Verified)",
  impact: "clear" as const,
  },
  ];

  const factors = customFactors || defaultFactors;
  return (
    <Card className="border-border bg-card shadow-sm">
    <CardHeader className="pb-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
    <div>
    <CardTitle className="text-base font-bold flex items-center gap-2">
    <ShieldAlert className="h-4 w-4 text-amber-600" />
    Explainable Fraud & Risk Telemetry
    </CardTitle>
    <CardDescription className="text-xs">
    Plain-language AI risk factors weighted across photo EXIF, policy tenure, and labor rates
    </CardDescription>
    </div>
    <Badge
    variant={score >= 60 ? "destructive" : score >= 35 ? "secondary" : "default"}
    className="text-xs font-semibold px-2.5 py-1"
    >
    Composite Score: {score}/100 ({riskLevel})
    </Badge>
    </div>
    </CardHeader>
    <CardContent className="flex flex-col gap-4">
    <div className="flex flex-col gap-1.5">
    <div className="flex items-center justify-between text-xs">
    <span className="text-muted-foreground">STP Auto-Approve Threshold: &lt; 35</span>
    <span className="font-semibold text-foreground">Current: {score}/100</span>
    </div>
    <Progress value={score} className="h-2.5" />
    </div>

    <div className="flex flex-col gap-2.5">
    {factors.map((factor, idx) => (
    <div
    key={idx}
    className="flex items-start justify-between gap-3 rounded-lg border border-border bg-muted/30 p-3 text-xs"
    >
    <div className="flex items-start gap-2.5">
    {factor.impact === "high" ? (
    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
    ) : factor.impact === "clear" ? (
    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
    ) : (
    <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
    )}
    <div>
    <p className="font-semibold text-foreground">{factor.label}</p>
    <p className="text-muted-foreground mt-0.5">{factor.explanation}</p>
    </div>
    </div>
    <Badge variant="outline" className="shrink-0 font-mono text-xs">
    {factor.weight}
    </Badge>
    </div>
    ))}
    </div>
    </CardContent>
    </Card>
  );
}

export { FraudScoreExplainabilityCard };
