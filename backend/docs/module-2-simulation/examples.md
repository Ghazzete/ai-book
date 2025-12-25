---
sidebar_position: 5
title: "Simulation Examples for Humanoid Robotics"
---

# Simulation Examples for Humanoid Robotics

This page contains practical code examples demonstrating simulation concepts specifically applied to humanoid robotics.

## Example 1: Basic Gazebo Plugin for Humanoid Control

This example shows how to create a Gazebo plugin for controlling a humanoid robot:

```xml
<!-- In your URDF/SDF model -->
<robot name="simple_humanoid">
  <!-- ... other links and joints ... -->

  <!-- Joint for control -->
  <transmission name="left_hip_trans">
    <type>transmission_interface/SimpleTransmission</type>
    <joint name="left_hip_pitch">
      <hardwareInterface>hardware_interface/EffortJointInterface</hardwareInterface>
    </joint>
    <actuator name="left_hip_motor">
      <hardwareInterface>hardware_interface/EffortJointInterface</hardwareInterface>
      <mechanicalReduction>1</mechanicalReduction>
    </actuator>
  </transmission>
</robot>
```

```cpp
// gazebo_humanoid_controller.cpp
#include <gazebo/gazebo.hh>
#include <gazebo/physics/physics.hh>
#include <gazebo/common/common.hh>
#include <gazebo/transport/transport.hh>
#include <ros/ros.h>
#include <std_msgs/Float64MultiArray.h>
#include <sensor_msgs/JointState.h>

namespace gazebo
{
  class HumanoidController : public ModelPlugin
  {
    public: void Load(physics::ModelPtr _parent, sdf::ElementPtr /*_sdf*/)
    {
      // Store the model pointer for convenience
      this->model = _parent;

      // Get joint handles
      this->leftHipJoint = this->model->GetJoint("left_hip_pitch");
      this->rightHipJoint = this->model->GetJoint("right_hip_pitch");
      this->leftKneeJoint = this->model->GetJoint("left_knee");
      this->rightKneeJoint = this->model->GetJoint("right_knee");

      // Initialize ROS if not already initialized
      if (!ros::isInitialized())
      {
        int argc = 0;
        char **argv = NULL;
        ros::init(argc, argv, "gazebo_humanoid_controller",
                  ros::init_options::NoSigintHandler);
      }

      // Create ROS node handle
      this->rosNode.reset(new ros::NodeHandle("gazebo_humanoid"));

      // Subscribe to joint command topic
      this->rosSub = this->rosNode->subscribe("/humanoid_joint_commands",
                                             1000,
                                             &HumanoidController::JointCmdCallback,
                                             this);

      // Advertise joint state topic
      this->rosPub = this->rosNode->advertise<sensor_msgs::JointState>("/joint_states", 1000);

      // Listen to the update event (Gazebo simulation steps)
      this->updateConnection = event::Events::ConnectWorldUpdateBegin(
          std::bind(&HumanoidController::OnUpdate, this));
    }

    public: void JointCmdCallback(const std_msgs::Float64MultiArray::ConstPtr& msg)
    {
      if (msg->data.size() >= 4)
      {
        this->targetPositions[0] = msg->data[0]; // left_hip_pitch
        this->targetPositions[1] = msg->data[1]; // right_hip_pitch
        this->targetPositions[2] = msg->data[2]; // left_knee
        this->targetPositions[3] = msg->data[3]; // right_knee
      }
    }

    public: void OnUpdate()
    {
      // Simple PD controller for joint position control
      double kp = 100.0;  // Proportional gain
      double kd = 10.0;   // Derivative gain

      // Control left hip
      double currentPos = this->leftHipJoint->Position(0);
      double error = this->targetPositions[0] - currentPos;
      double velError = -this->leftHipJoint->GetVelocity(0);
      double effort = kp * error + kd * velError;
      this->leftHipJoint->SetForce(0, effort);

      // Control right hip
      currentPos = this->rightHipJoint->Position(0);
      error = this->targetPositions[1] - currentPos;
      velError = -this->rightHipJoint->GetVelocity(0);
      effort = kp * error + kd * velError;
      this->rightHipJoint->SetForce(0, effort);

      // Control left knee
      currentPos = this->leftKneeJoint->Position(0);
      error = this->targetPositions[2] - currentPos;
      velError = -this->leftKneeJoint->GetVelocity(0);
      effort = kp * error + kd * velError;
      this->leftKneeJoint->SetForce(0, effort);

      // Control right knee
      currentPos = this->rightKneeJoint->Position(0);
      error = this->targetPositions[3] - currentPos;
      velError = -this->rightKneeJoint->GetVelocity(0);
      effort = kp * error + kd * velError;
      this->rightKneeJoint->SetForce(0, effort);

      // Publish joint states
      sensor_msgs::JointState jointState;
      jointState.header.stamp = ros::Time::now();
      jointState.name = {"left_hip_pitch", "right_hip_pitch", "left_knee", "right_knee"};
      jointState.position = {
        this->leftHipJoint->Position(0),
        this->rightHipJoint->Position(0),
        this->leftKneeJoint->Position(0),
        this->rightKneeJoint->Position(0)
      };
      this->rosPub.publish(jointState);
    }

    private: physics::ModelPtr model;
    private: physics::JointPtr leftHipJoint, rightHipJoint, leftKneeJoint, rightKneeJoint;
    private: ros::Subscriber rosSub;
    private: ros::Publisher rosPub;
    private: std::unique_ptr<ros::NodeHandle> rosNode;
    private: event::ConnectionPtr updateConnection;
    private: double targetPositions[4] = {0.0, 0.0, 0.0, 0.0};
  };

  // Register this plugin with the simulator
  GZ_REGISTER_MODEL_PLUGIN(HumanoidController)
}
```

