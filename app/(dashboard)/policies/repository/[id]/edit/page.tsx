"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  FileText,
  UploadCloud,
  Calendar,
  Globe,
  Lock,
  CheckCircle2,
  AlertCircle,
  X,
  Hash,
} from "lucide-react";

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
import { StyledDatePicker } from "@/components/ui/date-picker";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageContainer } from "@/components/layout";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { extractFileName } from "@/lib/utils/resolve-file-url";
import { MAX_FILE_SIZE_MB } from "@/lib/constants";
import {
  mapPolicyRepositoryDetail,
  usePolicyRepositoryDetail,
  useUpdateRegisteredPolicy,
} from "@/lib/queries/policy-repository";
import { useIssueTypes, useClassifications } from "@/hooks/useReference";

const READINESS = [
  { key: "serialNumber", label: "Serial number set" },
  { key: "versionCode", label: "Version code set" },
  { key: "effectiveDate", label: "Effective date set" },
  { key: "accessLevel", label: "Access level chosen" },
];

function toInputDate(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 10);
  return date.toISOString().slice(0, 10);
}

export default function EditRepositoryEntryPage() {
  const params = useParams();
  const router = useRouter();
  const policyId = (params as { id?: string })?.id ?? "";
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: detailResponse, isLoading, isError } =
    usePolicyRepositoryDetail(policyId);
  const updateMutation = useUpdateRegisteredPolicy(policyId);

  const { data: issueTypes = [] } = useIssueTypes();

  const policy = useMemo(() => {
    if (!detailResponse?.data) return null;
    return mapPolicyRepositoryDetail(detailResponse.data, extractFileName);
  }, [detailResponse]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [form, setForm] = useState({
    title: "",
    type: "",
    organization: "",
    serialNumber: "",
    versionCode: "",
    issueType: "",
    classification: "",
    approvalDate: "",
    effectiveDate: "",
    nextReviewDate: "",
    accessLevel: "public",
    publishNow: false,
  });

  const { data: classifications = [] } = useClassifications(
    form.issueType ? Number(form.issueType) : undefined
  );

  useEffect(() => {
    if (!policy) return;
    setForm({
      title: policy.title,
      type: policy.type,
      organization: policy.organization,
      serialNumber: policy.serialNumber,
      versionCode: policy.versionCode,
      issueType: policy.issueTypeId ? String(policy.issueTypeId) : "",
      classification: policy.classificationId ? String(policy.classificationId) : "",
      approvalDate: toInputDate(policy.approvalDate),
      effectiveDate: toInputDate(policy.effectiveDate),
      nextReviewDate: toInputDate(policy.nextReviewDate),
      accessLevel: policy.accessLevel === "restricted" ? "restricted" : "public",
      publishNow: policy.publishStatus,
    });
  }, [policy]);

  function set(field: string, value: string | boolean) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  const readinessMap: Record<string, boolean> = {
    serialNumber: !!form.serialNumber.trim(),
    versionCode: !!form.versionCode.trim(),
    effectiveDate: !!form.effectiveDate,
    accessLevel: !!form.accessLevel,
  };

  const completedCount = Object.values(readinessMap).filter(Boolean).length;
  const isReady = completedCount === READINESS.length;

  async function handleSubmit() {
    if (!isReady) {
      toast.error("Please complete all required fields before saving.");
      return;
    }

    setIsSubmitting(true);
    try {
      await updateMutation.mutateAsync({
        serial_number: form.serialNumber.trim(),
        version_code: form.versionCode.trim(),
        approval_date: form.approvalDate,
        effective_date: form.effectiveDate,
        next_review_date: form.nextReviewDate,
        access_level: form.accessLevel,
        publish_status: form.publishNow,
        policy_document_source: selectedFile,
        issue_type_id: form.issueType ? Number(form.issueType) : null,
        classification_id: form.classification ? Number(form.classification) : null,
      });
      toast.success(`Policy "${form.title}" has been updated.`);
      router.push(`/policies/repository/${policyId}`);
    } catch (error: any) {
      const details = error?.response?.data?.error?.details;
      const fieldMessage =
        details?.serialNumber?.[0] ||
        details?.serial_number?.[0] ||
        details?.versionCode?.[0] ||
        details?.version_code?.[0];
      const serverMessage =
        fieldMessage ||
        error?.response?.data?.error?.message ||
        error?.response?.data?.message ||
        error?.message ||
        "Failed to update policy. Please try again.";
      toast.error(String(serverMessage));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <PageContainer title="Loading policy…">
        <div className="space-y-4">
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </PageContainer>
    );
  }

  if (isError || !policy) {
    return (
      <PageContainer title="Policy not found">
        <div className="rounded-xl border border-dashed p-12 text-center">
          <AlertCircle className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
          <h2 className="text-lg font-bold">Document not accessible</h2>
          <Button variant="outline" size="sm" asChild className="mt-4">
            <Link href="/policies/repository">Back to registry</Link>
          </Button>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer
      title="Edit Registered Policy"
      description="Update registry metadata, identifiers, publication status, and document."
      actions={
        <Button variant="outline" asChild>
          <Link href={`/policies/repository/${policyId}`}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Cancel
          </Link>
        </Button>
      }
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-6">
          <Card className="shadow-sm border-primary/10 overflow-hidden">
            <CardHeader className="border-b bg-muted/30 pb-4">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                <CardTitle className="text-base">Policy Identity</CardTitle>
              </div>
              <CardDescription>
                Source draft identity is fixed; registry identifiers can be edited
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-5 space-y-5">
              <div className="p-4 rounded-lg bg-primary/5 border border-primary/10">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold uppercase text-muted-foreground">
                      Title
                    </p>
                    <p className="text-sm font-black text-foreground">
                      {form.title}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold uppercase text-muted-foreground">
                      Document Type
                    </p>
                    <Badge variant="outline" className="bg-background">
                      {form.type}
                    </Badge>
                  </div>
                  <div className="space-y-1 col-span-full">
                    <p className="text-[10px] font-bold uppercase text-muted-foreground">
                      Submitting Organization
                    </p>
                    <p className="text-sm font-medium">{form.organization}</p>
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="serialNumber">
                    Serial Number <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <Hash className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="serialNumber"
                      className="h-11 pl-9 font-mono"
                      value={form.serialNumber}
                      onChange={(e) => set("serialNumber", e.target.value)}
                      placeholder="ET-ORG-TYPE-YEAR-0001"
                    />
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Must be unique across the repository
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="versionCode">
                    Version Code <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="versionCode"
                    className="h-11 font-mono"
                    value={form.versionCode}
                    onChange={(e) => set("versionCode", e.target.value)}
                    placeholder="ET-ORG-TYPE-YEAR-0001_V1"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Must be unique across the repository
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-primary/10 overflow-hidden">
            <CardHeader className="border-b bg-muted/30 pb-4">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                <CardTitle className="text-base">Issue Type & Classification</CardTitle>
              </div>
              <CardDescription>
                Update the issue type and classification for this policy
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="issueType">Issue Type</Label>
                  <Select
                    value={form.issueType}
                    onValueChange={(value) => {
                      set("issueType", value);
                      set("classification", "");
                    }}
                  >
                    <SelectTrigger id="issueType" className="h-11 shadow-sm">
                      <SelectValue placeholder="Select issue type..." />
                    </SelectTrigger>
                    <SelectContent>
                      {issueTypes.length > 0 ? (
                        issueTypes.map((it) => (
                          <SelectItem key={it.id} value={String(it.id)}>
                            <div className="flex items-center gap-2">
                              <span className="font-bold">{it.name}</span>
                              <span className="text-[10px] text-muted-foreground uppercase">
                                ({it.acronym})
                              </span>
                            </div>
                          </SelectItem>
                        ))
                      ) : (
                        <div className="p-4 text-center text-xs text-muted-foreground">
                          No issue types found.
                        </div>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="classification">Classification</Label>
                  <Select
                    value={form.classification}
                    onValueChange={(value) => set("classification", value)}
                    disabled={!form.issueType}
                  >
                    <SelectTrigger id="classification" className="h-11 shadow-sm">
                      <SelectValue
                        placeholder={
                          form.issueType
                            ? "Select classification..."
                            : "Select issue type first"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {classifications.length > 0 ? (
                        classifications.map((c) => (
                          <SelectItem key={c.id} value={String(c.id)}>
                            <div className="flex items-center gap-2">
                              <span className="font-bold">{c.name}</span>
                              <span className="text-[10px] text-muted-foreground uppercase">
                                ({c.code})
                              </span>
                            </div>
                          </SelectItem>
                        ))
                      ) : (
                        <div className="p-4 text-center text-xs text-muted-foreground">
                          {form.issueType
                            ? "No classifications for this issue type."
                            : "Select an issue type first."}
                        </div>
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-primary/10 overflow-hidden">
            <CardHeader className="border-b bg-muted/30 pb-4">
              <div className="flex items-center gap-2">
                <UploadCloud className="h-4 w-4 text-primary" />
                <CardTitle className="text-base">Policy Document</CardTitle>
              </div>
              <CardDescription>
                Keep the current file or upload a replacement document
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-5 space-y-4">
              {policy.draftFile && !selectedFile && (
                <div className="flex items-center justify-between gap-4 rounded-xl border bg-muted/20 p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {policy.documentFileName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Current repository document
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <Input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx"
                className="sr-only"
                onChange={(event) =>
                  setSelectedFile(event.target.files?.[0] || null)
                }
              />

              {!selectedFile ? (
                <div
                  className="rounded-lg border-2 border-dashed border-muted-foreground/20 bg-muted/5 p-6 text-center cursor-pointer hover:border-primary/40"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <UploadCloud className="mx-auto mb-2 h-8 w-8 text-primary" />
                  <p className="text-sm font-bold">
                    Upload replacement document (optional)
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    PDF, DOC, or DOCX up to {MAX_FILE_SIZE_MB}MB
                  </p>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-4 rounded-xl border-2 bg-emerald-50/50 border-emerald-200 p-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-black text-emerald-900">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs font-medium text-emerald-700 mt-0.5">
                      {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB · READY
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-rose-500"
                    onClick={() => setSelectedFile(null)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-sm border-primary/10">
            <CardHeader className="border-b bg-muted/30 pb-4">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" />
                <CardTitle className="text-base">Operational Dates</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="pt-5 grid gap-4 sm:grid-cols-2">
              {[
                { id: "approvalDate", label: "Approval Date", field: "approvalDate" },
                {
                  id: "effectiveDate",
                  label: "Effective Date *",
                  field: "effectiveDate",
                },
                {
                  id: "nextReviewDate",
                  label: "Next Review Date",
                  field: "nextReviewDate",
                },
              ].map((item) => (
                <div key={item.id} className="space-y-2">
                  <Label htmlFor={item.id}>{item.label}</Label>
                  <StyledDatePicker
                    selected={(form as any)[item.field] ? new Date((form as any)[item.field] + "T00:00:00") : null}
                    onChange={(date) => set(item.field, date ? date.toISOString().split("T")[0] : "")}
                    placeholder="Select date"
                  />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="shadow-sm border-primary/10">
            <CardHeader className="border-b bg-muted/30 pb-4">
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-primary" />
                <CardTitle className="text-base">
                  Access Level & Visibility <span className="text-destructive text-sm">*</span>
                </CardTitle>
              </div>
              <CardDescription>
                Controls who is authorized to discover, view, and download this policy document across public and internal portals.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-5 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  {
                    value: "public",
                    label: "Public",
                    tag: "Open Access",
                    icon: Globe,
                    description:
                      "Indexed on the public search engine and publications portal. Anyone can discover, view, and download without signing in.",
                    className:
                      "border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50/70 dark:border-emerald-900/40 dark:bg-emerald-950/20",
                    selectedClassName:
                      "border-emerald-600 ring-2 ring-emerald-500/20 bg-emerald-50 dark:bg-emerald-950/40",
                  },
                  {
                    value: "restricted",
                    label: "Restricted",
                    tag: "Internal Staff Only",
                    icon: Lock,
                    description:
                      "Hidden from public search and anonymous visitors. Only authenticated institutional staff and directors can access and download.",
                    className:
                      "border-red-200 bg-red-50/40 hover:bg-red-50/70 dark:border-red-900/40 dark:bg-red-950/20",
                    selectedClassName:
                      "border-red-600 ring-2 ring-red-500/20 bg-red-50 dark:bg-red-950/40",
                  },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const selected = form.accessLevel === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => set("accessLevel", opt.value)}
                      className={cn(
                        "flex flex-col items-start gap-2.5 rounded-xl border-2 p-4 text-left transition-all cursor-pointer shadow-2xs",
                        opt.className,
                        selected ? opt.selectedClassName : "border-border/60 opacity-80 hover:opacity-100",
                      )}
                    >
                      <div className="flex items-center gap-2 w-full">
                        <div
                          className={cn(
                            "flex h-8 w-8 items-center justify-center rounded-lg",
                            opt.value === "public"
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300"
                              : "bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300",
                          )}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-bold text-foreground">
                              {opt.label}
                            </span>
                            <span className="text-[10px] font-semibold text-muted-foreground uppercase">
                              ({opt.tag})
                            </span>
                          </div>
                        </div>
                        {selected && (
                          <CheckCircle2
                            className={cn(
                              "h-4 w-4 shrink-0",
                              opt.value === "public" ? "text-emerald-600" : "text-red-600",
                            )}
                          />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {opt.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {form.accessLevel === "restricted" && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl border border-red-200/80 bg-red-50/50 dark:border-red-900/50 dark:bg-red-950/20 text-xs text-red-800 dark:text-red-300">
                  <Lock className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong>Restricted Policy Notice:</strong> This policy will be excluded from the public search engine (<code className="font-mono text-[11px] bg-red-100 dark:bg-red-900/40 px-1 py-0.5 rounded">/search</code>) and cannot be downloaded by unauthenticated users. Authenticated institutional staff can still view it in internal directories.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-5 xl:h-fit">
          {/* Prominent Publication Card */}
          <Card
            className={cn(
              "shadow-sm transition-all border-2 overflow-hidden",
              form.publishNow
                ? "border-emerald-500/40 bg-gradient-to-b from-emerald-50/60 via-card to-card dark:from-emerald-950/30"
                : "border-amber-500/40 bg-gradient-to-b from-amber-50/60 via-card to-card dark:from-amber-950/30",
            )}
          >
            <CardHeader className="pb-3 border-b bg-muted/20">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Publication Status
                </CardTitle>
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[10px] font-black uppercase tracking-wider gap-1.5 px-2.5 py-1 rounded-full shadow-2xs",
                    form.publishNow
                      ? "border-emerald-400 bg-emerald-500/15 text-emerald-800 dark:border-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-200"
                      : "border-amber-400 bg-amber-500/15 text-amber-800 dark:border-amber-600 dark:bg-amber-950/60 dark:text-amber-200",
                  )}
                >
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full animate-pulse",
                      form.publishNow ? "bg-emerald-600" : "bg-amber-600",
                    )}
                  />
                  {form.publishNow ? "Live in Registry" : "Unpublished Draft"}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="pt-4 space-y-4">
              {/* Standout Interactive Toggle Box */}
              <div
                onClick={() => set("publishNow", !form.publishNow)}
                className={cn(
                  "flex items-center justify-between gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all shadow-2xs select-none",
                  form.publishNow
                    ? "border-emerald-400/80 bg-emerald-50/90 hover:bg-emerald-100/70 dark:border-emerald-700 dark:bg-emerald-950/50"
                    : "border-amber-400/80 bg-amber-50/90 hover:bg-amber-100/70 dark:border-amber-700 dark:bg-amber-950/50",
                )}
              >
                <div className="space-y-1 min-w-0 pr-2">
                  <div className="flex items-center gap-1.5">
                    <Label className="text-xs font-black text-foreground cursor-pointer uppercase tracking-tight">
                      Publish in Registry
                    </Label>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-tight">
                    {form.publishNow
                      ? "Policy is published & accessible in repository search."
                      : "Policy is hidden from live search & public lists."}
                  </p>
                </div>
                <Switch
                  checked={form.publishNow}
                  onCheckedChange={(checked) => set("publishNow", checked)}
                  className="data-[state=checked]:bg-emerald-600 shrink-0 cursor-pointer scale-110"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-border/40">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Readiness Checklist
                </p>
                {READINESS.map((item) => (
                  <div key={item.key} className="flex items-center gap-2 text-xs">
                    {readinessMap[item.key] ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                    ) : (
                      <div className="h-3.5 w-3.5 rounded-full border-2 border-muted-foreground/30 shrink-0" />
                    )}
                    <span
                      className={
                        readinessMap[item.key]
                          ? "text-foreground font-medium"
                          : "text-muted-foreground"
                      }
                    >
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>

              <Button
                className="w-full mt-2 bg-primary hover:bg-primary/90 h-10 font-bold rounded-xl shadow-sm text-xs uppercase tracking-wider"
                onClick={handleSubmit}
                disabled={isSubmitting || !isReady}
              >
                {isSubmitting
                  ? "Saving..."
                  : isReady
                    ? "Save Changes"
                    : "Complete Form First"}
              </Button>
            </CardContent>
          </Card>
        </aside>
      </div>
    </PageContainer>
  );
}
