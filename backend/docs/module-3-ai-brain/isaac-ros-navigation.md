---
sidebar_position: 3
title: "Isaac ROS Navigation: VSLAM and Navigation"
---

# Isaac ROS Navigation: VSLAM and Navigation

Isaac ROS provides GPU-accelerated perception and navigation capabilities that are essential for intelligent robot behavior. This guide covers Visual Simultaneous Localization and Mapping (VSLAM) and navigation using Isaac ROS packages.

## Understanding VSLAM

Visual Simultaneous Localization and Mapping (VSLAM) is a critical technology that allows robots to understand their position in the environment while simultaneously building a map of that environment using visual sensors.

### VSLAM Components
- **Visual Odometry**: Tracking camera motion using visual features
- **Mapping**: Creating a representation of the environment
- **Loop Closure**: Recognizing previously visited locations
- **Global Optimization**: Correcting drift over time

## Isaac ROS Perception Stack

Isaac ROS provides several GPU-accelerated perception packages:

### Stereo Dense Reconstruction
- **Package**: `isaac_ros_stereo_image_proc`
- **Function**: Generate depth maps from stereo cameras
- **GPU Acceleration**: CUDA-based stereo matching

### Visual Inertial Odometry (VIO)
- **Package**: `isaac_ros_visual_inertial_odometry`
- **Function**: Combine visual and IMU data for robust pose estimation
- **GPU Acceleration**: Feature detection and tracking on GPU

### AprilTag Detection
- **Package**: `isaac_ros_apriltag`
- **Function**: Detect fiducial markers for precise localization
- **GPU Acceleration**: Marker detection on GPU

## Setting Up Isaac ROS Navigation

### Installation and Dependencies

```bash
# Install Isaac ROS navigation packages
sudo apt update
sudo apt install ros-humble-isaac-ros-nav2 ros-humble-isaac-ros-stereo-image-proc ros-humble-isaac-ros-visual-inertial-odometry
```

### Launching Isaac ROS Components

```python
# launch/isaac_ros_navigation.launch.py
from launch import LaunchDescription
from launch.actions import DeclareLaunchArgument, IncludeLaunchDescription
from launch.launch_description_sources import PythonLaunchDescriptionSource
from launch.substitutions import LaunchConfiguration, PathJoinSubstitution
from launch_ros.actions import Node
from launch_ros.substitutions import FindPackageShare

def generate_launch_description():
    # Declare launch arguments
    use_sim_time = DeclareLaunchArgument(
        'use_sim_time',
        default_value='true',
        description='Use simulation clock if true'
    )

    map_file = DeclareLaunchArgument(
        'map',
        default_value='turtlebot3_world.yaml',
        description='Full path to map file to load'
    )

    return LaunchDescription([
        use_sim_time,
        map_file,

        # Isaac ROS stereo processing
        Node(
            package='isaac_ros_stereo_image_proc',
            executable='isaac_ros_stereo_image_proc',
            name='stereo_image_proc',
            parameters=[{
                'use_sim_time': LaunchConfiguration('use_sim_time'),
                'use_color': True,
                'use_system_default_qos': True
            }],
            remappings=[
                ('left/image_rect', '/camera/left/image_raw'),
                ('right/image_rect', '/camera/right/image_raw'),
                ('left/camera_info', '/camera/left/camera_info'),
                ('right/camera_info', '/camera/right/camera_info'),
            ]
        ),

        # Isaac ROS visual inertial odometry
        Node(
            package='isaac_ros_visual_inertial_odometry',
            executable='isaac_ros_visual_inertial_odometry',
            name='visual_inertial_odometry',
            parameters=[{
                'use_sim_time': LaunchConfiguration('use_sim_time'),
                'use_color': True,
                'publish_tf': True
            }],
            remappings=[
                ('stereo_image_rect', '/stereo_image_proc/rectified_stereo_image'),
                ('imu', '/imu/data'),
                ('visual_odometry', '/visual_odometry/odometry'),
            ]
        ),

        # Nav2 stack
        IncludeLaunchDescription(
            PythonLaunchDescriptionSource([
                PathJoinSubstitution([
                    FindPackageShare('nav2_bringup'),
                    'launch',
                    'navigation_launch.py'
                ])
            ]),
            launch_arguments={
                'use_sim_time': LaunchConfiguration('use_sim_time'),
                'params_file': PathJoinSubstitution([
                    FindPackageShare('your_robot_bringup'),
                    'config',
                    'nav2_params.yaml'
                ])
            }.items()
        )
    ])
```

