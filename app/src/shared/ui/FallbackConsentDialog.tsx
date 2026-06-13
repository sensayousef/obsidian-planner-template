interface FallbackConsentDialogProps {
  reason: string;
  onAccept: () => void;
  onCancel: () => void;
}

export function FallbackConsentDialog({ reason, onAccept, onCancel }: FallbackConsentDialogProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,0.5)" }}
    >
      <div
        className="bg-surface rounded-xl p-6 shadow-lg"
        style={{ maxWidth: 420, width: "90%" }}
      >
        <h3 className="font-semibold mb-2" style={{ fontSize: 15 }}>
          Subscription unavailable
        </h3>
        <p className="text-on-surface-variant mb-1" style={{ fontSize: 13 }}>
          {reason}
        </p>
        <p className="text-on-surface-variant mb-5" style={{ fontSize: 13 }}>
          Would you like to use your API key as a fallback for this request?
        </p>
        <div className="flex gap-3 justify-end">
          <button
            className="px-4 py-2 rounded-lg text-on-surface-variant hover:bg-surface-variant"
            style={{ fontSize: 13 }}
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            className="px-4 py-2 rounded-lg bg-primary text-on-primary font-medium"
            style={{ fontSize: 13 }}
            onClick={onAccept}
          >
            Use API key this time
          </button>
        </div>
      </div>
    </div>
  );
}
