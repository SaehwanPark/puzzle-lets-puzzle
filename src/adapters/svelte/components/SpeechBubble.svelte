<script lang="ts">
  import type { ScreenPoint } from '../../../ports/renderer';
  import { resolveSpeechBubbleVariant, type SpeechState } from '../view-models';

  interface Props {
    speech: SpeechState;
    anchor: ScreenPoint | null;
  }

  let { speech, anchor }: Props = $props();

  const variant = $derived(resolveSpeechBubbleVariant(speech.tone, speech.textKey));
  const styleAttr = $derived(
    anchor
      ? `left:${Math.max(12, Math.round(anchor.x))}px;top:${Math.max(132, Math.round(anchor.y))}px;`
      : '',
  );
  const uid = $props.id();
</script>

{#if speech.text}
  <div
    class={['speech-bubble-wrap', `variant-${variant}`, anchor !== null && 'is-anchored']}
    style={styleAttr}
  >
    <div
      class={['speech-bubble', 'svelte-speech', `tone-${speech.tone}`, `is-${variant}`]}
      data-role="speech"
      data-bubble-variant={variant}
    >
      {#if variant === 'explosion'}
        <svg
          class="bubble-bg-svg explosion-svg"
          viewBox="0 0 260 96"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`${uid}-exp-fill`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#19161b" />
              <stop offset="100%" stop-color="#10131a" />
            </linearGradient>
          </defs>
          <polygon
            points="10,6 250,6 258,18 258,76 248,90 12,90 2,78 2,16"
            fill={`url(#${uid}-exp-fill)`}
            stroke="#b84a52"
            stroke-width="2"
            stroke-linejoin="miter"
            vector-effect="non-scaling-stroke"
          />
          <polygon
            points="10,6 42,6 32,12 12,12"
            fill="#b84a52"
          />
        </svg>
        <span class="speech-mark-alert" aria-hidden="true">▲</span>
      {:else if variant === 'gear'}
        <!-- Refined machined corner ticks for tactical hazard comms -->
        <span class="gear-bolt gear-bolt-tl" aria-hidden="true"></span>
        <span class="gear-bolt gear-bolt-tr" aria-hidden="true"></span>
        <span class="gear-bolt gear-bolt-bl" aria-hidden="true"></span>
        <span class="gear-bolt gear-bolt-br" aria-hidden="true"></span>
      {:else if variant === 'sweat'}
        <svg
          class="bubble-bg-svg cloud-svg"
          viewBox="0 0 240 84"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`${uid}-cloud-fill`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#131922" />
              <stop offset="100%" stop-color="#0d1118" />
            </linearGradient>
          </defs>
          <polygon
            points="8,4 232,4 236,12 236,72 228,80 12,80 4,72 4,12"
            fill={`url(#${uid}-cloud-fill)`}
            stroke="#6bb8c9"
            stroke-width="1.6"
            stroke-linejoin="miter"
            vector-effect="non-scaling-stroke"
          />
        </svg>
      {/if}

      <span class="speech-copy">{speech.text}</span>

      {#if variant === 'normal'}
        <svg class="speech-tail-svg" width="22" height="14" viewBox="0 0 22 14" aria-hidden="true">
          <path d="M4 0 L18 0 L2 13 Z" fill="rgba(16, 20, 28, 0.94)" stroke="#475166" stroke-width="1.4" stroke-linejoin="miter" />
          <rect x="4" y="-2" width="14" height="4" fill="rgba(16, 20, 28, 0.94)" />
        </svg>
      {:else if variant === 'explosion'}
        <svg
          class="speech-tail-svg is-explosion-tail"
          width="22"
          height="14"
          viewBox="0 0 22 14"
          aria-hidden="true"
        >
          <path d="M5 0 L19 0 L2 13 Z" fill="#10131a" stroke="#b84a52" stroke-width="1.6" stroke-linejoin="miter" />
          <rect x="5" y="-2" width="14" height="4" fill="#10131a" />
        </svg>
      {:else if variant === 'gear'}
        <svg
          class="speech-tail-svg is-gear-tail"
          width="22"
          height="14"
          viewBox="0 0 22 14"
          aria-hidden="true"
        >
          <path d="M4 0 L18 0 L2 13 Z" fill="#151922" stroke="#bfa36f" stroke-width="1.6" stroke-linejoin="miter" />
          <rect x="4" y="-2" width="14" height="4" fill="#151922" />
        </svg>
      {:else}
        <svg
          class="speech-tail-svg is-sweat-tail"
          width="22"
          height="14"
          viewBox="0 0 22 14"
          aria-hidden="true"
        >
          <path d="M4 0 L18 0 L2 13 Z" fill="#0d1118" stroke="#6bb8c9" stroke-width="1.6" stroke-linejoin="miter" />
          <rect x="4" y="-2" width="14" height="4" fill="#0d1118" />
        </svg>
      {/if}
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
    max-width: 248px;
  }

  .speech-bubble-wrap.is-anchored {
    transform: translate(-18%, -100%);
  }

  .svelte-speech {
    position: relative;
    top: auto;
    right: auto;
    max-width: 248px;
    display: flex;
    align-items: center;
    gap: 8px;
    color: #f1f5f9;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.01em;
    line-height: 1.4;
  }

  .svelte-speech::after {
    display: none;
  }

  /* 1. NORMAL — crisp dark-glass tactical callout */
  .svelte-speech.is-normal {
    padding: 8px 13px;
    border-radius: 3px;
    border: 1px solid #475166;
    border-left: 2px solid #dce3ee;
    background: rgba(16, 20, 28, 0.94);
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.45);
  }

  /* 2. EXPLOSION — sleek crimson-edged threat alert */
  .svelte-speech.is-explosion {
    padding: 10px 15px;
    border: none;
    background: transparent;
    box-shadow: none;
    isolation: isolate;
    color: #f0d7da;
    filter: drop-shadow(0 8px 18px rgba(0, 0, 0, 0.52));
  }

  .bubble-bg-svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: -1;
    overflow: visible;
  }

  .speech-mark-alert {
    flex-shrink: 0;
    color: #c96870;
    font-size: 10px;
    font-weight: 800;
    line-height: 1;
  }

  /* 3. GEAR — machined antique-brass trimmed plate */
  .svelte-speech.is-gear {
    padding: 8px 13px;
    border-radius: 3px;
    background: rgba(21, 25, 34, 0.95);
    border: 1px solid #bfa36f;
    border-left: 2px solid #d6c39c;
    color: #ebe2cf;
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.5);
    isolation: isolate;
  }

  .gear-bolt {
    position: absolute;
    width: 3px;
    height: 3px;
    background: #bfa36f;
    pointer-events: none;
  }

  .gear-bolt-tl {
    top: -1px;
    left: -1px;
  }

  .gear-bolt-tr {
    top: -1px;
    right: -1px;
  }

  .gear-bolt-bl {
    bottom: -1px;
    left: -1px;
  }

  .gear-bolt-br {
    bottom: -1px;
    right: -1px;
  }

  /* 4. SWEAT — cool cyan-trimmed status/system disruption readout */
  .svelte-speech.is-sweat {
    padding: 10px 15px;
    border: none;
    background: transparent;
    box-shadow: none;
    color: #e0f2fe;
    isolation: isolate;
    filter: drop-shadow(0 8px 18px rgba(0, 0, 0, 0.5));
  }

  .speech-copy {
    word-break: keep-all;
  }

  .speech-tail-svg {
    position: absolute;
    bottom: -12px;
    left: 18px;
    overflow: visible;
    pointer-events: none;
  }

  .speech-tail-svg.is-explosion-tail {
    bottom: -11px;
    left: 20px;
  }

  .speech-tail-svg.is-gear-tail {
    bottom: -12px;
    left: 18px;
  }

  .speech-tail-svg.is-sweat-tail {
    bottom: -11px;
    left: 18px;
  }
</style>
