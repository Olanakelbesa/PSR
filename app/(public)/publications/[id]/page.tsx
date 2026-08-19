"use client";

import { use, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SearchDocumentFullViewer } from "@/components/features/search/SearchDocumentFullViewer";
import { useUnifiedSearch } from "@/lib/queries/search";
import { tokenStorage } from "@/api";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2 } from "lucide-react";

interface PublicationDetailPageProps {
  params: Promise<{ id: string }>;
}

export default function PublicationDetailPage({ params }: PublicationDetailPageProps) {
  const resolvedParams = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const pubId = resolvedParams.id;
  const sourceParam = searchParams.get("source") || undefined;

  const isAuth = typeof window !== "undefined" ? !!tokenStorage.get() : false;

  const { data, isLoading } = useUnifiedSearch({
    search: "",
    source: sourceParam,
    access_level: isAuth ? "all" : "public",
    mode: "hybrid",
    page_size: 100,
  });

  const selectedDoc = useMemo(() => {
    if (!data?.results || !pubId) return null;
    return (
      data.results.find((item) => String(item.id) === String(pubId)) || null
    );
  }, [data?.results, pubId]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-white space-y-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm font-medium text-slate-400">Loading document details...</p>
      </div>
    );
  }

  if (!selectedDoc) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-white p-6 space-y-4 text-center">
        <h2 className="text-2xl font-bold">Document Not Found</h2>
        <p className="text-sm text-slate-400 max-w-md">
          The publication or policy document you requested could not be found or may have been removed.
        </p>
        <Button
          onClick={() => router.push("/publications")}
          className="rounded-xl font-bold gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Repository
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950">
      <SearchDocumentFullViewer
        document={selectedDoc}
        onClose={() => router.push("/publications")}
      />
    </div>
  );
}
