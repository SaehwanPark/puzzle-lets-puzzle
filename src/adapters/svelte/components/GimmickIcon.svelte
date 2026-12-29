<script lang="ts">
  import type { GimmickIconKind } from '../formatters';

  interface Props {
    kind: GimmickIconKind;
    size?: number;
  }

  let { kind, size = 18 }: Props = $props();
  const uid = $props.id();
</script>

<svg
  class={['gimmick-icon', `icon-${kind}`]}
  width={size}
  height={size}
  viewBox="0 0 32 32"
  aria-hidden="true"
>
  {#if kind === 'absorb'}
    <defs>
      <radialGradient id={`${uid}-abs`} cx="50%" cy="50%" r="55%">
        <stop offset="0%" stop-color="#0f172a" />
        <stop offset="35%" stop-color="#06b6d4" />
        <stop offset="72%" stop-color="#7c3aed" />
        <stop offset="100%" stop-color="#1e293b" />
      </radialGradient>
    </defs>
    <circle cx="16" cy="16" r="14" fill="#475569" stroke="#0f172a" stroke-width="2" />
    <circle cx="16" cy="16" r="10.8" fill={`url(#${uid}-abs)`} stroke="#94a3b8" stroke-width="1.2" />
    <path
      d="M16 7.5 A8.5 8.5 0 0 1 24 16 A5.5 5.5 0 0 1 16 20.5 A3 3 0 0 1 13.5 16"
      fill="none"
      stroke="#67e8f9"
      stroke-width="2.1"
      stroke-linecap="round"
    />
    <path
      d="M16 24.5 A8.5 8.5 0 0 1 8 16 A5.5 5.5 0 0 1 16 11.5"
      fill="none"
      stroke="#c084fc"
      stroke-width="2"
      stroke-linecap="round"
    />
    <circle cx="16" cy="16" r="2.2" fill="#e0f2fe" />
  {:else if kind === 'void'}
    <defs>
      <radialGradient id={`${uid}-void`} cx="50%" cy="50%" r="55%">
        <stop offset="0%" stop-color="#090514" />
        <stop offset="68%" stop-color="#2e1065" />
        <stop offset="100%" stop-color="#c026d3" />
      </radialGradient>
    </defs>
    <polygon
      points="16,1.5 19,8 26,5.5 23.5,12.5 30.5,16 23.5,19.5 26,26.5 19,24 16,30.5 13,24 6,26.5 8.5,19.5 1.5,16 8.5,12.5 6,5.5 13,8"
      fill="#7e22ce"
      stroke="#e879f9"
      stroke-width="1.5"
      stroke-linejoin="round"
    />
    <circle cx="16" cy="16" r="8.2" fill={`url(#${uid}-void)`} stroke="#e879f9" stroke-width="1.4" />
    <circle cx="16" cy="16" r="5.2" fill="#030208" />
  {:else if kind === 'resolve'}
    <defs>
      <linearGradient id={`${uid}-res-gold`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fde047" />
        <stop offset="55%" stop-color="#d49a38" />
        <stop offset="100%" stop-color="#926018" />
      </linearGradient>
    </defs>
    <path
      d="M16 2.5 L27.5 6.8 V15.5 C27.5 22.8 22.6 27.6 16 29.8 C9.4 27.6 4.5 22.8 4.5 15.5 V6.8 Z"
      fill={`url(#${uid}-res-gold)`}
      stroke="#0f172a"
      stroke-width="2"
      stroke-linejoin="round"
    />
    <path
      d="M16 5.8 L24.2 8.8 V15.2 C24.2 20.6 20.6 24.4 16 26.2 C11.4 24.4 7.8 20.6 7.8 15.2 V8.8 Z"
      fill="#991b1b"
      stroke="#fef08a"
      stroke-width="0.9"
    />
    <path
      d="M16 22.2 C16 22.2 10.5 18.2 10.5 14 C10.5 11.7 12.2 10.4 14 10.4 C15.1 10.4 15.7 11 16 11.8 C16.3 11 16.9 10.4 18 10.4 C19.8 10.4 21.5 11.7 21.5 14 C21.5 18.2 16 22.2 16 22.2 Z"
      fill="#f87171"
      stroke="#450a0a"
      stroke-width="1.1"
    />
    <circle cx="13.2" cy="13.2" r="1.1" fill="#fee2e2" />
  {:else if kind === 'lock'}
    <path
      d="M10.5 14 V9.5 A5.5 5.5 0 0 1 21.5 9.5 V14"
      fill="none"
      stroke="#cbd5e1"
      stroke-width="3.6"
      stroke-linecap="round"
    />
    <path
      d="M10.5 14 V9.5 A5.5 5.5 0 0 1 21.5 9.5 V14"
      fill="none"
      stroke="#0f172a"
      stroke-width="1.1"
    />
    <rect
      x="6.5"
      y="13.5"
      width="19"
      height="15"
      rx="3"
      fill="#64748b"
      stroke="#0f172a"
      stroke-width="2"
    />
    <rect x="6.5" y="18" width="4" height="6" fill="#d49a38" stroke="#0f172a" stroke-width="1.1" />
    <rect x="21.5" y="18" width="4" height="6" fill="#d49a38" stroke="#0f172a" stroke-width="1.1" />
    <circle cx="16" cy="19.6" r="2.2" fill="#0f172a" />
    <path d="M14.9 21 L17.1 21 L17.8 25.2 H14.2 Z" fill="#0f172a" />
  {:else if kind === 'wire'}
    <circle cx="16" cy="16" r="13.8" fill="#1e293b" stroke="#0f172a" stroke-width="2" />
    <circle
      cx="16"
      cy="16"
      r="11.6"
      fill="none"
      stroke="#facc15"
      stroke-width="2.4"
      stroke-dasharray="4 3"
    />
    <circle cx="16" cy="16" r="9.2" fill="#334155" stroke="#0f172a" stroke-width="1.2" />
    <path
      d="M7 25 L25 7"
      stroke="#cbd5e1"
      stroke-width="2.6"
      stroke-linecap="round"
    />
    <path
      d="M11 21 L21 11"
      stroke="#64748b"
      stroke-width="5.2"
      stroke-dasharray="2.4 2"
      stroke-linecap="butt"
    />
    <circle cx="7.5" cy="24.5" r="2.6" fill="#67e8f9" stroke="#e0f2fe" stroke-width="0.9" />
    <circle cx="24.5" cy="7.5" r="2.6" fill="#67e8f9" stroke="#e0f2fe" stroke-width="0.9" />
  {:else if kind === 'tape'}
    <circle cx="16" cy="16" r="13.2" fill="#475569" stroke="#0f172a" stroke-width="2" />
    <circle cx="16" cy="16" r="9.8" fill="#1e293b" stroke="#94a3b8" stroke-width="1" />
    <defs>
      <pattern
        id={`${uid}-hazard`}
        width="6"
        height="6"
        patternTransform="rotate(45)"
        patternUnits="userSpaceOnUse"
      >
        <rect width="6" height="6" fill="#facc15" />
        <rect width="3" height="6" fill="#1e293b" />
      </pattern>
    </defs>
    <g transform="rotate(45 16 16)">
      <rect
        x="2"
        y="12.2"
        width="28"
        height="7.6"
        rx="1.2"
        fill={`url(#${uid}-hazard)`}
        stroke="#0f172a"
        stroke-width="1.7"
      />
    </g>
    <g transform="rotate(-45 16 16)">
      <rect
        x="2"
        y="12.2"
        width="28"
        height="7.6"
        rx="1.2"
        fill={`url(#${uid}-hazard)`}
        stroke="#0f172a"
        stroke-width="1.7"
      />
    </g>
  {:else if kind === 'roulette'}
    <circle cx="16" cy="16" r="13.2" fill="#1e293b" stroke="#0f172a" stroke-width="2" />
    <path
      d="M16 5.5 A10.5 10.5 0 1 1 6.2 19.6"
      fill="none"
      stroke="#22d3ee"
      stroke-width="2.8"
      stroke-linecap="round"
    />
    <polygon points="16,2.2 21.5,5.8 15.8,9.2" fill="#67e8f9" />
    <circle cx="16" cy="16" r="3.4" fill="#facc15" stroke="#0f172a" stroke-width="1.2" />
  {:else if kind === 'cloud'}
    <circle cx="16" cy="16" r="13.2" fill="#475569" stroke="#0f172a" stroke-width="2" />
    <circle cx="16" cy="16" r="10.2" fill="#334155" stroke="#94a3b8" stroke-width="0.9" />
    <path
      d="M8.5 22 C6.2 22 4.8 20.4 4.8 18.4 C4.8 16.6 6 15.1 7.8 14.9 C8.2 12.1 10.6 10.2 13.4 10.4 C14.6 8.3 17.5 7.7 19.7 9.1 C21.2 10 22 11.7 22 13.4 C24.6 13.6 26.8 15.6 26.8 18.2 C26.8 20.4 25.1 22 22.8 22 Z"
      fill="#e2e8f0"
      stroke="#0f172a"
      stroke-width="1.8"
      stroke-linejoin="round"
    />
    <path
      d="M9.5 14.4 C10.4 12.2 12.8 11.4 14.8 12.1 C15.8 10.5 18 10.2 19.4 11.2"
      fill="none"
      stroke="#ffffff"
      stroke-width="1.8"
      stroke-linecap="round"
    />
  {:else}
    <!-- poison -->
    <circle cx="16" cy="17.2" r="12.2" fill="#b48335" stroke="#0f172a" stroke-width="2" />
    <circle cx="16" cy="17.2" r="9.4" fill="#4ade80" stroke="#166534" stroke-width="1.2" />
    <path
      d="M16 1.8 C16 1.8 11.6 7.8 11.6 10.8 C11.6 13 13.6 14.4 16 14.4 C18.4 14.4 20.4 13 20.4 10.8 C20.4 7.8 16 1.8 16 1.8 Z"
      fill="#86efac"
      stroke="#14532d"
      stroke-width="1.4"
      stroke-linejoin="round"
    />
    <path
      d="M16 11.5 C12.5 11.5 10.2 13.8 10.2 16.9 C10.2 18.6 11.1 20.1 12.3 20.9 V23.1 H19.7 V20.9 C20.9 20.1 21.8 18.6 21.8 16.9 C21.8 13.8 19.5 11.5 16 11.5 Z"
      fill="#dcfce7"
      stroke="#0f172a"
      stroke-width="1.4"
      stroke-linejoin="round"
    />
    <circle cx="13.8" cy="16.8" r="1.7" fill="#0f172a" />
    <circle cx="18.2" cy="16.8" r="1.7" fill="#0f172a" />
    <path d="M16 18.5 L15.1 20 H16.9 Z" fill="#0f172a" />
    <line x1="14.2" y1="21.5" x2="14.2" y2="23" stroke="#0f172a" stroke-width="1.1" />
    <line x1="16" y1="21.5" x2="16" y2="23" stroke="#0f172a" stroke-width="1.1" />
    <line x1="17.8" y1="21.5" x2="17.8" y2="23" stroke="#0f172a" stroke-width="1.1" />
  {/if}
</svg>

<style>
  .gimmick-icon {
    flex-shrink: 0;
    display: inline-block;
    vertical-align: middle;
  }
</style>
