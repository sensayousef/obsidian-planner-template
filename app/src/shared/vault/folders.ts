/**
 * Single source of truth for vault folder names.
 * All paths are relative to the vault root (no leading slash).
 * Never hardcode these strings elsewhere — import from here.
 */
export const VAULT_FOLDERS = {
  raw:          "00 - Raw",
  daily:        "01 - Daily",
  projects:     "02 - Projects",
  knowledge:    "04 - Knowledge",
  archive:      "05 - Archive",
  workouts:     "06 - Workouts",
  nutrition:    "07 - Nutrition",
  system:       "99 - System",
  weeklyReviews: "01 - Daily/Weekly Reviews",
} as const;

export type VaultFolderKey = keyof typeof VAULT_FOLDERS;
