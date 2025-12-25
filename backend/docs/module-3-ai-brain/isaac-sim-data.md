---
sidebar_position: 2
title: "Isaac Sim Data: Synthetic Data Generation"
---

# Isaac Sim Data: Synthetic Data Generation

Synthetic data generation with Isaac Sim is a powerful technique for training AI models without requiring extensive real-world data collection. This approach allows you to generate diverse, labeled datasets that can improve the robustness and generalization of your AI models.

## What is Synthetic Data Generation?

Synthetic data generation is the process of creating artificial data that mimics real-world observations. In robotics, this typically involves:

- **Rendering synthetic images** with various lighting conditions, textures, and backgrounds
- **Generating sensor data** like LiDAR scans, depth maps, and IMU readings
- **Creating labeled datasets** for training machine learning models
- **Simulating edge cases** that are rare or dangerous to collect in real life

## Benefits of Synthetic Data

### Data Diversity
- **Infinite Variations**: Generate unlimited variations of scenes and objects
- **Controlled Conditions**: Precisely control lighting, weather, and environmental factors
- **Edge Case Coverage**: Create rare scenarios that are difficult to capture in real life

### Cost and Safety
- **Reduced Real-World Collection**: Minimize the need for expensive and time-consuming data collection
- **Safe Environment**: Generate data for dangerous scenarios without risk
- **Consistent Quality**: Ensure high-quality, properly labeled data

### Training Performance
- **Domain Randomization**: Improve model robustness by training on diverse synthetic data
- **Ground Truth Labels**: Perfect annotations for training perception models
- **Faster Iteration**: Rapidly generate new datasets for model improvement

## Isaac Sim for Synthetic Data

### Setting Up Synthetic Data Generation

```python
# Example: Isaac Sim synthetic data generation script
import omni
from omni.isaac.synthetic_data import *
from pxr import Gf
import numpy as np
import cv2

class SyntheticDataGenerator:
    def __init__(self):
        self.viewport_handle = None
        self.camera_prim_path = None
        self.frame_count = 0

    def setup_camera(self, camera_path):
        """Setup camera for synthetic data capture."""
        self.camera_prim_path = camera_path
        # Configure camera properties for data generation
        print(f"Camera setup for synthetic data: {camera_path}")

    def capture_rgb_data(self):
        """Capture RGB image data from the simulation."""
        # This would interface with Isaac Sim's rendering pipeline
        # In practice, you would use Isaac Sim's synthetic data extension
        rgb_data = self.get_render_product_data("rgb")
        return rgb_data

    def capture_segmentation_data(self):
        """Capture semantic segmentation data."""
        # Generate semantic segmentation masks
        seg_data = self.get_render_product_data("semantic_segmentation")
        return seg_data

    def capture_depth_data(self):
        """Capture depth data."""
        depth_data = self.get_render_product_data("depth")
        return depth_data

    def capture_bounding_boxes(self):
        """Generate 2D bounding box annotations."""
        # Extract bounding box information from the scene
        bbox_data = self.get_scene_annotations("bounding_box_2d_tight")
        return bbox_data

    def generate_dataset(self, num_samples=1000):
        """Generate a synthetic dataset with multiple modalities."""
        dataset = {
            'rgb_images': [],
            'depth_maps': [],
            'segmentation_masks': [],
            'bounding_boxes': [],
            'metadata': []
        }

        for i in range(num_samples):
            # Move camera or objects to create variation
            self.randomize_scene()

            # Capture all modalities
            rgb = self.capture_rgb_data()
            depth = self.capture_depth_data()
            seg = self.capture_segmentation_data()
            bboxes = self.capture_bounding_boxes()

            # Store data
            dataset['rgb_images'].append(rgb)
            dataset['depth_maps'].append(depth)
            dataset['segmentation_masks'].append(seg)
            dataset['bounding_boxes'].append(bboxes)

            # Store metadata
            metadata = {
                'frame_id': i,
                'timestamp': self.get_simulation_time(),
                'camera_pose': self.get_camera_pose(),
                'lighting_conditions': self.get_lighting_params()
            }
            dataset['metadata'].append(metadata)

            self.frame_count += 1

        return dataset

    def randomize_scene(self):
        """Randomize scene parameters for domain randomization."""
        # Randomize lighting
        self.randomize_lighting()

        # Randomize textures and materials
        self.randomize_materials()

        # Randomize object positions
        self.randomize_object_poses()

        # Randomize camera parameters
        self.randomize_camera_params()

    def randomize_lighting(self):
        """Randomize lighting conditions."""
        # Example: Randomize sun direction and intensity
        print("Randomizing lighting conditions")

    def randomize_materials(self):
        """Randomize materials and textures."""
        # Example: Apply random textures to objects
        print("Randomizing materials and textures")

    def randomize_object_poses(self):
        """Randomize object positions and orientations."""
        # Example: Move objects to random positions
        print("Randomizing object poses")

    def randomize_camera_params(self):
        """Randomize camera parameters."""
        # Example: Change camera intrinsics or pose
        print("Randomizing camera parameters")

# Example usage
if __name__ == "__main__":
    generator = SyntheticDataGenerator()
    generator.setup_camera("/World/Robot/Camera")

    # Generate a small dataset for demonstration
    dataset = generator.generate_dataset(num_samples=10)
    print(f"Generated dataset with {len(dataset['rgb_images'])} samples")
```

