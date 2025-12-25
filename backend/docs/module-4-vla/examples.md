---
sidebar_position: 5
title: "VLA Examples: Voice-to-Action, LLM Planning, and Capstone Projects"
---

# VLA Examples: Voice-to-Action, LLM Planning, and Capstone Projects

This page contains practical code examples demonstrating the Vision-Language-Action (VLA) concepts covered in the module, specifically focusing on voice-to-action conversion, LLM-based planning, and capstone project implementations.

## Example 1: Complete Whisper Integration for Robotics

This example demonstrates how to integrate OpenAI Whisper with ROS for real-time speech recognition:

```python
#!/usr/bin/env python3

import rospy
import whisper
import numpy as np
from std_msgs.msg import String
from audio_common_msgs.msg import AudioData
from geometry_msgs.msg import Twist
import pyaudio
import threading
import queue
import time
import json

class WhisperROSIntegration:
    def __init__(self):
        rospy.init_node('whisper_ros_integration')

        # Initialize Whisper model
        rospy.loginfo('Loading Whisper model...')
        self.model = whisper.load_model("base")  # Use "tiny" for faster inference on limited hardware
        rospy.loginfo('Whisper model loaded.')

        # Audio parameters
        self.rate = 16000
        self.channels = 1
        self.format = pyaudio.paInt16
        self.chunk_size = 1024

        # Initialize PyAudio
        self.pyaudio_instance = pyaudio.PyAudio()

        # ROS publishers
        self.command_pub = rospy.Publisher('/robot_command', String, queue_size=10)
        self.status_pub = rospy.Publisher('/voice_recognition_status', String, queue_size=10)

        # Audio processing
        self.audio_queue = queue.Queue()
        self.transcription_queue = queue.Queue()
        self.listening = True

        # Start audio stream
        self.stream = self.pyaudio_instance.open(
            format=self.format,
            channels=self.channels,
            rate=self.rate,
            input=True,
            frames_per_buffer=self.chunk_size,
            stream_callback=self.audio_callback
        )

        # Start processing threads
        self.processing_thread = threading.Thread(target=self.process_audio_stream)
        self.processing_thread.daemon = True
        self.processing_thread.start()

        self.transcription_thread = threading.Thread(target=self.transcribe_audio_stream)
        self.transcription_thread.daemon = True
        self.transcription_thread.start()

        # Buffer for accumulating audio
        self.audio_buffer = []
        self.buffer_duration = 2.0  # Process every 2 seconds of audio

        rospy.loginfo('Whisper-ROS Integration initialized')

    def audio_callback(self, in_data, frame_count, time_info, status):
        """Audio input callback."""
        self.audio_queue.put(in_data)
        return (None, pyaudio.paContinue)

    def process_audio_stream(self):
        """Process audio stream and accumulate for transcription."""
        while self.listening:
            try:
                # Get audio chunk
                chunk = self.audio_queue.get(timeout=0.1)

                # Convert to numpy array
                audio_data = np.frombuffer(chunk, dtype=np.int16)
                audio_float = audio_data.astype(np.float32) / 32768.0

                # Add to buffer
                self.audio_buffer.extend(audio_float)

                # Process when buffer reaches target duration
                if len(self.audio_buffer) >= int(self.rate * self.buffer_duration):
                    # Put buffer in transcription queue
                    buffer_copy = self.audio_buffer.copy()
                    self.transcription_queue.put(buffer_copy)

                    # Clear buffer for next segment
                    self.audio_buffer = []

            except queue.Empty:
                continue
            except Exception as e:
                rospy.logerr(f'Error in audio processing: {e}')

    def transcribe_audio_stream(self):
        """Transcribe audio segments using Whisper."""
        while self.listening:
            try:
                # Get audio buffer to transcribe
                audio_buffer = self.transcription_queue.get(timeout=0.1)

                if len(audio_buffer) == 0:
                    continue

                # Convert to numpy array
                audio_array = np.array(audio_buffer)

                # Transcribe using Whisper
                result = self.model.transcribe(audio_array, fp16=False)  # fp16=False for CPU
                text = result['text'].strip()

                if text:
                    rospy.loginfo(f'Transcribed: {text}')

                    # Update status
                    status_msg = String()
                    status_msg.data = f'Transcribed: {text}'
                    self.status_pub.publish(status_msg)

                    # Process the command
                    self.process_command(text)

            except queue.Empty:
                continue
            except Exception as e:
                rospy.logerr(f'Whisper transcription error: {e}')

    def process_command(self, text):
        """Process recognized text and map to robot commands."""
        # Convert to lowercase for easier processing
        text_lower = text.lower()

        # Simple command mapping - in practice, use more sophisticated NLP
        if any(word in text_lower for word in ['move forward', 'go forward', 'forward']):
            command = 'MOVE_FORWARD'
        elif any(word in text_lower for word in ['move backward', 'go backward', 'backward']):
            command = 'MOVE_BACKWARD'
        elif any(word in text_lower for word in ['turn left', 'left turn']):
            command = 'TURN_LEFT'
        elif any(word in text_lower for word in ['turn right', 'right turn']):
            command = 'TURN_RIGHT'
        elif 'stop' in text_lower:
            command = 'STOP'
        elif any(word in text_lower for word in ['go to', 'move to']):
            # Extract destination from command
            command = self.extract_navigation_command(text_lower)
        elif any(word in text_lower for word in ['pick up', 'grasp', 'take']):
            command = self.extract_grasp_command(text_lower)
        else:
            command = f'UNKNOWN_COMMAND: {text}'

        # Publish the command
        command_msg = String()
        command_msg.data = command
        self.command_pub.publish(command_msg)

        rospy.loginfo(f'Command mapped: {command}')

    def extract_navigation_command(self, text):
        """Extract navigation command from text."""
        # Simple extraction - in practice, use NLP
        if 'kitchen' in text:
            return 'NAVIGATE_TO_KITCHEN'
        elif 'bedroom' in text:
            return 'NAVIGATE_TO_BEDROOM'
        elif 'living room' in text:
            return 'NAVIGATE_TO_LIVING_ROOM'
        elif 'office' in text:
            return 'NAVIGATE_TO_OFFICE'
        else:
            return f'NAVIGATE_TO_UNKNOWN_LOCATION: {text}'

    def extract_grasp_command(self, text):
        """Extract grasp command from text."""
        # Simple extraction - in practice, use NLP
        if 'cup' in text:
            return 'GRASP_CUP'
        elif 'book' in text:
            return 'GRASP_BOOK'
        elif 'ball' in text:
            return 'GRASP_BALL'
        else:
            return f'GRASP_UNKNOWN_OBJECT: {text}'

    def shutdown(self):
        """Clean shutdown of audio processing."""
        self.listening = False

        # Stop and close audio stream
        if self.stream:
            self.stream.stop_stream()
            self.stream.close()

        # Terminate PyAudio
        if self.pyaudio_instance:
            self.pyaudio_instance.terminate()

def main():
    integration = WhisperROSIntegration()

    try:
        rospy.spin()
    except KeyboardInterrupt:
        rospy.loginfo('Shutting down Whisper-ROS integration...')
        integration.shutdown()

if __name__ == '__main__':
    main()
```

