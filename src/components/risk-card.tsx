import Link from "next/link";

import { humanize, riskTone } from "@/lib/format";
import type { RiskRegisterEntry } from "@/lib/types";
import { VerificationBadge } from "./verification-badge";
import { Badge, Card, Quote, cx } from "./ui";

/** Where a risk came from, shown above its title on cross-contract lists. */
export interface RiskSource {
  href: string;
  label: string;
}

export function RiskCard({
  risk,
  source,
}: {
  risk: RiskRegisterEntry;
  source?: RiskSource;
}) {
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-start gap-4 px-5 py-4">
        <div
          className={cx(
            "grid size-14 shrink-0 place-items-center rounded-xl text-center",
            riskTone(risk.risk_level) === "danger" &&
              "bg-rose-50 text-rose-700",
            riskTone(risk.risk_level) === "warning" &&
              "bg-amber-50 text-amber-800",
            riskTone(risk.risk_level) === "success" &&
              "bg-emerald-50 text-emerald-700",
          )}
        >
          <div>
            <p className="text-xl leading-none font-bold">{risk.risk_score}</p>
            <p className="mt-0.5 text-[10px] font-medium uppercase">score</p>
          </div>
        </div>
        <div className="min-w-0 flex-1">
          {source && (
            <Link
              href={source.href}
              className="mb-1 inline-block text-xs font-medium text-navy-600 hover:text-navy-500"
            >
              {source.label}
            </Link>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-slate-900">
              {risk.title}
            </h3>
            <Badge tone={riskTone(risk.risk_level)}>
              {humanize(risk.risk_level)}
            </Badge>
            <Badge>{risk.category}</Badge>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Likelihood {risk.likelihood}/5 · Impact {risk.impact}/5 · Affects{" "}
            {risk.affected_party}
          </p>
          <p className="mt-3 text-sm text-slate-700">{risk.description}</p>
          <p className="mt-2 text-sm text-slate-600">
            <span className="font-medium text-slate-800">Why it matters: </span>
            {risk.why_it_is_a_risk}
          </p>
          {risk.potential_consequences.length > 0 && (
            <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-slate-600">
              {risk.potential_consequences.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {risk.evidence.length > 0 && (
        <div className="space-y-2 border-t border-slate-100 bg-slate-50/50 px-5 py-4">
          {risk.evidence.map((evidence) => (
            <Quote
              key={`${evidence.evidence_type}-${evidence.evidence_index}`}
              text={evidence.source_quote}
              location={evidence.source_location}
              status={
                <VerificationBadge status={evidence.verification_status} />
              }
            />
          ))}
        </div>
      )}
      {risk.consistency_issues.length > 0 && (
        <div className="border-t border-slate-100 px-5 py-3">
          {risk.consistency_issues.map((issue) => (
            <p
              key={issue.code + issue.message}
              className="text-xs text-amber-800"
            >
              ⚠ {issue.message}
            </p>
          ))}
        </div>
      )}
    </Card>
  );
}
