---
sidebar_position: 3
title: "rclpy Bridging: Python for ROS 2 Robotics"
---

# rclpy Bridging: Python for ROS 2 Robotics

rclpy is the Python client library for ROS 2. It provides a Python API that allows you to create ROS 2 nodes, publish and subscribe to topics, make service calls, and provide services - all from Python code. This makes it an ideal choice for rapid prototyping and integration with machine learning libraries.

## Why Python for Robotics?

Python has become increasingly important in robotics for several reasons:

### Machine Learning Integration
- Rich ecosystem of ML libraries (TensorFlow, PyTorch, scikit-learn)
- Easy prototyping of AI algorithms
- Strong community support for AI/ML in robotics

### Rapid Development
- Faster development cycle compared to C++
- High-level abstractions for complex operations
- Extensive standard library

### Humanoid Robotics Applications
- Vision processing and perception
- Natural language processing
- High-level decision making
- Data analysis and visualization

## Installing and Setting Up rclpy

rclpy is typically installed as part of a ROS 2 distribution. To check if it's available:

```bash
python3 -c "import rclpy; print('rclpy version:', rclpy.__version__)"
```

## Basic Node Structure with rclpy

Here's the fundamental structure of a ROS 2 node using rclpy:

```python
import rclpy
from rclpy.node import Node

class MyRobotNode(Node):
    def __init__(self):
        super().__init__('my_robot_node')
        self.get_logger().info('Node initialized')

def main(args=None):
    rclpy.init(args=args)
    node = MyRobotNode()

    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Advanced Node Patterns

### Parameterized Node

```python
import rclpy
from rclpy.node import Node

class ParameterizedRobotNode(Node):
    def __init__(self):
        super().__init__('parameterized_robot_node')

        # Declare parameters with defaults
        self.declare_parameter('robot_name', 'humanoid_robot')
        self.declare_parameter('control_frequency', 50.0)
        self.declare_parameter('max_velocity', 1.0)

        # Get parameter values
        self.robot_name = self.get_parameter('robot_name').value
        self.control_frequency = self.get_parameter('control_frequency').value
        self.max_velocity = self.get_parameter('max_velocity').value

        self.get_logger().info(f'Robot: {self.robot_name}, Frequency: {self.control_frequency}Hz')

def main(args=None):
    rclpy.init(args=args)
    node = ParameterizedRobotNode()

    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

### Node with Multiple Publishers and Subscribers

```python
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import JointState, Imu
from geometry_msgs.msg import Twist
import numpy as np

class MultiSensorRobotNode(Node):
    def __init__(self):
        super().__init__('multi_sensor_robot_node')

        # Publishers
        self.joint_pub = self.create_publisher(JointState, 'joint_states', 10)
        self.cmd_vel_pub = self.create_publisher(Twist, 'cmd_vel', 10)

        # Subscribers
        self.imu_sub = self.create_subscription(
            Imu, 'imu/data', self.imu_callback, 10)
        self.joint_sub = self.create_subscription(
            JointState, 'joint_states', self.joint_callback, 10)

        # Timer for periodic publishing
        self.timer = self.create_timer(0.02, self.timer_callback)  # 50 Hz

        self.joint_positions = [0.0] * 6  # Default positions
        self.imu_data = None

    def imu_callback(self, msg):
        self.imu_data = {
            'orientation': [msg.orientation.x, msg.orientation.y, msg.orientation.z, msg.orientation.w],
            'angular_velocity': [msg.angular_velocity.x, msg.angular_velocity.y, msg.angular_velocity.z],
            'linear_acceleration': [msg.linear_acceleration.x, msg.linear_acceleration.y, msg.linear_acceleration.z]
        }
        self.get_logger().debug('Received IMU data')

    def joint_callback(self, msg):
        self.joint_positions = list(msg.position)
        self.get_logger().debug(f'Received joint positions: {len(msg.position)} joints')

    def timer_callback(self):
        # Publish updated joint states
        msg = JointState()
        msg.name = ['left_hip', 'left_knee', 'left_ankle', 'right_hip', 'right_knee', 'right_ankle']
        msg.position = self.joint_positions
        msg.velocity = [0.0] * len(msg.name)
        msg.effort = [0.0] * len(msg.name)
        self.joint_pub.publish(msg)

        # Publish velocity command based on IMU data
        if self.imu_data:
            cmd_msg = Twist()
            # Simple balance control based on IMU
            pitch_angle = np.arctan2(
                self.imu_data['linear_acceleration'][0],
                self.imu_data['linear_acceleration'][2]
            )
            cmd_msg.angular.z = -pitch_angle * 2.0  # Simple balance correction
            self.cmd_vel_pub.publish(cmd_msg)

def main(args=None):
    rclpy.init(args=args)
    node = MultiSensorRobotNode()

    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Working with ROS 2 Messages in Python

### Creating Custom Messages

While standard messages are available, you might need custom message types for humanoid robotics:

```python
# Assuming you have a custom message HumanoidJointState
from my_robot_msgs.msg import HumanoidJointState

