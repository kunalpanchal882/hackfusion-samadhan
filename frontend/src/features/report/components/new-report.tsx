"use client";

import { CivicSkyline } from "@/components/civic-skyline";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useText } from "@/lib/i18n/text-provider";
import { uuid } from "@/lib/uuid";
import { keepReport } from "../pending-report";
import { ChosenFile } from "@/components/chosen-file";
import { MessageBar } from "./message-bar";

/** The first thing to do here: write, speak or show the problem. The rest is asked later. */
export function NewReport() {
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
    <div className="grid gap-5">
      <div className="grid justify-items-center gap-3 text-center">
        <CivicSkyline className="w-36 md:w-52" />
        <h1 className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">{text.home.ask}</h1>
        <p className="max-w-lg text-pretty text-muted-foreground max-md:hidden">{text.home.subtitle}</p>
      </div>
      <MessageBar
        fieldId="problem"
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
                <ChosenFile file={file} onRemove={() => setFiles(files.filter((other) => other !== file))} />
              </li>
            ))}
          </ul>
        )}
      </MessageBar>
    </div>
  );
}
