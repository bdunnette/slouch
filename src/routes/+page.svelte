<script lang="ts">
  import {
    getDB,
    getRemoteUrl,
    setRemoteUrl,
    store,
    signIn,
    signOut,
    getAttendanceHistory,
  } from "$lib/db.svelte";
  import type { Skater, Attendance } from "$lib/types";

  let showForm = $state(false);
  let showSettings = $state(false);
  let remoteUrl = $state(getRemoteUrl());
  let editingId = $state<string | null>(null);
  let searchQuery = $state("");

  // Attendance History State
  let viewingHistorySkater = $state<Skater | null>(null);
  let historyEntries = $state<Attendance[]>([]);
  let editingAttendance = $state<Attendance | null>(null);

  let filteredSkaters = $derived(
    store.skaters.filter(
      (s) =>
        s.derbyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.number.includes(searchQuery) ||
        s.guardianName?.toLowerCase().includes(searchQuery.toLowerCase()),
    ),
  );

  async function updateRemoteUrl(e: SubmitEvent) {
    e.preventDefault();
    await setRemoteUrl(remoteUrl);
    showSettings = false;
  }

  let newSkater = $state<Omit<Skater, "_id" | "_rev">>({
    type: "skater",
    derbyName: "",
    number: "",
    guardianName: "",
    guardianEmail: "",
    guardianPhone: "",
    isCoach: false,
    createdAt: new Date().toISOString(),
  });

  function resetForm() {
    newSkater = {
      type: "skater",
      derbyName: "",
      number: "",
      guardianName: "",
      guardianEmail: "",
      guardianPhone: "",
      isCoach: false,
      createdAt: new Date().toISOString(),
    };
    editingId = null;
    showForm = false;
  }

  async function saveSkater(e: SubmitEvent) {
    e.preventDefault();
    const db = await getDB();
    if (!db) return;

    try {
      if (editingId) {
        const existing = store.skaters.find((s) => s._id === editingId);
        if (!existing) return;

        await db.put({
          ...existing,
          ...newSkater,
          _id: editingId,
          _rev: existing._rev,
        });
      } else {
        const doc = {
          ...newSkater,
          _id: `skater_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          createdAt: new Date().toISOString(),
        };
        await db.put(doc);
      }

      resetForm();
    } catch (err) {
      console.error("Error saving skater:", err);
    }
  }

  function startEdit(skater: Skater) {
    editingId = skater._id!;
    newSkater = {
      type: "skater",
      derbyName: skater.derbyName,
      number: skater.number,
      guardianName: skater.guardianName,
      guardianEmail: skater.guardianEmail,
      guardianPhone: skater.guardianPhone,
      isCoach: skater.isCoach,
      createdAt: skater.createdAt,
    };
    showForm = true;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteSkater(skater: Skater) {
    const db = await getDB();
    if (!db || !skater._id || !skater._rev) return;
    if (confirm(`Are you sure you want to remove ${skater.derbyName}?`)) {
      try {
        await db.remove(skater._id, skater._rev);
      } catch (err) {
        console.error("Error deleting skater:", err);
      }
    }
  }

  async function showHistory(skater: Skater) {
    viewingHistorySkater = skater;
    historyEntries = await getAttendanceHistory(skater._id!);
  }

  async function deleteAttendance(attendance: Attendance) {
    const db = await getDB();
    if (!db || !attendance._id || !attendance._rev) return;
    if (confirm("Delete this attendance record?")) {
      try {
        await db.remove(attendance._id, attendance._rev);
        if (viewingHistorySkater) {
          historyEntries = await getAttendanceHistory(
            viewingHistorySkater._id!,
          );
        }
      } catch (err) {
        console.error("Error deleting attendance:", err);
      }
    }
  }

  async function saveAttendanceEdit(e: SubmitEvent) {
    e.preventDefault();
    const db = await getDB();
    if (!db || !editingAttendance) return;

    try {
      await db.put(editingAttendance);
      editingAttendance = null;
      if (viewingHistorySkater) {
        historyEntries = await getAttendanceHistory(viewingHistorySkater._id!);
      }
    } catch (err) {
      console.error("Error saving attendance:", err);
    }
  }
</script>

<div class="actions">
  <button class="btn-secondary" onclick={() => (showSettings = !showSettings)}>
    Settings
  </button>
  <button
    class="btn-primary"
    onclick={() => (showForm ? resetForm() : (showForm = true))}
  >
    {showForm ? "Cancel" : "Add New Skater"}
  </button>
</div>

{#if showSettings}
  <div class="form-card settings-card">
    <h2>Sync Settings</h2>
    <form onsubmit={updateRemoteUrl}>
      <div class="input-group">
        <label for="remoteUrl">Remote CouchDB URL</label>
        <input
          type="text"
          id="remoteUrl"
          bind:value={remoteUrl}
          placeholder="http://user:pass@host:port/db"
          required
        />
        <p class="help-text">
          Include credentials in the URL if required: <code
            >http://admin:admin@localhost:5984/sloth</code
          >
        </p>
      </div>
      <div class="form-footer">
        <button type="submit" class="btn-submit">Save Settings</button>
      </div>
    </form>
  </div>
{/if}

{#if showForm}
  <div class="form-card">
    <h2>{editingId ? "Edit Skater" : "Register Skater"}</h2>
    <form onsubmit={saveSkater}>
      <div class="form-grid">
        <div class="input-group">
          <label for="derbyName">Derby Name</label>
          <input
            type="text"
            id="derbyName"
            bind:value={newSkater.derbyName}
            required
            placeholder="e.g. Rolling Thunder"
          />
        </div>
        <div class="input-group">
          <label for="number">Number</label>
          <input
            type="text"
            id="number"
            bind:value={newSkater.number}
            required
            placeholder="e.g. 42"
          />
        </div>
        <div class="input-group">
          <label for="guardianName">Guardian Name</label>
          <input
            type="text"
            id="guardianName"
            bind:value={newSkater.guardianName}
            required={!newSkater.isCoach}
            placeholder={newSkater.isCoach
              ? "Optional for coaches"
              : "Parent/Guardian"}
          />
        </div>
        <div class="input-group">
          <label for="guardianEmail">Guardian Email</label>
          <input
            type="email"
            id="guardianEmail"
            bind:value={newSkater.guardianEmail}
            required={!newSkater.isCoach}
            placeholder={newSkater.isCoach
              ? "Optional for coaches"
              : "email@example.com"}
          />
        </div>
        <div class="input-group">
          <label for="guardianPhone">Guardian Phone</label>
          <input
            type="tel"
            id="guardianPhone"
            bind:value={newSkater.guardianPhone}
            required={!newSkater.isCoach}
            placeholder={newSkater.isCoach
              ? "Optional for coaches"
              : "555-0199"}
          />
        </div>
        <div class="input-group checkbox-group">
          <label class="checkbox-label">
            <input type="checkbox" bind:checked={newSkater.isCoach} />
            Is Coach
          </label>
        </div>
      </div>
      <div class="form-footer">
        <button type="submit" class="btn-submit"
          >{editingId ? "Update Skater" : "Submit Registration"}</button
        >
      </div>
    </form>
  </div>
{/if}

<div class="roster-section">
  <div class="roster-header">
    <div class="header-left">
      <h2>Current Roster</h2>
      <span class="count">{filteredSkaters.length} Skaters</span>
    </div>
    <div class="search-bar">
      <input
        type="text"
        bind:value={searchQuery}
        placeholder="Search by name, #, or guardian..."
      />
      {#if searchQuery}
        <button class="btn-clear" onclick={() => (searchQuery = "")}
          >&times;</button
        >
      {/if}
    </div>
  </div>

  {#if store.skaters.length === 0}
    <div class="empty-state">
      <p>No skaters registered yet.</p>
    </div>
  {:else if filteredSkaters.length === 0}
    <div class="empty-state">
      <p>No skaters match your search.</p>
    </div>
  {:else}
    <div class="skater-grid">
      {#each filteredSkaters as skater (skater._id)}
        <div class="skater-card">
          <div class="skater-info">
            <div class="name-header">
              <span class="skater-number">#{skater.number}</span>
              {#if skater.isCoach}
                <span class="coach-badge">COACH</span>
              {/if}
            </div>
            <h3>{skater.derbyName}</h3>
          </div>
          {#if skater.guardianName || skater.guardianEmail || skater.guardianPhone}
            <div class="guardian-info">
              {#if skater.guardianName}
                <p><strong>Guardian:</strong> {skater.guardianName}</p>
              {/if}
              {#if skater.guardianEmail}
                <p class="email">{skater.guardianEmail}</p>
              {/if}
              {#if skater.guardianPhone}
                <p class="phone">
                  <a href="tel:{skater.guardianPhone}">{skater.guardianPhone}</a
                  >
                </p>
              {/if}
            </div>
          {/if}
          <div class="attendance-section">
            {#if skater._id && store.attendanceMap[skater._id]}
              {@const attendance = store.attendanceMap[skater._id]}
              <div class="attendance-status">
                {#if attendance.signOutTime}
                  <div class="status-pill signed-out">
                    Out @ {new Date(attendance.signOutTime).toLocaleTimeString(
                      [],
                      {
                        hour: "2-digit",
                        minute: "2-digit",
                      },
                    )}
                  </div>
                {:else}
                  <button
                    class="btn-signout"
                    onclick={() => skater._id && signOut(skater._id)}
                    >Sign Out</button
                  >
                  <div class="status-pill signed-in">
                    In @ {new Date(attendance.signInTime).toLocaleTimeString(
                      [],
                      {
                        hour: "2-digit",
                        minute: "2-digit",
                      },
                    )}
                  </div>
                {/if}
              </div>
            {:else}
              <button
                class="btn-signin"
                onclick={() => skater._id && signIn(skater._id)}>Sign In</button
              >
            {/if}
          </div>
          <div class="card-actions">
            <button
              class="btn-card-action history"
              onclick={() => showHistory(skater)}
              title="Attendance History"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                ><circle cx="12" cy="12" r="10"></circle><polyline
                  points="12 6 12 12 16 14"
                ></polyline></svg
              >
            </button>
            <button
              class="btn-card-action edit"
              onclick={() => startEdit(skater)}
              title="Edit"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                ><path
                  d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"
                ></path><path
                  d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"
                ></path></svg
              >
            </button>
            <button
              class="btn-card-action delete"
              onclick={() => deleteSkater(skater)}
              title="Delete"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                ><path
                  d="M3 6h18m-2 0v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6m3 0V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"
                ></path></svg
              >
            </button>
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>

{#if viewingHistorySkater}
  <div
    class="modal-overlay"
    role="presentation"
    onclick={() => (viewingHistorySkater = null)}
  >
    <div
      class="modal-content"
      role="dialog"
      aria-modal="true"
      tabindex="-1"
      onclick={(e) => e.stopPropagation()}
      onkeydown={(e) => e.key === "Escape" && (viewingHistorySkater = null)}
    >
      <div class="modal-header">
        <h3>Attendance History: {viewingHistorySkater.derbyName}</h3>
        <button class="btn-close" onclick={() => (viewingHistorySkater = null)}
          >&times;</button
        >
      </div>

      <div class="history-list">
        {#if historyEntries.length === 0}
          <p class="empty-msg">No attendance records found.</p>
        {:else}
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>In</th>
                <th>Out</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {#each historyEntries as entry (entry._id)}
                <tr>
                  <td>{entry.date}</td>
                  <td>
                    {#if editingAttendance?._id === entry._id}
                      <input
                        type="text"
                        bind:value={editingAttendance.signInTime}
                      />
                    {:else}
                      {new Date(entry.signInTime).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    {/if}
                  </td>
                  <td>
                    {#if editingAttendance?._id === entry._id}
                      <input
                        type="text"
                        bind:value={editingAttendance.signOutTime}
                      />
                    {:else}
                      {entry.signOutTime
                        ? new Date(entry.signOutTime).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "--"}
                    {/if}
                  </td>
                  <td class="table-actions">
                    {#if editingAttendance?._id === entry._id}
                      <button
                        class="btn-save"
                        onclick={(e) => saveAttendanceEdit(e as any)}
                        >Save</button
                      >
                      <button
                        class="btn-cancel"
                        onclick={() => (editingAttendance = null)}
                        >Cancel</button
                      >
                    {:else}
                      <button
                        class="btn-edit-small"
                        onclick={() => (editingAttendance = { ...entry })}
                        >Edit</button
                      >
                      <button
                        class="btn-delete-small"
                        onclick={() => deleteAttendance(entry)}>Delete</button
                      >
                    {/if}
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        {/if}
      </div>
    </div>
  </div>
{/if}

<style>
  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 1rem;
    margin-bottom: 2rem;
  }

  .btn-secondary {
    padding: 0.75rem 1.5rem;
    background: #334155;
    border: 1px solid #475569;
    border-radius: 0.75rem;
    color: #f8fafc;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s;
  }

  .btn-secondary:hover {
    background: #475569;
  }

  .help-text {
    font-size: 0.75rem;
    color: #94a3b8;
    margin: 0.5rem 0 0 0;
  }

  code {
    background: #0f172a;
    padding: 0.1rem 0.3rem;
    border-radius: 0.2rem;
    color: #cbd5e1;
  }

  .btn-primary {
    padding: 0.75rem 1.5rem;
    background: linear-gradient(135deg, #6366f1 0%, #a855f7 100%);
    border: none;
    border-radius: 0.75rem;
    color: white;
    font-weight: 600;
    cursor: pointer;
    transition:
      transform 0.2s,
      box-shadow 0.2s;
    box-shadow:
      0 4px 6px -1px rgba(0, 0, 0, 0.1),
      0 2px 4px -1px rgba(0, 0, 0, 0.06);
  }

  .btn-primary:hover {
    transform: translateY(-2px);
    box-shadow:
      0 10px 15px -3px rgba(0, 0, 0, 0.1),
      0 4px 6px -2px rgba(0, 0, 0, 0.05);
  }

  .form-card {
    background: rgba(30, 41, 59, 0.7);
    backdrop-filter: blur(12px);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 1.5rem;
    padding: 2.5rem;
    margin-bottom: 3rem;
    animation: slideDown 0.3s ease-out;
  }

  @keyframes slideDown {
    from {
      opacity: 0;
      transform: translateY(-20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .form-card h2 {
    margin-top: 0;
    margin-bottom: 2rem;
    color: #f8fafc;
    font-weight: 700;
  }

  .form-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
    gap: 1.5rem;
  }

  .input-group {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  label {
    font-size: 0.875rem;
    font-weight: 500;
    color: #94a3b8;
  }

  input {
    padding: 0.75rem 1rem;
    background: #0f172a;
    border: 1px solid #334155;
    border-radius: 0.5rem;
    color: white;
    font-size: 1rem;
    transition:
      border-color 0.2s,
      box-shadow 0.2s;
  }

  input:focus {
    outline: none;
    border-color: #6366f1;
    box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.2);
  }

  .form-footer {
    margin-top: 2rem;
    display: flex;
    justify-content: flex-end;
  }

  .btn-submit {
    padding: 0.75rem 2rem;
    background: #f8fafc;
    color: #0f172a;
    border: none;
    border-radius: 0.5rem;
    font-weight: 700;
    cursor: pointer;
    transition: background 0.2s;
  }

  .btn-submit:hover {
    background: #e2e8f0;
  }

  .roster-section {
    margin-top: 3rem;
  }

  .roster-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 2rem;
    gap: 1rem;
    flex-wrap: wrap;
  }

  .header-left {
    display: flex;
    align-items: center;
    gap: 1rem;
  }

  .search-bar {
    position: relative;
    flex: 1;
    max-width: 400px;
    min-width: 250px;
  }

  .search-bar input {
    width: 100%;
    padding: 0.75rem 1rem;
    padding-right: 2.5rem;
    background: rgba(30, 41, 59, 0.4);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 0.75rem;
    color: #f8fafc;
    font-size: 0.9rem;
    transition: all 0.2s;
  }

  .search-bar input:focus {
    outline: none;
    border-color: #6366f1;
    background: rgba(30, 41, 59, 0.6);
    box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.1);
  }

  .btn-clear {
    position: absolute;
    right: 0.75rem;
    top: 50%;
    transform: translateY(-50%);
    background: transparent;
    border: none;
    color: #94a3b8;
    font-size: 1.25rem;
    cursor: pointer;
    line-height: 1;
    padding: 0.25rem;
  }

  .btn-clear:hover {
    color: #f8fafc;
  }

  .roster-header h2 {
    margin: 0;
    font-size: 1.5rem;
  }

  .count {
    background: #334155;
    padding: 0.25rem 0.75rem;
    border-radius: 1rem;
    font-size: 0.875rem;
    font-weight: 600;
    color: #cbd5e1;
  }

  .skater-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 1.5rem;
  }

  .skater-card {
    background: rgba(30, 41, 59, 0.4);
    border: 1px solid rgba(255, 255, 255, 0.05);
    border-radius: 1rem;
    padding: 1.5rem;
    position: relative;
    transition:
      transform 0.2s,
      border-color 0.2s;
  }

  .skater-card:hover {
    transform: translateY(-4px);
    border-color: rgba(99, 102, 241, 0.3);
    background: rgba(30, 41, 59, 0.6);
  }

  .skater-info {
    margin-bottom: 1rem;
  }

  .name-header {
    display: flex;
    justify-content: flex-start;
    align-items: center;
    gap: 0.75rem;
    margin-bottom: 0.25rem;
  }

  .coach-badge {
    background: #6366f1;
    color: white;
    font-size: 0.6rem;
    font-weight: 900;
    padding: 0.1rem 0.4rem;
    border-radius: 0.25rem;
    letter-spacing: 0.05rem;
  }

  .skater-number {
    display: block;
    font-size: 0.75rem;
    font-weight: 800;
    color: #6366f1;
    text-transform: uppercase;
  }

  .checkbox-group {
    display: flex;
    align-items: center;
    grid-column: span 2;
  }

  .checkbox-label {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    color: #f8fafc;
    font-weight: 600;
    cursor: pointer;
    user-select: none;
  }

  .checkbox-label input {
    width: 1.25rem;
    height: 1.25rem;
  }

  .skater-card h3 {
    margin: 0;
    font-size: 1.25rem;
    color: #f8fafc;
  }

  .guardian-info {
    border-top: 1px solid rgba(255, 255, 255, 0.05);
    padding-top: 1rem;
    font-size: 0.875rem;
  }

  .guardian-info p {
    margin: 0.25rem 0;
    color: #cbd5e1;
  }

  .guardian-info .email {
    color: #6366f1;
  }

  .phone a {
    color: inherit;
    text-decoration: none;
    transition: color 0.1s;
  }

  .phone a:hover {
    color: #6366f1;
    text-decoration: underline;
  }

  .attendance-section {
    margin-top: 1.5rem;
    padding-top: 1rem;
    border-top: 1px solid rgba(255, 255, 255, 0.05);
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .btn-signin {
    width: 100%;
    padding: 0.6rem;
    background: #22c55e;
    color: white;
    border: none;
    border-radius: 0.5rem;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s;
  }

  .btn-signin:hover {
    background: #16a34a;
  }

  .btn-signout {
    width: 100%;
    padding: 0.6rem;
    background: #ef4444;
    color: white;
    border: none;
    border-radius: 0.5rem;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s;
  }

  .btn-signout:hover {
    background: #dc2626;
  }

  .attendance-status {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    align-items: center;
  }

  .status-pill {
    font-size: 0.75rem;
    font-weight: 700;
    padding: 0.25rem 0.75rem;
    border-radius: 1rem;
    text-transform: uppercase;
  }

  .signed-in {
    background: rgba(34, 197, 94, 0.1);
    color: #4ade80;
    border: 1px solid rgba(74, 222, 128, 0.2);
  }

  .signed-out {
    background: rgba(248, 250, 252, 0.05);
    color: #94a3b8;
    border: 1px solid rgba(148, 163, 184, 0.2);
  }

  .card-actions {
    position: absolute;
    top: 1rem;
    right: 1rem;
    display: flex;
    gap: 0.5rem;
  }

  .btn-card-action {
    background: transparent;
    border: none;
    color: #475569;
    cursor: pointer;
    padding: 0.5rem;
    border-radius: 0.5rem;
    transition:
      color 0.2s,
      background 0.2s;
  }

  .btn-card-action:hover {
    background: rgba(255, 255, 255, 0.05);
    color: #f8fafc;
  }

  .btn-card-action.delete:hover {
    color: #ef4444;
    background: rgba(239, 68, 68, 0.1);
  }

  .btn-card-action.edit:hover {
    color: #6366f1;
    background: rgba(99, 102, 241, 0.1);
  }

  .empty-state {
    text-align: center;
    padding: 4rem;
    background: rgba(30, 41, 59, 0.2);
    border-radius: 1.5rem;
    color: #64748b;
  }

  /* Modal Styles */
  .modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(15, 23, 42, 0.8);
    backdrop-filter: blur(8px);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    padding: 1rem;
  }

  .modal-content {
    background: #1e293b;
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 1.5rem;
    width: 100%;
    max-width: 800px;
    max-height: 90vh;
    display: flex;
    flex-direction: column;
    box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
  }

  .modal-header {
    padding: 1.5rem;
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .modal-header h3 {
    margin: 0;
    font-size: 1.25rem;
    color: #f8fafc;
  }

  .btn-close {
    background: transparent;
    border: none;
    color: #94a3b8;
    font-size: 1.5rem;
    cursor: pointer;
    line-height: 1;
  }

  .history-list {
    padding: 1.5rem;
    overflow-y: auto;
  }

  .history-list table {
    width: 100%;
    border-collapse: collapse;
    color: #cbd5e1;
  }

  .history-list th {
    text-align: left;
    padding: 0.75rem;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    font-size: 0.875rem;
    color: #94a3b8;
  }

  .history-list td {
    padding: 0.75rem;
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  }

  .history-list input {
    background: #0f172a;
    border: 1px solid #334155;
    color: white;
    padding: 0.25rem 0.5rem;
    border-radius: 0.4rem;
    width: 100%;
  }

  .table-actions {
    display: flex;
    gap: 0.5rem;
  }

  .btn-edit-small,
  .btn-delete-small,
  .btn-save,
  .btn-cancel {
    padding: 0.4rem 0.8rem;
    font-size: 0.75rem;
    font-weight: 600;
    border-radius: 0.5rem;
    cursor: pointer;
    transition: all 0.2s;
  }

  .btn-edit-small {
    background: rgba(99, 102, 241, 0.1);
    border: 1px solid rgba(99, 102, 241, 0.2);
    color: #818cf8;
  }

  .btn-delete-small {
    background: rgba(239, 68, 68, 0.1);
    border: 1px solid rgba(239, 68, 68, 0.2);
    color: #f87171;
  }

  .btn-save {
    background: #22c55e;
    border: none;
    color: white;
  }

  .btn-cancel {
    background: #475569;
    border: none;
    color: white;
  }

  .empty-msg {
    text-align: center;
    color: #94a3b8;
    padding: 2rem;
  }
</style>