## Domain Randomization Techniques

Domain randomization is a key technique for improving the transferability of synthetic data to real-world applications:

```python
class DomainRandomizer:
    def __init__(self):
        self.lighting_params = {
            'intensity_range': (100, 1000),
            'color_temperature_range': (3000, 8000),
            'direction_variance': 45  # degrees
        }

        self.material_params = {
            'roughness_range': (0.1, 0.9),
            'metallic_range': (0.0, 1.0),
            'albedo_range': (0.1, 1.0)
        }

        self.environment_params = {
            'texture_scales': [(0.5, 2.0), (1.0, 1.0), (2.0, 0.5)],
            'background_types': ['outdoor', 'indoor', 'warehouse']
        }

    def randomize_lighting(self):
        """Apply random lighting conditions."""
        intensity = np.random.uniform(
            self.lighting_params['intensity_range'][0],
            self.lighting_params['intensity_range'][1]
        )

        color_temp = np.random.uniform(
            self.lighting_params['color_temperature_range'][0],
            self.lighting_params['color_temperature_range'][1]
        )

        direction_variance = np.random.uniform(
            -self.lighting_params['direction_variance'],
            self.lighting_params['direction_variance']
        )

        return {
            'intensity': intensity,
            'color_temperature': color_temp,
            'direction_variance': direction_variance
        }

    def randomize_materials(self):
        """Apply random material properties."""
        roughness = np.random.uniform(
            self.material_params['roughness_range'][0],
            self.material_params['roughness_range'][1]
        )

        metallic = np.random.uniform(
            self.material_params['metallic_range'][0],
            self.material_params['metallic_range'][1]
        )

        albedo = np.random.uniform(
            self.material_params['albedo_range'][0],
            self.material_params['albedo_range'][1]
        )

        return {
            'roughness': roughness,
            'metallic': metallic,
            'albedo': albedo
        }

    def randomize_environment(self):
        """Apply random environmental conditions."""
        texture_scale = self.environment_params['texture_scales'][
            np.random.randint(len(self.environment_params['texture_scales']))
        ]

        background_type = self.environment_params['background_types'][
            np.random.randint(len(self.environment_params['background_types']))
        ]

        return {
            'texture_scale': texture_scale,
            'background_type': background_type
        }
```

## Sensor Simulation in Isaac Sim

Isaac Sim provides realistic sensor simulation for various modalities:

### RGB Camera Simulation

```python
from omni.isaac.sensor import Camera
import carb

class RgbCameraSimulator:
    def __init__(self, prim_path, resolution=(640, 480)):
        self.prim_path = prim_path
        self.resolution = resolution
        self.camera = Camera(
            prim_path=prim_path,
            frequency=30,
            resolution=self.resolution
        )

        # Configure camera properties
        self.camera.set_focal_length(24.0)  # mm
        self.camera.set_horizontal_aperture(20.955)  # mm
        self.camera.set_vertical_aperture(15.29)  # mm
        self.camera.set_f_stop(2.8)
        self.camera.set_focus_distance(10.0)

    def capture_image(self):
        """Capture RGB image from simulation."""
        rgb_data = self.camera.get_rgb()
        return rgb_data

    def add_noise(self, image, noise_type="gaussian"):
        """Add realistic noise to the captured image."""
        if noise_type == "gaussian":
            noise = np.random.normal(0, 0.01, image.shape)
            noisy_image = np.clip(image + noise, 0, 1)
        elif noise_type == "poisson":
            # Poisson noise simulation
            noisy_image = np.random.poisson(image * 255) / 255.0
        else:
            noisy_image = image

        return noisy_image
```

