---
dal: yapi-statigi
tur: soru-cevap
baslik: Questions on statically indeterminate systems, temperature, support settlement and hand calculation
dil: en
kaynak: 12-soru-cevap-hiperstatik-sicaklik-cokme.md
---

# Questions on statically indeterminate systems, temperature, support settlement and hand calculation

Collected from questions students asked during office hours after the structural analysis lectures.

**Question: Professor, you say statically indeterminate structures are safer. Why would extra restraints mean safety? The more restraints there are, the harder the analysis, and it feels like there is more that can go wrong.**

The extra restraint is not safety in itself; the safety comes from the load being able to take another route. In a statically determinate system every restraint is essential. If one is lost, the equilibrium equations can no longer be satisfied and the structure collapses. In a statically indeterminate system, even if one section starts to yield or one support proves inadequate, the load moves to the members that still have stiffness to spare. The structure does not collapse at once; it deforms first, and you notice. There is also the matter of moments: under a uniform load, the largest moment in a beam fixed at both ends is q·L²/12, while in a simply supported beam it is q·L²/8. For the same load, the design moment drops by a third.

But I said "can be safer", not "is safer". If the extra restraints behave in a brittle way, that is, if they fail suddenly without passing the load on, the advantage disappears. A statically indeterminate system is also sensitive to temperature and settlement: a support settlement that is harmless in a determinate system produces internal forces here.

**Question: Why does a temperature change produce no internal forces in a statically determinate structure? Steel expands when it is heated. Is nothing resisting the expansion?**

Nothing resists it, and that is why there are no internal forces: expansion is a change of shape, not a force. Take a simply supported beam with one end on a roller. When the heated beam gets longer, the roller end moves by exactly that amount, and nothing objects. In a statically determinate system, all the unknowns are found from the equilibrium equations alone. If there is no load, the only solution of the equilibrium equations is zero reactions and zero internal forces. A temperature change adds no load, so the right-hand sides of the equations do not change; the structure simply changes its shape. If the top face is warmer than the bottom face, the beam curves slightly and deflects, but this curvature leaves no moment behind, because no extra restraint prevents it.

In a statically indeterminate system the situation is different. Now put the same beam on pinned supports at both ends: a beam that wants to lengthen pushes against the supports, and the supports push back. Equilibrium alone is no longer enough here: in a statically indeterminate system, the compatibility condition, which says the length of the beam must stay unchanged, creates a compressive force inside the beam.

**Question: Why does support settlement produce a moment? Couldn't the beam just move down a little?**

The beam cannot simply move down, because it is connected to the other supports as well. Think of a continuous beam with two spans. The middle support settles 8 mm while the end supports stay where they are. The beam used to be straight; now it has to pass through three points, two of them high and one low. It cannot stay straight; it has to bend. Wherever there is curvature there is moment, because curvature and moment are proportional. The settling support imposes a displacement on the beam, not a load, and the internal force arises from this imposition. In a statically indeterminate beam this imposition enters the compatibility condition and produces the moment.

The statically determinate beam behaves differently. There, if a support settles, the beam moves as a rigid body, takes up its new position and does not bend. In a statically indeterminate beam, the moment caused by settlement is proportional to the stiffness of the beam: enlarge the section and the moment from the same settlement grows as well. That is why, where ground movement is a concern, a statically determinate system is often chosen, or the support movement is included in the calculation.

**Question: Why do we learn hand calculation when a computer solves everything in a second?**

The computer answers your question, but it does not check whether you asked the right question. The program believes that the support you told it is fixed is fixed, and that the load you entered is correct. The result arrives as a clean moment diagram, but if the model is wrong the diagram is wrong, and it will not point out its own mistake. To catch such a mistake you must know in advance roughly what the result should look like.

Hand calculation works as a kind of estimating tool. For example, the span moment of a beam carrying a uniform load between two supports cannot exceed q·L²/8, whether the ends are fixed or pinned; if the value the program gives exceeds this limit, the model is wrong. Does the sum of the support reactions equal the sum of the loads? Are the axial forces in the columns of the same order as a rough product of tributary area and load? You can answer these questions by hand in five minutes. And in preliminary design, when you are choosing sections, you do not wait for the computer; you start with a first value worked out by hand.

**Question: We enlarged the section of a beam. Its capacity went up, but its moment went up as well. Why?**

Because in a statically indeterminate system, load flows towards the stiffer member. Stiffness is proportional to the moment of inertia of the section. When you enlarge the beam it becomes stiffer, and this beam draws a larger share of the load in the frame, while the shares of the neighbouring beam and the columns decrease. When the section grows, its capacity grows too, but if the moment grows faster than the capacity, the demand-to-capacity ratio may not improve. That is why you have to re-solve the frame with the enlarged section; if you keep working with the old diagram you will be wrong. Nothing like this happens in a statically determinate system: change the section of the beam as much as you like, its moments stay the same.

**Question: Professor, how is the compatibility condition different from the equilibrium equation? They seem like the same thing to me.**

Equilibrium is about forces, compatibility is about displacements. An equilibrium equation requires that the sum of forces and moments be zero, so that a part or the whole structure stays in place. A compatibility condition requires that, after the structure has deformed, the parts do not separate, do not overlap and remain connected to the supports. In a statically determinate system the equilibrium equations give all the unknowns. Compatibility is satisfied as well, but you do not need to write it down, because the system stays in one piece as it deforms anyway. A statically indeterminate system, on the other hand, has extra unknowns, and the equilibrium equations do not resolve this surplus; the missing equations are supplied by compatibility conditions.

In a beam with a middle support, saying "the deflection at the middle support is zero" is a compatibility condition. To write this condition you need to know the flexural rigidity of the beam. In other words, in a statically indeterminate system, information about the material and the section is indispensable. In a statically determinate system, the geometry and the loads are enough.

**Question: How do we choose between the force method and the slope-deflection method? Couldn't we always use the same one?**

We choose according to the number of unknowns; if you always use the same method, you will go down an unnecessarily long road in some systems. The number of unknowns in the force method is the degree of indeterminacy; the unknowns of the slope-deflection method are the joint rotations and the storey sways. In a single-bay portal frame with pinned bases, the degree of indeterminacy is 1, and the force method is finished with a single equation. The slope-deflection method, however, has three unknowns: the rotations of the two corners and one sway.

In a five-storey, three-bay frame the situation is reversed. With fixed bases, the degree of indeterminacy is 3·m + r − 3·j = 3·35 + 12 − 3·24 = 45, which means 45 compatibility equations. In the slope-deflection method, the rotations of 20 joints and the sways of 5 storeys give 25 unknowns. This is why displacement-based methods, and finally the stiffness matrix, are used for multi-storey frames. The two methods give the same result; the difference is only in the effort spent.
