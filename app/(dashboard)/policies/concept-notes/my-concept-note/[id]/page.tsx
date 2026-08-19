"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Edit,
  Send,
  Calendar,
  Download,
  AlertCircle,
  RefreshCw,
  Copy,
  Check,
  Building2,
  Layers,
  FileText,
  Clock,
  Trash2,
  Mail,
  User,
  ExternalLink,
  Shield,
} from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog, PdfViewerDialog } from "@/components/shared";
import { PageContainer } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ConceptNoteTabs } from "@/components/policies/concept-notes/concept-note-tabs";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks";
import {
  useConceptNoteDetail,
  useSubmitConceptNote,
  useResubmitConceptNote,
  useDeleteConceptNote,
} from "@/lib/queries/concept-notes";
import { resolveFileUrl } from "@/lib/utils/resolve-file-url";
import { cn } from "@/lib/utils";

// ── Status display config ──────────────────────────────────────────────────────
const STATUS_CONFIG: Record<
  string,
  { label: string; className: string }
> = {
  draft: {
    label: "Draft",
    className: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300",
  },
  submitted: {
    label: "Submitted",
    className: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300",
  },
  under_review: {
    label: "Under Review",
    className: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300",
  },
  accepted: {
    label: "Accepted",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300",
  },
  partially_accepted: {
    label: "Partially Accepted",
    className: "bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-950/50 dark:text-yellow-300",
  },
  not_accepted: {
    label: "Not Accepted",
    className: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300",
  },
  revision_required: {
    label: "Revision Required",
    className: "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300",
  },
  resubmitted: {
    label: "Resubmitted",
    className: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300",
  },
  policy_draft_ready: {
    label: "Policy Draft Ready",
    className: "bg-green-50 text-green-700 border-green-200 dark:bg-green-950/50 dark:text-green-300",
  },
};

function StatusBadge({ status, displayLabel }: { status?: string | null; displayLabel?: string | null }) {
  const normalizedKey = (status || "").toLowerCase().replace(/[\s-]+/g, "_");
  const cfg = STATUS_CONFIG[normalizedKey] ?? {
    label: displayLabel || (status ? status.replace(/_/g, " ") : "Draft"),
    className: "bg-muted text-muted-foreground border-border",
  };
  return (
    <Badge
      variant="outline"
      className={cn("px-2.5 py-0.5 border shadow-none text-[10px] font-bold uppercase tracking-wider", cfg.className)}
    >
      {displayLabel || cfg.label}
    </Badge>
  );
}