## Isaac ROS VSLAM Implementation

### Visual Odometry Node

```python
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import Image, CameraInfo, Imu
from nav_msgs.msg import Odometry
from geometry_msgs.msg import PoseWithCovarianceStamped
from cv_bridge import CvBridge
import cv2
import numpy as np
from scipy.spatial.transform import Rotation as R

class IsaacROSVisualOdometry(Node):
    def __init__(self):
        super().__init__('isaac_ros_visual_odometry')

        # Create subscribers
        self.left_image_sub = self.create_subscription(
            Image,
            '/camera/left/image_raw',
            self.left_image_callback,
            10
        )

        self.right_image_sub = self.create_subscription(
            Image,
            '/camera/right/image_raw',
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
        self.odom_pub = self.create_publisher(
            Odometry,
            '/visual_odometry/odometry',
            10
        )

        self.pose_pub = self.create_publisher(
            PoseWithCovarianceStamped,
            '/visual_odometry/pose',
            10
        )

        # Initialize CV bridge
        self.bridge = CvBridge()

        # Feature tracking variables
        self.prev_left_img = None
        self.prev_right_img = None
        self.prev_features = None
        self.current_pose = np.eye(4)  # 4x4 transformation matrix
        self.current_velocity = np.zeros(6)  # [linear_x, linear_y, linear_z, angular_x, angular_y, angular_z]

        # Camera parameters (these should come from camera_info)
        self.fx = 554.256  # Focal length x
        self.fy = 554.256  # Focal length y
        self.cx = 320.5    # Principal point x
        self.cy = 240.5    # Principal point y
        self.baseline = 0.1  # Stereo baseline (meters)

        self.get_logger().info('Isaac ROS Visual Odometry node initialized')

    def left_image_callback(self, msg):
        """Process left camera image for visual odometry."""
        try:
            cv_image = self.bridge.imgmsg_to_cv2(msg, desired_encoding='passthrough')

            # Convert to grayscale if needed
            if len(cv_image.shape) == 3:
                gray = cv2.cvtColor(cv_image, cv2.COLOR_BGR2GRAY)
            else:
                gray = cv_image

            # Extract features using GPU-accelerated method (simulated here)
            current_features = self.extract_features_gpu(gray)

            if self.prev_features is not None:
                # Compute motion between previous and current frame
                transformation = self.compute_motion_gpu(
                    self.prev_features, current_features, gray
                )

                # Update pose
                self.current_pose = self.current_pose @ transformation

                # Publish odometry
                self.publish_odometry(msg.header.stamp)

            # Store current features for next iteration
            self.prev_features = current_features
            self.prev_left_img = gray

        except Exception as e:
            self.get_logger().error(f'Error processing left image: {e}')

    def right_image_callback(self, msg):
        """Process right camera image (for stereo depth)."""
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
        """Process IMU data to improve visual odometry."""
        # Extract IMU data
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

        # Use IMU data to improve pose estimation
        self.fuse_imu_data(linear_acc, angular_vel)

    def extract_features_gpu(self, image):
        """Extract features using GPU acceleration (simulated)."""
        # In Isaac ROS, this would use GPU-accelerated feature extraction
        # For simulation, we'll use OpenCV's goodFeaturesToTrack
        corners = cv2.goodFeaturesToTrack(
            image,
            maxCorners=1000,
            qualityLevel=0.01,
            minDistance=10,
            blockSize=3
        )

        if corners is not None:
            return corners.reshape(-1, 2)
        else:
            return np.array([])

    def compute_motion_gpu(self, prev_features, curr_features, curr_image):
        """Compute motion between frames using GPU acceleration (simulated)."""
        if len(prev_features) < 10 or len(curr_features) < 10:
            return np.eye(4)  # Return identity if insufficient features

        # Use Lucas-Kanade optical flow to track features
        prev_points = prev_features.astype(np.float32).reshape(-1, 1, 2)

        # Initialize current points array with same shape as previous
        curr_points = np.zeros_like(prev_points)
        status = np.zeros((len(prev_points), 1), dtype=np.uint8)
        error = np.zeros((len(prev_points), 1), dtype=np.float32)

        # Use OpenCV's calcOpticalFlowPyrLK (simulating GPU acceleration)
        cv2.calcOpticalFlowPyrLK(
            self.prev_left_img, curr_image,
            prev_points, curr_points,
            status, error,
            winSize=(21, 21),
            maxLevel=3,
            criteria=(cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 30, 0.01)
        )

        # Filter valid points
        valid_indices = np.where(status.ravel() == 1)[0]

        if len(valid_indices) < 10:
            return np.eye(4)

        prev_good = prev_points[valid_indices].reshape(-1, 2)
        curr_good = curr_points[valid_indices].reshape(-1, 2)

        # Compute essential matrix and decompose to get rotation and translation
        E, mask = cv2.findEssentialMat(
            curr_good, prev_good,
            focal=self.fx, pp=(self.cx, self.cy),
            method=cv2.RANSAC, prob=0.999, threshold=1.0
        )

        if E is not None:
            # Decompose essential matrix
            _, R, t, _ = cv2.recoverPose(E, curr_good, prev_good,
                                        focal=self.fx, pp=(self.cx, self.cy))

            # Create transformation matrix
            transformation = np.eye(4)
            transformation[:3, :3] = R
            transformation[:3, 3] = t.ravel()

            return transformation
        else:
            return np.eye(4)

    def fuse_imu_data(self, linear_acc, angular_vel):
        """Fuse IMU data with visual odometry."""
        # Implement sensor fusion algorithm (e.g., EKF or complementary filter)
        # This is a simplified version
        pass

    def publish_odometry(self, stamp):
        """Publish odometry message."""
        odom_msg = Odometry()
        odom_msg.header.stamp = stamp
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

        # Set velocities (simplified)
        odom_msg.twist.twist.linear.x = float(self.current_velocity[0])
        odom_msg.twist.twist.linear.y = float(self.current_velocity[1])
        odom_msg.twist.twist.linear.z = float(self.current_velocity[2])
        odom_msg.twist.twist.angular.x = float(self.current_velocity[3])
        odom_msg.twist.twist.angular.y = float(self.current_velocity[4])
        odom_msg.twist.twist.angular.z = float(self.current_velocity[5])

        self.odom_pub.publish(odom_msg)

def main(args=None):
    rclpy.init(args=args)
    vo_node = IsaacROSVisualOdometry()

    try:
        rclpy.spin(vo_node)
    except KeyboardInterrupt:
        pass
    finally:
        vo_node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Isaac ROS Navigation with Nav2

### Navigation Parameters Configuration

```yaml
# config/nav2_params.yaml
amcl:
  ros__parameters:
    use_sim_time: True
    alpha1: 0.2
    alpha2: 0.2
    alpha3: 0.2
    alpha4: 0.2
    alpha5: 0.2
    base_frame_id: "base_link"
    beam_skip_distance: 0.5
    beam_skip_error_threshold: 0.9
    beam_skip_threshold: 0.3
    do_beamskip: false
    global_frame_id: "map"
    lambda_short: 0.1
    laser_likelihood_max_dist: 2.0
    laser_max_range: 100.0
    laser_min_range: -1.0
    laser_model_type: "likelihood_field"
    max_beams: 60
    max_particles: 2000
    min_particles: 500
    odom_frame_id: "odom"
    pf_err: 0.05
    pf_z: 0.5
    recovery_alpha_fast: 0.0
    recovery_alpha_slow: 0.0
    resample_interval: 1
    robot_model_type: "nav2_amcl::DifferentialMotionModel"
    save_pose_rate: 0.5
    sigma_hit: 0.2
    tf_broadcast: true
    transform_tolerance: 1.0
    update_min_a: 0.2
    update_min_d: 0.25
    z_hit: 0.5
    z_max: 0.05
    z_rand: 0.5
    z_short: 0.05

