---
sidebar_position: 3
title: "Sensors Integration: LiDAR, Depth, IMU in Simulation"
---

# Sensors Integration: LiDAR, Depth, IMU in Simulation

Realistic sensor simulation is crucial for developing humanoid robots. This guide covers how to integrate and configure various sensor types in Gazebo simulation, including LiDAR, depth cameras, and IMU sensors.

## Sensor Types for Humanoid Robotics

### LiDAR (Light Detection and Ranging)
- **Purpose**: 3D environment mapping and obstacle detection
- **Applications**: Navigation, SLAM, collision avoidance
- **Characteristics**: 2D or 3D point cloud data, high accuracy, good range

### Depth Cameras
- **Purpose**: 3D scene reconstruction and object recognition
- **Applications**: Object detection, manipulation, mapping
- **Characteristics**: RGB-D data, texture information, depth accuracy

### IMU (Inertial Measurement Unit)
- **Purpose**: Motion detection and orientation estimation
- **Applications**: Balance control, motion tracking, state estimation
- **Characteristics**: High-frequency data, relative motion, drift over time

## LiDAR Simulation in Gazebo

### Adding a 2D LiDAR to Your Robot

```xml
<model name="humanoid_robot_with_lidar">
  <!-- ... other links and joints ... -->

  <!-- LiDAR sensor link -->
  <link name="lidar_link">
    <inertial>
      <mass>0.1</mass>
      <inertia>
        <ixx>0.0001</ixx>
        <ixy>0</ixy>
        <ixz>0</ixz>
        <iyy>0.0001</iyy>
        <iyz>0</iyz>
        <izz>0.0001</izz>
      </inertia>
    </inertial>

    <visual name="lidar_visual">
      <geometry>
        <cylinder>
          <radius>0.05</radius>
          <length>0.05</length>
        </cylinder>
      </geometry>
      <material>
        <ambient>0.5 0.5 0.5 1</ambient>
        <diffuse>0.8 0.8 0.8 1</diffuse>
      </material>
    </visual>

    <collision name="lidar_collision">
      <geometry>
        <cylinder>
          <radius>0.05</radius>
          <length>0.05</length>
        </cylinder>
      </geometry>
    </collision>

    <!-- LiDAR sensor -->
    <sensor name="lidar_2d" type="ray">
      <pose>0 0 0 0 0 0</pose>
      <ray>
        <scan>
          <horizontal>
            <samples>720</samples>
            <resolution>1</resolution>
            <min_angle>-1.570796</min_angle>  <!-- -90 degrees -->
            <max_angle>1.570796</max_angle>   <!-- 90 degrees -->
          </horizontal>
        </scan>
        <range>
          <min>0.1</min>
          <max>30.0</max>
          <resolution>0.01</resolution>
        </range>
      </ray>
      <plugin name="lidar_controller" filename="libgazebo_ros_ray_sensor.so">
        <ros>
          <namespace>/humanoid_robot</namespace>
          <remapping>~/out:=scan</remapping>
        </ros>
        <output_type>sensor_msgs/LaserScan</output_type>
        <frame_name>lidar_link</frame_name>
      </plugin>
    </sensor>
  </link>

  <!-- Joint to attach LiDAR to robot -->
  <joint name="lidar_joint" type="fixed">
    <parent>base_link</parent>
    <child>lidar_link</child>
    <origin xyz="0.1 0 0.5" rpy="0 0 0"/>
  </joint>
</model>
```

### Adding a 3D LiDAR (HDL-32E style)