class CustomMessageNode(Node):
    def __init__(self):
        super().__init__('custom_message_node')
        self.publisher = self.create_publisher(HumanoidJointState, 'humanoid_joint_states', 10)

    def publish_custom_message(self):
        msg = HumanoidJointState()
        msg.header.stamp = self.get_clock().now().to_msg()
        msg.header.frame_id = 'base_link'

        # Humanoid-specific joint data
        msg.joint_names = [
            'left_leg_hip_roll', 'left_leg_hip_yaw', 'left_leg_hip_pitch',
            'left_leg_knee', 'left_leg_ankle_pitch', 'left_leg_ankle_roll',
            'right_leg_hip_roll', 'right_leg_hip_yaw', 'right_leg_hip_pitch',
            'right_leg_knee', 'right_leg_ankle_pitch', 'right_leg_ankle_roll'
        ]
        msg.positions = [0.0] * 12
        msg.velocities = [0.0] * 12
        msg.efforts = [0.0] * 12

        self.publisher.publish(msg)
```

## Integration with Python ML Libraries

One of the key advantages of rclpy is seamless integration with Python's ML ecosystem:

```python
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import Image
from std_msgs.msg import String
import numpy as np
import cv2
from cv_bridge import CvBridge

class MLPerceptionNode(Node):
    def __init__(self):
        super().__init__('ml_perception_node')
        self.subscription = self.create_subscription(
            Image,
            'camera/image_raw',
            self.image_callback,
            10)

        self.publisher = self.create_publisher(String, 'object_detection_result', 10)
        self.bridge = CvBridge()

        # Initialize ML model (example with dummy model)
        self.get_logger().info('ML Perception Node initialized')

    def image_callback(self, msg):
        # Convert ROS image to OpenCV format
        cv_image = self.bridge.imgmsg_to_cv2(msg, desired_encoding='bgr8')

        # Process with ML model (dummy implementation)
        result = self.process_with_ml_model(cv_image)

        # Publish result
        result_msg = String()
        result_msg.data = f'Detected: {result}'
        self.publisher.publish(result_msg)

        self.get_logger().info(f'Published detection result: {result}')

    def process_with_ml_model(self, image):
        # Dummy ML processing - replace with actual model
        # Example: simple color detection
        hsv = cv2.cvtColor(image, cv2.COLOR_BGR2HSV)
        lower_red = np.array([0, 50, 50])
        upper_red = np.array([10, 255, 255])
        mask = cv2.inRange(hsv, lower_red, upper_red)

        if cv2.countNonZero(mask) > 1000:  # If significant red area detected
            return 'red_object'
        else:
            return 'no_object'

def main(args=None):
    rclpy.init(args=args)
    node = MLPerceptionNode()

    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Error Handling and Robustness

### Exception Handling in ROS 2 Nodes

```python
import rclpy
from rclpy.node import Node
from rclpy.exceptions import ParameterNotDeclaredException
import traceback

class RobustRobotNode(Node):
    def __init__(self):
        super().__init__('robust_robot_node')

        # Safely declare and get parameters
        try:
            self.declare_parameter('control_mode', 'velocity')
            self.control_mode = self.get_parameter('control_mode').value
        except ParameterNotDeclaredException:
            self.get_logger().error('Could not declare parameter')
            self.control_mode = 'velocity'

        # Create timer with error handling
        try:
            self.timer = self.create_timer(0.1, self.safe_timer_callback)
        except Exception as e:
            self.get_logger().error(f'Failed to create timer: {e}')

    def safe_timer_callback(self):
        try:
            # Your control logic here
            self.control_loop()
        except Exception as e:
            self.get_logger().error(f'Error in control loop: {e}')
            self.get_logger().debug(traceback.format_exc())

    def control_loop(self):
        # Implementation of control logic
        self.get_logger().info('Control loop executing safely')
```

## Performance Considerations

### Threading in rclpy

```python
import rclpy
from rclpy.node import Node
from rclpy.executors import MultiThreadedExecutor
from threading import Thread
import time

class MultiThreadedRobotNode(Node):
    def __init__(self):
        super().__init__('multi_threaded_robot_node')

        # For CPU-intensive tasks, use separate threads
        self.processing_thread = Thread(target=self.intensive_processing)
        self.processing_thread.start()

    def intensive_processing(self):
        # Run CPU-intensive tasks in separate thread
        while rclpy.ok():
            # Perform heavy computation
            time.sleep(0.1)  # Simulate work

def main(args=None):
    rclpy.init(args=args)
    node = MultiThreadedRobotNode()

    # Use multi-threaded executor to handle multiple callbacks
    executor = MultiThreadedExecutor()
    executor.add_node(node)

    try:
        executor.spin()
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Best Practices for rclpy in Humanoid Robotics

1. **Use appropriate executors** for your application needs
2. **Implement proper error handling** to ensure robot safety
3. **Consider timing constraints** for real-time control
4. **Use standard message types** when possible
5. **Implement parameter validation** for configurable nodes
6. **Use logging appropriately** for debugging and monitoring
7. **Consider memory usage** especially with image or point cloud processing

## Next Steps

Now that you understand how to use rclpy to create Python-based ROS 2 nodes, we'll explore how to create URDF models for humanoid robots in the next section.