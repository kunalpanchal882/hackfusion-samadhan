import type {
  Department,
  MapResult,
  OfficerWorkload,
  PerformanceReport,
} from "@hackfusion/shared";
import { read } from "@/lib/api/server";

export const MAP_STATES = ["all", "open", "overdue"] as const;

export interface MapQuery {
  state: (typeof MAP_STATES)[number];
  departmentId?: string;
  from?: string;
  to?: string;
}

type Params = Record<string, string | string[] | undefined>;

/** Leaves out empty and malformed values, so an edited address never breaks the page. */
const text = (value: Params[string]) =>
  typeof value === "string" && value ? value : undefined;
const date = (value: Params[string]) => text(value)?.match(/^\d{4}-\d{2}-\d{2}$/)?.[0];

export const toRange = ({ from, to }: Params) => ({ from: date(from), to: date(to) });

export const toMapQuery = (params: Params): MapQuery => ({
  state: MAP_STATES.find((state) => state === params.state) ?? "all",
  departmentId: text(params.departmentId),
  ...toRange(params),
});

/** Drops the values that are not set. */
export const defined = (values: object) =>
  Object.fromEntries(
    Object.entries(values).filter((entry): entry is [string, string] => Boolean(entry[1])),
  );

export const getMap = (query: MapQuery) =>
  read<MapResult>(`/map/areas?${new URLSearchParams(defined(query))}`);

export const getPerformance = (range: { from?: string; to?: string }) =>
  read<PerformanceReport>(`/reports/performance?${new URLSearchParams(defined(range))}`);

export const getWorkload = () => read<OfficerWorkload[]>("/reports/workload");
export const getDepartments = () => read<Department[]>("/departments");