## Example 2: LLM Integration for Task Planning

This example demonstrates how to integrate Large Language Models for task planning:

```python
#!/usr/bin/env python3

import rospy
import openai
import json
from std_msgs.msg import String
from geometry_msgs.msg import Pose
from move_base_msgs.msg import MoveBaseAction, MoveBaseGoal
import actionlib
import threading
import time

class LLMBasedPlanner:
    def __init__(self):
        rospy.init_node('llm_based_planner')

        # Initialize OpenAI API key
        openai.api_key = rospy.get_param('~openai_api_key', '')
        self.model_name = rospy.get_param('~model_name', 'gpt-3.5-turbo')

        if not openai.api_key:
            rospy.logwarn('OpenAI API key not provided. Using mock responses.')

        # Publishers and subscribers
        self.voice_command_sub = rospy.Subscriber('/voice_command', String, self.voice_command_callback)
        self.text_command_sub = rospy.Subscriber('/text_command', String, self.text_command_callback)
        self.plan_pub = rospy.Publisher('/generated_plan', String, queue_size=10)
        self.status_pub = rospy.Publisher('/planning_status', String, queue_size=10)

        # Action client for navigation
        self.move_base_client = actionlib.SimpleActionClient('move_base', MoveBaseAction)
        rospy.loginfo('Waiting for move_base server...')
        self.move_base_client.wait_for_server()
        rospy.loginfo('Move base server ready.')

        # Robot state
        self.current_pose = None
        self.robot_pose_sub = rospy.Subscriber('/robot_pose', Pose, self.pose_callback)

        # Environment context
        self.environment_context = {
            'kitchen': {'x': 1.0, 'y': 1.0, 'accessible': True},
            'bedroom': {'x': 2.0, 'y': -1.0, 'accessible': True},
            'living_room': {'x': -1.0, 'y': 0.0, 'accessible': True},
            'office': {'x': 0.0, 'y': 2.0, 'accessible': True},
            'detected_objects': []
        }

        # Threading for non-blocking planning
        self.planning_queue = queue.Queue()
        self.planning_thread = threading.Thread(target=self.planning_worker)
        self.planning_thread.daemon = True
        self.planning_thread.start()

        rospy.loginfo('LLM-Based Planner initialized')

    def pose_callback(self, msg):
        """Update robot pose."""
        self.current_pose = msg

    def voice_command_callback(self, msg):
        """Process voice command."""
        rospy.loginfo(f'Received voice command: {msg.data}')
        self.plan_for_command(msg.data)

    def text_command_callback(self, msg):
        """Process text command."""
        rospy.loginfo(f'Received text command: {msg.data}')
        self.plan_for_command(msg.data)

    def plan_for_command(self, command):
        """Plan for a command using LLM."""
        # Add to planning queue for non-blocking processing
        self.planning_queue.put(command)

    def planning_worker(self):
        """Worker thread for LLM planning."""
        while not rospy.is_shutdown():
            try:
                # Get command from queue
                command = self.planning_queue.get(timeout=1.0)

                # Plan using LLM
                plan = self.generate_plan_with_llm(command)

                if plan:
                    # Publish the plan
                    plan_msg = String()
                    plan_msg.data = json.dumps(plan)
                    self.plan_pub.publish(plan_msg)

                    rospy.loginfo(f'Published plan for command: {command[:50]}...')
                else:
                    rospy.logwarn(f'Could not generate plan for command: {command}')

            except queue.Empty:
                continue
            except Exception as e:
                rospy.logerr(f'Error in planning worker: {e}')

    def generate_plan_with_llm(self, command):
        """Generate plan using Large Language Model."""
        try:
            # Gather current context
            context = self.get_current_context()

            # Create system prompt with context
            system_prompt = f"""
            You are an expert robot task planner. Your job is to convert natural language commands
            into detailed action sequences for a humanoid robot. Consider the current context.

            Current Context:
            - Robot Position: ({context['robot_x']:.2f}, {context['robot_y']:.2f})
            - Available Locations: {list(self.environment_context.keys())}
            - Known Objects: {context['known_objects']}
            - Robot Capabilities: {{
                'navigation': true,
                'manipulation': true,
                'grasping': true,
                'speech': true
            }}

            Available Actions:
            - 'navigate_to': {{'location': string, 'x': float, 'y': float, 'theta': float}}
            - 'detect_object': {{'object_type': string, 'search_area': string}}
            - 'grasp_object': {{'object_id': string, 'location': string}}
            - 'place_object': {{'location': string}}
            - 'speak': {{'text': string}}
            - 'wait': {{'duration': float}}
            - 'check_condition': {{'condition': string, 'actions': [dict]}}

            Respond only with valid JSON containing an array of actions.
            """

            # Create user prompt
            user_prompt = f"""
            Natural Language Command: "{command}"

            Generate a detailed action plan that achieves the user's goal.
            Include error handling and recovery steps where appropriate.
            """

            # Call OpenAI API
            response = openai.ChatCompletion.create(
                model=self.model_name,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                max_tokens=1000,
                temperature=0.3
            )

            # Extract the response
            plan_text = response.choices[0].message.content.strip()

            # Extract JSON from response
            plan_json = self.extract_json_from_response(plan_text)

            return plan_json

        except Exception as e:
            rospy.logerr(f'Error in LLM planning: {e}')
            return None

    def get_current_context(self):
        """Get current robot context."""
        robot_x, robot_y = 0.0, 0.0
        if self.current_pose:
            robot_x = self.current_pose.position.x
            robot_y = self.current_pose.position.y

        known_objects = [obj for obj in self.environment_context.get('detected_objects', [])]

        return {
            'robot_x': robot_x,
            'robot_y': robot_y,
            'known_objects': known_objects
        }

    def extract_json_from_response(self, response_text):
        """Extract JSON from LLM response."""
        try:
            # Look for JSON between code blocks
            if '```json' in response_text:
                start = response_text.find('```json') + 7
                end = response_text.find('```', start)
                json_str = response_text[start:end].strip()
            elif '```' in response_text:
                start = response_text.find('```') + 3
                end = response_text.find('```', start)
                json_str = response_text[start:end].strip()
            else:
                # Try to find JSON array directly
                import re
                json_match = re.search(r'\[(?:\{[^{}]*\}(?:,\s*\{[^{}]*\})*)?\]', response_text)
                if json_match:
                    json_str = json_match.group()
                else:
                    json_str = response_text

            return json.loads(json_str)
        except json.JSONDecodeError as e:
            rospy.logerr(f'Could not decode JSON from response: {e}')
            rospy.logdebug(f'Response text: {response_text}')
            return None

