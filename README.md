# Ampliflow Workflow Builder Concept

An independent frontend concept for an outbound workflow builder, inspired by the product UI on [ampliflow.in](https://ampliflow.in/).

**[Open the live demo](https://alakhyaiitm.github.io/ampliflow-workflow-builder-demo/)**

This concept is independent and is not affiliated with Ampliflow. It does not connect to LinkedIn or to any live Ampliflow service.

## Screenshots

![Workflow builder screenshot 1](screenshots/1.png)

![Workflow builder screenshot 2](screenshots/2.png)

## What you can do

- Explore a workflow with a start trigger, action steps, and a decision node.
- Follow the decision into separate **Yes** and **Not yet** paths.
- Select a node to edit its settings in the side panel.
- Add profile visits, connection requests, waits, conditions, and messages.
- Preview the sequence, undo the most recently added step, or remove a selected step.
- Zoom the canvas or hold **Space** and drag to pan.

## Run it locally

Open `index.html` in a modern browser. No installation or build step is required.

## Built with

- HTML
- CSS
- Vanilla JavaScript

The demo is a static frontend. Changes last only for the current page session; there is no backend or database.

## Design

The interface uses a warm neutral palette with muted sage accents. The canvas uses distinct nodes and paths to make the workflow easier to follow.

## Demo limitations

The workspace, metrics, leads, and messages are sample data. Sidebar links are visual placeholders; the demo focuses on the workflow builder screen. **Launch workflow** does not start outreach or contact anyone.
