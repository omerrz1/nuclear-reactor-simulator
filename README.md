# NUCLEAR REACTOR SIMULATOR

**Pressurised water reactor (PWR) · Model description and laboratory guide**

[Open the simulator](index.html) · [View the 3D sections](explore.html) · [Read the illustrated guide in a browser](README.html)

Why does steam output keep changing after fission power has levelled off? This simulator lets you observe the delay between energy release in the fuel, heat transport by the primary coolant and steam production in the secondary circuit.

> **Scope.** This educational model uses dimensionless indices and illustrative response times. A core thermal index of 46% does not specify a temperature in °C. The model cannot predict plant behaviour, establish operating limits or provide operator training.

![Manual mode showing the power and steam traces, reactor vessel, steam generator and model inputs](screenshots/control-room.jpg)

*Figure 1. Initial conditions in manual mode. Fission power and steam output both read 50%, so the orange and blue traces overlap. The central view follows the primary coolant through the reactor vessel and steam generator.*

## Coming soon

Open the Coming soon tab in the control room to see what we plan to add.

- Engineering optimisation to compare steam output at a fixed heat input.
- A working steam turbine and generator model connected to the steam outlet.
- A step-up transformer to show how voltage and current change before electricity reaches the grid.

## 1. Running the model

1. Extract the entire ZIP archive. Keep the files and the screenshots directory together.
2. Open **index.html** in a current browser. The simulation starts in **Manual mode**. No installation, build step or web server is required.
3. Select **Pause** to inspect the initial values. Select **Resume** to continue. The simulation clock also stops while the guide, event log, 3D viewer or Coming soon tab is open.
4. Select **New session** and then **Manual mode** to restore initial conditions and clear the event record.

The simulator and illustrations work offline. Only the external references require a connection. On a narrow screen, scroll below the displays to reach the controls.

## 2. Interpreting the measurements

The graph on the left plots the last 35 seconds of model time. The newest sample appears on the right at 0 s. The two traces share a 0–100% scale, but they represent different quantities. Initial history is filled with the starting values.

| Display | Interpretation | Initial value |
|---|---|---:|
| Fission power | Relative rate of energy release from fission, shown in orange | 50% |
| Steam output | Relative rate of secondary steam production, shown in blue | 50% |
| Core thermal index | Model variable representing the balance between heat input and removal | 46% |
| Primary flow | Relative circulation through the primary circuit | 100% |
| Rod withdrawal | Fraction of the simulated rod travel measured from full insertion | 50% |
| Pump speed setting | Shared speed command for active coolant pumps | 100% |
| Feedwater setting | Relative secondary water supply command | 100% |

**Input versus response.** The rod slider sets a requested position. The **OUT** readout follows the moving rods. Similarly, changing pump speed changes the command immediately, while primary flow approaches its new value over time. Use the readouts to distinguish these effects.

## 3. Physical interpretation

### Reactor pressure vessel and fuel assemblies

Select **Explore 3D** and then **Reactor core**. The reactor pressure vessel encloses the fuel assemblies and the pressurised primary water. Each fuel rod contains ceramic uranium dioxide (UO₂) pellets inside zirconium-alloy cladding. Heat passes from the fuel through the cladding into water flowing between the rods.

Control rods contain neutron-absorbing material. The independent **Fuel rod** view shows the fuel and cladding. Drag the cutaway slider to expose the pellet stack.

![Section through the reactor pressure vessel with labelled fuel rods and coolant connections](screenshots/reactor.jpg)

*Figure 2. Reactor pressure vessel. The drive mechanisms above the vessel head move the control rods. The fuel assemblies remain in the core.*

### Neutron transport and moderation

Select **Neutrons**. The water acts as both coolant and moderator. Scattering from hydrogen nuclei can reduce a neutron’s kinetic energy. Neutrons can cross the cladding and enter a pellet. Absorption by uranium-235 may induce fission.

- **First startup** illustrates a neutron emitted by a separate source in the core.
- **Running** follows one neutron from a fission event in one fuel rod to another rod.
- **Capture** illustrates absorption without a further fission event.

Use **Birth**, **Water**, **Entry** and **Result** to pause at each stage. The path is illustrative. The number of collisions, particle sizes and travel times do not represent calculated trajectories.

![Illustrated neutron path between two fuel rods at the point of entry through the cladding](screenshots/neutron-path.jpg)

*Figure 3. Neutron transport. The highlighted path crosses the moderator and the cladding of fuel rod B. It represents one possible history among many.*

### Steam generator and heat transfer

Select **Steam** and compare **Reactor water** with **Steam side**. In a PWR, pressurised primary water flows inside the U-tubes. Separate secondary water receives heat through the tube walls and boils at lower pressure. Separators and dryers remove liquid droplets from the rising steam. The model ends at the steam outlet.

![Steam generator cutaway with the U-tube bundle, separators and outlet](screenshots/steam-generator.jpg)

*Figure 4. Steam generator. Trace the primary inlet and return at the bottom. The secondary steam outlet is at the top.*

Drag to rotate a model and scroll or pinch to zoom. **Reset view** restores the viewing angle. **Return to control room** resumes the session. The 3D illustrations run independently of the control-room state.

## 4. Observing a transient

A transient is the interval during which model variables change after a disturbance. The following comparison isolates the effect of one input.

1. Start a new manual session. Leave both pumps and the feedwater setting unchanged.
2. Change the rod withdrawal setting once. Observe the requested position, the **OUT** reading and the two traces.
3. Pause after the traces have separated. Record fission power, steam output and the core thermal index at the same instant.
4. Resume until the readings settle. Compare the time taken for each trace to approach its new level.

