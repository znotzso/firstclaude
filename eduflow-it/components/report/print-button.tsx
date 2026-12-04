"use client";

import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";

/** Opens the browser's print dialog; "Save as PDF" keeps Vietnamese text intact. */
export function PrintButton() {
  return (
    <Button variant="outline" onClick={() => window.print()}>
      <Icon name="picture_as_pdf" className="text-[20px]" /> Xuất PDF
    </Button>
  );
}
