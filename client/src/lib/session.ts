import { useEffect, useState } from "react";
import { storage, events, useModelIndex, useModelShow } from "@rhino-dev/rhino-react";

export interface SessionUser {
  id?: number;
  name?: string;
  email?: string;
  role?: string;
}

const USER_STORAGE_KEY = "claimpilot_session_user";
const DRAFT_CLAIM_KEY = "claimpilot_active_draft_claim_id";

export function getSessionUser(): SessionUser | null {
  try {
    const raw = storage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SessionUser;
  } catch {
    return null;
  }
}

export function setSessionUser(user: SessionUser | null): void {
  if (!user) {
    storage.removeItem(USER_STORAGE_KEY);
    events.emit(USER_STORAGE_KEY, null);
    return;
  }
  const serialized = JSON.stringify(user);
  storage.setItem(USER_STORAGE_KEY, serialized);
  events.emit(USER_STORAGE_KEY, serialized);
}

export function clearSessionUser(): void {
  setSessionUser(null);
}

export function getInitials(name?: string | null, email?: string | null): string {
  const source = (name || email || "CP").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function useCurrentUser(): {
  user: SessionUser | null;
  name: string;
  email: string;
  initials: string;
} {
  const [user, setUser] = useState<SessionUser | null>(() => getSessionUser());

  useEffect(() => {
    setUser(getSessionUser());
    const unsub = events.subscribe(USER_STORAGE_KEY, () => {
      setUser(getSessionUser());
    });
    return () => {
      if (typeof unsub === "function") unsub();
    };
  }, []);

  const name = user?.name || user?.email?.split("@")[0] || "Authenticated User";
  const email = user?.email || "";
  const initials = getInitials(user?.name, user?.email);

  return { user, name, email, initials };
}

export function getActiveDraftClaimId(): number | null {
  const raw = storage.getItem(DRAFT_CLAIM_KEY);
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function setActiveDraftClaimId(id: number | null): void {
  if (!id) {
    storage.removeItem(DRAFT_CLAIM_KEY);
    return;
  }
  storage.setItem(DRAFT_CLAIM_KEY, String(id));
}

export interface ClaimRecord {
  id: number;
  insurance_policy_id?: number | null;
  user_id?: number | null;
  claim_number?: string | null;
  claimant_name?: string | null;
  vehicle_description?: string | null;
  vehicle_vin?: string | null;
  incident_date?: string | null;
  incident_time?: string | null;
  safety_status?: string | null;
  incident_type?: string | null;
  claim_type?: string | null;
  damage_category?: string | null;
  incident_location?: string | null;
  incident_latitude?: number | null;
  incident_longitude?: number | null;
  incident_description?: string | null;
  is_drivable?: boolean | null;
  status?: string | null;
  status_label?: string | null;
  total_claimed_amount?: number | string | null;
  approved_settlement_amount?: number | string | null;
  deductible_amount?: number | string | null;
  stp_eligible?: boolean | null;
  stp_disqualification_reason?: string | null;
  fraud_score?: number | null;
  risk_tier?: string | null;
  fraud_agent_failed?: boolean | null;
  phi_present?: boolean | null;
  assigned_adjuster_email?: string | null;
  repair_shop_id?: number | null;
  repair_shop?: {
    id?: number;
    name?: string;
    partner_code?: string;
    certification_number?: string;
    certification_status?: string;
    street_address?: string;
    city?: string;
    state?: string;
    postal_code?: string;
    phone_number?: string;
    accepts_rtp?: boolean;
    rating?: number;
  } | null;
  locked_by_email?: string | null;
  locked_by_name?: string | null;
  locked_at?: string | null;
  lock_expires_at?: string | null;
  handoff_notes?: string | null;
  adjuster_notes?: string | null;
  denial_reason_code?: string | null;
  disposition?: string | null;
  sla_due_at?: string | null;
  submitted_at?: string | null;
  decided_at?: string | null;
  resolved_at?: string | null;
  created_at?: string | null;
}

/**
 * Resolves a route `:id` parameter (which may be a numeric database id like "1"
 * or a claim number like "CP-00001" / "CP-8842" / "CP-8910") to a real numeric
 * claim id and fetches the record via `useModelShow('claims', resolvedId)`.
 */
export function useResolvedClaim(
  paramId?: string,
  preferMode: "any" | "adjuster" | "approved" = "any"
) {
  const indexQuery = useModelIndex<ClaimRecord>("claims");
  const allClaims = indexQuery.data?.data ?? [];

  const isNumeric = Boolean(paramId && /^\d+$/.test(paramId));
  let resolvedId: number | undefined = isNumeric ? Number(paramId) : undefined;

  if (!resolvedId && allClaims.length > 0) {
    const byNumber = allClaims.find(
      (c) => c.claim_number?.toLowerCase() === paramId?.toLowerCase()
    );
    if (byNumber) {
      resolvedId = byNumber.id;
    } else if (preferMode === "adjuster" || paramId === "CP-8910") {
      const reviewClaim =
        allClaims.find((c) => c.phi_present || c.status === "manual_review" || c.status === "under_review") ??
        allClaims[0];
      resolvedId = reviewClaim?.id;
    } else if (preferMode === "approved" || paramId === "CP-8842" || paramId === "CP-9042") {
      const approvedClaim =
        allClaims.find((c) => c.status === "auto_approved" || c.status === "approved") ??
        allClaims[0];
      resolvedId = approvedClaim?.id;
    } else {
      const activeId = getActiveDraftClaimId();
      const fromStorage = activeId ? allClaims.find((c) => c.id === activeId) : undefined;
      resolvedId = fromStorage?.id ?? allClaims[0]?.id;
    }
  }

  const showQuery = useModelShow<ClaimRecord>("claims", resolvedId);
  const claim =
    showQuery.data ??
    allClaims.find((c) => c.id === resolvedId) ??
    null;

  return {
    claim,
    claimId: resolvedId ?? (claim ? claim.id : undefined),
    claimNumber: claim?.claim_number || paramId || "CP-00001",
    allClaims,
    isLoading: indexQuery.isLoading || showQuery.isLoading,
    refetch: () => {
      void indexQuery.refetch();
      if (resolvedId) void showQuery.refetch();
    },
  };
}

export function formatCurrency(value?: number | string | null, fallback = 0): string {
  const num = Number(value ?? fallback);
  if (!Number.isFinite(num)) return `$${fallback.toFixed(2)}`;
  return `$${num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatSlaRemaining(slaDueAt?: string | null): string {
  if (!slaDueAt) return "04h 00m SLA Left";
  const dueMs = new Date(slaDueAt).getTime();
  if (Number.isNaN(dueMs)) return "04h 00m SLA Left";
  const diffMin = Math.max(0, Math.round((dueMs - Date.now()) / 60000));
  if (diffMin === 0) return "SLA Due Now";
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  return `${String(hrs).padStart(2, "0")}h ${String(mins).padStart(2, "0")}m SLA Left`;
}
