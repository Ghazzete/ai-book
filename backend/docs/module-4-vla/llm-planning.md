---
sidebar_position: 3
title: "LLM Planning: Using Large Language Models for Task Planning"
---

# LLM Planning: Using Large Language Models for Task Planning

Large Language Models (LLMs) provide powerful capabilities for natural language understanding and reasoning, making them ideal for planning complex robot behaviors from natural language commands. This guide covers how to integrate LLMs with robotics for intelligent task planning.

## Understanding LLM-Based Planning

LLM-based planning involves using language models to:
- **Understand** natural language commands and goals
- **Reason** about the steps needed to achieve goals
- **Plan** sequences of actions that achieve the desired outcome
- **Adapt** plans based on environmental context and constraints

### The Planning Pipeline

The LLM planning pipeline typically follows this sequence:

```
[Natural Language Command] → [LLM Interpretation] → [Action Sequence] → [Task Execution] → [Feedback]
```

## LLM Integration Approaches

### OpenAI GPT Integration

```python
import openai
import rospy
from std_msgs.msg import String
from geometry_msgs.msg import Pose
import json
import time

class LLMTaskPlanner:
    def __init__(self):
        # Initialize OpenAI client
        openai.api_key = rospy.get_param('~openai_api_key', '')

        if not openai.api_key:
            rospy.logwarn('OpenAI API key not provided. Using mock responses.')

        # ROS setup
        rospy.init_node('llm_task_planner')

        # Publishers and subscribers
        self.command_sub = rospy.Subscriber('/natural_language_command', String, self.command_callback)
        self.action_pub = rospy.Publisher('/planned_actions', String, queue_size=10)
        self.status_pub = rospy.Publisher('/planning_status', String, queue_size=10)

        # Planning parameters
        self.model_name = rospy.get_param('~model_name', 'gpt-3.5-turbo')
        self.max_tokens = rospy.get_param('~max_tokens', 500)

        rospy.loginfo('LLM Task Planner initialized')

    def command_callback(self, msg):
        """Process natural language command."""
        rospy.loginfo(f'Received command: {msg.data}')

        # Plan actions using LLM
        plan = self.plan_actions(msg.data)

        if plan:
            # Publish planned actions
            plan_msg = String()
            plan_msg.data = json.dumps(plan)
            self.action_pub.publish(plan_msg)

            rospy.loginfo(f'Published plan: {plan}')
        else:
            rospy.logwarn('Could not generate plan for command')

    def plan_actions(self, command):
        """Plan actions using LLM."""
        try:
            # Define the system prompt to guide the LLM
            system_prompt = """
            You are a robot task planner. Your job is to convert natural language commands into
            executable action sequences for a humanoid robot. Each action should be in JSON format
            with an 'action' field and relevant parameters. Available actions:

            - 'move_to_location': {'location': string}
            - 'detect_object': {'object_type': string}
            - 'grasp_object': {'object_id': string}
            - 'place_object': {'location': string}
            - 'navigate': {'x': float, 'y': float, 'theta': float}
            - 'rotate': {'angle': float}
            - 'wait': {'duration': float}
            - 'ask_user': {'question': string}

            Respond only with valid JSON containing an array of actions.
            """

            # Create the user prompt
            user_prompt = f"""
            Command: {command}

            Context:
            - Robot is currently at location (0, 0, 0)
            - Available locations: kitchen, bedroom, living room, office
            - Detected objects: red cup, blue box, green ball

            Plan the actions needed to fulfill the command.
            """

            # Call the OpenAI API
            response = openai.ChatCompletion.create(
                model=self.model_name,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                max_tokens=self.max_tokens,
                temperature=0.3
            )

            # Extract the response
            plan_text = response.choices[0].message.content.strip()

            # Clean up the response to extract JSON
            plan_json = self.extract_json_from_response(plan_text)

            if plan_json:
                return plan_json
            else:
                rospy.logwarn(f'Could not extract JSON from LLM response: {plan_text}')
                return None

        except Exception as e:
            rospy.logerr(f'Error in LLM planning: {e}')
            return None

    def extract_json_from_response(self, response_text):
        """Extract JSON from LLM response."""
        try:
            # Look for JSON between ```json and ``` markers
            if '```json' in response_text:
                start = response_text.find('```json') + 7
                end = response_text.find('```', start)
                json_str = response_text[start:end].strip()
            elif '```' in response_text:
                start = response_text.find('```') + 3
                end = response_text.find('```', start)
                json_str = response_text[start:end].strip()
            else:
                json_str = response_text

            # Parse the JSON
            plan = json.loads(json_str)
            return plan
        except json.JSONDecodeError:
            # If direct parsing fails, try to find JSON-like structure
            import re
            json_match = re.search(r'\[(?:\{[^{}]*\}(?:,\s*\{[^{}]*\})*)?\]', response_text)
            if json_match:
                try:
                    return json.loads(json_match.group())
                except:
                    pass
            return None

    def execute_plan(self, plan):
        """Execute the planned actions."""
        for i, action in enumerate(plan):
            rospy.loginfo(f'Executing action {i+1}/{len(plan)}: {action}')

            # Update status
            status_msg = String()
            status_msg.data = f'Executing action {i+1}: {action["action"]}'
            self.status_pub.publish(status_msg)

            # Execute the action
            success = self.execute_single_action(action)

            if not success:
                rospy.logerr(f'Action failed: {action}')
                return False

        rospy.loginfo('Plan execution completed successfully')
        return True

    def execute_single_action(self, action):
        """Execute a single action."""
        action_type = action.get('action')

        if action_type == 'move_to_location':
            return self.move_to_location(action.get('location'))
        elif action_type == 'detect_object':
            return self.detect_object(action.get('object_type'))
        elif action_type == 'grasp_object':
            return self.grasp_object(action.get('object_id'))
        elif action_type == 'place_object':
            return self.place_object(action.get('location'))
        elif action_type == 'navigate':
            return self.navigate_to_pose(
                action.get('x', 0.0),
                action.get('y', 0.0),
                action.get('theta', 0.0)
            )
        elif action_type == 'rotate':
            return self.rotate_by_angle(action.get('angle', 0.0))
        elif action_type == 'wait':
            return self.wait_for_duration(action.get('duration', 1.0))
        elif action_type == 'ask_user':
            return self.ask_user_question(action.get('question', ''))
        else:
            rospy.logwarn(f'Unknown action type: {action_type}')
            return False

    def move_to_location(self, location):
        """Move robot to a named location."""
        # In practice, this would look up coordinates for the location
        locations = {
            'kitchen': (1.0, 1.0, 0.0),
            'bedroom': (2.0, -1.0, 1.57),
            'living room': (-1.0, 0.0, 3.14),
            'office': (0.0, 2.0, -1.57)
        }

        if location in locations:
            x, y, theta = locations[location]
            return self.navigate_to_pose(x, y, theta)
        else:
            rospy.logwarn(f'Unknown location: {location}')
            return False

    def detect_object(self, object_type):
        """Detect an object of a specific type."""
        rospy.loginfo(f'Detecting {object_type}')
        # In practice, this would call object detection
        # Return success if object is detected
        return True

    def grasp_object(self, object_id):
        """Grasp an object by ID."""
        rospy.loginfo(f'Grasping object {object_id}')
        # In practice, this would call manipulation system
        return True

    def place_object(self, location):
        """Place held object at location."""
        rospy.loginfo(f'Placing object at {location}')
        # In practice, this would call manipulation system
        return True

    def navigate_to_pose(self, x, y, theta):
        """Navigate to a specific pose."""
        rospy.loginfo(f'Navigating to ({x}, {y}, {theta})')
        # In practice, this would call navigation system
        time.sleep(1)  # Simulate navigation time
        return True

    def rotate_by_angle(self, angle):
        """Rotate robot by specified angle."""
        rospy.loginfo(f'Rotating by {angle} radians')
        # In practice, this would call rotation system
        time.sleep(0.5)  # Simulate rotation time
        return True

    def wait_for_duration(self, duration):
        """Wait for specified duration."""
        rospy.loginfo(f'Waiting for {duration} seconds')
        time.sleep(duration)
        return True

    def ask_user_question(self, question):
        """Ask user a question."""
        rospy.loginfo(f'Asking user: {question}')
        # In practice, this would interface with speech system
        return True

