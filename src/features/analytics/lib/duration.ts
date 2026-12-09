import { oneDecimal } from "@/features/dashboard";

/** "850 ms", "1,2 s"; `null` — nobody reached the AI that day */
export const duration = (ms: number | null) =>
  ms === null ? "—" : ms < 1000 ? `${Math.round(ms)} ms` : `${oneDecimal(ms / 1000)} s`;