```xml
<sensor name="lidar_3d" type="ray">
  <pose>0 0 0 0 0 0</pose>
  <ray>
    <scan>
      <horizontal>
        <samples>1024</samples>
        <resolution>1</resolution>
        <min_angle>-3.14159</min_angle>
        <max_angle>3.14159</max_angle>
      </horizontal>
      <vertical>
        <samples>32</samples>
        <resolution>1</resolution>
        <min_angle>-0.5236</min_angle>  <!-- -30 degrees -->
        <max_angle>0.1745</max_angle>   <!-- 10 degrees -->
      </vertical>
    </scan>
    <range>
      <min>0.1</min>
      <max>100.0</max>
      <resolution>0.01</resolution>
    </range>
  </ray>
  <plugin name="lidar_3d_controller" filename="libgazebo_ros_ray_sensor.so">
    <ros>
      <namespace>/humanoid_robot</namespace>
      <remapping>~/out:=points2</remapping>
    </ros>
    <output_type>sensor_msgs/PointCloud2</output_type>
    <frame_name>lidar_3d_link</frame_name>
  </plugin>
</sensor>
```

## Depth Camera Simulation

### Adding a Depth Camera to Your Robot

```xml
<sensor name="depth_camera" type="depth">
  <pose>0 0 0 0 0 0</pose>
  <camera name="depth_cam">
    <horizontal_fov>1.047</horizontal_fov>  <!-- 60 degrees -->
    <image>
      <width>640</width>
      <height>480</height>
      <format>R8G8B8</format>
    </image>
    <clip>
      <near>0.1</near>
      <far>10.0</far>
    </clip>
    <noise>
      <type>gaussian</type>
      <mean>0.0</mean>
      <stddev>0.007</stddev>
    </noise>
  </camera>
  <plugin name="camera_controller" filename="libgazebo_ros_camera.so">
    <ros>
      <namespace>/humanoid_robot</namespace>
      <remapping>image_raw:=/camera/image_raw</remapping>
      <remapping>camera_info:=/camera/camera_info</remapping>
    </ros>
    <frame_name>depth_camera_optical_frame</frame_name>
    <min_depth>0.1</min_depth>
    <max_depth>10.0</max_depth>
  </plugin>
</sensor>
```

### Processing Depth Camera Data in ROS 2

```python
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import Image, CameraInfo
from cv_bridge import CvBridge
import numpy as np
import cv2

class DepthCameraProcessor(Node):
    def __init__(self):
        super().__init__('depth_camera_processor')

        # Create subscribers
        self.image_sub = self.create_subscription(
            Image,
            '/humanoid_robot/camera/image_raw',
            self.image_callback,
            10
        )

        self.depth_sub = self.create_subscription(
            Image,
            '/humanoid_robot/camera/depth/image_raw',
            self.depth_callback,
            10
        )

        self.bridge = CvBridge()

    def image_callback(self, msg):
        """Process RGB image data."""
        cv_image = self.bridge.imgmsg_to_cv2(msg, desired_encoding='bgr8')

        # Example: Detect objects in the image
        processed_image = self.detect_objects(cv_image)

        # Publish or use the processed image
        self.get_logger().info(f'Processed image: {cv_image.shape}')

    def depth_callback(self, msg):
        """Process depth image data."""
        # Convert depth image to OpenCV format
        depth_image = self.bridge.imgmsg_to_cv2(msg, desired_encoding='passthrough')

        # Process depth data
        distance_to_obstacle = self.get_closest_obstacle_distance(depth_image)

        if distance_to_obstacle is not None:
            self.get_logger().info(f'Closest obstacle: {distance_to_obstacle:.2f}m')

    def detect_objects(self, image):
        """Simple object detection example."""
        # Convert to grayscale
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

        # Apply some processing (example: detect circles)
        circles = cv2.HoughCircles(
            gray,
            cv2.HOUGH_GRADIENT,
            1,
            20,
            param1=50,
            param2=30,
            minRadius=10,
            maxRadius=100
        )

        if circles is not None:
            circles = np.round(circles[0, :]).astype("int")
            for (x, y, r) in circles:
                cv2.circle(image, (x, y), r, (0, 255, 0), 2)

        return image

    def get_closest_obstacle_distance(self, depth_image):
        """Find the closest obstacle in the depth image."""
        # Find non-zero (valid) depth values
        valid_depths = depth_image[depth_image > 0]

        if len(valid_depths) > 0:
            return np.min(valid_depths)
        else:
            return None

def main(args=None):
    rclpy.init(args=args)
    processor = DepthCameraProcessor()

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

## IMU Simulation

### Adding an IMU to Your Robot

```xml
<sensor name="imu_sensor" type="imu">
  <pose>0 0 0 0 0 0</pose>
  <imu>
    <angular_velocity>
      <x>
        <noise type="gaussian">
          <mean>0.0</mean>
          <stddev>0.01</stddev>
        </noise>
      </x>
      <y>
        <noise type="gaussian">
          <mean>0.0</mean>
          <stddev>0.01</stddev>
        </noise>
      </y>
      <z>
        <noise type="gaussian">
          <mean>0.0</mean>
          <stddev>0.01</stddev>
        </noise>
      </z>
    </angular_velocity>
    <linear_acceleration>
      <x>
        <noise type="gaussian">
          <mean>0.0</mean>
          <stddev>1.7e-2</stddev>
        </noise>
      </x>
      <y>
        <noise type="gaussian">
          <mean>0.0</mean>
          <stddev>1.7e-2</stddev>
        </noise>
      </y>
      <z>
        <noise type="gaussian">
          <mean>0.0</mean>
          <stddev>1.7e-2</stddev>
        </noise>
      </z>
    </linear_acceleration>
  </imu>
  <plugin name="imu_controller" filename="libgazebo_ros_imu_sensor.so">
    <ros>
      <namespace>/humanoid_robot</namespace>
      <remapping>~/out:=imu/data</remapping>
    </ros>
    <frame_name>imu_link</frame_name>
  </plugin>