def main():
    planner = LLMTaskPlanner()

    # Example usage
    rospy.sleep(1)  # Wait for publishers to connect

    # Simulate a command
    command = String()
    command.data = "Go to the kitchen and bring me the red cup"

    # Process the command
    planner.command_callback(command)

    rospy.spin()

if __name__ == '__main__':
    main()
```

## Advanced Planning with Context

### Context-Aware Planning

```python
class ContextAwarePlanner(LLMTaskPlanner):
    def __init__(self):
        super().__init__()

        # Subscribe to robot state and environment information
        self.robot_pose_sub = rospy.Subscriber('/robot_pose', Pose, self.pose_callback)
        self.object_list_sub = rospy.Subscriber('/detected_objects', String, self.objects_callback)

        # Context storage
        self.current_pose = None
        self.detected_objects = []
        self.environment_map = {}  # Location coordinates
        self.robot_capabilities = {}  # What robot can do
        self.safety_constraints = {}  # Safety limitations

        # Initialize context
        self.initialize_context()

    def initialize_context(self):
        """Initialize robot context and capabilities."""
        # Robot capabilities
        self.robot_capabilities = {
            'max_reach': 1.5,  # meters
            'max_payload': 2.0,  # kg
            'navigation_modes': ['move_base', 'teleop'],
            'manipulation_modes': ['grasp', 'place', 'carry']
        }

        # Safety constraints
        self.safety_constraints = {
            'min_distance_to_human': 0.5,  # meters
            'max_speed': 0.3,  # m/s
            'max_lift_height': 1.8  # meters
        }

        # Environment map
        self.environment_map = {
            'kitchen': {'x': 1.0, 'y': 1.0, 'accessible': True},
            'bedroom': {'x': 2.0, 'y': -1.0, 'accessible': True},
            'living_room': {'x': -1.0, 'y': 0.0, 'accessible': True},
            'office': {'x': 0.0, 'y': 2.0, 'accessible': True},
            'exit': {'x': 3.0, 'y': 0.0, 'accessible': False}  # Blocked
        }

    def pose_callback(self, msg):
        """Update robot pose."""
        self.current_pose = msg

    def objects_callback(self, msg):
        """Update detected objects."""
        try:
            self.detected_objects = json.loads(msg.data)
        except json.JSONDecodeError:
            rospy.logwarn('Could not parse detected objects')

    def plan_actions(self, command):
        """Plan actions with context awareness."""
        try:
            # Gather current context
            context = self.gather_context()

            # Create enhanced system prompt with context
            system_prompt = f"""
            You are an advanced robot task planner with access to current context.
            Your job is to convert natural language commands into executable action
            sequences for a humanoid robot. Consider the provided context when
            generating plans.

            Current Context:
            - Robot Position: ({context['robot_x']}, {context['robot_y']})
            - Available Locations: {list(context['locations'].keys())}
            - Detected Objects: {context['objects']}
            - Robot Capabilities: {context['capabilities']}
            - Safety Constraints: {context['constraints']}

            Available Actions:
            - 'move_to_location': {{'location': string}}
            - 'detect_object': {{'object_type': string}}
            - 'grasp_object': {{'object_id': string}}
            - 'place_object': {{'location': string}}
            - 'navigate': {{'x': float, 'y': float, 'theta': float}}
            - 'rotate': {{'angle': float}}
            - 'wait': {{'duration': float}}
            - 'ask_user': {{'question': string}}
            - 'check_condition': {{'condition': string, 'action_if_true': dict, 'action_if_false': dict}}

            Respond only with valid JSON containing an array of actions.
            """

            # Create user prompt with context
            user_prompt = f"""
            Command: {command}

            Generate a detailed action plan considering the current context.
            Ensure the plan respects all constraints and capabilities.
            """

            # Call the OpenAI API
            response = openai.ChatCompletion.create(
                model=self.model_name,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                max_tokens=self.max_tokens,
                temperature=0.3
            )

            # Extract and return the plan
            plan_text = response.choices[0].message.content.strip()
            plan_json = self.extract_json_from_response(plan_text)

            return plan_json

        except Exception as e:
            rospy.logerr(f'Error in context-aware planning: {e}')
            return None

    def gather_context(self):
        """Gather current context for planning."""
        # Get current robot position
        robot_x, robot_y = 0.0, 0.0
        if self.current_pose:
            robot_x = self.current_pose.position.x
            robot_y = self.current_pose.position.y

        context = {
            'robot_x': robot_x,
            'robot_y': robot_y,
            'objects': [obj.get('name', 'unknown') for obj in self.detected_objects],
            'locations': self.environment_map,
            'capabilities': self.robot_capabilities,
            'constraints': self.safety_constraints
        }

        return context

    def validate_plan(self, plan):
        """Validate plan against context and constraints."""
        if not plan or not isinstance(plan, list):
            return False, "Plan is not a valid list"

        for i, action in enumerate(plan):
            if not isinstance(action, dict) or 'action' not in action:
                return False, f"Action {i} is not properly formatted"

            # Validate action against capabilities
            valid, reason = self.validate_action_against_capabilities(action)
            if not valid:
                return False, f"Action {i} violates constraints: {reason}"

        return True, "Plan is valid"

    def validate_action_against_capabilities(self, action):
        """Validate action against robot capabilities."""
        action_type = action.get('action')

        if action_type == 'grasp_object':
            # Check if object exists and is graspable
            object_id = action.get('object_id')
            if not self.is_object_graspable(object_id):
                return False, f"Object {object_id} is not graspable"

        elif action_type == 'navigate':
            # Check if destination is accessible
            x, y = action.get('x', 0), action.get('y', 0)
            if not self.is_destination_accessible(x, y):
                return False, f"Destination ({x}, {y}) is not accessible"

        elif action_type == 'move_to_location':
            location = action.get('location')
            if location not in self.environment_map:
                return False, f"Location {location} is not in map"

            if not self.environment_map[location]['accessible']:
                return False, f"Location {location} is not accessible"

        return True, "Action is valid"

    def is_object_graspable(self, object_id):
        """Check if an object is graspable."""
        # In practice, this would check object properties
        return True  # Simplified for example

    def is_destination_accessible(self, x, y):
        """Check if destination is accessible."""
        # In practice, this would check navigation map
        return True  # Simplified for example
