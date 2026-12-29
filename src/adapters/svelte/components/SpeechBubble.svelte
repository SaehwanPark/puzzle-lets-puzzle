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
      ? `left:${Math.max(12, Math.round(anchor.x))}px;top:${Math.max(106, Math.round(anchor.y))}px;`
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
              <stop offset="0%" stop-color="#1e1b24" />
              <stop offset="100%" stop-color="#0f172a" />
            </linearGradient>
          </defs>
          <polygon
            points="10,6 250,6 258,18 258,76 248,90 12,90 2,78 2,16"
            fill={`url(#${uid}-exp-fill)`}
            stroke="#f43f5e"
            stroke-width="2.4"
            stroke-linejoin="miter"
            vector-effect="non-scaling-stroke"
          />
          <polygon
            points="10,6 42,6 32,12 12,12"
            fill="#f43f5e"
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
              <stop offset="0%" stop-color="#111e2e" />
              <stop offset="100%" stop-color="#0c1522" />
            </linearGradient>
          </defs>
          <polygon
            points="8,4 232,4 236,12 236,72 228,80 12,80 4,72 4,12"
            fill={`url(#${uid}-cloud-fill)`}
            stroke="#38bdf8"
            stroke-width="2"
            stroke-linejoin="miter"
            vector-effect="non-scaling-stroke"
          />
        </svg>
      {/if}

      <span class="speech-copy">{speech.text}</span>

      {#if variant === 'normal'}
        <svg class="speech-tail-svg" width="22" height="14" viewBox="0 0 22 14" aria-hidden="true">
          <path d="M4 0 L18 0 L2 13 Z" fill="rgba(15, 23, 42, 0.94)" stroke="#64748b" stroke-width="1.5" stroke-linejoin="miter" />
          <rect x="4" y="-2" width="14" height="4" fill="rgba(15, 23, 42, 0.94)" />
        </svg>
      {:else if variant === 'explosion'}
        <svg
          class="speech-tail-svg is-explosion-tail"
          width="22"
          height="14"
          viewBox="0 0 22 14"
          aria-hidden="true"
        >
          <path d="M5 0 L19 0 L2 13 Z" fill="#0f172a" stroke="#f43f5e" stroke-width="1.8" stroke-linejoin="miter" />
          <rect x="5" y="-2" width="14" height="4" fill="#0f172a" />
        </svg>
      {:else if variant === 'gear'}
        <svg
          class="speech-tail-svg is-gear-tail"
          width="22"
          height="14"
          viewBox="0 0 22 14"
          aria-hidden="true"
        >
          <path d="M4 0 L18 0 L2 13 Z" fill="#17202e" stroke="#d99f3e" stroke-width="1.8" stroke-linejoin="miter" />
          <rect x="4" y="-2" width="14" height="4" fill="#17202e" />
        </svg>
      {:else}
        <svg
          class="speech-tail-svg is-sweat-tail"
          width="22"
          height="14"
          viewBox="0 0 22 14"
          aria-hidden="true"
        >
          <path d="M4 0 L18 0 L2 13 Z" fill="#0c1522" stroke="#38bdf8" stroke-width="1.8" stroke-linejoin="miter" />
          <rect x="4" y="-2" width="14" height="4" fill="#0c1522" />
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
    padding: 9px 14px;
    border-radius: 3px;
    border: 1.5px solid #64748b;
    border-left: 3px solid #cbd5e1;
    background: rgba(15, 23, 42, 0.94);
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.48);
  }

  /* 2. EXPLOSION — sleek crimson-edged threat alert */
  .svelte-speech.is-explosion {
    padding: 11px 16px;
    border: none;
    background: transparent;
    box-shadow: none;
    isolation: isolate;
    color: #ffe4e6;
    filter: drop-shadow(0 8px 18px rgba(0, 0, 0, 0.56));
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
    color: #fb7185;
    font-size: 11px;
    font-weight: 900;
    line-height: 1;
  }

  /* 3. GEAR — machined amber-trimmed industrial plate */
  .svelte-speech.is-gear {
    padding: 9px 14px;
    border-radius: 2px;
    background: rgba(23, 32, 46, 0.95);
    border: 1.5px solid #d99f3e;
    border-left: 3px solid #f5c56b;
    color: #fef3c7;
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.52);
    isolation: isolate;
  }

  .gear-bolt {
    position: absolute;
    width: 4px;
    height: 4px;
    background: #d99f3e;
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
