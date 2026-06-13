import { MaterialIcon } from "./MaterialIcon";

interface PlaceholderPageProps {
  title: string;
  description: string;
  icon?: string;
  sprint?: string;
}

export function PlaceholderPage({ title, description, icon, sprint }: PlaceholderPageProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center bg-background" style={{ padding: 32, minHeight: 400 }}>
      {icon && (
        <div className="text-on-surface-variant opacity-30 mb-4">
          <MaterialIcon name={icon} size={48} />
        </div>
      )}
      <h1 className="font-semibold mb-2" style={{ fontSize: 18 }}>{title}</h1>
      <p className="text-on-surface-variant" style={{ fontSize: 13, maxWidth: 360 }}>{description}</p>
      {sprint && (
        <span
          className="mt-4 bg-surface-container text-on-surface-variant rounded-full px-3 py-1"
          style={{ fontSize: 11, fontWeight: 500 }}
        >
          Coming in {sprint}
        </span>
      )}
    </div>
  );
}