```

## Local LLM Integration (Privacy-Preserving)

### Using Open-Source Models

```python
from transformers import pipeline, AutoTokenizer, AutoModelForCausalLM
import torch

class LocalLLMPlanner:
    def __init__(self):
        rospy.init_node('local_llm_planner')

        # Use a local model (e.g., LLaMA, Mistral, or Phi)
        model_name = rospy.get_param('~model_name', 'microsoft/DialoGPT-medium')

        try:
            # Load tokenizer and model
            self.tokenizer = AutoTokenizer.from_pretrained(model_name)
            self.model = AutoModelForCausalLM.from_pretrained(model_name)

            # Set pad token if it doesn't exist
            if self.tokenizer.pad_token is None:
                self.tokenizer.pad_token = self.tokenizer.eos_token

            # Move to GPU if available
            device = 'cuda' if torch.cuda.is_available() else 'cpu'
            self.model.to(device)

            rospy.loginfo(f'Loaded local model: {model_name} on {device}')

        except Exception as e:
            rospy.logerr(f'Failed to load local model: {e}')
            rospy.loginfo('Using mock responses')
            self.model = None

        # ROS setup
        self.command_sub = rospy.Subscriber('/natural_language_command', String, self.command_callback)
        self.action_pub = rospy.Publisher('/planned_actions', String, queue_size=10)

        # Conversation history for context
        self.conversation_history = []
        self.max_history_length = 5

    def command_callback(self, msg):
        """Process natural language command with local LLM."""
        rospy.loginfo(f'Received command: {msg.data}')

        if self.model is not None:
            plan = self.plan_with_local_model(msg.data)
        else:
            # Mock response for when model fails
            plan = self.mock_plan_actions(msg.data)

        if plan:
            # Publish planned actions
            plan_msg = String()
            plan_msg.data = json.dumps(plan)
            self.action_pub.publish(plan_msg)

            rospy.loginfo(f'Published plan: {plan}')
        else:
            rospy.logwarn('Could not generate plan for command')

    def plan_with_local_model(self, command):
        """Plan actions using local LLM model."""
        try:
            # Prepare the prompt with context
            prompt = self.build_planning_prompt(command)

            # Tokenize input
            inputs = self.tokenizer.encode(prompt, return_tensors='pt')

            # Generate response
            with torch.no_grad():
                outputs = self.model.generate(
                    inputs,
                    max_length=len(inputs[0]) + 200,
                    num_return_sequences=1,
                    temperature=0.7,
                    do_sample=True,
                    pad_token_id=self.tokenizer.eos_token_id
                )

            # Decode response
            response = self.tokenizer.decode(outputs[0], skip_special_tokens=True)

            # Extract the generated part (remove input prompt)
            generated_part = response[len(prompt):].strip()

            # Extract JSON plan from response
            plan_json = self.extract_json_from_response(generated_part)

            # Update conversation history
            self.conversation_history.append({'user': command, 'assistant': str(plan_json)})
            if len(self.conversation_history) > self.max_history_length:
                self.conversation_history.pop(0)

            return plan_json

        except Exception as e:
            rospy.logerr(f'Error in local LLM planning: {e}')
            return None

    def build_planning_prompt(self, command):
        """Build prompt for local LLM."""
        # Build context from conversation history
        context = ""
        if self.conversation_history:
            context += "\nPrevious interactions:\n"
            for entry in self.conversation_history[-2:]:  # Last 2 interactions
                context += f"User: {entry['user']}\nAssistant: {entry['assistant']}\n"

        prompt = f"""{context}
You are a robot task planner. Convert the user command into a sequence of actions.

Available actions:
- move_to_location: {{'location': string}}
- detect_object: {{'object_type': string}}
- grasp_object: {{'object_id': string}}
- place_object: {{'location': string}}
- navigate: {{'x': float, 'y': float, 'theta': float}}
- rotate: {{'angle': float}}
- wait: {{'duration': float}}

Command: {command}

Respond with a JSON array of actions:"""

        return prompt

    def mock_plan_actions(self, command):
        """Mock planning function when local model is not available."""
        # Simple mock based on command content
        if 'kitchen' in command.lower():
            return [
                {'action': 'move_to_location', 'location': 'kitchen'},
                {'action': 'detect_object', 'object_type': 'cup'},
                {'action': 'grasp_object', 'object_id': 'red_cup'}
            ]
        elif 'bedroom' in command.lower():
            return [
                {'action': 'move_to_location', 'location': 'bedroom'},
                {'action': 'wait', 'duration': 2.0}
            ]
        else:
            return [
                {'action': 'ask_user', 'question': 'I need more details about what you want me to do.'}
            ]

