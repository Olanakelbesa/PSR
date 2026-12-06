"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  FileCheck2,
  FileText,
  FileUp,
  Info,
  Loader2,
  Send,
  Shield,
  Tag,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";

import { PageContainer } from "@/components/layout";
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
import { Textarea } from "@/components/ui/textarea";
import { useClassifications, useIssueTypes } from "@/hooks/useReference";
import { useMyPolicyDrafts } from "@/lib/queries/policy-drafts";
import {
  useCreateRepositoryApplication,
  useMyRepositoryApplications,
} from "@/lib/queries/policy-repository";
import { cn } from "@/lib/utils";

export default function CreateRepositoryApplicationPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedDraftId, setSelectedDraftId] = useState("");
  const [issueTypeId, setIssueTypeId] = useState("");
  const [classificationId, setClassificationId] = useState("");
  const [approvalDate, setApprovalDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [effectiveDate, setEffectiveDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [nextReviewDate, setNextReviewDate] = useState(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 5);
    return d.toISOString().slice(0, 10);
  });
  const [accessLevel, setAccessLevel] = useState<"public" | "restricted">("public");
  const [documentSource, setDocumentSource] = useState<"draft" | "upload">("draft");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [applicantNotes, setApplicantNotes] = useState("");

  const { data: myDraftsRes, isLoading: isLoadingDrafts } = useMyPolicyDrafts();
  const { data: myAppsRes } = useMyRepositoryApplications({ limit: 100 });
  const { data: issueTypes = [] } = useIssueTypes();
  const { data: classifications = [] } = useClassifications(
    issueTypeId ? Number(issueTypeId) : undefined,
  );
  const createMutation = useCreateRepositoryApplication();

  const myDrafts = myDraftsRes?.data ?? [];
  const applications = myAppsRes?.data ?? [];

  const blockedDraftIds = useMemo(
    () =>
      new Set(
        applications
          .filter(
            (a) =>
              a.status === "pending" ||
              a.status === "resubmitted" ||
              a.status === "approved",
          )
          .map((a) => String(a.sourceDraft)),
      ),
    [applications],
  );

  const eligibleDrafts = useMemo(
    () =>
      myDrafts.filter((d: any) => {
        const status = String(
          typeof d.currentStatus === "string"
            ? d.currentStatus
            : d.currentStatus?.status ?? d.current_status ?? "",
        )
          .toLowerCase()
          .replace(/[\s-]+/g, "_");
        return (
          status === "psr_approved" &&
          !d.isRegisteredInRepository &&
          !blockedDraftIds.has(String(d.id))
        );
      }),
    [myDrafts, blockedDraftIds],
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const draftIdParam = params.get("draftId");
    if (draftIdParam) {
      setSelectedDraftId(draftIdParam);
    }
  }, []);

  const selectedDraft = useMemo(
    () =>
      eligibleDrafts.find((d: any) => String(d.id) === selectedDraftId) ??
      myDrafts.find((d: any) => String(d.id) === selectedDraftId) ??
      null,
    [eligibleDrafts, myDrafts, selectedDraftId],
  );

  const checklist = {
    draft: Boolean(selectedDraftId),
    taxonomy: Boolean(issueTypeId && classificationId),
    dates: Boolean(approvalDate && effectiveDate && nextReviewDate),
    document: documentSource === "draft" ? Boolean(selectedDraftId) : Boolean(selectedFile),
  };
  const isReady = Object.values(checklist).every(Boolean);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDraftId || !issueTypeId || !classificationId) {
      toast.error("Please select a PSR-approved draft, issue type, and classification.");
      return;
    }
    if (documentSource === "upload" && !selectedFile) {
      toast.error("Please select a final policy document file or choose 'Use Draft Document'.");
      return;
    }

    const formData = new FormData();
    formData.append("source_draft", selectedDraftId);
    formData.append("issue_type", issueTypeId);
    formData.append("classification", classificationId);
    formData.append("approval_date", approvalDate);
    formData.append("effective_date", effectiveDate);
    formData.append("next_review_date", nextReviewDate);
    formData.append("access_level", accessLevel);
    if (applicantNotes.trim()) {
      formData.append("applicant_notes", applicantNotes.trim());
    }
    if (documentSource === "upload" && selectedFile) {
      formData.append("policy_document_source", selectedFile);
    }

    try {
      await createMutation.mutateAsync(formData);
      toast.success("Repository application submitted for PSR review.");
      router.push("/policies/repository/applications");
    } catch (error: any) {
      toast.error(error?.message || "Failed to submit repository application.");
    }
  };

  return (
    <PageContainer
      title="Apply for Repository Registration"
      description="Submit a PSR-approved policy draft for PSR review and official registration in the Policy Repository."
      actions={
        <Button variant="outline" asChild className="rounded-xl h-9">
          <Link href="/policies/repository/applications">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Cancel
          </Link>
        </Button>
      }
    >
      <form onSubmit={handleSubmit}>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px] items-start">
          {/* Main Form Column */}
          <div className="space-y-6 min-w-0">
            {/* 1. Policy Identity Selection */}
            <Card className="shadow-sm border-primary/10 overflow-hidden">
              <CardHeader className="border-b bg-muted/30 pb-4">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />
                  <CardTitle className="text-base">
                    Policy Identity Selection
                  </CardTitle>
                </div>
                <CardDescription>
                  Select one of your PSR-approved drafts that is ready for repository registration.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-5 space-y-5">
                <div className="space-y-2">
                  <Label>
                    Select Approved Draft{" "}
                    <span className="text-destructive">*</span>
                  </Label>
                  <SearchableSelect
                    value={selectedDraftId}
                    onValueChange={setSelectedDraftId}
                    options={eligibleDrafts}
                    getOptionValue={(draft: any) => String(draft.id)}
                    getOptionLabel={(draft: any) => draft.title}
                    placeholder={
                      isLoadingDrafts
                        ? "Loading approved drafts..."
                        : "Choose an approved policy draft..."
                    }
                    searchPlaceholder="Search approved drafts by title or ID..."
                    emptyMessage="No eligible PSR-approved drafts found."
                    noResultsMessage="No matching approved drafts found."
                    triggerClassName="h-11 shadow-sm focus:ring-primary/20"
                    renderOption={(draft: any, isSelected: boolean) => (
                      <div className="flex items-start justify-between w-full gap-2 py-1">
                        <div className="flex flex-col text-left min-w-0 flex-1">
                          <span className="font-semibold text-foreground text-sm leading-snug">
                            {draft.title}
                          </span>
                          <span className="text-[10px] text-muted-foreground uppercase tracking-tight mt-0.5">
                            ID: {draft.id} · {draft.docType?.name || "Draft"}
                          </span>
                        </div>
                        {isSelected && (
                          <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                        )}
                      </div>
                    )}
                    renderTriggerValue={(draft: any) =>
                      draft ? (
                        <div className="flex flex-col text-left py-0.5">
                          <span className="font-bold text-foreground text-xs sm:text-sm truncate">
                            {draft.title}
                          </span>
                          <span className="text-[10px] text-muted-foreground uppercase">
                            ID: {draft.id} · {draft.docType?.name || "Draft"}
                          </span>
                        </div>
                      ) : null
                    }
                  />
                </div>

                {selectedDraft && (
                  <div className="p-4 rounded-lg bg-primary/5 border border-primary/10">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold uppercase text-muted-foreground">
                          Selected Title
                        </p>
                        <p className="text-sm font-semibold text-foreground">
                          {selectedDraft.title}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold uppercase text-muted-foreground">
                          Document Type & Organization
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {selectedDraft.docType?.name || "Policy Document"} ·{" "}
                          {selectedDraft.organization?.name || "—"}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 2. Classification & Access */}
            <Card className="shadow-sm border-primary/10 overflow-hidden">
              <CardHeader className="border-b bg-muted/30 pb-4">
                <div className="flex items-center gap-2">
                  <Tag className="h-4 w-4 text-primary" />
                  <CardTitle className="text-base">
                    Classification & Access Control
                  </CardTitle>
                </div>
                <CardDescription>
                  Specify the issue type, classification, and repository visibility level.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-5 space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>
                      Issue Type <span className="text-destructive">*</span>
                    </Label>
                    <Select
                      value={issueTypeId}
                      onValueChange={(val) => {
                        setIssueTypeId(val);
                        setClassificationId("");
                      }}
                    >
                      <SelectTrigger className="h-10">
                        <SelectValue placeholder="Select issue type..." />
                      </SelectTrigger>
                      <SelectContent>
                        {issueTypes.map((it: any) => (
                          <SelectItem key={it.id} value={String(it.id)}>
                            {it.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>
                      Classification <span className="text-destructive">*</span>
                    </Label>
                    <Select
                      value={classificationId}
                      onValueChange={setClassificationId}
                      disabled={!issueTypeId}
                    >
                      <SelectTrigger className="h-10">
                        <SelectValue placeholder="Select classification..." />
                      </SelectTrigger>
                      <SelectContent>
                        {classifications.map((c: any) => (
                          <SelectItem key={c.id} value={String(c.id)}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5">
                    <Shield className="h-3.5 w-3.5 text-primary" />
                    Access Level
                  </Label>
                  <Select
                    value={accessLevel}
                    onValueChange={(v) => setAccessLevel(v as "public" | "restricted")}
                  >
                    <SelectTrigger className="h-10 sm:max-w-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="public">Public</SelectItem>
                      <SelectItem value="restricted">Restricted</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* 3. Effective Dates */}
            <Card className="shadow-sm border-primary/10 overflow-hidden">
              <CardHeader className="border-b bg-muted/30 pb-4">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-primary" />
                  <CardTitle className="text-base">
                    Approval & Operational Dates
                  </CardTitle>
                </div>
                <CardDescription>
                  Provide the approval date, effective date, and scheduled next review date.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-5">
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-2">
                    <Label>
                      Approval Date <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      type="date"
                      value={approvalDate}
                      onChange={(e) => setApprovalDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>
                      Effective Date <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      type="date"
                      value={effectiveDate}
                      onChange={(e) => setEffectiveDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>
                      Next Review Date <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      type="date"
                      value={nextReviewDate}
                      onChange={(e) => setNextReviewDate(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 4. Policy Document Source */}
            <Card className="shadow-sm border-primary/10 overflow-hidden">
              <CardHeader className="border-b bg-muted/30 pb-4">
                <div className="flex items-center gap-2">
                  <FileUp className="h-4 w-4 text-primary" />
                  <CardTitle className="text-base">
                    Policy Document Source
                  </CardTitle>
                </div>
                <CardDescription>
                  Choose whether to use the approved draft document or upload a final version.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-5 space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDocumentSource("draft");
                      setSelectedFile(null);
                    }}
                    className={cn(
                      "flex items-start gap-3 rounded-xl border p-4 text-left transition-all",
                      documentSource === "draft"
                        ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                        : "hover:bg-muted/40",
                    )}
                  >
                    <div
                      className={cn(
                        "rounded-lg p-2",
                        documentSource === "draft"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      <FileCheck2 className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        Use Draft Document
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Use the existing document from the PSR-approved draft.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDocumentSource("upload")}
                    className={cn(
                      "flex items-start gap-3 rounded-xl border p-4 text-left transition-all",
                      documentSource === "upload"
                        ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                        : "hover:bg-muted/40",
                    )}
                  >
                    <div
                      className={cn(
                        "rounded-lg p-2",
                        documentSource === "upload"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      <UploadCloud className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        Upload Final Document
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Upload a formatted final PDF/DOCX for registration.
                      </p>
                    </div>
                  </button>
                </div>

                {documentSource === "upload" && (
                  <div className="rounded-xl border border-dashed p-5 bg-muted/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.doc,.docx"
                      className="hidden"
                      onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {selectedFile ? selectedFile.name : "No file selected"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Accepted formats: PDF, DOC, DOCX
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <UploadCloud className="mr-2 h-4 w-4" />
                        {selectedFile ? "Change File" : "Choose File"}
                      </Button>
                      {selectedFile && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedFile(null)}
                        >
                          Clear
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="applicant-notes">
                    Applicant Notes (Optional)
                  </Label>
                  <Textarea
                    id="applicant-notes"
                    placeholder="Add any context or notes for the PSR reviewer..."
                    value={applicantNotes}
                    onChange={(e) => setApplicantNotes(e.target.value)}
                    className="min-h-[96px]"
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Sidebar: Submission Checklist & Actions */}
          <aside className="space-y-6 xl:sticky xl:top-6">
            <Card className="shadow-sm border-primary/10">
              <CardHeader className="border-b bg-muted/30 pb-4">
                <CardTitle className="text-base">Application Summary</CardTitle>
                <CardDescription>
                  Verify required fields before submitting to PSR.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-5 space-y-4">
                <div className="space-y-2.5 text-xs">
                  {[
                    { label: "PSR-Approved Draft Selected", done: checklist.draft },
                    { label: "Issue Type & Classification", done: checklist.taxonomy },
                    { label: "Approval & Review Dates", done: checklist.dates },
                    { label: "Policy Document Source", done: checklist.document },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between gap-2"
                    >
                      <span
                        className={cn(
                          item.done ? "text-foreground font-medium" : "text-muted-foreground",
                        )}
                      >
                        {item.label}
                      </span>
                      <CheckCircle2
                        className={cn(
                          "h-4 w-4 shrink-0",
                          item.done ? "text-emerald-600" : "text-muted-foreground/40",
                        )}
                      />
                    </div>
                  ))}
                </div>

                <div className="rounded-lg bg-muted/30 p-3 flex items-start gap-2 text-xs text-muted-foreground">
                  <Info className="h-4 w-4 shrink-0 text-primary mt-0.5" />
                  <span>
                    Once submitted, PSR will review your application and assign the official serial number upon approval.
                  </span>
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={!isReady || createMutation.isPending}
                >
                  {createMutation.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="mr-2 h-4 w-4" />
                  )}
                  {createMutation.isPending
                    ? "Submitting..."
                    : "Submit Repository Application"}
                </Button>
              </CardContent>
            </Card>
          </aside>
        </div>
      </form>
    </PageContainer>
  );
}
