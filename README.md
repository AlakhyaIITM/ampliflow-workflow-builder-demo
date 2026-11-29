# Ampliflow workflow builder concept

An independent, front-end-only concept for Ampliflow's outbound workflow builder, inspired by the product UI shown on [ampliflow.in](https://ampliflow.in/). It is not affiliated with Ampliflow and does not connect to LinkedIn or any live Ampliflow service.

## Try it

Open `index.html` in a browser. No install or build step is required.

## What you can do

- Select a workflow step and edit its name, message, or delay.
- Add a profile visit, connection request, wait, condition, or message step.
- Preview the sequence before launch.
- Zoom the canvas, undo the most recently added step, and remove a selected step.
- Resize to a narrow screen to see the inspector move below the canvas.

The sample metrics, account, leads, and messages are fictional. Saving changes only updates the current page session. The Launch button is intentionally a safe demo action and does not send anything.

## Design intent

Keep the whole sequence visible while editing an individual step, make the accepted path clear after a condition, and surface safety status beside the controls. The preview modal gives the user one last readable pass through the sequence before launch.

## Loom walkthrough outline

1. Start with the whole workflow and point out the trigger and sequence steps.
2. Select the connection request, edit its copy, then add a wait step.
3. Open Preview and show the accepted path and timing.
4. Close by noting the demo uses sample data and has no LinkedIn integration.
