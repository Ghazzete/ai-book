# Quickstart Guide: Physical AI & Humanoid Robotics Docusaurus Site

## Prerequisites

- Node.js (version 18 or higher)
- npm or yarn package manager
- Git
- Basic knowledge of Markdown/MDX syntax

## Setup Instructions

### 1. Clone and Initialize

```bash
# Clone the repository
git clone <repository-url>
cd <repository-name>

# Install dependencies
npm install
# OR
yarn install
```

### 2. Start Development Server

```bash
# Start the development server
npm run start
# OR
yarn start
```

This will start a local development server at `http://localhost:3000` with hot reloading enabled.

### 3. Project Structure Overview

```
docusaurus-book/
├── docs/                    # Educational content organized by modules
│   ├── intro/               # Introduction to Physical AI
│   ├── module-1-ros2/       # The Robotic Nervous System
│   ├── module-2-simulation/ # The Digital Twin
│   ├── module-3-ai-brain/   # The AI-Robot Brain
│   └── module-4-vla/        # Vision-Language-Action
├── src/
│   ├── components/          # Custom React components
│   ├── pages/               # Custom pages
│   └── css/                 # Custom styles
├── static/                  # Static assets (images, diagrams)
├── docusaurus.config.js     # Main configuration
└── sidebars.js              # Navigation configuration
```

### 4. Adding New Content

To add a new document:

1. Create a new `.md` or `.mdx` file in the appropriate module directory
2. Add frontmatter with required metadata:

```markdown
---
title: Your Document Title
description: Brief description of the content
sidebar_position: 1
---

# Your Document Title

Your content here...
```

3. Update `sidebars.js` to include the new document in the navigation

### 5. Building and Deployment

```bash
# Build the static site
npm run build
# OR
yarn build

# Serve the built site locally for testing
npm run serve
# OR
yarn serve
```

The built site will be available in the `build/` directory and can be deployed to any static hosting service.

### 6. Key Configuration Files

- `docusaurus.config.js`: Site metadata, theme configuration, plugin settings
- `sidebars.js`: Navigation structure for the documentation
- `src/css/custom.css`: Custom styling overrides
- `static/`: Static assets like images and downloadable files