bt_navigator:
  ros__parameters:
    use_sim_time: True
    global_frame: "map"
    robot_base_frame: "base_link"
    odom_topic: "/odom"
    bt_loop_duration: 10
    default_server_timeout: 20
    enable_groot_monitoring: True
    groot_zmq_publisher_port: 1666
    groot_zmq_server_port: 1667
    default_nav_through_poses_bt_xml: "nav2_bt_navigator/nav_through_poses_w_replanning_and_recovery.xml"
    default_nav_to_pose_bt_xml: "nav2_bt_navigator/nav_to_pose_w_replanning_and_recovery.xml"
    plugin_lib_names:
    - nav2_compute_path_to_pose_action_bt_node
    - nav2_compute_path_through_poses_action_bt_node
    - nav2_smooth_path_action_bt_node
    - nav2_follow_path_action_bt_node
    - nav2_spin_action_bt_node
    - nav2_wait_action_bt_node
    - nav2_assisted_teleop_action_bt_node
    - nav2_back_up_action_bt_node
    - nav2_drive_on_heading_bt_node
    - nav2_clear_costmap_service_bt_node
    - nav2_is_stuck_condition_bt_node
    - nav2_goal_reached_condition_bt_node
    - nav2_goal_updated_condition_bt_node
    - nav2_initial_pose_received_condition_bt_node
    - nav2_reinitialize_global_localization_service_bt_node
    - nav2_rate_controller_bt_node
    - nav2_distance_controller_bt_node
    - nav2_speed_controller_bt_node
    - nav2_truncate_path_action_bt_node
    - nav2_truncate_path_local_action_bt_node
    - nav2_goal_updater_node_bt_node
    - nav2_recovery_node_bt_node
    - nav2_pipeline_sequence_bt_node
    - nav2_round_robin_node_bt_node
    - nav2_transform_available_condition_bt_node
    - nav2_time_expired_condition_bt_node
    - nav2_path_expiring_timer_condition
    - nav2_distance_traveled_condition_bt_node
    - nav2_single_trigger_bt_node
    - nav2_is_battery_low_condition_bt_node
    - nav2_navigate_through_poses_action_bt_node
    - nav2_navigate_to_pose_action_bt_node
    - nav2_remove_passed_goals_action_bt_node
    - nav2_planner_selector_bt_node
    - nav2_controller_selector_bt_node
    - nav2_goal_checker_selector_bt_node
    - nav2_controller_cancel_bt_node
    - nav2_path_longer_on_approach_bt_node
    - nav2_wait_cancel_bt_node

