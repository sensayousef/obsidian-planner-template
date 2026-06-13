interface MaterialIconProps {
  name: string;
  size?: number;
  filled?: boolean;
  className?: string;
}

export function MaterialIcon({ name, size = 18, filled = false, className = "" }: MaterialIconProps) {
  return (
    <span
      className={`material-symbols-outlined ${filled ? "material-symbols-filled" : ""} ${className}`}
      style={{ fontSize: size }}
    >
      {name}
    </span>
  );
}
