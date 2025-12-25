---
sidebar_position: 5
title: "ROS 2 Examples for Humanoid Robotics"
---

# ROS 2 Examples for Humanoid Robotics

This page contains practical code examples demonstrating ROS 2 concepts specifically applied to humanoid robotics.

## Example 1: Basic Humanoid Node with Joint Control

This example shows how to create a basic ROS 2 node that can control humanoid joints:

```python
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import JointState
from trajectory_msgs.msg import JointTrajectory, JointTrajectoryPoint
from builtin_interfaces.msg import Duration
import math

class HumanoidJointController(Node):
    def __init__(self):
        super().__init__('humanoid_joint_controller')

        # Publisher for joint trajectory commands
        self.joint_traj_pub = self.create_publisher(
            JointTrajectory,
            '/joint_trajectory_controller/joint_trajectory',
            10
        )

        # Subscriber for current joint states
        self.joint_state_sub = self.create_subscription(
            JointState,
            '/joint_states',
            self.joint_state_callback,
            10
        )

        # Timer for periodic control
        self.timer = self.create_timer(0.1, self.control_loop)

        self.current_joint_states = JointState()
        self.humanoid_joints = [
            'left_hip_roll', 'left_hip_yaw', 'left_hip_pitch',
            'left_knee', 'left_ankle_pitch', 'left_ankle_roll',
            'right_hip_roll', 'right_hip_yaw', 'right_hip_pitch',
            'right_knee', 'right_ankle_pitch', 'right_ankle_roll'
        ]

        self.get_logger().info('Humanoid Joint Controller initialized')

    def joint_state_callback(self, msg):
        """Callback to receive current joint states."""
        self.current_joint_states = msg
        self.get_logger().debug(f'Received {len(msg.position)} joint positions')

    def send_joint_trajectory(self, joint_positions, duration=2.0):
        """Send a joint trajectory command."""
        traj_msg = JointTrajectory()
        traj_msg.joint_names = self.humanoid_joints

        point = JointTrajectoryPoint()
        point.positions = joint_positions
        point.velocities = [0.0] * len(joint_positions)  # Zero velocity at target
        point.time_from_start = Duration(sec=int(duration), nanosec=0)

        traj_msg.points = [point]

        self.joint_traj_pub.publish(traj_msg)
        self.get_logger().info(f'Sent trajectory to {len(joint_positions)} joints')

    def control_loop(self):
        """Main control loop - this is where you'd implement your control logic."""
        # Example: Simple periodic movement
        current_time = self.get_clock().now().nanoseconds / 1e9
        amplitude = 0.1  # radians
        frequency = 0.5  # Hz

        # Create a simple oscillating pattern for the first joint (e.g., left hip pitch)
        target_positions = [0.0] * len(self.humanoid_joints)
        target_positions[2] = amplitude * math.sin(2 * math.pi * frequency * current_time)  # left_hip_pitch

        # Only send command if joints are initialized
        if len(self.current_joint_states.name) > 0:
            self.send_joint_trajectory(target_positions, duration=0.2)

def main(args=None):
    rclpy.init(args=args)
    controller = HumanoidJointController()

    try:
        rclpy.spin(controller)
    except KeyboardInterrupt:
        pass
    finally:
        controller.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Example 2: IMU-Based Balance Controller

This example demonstrates how to use IMU data for basic balance control:

```python
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import Imu
from geometry_msgs.msg import Twist
import numpy as np
from tf2_ros import TransformBroadcaster
import math

