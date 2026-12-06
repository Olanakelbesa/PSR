"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  FileText,
  FileUp,
  Info,
  Loader2,
  RefreshCw,
  Shield,
  Tag,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";

import { PageContainer } from "@/components/layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useClassifications, useIssueTypes } from "@/hooks/useReference";
import {
  useRepositoryApplication,
  useResubmitRepositoryApplication,
} from "@/lib/queries/policy-repository";
import { cn } from "@/lib/utils";
import { extractFileName, resolveFileUrl } from "@/lib/utils/resolve-file-url";

export default function ResubmitRepositoryApplicationPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id ?? "";
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hydratedForIdRef = useRef<number | null>(null);

  const { data: res, isLoading, isError } = useRepositoryApplication(id);
  const app = res?.data ?? null;

  const [issueTypeId, setIssueTypeId] = useState("");
  const [classificationId, setClassificationId] = useState("");
  const [approvalDate, setApprovalDate] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("");
  const [nextReviewDate, setNextReviewDate] = useState("");
  const [accessLevel, setAccessLevel] = useState<"public" | "restricted">("public");
  const [documentMode, setDocumentMode] = useState<"keep" | "upload">("keep");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [applicantNotes, setApplicantNotes] = useState("");
  const [changeSummary, setChangeSummary] = useState("");

  useEffect(() => {
    if (!app || hydratedForIdRef.current === app.id) return;
    hydratedForIdRef.current = app.id;
    setIssueTypeId(app.issueType ? String(app.issueType) : "");
    setClassificationId(app.classification ? String(app.classification) : "");
    setApprovalDate(app.approvalDate || "");
    setEffectiveDate(app.effectiveDate || "");
    setNextReviewDate(app.nextReviewDate || "");
    setAccessLevel(app.accessLevel || "public");
    setApplicantNotes(app.applicantNotes || "");
  }, [app]);

  const { data: issueTypes = [] } = useIssueTypes();
  const { data: classifications = [] } = useClassifications(
    issueTypeId ? Number(issueTypeId) : undefined,
  );
  const resubmitMutation = useResubmitRepositoryApplication();

  const existingFileUrl = useMemo(() => {
    if (!app) return null;
    const raw = app.policyDocumentSource || app.draftFile;
    return raw ? resolveFileUrl(raw) ?? raw : null;
  }, [app]);

  const nextSubmissionSeq = (app?.submissionCount ?? app?.versions?.length ?? 1) + 1;
  const paddedAppId = app ? String(app.id).padStart(4, "0") : "0000";
  const nextVersionLabel = `RA-${paddedAppId}-V${nextSubmissionSeq}`;

  const handleIssueTypeChange = (val: string) => {
    setIssueTypeId(val);
    setClassificationId("");
  };

  const checklist = {
    changeSummary: Boolean(changeSummary.trim()),
    taxonomy: Boolean(issueTypeId && classificationId),
    dates: Boolean(
      approvalDate &&
        effectiveDate &&
        nextReviewDate &&
        effectiveDate >= approvalDate &&
        nextReviewDate > effectiveDate,
    ),
    document: documentMode === "keep" ? Boolean(existingFileUrl || app?.sourceDraft) : Boolean(selectedFile),
  };
  const isReady = Object.values(checklist).every(Boolean);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!app) return;

    if (!changeSummary.trim()) {
      toast.error("Please summarize the revisions made before resubmitting.");
      return;
    }
    if (!issueTypeId || !classificationId) {
      toast.error("Please select both an issue type and classification.");
      return;
    }
    if (effectiveDate < approvalDate) {
      toast.error("Effective date must be on or after the approval date.");
      return;
    }
    if (nextReviewDate <= effectiveDate) {
      toast.error("Next review date must be after the effective date.");
      return;
    }
    if (documentMode === "upload" && !selectedFile) {
      toast.error("Please select a revised policy file or keep the existing document.");
      return;
    }

    const formData = new FormData();
    formData.append("issue_type", issueTypeId);
    formData.append("classification", classificationId);
    formData.append("approval_date", approvalDate);
    formData.append("effective_date", effectiveDate);
    formData.append("next_review_date", nextReviewDate);
    formData.append("access_level", accessLevel);
    formData.append("change_summary", changeSummary.trim());
    formData.append("applicant_notes", applicantNotes.trim());
    if (documentMode === "upload" && selectedFile) {
      formData.append("policy_document_source", selectedFile);
    }

    try {
      await resubmitMutation.mutateAsync({ id: app.id, payload: formData });
      toast.success(
        `Application resubmitted as ${nextVersionLabel} for PSR review.`,
      );
      router.push(`/policies/repository/applications/${app.id}`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to resubmit repository application.";
      toast.error(msg);
    }
  };

  if (isLoading) {
    return (
      <PageContainer
        title="Resubmit Repository Application"
        description="Loading application details..."
      >
        <div className="space-y-6">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      </PageContainer>
    );
  }

  if (isError || !app) {
    return (
      <PageContainer
        title="Application Not Found"
        description="The requested repository application could not be loaded."
        actions={
          <Button variant="outline" size="sm" asChild className="rounded-xl">
            <Link href="/policies/repository/applications">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to My Applications
            </Link>
          </Button>
        }
      >
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Unable to load this repository application. It may have been removed or you may lack access.
          </CardContent>
        </Card>
      </PageContainer>
    );
  }

  if (app.status !== "rejected") {
    return (
      <PageContainer
        title={`Application #${app.id}: ${app.draftTitle}`}
        description="Only rejected repository applications can be resubmitted."
        actions={
          <Button variant="outline" size="sm" asChild className="rounded-xl">
            <Link href={`/policies/repository/applications/${app.id}`}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Application Details
            </Link>
          </Button>
        }
      >
        <Card>
          <CardContent className="py-10 text-center space-y-3">
            <p className="text-sm text-muted-foreground">
              This application currently has status{" "}
              <Badge variant="outline" className="capitalize">
                {app.status}
              </Badge>{" "}
              and does not require resubmission.
            </p>
            <Button asChild size="sm">
              <Link href={`/policies/repository/applications/${app.id}`}>
                View Application Details
              </Link>
            </Button>
          </CardContent>
        </Card>
      </PageContainer>
    );
  }

  return (
    <PageContainer
      title={`Resubmit Application #${app.id}`}
      description={`Revise and resubmit "${app.draftTitle}" as ${nextVersionLabel} for PSR review.`}
      actions={
        <Button variant="outline" asChild className="rounded-xl h-9">
          <Link href={`/policies/repository/applications/${app.id}`}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Cancel
          </Link>
        </Button>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Reviewer Feedback Banner */}
        <div className="rounded-xl border border-red-200 bg-red-50/80 dark:border-red-900/60 dark:bg-red-950/30 p-4 sm:p-5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-red-900 dark:text-red-200 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              Previous PSR Rejection Feedback
            </p>
            <Badge variant="outline" className="font-mono text-xs">
              {app.latestVersionNumber || `RA-${paddedAppId}-V1`}
            </Badge>
          </div>
          <p className="text-sm text-red-900/90 dark:text-red-200 whitespace-pre-wrap">
            {app.reviewComments || "No detailed feedback comments were provided."}
          </p>
          {(app.reviewedByName || app.reviewedAt) && (
            <p className="text-xs text-red-800/80 dark:text-red-300/80">
              Reviewed by {app.reviewedByName || "PSR Manager"}
              {app.reviewedAt
                ? ` on ${new Date(app.reviewedAt).toLocaleString()}`
                : ""}
            </p>
          )}
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px] items-start">
          {/* Main Form Column */}
          <div className="space-y-6 min-w-0">
            {/* 1. Summary of Changes */}
            <Card className="shadow-xs border-primary/20 overflow-hidden">
              <CardHeader className="border-b bg-muted/30 pb-4">
                <div className="flex items-center gap-2">
                  <RefreshCw className="h-4 w-4 text-primary" />
                  <CardTitle className="text-base">
                    1. Revision Summary (Recorded in Version History & Audit Trail)
                  </CardTitle>
                </div>
                <CardDescription>
                  Describe the corrections made in response to the PSR rejection feedback.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                <div className="rounded-lg border bg-muted/20 p-3 text-xs space-y-1">
                  <span className="text-muted-foreground">Policy Draft: </span>
                  <span className="font-semibold text-foreground">
                    {app.draftTitle}
                  </span>
                  {app.draftOrganization && (
                    <span className="text-muted-foreground">
                      {" "}
                      · {app.draftOrganization}
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="change-summary">
                    Summary of Changes *
                  </Label>
                  <Textarea
                    id="change-summary"
                    required
                    placeholder="e.g., Updated classification to match the regulatory scope, corrected next review date, and uploaded the signed final PDF..."
                    value={changeSummary}
                    onChange={(e) => setChangeSummary(e.target.value)}
                    className="min-h-[110px]"
                  />
                </div>
              </CardContent>
            </Card>

            {/* 2. Taxonomy & Classification */}
            <Card className="shadow-xs border-primary/10 overflow-hidden">
              <CardHeader className="border-b bg-muted/30 pb-4">
                <div className="flex items-center gap-2">
                  <Tag className="h-4 w-4 text-primary" />
                  <CardTitle className="text-base">
                    2. Policy Taxonomy & Categorization
                  </CardTitle>
                </div>
                <CardDescription>
                  Update the policy issue type or classification if needed.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid gap-5 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Policy Issue Type *</Label>
                    <SearchableSelect
                      value={issueTypeId}
                      onValueChange={handleIssueTypeChange}
                      placeholder="Select issue type..."
                      searchPlaceholder="Search issue types..."
                      options={issueTypes.map((it) => ({
                        value: String(it.id),
                        label: it.name,
                      }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Classification Category *</Label>
                    <SearchableSelect
                      value={classificationId}
                      onValueChange={setClassificationId}
                      disabled={!issueTypeId}
                      placeholder={
                        issueTypeId
                          ? "Select classification..."
                          : "Choose issue type first"
                      }
                      searchPlaceholder="Search classifications..."
                      options={classifications.map((c) => ({
                        value: String(c.id),
                        label: c.name,
                      }))}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 3. Lifecycle Dates & Access Level */}
            <Card className="shadow-xs border-primary/10 overflow-hidden">
              <CardHeader className="border-b bg-muted/30 pb-4">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-primary" />
                  <CardTitle className="text-base">
                    3. Lifecycle Dates & Access Level
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-5">
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="resubmit-approval-date">
                      Approval Date *
                    </Label>
                    <Input
                      id="resubmit-approval-date"
                      type="date"
                      value={approvalDate}
                      onChange={(e) => setApprovalDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="resubmit-effective-date">
                      Effective Date *
                    </Label>
                    <Input
                      id="resubmit-effective-date"
                      type="date"
                      value={effectiveDate}
                      onChange={(e) => setEffectiveDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="resubmit-next-review-date">
                      Next Review Date *
                    </Label>
                    <Input
                      id="resubmit-next-review-date"
                      type="date"
                      value={nextReviewDate}
                      onChange={(e) => setNextReviewDate(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Visibility / Access Level *</Label>
                  <Select
                    value={accessLevel}
                    onValueChange={(v) =>
                      setAccessLevel(v as "public" | "restricted")
                    }
                  >
                    <SelectTrigger className="sm:w-[260px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="public">
                        Public Repository (Open Access)
                      </SelectItem>
                      <SelectItem value="restricted">
                        Restricted (Authorized Users Only)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* 4. Final Policy Document & Notes */}
            <Card className="shadow-xs border-primary/10 overflow-hidden">
              <CardHeader className="border-b bg-muted/30 pb-4">
                <div className="flex items-center gap-2">
                  <FileUp className="h-4 w-4 text-primary" />
                  <CardTitle className="text-base">
                    4. Policy Document & Applicant Notes
                  </CardTitle>
                </div>
                <CardDescription>
                  Keep the existing policy file or upload a newly revised version.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 space-y-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDocumentMode("keep");
                      setSelectedFile(null);
                    }}
                    className={cn(
                      "rounded-xl border p-4 text-left transition-all",
                      documentMode === "keep"
                        ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                        : "border-border hover:bg-muted/40",
                    )}
                  >
                    <div className="flex items-center gap-2 font-semibold text-sm">
                      <FileText className="h-4 w-4 text-primary" />
                      Keep Existing Document
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {existingFileUrl
                        ? extractFileName(existingFileUrl) || "Existing policy file"
                        : "Keep inherited PSR-approved draft file"}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDocumentMode("upload")}
                    className={cn(
                      "rounded-xl border p-4 text-left transition-all",
                      documentMode === "upload"
                        ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                        : "border-border hover:bg-muted/40",
                    )}
                  >
                    <div className="flex items-center gap-2 font-semibold text-sm">
                      <UploadCloud className="h-4 w-4 text-primary" />
                      Upload Revised File
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Replace with an updated PDF or DOCX document for {nextVersionLabel}.
                    </p>
                  </button>
                </div>

                {existingFileUrl && documentMode === "keep" && (
                  <div className="flex items-center justify-between rounded-lg border bg-muted/20 p-3 text-xs">
                    <span className="truncate font-medium">
                      Current file: {extractFileName(existingFileUrl) || "Document"}
                    </span>
                    <Button variant="outline" size="sm" asChild className="h-7 text-xs">
                      <a
                        href={existingFileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink className="mr-1.5 h-3 w-3" />
                        Preview
                      </a>
                    </Button>
                  </div>
                )}

                {documentMode === "upload" && (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="cursor-pointer rounded-xl border-2 border-dashed border-muted-foreground/30 p-6 text-center hover:border-primary/50 hover:bg-muted/30 transition-colors"
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.doc,.docx"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        setSelectedFile(file);
                      }}
                    />
                    <UploadCloud className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
                    <p className="text-sm font-medium">
                      {selectedFile
                        ? selectedFile.name
                        : "Click to select a revised policy document"}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      PDF, DOC, or DOCX accepted
                    </p>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="resubmit-notes">
                    Additional Applicant Notes{" "}
                    <span className="text-xs text-muted-foreground">(optional)</span>
                  </Label>
                  <Textarea
                    id="resubmit-notes"
                    placeholder="Optional implementation or repository notes..."
                    value={applicantNotes}
                    onChange={(e) => setApplicantNotes(e.target.value)}
                    className="min-h-[84px]"
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Sticky Sidebar Checklist */}
          <aside className="space-y-4 xl:sticky xl:top-6">
            <Card className="shadow-xs border-primary/15">
              <CardHeader className="border-b bg-muted/20 pb-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-sm font-semibold">
                    Resubmission Summary
                  </CardTitle>
                  <Badge variant="outline" className="font-mono text-xs">
                    {nextVersionLabel}
                  </Badge>
                </div>
                <CardDescription className="text-xs">
                  Verify all checks before resubmitting to PSR.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5 space-y-4">
                <ul className="space-y-2.5 text-xs">
                  {[
                    {
                      ok: checklist.changeSummary,
                      label: "Summary of revisions provided",
                    },
                    {
                      ok: checklist.taxonomy,
                      label: "Issue type & classification selected",
                    },
                    {
                      ok: checklist.dates,
                      label: "Approval, effective & review dates valid",
                    },
                    {
                      ok: checklist.document,
                      label: "Policy document ready",
                    },
                  ].map((item) => (
                    <li key={item.label} className="flex items-center gap-2">
                      {item.ok ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      ) : (
                        <Info className="h-4 w-4 text-muted-foreground shrink-0" />
                      )}
                      <span
                        className={cn(
                          item.ok ? "text-foreground font-medium" : "text-muted-foreground",
                        )}
                      >
                        {item.label}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="rounded-lg border bg-muted/30 p-3 text-[11px] text-muted-foreground flex items-start gap-2">
                  <Shield className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <span>
                    Resubmitting logs version <strong>{nextVersionLabel}</strong>, records a{" "}
                    <strong>RESUBMITTED</strong> entry in the Timeline & Audit Trail, and alerts PSR reviewers.
                  </span>
                </div>

                <Button
                  type="submit"
                  className="w-full gap-2"
                  disabled={!isReady || resubmitMutation.isPending}
                >
                  {resubmitMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileCheck2 className="h-4 w-4" />
                  )}
                  Submit Revised Application
                </Button>
              </CardContent>
            </Card>
          </aside>
        </div>
      </form>
    </PageContainer>
  );
}
