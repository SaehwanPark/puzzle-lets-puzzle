<script lang="ts">
  import type { OrbColor } from '../../../domain/types';

  interface Props {
    color: OrbColor;
    size?: number;
  }

  let { color, size = 18 }: Props = $props();

  const PATH: Readonly<Record<OrbColor, string>> = {
    fire: 'M16 2.4 L18.6 8.2 L22.4 6.4 L23.6 11.6 L27.4 14.2 L24.2 19.4 L20.2 22.6 L16 23.8 L11.8 22.6 L7.8 19.4 L4.6 14.2 L8.4 11.6 L9.6 6.8 L13.2 8.4 Z',
    water:
      'M16 2.6 C18.8 7.2 24.6 12.4 24.6 17.4 C24.6 22.2 20.8 25.4 16 25.4 C11.2 25.4 7.4 22.2 7.4 17.4 C7.4 12.4 13.2 7.2 16 2.6 Z',
    wood: 'M16 3.2 L26.2 9.1 L26.2 20.9 L16 26.8 L5.8 20.9 L5.8 9.1 Z',
    light:
      'M16 2.2 L18.4 11.1 L27.8 8.4 L20.9 14.6 L29.4 16 L20.9 17.4 L27.8 23.6 L18.4 20.9 L16 29.8 L13.6 20.9 L4.2 23.6 L11.1 17.4 L2.6 16 L11.1 14.6 L4.2 8.4 L13.6 11.1 Z',
    dark: 'M20.8 4.4 C12.6 5.6 7.2 11.4 7.2 17.6 C7.2 23.6 12.2 27.6 18.4 27.6 C14.2 25.4 12.2 21.8 12.2 17.6 C12.2 12.6 15.4 8.2 20.8 4.4 Z',
    heal: 'M16 10.2 L20.4 5.6 L24.6 6.6 L27.2 10.8 L25.6 16.2 L20.8 21.4 L16 26.2 L11.2 21.4 L6.4 16.2 L4.8 10.8 L7.4 6.6 L11.6 5.6 Z',
  };
</script>

<svg
  class={['orb-silhouette', `orb-sil-${color}`]}
  width={size}
  height={size}
  viewBox="0 0 32 32"
  aria-hidden="true"
>
  <path d={PATH[color]} fill="currentColor" />
</svg>

<style>
  .orb-silhouette {
    display: block;
    flex-shrink: 0;
  }
</style>