## Example 2: Gazebo World with Humanoid Environment

Create a world file for humanoid robot testing:

```xml
<?xml version="1.0" ?>
<sdf version="1.7">
  <world name="humanoid_test_world">
    <!-- Physics engine configuration -->
    <physics type="ode">
      <max_step_size>0.001</max_step_size>
      <real_time_factor>1.0</real_time_factor>
      <real_time_update_rate>1000</real_time_update_rate>
      <gravity>0 0 -9.8</gravity>
      <ode>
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

    <!-- Ground plane -->
    <include>
      <uri>model://ground_plane</uri>
    </include>

    <!-- Sun light -->
    <include>
      <uri>model://sun</uri>
    </include>

    <!-- Add a simple obstacle course -->
    <model name="obstacle_1">
      <pose>-2 0 0.5 0 0 0</pose>
      <link name="link">
        <collision name="collision">
          <geometry>
            <box>
              <size>0.2 2.0 1.0</size>
            </box>
          </geometry>
        </collision>
        <visual name="visual">
          <geometry>
            <box>
              <size>0.2 2.0 1.0</size>
            </box>
          </geometry>
          <material>
            <ambient>0.8 0.2 0.2 1</ambient>
            <diffuse>1 0.3 0.3 1</diffuse>
          </material>
        </visual>
        <inertial>
          <mass>1.0</mass>
          <inertia>
            <ixx>1.0</ixx>
            <ixy>0.0</ixy>
            <ixz>0.0</ixz>
            <iyy>1.0</iyy>
            <iyz>0.0</iyz>
            <izz>1.0</izz>
          </inertia>
        </inertial>
      </link>
    </model>

    <model name="ramp">
      <pose>2 0 0 0 0.2 0</pose>
      <link name="link">
        <collision name="collision">
          <geometry>
            <box>
              <size>2.0 2.0 0.1</size>
            </box>
          </geometry>
        </collision>
        <visual name="visual">
          <geometry>
            <box>
              <size>2.0 2.0 0.1</size>
            </box>
          </geometry>
          <material>
            <ambient>0.2 0.2 0.8 1</ambient>
            <diffuse>0.3 0.3 1 1</diffuse>
          </material>
        </visual>
        <inertial>
          <mass>10.0</mass>
          <inertia>
            <ixx>10.0</ixx>
            <ixy>0.0</ixy>
            <ixz>0.0</ixz>
            <iyy>10.0</iyy>
            <iyz>0.0</iyz>
            <izz>10.0</izz>
          </inertia>
        </inertial>
      </link>
    </model>

    <!-- Add humanoid robot -->
    <include>
      <uri>model://simple_humanoid</uri>
      <pose>0 0 1.0 0 0 0</pose>
    </include>
  </world>
</sdf>
```

## Example 3: Sensor Data Processing in Simulation

This example demonstrates how to process sensor data from simulated humanoid robots:

