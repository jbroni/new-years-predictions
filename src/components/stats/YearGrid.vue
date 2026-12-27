<template>
  <div>
    <div class="scroller">
      <table>
        <thead>
          <tr>
            <th scope="col" class="year">
              <span class="visually-hidden">År</span>
            </th>
            <th v-for="player in players" :key="player.id" scope="col">
              {{ player.name }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="row in rows"
            :key="row.yearId"
            :class="{ open: !row.finished }"
          >
            <th scope="row" class="year">
              <router-link :to="`/years/${row.yearId}`">{{
                row.yearId
              }}</router-link>
              <span v-if="!row.finished" class="progress">
                {{ row.determined }}/{{ row.questionCount }}<br />afgjort
              </span>
            </th>
            <td
              v-for="cell in row.cells"
              :key="cell.playerId"
              :class="{ won: cell.won, last: cell.last }"
            >
              <template v-if="cell.correct !== null">
                <span class="score">
                  <span v-if="cell.won" class="mark" title="Vinder">★</span>
                  <span v-if="cell.last" class="mark" title="Sidst">▼</span>
                  {{ cell.correct }}
                </span>
                <span class="track">
                  <span
                    class="fill"
                    :style="{ width: cell.percent + '%' }"
                  ></span>
                </span>
              </template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="legend">
      <span><span class="won-key">★</span> Vinder</span>
      <span><span class="last-key">▼</span> Sidst</span>
      <span>Rigtige svar pr. år</span>
    </p>
  </div>
</template>

<script lang="ts">
import { GridRow, Player } from '@/stats';
import { Component, Prop, Vue } from 'vue-property-decorator';

@Component
export default class YearGrid extends Vue {
  @Prop({ required: true }) private players!: Player[];
  @Prop({ required: true }) private rows!: GridRow[];
}
</script>

<style lang="scss" scoped>
.scroller {
  position: relative;
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
}

th,
td {
  padding: 9px 5px;
  text-align: center;
  vertical-align: top;
  font-weight: 400;
}

thead th {
  font-size: 12.5px;
  font-weight: 500;
  white-space: nowrap;
}

tbody th,
tbody td {
  border-top: 1px solid var(--color-border);
}

.year {
  position: sticky;
  left: 0;
  z-index: 1;
  padding-left: 0;
  text-align: left;
  font-size: 13.5px;
  font-variant-numeric: tabular-nums;
  background: var(--color-bg);

  a {
    color: var(--color-text);
    text-decoration: none;

    &:hover {
      text-decoration: underline;
      text-underline-offset: 3px;
    }
  }
}

.progress {
  display: block;
  font-size: 11px;
  line-height: 1.35;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.score {
  display: block;
  font-size: 15px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.mark {
  font-size: 10px;
  vertical-align: 1px;
}

.track {
  display: block;
  max-width: 56px;
  height: 3px;
  margin: 5px auto 0;
  border-radius: 2px;
  overflow: hidden;
  background: rgba(0, 0, 0, 0.08);
}

.fill {
  display: block;
  height: 100%;
  border-radius: 2px;
  background: var(--color-text-faint);
}

.won .score {
  font-weight: 600;
  color: var(--color-gold);
}

.won .fill {
  background: var(--color-gold);
}

.last .score {
  color: var(--color-wrong);
}

.last .fill {
  background: var(--color-wrong);
}

.open .score {
  color: var(--color-text-muted);
}

.legend {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin: 10px 0 0;
  font-size: 12px;
  color: var(--color-text-muted);
}

.won-key {
  color: var(--color-gold);
}

.last-key {
  color: var(--color-wrong);
}

@media (max-width: 480px) {
  th,
  td {
    padding-left: 3px;
    padding-right: 3px;
  }

  .year {
    padding-left: 0;
  }

  thead th {
    font-size: 12px;
  }
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
</style>
