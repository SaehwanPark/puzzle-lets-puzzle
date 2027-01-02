<script lang="ts">
  import { onMount } from 'svelte';

  interface Props {
    title: string;
    message: string;
    confirmLabel: string;
    cancelLabel?: string;
    onConfirm: () => void;
    onCancel: () => void;
  }

  let { title, message, confirmLabel, cancelLabel = '취소', onConfirm, onCancel }: Props =
    $props();
  let dialog: HTMLDialogElement;

  onMount(() => {
    dialog.showModal();
    return () => dialog.close();
  });
</script>

<dialog
  bind:this={dialog}
  class="confirm-dialog"
  data-role="confirm-dialog"
  aria-labelledby="confirm-dialog-title"
  oncancel={(event) => {
    event.preventDefault();
    onCancel();
  }}
>
  <h2 id="confirm-dialog-title">{title}</h2>
  <p>{message}</p>
  <div class="confirm-actions">
    <button type="button" class="ctrl-btn" data-role="confirm-cancel" onclick={onCancel}>
      {cancelLabel}
    </button>
    <button type="button" class="ctrl-btn primary" data-role="confirm-accept" onclick={onConfirm}>
      {confirmLabel}
    </button>
  </div>
</dialog>

<style>
  .confirm-dialog {
    width: min(400px, calc(100vw - 32px));
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-modal);
    padding: 20px;
    background: var(--surface);
    color: var(--text);
  }
  .confirm-dialog::backdrop {
    background: #060911c7;
  }
  h2 {
    margin: 0 0 10px;
    font-size: 17px;
  }
  p {
    margin: 0 0 18px;
    color: var(--text-sub);
    font-size: 13px;
    line-height: 1.6;
  }
  .confirm-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
</style>
