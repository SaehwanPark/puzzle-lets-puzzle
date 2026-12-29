<script lang="ts">
  import type { FloorScoutPreview } from '../../../domain/run/run-types';
  import { ORB_SYMBOL } from '../formatters';

  interface Props {
    preview: FloorScoutPreview;
  }

  let { preview }: Props = $props();

  const boardModel = $derived.by(() => {
    const { rows, cols } = preview.board.dims;
    const telegraphedCells = new Set<string>();
    const wireRight = new Set<string>();
    const wireBottom = new Set<string>();

    for (const wire of Object.values(preview.hazards.wireByEdge)) {
      const keyA = `${wire.a.row},${wire.a.col}`;
      if (wire.a.row === wire.b.row && wire.b.col === wire.a.col + 1) wireRight.add(keyA);
      else if (wire.a.col === wire.b.col && wire.b.row === wire.a.row + 1) wireBottom.add(keyA);
    }
    for (const tg of preview.telegraphedHazards) {
      if (tg.hazard.kind === 'wire') continue;
      for (const coord of tg.hazard.coords) telegraphedCells.add(`${coord.row},${coord.col}`);
    }

    const cells: Array<{
      readonly key: string;
      readonly classes: string;
      readonly symbol: string;
    }> = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const orb = preview.board.cells[r]?.[c];
        if (!orb) continue;
        const key = `${r},${c}`;
        const classes = ['mini-cell', `orb-${orb.color}`];
        if (orb.lockHp > 0) classes.push('has-lock');
        if (orb.blindTurns > 0) classes.push('has-dark');
        if (preview.hazards.poisonByCell[key]) classes.push('has-poison');
        if (preview.hazards.cloudByCell[key]) classes.push('has-cloud');
        if (preview.hazards.tapeByCell[key]) classes.push('has-tape');
        if (preview.hazards.rouletteByCell[key]) classes.push('has-roulette');
        if (wireRight.has(key)) classes.push('has-wire-right');
        if (wireBottom.has(key)) classes.push('has-wire-bottom');
        if (telegraphedCells.has(key)) classes.push('has-telegraph');
        cells.push({
          key,
          classes: classes.join(' '),
          symbol: orb.blindTurns > 0 ? '?' : ORB_SYMBOL[orb.color],
        });
      }
    }
    return { cols, cells };
  });
</script>

<div
  class="mini-board"
  style={`grid-template-columns: repeat(${boardModel.cols}, minmax(0, 1fr));`}
>
  {#each boardModel.cells as cell (cell.key)}
    <span class={cell.classes}>{cell.symbol}</span>
  {/each}
</div>
