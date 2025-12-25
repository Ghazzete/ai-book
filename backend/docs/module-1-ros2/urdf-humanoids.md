---
sidebar_position: 4
title: "URDF for Humanoids: Robot Description for Humanoid Systems"
---

# URDF for Humanoids: Robot Description for Humanoid Systems

URDF (Unified Robot Description Format) is an XML-based format used to describe robot models in ROS. For humanoid robots, URDF is essential for defining the robot's physical structure, kinematic chains, and visual/physical properties.

## What is URDF?

URDF stands for Unified Robot Description Format. It's an XML format that describes robot models by specifying:
- **Kinematic structure**: How links are connected by joints
- **Visual appearance**: How the robot looks in simulation
- **Physical properties**: Mass, inertia, collision properties
- **Sensors and actuators**: Where they're mounted on the robot

## URDF Structure for Humanoid Robots

Humanoid robots have specific structural requirements that make their URDFs more complex than simpler robots:

### Key Components
- **Trunk**: The main body containing the core
- **Head**: With sensors like cameras and IMUs
- **Arms**: With shoulders, elbows, wrists, and hands
- **Legs**: With hips, knees, ankles for bipedal locomotion
- **End effectors**: Hands for manipulation

## Basic URDF Structure

Here's a minimal humanoid URDF example:

```xml
<?xml version="1.0"?>
<robot name="simple_humanoid">
  <!-- Base link - the main reference frame -->
  <link name="base_link">
    <visual>
      <geometry>
        <box size="0.3 0.2 0.5"/>
      </geometry>
      <material name="blue">
        <color rgba="0 0 0.8 1"/>
      </material>
    </visual>
    <collision>
      <geometry>
        <box size="0.3 0.2 0.5"/>
      </geometry>
    </collision>
    <inertial>
      <mass value="10.0"/>
      <inertia ixx="1.0" ixy="0.0" ixz="0.0" iyy="1.0" iyz="0.0" izz="1.0"/>
    </inertial>
  </link>

  <!-- Head link connected to base -->
  <joint name="neck_joint" type="revolute">
    <parent link="base_link"/>
    <child link="head"/>
    <origin xyz="0 0 0.3" rpy="0 0 0"/>
    <axis xyz="0 1 0"/>
    <limit lower="-0.5" upper="0.5" effort="100" velocity="1"/>
  </joint>

  <link name="head">
    <visual>
      <geometry>
        <sphere radius="0.1"/>
      </geometry>
      <material name="white">
        <color rgba="1 1 1 1"/>
      </material>
    </visual>
    <collision>
      <geometry>
        <sphere radius="0.1"/>
      </geometry>
    </collision>
    <inertial>
      <mass value="1.0"/>
      <inertia ixx="0.01" ixy="0.0" ixz="0.0" iyy="0.01" iyz="0.0" izz="0.01"/>
    </inertial>
  </link>
</robot>
```

## Humanoid-Specific URDF Considerations

### Bipedal Locomotion Requirements

Humanoid robots need special attention to leg structure for stable walking:

