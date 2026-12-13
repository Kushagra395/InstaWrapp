"use client";

import { useId, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileArchive,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

const MAX_ZIP_SIZE_MB = 500;
const MAX_ZIP_SIZE_BYTES = MAX_ZIP_SIZE_MB * 1024 * 1024;

interface SelectedZipMeta {
  readonly name: string;
  readonly sizeBytes: number;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${kb.toFixed(1)} KB`;
  }
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

function validateZipFile(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  if (!lowerName.endsWith(".zip")) {
    return "Please select a valid .zip archive exported from Instagram.";
  }
  if (file.size === 0) {
    return "The selected ZIP file appears to be empty (0 bytes).";
  }
  if (file.size > MAX_ZIP_SIZE_BYTES) {
    return `File exceeds the ${MAX_ZIP_SIZE_MB} MB UI size limit. Please export a smaller date range or JSON-only archive.`;
  }
  return null;
}

interface ZipUploadPanelProps {
  compact?: boolean;
}

/**
 * Frontend-only ZIP archive selector and validation panel.
 * Holds only transient file metadata in client memory; performs no extraction
 * or network upload in Chunk 2.
 */
export function ZipUploadPanel({ compact = false }: ZipUploadPanelProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<SelectedZipMeta | null>(
    null,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileCandidate = (file: File | undefined) => {
    if (!file) {
      return;
    }

    const validationError = validateZipFile(file);
    if (validationError) {
      setErrorMessage(validationError);
      setSelectedFile(null);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
      return;
    }

    setErrorMessage(null);
    setSelectedFile({
      name: file.name,
      sizeBytes: file.size,
    });
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    handleFileCandidate(event.target.files?.[0]);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    handleFileCandidate(event.dataTransfer.files?.[0]);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isDragging) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleOpenPicker = () => {
    inputRef.current?.click();
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setErrorMessage(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  return (
    <Card className="rounded-2xl border border-border/70 bg-card/85 ring-0">
      <CardHeader className="gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="inline-flex size-9 items-center justify-center rounded-xl border border-orange-400/25 bg-orange-400/10 text-orange-300">
              <Upload className="size-4" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold">
                Instagram Data Export (.zip)
              </CardTitle>
              <CardDescription className="text-xs">
                UI validation only · max {MAX_ZIP_SIZE_MB} MB · nothing is
                stored permanently
              </CardDescription>
            </div>
          </div>
          <Badge
            variant="outline"
            className="border-orange-400/30 bg-orange-400/10 text-orange-200"
          >
            Frontend Ready
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept=".zip,application/zip,application/x-zip-compressed"
          onChange={handleInputChange}
          className="sr-only"
          aria-label="Select Instagram export ZIP file"
        />

        {!selectedFile ? (
          <div
            role="region"
            aria-label="ZIP archive dropzone"
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            className={cn(
              "flex flex-col items-center justify-center rounded-xl border border-dashed text-center transition-colors",
              compact ? "px-4 py-6" : "px-6 py-10",
              isDragging
                ? "border-pink-400 bg-pink-500/10"
                : "border-border/80 bg-muted/25 hover:border-border",
            )}
          >
            <div className="mb-3 inline-flex size-11 items-center justify-center rounded-full border border-border bg-background text-muted-foreground">
              <FileArchive className="size-5 text-orange-300" />
            </div>
            <p className="text-sm font-medium text-foreground">
              Drop your Instagram export ZIP here
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Accepts <code className="font-mono">.zip</code> archives up to{" "}
              {MAX_ZIP_SIZE_MB} MB
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleOpenPicker}
              className="mt-4 rounded-full px-4"
            >
              <Upload className="size-3.5" />
              Select ZIP File
            </Button>
          </div>
        ) : (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                <div className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                  <CheckCircle2 className="size-4" />
                </div>
                <div className="min-w-0">
                  <p
                    className="truncate text-sm font-medium text-foreground"
                    title={selectedFile.name}
                  >
                    {selectedFile.name}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                    Size: {formatFileSize(selectedFile.sizeBytes)} · Valid .zip
                    extension
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleOpenPicker}
                  className="rounded-full"
                >
                  <RefreshCw className="size-3.5" />
                  Change
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleRemoveFile}
                  className="rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-3.5" />
                  Remove
                </Button>
              </div>
            </div>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-3 text-xs text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="rounded-xl border border-border/60 bg-muted/30 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
              <Clock className="size-3.5 text-muted-foreground" />
              Upload &amp; Processing Status
            </span>
            <span className="font-mono text-[11px] text-muted-foreground">
              Placeholder
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            {selectedFile
              ? "File metadata verified in your browser. Archive extraction and analytics processing will be connected in upcoming backend chunks."
              : "Select an Instagram export ZIP above to prepare it. No archive contents are extracted, uploaded, or stored in this phase."}
          </p>
        </div>
      </CardContent>

      <CardFooter className="justify-between border-border/60 bg-muted/20 py-3.5">
        <span className="text-xs text-muted-foreground">
          {selectedFile ? "Ready for Chunk 3 pipeline" : "No file selected"}
        </span>
        <Button type="button" size="sm" disabled className="rounded-full">
          Process Export (Coming Soon)
        </Button>
      </CardFooter>
    </Card>
  );
}
