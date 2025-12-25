---
sidebar_position: 2
title: "Nodes, Topics, and Services in ROS 2"
---

# Nodes, Topics, and Services in ROS 2

In ROS 2, the three fundamental communication mechanisms are nodes, topics, and services. Understanding these concepts is essential for creating interconnected robotic systems.

## Nodes: The Building Blocks

A node is an executable that uses ROS 2 to communicate with other nodes. In the context of humanoid robotics, each component of the robot (e.g., sensor processing, motion control, perception) typically runs in its own node.

### Node Characteristics
- Each node runs a single process
- Nodes can be written in different programming languages
- Nodes communicate with each other via topics, services, and actions
- Nodes are managed by the ROS 2 runtime system

### Creating a Node in Python

```python
import rclpy
from rclpy.node import Node

class HumanoidController(Node):
    def __init__(self):
        super().__init__('humanoid_controller')
        self.get_logger().info('Humanoid Controller node initialized')

def main(args=None):
    rclpy.init(args=args)
    humanoid_controller = HumanoidController()

    try:
        rclpy.spin(humanoid_controller)
    except KeyboardInterrupt:
        pass
    finally:
        humanoid_controller.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Topics: Publish-Subscribe Communication

Topics enable one-way, asynchronous communication using a publish-subscribe pattern. This is ideal for streaming data like sensor readings or control commands.

### Key Characteristics
- **Asynchronous**: Publishers and subscribers don't need to run simultaneously
- **Many-to-many**: Multiple publishers can publish to a topic, and multiple subscribers can subscribe to it
- **Data-driven**: Communication is triggered by data availability

### Example: Sensor Data Publisher

```python
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import JointState
import random

class JointStatePublisher(Node):
    def __init__(self):
        super().__init__('joint_state_publisher')
        self.publisher = self.create_publisher(JointState, 'joint_states', 10)
        timer_period = 0.1  # seconds
        self.timer = self.create_timer(timer_period, self.timer_callback)

    def timer_callback(self):
        msg = JointState()
        msg.name = ['left_hip', 'left_knee', 'left_ankle', 'right_hip', 'right_knee', 'right_ankle']
        msg.position = [random.uniform(-1.0, 1.0) for _ in range(6)]
        msg.velocity = [random.uniform(-0.5, 0.5) for _ in range(6)]
        msg.effort = [random.uniform(0.0, 10.0) for _ in range(6)]
        self.publisher.publish(msg)
        self.get_logger().info(f'Publishing joint states: {msg.position}')

def main(args=None):
    rclpy.init(args=args)
    node = JointStatePublisher()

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

### Example: Subscriber Node

```python
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import JointState

class JointStateSubscriber(Node):
    def __init__(self):
        super().__init__('joint_state_subscriber')
        self.subscription = self.create_subscription(
            JointState,
            'joint_states',
            self.listener_callback,
            10)
        self.subscription  # prevent unused variable warning

    def listener_callback(self, msg):
        self.get_logger().info(f'Received joint positions: {msg.position}')

def main(args=None):
    rclpy.init(args=args)
    node = JointStateSubscriber()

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

## Services: Request-Response Communication

Services enable synchronous, two-way communication between nodes. A service client sends a request and waits for a response from a service server.

### Key Characteristics
- **Synchronous**: Client waits for a response
- **Request-Response**: One request gets one response
- **One-to-one**: One client talks to one server at a time

### Example: Robot Service

```python
import rclpy
from rclpy.node import Node
from example_interfaces.srv import SetBool

class RobotMotionService(Node):
    def __init__(self):
        super().__init__('robot_motion_service')
        self.srv = self.create_service(
            SetBool,
            'enable_motion',
            self.enable_motion_callback
        )
        self.motion_enabled = False

    def enable_motion_callback(self, request, response):
        self.motion_enabled = request.data
        if self.motion_enabled:
            self.get_logger().info('Robot motion enabled')
            response.success = True
            response.message = 'Motion enabled successfully'
        else:
            self.get_logger().info('Robot motion disabled')
            response.success = True
            response.message = 'Motion disabled successfully'
        return response

def main(args=None):
    rclpy.init(args=args)
    node = RobotMotionService()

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

## ROS 2 Communication in Humanoid Robots

For humanoid robots, these communication patterns are essential:

### Joint Control System
- **Nodes**: Joint controllers, sensor processing, motion planner
- **Topics**: Joint states, IMU data, camera feeds
- **Services**: Enable/disable motion, calibration procedures

### Perception System
- **Nodes**: Object detection, SLAM, vision processing
- **Topics**: Camera images, point clouds, detected objects
- **Services**: Request object detection, reset SLAM

### Navigation System
- **Nodes**: Path planner, obstacle detector, controller
- **Topics**: Laser scans, odometry, goal poses
- **Services**: Set navigation goal, cancel navigation

## Quality of Service (QoS) Settings

For humanoid robots operating in real-time scenarios, QoS settings are crucial:

```python
from rclpy.qos import QoSProfile, ReliabilityPolicy, DurabilityPolicy

# For critical control commands
control_qos = QoSProfile(
    depth=1,
    reliability=ReliabilityPolicy.RELIABLE,
    durability=DurabilityPolicy.VOLATILE
)

# For sensor data where latest value is most important
sensor_qos = QoSProfile(
    depth=5,
    reliability=ReliabilityPolicy.BEST_EFFORT,
    durability=DurabilityPolicy.VOLATILE
)
```

## Advanced Communication: Actions

For longer-running tasks (like walking or manipulation), ROS 2 provides Actions, which combine features of both topics and services:

```python
from rclpy.action import ActionServer
from rcl_interfaces.action import SetParameters

class WalkingActionServer(Node):
    def __init__(self):
        super().__init__('walking_action_server')
        self._action_server = ActionServer(
            self,
            SetParameters,
            'walk_to_goal',
            self.execute_callback
        )

    def execute_callback(self, goal_handle):
        # Implementation of walking action
        # This would include feedback and result publishing
        pass
```

## Best Practices for Humanoid Robotics

1. **Use appropriate QoS settings** based on criticality of data
2. **Design nodes to be modular** and reusable
3. **Use standard message types** when possible for interoperability
4. **Implement proper error handling** for communication failures
5. **Consider bandwidth and timing requirements** for real-time control
6. **Separate computation from communication** where possible

## Next Steps

Now that you understand the core communication patterns in ROS 2, we'll explore how to use rclpy to create Python-based robot applications in the next section.