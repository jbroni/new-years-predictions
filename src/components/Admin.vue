<template>
  <div id="admin" class="page">
    <TopBar :years="years" />
    <div v-if="!isEmailUser" class="admin-content">
      <AdminLogin :loginError="loginError" />
    </div>
    <div v-else class="admin-content">
      <h1>Admin</h1>
      <div class="admin-controls">
        <select v-model="selectedYearId" class="year-select">
          <option disabled value="">Vælg år</option>
          <option v-for="year in years" :key="year.id" :value="year.id">
            {{ year.id }}
          </option>
        </select>
        <form class="new-year" @submit.prevent="createYear">
          <input
            v-model="newYearId"
            class="text-input year-input"
            inputmode="numeric"
            :placeholder="suggestedYearId"
          />
          <button class="btn" :disabled="creatingYear">Nyt år</button>
        </form>
        <button class="btn logout-button" @click="logout">Log ud</button>
      </div>
      <p v-if="yearError" class="error">{{ yearError }}</p>
      <template v-if="selectedYearId">
        <div class="tabs">
          <button
            v-for="tab in tabs"
            :key="tab.id"
            class="tab"
            :class="{ active: activeTab === tab.id }"
            @click="activeTab = tab.id"
          >
            {{ tab.label }}
          </button>
        </div>
        <Loading v-if="yearLoading" inline />
        <template v-else>
          <AdminQuestions
            v-if="activeTab === 'questions'"
            :yearId="selectedYearId"
            :closed="selectedYearClosed"
            :questions="questions"
            :participants="participants"
          />
          <AdminParticipants
            v-if="activeTab === 'participants'"
            :yearId="selectedYearId"
            :years="years"
            :questions="questions"
            :participants="participants"
          />
          <AdminPredictions
            v-if="activeTab === 'predictions'"
            :yearId="selectedYearId"
            :questions="questions"
            :participants="participants"
          />
        </template>
      </template>
    </div>
  </div>
</template>

<script lang="ts">
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import 'firebase/compat/firestore';

import AdminLogin, { redirectMarker } from '@/components/admin/AdminLogin.vue';
import AdminParticipants from '@/components/admin/AdminParticipants.vue';
import AdminPredictions from '@/components/admin/AdminPredictions.vue';
import AdminQuestions from '@/components/admin/AdminQuestions.vue';
import Loading from '@/components/Loading.vue';
import TopBar from '@/components/TopBar.vue';
import { db } from '@/db';
import { Participant } from '@/interfaces/participant';
import { Question } from '@/interfaces/question';
import { Year } from '@/interfaces/year';
import { adminEmail } from '../../environments/firebase';
import { Component, Vue } from 'vue-property-decorator';

@Component({
  data() {
    return {
      years: [],
      isEmailUser: false,
      loginError: '',
      selectedYearId: '',
      questions: [],
      participants: [],
      yearLoading: false,
      activeTab: 'questions',
      newYearId: '',
      creatingYear: false,
      yearError: ''
    };
  },
  components: {
    TopBar,
    Loading,
    AdminLogin,
    AdminQuestions,
    AdminParticipants,
    AdminPredictions
  },
  firestore: {
    years: db.collection('years')
  },
  watch: {
    selectedYearId(this: Admin, yearId: string) {
      this.bindYear(yearId);
    }
  }
})
export default class Admin extends Vue {
  private years!: Year[];
  private isEmailUser!: boolean;
  private loginError!: string;
  private selectedYearId!: string;
  private questions!: Question[];
  private participants!: Participant[];
  private yearLoading!: boolean;
  private activeTab!: string;
  private newYearId!: string;
  private creatingYear!: boolean;
  private yearError!: string;
  private tabs = [
    { id: 'questions', label: 'Spørgsmål' },
    { id: 'participants', label: 'Deltagere' },
    { id: 'predictions', label: 'Forudsigelser' }
  ];
  private unsubscribeAuth: (() => void) | null = null;

  public created(): void {
    this.unsubscribeAuth = firebase.auth().onAuthStateChanged(async user => {
      if (user && user.email && user.email !== adminEmail) {
        // Signed in with a Google account that is not the admin - drop it and
        // go back to the anonymous user the rest of the app runs as.
        this.isEmailUser = false;
        this.loginError = 'Ingen adgang.';
        await firebase.auth().signOut();
        await firebase.auth().signInAnonymously();
        return;
      }
      this.isEmailUser = !!(user && user.email);
      if (this.isEmailUser) {
        sessionStorage.removeItem(redirectMarker);
      }
    });
  }

  public beforeDestroy(): void {
    if (this.unsubscribeAuth) {
      this.unsubscribeAuth();
    }
  }

  public get selectedYearClosed(): boolean {
    const year = this.years.find(({ id }) => id === this.selectedYearId);
    return !!year && !!year.closed;
  }

  public get suggestedYearId(): string {
    const ids = this.years.map(year => parseInt(year.id, 10) || 0);
    return ids.length
      ? String(Math.max(...ids) + 1)
      : String(new Date().getFullYear());
  }

  public async createYear(): Promise<void> {
    const id = (this.newYearId.trim() || this.suggestedYearId).trim();
    this.yearError = '';
    if (!/^\d{4}$/.test(id)) {
      this.yearError = 'Året skal være fire cifre.';
      return;
    }
    if (this.years.some(year => year.id === id)) {
      this.yearError = `${id} findes allerede.`;
      return;
    }
    this.creatingYear = true;
    try {
      await db
        .collection('years')
        .doc(id)
        .set({});
      this.newYearId = '';
      this.selectedYearId = id;
      this.activeTab = 'questions';
    } catch (e) {
      this.yearError = `Kunne ikke oprette året: ${(e as Error).message}`;
    } finally {
      this.creatingYear = false;
    }
  }

  public async bindYear(yearId: string): Promise<void> {
    if (!yearId) {
      return;
    }
    this.yearLoading = true;
    const year = db.collection('years').doc(yearId);
    try {
      await Promise.all([
        this.$bind('questions', year.collection('questions')),
        this.$bind('participants', year.collection('participants'))
      ]);
    } finally {
      if (yearId === this.selectedYearId) {
        this.yearLoading = false;
      }
    }
  }

  public async logout(): Promise<void> {
    await firebase.auth().signOut();
  }
}
</script>

<style lang="scss" scoped>
@use './admin/admin.scss';

.admin-content {
  max-width: 700px;
  margin: 0 auto;
  padding: 0 16px;
}

.admin-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 24px;
}

.new-year {
  display: flex;
  gap: 6px;
}

.year-input {
  width: 80px;
}

.tabs {
  display: flex;
  gap: 4px;
  margin-bottom: 16px;
  border-bottom: 1px solid var(--color-border-strong);
}

.tab {
  padding: 8px 14px;
  background: transparent;
  color: var(--color-text-muted);
  border: none;
  border-bottom: 3px solid transparent;
  margin-bottom: -1px;
  font-size: 1em;
  cursor: pointer;

  &.active {
    color: var(--color-text);
    font-weight: 600;
    border-bottom-color: var(--color-border-strong);
  }
}

.year-select {
  padding: 8px 12px;
  font-size: 1em;
  background: var(--color-surface);
  color: var(--color-text);
  border: 1px solid var(--color-border-strong);
  border-radius: 4px;
  cursor: pointer;
}

.logout-button {
  margin-left: auto;
}
</style>