class BalanceController(Node):
    def __init__(self):
        super().__init__('balance_controller')

        # Subscriber for IMU data
        self.imu_sub = self.create_subscription(
            Imu,
            '/imu/data',
            self.imu_callback,
            10
        )

        # Publisher for balance correction commands
        self.cmd_vel_pub = self.create_publisher(Twist, '/cmd_vel', 10)

        # Timer for control loop
        self.timer = self.create_timer(0.02, self.balance_control_loop)  # 50 Hz

        # Balance control parameters
        self.balance_gain = 2.0
        self.max_correction = 0.5

        # Store IMU data
        self.roll = 0.0
        self.pitch = 0.0
        self.yaw = 0.0

        self.get_logger().info('Balance Controller initialized')

    def imu_callback(self, msg):
        """Process IMU quaternion to get roll, pitch, yaw."""
        # Convert quaternion to RPY
        w, x, y, z = msg.orientation.w, msg.orientation.x, msg.orientation.y, msg.orientation.z

        # Roll (x-axis rotation)
        sinr_cosp = 2 * (w * x + y * z)
        cosr_cosp = 1 - 2 * (x * x + y * y)
        self.roll = math.atan2(sinr_cosp, cosr_cosp)

        # Pitch (y-axis rotation)
        sinp = 2 * (w * y - z * x)
        if abs(sinp) >= 1:
            self.pitch = math.copysign(math.pi / 2, sinp)  # Use 90 degrees if out of range
        else:
            self.pitch = math.asin(sinp)

        # Yaw (z-axis rotation)
        siny_cosp = 2 * (w * z + x * y)
        cosy_cosp = 1 - 2 * (y * y + z * z)
        self.yaw = math.atan2(siny_cosp, cosy_cosp)

        self.get_logger().debug(f'RPY: {math.degrees(self.roll):.2f}, {math.degrees(self.pitch):.2f}, {math.degrees(self.yaw):.2f}')

    def balance_control_loop(self):
        """Main balance control loop."""
        # Simple proportional controller for pitch balance
        pitch_error = -self.pitch  # Negative because we want to correct the tilt

        # Calculate correction command
        correction = self.balance_gain * pitch_error
        correction = max(min(correction, self.max_correction), -self.max_correction)  # Clamp

        # Create and publish twist command
        cmd_msg = Twist()
        cmd_msg.angular.y = correction  # Apply correction around y-axis (pitch)

        self.cmd_vel_pub.publish(cmd_msg)

        if abs(self.pitch) > 0.5:  # If tilt is too large
            self.get_logger().warn(f'Large pitch angle detected: {math.degrees(self.pitch):.2f} degrees')

def main(args=None):
    rclpy.init(args=args)
    controller = BalanceController()

    try:
        rclpy.spin(controller)
    except KeyboardInterrupt:
        pass
    finally:
        controller.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Example 3: Walking Pattern Generator

This example shows how to generate basic walking patterns for humanoid robots:

