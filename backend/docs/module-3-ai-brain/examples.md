---
sidebar_position: 5
title: "AI Brain Examples: Isaac Sim, ROS Navigation, and Nav2"
---

# AI Brain Examples: Isaac Sim, ROS Navigation, and Nav2

This page contains practical code examples demonstrating the concepts in the AI brain module, specifically focusing on Isaac Sim, Isaac ROS, and Nav2 for humanoid robotics.

## Example 1: Isaac Sim Synthetic Data Generation

This example demonstrates how to use Isaac Sim for generating synthetic training data:

```python
import omni
from omni.isaac.synthetic_data import *
from omni.isaac.core import World
from omni.isaac.core.utils.stage import add_reference_to_stage
from omni.isaac.core.utils.carb import set_carb_setting
import numpy as np
import cv2
from PIL import Image
import os

class IsaacSimSyntheticDataGenerator:
    def __init__(self, output_dir="synthetic_data"):
        self.output_dir = output_dir
        self.world = World(stage_units_in_meters=1.0)

        # Create output directories
        os.makedirs(os.path.join(output_dir, "rgb"), exist_ok=True)
        os.makedirs(os.path.join(output_dir, "depth"), exist_ok=True)
        os.makedirs(os.path.join(output_dir, "segmentation"), exist_ok=True)

        # Load a simple scene
        add_reference_to_stage(
            usd_path="omniverse://localhost/NVIDIA/Assets/Isaac/4.2/Isaac/Environments/Simple_Room/simple_room.usd",
            prim_path="/World"
        )

        # Get the camera from the scene
        self.camera = self.world.scene.get_object("Camera")

        # Enable synthetic data collection
        self.enable_synthetic_data()

    def enable_synthetic_data(self):
        """Enable synthetic data collection for the camera."""
        # Enable RGB data
        self.camera.get_rgb_camera().get_sensor().add_rgb_data()

        # Enable depth data
        self.camera.get_rgb_camera().get_sensor().add_depth_data()

        # Enable segmentation data
        self.camera.get_rgb_camera().get_sensor().add_segmentation_data()

    def capture_data_batch(self, num_samples=100):
        """Capture a batch of synthetic data."""
        for i in range(num_samples):
            # Move the camera to a random position/orientation
            self.randomize_camera_pose()

            # Move objects in the scene randomly
            self.randomize_scene_objects()

            # Step the simulation
            self.world.step(render=True)

            # Capture all data modalities
            rgb_data = self.camera.get_rgb_camera().get_rgb_data()
            depth_data = self.camera.get_rgb_camera().get_depth_data()
            seg_data = self.camera.get_rgb_camera().get_segmentation_data()

            # Save the data
            self.save_sample(i, rgb_data, depth_data, seg_data)

            if i % 10 == 0:
                print(f"Captured {i+1}/{num_samples} samples")

    def randomize_camera_pose(self):
        """Randomize the camera position and orientation."""
        # Random position within bounds
        x = np.random.uniform(-2.0, 2.0)
        y = np.random.uniform(-2.0, 2.0)
        z = np.random.uniform(1.0, 3.0)

        # Random orientation
        roll = np.random.uniform(-0.2, 0.2)
        pitch = np.random.uniform(-0.5, 0.5)
        yaw = np.random.uniform(-np.pi, np.pi)

        # Set the camera pose
        self.camera.set_world_pose(position=np.array([x, y, z]),
                                  orientation=self.euler_to_quat(roll, pitch, yaw))

    def randomize_scene_objects(self):
        """Randomize positions and orientations of objects in the scene."""
        # Get all objects in the scene
        objects = self.world.scene.get_objects()

        for obj in objects:
            if hasattr(obj, 'set_world_pose'):
                # Skip camera and lights
                if 'Camera' in obj.name or 'Light' in obj.name:
                    continue

                # Random position
                pos = obj.get_world_pose()[0]  # current position
                new_pos = pos + np.random.uniform(-0.1, 0.1, size=3)

                # Random orientation
                orientation = obj.get_world_pose()[1]  # current orientation
                rand_rot = np.random.uniform(-0.1, 0.1, size=3)
                new_orientation = self.euler_to_quat(rand_rot[0], rand_rot[1], rand_rot[2])

                obj.set_world_pose(position=new_pos, orientation=new_orientation)

    def euler_to_quat(self, roll, pitch, yaw):
        """Convert Euler angles to quaternion."""
        cy = np.cos(yaw * 0.5)
        sy = np.sin(yaw * 0.5)
        cp = np.cos(pitch * 0.5)
        sp = np.sin(pitch * 0.5)
        cr = np.cos(roll * 0.5)
        sr = np.sin(roll * 0.5)

        w = cr * cp * cy + sr * sp * sy
        x = sr * cp * cy - cr * sp * sy
        y = cr * sp * cy + sr * cp * sy
        z = cr * cp * sy - sr * sp * cy

        return np.array([w, x, y, z])

    def save_sample(self, sample_id, rgb_data, depth_data, seg_data):
        """Save a synthetic data sample."""
        # Save RGB image
        rgb_path = os.path.join(self.output_dir, "rgb", f"rgb_{sample_id:06d}.png")
        rgb_img = Image.fromarray((rgb_data * 255).astype(np.uint8))
        rgb_img.save(rgb_path)

        # Save depth data
        depth_path = os.path.join(self.output_dir, "depth", f"depth_{sample_id:06d}.npy")
        np.save(depth_path, depth_data)

        # Save segmentation data
        seg_path = os.path.join(self.output_dir, "segmentation", f"seg_{sample_id:06d}.png")
        seg_img = Image.fromarray((seg_data * 255).astype(np.uint8))
        seg_img.save(seg_path)

def main():
    # Initialize Isaac Sim
    set_carb_setting("persistent/app/player/playOnStartup", False)

    # Create synthetic data generator
    generator = IsaacSimSyntheticDataGenerator(output_dir="isaac_sim_dataset")

    # Generate synthetic data
    generator.capture_data_batch(num_samples=500)

    print("Synthetic data generation completed!")

if __name__ == "__main__":
    main()
```

