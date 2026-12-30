"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import { BrandMark } from "@/components/layout/brand";
import { useText } from "@/lib/i18n/text-provider";
import { uuid } from "@/lib/uuid";
import { keepReport } from "../pending-report";
import { ChosenFile } from "./chosen-file";
import { MessageBar } from "./message-bar";

/** The first thing to do here: write, speak or show the problem. The rest is asked later. */
export function NewReport({ topics }: { topics: ReactNode }) {
  const { text } = useText();
  const router = useRouter();
  const [problem, setProblem] = useState("");
  const [files, setFiles] = useState<File[]>([]);

  function start(voice = false) {
    const chat = uuid();
    keepReport({ chat, text: problem.trim(), files, voice });
    // The page may be shown again later, without this complaint.
    setProblem("");
    setFiles([]);
    router.push(`/report?chat=${chat}`);
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-1 flex-col items-center justify-center gap-4 py-4 text-center md:py-10">
        <BrandMark className="size-12" />
        <h2 className="max-w-md text-3xl text-balance md:text-4xl">{text.home.ask}</h2>
        <p className="max-w-md text-pretty text-muted-foreground">{text.home.subtitle}</p>
      </div>
      {topics}
      <MessageBar
        value={problem}
        placeholder={text.report.placeholder}
        canSend={problem.trim() !== "" || files.length > 0}
        onChange={setProblem}
        onSend={() => start()}
        onVoice={() => start(true)}
        onFiles={(added) => setFiles((chosen) => [...chosen, ...added])}
      >
        {files.length > 0 && (
          <ul className="flex flex-wrap gap-4 px-2 pt-3">
            {files.map((file) => (
              <li key={`${file.name}-${file.lastModified}-${file.size}`}>
                <ChosenFile
                  file={file}
                  onRemove={() => setFiles(files.filter((other) => other !== file))}
                />
              </li>
            ))}
          </ul>
        )}
      </MessageBar>
    </div>
  );
}
