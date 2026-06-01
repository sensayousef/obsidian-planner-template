import { useCallback } from "react";
import { useVaultFiles } from "../../shared/vault/useVaultFiles";
import { buildContextString, type ContextChipId } from "../../shared/ai/buildVaultContext";

export function useVaultContext() {
  const dailyState = useVaultFiles("daily");
  const projectsState = useVaultFiles("projects");

  const getContextString = useCallback(
    (selectedChips: Set<ContextChipId>): string => {
      if (selectedChips.size === 0) return "";
      const dailyRows = dailyState.status === "ready" ? dailyState.files : [];
      const projectRows = projectsState.status === "ready" ? projectsState.files : [];
      return buildContextString(selectedChips, dailyRows, projectRows);
    },
    [dailyState, projectsState]
  );

  return { getContextString };
}
