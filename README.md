# sv

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```sh
# create a new project
npx sv create my-app
```

To recreate this project with the same configuration:

```sh
# recreate this project
bun x sv create --template minimal --types ts --add mcp="ide:gemini+setup:remote" --install bun sloth
```

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

## Building & Deploying

This project is configured as a **CouchApp**, functioning as a Single Page Application (SPA) served directly from CouchDB.

### Prerequisites

1.  A running CouchDB instance (default: `http://localhost:5984`).
2.  An admin user (default: `admin:admin`).
3.  A database named `sloth` (created automatically if it doesn't exist).

### Deploying

To build the application and deploy it to your CouchDB instance:

```sh
bun run deploy
```

This script will:

1.  Build the SvelteKit app using `adapter-static`.
2.  Patch asset paths to work within a CouchDB design document.
3.  Upload the build artifacts to `_design/sloth` in the `sloth` database.

**Access the App:**
After deployment, the Admin Dashboard is available at:
`http://admin:admin@localhost:5984/sloth/_design/sloth/index.html`

The Public Attendance Board is at:
`http://admin:admin@localhost:5984/sloth/_design/sloth/public.html`

### Deploying to IBM Cloudant

You can also deploy this app to IBM Cloudant or any other standard CouchDB provider.

1.  **Create a Cloudant Service**: Set up a Cloudant instance on IBM Cloud.
2.  **Generate Credentials**: creating Service Credentials (choose "IAM" or "Legacy" depending on your needs, standard connection strings usually work best).
3.  **Get the Connection URL**: Copy the HTTPS URL which includes authentication (e.g., `https://apikey:password@...cloudantnosqldb.appdomain.cloud`).
4.  **Run Deployment**:

    **Bash/Zsh:**

    ```sh
    DB_URL="https://your-cloudant-url/sloth" bun run deploy
    ```

    **PowerShell:**

    ```powershell
    $env:DB_URL="https://your-cloudant-url/sloth"; bun run deploy
    ```

    **Command Prompt:**

    ```cmd
    set DB_URL=https://your-cloudant-url/sloth && bun run deploy
    ```

The app will be accessible at:
`https://your-cloudant-url/sloth/_design/sloth/index.html`

### Automated Deployment (CI/CD)

A GitHub Action is configured to automatically deploy the app to Cloudant on every push to the `main` branch.

**Setup:**

1.  Go to your GitHub repository settings.
2.  Navigate to **Secrets and variables** > **Actions**.
3.  Create a **New repository secret**:
    - **Name**: `DB_URL`
    - **Value**: Your Cloudant connection URL (e.g., `https://apikey:password@...cloudantnosqldb.appdomain.cloud/sloth`).

## Development Tools

### Pre-commit Hooks

This project uses `pre-commit` to ensure code quality.

1.  Install pre-commit (e.g., `pip install pre-commit` or `brew install pre-commit`).
2.  Install the hooks:

    ```sh
    pre-commit install
    ```

This will run formatting (Prettier) and basic checks on every commit.
