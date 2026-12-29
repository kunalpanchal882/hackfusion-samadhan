import { read } from "@/lib/api/server";

export const getTalukas = () => read<string[]>("/talukas");
