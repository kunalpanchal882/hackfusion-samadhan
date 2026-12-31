  import type { CaseDetail } from "@hackfusion/shared";
import { CameraIcon } from "lucide-react";
import { LinkButton } from "@/components/link-button";
import { getText } from "@/lib/i18n/server";
import { caseSection } from "../case-section";
import { repairFiles } from "../repair-files";
import type { Viewer } from "../task-access";

/** From the action card to the photos, for those who may add some now. */
export async function PhotosLink({
  item,
  viewer,
  beside,
}: {
  item: CaseDetail;
  viewer: Viewer;
  beside: boolean;
}) {
  const { text } = await getText();
  const { canUpload, canAddProof } = repairFiles(item, viewer);
  if (!canUpload && !canAddProof) return null;
  return (
    <LinkButton href={`#${caseSection(item.id, "evidence", beside)}`} variant="secondary" className="w-full">
      <CameraIcon aria-hidden="true" />
      {text.staff.evidence.add}
    </LinkButton>
  );
}
