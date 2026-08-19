"use client";

import { useState, useRef, useMemo, useEffect } from "react";
import {
  GitBranch,
  UploadCloud,
  FileText,
  Calendar,
  AlertCircle,
  X,
  Loader2,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { MAX_FILE_SIZE_MB } from "@/lib/constants";
import { usePublishPolicyVersion } from "@/lib/queries/policy-repository";
import { cn } from "@/lib/utils";

interface PublishVersionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  policyId: string | number;
  currentVersionCode?: string;
  currentSerialNumber?: string;
  policyTitle?: string;
}

/**
 * Calculates dynamic Minor and Major version suggestions from any input version string
 * e.g. "2.1" -> minor: "V2.2", major: "V3.0"
 * e.g. "2.2.1" -> minor: "V2.2.2", major: "V3.0.0"
 * e.g. "ET-MOH-POL-2026-0040_V1" -> minor: "V1.1", major: "V2.0"
 */
function calculateVersionOptions(currentVersionCode?: string) {
  if (!currentVersionCode) {
    return { current: "V1.0", minor: "V1.1", major: "V2.0" };
  }

  const match =
    currentVersionCode.match(/_V?([0-9]+(?:\.[0-9]+)*)$/i) ||
    currentVersionCode.match(/V?([0-9]+(?:\.[0-9]+)*)/i);

  const numStr = match ? match[1] : "1.0";
  const segments = numStr.split(".").map((s) => parseInt(s, 10) || 0);

  const fullSegments = segments.length === 1 ? [segments[0], 0] : [...segments];

  // Minor increment: increment the last segment
  const minorSegments = [...fullSegments];
  minorSegments[minorSegments.length - 1] += 1;
  const minor = `V${minorSegments.join(".")}`;

  // Major increment: increment the first segment, reset the rest to 0
  const majorSegments = [
    fullSegments[0] + 1,
    ...new Array(fullSegments.length - 1).fill(0),
  ];
  const major = `V${majorSegments.join(".")}`;

  return {
    current: `V${fullSegments.join(".")}`,
    minor,
    major,
  };
}

function formatDateToInput(d?: Date | null): string {
  if (!d) return "";
  return d.toISOString().slice(0, 10);
}

