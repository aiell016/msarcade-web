# Microsoft Arcade comparison

The reference is the supplied TEMPEST.EXE, SHA-256 e913b7e481a3f9f48bbfa76ffd08778dcfddd41ca3eb301d54305e02838339b7, and its TEMPEST.HLP. The original executable and recordings are excluded from the repositories.

## What was observed

The program ran under Boxedwine. A continuous capture reached level 12 using five lives, three SuperZappers, spike protection and the hyperspace starfield enabled. The first field is an oval, followed by a rectangle and a cross. The far rim sits below center on these tubes. The old tube expands beyond the screen, the starfield fills the gap, and the next outline expands into place during SuperZapper recharge. Later descents warn about spikes. Captures sample the animation at irregular intervals. Sound drivers did not load. These settings and emulation cannot establish original hardware timing or default difficulty.

## How to verify the map

Ghidra addresses refer to the archival disassembly of the supplied NE program. The normal tube initializer at 1010:0420 reads 16 records of 235 bytes starting at data-segment offset 1028 hex. Each record has one closed/open byte, seven six-byte Real48 values, and sixteen coordinate pairs. The data segment starts at file offset 21100 hex. Coordinates are rounded to three decimals. The alternate key-triggered table is excluded.

The level increment clamps at 99. At 1010:0354, the zero-based shape is (level - 1) modulo 16 through level 98. At level 99 the division uses the player's score and takes the remainder modulo 16. The level repeats. The group at 1008:04C7 wraps after 96. Palette setup at 1010:9FEC orders the bands blue, red, yellow, cyan, invisible and green. The teaching palette is brightened for readability.

## Differences

The teaching games are editable adaptations. The Tempest tube shapes and their sequence follow the supplied executable. Projection, star motion, spawn counts, enemy behavior, points, bonus lives, SuperZapper settings and transitions are approximations. The descent, starfield and landing together take 240 simulation ticks. Approach speed is 75% of the earlier teaching build and increases through level 14. This speed curve was not measured from the original. The other four games retain their simplified rules. Auto Play protects the current life count and adds emergency city defense. Scores stay marked assisted through manual takeover.

B takes control or enables Auto Play. C cycles duration. G opens Tempest's map and choosing a preview starts a fresh practice run. Level 99 previews the zero-score shape. Invisible fields are visible in the map. Finish wave pauses after landing. Through level 99 pauses after clearing 99 once. Continuous repeats it.