controller_server:
  ros__parameters:
    use_sim_time: True
    controller_frequency: 20.0
    min_x_velocity_threshold: 0.001
    min_y_velocity_threshold: 0.001
    min_theta_velocity_threshold: 0.001
    progress_checker_plugin: "progress_checker"
    goal_checker_plugin: "goal_checker"
    controller_plugins: ["FollowPath"]

    # Progress checker parameters
    progress_checker:
      plugin: "nav2_controller::SimpleProgressChecker"
      required_movement_radius: 0.5
      movement_time_allowance: 10.0

    # Goal checker parameters
    goal_checker:
      plugin: "nav2_controller::SimpleGoalChecker"
      xy_goal_tolerance: 0.25
      yaw_goal_tolerance: 0.25
      stateful: True

    # Controller parameters
    FollowPath:
      plugin: "nav2_rotation_shim_controller::RotationShimController"
      primary_controller: "nav2_regulated_pure_pursuit_controller::RegulatedPurePursuitController"
      rotation_shim:
        plugin: "nav2_rotation_shim_controller::RotationShim"
        max_angular_velocity: 1.5
        target_linear_velocity: 0.5
        min_angular_velocity: 0.4
        velocity_deadband: 0.05

      # Pure pursuit controller parameters
      nav2_regulated_pure_pursuit_controller::RegulatedPurePursuitController:
        plugin: "nav2_regulated_pure_pursuit_controller::RegulatedPurePursuitController"
        desired_linear_vel: 0.5
        max_linear_accel: 2.5
        max_linear_decel: 5.0
        desired_angular_vel: 1.5
        max_angular_accel: 3.2
        min_turn_radius: 0.0
        max_lookahead_dist: 1.5
        min_lookahead_dist: 0.3
        lookahead_time: 1.5
        rotate_to_heading_angular_vel: 1.5
        use_rotate_to_heading: false
        rotate_to_heading_tolerance: 0.3
        regulated_linear_scaling_min_radius: 0.9
        regulated_linear_scaling_min_speed: 0.25
        use_cost_regulated_linear_velocity_scaling: true
        cost_scaling_dist: 0.6
        cost_scaling_gain: 1.0
        inflation_cost_scaling_factor: 3.0
        use_global_plan_overrides: true
        use_velocity_scaled_path_smoothing: true
        path_smoothing_lookahead_distance: 0.5
        path_smoother_num_points: 10
        path_smoother_gain: 0.1
        controller_frequency: 20.0