```xml
<?xml version="1.0"?>
<robot name="humanoid_with_legs">
  <!-- Trunk -->
  <link name="torso">
    <visual>
      <geometry>
        <box size="0.2 0.3 0.4"/>
      </geometry>
      <material name="gray">
        <color rgba="0.5 0.5 0.5 1"/>
      </material>
    </visual>
    <collision>
      <geometry>
        <box size="0.2 0.3 0.4"/>
      </geometry>
    </collision>
    <inertial>
      <mass value="5.0"/>
      <inertia ixx="0.2" ixy="0.0" ixz="0.0" iyy="0.2" iyz="0.0" izz="0.2"/>
    </inertial>
  </link>

  <!-- Left Leg Structure -->
  <joint name="left_hip_roll" type="revolute">
    <parent link="torso"/>
    <child link="left_hip"/>
    <origin xyz="-0.05 -0.1 -0.2" rpy="0 0 0"/>
    <axis xyz="1 0 0"/>
    <limit lower="-0.5" upper="0.5" effort="200" velocity="2"/>
  </joint>

  <link name="left_hip">
    <visual>
      <geometry>
        <cylinder radius="0.05" length="0.1"/>
      </geometry>
    </visual>
    <collision>
      <geometry>
        <cylinder radius="0.05" length="0.1"/>
      </geometry>
    </collision>
    <inertial>
      <mass value="1.0"/>
      <inertia ixx="0.01" ixy="0.0" ixz="0.0" iyy="0.01" iyz="0.0" izz="0.01"/>
    </inertial>
  </link>

  <joint name="left_hip_yaw" type="revolute">
    <parent link="left_hip"/>
    <child link="left_thigh"/>
    <origin xyz="0 0 -0.05" rpy="0 0 0"/>
    <axis xyz="0 1 0"/>
    <limit lower="-0.5" upper="0.5" effort="200" velocity="2"/>
  </joint>

  <link name="left_thigh">
    <visual>
      <geometry>
        <capsule radius="0.05" length="0.3"/>
      </geometry>
    </visual>
    <collision>
      <geometry>
        <capsule radius="0.05" length="0.3"/>
      </geometry>
    </collision>
    <inertial>
      <mass value="2.0"/>
      <inertia ixx="0.05" ixy="0.0" ixz="0.0" iyy="0.05" iyz="0.0" izz="0.02"/>
    </inertial>
  </link>

  <!-- Continue with knee, ankle joints... -->
</robot>
```

## Advanced URDF Features for Humanoids

### Transmission Elements

For simulation and real robot control, define transmission elements:

```xml
<!-- In your URDF file -->
<transmission name="left_hip_roll_trans">
  <type>transmission_interface/SimpleTransmission</type>
  <joint name="left_hip_roll">
    <hardwareInterface>hardware_interface/EffortJointInterface</hardwareInterface>
  </joint>
  <actuator name="left_hip_roll_motor">
    <hardwareInterface>hardware_interface/EffortJointInterface</hardwareInterface>
    <mechanicalReduction>1</mechanicalReduction>
  </actuator>
</transmission>
```

### Gazebo-Specific Elements

Include Gazebo-specific elements for simulation:

```xml
<!-- Add to your URDF -->
<gazebo reference="torso">
  <material>Gazebo/Gray</material>
  <mu1>0.2</mu1>
  <mu2>0.2</mu2>
</gazebo>

<gazebo>
  <plugin name="gazebo_ros_control" filename="libgazebo_ros_control.so">
    <robotNamespace>/humanoid_robot</robotNamespace>
  </plugin>
</gazebo>
```

## URDF Tools and Validation

### Using xacro for Complex Humanoids

Xacro (XML Macros) helps manage complex humanoid URDFs:

```xml
<?xml version="1.0"?>
<robot xmlns:xacro="http://www.ros.org/wiki/xacro" name="humanoid_xacro">
  <!-- Define properties -->
  <xacro:property name="M_PI" value="3.1415926535897931" />
  <xacro:property name="torso_mass" value="5.0" />
  <xacro:property name="leg_mass" value="2.0" />

  <!-- Macro for leg structure -->
  <xacro:macro name="humanoid_leg" params="side reflect">
    <joint name="${side}_hip_roll" type="revolute">
      <parent link="torso"/>
      <child link="${side}_hip"/>
      <origin xyz="${reflect * -0.05} -0.1 -0.2" rpy="0 0 0"/>
      <axis xyz="1 0 0"/>
      <limit lower="-0.5" upper="0.5" effort="200" velocity="2"/>
    </joint>

    <link name="${side}_hip">
      <visual>
        <geometry>
          <cylinder radius="0.05" length="0.1"/>
        </geometry>
      </visual>
      <collision>
        <geometry>
          <cylinder radius="0.05" length="0.1"/>
        </geometry>
      </collision>
      <inertial>
        <mass value="1.0"/>
        <inertia ixx="0.01" ixy="0.0" ixz="0.0" iyy="0.01" iyz="0.0" izz="0.01"/>
      </inertial>
    </link>
  </xacro:macro>

  <!-- Use the macro -->
  <xacro:humanoid_leg side="left" reflect="1"/>
  <xacro:humanoid_leg side="right" reflect="-1"/>
</robot>
```

