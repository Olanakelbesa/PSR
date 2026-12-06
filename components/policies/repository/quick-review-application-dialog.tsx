"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Globe,
  Loader2,
  Lock,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  type RepositoryApplicationItem,
  useReviewRepositoryApplication,
} from "@/lib/queries/policy-repository";
import { cn } from "@/lib/utils";
import { resolveFileUrl } from "@/lib/utils/resolve-file-url";

interface QuickReviewApplicationDialogProps {
  application: RepositoryApplicationItem | null;
  initialDecision?: "approved" | "rejected";
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCompleted?: () => void;
}

export function QuickReviewApplicationDialog({
  application,
  initialDecision = "approved",
  open,
  onOpenChange,
  onCompleted,
}: QuickReviewApplicationDialogProps) {
  const [decision, setDecision] = useState<"approved" | "rejected">(
    initialDecision,
  );
  const [reviewComments, setReviewComments] = useState("");
  const [publishImmediately, setPublishImmediately] = useState(true);

  const reviewMutation = useReviewRepositoryApplication();

  useEffect(() => {
    if (open && application) {
      setDecision(initialDecision);
      setReviewComments("");
      setPublishImmediately(true);
    }
  }, [open, application?.id, initialDecision]);

  if (!application) return null;

  const rawDocUrl = application.policyDocumentSource || application.draftFile;
  const docUrl = rawDocUrl ? resolveFileUrl(rawDocUrl) ?? rawDocUrl : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (decision === "rejected" && !reviewComments.trim()) {
      toast.error("Please provide review comments explaining the rejection.");
      return;
    }

    try {
      await reviewMutation.mutateAsync({
        id: application.id,
        decision,
        reviewComments: reviewComments.trim(),
        publishImmediately,
      });
      toast.success(
        decision === "approved"
          ? publishImmediately
            ? "Application approved, registered, and published."
            : "Application approved and registered (unpublished)."
          : "Repository application rejected.",
      );
      onOpenChange(false);
      onCompleted?.();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to submit decision.";
      toast.error(msg);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2 pr-6">
            <Badge variant="outline" className="font-mono text-[11px]">
              App #{application.id}
            </Badge>
            {application.latestVersionNumber && (
              <Badge variant="secondary" className="font-mono text-[11px]">
                {application.latestVersionNumber}
              </Badge>
            )}
            {application.status === "resubmitted" && (
              <Badge className="bg-blue-100 text-blue-800 border border-blue-200 text-[11px]">
                <RotateCcw className="mr-1 h-3 w-3" />
                Resubmitted
              </Badge>
            )}
          </div>
          <DialogTitle className="text-base leading-snug pt-1">
            {application.draftTitle}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Submitted by {application.submittedByName} ·{" "}
            {application.issueTypeName} / {application.classificationName}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted/25 p-3 text-xs">
            <div className="flex items-center gap-2">
              {application.accessLevel === "restricted" ? (
                <Lock className="h-3.5 w-3.5 text-rose-600" />
              ) : (
                <Globe className="h-3.5 w-3.5 text-emerald-600" />
              )}
              <span className="font-medium capitalize">
                {application.accessLevel} Access
              </span>
              <span className="text-muted-foreground">
                · Effective {application.effectiveDate}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {docUrl && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  asChild
                  className="h-7 text-[11px] px-2"
                >
                  <a href={docUrl} target="_blank" rel="noopener noreferrer">
                    <FileText className="mr-1 h-3 w-3" />
                    Document
                  </a>
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                asChild
                className="h-7 text-[11px] px-2"
              >
                <Link
                  href={`/policies/repository/manage-applications/${application.id}`}
                >
                  <ExternalLink className="mr-1 h-3 w-3" />
                  Full Detail
                </Link>
              </Button>
            </div>
          </div>

          {application.applicantNotes?.trim() && (
            <div className="rounded-lg border bg-muted/15 p-3 text-xs">
              <p className="font-semibold text-foreground mb-0.5">
                Applicant Notes
              </p>
              <p className="text-muted-foreground line-clamp-3 whitespace-pre-wrap">
                {application.applicantNotes}
              </p>
            </div>
          )}

          {/* Decision Mode Switch */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setDecision("approved")}
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl border-2 p-2.5 text-xs font-semibold transition-all cursor-pointer",
                decision === "approved"
                  ? "border-emerald-500 bg-emerald-50/70 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200"
                  : "border-border text-muted-foreground hover:bg-muted/40",
              )}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Approve & Register
            </button>
            <button
              type="button"
              onClick={() => setDecision("rejected")}
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl border-2 p-2.5 text-xs font-semibold transition-all cursor-pointer",
                decision === "rejected"
                  ? "border-red-500 bg-red-50/70 text-red-800 dark:bg-red-950/30 dark:text-red-200"
                  : "border-border text-muted-foreground hover:bg-muted/40",
              )}
            >
              <XCircle className="h-4 w-4 shrink-0" />
              Reject Application
            </button>
          </div>

          {decision === "approved" && (
            <div className="flex items-center justify-between gap-3 rounded-xl border bg-muted/20 p-3">
              <div className="space-y-0.5">
                <Label
                  htmlFor="quick-publish-switch"
                  className="text-xs font-semibold cursor-pointer"
                >
                  Publish immediately to Policy Repository
                </Label>
                <p className="text-[11px] text-muted-foreground">
                  Make this policy visible right away on registration.
                </p>
              </div>
              <Switch
                id="quick-publish-switch"
                checked={publishImmediately}
                onCheckedChange={setPublishImmediately}
              />
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="quick-review-comments" className="text-xs">
              Review Comments{" "}
              <span className="text-muted-foreground font-normal">
                {decision === "rejected"
                  ? "(required so applicant can revise & resubmit)"
                  : "(optional approval notes)"}
              </span>
            </Label>
            <Textarea
              id="quick-review-comments"
              value={reviewComments}
              onChange={(e) => setReviewComments(e.target.value)}
              placeholder={
                decision === "rejected"
                  ? "Explain what needs to be corrected before resubmission..."
                  : "Optional notes recorded in the application audit trail..."
              }
              className="min-h-[96px] resize-y text-sm"
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={reviewMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              variant={decision === "rejected" ? "destructive" : "default"}
              className={cn(
                decision === "approved" &&
                  "bg-emerald-600 hover:bg-emerald-700 text-white",
              )}
              disabled={reviewMutation.isPending}
            >
              {reviewMutation.isPending && (
                <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
              )}
              {decision === "approved"
                ? "Confirm Approval & Register"
                : "Confirm Rejection"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
