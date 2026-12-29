<script lang="ts">
  interface Props {
    variant: 'default' | 'evo-a' | 'evo-b';
  }

  let { variant }: Props = $props();
</script>

<span class={['frame-ornaments', `is-${variant}`]} aria-hidden="true">
  <span class="frame-corner corner-tl"></span>
  <span class="frame-corner corner-tr"></span>
  <span class="frame-corner corner-bl"></span>
  <span class="frame-corner corner-br"></span>
  {#if variant === 'evo-a'}
    <span class="frame-glow-strip strip-top"></span>
    <span class="frame-glow-strip strip-bottom"></span>
    <span class="frame-glow-strip strip-left"></span>
    <span class="frame-glow-strip strip-right"></span>
  {:else if variant === 'evo-b'}
    <!-- Static holographic corner sparkles (no 4c tilt or animation) -->
    <svg class="holo-spark spark-tr" viewBox="0 0 16 16">
      <path d="M8 0 L9.6 6.4 L16 8 L9.6 9.6 L8 16 L6.4 9.6 L0 8 L6.4 6.4 Z" fill="#ffffff" />
    </svg>
    <svg class="holo-spark spark-bl" viewBox="0 0 16 16">
      <path d="M8 0 L9.6 6.4 L16 8 L9.6 9.6 L8 16 L6.4 9.6 L0 8 L6.4 6.4 Z" fill="#e0f2fe" />
    </svg>
  {/if}
</span>
