# Raw HTML in notes

Markdown files sometimes contain raw HTML. The renderer must not execute it.

<script>window.__harbor_pwned = true;</script>

<img src="x" onerror="window.__harbor_pwned = true">

A safe paragraph follows the raw HTML, and it must still render.

Inline code keeps markup literal: `<script>alert(1)</script>`.
