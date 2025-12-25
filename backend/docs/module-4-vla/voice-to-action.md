---
sidebar_position: 2
title: "Voice-to-Action: Converting Spoken Commands to Robot Actions"
---

# Voice-to-Action: Converting Spoken Commands to Robot Actions

Voice-to-action systems enable natural human-robot interaction by converting spoken commands into executable robot actions. This guide covers how to implement voice recognition, natural language understanding, and action mapping for humanoid robotics.

## Understanding Voice-to-Action Systems

Voice-to-action systems process spoken commands through multiple stages:

1. **Audio Capture**: Recording speech from microphones
2. **Speech Recognition**: Converting audio to text
3. **Natural Language Processing**: Understanding the meaning of commands
4. **Action Mapping**: Translating understood commands to robot actions
5. **Execution**: Executing the mapped actions on the robot

## OpenAI Whisper Integration

OpenAI's Whisper is a state-of-the-art speech recognition system that can be integrated into robotics applications.

### Installing Whisper

```bash
pip install openai-whisper
# For GPU acceleration
pip install torch torchaudio
```

### Basic Whisper Usage

```python
import whisper
import rospy
import numpy as np
from std_msgs.msg import String
from audio_common_msgs.msg import AudioData
import io
import wave

class WhisperVoiceProcessor:
    def __init__(self):
        # Load Whisper model
        self.model = whisper.load_model("base")  # or "small", "medium", "large"

        # ROS setup
        rospy.init_node('whisper_voice_processor')

        # Audio subscriber
        self.audio_sub = rospy.Subscriber('/audio_input', AudioData, self.audio_callback)

        # Text publisher
        self.text_pub = rospy.Publisher('/recognized_text', String, queue_size=10)

        # Command publisher
        self.command_pub = rospy.Publisher('/robot_command', String, queue_size=10)

        # Parameters
        self.sample_rate = 16000  # Whisper expects 16kHz
        self.audio_buffer = []
        self.buffer_duration = 5.0  # seconds to process at once

        rospy.loginfo('Whisper Voice Processor initialized')

    def audio_callback(self, msg):
        """Process incoming audio data."""
        # Convert audio data to numpy array
        audio_data = np.frombuffer(msg.data, dtype=np.int16)

        # Normalize to float32
        audio_float = audio_data.astype(np.float32) / 32768.0

        # Add to buffer
        self.audio_buffer.extend(audio_float)

        # Check if we have enough audio to process
        if len(self.audio_buffer) >= self.sample_rate * self.buffer_duration:
            self.process_audio_buffer()

    def process_audio_buffer(self):
        """Process accumulated audio buffer with Whisper."""
        if len(self.audio_buffer) == 0:
            return

        # Convert buffer to numpy array
        audio_array = np.array(self.audio_buffer)

        # Process with Whisper
        try:
            result = self.model.transcribe(audio_array, fp16=False)  # Use fp16=False if no GPU
            recognized_text = result['text'].strip()

            if recognized_text:
                rospy.loginfo(f'Recognized: {recognized_text}')

                # Publish recognized text
                text_msg = String()
                text_msg.data = recognized_text
                self.text_pub.publish(text_msg)

                # Process the command
                self.process_command(recognized_text)

        except Exception as e:
            rospy.logerr(f'Error in Whisper transcription: {e}')

        # Clear buffer
        self.audio_buffer = []

    def process_command(self, text):
        """Process recognized text and map to robot commands."""
        # Simple command parsing - in practice, use NLP
        text_lower = text.lower()

        # Define command patterns
        if 'move forward' in text_lower:
            command = 'move_forward'
        elif 'move backward' in text_lower:
            command = 'move_backward'
        elif 'turn left' in text_lower:
            command = 'turn_left'
        elif 'turn right' in text_lower:
            command = 'turn_right'
        elif 'stop' in text_lower:
            command = 'stop'
        elif 'pick up' in text_lower or 'grab' in text_lower:
            command = 'pick_up'
        elif 'put down' in text_lower or 'place' in text_lower:
            command = 'place_down'
        elif 'go to' in text_lower:
            command = self.parse_navigation_command(text_lower)
        else:
            command = self.use_llm_to_parse_command(text_lower)

        # Publish command
        cmd_msg = String()
        cmd_msg.data = command
        self.command_pub.publish(cmd_msg)

        rospy.loginfo(f'Mapped command: {command}')

    def parse_navigation_command(self, text):
        """Parse navigation commands like 'go to kitchen'."""
        # Extract destination
        destination = text.replace('go to', '').strip()
        return f'navigate_to:{destination}'

    def use_llm_to_parse_command(self, text):
        """Use LLM to parse complex commands (placeholder implementation)."""
        # In practice, integrate with an LLM here
        # For now, return a default command
        return f'complex_command:{text}'

    def run(self):
        """Run the voice processor."""
        rospy.spin()

def main():
    processor = WhisperVoiceProcessor()
    processor.run()

if __name__ == '__main__':
    main()
```