local_costmap:
  local_costmap:
    ros__parameters:
      update_frequency: 5.0
      publish_frequency: 2.0
      global_frame: "odom"
      robot_base_frame: "base_link"
      use_sim_time: True
      rolling_window: true
      width: 3
      height: 3
      resolution: 0.05
      robot_radius: 0.22
      plugins: ["voxel_layer", "inflation_layer"]
      inflation_layer:
        plugin: "nav2_costmap_2d::InflationLayer"
        cost_scaling_factor: 3.0
        inflation_radius: 0.55
      voxel_layer:
        plugin: "nav2_costmap_2d::VoxelLayer"
        enabled: True
        publish_voxel_map: True
        origin_z: 0.0
        z_resolution: 0.05
        z_voxels: 16
        max_obstacle_height: 2.0
        mark_threshold: 0
        observation_sources: scan
        scan:
          topic: /scan
          max_obstacle_height: 2.0
          clearing: True
          marking: True
          data_type: "LaserScan"
          raytrace_max_range: 3.0
          raytrace_min_range: 0.0
          obstacle_max_range: 2.5
          obstacle_min_range: 0.0
      always_send_full_costmap: True

global_costmap:
  global_costmap:
    ros__parameters:
      update_frequency: 1.0
      publish_frequency: 1.0
      global_frame: "map"
      robot_base_frame: "base_link"
      use_sim_time: True
      robot_radius: 0.22
      resolution: 0.05
      track_unknown_space: true
      plugins: ["static_layer", "obstacle_layer", "inflation_layer"]
      obstacle_layer:
        plugin: "nav2_costmap_2d::ObstacleLayer"
        enabled: True
        observation_sources: scan
        scan:
          topic: /scan
          max_obstacle_height: 2.0
          clearing: True
          marking: True
          data_type: "LaserScan"
          raytrace_max_range: 3.0
          raytrace_min_range: 0.0
          obstacle_max_range: 2.5
          obstacle_min_range: 0.0
      static_layer:
        plugin: "nav2_costmap_2d::StaticLayer"
        map_subscribe_transient_local: True
      inflation_layer:
        plugin: "nav2_costmap_2d::InflationLayer"
        cost_scaling_factor: 3.0
        inflation_radius: 0.55
      always_send_full_costmap: True

planner_server:
  ros__parameters:
    expected_planner_frequency: 20.0
    use_sim_time: True
    planner_plugins: ["GridBased"]
    GridBased:
      plugin: "nav2_navfn_planner::NavfnPlanner"
      tolerance: 0.5
      use_astar: false
      allow_unknown: true

smoother_server:
  ros__parameters:
    use_sim_time: True
    smoother_plugins: ["simple_smoother"]
    simple_smoother:
      plugin: "nav2_smoother::SimpleSmoother"
      tolerance: 1.0e-10
      max_its: 1000
      w_smooth: 0.3
      w_data: 0.2

