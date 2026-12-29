"use client";

import { ArrowRightIcon, CameraIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { FileDrop } from "@/components/forms/file-drop";
import { addSpoken, VoiceButton } from "@/components/forms/voice-button";
import { Button } from "@/components/ui/button";
import { useText } from "@/lib/i18n/text-provider";
import { keepReport } from "../pending-report";
import { ChosenPhoto } from "./chosen-photo";

/** The first thing to do here: write, speak or show the problem. The rest is asked later. */
export function ProblemBox() {
  const { text } = useText();
  const router = useRouter();
  const field = useRef<HTMLTextAreaElement>(null);
  const [problem, setProblem] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);

  function start() {
    if (!problem.trim() && photos.length === 0) {
      field.current?.focus();
      return;
    }
    keepReport({ text: problem.trim(), files: photos });
    // The page may be shown again later, without this complaint.
    setProblem("");
    setPhotos([]);
    router.push("/report");
  }

  return (
    <section className="grid grid-cols-1 items-center gap-6 rounded-3xl bg-primary p-5 text-primary-foreground md:p-10 lg:grid-cols-[2fr_3fr] lg:gap-12">
      <div>
        <h1 className="text-3xl font-bold text-balance lg:text-4xl">{text.home.title}</h1>
        <p className="mt-3 text-pretty">{text.home.subtitle}</p>
      </div>
      <form
        className="grid gap-4 rounded-2xl bg-card p-4 text-foreground focus-within:ring-4 focus-within:ring-brand-tint/40"
        onSubmit={(event) => {
          event.preventDefault();
          start();
        }}
      >
        <textarea
          ref={field}
          aria-label={text.report.placeholder}
          placeholder={text.home.example}
          value={problem}
          onChange={(event) => setProblem(event.target.value)}
          maxLength={5000}
          className="field-sizing-content max-h-80 min-h-32 w-full resize-none bg-transparent p-1 text-lg outline-none placeholder:text-muted-foreground"
        />
        {photos.length > 0 && (
          <ul className="flex flex-wrap gap-4">
            {photos.map((file) => (
              <li key={`${file.name}-${file.lastModified}-${file.size}`}>
                <ChosenPhoto
                  file={file}
                  onRemove={() => setPhotos(photos.filter((other) => other !== file))}
                />
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <VoiceButton
            onText={(spoken) => setProblem((written) => addSpoken(written, spoken))}
          />
          <FileDrop
            compact
            multiple
            Icon={CameraIcon}
            label={text.home.photo}
            accept="image/jpeg,image/png,image/webp,image/heic"
            onFiles={(files) => setPhotos((chosen) => [...chosen, ...files])}
          />
          <Button type="submit" className="max-sm:w-full sm:ml-auto">
            {text.home.start}
            <ArrowRightIcon aria-hidden="true" />
          </Button>
        </div>
      </form>
    </section>
  );
}
