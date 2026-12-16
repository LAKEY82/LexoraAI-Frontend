"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { ObligationsPanel } from "@/components/obligations-panel";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Field,
  Input,
  PageHeader,
  ProgressBar,
  Textarea,
} from "@/components/ui";
import { ApiError, api, errorMessage } from "@/lib/api";
import { loadSavedContext, saveContext } from "@/lib/company-context";
import { formatDateTime, humanize, statusTone } from "@/lib/format";
import type { AnalysisSummary, CompanyContext, Extraction } from "@/lib/types";
import { AnalysesListSkeleton, ContractSkeleton } from "@/components/skeletons";

// ---------- Extraction ----------

function ExtractionCard({
  extraction,
  onExtracted,
}: {
  extraction: Extraction;
  onExtracted: () => void;
}) {
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [showText, setShowText] = useState(false);

  const info = extraction.extraction;
  const done = info.status === "completed";

  async function extract() {
    setRunning(true);
    setError(null);
    setMessage(null);
    try {
      const result = await api.extractContract(extraction.contract_id);
      if (result.needs_ocr) {
        setError(result.message);
      } else {
        setMessage(result.message);
      }
      onExtracted();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Extraction failed.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <Card>
      <CardHeader
        title="1. Text extraction"
        description="Lexita reads the document and keeps page and clause locations for every passage."
        action={
          <Badge tone={statusTone(info.status)}>{humanize(info.status)}</Badge>
        }
      />
      <div className="space-y-4 px-5 py-4">
        {done ? (
          <dl className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <dt className="text-slate-500">Pages</dt>
              <dd className="text-lg font-semibold">
                {info.page_count ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Words</dt>
              <dd className="text-lg font-semibold">
                {info.word_count?.toLocaleString() ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Passages</dt>
              <dd className="text-lg font-semibold">
                {extraction.total_chunks}
              </dd>
            </div>
          </dl>
        ) : (
          <>
            <p className="text-sm text-slate-600">
              {info.status === "needs_ocr"
                ? "This PDF looks scanned, so it has no selectable text. Upload a text-based PDF or a DOCX."
                : "Extract the text before running an analysis. This usually takes a few seconds."}
            </p>
            {info.error && <Alert>{info.error}</Alert>}
            <Button onClick={extract} loading={running}>
              {running ? "Extracting…" : "Extract text"}
            </Button>
          </>
        )}

        {error && <Alert>{error}</Alert>}
        {message && <Alert tone="success">{message}</Alert>}

        {done && extraction.chunks.length > 0 && (
          <div>
            <button
              type="button"
              onClick={() => setShowText((v) => !v)}
              className="text-sm font-medium text-navy-600 hover:text-navy-500"
            >
              {showText ? "Hide extracted text" : "Preview extracted text"}
            </button>
            {showText && (
              <div className="mt-3 max-h-96 space-y-3 overflow-y-auto rounded-lg bg-slate-50 p-4">
                {extraction.chunks.map((chunk) => (
                  <div key={chunk.chunk_index}>
                    <p className="text-xs font-medium text-slate-500">
                      {chunk.source_location}
                    </p>
                    <p className="text-sm whitespace-pre-wrap text-slate-700">
                      {chunk.text}
                    </p>
                  </div>
                ))}
                {extraction.total_chunks > extraction.chunks.length && (
                  <p className="text-xs text-slate-500">
                    Showing the first {extraction.chunks.length} of{" "}
                    {extraction.total_chunks} passages.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}

// ---------- Start analysis ----------

function AnalysisForm({
  contractId,
  enabled,
}: {
  contractId: string;
  enabled: boolean;
}) {
  const router = useRouter();
  const [context, setContext] = useState<CompanyContext>(loadSavedContext);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function update(field: keyof CompanyContext, value: string) {
    setContext((current) => ({ ...current, [field]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const trimmed: CompanyContext = {
      company_name: context.company_name.trim(),
      represented_party_name: context.represented_party_name.trim(),
      business_context: context.business_context.trim(),
    };
    if (
      trimmed.company_name.length < 2 ||
      trimmed.represented_party_name.length < 2
    ) {
      setError("Enter your company name and the party you represent.");
      return;
    }
    if (trimmed.business_context.length < 10) {
      setError("Describe your business context in at least 10 characters.");
      return;
    }

    setSubmitting(true);
    try {
      saveContext(trimmed);
      const analysis = await api.startAnalysis(contractId, trimmed);
      router.push(`/analyses/${analysis.analysis_id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not start the analysis.",
      );
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader
        title="2. Run an analysis"
        description="Tell Lexita whose side you are on. Risks and obligations are assessed from that party's point of view."
      />
      <form onSubmit={submit} className="space-y-4 px-5 py-4">
        {!enabled && (
          <Alert tone="info">Extract the contract text first.</Alert>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Your company">
            <Input
              value={context.company_name}
              onChange={(e) => update("company_name", e.target.value)}
              placeholder="ABC Technologies (Pvt) Ltd."
              maxLength={150}
              disabled={!enabled}
            />
          </Field>
          <Field
            label="Party you represent"
            hint="Use the name exactly as it appears in the contract."
          >
            <Input
              value={context.represented_party_name}
              onChange={(e) => update("represented_party_name", e.target.value)}
              placeholder="ABC Technologies (Pvt) Ltd."
              maxLength={200}
              disabled={!enabled}
            />
          </Field>
        </div>
        <Field
          label="Business context"
          hint={`What matters to you in this contract: costs, data, liability, exit rights… (${context.business_context.length}/2000)`}
        >
          <Textarea
            rows={5}
            value={context.business_context}
            onChange={(e) => update("business_context", e.target.value)}
            placeholder="We are the customer. Our main concerns are cost control, data protection and our right to terminate…"
            maxLength={2000}
            disabled={!enabled}
          />
        </Field>
        {error && <Alert>{error}</Alert>}
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs text-slate-500">
            A full analysis takes a few minutes. You can leave the page while it
            runs.
          </p>
          <Button type="submit" loading={submitting} disabled={!enabled}>
            Start analysis
          </Button>
        </div>
      </form>
    </Card>
  );
}

// ---------- History ----------

function AnalysesList({ analyses }: { analyses: AnalysisSummary[] }) {
  return (
    <Card>
      <CardHeader
        title="Analyses"
        description="Every analysis run on this contract."
      />
      {analyses.length === 0 ? (
        <EmptyState
          title="No analyses yet"
          description="Run your first analysis above."
        />
      ) : (
        <ul className="divide-y divide-slate-100">
          {analyses.map((analysis) => {
            const running =
              analysis.status === "queued" || analysis.status === "processing";
            return (
              <li key={analysis.analysis_id}>
                <Link
                  href={`/analyses/${analysis.analysis_id}`}
                  className="block px-5 py-4 transition hover:bg-slate-50"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="text-sm font-medium text-slate-900">
                      {formatDateTime(analysis.created_at)}
                    </p>
                    <Badge tone={statusTone(analysis.status)}>
                      {humanize(analysis.status)}
                    </Badge>
                    <span className="ml-auto text-xs text-slate-500">
                      {running
                        ? analysis.progress.stage_label
                        : analysis.status === "failed"
                          ? `Failed at ${humanize(analysis.progress.failed_stage)}`
                          : "View report →"}
                    </span>
                  </div>
                  {running && (
                    <div className="mt-3">
                      <ProgressBar value={analysis.progress.percentage} />
                    </div>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

// ---------- Page ----------

export function ContractView() {
  const { contractId } = useParams<{ contractId: string }>();

  const [extraction, setExtraction] = useState<Extraction | null>(null);
  const [analyses, setAnalyses] = useState<AnalysisSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  // Bumped to fetch again.
  const [extractionKey, setExtractionKey] = useState(0);
  const [analysesTick, setAnalysesTick] = useState(0);

  useEffect(() => {
    let active = true;
    api.getExtraction(contractId).then(
      (result) => {
        if (active) setExtraction(result);
      },
      (err) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 404) setNotFound(true);
        else setError(errorMessage(err, "Could not load the contract."));
      },
    );
    return () => {
      active = false;
    };
  }, [contractId, extractionKey]);

  useEffect(() => {
    let active = true;
    api.listAnalyses(contractId).then(
      (result) => {
        if (active) setAnalyses(result);
      },
      () => {
        if (active) setAnalyses((current) => current ?? []);
      },
    );
    return () => {
      active = false;
    };
  }, [contractId, analysesTick]);

  // Keep the history fresh while an analysis is running.
  const anyRunning = analyses?.some(
    (a) => a.status === "queued" || a.status === "processing",
  );
  useEffect(() => {
    if (!anyRunning) return;
    const timer = setInterval(() => setAnalysesTick((t) => t + 1), 5000);
    return () => clearInterval(timer);
  }, [anyRunning]);

  if (notFound) {
    return (
      <Card>
        <EmptyState
          title="Contract not found"
          description="It may have been removed, or it belongs to another account."
          action={
            <Link
              href="/contracts"
              className="text-sm font-medium text-navy-600"
            >
              Back to contracts
            </Link>
          }
        />
      </Card>
    );
  }

  if (error) return <Alert title="Something went wrong">{error}</Alert>;
  if (!extraction) return <ContractSkeleton />;

  const extracted = extraction.extraction.status === "completed";
  const hasCompleted = analyses?.some((a) => a.status === "completed");

  return (
    <>
      <PageHeader
        eyebrow={
          <Link href="/contracts" className="hover:text-slate-700">
            ← Contracts
          </Link>
        }
        title={extraction.original_filename}
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <ExtractionCard
            extraction={extraction}
            onExtracted={() => setExtractionKey((k) => k + 1)}
          />
          <AnalysisForm contractId={contractId} enabled={extracted} />
        </div>
        <div className="lg:col-span-2">
          {analyses ? (
            <AnalysesList analyses={analyses} />
          ) : (
            <AnalysesListSkeleton />
          )}
        </div>
      </div>

      {hasCompleted && (
        <div className="mt-6">
          <ObligationsPanel
            scope={{ kind: "contract", id: contractId }}
            description="All obligations found across this contract's analyses."
          />
        </div>
      )}
    </>
  );
}