function getInitials(name?: string | null): string {
  if (!name) return "U";
  const parts = name.trim().split(" ");
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export default function ConceptNoteDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { backendToken } = useAuth();
  const id = params.id as string | undefined;

  const [isCopiedRef, setIsCopiedRef] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [viewingFile, setViewingFile] = useState<{
    name: string;
    url: string;
  } | null>(null);

  // ── Data fetching ────────────────────────────────────────────────────────────
  const {
    data: note,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useConceptNoteDetail(id, backendToken);

  const submitMutation = useSubmitConceptNote(backendToken);
  const resubmitMutation = useResubmitConceptNote(backendToken);
  const deleteMutation = useDeleteConceptNote();

  const handleCopyRef = (text: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setIsCopiedRef(true);
    toast.success("Concept ID copied to clipboard!");
    setTimeout(() => setIsCopiedRef(false), 2000);
  };

  // ── Submit handler ───────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!note) return;
    try {
      if (statusKey === "revision_required" || note.documentCategory === "revision") {
        await resubmitMutation.mutateAsync({ id: note.id });
        toast.success("Concept note resubmitted for PSR review.");
      } else {
        await submitMutation.mutateAsync(note.id);
        toast.success("Concept note submitted for PSR review.");
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || "Failed to submit concept note.");
    }
  };

  // ── Loading state ────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <PageContainer title="Loading Concept Note...">
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-6">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-64 w-full rounded-2xl" />
            <Skeleton className="h-48 w-full rounded-2xl" />
          </div>
          <div className="space-y-6">
            <Skeleton className="h-48 w-full rounded-2xl" />
            <Skeleton className="h-36 w-full rounded-2xl" />
            <Skeleton className="h-36 w-full rounded-2xl" />
          </div>
        </div>
      </PageContainer>
    );
  }

  // ── Error state ──────────────────────────────────────────────────────────────
  if (isError || !note) {
    return (
      <PageContainer
        title="Concept Note Not Found"
        description="The requested concept note could not be retrieved."
        actions={
          <Button
            variant="outline"
            onClick={() => router.push("/policies/concept-notes/my-concept-note")}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to List
          </Button>
        }
      >
        <Card className="border-l-4 border-l-amber-500 bg-amber-50 dark:bg-amber-950/20">
          <CardContent className="p-6 flex items-center gap-4">
            <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
            <div>
              <h3 className="font-bold text-amber-900 dark:text-amber-200">Concept Note Unavailable</h3>
              <p className="text-sm text-amber-800 dark:text-amber-300">
                The concept note details could not be retrieved. Please check your network connection or try again.
              </p>
              <Button variant="outline" size="sm" className="mt-3" onClick={() => refetch()}>
                <RefreshCw className="mr-2 h-3.5 w-3.5" />
                Retry
              </Button>
            </div>
          </CardContent>
        </Card>
      </PageContainer>
    );
  }

  // ── Derived display values ───────────────────────────────────────────────────
  const conceptId = note.currentStatus?.conceptId ?? `CN-${note.id}`;
  const currentVersion =
    note.currentStatus?.version ??
    note.versions?.find((v: any) => v.isLatest)?.versionNumber ??
    "v1.0.0";
  const currentStatus = note.currentStatus?.status ?? note.status?.name ?? "draft";
  const currentStatusLabel = note.currentStatus?.status_label || currentStatus;
  const statusKey = String(currentStatus).toLowerCase().replace(/[\s-]+/g, "_");

  const submittedAt =
    note.submittedBy?.submittedAt ??
    note.versions?.[0]?.createdAt ??
    note.createdAt ??
    new Date().toISOString();
  const lastUpdated = note.submittedBy?.lastUpdated ?? note.updatedAt ?? submittedAt;
  const submittedByName = note.submittedBy?.fullName ?? "Unknown Author";
  const submittedByEmail = note.submittedBy?.email ?? "";
  const submittedByImage = resolveFileUrl(note.submittedBy?.photoUrl) ?? "";
  const submittedByOrganization = note.organization?.name ?? "Unknown Organization";
  const unitName = note.unit?.name ?? "Unknown Unit";
  const docTypeName = note.docType?.name ?? note.documentType?.name ?? "—";

  const isDraft = statusKey === "draft";
  const isRevisionRequired = statusKey === "revision_required";
  const isEditable = isDraft || isRevisionRequired;

  const supportingFile =
    resolveFileUrl(
      note.overview?.file ??
        note.versions?.find((version: any) => version.isLatest)?.file ??
        note.attachments?.find((attachment: any) => attachment?.url && attachment.url !== "#")?.url ??
        note.attachments?.find((attachment: any) => attachment?.file && attachment.file !== "#")?.file ??
        null,
    ) ?? null;

  return (
    <PageContainer
      title={note.title || "Untitled Concept Note"}
      description={
        <div className="flex flex-wrap items-center gap-2 mt-1">
          <span className="text-xs font-semibold text-muted-foreground">Reference:</span>
          <button
            type="button"
            onClick={() => handleCopyRef(conceptId)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted/60 hover:bg-muted font-mono text-xs font-bold text-foreground border border-border/60 transition-all duration-200 group cursor-pointer shadow-2xs hover:border-primary/40 active:scale-95"
            title="Click to copy concept ID"
          >
            <span>{conceptId}</span>
            {isCopiedRef ? (
              <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0 transition-colors" />
            )}
          </button>
          <span className="text-muted-foreground/40">•</span>
          <Badge variant="outline" className="text-[10px] font-mono bg-background">
            {currentVersion}
          </Badge>
          <span className="text-muted-foreground/40">•</span>
          <span className="text-xs text-muted-foreground font-medium">{submittedByName}</span>
        </div>
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={() => router.push("/policies/concept-notes/my-concept-note")}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to List
          </Button>

          {isEditable && (
            <Button asChild className="bg-primary hover:bg-primary/90">
              <Link href={`/policies/concept-notes/my-concept-note/edit/${note.id}`}>
                <Edit className="mr-2 h-4 w-4" />
                Edit Concept Note
              </Link>
            </Button>
          )}

          {isRevisionRequired && (
            <Button
              asChild
              className="bg-amber-600 hover:bg-amber-700 text-white"
            >
              <Link href={`/policies/concept-notes/my-concept-note/edit/${note.id}?mode=resubmit`}>
                <RefreshCw className="mr-2 h-4 w-4" />
                Resubmit Concept Note
              </Link>
            </Button>
          )}

          {isDraft && (
            <>
              <Button
                onClick={handleSubmit}
                disabled={submitMutation.isPending}
                className="bg-primary hover:bg-primary/90 text-white"
              >
                <Send className="mr-2 h-4 w-4" />
                {submitMutation.isPending ? "Submitting..." : "Submit for Review"}
              </Button>

              <Button
                variant="destructive"
                onClick={() => setConfirmDeleteOpen(true)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </Button>
            </>
          )}
        </div>
      }
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* ── Main Content Tabs ─────────────────────────────────────────── */}
        <div className="space-y-6 min-w-0">
          <ConceptNoteTabs note={note} setViewingFile={setViewingFile} />
        </div>

        {/* ── Sticky Sidebar ───────────────────────────────────────────── */}
        <aside className="space-y-6 xl:sticky xl:top-20 xl:self-start">
          {/* Concept Note Details Card */}
          <Card className="shadow-xs border-border/60 overflow-hidden">
            <CardHeader className="bg-muted/40 border-b py-3.5 px-5 flex flex-row items-center justify-between">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <FileText className="h-3.5 w-3.5 text-primary" />
                Concept Details
              </CardTitle>
              <Badge variant="outline" className="font-mono text-[10px] bg-background border-border/60 font-bold px-2 py-0.5">
                {conceptId}
              </Badge>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              {/* Status Badge */}
              <div className="flex items-center justify-between gap-2 border-b border-border/40 pb-3">
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Status</span>
                <StatusBadge
                  status={currentStatus}
                  displayLabel={currentStatusLabel}
                />
              </div>

              {/* Classification Grid */}
              <div className="space-y-2.5 text-xs pt-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground font-medium">Type</span>
                  <span className="font-bold text-foreground text-right">{docTypeName}</span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground font-medium">Category</span>
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-[10px] capitalize font-bold",
                      note.documentCategory === "revision"
                        ? "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300"
                        : "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300",
                    )}
                  >
                    {note.documentCategory || "new"}
                  </Badge>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground font-medium">Version</span>
                  <Badge variant="outline" className="font-mono text-[10px] bg-muted/30">
                    {currentVersion}
                  </Badge>
                </div>

                <div className="flex items-start justify-between gap-2 pt-1">
                  <span className="text-muted-foreground font-medium shrink-0">Organization</span>
                  <span className="font-bold text-foreground text-right leading-snug break-words max-w-[170px]">
                    {submittedByOrganization}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <span className="text-muted-foreground font-medium shrink-0">Unit</span>
                  <span className="font-semibold text-foreground text-right leading-snug break-words max-w-[170px]">
                    {unitName}
                  </span>
                </div>
              </div>

              {/* Timestamps */}
              <div className="pt-3.5 border-t border-border/40 space-y-3">
                <div className="p-3 rounded-xl bg-muted/30 border border-border/50 flex items-start gap-3">
                  <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">
                      Submitted Date & Time
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                      <span className="text-xs font-bold text-foreground">
                        {new Date(submittedAt).toLocaleDateString("en-US", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                      <span className="text-muted-foreground/40 text-xs">•</span>
                      <Badge variant="outline" className="text-[10px] font-bold bg-background text-primary border-primary/20 px-1.5 py-0 font-mono">
                        {new Date(submittedAt).toLocaleTimeString("en-US", {
                          hour: "numeric",
                          minute: "2-digit",
                          hour12: true,
                        })}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-muted/30 border border-border/50 flex items-start gap-3">
                  <div className="h-8 w-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                    <Clock className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">
                      Last Updated
                    </p>
                    <p className="text-xs font-bold text-foreground mt-0.5">
                      {new Date(lastUpdated).toLocaleDateString("en-US", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Submitted By Author Card */}
          <Card className="shadow-xs border-border/60 overflow-hidden">
            <CardHeader className="py-3.5 px-5 border-b bg-muted/40 flex flex-row items-center gap-2">
              <User className="h-4 w-4 text-primary shrink-0" />
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Author & Submitter
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5">
              <div className="flex items-center gap-3.5">
                <Avatar className="h-12 w-12 border-2 border-primary/20 shrink-0 shadow-2xs">
                  <AvatarImage src={submittedByImage} alt={submittedByName} className="object-cover" />
                  <AvatarFallback className="bg-primary/10 text-primary font-bold text-sm">
                    {getInitials(submittedByName)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-sm font-bold text-foreground truncate">
                    {submittedByName}
                  </p>
                  {submittedByEmail && (
                    <p className="text-xs text-muted-foreground truncate flex items-center gap-1">
                      <Mail className="h-3 w-3 text-muted-foreground/70 shrink-0" />
                      <span className="truncate">{submittedByEmail}</span>
                    </p>
                  )}
                  <p className="text-[11px] text-muted-foreground truncate flex items-center gap-1 pt-0.5">
                    <Building2 className="h-3 w-3 text-muted-foreground/70 shrink-0" />
                    <span className="truncate">{submittedByOrganization}</span>
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions Card */}
          <Card className="shadow-xs border-border/60 overflow-hidden">
            <CardHeader className="pb-3 border-b bg-muted/40 py-3.5 px-5">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3 space-y-1.5">
              {supportingFile && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start h-9 text-xs font-semibold"
                  onClick={() => {
                    setViewingFile({
                      name: `${note.title || "Concept Note"}.pdf`,
                      url: supportingFile,
                    });
                  }}
                >
                  <FileText className="mr-2 h-4 w-4 text-muted-foreground" />
                  View Uploaded Document
                </Button>
              )}
              {supportingFile && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start h-9 text-xs font-semibold"
                  asChild
                >
                  <a href={supportingFile} download target="_blank" rel="noopener noreferrer">
                    <Download className="mr-2 h-4 w-4 text-muted-foreground" />
                    Download PDF File
                  </a>
                </Button>
              )}
              {isEditable && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start h-9 text-xs font-semibold text-primary hover:text-primary"
                  asChild
                >
                  <Link href={`/policies/concept-notes/my-concept-note/edit/${note.id}`}>
                    <Edit className="mr-2 h-4 w-4 text-primary" />
                    Edit Concept Note
                  </Link>
                </Button>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>

      {/* ── Document Preview Dialog ─────────────────────────────────────── */}
      <PdfViewerDialog
        isOpen={!!viewingFile}
        onOpenChange={(open) => !open && setViewingFile(null)}
        url={viewingFile?.url || ""}
        title={viewingFile?.name || note.title}
      />

      {/* ── Delete Confirmation Dialog ──────────────────────────────────── */}
      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title="Delete Concept Note"
        description={`Are you sure you want to delete "${note.title || "this concept note"}"? This will archive the concept note and remove it from your active list.`}
        confirmLabel="Delete Note"
        cancelLabel="Cancel"
        variant="danger"
        loading={deleteMutation.isPending}
        onConfirm={async () => {
          try {
            await deleteMutation.mutateAsync(note.id);
            toast.success("Concept note deleted successfully.");
            router.push("/policies/concept-notes/my-concept-note");
          } catch (error: any) {
            console.error(error);
            toast.error(error?.message || "Failed to delete concept note.");
          }
        }}
      />
    </PageContainer>
  );
}
