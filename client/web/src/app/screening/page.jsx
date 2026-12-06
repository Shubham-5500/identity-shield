"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    AlertTriangle,
    ArrowLeft,
    BadgeCheck,
    CheckCircle2,
    Download,
    FileCheck2,
    FileText,
    Fingerprint,
    History,
    Loader2,
    ScanLine,
    ShieldAlert,
    ShieldCheck,
    Upload,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const API_BASE = (
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
).replace(/\/+$/, "")

const STATUS_META = {
    VERIFIED_GENUINE: {
        label: "Verified Genuine",
        badgeClass: "bg-primary/10 text-primary border-primary/30",
        icon: CheckCircle2,
    },
    FLAGGED_FOR_REVIEW: {
        label: "Flagged for Review",
        badgeClass: "bg-review text-review-foreground border-review-foreground/20",
        icon: AlertTriangle,
    },
    HIGH_RISK_FAKE: {
        label: "High Risk / Rejected",
        badgeClass: "bg-destructive/10 text-destructive border-destructive/30",
        icon: ShieldAlert,
    },
};

export default function ScreeningPage() {
    const [file, setFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [result, setResult] = useState(null);

    const [historyData, setHistoryData] = useState({
        summary: { total: 0, verified: 0, review: 0, high_risk: 0 },
        history: [],
    });
    const [historyLoading, setHistoryLoading] = useState(true);

    async function loadHistory() {
        try {
            setHistoryLoading(true);
            const res = await fetch(`${API_BASE}/api/v1/screenings?limit=8`);
            if (!res.ok) return;
            const data = await res.json();
            setHistoryData({
                summary: data.summary || { total: 0, verified: 0, review: 0, high_risk: 0 },
                history: data.history || [],
            });
        } catch {
            // Keep page functional even if history fetch fails
        } finally {
            setHistoryLoading(false);
        }
    }

    useEffect(() => {
        loadHistory();
    }, []);

    useEffect(() => {
        if (!file || !file.type.startsWith("image/")) {
            setPreviewUrl(null);
            return;
        }
        const objectUrl = URL.createObjectURL(file);
        setPreviewUrl(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [file]);

    function selectFile(nextFile) {
        if (!nextFile) return;
        setError("");
        setResult(null);
        setFile(nextFile);
    }

    function handleDrop(e) {
        e.preventDefault();
        setIsDragging(false);
        const dropped = e.dataTransfer?.files?.[0];
        if (dropped) selectFile(dropped);
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (!file) {
            setError("Please select a document image or PDF first.");
            return;
        }

        setLoading(true);
        setError("");
        setResult(null);

        try {
            const formData = new FormData();
            formData.append("file", file);

            const res = await fetch(`${API_BASE}/api/v1/verify-document`, {
                method: "POST",
                body: formData,
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data?.detail || "Document screening failed.");
            }

            setResult(data);
            loadHistory();
        } catch (err) {
            setError(err.message || "Could not connect to the screening server.");
        } finally {
            setLoading(false);
        }
    }

    function handleDownloadReport() {
        if (!result) return;
        const blob = new Blob([JSON.stringify(result, null, 2)], {
            type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `identity-shield-report-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }

    const activeStatus = result
        ? STATUS_META[result.overall_status] || STATUS_META.FLAGGED_FOR_REVIEW
        : null;
    const StatusIcon = activeStatus?.icon || AlertTriangle;

    return (
        <div className="min-h-screen overflow-x-clip bg-background text-foreground">
            {/* Header matching Home */}
            <header className="mx-auto flex min-h-17 w-full max-w-[1440px] items-center justify-between border-b px-5 sm:min-h-20 sm:px-8">
                <Link href="/" className="inline-flex items-center gap-2.5 text-lg font-bold">
                    <span className="grid size-8.5 place-items-center rounded-lg border bg-card text-primary">
                        <Fingerprint className="size-4.5 stroke-[1.8]" />
                    </span>
                    <span>Identity Shield</span>
                </Link>

                <div className="flex items-center gap-4">
                    <span className="hidden font-mono text-[11px] uppercase text-muted-foreground sm:inline">
                        Screening Console
                    </span>
                    <Link
                        href="/"
                        className={cn(buttonVariants({ variant: "outline", size: "sm" }), "rounded-md")}
                    >
                        <ArrowLeft className="size-3.5" />
                        Overview
                    </Link>
                </div>
            </header>

            <main className="mx-auto max-w-[1300px] px-5 py-10 sm:px-8 sm:py-14">
                {/* Page Heading */}
                <div className="flex flex-col justify-between gap-6 border-b pb-8 md:flex-row md:items-end">
                    <div className="max-w-2xl">
                        <p className="flex items-center gap-2.5 font-mono text-[11px] font-medium uppercase text-primary">
                            <span className="size-2 rounded-full bg-signal-foreground" />
                            Automated Evidence Pipeline
                        </p>
                        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">
                            Screen an identity document.
                        </h1>
                        <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                            Run image quality checks, OCR structure validation, expiry verification, and
                            tampering forensics. Files are processed in temporary memory and deleted right
                            after analysis.
                        </p>
                    </div>

                    {/* Summary Metrics Strip */}
                    <div className="grid grid-cols-4 divide-x rounded-lg border bg-card text-center">
                        <div className="px-3.5 py-2.5">
                            <p className="font-mono text-[10px] uppercase text-muted-foreground">Total</p>
                            <p className="mt-0.5 font-mono text-base font-semibold">
                                {historyData.summary.total}
                            </p>
                        </div>
                        <div className="px-3.5 py-2.5">
                            <p className="font-mono text-[10px] uppercase text-muted-foreground">Verified</p>
                            <p className="mt-0.5 font-mono text-base font-semibold text-primary">
                                {historyData.summary.verified}
                            </p>
                        </div>
                        <div className="px-3.5 py-2.5">
                            <p className="font-mono text-[10px] uppercase text-muted-foreground">Review</p>
                            <p className="mt-0.5 font-mono text-base font-semibold">
                                {historyData.summary.review}
                            </p>
                        </div>
                        <div className="px-3.5 py-2.5">
                            <p className="font-mono text-[10px] uppercase text-muted-foreground">High Risk</p>
                            <p className="mt-0.5 font-mono text-base font-semibold text-destructive">
                                {historyData.summary.high_risk}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Main 2-Column Workspace */}
                <div className="mt-8 grid gap-8 lg:grid-cols-[0.95fr_1.15fr]">
                    {/* Left Column: Upload Form */}
                    <div className="space-y-6">
                        <form
                            onSubmit={handleSubmit}
                            className="space-y-5 rounded-xl border bg-card p-6"
                        >
                            <div className="flex items-center justify-between">
                                <h2 className="text-sm font-semibold">1. Submit Document</h2>
                                <span className="font-mono text-[11px] text-muted-foreground">
                                    JPG, PNG, WEBP, PDF · Max 10MB
                                </span>
                            </div>

                            <label
                                onDragOver={(e) => {
                                    e.preventDefault();
                                    setIsDragging(true);
                                }}
                                onDragLeave={() => setIsDragging(false)}
                                onDrop={handleDrop}
                                className={cn(
                                    "flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-6 py-10 text-center transition-colors",
                                    isDragging
                                        ? "border-primary bg-primary/5"
                                        : "hover:border-primary/60 hover:bg-secondary/40"
                                )}
                            >
                                <span className="grid size-11 place-items-center rounded-lg bg-secondary text-primary">
                                    <Upload className="size-5" />
                                </span>
                                <span className="mt-3 text-sm font-medium">
                                    {file ? file.name : "Drop document here or click to browse"}
                                </span>
                                <span className="mt-1 text-xs text-muted-foreground">
                                    {file
                                        ? `${(file.size / (1024 * 1024)).toFixed(2)} MB · Ready to screen`
                                        : "Supports PAN, Aadhaar, Passport, or Marksheet scans"}
                                </span>
                                <input
                                    type="file"
                                    accept=".jpg,.jpeg,.png,.webp,.pdf,image/*,application/pdf"
                                    onChange={(e) => selectFile(e.target.files?.[0])}
                                    className="sr-only"
                                />
                            </label>

                            {previewUrl && (
                                <div className="overflow-hidden rounded-lg border bg-secondary/30 p-2">
                                    <img
                                        src={previewUrl}
                                        alt="Document preview"
                                        className="max-h-64 w-full rounded object-contain"
                                    />
                                </div>
                            )}

                            {file && file.type === "application/pdf" && (
                                <div className="flex items-center gap-3 rounded-lg border bg-secondary/40 p-3.5 text-xs">
                                    <FileText className="size-5 shrink-0 text-primary" />
                                    <div>
                                        <p className="font-medium">{file.name}</p>
                                        <p className="text-muted-foreground">
                                            PDF will be rendered to high-DPI page images on the server for screening.
                                        </p>
                                    </div>
                                </div>
                            )}

                            {error && (
                                <div className="flex items-start gap-2.5 rounded-lg border border-destructive/40 bg-destructive/10 p-3.5 text-xs text-destructive">
                                    <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                                    <span>{error}</span>
                                </div>
                            )}

                            <div className="flex items-center gap-3">
                                <button
                                    type="submit"
                                    disabled={loading || !file}
                                    className={cn(buttonVariants({ size: "lg" }), "flex-1 rounded-md")}
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="size-4 animate-spin" />
                                            Analyzing Evidence...
                                        </>
                                    ) : (
                                        <>
                                            <ScanLine className="size-4" />
                                            Run Document Screening
                                        </>
                                    )}
                                </button>

                                {file && !loading && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setFile(null);
                                            setResult(null);
                                            setError("");
                                        }}
                                        className={cn(
                                            buttonVariants({ variant: "outline", size: "lg" }),
                                            "rounded-md"
                                        )}
                                    >
                                        Clear
                                    </button>
                                )}
                            </div>

                            <p className="flex items-center gap-2 text-xs text-muted-foreground">
                                <ShieldCheck className="size-4 shrink-0 text-primary" />
                                Uploaded files are automatically deleted immediately after scanning.
                            </p>
                        </form>
                    </div>

                    {/* Right Column: Screening Report */}
                    <section className="rounded-xl border bg-card p-6">
                        <div className="flex items-center justify-between border-b pb-4">
                            <div>
                                <h2 className="text-sm font-semibold">2. Screening Report</h2>
                                <p className="text-xs text-muted-foreground">
                                    Explainable signals across quality, OCR validation, and forensics
                                </p>
                            </div>

                            {result && (
                                <button
                                    type="button"
                                    onClick={handleDownloadReport}
                                    className={cn(
                                        buttonVariants({ variant: "outline", size: "sm" }),
                                        "rounded-md"
                                    )}
                                >
                                    <Download className="size-3.5" />
                                    Export JSON
                                </button>
                            )}
                        </div>

                        {!result && !loading && (
                            <div className="flex min-h-[340px] flex-col items-center justify-center text-center">
                                <span className="grid size-12 place-items-center rounded-xl bg-secondary text-muted-foreground">
                                    <FileCheck2 className="size-6" />
                                </span>
                                <p className="mt-4 text-sm font-medium">No document screened yet</p>
                                <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
                                    Upload a document on the left to inspect its trust/risk score, extracted
                                    metadata, expiry status, and tampering indicators.
                                </p>
                            </div>
                        )}

                        {loading && (
                            <div className="flex min-h-[340px] flex-col items-center justify-center text-center">
                                <Loader2 className="size-8 animate-spin text-primary" />
                                <p className="mt-4 text-sm font-medium">Running multi-stage analysis...</p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Checking image sharpness, OCR patterns, EXIF metadata, and ELA anomalies.
                                </p>
                            </div>
                        )}

                        {result && activeStatus && (
                            <div className="mt-5 space-y-5">
                                {/* Top Verdict & Score Banner */}
                                <div className="grid gap-4 rounded-lg border bg-secondary/25 p-4 sm:grid-cols-[1.2fr_0.8fr]">
                                    <div className="flex items-start gap-3">
                                        <span
                                            className={cn(
                                                "mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg border",
                                                activeStatus.badgeClass
                                            )}
                                        >
                                            <StatusIcon className="size-5" />
                                        </span>
                                        <div>
                                            <p className="font-mono text-[10px] uppercase text-muted-foreground">
                                                Screening Outcome
                                            </p>
                                            <p className="text-base font-semibold">{activeStatus.label}</p>
                                            <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                                                Detected Type: {result.report?.document_type || "UNKNOWN"}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3 border-t pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                                        <div>
                                            <p className="font-mono text-[10px] uppercase text-muted-foreground">
                                                Trust Score
                                            </p>
                                            <p className="font-mono text-xl font-semibold text-primary">
                                                {result.trust_score}%
                                            </p>
                                        </div>
                                        <div>
                                            <p className="font-mono text-[10px] uppercase text-muted-foreground">
                                                Risk Score
                                            </p>
                                            <p className="font-mono text-xl font-semibold">
                                                {result.risk_score}%
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Explainable Reasons */}
                                <div className="rounded-lg border p-4">
                                    <p className="font-mono text-[11px] font-medium uppercase text-muted-foreground">
                                        Key Findings & Explanations
                                    </p>
                                    <ul className="mt-2.5 space-y-1.5 text-xs">
                                        {(result.reasons || []).map((reason, idx) => (
                                            <li key={idx} className="flex items-start gap-2">
                                                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
                                                <span>{reason}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                {/* Extracted Fields & Expiry */}
                                {result.report && (
                                    <div className="grid gap-3 rounded-lg border p-4 text-xs sm:grid-cols-3">
                                        <div>
                                            <p className="font-mono text-[10px] uppercase text-muted-foreground">
                                                Holder / Student Name
                                            </p>
                                            <p className="mt-1 font-medium">
                                                {result.report.extracted_fields?.name || "Not detected"}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="font-mono text-[10px] uppercase text-muted-foreground">
                                                Document / ID Number
                                            </p>
                                            <p className="mt-1 font-mono font-medium">
                                                {result.report.extracted_fields?.id_number || "Not detected"}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="font-mono text-[10px] uppercase text-muted-foreground">
                                                Expiry Status
                                            </p>
                                            <p className="mt-1 font-medium">
                                                {result.report.expiry_status?.status || "N/A"}
                                                {result.report.expiry_status?.expiry_date
                                                    ? ` (${result.report.expiry_status.expiry_date})`
                                                    : ""}
                                            </p>
                                        </div>
                                    </div>
                                )}

                                {/* Stage-by-Stage Breakdown */}
                                <div className="space-y-2.5 text-xs">
                                    {result.checks?.quality && (
                                        <div className="flex items-start justify-between gap-4 rounded-lg border p-3.5">
                                            <div>
                                                <p className="font-semibold">Stage 1 · Image Quality</p>
                                                <p className="mt-0.5 text-muted-foreground">
                                                    {result.checks.quality.reason}
                                                </p>
                                            </div>
                                            <span className="shrink-0 font-mono text-[11px]">
                                                {result.checks.quality.passed ? "PASS" : "FAIL"}
                                                {result.checks.quality.blur_score !== undefined
                                                    ? ` · Blur ${result.checks.quality.blur_score}`
                                                    : ""}
                                            </span>
                                        </div>
                                    )}

                                    {result.checks?.ocr && (
                                        <div className="flex items-start justify-between gap-4 rounded-lg border p-3.5">
                                            <div>
                                                <p className="font-semibold">Stage 2 · OCR & Format Validation</p>
                                                <p className="mt-0.5 text-muted-foreground">
                                                    {result.checks.ocr.reason}
                                                </p>
                                            </div>
                                            <span className="shrink-0 font-mono text-[11px]">
                                                {result.checks.ocr.passed ? "PASS" : "WARN"}
                                            </span>
                                        </div>
                                    )}

                                    {result.checks?.forensics && (
                                        <div className="flex items-start justify-between gap-4 rounded-lg border p-3.5">
                                            <div>
                                                <p className="font-semibold">Stage 3 · Tampering & Forensics</p>
                                                <p className="mt-0.5 text-muted-foreground">
                                                    {result.checks.forensics.reason}
                                                </p>
                                            </div>
                                            <span className="shrink-0 font-mono text-[11px]">
                                                {result.checks.forensics.passed ? "PASS" : "FLAGGED"}
                                                {result.checks.forensics.ela_ratio !== undefined
                                                    ? ` · ELA ${result.checks.forensics.ela_ratio}`
                                                    : ""}
                                            </span>
                                        </div>
                                    )}
                                </div>

                                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                                    <BadgeCheck className="size-4 shrink-0 text-primary" />
                                    {result.report?.disclaimer ||
                                        "Automated screening assists human reviewers and does not guarantee official authenticity."}
                                </p>
                            </div>
                        )}
                    </section>
                </div>

                {/* Recent Screenings Log */}
                <section className="mt-10 rounded-xl border bg-card p-6">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <History className="size-4 text-primary" />
                            <h2 className="text-sm font-semibold">Recent Screening Log</h2>
                        </div>
                        <span className="font-mono text-[11px] text-muted-foreground">
                            Metadata only · No raw documents stored
                        </span>
                    </div>

                    {historyLoading ? (
                        <p className="mt-4 text-xs text-muted-foreground">Loading recent screenings...</p>
                    ) : historyData.history.length === 0 ? (
                        <p className="mt-4 text-xs text-muted-foreground">
                            No screening runs recorded yet. Submit your first document above.
                        </p>
                    ) : (
                        <div className="mt-4 overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="border-b font-mono text-[10px] uppercase text-muted-foreground">
                                    <tr>
                                        <th className="py-2.5 pr-4">ID</th>
                                        <th className="py-2.5 pr-4">Document Type</th>
                                        <th className="py-2.5 pr-4">Outcome</th>
                                        <th className="py-2.5 pr-4">Trust / Risk</th>
                                        <th className="py-2.5">Primary Signal</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {historyData.history.map((item) => (
                                        <tr key={item.id}>
                                            <td className="py-2.5 pr-4 font-mono">#{item.id}</td>
                                            <td className="py-2.5 pr-4 font-mono">{item.document_type}</td>
                                            <td className="py-2.5 pr-4 font-medium">{item.overall_status}</td>
                                            <td className="py-2.5 pr-4 font-mono">
                                                {item.trust_score}% / {item.risk_score}%
                                            </td>
                                            <td className="py-2.5 text-muted-foreground">
                                                {item.reasons?.[0] || "—"}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
}