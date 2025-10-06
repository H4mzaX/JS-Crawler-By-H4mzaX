#!/bin/bash

# H4mzaX Extension - GitHub Setup Script
# This script helps you push the extension to your GitHub repository

echo "🚀 H4mzaX Extension - GitHub Setup"
echo "=================================="
echo

# Check if we're in a git repository
if [ ! -d ".git" ]; then
    echo "❌ Error: Not in a git repository"
    echo "Please run this script from the extension directory"
    exit 1
fi

# Get GitHub details
read -p "Enter your GitHub username: " GITHUB_USERNAME
read -p "Enter your repository name (e.g., h4mzax-extension): " REPO_NAME

# Validate inputs
if [ -z "$GITHUB_USERNAME" ] || [ -z "$REPO_NAME" ]; then
    echo "❌ Error: Username and repository name are required"
    exit 1
fi

# Construct repository URL
REPO_URL="https://github.com/${GITHUB_USERNAME}/${REPO_NAME}.git"

echo
echo "📋 Repository Details:"
echo "Username: $GITHUB_USERNAME"
echo "Repository: $REPO_NAME"
echo "URL: $REPO_URL"
echo

read -p "Is this correct? (y/n): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ Cancelled"
    exit 1
fi

# Add remote origin
echo "🔗 Adding remote origin..."
if git remote get-url origin > /dev/null 2>&1; then
    echo "⚠️  Remote origin already exists. Updating..."
    git remote set-url origin "$REPO_URL"
else
    git remote add origin "$REPO_URL"
fi

# Show current status
echo
echo "📊 Git Status:"
git log --oneline -5
echo

# Ask if user wants to push
read -p "Push to GitHub now? (y/n): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "🚀 Pushing to GitHub..."
    
    # Add new files
    git add LICENSE CHANGELOG.md
    
    # Commit if there are changes
    if ! git diff --staged --quiet; then
        git commit -m "docs: Add LICENSE and CHANGELOG files"
    fi
    
    # Push to main branch
    echo "📤 Pushing to main branch..."
    if git push -u origin main; then
        echo
        echo "✅ Success! Extension pushed to GitHub"
        echo "🌐 View at: https://github.com/${GITHUB_USERNAME}/${REPO_NAME}"
        echo
        echo "📋 Next steps:"
        echo "1. Visit your repository on GitHub"
        echo "2. Add a repository description"
        echo "3. Add topics/tags for discoverability"
        echo "4. Create releases for distribution"
        echo "5. Set up GitHub Pages for documentation"
    else
        echo "❌ Error: Failed to push to GitHub"
        echo
        echo "🔧 Troubleshooting:"
        echo "1. Make sure the repository exists on GitHub"
        echo "2. Check your GitHub authentication (PAT or SSH keys)"
        echo "3. Verify repository permissions"
        echo
        echo "Manual push command:"
        echo "git push -u origin main"
    fi
else
    echo "📝 Setup complete. Push manually when ready:"
    echo "git push -u origin main"
fi

echo
echo "🎉 Repository setup complete!"
echo "Extension is ready for GitHub collaboration."