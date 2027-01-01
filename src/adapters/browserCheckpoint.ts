import {
  decodeCheckpoint,
  encodeCheckpoint,
  type CheckpointRead,
  type SavedCampaign,
} from '../config/campaign-checkpoint';
import type { CampaignRules } from '../config/player-settings';
import { CURRENT_EDITION, type CampaignEdition } from '../config/run-routes';
import { DIFFICULTY_LABELS } from '../config/session-options';
import { enteredZone } from '../domain/run/run-checkpoint';
import type { RunConfig, RunState } from '../domain/run/run-types';

const KEY = 'puzzle-lets-puzzle.checkpoint';
type Slot = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export type CheckpointStatus =
  CheckpointRead | { readonly kind: 'empty' | 'unavailable' | 'debug' };
type Confirm = (message: string) => boolean;

function makeId() {
  // Two runs can have the same seed, party and exact outcome.
  return crypto.getRandomValues(new Uint32Array(4)).join('-');
}

export function browserCheckpoint(debug: boolean, access: () => Slot = () => window.localStorage) {
  // Only the exact record resumed (or an explicitly emptied slot) may be replaced.
  let owner: { raw: string | null; edition: CampaignEdition } | undefined;
  let shown: string | null = null;

  function read(): CheckpointStatus {
    if (debug) return { kind: 'debug' };
    try {
      shown = access().getItem(KEY);
      return shown === null ? { kind: 'empty' } : decodeCheckpoint(shown);
    } catch {
      return { kind: 'unavailable' };
    }
  }

  function replace(expected: string | null, next: string | null): boolean {
    try {
      const storage = access();
      if (storage.getItem(KEY) !== expected) return false;
      if (next === null) storage.removeItem(KEY);
      else storage.setItem(KEY, next);
      return storage.getItem(KEY) === next;
    } catch {
      return false;
    }
  }

  function resume(): SavedCampaign | null {
    const previous = shown;
    const current = read();
    if (current.kind !== 'ready' || shown !== previous) return null;
    owner = { raw: shown, edition: current.edition };
    return current;
  }

  // Broken/foreign versions remain available for recovery. Only explicit discard can remove them.
  function discardInvalid(confirm: Confirm): boolean {
    const previous = shown;
    const current = read();
    if (
      (current.kind !== 'invalid' && current.kind !== 'incompatible') ||
      previous === null ||
      previous !== shown
    )
      return false;
    if (!confirm('불러올 수 없는 저장 기록을 삭제할까요? 삭제하면 복구할 수 없습니다.'))
      return true;
    return replace(previous, null);
  }

  function start(confirm: Confirm, restart = false): string | null {
    const expected = restart ? owner?.raw : shown;
    const current = read();
    if (current.kind === 'debug') return '디버그 모드 · 진행을 저장하지 않습니다.';
    if (current.kind === 'ready' && expected === shown) {
      const { floor, rules } = current;
      const description = DIFFICULTY_LABELS[rules.difficulty] + ' ' + floor + '층 정찰';
      if (
        !confirm(
          description +
            ' 저장 기록을 삭제하고 현재 규칙으로 1층부터 시작할까요? 삭제하면 복구할 수 없습니다.',
        )
      )
        return null;
      if (replace(shown, null)) {
        owner = { raw: null, edition: CURRENT_EDITION };
        return '';
      }
    } else if (current.kind === 'empty') {
      owner = { raw: null, edition: CURRENT_EDITION };
      return '';
    }
    owner = undefined;
    return '저장 불가 · 기존 기록을 변경하지 않고 이번 캠페인을 진행합니다.';
  }

  function transition(before: RunState, after: RunState, run: RunConfig, rules: CampaignRules) {
    if (owner === undefined || before.phase === after.phase) return null;
    if (after.phase === 'RUN_VICTORY' || after.phase === 'RUN_DEFEAT') {
      const previous = owner.raw;
      owner = undefined;
      if (previous === null) return null;
      return replace(previous, null)
        ? '이 도전의 저장 기록을 지웠습니다.'
        : '저장 기록을 지우지 못했습니다. 시작 화면에서 확인해 주세요.';
    }
    if (!enteredZone(before, after, run)) return null;
    const previous = owner;
    owner = undefined;
    try {
      const text = encodeCheckpoint(after, rules, run, makeId(), previous.edition);
      const saved = decodeCheckpoint(text);
      if (saved.kind === 'ready' && replace(previous.raw, text)) {
        owner = { raw: text, edition: previous.edition };
        return (
          saved.floor + '층 정찰 자동 저장 완료 · 캠페인을 완료하거나 패배하면 기록이 사라집니다.'
        );
      }
    } catch {
      // Failure to create a save must never interrupt a settled run.
    }
    return '저장 실패 · 브라우저 저장 공간이나 다른 창의 기록을 확인하세요. 플레이는 계속할 수 있습니다.';
  }

  return {
    read,
    start,
    resume,
    transition,
    discardInvalid,
    leave() {
      owner = undefined;
    },
  };
}
