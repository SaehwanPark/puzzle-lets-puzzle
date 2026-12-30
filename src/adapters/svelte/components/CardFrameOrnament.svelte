<script lang="ts">
  interface Props {
    variant: 'default' | 'evo-a' | 'evo-b';
  }

  let { variant }: Props = $props();
</script>

{#if variant !== 'default'}
  <span class={['frame-ornaments', `is-${variant}`]} aria-hidden="true">
    <span class="frame-top-accent"></span>
  </span>
{/if}
