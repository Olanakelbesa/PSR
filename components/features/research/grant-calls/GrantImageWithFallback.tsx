"use client";

import { useState } from "react";
import Image, { type ImageProps } from "next/image";
import { resolveFileUrl } from "@/lib/utils/resolve-file-url";
import { FileText } from "lucide-react";
import { cn } from "@/lib/utils";

interface GrantImageWithFallbackProps extends Omit<ImageProps, "src"> {
  src?: string | null;
  fallbackSrc?: string;
  containerClassName?: string;
}

export function GrantImageWithFallback({
  src,
  alt,
  fallbackSrc = "/grant-call.png",
  className,
  containerClassName,
  fill = true,
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1536px) 33vw, 25vw",
  ...rest
}: GrantImageWithFallbackProps) {
  const [error, setError] = useState(false);
  const resolvedUrl = src ? resolveFileUrl(src) : null;
  const imageSource = error || !resolvedUrl ? fallbackSrc : resolvedUrl;

  return (
    <div className={cn("relative w-full h-full overflow-hidden bg-muted", containerClassName)}>
      <Image
        src={imageSource}
        alt={alt || "Grant Opportunity"}
        fill={fill}
        sizes={sizes}
        className={cn("object-cover", className)}
        onError={() => setError(true)}
        {...rest}
      />
      {error && !fallbackSrc && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-muted text-muted-foreground p-4 text-center">
          <FileText className="w-8 h-8 opacity-40 mb-1.5" />
          <span className="text-[11px] font-medium opacity-60">No image</span>
        </div>
      )}
    </div>
  );
}
