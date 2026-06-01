import { useCallback } from "react";
import { useAppStore } from "../../shared/lib/store";
import type { DetectedToolUse } from "../../shared/ai/toolSchemas";
import type { ToolExecutionResult } from "../../shared/ai/toolOrchestrator";
import { executeVaultTool } from "./vaultToolExecutor";

export function useAiTools() {
  const vaultPath = useAppStore((s) => s.settings.vaultPath);
  const bumpVaultVersion = useAppStore((s) => s.bumpVaultVersion);

  const executeToolCall = useCallback(
    async (toolUse: DetectedToolUse): Promise<ToolExecutionResult> => {
      const result = await executeVaultTool(toolUse, vaultPath);
      bumpVaultVersion();
      return result;
    },
    [vaultPath, bumpVaultVersion]
  );

  return { executeToolCall };
}
