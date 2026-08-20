"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Award,
  BookOpen,
  Building,
  Calendar,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Link2,
  Paperclip,
  Share2,
  Sparkles,
  Tag,
  X,
  Zap,
  LayoutList,
  Hash,
  MessageSquare,
  Send,
  User,
  Loader2,
  GitBranch,
  History,
  ChevronDown,
  EyeOff,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { resolveFileUrl, downloadRemoteFile, extractFileName } from "@/lib/utils/resolve-file-url";
import { PdfViewerDialog } from "@/components/shared/pdf-viewer-dialog";
import { PdfViewer } from "@/components/shared/pdf-viewer";
import { WordViewer } from "@/components/shared/word-viewer";
import { getConceptNoteAttachmentKind } from "@/lib/utils/concept-note-attachments";
import { useQueryClient } from "@tanstack/react-query";
import { tokenStorage } from "@/api/client";
import type { SearchResultItem } from "@/lib/queries/search";
import DOMPurify from "dompurify";
import {
  getDocumentFeedbacks,
  submitDocumentFeedback,
  type DocumentFeedbackItem,
} from "@/api/services/document-feedback.service";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface SearchDocumentFullViewerProps {
  document: SearchResultItem | null;
  onClose: () => void;
}

function cleanOrgName(org?: string | null): string | null {
  if (!org) return null;
  const trimmed = org.trim();
  if (
    !trimmed ||
    trimmed === "—" ||
    trimmed === "--" ||
    trimmed === "-" ||
    trimmed === "string" ||
    trimmed.toLowerCase() === "n/a" ||
    trimmed.toLowerCase() === "none" ||
    trimmed.toLowerCase() === "null" ||
    trimmed.toLowerCase() === "undefined"
  ) {
    return null;
  }
  return trimmed;
}

/* ──────────────────────────────────────────────────────────────────────── */
/* Helper: detect HTML content                                              */
/* ──────────────────────────────────────────────────────────────────────── */
function isHtml(text: string) {
  return /<[a-z][\s\S]*>/i.test(text);
}

/* ──────────────────────────────────────────────────────────────────────── */
/* RichText: renders HTML or plain text                                     */
/* ──────────────────────────────────────────────────────────────────────── */
function RichText({ text, className }: { text: string; className?: string }) {
  if (isHtml(text)) {
    const cleanHtml = typeof window !== "undefined" ? DOMPurify.sanitize(text) : text;
    return (
      <div
        className={`prose prose-sm sm:prose-base dark:prose-invert max-w-none leading-relaxed ${className ?? ""}`}
        dangerouslySetInnerHTML={{ __html: cleanHtml }}
      />
    );
  }

  const paragraphs = text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split(/\n{2,}/)
    .map((para) => para.replace(/\n+/g, " ").trim())
    .filter(Boolean);

  return (
    <div className={`space-y-3 ${className ?? ""}`}>
      {paragraphs.map((para, idx) => (
        <p
          key={idx}
          className="text-sm sm:text-base leading-relaxed text-foreground/90 break-words text-justify sm:text-left"
        >
          {para}
        </p>
      ))}
    </div>
  );
}
/* ──────────────────────────────────────────────────────────────────────── */
/* checkIsLink: detect external web links                                  */
/* ──────────────────────────────────────────────────────────────────────── */
function checkIsLink(item: { url: string; type?: string }) {
  if (item.type === "link") return true;
  const resolved = resolveFileUrl(item.url) || item.url || "";
  if (/^https?:\/\//i.test(resolved) && !resolved.toLowerCase().includes(".pdf") && !resolved.toLowerCase().includes(".docx") && !resolved.toLowerCase().includes("/bff/media/")) {
    return true;
  }
  return false;
}