```python
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import LaserScan, Imu, JointState
from geometry_msgs.msg import Twist
from std_msgs.msg import Float64
import numpy as np
from collections import deque

class SimulatedSensorProcessor(Node):
    def __init__(self):
        super().__init__('simulated_sensor_processor')

        # Subscribers for simulated sensors
        self.lidar_sub = self.create_subscription(
            LaserScan,
            '/humanoid_robot/scan',
            self.lidar_callback,
            10
        )

        self.imu_sub = self.create_subscription(
            Imu,
            '/humanoid_robot/imu/data',
            self.imu_callback,
            10
        )

        self.joint_sub = self.create_subscription(
            JointState,
            '/humanoid_robot/joint_states',
            self.joint_callback,
            10
        )

        # Publishers for processed data
        self.cmd_pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.balance_pub = self.create_publisher(Float64, '/balance_error', 10)

        # Data storage
        self.lidar_ranges = None
        self.imu_orientation = None
        self.joint_positions = {}
        self.joint_velocities = {}

        # Processing parameters
        self.obstacle_threshold = 1.0  # meters
        self.balance_threshold = 0.3   # radians

        self.get_logger().info('Simulated Sensor Processor initialized')

    def lidar_callback(self, msg):
        """Process LiDAR data from simulation."""
        self.lidar_ranges = np.array(msg.ranges)

        # Remove invalid readings
        valid_ranges = self.lidar_ranges[(self.lidar_ranges > msg.range_min) &
                                        (self.lidar_ranges < msg.range_max)]

        if len(valid_ranges) > 0:
            min_distance = np.min(valid_ranges)

            if min_distance < self.obstacle_threshold:
                self.get_logger().info(f'Obstacle detected: {min_distance:.2f}m')
                self.avoid_obstacle(min_distance)

    def imu_callback(self, msg):
        """Process IMU data from simulation."""
        # Extract orientation quaternion
        self.imu_orientation = {
            'x': msg.orientation.x,
            'y': msg.orientation.y,
            'z': msg.orientation.z,
            'w': msg.orientation.w
        }

        # Calculate roll and pitch angles
        # Using quaternion to euler conversion
        w, x, y, z = msg.orientation.w, msg.orientation.x, msg.orientation.y, msg.orientation.z

        # Roll (x-axis rotation)
        sinr_cosp = 2 * (w * x + y * z)
        cosr_cosp = 1 - 2 * (x * x + y * y)
        roll = np.arctan2(sinr_cosp, cosr_cosp)

        # Pitch (y-axis rotation)
        sinp = 2 * (w * y - z * x)
        if abs(sinp) >= 1:
            pitch = np.copysign(np.pi / 2, sinp)  # Use 90 degrees if out of range
        else:
            pitch = np.arcsin(sinp)

        # Check for balance issues
        if abs(pitch) > self.balance_threshold or abs(roll) > self.balance_threshold:
            self.get_logger().warn(f'Balance issue: pitch={np.degrees(pitch):.2f}°, roll={np.degrees(roll):.2f}°')
            self.correct_balance(pitch, roll)

    def joint_callback(self, msg):
        """Process joint state data from simulation."""
        for i, name in enumerate(msg.name):
            if i < len(msg.position):
                self.joint_positions[name] = msg.position[i]
            if i < len(msg.velocity):
                self.joint_velocities[name] = msg.velocity[i]

        # Check for joint limits
        for joint_name, position in self.joint_positions.items():
            if abs(position) > 2.0:  # Example limit
                self.get_logger().warn(f'Joint {joint_name} near limit: {position:.2f}')

    def avoid_obstacle(self, distance):
        """Simple obstacle avoidance behavior."""
        cmd = Twist()

        if distance < self.obstacle_threshold / 2:
            # Stop and turn
            cmd.linear.x = 0.0
            cmd.angular.z = 0.5  # Turn right
        else:
            # Slow down approach
            cmd.linear.x = 0.2 * (distance / self.obstacle_threshold)
            cmd.angular.z = 0.0

        self.cmd_pub.publish(cmd)

    def correct_balance(self, pitch, roll):
        """Simple balance correction."""
        balance_msg = Float64()

        # Combine pitch and roll errors
        balance_error = -pitch * 0.7 - roll * 0.3  # Weighted combination
        balance_msg.data = float(balance_error)

        self.balance_pub.publish(balance_msg)

def main(args=None):
    rclpy.init(args=args)
    processor = SimulatedSensorProcessor()

    try:
        rclpy.spin(processor)
    except KeyboardInterrupt:
        pass
    finally:
        processor.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Example 4: Unity Robot Controller Script

A Unity script for controlling a humanoid robot in simulation:

```csharp
using UnityEngine;
using Unity.Robotics.ROSTCPConnector;
using RosMessageTypes.Sensor;
using RosMessageTypes.Geometry;

public class UnityHumanoidController : MonoBehaviour
{
    [Header("Robot Configuration")]
    public string robotName = "humanoid_robot";
    public float maxTorque = 100.0f;
    public float controlFrequency = 100.0f; // Hz

