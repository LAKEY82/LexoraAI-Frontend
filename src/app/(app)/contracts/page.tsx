"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  cx,
} from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { formatBytes, humanize, statusTone } from "@/lib/format";
import type { ContractList } from "@/lib/types";
import { ListCardSkeleton } from "@/components/skeletons";

const PAGE_SIZE = 10;
const MAX_BYTES = 15 * 1024 * 1024;
const ACCEPTED = [".pdf", ".docx"];

function fileProblem(file: File): string | null {
  const name = file.name.toLowerCase();
  if (!ACCEPTED.some((ext) => name.endsWith(ext))) {
    return "Only PDF and DOCX files are supported.";
  }
  if (file.size > MAX_BYTES) return "Files must be 15 MB or smaller.";
  return null;
}

export default function ContractsPage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [page, setPage] = useState(0);
  const [data, setData] = useState<ContractList | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api.listContracts(page * PAGE_SIZE, PAGE_SIZE).then(
      (result) => {
        if (!active) return;
        setData(result);
        setLoadError(null);
      },
      (err) => {
        if (active) setLoadError(errorMessage(err, "Could not load contracts."));
      },
    );
    return () => {
      active = false;
    };
  }, [page]);

  async function upload(file: File) {
    setUploadError(null);
    const problem = fileProblem(file);
    if (problem) {
      setUploadError(problem);
      return;
    }

    setUploading(file.name);
    try {
      const contract = await api.uploadContract(file);
      router.push(`/contracts/${contract.contract_id}`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed.");
      setUploading(null);
    }
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <>
      <PageHeader
        title="Contracts"
        description="Upload a contract, extract its text, then run an analysis to see its risks, conflicts and obligations."
      />

      {/* Upload */}
      <Card className="mb-8">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) upload(file);
          }}
          className={cx(
            "m-2 flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-10 text-center transition",
            dragging
              ? "border-navy-400 bg-navy-50"
              : "border-slate-200 bg-slate-50/60",
          )}
        >
          <svg
            className="size-10 text-slate-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m6.75 12-3-3m0 0-3 3m3-3v6m-1.5-15H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"
            />
          </svg>
          {uploading ? (
            <p className="mt-3 text-sm text-slate-700">
              Uploading <span className="font-medium">{uploading}</span>…
            </p>
          ) : (
            <>
              <p className="mt-3 text-sm text-slate-700">
                <span className="font-medium">Drag a contract here</span> or
              </p>
              <Button
                className="mt-3"
                onClick={() => inputRef.current?.click()}
              >
                Choose a file
              </Button>
              <p className="mt-3 text-xs text-slate-500">
                PDF or DOCX, up to 15 MB
              </p>
            </>
          )}
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED.join(",")}
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) upload(file);
            }}
          />
        </div>
        {uploadError && (
          <div className="px-4 pb-4">
            <Alert>{uploadError}</Alert>
          </div>
        )}
      </Card>

      {/* List */}
      <Card>
        <CardHeader
          title="Your contracts"
          description={data ? `${data.total} in total` : undefined}
        />

        {loadError ? (
          <div className="p-5">
            <Alert title="Could not load contracts">{loadError}</Alert>
          </div>
        ) : !data ? (
          <ListCardSkeleton label="Loading contracts…" leading columns={0} />
        ) : data.contracts.length === 0 ? (
          <EmptyState
            title="No contracts yet"
            description="Upload your first contract above to get started."
          />
        ) : (
          <>
            <ul className="divide-y divide-slate-100">
              {data.contracts.map((contract) => (
                <li key={contract.contract_id}>
                  <Link
                    href={`/contracts/${contract.contract_id}`}
                    className="flex items-center gap-4 px-5 py-4 transition hover:bg-slate-50"
                  >
                    <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-navy-50 text-xs font-semibold text-navy-700 uppercase">
                      {contract.original_filename.split(".").pop()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {contract.original_filename}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatBytes(contract.size_bytes)}
                      </p>
                    </div>
                    <Badge tone={statusTone(contract.status)}>
                      {humanize(contract.status)}
                    </Badge>
                    <span className="text-slate-400" aria-hidden="true">
                      →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-sm text-slate-600">
                <span>
                  Page {page + 1} of {totalPages}
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    disabled={page === 0}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={page + 1 >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </>
  );
}