/* ──────────────────────────────────────────────────────────────────────── */
/* EmbeddedViewer: inline document previewer (PDF/Word/Link/Fallback)       */
/* ──────────────────────────────────────────────────────────────────────── */
function EmbeddedViewer({ url, title, type, onDownload }: { url: string; title: string; type?: string; onDownload?: (url: string) => void }) {
  if (!url) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed py-16 text-center bg-card">
        <FileText className="mb-3 h-10 w-10 text-muted-foreground/40" />
        <p className="font-medium text-muted-foreground">No file attached</p>
      </div>
    );
  }

  const isLink = type === "link" || checkIsLink({ url, type });
  const targetUrl = isLink ? (url.startsWith("http") ? url : resolveFileUrl(url) || url) : resolveFileUrl(url) || url;

  if (isLink) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-primary/20 bg-card p-12 text-center shadow-xs">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20">
          <Globe className="h-8 w-8 text-primary" />
        </div>
        <div className="max-w-lg text-center space-y-1.5">
          <Badge variant="secondary" className="mb-1 uppercase text-[10px] font-extrabold tracking-wider bg-primary/10 text-primary border-primary/20">
            External Publication & Deliverable Link
          </Badge>
          <h4 className="text-base font-bold text-foreground leading-snug">{title}</h4>
          <p className="text-xs text-muted-foreground font-mono truncate max-w-md mx-auto">{targetUrl}</p>
        </div>
        <Button
          type="button"
          className="rounded-xl font-bold gap-2 px-6 shadow-sm"
          onClick={() => window.open(targetUrl, "_blank", "noopener,noreferrer")}
        >
          <ExternalLink className="h-4 w-4" />
          Open Link
        </Button>
      </div>
    );
  }

  const resolvedUrl = targetUrl;
  const kind = getConceptNoteAttachmentKind(resolvedUrl);

  if (kind === "pdf") {
    return (
      <div className="overflow-hidden rounded-2xl border border-primary/20 shadow-xs bg-card">
        <PdfViewer url={resolvedUrl} title={title} className="h-[650px] w-full" />
      </div>
    );
  }

  if (kind === "word") {
    return (
      <div className="overflow-hidden rounded-2xl border border-primary/20 bg-[#ededed] dark:bg-muted/30 shadow-xs">
        <WordViewer url={resolvedUrl} title={title} className="h-[650px] w-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border bg-card p-12 text-center shadow-2xs">
      <FileText className="h-12 w-12 text-primary" />
      <div>
        <p className="font-bold text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground mt-1">
          This document type cannot be embedded directly in the browser preview.
        </p>
      </div>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-xl"
          onClick={() => window.open(resolvedUrl, "_blank", "noopener,noreferrer")}
        >
          <ExternalLink className="mr-2 h-4 w-4" /> Open File
        </Button>
        <Button
          type="button"
          size="sm"
          className="rounded-xl"
          onClick={() => downloadRemoteFile(resolvedUrl, extractFileName(resolvedUrl))}
        >
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────────────── */


/* ──────────────────────────────────────────────────────────────────────── */
/* FileCard: individual file / link entry                                   */
/* ──────────────────────────────────────────────────────────────────────── */
function FileCard({
  fileItem,
  onPreview,
  onDownload,
}: {
  fileItem: { label: string; url: string; type: string; grade?: string };
  onPreview: (url: string, title: string) => void;
  onDownload?: (url: string) => void;
}) {
  const isLink = fileItem.type === "link" || checkIsLink(fileItem);
  const targetUrl = isLink && fileItem.url.startsWith("http") ? fileItem.url : resolveFileUrl(fileItem.url) || fileItem.url;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="group relative flex flex-col gap-3 rounded-2xl border border-border/60 bg-card p-4 hover:border-primary/40 hover:shadow-md transition-all duration-200"
    >
      {/* Icon + label row */}
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/8 border border-primary/15">
          {isLink ? (
            <Globe className="h-4.5 w-4.5 text-primary" />
          ) : (
            <FileText className="h-4.5 w-4.5 text-primary" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-foreground leading-snug truncate">{fileItem.label}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {isLink ? "External Link" : "PDF Document"}
          </p>
        </div>
        {fileItem.grade && (
          <Badge
            variant="secondary"
            className="shrink-0 text-[9px] font-extrabold uppercase px-1.5 py-0.5 gap-1 border border-amber-200 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800"
          >
            <Award className="h-2.5 w-2.5" />
            {fileItem.grade}
          </Badge>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 pt-1 border-t border-border/40">
        {!isLink && targetUrl && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs font-semibold gap-1.5 rounded-xl flex-1 hover:bg-primary/5 hover:border-primary/40 transition-colors"
            onClick={() => onPreview(targetUrl, fileItem.label)}
          >
            <Eye className="h-3.5 w-3.5" />
            Preview
          </Button>
        )}
        {targetUrl && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="h-8 text-xs font-semibold gap-1.5 rounded-xl flex-1 transition-colors"
            onClick={() => {
              if (isLink) {
                window.open(targetUrl, "_blank", "noopener,noreferrer");
              } else {
                onDownload?.(targetUrl);
                downloadRemoteFile(targetUrl, extractFileName(targetUrl));
              }
            }}
          >
            {isLink ? <ExternalLink className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
            {isLink ? "Open" : "Download"}
          </Button>
        )}
      </div>
    </motion.div>
  );
}

/* ──────────────────────────────────────────────────────────────────────── */
/* MetaRow: a single metadata item in the sidebar panel                    */
/* ──────────────────────────────────────────────────────────────────────── */
function MetaRow({ label, value, accent }: { label: string; value: React.ReactNode; accent?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 border-b border-border/40 last:border-0">
      <span className="text-xs text-muted-foreground shrink-0">{label}</span>
      <span className={`text-xs font-bold text-right ${accent ? "text-emerald-600 dark:text-emerald-400 uppercase" : "text-foreground"}`}>
        {value}
      </span>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════ */
/* MAIN COMPONENT                                                            */
/* ══════════════════════════════════════════════════════════════════════════ */
export function SearchDocumentFullViewer({ document, onClose }: SearchDocumentFullViewerProps) {
  const [copied, setCopied] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [activeDocKey, setActiveDocKey] = useState<number>(0);
  const queryClient = useQueryClient();

  const [localDownloadCount, setLocalDownloadCount] = useState<number>(
    (document?.metadata?.download_count as number) ?? 0
  );

  useEffect(() => {
    if (document?.metadata?.download_count !== undefined) {
      setLocalDownloadCount(document.metadata.download_count as number);
    }
  }, [document?.metadata?.download_count]);

  const handleTrackDownload = async () => {
    if (!document) return;
    try {
      const token = tokenStorage.get();
      const headers: HeadersInit = { "Content-Type": "application/json", accept: "application/json" };
      if (token) headers.Authorization = `Bearer ${token}`;
      let url = `/bff/v1/final-submissions/${document.id}/download/`;
      if (document.source === "policy_repository") {
        url = `/bff/v1/policy-repository/${document.id}/download/`;
      } else if (document.source === "external_research") {
        url = `/bff/v1/external-research/${document.id}/download/`;
      }
      const res = await fetch(url, { method: "POST", headers });
      if (res.ok) {
        const json = await res.json();
        const updatedCount = json?.data?.download_count;

        if (typeof updatedCount === "number") {
          setLocalDownloadCount(updatedCount);

          queryClient.setQueriesData<any>({ queryKey: ["unified-search"] }, (oldData: any) => {
            if (!oldData) return oldData;
            const targetResults = Array.isArray(oldData.results)
              ? oldData.results
              : Array.isArray(oldData.data?.results)
                ? oldData.data.results
                : null;

            if (!targetResults) return oldData;

            const updatedResults = targetResults.map((docItem: SearchResultItem) =>
              docItem.id === document.id && docItem.source === document.source
                ? {
                  ...docItem,
                  metadata: {
                    ...(docItem.metadata || {}),
                    download_count: updatedCount,
                  },
                }
                : docItem
            );

            if (Array.isArray(oldData.results)) {
              return { ...oldData, results: updatedResults };
            }
            return { ...oldData, data: { ...oldData.data, results: updatedResults } };
          });
        } else {
          setLocalDownloadCount((prev) => prev + 1);
        }
      } else {
        setLocalDownloadCount((prev) => prev + 1);
      }

      queryClient.invalidateQueries({ queryKey: ["public-overview"] });
      queryClient.invalidateQueries({ queryKey: ["unified-search"] });
      queryClient.invalidateQueries({ queryKey: ["external-research"] });
      queryClient.invalidateQueries({ queryKey: ["final-submissions"] });
    } catch {
      setLocalDownloadCount((prev) => prev + 1);
    }
  };

  // Lock body scroll to prevent double scrollbars when detail viewer is active
  useEffect(() => {
    if (typeof window === "undefined") return;
    const originalStyle = window.document.body.style.overflow;
    window.document.body.style.overflow = "hidden";
    return () => {
      window.document.body.style.overflow = originalStyle;
    };
  }, []);

  if (!document) return null;

  const meta = document.metadata || {};
  const isPolicy =
    document.source === "policy_repository" ||
    document.source_type === "policy" ||
    meta.source_type === "policy_repository" ||
    meta.source_type === "policy";

  // Policy version history state
  const versions: any[] = useMemo(() => {
    const vList = meta.versions || meta.version_history || [];
    return Array.isArray(vList) ? vList : [];
  }, [meta.versions, meta.version_history]);

  const [selectedVersionIdx, setSelectedVersionIdx] = useState<number>(0);
  const [showArchivedVersions, setShowArchivedVersions] = useState<boolean>(false);

  useEffect(() => {
    setSelectedVersionIdx(0);
    setShowArchivedVersions(false);
    setActiveDocKey(0);
  }, [document?.id, document?.source]);

  const currentActiveIdx = useMemo(() => {
    if (!versions.length) return 0;
    const idx = versions.findIndex((v: any) => v.is_current);
    return idx >= 0 ? idx : 0;
  }, [versions]);

  const activeVersion = versions[selectedVersionIdx] || versions[currentActiveIdx] || null;
  const isViewingArchived = Boolean(activeVersion && !activeVersion.is_current && versions.length > 1);
  const currentVersionCode = activeVersion?.version_code || activeVersion?.version || meta.version_code || null;
  const currentSummaryOfChanges = activeVersion?.summary_of_changes ?? meta.summary_of_changes ?? "";

  const archivedVersions = useMemo(() => {
    return versions.filter((v: any, idx: number) => !v.is_current && idx !== currentActiveIdx);
  }, [versions, currentActiveIdx]);

  const isExternal =
    !isPolicy &&
    Boolean(
      document.is_external ??
      meta.is_external ??
      (document.source_type === "external_research" ||
        document.source === "external_research" ||
        meta.source_type === "external_research" ||
        meta.external_research_id ||
        meta.external_research)
    );

  const serialVal = isPolicy
    ? (meta.serial_number || meta.serialNumber || meta.serial_no || meta.serial || (document as any).serial_number || (document as any).serialNumber || null)
    : null;

  const sourceBadgeLabel = isPolicy
    ? "Policy"
    : isExternal
      ? "External Research"
      : "Internal Research";

  const sourceIndexLabel = isPolicy
    ? "Policy Repository"
    : isExternal
      ? "External Research"
      : "Internal Research";

  const rawDocType = document.document_type?.trim();
  const displayDocType =
    rawDocType &&
      !["policy_repository", "research_output", "document"].includes(rawDocType.toLowerCase())
      ? rawDocType
      : sourceBadgeLabel;

  // Executive summary & Abstract resolution (ensures policy executive summaries are never lost)
  const execSummaryText = meta.executive_summary || (isPolicy ? meta.abstract : "") || "";
  const abstractText = meta.abstract || (isPolicy ? "" : meta.executive_summary) || "";
  const organization = cleanOrgName(meta.organization) || cleanOrgName(document.subtitle) || null;
  const doi = meta.doi || "";
  const ndmcRef = meta.ndmc_submission_reference || "";

  /* ── Files & Deliverables (Populated dynamically from backend response) ── */
  const rawExtLink = meta.publication_link || meta.publication_url || meta.external_url || meta.external_link || meta.website;
  const extPubLink = rawExtLink && rawExtLink !== "#" ? rawExtLink : null;

  const rawFiles: Array<{ label: string; url: string; type: string; grade?: string }> =
    meta.public_files && Array.isArray(meta.public_files) && meta.public_files.length > 0
      ? meta.public_files.map((f: any) => ({
        label: f.label || (f.type === "link" ? (isExternal ? "External Publication Link" : "Publication Link") : "Document File"),
        url: f.url,
        type: f.type || (checkIsLink(f) ? "link" : "pdf"),
        grade: f.grade,
      }))
      : [];

  // If a specific version is selected with its own document file, ensure it's available in publicFiles
  if (isPolicy && activeVersion?.file_url && activeVersion.file_url !== "#") {
    const verLabel = `Official Policy Document (${activeVersion.version || activeVersion.version_code || "Selected Version"})`;
    const existingIdx = rawFiles.findIndex((f) => f.label.includes("Official Policy Document") || f.label.includes("Policy Document"));
    if (existingIdx >= 0) {
      rawFiles[existingIdx] = {
        label: verLabel,
        url: activeVersion.file_url,
        type: "pdf",
      };
    } else {
      rawFiles.unshift({
        label: verLabel,
        url: activeVersion.file_url,
        type: "pdf",
      });
    }
  }

  // Fallback ONLY if backend meta.public_files is empty
  if (rawFiles.length === 0) {
    if (document.file_url && document.file_url !== "#") {
      rawFiles.push({ label: `${document.document_type || "Primary"} Document`, url: document.file_url, type: "pdf" });
    }
    if (meta.file_url && meta.file_url !== "#" && !rawFiles.some((f) => f.url === meta.file_url)) {
      rawFiles.push({ label: "Proposal Document File", url: meta.file_url, type: "pdf" });
    }
    if (meta.policy_brief_url && meta.policy_brief_url !== "#" && !rawFiles.some((f) => f.url === meta.policy_brief_url)) {
      rawFiles.push({ label: "Policy Brief", url: meta.policy_brief_url, type: "pdf" });
    }
    if (meta.supplementary_url && meta.supplementary_url !== "#" && !rawFiles.some((f) => f.url === meta.supplementary_url)) {
      rawFiles.push({ label: "Supplementary Document", url: meta.supplementary_url, type: "pdf" });
    }
    if (rawExtLink && rawExtLink !== "#" && !rawFiles.some((f) => f.url === rawExtLink)) {
      rawFiles.push({ label: isExternal ? "External Publication Link" : "Publication Link", url: rawExtLink, type: "link" });
    }
  }

  const publicFiles = rawFiles.filter((f) => Boolean(f.url && f.url !== "#"));

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return "N/A";
    try {
      return new Date(dateStr).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const handleCopyCitation = () => {
    const orgPart = organization ? `${organization}. ` : "";
    const citation = `${document.title}. ${orgPart}Published: ${formatDate(document.date)}.${doi ? ` DOI: ${doi}.` : ""}`;
    void navigator.clipboard.writeText(citation);
    setCopied(true);
    toast.success("Citation copied to clipboard!");
    setTimeout(() => setCopied(false), 2500);
  };

  /* ── Reader Feedback State ── */
  const [feedbacksList, setFeedbacksList] = useState<DocumentFeedbackItem[]>([]);
  const [isFeedbacksLoading, setIsFeedbacksLoading] = useState(false);
  const [feedbackOrgName, setFeedbackOrgName] = useState("");
  const [feedbackUsagePurpose, setFeedbackUsagePurpose] = useState("");
  const [feedbackComments, setFeedbackComments] = useState("");
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);

  const fetchFeedbacks = useCallback(async () => {
    if (!document?.id) return;
    setIsFeedbacksLoading(true);
    try {
      const list = await getDocumentFeedbacks({
        document_id: String(document.id),
        document_source: document.source,
      });
      setFeedbacksList(list);
    } catch (err) {
      console.error("Failed to fetch document feedback:", err);
    } finally {
      setIsFeedbacksLoading(false);
    }
  }, [document?.id, document?.source]);

  useEffect(() => {
    fetchFeedbacks();
  }, [fetchFeedbacks]);

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackOrgName.trim() || !feedbackUsagePurpose.trim() || !feedbackComments.trim() || !document) {
      toast.error("Please complete all required feedback fields.");
      return;
    }

    setIsSubmittingFeedback(true);
    try {
      await submitDocumentFeedback({
        document_id: String(document.id),
        document_title: document.title,
        document_source: document.source,
        organization_name: feedbackOrgName.trim(),
        usage_purpose: feedbackUsagePurpose.trim(),
        feedback: feedbackComments.trim(),
      });
      setFeedbackOrgName("");
      setFeedbackUsagePurpose("");
      setFeedbackComments("");
      setFeedbackSuccess(true);
      toast.success("Thank you! Your feedback has been posted.");
      fetchFeedbacks();
      setTimeout(() => setFeedbackSuccess(false), 4000);
    } catch (err: any) {
      console.error("Failed to submit feedback:", err?.message || err?.data?.message || err);
      toast.error(err?.message || "Could not submit feedback. Please try again.");
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  /* ── Tab list ── */
  const dynamicFilesTabLabel = meta.files_tab_label || (isPolicy ? "Policy Documents & Drafts" : "Deliverables, Files & Links");
  const tabs = [
    { value: "overview", label: "Overview", icon: BookOpen },
    { value: "files", label: `${dynamicFilesTabLabel} (${publicFiles.length})`, icon: Paperclip },
    { value: "feedback", label: `Feedback (${feedbacksList.length})`, icon: MessageSquare },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex flex-col bg-background overflow-hidden"
    >
      {/* ── TOP NAVIGATION BAR ── */}
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border/70 bg-background px-4 sm:px-6 py-3 shadow-xs shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="rounded-xl gap-1.5 text-xs font-bold shrink-0 hover:bg-muted"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Back to Search</span>
          </Button>
          <Separator orientation="vertical" className="h-5 shrink-0 hidden sm:block" />
          {isPolicy ? (
            <Badge className="shrink-0 rounded-md px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
              Policy
            </Badge>
          ) : isExternal ? (
            <Badge className="shrink-0 rounded-md px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider bg-sky-500/10 text-sky-700 dark:text-sky-400 border border-sky-500/20">
              External Research
            </Badge>
          ) : (
            <Badge className="shrink-0 rounded-md px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border border-indigo-500/20">
              Internal Research
            </Badge>
          )}
          <span className="text-xs font-semibold text-foreground truncate hidden md:block max-w-md">
            {document.title}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {extPubLink && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const resolved = resolveFileUrl(extPubLink) || extPubLink;
                window.open(resolved, "_blank", "noopener,noreferrer");
              }}
              className="rounded-xl text-xs font-semibold gap-1.5 h-8 border-primary/30 text-primary hover:bg-primary/10"
            >
              <Globe className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {isExternal ? "External Publication" : "Publication Link"}
              </span>
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopyCitation}
            className="rounded-xl text-xs font-semibold gap-1.5 h-8"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{copied ? "Copied!" : "Cite"}</span>
          </Button>

          {document.file_url && document.file_url !== "#" && (
            <Button
              type="button"
              size="sm"
              onClick={async () => {
                try {
                  const token = tokenStorage.get();
                  const headers: HeadersInit = { "Content-Type": "application/json", accept: "application/json" };
                  if (token) headers.Authorization = `Bearer ${token}`;
                  const url = document.source === "policy_repository"
                    ? `/bff/v1/policy-repository/${document.id}/download/`
                    : `/bff/v1/final-submissions/${document.id}/download/`;
                  await fetch(url, { method: "POST", headers });
                  queryClient.invalidateQueries({ queryKey: ["final-submissions"] });
                  queryClient.invalidateQueries({ queryKey: ["public-overview"] });
                } catch {
                  // Best effort
                } finally {
                  const resolved = resolveFileUrl(document.file_url);
                  if (resolved) downloadRemoteFile(resolved, extractFileName(resolved));
                }
              }}
              className="rounded-xl text-xs font-bold gap-1.5 h-8 shadow-sm"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Download</span>
            </Button>
          )}

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </header>

      {/* ── SCROLLABLE MAIN AREA ── */}
      <div className="flex-1 overflow-y-auto overscroll-contain scroll-smooth [will-change:scroll-position]">
        <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">

          {/* ── HERO SECTION ── */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.05 }}
            className="relative rounded-3xl overflow-hidden border border-border/60 shadow-md mb-8"
          >
            {/* Gradient accent strip */}
            <div className={`absolute inset-x-0 top-0 h-1 ${isPolicy ? "bg-gradient-to-r from-blue-500 via-cyan-400 to-blue-500" : "bg-gradient-to-r from-violet-500 via-purple-400 to-fuchsia-500"}`} />

            <div className="bg-gradient-to-br from-card via-card to-muted/30 p-6 sm:p-8 lg:p-10">
              {/* Meta row */}
              <div className="flex flex-wrap items-center gap-2 mb-4">
                {isPolicy ? (
                  <Badge className="rounded-lg text-[10px] font-extrabold uppercase tracking-wide px-2.5 py-0.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                    {sourceBadgeLabel}
                  </Badge>
                ) : isExternal ? (
                  <Badge className="rounded-lg text-[10px] font-extrabold uppercase tracking-wide px-2.5 py-0.5 bg-sky-500/10 text-sky-700 dark:text-sky-400 border border-sky-500/20">
                    {sourceBadgeLabel}
                  </Badge>
                ) : (
                  <Badge className="rounded-lg text-[10px] font-extrabold uppercase tracking-wide px-2.5 py-0.5 bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border border-indigo-500/20">
                    {sourceBadgeLabel}
                  </Badge>
                )}
                <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-primary/70" />
                  {formatDate(activeVersion?.effective_date || document.date)}
                </span>
                {currentVersionCode && (
                  <Badge variant="outline" className="text-[10px] font-mono font-bold rounded-lg gap-1 border-primary/30 text-primary bg-primary/5">
                    <GitBranch className="h-2.5 w-2.5" />
                    {currentVersionCode}
                  </Badge>
                )}
                {doi && (
                  <Badge variant="secondary" className="text-[10px] font-mono rounded-lg gap-1">
                    <Hash className="h-2.5 w-2.5" />
                    {doi}
                  </Badge>
                )}
                {ndmcRef && (
                  <Badge variant="secondary" className="text-[10px] font-mono rounded-lg gap-1">
                    <Tag className="h-2.5 w-2.5" />
                    {ndmcRef}
                  </Badge>
                )}
              </div>

              {/* Title */}
              <h1 className="text-xl sm:text-2xl lg:text-4xl font-black text-foreground tracking-tight leading-tight mb-3">
                {document.title}
              </h1>

              {/* Organization */}
              {organization && (
                <p className="flex items-center gap-2 text-sm text-muted-foreground font-semibold">
                  <Building className="h-4 w-4 text-primary/70 shrink-0" />
                  {organization}
                </p>
              )}

              {/* AI-matched chunk teaser */}
              {(document.matched_chunk_text || document.executive_summary || document.abstract || document.snippet) && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="mt-5 rounded-2xl border border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/20 p-4"
                >
                  <p className="text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 mb-2">
                    <Sparkles className="h-3.5 w-3.5" />
                    RPDMS AI Context
                  </p>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 font-mono leading-relaxed italic line-clamp-3">
                    "{document.matched_chunk_text || document.executive_summary || document.abstract || document.snippet}"
                  </p>
                </motion.div>
              )}
            </div>
          </motion.section>

          {/* ── TWO-COLUMN LAYOUT ── */}
          <div className="grid gap-6 lg:grid-cols-12 items-start">

            {/* ── LEFT: TABBED CONTENT (8 cols when overview, 12 cols when files) ── */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.12 }}
              className={activeTab === "files" ? "lg:col-span-12" : "lg:col-span-8"}
            >
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">

                {/* Tab bar */}
                <div className="mb-4 overflow-x-auto scrollbar-none">
                  <TabsList className="inline-flex h-11 rounded-2xl border border-border/60 bg-muted/50 p-1 gap-0.5">
                    {tabs.map(({ value, label, icon: Icon }) => (
                      <TabsTrigger
                        key={value}
                        value={value}
                        className="rounded-xl px-3.5 py-2 text-xs font-bold gap-1.5 whitespace-nowrap data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:text-foreground text-muted-foreground transition-all"
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        {label}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </div>

                {/* ── Tab: Overview ── */}
                <TabsContent value="overview" className="mt-0 space-y-6">
                  {isPolicy ? (
                    <>
                      {/* Executive Summary Card for Policy */}
                      <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                        <div className="flex items-center gap-2.5 border-b border-border/60 bg-muted/30 px-5 py-3.5">
                          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10">
                            <LayoutList className="h-3.5 w-3.5 text-primary" />
                          </div>
                          <div>
                            <h2 className="text-sm font-bold text-foreground">Executive Summary</h2>
                          </div>
                        </div>
                        <div className="p-5 sm:p-6">
                          {execSummaryText ? (
                            <RichText
                              text={execSummaryText}
                              className="text-foreground/90 font-medium"
                            />
                          ) : abstractText ? (
                            <RichText
                              text={abstractText}
                              className="text-foreground/90 font-medium"
                            />
                          ) : (
                            <div className="flex flex-col items-center justify-center py-10 text-center gap-2">
                              <LayoutList className="h-8 w-8 text-muted-foreground/40" />
                              <p className="text-sm text-muted-foreground italic">No executive summary available for this policy.</p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Abstract Card (if distinct from Executive Summary) */}
                      {abstractText && abstractText !== execSummaryText && (
                        <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                          <div className="flex items-center gap-2.5 border-b border-border/60 bg-muted/30 px-5 py-3.5">
                            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10">
                              <BookOpen className="h-3.5 w-3.5 text-primary" />
                            </div>
                            <div>
                              <h2 className="text-sm font-bold text-foreground">Abstract</h2>
                            </div>
                          </div>
                          <div className="p-5 sm:p-6">
                            <RichText text={abstractText} className="text-foreground/90 font-medium" />
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      {/* Abstract Card for Research */}
                      <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                        <div className="flex items-center gap-2.5 border-b border-border/60 bg-muted/30 px-5 py-3.5">
                          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10">
                            <BookOpen className="h-3.5 w-3.5 text-primary" />
                          </div>
                          <div>
                            <h2 className="text-sm font-bold text-foreground">Abstract</h2>
                          </div>
                        </div>
                        <div className="p-5 sm:p-6">
                          {abstractText ? (
                            <RichText
                              text={abstractText}
                              className="text-foreground/90 font-medium"
                            />
                          ) : (
                            <div className="flex flex-col items-center justify-center py-10 text-center gap-2">
                              <BookOpen className="h-8 w-8 text-muted-foreground/40" />
                              <p className="text-sm text-muted-foreground italic">No abstract available for this record.</p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Executive Summary Card (if distinct) */}
                      {execSummaryText && execSummaryText !== abstractText && (
                        <div className="rounded-2xl border border-border/70 bg-card overflow-hidden shadow-xs">
                          <div className="flex items-center gap-2.5 border-b border-border/60 bg-muted/30 px-5 py-3.5">
                            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10">
                              <LayoutList className="h-3.5 w-3.5 text-primary" />
                            </div>
                            <div>
                              <h2 className="text-sm font-bold text-foreground">Executive Summary</h2>
                            </div>
                          </div>
                          <div className="p-5 sm:p-6">
                            <RichText text={execSummaryText} className="text-foreground/90 font-medium" />
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </TabsContent>

                {/* ── Tab: Policy Documents & Drafts / Files & Preview ── */}
                <TabsContent value="files" className="mt-0 space-y-6">
                  {/* Policy Version Switcher & Revision Bar */}
                  {isPolicy && versions.length > 0 && (
                    <div className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5 shadow-2xs space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                            <GitBranch className="h-4 w-4" />
                          </div>
                          <div>
                            <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                              Policy Document Version Edition
                            </span>
                            <p className="text-[11px] text-muted-foreground">
                              Select a version to inspect its official files and review revision history.
                            </p>
                          </div>
                        </div>

                        {/* Dropdown Selector */}
                        {versions.length > 1 ? (
                          <div className="flex items-center gap-2">
                            <Select
                              value={String(selectedVersionIdx)}
                              onValueChange={(val) => {
                                const nextIdx = parseInt(val, 10);
                                setSelectedVersionIdx(nextIdx);
                                setActiveDocKey(0);
                              }}
                            >
                              <SelectTrigger className="h-8 text-xs font-semibold rounded-xl bg-background border-border/80 min-w-[210px] shadow-2xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent align="end" className="rounded-xl shadow-lg border-border/80">
                                {versions.map((ver: any, idx: number) => {
                                  const isCur = ver.is_current || idx === currentActiveIdx;
                                  const vCode = ver.version_code || ver.version || `Version ${idx + 1}`;
                                  return (
                                    <SelectItem key={ver.id || idx} value={String(idx)} className="text-xs">
                                      <div className="flex items-center gap-2">
                                        <span
                                          className={cn(
                                            "size-2 rounded-full shrink-0",
                                            isCur ? "bg-emerald-500" : "bg-amber-500"
                                          )}
                                        />
                                        <span className="font-semibold">{vCode}</span>
                                        <span className="text-[10px] text-muted-foreground">
                                          {isCur ? "(Active Current)" : "(Archived)"}
                                        </span>
                                      </div>
                                    </SelectItem>
                                  );
                                })}
                              </SelectContent>
                            </Select>
                          </div>
                        ) : (
                          <Badge
                            variant="outline"
                            className="text-[10px] font-bold border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 font-mono"
                          >
                            {currentVersionCode || "Active Edition"}
                          </Badge>
                        )}
                      </div>

                      {/* Archived Version Notice Banner */}
                      {isViewingArchived && (
                        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-amber-200 bg-amber-50/80 text-amber-900 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-200 text-xs">
                          <div className="flex items-center gap-2">
                            <History className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                            <span className="font-medium">
                              Viewing archived historical edition ({currentVersionCode || `Version ${selectedVersionIdx + 1}`}).
                            </span>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedVersionIdx(currentActiveIdx);
                              setActiveDocKey(0);
                            }}
                            className="h-6.5 text-[11px] font-semibold rounded-lg gap-1.5 border-amber-300 bg-white hover:bg-amber-100 dark:bg-amber-900/40 dark:hover:bg-amber-800 text-amber-900 dark:text-amber-100 shadow-2xs cursor-pointer"
                          >
                            <RotateCcw className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                            Return to Active Version
                          </Button>
                        </div>
                      )}

                      {/* Collapsible Version Revision Notes */}
                      {currentSummaryOfChanges && (
                        <div className="pt-2 border-t border-border/40">
                          <details className="group text-xs text-muted-foreground">
                            <summary className="font-semibold text-foreground cursor-pointer hover:text-primary transition-colors flex items-center gap-1.5 select-none py-1">
                              <ChevronDown className="h-3.5 w-3.5 transition-transform duration-200 group-open:rotate-180 text-muted-foreground shrink-0" />
                              <span>Version Revision Notes & Changelog ({currentVersionCode || "Current Edition"})</span>
                            </summary>
                            <div className="mt-2.5 p-3.5 rounded-xl bg-muted/40 border border-border/40 text-foreground leading-relaxed">
                              <RichText text={currentSummaryOfChanges} className="text-foreground/90 font-medium text-xs sm:text-sm" />
                            </div>
                          </details>
                        </div>
                      )}
                    </div>
                  )}

                  {publicFiles.length > 0 ? (
                    <div className="space-y-5">
                      {/* Document Sub-navigation Pills */}
                      {publicFiles.length > 1 && (
                        <div className="flex flex-wrap items-center justify-between gap-3 bg-card p-2.5 rounded-2xl border border-border/60 shadow-2xs">
                          <div className="flex flex-wrap items-center gap-1.5 bg-muted/60 p-1 rounded-xl border border-border/50 w-full sm:w-auto">
                            {publicFiles.map((fileItem, idx) => {
                              const isActive = idx === activeDocKey;
                              const resolved = resolveFileUrl(fileItem.url) || fileItem.url || "";
                              const isItemLink = fileItem.type === "link" || checkIsLink(fileItem);
                              const kind = getConceptNoteAttachmentKind(resolved);
                              return (
                                <Button
                                  key={idx}
                                  type="button"
                                  variant={isActive ? "default" : "ghost"}
                                  size="sm"
                                  className="h-8 text-xs font-semibold rounded-lg gap-2"
                                  onClick={() => setActiveDocKey(idx)}
                                >
                                  {isItemLink ? <Globe className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}
                                  {fileItem.label}
                                  <Badge
                                    variant={isActive ? "secondary" : "outline"}
                                    className="text-[9px] uppercase px-1.5 py-0 font-bold"
                                  >
                                    {isItemLink ? "LINK" : kind.toUpperCase()}
                                  </Badge>
                                </Button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Inline Document Previewer */}
                      {publicFiles[activeDocKey]?.url ? (
                        <EmbeddedViewer
                          url={publicFiles[activeDocKey].url}
                          title={publicFiles[activeDocKey].label}
                          type={publicFiles[activeDocKey].type}
                          onDownload={handleTrackDownload}
                        />
                      ) : (
                        <div className="p-12 text-center border-2 border-dashed rounded-2xl bg-muted/20">
                          <FileText className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                          <h3 className="font-bold text-muted-foreground">No File Selected</h3>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-16 text-center border border-dashed rounded-2xl bg-card gap-2">
                      <Paperclip className="h-10 w-10 text-muted-foreground/30" />
                      <p className="text-sm font-semibold text-muted-foreground">No public files available</p>
                      <p className="text-xs text-muted-foreground/70">Files may be restricted or not yet uploaded.</p>
                    </div>
                  )}
                </TabsContent>

                {/* ── Tab: Reader Feedback & Usage Comments ── */}
                <TabsContent value="feedback" className="mt-0 space-y-6">
                  {/* Modern Minimalist Feedback Form */}
                  <div className="rounded-2xl border border-border/60 bg-card/60 backdrop-blur-xs p-5 sm:p-6 space-y-4 shadow-2xs">
                    <div className="flex items-center justify-between border-b border-border/40 pb-3">
                      <div>
                        <h2 className="text-sm font-semibold text-foreground tracking-tight flex items-center gap-2">
                          <MessageSquare className="h-4 w-4 text-primary" />
                          Share Your Feedback
                        </h2>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Share your feedback and how this document was used (No login required).
                        </p>
                      </div>
                    </div>

                    <form onSubmit={handleSubmitFeedback} className="space-y-3.5">
                      {feedbackSuccess && (
                        <div className="p-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300 text-xs font-medium flex items-center gap-2">
                          <Check className="h-4 w-4 text-emerald-500 shrink-0" />
                          <span>Thank you! Your feedback has been published to the thread.</span>
                        </div>
                      )}

                      {/* Line 1: Organization Name */}
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-foreground/80 flex items-center gap-1.5">
                          <Building className="h-3.5 w-3.5 text-primary" />
                          Organization <span className="text-red-500/80">*</span>
                        </label>
                        <Input
                          required
                          placeholder="e.g. Ministry of Health, EPHI, Addis Ababa University..."
                          value={feedbackOrgName}
                          onChange={(e) => setFeedbackOrgName(e.target.value)}
                          className="h-9 rounded-xl border-border/60 bg-background text-xs placeholder:text-muted-foreground/50 focus-visible:ring-1 focus-visible:ring-primary/30"
                        />
                      </div>

                      {/* Line 2: Purpose of Use (on next line) */}
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-foreground/80 flex items-center gap-1.5">
                          <Tag className="h-3.5 w-3.5 text-primary" />
                          For What Purpose You Used <span className="text-red-500/80">*</span>
                        </label>
                        <Input
                          required
                          placeholder="e.g. Policy formulation, academic research, technical guidelines..."
                          value={feedbackUsagePurpose}
                          onChange={(e) => setFeedbackUsagePurpose(e.target.value)}
                          className="h-9 rounded-xl border-border/60 bg-background text-xs placeholder:text-muted-foreground/50 focus-visible:ring-1 focus-visible:ring-primary/30"
                        />
                      </div>

                      {/* Line 3: Feedback Comments */}
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-foreground/80 flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5 text-primary" />
                          Any Feedback / Comments <span className="text-red-500/80">*</span>
                        </label>
                        <Textarea
                          required
                          rows={3}
                          placeholder="Share your detailed feedback, implementation insights, or suggestions..."
                          value={feedbackComments}
                          onChange={(e) => setFeedbackComments(e.target.value)}
                          className="rounded-xl border-border/60 bg-background text-xs leading-relaxed placeholder:text-muted-foreground/50 focus-visible:ring-1 focus-visible:ring-primary/30"
                        />
                      </div>

                      <div className="flex justify-end pt-1">
                        <Button
                          type="submit"
                          disabled={isSubmittingFeedback}
                          className="rounded-xl font-medium text-xs gap-1.5 h-8.5 px-4 shadow-2xs hover:shadow-xs transition-all"
                        >
                          {isSubmittingFeedback ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Posting...
                            </>
                          ) : (
                            <>
                              <Send className="h-3.5 w-3.5" />
                              Post Feedback
                            </>
                          )}
                        </Button>
                      </div>
                    </form>
                  </div>

                  {/* Modern Minimalist Comments Thread (Clean Text Purpose - No Tag) */}
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                        <MessageSquare className="h-3.5 w-3.5 text-primary" />
                        Public Feedback ({feedbacksList.length})
                      </h3>
                    </div>

                    {isFeedbacksLoading ? (
                      <div className="py-8 text-center text-muted-foreground text-xs font-medium flex items-center justify-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin text-primary" />
                        Loading reader comments...
                      </div>
                    ) : feedbacksList.length === 0 ? (
                      <div className="py-10 text-center border border-dashed border-border/60 rounded-2xl bg-card/30 p-6 space-y-1">
                        <p className="text-xs font-medium text-foreground">No feedback shared yet</p>
                        <p className="text-[11px] text-muted-foreground">Be the first organization to share feedback on this document.</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {feedbacksList.map((item) => (
                          <div
                            key={item.id}
                            className="p-4 rounded-2xl border border-border/50 bg-card/70 space-y-2 shadow-2xs hover:border-border hover:bg-card transition-all"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                <Avatar className="h-7 w-7 border border-border/50 shrink-0">
                                  <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-semibold">
                                    {(item.organization_name || item.organizationName || "O").slice(0, 2).toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <p className="text-xs font-semibold text-foreground">
                                    {item.organization_name || item.organizationName}
                                  </p>
                                  <p className="text-[11px] text-muted-foreground/80 mt-0.5">
                                    <span className="font-medium text-foreground/70">Purpose: </span>
                                    {item.usage_purpose || item.usagePurpose}
                                  </p>
                                </div>
                              </div>
                              <span className="text-[10px] text-muted-foreground/70 font-mono shrink-0">
                                {formatDate(item.submitted_at || item.submittedAt)}
                              </span>
                            </div>

                            <p className="text-xs sm:text-sm text-foreground/85 leading-relaxed font-normal pt-1.5 border-t border-border/30">
                              {item.feedback}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </TabsContent>

              </Tabs>
            </motion.div>

            {/* ── RIGHT: METADATA SIDEBAR (Hidden when reading files for maximum space) ── */}
            {activeTab !== "files" && (
              <motion.aside
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.18 }}
                className="lg:col-span-4 space-y-4 sticky top-6 self-start"
              >
                {/* Quick Actions */}
                {publicFiles.length > 0 && (
                  <div className="rounded-2xl border border-border/60 bg-card overflow-hidden shadow-xs">
                    <div className="flex items-center gap-2 border-b border-border/50 bg-muted/30 px-4 py-3">
                      <Zap className="h-3.5 w-3.5 text-primary" />
                      <h3 className="text-xs font-black uppercase tracking-wider text-foreground">Quick Access</h3>
                    </div>
                    <div className="p-3 space-y-2">
                      {publicFiles.slice(0, 3).map((f, i) => {
                        const resolved = resolveFileUrl(f.url);
                        const isLink = checkIsLink(f);
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => {
                              if (resolved) {
                                if (isLink) {
                                  window.open(resolved, "_blank", "noopener,noreferrer");
                                } else {
                                  setActiveDocKey(i);
                                  setActiveTab("files");
                                }
                              }
                            }}
                            className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left hover:bg-muted transition-colors border border-transparent hover:border-border/60 group"
                          >
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/8 border border-primary/10 group-hover:bg-primary/15 transition-colors">
                              {isLink ? <Globe className="h-3.5 w-3.5 text-primary" /> : <FileText className="h-3.5 w-3.5 text-primary" />}
                            </div>
                            <span className="text-xs font-semibold text-foreground/90 truncate flex-1">{f.label}</span>
                            <ExternalLink className="h-3 w-3 text-muted-foreground shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </button>
                        );
                      })}
                      {publicFiles.length > 3 && (
                        <button
                          type="button"
                          onClick={() => setActiveTab("files")}
                          className="w-full text-center text-[11px] text-primary font-bold py-1.5 hover:underline"
                        >
                          View all {publicFiles.length} files →
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Record Metadata */}
                <div className="rounded-2xl border border-border/60 bg-card overflow-hidden shadow-xs">
                  <div className="flex items-center gap-2 border-b border-border/50 bg-muted/30 px-4 py-3">
                    <Link2 className="h-3.5 w-3.5 text-primary" />
                    <h3 className="text-xs font-black uppercase tracking-wider text-foreground">Record Info</h3>
                  </div>
                  <div className="px-4 pb-2 pt-1">
                    {organization && <MetaRow label="Organization" value={organization} />}
                    <MetaRow label="Source Index" value={sourceIndexLabel} />
                    {/* <MetaRow label="Access Level" value={document.access_level} accent /> */}
                    <MetaRow label="Document Type" value={displayDocType} />
                    {currentVersionCode && <MetaRow label="Version" value={currentVersionCode} accent />}
                    <MetaRow label="Total Downloads" value={localDownloadCount} accent />
                    <MetaRow label="Published" value={formatDate(activeVersion?.effective_date || document.date)} />
                    {serialVal && <MetaRow label="Serial No." value={serialVal} />}
                    {activeVersion?.approval_date && <MetaRow label="Approved Date" value={formatDate(activeVersion.approval_date)} />}
                    {meta.next_review_date && <MetaRow label="Next Review" value={formatDate(meta.next_review_date)} />}
                    {meta.reference_number && <MetaRow label="Ref Number" value={meta.reference_number} />}
                    {doi && <MetaRow label="DOI" value={doi} />}
                    {ndmcRef && <MetaRow label="NDMC Ref" value={ndmcRef} />}
                  </div>
                </div>

                {/* Citation Block */}
                <div className="rounded-2xl border border-border/60 bg-card overflow-hidden shadow-xs">
                  <div className="flex items-center gap-2 border-b border-border/50 bg-muted/30 px-4 py-3">
                    <Copy className="h-3.5 w-3.5 text-primary" />
                    <h3 className="text-xs font-black uppercase tracking-wider text-foreground">Cite This</h3>
                  </div>
                  <div className="p-4">
                    <p className="text-[11px] text-muted-foreground leading-relaxed font-mono border border-border/50 rounded-xl bg-muted/30 p-3 italic">
                      {document.title}. {organization ? `${organization}. ` : ""}Published: {formatDate(document.date)}.{doi ? ` DOI: ${doi}.` : ""}
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleCopyCitation}
                      className="mt-3 w-full h-8 text-xs font-bold gap-1.5 rounded-xl"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? "Copied to Clipboard!" : "Copy Citation"}
                    </Button>
                  </div>
                </div>
              </motion.aside>
            )}
          </div>
        </main>
      </div>

      {/* PDF Interactive Previewer Dialog */}
      <PdfViewerDialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        url={previewUrl ?? undefined}
        title={previewTitle}
      />
    </motion.div>
  );
}
