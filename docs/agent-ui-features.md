# Summary

A framework for building AI driven UIs within a react component based architecture.  The application will define a number of screen skeltons that are available for a give screen.  These will define a layout structure and a set of components that can be used to build the screen.  The application will then use the agent decision tree to determine which screen to use and which components to use to build the screen.  Also, the components will have the ability to have sub components in defined areas.  This will allow another decision point for a context driven component to be used.  Also, components will have a small, medium, and large size that can be used to determine how much content to show.

## Requirements

- Application screens that are logical screens for the application
    - Available skeltons for each screen
    - Decision tasks for screen skeleton
    - Decision tasks for components
    - Decision tasks for sub components
- Define providers to use for AI
- Define routing for complexity levels
- Define memory and auto-learning
- Define universal provider
