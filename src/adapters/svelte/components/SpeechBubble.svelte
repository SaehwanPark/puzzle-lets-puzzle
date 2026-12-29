<script lang="ts">
  import type { ScreenPoint } from '../../../ports/renderer';
  import type { SpeechState } from '../view-models';

  interface Props {
    speech: SpeechState;
    anchor: ScreenPoint | null;
  }

  let { speech, anchor }: Props = $props();

  const tailColor = $derived(
    speech.tone === 'alert' ? '#b91c1c' : speech.tone === 'hurt' ? '#0f172a' : '#0f172a',
  );
  const bubbleFill = $derived(
    speech.tone === 'alert' ? '#fef08a' : speech.tone === 'hurt' ? '#f8fafc' : '#ffffff',
  );
  const styleAttr = $derived(
    anchor
      ? `left:${Math.max(12, Math.round(anchor.x))}px;top:${Math.max(106, Math.round(anchor.y))}px;`
      : '',
  );
  const wrapClass = $derived(
    `speech-bubble-wrap tone-${speech.tone}${anchor !== null ? ' is-anchored' : ''}`,
  );
  const bubbleClass = $derived(
    [
      'speech-bubble',
      'svelte-speech',
      `tone-${speech.tone}`,
      speech.tone === 'alert' ? 'is-burst' : '',
      speech.tone === 'hurt' ? 'is-sweat' : '',
    ]
      .filter(Boolean)
      .join(' '),
  );
</script>

{#if speech.text}
  <div class={wrapClass} style={styleAttr}>
    <div class={bubbleClass} data-role="speech">
      {#if speech.tone === 'alert'}
        <svg class="burst-frame-svg" viewBox="0 0 240 84" preserveAspectRatio="none" aria-hidden="true">
          <polygon
            points="10,12 36,18 46,4 72,18 100,2 124,18 152,3 176,18 206,6 212,24 236,30 220,44 238,58 214,62 216,78 186,68 164,82 140,68 114,82 88,68 62,80 42,66 12,72 22,52 4,40 24,30"
            fill="#fef08a"
            stroke="#b91c1c"
            stroke-width="3.5"
            stroke-linejoin="round"
          />
        </svg>
        <span class="speech-mark speech-mark-alert" aria-hidden="true">!</span>
      {:else if speech.tone === 'hurt'}
        <svg class="sweat-drop-svg" width="22" height="28" viewBox="0 0 22 28" aria-hidden="true">
          <path
            d="M11 2 C11 2 3 13 3 19 C3 23.4 6.6 26.5 11 26.5 C15.4 26.5 19 23.4 19 19 C19 13 11 2 11 2 Z"
            fill="#38bdf8"
            stroke="#0f172a"
            stroke-width="2.5"
            stroke-linejoin="round"
          />
          <path d="M8 18 C7.6 15.6 9 13 10.6 11" fill="none" stroke="#e0f2fe" stroke-width="2" stroke-linecap="round" />
        </svg>
      {/if}
      <span class="speech-copy">{speech.text}</span>
      <svg class="speech-tail-svg" width="28" height="19" viewBox="0 0 28 19" aria-hidden="true">
        <path
          d={speech.tone === 'alert'
            ? 'M5 0 L19 0 L2 17 Z'
            : 'M7 0 C9 6 7 12 2 17 C11 14 19 8 23 0 Z'}
          fill={bubbleFill}
          stroke={tailColor}
          stroke-width="3"
          stroke-linejoin="round"
        />
        <rect x="3" y="-2" width="21" height="5" fill={bubbleFill} />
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
    max-width: 238px;
  }

  .speech-bubble-wrap.is-anchored {
    transform: translate(-18%, -100%);
  }

  .svelte-speech {
    position: relative;
    top: auto;
    right: auto;
    max-width: 238px;
    padding: 10px 14px;
    display: flex;
    align-items: center;
    gap: 5px;
    border-radius: 999px;
    border: 3px solid #0f172a;
    background: #ffffff;
    color: #0f172a;
    font-size: 12.5px;
    font-weight: 800;
    line-height: 1.36;
    box-shadow: 4px 4px 0 rgba(15, 23, 42, 0.7);
  }

  .svelte-speech::after {
    display: none;
  }

  /* Sheet 2 explosion bubble style for alert tone */
  .svelte-speech.is-burst {
    padding: 16px 24px;
    border: none;
    background: transparent;
    box-shadow: none;
    transform: rotate(-1.5deg);
    isolation: isolate;
  }

  .burst-frame-svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: -1;
    filter: drop-shadow(3px 3px 0 rgba(15, 23, 42, 0.65));
  }

  /* Sheet 2 cloud / sweat-drop bubble style for hurt tone */
  .svelte-speech.is-sweat {
    border-radius: 26px;
    border-color: #0f172a;
    background: #f8fafc;
    padding-right: 24px;
    box-shadow: 4px 4px 0 rgba(15, 23, 42, 0.55);
  }

  .sweat-drop-svg {
    position: absolute;
    top: -10px;
    right: 8px;
    pointer-events: none;
  }

  .speech-mark {
    flex-shrink: 0;
    font-weight: 900;
    line-height: 1;
  }

  .speech-mark-alert {
    color: #b91c1c;
    font-size: 16px;
  }

  .speech-copy {
    word-break: keep-all;
  }

  .speech-tail-svg {
    position: absolute;
    bottom: -15px;
    left: 20px;
    overflow: visible;
    pointer-events: none;
  }

  .svelte-speech.is-burst .speech-tail-svg {
    bottom: -6px;
    left: 34px;
  }
</style>
