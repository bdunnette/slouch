<script lang="ts">
  import { onMount } from "svelte";
  import { initSync, store } from "$lib/db.svelte";
  import "../app.css";

  let { children } = $props();

  onMount(() => {
    let sync: any;
    (async () => {
      sync = await initSync();
    })();
    return () => {
      sync?.cancel();
    };
  });
</script>

<svelte:head>
  <title>Sloth - Junior Derby Roster</title>
</svelte:head>

<div class="app-container">
  <nav class="main-nav">
    <a href="index.html">Admin</a>
    <a href="public.html">Public Attendance</a>
  </nav>
  <header>
    <div class="header-main">
      <h1>SLOTH</h1>
      <div class="status-badge {store.syncState}">
        <span class="dot"></span>
        {store.syncState === "error"
          ? "Sync Error"
          : store.syncState === "syncing"
            ? "Syncing"
            : store.syncState === "paused"
              ? "Connected"
              : "Offline"}
      </div>
    </div>
    <p>Junior Roller Derby Roster</p>
  </header>
  <main>
    {@render children()}
  </main>
</div>

<style>
  :global(body) {
    margin: 0;
    padding: 0;
    font-family:
      "Inter",
      system-ui,
      -apple-system,
      sans-serif;
    background: #0f172a;
    color: #f8fafc;
    min-height: 100vh;
  }

  .app-container {
    max-width: 1000px;
    margin: 0 auto;
    padding: 2rem;
  }

  .main-nav {
    display: flex;
    justify-content: center;
    gap: 2rem;
    margin-bottom: 2rem;
  }

  .main-nav a {
    color: #94a3b8;
    text-decoration: none;
    font-weight: 600;
    font-size: 0.9rem;
    padding: 0.5rem 1rem;
    border-radius: 0.5rem;
    transition: all 0.2s;
    border: 1px solid transparent;
  }

  .main-nav a:hover {
    color: #f8fafc;
    background: rgba(255, 255, 255, 0.05);
    border-color: rgba(255, 255, 255, 0.1);
  }

  header {
    text-align: center;
    margin-bottom: 3rem;
    border-bottom: 1px solid #334155;
    padding-bottom: 1rem;
  }

  .header-main {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 1.5rem;
    margin-bottom: 0.5rem;
  }

  h1 {
    font-size: 3rem;
    margin: 0;
    background: linear-gradient(135deg, #6366f1 0%, #a855f7 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    letter-spacing: 0.2rem;
    font-weight: 800;
  }

  .status-badge {
    padding: 0.4rem 0.8rem;
    border-radius: 2rem;
    font-size: 0.75rem;
    font-weight: 700;
    text-transform: uppercase;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    background: rgba(15, 23, 42, 0.5);
    border: 1px solid #334155;
  }

  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #64748b;
  }

  .status-badge.syncing .dot {
    background: #22c55e;
    box-shadow: 0 0 8px #22c55e;
    animation: pulse 2s infinite;
  }

  .status-badge.paused .dot {
    background: #22c55e;
  }

  .status-badge.error .dot {
    background: #ef4444;
  }

  @keyframes pulse {
    0% {
      opacity: 1;
    }
    50% {
      opacity: 0.5;
    }
    100% {
      opacity: 1;
    }
  }

  header p {
    color: #94a3b8;
    font-size: 1.1rem;
    margin-top: 0.5rem;
  }
</style>
