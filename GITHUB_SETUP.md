# Setting Up GitHub for This Project

## Step 1: Install Git

1. Download Git for Windows from: https://git-scm.com/download/win
2. Run the installer with default settings
3. Restart your terminal/PowerShell after installation

## Step 2: Verify Git Installation

Open PowerShell and run:
```powershell
git --version
```

You should see something like `git version 2.x.x`

## Step 3: Configure Git (First Time Only)

```powershell
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

## Step 4: Initialize Git Repository

In your project directory, run:
```powershell
git init
git add .
git commit -m "Initial commit - LCP Daycare Web App"
```

## Step 5: Create GitHub Repository

1. Go to https://github.com and sign in (or create an account)
2. Click the "+" icon in the top right → "New repository"
3. Name it (e.g., "lcp-daycare-webapp")
4. **Don't** initialize with README, .gitignore, or license (we already have these)
5. Click "Create repository"

## Step 6: Connect Local Repository to GitHub

GitHub will show you commands. Run these (replace with your GitHub username and repo name):

```powershell
git remote add origin https://github.com/YOUR_USERNAME/lcp-daycare-webapp.git
git branch -M main
git push -u origin main
```

## Step 7: Future Updates

After making changes, commit and push:

```powershell
git add .
git commit -m "Description of your changes"
git push
```

## Important Notes

- The `.gitignore` file is already set up to exclude:
  - `node_modules/` (dependencies)
  - `database.db` (your local database)
  - `.env` files (environment variables)
  - Build files

- **Never commit sensitive data** like:
  - Database files with real client data
  - API keys or secrets
  - Personal information

- Consider using GitHub's `.env.example` pattern for environment variables

