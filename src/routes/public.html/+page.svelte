<script lang="ts">
  import { store, signOut } from "$lib/db.svelte";

  let signedInCoaches = $derived(
    store.skaters.filter(
      (s) =>
        s.isCoach &&
        s._id &&
        store.attendanceMap[s._id] &&
        !store.attendanceMap[s._id].signOutTime,
    ),
  );
  let signedInSkaters = $derived(
    store.skaters.filter(
      (s) =>
        !s.isCoach &&
        s._id &&
        store.attendanceMap[s._id] &&
        !store.attendanceMap[s._id].signOutTime,
    ),
  );
</script>

<div class="public-view">
  <div class="view-header">
    <h2>Public Attendance Board</h2>
    <p class="date">
      {new Date().toLocaleDateString(undefined, {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      })}
    </p>
  </div>

  {#if signedInCoaches.length > 0}
    <div class="board-section">
      <h3 class="section-title">Coaches</h3>
      <div class="public-grid">
        {#each signedInCoaches as skater (skater._id)}
          {@const attendance = store.attendanceMap[skater._id!]}
          <div class="public-card coach-card">
            <div class="public-info">
              <span class="public-number">#{skater.number}</span>
              <h3>{skater.derbyName}</h3>
            </div>
          </div>
        {/each}
      </div>
    </div>
  {/if}

  <div class="board-section">
    <h3 class="section-title">Skaters</h3>
    {#if signedInSkaters.length === 0}
      <div class="empty-state">
        <p>No skaters are currently signed in.</p>
      </div>
    {:else}
      <div class="public-grid">
        {#each signedInSkaters as skater (skater._id)}
          {@const attendance = store.attendanceMap[skater._id!]}
          <div class="public-card skater-in">
            <div class="public-info">
              <span class="public-number">#{skater.number}</span>
              <h3>{skater.derbyName}</h3>
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>

<style>
  .public-view {
    animation: fadeIn 0.5s ease-out;
  }

  @keyframes fadeIn {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }

  .view-header {
    text-align: center;
    margin-bottom: 3rem;
  }

  .view-header h2 {
    font-size: 2rem;
    margin: 0;
    color: #f8fafc;
  }

  .date {
    color: #6366f1;
    font-weight: 600;
    margin-top: 0.5rem;
  }

  .public-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 2rem;
  }

  .public-card {
    background: rgba(30, 41, 59, 0.4);
    border: 1px solid rgba(255, 255, 255, 0.05);
    border-radius: 1.5rem;
    padding: 2rem;
    text-align: center;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    min-height: 200px;
  }

  .public-card.skater-in {
    background: rgba(34, 197, 94, 0.1);
    border-color: rgba(34, 197, 94, 0.2);
    transform: scale(1.02);
    box-shadow: 0 10px 25px -5px rgba(34, 197, 94, 0.1);
  }

  .board-section {
    margin-bottom: 4rem;
  }

  .section-title {
    font-size: 1.5rem;
    color: #94a3b8;
    margin-bottom: 1.5rem;
    text-transform: uppercase;
    letter-spacing: 0.1rem;
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
    padding-bottom: 0.5rem;
  }

  .public-card.coach-card {
    background: rgba(99, 102, 241, 0.1);
    border-color: rgba(99, 102, 241, 0.2);
    transform: scale(1.02);
  }

  .public-number {
    font-size: 1rem;
    font-weight: 800;
    color: #6366f1;
    margin-bottom: 0.5rem;
    display: block;
  }

  .public-card h3 {
    font-size: 1.75rem;
    margin: 0;
    color: #f8fafc;
  }

  .empty-state {
    text-align: center;
    padding: 5rem;
    background: rgba(30, 41, 59, 0.2);
    border-radius: 2rem;
    color: #64748b;
  }
</style>