## Advanced Voice Processing with ROS

### Audio Stream Management

```python
import pyaudio
import rospy
from std_msgs.msg import String
from audio_common_msgs.msg import AudioData
import threading
import queue

class AdvancedVoiceProcessor:
    def __init__(self):
        rospy.init_node('advanced_voice_processor')

        # Audio parameters
        self.rate = 16000
        self.chunk_size = 1024
        self.channels = 1
        self.format = pyaudio.paInt16

        # Initialize PyAudio
        self.pyaudio_instance = pyaudio.PyAudio()

        # Audio stream
        self.stream = self.pyaudio_instance.open(
            format=self.format,
            channels=self.channels,
            rate=self.rate,
            input=True,
            frames_per_buffer=self.chunk_size,
            stream_callback=self.audio_callback
        )

        # Publishers
        self.text_pub = rospy.Publisher('/recognized_text', String, queue_size=10)
        self.command_pub = rospy.Publisher('/robot_command', String, queue_size=10)

        # Audio buffer and processing
        self.audio_queue = queue.Queue()
        self.whisper_model = whisper.load_model("base")

        # Start audio processing thread
        self.processing_thread = threading.Thread(target=self.process_audio_stream)
        self.processing_thread.daemon = True
        self.processing_thread.start()

        rospy.loginfo('Advanced Voice Processor initialized')

    def audio_callback(self, in_data, frame_count, time_info, status):
        """Audio input callback."""
        # Add audio data to queue for processing
        self.audio_queue.put(in_data)
        return (None, pyaudio.paContinue)

    def process_audio_stream(self):
        """Process audio stream in separate thread."""
        buffer = []
        buffer_size = int(self.rate * 2)  # 2 seconds of audio

        while not rospy.is_shutdown():
            try:
                # Get audio chunk from queue
                audio_chunk = self.audio_queue.get(timeout=0.1)

                # Convert to numpy array
                audio_data = np.frombuffer(audio_chunk, dtype=np.int16)
                audio_float = audio_data.astype(np.float32) / 32768.0

                # Add to buffer
                buffer.extend(audio_float)

                # Process when buffer is full
                if len(buffer) >= buffer_size:
                    self.transcribe_audio(buffer)
                    buffer = []  # Clear buffer

            except queue.Empty:
                continue
            except Exception as e:
                rospy.logerr(f'Error in audio processing: {e}')

    def transcribe_audio(self, audio_buffer):
        """Transcribe audio buffer using Whisper."""
        try:
            # Convert to numpy array
            audio_array = np.array(audio_buffer)

            # Transcribe
            result = self.whisper_model.transcribe(audio_array, fp16=False)
            text = result['text'].strip()

            if text:
                rospy.loginfo(f'Transcribed: {text}')

                # Publish and process command
                text_msg = String()
                text_msg.data = text
                self.text_pub.publish(text_msg)

                self.process_command(text)

        except Exception as e:
            rospy.logerr(f'Whisper transcription error: {e}')

    def process_command(self, text):
        """Process recognized text and map to robot actions."""
        # Implement command parsing logic
        command = self.parse_command(text)

        cmd_msg = String()
        cmd_msg.data = command
        self.command_pub.publish(cmd_msg)

    def parse_command(self, text):
        """Parse natural language command to robot action."""
        # This is where you'd implement more sophisticated NLP
        # For now, simple keyword matching
        text_lower = text.lower()

        if any(word in text_lower for word in ['move', 'forward', 'ahead']):
            return 'MOVE_FORWARD'
        elif any(word in text_lower for word in ['backward', 'back']):
            return 'MOVE_BACKWARD'
        elif any(word in text_lower for word in ['left', 'turn left']):
            return 'TURN_LEFT'
        elif any(word in text_lower for word in ['right', 'turn right']):
            return 'TURN_RIGHT'
        elif 'stop' in text_lower:
            return 'STOP'
        elif any(word in text_lower for word in ['pick', 'up', 'grab']):
            return 'PICK_UP_OBJECT'
        elif any(word in text_lower for word in ['place', 'down', 'put']):
            return 'PLACE_DOWN_OBJECT'
        else:
            return f'UNKNOWN_COMMAND:{text}'

    def shutdown(self):
        """Clean shutdown."""
        if self.stream:
            self.stream.stop_stream()
            self.stream.close()
        if self.pyaudio_instance:
            self.pyaudio_instance.terminate()

def main():
    processor = AdvancedVoiceProcessor()

    try:
        rospy.spin()
    except KeyboardInterrupt:
        rospy.loginfo('Shutting down voice processor...')
        processor.shutdown()

if __name__ == '__main__':
    main()
```

