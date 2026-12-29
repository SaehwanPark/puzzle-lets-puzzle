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
            <linearGradient id={`${uid}-exp-fill`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#fef9c3" />
              <stop offset="65%" stop-color="#fde047" />
              <stop offset="100%" stop-color="#facc15" />
            </linearGradient>
          </defs>
          <polygon
            points="12,16 38,24 44,5 72,21 96,3 119,19 146,2 169,19 198,6 206,24 238,16 226,35 256,42 229,53 252,70 220,68 228,88 194,76 178,94 150,76 126,93 102,76 74,92 60,74 28,86 38,67 6,62 30,48 4,34 32,31"
            fill={`url(#${uid}-exp-fill)`}
            stroke="#b91c1c"
            stroke-width="3.2"
            stroke-linejoin="round"
            vector-effect="non-scaling-stroke"
          />
        </svg>
        <span class="speech-mark-alert" aria-hidden="true">!</span>
      {:else if variant === 'gear'}
        <!-- Decorative bronze & steel interlocking gears behind the riveted frame -->
        <svg class="gear-deco gear-deco-tr" viewBox="0 0 56 56" aria-hidden="true">
          <g fill="#c88d42" stroke="#0f172a" stroke-width="2.2" stroke-linejoin="round">
            <path
              d="M28 5 l4 0 1.4 5.2 4.6 1.9 4.7-2.6 2.8 2.8-2.6 4.7 1.9 4.6L50 23v4l-5.2 1.4-1.9 4.6 2.6 4.7-2.8 2.8-4.7-2.6-4.6 1.9L32 45h-4l-1.4-5.2-4.6-1.9-4.7 2.6-2.8-2.8 2.6-4.7-1.9-4.6L10 27v-4l5.2-1.4 1.9-4.6-2.6-4.7 2.8-2.8 4.7 2.6 4.6-1.9z"
            />
            <circle cx="30" cy="25" r="9.5" fill="#9a6427" />
            <circle cx="30" cy="25" r="4.8" fill="#1e293b" />
          </g>
        </svg>
        <svg class="gear-deco gear-deco-l" viewBox="0 0 40 40" aria-hidden="true">
          <g fill="#94a3b8" stroke="#0f172a" stroke-width="2.2" stroke-linejoin="round">
            <path
              d="M17 4h6l1 4.2 3.4 1.4 3.6-2.2 4.2 4.2-2.2 3.6 1.4 3.4L38.6 20v6l-4.2 1-1.4 3.4 2.2 3.6-4.2 4.2-3.6-2.2-3.4 1.4-1 4.2h-6l-1-4.2-3.4-1.4-3.6 2.2-4.2-4.2 2.2-3.6-1.4-3.4L1.4 26v-6l4.2-1 1.4-3.4-2.2-3.6 4.2-4.2 3.6 2.2 3.4-1.4z"
            />
            <circle cx="20" cy="23" r="6" fill="#475569" />
          </g>
        </svg>
        <svg class="gear-deco gear-deco-br" viewBox="0 0 40 40" aria-hidden="true">
          <g fill="#d49a4c" stroke="#0f172a" stroke-width="2.2" stroke-linejoin="round">
            <path
              d="M17 4h6l1 4.2 3.4 1.4 3.6-2.2 4.2 4.2-2.2 3.6 1.4 3.4L38.6 20v6l-4.2 1-1.4 3.4 2.2 3.6-4.2 4.2-3.6-2.2-3.4 1.4-1 4.2h-6l-1-4.2-3.4-1.4-3.6 2.2-4.2-4.2 2.2-3.6-1.4-3.4L1.4 26v-6l4.2-1 1.4-3.4-2.2-3.6 4.2-4.2 3.6 2.2 3.4-1.4z"
            />
            <circle cx="20" cy="23" r="6" fill="#8b5a22" />
          </g>
        </svg>
        <span class="gear-bolt gear-bolt-tl" aria-hidden="true"></span>
        <span class="gear-bolt gear-bolt-tr" aria-hidden="true"></span>
        <span class="gear-bolt gear-bolt-bl" aria-hidden="true"></span>
        <span class="gear-bolt gear-bolt-br" aria-hidden="true"></span>
        <span class="gear-bolt gear-bolt-tm" aria-hidden="true"></span>
        <span class="gear-bolt gear-bolt-bm" aria-hidden="true"></span>
      {:else if variant === 'sweat'}
        <svg
          class="bubble-bg-svg cloud-svg"
          viewBox="0 0 240 90"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`${uid}-cloud-fill`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#ffffff" />
              <stop offset="76%" stop-color="#f8fafc" />
              <stop offset="100%" stop-color="#e2e8f0" />
            </linearGradient>
          </defs>
          <path
            d="M36 74 C14 74 4 60 6 44 C7 29 20 18 37 19 C48 6 70 2 88 12 C104 3 130 3 148 13 C166 4 190 7 201 21 C220 21 234 33 234 49 C234 64 221 75 202 75 C189 83 166 85 148 77 C130 85 104 85 88 77 C72 84 48 84 36 74 Z"
            fill={`url(#${uid}-cloud-fill)`}
            stroke="#0f172a"
            stroke-width="3"
            stroke-linejoin="round"
            vector-effect="non-scaling-stroke"
          />
        </svg>
        <svg class="sweat-drop-svg" width="26" height="32" viewBox="0 0 26 32" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-drop`} x1="0.25" y1="0.1" x2="0.8" y2="1">
              <stop offset="0%" stop-color="#bae6fd" />
              <stop offset="45%" stop-color="#38bdf8" />
              <stop offset="100%" stop-color="#0284c7" />
            </linearGradient>
          </defs>
          <path
            d="M13 2 C13 2 3.5 14.5 3.5 21.5 C3.5 26.8 7.7 30 13 30 C18.3 30 22.5 26.8 22.5 21.5 C22.5 14.5 13 2 13 2 Z"
            fill={`url(#${uid}-drop)`}
            stroke="#0f172a"
            stroke-width="2.4"
            stroke-linejoin="round"
          />
          <path
            d="M8.8 20.5 C8.4 17.5 10 14 11.8 11.4"
            fill="none"
            stroke="#f0f9ff"
            stroke-width="2.2"
            stroke-linecap="round"
          />
          <circle cx="10.2" cy="24.5" r="1.4" fill="#e0f2fe" />
        </svg>
      {/if}

      <span class="speech-copy">{speech.text}</span>

      {#if variant === 'normal'}
        <svg class="speech-tail-svg" width="28" height="19" viewBox="0 0 28 19" aria-hidden="true">
          <path
            d="M8 0 C10 6 7 12 2 17 C12 14 20 8 24 0 Z"
            fill="#ffffff"
            stroke="#0f172a"
            stroke-width="3"
            stroke-linejoin="round"
          />
          <rect x="4" y="-3" width="22" height="6" fill="#ffffff" />
        </svg>
      {:else if variant === 'explosion'}
        <svg
          class="speech-tail-svg is-explosion-tail"
          width="30"
          height="22"
          viewBox="0 0 30 22"
          aria-hidden="true"
        >
          <path d="M9 0 L23 0 L2 20 Z" fill="#facc15" stroke="#b91c1c" stroke-width="3" stroke-linejoin="round" />
          <rect x="6" y="-4" width="19" height="7" fill="#fde047" />
        </svg>
      {:else if variant === 'gear'}
        <svg
          class="speech-tail-svg is-gear-tail"
          width="30"
          height="22"
          viewBox="0 0 30 22"
          aria-hidden="true"
        >
          <path
            d="M4 0 L24 0 L2 20 Z"
            fill="#c89248"
            stroke="#0f172a"
            stroke-width="2.6"
            stroke-linejoin="round"
          />
          <path d="M9 -1 L18 -1 L6 12 Z" fill="#ffffff" />
        </svg>
      {:else}
        <svg
          class="speech-tail-svg is-sweat-tail"
          width="28"
          height="19"
          viewBox="0 0 28 19"
          aria-hidden="true"
        >
          <path
            d="M8 0 C9 6 7 11 2 16 C11 13 18 8 22 0 Z"
            fill="#e2e8f0"
            stroke="#0f172a"
            stroke-width="2.8"
            stroke-linejoin="round"
          />
          <rect x="5" y="-3" width="19" height="6" fill="#e2e8f0" />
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
    gap: 5px;
    color: #0f172a;
    font-size: 12.5px;
    font-weight: 800;
    line-height: 1.36;
  }

  .svelte-speech::after {
    display: none;
  }

  /* 1. NORMAL — smooth horizontal oval white bubble */
  .svelte-speech.is-normal {
    padding: 12px 18px;
    border-radius: 50% / 48%;
    border: 3px solid #0f172a;
    background: #ffffff;
    box-shadow:
      inset 0 -5px 0 rgba(203, 213, 225, 0.55),
      4px 4px 0 rgba(15, 23, 42, 0.55);
  }

  /* 2. EXPLOSION — spiky starburst, yellow fill, red outline */
  .svelte-speech.is-explosion {
    padding: 20px 28px;
    border: none;
    background: transparent;
    box-shadow: none;
    isolation: isolate;
    filter: drop-shadow(3px 3px 0 rgba(15, 23, 42, 0.55));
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
    color: #b91c1c;
    font-size: 17px;
    font-weight: 900;
    line-height: 1;
  }

  /* 3. GEAR — steampunk riveted metallic frame + corner bolts + decorative gears */
  .svelte-speech.is-gear {
    padding: 11px 16px;
    border-radius: 8px;
    background: #ffffff;
    border: 7px solid #6b7b8f;
    box-shadow:
      inset 0 0 0 2px #0f172a,
      0 0 0 2.5px #0f172a,
      4px 4px 0 rgba(15, 23, 42, 0.58);
    isolation: isolate;
  }

  .gear-deco {
    position: absolute;
    pointer-events: none;
    z-index: -1;
  }

  .gear-deco-tr {
    width: 40px;
    height: 40px;
    top: -22px;
    right: -12px;
  }

  .gear-deco-l {
    width: 28px;
    height: 28px;
    top: 50%;
    left: -20px;
    transform: translateY(-50%);
  }

  .gear-deco-br {
    width: 30px;
    height: 30px;
    bottom: -18px;
    right: -8px;
  }

  .gear-bolt {
    position: absolute;
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background: radial-gradient(circle at 35% 35%, #f5d08a, #a16f2f 75%);
    border: 1px solid #0f172a;
    pointer-events: none;
  }

  .gear-bolt-tl {
    top: -6px;
    left: -6px;
  }

  .gear-bolt-tr {
    top: -6px;
    right: -6px;
  }

  .gear-bolt-bl {
    bottom: -6px;
    left: -6px;
  }

  .gear-bolt-br {
    bottom: -6px;
    right: -6px;
  }

  .gear-bolt-tm {
    top: -6px;
    left: 50%;
    transform: translateX(-50%);
  }

  .gear-bolt-bm {
    bottom: -6px;
    left: 50%;
    transform: translateX(-50%);
  }

  /* 4. SWEAT DROP — fluffy white cloud bubble + blue teardrop on top-right */
  .svelte-speech.is-sweat {
    padding: 16px 26px 16px 20px;
    border: none;
    background: transparent;
    box-shadow: none;
    isolation: isolate;
    filter: drop-shadow(3px 3px 0 rgba(15, 23, 42, 0.45));
  }

  .sweat-drop-svg {
    position: absolute;
    top: -12px;
    right: 6px;
    pointer-events: none;
  }

  .speech-copy {
    word-break: keep-all;
  }

  .speech-tail-svg {
    position: absolute;
    bottom: -15px;
    left: 22px;
    overflow: visible;
    pointer-events: none;
  }

  .speech-tail-svg.is-explosion-tail {
    bottom: -9px;
    left: 34px;
  }

  .speech-tail-svg.is-gear-tail {
    bottom: -22px;
    left: 16px;
  }

  .speech-tail-svg.is-sweat-tail {
    bottom: -8px;
    left: 28px;
  }
</style>