    [Header("Joint Mapping")]
    public ArticulationBody leftHip;
    public ArticulationBody rightHip;
    public ArticulationBody leftKnee;
    public ArticulationBody rightKnee;
    public ArticulationBody leftAnkle;
    public ArticulationBody rightAnkle;

    [Header("Control Parameters")]
    public float positionKp = 100.0f;
    public float positionKd = 10.0f;
    public float maxVelocity = 10.0f;

    private ROSConnection ros;
    private float controlTimer;
    private float controlInterval;

    // Target positions for joints
    private float[] targetPositions = new float[6];
    private float[] currentPositions = new float[6];
    private float[] targetVelocities = new float[6];

    void Start()
    {
        ros = ROSConnection.GetOrCreateInstance();

        // Register publishers and subscribers
        ros.RegisterPublisher<JointStateMsg>("/" + robotName + "/joint_states");
        ros.RegisterPublisher<ImuMsg>("/" + robotName + "/imu/data");
        ros.Subscribe<JointTrajectoryMsg>("/" + robotName + "/joint_trajectory", OnJointTrajectoryReceived);

        // Set control interval based on frequency
        controlInterval = 1.0f / controlFrequency;
        controlTimer = 0.0f;

        // Initialize joint arrays
        UpdateJointArrays();
    }

    void Update()
    {
        controlTimer += Time.deltaTime;

        if (controlTimer >= controlInterval)
        {
            UpdateRobotControl();
            PublishRobotState();
            controlTimer = 0.0f;
        }
    }

    void UpdateJointArrays()
    {
        if (leftHip != null) currentPositions[0] = leftHip.jointPosition[0];
        if (rightHip != null) currentPositions[1] = rightHip.jointPosition[0];
        if (leftKnee != null) currentPositions[2] = leftKnee.jointPosition[0];
        if (rightKnee != null) currentPositions[3] = rightKnee.jointPosition[0];
        if (leftAnkle != null) currentPositions[4] = leftAnkle.jointPosition[0];
        if (rightAnkle != null) currentPositions[5] = rightAnkle.jointPosition[0];
    }

    void UpdateRobotControl()
    {
        // Update current positions
        UpdateJointArrays();

        // Apply position control for each joint
        ApplyJointControl(leftHip, 0);
        ApplyJointControl(rightHip, 1);
        ApplyJointControl(leftKnee, 2);
        ApplyJointControl(rightKnee, 3);
        ApplyJointControl(leftAnkle, 4);
        ApplyJointControl(rightAnkle, 5);
    }

    void ApplyJointControl(ArticulationBody joint, int index)
    {
        if (joint != null)
        {
            // Calculate error
            float positionError = targetPositions[index] - currentPositions[index];
            float velocityError = targetVelocities[index] - joint.jointVelocity[0];

            // Calculate control effort using PD control
            float effort = positionKp * positionError + positionKd * velocityError;
            effort = Mathf.Clamp(effort, -maxTorque, maxTorque);

            // Apply control
            joint.jointForce = new Vector3(effort, 0, 0);
        }
    }

    void OnJointTrajectoryReceived(JointTrajectoryMsg msg)
    {
        // Process joint trajectory message
        if (msg.points.Length > 0)
        {
            var point = msg.points[0];

            // Map joint positions from trajectory to our joint indices
            for (int i = 0; i < point.positions.Count && i < targetPositions.Length; i++)
            {
                targetPositions[i] = (float)point.positions[i];
            }

            // Map joint velocities if available
            if (point.velocities.Count > 0)
            {
                for (int i = 0; i < point.velocities.Count && i < targetVelocities.Length; i++)
                {
                    targetVelocities[i] = (float)point.velocities[i];
                }
            }
        }
    }