</sensor>
```

### Processing IMU Data for Balance Control

```python
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import Imu
from geometry_msgs.msg import Vector3Stamped
from std_msgs.msg import Float64
import numpy as np
import math
from tf_transformations import euler_from_quaternion

class ImuBalanceController(Node):
    def __init__(self):
        super().__init__('imu_balance_controller')

        # Subscriber for IMU data
        self.imu_sub = self.create_subscription(
            Imu,
            '/humanoid_robot/imu/data',
            self.imu_callback,
            10
        )

        # Publishers for balance control
        self.pitch_pub = self.create_publisher(Float64, '/balance/pitch_error', 10)
        self.roll_pub = self.create_publisher(Float64, '/balance/roll_error', 10)

        # Store previous values for filtering
        self.pitch_filtered = 0.0
        self.roll_filtered = 0.0
        self.filter_alpha = 0.1  # Low-pass filter coefficient

        self.get_logger().info('IMU Balance Controller initialized')

    def imu_callback(self, msg):
        """Process IMU data for balance control."""
        # Extract orientation quaternion
        orientation_q = msg.orientation
        quaternion = (
            orientation_q.x,
            orientation_q.y,
            orientation_q.z,
            orientation_q.w
        )

        # Convert quaternion to Euler angles
        euler = euler_from_quaternion(quaternion)
        roll, pitch, yaw = euler

        # Apply low-pass filter to reduce noise
        self.roll_filtered = self.filter_alpha * roll + (1 - self.filter_alpha) * self.roll_filtered
        self.pitch_filtered = self.filter_alpha * pitch + (1 - self.filter_alpha) * self.pitch_filtered

        # Calculate errors from upright position
        pitch_error = -self.pitch_filtered  # Negative because we want to correct tilt
        roll_error = -self.roll_filtered

        # Publish errors for balance control
        pitch_msg = Float64()
        pitch_msg.data = pitch_error
        self.pitch_pub.publish(pitch_msg)

        roll_msg = Float64()
        roll_msg.data = roll_error
        self.roll_pub.publish(roll_msg)

        # Log balance status
        self.get_logger().debug(f'Pitch: {math.degrees(pitch_error):.2f}°, Roll: {math.degrees(roll_error):.2f}°')

        # Check for dangerous tilt angles
        if abs(pitch_error) > math.radians(30) or abs(roll_error) > math.radians(30):
            self.get_logger().warn('Dangerous tilt angle detected!')

def main(args=None):
    rclpy.init(args=args)
    controller = ImuBalanceController()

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

## Sensor Fusion in Simulation

### Combining Multiple Sensors