def main():
    planner = LocalLLMPlanner()
    rospy.spin()

if __name__ == '__main__':
    main()
```

## Reactive Planning and Adaptation

### Handling Plan Failures

```python
class ReactivePlanner(ContextAwarePlanner):
    def __init__(self):
        super().__init__()

        # Subscribe to execution feedback
        self.execution_feedback_sub = rospy.Subscriber('/execution_feedback', String, self.feedback_callback)

        # Plan adaptation parameters
        self.max_replanning_attempts = 3
        self.current_plan = []
        self.current_step = 0
        self.failed_actions = []

        rospy.loginfo('Reactive Planner initialized')

    def feedback_callback(self, msg):
        """Handle execution feedback."""
        try:
            feedback = json.loads(msg.data)
            success = feedback.get('success', False)
            action_index = feedback.get('action_index', -1)
            error = feedback.get('error', '')

            if not success:
                rospy.logerr(f'Action {action_index} failed: {error}')

                # Handle failure and adapt plan
                self.handle_action_failure(action_index, error)

            else:
                rospy.loginfo(f'Action {action_index} succeeded')
                self.current_step = action_index + 1

        except json.JSONDecodeError:
            rospy.logwarn('Could not parse execution feedback')

    def handle_action_failure(self, action_index, error):
        """Handle action failure and adapt plan."""
        failed_action = self.current_plan[action_index] if action_index < len(self.current_plan) else None

        if failed_action:
            self.failed_actions.append({
                'action': failed_action,
                'error': error,
                'attempt': len(self.failed_actions) + 1
            })

            rospy.loginfo(f'Handling failure for action: {failed_action}')

            # Try to recover
            recovery_success = self.attempt_recovery(action_index, error)

            if not recovery_success:
                # Need to replan
                self.attempt_replanning(action_index, error)

    def attempt_recovery(self, failed_index, error):
        """Attempt to recover from action failure."""
        failed_action = self.current_plan[failed_index]

        # Different recovery strategies based on action type and error
        if failed_action['action'] == 'navigate':
            return self.recover_navigation_failure(failed_index, error)
        elif failed_action['action'] == 'grasp_object':
            return self.recover_grasp_failure(failed_index, error)
        elif failed_action['action'] == 'detect_object':
            return self.recover_detection_failure(failed_index, error)
        else:
            return self.generic_recovery(failed_index, error)

    def recover_navigation_failure(self, failed_index, error):
        """Recover from navigation failure."""
        rospy.loginfo('Attempting navigation recovery...')

        # Try alternative path
        if 'obstacle' in error.lower():
            # Use a different navigation approach
            alternate_action = {
                'action': 'navigate',
                'x': self.current_plan[failed_index].get('x', 0),
                'y': self.current_plan[failed_index].get('y', 0),
                'theta': self.current_plan[failed_index].get('theta', 0),
                'method': 'alternative_path'
            }

            # Insert alternative action
            self.current_plan.insert(failed_index + 1, alternate_action)
            return True

        return False

    def recover_grasp_failure(self, failed_index, error):
        """Recover from grasp failure."""
        rospy.loginfo('Attempting grasp recovery...')

        # Try different grasp approach
        original_action = self.current_plan[failed_index]
        if 'object_id' in original_action:
            alternate_action = {
                'action': 'grasp_object',
                'object_id': original_action['object_id'],
                'approach': 'top_down' if original_action.get('approach') != 'top_down' else 'side_grasp'
            }

            # Insert alternative action
            self.current_plan.insert(failed_index + 1, alternate_action)
            return True

        return False

    def recover_detection_failure(self, failed_index, error):
        """Recover from detection failure."""
        rospy.loginfo('Attempting detection recovery...')

        # Try different detection parameters
        original_action = self.current_plan[failed_index]
        if 'object_type' in original_action:
            alternate_action = {
                'action': 'detect_object',
                'object_type': original_action['object_type'],
                'viewpoint': 'different_angle'
            }

            # Insert alternative action
            self.current_plan.insert(failed_index + 1, alternate_action)
            return True

        return False

    def generic_recovery(self, failed_index, error):
        """Generic recovery for unknown action types."""
        rospy.loginfo('Attempting generic recovery...')

        # Ask for human assistance
        ask_action = {
            'action': 'ask_user',
            'question': f'I encountered an issue with: {self.current_plan[failed_index]}. Can you help?'
        }

        self.current_plan.insert(failed_index + 1, ask_action)
        return True

    def attempt_replanning(self, failed_index, error):
        """Attempt to replan around the failure."""
        if len(self.failed_actions) >= self.max_replanning_attempts:
            rospy.logerr('Maximum replanning attempts reached. Aborting task.')
            return False

        rospy.loginfo(f'Replanning around failure at step {failed_index}...')

        # Get the original command that led to this plan
        # In practice, you'd need to store this somewhere
        original_command = "User's original command"  # Placeholder

        # Create a new plan starting from the failure point
        remaining_command = self.formulate_remaining_command(failed_index)

        if remaining_command:
            new_plan = self.plan_actions(remaining_command)
            if new_plan:
                # Replace the plan from the failure point
                self.current_plan = self.current_plan[:failed_index] + new_plan
                self.current_step = failed_index
                rospy.loginfo('Replanning successful')
                return True

        rospy.logwarn('Replanning failed')
        return False

    def formulate_remaining_command(self, failed_index):
        """Formulate command for remaining actions after failure."""
        # This would need to be implemented based on your specific use case
        # For now, return a generic command
        return "Continue with the task despite the previous issue"

