import { Link } from "react-router-dom";
import { CheckCircle2, Clock, Sparkles, ArrowRight } from "lucide-react";
import { Badge } from "./ui/badge";
import { Card, CardContent } from "./ui/card";
import { Progress } from "./ui/progress";

export default function FnolProgressStepper({
  currentStep = 1,
  totalSteps = 4,
  stepTitle = "Step 1 of 4: Incident Specifics & Safety Check",
  autoSaveStatus = "Draft Auto-Saved 4s ago",
}: {
  currentStep?: number;
  totalSteps?: number;
  stepTitle?: string;
  autoSaveStatus?: string;
}) {
  const progressPercent = Math.round((currentStep / totalSteps) * 100);
  const steps = [
    { number: 1, label: "1. Incident Specifics", route: "/claims/new" },
    { number: 2, label: "2. Photos & Documents", route: "/claims/new/documents" },
    { number: 3, label: "3. Partner Shop & Deductible", route: "/claims/new/repair-shop" },
    { number: 4, label: "4. Review & STP Pipeline", route: "/claims/CP-8842/status" },
  ];

  return (
    <Card className="border-border bg-card shadow-sm">
      <CardContent className="p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary font-semibold text-sm">
              {currentStep}/{totalSteps}
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Guided Roadside FNOL
              </p>
              <h2 className="text-sm sm:text-base font-semibold text-foreground">{stepTitle}</h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="gap-1.5 text-xs font-medium">
              <Clock className="h-3.5 w-3.5 text-primary" />
              {autoSaveStatus}
            </Badge>
            <Badge className="bg-emerald-600 text-white hover:bg-emerald-700 gap-1.5 text-xs">
              <Sparkles className="h-3.5 w-3.5" />
              STP Fast-Track Eligible
            </Badge>
          </div>
        </div>

        <Progress value={progressPercent} className="h-2" />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
          {steps.map((s) => {
            const isDone = s.number < currentStep;
            const isCurrent = s.number === currentStep;
            return (
              <Link
                key={s.number}
                to={s.route}
                className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs transition-colors ${
                  isCurrent
                    ? "border-primary bg-primary/5 text-foreground font-semibold"
                    : isDone
                    ? "border-emerald-500/30 bg-emerald-500/5 text-foreground"
                    : "border-border bg-muted/40 text-muted-foreground hover:text-foreground"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {isDone ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs ${
                        isCurrent
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {s.number}
                    </span>
                  )}
                  <span className="truncate">{s.label}</span>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
              </Link>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export { FnolProgressStepper };
