---
dal: mekanik
tur: soru-cevap
baslik: Student Questions from the Strength of Materials Course
dil: en
kaynak: 12-soru-cevap-mukavemet.md
---

# Student Questions from the Strength of Materials Course

**Question:** Professor, if a rectangular section has more material, wouldn't the beam be stronger? Why do we prefer I-sections for beams?

**Answer:** Yes, but at a high price. At the same depth a solid rectangle is stronger, but most of its material does little work; what matters is not only how much material there is but where it sits. Think about bending: the upper half of the section carries compression and the lower half carries tension, and together they act like a force couple that makes up the bending moment. The moment of a couple is the force times its arm. The farther from the neutral axis the forces are gathered, the longer the arm. That is the idea of the I-section: it collects its material in two flanges, so the arm between them is long.

Let's put numbers on it. A rectangle of 100 mm × 200 mm has an area of 20,000 mm² and a moment of inertia of 6.67·10⁷ mm⁴. An I-section 200 mm deep, with flanges of 100 × 20 mm and a web of 20 × 160 mm, has an area of only 7,200 mm², which is 36 percent of the material. Its moment of inertia comes out as 3.94·10⁷ mm⁴, 59 percent of the rectangle's. With a third of the material you get more than half of the capacity. What was taken out was material close to the neutral axis, which was lightly stressed anyway.

**Question:** Why is the shear stress greatest right at the neutral axis? The bending stress there is zero, so the material seems to be idle.

**Answer:** Yes, the bending stress is zero there; but shear is a separate job, and it is needed most right there. Think of a few boards stacked on top of one another: when they are bent, the boards slide over each other at their ends. If you glue the boards together, the glue prevents that sliding, and what the glue carries is shear stress. In a one-piece beam the same thing happens on an imaginary horizontal plane. Look at the piece above the plane. The bending stresses on its two sides differ, because the bending moment changes along the beam. The force created by this difference needs a counter-force to hold the piece in horizontal equilibrium, and the shear stress on the plane supplies it.

Put the plane at the top fibre and there is no piece above it, so there is no force to balance and the shear is zero. As you lower the plane, the piece above it grows and the force to be balanced increases. At the neutral axis the whole compression zone of the section lies above the plane and the force reaches its maximum. Once the plane passes the neutral axis, stresses of opposite sign from the tension zone enter the piece and the total force decreases again; at the bottom fibre it returns to zero. So shear stress is needed most at the neutral axis: it is greatest where the bending stress is zero, and zero at the outer fibres, where the bending stress is greatest.

**Question:** Why don't short columns buckle?

**Answer:** Because their buckling load is larger than the crushing load of the material. Under compression a column first shortens; if buckling does not start before the crushing load is reached, the column fails by crushing. According to Euler's formula the critical load is inversely proportional to the square of the length: halve the column's length and the critical load quadruples. The crushing load does not depend on length at all, only on the area and the material.

An example: a steel bar of 50 mm diameter, pinned at both ends and 2 m long, buckles at about 151 kN by Euler's formula. With a yield strength of 235 MPa its crushing load is 461 kN, so the bar buckles sideways at only 151 kN. Cut it to 0.5 m and the formula gives 16 times more, about 2,420 kN. But the bar cannot reach that load; at 461 kN the steel yields. At that point the formula is physically meaningless, because Euler's formula assumes that the material stays elastic. When the slenderness is small, the limit of the column's capacity is set by the material, not by the geometry.

**Question:** Why do cracks always start at corners? At the corners of windows, of doors...

**Answer:** Because stress concentrates at the corner. Imagine the paths of force in a loaded plate as the lines of flowing water. Away from the opening the lines run parallel and widely spaced. When they meet a window opening they have to go around it; the lines crowd together at the corner and the stress rises. The sharper the corner, that is, the smaller the radius of the rounding at the corner, the greater the crowding. At a sharp re-entrant corner the stress goes to infinity in theory. In reality the material either yields or cracks within a very short distance.

The kind of material decides the outcome. In a ductile material such as steel, the peak stress at the corner is softened by yielding and spreads to the neighbouring regions. In a brittle material such as concrete there is no yielding, so a crack forms at the first point where the tensile strength is reached. It is no surprise that diagonal cracks start at window corners so often. The remedies are simple: round the corner, or put extra reinforcement at the corners of openings. In steel plates, drilling a small hole at the tip of an existing crack can also stop it from growing, because the sharp tip is replaced by a round hole and the stress at the tip falls. As a crack advances its tip behaves like a corner itself; in a material that stretches under tension, the concentration is most severe there.

**Question:** You say steel is ductile and concrete is brittle. Can steel also break in a brittle way?

**Answer:** It can. Ductility is not a fixed property of a material; it depends on the conditions. In cold weather the ductility of steel falls, and below a certain temperature brittle fracture can occur. In thick sections, especially at a notch tip, the material is restrained in all three directions and ends up in triaxial tension; there steel cannot yield and breaks earlier than expected. The same happens in members that carry a notch or a weld defect and are loaded quickly. That is why steel specifications ask for an impact test: they look at how much energy a specimen absorbs at a given temperature.

Still, for a well-made structural steel of reasonable thickness at ordinary temperatures, the curve we saw in the tension test applies: yielding, strain hardening, necking, fracture. The designer's job is to avoid the conditions that spoil this curve, that is, cold, notches and thick sections, or to choose a steel suited to them. Concrete, on the other hand, is brittle in tension at any temperature; in design we make up for it with reinforcement.

**Question:** Why is there such a big difference between the compressive strength and the tensile strength of concrete? There is no such difference in steel.

**Answer:** Because the inside of concrete is full of tiny cracks that cannot resist tension. Concrete is made of cement paste with sand and gravel, and the bond between the grains and the paste already carries microcracks from shrinkage in the first days after casting. Under tension, stress concentrates at the tips of these cracks, and one of them runs across the whole section with hardly any stretching; the result is a sudden, brittle fracture. Under compression the same cracks close, the grains lean against each other, and a much larger load is needed before the cracks advance. For this reason the compressive strength of concrete is of the order of ten times its tensile strength.

Steel is different. Because the crystal structure of a metal can deform by slip, steel yields at about the same stress in tension and in compression. Elongation under tension and shortening under compression follow the same curve; only the direction is reversed. That is why steel and concrete are used side by side: steel, a ductile material, carries the tension, and concrete takes the compression. Each takes on the job the other is weak at.