```python
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import Imu, LaserScan
from geometry_msgs.msg import Twist
from std_msgs.msg import Float64
import numpy as np
from collections import deque

class SensorFusionNode(Node):
    def __init__(self):
        super().__init__('sensor_fusion_node')

        # Subscribers for multiple sensors
        self.imu_sub = self.create_subscription(
            Imu, '/humanoid_robot/imu/data', self.imu_callback, 10
        )

        self.lidar_sub = self.create_subscription(
            LaserScan, '/humanoid_robot/scan', self.lidar_callback, 10
        )

        # Publisher for fused control commands
        self.cmd_vel_pub = self.create_publisher(Twist, '/cmd_vel', 10)

        # Storage for sensor data
        self.imu_data = None
        self.lidar_data = None
        self.imu_buffer = deque(maxlen=10)  # Store last 10 IMU readings
        self.lidar_buffer = deque(maxlen=5)  # Store last 5 LiDAR readings

        # Control parameters
        self.balance_gain = 1.5
        self.obstacle_threshold = 1.0  # meters
        self.max_linear_speed = 0.5  # m/s
        self.max_angular_speed = 0.5  # rad/s

        self.get_logger().info('Sensor Fusion Node initialized')

    def imu_callback(self, msg):
        """Process IMU data and store in buffer."""
        # Extract relevant data
        roll, pitch, yaw = self.quaternion_to_euler(
            msg.orientation.x, msg.orientation.y, msg.orientation.z, msg.orientation.w
        )

        linear_acc = np.array([
            msg.linear_acceleration.x,
            msg.linear_acceleration.y,
            msg.linear_acceleration.z
        ])

        angular_vel = np.array([
            msg.angular_velocity.x,
            msg.angular_velocity.y,
            msg.angular_velocity.z
        ])

        # Store in buffer
        imu_reading = {
            'timestamp': self.get_clock().now().nanoseconds / 1e9,
            'roll': roll,
            'pitch': pitch,
            'yaw': yaw,
            'linear_acc': linear_acc,
            'angular_vel': angular_vel
        }

        self.imu_buffer.append(imu_reading)
        self.imu_data = imu_reading

    def lidar_callback(self, msg):
        """Process LiDAR data and store in buffer."""
        # Extract ranges and calculate distances
        ranges = np.array(msg.ranges)
        ranges = ranges[~np.isnan(ranges)]  # Remove NaN values

        # Calculate minimum distance in front of robot (forward 90 degrees)
        front_ranges = ranges[len(ranges)//4:3*len(ranges)//4]  # Front half
        if len(front_ranges) > 0:
            min_distance = np.min(front_ranges)
        else:
            min_distance = float('inf')

        # Store in buffer
        lidar_reading = {
            'timestamp': self.get_clock().now().nanoseconds / 1e9,
            'ranges': ranges,
            'min_distance': min_distance,
            'angle_increment': msg.angle_increment,
            'range_min': msg.range_min,
            'range_max': msg.range_max
        }

        self.lidar_buffer.append(lidar_reading)
        self.lidar_data = lidar_reading

    def quaternion_to_euler(self, x, y, z, w):
        """Convert quaternion to Euler angles."""
        # Roll (x-axis rotation)
        sinr_cosp = 2 * (w * x + y * z)
        cosr_cosp = 1 - 2 * (x * x + y * y)
        roll = math.atan2(sinr_cosp, cosr_cosp)

        # Pitch (y-axis rotation)
        sinp = 2 * (w * y - z * x)
        if abs(sinp) >= 1:
            pitch = math.copysign(math.pi / 2, sinp)  # Use 90 degrees if out of range
        else:
            pitch = math.asin(sinp)

        # Yaw (z-axis rotation)
        siny_cosp = 2 * (w * z + x * y)
        cosy_cosp = 1 - 2 * (y * y + z * z)
        yaw = math.atan2(siny_cosp, cosy_cosp)

        return roll, pitch, yaw

    def generate_control_command(self):
        """Generate control command based on fused sensor data."""
        if not self.imu_data or not self.lidar_data:
            return None

        cmd_vel = Twist()

        # Balance control based on IMU pitch
        pitch_error = -self.imu_data['pitch']  # Correct for forward/backward tilt
        balance_correction = self.balance_gain * pitch_error

        # Obstacle avoidance based on LiDAR
        min_distance = self.lidar_data['min_distance']

        if min_distance < self.obstacle_threshold:
            # Stop and turn away from obstacle
            cmd_vel.linear.x = 0.0
            cmd_vel.angular.z = self.max_angular_speed * (1.0 - min_distance / self.obstacle_threshold)
        else:
            # Move forward with balance correction
            cmd_vel.linear.x = min(self.max_linear_speed * (min_distance / self.obstacle_threshold), self.max_linear_speed)
            cmd_vel.angular.z = balance_correction

        return cmd_vel

    def control_loop(self):
        """Main control loop."""
        cmd_vel = self.generate_control_command()

        if cmd_vel:
            self.cmd_vel_pub.publish(cmd_vel)
            self.get_logger().debug(f'Sent command: linear.x={cmd_vel.linear.x:.2f}, angular.z={cmd_vel.angular.z:.2f}')

def main(args=None):
    rclpy.init(args=args)
    fusion_node = SensorFusionNode()

    # Create timer for control loop
    timer = fusion_node.create_timer(0.05, fusion_node.control_loop)  # 20 Hz

    try:
        rclpy.spin(fusion_node)
    except KeyboardInterrupt:
        pass
    finally:
        fusion_node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Sensor Calibration and Validation

### Validating Sensor Data

```python
class SensorValidator(Node):
    def __init__(self):
        super().__init__('sensor_validator')

        # Subscribers for validation
        self.imu_sub = self.create_subscription(Imu, '/humanoid_robot/imu/data', self.validate_imu, 10)
        self.lidar_sub = self.create_subscription(LaserScan, '/humanoid_robot/scan', self.validate_lidar, 10)

    def validate_imu(self, msg):
        """Validate IMU data ranges."""
        # Check if linear acceleration is reasonable (should be around 9.8 m/s^2 when static)
        acc_magnitude = math.sqrt(
            msg.linear_acceleration.x**2 +
            msg.linear_acceleration.y**2 +
            msg.linear_acceleration.z**2
        )

        if abs(acc_magnitude - 9.8) > 2.0:  # More than 2 m/s^2 deviation
            self.get_logger().warn(f'IMU acceleration seems wrong: {acc_magnitude:.2f}')

        # Check if orientation quaternion is normalized
        quat_norm = math.sqrt(
            msg.orientation.x**2 +
            msg.orientation.y**2 +
            msg.orientation.z**2 +
            msg.orientation.w**2
        )

        if abs(quat_norm - 1.0) > 0.01:  # Not normalized
            self.get_logger().warn(f'IMU quaternion not normalized: {quat_norm:.4f}')

    def validate_lidar(self, msg):
        """Validate LiDAR data ranges."""
        # Check if ranges are within expected bounds
        valid_ranges = [r for r in msg.ranges if not (math.isnan(r) or math.isinf(r))]

        if valid_ranges:
            min_range = min(valid_ranges)
            max_range = max(valid_ranges)

            if min_range < msg.range_min or max_range > msg.range_max:
                self.get_logger().warn(f'LiDAR range out of bounds: [{min_range:.2f}, {max_range:.2f}]')
```

## Best Practices for Sensor Integration

1. **Use Realistic Noise Models**: Add appropriate noise to make simulation realistic
2. **Validate Data Ranges**: Ensure sensor data stays within expected bounds
3. **Synchronize Timing**: Consider sensor update rates and timing
4. **Handle Sensor Failures**: Implement robustness for missing or corrupted data
5. **Calibrate Regularly**: Verify sensor parameters match real hardware
6. **Test Edge Cases**: Validate sensor behavior in extreme conditions

## Next Steps

Now that you understand how to integrate various sensors into your simulation, we'll explore how to use Unity for high-fidelity rendering in the next section.