def main():
    planner = LLMBasedPlanner()
    rospy.spin()

if __name__ == '__main__':
    main()
```

## Example 3: Complete Capstone System Integration

This example shows how to integrate all components into a complete VLA system:

```python
#!/usr/bin/env python3

import rospy
import threading
import queue
import json
from std_msgs.msg import String, Bool
from geometry_msgs.msg import Twist, Pose
from sensor_msgs.msg import Image, PointCloud2
from move_base_msgs.msg import MoveBaseAction, MoveBaseGoal
import actionlib

class VLACapstoneSystem:
    def __init__(self):
        rospy.init_node('vla_capstone_system')

        # Publishers
        self.status_pub = rospy.Publisher('/vla_system_status', String, queue_size=10)
        self.feedback_pub = rospy.Publisher('/vla_execution_feedback', String, queue_size=10)
        self.cmd_vel_pub = rospy.Publisher('/cmd_vel', Twist, queue_size=10)

        # Subscribers
        self.voice_command_sub = rospy.Subscriber('/voice_command', String, self.voice_command_callback)
        self.plan_sub = rospy.Subscriber('/generated_plan', String, self.plan_callback)
        self.vision_sub = rospy.Subscriber('/object_detections', String, self.vision_callback)

        # Action clients
        self.move_base_client = actionlib.SimpleActionClient('move_base', MoveBaseAction)
        rospy.loginfo('Waiting for move_base server...')
        self.move_base_client.wait_for_server()
        rospy.loginfo('Move base server ready.')

        # System state
        self.current_plan = []
        self.current_step = 0
        self.is_executing = False
        self.system_ready = True
        self.detected_objects = []

        # Threading for execution
        self.execution_queue = queue.Queue()
        self.execution_thread = threading.Thread(target=self.execution_worker)
        self.execution_thread.daemon = True
        self.execution_thread.start()

        # Robot capabilities
        self.capabilities = {
            'max_speed': 0.3,
            'max_rotation_speed': 0.5,
            'max_reach': 1.5,
            'grasp_enabled': True,
            'navigation_enabled': True
        }

        rospy.loginfo('VLA Capstone System initialized')

    def voice_command_callback(self, msg):
        """Handle voice commands."""
        rospy.loginfo(f'Received voice command: {msg.data}')

        # Publish to NLP/LLM system for planning
        # In a real system, this would go to the LLM planning node
        # For this example, we'll create a mock plan
        mock_plan = self.create_mock_plan(msg.data)

        plan_msg = String()
        plan_msg.data = json.dumps(mock_plan)
        self.plan_sub.publish(plan_msg)  # This would normally be published to a different topic

    def plan_callback(self, msg):
        """Handle received plan."""
        try:
            plan = json.loads(msg.data)
            rospy.loginfo(f'Received plan with {len(plan)} steps')

            # Add to execution queue
            self.execution_queue.put(plan)

        except json.JSONDecodeError as e:
            rospy.logerr(f'Invalid plan format: {e}')

    def vision_callback(self, msg):
        """Handle vision data."""
        try:
            objects = json.loads(msg.data)
            self.detected_objects = objects
            rospy.loginfo(f'Detected {len(objects)} objects')
        except json.JSONDecodeError:
            rospy.logwarn('Could not parse vision data')

    def execution_worker(self):
        """Worker thread for plan execution."""
        while not rospy.is_shutdown():
            try:
                # Get plan from queue
                plan = self.execution_queue.get(timeout=1.0)

                # Execute the plan
                self.execute_plan(plan)

            except queue.Empty:
                continue
            except Exception as e:
                rospy.logerr(f'Error in execution worker: {e}')

    def execute_plan(self, plan):
        """Execute a complete plan."""
        if self.is_executing:
            rospy.logwarn('Already executing a plan, ignoring new plan')
            return

        with threading.Lock():
            self.is_executing = True
            self.current_plan = plan
            self.current_step = 0

        rospy.loginfo(f'Starting execution of plan with {len(plan)} steps')

        success = True
        for i, action in enumerate(self.current_plan):
            if not self.is_executing:
                rospy.loginfo('Plan execution interrupted')
                success = False
                break

            self.current_step = i
            rospy.loginfo(f'Executing step {i+1}/{len(self.current_plan)}: {action["action"]}')

            # Execute the action
            action_success = self.execute_action(action)

            # Provide feedback
            feedback = {
                'step': i,
                'action': action,
                'success': action_success,
                'timestamp': rospy.Time.now().to_sec()
            }

            feedback_msg = String()
            feedback_msg.data = json.dumps(feedback)
            self.feedback_pub.publish(feedback_msg)

            if not action_success:
                rospy.logerr(f'Action failed: {action}')
                success = False
                break

        # Update system status
        status_msg = String()
        status_msg.data = f'Plan execution {"succeeded" if success else "failed"}'
        self.status_pub.publish(status_msg)

        self.is_executing = False
        rospy.loginfo(f'Plan execution {"completed successfully" if success else "failed"}')

    def execute_action(self, action):
        """Execute a single action."""
        action_type = action.get('action')

        try:
            if action_type == 'navigate_to':
                return self.execute_navigate_to(action)
            elif action_type == 'detect_object':
                return self.execute_detect_object(action)
            elif action_type == 'grasp_object':
                return self.execute_grasp_object(action)
            elif action_type == 'place_object':
                return self.execute_place_object(action)
            elif action_type == 'speak':
                return self.execute_speak(action)
            elif action_type == 'wait':
                return self.execute_wait(action)
            else:
                rospy.logwarn(f'Unknown action type: {action_type}')
                return False

        except Exception as e:
            rospy.logerr(f'Error executing action {action}: {e}')
            return False

    def execute_navigate_to(self, action):
        """Execute navigation action."""
        try:
            # Get destination
            if 'location' in action:
                location = action['location']
                if location in self.environment_context:
                    dest = self.environment_context[location]
                    x, y = dest['x'], dest['y']
                    theta = 0.0  # Default orientation
                else:
                    rospy.logwarn(f'Unknown location: {location}')
                    return False
            elif 'x' in action and 'y' in action:
                x, y = action['x'], action['y']
                theta = action.get('theta', 0.0)
            else:
                rospy.logwarn('No valid destination specified')
                return False

            # Create navigation goal
            goal = MoveBaseGoal()
            goal.target_pose.header.frame_id = "map"
            goal.target_pose.header.stamp = rospy.Time.now()

            goal.target_pose.pose.position.x = x
            goal.target_pose.pose.position.y = y
            goal.target_pose.pose.position.z = 0.0

            # Convert theta to quaternion
            from tf.transformations import quaternion_from_euler
            quat = quaternion_from_euler(0, 0, theta)
            goal.target_pose.pose.orientation.x = quat[0]
            goal.target_pose.pose.orientation.y = quat[1]
            goal.target_pose.pose.orientation.z = quat[2]
            goal.target_pose.pose.orientation.w = quat[3]

            # Send goal
            rospy.loginfo(f'Navigating to ({x}, {y})')
            self.move_base_client.send_goal(goal)

            # Wait for result with timeout
            finished_within_time = self.move_base_client.wait_for_result(rospy.Duration(60.0))

            if not finished_within_time:
                rospy.logerr('Navigation timed out')
                self.move_base_client.cancel_goal()
                return False

            # Check result
            state = self.move_base_client.get_state()
            if state == actionlib.simple_action_client.GoalStatus.SUCCEEDED:
                rospy.loginfo('Navigation succeeded')
                return True
            else:
                rospy.logerr(f'Navigation failed with state: {state}')
                return False

        except Exception as e:
            rospy.logerr(f'Navigation error: {e}')
            return False

    def execute_detect_object(self, action):
        """Execute object detection action."""
        object_type = action.get('object_type', '')
        search_area = action.get('search_area', 'current_location')

        rospy.loginfo(f'Detecting object of type: {object_type} in area: {search_area}')

        # Wait for object detection with timeout
        timeout = rospy.Time.now() + rospy.Duration(10.0)
        while rospy.Time.now() < timeout:
            for obj in self.detected_objects:
                if obj.get('label', '').lower() == object_type.lower():
                    rospy.loginfo(f'Found {object_type}: {obj}')
                    return True
            rospy.sleep(0.1)

        rospy.logwarn(f'Could not detect {object_type} in {search_area}')
        return False

    def execute_grasp_object(self, action):
        """Execute grasping action."""
        object_id = action.get('object_id', '')
        location = action.get('location', 'current')

        rospy.loginfo(f'Attempting to grasp object: {object_id} at {location}')

        # Simulate grasping action
        # In a real system, this would interface with manipulation stack
        rospy.sleep(2.0)  # Simulate grasping time

        rospy.loginfo(f'Successfully grasped {object_id}')
        return True

    def execute_place_object(self, action):
        """Execute placing action."""
        location = action.get('location', 'default')

        rospy.loginfo(f'Placing object at location: {location}')

        # Simulate placing action
        # In a real system, this would interface with manipulation stack
        rospy.sleep(2.0)  # Simulate placing time

        rospy.loginfo(f'Successfully placed object at {location}')
        return True

    def execute_speak(self, action):
        """Execute speech action."""
        text = action.get('text', '')

        rospy.loginfo(f'Speaking: {text}')

        # In a real system, this would interface with TTS
        # For simulation, just log the text
        rospy.sleep(len(text.split()) * 0.1)  # Simulate speaking time

        rospy.loginfo('Speech completed')
        return True

    def execute_wait(self, action):
        """Execute wait action."""
        duration = action.get('duration', 1.0)

        rospy.loginfo(f'Waiting for {duration} seconds')
        rospy.sleep(duration)

        rospy.loginfo('Wait completed')
        return True

    def create_mock_plan(self, command):
        """Create a mock plan based on command for demonstration."""
        # This is a simplified mock - in practice, this would come from LLM
        command_lower = command.lower()

        if 'kitchen' in command_lower and ('cup' in command_lower or 'bring' in command_lower):
            return [
                {'action': 'navigate_to', 'location': 'kitchen'},
                {'action': 'detect_object', 'object_type': 'cup', 'search_area': 'kitchen'},
                {'action': 'grasp_object', 'object_id': 'red_cup', 'location': 'kitchen_counter'},
                {'action': 'navigate_to', 'location': 'living_room'},
                {'action': 'place_object', 'location': 'coffee_table'},
                {'action': 'speak', 'text': 'I have brought the cup for you.'}
            ]
        elif 'bedroom' in command_lower:
            return [
                {'action': 'navigate_to', 'location': 'bedroom'},
                {'action': 'wait', 'duration': 2.0},
                {'action': 'speak', 'text': 'I am now in the bedroom.'}
            ]
        else:
            return [
                {'action': 'speak', 'text': 'I did not understand the command. Could you please repeat?'}
            ]

    def shutdown(self):
        """Clean shutdown."""
        self.is_executing = False
        if self.execution_thread and self.execution_thread.is_alive():
            self.execution_thread.join(timeout=1.0)

