<script lang="ts">
  import type { ScreenPoint } from '../../../ports/renderer';
  import type { SpeechState } from '../view-models';

  interface Props {
    speech: SpeechState;
    anchor: ScreenPoint | null;
    leftZoneWidth?: number;
  }

  let { speech, anchor }: Props = $props();

  const tailColor = $derived(
    speech.tone === 'alert' ? '#b91c1c' : speech.tone === 'hurt' ? '#9f1239' : '#0f172a',
  );
  const bubbleFill = $derived(
    speech.tone === 'alert' ? '#fef08a' : speech.tone === 'hurt' ? '#ffe4e6' : '#ffffff',
  );
  const styleAttr = $derived(
    anchor
      ? `left:${Math.max(12, Math.round(anchor.x))}px;top:${Math.max(106, Math.round(anchor.y))}px;`
      : '',
  );
</script>

{#if speech.text}
  <div
    class={`speech-bubble-wrap tone-${speech.tone}`}
    class:is-anchored={anchor !== null}
    style={styleAttr}
  >
    <div
      class={`speech-bubble svelte-speech tone-${speech.tone}`}
      class:is-burst={speech.tone === 'alert'}
      class:is-sweat={speech.tone === 'hurt'}
      data-role="speech"
    >
      {#if speech.tone === 'alert'}
        <span class="speech-mark speech-mark-alert" aria-hidden="true">!</span>
      {:else if speech.tone === 'hurt'}
        <span class="speech-mark speech-mark-sweat" aria-hidden="true">💧</span>
      {/if}
      <span class="speech-copy">{speech.text}</span>
      <svg
        class="speech-tail-svg"
        width="26"
        height="18"
        viewBox="0 0 26 18"
        aria-hidden="true"
      >
        <path
          d={speech.tone === 'alert'
            ? 'M4 0 L18 0 L2 16 Z'
            : 'M6 0 C8 6 6 12 1 16 C10 13 18 8 22 0 Z'}
          fill={bubbleFill}
          stroke={tailColor}
          stroke-width="3"
          stroke-linejoin="round"
        />
        <rect x="2" y="-2" width="21" height="5" fill={bubbleFill} />
      </svg>
    </div>
  </div>
{/if}

<style>
  .speech-bubble-wrap {
    position: absolute;
    top: 21%;
    left: 24%;
    z-index: 6;
    pointer-events: none;
    max-width: 230px;
  }

  .speech-bubble-wrap.is-anchored {
    transform: translate(-18%, -100%);
  }

  .svelte-speech {
    position: relative;
    top: auto;
    right: auto;
    max-width: 230px;
    padding: 9px 13px;
    display: flex;
    align-items: center;
    gap: 5px;
    border-radius: 16px;
    font-size: 12.5px;
    line-height: 1.38;
  }

  .svelte-speech::after {
    display: none;
  }

  .svelte-speech.is-burst {
    border-radius: 8px;
    transform: rotate(-1.5deg);
    box-shadow:
      4px 4px 0 rgba(185, 28, 28, 0.72),
      0 0 0 2px #fde047;
  }

  .svelte-speech.is-sweat {
    border-radius: 20px;
    border-style: dashed;
    box-shadow: 3px 4px 0 rgba(159, 18, 57, 0.45);
  }

  .speech-mark {
    flex-shrink: 0;
    font-weight: 900;
    line-height: 1;
  }

  .speech-mark-alert {
    color: #b91c1c;
    font-size: 15px;
  }

  .speech-mark-sweat {
    font-size: 12px;
  }

  .speech-copy {
    word-break: keep-all;
  }

  .speech-tail-svg {
    position: absolute;
    bottom: -15px;
    left: 18px;
    overflow: visible;
    pointer-events: none;
  }
</style>