## Working with URDF in Python

### Loading and Validating URDF

```python
import rclpy
from rclpy.node import Node
from urdf_parser_py.urdf import URDF
import os

class URDFValidator(Node):
    def __init__(self):
        super().__init__('urdf_validator')

    def load_and_validate_urdf(self, urdf_path):
        """Load and validate a URDF file."""
        try:
            with open(urdf_path, 'r') as f:
                urdf_string = f.read()

            # Parse the URDF
            robot = URDF.from_xml_string(urdf_string)

            self.get_logger().info(f'URDF loaded successfully: {robot.name}')
            self.get_logger().info(f'Number of links: {len(robot.links)}')
            self.get_logger().info(f'Number of joints: {len(robot.joints)}')

            # Check for kinematic chains
            self.check_kinematic_chains(robot)

            return robot

        except Exception as e:
            self.get_logger().error(f'Error loading URDF: {e}')
            return None

    def check_kinematic_chains(self, robot):
        """Check if the URDF has proper kinematic chains."""
        # Check if we have a proper tree structure
        if robot.has_limits:
            self.get_logger().info('URDF has joint limits defined')

        # Check for common humanoid joints
        humanoid_joints = [
            'left_hip', 'right_hip', 'left_knee', 'right_knee',
            'left_ankle', 'right_ankle', 'left_shoulder', 'right_shoulder',
            'left_elbow', 'right_elbow'
        ]

        found_joints = [joint.name for joint in robot.joints]
        missing_joints = [j for j in humanoid_joints if j not in found_joints]

        if missing_joints:
            self.get_logger().warning(f'Missing humanoid joints: {missing_joints}')
        else:
            self.get_logger().info('All expected humanoid joints found')

def main(args=None):
    rclpy.init(args=args)
    node = URDFValidator()

    # Load your URDF file
    urdf_path = os.path.expanduser('~/robot_description/humanoid.urdf')
    robot = node.load_and_validate_urdf(urdf_path)

    if robot:
        node.get_logger().info('URDF validation completed successfully')
    else:
        node.get_logger().error('URDF validation failed')

    node.destroy_node()
    rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Visualization and Debugging

### Checking URDF with command line tools

```bash
# Check if URDF is valid
check_urdf /path/to/your/humanoid.urdf

# Visualize the robot structure
urdf_to_graphiz /path/to/your/humanoid.urdf

# Launch with RViz
ros2 run rviz2 rviz2
```

## Best Practices for Humanoid URDFs

1. **Start Simple**: Begin with a basic skeleton and add complexity gradually
2. **Use Proper Inertias**: Calculate or estimate realistic inertial properties
3. **Define Joint Limits**: Set appropriate limits for safe operation
4. **Use Standard Names**: Follow ROS conventions for joint/link names
5. **Validate Regularly**: Use URDF validation tools during development
6. **Consider Mass Distribution**: Ensure the robot is physically plausible
7. **Include Sensors**: Define where sensors are mounted on the robot

## Common Humanoid URDF Patterns

### Standard Joint Naming Convention
- **Hips**: `left_hip_roll`, `left_hip_yaw`, `left_hip_pitch`
- **Knees**: `left_knee`, `right_knee` (typically pitch joints)
- **Ankles**: `left_ankle_pitch`, `left_ankle_roll`
- **Shoulders**: `left_shoulder_pitch`, `left_shoulder_roll`, `left_shoulder_yaw`
- **Elbows**: `left_elbow`, `right_elbow` (typically pitch joints)

### Reference Frames
- `base_link`: Main reference frame of the robot
- `odom`: World-fixed frame for navigation
- `map`: Global map frame
- Sensor frames: Named according to REP 103 standards

## Next Steps

With a solid understanding of URDF for humanoid robots, you now have the foundational knowledge of ROS 2 that's essential for humanoid robot control. In the next module, we'll explore physics simulation and sensor integration using Gazebo and other tools.