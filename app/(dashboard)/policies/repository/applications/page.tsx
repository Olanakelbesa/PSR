"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  FolderPlus,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  UploadCloud,
  XCircle,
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useDebounce } from "@/hooks/useDebounce";
import { useClassifications, useIssueTypes } from "@/hooks/useReference";
import { useMyPolicyDrafts } from "@/lib/queries/policy-drafts";
import {
  useCreateRepositoryApplication,
  useMyRepositoryApplications,
  useWithdrawRepositoryApplication,
} from "@/lib/queries/policy-repository";
import { cn } from "@/lib/utils";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function plusYearsIso(years: number) {
  const d = new Date();
  d.setFullYear(d.getFullYear() + years);
  return d.toISOString().slice(0, 10);
}

function StatusBadge({ status }: { status: string }) {
  if (status === "approved") {
    return (
      <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 border">
        <CheckCircle2 className="mr-1 h-3 w-3" />
        Approved & Registered
      </Badge>
    );
  }
  if (status === "rejected") {
    return (
      <Badge className="bg-red-100 text-red-800 border-red-200 border">
        <XCircle className="mr-1 h-3 w-3" />
        Rejected
      </Badge>
    );
  }
  if (status === "resubmitted") {
    return (
      <Badge className="bg-blue-100 text-blue-800 border-blue-200 border">
        <RotateCcw className="mr-1 h-3 w-3" />
        Resubmitted
      </Badge>
    );
  }
  return (
    <Badge className="bg-amber-100 text-amber-800 border-amber-200 border">
      <Clock className="mr-1 h-3 w-3" />
      Pending PSR Review
    </Badge>
  );
}

