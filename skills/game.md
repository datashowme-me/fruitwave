# Project-Specific Requirements
## Apple TV 3D Fruit Cutting Game

Target platform:
chrome web store

Inspect the actual implementation before assuming
the project uses any specific architecture.

The following are proposed acceptance targets.
Adjust them only when justified by documented
game design or platform constraints.

## 1. Camera & Projection

Investigate and verify:

- Camera position and orientation
- World-space to screen-space conversion
- Perspective projection
- Horizontal and vertical FOV
- Near and far clipping
- Fruit projected screen size
- Fruit trajectory visibility
- TV safe areas
- Aspect ratio compatibility

Implement a camera diagnostic overlay showing:

- Fruit projected bounds
- Camera frustum
- Playable area
- Estimated trajectory
- Collision geometry
- Screen-space input position

Automatically simulate at least 1,000 fruit launches
when computationally practical.

Measure visibility during the intended playable
portion of each trajectory.

Exclude intentional entry and exit periods.

Check whether fruits are sufficiently large,
readable and reachable.

## 2. Fruit Trajectory

Verify:

- Initial velocity
- Gravity
- Angular velocity
- Maximum height
- Flight duration
- Horizontal drift
- Depth variation
- Reachability
- Frame-rate independence

Ensure trajectories remain consistent across
supported frame rates.

Test representative and extreme spawn conditions.

## 3. Cutting Detection

Investigate:

- Controller input mapping
- Screen-to-world projection
- Input interpolation
- Swipe trajectory
- Fruit collision bounds
- High-speed motion
- Continuous collision detection
- Timing synchronization

Construct an independent geometric reference
for evaluating valid and invalid cuts.

Test:

- Horizontal cuts
- Vertical cuts
- Diagonal cuts
- Fast cuts
- Slow cuts
- Edge contacts
- Near misses
- Overlapping fruits
- Multiple fruits in a single swipe
- Repeated input on a destroyed fruit

Measure:

- True positives
- False positives
- False negatives
- Precision
- Recall
- Duplicate scoring

A fruit must never award points more than once.

## 4. Fruit Destruction

Verify:

- Cut direction
- Separation of fruit pieces
- Momentum consistency
- Rotation
- Juice particles
- Visual impact
- Object cleanup
- Memory release
- Audio synchronization

Use physically coherent reactions.

Avoid excessive particles that obscure gameplay.

## 5. Automated Player

Implement the following automated players:

- Stationary
- Random
- Beginner
- Normal
- Expert
- High-speed stress player

Evaluate:

- Average score
- Score distribution
- Hit rate
- Miss rate
- Combo distribution
- Survival duration
- Dominant strategies
- Difficulty progression

Ensure advanced strategies are meaningfully
rewarded over repetitive minimal input.

## 6. Performance Targets

Target 60 FPS where supported.

Frame budget: 16.67 ms.

Measure:

- P50/P95/P99 frame time
- Frame budget misses
- Rendering cost
- Physics cost
- Entity count
- Draw calls when available
- Allocation behavior
- Memory growth
- Particle system overhead

Profile gameplay under:

- Normal load
- 2x object count
- 5x object count
- Continuous play
- Repeated restart

Do not treat simulator performance as equivalent
to physical Apple TV performance.

Use physical device profiling when available.

## 7. Debug Playground

Create an internal debug playground supporting
live modification of:

- Camera distance
- Camera height
- Camera angle
- Field of view
- Fruit size
- Gravity
- Launch velocity
- Angular velocity
- Spawn frequency
- Input sensitivity
- Collision tolerance
- Particle intensity
- Animation duration

Allow:

- Save preset
- Load preset
- Reset to baseline
- Compare configurations
- Replay identical scenarios
- Slow-motion playback
- Frame-by-frame inspection

Keep this playground excluded from release builds.

## 8. Mandatory Evidence

Provide reproducible evidence for:

- Fruit visibility
- Collision accuracy
- Controller responsiveness
- Fruit destruction behavior
- Game difficulty
- Frame-rate stability

Do not declare the game optimized based on
source code inspection alone.

Before final delivery, record at least one
complete gameplay session where supported.
