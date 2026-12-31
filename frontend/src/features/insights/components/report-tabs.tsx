"use client";

import { Tabs } from "@base-ui/react/tabs";
import type { ReactNode } from "react";

interface ReportTab {
  id: string;
  label: string;
  content: ReactNode;
}

export function ReportTabs({ title, tabs }: { title: string; tabs: ReportTab[] }) {
  return (
    <Tabs.Root defaultValue={tabs[0].id}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        <Tabs.List aria-label={title} className="flex rounded-xl bg-muted p-1 max-sm:w-full">
          {tabs.map(({ id, label }) => (
            <Tabs.Tab
              key={id}
              value={id}
              className="min-h-10 min-w-0 flex-1 wrap-anywhere rounded-lg px-2 text-sm font-medium text-muted-foreground transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring data-active:bg-card data-active:text-primary data-active:shadow-sm sm:flex-none sm:px-4 sm:whitespace-nowrap"
            >
              {label}
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </div>
      {tabs.map(({ id, content }) => (
        <Tabs.Panel key={id} value={id}>{content}</Tabs.Panel>
      ))}
    </Tabs.Root>
  );
}