export default function MyRepositoryApplicationsPage() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);

  const [isApplyOpen, setIsApplyOpen] = useState(false);
  const [selectedDraftId, setSelectedDraftId] = useState("");
  const [issueTypeId, setIssueTypeId] = useState("");
  const [classificationId, setClassificationId] = useState("");
  const [approvalDate, setApprovalDate] = useState(todayIso);
  const [effectiveDate, setEffectiveDate] = useState(todayIso);
  const [nextReviewDate, setNextReviewDate] = useState(() => plusYearsIso(3));
  const [accessLevel, setAccessLevel] = useState<"public" | "restricted">("public");
  const [applicantNotes, setApplicantNotes] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: applicationsRes, isLoading, isFetching, refetch } =
    useMyRepositoryApplications({
      status: statusFilter,
      search: debouncedSearch || undefined,
      page,
      limit: 10,
    });

  const { data: myDraftsRes } = useMyPolicyDrafts();
  const { data: issueTypes = [] } = useIssueTypes();
  const { data: classifications = [] } = useClassifications(
    issueTypeId ? Number(issueTypeId) : undefined,
  );

  const createMutation = useCreateRepositoryApplication();
  const withdrawMutation = useWithdrawRepositoryApplication();

  const applications = applicationsRes?.data ?? [];
  const meta = applicationsRes?.meta;
  const stats = meta?.statistics ?? {
    total: applications.length,
    pending: 0,
    resubmitted: 0,
    approved: 0,
    rejected: 0,
  };

  const myDrafts = useMemo(() => {
    const raw = (myDraftsRes as any)?.data ?? myDraftsRes ?? [];
    return Array.isArray(raw) ? raw : [];
  }, [myDraftsRes]);

  const pendingDraftIds = useMemo(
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
          !pendingDraftIds.has(String(d.id))
        );
      }),
    [myDrafts, pendingDraftIds],
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const draftIdParam = params.get("draftId");
    if (draftIdParam) {
      setSelectedDraftId(draftIdParam);
      setIsApplyOpen(true);
    }
  }, []);

  const resetForm = () => {
    setSelectedDraftId("");
    setIssueTypeId("");
    setClassificationId("");
    setApprovalDate(todayIso());
    setEffectiveDate(todayIso());
    setNextReviewDate(plusYearsIso(3));
    setAccessLevel("public");
    setApplicantNotes("");
    setSelectedFile(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDraftId || !issueTypeId || !classificationId) {
      toast.error("Please select an approved draft, issue type, and classification.");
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
    if (selectedFile) {
      formData.append("policy_document_source", selectedFile);
    }

    try {
      await createMutation.mutateAsync(formData);
      toast.success("Repository application submitted for PSR review.");
      setIsApplyOpen(false);
      resetForm();
    } catch (error: any) {
      toast.error(error?.message || "Failed to submit repository application.");
    }
  };

  const handleWithdraw = async (id: number) => {
    try {
      await withdrawMutation.mutateAsync(id);
      toast.success("Pending application withdrawn.");
    } catch (error: any) {
      toast.error(error?.message || "Failed to withdraw application.");
    }
  };

  return (
    <PageContainer
      title="Repository Applications"
      description="Submit your PSR-approved policy drafts for official registration in the Policy Repository."
      actions={
        <Button asChild size="sm">
          <Link href="/policies/repository/applications/create">
            <Plus className="mr-2 h-4 w-4" />
            New Repository Application
          </Link>
        </Button>
      }
    >
      <div className="space-y-6">
        {eligibleDrafts.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50/70 p-4 dark:border-emerald-700/60 dark:bg-emerald-950/20">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-emerald-950 dark:text-emerald-100">
                {eligibleDrafts.length} PSR-Approved Draft
                {eligibleDrafts.length === 1 ? "" : "s"} Ready for Repository Application
              </p>
              <p className="text-xs text-emerald-900/80 dark:text-emerald-200/80">
                Submit an application so PSR can review and register the policy.
              </p>
            </div>
            <Button
              asChild
              size="sm"
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <Link
                href={`/policies/repository/applications/create?draftId=${eligibleDrafts[0].id}`}
              >
                <FolderPlus className="mr-1.5 h-4 w-4" />
                Apply Now
              </Link>
            </Button>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { key: "all", label: "Total Applications", value: stats.total },
            { key: "pending", label: "Pending Review", value: stats.pending },
            {
              key: "resubmitted",
              label: "Resubmitted",
              value: stats.resubmitted ?? 0,
            },
            { key: "approved", label: "Approved", value: stats.approved },
            { key: "rejected", label: "Rejected", value: stats.rejected },
          ].map((card) => (
            <Card
              key={card.key}
              role="button"
              tabIndex={0}
              onClick={() => {
                setStatusFilter(card.key);
                setPage(1);
              }}
              className={cn(
                "cursor-pointer transition-all hover:shadow-sm",
                statusFilter === card.key && "ring-2 ring-primary/50 border-primary/40",
              )}
            >
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  {card.label}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{card.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base">My Applications</CardTitle>
                <CardDescription>
                  Track the review status of your repository registration requests.
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                disabled={isFetching}
              >
                <RefreshCw
                  className={cn("mr-2 h-3.5 w-3.5", isFetching && "animate-spin")}
                />
                Refresh
              </Button>
            </div>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search by draft title or issue type..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  className="pl-9"
                />
              </div>
              <Select
                value={statusFilter}
                onValueChange={(val) => {
                  setStatusFilter(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-full sm:w-[200px]">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="resubmitted">Resubmitted</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>

          <CardContent className="px-4 sm:px-6 pb-6">
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Policy Draft</TableHead>
                    <TableHead className="hidden md:table-cell">Category</TableHead>
                    <TableHead className="hidden lg:table-cell">Dates</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-32 text-center">
                        <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                      </TableCell>
                    </TableRow>
                  ) : applications.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="h-32 text-center text-muted-foreground"
                      >
                        No repository applications found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    applications.map((app) => (
                      <TableRow key={app.id}>
                        <TableCell className="min-w-[180px]">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/policies/repository/applications/${app.id}`}
                              className="font-semibold text-foreground hover:text-primary"
                            >
                              {app.draftTitle}
                            </Link>
                            {app.latestVersionNumber && (
                              <Badge variant="outline" className="font-mono text-[10px]">
                                {app.latestVersionNumber}
                              </Badge>
                            )}
                          </div>
                          {app.registeredPolicySerial && (
                            <p className="mt-0.5 font-mono text-[11px] text-emerald-700">
                              Serial: {app.registeredPolicySerial}
                            </p>
                          )}
                          {app.reviewComments && (
                            <p className="mt-1 text-xs text-muted-foreground italic">
                              PSR: {app.reviewComments}
                            </p>
                          )}
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          <div className="text-xs font-medium">{app.issueTypeName}</div>
                          <div className="text-[11px] text-muted-foreground">
                            {app.classificationName} · {app.accessLevel}
                          </div>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">
                          <div>Effective: {app.effectiveDate}</div>
                          <div>Next Review: {app.nextReviewDate}</div>
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={app.status} />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button variant="outline" size="sm" asChild className="h-7 text-xs">
                              <Link href={`/policies/repository/applications/${app.id}`}>
                                <Eye className="mr-1 h-3.5 w-3.5" />
                                View
                              </Link>
                            </Button>
                            {app.registeredPolicy && (
                              <Button variant="outline" size="sm" asChild className="h-7 text-xs">
                                <Link href={`/policies/repository/${app.registeredPolicy}`}>
                                  View Policy
                                </Link>
                              </Button>
                            )}
                            {app.status === "rejected" && (
                              <Button size="sm" asChild className="h-7 text-xs gap-1">
                                <Link
                                  href={`/policies/repository/applications/${app.id}/resubmit`}
                                >
                                  <RefreshCw className="h-3 w-3" />
                                  Resubmit
                                </Link>
                              </Button>
                            )}
                            {(app.status === "pending" ||
                              app.status === "resubmitted") && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive hover:text-destructive"
                                onClick={() => handleWithdraw(app.id)}
                                title="Withdraw application"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {meta && meta.totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  Page {meta.page} of {meta.totalPages} ({meta.total} total)
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={meta.page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={meta.page >= meta.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Submit Repository Application Dialog */}
      <Dialog open={isApplyOpen} onOpenChange={setIsApplyOpen}>
        <DialogContent className="w-[calc(100vw-1.5rem)] sm:w-full sm:max-w-xl max-h-[90vh] overflow-y-auto overflow-x-hidden p-4 sm:p-6">
          <form onSubmit={handleSubmit} className="space-y-4 min-w-0">
            <DialogHeader className="text-left">
              <DialogTitle>Submit Repository Application</DialogTitle>
              <DialogDescription>
                Apply to register a PSR-approved policy draft in the Policy Repository.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 min-w-0">
              <div className="space-y-1.5 min-w-0">
                <Label>
                  PSR-Approved Draft <span className="text-destructive">*</span>
                </Label>
                <Select value={selectedDraftId} onValueChange={setSelectedDraftId}>
                  <SelectTrigger className="w-full min-w-0">
                    <SelectValue placeholder="Select an approved draft..." />
                  </SelectTrigger>
                  <SelectContent>
                    {eligibleDrafts.length === 0 ? (
                      <div className="p-3 text-xs text-muted-foreground">
                        No PSR-approved drafts available for application.
                      </div>
                    ) : (
                      eligibleDrafts.map((d: any) => (
                        <SelectItem key={d.id} value={String(d.id)}>
                          {d.title}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 min-w-0">
                <div className="space-y-1.5 min-w-0">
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
                    <SelectTrigger className="w-full min-w-0">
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

                <div className="space-y-1.5 min-w-0">
                  <Label>
                    Classification <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={classificationId}
                    onValueChange={setClassificationId}
                    disabled={!issueTypeId}
                  >
                    <SelectTrigger className="w-full min-w-0">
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

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 min-w-0">
                <div className="space-y-1.5">
                  <Label>Approval Date</Label>
                  <Input
                    type="date"
                    value={approvalDate}
                    onChange={(e) => setApprovalDate(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Effective Date</Label>
                  <Input
                    type="date"
                    value={effectiveDate}
                    onChange={(e) => setEffectiveDate(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Next Review Date</Label>
                  <Input
                    type="date"
                    value={nextReviewDate}
                    onChange={(e) => setNextReviewDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5 min-w-0">
                <Label>Access Level</Label>
                <Select
                  value={accessLevel}
                  onValueChange={(v) => setAccessLevel(v as "public" | "restricted")}
                >
                  <SelectTrigger className="w-full min-w-0">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="public">Public</SelectItem>
                    <SelectItem value="restricted">Restricted</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5 min-w-0">
                <Label>Final Document Override (Optional)</Label>
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.doc,.docx"
                    className="hidden"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="max-w-full min-w-0"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <UploadCloud className="mr-2 h-4 w-4 shrink-0" />
                    <span className="truncate">
                      {selectedFile ? selectedFile.name : "Upload Final File (Optional)"}
                    </span>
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
                <p className="text-[11px] text-muted-foreground">
                  Leave empty to use the approved draft document.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label>Applicant Notes (Optional)</Label>
                <Textarea
                  placeholder="Add any notes for the PSR reviewer..."
                  value={applicantNotes}
                  onChange={(e) => setApplicantNotes(e.target.value)}
                  className="min-h-[80px] resize-none"
                />
              </div>
            </div>

            <DialogFooter className="flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="ghost"
                className="w-full sm:w-auto"
                onClick={() => setIsApplyOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" className="w-full sm:w-auto" disabled={createMutation.isPending}>
                {createMutation.isPending ? "Submitting..." : "Submit Application"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