## Example 2: Isaac ROS Visual Inertial Odometry Node

This example demonstrates how to use Isaac ROS for visual-inertial odometry:

```python
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import Image, Imu
from nav_msgs.msg import Odometry
from geometry_msgs.msg import Point, Pose, PoseWithCovariance, TwistWithCovariance
from cv_bridge import CvBridge
import numpy as np
import cv2
from scipy.spatial.transform import Rotation as R
from tf2_ros import TransformBroadcaster
import tf_transformations

class IsaacROSVisualInertialOdometry(Node):
    def __init__(self):
        super().__init__('isaac_ros_visual_inertial_odometry')

        # Create subscribers
        self.left_image_sub = self.create_subscription(
            Image,
            '/camera/left/image_rect_color',
            self.left_image_callback,
            10
        )

        self.right_image_sub = self.create_subscription(
            Image,
            '/camera/right/image_rect_color',
            self.right_image_callback,
            10
        )

        self.imu_sub = self.create_subscription(
            Imu,
            '/imu/data',
            self.imu_callback,
            10
        )

        # Create publishers
        self.odom_pub = self.create_publisher(Odometry, '/visual_inertial_odom', 10)

        # Initialize TF broadcaster
        self.tf_broadcaster = TransformBroadcaster(self)

        # Initialize CV bridge
        self.bridge = CvBridge()

        # VIO parameters
        self.stereo_baseline = 0.1  # meters
        self.fx = 554.256  # focal length x
        self.fy = 554.256  # focal length y
        self.cx = 320.5    # principal point x
        self.cy = 240.5    # principal point y

        # State variables
        self.prev_left_img = None
        self.prev_right_img = None
        self.prev_features = None
        self.current_pose = np.eye(4)  # 4x4 transformation matrix
        self.prev_imu_data = None
        self.integration_time = self.get_clock().now()

        # Feature tracking
        self.feature_params = dict(
            maxCorners=1000,
            qualityLevel=0.01,
            minDistance=10,
            blockSize=3
        )

        self.lk_params = dict(
            winSize=(21, 21),
            maxLevel=3,
            criteria=(cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 30, 0.01)
        )

        self.get_logger().info('Isaac ROS Visual Inertial Odometry node initialized')

    def left_image_callback(self, msg):
        """Process left camera image for stereo visual odometry."""
        try:
            cv_image = self.bridge.imgmsg_to_cv2(msg, desired_encoding='passthrough')

            # Convert to grayscale
            if len(cv_image.shape) == 3:
                gray = cv2.cvtColor(cv_image, cv2.COLOR_BGR2GRAY)
            else:
                gray = cv_image

            # Extract features
            current_features = cv2.goodFeaturesToTrack(
                gray,
                **self.feature_params
            )

            if current_features is not None and self.prev_features is not None:
                # Track features using Lucas-Kanade optical flow
                prev_points = self.prev_features.reshape(-1, 1, 2).astype(np.float32)
                curr_points = current_features.reshape(-1, 1, 2).astype(np.float32)

                # Forward-backward error check
                curr_to_prev, status, error = cv2.calcOpticalFlowPyrLK(
                    self.prev_left_img, gray, curr_points, None, **self.lk_params
                )

                prev_to_curr, status_rev, error_rev = cv2.calcOpticalFlowPyrLK(
                    gray, self.prev_left_img, prev_points, None, **self.lk_params
                )

                # Calculate forward-backward error
                fb_error = np.linalg.norm(prev_points - prev_to_curr, axis=2).flatten()
                status = status.flatten() & (fb_error < 1.0)

                # Filter valid points
                valid_indices = np.where(status)[0]
                if len(valid_indices) >= 10:  # Need minimum features to proceed
                    prev_good = prev_points[valid_indices].reshape(-1, 2)
                    curr_good = curr_points[valid_indices].reshape(-1, 2)

                    # Compute essential matrix to get rotation and translation
                    E, mask = cv2.findEssentialMat(
                        curr_good, prev_good,
                        focal=self.fx, pp=(self.cx, self.cy),
                        method=cv2.RANSAC, prob=0.999, threshold=1.0
                    )

                    if E is not None:
                        # Recover pose from essential matrix
                        _, R, t, _ = cv2.recoverPose(E, curr_good, prev_good,
                                                    focal=self.fx, pp=(self.cx, self.cy))

                        # Create transformation matrix
                        transformation = np.eye(4)
                        transformation[:3, :3] = R
                        transformation[:3, 3] = t.flatten()

                        # Apply IMU-based correction if available
                        if self.prev_imu_data is not None:
                            transformation = self.apply_imu_correction(transformation)

                        # Update current pose
                        self.current_pose = self.current_pose @ transformation

                        # Publish odometry
                        self.publish_odometry(msg.header)

            # Update previous data
            self.prev_features = current_features
            self.prev_left_img = gray

        except Exception as e:
            self.get_logger().error(f'Error processing left image: {e}')

    def right_image_callback(self, msg):
        """Process right camera image for stereo depth."""
        try:
            cv_image = self.bridge.imgmsg_to_cv2(msg, desired_encoding='passthrough')

            if len(cv_image.shape) == 3:
                gray = cv2.cvtColor(cv_image, cv2.COLOR_BGR2GRAY)
            else:
                gray = cv_image

            self.prev_right_img = gray

        except Exception as e:
            self.get_logger().error(f'Error processing right image: {e}')

    def imu_callback(self, msg):
        """Process IMU data for VIO."""
        self.prev_imu_data = {
            'linear_acceleration': np.array([
                msg.linear_acceleration.x,
                msg.linear_acceleration.y,
                msg.linear_acceleration.z
            ]),
            'angular_velocity': np.array([
                msg.angular_velocity.x,
                msg.angular_velocity.y,
                msg.angular_velocity.z
            ]),
            'orientation': np.array([
                msg.orientation.x,
                msg.orientation.y,
                msg.orientation.z,
                msg.orientation.w
            ]),
            'timestamp': msg.header.stamp.sec + msg.header.stamp.nanosec * 1e-9
        }

    def apply_imu_correction(self, transformation):
        """Apply IMU-based corrections to visual odometry."""
        if self.prev_imu_data is None:
            return transformation

        # Get current time
        current_time = self.get_clock().now().nanoseconds * 1e-9
        dt = current_time - self.prev_imu_data['timestamp']

        if dt <= 0:
            return transformation

        # Integrate angular velocity for rotation correction
        angular_vel = self.prev_imu_data['angular_velocity']
        delta_angle = angular_vel * dt

        # Create rotation matrix from integrated angular velocity
        r = R.from_rotvec(delta_angle)
        imu_rotation = r.as_matrix()

        # Apply correction to the transformation
        corrected_transformation = transformation.copy()
        corrected_transformation[:3, :3] = imu_rotation @ transformation[:3, :3]

        return corrected_transformation

    def publish_odometry(self, header):
        """Publish odometry message with pose and twist."""
        odom_msg = Odometry()
        odom_msg.header = header
        odom_msg.header.frame_id = 'odom'
        odom_msg.child_frame_id = 'base_link'

        # Extract position and orientation from transformation matrix
        position = self.current_pose[:3, 3]
        rotation_matrix = self.current_pose[:3, :3]

        # Convert rotation matrix to quaternion
        r = R.from_matrix(rotation_matrix)
        quat = r.as_quat()  # [x, y, z, w]

        # Set position
        odom_msg.pose.pose.position.x = float(position[0])
        odom_msg.pose.pose.position.y = float(position[1])
        odom_msg.pose.pose.position.z = float(position[2])

        # Set orientation
        odom_msg.pose.pose.orientation.x = float(quat[0])
        odom_msg.pose.pose.orientation.y = float(quat[1])
        odom_msg.pose.pose.orientation.z = float(quat[2])
        odom_msg.pose.pose.orientation.w = float(quat[3])

        # Set covariance (simplified)
        # Pose covariance
        for i in range(6):
            odom_msg.pose.covariance[i*6 + i] = 0.1  # Diagonal elements

        # Twist covariance
        for i in range(6):
            odom_msg.twist.covariance[i*6 + i] = 0.1  # Diagonal elements

        # Publish odometry
        self.odom_pub.publish(odom_msg)

        # Broadcast transform
        self.broadcast_transform(header, position, quat)

    def broadcast_transform(self, header, position, quat):
        """Broadcast TF transform."""
        from geometry_msgs.msg import TransformStamped

        t = TransformStamped()
        t.header.stamp = header.stamp
        t.header.frame_id = 'odom'
        t.child_frame_id = 'base_link'

        t.transform.translation.x = float(position[0])
        t.transform.translation.y = float(position[1])
        t.transform.translation.z = float(position[2])

        t.transform.rotation.x = float(quat[0])
        t.transform.rotation.y = float(quat[1])
        t.transform.rotation.z = float(quat[2])
        t.transform.rotation.w = float(quat[3])

        self.tf_broadcaster.sendTransform(t)

def main(args=None):
    rclpy.init(args=args)
    vio_node = IsaacROSVisualInertialOdometry()

    try:
        rclpy.spin(vio_node)
    except KeyboardInterrupt:
        pass
    finally:
        vio_node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Example 3: Nav2 Bipedal Navigation with Custom Controllers

This example demonstrates how to configure Nav2 for bipedal navigation:

```python
import rclpy
from rclpy.node import Node
from nav2_msgs.action import NavigateToPose
from geometry_msgs.msg import PoseStamped
from rclpy.action import ActionClient
from std_msgs.msg import Bool
import time

