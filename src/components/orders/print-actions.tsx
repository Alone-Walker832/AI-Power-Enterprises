"use client";

import { Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Print or save from the browser, and a PDF file when the text can be written to one. */
export function PrintActions({ pdfHref }: { pdfHref: string | null }) {
  return (
    <div className="print:hidden">
      <div className="flex flex-wrap gap-3">
        <Button type="button" className="h-11" onClick={() => window.print()}>
          <Printer aria-hidden="true" /> Print / Save PDF
        </Button>
        {pdfHref && (
          <Button asChild variant="outline" className="h-11">
            {/* A file, not a page: the router must not try to open it. */}
            <a href={pdfHref} download>
              <Download aria-hidden="true" /> Download PDF
            </a>
          </Button>
        )}
      </div>
      {!pdfHref && (
        <p className="mt-2 text-xs text-muted-foreground">
          The PDF download cannot write some of the characters in these details. Use Print / Save
          PDF and choose “Save as PDF”.
        </p>
      )}
    </div>
  );
}
