function SvgFrame({ size = 24, className = "", title = "", children }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`inline-block shrink-0 ${className}`.trim()}
      aria-hidden={title ? undefined : "true"}
      role={title ? "img" : undefined}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}

export function VolcanoIcon(props) {
  return (
    <SvgFrame {...props}>
      <path d="M9 9L3 20H21L15 9H9Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M9 9L10.5 11.5L12 9.5L13.5 11.5L15 9" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M12 6.5V3M8.5 6.8L6.5 4.2M15.5 6.8L17.5 4.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </SvgFrame>
  );
}

export function SeismicWaveIcon(props) {
  return (
    <SvgFrame {...props}>
      <rect x="2.5" y="4" width="19" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M4.5 12H7.5L9.5 6.5L12 17.5L14.5 8.5L16.5 14L17.8 12H19.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </SvgFrame>
  );
}

export function LandslideIcon(props) {
  return (
    <SvgFrame {...props}>
      <path d="M3 5L14 19H3V5Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M12 6L20 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M16.5 14H20.5V10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="15" cy="17.5" r="1.6" fill="currentColor" />
      <circle cx="19.5" cy="18" r="1.4" fill="currentColor" />
    </SvgFrame>
  );
}

export function TsunamiWaveIcon(props) {
  return (
    <SvgFrame {...props}>
      <path d="M3 16C5.5 16 7 13 7 10.5C7 7 10 4.5 13.5 4.5C15.5 4.5 17 5.5 17.5 7C15 6.5 13 7.8 13 9.8C13 12 15.5 13.5 21 13.5V17.5H3V16Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M3 20.5H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </SvgFrame>
  );
}

export function EvacuationRunIcon(props) {
  return (
    <SvgFrame {...props}>
      <circle cx="14.5" cy="4.8" r="2" fill="currentColor" />
      <path d="M7.5 10.5L11.5 8.5L14.5 10.8L18.5 10.8" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12.2 9.2L10.5 14.5L6.5 19" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M11 14.2L15 16L16.5 20" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M18.5 15.5L21 17.5L18.5 19.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </SvgFrame>
  );
}

export function SafeAssemblyIcon(props) {
  return (
    <SvgFrame {...props}>
      <path d="M12 3L4 8.5V20H20V8.5L12 3Z" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M9 14L11.2 16.2L15.5 11.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </SvgFrame>
  );
}

export function MedicalCrossIcon(props) {
  return (
    <SvgFrame {...props}>
      <rect x="3" y="3" width="18" height="18" rx="3" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="2" />
      <path d="M12 7.5V16.5M7.5 12H16.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="square" />
    </SvgFrame>
  );
}

export function CompassArrowIcon(props) {
  return (
    <SvgFrame {...props}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
      <path d="M12 5L15.2 12H8.8L12 5Z" fill="currentColor" />
      <path d="M12 19L8.8 12H15.2L12 19Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </SvgFrame>
  );
}

export function OfflineShieldIcon(props) {
  return (
    <SvgFrame {...props}>
      <path d="M12 2.8L4.5 5.8V11.8C4.5 16.5 7.7 19.8 12 21.2C16.3 19.8 19.5 16.5 19.5 11.8V5.8L12 2.8Z" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M8.8 12L11 14.2L15.5 9.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </SvgFrame>
  );
}

export function WifiSyncIcon(props) {
  return (
    <SvgFrame {...props}>
      <path d="M3.5 8.8C8.3 4.8 15.7 4.8 20.5 8.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M6.8 12.2C9.8 9.7 14.2 9.7 17.2 12.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M10.2 15.6C11.3 14.7 12.7 14.7 13.8 15.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="19" r="1.6" fill="currentColor" />
    </SvgFrame>
  );
}

export function SosWhistleIcon(props) {
  return (
    <SvgFrame {...props}>
      <path d="M4 11H16.5C18.7 11 20.5 12.8 20.5 15C20.5 17.2 18.7 19 16.5 19H12.5C10.8 19 9.5 17.8 9.2 16.2L4 14.5V11Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M9.5 11V7.5M13.5 7.5L15 5M6.5 7.5L5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="16.2" cy="15" r="1.4" fill="currentColor" />
    </SvgFrame>
  );
}

export function VoiceSpeakerIcon(props) {
  return (
    <SvgFrame {...props}>
      <path d="M4 9.5H7.8L13 5V19L7.8 14.5H4V9.5Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M16.2 8.8C17.4 10 18 11 18 12C18 13 17.4 14 16.2 15.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M18.8 6.4C20.6 8.2 21.2 10 21.2 12C21.2 14 20.6 15.8 18.8 17.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </SvgFrame>
  );
}