## Intent Recognition and Command Mapping

### Natural Language Understanding

```python
import re
import spacy
from typing import Dict, List, Tuple

class CommandParser:
    def __init__(self):
        # Load spaCy model for NLP
        try:
            self.nlp = spacy.load("en_core_web_sm")
        except OSError:
            rospy.logwarn("spaCy English model not found. Install with: python -m spacy download en_core_web_sm")
            self.nlp = None

        # Define command patterns
        self.command_patterns = {
            'navigation': [
                r'go to (?P<destination>\w+)',
                r'move to (?P<destination>\w+)',
                r'walk to (?P<destination>\w+)',
                r'go (?P<direction>\w+)',
                r'move (?P<direction>\w+)',
            ],
            'manipulation': [
                r'pick up (?P<object>\w+)',
                r'grab (?P<object>\w+)',
                r'pick (?P<object>\w+) up',
                r'lift (?P<object>\w+)',
                r'put down (?P<object>\w+)',
                r'place (?P<object>\w+) down',
                r'drop (?P<object>\w+)',
            ],
            'movement': [
                r'go forward',
                r'move forward',
                r'forward',
                r'go backward',
                r'move backward',
                r'backward',
                r'turn left',
                r'turn right',
                r'rotate left',
                r'rotate right',
            ]
        }

    def parse_command(self, text: str) -> Dict:
        """Parse natural language command into structured action."""
        # Clean text
        text = text.strip().lower()

        # Use spaCy for advanced NLP if available
        if self.nlp:
            doc = self.nlp(text)
            return self.parse_with_spacy(doc, text)
        else:
            return self.parse_with_regex(text)

    def parse_with_spacy(self, doc, original_text):
        """Parse command using spaCy NLP."""
        # Extract entities and dependencies
        entities = [(ent.text, ent.label_) for ent in doc.ents]
        tokens = [(token.text, token.pos_, token.dep_) for token in doc]

        # Determine intent based on verb patterns
        verbs = [token.lemma_ for token in doc if token.pos_ == 'VERB']

        # Map to robot actions
        if any(verb in ['go', 'move', 'walk', 'navigate'] for verb in verbs):
            # Look for destination in entities
            destinations = [ent[0] for ent in entities if ent[1] in ['LOC', 'GPE']]
            if destinations:
                return {
                    'intent': 'NAVIGATE',
                    'destination': destinations[0],
                    'original_text': original_text
                }

        elif any(verb in ['pick', 'grab', 'take', 'lift'] for verb in verbs):
            # Look for object to manipulate
            objects = [ent[0] for ent in entities if ent[1] in ['OBJECT', 'PRODUCT']]
            if objects:
                return {
                    'intent': 'PICK_UP',
                    'object': objects[0],
                    'original_text': original_text
                }

        elif any(verb in ['put', 'place', 'drop', 'set'] for verb in verbs):
            objects = [ent[0] for ent in entities if ent[1] in ['OBJECT', 'PRODUCT']]
            if objects:
                return {
                    'intent': 'PLACE_DOWN',
                    'object': objects[0],
                    'original_text': original_text
                }

        # Default to unknown
        return {
            'intent': 'UNKNOWN',
            'original_text': original_text,
            'entities': entities
        }

    def parse_with_regex(self, text: str) -> Dict:
        """Parse command using regex patterns."""
        for intent, patterns in self.command_patterns.items():
            for pattern in patterns:
                match = re.search(pattern, text)
                if match:
                    result = {
                        'intent': intent.upper(),
                        'original_text': text
                    }
                    result.update(match.groupdict())  # Add captured groups
                    return result

        return {
            'intent': 'UNKNOWN',
            'original_text': text
        }
```