### LiDAR Simulation

```python
from omni.isaac.sensor import RotatingLidarSensor
import numpy as np

class LidarSimulator:
    def __init__(self, prim_path,
                 horizontal_samples=720,
                 vertical_samples=1,
                 horizontal_fov=360.0,
                 vertical_fov=0.0,
                 min_range=0.1,
                 max_range=30.0):

        self.lidar = RotatingLidarSensor(
            prim_path=prim_path,
            translation=np.array([0, 0, 0.5]),
            frequency=10,
            horizontal_samples=horizontal_samples,
            vertical_samples=vertical_samples,
            horizontal_fov=horizontal_fov,
            vertical_fov=vertical_fov,
            min_range=min_range,
            max_range=max_range,
            rotation_frequency=10,
            enable_computed_fixtures=True
        )

    def get_point_cloud(self):
        """Get point cloud data from LiDAR simulation."""
        point_cloud = self.lidar.get_point_cloud()
        return point_cloud

    def get_laser_scan(self):
        """Get laser scan data (2D projection of LiDAR)."""
        scan_data = self.lidar.get_linear_depth_data()
        return scan_data
```

## Synthetic Data Pipeline

Here's a complete pipeline for generating synthetic data with Isaac Sim:

```python
import os
import json
import cv2
import numpy as np
from PIL import Image
import pickle

class SyntheticDataPipeline:
    def __init__(self, output_dir="synthetic_dataset"):
        self.output_dir = output_dir
        self.annotations_dir = os.path.join(output_dir, "annotations")
        self.images_dir = os.path.join(output_dir, "images")
        self.depth_dir = os.path.join(output_dir, "depth")
        self.seg_dir = os.path.join(output_dir, "segmentation")

        # Create directories
        os.makedirs(self.output_dir, exist_ok=True)
        os.makedirs(self.annotations_dir, exist_ok=True)
        os.makedirs(self.images_dir, exist_ok=True)
        os.makedirs(self.depth_dir, exist_ok=True)
        os.makedirs(self.seg_dir, exist_ok=True)

        self.domain_randomizer = DomainRandomizer()
        self.data_generator = SyntheticDataGenerator()

    def generate_sample(self, sample_id):
        """Generate a single synthetic data sample."""
        # Randomize the scene
        self.domain_randomizer.randomize_lighting()
        self.domain_randomizer.randomize_materials()
        self.domain_randomizer.randomize_environment()

        # Capture all modalities
        rgb_image = self.data_generator.capture_rgb_data()
        depth_map = self.data_generator.capture_depth_data()
        seg_mask = self.data_generator.capture_segmentation_data()
        bboxes = self.data_generator.capture_bounding_boxes()

        # Save data
        self.save_sample(sample_id, rgb_image, depth_map, seg_mask, bboxes)

        return {
            'sample_id': sample_id,
            'rgb_path': os.path.join(self.images_dir, f"{sample_id:06d}.png"),
            'depth_path': os.path.join(self.depth_dir, f"{sample_id:06d}.npy"),
            'seg_path': os.path.join(self.seg_dir, f"{sample_id:06d}.png"),
            'annotations': bboxes
        }

    def save_sample(self, sample_id, rgb_image, depth_map, seg_mask, bboxes):
        """Save a single sample with all modalities."""
        # Save RGB image
        rgb_path = os.path.join(self.images_dir, f"{sample_id:06d}.png")
        Image.fromarray((rgb_image * 255).astype(np.uint8)).save(rgb_path)

        # Save depth map
        depth_path = os.path.join(self.depth_dir, f"{sample_id:06d}.npy")
        np.save(depth_path, depth_map)

        # Save segmentation mask
        seg_path = os.path.join(self.seg_dir, f"{sample_id:06d}.png")
        Image.fromarray((seg_mask * 255).astype(np.uint8)).save(seg_path)

        # Save annotations
        annotations_path = os.path.join(self.annotations_dir, f"{sample_id:06d}.json")
        with open(annotations_path, 'w') as f:
            json.dump(bboxes, f)

    def generate_dataset(self, num_samples=1000, batch_size=10):
        """Generate a complete synthetic dataset."""
        dataset_info = {
            'num_samples': num_samples,
            'modalities': ['rgb', 'depth', 'segmentation'],
            'generation_parameters': {
                'domain_randomization': True,
                'lighting_range': self.domain_randomizer.lighting_params,
                'material_range': self.domain_randomizer.material_params
            },
            'samples': []
        }

        for i in range(0, num_samples, batch_size):
            batch_end = min(i + batch_size, num_samples)

            for j in range(i, batch_end):
                sample_info = self.generate_sample(j)
                dataset_info['samples'].append(sample_info)

                if j % 100 == 0:
                    print(f"Generated {j+1}/{num_samples} samples")

        # Save dataset info
        info_path = os.path.join(self.output_dir, "dataset_info.json")
        with open(info_path, 'w') as f:
            json.dump(dataset_info, f, indent=2)

        print(f"Dataset generation complete! {num_samples} samples saved to {self.output_dir}")
        return dataset_info

# Example usage
if __name__ == "__main__":
    pipeline = SyntheticDataPipeline(output_dir="isaac_sim_dataset")
    dataset_info = pipeline.generate_dataset(num_samples=500, batch_size=10)
```