```python
import rclpy
from rclpy.node import Node
from trajectory_msgs.msg import JointTrajectory, JointTrajectoryPoint
from builtin_interfaces.msg import Duration
import math

class WalkingPatternGenerator(Node):
    def __init__(self):
        super().__init__('walking_pattern_generator')

        # Publisher for walking trajectories
        self.walk_pub = self.create_publisher(
            JointTrajectory,
            '/joint_trajectory_controller/joint_trajectory',
            10
        )

        # Timer for walking pattern generation
        self.timer = self.create_timer(0.05, self.step_generator)  # 20 Hz for walking
        self.step_phase = 0.0  # Phase of the walking cycle

        # Walking parameters
        self.step_frequency = 0.5  # 0.5 Hz = 2 second steps
        self.step_amplitude = 0.1  # Amplitude of joint movements
        self.step_duration = 2.0  # Duration of each step pattern

        # Define humanoid joint names (simplified for example)
        self.joint_names = [
            'left_hip_roll', 'left_hip_pitch', 'left_knee',
            'right_hip_roll', 'right_hip_pitch', 'right_knee',
            'left_ankle_pitch', 'right_ankle_pitch'
        ]

        self.get_logger().info('Walking Pattern Generator initialized')

    def generate_step_pattern(self, phase):
        """Generate joint positions for a walking step based on phase."""
        # Simple walking pattern - in reality this would be much more complex
        positions = []

        # Left leg pattern
        left_hip_pitch = self.step_amplitude * math.sin(phase)  # Forward/back motion
        left_knee = max(0, -self.step_amplitude * math.sin(phase))  # Knee bend
        left_ankle = -left_hip_pitch * 0.5  # Ankle compensation

        # Right leg pattern (opposite phase)
        right_hip_pitch = self.step_amplitude * math.sin(phase + math.pi)  # Opposite to left
        right_knee = max(0, -self.step_amplitude * math.sin(phase + math.pi))
        right_ankle = -right_hip_pitch * 0.5

        # Hip roll for balance (slight counter-motion)
        left_hip_roll = 0.05 * math.sin(phase * 2)  # Faster oscillation
        right_hip_roll = 0.05 * math.sin(phase * 2 + math.pi)

        positions = [
            left_hip_roll, left_hip_pitch, left_knee,
            right_hip_roll, right_hip_pitch, right_knee,
            left_ankle, right_ankle
        ]

        return positions

    def step_generator(self):
        """Generate and publish walking step patterns."""
        # Update phase
        self.step_phase += 2 * math.pi * self.step_frequency * 0.05  # dt = 0.05s

        # Generate joint positions for current phase
        joint_positions = self.generate_step_pattern(self.step_phase)

        # Create trajectory message
        traj_msg = JointTrajectory()
        traj_msg.joint_names = self.joint_names

        # Create trajectory point
        point = JointTrajectoryPoint()
        point.positions = joint_positions
        point.velocities = [0.0] * len(joint_positions)  # Zero velocity target
        point.time_from_start = Duration(sec=int(self.step_duration), nanosec=0)

        traj_msg.points = [point]

        # Publish the trajectory
        self.walk_pub.publish(traj_msg)

        self.get_logger().debug(f'Published walking step, phase: {self.step_phase:.2f}')

def main(args=None):
    rclpy.init(args=args)
    walker = WalkingPatternGenerator()

    try:
        rclpy.spin(walker)
    except KeyboardInterrupt:
        pass
    finally:
        walker.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Example 4: ROS 2 Launch File for Humanoid System

Create a launch file to bring up the humanoid system:

```python
# humanoid_system.launch.py
from launch import LaunchDescription
from launch.actions import DeclareLaunchArgument
from launch.substitutions import LaunchConfiguration
from launch_ros.actions import Node

def generate_launch_description():
    return LaunchDescription([
        # Declare launch arguments
        DeclareLaunchArgument(
            'use_sim_time',
            default_value='false',
            description='Use simulation (Gazebo) clock if true'
        ),

        # Humanoid joint controller
        Node(
            package='your_robot_control',
            executable='humanoid_joint_controller',
            name='humanoid_joint_controller',
            parameters=[
                {'use_sim_time': LaunchConfiguration('use_sim_time')}
            ],
            output='screen'
        ),

        # Balance controller
        Node(
            package='your_robot_control',
            executable='balance_controller',
            name='balance_controller',
            parameters=[
                {'use_sim_time': LaunchConfiguration('use_sim_time')}
            ],
            output='screen'
        ),

        # Walking pattern generator
        Node(
            package='your_robot_control',
            executable='walking_pattern_generator',
            name='walking_pattern_generator',
            parameters=[
                {'use_sim_time': LaunchConfiguration('use_sim_time')}
            ],
            output='screen'
        )
    ])
```

## Exercise: Create a Simple Humanoid Posture Controller

Try creating a node that moves the humanoid robot to a specific posture:

```python
class PostureController(Node):
    def __init__(self):
        super().__init__('posture_controller')

        # TODO: Create publisher for joint trajectories
        # TODO: Define target joint positions for "standing" posture
        # TODO: Implement method to move to target posture
        # TODO: Add safety checks to prevent dangerous movements

        self.get_logger().info('Posture Controller initialized')

        # Example target posture (standing position)
        self.standing_posture = {
            'left_hip_pitch': 0.0,
            'left_knee': 0.0,
            'left_ankle_pitch': 0.0,
            'right_hip_pitch': 0.0,
            'right_knee': 0.0,
            'right_ankle_pitch': 0.0,
            # Add more joints as needed
        }

# Try implementing this class based on the examples above
```

These examples demonstrate key concepts in humanoid robotics with ROS 2:
- Joint control and trajectory generation
- Sensor feedback processing (IMU)
- Pattern generation for locomotion
- System integration with launch files

Try modifying these examples to experiment with different control strategies and robot behaviors!