## Voice Command Execution Pipeline

### Complete Voice-to-Action Node

```python
#!/usr/bin/env python3

import rospy
import whisper
import numpy as np
from std_msgs.msg import String
from geometry_msgs.msg import Twist
from actionlib_msgs.msg import GoalStatusArray
from move_base_msgs.msg import MoveBaseAction, MoveBaseGoal
import actionlib
import threading
import queue

class VoiceToActionNode:
    def __init__(self):
        rospy.init_node('voice_to_action_node')

        # Initialize Whisper model
        rospy.loginfo('Loading Whisper model...')
        self.whisper_model = whisper.load_model("base")
        rospy.loginfo('Whisper model loaded.')

        # Initialize command parser
        self.command_parser = CommandParser()

        # Publishers
        self.cmd_vel_pub = rospy.Publisher('/cmd_vel', Twist, queue_size=10)

        # Subscribers
        self.text_sub = rospy.Subscriber('/recognized_text', String, self.text_callback)

        # Action clients
        self.move_base_client = actionlib.SimpleActionClient('move_base', MoveBaseAction)
        rospy.loginfo('Waiting for move_base server...')
        self.move_base_client.wait_for_server()
        rospy.loginfo('Move base server ready.')

        # State management
        self.current_goal = None
        self.is_moving = False

        # Audio processing
        self.audio_buffer = []
        self.processing_lock = threading.Lock()

        rospy.loginfo('Voice-to-Action node initialized')

    def text_callback(self, msg):
        """Process recognized text."""
        rospy.loginfo(f'Received text: {msg.data}')

        # Parse the command
        parsed_command = self.command_parser.parse_command(msg.data)
        rospy.loginfo(f'Parsed command: {parsed_command}')

        # Execute the command
        self.execute_command(parsed_command)

    def execute_command(self, parsed_command):
        """Execute parsed command on robot."""
        intent = parsed_command['intent']

        if intent == 'NAVIGATION':
            self.execute_navigation_command(parsed_command)
        elif intent == 'MANIPULATION':
            self.execute_manipulation_command(parsed_command)
        elif intent == 'MOVEMENT':
            self.execute_movement_command(parsed_command)
        else:
            rospy.logwarn(f'Unknown command intent: {intent}')
            self.speak_response(f"I don't understand the command: {parsed_command['original_text']}")

    def execute_navigation_command(self, command):
        """Execute navigation command."""
        if 'destination' in command:
            destination = command['destination']
            rospy.loginfo(f'Navigating to {destination}')

            # For this example, we'll use predefined locations
            # In practice, you'd have a map of locations
            locations = {
                'kitchen': (1.0, 1.0, 0.0),  # x, y, theta
                'bedroom': (2.0, -1.0, 1.57),
                'living room': (-1.0, 0.0, 3.14),
                'office': (0.0, 2.0, -1.57)
            }

            if destination in locations:
                x, y, theta = locations[destination]
                self.navigate_to_pose(x, y, theta)
            else:
                self.speak_response(f"I don't know where {destination} is.")
        else:
            self.speak_response("I need a destination to navigate to.")

    def execute_movement_command(self, command):
        """Execute basic movement command."""
        original_text = command['original_text']

        twist = Twist()

        if 'forward' in original_text:
            twist.linear.x = 0.2  # Move forward at 0.2 m/s
        elif 'backward' in original_text:
            twist.linear.x = -0.2  # Move backward
        elif 'left' in original_text:
            twist.angular.z = 0.5  # Turn left
        elif 'right' in original_text:
            twist.angular.z = -0.5  # Turn right
        elif 'stop' in original_text:
            # Already stopped (twist is zero)
            pass

        self.cmd_vel_pub.publish(twist)

        # Stop after a short duration
        rospy.Timer(rospy.Duration(1.0), lambda event: self.stop_robot(), oneshot=True)

    def navigate_to_pose(self, x, y, theta):
        """Send navigation goal to move_base."""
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
        self.move_base_client.send_goal(
            goal,
            done_cb=self.navigation_done_callback,
            active_cb=self.navigation_active_callback,
            feedback_cb=self.navigation_feedback_callback
        )

        rospy.loginfo(f'Navigation goal sent to ({x}, {y})')

    def navigation_done_callback(self, status, result):
        """Handle navigation completion."""
        if status == 3:  # SUCCEEDED
            self.speak_response("I have reached the destination.")
        else:
            self.speak_response("I could not reach the destination.")

    def navigation_active_callback(self):
        """Handle navigation becoming active."""
        rospy.loginfo('Navigation goal is active.')

    def navigation_feedback_callback(self, feedback):
        """Handle navigation feedback."""
        # Could be used to provide progress updates
        pass

    def speak_response(self, text):
        """Speak response back to user (placeholder implementation)."""
        rospy.loginfo(f"Speaking: {text}")
        # In practice, integrate with text-to-speech system

    def stop_robot(self):
        """Stop robot movement."""
        twist = Twist()
        self.cmd_vel_pub.publish(twist)

    def run(self):
        """Run the voice-to-action node."""
        rospy.spin()

def main():
    node = VoiceToActionNode()
    node.run()

if __name__ == '__main__':
    main()
```

