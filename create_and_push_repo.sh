#!/bin/bash

# Script to create a new GitHub repository and push current directory contents
set -e

REPO_NAME="agent_notebook_$(date +%Y%m%d_%H%M%S)"
CURRENT_DIR=$(pwd)

echo "Creating new GitHub repository: $REPO_NAME"

# Check if gh CLI is installed
if ! command -v gh &> /dev/null; then
    echo "Error: GitHub CLI (gh) is not installed. Please install it first:"
    echo "brew install gh"
    exit 1
fi

# Check if user is authenticated with GitHub
if ! gh auth status &> /dev/null; then
    echo "Error: Not authenticated with GitHub. Please run 'gh auth login' first."
    exit 1
fi

# Create the repository on GitHub
echo "Creating repository on GitHub..."
gh repo create "$REPO_NAME" --public --description "Agent Notebook 3"

# Initialize git if not already a git repository
if [ ! -d ".git" ]; then
    echo "Initializing git repository..."
    git init
fi

# Remove embedded git repositories that cause issues
echo "Cleaning up embedded git repositories..."
if [ -d "Claude_code/.git" ]; then
    echo "Removing embedded git repository: Claude_code"
    rm -rf Claude_code/.git
fi
if [ -d "Codex/.git" ]; then
    echo "Removing embedded git repository: Codex"
    rm -rf Codex/.git
fi

# Add all files to git
echo "Adding all files to git..."
git add .

# Check if there are any changes to commit
if git diff --staged --quiet; then
    echo "No changes to commit."
else
    # Commit the files
    echo "Committing files..."
    git commit -m "Initial commit - migrating from agentic_notebook"
fi

# Add the remote origin
echo "Adding remote origin..."
git remote remove origin 2>/dev/null || true  # Remove existing origin if it exists
git remote add origin "https://github.com/$(gh api user --jq .login)/$REPO_NAME.git"

# Push to the new repository
echo "Pushing to GitHub..."
git branch -M main
git push -u origin main

echo "Successfully created and pushed to repository: $REPO_NAME"
echo "Repository URL: https://github.com/$(gh api user --jq .login)/$REPO_NAME"