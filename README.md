# Jarvis Desmos

A responsive, Desmos-inspired graphing calculator with a scientific calculator and an optional math tutor.

## Features
- Interactive function graph with zoom, pan, coordinate readout, and multiple expressions.
- Expression parser for arithmetic, powers, constants, and common functions.
- Scientific calculator with keyboard-friendly input.
- Floating, clearly labeled Jarvis Tutor panel.
- Cloudflare Pages Function at `/api/chat` for Cloudflare Workers AI.
- Built-in local explanations for common math topics when the AI binding is unavailable.

## Deploy to Cloudflare Pages
1. Connect this GitHub repository to a Cloudflare Pages project.
2. Use the repository root as the build output directory. No build command is required.
3. Keep the `AI` binding configured from `wrangler.toml` (or add a Workers AI binding named `AI` in the Pages settings).
4. Deploy. The graph and calculator work without AI; the tutor uses Workers AI when the binding is available.

The tutor panel is visible and labeled. It is a learning aid, not a way to bypass school rules or monitoring.
