// backend/server.js
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('static')); // Serve static files from Docusaurus

// Sample routes for robotics API
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.get('/api/modules', (req, res) => {
  const modules = [
    {
      id: 1,
      title: 'The Robotic Nervous System (ROS 2)',
      description: 'Learn about ROS 2 fundamentals for humanoid robotics',
      position: 1,
      lessons: 4
    },
    {
      id: 2,
      title: 'The Digital Twin',
      description: 'Simulation and physics engines for robot development',
      position: 2,
      lessons: 4
    },
    {
      id: 3,
      title: 'The AI-Robot Brain',
      description: 'NVIDIA Isaac tools for perception and navigation',
      position: 3,
      lessons: 4
    },
    {
      id: 4,
      title: 'Vision-Language-Action',
      description: 'Voice commands to robot actions with LLMs',
      position: 4,
      lessons: 4
    }
  ];
  res.json(modules);
});

app.get('/api/lessons/:moduleId', (req, res) => {
  const moduleId = parseInt(req.params.moduleId);

  const lessons = {
    1: [
      { id: 1, title: 'Introduction to ROS 2', module: 'ROS 2' },
      { id: 2, title: 'Nodes, Topics, and Services', module: 'ROS 2' },
      { id: 3, title: 'rclpy Bridging', module: 'ROS 2' },
      { id: 4, title: 'URDF for Humanoids', module: 'ROS 2' }
    ],
    2: [
      { id: 1, title: 'Introduction to Simulation', module: 'Simulation' },
      { id: 2, title: 'Gazebo Setup Guide', module: 'Simulation' },
      { id: 3, title: 'Sensor Integration', module: 'Simulation' },
      { id: 4, title: 'Unity Rendering', module: 'Simulation' }
    ],
    3: [
      { id: 1, title: 'Introduction to AI Brain', module: 'AI Brain' },
      { id: 2, title: 'Isaac Sim Data', module: 'AI Brain' },
      { id: 3, title: 'Isaac ROS Navigation', module: 'AI Brain' },
      { id: 4, title: 'Nav2 Bipedal Planning', module: 'AI Brain' }
    ],
    4: [
      { id: 1, title: 'Introduction to VLA', module: 'VLA' },
      { id: 2, title: 'Voice-to-Action', module: 'VLA' },
      { id: 3, title: 'LLM Planning', module: 'VLA' },
      { id: 4, title: 'Capstone Project', module: 'VLA' }
    ]
  };

  if (lessons[moduleId]) {
    res.json(lessons[moduleId]);
  } else {
    res.status(404).json({ error: 'Module not found' });
  }
});

// Serve Docusaurus build if available
app.use('/', express.static(path.join(__dirname, 'build')));

// Fallback route for SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'build', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Backend server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
  console.log(`Modules API: http://localhost:${PORT}/api/modules`);
});