class BipedalNavigationNode(Node):
    def __init__(self):
        super().__init__('bipedal_navigation_node')

        # Create action client for navigation
        self.nav_client = ActionClient(self, NavigateToPose, 'navigate_to_pose')

        # Create publishers for bipedal-specific commands
        self.footstep_pub = self.create_publisher(Bool, '/execute_footstep', 10)
        self.balance_pub = self.create_publisher(Bool, '/enable_balance_control', 10)

        # Bipedal navigation parameters
        self.step_size_limit = 0.3  # meters
        self.turn_radius_limit = 0.5  # meters
        self.max_speed = 0.2  # m/s

        # Footstep planning
        self.footstep_queue = []
        self.current_footstep_index = 0

        self.get_logger().info('Bipedal Navigation Node initialized')

    def navigate_to_pose(self, x, y, theta=0.0):
        """Navigate to a specific pose with bipedal constraints."""
        # Wait for action server
        if not self.nav_client.wait_for_server(timeout_sec=5.0):
            self.get_logger().error('Navigation action server not available')
            return False

        # Create goal message
        goal_msg = NavigateToPose.Goal()
        goal_msg.pose.header.frame_id = 'map'
        goal_msg.pose.header.stamp = self.get_clock().now().to_msg()
        goal_msg.pose.pose.position.x = float(x)
        goal_msg.pose.pose.position.y = float(y)
        goal_msg.pose.pose.position.z = 0.0

        # Convert theta to quaternion
        import math
        quat = self.euler_to_quaternion(0, 0, theta)
        goal_msg.pose.pose.orientation.x = quat[0]
        goal_msg.pose.pose.orientation.y = quat[1]
        goal_msg.pose.pose.orientation.z = quat[2]
        goal_msg.pose.pose.orientation.w = quat[3]

        # Send navigation goal
        self.future = self.nav_client.send_goal_async(
            goal_msg,
            feedback_callback=self.feedback_callback
        )

        self.future.add_done_callback(self.goal_response_callback)
        return True

    def goal_response_callback(self, future):
        """Handle goal response."""
        goal_handle = future.result()
        if not goal_handle.accepted:
            self.get_logger().info('Goal rejected')
            return

        self.get_logger().info('Goal accepted')
        self.get_result_future = goal_handle.get_result_async()
        self.get_result_future.add_done_callback(self.get_result_callback)

    def get_result_callback(self, future):
        """Handle navigation result."""
        result = future.result().result
        self.get_logger().info(f'Navigation result: {result}')

        # Disable balance control after navigation
        balance_msg = Bool()
        balance_msg.data = False
        self.balance_pub.publish(balance_msg)

    def feedback_callback(self, feedback_msg):
        """Handle navigation feedback."""
        feedback = feedback_msg.feedback
        self.get_logger().debug(f'Navigation feedback: {feedback}')

    def euler_to_quaternion(self, roll, pitch, yaw):
        """Convert Euler angles to quaternion."""
        import math
        cy = math.cos(yaw * 0.5)
        sy = math.sin(yaw * 0.5)
        cp = math.cos(pitch * 0.5)
        sp = math.sin(pitch * 0.5)
        cr = math.cos(roll * 0.5)
        sr = math.sin(roll * 0.5)

        w = cr * cp * cy + sr * sp * sy
        x = sr * cp * cy - cr * sp * sy
        y = cr * sp * cy + sr * cp * sy
        z = cr * cp * sy - sr * sp * cy

        return [x, y, z, w]

    def plan_footsteps(self, path):
        """Plan footstep sequence from navigation path."""
        footsteps = []

        if len(path) < 2:
            return footsteps

        # Simplified footstep planning - in practice, this would be more sophisticated
        for i in range(len(path) - 1):
            start_point = path[i]
            end_point = path[i + 1]

            # Calculate distance between consecutive points
            dist = ((end_point[0] - start_point[0])**2 +
                   (end_point[1] - start_point[1])**2)**0.5

            # Determine number of steps needed based on step size limit
            num_steps = max(1, int(dist / self.step_size_limit))

            for step in range(num_steps):
                t = step / num_steps
                step_x = start_point[0] + t * (end_point[0] - start_point[0])
                step_y = start_point[1] + t * (end_point[1] - start_point[1])

                # Alternate feet placement
                foot_offset = 0.1 if step % 2 == 0 else -0.1
                left_foot = [step_x, step_y + foot_offset, 0.0]
                right_foot = [step_x, step_y - foot_offset, 0.0]

                footsteps.append({
                    'left': left_foot,
                    'right': right_foot,
                    'step_number': len(footsteps)
                })

        return footsteps

