---
sidebar_position: 2
title: "Gazebo Setup for Humanoid Robotics"
---

# Gazebo Setup for Humanoid Robotics

Gazebo is a powerful physics simulator that's essential for humanoid robotics development. This guide will help you set up Gazebo for simulating humanoid robots with realistic physics and sensor data.

## Installing Gazebo

For ROS 2 environments, Gazebo is typically installed alongside ROS 2. For standalone installation:

```bash
# On Ubuntu
sudo apt update
sudo apt install gazebo libgazebo-dev

# Or install with ROS 2 (recommended)
sudo apt install ros-humble-gazebo-ros-pkgs ros-humble-gazebo-plugins
```

## Basic Gazebo Concepts

### Worlds
A Gazebo "world" defines the physics environment, including:
- **Physics Engine**: ODE, Bullet, or Dart
- **Gravity**: Direction and magnitude
- **Lighting**: Sun position, ambient light
- **Models**: Robots, obstacles, and static objects
- **Plugins**: Custom simulation behaviors

### Models
Gazebo models represent physical objects and can be:
- **Static**: Fixed in place (ground plane, walls)
- **Dynamic**: Affected by physics (robots, objects)
- **Robots**: Complex models with joints and sensors

## Creating a Basic World File

World files are XML files that define the simulation environment:

```xml
<?xml version="1.0" ?>
<sdf version="1.7">
  <world name="humanoid_world">
    <!-- Physics engine configuration -->
    <physics type="ode">
      <max_step_size>0.001</max_step_size>
      <real_time_factor>1.0</real_time_factor>
      <real_time_update_rate>1000</real_time_update_rate>
      <gravity>0 0 -9.8</gravity>
    </physics>

    <!-- Include default ground plane -->
    <include>
      <uri>model://ground_plane</uri>
    </include>

    <!-- Include default sun light -->
    <include>
      <uri>model://sun</uri>
    </include>

    <!-- Add a simple humanoid model -->
    <model name="simple_humanoid">
      <pose>0 0 1 0 0 0</pose>
      <link name="base_link">
        <inertial>
          <mass>10.0</mass>
          <inertia>
            <ixx>1.0</ixx>
            <ixy>0.0</ixy>
            <ixz>0.0</ixz>
            <iyy>1.0</iyy>
            <iyz>0.0</iyz>
            <izz>1.0</izz>
          </inertia>
        </inertial>
        <visual name="visual">
          <geometry>
            <box>
              <size>0.3 0.3 0.3</size>
            </box>
          </geometry>
        </visual>
        <collision name="collision">
          <geometry>
            <box>
              <size>0.3 0.3 0.3</size>
            </box>
          </geometry>
        </collision>
      </link>
    </model>
  </world>
</sdf>
```

## Launching Gazebo with ROS 2

### Using Gazebo with ROS 2 Launch Files

```python
# launch/humanoid_sim.launch.py
from launch import LaunchDescription
from launch.actions import IncludeLaunchDescription
from launch.launch_description_sources import PythonLaunchDescriptionSource
from launch.substitutions import PathJoinSubstitution
from launch_ros.actions import Node
from launch_ros.substitutions import FindPackageShare

def generate_launch_description():
    return LaunchDescription([
        # Launch Gazebo
        IncludeLaunchDescription(
            PythonLaunchDescriptionSource([
                PathJoinSubstitution([
                    FindPackageShare('gazebo_ros'),
                    'launch',
                    'gazebo.launch.py'
                ])
            ]),
            launch_arguments={
                'world': PathJoinSubstitution([
                    FindPackageShare('your_robot_description'),
                    'worlds',
                    'humanoid_world.sdf'
                ])
            }.items()
        ),

        # Spawn robot in Gazebo
        Node(
            package='gazebo_ros',
            executable='spawn_entity.py',
            arguments=[
                '-entity', 'humanoid_robot',
                '-topic', 'robot_description',
                '-x', '0', '-y', '0', '-z', '1.0'
            ],
            output='screen'
        )
    ])
```

## Gazebo Plugins for Humanoid Robots

### Joint State Publisher Plugin

