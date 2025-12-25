# Physical AI & Humanoid Robotics: Complete Course

Welcome to the comprehensive course on Physical AI & Humanoid Robotics! This course bridges the gap between digital AI and physical humanoid robots, teaching you how to create intelligent robots that can perceive, reason, and act in the real world.

## Course Overview

This course is divided into four comprehensive modules that build upon each other to create a complete humanoid robotics system:

### Module 1: The Robotic Nervous System (ROS 2)
- **Nodes, Topics, Services**: Core communication patterns
- **rclpy Bridging**: Python integration with ROS 2
- **URDF for Humanoids**: Robot description for humanoid robots

### Module 2: The Digital Twin (Simulation)
- **Gazebo Setup**: Physics simulation environment
- **Sensors Integration**: LiDAR, Depth, IMU sensor integration
- **Unity Rendering**: High-fidelity visual rendering

### Module 3: The AI-Robot Brain (NVIDIA Isaac)
- **Isaac Sim Data**: Synthetic data generation for AI training
- **Isaac ROS Navigation**: Visual SLAM and navigation systems
- **Nav2 Bipedal Planning**: Path planning for bipedal robots

### Module 4: Vision-Language-Action (VLA)
- **Voice-to-Action**: Whisper integration for voice commands
- **LLM Planning**: Large Language Model-based task planning
- **Capstone Project**: Complete integrated humanoid robot system

## Learning Path

The course is designed to be taken sequentially:

1. Start with the [Introduction](./docs/intro/index.md) to understand embodied intelligence
2. Progress through each module in order
3. Complete the hands-on exercises in each section
4. Finish with the capstone project integrating all concepts

## Prerequisites

- Basic understanding of Python programming
- Familiarity with Linux command line
- Basic knowledge of AI and machine learning concepts
- Understanding of fundamental physics principles

## Technology Stack

This course leverages cutting-edge technologies:

- **ROS 2**: Robot Operating System for communication
- **Gazebo/Unity**: Physics simulation and rendering
- **NVIDIA Isaac**: AI-powered robotics tools
- **OpenAI Whisper**: Speech recognition
- **Large Language Models**: Task planning and reasoning
- **Docusaurus**: Course documentation platform

## Getting Started

1. Install dependencies:
   ```
   $ yarn
   ```

2. Start local development server:
   ```
   $ yarn start
   ```

3. Follow the course materials in sequence:
   - Begin with the [Introduction module](./docs/intro/index.md)
   - Proceed through each module sequentially
   - Complete exercises and examples
   - Finish with the [Capstone Project](./docs/module-4-vla/capstone-project.md)

## Course Goals

By the end of this course, you will be able to:
- Design and implement complete humanoid robot systems
- Integrate perception, planning, and action systems
- Use simulation for safe and efficient development
- Apply AI to physical robot control
- Create natural human-robot interaction systems

## About Physical AI

Physical AI represents the next frontier in artificial intelligence - the integration of AI systems with the physical world. Unlike traditional digital AI that operates purely in virtual environments, Physical AI systems must interact with the real world through sensors, actuators, and physical agents like robots.

Humanoid robotics presents unique challenges and opportunities in this domain, requiring sophisticated approaches to balance, locomotion, manipulation, and human interaction.

## Local Development

```
$ yarn start
```

This command starts a local development server and opens up a browser window. Most changes are reflected live without having to restart the server.

### Build

```
$ yarn build
```

This command generates static content into the `build` directory and can be served using any static contents hosting service.

### Deployment

```
$ GIT_USER=<Your GitHub username> USE_SSH=true yarn deploy
```

If you are using GitHub pages for hosting, this command is a convenient way to build the website and push to the `gh-pages` branch.

## Contributing

This course is designed to be continuously improved. If you find issues or have suggestions for improvements, please contribute to the project.

## License

This course material is provided for educational purposes. See the LICENSE file for specific licensing terms.

---

*Dive in and start building the future of humanoid robotics!*
