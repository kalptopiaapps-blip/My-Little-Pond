interface DragonflyIconProps {
  className?: string;
  golden?: boolean;
}

export function DragonflyIcon({ className = 'w-5 h-5', golden = false }: DragonflyIconProps) {
  const bodyFill = golden ? '#E9B949' : '#3EB5A6';
  const bodyDark = golden ? '#996D12' : '#1E5B55';
  const wingFill = golden ? '#FFF3C4' : '#D8F5F0';
  const wingStroke = golden ? '#B5851F' : '#2C7E76';

  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Upper translucent wings */}
      <ellipse
        cx="9.2"
        cy="10.2"
        rx="6.2"
        ry="2.6"
        transform="rotate(28 9.2 10.2)"
        fill={wingFill}
        fillOpacity="0.92"
        stroke={wingStroke}
        strokeWidth="1.2"
      />
      <ellipse
        cx="18.8"
        cy="10.2"
        rx="6.2"
        ry="2.6"
        transform="rotate(-28 18.8 10.2)"
        fill={wingFill}
        fillOpacity="0.92"
        stroke={wingStroke}
        strokeWidth="1.2"
      />
      {/* Lower translucent wings */}
      <ellipse
        cx="9.6"
        cy="14.2"
        rx="4.8"
        ry="1.9"
        transform="rotate(14 9.6 14.2)"
        fill={wingFill}
        fillOpacity="0.82"
        stroke={wingStroke}
        strokeWidth="1.1"
      />
      <ellipse
        cx="18.4"
        cy="14.2"
        rx="4.8"
        ry="1.9"
        transform="rotate(-14 18.4 14.2)"
        fill={wingFill}
        fillOpacity="0.82"
        stroke={wingStroke}
        strokeWidth="1.1"
      />
      {/* Slender segmented abdomen */}
      <path
        d="M14 12.2V23.2"
        stroke={bodyDark}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M14 12.4V22.8"
        stroke={bodyFill}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Thorax & head */}
      <ellipse cx="14" cy="11.2" rx="2.1" ry="2.6" fill={bodyFill} stroke={bodyDark} strokeWidth="1.2" />
      <circle cx="14" cy="7.6" r="2.1" fill={bodyFill} stroke={bodyDark} strokeWidth="1.2" />
      {/* Tiny eyes */}
      <circle cx="13" cy="7.2" r="0.65" fill="#182420" />
      <circle cx="15" cy="7.2" r="0.65" fill="#182420" />
    </svg>
  );
}