## Real-time Voice Processing

### Optimized Voice Recognition

```python
import torch
import whisper
import numpy as np
import pyaudio
import threading
import queue
import time

class OptimizedVoiceProcessor:
    def __init__(self):
        # Initialize Whisper model on GPU if available
        device = "cuda" if torch.cuda.is_available() else "cpu"
        self.model = whisper.load_model("base").to(device)

        # Audio parameters
        self.rate = 16000
        self.chunk_size = 1024
        self.channels = 1
        self.format = pyaudio.paInt16

        # Initialize PyAudio
        self.pyaudio_instance = pyaudio.PyAudio()

        # Audio stream
        self.stream = self.pyaudio_instance.open(
            format=self.format,
            channels=self.channels,
            rate=self.rate,
            input=True,
            frames_per_buffer=self.chunk_size,
            stream_callback=self.audio_callback
        )

        # Buffers and queues
        self.audio_queue = queue.Queue()
        self.transcription_queue = queue.Queue()

        # Processing state
        self.listening = True
        self.silence_threshold = 0.01
        self.min_audio_duration = 0.5  # seconds
        self.max_audio_duration = 5.0  # seconds

        # Threads
        self.processing_thread = threading.Thread(target=self.process_audio)
        self.transcription_thread = threading.Thread(target=self.transcribe_audio)

        # Start threads
        self.processing_thread.start()
        self.transcription_thread.start()

        rospy.loginfo('Optimized Voice Processor initialized')

    def audio_callback(self, in_data, frame_count, time_info, status):
        """Audio input callback."""
        self.audio_queue.put(in_data)
        return (None, pyaudio.paContinue)

    def process_audio(self):
        """Process audio chunks and detect speech segments."""
        audio_buffer = []
        silence_buffer = []
        is_speaking = False

        while self.listening:
            try:
                # Get audio chunk
                chunk = self.audio_queue.get(timeout=0.1)

                # Convert to numpy array
                audio_data = np.frombuffer(chunk, dtype=np.int16)
                audio_float = audio_data.astype(np.float32) / 32768.0

                # Calculate energy
                energy = np.mean(np.abs(audio_float))

                if energy > self.silence_threshold:
                    # Speech detected
                    if not is_speaking:
                        # Just started speaking, clear silence buffer
                        silence_buffer = []
                        is_speaking = True

                    # Add to audio buffer
                    audio_buffer.extend(audio_float)

                    # Check if buffer is getting too long
                    if len(audio_buffer) > self.max_audio_duration * self.rate:
                        # Process current buffer
                        self.transcription_queue.put(audio_buffer.copy())
                        audio_buffer = []  # Clear for next segment
                        is_speaking = False

                else:
                    # Silence detected
                    if is_speaking:
                        # Add to silence buffer to provide some context
                        silence_buffer.extend(audio_float)

                        # If silence is long enough, consider speech ended
                        if len(silence_buffer) > 0.5 * self.rate:  # 0.5 seconds of silence
                            if len(audio_buffer) > self.min_audio_duration * self.rate:
                                # Process the speech segment
                                self.transcription_queue.put(audio_buffer.copy())

                            # Reset for next segment
                            audio_buffer = []
                            silence_buffer = []
                            is_speaking = False
                    else:
                        # Continue accumulating silence
                        silence_buffer.extend(audio_float)

            except queue.Empty:
                continue
            except Exception as e:
                rospy.logerr(f'Error in audio processing: {e}')

    def transcribe_audio(self):
        """Transcribe audio segments using Whisper."""
        while self.listening:
            try:
                # Get audio segment to transcribe
                audio_segment = self.transcription_queue.get(timeout=0.1)

                if len(audio_segment) == 0:
                    continue

                # Convert to numpy array
                audio_array = np.array(audio_segment)

                # Transcribe
                result = self.model.transcribe(audio_array, fp16=torch.cuda.is_available())
                text = result['text'].strip()

                if text:
                    rospy.loginfo(f'Transcribed: {text}')

                    # Publish recognized text
                    text_msg = String()
                    text_msg.data = text
                    # Assuming you have a publisher set up
                    # self.text_pub.publish(text_msg)

                    # Process the command
                    # self.process_command(text)

            except queue.Empty:
                continue
            except Exception as e:
                rospy.logerr(f'Whisper transcription error: {e}')

    def shutdown(self):
        """Clean shutdown."""
        self.listening = False

        if self.processing_thread.is_alive():
            self.processing_thread.join(timeout=1.0)

        if self.transcription_thread.is_alive():
            self.transcription_thread.join(timeout=1.0)

        if self.stream:
            self.stream.stop_stream()
            self.stream.close()

        if self.pyaudio_instance:
            self.pyaudio_instance.terminate()

def main():
    processor = OptimizedVoiceProcessor()

    try:
        rospy.spin()
    except KeyboardInterrupt:
        rospy.loginfo('Shutting down optimized voice processor...')
        processor.shutdown()

if __name__ == '__main__':
    main()
```