def main():
    system = VLACapstoneSystem()

    try:
        rospy.spin()
    except KeyboardInterrupt:
        rospy.loginfo('Shutting down VLA Capstone System...')
        system.shutdown()

if __name__ == '__main__':
    main()
```

## Example 4: System Launch File

Create a launch file to bring up the complete VLA system:

```xml
<!-- launch/vla_complete_system.launch -->
<launch>
  <!-- Arguments -->
  <arg name="use_sim_time" default="false"/>
  <arg name="openai_api_key" default="$(env OPENAI_API_KEY)"/>
  <arg name="model_name" default="gpt-3.5-turbo"/>

  <!-- Voice Processing Node -->
  <node name="whisper_ros_integration" pkg="vla_examples" type="whisper_ros_integration.py" output="screen">
    <param name="openai_api_key" value="$(arg openai_api_key)" />
    <param name="model_name" value="base" />
  </node>

  <!-- LLM Planning Node -->
  <node name="llm_planner" pkg="vla_examples" type="llm_planner.py" output="screen">
    <param name="openai_api_key" value="$(arg openai_api_key)" />
    <param name="model_name" value="$(arg model_name)" />
  </node>

  <!-- VLA Capstone System -->
  <node name="vla_capstone_system" pkg="vla_examples" type="vla_capstone_system.py" output="screen" />

  <!-- Navigation Stack -->
  <include file="$(find nav2_bringup)/launch/navigation_launch.py">
    <arg name="use_sim_time" value="$(arg use_sim_time)"/>
  </include>

  <!-- Audio Input -->
  <node name="audio_input" pkg="audio_capture" type="audio_capture_node" output="screen">
    <param name="device" value="default" />
    <param name="rate" value="16000" />
    <param name="channels" value="1" />
  </node>

  <!-- Text-to-Speech Output -->
  <node name="tts_output" pkg="sound_play" type="soundplay_node.py" output="screen" />

  <!-- Vision Processing -->
  <node name="vision_processor" pkg="vision_opencv" type="image_converter" output="screen" />

  <!-- Environment Map Server -->
  <node name="map_server" pkg="map_server" type="map_server" args="$(find vla_examples)/maps/default_map.yaml" />

  <!-- AMCL Localization -->
  <node name="amcl" pkg="amcl" type="amcl" output="screen">
    <param name="use_map_topic" value="True"/>
    <param name="odom_model_type" value="diff"/>
    <param name="transform_tolerance" value="0.2" />
  </node>

  <!-- RViz for visualization -->
  <node name="rviz" pkg="rviz" type="rviz" args="-d $(find vla_examples)/rviz/vla_system.rviz" />

  <!-- Performance monitoring -->
  <node name="performance_monitor" pkg="vla_examples" type="performance_monitor.py" output="screen" />