def main(args=None):
    rclpy.init(args=args)
    nav_node = BipedalNavigationNode()

    # Example: Navigate to a specific pose after a delay
    def navigate_example():
        nav_node.get_logger().info('Starting navigation example...')
        nav_node.navigate_to_pose(5.0, 5.0, 0.0)  # Navigate to (5, 5) with 0 heading

    # Schedule navigation after 2 seconds
    timer = nav_node.create_timer(2.0, navigate_example)
    timer.cancel()  # Will be started manually if needed

    try:
        rclpy.spin(nav_node)
    except KeyboardInterrupt:
        pass
    finally:
        nav_node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Example 4: Isaac ROS Perception Pipeline

This example demonstrates how to set up a complete Isaac ROS perception pipeline:

```python
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import Image, CameraInfo, PointCloud2
from geometry_msgs.msg import PoseStamped
from vision_msgs.msg import Detection2DArray
from tf2_ros import TransformException
from tf2_ros.buffer import Buffer
from tf2_ros.transform_listener import TransformListener
from cv_bridge import CvBridge
import cv2
import numpy as np

class IsaacROSPerceptionPipeline(Node):
    def __init__(self):
        super().__init__('isaac_ros_perception_pipeline')

        # Create subscribers for Isaac ROS sensors
        self.rgb_sub = self.create_subscription(
            Image,
            '/camera/rgb/image_rect_color',
            self.rgb_callback,
            10
        )

        self.depth_sub = self.create_subscription(
            Image,
            '/camera/depth/image_rect_raw',
            self.depth_callback,
            10
        )

        self.camera_info_sub = self.create_subscription(
            CameraInfo,
            '/camera/rgb/camera_info',
            self.camera_info_callback,
            10
        )

        # Create publishers
        self.detection_pub = self.create_publisher(Detection2DArray, '/object_detections', 10)
        self.pointcloud_pub = self.create_publisher(PointCloud2, '/point_cloud', 10)

        # Initialize CV bridge
        self.bridge = CvBridge()

        # Camera parameters
        self.camera_matrix = None
        self.distortion_coeffs = None

        # Initialize Isaac ROS perception components
        self.initialize_perception_components()

        self.get_logger().info('Isaac ROS Perception Pipeline initialized')

    def initialize_perception_components(self):
        """Initialize Isaac ROS perception components."""
        # In a real Isaac ROS setup, this would initialize GPU-accelerated perception
        # For this example, we'll simulate the initialization
        self.get_logger().info('Initializing Isaac ROS perception components...')

        # Initialize object detection model (simulated)
        self.object_detector = "Isaac ROS GPU Object Detector"
        self.get_logger().info(f'Loaded: {self.object_detector}')

        # Initialize depth processing (simulated)
        self.depth_processor = "Isaac ROS Depth Processor"
        self.get_logger().info(f'Loaded: {self.depth_processor}')

    def camera_info_callback(self, msg):
        """Process camera calibration information."""
        self.camera_matrix = np.array(msg.k).reshape(3, 3)
        self.distortion_coeffs = np.array(msg.d)

    def rgb_callback(self, msg):
        """Process RGB image with Isaac ROS perception."""
        try:
            # Convert ROS image to OpenCV format
            cv_image = self.bridge.imgmsg_to_cv2(msg, desired_encoding='bgr8')

            # Perform object detection using Isaac ROS (simulated)
            detections = self.perform_object_detection(cv_image)

            # Publish detections
            self.publish_detections(detections, msg.header)

            # Process image for visualization
            processed_image = self.annotate_image_with_detections(cv_image, detections)

            # In a real setup, this would be published to a display topic
            self.get_logger().debug(f'Processed image with {len(detections)} detections')

        except Exception as e:
            self.get_logger().error(f'Error processing RGB image: {e}')

    def depth_callback(self, msg):
        """Process depth image with Isaac ROS."""
        try:
            # Convert depth image
            depth_image = self.bridge.imgmsg_to_cv2(msg, desired_encoding='32FC1')

            # Process depth data
            point_cloud = self.process_depth_to_pointcloud(depth_image)

            # Publish point cloud
            self.publish_pointcloud(point_cloud, msg.header)

            self.get_logger().debug(f'Processed depth image to point cloud')

        except Exception as e:
            self.get_logger().error(f'Error processing depth image: {e}')

    def perform_object_detection(self, image):
        """Perform object detection using Isaac ROS (simulated)."""
        # In Isaac ROS, this would use TensorRT for GPU acceleration
        # For simulation, we'll use a simple color-based detection
        hsv = cv2.cvtColor(image, cv2.COLOR_BGR2HSV)

        # Detect red objects (as an example)
        lower_red1 = np.array([0, 50, 50])
        upper_red1 = np.array([10, 255, 255])
        lower_red2 = np.array([170, 50, 50])
        upper_red2 = np.array([180, 255, 255])

        mask1 = cv2.inRange(hsv, lower_red1, upper_red1)
        mask2 = cv2.inRange(hsv, lower_red2, upper_red2)
        mask = mask1 + mask2

        # Find contours
        contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

        detections = []
        for contour in contours:
            area = cv2.contourArea(contour)
            if area > 500:  # Minimum area threshold
                x, y, w, h = cv2.boundingRect(contour)

                detection = {
                    'bbox': (x, y, w, h),
                    'class': 'red_object',
                    'confidence': 0.8,
                    'center': (x + w//2, y + h//2)
                }
                detections.append(detection)

        return detections

    def process_depth_to_pointcloud(self, depth_image):
        """Process depth image to point cloud."""
        if self.camera_matrix is None:
            return None

        height, width = depth_image.shape
        fx, fy = self.camera_matrix[0, 0], self.camera_matrix[1, 1]
        cx, cy = self.camera_matrix[0, 2], self.camera_matrix[1, 2]

        # Generate coordinate grids
        u_coords, v_coords = np.meshgrid(np.arange(width), np.arange(height))

        # Calculate 3D coordinates
        z = depth_image
        x = (u_coords - cx) * z / fx
        y = (v_coords - cy) * z / fy

        # Flatten and combine coordinates
        points = np.column_stack((x.flatten(), y.flatten(), z.flatten()))

        # Remove invalid points (where depth is 0 or invalid)
        valid_mask = (z.flatten() > 0) & (z.flatten() < 10)  # Filter out invalid depths
        valid_points = points[valid_mask]

        return valid_points

    def annotate_image_with_detections(self, image, detections):
        """Annotate image with detection results."""
        annotated_image = image.copy()

        for detection in detections:
            bbox = detection['bbox']
            x, y, w, h = bbox

            # Draw bounding box
            cv2.rectangle(annotated_image, (x, y), (x + w, y + h), (0, 255, 0), 2)

            # Draw label
            label = f"{detection['class']}: {detection['confidence']:.2f}"
            cv2.putText(annotated_image, label, (x, y - 10),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)

        return annotated_image

    def publish_detections(self, detections, header):
        """Publish object detections."""
        detections_msg = Detection2DArray()
        detections_msg.header = header

        for detection in detections:
            # Create detection message
            detection_msg = Detection2D()
            detection_msg.header = header

            # Set bounding box
            bbox = detection['bbox']
            detection_msg.bbox.center.x = bbox[0] + bbox[2] / 2
            detection_msg.bbox.center.y = bbox[1] + bbox[3] / 2
            detection_msg.bbox.size_x = bbox[2]
            detection_msg.bbox.size_y = bbox[3]

            # Set results
            from vision_msgs.msg import ObjectHypothesisWithPose
            hypothesis = ObjectHypothesisWithPose()
            hypothesis.hypothesis.class_id = detection['class']
            hypothesis.hypothesis.score = detection['confidence']
            detection_msg.results.append(hypothesis)

            detections_msg.detections.append(detection_msg)

        self.detection_pub.publish(detections_msg)

    def publish_pointcloud(self, points, header):
        """Publish point cloud data."""
        # In a real implementation, this would convert points to PointCloud2 format
        # For now, we'll just log the number of points
        if points is not None:
            self.get_logger().debug(f'Publishing point cloud with {len(points)} points')

def main(args=None):
    rclpy.init(args=args)
    perception_node = IsaacROSPerceptionPipeline()

    try:
        rclpy.spin(perception_node)
    except KeyboardInterrupt:
        pass
    finally:
        perception_node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Example 5: Complete Isaac ROS + Nav2 Integration

This example demonstrates how to integrate Isaac ROS perception with Nav2 navigation:

```python
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import Image, LaserScan
from geometry_msgs.msg import PoseStamped, Twist
from nav_msgs.msg import OccupancyGrid, Path
from std_msgs.msg import Bool
import numpy as np
import math

