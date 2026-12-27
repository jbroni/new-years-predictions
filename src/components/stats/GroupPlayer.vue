<template>
  <div>
    <p class="intro">
      Hvis flertallets svar var en deltager, havde det vundet
      <strong>{{ group.wins }} af {{ group.years.length }} år</strong> med
      <strong>{{ formatAverage(group.average) }}</strong> rigtige i snit. Står
      stemmerne lige, giver spørgsmålet et halvt point.
    </p>
    <table>
      <thead>
        <tr>
          <th scope="col" class="year">ÅR</th>
          <th scope="col">RIGTIGE</th>
          <th scope="col">STEMMELIGHED</th>
          <th scope="col">PLACERING</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="year in group.years" :key="year.yearId">
          <th scope="row" class="year">{{ year.yearId }}</th>
          <td>
            {{ String(year.correct).replace('.', ',') }} af
            {{ year.questionCount }}
          </td>
          <td>{{ year.split }}</td>
          <td :class="{ won: year.place === 1 }">
            <span v-if="year.place === 1" class="mark">★</span> nr.
            {{ year.place }}
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script lang="ts">
import { formatAverage, GroupStats } from '@/stats';
import { Component, Prop, Vue } from 'vue-property-decorator';

@Component
export default class GroupPlayer extends Vue {
  @Prop({ required: true }) private group!: GroupStats;

  public formatAverage = formatAverage;
}
</script>

<style lang="scss" scoped>
.intro {
  margin: 0 0 8px;
  font-size: 13.5px;
  line-height: 1.45;
  color: var(--color-text-muted);

  strong {
    font-weight: 600;
    color: var(--color-text);
  }
}

table {
  width: 100%;
  border-collapse: collapse;
}

th,
td {
  padding: 10px 0 10px 8px;
  text-align: right;
  font-size: 15px;
  font-weight: 400;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

thead th {
  padding-bottom: 6px;
  font-size: 10.5px;
  letter-spacing: 0.1em;
  color: var(--color-text-muted);
}

tbody tr {
  border-top: 1px solid var(--color-border);
}

.year {
  padding-left: 0;
  text-align: left;
}

.won {
  font-weight: 600;
  color: var(--color-gold);
}

.mark {
  font-size: 10px;
  vertical-align: 1px;
}
</style>