export function SmsSignalIcon(props) {
  return (
    <SvgFrame {...props}>
      <path d="M3.5 5H20.5V16.5H9.5L4.5 20V16.5H3.5V5Z" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M8 10.8H16M8 13.5H13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </SvgFrame>
  );
}

export function MegaphoneIcon(props) {
  return (
    <SvgFrame {...props}>
      <path d="M4 10V14H7.5L16.5 18V6L7.5 10H4Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M7.5 14L9 19.5H11.5L10.3 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M19.5 9.5L21 8.5M19.5 14.5L21 15.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </SvgFrame>
  );
}

export function FamilyBeaconIcon(props) {
  return (
    <SvgFrame {...props}>
      <circle cx="8" cy="7.5" r="2.5" stroke="currentColor" strokeWidth="2" />
      <circle cx="16" cy="8.5" r="2.2" stroke="currentColor" strokeWidth="2" />
      <path d="M3.5 19V16.5C3.5 14.5 5.3 13 8 13C10.7 13 12.5 14.5 12.5 16.5V19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M13 19V16.8C13 15.1 14.4 13.8 16.5 13.8C18.6 13.8 20.2 15.1 20.2 16.8V19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </SvgFrame>
  );
}

export function FactVerifySealIcon(props) {
  return (
    <SvgFrame {...props}>
      <path d="M12 2.8L14.8 4.4L18 4.2L19.4 7.2L21.6 9.6L20.4 12.6L21.2 15.8L18.4 17.5L17.4 20.6L14.2 20.4L12 22L9.8 20.4L6.6 20.6L5.6 17.5L2.8 15.8L3.6 12.6L2.4 9.6L4.6 7.2L6 4.2L9.2 4.4L12 2.8Z" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
      <path d="M8.5 12.2L11 14.6L15.8 9.6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </SvgFrame>
  );
}

export function WindDirectionIcon(props) {
  return (
    <SvgFrame {...props}>
      <path d="M3 8.5H15.5C17.2 8.5 18.5 7.3 18.5 5.8C18.5 4.4 17.3 3.4 15.8 3.4C14.5 3.4 13.5 4.2 13.2 5.3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M3 13H18.5C20.2 13 21.2 14.1 21.2 15.5C21.2 17 20 18 18.5 18C17.2 18 16.2 17.2 15.8 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M3 17.5H12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </SvgFrame>
  );
}

export function ElevationSlopeIcon(props) {
  return (
    <SvgFrame {...props}>
      <path d="M3 19L9.5 11.5L13.5 14.5L20.5 6V19H3Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M16 6H20.5V10.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </SvgFrame>
  );
}

export function AlertOctagonIcon(props) {
  return (
    <SvgFrame {...props}>
      <path d="M8.2 3H15.8L21 8.2V15.8L15.8 21H8.2L3 15.8V8.2L8.2 3Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M12 7.8V13.2" stroke="currentColor" strokeWidth="2.4" strokeLinecap="square" />
      <circle cx="12" cy="16.8" r="1.3" fill="currentColor" />
    </SvgFrame>
  );
}

export function ClockGoldenIcon(props) {
  return (
    <SvgFrame {...props}>
      <circle cx="12" cy="12.5" r="8.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="2" />
      <path d="M9.5 2.5H14.5M12 8V12.8L15.2 14.8" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </SvgFrame>
  );
}

export function SearchPinIcon(props) {
  return (
    <SvgFrame {...props}>
      <path d="M12 21C12 21 18.5 15 18.5 9.8C18.5 6.2 15.6 3.5 12 3.5C8.4 3.5 5.5 6.2 5.5 9.8C5.5 15 12 21 12 21Z" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="12" cy="9.8" r="2.4" fill="currentColor" />
    </SvgFrame>
  );
}

export function LayerStackIcon(props) {
  return (
    <SvgFrame {...props}>
      <path d="M12 3.5L3.5 8L12 12.5L20.5 8L12 3.5Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M3.5 12L12 16.5L20.5 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3.5 16L12 20.5L20.5 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </SvgFrame>
  );
}

export function GpsTargetIcon(props) {
  return (
    <SvgFrame {...props}>
      <circle cx="12" cy="12" r="6" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="2" fill="currentColor" />
      <path d="M12 2.5V6M12 18V21.5M2.5 12H6M18 12H21.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </SvgFrame>
  );
}

export function ChevronRailIcon(props) {
  return (
    <SvgFrame {...props}>
      <path d="M9 5.5L15.5 12L9 18.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </SvgFrame>
  );
}
