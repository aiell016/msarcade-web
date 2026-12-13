# Arcade Teaching Edition
Open index.html offline or serve it from a static web server. No Java, external assets or plug-ins are required. Use 1–5 to select, Enter to play and F1 for the objective, scoring and controls. Sound uses the original WAV recordings embedded by build.py. These are simplified adaptations.

Models mirror aiell016/msarcade-java. Edit models.js for rules, app.js for input and drawing, ui.html for layout. Rebuild the self-contained file with python build.py. Run the seeded parity check in Bash with `cat runtime.js models.js shapes.js tempest.js check.js | node | diff - expected.txt`.

Production lives in aiell016/still-matter-games. Copy the rebuilt HTML into the ARCADE_TEACHING_HTML nowdoc in arcade-game.php, retaining the deferred arcade-analytics.js script and existing session gate. The five teach-* keys correspond to cabinets in old-school.html. Changes here do not deploy automatically.
## Assisted play and Tempest

Press B for Auto Play, C for duration and G for the Tempest level map. See [REFERENCE.md](REFERENCE.md) for source evidence, testing and differences.

Run `cat runtime.js models.js shapes.js tempest.js auto.js auto-check.js | node | diff - auto-expected.txt`.
