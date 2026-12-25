"use client";

import Image from "next/image";
import { ArrowDown, ArrowUp, ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { inputClass } from "@/components/admin/input-class";
import { Button } from "@/components/ui/button";
import {
  finishUpload,
  prepareUpload,
  removeImage,
  reorderImages,
  setImageAlt,
} from "@/lib/admin/actions/images";
import { IMAGE_TYPES, IMAGES_PER_ITEM, imageProblem } from "@/lib/admin/image-rules";
import type { ActionResult } from "@/lib/admin/result";

export interface StoredImage {
  /** Null for the single picture kept on the record itself. */
  id: string | null;
  url: string;
  alt: string;
}

const report = (result: ActionResult) => {
  if (result.status === "error") toast.error(result.message);
  else if (result.message) toast.success(result.message);
};

/** Sends one file: checked here, stored under a name the server picks, then checked again. */
async function upload(resource: string, recordId: string, file: File, alt: string) {
  const problem = imageProblem(file.type, file.size);
  if (problem) return `${file.name}: ${problem}`;

  const ticket = await prepareUpload(resource, recordId, { type: file.type, size: file.size });
  if (ticket.status !== "success" || !("upload" in ticket) || !ticket.upload) {
    return `${file.name}: ${ticket.message}`;
  }
  const body = new FormData();
  body.append("cacheControl", "31536000");
  body.append("", file);
  const response = await fetch(ticket.upload.url, {
    method: "PUT",
    headers: ticket.upload.headers,
    body,
  }).catch(() => null);
  if (!response?.ok) return `${file.name}: the upload was refused by storage.`;

  const saved = await finishUpload(resource, recordId, ticket.upload.path, alt);
  return saved.status === "error" ? `${file.name}: ${saved.message}` : null;
}

export function ImageManager({
  resource,
  recordId,
  images,
  single = false,
  altEditable = true,
}: {
  resource: string;
  recordId: string;
  images: StoredImage[];
  single?: boolean;
  altEditable?: boolean;
}) {
  const [progress, setProgress] = useState("");
  const [busy, startTransition] = useTransition();

  const send = (input: HTMLInputElement) => {
    const files = [...(input.files ?? [])];
    input.value = "";
    if (!files.length) return;
    startTransition(async () => {
      let stored = 0;
      for (const [index, file] of files.entries()) {
        setProgress(`Uploading ${index + 1} of ${files.length}…`);
        try {
          const problem = await upload(resource, recordId, file, "");
          if (problem) toast.error(problem);
          else stored += 1;
        } catch {
          toast.error(`${file.name}: the upload failed. Please try again.`);
        }
      }
      setProgress("");
      if (stored) toast.success(stored === 1 ? "Image uploaded." : `${stored} images uploaded.`);
    });
  };

  const move = (from: number, to: number) => {
    const ids = images.map((image) => image.id!);
    ids.splice(to, 0, ...ids.splice(from, 1));
    startTransition(async () => report(await reorderImages(resource, recordId, ids)));
  };

  const full = !single && images.length >= IMAGES_PER_ITEM;

  return (
    <div className="space-y-4">
      {images.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {single ? "No image yet." : "No photos yet. The first one is used on cards."}
        </p>
      )}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {images.map((image, index) => (
          <li key={image.url} className="space-y-2 rounded-xl border border-border/70 p-2">
            <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-muted/40">
              <Image
                src={image.url}
                alt={image.alt || "Uploaded image"}
                fill
                sizes="300px"
                className="object-contain"
                unoptimized
              />
            </div>
            {altEditable && (
              <form
                className="flex gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  const alt = String(new FormData(event.currentTarget).get("alt") ?? "");
                  startTransition(async () =>
                    report(await setImageAlt(resource, recordId, image.id, alt)),
                  );
                }}
              >
                <input
                  name="alt"
                  key={image.alt}
                  defaultValue={image.alt}
                  maxLength={200}
                  placeholder="Describe the image"
                  aria-label={`Description of image ${index + 1}`}
                  className={inputClass}
                />
                <Button type="submit" variant="outline" className="h-10 rounded-xl" disabled={busy}>
                  Save
                </Button>
              </form>
            )}
            <div className="flex justify-between gap-2">
              <div className="flex gap-1">
                {!single && (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="rounded-lg"
                      disabled={busy || index === 0}
                      aria-label={`Move image ${index + 1} earlier`}
                      onClick={() => move(index, index - 1)}
                    >
                      <ArrowUp aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="rounded-lg"
                      disabled={busy || index === images.length - 1}
                      aria-label={`Move image ${index + 1} later`}
                      onClick={() => move(index, index + 1)}
                    >
                      <ArrowDown aria-hidden="true" />
                    </Button>
                  </>
                )}
              </div>
              <ConfirmButton
                action={() => removeImage(resource, recordId, image.id)}
                title="Delete this image?"
                description="The file is removed from storage and from the website. This cannot be undone."
                confirmLabel="Delete image"
                destructive
                variant="ghost"
                size="sm"
                className="rounded-lg text-destructive"
                aria-label={`Delete image ${index + 1}`}
              >
                <Trash2 aria-hidden="true" /> Delete
              </ConfirmButton>
            </div>
          </li>
        ))}
      </ul>

      {!full && (
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border p-6 text-center text-sm transition-colors focus-within:border-primary hover:border-primary/60">
          {busy ? (
            <LoaderCircle className="size-6 animate-spin text-primary" aria-hidden="true" />
          ) : (
            <ImagePlus className="size-6 text-primary" aria-hidden="true" />
          )}
          <span className="font-semibold">
            {progress || (single && images.length ? "Replace image" : "Choose images")}
          </span>
          <span className="text-xs text-muted-foreground">
            JPEG, PNG, WebP or AVIF, up to 5 MB each
          </span>
          <input
            type="file"
            className="sr-only"
            accept={Object.keys(IMAGE_TYPES).join(",")}
            multiple={!single}
            disabled={busy}
            onChange={(event) => send(event.currentTarget)}
          />
        </label>
      )}
    </div>
  );
}