def main():
    planner = ReactivePlanner()
    rospy.spin()

if __name__ == '__main__':
    main()
```

## Performance Optimization

### Caching and Efficiency

```python
import functools
import hashlib
from collections import OrderedDict

class OptimizedLLMPlanner(ReactivePlanner):
    def __init__(self):
        super().__init__()

        # Initialize cache
        self.plan_cache = OrderedDict()
        self.cache_size_limit = 50  # Maximum number of cached plans

        # Statistics for performance monitoring
        self.stats = {
            'total_requests': 0,
            'cache_hits': 0,
            'average_planning_time': 0.0,
            'successful_executions': 0
        }

        rospy.loginfo('Optimized LLM Planner initialized')

    @functools.lru_cache(maxsize=128)
    def cached_plan_actions(self, command_hash):
        """Cached version of plan_actions for repeated commands."""
        # This is a simplified example - in practice you'd need
        # a more sophisticated caching mechanism that considers context
        pass

    def plan_actions(self, command):
        """Plan actions with caching and optimization."""
        start_time = time.time()
        self.stats['total_requests'] += 1

        # Create a hash of the command for caching
        command_hash = hashlib.md5(command.encode()).hexdigest()

        # Check cache first
        cached_plan = self.check_cache(command, command_hash)
        if cached_plan:
            self.stats['cache_hits'] += 1
            elapsed = time.time() - start_time
            self.update_average_time(elapsed)
            rospy.loginfo(f'Cache hit for command: {command[:50]}...')
            return cached_plan

        # Generate new plan
        plan = super().plan_actions(command)

        # Cache the new plan
        if plan:
            self.update_cache(command, command_hash, plan)

        # Update statistics
        elapsed = time.time() - start_time
        self.update_average_time(elapsed)

        rospy.loginfo(f'Planning took {elapsed:.2f}s for command: {command[:50]}...')
        return plan

    def check_cache(self, command, command_hash):
        """Check if plan exists in cache."""
        # For more sophisticated caching, consider context as well
        if command_hash in self.plan_cache:
            cached_entry = self.plan_cache[command_hash]
            plan, timestamp, context_signature = cached_entry

            # Check if context is still valid
            if self.is_context_valid_for_cache(context_signature):
                return plan

        return None

    def update_cache(self, command, command_hash, plan):
        """Update the plan cache."""
        # Create context signature
        context_sig = self.get_context_signature()

        # Add to cache
        self.plan_cache[command_hash] = (plan, time.time(), context_sig)

        # Manage cache size
        if len(self.plan_cache) > self.cache_size_limit:
            # Remove oldest entry
            self.plan_cache.popitem(last=False)

    def get_context_signature(self):
        """Get a signature of current context for cache validation."""
        # This would include relevant context that affects planning
        context_parts = [
            str(self.current_pose) if self.current_pose else "no_pose",
            str(len(self.detected_objects)),
            str(sorted(self.environment_map.keys())),
        ]
        return hashlib.md5("".join(context_parts).encode()).hexdigest()

    def is_context_valid_for_cache(self, cached_context_sig):
        """Check if current context is compatible with cached plan."""
        current_sig = self.get_context_signature()
        # For now, do exact match - in practice you might want fuzzy matching
        return cached_context_sig == current_sig

    def update_average_time(self, elapsed_time):
        """Update average planning time statistic."""
        total_time = self.stats['average_planning_time'] * (self.stats['total_requests'] - 1)
        total_time += elapsed_time
        self.stats['average_planning_time'] = total_time / self.stats['total_requests']

    def get_performance_stats(self):
        """Get performance statistics."""
        stats = self.stats.copy()
        stats['cache_hit_rate'] = self.stats['cache_hits'] / max(1, self.stats['total_requests'])
        return stats

    def report_performance(self):
        """Report performance statistics."""
        stats = self.get_performance_stats()
        rospy.loginfo(f"""
        Performance Statistics:
        - Total Requests: {stats['total_requests']}
        - Cache Hits: {stats['cache_hits']} ({stats['cache_hit_rate']*100:.1f}%)
        - Avg Planning Time: {stats['average_planning_time']:.2f}s
        - Successful Executions: {stats['successful_executions']}
        """)
