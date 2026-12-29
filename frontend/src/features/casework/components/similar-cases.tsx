import type { AiReview } from "@hackfusion/shared";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { getText } from "@/lib/i18n/server";

export async function SimilarCases({ cases }: { cases: AiReview["similarCases"] }) {
  const { text } = await getText();
  const { ai } = text.staff;
  return (
    <div>
      <h3 className="font-semibold">{ai.similar}</h3>
      <Accordion className="mt-1">
        {cases.map((item) => (
          <AccordionItem key={item.id} value={item.id}>
            <AccordionTrigger className="min-h-11 text-left text-base">
              <span className="line-clamp-1">{item.complaint}</span>
            </AccordionTrigger>
            <AccordionContent className="grid gap-2 text-base">
              <p className="break-words">{item.complaint}</p>
              {item.resolution && (
                <p className="break-words">
                  <span className="font-medium">{ai.solved}: </span>
                  {item.resolution}
                </p>
              )}
              <p className="text-sm text-muted-foreground">{item.rationale}</p>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