## Training with Synthetic Data

Synthetic data can be used directly for training AI models:

```python
import torch
import torch.nn as nn
from torch.utils.data import Dataset, DataLoader
import torchvision.transforms as transforms

class SyntheticDataset(Dataset):
    def __init__(self, dataset_path, transform=None):
        self.dataset_path = dataset_path
        self.transform = transform

        # Load dataset info
        with open(os.path.join(dataset_path, "dataset_info.json"), 'r') as f:
            self.dataset_info = json.load(f)

        self.samples = self.dataset_info['samples']

    def __len__(self):
        return len(self.samples)

    def __getitem__(self, idx):
        sample = self.samples[idx]

        # Load RGB image
        rgb_path = sample['rgb_path']
        image = Image.open(rgb_path).convert('RGB')

        # Load depth map
        depth_path = sample['depth_path']
        depth = np.load(depth_path)

        # Load segmentation mask
        seg_path = sample['seg_path']
        segmentation = Image.open(seg_path).convert('L')

        if self.transform:
            image = self.transform(image)
            segmentation = self.transform(segmentation)

        return {
            'image': image,
            'depth': depth,
            'segmentation': segmentation,
            'annotations': sample['annotations']
        }

# Example training loop
def train_with_synthetic_data():
    transform = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406],
                           std=[0.229, 0.224, 0.225])
    ])

    dataset = SyntheticDataset("isaac_sim_dataset", transform=transform)
    dataloader = DataLoader(dataset, batch_size=32, shuffle=True)

    # Define a simple model for demonstration
    model = nn.Sequential(
        nn.Conv2d(3, 64, 3, padding=1),
        nn.ReLU(),
        nn.Conv2d(64, 128, 3, padding=1),
        nn.ReLU(),
        nn.AdaptiveAvgPool2d((1, 1)),
        nn.Flatten(),
        nn.Linear(128, 10)  # 10 classes for example
    )

    criterion = nn.CrossEntropyLoss()
    optimizer = torch.optim.Adam(model.parameters(), lr=0.001)

    model.train()
    for epoch in range(10):
        for batch_idx, batch in enumerate(dataloader):
            optimizer.zero_grad()

            outputs = model(batch['image'])
            loss = criterion(outputs, batch['annotations']['class_labels'])

            loss.backward()
            optimizer.step()

            if batch_idx % 100 == 0:
                print(f'Epoch {epoch}, Batch {batch_idx}, Loss: {loss.item():.4f}')
```

## Best Practices for Synthetic Data

1. **Domain Randomization**: Apply wide variations to improve real-world transfer
2. **Quality Control**: Ensure synthetic data matches real-world distributions
3. **Validation**: Test model performance on real data to validate synthetic training
4. **Gradual Transfer**: Start with simple synthetic data and gradually increase complexity
5. **Combination**: Use synthetic data to augment, not replace, real data when possible

## Next Steps

Now that you understand how to generate synthetic data with Isaac Sim, we'll explore how to use Isaac ROS for VSLAM and navigation in the next section.