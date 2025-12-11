# Git Web Admin

A modern web application for managing GitHub repository visibility and deletion with multi-select capabilities.

## Features

- **Personal Access Token Authentication** - Secure authentication using GitHub PAT
- **Repository Visibility Toggle** - Switch repositories between public and private
- **Repository Deletion** - Delete repositories with confirmation
- **Multi-Select Operations** - Select multiple repositories for batch operations
- **Select All** - Quickly select all repositories
- **Confirmation Dialogs** - All destructive operations require explicit confirmation

## Tech Stack

- React 19
- TypeScript
- Vite
- Tailwind CSS
- GitHub REST API

## Getting Started

### Prerequisites

- Node.js 18+
- GitHub Personal Access Token with `repo` and `delete_repo` scopes

### Installation

```bash
git clone https://github.com/justynroberts/git-web-admin.git
cd git-web-admin
npm install
```

### Development

```bash
npm run dev
```

The application will be available at `http://localhost:5173` (or next available port).

### Production Build

```bash
npm run build
npm run preview
```

## Usage

1. Navigate to the application in your browser
2. Enter your GitHub Personal Access Token
   - The token needs `repo` and `delete_repo` scopes
   - Click "Create a new token" link for quick setup
3. Once authenticated, you'll see your repositories
4. Select repositories using checkboxes or "Select All"
5. Use action buttons:
   - **Make Public** - Change selected private repos to public
   - **Make Private** - Change selected public repos to private
   - **Delete** - Delete selected repositories (irreversible)
6. Confirm the operation in the modal dialog

## Creating a GitHub PAT

1. Go to GitHub Settings > Developer settings > Personal access tokens
2. Click "Generate new token (classic)"
3. Select scopes:
   - `repo` - Full control of private repositories
   - `delete_repo` - Delete repositories
4. Generate and copy the token
5. Paste it into the application

Or use the direct link in the app footer.

## Security

- Tokens are stored only in memory during the session
- No tokens are persisted to local storage or sent to third parties
- All API calls go directly to GitHub's API

## License

MIT