**Observation.** The model changes fission power before steam output. The thermal index integrates the difference between the heat supplied and the heat removed. This intermediate variable produces a lag in the steam response. The magnitude of the lag depends on the illustrative time constants in the source code.

### Controlled response test

Select **Run response test** and **Begin test**. Each stage requires steam output to remain in the specified band continuously, with the thermal index below 80%. Leaving either range resets the observation interval. The right-hand clock shows the remaining time.

| Stage | Steam output band | Continuous interval | Time limit |
|---|---:|---:|---:|
| Demand increase | 60–70% | 8 s | 65 s |
| Pump disturbance | 30–40% | 10 s | 60 s |
| Demand recovery | 75–85% | 12 s | 75 s |

During the second stage, the model interrupts pump B for nine seconds. The event log records when it becomes available again. The switch remains off until selected. The summary records the number of completed stages, elapsed time and final steam output.

![Response test showing the orange fission power trace leading the blue steam output trace](screenshots/response-test.jpg)

*Figure 5. Demand increase. Fission power has reached 70% while steam output is still approaching it. The traces separate because the two model variables respond at different rates.*

### Shutdown transient

In manual mode, **Trip** initiates a simulated shutdown. Rod withdrawal falls towards zero, fission power decreases, and residual heat removal continues. The **Reset** control becomes available when the model has cooled and the rod and power readings have fallen sufficiently. Reset leaves the rods inserted. During a response test, a trip ends the test.

![Simulated shutdown showing falling fission power and remaining steam output](screenshots/shutdown.jpg)

*Figure 6. Early shutdown response. The orange trace has fallen sharply while steam output is still close to its initial value. The simplified residual heating term is not a calculated radioactive decay curve.*

## 5. Controls and data recording

| Control | Function |
|---|---|
| Pump A and Pump B | Switch each simulated primary pump independently. Keyboard shortcuts are A and B. |
| Speed | Change the shared pump speed setting by dragging the slider. |
| Control rods | Drag the slider or select Lower, 50% or Raise. The up and down arrow keys adjust the setting with the desk focused. |
| Feedwater | Drag the dial vertically or use the −10 and +10 buttons. |
| Pause and Resume | Suspend or resume the model clock. Space works with the desk focused. |
| Trip | Start a simulated shutdown. The keyboard shortcut is X. |
| Event log | Inspect the 20 most recent events in reverse chronological order. |
| Sound | Enable or mute the optional audible indications. |

For a reproducible comparison, record the initial conditions and change one input per run. Copy this table into your notes. Read each row from a paused display. The event log records discrete changes and does not export a continuous data series.

| Model time (s) | Rod withdrawal (%) | Primary flow (%) | Fission power (%) | Thermal index (%) | Steam output (%) |
|---:|---:|---:|---:|---:|---:|
| 0 | 50 | 100 | 50 | 46 | 50 |
| 5 | | | | | |
| 10 | | | | | |
| 20 | | | | | |

## 6. Model assumptions and source files

The program combines a single thermal state with first-order responses for power, circulation and steam output. Pump contributions are additive. A separate slowly changing term represents stored heat. The model does not solve neutron diffusion, fuel temperature distribution, pressure dynamics or two-phase fluid flow. A common percentage scale does not imply equal energy or mass flow. The test criteria are software parameters.

| File | Purpose |
|---|---|
| `index.html`, `console.css`, `grid.svg` | Local entry point, layout and dialogue windows |
| `engine.js` | State variables, response equations, test intervals and event logic |
| `room.js` | Instrument displays, control bindings, time history and animation |
| `explore.html`, `explore.css`, `app.js` | Rotatable hardware sections and neutron illustrations |
| `core.webp`, `steam.webp` | Equipment renders for the console |
| `artwork/`, `booth.webp` | Blender source scripts and the original room background, retained for reference |
| `screenshots/` | Six figures used by both editions of this guide |

To inspect the model, open **engine.js** in a text editor. The function `begin()` sets initial conditions and `advance(dt)` updates the state. The function `telemetry()` in **room.js** draws the graph. Make a copy of the folder before editing. Save changes and reload **index.html** to test them.

### Troubleshooting

- **Blank display or missing images.** Extract the full folder before opening the HTML file. Check that the JavaScript and WebP files remain beside it.
- **The clock is stationary.** Close open dialogues, return to the control room or select Resume. After a completed test, start a new session.
- **Only one trace is visible.** Check the numerical readouts. At equilibrium the two traces can overlap.
- **The README shows raw Markdown.** Open **README.html** to view the formatted text and figures in a browser.

## 7. Scientific references

The following sources explain the underlying physical concepts. The numerical model and its time constants are specific to this simulator.

- US Department of Energy, Office of Nuclear Energy. [Nuclear 101 — How Does a Nuclear Reactor Work?](https://www.energy.gov/ne/articles/nuclear-101-how-does-nuclear-reactor-work)
- US Nuclear Regulatory Commission. [Fission](https://www.nrc.gov/education-regulatory-research/glossary/fission-fissioning) and [chain reaction](https://www.nrc.gov/education-regulatory-research/glossary/chain-reaction).
- US Nuclear Regulatory Commission. [Neutron source](https://www.nrc.gov/reading-rm/basic-ref/glossary/neutron-source) and [criticality](https://www.nrc.gov/education-regulatory-research/glossary/criticality).
