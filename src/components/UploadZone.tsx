"use client";

import { useRef, useState } from "react";
import { FileUp, Loader2, UploadCloud } from "lucide-react";
import { uploadProgressState } from "@/recoil/catalogAtoms";
import { useRecoilCompatState } from "@/recoil/useRecoilCompatState";

export function UploadZone({ onComplete }: { onComplete: () => void }) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useRecoilCompatState(uploadProgressState);

  function handleFiles(files: FileList | File[]) {
    const pdfs = Array.from(files).filter((file) => file.type === "application/pdf" || file.name.endsWith(".pdf"));
    if (pdfs.length === 0) return;

    const data = new FormData();
    data.append("name", `Master Catalog ${new Date().toLocaleDateString()}`);
    pdfs.forEach((file) => data.append("files", file));

    const request = new XMLHttpRequest();
    request.open("POST", "/api/catalogs");
    setProgress({ active: true, percent: 4, message: "Uploading supplier PDFs" });

    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        setProgress({
          active: true,
          percent: Math.min(70, Math.round((event.loaded / event.total) * 70)),
          message: "Uploading supplier PDFs"
        });
      }
    };

    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        setProgress({ active: true, percent: 100, message: "Catalog generated" });
        onComplete();
        window.setTimeout(() => setProgress({ active: false, percent: 0, message: "Idle" }), 1000);
      } else {
        setProgress({ active: false, percent: 0, message: "Upload failed" });
      }
    };

    request.onerror = () => {
      setProgress({ active: false, percent: 0, message: "Upload failed" });
    };

    request.send(data);
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-950">
      <div className="mb-4 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Upload supplier catalogs</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Drop multiple PDFs and generate one consolidated catalog.</p>
        </div>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="inline-flex h-10 items-center gap-2 rounded-md bg-ink px-4 text-sm font-medium text-white transition hover:bg-slate-700 dark:bg-white dark:text-ink dark:hover:bg-slate-200"
        >
          <FileUp className="h-4 w-4" />
          Choose PDFs
        </button>
      </div>

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          handleFiles(event.dataTransfer.files);
        }}
        className={`flex min-h-56 w-full flex-col items-center justify-center rounded-lg border border-dashed p-6 text-center transition ${
          dragging
            ? "border-teal-400 bg-teal-50 dark:border-teal-500 dark:bg-teal-950/40"
            : "border-slate-300 bg-slate-50 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900/60"
        }`}
      >
        {progress.active ? (
          <Loader2 className="mb-4 h-9 w-9 animate-spin text-teal-600" />
        ) : (
          <UploadCloud className="mb-4 h-10 w-10 text-slate-400" />
        )}
        <span className="text-sm font-medium">{progress.active ? progress.message : "Drag PDFs here or click to browse"}</span>
        <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">PDF text is extracted server-side; images are captured when embedded streams are available.</span>
      </button>

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        className="hidden"
        onChange={(event) => {
          if (event.target.files) handleFiles(event.target.files);
          event.currentTarget.value = "";
        }}
      />

      {progress.active ? (
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div className="h-full rounded-full bg-teal-500 transition-all" style={{ width: `${progress.percent}%` }} />
        </div>
      ) : null}
    </section>
  );
}
