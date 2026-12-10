---
dal: hidrolik
tur: soru-cevap
baslik: Student questions on hydrostatics and pumps
dil: en
kaynak: 14-soru-cevap-hidrostatik-ve-pompa.md
---

# Student questions on hydrostatics and pumps

Compiled from questions asked during office hours and between lectures in the week after hydrostatics and pumps were covered.

**Student:** Professor, steel sinks in water. How does a ship of hundreds of thousands of metric tons stay afloat?

**Instructor:** It is not the steel that floats or sinks, it is the ship as a whole. Think of the hull as a hollow box, most of whose volume is air. The ship settles in the water until it displaces its own weight of water; there the buoyant force equals the weight and the settling stops. Take a small example: an open-topped barge, 20 m × 5 m × 2.5 m, built from 12 mm steel plate. The plates have a total area of about 225 m² and the barge weighs roughly 21 metric tons. Empty, it draws only 0.21 m. Put 100 metric tons of cargo on it and the total weight is 121 metric tons, so the barge draws 1.21 m. Its volume is 250 m³, so empty its average density is 85 kg/m³, less than a tenth of the density of water. Loaded and in the sea, where the density is 1025 kg/m³, the same barge draws 1.18 m; that is why a ship's load lines carry separate marks for fresh water and seawater. A sound, evenly loaded ship sinks only when it fills with water; one with its cargo piled high or to one side can also capsize and sink. When a compartment is breached, the air leaves and the average density of that compartment rises above that of water. Ships are built with compartments so that, even if one fills, the others keep the ship afloat.

**Student:** Why are dam gates built stronger at the bottom? It is the same water, so doesn't it push on every part of the gate equally?

**Instructor:** It does not, because pressure increases with depth. Take a vertical gate 6 m high with its upper edge at the water surface. At the top edge the pressure is zero; at the bottom edge it is 9.81 × 6 = 59 kPa. The total force on a 1 m width of the gate is 0.5 × 59 × 6 = 177 kN. Of that, 44 kN acts on the upper half and 132 kN on the lower half, so the force on the lower half is three times that on the upper half. The resultant passes 4 m below the surface, that is 2 m above the bottom. So the horizontal girders are spaced more closely toward the bottom and the skin plate is made thicker there. People often ask whether a big lake pushes harder on the gate. No: width does not change the pressure, depth does. What loads a dam is not the volume of the water but its depth.

**Student:** Water boils at 100 degrees. How can 20-degree water boil when a pump cavitates? Nothing is heating it.

**Instructor:** The boiling point is not a fixed number; it depends on pressure. At sea level water boils at 100 °C. At 3000 m the atmospheric pressure is lower and water boils at about 90 °C. Lower the pressure further and the boiling temperature drops: water at 20 °C boils when the absolute pressure falls to 2.3 kPa. At the inlet of a pump impeller the water speeds up and its pressure falls; losses in the suction line and the height of the pump above the water surface come on top of that. If the pressure at that point falls to 2.3 kPa, vapor bubbles form, and when the pressure rises farther along the impeller they collapse violently; this is called cavitation. The collapses make the pump sound as if it were pumping gravel, and over time they pit the vanes. So nothing is heating the water; something is lowering the pressure.

**Student:** When they hear the cavitation noise in a pump, operators throttle the discharge valve. Isn't the problem on the suction side? Why do they fiddle with the discharge side?

**Instructor:** The problem is on the suction side, you are right. Throttling the discharge valve does not cure it, it eases it. When the flow drops, two things improve. The loss in the suction line falls with the square of the discharge, so more pressure reaches the impeller inlet. The net positive suction head the pump requires also falls with the flow. But it is only a temporary remedy: by throttling you waste energy and give up flow. The lasting fix is to improve the suction conditions: clean the strainer, shorten the suction pipe, bring the pump closer to the water surface. Throttling the suction valve does the opposite; it increases the loss and feeds the cavitation.

**Student:** When the washing machine shuts off the water, the pipes bang, but an ordinary tap makes no noise. We saw water hammer in class with 2L/a. What is different at home?

**Instructor:** The same phenomenon with different durations. Take the wave speed in copper household plumbing as about 1000 m/s. For a 12 m run, 2L/a = 0.024 s. The machine's solenoid valve closes in about 0.02 s, shorter than the round-trip time of the wave, so the closure counts as sudden. With a velocity of 1.5 m/s the theoretical upper limit is ρ·a·ΔV = 1000 × 1000 × 1.5 = 1.5 MPa, which is 15 bar. In reality the rise is smaller, because of the machine's rubber hose, air in the pipe and a closure that is not perfectly instantaneous, but it can still go well above the mains pressure of about 4 bar. A tap closes in about 0.2 s. Because the closing time is much longer than 2L/a, the returning wave trims the rise, and the pressure increase is only about 2·ρ·L·V/T = 2 × 1000 × 12 × 1.5/0.2 = 180 kPa, or 1.8 bar. The bang you hear is not the pressure itself; the wave pushes the pipe at an elbow and the pipe hits its clamp. If an air chamber, a small vessel with compressible air inside, is fitted near the machine's valve, the air absorbs the shock. Fixing the pipe firmly with clamps also stops the noise.

**Student:** When I open the tap just a little, the water runs like a smooth glassy thread; open it more and it foams and makes noise. Same water, same pipe. What changed?

**Instructor:** The flow regime changed, that is, the Reynolds number inside the pipe. In a pipe 10 mm in diameter at 20 °C, the Reynolds number reaches 2000 when the mean velocity is 0.2 m/s; that is about 0.94 liters per minute. When you throttle the tap that far, the flow inside the pipe is laminar and the water comes out as a smooth thread. At a normal opening of 6 liters per minute the velocity in the pipe is 1.27 m/s and the Reynolds number is about 12,700; the smooth thread of laminar flow gives way to turbulent flow, eddies roughen the surface of the jet, and you hear noise. If the tap has an aerator on its tip, air is also drawn into the water at this speed and the jet looks foamy. In between, in the transition region, the flow is neither fully laminar nor fully turbulent; the thread trembles and runs sometimes smooth, sometimes ragged. Open and close the tap slowly and you can watch this transition yourself. A household tap is one of the few places where we can see laminar flow in daily life; in mains pipelines the flow is mostly turbulent.