</launch>
```

## Example 5: Performance Monitoring and Analytics

```python
#!/usr/bin/env python3

import rospy
import time
from std_msgs.msg import String, Float64
from geometry_msgs.msg import Pose
import json
import statistics

class PerformanceMonitor:
    def __init__(self):
        rospy.init_node('performance_monitor')

        # Publishers
        self.response_time_pub = rospy.Publisher('/metrics/response_time', Float64, queue_size=10)
        self.success_rate_pub = rospy.Publisher('/metrics/success_rate', Float64, queue_size=10)
        self.throughput_pub = rospy.Publisher('/metrics/throughput', Float64, queue_size=10)

        # Subscribers
        self.command_sub = rospy.Subscriber('/voice_command', String, self.command_received)
        self.feedback_sub = rospy.Subscriber('/vla_execution_feedback', String, self.feedback_received)

        # Metrics tracking
        self.command_times = {}  # command_id -> timestamp
        self.execution_times = []  # List of execution durations
        self.success_count = 0
        self.total_count = 0

        # Timers
        rospy.Timer(rospy.Duration(10.0), self.publish_metrics)

        rospy.loginfo('Performance Monitor initialized')

    def command_received(self, msg):
        """Track command reception time."""
        command_id = hash(msg.data + str(time.time()))  # Simple unique ID
        self.command_times[command_id] = time.time()

    def feedback_received(self, msg):
        """Process execution feedback."""
        try:
            feedback = json.loads(msg.data)

            # Calculate execution time if available
            if 'timestamp' in feedback:
                execution_duration = time.time() - feedback['timestamp']
                self.execution_times.append(execution_duration)

            # Track success/failure
            if feedback.get('success', False):
                self.success_count += 1

            self.total_count += 1

        except json.JSONDecodeError:
            rospy.logwarn('Could not parse feedback message')

    def publish_metrics(self, event):
        """Publish performance metrics."""
        # Response time (if we have command tracking)
        if self.execution_times:
            avg_response_time = statistics.mean(self.execution_times)
            response_time_msg = Float64()
            response_time_msg.data = avg_response_time
            self.response_time_pub.publish(response_time_msg)

        # Success rate
        if self.total_count > 0:
            success_rate = self.success_count / self.total_count
            success_rate_msg = Float64()
            success_rate_msg.data = success_rate
            self.success_rate_pub.publish(success_rate_msg)

        # Throughput (commands per minute)
        if self.total_count > 0:
            # This is a simplified calculation
            # In practice, you'd calculate based on time window
            throughput = self.total_count / 60.0  # Per minute
            throughput_msg = Float64()
            throughput_msg.data = throughput
            self.throughput_pub.publish(throughput_msg)

        # Log metrics
        rospy.loginfo(f"""
        Performance Metrics:
        - Average Execution Time: {statistics.mean(self.execution_times) if self.execution_times else 0:.2f}s
        - Success Rate: {(self.success_count/self.total_count*100) if self.total_count > 0 else 0:.1f}%
        - Total Commands: {self.total_count}
        - Successful: {self.success_count}
        """)

def main():
    monitor = PerformanceMonitor()
    rospy.spin()

if __name__ == '__main__':
    main()
```

## Exercise: Create a Custom VLA Application

Try creating a custom VLA application that combines voice commands with specific robot behaviors:

```python
class CustomVLAApplication(VLACapstoneSystem):
    def __init__(self):
        super().__init__()

        # Add custom subscribers/publishers for your specific application
        # For example, if you're creating a home assistant robot:
        self.home_assistant_sub = rospy.Subscriber('/home_assistant_command', String, self.home_assistant_callback)

    def home_assistant_callback(self, msg):
        """Process home assistant commands."""
        # Implement custom logic for your specific application
        pass

# Try implementing this custom application based on your specific use case
```

These examples demonstrate how to implement the complete Vision-Language-Action pipeline, from voice recognition to task planning to execution. Each component can be extended and customized based on specific robot capabilities and application requirements.