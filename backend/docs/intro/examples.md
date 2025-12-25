---
sidebar_position: 5
title: "Introduction Examples"
---

# Introduction Examples

This page contains code examples and hands-on exercises for the foundational concepts covered in the introduction module.

## Example 1: Basic Robot State Representation

Here's a simple Python example that demonstrates how to represent a robot's state in a physical AI system:

```python
import numpy as np
from dataclasses import dataclass
from typing import Tuple

@dataclass
class RobotState:
    """Represents the state of a robot in the physical world."""
    position: Tuple[float, float, float]  # x, y, z coordinates
    orientation: Tuple[float, float, float, float]  # quaternion (w, x, y, z)
    velocity: Tuple[float, float, float]  # linear velocity
    angular_velocity: Tuple[float, float, float]  # angular velocity
    timestamp: float  # time in seconds

    def distance_to(self, other_position: Tuple[float, float, float]) -> float:
        """Calculate Euclidean distance to another position."""
        dx = self.position[0] - other_position[0]
        dy = self.position[1] - other_position[1]
        dz = self.position[2] - other_position[2]
        return np.sqrt(dx**2 + dy**2 + dz**2)

    def is_near(self, other_position: Tuple[float, float, float], threshold: float = 1.0) -> bool:
        """Check if the robot is near a given position."""
        return self.distance_to(other_position) < threshold

# Example usage
if __name__ == "__main__":
    # Create a robot state
    robot_state = RobotState(
        position=(1.0, 2.0, 0.0),
        orientation=(1.0, 0.0, 0.0, 0.0),  # no rotation
        velocity=(0.1, 0.0, 0.0),  # moving slightly in x direction
        angular_velocity=(0.0, 0.0, 0.0),  # not rotating
        timestamp=10.5
    )

    target_position = (2.0, 2.0, 0.0)
    print(f"Robot is near target: {robot_state.is_near(target_position, threshold=1.5)}")
    print(f"Distance to target: {robot_state.distance_to(target_position):.2f}m")
```

## Example 2: Sensor Data Processing

This example demonstrates how to process sensor data from a simulated robot:

```python
from typing import List, Dict
import numpy as np

class SensorDataProcessor:
    """Process sensor data from various robot sensors."""

    def __init__(self):
        self.sensor_history = {
            'lidar': [],
            'imu': [],
            'camera': []
        }

    def process_lidar_scan(self, scan_data: List[float], angle_min: float = -np.pi,
                          angle_max: float = np.pi, angle_increment: float = 0.01) -> Dict:
        """Process LiDAR scan data and extract features."""
        # Calculate distances and angles
        angles = np.arange(angle_min, angle_max, angle_increment)

        # Filter out invalid readings (0 or infinity)
        valid_indices = [i for i, dist in enumerate(scan_data) if 0 < dist < float('inf')]
        valid_distances = [scan_data[i] for i in valid_indices]
        valid_angles = [angles[i] for i in valid_indices]

        # Calculate some basic statistics
        if valid_distances:
            avg_distance = sum(valid_distances) / len(valid_distances)
            min_distance = min(valid_distances)
            max_distance = max(valid_distances)
        else:
            avg_distance = min_distance = max_distance = float('inf')

        # Detect obstacles within a certain range
        obstacle_threshold = 1.0  # meters
        obstacles = [
            (dist, angle)
            for dist, angle in zip(valid_distances, valid_angles)
            if dist < obstacle_threshold
        ]

        return {
            'avg_distance': avg_distance,
            'min_distance': min_distance,
            'max_distance': max_distance,
            'obstacles': obstacles,
            'num_obstacles': len(obstacles)
        }

    def process_imu_data(self, orientation: Dict, angular_velocity: Dict,
                        linear_acceleration: Dict) -> Dict:
        """Process IMU data and calculate derived values."""
        # Calculate magnitude of linear acceleration
        linear_accel_mag = np.sqrt(
            linear_acceleration['x']**2 +
            linear_acceleration['y']**2 +
            linear_acceleration['z']**2
        )

        # Check if robot is accelerating significantly
        is_moving = linear_accel_mag > 0.5  # threshold in m/s^2

        return {
            'linear_acceleration_magnitude': linear_accel_mag,
            'is_moving': is_moving,
            'orientation': orientation
        }

# Example usage
if __name__ == "__main__":
    processor = SensorDataProcessor()

    # Simulate LiDAR data (200 points covering 180 degrees)
    lidar_data = [2.0 + 0.1 * np.random.random() for _ in range(200)]  # Add some noise
    lidar_data[50] = 0.5  # Add an obstacle at index 50
    lidar_data[150] = 0.3  # Add another obstacle at index 150

    lidar_results = processor.process_lidar_scan(lidar_data)
    print(f"Average distance: {lidar_results['avg_distance']:.2f}m")
    print(f"Number of obstacles: {lidar_results['num_obstacles']}")

    # Simulate IMU data
    imu_data = processor.process_imu_data(
        orientation={'x': 0.0, 'y': 0.0, 'z': 0.1, 'w': 0.995},
        angular_velocity={'x': 0.01, 'y': 0.02, 'z': 0.005},
        linear_acceleration={'x': 0.1, 'y': 0.05, 'z': 9.81}  # gravity
    )
    print(f"Is robot moving: {imu_data['is_moving']}")
```

## Exercise: Create a Simple Robot Controller

Try implementing a simple controller that makes a robot move toward a target position:

```python
class SimpleRobotController:
    """A simple controller that moves a robot toward a target."""

    def __init__(self, linear_speed: float = 0.5, angular_speed: float = 0.5,
                 distance_threshold: float = 0.1):
        self.linear_speed = linear_speed
        self.angular_speed = angular_speed
        self.distance_threshold = distance_threshold

    def compute_control(self, current_state: RobotState, target_position: Tuple[float, float, float]) -> Dict:
        """Compute control commands to move toward the target."""
        # Calculate direction to target
        dx = target_position[0] - current_state.position[0]
        dy = target_position[1] - current_state.position[1]
        dz = target_position[2] - current_state.position[2]

        distance = np.sqrt(dx**2 + dy**2 + dz**2)

        if distance < self.distance_threshold:
            # We're close enough to the target
            return {
                'linear_velocity': 0.0,
                'angular_velocity': 0.0,
                'reached_target': True
            }

        # Calculate desired direction (normalized)
        direction_x = dx / distance
        direction_y = dy / distance
        direction_z = dz / distance

        # For simplicity, we'll just move linearly toward the target
        # In a real robot, you'd need to control orientation too
        return {
            'linear_velocity': min(self.linear_speed, distance),  # Don't overshoot
            'angular_velocity': 0.0,  # Simplified: no rotation control
            'reached_target': False
        }

# Try it out with the robot state from the first example
controller = SimpleRobotController()
control_output = controller.compute_control(robot_state, (3.0, 2.0, 0.0))
print(f"Control output: {control_output}")
```

These examples demonstrate fundamental concepts in physical AI:
- Representing robot state in 3D space
- Processing sensor data from various modalities
- Implementing simple control algorithms

Try modifying these examples to experiment with different parameters and behaviors!