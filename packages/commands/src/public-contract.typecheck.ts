// @ts-expect-error useCommandContext is not exported; use useSurfaceInvoke.
import type { useCommandContext, useSurfaceInvoke } from "./index.js";

export type CommandPublicContractTypeChecks = [typeof useSurfaceInvoke, typeof useCommandContext];