export function PublishVersionDialog({
  open,
  onOpenChange,
  policyId,
  currentVersionCode = "V1.0",
  currentSerialNumber = "",
  policyTitle = "Policy",
}: PublishVersionDialogProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const publishMutation = usePublishPolicyVersion(policyId);

  const versionOptions = useMemo(
    () => calculateVersionOptions(currentVersionCode),
    [currentVersionCode],
  );

  const [selectedType, setSelectedType] = useState<"minor" | "major" | "custom">("minor");
  const [versionNumber, setVersionNumber] = useState(versionOptions.minor);
  const [effectiveDate, setEffectiveDate] = useState(formatDateToInput(new Date()));
  const [approvalDate, setApprovalDate] = useState(formatDateToInput(new Date()));
  const [summaryOfChanges, setSummaryOfChanges] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync version number when dialog opens or version options change
  useEffect(() => {
    if (open) {
      setSelectedType("minor");
      setVersionNumber(versionOptions.minor);
      setEffectiveDate(formatDateToInput(new Date()));
      setApprovalDate(formatDateToInput(new Date()));
      setSelectedFile(null);
      setSummaryOfChanges("");
    }
  }, [open, versionOptions]);

  const handleSelectOption = (type: "minor" | "major") => {
    setSelectedType(type);
    setVersionNumber(type === "minor" ? versionOptions.minor : versionOptions.major);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!ext || !["pdf", "doc", "docx"].includes(ext)) {
      toast.error("Please upload a PDF or Word document (.pdf, .doc, .docx)");
      return;
    }

    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      toast.error(`File size exceeds the ${MAX_FILE_SIZE_MB}MB limit.`);
      return;
    }

    setSelectedFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanVersion = (versionNumber || versionOptions.minor).trim();
    if (!cleanVersion) {
      toast.error("Please specify a valid version number (e.g. V1.1 or V2.0)");
      return;
    }

    if (!selectedFile) {
      toast.error("Please upload the revised policy document file.");
      return;
    }

    if (!effectiveDate) {
      toast.error("Please select an effective date for this version.");
      return;
    }

    setIsSubmitting(true);
    try {
      await publishMutation.mutateAsync({
        version_number: cleanVersion,
        document_file: selectedFile,
        effective_date: effectiveDate,
        approval_date: approvalDate || undefined,
        summary_of_changes: summaryOfChanges.trim(),
      });

      toast.success(`Published new version ${cleanVersion} successfully!`);
      onOpenChange(false);
      setSelectedFile(null);
      setVersionNumber("");
      setSummaryOfChanges("");
    } catch (err: any) {
      toast.error(err?.message || "Failed to publish new version.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-[560px] max-h-[92vh] overflow-y-auto rounded-2xl p-4 sm:p-6">
        <DialogHeader className="space-y-1.5 pb-3 border-b text-left">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <GitBranch className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-base sm:text-lg font-bold text-foreground">
                Publish New Policy Version
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Current Active: <Badge variant="secondary" className="font-mono text-[10px] font-bold">{versionOptions.current}</Badge>
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-3 text-xs">
          {/* Dynamic Version Selection Cards */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-foreground">
              Select Version Release Type <span className="text-destructive">*</span>
            </Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Minor Option Card */}
              <button
                type="button"
                onClick={() => handleSelectOption("minor")}
                className={cn(
                  "flex flex-col text-left p-3 rounded-xl border transition-all cursor-pointer",
                  selectedType === "minor"
                    ? "border-primary bg-primary/10 ring-1 ring-primary/40 shadow-2xs"
                    : "border-border/60 bg-card hover:bg-muted/40",
                )}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-bold text-xs text-foreground flex items-center gap-1.5">
                    <span className="font-mono text-primary font-black">{versionOptions.minor}</span>
                    <Badge variant="outline" className="text-[9px] px-1.5 py-0 font-bold">
                      Minor Revision
                    </Badge>
                  </span>
                  {selectedType === "minor" && (
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground mt-1 leading-snug">
                  Operational guidelines, amendments, annexes, or corrections.
                </p>
              </button>

              {/* Major Option Card */}
              <button
                type="button"
                onClick={() => handleSelectOption("major")}
                className={cn(
                  "flex flex-col text-left p-3 rounded-xl border transition-all cursor-pointer",
                  selectedType === "major"
                    ? "border-primary bg-primary/10 ring-1 ring-primary/40 shadow-2xs"
                    : "border-border/60 bg-card hover:bg-muted/40",
                )}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-bold text-xs text-foreground flex items-center gap-1.5">
                    <span className="font-mono text-primary font-black">{versionOptions.major}</span>
                    <Badge variant="outline" className="text-[9px] px-1.5 py-0 font-bold">
                      Major Overhaul
                    </Badge>
                  </span>
                  {selectedType === "major" && (
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground mt-1 leading-snug">
                  Statutory replacement or full strategic policy framework overhaul.
                </p>
              </button>
            </div>

            {/* Editable Version Number Input */}
            <div className="pt-1">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-medium text-muted-foreground">Version Code Tag:</span>
                <span className="text-[11px] font-mono text-muted-foreground">
                  {currentSerialNumber ? `${currentSerialNumber}_${versionNumber}` : versionNumber}
                </span>
              </div>
              <Input
                value={versionNumber}
                onChange={(e) => {
                  setVersionNumber(e.target.value);
                  setSelectedType("custom");
                }}
                placeholder={versionOptions.minor}
                className="h-9 font-mono text-xs rounded-xl"
                required
              />
            </div>
          </div>

          {/* Document Upload Zone */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              Upload Revised Document File <span className="text-destructive">*</span>
            </Label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={handleFileChange}
              className="hidden"
            />
            {selectedFile ? (
              <div className="flex items-center justify-between p-3 rounded-xl border border-primary/30 bg-primary/5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="h-5 w-5 text-primary shrink-0" />
                  <div className="min-w-0">
                    <p className="font-semibold text-xs text-foreground truncate">
                      {selectedFile.name}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 rounded-lg text-muted-foreground hover:text-destructive"
                  onClick={() => setSelectedFile(null)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full border-2 border-dashed border-border/80 hover:border-primary/50 rounded-xl p-4 sm:p-5 text-center transition-all bg-muted/20 hover:bg-muted/40 cursor-pointer space-y-1"
              >
                <UploadCloud className="h-6 w-6 text-primary/70 mx-auto" />
                <p className="text-xs font-semibold text-foreground">
                  Click to select new document file
                </p>
                <p className="text-[10px] text-muted-foreground">
                  Supported formats: PDF, Word (Max {MAX_FILE_SIZE_MB}MB)
                </p>
              </button>
            )}
          </div>

          {/* Responsive Date Pickers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Effective Date <span className="text-destructive">*</span>
              </Label>
              <Input
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="h-9 rounded-xl text-xs"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Approval Date
              </Label>
              <Input
                type="date"
                value={approvalDate}
                onChange={(e) => setApprovalDate(e.target.value)}
                className="h-9 rounded-xl text-xs"
              />
            </div>
          </div>

          {/* Summary of Changes / Justification */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              Summary of Changes / Amendment Notes
            </Label>
            <Textarea
              value={summaryOfChanges}
              onChange={(e) => setSummaryOfChanges(e.target.value)}
              placeholder="e.g. Updated Section 3.2 operational metrics and annex indicators following 2026 review..."
              rows={3}
              className="text-xs rounded-xl resize-none"
            />
          </div>

          <DialogFooter className="pt-3 border-t flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 rounded-xl text-xs w-full sm:w-auto"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="h-9 rounded-xl text-xs font-semibold gap-1.5 bg-primary text-white shadow-xs w-full sm:w-auto"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Publishing Version...</span>
                </>
              ) : (
                <>
                  <GitBranch className="h-3.5 w-3.5" />
                  <span>Publish Version</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
