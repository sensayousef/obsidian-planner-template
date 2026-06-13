import { MaterialIcon } from "../../shared/ui/MaterialIcon";

const PROMPTS = [
  "What is occupying your mind today?",
  "What are you grateful for right now?",
  "What's one thing you want to remember from today?",
  "What felt hard today, and why?",
  "What is one thing you can do today that will make tomorrow easier?",
];

interface Props {
  body: string;
  date: Date;
  loading: boolean;
  memoryDismissed: boolean;
  onBodyChange: (v: string) => void;
  onDismissMemory: () => void;
}

export function JournalEditor({ body, date, loading, memoryDismissed, onBodyChange, onDismissMemory }: Props) {
  const prompt = PROMPTS[date.getDay() % PROMPTS.length];

  return (
    <>
      {loading && (
        <p className="text-on-surface-variant" style={{ fontSize: 14 }}>Loading…</p>
      )}
      <textarea
        className="w-full bg-transparent border-none outline-none text-on-surface placeholder:text-outline/50 focus:ring-0 p-0 m-0"
        style={{ fontSize: 16, lineHeight: 1.8, resize: "none", minHeight: "16rem" }}
        placeholder={prompt}
        value={body}
        onChange={(e) => onBodyChange(e.target.value)}
      />
      {!memoryDismissed && (
        <div className="mt-6 bg-surface-container border border-outline-variant/50 rounded-lg p-4 flex gap-4 items-start shadow-sm">
          <div className="mt-0.5 p-1.5 bg-primary-container/30 rounded text-primary">
            <MaterialIcon name="auto_awesome" size={18} />
          </div>
          <div className="flex-1">
            <p className="text-primary font-bold uppercase tracking-wider mb-1" style={{ fontSize: 11 }}>
              Memory Surface
            </p>
            <p className="text-on-surface-variant" style={{ fontSize: 14, lineHeight: 1.6 }}>
              AI-powered memory — coming in a future sprint.
            </p>
          </div>
          <button
            className="text-outline hover:text-on-surface transition-colors p-1"
            onClick={onDismissMemory}
          >
            <MaterialIcon name="close" size={20} />
          </button>
        </div>
      )}
    </>
  );
}