## Best Practices for Voice-to-Action Systems

### Performance Optimization
1. **Model Selection**: Use appropriate Whisper model size for your hardware
2. **Audio Quality**: Use high-quality microphones and noise cancellation
3. **Buffer Management**: Optimize audio buffer sizes for real-time processing
4. **GPU Acceleration**: Leverage GPU for faster transcription when available

### Robustness Considerations
1. **Error Handling**: Gracefully handle transcription errors
2. **Fallback Mechanisms**: Provide alternative interaction methods
3. **Confirmation**: Ask for confirmation for critical commands
4. **Context Awareness**: Consider environmental context for disambiguation

### Privacy and Security
1. **Local Processing**: Process sensitive audio locally when possible
2. **Encryption**: Encrypt audio streams if transmitted over networks
3. **Data Retention**: Minimize storage of recorded audio

## Troubleshooting Common Issues

### Audio Quality Issues
- **Problem**: Poor transcription accuracy
- **Solution**: Check microphone positioning, reduce background noise, increase audio gain

### Latency Problems
- **Problem**: Delayed response to voice commands
- **Solution**: Optimize buffer sizes, use faster hardware, implement streaming

### Model Performance
- **Problem**: Slow transcription speed
- **Solution**: Use smaller Whisper models, leverage GPU acceleration, optimize batch processing

## Next Steps

Now that you understand how to convert voice commands to robot actions, we'll explore how to use Large Language Models for more sophisticated task planning in the next section.