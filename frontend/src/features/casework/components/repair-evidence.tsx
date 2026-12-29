import type { CaseAttachment, EvidenceReview } from "@hackfusion/shared";
import { AttachmentList } from "@/components/attachment-list";
import { getText } from "@/lib/i18n/server";
import { getEvidenceReviews } from "../queries";
import { isDecider, type Viewer } from "../task-access";
import { EvidenceResult } from "./evidence-result";
import { UploadPhoto } from "./upload-photo";

const lastId = (photos: CaseAttachment[], purpose: CaseAttachment["purpose"]) =>
  photos.filter((photo) => photo.purpose === purpose).at(-1)?.id;

/** Photos from before and after the work, and what the check made of them. */
export async function RepairEvidence({
  caseId,
  photos,
  viewer,
  canUpload,
}: {
  caseId: string;
  /** Repair photos only, oldest first. */
  photos: CaseAttachment[];
  viewer: Viewer;
  canUpload: boolean;
}) {
  const [{ text }, reviews] = await Promise.all([getText(), getEvidenceReviews(caseId)]);
  const { evidence } = text.staff;
  const beforeId = lastId(photos, "BEFORE_RESOLUTION");
  const afterId = lastId(photos, "AFTER_RESOLUTION");
  const current: EvidenceReview | undefined = reviews.find(
    (review) => review.beforeId === beforeId && review.afterId === afterId,
  );
  return (
    <section className="grid gap-4">
      <div>
        <h2 className="text-xl font-semibold">{evidence.title}</h2>
        <p className="mt-1 text-muted-foreground">{evidence.text}</p>
      </div>
      <AttachmentList attachments={photos} />
      {canUpload && (
        <div className="grid gap-3 sm:grid-cols-2">
          <UploadPhoto caseId={caseId} purpose="BEFORE_RESOLUTION" label={evidence.before} />
          <UploadPhoto caseId={caseId} purpose="AFTER_RESOLUTION" label={evidence.after} />
        </div>
      )}
      {current ? (
        <EvidenceResult review={current} canDecide={isDecider(viewer) && canUpload} />
      ) : (
        beforeId && afterId && <p role="status">{evidence.checking}</p>
      )}
    </section>
  );
}