class IsaacROSNav2Integrator(Node):
    def __init__(self):
        super().__init__('isaac_ros_nav2_integrator')

        # Subscribers
        self.perception_sub = self.create_subscription(
            # This would be from your perception pipeline
            # For this example, we'll use a placeholder
            "Placeholder",
            '/object_detections',
            self.perception_callback,
            10
        )

        self.lidar_sub = self.create_subscription(
            LaserScan,
            '/scan',
            self.lidar_callback,
            10
        )

        # Publishers
        self.nav_cmd_pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.recovery_pub = self.create_publisher(Bool, '/recovery_behavior', 10)

        # Navigation state
        self.current_goal = None
        self.navigation_active = False
        self.obstacles_detected = []

        # Safety parameters
        self.safety_distance = 0.5  # meters
        self.recovery_threshold = 0.3  # meters

        self.get_logger().info('Isaac ROS + Nav2 Integrator initialized')

    def perception_callback(self, msg):
        """Process perception data for navigation."""
        # Extract obstacles from perception data
        obstacles = self.extract_obstacles_from_detections(msg)

        # Update obstacle list
        self.obstacles_detected = obstacles

        # Check if current path is still valid
        if self.navigation_active:
            self.check_path_validity()

    def lidar_callback(self, msg):
        """Process LiDAR data for immediate obstacle avoidance."""
        # Process LiDAR data to detect immediate obstacles
        immediate_obstacles = self.process_lidar_data(msg)

        # If immediate obstacle detected, trigger emergency stop
        if immediate_obstacles and self.navigation_active:
            self.emergency_stop()

    def extract_obstacles_from_detections(self, detections_msg):
        """Extract obstacle positions from perception detections."""
        obstacles = []

        # In a real implementation, this would extract 3D positions
        # from the detections using depth information
        for detection in detections_msg.detections:
            # Convert 2D detection to 3D position (simplified)
            # This would use depth data and camera parameters in practice
            obstacle_pos = self.convert_detection_to_3d(detection)
            obstacles.append(obstacle_pos)

        return obstacles

    def process_lidar_data(self, scan_msg):
        """Process LiDAR data for immediate obstacle detection."""
        # Find minimum distance in front of robot
        front_range = len(scan_msg.ranges) // 2
        front_half = scan_msg.ranges[front_range - 30:front_range + 30]

        # Filter out invalid ranges
        valid_ranges = [r for r in front_half if not (math.isnan(r) or math.isinf(r))]

        if valid_ranges:
            min_distance = min(valid_ranges)
            return min_distance < self.safety_distance
        else:
            return False

    def convert_detection_to_3d(self, detection):
        """Convert 2D detection to 3D world coordinates."""
        # This would use depth information and camera parameters
        # For simulation, we'll return a placeholder
        return [0.0, 0.0, 0.0]

    def check_path_validity(self):
        """Check if current navigation path is still valid."""
        if not self.current_goal:
            return

        # Check if any detected obstacles block the current path
        path_blocked = self.is_path_blocked()

        if path_blocked:
            self.get_logger().warn('Current path is blocked, replanning...')
            self.trigger_replanning()

    def is_path_blocked(self):
        """Check if current path is blocked by obstacles."""
        # In a real implementation, this would check the current global/local path
        # against the detected obstacles
        return len(self.obstacles_detected) > 0

    def trigger_replanning(self):
        """Trigger navigation replanning."""
        # In a real implementation, this would send a command to Nav2
        # to replan the path
        self.get_logger().info('Triggering navigation replanning...')

        # For simulation, we'll just log the event
        # In practice, you would cancel the current goal and send a new one

    def emergency_stop(self):
        """Stop navigation immediately."""
        self.get_logger().warn('Immediate obstacle detected, stopping navigation!')

        # Send stop command
        stop_cmd = Twist()
        stop_cmd.linear.x = 0.0
        stop_cmd.angular.z = 0.0
        self.nav_cmd_pub.publish(stop_cmd)

        # Disable navigation
        self.navigation_active = False

    def execute_recovery_behavior(self):
        """Execute recovery behavior when stuck."""
        self.get_logger().info('Executing recovery behavior...')

        # Trigger recovery behavior
        recovery_msg = Bool()
        recovery_msg.data = True
        self.recovery_pub.publish(recovery_msg)

def main(args=None):
    rclpy.init(args=args)
    integrator = IsaacROSNav2Integrator()

    try:
        rclpy.spin(integrator)
    except KeyboardInterrupt:
        pass
    finally:
        integrator.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Exercise: Create a Custom Bipedal Navigation Controller

Try creating a custom controller that integrates Isaac ROS perception with bipedal navigation:

```python
class CustomBipedalController(Node):
    def __init__(self):
        super().__init__('custom_bipedal_controller')

        # TODO: Create subscribers for Isaac ROS perception data
        # TODO: Create publishers for bipedal navigation commands
        # TODO: Implement custom control logic
        # TODO: Add safety checks and recovery behaviors

        self.get_logger().info('Custom Bipedal Controller initialized')

# Try implementing this controller based on the examples above
```

These examples demonstrate how to use Isaac Sim for synthetic data generation, Isaac ROS for perception and navigation, and Nav2 for bipedal planning. Each example shows practical implementations of the concepts covered in the AI brain module, providing a foundation for building sophisticated humanoid robot navigation systems.