behavior_server:
  ros__parameters:
    costmap_topic: "local_costmap/costmap_raw"
    footprint_topic: "local_costmap/published_footprint"
    cycle_frequency: 10.0
    behavior_plugins: ["spin", "backup", "wait"]
    spin:
      plugin: "nav2_behaviors::Spin"
      spin_dist: 1.57
    backup:
      plugin: "nav2_behaviors::BackUp"
      backup_dist: 0.15
      backup_speed: 0.025
    wait:
      plugin: "nav2_behaviors::Wait"
      wait_duration: 1.0

waypoint_follower:
  ros__parameters:
    loop_rate: 20
    stop_on_failure: false
    waypoint_task_executor_plugin: "wait_at_waypoint"
    wait_at_waypoint:
      plugin: "nav2_waypoint_follower::WaitAtWaypoint"
      enabled: true
      waypoint_pause_duration: 200
```

### Isaac ROS Navigation Node

```python
import rclpy
from rclpy.node import Node
from geometry_msgs.msg import PoseStamped
from nav2_msgs.action import NavigateToPose
from rclpy.action import ActionClient
from sensor_msgs.msg import LaserScan
from nav_msgs.msg import OccupancyGrid, Odometry
from tf2_ros import TransformException
from tf2_ros.buffer import Buffer
from tf2_ros.transform_listener import TransformListener
import numpy as np