    void PublishRobotState()
    {
        // Publish joint states
        JointStateMsg jointState = new JointStateMsg();
        jointState.header = new std_msgs.HeaderMsg
        {
            stamp = new builtin_interfaces.TimeMsg { sec = (int)Time.time, nanosec = (uint)((Time.time % 1) * 1e9) },
            frame_id = robotName + "_base_link"
        };

        jointState.name = new string[] {
            "left_hip_pitch", "right_hip_pitch", "left_knee",
            "right_knee", "left_ankle", "right_ankle"
        };

        jointState.position = new double[] {
            currentPositions[0], currentPositions[1], currentPositions[2],
            currentPositions[3], currentPositions[4], currentPositions[5]
        };

        // Publish joint state
        ros.Publish("/" + robotName + "/joint_states", jointState);

        // Publish IMU data (simplified)
        ImuMsg imuMsg = new ImuMsg();
        imuMsg.header = new std_msgs.HeaderMsg
        {
            stamp = jointState.header.stamp,
            frame_id = robotName + "_imu_link"
        };

        // Set orientation (simplified - would normally come from Unity transform)
        imuMsg.orientation = new geometry_msgs.QuaternionMsg { x = 0, y = 0, z = 0, w = 1 };

        // Set angular velocity (simplified)
        imuMsg.angular_velocity = new geometry_msgs.Vector3Msg { x = 0, y = 0, z = 0 };

        // Set linear acceleration (simplified - would come from Unity physics)
        imuMsg.linear_acceleration = new geometry_msgs.Vector3Msg { x = 0, y = 0, z = 9.81f };

        ros.Publish("/" + robotName + "/imu/data", imuMsg);
    }
}
```

## Example 5: Launch File for Complete Simulation Setup

Create a launch file to bring up the complete simulation system:

```python
# launch/humanoid_simulation.launch.py
from launch import LaunchDescription
from launch.actions import DeclareLaunchArgument, IncludeLaunchDescription, RegisterEventHandler
from launch.event_handlers import OnProcessStart
from launch.launch_description_sources import PythonLaunchDescriptionSource
from launch.substitutions import LaunchConfiguration, PathJoinSubstitution
from launch_ros.actions import Node
from launch_ros.substitutions import FindPackageShare

def generate_launch_description():
    # Declare launch arguments
    world_arg = DeclareLaunchArgument(
        'world',
        default_value='humanoid_test_world.sdf',
        description='Choose one of the world files from `/your_robot_gazebo/worlds`'
    )

    use_sim_time_arg = DeclareLaunchArgument(
        'use_sim_time',
        default_value='true',
        description='Use simulation (Gazebo) clock if true'
    )

    # Launch Gazebo
    gazebo = IncludeLaunchDescription(
        PythonLaunchDescriptionSource([
            PathJoinSubstitution([
                FindPackageShare('gazebo_ros'),
                'launch',
                'gazebo.launch.py'
            ])
        ]),
        launch_arguments={
            'world': PathJoinSubstitution([
                FindPackageShare('your_robot_gazebo'),
                'worlds',
                LaunchConfiguration('world')
            ]),
            'verbose': 'false',
        }.items()
    )

    # Robot state publisher
    robot_state_publisher = Node(
        package='robot_state_publisher',
        executable='robot_state_publisher',
        output='screen',
        parameters=[{
            'use_sim_time': LaunchConfiguration('use_sim_time'),
            'robot_description': open('/path/to/your/humanoid.urdf').read()
        }]
    )

    # Spawn robot in Gazebo
    spawn_entity = Node(
        package='gazebo_ros',
        executable='spawn_entity.py',
        arguments=[
            '-entity', 'humanoid_robot',
            '-topic', 'robot_description',
            '-x', '0', '-y', '0', '-z', '1.0'
        ],
        output='screen'
    )

    # Joint state publisher
    joint_state_publisher = Node(
        package='joint_state_publisher',
        executable='joint_state_publisher',
        parameters=[{
            'use_sim_time': LaunchConfiguration('use_sim_time')
        }],
        output='screen'
    )

    # Sensor processor node
    sensor_processor = Node(
        package='your_robot_control',
        executable='simulated_sensor_processor',
        parameters=[{
            'use_sim_time': LaunchConfiguration('use_sim_time')
        }],
        output='screen'
    )

    # Register event handler to start spawn_entity after Gazebo is ready
    spawn_entity_event = RegisterEventHandler(
        OnProcessStart(
            target_action=gazebo,
            on_start=[spawn_entity]
        )
    )

    return LaunchDescription([
        world_arg,
        use_sim_time_arg,
        gazebo,
        robot_state_publisher,
        joint_state_publisher,
        sensor_processor,
        spawn_entity_event
    ])
```

## Exercise: Create a Simple Walking Controller

Try creating a node that implements a basic walking pattern for your simulated humanoid:

```python
class SimpleWalkingController(Node):
    def __init__(self):
        super().__init__('simple_walking_controller')

        # TODO: Create publishers for joint trajectories
        # TODO: Implement a simple walking gait pattern
        # TODO: Add balance feedback using IMU data
        # TODO: Implement obstacle avoidance using LiDAR data

        self.get_logger().info('Simple Walking Controller initialized')

# Try implementing this controller based on the examples above
```

These examples demonstrate key concepts in humanoid robotics simulation:
- Gazebo plugin development for robot control
- World setup for humanoid testing
- Sensor data processing from simulated robots
- Unity integration for high-fidelity rendering
- Complete simulation launch configurations

Try modifying these examples to experiment with different control strategies and simulation scenarios!