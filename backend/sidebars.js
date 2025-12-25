/**
 * Creating a sidebar enables you to:
 - create an ordered group of docs
 - render a sidebar for each doc of that group
 - provide next/previous navigation

 The sidebars can be generated from the filesystem, or explicitly defined here.

 Create as many sidebars as you want.
 */

module.exports = {
  // Sidebar for the Physical AI & Humanoid Robotics book
  introSidebar: [
    {
      type: 'category',
      label: 'Introduction',
      items: [
        'intro/index',
        'intro/embodied-intelligence',
        'intro/digital-physical-ai',
        'intro/simulation-role'
      ],
    },
  ],

  module1Ros2: [
    {
      type: 'category',
      label: 'Module 1: The Robotic Nervous System (ROS 2)',
      items: [
        'module-1-ros2/index',
        'module-1-ros2/nodes-topics-services',
        'module-1-ros2/rclpy-bridging',
        'module-1-ros2/urdf-humanoids'
      ],
    },
  ],

  module2Simulation: [
    {
      type: 'category',
      label: 'Module 2: The Digital Twin',
      items: [
        'module-2-simulation/index',
        'module-2-simulation/gazebo-setup',
        'module-2-simulation/sensors-integration',
        'module-2-simulation/unity-rendering'
      ],
    },
  ],

  module3AiBrain: [
    {
      type: 'category',
      label: 'Module 3: The AI-Robot Brain',
      items: [
        'module-3-ai-brain/index',
        'module-3-ai-brain/isaac-sim-data',
        'module-3-ai-brain/isaac-ros-navigation',
        'module-3-ai-brain/nav2-bipedal-planning'
      ],
    },
  ],

  module4Vla: [
    {
      type: 'category',
      label: 'Module 4: Vision-Language-Action',
      items: [
        'module-4-vla/index',
        'module-4-vla/voice-to-action',
        'module-4-vla/llm-planning',
        'module-4-vla/capstone-project'
      ],
    },
  ],

  conclusion: [
    'conclusion',
  ],
};
