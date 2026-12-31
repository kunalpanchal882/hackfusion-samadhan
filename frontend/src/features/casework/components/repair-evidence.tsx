import type { CaseAttachment, EvidenceReview } from "@hackfusion/shared";
import { AttachmentList } from "@/components/attachment-list";
import { UploadPhoto } from "@/components/upload-photo";
import { getText } from "@/lib/i18n/server";
import { getEvidenceReviews } from "../queries";
import { isDecider, type Viewer } from "../task-access";
import { EvidenceResult } from "./evidence-result";

const lastId = (photos: CaseAttachment[], purpose: CaseAttachment["purpose"]) =>
  photos.filter((photo) => photo.purpose === purpose).at(-1)?.id;

/** Photos from before and after the work, and what the check made of them. */
export async function RepairEvidence({
  caseId,
  photos,
  replies,
  viewer,
  required,
  canUpload,
  canAddProof,
}: {
  caseId: string;
  /** From the department, oldest first. */
  photos: CaseAttachment[];
  /** From the citizen, since the last reported fix. */
  replies: CaseAttachment[];
  viewer: Viewer;
  /** The case cannot be resolved without them. */
  required: boolean;
  canUpload: boolean;
  /** The fix is reported, and the citizen has not answered yet. */
  canAddProof: boolean;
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
        <h2 className="text-xl font-medium">{evidence.title}</h2>
        <p className="mt-1 text-muted-foreground">{required ? evidence.text : evidence.optional}</p>
      </div>
      <AttachmentList attachments={photos} />
      {replies.length > 0 && (
        <div className="grid gap-3 rounded-2xl bg-card p-5 shadow-soft">
          <h3 className="font-semibold">{evidence.replies}</h3>
          <AttachmentList
            // The reported result first, so the difference is easy to see.
            attachments={[...photos.filter(({ id }) => id === afterId), ...replies]}
            forStaff
          />
        </div>
      )}
      {canAddProof && (
        <div className="grid gap-2">
          <p className="text-sm text-muted-foreground">{evidence.proofText}</p>
          <UploadPhoto caseId={caseId} purpose="EVIDENCE" label={evidence.proof} multiple />
        </div>
      )}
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
