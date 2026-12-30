<script lang="ts">
  import type { GimmickIconKind } from '../formatters';

  interface Props {
    kind: GimmickIconKind;
    size?: number;
  }

  let { kind, size = 14 }: Props = $props();
</script>

<svg
  class={['gimmick-icon', `icon-${kind}`]}
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.5"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  {#if kind === 'absorb'}
    <circle cx="12" cy="12" r="8.2" />
    <path d="M12 6.4 A5.6 5.6 0 0 1 17.4 12 A3.6 3.6 0 0 1 12 15.2" />
    <path d="M12 17.6 A5.6 5.6 0 0 1 6.6 12" />
  {:else if kind === 'void'}
    <circle cx="12" cy="12" r="8.2" />
    <path d="M8.2 8.2 L15.8 15.8" />
    <path d="M15.8 8.2 L8.2 15.8" />
  {:else if kind === 'resolve'}
    <path d="M12 3.4 L19.4 6.2 V12.2 C19.4 16.6 16.2 19.6 12 20.8 C7.8 19.6 4.6 16.6 4.6 12.2 V6.2 Z" />
    <path d="M12 16.4 C12 16.4 8.6 14.2 8.6 11.6 C8.6 10.2 9.6 9.4 10.7 9.4 C11.4 9.4 11.8 9.8 12 10.3 C12.2 9.8 12.6 9.4 13.3 9.4 C14.4 9.4 15.4 10.2 15.4 11.6 C15.4 14.2 12 16.4 12 16.4 Z" />
  {:else if kind === 'lock'}
    <rect x="6.2" y="11" width="11.6" height="8.4" rx="1.4" />
    <path d="M8.4 11 V8.4 A3.6 3.6 0 0 1 15.6 8.4 V11" />
  {:else if kind === 'wire'}
    <path d="M4.4 16.8 L9.2 12 L7.4 12 L12.6 6.4" />
    <path d="M12.2 17.6 L16.6 12.8 L14.8 12.8 L19.6 7.2" />
  {:else if kind === 'tape'}
    <path d="M4.6 8.2 H19.4" />
    <path d="M4.6 15.8 H19.4" />
    <path d="M7.2 8.2 L5.4 15.8" />
    <path d="M12 8.2 L10.2 15.8" />
    <path d="M16.8 8.2 L15 15.8" />
  {:else if kind === 'roulette'}
    <circle cx="12" cy="12" r="7.6" />
    <path d="M12 4.4 A7.6 7.6 0 0 1 19.2 14.2" />
    <path d="M17.4 12.6 L19.4 14.4 L17.2 15.8" />
  {:else if kind === 'cloud'}
    <path
      d="M7.4 16.6 H16.8 C18.6 16.6 20 15.2 20 13.5 C20 11.9 18.8 10.6 17.2 10.4 C16.8 8.4 15 7 12.9 7 C11.2 7 9.7 8 9 9.5 C7.2 9.6 5.8 11.1 5.8 12.9 C5.8 14.9 6.5 16.6 7.4 16.6 Z"
    />
  {:else if kind === 'dark'}
    <path d="M14.8 4.6 C9.6 5.6 6.2 9.4 6.2 13.6 C6.2 17.8 9.6 20.6 13.8 20.6 C11 19.2 9.6 16.6 9.6 13.6 C9.6 10.2 11.6 7.2 14.8 4.6 Z" />
    <path d="M16.8 8.2 L17.4 9.8 L19.1 9.8 L17.8 10.8 L18.3 12.4 L16.8 11.4 L15.3 12.4 L15.8 10.8 L14.5 9.8 L16.2 9.8 Z" />
  {:else}
    <path d="M12 3.6 C12 3.6 8.8 8.2 8.8 10.4 C8.8 12.1 10.2 13.2 12 13.2 C13.8 13.2 15.2 12.1 15.2 10.4 C15.2 8.2 12 3.6 12 3.6 Z" />
    <path d="M8.4 14.2 H15.6 V18.8 C15.6 20.1 14.4 21 12 21 C9.6 21 8.4 20.1 8.4 18.8 Z" />
  {/if}
</svg>

<style>
  .gimmick-icon {
    flex-shrink: 0;
    display: inline-block;
    vertical-align: middle;
    color: inherit;
  }
</style>