```xml
<plugin name="joint_state_publisher" filename="libgazebo_ros_joint_state_publisher.so">
  <ros>
    <namespace>/humanoid_robot</namespace>
    <remapping>~/out:=joint_states</remapping>
  </ros>
  <update_rate>30</update_rate>
  <joint_name>left_hip_pitch</joint_name>
  <joint_name>left_knee</joint_name>
  <joint_name>left_ankle_pitch</joint_name>
  <!-- Add more joints as needed -->
</plugin>
```

### Joint Trajectory Controller Plugin

```xml
<plugin name="joint_trajectory_controller" filename="libgazebo_ros_joint_trajectory.so">
  <ros>
    <namespace>/humanoid_robot</namespace>
  </ros>
  <command_topic>joint_trajectory</command_topic>
  <update_rate>100</update_rate>
  <joint_name>left_hip_pitch</joint_name>
  <joint_name>left_knee</joint_name>
  <joint_name>left_ankle_pitch</joint_name>
  <!-- Add more joints as needed -->
</plugin>
```

## Physics Configuration for Humanoid Stability

Humanoid robots require careful physics tuning for stable simulation:

```xml
<physics type="ode">
  <!-- Time step for physics integration -->
  <max_step_size>0.001</max_step_size>

  <!-- Real-time factor (1.0 = real-time) -->
  <real_time_factor>1.0</real_time_factor>

  <!-- Update rate for physics engine -->
  <real_time_update_rate>1000</real_time_update_rate>

  <!-- Gravity settings -->
  <gravity>0 0 -9.8</gravity>

  <!-- ODE-specific parameters for stability -->
  <ode>
    <!-- Contact parameters for stable contacts -->
    <solver>
      <type>quick</type>
      <iters>1000</iters>
      <sor>1.3</sor>
    </solver>
    <constraints>
      <cfm>0.0</cfm>
      <erp>0.2</erp>
      <contact_max_correcting_vel>100.0</contact_max_correcting_vel>
      <contact_surface_layer>0.001</contact_surface_layer>
    </constraints>
  </ode>
</physics>
```

## Gazebo GUI and Visualization

### Camera Views
Gazebo provides multiple camera views:
- **User Camera**: Free-moving camera for inspection
- **Model Cameras**: Cameras attached to models
- **Sensor Cameras**: Simulated camera sensors

### Visualization Tools
- **Contacts**: Visualize contact points between objects
- **Joints**: Show joint axes and limits
- **COM**: Display center of mass for models
- **Inertia**: Show inertial properties

## Running Gazebo Simulations

### Starting Gazebo
```bash
# Start Gazebo with a specific world
gazebo --verbose worlds/humanoid_world.sdf

# Or with ROS 2
ros2 launch your_package humanoid_sim.launch.py
```

### Controlling Simulation
```bash
# Pause/unpause simulation
rosservice call /pause_physics "{}"
rosservice call /unpause_physics "{}"

# Reset simulation
rosservice call /reset_simulation "{}"
rosservice call /reset_world "{}"
```

## Debugging Gazebo Simulations

### Common Issues and Solutions

1. **Robot Falls Through Ground**
   - Check collision geometry
   - Verify inertial properties
   - Adjust physics parameters

2. **Joints Behaving Unexpectedly**
   - Verify joint limits and types
   - Check transmission configurations
   - Adjust control parameters

3. **Performance Issues**
   - Reduce update rates
   - Simplify collision geometry
   - Adjust physics parameters

### Debug Topics
Monitor these topics for debugging:
- `/clock` - Simulation time
- `/gazebo/link_states` - All link poses
- `/gazebo/model_states` - All model poses
- Joint state topics for specific robots

## Best Practices for Humanoid Simulation

1. **Start Simple**: Begin with basic models and add complexity gradually
2. **Validate Physics**: Ensure stable behavior before adding controllers
3. **Match Real Hardware**: Use similar inertial and geometric properties
4. **Monitor Performance**: Keep simulation timing consistent
5. **Test Edge Cases**: Validate behavior in challenging scenarios

## Next Steps

Now that you understand how to set up Gazebo for humanoid robotics, we'll explore how to integrate various sensor types into your simulations in the next section.