class IsaacROSNavigation(Node):
    def __init__(self):
        super().__init__('isaac_ros_navigation')

        # Create action client for navigation
        self.nav_client = ActionClient(self, NavigateToPose, 'navigate_to_pose')

        # Create TF buffer and listener
        self.tf_buffer = Buffer()
        self.tf_listener = TransformListener(self.tf_buffer, self)

        # Create subscribers
        self.scan_sub = self.create_subscription(
            LaserScan,
            '/scan',
            self.scan_callback,
            10
        )

        self.odom_sub = self.create_subscription(
            Odometry,
            '/odom',
            self.odom_callback,
            10
        )

        # Navigation state
        self.current_pose = None
        self.is_navigating = False
        self.navigation_goal = None

        # Safety parameters
        self.safety_distance = 0.5  # meters
        self.min_obstacle_distance = 0.3  # meters

        self.get_logger().info('Isaac ROS Navigation node initialized')

    def scan_callback(self, msg):
        """Process laser scan data for obstacle detection."""
        # Check for obstacles in front of robot
        front_scan = msg.ranges[len(msg.ranges)//2 - 30 : len(msg.ranges)//2 + 30]
        min_distance = min([r for r in front_scan if not np.isnan(r)], default=float('inf'))

        if min_distance < self.safety_distance and self.is_navigating:
            self.get_logger().warn(f'Obstacle detected at {min_distance:.2f}m, stopping navigation')
            self.cancel_navigation()

    def odom_callback(self, msg):
        """Update current robot pose."""
        self.current_pose = [
            msg.pose.pose.position.x,
            msg.pose.pose.position.y,
            msg.pose.pose.position.z,
            msg.pose.pose.orientation.x,
            msg.pose.pose.orientation.y,
            msg.pose.pose.orientation.z,
            msg.pose.pose.orientation.w
        ]

    def send_goal_pose(self, x, y, z=0.0, quat_w=1.0, quat_x=0.0, quat_y=0.0, quat_z=0.0):
        """Send navigation goal to Nav2."""
        # Wait for action server
        if not self.nav_client.wait_for_server(timeout_sec=5.0):
            self.get_logger().error('Navigation action server not available')
            return

        # Create goal message
        goal_msg = NavigateToPose.Goal()
        goal_msg.pose.header.frame_id = 'map'
        goal_msg.pose.header.stamp = self.get_clock().now().to_msg()
        goal_msg.pose.pose.position.x = x
        goal_msg.pose.pose.position.y = y
        goal_msg.pose.pose.position.z = z
        goal_msg.pose.pose.orientation.w = quat_w
        goal_msg.pose.pose.orientation.x = quat_x
        goal_msg.pose.pose.orientation.y = quat_y
        goal_msg.pose.pose.orientation.z = quat_z

        # Send goal
        self.future = self.nav_client.send_goal_async(
            goal_msg,
            feedback_callback=self.feedback_callback
        )

        self.future.add_done_callback(self.goal_response_callback)
        self.is_navigating = True
        self.navigation_goal = [x, y]

        self.get_logger().info(f'Sent navigation goal: ({x}, {y})')

    def goal_response_callback(self, future):
        """Handle goal response."""
        goal_handle = future.result()
        if not goal_handle.accepted:
            self.get_logger().info('Goal rejected')
            self.is_navigating = False
            return

        self.get_logger().info('Goal accepted')
        self.get_result_future = goal_handle.get_result_async()
        self.get_result_future.add_done_callback(self.get_result_callback)

    def get_result_callback(self, future):
        """Handle navigation result."""
        result = future.result().result
        self.get_logger().info(f'Navigation result: {result}')
        self.is_navigating = False
        self.navigation_goal = None

    def feedback_callback(self, feedback_msg):
        """Handle navigation feedback."""
        feedback = feedback_msg.feedback
        # Log progress
        self.get_logger().debug(f'Navigation progress: {feedback}')

    def cancel_navigation(self):
        """Cancel current navigation goal."""
        if self.is_navigating:
            # In a real implementation, you would cancel the goal
            # This is a simplified version
            self.is_navigating = False
            self.get_logger().info('Navigation cancelled due to obstacle')

    def get_robot_pose(self):
        """Get current robot pose from TF."""
        try:
            now = rclpy.time.Time()
            trans = self.tf_buffer.lookup_transform(
                'map',
                'base_link',
                now,
                timeout=rclpy.duration.Duration(seconds=1.0)
            )
            return trans
        except TransformException as ex:
            self.get_logger().error(f'Could not transform: {ex}')
            return None

def main(args=None):
    rclpy.init(args=args)
    nav_node = IsaacROSNavigation()

    # Example: Send a navigation goal after a delay
    def send_example_goal():
        nav_node.send_goal_pose(5.0, 5.0)  # Navigate to (5, 5)

    # Send goal after 2 seconds
    timer = nav_node.create_timer(2.0, send_example_goal)
    timer.cancel()  # Cancel immediately, will be started manually if needed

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

## Isaac ROS Perception Integration

### Object Detection and Localization

```python
import rclpy
from rclpy.node import Node
from sensor_msgs.msg import Image, CameraInfo
from vision_msgs.msg import Detection2DArray, ObjectHypothesisWithPose
from geometry_msgs.msg import Point, Pose, PoseWithCovarianceStamped
from tf2_ros import TransformException
from tf2_ros.buffer import Buffer
from tf2_ros.transform_listener import TransformListener
from cv_bridge import CvBridge
import cv2
import numpy as np

class IsaacROSObjectDetection(Node):
    def __init__(self):
        super().__init__('isaac_ros_object_detection')

        # Create subscribers
        self.image_sub = self.create_subscription(
            Image,
            '/camera/image_raw',
            self.image_callback,
            10
        )

        self.camera_info_sub = self.create_subscription(
            CameraInfo,
            '/camera/camera_info',
            self.camera_info_callback,
            10
        )

        # Create publishers
        self.detections_pub = self.create_publisher(
            Detection2DArray,
            '/object_detections',
            10
        )

        self.object_poses_pub = self.create_publisher(
            PoseWithCovarianceStamped,
            '/object_poses',
            10
        )

        # Initialize CV bridge
        self.bridge = CvBridge()

        # Camera parameters
        self.camera_matrix = None
        self.dist_coeffs = None

        # Object detection model (simulated)
        self.object_detector = self.initialize_object_detector()

        # TF buffer and listener
        self.tf_buffer = Buffer()
        self.tf_listener = TransformListener(self.tf_buffer, self)

        self.get_logger().info('Isaac ROS Object Detection node initialized')

    def initialize_object_detector(self):
        """Initialize object detection model (simulated)."""
        # In Isaac ROS, this would be a GPU-accelerated model
        # For simulation, we'll return a placeholder
        return "GPU-Accelerated Object Detector"

    def camera_info_callback(self, msg):
        """Process camera info to get intrinsic parameters."""
        self.camera_matrix = np.array(msg.k).reshape(3, 3)
        self.dist_coeffs = np.array(msg.d)

    def image_callback(self, msg):
        """Process image for object detection."""
        try:
            cv_image = self.bridge.imgmsg_to_cv2(msg, desired_encoding='bgr8')

            # Perform object detection using Isaac ROS GPU acceleration (simulated)
            detections = self.detect_objects_gpu(cv_image)

            # Publish detections
            self.publish_detections(detections, msg.header)

        except Exception as e:
            self.get_logger().error(f'Error processing image: {e}')

    def detect_objects_gpu(self, image):
        """Perform object detection using GPU acceleration (simulated)."""
        # In Isaac ROS, this would use TensorRT or other GPU acceleration
        # For simulation, we'll use a simple color-based detection
        hsv = cv2.cvtColor(image, cv2.COLOR_BGR2HSV)

        # Define range for red color (example)
        lower_red = np.array([0, 50, 50])
        upper_red = np.array([10, 255, 255])
        mask1 = cv2.inRange(hsv, lower_red, upper_red)

        # Upper red range
        lower_red = np.array([170, 50, 50])
        upper_red = np.array([180, 255, 255])
        mask2 = cv2.inRange(hsv, lower_red, upper_red)

        mask = mask1 + mask2
        contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

        detections = []
        for contour in contours:
            area = cv2.contourArea(contour)
            if area > 1000:  # Minimum area threshold
                x, y, w, h = cv2.boundingRect(contour)
                detections.append({
                    'bbox': [x, y, w, h],
                    'class': 'red_object',
                    'confidence': 0.8
                })

        return detections

    def publish_detections(self, detections, header):
        """Publish object detections."""
        detections_msg = Detection2DArray()
        detections_msg.header = header

        for detection in detections:
            detection_msg = Detection2D()
            detection_msg.header = header

            # Set bounding box
            bbox = detection['bbox']
            detection_msg.bbox.center.x = bbox[0] + bbox[2] / 2
            detection_msg.bbox.center.y = bbox[1] + bbox[3] / 2
            detection_msg.bbox.size_x = bbox[2]
            detection_msg.bbox.size_y = bbox[3]

            # Set hypothesis
            hypothesis = ObjectHypothesisWithPose()
            hypothesis.hypothesis.class_id = detection['class']
            hypothesis.hypothesis.score = detection['confidence']

            detection_msg.results.append(hypothesis)
            detections_msg.detections.append(detection_msg)

        self.detections_pub.publish(detections_msg)

def main(args=None):
    rclpy.init(args=args)
    detection_node = IsaacROSObjectDetection()

    try:
        rclpy.spin(detection_node)
    except KeyboardInterrupt:
        pass
    finally:
        detection_node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Best Practices for Isaac ROS Navigation

### Performance Optimization
1. **GPU Utilization**: Ensure GPU resources are properly allocated
2. **Sensor Fusion**: Combine multiple sensor modalities for robustness
3. **Parameter Tuning**: Adjust navigation parameters for your specific robot
4. **Map Quality**: Use high-quality maps for better localization

### Safety Considerations
1. **Obstacle Avoidance**: Implement proper collision avoidance
2. **Emergency Stops**: Include emergency stop capabilities
3. **Sensor Validation**: Validate sensor data before use
4. **Localization Accuracy**: Monitor localization quality

## Troubleshooting Common Issues

### VSLAM Drift
- **Cause**: Accumulated errors in visual odometry
- **Solution**: Use IMU fusion and loop closure detection

### Navigation Failures
- **Cause**: Inadequate costmap configuration
- **Solution**: Adjust inflation and obstacle detection parameters

### Performance Issues
- **Cause**: Insufficient GPU resources
- **Solution**: Optimize sensor data rates and processing pipelines

## Next Steps

Now that you understand how to use Isaac ROS for VSLAM and navigation, we'll explore how to use Nav2 specifically for bipedal robot planning in the next section.