```

## Best Practices for LLM Planning

### Safety and Reliability
1. **Validation**: Always validate LLM-generated plans against robot capabilities
2. **Safety Checks**: Implement safety constraints and collision avoidance
3. **Fallback Plans**: Have simple fallback behaviors when LLM fails
4. **Human Oversight**: Provide mechanisms for human intervention

### Performance Considerations
1. **Caching**: Cache frequently requested plans
2. **Batch Processing**: Process multiple commands efficiently
3. **Model Selection**: Choose appropriate model size for hardware constraints
4. **Local Processing**: Use local models when privacy is important

### Context Management
1. **State Tracking**: Maintain accurate robot state
2. **History**: Keep relevant interaction history
3. **Environment Updates**: Continuously update environmental information
4. **Capability Awareness**: Know robot limitations and abilities

## Troubleshooting Common Issues

### Planning Failures
- **Problem**: LLM generates invalid action sequences
- **Solution**: Implement better validation and error handling

### Context Loss
- **Problem**: LLM forgets important context
- **Solution**: Implement proper context management and memory systems

### Performance Bottlenecks
- **Problem**: Slow planning responses
- **Solution**: Optimize with caching and local models

## Next Steps

Now that you understand how to use LLMs for task planning, we'll explore how to create a comprehensive capstone project that integrates all VLA components in the next section.